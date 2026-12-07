// S4 E02 (ES) - "NADIE PAGA TU ARRIENDO" - temporada 4, formato narrado cinematográfico, 100% original
// Sala de reuniones azul: siluetas que opinan alrededor de una mesa larga y se van de perfil, dejándolo solo bajo un foco.
// La factura ARRIENDO cae frente a él, carga solo el bloque DEUDAS, a las 05:00 sólo él se levanta. Todos opinan
// (burbujas frías), el crítico lleva 10 años en el mismo sofá polvoriento, alguien que se ahoga le da indicaciones desde
// el agua oscura. En "Apaga el ruido" apaga el celular (POWER OFF): las opiniones caen hechas polvo y se encienden sus
// grietas doradas. Al amanecer construye solo un puente dorado; dos leales a su lado y la multitud mirando desde la sombra.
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


// ------------------------------------------------------------------ medidas (cada decorado vive en su propia x)
const HX = 0, BX = -40, LX = 40, WX = 80, DX = 120;
// sala de reuniones: mesa larga azul fría
const TABLE = { x0: -2.8, x1: 2.8, z0: -1.2, z1: -0.2, top: 0.76 };
const HP = { x: 0, z: -1.58 };                                          // protagonista detrás de la mesa, en el centro
const HF = { x: 0, z: 0.85 };                                           // delante de la mesa (opiniones y quiebre)
const ROW1Z = -1.66, ROW2Z = -2.95;                                     // siluetas de pie alrededor de la mesa
const INV = { x: 0.04, z: -0.78 };                                      // la factura cae aquí, frente a él
// dormitorio de las 05:00 (mismo cuarto del E01, desplazado a BX)
const ROOMZ = -2.2, ROOMX = [-6.4, 4.0], ROOMH = 3.2;
const BED = { x0: -5.0, x1: -2.6, z0: -2.15, z1: -0.75, top: 0.46 };
const SITL = { x: -2.92, z: -1.05 };
const SIT = { x: BX + SITL.x, z: SITL.z };
const DOORX = 4.0, DOORZ = [-0.5, 1.2], DOORH = 2.62;
const CLK = { x: -2.1, y: 0.56, z: -1.67 };                             // despertador digital (local del dormitorio)
// sala del crítico: sofá azul con polvo de 10 años
const SOFA = { x0: LX - 2.4, x1: LX - 1.2, z0: -1.1, z1: -0.2, seat: 0.44 };
const CRIT = { x: SOFA.x0 + 0.6, z: -0.62 };
const LP = { x: LX + 1.35, z: 0.35 };
// agua oscura nocturna y muelle
const DOCK = { x0: WX - 7, x1: WX + 0.6, z0: -0.7, z1: 0.7, top: 0.35 };
const DROWN = { x: WX + 1.8, z: -0.5 };
// amanecer: acantilado y puente dorado
const SLAB = 0.8, SLAB_N = 8;
const slabX = (k) => DX + SLAB * k;
const CROWD_Z = -5.2;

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


// ------------------------------------------------------------------ dormitorio de las 05:00 (desplazado a BX)
const ROOM = new THREE.Group(); ROOM.position.x = BX; ROOM.visible = false; scene.add(ROOM);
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

// despertador digital 05:00 sobre una mesita junto a los pies de la cama (formato 24 h)
box(ROOM, darkWood, CLK.x - 0.25, CLK.x + 0.25, 0, 0.5, ROOMZ + 0.08, CLK.z - 0.0);
const ALARM_CLK = (() => {
  const g = new THREE.Group(); g.position.set(CLK.x, 0.5, CLK.z - 0.12); ROOM.add(g);
  box(g, stdM('#0c0e14', { roughness: 0.4, metalness: 0.4 }), -0.15, 0.15, 0, 0.12, -0.06, 0.06);
  const [c, cg] = canvas(512, 192); const tex = cvTex(c);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.1), basic(col('#ffffff'), { map: tex })); face.position.set(0, 0.06, 0.061); g.add(face);
  const L = new THREE.PointLight(col('#ff5a4a'), 0, 1.6, 1.6); L.position.set(0, 0.12, 0.2); g.add(L);
  return { g, c, cg, tex, L };
})();
// cuadro y póster en la pared del dormitorio
{
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.55), stdM('#2a3450', { roughness: 0.8 })); m.position.set(-0.9, 1.95, ROOMZ + 0.03); ROOM.add(m);
  const fr = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.61), trimM); fr.position.set(-0.9, 1.95, ROOMZ + 0.02); ROOM.add(fr);
}
const lampL = new THREE.PointLight(col('#b8d0ff'), 1.6, 6, 1.4); lampL.position.set(-5.47, 1.05, -1.75); ROOM.add(lampL);
const winL = new THREE.PointLight(col('#7a9ad8'), 2.2, 6, 1.2); winL.position.set(-2.85, 1.7, -1.6); ROOM.add(winL);
const RAIN = (() => {
  const [c, g] = canvas(512, 512); const tex = cvTex(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.45), basic(col('#ffffff'), { map: tex, transparent: true, depthWrite: false }));
  m.position.set(-2.85, 1.725, ROOMZ - 0.03); m.renderOrder = 4; ROOM.add(m);
  return { c, g, tex, m, drops: seeds(90, 7), streaks: seeds(60, 9) };
})();


// ------------------------------------------------------------------ texturas propias
function slatTex(base, line) {
  const [c, g] = canvas(512, 512), r = mulberry32(3);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) { g.fillStyle = line; g.fillRect(x, 0, 3, 512); g.fillStyle = 'rgba(255,255,255,0.03)'; g.fillRect(x + 4, 0, 10, 512); }
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 6, 2 + r() * 6); }
  return cvTex(c);
}
function boardTex() {
  const [c, g] = canvas(1024, 448), r = mulberry32(12);
  g.fillStyle = '#c9d4e6'; g.fillRect(0, 0, 1024, 448);
  g.strokeStyle = '#2a4a8a'; g.lineWidth = 6; g.lineJoin = 'round';
  // gráfico que sube y se cae, flechas y tachones (opiniones ajenas sobre su plan)
  g.beginPath(); g.moveTo(60, 380); for (let i = 1; i < 10; i++) g.lineTo(60 + i * 46, 380 - i * 22 + (r() - 0.5) * 40 + (i > 6 ? (i - 6) * 70 : 0)); g.stroke();
  g.strokeStyle = '#1a1e2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(50, 400); g.lineTo(520, 400); g.moveTo(50, 400); g.lineTo(50, 120); g.stroke();
  g.font = '900 54px "Inter", "DejaVu Sans", sans-serif'; g.fillStyle = '#2a3a6a'; g.fillText('MI PLAN', 600, 110);
  g.strokeStyle = '#a02828'; g.lineWidth = 8; g.beginPath(); g.moveTo(590, 125); g.lineTo(860, 60); g.stroke();
  g.font = '800 40px "Inter", "DejaVu Sans", sans-serif'; g.fillStyle = '#a02828'; g.fillText('¿Y SI FALLA?', 600, 200); g.fillText('MEJOR NO', 640, 270);
  g.strokeStyle = '#1a1e2a'; g.lineWidth = 5; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(800 + i * 40, 360, 22, 0, 7); g.stroke(); }
  return cvTex(c);
}
function invoiceTex() {
  const [c, g] = canvas(420, 560);
  g.fillStyle = '#eef3ff'; g.fillRect(0, 0, 420, 560);
  g.fillStyle = '#2a4a8a'; g.fillRect(0, 0, 420, 110);
  g.font = '900 62px "Inter", "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.fillText('ARRIENDO', 210, 78);
  g.font = '700 26px "Inter", "DejaVu Sans", sans-serif'; g.fillStyle = '#2a3a58'; g.textAlign = 'left';
  ['MES ACTUAL', 'VENCE: HOY', 'MORA: 2 MESES'].forEach((s, i) => g.fillText(s, 34, 170 + i * 48));
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(40,60,100,0.25)'; g.fillRect(34, 320 + i * 26, 250 + (i % 3) * 40, 10); }
  g.font = '900 64px "Inter", "DejaVu Sans", sans-serif'; g.textAlign = 'right'; g.fillStyle = '#1a2a48'; g.fillText('$ 850', 390, 500);
  g.save(); g.translate(300, 250); g.rotate(-0.3); g.strokeStyle = '#c0302a'; g.lineWidth = 6; g.strokeRect(-110, -34, 220, 68); g.font = '900 40px "Inter", "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.fillStyle = '#c0302a'; g.fillText('PAGAR', 0, 14); g.restore();
  return cvTex(c);
}
function debtTex(label) {
  const [c, g] = canvas(512, 512), r = mulberry32(37);
  g.fillStyle = '#1c1f28'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '170,190,230'},${r() * 0.07})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 6, 1 + r() * 6); }
  g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 12; g.strokeRect(6, 6, 500, 500);
  if (label) { g.font = '900 104px "Inter", "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#8ea6d4'; g.shadowColor = 'rgba(120,170,255,0.8)'; g.shadowBlur = 16; g.fillText(label, 256, 262); }
  return cvTex(c);
}
const T_SLAT = slatTex('#1e2840', 'rgba(0,0,0,0.45)');

// ------------------------------------------------------------------ sala de reuniones
const HALL = new THREE.Group(); scene.add(HALL);
const tableM = stdM('#2c3e62', { roughness: 0.28, metalness: 0.45 });
const hallFloor = stdM('#ffffff', { map: tiled(T_STONE, 7, 6), roughness: 0.4, metalness: 0.2, color: col('#55607a') });
const panelM = stdM('#ffffff', { map: tiled(T_SLAT, 5, 1), roughness: 0.85, metalness: 0.05 });
{
  const g = HALL;
  box(g, hallFloor, -7.5, 7.5, -0.06, 0, -4.4, 9);
  // pared del fondo con tres ventanales a la ciudad nocturna
  const WINS = [[-4.6, -3.0], [-0.8, 0.8], [3.0, 4.6]], WY = [0.95, 3.05], BZ = -4.4;
  let x = -7.5;
  for (const [a, b] of WINS) { box(g, panelM, x, a, 0, 3.7, BZ - 0.15, BZ); x = b; }
  box(g, panelM, x, 7.5, 0, 3.7, BZ - 0.15, BZ);
  for (const [a, b] of WINS) {
    box(g, panelM, a, b, 0, WY[0], BZ - 0.15, BZ); box(g, panelM, a, b, WY[1], 3.7, BZ - 0.15, BZ);
    for (const [x0, x1, y0, y1] of [[a - 0.05, b + 0.05, WY[0] - 0.05, WY[0]], [a - 0.05, b + 0.05, WY[1], WY[1] + 0.05], [a - 0.05, a, WY[0], WY[1]], [b, b + 0.05, WY[0], WY[1]], [(a + b) / 2 - 0.02, (a + b) / 2 + 0.02, WY[0], WY[1]]]) box(g, trimM, x0, x1, y0, y1, BZ - 0.1, BZ + 0.03);
    for (let k = 0; k < 9; k++) { const yy = WY[0] + 0.25 + k * 0.21; box(g, stdM('#5a6a8a', { roughness: 0.6 }), a + 0.04, b - 0.04, yy, yy + 0.012, BZ + 0.05, BZ + 0.08); }   // persiana
  }
  const city = new THREE.Mesh(new THREE.PlaneGeometry(34, 14), basic(col('#ffffff'), { map: T_CITY, fog: false })); city.position.set(0, 2.0, -16); g.add(city);
  box(g, panelM, -7.65, -7.5, 0, 3.7, -4.4, 9); box(g, panelM, 7.5, 7.65, 0, 3.7, -4.4, 9);
  box(g, stdM('#10141e', { roughness: 1 }), -7.5, 7.5, 3.7, 3.75, -4.4, 9);
  box(g, trimM, -7.5, 7.5, 0, 0.1, BZ, BZ + 0.03);
  // pizarra con un plan tachado
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.0 * 2.3, 0.44 * 2.3), new THREE.MeshStandardMaterial({ map: boardTex(), roughness: 0.6, emissive: col('#ffffff'), emissiveMap: boardTex(), emissiveIntensity: 0.12 }));
  board.position.set(-1.95, 2.0, BZ + 0.05); board.rotation.y = 0; g.add(board);
  box(g, trimM, -3.13, -0.77, 1.47, 1.5, BZ + 0.02, BZ + 0.12);
  // mesa larga: tablero, canto frío y dos pies
  box(g, tableM, TABLE.x0, TABLE.x1, TABLE.top - 0.06, TABLE.top, TABLE.z0, TABLE.z1);
  box(g, basic(col('#6a9ae8')), TABLE.x0, TABLE.x1, TABLE.top - 0.035, TABLE.top - 0.025, TABLE.z1, TABLE.z1 + 0.004);
  box(g, stdM('#1e2a44', { roughness: 0.5, metalness: 0.3 }), TABLE.x0 + 0.12, TABLE.x1 - 0.12, 0.2, TABLE.top - 0.06, -0.74, -0.7);   // faldón: no se ven piernas bajo la mesa
  for (const xx of [-1.9, 1.9]) { box(g, stdM('#1a2236', { metalness: 0.6, roughness: 0.4 }), xx - 0.08, xx + 0.08, 0, TABLE.top - 0.06, -0.8, -0.6); box(g, stdM('#1a2236', { metalness: 0.6, roughness: 0.4 }), xx - 0.35, xx + 0.35, 0, 0.04, -0.95, -0.45); }
  // portátiles cerrados, papeles y vasos
  const r = mulberry32(21);
  for (const xx of [-1.5, -0.8, 0.8, 1.5]) {
    box(g, stdM('#3a4458', { metalness: 0.7, roughness: 0.3 }), xx - 0.17, xx + 0.17, TABLE.top, TABLE.top + 0.02, -1.12, -0.88);
    const ppr = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.27), stdM('#c8d0e0', { roughness: 0.9 })); ppr.rotation.set(-Math.PI / 2, 0, (r() - 0.5) * 0.6); ppr.position.set(xx + 0.25, TABLE.top + 0.002, -0.6); g.add(ppr);
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.11, 14), stdM('#a8c8ff', { transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.2 })); gl.position.set(xx - 0.3, TABLE.top + 0.055, -0.45); g.add(gl);
  }
  cyl(g, stdM('#9ac0ff', { transparent: true, opacity: 0.4, roughness: 0.05 }), 0.75, TABLE.top, TABLE.top + 0.26, -0.45, 0.07, 0.05, 16);
  // sillas apartadas en los extremos y contra la pared
  const chairM = stdM('#1c2232', { roughness: 0.6, metalness: 0.3 });
  const chair = (cx, cz, ry) => { const c = new THREE.Group(); c.position.set(cx, 0, cz); c.rotation.y = ry; g.add(c); box(c, chairM, -0.23, 0.23, 0.42, 0.48, -0.23, 0.23); box(c, chairM, -0.23, 0.23, 0.48, 0.98, -0.25, -0.2); cyl(c, chairM, 0, 0.05, 0.42, 0, 0.03, 0.03, 8); box(c, chairM, -0.25, 0.25, 0, 0.04, -0.04, 0.04); box(c, chairM, -0.04, 0.04, 0, 0.04, -0.25, 0.25); };
  chair(-3.35, -0.75, Math.PI / 2 - 0.3); chair(3.35, -0.6, -Math.PI / 2 + 0.4);
  for (const xx of [-5.8, -5.1, 5.1, 5.8]) chair(xx, -3.9, 0);
  // plantas en las esquinas
  for (const xx of [-6.6, 6.6]) {
    cyl(g, stdM('#2a3040', { roughness: 0.8 }), xx, 0, 0.55, -3.7, 0.24, 0.3, 16);
    for (let k = 0; k < 9; k++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.2 + r() * 0.12, 8, 6), stdM('#1e3a3a', { roughness: 1 })); lf.position.set(xx + (r() - 0.5) * 0.5, 0.75 + r() * 0.9, -3.7 + (r() - 0.5) * 0.4); g.add(lf); }
  }
}
// lámparas colgantes (luz fría) y foco central
const PEND = [-1.8, 0, 1.8].map((x) => {
  const g = new THREE.Group(); g.position.set(x, 2.55, -0.7); HALL.add(g);
  cyl(g, stdM('#141a26', { metalness: 0.6, roughness: 0.4 }), 0, 0, 0.18, 0, 0.32, 0.12, 24);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), basic(col('#cfe0ff'))); disc.rotation.x = Math.PI / 2; disc.position.y = 0.005; g.add(disc);
  cyl(g, stdM('#141a26'), 0, 0.18, 1.2, 0, 0.008, 0.008, 6);
  const L = new THREE.PointLight(col('#a8c4ff'), 3.0, 7, 1.3); L.position.y = -0.2; g.add(L);
  return { g, disc, L };
});
const SPOT = (() => {
  const L = new THREE.SpotLight(col('#d8e4ff'), 0, 9, 0.32, 0.5, 1.2); L.position.set(0, 3.6, 0); HALL.add(L); HALL.add(L.target);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.05, 3.6, 40, 1, true), new THREE.MeshBasicMaterial({ color: col('#bcd0ff'), transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
  cone.position.y = 1.8; cone.renderOrder = 6; HALL.add(cone);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.95, 40), new THREE.MeshBasicMaterial({ map: dotTexture(0.35), color: col('#bcd0ff'), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = 0.004; pool.renderOrder = 2; HALL.add(pool);
  return { L, cone, pool };
})();
// factura luminosa y bloque DEUDAS
const INVOICE = (() => {
  const t = invoiceTex();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.21 * 1.75, 0.28 * 1.75), new THREE.MeshStandardMaterial({ map: t, emissive: col('#ffffff'), emissiveMap: t, emissiveIntensity: 0.6, roughness: 0.8, side: THREE.DoubleSide }));
  m.visible = false; HALL.add(m);
  const L = new THREE.PointLight(col('#b8d0ff'), 0, 2.2, 1.5); HALL.add(L);
  return { m, L };
})();
const DEBT = (() => {
  const s = 0.44, side = stdM('#ffffff', { map: debtTex(null), roughness: 0.7, metalness: 0.2 }), front = stdM('#ffffff', { map: debtTex('DEUDAS'), roughness: 0.7, metalness: 0.2, emissive: col('#ffffff'), emissiveMap: debtTex('DEUDAS'), emissiveIntensity: 0.35 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), [side, side, side, side, front, side]); m.visible = false; HALL.add(m);
  return { m, s };
})();


