// PILOTO 08 (ES) - "LA LÁMPARA EN LA OSCURIDAD"
// En una mesa fría se ríen de su boceto. En su cuarto a oscuras enciende la lámpara (clic en el silencio) y,
// en un time-lapse ámbar, el boceto se vuelve una obra dorada. Vuelve a la mesa y pasa de largo hacia la luz.
// Three.js (escenas 3D con luz volumétrica, 30 fps) + stickmen 2D de tinta (Canvas 2D, 12 fps).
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
    void main(){ float y = clamp(vP.y / uH + 0.5, 0.0, 1.0); float a = uOp * pow(1.0 - y, 1.2) * (0.35 + 0.65 * y * 1.5);
      gl_FragColor = vec4(uCol * a, a); }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
});
const std = (c, r = 0.9, extra = {}) => new THREE.MeshStandardMaterial({ color: col(c), roughness: r, ...extra });
function box(w, h, d, m, x, y, z, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); (parent || scene).add(b); return b; }
function woodCanvas(seed, base) {
  const r = mulberry32(seed), c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { const y = r() * 512, v = r() * 30 - 15; g.strokeStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.5)`; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 4); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// boceto sencillo (una casa/estructura geométrica a lápiz)
function sketchCanvas(seed, kind = 0) {
  const r = mulberry32(seed), c = document.createElement('canvas'); c.width = 256; c.height = 180; const g = c.getContext('2d');
  g.fillStyle = '#e9e2d2'; g.fillRect(0, 0, 256, 180);
  g.strokeStyle = 'rgba(40,36,30,0.85)'; g.lineWidth = 2.2; g.lineCap = 'round';
  const L = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + (r() - 0.5) * 2, y + (r() - 0.5) * 2) : g.moveTo(x, y))); g.stroke(); };
  if (kind === 0) { L([[70, 140], [70, 80], [128, 40], [186, 80], [186, 140], [70, 140]]); L([[70, 80], [186, 80]]); L([[110, 140], [110, 105], [140, 105], [140, 140]]); }
  else if (kind === 1) { L([[60, 130], [128, 30], [196, 130], [60, 130]]); L([[128, 30], [128, 130]]); L([[94, 80], [162, 80]]); }
  else { for (let k = 0; k < 4; k++) L([[40 + r() * 170, 30 + r() * 120], [40 + r() * 170, 30 + r() * 120], [40 + r() * 170, 30 + r() * 120]]); }
  g.strokeStyle = 'rgba(40,36,30,0.35)'; g.lineWidth = 1; for (let k = 0; k < 6; k++) L([[20, 20 + k * 25], [60 + r() * 30, 20 + k * 25]]);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ================================================================== ESCENA A: la mesa fría (x = 0)
const A = {};
{
  const g = new THREE.Group(); scene.add(g); A.g = g;
  const floorT = woodCanvas(3, [52, 54, 60]); floorT.repeat.set(4, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.85 }));
  floor.rotation.x = -Math.PI / 2; g.add(floor);
  const wallM = std('#2c3038', 0.95);
  box(14, 5, 0.2, wallM, 0, 2.5, -3.1, g);
  box(0.2, 5, 10, wallM, -3.4, 2.5, 1.5, g);
  // puerta en la pared del fondo (se abre a una luz dorada)
  const doorX = 1.15;
  box(0.08, 2.25, 0.16, std('#1a1c21'), doorX - 0.52, 1.12, -2.98, g); box(0.08, 2.25, 0.16, std('#1a1c21'), doorX + 0.52, 1.12, -2.98, g);
  box(1.12, 0.1, 0.16, std('#1a1c21'), doorX, 2.27, -2.98, g);
  A.doorLight = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 2.2), new THREE.MeshBasicMaterial({ color: col('#ffb45a'), toneMapped: false }));
  A.doorLight.position.set(doorX, 1.1, -3.0); g.add(A.doorLight);
  A.leafPivot = new THREE.Group(); A.leafPivot.position.set(doorX - 0.48, 0, -2.96); g.add(A.leafPivot);
  const leaf = box(0.96, 2.18, 0.05, std('#24262b', 0.8), 0.48, 1.09, 0, A.leafPivot);
  box(0.06, 0.06, 0.06, std('#8a8a8a', 0.3, { metalness: 0.8 }), 0.85, 1.05, 0.05, A.leafPivot);
  A.doorX = doorX;
  A.doorSpot = new THREE.SpotLight(col('#ffb060'), 0, 9, 0.75, 0.6, 1.2); A.doorSpot.position.set(doorX, 1.6, -3.3); A.doorSpot.target.position.set(doorX - 0.6, 0, 0.5); g.add(A.doorSpot); g.add(A.doorSpot.target);
  A.doorBeam = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4.2, 40, 1, true), coneMat('#ffb060', 4.2));
  A.doorBeam.position.set(doorX - 0.25, 1.0, -1.2); A.doorBeam.rotation.set(-1.25, 0, 0.12); g.add(A.doorBeam);
  // mesa y sillas
  const tableT = woodCanvas(5, [40, 34, 30]);
  const tm = new THREE.MeshStandardMaterial({ map: tableT, roughness: 0.55 });
  box(2.0, 0.06, 1.1, tm, 0, 0.74, 0, g);
  for (const [x, z] of [[-0.9, -0.48], [0.9, -0.48], [-0.9, 0.48], [0.9, 0.48]]) box(0.06, 0.72, 0.06, tm, x, 0.36, z, g);
  const chairM = std('#1d1f24', 0.8);
  A.seats = [[1.35, 0], [-0.5, -0.85], [0.5, -0.85]];
  for (const [x, z] of A.seats) { box(0.46, 0.05, 0.46, chairM, x, 0.46, z, g); for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) box(0.04, 0.46, 0.04, chairM, x + dx, 0.23, z + dz, g); }
  box(0.05, 0.55, 0.46, chairM, 1.58, 0.75, 0, g);
  box(0.46, 0.55, 0.05, chairM, -0.5, 0.75, -1.08, g); box(0.46, 0.55, 0.05, chairM, 0.5, 0.75, -1.08, g);
  // lámpara colgante fría sobre la mesa
  box(0.012, 1.3, 0.012, std('#111'), 0, 3.55, 0, g);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 32, 1, true), std('#20242b', 0.6, { side: THREE.DoubleSide })); shade.position.set(0, 2.85, 0); g.add(shade);
  A.bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: col('#cfe0ff'), toneMapped: false })); A.bulb.position.set(0, 2.76, 0); g.add(A.bulb);
  A.spot = new THREE.SpotLight(col('#9fb6d8'), 26, 0, 0.72, 0.6, 1.0); A.spot.position.set(0, 2.78, 0); A.spot.target.position.set(0, 0, 0); g.add(A.spot); g.add(A.spot.target);
  A.cone = new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.75, 48, 1, true), coneMat('#9fb6d8', 2.75)); A.cone.position.set(0, 1.4, 0); g.add(A.cone);
  A.hemi = new THREE.HemisphereLight(col('#5a6a82'), col('#08090b'), 0.45); g.add(A.hemi);
  A.warm = new THREE.PointLight(col('#ffb25e'), 0, 4.5, 1.6); g.add(A.warm);         // el brillo del héroe al pasar
  // hoja sobre la mesa
  A.sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.21), new THREE.MeshStandardMaterial({ map: sketchCanvas(1, 0), roughness: 0.9 }));
  A.sheet.rotation.x = -Math.PI / 2; A.sheet.position.set(-0.32, 0.775, 0.22); A.sheet.visible = false; g.add(A.sheet);
}

// ================================================================== ESCENA B: el cuarto oscuro (x = 100)
const BX = 100, B = {};
{
  const g = new THREE.Group(); g.position.set(BX, 0, 0); scene.add(g); B.g = g;
  const floorT = woodCanvas(9, [46, 38, 32]); floorT.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.8 }));
  floor.rotation.x = -Math.PI / 2; g.add(floor);
  const wallT = rockCanvas(41, [58, 56, 56], false, 512); wallT.repeat.set(3, 2);
  const wallM = new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.95 });
  box(10, 4, 0.2, wallM, 0, 2, -1.7, g);
  box(0.2, 4, 8, wallM, -2.6, 2, 2, g);
  // ventana (textura animada: luna, lluvia, amanecer)
  B.winCanvas = document.createElement('canvas'); B.winCanvas.width = 256; B.winCanvas.height = 240;
  B.winTex = new THREE.CanvasTexture(B.winCanvas); B.winTex.colorSpace = THREE.SRGBColorSpace;
  B.win = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.08), new THREE.MeshBasicMaterial({ map: B.winTex, toneMapped: false }));
  B.win.position.set(0.45, 1.75, -1.59); g.add(B.win);
  const fm = std('#16130f', 0.7);
  box(1.27, 0.06, 0.08, fm, 0.45, 2.3, -1.56, g); box(1.27, 0.06, 0.08, fm, 0.45, 1.2, -1.56, g);
  box(0.06, 1.16, 0.08, fm, -0.16, 1.75, -1.56, g); box(0.06, 1.16, 0.08, fm, 1.06, 1.75, -1.56, g);
  box(0.035, 1.1, 0.06, fm, 0.45, 1.75, -1.55, g); box(1.15, 0.035, 0.06, fm, 0.45, 1.75, -1.55, g);
  box(1.4, 0.05, 0.16, fm, 0.45, 1.17, -1.52, g);
  B.winLight = new THREE.DirectionalLight(col('#6d86b8'), 0.5); B.winLight.position.set(BX + 1.2, 3.2, -4); B.winLight.target.position.set(BX - 0.2, 0.6, 0.3); scene.add(B.winLight); scene.add(B.winLight.target);
  // reloj minimalista en la pared
  const clock = new THREE.Group(); clock.position.set(-0.95, 2.1, -1.585); g.add(clock);
  clock.add(new THREE.Mesh(new THREE.CircleGeometry(0.21, 48), std('#d8d2c6', 0.6)));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.016, 10, 48), std('#121212', 0.4)); clock.add(rim);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const tk = box(0.012, i % 3 ? 0.025 : 0.045, 0.005, std('#151515'), Math.sin(a) * 0.17, Math.cos(a) * 0.17, 0.006, clock); tk.rotation.z = -a; }
  const hand = (len, w) => { const p = new THREE.Group(); p.position.z = 0.012; const h = box(w, len, 0.006, std('#0e0e0e', 0.4), 0, len / 2 - 0.02, 0, p); clock.add(p); return p; };
  B.hHour = hand(0.11, 0.016); B.hMin = hand(0.17, 0.01);
  box(0.02, 0.02, 0.02, std('#a33'), 0, 0, 0.02, clock);
  // escritorio, silla, lámpara
  const dT = woodCanvas(13, [58, 44, 32]);
  const dm = new THREE.MeshStandardMaterial({ map: dT, roughness: 0.5 });
  B.desk = { x: 0.2, y: 0.76, z: -0.85 };
  box(1.35, 0.05, 0.7, dm, 0.2, 0.74, -0.85, g);
  for (const [x, z] of [[-0.42, -1.15], [0.82, -1.15], [-0.42, -0.55], [0.82, -0.55]]) box(0.05, 0.72, 0.05, dm, x, 0.36, z, g);
  const cm = std('#1a1714', 0.8);
  box(0.44, 0.05, 0.44, cm, -0.55, 0.46, -0.7, g); box(0.05, 0.6, 0.44, cm, -0.78, 0.78, -0.7, g);
  for (const [dx, dz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) box(0.04, 0.46, 0.04, cm, -0.55 + dx, 0.23, -0.7 + dz, g);
  const lm = std('#1b1a18', 0.35, { metalness: 0.6 });
  const LBASE = V3(0.68, 0.77, -1.02);
  B.lampBase = LBASE;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.035, 24), lm); base.position.copy(LBASE).add(V3(0, 0.0175, 0)); g.add(base);
  const arm1 = box(0.025, 0.42, 0.025, lm, 0, 0, 0, g); arm1.position.copy(LBASE).add(V3(-0.04, 0.22, 0.03)); arm1.rotation.z = 0.25;
  const arm2 = box(0.022, 0.36, 0.022, lm, 0, 0, 0, g); arm2.position.copy(LBASE).add(V3(-0.2, 0.47, 0.08)); arm2.rotation.z = 1.25;
  B.shadePos = LBASE.clone().add(V3(-0.36, 0.42, 0.14));
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.17, 32, 1, true), std('#20201e', 0.5, { side: THREE.DoubleSide, metalness: 0.4 }));
  shade.position.copy(B.shadePos); shade.rotation.z = 0.55; g.add(shade);
  B.bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshBasicMaterial({ color: col('#2a2520'), toneMapped: false }));
  B.bulb.position.copy(B.shadePos).add(V3(0.02, -0.06, 0)); g.add(B.bulb);
  // interruptor de cable sobre la mesa, al alcance de la mano
  B.swPos = V3(0.05, 0.79, -0.62);
  B.sw = box(0.07, 0.03, 0.04, std('#4a443c', 0.45), 0, 0, 0, g); B.sw.position.copy(B.swPos).add(V3(0, -0.005, 0));
  { const c0 = B.swPos.clone(), c1 = LBASE.clone().add(V3(-0.05, 0.0, 0.06)); const d = c1.clone().sub(c0), L = d.length();
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, L, 6), std('#151412', 0.8)); cord.position.copy(c0).add(c1).multiplyScalar(0.5);
    cord.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); g.add(cord); }
  B.spot = new THREE.SpotLight(col('#ffb060'), 0, 0, 0.95, 0.55, 1.4); B.spot.position.copy(B.shadePos); B.spot.target.position.set(0.1, 0.76, -0.8); g.add(B.spot); g.add(B.spot.target);
  B.point = new THREE.PointLight(col('#ffaa55'), 0, 7, 1.5); B.point.position.copy(B.shadePos).add(V3(0, -0.1, 0.1)); g.add(B.point);
  B.cone = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.62, 40, 1, true), coneMat('#ffb060', 0.62));
  B.cone.position.copy(B.shadePos).add(V3(0.1, -0.33, 0)); B.cone.rotation.z = 0.25; g.add(B.cone); B.cone.material.uniforms.uOp.value = 0;
  B.hemi = new THREE.HemisphereLight(col('#4b5a78'), col('#060606'), 0.12); g.add(B.hemi);
  B.fill = new THREE.PointLight(col('#8090b0'), 0, 12, 1.4); scene.add(B.fill);
  // del boceto a la obra: hojas, piezas, prototipos y la escultura dorada
  const r = mulberry32(88);
  B.sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.21), new THREE.MeshStandardMaterial({ map: sketchCanvas(1, 0), roughness: 0.9 }));
  B.sheet.rotation.set(-Math.PI / 2, 0, 0.15); B.sheet.position.set(0.05, 0.768, -0.72); g.add(B.sheet);
  B.papers = [];
  for (let i = 0; i < 9; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.2), new THREE.MeshStandardMaterial({ map: sketchCanvas(10 + i, i % 3), roughness: 0.9 }));
    if (i < 5) { p.rotation.set(-Math.PI / 2, 0, (r() - 0.5) * 0.9); p.position.set(-0.3 + r() * 0.8, 0.769 + i * 0.002, -1.05 + r() * 0.4); }
    else { p.position.set(-1.55 + (i - 5) % 2 * 0.36, 1.55 + Math.floor((i - 5) / 2) * 0.32, -1.59); p.rotation.z = (r() - 0.5) * 0.2; }   // clavados en la pared
    p.visible = false; g.add(p); B.papers.push(p);
  }
  const gold = new THREE.MeshStandardMaterial({ color: col('#c99a4a'), roughness: 0.3, metalness: 0.85, emissive: col('#ffae4a'), emissiveIntensity: 0.25 });
  const dark = std('#2a2622', 0.6);
  B.pieces = [];
  const geos = [new THREE.BoxGeometry(0.07, 0.07, 0.07), new THREE.TetrahedronGeometry(0.06), new THREE.OctahedronGeometry(0.05), new THREE.CylinderGeometry(0.03, 0.03, 0.09, 6)];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(geos[i % 4], i % 3 ? dark : gold);
    m.position.set(-0.25 + r() * 0.75, 0.8, -1.08 + r() * 0.4); m.rotation.set(r() * 3, r() * 3, r() * 3); m.visible = false; g.add(m); B.pieces.push(m);
  }
  B.protos = [];
  for (let i = 0; i < 3; i++) {
    const pg = new THREE.Group(); pg.position.set(-0.2 + i * 0.3, 0.77, -1.12 + (i % 2) * 0.12);
    const geo = [new THREE.IcosahedronGeometry(0.07, 0), new THREE.TorusGeometry(0.06, 0.012, 8, 24), new THREE.OctahedronGeometry(0.075)][i];
    const w = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: col('#ffcf80'), toneMapped: false }));
    w.position.y = 0.11; pg.add(w);
    box(0.012, 0.08, 0.012, dark, 0, 0.04, 0, pg);
    pg.visible = false; g.add(pg); B.protos.push(pg);
  }
  // la obra: escultura geométrica dorada
  B.sculpt = new THREE.Group(); B.sculpt.position.set(0.22, 0.77, -0.86); g.add(B.sculpt);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 6), dark); ped.position.y = 0.025; B.sculpt.add(ped);
  B.core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshStandardMaterial({ color: col('#d6a04c'), roughness: 0.25, metalness: 0.9, emissive: col('#ffb24d'), emissiveIntensity: 0.5, flatShading: true }));
  B.core.position.y = 0.24; B.sculpt.add(B.core);
  B.shell = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(0.21, 0)), new THREE.LineBasicMaterial({ color: col('#ffd890'), toneMapped: false, transparent: true }));
  B.shell.position.y = 0.24; B.sculpt.add(B.shell);
  B.ring = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.008, 8, 64), new THREE.MeshBasicMaterial({ color: col('#ffcf7a'), toneMapped: false }));
  B.ring.position.y = 0.24; B.ring.rotation.x = 1.2; B.sculpt.add(B.ring);
  B.sculpt.visible = false;
}

// ------------------------------------------------------------------ partículas (polvo en el haz de la lámpara, chispas)
function points(n, size, map) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  p.frustumCulled = false; scene.add(p); return p;
}
const SPARK_N = 900, MOTE_N = 700;
const sparkPts = points(SPARK_N, 0.018, DOT), motePts = points(MOTE_N, 0.012, DOT);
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
let EV = null, SH = null, BEATS = [], LAPSE = [];
const T = { DROP: 6.32, BACK: 16.0, END: 22 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b.t; if (d >= 0 && d < 0.7) p = Math.max(p, (b.s ?? 1) * Math.exp(-d / tau)); } return p; }
const kickPulse = (t) => (t >= T.DROP ? pulseFrom(BEATS, t, 0.1) : 0);
const MPU = 1.8 / RIG_H;
const LEG = (SEG.thigh + SEG.shin) * MPU;
const mix = mixP;
function stepIdx(t, steps) {
  const d0 = steps.length > 1 ? steps[1] - steps[0] : 0.5;
  const s = [steps[0] - d0, ...steps];
  if (t <= s[0]) return 0;
  for (let i = 0; i < s.length - 1; i++) if (t < s[i + 1]) return i + (t - s[i]) / (s[i + 1] - s[i]);
  return s.length - 1;
}
function walk(base, ph, amp, knee = 1.3) {
  const p = { ...base }, s = Math.sin(ph), c = Math.cos(ph);
  p.th_l = base.th_l + amp * s; p.th_r = base.th_r - amp * s;
  p.sh_l = base.sh_l - amp * knee * Math.max(0, c); p.sh_r = base.sh_r - amp * knee * Math.max(0, -c);
  p.ua_l = base.ua_l - amp * 0.9 * s; p.ua_r = base.ua_r + amp * 0.9 * s;
  return p;
}
function keys(t, ks) {
  if (t <= ks[0][0]) return ks[0][1].clone();
  for (let i = 0; i < ks.length - 1; i++) if (t < ks[i + 1][0]) { const u = prog(t, ks[i][0], ks[i + 1][0]); return ks[i][1].clone().lerp(ks[i + 1][1], u); }
  return ks[ks.length - 1][1].clone();
}
const nKick = (t) => { let n = 0; for (const k of LAPSE) if (t >= k) n++; return n; };
const P8 = {
  stand: { lean: 2, head: -4, ua_l: 10, fa_l: 14, ua_r: -8, fa_r: 16, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  hopeful: { lean: -2, head: -10, ua_l: 30, fa_l: 70, ua_r: 26, fa_r: 74, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  hurt: { lean: 10, head: 34, ua_l: 14, fa_l: 40, ua_r: 20, fa_r: 50, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
  sad: { lean: 12, head: 38, ua_l: 6, fa_l: 10, ua_r: 30, fa_r: 70, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  tall: { lean: -3, head: -8, ua_l: 14, fa_l: 8, ua_r: -12, fa_r: 8, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  // sentados (anclados en la cadera)
  phone: { lean: 18, head: 40, ua_l: 34, fa_l: 96, ua_r: 40, fa_r: 88, th_l: 86, sh_l: -86, th_r: 82, sh_r: -84 },
  look: { lean: 8, head: 16, ua_l: 30, fa_l: 80, ua_r: 36, fa_r: 76, th_l: 86, sh_l: -86, th_r: 82, sh_r: -84 },
  laugh: { lean: -16, head: -32, ua_l: 22, fa_l: 110, ua_r: 84, fa_r: 14, th_l: 88, sh_l: -84, th_r: 80, sh_r: -82 },
  lowered: { lean: 0, head: -6, ua_l: 14, fa_l: 60, ua_r: 18, fa_r: 56, th_l: 86, sh_l: -86, th_r: 82, sh_r: -84 },
  sitDark: { lean: 22, head: 40, ua_l: 40, fa_l: 50, ua_r: 46, fa_r: 44, th_l: 86, sh_l: -86, th_r: 82, sh_r: -84 },
  sitReach: { lean: 26, head: 18, ua_l: 40, fa_l: 50, ua_r: 80, fa_r: 10, th_l: 86, sh_l: -86, th_r: 82, sh_r: -84 },
  sitLight: { lean: 6, head: -12, ua_l: 40, fa_l: 50, ua_r: 60, fa_r: 40, th_l: 86, sh_l: -86, th_r: 82, sh_r: -84 },
  work: { lean: 30, head: 30, ua_l: 60, fa_l: 60, ua_r: 70, fa_r: 50, th_l: 86, sh_l: -86, th_r: 82, sh_r: -84 },
};

// ------------------------------------------------------------------ el héroe
const HERO_STYLE = {};
const PERSON_STYLE = { color: '#59606b', back: '#40464f', ink: '#06080b', glow: 'rgba(90,140,220,0.25)' };
const SHEET_A = V3(-0.32, 0.79, 0.22);
let RETURN = null;
function heroA1(t) {
  const st = EV.walk_in, r = { anchor: V3(-0.78, 0, 0.62), hip: false, facing: 1, pose: { ...P8.stand }, ik: [], g: 0, dark: 0, paper: 0, ball: 0 };
  if (t < st[st.length - 1] + 0.05) {
    const idx = stepIdx(t, st);
    r.anchor = V3(lerp(-1.55, -0.78, idx / st.length), 0, lerp(1.2, 0.62, idx / st.length));
    r.pose = walk(P8.hopeful, Math.PI * idx + Math.PI / 2, 16);
    r.paper = 1; return r;
  }
  if (t < EV.place + 0.25) {                              // deja la hoja con ilusión
    r.pose = { ...P8.hopeful };
    const amt = smooth(prog(t, st[st.length - 1], EV.place)) * (1 - smooth(prog(t, EV.place + 0.05, EV.place + 0.25)));
    r.ik = [{ side: 'r', target: SHEET_A.clone().add(V3(0, 0.02, 0)), amt }];
    r.paper = t < EV.place ? 1 : 0; return r;
  }
  if (t < EV.pick - 0.2) {                                // espera... y se ríen de él
    const hurt = smooth(prog(t, EV.laugh[0] + 0.3, EV.shake[1]));
    r.pose = mix(P8.hopeful, P8.hurt, hurt);
    return r;
  }
  if (t < EV.walk_out[0]) {                               // recoge su hoja y la arruga
    r.pose = mix(P8.hurt, P8.sad, smooth(prog(t, EV.pick + 0.1, EV.walk_out[0])));
    const amt = smooth(prog(t, EV.pick - 0.2, EV.pick)) * (1 - smooth(prog(t, EV.pick + 0.05, EV.pick + 0.3)));
    r.ik = amt > 0 ? [{ side: 'r', target: SHEET_A.clone().add(V3(0, 0.02, 0)), amt }] : [];
    r.paper = t >= EV.pick ? 1 - smooth(prog(t, EV.crumple[0], EV.crumple[1])) : 0;
    r.ball = t >= EV.pick ? smooth(prog(t, EV.crumple[0], EV.crumple[1])) : 0;
    r.g = 0.35 * smooth(prog(t, EV.pick + 0.2, EV.pick + 0.6)); r.dark = r.g;
    return r;
  }
  const idx = stepIdx(t, EV.walk_out);                    // se aleja en silencio
  r.facing = -1; r.ball = 1; r.g = 0.35; r.dark = 0.35;
  r.anchor = V3(lerp(-0.78, -1.75, idx / EV.walk_out.length), 0, lerp(0.62, 1.25, idx / EV.walk_out.length));
  r.pose = walk(P8.sad, Math.PI * idx + Math.PI / 2, 13);
  return r;
}
const SEAT_B = V3(BX - 0.55, 0.5, -0.74);
function heroB(t) {
  const r = { anchor: SEAT_B.clone(), hip: true, facing: 1, pose: { ...P8.sitDark }, ik: [], g: 0.3, dark: 0.4, ball: 0 };
  if (t < EV.sit + 0.35) {                                // se sienta en la oscuridad
    const u = smooth(prog(t, EV.sit, EV.sit + 0.35));
    r.anchor = SEAT_B.clone().add(V3(-0.05, (LEG - 0.5 + 0.02) * (1 - u), 0));
    r.pose = mix({ ...P8.sad, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 }, P8.sitDark, u);
    return r;
  }
  if (t < T.DROP) {                                       // la mano sobre el interruptor... CLIC
    const reach = smooth(prog(t, EV.reach, EV.click - 0.12));
    r.pose = mix(P8.sitDark, P8.sitReach, reach);
    const press = t >= EV.click - 0.04 ? 0.012 * Math.sin(Math.PI * prog(t, EV.click - 0.04, EV.click + 0.08)) : 0;
    r.ik = [{ side: 'r', target: B.swPos.clone().add(V3(BX - 0.01, 0.02 - press, 0)), amt: reach }];
    return r;
  }
  // DROP: la luz lo baña; trabaja sin distraerse en el beat
  const kp = kickPulse(t);
  const u = prog(t, T.DROP, 15.9);
  r.g = 0.9 + 1.4 * smooth(u) + 0.5 * kp + 1.0 * Math.exp(-(t - T.DROP) / 0.25);
  r.dark = 1;
  if (t < T.DROP + 0.6) { r.pose = mix(P8.sitReach, P8.sitLight, smooth(prog(t, T.DROP, T.DROP + 0.3))); r.ik = [{ side: 'r', target: B.swPos.clone().add(V3(BX - 0.01, 0.02, 0)), amt: 1 - smooth(prog(t, T.DROP + 0.1, T.DROP + 0.5)) }]; return r; }
  r.pose = mix(P8.sitLight, P8.work, smooth(prog(t, T.DROP + 0.4, T.DROP + 0.9)));
  const n = nKick(t), lastK = LAPSE[Math.max(0, n - 1)] ?? T.DROP;
  const hit = Math.exp(-(t - lastK) / 0.12);
  const wx = 0.05 * Math.sin(t * 11) + 0.04 * Math.sin(t * 4.3), wz = 0.04 * Math.cos(t * 7.7);
  const target = V3(BX + 0.0 + wx, 0.79 + 0.035 * Math.abs(Math.sin(t * 11)) - 0.02 * hit, -0.75 + wz);
  r.ik = [{ side: 'r', target, amt: 1 }, { side: 'l', target: V3(BX - 0.25, 0.79, -0.7), amt: 1 }];
  r.pose.lean += 3 * hit; r.pose.head += Math.sin(t * 2.1) * 2;
  return r;
}
function heroA2(t) {
  const r = { anchor: keys(t, RETURN), hip: false, facing: 1, pose: { ...P8.tall }, ik: [], g: 2.3 + 0.5 * kickPulse(t), dark: 1, alpha: 1 - smooth(prog(t, 20.75, 21.35)) };
  const idx = (t - T.BACK - 0.2) / 0.5;
  r.pose = walk(P8.tall, Math.PI * idx + Math.PI / 2, 15, 1.2);
  if (t > 21.1) r.pose = mix(r.pose, P8.tall, smooth(prog(t, 21.1, 21.3)));
  return r;
}

// ------------------------------------------------------------------ las tres siluetas de la mesa
const PEOPLE = [{ seat: 0, face: -1 }, { seat: 1, face: 1 }, { seat: 2, face: -1 }];
function personAct(i, t, hero) {
  const s = A.seats[PEOPLE[i].seat], f0 = PEOPLE[i].face;
  const r = { anchor: V3(s[0], 0.5, s[1] + 0.05), hip: true, facing: f0, pose: { ...P8.phone }, ik: [], g: 0, dark: 0, phone: 1, ph: i * 1.7 };
  r.pose.head += Math.sin(t * 1.3 + i) * 2;
  if (t < T.BACK) {
    const look = smooth(prog(t, EV.look + i * 0.06, EV.look + 0.3 + i * 0.06)) * (1 - smooth(prog(t, EV.phones, EV.phones + 0.3)));
    const lg = smooth(prog(t, EV.laugh[0] + i * 0.05, EV.laugh[0] + 0.2)) * (1 - smooth(prog(t, EV.laugh[1], EV.laugh[1] + 0.35)));
    r.pose = mix(P8.phone, P8.look, look);
    if (lg > 0) {
      const b = Math.abs(Math.sin((t - EV.laugh[0]) * (9 + i * 1.3)));
      const L = { ...P8.laugh, lean: P8.laugh.lean + 8 * b, head: P8.laugh.head + 10 * b };
      if (i !== 1) { L.ua_r = 60 + 10 * b; L.fa_r = 80; }       // las otras dos se agarran la panza
      r.pose = mix(r.pose, L, lg);
    }
    if (t > EV.shake[0] && t < EV.shake[1]) r.headShift = 9 * Math.sin((t - EV.shake[0]) * 24 + i) * Math.sin(Math.PI * prog(t, EV.shake[0], EV.shake[1]));
    r.phone = 1 - 0.7 * Math.max(look, lg);
    return r;
  }
  // regreso: siguen igual... hasta que sienten su brillo y bajan el celular
  const notice = smooth(prog(t, 17.7 + i * 0.25, 18.2 + i * 0.25));
  r.pose = mix(P8.phone, P8.lowered, notice);
  if (notice > 0.3 && hero) {
    r.facing = Math.sign(hero.anchor.x - s[0]) || f0;
    const dz = hero.anchor.z - s[1];
    r.pose.head = lerp(r.pose.head, dz < -1 ? -14 : -4, notice);
  }
  r.phone = 1 - 0.85 * notice;
  return r;
}

// ------------------------------------------------------------------ cámara
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
const SHOTS = {
  A: { pos: V3(0.05, 2.1, 6.2), tgt: V3(-0.05, 0.9, -0.4), fov: 41 },
  A2: { pos: V3(0.0, 2.4, 6.5), tgt: V3(-0.05, 1.0, -0.9), fov: 44 },
  Bw: { pos: V3(BX + 0.05, 1.5, 3.7), tgt: V3(BX + 0.1, 1.2, -0.9), fov: 48 },
  Bc: { pos: V3(BX + 0.3, 1.35, 2.7), tgt: V3(BX + 0.1, 0.98, -0.85), fov: 44 },
};
const ORB = { c: V3(BX + 0.1, 1.1, -0.9), r0: 3.6, r1: 3.9, a0: -0.3, a1: 0.42, h0: 1.55, h1: 1.85 };
function orbitAt(t) {
  const u = easeInOut(prog(t, T.DROP, T.BACK)), a = lerp(ORB.a0, ORB.a1, u), rr = lerp(ORB.r0, ORB.r1, u);
  return { pos: V3(ORB.c.x + Math.sin(a) * rr, lerp(ORB.h0, ORB.h1, u), ORB.c.z + Math.cos(a) * rr), tgt: V3(BX + 0.12, 1.12, -0.95), fov: 50 };
}
function blendShot(a, b, u) { return { pos: a.pos.clone().lerp(b.pos, u), tgt: a.tgt.clone().lerp(b.tgt, u), fov: lerp(a.fov, b.fov, u) }; }
function camAt(t) {
  let c;
  if (t < EV.room) { c = blendShot(SHOTS.A, SHOTS.A, 0); c.pos.z -= 0.5 * prog(t, 0, EV.room); }
  else if (t < EV.close) { c = blendShot(SHOTS.Bw, SHOTS.Bw, 0); c.pos.z -= 0.3 * prog(t, EV.room, EV.close); }
  else if (t < T.DROP) { c = blendShot(SHOTS.Bc, SHOTS.Bc, 0); c.pos.z -= 0.12 * prog(t, EV.close, T.DROP); }
  else if (t < T.DROP + 0.9) c = blendShot(SHOTS.Bc, orbitAt(t), easeOut(prog(t, T.DROP, T.DROP + 0.9)));   // la luz estalla: la cámara se abre
  else if (t < T.BACK) c = orbitAt(t);
  else { c = blendShot(SHOTS.A2, SHOTS.A2, 0); c.pos.z -= 0.5 * prog(t, T.BACK, T.END); }
  c.pos.x += n1(t) * 0.1; c.pos.y += n2(t) * 0.06;
  let sh = t >= T.DROP ? 1.2 * Math.exp(-(t - T.DROP) / 0.15) : 0;
  if (sh > 0.01) { c.pos.x += Math.sin(t * 97) * 0.05 * sh; c.pos.y += Math.cos(t * 83) * 0.06 * sh; }
  const punch = (t < T.BACK ? 0.025 : 0.012) * kickPulse(t) + 0.04 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.15) : 0);
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}

// ------------------------------------------------------------------ ventana (noches, lluvia, amaneceres) y reloj
function winState(t) {
  if (t < T.DROP) return { s: -1, u: 1 };
  const n = nKick(t), last = LAPSE[Math.max(0, n - 1)];
  return { s: (n - 1) % 3, u: smooth(prog(t, last, last + 0.18)), prev: (n + 1) % 3 };
}
function drawWindow(t) {
  const c = B.winCanvas, g = c.getContext('2d'), w = c.width, h = c.height;
  const st = winState(t);
  const paint = (s, a) => {
    g.globalAlpha = a;
    let gr = g.createLinearGradient(0, 0, 0, h);
    if (s === -1) { gr.addColorStop(0, '#04060c'); gr.addColorStop(1, '#0a0f1c'); }
    else if (s === 0) { gr.addColorStop(0, '#060b1c'); gr.addColorStop(1, '#1b2a4a'); }
    else if (s === 1) { gr.addColorStop(0, '#1a1f28'); gr.addColorStop(1, '#3a4250'); }
    else { gr.addColorStop(0, '#5a2a1a'); gr.addColorStop(0.6, '#e07a30'); gr.addColorStop(1, '#ffd08a'); }
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = mulberry32(5);
    if (s <= 0) { for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(220,230,255,${0.3 + r() * 0.6})`; g.fillRect(r() * w, r() * h * 0.7, 1.5, 1.5); } }
    if (s === 0) {                                                       // luna cruzando
      const mx = w * (0.2 + 0.6 * ((t * 1.7) % 1)), my = h * 0.3;
      g.fillStyle = '#f4f1e6'; g.shadowColor = 'rgba(220,230,255,0.9)'; g.shadowBlur = 20; g.beginPath(); g.arc(mx, my, 20, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0;
      g.fillStyle = '#060b1c'; g.beginPath(); g.arc(mx + 9, my - 5, 17, 0, Math.PI * 2); g.fill();
    }
    if (s === 1) { g.strokeStyle = 'rgba(200,215,235,0.55)'; g.lineWidth = 1.5; for (let i = 0; i < 70; i++) { const x = r() * w, y = ((r() * h + t * 900) % (h + 40)) - 20; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y + 18); g.stroke(); } }
    if (s === 2) { const sy = h * (0.95 - 0.35 * ((t * 1.3) % 1)); g.fillStyle = '#fff0c0'; g.shadowColor = 'rgba(255,190,90,1)'; g.shadowBlur = 40; g.beginPath(); g.arc(w * 0.55, sy, 26, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0; }
    // horizonte de edificios
    g.fillStyle = s === 2 ? 'rgba(40,20,12,0.9)' : 'rgba(3,4,8,0.95)';
    for (let i = 0; i < 9; i++) { const bw = 20 + r() * 30, bh = 30 + r() * 70; g.fillRect(i * 30 - 5, h - bh, bw, bh); }
    g.globalAlpha = 1;
  };
  if (st.s === -1) paint(-1, 1);
  else { paint(st.u < 1 ? (st.s + 2) % 3 : st.s, 1); if (st.u < 1) paint(st.s, st.u); }
  B.winTex.needsUpdate = true;
  return st;
}
function clockAt(t) {
  const base = -0.35 * Math.PI * 2;
  const spin = t >= T.DROP ? (t - T.DROP) * Math.PI * 2 * 2.2 : 0;
  B.hMin.rotation.z = -(base * 12 % (Math.PI * 2)) - spin;
  B.hHour.rotation.z = -base - spin / 12;
}

