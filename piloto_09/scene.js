// PILOTO 09 (ES) - "SOLTAR EL PESO"
// Cruza unas barras sobre el abismo arrastrando 3 cadenas con bloques (PASADO, CULPA, MIEDO). Cuelga de un brazo,
// sus grietas doradas arden y en los 3 golpes del beat rompe las cadenas. La luz pasa a ámbar y cruza ligero.
// Three.js (escena 3D con focos volumétricos, 30 fps) + stickman 2D de tinta (Canvas 2D, 12 fps).
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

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
function rockCanvas(seed, base = [92, 96, 104], strata = false, size = 512) {
  const r = mulberry32(seed);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, size, size);
  for (let i = 0; i < size * 6; i++) {
    const v = r() * 60 - 30;
    g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.35)`;
    const s = 2 + r() * (size / 40);
    g.fillRect(r() * size, r() * size, s, s * (strata ? 0.35 : 1));
  }
  g.strokeStyle = 'rgba(10,10,12,0.45)'; g.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    let x = r() * size, y = r() * size; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (r() - 0.5) * size * 0.12; y += (strata ? 0.3 : 1) * (r() - 0.5) * size * 0.12; g.lineTo(x, y); }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function crackCanvas(seed, lines = 9, size = 512) {
  const e = document.createElement('canvas'); e.width = e.height = size;
  const g = e.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, size, size);
  const r = mulberry32(seed); g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.lineCap = 'round';
  for (let k = 0; k < lines; k++) {
    let x = r() * size, y = r() * size; g.lineWidth = 3 + r() * 5; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 8; s++) { x += (r() - 0.5) * size * 0.25; y += (r() - 0.5) * size * 0.25; g.lineTo(x, y); }
    g.stroke();
  }
  return new THREE.CanvasTexture(e);
}

// ------------------------------------------------------------------ cielo (domo por panel)
const skyMat = new THREE.ShaderMaterial({
  uniforms: { uTop: { value: col('#04070c') }, uHor: { value: col('#0d1520') }, uSun: { value: V3(-0.2, 0.06, -1).normalize() }, uSunAmt: { value: 0 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSun; uniform float uSunAmt; varying vec3 vD;
    void main(){
      vec3 d = normalize(vD); float h = d.y;
      float hz = pow(1.0 - clamp(h, 0.0, 1.0), 5.0);
      vec3 c = mix(uTop, uHor, hz);
      float s = max(dot(d, uSun), 0.0);
      float disc = smoothstep(0.99500, 0.99590, s);
      c += uSunAmt * (vec3(1.0, 0.46, 0.1) * disc * 1.6 + vec3(1.0, 0.42, 0.1) * pow(s, 40.0) * 1.0 + vec3(1.0, 0.4, 0.12) * pow(s, 5.0) * 0.35);
      if (h < 0.0) c *= 0.5;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 64, 32), skyMat);
sky.renderOrder = -10; scene.add(sky);


// ------------------------------------------------------------------ materiales y utilidades de escena
const coneMat = (c, h) => new THREE.ShaderMaterial({
  uniforms: { uCol: { value: col(c) }, uOp: { value: 0.2 }, uH: { value: h } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uCol; uniform float uOp; uniform float uH; varying vec3 vP;
    void main(){ float y = clamp(vP.y / uH + 0.5, 0.0, 1.0); float a = uOp * pow(1.0 - y, 0.9) * (0.25 + 0.75 * smoothstep(0.0, 0.35, y));
      gl_FragColor = vec4(uCol * a, a); }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
});
const std = (c, r = 0.9, extra = {}) => new THREE.MeshStandardMaterial({ color: col(c), roughness: r, ...extra });
function box(w, h, d, m, x, y, z, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); (parent || scene).add(b); return b; }
function metalCanvas(seed, base, size = 256) {
  const r = mulberry32(seed), c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, size, size);
  for (let i = 0; i < size * 3; i++) { const v = r() * 40 - 20; g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.4)`; g.fillRect(r() * size, r() * size, 1 + r() * 4, 1 + r() * 2); }
  for (let i = 0; i < 18; i++) { g.strokeStyle = `rgba(0,0,0,${0.15 + r() * 0.2})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const x = r() * size, y = r() * size; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 20); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ------------------------------------------------------------------ el escenario: barras sobre el abismo
// Las barras (pasamanos) van a lo largo de x a la altura Y_R; peldaños cada RS. Plataforma de salida (x<0) y de llegada (x>PLAT_X).
const Y_R = 3.3, RS = 0.4, N_RUNG = 28, PLAT_Y = 1.25, PLAT_X = 11.0, LIGHT_X = 15.3;
const W_ = {};
{
  const steel = std('#7c8592', 0.38, { metalness: 0.85 }), dark = std('#2c3038', 0.6, { metalness: 0.7 });
  // rieles y peldaños (los extremos de los peldaños asoman como puntos brillantes)
  for (const z of [-0.33, 0.33]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 11.6, 10), steel); r.rotation.z = Math.PI / 2; r.position.set(5.2, Y_R + 0.07, z); scene.add(r); }
  const rg = new THREE.CylinderGeometry(0.022, 0.022, 0.84, 10); rg.rotateX(Math.PI / 2);
  const rungs = new THREE.InstancedMesh(rg, steel, N_RUNG);
  const m = new THREE.Matrix4();
  for (let i = 0; i < N_RUNG; i++) { m.makeTranslation(i * RS, Y_R, 0); rungs.setMatrixAt(i, m); }
  scene.add(rungs);
  const capG = new THREE.SphereGeometry(0.03, 10, 8), capM = new THREE.MeshBasicMaterial({ color: col('#c9d3e2') });
  W_.caps = new THREE.InstancedMesh(capG, capM, N_RUNG * 2);
  for (let i = 0; i < N_RUNG; i++) for (const s of [0, 1]) { m.makeTranslation(i * RS, Y_R, s ? 0.43 : -0.43); W_.caps.setMatrixAt(i * 2 + s, m); }
  scene.add(W_.caps);
  // colgadores y celosía superior
  for (let x = -0.4; x < 11.5; x += 2.4) for (const z of [-0.33, 0.33]) box(0.025, 1.75, 0.025, dark, x, Y_R + 0.95, z);
  const truss = (x0, x1, y, z, h, m2) => {
    box(x1 - x0, 0.06, 0.06, m2, (x0 + x1) / 2, y, z); box(x1 - x0, 0.06, 0.06, m2, (x0 + x1) / 2, y + h, z);
    for (let x = x0; x < x1; x += h) { const d = box(0.035, Math.hypot(h, h), 0.035, m2, x + h / 2, y + h / 2, z); d.rotation.z = ((Math.round((x - x0) / h) % 2) ? 1 : -1) * Math.PI / 4; box(0.035, h, 0.035, m2, x, y + h / 2, z); }
  };
  truss(-6, 26, Y_R + 1.8, 0, 0.6, dark);
  // capas de barras al fondo (profundidad)
  const bg = (z, y, x0, x1, c) => {
    const mm = std(c, 0.5, { metalness: 0.7 });
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, x1 - x0, 8), mm); r.rotation.z = Math.PI / 2; r.position.set((x0 + x1) / 2, y + 0.07, z); scene.add(r);
    const n = Math.floor((x1 - x0) / RS), im = new THREE.InstancedMesh(capG, new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(1.4) }), n);
    for (let i = 0; i < n; i++) { m.makeTranslation(x0 + i * RS, y, z + 0.4); im.setMatrixAt(i, m); }
    scene.add(im);
  };
  bg(-2.6, 4.3, -6, 24, '#5d6672'); bg(-2.6, 2.2, -4, 20, '#5d6672');
  bg(-5.5, 3.4, -8, 26, '#46505c'); bg(-5.5, 5.4, -8, 26, '#46505c'); bg(-5.5, 1.0, -8, 26, '#46505c');
  bg(-10, 2.6, -12, 30, '#323a44'); bg(-10, 4.8, -12, 30, '#323a44'); bg(-10, 0.2, -12, 30, '#323a44');
  for (let x = -6; x < 28; x += 5.5) { const tw = box(0.5, 40, 0.5, std('#1d2128', 0.8, { metalness: 0.5 }), x, -12, -7.5); }
  for (let x = -9; x < 30; x += 7) box(0.6, 40, 0.6, std('#15181d', 0.9), x + 2, -12, -13);
  // plataformas
  const conc = metalCanvas(4, [58, 60, 64], 512); conc.repeat.set(6, 2);
  const platM = new THREE.MeshStandardMaterial({ map: conc, roughness: 0.85, metalness: 0.2 });
  box(6, 18, 2.4, platM, -0.6 - 3, PLAT_Y - 9, -0.4);
  W_.plat = box(14, 18, 5.4, platM, PLAT_X + 7, PLAT_Y - 9, -0.4);
  box(0.06, 0.06, 2.4, std('#a99a7a', 0.4, { metalness: 0.9 }), -0.6, PLAT_Y, -0.4);
  box(0.06, 0.06, 5.4, std('#a99a7a', 0.4, { metalness: 0.9 }), PLAT_X, PLAT_Y, -0.4);
  // la luz al final: un portal brillante en la pared del fondo
  const wallM = std('#24262b', 0.9);
  box(16, 8, 0.3, wallM, PLAT_X + 8, PLAT_Y + 4, -3.0);
  W_.portal = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.9), new THREE.MeshBasicMaterial({ color: col('#ffe2a8'), toneMapped: false, fog: false }));
  W_.portal.position.set(LIGHT_X, PLAT_Y + 1.45, -2.84); scene.add(W_.portal);
  W_.portalL = new THREE.PointLight(col('#ffb45e'), 0, 12, 1.3); W_.portalL.position.set(LIGHT_X, PLAT_Y + 1.6, -1.8); scene.add(W_.portalL);
}

// ------------------------------------------------------------------ focos volumétricos (fríos -> ámbar)
const SPOTS = [];
{
  const housingM = std('#1a1c20', 0.5, { metalness: 0.8 });
  for (const x of [-1.2, 2.2, 5.6, 9.0, 12.4, 15.8]) {
    const top = V3(x, 8.2, -0.5);
    const sp = new THREE.SpotLight(col('#9db4d8'), 0, 16, 0.32, 0.6, 1.2); sp.position.copy(top); sp.target.position.set(x + 0.3, 0, 0.2);
    scene.add(sp); scene.add(sp.target);
    const h = 11, cone = new THREE.Mesh(new THREE.ConeGeometry(Math.tan(0.32) * h, h, 40, 1, true), coneMat('#9db4d8', h));
    cone.position.copy(top).add(V3(0.15, -h / 2, 0.35)); cone.rotation.z = 0.027; scene.add(cone);
    const hs = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.4, 16), housingM); hs.position.copy(top).add(V3(0, 0.2, 0)); scene.add(hs);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.26, 20), new THREE.MeshBasicMaterial({ color: col('#dfe8ff'), toneMapped: false })); lens.rotation.x = Math.PI / 2; lens.position.copy(top).add(V3(0, -0.01, 0)); scene.add(lens);
    SPOTS.push({ sp, cone, lens, x });
  }
}
const hemi = new THREE.HemisphereLight(col('#7d8aa0'), col('#050608'), 0.35); scene.add(hemi);
const fill = new THREE.PointLight(col('#a8b4c8'), 3, 14, 1.4); scene.add(fill);
const heroL = new THREE.PointLight(col('#ffb45e'), 0, 4, 1.6); scene.add(heroL);
const blockL = new THREE.PointLight(col('#b9cbea'), 0, 6, 1.4); scene.add(blockL);

// ------------------------------------------------------------------ bloques (PASADO / CULPA / MIEDO)
function blockTex(label, seed) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 256; const g = c.getContext('2d');
  const r = mulberry32(seed);
  g.fillStyle = '#4a515c'; g.fillRect(0, 0, 320, 256);
  for (let i = 0; i < 1400; i++) { const v = r() * 30 - 15; g.fillStyle = `rgba(${74 + v},${81 + v},${92 + v},0.6)`; g.fillRect(r() * 320, r() * 256, 2 + r() * 5, 1 + r() * 3); }
  g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 8; g.strokeRect(10, 10, 300, 236);
  g.fillStyle = '#5a616c'; for (const [x, y] of [[24, 24], [296, 24], [24, 232], [296, 232]]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
  g.font = `900 ${label.length > 5 ? 66 : 76}px "Inter", "DejaVu Sans", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(0,0,0,0.85)'; g.fillText(label, 162, 132);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const e = document.createElement('canvas'); e.width = 320; e.height = 256; const ge = e.getContext('2d');
  ge.fillStyle = '#000'; ge.fillRect(0, 0, 320, 256); ge.font = g.font; ge.textAlign = 'center'; ge.textBaseline = 'middle'; ge.fillStyle = '#fff'; ge.fillText(label, 160, 128);
  const te = new THREE.CanvasTexture(e);
  return [t, te];
}
const CHAINS = [
  { label: 'PASADO', side: 'l', len: 0.8, dz: 0.16, size: [0.58, 0.42, 0.4] },
  { label: 'CULPA', side: 'r', len: 1.1, dz: 0.0, size: [0.54, 0.42, 0.4] },
  { label: 'MIEDO', side: 'l', len: 1.42, dz: -0.18, size: [0.56, 0.44, 0.42] },
];
function makeBlocks() {
  CHAINS.forEach((c, i) => {
    const [map, em] = blockTex(c.label, 40 + i);
    const side = new THREE.MeshStandardMaterial({ color: col('#9aa3b0'), roughness: 0.55, metalness: 0.45, map: metalCanvas(50 + i, [70, 76, 86]) });
    const front = new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.5, emissive: col('#b8ccef'), emissiveMap: em, emissiveIntensity: 0.75 });
    const mats = [side, side, side, side, front, side];
    c.mesh = new THREE.Mesh(new THREE.BoxGeometry(...c.size), mats); scene.add(c.mesh);
    c.front = front;
  });
}
document.fonts.load('900 60px "Inter"').then(() => {}).catch(() => {});