// ------------------------------------------------------------------ la sala del crítico: 10 años en el mismo sofá
function paperTex(seed) {
  const [c, g] = canvas(512, 512), r = mulberry32(seed);
  g.fillStyle = '#2a3346'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < 512; x += 64) { g.fillStyle = 'rgba(160,180,220,0.07)'; g.beginPath(); g.moveTo(x, y + 10); g.lineTo(x + 14, y + 32); g.lineTo(x, y + 54); g.lineTo(x - 14, y + 32); g.closePath(); g.fill(); }
  for (let i = 0; i < 26; i++) { const x = r() * 512, y = r() * 512, R = 20 + r() * 70; const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, 'rgba(70,60,40,0.18)'); gr.addColorStop(1, 'rgba(70,60,40,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
  return cvTex(c);
}
function dustyTex(base, seed) {
  const [c, g] = canvas(512, 512), r = mulberry32(seed);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(200,205,215,${r() * 0.16})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3); }
  for (let i = 0; i < 30; i++) { const x = r() * 512, y = r() * 512, R = 30 + r() * 80; const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, 'rgba(190,195,205,0.14)'); gr.addColorStop(1, 'rgba(190,195,205,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
  return cvTex(c);
}
function signTex() {
  const [c, g] = canvas(1024, 352), r = mulberry32(44);
  g.fillStyle = '#5a4630'; g.fillRect(0, 0, 1024, 352);
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(0,0,0,${0.08 + r() * 0.1})`; g.lineWidth = 2 + r() * 3; g.beginPath(); const y = r() * 352; g.moveTo(0, y); g.bezierCurveTo(300, y + (r() - 0.5) * 30, 700, y + (r() - 0.5) * 30, 1024, y + (r() - 0.5) * 20); g.stroke(); }
  g.strokeStyle = 'rgba(20,12,6,0.8)'; g.lineWidth = 14; g.strokeRect(7, 7, 1010, 338);
  g.font = '900 132px "Inter", "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillText('10 AÑOS IGUAL', 518, 186);
  g.fillStyle = '#e8eef8'; g.fillText('10 AÑOS IGUAL', 512, 178);
  for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(210,210,215,${r() * 0.12})`; g.fillRect(r() * 1024, r() * 352, 1 + r() * 3, 1 + r() * 3); }
  return cvTex(c);
}
function boxTex(label) {
  const [c, g] = canvas(512, 512), r = mulberry32(52);
  g.fillStyle = '#8a6a44'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = 'rgba(60,40,20,0.35)'; g.fillRect(0, 230, 512, 50);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(215,215,220,${r() * 0.15})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3); }
  if (label) { g.font = '900 86px "Inter", "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a1a0c'; g.fillText(label, 256, 380); g.font = '700 36px "Inter", "DejaVu Sans", sans-serif'; g.fillText('SIN ABRIR', 256, 450); }
  return cvTex(c);
}
const LIV = new THREE.Group(); LIV.visible = false; scene.add(LIV);
const SIGN = (() => {
  const t = signTex();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.52), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, emissive: col('#ffffff'), emissiveMap: t, emissiveIntensity: 0.05 }));
  m.position.set(SOFA.x0 + 0.62, 2.02, -2.57); m.rotation.z = -0.04; LIV.add(m);
  for (const dx of [-0.55, 0.55]) rod(LIV, stdM('#2a2a2a'), V3(SOFA.x0 + 0.62 + dx, 2.28 - 0.02 * dx, -2.565), V3(SOFA.x0 + 0.62, 2.62, -2.565), 0.006, 6);
  const L = new THREE.PointLight(col('#c8d8ff'), 0, 3, 1.4); L.position.set(SOFA.x0 + 0.62, 2.0, -1.8); LIV.add(L);
  return { m, L };
})();
const PROJ = (() => {
  const side = stdM('#ffffff', { map: boxTex(null), roughness: 0.95 }), front = stdM('#ffffff', { map: boxTex('PROYECTO'), roughness: 0.95, emissive: col('#ffffff'), emissiveMap: boxTex('PROYECTO'), emissiveIntensity: 0.04 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.5), [side, side, side, side, front, side]); m.position.set(LX - 0.3, 0.24, -1.72); m.rotation.y = -0.12; LIV.add(m);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.02, 0.52), side); lid.position.set(LX - 0.3, 0.49, -1.72); lid.rotation.y = -0.12; LIV.add(lid);
  return { m, front };
})();
const TV = (() => {
  const g = new THREE.Group(); g.position.set(LX + 0.35, 0, -1.95); g.rotation.y = -0.55; LIV.add(g);
  box(g, stdM('#2a2018', { roughness: 0.7 }), -0.55, 0.55, 0, 0.45, -0.22, 0.22);
  box(g, stdM('#0c0e12', { roughness: 0.4, metalness: 0.4 }), -0.5, 0.5, 0.5, 1.1, -0.06, 0.02);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.54), basic(col('#4a6aa0'))); scr.position.set(0, 0.8, 0.025); g.add(scr);
  box(g, stdM('#0c0e12'), -0.06, 0.06, 0.45, 0.5, -0.05, 0.05);
  const L = new THREE.PointLight(col('#7aa0ff'), 1.8, 4, 1.3); L.position.set(0, 0.85, 0.6); g.add(L);
  return { g, scr, L };
})();
{
  const g = LIV;
  box(g, stdM('#ffffff', { map: tiled(T_WOOD, 3, 3), roughness: 0.7, color: col('#7a7a86') }), LX - 4.8, LX + 4.8, -0.06, 0, -2.6, 7);
  const wp = stdM('#ffffff', { map: tiled(paperTex(61), 5, 2), roughness: 0.95 });
  box(g, wp, LX - 4.8, LX + 4.8, 0, 3.1, -2.75, -2.6);
  box(g, wp, LX - 4.95, LX - 4.8, 0, 3.1, -2.6, 7); box(g, wp, LX + 4.8, LX + 4.95, 0, 3.1, -2.6, 7);
  box(g, stdM('#14161c', { roughness: 1 }), LX - 4.8, LX + 4.8, 3.1, 3.15, -2.6, 7);
  box(g, stdM('#2a2220', { roughness: 0.8 }), LX - 4.8, LX + 4.8, 0, 0.1, -2.6, -2.57);
  // persiana cerrada con rendijas de luz fría
  const WX0 = LX + 1.5, WX1 = LX + 3.1;
  box(g, trimM, WX0 - 0.05, WX1 + 0.05, 0.95, 2.45, -2.6, -2.55);
  for (let k = 0; k < 14; k++) { const yy = 1.0 + k * 0.1; box(g, stdM('#8a92a6', { roughness: 0.7, emissive: col('#3a4a6a'), emissiveIntensity: 0.25 }), WX0, WX1, yy, yy + 0.075, -2.55, -2.53); }
  // sofá azul cubierto de polvo (respaldo hacia -x)
  const fab = stdM('#ffffff', { map: dustyTex('#4a5e90', 71), roughness: 1 }), fabD = stdM('#ffffff', { map: dustyTex('#34446e', 73), roughness: 1 });
  box(g, fabD, SOFA.x0, SOFA.x1, 0, SOFA.seat - 0.12, SOFA.z0, SOFA.z1);
  box(g, fab, SOFA.x0 + 0.18, SOFA.x1, SOFA.seat - 0.12, SOFA.seat, SOFA.z0 + 0.14, SOFA.z1 - 0.14);
  box(g, fab, SOFA.x0, SOFA.x0 + 0.2, SOFA.seat - 0.12, 1.02, SOFA.z0, SOFA.z1);
  box(g, fab, SOFA.x0, SOFA.x1, SOFA.seat - 0.12, 0.66, SOFA.z0, SOFA.z0 + 0.14);
  box(g, fab, SOFA.x0, SOFA.x1, SOFA.seat - 0.12, 0.66, SOFA.z1 - 0.14, SOFA.z1);
  for (const [x, z] of [[SOFA.x0 + 0.05, SOFA.z0 + 0.05], [SOFA.x1 - 0.05, SOFA.z0 + 0.05], [SOFA.x0 + 0.05, SOFA.z1 - 0.05], [SOFA.x1 - 0.05, SOFA.z1 - 0.05]]) cyl(g, darkWood, x, -0.0, 0.06, z, 0.03, 0.03, 8);
  const cush = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.4), fab); cush.position.set(SOFA.x0 + 0.3, 0.68, SOFA.z0 + 0.38); cush.rotation.z = -0.2; g.add(cush);
  // lámpara de pie con telaraña, periódicos viejos, alfombra gastada, reloj parado, calendario de hace años
  cyl(g, stdM('#3a3a40', { metalness: 0.5, roughness: 0.5 }), LX - 3.2, 0, 1.55, -1.95, 0.03, 0.02, 8);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.3, 20, 1, true), stdM('#ffffff', { map: dustyTex('#8a8070', 75), side: THREE.DoubleSide, emissive: col('#4a4030'), emissiveIntensity: 0.6 })); shade.position.set(LX - 3.2, 1.62, -1.95); g.add(shade);
  cyl(g, stdM('#3a3a40'), LX - 3.2, 0, 0.03, -1.95, 0.2, 0.2, 16);
  const web = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints((() => { const p = [], c = V3(LX - 3.2, 1.75, -1.95), e = [V3(LX - 4.78, 2.4, -2.58), V3(LX - 3.6, 3.08, -2.58), V3(LX - 4.78, 1.4, -2.2)]; for (const q of e) { p.push(c, q); } for (let k = 1; k < 6; k++) for (let i = 0; i < 3; i++) { p.push(c.clone().lerp(e[i], k / 6), c.clone().lerp(e[(i + 1) % 3], k / 6)); } return p; })()), new THREE.LineBasicMaterial({ color: col('#c8ccd8'), transparent: true, opacity: 0.4 }));
  g.add(web);
  const r = mulberry32(81);
  for (let k = 0; k < 7; k++) box(g, stdM(['#b8b4a8', '#a8a498', '#c8c4b8'][k % 3], { roughness: 1 }), SOFA.x1 + 0.15, SOFA.x1 + 0.6, 0.0 + k * 0.035, 0.03 + k * 0.035, -0.25 + (r() - 0.5) * 0.06, 0.1 + (r() - 0.5) * 0.06);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), stdM('#ffffff', { map: dustyTex('#3a2e38', 77), roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(LX - 0.6, 0.004, -0.4); g.add(rug);
  const cg = new THREE.Group(); cg.position.set(LX + 0.95, 2.15, -2.59); g.add(cg);
  const cf = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), stdM('#c8c8c0', { roughness: 0.8 })); cf.position.z = 0.02; cg.add(cf);
  const hand = (a, L, w) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(w, L), basic(col('#1a1a1a'))); h.position.set(Math.sin(a) * L / 2, Math.cos(a) * L / 2, 0.025); h.rotation.z = -a; cg.add(h); };
  hand(0.3, 0.11, 0.018); hand(2.1, 0.16, 0.012);
  const ct = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.02, 8, 32), stdM('#3a3026')); ct.position.z = 0.02; cg.add(ct);
  // mesita con mando y plato
  box(g, darkWood, SOFA.x1 + 0.05, SOFA.x1 + 0.55, 0, 0.4, -1.05, -0.65);
  box(g, stdM('#0c0c10'), SOFA.x1 + 0.2, SOFA.x1 + 0.36, 0.4, 0.42, -0.9, -0.84);
}
const livL = new THREE.PointLight(col('#a8b8d8'), 3.2, 9, 1.1); livL.position.set(LX - 0.5, 2.8, 0.4); LIV.add(livL);
const sofaL = new THREE.PointLight(col('#b8c8f0'), 2.6, 4.5, 1.3); sofaL.position.set(SOFA.x1 + 0.6, 1.7, 0.9); LIV.add(sofaL);
const livRim = new THREE.PointLight(col('#9ec4ff'), 2.2, 7, 1.2); livRim.position.set(LX + 2.6, 1.8, 1.4); LIV.add(livRim);