// ------------------------------------------------------------------ del boceto a la obra (en el beat)
const BALL = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 1), new THREE.MeshStandardMaterial({ color: col('#d9d1c0'), roughness: 0.95, flatShading: true }));
{ const pa = BALL.geometry.attributes.position, r = mulberry32(3); for (let i = 0; i < pa.count; i++) { const k = 0.75 + r() * 0.5; pa.setXYZ(i, pa.getX(i) * k, pa.getY(i) * k, pa.getZ(i) * k); } BALL.geometry.computeVertexNormals(); }
BALL.position.set(0.05, 0.805, -0.72); B.g.add(BALL);
function deskAt(t) {
  const n = nKick(t), pop = (k) => (k < LAPSE.length ? smooth(prog(t, LAPSE[k], LAPSE[k] + 0.12)) : 0);
  BALL.visible = t < T.DROP + 0.3; BALL.scale.setScalar(1 - smooth(prog(t, T.DROP, T.DROP + 0.3)));
  B.sheet.visible = t >= T.DROP; B.sheet.scale.setScalar(Math.max(0.01, smooth(prog(t, T.DROP + 0.05, T.DROP + 0.35))));
  B.papers.forEach((p, i) => { const k = 1 + i; const a = pop(k); p.visible = a > 0.01; p.scale.setScalar(Math.max(0.01, a)); });
  const gather = smooth(prog(t, LAPSE[12] ?? 13.98, (LAPSE[12] ?? 13.98) + 0.7));
  const center = V3(0.22, 1.01, -0.86);
  B.pieces.forEach((m, i) => {
    const k = 8 + Math.floor(i / 2); const a = pop(k);
    m.visible = a > 0.01 && gather < 0.98;
    if (!m.userData.p0) m.userData.p0 = m.position.clone();
    m.position.copy(m.userData.p0).lerp(center, gather); m.scale.setScalar(Math.max(0.01, a * (1 - gather)));
    m.rotation.y += 0.0;
  });
  B.protos.forEach((pg, i) => {
    const k = 11 + Math.min(i, 1); const a = pop(k);
    pg.visible = a > 0.01 && gather < 0.98;
    if (!pg.userData.p0) pg.userData.p0 = pg.position.clone();
    pg.position.copy(pg.userData.p0).lerp(center.clone().add(V3(0, -0.2, 0)), gather); pg.scale.setScalar(Math.max(0.01, a * (1 - gather)));
    pg.children[0].rotation.y = t * 1.5 + i;
  });
  const sc = smooth(prog(t, (LAPSE[12] ?? 13.98) + 0.3, LAPSE[13] ?? 14.78));
  B.sculpt.visible = sc > 0.01; B.sculpt.scale.setScalar(Math.max(0.01, sc));
  B.core.rotation.set(t * 0.4, t * 0.7, 0); B.shell.rotation.set(-t * 0.3, t * 0.5, 0.2); B.ring.rotation.z = t * 0.8;
  const kp = kickPulse(t);
  B.core.material.emissiveIntensity = 0.5 + 1.2 * kp + (LAPSE[13] && t >= LAPSE[13] ? 1.5 * Math.exp(-(t - LAPSE[13]) / 0.3) : 0);
  B.sw.rotation.x = t >= EV.click ? -0.5 : 0.3;
}

