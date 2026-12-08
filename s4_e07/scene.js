// S4 E07 (ES) - "ACTÚA COMO QUIERES SER" - temporada 4, formato narrado cinematográfico, 100% original
// De noche, frente a su holograma dorado punteado (TÚ MAÑANA). Al alba el despertador marca 06:00: lo apaga de un toque
// y se levanta a la vez que su holograma. Micro-escenas: entrena, pone el celular boca abajo, camina junto a una
// persona cálida dejando atrás las pantallas azules, trabaja de noche. La pantalla gigante marca $0 y él sigue
// poniendo bloques dorados. Entra de perfil por la gran puerta de una sala de mármol; una caja cae y la recoge sereno.
// En la galería del alba el holograma se le acerca paso a paso; en el mirador se funde con él en un destello kintsugi.
// Stickman 2D de tinta a 12 fps sobre escenas Three.js a 30 fps. Noir Ámbar + Kintsugi + Azul Frío.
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
// cámaras: pantalla completa y las dos mitades del split-screen vertical (540 x 1920 cada una)
const CAMS = { F: new THREE.PerspectiveCamera(50, W / H, 0.05, 400), L: new THREE.PerspectiveCamera(58, (W / 2) / H, 0.05, 400), R: new THREE.PerspectiveCamera(58, (W / 2) / H, 0.05, 400) };
let camera = CAMS.F;
const VIEW = { x0: 0, w: W };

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

// ------------------------------------------------------------------ luces globales
const hemi = new THREE.HemisphereLight(col('#6a80b8'), col('#0a0c14'), 0.8); scene.add(hemi);
const moonL = new THREE.DirectionalLight(col('#a8c4ff'), 1.3); moonL.position.set(-2, 5, -8); scene.add(moonL);
const keyL = new THREE.DirectionalLight(col('#b4c4e4'), 0.6); keyL.position.set(3, 5, 8); scene.add(keyL);
const heroL = new THREE.PointLight(col('#ffb060'), 0, 4, 1.4); scene.add(heroL);
const plight = (grp, c, i, d, x, y, z, decay = 1.6) => { const L = new THREE.PointLight(col(c), i, d, decay); L.position.set(x, y, z); grp.add(L); return L; };

// ------------------------------------------------------------------ medidas (cada decorado vive en su propia x)
const BX = 0, YX = 40, KX = 70, PX = 110, DX = 150, UX = 240, MX = 300, AX = 340, VX = 420;   // dormitorio, gimnasio, cocina, bloques, escritorio, calle, sala de mármol, galería, mirador
const woodM = stdM('#ffffff', { map: tiled(T_WOOD, 3, 3), roughness: 0.55, metalness: 0.05 });
const darkWood = stdM('#3a2618', { roughness: 0.6 });
const metalM = stdM('#2a3040', { roughness: 0.4, metalness: 0.6 });
function grassTuft(g, x, z, h, c, seed, y0 = 0) {
  const r = mulberry32(seed), m = stdM(c, { roughness: 1 });
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.02 + r() * 0.015, h * (0.6 + r() * 0.5), 4), m); b.position.set(x + (r() - 0.5) * 0.12, y0 + h * 0.3, z + (r() - 0.5) * 0.12); b.rotation.set((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5); g.add(b); }
}
// perfil de un camino (lista de [x, y]): altura del suelo en x (lineal a tramos)
function profY(P, x) {
  if (x <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const [x0, y0] = P[i - 1], [x1, y1] = P[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); }
  return P[P.length - 1][1];
}
// extruye un perfil [x, y] (cara superior = suelo por el que se camina) entre z0 y z1, con fondo en yb
function profileSolid(grp, P, yb, z0, z1, mat) {
  const sh = new THREE.Shape(); sh.moveTo(P[0][0], yb); for (const [x, y] of P) sh.lineTo(x, y); sh.lineTo(P[P.length - 1][0], yb); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0);
  const m = new THREE.Mesh(g, mat); grp.add(m); return m;
}
// texto grabado / letrero en un lienzo
function labelTex(lines, w, h, o = {}) {
  const [c, g] = canvas(w, h);
  if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const L of lines) {
    g.font = `${L.wt || 900} ${L.size}px "DejaVu Sans", sans-serif`; g.letterSpacing = (L.sp || 0) + 'px';
    if (L.shadow) { g.shadowColor = L.shadow; g.shadowBlur = L.blur || 20; }
    if (L.stroke) { g.lineWidth = L.lw || 6; g.strokeStyle = L.stroke; g.strokeText(L.t, L.x ?? w / 2, L.y); }
    g.fillStyle = L.c || '#fff'; g.fillText(L.t, L.x ?? w / 2, L.y); g.shadowBlur = 0;
  }
  return cvTex(c);
}
function ledTex(lines, w = 1024, h = 384, color = '255,170,60') {
  const [src, sg] = canvas(w, h);
  sg.fillStyle = '#000'; sg.fillRect(0, 0, w, h); sg.fillStyle = '#fff'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
  for (const [txt, x, y, size] of lines) { sg.font = `900 ${size}px "DejaVu Sans", sans-serif`; sg.fillText(txt, x, y); }
  const d = sg.getImageData(0, 0, w, h).data;
  const [c, g] = canvas(w, h);
  g.fillStyle = '#07080a'; g.fillRect(0, 0, w, h);
  const P = 8;
  for (let y = P / 2; y < h; y += P) for (let x = P / 2; x < w; x += P) {
    const on = d[(Math.floor(y) * w + Math.floor(x)) * 4] > 100;
    g.fillStyle = on ? `rgba(${color},1)` : 'rgba(40,50,70,0.35)';
    g.beginPath(); g.arc(x, y, on ? 3.2 : 2.2, 0, 7); g.fill();
  }
  return cvTex(c);
}
const fogPlane = (grp, x, y, z, w, h, c, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: mistTex, color: col(c), transparent: true, opacity: o, depthWrite: false, toneMapped: false })); m.position.set(x, y, z); m.renderOrder = 3; grp.add(m); return m; };
const glowSprite = (grp, x, y, z, s, c, o = 0.6) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: col(c), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.position.set(x, y, z); m.scale.set(s, s, 1); m.renderOrder = 4; grp.add(m); return m; };

// tarjeta de luz punteada (el holograma usa la misma trama)
function dotGrid(n = 9) { const [c, g] = canvas(n, n); g.fillStyle = '#fff'; g.beginPath(); g.arc(n / 2, n / 2, n * 0.3, 0, 7); g.fill(); return c; }


// ------------------------------------------------------------------ oro kintsugi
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

// ------------------------------------------------------------------ 1-2. el dormitorio: de noche (azul frío, frente a su holograma) y al alba (06:00)
const BED_G = new THREE.Group(); scene.add(BED_G);
const BED_X0 = BX - 2.3, BED_X1 = BX - 0.2, BED_Z0 = -1.75, BED_Z1 = -0.1, MAT_Y = 0.58;
const NS_X0 = BX + 0.02, NS_X1 = BX + 0.4, NS_TOP = 0.56, NS_Z = -1.97;                  // mesita de noche con el despertador
const CLOCK_X = BX + 0.21, CLOCK_Y = NS_TOP + 0.07, CLOCK_Z = NS_Z;
const WIN_X0 = BX + 1.4, WIN_X1 = BX + 2.9, WIN_Y0 = 0.85, WIN_Y1 = 2.55, BACK_Z = -2.6;
let CLOCK_FACE = null, CLOCK_GLOW = null, BED_LAMP = null;
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), stdM('#ffffff', { map: tiled(T_WOOD, 5, 4), color: col('#8a7462'), roughness: 0.5 })); floor.rotation.x = -Math.PI / 2; floor.position.set(BX, 0, -0.5); BED_G.add(floor);
  // pared del fondo con el ventanal (hueco real) y zócalo
  const wallM = stdM('#ffffff', { map: tiled(T_WALL, 3, 2), color: col('#5a6478'), roughness: 0.9 });
  box(BED_G, wallM, BX - 6, WIN_X0, 0, 3.2, BACK_Z - 0.12, BACK_Z); box(BED_G, wallM, WIN_X1, BX + 6, 0, 3.2, BACK_Z - 0.12, BACK_Z);
  box(BED_G, wallM, WIN_X0, WIN_X1, 0, WIN_Y0, BACK_Z - 0.12, BACK_Z); box(BED_G, wallM, WIN_X0, WIN_X1, WIN_Y1, 3.2, BACK_Z - 0.12, BACK_Z);
  box(BED_G, stdM('#2a2622'), BX - 6, BX + 6, 0, 0.1, BACK_Z, BACK_Z + 0.02);
  // marco y cruz del ventanal, alféizar y cortinas
  const fr = stdM('#e8e4dc', { roughness: 0.5 });
  box(BED_G, fr, WIN_X0 - 0.06, WIN_X1 + 0.06, WIN_Y0 - 0.06, WIN_Y0, BACK_Z - 0.1, BACK_Z + 0.12);
  box(BED_G, fr, WIN_X0 - 0.06, WIN_X1 + 0.06, WIN_Y1, WIN_Y1 + 0.06, BACK_Z - 0.1, BACK_Z + 0.04);
  box(BED_G, fr, WIN_X0 - 0.06, WIN_X0, WIN_Y0, WIN_Y1, BACK_Z - 0.1, BACK_Z + 0.04); box(BED_G, fr, WIN_X1, WIN_X1 + 0.06, WIN_Y0, WIN_Y1, BACK_Z - 0.1, BACK_Z + 0.04);
  box(BED_G, fr, (WIN_X0 + WIN_X1) / 2 - 0.025, (WIN_X0 + WIN_X1) / 2 + 0.025, WIN_Y0, WIN_Y1, BACK_Z - 0.08, BACK_Z - 0.04);
  box(BED_G, fr, WIN_X0, WIN_X1, 1.7, 1.74, BACK_Z - 0.08, BACK_Z - 0.04);
  const curt = stdM('#3a4a6a', { roughness: 1, side: THREE.DoubleSide });
  for (const [x0, x1] of [[WIN_X0 - 0.55, WIN_X0 - 0.05], [WIN_X1 + 0.05, WIN_X1 + 0.5]]) {
    const g = new THREE.PlaneGeometry(x1 - x0, 2.9, 16, 1); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.sin(p.getX(i) * 28));
    const m = new THREE.Mesh(g, curt); m.position.set((x0 + x1) / 2, 1.55, BACK_Z + 0.12); BED_G.add(m);
  }
  rod(BED_G, metalM, V3(WIN_X0 - 0.7, 3.02, BACK_Z + 0.14), V3(WIN_X1 + 0.7, 3.02, BACK_Z + 0.14), 0.015);
  // la ciudad tras el cristal (edificios recortados, ventanas encendidas)
  const city = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), new THREE.MeshBasicMaterial({ map: T_CITY, transparent: true, toneMapped: false, color: col('#9aa8c8'), fog: false }));
  city.position.set(BX + 2.2, 2.0, -26); BED_G.add(city);
  // la cama (cabecero, somier, colchón, sábana, manta doblada y almohadas)
  box(BED_G, darkWood, BED_X0 - 0.08, BED_X0, 0, 1.15, BED_Z0, BED_Z1);
  box(BED_G, darkWood, BED_X0, BED_X1, 0.12, 0.4, BED_Z0, BED_Z1);
  for (const [lx, lz] of [[BED_X0 + 0.05, BED_Z0 + 0.05], [BED_X1 - 0.05, BED_Z0 + 0.05], [BED_X0 + 0.05, BED_Z1 - 0.05], [BED_X1 - 0.05, BED_Z1 - 0.05]]) box(BED_G, darkWood, lx - 0.04, lx + 0.04, 0, 0.12, lz - 0.04, lz + 0.04);
  box(BED_G, stdM('#dcd8d0', { roughness: 0.9 }), BED_X0 + 0.02, BED_X1 - 0.02, 0.4, MAT_Y - 0.02, BED_Z0 + 0.02, BED_Z1 - 0.02);
  box(BED_G, stdM('#3a5a8a', { roughness: 1 }), BED_X0 + 0.7, BED_X1 - 0.35, MAT_Y - 0.02, MAT_Y + 0.03, BED_Z0, BED_Z1 + 0.02);
  box(BED_G, stdM('#2e4a78', { roughness: 1 }), BED_X0 + 0.7, BED_X1 - 0.35, 0.2, MAT_Y + 0.03, BED_Z1, BED_Z1 + 0.03);
  for (const z of [-1.4, -0.75]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10), stdM('#eeeae2', { roughness: 1 })); p.scale.set(0.5, 0.28, 0.85); p.position.set(BED_X0 + 0.3, MAT_Y + 0.06, z); BED_G.add(p); }
  // mesita con el despertador digital 06:00, lámpara y un libro
  box(BED_G, darkWood, NS_X0, NS_X1, 0, NS_TOP, NS_Z - 0.2, NS_Z + 0.2);
  box(BED_G, stdM('#2a1c12'), NS_X0 + 0.03, NS_X1 - 0.03, 0.26, 0.29, NS_Z + 0.2, NS_Z + 0.21);
  box(BED_G, stdM('#1a1c22', { roughness: 0.4 }), CLOCK_X - 0.12, CLOCK_X + 0.12, NS_TOP, NS_TOP + 0.13, CLOCK_Z - 0.05, CLOCK_Z + 0.05);
  CLOCK_FACE = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.1), new THREE.MeshBasicMaterial({ map: ledTex([['06:00', 512, 200, 300]], 1024, 400, '255,90,60'), toneMapped: false }));
  CLOCK_FACE.position.set(CLOCK_X, NS_TOP + 0.066, CLOCK_Z + 0.052); BED_G.add(CLOCK_FACE);
  CLOCK_GLOW = glowSprite(BED_G, CLOCK_X, NS_TOP + 0.07, CLOCK_Z + 0.1, 0.5, '#ff6a40', 0.35);
  box(BED_G, stdM('#7a3a2a'), NS_X0 + 0.04, NS_X0 + 0.14, NS_TOP, NS_TOP + 0.03, NS_Z - 0.14, NS_Z + 0.02);
  // armario, estantería con libros, cuadros, escritorio con silla, planta, alfombra y una lámpara de pie
  box(BED_G, darkWood, BX - 5.2, BX - 3.4, 0, 2.3, BACK_Z, BACK_Z + 0.6);
  box(BED_G, stdM('#1a120c'), BX - 4.31, BX - 4.29, 0.1, 2.2, BACK_Z + 0.6, BACK_Z + 0.61);
  const bc = ['#7a3a2a', '#2a4a6a', '#c8a050', '#3a5a3a', '#6a4a7a'], r = mulberry32(61);
  for (let s = 0; s < 2; s++) { box(BED_G, darkWood, BX - 2.1, BX - 0.6, 1.55 + s * 0.42, 1.58 + s * 0.42, BACK_Z, BACK_Z + 0.25); for (let k = 0; k < 8; k++) box(BED_G, stdM(bc[k % 5]), BX - 2.05 + k * 0.15, BX - 1.94 + k * 0.15, 1.58 + s * 0.42, 1.58 + s * 0.42 + 0.22 + r() * 0.1, BACK_Z + 0.02, BACK_Z + 0.22); }
  for (const [x, w, h] of [[BX + 0.4, 0.55, 0.75], [BX + 3.6, 0.7, 0.5]]) { box(BED_G, stdM('#1a1410'), x - w / 2, x + w / 2, 1.7 - h / 2, 1.7 + h / 2, BACK_Z, BACK_Z + 0.03); box(BED_G, stdM(r() < 0.5 ? '#c89060' : '#6a8ab0', { roughness: 0.6 }), x - w / 2 + 0.05, x + w / 2 - 0.05, 1.75 - h / 2, 1.65 + h / 2, BACK_Z + 0.03, BACK_Z + 0.035); }
  box(BED_G, woodM, BX + 3.3, BX + 4.6, 0.74, 0.78, BACK_Z + 0.05, BACK_Z + 0.7);
  for (const lx of [BX + 3.35, BX + 4.55]) box(BED_G, darkWood, lx - 0.03, lx + 0.03, 0, 0.74, BACK_Z + 0.1, BACK_Z + 0.65);
  box(BED_G, stdM('#2a2a30'), BX + 3.7, BX + 4.1, 0.78, 1.05, BACK_Z + 0.25, BACK_Z + 0.28);
  cyl(BED_G, stdM('#6a4a2a'), BX + 3.0, 0, 0.32, BACK_Z + 0.4, 0.16, 0.2, 14);
  for (let k = 0; k < 9; k++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), stdM(k % 2 ? '#2e5a3a' : '#3e6a46', { roughness: 0.9 })); lf.scale.set(0.5, 1.4, 0.4); lf.position.set(BX + 3.0 + Math.cos(k * 0.7) * 0.15, 0.55 + (k % 3) * 0.12, BACK_Z + 0.4 + Math.sin(k * 0.7) * 0.12); lf.rotation.z = Math.cos(k * 0.7) * 0.6; BED_G.add(lf); }
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.3, 40), stdM('#6a3a34', { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.scale.set(1.4, 0.8, 1); rug.position.set(BX + 1.3, 0.004, -0.5); BED_G.add(rug);
  const rug2 = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.08, 40), stdM('#c8a060', { roughness: 1 })); rug2.rotation.x = -Math.PI / 2; rug2.scale.set(1.4, 0.8, 1); rug2.position.set(BX + 1.3, 0.006, -0.5); BED_G.add(rug2);
  cyl(BED_G, metalM, BX - 3.0, 0, 1.6, BACK_Z + 0.4, 0.015, 0.015, 8); cyl(BED_G, metalM, BX - 3.0, 0, 0.03, BACK_Z + 0.4, 0.16, 0.16, 16);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.28, 18, 1, true), stdM('#e8dcc4', { side: THREE.DoubleSide, emissive: col('#ffb870'), emissiveIntensity: 0.4 })); shade.position.set(BX - 3.0, 1.66, BACK_Z + 0.4); BED_G.add(shade);
  // primer plano: el borde de una silla con ropa y unas zapatillas en el suelo
  box(BED_G, darkWood, BX + 4.2, BX + 4.7, 0.45, 0.5, 0.6, 1.1); for (const [lx, lz] of [[4.25, 0.65], [4.65, 0.65], [4.25, 1.05], [4.65, 1.05]]) box(BED_G, darkWood, BX + lx - 0.02, BX + lx + 0.02, 0, 0.45, lz - 0.02, lz + 0.02);
  box(BED_G, stdM('#3a4a5a', { roughness: 1 }), BX + 4.15, BX + 4.75, 0.5, 0.56, 0.62, 1.08);
  for (const dz of [0, 0.16]) { const sh = box(BED_G, stdM('#d8d4cc'), BX + 0.75, BX + 1.03, 0, 0.08, -1.0 + dz, -0.9 + dz); sh.rotation.y = 0.3; }
  fogPlane(BED_G, BX, 1.4, -2.2, 14, 2.6, '#6a7aa8', 0.08);
}
// luz de la ventana (luna de noche, alba cálida al amanecer), lámpara de pie y el resplandor rojo del reloj
const winLight = new THREE.SpotLight(col('#9ab4ff'), 14, 14, 0.7, 0.6, 1.2); winLight.position.set(BX + 2.2, 2.4, -4.5); winLight.target.position.set(BX + 0.6, 0, -0.4); BED_G.add(winLight); BED_G.add(winLight.target);
const bedFill = plight(BED_G, '#6a80c0', 2.2, 9, BX + 0.8, 2.4, 2.4);
BED_LAMP = plight(BED_G, '#ffb870', 0.0, 5, BX - 3.0, 1.6, BACK_Z + 0.6);
const clockL = plight(BED_G, '#ff6a40', 0.5, 1.6, CLOCK_X, NS_TOP + 0.2, CLOCK_Z + 0.3);
const holoL = plight(BED_G, '#ffc070', 0.0, 4, BX + 1.9, 1.1, -0.3);