// ------------------------------------------------------------------ agua oscura nocturna y muelle firme
const WATER = new THREE.Group(); WATER.visible = false; scene.add(WATER);
const WAVES = (() => {
  const [c, g] = canvas(1024, 1024); const tex = cvTex(c, [10, 10]);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 80), new THREE.MeshStandardMaterial({ color: col('#0e1a2e'), roughness: 0.22, metalness: 0.55, map: tex, emissive: col('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.35 }));
  m.rotation.x = -Math.PI / 2; m.position.set(WX + 5, 0, -30); WATER.add(m);
  return { c, g, tex, m, s: seeds(160, 88) };
})();
const MOON_STREAK = (() => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 46), new THREE.MeshBasicMaterial({ map: dotTexture(0.05), color: col('#9ab8ff'), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(WX + 3.5, 0.01, -26); m.renderOrder = 3; WATER.add(m); return m;
})();
const RIPPLES = Array.from({ length: 4 }, () => {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.96, 1.0, 64), new THREE.MeshBasicMaterial({ color: col('#b8d0ff'), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.set(DROWN.x, 0.012, DROWN.z); m.renderOrder = 4; WATER.add(m); return m;
});
{
  const g = WATER, plank = stdM('#ffffff', { map: tiled(T_WOOD, 1, 4), roughness: 0.8, color: col('#8a8e9a') });
  for (let x = DOCK.x0; x < DOCK.x1 - 0.01; x += 0.2) box(g, plank, x, Math.min(DOCK.x1, x + 0.185), DOCK.top - 0.05, DOCK.top, DOCK.z0, DOCK.z1);
  box(g, darkWood, DOCK.x0, DOCK.x1, DOCK.top - 0.14, DOCK.top - 0.05, DOCK.z0 + 0.02, DOCK.z0 + 0.12);
  box(g, darkWood, DOCK.x0, DOCK.x1, DOCK.top - 0.14, DOCK.top - 0.05, DOCK.z1 - 0.12, DOCK.z1 - 0.02);
  for (let x = DOCK.x0 + 0.3; x <= DOCK.x1; x += 1.5) for (const z of [DOCK.z0 - 0.02, DOCK.z1 + 0.02]) cyl(g, stdM('#2a2420', { roughness: 0.9 }), Math.min(x, DOCK.x1 - 0.08), -2.0, DOCK.top + 0.12, z, 0.09, 0.09, 12);
  // poste con farol frío al final del muelle
  cyl(g, darkWood, DOCK.x1 - 0.1, DOCK.top, 1.55, DOCK.z0 + 0.06, 0.045, 0.045, 10);
  const lan = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), stdM('#cfe0ff', { emissive: col('#9ab8ff'), emissiveIntensity: 1.6 })); lan.position.set(DOCK.x1 - 0.1, 1.68, DOCK.z0 + 0.06); g.add(lan);
  box(g, stdM('#1a1e26', { metalness: 0.6 }), DOCK.x1 - 0.2, DOCK.x1 + 0.0, 1.79, 1.82, DOCK.z0 - 0.04, DOCK.z0 + 0.16);
  // bolardo y cuerda
  cyl(g, stdM('#1a1e26', { metalness: 0.6, roughness: 0.4 }), DOCK.x1 - 1.2, DOCK.top, DOCK.top + 0.22, DOCK.z1 - 0.22, 0.07, 0.06, 12);
  // orilla lejana: colinas oscuras con pocas luces
  const hills = new THREE.Mesh(new THREE.PlaneGeometry(160, 26), new THREE.MeshBasicMaterial({ map: ridgeTex(91, 0.3, 3), transparent: true, depthWrite: false, fog: false, toneMapped: false, color: col('#0a1020') }));
  hills.position.set(WX + 10, -1.0, -62); hills.renderOrder = -3; g.add(hills);
  const lights = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute((() => { const a = [], r = mulberry32(5); for (let i = 0; i < 40; i++) a.push(WX - 40 + r() * 100, 0.4 + r() * 1.2, -60); return a; })(), 3)), new THREE.PointsMaterial({ color: col('#ffd08a'), size: 0.25, transparent: true, opacity: 0.6, fog: false }));
  g.add(lights);
}
const STARS = (() => {
  const a = [], r = mulberry32(14);
  for (let i = 0; i < 260; i++) { const th = r() * Math.PI * 2, ph = 0.08 + r() * 1.2, R = 250; a.push(Math.cos(th) * Math.cos(ph) * R, Math.sin(ph) * R, Math.sin(th) * Math.cos(ph) * R); }
  const p = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(a, 3)), new THREE.PointsMaterial({ color: col('#dfe8ff'), size: 0.9, sizeAttenuation: true, transparent: true, opacity: 0.8, fog: false, depthWrite: false }));
  p.renderOrder = -9; scene.add(p); return p;
})();
const lanternL = new THREE.PointLight(col('#a8c4ff'), 5, 7, 1.2); lanternL.position.set(DOCK.x1 - 0.1, 1.6, DOCK.z0 + 0.4); WATER.add(lanternL);
const waterRim = new THREE.PointLight(col('#9ec4ff'), 3, 8, 1.2); waterRim.position.set(WX + 1.6, 1.6, 2.2); WATER.add(waterRim);

// ------------------------------------------------------------------ amanecer: acantilado, puente dorado que él mismo construye
const DAWN = new THREE.Group(); DAWN.visible = false; scene.add(DAWN);
function goldTex() {
  const [c, g] = canvas(512, 256), r = mulberry32(33);
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ffe2a0'); gr.addColorStop(0.5, '#e8a848'); gr.addColorStop(1, '#a86a24');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '90,50,10' : '255,245,210'},${r() * 0.12})`; g.fillRect(r() * 512, r() * 256, 1 + r() * 5, 1 + r() * 5); }
  for (let k = 0; k < 3; k++) { let x = r() * 512, y = 0; g.beginPath(); g.moveTo(x, y); while (y < 256) { x += (r() - 0.5) * 60; y += 25 + r() * 30; g.lineTo(x, y); } g.strokeStyle = 'rgba(255,250,220,0.8)'; g.lineWidth = 3; g.stroke(); }
  g.strokeStyle = 'rgba(90,50,10,0.6)'; g.lineWidth = 8; g.strokeRect(4, 4, 504, 248);
  return cvTex(c);
}
const T_GOLD = goldTex();
const SLABS = Array.from({ length: SLAB_N }, (_, k) => {
  const g = new THREE.Group(); DAWN.add(g);
  const mat = new THREE.MeshStandardMaterial({ map: T_GOLD, color: col('#ffffff'), roughness: 0.35, metalness: 0.75, emissive: col('#ffb050'), emissiveMap: T_GOLD, emissiveIntensity: 0.35 });
  const deck = box(g, mat, -SLAB / 2 + 0.01, SLAB / 2 - 0.01, -0.2, 0, -0.58, 0.58);
  const rail = box(g, mat, -SLAB / 2, SLAB / 2, 0.72, 0.78, -0.62, -0.56);
  box(g, mat, -0.03, 0.03, 0, 0.72, -0.62, -0.56);
  const pil = cyl(g, mat, 0, -7, -0.2, 0, 0.07, 0.1, 10);
  rod(g, mat, V3(-SLAB / 2, -0.2, 0), V3(0, -1.4, 0), 0.035, 8); rod(g, mat, V3(SLAB / 2, -0.2, 0), V3(0, -1.4, 0), 0.035, 8);
  g.position.set(slabX(k) + SLAB / 2, 0, 0); g.visible = false;
  return { g, mat };
});
const GHOST = (() => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(14, 0.04, 1.16), new THREE.MeshBasicMaterial({ color: col('#ffc870'), transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.position.set(slabX(SLAB_N) + 7, -0.02, 0); m.renderOrder = 5; DAWN.add(m); return m;
})();
{
  const g = DAWN, sm = stoneM(T_STONE, 8, 6, '#b0a49a'), rock = stdM('#ffffff', { map: tiled(T_ROCK, 4, 4), roughness: 0.95, color: col('#8a7a70') });
  box(g, sm, DX - 12, DX, -0.3, 0, -9, 7);                              // meseta
  box(g, sm, DX, DX + 5.4, -0.3, 0, -9, -3.6);                          // repisa del fondo (la multitud mira desde aquí)
  box(g, rock, DX - 12, DX, -16, -0.3, -9, 7); box(g, rock, DX, DX + 5.4, -16, -0.3, -9, -3.6);
  const r = mulberry32(64);
  for (let i = 0; i < 16; i++) { const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15 + r() * 0.4, 0), rock); rk.position.set(DX - 10 + r() * 8.5, 0.05, -8 + r() * 4.2); rk.rotation.set(r() * 3, r() * 3, r() * 3); g.add(rk); }
  for (let i = 0; i < 6; i++) { const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12 + r() * 0.2, 0), rock); rk.position.set(DX - 4 + r() * 3.3, 0.03, 1.2 + r() * 4); rk.rotation.set(r() * 3, r() * 3, r() * 3); g.add(rk); }
  // pared de roca en sombra detrás de la multitud
  box(g, stdM('#ffffff', { map: tiled(T_ROCK, 6, 1), roughness: 1, color: col('#4a3a3a') }), DX - 12, DX + 5.4, 0, 1.9, -8.6, -7.4);
  for (let i = 0; i < 12; i++) { const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4 + r() * 0.6, 0), stdM('#3a2c2c', { roughness: 1 })); rk.position.set(DX - 11 + i * 1.4, 1.8 + r() * 0.3, -8.0 - r() * 0.4); rk.scale.y = 0.6; rk.rotation.set(r() * 3, r() * 3, r() * 3); g.add(rk); }
  // el otro lado del cañón, lejos y en bruma
  box(g, rock, DX + 16, DX + 40, -16, -0.6, -12, 10);
  // andamio dorado inicial en el borde (de donde arranca la obra)
  const gm = stdM('#d89a48', { roughness: 0.4, metalness: 0.7, emissive: col('#ff9a40'), emissiveIntensity: 0.25 });
  for (const z of [-0.62, 0.62]) cyl(g, gm, DX - 0.06, 0, 1.4, z, 0.05, 0.05, 10);
  box(g, gm, DX - 0.1, DX - 0.02, 1.35, 1.42, -0.66, 0.66);
  // bloques dorados apilados que él usa
  for (let i = 0; i < 4; i++) box(g, new THREE.MeshStandardMaterial({ map: T_GOLD, roughness: 0.35, metalness: 0.75, emissive: col('#ffb050'), emissiveMap: T_GOLD, emissiveIntensity: 0.25 }), DX - 1.9 + (i % 2) * 0.42, DX - 1.5 + (i % 2) * 0.42, Math.floor(i / 2) * 0.3, Math.floor(i / 2) * 0.3 + 0.28, -1.5, -1.1);
}
const dawnFill = new THREE.PointLight(col('#ffc890'), 6, 14, 1.0); dawnFill.position.set(DX + 2.5, 2.6, 3.0); DAWN.add(dawnFill);
const slabGlow = new THREE.PointLight(col('#ffb050'), 0, 4, 1.4); DAWN.add(slabGlow);

// ------------------------------------------------------------------ luces globales
const hemi = new THREE.HemisphereLight(col('#6a80b8'), col('#0a0c14'), 0.8); scene.add(hemi);
const moonL = new THREE.DirectionalLight(col('#a8c4ff'), 1.3); moonL.position.set(-2, 5, -8); scene.add(moonL);
const keyL = new THREE.DirectionalLight(col('#b4c4e4'), 0.6); keyL.position.set(3, 5, 8); scene.add(keyL);
const sunL = new THREE.DirectionalLight(col('#ffb870'), 0); sunL.position.set(40, 6, -30); scene.add(sunL);

