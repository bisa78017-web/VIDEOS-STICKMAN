// S2 E03 (ES) - "EL ESPEJO QUE MIENTE" - temporada 2, 100% original
// Cuarto frío azul-gris. El stickman kintsugi frente a un espejo monolítico gigante: su reflejo es DIMINUTO, encorvado,
// gris y agrietado. Duda, se mira las manos, el oro se enciende del pecho al puño, golpea: el espejo estalla en cientos de
// cristales 3D que caen en cámara lenta. Detrás no había pared: una catedral/horizonte ámbar con rayos de sol. Cruza el
// marco vacío sobre el cristal roto y, tras el micro-respiro, proyecta una sombra DORADA GIGANTE.
// Three.js (cuarto, espejo, cristales instanciados, catedral, cielo, 30 fps) + stickmen 2D de tinta (12 fps) en planos 3D.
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
function marbleCanvas(seed, base, vein, size = 512) {
  const r = mulberry32(seed), c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, size, size);
  g.strokeStyle = vein; g.lineCap = 'round';
  for (let k = 0; k < 18; k++) {
    let x = r() * size, y = r() * size, a = r() * 6; g.lineWidth = 0.6 + r() * 1.8; g.globalAlpha = 0.25 + r() * 0.4; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 40; s++) { a += (r() - 0.5) * 0.6; x += Math.cos(a) * 12; y += Math.sin(a) * 12; g.lineTo(x, y); }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ------------------------------------------------------------------ geografía
const MZ = -3.0;                                   // plano del espejo
const MIR = { w: 5.6, h: 8.0 };                    // hueco del espejo (x -2.8..2.8, y 0..8)
const ROOM = { x: 4.2, h: 9.5, front: 6.0 };
scene.background = col('#020307');

// ---- el cuarto frío (delante del espejo) y su reflejo (detrás, solo antes del golpe)
const coldStone = new THREE.MeshStandardMaterial({ map: grainCanvas(4, [70, 78, 92]), color: col('#8a94a8'), roughness: 0.85, metalness: 0.1 });
coldStone.map.repeat.set(4, 4);
const coldFloorMat = new THREE.MeshStandardMaterial({ map: marbleCanvas(3, '#262d3a', '#7f8ea8'), color: col('#8a95aa'), roughness: 0.35, metalness: 0.45 });
coldFloorMat.map.repeat.set(4, 4);
function roomShell(sign, grp) {                     // sign = 1: cuarto real (z > MZ); -1: cuarto reflejado
  const L = ROOM.front - MZ, zc = MZ + sign * L / 2;
  const f = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.x * 2, L), coldFloorMat); f.rotation.x = -Math.PI / 2; f.position.set(0, 0, zc); grp.add(f);
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, ROOM.h, L), coldStone); w.position.set(sx * (ROOM.x + 0.25), ROOM.h / 2, zc); grp.add(w); }
  for (const sx of [-3.6, 3.6]) for (let z = MZ + sign * 2.2; Math.abs(z - MZ) < L; z += sign * 3.0) {    // pilastras
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, ROOM.h, 0.6), coldStone); p.position.set(sx, ROOM.h / 2, z); grp.add(p);
  }
  if (sign < 0) { const b = new THREE.Mesh(new THREE.BoxGeometry(ROOM.x * 2, ROOM.h, 0.4), coldStone); b.position.set(0, ROOM.h / 2, MZ - L); grp.add(b); }
}
const realRoom = new THREE.Group(); scene.add(realRoom); roomShell(1, realRoom);
const mirWorld = new THREE.Group(); scene.add(mirWorld); roomShell(-1, mirWorld);
// muro que rodea al espejo
function wallBox(x0, x1, y0, y1, z, d = 0.5, mat = coldStone) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, d), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z - d / 2); scene.add(m); return m; }
wallBox(-ROOM.x - 0.5, -MIR.w / 2, 0, ROOM.h, MZ);
wallBox(MIR.w / 2, ROOM.x + 0.5, 0, ROOM.h, MZ);
wallBox(-MIR.w / 2, MIR.w / 2, MIR.h, ROOM.h, MZ);
// marco de hierro con bisel plateado
const frameMat = new THREE.MeshStandardMaterial({ color: col('#20242c'), roughness: 0.35, metalness: 0.9 });
const bevelMat = new THREE.MeshStandardMaterial({ color: col('#aab6c8'), roughness: 0.2, metalness: 1.0, emissive: col('#1a2230'), emissiveIntensity: 0.6 });
for (const [x, y, w, h] of [[-MIR.w / 2 - 0.12, MIR.h / 2, 0.24, MIR.h + 0.24], [MIR.w / 2 + 0.12, MIR.h / 2, 0.24, MIR.h + 0.24], [0, MIR.h + 0.12, MIR.w + 0.48, 0.24]]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.36), frameMat); m.position.set(x, y, MZ + 0.12); scene.add(m);
  const b = new THREE.Mesh(new THREE.BoxGeometry(w * (w < 1 ? 0.35 : 1), h * (h < 1 ? 0.35 : 1), 0.38), bevelMat); b.position.set(x + (w < 1 ? -Math.sign(x) * 0.08 : 0), y - (h < 1 ? 0.08 : 0), MZ + 0.12); scene.add(b);
}
const sill = new THREE.Mesh(new THREE.BoxGeometry(MIR.w + 0.48, 0.025, 0.3), frameMat); sill.position.set(0, 0.0125, MZ + 0.05); scene.add(sill);
// filo luminoso del espejo (frío; se vuelve ámbar al abrirse)
const edgeMat = new THREE.MeshBasicMaterial({ color: col('#a8ccff'), toneMapped: false, fog: false });
const EDGES = [];
for (const [x, y, w, h] of [[-MIR.w / 2, MIR.h / 2, 0.035, MIR.h], [MIR.w / 2, MIR.h / 2, 0.035, MIR.h], [0, MIR.h, MIR.w, 0.035], [0, 0.03, MIR.w, 0.03]]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), edgeMat); m.position.set(x, y, MZ + 0.32); scene.add(m); EDGES.push(m);
}

