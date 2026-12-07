// S3 E07 (ES) - "LA TORRE DE LUEGO" (DESPUÉS vs AHORA) - temporada 3, 100% original
// Pantalla partida vertical (izquierda / derecha): dos cocinas idénticas, con HUD de días DÍA 1 -> DÍA 10.
// Izquierda (DESPUÉS, azul frío): deja cada plato "para luego" y mira el celular; la torre de platos y cajas crece
// más alta que su cabeza, se tambalea y en el DROP (7.75 s) se derrumba en una montaña de fragmentos.
// Derecha (AHORA, kintsugi): lava su único plato en 2 pasos, cada día; tras el drop deja el último plato (LISTO)
// y se sienta en paz con una taza humeante frente a la ventana dorada.
// Three.js (cocinas, torre con contacto real, fragmentos sobre mapa de alturas; 30 fps; dos pasadas con viewport)
// + stickmen 2D (12 fps).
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
scene.fog = new THREE.FogExp2(col('#0a0c12'), 0.03);
const PANEL_W = 538, DIV = [538, 542];                                  // panel izquierdo 0-538, derecho 542-1080
const camL = new THREE.PerspectiveCamera(60, PANEL_W / H, 0.05, 200), camR = new THREE.PerspectiveCamera(60, PANEL_W / H, 0.05, 200);
let camera = camL, PANEL_X0 = 0;