// ------------------------------------------------------------------ partículas y planos
const MIST_N = 90, mistPts = softPoints(MIST_N, SOFT, 3, THREE.NormalBlending), MIS = seeds(MIST_N, 71);
const GOLD_N = 320, goldPts = softPoints(GOLD_N, DOT, 13, THREE.AdditiveBlending), GOS = seeds(GOLD_N, 47);
const DUST_N = 160, dustPts = softPoints(DUST_N, SOFT, 13, THREE.NormalBlending), DUS = seeds(DUST_N, 43);
const SPRAY_N = 90, sprayPts = softPoints(SPRAY_N, DOT, 12, THREE.AdditiveBlending), SPS = seeds(SPRAY_N, 29);
// planos: 0 protagonista, 1-2 secundarios, 3-4 grupos (filas de siluetas / multitud)
const PL = [actorPlane(9, 1536, 3.4), actorPlane(8, 1024, 3.0), actorPlane(8, 1024, 3.0), actorPlane(7, 2560, 7.0), actorPlane(7, 2560, 7.0)];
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
const UPM = 1 / MPU;                                                     // unidades del rig por metro

// ------------------------------------------------------------------ guion (tiempos de la voz en build/timeline.json)
let EV = null, SUBS = [];
const T = { END: 65.8, INV0: 14.0, DEBT0: 16.0, BED0: 18.3, OPIN0: 23.0, LIV0: 29.45, WAT0: 40.85, QUI0: 44.45, DAWN0: 51.95 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
function setAt(t) {
  if (t < T.BED0) return 'hall';
  if (t < T.OPIN0) return 'bed';
  if (t < T.LIV0) return 'hall';
  if (t < T.WAT0) return 'liv';
  if (t < T.QUI0) return 'water';
  if (t < T.DAWN0) return 'hall';
  return 'dawn';
}
const powerU = (t) => smooth(prog(t, EV.power, EV.power + 0.6));          // 0 antes del POWER OFF, 1 después
const dawnU = (t) => (t >= T.DAWN0 ? 1 : 0);

// ------------------------------------------------------------------ poses (y hacia abajo; 0 = abajo, 180 = arriba; + hacia donde mira)
const PS = {
  stand: { lean: 3, head: 2, ua_l: 10, fa_l: 14, ua_r: -6, fa_r: 16, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  shrink: { lean: 10, head: 16, ua_l: 4, fa_l: 34, ua_r: 2, fa_r: 38, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
  lookUp: { lean: -2, head: -24, ua_l: 6, fa_l: 10, ua_r: -4, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  lookDown: { lean: 18, head: 34, ua_l: 8, fa_l: 12, ua_r: 6, fa_r: 14, th_l: -3, sh_l: 0, th_r: 4, sh_r: 0 },
  carry: { lean: 22, head: 6, ua_l: 150, fa_l: 60, ua_r: 160, fa_r: 50, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  walkB: { lean: 6, head: 2, ua_l: 0, fa_l: 22, ua_r: 0, fa_r: 22, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  walkT: { lean: 2, head: -6, ua_l: 0, fa_l: 18, ua_r: 0, fa_r: 18, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  sitBed: { lean: 24, head: 16, ua_l: 34, fa_l: 56, ua_r: 26, fa_r: 62, th_l: 74, sh_l: -74, th_r: 70, sh_r: -70 },
  sitSleep: { lean: 30, head: 34, ua_l: 30, fa_l: 50, ua_r: 26, fa_r: 54, th_l: 74, sh_l: -74, th_r: 70, sh_r: -70 },
  sitFace: { lean: 34, head: 30, ua_l: 60, fa_l: 120, ua_r: 56, fa_r: 124, th_l: 74, sh_l: -74, th_r: 70, sh_r: -70 },
  shield: { lean: 8, head: 18, ua_l: 70, fa_l: 110, ua_r: 64, fa_r: 116, th_l: -4, sh_l: -4, th_r: 6, sh_r: -2 },
  phone: { lean: 8, head: 30, ua_l: 26, fa_l: 74, ua_r: 30, fa_r: 70, th_l: -3, sh_l: 0, th_r: 4, sh_r: 0 },
  phoneUp: { lean: 0, head: 2, ua_l: 40, fa_l: 92, ua_r: 44, fa_r: 88, th_l: -4, sh_l: 0, th_r: 5, sh_r: 0 },
  strong: { lean: -2, head: -6, ua_l: 10, fa_l: 14, ua_r: 4, fa_r: 20, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  tall: { lean: -2, head: -8, ua_l: 8, fa_l: 12, ua_r: -4, fa_r: 14, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  cast: { lean: 8, head: -4, ua_l: 6, fa_l: 18, ua_r: 84, fa_r: 6, th_l: -10, sh_l: -2, th_r: 12, sh_r: -6 },
  sofa: { lean: -20, head: 18, ua_l: 34, fa_l: 74, ua_r: 30, fa_r: 64, th_l: 82, sh_l: -62, th_r: 76, sh_r: -68 },
  drown: { lean: 6, head: -10, ua_l: 40, fa_l: 30, ua_r: 120, fa_r: -6, th_l: -8, sh_l: -10, th_r: 10, sh_r: -14 },
  crossed: { lean: 0, head: 2, ua_l: 34, fa_l: 104, ua_r: 30, fa_r: 110, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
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
function stepPhase(t, t0, per) { return Math.PI / 2 + Math.PI * (t - t0) / per; }
// distancia recorrida con arranque suave (v en m/s)
function walkDist(t, a, v, ramp = 0.45) { if (t <= a) return 0; const u = t - a; return v * (u < ramp ? u * u / (2 * ramp) : u - ramp / 2); }
function lookSeq(t, seq, f0) { let f = f0; for (const [a, ff] of seq) if (t >= a) f = ff; return f; }

// ------------------------------------------------------------------ protagonista
const DEBT_X0 = -0.95, DEBT_X1 = 0.35;
const BED_STAND = 20.45, BED_WALK = 21.2;
const DAWN_X0 = DX - 0.45, DAWN_V = 0.8, DAWN_V2 = 0.72;
function dawnX(t) {
  const s1 = EV.steps.dawn, s2 = EV.steps.dawn2;
  const end1 = s1[0] + s1[1] * (s1[2] - 0.5);                            // se detiene tras la última pisada
  const d1 = walkDist(Math.min(t, end1), s1[0] - 0.3, DAWN_V);
  const d2 = walkDist(t, s2[0] - 0.3, DAWN_V2);
  return DAWN_X0 + d1 + d2;
}
function protoAt(t) {
  const r = { fs: 1, ik: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'sad', groundY: 0 };
  let p, x, z;
  const set = setAt(t);
  if (set === 'hall' && t < T.INV0) {
    // detrás de la mesa, en el centro: se encoge entre opiniones; luego se queda solo bajo el foco
    x = HP.x; z = HP.z;
    p = breathe(PS.shrink, t, 1.1);
    for (const e of [EV.permiso, EV.aplauda]) { const k = win(t, e - 0.1, e + 0.9, 0.2); p.head += 10 * k; p.lean += 4 * k; p.ua_r += 10 * k; p.fa_r += 20 * k; }
    p = mix(p, PS.stand, 0.6 * smooth(prog(t, EV.porque, EV.porque + 1.2)));
    p = mix(p, breathe(PS.lookUp, t, 1), smooth(prog(t, EV.vida - 0.3, EV.vida + 0.5)));
    r.fs = lookSeq(t, [[2.3, -1], [4.9, 1], [6.3, -1], [EV.porque + 0.2, 1], [10.3, -1], [11.6, 1]], 1);
    r.mood = t > EV.vida ? 'down' : 'sad';
  } else if (set === 'hall' && t < T.DEBT0) {
    // la factura cae delante de él: la mira y apoya las manos en la mesa
    x = HP.x; z = HP.z; r.fs = 1;
    p = breathe(PS.lookDown, t, 0.8);
    const lean = smooth(prog(t, EV.invoice + 0.1, EV.invoice + 0.5));
    p = mix(mix(PS.stand, PS.lookUp, 0.3), p, smooth(prog(t, T.INV0, T.INV0 + 0.35)));
    p.lean += 8 * lean; p.head += 4 * pulse(t, EV.arriendo, 0.4);
    const tw = V3(HP.x + 0.12, TABLE.top + 0.01, -1.28);
    r.ik.push({ side: 'r', amt: lean, target: () => r.__tbl }, { side: 'l', amt: lean, target: () => r.__tbl2 });
    r.tblW = [tw, tw.clone().add(V3(-0.07, 0, 0.04))];
    r.mood = 'hurt';
  } else if (set === 'hall' && t < T.BED0) {
    // carga solo el bloque DEUDAS sobre el hombro, pasos pesados de perfil
    const s = EV.steps.debt, u = prog(t, T.DEBT0, T.BED0);
    x = lerp(DEBT_X0, DEBT_X1, u); z = 0.95; r.fs = 1;
    p = walk(PS.carry, stepPhase(t, s[0], s[1]), 15, 1.2, 0);
    p.ua_l = PS.carry.ua_l; p.ua_r = PS.carry.ua_r;
    p.lean += 3 * Math.sin(stepPhase(t, s[0], s[1]) * 2);
    r.ik.push({ side: 'r', amt: 1, target: (J) => [J.sh[0] + J.k0 * 10 * r.fs, J.sh[1] - 44 * J.k0] }, { side: 'l', amt: 1, target: (J) => [J.sh[0] - J.k0 * 14 * r.fs, J.sh[1] - 40 * J.k0] });
    r.debt = true; r.mood = 'hurt';
  } else if (set === 'bed') {
    // 05:00: la alarma, la apaga, se frota la cara y se levanta solo; camina de perfil hacia la puerta
    r.pull = 0.62; r.fs = 1; z = SIT.z; x = SIT.x;
    p = breathe(PS.sitSleep, t, 0.6);
    p.head -= 22 * win(t, EV.alarm, 19.0, 0.12);
    const reach = win(t, 18.85, 19.75, 0.25);
    if (reach > 0) r.ik.push({ side: 'r', amt: reach, target: () => r.__clk });
    p = mix(p, PS.sitFace, win(t, 19.8, 20.35, 0.2));
    p = mix(p, PS.sitBed, smooth(prog(t, 20.2, BED_STAND)));
    if (t >= BED_STAND) {
      const u = smooth(prog(t, BED_STAND, BED_WALK));
      p = mix(PS.sitBed, PS.walkB, u); x = SIT.x + 0.34 * u; r.pull = lerp(0.62, 0.05, u);
      if (t >= BED_WALK) {
        const s = EV.steps.bed;
        x = SIT.x + 0.34 + walkDist(t, BED_WALK, 0.82, 0.3);
        p = walk(PS.walkB, stepPhase(t, s[0], s[1]), 24 * smooth(prog(t, BED_WALK, BED_WALK + 0.25)), 1.3, 0.8);
        z = lerp(SIT.z, -0.55, smooth(prog(t, BED_WALK, 22.6)));
      }
    }
    r.mood = t < EV.alarm ? 'sleep' : t < 20.4 ? 'tired' : 'focus';
  } else if (set === 'hall' && t < T.LIV0) {
    // todos opinan: burbujas que llegan desde los lados
    x = HF.x; z = HF.z;
    p = breathe(PS.stand, t, 1.2);
    for (const e of EV.pops) { const k = win(t, e - 0.05, e + 0.7, 0.15); p.lean += 6 * k; p.head += 8 * k; }
    p = mix(p, PS.shield, smooth(prog(t, EV.vivir - 0.6, EV.vivir + 0.2)));
    r.fs = lookSeq(t, EV.pops.map((e, i) => [e - 0.1, i % 2 ? 1 : -1]), 1);
    r.mood = t > EV.vivir - 0.6 ? 'hurt' : 'sad';
  } else if (set === 'liv') {
    // observa con calma al crítico
    x = LP.x; z = LP.z; r.fs = -1;
    p = breathe(PS.stand, t, 0.9);
    p = mix(p, { ...PS.stand, head: -10, lean: -1 }, smooth(prog(t, EV.diez - 0.3, EV.diez + 0.4)));
    p.head += 6 * win(t, EV.nunca, EV.nunca + 1.2, 0.3) * Math.sin((t - EV.nunca) * 7);
    if (t > 40.25) { r.fs = 1; p = mix(p, PS.walkB, smooth(prog(t, 40.25, 40.6))); }
    r.mood = 'focus';
  } else if (set === 'water') {
    // llega al final del muelle y se detiene firme
    const s = EV.steps.dock, stop = s[0] + s[1] * (s[2] - 0.5);
    x = WX - 0.75 + walkDist(Math.min(t, stop), T.WAT0, 1.6, 0.2); z = 0.0; r.fs = 1;
    p = t < stop ? walk(PS.walkB, stepPhase(t, s[0], s[1]), 22, 1.3, 0.7) : mix(walk(PS.walkB, stepPhase(stop, s[0], s[1]), 22), breathe(PS.strong, t, 0.7), smooth(prog(t, stop, stop + 0.35)));
    p.head += 7 * win(t, EV.ahogando, EV.ahogando + 0.9, 0.2) * Math.sin((t - EV.ahogando) * 9);
    r.groundY = DOCK.top; r.mood = 'focus';
  } else if (set === 'hall') {
    // EL QUIEBRE: el celular, las opiniones dando vueltas... POWER OFF
    x = HF.x; z = HF.z; r.fs = 1; r.phone = true;
    p = breathe(PS.phone, t, 1.0);
    p = mix(p, { ...PS.phone, head: 4 }, smooth(prog(t, 48.5, 49.5)));
    p = mix(p, PS.phoneUp, smooth(prog(t, 49.75, EV.power - 0.15)));
    const press = win(t, EV.power - 0.12, EV.power + 0.18, 0.06);
    p.fa_r += 6 * press;
    p = mix(p, PS.strong, smooth(prog(t, EV.power + 0.35, EV.power + 1.0)));
    r.phone = t < EV.power + 0.9;
    r.phoneOn = t < EV.power;
    r.cracks = 1.7 * smooth(prog(t, EV.power + 0.05, EV.power + 0.7));
    r.mood = t < 48.5 ? 'down' : t < EV.power + 0.3 ? 'focus' : 'fierce';
  } else {
    // AMANECER: construye solo el puente dorado; sus dos leales al lado; "Sígueme"
    x = dawnX(t); z = 0.0; r.fs = 1;
    const s1 = EV.steps.dawn, s2 = EV.steps.dawn2, end1 = s1[0] + s1[1] * (s1[2] - 0.5);
    const walking1 = t >= s1[0] - 0.3 && t < end1 + 0.25, walking2 = t >= s2[0] - 0.3;
    const st = breathe(PS.tall, t, 0.8);
    if (walking2) p = walk(PS.walkT, stepPhase(t, s2[0], s2[1]), 22 * smooth(prog(t, s2[0] - 0.3, s2[0])), 1.3, 0.75);
    else if (walking1) p = mix(walk(PS.walkT, stepPhase(t, s1[0], s1[1]), 22 * smooth(prog(t, s1[0] - 0.3, s1[0])), 1.3, 0.75), st, smooth(prog(t, end1, end1 + 0.25)));
    else p = st;
    // gesto de construir en cada golpe dorado
    for (const b of EV.build) { const k = win(t, b - 0.35, b + 0.3, 0.15); if (k > 0) { p.ua_r = lerp(p.ua_r, PS.cast.ua_r, k); p.fa_r = lerp(p.fa_r, PS.cast.fa_r, k); p.lean = lerp(p.lean, PS.cast.lean, 0.5 * k); } }
    r.cracks = 1.4 + 0.25 * Math.sin(t * 2.2);
    r.mood = 'proud';
  }
  r.pose = p;
  const dep = supportDepth(p);
  r.hip = V3(x, r.groundY + dep + 0.022, z);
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
  if (o.brow) { ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.08; ctx.beginPath(); ctx.moveTo(hx + f * hr * 0.22, hy - hr * 0.44 - o.brow * hr * 0.04); ctx.lineTo(hx + f * hr * 0.62, hy - hr * 0.3 + o.brow * hr * 0.06); ctx.stroke(); }
  ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.09;
  const mx = hx + f * hr * 0.5, my = hy + hr * 0.36;
  if (o.teeth) {
    const w = hr * 0.26, h = hr * 0.14;
    ctx.fillStyle = '#f4ecdc'; ctx.fillRect(mx - w / 2, my - h / 2, w, h); ctx.lineWidth = hr * 0.06; ctx.strokeRect(mx - w / 2, my - h / 2, w, h);
    ctx.beginPath(); for (let i = 1; i < 4; i++) { ctx.moveTo(mx - w / 2 + w * i / 4, my - h / 2); ctx.lineTo(mx - w / 2 + w * i / 4, my + h / 2); } ctx.moveTo(mx - w / 2, my); ctx.lineTo(mx + w / 2, my); ctx.stroke();
  } else if (o.talk) {
    const h = hr * 0.12 * o.talk; ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(mx, my, hr * 0.12, Math.max(hr * 0.03, h), 0, 0, 7); ctx.fill();
  } else { const sm = o.smile ?? 0, w = hr * 0.22, bend = hr * 0.16 * sm; ctx.beginPath(); ctx.moveTo(mx - f * w, my - bend * 0.2); ctx.quadraticCurveTo(mx, my + bend, mx + f * w, my - bend * 0.9); ctx.stroke(); }
  ctx.restore();
};
const MOOD = {
  tired: { smile: -0.35 }, sad: { smile: -0.4 }, hurt: { smile: -0.55, brow: 1 }, down: { smile: -0.5, closed: true }, sleep: { smile: -0.1, closed: true },
  fierce: { teeth: true, brow: 1.2 }, focus: { smile: 0.05, brow: 0.6 }, proud: { smile: 0.7 },
};
function phone2D(J, ppm, on, offA) {
  const hx = (J.ha_l[0] + J.ha_r[0]) / 2, hy = (J.ha_l[1] + J.ha_r[1]) / 2, w = 0.075 * ppm, h = 0.14 * ppm;
  ctx.save(); ctx.translate(hx, hy - h * 0.25); ctx.rotate(-0.25 * J.f);
  ctx.fillStyle = '#05070c'; rrect(ctx, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 6); ctx.fill();
  ctx.fillStyle = on ? '#7ab0ff' : '#0c0f16'; rrect(ctx, -w / 2, -h / 2, w, h, 4); ctx.fill();
  if (on) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 3; i++) { rrect(ctx, -w * 0.36, -h * 0.38 + i * h * 0.22, w * 0.72, h * 0.14, 3); ctx.fill(); } }
  if (offA > 0) { ctx.fillStyle = `rgba(255,210,130,${offA})`; ctx.beginPath(); ctx.arc(0, 0, w * 0.18, 0, 7); ctx.fill(); }
  ctx.restore();
  return [hx, hy - h * 0.25];
}
// dibuja un personaje en su plano 2D (ancla en la cadera, pies en el suelo)
function drawActor(pl, act, t, fr, style) {
  const c0 = act.hip.clone().add(V3(0, 0.2, 0)), dir = camera.position.clone().sub(c0).normalize();
  placePlane(pl, c0.add(dir.multiplyScalar(act.pull)));
  pl.m.visible = true;
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  const hip = toPl(pl, act.hip), p2 = toPl(pl, act.hip.clone().add(V3(0, 1, 0)));
  const ppm = Math.abs(p2[1] - hip[1]), kk = ppm * MPU;
  act.__tbl = act.tblW ? toPl(pl, act.tblW[0]) : null; act.__tbl2 = act.tblW ? toPl(pl, act.tblW[1]) : null;
  act.__clk = act.clkW ? toPl(pl, act.clkW) : null;
  const ik = (act.ik || []).filter((q) => q.amt > 0.001 && q.target);
  const J = drawStick(hip, kk, act.pose, {
    seed: (style.seed || 3) + fr * 7, facing: act.fs, ik, anchorHip: true, cracks: act.cracks || 0, dark: act.dark || 0, alpha: act.alpha,
    pre: (Jp) => { if (act.shadow) contactShadow(Jp, act.shadow * (act.alpha ?? 1)); },
    post: (Jp, k, ff) => { Jp.f = ff; style.face(Jp, k, ff); if (act.phone) act.phoneQ = phone2D(Jp, ppm, act.phoneOn, act.offA || 0); },
    rim: style.rim, glow: style.glow, color: style.color, back: style.back, ink: style.ink,
  });
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  J.world = (q) => plWorld(pl, q, act.hip.z);
  J.ppm = ppm;
  return J;
}
// varios personajes en un mismo plano (filas de siluetas, multitud)
function drawGroup(pl, figs, center, fr) {
  const vis = figs.filter((f) => f.alpha > 0.01);
  if (!vis.length) { pl.m.visible = false; return; }
  placePlane(pl, center); pl.m.visible = true;
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  for (const f of vis) {
    const hip = toPl(pl, f.hip), p2 = toPl(pl, f.hip.clone().add(V3(0, 1, 0))), kk = Math.abs(p2[1] - hip[1]) * MPU * (f.s || 1);
    drawStick(hip, kk, f.pose, { seed: f.seed + fr * 3, facing: f.fs, anchorHip: true, alpha: f.alpha, color: f.st.color, back: f.st.back, ink: f.st.ink, glow: f.st.glow, rim: f.st.rim, cracks: f.cracks || 0,
      post: face({ ink: f.st.ink, ...(f.face || {}) }), pre: (Jp) => contactShadow(Jp, (f.shadow ?? 0.4) * f.alpha) });
  }
  pl.tex.needsUpdate = true; ctx = out.getContext('2d');
}
const coldRim = (a = 1) => ({ col: 'rgba(185,220,255,0.95)', dx: -1.6, dy: -1.6, wid: 1.9, blur: 5, a });
const goldRim = (a) => ({ col: 'rgba(255,208,130,0.95)', dx: 1.6, dy: -1.4, wid: 2.1, blur: 7, a });
const ST_COLD = { color: '#8ea6d4', back: '#6a80ac', ink: '#0a1020', glow: 'rgba(150,190,255,0.35)', rim: coldRim(0.8) };
const ST_WARM = { color: '#f6dcb0', back: '#d0b088', ink: '#1a0c04', glow: 'rgba(255,190,100,0.55)', rim: goldRim(1) };
const ST_SHADOW = { color: '#3a2c2c', back: '#2a2022', ink: '#0a0604', glow: 'none', rim: goldRim(0.35) };

// ------------------------------------------------------------------ siluetas que opinan alrededor de la mesa (se van de perfil)
const ROW1 = [{ x: -1.85, f: 1, d: 0 }, { x: -1.05, f: 1, d: 0.35 }, { x: 1.05, f: -1, d: 0.2 }, { x: 1.85, f: -1, d: 0.55 }];
const ROW2 = [{ x: -2.55, f: 1, d: 0.15 }, { x: -1.45, f: 1, d: 0.45 }, { x: 1.45, f: -1, d: 0.3 }, { x: 2.55, f: -1, d: 0.6 }];
function talkPose(t, i, f) {
  const ph = i * 1.7, p = breathe(PS.stand, t, 1.2, ph);
  const g = 0.5 + 0.5 * Math.sin(t * (1.3 + 0.2 * i) + ph);
  p.ua_r = lerp(10, 70, g); p.fa_r = lerp(30, 100, 0.5 + 0.5 * Math.sin(t * 2.3 + ph));
  p.ua_l = lerp(4, 30, 0.5 + 0.5 * Math.sin(t * 1.1 + ph + 2)); p.fa_l = 40;
  p.head += 8 * Math.sin(t * 0.9 + ph); p.lean += 4 * Math.sin(t * 1.4 + ph);
  return p;
}
function hallRows(t, fr) {
  const set = setAt(t);
  const r1 = [], r2 = [];
  if (set !== 'hall' || t >= T.INV0 && t < T.OPIN0) { PL[3].m.visible = false; PL[4].m.visible = false; return; }
  const leave = (o) => EV.porque - 0.15 + o.d * 1.6;
  if (t < T.INV0) {
    ROW1.forEach((o, i) => {
      const L = leave(o), out = o.x < 0 ? -1 : 1, u = t - L;
      let x = o.x, p = talkPose(t, i, o.f), fs = o.f;
      if (u > 0) { const d = walkDist(t, L + 0.2, 0.95); x = o.x + out * d; fs = out; p = mix(p, walk(PS.walkB, stepPhase(t, L + 0.35, 0.5), 22 * smooth(prog(t, L, L + 0.4)), 1.3, 0.7), smooth(prog(t, L, L + 0.4))); }
      const a = 0.66 * (1 - smooth(prog(Math.abs(x), 3.2, 4.2))) * smooth(prog(t, 0, 0.4));
      r1.push({ hip: V3(x, supportDepth(p) + 0.022, ROW1Z), pose: p, fs, alpha: a, st: ST_COLD, seed: 11 + i * 5, face: { talk: u > 0 ? 0 : 0.5 + 0.5 * Math.sin(t * 9 + i) } });
    });
    ROW2.forEach((o, i) => {
      const L = leave(o) + 0.3, out = o.x < 0 ? -1 : 1, u = t - L;
      let x = o.x, p = talkPose(t + 3, i + 4, o.f), fs = o.f;
      if (u > 0) { const d = walkDist(t, L + 0.2, 0.9); x = o.x + out * d; fs = out; p = mix(p, walk(PS.walkB, stepPhase(t, L + 0.35, 0.52), 20 * smooth(prog(t, L, L + 0.4)), 1.3, 0.7), smooth(prog(t, L, L + 0.4))); }
      const a = 0.5 * (1 - smooth(prog(Math.abs(x), 3.6, 4.8))) * smooth(prog(t, 0, 0.4));
      r2.push({ hip: V3(x, supportDepth(p) + 0.022, ROW2Z), pose: p, fs, alpha: a, st: ST_COLD, seed: 31 + i * 5, face: { talk: u > 0 ? 0 : 0.5 + 0.5 * Math.sin(t * 8 + i * 2) } });
    });
  } else {
    // en las sombras del fondo: le señalan (opiniones) y luego le dan la espalda; en el quiebre aplauden sin ganas
    const opin = t < T.LIV0;
    ROW2.forEach((o, i) => {
      let p = breathe(PS.stand, t, 1, i), fs = o.x < 0 ? 1 : -1;
      if (opin) { const k = smooth(prog(t, EV.pops[i % 5] - 0.2, EV.pops[i % 5] + 0.3)); p.ua_r = lerp(p.ua_r, 96, k); p.fa_r = lerp(p.fa_r, -8, k); }
      else {
        if (t > EV.creyeron - 0.2 && t < EV.aplaudan - 0.4) fs = -fs;                 // "no creyeron en ti": le dan la espalda
        const cl = win(t, EV.aplaudan - 0.3, EV.power, 0.3);                          // aplausos tibios
        if (cl > 0) { const c = Math.abs(Math.sin((t - EV.aplaudan) * 6 + i)); p.ua_l = lerp(p.ua_l, 60, cl); p.fa_l = lerp(p.fa_l, 60 + 20 * c, cl); p.ua_r = lerp(p.ua_r, 56, cl); p.fa_r = lerp(p.fa_r, 64 + 20 * c, cl); }
      }
      const a = (opin ? 0.34 * smooth(prog(t, T.OPIN0, T.OPIN0 + 1.0)) : 0.32 * smooth(prog(t, T.QUI0, T.QUI0 + 0.8))) * (1 - smooth(prog(t, EV.power, EV.power + 0.5)));
      r2.push({ hip: V3(o.x * 1.25, supportDepth(p) + 0.022, ROW2Z - 0.4), pose: p, fs, alpha: a, st: ST_COLD, seed: 31 + i * 5, face: { smile: -0.2 } });
    });
  }
  drawGroup(PL[3], r1, V3(0, 1.4, ROW1Z), fr);
  drawGroup(PL[4], r2, V3(0, 1.4, ROW2Z - 0.2), fr);
}

// ------------------------------------------------------------------ el crítico del sofá, la silueta que se ahoga, los leales y la multitud
function criticAct(t) {
  let p = breathe(PS.sofa, t, 0.35);
  const fr = win(t, EV.fracasar - 0.35, EV.fracasar + 1.3, 0.2);
  if (fr > 0) { p.ua_r = lerp(p.ua_r, 70, fr); p.fa_r = lerp(p.fa_r, 30 + 14 * Math.sin((t - EV.fracasar) * 14), fr); p.head = lerp(p.head, 6, fr); }
  const re = win(t, EV.realista - 0.3, EV.realista + 1.2, 0.2);
  if (re > 0) { p.ua_r = lerp(p.ua_r, 50, re); p.fa_r = lerp(p.fa_r, 70 + 20 * Math.sin((t - EV.realista) * 5), re); p.head = lerp(p.head, 2, re); }
  const talking = SUBS.some((s) => t >= s.s && t < s.e) && (fr > 0.3 || re > 0.3);
  return { hip: V3(CRIT.x, SOFA.seat + 0.05, CRIT.z), pose: p, fs: 1, pull: 0.85, alpha: 1, shadow: 0, talk: talking ? 0.5 + 0.5 * Math.sin(t * 11) : 0 };
}
function drownAct(t) {
  let p = { ...PS.drown };
  p.ua_r += 18 * Math.sin(t * 2.6); p.fa_r += 10 * Math.sin(t * 3.1); p.head += 6 * Math.sin(t * 1.9);
  const sl = win(t, EV.splash - 0.25, EV.splash + 0.25, 0.1);                   // golpea el agua
  p.ua_l = lerp(p.ua_l, 120, win(t, EV.splash - 0.6, EV.splash - 0.15, 0.15)); p.ua_l = lerp(p.ua_l, 70, sl); p.fa_l = lerp(p.fa_l, 10, sl);
  const sink = 0.12 * smooth(prog(t, EV.ahogando - 0.3, EV.ahogando + 0.8));
  const y = -0.5 - sink + 0.04 * Math.sin(t * 2.1);
  return { hip: V3(DROWN.x, y, DROWN.z), pose: p, fs: -1, pull: 0.0, alpha: 0.85, shadow: 0 };
}
function loyalFigs(t) {
  const a = smooth(prog(t, EV.loyal - 0.3, EV.loyal + 0.5));
  const s2 = EV.steps.dawn2;
  const L = [{ x: DX + 1.72, z: -0.3, d: 0.35, ph: 0 }, { x: DX + 1.08, z: 0.28, d: 0.7, ph: 2 }];
  return L.map((o, i) => {
    let p = breathe(PS.stand, t, 0.9, o.ph), x = o.x;
    if (t >= s2[0] - 0.3 + o.d) { x += walkDist(t, s2[0] - 0.3 + o.d, DAWN_V2); p = walk(PS.walkT, stepPhase(t, s2[0] + o.d, s2[1]), 20 * smooth(prog(t, s2[0] + o.d - 0.3, s2[0] + o.d)), 1.3, 0.7); }
    return { hip: V3(x, supportDepth(p) + 0.022, o.z), pose: p, fs: 1, pull: 0.02, alpha: 0.92 * a, shadow: 0.5 };
  });
}
function crowdFigs(t) {
  const a = 0.25 + 0.6 * smooth(prog(t, EV.resto - 0.4, EV.resto + 0.6));
  const r = mulberry32(7), out = [];
  for (let i = 0; i < 9; i++) {
    const base = i % 3 === 0 ? PS.crossed : PS.stand, p = breathe(base, t, 0.6, i);
    p.head += 6 * Math.sin(t * 0.4 + i);
    out.push({ hip: V3(DX + 1.4 + i * 0.42 + (r() - 0.5) * 0.12, supportDepth(p) + 0.022, CROWD_Z + (r() - 0.5) * 0.3), pose: p, fs: 1, alpha: a * smooth(prog(t, T.DAWN0, T.DAWN0 + 0.4)), st: ST_SHADOW, seed: 51 + i * 3, s: 0.9 + 0.15 * r(), shadow: 0.3, face: { smile: -0.1 } });
  }
  return out;
}

// ------------------------------------------------------------------ objetos animados
function updateInvoice(t) {
  const on = setAt(t) === 'hall' && t >= 13.75 && t < T.DEBT0;
  INVOICE.m.visible = on; INVOICE.L.intensity = 0;
  if (!on) return;
  const u = prog(t, 13.75, EV.invoice), land = t >= EV.invoice;
  const y = land ? TABLE.top + 0.004 : lerp(2.3, TABLE.top + 0.004, easeIn(u));
  const sway = land ? 0 : (1 - u) * 0.22 * Math.sin(u * 9);
  INVOICE.m.position.set(INV.x + sway, y, INV.z + (land ? 0 : 0.1 * Math.sin(u * 6)));
  INVOICE.m.rotation.set(land ? -Math.PI / 2 : -Math.PI / 2 + (1 - u) * 1.1 * Math.sin(u * 7), 0, land ? 0.12 : (1 - u) * 0.8 * Math.cos(u * 5));
  INVOICE.m.material.emissiveIntensity = 0.45 + 0.9 * pulse(t, EV.invoice, 0.5);
  INVOICE.L.position.set(INV.x, TABLE.top + 0.35, INV.z); INVOICE.L.intensity = 1.6 + 3 * pulse(t, EV.invoice, 0.5);
}
function updateDebt(t, A, J) {
  DEBT.m.visible = !!A.debt;
  if (!A.debt) return;
  const sh = J.world(J.sh);
  DEBT.m.position.set(sh.x - 0.03 * A.fs, sh.y + DEBT.s / 2 + 0.05, A.hip.z - 0.16);
  DEBT.m.rotation.set(0, 0.25, -0.12 * A.fs + 0.03 * Math.sin(t * 3.2));
}
function drawAlarmClock(t) {
  const g = ALARM_CLK.cg, ring = t >= EV.alarm && t < 19.45, blink = ring && Math.floor((t - EV.alarm) * 4) % 2 === 0;
  g.fillStyle = '#05060a'; g.fillRect(0, 0, 512, 192);
  g.font = '900 150px "DejaVu Sans Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = blink ? '#ffd0c8' : '#ff4a3a'; g.shadowColor = '#ff3020'; g.shadowBlur = blink ? 30 : 14;
  const colon = Math.floor(t * 2) % 2 === 0 || ring;
  g.fillText(colon ? '05:00' : '05 00', 256, 104); g.shadowBlur = 0;
  ALARM_CLK.tex.needsUpdate = true;
  ALARM_CLK.L.intensity = 0.5 + (ring ? 1.6 * (0.6 + 0.4 * Math.sin(t * 25)) : 0);
}
function drawRain(t) {
  const g = RAIN.g; g.clearRect(0, 0, 512, 512);
  g.fillStyle = 'rgba(120,150,200,0.08)'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(200,220,255,0.35)'; g.lineWidth = 1.5;
  for (const s of RAIN.streaks) { const y = ((t * (1.6 + s.a) + s.b) % 1.2 - 0.1) * 512, x = s.c * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 40 + 50 * s.d); g.stroke(); }
  for (const d of RAIN.drops) { const yy = ((d.b + t * 0.05 * d.c) % 1) * 512, x = d.a * 512, R = 2 + d.d * 5; g.fillStyle = 'rgba(210,225,255,0.45)'; g.beginPath(); g.ellipse(x, yy, R * 0.8, R, 0, 0, 7); g.fill(); }
  RAIN.tex.needsUpdate = true;
}
function drawWaves(t) {
  const g = WAVES.g; g.fillStyle = '#0a1424'; g.fillRect(0, 0, 1024, 1024);
  g.lineCap = 'round';
  for (const s of WAVES.s) {
    const x = ((s.a + t * 0.012 * (s.c - 0.5)) % 1) * 1024, y = ((s.b + t * 0.02) % 1) * 1024, L = 30 + 80 * s.d;
    g.strokeStyle = `rgba(150,180,240,${0.06 + 0.1 * s.e * (0.5 + 0.5 * Math.sin(t * 2 + s.a * 20))})`; g.lineWidth = 2 + 3 * s.e;
    g.beginPath(); g.moveTo(x - L / 2, y); g.quadraticCurveTo(x, y - 6, x + L / 2, y); g.stroke();
  }
  WAVES.tex.needsUpdate = true;
}
function updateRipples(t) {
  RIPPLES.forEach((m, i) => {
    const per = 1.6, age = ((t + i * per / RIPPLES.length) % per);
    const s = 0.25 + age * 0.9, a = (1 - age / per) * 0.45 + (i === 0 ? 0.5 * pulse(t, EV.splash, 0.6) : 0);
    m.scale.set(s, s, s); m.material.opacity = a;
  });
}
function updateSlabs(t) {
  let glow = null;
  SLABS.forEach((S_, k) => {
    const b = EV.build[k], u = easeOut(prog(t, b - 0.45, b));
    S_.g.visible = t >= b - 0.45 && setAt(t) === 'dawn';
    S_.g.position.y = lerp(-1.6, 0, u);
    S_.g.rotation.z = 0.3 * (1 - u) * (k % 2 ? 1 : -1);
    S_.mat.emissiveIntensity = 0.35 + 1.6 * (1 - u) + 1.4 * pulse(t, b, 0.35);
    if (t >= b - 0.45 && t < b + 0.8) glow = { x: slabX(k) + SLAB / 2, k: 1 - smooth(prog(t, b + 0.2, b + 0.8)) };
  });
  GHOST.material.opacity = 0.12 * smooth(prog(t, EV.build[SLAB_N - 1], EV.build[SLAB_N - 1] + 1.5)) * (0.8 + 0.2 * Math.sin(t * 2));
  if (glow) { slabGlow.position.set(glow.x, 0.4, 0.6); slabGlow.intensity = 5 * glow.k; } else slabGlow.intensity = 0;
}

// ------------------------------------------------------------------ cielo
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
const SUN_DIR = V3(0.3, 0.075, -1).normalize(), MOON_DIR = V3(0.3, 0.32, -1).normalize();
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const st = set === 'dawn' ? [[0, '#2a3458'], [0.3, '#7a4a64'], [0.45, '#f09a5a'], [0.5, '#ffd090'], [0.56, '#c07a5a'], [1, '#3a2a2a']]
    : set === 'water' ? [[0, '#03050b'], [0.35, '#0a1224'], [0.48, '#1c2a48'], [0.52, '#22324e'], [0.6, '#0a1220'], [1, '#04060a']]
      : [[0, '#05070c'], [1, '#0a0e16']];
  for (const [o, c] of st) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  const out = set === 'dawn' || set === 'water';
  SUN.visible = out;
  if (set === 'dawn') { SUN.position.copy(camera.position).add(SUN_DIR.clone().multiplyScalar(240)); SUN.scale.set(190, 190, 1); SUN.material.color.set('#ffd8a0'); SUN.material.opacity = 1; }
  else if (set === 'water') { SUN.position.copy(camera.position).add(MOON_DIR.clone().multiplyScalar(240)); SUN.scale.set(30, 30, 1); SUN.material.color.set('#e8f0ff'); SUN.material.opacity = 1; }
  SUN.lookAt(camera.position);
  STARS.visible = set === 'water'; STARS.position.copy(camera.position);
  MOUNT.forEach((m, i) => { m.visible = out; m.material.color.set(set === 'dawn' ? ['#5a3a40', '#8a5048', '#c07a58'][i] : ['#0e1424', '#141c30', '#1c2640'][i]); m.position.x = camera.position.x + 30 - i * 10; });
  CLOUDS.forEach((m, i) => {
    const s = CLS[i]; m.visible = out;
    m.position.set(camera.position.x + (s.a - 0.5) * 260 + 40 + t * 0.4 * (s.c - 0.5), 18 + s.b * 40, -120 - s.c * 70); m.lookAt(camera.position); const sc = 40 + 30 * s.d; m.scale.set(sc, sc, 1);
    m.material.color.set(set === 'dawn' ? lerpC('#ffb27a', '#ffe0b0', s.e) : '#1e2840'); m.material.opacity = set === 'dawn' ? 0.55 : 0.3;
  });
  DMIST.forEach((m) => { const u = m.userData; m.visible = set === 'dawn'; m.position.x = u.x + u.d * t; m.lookAt(V3(camera.position.x, m.position.y, camera.position.z)); });
}
const DMIST = [];
for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 9), new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, opacity: 0.5, depthWrite: false, fog: false, toneMapped: false, color: col('#ffc08a') })); m.position.set(DX + 6 + i * 3, -5.5 + i * 0.7, -6 - i * 5); m.userData = { x: DX + 4 + i * 4, d: 0.25 + i * 0.04 }; m.renderOrder = -2; DAWN.add(m); DMIST.push(m); }

// ------------------------------------------------------------------ cámara
function camKeys(t, A) {
  const L = (a, b, u) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], u); return o; };
  const seq = (k) => { let i = 0; while (i < k.length - 2 && t >= k[i + 1][0]) i++; return L(k[i][1], k[i + 1][1], smooth(prog(t, k[i][0], k[i + 1][0]))); };
  const set = setAt(t);
  if (set === 'hall' && t < T.INV0) return seq([[0, { tx: 0, ty: 1.72, tz: -1.5, d: 7.6, yaw: 0.0, el: 0.12 }], [8.6, { tx: 0, ty: 1.62, tz: -1.5, d: 6.2, yaw: 0.04, el: 0.11 }], [13.9, { tx: 0, ty: 1.6, tz: -1.5, d: 4.8, yaw: -0.03, el: 0.13 }]]);
  if (set === 'hall' && t < T.DEBT0) return seq([[T.INV0, { tx: 0.2, ty: 1.12, tz: -1.2, d: 3.3, yaw: 0.0, el: 0.27 }], [T.DEBT0, { tx: 0.2, ty: 1.1, tz: -1.2, d: 2.95, yaw: -0.03, el: 0.29 }]]);
  if (set === 'hall' && t < T.BED0) return { tx: A.hip.x + 0.2, ty: 1.12, tz: 0.9, d: 3.6, yaw: 0.06, el: 0.06 };
  if (set === 'bed') {
    const a = { tx: SIT.x + 0.3, ty: 1.0, tz: -1.0, d: 3.3, yaw: 0.4, el: 0.08 }, b = { tx: SIT.x + 0.35, ty: 0.95, tz: -1.0, d: 2.9, yaw: 0.34, el: 0.07 };
    const c = { tx: A.hip.x + 0.45, ty: 1.15, tz: A.hip.z - 0.1, d: 3.9, yaw: 0.12, el: 0.06 };
    return L(L(a, b, smooth(prog(t, T.BED0, BED_STAND))), c, smooth(prog(t, BED_STAND, BED_WALK + 0.5)));
  }
  if (set === 'hall' && t < T.LIV0) return seq([[T.OPIN0, { tx: 0, ty: 1.22, tz: HF.z, d: 4.7, yaw: 0.0, el: 0.08 }], [27.0, { tx: 0, ty: 1.25, tz: HF.z, d: 4.0, yaw: -0.06, el: 0.08 }], [T.LIV0, { tx: 0, ty: 1.3, tz: HF.z, d: 3.5, yaw: -0.1, el: 0.09 }]]);
  if (set === 'liv') return seq([[T.LIV0, { tx: LP.x - 0.3, ty: 1.15, tz: 0.1, d: 4.2, yaw: 0.06, el: 0.06 }], [31.3, { tx: (CRIT.x + LP.x) / 2 + 0.1, ty: 1.25, tz: -0.3, d: 7.4, yaw: 0.03, el: 0.07 }],
    [32.9, { tx: (CRIT.x + LP.x) / 2 + 0.1, ty: 1.25, tz: -0.3, d: 7.2, yaw: 0.03, el: 0.07 }], [34.5, { tx: CRIT.x + 0.75, ty: 1.1, tz: -0.6, d: 4.4, yaw: 0.08, el: 0.07 }],
    [37.0, { tx: CRIT.x + 0.8, ty: 1.15, tz: -0.6, d: 4.2, yaw: 0.06, el: 0.07 }], [38.9, { tx: CRIT.x + 0.7, ty: 1.45, tz: -1.0, d: 5.0, yaw: 0.05, el: 0.05 }], [T.WAT0, { tx: CRIT.x + 0.8, ty: 1.45, tz: -1.0, d: 5.3, yaw: 0.05, el: 0.05 }]]);
  if (set === 'water') return seq([[T.WAT0, { tx: WX + 0.9, ty: 0.75, tz: -0.25, d: 6.4, yaw: 0.04, el: 0.1 }], [T.QUI0, { tx: WX + 0.95, ty: 0.72, tz: -0.25, d: 5.4, yaw: 0.02, el: 0.09 }]]);
  if (set === 'hall') return seq([[T.QUI0, { tx: 0, ty: 1.22, tz: HF.z, d: 4.9, yaw: 0.06, el: 0.07 }], [EV.power - 0.1, { tx: 0, ty: 1.38, tz: HF.z, d: 2.7, yaw: 0.02, el: 0.05 }], [T.DAWN0, { tx: 0, ty: 1.3, tz: HF.z, d: 3.2, yaw: 0.0, el: 0.06 }]]);
  // amanecer: travelling de perfil (3/4) y dolly-out continuo hasta el final
  const hx = A.hip.x;
  const a = { tx: hx + 0.45, ty: 1.0, tz: -0.1, d: 4.3, yaw: -0.36, el: 0.05 };
  const b = { tx: hx - 0.55, ty: 1.05, tz: -0.2, d: 6.2, yaw: -0.34, el: 0.06 };
  const u = prog(t, 59.4, T.END);
  const c = { tx: hx + lerp(-0.55, 1.0, u), ty: lerp(1.05, 2.3, easeInOut(u)), tz: lerp(-0.2, -1.6, u), d: lerp(6.2, 13.5, easeInOut(u)), yaw: lerp(-0.34, -0.22, u), el: lerp(0.06, 0.15, u) };
  return L(L(a, b, smooth(prog(t, 55.6, 57.0))), c, smooth(prog(t, 59.4, 60.6)));
}
function applyCam(t, A) {
  const c = camKeys(t, A);
  const tgt = V3(c.tx + 0.015 * Math.sin(t * 0.7), c.ty + 0.012 * Math.sin(t * 0.9), c.tz);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  const sh = 0.03 * pulse(t, EV.power, 0.25) + 0.012 * pulse(t, EV.invoice, 0.15) + 0.02 * EV.build.reduce((s, b) => s + pulse(t, b, 0.12), 0);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  camera.fov = 50; camera.near = 0.05; camera.far = 600; camera.updateProjectionMatrix(); camera.lookAt(tgt); camera.updateMatrixWorld();
  const sc = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  for (const p of [mistPts, goldPts, dustPts, sprayPts]) p.material.uniforms.scale.value = sc;
  skyMesh.position.copy(camera.position);
}