// ---- el cristal (lienzo: tinte, vetas de brillo y grietas)
const GL = { CW: 1024, CH: Math.round(1024 * MIR.h / MIR.w) };
const glassC = document.createElement('canvas'); glassC.width = GL.CW; glassC.height = GL.CH;
const glassG = glassC.getContext('2d');
const glassTex = new THREE.CanvasTexture(glassC); glassTex.colorSpace = THREE.SRGBColorSpace;
const glass = new THREE.Mesh(new THREE.PlaneGeometry(MIR.w, MIR.h), new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
glass.position.set(0, MIR.h / 2, MZ + 0.02); glass.renderOrder = 4; scene.add(glass);
const glassUV = (p) => [(p.x / MIR.w + 0.5) * GL.CW, (1 - p.y / MIR.h) * GL.CH];

// ---- cristales rotos (instanciados)
const SH_N = 720;
const shardShape = new THREE.Shape([[-0.5, -0.5], [0.5, -0.25], [-0.05, 0.65]].map(([x, y]) => new THREE.Vector2(x, y)));
const shardMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.8, toneMapped: false, fog: true });
const shards = new THREE.InstancedMesh(new THREE.ShapeGeometry(shardShape), shardMat, SH_N);
shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage); shards.frustumCulled = false; shards.renderOrder = 5; scene.add(shards);
shards.setColorAt(0, col('#ffffff'));
const SHD = [];

// ------------------------------------------------------------------ la catedral ámbar (detrás del espejo)
const cathedral = new THREE.Group(); scene.add(cathedral);
const warmFloorMat = new THREE.MeshStandardMaterial({ map: marbleCanvas(21, '#3a2416', '#d8a060'), color: col('#c49068'), roughness: 0.25, metalness: 0.55 });
warmFloorMat.map.repeat.set(8, 30);
{ const f = new THREE.Mesh(new THREE.PlaneGeometry(60, 160), warmFloorMat); f.rotation.x = -Math.PI / 2; f.position.set(0, 0, MZ - 80); cathedral.add(f); }
const warmStone = new THREE.MeshStandardMaterial({ map: marbleCanvas(22, '#5a3a26', '#e0b080'), color: col('#d0a27a'), roughness: 0.5, metalness: 0.25 });
const COLS = [];
for (const sx of [-3.4, 3.4, -8.2, 8.2]) for (let z = MZ - 3.0; z > MZ - 64; z -= 4.2) {
  const h = 13;
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, h, 24), warmStone); c.position.set(sx, h / 2, z); cathedral.add(c); COLS.push(c);
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 1.2), warmStone); b.position.set(sx, 0.2, z); cathedral.add(b);
  const cp = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.35, 1.15), warmStone); cp.position.set(sx, h, z); cathedral.add(cp);
  if (Math.abs(sx) < 5) {                                   // arcos ojivales de lado a lado
    const pts = [];
    for (let k = 0; k <= 30; k++) { const u = k / 30, x = lerp(-3.4, 3.4, u), y = h + 4.2 * Math.pow(Math.sin(Math.PI * u), 0.6); pts.push(V3(x, y, z)); }
    if (sx < 0) cathedral.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.22, 8, false), warmStone));
    const pts2 = [];
    for (let k = 0; k <= 20; k++) { const u = k / 20; pts2.push(V3(sx, h + 3.2 * Math.pow(Math.sin(Math.PI * u), 0.6), z - 4.2 * u)); }
    cathedral.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 30, 0.18, 8, false), warmStone));
  }
}
const SKY_C = V3(0, 0, MZ - 20);
const sunDir = V3(0.0, 0.035, -1).normalize();
const skyMat = new THREE.ShaderMaterial({
  uniforms: { uSun: { value: sunDir }, uAmt: { value: 1 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uSun; uniform float uAmt; varying vec3 vD;
    void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0);
      vec3 c = mix(vec3(0.95, 0.52, 0.2), vec3(0.30, 0.17, 0.16), pow(h, 0.42));
      float s = max(dot(d, uSun), 0.0);
      c += vec3(1.0, 0.66, 0.3) * (smoothstep(0.9975, 0.9988, s) * 1.4 + pow(s, 60.0) * 0.6 + pow(s, 8.0) * 0.18);
      gl_FragColor = vec4(c * uAmt, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), skyMat);
sky.position.copy(SKY_C); sky.renderOrder = -5; cathedral.add(sky);
const SUN_W = SKY_C.clone().add(sunDir.clone().multiplyScalar(178));
// haces volumétricos (planos aditivos) que vienen del sol hacia la cámara, entre las columnas
const rayMat = (op) => new THREE.ShaderMaterial({
  uniforms: { uOp: { value: op } },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform float uOp; varying vec2 vU; void main(){ float a = uOp * pow(vU.y, 1.4) * smoothstep(0.0, 0.35, vU.x) * smoothstep(1.0, 0.65, vU.x); gl_FragColor = vec4(vec3(1.0, 0.68, 0.32) * a, a); }',
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
});
const RAYS = [];
{
  const r = mulberry32(31);
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4 + r() * 1.6, 46), rayMat(0));
    m.geometry.rotateX(-Math.PI / 2); m.geometry.translate(0, 0, -23);       // uv.y = 1 en el extremo lejano (sol)
    m.position.set((r() - 0.5) * 7.5, 0.5 + r() * 4.5, MZ - 1.0 + (r() - 0.5) * 2); m.rotation.set(0.07 + r() * 0.06, (r() - 0.5) * 0.12, (r() - 0.5) * 0.4);
    m.userData.op = 0.06 + r() * 0.08; m.userData.ph = r() * 6; m.renderOrder = 3; cathedral.add(m); RAYS.push(m);
  }
}

// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#6c84b4'), col('#0a0c14'), 1.1); scene.add(hemi);
const coldKey = new THREE.DirectionalLight(col('#a8c6ff'), 1.8); coldKey.position.set(4, 9, 6); scene.add(coldKey);
const mirLamp = new THREE.PointLight(col('#7aa6ff'), 8, 9, 1.4); mirLamp.position.set(0, 7.0, MZ + 2.0); scene.add(mirLamp);
const fistL = new THREE.PointLight(col('#ffb44a'), 0, 3.5, 1.5); scene.add(fistL);
const sunL = new THREE.DirectionalLight(col('#ffb070'), 0); sunL.position.copy(SUN_W); sunL.target.position.set(0, 0, MZ); scene.add(sunL); scene.add(sunL.target);
const warmFill = new THREE.HemisphereLight(col('#ffc890'), col('#3a2010'), 0); scene.add(warmFill);
const holeL = new THREE.PointLight(col('#ffa24a'), 0, 14, 1.2); holeL.position.set(0, 3.0, MZ - 0.5); scene.add(holeL);

// ------------------------------------------------------------------ partículas
function points(n, size, map, blending = THREE.AdditiveBlending) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending, depthWrite: false, toneMapped: false, fog: false }));
  p.frustumCulled = false; p.renderOrder = 6; scene.add(p); return p;
}
const SPARK_N = 2200, MOTE_N = 900, DUST_N = 1100;
const sparkPts = points(SPARK_N, 0.05, DOT), motePts = points(MOTE_N, 0.035, DOT), dustPts = points(DUST_N, 0.06, DOT);
const motes = [], dusts = [];
{ const r = mulberry32(99); for (let i = 0; i < MOTE_N; i++) motes.push({ x: r(), y: r(), z: r(), ph: r() * 6.28, sp: 0.3 + r(), sz: r() }); }
{ const r = mulberry32(98); for (let i = 0; i < DUST_N; i++) dusts.push({ x: r(), y: r(), z: r(), ph: r() * 6.28, sp: 0.3 + r(), sz: r() }); }

