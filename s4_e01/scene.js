// S4 E01 (ES) - "EL ESPEJO NO MIENTE" - temporada 4, formato narrado cinematográfico, 100% original
// Dormitorio nocturno azul (lluvia en la ventana, reloj de pared, cama, espejo monolítico de pie). Se miente con excusas
// (CANSADO, NO ES EL MOMENTO, EL LUNES), camina de perfil al espejo y dentro del reflejo duda entre una cuesta luminosa y
// un sofá con la luz del celular: se deja caer. Grietas oscuras; en 40.5 s el oro kintsugi se enciende y en 42.0 s rompe
// el espejo (fragmentos 3D). El calendario se deshace en oro, nace el bloque DÍA 1, lo coloca en el suelo y, al
// "Levántate", camina de perfil por el umbral hacia un amanecer ámbar gigante. Subtítulos sincronizados con la voz.
// Three.js (escenas; 30 fps) + stickman 2D de tinta (12 fps).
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
scene.background = col('#05070c');
scene.fog = new THREE.FogExp2(col('#1a2232'), 0.022);
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 400);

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

function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// ------------------------------------------------------------------ cielo y sol
function skyCanvas() { const [c, g] = canvas(64, 512); const t = cvTex(c); return { c, g, t }; }
const SKY = skyCanvas();
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.MeshBasicMaterial({ map: SKY.t, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false }));
skyMesh.renderOrder = -10; scene.add(skyMesh);
const SUN = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dotTexture(0.12), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, color: col('#ffd8a0') }));
SUN.renderOrder = -5; scene.add(SUN);
function ridgeTex(seed, rough, peaks) {
  const [c, g] = canvas(2048, 512), r = mulberry32(seed);
  const oct = [[6, 0.5], [13, 0.25], [29, 0.12], [61, 0.06]].map(([n, a]) => ({ n, a: a * rough * 2.2, v: Array.from({ length: n + 2 }, () => r()) }));
  const val = (x) => oct.reduce((s, o) => { const f = x * o.n, i = Math.floor(f), u = f - i, e = u * u * (3 - 2 * u); return s + o.a * lerp(o.v[i], o.v[i + 1], e); }, 0);
  const pk = Array.from({ length: peaks }, () => [r(), 0.15 + 0.35 * r(), 0.05 + 0.07 * r()]);
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 512);
  for (let i = 0; i <= 512; i++) { const x = i / 512; let y = 0.22 + val(x) * 0.6; for (const [px, ph, pw] of pk) { const d = Math.abs(x - px) / pw; if (d < 1) y += ph * (1 - d * d) * (1 - d * 0.3); } g.lineTo(x * 2048, 512 - clamp(y, 0.05, 0.98) * 480); }
  g.lineTo(2048, 512); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const MOUNT = [[-110, 220, 11, 0.42, 7], [-160, 320, 23, 0.34, 5], [-230, 480, 37, 0.3, 4]].map(([z, w, seed, rough, pk], i) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.25), new THREE.MeshBasicMaterial({ map: ridgeTex(seed, rough, pk), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  m.position.set(8 - i * 10, -18 + w * 0.25 / 2 - i * 6, z); m.renderOrder = -4; scene.add(m); return m;
});


const mistTex = (() => {
  const [c, g] = canvas(512, 256), r = mulberry32(17);
  for (let i = 0; i < 90; i++) { const x = r() * 512, y = 70 + r() * 120, rr = 30 + r() * 70; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(255,255,255,${0.16 + r() * 0.16})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256); }
  const fade = g.createLinearGradient(0, 0, 0, 256); fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.25, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(0, 0, 512, 256);
  const fx = g.createLinearGradient(0, 0, 512, 0); fx.addColorStop(0, 'rgba(0,0,0,1)'); fx.addColorStop(0.12, 'rgba(0,0,0,0)'); fx.addColorStop(0.88, 'rgba(0,0,0,0)'); fx.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = fx; g.fillRect(0, 0, 512, 256);
  return new THREE.CanvasTexture(c);
})();

const CLOUD_N = 22, CLS = seeds(CLOUD_N, 61);
const cloudTex = (() => { const [c, g] = canvas(256, 128); const r = mulberry32(3); for (let i = 0; i < 26; i++) { const x = 30 + r() * 196, y = 40 + r() * 50, rr = 18 + r() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); } return new THREE.CanvasTexture(c); })();
const CLOUDS = CLS.map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.renderOrder = -3; scene.add(m); return m; });