// ------------------------------------------------------------------ luces y ambiente
function setLights(t, set, A) {
  HALL.visible = set === 'hall'; ROOM.visible = set === 'bed'; LIV.visible = set === 'liv'; WATER.visible = set === 'water'; DAWN.visible = set === 'dawn';
  heroL.intensity = 0; sunL.intensity = 0; keyL.color.set('#b4c4e4');
  if (set === 'hall') {
    const off = powerU(t), alone = t < T.INV0 ? smooth(prog(t, EV.porque + 0.5, 12.0)) : 1;
    PEND.forEach((P, i) => { const k = (i === 1 ? 1 : 1 - 0.75 * alone) * (1 - off) * (t >= T.QUI0 ? 0.55 : 1); P.L.intensity = 3.0 * k; P.disc.material.color.set(lerpC('#1a2030', '#cfe0ff', k)); });
    const sp = (t < T.INV0 ? smooth(prog(t, EV.porque, 10.5)) : t >= T.OPIN0 ? 1 : 0) * (1 - off);
    SPOT.L.intensity = 9 * sp; SPOT.cone.material.opacity = 0.075 * sp; SPOT.pool.material.opacity = 0.5 * sp;
    const px = A.hip.x, pz = t < T.INV0 ? HP.z : HF.z;
    SPOT.L.position.set(px, 3.6, pz); SPOT.L.target.position.set(px, 0, pz); SPOT.cone.position.set(px, 1.8, pz); SPOT.pool.position.set(px, 0.004, pz);
    hemi.intensity = lerp(0.95, 0.35, off); hemi.color.set('#6a80b8'); hemi.groundColor.set('#0a0c14');
    moonL.intensity = lerp(0.9, 0.35, off); keyL.intensity = lerp(0.55, 0.2, off);
    heroL.intensity = 6 * smooth(prog(t, EV.power, EV.power + 0.7)); heroL.position.copy(A.hip).add(V3(0.3, 0.9, 0.8));
    scene.fog.color.set('#141c2c'); scene.fog.density = 0.02; renderer.toneMappingExposure = lerp(1.12, 1.0, off);
  } else if (set === 'bed') {
    hemi.intensity = 0.85; hemi.color.set('#6a80b8'); hemi.groundColor.set('#0a0c14'); moonL.intensity = 1.2; keyL.intensity = 0.6;
    lampL.intensity = 1.8; winL.intensity = 2.4;
    scene.fog.color.set('#141c2c'); scene.fog.density = 0.026; renderer.toneMappingExposure = 1.12;
  } else if (set === 'liv') {
    hemi.intensity = 0.8; hemi.color.set('#7a88a8'); hemi.groundColor.set('#141210'); moonL.intensity = 0.6; keyL.intensity = 0.55;
    TV.L.intensity = 1.6 + 0.6 * Math.sin(t * 13) * Math.sin(t * 5.3); TV.scr.material.color.set(lerpC('#3a5a90', '#8aa8e0', 0.5 + 0.5 * Math.sin(t * 9)));
    SIGN.L.intensity = 3.5 * smooth(prog(t, EV.diez - 0.2, EV.diez + 0.4)); SIGN.m.material.emissiveIntensity = 0.05 + 0.5 * smooth(prog(t, EV.diez - 0.2, EV.diez + 0.4));
    PROJ.front.emissiveIntensity = 0.04 + 0.4 * win(t, EV.nunca - 0.2, 37.0, 0.3);
    scene.fog.color.set('#1a1c26'); scene.fog.density = 0.03; renderer.toneMappingExposure = 1.15;
  } else if (set === 'water') {
    hemi.intensity = 0.7; hemi.color.set('#5a70a8'); hemi.groundColor.set('#05070c'); moonL.intensity = 1.6; moonL.color.set('#a8c4ff'); keyL.intensity = 0.5;
    scene.fog.color.set('#0e1626'); scene.fog.density = 0.024; renderer.toneMappingExposure = 1.15;
  } else {
    hemi.intensity = 1.1; hemi.color.set('#ffcf9a'); hemi.groundColor.set('#3a2418'); moonL.intensity = 0.2; keyL.intensity = 0.6; keyL.color.set('#ffe0c0');
    sunL.intensity = 3.2; sunL.position.copy(V3(DX, 0, 0).add(SUN_DIR.clone().multiplyScalar(60)));
    heroL.intensity = 3; heroL.position.copy(A.hip).add(V3(0.2, 1.0, 0.8));
    scene.fog.color.set('#c08a6a'); scene.fog.density = 0.012; renderer.toneMappingExposure = 1.08;
  }
}
const heroL = new THREE.PointLight(col('#ffb060'), 0, 4, 1.4); scene.add(heroL);