// ------------------------------------------------------------------ 3a. el gimnasio de madrugada: entrena bajo un foco cálido imitando a su holograma
const GYM_G = new THREE.Group(); scene.add(GYM_G);
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), stdM('#24262c', { roughness: 0.75 })); floor.rotation.x = -Math.PI / 2; floor.position.set(YX, 0, -0.8); GYM_G.add(floor);
  for (let k = -6; k <= 6; k++) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 8), basic(col('#16181c'))); ln.rotation.x = -Math.PI / 2; ln.position.set(YX + k, 0.002, -0.8); GYM_G.add(ln); }
  const plat = box(GYM_G, stdM('#5a4232', { map: tiled(T_WOOD, 2, 1), roughness: 0.6 }), YX - 1.1, YX + 1.9, 0, 0.03, -0.9, 0.7);
  box(GYM_G, stdM('#ffffff', { map: tiled(T_WALL, 4, 2), color: col('#5a4a44') }), YX - 7, YX + 7, 0, 4, -3.1, -2.9);
  // espejo de pared (refleja luz, no imágenes) con marco negro
  box(GYM_G, stdM('#1a1c22'), YX - 2.6, YX + 2.6, 0.25, 2.35, -2.9, -2.86);
  box(GYM_G, stdM('#6a7a90', { roughness: 0.05, metalness: 0.95 }), YX - 2.5, YX + 2.5, 0.3, 2.3, -2.86, -2.85);
  // rack de mancuernas (dos baldas con pares de colores) y barra olímpica en su soporte
  box(GYM_G, metalM, YX - 4.6, YX - 2.9, 0.5, 0.54, -2.7, -2.2); box(GYM_G, metalM, YX - 4.6, YX - 2.9, 0.9, 0.94, -2.75, -2.35);
  for (const lx of [YX - 4.55, YX - 2.95]) box(GYM_G, metalM, lx - 0.03, lx + 0.03, 0, 0.95, -2.72, -2.2);
  const dbM = stdM('#2a2c32', { metalness: 0.7, roughness: 0.35 });
  for (let k = 0; k < 6; k++) for (const [y, z] of [[0.6, -2.45], [1.0, -2.55]]) { const x = YX - 4.4 + k * 0.27; for (const dx of [-0.07, 0.07]) { const c = cyl(GYM_G, dbM, x + dx, y - 0.06, y + 0.06, z, 0.05 + k * 0.004, 0.05 + k * 0.004, 12); c.rotation.z = Math.PI / 2; } }
  for (const lx of [YX + 3.0, YX + 4.4]) { box(GYM_G, metalM, lx - 0.04, lx + 0.04, 0, 2.2, -2.5, -2.42); box(GYM_G, metalM, lx - 0.15, lx + 0.15, 0, 0.04, -2.75, -2.15); box(GYM_G, metalM, lx - 0.04, lx + 0.12, 1.35, 1.4, -2.48, -2.44); }
  const bar = cyl(GYM_G, stdM('#b0b4bc', { metalness: 0.9, roughness: 0.25 }), YX + 3.7, 1.42 - 1.0, 1.42 + 1.0, -2.46, 0.016, 0.016, 10); bar.rotation.z = Math.PI / 2;
  for (const dx of [-0.85, 0.85]) { const pl = cyl(GYM_G, stdM('#1a1a1e', { roughness: 0.5 }), YX + 3.7 + dx, 1.42 - 0.03, 1.42 + 0.03, -2.46, 0.22, 0.22, 24); pl.rotation.z = Math.PI / 2; }
  // banco plano, kettlebells, discos apoyados y una cuerda de saltar
  box(GYM_G, stdM('#1a1a20', { roughness: 0.6 }), YX + 2.4, YX + 3.6, 0.38, 0.46, -1.3, -1.0); for (const lx of [YX + 2.5, YX + 3.5]) box(GYM_G, metalM, lx - 0.03, lx + 0.03, 0, 0.38, -1.2, -1.1);
  for (let k = 0; k < 3; k++) { const kb = new THREE.Mesh(new THREE.SphereGeometry(0.12 + k * 0.02, 14, 10), dbM); kb.position.set(YX - 2.4 + k * 0.4, 0.12 + k * 0.02, -1.7); GYM_G.add(kb); const h = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 6, 14, Math.PI), dbM); h.position.set(YX - 2.4 + k * 0.4, 0.24 + k * 0.04, -1.7); GYM_G.add(h); }
  for (let k = 0; k < 4; k++) { const d = cyl(GYM_G, stdM('#1e1e24'), YX - 5.6 + k * 0.05, 0.25, 0.29, -2.7, 0.25 - k * 0.03, 0.25 - k * 0.03, 22); d.rotation.x = Math.PI / 2 - 0.15; d.position.y = 0.25 - k * 0.03; }
  // cartel DISCIPLINA en la pared, focos de techo y vigas
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.5), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'DISCIPLINA', y: 64, size: 84, sp: 14, c: '#ffcf80', shadow: 'rgba(255,170,80,0.9)', blur: 24 }], 1024, 128), transparent: true, toneMapped: false }));
  sign.position.set(YX + 0.4, 2.75, -2.88); GYM_G.add(sign);
  for (let k = -3; k <= 3; k++) box(GYM_G, stdM('#1a1a1e'), YX + k * 2 - 0.08, YX + k * 2 + 0.08, 3.7, 3.9, -3, 2);
  for (const lx of [-3.5, 3.5]) { box(GYM_G, stdM('#2a2a30'), YX + lx - 0.3, YX + lx + 0.3, 3.6, 3.66, -1.2, -0.6); glowSprite(GYM_G, YX + lx, 3.55, -0.9, 0.8, '#ffd8a0', 0.25); }
  fogPlane(GYM_G, YX, 1.4, -2.0, 14, 2.6, '#8a7060', 0.12);
}
const GYM_BEAM = new THREE.Mesh(new THREE.ConeGeometry(1.25, 3.8, 32, 1, true), new THREE.MeshBasicMaterial({ color: col('#ffb860'), transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
GYM_BEAM.position.set(YX + 0.45, 1.9, -0.1); GYM_BEAM.renderOrder = 4; GYM_G.add(GYM_BEAM);
const GYM_SPOT = new THREE.SpotLight(col('#ffc078'), 30, 8, 0.5, 0.5, 1.2); GYM_SPOT.position.set(YX + 0.45, 3.8, 0.2); GYM_SPOT.target.position.set(YX + 0.45, 0, 0); GYM_G.add(GYM_SPOT); GYM_G.add(GYM_SPOT.target);
const gymFill = plight(GYM_G, '#6a7aa8', 1.6, 9, YX - 1.5, 2.4, 2.4);

// ------------------------------------------------------------------ 3b. la mesa de la cocina por la mañana: pone el celular boca abajo
const KIT_G = new THREE.Group(); scene.add(KIT_G);
const TBL_X0 = KX + 0.32, TBL_X1 = KX + 1.5, TBL_TOP = 0.76, PH_X = KX + 0.62, PH_Z = 0.02;
let PHONE = null, PH_SCREEN = null, PH_GLOW = null;
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), stdM('#ffffff', { map: tiled(T_STONE, 8, 6), color: col('#a89a8a'), roughness: 0.45 })); floor.rotation.x = -Math.PI / 2; floor.position.set(KX, 0, -0.8); KIT_G.add(floor);
  box(KIT_G, stdM('#ffffff', { map: tiled(T_WALL, 4, 2), color: col('#a89480') }), KX - 6, KX + 6, 0, 3.4, -2.6, -2.45);
  // encimera con armarios bajos y altos, fregadero, cafetera, tarros y una ventana con la mañana
  const cab = stdM('#3e4a56', { roughness: 0.55 }), top = stdM('#d8d0c4', { roughness: 0.3 });
  box(KIT_G, cab, KX - 3.6, KX + 0.4, 0, 0.86, -2.45, -1.85); box(KIT_G, top, KX - 3.65, KX + 0.45, 0.86, 0.9, -2.47, -1.8);
  box(KIT_G, cab, KX - 3.6, KX - 1.7, 1.55, 2.3, -2.45, -2.1); box(KIT_G, cab, KX - 0.6, KX + 0.4, 1.55, 2.3, -2.45, -2.1);
  for (let k = 0; k < 6; k++) box(KIT_G, stdM('#c8b890', { metalness: 0.7, roughness: 0.3 }), KX - 3.45 + k * 0.62, KX - 3.25 + k * 0.62, 0.74, 0.76, -1.85, -1.82);
  box(KIT_G, stdM('#9aa0a8', { metalness: 0.8, roughness: 0.25 }), KX - 2.2, KX - 1.6, 0.84, 0.9, -2.35, -1.95);
  rod(KIT_G, stdM('#b0b4bc', { metalness: 0.9, roughness: 0.2 }), V3(KX - 1.9, 0.9, -2.38), V3(KX - 1.9, 1.15, -2.2), 0.015);
  box(KIT_G, stdM('#1a1a1e', { metalness: 0.4 }), KX - 0.4, KX - 0.12, 0.9, 1.22, -2.35, -2.1);
  for (let k = 0; k < 3; k++) cyl(KIT_G, stdM(['#c8a060', '#8a5a3a', '#e0d8c8'][k], { roughness: 0.4 }), KX - 3.3 + k * 0.22, 0.9, 1.08 + k * 0.03, -2.25, 0.07, 0.07, 14);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.75), basic(col('#ffd8a8'))); win.position.set(KX - 1.15, 1.75, -2.44); KIT_G.add(win);
  box(KIT_G, stdM('#e8e4dc'), KX - 1.7, KX - 0.6, 1.33, 1.37, -2.45, -2.3); box(KIT_G, stdM('#e8e4dc'), KX - 1.18, KX - 1.12, 1.37, 2.13, -2.44, -2.42);
  glowSprite(KIT_G, KX - 1.15, 1.75, -2.3, 2.2, '#ffc890', 0.3);
  // nevera, una planta y la luz colgante sobre la mesa
  box(KIT_G, stdM('#c8ccd2', { metalness: 0.5, roughness: 0.3 }), KX + 2.2, KX + 3.1, 0, 2.0, -2.45, -1.8); box(KIT_G, stdM('#8a8e96'), KX + 2.25, KX + 2.28, 0.9, 1.6, -1.79, -1.76);
  cyl(KIT_G, stdM('#a06a40'), KX + 3.6, 0, 0.4, -2.0, 0.17, 0.2, 14);
  for (let k = 0; k < 8; k++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), stdM(k % 2 ? '#3a6a3a' : '#4a7a46', { roughness: 0.9 })); lf.scale.set(0.45, 1.5, 0.4); lf.position.set(KX + 3.6 + Math.cos(k * 0.8) * 0.15, 0.65 + (k % 3) * 0.13, -2.0 + Math.sin(k * 0.8) * 0.12); lf.rotation.z = Math.cos(k * 0.8) * 0.6; KIT_G.add(lf); }
  rod(KIT_G, metalM, V3(KX + 0.9, 3.4, 0), V3(KX + 0.9, 2.15, 0), 0.006);
  const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.2, 20, 1, true), stdM('#1a1a1e', { side: THREE.DoubleSide })); lamp.position.set(KX + 0.9, 2.08, 0); KIT_G.add(lamp);
  glowSprite(KIT_G, KX + 0.9, 1.98, 0, 0.5, '#ffd8a0', 0.5);
  // la mesa (tablero de madera, patas), taza humeante, un plato y la silla del otro lado
  box(KIT_G, woodM, TBL_X0, TBL_X1, TBL_TOP - 0.05, TBL_TOP, -0.45, 0.45);
  for (const [lx, lz] of [[TBL_X0 + 0.06, -0.38], [TBL_X1 - 0.06, -0.38], [TBL_X0 + 0.06, 0.38], [TBL_X1 - 0.06, 0.38]]) box(KIT_G, darkWood, lx - 0.03, lx + 0.03, 0, TBL_TOP - 0.05, lz - 0.03, lz + 0.03);
  cyl(KIT_G, stdM('#e8e4dc', { roughness: 0.4 }), TBL_X0 + 0.75, TBL_TOP, TBL_TOP + 0.1, -0.15, 0.045, 0.05, 16);
  cyl(KIT_G, stdM('#f0ece4', { roughness: 0.4 }), TBL_X0 + 0.45, TBL_TOP, TBL_TOP + 0.015, -0.25, 0.12, 0.1, 24);
  box(KIT_G, stdM('#c8b8a0'), TBL_X0 + 0.15, TBL_X0 + 0.45, TBL_TOP, TBL_TOP + 0.02, 0.15, 0.36);
  box(KIT_G, darkWood, TBL_X1 + 0.2, TBL_X1 + 0.62, 0.45, 0.5, -0.25, 0.2); box(KIT_G, darkWood, TBL_X1 + 0.58, TBL_X1 + 0.62, 0.5, 1.0, -0.25, 0.2);
  for (const [lx, lz] of [[0.23, -0.22], [0.59, -0.22], [0.23, 0.17], [0.59, 0.17]]) box(KIT_G, darkWood, TBL_X1 + lx - 0.02, TBL_X1 + lx + 0.02, 0, 0.45, lz - 0.02, lz + 0.02);
  // el celular: cuerpo negro con la pantalla azul brillante (al darse la vuelta queda boca abajo y se apaga)
  PHONE = new THREE.Group(); PHONE.position.set(PH_X, TBL_TOP + 0.006, PH_Z); KIT_G.add(PHONE);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.08), stdM('#121318', { metalness: 0.6, roughness: 0.3 })); PHONE.add(body);
  const scr = (() => { const [c, g] = canvas(256, 128); g.fillStyle = '#0a1a3a'; g.fillRect(0, 0, 256, 128); for (let k = 0; k < 6; k++) { g.fillStyle = ['#3a7aff', '#ff4a7a', '#5ac8ff', '#ffaa3a', '#8a5aff', '#3aff9a'][k]; rrect(g, 14 + (k % 3) * 80, 14 + Math.floor(k / 3) * 56, 66, 44, 8); g.fill(); } g.fillStyle = '#ff3a3a'; g.beginPath(); g.arc(232, 18, 14, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '900 16px "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.fillText('99+', 232, 24); return cvTex(c); })();
  PH_SCREEN = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.072), new THREE.MeshBasicMaterial({ map: scr, toneMapped: false, transparent: true })); PH_SCREEN.rotation.x = -Math.PI / 2; PH_SCREEN.position.y = 0.0065; PHONE.add(PH_SCREEN);
  PH_GLOW = glowSprite(KIT_G, PH_X, TBL_TOP + 0.08, PH_Z, 0.6, '#4a8aff', 0.5);
  fogPlane(KIT_G, KX, 1.3, -1.6, 12, 2.4, '#b09a80', 0.08);
}
const kitSun = new THREE.DirectionalLight(col('#ffd0a0'), 1.6); kitSun.position.set(KX - 3, 4, -1); kitSun.target.position.set(KX + 0.5, 0, 0); KIT_G.add(kitSun); KIT_G.add(kitSun.target);
const kitFill = plight(KIT_G, '#ffc890', 3.0, 5, KX + 0.9, 1.95, 0.1);
const phoneL = plight(KIT_G, '#4a8aff', 1.2, 1.5, PH_X, TBL_TOP + 0.2, PH_Z + 0.1);