const tiled = (tex, rx, ry) => { const t = tex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
const stoneM = (tex, rx, ry, c = '#9a9ca6') => stdM(c, { map: tiled(tex, rx, ry), roughness: 0.92, metalness: 0.02 });

// ------------------------------------------------------------------ medidas
const ZP = 0.3;                                                         // carril del protagonista (paso hacia el espejo y el umbral)
const ROOMZ = -2.2, ROOMX = [-6.4, 4.0], ROOMH = 3.2;
const BED = { x0: -5.0, x1: -2.6, z0: -2.15, z1: -0.75, top: 0.46 };
const SIT = { x: -2.92, z: -1.05 };                                     // borde de la cama (lado de los pies)
const MIR = { x: 1.75, z: -0.95, rot: -0.88, w: 1.16, h: 2.36, y0: 0.16 };   // espejo de pie, girado hacia él y la cámara
const MIR_N = V3(Math.sin(MIR.rot), 0, Math.cos(MIR.rot));               // normal del cristal
const MIR_X = V3(Math.cos(MIR.rot), 0, -Math.sin(MIR.rot));              // eje horizontal del cristal
const XM = V3(MIR.x, 0, MIR.z).add(MIR_N.clone().multiplyScalar(0.85));   // frente al espejo, sobre su normal (alcanza el cristal)
const XB = V3(MIR.x, 0, MIR.z).add(MIR_N.clone().multiplyScalar(1.25));   // paso atrás tras el golpe
const CAL = { x: 3.3, y: 1.6, z: ROOMZ + 0.025, w: 0.56, h: 0.7 };
const BLOCK = (() => { const c = V3(MIR.x, 0, MIR.z).add(MIR_N.clone().multiplyScalar(0.62)); return { x: c.x, z: c.z, s: 0.4 }; })();   // bloque DÍA 1 en el suelo
const DOORX = 4.0, DOORZ = [-0.5, 1.2], DOORH = 2.62;
const FX = 100;                                                         // la bifurcación (dentro del reflejo) vive lejos
const SOFA = { x0: FX - 3.55, x1: FX - 2.35, z0: -0.95, z1: -0.05, seat: 0.44 };
function forkGround(x) { return x >= FX - 1.4 ? 0 : -0.5 * smooth((FX - 1.4 - x) / 1.0); }

// ------------------------------------------------------------------ texturas
function woodTex() {
  const [c, g] = canvas(1024, 1024), r = mulberry32(5);
  for (let i = 0; i < 8; i++) {
    let y = -r() * 400;
    while (y < 1024) {
      const L = 260 + r() * 420, cc = col('#5a3e2a').offsetHSL((r() - 0.5) * 0.02, (r() - 0.5) * 0.08, (r() - 0.5) * 0.08);
      g.fillStyle = '#' + cc.getHexString(); g.fillRect(i * 128 + 2, y + 2, 124, L - 4);
      for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(${r() < 0.5 ? '20,10,4' : '255,220,180'},${0.05 + r() * 0.06})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const xx = i * 128 + 6 + r() * 116; g.moveTo(xx, y + r() * L); g.lineTo(xx + (r() - 0.5) * 6, y + r() * L); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(i * 128, y, 128, 3);
      y += L;
    }
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(i * 128, 0, 3, 1024);
  }
  return cvTex(c);
}
function wallTex() {
  const [c, g] = canvas(512, 512), r = mulberry32(9);
  g.fillStyle = '#26324a'; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(x, 0, 30, 512); }
  for (let i = 0; i < 160; i++) { const x = (i % 8) * 64 + 47, y = Math.floor(i / 8) * 26 + 10; g.fillStyle = 'rgba(190,210,255,0.06)'; g.beginPath(); g.ellipse(x, y, 5, 8, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.06})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 8, 2 + r() * 8); }
  return cvTex(c);
}
function stoneTex(seed, base) {
  const [c, g] = canvas(512, 512), r = mulberry32(seed);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) { const v = r(); g.fillStyle = `rgba(${v < 0.5 ? '0,0,0' : '255,240,220'},${r() * 0.08})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 7, 1 + r() * 7); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3; g.strokeRect(i * 128 + (j % 2) * 64, j * 128, 128, 128); }
  return cvTex(c);
}
function cityTex() {
  const [c, g] = canvas(2048, 1024), r = mulberry32(13);
  const sk = g.createLinearGradient(0, 0, 0, 1024); sk.addColorStop(0, '#0a1222'); sk.addColorStop(0.6, '#1c2a44'); sk.addColorStop(1, '#2a3550');
  g.fillStyle = sk; g.fillRect(0, 0, 2048, 1024);
  for (const [n, y0, hmax, shade] of [[26, 1024, 620, '#141c2c'], [34, 1024, 460, '#0e1420'], [40, 1024, 300, '#090d16']]) {
    let x = -20;
    for (let i = 0; i < n && x < 2048; i++) {
      const w = 40 + r() * 110, h = 80 + r() * hmax; g.fillStyle = shade; g.fillRect(x, y0 - h, w, h);
      for (let yy = y0 - h + 12; yy < y0 - 10; yy += 18) for (let xx = x + 6; xx < x + w - 8; xx += 14) if (r() < 0.22) { g.fillStyle = r() < 0.75 ? `rgba(255,${190 + r() * 40},${110 + r() * 50},${0.5 + r() * 0.5})` : 'rgba(170,200,255,0.7)'; g.fillRect(xx, yy, 7, 9); }
      x += w + r() * 12;
    }
  }
  return cvTex(c);
}
function blockTex(label) {
  const [c, g] = canvas(512, 512), r = mulberry32(31);
  g.fillStyle = '#5c5850'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,240,220'},${r() * 0.09})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 6, 1 + r() * 6); }
  // vetas de oro (kintsugi en la piedra)
  for (let k = 0; k < 4; k++) {
    let x = r() * 512, y = 0; g.beginPath(); g.moveTo(x, y);
    while (y < 512) { x += (r() - 0.5) * 70; y += 30 + r() * 40; g.lineTo(x, y); }
    g.strokeStyle = '#3a2a12'; g.lineWidth = 11; g.stroke(); g.strokeStyle = '#ffc860'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#fff2c8'; g.lineWidth = 1.5; g.stroke();
  }
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 502);
  if (label) {
    g.font = '900 150px "Inter", "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillText(label, 262, 266);
    g.fillStyle = '#ffd27a'; g.shadowColor = 'rgba(255,190,90,0.9)'; g.shadowBlur = 18; g.fillText(label, 256, 258);
  }
  return cvTex(c);
}
const T_WOOD = woodTex(), T_WALL = wallTex(), T_STONE = stoneTex(41, '#6a6460'), T_ROCK = stoneTex(43, '#2e3442'), T_CITY = cityTex();

// ------------------------------------------------------------------ dormitorio
const ROOM = new THREE.Group(); scene.add(ROOM);
const woodM = stdM('#ffffff', { map: tiled(T_WOOD, 3, 3), roughness: 0.55, metalness: 0.05 });
const wallM = stdM('#ffffff', { map: tiled(T_WALL, 6, 2), roughness: 0.9, metalness: 0 });
const trimM = stdM('#1a2230', { roughness: 0.6, metalness: 0.2 });
const darkWood = stdM('#3a2618', { roughness: 0.6 });
const cloth = (c) => stdM(c, { roughness: 0.95, metalness: 0 });
{
  const g = ROOM;
  box(g, woodM, ROOMX[0], DOORX, -0.06, 0, ROOMZ, 7.0);
  // pared del fondo con ventana (hueco x -3.75..-1.95, y 1.0..2.45)
  const WX = [-3.75, -1.95], WY = [1.0, 2.45];
  box(g, wallM, ROOMX[0], WX[0], 0, ROOMH, ROOMZ - 0.12, ROOMZ);
  box(g, wallM, WX[1], DOORX, 0, ROOMH, ROOMZ - 0.12, ROOMZ);
  box(g, wallM, WX[0], WX[1], 0, WY[0], ROOMZ - 0.12, ROOMZ);
  box(g, wallM, WX[0], WX[1], WY[1], ROOMH, ROOMZ - 0.12, ROOMZ);
  box(g, trimM, ROOMX[0], DOORX, 0, 0.12, ROOMZ, ROOMZ + 0.025);                       // rodapié
  // marco y cruz de la ventana
  for (const [a, b, c2, d] of [[WX[0] - 0.06, WX[1] + 0.06, WY[0] - 0.06, WY[0]], [WX[0] - 0.06, WX[1] + 0.06, WY[1], WY[1] + 0.06], [WX[0] - 0.06, WX[0], WY[0], WY[1]], [WX[1], WX[1] + 0.06, WY[0], WY[1]], [(WX[0] + WX[1]) / 2 - 0.025, (WX[0] + WX[1]) / 2 + 0.025, WY[0], WY[1]], [WX[0], WX[1], (WY[0] + WY[1]) / 2 - 0.02, (WY[0] + WY[1]) / 2 + 0.02]]) box(g, trimM, a, b, c2, d, ROOMZ - 0.08, ROOMZ + 0.04);
  box(g, trimM, WX[0] - 0.12, WX[1] + 0.12, WY[0] - 0.1, WY[0] - 0.05, ROOMZ, ROOMZ + 0.16);   // alféizar
  // cortinas
  for (const [x0, x1] of [[WX[0] - 0.42, WX[0] - 0.04], [WX[1] + 0.04, WX[1] + 0.42]]) {
    const geo = new THREE.PlaneGeometry(x1 - x0, 2.7, 24, 1); const P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) P.setZ(i, 0.04 * Math.sin(P.getX(i) * 38));
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo, cloth('#1c2846')); m.position.set((x0 + x1) / 2, 1.75, ROOMZ + 0.12); g.add(m);
  }
  box(g, trimM, WX[0] - 0.5, WX[1] + 0.5, 3.1, 3.13, ROOMZ + 0.04, ROOMZ + 0.2);
  // ciudad lluviosa detrás del cristal
  const city = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), basic(col('#ffffff'), { map: T_CITY, fog: false }));
  city.position.set(-2.8, 1.2, -9.5); g.add(city);
  // techo y pared izquierda
  box(g, stdM('#141a26', { roughness: 1 }), ROOMX[0], DOORX, ROOMH, ROOMH + 0.05, ROOMZ, 3.2);
  box(g, wallM, ROOMX[0] - 0.12, ROOMX[0], 0, ROOMH, ROOMZ, 3.2);
  // pared derecha con el umbral (puerta pesada que se abre tras el quiebre)
  box(g, wallM, DOORX, DOORX + 0.16, 0, ROOMH, ROOMZ, DOORZ[0] - 0.12);
  box(g, trimM, DOORX - 0.02, DOORX + 0.18, 0, DOORH + 0.12, DOORZ[0] - 0.12, DOORZ[0]);       // jamba trasera
  box(g, trimM, DOORX - 0.02, DOORX + 0.18, 0, DOORH + 0.12, DOORZ[1], DOORZ[1] + 0.12);       // jamba delantera
  box(g, wallM, DOORX, DOORX + 0.16, DOORH + 0.12, ROOMH, DOORZ[0] - 0.12, DOORZ[1] + 0.12);
  box(g, trimM, DOORX - 0.02, DOORX + 0.18, DOORH, DOORH + 0.12, DOORZ[0], DOORZ[1]);          // dintel
}
const doorTrim = trimM.clone();
const DOOR = (() => {
  const piv = new THREE.Group(); piv.position.set(DOORX + 0.08, 0, DOORZ[0] + 0.01); ROOM.add(piv);
  const dm = stdM('#202a3a', { roughness: 0.5, metalness: 0.3 });
  const W_ = DOORZ[1] - DOORZ[0] - 0.02;
  box(piv, dm, -0.04, 0.04, 0.01, DOORH - 0.01, 0, W_);
  for (const [a, b] of [[0.15, 1.15], [1.35, 2.45]]) box(piv, doorTrim, -0.055, 0.055, a, b, 0.14, W_ - 0.14);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), stdM('#c8a04a', { metalness: 0.9, roughness: 0.3 })); knob.position.set(-0.07, 1.05, W_ - 0.16); piv.add(knob);
  return piv;
})();
// cama, mesita y lámpara fría, estantería, alfombra, cuadro
{
  const g = ROOM;
  box(g, darkWood, BED.x0, BED.x1, 0.0, 0.32, BED.z0, BED.z1);
  box(g, darkWood, BED.x0 - 0.08, BED.x0, 0, 1.15, BED.z0, BED.z1);                     // cabecero
  box(g, cloth('#cfd6e4'), BED.x0 + 0.02, BED.x1 - 0.02, 0.32, BED.top - 0.04, BED.z0 + 0.02, BED.z1 - 0.02);   // colchón
  // manta arrugada (sólo sobre la parte de la almohada: el borde de los pies queda libre para sentarse)
  const bl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 1.44, 24, 1, 12), cloth('#2e3c5e'));
  { const P = bl.geometry.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) P.setY(i, P.getY(i) + 0.025 * Math.sin(P.getX(i) * 9) * Math.cos(P.getZ(i) * 7)); bl.geometry.computeVertexNormals(); }
  bl.position.set(BED.x0 + 0.85, BED.top - 0.02, (BED.z0 + BED.z1) / 2); g.add(bl);
  const pil = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.7, 4, 12), cloth('#e6ebf4')); pil.rotation.x = Math.PI / 2; pil.scale.set(1, 1, 0.55); pil.position.set(BED.x0 + 0.3, BED.top + 0.05, (BED.z0 + BED.z1) / 2); g.add(pil);
  box(g, darkWood, -5.75, -5.2, 0, 0.55, -2.15, -1.65);
  cyl(g, stdM('#9aa4b8', { metalness: 0.6, roughness: 0.3 }), -5.47, 0.55, 0.9, -1.9, 0.07, 0.03, 12);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.2, 18, 1, true), stdM('#cfe0ff', { side: THREE.DoubleSide, emissive: col('#9ab8ff'), emissiveIntensity: 0.6 })); shade.position.set(-5.47, 0.98, -1.9); g.add(shade);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), cloth('#1e2440')); rug.rotation.x = -Math.PI / 2; rug.position.set(-2.2, 0.004, -0.4); g.add(rug);
  // estantería con libros
  box(g, darkWood, -6.35, -5.95, 0, 2.2, -2.15, -1.25);
  const r = mulberry32(8);
  for (let s = 0; s < 4; s++) { box(g, darkWood, -6.33, -5.97, 0.4 + s * 0.48, 0.43 + s * 0.48, -2.13, -1.27); let z = -2.1; while (z < -1.35) { const w = 0.05 + r() * 0.05, h = 0.26 + r() * 0.14; box(g, stdM(['#6a2a2a', '#2a3a5a', '#7a6a3a', '#2a4a3a'][Math.floor(r() * 4)], { roughness: 0.8 }), -6.3, -6.0, 0.43 + s * 0.48, 0.43 + s * 0.48 + h, z, z + w); z += w + 0.01; } }
  // cuadro y póster
  box(g, trimM, -1.35, -0.45, 1.55, 1.6, ROOMZ, ROOMZ + 0.03);
}
const CLOCK = (() => {
  const g = new THREE.Group(); g.position.set(-0.9, 2.38, ROOMZ + 0.03); ROOM.add(g);
  const [c, cg] = canvas(512, 512); const tex = cvTex(c);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.27, 40), basic(col('#d8dce6'), { map: tex })); face.position.z = 0.04; g.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.03, 8, 40), stdM('#1a1e28', { metalness: 0.6, roughness: 0.4 })); rim.position.z = 0.03; g.add(rim);
  return { g, c, cg, tex };
})();
const CALENDAR = (() => {
  const [base, bg] = canvas(512, 640), r = mulberry32(19);
  bg.fillStyle = '#9cb2d4'; bg.fillRect(0, 0, 512, 640);
  bg.fillStyle = '#2a4a7a'; bg.fillRect(0, 0, 512, 150);
  bg.font = '900 64px "Inter", "DejaVu Sans", sans-serif'; bg.textAlign = 'center'; bg.textBaseline = 'middle'; bg.fillStyle = '#e8f0ff'; bg.fillText('ENERO', 256, 78);
  bg.font = '800 26px "Inter", "DejaVu Sans", sans-serif'; bg.fillStyle = '#2a3a58';
  ['L', 'M', 'X', 'J', 'V', 'S', 'D'].forEach((d, i) => bg.fillText(d, 50 + i * 69, 186));
  bg.font = '700 30px "Inter", "DejaVu Sans", sans-serif';
  for (let i = 0; i < 31; i++) { const cx = 50 + ((i + 2) % 7) * 69, cy = 236 + Math.floor((i + 2) / 7) * 76; bg.fillStyle = '#34465e'; bg.fillText(String(i + 1), cx, cy); if (i < 24) { bg.strokeStyle = 'rgba(160,40,40,0.75)'; bg.lineWidth = 4; bg.beginPath(); bg.moveTo(cx - 20, cy - 18); bg.lineTo(cx + 20, cy + 18); bg.moveTo(cx + 20, cy - 18); bg.lineTo(cx - 20, cy + 18); bg.stroke(); } }
  // "EL LUNES" rodeado una y otra vez
  for (let k = 0; k < 3; k++) { bg.strokeStyle = 'rgba(170,40,40,0.8)'; bg.lineWidth = 4; bg.beginPath(); bg.ellipse(50 + 2 * 69 - 69 * 2, 236 + 4 * 76, 32 + k * 4, 26 + k * 3, 0.1 * k, 0, 7); bg.stroke(); }
  for (let i = 0; i < 500; i++) { bg.fillStyle = `rgba(60,50,40,${r() * 0.12})`; bg.fillRect(r() * 512, r() * 640, 2 + r() * 10, 2 + r() * 10); }
  const [c, cg] = canvas(512, 640); const tex = cvTex(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(CAL.w, CAL.h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.9, emissive: col('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.12 }));
  m.position.set(CAL.x, CAL.y, CAL.z); ROOM.add(m);
  const nail = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), stdM('#888')); nail.position.set(CAL.x, CAL.y + CAL.h / 2 + 0.03, CAL.z + 0.01); ROOM.add(nail);
  const holes = seeds(260, 23);
  return { base, c, cg, tex, m, holes };
})();
// espejo monolítico de pie (marco 3D + cristal con textura viva: reflejo, grietas, luz)
const MIRROR = (() => {
  const g = new THREE.Group(); g.position.set(MIR.x, 0, MIR.z); g.rotation.y = MIR.rot; ROOM.add(g);
  const fm = stdM('#151b28', { roughness: 0.35, metalness: 0.7 });
  const hw = MIR.w / 2, y0 = MIR.y0, y1 = MIR.y0 + MIR.h, fw = 0.09;
  box(g, fm, -hw - fw, -hw, y0 - fw, y1 + fw, -0.06, 0.05); box(g, fm, hw, hw + fw, y0 - fw, y1 + fw, -0.06, 0.05);
  box(g, fm, -hw, hw, y0 - fw, y0, -0.06, 0.05); box(g, fm, -hw, hw, y1, y1 + fw, -0.06, 0.05);
  box(g, stdM('#0c1018', { roughness: 0.8 }), -hw, hw, y0, y1, -0.06, -0.03);              // trasera
  box(g, fm, -hw - 0.05, hw + 0.05, 0, y0 - fw, -0.22, 0.2);                                // peana
  const [c, cg] = canvas(768, 1536); const tex = cvTex(c);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(MIR.w, MIR.h), basic(col('#ffffff'), { map: tex, transparent: true }));
  glass.position.set(0, y0 + MIR.h / 2, 0.0); g.add(glass);
  const edge = new THREE.Mesh(new THREE.PlaneGeometry(MIR.w + 0.02, MIR.h + 0.02), basic(col('#9ec4ff'), { transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); edge.position.set(0, y0 + MIR.h / 2, -0.005); g.add(edge);
  g.updateMatrixWorld(true);
  return { g, c, cg, tex, glass, edge };
})();
const mirPoint = (u, v) => V3(MIR.x, MIR.y0 + MIR.h * (0.5 + v), MIR.z).add(MIR_X.clone().multiplyScalar(MIR.w * u));   // u,v en [-0.5,0.5]
// fragmentos de vidrio (estallido 3D en 42.0 s)
const SHARDS = (() => {
  const r = mulberry32(77), arr = [];
  const gm = new THREE.MeshStandardMaterial({ color: col('#cfe2ff'), metalness: 0.9, roughness: 0.08, emissive: col('#6a8ac0'), emissiveIntensity: 0.4, side: THREE.DoubleSide, transparent: true });
  for (let i = 0; i < 90; i++) {
    const s = 0.05 + r() * 0.16, sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.lineTo(s * (0.6 + r() * 0.6), s * (r() - 0.5) * 0.6); sh.lineTo(s * (r() - 0.2) * 0.8, s * (0.6 + r() * 0.6)); sh.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), gm.clone()); m.visible = false; ROOM.add(m);
    const u = r() - 0.5, v = r() - 0.5, p0 = mirPoint(u * 0.95, v * 0.95).add(MIR_N.clone().multiplyScalar(0.02));
    const out = 0.6 + 1.6 * r(), side = (u >= 0 ? 1 : -1) * (0.6 + 1.6 * Math.abs(u) * 2) * (0.6 + 0.6 * r());
    const vel = MIR_N.clone().multiplyScalar(out).add(MIR_X.clone().multiplyScalar(side)).add(V3(0, 0.8 + 2.2 * r() + 1.5 * v, 0));
    arr.push({ m, p0, vel, spin: [r() * 14 - 7, r() * 14 - 7, r() * 14 - 7], rest: r() * Math.PI, s, delay: r() * 0.06 });
  }
  return arr;
})();
// bloque DÍA 1 (piedra con vetas de oro)
const BLK = (() => {
  const side = stdM('#ffffff', { map: blockTex(null), roughness: 0.8, metalness: 0.1, emissive: col('#ffc060'), emissiveMap: blockTex(null), emissiveIntensity: 0.0 });
  const front = stdM('#ffffff', { map: blockTex('DÍA 1'), roughness: 0.75, metalness: 0.1, emissive: col('#ffffff'), emissiveMap: blockTex('DÍA 1'), emissiveIntensity: 0.18 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(BLOCK.s, BLOCK.s, BLOCK.s), [side, side, side, side, front, side]);
  m.visible = false; ROOM.add(m); return m;
})();

// ------------------------------------------------------------------ terraza al amanecer (detrás del umbral)
const TERR = new THREE.Group(); ROOM.add(TERR);
{
  const g = TERR, sm = stoneM(T_STONE, 10, 3, '#b8aca0');
  box(g, sm, DOORX, 40, -0.08, 0, -2.7, 14.0);
  // balaustrada al fondo
  const bm = stdM('#c8b8a4', { roughness: 0.85 });
  box(g, bm, DOORX + 0.2, 34, 0, 0.14, -2.62, -2.38); box(g, bm, DOORX + 0.2, 34, 0.98, 1.08, -2.66, -2.34);
  for (let x = DOORX + 0.35; x < 34; x += 0.32) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.84, 10), bm); b.position.set(x, 0.56, -2.5); g.add(b); }
  for (let x = DOORX + 2.5; x < 34; x += 4) { box(g, bm, x - 0.16, x + 0.16, 0, 1.25, -2.66, -2.34); const l = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), basic(col('#ffd690'))); l.position.set(x, 1.4, -2.5); g.add(l); }
  // macetas con plantas
  const r = mulberry32(51);
  for (let x = DOORX + 1.4; x < 30; x += 3.1) {
    cyl(g, stdM('#7a4a30', { roughness: 0.9 }), x, 0, 0.42, -1.95, 0.2, 0.25, 14);
    for (let k = 0; k < 7; k++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.16 + r() * 0.1, 8, 6), stdM('#2a4a2a', { roughness: 1 })); lf.position.set(x + (r() - 0.5) * 0.3, 0.55 + r() * 0.35, -1.95 + (r() - 0.5) * 0.3); g.add(lf); }
  }
}
// ciudad y colinas del amanecer (planos lejanos)
const DAWN_CITY = new THREE.Mesh(new THREE.PlaneGeometry(220, 55), basic(col('#ffffff'), { map: T_CITY, fog: false, transparent: true }));
DAWN_CITY.position.set(40, -12, -120); ROOM.add(DAWN_CITY);
const VSHEETS = [];
{
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 12), new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, opacity: 0.55, depthWrite: false, fog: false, toneMapped: false, color: col('#ffc08a') })); m.position.set(10 + i * 14, -6 + i * 0.4, -30 - i * 12); m.userData = { x: 10 + i * 14, d: 0.3 + i * 0.05 }; m.renderOrder = -2; ROOM.add(m); VSHEETS.push(m); }
}

// ------------------------------------------------------------------ la bifurcación (dentro del reflejo)
const FORK = new THREE.Group(); FORK.visible = false; scene.add(FORK);
{
  const g = FORK;
  const geo = new THREE.PlaneGeometry(26, 14, 120, 20); geo.rotateX(-Math.PI / 2);
  const P = geo.attributes.position, r = mulberry32(61);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) + FX - 2, z = P.getZ(i) - 2; P.setXYZ(i, x, forkGround(x) + (z < -2.5 ? 0.15 * Math.sin(x * 1.3) * Math.sin(z) : 0), z); }
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, stdM('#ffffff', { map: tiled(T_ROCK, 8, 5), roughness: 0.95 })));
  // camino claro en el cruce
  const path = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.9, 60, 1), stdM('#4a5468', { roughness: 0.9 })); path.rotation.x = -Math.PI / 2;
  { const Q = path.geometry.attributes.position; for (let i = 0; i < Q.count; i++) { const x = Q.getX(i) + FX - 1.5; Q.setZ(i, forkGround(x) + 0.006); } }
  path.position.set(FX - 1.5, 0, ZP); g.add(path);
  // la cuesta empinada y luminosa (arriba a la derecha)
  const slope = new THREE.PlaneGeometry(3.2, 4, 40, 16); slope.rotateX(-Math.PI / 2);
  const S2 = slope.attributes.position;
  for (let i = 0; i < S2.count; i++) { const x = S2.getX(i), z = S2.getZ(i); const u = clamp((x + 1.6) / 3.2); S2.setXYZ(i, FX + 0.6 + x + 1.6, 2.6 * u ** 1.3 + 0.08 * Math.sin(x * 5 + z * 3) * u, -0.9 + z); }
  slope.computeVertexNormals(); g.add(new THREE.Mesh(slope, stdM('#ffffff', { map: tiled(T_ROCK, 4, 3), roughness: 0.85, color: col('#a8b4cc'), emissive: col('#26324a'), emissiveIntensity: 0.5 })));
  for (let i = 0; i < 22; i++) { const u = r(), x = FX + 0.7 + u * 3.0, rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.1 + r() * 0.25, 0), stdM('#4a5468', { roughness: 0.9 })); rk.position.set(x, 2.6 * clamp((x - FX - 0.6) / 3.2) ** 1.3 + 0.08, -2.6 + r() * 2.6); rk.rotation.set(r() * 3, r() * 3, r() * 3); g.add(rk); }
  // escarpe que sube por detrás de la cuesta
  for (let i = 0; i < 9; i++) { const h = 3 + r() * 7; const m = new THREE.Mesh(new THREE.ConeGeometry(1.5 + r() * 2, h, 6), stdM('#1e2432', { roughness: 1 })); m.position.set(FX + 4 + i * 1.8, h / 2 - 0.5, -5 - r() * 4); g.add(m); }
  // cartel de dos flechas sin texto
  const pm = stdM('#3a3024', { roughness: 0.8 });
  box(g, pm, FX + 0.42, FX + 0.5, 0, 1.9, -0.65, -0.57);
  const arr = (y, dir, c) => { const s = new THREE.Shape(); s.moveTo(0, -0.1); s.lineTo(0.55, -0.1); s.lineTo(0.55, -0.16); s.lineTo(0.75, 0); s.lineTo(0.55, 0.16); s.lineTo(0.55, 0.1); s.lineTo(0, 0.1); s.closePath(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }), stdM(c, { roughness: 0.7 })); m.position.set(FX + 0.46, y, -0.6); m.rotation.z = dir > 0 ? 0.35 : Math.PI + 0.35; g.add(m); };
  arr(1.62, 1, '#c8d4e8'); arr(1.25, -1, '#4a5a7a');
  // sofá cómodo (abajo a la izquierda), con el respaldo hacia -x
  const fab = stdM('#3a4a78', { roughness: 0.95 }), fabD = stdM('#26325a', { roughness: 0.95 }), gy = -0.5;
  box(g, fabD, SOFA.x0, SOFA.x1, gy, gy + SOFA.seat - 0.12, SOFA.z0, SOFA.z1);
  box(g, fab, SOFA.x0 + 0.18, SOFA.x1, gy + SOFA.seat - 0.12, gy + SOFA.seat, SOFA.z0 + 0.14, SOFA.z1 - 0.14);
  box(g, fab, SOFA.x0, SOFA.x0 + 0.2, gy + SOFA.seat - 0.12, gy + 1.02, SOFA.z0, SOFA.z1);                      // respaldo
  box(g, fab, SOFA.x0, SOFA.x1, gy + SOFA.seat - 0.12, gy + 0.66, SOFA.z0, SOFA.z0 + 0.14);                   // brazo trasero
  box(g, fab, SOFA.x0, SOFA.x1, gy + SOFA.seat - 0.12, gy + 0.66, SOFA.z1 - 0.14, SOFA.z1);                   // brazo delantero
  const cush = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.4), fab); cush.position.set(SOFA.x0 + 0.3, gy + 0.68, SOFA.z0 + 0.4); cush.rotation.z = -0.2; g.add(cush);
  // mesita con taza
  box(g, darkWood, SOFA.x1 + 0.25, SOFA.x1 + 0.75, gy, gy + 0.38, -1.4, -0.95);
}
const PHONE3 = (() => {
  const g = new THREE.Group(); g.position.set(SOFA.x1 - 0.3, -0.5 + 0.665, SOFA.z0 + 0.07); FORK.add(g);
  box(g, stdM('#0a0c12', { roughness: 0.3, metalness: 0.5 }), -0.08, 0.08, 0, 0.012, -0.04, 0.04);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.07), basic(col('#2a3a5a'))); scr.rotation.x = -Math.PI / 2; scr.position.y = 0.014; g.add(scr);
  const L = new THREE.PointLight(col('#6aa0ff'), 0, 3, 1.5); L.position.y = 0.25; g.add(L);
  return { g, scr, L };
})();
const FORK_GLOW = (() => {
  const s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dotTexture(0.1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, color: col('#e8f0ff') }));
  s.position.set(FX + 3.3, 3.05, -1.1); s.scale.set(3.6, 3.6, 1); FORK.add(s);
  const L = new THREE.PointLight(col('#e0ecff'), 14, 12, 1.1); L.position.set(FX + 3.0, 3.1, -0.4); FORK.add(L);
  const L2 = new THREE.PointLight(col('#6a8ad0'), 3, 6, 1.2); L2.position.set(FX - 2.9, 1.4, 0.9); FORK.add(L2);
  return { s, L };
})();

// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#6a80b8'), col('#0a0c14'), 0.8); scene.add(hemi);
const moonL = new THREE.DirectionalLight(col('#a8c4ff'), 1.3); moonL.position.set(-2, 5, -8); scene.add(moonL);
const keyL = new THREE.DirectionalLight(col('#b4c4e4'), 0.6); keyL.position.set(3, 5, 8); scene.add(keyL);
const sunL = new THREE.DirectionalLight(col('#ffb870'), 0); sunL.position.set(20, 6, -30); scene.add(sunL);
const lampL = new THREE.PointLight(col('#b8d0ff'), 2.2, 6, 1.4); lampL.position.set(-5.47, 1.05, -1.75); ROOM.add(lampL);
const winL = new THREE.PointLight(col('#7a9ad8'), 2.0, 6, 1.2); winL.position.set(-2.85, 1.7, -1.6); ROOM.add(winL);
const mirL = new THREE.PointLight(col('#9ec4ff'), 0, 4, 1.3); mirL.position.copy(mirPoint(0, 0.1).add(MIR_N.clone().multiplyScalar(0.6))); ROOM.add(mirL);
const warmL = new THREE.PointLight(col('#ffb060'), 0, 12, 1.0); warmL.position.set(DOORX + 0.6, 1.8, 0.4); ROOM.add(warmL);
const fillL = new THREE.PointLight(col('#ffc890'), 0, 9, 1.2); fillL.position.set(0.5, 2.4, 1.8); ROOM.add(fillL);

// ------------------------------------------------------------------ partículas y planos
const MIST_N = 90, mistPts = softPoints(MIST_N, SOFT, 3, THREE.NormalBlending), MIS = seeds(MIST_N, 71);
const GOLD_N = 320, goldPts = softPoints(GOLD_N, DOT, 13, THREE.AdditiveBlending), GOS = seeds(GOLD_N, 47);
const DUST_N = 140, dustPts = softPoints(DUST_N, SOFT, 13, THREE.NormalBlending), DUS = seeds(DUST_N, 43);
const PL = [actorPlane(9, 1536, 3.4), actorPlane(8, 1024, 3.0), actorPlane(8, 1024, 3.0), actorPlane(8, 1024, 3.0), actorPlane(8, 1024, 3.0)];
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
// ------------------------------------------------------------------ proyección
function project(v) { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; }
const S = (v) => project(v);
const MPU = 1.8 / RIG_H;

// ------------------------------------------------------------------ guion (tiempos de la voz en build/timeline.json)
let EV = null, SUBS = [];
const T = { FORK0: 19.7, FORK1: 30.5, TURN: 40.5, SHATTER: 42.0, BLOCK: 50.5, END: 65.8 };
const inFork = (t) => t >= T.FORK0 && t < T.FORK1;
const warmth = (t) => smooth(prog(t, T.SHATTER, T.SHATTER + 2.0));
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));

// ------------------------------------------------------------------ poses (y hacia abajo; 0 = abajo, 180 = arriba; + hacia donde mira)
const PS = {
  sitBed: { lean: 24, head: 16, ua_l: 34, fa_l: 56, ua_r: 26, fa_r: 62, th_l: 74, sh_l: -74, th_r: 70, sh_r: -70 },
  sitUp: { lean: 8, head: -10, ua_l: 26, fa_l: 50, ua_r: 20, fa_r: 56, th_l: 74, sh_l: -74, th_r: 70, sh_r: -70 },
  stand: { lean: 3, head: 2, ua_l: 10, fa_l: 14, ua_r: -6, fa_r: 16, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  slump: { lean: 12, head: 22, ua_l: 4, fa_l: 8, ua_r: -2, fa_r: 10, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
  lookDown: { lean: 16, head: 36, ua_l: 2, fa_l: 6, ua_r: 0, fa_r: 8, th_l: -3, sh_l: 0, th_r: 4, sh_r: 0 },
  walkB: { lean: 6, head: 2, ua_l: 0, fa_l: 22, ua_r: 0, fa_r: 22, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  walkT: { lean: 2, head: -6, ua_l: 0, fa_l: 18, ua_r: 0, fa_r: 18, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  windup: { lean: -10, head: -4, ua_l: 60, fa_l: 80, ua_r: -64, fa_r: 112, th_l: 20, sh_l: -8, th_r: -18, sh_r: -12 },
  punch: { lean: 14, head: -2, ua_l: 24, fa_l: 86, ua_r: 88, fa_r: 2, th_l: -20, sh_l: -4, th_r: 26, sh_r: -14 },
  strong: { lean: -2, head: -6, ua_l: 10, fa_l: 14, ua_r: 4, fa_r: 50, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  hold: { lean: 4, head: 8, ua_l: 52, fa_l: 40, ua_r: 46, fa_r: 44, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  kneel: { lean: 24, head: 18, ua_l: 44, fa_l: 24, ua_r: 54, fa_r: 16, th_l: -12, sh_l: -90, th_r: 84, sh_r: -84 },
  tall: { lean: -2, head: -8, ua_l: 8, fa_l: 12, ua_r: -4, fa_r: 14, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  sofa: { lean: -22, head: 26, ua_l: 34, fa_l: 92, ua_r: 40, fa_r: 86, th_l: 82, sh_l: -62, th_r: 76, sh_r: -68 },
  lookUpHill: { lean: -2, head: -24, ua_l: 6, fa_l: 10, ua_r: -4, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
};
function breathe(p, t, amt = 1, ph = 0) {
  const b = Math.sin(t * 2 * Math.PI / 3.6 + ph), q = { ...p };
  q.lean += 1.2 * b * amt; q.head += 1.6 * Math.sin(t * 1.3 + ph) * amt;
  q.ua_l += 2.2 * b * amt; q.ua_r -= 2.2 * b * amt; q.fa_l += 2.5 * Math.sin(t * 1.9 + ph) * amt; q.fa_r += 2.5 * Math.sin(t * 1.7 + ph + 1) * amt;
  return q;
}
function walk(base, ph, amp, knee = 1.3, arms = 0.9) {
  const p = { ...base }, s = Math.sin(ph), c = Math.cos(ph);
  p.th_l = base.th_l + amp * s; p.th_r = base.th_r - amp * s;
  p.sh_l = base.sh_l - amp * knee * Math.max(0, c); p.sh_r = base.sh_r - amp * knee * Math.max(0, -c);
  p.ua_l = base.ua_l - amp * arms * s; p.ua_r = base.ua_r + amp * arms * s;
  return p;
}
function supportDepth(p) { const J = joints(p, 1); return Math.max(J.ft_l[1], J.ft_r[1], J.kn_l[1], J.kn_r[1]) * MPU; }
// fase del paso: el talón apoya en cada pisada (pi/2 + k pi)
function stepPhase(t, t0, per) { return Math.PI / 2 + Math.PI * (t - t0) / per; }

// ------------------------------------------------------------------ protagonista
const SITX = SIT.x, WALK0 = () => EV.stand + 0.5, AT_MIRROR = 15.1;
const STEPS_A = 12.45, STEPS_F = 55.3, PER = 0.55;
const FORKX = FX - 0.3;
function protoAt(t) {
  const r = { fs: 1, ik: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'sad', ground: 0 };
  let p, x, z, y = null;
  const EVs = EV;
  if (t < EVs.stand) {
    // sentado en el borde de la cama: duda, se encoge; cada excusa sube un gesto de la mano
    p = breathe(PS.sitBed, t, 1);
    p = mix(p, PS.sitUp, 0.7 * win(t, 0.1, 1.5, 0.35));
    if (t > 4.3 && t < 5.8) { p.head += 5 * Math.sin((t - 4.3) * 13) * win(t, 4.3, 5.8, 0.2); p.lean += 4 * win(t, 4.3, 5.8); }
    for (const e of EVs.excuses) { const k = win(t, e - 0.1, e + 0.75, 0.25); p.ua_r -= 22 * k; p.fa_r += 40 * k; p.head -= 8 * k; }
    p = mix(p, { ...p, head: 30, lean: 28 }, smooth(prog(t, 10.2, 11.2)));
    x = SITX; z = SIT.z; r.pull = 0.62; r.mood = 'tired';
  } else if (t < WALK0()) {
    const u = smooth(prog(t, EVs.stand, WALK0()));
    p = mix(PS.sitBed, PS.walkB, u); x = lerp(SITX, SITX + 0.34, u); z = SIT.z; r.pull = lerp(0.62, 0.05, u);
  } else if (t < AT_MIRROR) {
    // camina de perfil hacia el espejo
    const u = prog(t, WALK0(), AT_MIRROR), e = u < 0.85 ? u / 0.85 * 0.92 : 0.92 + 0.08 * easeOut((u - 0.85) / 0.15);
    x = lerp(SITX + 0.34, XM.x, e); z = lerp(SIT.z, XM.z, smooth(u));
    const amp = 26 * (1 - smooth(prog(t, AT_MIRROR - 0.45, AT_MIRROR)));
    p = walk(PS.walkB, stepPhase(t, STEPS_A, PER), amp, 1.3, 0.8);
    p.head += 10 * win(t, EVs.friends - 0.2, EVs.family + 1.0, 0.3);           // agacha la cabeza al pasar junto a ellos
  } else if (t < T.FORK0) {
    // cara a cara con su reflejo
    p = breathe(PS.slump, t, 1.2);
    p = mix(p, { ...PS.stand, head: -4 }, smooth(prog(t, 15.4, 16.2)) * (1 - 0.6 * smooth(prog(t, 17.5, 18.5))));
    p = mix(p, { ...PS.stand, head: -8, lean: 0 }, smooth(prog(t, EVs.espejo - 0.2, EVs.espejo + 0.2)));
    x = XM.x; z = XM.z; r.mood = 'sad';
  } else if (t < T.FORK1) {
    return forkAt(t);
  } else if (t < T.TURN) {
    // grietas oscuras: le duele; mano al pecho; baja la mirada
    p = breathe(PS.slump, t, 1.3);
    p.lean += 7 * pulse(t, EVs.duele, 0.25);
    p = mix(p, PS.lookDown, smooth(prog(t, 39.4, 40.2)));
    x = XM.x; z = XM.z;
    r.dark = smooth(prog(t, 31.0, 39.6));
    const ch = win(t, 36.7, 40.4, 0.4);
    if (ch > 0) r.ik.push({ side: 'r', amt: ch, target: (J) => [lerp(J.neck[0], J.hip[0], 0.3) + 4 * J.k0, lerp(J.neck[1], J.hip[1], 0.3)] });
    r.mood = t > 39.4 ? 'down' : 'hurt';
  } else if (t < 44.5) {
    // EL QUIEBRE: levanta la cabeza, el oro se enciende, golpe al espejo en 42.0
    const up = smooth(prog(t, T.TURN, T.TURN + 0.45));
    p = mix(PS.lookDown, PS.stand, up);
    p = mix(p, PS.windup, smooth(prog(t, 41.05, 41.85)));
    p = mix(p, PS.punch, smooth(prog(t, 41.86, 42.0)));
    p = mix(p, PS.strong, smooth(prog(t, 42.35, 43.0)));
    const lunge = 0.12 * smooth(prog(t, 41.86, 42.0)) * (1 - smooth(prog(t, 42.3, 42.9)));
    const back = smooth(prog(t, 42.45, 43.2));
    x = lerp(XM.x, XB.x, back) + lunge * (-MIR_N.x); z = lerp(XM.z, XB.z, back) + lunge * (-MIR_N.z);
    if (t > 42.45 && t < 43.2) { const w2 = walk(PS.strong, stepPhase(t, 42.5, 0.35), 14 * Math.sin(Math.PI * prog(t, 42.45, 43.2)), 1.2, 0.2); p = mix(p, w2, 0.7); }
    r.cracks = 1.8 * smooth(prog(t, T.TURN, T.TURN + 0.7)) + 0.4 * pulse(t, T.SHATTER, 0.4);
    r.dark = 1 - smooth(prog(t, T.TURN, T.TURN + 0.8));
    if (t >= 41.86 && t < 42.32) r.ik.push({ side: 'r', amt: smooth(prog(t, 41.86, 41.98)), target: () => r.__punch });
    r.punch = t >= 41.86 && t < 42.32;
    r.mood = t < T.TURN + 0.3 ? 'down' : 'fierce';
  } else if (t < EVs.levantate) {
    // el calendario se deshace en oro, el bloque DÍA 1 nace en sus manos y lo coloca en el suelo (50.5 s)
    x = XB.x; z = XB.z; r.cracks = 1.3 + 0.2 * Math.sin(t * 2);
    p = breathe(PS.strong, t, 0.8);
    p.head -= 12 * win(t, 44.7, 46.6, 0.3);
    const hold = smooth(prog(t, 46.3, 47.1)), kneel = smooth(prog(t, 49.95, T.BLOCK));
    p = mix(p, PS.hold, hold);
    p = mix(p, PS.kneel, kneel);
    if (hold > 0.01 && t < T.BLOCK + 0.05) {
      r.ik.push({ side: 'r', amt: hold, target: () => r.__grip?.[1] }, { side: 'l', amt: hold, target: () => r.__grip?.[0] });
    } else if (t >= T.BLOCK) {
      r.ik.push({ side: 'r', amt: 1 - smooth(prog(t, 53.4, 53.9)), target: () => r.__top });
    }
    r.mood = t > 52.3 ? 'proud' : 'focus';
  } else {
    // ¡Levántate!: erguido, codos sueltos, camina de perfil hacia el umbral y el amanecer
    const rise = smooth(prog(t, EVs.levantate, EVs.levantate + 0.7));
    r.cracks = 1.4 + 0.25 * Math.sin(t * 2.2);
    const go = smooth(prog(t, STEPS_F - 0.25, STEPS_F + 0.3));
    const d = walkDist(t);
    x = XB.x + d; z = lerp(XB.z, ZP, smooth(prog(d, 0, 1.6)));
    p = mix(mix(PS.kneel, PS.tall, rise), walk(PS.walkT, stepPhase(t, STEPS_F, PER), 24, 1.3, 0.75), go);
    if (t < STEPS_F) r.ik.push({ side: 'r', amt: 1 - smooth(prog(t, EVs.levantate - 0.1, EVs.levantate + 0.3)), target: () => r.__top });
    r.mood = 'proud';
  }
  r.pose = p;
  const dep = supportDepth(p);
  r.hip = V3(x, (y ?? dep) + 0.022, z);
  return r;
}
const WALK_V = 0.78;
function walkDist(t) { const a = STEPS_F - 0.25; if (t <= a) return 0; const ramp = 0.6; const u = t - a; return WALK_V * (u < ramp ? u * u / (2 * ramp) : u - ramp / 2); }

// la bifurcación dentro del reflejo (personaje frío)
function forkAt(t) {
  const r = { fs: 1, ik: [], pull: 0.05, cracks: 0, dark: 0.25, alpha: 1, shadow: 1, mood: 'sad', fork: true };
  let p = breathe(PS.lookUpHill, t, 1), x = FORKX, z = ZP, fs = 1;
  p = mix(p, PS.slump, smooth(prog(t, EV.dificil - 0.1, EV.dificil + 0.5)) * (1 - smooth(prog(t, 25.9, 26.4))));
  // mira el sofá (cómoda / clic del celular), duda entre ambos
  const look = [[22.7, -1], [25.3, 1], [25.8, -1], [26.25, 1], [27.45, -1]];
  for (const [a, f] of look) if (t >= a) fs = f;
  if (t >= 24.0 && t < 25.3) p = mix(p, { ...PS.stand, lean: 10, head: 6 }, smooth(prog(t, 24.0, 24.4)));
  // medio paso hacia la cuesta... y se detiene
  const half = smooth(prog(t, 26.35, 26.95)), stop = smooth(prog(t, 27.0, 27.4));
  x += 0.28 * half;
  if (t > 26.35 && t < 27.0) p = walk(PS.walkB, stepPhase(t, 26.45, 0.45), 18 * Math.sin(Math.PI * prog(t, 26.35, 27.0)), 1.2, 0.6);
  if (t >= 27.0 && t < 27.55) p = mix(p, PS.slump, stop);
  // camina hacia el sofá, se gira y se deja caer (29.1 s)
  const W0 = 27.55, W1 = 28.95, DROP = 29.1;
  if (t >= W0) {
    const u = prog(t, W0, W1), e = u < 0.8 ? u * 0.9 / 0.8 : 0.9 + 0.1 * easeOut((u - 0.8) / 0.2);
    x = lerp(FORKX + 0.28, FX - 2.95, e);
    if (t < W1) p = walk(PS.walkB, stepPhase(t, W0 + 0.1, 0.35), 22 * (1 - smooth(prog(t, W1 - 0.3, W1))), 1.3, 0.6);
    else p = mix(PS.stand, PS.sofa, smooth(prog(t, W1 + 0.05, DROP + 0.22)));
  }
  if (t >= W1) fs = 1;
  r.fs = fs; r.pose = p;
  const g = forkGround(x);
  let hy = g + supportDepth(p) + 0.022;
  if (t >= W1) {
    const s = smooth(prog(t, DROP - 0.05, DROP + 0.2)), bounce = 0.03 * Math.sin(Math.PI * prog(t, DROP + 0.2, DROP + 0.5)) * (t > DROP + 0.2 ? 1 : 0);
    hy = lerp(g + supportDepth(PS.stand) + 0.022, -0.5 + SOFA.seat + 0.05, s) - bounce;
    z = lerp(ZP, -0.55, smooth(prog(t, W1, DROP + 0.2)));
    r.pull = lerp(0.05, 0.85, smooth(prog(t, W1, DROP + 0.15)));
    r.sofa = s;
    r.mood = 'numb';
  }
  r.hip = V3(x, hy, z);
  r.phone = t >= DROP + 0.25;
  return r;
}

// ------------------------------------------------------------------ planos de personaje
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
function contactShadow(J, a) {
  if (a <= 0.01) return;
  const k = J.k0, y = Math.max(J.ft_l[1], J.ft_r[1]) + 3 * k, x = (J.ft_l[0] + J.ft_r[0]) / 2, rx = 46 * k + Math.abs(J.ft_l[0] - J.ft_r[0]) / 2;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(1, 0.18);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
}
const face = (o) => (J, k, f) => {
  const hr = SEG.head * k, hx = J.head[0], hy = J.head[1], ink = o.ink || '#120904';
  ctx.save(); ctx.lineCap = 'round';
  ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(hx + f * hr * 0.42, hy - hr * 0.12, hr * 0.085, hr * (o.closed ? 0.03 : o.wide ? 0.16 : 0.12), 0, 0, Math.PI * 2); ctx.fill();
  if (o.glint) { ctx.fillStyle = o.glint; ctx.beginPath(); ctx.arc(hx + f * hr * 0.42, hy - hr * 0.16, hr * 0.04, 0, 7); ctx.fill(); }
  if (o.brow) { ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.08; ctx.beginPath(); ctx.moveTo(hx + f * hr * 0.22, hy - hr * 0.44 - o.brow * hr * 0.04); ctx.lineTo(hx + f * hr * 0.62, hy - hr * 0.3 + o.brow * hr * 0.06); ctx.stroke(); }
  ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.09;
  const mx = hx + f * hr * 0.5, my = hy + hr * 0.36;
  if (o.teeth) {
    const w = hr * 0.26, h = hr * 0.14;
    ctx.fillStyle = '#f4ecdc'; ctx.fillRect(mx - w / 2, my - h / 2, w, h); ctx.lineWidth = hr * 0.06; ctx.strokeRect(mx - w / 2, my - h / 2, w, h);
    ctx.beginPath(); for (let i = 1; i < 4; i++) { ctx.moveTo(mx - w / 2 + w * i / 4, my - h / 2); ctx.lineTo(mx - w / 2 + w * i / 4, my + h / 2); } ctx.moveTo(mx - w / 2, my); ctx.lineTo(mx + w / 2, my); ctx.stroke();
  } else { const sm = o.smile ?? 0, w = hr * 0.22, bend = hr * 0.16 * sm; ctx.beginPath(); ctx.moveTo(mx - f * w, my - bend * 0.2); ctx.quadraticCurveTo(mx, my + bend, mx + f * w, my - bend * 0.9); ctx.stroke(); }
  ctx.restore();
};
const MOOD = {
  tired: { smile: -0.35, closed: false }, sad: { smile: -0.4 }, hurt: { smile: -0.55, brow: 1 }, down: { smile: -0.5, closed: true },
  fierce: { teeth: true, brow: 1.2 }, focus: { smile: 0.1, brow: 0.6 }, proud: { smile: 0.7 }, numb: { smile: -0.15, wide: false },
};
function phone2D(J, ppm, on) {
  const hx = (J.ha_l[0] + J.ha_r[0]) / 2, hy = (J.ha_l[1] + J.ha_r[1]) / 2, w = 0.075 * ppm, h = 0.14 * ppm;
  ctx.save(); ctx.translate(hx, hy - h * 0.2); ctx.rotate(-0.5);
  ctx.fillStyle = '#05070c'; rrect(ctx, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 6); ctx.fill();
  ctx.fillStyle = on ? '#7ab0ff' : '#1a2234'; rrect(ctx, -w / 2, -h / 2, w, h, 4); ctx.fill();
  ctx.restore();
  return [hx, hy - h * 0.2];
}
// dibuja un personaje en su plano 2D (ancla en la cadera, pies en el suelo)
function drawActor(pl, act, t, fr, style) {
  const c0 = act.hip.clone().add(V3(0, 0.2, 0)), dir = camera.position.clone().sub(c0).normalize();
  placePlane(pl, c0.add(dir.multiplyScalar(act.pull)));
  pl.m.visible = true;
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  const hip = toPl(pl, act.hip), p2 = toPl(pl, act.hip.clone().add(V3(0, 1, 0)));
  const ppm = Math.abs(p2[1] - hip[1]), kk = ppm * MPU;
  act.__punch = act.punchQ ? toPl(pl, act.punchQ) : null;
  act.__grip = act.blockGripW ? act.blockGripW.map((w) => toPl(pl, w)) : null;
  act.__top = act.blockTopW ? toPl(pl, act.blockTopW) : null;
  const ik = (act.ik || []).filter((q) => q.amt > 0.001 && q.target);
  const J = drawStick(hip, kk, act.pose, {
    seed: (style.seed || 3) + fr * 7, facing: act.fs, ik, anchorHip: true, cracks: act.cracks || 0, dark: act.dark || 0, alpha: act.alpha,
    pre: (Jp) => { if (act.shadow) contactShadow(Jp, act.shadow * (act.alpha ?? 1)); },
    post: (Jp, k, ff) => { style.face(Jp, k, ff); if (act.phone) act.phoneQ = phone2D(Jp, ppm, true); },
    rim: style.rim, glow: style.glow, color: style.color, back: style.back, ink: style.ink,
  });
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  J.world = (q) => plWorld(pl, q, act.hip.z);
  J.ppm = ppm;
  return J;
}

// ------------------------------------------------------------------ amigos y familia: siluetas frías que se desvanecen
function silhouettes(t, fr) {
  const L = [
    { pl: 1, x: -1.55, z: -1.78, t0: EV.friends - 0.25, t1: EV.family - 0.15, f: 1, s: 1.0, pose: { ...PS.stand, ua_l: 30, fa_l: 100, ua_r: 26, fa_r: 104 } },
    { pl: 2, x: -0.55, z: -1.8, t0: EV.friends - 0.1, t1: EV.family - 0.05, f: -1, s: 0.97, pose: { ...PS.stand, head: -6, ua_r: 14, fa_r: 30 } },
    { pl: 3, x: 0.05, z: -1.8, t0: EV.family - 0.15, t1: AT_MIRROR + 0.7, f: -1, s: 1.02, pose: { ...PS.stand, lean: 6, head: 10 } },
    { pl: 4, x: 0.72, z: -1.82, t0: EV.family, t1: AT_MIRROR + 0.8, f: -1, s: 0.95, pose: { ...PS.stand, ua_l: 26, fa_l: 60 } },
    { pl: 1, x: -0.75, z: -1.76, t0: EV.family + 0.05, t1: AT_MIRROR + 0.75, f: 1, s: 0.62, pose: { ...PS.stand, ua_r: -20, fa_r: 10 } },
  ];
  const used = new Set();
  for (const s of L) {
    const a = win(t, s.t0, s.t1, 0.35);
    if (a <= 0.01 || used.has(s.pl)) continue;
    used.add(s.pl);
    const pose = breathe(s.pose, t, 1, s.x), act = { hip: V3(s.x, supportDepth(pose) * s.s + 0.022, s.z), pose, fs: s.f, pull: 0.02, alpha: 0.62 * a, shadow: 0.6 };
    const pl = PL[s.pl];
    // escala: niño más bajo
    const c0 = act.hip.clone().add(V3(0, 0.2, 0)); placePlane(pl, c0); pl.m.visible = true;
    ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
    const hip = toPl(pl, act.hip), p2 = toPl(pl, act.hip.clone().add(V3(0, 1, 0))), kk = Math.abs(p2[1] - hip[1]) * MPU * s.s;
    drawStick(hip, kk, pose, { seed: 11 + s.pl * 5 + fr * 3, facing: s.f, anchorHip: true, alpha: act.alpha, color: '#8ea6d4', back: '#6a80ac', ink: '#0a1020', glow: 'rgba(150,190,255,0.35)', rim: coldRim(0.8), post: face({ ink: '#0a1020', smile: -0.1 }), pre: (Jp) => contactShadow(Jp, 0.4 * a) });
    pl.tex.needsUpdate = true; ctx = out.getContext('2d');
  }
  for (let i = 1; i < PL.length; i++) if (!used.has(i)) PL[i].m.visible = false;
}

// ------------------------------------------------------------------ espejo vivo: reflejo, grietas y golpe
const MCRACK = (() => {
  const r = mulberry32(91), lines = [];
  const cx = 0.48, cy = 0.5;                                              // punto de impacto (coord. de textura)
  for (let i = 0; i < 16; i++) {
    let a = i / 16 * Math.PI * 2 + (r() - 0.5) * 0.3, x = cx, y = cy; const pts = [[x, y]];
    const n = 7 + Math.floor(r() * 6);
    for (let k = 0; k < n; k++) { a += (r() - 0.5) * 0.6; const L = 0.03 + r() * 0.06; x += Math.cos(a) * L * 0.55; y += Math.sin(a) * L * 0.28; pts.push([x, y]); }
    lines.push({ pts, d: r() * 0.25, w: 2 + r() * 3 });
    if (r() < 0.7) { const j = 2 + Math.floor(r() * (pts.length - 3)); let [bx, by] = pts[j], ba = a + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.6); const b = [[bx, by]]; for (let k = 0; k < 4; k++) { ba += (r() - 0.5) * 0.5; bx += Math.cos(ba) * 0.04 * 0.55; by += Math.sin(ba) * 0.04 * 0.28; b.push([bx, by]); } lines.push({ pts: b, d: 0.3 + r() * 0.4, w: 1.5 + r() * 1.5 }); }
  }
  const rings = [0.04, 0.08, 0.13].map((rr) => Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2 + r() * 0.2; return [cx + Math.cos(a) * rr * 0.55 * (0.8 + r() * 0.4), cy + Math.sin(a) * rr * 0.28 * (0.8 + r() * 0.4)]; }));
  return { lines, rings, cx, cy };
})();
function drawMirror(t, A, fr) {
  const g = MIRROR.cg, CW = 768, CH = 1536;
  const prevCtx = ctx; ctx = g;
  g.clearRect(0, 0, CW, CH);
  const w = warmth(t);
  const bg = g.createLinearGradient(0, 0, 0, CH); bg.addColorStop(0, '#1a2640'); bg.addColorStop(0.5, '#2a3c5e'); bg.addColorStop(1, '#0e1626');
  g.fillStyle = bg; g.fillRect(0, 0, CW, CH);
  // reflejo tenue del cuarto (ventana con lluvia y la lámpara)
  g.fillStyle = 'rgba(120,150,210,0.18)'; g.fillRect(CW * 0.62, CH * 0.22, CW * 0.3, CH * 0.24);
  g.fillStyle = 'rgba(160,190,255,0.10)'; g.beginPath(); g.arc(CW * 0.12, CH * 0.6, 60, 0, 7); g.fill();
  // reflejo del protagonista: mirando hacia él (espejado), frío
  const near = !inFork(t) && t >= 12.8 && t < T.SHATTER;
  if (near) {
    const a = smooth(prog(t, 12.8, AT_MIRROR - 0.2));
    const dist = A.hip.clone().setY(0).sub(V3(MIR.x, 0, MIR.z)).dot(MIR_N);
    const sc = 0.96 / (0.55 + dist * 0.5);
    const ppm = 651 * sc, kk = ppm * MPU;
    const lat = A.hip.clone().sub(V3(MIR.x, 0, MIR.z)).dot(MIR_X);
    const hip = [CW * 0.5 + lat * 651 * 0.6 - 0.04 * 651, CH - (0.1 + A.hip.y * sc) * 651];
    const ik = [];
    if (A.punch) ik.push({ side: 'r', amt: smooth(prog(t, 41.86, 41.98)), target: [MCRACK.cx * CW + 26, MCRACK.cy * CH] });
    const cold = 1 - smooth(prog(t, T.TURN, T.TURN + 0.7));
    drawStick(hip, kk, A.pose, {
      seed: 5 + fr * 7, facing: -1, ik, anchorHip: true, alpha: 0.9 * a, cracks: A.cracks, dark: A.dark,
      color: cold > 0.5 ? '#c8d8f4' : '#f4e8d0', back: '#8ea2c8', ink: '#0a1224', glow: 'rgba(150,190,255,0.45)', rim: coldRim(0.9),
      post: face({ ink: '#0a1224', ...(MOOD[A.mood] || {}), glint: t > EV.espejo - 0.1 && t < 21 ? 'rgba(200,230,255,0.9)' : null }),
    });
  }
  // grietas oscuras que recorren el vidrio
  const cp = smooth(prog(t, 31.0, 39.6)), hit = t >= 41.97;
  if (cp > 0 || hit) {
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const L of MCRACK.lines) {
      const q = hit ? 1 : clamp((cp - L.d) / (1 - L.d));
      if (q <= 0) continue;
      const n = Math.max(2, Math.ceil(L.pts.length * q));
      const path = () => { g.beginPath(); L.pts.slice(0, n).forEach(([x, y], i) => (i ? g.lineTo(x * CW, y * CH) : g.moveTo(x * CW, y * CH))); };
      path(); g.strokeStyle = 'rgba(4,6,12,0.9)'; g.lineWidth = L.w * 2.2; g.stroke();
      path(); g.strokeStyle = hit ? 'rgba(255,220,150,0.95)' : 'rgba(170,200,255,0.55)'; g.lineWidth = L.w * 0.6; g.stroke();
    }
    if (hit) for (const R of MCRACK.rings) { g.beginPath(); R.forEach(([x, y], i) => (i ? g.lineTo(x * CW, y * CH) : g.moveTo(x * CW, y * CH))); g.closePath(); g.strokeStyle = 'rgba(255,230,170,0.9)'; g.lineWidth = 3; g.stroke(); }
    g.restore();
  }
  // brillo frío del cristal
  const sh = g.createLinearGradient(0, 0, CW, CH * 0.5); sh.addColorStop(0.35, 'rgba(255,255,255,0)'); sh.addColorStop(0.45, 'rgba(220,235,255,0.12)'); sh.addColorStop(0.55, 'rgba(255,255,255,0)');
  g.fillStyle = sh; g.fillRect(0, 0, CW, CH);
  if (t > T.TURN && t < T.SHATTER) { const gg = g.createRadialGradient(MCRACK.cx * CW, MCRACK.cy * CH, 0, MCRACK.cx * CW, MCRACK.cy * CH, 500); gg.addColorStop(0, `rgba(255,200,110,${0.25 * smooth(prog(t, T.TURN, T.SHATTER))})`); gg.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = gg; g.fillRect(0, 0, CW, CH); }
  MIRROR.tex.needsUpdate = true;
  ctx = prevCtx;
}
function updateShards(t) {
  const on = t >= T.SHATTER && t < 46.7;
  MIRROR.glass.visible = t < T.SHATTER; MIRROR.edge.visible = t < T.SHATTER;
  MIRROR.g.children.forEach((c) => { if (c.userData.back) c.visible = t < T.SHATTER; });
  const out = [];
  for (const s of SHARDS) {
    if (!on) { s.m.visible = false; continue; }
    const tau = Math.max(0, t - T.SHATTER - s.delay);
    const g = 9.8, vy = s.vel.y, y0 = s.p0.y;
    const th = (vy + Math.sqrt(vy * vy + 2 * g * (y0 - 0.012))) / g;           // instante del impacto con el suelo
    let p, rx, ry, rz;
    if (tau < th) { p = s.p0.clone().add(s.vel.clone().multiplyScalar(tau)); p.y = y0 + vy * tau - 0.5 * g * tau * tau; rx = s.spin[0] * tau; ry = s.spin[1] * tau; rz = s.spin[2] * tau; }
    else { const k = 0.18 * (1 - Math.exp(-(tau - th) / 0.12)); p = s.p0.clone().add(s.vel.clone().multiplyScalar(th + k)); p.y = 0.012; rx = -Math.PI / 2; ry = 0; rz = s.rest; }
    const fade = 1 - smooth(prog(t, 45.4 + s.delay * 10, 46.6));
    s.m.visible = fade > 0.02; s.m.position.copy(p); s.m.rotation.set(rx, ry, rz); s.m.scale.setScalar(Math.max(0.001, fade));
    s.m.material.emissive.set(lerpC('#6a8ac0', '#ffb860', smooth(prog(t, T.SHATTER, 43.5))));
    s.m.material.emissiveIntensity = 0.4 + 0.8 * pulse(t, T.SHATTER, 0.4);
    out.push(p);
  }
  return out;
}

// ------------------------------------------------------------------ calendario que se deshace en oro y bloque DÍA 1
const CAL_U = (t) => smooth(prog(t, 45.3, 46.7));
function drawCalendar(t) {
  const C = CALENDAR, g = C.cg, u = CAL_U(t);
  g.clearRect(0, 0, 512, 640);
  if (u >= 1) { C.m.visible = false; return; }
  C.m.visible = true;
  g.globalCompositeOperation = 'source-over'; g.drawImage(C.base, 0, 0);
  if (u > 0) {
    // bordes de oro donde se abre, luego se borra
    for (const h of C.holes) { const k = clamp((u * 1.25 - h.a * 0.9) / 0.35); if (k <= 0) continue; const x = h.b * 512, y = h.c * 640, R = 10 + 70 * k * (0.5 + h.d); g.globalCompositeOperation = 'source-atop'; const gr = g.createRadialGradient(x, y, R * 0.6, x, y, R * 1.3); gr.addColorStop(0, 'rgba(255,200,100,0.95)'); gr.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = gr; g.fillRect(x - R * 1.4, y - R * 1.4, R * 2.8, R * 2.8); }
    g.globalCompositeOperation = 'destination-out';
    for (const h of C.holes) { const k = clamp((u * 1.25 - h.a * 0.9) / 0.35); if (k <= 0) continue; const x = h.b * 512, y = h.c * 640, R = 10 + 70 * k * (0.5 + h.d); g.beginPath(); g.arc(x, y, R * 0.75, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  }
  C.tex.needsUpdate = true;
}
const BLOCK_FLOOR = () => V3(BLOCK.x, BLOCK.s / 2, BLOCK.z);
function blockPos(t, A) {
  // en las manos (delante del pecho, detrás del plano del personaje) -> al suelo en 50.5 s
  const hold = V3(A.hip.x + 0.42, 0.98, A.hip.z - 0.34);
  const u = smooth(prog(t, 49.95, T.BLOCK));
  const p = hold.clone().lerp(BLOCK_FLOOR(), u);
  p.y = lerp(hold.y, BLOCK.s / 2, easeIn(u));
  return p;
}
function updateBlock(t, A) {
  const g = smooth(prog(t, 47.9, 48.9));
  BLK.visible = t >= 47.9 && !inFork(t);
  if (!BLK.visible) return null;
  const p = blockPos(t, A);
  BLK.position.copy(p); BLK.scale.setScalar(Math.max(0.001, g)); BLK.rotation.set(0, 0.25 * (1 - smooth(prog(t, 49.0, T.BLOCK))), 0.1 * (1 - g));
  BLK.material.forEach((m) => { m.emissiveIntensity = (m.map && m.emissiveMap ? 0.15 : 0) + 1.1 * (1 - smooth(prog(t, 48.4, 49.6))) + 0.6 * pulse(t, T.BLOCK, 0.35); });
  // puntos de agarre (lados del bloque) y la cara superior, en el mundo
  const hs = BLOCK.s / 2 * g;
  return { grip: [p.clone().add(V3(-hs - 0.01, 0.02, 0.2)), p.clone().add(V3(hs + 0.01, 0.02, 0.2))], top: p.clone().add(V3(-0.02, hs + 0.03, 0.18)), p };
}

// ------------------------------------------------------------------ reloj de pared, lluvia, puerta
function drawWallClock(t) {
  const g = CLOCK.cg, s = 23 * 3600 + 47 * 60 + 12 + t, hh = Math.floor(s / 3600) % 24, mm = Math.floor(s / 60) % 60, sec = Math.floor(s % 60);
  g.clearRect(0, 0, 512, 512);
  g.fillStyle = '#e6e9f0'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  g.fillStyle = '#1a1e28';
  for (let i = 0; i < 60; i++) { g.save(); g.translate(256, 256); g.rotate(i / 60 * Math.PI * 2); g.fillRect(-(i % 5 ? 2 : 5), -232, i % 5 ? 4 : 10, i % 5 ? 14 : 30); g.restore(); }
  const hand = (ang, len, w, c) => { g.save(); g.translate(256, 256); g.rotate(ang); g.fillStyle = c; g.fillRect(-w / 2, -len, w, len + 22); g.restore(); };
  hand(((hh % 12) + mm / 60) / 12 * Math.PI * 2, 120, 16, '#14161c'); hand((mm + sec / 60) / 60 * Math.PI * 2, 190, 10, '#14161c'); hand(sec / 60 * Math.PI * 2, 205, 4, '#b8281e');
  g.fillStyle = '#b8281e'; g.beginPath(); g.arc(256, 256, 10, 0, 7); g.fill();
  CLOCK.tex.needsUpdate = true;
}
const RAIN = (() => {
  const [c, g] = canvas(512, 512); const tex = cvTex(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.45), basic(col('#ffffff'), { map: tex, transparent: true, depthWrite: false }));
  m.position.set(-2.85, 1.725, ROOMZ - 0.03); m.renderOrder = 4; ROOM.add(m);
  return { c, g, tex, m, drops: seeds(90, 7), streaks: seeds(60, 9) };
})();
function drawRain(t) {
  const g = RAIN.g; g.clearRect(0, 0, 512, 512);
  g.fillStyle = 'rgba(120,150,200,0.08)'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(200,220,255,0.35)'; g.lineWidth = 1.5;
  for (const s of RAIN.streaks) { const y = ((t * (1.6 + s.a) + s.b) % 1.2 - 0.1) * 512, x = s.c * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 40 + 50 * s.d); g.stroke(); }
  for (const d of RAIN.drops) { const yy = ((d.b + t * 0.05 * d.c) % 1) * 512, x = d.a * 512, R = 2 + d.d * 5; g.fillStyle = 'rgba(210,225,255,0.45)'; g.beginPath(); g.ellipse(x, yy, R * 0.8, R, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(x - R * 0.3, yy - R * 0.5, 1.5, 1.5); }
  RAIN.tex.needsUpdate = true;
}
function updateDoor(t) {
  // la puerta pesada se disuelve en luz tras el quiebre
  const op = 1 - smooth(prog(t, T.SHATTER + 0.3, T.SHATTER + 1.4));
  DOOR.traverse((o) => { if (o.isMesh) { o.material.transparent = op < 1; o.material.opacity = op; o.visible = op > 0.01; } });
}

// ------------------------------------------------------------------ cielo
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
const SUN_DIR = V3(0.16, 0.09, -1).normalize();
function drawSky(t) {
  const w = warmth(t), g = SKY.g;
  const gr = g.createLinearGradient(0, 0, 0, 512);
  const st = [[0, '#03050b', '#2a3458'], [0.3, '#0a1222', '#7a4a64'], [0.45, '#121c30', '#f09a5a'], [0.5, '#16203a', '#ffd090'], [0.56, '#0c1220', '#c07a5a'], [1, '#04060a', '#3a2a2a']];
  for (const [o, a, b] of st) gr.addColorStop(o, lerpC(a, b, inFork(t) ? 0 : w));
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  const sv = !inFork(t) && w > 0.01;
  SUN.position.copy(camera.position).add(SUN_DIR.clone().multiplyScalar(240)); SUN.lookAt(camera.position); SUN.scale.set(170, 170, 1); SUN.material.opacity = w; SUN.visible = sv;
  MOUNT.forEach((m, i) => { m.visible = true; m.material.color.set(lerpC(['#0e1424', '#141c30', '#1c2640'][i], ['#5a3a40', '#8a5048', '#c07a58'][i], inFork(t) ? 0 : w)); m.position.x = 30 - i * 10; });
  CLOUDS.forEach((m, i) => {
    const s = CLS[i], x = (s.a - 0.5) * 260 + 40 + t * 0.4 * (s.c - 0.5), y = 18 + s.b * 40, z = -120 - s.c * 70;
    m.position.set(x, y, z); m.lookAt(camera.position); const sc = 40 + 30 * s.d; m.scale.set(sc, sc, 1);
    m.material.color.set(lerpC('#2a3450', lerpC('#ffb27a', '#ffe0b0', s.e), inFork(t) ? 0 : w)); m.material.opacity = 0.35 + 0.2 * w;
  });
  DAWN_CITY.material.color.set(lerpC('#ffffff', '#c08a70', w)); DAWN_CITY.material.opacity = 0.9;
  VSHEETS.forEach((m) => { const u = m.userData; m.position.x = u.x + u.d * t; m.lookAt(V3(camera.position.x, m.position.y, camera.position.z)); m.visible = w > 0.01; m.material.opacity = 0.55 * w; });
  return w;
}

// ------------------------------------------------------------------ cámara
function camKeys(t, A) {
  // devuelve {tx,ty,tz,d,yaw,el}
  const K = (o) => o;
  const L = (a, b, u) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], u); return o; };
  const mirC = mirPoint(0, -0.05);
  if (t < EV.stand) {
    const u = smooth(prog(t, 0, EV.stand));
    return L(K({ tx: SITX + 0.25, ty: 1.12, tz: -0.95, d: 3.9, yaw: 0.42, el: 0.08 }), K({ tx: SITX + 0.3, ty: 1.08, tz: -0.95, d: 3.2, yaw: 0.36, el: 0.06 }), u);
  }
  if (t < AT_MIRROR) {
    const a = { tx: SITX + 0.3, ty: 1.08, tz: -0.95, d: 3.2, yaw: 0.36, el: 0.06 };
    const b = { tx: A.hip.x + 0.45, ty: 1.18, tz: A.hip.z - 0.2, d: 4.6, yaw: 0.12, el: 0.07 };
    return L(a, b, smooth(prog(t, EV.stand, WALK0() + 0.4)));
  }
  if (t < T.FORK0) {
    const a = { tx: A.hip.x + 0.45, ty: 1.18, tz: A.hip.z - 0.2, d: 4.6, yaw: 0.12, el: 0.07 };
    const b = { tx: (XM.x + mirC.x) / 2 - 0.05, ty: 1.3, tz: (XM.z + mirC.z) / 2, d: 3.8, yaw: 0.06, el: 0.05 };
    const c = { tx: mirC.x, ty: 1.3, tz: mirC.z, d: 1.15, yaw: -0.5, el: 0.02 };
    const o = L(a, b, smooth(prog(t, AT_MIRROR - 0.4, 16.4)));
    return L(o, c, easeIn(prog(t, 18.9, T.FORK0)));
  }
  if (t < T.FORK1) {
    const k = [[19.7, { tx: FX + 1.25, ty: 1.75, tz: -0.6, d: 9.0, yaw: 0.05, el: 0.1 }], [22.4, { tx: FX + 1.0, ty: 1.6, tz: -0.4, d: 8.0, yaw: 0.05, el: 0.09 }],
      [23.8, { tx: FX - 1.9, ty: 1.0, tz: -0.4, d: 7.2, yaw: 0.08, el: 0.08 }], [25.3, { tx: FX - 0.2, ty: 1.3, tz: -0.3, d: 6.8, yaw: 0.06, el: 0.08 }],
      [27.5, { tx: FX - 0.3, ty: 1.2, tz: -0.2, d: 6.2, yaw: 0.06, el: 0.07 }], [29.0, { tx: FX - 2.6, ty: 0.55, tz: -0.3, d: 4.6, yaw: 0.1, el: 0.07 }], [30.5, { tx: FX - 2.75, ty: 0.5, tz: -0.4, d: 3.4, yaw: 0.12, el: 0.06 }]];
    let i = 0; while (i < k.length - 2 && t >= k[i + 1][0]) i++;
    return L(k[i][1], k[i + 1][1], smooth(prog(t, k[i][0], k[i + 1][0])));
  }
  if (t < 44.5) {
    const a = { tx: mirC.x, ty: 1.3, tz: mirC.z, d: 1.1, yaw: -0.5, el: 0.02 };
    const b = { tx: (XM.x + mirC.x) / 2 - 0.08, ty: 1.3, tz: (XM.z + mirC.z) / 2, d: 3.5, yaw: 0.1, el: 0.04 };
    const c = { tx: (XM.x + mirC.x) / 2 - 0.1, ty: 1.25, tz: (XM.z + mirC.z) / 2, d: 3.0, yaw: 0.12, el: 0.03 };
    const d = { tx: XB.x + 0.45, ty: 1.3, tz: XB.z - 0.4, d: 4.4, yaw: 0.14, el: 0.06 };
    let o = L(a, b, easeOut(prog(t, T.FORK1, 32.0)));
    o = L(o, c, smooth(prog(t, 32.0, 39.6)));
    return L(o, d, smooth(prog(t, 42.25, 44.4)));
  }
  if (t < EV.levantate) {
    const a = { tx: XB.x + 0.45, ty: 1.3, tz: XB.z - 0.4, d: 4.4, yaw: 0.14, el: 0.06 };
    const b = { tx: 1.95, ty: 1.35, tz: -0.8, d: 7.0, yaw: 0.1, el: 0.06 };
    const c = { tx: XB.x + 0.35, ty: 1.12, tz: XB.z - 0.2, d: 3.2, yaw: 0.12, el: 0.05 };
    const d = { tx: XB.x + 0.3, ty: 0.75, tz: XB.z - 0.2, d: 2.8, yaw: 0.1, el: 0.08 };
    let o = L(a, b, smooth(prog(t, 44.5, 45.4)));
    o = L(o, c, smooth(prog(t, 46.6, 48.4)));
    return L(o, d, smooth(prog(t, 49.7, 50.8)));
  }
  // F: dolly continuo de perfil hasta el final
  const u = prog(t, EV.levantate, T.END);
  const a = { tx: XB.x + 0.3, ty: 0.75, tz: XB.z - 0.2, d: 2.8, yaw: 0.1, el: 0.08 };
  const b = { tx: A.hip.x + 0.75, ty: lerp(1.1, 1.7, u), tz: 0.1, d: lerp(3.6, 9.8, easeInOut(u)), yaw: lerp(0.08, 0.05, u), el: lerp(0.06, 0.1, u) };
  return L(a, b, smooth(prog(t, EV.levantate, EV.levantate + 1.4)));
}
function applyCam(t, A) {
  const c = camKeys(t, A);
  const tgt = V3(c.tx + 0.015 * Math.sin(t * 0.7), c.ty + 0.012 * Math.sin(t * 0.9), c.tz);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  const sh = 0.05 * pulse(t, T.SHATTER, 0.25) + 0.025 * pulse(t, EV.sub, 0.3) + 0.018 * pulse(t, T.BLOCK, 0.15);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  camera.fov = 50; camera.near = 0.05; camera.far = 600; camera.updateProjectionMatrix(); camera.lookAt(tgt); camera.updateMatrixWorld();
  const sc = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  for (const p of [mistPts, goldPts, dustPts]) p.material.uniforms.scale.value = sc;
  skyMesh.position.copy(camera.position);
}

// ------------------------------------------------------------------ luces y ambiente
function setLights(t) {
  const f = inFork(t), w = f ? 0 : warmth(t);
  ROOM.visible = !f; FORK.visible = f;
  if (f) {
    hemi.intensity = 1.15; hemi.color.set('#7a90c8'); hemi.groundColor.set('#141826');
    moonL.intensity = 1.7; moonL.color.set('#a8c4ff'); keyL.intensity = 0.55; sunL.intensity = 0;
    PHONE3.L.intensity = 3.2 * smooth(prog(t, EV.phone, EV.phone + 0.15)); PHONE3.scr.material.color.set(t >= EV.phone ? '#8ab8ff' : '#1a2234');
    PHONE3.g.visible = t < 29.35;
    scene.fog.color.set('#1a2438'); scene.fog.density = 0.018; renderer.toneMappingExposure = 1.15;
    return;
  }
  hemi.intensity = lerp(0.8, 1.05, w); hemi.color.set(lerpC('#6a80b8', '#ffcf9a', w)); hemi.groundColor.set(lerpC('#0a0c14', '#3a2418', w));
  moonL.intensity = lerp(1.3, 0.25, w); keyL.intensity = 0.55; keyL.color.set(lerpC('#b4c4e4', '#ffe0c0', w));
  sunL.intensity = 3.0 * w; lampL.intensity = 2.2 * (1 - w); winL.intensity = 2.0 * (1 - 0.7 * w);
  mirL.intensity = (t >= 13 && t < T.SHATTER ? 1.4 : 0) * (1 + 0.3 * smooth(prog(t, 31, 39)));
  warmL.intensity = 16 * w + 8 * pulse(t, T.SHATTER, 0.5); fillL.intensity = 3.2 * w;
  scene.fog.color.set(lerpC('#141c2c', '#c08a6a', w)); scene.fog.density = lerp(0.03, 0.012, w); renderer.toneMappingExposure = lerp(1.0, 1.08, w);
}

// ------------------------------------------------------------------ partículas
function mistAt(t) {
  const f = inFork(t), w = warmth(t);
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i];
    if (f) { const x = FX - 8 + s.a * 18 + 0.15 * t * (s.d - 0.3), y = -0.3 + s.b * 2.5, z = -6 + s.c * 6; mistPts.set(i, x, y, z, [0.5, 0.6, 0.8], 0.14 * (0.5 + 0.5 * s.e), 1.6 + 2 * s.e); }
    else if (w > 0) { const x = 4 + s.a * 30 + 0.2 * t * (s.d - 0.3), y = -0.2 + s.b * 3, z = -12 + s.c * 9; mistPts.set(i, x, y, z, [1, 0.82, 0.62], 0.12 * w * (0.5 + 0.5 * s.e), 2 + 3 * s.e); }
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
}
function dustAt(t) {
  const f = inFork(t), w = warmth(t);
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i];
    const x = (f ? FX - 4 : -5) + s.a * (f ? 9 : 10) + 0.05 * Math.sin(t * 0.5 + s.d * 6), y = 0.2 + s.b * 2.8 + 0.06 * Math.sin(t * 0.6 + s.c * 6), z = -1.9 + s.c * 2.8;
    const c = f ? [0.7, 0.8, 1] : [lerp(0.7, 1, w), lerp(0.8, 0.85, w), lerp(0.95, 0.6, w)];
    dustPts.set(i, x, y, z, c, 0.2 * (0.4 + 0.6 * s.e), 0.008 + 0.01 * s.e);
  }
  dustPts.done();
}
function goldAt(t, chest, shardPos, blk, hands) {
  const f = inFork(t), cx = camera.position.x;
  const hide = (i) => goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i];
    if (f) { hide(i); continue; }
    if (i < 80) {                                                       // ignición + estallido dorado (40.5 - 43.6)
      const age = t - T.TURN; if (age < 0 || age > 3.1 || !chest) { hide(i); continue; }
      const burst = t >= T.SHATTER, a2 = s.a * 6.28;
      if (!burst) { const R = 0.25 + 0.2 * s.b; goldPts.set(i, chest.x + Math.cos(a2 + t * 2) * R, chest.y + Math.sin(a2 + t * 2) * R * 0.8, chest.z + 0.1, [1, 0.8, 0.42], 0.8 * smooth(prog(t, T.TURN, 41.2)) * (0.4 + 0.6 * s.c), 0.012 + 0.01 * s.d); }
      else { const ag = t - T.SHATTER, sp = 0.8 + 2.2 * s.b, mc = mirPoint(-0.02, 0); goldPts.set(i, mc.x + Math.cos(a2) * sp * ag * 0.8 + MIR_N.x * ag * sp * 0.5, mc.y + Math.sin(a2) * sp * ag * 0.6 - 0.8 * ag * ag, mc.z + MIR_N.z * sp * ag * 0.5, [1, 0.82, 0.45], 1.2 * (1 - ag / 1.6), 0.02 + 0.03 * s.d); if (ag > 1.6) hide(i); }
    } else if (i < 200) {                                               // polvo del calendario que viaja a sus manos
      const st = 45.35 + s.a * 1.2, en = st + 1.0 + 0.6 * s.b; if (t < st || t > en + 0.4 || !hands) { hide(i); continue; }
      const u = smooth(prog(t, st, en)), p0 = V3(CAL.x + (s.c - 0.5) * CAL.w, CAL.y + (s.d - 0.5) * CAL.h, CAL.z + 0.05), mid = V3((p0.x + hands.x) / 2, Math.max(p0.y, hands.y) + 0.5 + 0.4 * s.e, (p0.z + hands.z) / 2 + 0.3);
      const q = p0.clone().multiplyScalar((1 - u) ** 2).add(mid.clone().multiplyScalar(2 * u * (1 - u))).add(hands.clone().multiplyScalar(u * u));
      goldPts.set(i, q.x, q.y, q.z, [1, 0.8, 0.42], 1.1 * (1 - smooth(prog(t, en, en + 0.4))), 0.012 + 0.016 * s.d);
    } else if (i < 240) {                                               // los fragmentos se vuelven polvo; luego el golpe del bloque
      const sp = shardPos && shardPos[i - 200];
      if (t > 45.4 && t < 47.0 && sp) { const ag = t - 45.4; goldPts.set(i, sp.x + 0.05 * Math.sin(s.a * 9), sp.y + 0.4 * ag * (0.5 + s.b), sp.z, [1, 0.78, 0.4], 0.9 * (1 - ag / 1.6), 0.015 + 0.01 * s.c); }
      else if (t >= T.BLOCK && t < T.BLOCK + 1.4 && blk) { const ag = t - T.BLOCK, a2 = s.a * 6.28, sp2 = 0.6 + 0.9 * s.b; goldPts.set(i, blk.x + Math.cos(a2) * sp2 * ag, 0.03 + 0.6 * s.c * ag * (1.4 - ag), blk.z + Math.sin(a2) * sp2 * ag * 0.6, [1, 0.8, 0.42], 1.0 * (1 - ag / 1.4), 0.015 + 0.02 * s.d); }
      else hide(i);
    } else {                                                            // motas doradas del amanecer
      const w = warmth(t); if (w <= 0.01) { hide(i); continue; }
      const a = t * 0.2 + s.a * 6.28, R = lerp(2, 12, s.e);
      goldPts.set(i, cx - R + s.b * R * 2 + 0.3 * Math.sin(a), 0.1 + s.c * 3.2 + 0.2 * Math.cos(a * 1.3), camera.position.z - 1.5 - s.d * R * 1.2, [1, 0.8, 0.45], 0.45 * w * (0.4 + 0.6 * s.a), 0.015 + 0.035 * s.e);
    }
  }
  goldPts.done();
}

// ------------------------------------------------------------------ 2D: halos, etiquetas, subtítulos
function halo(x, y, r, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${Math.min(1, a)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function vignette(a, rgb = '2,2,3') {
  const rg = ctx.createRadialGradient(W / 2, H * 0.5, W * 0.45, W / 2, H * 0.5, H * 0.72);
  rg.addColorStop(0, `rgba(${rgb},0)`); rg.addColorStop(1, `rgba(${rgb},${a})`);
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
}
function sunRays(x, y, a, t) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const r = mulberry32(77);
  for (let i = 0; i < 16; i++) {
    const th = Math.PI * 0.35 + i * 0.13 + (r() - 0.5) * 0.05, wd = 0.02 + r() * 0.03, op = (0.04 + r() * 0.05) * (0.8 + 0.2 * Math.sin(t * 0.8 + i)), Lr = 2000;
    const g = ctx.createRadialGradient(x, y, 0, x, y, Lr);
    g.addColorStop(0, `rgba(255,200,120,${op * a})`); g.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(th - wd) * Lr, y + Math.sin(th - wd) * Lr); ctx.lineTo(x + Math.cos(th + wd) * Lr, y + Math.sin(th + wd) * Lr); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
const coldRim = (a = 1) => ({ col: 'rgba(185,220,255,0.95)', dx: -1.6, dy: -1.6, wid: 1.9, blur: 5, a });
const goldRim = (a) => ({ col: 'rgba(255,208,130,0.95)', dx: 1.6, dy: -1.4, wid: 2.1, blur: 7, a });
// etiquetas frías de las excusas
const TAGS = ['CANSADO', 'NO ES EL MOMENTO', 'EL LUNES'];
function tagAnchors(t, A, J) {
  const head = J ? J.world(J.head) : A.hip.clone().add(V3(0, 0.9, 0));
  const sit = [V3(SITX - 0.62, 1.62, -1.0), V3(SITX + 0.82, 1.95, -1.0), V3(SITX + 0.05, 2.32, -1.0)];
  const mir = [mirPoint(0.3, 0.6), mirPoint(0.42, 0.34), mirPoint(0.36, 0.08)].map((p) => p.add(MIR_N.clone().multiplyScalar(0.05)));
  const fol = [head.clone().add(V3(-0.6, 0.25, 0)), head.clone().add(V3(0.65, 0.4, 0)), head.clone().add(V3(0.0, 0.75, 0))];
  const u1 = smooth(prog(t, EV.stand, WALK0() + 0.6)), u2 = smooth(prog(t, AT_MIRROR - 0.8, AT_MIRROR + 0.4));
  return sit.map((p, i) => p.clone().lerp(fol[i], u1).lerp(mir[i], u2));
}
function drawTag(txt, x, y, a, t, i, burst) {
  if (a <= 0.01) return;
  ctx.save(); ctx.font = `800 40px ${FONT}`; ctx.letterSpacing = '3px';
  const tw = ctx.measureText(txt).width, w = tw + 56, h = 70;
  x = clamp(x, SAFE.left + w / 2, W - SAFE.right - w / 2); y = clamp(y, SAFE.top + h / 2 + 10, H - SAFE.bottom - 330);
  y += 6 * Math.sin(t * 1.4 + i * 2);
  if (burst > 0) {
    // se rompe en pedazos que salen despedidos
    const r = mulberry32(31 + i);
    for (let k = 0; k < 7; k++) { const ox = (r() - 0.5) * w, oy = (r() - 0.5) * h, vx = ox * 5 + (r() - 0.5) * 300, vy = oy * 4 - 120 + 500 * burst; ctx.save(); ctx.globalAlpha = a * (1 - burst); ctx.translate(x + ox + vx * burst, y + oy + vy * burst); ctx.rotate((r() - 0.5) * 4 * burst); ctx.fillStyle = 'rgba(150,190,255,0.35)'; ctx.strokeStyle = 'rgba(200,225,255,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-20, -14); ctx.lineTo(24, -8); ctx.lineTo(6, 18); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    ctx.restore(); return;
  }
  ctx.globalAlpha = a;
  ctx.shadowColor = 'rgba(120,170,255,0.6)'; ctx.shadowBlur = 18;
  ctx.fillStyle = 'rgba(40,70,120,0.42)'; rrect(ctx, x - w / 2, y - h / 2, w, h, 16); ctx.fill();
  ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(190,220,255,0.85)'; ctx.lineWidth = 2.5; rrect(ctx, x - w / 2, y - h / 2, w, h, 16); ctx.stroke();
  ctx.fillStyle = '#e4efff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 2);
  ctx.restore();
}
function drawTags(t, A, J) {
  if (inFork(t) || t > T.SHATTER + 0.9) return;
  const P = tagAnchors(t, A, J);
  const ex = EV.excuses;
  const burst = smooth(prog(t, T.SHATTER, T.SHATTER + 0.8));
  const dim = t >= T.FORK1 ? 0.75 : 1;
  TAGS.forEach((txt, i) => {
    const a = smooth(prog(t, ex[i] - 0.05, ex[i] + 0.3)) * dim;
    const s = S(P[i]);
    drawTag(txt, s[0], s[1], a, t, i, burst);
  });
}
// subtítulos editoriales: 3-6 palabras, palabra clave en oro ámbar, degradado oscuro detrás
const SUB_Y = H - SAFE.bottom - 150;
function drawSub(t) {
  const b = SUBS.find((s) => t >= s.t0 && t < s.t1);
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, `rgba(4,4,8,${0.72 * a})`); g.addColorStop(0.7, `rgba(4,4,8,${0.72 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const near = SUBS.some((s) => t >= s.t0 - 0.3 && t < s.t1 + 0.3);
  band(SUB_Y - 120, SUB_Y + 70, near ? 1 : 0);
  if (!b) return;
  const a = smooth(prog(t, b.t0, b.t0 + 0.08)) * (1 - smooth(prog(t, b.t1 - 0.1, b.t1)));
  const pop = 1 - 0.08 * (1 - easeOut(prog(t, b.t0, b.t0 + 0.16)));
  const words = [];
  let key = false;
  for (const raw of b.text.split(' ')) { const st = raw.startsWith('*'), en = raw.replace(/[.,?!¿¡]*$/, '').endsWith('*'); if (st) key = true; words.push({ w: raw.replace(/\*/g, ''), key }); if (en) key = false; }
  ctx.save(); ctx.font = `900 64px ${FONT}`; ctx.letterSpacing = '1px';
  const sp = ctx.measureText(' ').width, ws = words.map((o) => ctx.measureText(o.w).width), tw = ws.reduce((s, v) => s + v, 0) + sp * (words.length - 1);
  const maxW = W - SAFE.left - SAFE.right - 30, sc = Math.min(1, maxW / tw) * pop;
  ctx.translate(TEXT_X, SUB_Y); ctx.scale(sc, sc); ctx.globalAlpha = a; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  let x = -tw / 2;
  words.forEach((o, i) => {
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(6,4,2,0.92)'; ctx.strokeText(o.w, x, 0);
    ctx.shadowColor = o.key ? 'rgba(255,180,80,0.65)' : 'rgba(0,0,0,0)'; ctx.shadowBlur = o.key ? 18 : 0;
    ctx.fillStyle = o.key ? '#ffc44f' : '#f6f1e8'; ctx.fillText(o.w, x, 0); ctx.shadowBlur = 0;
    x += ws[i] + sp;
  });
  ctx.restore();
}
function drawClosing(t) {
  const a1 = smooth(prog(t, EV.dia_uno - 0.05, EV.dia_uno + 0.35)), a2 = smooth(prog(t, EV.voice_end + 0.05, EV.voice_end + 0.35));
  if (a1 <= 0) return;
  const y = SAFE.top + 170;
  const g = ctx.createLinearGradient(0, y - 170, 0, y + 190); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, `rgba(4,4,8,${0.6 * a1})`); g.addColorStop(0.75, `rgba(4,4,8,${0.6 * a1})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, y - 170, W, 360);
  ctx.save(); ctx.font = `900 150px ${FONT}`; ctx.letterSpacing = '6px'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const s = 0.9 + 0.1 * easeOut(prog(t, EV.dia_uno, EV.dia_uno + 0.4));
  ctx.translate(TEXT_X, y + 40); ctx.scale(s, s); ctx.globalAlpha = a1;
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(8,4,2,0.9)'; ctx.strokeText('DÍA 1', 0, 0);
  ctx.shadowColor = 'rgba(255,180,80,0.8)'; ctx.shadowBlur = 30; ctx.fillStyle = '#ffc44f'; ctx.fillText('DÍA 1', 0, 0);
  ctx.restore();
  caption('HOY EMPIEZA TU DÍA UNO.', y + 125, a2, '#fff1d6', 54);
}

// ------------------------------------------------------------------ render
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const A = protoAt(tq);
  const f = inFork(t);
  // objetivos del golpe y del bloque (en el mundo)
  A.punchQ = mirPoint(-0.02, -0.04);
  applyCam(t, A);
  setLights(t);
  drawSky(t);
  drawWallClock(t); drawRain(t); updateDoor(t); drawCalendar(t);
  const shardPos = updateShards(t);
  const blk = updateBlock(tq, A);
  if (blk) { A.blockGripW = blk.grip; A.blockTopW = blk.top; }
  // protagonista: cálido tras el quiebre, frío antes; en la bifurcación es su reflejo (frío y translúcido)
  const w = warmth(t);
  const style = f ? { color: '#c8d8f4', back: '#8ea2c8', ink: '#0a1224', glow: 'rgba(150,190,255,0.45)', rim: coldRim(1), seed: 5, face: face({ ink: '#0a1224', ...(MOOD[A.mood] || {}) }) }
    : { color: '#f1e6d1', back: '#c2b49c', ink: '#120904', glow: w > 0.3 || A.cracks > 0.8 ? 'rgba(255,190,100,0.5)' : 'rgba(255,180,90,0.25)', rim: w > 0.5 || A.cracks > 0.8 ? goldRim(1) : coldRim(1), seed: 3, face: face({ ink: '#120904', ...(MOOD[A.mood] || {}) }) };
  const J = drawActor(PL[0], A, tq, fr, style);
  if (f) for (let i = 1; i < PL.length; i++) PL[i].m.visible = false; else silhouettes(tq, fr);
  if (!f) drawMirror(tq, A, fr);
  const chestW = J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2]);
  const handsW = J.world([(J.ha_l[0] + J.ha_r[0]) / 2, (J.ha_l[1] + J.ha_r[1]) / 2]);
  goldAt(t, chestW, shardPos, blk ? blk.p : null, blk ? blk.p : V3(A.hip.x + 0.42, 0.98, A.hip.z - 0.34));
  mistAt(t); dustAt(t);
  renderer.render(scene, camera);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  if (!f) {
    const lp = S(lampL.getWorldPosition(V3(0, 0, 0))); if (lp[2] < 1) halo(lp[0], lp[1], 200, '170,200,255', 0.35 * (1 - w));
    if (t >= 13 && t < T.SHATTER) { const mp = S(mirPoint(0, 0)); if (mp[2] < 1) halo(mp[0], mp[1], 420, '120,170,255', 0.16 + 0.1 * smooth(prog(t, 31, 39))); }
    if (A.cracks > 0.3) { const hs = S(chestW); halo(hs[0], hs[1], 240 + 80 * pulse(t, T.SHATTER, 0.4), '255,190,100', 0.22 * Math.min(1.5, A.cracks)); }
    if (w > 0.01) { const dp = S(V3(DOORX + 0.2, 1.4, 0.35)); if (dp[2] < 1) halo(dp[0], dp[1], 700, '255,180,100', 0.45 * w); }
    if (w > 0.01) { const sunS = S(SUN.position.clone()); if (sunS[2] < 1) { halo(sunS[0], sunS[1], 700, '255,190,110', 0.6 * w); sunRays(sunS[0], sunS[1], w, t); } }
    if (blk && t > 47.9 && t < 52) { const bp = S(blk.p); halo(bp[0], bp[1], 220, '255,200,110', 0.5 * (1 - smooth(prog(t, 49.6, 51.5))) + 0.4 * pulse(t, T.BLOCK, 0.4)); }
  } else {
    const gp = S(FORK_GLOW.s.position); if (gp[2] < 1) halo(gp[0], gp[1], 520, '210,225,255', 0.45);
    if (t >= EV.phone) { const pp = A.phoneQ && A.phone ? S(J.world(A.phoneQ)) : S(PHONE3.g.getWorldPosition(V3(0, 0, 0))); halo(pp[0], pp[1], 260, '110,160,255', 0.5); }
  }
  // gradación
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = f ? '#c4d2f0' : lerpC('#ced8f2', '#ffe9cf', w);
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const fl = Math.max(pulse(t, T.SHATTER, 0.16), 0.9 * win(t, 19.52, 19.86, 0.12), 0.7 * win(t, 30.38, 30.7, 0.12));
  if (fl > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = t > 40 ? `rgba(255,214,140,${0.5 * fl})` : `rgba(200,220,255,${0.55 * fl})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  vignette(lerp(0.62, 0.42, w));
  drawTags(t, A, J);
  drawSub(t);
  drawClosing(t);
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__state = { A, J };
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SUBS = TL.subs; T.END = TL.duration;
  // el último bloque deja paso al cierre editorial
  SUBS[SUBS.length - 1].t1 = Math.min(SUBS[SUBS.length - 1].t1, EV.voice_end + 0.08);
  MIRROR.g.children.forEach((c) => { if (c.geometry && c.geometry.parameters && Math.abs((c.geometry.parameters.depth || 0) - 0.03) < 1e-6) c.userData.back = true; });
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  return { ok: 1 };
};
window.__dbg = () => ({ PL, camera, protoAt, scene, THREE, V3, ROOM, FORK, MIRROR, BLK, SHARDS, XM, XB, BLOCK, MIR_N, mirPoint, EV, SUBS });
window.__ready = true;