// ------------------------------------------------------------------ materiales y texturas
function dotTexture(hard = 0.25) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(hard, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const DOT = dotTexture(0.35), SOFT = dotTexture(0.02);
const cvTex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.anisotropy = 8; return t; };
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
const stdM = (c, o = {}) => new THREE.MeshStandardMaterial({ color: col(c), roughness: 0.7, metalness: 0.2, ...o });
function box(grp, mat, x0, x1, y0, y1, z0, z1) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); grp.add(m); return m; }
function cyl(grp, mat, x, y0, y1, z, r0, r1 = r0, seg = 20) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg), mat); m.position.set(x, (y0 + y1) / 2, z); grp.add(m); return m; }
function rod(grp, mat, a, b, r, seg = 10) {
  const d = b.clone().sub(a), L = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg), mat);
  m.position.copy(a.clone().add(b).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); grp.add(m); return m;
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function seeds(n, s) { const r = mulberry32(s), a = []; for (let i = 0; i < n; i++) a.push({ a: r(), b: r(), c: r(), d: r(), e: r() }); return a; }
function softPoints(n, map, order, blend) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('pcol', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('palpha', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('psize', new THREE.BufferAttribute(new Float32Array(n), 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, scale: { value: 900 } },
    vertexShader: 'attribute vec3 pcol; attribute float palpha; attribute float psize; varying vec3 vC; varying float vA; uniform float scale;\n' +
      'void main(){ vC = pcol; vA = palpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = psize * scale / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D map; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC, t.a * vA); }',
    transparent: true, depthWrite: false, blending: blend,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = order; scene.add(p);
  p.set = (i, x, y, z, c, a, s) => { const P = g.attributes.position.array, C = g.attributes.pcol.array; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; C[i * 3] = c[0]; C[i * 3 + 1] = c[1]; C[i * 3 + 2] = c[2]; g.attributes.palpha.array[i] = a; g.attributes.psize.array[i] = s; };
  p.done = () => { for (const k of ['position', 'pcol', 'palpha', 'psize']) g.attributes[k].needsUpdate = true; };
  return p;
}
function actorPlane(order, CW = 2048, SZ = 3.2) {
  const c = document.createElement('canvas'); c.width = c.height = CW;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = order; scene.add(m);
  return { c, g: c.getContext('2d'), tex, m, center: V3(0, 0, 0), CW, SZ, PXM: CW / SZ };
}

// ------------------------------------------------------------------ texturas de cocina
function tileTex(a, b, n = 8, grout = '#1a1a1e') {
  const [c, g] = canvas(512, 512), s = 512 / n, r = mulberry32(7);
  g.fillStyle = grout; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); g.fillStyle = `rgba(255,255,255,${0.04 * r()})`; g.fillRect(i * s + 4, j * s + 4, s * 0.5, s * 0.3); }
  return c;
}
function wallTex() {
  const [c, g] = canvas(512, 512), r = mulberry32(11);
  g.fillStyle = '#3a3a3e'; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(x, 0, 30, 512); }
  for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(255,230,190,0.05)'; const x = (i % 8) * 64 + 15, y = Math.floor(i / 8) * 26; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${0.06 * r()})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
  return c;
}
function woodTex(base = '#6a4a30') {
  const [c, g] = canvas(256, 256), r = mulberry32(13);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(30,18,8,${0.1 + 0.15 * r()})`; g.lineWidth = 1 + 2 * r(); g.beginPath(); const y = r() * 256; g.moveTo(0, y); for (let x = 0; x <= 256; x += 32) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 4); g.stroke(); }
  return c;
}
function plateTex(rim) {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#ecebe6'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = rim; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.arc(128, 128, 88, 0, 7); g.stroke();
  return c;
}
function stainTex() {                                             // plato sucio: restos de salsa
  const c = plateTex('#4a6aa8'), g = c.getContext('2d'), r = mulberry32(21);
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${120 + 60 * r()},${50 + 30 * r()},20,${0.35 + 0.3 * r()})`; g.beginPath(); g.ellipse(70 + 120 * r(), 70 + 120 * r(), 8 + 20 * r(), 5 + 12 * r(), r() * 3, 0, 7); g.fill(); }
  return c;
}
function boxTex(kind) {
  const [c, g] = canvas(256, 256), r = mulberry32(kind.length * 7);
  g.fillStyle = kind === 'pizza' ? '#b8915a' : '#e8e4da'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(80,50,20,${0.06 * r()})`; g.fillRect(r() * 256, r() * 256, 2, 2); }
  g.fillStyle = kind === 'pizza' ? '#8a2a1e' : '#c03028'; g.font = '800 46px "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(kind === 'pizza' ? 'PIZZA' : 'WOK', 128, 128);
  g.strokeStyle = 'rgba(60,40,20,0.5)'; g.lineWidth = 4; g.strokeRect(12, 12, 232, 232);
  return c;
}
const TEX = { floor: cvTex(tileTex('#3c3e46', '#2a2c34', 8), [6, 6]), wall: cvTex(wallTex(), [3, 2]), back: cvTex(tileTex('#d8d6ce', '#cfcdc4', 10, '#8a8a86'), [3, 1]),
  wood: cvTex(woodTex()), oak: cvTex(woodTex('#8a6440')), plate: cvTex(plateTex('#4a6aa8')), dirty: cvTex(stainTex()), pizza: cvTex(boxTex('pizza')), wok: cvTex(boxTex('wok')) };
// cielo de la ventana (se redibuja cada cuadro por panel)
function skyCanvas() { const [c, g] = canvas(128, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { c, g, t }; }

// ------------------------------------------------------------------ cocina (una por panel)
const OX = [0, 100];
const TABLE = { x0: -0.75, x1: 0.0, z0: -0.9, z1: -0.2, y: 0.78 };
const CHAIR = { x: 0.33, z: -0.55, seat: 0.46 };
const WIN = { x0: -1.05, x1: -0.1, y0: 1.05, y1: 2.15, z: -1.8 };
const COUNTER = { x0: 0.25, x1: 1.75, z0: -1.8, z1: -1.2, y: 0.92 }, SINK_X = 0.95, RACK_X = 1.45;
const ROOM = { x0: -1.6, x1: 2.2, z0: -1.8, y1: 2.85 };
const K = [];
function buildKitchen(k) {
  const g = new THREE.Group(); g.position.x = OX[k]; scene.add(g);
  const R = { g };
  const floorM = new THREE.MeshStandardMaterial({ map: TEX.floor, roughness: 0.35, metalness: 0.1 });
  box(g, floorM, -4, 4, -0.05, 0, -2, 6);
  const wallM = new THREE.MeshStandardMaterial({ map: TEX.wall, roughness: 0.9, color: col(k ? '#c8b8a0' : '#9aa4b8') });
  // pared del fondo con hueco de ventana
  box(g, wallM, ROOM.x0, WIN.x0, 0, ROOM.y1, -1.95, ROOM.z0); box(g, wallM, WIN.x1, ROOM.x1, 0, ROOM.y1, -1.95, ROOM.z0);
  box(g, wallM, WIN.x0, WIN.x1, 0, WIN.y0, -1.95, ROOM.z0); box(g, wallM, WIN.x0, WIN.x1, WIN.y1, ROOM.y1, -1.95, ROOM.z0);
  box(g, wallM, ROOM.x0 - 0.1, ROOM.x0, 0, ROOM.y1, -1.95, 5); box(g, wallM, ROOM.x1, ROOM.x1 + 0.1, 0, ROOM.y1, -1.95, 5);
  box(g, stdM('#1a1a1e', { roughness: 0.9 }), ROOM.x0, ROOM.x1, ROOM.y1, ROOM.y1 + 0.1, -1.95, 5);              // techo
  const base = stdM('#22242a'); box(g, base, ROOM.x0, ROOM.x1, 0, 0.1, -1.8, -1.78);
  // ventana: marco, cruz, alféizar, cielo y ciudad lejana
  const frame = stdM('#e8e2d6', { roughness: 0.5 });
  box(g, frame, WIN.x0 - 0.05, WIN.x1 + 0.05, WIN.y0 - 0.05, WIN.y0, -1.86, -1.76); box(g, frame, WIN.x0 - 0.05, WIN.x1 + 0.05, WIN.y1, WIN.y1 + 0.05, -1.86, -1.76);
  box(g, frame, WIN.x0 - 0.05, WIN.x0, WIN.y0, WIN.y1, -1.86, -1.76); box(g, frame, WIN.x1, WIN.x1 + 0.05, WIN.y0, WIN.y1, -1.86, -1.76);
  box(g, frame, (WIN.x0 + WIN.x1) / 2 - 0.02, (WIN.x0 + WIN.x1) / 2 + 0.02, WIN.y0, WIN.y1, -1.84, -1.8); box(g, frame, WIN.x0, WIN.x1, 1.62, 1.66, -1.84, -1.8);
  box(g, frame, WIN.x0 - 0.1, WIN.x1 + 0.1, WIN.y0 - 0.08, WIN.y0 - 0.04, -1.8, -1.68);
  const sky = skyCanvas(); R.sky = sky;
  const skyM = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), new THREE.MeshBasicMaterial({ map: sky.t, fog: false, toneMapped: false })); skyM.position.set(-0.5, 2.0, -9); g.add(skyM);
  const r = mulberry32(60 + k);
  const cityM = []; for (let i = 0; i < 14; i++) { const w = 0.5 + r() * 0.8, h = 0.8 + r() * 2.6, x = -4 + i * 0.6; const m = new THREE.MeshBasicMaterial({ color: col('#0c0e14'), fog: false }); cityM.push(m); const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); b.position.set(x, h / 2 + 0.2, -6 - r()); g.add(b);
    for (let j = 0; j < 6; j++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.08), new THREE.MeshBasicMaterial({ color: col('#ffcf80'), fog: false, toneMapped: false })); l.position.set(x + (r() - 0.5) * w * 0.8, 0.4 + r() * h, b.position.z + 0.01); g.add(l); cityM.push(l.material); } }
  R.city = cityM;
  // encimera con fregadero, salpicadero de azulejo, alacenas altas
  const cab = stdM(k ? '#3a2e24' : '#2a3040', { roughness: 0.55 }), top = stdM('#d8d4cc', { roughness: 0.3, metalness: 0.05 }), steel = stdM('#a8acb4', { roughness: 0.25, metalness: 0.9 }), handle = stdM('#c8a060', { roughness: 0.3, metalness: 0.9 });
  box(g, new THREE.MeshStandardMaterial({ map: TEX.back, roughness: 0.4 }), COUNTER.x0, ROOM.x1, COUNTER.y, 1.5, -1.8, -1.79);
  box(g, cab, COUNTER.x0, COUNTER.x1, 0.08, COUNTER.y - 0.04, COUNTER.z0, COUNTER.z1);
  box(g, top, COUNTER.x0 - 0.02, COUNTER.x1 + 0.02, COUNTER.y - 0.04, COUNTER.y, COUNTER.z0, COUNTER.z1 + 0.03);
  for (let x = COUNTER.x0 + 0.05; x < COUNTER.x1 - 0.1; x += 0.5) { box(g, stdM(k ? '#4a3a2c' : '#343c50', { roughness: 0.5 }), x, x + 0.44, 0.14, COUNTER.y - 0.1, COUNTER.z1, COUNTER.z1 + 0.015); box(g, handle, x + 0.3, x + 0.38, 0.72, 0.74, COUNTER.z1 + 0.015, COUNTER.z1 + 0.035); }
  box(g, steel, SINK_X - 0.26, SINK_X + 0.26, COUNTER.y - 0.005, COUNTER.y + 0.002, -1.7, -1.3);
  box(g, stdM('#202226', { roughness: 0.3, metalness: 0.8 }), SINK_X - 0.22, SINK_X + 0.22, COUNTER.y - 0.004, COUNTER.y + 0.004, -1.66, -1.34);
  rod(g, steel, V3(SINK_X, COUNTER.y, -1.72), V3(SINK_X, COUNTER.y + 0.34, -1.72), 0.016); rod(g, steel, V3(SINK_X, COUNTER.y + 0.34, -1.72), V3(SINK_X, COUNTER.y + 0.3, -1.52), 0.014);
  // escurridor con platos limpios (derecha) / vacío (izquierda)
  for (let i = 0; i < 4; i++) rod(g, steel, V3(RACK_X - 0.12 + i * 0.08, COUNTER.y, -1.62), V3(RACK_X - 0.12 + i * 0.08, COUNTER.y + 0.14, -1.62), 0.006);
  box(g, steel, RACK_X - 0.16, RACK_X + 0.16, COUNTER.y, COUNTER.y + 0.01, -1.7, -1.4);
  const cabU = stdM(k ? '#4a3a2c' : '#343c50', { roughness: 0.5 });
  box(g, cab, COUNTER.x0, COUNTER.x1, 1.55, 2.4, -1.8, -1.48);
  for (let x = COUNTER.x0 + 0.03; x < COUNTER.x1 - 0.1; x += 0.5) { box(g, cabU, x, x + 0.44, 1.58, 2.37, -1.48, -1.465); box(g, handle, x + 0.04, x + 0.06, 1.62, 1.74, -1.465, -1.45); }
  // tetera, tarro con utensilios y planta sobre la encimera
  cyl(g, stdM('#b83a2a', { roughness: 0.3, metalness: 0.4 }), 0.45, COUNTER.y, COUNTER.y + 0.2, -1.55, 0.1, 0.07);
  cyl(g, stdM('#d8d0c0'), 1.68, COUNTER.y, COUNTER.y + 0.16, -1.6, 0.06);
  for (let i = 0; i < 3; i++) rod(g, stdM('#6a4a30'), V3(1.68 + (i - 1) * 0.02, COUNTER.y + 0.1, -1.6), V3(1.68 + (i - 1) * 0.05, COUNTER.y + 0.32, -1.6 + (i - 1) * 0.02), 0.008);
  // estante con plantas y frascos sobre la ventana-izquierda, reloj de pared
  box(g, new THREE.MeshStandardMaterial({ map: TEX.oak, roughness: 0.6 }), ROOM.x0, WIN.x0 - 0.1, 1.55, 1.58, -1.8, -1.55);
  for (const [x, h, c] of [[-1.5, 0.16, '#5a8a4a'], [-1.36, 0.12, '#c8a060'], [-1.24, 0.2, '#4a6a3a']]) { cyl(g, stdM('#b86a4a'), x, 1.58, 1.58 + 0.08, -1.67, 0.045, 0.035); const p = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), stdM(c)); p.position.set(x, 1.58 + 0.08 + h * 0.5, -1.67); p.scale.y = h / 0.14; g.add(p); }
  const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 32), stdM('#e8e2d6')); clock.rotation.x = Math.PI / 2; clock.position.set(-1.32, 2.2, -1.78); g.add(clock);
  R.hands = [0, 1].map((i) => { const m = box(g, stdM('#121212'), -0.006, 0.006, 0, i ? 0.11 : 0.08, -0.005, 0.005); const p = new THREE.Group(); p.position.set(-1.32, 2.2, -1.755); m.position.y = (i ? 0.11 : 0.08) / 2; p.add(m); g.add(p); return p; });
  // mesa y silla de madera
  const wood = new THREE.MeshStandardMaterial({ map: TEX.wood, roughness: 0.5 });
  box(g, wood, TABLE.x0, TABLE.x1, TABLE.y - 0.04, TABLE.y, TABLE.z0, TABLE.z1);
  for (const [x, z] of [[TABLE.x0 + 0.05, TABLE.z0 + 0.05], [TABLE.x1 - 0.05, TABLE.z0 + 0.05], [TABLE.x0 + 0.05, TABLE.z1 - 0.05], [TABLE.x1 - 0.05, TABLE.z1 - 0.05]]) box(g, wood, x - 0.025, x + 0.025, 0, TABLE.y - 0.04, z - 0.025, z + 0.025);
  box(g, wood, CHAIR.x - 0.2, CHAIR.x + 0.2, CHAIR.seat - 0.04, CHAIR.seat, CHAIR.z - 0.2, CHAIR.z + 0.2);
  for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) box(g, wood, CHAIR.x + dx - 0.018, CHAIR.x + dx + 0.018, 0, CHAIR.seat - 0.04, CHAIR.z + dz - 0.018, CHAIR.z + dz + 0.018);
  box(g, wood, CHAIR.x + 0.17, CHAIR.x + 0.2, CHAIR.seat, CHAIR.seat + 0.5, CHAIR.z - 0.19, CHAIR.z + 0.19);
  box(g, wood, CHAIR.x + 0.17, CHAIR.x + 0.2, CHAIR.seat + 0.42, CHAIR.seat + 0.5, CHAIR.z - 0.2, CHAIR.z + 0.2);
  // alfombra
  const rugC = canvas(256, 256); { const q = rugC[1]; q.fillStyle = k ? '#5a3a24' : '#2a3446'; q.fillRect(0, 0, 256, 256); q.strokeStyle = k ? '#c8a060' : '#6a7c9a'; q.lineWidth = 8; q.strokeRect(14, 14, 228, 228); q.strokeRect(34, 34, 188, 188); }
  box(g, new THREE.MeshStandardMaterial({ map: cvTex(rugC[0]), roughness: 0.95 }), -1.05, 0.75, 0, 0.006, -1.1, 0.4);
  // lámpara colgante cálida sobre la mesa
  const lampX = -0.38, lampZ = -0.55;
  rod(g, stdM('#111'), V3(lampX, ROOM.y1, lampZ), V3(lampX, 2.22, lampZ), 0.006);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 24, 1, true), stdM(k ? '#c8a060' : '#5a6478', { side: THREE.DoubleSide, roughness: 0.4, metalness: 0.6 })); shade.position.set(lampX, 2.16, lampZ); g.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), basic(col('#fff0d0'))); bulb.position.set(lampX, 2.1, lampZ); g.add(bulb);
  R.bulb = bulb; R.lampPos = V3(OX[k] + lampX, 2.05, lampZ);
  R.lamp = new THREE.PointLight(col('#ffc890'), 6, 7, 1.4); R.lamp.position.copy(R.lampPos); scene.add(R.lamp);
  R.winL = new THREE.PointLight(col('#a8c4ff'), 2, 6, 1.3); R.winL.position.set(OX[k] + -0.55, 1.6, -1.4); scene.add(R.winL);
  K.push(R);
  return R;
}
buildKitchen(0); buildKitchen(1);
const WIN_C = (k) => V3(OX[k] + (WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, WIN.z);

// ------------------------------------------------------------------ luces globales
const hemi = new THREE.HemisphereLight(col('#9aa8c8'), col('#1a1816'), 0.55); scene.add(hemi);
const rimL = new THREE.DirectionalLight(col('#b8d4ff'), 1.2); rimL.position.set(-3, 4, -4); scene.add(rimL);    // borde azul hielo
const keyL = new THREE.DirectionalLight(col('#ffe2c0'), 0.5); keyL.position.set(2, 5, 6); scene.add(keyL);
const sunL = new THREE.DirectionalLight(col('#ffb060'), 0); sunL.position.set(-2, 3, -8); scene.add(sunL);

// ------------------------------------------------------------------ objetos de la torre (izquierda) y vajilla (derecha)
const PLATE_R = 0.125, PLATE_H = 0.024;
const plateGeo = new THREE.CylinderGeometry(PLATE_R, PLATE_R * 0.82, PLATE_H, 28);
const bowlGeo = new THREE.CylinderGeometry(0.085, 0.055, 0.07, 24);
const potGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.14, 24);
const PORC = { emissive: col('#3a3f4a'), emissiveIntensity: 1 };
const dirtyM = [new THREE.MeshStandardMaterial({ map: TEX.dirty, roughness: 0.35, ...PORC }), new THREE.MeshStandardMaterial({ color: col('#eeece6'), roughness: 0.35, ...PORC }), new THREE.MeshStandardMaterial({ color: col('#d8d4cc'), roughness: 0.4, ...PORC })];
const cleanM = [new THREE.MeshStandardMaterial({ map: TEX.plate, roughness: 0.25 }), new THREE.MeshStandardMaterial({ color: col('#f4f2ec'), roughness: 0.25 }), new THREE.MeshStandardMaterial({ color: col('#e8e4dc'), roughness: 0.3 })];
const boxM = (t) => { const side = new THREE.MeshStandardMaterial({ color: col(t === TEX.pizza ? '#a8824e' : '#dcd8cc'), roughness: 0.8, emissive: col('#2a2620'), emissiveIntensity: 1 }), top = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, emissive: col('#2a2620'), emissiveIntensity: 1 }); return [side, side, top, side, side, side]; };
// tipos: plato(s), cuenco, caja de pizza, caja de comida, olla, taza
const KIND = {
  plate: { h: PLATE_H, hw: PLATE_R, hd: PLATE_R, brk: true },
  bowl: { h: 0.07, hw: 0.085, hd: 0.085, brk: true },
  pizza: { h: 0.045, hw: 0.17, hd: 0.17, brk: false },
  wok: { h: 0.12, hw: 0.08, hd: 0.07, brk: false },
  pot: { h: 0.14, hw: 0.11, hd: 0.11, brk: false },
};
function itemMesh(kind) {
  if (kind === 'plate') { const m = new THREE.Mesh(plateGeo, dirtyM); return m; }
  if (kind === 'bowl') return new THREE.Mesh(bowlGeo, [dirtyM[1], dirtyM[0], dirtyM[2]]);
  if (kind === 'pizza') return new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.045, 0.34), boxM(TEX.pizza));
  if (kind === 'wok') return new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.14), boxM(TEX.wok));
  if (kind === 'pot') { const g = new THREE.Group(); const p = new THREE.Mesh(potGeo, stdM('#7a7e88', { roughness: 0.4, metalness: 0.35 })); g.add(p); for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.03), stdM('#1a1a1a')); h.position.set(s * 0.13, 0.04, 0); g.add(h); } return g; }
}
// fragmentos de porcelana (polígonos irregulares extruidos)
const SHARD_T = 0.012;
const SHARD_GEO = Array.from({ length: 8 }, (_, i) => {
  const r = mulberry32(300 + i), n = 4 + Math.floor(r() * 3), s = new THREE.Shape();
  for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2 + r() * 0.5, rr = 0.03 + 0.035 * r(); j ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  const g = new THREE.ExtrudeGeometry(s, { depth: SHARD_T, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.computeBoundingSphere();
  return g;
});
// partículas: polvo en la luz, vapor de la taza, chispas doradas
const DUST_N = 220, dustPts = softPoints(DUST_N, DOT, 8, THREE.AdditiveBlending), DUS = seeds(DUST_N, 41);
const STEAM_N = 60, steamPts = softPoints(STEAM_N, SOFT, 8, THREE.NormalBlending), STS = seeds(STEAM_N, 43);
const GOLD_N = 160, goldPts = softPoints(GOLD_N, DOT, 8, THREE.AdditiveBlending), GOS = seeds(GOLD_N, 47);
const PL = [actorPlane(9, 2048, 3.0), actorPlane(9, 2048, 3.0)];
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
  if (opt.post) opt.post(J, k, f);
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

// ------------------------------------------------------------------ proyección (por panel)
function project(v) { const p = v.clone().project(camera); return [PANEL_X0 + (p.x + 1) / 2 * PANEL_W, (1 - p.y) / 2 * H, p.z]; }
const S = (v) => project(v);
const MPU = 1.8 / RIG_H;
function usePanel(k) { camera = k ? camR : camL; PANEL_X0 = k ? DIV[1] : 0; }
const LW = (k, x, y, z) => V3(OX[k] + x, y, z);

// ------------------------------------------------------------------ guion
let EV = null, SH = null, KICKS = [];
const T = { DROP: 7.75, END: 22, FREE: 15.5 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.14) : 0);
const mix = mixP;
const dayAt = (t) => { let d = 1; EV.day.forEach((t0, i) => { if (t >= t0) d = i + 1; }); return d; };
function dayPhase(t) {                                             // 0..1 dentro del día (mañana -> noche)
  const d = dayAt(t), a = EV.day[d - 1], b = d < 10 ? EV.day[d] : a + 1.2;
  return clamp((t - a) / (b - a));
}
const PS = {
  sit: { lean: 6, head: 4, ua_l: 30, fa_l: 50, ua_r: 34, fa_r: 56, th_l: 86, sh_l: -82, th_r: 82, sh_r: -80 },
  phone: { lean: 18, head: 30, ua_l: 26, fa_l: 104, ua_r: 30, fa_r: 100, th_l: 86, sh_l: -82, th_r: 82, sh_r: -80 },
  stand: { lean: 2, head: -4, ua_l: 10, fa_l: 14, ua_r: -6, fa_r: 18, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  walk: { lean: 5, head: -2, ua_l: 14, fa_l: 22, ua_r: -12, fa_r: 22, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  wash: { lean: 14, head: 16, ua_l: 40, fa_l: 40, ua_r: 46, fa_r: 36, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
  head: { lean: 10, head: 26, ua_l: 160, fa_l: 150, ua_r: 165, fa_r: 145, th_l: -6, sh_l: 4, th_r: 6, sh_r: -6 },
  cower: { lean: 34, head: 34, ua_l: 160, fa_l: 140, ua_r: 165, fa_r: 140, th_l: 30, sh_l: -60, th_r: 40, sh_r: -70 },
  sitCup: { lean: -6, head: -12, ua_l: 20, fa_l: 40, ua_r: 30, fa_r: 100, th_l: 86, sh_l: -82, th_r: 82, sh_r: -80 },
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
const STRIDE = 0.25, walkPh = (d) => d / STRIDE * Math.PI;

// ------------------------------------------------------------------ torre (izquierda): apilado con contacto real
const EVT_ITEMS = [['plate'], ['plate', 'plate'], ['pizza'], ['bowl'], ['wok'], ['plate', 'plate', 'plate'], ['pizza'], ['pot'], ['plate', 'plate'], ['wok'], ['pizza'], ['bowl'], ['plate', 'plate'], ['wok'], ['pizza'], ['pot'], ['plate']];
const TB = V3(-0.5, TABLE.y, -0.55);                               // base de la torre sobre la mesa
const DIR = V3(-0.12, 0, 1).normalize(), AXIS = V3(0, 1, 0).cross(DIR).normalize();   // cae hacia delante-izquierda
let ITEMS = [];
function buildTower() {
  const r = mulberry32(77);
  let y = TB.y, off = V3(0, 0, 0), prev = null;
  EVT_ITEMS.forEach((list, e) => list.forEach((kind, j) => {
    const KD = KIND[kind], m = itemMesh(kind); K[0].g.add(m);
    const lim = prev ? Math.min(prev.hw, KD.hw) * 0.3 : 0;
    const step = DIR.clone().multiplyScalar(0.006 + 0.004 * r()).add(V3((r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.02));
    if (prev) { step.x = clamp(step.x, -lim, lim); step.z = clamp(step.z, -lim, lim); off.add(step); }
    const it = { kind, KD, m, e, j, y0: y, off: off.clone(), yaw: (r() - 0.5) * (kind === 'plate' || kind === 'bowl' ? 0 : 0.9), te: (e < 16 ? EV.stack[e] : EV.last) + j * 0.05 };
    if (e === 0) it.te = EV.stack[0];
    y += KD.h; prev = KD; ITEMS.push(it);
  }));
  return y;
}
// ángulo de vaivén y vuelco (rígido alrededor del borde de la base)
function wobble(t) {
  if (t < 4.4) return 0;
  if (t < 6.8) return 0.02 * smooth(prog(t, 4.4, 6.6)) * Math.sin(2 * Math.PI * 1.1 * (t - 4.4));
  const a = lerp(0.02, 0.075, prog(t, 6.8, 7.55));
  return a * Math.sin(2 * Math.PI * 1.9 * (t - 6.8) + 0.3);
}
let HM0 = null, TOP = { t0: 7.4, th: [], dt: 1 / 240 }, BODIES = [], SHARDS = [], HM = null;
const HMG = { x0: -1.55, x1: 0.75, z0: -1.25, z1: 1.7, c: 0.02 };
function hmInit() {
  const nx = Math.ceil((HMG.x1 - HMG.x0) / HMG.c), nz = Math.ceil((HMG.z1 - HMG.z0) / HMG.c), a = new Float32Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = HMG.x0 + (i + 0.5) * HMG.c, z = HMG.z0 + (j + 0.5) * HMG.c;
    let h = (x > -1.05 && x < 0.75 && z > -1.1 && z < 0.4) ? 0.006 : 0;
    if (x > TABLE.x0 && x < TABLE.x1 && z > TABLE.z0 && z < TABLE.z1) h = TABLE.y;
    if (z < COUNTER.z1 + 0.02 && x > COUNTER.x0) h = COUNTER.y;
    if (x > CHAIR.x - 0.2 && x < CHAIR.x + 0.2 && z > CHAIR.z - 0.2 && z < CHAIR.z + 0.2) h = CHAIR.seat;
    a[i * nz + j] = h;
  }
  return { nx, nz, a };
}
function cellsIn(fx, cb) { // fx(x,z)->bool  recorre celdas de un rectángulo envolvente dado por cb.bb
  return null;
}
function hmMax(x, z, hw, hd, yaw) {
  const { nx, nz, a } = HM, c = Math.cos(yaw), s = Math.sin(yaw), R = Math.hypot(hw, hd);
  let m = 0;
  const i0 = Math.max(0, Math.floor((x - R - HMG.x0) / HMG.c)), i1 = Math.min(nx - 1, Math.ceil((x + R - HMG.x0) / HMG.c));
  const j0 = Math.max(0, Math.floor((z - R - HMG.z0) / HMG.c)), j1 = Math.min(nz - 1, Math.ceil((z + R - HMG.z0) / HMG.c));
  const out = [];
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const cx = HMG.x0 + (i + 0.5) * HMG.c - x, cz = HMG.z0 + (j + 0.5) * HMG.c - z;
    const lx = cx * c - cz * s, lz = cx * s + cz * c;
    if (Math.abs(lx) <= hw + HMG.c * 0.5 && Math.abs(lz) <= hd + HMG.c * 0.5) { m = Math.max(m, a[i * nz + j]); out.push(i * nz + j); }
  }
  if (x < HMG.x0 || x > HMG.x1 || z < HMG.z0 || z > HMG.z1) m = Math.max(m, 0);
  return { m, cells: out };
}
const hmAt = (x, z) => { const i = Math.floor((x - HMG.x0) / HMG.c), j = Math.floor((z - HMG.z0) / HMG.c); if (i < 0 || j < 0 || i >= HM.nx || j >= HM.nz) return 0; return HM.a[i * HM.nz + j]; };
// transformación rígida de la torre: rotación th alrededor del eje AXIS con pivote en el borde de la base
const _q = new THREE.Quaternion();
function towerXform(it, th) {
  const piv = TB.clone().addScaledVector(DIR, th >= 0 ? 0.1 : -0.1);
  const c = V3(TB.x + it.off.x, it.y0 + it.KD.h / 2, TB.z + it.off.z);
  _q.setFromAxisAngle(AXIS, th);
  const p = c.sub(piv).applyQuaternion(_q).add(piv);
  const q = new THREE.Quaternion().setFromAxisAngle(AXIS, th).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), it.yaw));
  return { p, q };
}
// simulación del derrumbe: vuelco rígido -> cada objeto vuela -> los frágiles se rompen en fragmentos -> reposo en el mapa de alturas
function simulateCrash(t0) {
  HM = hmInit(); HM0 = HM.a.slice();
  const dt = 1 / 240, g = 9.8, top = ITEMS[ITEMS.length - 1].y0, Lc = (top - TB.y) * 0.667;
  let th = wobble(t0), om = Math.max(0.6, (wobble(t0 + 0.01) - wobble(t0 - 0.01)) / 0.02);
  const ths = [];
  let t = t0;
  while (th < 1.0) { om += (g / Lc) * Math.sin(Math.max(th, 0.02)) * dt; th += om * dt; ths.push(th); t += dt; }
  const tDet = t, r = mulberry32(909);
  BODIES = []; SHARDS = [];
  const piv = TB.clone().addScaledVector(DIR, 0.1);
  for (const it of ITEMS) {
    const { p, q } = towerXform(it, th);
    const v = AXIS.clone().multiplyScalar(om).cross(p.clone().sub(piv)).multiplyScalar(0.85 + 0.3 * r()).add(V3((r() - 0.5) * 0.7, 0.25 * r(), (r() - 0.5) * 0.5));
    BODIES.push({ it, p: p.clone(), v, tilt: th, yaw: it.yaw, spin: (r() - 0.5) * 8, track: [], t0: tDet, state: 'fly', hw: it.KD.hw, hd: it.KD.hd, h: it.KD.h });
  }
  let n = 0, firstHit = null;
  for (let step = 0; step < 4.5 / dt; step++) {
    const tt = tDet + step * dt;
    const all = BODIES.concat(SHARDS);
    for (const b of all) {
      if (b.state === 'wait') { if (tt >= b.t0) b.state = 'fly'; else { b.track.push(null); continue; } }
      if (b.state === 'rest' || b.state === 'gone') { b.track.push(b.state === 'gone' ? null : [b.p.x, b.p.y, b.p.z, b.yaw, 0]); continue; }
      const px = b.p.x, pz = b.p.z;
      b.v.y -= g * dt; b.p.addScaledVector(b.v, dt); b.yaw += b.spin * dt;
      // costado de la mesa: rebota en vez de atravesarla
      const inT = (x, z) => x > TABLE.x0 - b.hw * 0.5 && x < TABLE.x1 + b.hw * 0.5 && z > TABLE.z0 - b.hw * 0.5 && z < TABLE.z1 + b.hw * 0.5;
      if (b.p.y - b.h / 2 < TABLE.y - 0.01 && inT(b.p.x, b.p.z) && !inT(px, pz)) { b.p.x = px; b.p.z = pz; b.v.x *= -0.3; b.v.z *= -0.3; }
      b.p.x = clamp(b.p.x, ROOM.x0 + 0.15, 0.7); b.p.z = clamp(b.p.z, -1.15, 1.6);
      const ground = hmMax(b.p.x, b.p.z, b.hw * 0.8, b.hd * 0.8, b.yaw);
      const tiltNow = b.tilt * clamp((b.p.y - b.h / 2 - ground.m) / 0.45);
      if (b.p.y - b.h / 2 <= ground.m) {
        if (firstHit === null && b.it) firstHit = tt;
        if (b.it && b.it.KD.brk) {                                   // se rompe: fragmentos
          b.state = 'gone'; b.track.push(null);
          const ns = b.it.kind === 'plate' ? 10 : 8;
          for (let s = 0; s < ns; s++) {
            const a = r() * Math.PI * 2, sp = 0.35 + 1.1 * r();
            SHARDS.push({ p: V3(b.p.x, ground.m + 0.02, b.p.z), v: V3(Math.cos(a) * sp + b.v.x * 0.25, 0.6 + 1.0 * r(), Math.sin(a) * sp + b.v.z * 0.25), tilt: 1.2, yaw: r() * 6.28, spin: (r() - 0.5) * 20, track: Array(step + 1).fill(null), t0: tt, state: 'fly', hw: 0.04, hd: 0.04, h: SHARD_T, geo: SHARD_GEO[Math.floor(r() * SHARD_GEO.length)], mat: b.it.kind === 'plate' && s % 2 === 0 ? dirtyM[0] : dirtyM[1] });
          }
          continue;
        }
        if (Math.abs(b.v.y) > 1.2 && !b.bounced) { b.p.y = ground.m + b.h / 2; b.v.y = -b.v.y * 0.25; b.v.x *= 0.5; b.v.z *= 0.5; b.spin *= 0.4; b.bounced = true; }
        else {                                                       // reposo plano: deposita su altura en el mapa
          const gm = hmMax(b.p.x, b.p.z, b.hw, b.hd, b.yaw);
          b.p.y = gm.m + b.h / 2; b.state = 'rest';
          const dep = b.it ? gm : hmMax(b.p.x, b.p.z, b.hw * 0.45, b.hd * 0.45, b.yaw);   // un fragmento solo cubre su centro
          for (const c of dep.cells) HM.a[c] = Math.max(HM.a[c], Math.min(gm.m + b.h, HM0[c] + 0.22));
        }
      }
      b.track.push([b.p.x, b.p.y, b.p.z, b.yaw, b.state === 'rest' ? 0 : tiltNow]);
    }
  }
  TOP = { t0, th: ths, dt, tDet, firstHit };
  return firstHit - t0;
}
function placeTower(t) {
  const g0 = K[0].g;
  if (t < TOP.tDet) {
    const th = t < TOP.t0 ? wobble(t) : TOP.th[Math.min(TOP.th.length - 1, Math.floor((t - TOP.t0) / TOP.dt))];
    for (const it of ITEMS) {
      const vis = t >= it.te; it.m.visible = vis;
      if (!vis) continue;
      const { p, q } = towerXform(it, th);
      p.y += 0.16 * (1 - easeIn(prog(t, it.te, it.te + 0.13)));     // cae sobre la cima y apoya justo encima
      it.m.position.copy(p); it.m.quaternion.copy(q);
    }
    SHARD_MESH.forEach((m) => { m.visible = false; });
    return;
  }
  const s = Math.floor((t - TOP.tDet) / TOP.dt);
  const set = (m, tr) => {
    if (!tr) { m.visible = false; return; }
    m.visible = true; m.position.set(tr[0], tr[1], tr[2]);
    m.quaternion.setFromAxisAngle(AXIS, tr[4]).multiply(_q.setFromAxisAngle(V3(0, 1, 0), tr[3]));
  };
  BODIES.forEach((b) => set(b.it.m, b.track[Math.min(b.track.length - 1, s)]));
  SHARDS.forEach((b, i) => set(SHARD_MESH[i], b.track[Math.min(b.track.length - 1, s)]));
}
let SHARD_MESH = [];
function buildShardMeshes() { SHARD_MESH = SHARDS.map((b) => { const m = new THREE.Mesh(b.geo, b.mat); m.visible = false; K[0].g.add(m); return m; }); }

// ------------------------------------------------------------------ vajilla de la derecha: plato que lleva, escurridor y taza
const R_PLATE = new THREE.Mesh(plateGeo, cleanM); K[1].g.add(R_PLATE);
const R_PLATE2 = new THREE.Mesh(plateGeo, cleanM); K[1].g.add(R_PLATE2);
const RACK_PLATES = [0, 1, 2].map((i) => { const m = new THREE.Mesh(plateGeo, cleanM); m.rotation.z = Math.PI / 2; m.position.set(RACK_X - 0.08 + i * 0.08, COUNTER.y + 0.13, -1.56); K[1].g.add(m); return m; });
const CUP = new THREE.Group(); { cyl(CUP, stdM('#e8d8b8', { roughness: 0.3, emissive: col('#ff9a40'), emissiveIntensity: 0.05 }), 0, 0, 0.1, 0, 0.045, 0.05); const h = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 16), stdM('#e8d8b8')); h.position.set(-0.05, 0.05, 0); CUP.add(h); cyl(CUP, stdM('#3a1e0e'), 0, 0.085, 0.092, 0, 0.042); } K[1].g.add(CUP);
const L_PLATE = new THREE.Mesh(plateGeo, dirtyM); K[0].g.add(L_PLATE);   // el plato del día 1 que empuja a la torre
const CUP_REST = V3(-0.1, TABLE.y, -0.4);
frontOf(CUP); frontOf(R_PLATE);

// plato en lavado: bajo el grifo; en 1.55-1.8 y 9.6-10.0 viaja al escurridor
const RACK_SLOT = (i) => V3(RACK_X - 0.16 + i * 0.08, COUNTER.y + 0.13, -1.56);
function washPlate(t) {
  const base = V3(SINK_X + 0.04 + 0.01 * Math.sin(t * 12), COUNTER.y + 0.1, -1.36);
  const seg = t < 5 ? [1.42, 1.8, 0] : [9.42, 10.0, 3];
  if (t < seg[0] || (t >= 1.8 && t < 9.42)) return base;
  const u = easeInOut(prog(t, seg[0], seg[1])), d = RACK_SLOT(seg[2]);
  return V3(lerp(base.x, d.x, u), lerp(base.y, d.y, u) + 0.08 * Math.sin(Math.PI * u), lerp(base.z, d.z, u));
}
const WATER = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 1, 8), new THREE.MeshBasicMaterial({ color: col('#cfe6ff'), transparent: true, opacity: 0.55, toneMapped: false })); K[1].g.add(WATER);
// la taza y los platos en mano se dibujan DESPUÉS del plano del personaje (quedan delante de la mano)
function frontOf(o) { o.traverse((m) => { if (!m.isMesh) return; m.renderOrder = 10; (Array.isArray(m.material) ? m.material : [m.material]).forEach((q) => { q.transparent = true; }); }); }
// ------------------------------------------------------------------ personajes
const HIP_SIT = (x) => V3(x, CHAIR.seat + 0.05, CHAIR.z);
const X_SINK = SINK_X - 0.36, Z_FRONT = -0.08, LX0 = 0.02;
function leftAt(t) {
  const r = { ik: [], leg: [], fs: -1, k: 0 };
  if (t < 6.2) {
    r.hipMode = true; r.anchor = LW(0, CHAIR.x - 0.02, CHAIR.seat + 0.05, CHAIR.z);
    let p;
    if (t < 1.3) {                                                  // come y empuja el plato hacia la pila
      p = { ...PS.sit }; const ch = Math.sin(t * 7) * 0.5 + 0.5;
      r.ik.push({ side: 'r', target: t < 1.0 ? LW(0, -0.05 + 0.02 * ch, TABLE.y + 0.05 + 0.25 * ch * (t < 1 ? 1 : 0), CHAIR.z) : LW(0, lerp(0.04, TB.x + 0.13, smooth(prog(t, 1.0, 1.25))), TABLE.y + 0.04, CHAIR.z), amt: 1 });
    } else {
      const u = smooth(prog(t, 1.3, 1.6));
      p = mix(PS.sit, PS.phone, u);
      for (const t0 of EV.phone) { const d = t - t0; if (d > 0 && d < 0.6) p.head -= 10 * Math.sin(Math.PI * d / 0.6); }   // levanta la mirada un instante
      p.lean += 4 * smooth(prog(t, 2, 6));
    }
    r.pose = breathe(p, t, 0.8); return r;
  }
  r.hipMode = false;
  if (t < 6.5) {                                                    // se levanta
    const u = easeInOut(prog(t, 6.2, 6.5));
    r.anchor = LW(0, lerp(CHAIR.x, LX0, u), 0, lerp(CHAIR.z, Z_FRONT, u));   // se pone de pie DELANTE de la silla (sin atravesarla)
    r.pose = mix({ ...PS.sit, lean: 30 }, PS.stand, u); r.fromSit = 1 - u; return r;
  }
  if (t < 6.85) {                                                   // de puntillas: pone el último plato en la cima
    const u = smooth(prog(t, 6.5, 6.62)) * (1 - smooth(prog(t, 6.75, 6.85)));
    r.anchor = LW(0, LX0, 0.04 * u, Z_FRONT);
    r.pose = { ...PS.stand, head: -30 * u - 4, lean: -4 * u };
    const tip = towerXform(ITEMS[ITEMS.length - 1], wobble(t)).p;
    r.ik.push({ side: 'r', target: V3(OX[0] + tip.x + 0.05, tip.y, tip.z), amt: u }, { side: 'l', target: V3(OX[0] + tip.x + 0.12, tip.y - 0.12, tip.z), amt: u * 0.7 });
    return r;
  }
  if (t < 7.6) {                                                    // retrocede un paso mirando arriba, brazos en guardia
    const u = easeOut(prog(t, 6.85, 7.25)), x = LX0 + 0.2 * u;
    r.anchor = LW(0, x, 0, Z_FRONT);
    const p = walk(PS.stand, walkPh(0.2 * u) + Math.PI, 14 * Math.sin(Math.PI * prog(t, 6.85, 7.25)), 1.2, 0.2);
    p.head = -26; p.lean = -6; p.ua_l = 120; p.fa_l = 40; p.ua_r = 130; p.fa_r = 30;
    r.pose = p; return r;
  }
  r.anchor = LW(0, LX0 + 0.2, 0, Z_FRONT);
  const c = smooth(prog(t, 7.6, 7.8)) * (1 - smooth(prog(t, 8.6, 9.2)));
  let p = mix(PS.head, PS.cower, c);
  if (t > 8.8) { const s = Math.sin(t * 15) * 0.8 + Math.sin(t * 23) * 0.5; p.lean += s; p.head += 6 + s + 4 * Math.sin(t * 1.1); }   // abrumado: tiembla agarrándose la cabeza
  r.pose = breathe(p, t, 1.2); r.shake = 1;
  return r;
}
const Z_SINK = -1.02, X_RACK = 1.0;
// posición junto al fregadero: lava en X_SINK; da un paso lateral al escurridor para dejar el plato
// lleva el plato al escurridor caminando de lado junto a él, y vuelve
const CARRY = [[1.42, 1.8], [9.42, 10.0]], BACK = [1.8, 1.98];
const SIDE = CARRY.concat([BACK]);
function sinkX(t) {
  for (const [a, b] of CARRY) if (t >= a && t < b + 1e-6) return Math.max(X_SINK, washPlate(t).x - 0.36);
  if (t >= BACK[0] && t < BACK[1]) return lerp(washPlate(1.8).x - 0.36, X_SINK, easeInOut(prog(t, BACK[0], BACK[1])));
  if (t >= 10.0) return washPlate(10.0).x - 0.36;
  return X_SINK;
}
const X_END = () => washPlate(10.0).x - 0.36;
// trayectos: de pie delante de la silla (Z_FRONT) y rodeándola; primero x y luego z (ida), al revés a la vuelta
const R_WALK = [[0.5, 1.0, CHAIR.x, X_SINK, 1, Z_FRONT, Z_SINK, 1], [10.0, 10.8, 1.17, CHAIR.x, -1, Z_SINK, Z_FRONT, -1]];
const SIT_BACK = 10.95;
function walkXZ(u, x0, x1, z0, z1, m) {
  const ux = m > 0 ? smooth(prog(u, 0, 0.6)) : smooth(prog(u, 0.4, 1)), uz = m > 0 ? smooth(prog(u, 0.35, 1)) : smooth(prog(u, 0, 0.65));
  return [lerp(x0, x1, ux), lerp(z0, z1, uz)];
}
function rightAt(t) {
  const r = { ik: [], leg: [], fs: -1, k: 1 };
  const sitting = t < 0.5 || t >= SIT_BACK;
  if (sitting) {
    r.hipMode = true; r.anchor = LW(1, CHAIR.x - 0.02, CHAIR.seat + 0.05, CHAIR.z);
    if (t < 0.5) { const ch = Math.sin(t * 8) * 0.5 + 0.5; r.pose = { ...PS.sit }; r.ik.push({ side: 'r', target: LW(1, -0.05, TABLE.y + 0.05 + 0.2 * ch, CHAIR.z), amt: 1 }); return r; }
    const sip = smooth(prog(t, EV.sip - 0.35, EV.sip)) * (1 - smooth(prog(t, EV.sip + 0.9, EV.sip + 1.3)));
    const p = mix(PS.sit, PS.sitCup, smooth(prog(t, SIT_BACK, SIT_BACK + 0.4)));
    p.head += -12 * sip + 4 * beatPulse(t);
    r.pose = breathe(p, t, 1.0);
    const hold = smooth(prog(t, SIT_BACK + 0.15, SIT_BACK + 0.5));
    r.cup = { hold, sip };
    // la mano toma la taza de la mesa, la sostiene frente al pecho y la lleva a la boca al sorber
    const hx = CHAIR.x - 0.02, hy = CHAIR.seat + 0.05;
    const rest = V3(CUP_REST.x + 0.02, CUP_REST.y + 0.06, CHAIR.z), chest = V3(hx - 0.3, hy + 0.36, CHAIR.z), mouth = V3(hx - 0.2, hy + 0.6, CHAIR.z);
    const tg = rest.clone().lerp(chest, hold).lerp(mouth, sip * 0.9);
    r.ik.push({ side: 'r', target: LW(1, tg.x, tg.y, tg.z), amt: 1 });
    return r;
  }
  r.hipMode = false;
  for (const [a, b, x0, x1, f, z0, z1, m] of R_WALK) {
    if (t >= a - 0.25 && t < b + 0.15) {
      if (t < a) {
        if (a > 1) break;                                            // el 2.º trayecto arranca desde el escurridor (sigue fregando hasta a)
        const u = easeInOut(prog(t, a - 0.25, a)); r.anchor = LW(1, x0, 0, lerp(CHAIR.z, z0, u)); r.fs = -1; r.pose = mix({ ...PS.sit, lean: 30 }, PS.stand, u); r.fromSit = 1 - u; r.carry = 1; return r;
      }
      const u = clamp((t - a) / (b - a)), [x, z] = walkXZ(u, x0, x1, z0, z1, m);
      r.anchor = LW(1, x, 0, z); r.fs = f;
      if (t >= b) { if (f < 0) r.anchor = LW(1, x1, 0, lerp(z1, CHAIR.z, smooth(prog(t, b, b + 0.15)))); r.pose = mix(PS.stand, f < 0 ? { ...PS.sit, lean: 30 } : PS.wash, smooth(prog(t, b, b + 0.15))); r.fromSit = f < 0 ? smooth(prog(t, b, b + 0.15)) : 0; r.carry = 1; return r; }
      r.pose = walk(PS.walk, walkPh(u * (Math.abs(x1 - x0) + Math.abs(z1 - z0))), 20 * Math.sin(Math.PI * u) ** 0.5, 1.25, f > 0 ? 0.3 : 0.9);
      if (f > 0) { r.pose.ua_r = 40; r.pose.fa_r = 60; r.carry = 1; }
      return r;
    }
  }
  // en el fregadero: lava (de cara a +x); pasos laterales al escurridor
  const x = sinkX(t), moving = SIDE.some(([a, b]) => t >= a && t < b);
  r.anchor = LW(1, x, 0, Z_SINK); r.fs = 1;
  let p = { ...PS.wash };
  if (moving) { const sd = SIDE.find(([a, b]) => t >= a && t < b); const u = prog(t, sd[0], sd[1]); p = walk(p, walkPh(Math.abs(x - sinkX(sd[0]))), 12 * Math.sin(Math.PI * u), 1.1, 0); }
  const scrub = Math.sin(t * 12);
  const pc = washPlate(t);                                          // las manos sujetan y frotan el plato bajo el grifo
  const carry = CARRY.some(([a, b]) => t >= a && t < b + 1e-6) || t >= 10.0;
  if (t >= BACK[0] && t < BACK[1]) { /* vuelve al fregadero con las manos libres */ }
  else if (carry) r.ik.push({ side: 'l', target: LW(1, pc.x - 0.1, pc.y, pc.z), amt: 1 }, { side: 'r', target: LW(1, pc.x + 0.08, pc.y + 0.01, pc.z), amt: 1 });
  else r.ik.push({ side: 'l', target: LW(1, pc.x - 0.12, pc.y, pc.z), amt: 1 }, { side: 'r', target: LW(1, pc.x + 0.06 + 0.05 * scrub, pc.y + 0.04, pc.z + 0.02), amt: 1 });
  p.head += 3 * Math.sin(t * 3); r.pose = breathe(p, t, 0.8); r.washing = 1;
  return r;
}

// ------------------------------------------------------------------ plano del personaje
const _fwd = V3(0, 0, 0), _ray = new THREE.Ray(), _pln = new THREE.Plane(), _hit = V3(0, 0, 0), _inv = new THREE.Matrix4();
function placePlane(pl, center) { pl.center = center.clone(); pl.m.position.copy(center); pl.m.quaternion.copy(camera.quaternion); pl.m.updateMatrixWorld(true); }
function toPl(pl, w) {
  _ray.origin.copy(camera.position); _ray.direction.copy(w).sub(camera.position).normalize();
  _pln.setFromNormalAndCoplanarPoint(camera.getWorldDirection(_fwd).clone().negate(), pl.center);
  if (!_ray.intersectPlane(_pln, _hit)) _hit.copy(w);
  const l = _hit.clone().applyMatrix4(_inv.copy(pl.m.matrixWorld).invert());
  return [(l.x / pl.SZ + 0.5) * pl.CW, (0.5 - l.y / pl.SZ) * pl.CW];
}
function plWorld(pl, q, zTarget) {
  const l = V3((q[0] / pl.CW - 0.5) * pl.SZ, (0.5 - q[1] / pl.CW) * pl.SZ, 0).applyMatrix4(pl.m.matrixWorld);
  const d = l.clone().sub(camera.position); const s = (zTarget - camera.position.z) / d.z;
  return camera.position.clone().add(d.multiplyScalar(s));
}
function contactShadow(J) {
  const k = J.k0, y = Math.max(J.ft_l[1], J.ft_r[1]) + 4 * k, x = (J.ft_l[0] + J.ft_r[0]) / 2, rx = 46 * k + Math.abs(J.ft_l[0] - J.ft_r[0]) / 2;
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.16);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
}
function drawActor(pl, act, fr, seed, style) {
  const c0 = act.anchor.clone().add(V3(0, act.hipMode ? 0.3 : 0.9, 0)), dir = camera.position.clone().sub(c0).normalize();
  placePlane(pl, c0.add(dir.multiplyScalar(act.pull ?? 0.75)));
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  const dA = camera.position.distanceTo(act.anchor), dP = camera.position.distanceTo(pl.center);
  const kk = pl.PXM * MPU * (dP / Math.max(0.01, dA));
  const ik = (act.ik || []).filter((q) => q.amt > 0.001).map((q) => ({ side: q.side, amt: q.amt, target: toPl(pl, q.target) }));
  const pre = (J) => { if (!act.hipMode) contactShadow(J); };
  ctx.save();
  const J = drawStick(toPl(pl, act.anchor.clone().add(V3(0, act.hipMode ? 0 : 0.012, 0))), kk, act.pose, { seed: seed + fr * 7, facing: act.fs, ik, anchorHip: !!act.hipMode, cracks: act.g || 0, dark: act.dark || 0, pre, ...style });
  ctx.restore();
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  J.world = (q) => plWorld(pl, q, act.anchor.z);
  return J;
}
const face = (o) => (J, k, f) => {
  const hr = SEG.head * k, hx = J.head[0], hy = J.head[1], ink = o.ink || '#120904';
  ctx.save(); ctx.lineCap = 'round';
  ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(hx + f * hr * 0.42, hy - hr * 0.12, hr * 0.085, hr * (o.closed ? 0.03 : o.wide ? 0.16 : 0.12), 0, 0, Math.PI * 2); ctx.fill();
  if (o.brow) { ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.08; ctx.beginPath(); ctx.moveTo(hx + f * hr * 0.22, hy - hr * 0.44 - o.brow * hr * 0.04); ctx.lineTo(hx + f * hr * 0.62, hy - hr * 0.3 + o.brow * hr * 0.06); ctx.stroke(); }
  ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.09;
  const mx = hx + f * hr * 0.5, my = hy + hr * 0.36;
  if (o.open) { ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(mx, my, hr * 0.08, hr * 0.12 * o.open, 0, 0, Math.PI * 2); ctx.fill(); }
  else { const sm = o.smile ?? 0, w = hr * 0.22, bend = hr * 0.16 * sm; ctx.beginPath(); ctx.moveTo(mx - f * w, my - bend * 0.2); ctx.quadraticCurveTo(mx, my + bend, mx + f * w, my - bend * 0.9); ctx.stroke(); }
  ctx.restore();
  if (o.phone > 0.01) {                                             // celular azul brillante entre las manos
    const px = (J.ha_l[0] + J.ha_r[0]) / 2, py = (J.ha_l[1] + J.ha_r[1]) / 2 - hr * 0.2, w = hr * 0.5, h = hr * 0.85;
    ctx.save(); ctx.globalAlpha = o.phone; ctx.translate(px, py); ctx.rotate(f * 0.35);
    ctx.shadowColor = 'rgba(90,170,255,0.95)'; ctx.shadowBlur = hr * 1.2; ctx.fillStyle = '#0b1220'; rrect(ctx, -w / 2, -h / 2, w, h, w * 0.18); ctx.fill();
    ctx.shadowBlur = hr * 0.6; ctx.fillStyle = '#8ad0ff'; rrect(ctx, -w / 2 + w * 0.1, -h / 2 + h * 0.08, w * 0.8, h * 0.84, w * 0.1); ctx.fill();
    ctx.restore();
  }
};

// ------------------------------------------------------------------ cielo de la ventana (días pasando)
function skyCols(k, t) {
  if (t >= T.DROP - 0.1) {
    if (k === 0) return ['#05070e', '#0c1424', '#1a2238', 0, 0.9];
    const d = smooth(prog(t, 8.4, 12));
    return [lerpC('#1a1430', '#ffb060', d), lerpC('#3a2440', '#ffd090', d), lerpC('#6a3a3a', '#fff0c0', d), 0.25 + 0.5 * d, 0];
  }
  const f = dayPhase(t), day = Math.sin(Math.PI * clamp(f * 1.15)), night = 1 - day;
  const top = lerpC('#060912', '#4a7ac8', day), mid = lerpC('#0c1426', '#8ab4e8', day), low = lerpC('#1a2034', f > 0.6 ? '#ffb070' : '#d8e8ff', day);
  return [top, mid, low, f, night];
}
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(k, t) {
  const R = K[k], g = R.sky.g, [a, b, c, sun, night] = skyCols(k, t);
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, a); gr.addColorStop(0.55, b); gr.addColorStop(1, c);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
  if (night > 0.3) { const r = mulberry32(5); g.fillStyle = `rgba(255,255,255,${0.6 * night})`; for (let i = 0; i < 40; i++) g.fillRect(r() * 128, r() * 150, 1.2, 1.2); g.fillStyle = `rgba(235,240,255,${night})`; g.beginPath(); g.arc(90, 60, 7, 0, 7); g.fill(); }
  if (night < 0.7 || (k === 1 && t >= T.DROP)) {
    const sy = k === 1 && t >= T.DROP ? lerp(240, 150, smooth(prog(t, 8.4, 14))) : 230 - 180 * Math.sin(Math.PI * clamp(sun));
    const sx = k === 1 && t >= T.DROP ? 64 : 20 + 90 * clamp(sun);
    const sg = g.createRadialGradient(sx, sy, 0, sx, sy, 40); sg.addColorStop(0, 'rgba(255,245,210,1)'); sg.addColorStop(0.25, 'rgba(255,220,150,0.8)'); sg.addColorStop(1, 'rgba(255,190,110,0)');
    g.fillStyle = sg; g.fillRect(0, 0, 128, 256);
  }
  R.sky.t.needsUpdate = true;
  R.city.forEach((m, i) => { if (i % 7 !== 0) m.color.set(night > 0.4 ? '#ffcf80' : '#2a2c34'); else m.color.set(night > 0.4 ? '#0c0e14' : '#4a5468'); });
  return { night, day: 1 - night };
}

// ------------------------------------------------------------------ cámaras
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
function camAt(k, t) {
  const push = smooth(prog(t, 0, 7.6)), out = easeInOut(prog(t, T.FREE, T.END));
  // izquierda: torre + personaje; derecha: silla <-> fregadero, y tras sentarse gira hacia la ventana dorada
  const win = k === 1 ? smooth(prog(t, 10.2, 12.5)) : 0;
  const tx = k === 0 ? -0.14 - 0.06 * smooth(prog(t, 7.6, 9)) : lerp(lerp(0.45, 0.88, smooth(prog(t, 0.4, 1.5))), -0.05, win);
  const pos = V3(tx + (k === 0 ? 0.25 : 0.15), 1.45 - 0.08 * push + 0.2 * out, 4.9 + (k === 0 ? 0.35 : 0) - 0.4 * push + 1.4 * out);
  const tgt = V3(tx, 1.3 + 0.05 * out, -1.0);
  pos.x += OX[k]; tgt.x += OX[k];
  return { pos, tgt, fov: 58 };
}
function applyCam(cam, c, t, k) {
  cam.position.copy(c.pos); cam.position.x += n1(t + k * 3) * 0.03; cam.position.y += n2(t + k * 3) * 0.03;
  if (k === 0) { const sh = 0.07 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.18) : 0) + 0.006 * smooth(prog(t, 6.8, 7.7)); cam.position.x += sh * Math.sin(t * 91); cam.position.y += sh * Math.cos(t * 77); }
  const punch = 0.01 * beatPulse(t) * (k === 1 ? 1 : 0);
  cam.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  cam.updateProjectionMatrix(); cam.lookAt(c.tgt); cam.updateMatrixWorld();
  const sc = H / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
  for (const p of [dustPts, steamPts, goldPts]) p.material.uniforms.scale.value = sc;
}

// ------------------------------------------------------------------ luces por panel
const WARM = (t) => smooth(prog(t, 8.2, 11.5));
function setLights(k, t, kp, sky) {
  const R = K[k], o = K[1 - k];
  const cold = k === 0 ? smooth(prog(t, 1.4, 7.5)) : 0, dead = k === 0 && t >= T.DROP ? 1 : 0, w = k === 1 ? WARM(t) : 0;
  hemi.intensity = k === 0 ? lerp(0.6, 0.38, cold) : lerp(0.6, 0.85, w); hemi.color.set(k === 0 ? '#8a9cc8' : lerpC('#9aa8c8', '#ffd2a0', w));
  rimL.intensity = k === 0 ? 1.5 : lerp(1.1, 0.5, w); rimL.color.set(k === 0 ? '#b8d4ff' : '#c8d8ff');
  keyL.intensity = k === 0 ? lerp(0.5, 0.25, cold) : 0.55;
  sunL.intensity = k === 1 ? 2.4 * w : 0; sunL.position.set(OX[k] - 1.2, 2.6, -6); sunL.target.position.set(OX[k] + 0.2, 0.6, 0); sunL.target.updateMatrixWorld();
  R.lamp.intensity = k === 0 ? (dead ? 1.2 + 0.5 * Math.max(0, Math.sin(t * 37)) * (t < 9 ? 1 : 0) : lerp(6, 3.5, cold)) : 6 + 2 * w + 3 * kp;
  R.bulb.material.color.set(k === 0 && dead ? '#806850' : '#fff0d0');
  R.winL.intensity = 0.5 + 2.2 * sky.day + (k === 1 ? 3 * w : 0); R.winL.color.set(k === 1 && w > 0 ? '#ffc080' : (sky.day > 0.5 ? '#c8dcff' : '#6a80c8'));
  o.lamp.intensity = 0; o.winL.intensity = 0;
  scene.fog.color.set(k === 0 ? '#080a12' : lerpC('#0a0c12', '#2a1a10', w));
  R.hands[0].rotation.z = -t * 2.6; R.hands[1].rotation.z = -t * 31;
}
function setVis(k) {
  K.forEach((R, i) => { R.g.visible = i === k; });
  PL[0].m.visible = k === 0; PL[1].m.visible = k === 1;
  steamPts.visible = goldPts.visible = k === 1;
}
function glPass(k) {
  const x = k ? DIV[1] : 0;
  renderer.setScissorTest(true); renderer.setViewport(x, 0, PANEL_W, H); renderer.setScissor(x, 0, PANEL_W, H);
  renderer.render(scene, k ? camR : camL);
}

// ------------------------------------------------------------------ partículas
function dustAt(k, t, warm) {
  const L = K[k].lampPos;
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i], a = t * (0.05 + 0.08 * s.d) + s.a * 6.28;
    const x = L.x + (s.a - 0.5) * 1.6 + 0.1 * Math.sin(a), y = 0.3 + s.b * 2.2 + 0.05 * Math.sin(a * 1.3), z = -1.4 + s.c * 2.2;
    const c = warm ? [1, 0.8, 0.5] : [0.7, 0.8, 1];
    dustPts.set(i, x, y, z, c, (0.25 + 0.3 * s.e) * (warm ? 1 : 0.6), 0.012 + 0.012 * s.e);
  }
  dustPts.done();
}
function steamAt(t, cupW, on) {
  for (let i = 0; i < STEAM_N; i++) {
    const s = STS[i], life = 2.2, age = (t + s.a * life) % life, u = age / life;
    steamPts.set(i, cupW.x + 0.03 * Math.sin(age * 3 + s.b * 6) + 0.04 * u * (s.c - 0.5), cupW.y + 0.1 + 0.35 * u, cupW.z, [1, 0.95, 0.88], on * 0.28 * Math.sin(Math.PI * u), 0.05 + 0.1 * u);
  }
  steamPts.done();
}
function goldAt(t, kp, rack) {
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i];
    if (i < 70) {                                                   // destello del LISTO sobre el escurridor
      const age = t - EV.listo; if (age < 0 || age > 1.8) { goldPts.set(i, 0, -50, 0, [0, 0, 0], 0, 0); continue; }
      const a = s.a * 6.28, sp = 0.3 + 0.6 * s.b;
      goldPts.set(i, rack.x + Math.cos(a) * sp * age, rack.y + 0.15 + Math.sin(a) * sp * age * 0.8 + 0.2 * age, rack.z + 0.1, [1, 0.82, 0.45], 1.2 * (1 - age / 1.8), 0.02 + 0.02 * s.c);
    } else {                                                        // motas doradas en la luz de la ventana (amanecer)
      const w = WARM(t), a = t * 0.1 + s.a * 6.28;
      goldPts.set(i, OX[1] - 0.6 + (s.b - 0.5) * 1.4 + 0.08 * Math.sin(a), 0.4 + s.c * 1.8 + 0.06 * Math.cos(a * 1.3), -1.2 + s.d * 1.6, [1, 0.78, 0.4], w * (0.35 + 0.4 * kp) * (0.4 + 0.6 * s.e), 0.015 + 0.015 * s.e);
    }
  }
  goldPts.done();
}

// ------------------------------------------------------------------ 2D
function halo(x, y, r, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${Math.min(1, a)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function vignetteP(x0, w, a, rgb = '2,2,3') {
  const rg = ctx.createRadialGradient(x0 + w / 2, H * 0.5, w * 0.5, x0 + w / 2, H * 0.5, H * 0.62);
  rg.addColorStop(0, `rgba(${rgb},0)`); rg.addColorStop(1, `rgba(${rgb},${a})`);
  ctx.fillStyle = rg; ctx.fillRect(x0, 0, w, H);
}
function winRays(x, y, a, t) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const r = mulberry32(77);
  for (let i = 0; i < 8; i++) {
    const th = 1.05 + i * 0.07 + (r() - 0.5) * 0.04, wd = 0.02 + r() * 0.025, op = (0.05 + r() * 0.06) * (0.8 + 0.2 * Math.sin(t * 0.8 + i)), Lr = 1300;
    const g = ctx.createRadialGradient(x, y, 0, x, y, Lr);
    g.addColorStop(0, `rgba(255,196,120,${op * a})`); g.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(th - wd) * Lr, y + Math.sin(th - wd) * Lr); ctx.lineTo(x + Math.cos(th + wd) * Lr, y + Math.sin(th + wd) * Lr); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LABEL_BOXES = [];
function label(txt, x, y, a, rgb, size = 40, pop = 0, xmin = SAFE.left, xmax = W - SAFE.right) {
  if (a <= 0.01) return;
  ctx.save(); ctx.font = `800 ${size}px ${FONT}`; ctx.letterSpacing = '3px';
  const tw = ctx.measureText(txt).width, pw = tw + 44, ph = size + 26, s = 1 + 0.15 * pop;
  const cx = clamp(x, xmin + pw / 2, xmax - pw / 2), cy = clamp(y, SAFE.top + ph / 2, H - SAFE.bottom - ph / 2);
  LABEL_BOXES.push({ txt, x0: cx - pw / 2, x1: cx + pw / 2, y0: cy - ph / 2, y1: cy + ph / 2 });
  ctx.globalAlpha = a; ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(6,6,10,0.8)'; rrect(ctx, -pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
  ctx.strokeStyle = `rgba(${rgb},0.9)`; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = `rgba(${rgb},0.8)`; ctx.shadowBlur = 14;
  ctx.fillStyle = `rgb(${rgb})`; ctx.fillText(txt, 0, 2);
  ctx.restore();
}
function dayHud(t, kp) {
  const d = Math.min(10, dayAt(t)), t0 = EV.day[d - 1], pop = t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0;
  const w = 300, h = 104, x = W / 2 - w / 2, y = SAFE.top + 6;
  LABEL_BOXES.push({ txt: 'DIA', x0: x, x1: x + w, y0: y, y1: y + h });
  ctx.save();
  ctx.fillStyle = 'rgba(5,6,10,0.85)'; rrect(ctx, x, y, w, h, 24); ctx.fill();
  const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(150,195,255,0.95)'); g.addColorStop(1, 'rgba(255,200,110,0.95)');
  ctx.strokeStyle = g; ctx.lineWidth = 3; ctx.stroke();
  ctx.translate(W / 2, y + h / 2 + 2); ctx.scale(1 + 0.18 * pop, 1 + 0.18 * pop);
  ctx.font = `900 62px ${FONT}`; ctx.letterSpacing = '4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255,220,160,0.7)'; ctx.shadowBlur = 14 + 20 * pop; ctx.fillStyle = '#fff4e0';
  ctx.fillText(`DÍA ${d}`, 0, 0);
  ctx.restore();
  // 10 marcas de días bajo el contador
  ctx.save();
  for (let i = 0; i < 10; i++) { const on = i < d; ctx.fillStyle = on ? (i === 9 ? '#ff6a4a' : '#ffd08a') : 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(W / 2 - 108 + i * 24, y + h + 20, 6, 0, 7); ctx.fill(); }
  ctx.restore();
}
function drawDivider(t, kp) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(150,195,255,0.0)'); g.addColorStop(0.25, 'rgba(170,205,255,0.95)'); g.addColorStop(0.75, 'rgba(255,200,120,0.95)'); g.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.save(); ctx.fillStyle = '#020203'; ctx.fillRect(DIV[0], 0, DIV[1] - DIV[0], H);
  ctx.shadowColor = 'rgba(255,210,150,0.9)'; ctx.shadowBlur = 12 + 14 * kp; ctx.fillStyle = g; ctx.fillRect(DIV[0] + 1, 0, 2, H); ctx.restore();
}
const coldRim = { col: 'rgba(175,215,255,0.95)', dx: 1.5, dy: -1.6, wid: 1.9, blur: 5, a: 1 };
const goldRim = (dx) => ({ col: 'rgba(255,208,130,0.95)', dx, dy: -1.4, wid: 2.0, blur: 7, a: 1 });

// ------------------------------------------------------------------ render
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t), post = t >= T.DROP;
  LABEL_BOXES.length = 0;
  const scr = [{}, {}];
  for (const k of [0, 1]) {
    usePanel(k);
    const c = camAt(k, t);
    applyCam(k ? camR : camL, c, t, k);
    const sky = drawSky(k, t);
    setLights(k, t, kp, sky);
    setVis(k);
    dustAt(k, t, k === 1);
    if (k === 0) {
      placeTower(t);
      L_PLATE.visible = t < EV.stack[0];
      if (L_PLATE.visible) L_PLATE.position.set(lerp(-0.08, TB.x, smooth(prog(t, 1.0, 1.25))), TABLE.y + PLATE_H / 2, CHAIR.z);
      const A = leftAt(tq);
      const dead = t >= T.DROP;
      const J = drawActor(PL[0], A, fr, 3, { color: '#d4dcec', back: '#9aa4b8', ink: '#0b0e16', glow: 'rgba(120,170,255,0.45)', rim: coldRim, dark: 0.9,
        post: face({ ink: '#0b0e16', phone: tq > 1.4 && tq < 6.2 ? smooth(prog(tq, 1.4, 1.6)) : 0, wide: tq > 6.7 && tq < 9, open: tq > 7.7 && tq < 8.6 ? 0.8 : 0, brow: dead ? 1.5 : 0, smile: dead ? -0.9 : tq > 1.4 ? -0.1 : 0.1 }) });
      scr[0].phone = tq > 1.4 && tq < 6.2 ? [PANEL_X0 + 0, 0] : null;
      if (scr[0].phone) { const pp = J.world([(J.ha_l[0] + J.ha_r[0]) / 2, (J.ha_l[1] + J.ha_r[1]) / 2]); scr[0].phone = S(pp); }
      scr[0].head = S(J.world(J.head));
    } else {
      const B = rightAt(tq);
      B.g = post ? 1.0 + 0.5 * kp : 0.55 + 0.35 * smooth(prog(t, 0, 6.6));
      const J = drawActor(PL[1], B, fr, 1, { rim: goldRim(-1.5), glow: post ? 'rgba(255,190,100,0.5)' : 'rgba(255,180,90,0.32)', post: face({ smile: post ? 1 : 0.6, closed: B.cup && B.cup.sip > 0.5 }) });
      // plato que lleva / lava, plato al escurridor, taza
      const handW = J.world(J.ha_r);
      const rackPose = (m, d, u) => { m.position.copy(d); m.rotation.set(lerp(1.0, 0, u), 0, lerp(0, Math.PI / 2, u)); };
      R_PLATE.visible = true; R_PLATE.renderOrder = !B.washing && tq >= 0.25 && tq < 1.6 ? 10 : 0;
      if (tq < 0.25) { R_PLATE.position.set(-0.06, TABLE.y + PLATE_H / 2, CHAIR.z); R_PLATE.rotation.set(0, 0, 0); }
      else if (!B.washing && tq < 1.6) { R_PLATE.position.set(handW.x - OX[1], handW.y - 0.01, handW.z); R_PLATE.rotation.set(0.35, 0, 0); }
      else if (tq < 1.8) rackPose(R_PLATE, washPlate(tq), prog(tq, 1.42, 1.8));
      else rackPose(R_PLATE, RACK_SLOT(0), 1);
      R_PLATE2.visible = tq >= 1.8;                                   // el plato de cada día, bajo el grifo
      if (tq < 10.0) { rackPose(R_PLATE2, washPlate(tq), prog(tq, 9.42, 10.0)); if (tq < 9.42) R_PLATE2.rotation.z = 0.25 * Math.sin(t * 6); }
      else rackPose(R_PLATE2, RACK_SLOT(3), 1);
      const s2 = smooth(prog(tq, 1.8, 1.95)); R_PLATE2.scale.setScalar(Math.max(0.01, s2));
      RACK_PLATES.forEach((m, i) => { m.visible = i < 2; });
      // chorro de agua del grifo mientras friega
      const pc = washPlate(tq), wy0 = COUNTER.y + 0.29, wy1 = pc.y + 0.02;
      WATER.visible = !!B.washing && tq < 9.42 && !(tq > 1.42 && tq < 1.98);
      WATER.scale.y = Math.max(0.01, wy0 - wy1); WATER.position.set(SINK_X, (wy0 + wy1) / 2, -1.52);
      if (B.cup && B.cup.hold > 0.01) {
        const hw = J.world(J.ha_r), u = B.cup.hold;
        CUP.position.set(lerp(CUP_REST.x, hw.x - OX[1], u), lerp(CUP_REST.y, hw.y - 0.05, u), lerp(CUP_REST.z, hw.z, u));
        CUP.rotation.set(0, 0, 0.55 * B.cup.sip);
      } else { CUP.position.copy(CUP_REST); CUP.rotation.set(0, 0, 0); }
      CUP.visible = true;
      steamAt(t, V3(OX[1] + CUP.position.x, CUP.position.y, CUP.position.z), post ? 1 : 0.5);
      goldAt(t, kp, V3(OX[1] + RACK_X, COUNTER.y, -1.56));
      scr[1].head = S(J.world(J.head)); scr[1].rack = S(LW(1, RACK_X, COUNTER.y + 0.2, -1.56)); scr[1].sink = S(LW(1, SINK_X, COUNTER.y + 0.3, -1.4));
    }
    glPass(k);
    scr[k].win = S(WIN_C(k)); scr[k].lamp = S(K[k].lampPos); scr[k].tower = S(V3(TB.x, 2.0, TB.z));
  }
  renderer.setScissorTest(false);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  // ---- izquierda: DESPUÉS
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, PANEL_W, H); ctx.clip();
  halo(scr[0].lamp[0], scr[0].lamp[1], 170, '255,190,120', post ? 0.08 : 0.25);
  if (scr[0].phone) halo(scr[0].phone[0], scr[0].phone[1], 120, '90,160,255', 0.45 + 0.25 * pulseFrom(EV.phone, t, 0.2));
  const cold = smooth(prog(t, 1.4, 7.5));
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(${[lerp(220, 168, cold), lerp(220, 186, cold), lerp(230, 236, cold)].map(Math.round).join(',')})`; ctx.fillRect(0, 0, PANEL_W, H);
  ctx.globalCompositeOperation = 'source-over';
  const fl = t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.12) : 0;
  if (fl > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(200,220,255,${0.5 * fl})`; ctx.fillRect(0, 0, PANEL_W, H); ctx.restore(); }
  vignetteP(0, PANEL_W, post ? 0.78 : 0.6, '2,3,8');
  ctx.restore();
  // ---- derecha: AHORA
  ctx.save(); ctx.beginPath(); ctx.rect(DIV[1], 0, PANEL_W, H); ctx.clip();
  const w = WARM(t);
  halo(scr[1].lamp[0], scr[1].lamp[1], 200 + 60 * kp, '255,196,120', 0.3 + 0.2 * w + 0.2 * kp);
  if (scr[1].win[2] < 1) { halo(scr[1].win[0], scr[1].win[1], 300, '255,190,110', 0.1 + 0.35 * w); winRays(scr[1].win[0], scr[1].win[1], w, t); }
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(${[lerp(240, 255, w), lerp(228, 222, w), lerp(212, 180, w)].map(Math.round).join(',')})`; ctx.fillRect(DIV[1], 0, PANEL_W, H);
  ctx.globalCompositeOperation = 'source-over';
  if (t >= T.DROP && t < 8.4) { ctx.fillStyle = `rgba(0,0,0,${0.35 * Math.sin(Math.PI * prog(t, T.DROP, 8.4))})`; ctx.fillRect(DIV[1], 0, PANEL_W, H); }
  vignetteP(DIV[1], PANEL_W, post ? 0.42 : 0.5);
  ctx.restore();
  drawDivider(t, kp);
  // ---- HUD: DÍA + etiquetas
  dayHud(t, kp);
  label('DESPUÉS', PANEL_W / 2, SAFE.top + 168, 1, '150,195,255', 32, 0, SAFE.left, DIV[0] - 10);
  label('AHORA', DIV[1] + PANEL_W / 2, SAFE.top + 168, 1, '255,206,120', 32, 0, DIV[1] + 10, W - SAFE.right);
  const p2 = smooth(prog(t, 0.6, 0.75)) * (1 - smooth(prog(t, 1.75, 1.95)));
  label('2 MIN', scr[1].head[0], scr[1].head[1] - 120, p2, '255,206,120', 34, t > 0.6 ? Math.exp(-(t - 0.6) / 0.12) : 0, DIV[1] + 10, W - SAFE.right);
  const pl = smooth(prog(t, EV.listo, EV.listo + 0.12)) * (1 - smooth(prog(t, EV.listo + 0.8, EV.listo + 1.0)));
  label('LISTO', scr[1].rack[0], Math.min(scr[1].rack[1] - 110, scr[1].head[1] - 150), pl, '255,214,130', 38, t > EV.listo ? Math.exp(-(t - EV.listo) / 0.12) : 0, DIV[1] + 10, W - SAFE.right);
  const pg = smooth(prog(t, 9.0, 9.2));
  label('GANAS: 0', scr[0].head[0], scr[0].head[1] - 120, pg, '255,110,90', 32, 0, SAFE.left, DIV[0] - 10);
  // ---- textos (degradado oscuro detrás)
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.2, `rgba(4,4,6,${0.8 * a})`); g.addColorStop(0.8, `rgba(4,4,6,${0.8 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 4.25, 4.5)));
  band(SAFE.top + 210, SAFE.top + 330, aIntro);
  caption('UN "LUEGO" NO PESA HOY.', SAFE.top + 290, aIntro, '#e6eefb', 58);
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.14)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.14));
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  band(SAFE.top + 200, SAFE.top + 420, Math.max(a1, a2));
  caption('DOS MINUTOS HOY', SAFE.top + 285, a1, '#fff1d6', 60, pop(SH.txt1));
  caption('EVITAN UNA MONTAÑA MAÑANA.', SAFE.top + 368, a2, '#ffcf73', 60, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__labels = LABEL_BOXES.slice();
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop; T.FREE = EV.free;
  KICKS = SH.kicks.map((k) => k.t);
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  buildTower();
  // el vuelco empieza a tiempo para que el primer impacto caiga EXACTO en el CRASH (7.75 s)
  let t0 = 7.35;
  for (let i = 0; i < 4; i++) { const lag = simulateCrash(t0); t0 = T.DROP - lag; }
  simulateCrash(t0); buildShardMeshes();
  return { SH: { drop: SH.drop, topple: +TOP.t0.toFixed(3), hit: +TOP.firstHit.toFixed(3), shards: SHARDS.length } };
};
window.__dbg = () => ({ TOP, BODIES, SHARDS, ITEMS, R_PLATE, R_PLATE2, CUP, camR });
window.__ready = true;