// ------------------------------------------------------------------ 3c. la calle al atardecer: camina de perfil junto a una persona cálida y deja atrás las pantallas azules
function facadeTex(seed, cols, floors, base) {
  const W0 = 512, H0 = 128 * floors + 160, r = mulberry32(seed);
  const [c, g] = canvas(W0, H0), [ce, ge] = canvas(W0, H0);
  g.fillStyle = base; g.fillRect(0, 0, W0, H0); ge.fillStyle = '#000'; ge.fillRect(0, 0, W0, H0);
  for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.05})`; g.fillRect(r() * W0, r() * H0, 2 + r() * 6, 2 + r() * 6); }
  const cw = W0 / cols;
  for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
    const x = k * cw + cw * 0.22, y = 26 + f * 128, w = cw * 0.56, h = 84, lit = r() < 0.2;
    g.fillStyle = '#12161e'; g.fillRect(x - 5, y - 5, w + 10, h + 10);
    g.fillStyle = lit ? '#e8c890' : '#1e2638'; g.fillRect(x, y, w, h);
    if (lit) { ge.fillStyle = '#c89a60'; ge.fillRect(x, y, w, h); }
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillRect(x, y + h * 0.45, w, 4);
  }
  const yS = H0 - 160;
  g.fillStyle = '#181c24'; g.fillRect(0, yS, W0, 160);
  g.fillStyle = '#3a404a'; g.fillRect(24, yS + 20, W0 - 48, 140);
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 3; for (let y = yS + 28; y < H0; y += 12) { g.beginPath(); g.moveTo(24, y); g.lineTo(W0 - 24, y); g.stroke(); }
  return [cvTex(c), cvTex(ce), H0 / W0];
}
const CITY = new THREE.Group(); scene.add(CITY);
const FAC_Z = -2.2;
const DISTR = [UX - 3.4, UX - 1.0, UX + 1.6, UX + 4.2];              // pantallas que distraen (anuncios, notificaciones)
{
  const r = mulberry32(29), cols = ['#3a3e4a', '#34404e', '#40404a', '#363a46', '#3e3a48'];
  let x = UX - 16, i = 0;
  while (x < UX + 18) {
    const w = 3.0 + r() * 2.0, fl = 3 + Math.floor(r() * 3);
    const [map, em, asp] = facadeTex(90 + i, Math.round(w / 1.2), fl, cols[i % cols.length]);
    const h = w * asp, M = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: col('#ffffff'), emissiveIntensity: 0.9, roughness: 0.8 });
    const b = box(CITY, M, x, x + w, 0, h, -9, FAC_Z); b.material = [stdM(cols[i % cols.length]), stdM(cols[i % cols.length]), stdM('#22242c'), stdM('#22242c'), M, M];
    box(CITY, stdM('#22262e'), x - 0.05, x + w + 0.05, h, h + 0.16, FAC_Z - 0.15, FAC_Z + 0.15);
    x += w + 0.04; i++;
  }
  // acera, bordillo, calzada mojada, farolas, cables, alcantarillas y charcos
  const side = new THREE.Mesh(new THREE.PlaneGeometry(36, 3.1), stdM('#ffffff', { map: tiled(T_STONE, 30, 3), color: col('#50586a'), roughness: 0.35, metalness: 0.35 })); side.rotation.x = -Math.PI / 2; side.position.set(UX, 0.001, -0.65); CITY.add(side);
  box(CITY, stdM('#3a3e48'), UX - 18, UX + 18, 0, 0.12, 0.9, 1.05);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(36, 8), stdM('#1a1e26', { roughness: 0.25, metalness: 0.5 })); road.rotation.x = -Math.PI / 2; road.position.set(UX, -0.02, 5); CITY.add(road);
  for (let k = -16; k < 18; k += 3) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.12), basic(col('#8a8a7a'))); ln.rotation.x = -Math.PI / 2; ln.position.set(UX + k, -0.01, 4.2); CITY.add(ln); }
  const lampM = stdM('#1a1e26', { metalness: 0.6, roughness: 0.4 });
  for (const lx of [-7.5, -1.4, 4.0, 10]) { cyl(CITY, lampM, UX + lx, 0, 4.2, 0.75, 0.05, 0.06, 10); rod(CITY, lampM, V3(UX + lx, 4.2, 0.75), V3(UX + lx, 4.4, 0.2), 0.03); const l = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), basic(col('#ffe0b0'))); l.position.set(UX + lx, 4.3, 0.15); CITY.add(l); glowSprite(CITY, UX + lx, 4.3, 0.2, 1.8, '#ffd0a0', 0.4); }
  for (const z of [0.8, -1.0]) { const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 36, 4), metalM); cb.rotation.z = Math.PI / 2; cb.position.set(UX, 5.8 + z * 0.2, z - 1.2); CITY.add(cb); }
  for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(0.25 + r() * 0.35, 20), stdM('#2a3448', { roughness: 0.05, metalness: 0.8 })); p.rotation.x = -Math.PI / 2; p.scale.y = 0.5; p.position.set(UX - 10 + r() * 20, 0.004, -1.6 + r() * 2.2); CITY.add(p); }
  // pantallas azules de distracción en las fachadas: likes, notificaciones, "un video más"
  const screenTex = (k) => { const [c, g] = canvas(512, 320); g.fillStyle = '#081430'; g.fillRect(0, 0, 512, 320); g.textAlign = 'center'; g.fillStyle = '#5aa8ff'; g.shadowColor = '#3a8aff'; g.shadowBlur = 20;
    if (k === 0) { g.font = '900 120px "DejaVu Sans", sans-serif'; g.fillText('♥ 99+', 256, 200); }
    else if (k === 1) { g.font = '900 64px "DejaVu Sans", sans-serif'; g.fillText('1 VIDEO', 256, 140); g.fillText('MÁS', 256, 220); }
    else if (k === 2) { g.font = '900 54px "DejaVu Sans", sans-serif'; g.fillText('NOTIFICACIONES', 256, 130); g.font = '900 110px "DejaVu Sans", sans-serif'; g.fillText('(37)', 256, 260); }
    else { g.font = '900 96px "DejaVu Sans", sans-serif'; g.fillText('SCROLL', 256, 150); g.font = '900 70px "DejaVu Sans", sans-serif'; g.fillText('▼ ▼ ▼', 256, 250); }
    return cvTex(c); };
  DISTR.forEach((x, k) => {
    box(CITY, stdM('#10141c'), x - 0.85, x + 0.85, 1.25, 2.45, FAC_Z, FAC_Z + 0.08);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ map: screenTex(k), toneMapped: false })); sc.position.set(x, 1.85, FAC_Z + 0.09); CITY.add(sc);
    glowSprite(CITY, x, 1.85, FAC_Z + 0.3, 2.6, '#3a7aff', 0.28);
  });
  // portal del café con toldo cálido y mesas en la acera
  box(CITY, stdM('#6a3a24'), UX + 5.6, UX + 7.6, 2.3, 2.38, FAC_Z, FAC_Z + 0.9).rotation.x = 0.12;
  const cafe = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.9), basic(col('#ffc890'))); cafe.position.set(UX + 6.6, 1.15, FAC_Z + 0.06); CITY.add(cafe);
  for (const tx of [UX + 5.9, UX + 7.2]) { cyl(CITY, metalM, tx, 0, 0.7, FAC_Z + 1.0, 0.02, 0.02, 8); cyl(CITY, stdM('#2a2622'), tx, 0.7, 0.72, FAC_Z + 1.0, 0.3, 0.3, 18); }
  fogPlane(CITY, UX, 1.0, -1.7, 30, 2.4, '#a08070', 0.14);
}
const cityLamps = plight(CITY, '#ffc890', 4, 14, UX + 1, 4, 1.5);
const cityBlue = plight(CITY, '#4a7aff', 3, 7, UX, 1.8, -1.2);

// ------------------------------------------------------------------ 3d. el escritorio nocturno bajo la lámpara ámbar: trabaja en silencio, sin quejarse
const DESK_G = new THREE.Group(); scene.add(DESK_G);
const STOOL_X = DX - 0.02, STOOL_Y = 0.52, DESK_X0 = DX + 0.5, DESK_X1 = DX + 1.75, DESK_TOP = 0.78;
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 16), stdM('#ffffff', { map: tiled(T_WOOD, 6, 4), color: col('#5a4a3e'), roughness: 0.65 })); floor.rotation.x = -Math.PI / 2; floor.position.set(DX, 0, -2); DESK_G.add(floor);
  // mesa: tablero, faldón trasero y patas en las cuatro esquinas (las de delante, fuera de sus rodillas)
  box(DESK_G, woodM, DESK_X0, DESK_X1, DESK_TOP - 0.05, DESK_TOP, -0.45, 0.42);
  box(DESK_G, darkWood, DESK_X0 + 0.05, DESK_X1 - 0.05, DESK_TOP - 0.2, DESK_TOP - 0.05, -0.43, -0.39);
  for (const [lx, lz] of [[DESK_X0 + 0.05, -0.4], [DESK_X1 - 0.05, -0.4], [DESK_X0 + 0.05, 0.37], [DESK_X1 - 0.05, 0.37]]) box(DESK_G, darkWood, lx - 0.03, lx + 0.03, 0, DESK_TOP - 0.05, lz - 0.03, lz + 0.03);
  // taburete
  cyl(DESK_G, darkWood, STOOL_X, STOOL_Y - 0.05, STOOL_Y, 0, 0.2, 0.2, 20);
  for (const a of [0.6, 2.7, 4.8]) rod(DESK_G, darkWood, V3(STOOL_X + 0.13 * Math.cos(a), STOOL_Y - 0.05, 0.13 * Math.sin(a)), V3(STOOL_X + 0.2 * Math.cos(a), 0, 0.2 * Math.sin(a)), 0.02, 6);
  // sobre la mesa: planos, cuaderno, libros apilados, taza, lápices, maqueta a medio hacer
  const paper = stdM('#e8dcc0', { roughness: 0.9 });
  box(DESK_G, paper, DESK_X0 + 0.12, DESK_X0 + 0.62, DESK_TOP, DESK_TOP + 0.004, -0.15, 0.22);
  box(DESK_G, stdM('#d8cba8'), DESK_X0 + 0.5, DESK_X0 + 0.9, DESK_TOP, DESK_TOP + 0.006, -0.32, 0.0).rotation.y = 0.2;
  const bc = ['#6a2a24', '#24405a', '#3a5a2a', '#5a4a24'];
  for (let k = 0; k < 4; k++) box(DESK_G, stdM(bc[k]), DESK_X1 - 0.45, DESK_X1 - 0.12, DESK_TOP + k * 0.06, DESK_TOP + (k + 1) * 0.06 - 0.005, -0.38, -0.12).rotation.y = (k - 1.5) * 0.08;
  cyl(DESK_G, stdM('#e8e4dc'), DESK_X1 - 0.3, DESK_TOP, DESK_TOP + 0.11, 0.2, 0.045, 0.045, 14);
  for (let k = 0; k < 3; k++) { const p = cyl(DESK_G, stdM(['#d8a030', '#3a6aa0', '#a03a2a'][k]), DESK_X0 + 0.8 + k * 0.05, DESK_TOP + 0.01, DESK_TOP + 0.016, 0.28, 0.006, 0.006, 6); p.rotation.x = Math.PI / 2; p.scale.y = 30; }
  const mq = stdM('#c8a46a', { roughness: 0.6 });
  for (let k = 0; k < 5; k++) box(DESK_G, mq, DESK_X0 + 0.95 + (k % 2) * 0.08, DESK_X0 + 1.07 + (k % 2) * 0.08, DESK_TOP + k * 0.05, DESK_TOP + (k + 1) * 0.05 - 0.004, -0.05, 0.07);
  // flexo y haz ámbar desde arriba
  const lampM = stdM('#1a1a1e', { metalness: 0.6, roughness: 0.4 });
  cyl(DESK_G, lampM, DESK_X1 - 0.15, DESK_TOP, DESK_TOP + 0.03, 0.3, 0.09, 0.09, 16);
  rod(DESK_G, lampM, V3(DESK_X1 - 0.15, DESK_TOP + 0.03, 0.3), V3(DESK_X1 - 0.3, DESK_TOP + 0.5, 0.25), 0.012);
  rod(DESK_G, lampM, V3(DESK_X1 - 0.3, DESK_TOP + 0.5, 0.25), V3(DESK_X0 + 0.75, DESK_TOP + 0.62, 0.12), 0.012);
  const sh = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 16, 1, true), stdM('#1a1a1e', { side: THREE.DoubleSide })); sh.position.set(DESK_X0 + 0.72, DESK_TOP + 0.56, 0.12); sh.rotation.z = -0.5; DESK_G.add(sh);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), basic(col('#ffe0a0'))); bulb.position.set(DESK_X0 + 0.7, DESK_TOP + 0.5, 0.12); DESK_G.add(bulb);
  // pared con corcho de bocetos, estantería y ventana de noche (detrás de la mesa)
  box(DESK_G, stdM('#ffffff', { map: tiled(T_WALL, 4, 2), color: col('#6a5a50') }), DX - 6, DX + 6, 0, 4.5, -2.4, -2.2);
  box(DESK_G, stdM('#8a6a44', { roughness: 0.9 }), DX + 0.3, DX + 2.0, 1.25, 2.25, -2.2, -2.16);
  const r = mulberry32(8);
  for (let k = 0; k < 9; k++) { const sk = box(DESK_G, stdM(r() < 0.5 ? '#ece0c4' : '#d4c6a0'), 0, 0.3, 0, 0.22, 0, 0.004); sk.position.set(DX + 0.5 + r() * 1.3, 1.4 + r() * 0.75, -2.15); sk.rotation.z = (r() - 0.5) * 0.2; }
  for (let s = 0; s < 3; s++) { box(DESK_G, darkWood, DX + 2.4, DX + 3.9, 0.6 + s * 0.6, 0.64 + s * 0.6, -2.2, -1.9); for (let k = 0; k < 9; k++) box(DESK_G, stdM(bc[k % 4]), DX + 2.45 + k * 0.15, DX + 2.57 + k * 0.15, 0.64 + s * 0.6, 0.64 + s * 0.6 + 0.24 + r() * 0.1, -2.18, -1.95); }
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), basic(col('#16203a'))); win.position.set(DX - 1.6, 2.0, -2.18); DESK_G.add(win);
  box(DESK_G, darkWood, DX - 2.25, DX - 0.95, 1.2, 1.25, -2.2, -2.05); box(DESK_G, darkWood, DX - 1.63, DX - 1.57, 1.25, 2.75, -2.19, -2.16); box(DESK_G, darkWood, DX - 2.2, DX - 1.0, 1.97, 2.03, -2.19, -2.16);
  // a su espalda, lejos: la puerta azul del teatro con las siluetas (él no mira atrás)
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), basic(col('#4a6ab8'), { transparent: true, opacity: 0.85 })); door.position.set(DX - 4.6, 1.2, -2.15); DESK_G.add(door);
  box(DESK_G, darkWood, DX - 5.35, DX - 3.85, 2.4, 2.5, -2.2, -2.1);
  fogPlane(DESK_G, DX, 1.2, -1.6, 12, 2.6, '#7a6a5a', 0.15);
}
const DESK_BEAM = new THREE.Mesh(new THREE.ConeGeometry(1.0, 4.2, 32, 1, true), new THREE.MeshBasicMaterial({ color: col('#ffb860'), transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
DESK_BEAM.position.set(DX + 0.55, 2.3, 0); DESK_BEAM.renderOrder = 4; DESK_G.add(DESK_BEAM);
const DESK_SPOT = new THREE.SpotLight(col('#ffbe70'), 26, 9, 0.38, 0.5, 1.3); DESK_SPOT.position.set(DX + 0.5, 4.4, 0.4); DESK_SPOT.target.position.set(DX + 0.6, 0.6, 0); DESK_G.add(DESK_SPOT); DESK_G.add(DESK_SPOT.target);
const deskLamp = plight(DESK_G, '#ffc070', 2.0, 3, DESK_X0 + 0.7, DESK_TOP + 0.45, 0.15);
const deskBlue = plight(DESK_G, '#5a7ad0', 2.0, 6, DX - 4.4, 1.4, -1.4);

// ------------------------------------------------------------------ 4. el estudio oscuro: la pantalla gigante marca $0 y él sigue poniendo bloques dorados
const BLK_G = new THREE.Group(); scene.add(BLK_G);
const BLK = { w: 0.3, h: 0.2, d: 0.26 };
const COL_X = PX + 0.74, COL_Z = 0.02;                                           // columna que va creciendo delante de él
const PILE = [[PX + 0.62, 0.5, -0.66], [PX + 0.95, 0.3, -0.66], [PX + 0.62, 0.3, -0.66], [PX + 0.95, 0.1, -0.66], [PX + 0.62, 0.1, -0.66]];   // orden de recogida (de arriba abajo)
const BLOCKS = [];
let BIG_SCREEN = null;
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), stdM('#1a1c22', { roughness: 0.22, metalness: 0.5 })); floor.rotation.x = -Math.PI / 2; floor.position.set(PX, 0, -0.8); BLK_G.add(floor);
  box(BLK_G, stdM('#ffffff', { map: tiled(T_WALL, 4, 2), color: col('#2a2e38') }), PX - 7, PX + 7, 0, 5, -3.6, -3.4);
  // la pantalla de teléfono gigante, de pie: $0, cero resultados, barra de progreso vacía
  const scr = (() => { const [c, g] = canvas(640, 1200); const gr = g.createLinearGradient(0, 0, 0, 1200); gr.addColorStop(0, '#0e1a34'); gr.addColorStop(1, '#060a16'); g.fillStyle = gr; g.fillRect(0, 0, 640, 1200);
    g.fillStyle = '#9ab0d8'; g.font = '700 34px "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.fillText('06:00', 320, 60); g.fillText('SALDO', 320, 300);
    g.fillStyle = '#eaf2ff'; g.font = '900 230px "DejaVu Sans", sans-serif'; g.fillText('$0', 320, 520);
    g.fillStyle = '#5a6a8a'; g.font = '700 40px "DejaVu Sans", sans-serif'; g.fillText('0 RESULTADOS', 320, 640); g.fillText('0 SEGUIDORES', 320, 700);
    g.fillStyle = '#1a2440'; rrect(g, 80, 820, 480, 40, 20); g.fill(); g.fillStyle = '#3a7aff'; rrect(g, 80, 820, 14, 40, 7); g.fill();
    g.fillStyle = '#7a8aa8'; g.font = '700 34px "DejaVu Sans", sans-serif'; g.fillText('PROGRESO 0%', 320, 930);
    return cvTex(c); })();
  box(BLK_G, stdM('#0a0b0e', { metalness: 0.6, roughness: 0.3 }), PX + 1.7, PX + 3.5, 0.3, 3.75, -2.35, -2.15);
  BIG_SCREEN = new THREE.Mesh(new THREE.PlaneGeometry(1.64, 3.3), new THREE.MeshBasicMaterial({ map: scr, toneMapped: false })); BIG_SCREEN.position.set(PX + 2.6, 2.02, -2.14); BLK_G.add(BIG_SCREEN);
  box(BLK_G, stdM('#14161c', { metalness: 0.5 }), PX + 2.2, PX + 3.0, 0, 0.3, -2.45, -2.05);
  glowSprite(BLK_G, PX + 2.6, 2.0, -1.9, 4.2, '#3a6aff', 0.22);
  // la pila de bloques dorados y la base de la columna
  const gm = stdM('#ffffff', { map: T_GOLD, metalness: 0.75, roughness: 0.3, emissive: col('#6a3a08'), emissiveIntensity: 0.35 });
  for (let k = 0; k < PILE.length; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(BLK.w, BLK.h, BLK.d), gm.clone()); b.position.set(...PILE[k]); BLK_G.add(b); BLOCKS.push(b); }
  box(BLK_G, stdM('#2a2622', { roughness: 0.8 }), COL_X - 0.2, COL_X + 0.2, 0, 0.02, COL_Z - 0.18, COL_Z + 0.18);
  // columnas de hormigón, pedestales con bloques viejos (grises), focos colgados y cables
  for (const x of [PX - 4.5, PX - 2.0, PX + 4.6]) { box(BLK_G, stdM('#3a3e48', { map: tiled(T_STONE, 1, 3), roughness: 0.9 }), x - 0.3, x + 0.3, 0, 5, -3.0, -2.4); }
  for (const [x, n] of [[PX - 3.2, 3], [PX + 4.0, 2]]) { box(BLK_G, stdM('#22252c'), x - 0.35, x + 0.35, 0, 0.6, -1.9, -1.4); for (let k = 0; k < n; k++) box(BLK_G, stdM('#5a5e68', { roughness: 0.8 }), x - 0.15, x + 0.15, 0.6 + k * 0.2, 0.8 + k * 0.2, -1.78, -1.52).rotation.y = (k - 1) * 0.15; }
  for (const x of [PX - 1.2, PX + 0.9]) { rod(BLK_G, metalM, V3(x, 5, -0.6), V3(x, 3.2, -0.6), 0.006); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.2, 18, 1, true), stdM('#1a1a1e', { side: THREE.DoubleSide })); sh.position.set(x, 3.12, -0.6); BLK_G.add(sh); glowSprite(BLK_G, x, 3.02, -0.6, 0.5, '#ffd8a0', 0.45); }
  for (let k = 0; k < 3; k++) { const cb = new THREE.Mesh(new THREE.TorusGeometry(0.6 + k * 0.2, 0.012, 6, 30, Math.PI), metalM); cb.position.set(PX + 2.6, 0.02, -1.7 + k * 0.1); cb.rotation.x = -Math.PI / 2; BLK_G.add(cb); }
  fogPlane(BLK_G, PX, 1.4, -2.0, 14, 2.6, '#5a6a90', 0.14);
}
const BLK_BEAM = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.0, 32, 1, true), new THREE.MeshBasicMaterial({ color: col('#ffb860'), transparent: true, opacity: 0.11, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
BLK_BEAM.position.set(PX + 0.5, 2.0, -0.2); BLK_BEAM.renderOrder = 4; BLK_G.add(BLK_BEAM);
const BLK_SPOT = new THREE.SpotLight(col('#ffc078'), 26, 8, 0.5, 0.5, 1.2); BLK_SPOT.position.set(PX + 0.5, 4.0, 0.3); BLK_SPOT.target.position.set(PX + 0.6, 0, -0.2); BLK_G.add(BLK_SPOT); BLK_G.add(BLK_SPOT.target);
const blkBlue = plight(BLK_G, '#4a7aff', 4, 7, PX + 2.6, 2.0, -1.3);
// dónde está cada bloque en el instante t (en la pila, en las manos o ya asentado en la columna)
const BLOCK_DEST = (k) => V3(COL_X, BLK.h / 2 + BLK.h * k + 0.02, COL_Z);
function blockAt(k, t) {
  const [t0, per, , set] = EV.block, a = t0 + per * k, u0 = a + 0.32, u1 = a + set;
  const P0 = V3(...PILE[k]), P1 = BLOCK_DEST(k);
  if (t <= u0) return { p: P0, held: t > a + 0.12 ? 1 : 0 };
  if (t >= u1) return { p: P1, held: t < u1 + 0.12 ? 1 : 0 };
  const u = smooth(prog(t, u0, u1)), p = P0.clone().lerp(P1, u); p.y += Math.sin(Math.PI * u) * 0.35;
  return { p, held: 1 };
}

// ------------------------------------------------------------------ 5. la sala de mármol: entra de perfil por la gran puerta luminosa; una caja cae delante y la recoge sereno
const HALL_G = new THREE.Group(); scene.add(HALL_G);
const DOOR_X = MX - 1.5, DOOR_W = 0.8, DOOR_H = 3.0;
const BOX_S = 0.36, BOX_X = DOOR_X + 3.78, CONSOLE_X = DOOR_X + 3.72, CONSOLE_Z = -0.82, CONSOLE_TOP = 0.82;
const STACK_X = BOX_X + 0.62, STACK_Z = -0.5;
let FALL_BOX = null, DOOR_LIGHT = null;
const marbleTex = (() => { const [c, g] = canvas(512, 512), r = mulberry32(81); g.fillStyle = '#e8e2d8'; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 26; k++) { let x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 14; s++) { x += (r() - 0.4) * 40; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.strokeStyle = `rgba(${r() < 0.3 ? '180,140,80' : '120,115,110'},${0.15 + r() * 0.25})`; g.lineWidth = 1 + r() * 2.5; g.stroke(); }
  g.strokeStyle = 'rgba(90,80,70,0.5)'; g.lineWidth = 3; g.strokeRect(0, 0, 512, 512); return cvTex(c, [1, 1]); })();
marbleTex.wrapS = marbleTex.wrapT = THREE.RepeatWrapping;
const marbleM = (rx, ry, c = '#ffffff') => { const t = marbleTex.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; return stdM(c, { map: t, roughness: 0.12, metalness: 0.25 }); };
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 9), marbleM(11, 4.5, '#d8d0c4')); floor.rotation.x = -Math.PI / 2; floor.position.set(MX + 4, 0, -1); HALL_G.add(floor);
  const run = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.0), stdM('#6a1e1a', { roughness: 0.95 })); run.rotation.x = -Math.PI / 2; run.position.set(DOOR_X + 4.3, 0.004, 0.0); HALL_G.add(run);
  for (const dz of [-0.5, 0.5]) { const ed = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.04), basic(col('#c8a050'))); ed.rotation.x = -Math.PI / 2; ed.position.set(DOOR_X + 4.3, 0.006, dz); HALL_G.add(ed); }
  // la pared de la puerta (con el hueco real) y la luz dorada que entra por ella
  const wallM = stdM('#ffffff', { map: tiled(T_WALL, 2, 2), color: col('#8a8278') });
  box(HALL_G, wallM, DOOR_X - 0.25, DOOR_X, 0, 5, -3.6, -DOOR_W); box(HALL_G, wallM, DOOR_X - 0.25, DOOR_X, 0, 5, DOOR_W, 2.0); box(HALL_G, wallM, DOOR_X - 0.25, DOOR_X, DOOR_H, 5, -DOOR_W, DOOR_W);
  const gm = stdM('#c8a050', { metalness: 0.8, roughness: 0.3 });
  box(HALL_G, gm, DOOR_X, DOOR_X + 0.08, 0, DOOR_H + 0.12, -DOOR_W - 0.12, -DOOR_W); box(HALL_G, gm, DOOR_X, DOOR_X + 0.08, 0, DOOR_H + 0.12, DOOR_W, DOOR_W + 0.12); box(HALL_G, gm, DOOR_X, DOOR_X + 0.08, DOOR_H, DOOR_H + 0.12, -DOOR_W - 0.12, DOOR_W + 0.12);
  const leaf = stdM('#3a2414', { roughness: 0.5 });
  for (const s of [-1, 1]) { const pv = new THREE.Group(); pv.position.set(DOOR_X + 0.06, 0, s * DOOR_W); pv.rotation.y = -s * 1.2; HALL_G.add(pv); const d = new THREE.Mesh(new THREE.BoxGeometry(0.06, DOOR_H, DOOR_W), leaf); d.position.set(0.03, DOOR_H / 2, -s * DOOR_W / 2); pv.add(d); const h = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), gm); h.position.set(0.08, 1.05, -s * (DOOR_W - 0.1)); pv.add(h); }
  DOOR_LIGHT = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.6), basic(col('#fff0d0'))); DOOR_LIGHT.rotation.y = Math.PI / 2; DOOR_LIGHT.position.set(DOOR_X - 1.6, 1.8, 0); HALL_G.add(DOOR_LIGHT);
  const outF = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 3), basic(col('#f0e0c0'))); outF.rotation.x = -Math.PI / 2; outF.position.set(DOOR_X - 1.0, 0.001, 0); HALL_G.add(outF);
  glowSprite(HALL_G, DOOR_X - 0.2, 1.5, 0, 4.5, '#ffd8a0', 0.55);
  // columnas de mármol con capitel dorado, arcos y lámparas de araña
  for (let k = 0; k < 6; k++) {
    const x = DOOR_X + 1.0 + k * 2.4;
    cyl(HALL_G, marbleM(1, 3, '#e8e2d8'), x, 0, 4.2, -2.9, 0.26, 0.26, 24); cyl(HALL_G, gm, x, 4.2, 4.4, -2.9, 0.26, 0.36, 24); cyl(HALL_G, gm, x, 0, 0.2, -2.9, 0.36, 0.32, 24);
  }
  box(HALL_G, marbleM(8, 1, '#c8c0b4'), DOOR_X, DOOR_X + 14, 0, 5.2, -3.6, -3.4);
  for (let k = 0; k < 5; k++) { const x = DOOR_X + 2.2 + k * 2.4; const pt = box(HALL_G, stdM('#1a1410'), x - 0.6, x + 0.6, 1.4, 2.9, -3.4, -3.37); const pic = box(HALL_G, stdM(['#8a5a3a', '#3a5a7a', '#6a6a3a', '#7a3a4a', '#4a6a5a'][k], { roughness: 0.6 }), x - 0.52, x + 0.52, 1.48, 2.82, -3.37, -3.36); box(HALL_G, gm, x - 0.64, x + 0.64, 1.36, 1.42, -3.4, -3.33); }
  for (const x of [DOOR_X + 2.3, DOOR_X + 6.8]) {
    rod(HALL_G, gm, V3(x, 5.2, -0.8), V3(x, 4.0, -0.8), 0.01);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const c = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), basic(col('#ffe8c0'))); c.position.set(x + Math.cos(a) * 0.45, 3.9, -0.8 + Math.sin(a) * 0.45); HALL_G.add(c); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.02, 6, 30), gm); ring.rotation.x = Math.PI / 2; ring.position.set(x, 3.86, -0.8); HALL_G.add(ring);
    glowSprite(HALL_G, x, 3.9, -0.8, 2.0, '#ffd8a0', 0.4);
  }
  // consola donde deja la caja, macetas y un banco
  box(HALL_G, darkWood, CONSOLE_X - 0.4, CONSOLE_X + 0.4, CONSOLE_TOP - 0.05, CONSOLE_TOP, CONSOLE_Z - 0.22, CONSOLE_Z + 0.22);
  for (const [lx, lz] of [[-0.35, -0.17], [0.35, -0.17], [-0.35, 0.17], [0.35, 0.17]]) box(HALL_G, darkWood, CONSOLE_X + lx - 0.025, CONSOLE_X + lx + 0.025, 0, CONSOLE_TOP - 0.05, CONSOLE_Z + lz - 0.025, CONSOLE_Z + lz + 0.025);
  for (const x of [DOOR_X + 1.6, DOOR_X + 8.6]) { cyl(HALL_G, stdM('#2a2a30', { metalness: 0.4 }), x, 0, 0.55, -2.2, 0.22, 0.28, 18); for (let k = 0; k < 9; k++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), stdM(k % 2 ? '#2e5a3a' : '#3e6a46', { roughness: 0.9 })); lf.scale.set(0.45, 1.6, 0.4); lf.position.set(x + Math.cos(k * 0.7) * 0.18, 0.85 + (k % 3) * 0.15, -2.2 + Math.sin(k * 0.7) * 0.15); lf.rotation.z = Math.cos(k * 0.7) * 0.6; HALL_G.add(lf); } }
  box(HALL_G, stdM('#5a1e1a', { roughness: 0.8 }), DOOR_X + 5.6, DOOR_X + 7.0, 0.42, 0.5, -2.3, -1.9); for (const lx of [5.65, 6.95]) box(HALL_G, gm, DOOR_X + lx - 0.03, DOOR_X + lx + 0.03, 0, 0.42, -2.25, -1.95);
  // la pila de cajas de mudanza sobre una carretilla (de ahí cae la de arriba)
  const card = stdM('#a07a4a', { roughness: 0.9 }), tape = stdM('#c8b890', { roughness: 0.6 });
  box(HALL_G, metalM, STACK_X - 0.3, STACK_X + 0.3, 0, 0.08, STACK_Z - 0.25, STACK_Z + 0.25);
  for (let k = 0; k < 3; k++) { const y0 = 0.08 + k * 0.42; const b = box(HALL_G, card, STACK_X - 0.24, STACK_X + 0.24, y0, y0 + 0.42, STACK_Z - 0.22, STACK_Z + 0.22); b.rotation.y = (k - 1) * 0.08; box(HALL_G, tape, STACK_X - 0.245, STACK_X + 0.245, y0 + 0.2, y0 + 0.24, STACK_Z - 0.225, STACK_Z + 0.225).rotation.y = (k - 1) * 0.08; }
  FALL_BOX = new THREE.Group(); HALL_G.add(FALL_BOX);
  const fb = new THREE.Mesh(new THREE.BoxGeometry(BOX_S, BOX_S, BOX_S), card); FALL_BOX.add(fb);
  const ft = new THREE.Mesh(new THREE.BoxGeometry(BOX_S + 0.004, 0.04, BOX_S + 0.004), tape); FALL_BOX.add(ft);
  fogPlane(HALL_G, MX + 4, 1.6, -2.6, 20, 3, '#c8b8a0', 0.1);
}
const hallKey = new THREE.DirectionalLight(col('#ffe0b0'), 1.6); hallKey.position.set(DOOR_X - 6, 3.5, 1.5); hallKey.target.position.set(DOOR_X + 3, 0, 0); HALL_G.add(hallKey); HALL_G.add(hallKey.target);
const hallFill = plight(HALL_G, '#ffd0a0', 3, 12, MX + 3, 3.6, 1.8);
const doorL = plight(HALL_G, '#ffe0b0', 8, 7, DOOR_X + 0.3, 1.6, 0.0, 1.4);
// la caja: arriba de la pila hasta que se vuelca, cae girando y queda delante de él; luego en sus manos y en la consola
function boxAt(t) {
  const top = V3(STACK_X, 0.08 + 3 * 0.42 + BOX_S / 2, STACK_Z), land = V3(BOX_X, BOX_S / 2, 0.0), con = V3(CONSOLE_X, CONSOLE_TOP + BOX_S / 2, CONSOLE_Z);
  const B = EV.box, f0 = B - 0.5;
  if (t < f0) return { p: top, rz: 0, ry: 0.1 };
  if (t < B) { const u = prog(t, f0, B); const p = top.clone().lerp(land, u); p.y = lerp(top.y, land.y, u * u); return { p, rz: 1.4 * u, ry: 0.1 + 0.5 * u }; }
  const bounce = 0.05 * Math.abs(Math.sin(Math.PI * prog(t, B, B + 0.25))) * (t < B + 0.25 ? 1 : 0);
  const L0 = B + 2.0, L1 = B + 2.65, P1 = B + 3.25;
  if (t < L0) { const s = smooth(prog(t, B, B + 0.2)); return { p: land.clone().add(V3(0, bounce, 0)), rz: lerp(1.4, Math.PI / 2, s), ry: 0.6 }; }
  if (t < L1) { const u = smooth(prog(t, L0, L1)); return { p: V3(land.x - 0.08 * u, lerp(land.y, 1.02, u), lerp(0, 0.0, u)), rz: Math.PI / 2, ry: lerp(0.6, 0.0, u) }; }
  if (t < P1) { const u = smooth(prog(t, L1, P1)); const p = V3(lerp(land.x - 0.08, con.x, u), lerp(1.02, con.y, u) + Math.sin(Math.PI * u) * 0.08, lerp(0, con.z, u)); return { p, rz: Math.PI / 2, ry: 0 }; }
  return { p: con, rz: Math.PI / 2, ry: 0 };
}

// ------------------------------------------------------------------ 6. la galería del alba: cada paso firme acerca el holograma hasta que se superpone a él
const GAL_G = new THREE.Group(); scene.add(GAL_G);
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 8), marbleM(13, 4, '#d0c8bc')); floor.rotation.x = -Math.PI / 2; floor.position.set(AX, 0, -0.8); GAL_G.add(floor);
  const gm = stdM('#c8a050', { metalness: 0.8, roughness: 0.3 });
  // pared de ventanales altos al amanecer, separados por pilastras
  for (let k = -6; k <= 6; k++) {
    const x = AX + k * 2.0;
    box(GAL_G, marbleM(1, 4, '#c8c0b4'), x - 0.35, x + 0.35, 0, 5.2, -3.4, -2.9);
    cyl(GAL_G, gm, x, 0, 0.18, -2.85, 0.3, 0.3, 4).rotation.y = Math.PI / 4;
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 3.6), basic(col('#ffcf98'))); w.position.set(x + 1.0, 2.3, -3.3); GAL_G.add(w);
    box(GAL_G, gm, x + 0.35, x + 1.65, 4.1, 4.16, -3.3, -3.2); box(GAL_G, gm, x + 0.98, x + 1.02, 0.5, 4.1, -3.28, -3.24); box(GAL_G, gm, x + 0.35, x + 1.65, 2.3, 2.34, -3.28, -3.24);
    box(GAL_G, marbleM(1, 1, '#b8b0a4'), x + 0.35, x + 1.65, 0, 0.5, -3.4, -3.2);
    // haces de luz que entran por cada ventanal y caen sobre el suelo
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 5.2), new THREE.MeshBasicMaterial({ color: col('#ffc88a'), transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    shaft.position.set(x + 1.3, 1.9, -1.9); shaft.rotation.set(-0.95, 0, -0.35); shaft.renderOrder = 4; GAL_G.add(shaft);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.9), basic(col('#ffd8a8'), { transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })); pool.rotation.x = -Math.PI / 2; pool.rotation.z = 0.3; pool.position.set(x + 1.8, 0.003, -0.6); GAL_G.add(pool);
  }
  box(GAL_G, stdM('#2a2420'), AX - 13, AX + 13, 5.2, 5.5, -3.6, 1.0);
  for (let k = -6; k <= 6; k += 3) { cyl(GAL_G, stdM('#2a2a30', { metalness: 0.4 }), AX + k * 2 + 1, 0, 0.5, -2.4, 0.2, 0.25, 18); const s = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), stdM('#3a6a44', { roughness: 0.9 })); s.position.set(AX + k * 2 + 1, 0.8, -2.4); GAL_G.add(s); }
  const run = new THREE.Mesh(new THREE.PlaneGeometry(26, 0.9), stdM('#6a1e1a', { roughness: 0.95 })); run.rotation.x = -Math.PI / 2; run.position.set(AX, 0.004, 0); GAL_G.add(run);
  fogPlane(GAL_G, AX, 1.8, -2.4, 26, 3.4, '#e8c8a0', 0.12);
}
const galSun = new THREE.DirectionalLight(col('#ffc890'), 2.0); galSun.position.set(AX + 4, 4.5, -6); galSun.target.position.set(AX, 0, 0); GAL_G.add(galSun); GAL_G.add(galSun.target);
const galFill = plight(GAL_G, '#c8a8a0', 2.4, 12, AX, 3, 2.5);

// ------------------------------------------------------------------ 7. el gran mirador al amanecer: camina de perfil hacia el sol ámbar, ya fundido con su mejor versión
const VIEW_G = new THREE.Group(); scene.add(VIEW_G);
const RAIL_Z = -1.5, TER_X1 = VX + 4.2;
{
  const stoneT = tiled(T_STONE, 9, 3);
  box(VIEW_G, stdM('#ffffff', { map: stoneT, color: col('#b8a898'), roughness: 0.4 }), VX - 10, TER_X1, -0.4, 0, RAIL_Z - 0.2, 2.5);
  box(VIEW_G, stdM('#8a7a6a', { roughness: 0.8 }), VX - 10, TER_X1, -6, -0.4, RAIL_Z - 0.2, RAIL_Z + 0.2);
  // balaustrada de piedra con pasamanos (fondo) y el remate del borde del mirador
  const rail = stdM('#d8c8b4', { roughness: 0.5 });
  box(VIEW_G, rail, VX - 10, TER_X1, 0, 0.12, RAIL_Z - 0.12, RAIL_Z + 0.12); box(VIEW_G, rail, VX - 10, TER_X1, 0.95, 1.05, RAIL_Z - 0.13, RAIL_Z + 0.13);
  for (let x = VX - 9.8; x < TER_X1; x += 0.28) { const b = cyl(VIEW_G, rail, x, 0.12, 0.95, RAIL_Z, 0.05, 0.05, 10); b.scale.x = 1; const k = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), rail); k.scale.y = 1.5; k.position.set(x, 0.5, RAIL_Z); VIEW_G.add(k); }
  for (let x = VX - 9; x < TER_X1; x += 3) { box(VIEW_G, rail, x - 0.15, x + 0.15, 0, 1.15, RAIL_Z - 0.16, RAIL_Z + 0.16); const lm = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), basic(col('#ffe0b0'))); lm.position.set(x, 1.3, RAIL_Z); VIEW_G.add(lm); glowSprite(VIEW_G, x, 1.3, RAIL_Z, 0.9, '#ffc890', 0.4); }
  box(VIEW_G, rail, TER_X1 - 0.2, TER_X1, 0, 1.05, RAIL_Z, 2.5);
  for (let z = RAIL_Z + 0.3; z < 2.5; z += 0.28) cyl(VIEW_G, rail, TER_X1 - 0.1, 0, 0.95, z, 0.05, 0.05, 10);
  // macetones con olivos y un banco
  for (const x of [VX - 7.5, VX - 2.2]) { cyl(VIEW_G, stdM('#a06a40'), x, 0, 0.5, RAIL_Z + 0.5, 0.25, 0.3, 16); rod(VIEW_G, darkWood, V3(x, 0.5, RAIL_Z + 0.5), V3(x + 0.1, 1.3, RAIL_Z + 0.5), 0.04); for (let k = 0; k < 7; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), stdM(k % 2 ? '#5a7a4a' : '#6a8a52', { roughness: 0.9 })); s.position.set(x + 0.1 + Math.cos(k) * 0.25, 1.45 + Math.sin(k * 1.7) * 0.15, RAIL_Z + 0.5 + Math.sin(k) * 0.2); VIEW_G.add(s); } }
  box(VIEW_G, darkWood, VX - 5.4, VX - 4.0, 0.42, 0.48, RAIL_Z + 0.4, RAIL_Z + 0.8); for (const lx of [-5.35, -4.05]) box(VIEW_G, metalM, VX + lx - 0.03, VX + lx + 0.03, 0, 0.42, RAIL_Z + 0.45, RAIL_Z + 0.75);
  // la ciudad lejana a sus pies, colinas y montañas recortadas contra el alba
  for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(220, 40), new THREE.MeshBasicMaterial({ map: MOUNT[k].material.map, transparent: true, toneMapped: false, fog: false, color: col(['#c88a6a', '#a8705a', '#7a5048'][k]) })); m.position.set(VX + 20, -6 + k * 2, -90 + k * 22); VIEW_G.add(m); }
  const city = new THREE.Mesh(new THREE.PlaneGeometry(90, 18), new THREE.MeshBasicMaterial({ map: T_CITY, transparent: true, toneMapped: false, color: col('#d8a888'), fog: false })); city.position.set(VX + 10, -9, -40); VIEW_G.add(city);
  fogPlane(VIEW_G, VX, -3, -14, 60, 10, '#ffc8a0', 0.35);
}
const viewSun = new THREE.DirectionalLight(col('#ffc078'), 2.6); viewSun.position.set(VX + 30, 6, -30); viewSun.target.position.set(VX, 0, 0); VIEW_G.add(viewSun); VIEW_G.add(viewSun.target);
const viewFill = plight(VIEW_G, '#e0a890', 2.4, 14, VX - 1, 3, 3);

// ------------------------------------------------------------------ partículas, lluvia y planos
const MIST_N = 90, mistPts = softPoints(MIST_N, SOFT, 3, THREE.NormalBlending), MIS = seeds(MIST_N, 71);
const GOLD_N = 460, goldPts = softPoints(GOLD_N, DOT, 13, THREE.AdditiveBlending), GOS = seeds(GOLD_N, 47);
const DUST_N = 240, dustPts = softPoints(DUST_N, SOFT, 13, THREE.NormalBlending), DUS = seeds(DUST_N, 43);
const STAR_N = 260, starPts = softPoints(STAR_N, DOT, -6, THREE.AdditiveBlending), STS = seeds(STAR_N, 91);
// lluvia: trazos finos que caen inclinados
const RAIN_N = 1400, RNS = seeds(RAIN_N, 13);
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAIN_N * 6), 3));
const RAINL = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: col('#a8c0f0'), transparent: true, opacity: 0.4, depthWrite: false, fog: false, toneMapped: false }));
RAINL.frustumCulled = false; RAINL.renderOrder = 12; scene.add(RAINL);
// planos: 0 protagonista, 1-2 personajes sueltos (EGO, ORGULLO, el mentor), 3 grupo cercano (público, los que se rinden), 4 grupo lejano (la multitud del promedio)
const PL = [actorPlane(9, 1536, 3.4), actorPlane(8, 1536, 3.4), actorPlane(8, 1536, 3.4), actorPlane(7, 2048, 9), actorPlane(6, 2048, 26)];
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

// IK de pierna: lleva el pie a target (la rodilla dobla hacia donde mira)
function solveLeg(J, side, target, amt, k, f) {
  if (!target || amt <= 0) return;
  const a = SEG.thigh * k, b = SEG.shin * k, hp = J.hip;
  const dx = target[0] - hp[0], dy = target[1] - hp[1], d = Math.hypot(dx, dy);
  const dd = clamp(d, Math.abs(a - b) + 1, a + b - 0.5);
  const ux = dx / (d || 1), uy = dy / (d || 1);
  const tx = hp[0] + ux * dd, ty = hp[1] + uy * dd;
  const ang0 = Math.acos(clamp((a * a + dd * dd - b * b) / (2 * a * dd), -1, 1));
  const cand = [ang0, -ang0].map((ang) => [hp[0] + a * (ux * Math.cos(ang) - uy * Math.sin(ang)), hp[1] + a * (ux * Math.sin(ang) + uy * Math.cos(ang))]);
  const kn = f * cand[0][0] >= f * cand[1][0] ? cand[0] : cand[1];        // rodilla hacia delante
  const K = J['kn_' + side], F = J['ft_' + side];
  J['kn_' + side] = [lerp(K[0], kn[0], amt), lerp(K[1], kn[1], amt)];
  J['ft_' + side] = [lerp(F[0], tx, amt), lerp(F[1], ty, amt)];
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
  if (opt.legIk) for (const q of opt.legIk) solveLeg(J, q.side, q.target, q.amt, k, f);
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
const SAFE = { left: 90, right: 150, top: 190, bottom: 300 };          // márgenes T2 (regla 1)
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
function project(v) { const p = v.clone().project(camera); return [VIEW.x0 + (p.x + 1) / 2 * VIEW.w, (1 - p.y) / 2 * H, p.z]; }
const S = (v) => project(v);
const MPU = 1.8 / RIG_H;

// ------------------------------------------------------------------ guion (tiempos de la voz en build/timeline.json)
let EV = null, SUBS = [];
const T = { END: 74.5, BED: 10.6, GYM: 21.3, PHONE: 23.5, STREET: 26.05, DESK: 28.75, BLOCKS: 33.5, DOOR: 41.0, GALLERY: 51.0, VIEW: 62.1 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['room', 0], ['bed', 'BED'], ['gym', 'GYM'], ['kit', 'PHONE'], ['street', 'STREET'], ['desk', 'DESK'], ['blocks', 'BLOCKS'], ['door', 'DOOR'], ['gallery', 'GALLERY'], ['view', 'VIEW']];
function setAt(t) { let s = 'room'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const CUTS = () => SETS.slice(1).map(([, k]) => T[k]);

// ------------------------------------------------------------------ poses (0 = abajo, 180 = arriba; + hacia donde mira)
const PS = {
  stand: { lean: 3, head: 2, ua_l: 10, fa_l: 14, ua_r: -6, fa_r: 16, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  tall: { lean: -2, head: -10, ua_l: 8, fa_l: 12, ua_r: -4, fa_r: 14, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  lookUp: { lean: -5, head: -32, ua_l: 6, fa_l: 10, ua_r: -4, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  flinch: { lean: 10, head: 18, ua_l: 26, fa_l: 60, ua_r: 20, fa_r: 70, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  chest: { lean: -2, head: -10, ua_l: 10, fa_l: 14, ua_r: 26, fa_r: 112, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  power: { lean: -6, head: -18, ua_l: -34, fa_l: 14, ua_r: 40, fa_r: 12, th_l: -8, sh_l: 0, th_r: 8, sh_r: 0 },
  walkT: { lean: 5, head: -4, ua_l: 0, fa_l: 18, ua_r: 0, fa_r: 18, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  walkD: { lean: 9, head: 4, ua_l: 0, fa_l: 18, ua_r: 0, fa_r: 18, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  climb: { lean: 16, head: -10, ua_l: 0, fa_l: 30, ua_r: 0, fa_r: 30, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  sitWrite: { lean: 20, head: 24, ua_l: 34, fa_l: 64, ua_r: 30, fa_r: 62, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  hammer: { lean: 12, head: 20, ua_l: 30, fa_l: 60, ua_r: 30, fa_r: 60, th_l: -8, sh_l: 0, th_r: 8, sh_r: 0 },
  ladder: { lean: 8, head: -22, ua_l: 120, fa_l: 20, ua_r: 120, fa_r: 20, th_l: 40, sh_l: -40, th_r: 40, sh_r: -40 },
  crouch: { lean: 34, head: 10, ua_l: 40, fa_l: 40, ua_r: 70, fa_r: 10, th_l: 70, sh_l: -120, th_r: 20, sh_r: -100 },
  fist: { lean: -4, head: -14, ua_l: 10, fa_l: 12, ua_r: 158, fa_r: 18, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  breathIn: { lean: -7, head: -16, ua_l: -16, fa_l: 8, ua_r: -18, fa_r: 10, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  // siluetas
  crossed: { lean: -6, head: -8, ua_l: 34, fa_l: 128, ua_r: 30, fa_r: 136, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  waitApplause: { lean: -8, head: -14, ua_l: -40, fa_l: 30, ua_r: 52, fa_r: 40, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  anxious: { lean: 14, head: 6, ua_l: 20, fa_l: 110, ua_r: 26, fa_r: 118, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  slump: { lean: 16, head: 34, ua_l: 4, fa_l: 8, ua_r: 2, fa_r: 10, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
  sitStill: { lean: -2, head: -4, ua_l: 22, fa_l: 72, ua_r: 26, fa_r: 70, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitClap: { lean: 0, head: -4, ua_l: 40, fa_l: 110, ua_r: 44, fa_r: 104, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  point: { lean: 0, head: -6, ua_l: 12, fa_l: 20, ua_r: 96, fa_r: 6, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  watch: { lean: 2, head: 14, ua_l: 34, fa_l: 120, ua_r: 30, fa_r: 100, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  shake: { lean: 4, head: 6, ua_l: 6, fa_l: 10, ua_r: 4, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  mentorKneel: { lean: 40, head: 30, ua_l: 30, fa_l: 30, ua_r: 60, fa_r: 20, th_l: 80, sh_l: -100, th_r: 30, sh_r: -110 },
  holdLamp: { lean: 2, head: 10, ua_l: 30, fa_l: 70, ua_r: 50, fa_r: 20, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  // E07
  sitSleep: { lean: 30, head: 46, ua_l: 14, fa_l: 40, ua_r: 10, fa_r: 44, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitAlert: { lean: -2, head: -6, ua_l: 20, fa_l: 60, ua_r: 24, fa_r: 64, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  pressDown: { lean: -2, head: -6, ua_l: 52, fa_l: 160, ua_r: 56, fa_r: 164, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  pressUp: { lean: -3, head: -10, ua_l: 166, fa_l: 174, ua_r: 170, fa_r: 176, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  carry: { lean: 2, head: 6, ua_l: 40, fa_l: 86, ua_r: 44, fa_r: 90, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  nod: { lean: 0, head: 18, ua_l: 34, fa_l: 128, ua_r: 30, fa_r: 136, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  phoneLook: { lean: 12, head: 34, ua_l: 30, fa_l: 120, ua_r: 26, fa_r: 112, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
};
function breathe(p, t, amt = 1, ph = 0) {
  const b = Math.sin(t * 2 * Math.PI / 3.6 + ph), q = { ...p };
  q.lean += 1.2 * b * amt; q.head += 1.6 * Math.sin(t * 1.3 + ph) * amt;
  q.ua_l += 2.2 * b * amt; q.ua_r -= 2.2 * b * amt; q.fa_l += 2.5 * Math.sin(t * 1.9 + ph) * amt; q.fa_r += 2.5 * Math.sin(t * 1.7 + ph + 1) * amt;
  return q;
}
function supportDepth(p) { const J = joints(p, 1); return Math.max(J.ft_l[1], J.ft_r[1], J.kn_l[1], J.kn_r[1]) * MPU; }

// ------------------------------------------------------------------ pisadas reales: cada pie se apoya en el suelo de su tramo (IK de piernas)
const LEG_MAX = 0.735;
function walkPlan(steps, x0, stride, gy, close = true) {
  const [t0, per, n] = steps, FE = [], sg = Math.sign(stride);
  for (let k = 0; k < n; k++) { const x = x0 + (k + 1) * stride; FE.push({ t: t0 + k * per, side: k % 2 ? 'l' : 'r', x, y: gy(x) }); }
  if (close && n) { const last = FE[FE.length - 1], x = last.x - 0.17 * sg; FE.push({ t: last.t + per * 0.8, side: last.side === 'r' ? 'l' : 'r', x, y: gy(x) }); }
  return { FE, t0, per, sg, F0: { r: { x: x0 + 0.07 * sg, y: gy(x0 + 0.07 * sg) }, l: { x: x0 - 0.1 * sg, y: gy(x0 - 0.1 * sg) } } };
}
function footAt(Wp, side, t) {
  let prev = { ...Wp.F0[side], t: -1e9 }, next = null;
  for (const e of Wp.FE) { if (e.side !== side) continue; if (e.t <= t) prev = e; else { next = e; break; } }
  if (!next) return { x: prev.x, y: prev.y, planted: true };
  let lift = -1e9; for (const e of Wp.FE) { if (e.t < next.t && e.side !== side) lift = e.t; }
  lift = Math.max(lift + 0.06, prev.t + 0.05, next.t - 0.42);
  if (t <= lift) return { x: prev.x, y: prev.y, planted: true };
  const u = smooth(prog(t, lift, next.t)), arc = Math.sin(Math.PI * u) * 0.1;
  return { x: lerp(prev.x, next.x, u), y: lerp(prev.y, next.y, easeOut(u)) + arc, planted: false };
}
function hipOf(Wp, t) {
  const r = footAt(Wp, 'r', t), l = footAt(Wp, 'l', t);
  const x = (r.x + l.x) / 2 + 0.04 * (Wp.sg || 1);
  const lim = (f) => f.y + Math.sqrt(Math.max(0.01, LEG_MAX * LEG_MAX - (x - f.x) ** 2));
  const y = Math.min(lim(r), lim(l), Math.max(r.y, l.y) + 0.76);
  return { x, y, r, l };
}
const walking = (Wp, t) => { const a = Wp.FE.length ? Wp.FE[0].t - 0.45 : 1e9, b = Wp.FE.length ? Wp.FE[Wp.FE.length - 1].t + 0.2 : -1; return smooth(prog(t, a, a + 0.35)) * (1 - smooth(prog(t, b - 0.3, b))); };
function armSwing(p, Wp, t, amt, base = 20) { const ph = Math.PI * (t - Wp.t0) / Wp.per, q = { ...p }; q.ua_l = lerp(p.ua_l, -base * Math.sin(ph), amt); q.ua_r = lerp(p.ua_r, base * Math.sin(ph), amt); q.fa_l = lerp(p.fa_l, 24, amt); q.fa_r = lerp(p.fa_r, 24, amt); return q; }

// ------------------------------------------------------------------ planes de marcha
let W_ST, W_DOOR, W_GAL, W_VIEW;
const flat = () => 0;
const HERO_ROOM = V3(BX + 0.8, 0, -0.35), HOLO_ROOM = V3(BX + 1.95, 0, -0.55);
const SEAT = V3(BX - 0.44, MAT_Y + 0.04, -0.5), STANDX = BX + 0.0;
function buildPlans() {
  const st = EV.steps;
  W_ST = walkPlan(st.street, UX - 2.0, 0.42, flat);
  W_DOOR = walkPlan(st.door, DOOR_X - 0.95, 0.42, flat);
  W_GAL = walkPlan(st.gallery, AX - 4.6, 0.41, flat);
  W_VIEW = walkPlan(st.view, VX - 5.4, 0.42, flat);
}
const shiftPlan = (Wp, dx) => ({ ...Wp, FE: Wp.FE.map((e) => ({ ...e, x: e.x + dx })), F0: { r: { ...Wp.F0.r, x: Wp.F0.r.x + dx }, l: { ...Wp.F0.l, x: Wp.F0.l.x + dx } } });
function walkActor(r, Wp, t, base, z = 0, dx = 0) {
  const Hh = hipOf(Wp, t); const x = Hh.x + dx, y = Hh.y;
  r.legW.push({ side: 'r', amt: 1, w: V3(Hh.r.x + dx, Hh.r.y, z) }, { side: 'l', amt: 1, w: V3(Hh.l.x + dx, Hh.l.y, z) });
  let p = breathe(base, t, 0.5); const wk = walking(Wp, t); p = mix(p, armSwing(base, Wp, t, 1, 20), wk);
  return { x, y, p, wk };
}
// gimnasio: press de mancuernas (el holograma va un instante por delante y él lo imita)
const pressPh = (t, lead = 0) => 0.5 - 0.5 * Math.cos(2 * Math.PI * (t + lead - T.GYM) / 1.0);
// bloques: el ciclo k (agacharse, levantar, asentar) y las manos sobre el bloque
function blockCycle(t) { const [t0, per, n, set] = EV.block; const k = Math.floor((t - t0) / per); return { k: clamp(k, -1, n), u: t - t0 - per * k, per, set, n }; }

// ------------------------------------------------------------------ protagonista
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0.6, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, db: 0, pen: 0 });
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = 0, Wp = null;
  const standY = supportDepth(PS.stand) + 0.022;
  if (set === 'room') {
    // de noche, de pie frente a su holograma dorado: primero dudoso, luego se yergue como él
    x = HERO_ROOM.x; z = HERO_ROOM.z; p = breathe(PS.slump, t, 0.8);
    p = mix(p, breathe(PS.stand, t, 0.7), smooth(prog(t, EV.primero - 0.3, EV.actuas + 0.6)));
    p = mix(p, breathe(PS.tall, t, 0.7), smooth(prog(t, EV.dia, EV.eres + 0.3)));
    p.head += -8 * win(t, 0.4, EV.primero, 0.6);
    r.mood = t < EV.primero ? 'unsure' : t < EV.eres ? 'focus' : 'calm'; r.cracks = 0.3 + 0.4 * smooth(prog(t, EV.eres, EV.eres + 0.6)); r.spark = 0.3 * smooth(prog(t, EV.eres, EV.eres + 0.6));
  } else if (set === 'bed') {
    // al alba, sentado al pie de la cama medio dormido; suena la alarma, la apaga de un toque y se levanta de inmediato
    const S0 = EV.tap - EV.ring, up0 = EV.tap + 0.22, up1 = EV.tap + 0.95, u = smooth(prog(t, up0, up1));
    z = SEAT.z; r.pull = lerp(0.5, 0.08, u);
    let ps = breathe(PS.sitSleep, t, 0.6); ps = mix(ps, breathe(PS.sitAlert, t, 0.5), smooth(prog(t, S0, S0 + 0.3)));
    p = mix(ps, breathe(PS.tall, t, 0.6), smooth(prog(u, 0.25, 1)));
    p = mix(p, PS.crouch, 0.35 * Math.sin(Math.PI * u));
    x = lerp(SEAT.x, STANDX, u); y = lerp(SEAT.y, standY, easeOut(u));
    const fx = SEAT.x + 0.44;
    r.legW.push({ side: 'r', amt: 1, w: V3(fx, 0, z) }, { side: 'l', amt: 1, w: V3(fx - 0.09, 0, z) });
    const tap = win(t, EV.tap - 0.35, EV.tap + 0.25, 0.18);
    if (tap > 0) r.ikW.push({ side: 'r', amt: tap, w: V3(CLOCK_X - 0.02, CLOCK_Y + 0.07 - 0.03 * pulse(t, EV.tap, 0.08), CLOCK_Z) });
    r.mood = t < S0 ? 'calm' : t < up1 ? 'focus' : 'proud';
    r.cracks = 0.4 + 0.5 * u; r.spark = 0.2 + 0.4 * u;
  } else if (set === 'gym') {
    x = YX; p = mix(PS.pressDown, PS.pressUp, pressPh(t)); p = breathe(p, t, 0.4); r.db = 1; r.mood = 'fierce'; r.cracks = 0.8; r.spark = 0.45;
  } else if (set === 'kit') {
    // pone el celular boca abajo de un gesto seco: se apaga
    x = KX + 0.12; p = breathe(PS.stand, t, 0.6);
    const reach = win(t, EV.phone - 0.55, EV.phone + 0.45, 0.2);
    const ph = phoneAt(t);
    if (reach > 0) r.ikW.push({ side: 'r', amt: reach, w: ph.hand });
    p = mix(p, breathe(PS.tall, t, 0.6), smooth(prog(t, EV.phone + 0.5, EV.phone + 1.1)));
    r.mood = t < EV.phone ? 'focus' : 'proud'; r.cracks = 0.8; r.spark = 0.45;
  } else if (set === 'street') {
    Wp = W_ST; const o = walkActor(r, Wp, t, PS.walkT); x = o.x; y = o.y; p = o.p; r.mood = 'smug'; r.cracks = 0.8; r.spark = 0.45;
  } else if (set === 'desk') {
    // sentado en su escritorio nocturno, escribe sin levantar la vista; las grietas empiezan a encenderse
    x = STOOL_X + 0.03; y = STOOL_Y + 0.06; r.pull = 0.55;
    p = breathe(PS.sitWrite, t, 0.5);
    const pen = V3(DESK_X0 + 0.34 + 0.06 * Math.sin(t * 5.3) + 0.03 * Math.sin(t * 13), DESK_TOP + 0.012 + 0.008 * Math.abs(Math.sin(t * 9)), 0.05);
    r.ikW.push({ side: 'r', amt: 1, w: pen }, { side: 'l', amt: 1, w: V3(DESK_X0 + 0.16, DESK_TOP + 0.01, -0.05) });
    r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.36, 0, 0) }, { side: 'l', amt: 1, w: V3(x + 0.28, 0, 0) });
    p.head += 3 * Math.sin(t * 2.1); r.cracks = 0.6 + 1.2 * smooth(prog(t, EV.silencio - 0.5, EV.quejarse + 0.8)); r.spark = 0.4 + 0.3 * smooth(prog(t, EV.silencio, EV.quejarse)); r.mood = 'focus'; r.pen = true;
  } else if (set === 'blocks') {
    // bloque tras bloque: se agacha a la pila, levanta el bloque dorado y lo asienta en la columna; la pantalla sigue en $0
    x = PX + 0.22; const c = blockCycle(t);
    let hands = null;
    if (c.k >= 0 && c.k < c.n) {
      const B = blockAt(c.k, t), a = EV.block[0] + c.per * c.k, grab = smooth(prog(t, a, a + 0.25)) * (1 - smooth(prog(t, a + c.set + 0.08, a + c.set + 0.3)));
      if (grab > 0.01) hands = { p: B.p, amt: grab };
    }
    const hy = hands ? hands.p.y : 1.0, want = clamp(hy + 0.3, 0.48, standY);
    const cr = hands ? hands.amt * clamp((standY - want) / (standY - 0.48), 0, 1) : 0;
    y = lerp(standY, want, hands ? hands.amt : 0);
    p = mix(breathe(PS.stand, t, 0.5), PS.crouch, cr); p = mix(p, PS.carry, hands ? hands.amt * (1 - cr) : 0);
    if (hands) { r.ikW.push({ side: 'r', amt: hands.amt, w: hands.p.clone().add(V3(0.16, 0.02, 0)) }, { side: 'l', amt: hands.amt, w: hands.p.clone().add(V3(-0.16, 0.02, 0)) }); }
    r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.16, 0, 0) }, { side: 'l', amt: 1, w: V3(x - 0.1, 0, 0) });
    p.head -= 14 * win(t, EV.resultado - 0.3, EV.cuenta2 + 0.6, 0.3) * (hands ? 0 : 1);
    r.mood = 'focus'; r.cracks = 1.0 + 0.6 * smooth(prog(t, T.BLOCKS, T.DOOR)); r.spark = 0.5;
  } else if (set === 'door') {
    // entra de perfil por la gran puerta, hombros erguidos; la caja cae delante: respira, la recoge sereno y la deja en la consola
    if (t < EV.box + 0.3) { Wp = W_DOOR; const o = walkActor(r, Wp, t, PS.tall); x = o.x; y = o.y; p = o.p; p.lean -= 2; }
    else {
      const Hh = hipOf(W_DOOR, t); x = Hh.x; z = 0;
      r.legW.push({ side: 'r', amt: 1, w: V3(Hh.r.x, 0, 0) }, { side: 'l', amt: 1, w: V3(Hh.l.x, 0, 0) });
      const B = boxAt(t), cr = win(t, EV.box + 1.4, EV.box + 2.45, 0.5), hold = win(t, EV.box + 1.65, EV.box + 3.35, 0.25);
      p = breathe(PS.breathIn, t, 0.8); p = mix(p, breathe(PS.tall, t, 0.6), smooth(prog(t, EV.box + 1.2, EV.box + 1.5)));
      p = mix(p, PS.crouch, cr); p = mix(p, PS.carry, hold * (1 - cr));
      p = mix(p, breathe(PS.tall, t, 0.6), smooth(prog(t, EV.box + 3.3, EV.box + 3.8)));
      y = lerp(standY, 0.66, cr);
      if (hold > 0.01) r.ikW.push({ side: 'r', amt: hold, w: B.p.clone().add(V3(0.2, 0, 0)) }, { side: 'l', amt: hold, w: B.p.clone().add(V3(-0.2, 0, 0)) });
    }
    r.mood = t < EV.box ? 'smug' : t < EV.box + 1.3 ? 'calm' : t < EV.box + 3.5 ? 'serene' : 'proud';
    p.head -= 4 * pulse(t, EV.box, 0.2); r.cracks = 1.0; r.spark = 0.55;
  } else if (set === 'gallery') {
    Wp = W_GAL; const o = walkActor(r, Wp, t, PS.tall); x = o.x; y = o.y; p = o.p;
    r.mood = 'proud'; r.cracks = 1.1 + 0.5 * prog(t, T.GALLERY, T.VIEW); r.spark = 0.55 + 0.3 * prog(t, T.GALLERY, T.VIEW);
  } else {
    // el mirador: el holograma se solidifica dentro de él en un destello dorado; sigue de perfil hacia el sol
    Wp = W_VIEW; const o = walkActor(r, Wp, t, PS.tall); x = o.x; y = o.y; p = o.p;
    const end = smooth(prog(t, Wp.FE[Wp.FE.length - 1].t, Wp.FE[Wp.FE.length - 1].t + 0.6));
    p = mix(p, breathe(PS.breathIn, t, 0.8), end * 0.8);
    r.gold = smooth(prog(t, EV.fusion, EV.fusion + 0.9)); r.cracks = 1.3 + 1.0 * r.gold; r.spark = 0.7 + 0.5 * r.gold + 0.8 * pulse(t, EV.fusion, 0.5);
    r.mood = t < EV.fusion ? 'proud' : 'serene';
  }
  r.pose = p; r.plan = Wp;
  if (y === null) y = supportDepth(p) + 0.022;
  r.hip = V3(x, y, z);
  return r;
}
// el celular: boca arriba hasta que la mano lo voltea de un gesto (eje x); termina boca abajo, apagado
function phoneAt(t) {
  const f0 = EV.phone - 0.32, f1 = EV.phone, u = smooth(prog(t, f0, f1));
  const lift = Math.sin(Math.PI * u) * 0.07, rot = Math.PI * u;
  const c = V3(PH_X, TBL_TOP + 0.006 + lift, PH_Z);
  return { c, rot, hand: V3(PH_X - 0.03, TBL_TOP + 0.03 + lift + 0.02 * (1 - u), PH_Z + 0.03), down: u > 0.5 };
}

// ------------------------------------------------------------------ el holograma TÚ MAÑANA: la misma figura, erguida y serena, en luz dorada punteada
function holoAt(t, set, A) {
  const r = ACT0(); r.shadow = 0; r.cracks = 1.6; r.spark = 0.8; r.mood = 'serene';
  let p, x, y = null, z = 0;
  if (set === 'room') { x = HOLO_ROOM.x; z = HOLO_ROOM.z; r.fs = -1; p = breathe(PS.tall, t, 0.6, 1); p = mix(p, breathe(PS.chest, t, 0.5, 1), win(t, EV.primero, EV.dia, 0.5)); r.alpha = 0.95 * smooth(prog(t, 0.4, 1.6)); r.mood = 'proud'; }
  else if (set === 'bed') {
    // sentado a su lado (detrás), despierto; se levanta un instante antes que él
    const up0 = EV.tap + 0.1, up1 = EV.tap + 0.8, u = smooth(prog(t, up0, up1));
    z = SEAT.z - 0.7; r.pull = lerp(0.5, 0.08, u);
    p = mix(breathe(PS.sitAlert, t, 0.5, 1), breathe(PS.tall, t, 0.6, 1), smooth(prog(u, 0.25, 1))); p = mix(p, PS.crouch, 0.3 * Math.sin(Math.PI * u));
    x = lerp(SEAT.x + 0.05, STANDX + 0.12, u); y = lerp(SEAT.y, supportDepth(PS.stand) + 0.022, easeOut(u));
    r.legW.push({ side: 'r', amt: 1, w: V3(SEAT.x + 0.5, 0, z) }, { side: 'l', amt: 1, w: V3(SEAT.x + 0.41, 0, z) });
    r.alpha = 0.9 * smooth(prog(t, EV.esa - 0.3, EV.version + 0.4));
  } else if (set === 'gym') { x = YX + 1.05; r.fs = -1; p = breathe(mix(PS.pressDown, PS.pressUp, pressPh(t, 0.14)), t, 0.4, 1); r.db = 1; r.alpha = 0.85; }
  else if (set === 'kit') { x = KX + 1.85; r.fs = -1; p = breathe(PS.crossed, t, 0.6, 1); p = mix(p, PS.nod, 0.8 * win(t, EV.phone + 0.15, EV.phone + 0.9, 0.2)); r.alpha = 0.85; r.mood = 'proud'; }
  else if (set === 'gallery' || set === 'view') {
    // camina delante, con sus mismos pasos: cada paso firme lo acerca hasta superponerse
    const Wp = set === 'gallery' ? W_GAL : W_VIEW;
    const off = set === 'gallery' ? lerp(1.9, 0.22, smooth(prog(t, T.GALLERY + 0.4, T.VIEW))) : lerp(0.22, 0.0, smooth(prog(t, T.VIEW, EV.fusion - 0.2)));
    const o = walkActor(r, Wp, t, PS.tall, -0.04, off); x = o.x; y = o.y; p = o.p; z = -0.04; p.lean -= 1;
    r.alpha = set === 'gallery' ? 0.55 + 0.35 * prog(t, T.GALLERY, T.VIEW) : 0.9 * (1 - smooth(prog(t, EV.fusion + 0.05, EV.fusion + 0.55)));
    r.solid = set === 'view' ? smooth(prog(t, EV.fusion - 0.7, EV.fusion)) : 0.15 * prog(t, T.GALLERY, T.VIEW);
  } else return null;
  r.pose = p;
  if (y === null) y = supportDepth(p) + 0.022;
  r.hip = V3(x, y, z);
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
  const ex = hx + f * hr * 0.42, ey = hy - hr * 0.12;
  if (o.laugh) { ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.08; ctx.beginPath(); ctx.arc(ex, ey + hr * 0.04, hr * 0.1, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  else { ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(ex, ey, hr * 0.085, hr * (o.closed ? 0.03 : o.wide ? 0.17 : 0.12), 0, 0, Math.PI * 2); ctx.fill(); }
  if (o.glint) { ctx.fillStyle = `rgba(255,220,150,${o.glint})`; ctx.beginPath(); ctx.arc(hx + f * hr * 0.45, hy - hr * 0.17, hr * 0.045, 0, 7); ctx.fill(); }
  if (o.brow) { ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.08; ctx.beginPath(); ctx.moveTo(hx + f * hr * 0.22, hy - hr * 0.44 - o.brow * hr * 0.04); ctx.lineTo(hx + f * hr * 0.62, hy - hr * 0.3 + o.brow * hr * 0.06); ctx.stroke(); }
  if (o.glasses) {
    // gafas redondas finas del estudiante impecable
    ctx.strokeStyle = o.glassCol || '#1a2a4a'; ctx.lineWidth = hr * 0.07;
    ctx.beginPath(); ctx.arc(ex, ey, hr * 0.21, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex - f * hr * 0.21, ey - hr * 0.02); ctx.lineTo(hx - f * hr * 0.25, hy - hr * 0.2); ctx.stroke();
    ctx.fillStyle = 'rgba(200,230,255,0.25)'; ctx.beginPath(); ctx.arc(ex, ey, hr * 0.18, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.09;
  const mx = hx + f * hr * 0.5, my = hy + hr * 0.36;
  if (o.teeth) {
    const w = hr * 0.26, h = hr * 0.14;
    ctx.fillStyle = '#f4ecdc'; ctx.fillRect(mx - w / 2, my - h / 2, w, h); ctx.lineWidth = hr * 0.06; ctx.strokeRect(mx - w / 2, my - h / 2, w, h);
    ctx.beginPath(); for (let i = 1; i < 4; i++) { ctx.moveTo(mx - w / 2 + w * i / 4, my - h / 2); ctx.lineTo(mx - w / 2 + w * i / 4, my + h / 2); } ctx.moveTo(mx - w / 2, my); ctx.lineTo(mx + w / 2, my); ctx.stroke();
  } else if (o.open) {
    // boca abierta (risa / entusiasmo)
    ctx.fillStyle = ink; ctx.beginPath(); ctx.moveTo(mx - f * hr * 0.2, my - hr * 0.06); ctx.quadraticCurveTo(mx, my + hr * 0.3 * o.open, mx + f * hr * 0.22, my - hr * 0.1); ctx.closePath(); ctx.fill();
  } else { const sm = o.smile ?? 0, w = hr * 0.22, bend = hr * 0.16 * sm; ctx.beginPath(); ctx.moveTo(mx - f * w, my - bend * 0.2); ctx.quadraticCurveTo(mx, my + bend, mx + f * w, my - bend * 0.9); ctx.stroke(); }
  ctx.restore();
};
const MOOD = {
  calm: { smile: 0.05 }, smug: { smile: 0.3, brow: -0.2 }, unsure: { smile: -0.3, brow: -0.6 }, hurt: { smile: -0.55, brow: 1 },
  excited: { open: 0.8, wide: true, glint: 0.4 }, fierce: { teeth: true, brow: 1.2 }, focus: { smile: 0.05, brow: 0.6 }, proud: { smile: 0.7, glint: 0.6 }, serene: { smile: 0.55, closed: true },
};
const toIk = (pl, list) => (list || []).filter((q) => q.amt > 0.001).map((q) => ({ side: q.side, amt: q.amt, target: toPl(pl, q.w) }));
// dibuja un personaje en su plano 2D (ancla en la cadera; manos y pies a sus puntos del mundo con IK)
function drawActor(pl, act, t, fr, style) {
  const c0 = act.hip.clone().add(V3(0, 0.2, 0)), dir = camera.position.clone().sub(c0).normalize();
  placePlane(pl, c0.add(dir.multiplyScalar(act.pull)));
  pl.m.visible = act.alpha > 0.005;
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  const hip = toPl(pl, act.hip), p2 = toPl(pl, act.hip.clone().add(V3(0, 1, 0)));
  const ppm = Math.abs(p2[1] - hip[1]), kk = ppm * MPU;
  const ik = [...(act.ik || []).filter((q) => q.amt > 0.001 && q.target), ...toIk(pl, act.ikW)];
  const J = drawStick(hip, kk, act.pose, {
    seed: (style.seed || 3) + fr * 7, facing: act.fs, ik, legIk: toIk(pl, act.legW), anchorHip: true, cracks: act.cracks || 0, dark: act.dark || 0, alpha: act.alpha,
    pre: (Jp) => { if (act.shadow) contactShadow(Jp, act.shadow * (act.alpha ?? 1)); },
    post: (Jp, k, ff) => {
      Jp.f = ff; style.face(Jp, k, ff);
      if (act.spark > 0.01) spark2D(Jp, ppm, act.spark);
      if (act.fire > 0.01) fire2D(Jp, ppm, act.fire, t);
      if (act.hammer) hammer2D(Jp, ppm);
      if (act.pen) pencil2D(Jp, ppm);
      if (act.db) dumbbell2D(Jp, ppm);
    },
    rim: style.rim, glow: style.glow, color: style.color, back: style.back, ink: style.ink,
  });
  if (style.holo) holoMask(pl, ppm, act.solid || 0, t);
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  J.world = (q) => plWorld(pl, q, act.hip.z);
  J.ppm = ppm;
  return J;
}
// varios personajes en un mismo plano (siluetas, público, multitud)
function drawGroup(pl, figs, center, fr) {
  const vis = figs.filter((f) => f.alpha > 0.01);
  if (!vis.length) { pl.m.visible = false; return []; }
  placePlane(pl, center); pl.m.visible = true;
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  const Js = [];
  for (const f of vis) {
    const hip = toPl(pl, f.hip), p2 = toPl(pl, f.hip.clone().add(V3(0, 1, 0))), kk = Math.abs(p2[1] - hip[1]) * MPU * (f.s || 1);
    Js.push(drawStick(hip, kk, f.pose, { seed: f.seed + fr * 3, facing: f.fs, anchorHip: true, alpha: f.alpha, color: f.st.color, back: f.st.back, ink: f.st.ink, glow: f.st.glow, rim: f.st.rim, cracks: f.cracks || 0,
      ik: toIk(pl, f.ikW), legIk: toIk(pl, f.legW),
      post: face({ ink: f.st.ink, ...(f.face || {}) }), pre: (Jp) => contactShadow(Jp, (f.shadow ?? 0.4) * f.alpha) }));
  }
  pl.tex.needsUpdate = true; ctx = out.getContext('2d');
  return Js;
}
const coldRim = (a = 1) => ({ col: 'rgba(185,220,255,0.95)', dx: -1.6, dy: -1.6, wid: 1.9, blur: 5, a });
const goldRim = (a) => ({ col: 'rgba(255,208,130,0.95)', dx: 1.6, dy: -1.4, wid: 2.1, blur: 7, a });
const ST_COLD = { color: '#8ea6d4', back: '#6a80ac', ink: '#0a1020', glow: 'rgba(150,190,255,0.4)', rim: coldRim(0.9) };
const ST_GRAY = { color: '#9a98a4', back: '#78768a', ink: '#14121c', glow: 'rgba(200,190,210,0.2)', rim: coldRim(0.4) };
const ST_MENTOR = { color: '#fff2d8', back: '#e2c89c', ink: '#2a1808', glow: 'rgba(255,200,120,0.7)', rim: goldRim(1), seed: 17 };
// chispa dorada en el pecho
function spark2D(J, ppm, a) {
  const x = lerp(J.neck[0], J.hip[0], 0.3) + J.f * ppm * 0.07, y = lerp(J.neck[1], J.hip[1], 0.3);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const R = ppm * (0.1 + 0.1 * Math.min(a, 1.6)), g = ctx.createRadialGradient(x, y, 0, x, y, R);
  g.addColorStop(0, `rgba(255,236,170,${Math.min(1, 0.95 * a)})`); g.addColorStop(0.25, `rgba(255,190,90,${Math.min(1, 0.6 * a)})`); g.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2);
  ctx.fillStyle = `rgba(255,250,225,${Math.min(1, a)})`; ctx.beginPath(); ctx.arc(x, y, ppm * 0.016, 0, 7); ctx.fill();
  ctx.restore();
}
// fuego ámbar en el pecho: lenguas que suben y titilan
function fire2D(J, ppm, a, t) {
  const x = lerp(J.neck[0], J.hip[0], 0.35) + J.f * ppm * 0.06, y = lerp(J.neck[1], J.hip[1], 0.35);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const R = ppm * 0.42 * a, g = ctx.createRadialGradient(x, y, 0, x, y, R);
  g.addColorStop(0, `rgba(255,200,110,${0.85 * a})`); g.addColorStop(0.4, `rgba(255,120,40,${0.4 * a})`); g.addColorStop(1, 'rgba(255,80,20,0)');
  ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2);
  for (let k = 0; k < 5; k++) {
    const ph = t * 7 + k * 1.7, h = ppm * (0.16 + 0.07 * Math.sin(ph)) * a, w = ppm * 0.045 * a, ox = (k - 2) * ppm * 0.03;
    ctx.fillStyle = k % 2 ? `rgba(255,210,120,${0.75 * a})` : `rgba(255,140,50,${0.7 * a})`;
    ctx.beginPath(); ctx.moveTo(x + ox - w, y); ctx.quadraticCurveTo(x + ox - w * 0.4 + Math.sin(ph) * w, y - h * 0.6, x + ox + Math.sin(ph * 1.3) * w, y - h); ctx.quadraticCurveTo(x + ox + w * 0.6, y - h * 0.4, x + ox + w, y); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function pencil2D(J, ppm) {
  const h = J.ha_r; ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#d8a030'; ctx.lineWidth = ppm * 0.014;
  ctx.beginPath(); ctx.moveTo(h[0] - J.f * ppm * 0.02, h[1] - ppm * 0.09); ctx.lineTo(h[0] + J.f * ppm * 0.02, h[1] + ppm * 0.02); ctx.stroke(); ctx.restore();
}
// mancuernas en las manos (perpendiculares al antebrazo)
function dumbbell2D(J, ppm) {
  for (const s of ['l', 'r']) {
    const h = J['ha_' + s], e = J['el_' + s], dx = h[0] - e[0], dy = h[1] - e[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, w = ppm * 0.13;
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#2a2c32'; ctx.lineWidth = ppm * 0.022; ctx.beginPath(); ctx.moveTo(h[0] - nx * w, h[1] - ny * w); ctx.lineTo(h[0] + nx * w, h[1] + ny * w); ctx.stroke();
    ctx.lineWidth = ppm * 0.07; ctx.strokeStyle = '#1a1c22'; for (const q of [-1, 1]) { ctx.beginPath(); ctx.moveTo(h[0] + q * nx * w * 0.75 - dx / L * ppm * 0.03, h[1] + q * ny * w * 0.75 - dy / L * ppm * 0.03); ctx.lineTo(h[0] + q * nx * w * 0.75 + dx / L * ppm * 0.03, h[1] + q * ny * w * 0.75 + dy / L * ppm * 0.03); ctx.stroke(); }
    ctx.restore();
  }
}
// el holograma: la figura dibujada se recorta con una trama de puntos (más sólida al fundirse) y brilla
const HOLO_TMP = canvas(1536, 1536);
function holoMask(pl, ppm, solid, t) {
  const [mc, mg] = HOLO_TMP, n = Math.max(6, Math.round(ppm * 0.022));
  const [dc, dg] = canvas(n, n); dg.fillStyle = '#fff'; dg.beginPath(); dg.arc(n / 2, n / 2, n * 0.36, 0, 7); dg.fill();
  mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, pl.CW, pl.CW);
  mg.fillStyle = mg.createPattern(dc, 'repeat'); mg.fillRect(0, 0, pl.CW, pl.CW);
  if (solid > 0.01) { mg.fillStyle = `rgba(255,255,255,${Math.min(1, solid)})`; mg.fillRect(0, 0, pl.CW, pl.CW); }
  // líneas de barrido que suben despacio
  mg.fillStyle = 'rgba(255,255,255,0.9)'; const off = (t * 60) % 40; for (let y = -off; y < pl.CW; y += 40) mg.fillRect(0, y, pl.CW, 3);
  const g = pl.g; g.save(); g.globalCompositeOperation = 'destination-in'; g.drawImage(mc, 0, 0); g.restore();
  g.save(); g.globalCompositeOperation = 'lighter'; g.filter = `blur(${Math.round(ppm * 0.02)}px)`; g.globalAlpha = 0.85; g.drawImage(pl.c, 0, 0); g.restore();
}
const ST_HOLO = { color: '#ffe2a0', back: '#f0b860', ink: '#8a5010', glow: 'rgba(255,200,110,0.9)', rim: goldRim(1), seed: 29 };
const ST_WARM = { color: '#f4dcc0', back: '#d0ae88', ink: '#2a1808', glow: 'rgba(255,190,120,0.5)', rim: goldRim(0.8), seed: 41 };
const holoStyle = (A) => ({ ...ST_HOLO, holo: 1, face: face({ ink: ST_HOLO.ink, ...(MOOD[A.mood] || {}) }) });

// ------------------------------------------------------------------ la calle: una persona cálida camina a su lado; las siluetas azules miran el celular
function streetActors(t, fr) {
  const r = ACT0(); r.mood = 'proud'; r.cracks = 0; r.shadow = 0.8; r.fs = 1;
  const o = walkActor(r, W_ST, t + 0.12, PS.walkT, -0.55, 0.45); r.pose = o.p; r.hip = V3(o.x, o.y, -0.55);
  r.legW.forEach((q) => { q.w.z = -0.55; });
  drawActor(PL[2], r, t, fr, { ...ST_WARM, face: face({ ink: ST_WARM.ink, smile: 0.5 }) });
  const figs = DISTR.map((x, i) => {
    const p = breathe(PS.phoneLook, t, 0.5, i);
    return { hip: V3(x + 0.2 + (i % 2) * 0.3, supportDepth(p) + 0.022, -1.45 + (i % 2) * 0.25), pose: p, fs: i % 2 ? 1 : -1, alpha: 0.95, st: ST_COLD, seed: 61 + i * 7, shadow: 0.4, face: { smile: -0.2 } };
  });
  drawGroup(PL[3], figs, V3(UX, 0.9, -1.4), fr);
}
// el celular de la cocina sigue a la mano y se apaga boca abajo
function updateKit(t) {
  const ph = phoneAt(t); PHONE.position.copy(ph.c); PHONE.rotation.x = ph.rot;
  const on = ph.down ? 0 : 1; PH_SCREEN.visible = !ph.down; PH_GLOW.material.opacity = 0.5 * on; phoneL.intensity = 1.2 * on;
}
function updateBed(t, set) {
  const night = set === 'room';
  const ring = t >= EV.tap - EV.ring && t < EV.tap ? (Math.floor((t - EV.tap + EV.ring) * 8) % 2 ? 1 : 0.35) : 1;
  CLOCK_FACE.material.color.setScalar(ring); CLOCK_GLOW.material.opacity = 0.35 * ring + (ring === 1 && t > EV.tap - EV.ring && t < EV.tap ? 0.4 : 0);
  winLight.color.set(night ? '#8aa8ff' : '#ffc890'); winLight.intensity = night ? 10 : 22; bedFill.color.set(night ? '#5a70b8' : '#c8a0a0'); bedFill.intensity = night ? 1.8 : 2.2;
  BED_LAMP.intensity = night ? 0.6 : 0.0; holoL.intensity = night ? 2.2 : 1.2; holoL.position.set(night ? HOLO_ROOM.x : SEAT.x + 0.3, 1.1, night ? HOLO_ROOM.z + 0.3 : -0.9);
}
function updateBlocks(t) { BLOCKS.forEach((b, k) => { const B = blockAt(k, t); b.position.copy(B.p); }); }
function updateDoor(t) { const B = boxAt(t); FALL_BOX.position.copy(B.p); FALL_BOX.rotation.set(0, B.ry, B.rz); }
const ST_HERO = { color: '#f1e6d1', back: '#c2b49c', ink: '#120904' }, ST_GF = { color: '#ffd98a', back: '#e2a44a', ink: '#3a1e06' };
const COLD_SETS = { room: 1, blocks: 1 };
function heroStyle(set, A, t) {
  const g = A.gold || 0, cold = !!COLD_SETS[set];
  return {
    color: lerpC(ST_HERO.color, ST_GF.color, g), back: lerpC(ST_HERO.back, ST_GF.back, g), ink: lerpC(ST_HERO.ink, ST_GF.ink, g), seed: 3,
    glow: g > 0.01 ? `rgba(255,190,90,${0.4 + 0.5 * g})` : cold ? 'rgba(150,190,255,0.34)' : 'rgba(255,190,100,0.45)',
    rim: cold ? coldRim(1) : goldRim(1),
    face: face({ ink: lerpC(ST_HERO.ink, ST_GF.ink, g), ...(MOOD[A.mood] || {}) }),
  };
}

// ------------------------------------------------------------------ cielo
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
const SKYS = {
  room: { st: [[0, '#02040c'], [0.4, '#0a1430'], [0.5, '#1a2a50'], [0.56, '#101a34'], [1, '#03050c']], sun: V3(0.18, 0.2, -1), sunC: '#dce8ff', sunS: 16, stars: 1 },
  bed: { st: [[0, '#1a2040'], [0.38, '#5a4a6a'], [0.47, '#f0a070'], [0.52, '#ffd8a0'], [0.58, '#a07060'], [1, '#2a1c1c']], sun: V3(0.25, 0.03, -1), sunC: '#ffe0b0', sunS: 30 },
  gym: { st: [[0, '#040304'], [1, '#060506']] },
  kit: { st: [[0, '#4a3a3a'], [0.45, '#e8b890'], [0.52, '#ffe8c8'], [1, '#6a5040']] },
  street: { st: [[0, '#2a1e3a'], [0.36, '#7a4a5a'], [0.46, '#e8906a'], [0.52, '#f8c08a'], [0.6, '#6a4048'], [1, '#1a1218']], sun: V3(0.7, 0.06, -1), sunC: '#ffd0a0', sunS: 40, clouds: 'warm' },
  desk: { st: [[0, '#030304'], [1, '#050404']] },
  blocks: { st: [[0, '#030408'], [1, '#05060a']] },
  door: { st: [[0, '#0a0806'], [1, '#100c08']] },
  gallery: { st: [[0, '#2a1e1e'], [0.45, '#e8a070'], [0.52, '#ffe0b0'], [1, '#3a2418']] },
  view: { st: [[0, '#3a2a48'], [0.3, '#8a5a6a'], [0.44, '#f2a066'], [0.5, '#ffe6b0'], [0.56, '#f0a060'], [1, '#4a3024']], sun: V3(0.62, 0.05, -1), sunC: '#ffe8c0', sunS: 220, mount: ['#8a5a5a', '#9a6a60', '#b47c62'], clouds: 'warm' },
};
{ const r = mulberry32(5); for (let i = 0; i < STAR_N; i++) { const a = r() * Math.PI * 2, e = 0.05 + r() * 1.2; starPts.set(i, Math.cos(a) * Math.cos(e) * 200, Math.sin(e) * 200, Math.sin(a) * Math.cos(e) * 200, [0.8 + 0.2 * r(), 0.85 + 0.15 * r(), 1], 0.4 + 0.6 * r(), 0.25 + r() * 0.5); } starPts.done(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512), S0 = SKYS[set];
  for (const [o, c] of S0.st) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  SKY.t.needsUpdate = true;
  SUN.visible = !!S0.sun;
  if (S0.sun) { SUN.position.copy(camera.position).add(S0.sun.clone().normalize().multiplyScalar(240)); SUN.scale.set(S0.sunS, S0.sunS, 1); SUN.material.color.set(S0.sunC); SUN.lookAt(camera.position); }
  MOUNT.forEach((m, i) => { m.visible = !!S0.mount; if (!m.visible) return; m.material.color.set(S0.mount[i]); m.position.x = camera.position.x + 20 - i * 10; m.position.y = -18 + m.geometry.parameters.height / 2 - i * 6 - (set === 'view' ? 20 : 16); });
  CLOUDS.forEach((m, i) => {
    const s = CLS[i]; m.visible = !!S0.clouds; if (!m.visible) return;
    m.position.set(camera.position.x + (s.a - 0.5) * 260 + t * 0.4 * (s.c - 0.5), (set === 'view' ? 8 : 18) + s.b * 40, -120 - s.c * 70); m.lookAt(camera.position); const sc = 40 + 30 * s.d; m.scale.set(sc, sc, 1);
    m.material.color.set(S0.clouds === 'warm' ? (s.a > 0.4 ? lerpC('#ffb27a', '#ffe0b0', s.e) : '#a8708a') : S0.clouds); m.material.opacity = 0.5;
  });
  starPts.visible = !!S0.stars; starPts.position.copy(camera.position); starPts.material.uniforms.scale.value = 2000 * (S0.stars || 0);
}
// ------------------------------------------------------------------ cámaras
function camKeys(t, set, A) {
  const L = (a, b, u) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], u); return o; };
  const seq = (k) => { let i = 0; while (i < k.length - 2 && t >= k[i + 1][0]) i++; return L(k[i][1], k[i + 1][1], smooth(prog(t, k[i][0], k[i + 1][0]))); };
  const hx = A.hip.x, hy = A.hip.y;
  if (set === 'room') return seq([[0, { tx: BX + 1.4, ty: 0.95, tz: -0.5, d: 5.8, yaw: 0.04, el: 0.05 }], [EV.eres, { tx: BX + 1.38, ty: 0.92, tz: -0.45, d: 4.5, yaw: -0.04, el: 0.05 }], [T.BED, { tx: BX + 1.38, ty: 0.92, tz: -0.45, d: 4.3, yaw: -0.05, el: 0.05 }]]);
  if (set === 'bed') return seq([[T.BED, { tx: BX - 0.15, ty: 0.82, tz: -0.9, d: 4.6, yaw: 0.2, el: 0.06 }], [EV.hora - 0.5, { tx: BX - 0.05, ty: 0.8, tz: -1.0, d: 4.3, yaw: 0.1, el: 0.05 }],
    [EV.tap + 0.15, { tx: BX + 0.0, ty: 0.8, tz: -1.05, d: 4.1, yaw: 0.06, el: 0.05 }], [EV.tap + 1.1, { tx: BX + 0.05, ty: 0.86, tz: -0.9, d: 4.5, yaw: 0.16, el: 0.05 }], [T.GYM, { tx: BX + 0.1, ty: 0.86, tz: -0.9, d: 4.3, yaw: 0.2, el: 0.05 }]]);
  if (set === 'gym') return seq([[T.GYM, { tx: YX + 0.55, ty: 0.92, tz: -0.1, d: 4.6, yaw: 0.14, el: 0.05 }], [T.PHONE, { tx: YX + 0.5, ty: 0.92, tz: -0.1, d: 4.2, yaw: 0.2, el: 0.05 }]]);
  if (set === 'kit') return seq([[T.PHONE, { tx: KX + 0.98, ty: 0.86, tz: 0, d: 4.6, yaw: 0.12, el: 0.08 }], [EV.phone, { tx: KX + 0.95, ty: 0.84, tz: 0, d: 4.3, yaw: 0.16, el: 0.09 }], [T.STREET, { tx: KX + 0.95, ty: 0.84, tz: 0, d: 4.4, yaw: 0.2, el: 0.08 }]]);
  if (set === 'street') return { tx: hx + 0.45, ty: 0.92, tz: -0.3, d: 5.2, yaw: 0.2, el: 0.05 };
  if (set === 'desk') return seq([[T.DESK, { tx: DX + 0.3, ty: 0.64, tz: 0, d: 3.6, yaw: 0.14, el: 0.05 }], [T.BLOCKS, { tx: DX + 0.25, ty: 0.58, tz: 0, d: 3.1, yaw: 0.2, el: 0.06 }]]);
  if (set === 'blocks') return seq([[T.BLOCKS, { tx: PX + 0.95, ty: 1.12, tz: -0.5, d: 6.2, yaw: 0.1, el: 0.05 }], [EV.resultado, { tx: PX + 1.0, ty: 1.12, tz: -0.6, d: 5.9, yaw: 0.16, el: 0.05 }], [T.DOOR, { tx: PX + 1.0, ty: 1.12, tz: -0.6, d: 5.8, yaw: 0.18, el: 0.05 }]]);
  if (set === 'door') {
    const a = { tx: hx + 0.5, ty: 1.05, tz: 0, d: 6.2, yaw: 0.62, el: 0.06 };
    const b = { tx: BOX_X - 0.25, ty: 0.82, tz: -0.2, d: 4.2, yaw: 0.4, el: 0.06 };
    return L(a, b, smooth(prog(t, EV.box - 1.0, EV.box + 0.6)));
  }
  if (set === 'gallery') return { tx: hx + 0.6, ty: 0.95, tz: -0.2, d: lerp(5.6, 4.4, prog(t, T.GALLERY, T.VIEW)), yaw: 0.12 + 0.05 * prog(t, T.GALLERY, T.VIEW), el: 0.05 };
  // el mirador: de cerca al fundirse; luego dolly-out continuo hasta el final, con el sol en la dirección de la marcha
  const u = easeInOut(prog(t, EV.fusion + 0.6, T.END));
  return { tx: hx + lerp(0.5, 1.6, u), ty: lerp(0.95, 1.7, u), tz: lerp(-0.1, -1.0, u), d: lerp(4.6, 9.5, u), yaw: lerp(0.14, 0.24, u), el: lerp(0.05, 0.06, u) };
}
function applyCam(t, set, A) {
  camera = CAMS.F; VIEW.x0 = 0; VIEW.w = W;
  const c = camKeys(t, set, A);
  const tgt = V3(c.tx + 0.012 * Math.sin(t * 0.7), c.ty + 0.01 * Math.sin(t * 0.9), c.tz);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  let sh = 0.02 * pulse(t, EV.box, 0.15) * (set === 'door' ? 1 : 0) + 0.012 * pulse(t, EV.fusion, 0.3) * (set === 'view' ? 1 : 0);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  camera.near = 0.05; camera.far = 600; camera.updateProjectionMatrix(); camera.lookAt(tgt); camera.updateMatrixWorld();
  const sc = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  for (const p of [mistPts, goldPts, dustPts]) p.material.uniforms.scale.value = sc;
  skyMesh.position.copy(camera.position);
}

// ------------------------------------------------------------------ luces y ambiente
const GROUPS = { room: [BED_G], bed: [BED_G], gym: [GYM_G], kit: [KIT_G], street: [CITY], desk: [DESK_G], blocks: [BLK_G], door: [HALL_G], gallery: [GAL_G], view: [VIEW_G] };
const ALLG = [BED_G, GYM_G, KIT_G, CITY, DESK_G, BLK_G, HALL_G, GAL_G, VIEW_G];
function setLights(t, set, A) {
  for (const g of ALLG) g.visible = false;
  for (const g of GROUPS[set]) g.visible = true;
  heroL.intensity = 0; heroL.color.set('#ffb060'); keyL.color.set('#b4c4e4'); moonL.color.set('#a8c4ff'); hemi.color.set('#6a80b8'); hemi.groundColor.set('#0a0c14');
  const chest = A.hip.clone().add(V3(0, 0.5, 0)); heroL.position.copy(chest).add(V3(0.3, 0.2, 0.5));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  if (set === 'room') { hemi.intensity = 0.7; moonL.intensity = 0.9; moonL.position.set(BX + 3, 5, -8); keyL.intensity = 0.4; keyL.position.set(BX + 3, 5, 9); heroL.intensity = 0.6; F('#0a1020', 0.03); renderer.toneMappingExposure = 1.25; }
  else if (set === 'bed') { const d = smooth(prog(t, EV.tap, EV.tap + 1.5)); hemi.intensity = 0.8 + 0.3 * d; hemi.color.set('#9a8aa8'); moonL.intensity = 0.2; keyL.intensity = 0.5; keyL.color.set('#ffd8b8'); keyL.position.set(BX + 3, 5, 9); heroL.intensity = 0.5 + 0.8 * d; F('#2a2028', 0.025); renderer.toneMappingExposure = 1.2; }
  else if (set === 'gym') { hemi.intensity = 0.45; hemi.color.set('#7a6a60'); moonL.intensity = 0.1; keyL.intensity = 0.35; keyL.color.set('#ffd0a0'); keyL.position.set(YX + 3, 5, 8); heroL.intensity = 1.2; F('#120e0c', 0.03); renderer.toneMappingExposure = 1.15; }
  else if (set === 'kit') { hemi.intensity = 1.1; hemi.color.set('#e8d0b8'); hemi.groundColor.set('#3a2a20'); moonL.intensity = 0; keyL.intensity = 0.8; keyL.color.set('#ffe8d0'); keyL.position.set(KX + 3, 5, 8); heroL.intensity = 0.4; F('#6a5444', 0.02); renderer.toneMappingExposure = 1.05; }
  else if (set === 'street') { hemi.intensity = 0.9; hemi.color.set('#c8a0a0'); hemi.groundColor.set('#2a1a1a'); moonL.intensity = 0.4; moonL.color.set('#ffc8a0'); moonL.position.set(UX + 30, 6, -20); keyL.intensity = 0.6; keyL.color.set('#ffd8c0'); keyL.position.set(UX + 3, 6, 9); heroL.intensity = 0.7; F('#5a3a40', 0.025); renderer.toneMappingExposure = 1.12; }
  else if (set === 'desk') { hemi.intensity = 0.4; hemi.color.set('#6a5a50'); hemi.groundColor.set('#100a06'); moonL.intensity = 0.15; keyL.intensity = 0.35; keyL.color.set('#ffd0a0'); keyL.position.set(DX + 3, 5, 8); heroL.intensity = 1.0 + 1.2 * smooth(prog(t, EV.silencio, EV.quejarse)); heroL.position.copy(chest).add(V3(0.4, 0.3, 0.4)); F('#100c0a', 0.03); renderer.toneMappingExposure = 1.15; }
  else if (set === 'blocks') { hemi.intensity = 0.55; hemi.color.set('#5a6a98'); moonL.intensity = 0.2; keyL.intensity = 0.45; keyL.position.set(PX + 3, 5, 8); heroL.intensity = 1.2; F('#0a0c16', 0.03); renderer.toneMappingExposure = 1.2; }
  else if (set === 'door') { hemi.intensity = 0.9; hemi.color.set('#e0c8b0'); hemi.groundColor.set('#2a2018'); moonL.intensity = 0; keyL.intensity = 0.6; keyL.color.set('#ffe0c0'); keyL.position.set(MX + 4, 5, 8); heroL.intensity = 0.6; F('#3a2c22', 0.02); renderer.toneMappingExposure = 1.08; }
  else if (set === 'gallery') { hemi.intensity = 0.9; hemi.color.set('#e8c0a0'); hemi.groundColor.set('#3a2418'); moonL.intensity = 0; keyL.intensity = 0.6; keyL.color.set('#ffe0c0'); keyL.position.set(AX + 3, 5, 8); heroL.intensity = 0.8; F('#5a3a2a', 0.02); renderer.toneMappingExposure = 1.08; }
  else { hemi.intensity = 1.0; hemi.color.set('#e8c0a0'); hemi.groundColor.set('#3a2418'); moonL.intensity = 0.15; keyL.intensity = 0.7; keyL.color.set('#ffe6c8'); keyL.position.set(VX + 8, 6, 10); heroL.intensity = 1.0 + 2.0 * (A.gold || 0) + 4 * pulse(t, EV.fusion, 0.4); heroL.position.copy(chest).add(V3(-0.3, 0.4, 0.7)); F('#d8a080', 0.008); renderer.toneMappingExposure = 1.05; }
}

// ------------------------------------------------------------------ partículas
function particles(t, set, A, J, H0) {
  RAINL.visible = false;
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i];
    if (set === 'view') mistPts.set(i, VX - 20 + s.a * 50 + 0.2 * t * (s.d - 0.3), -3.0 + s.b * 2.0, -10 - s.c * 25, [1, 0.82, 0.66], 0.25 * (0.5 + 0.5 * s.e), 4 + 5 * s.e);
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  const cx = camera.position.x;
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    const warm = { gym: 1, desk: 1, door: 1, gallery: 1, kit: 1, bed: 1 }[set];
    if (set !== 'view' && set !== 'street') o = [cx - 2.5 + s.a * 5, 0.2 + s.b * 3.2, -2 + s.c * 2.6, warm ? [1, 0.85, 0.62] : [0.7, 0.8, 1.0], 0.35];
    if (!o) { dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); continue; }
    dustPts.set(i, o[0] + 0.05 * Math.sin(t * 0.5 + s.d * 6), o[1] + 0.06 * Math.sin(t * 0.6 + s.c * 6), o[2], o[3], o[4] * (0.4 + 0.6 * s.e), 0.008 + 0.012 * s.e);
  }
  dustPts.done();
  // oro: motas que suben del holograma, el estallido de la fusión y el polvo dorado del amanecer
  const hx = A.hip.x, hy = A.hip.y;
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (H0 && H0.alpha > 0.05 && i < 140) { const ph = (t * 0.45 + s.a) % 1; o = [H0.hip.x - 0.3 + s.b * 0.6, H0.hip.y - 0.8 + ph * 2.0, H0.hip.z + (s.c - 0.5) * 0.4, [1, 0.84, 0.5], 0.7 * Math.sin(Math.PI * ph) * H0.alpha, 0.008 + 0.01 * s.e]; }
    else if (set === 'view') {
      const ag = t - EV.fusion - s.e * 0.1;
      if (ag > 0 && ag < 2.0 && i >= 140 && i < 400) { const a2 = s.a * Math.PI * 2, sp = 0.4 + 1.8 * s.b; o = [hx + Math.cos(a2) * sp * ag, hy + 0.4 + Math.sin(a2) * sp * ag * 0.8 + 0.3 * ag, (s.c - 0.5) * 0.6, [1, 0.82, 0.45], 1.0 * (1 - ag / 2.0), 0.012 + 0.02 * s.d]; }
      else if (i >= 400) { const ph = (t * (0.08 + 0.06 * s.e) + s.a) % 1; o = [cx - 5 + s.b * 10, -0.4 + ph * 4, -4 + s.c * 5, [1, 0.84, 0.5], 0.6 * Math.sin(Math.PI * ph), 0.012 + 0.02 * s.e]; }
    } else if (set === 'blocks' && i >= 140 && i < 260) {
      const [t0, per] = EV.block, k = Math.floor((t - t0 - EV.block[3]) / per), ag = t - (t0 + per * k + EV.block[3]);
      if (k >= 0 && k < EV.block[2] && ag < 0.8) { const P = BLOCK_DEST(k), a2 = s.a * Math.PI, sp = 0.4 + 0.8 * s.b; o = [P.x + Math.cos(a2) * sp * ag, P.y + 0.1 + Math.sin(a2) * sp * ag - 2 * ag * ag, P.z + (s.c - 0.5) * 0.3, [1, 0.8, 0.4], 0.9 * (1 - ag / 0.8), 0.008 + 0.01 * s.d]; }
    }
    if (!o) goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else goldPts.set(i, ...o);
  }
  goldPts.done();
}
// ------------------------------------------------------------------ 2D: halos, subtítulos, rótulos del split, sellos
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
function sunRays(x, y, a, t, base = Math.PI * 0.45) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const r = mulberry32(77);
  for (let i = 0; i < 16; i++) {
    const th = base + i * 0.13 + (r() - 0.5) * 0.05, wd = 0.02 + r() * 0.03, op = (0.04 + r() * 0.05) * (0.8 + 0.2 * Math.sin(t * 0.8 + i)), Lr = 2000;
    const g = ctx.createRadialGradient(x, y, 0, x, y, Lr);
    g.addColorStop(0, `rgba(255,200,120,${op * a})`); g.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(th - wd) * Lr, y + Math.sin(th - wd) * Lr); ctx.lineTo(x + Math.cos(th + wd) * Lr, y + Math.sin(th + wd) * Lr); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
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
  for (const raw of b.text.split(' ')) { const st = raw.startsWith('*') || raw.startsWith('¿*'), en = raw.replace(/[.,?!¿¡]*$/, '').endsWith('*'); if (st) key = true; words.push({ w: raw.replace(/\*/g, ''), key }); if (en) key = false; }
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
// rótulo editorial (zona segura superior)
function titleCard(txt, y, size, a, t0, t) {
  if (a <= 0.01) return;
  ctx.save(); ctx.font = `900 ${size}px ${FONT}`; ctx.letterSpacing = '8px'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const mw = ctx.measureText(txt).width, maxW = W - SAFE.left - SAFE.right - 20, s = Math.min(1, maxW / mw) * (0.94 + 0.06 * easeOut(prog(t, t0, t0 + 0.5)));
  ctx.translate(TEXT_X, y); ctx.scale(s, s); ctx.globalAlpha = a;
  ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(20,10,4,0.85)'; ctx.strokeText(txt, 0, 0);
  ctx.shadowColor = 'rgba(255,180,80,0.9)'; ctx.shadowBlur = 30; ctx.fillStyle = '#ffd27a'; ctx.fillText(txt, 0, 0); ctx.shadowBlur = 0;
  const lw = Math.min(mw, maxW / s) * 0.5 * easeOut(prog(t, t0 + 0.1, t0 + 0.8));
  ctx.strokeStyle = 'rgba(255,214,140,0.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-lw, -size * 1.0); ctx.lineTo(lw, -size * 1.0); ctx.moveTo(-lw, size * 0.42); ctx.lineTo(lw, size * 0.42); ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { room: '#b8c8ee', bed: '#f0dcd0', gym: '#fff0e0', kit: '#fff4ea', street: '#ffe8e0', desk: '#fff0e0', blocks: '#c8d0ee', door: '#fff0e2', gallery: '#ffeadc', view: '#ffe6c4' };
// etiqueta flotante (TÚ HOY / TÚ MAÑANA) sobre la cabeza
function tag(txt, x, y, a, gold) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a; ctx.font = `900 40px ${FONT}`; ctx.letterSpacing = '4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width + 44, xx = clamp(x, SAFE.left + w / 2, W - SAFE.right - w / 2), yy = Math.max(y, SAFE.top + 40);
  ctx.fillStyle = gold ? 'rgba(40,24,6,0.7)' : 'rgba(6,10,24,0.7)'; rrect(ctx, xx - w / 2, yy - 32, w, 64, 32); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = gold ? 'rgba(255,200,110,0.95)' : 'rgba(170,200,255,0.9)'; ctx.stroke();
  ctx.shadowColor = gold ? 'rgba(255,180,80,0.9)' : 'rgba(120,170,255,0.8)'; ctx.shadowBlur = 16; ctx.fillStyle = gold ? '#ffd27a' : '#dce8ff'; ctx.fillText(txt, xx, yy + 2);
  ctx.restore();
}
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const set = setAt(t);
  const A = heroAt(tq, set);
  applyCam(t, set, A);
  setLights(t, set, A);
  drawSky(t, set);
  PL.forEach((p) => { p.m.visible = false; });
  if (set === 'room' || set === 'bed') updateBed(t, set);
  if (set === 'kit') updateKit(t);
  if (set === 'street') streetActors(tq, fr);
  if (set === 'blocks') updateBlocks(t);
  if (set === 'door') updateDoor(t);
  const H0 = holoAt(tq, set, A);
  let JH = null;
  if (H0 && H0.alpha > 0.01) JH = drawActor(PL[1], H0, tq, fr, holoStyle(H0));
  const J = drawActor(PL[0], A, tq, fr, heroStyle(set, A, t));
  particles(t, set, A, J, H0);
  renderer.setViewport(0, 0, W, H);
  renderer.render(scene, camera);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  const chest = S(J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2]));
  const hl = [];
  if (JH) { const hc = S(JH.world([(JH.neck[0] + JH.hip[0]) / 2, (JH.neck[1] + JH.hip[1]) / 2])); hl.push([hc[0], hc[1], 380, '255,190,100', 0.32 * H0.alpha]); }
  if (set === 'room') { const sp = S(SUN.position.clone()); if (sp[2] < 1) hl.push([sp[0], sp[1], 180, '190,210,255', 0.3]); }
  if (set === 'bed') { const c = S(V3(CLOCK_X, CLOCK_Y, CLOCK_Z + 0.06)); const ring = t > EV.tap - EV.ring && t < EV.tap ? 0.35 : 0.08; hl.push([c[0], c[1], 160, '255,90,60', ring]); const w = S(V3((WIN_X0 + WIN_X1) / 2, 1.7, BACK_Z)); hl.push([w[0], w[1], 520, '255,190,120', 0.22]); }
  if (set === 'gym') { const p = S(V3(YX + 0.45, 2.6, -0.1)); hl.push([p[0], p[1], 420, '255,180,100', 0.2]); hl.push([chest[0], chest[1], 170, '255,190,100', 0.2]); }
  if (set === 'kit') { const ph = phoneAt(t); if (!ph.down) { const p = S(ph.c.clone().add(V3(0, 0.03, 0))); hl.push([p[0], p[1], 170, '80,140,255', 0.45]); } hl.push([chest[0], chest[1], 150, '255,190,100', 0.18 + 0.35 * pulse(t, EV.phone, 0.5)]); }
  if (set === 'street') { const sp = S(SUN.position.clone()); if (sp[2] < 1) hl.push([sp[0], sp[1], 500, '255,180,120', 0.35]); for (const x of DISTR) { const p = S(V3(x, 1.85, FAC_Z + 0.2)); hl.push([p[0], p[1], 200, '80,130,255', 0.22]); } }
  if (set === 'desk') { const p = S(V3(DESK_X0 + 0.6, DESK_TOP + 0.45, 0.1)); hl.push([p[0], p[1], 280, '255,190,110', 0.42]); hl.push([chest[0], chest[1], 170, '255,190,100', 0.2 + 0.35 * smooth(prog(t, EV.silencio, EV.quejarse))]); }
  if (set === 'blocks') { const p = S(V3(PX + 2.6, 2.2, -2.1)); hl.push([p[0], p[1], 420, '70,120,255', 0.25]); const c = S(V3(COL_X, 0.6, COL_Z)); hl.push([c[0], c[1], 260, '255,190,100', 0.25]); }
  if (set === 'door') { const p = S(V3(DOOR_X - 0.2, 1.5, 0)); hl.push([p[0], p[1], 520, '255,220,170', 0.55 * (1 - smooth(prog(t, EV.box - 1.0, EV.box + 0.6))) + 0.15]); hl.push([chest[0], chest[1], 160, '255,190,100', 0.2]); }
  if (set === 'gallery') hl.push([chest[0], chest[1], 200, '255,190,100', 0.22]);
  if (set === 'view') { const sp = S(SUN.position.clone()); if (sp[2] < 1) hl.push([sp[0], sp[1], 950, '255,190,110', 0.65, 'rays']); hl.push([chest[0], chest[1], 300, '255,190,100', 0.2 + 0.45 * (A.gold || 0) + 0.9 * pulse(t, EV.fusion, 0.45)]); }
  for (const h of hl) { halo(h[0], h[1], h[2], h[3], h[4]); if (h[5] === 'rays') sunRays(h[0], h[1], 1, t, Math.PI * 0.75); }
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set]; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  // destellos: el toque a la alarma, el celular que se apaga, la fusión kintsugi
  const gold = 0.18 * pulse(t, EV.tap, 0.2) + 0.12 * pulse(t, EV.phone, 0.2) + 0.65 * pulse(t, EV.fusion, 0.35);
  if (gold > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,140,${Math.min(0.7, gold)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  vignette(set === 'view' ? 0.35 : set === 'kit' ? 0.4 : 0.58);
  // fundidos suaves a negro entre capítulos (las micro-escenas del bloque 21-33 s van por corte seco)
  const HARD = [T.PHONE, T.STREET, T.DESK];
  let bk = 0; for (const c of CUTS()) if (!HARD.includes(c)) bk = Math.max(bk, 1 - smooth(prog(Math.abs(t - c), 0.0, 0.28)));
  bk = Math.max(bk, 1 - smooth(prog(t, 0, 0.6)), smooth(prog(t, T.END - 0.5, T.END)));
  if (bk > 0.01) { ctx.fillStyle = `rgba(2,2,4,${bk})`; ctx.fillRect(0, 0, W, H); }
  // etiquetas TÚ HOY / TÚ MAÑANA
  if (set === 'room') {
    const a = win(t, 0.8, T.BED - 0.2, 0.4);
    const ph = S(J.world([J.head[0], J.head[1] - J.hr * 2.2])); tag('TÚ HOY', ph[0], ph[1], a, false);
    if (JH) { const qh = S(JH.world([JH.head[0], JH.head[1] - JH.hr * 2.2])); tag('TÚ MAÑANA', qh[0], qh[1], a * H0.alpha, true); }
  }
  if (set === 'gallery' && JH) { const qh = S(JH.world([JH.head[0], JH.head[1] - JH.hr * 2.2])); tag('TÚ MAÑANA', qh[0], qh[1], win(t, T.GALLERY + 0.4, T.GALLERY + 4.2, 0.4) * H0.alpha, true); }
  drawSub(t);
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SUBS = TL.subs; T.END = TL.duration;
  SUBS[SUBS.length - 1].t1 = Math.min(SUBS[SUBS.length - 1].t1, EV.voice_end + 0.5);
  buildPlans();
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  return { ok: 1 };
};
window.__dbg = () => ({ PL, camera, heroAt, scene, THREE, V3, EV, SUBS });
window.__ready = true;
