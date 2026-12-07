// S2 E09 (ES) - "EL FUEGO EN LA LLUVIA" (EUFORIA vs CONSTANCIA) - temporada 2, 100% original
// Valle oscuro bajo un aguacero azul frío. Tres siluetas, tres fuegos: IMPULSO echa toda la madera de golpe (llamarada
// gigante que la lluvia apaga a 3.5 s con un PSSSH); EUFORIA hace estallar chispas (apagada a 4.5 s). En el centro, el
// stickman kintsugi, arrodillado, protege con el cuerpo y las manos en copa una brasa diminuta. Casi se apaga; sopla en
// el respiro (8.0 s) y en el drop (8.26 s) la brasa estalla en un pilar de fuego ámbar que evapora la lluvia, seca el
// suelo en un círculo dorado al ritmo del bombo y atrae, al final, a los otros dos hacia su calor.
// Three.js (valle, lluvia, fuego de partículas, suelo mojado, 30 fps) + stickmen 2D de tinta (12 fps) en planos 3D.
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
scene.background = col('#020307');
const world = new THREE.Group(); scene.add(world);

// ------------------------------------------------------------------ disposición: tres fuegos en fila a lo largo de x (cámara mirando a -z)
const EX = 0.25, LX = -1.95, RX = 2.3;                 // brasa del héroe / hoguera de IMPULSO / hoguera de EUFORIA
const LANE_O = -0.9;                                   // carril (z) de los otros dos, detrás de sus hogueras
// suelo de barro mojado: casi espejo (los fuegos se reflejan), con charcos aún más lisos
function mudTex() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), r = mulberry32(12);
  g.fillStyle = '#1d2230'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 26000; i++) { const v = (r() - 0.5) * 40; g.fillStyle = `rgba(${40 + v},${44 + v},${56 + v},0.5)`; g.fillRect(r() * 1024, r() * 1024, 2, 2); }
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '70,60,52' : '30,34,46'},0.35)`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 10 + r() * 60, 6 + r() * 30, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 160; i++) { g.strokeStyle = 'rgba(80,90,110,0.25)'; g.lineWidth = 1 + r() * 2; g.beginPath(); let x = r() * 1024, y = r() * 1024; g.moveTo(x, y); for (let s = 0; s < 4; s++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const groundMat = new THREE.MeshStandardMaterial({ map: mudTex(), color: col('#8a94ac'), roughness: 0.22, metalness: 0.35 });
groundMat.map.repeat.set(40, 40);
{ const m = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), groundMat); m.rotation.x = -Math.PI / 2; world.add(m); }
const puddleMat = new THREE.MeshStandardMaterial({ color: col('#222c42'), roughness: 0.12, metalness: 0.5 });
const PUDDLES = [[-3.8, 2.2, 0.9, 0.5], [3.9, 1.6, 1.1, 0.6], [-0.9, 3.4, 0.7, 0.35], [1.6, 4.6, 1.3, 0.5], [-5.6, -1.4, 1.4, 0.7], [5.8, -2.6, 1.6, 0.8], [-2.6, 6.0, 1.0, 0.5], [3.2, 7.4, 1.4, 0.6]];
for (const [x, z, a, b] of PUDDLES) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), puddleMat); m.rotation.x = -Math.PI / 2; m.scale.set(a, b, 1); m.position.set(x, 0.004, z); world.add(m); }
// círculo de tierra seca que crece desde el pilar (oculto hasta el drop)
function dryTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = mulberry32(21);
  const gr = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  gr.addColorStop(0, 'rgba(150,104,60,1)'); gr.addColorStop(0.75, 'rgba(120,84,48,0.95)'); gr.addColorStop(0.92, 'rgba(255,176,80,0.9)'); gr.addColorStop(1, 'rgba(255,170,80,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 230; g.fillStyle = `rgba(${r() < 0.5 ? '70,48,26' : '190,140,80'},0.35)`; g.fillRect(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const dryMat = new THREE.MeshStandardMaterial({ map: dryTex(), transparent: true, roughness: 0.95, metalness: 0, depthWrite: false, emissive: col('#ff9a40'), emissiveIntensity: 0.05 });
const dryDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 64), dryMat); dryDisc.rotation.x = -Math.PI / 2; dryDisc.position.set(EX, 0.008, 0); dryDisc.renderOrder = 1; dryDisc.visible = false; world.add(dryDisc);

// ------------------------------------------------------------------ hogueras: anillo de piedras + leña
const stoneMat = new THREE.MeshStandardMaterial({ map: grainCanvas(31, [70, 72, 80], 128, 40), color: col('#9aa0ae'), roughness: 0.5, metalness: 0.1 });
const woodMat = new THREE.MeshStandardMaterial({ map: grainCanvas(33, [70, 48, 30], 128, 40), color: col('#8a6a4a'), roughness: 0.85, emissive: col('#ff5a10'), emissiveIntensity: 0 });
const charMat = new THREE.MeshStandardMaterial({ color: col('#2a2220'), roughness: 0.9, emissive: col('#ff4a10'), emissiveIntensity: 0 });
function ring(x, z, R, n, s, seed) {
  const r = mulberry32(seed);
  for (let i = 0; i < n; i++) { const a = i / n * 6.28 + r() * 0.2, m = new THREE.Mesh(new THREE.DodecahedronGeometry(s * (0.8 + r() * 0.4)), stoneMat); m.position.set(x + Math.cos(a) * R, s * 0.55, z + Math.sin(a) * R); m.scale.y = 0.6; m.rotation.set(r(), r() * 6, r()); world.add(m); }
}
function logPile(x, z, n, len, rad, mat, seed) {
  const r = mulberry32(seed), g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.1, len, 9), mat); const a = i / n * Math.PI + r() * 0.3;
    m.rotation.set(0, a, Math.PI / 2 - 0.55); m.position.set(Math.cos(a + 1.57) * 0.05, len * 0.25, Math.sin(a + 1.57) * 0.05); g.add(m); }
  return g;
}
ring(LX, 0, 0.42, 11, 0.11, 3); ring(RX, 0, 0.42, 11, 0.11, 4); ring(EX, 0, 0.21, 8, 0.055, 5);
const PILE_L = logPile(LX, 0, 6, 0.7, 0.05, charMat, 6), PILE_R = logPile(RX, 0, 5, 0.65, 0.05, charMat, 7);
const twigs = logPile(EX, 0, 3, 0.16, 0.009, charMat, 8);
// troncos que IMPULSO lanza de golpe a su hoguera
const THROWN = [0, 1, 2, 3].map((i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.6, 9), woodMat); world.add(m); return m; });
// la brasa diminuta del héroe
const emberMat = basic(col('#ffb347'));
const ember = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), emberMat); ember.position.set(EX, 0.03, 0); world.add(ember);
// tronco-asiento para IMPULSO (se sienta en algo real)
const SEAT = { x: -2.62, z: LANE_O, r: 0.2 };
{ const m = new THREE.Mesh(new THREE.CylinderGeometry(SEAT.r, SEAT.r * 1.05, 1.0, 14), new THREE.MeshStandardMaterial({ map: grainCanvas(35, [60, 46, 34], 128, 40), color: col('#8a7a6a'), roughness: 0.9 }));
  m.rotation.x = Math.PI / 2; m.position.set(SEAT.x, SEAT.r, SEAT.z - 0.1); world.add(m); }

// ------------------------------------------------------------------ paisaje: menhires, pinos, rocas en primer plano, montañas
const pineMat = new THREE.MeshStandardMaterial({ color: col('#1a2a2e'), roughness: 0.9 });
const trunkMat = new THREE.MeshStandardMaterial({ color: col('#2a2018'), roughness: 0.9 });
function pine(x, z, h) {
  const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * h, 0.09 * h, h * 0.3, 7), trunkMat); tr.position.y = h * 0.15; g.add(tr);
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(h * (0.32 - i * 0.06), h * 0.38, 9), pineMat); c.position.y = h * (0.3 + i * 0.17); g.add(c); }
}
{ const r = mulberry32(40);
  for (let i = 0; i < 70; i++) { const x = (r() - 0.5) * 60, z = -7 - r() * 30; if (Math.abs(x) < 1.2 && z > -10) continue; pine(x, z, 3 + r() * 5); }
  for (const [x, z] of [[-6.6, -2.4], [-7.6, 1.5], [7.2, -1.8], [8.4, 2.4], [-9.5, -4.6], [9.8, -5.2]]) pine(x, z, 4.5 + r() * 2); }
// círculo de menhires antiguos detrás de los fuegos
{ const r = mulberry32(41);
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.12 + i * 0.095), R = 6.2, h = 1.6 + r() * 1.4;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.6 + r() * 0.3, h, 0.4), stoneMat); m.position.set(EX + Math.cos(a) * R, h / 2 - 0.05, -Math.sin(a) * R * 0.75 - 1.2); m.rotation.set((r() - 0.5) * 0.1, r() * 0.8, (r() - 0.5) * 0.12); world.add(m); } }
// rocas de primer plano y matas de hierba
const rockMat = new THREE.MeshStandardMaterial({ map: grainCanvas(43, [54, 58, 68], 128, 40), color: col('#8890a0'), roughness: 0.4, metalness: 0.15 });
{ const r = mulberry32(42);
  for (const [x, z, s] of [[-3.6, 5.2, 0.7], [4.1, 5.8, 0.85], [-4.6, 8.2, 1.1], [5.2, 9.0, 1.0], [-2.9, 3.4, 0.3], [3.4, 3.0, 0.35], [-5.4, 2.6, 0.6], [6.1, 1.0, 0.7]]) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s), rockMat); m.position.set(x, s * 0.35, z); m.scale.y = 0.65; m.rotation.set(r(), r() * 6, r()); world.add(m); }
  const grassMat = new THREE.MeshStandardMaterial({ color: col('#2a3a30'), roughness: 0.9 });
  for (let i = 0; i < 220; i++) { const x = (r() - 0.5) * 18, z = -5 + r() * 7; if (Math.abs(x - EX) < 3.6 && z > -1.8) continue;
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.03 + r() * 0.03, 0.12 + r() * 0.16, 4), grassMat); m.position.set(x, 0.1, z); m.rotation.z = (r() - 0.5) * 0.5; world.add(m); } }
// montañas lejanas en capas
{ const mats = ['#141c2c', '#1a2438', '#222e46'].map((c) => new THREE.MeshStandardMaterial({ color: col(c), roughness: 1 })), r = mulberry32(44);
  for (let i = 0; i < 36; i++) { const k = i % 3, z = -60 - k * 50 - r() * 30, h = 18 + r() * 26 + k * 10;
    const m = new THREE.Mesh(new THREE.ConeGeometry(20 + r() * 26, h, 6), mats[k]); m.position.set((r() - 0.5) * (160 + k * 120), h / 2 - 4, z); m.scale.z = 0.5; world.add(m); } }

// ------------------------------------------------------------------ cielo de tormenta que se abre en oro al final
const sunDir = V3(0.25, 0.08, -1).normalize();
const skyMat = new THREE.ShaderMaterial({
  uniforms: { uClear: { value: 0 }, uFlash: { value: 0 }, uWarm: { value: 0 }, uT: { value: 0 }, uSun: { value: sunDir } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform float uClear, uFlash, uWarm, uT; uniform vec3 uSun; varying vec3 vD;
    float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * vn(p); p *= 2.03; a *= 0.5; } return s; }
    void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0);
      vec2 uv = d.xz / (d.y + 0.25) * 2.2 + vec2(uT * 0.05, 0.0);
      float cl = fbm(uv);
      vec3 storm = mix(vec3(0.10, 0.13, 0.20), vec3(0.035, 0.045, 0.08), pow(h, 0.6));
      storm = mix(storm, vec3(0.16, 0.19, 0.27), smoothstep(0.45, 0.75, cl) * 0.8);
      float gap = smoothstep(0.62 - 0.35 * uClear, 0.72 - 0.35 * uClear, 1.0 - cl) * uClear;
      vec3 gold = mix(vec3(1.0, 0.62, 0.3), vec3(0.45, 0.32, 0.38), pow(h, 0.45));
      vec3 c = mix(storm, gold, gap * 0.85 + uClear * 0.25 * (1.0 - h));
      c = mix(c, c + vec3(0.25, 0.14, 0.05), uWarm * (1.0 - h) * 0.6);
      float s = max(dot(d, uSun), 0.0);
      c += vec3(1.0, 0.72, 0.38) * (pow(s, 30.0) * 0.8 + pow(s, 5.0) * 0.25) * uClear;
      c += vec3(0.55, 0.65, 0.95) * uFlash * (0.4 + 0.6 * smoothstep(0.4, 0.7, cl));
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), skyMat); sky.renderOrder = -5; scene.add(sky);
const SUN_FAR = () => camera.position.clone().add(sunDir.clone().multiplyScalar(490));
// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#8ea6dc'), col('#141824'), 1.5); scene.add(hemi);
const moon = new THREE.DirectionalLight(col('#a8c6ff'), 1.1); moon.position.set(-10, 30, 20); scene.add(moon);
const iceL = new THREE.DirectionalLight(col('#9cc4ff'), 0.9); iceL.position.set(8, 10, 30); scene.add(iceL);
const warmHemi = new THREE.HemisphereLight(col('#ffc890'), col('#3a2010'), 0); scene.add(warmHemi);
const dawnL = new THREE.DirectionalLight(col('#ffb070'), 0); dawnL.position.set(10, 8, -60); scene.add(dawnL);
const lightC = new THREE.PointLight(col('#ffa040'), 0, 40, 1.2); lightC.position.set(EX, 0.15, 0.05); scene.add(lightC);
const lightL = new THREE.PointLight(col('#ff8c30'), 0, 16, 1.3); lightL.position.set(LX, 1.0, 0.2); scene.add(lightL);
const lightR = new THREE.PointLight(col('#ff9a40'), 0, 16, 1.3); lightR.position.set(RX, 1.0, 0.2); scene.add(lightR);

// ------------------------------------------------------------------ partículas
function points(n, size, map, order = 6) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  p.frustumCulled = false; p.renderOrder = order; scene.add(p); return p;
}
function seeds(n, s) { const r = mulberry32(s), a = []; for (let i = 0; i < n; i++) a.push({ a: r(), b: r(), c: r(), d: r(), e: r() }); return a; }
const FL_N = { L: 900, R: 900, C: 2200 };
const FLAME = { L: points(FL_N.L, 0.4, SOFT), R: points(FL_N.R, 0.4, SOFT), C: points(FL_N.C, 0.4, SOFT) };
const FLS = { L: seeds(FL_N.L, 51), R: seeds(FL_N.R, 52), C: seeds(FL_N.C, 53) };
const SMOKE_N = 420;
const SMOKE = { L: points(SMOKE_N, 1.1, SOFT, 5), R: points(SMOKE_N, 1.1, SOFT, 5) };
for (const k of ['L', 'R']) { SMOKE[k].material.blending = THREE.NormalBlending; SMOKE[k].material.opacity = 0; }
const SMS = { L: seeds(SMOKE_N, 54), R: seeds(SMOKE_N, 55) };
const SPARK_N = 3200, HELIX_N = 1100, STEAM_N = 700;
const sparkPts = points(SPARK_N, 0.06, DOT), helixPts = points(HELIX_N, 0.07, DOT), steamPts = points(STEAM_N, 0.45, SOFT, 5);
const HXS = seeds(HELIX_N, 56), STS = seeds(STEAM_N, 57);
// lluvia: trazos diagonales (LineSegments) en una caja alrededor de la escena
const RAIN_N = 9000;
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAIN_N * 6), 3));
rainGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(RAIN_N * 6), 3));
const rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
rainLines.frustumCulled = false; rainLines.renderOrder = 7; scene.add(rainLines);
const RNS = seeds(RAIN_N, 58);
// salpicaduras: anillos en el suelo mojado
const RIP_N = 260;
const ripMat = basic(col('#a8c4ff'), { transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const ripples = new THREE.InstancedMesh(new THREE.RingGeometry(0.85, 1, 24), ripMat, RIP_N); ripples.renderOrder = 2; ripples.frustumCulled = false; world.add(ripples);
const RPS = seeds(RIP_N, 59);

// ------------------------------------------------------------------ planos-lienzo de los personajes (oclusión 3D real)
function actorPlane(order, CW = 2048, SZ = 3.6) {
  const c = document.createElement('canvas'); c.width = c.height = CW;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = order; scene.add(m);
  return { c, g: c.getContext('2d'), tex, m, center: V3(0, 0, 0), CW, SZ, PXM: CW / SZ };
}
const PL_A = actorPlane(4);
const PL_S = [0, 1].map(() => actorPlane(3, 1536));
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
let EV = null, SH = null, KICKS = [], SPURTS = [];
const T = { DROP: 8.26, END: 22, OUT_L: 3.5, OUT_R: 4.5, CLOSE: 5.2, BLOW: 7.98, STAND: 16.0, APPR: 16.4, FL_L: 0.3, FL_R: 1.6 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.13) : 0);
const spurtPulse = (t) => pulseFrom(SPURTS, t, 0.22);
const mix = mixP;
// rodillas: los dos muslos casi verticales y las espinillas apoyadas atrás en el suelo
const P9 = {
  crouch: { lean: 52, head: 58, ua_l: 40, fa_l: 40, ua_r: 50, fa_r: 40, th_l: 12, sh_l: -102, th_r: 8, sh_r: -98 },
  blow: { lean: 60, head: 50, ua_l: 40, fa_l: 40, ua_r: 50, fa_r: 40, th_l: 12, sh_l: -102, th_r: 8, sh_r: -98 },
  recoil: { lean: -14, head: -12, ua_l: 150, fa_l: 75, ua_r: 160, fa_r: 70, th_l: 2, sh_l: -92, th_r: -2, sh_r: -88 },
  kneelUp: { lean: -3, head: -24, ua_l: 14, fa_l: 18, ua_r: -10, fa_r: 22, th_l: 2, sh_l: -92, th_r: -2, sh_r: -88 },
  stand: { lean: -1, head: -8, ua_l: 12, fa_l: 14, ua_r: -9, fa_r: 18, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  hold: { lean: 6, head: 6, ua_l: 60, fa_l: 70, ua_r: 66, fa_r: 66, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  throw: { lean: 20, head: -2, ua_l: 118, fa_l: 8, ua_r: 126, fa_r: 4, th_l: -14, sh_l: 0, th_r: 18, sh_r: -6 },
  cheer: { lean: -8, head: -26, ua_l: 160, fa_l: 14, ua_r: 172, fa_r: -10, th_l: -6, sh_l: 0, th_r: 7, sh_r: 0 },
  slump: { lean: 16, head: 30, ua_l: 6, fa_l: 8, ua_r: -4, fa_r: 10, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  sitShiver: { lean: 26, head: 32, ua_l: 58, fa_l: 104, ua_r: 50, fa_r: 112, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  hug: { lean: 14, head: 28, ua_l: 58, fa_l: 104, ua_r: 50, fa_r: 112, th_l: -4, sh_l: 0, th_r: 5, sh_r: 0 },
  feed: { lean: 30, head: 18, ua_l: 70, fa_l: 30, ua_r: 60, fa_r: 40, th_l: -10, sh_l: -10, th_r: 14, sh_r: -16 },
  walk: { lean: 4, head: -4, ua_l: 14, fa_l: 22, ua_r: -12, fa_r: 22, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  warm: { lean: 4, head: -6, ua_l: 48, fa_l: 78, ua_r: 56, fa_r: 70, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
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
const shiver = (p, t, a, ph) => { const q = { ...p }; const s = Math.sin(t * 47 + ph) * a + Math.sin(t * 63 + ph * 2) * a * 0.6; q.lean += s * 0.6; q.ua_l += s; q.ua_r -= s; q.head += s * 0.5; return q; };

// ------------------------------------------------------------------ fuegos: altura h, radio r, brillo amp
function fireL(t) {
  const grow = easeOut(prog(t, T.FL_L + 0.05, T.FL_L + 0.55)), out = smooth(prog(t, T.OUT_L, T.OUT_L + 0.22));
  const fl = 1 + 0.08 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23);
  const h = lerp(0.55, 3.7, grow) * fl * (1 - out), r = lerp(0.26, 0.6, grow);
  return { h, r, amp: (1 - out) * lerp(0.9, 1.35, grow), x: LX, z: 0 };
}
function fireR(t) {
  const grow = easeOut(prog(t, T.FL_R, T.FL_R + 0.35)), out = smooth(prog(t, T.OUT_R, T.OUT_R + 0.22));
  const fl = 1 + 0.1 * Math.sin(t * 11 + 1) + 0.05 * Math.sin(t * 27);
  return { h: lerp(0.5, 2.9, grow) * fl * (1 - out), r: lerp(0.24, 0.5, grow), amp: (1 - out) * lerp(0.9, 1.3, grow), x: RX, z: 0 };
}
function emberAmp(t) {                                             // la brasa: viva, casi muerta (6.5-7.8), soplo, estallido
  let a = 0.85 + 0.12 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 17);
  const dying = smooth(prog(t, 6.3, 7.3));
  a *= lerp(1, 0.16 + 0.12 * Math.max(0, Math.sin(t * 13)) + 0.08 * Math.sin(t * 29), dying);
  a *= 1 + 1.4 * smooth(prog(t, T.BLOW, T.BLOW + 0.2)) * (1 - dying * 0.2);
  return a;
}
function fireC(t) {
  if (t < T.DROP) return { h: lerp(0.07, 0.11, clamp(emberAmp(t) - 0.5)), r: 0.03, amp: emberAmp(t), x: EX, z: 0, ember: 1 };
  const u = easeOut(prog(t, T.DROP, T.DROP + 0.6)), sp = spurtPulse(t), kp = beatPulse(t);
  const fl = 1 + 0.06 * Math.sin(t * 8) + 0.04 * Math.sin(t * 19);
  return { h: (lerp(0.2, 5.4, u) + 1.1 * sp + 0.2 * kp) * fl, r: lerp(0.08, 0.62, u) + 0.12 * sp, amp: 1.3 + 0.5 * sp, x: EX, z: 0, ember: 0, big: 1 };
}
function dryR(t) {                                                // el círculo de tierra seca crece en cada bombo (9-16 s)
  if (t < T.DROP) return 0;
  let r = 1.2 * easeOut(prog(t, T.DROP, T.DROP + 0.6));
  for (const k of SPURTS) r += 0.52 * easeOut(prog(t, k, k + 0.3));
  return r;
}
const rainAmt = (t) => lerp(1, 0.3, smooth(prog(t, 15.5, 21.5)));

// ------------------------------------------------------------------ actores
const HERO_X0 = EX - 0.72;
function heroAt(t) {
  const r = { anchor: V3(HERO_X0, 0, 0), pose: null, facing: 1, scale: 1, g: 0.3, ik: [] };
  if (t < T.DROP) {
    let p = breathe(P9.crouch, t, 1.4, 0.4);
    p = mix(p, P9.blow, smooth(prog(t, 7.0, 7.9)) * (1 - smooth(prog(t, T.BLOW + 0.05, T.DROP))));
    if (t > 5.2) p = shiver(p, t, 0.6 * smooth(prog(t, 6.3, 7.0)), 1.3);
    r.pose = p;
    const cup = (side, dx, dy) => ({ side, amt: 1, target: V3(EX + dx, 0.05 + dy, 0) });
    r.ik = [cup('r', 0.1, 0.12), cup('l', -0.12, 0.09)];
    r.g = 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2.4)) * smooth(prog(t, 5.4, 6.2)) + 0.3 * smooth(prog(t, 7.4, 8.0));
  } else if (t < T.STAND) {
    const u = easeOut(prog(t, T.DROP - 0.04, T.DROP + 0.16));
    r.anchor.x = HERO_X0 - 0.42 * u;
    let p = mix(P9.blow, P9.recoil, u);
    p = mix(p, P9.kneelUp, smooth(prog(t, 9.0, 10.4)));
    r.pose = breathe(p, t, 1, 0.4);
    r.g = 1.6 + 0.5 * beatPulse(t);
  } else {
    r.anchor.x = HERO_X0 - 0.42;
    const u = easeInOut(prog(t, T.STAND, T.STAND + 1.3));
    let p = mix(P9.kneelUp, P9.stand, u);
    p.lean += 10 * Math.sin(Math.PI * u);                         // se apoya hacia delante al levantarse
    r.pose = breathe(p, t, 1, 0.4);
    r.g = 1.9 + 0.4 * beatPulse(t);
  }
  return r;
}
const IMP_X = LX - 0.62, EUF_X = RX + 0.58, IMP_END = -2.2, EUF_END = 1.6, WALK_V = 0.46;
function walkPhase(dist) { return dist / 0.3 * Math.PI; }
function impAt(t) {                                               // IMPULSO: echa toda la madera, grita, se apaga, se sienta en el tronco
  const r = { anchor: V3(IMP_X, 0, LANE_O), pose: null, facing: 1, scale: 1.0, pull: 0 };
  if (t < T.OUT_L) {
    let p = mix(P9.hold, P9.throw, easeOut(prog(t, 0.08, 0.3)));
    p = mix(p, P9.cheer, smooth(prog(t, 0.55, 1.0)) * (1 - smooth(prog(t, 2.6, 3.3))));
    p = mix(p, P9.walk, smooth(prog(t, 2.6, 3.3)));
    if (t > 1.0 && t < 2.8) { p.ua_l += 10 * Math.sin(t * 9); p.ua_r += 10 * Math.sin(t * 9 + 1.4); p.lean -= 2 * Math.sin(t * 9); }
    r.pose = p;
  } else if (t < T.APPR) {
    const s = easeInOut(prog(t, 3.9, 4.6));
    r.anchor.x = lerp(IMP_X, SEAT.x, s);
    let p = mix(mix(P9.walk, P9.slump, smooth(prog(t, T.OUT_L, 3.9))), P9.sitShiver, s);
    r.pose = shiver(p, t, 2.2 * smooth(prog(t, 4.2, 5.0)), 0.3); r.pull = s;
  } else {
    const up = easeInOut(prog(t, T.APPR, T.APPR + 0.6)), d = Math.max(0, (t - T.APPR - 0.6) * WALK_V), dist = Math.min(d, IMP_END - SEAT.x);
    r.anchor.x = SEAT.x + dist; r.pull = 1 - up;
    let p = mix(shiver(P9.sitShiver, t, 2.2 * (1 - up), 0.3), P9.walk, up);
    const walking = d > 0 && d < IMP_END - SEAT.x;
    if (walking) p = walk(p, walkPhase(dist), 22 * smooth(prog(d, 0, 0.15)) * (1 - smooth(prog(d, IMP_END - SEAT.x - 0.15, IMP_END - SEAT.x))), 1.25, 0.8);
    if (!walking && d > 0) p = mix(P9.walk, P9.warm, smooth(prog(t, T.APPR + 0.6 + (IMP_END - SEAT.x) / WALK_V, T.APPR + 1.4 + (IMP_END - SEAT.x) / WALK_V)));
    r.pose = breathe(p, t, 1, 2.1);
  }
  return r;
}
function eufAt(t) {                                               // EUFORIA: echa algo al fuego, estallido de chispas, baila, se apaga
  const r = { anchor: V3(EUF_X, 0, LANE_O), pose: null, facing: -1, scale: 1.04, pull: 0 };
  if (t < T.OUT_R) {
    let p = breathe(P9.feed, t, 1, 1.1);
    p = mix(p, P9.cheer, easeOut(prog(t, T.FL_R - 0.05, T.FL_R + 0.25)));
    if (t > T.FL_R + 0.3) { const d = Math.sin((t - 1.9) * 7.5); p.ua_l += 14 * d; p.ua_r -= 14 * d; p.lean += 4 * d; p.th_l += 6 * d; p.th_r += 6 * d; }
    p = mix(p, P9.walk, smooth(prog(t, 4.0, 4.5)));
    r.pose = p;
  } else if (t < T.APPR + 0.2) {
    r.pose = shiver(mix(P9.walk, P9.hug, smooth(prog(t, T.OUT_R, 5.2))), t, 2.0 * smooth(prog(t, 4.8, 5.4)), 2.2);
  } else {
    const t0 = T.APPR + 0.2, up = smooth(prog(t, t0, t0 + 0.5)), d = Math.max(0, (t - t0 - 0.4) * WALK_V), L = EUF_X - EUF_END, dist = Math.min(d, L);
    r.anchor.x = EUF_X - dist;
    let p = mix(shiver(P9.hug, t, 2.0 * (1 - up), 2.2), P9.walk, up);
    if (d > 0 && d < L) p = walk(p, walkPhase(dist), 22 * smooth(prog(d, 0, 0.15)) * (1 - smooth(prog(d, L - 0.15, L))), 1.25, 0.8);
    if (d >= L) p = mix(P9.walk, P9.warm, smooth(prog(t, t0 + 0.4 + L / WALK_V, t0 + 1.2 + L / WALK_V)));
    r.pose = breathe(p, t, 1, 3.3);
  }
  return r;
}

// ------------------------------------------------------------------ planos de los actores
const _fwd = V3(0, 0, 0), _ray = new THREE.Ray(), _pln = new THREE.Plane(), _hit = V3(0, 0, 0), _inv = new THREE.Matrix4();
function placePlane(pl, center) { pl.center = center.clone(); pl.m.position.copy(center); pl.m.quaternion.copy(camera.quaternion); pl.m.updateMatrixWorld(true); }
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
  // la escala del trazo se corrige por la distancia (el plano puede ir adelantado hacia la cámara: regla 9)
  const dA = camera.position.distanceTo(act.anchor), dP = camera.position.distanceTo(pl.center);
  const k = pl.PXM * MPU * (act.scale || 1) * (dP / Math.max(0.01, dA));
  const ik = (act.ik || []).map((q) => ({ side: q.side, amt: q.amt ?? 1, target: typeof q.target === 'function' ? q.target : toPl(pl, q.target) }));
  const sx = S(act.anchor), sx2 = S(act.anchor.clone().add(V3(act.facing, 0, 0)));
  const fac = Math.abs(sx2[0] - sx[0]) < 8 ? 1 : Math.sign(sx2[0] - sx[0]);
  const J = drawStick(toPl(pl, act.anchor.clone().add(V3(0, 0.012, 0))), k, act.pose, { seed: seed + fr * 7, anchorHip: false, facing: fac, ik, cracks: act.g || 0, ...style });
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  return J;
}
// mismo esqueleto en coordenadas de mundo (para las manos de IMPULSO con los troncos)
function worldJoints(act) {
  const k = MPU * (act.scale || 1), J0 = joints(act.pose, k), fy = Math.max(J0.ft_l[1], J0.ft_r[1]), f = act.facing || 1, o = {};
  for (const key in J0) o[key] = V3(act.anchor.x + J0[key][0] * f, act.anchor.y + fy - J0[key][1], act.anchor.z);
  return o;
}

// ------------------------------------------------------------------ cámara
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
const CX = (IMP_X + EUF_X) / 2;
function shotWide(t) {                                            // los tres fuegos en fila bajo el aguacero
  const u = smooth(prog(t, 0, T.CLOSE));
  return { pos: V3(CX + lerp(0.0, 0.3, u), lerp(1.5, 1.35, u), lerp(10.6, 9.6, u)), tgt: V3(CX, lerp(1.55, 1.35, u), 0), fov: 58 };
}
function shotClose(t) {                                           // zoom al centro: la lluvia golpea su espalda, la brasa casi muere
  const u = easeInOut(prog(t, T.CLOSE, T.DROP));
  return { pos: V3(EX - 0.25 + lerp(0.2, 0.05, u), lerp(1.0, 0.7, u), lerp(4.4, 3.3, u)), tgt: V3(EX - 0.3, lerp(0.5, 0.42, u), 0), fov: 50 };
}
function shotRise(t) {                                            // el pilar sube: la cámara retrocede y se eleva, orbitando apenas
  const u = easeOut(prog(t, T.DROP, T.DROP + 3.0)), v = easeInOut(prog(t, T.DROP, T.STAND));
  const a = THREE.MathUtils.degToRad(90 + 14 * Math.sin((t - T.DROP) * 0.42)), R = lerp(3.0, 8.4, u) + 0.8 * v;
  return { pos: V3(EX - 0.3 + R * Math.cos(a), lerp(0.7, 1.9, u) + 0.4 * v, R * Math.sin(a)), tgt: V3(EX - 0.3, lerp(0.8, 2.9, u), 0), fov: lerp(54, 62, u) };
}
function shotEnd(t) {                                             // plano general con dolly-out: los otros dos se acercan al calor
  const u = easeInOut(prog(t, T.STAND, T.END)), s = shotRise(T.STAND);
  const target = V3(CX + 0.1, lerp(s.tgt.y, 2.7, u), 0);
  return { pos: V3(lerp(s.pos.x, CX + 0.2, u), lerp(s.pos.y, 3.0, u), lerp(s.pos.z, 13.2, u)), tgt: target, fov: lerp(62, 60, u) };
}
function camAt(t) {
  let c;
  if (t < T.CLOSE) c = shotWide(t);
  else if (t < T.DROP) c = shotClose(t);
  else if (t < T.STAND) c = shotRise(t);
  else c = shotEnd(t);
  c = { pos: c.pos.clone(), tgt: c.tgt.clone(), fov: c.fov };
  const sc = Math.max(1, c.pos.distanceTo(c.tgt) / 6);
  c.pos.x += n1(t) * 0.06 * sc; c.pos.y += n2(t) * 0.05 * sc;
  const sh = (t >= T.DROP ? 0.12 * Math.exp(-(t - T.DROP) / 0.2) : 0);
  if (sh > 0.001) { c.pos.x += Math.sin(t * 91) * sh; c.pos.y += Math.cos(t * 77) * sh; }
  const punch = 0.012 * beatPulse(t) + 0.06 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.2) : 0);
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}

// ------------------------------------------------------------------ partículas
function flameAt(pts, sd, f, t, size) {
  const pa = pts.geometry.attributes.position, ca = pts.geometry.attributes.color, n = sd.length;
  pts.material.size = size;
  for (let i = 0; i < n; i++) {
    const s = sd[i];
    if (f.amp <= 0.01 || f.h <= 0.01) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    const rate = clamp(3.0 / f.h, 0.7, 7) * (0.75 + 0.5 * s.b), p = (t * rate + s.a) % 1;
    const ang = s.c * 6.28 + t * (1.5 + s.d * 2) + p * 2.5, rr = f.r * Math.pow(1 - p, 0.8) * Math.sqrt(s.e) * (1 + 0.25 * Math.sin(t * 6 + s.a * 9));
    const sway = Math.sin(t * 3.1 + s.a * 4) * 0.08 * f.h * p;
    pa.setXYZ(i, f.x + Math.cos(ang) * rr + sway, 0.04 + f.h * Math.pow(p, 0.9), f.z + Math.sin(ang) * rr * 0.9);
    const v = f.amp * Math.pow(1 - p, 1.25) * (0.55 + 0.45 * s.d) * (f.ember ? 1.2 : (f.big ? 0.04 : 0.11));
    ca.setXYZ(i, v, v * lerp(0.78, 0.28, p), v * lerp(0.36, 0.02, p));
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
}
function smokeAt(pts, sd, x, t0, t) {
  const pa = pts.geometry.attributes.position, ca = pts.geometry.attributes.color;
  for (let i = 0; i < sd.length; i++) {
    const s = sd[i], age = t - t0 - s.a * 0.9;
    if (age < 0) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    const L = 3.2 + s.b * 1.5, u = (age % L) / L;
    pa.setXYZ(i, x + (s.c - 0.5) * 0.4 + u * 1.3 + Math.sin(t * 0.8 + s.d * 6) * 0.2 * u, 0.25 + u * 4.6, (s.e - 0.5) * 0.5);
    const v = 0.2 + 0.25 * s.d * (1 - u);
    ca.setXYZ(i, v * 0.92, v * 0.95, v);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
}
let SPB = [], SPK = [];
function buildSparks() {
  const r = mulberry32(2030); SPK = [];
  for (const b of SPB) for (let i = 0; i < b.n && SPK.length < SPARK_N; i++) {
    const a = r() * Math.PI * 2, el = (r() - 0.2) * Math.PI * 0.8, sp = b.sp * (0.35 + r() * 0.9);
    const off = V3(Math.cos(a) * b.rad * r(), (r() - 0.5) * (b.hy || 0), Math.sin(a) * b.rad * r());
    const c = b.multi ? [[1, 0.8, 0.4], [1, 0.95, 0.7], [1, 0.55, 0.25]][i % 3] : b.col;
    SPK.push({ b, off, c, vx: Math.cos(a) * Math.cos(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp * 0.6, vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
}
function particlesAt(t, kp) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt = s ? t - s.b.t : -1;
    if (!s || !(dt >= 0 && dt < s.life)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    pa.setXYZ(i, s.b.pos.x + s.off.x + s.vx * dt, Math.max(0.02, s.b.pos.y + s.off.y + s.vy * dt - (s.b.grav ?? 2.5) * dt * dt), s.b.pos.z + s.off.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * (s.b.g ?? 1.6);
    ca.setXYZ(i, v * s.c[0], v * s.c[1], v * s.c[2]);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  // espirales de chispas doradas que suben del pilar
  const ha = helixPts.geometry.attributes.position, hc = helixPts.geometry.attributes.color, on = smooth(prog(t, T.DROP, T.DROP + 0.5));
  for (let i = 0; i < HELIX_N; i++) {
    const s = HXS[i], u = (t * (0.18 + 0.12 * s.b) + s.a) % 1, y = u * 11;
    const ang = (s.c < 0.5 ? 1 : -1) * (u * 9 + t * 1.6) + (s.c < 0.5 ? 0 : Math.PI) + s.d * 0.6, rad = 0.45 + 0.9 * u + 0.12 * Math.sin(t * 3 + s.e * 7);
    ha.setXYZ(i, EX + Math.cos(ang) * rad, 0.3 + y, Math.sin(ang) * rad * 0.8);
    const v = on * (1.2 + 0.8 * kp) * Math.pow(1 - u, 0.8) * (0.4 + 0.6 * s.e);
    hc.setXYZ(i, v, v * 0.68, v * 0.28);
  }
  ha.needsUpdate = true; hc.needsUpdate = true;
  // vapor: la lluvia se evapora en el borde del círculo seco
  const sa = steamPts.geometry.attributes.position, sc = steamPts.geometry.attributes.color, R = dryR(t);
  for (let i = 0; i < STEAM_N; i++) {
    const s = STS[i], u = (t * (0.4 + 0.3 * s.b) + s.a) % 1, a = s.c * 6.28, rr = R * (0.92 + 0.12 * s.d);
    sa.setXYZ(i, EX + Math.cos(a) * rr, 0.05 + u * 1.5, Math.sin(a) * rr);
    const v = R > 0.5 ? 0.03 * Math.sin(Math.PI * u) * rainAmt(t) * smooth(prog(t, T.DROP + 0.8, T.DROP + 2)) : 0;
    sc.setXYZ(i, v * 0.9, v * 0.92, v);
  }
  sa.needsUpdate = true; sc.needsUpdate = true;
}
const _dir = V3(0.22, -1, 0.06).normalize();
function rainAt(t) {
  const pa = rainGeo.attributes.position, ca = rainGeo.attributes.color, R = Math.max(dryR(t), t >= T.DROP ? 1.4 : 0), amt = rainAmt(t);
  const cz = camera.position.z;
  for (let i = 0; i < RAIN_N; i++) {
    const s = RNS[i], sp = 13 * (0.85 + 0.3 * s.d), H0 = 9;
    const y = H0 - ((t * sp + s.c * H0) % H0);
    const x = CX - 9 + s.a * 18 + (y - H0 / 2) * 0.22, z = cz - 1.2 - s.b * 15 + (y - H0 / 2) * 0.06;
    const L = 0.28 + 0.14 * s.e;
    pa.setXYZ(i * 2, x, y, z); pa.setXYZ(i * 2 + 1, x - _dir.x * L, y - _dir.y * L, z - _dir.z * L);
    const dx = x - EX, inside = Math.hypot(dx, z) < R;
    const v = inside ? 0 : (0.34 + 0.3 * s.e) * amt;
    ca.setXYZ(i * 2, v * 0.6, v * 0.72, v); ca.setXYZ(i * 2 + 1, v * 0.25, v * 0.32, v * 0.45);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), sc = V3(1, 1, 1), p = V3(0, 0, 0);
  for (let i = 0; i < RIP_N; i++) {
    const s = RPS[i], per = 0.55 * (0.8 + 0.4 * s.c), u = ((t + s.d * per) % per) / per;
    const x = CX - 7 + s.a * 14, z = -3.5 + s.b * 11 + Math.floor((t + s.d * per) / per) * 0.37 % 1;
    const hide = Math.hypot(x - EX, z) < R;
    const k = hide ? 0.0001 : (0.03 + 0.12 * u) * (1 - u * 0.3) * amt;
    p.set(x, 0.012, z); sc.set(k, k, k); m.compose(p, q, sc); ripples.setMatrixAt(i, m);
  }
  ripples.instanceMatrix.needsUpdate = true; ripMat.opacity = 0.2 * amt;
}

// ------------------------------------------------------------------ 2D
function halo(x, y, r, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${Math.min(1, a)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function reflection(f, a) {                                        // reflejo del fuego en el suelo mojado
  if (a <= 0.01 || f.h <= 0.02) return;
  const b = S(V3(f.x, 0, f.z)), tp = S(V3(f.x, f.h * 0.8, f.z)), w = Math.abs(S(V3(f.x + f.r, 0, f.z))[0] - b[0]) * 1.6 + 10;
  const len = Math.min(700, Math.abs(b[1] - tp[1]) * 0.8);
  if (b[2] > 1) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, b[1], 0, b[1] + len);
  g.addColorStop(0, `rgba(255,170,80,${0.35 * a})`); g.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(b[0], b[1] + len / 2, w, len / 2, 0, 0, 7); ctx.fill(); ctx.restore();
}
function vignette(a) {
  const rg = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.3, W / 2, H * 0.5, H * 0.8);
  rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, `rgba(2,2,3,${a})`);
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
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
const flash = (t) => { let f = 0; for (const [t0, a] of [[0.55, 1], [0.68, 0.6], [5.35, 0.9], [5.47, 0.5]]) if (t >= t0) f += a * Math.exp(-(t - t0) / 0.07); return f; };

// ------------------------------------------------------------------ troncos lanzados por IMPULSO (balística hasta la pila, sin atravesarla)
let LOGS = [];
function buildLogs() {
  const r = mulberry32(606), J = worldJoints(impAt(0.05)), hand = J.ha_r.clone().lerp(J.ha_l, 0.5);
  LOGS = THROWN.map((m, i) => {
    const a = i / THROWN.length * Math.PI + 0.4, p0 = hand.clone().add(V3(0.02 * i, -0.04 * i, (i - 1.5) * 0.06));
    const pf = V3(LX + Math.cos(a) * 0.12, 0.38 + 0.07 * (i % 2), Math.sin(a) * 0.12);
    const T0 = 0.22 + 0.04 * i, v = pf.clone().sub(p0).sub(V3(0, -4.9 * T0 * T0, 0)).multiplyScalar(1 / T0);
    return { m, p0, pf, v, T0, t0: 0.22 + 0.02 * i, rot: [0, a, Math.PI / 2 - 0.5 + 0.2 * (i % 2)], spin: (r() - 0.5) * 12 };
  });
}
function logsAt(t) {
  LOGS.forEach((L) => {
    const tau = t - L.t0;
    if (tau < 0) { const J = worldJoints(impAt(t)), h = J.ha_r.clone().lerp(J.ha_l, 0.5); L.m.position.copy(h).add(L.p0.clone().sub(LOGS[0].p0)); L.m.rotation.set(0, 0, Math.PI / 2); }
    else if (tau < L.T0) { L.m.position.copy(L.p0).addScaledVector(L.v, tau); L.m.position.y -= 4.9 * tau * tau; L.m.rotation.set(L.rot[0], L.rot[1] * tau / L.T0, Math.PI / 2 + L.spin * tau); }
    else { L.m.position.copy(L.pf); L.m.rotation.set(L.rot[0], L.rot[1], L.rot[2]); }
  });
}

// ------------------------------------------------------------------ render
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t), sp = spurtPulse(t);
  LABEL_BOXES.length = 0;
  const c = camAt(t);
  camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld();
  const df = t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.22) : 0;
  const post = t >= T.DROP;
  const warm = smooth(prog(t, T.DROP, T.DROP + 1.5)), clear = smooth(prog(t, 15.0, 21.5)), fl = flash(t);
  const FL = fireL(t), FR = fireR(t), FC = fireC(t);
  // ---- fuegos, humo, brasa
  flameAt(FLAME.L, FLS.L, FL, t, lerp(0.18, 0.62, clamp(FL.h / 3.7)));
  flameAt(FLAME.R, FLS.R, FR, t, lerp(0.18, 0.55, clamp(FR.h / 2.9)));
  flameAt(FLAME.C, FLS.C, FC, t, FC.ember ? 0.045 : lerp(0.12, 0.72, clamp(FC.h / 5.4)));
  smokeAt(SMOKE.L, SMS.L, LX, T.OUT_L, t); smokeAt(SMOKE.R, SMS.R, RX, T.OUT_R, t);
  for (const [k, t0] of [['L', T.OUT_L], ['R', T.OUT_R]]) SMOKE[k].material.opacity = 0.11 * smooth(prog(t, t0, t0 + 0.4)) * lerp(1, 0.4, smooth(prog(t, t0 + 4, t0 + 12)));
  ember.visible = !post; ember.scale.setScalar(0.6 + 0.5 * clamp(emberAmp(t))); emberMat.color.setRGB(1, 0.55 + 0.25 * clamp(emberAmp(t)), 0.2);
  charMat.emissiveIntensity = 0; woodMat.emissiveIntensity = 0;
  const glowL = (1 - smooth(prog(t, T.OUT_L, T.OUT_L + 1.5))) * smooth(prog(t, 0.3, 0.6));
  woodMat.emissiveIntensity = 0.5 * glowL;
  dryDisc.visible = post; { const R = Math.max(0.01, dryR(t)); dryDisc.scale.set(R, R, 1); dryMat.emissiveIntensity = 0.05 + 0.25 * kp; }
  logsAt(t);
  // ---- actores (12 fps)
  const coldRim = { col: 'rgba(165,212,255,0.95)', dx: -1.5, dy: -1.6, wid: 1.8, blur: 4, a: 1 };
  const goldRim = (dx) => ({ col: 'rgba(255,204,120,0.95)', dx, dy: -1.4, wid: 2.0, blur: 7, a: 1 });
  const Hs = S(V3(EX, 0, 0))[0];
  const I = impAt(tq), E = eufAt(tq);
  const silSty = (a, litL, side) => ({ color: '#2a3c66', back: '#22304f', ink: '#04060c', glow: 'rgba(90,170,255,0.45)', rim: (litL > 0.3) ? goldRim(side) : coldRim });
  const sideTo = (x) => (S(V3(x, 1, 0))[0] > S(I.anchor)[0] ? 1.6 : -1.6);
  const litI = post ? 1 : FL.amp, litE = post ? 1 : FR.amp;
  const rimI = post ? (Hs > S(I.anchor)[0] ? 1.6 : -1.6) : sideTo(LX);
  const rimE = post ? (Hs > S(E.anchor)[0] ? 1.6 : -1.6) : (S(V3(RX, 1, 0))[0] > S(E.anchor)[0] ? 1.6 : -1.6);
  drawOnPlane(PL_S[0], I, fr, 31, silSty(I, litI, rimI), I.anchor.clone().add(V3(0, 0.95, 0.5 * I.pull + 0.05)));
  drawOnPlane(PL_S[1], E, fr, 47, silSty(E, litE, rimE), E.anchor.clone().add(V3(0, 0.95, 0.05)));
  const A = heroAt(tq);
  drawOnPlane(PL_A, A, fr, 1, { rim: post ? goldRim(Hs > S(A.anchor)[0] ? 1.6 : -1.6) : coldRim, glow: post ? 'rgba(255,190,100,0.6)' : 'rgba(255,180,90,0.3)' }, A.anchor.clone().add(V3(0, 0.95, 0.06)));
  // ---- luces
  lightL.intensity = 30 * FL.amp * clamp(FL.h / 2); lightL.position.y = 0.3 + FL.h * 0.35;
  lightR.intensity = 26 * FR.amp * clamp(FR.h / 2); lightR.position.y = 0.3 + FR.h * 0.35;
  lightC.intensity = FC.ember ? 0.5 * FC.amp : 34 * (0.9 + 0.3 * sp + 0.15 * kp); lightC.position.y = FC.ember ? 0.12 : 1.6;
  lightC.distance = FC.ember ? 3 : 40;
  scene.fog = new THREE.FogExp2(col('#0a1220').lerp(col('#3a2418'), warm * 0.6).lerp(col('#8a6048'), clear * 0.5), lerp(0.045, 0.028, warm));
  skyMat.uniforms.uClear.value = clear; skyMat.uniforms.uFlash.value = fl; skyMat.uniforms.uWarm.value = warm; skyMat.uniforms.uT.value = t;
  hemi.intensity = lerp(1.5, 0.8, warm) + 2.2 * fl; moon.intensity = lerp(1.1, 0.5, warm) + 1.5 * fl; iceL.intensity = lerp(0.9, 0.35, warm);
  warmHemi.intensity = 0.5 * warm + 0.5 * clear; dawnL.intensity = 2.0 * clear;
  renderer.toneMappingExposure = 1.05 + 0.5 * df;
  particlesAt(t, kp); rainAt(t);
  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  // ---- luces 2D: reflejos en el suelo mojado y halos
  reflection(FL, FL.amp * 0.9); reflection(FR, FR.amp * 0.9); reflection(FC, post ? 0.45 : 0.6 * FC.amp);
  if (FL.amp > 0.01) { const p = S(V3(LX, FL.h * 0.4, 0)); halo(p[0], p[1], 120 + 260 * clamp(FL.h / 3.7), '255,150,70', 0.3 * FL.amp); }
  if (FR.amp > 0.01) { const p = S(V3(RX, FR.h * 0.4, 0)); halo(p[0], p[1], 110 + 230 * clamp(FR.h / 2.9), '255,160,80', 0.3 * FR.amp); }
  { const p = S(V3(EX, FC.ember ? 0.05 : FC.h * 0.35, 0));
    if (FC.ember) halo(p[0], p[1], t < T.CLOSE ? 40 : 110, '255,170,70', 0.55 * clamp(FC.amp)); else halo(p[0], p[1], 520 + 120 * sp, '255,170,80', 0.42 + 0.15 * kp); }
  // ---- grading
  ctx.globalCompositeOperation = 'multiply';
  const wg = Math.max(warm * 0.75, clear);
  const gc = [lerp(180, 255, wg), lerp(200, 226, wg), lerp(245, 196, wg)].map(Math.round);
  ctx.fillStyle = `rgb(${gc.join(',')})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const flw = 0.45 * df;
  if (flw > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,150,${flw})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (fl > 0.02) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(170,200,255,${0.16 * fl})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (Math.abs(t - T.CLOSE) < 0.04) { ctx.fillStyle = `rgba(0,0,0,${0.85 * (1 - Math.abs(t - T.CLOSE) / 0.04)})`; ctx.fillRect(0, 0, W, H); }
  vignette(lerp(0.55, 0.4, warm));
  // ---- pills de concepto (clamp T2)
  const aPill = smooth(prog(t, 0.3, 0.6)) * (1 - smooth(prog(t, 4.8, 5.1)));
  { const J = worldJoints(I); const p = S(J.head.clone().add(V3(0, 0.55, 0))); label('IMPULSO', p[0], p[1], aPill, '150,205,255', 40); }
  { const J = worldJoints(E); const p = S(J.head.clone().add(V3(0, 0.55, 0))); label('EUFORIA', p[0], p[1], aPill, '150,205,255', 40); }
  { const J = worldJoints(A); const p = S(J.head.clone().add(V3(0, 0.32, 0)));
    label('CONSTANCIA', p[0], p[1], Math.max(aPill, smooth(prog(t, 9.3, 9.6)) * (1 - smooth(prog(t, 13.6, 14.0)))), t >= T.DROP ? '255,206,120' : '255,196,110', 40); }
  // ---- textos (degradado oscuro detrás: regla 2)
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.22, `rgba(5,3,3,${0.7 * a})`); g.addColorStop(0.78, `rgba(5,3,3,${0.7 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 4.75, 5.0)));
  band(230, 400, aIntro);
  caption('CUALQUIERA ARDE UN DÍA.', 330, aIntro, '#e6eefb', 62);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.12)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.12));
  band(222, a2 > 0 ? 620 : 470, Math.max(a1, a2));
  caption('LO DIFÍCIL ES NO APAGARSE', 318, a1, '#fff1d6', 58, pop(SH.txt1));
  caption('EN LA LLUVIA.', 392, a1, '#fff1d6', 58, pop(SH.txt1));
  caption('PROTEGE TU LLAMA.', 540, a2, '#ffcf73', 72, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__labels = LABEL_BOXES.slice();
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop; T.BLOW = EV.blow;
  T.FL_L = EV.flareL; T.FL_R = EV.flareR; T.OUT_L = EV.outL; T.OUT_R = EV.outR; T.CLOSE = EV.close; T.STAND = EV.stand; T.APPR = EV.approach;
  KICKS = SH.kicks.map((k) => k.t); SPURTS = SH.spurts;
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  const GOLD = [1.0, 0.72, 0.36];
  buildLogs();
  SPB = [];
  SPB.push({ t: T.FL_L + 0.05, pos: V3(LX, 0.5, 0), n: 300, sp: 3.0, up: 2.0, life: 1.4, g: 1.3, col: GOLD, grav: 1.2, rad: 0.3 });
  SPB.push({ t: T.FL_R, pos: V3(RX, 0.6, 0), n: 650, sp: 5.2, up: 2.6, life: 1.6, g: 1.7, multi: 1, grav: 2.0, rad: 0.2 });
  for (const tb of [2.35, 3.1, 3.8]) SPB.push({ t: tb, pos: V3(RX, 1.0, 0), n: 160, sp: 3.6, up: 2.2, life: 1.2, g: 1.4, multi: 1, grav: 2.0, rad: 0.2 });
  SPB.push({ t: T.DROP, pos: V3(EX, 0.3, 0), n: 1000, sp: 6.5, up: 4.0, life: 1.8, g: 1.8, col: GOLD, grav: 1.0, rad: 0.3 });
  for (const k of SPURTS) SPB.push({ t: k, pos: V3(EX, 2.2, 0), n: 85, sp: 2.6, up: 4.5, life: 1.6, g: 1.6, col: GOLD, grav: -0.4, rad: 0.5, hy: 3 });
  buildSparks();
  return { SH: { drop: SH.drop, spurts: SPURTS.length }, imp: [IMP_X, SEAT.x, IMP_END], euf: [EUF_X, EUF_END] };
};
window.__ready = true;