// ------------------------------------------------------------------ partículas
function points(n, size, map) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  p.frustumCulled = false; scene.add(p); return p;
}
const SPARK_N = 1500, MOTE_N = 900, TRAIL_N = 500;
const sparkPts = points(SPARK_N, 0.05, DOT), motePts = points(MOTE_N, 0.035, DOT), trailPts = points(TRAIL_N, 0.045, DOT);
const motes = [];
{ const r = mulberry32(99); for (let i = 0; i < MOTE_N; i++) motes.push({ x: r(), y: r(), z: r(), ph: r() * 6.28, sp: 0.3 + r(), sz: r() }); }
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
  const pass = (outline) => {
    const r2 = opt.clean ? () => 0.5 : mulberry32(opt.seed);
    const ex = outline ? Math.max(3, w * 0.42) : 0;
    for (const [a, b] of bones('l')) inkStroke(a, b, w + ex, r2, outline ? ink : back);
    inkStroke(J.hip, J.neck, wT + ex, r2, outline ? ink : ivory);
    for (const [a, b] of bones('r')) inkStroke(a, b, w + ex, r2, outline ? ink : ivory);
    inkHead(J.head, hr + ex / 2, r2, outline ? ink : ivory);
  };
  ctx.save();
  if (opt.alpha !== undefined) ctx.globalAlpha = opt.alpha;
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
const SAFE = { left: 60, right: 140, top: 210, bottom: 430 };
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
function scaleAt(world, height = 1.8) {
  const a = project(world), b = project(world.clone().add(V3(0, height, 0)));
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(height);
  const c = project(world.clone().add(right));
  return { p: a, k: Math.max(Math.abs(a[1] - b[1]), 0.8 * Math.hypot(c[0] - a[0], c[1] - a[1])) / RIG_H };
}
const S = (v) => project(v);