// ------------------------------------------------------------------ planos-lienzo de los personajes (oclusión 3D real)
const PL = { SZ: 3.6, CW: 2048 };
const PXM = PL.CW / PL.SZ;
function actorPlane(order) {
  const c = document.createElement('canvas'); c.width = c.height = PL.CW;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(PL.SZ, PL.SZ), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = order; scene.add(m);
  return { c, g: c.getContext('2d'), tex, m, center: V3(0, 0, 0) };
}
const PL_A = actorPlane(6), PL_R = actorPlane(2);
// sombra en el suelo (lienzo horizontal): normal antes del respiro, DORADA GIGANTE después
const SHW = { w: 7, l: 14, CW: 1024, CH: 2048 };
const shC = document.createElement('canvas'); shC.width = SHW.CW; shC.height = SHW.CH;
const shG = shC.getContext('2d');
const shTex = new THREE.CanvasTexture(shC); shTex.colorSpace = THREE.SRGBColorSpace;
const shadowPl = new THREE.Mesh(new THREE.PlaneGeometry(SHW.w, SHW.l), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
shadowPl.rotation.x = -Math.PI / 2; shadowPl.renderOrder = 5.5; scene.add(shadowPl);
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
let EV = null, SH = null, KICKS = [];
const T = { PRE: 7.7, DROP: 7.985, END: 22, CUT_B: 5.2, B0: 13.32, HIT: 14.14 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.13) : 0);
function keys(K, t) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], smooth((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])));
  return K[K.length - 1][1];
}
const mix = mixP;
const P3 = {
  stand: { lean: 3, head: 8, ua_l: 10, fa_l: 18, ua_r: -8, fa_r: 20, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  reach: { lean: 9, head: 2, ua_l: 6, fa_l: 22, ua_r: 74, fa_r: 16, th_l: -8, sh_l: 4, th_r: 12, sh_r: -2 },
  lookDown: { lean: 10, head: 34, ua_l: 8, fa_l: 16, ua_r: -6, fa_r: 18, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  hands: { lean: 8, head: 30, ua_l: 38, fa_l: 92, ua_r: 50, fa_r: 84, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  fist: { lean: 2, head: 2, ua_l: 16, fa_l: 34, ua_r: 26, fa_r: 118, th_l: -12, sh_l: 4, th_r: 14, sh_r: -4 },
  windup: { lean: -9, head: 2, ua_l: 58, fa_l: 44, ua_r: -72, fa_r: 112, th_l: 22, sh_l: -14, th_r: -20, sh_r: 6 },
  punch: { lean: 17, head: -4, ua_l: -28, fa_l: 82, ua_r: 88, fa_r: 2, th_l: 28, sh_l: -18, th_r: -26, sh_r: 8 },
  awe: { lean: -3, head: -16, ua_l: 14, fa_l: 22, ua_r: 20, fa_r: 26, th_l: -6, sh_l: 2, th_r: 6, sh_r: -2 },
  walk: { lean: 4, head: -8, ua_l: 14, fa_l: 26, ua_r: -12, fa_r: 26, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  // el reflejo: encorvado, pequeño, con miedo
  hunch: { lean: 26, head: 32, ua_l: 26, fa_l: 72, ua_r: 34, fa_r: 66, th_l: 24, sh_l: -34, th_r: 16, sh_r: -28 },
  cower: { lean: 34, head: 44, ua_l: 118, fa_l: 72, ua_r: 128, fa_r: 62, th_l: 40, sh_l: -62, th_r: 30, sh_r: -54 },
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

// ------------------------------------------------------------------ el protagonista
const A0 = V3(1.15, 0, -0.85), B0 = V3(0.45, 0, -2.15);
const W0 = 10.1, VA = 1.05, VB = 0.85;
function zWalk(t) { return t < W0 ? B0.z : (t < 13.5 ? B0.z - VA * (t - W0) : B0.z - VA * (13.5 - W0) - VB * (t - 13.5)); }
function aAt(t) {
  const r = { anchor: A0.clone(), pose: { ...P3.stand }, g: 0.14, face: 'refl', walking: false };
  if (t < T.CUT_B) {                                          // frente al espejo: duda, estira la mano, la retira
    r.anchor.z = lerp(A0.z, A0.z - 0.2, smooth(prog(t, 2.2, 3.0)));
    const reach = keys([[2.2, 0], [3.0, 0.85], [3.4, 0.55], [3.9, 0.8], [4.6, 0]], t);
    r.pose = breathe(mix(P3.stand, P3.reach, reach), t, 1.2);
    r.pose.fa_r += 10 * Math.sin(t * 9) * reach * 0.4;                          // temblor de la mano que duda
  } else if (t < T.DROP) {
    r.anchor.copy(B0);
    let p = mix(P3.stand, P3.lookDown, smooth(prog(t, 5.2, 5.55)));
    p = mix(p, P3.hands, smooth(prog(t, 5.5, 5.85)));
    p = mix(p, P3.fist, smooth(prog(t, 6.55, 6.8)));
    p = mix(p, P3.windup, easeInOut(prog(t, 6.8, 7.5)));
    p = mix(p, P3.punch, easeIn(prog(t, 7.52, T.PRE)));
    r.pose = t < 7.4 ? breathe(p, t, 0.8) : p;
    r.g = lerp(0.14, 1.8, easeIn(prog(t, 5.9, 6.7)));
    r.face = 'imp'; r.fist = smooth(prog(t, 6.55, 6.8));
  } else {
    const u = prog(t, T.DROP, T.DROP + 0.7);
    r.anchor.copy(B0);
    let p = mix(P3.punch, P3.awe, easeOut(u));
    p = breathe(p, t, 1.0);
    if (t >= W0) {
      const ph = Math.PI / 0.5 * (Math.min(t, 13.5) - W0) + Math.PI / 0.55 * Math.max(0, t - 13.5);
      p = mix(p, breathe(walk(P3.walk, ph, 21, 1.3, 0.7), t, 0.7), smooth(prog(t, W0, W0 + 0.3)));
      r.walking = true;
      r.anchor.z = zWalk(t);
      r.anchor.x = lerp(B0.x, 0.05, smooth(prog(t, W0, 12.5)));
      if (Math.abs(r.anchor.z - (MZ + 0.12)) < 0.3) r.anchor.y = 0.08;          // pisa el marco
    }
    r.pose = p;
    r.g = 1.45 + 0.45 * beatPulse(t) + 0.4 * pulseFrom([T.HIT], t, 0.4);
    r.face = 'walk'; r.fist = 1 - smooth(u);
  }
  return r;
}
// el reflejo (mitad de tamaño o menos, gris, agrietado)
function rAt(t, a) {
  const fear = smooth(prog(t, 2.4, 3.4)) * (1 - 0.4 * smooth(prog(t, 4.0, 5.0))) + smooth(prog(t, 6.5, 7.3));
  const r = { anchor: V3(a.anchor.x + (t >= T.CUT_B ? 0.5 : 0), 0, 2 * MZ - a.anchor.z), pose: breathe(mix(P3.hunch, P3.cower, clamp(fear)), t, 1.5, 2), scale: lerp(0.5, 0.38, clamp(fear)), alpha: 0.92 };
  r.anchor.x += 0.012 * Math.sin(t * 37) * clamp(fear);
  r.pose.lean += 3 * Math.sin(t * 23) * clamp(fear);
  if (t >= T.PRE) r.alpha = 0.92 * (1 - prog(t, T.PRE + 0.05, T.DROP));
  return r;
}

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
  return [(l.x / PL.SZ + 0.5) * PL.CW, (0.5 - l.y / PL.SZ) * PL.CW];
}
function plToW(pl, px) { return V3((px[0] / PL.CW - 0.5) * PL.SZ, (0.5 - px[1] / PL.CW) * PL.SZ, 0).applyMatrix4(pl.m.matrixWorld); }
function drawOnPlane(pl, act, fr, seed, style) {
  placePlane(pl, act.anchor.clone().add(V3(0, 0.95 * (act.scale || 1), 0)));
  ctx = pl.g; ctx.clearRect(0, 0, PL.CW, PL.CW);
  const k = PXM * MPU * (act.scale || 1);
  const J = drawStick(toPl(pl, act.anchor.clone().add(V3(0, 0.015, 0))), k, act.pose, { seed: seed + fr * 7, anchorHip: false, facing: act.facing, cracks: act.g, dark: act.dark, alpha: act.alpha, ...style });
  if (act.fist > 0.01) {                                      // puño cerrado
    ctx.save(); ctx.globalAlpha = act.fist; const h = J.ha_r, rr = J.w * 0.95;
    ctx.beginPath(); ctx.arc(h[0], h[1], rr + Math.max(3, J.w * 0.42) / 2, 0, Math.PI * 2); ctx.fillStyle = '#120904'; ctx.fill();
    ctx.beginPath(); ctx.arc(h[0], h[1], rr, 0, Math.PI * 2); ctx.fillStyle = '#f1e6d1'; ctx.fill();
    ctx.shadowColor = 'rgba(255,170,60,0.9)'; ctx.shadowBlur = J.w; ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = J.w * 0.16;
    ctx.beginPath(); ctx.moveTo(h[0] - rr * 0.6, h[1] - rr * 0.2); ctx.lineTo(h[0] + rr * 0.1, h[1] + rr * 0.1); ctx.lineTo(h[0] + rr * 0.5, h[1] - rr * 0.4); ctx.stroke();
    ctx.restore();
  }
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  return J;
}
const faceTo = (from, to, def = -1) => { const a = S(from), b = S(to); return Math.abs(b[0] - a[0]) < 25 ? def : Math.sign(b[0] - a[0]); };

// ------------------------------------------------------------------ cámara
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
function blendShot(a, b, u) { return { pos: a.pos.clone().lerp(b.pos, u), tgt: a.tgt.clone().lerp(b.tgt, u), fov: lerp(a.fov, b.fov, u) }; }
function shotA(t) { const u = smooth(prog(t, 0, T.CUT_B)); return { pos: V3(lerp(2.3, 2.05, u), lerp(1.95, 1.85, u), lerp(4.8, 4.0, u)), tgt: V3(lerp(0.1, 0.2, u), lerp(2.3, 2.1, u), -4.5), fov: 50 }; }
function shotB(t) {
  const u = prog(t, T.CUT_B, T.DROP);
  return { pos: V3(lerp(2.8, 2.6, u), lerp(1.5, 1.45, u), lerp(0.2, -0.2, easeInOut(u))), tgt: V3(0.15, 1.25, -3.3), fov: 50 };
}
const wide = () => ({ pos: V3(1.7, 1.2, 2.2), tgt: V3(-0.2, 2.7, -6.5), fov: 52 });
function follow(t) { const z = zWalk(t); return { pos: V3(0.95, 1.75, z + 3.7), tgt: V3(0.15, 1.85, z - 8), fov: 50 }; }
function behind(t) { const z = zWalk(t), u = prog(t, T.HIT, T.END); return { pos: V3(0.25, lerp(2.3, 2.6, u), z + lerp(7.6, 7.0, u)), tgt: V3(0.05, lerp(-0.05, 0.1, u), z - 2.4), fov: 60 }; }
function camAt(t) {
  let c;
  if (t < T.CUT_B) c = shotA(t);
  else if (t < T.DROP) c = shotB(t);
  else if (t < 13.45) c = blendShot(wide(), follow(t), easeInOut(prog(t, 9.4, 10.9)));
  else c = blendShot(follow(t), behind(t), easeInOut(prog(t, 13.45, 14.25)));
  c = { pos: c.pos.clone(), tgt: c.tgt.clone(), fov: c.fov };
  c.pos.x += n1(t) * 0.06; c.pos.y += n2(t) * 0.05;
  for (const [t0, a] of [[T.PRE, 0.05], [T.DROP, 0.2], [T.HIT, 0.06]]) if (t >= t0 && t < t0 + 0.6) { const s = Math.exp(-(t - t0) / 0.13) * a; c.pos.x += Math.sin(t * 91) * s; c.pos.y += Math.cos(t * 77) * s; }
  const punch = 0.016 * beatPulse(t) + 0.05 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.2) : 0);
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}
function setCam(t) { const c = camAt(t); camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld(); return c; }

// ------------------------------------------------------------------ punto de impacto (donde el puño toca el espejo) + cristales
let IMP = null, CRK = null;
function ensureImpact() {
  if (IMP) return;
  setCam(T.PRE);
  const a = aAt(T.PRE); a.facing = faceTo(a.anchor.clone().add(V3(0, 1.2, 0)), rAt(T.PRE, a).anchor.clone().add(V3(0, 0.4, 0)));
  const J = drawOnPlane(PL_A, a, 0, 1, {});
  const fist = plToW(PL_A, J.ha_r);
  const d = fist.clone().sub(camera.position).normalize(), s = (MZ + 0.02 - camera.position.z) / d.z;
  IMP = camera.position.clone().add(d.multiplyScalar(s));
  IMP.x = clamp(IMP.x, -2.4, 2.4); IMP.y = clamp(IMP.y, 0.6, 7.4);
  // grietas del cristal (radiales + anillos)
  const r = mulberry32(404), c0 = glassUV(V3(IMP.x + MIR.w / 2 - MIR.w / 2, IMP.y, 0)), rad = [];
  for (let i = 0; i < 26; i++) {
    let a0 = i / 26 * Math.PI * 2 + (r() - 0.5) * 0.2, x = c0[0], y = c0[1]; const pts = [[x, y]], L = 380 + r() * 900;
    for (let s2 = 0; s2 < 14; s2++) { a0 += (r() - 0.5) * 0.35; x += Math.cos(a0) * L / 14; y += Math.sin(a0) * L / 14; pts.push([x, y]); }
    rad.push(pts);
  }
  const rings = [];
  for (const rr of [3, 6, 10]) { const ring = []; for (const p of rad) ring.push(p[Math.min(rr, p.length - 1)]); rings.push(ring); }
  CRK = { c0, rad, rings };
  // cristales: rejilla sobre todo el espejo
  const q = mulberry32(505), NX = 24, NY = 30; SHD.length = 0;
  for (let i = 0; i < SH_N; i++) {
    const gx = i % NX, gy = Math.floor(i / NX) % NY;
    const x = -MIR.w / 2 + (gx + 0.5 + (q() - 0.5) * 0.7) * MIR.w / NX, y = (gy + 0.5 + (q() - 0.5) * 0.7) * MIR.h / NY;
    const dx = x - IMP.x, dy = y - IMP.y, dist = Math.hypot(dx, dy) || 1;
    const edge = Math.min(MIR.w / 2 - Math.abs(x), MIR.h - y, y);
    const stat = edge < 0.32 && q() < 0.6;
    const sp = (0.45 + 1.5 * Math.exp(-dist / 1.6)) * (0.6 + 0.7 * q());
    const back = q() < 0.3;
    SHD.push({ x, y, z: MZ + 0.02, sx: 0.1 + q() * 0.16, sy: 0.1 + q() * 0.18, rz: q() * 6.28, stat,
      vx: dx / dist * sp, vy: dy / dist * sp * 0.7 + 0.25 * q(), vz: back ? -(0.2 + 0.9 * q()) : 0.25 + 0.9 * q() * Math.exp(-dist / 3.5),
      wx: (q() - 0.5) * 5, wy: (q() - 0.5) * 5, wz: (q() - 0.5) * 3, ph: q() * 6.28, fr: q() * 6.28 });
  }
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = V3(0, 0, 0), _s = V3(1, 1, 1), _c = new THREE.Color();
const SLOW = 0.5, GRAV = 3.0;
function shardsAt(t, warm) {
  shards.visible = t >= T.DROP;
  if (!shards.visible) return;
  const te = (t - T.DROP) * SLOW;
  for (let i = 0; i < SH_N; i++) {
    const s = SHD[i]; let rest = false, glint;
    if (s.stat) { _p.set(s.x, s.y, s.z); _e.set(0, 0, s.rz); glint = Math.pow(Math.abs(Math.sin(s.ph + t * 0.9)), 20); }
    else {
      const tl = (s.vy + Math.sqrt(s.vy * s.vy + 2 * GRAV * (s.y - 0.02))) / GRAV, tt = Math.min(te, tl);
      _p.set(s.x + s.vx * tt, s.y + s.vy * tt - 0.5 * GRAV * tt * tt, s.z + s.vz * tt);
      if (te >= tl) { rest = true; _p.y = 0.012 + (i % 5) * 0.001; _e.set(-Math.PI / 2, 0, s.rz + s.fr); }
      else _e.set(s.wx * tt, s.wy * tt, s.rz + s.wz * tt);
      glint = Math.pow(Math.abs(Math.sin(_e.x * 1.7 + _e.y * 1.3 + s.ph)), 16);
    }
    _q.setFromEuler(_e); _s.set(s.sx, s.sy, 1);
    shards.setMatrixAt(i, _m4.compose(_p, _q, _s));
    const base = [lerp(0.16, 0.3, warm), lerp(0.2, 0.18, warm), lerp(0.28, 0.1, warm)];
    if (rest) { const gl = 0.55 + 0.45 * Math.sin(t * 1.7 + s.ph); _c.setRGB(0.95 * gl * warm + 0.2, 0.55 * gl * warm + 0.12, 0.2 * gl * warm + 0.08); _c.r += glint * 1.2; _c.g += glint * 0.8; _c.b += glint * 0.35; }
    else _c.setRGB(base[0] + glint * 2.0, base[1] + glint * 1.45, base[2] + glint * 0.75);
    shards.setColorAt(i, _c);
  }
  shards.instanceMatrix.needsUpdate = true; shards.instanceColor.needsUpdate = true;
}

// ------------------------------------------------------------------ cristal (lienzo)
function drawGlass(t) {
  const g = glassG; g.clearRect(0, 0, GL.CW, GL.CH);
  g.fillStyle = 'rgba(150,176,215,0.16)'; g.fillRect(0, 0, GL.CW, GL.CH);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [x0, w0, a] of [[0.12, 0.2, 0.2], [0.4, 0.06, 0.17], [0.6, 0.15, 0.13], [0.85, 0.05, 0.16]]) {          // vetas de brillo diagonales
    const cx = (x0 + 0.02 * Math.sin(t * 0.7 + x0 * 9)) * GL.CW, ww = w0 * GL.CW;
    g.save(); g.translate(cx, GL.CH / 2); g.rotate(0.42);
    const gr = g.createLinearGradient(-ww / 2, 0, ww / 2, 0);
    gr.addColorStop(0, 'rgba(210,228,255,0)'); gr.addColorStop(0.5, `rgba(210,228,255,${a * (1 + 0.2 * Math.sin(t * 3.1 + x0 * 20))})`); gr.addColorStop(1, 'rgba(210,228,255,0)');
    g.fillStyle = gr; g.fillRect(-ww / 2, -GL.CH, ww, GL.CH * 2); g.restore();
  }
  g.restore();
  const eg = g.createLinearGradient(0, 0, GL.CW, 0); eg.addColorStop(0, 'rgba(10,14,22,0.45)'); eg.addColorStop(0.12, 'rgba(10,14,22,0)'); eg.addColorStop(0.88, 'rgba(10,14,22,0)'); eg.addColorStop(1, 'rgba(10,14,22,0.45)');
  g.fillStyle = eg; g.fillRect(0, 0, GL.CW, GL.CH);
  if (CRK && t >= T.PRE) {
    const u = easeOut(prog(t, T.PRE, T.PRE + 0.1)) * 0.6 + 0.4 * prog(t, T.PRE + 0.1, T.DROP);
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    const strokeAll = (w, colr, blur) => {
      g.strokeStyle = colr; g.lineWidth = w; g.shadowColor = 'rgba(255,190,90,0.9)'; g.shadowBlur = blur;
      for (const p of CRK.rad) { const n = Math.max(1, Math.floor(p.length * u)); g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < n; i++) g.lineTo(p[i][0], p[i][1]); g.stroke(); }
      CRK.rings.forEach((ring, k) => { if (u < (k + 1) * 0.25) return; g.beginPath(); ring.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.stroke(); });
    };
    strokeAll(5, 'rgba(10,12,18,0.55)', 0);
    strokeAll(2.2, 'rgba(235,245,255,0.9)', 8);
    const gr = g.createRadialGradient(CRK.c0[0], CRK.c0[1], 0, CRK.c0[0], CRK.c0[1], 160);
    gr.addColorStop(0, 'rgba(255,220,150,0.75)'); gr.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = gr; g.fillRect(CRK.c0[0] - 160, CRK.c0[1] - 160, 320, 320);
    g.restore();
  }
  glassTex.needsUpdate = true;
}

// ------------------------------------------------------------------ sombra en el suelo
function drawShadow(t, a, fr) {
  shG.clearRect(0, 0, SHW.CW, SHW.CH);
  shadowPl.visible = t >= 9.0;
  if (!shadowPl.visible) return 0;
  const g = easeOut(prog(t, T.HIT, T.HIT + 0.45));
  const Ls = lerp(1.45, 2.6, g), Ws = lerp(1.0, 2.2, g);
  shadowPl.position.set(a.anchor.x, 0.03, a.anchor.z + SHW.l / 2 - 0.25);
  const k = (SHW.CW / SHW.w) * MPU * Ls;
  ctx = shG; ctx.save();
  ctx.translate(SHW.CW / 2, 0.25 / SHW.l * SHW.CH); ctx.scale(Ws / Ls, -1);
  const fade = smooth(prog(t, 9.0, 9.8));
  if (g < 0.999) drawStick([0, 0], k, a.pose, { seed: 3 + fr * 7, anchorHip: false, facing: a.facing, color: 'rgb(24,12,6)', back: 'rgb(24,12,6)', ink: 'rgb(24,12,6)', glow: 'none', alpha: 0.5 * fade * (1 - g), clean: true });
  if (g > 0.001) drawStick([0, 0], k, a.pose, { seed: 3 + fr * 7, anchorHip: false, facing: a.facing, color: '#ffc45e', back: '#f0a040', ink: '#ffe1a0', glow: 'rgba(255,186,90,0.95)', alpha: 0.82 * g, clean: true });
  ctx.restore(); ctx = out.getContext('2d');
  shTex.needsUpdate = true;
  return g;
}

// ------------------------------------------------------------------ partículas
let SPB = [], SPK = [];
function buildSparks() {
  const r = mulberry32(2030); SPK = [];
  for (const b of SPB) for (let i = 0; i < b.n && SPK.length < SPARK_N; i++) {
    const a = r() * Math.PI * 2, el = (r() - 0.3) * Math.PI * 0.9, sp = b.sp * (0.35 + r() * 0.9);
    const off = b.rad ? V3(Math.cos(a) * b.rad * r(), (r() - 0.5) * (b.hy || 0), Math.sin(a) * b.rad * r() * (b.flat ? 0.1 : 1)) : V3(0, 0, 0);
    SPK.push({ b, off, vx: Math.cos(a) * Math.cos(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp * 0.7 + (b.vz || 0), vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
}
function particlesAt(t, kp, warm) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt0 = s ? t - s.b.t : -1;
    if (!s || !(dt0 >= 0 && dt0 < s.life)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    const dt = dt0 * (s.b.slow || 1);
    pa.setXYZ(i, s.b.pos.x + s.off.x + s.vx * dt, s.b.pos.y + s.off.y + s.vy * dt - (s.b.grav ?? 2.5) * dt * dt, s.b.pos.z + s.off.z + s.vz * dt);
    const v = Math.pow(1 - dt0 / s.life, 1.3) * s.sz * (s.b.g ?? 1.6), cc = s.b.col;
    ca.setXYZ(i, v * cc[0], v * cc[1], v * cc[2]);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  const ma = motePts.geometry.attributes.position, mc = motePts.geometry.attributes.color;       // polvo frío del cuarto
  for (let i = 0; i < MOTE_N; i++) {
    const m = motes[i];
    ma.setXYZ(i, -4 + m.x * 8 + Math.sin(t * 0.3 * m.sp + m.ph) * 0.2, 0.1 + m.y * 6 + ((t * 0.04 * m.sp) % 1) * 0.3, MZ + 0.3 + m.z * 7);
    const v = (0.15 + 0.85 * m.sz) * (0.5 + 0.5 * Math.sin(t * 2 * m.sp + m.ph)) * 0.35 * (1 - warm);
    mc.setXYZ(i, v * 0.55, v * 0.7, v * 1.0);
  }
  ma.needsUpdate = true; mc.needsUpdate = true;
  const da = dustPts.geometry.attributes.position, dc = dustPts.geometry.attributes.color;        // polvo dorado de la catedral
  for (let i = 0; i < DUST_N; i++) {
    const m = dusts[i];
    da.setXYZ(i, (m.x - 0.5) * 9 + Math.sin(t * 0.4 * m.sp + m.ph) * 0.25, 0.1 + m.y * 6 + Math.sin(t * 0.6 * m.sp + m.ph) * 0.15, MZ + 2.5 - m.z * 26);
    const v = warm * (0.25 + 0.75 * m.sz) * (0.5 + 0.5 * Math.sin(t * 2 * m.sp + m.ph)) * (1 + 0.5 * kp) * 1.0;
    dc.setXYZ(i, v, v * 0.7, v * 0.32);
  }
  da.needsUpdate = true; dc.needsUpdate = true;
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
function godRays(x, y, a, t) {                               // rayos volumétricos del sol, en pantalla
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
const LABEL_BOXES = [];

// ------------------------------------------------------------------ render
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t);
  ensureImpact();
  LABEL_BOXES.length = 0;
  const c = setCam(t);
  const df = t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.25) : 0, pf = t >= T.PRE && t < T.DROP ? Math.exp(-(t - T.PRE) / 0.08) : 0;
  const warm = smooth(prog(t, T.DROP, T.DROP + 1.2));
  const reveal = smooth(prog(t, T.DROP, 9.2));
  const brD = smooth(prog(t, T.B0, T.B0 + 0.3)) * (1 - smooth(prog(t, T.HIT - 0.05, T.HIT + 0.05)));
  const hitF = pulseFrom([T.HIT], t, 0.3);
  // ---- mundo
  edgeMat.color.setRGB(lerp(0.66, 1.0, warm), lerp(0.8, 0.7, warm), lerp(1.0, 0.36, warm));
  EDGES[3].visible = t < T.DROP;
  mirWorld.visible = t < T.DROP; cathedral.visible = t >= T.DROP; glass.visible = t < T.DROP;
  scene.fog = new THREE.FogExp2(col('#0a1020').lerp(col('#7a4a2a'), warm), lerp(0.05, 0.016, warm));
  hemi.intensity = lerp(1.7, 0.3, warm); coldKey.intensity = lerp(2.6, 0.2, warm); mirLamp.intensity = 16 * (1 - warm);
  sunL.intensity = 3.2 * reveal * (1 - 0.35 * brD) + 1.5 * hitF; warmFill.intensity = 1.8 * reveal; holeL.intensity = 30 * reveal;
  skyMat.uniforms.uAmt.value = lerp(0.55, 0.88, reveal) * (1 - 0.25 * brD) + 0.25 * hitF;
  renderer.toneMappingExposure = 1.05 + 0.5 * df + 0.2 * hitF - 0.15 * brD;
  if (t < T.DROP) drawGlass(t);
  shardsAt(t, warm);
  particlesAt(t, kp, warm);
  // ---- personajes
  const A = aAt(tq), R = rAt(tq, A);
  const head = A.anchor.clone().add(V3(0, 1.3, 0));
  A.facing = A.face === 'refl' ? faceTo(head, R.anchor.clone().add(V3(0, 0.5, 0))) : A.face === 'imp' ? faceTo(head, IMP) : faceTo(A.anchor, A.anchor.clone().add(V3(0, 0, -1)));
  R.facing = -A.facing;
  const coldRim = { col: 'rgba(165,212,255,0.95)', dx: -1.5, dy: -1.6, wid: 1.4, blur: 4, a: 1 };
  const goldRim = { col: 'rgba(255,204,120,0.95)', dx: 0.0, dy: -1.6, wid: 2.0, blur: 7, a: 1 };
  PL_R.m.visible = t < T.DROP;
  if (PL_R.m.visible) drawOnPlane(PL_R, R, fr, 21, { color: '#8e949f', back: '#6b717c', ink: '#0b0e13', glow: 'none', dark: 1, rim: { col: 'rgba(150,190,240,0.55)', dx: -1.2, dy: -1.2, wid: 1.2, blur: 3, a: 0.7 } });
  R.dark = 1;
  const Ja = drawOnPlane(PL_A, A, fr, 1, { rim: t >= T.DROP ? goldRim : coldRim, glow: t >= T.DROP ? 'rgba(255,190,100,0.55)' : 'rgba(255,180,90,0.25)' });
  const shG2 = drawShadow(t, A, fr);
  const fistW = plToW(PL_A, Ja.ha_r); fistL.position.copy(fistW).add(V3(0.1, 0, 0.2)); fistL.intensity = 6 * (A.fist || 0) + 20 * pf;
  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  // ---- luces 2D
  if (reveal > 0) { const sp = S(SUN_W); if (sp[2] < 1) { godRays(sp[0], sp[1], reveal * (1 - 0.4 * brD) + 0.4 * hitF, t); halo(sp[0], sp[1], 700, '255,190,110', 0.45 * reveal * (1 - 0.3 * brD) + 0.3 * hitF); } }
  if (A.fist > 0.01 || pf > 0) { const p = S(fistW); halo(p[0], p[1], 120 + 200 * pf, '255,190,90', 0.55 * (A.fist || 0) * (0.8 + 0.2 * Math.sin(t * 20)) + 0.9 * pf); }
  if (A.g > 0.3 && t < T.DROP) { const p = S(plToW(PL_A, [lerp(Ja.sh[0], Ja.hip[0], 0.3), lerp(Ja.sh[1], Ja.hip[1], 0.3)])); halo(p[0], p[1], 220, '255,180,80', 0.18 * clamp(A.g / 1.8)); }
  if (shG2 > 0.01) { const p = S(A.anchor.clone().add(V3(0, 0.05, 1.8))); halo(p[0], p[1], 520, '255,180,80', 0.25 * shG2 + 0.25 * hitF); }
  if (df > 0.01) { const p = S(IMP); halo(p[0], p[1], 900, '255,225,170', 0.9 * df); }
  // ---- grading
  ctx.globalCompositeOperation = 'multiply';
  const gc = [lerp(190, 255, warm), lerp(206, 228, warm), lerp(240, 200, warm)].map(Math.round);
  ctx.fillStyle = `rgb(${gc.join(',')})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  if (brD > 0.01) { ctx.fillStyle = `rgba(4,2,1,${0.22 * brD})`; ctx.fillRect(0, 0, W, H); }
  const fl = Math.max(0.55 * df, 0.35 * pf, 0.22 * hitF);
  if (fl > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,150,${fl})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  for (const tc of [T.CUT_B]) if (Math.abs(t - tc) < 0.04) { ctx.fillStyle = `rgba(0,0,0,${0.85 * (1 - Math.abs(t - tc) / 0.04)})`; ctx.fillRect(0, 0, W, H); }
  vignette(lerp(0.55, 0.42, warm));
  // ---- textos (degradado oscuro detrás: regla 2)
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.22, `rgba(5,3,3,${0.66 * a})`); g.addColorStop(0.78, `rgba(5,3,3,${0.66 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 4.75, 5.0)));
  band(220, 420, aIntro);
  caption('LA MENTE SIEMPRE TE HACE', 300, aIntro, '#e6eefb', 58);
  caption('VER MÁS PEQUEÑO.', 376, aIntro, '#e6eefb', 62);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.12)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.12));
  band(222, a2 > 0 ? 580 : 420, Math.max(a1, a2));
  caption('NO ERAS PEQUEÑO.', 330, a1, '#fff1d6', 70, pop(SH.txt1));
  caption('SOLO MIRABAS EN', 440, a2, '#ffcf73', 60, pop(SH.txt2));
  caption('EL ESPEJO EQUIVOCADO.', 516, a2, '#ffcf73', 62, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__labels = LABEL_BOXES.slice();
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop; T.PRE = SH.pre; T.B0 = SH.breath[0]; T.HIT = SH.breath[1];
  KICKS = SH.kicks.map((k) => k.t);
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  ensureImpact();
  const GOLD = [1.0, 0.72, 0.36];
  SPB = [];
  SPB.push({ t: 5.9, pos: B0.clone().add(V3(0, 1.25, 0.1)), n: 90, sp: 0.5, up: 0.3, life: 1.0, g: 1.4, col: GOLD, grav: 0.2 });
  SPB.push({ t: T.PRE, pos: IMP.clone().add(V3(0, 0, 0.1)), n: 180, sp: 2.0, up: 0.3, life: 0.7, g: 1.8, col: GOLD, grav: 2.0, vz: 0.6 });
  SPB.push({ t: T.DROP, pos: V3(IMP.x, IMP.y, MZ + 0.1), n: 700, sp: 2.2, up: 0.2, life: 3.2, g: 1.5, col: GOLD, grav: 0.5, slow: 0.5, rad: 2.2, hy: 3.0, flat: true, vz: 0.5 });
  SPB.push({ t: T.HIT, pos: V3(0.05, 0.1, zWalk(T.HIT)), n: 260, sp: 1.6, up: 0.4, life: 1.5, g: 1.4, col: GOLD, grav: 0.3, rad: 0.6 });
  buildSparks();
  return { SH, kicks: KICKS.length, IMP: [IMP.x, IMP.y] };
};
window.__ready = true;