// ------------------------------------------------------------------ partículas
function mistAt(t, set) {
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i];
    if (set === 'water') { const x = WX - 8 + s.a * 22 + 0.15 * t * (s.d - 0.3), y = 0.05 + s.b * 0.8, z = -10 + s.c * 9; mistPts.set(i, x, y, z, [0.55, 0.65, 0.85], 0.16 * (0.5 + 0.5 * s.e), 1.4 + 2 * s.e); }
    else if (set === 'dawn') { const x = DX + 1 + s.a * 26 + 0.2 * t * (s.d - 0.3), y = -4 + s.b * 3.6, z = -12 + s.c * 12; mistPts.set(i, x, y, z, [1, 0.82, 0.62], 0.16 * (0.5 + 0.5 * s.e), 2 + 3 * s.e); }
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
}
function dustAt(t, set) {
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i];
    let o = null;
    if (set === 'liv') o = [LX - 4 + s.a * 8, 0.1 + s.b * 2.8, -2.3 + s.c * 3.2, [0.85, 0.85, 0.82], 0.35];
    else if (set === 'hall') o = [-4 + s.a * 8, 0.3 + s.b * 3.0, -3.5 + s.c * 5, [0.7, 0.8, 1.0], 0.18];
    else if (set === 'bed') o = [BX - 5 + s.a * 9, 0.2 + s.b * 2.8, -1.9 + s.c * 2.6, [0.7, 0.8, 0.95], 0.18];
    if (!o) { dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); continue; }
    dustPts.set(i, o[0] + 0.05 * Math.sin(t * 0.5 + s.d * 6), o[1] + 0.06 * Math.sin(t * 0.6 + s.c * 6) - (set === 'liv' ? 0.02 * t % 0.4 : 0), o[2], o[3], o[4] * (0.4 + 0.6 * s.e), 0.008 + 0.01 * s.e);
  }
  dustPts.done();
}
function sprayAt(t, set) {
  for (let i = 0; i < SPRAY_N; i++) {
    const s = SPS[i];
    if (set !== 'water') { sprayPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); continue; }
    const ag = t - EV.splash - s.e * 0.08;
    if (i < 60 && ag > 0 && ag < 1.0) {
      const a2 = s.a * Math.PI * 2, sp = 0.5 + 1.2 * s.b, vy = 1.6 + 2.2 * s.c;
      sprayPts.set(i, DROWN.x - 0.25 + Math.cos(a2) * sp * ag, 0.05 + vy * ag - 4.9 * ag * ag, DROWN.z + Math.sin(a2) * sp * ag * 0.5, [0.75, 0.85, 1], 0.9 * (1 - ag), 0.015 + 0.02 * s.d);
    } else {
      const ph = (t * 0.7 + s.a) % 1;                                     // gotitas que salpica al bracear
      sprayPts.set(i, DROWN.x + (s.b - 0.5) * 0.6, 0.02 + 0.25 * Math.sin(Math.PI * ph) * s.c, DROWN.z + (s.d - 0.5) * 0.3, [0.7, 0.8, 1], 0.35 * Math.sin(Math.PI * ph), 0.01 + 0.012 * s.e);
    }
  }
  sprayPts.done();
}
function goldAt(t, set, chest) {
  const hide = (i) => goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i];
    if (set === 'hall' && t >= EV.power) {
      const ag = t - EV.power; if (ag > 2.0 || !chest || i >= 140) { hide(i); continue; }
      const a2 = s.a * 6.28, sp = 0.6 + 1.8 * s.b;
      goldPts.set(i, chest.x + Math.cos(a2) * sp * ag, chest.y + Math.sin(a2) * sp * ag * 0.7 - 0.5 * ag * ag, chest.z + 0.2 + (s.c - 0.5) * 0.4, [1, 0.8, 0.42], 1.1 * (1 - ag / 2), 0.012 + 0.025 * s.d);
    } else if (set === 'dawn') {
      if (i < 160) {                                                      // estallido de cada bloque al encajar
        const k = i % SLAB_N, b = EV.build[k], ag = t - b; if (ag < 0 || ag > 1.2) { hide(i); continue; }
        const a2 = s.a * 6.28, sp = 0.5 + 1.2 * s.b;
        goldPts.set(i, slabX(k) + SLAB / 2 + Math.cos(a2) * sp * ag, 0.02 + 1.2 * s.c * ag * (1.3 - ag), Math.sin(a2) * sp * ag * 0.6, [1, 0.8, 0.42], 1.0 * (1 - ag / 1.2), 0.015 + 0.02 * s.d);
      } else {                                                            // motas doradas del amanecer
        const cx = camera.position.x, a = t * 0.2 + s.a * 6.28, R = lerp(2, 12, s.e);
        goldPts.set(i, cx - R + s.b * R * 2 + 0.3 * Math.sin(a), -0.5 + s.c * 3.6 + 0.2 * Math.cos(a * 1.3), camera.position.z - 1.5 - s.d * R * 1.2, [1, 0.8, 0.45], 0.45 * (0.4 + 0.6 * s.a), 0.015 + 0.035 * s.e);
      }
    } else hide(i);
  }
  goldPts.done();
}

