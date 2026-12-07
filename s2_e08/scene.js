// S2 E08 (ES) - "LA MÁSCARA QUE PESA" (APARENTAR vs SER REAL) - temporada 2, 100% original
// Galería elegante y oscura. De frente, una fila de siluetas sostiene enormes máscaras blancas con una sonrisa perfecta.
// La cámara gira 90° a perfil: las máscaras son losas de piedra/porcelana que los doblan por la mitad, temblando.
// El stickman kintsugi también carga una; casi toca el suelo, sus grietas se encienden y la suelta: estalla en el drop.
// Se endereza, respira y camina ligero y brillando hacia una salida bañada en amanecer; uno de ellos duda al verlo pasar.
// Three.js (galería, losas 3D, fragmentos con balística, partículas, 30 fps) + stickmen 2D de tinta (12 fps) en planos 3D.
import * as THREE from 'three';

const W = 1080, H = 1920;
let TL = null, FPS = 30, AFPS = 12;
// ------------------------------------------------------------------ utilidades
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const easeInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => clamp(t) ** 2;
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const col = (h) => new THREE.Color(h);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);


// ------------------------------------------------------------------ renderer
const out = document.getElementById('out');
let ctx = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
const glCanvas = renderer.domElement;
const scene = new THREE.Scene();
scene.background = col('#030304');
scene.fog = new THREE.FogExp2(col('#07060a'), 0.035);
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 800);
function dotTexture(hard = 0.25) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(hard, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const DOT = dotTexture(0.2), SOFT = dotTexture(0.02);
function grainCanvas(seed, base, size = 256, amt = 50) {
  const r = mulberry32(seed), c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, size, size);
  for (let i = 0; i < size * size / 6; i++) { const v = (r() - 0.5) * amt; g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.55)`; g.fillRect(r() * size, r() * size, 1.5, 1.5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
function box(grp, mat, x0, x1, y0, y1, z0, z1) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); grp.add(m); return m; }
function scaleUV(geo, su, sv) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; }
scene.background = col('#020307');

// ------------------------------------------------------------------ la galería: salón largo a lo largo de +x, abierto hacia la cámara (z > 0)
// fondo: muro con columnas, retratos de máscaras sonrientes y ventanales; techo artesonado; arañas de cristal; alfombra
// azul; en x = 21 el salón termina en un pórtico abierto a una terraza con el amanecer
const HALL_X0 = -16, HALL_X1 = 13, BACK_Z = -6, CEIL = 8.5;
const world = new THREE.Group(); scene.add(world);
function checkerTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = mulberry32(5);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const d = (i + j) % 2; g.fillStyle = d ? '#20242e' : '#b9bcc6'; g.fillRect(i * 128, j * 128, 128, 128); }
  for (let k = 0; k < 60; k++) { g.strokeStyle = `rgba(${r() < 0.5 ? '255,255,255' : '40,44,56'},${0.08 + r() * 0.12})`; g.lineWidth = 1 + r() * 2; g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += (r() - 0.5) * 90; y += (r() - 0.5) * 90; g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = 'rgba(10,10,14,0.8)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const marbleMat = new THREE.MeshStandardMaterial({ map: checkerTex(), color: col('#c4c8d4'), roughness: 0.22, metalness: 0.3 });
marbleMat.map.repeat.set((HALL_X1 - HALL_X0 + 4) / 2.4, 20 / 2.4);
box(world, marbleMat, HALL_X0 - 2, HALL_X1 + 0.5, -0.3, 0, BACK_Z, 16);
const terraceMat = new THREE.MeshStandardMaterial({ map: grainCanvas(17, [92, 84, 80], 256, 40), color: col('#d8cabc'), roughness: 0.7 });
terraceMat.map.repeat.set(12, 6);
box(world, terraceMat, HALL_X1 + 0.5, 70, -0.3, 0, BACK_Z, 16);
// alfombra azul con ribete dorado (los actores caminan sobre ella)
const carpetMat = new THREE.MeshStandardMaterial({ map: grainCanvas(23, [40, 52, 96], 256, 26), color: col('#5a6aa8'), roughness: 0.95 });
carpetMat.map.repeat.set(40, 4);
box(world, carpetMat, HALL_X0 + 1, HALL_X1, 0, 0.012, -3.8, 3.2);
const trimMat = new THREE.MeshStandardMaterial({ color: col('#b88a3a'), roughness: 0.35, metalness: 0.9, emissive: col('#ffb040'), emissiveIntensity: 0 });
for (const z of [-3.8, 3.2]) box(world, trimMat, HALL_X0 + 1, HALL_X1, 0, 0.016, z - 0.06, z + 0.06);
// muro de fondo, zócalo, cornisa
const wallMat = new THREE.MeshStandardMaterial({ map: grainCanvas(31, [44, 48, 62], 256, 24), color: col('#9aa2bc'), roughness: 0.8 });
wallMat.map.repeat.set(10, 3);
box(world, wallMat, HALL_X0 - 2, HALL_X1, 0, CEIL, BACK_Z - 0.5, BACK_Z);
box(world, wallMat, HALL_X0 - 2.5, HALL_X0 - 2, 0, CEIL, BACK_Z, 16);                       // muro del fondo del salón (x -18)
const moldMat = new THREE.MeshStandardMaterial({ color: col('#565c70'), roughness: 0.5, metalness: 0.4 });
box(world, moldMat, HALL_X0 - 2, HALL_X1, 0, 0.5, BACK_Z, BACK_Z + 0.12);
box(world, moldMat, HALL_X0 - 2, HALL_X1, CEIL - 0.6, CEIL - 0.3, BACK_Z, BACK_Z + 0.25);
const ceilMat = new THREE.MeshStandardMaterial({ color: col('#1c2030'), roughness: 0.9 });
box(world, ceilMat, HALL_X0 - 2, HALL_X1, CEIL, CEIL + 0.4, BACK_Z, 16);
for (let x = HALL_X0; x < HALL_X1; x += 3) box(world, moldMat, x - 0.1, x + 0.1, CEIL - 0.35, CEIL, BACK_Z, 16);          // vigas del artesonado
// columnas (fondo y columnata lejana del lado abierto)
const colMat = new THREE.MeshStandardMaterial({ map: grainCanvas(37, [150, 150, 160], 128, 30), color: col('#c8ccd8'), roughness: 0.4, metalness: 0.15 });
function column(x, z, h = CEIL - 0.6) {
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, h - 0.9, 20), colMat); sh.position.set(x, 0.45 + (h - 0.9) / 2, z); world.add(sh);
  box(world, colMat, x - 0.5, x + 0.5, 0, 0.45, z - 0.5, z + 0.5); box(world, colMat, x - 0.55, x + 0.55, h - 0.45, h, z - 0.55, z + 0.55);
}
for (let x = HALL_X0 + 1; x <= HALL_X1 - 1; x += 4) column(x, BACK_Z + 0.6);
for (let x = HALL_X0 + 1; x <= HALL_X1 - 1; x += 4) column(x, 15);
// retratos: máscaras sonrientes enmarcadas en oro viejo (el mismo engaño en todas partes)
function maskFaceTex(seed, w = 512, h = 640, cold = 0) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), r = mulberry32(seed);
  const gr = g.createRadialGradient(w * 0.42, h * 0.38, w * 0.05, w / 2, h / 2, w * 0.62);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.7, cold ? '#e4e9f4' : '#f1ede6'); gr.addColorStop(1, cold ? '#b8c2d6' : '#cfc6b8');
  g.fillStyle = gr; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.48, h * 0.48, 0, 0, 7); g.fill();
  g.strokeStyle = '#1a1c24'; g.lineCap = 'round'; g.lineWidth = w * 0.035;
  for (const ex of [0.33, 0.67]) { g.beginPath(); g.arc(w * ex, h * 0.42, w * 0.08, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }         // ojos cerrados "felices"
  g.lineWidth = w * 0.04; g.beginPath(); g.arc(w / 2, h * 0.5, w * 0.24, Math.PI * 0.18, Math.PI * 0.82); g.stroke();                  // sonrisa perfecta
  g.fillStyle = 'rgba(255,150,150,0.18)'; for (const ex of [0.25, 0.75]) { g.beginPath(); g.ellipse(w * ex, h * 0.6, w * 0.07, h * 0.035, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const frameMat = new THREE.MeshStandardMaterial({ color: col('#8a6a30'), roughness: 0.35, metalness: 0.85 });
for (let x = HALL_X0 + 3; x <= HALL_X1 - 3; x += 4) {
  box(world, frameMat, x - 0.95, x + 0.95, 2.1, 4.6, BACK_Z, BACK_Z + 0.1);
  box(world, new THREE.MeshStandardMaterial({ color: col('#12141c'), roughness: 0.8 }), x - 0.8, x + 0.8, 2.25, 4.45, BACK_Z + 0.1, BACK_Z + 0.12);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), new THREE.MeshStandardMaterial({ map: maskFaceTex(100 + x | 0, 256, 320, 1), transparent: true, roughness: 0.6 }));
  m.position.set(x, 3.35, BACK_Z + 0.13); world.add(m);
  const wl = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.4), basic(col('#9cc0ff'), { transparent: true, opacity: 0.12, depthWrite: false })); wl.position.set(x, 5.6, BACK_Z + 0.12); world.add(wl);   // luz de galería
}
// ventanales altos (luz de luna fría)
const winMat = basic(col('#6f94d8'), { transparent: true, opacity: 0.55 });
for (let x = HALL_X0 + 3; x <= HALL_X1 - 3; x += 4) { box(world, winMat, x - 0.6, x + 0.6, 5.4, 7.4, BACK_Z - 0.02, BACK_Z + 0.02); box(world, moldMat, x - 0.04, x + 0.04, 5.4, 7.4, BACK_Z, BACK_Z + 0.06); box(world, moldMat, x - 0.6, x + 0.6, 6.35, 6.45, BACK_Z, BACK_Z + 0.06); }
// arañas de cristal
const crystalMat = new THREE.MeshStandardMaterial({ color: col('#dfe8ff'), roughness: 0.05, metalness: 0.9, emissive: col('#a8c4ff'), emissiveIntensity: 0.6 });
const CHAND = [];
for (const x of [-10, -2, 6]) {
  const g = new THREE.Group(); g.position.set(x, CEIL - 1.9, 0.5); world.add(g);
  box(g, steelMat0(), -0.02, 0.02, 0.5, 1.9, -0.02, 0.02);
  const r = mulberry32(x + 50);
  for (let i = 0; i < 46; i++) { const a = r() * Math.PI * 2, rad = 0.25 + r() * 0.65, y = r() * 0.9 - (rad * 0.6);
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.05 + r() * 0.05), crystalMat); m.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); m.scale.y = 1.8; g.add(m); }
  const L = new THREE.PointLight(col('#b8d0ff'), 16, 14, 1.4); L.position.set(x, CEIL - 2.2, 0.5); scene.add(L); CHAND.push(L);
}
function steelMat0() { return new THREE.MeshStandardMaterial({ color: col('#2c3242'), roughness: 0.35, metalness: 0.8 }); }
// pórtico de salida y terraza con balaustrada
const portMat = new THREE.MeshStandardMaterial({ map: grainCanvas(41, [140, 136, 140], 128, 30), color: col('#d2ccc8'), roughness: 0.6 });
box(world, portMat, HALL_X1, HALL_X1 + 0.6, 0, CEIL + 0.4, BACK_Z - 0.5, -4.2);
box(world, portMat, HALL_X1, HALL_X1 + 0.6, 6.4, CEIL + 0.4, -4.2, 12);
for (let x = HALL_X1 + 1.5; x < 70; x += 0.45) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.8, 8), portMat); b.position.set(x, 0.4, BACK_Z + 0.2); world.add(b); }
box(world, portMat, HALL_X1 + 1.2, 70, 0.8, 0.95, BACK_Z + 0.05, BACK_Z + 0.4);
// paisaje del amanecer más allá de la terraza: colinas en capas
const hillMat = [0, 1, 2].map((k) => new THREE.MeshStandardMaterial({ color: col(['#5a3a3a', '#6e4a40', '#8a6050'][k]), roughness: 1 }));
{ const r = mulberry32(8); for (let i = 0; i < 40; i++) { const k = i % 3, R = 60 + k * 60 + r() * 40, a = -0.9 + r() * 1.8, h = 8 + r() * 20 + k * 6;
    const m = new THREE.Mesh(new THREE.ConeGeometry(14 + r() * 26, h, 7), hillMat[k]); m.position.set(30 + Math.sin(a) * R, h / 2 - 3, -20 - Math.abs(Math.cos(a)) * R); m.scale.z = 0.6; world.add(m); } }

// ------------------------------------------------------------------ las máscaras: losas de piedra/porcelana con una cara sonriente
// cara hacia +x (hacia donde caminan); ancho en z, alto en y, grosor en x
const MASK = { w: 1.0, h: 1.25, d: 0.55 };
const maskStone = new THREE.MeshStandardMaterial({ map: grainCanvas(55, [120, 122, 132], 256, 60), color: col('#c8ccd6'), roughness: 0.75, metalness: 0.05 });
const maskFaceMats = [0, 1, 2, 3, 4].map((k) => new THREE.MeshStandardMaterial({ map: maskFaceTex(200 + k, 512, 640, 0), transparent: true, roughness: 0.25, metalness: 0.05, emissive: col('#ffffff'), emissiveIntensity: 0.3 }));
function makeMask(k) {
  const g = new THREE.Group();
  const shape = new THREE.Shape(); shape.absellipse(0, 0, MASK.w / 2, MASK.h / 2, 0, Math.PI * 2, false, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: MASK.d, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 36 });
  geo.translate(0, 0, -MASK.d);                                             // la cara en z = 0 (local), el grosor hacia atrás
  const slab = new THREE.Mesh(geo, maskStone); g.add(slab);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(MASK.w, MASK.h), maskFaceMats[k]); face.position.z = 0.045; g.add(face);
  const holder = new THREE.Group(); holder.add(g); holder.rotation.y = Math.PI / 2;      // local +z -> mundo +x
  world.add(holder);
  return holder;
}
const MASKS = [0, 1, 2, 3, 4].map(makeMask);
// fragmentos de la máscara del protagonista (porcelana blanca por fuera, piedra por dentro)
const SHARD_N = 46;
const shardFaceMat = new THREE.MeshStandardMaterial({ color: col('#eeeae4'), roughness: 0.25, metalness: 0.05, flatShading: true });
const SHARDS = [];
{ const r = mulberry32(77);
  for (let i = 0; i < SHARD_N; i++) {
    const s = 0.07 + r() * 0.11, geo = r() < 0.5 ? new THREE.TetrahedronGeometry(s) : new THREE.DodecahedronGeometry(s * 0.8);
    const m = new THREE.Mesh(geo, r() < 0.6 ? shardFaceMat : maskStone); m.scale.set(1, 0.45, 1); m.visible = false; world.add(m);
    SHARDS.push({ m, s }); } }


// ------------------------------------------------------------------ cielo del amanecer (se ve más allá del pórtico) y luces
const sunDir = V3(0.86, 0.07, -0.5).normalize();
const skyMat = new THREE.ShaderMaterial({
  uniforms: { uSun: { value: sunDir }, uDawn: { value: 0 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uSun; uniform float uDawn; varying vec3 vD;
    void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0);
      vec3 cold = mix(vec3(0.30, 0.24, 0.30), vec3(0.08, 0.08, 0.16), pow(h, 0.5));
      vec3 warm = mix(vec3(1.0, 0.6, 0.28), vec3(0.3, 0.2, 0.3), pow(h, 0.5));
      vec3 c = mix(cold, warm, uDawn);
      float s = max(dot(d, uSun), 0.0);
      c += vec3(1.0, 0.7, 0.34) * (smoothstep(0.9975, 0.9988, s) * 1.8 + pow(s, 60.0) * 0.8 + pow(s, 8.0) * 0.35) * (0.4 + 0.6 * uDawn);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), skyMat); sky.renderOrder = -5; scene.add(sky);
const SUN_FAR = () => camera.position.clone().add(sunDir.clone().multiplyScalar(490));
const steelMat = steelMat0();
const hemi = new THREE.HemisphereLight(col('#8ea6dc'), col('#1a1e2c'), 1.6); scene.add(hemi);
const moon = new THREE.DirectionalLight(col('#a8c6ff'), 1.2); moon.position.set(-10, 30, -40); scene.add(moon);
const iceL = new THREE.DirectionalLight(col('#9cc4ff'), 0.9); iceL.position.set(10, 12, 30); scene.add(iceL);
const exitL = new THREE.DirectionalLight(col('#ffb070'), 0); exitL.position.set(60, 10, 10); scene.add(exitL);
const warmHemi = new THREE.HemisphereLight(col('#ffc890'), col('#3a2010'), 0); scene.add(warmHemi);
const heroL = new THREE.PointLight(col('#ffb04a'), 0, 9, 1.3); scene.add(heroL);
const heroL2 = new THREE.PointLight(col('#ffb04a'), 0, 14, 1.2); scene.add(heroL2);
// ------------------------------------------------------------------ partículas
function points(n, size, map, blending = THREE.AdditiveBlending) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending, depthWrite: false, toneMapped: false, fog: false }));
  p.frustumCulled = false; p.renderOrder = 6; scene.add(p); return p;
}
const SPARK_N = 2600, DUST_N = 1600, MOTE_N = 700;
const sparkPts = points(SPARK_N, 0.06, DOT), dustPts = points(DUST_N, 0.08, DOT), motePts = points(MOTE_N, 0.04, DOT);
const dusts = [], motes = [];
{ const r = mulberry32(98); for (let i = 0; i < DUST_N; i++) dusts.push({ x: r(), y: r(), z: r(), ph: r() * 6.28, sp: 0.3 + r(), sz: r() }); }
{ const r = mulberry32(99); for (let i = 0; i < MOTE_N; i++) motes.push({ x: r(), y: r(), z: r(), ph: r() * 6.28, sp: 0.3 + r() }); }

// ------------------------------------------------------------------ planos-lienzo de los personajes (oclusión 3D real)
function actorPlane(order, CW = 2048, SZ = 3.6) {
  const c = document.createElement('canvas'); c.width = c.height = CW;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = order; scene.add(m);
  return { c, g: c.getContext('2d'), tex, m, center: V3(0, 0, 0), CW, SZ, PXM: CW / SZ };
}
const PL_A = actorPlane(3);
const PL_S = [0, 1, 2, 3].map(() => actorPlane(2, 1024));
// ------------------------------------------------------------------ personajes 2D de tinta (motor del piloto 02)
const SEG = { torso: 100, uarm: 56, farm: 52, thigh: 64, shin: 64, head: 31, neck: 14 };
const RIG_H = SEG.thigh + SEG.shin + SEG.torso + SEG.neck + SEG.head * 2;
const dv = (a) => { const r = a * Math.PI / 180; return [Math.sin(r), Math.cos(r)]; };
const P = {
  frozen: { lean: 4, head: 26, ua_l: 16, fa_l: 10, ua_r: -12, fa_r: 18, th_l: -2, sh_l: 0, th_r: 3, sh_r: 0 },
  lift: { lean: -3, head: -10, ua_l: 8, fa_l: 14, ua_r: -8, fa_r: 16, th_l: -3, sh_l: 0, th_r: 4, sh_r: 0 },
  stepped: { lean: 4, head: -6, ua_l: 18, fa_l: 22, ua_r: -16, fa_r: 14, th_l: -18, sh_l: -10, th_r: 20, sh_r: -2 },
  stand: { lean: 1, head: -4, ua_l: 10, fa_l: 12, ua_r: -8, fa_r: 14, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  open: { lean: 0, head: -8, ua_l: -25, fa_l: 10, ua_r: -8, fa_r: 14, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  lookUp: { lean: -2, head: -24, ua_l: 8, fa_l: 10, ua_r: -6, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  bow: { lean: 16, head: 30, ua_l: 6, fa_l: 8, ua_r: -6, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  sitPhone: { lean: 22, head: 40, ua_l: 34, fa_l: 82, ua_r: 42, fa_r: 74, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sit: { lean: 4, head: 2, ua_l: 20, fa_l: 50, ua_r: 26, fa_r: 50, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  standTall: { lean: -1, head: -6, ua_l: 60, fa_l: 60, ua_r: 70, fa_r: 50, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
};
const mixP = (a, b, t) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k] ?? a[k], t); return o; };

function joints(p, k) {
  const J = {};
  const tv = dv(180 - p.lean);
  J.hip = [0, 0];
  J.neck = [tv[0] * SEG.torso * k, tv[1] * SEG.torso * k];
  const hv = dv(180 - p.lean - p.head);
  J.head = [J.neck[0] + hv[0] * (SEG.neck + SEG.head) * k, J.neck[1] + hv[1] * (SEG.neck + SEG.head) * k];
  J.sh = [tv[0] * SEG.torso * 0.9 * k, tv[1] * SEG.torso * 0.9 * k];
  for (const s of ['l', 'r']) {
    const e = dv(p['ua_' + s]); J['el_' + s] = [J.sh[0] + e[0] * SEG.uarm * k, J.sh[1] + e[1] * SEG.uarm * k];
    const h = dv(p['ua_' + s] + p['fa_' + s]); J['ha_' + s] = [J['el_' + s][0] + h[0] * SEG.farm * k, J['el_' + s][1] + h[1] * SEG.farm * k];
    const kn = dv(p['th_' + s]); J['kn_' + s] = [kn[0] * SEG.thigh * k, kn[1] * SEG.thigh * k];
    const f = dv(p['th_' + s] + p['sh_' + s]); J['ft_' + s] = [J['kn_' + s][0] + f[0] * SEG.shin * k, J['kn_' + s][1] + f[1] * SEG.shin * k];
  }
  return J;
}

// IK de 2 huesos en pantalla: lleva la mano a target (el codo dobla hacia abajo/afuera)
function solveArm(J, side, target, amt, k, bendSign = 1) {
  if (!target || amt <= 0) return;
  const a = SEG.uarm * k, b = SEG.farm * k, sh = J.sh;
  let dx = target[0] - sh[0], dy = target[1] - sh[1];
  let d = Math.hypot(dx, dy);
  const dd = clamp(d, Math.abs(a - b) + 1, a + b - 0.5);
  const ux = dx / (d || 1), uy = dy / (d || 1);
  const tx = sh[0] + ux * dd, ty = sh[1] + uy * dd;
  const ca = (a * a + dd * dd - b * b) / (2 * a * dd);
  const ang0 = Math.acos(clamp(ca, -1, 1));
  const cand = [ang0, -ang0].map((ang) => [sh[0] + a * (ux * Math.cos(ang) - uy * Math.sin(ang)), sh[1] + a * (ux * Math.sin(ang) + uy * Math.cos(ang))]);
  const [ex, ey] = cand[0][1] >= cand[1][1] ? cand[0] : cand[1];          // codo natural: el más bajo
  const el = J['el_' + side], ha = J['ha_' + side];
  J['el_' + side] = [lerp(el[0], ex, amt), lerp(el[1], ey, amt)];
  J['ha_' + side] = [lerp(ha[0], tx, amt), lerp(ha[1], ty, amt)];
}

function inkStroke(a, b, w, rnd, color) {
  const n = 9, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const L = [], Rt = [];
  const bend = (rnd() - 0.5) * w * 0.3;
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const off = Math.sin(Math.PI * s) * bend + (rnd() - 0.5) * w * 0.07;
    const ww = w * (0.88 + 0.18 * Math.sin(Math.PI * s) + (rnd() - 0.5) * 0.12) / 2;
    const cx = a[0] + dx * s + nx * off, cy = a[1] + dy * s + ny * off;
    L.push([cx + nx * ww, cy + ny * ww]); Rt.push([cx - nx * ww, cy - ny * ww]);
  }
  ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i <= n; i++) ctx.lineTo(L[i][0], L[i][1]);
  for (let i = n; i >= 0; i--) ctx.lineTo(Rt[i][0], Rt[i][1]);
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  for (const [p, r] of [[a, w * 0.47], [b, w * 0.45]]) { ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fill(); }
}
function inkHead(c, r, rnd, color) {
  ctx.beginPath();
  const n = 30, ph = rnd() * 6;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, rr = r * (1 + 0.03 * Math.sin(a * 3 + ph) + (rnd() - 0.5) * 0.025);
    const x = c[0] + Math.cos(a) * rr, y = c[1] + Math.sin(a) * rr;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}

// grietas kintsugi: torso (u 0=cuello..1=cadera, v=ancho) y brazos (a lo largo del hueso)
const CRACKS = (() => {
  const r = mulberry32(77), torso = [], limbs = [];
  const walk = (u, v, du, dv0, steps, depth, list, vmax) => {
    const pts = [[u, v]];
    for (let i = 0; i < steps; i++) {
      u += du * (0.7 + r() * 0.6); v += dv0 + (r() - 0.5) * 0.5; v = clamp(v, -vmax, vmax); u = clamp(u, 0.02, 0.95);
      pts.push([u, v]);
      if (depth < 1 && r() < 0.35) walk(u, v, du, -dv0 + (r() - 0.5) * 0.3, 2 + Math.floor(r() * 2), depth + 1, list, vmax);
    }
    list.push({ pts, depth });
  };
  walk(0.3, 0, -0.07, -0.1, 4, 0, torso, 0.75);
  walk(0.3, 0.05, 0.08, 0.12, 6, 0, torso, 0.75);
  walk(0.32, -0.05, 0.07, -0.14, 5, 0, torso, 0.75);
  limbs.push({ depth: 1, pts: [[0.08, 0.2], [0.2, -0.25], [0.33, 0.15], [0.47, -0.2], [0.6, 0.2], [0.74, -0.15], [0.86, 0.1]] });
  return { torso, limbs };
})();

function drawCrackSet(lines, map, w, g, rnd, delay = 0, dark = 0) {
  const gg = clamp(g - delay);
  if (gg <= 0.01 && dark <= 0.01) return;
  for (const L of lines) {
    const pts = L.pts.map((p) => map(p));
    const path = () => { ctx.beginPath(); pts.forEach((q, i) => { const j = (rnd() - 0.5) * w * 0.015; i ? ctx.lineTo(q[0] + j, q[1] + j) : ctx.moveTo(q[0], q[1]); }); };
    const lw = Math.max(1.3, w * (L.depth ? 0.07 : 0.11));
    // costura oscura (herida abierta / le da nitidez), luego oro, luego núcleo caliente
    ctx.shadowBlur = 0; path(); ctx.strokeStyle = `rgba(22,14,8,${Math.max(gg > 0.01 ? 0.9 : 0, 0.85 * dark)})`; ctx.lineWidth = lw * (gg > 0.01 ? 2.0 : 1.5); ctx.stroke();
    if (gg <= 0.01) continue;
    const c = [lerp(96, 255, gg), lerp(70, 196, gg), lerp(38, 92, gg)].map(Math.round);
    ctx.shadowColor = `rgba(255,170,60,${0.85 * gg})`; ctx.shadowBlur = w * 0.35 * gg * Math.min(1.6, g);
    path(); ctx.strokeStyle = `rgb(${c[0]},${c[1]},${c[2]})`; ctx.lineWidth = lw; ctx.stroke();
    if (gg > 0.5) { ctx.shadowBlur = 0; path(); ctx.strokeStyle = `rgba(255,248,220,${(gg - 0.5) * 1.6})`; ctx.lineWidth = lw * 0.4; ctx.stroke(); }
  }
}
// g: oro (0 apagado .. ~1.8 brillante); dark: visibilidad de las grietas oscuras (heridas sin oro)
function drawCracks(J, w, wT, g, rnd, dark = 0) {
  if (g <= 0.01 && dark <= 0.01) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const n = J.neck, h = J.hip, tx = h[0] - n[0], ty = h[1] - n[1], tl = Math.hypot(tx, ty) || 1, px = -ty / tl, py = tx / tl;
  drawCrackSet(CRACKS.torso, ([u, v]) => [n[0] + tx * u + px * v * wT * 0.5, n[1] + ty * u + py * v * wT * 0.5], wT, g, rnd, 0, dark);
  // brazos (hombro->codo->mano) y piernas (cadera->rodilla->pie): el oro llega después del pecho
  const limb = (A, B, C, delay) => {
    const map = ([u, v]) => {
      const seg = u < 0.5 ? [A, B, u / 0.5] : [B, C, (u - 0.5) / 0.5];
      const [p, q, f] = seg, dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
      return [p[0] + dx * f - dy / l * v * w * 0.5, p[1] + dy * f + dx / l * v * w * 0.5];
    };
    drawCrackSet(CRACKS.limbs, map, w, g, rnd, delay, dark);
  };
  limb(J.sh, J.el_r, J.ha_r, 0.25); limb(J.sh, J.el_l, J.ha_l, 0.4);
  limb(J.hip, J.kn_r, J.ft_r, 0.55); limb(J.hip, J.kn_l, J.ft_l, 0.7);
  ctx.restore();
}

function drawStick(anchor, k, pose, opt) {
  const J0 = joints(pose, k);
  const footY = Math.max(J0.ft_l[1], J0.ft_r[1]);
  const f = opt.facing || 1;
  const ox = anchor[0], oy = opt.anchorHip ? anchor[1] : anchor[1] - footY;
  const J = {};
  for (const key in J0) J[key] = [ox + J0[key][0] * f, oy + J0[key][1]];
  const w = 15 * k * (opt.weight || 1), wT = w * 1.32, hr = SEG.head * k;
  J.k0 = k;
  if (opt.headShift) J.head = [J.head[0] + opt.headShift * k, J.head[1]];
  if (opt.ik) for (const ik of opt.ik) solveArm(J, ik.side, typeof ik.target === 'function' ? ik.target(J) : ik.target, ik.amt, k, ik.bend ?? f);
  const ivory = opt.color || '#f1e6d1', ink = opt.ink || '#120904', back = opt.back || '#c2b49c';
  const bones = (s) => [[J.sh, J['el_' + s]], [J['el_' + s], J['ha_' + s]], [J.hip, J['kn_' + s]], [J['kn_' + s], J['ft_' + s]]];
  const pass = (outline, cOv = null, exW = 0) => {
    const r2 = opt.clean ? () => 0.5 : mulberry32(opt.seed);
    const ex = (outline ? Math.max(3, w * 0.42) : 0) + exW;
    for (const [a, b] of bones('l')) inkStroke(a, b, w + ex, r2, cOv || (outline ? ink : back));
    inkStroke(J.hip, J.neck, wT + ex, r2, cOv || (outline ? ink : ivory));
    for (const [a, b] of bones('r')) inkStroke(a, b, w + ex, r2, cOv || (outline ? ink : ivory));
    inkHead(J.head, hr + ex / 2, r2, cOv || (outline ? ink : ivory));
  };
  ctx.save();
  if (opt.alpha !== undefined) ctx.globalAlpha = opt.alpha;
  if (opt.pre) opt.pre(J);
  // rim-light (regla 3/4 de T2): silueta de luz desplazada hacia la fuente, la tinta encima deja un borde nítido
  if (opt.rim && opt.rim.a > 0.01) {
    ctx.save(); const R = opt.rim;
    ctx.globalAlpha = (opt.alpha ?? 1) * Math.min(1, R.a);
    ctx.shadowColor = R.col; ctx.shadowBlur = (R.blur ?? 5) * k;
    ctx.translate(R.dx * k, R.dy * k); pass(true, R.col, (R.wid ?? 1.6) * k);
    ctx.restore();
  }
  ctx.shadowColor = opt.glow || 'rgba(255,180,90,0.22)'; ctx.shadowBlur = opt.glow === 'none' ? 0 : Math.max(4, 7 * k);
  pass(true);
  ctx.shadowBlur = 0;
  pass(false);
  if (opt.cracks || opt.dark) drawCracks(J, w, wT, opt.cracks || 0, mulberry32(opt.seed + 9), opt.dark || 0);
  ctx.restore();
  J.hr = hr; J.w = w; J.k = k;
  return J;
}

// ------------------------------------------------------------------ texto (zonas seguras TikTok)
const SAFE = { left: 90, right: 150, top: 190, bottom: 280 };          // márgenes T2 (regla 1)
const TEXT_X = (SAFE.left + (W - SAFE.right)) / 2;
const FONT = '"Inter", "DejaVu Sans", sans-serif';
function caption(txt, y, alpha, color = '#f4e7cf', size = 50, pop = 0) {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.font = `800 ${size}px ${FONT}`; ctx.letterSpacing = '2px';
  const maxW = W - SAFE.left - SAFE.right - 20;
  const mw = ctx.measureText(txt).width;
  const s = (mw > maxW ? maxW / mw : 1) * (1 + 0.12 * pop);
  ctx.translate(TEXT_X, y); ctx.scale(s, s);
  ctx.globalAlpha = alpha; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(8,4,2,0.9)'; ctx.strokeText(txt, 0, 0);
  ctx.shadowColor = 'rgba(255,170,80,0.35)'; ctx.shadowBlur = 12;
  ctx.fillStyle = color; ctx.fillText(txt, 0, 0);
  ctx.restore();
}
// ------------------------------------------------------------------ proyección
function project(v) { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; }
const S = (v) => project(v);
const MPU = 1.8 / RIG_H;

// ------------------------------------------------------------------ guion
let EV = null, SH = null, KICKS = [], STEPS = [];
const T = { DROP: 7.235, END: 22, ORB0: 2.2, ORB1: 5.2, RELEASE: 7.0, WALK: 7.8, RETREAT: 15.0 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.13) : 0);
const mix = mixP;
const P8 = {
  upright: { lean: 2, head: -2, ua_l: 60, fa_l: 30, ua_r: 64, fa_r: 26, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  bent: { lean: 62, head: -30, ua_l: 60, fa_l: 20, ua_r: 64, fa_r: 16, th_l: 30, sh_l: -45, th_r: -20, sh_r: -5 },
  crit: { lean: 75, head: -38, ua_l: 60, fa_l: 20, ua_r: 64, fa_r: 16, th_l: 55, sh_l: -85, th_r: -30, sh_r: -25 },
  open: { lean: 50, head: -20, ua_l: 130, fa_l: 10, ua_r: 30, fa_r: 20, th_l: 45, sh_l: -70, th_r: -26, sh_r: -18 },
  relief: { lean: -6, head: -14, ua_l: 22, fa_l: 10, ua_r: -20, fa_r: 12, th_l: -4, sh_l: 0, th_r: 5, sh_r: 0 },
  walk: { lean: 3, head: -6, ua_l: 14, fa_l: 22, ua_r: -12, fa_r: 22, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
};
function breathe(p, t, amt = 1, ph = 0) {
  const b = Math.sin(t * 2 * Math.PI / 3.4 + ph), q = { ...p };
  q.lean += 1.2 * b * amt; q.head += 1.8 * Math.sin(t * 1.3 + ph) * amt;
  q.ua_l += 2.5 * b * amt; q.ua_r -= 2.5 * b * amt; q.fa_l += 3 * Math.sin(t * 1.9 + ph) * amt; q.fa_r += 3 * Math.sin(t * 1.7 + ph + 1) * amt;
  return q;
}
function walk(base, ph, amp, knee = 1.3, arms = 0.9) {
  const p = { ...base }, s = Math.sin(ph), c = Math.cos(ph);
  p.th_l = base.th_l + amp * s; p.th_r = base.th_r - amp * s;
  p.sh_l = base.sh_l - amp * knee * Math.max(0, c); p.sh_r = base.sh_r - amp * knee * Math.max(0, -c);
  p.ua_l = base.ua_l - amp * arms * s; p.ua_r = base.ua_r + amp * arms * s;
  return p;
}
const tremble = (p, t, a, ph) => { const q = { ...p }; const s = Math.sin(t * 43 + ph) * a + Math.sin(t * 61 + ph * 2) * a * 0.6; q.th_l += s; q.th_r -= s; q.lean += s * 0.5; return q; };

// ------------------------------------------------------------------ actores: fila de siluetas con máscaras (carriles en z) + el protagonista
const LANE_H = 1.6;
const SIL = [
  { x: -1.9, z: 0.5, s: 1.0, ph: 0.7 },
  { x: 1.5, z: -0.6, s: 1.03, ph: 1.9 },
  { x: -3.6, z: -1.7, s: 0.98, ph: 3.1 },
  { x: 3.1, z: -2.8, s: 1.02, ph: 4.4, doubt: true },
];
const TRUDGE = 0.26;                                              // m/s, avanzan arrastrando el peso
const trudgeX = (t) => TRUDGE * Math.max(0, t - 2.6) - TRUDGE * 0.4 * (1 - Math.exp(-Math.max(0, t - 2.6) / 0.4));
const bendAt = (t) => smooth(prog(t, 2.5, 4.1));                  // el giro de cámara revela lo doblados que van
let DOUBT_T = 12.6;
function silAt(i, t) {
  const d = SIL[i];
  const stopT = d.doubt ? DOUBT_T : 1e9, tt = Math.min(t, stopT);
  const x = d.x + trudgeX(tt);
  const b = bendAt(t) * (d.doubt ? 1 - 0.3 * smooth(prog(t, stopT, stopT + 0.8)) : 1);
  let p = mix(P8.upright, P8.bent, b);
  const ph = (trudgeX(tt) / 0.32) * Math.PI;
  p = walk(p, ph, 9 * bendAt(t) * (t < stopT ? 1 : 0), 1.0, 0);
  p = tremble(p, t, 1.6 * b, d.ph);
  const r = { anchor: V3(x, 0, d.z), pose: p, b, facing: 1, scale: d.s, g: 0, look: 0, lift: 0 };
  if (d.doubt && t > stopT) { const u = smooth(prog(t, stopT + 0.2, stopT + 1.2)); r.pose.head -= 26 * u; r.lift = 0.22 * u; r.look = u; }
  return r;
}
let STEP_X = [];
function heroX(t) {
  if (t < T.WALK) return trudgeX(Math.min(t, T.ORB1));
  const x0 = trudgeX(T.ORB1);
  let n = 0, last = T.WALK, prev = null;
  for (const k of STEPS) { if (k <= t) { n++; prev = k; } else break; }
  const STR = 0.6;
  const nxt = STEPS.find((k) => k > t);
  const u = prev !== null && nxt ? clamp((t - prev) / (nxt - prev)) : (prev !== null ? clamp((t - prev) / 0.55) : 0);
  return x0 + STR * (Math.max(0, n - 1) + (n > 0 ? smooth(u) : 0)) + (n > 0 ? 0 : 0);
}
function heroAt(t) {
  const r = { anchor: V3(heroX(t), 0, LANE_H), pose: null, b: 0, facing: 1, scale: 1, g: 0.15, hold: 1, ik: [] };
  if (t < T.ORB1) {
    r.b = bendAt(t); r.pose = tremble(walk(mix(P8.upright, P8.bent, r.b), heroX(t) / 0.32 * Math.PI, 9 * r.b, 1.0, 0), t, 2.2 * r.b, 9.1);
  } else if (t < T.RELEASE) {
    const u = smooth(prog(t, T.ORB1, 6.3));
    r.b = 1 + 0.3 * u; r.pose = tremble(mix(P8.bent, P8.crit, u), t, 2.6, 9.1);
    r.pose.head -= 10 * smooth(prog(t, 6.2, 6.6));                  // levanta la mirada hacia la sonrisa falsa
  } else if (t < T.DROP + 0.25) {
    r.b = 1.3; r.hold = 0; r.pose = mix(P8.crit, P8.open, easeOut(prog(t, T.RELEASE, T.RELEASE + 0.18)));
  } else {
    const st = smooth(prog(t, T.DROP + 0.25, 8.6));                // se endereza por completo y respira profundo
    let p = mix(P8.open, P8.relief, st);
    const sigh = Math.max(0, Math.sin((t - 7.9) * Math.PI / 1.6)) * (t < 9.6 ? 1 : 0);
    p.lean -= 5 * sigh; p.ua_l += 8 * sigh; p.ua_r += 8 * sigh; p.head -= 8 * sigh;
    if (STEPS.length && t >= STEPS[0] - 0.05) {
      const i = STEPS.filter((k) => k <= t).length, prev = STEPS[Math.max(0, i - 1)], nxt = STEPS[i] ?? prev + 0.55;
      const ph = (i - 1 + clamp((t - prev) / (nxt - prev))) * Math.PI;
      p = walk(mix(p, P8.walk, smooth(prog(t, STEPS[0] - 0.05, STEPS[0] + 0.4))), ph, 22, 1.25, 0.8);
    }
    r.pose = breathe(p, t, 1); r.hold = 0;
  }
  const glow = smooth(prog(t, 6.3, 6.9));
  r.g = t < T.DROP ? 0.15 + 1.6 * glow : 1.9 + 0.5 * beatPulse(t);
  return r;
}

// ------------------------------------------------------------------ geometría del cuerpo en el mundo (misma cinemática que drawStick)
function worldJoints(act) {
  const k = MPU * (act.scale || 1), J0 = joints(act.pose, k), fy = Math.max(J0.ft_l[1], J0.ft_r[1]), f = act.facing || 1, o = {};
  for (const key in J0) o[key] = V3(act.anchor.x + J0[key][0] * f, act.anchor.y + fy - J0[key][1], act.anchor.z);
  o.hr = SEG.head * k; return o;
}
// la losa va delante de la cara: su cara trasera a 4 cm de la nariz, nunca atraviesa la cabeza
function maskPlace(act, extra = 0) {
  const J = worldJoints(act), f = act.facing;
  const back = J.head.x + f * (J.hr + 0.05 + extra);
  const c = V3(back + f * (MASK.d / 2 + 0.05), J.head.y - lerp(0.02, 0.16, clamp(act.b)), act.anchor.z);
  return { c, back, J };
}
function setMask(m, c, tilt = 0) { m.position.set(c.x - MASK.d / 2 * 0 + 0, c.y, c.z); m.rotation.set(0, Math.PI / 2, 0); m.rotateX(tilt); }

// ------------------------------------------------------------------ planos de los actores
const _fwd = V3(0, 0, 0), _ray = new THREE.Ray(), _pln = new THREE.Plane(), _hit = V3(0, 0, 0), _inv = new THREE.Matrix4();
function placePlane(pl, center) {
  pl.center = center.clone(); pl.m.position.copy(center); pl.m.quaternion.copy(camera.quaternion); pl.m.updateMatrixWorld(true);
}
function toPl(pl, w) {
  _ray.origin.copy(camera.position); _ray.direction.copy(w).sub(camera.position).normalize();
  _pln.setFromNormalAndCoplanarPoint(camera.getWorldDirection(_fwd).clone().negate(), pl.center);
  if (!_ray.intersectPlane(_pln, _hit)) _hit.copy(w);
  const l = _hit.clone().applyMatrix4(_inv.copy(pl.m.matrixWorld).invert());
  return [(l.x / pl.SZ + 0.5) * pl.CW, (0.5 - l.y / pl.SZ) * pl.CW];
}
function drawOnPlane(pl, act, fr, seed, style, center) {
  placePlane(pl, center || act.anchor.clone().add(V3(0, 0.95, 0)));
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  const k = pl.PXM * MPU * (act.scale || 1);
  const ik = (act.ik || []).map((q) => ({ side: q.side, amt: q.amt ?? 1, target: typeof q.target === 'function' ? q.target : toPl(pl, q.target) }));
  // en vista frontal el perfil 2D se ve "de canto": se dibuja mirando a la cámara igual (las piernas quedan rectas)
  const sx = S(act.anchor), sx2 = S(act.anchor.clone().add(V3(act.facing, 0, 0)));
  const fac = Math.abs(sx2[0] - sx[0]) < 8 ? 1 : Math.sign(sx2[0] - sx[0]);
  const J = drawStick(toPl(pl, act.anchor.clone().add(V3(0, 0.015, 0))), k, act.pose, { seed: seed + fr * 7, anchorHip: false, facing: fac, ik, cracks: act.g, ...style });
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  return J;
}

// ------------------------------------------------------------------ fragmentos de la máscara (balística + suelo, reposo sin solaparse)
let SH_D = [];
function buildShards(impact) {
  const r = mulberry32(404), rest = [];
  SH_D = SHARDS.map((s, i) => {
    let p, tries = 0;
    do {
      const a = r() * Math.PI * 2, R = 0.35 + Math.pow(r(), 0.7) * 1.9;
      p = V3(impact.x + Math.cos(a) * R * 1.2, s.s * 0.45 * 0.5 + 0.005, impact.z + Math.sin(a) * R * 0.8);
      tries++;
    } while (tries < 200 && (Math.abs(p.z - LANE_H) < 0.5 || rest.some((q) => q.distanceTo(p) < 0.28) || p.z < -5.2));
    rest.push(p);
    const p0 = impact.clone().add(V3((r() - 0.5) * 0.7, 0.1 + r() * 0.4, (r() - 0.5) * 0.7));
    const T0 = 0.35 + r() * 0.45, g = V3(0, -9.8, 0);
    const v = p.clone().sub(p0).sub(g.clone().multiplyScalar(0.5 * T0 * T0)).multiplyScalar(1 / T0);
    const spin = V3((r() - 0.5) * 18, (r() - 0.5) * 18, (r() - 0.5) * 18), yaw = r() * 6.28;
    return { p0, v, T0, pf: p, spin, yaw };
  });
}
function shardsAt(t) {
  const on = t >= T.DROP;
  SHARDS.forEach((s, i) => {
    s.m.visible = on; if (!on) return;
    const d = SH_D[i], tau = t - T.DROP;
    if (tau < d.T0) {
      s.m.position.copy(d.p0).addScaledVector(d.v, tau); s.m.position.y -= 4.9 * tau * tau;
      s.m.position.y = Math.max(s.m.position.y, d.pf.y);
      const w = 1 - smooth(tau / d.T0);
      s.m.rotation.set(d.spin.x * tau * w, d.yaw + d.spin.y * tau * w, d.spin.z * tau * w);
    } else { s.m.position.copy(d.pf); s.m.rotation.set(0, d.yaw, 0); }
  });
}

// ------------------------------------------------------------------ cámara
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
const GROUP_Z = (LANE_H + SIL[3].z) / 2;
function groupC(t) { return V3(0.2 + trudgeX(t), 1.2, GROUP_Z); }
function shotA(t) {                                               // de frente: la fila de sonrisas perfectas
  const u = smooth(prog(t, 0, T.ORB0)), c = groupC(t);
  return { pos: V3(c.x + lerp(11.4, 10.6, u), 0.95, c.z + 0.1), tgt: V3(c.x, lerp(2.25, 2.15, u), c.z), fov: 60 };
}
function shotOrb(t) {                                             // giro 3D de 90°: de frente a perfil
  const u = easeInOut(prog(t, T.ORB0, T.ORB1)), c = groupC(t);
  const th = u * Math.PI / 2, R = lerp(10.6, 9.2, u);
  return { pos: V3(c.x + R * Math.cos(th), lerp(0.95, 1.85, u), c.z + R * Math.sin(th) + 0.1 * (1 - u)), tgt: V3(c.x + lerp(0, 0.6, u), lerp(2.15, 1.05, u), c.z), fov: lerp(60, 54, u) };
}
function shotB(t) {                                               // cerca, de perfil: casi toca el suelo bajo la losa
  const u = smooth(prog(t, T.ORB1, T.DROP)), hx = heroX(t);
  return { pos: V3(hx + lerp(1.3, 1.0, u), lerp(1.1, 0.95, u), LANE_H + lerp(4.3, 3.6, u)), tgt: V3(hx + 0.75, lerp(0.8, 0.7, u), LANE_H - 0.3), fov: 50 };
}
function orbit(ax, az, R, phi, h, tgtY, tx) {
  const a = THREE.MathUtils.degToRad(phi);
  return { pos: V3(ax + R * Math.cos(a), h, az + R * Math.sin(a)), tgt: V3(ax + tx, tgtY, az - 0.6) };
}
function shotC(t) {                                               // drop: de lado, orbita despacio de perfil a 3/4 mientras camina ligero
  const u = easeInOut(prog(t, T.DROP, T.RETREAT)), hx = heroX(t);
  return { ...orbit(hx, LANE_H, lerp(4.8, 6.0, u), lerp(88, 70, u), lerp(1.3, 1.6, u), lerp(0.85, 1.1, u), lerp(0.6, 1.0, u)), fov: 52 };
}
function shotD(t) {                                               // la cámara retrocede: él hacia la salida ámbar, ellos atrás doblados
  const u = easeInOut(prog(t, T.RETREAT, T.END)), hx = heroX(t);
  return { ...orbit(hx, LANE_H, lerp(6.0, 10.8, u), lerp(70, 84, u), lerp(1.6, 2.2, u), lerp(1.1, 1.9, u), lerp(1.0, -2.2, u)), fov: lerp(52, 60, u) };
}
function camAt(t) {
  let c;
  if (t < T.ORB0) c = shotA(t);
  else if (t < T.ORB1) c = shotOrb(t);
  else if (t < T.DROP) c = shotB(t);
  else if (t < T.RETREAT) c = shotC(t);
  else c = shotD(t);
  c = { pos: c.pos.clone(), tgt: c.tgt.clone(), fov: c.fov };
  const sc = Math.max(1, c.pos.distanceTo(c.tgt) / 6);
  c.pos.x += n1(t) * 0.06 * sc; c.pos.y += n2(t) * 0.05 * sc;
  const sh = (t >= T.DROP ? 0.13 * Math.exp(-(t - T.DROP) / 0.18) : 0);
  if (sh > 0.001) { c.pos.x += Math.sin(t * 91) * sh; c.pos.y += Math.cos(t * 77) * sh; }
  const punch = 0.012 * beatPulse(t) + 0.05 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.2) : 0);
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}

// ------------------------------------------------------------------ partículas
let SPB = [], SPK = [];
function buildSparks() {
  const r = mulberry32(2030); SPK = [];
  for (const b of SPB) for (let i = 0; i < b.n && SPK.length < SPARK_N; i++) {
    const a = r() * Math.PI * 2, el = (r() - 0.3) * Math.PI * 0.9, sp = b.sp * (0.35 + r() * 0.9);
    const off = b.rad ? V3(Math.cos(a) * b.rad * r(), (r() - 0.5) * (b.hy || 0), Math.sin(a) * b.rad * r() * 0.4) : V3(0, 0, 0);
    SPK.push({ b, off, vx: Math.cos(a) * Math.cos(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp * 0.5, vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
}
function particlesAt(t, kp, dawn) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt = s ? t - s.b.t : -1;
    if (!s || !(dt >= 0 && dt < s.life)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    pa.setXYZ(i, s.b.pos.x + s.off.x + s.vx * dt, Math.max(0.02, s.b.pos.y + s.off.y + s.vy * dt - (s.b.grav ?? 2.5) * dt * dt), s.b.pos.z + s.off.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * (s.b.g ?? 1.6), cc = s.b.col;
    ca.setXYZ(i, v * cc[0], v * cc[1], v * cc[2]);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  // polvo dorado que se eleva desde los pedazos y alrededor de él
  const hx = heroX(t), da = dustPts.geometry.attributes.position, dc = dustPts.geometry.attributes.color;
  for (let i = 0; i < DUST_N; i++) {
    const m = dusts[i], age = Math.max(0, t - T.DROP), rise = ((m.y * 4 + age * (0.25 + 0.35 * m.sp)) % 4);
    da.setXYZ(i, hx - 6 + m.x * 14 + Math.sin(t * 0.5 * m.sp + m.ph) * 0.3, 0.05 + rise, LANE_H - 3.5 + m.z * 6);
    const v = (t >= T.DROP ? 1 : 0) * (0.25 + 0.75 * m.sz) * Math.sin(Math.PI * rise / 4) * (0.6 + 0.4 * Math.sin(t * 2 * m.sp + m.ph)) * (1 + 0.6 * kp);
    dc.setXYZ(i, v, v * 0.68, v * 0.3);
  }
  da.needsUpdate = true; dc.needsUpdate = true;
  // motas frías de la galería (polvo en la luz de luna)
  const ma = motePts.geometry.attributes.position, mc = motePts.geometry.attributes.color;
  for (let i = 0; i < MOTE_N; i++) {
    const m = motes[i];
    ma.setXYZ(i, -12 + m.x * 34, 0.3 + m.y * 7 + Math.sin(t * 0.3 * m.sp + m.ph) * 0.2, -5 + m.z * 9);
    const v = (0.2 + 0.3 * m.sp) * (1 - 0.6 * dawn);
    mc.setXYZ(i, v * 0.6, v * 0.75, v);
  }
  ma.needsUpdate = true; mc.needsUpdate = true;
}

// ------------------------------------------------------------------ 2D
function halo(x, y, r, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${Math.min(1, a)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function vignette(a) {
  const rg = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.3, W / 2, H * 0.5, H * 0.8);
  rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, `rgba(2,2,3,${a})`);
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
}
function godRays(x, y, a, t) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const r = mulberry32(77), L = 2300;
  for (let i = 0; i < 22; i++) {
    const th = i / 22 * Math.PI * 2 + (r() - 0.5) * 0.2 + t * 0.012, wd = 0.03 + r() * 0.07, op = (0.05 + r() * 0.1) * (0.75 + 0.25 * Math.sin(t * 0.8 + i));
    const g = ctx.createRadialGradient(x, y, 0, x, y, L);
    g.addColorStop(0, `rgba(255,196,120,${op * a})`); g.addColorStop(0.5, `rgba(255,170,90,${op * a * 0.35})`); g.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(th - wd) * L, y + Math.sin(th - wd) * L); ctx.lineTo(x + Math.cos(th + wd) * L, y + Math.sin(th + wd) * L); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LABEL_BOXES = [];
function label(txt, x, y, a, rgb, size = 40) {
  if (a <= 0.01) return;
  ctx.save(); ctx.font = `800 ${size}px ${FONT}`; ctx.letterSpacing = '3px';
  const tw = ctx.measureText(txt).width, pw = tw + 44, ph = size + 26;
  const cx = clamp(x, SAFE.left + pw / 2, W - SAFE.right - pw / 2), cy = clamp(y, SAFE.top + ph / 2, H - SAFE.bottom - ph / 2);
  LABEL_BOXES.push({ txt, x0: cx - pw / 2, x1: cx + pw / 2, y0: cy - ph / 2, y1: cy + ph / 2 });
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(6,6,10,0.75)'; rrect(ctx, cx - pw / 2, cy - ph / 2, pw, ph, ph / 2); ctx.fill();
  ctx.strokeStyle = `rgba(${rgb},0.9)`; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = `rgba(${rgb},0.8)`; ctx.shadowBlur = 14;
  ctx.fillStyle = `rgb(${rgb})`; ctx.fillText(txt, cx, cy + 2);
  ctx.restore();
}

// ------------------------------------------------------------------ render
let showSafe = false, IMPACT = null, FALL_G = 9.8, FALL0 = null;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t);
  LABEL_BOXES.length = 0;
  const c = camAt(t);
  camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld();
  const df = t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.22) : 0;
  const dawn = smooth(prog(t, 8.0, 15.5));
  const post = t >= T.DROP;
  const coldRim = { col: 'rgba(165,212,255,0.95)', dx: -1.5, dy: -1.6, wid: 1.8, blur: 4, a: 1 };
  const goldRim = { col: 'rgba(255,204,120,0.95)', dx: 0.4, dy: -1.6, wid: 2.0, blur: 7, a: 1 };
  // ---- siluetas y sus losas
  SIL.forEach((d, i) => {
    const a = silAt(i, tq), mp = maskPlace(a, a.lift);
    const hands = [V3(mp.back - 0.03, mp.c.y + 0.22, a.anchor.z), V3(mp.back - 0.03, mp.c.y - 0.2, a.anchor.z)];
    a.ik = [{ side: 'r', target: hands[0] }, { side: 'l', target: hands[1] }];
    const sty = { color: '#2a3c66', back: '#22304f', ink: '#04060c', glow: 'rgba(90,170,255,0.5)', rim: coldRim };
    drawOnPlane(PL_S[i], a, fr, 20 + i * 5, sty, a.anchor.clone().add(V3(0, 0.95, 0)));
    setMask(MASKS[i], mp.c, -0.12 * a.b - (a.look ? 0.25 * a.look : 0));
  });
  // ---- protagonista y su losa (cae al soltarla y estalla exactamente en el drop)
  const A = heroAt(tq);
  const hm = maskPlace({ ...A, pose: A.hold ? A.pose : heroAt(Math.min(tq, T.RELEASE - 0.01)).pose, b: A.b });
  if (t < T.RELEASE) {
    A.ik = [{ side: 'r', target: V3(hm.back - 0.03, hm.c.y + 0.22, LANE_H) }, { side: 'l', target: V3(hm.back - 0.03, hm.c.y - 0.2, LANE_H) }];
    setMask(MASKS[4], hm.c, -0.2 * clamp(A.b)); MASKS[4].visible = true; FALL0 = hm.c.clone();
  } else if (t < T.DROP) {
    const c0 = FALL0 || hm.c, bottom = c0.y - MASK.h / 2;
    FALL_G = 2 * Math.max(0.02, bottom - 0.02) / Math.pow(T.DROP - T.RELEASE, 2);
    const dt = t - T.RELEASE, cc = c0.clone(); cc.y -= 0.5 * FALL_G * dt * dt; cc.x += 0.25 * dt;
    setMask(MASKS[4], cc, -0.2 - 0.9 * dt); MASKS[4].visible = true;
  } else MASKS[4].visible = false;
  if (!IMPACT) { const h0 = maskPlace({ ...heroAt(T.RELEASE - 0.02) }); IMPACT = V3(h0.c.x + 0.06, 0.05, LANE_H); buildShards(IMPACT); }
  shardsAt(t);
  const Ja = drawOnPlane(PL_A, A, fr, 1, { rim: post ? goldRim : coldRim, glow: post ? 'rgba(255,190,100,0.6)' : 'rgba(255,180,90,0.25)' }, A.anchor.clone().add(V3(0, 0.95, 0)));
  // ---- luces
  const hx = heroX(t);
  heroL.position.set(hx + 0.3, 1.2, LANE_H + 0.8); heroL.intensity = post ? 8 + 8 * kp : 0.8 * A.g;
  heroL2.position.set(hx + 0.2, 2.6, LANE_H - 1.5); heroL2.intensity = post ? 14 * smooth(prog(t, T.DROP, T.DROP + 0.8)) : 0;      // su luz llena el pasillo oscuro
  trimMat.emissiveIntensity = post ? 0.4 + 0.5 * kp : 0;
  for (const L of CHAND) L.intensity = lerp(16, 9, dawn);
  scene.fog = new THREE.FogExp2(col('#0c1222').lerp(col('#a06a48'), dawn), lerp(0.03, 0.012, dawn));
  skyMat.uniforms.uDawn.value = smooth(prog(t, 7.6, 15));
  hemi.intensity = lerp(1.6, 0.9, dawn); moon.intensity = lerp(1.2, 0.4, dawn); iceL.intensity = lerp(0.9, 0.35, dawn);
  exitL.intensity = 3.2 * dawn; warmHemi.intensity = 1.4 * dawn;
  renderer.toneMappingExposure = 1.05 + 0.5 * df;
  particlesAt(t, kp, dawn);
  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  // ---- luces 2D
  const sd = skyMat.uniforms.uDawn.value;
  if (sd > 0) { const sp = S(SUN_FAR()); if (sp[2] < 1) { godRays(sp[0], sp[1], sd, t); halo(sp[0], sp[1], 700, '255,190,110', 0.45 * sd); } }
  { const p = S(V3(hx + 0.1, 1.15, LANE_H)); if (post) halo(p[0], p[1], 260 + 60 * kp, '255,180,80', 0.3 + 0.2 * kp); else halo(p[0], p[1], 120, '255,180,80', 0.35 * smooth(prog(t, 6.3, 6.9))); }
  // ---- grading
  ctx.globalCompositeOperation = 'multiply';
  const warm = Math.max(dawn, 0.42 * smooth(prog(t, T.DROP, T.DROP + 0.6)));
  const gc = [lerp(186, 255, warm), lerp(204, 226, warm), lerp(242, 196, warm)].map(Math.round);
  ctx.fillStyle = `rgb(${gc.join(',')})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const fl = 0.6 * df;
  if (fl > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,150,${fl})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (Math.abs(t - T.ORB1) < 0.04) { ctx.fillStyle = `rgba(0,0,0,${0.85 * (1 - Math.abs(t - T.ORB1) / 0.04)})`; ctx.fillRect(0, 0, W, H); }
  vignette(lerp(0.55, 0.4, dawn));
  // ---- pills de concepto (clamp T2)
  { const p = S(groupC(t).add(V3(0, 1.55, 0))); label('APARENTAR', p[0], Math.max(p[1], 520), smooth(prog(t, 0.4, 0.7)) * (1 - smooth(prog(t, 4.6, 5.0))), '150,205,255', 42); }
  { const p = S(V3(hx, 2.35, LANE_H)); label('SER REAL', p[0], Math.max(p[1], 520), smooth(prog(t, 8.3, 8.6)) * (1 - smooth(prog(t, 12.6, 13.0))), '255,206,120', 42); }
  // ---- textos (degradado oscuro detrás: regla 2)
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.22, `rgba(5,3,3,${0.68 * a})`); g.addColorStop(0.78, `rgba(5,3,3,${0.68 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 4.75, 5.0)));
  band(220, 420, aIntro);
  caption('FINGIR QUE ESTÁS BIEN', 300, aIntro, '#e6eefb', 58);
  caption('PESA MÁS QUE CAER.', 376, aIntro, '#e6eefb', 62);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.12)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.12));
  band(222, a2 > 0 ? 610 : 430, Math.max(a1, a2));
  caption('SUELTA LA MÁSCARA.', 330, a1, '#fff1d6', 62, pop(SH.txt1));
  caption('TUS CICATRICES', 478, a2, '#ffcf73', 62, pop(SH.txt2));
  caption('NO TE HACEN DÉBIL.', 554, a2, '#ffcf73', 64, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__labels = LABEL_BOXES.slice();
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop; T.RELEASE = Math.min(EV.release, SH.drop - 0.2);
  KICKS = SH.kicks.map((k) => k.t); STEPS = SH.steps;
  // el que duda se detiene justo cuando él pasa a su lado
  for (let t = 9; t < 18; t += 0.02) { const d = SIL[3]; if (heroX(t) >= d.x + trudgeX(t) - 0.4) { DOUBT_T = t; break; } }
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  const GOLD = [1.0, 0.72, 0.36], WHITE = [0.9, 0.92, 1.0];
  const h0 = maskPlace({ ...heroAt(T.RELEASE - 0.02) }); IMPACT = V3(h0.c.x + 0.06, 0.05, LANE_H); buildShards(IMPACT);
  SPB = [];
  SPB.push({ t: T.DROP, pos: IMPACT.clone().add(V3(0, 0.15, 0)), n: 380, sp: 3.6, up: 0.4, life: 0.9, g: 1.3, col: WHITE, grav: 6, rad: 0.4 });
  SPB.push({ t: T.DROP, pos: V3(heroX(T.DROP), 1.0, LANE_H), n: 420, sp: 4.0, up: 0.6, life: 1.3, g: 1.6, col: GOLD, grav: 1.4, rad: 0.4 });
  for (const k of STEPS) SPB.push({ t: k, pos: V3(heroX(k + 0.05), 0.04, LANE_H), n: 26, sp: 1.1, up: 0.9, life: 0.9, g: 1.5, col: GOLD, grav: 0.6, rad: 0.2 });
  buildSparks();
  return { SH: { drop: SH.drop, steps: STEPS.length }, doubt: +DOUBT_T.toFixed(2), impact: [IMPACT.x.toFixed(2), IMPACT.z] };
};
window.__ready = true;