// ------------------------------------------------------------------ guion
let EV = null, SH = null, BEATS = [], HITS = [8.16, 8.775, 9.42, 10.065], CROSS = [];
const T = { AMBER: 10.065, RELEASE: 17.3, LAND: 17.78, WALK: 19.73, END: 22 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b.t; if (d >= 0 && d < 0.7) p = Math.max(p, (b.s ?? 1) * Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.AMBER ? pulseFrom(BEATS, t, 0.1) : 0);
const hitPulse = (t, tau = 0.12) => { let p = 0; HITS.slice(0, 3).forEach((h) => { if (t >= h) p = Math.max(p, Math.exp(-(t - h) / tau)); }); return p; };
const MPU = 1.8 / RIG_H;
const LEG = (SEG.thigh + SEG.shin) * MPU;
const SHH = SEG.torso * 0.9 * MPU;       // cadera -> hombro
const LA = 0.6;                          // hombro -> mano (brazo casi estirado)
const mix = mixP;
const deg = (r) => r * 180 / Math.PI;
const P9 = {
  hang: { lean: 0, head: -10, ua_l: 175, fa_l: 0, ua_r: 175, fa_r: 0, th_l: 6, sh_l: -16, th_r: -5, sh_r: -8 },
  stand: { lean: 1, head: -4, ua_l: 12, fa_l: 14, ua_r: -10, fa_r: 16, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  tall: { lean: -3, head: -8, ua_l: 16, fa_l: 8, ua_r: -14, fa_r: 8, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  crouch: { lean: 30, head: -6, ua_l: 60, fa_l: 30, ua_r: 40, fa_r: 40, th_l: 70, sh_l: -110, th_r: 60, sh_r: -105 },
  tuck: { lean: 10, head: -10, ua_l: 120, fa_l: -10, ua_r: 135, fa_r: -20, th_l: 75, sh_l: -100, th_r: 65, sh_r: -95 },
  reachLand: { lean: 4, head: -10, ua_l: 110, fa_l: -10, ua_r: 125, fa_r: -10, th_l: 25, sh_l: -30, th_r: 10, sh_r: -20 },
  lookBack: { lean: 4, head: 22, ua_l: 10, fa_l: 10, ua_r: -8, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
};
function walk(base, ph, amp, knee = 1.3) {
  const p = { ...base }, s = Math.sin(ph), c = Math.cos(ph);
  p.th_l = base.th_l + amp * s; p.th_r = base.th_r - amp * s;
  p.sh_l = base.sh_l - amp * knee * Math.max(0, c); p.sh_r = base.sh_r - amp * knee * Math.max(0, -c);
  p.ua_l = base.ua_l - amp * 0.9 * s; p.ua_r = base.ua_r + amp * 0.9 * s;
  return p;
}

// ------------------------------------------------------------------ manos sobre los peldaños
let HT = null;
function buildTracks() {
  const L = [], R = [], C = CROSS;
  L.push({ t0: -9, t1: EV.moves[0][0], kind: 'hold', x0: 0.4 });
  L.push({ t0: EV.moves[0][0], t1: EV.moves[0][1], kind: 'move', x0: 0.4, x1: 1.2 });
  L.push({ t0: EV.moves[0][1], t1: EV.moves[2][0], kind: 'hold', x0: 1.2 });
  L.push({ t0: EV.moves[2][0], t1: EV.moves[2][1], kind: 'move', x0: 1.2, x1: 2.0 });
  L.push({ t0: EV.moves[2][1], t1: EV.slip, kind: 'hold', x0: 2.0 });
  L.push({ t0: EV.slip, t1: C[0], kind: 'free' });
  R.push({ t0: -9, t1: EV.moves[1][0], kind: 'hold', x0: 0.8 });
  R.push({ t0: EV.moves[1][0], t1: EV.moves[1][1], kind: 'move', x0: 0.8, x1: 1.6 });
  R.push({ t0: EV.moves[1][1], t1: C[0], kind: 'hold', x0: 1.6 });
  let hold = 1.6;
  for (let j = 0; j < C.length - 1; j++) {
    const mover = j % 2 ? R : L, other = j % 2 ? L : R;
    mover.push({ t0: C[j], t1: C[j + 1], kind: 'move', x0: j === 0 ? null : hold - 0.8, x1: hold + 0.8, fromFree: j === 0 });
    other.push({ t0: C[j], t1: C[j + 1], kind: 'hold', x0: hold });
    hold += 0.8;
  }
  const last = C.length - 2, lm = last % 2 ? R : L, lo = last % 2 ? L : R;
  lm.push({ t0: C[C.length - 1], t1: T.RELEASE, kind: 'hold', x0: hold });
  lo.push({ t0: C[C.length - 1], t1: T.RELEASE, kind: 'hold', x0: hold - 0.8 });
  L.push({ t0: T.RELEASE, t1: 99, kind: 'free' }); R.push({ t0: T.RELEASE, t1: 99, kind: 'free' });
  HT = { l: L, r: R, lastX: hold };
}
function handAt(side, t) {
  const seg = HT[side].find((s) => t >= s.t0 && t < s.t1);
  if (!seg || seg.kind === 'free') return null;
  if (seg.kind === 'hold') return { x: seg.x0, y: Y_R, held: true };
  const u = easeInOut(prog(t, seg.t0, seg.t1));
  const fast = seg.t0 >= T.AMBER - 0.01;
  if (seg.fromFree) { const a = V3(1.6, Y_R - 0.95, 0), b = V3(seg.x1, Y_R, 0), m = a.clone().lerp(b, u); m.y += 0.25 * Math.sin(Math.PI * u); return { x: m.x, y: m.y, held: false }; }
  return { x: lerp(seg.x0, seg.x1, u), y: Y_R - (fast ? 0.1 : 0.16) * Math.sin(Math.PI * u), held: false };
}
// el hombro cuelga de las manos que agarran (péndulo)
function shoulderAt(t) {
  const hl = handAt('l', t), hr = handAt('r', t);
  if (t >= EV.slip && t < CROSS[0]) {                          // cuelga de un solo brazo
    const u = t - EV.slip;
    let dx = 0.2 * Math.cos(2 * Math.PI * u / 1.55) * Math.exp(-u / 1.3);
    dx += 0.012 * Math.sin(t * 31) + 0.008 * Math.sin(t * 47);   // tiembla
    HITS.slice(0, 3).forEach((h, i) => { if (t > h) dx += (i === 1 ? -0.07 : 0.07) * Math.sin((t - h) * 8) * Math.exp(-(t - h) / 0.35); });
    const back = smooth(prog(t, HITS[2] + 0.15, CROSS[0])) * (1 - smooth(prog(t, CROSS[0] - 0.08, CROSS[0])));
    dx -= 0.16 * back;                                           // toma impulso hacia atrás
    const sag = 0.09 * Math.exp(-u / 0.25) * Math.abs(Math.sin(u * 14));
    return V3(hr.x + dx, Y_R - Math.sqrt(LA * LA - dx * dx) - sag, 0);
  }
  const hs = [hl, hr].filter(Boolean);
  const sx = hs.reduce((a, h) => a + h.x, 0) / hs.length;
  let sy = 99;
  for (const h of hs) if (h.held) sy = Math.min(sy, h.y - Math.sqrt(Math.max(0.01, LA * LA - (sx - h.x) ** 2)));
  if (t < EV.slip) sy -= 0.03 + 0.02 * Math.sin(t * 2.3) + 0.006 * Math.sin(t * 37);   // el peso lo jala hacia abajo
  return V3(sx, sy, 0);
}
function rawLean(t) {
  const s = shoulderAt(t), sup = supportX(t);
  if (sup === null) return 0;
  const dx = s.x - sup; return -deg(Math.atan2(dx, Math.sqrt(Math.max(0.01, LA * LA - dx * dx)))) * 0.85;
}
// el cuerpo sigue la línea mano -> hombro, con inercia (sin saltos al cambiar de mano)
function leanAt(t) { let a = 0; const n = 6; for (let i = 0; i < n; i++) a += rawLean(Math.min(T.RELEASE - 1e-3, Math.max(0, t - 0.22 * i / (n - 1)))); return a / n; }
function supportX(t) { const h = [handAt('l', t), handAt('r', t)].filter((x) => x && x.held); return h.length ? h.reduce((a, b) => a + b.x, 0) / h.length : null; }

// ------------------------------------------------------------------ el héroe
function heroAt(t) {
  const r = { hip: null, anchor: null, hipMode: true, facing: 1, pose: { ...P9.hang }, ik: [], g: 0.25, dark: 1, alpha: 1 };
  if (t < T.RELEASE) {
    const s = shoulderAt(t);
    const lean = leanAt(t);
    const p = r.pose;
    p.lean = lean;
    if (t < EV.slip) {                                           // avanza con enorme dificultad
      p.head = -12 + 4 * Math.sin(t * 1.7);
      p.th_l = 4 - lean * 0.4 + 3 * Math.sin(t * 2.1); p.th_r = -4 - lean * 0.4 + 3 * Math.sin(t * 2.1 + 1);
      p.sh_l = -18; p.sh_r = -10;
    } else if (t < CROSS[0]) {                                   // un solo brazo
      p.ua_l = lerp(170, 18, smooth(prog(t, EV.slip, EV.slip + 0.5))) + 6 * Math.sin(t * 29);
      p.fa_l = 20;
      p.head = lerp(-18, 40, smooth(prog(t, EV.close - 0.2, EV.close + 0.4)));
      p.th_l = 6 - lean * 0.5; p.th_r = -6 - lean * 0.5; p.sh_l = -14; p.sh_r = -8;
      // sube la rodilla y agarra el eslabón; patada en cada golpe
      const kneeL = (a, b, h) => smooth(prog(t, a, b)) * (1 - smooth(prog(t, h, h + 0.08)));
      const kL = Math.max(kneeL(EV.knee, EV.chain_grab, HITS[0]), kneeL(HITS[1] + 0.2, HITS[2] - 0.08, HITS[2]));
      const kR = kneeL(HITS[0] + 0.2, HITS[1] - 0.08, HITS[1]);
      p.th_l = lerp(p.th_l, 92, kL); p.sh_l = lerp(p.sh_l, -118, kL);
      p.th_r = lerp(p.th_r, 88, kR); p.sh_r = lerp(p.sh_r, -112, kR);
      for (const [h, side] of [[HITS[0], 'l'], [HITS[1], 'r'], [HITS[2], 'l']]) {
        const kk = t >= h ? Math.exp(-(t - h) / 0.16) * Math.sin(Math.min(Math.PI, (t - h) * 14)) : 0;
        p['th_' + side] -= 22 * kk;
      }
      if (t > HITS[2] + 0.1) { const tuck = smooth(prog(t, HITS[2] + 0.15, CROSS[0])); p.th_l = lerp(p.th_l, 40, tuck); p.th_r = lerp(p.th_r, 30, tuck); p.sh_l = lerp(p.sh_l, -60, tuck); p.sh_r = lerp(p.sh_r, -50, tuck); p.head = lerp(p.head, -10, tuck); }
      r.grab = Math.max(kneeL(EV.chain_grab - 0.35, EV.chain_grab, HITS[0] + 0.02), kneeL(HITS[0] + 0.3, HITS[1] - 0.05, HITS[1] + 0.02), kneeL(HITS[1] + 0.3, HITS[2] - 0.05, HITS[2] + 0.02));
      r.grabChain = t < HITS[0] + 0.05 ? 0 : t < HITS[1] + 0.05 ? 1 : 2;
    } else {                                                     // libre: cruza en el beat
      const j = CROSS.findIndex((c, i) => t >= c && t < (CROSS[i + 1] ?? 99));
      const u = j >= 0 ? prog(t, CROSS[j], CROSS[j + 1] ?? T.RELEASE) : 1;
      const sw = Math.sin(Math.PI * 2 * u - Math.PI / 2);
      p.head = -14;
      p.th_l = 10 - lean * 1.2 + 16 * sw; p.th_r = -2 - lean * 1.2 + 12 * sw; p.sh_l = -30 - 15 * Math.max(0, sw); p.sh_r = -18;
    }
    const f = 1, sh = SHH;
    r.hip = s.clone().sub(V3(f * Math.sin(p.lean * Math.PI / 180) * sh, Math.cos(p.lean * Math.PI / 180) * sh, 0));
    const hl = handAt('l', t), hr = handAt('r', t);
    if (hl) r.ik.push({ side: 'l', target: V3(hl.x, hl.y, 0), amt: 1 });
    if (hr) r.ik.push({ side: 'r', target: V3(hr.x, hr.y, 0), amt: 1 });
    r.g = t < EV.ignite[0] ? 0.3 : t < HITS[0] ? lerp(0.3, 1.6, smooth(prog(t, EV.ignite[0], EV.ignite[1]))) : 1.8;
    r.g += 0.9 * hitPulse(t, 0.2) + (t >= T.AMBER ? 0.4 + 0.5 * beatPulse(t) : 0);
    return r;
  }
  if (t < T.LAND) {                                              // último salto
    const u = prog(t, T.RELEASE, T.LAND);
    const h0 = heroAt(T.RELEASE - 1e-3).hip, h1 = V3(PLAT_X + 0.75, PLAT_Y + LEG * 0.88, 0);
    r.hip = h0.clone().lerp(h1, easeInOut(u * 0.9 + 0.1 * u * u)); r.hip.y += 0.75 * Math.sin(Math.PI * u);
    r.pose = mix(mix(P9.hang, P9.tuck, smooth(u * 2.2)), P9.reachLand, smooth(prog(u, 0.55, 1)));
    r.g = 2.3 + 0.5 * beatPulse(t);
    return r;
  }
  // aterriza, mira atrás y camina hacia la luz
  r.hipMode = false; r.g = 2.3 + 0.5 * beatPulse(t);
  const x0 = PLAT_X + 0.75;
  r.anchor = V3(x0, PLAT_Y, 0);
  const land = smooth(prog(t, T.LAND, T.LAND + 0.12)) * (1 - smooth(prog(t, T.LAND + 0.3, T.LAND + 0.75)));
  r.pose = mix(P9.tall, P9.crouch, land);
  if (t > SH.look - 0.2 && t < T.WALK) { const lb = smooth(prog(t, SH.look - 0.2, SH.look + 0.1)) * (1 - smooth(prog(t, T.WALK - 0.35, T.WALK - 0.05))); if (lb > 0.5) r.facing = -1; r.pose = mix(r.pose, P9.lookBack, lb); }
  if (t >= T.WALK) {
    const idx = (t - T.WALK) / 0.5;
    r.anchor.x = x0 + 0.62 * idx;
    r.pose = walk(P9.tall, Math.PI * idx + Math.PI / 2, 15, 1.2);
  }
  r.alpha = 1 - 0.0 * smooth(prog(t, 21.6, 22));
  return r;
}
function heroRefX(t) { const h = heroAt(t); return (h.hip || h.anchor).x; }
function jointsWorld(h) {
  const J0 = joints(h.pose, 1), f = h.facing;
  const base = h.hipMode ? h.hip : h.anchor.clone().add(V3(0, -Math.max(J0.ft_l[1], J0.ft_r[1]) * MPU, 0));
  const out = {};
  for (const k in J0) out[k] = V3(base.x + J0[k][0] * f * MPU, base.y - J0[k][1] * MPU, 0);
  return out;
}

// ------------------------------------------------------------------ cadenas (verlet determinista desde t=0)
const SIM_DT = 1 / 240, NN = 11;
let SIM = null;
function pinOf(c, h) { const J = jointsWorld(h); return J['ft_' + c.side].clone().add(V3(0.01 * (c.side === 'l' ? 1 : -1), -0.03, 0)); }
function simTo(t) {
  if (!SIM || SIM.t > t + 1e-9) {
    const h = heroAt(0);
    SIM = { t: -2.0, ch: CHAINS.map((c) => { const a = pinOf(c, h); const p = []; for (let i = 0; i < NN; i++) p.push(V3(a.x, a.y - c.len * i / (NN - 1), 0)); return { p, q: p.map((v) => v.clone()) }; }) };
  }
  const g = -9.8 * SIM_DT * SIM_DT;
  while (SIM.t + SIM_DT <= t + 1e-9) {
    const ts = SIM.t + SIM_DT, h = heroAt(Math.max(0, ts));
    CHAINS.forEach((c, ci) => {
      const st = SIM.ch[ci], pinned = ts < c.breakT, rest = c.len / (NN - 1);
      for (let i = 0; i < NN; i++) {
        const p = st.p[i], q = st.q[i];
        if (i === 0 && pinned) { q.copy(p); p.copy(pinOf(c, h)); continue; }
        let vx = (p.x - q.x) * 0.996, vy = (p.y - q.y) * 0.996;
        const vm = Math.hypot(vx, vy), vmax = 0.035; if (vm > vmax) { vx *= vmax / vm; vy *= vmax / vm; }
        q.copy(p); p.x += vx; p.y += vy + g * (i === NN - 1 ? 1.0 : 1.0);
        if (i === 0 && ts - c.breakT < SIM_DT * 1.5) p.y += 0.004;      // el tirón al romperse
      }
      for (let it = 0; it < 10; it++) for (let i = 0; i < NN - 1; i++) {
        const a = st.p[i], b = st.p[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, diff = (d - rest) / d;
        const wa = i === 0 && pinned ? 0 : 1, wb = i + 1 === NN - 1 ? 0.18 : 1, ws = wa + wb;
        a.x += dx * diff * wa / ws; a.y += dy * diff * wa / ws; b.x -= dx * diff * wb / ws; b.y -= dy * diff * wb / ws;
      }
    });
    SIM.t = ts;
  }
  return SIM;
}

// ------------------------------------------------------------------ cámara
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
function camX(t) { let s = 0, n = 8; for (let i = 0; i < n; i++) s += heroRefX(Math.max(0, t - 0.5 * i / n)); return s / n; }
function blendShot(a, b, u) { return { pos: a.pos.clone().lerp(b.pos, u), tgt: a.tgt.clone().lerp(b.tgt, u), fov: lerp(a.fov, b.fov, u) }; }
function camAt(t) {
  const cx = camX(t);
  const A = { pos: V3(cx + 0.3, 2.2, 6.5 - 0.4 * prog(t, 0, EV.close)), tgt: V3(cx + 0.25, 1.85, 0), fov: 50 };
  const B = { pos: V3(cx + 0.55, 1.45, 4.9 - 0.3 * prog(t, EV.close, HITS[0])), tgt: V3(cx + 0.1, 1.9, 0), fov: 54 };
  const B2 = { pos: V3(cx + 0.45, 1.6, 5.4), tgt: V3(cx + 0.1, 1.85, 0), fov: 56 };
  const F = { pos: V3(cx + 0.75, 2.4, 6.3), tgt: V3(cx + 0.65, 2.2, 0), fov: 52 };
  const E = { pos: V3(cx + 0.9, 2.4, 6.9 - 0.5 * prog(t, T.LAND, T.END)), tgt: V3(cx + 0.9, 2.15, 0), fov: 50 };
  let c;
  if (t < EV.close) c = A;
  else if (t < HITS[0]) c = B;
  else if (t < T.AMBER) c = blendShot(B, B2, easeOut(prog(t, HITS[0], HITS[2] + 0.3)));
  else if (t < T.LAND) c = blendShot(B2, F, easeOut(prog(t, T.AMBER, T.AMBER + 0.7)));
  else c = blendShot(F, E, easeInOut(prog(t, T.LAND, T.LAND + 1.2)));
  c = { pos: c.pos.clone(), tgt: c.tgt.clone(), fov: c.fov };
  c.pos.x += n1(t) * 0.1; c.pos.y += n2(t) * 0.06;
  let sh = 0;
  for (const h of HITS) if (t >= h) sh = Math.max(sh, (h === HITS[2] ? 1.4 : 1.0) * Math.exp(-(t - h) / 0.14));
  if (t >= T.LAND) sh = Math.max(sh, 0.8 * Math.exp(-(t - T.LAND) / 0.12));
  if (t < EV.slip + 0.4 && t >= EV.slip) sh = Math.max(sh, 0.6 * Math.exp(-(t - EV.slip) / 0.12));
  if (sh > 0.01) { c.pos.x += Math.sin(t * 97) * 0.05 * sh; c.pos.y += Math.cos(t * 83) * 0.06 * sh; }
  const punch = 0.022 * beatPulse(t) + 0.04 * hitPulse(t, 0.15);
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}

// ------------------------------------------------------------------ partículas
let SPB = [], SPK = [];
function buildSparks() {
  const r = mulberry32(2029); SPK = [];
  for (const b of SPB) for (let i = 0; i < b.n && SPK.length < SPARK_N; i++) {
    const a = r() * Math.PI * 2, el = (r() - 0.3) * Math.PI * 0.9, sp = b.sp * (0.35 + r() * 0.9);
    SPK.push({ b, vx: Math.cos(a) * Math.cos(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp * 0.6, vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
}
function particlesAt(t, cx) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt = s ? t - s.b.t : -1;
    if (!s || !(dt >= 0 && dt < s.life)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    pa.setXYZ(i, s.b.pos.x + s.vx * dt, s.b.pos.y + s.vy * dt - 3.0 * dt * dt, s.b.pos.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * (s.b.g ?? 1.6);
    ca.setXYZ(i, v, v * 0.68, v * 0.28);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  const amber = smooth(prog(t, T.AMBER, T.AMBER + 0.35)), kp = beatPulse(t);
  const ma = motePts.geometry.attributes.position, mc = motePts.geometry.attributes.color;
  for (let i = 0; i < MOTE_N; i++) {
    const m = motes[i];
    const x = cx - 3.2 + m.x * 6.4 + Math.sin(t * 0.3 * m.sp + m.ph) * 0.1, y = -1.0 + m.y * 6.5 + ((t * 0.05 * m.sp) % 1) * 0.3, z = -2.2 + m.z * 3.8;
    ma.setXYZ(i, x, y, z);
    let beam = 0; for (const s of SPOTS) beam = Math.max(beam, Math.exp(-((x - s.x - 0.15 - (8.2 - y) * 0.03) ** 2) / (0.12 + (8.2 - y) * 0.035)));
    const tw = 0.5 + 0.5 * Math.sin(t * 2.0 * m.sp + m.ph);
    const v = (0.15 + 0.85 * beam) * (0.3 + 0.7 * m.sz) * tw * lerp(0.35, 1.1 + 0.6 * kp, amber);
    mc.setXYZ(i, v * lerp(0.62, 1, amber), v * lerp(0.7, 0.72, amber), v * lerp(0.85, 0.36, amber));
  }
  ma.needsUpdate = true; mc.needsUpdate = true;
  // estela dorada al cruzar
  const ta = trailPts.geometry.attributes.position, tc = trailPts.geometry.attributes.color;
  const on = smooth(prog(t, T.AMBER, T.AMBER + 0.3)) * (1 - smooth(prog(t, T.LAND + 0.1, T.LAND + 0.6)));
  const r = mulberry32(7);
  for (let i = 0; i < TRAIL_N; i++) {
    const age = (i / TRAIL_N) * 0.9 + r() * 0.03, ts = t - age;
    if (on <= 0.01 || ts < T.AMBER) { ta.setXYZ(i, 0, -999, 0); tc.setXYZ(i, 0, 0, 0); r(); r(); r(); continue; }
    const h = heroAt(ts), c = h.hip || h.anchor.clone().add(V3(0, 0.9, 0));
    ta.setXYZ(i, c.x + (r() - 0.5) * 0.3, c.y + 0.15 + (r() - 0.5) * 0.5 - age * 0.25, (r() - 0.5) * 0.3);
    const v = on * (1 - age / 0.95) ** 2 * (0.6 + r() * 0.8) * 1.4;
    tc.setXYZ(i, v, v * 0.68, v * 0.3);
  }
  ta.needsUpdate = true; tc.needsUpdate = true;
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
  const rg = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.28, W / 2, H * 0.5, H * 0.78);
  rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, `rgba(2,2,3,${a})`);
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
}
function drawHero(h, fr) {
  const base = h.hipMode ? h.hip : h.anchor;
  const { p, k } = scaleAt(base);
  if (p[2] > 1 || p[2] < -1) return null;
  const ik = h.ik.map((q) => ({ side: q.side, amt: q.amt ?? 1, target: S(q.target) }));
  const J = drawStick(p, k, h.pose, { seed: 1 + fr * 7, anchorHip: h.hipMode, facing: h.facing, ik, cracks: h.g, dark: h.dark, alpha: h.alpha });
  J.k = k; return J;
}
// cadena de eslabones de tinta (acero frío)
function drawChain(pts, k, alpha) {
  if (alpha <= 0.01 || pts.length < 2) return;
  const L = 0.105 / MPU * k, Wd = 0.06 / MPU * k, lw = Math.max(3, 0.02 / MPU * k);
  let acc = 0, idx = 0;
  ctx.save(); ctx.globalAlpha = alpha; ctx.lineCap = 'round';
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1e-6, ang = Math.atan2(dy, dx);
    while (acc < d) {
      const x = a[0] + dx * acc / d, y = a[1] + dy * acc / d;
      const cx = x + Math.cos(ang) * L * 0.5, cy = y + Math.sin(ang) * L * 0.5;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
      if (idx % 2 === 0) {
        ctx.beginPath(); ctx.ellipse(0, 0, L * 0.62, Wd * 0.5, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#07090c'; ctx.lineWidth = lw * 2.1; ctx.stroke();
        ctx.strokeStyle = '#8c9bb3'; ctx.lineWidth = lw; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, -Wd * 0.08, L * 0.5, Wd * 0.33, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.strokeStyle = 'rgba(220,232,255,0.55)'; ctx.lineWidth = lw * 0.4; ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(-L * 0.6, 0); ctx.lineTo(L * 0.6, 0);
        ctx.strokeStyle = '#07090c'; ctx.lineWidth = lw * 2.6; ctx.stroke();
        ctx.strokeStyle = '#6f7d94'; ctx.lineWidth = lw * 1.3; ctx.stroke();
      }
      ctx.restore();
      acc += L * 0.92; idx++;
    }
    acc -= d;
  }
  ctx.restore();
}
function drawCuff(p, k, a) {
  if (a <= 0.01) return;
  const r = 0.055 / MPU * k;
  ctx.save(); ctx.globalAlpha = a;
  ctx.beginPath(); ctx.ellipse(p[0], p[1], r, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#20252d'; ctx.fill(); ctx.strokeStyle = '#07090c'; ctx.lineWidth = Math.max(3, r * 0.35); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(p[0], p[1] - r * 0.1, r * 0.75, r * 0.32, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.strokeStyle = 'rgba(170,190,225,0.8)'; ctx.lineWidth = Math.max(1.5, r * 0.15); ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------------ render
let showSafe = false;
const COLD = col('#9db4d8'), AMB = col('#ffb35a');
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t), hp = hitPulse(t);
  const c = camAt(t);
  camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld();
  sky.position.copy(camera.position);
  const cx = camX(t);
  // ---- luz: fría hasta el 4.º golpe; luego ámbar
  const amber = smooth(prog(t, T.AMBER - 0.02, T.AMBER + 0.25));
  const lc = COLD.clone().lerp(AMB, amber);
  const flash = t >= T.AMBER ? Math.exp(-(t - T.AMBER) / 0.25) : 0;
  for (const s of SPOTS) {
    s.sp.color.copy(lc); s.sp.intensity = lerp(70, 120, amber) + 60 * flash + 40 * kp + 30 * hp;
    s.cone.material.uniforms.uCol.value.copy(lc); s.cone.material.uniforms.uOp.value = lerp(0.11, 0.2, amber) + 0.1 * flash + 0.04 * kp + 0.05 * hp;
    s.lens.material.color.copy(lc.clone().lerp(col('#ffffff'), 0.5));
  }
  hemi.color.copy(col('#7d8aa0').lerp(col('#a08060'), amber)); hemi.intensity = lerp(0.35, 0.75, amber);
  fill.position.copy(c.pos).add(V3(0, 0.5, 0)); fill.color.copy(col('#a8b4c8').lerp(col('#e0b890'), amber)); fill.intensity = lerp(3.5, 5.0, amber);
  W_.portal.material.color.copy(col('#2a2c30').lerp(col('#ffe2a8'), smooth(prog(t, T.AMBER, T.AMBER + 0.6))));
  W_.portalL.intensity = lerp(0, 18, amber) + 10 * smooth(prog(t, T.LAND, T.END));
  scene.fog = new THREE.FogExp2(col('#06080c').lerp(col('#120c08'), amber), 0.045);
  skyMat.uniforms.uTop.value.copy(col('#020305')); skyMat.uniforms.uHor.value.copy(col('#0a0e16').lerp(col('#1a110a'), amber));
  renderer.toneMappingExposure = 1.0 + 0.6 * flash + 0.25 * hp + 0.08 * kp;
  // ---- héroe, cadenas y bloques
  const hero = heroAt(tq);
  const Jw = jointsWorld(hero);
  const chest = Jw.sh.clone().lerp(Jw.hip, 0.3);
  heroL.position.copy(chest).add(V3(0, 0, 0.4)); heroL.intensity = 1.2 * hero.g;
  const sim = simTo(t);
  CHAINS.forEach((ch, i) => {
    const st = sim.ch[i], a = st.p[NN - 1], b = st.p[NN - 2];
    const dir = a.clone().sub(b).normalize();
    ch.mesh.position.set(a.x + dir.x * ch.size[1] * 0.5, a.y + dir.y * ch.size[1] * 0.5, ch.dz);
    ch.mesh.quaternion.setFromUnitVectors(V3(0, -1, 0), V3(dir.x, dir.y, 0));
    ch.mesh.visible = a.y > -14;
    ch.front.emissiveIntensity = lerp(0.75, 0.2, amber);
  });
  { const bc = CHAINS.reduce((a, ch) => a.add(ch.mesh.position), V3(0, 0, 0)).multiplyScalar(1 / 3); blockL.position.copy(bc).add(V3(0.6, 0.5, 1.6)); blockL.intensity = (1 - amber) * 9; }
  particlesAt(t, cx);
  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);

  // cadenas (detrás del héroe)
  const { k } = scaleAt(hero.hip || hero.anchor);
  CHAINS.forEach((ch, i) => {
    const st = sim.ch[i];
    const pts = st.p.map((p) => S(V3(p.x, p.y, ch.dz)));
    const pinned = t < ch.breakT;
    if (pinned) pts[0] = S(pinOf(ch, hero).setZ(ch.dz));          // el eslabón de arriba va con el tobillo dibujado (12 fps)
    const depthA = clamp((st.p[NN - 1].y + 9) / 6);
    drawChain(pts, k, depthA);
  });
  if (hero.grab > 0.01 && t < HITS[2] + 0.05) { const st = sim.ch[hero.grabChain]; hero.ik.push({ side: 'l', target: V3(st.p[2].x, st.p[2].y, 0), amt: hero.grab }); }
  const Jh = drawHero(hero, fr);
  if (Jh) {
    // grilletes en los tobillos (desaparecen al romperse)
    CHAINS.forEach((ch) => { if (t < ch.breakT) drawCuff(S(pinOf(ch, hero)), Jh.k, 1); });
    const cs = S(chest);
    halo(cs[0], cs[1], 90 * Jh.k, '255,175,70', Math.min(0.55, 0.06 + 0.14 * hero.g));
    if (t >= T.LAND) { const ps = S(V3(LIGHT_X, PLAT_Y + 1.45, -2.8)); halo(ps[0], ps[1], 520, '255,200,120', 0.35 + 0.25 * smooth(prog(t, T.WALK, T.END))); }
  }
  // chispazo dorado en cada rotura
  HITS.slice(0, 3).forEach((h, i) => {
    if (t >= h && t < h + 0.6) { const p = S(CHAINS[i].brkPos); const a = Math.exp(-(t - h) / 0.12); halo(p[0], p[1], (i === 2 ? 420 : 260) * (0.6 + 0.4 * a), '255,190,90', (i === 2 ? 1 : 0.85) * a); }
  });

  // ---- grading
  ctx.globalCompositeOperation = 'multiply';
  const gc = [lerp(168, 255, amber), lerp(182, 236, amber), lerp(214, 204, amber)].map(Math.round);
  ctx.fillStyle = `rgb(${gc.join(',')})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const gold = 0.55 * hitPulse(t, 0.1) + 0.6 * flash;
  if (gold > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,190,100,${Math.min(0.8, gold)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (t >= EV.close - 0.06 && t < EV.close + 0.06) { ctx.fillStyle = `rgba(0,0,0,${1 - Math.abs(t - EV.close) / 0.06})`; ctx.fillRect(0, 0, W, H); }
  vignette(lerp(0.75, 0.5, amber));

  // ---- textos
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, `rgba(4,3,3,${0.45 * a})`); g.addColorStop(0.75, `rgba(4,3,3,${0.45 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.5)), 1 - smooth(prog(t, 4.75, 5.0)));
  band(230, 340, aIntro);
  caption('NO TE FALTA FUERZA.', 300, aIntro, '#e6eefb', 56);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  band(250, 430, smooth(prog(t, SH.txt1 - 0.1, SH.txt1 + 0.1)));
  caption('TE SOBRA PESO', 320, smooth(prog(t, SH.txt1, SH.txt1 + 0.12)), '#f4e7cf', 60, pop(SH.txt1));
  caption('QUE YA NO ES TUYO.', 398, smooth(prog(t, SH.txt2, SH.txt2 + 0.12)), '#ffcf73', 60, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration;
  HITS = SH.hits; T.AMBER = HITS[3]; CROSS = SH.cross; T.LAND = SH.land; T.RELEASE = T.LAND - 0.5; T.WALK = SH.walk;
  BEATS = TL.beats.map((b) => ({ t: b.t, s: 1 }));
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  makeBlocks();
  CHAINS.forEach((c, i) => { c.breakT = HITS[i]; });
  buildTracks();
  SIM = null;
  CHAINS.forEach((c, i) => { const h = heroAt(HITS[i]); c.brkPos = pinOf(c, h).setZ(c.dz); });
  SPB = CHAINS.map((c, i) => ({ t: HITS[i], pos: c.brkPos.clone(), n: i === 2 ? 600 : 300, sp: i === 2 ? 2.4 : 1.6, up: 0.5, life: 1.2, g: 2.4 }));
  SPB.push({ t: T.LAND, pos: V3(PLAT_X + 0.75, PLAT_Y + 0.05, 0), n: 200, sp: 1.2, up: 0.3, life: 0.8, g: 1.8 });
  buildSparks();
  return { SH, beats: BEATS.length };
};
window.__ready = true;