// ------------------------------------------------------------------ 2D: halos, burbujas de opinión, subtítulos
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
// burbuja fría de opinión (se lee siempre de izquierda a derecha; dentro de las zonas seguras)
const BUB_YMAX = () => H - SAFE.bottom - 330;
function drawBubble(txt, x, y, a, t, i, o = {}) {
  if (a <= 0.01) return null;
  ctx.save(); const fs = o.size || 42; ctx.font = `800 ${fs}px ${FONT}`; ctx.letterSpacing = '2px';
  const tw = ctx.measureText(txt).width, w = tw + 60, h = fs + 34;
  x = clamp(x, SAFE.left + w / 2, W - SAFE.right - w / 2); y = clamp(y, SAFE.top + h / 2 + 10, BUB_YMAX() - h / 2);
  y += 5 * Math.sin(t * 1.6 + i * 2);
  const pop = o.pop ?? 1;
  ctx.translate(x, y); ctx.scale(pop, pop);
  if (o.fall > 0) { ctx.translate(0, 900 * o.fall * o.fall); ctx.rotate((i % 2 ? 1 : -1) * 0.8 * o.fall); }
  ctx.globalAlpha = a;
  const dead = o.dead || 0;
  ctx.shadowColor = dead > 0.5 ? 'rgba(0,0,0,0)' : 'rgba(120,170,255,0.6)'; ctx.shadowBlur = 18;
  ctx.fillStyle = lerpC('#28467a', '#161820', dead) + (dead > 0.5 ? 'cc' : '88');
  rrect(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill();
  if (o.tail) { ctx.beginPath(); const tx = clamp(o.tail[0] - x, -w / 2 + 30, w / 2 - 30); ctx.moveTo(tx - 16, h / 2 - 2); ctx.lineTo(tx + 16, h / 2 - 2); ctx.lineTo(tx + (o.tail[0] - x - tx) * 0.25, h / 2 + 30); ctx.closePath(); ctx.fill(); }
  ctx.shadowBlur = 0; ctx.strokeStyle = lerpC('#bedcff', '#3a3c44', dead); ctx.lineWidth = 2.5; rrect(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.stroke();
  ctx.fillStyle = lerpC('#e4efff', '#4a4c54', dead); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 2);
  ctx.restore();
  return [x, y];
}
const OPIN = ['SÉ REALISTA', 'NO FUNCIONA', 'BUSCA ALGO SEGURO', '¿Y SI FALLAS?', 'ESO NO ES PARA TI'];
function drawBubbles(t, A, J) {
  const set = setAt(t), head = J ? S(J.world(J.head)) : S(A.hip.clone().add(V3(0, 0.9, 0)));
  if (set === 'hall' && t < T.INV0) {
    // "PERMISO" y "APLAUSOS": pequeñas burbujas frías alrededor de él; puntos suspensivos de las siluetas
    const items = [['PERMISO', EV.permiso - 0.1, -260, -170], ['APLAUSOS', EV.aplauda - 0.1, 250, -120]];
    items.forEach(([txt, t0, dx, dy], i) => { const a = smooth(prog(t, t0, t0 + 0.25)) * (1 - smooth(prog(t, EV.porque + 0.3, EV.porque + 1.0))); drawBubble(txt, head[0] + dx, head[1] + dy, a, t, i, { pop: 0.85 + 0.15 * easeOut(prog(t, t0, t0 + 0.25)), tail: head, size: 40 }); });
    ROW1.forEach((o, i) => { const cyc = (t * 0.45 + o.d) % 1, a = win(cyc, 0.1, 0.6, 0.1) * (1 - smooth(prog(t, EV.porque - 0.2, EV.porque + 0.4))) * smooth(prog(t, 0.3, 0.8)); if (a > 0.01) { const p = S(V3(o.x, 1.95, ROW1Z)); drawBubble('...', p[0], p[1], a * 0.8, t, i + 3, { size: 34 }); } });
  } else if (set === 'hall' && t >= T.OPIN0 && t < T.LIV0) {
    // todos opinan: llegan desde los lados (pop)
    EV.pops.forEach((t0, i) => {
      const side = i % 2 ? 1 : -1, u = easeOut(prog(t, t0 - 0.12, t0 + 0.3));
      const fx = side < 0 ? 0 : W, fy = head[1] + [-470, -360, -250, 190, 300][i];
      const x = lerp(side < 0 ? -200 : W + 200, fx, u);
      drawBubble(OPIN[i], x, fy, smooth(prog(t, t0 - 0.12, t0 + 0.1)), t, i, { pop: 0.8 + 0.2 * easeOut(prog(t, t0, t0 + 0.2)), tail: head });
    });
  } else if (set === 'liv') {
    const ch = S(V3(CRIT.x + 0.1, 1.45, CRIT.z + 0.5));
    [['VA A FRACASAR', EV.fracasar - 0.35, 36.3], ['SÉ REALISTA', EV.realista - 0.3, 40.6]].forEach(([txt, a0, a1], i) => {
      drawBubble(txt, ch[0] + 270, ch[1] - 40 + 70 * i, win(t, a0, a1, 0.25), t, i, { tail: ch, pop: 0.85 + 0.15 * easeOut(prog(t, a0, a0 + 0.25)) });
    });
  } else if (set === 'hall' && t >= T.QUI0) {
    // el ruido: todas las opiniones dan vueltas a su alrededor... y se apagan con el POWER OFF
    const all = ['PERMISO', 'APLAUSOS', ...OPIN, 'VA A FRACASAR'];
    const dead = smooth(prog(t, EV.power, EV.power + 0.12)), fall = smooth(prog(t, EV.power + 0.15, EV.power + 1.3));
    all.forEach((txt, i) => {
      const ang = i / all.length * Math.PI * 2 + (t - T.QUI0) * (0.35 + 0.05 * (i % 3)) * (dead > 0 ? 1 - dead : 1);
      const R = 330 + 50 * Math.sin(t * 0.8 + i), x = W / 2 + Math.cos(ang) * R, y = head[0] * 0 + 820 + Math.sin(ang) * R * 0.75;
      const a = smooth(prog(t, T.QUI0 + i * 0.25, T.QUI0 + i * 0.25 + 0.4)) * (0.55 + 0.25 * Math.sin(t * 5 + i)) * (1 - fall);
      drawBubble(txt, x, y, a, t, i, { size: 36, dead, fall });
    });
  }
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
  const a1 = smooth(prog(t, EV.permiso2 - 0.05, EV.permiso2 + 0.35)), a2 = smooth(prog(t, EV.voice_end + 0.05, EV.voice_end + 0.35));
  if (a1 <= 0) return;
  const y = SAFE.top + 160;
  const g = ctx.createLinearGradient(0, y - 160, 0, y + 190); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, `rgba(4,4,8,${0.55 * a1})`); g.addColorStop(0.75, `rgba(4,4,8,${0.55 * a1})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, y - 160, W, 350);
  ctx.save(); ctx.font = `900 120px ${FONT}`; ctx.letterSpacing = '5px'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const maxW = W - SAFE.left - SAFE.right - 20, mw = ctx.measureText('SIN PERMISO').width;
  const s = Math.min(1, maxW / mw) * (0.9 + 0.1 * easeOut(prog(t, EV.permiso2, EV.permiso2 + 0.4)));
  ctx.translate(TEXT_X, y + 30); ctx.scale(s, s); ctx.globalAlpha = a1;
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(8,4,2,0.9)'; ctx.strokeText('SIN PERMISO', 0, 0);
  ctx.shadowColor = 'rgba(255,180,80,0.8)'; ctx.shadowBlur = 30; ctx.fillStyle = '#ffc44f'; ctx.fillText('SIN PERMISO', 0, 0);
  ctx.restore();
  caption('CONSTRÚYELO SOLO.', y + 115, a2, '#fff1d6', 54);
}

// ------------------------------------------------------------------ render
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const set = setAt(t);
  const A = protoAt(tq);
  if (set === 'bed') A.clkW = V3(BX + CLK.x, 0.62, CLK.z - 0.06);
  applyCam(t, A);
  setLights(t, set, A);
  drawSky(t, set);
  if (set === 'bed') { drawRain(t); drawAlarmClock(t); }
  if (set === 'water') { drawWaves(t); updateRipples(t); }
  updateInvoice(t); updateSlabs(t);
  A.offA = pulse(t, EV.power, 0.25);
  // protagonista: frío antes del quiebre, dorado después
  const warm = set === 'dawn' || (set === 'hall' && t >= EV.power);
  const style = { color: '#f1e6d1', back: '#c2b49c', ink: '#120904', glow: warm ? 'rgba(255,190,100,0.5)' : 'rgba(150,190,255,0.25)', rim: warm ? goldRim(1) : coldRim(1), seed: 3, face: face({ ink: '#120904', ...(MOOD[A.mood] || {}) }) };
  const J = drawActor(PL[0], A, tq, fr, style);
  updateDebt(tq, A, J);
  // secundarios
  PL[1].m.visible = false; PL[2].m.visible = false;
  if (set === 'liv') { const C = criticAct(tq); drawActor(PL[1], C, tq, fr, { color: '#aab4c6', back: '#7e8aa0', ink: '#0e1220', glow: 'none', rim: coldRim(0.8), seed: 9, face: face({ ink: '#0e1220', brow: 0.8, smile: -0.15, talk: C.talk }) }); }
  if (set === 'water') drawActor(PL[1], drownAct(tq), tq, fr, { ...ST_COLD, seed: 13, face: face({ ink: '#0a1020', wide: true, talk: 0.6 + 0.4 * Math.sin(tq * 7) }) });
  if (set === 'dawn') { const Ls = loyalFigs(tq); Ls.forEach((Lf, i) => { if (Lf.alpha > 0.01) drawActor(PL[1 + i], Lf, tq, fr, { ...ST_WARM, seed: 17 + i * 4, face: face({ ink: '#1a0c04', smile: 0.45 }) }); }); }
  if (set === 'dawn') { drawGroup(PL[3], crowdFigs(tq), V3(DX + 3.1, 1.2, CROWD_Z), fr); PL[4].m.visible = false; } else hallRows(tq, fr);
  const chestW = J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2]);
  goldAt(t, set, chestW); mistAt(t, set); dustAt(t, set); sprayAt(t, set);
  renderer.render(scene, camera);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  if (set === 'hall') {
    if (SPOT.L.intensity > 0.1) { const p = S(V3(A.hip.x, 3.4, SPOT.L.position.z)); halo(p[0], p[1], 260, '200,220,255', 0.25 * SPOT.L.intensity / 9); }
    if (INVOICE.m.visible) { const p = S(INVOICE.m.position); halo(p[0], p[1], 200, '190,210,255', 0.25 + 0.4 * pulse(t, EV.invoice, 0.5)); }
    if (A.phone && A.phoneQ) { const pp = S(J.world(A.phoneQ)); halo(pp[0], pp[1], 240, A.phoneOn ? '110,160,255' : '255,200,120', A.phoneOn ? 0.45 : 0.7 * pulse(t, EV.power, 0.3)); }
    if (t >= EV.power) { const hs = S(chestW); halo(hs[0], hs[1], 300 + 120 * pulse(t, EV.power, 0.4), '255,190,100', 0.4 * smooth(prog(t, EV.power, EV.power + 0.6))); }
  } else if (set === 'bed') {
    const cp = S(V3(BX + CLK.x, 0.62, CLK.z - 0.05)); halo(cp[0], cp[1], 160, '255,90,70', t >= EV.alarm && t < 19.45 ? 0.55 : 0.18);
    const lp = S(V3(BX - 5.47, 1.0, -1.9)); if (lp[2] < 1) halo(lp[0], lp[1], 200, '170,200,255', 0.3);
  } else if (set === 'liv') {
    const tp = S(TV.scr.getWorldPosition(V3(0, 0, 0))); halo(tp[0], tp[1], 380, '120,160,255', 0.25 + 0.08 * Math.sin(t * 13));
    if (t > EV.diez - 0.2) { const sp = S(SIGN.m.position); halo(sp[0], sp[1], 420, '190,210,255', 0.3 * smooth(prog(t, EV.diez - 0.2, EV.diez + 0.4))); }
  } else if (set === 'water') {
    const mp = S(SUN.position.clone()); if (mp[2] < 1) halo(mp[0], mp[1], 260, '200,220,255', 0.45);
    const lp = S(V3(DOCK.x1 - 0.1, 1.68, DOCK.z0 + 0.06)); halo(lp[0], lp[1], 220, '160,190,255', 0.4);
  } else {
    const sunS = S(SUN.position.clone()); if (sunS[2] < 1) { halo(sunS[0], sunS[1], 760, '255,190,110', 0.65); sunRays(sunS[0], sunS[1], 1, t); }
    const hs = S(chestW); halo(hs[0], hs[1], 240, '255,190,100', 0.25);
  }
  // gradación
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = set === 'dawn' ? '#ffe9cf' : set === 'hall' && t >= EV.power ? lerpC('#ced8f2', '#f4e4d0', powerU(t)) : '#ced8f2';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  // destellos: cortes, POWER OFF dorado y la llegada del amanecer
  const cuts = [T.INV0, T.DEBT0, T.BED0, T.OPIN0, T.LIV0, T.WAT0, T.QUI0];
  let fl = 0; for (const c of cuts) fl = Math.max(fl, 0.35 * pulse(t, c, 0.09));
  const gold = Math.max(0.9 * pulse(t, EV.power, 0.18), 0.85 * win(t, T.DAWN0 - 0.12, T.DAWN0 + 0.3, 0.12));
  if (fl > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(200,220,255,${fl})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (gold > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,140,${0.6 * gold})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  vignette(set === 'dawn' ? 0.42 : 0.6);
  drawBubbles(t, A, J);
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
  SUBS[SUBS.length - 1].t1 = Math.min(SUBS[SUBS.length - 1].t1, EV.voice_end + 0.08);
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  return { ok: 1 };
};
window.__dbg = () => ({ PL, camera, protoAt, scene, THREE, V3, HALL, ROOM, LIV, WATER, DAWN, SLABS, EV, SUBS, dawnX });
window.__ready = true;