// ------------------------------------------------------------------ partículas
let SPB = [], SPK = [];
function buildSparks() {
  const r = mulberry32(2028); SPK = [];
  for (const b of SPB) for (let i = 0; i < b.n && SPK.length < SPARK_N; i++) {
    const a = r() * Math.PI * 2, el = (r() - 0.3) * Math.PI * 0.9, sp = b.sp * (0.35 + r() * 0.9);
    SPK.push({ b, vx: Math.cos(a) * Math.cos(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp * 0.6, vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
}
function particlesAt(t, inRoom) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt = s ? t - s.b.t : -1;
    if (!s || !(dt >= 0 && dt < s.life)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    pa.setXYZ(i, s.b.pos.x + s.vx * dt, s.b.pos.y + s.vy * dt - 1.6 * dt * dt, s.b.pos.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * (s.b.g ?? 1.6);
    ca.setXYZ(i, v, v * 0.7, v * 0.3);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  const ma = motePts.geometry.attributes.position, mc = motePts.geometry.attributes.color;
  const on = inRoom ? smooth(prog(t, T.DROP, T.DROP + 0.4)) : (t >= T.BACK ? 0.5 : 0);
  const kp = kickPulse(t);
  for (let i = 0; i < MOTE_N; i++) {
    const m = motes[i];
    let x, y, z;
    if (inRoom) { x = BX - 0.9 + m.x * 2.2 + Math.sin(t * 0.3 * m.sp + m.ph) * 0.08; y = 0.8 + m.y * 1.6 + ((t * 0.04 * m.sp) % 1) * 0.2; z = -1.4 + m.z * 1.6; }
    else { x = A.doorX - 1.2 + m.x * 2.0; y = 0.1 + m.y * 2.2 + ((t * 0.05 * m.sp) % 1) * 0.2; z = -2.9 + m.z * 2.2; }
    ma.setXYZ(i, x, y, z);
    const inBeam = inRoom ? Math.exp(-((x - BX - 0.15) ** 2 + (z + 0.85) ** 2) / 0.25) : 1;
    const tw = 0.5 + 0.5 * Math.sin(t * 2.0 * m.sp + m.ph), v = on * (0.25 + 0.9 * inBeam) * (0.3 + 0.7 * m.sz) * tw * (1 + 0.8 * kp) * 0.9;
    mc.setXYZ(i, v, v * 0.72, v * 0.38);
  }
  ma.needsUpdate = true; mc.needsUpdate = true;
}

// ------------------------------------------------------------------ 2D
function halo(x, y, r, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function drawActor(act, fr, seed, style) {
  const { p, k } = scaleAt(act.anchor);
  if (p[2] > 1 || p[2] < -1) return null;
  const ik = act.ik.map((q) => ({ side: q.side, amt: q.amt ?? 1, target: S(q.target) }));
  const J = drawStick(p, k, act.pose, { seed: seed + fr * 7, anchorHip: act.hip, facing: act.facing, ik, cracks: act.g, dark: act.dark, alpha: act.alpha, headShift: act.headShift, ...style });
  J.f = act.facing; return J;
}
function drawPhone(J, a, t) {
  if (a <= 0.02) return;
  const k = J.k, hx = (J.ha_l[0] + J.ha_r[0]) / 2, hy = (J.ha_l[1] + J.ha_r[1]) / 2 - 4 * k;
  halo(J.head[0] + J.f * 10 * k, J.head[1] + 6 * k, 60 * k, '110,160,255', 0.35 * a);
  ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.2); ctx.translate(hx, hy); ctx.rotate(-0.35 * J.f);
  ctx.fillStyle = '#050608'; ctx.fillRect(-9 * k, -14 * k, 18 * k, 28 * k);
  ctx.fillStyle = '#7fb2ff'; ctx.shadowColor = 'rgba(100,160,255,1)'; ctx.shadowBlur = 14 * k; ctx.fillRect(-7 * k, -12 * k, 14 * k, 24 * k);
  ctx.restore();
}
function drawPaper(J, paper, ball) {
  const h = J.ha_r, k = J.k;
  if (paper > 0.02) {
    ctx.save(); ctx.translate(h[0] + 8 * k * J.f, h[1] - 6 * k); ctx.rotate(-0.25 * J.f); ctx.scale(paper, paper);
    ctx.fillStyle = '#ece4d3'; ctx.strokeStyle = '#120904'; ctx.lineWidth = 2.5 * k;
    ctx.beginPath(); ctx.rect(-15 * k, -11 * k, 30 * k, 22 * k); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(40,36,30,0.7)'; ctx.lineWidth = 1.2 * k; ctx.beginPath(); ctx.moveTo(-9 * k, 6 * k); ctx.lineTo(-9 * k, -2 * k); ctx.lineTo(0, -8 * k); ctx.lineTo(9 * k, -2 * k); ctx.lineTo(9 * k, 6 * k); ctx.closePath(); ctx.stroke();
    ctx.restore();
  }
  if (ball > 0.02) {
    ctx.save(); ctx.translate(h[0], h[1]); ctx.globalAlpha = ball;
    ctx.fillStyle = '#d9d1c0'; ctx.strokeStyle = '#120904'; ctx.lineWidth = 2.5 * k;
    ctx.beginPath(); const r = mulberry32(7); for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2, rr = 9 * k * (0.8 + r() * 0.4); i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
}
function vignette(a) {
  const rg = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.28, W / 2, H * 0.5, H * 0.78);
  rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, `rgba(2,2,3,${a})`);
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
}

// ------------------------------------------------------------------ render
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = kickPulse(t);
  const inRoom = t >= EV.room && t < T.BACK;
  const c = camAt(t);
  camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld();
  sky.position.copy(camera.position);
  A.g.visible = !inRoom; B.g.visible = inRoom;
  // ---- luz
  const back = t >= T.BACK;
  A.sheet.visible = !back && t >= EV.place && t < EV.pick;
  A.leafPivot.rotation.y = back ? -1.45 : 0;
  A.doorLight.visible = back;
  A.doorSpot.intensity = back ? 14 : 0; A.doorBeam.visible = back; A.doorBeam.material.uniforms.uOp.value = 0.12;
  A.spot.intensity = 26; A.cone.material.uniforms.uOp.value = 0.16;
  const on = t >= T.DROP, burst = on ? Math.exp(-(t - T.DROP) / 0.35) : 0;
  B.spot.intensity = on ? 22 + 30 * burst + 10 * kp : 0;
  B.point.intensity = on ? 3.5 + 6 * burst + 2.5 * kp : 0;
  B.cone.material.uniforms.uOp.value = on ? 0.22 + 0.3 * burst + 0.1 * kp : 0;
  B.bulb.material.color.set(on ? '#fff1c8' : '#2a2520');
  B.hemi.intensity = on ? 0.22 : 0.1;
  B.fill.position.copy(c.pos).add(V3(0, 0.6, 0)); B.fill.intensity = inRoom ? (on ? 1.2 : 4.5) : 0;
  let st = { s: -1 };
  if (inRoom) { st = drawWindow(t); clockAt(t); deskAt(tq); }
  const wl = [[0.5, '#6d86b8'], [0.35, '#7a8496'], [1.6, '#ffb070']];
  if (st.s >= 0) { B.winLight.color.set(wl[st.s][1]); B.winLight.intensity = wl[st.s][0] * (0.6 + 0.4 * st.u); } else { B.winLight.color.set('#5a6f9a'); B.winLight.intensity = 1.1; }
  B.winLight.visible = inRoom;
  scene.fog = null;
  let ex = 1.0;
  if (inRoom && !on) ex = 0.9;
  if (on && inRoom) ex = 1.0 + 0.9 * Math.exp(-(t - T.DROP) / 0.12) + 0.1 * kp;
  renderer.toneMappingExposure = ex;
  // héroe y gente (antes del 3D: la luz cálida del héroe en la mesa)
  let hero = null;
  if (t < EV.room) hero = heroA1(tq); else if (t < T.BACK) hero = heroB(tq); else hero = heroA2(tq);
  if (back && hero) { A.warm.position.copy(hero.anchor).add(V3(0, 1.1, 0.3)); A.warm.intensity = 5 * (hero.alpha ?? 1); } else A.warm.intensity = 0;
  particlesAt(t, inRoom);
  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);

  // ---- personajes
  if (!inRoom) {
    const order = [1, 2, 0];
    const Jp = [];
    for (const i of order) { const a = personAct(i, tq, hero); const J = drawActor(a, fr, 100 + i * 31, PERSON_STYLE); if (J) { drawPhone(J, a.phone, t); Jp.push(J); } }
    if (hero) {
      const Jh = drawActor(hero, fr, 1, HERO_STYLE);
      if (Jh) {
        if (!back) drawPaper(Jh, hero.paper, hero.ball);
        const chest = [lerp(Jh.neck[0], Jh.hip[0], 0.3), lerp(Jh.neck[1], Jh.hip[1], 0.3)];
        if (back) halo(chest[0], chest[1], 220 * Jh.k, '255,175,70', 0.45 * (hero.alpha ?? 1) + 0.15 * kp);
        else if (hero.g > 0.1) halo(chest[0], chest[1], 60 * Jh.k, '255,175,70', 0.25 * hero.g);
      }
    }
  } else if (hero) {
    const Jh = drawActor(hero, fr, 1, HERO_STYLE);
    if (Jh && on) { const chest = [lerp(Jh.neck[0], Jh.hip[0], 0.3), lerp(Jh.neck[1], Jh.hip[1], 0.3)]; halo(chest[0], chest[1], 150 * Jh.k, '255,175,70', Math.min(0.5, 0.08 + 0.13 * hero.g)); }
    if (Jh && t >= EV.click && t < EV.click + 0.2) { const s = S(B.swPos.clone().add(V3(BX, 0, 0))); halo(s[0], s[1], 50, '255,240,210', 0.5 * (1 - prog(t, EV.click, EV.click + 0.2))); }
  }

  // ---- grading: azul frío en la mesa, negro en el cuarto, ámbar tras el clic
  ctx.globalCompositeOperation = 'multiply';
  if (!inRoom) ctx.fillStyle = back ? 'rgb(200,208,228)' : 'rgb(178,194,226)';
  else if (!on) ctx.fillStyle = 'rgb(140,150,180)';
  else ctx.fillStyle = 'rgb(255,234,204)';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  if (on && t < T.DROP + 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,190,100,${0.75 * Math.exp(-(t - T.DROP) / 0.13)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (inRoom && LAPSE[13] && t >= LAPSE[13] && t < LAPSE[13] + 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,200,110,${0.3 * Math.exp(-(t - LAPSE[13]) / 0.15)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  vignette(inRoom && !on ? 0.8 : 0.55);
  // corte a negro entre escenas
  const cut = (t0, d) => { const u = Math.abs(t - t0); if (u < d) { ctx.fillStyle = `rgba(0,0,0,${1 - u / d})`; ctx.fillRect(0, 0, W, H); } };
  cut(EV.room, 0.08); cut(T.BACK, 0.06);

  // ---- textos
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, `rgba(4,3,3,${0.4 * a})`); g.addColorStop(0.75, `rgba(4,3,3,${0.4 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.5)), 1 - smooth(prog(t, 4.05, 4.3)));
  band(230, 340, aIntro);
  caption('SE RÍEN CUANDO APENAS EMPIEZAS.', 300, aIntro, '#e6eefb', 50);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  band(250, 430, smooth(prog(t, SH.txt1 - 0.1, SH.txt1 + 0.1)));
  caption('NO DISCUTAS EN LA MESA.', 320, smooth(prog(t, SH.txt1, SH.txt1 + 0.12)), '#f4e7cf', 54, pop(SH.txt1));
  caption('TRABAJA EN LA OSCURIDAD.', 398, smooth(prog(t, SH.txt2, SH.txt2 + 0.12)), '#ffcf73', 58, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop; T.BACK = SH.back;
  BEATS = TL.beats.map((b) => ({ t: b.t, s: 1 }));
  LAPSE = SH.lapse;
  RETURN = [[T.BACK + 0.15, V3(-1.35, 0, 1.7)], [17.6, V3(-1.5, 0, 0.35)], [19.0, V3(-0.95, 0, -1.6)], [20.4, V3(0.75, 0, -2.45)], [21.3, V3(A.doorX, 0, -3.0)]];
  SPB = [
    { t: T.DROP, pos: B.shadePos.clone().add(V3(BX, -0.08, 0)), n: 160, sp: 0.9, up: 0.2, life: 1.0, g: 2.2 },
    { t: LAPSE[13] ?? 14.78, pos: V3(BX + 0.22, 1.01, -0.86), n: 260, sp: 0.9, up: 0.5, life: 1.2, g: 2.2 },
  ];
  buildSparks();
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  return { SH, beats: BEATS.length };
};
window.__ready = true;
