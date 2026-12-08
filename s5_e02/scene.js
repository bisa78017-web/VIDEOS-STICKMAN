// S5 E01 (ES) - "¡DEJA DE PEDIR PERMISO!" - estreno de la temporada 5 (T5 PUNK), formato narrado de alto voltaje, 100% original
// Un taller industrial con neón cobalto: el stickman encerrado en una cápsula-molde de cemento y vidrio golpea desde dentro.
// Pósters de golpe (rojo, crema, amarillo), un pasillo de jaulas vigilado desde arriba, los ojos que se encienden, el calendario
// que arde y, en el drop, el martillo: rompe el molde, derriba la puerta de acero y sale a una ciudad de neón.
// Stickman 2D de tinta a 12 fps sobre escenas Three.js a 30 fps. Paleta punk: carbón, crema, rojo, amarillo, ámbar y cobalto.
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
const RX = 0, UX = 60, GX = 120;               // cuarto abisal, amanecer afuera, escenario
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

// ------------------------------------------------------------------ paleta T5 punk (E02: caos dopamínico -> fuego real)
const PK = { coal: '#07080D', cyan: '#00E5FF', mag: '#FF006E', cream: '#F4EFEA', fire: '#FF5E00', gold: '#FFC300', yellow: '#FFD600' };
// ------------------------------------------------------------------ 1. el cuarto abisal: sofá hundido, pantallas flotantes, teléfono de 6" monumental y el marco que atraviesa
const ROOM_G = new THREE.Group(); scene.add(ROOM_G);
const SOFA_X = RX, SEAT_Y = 0.42, SOFA_Z = 0, FRAME_X = RX + 5.2, PHONE_P = V3(RX + 2.7, 1.9, -0.7);
const FLOATS = [], BIG3 = [], SMASH_SH = [];
let PHONE_BIG = null, PHONE_TEX = null, FRAME_GLASS = null, FRAME_SH = [], HAND_PHONE = null;
// feed vertical: bloques de colores que se deslizan (se redibuja con el tiempo)
function feedCanvas(w, h, seed) { const [c, g] = canvas(w, h); return { c, g, t: cvTex(c), seed }; }
function drawFeed(F, t, speed = 1, counter = null) {
  const { c, g } = F, w = c.width, h = c.height, r = mulberry32(F.seed), off = (t * 260 * speed) % (h * 0.5);
  g.fillStyle = '#05060a'; g.fillRect(0, 0, w, h);
  const cols = [PK.cyan, PK.mag, '#7a5cff', PK.yellow, '#20d080', PK.fire];
  for (let k = -1; k < 8; k++) {
    const y = k * h * 0.25 - off + h * 0.25, cc = cols[Math.floor(r() * 6)];
    const gr = g.createLinearGradient(0, y, w, y + h * 0.22); gr.addColorStop(0, cc); gr.addColorStop(1, cols[Math.floor(r() * 6)]);
    g.fillStyle = gr; g.globalAlpha = 0.85; rrect(g, w * 0.06, y + 6, w * 0.88, h * 0.22, 14); g.fill(); g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(w * 0.82, y + h * 0.15, w * 0.035, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(w * 0.12, y + h * 0.18, w * 0.4, 6);
  }
  if (counter) { g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(0, 0, w, h * 0.12); g.fillStyle = PK.mag; g.font = `900 ${Math.round(h * 0.07)}px "Inter Display", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(counter, w / 2, h * 0.065); }
  F.t.needsUpdate = true;
}
// las tres pantallas gigantes: otros entrenan (cian), construyen (amarillo), viven (naranja)
function lifeCanvas(kind, colr) { const [c, g] = canvas(512, 768); return { c, g, t: cvTex(c), kind, colr }; }
function drawLife(L, t) {
  const { g } = L, w = 512, h = 768; g.fillStyle = L.colr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 3);
  g.strokeStyle = PK.coal; g.fillStyle = PK.coal; g.lineCap = 'round'; g.lineWidth = 22;
  const ln = (a, b) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
  const ph = t * 6, s = Math.sin(ph), cx = 256, gy = 640;
  g.fillRect(0, gy + 20, w, 8);
  if (L.kind === 'train') {         // corre de perfil
    const hip = [cx, 470 + 8 * Math.abs(s)], nk = [cx + 30, 330];
    ln(hip, nk); g.beginPath(); g.arc(nk[0] + 14, 280, 42, 0, 7); g.fill();
    ln(hip, [cx + 70 * s, 560]); ln([cx + 70 * s, 560], [cx + 40 * s - 30, gy]); ln(hip, [cx - 70 * s, 560]); ln([cx - 70 * s, 560], [cx - 40 * s - 30, gy]);
    ln(nk, [cx + 30 - 60 * s, 420]); ln(nk, [cx + 30 + 60 * s, 420]);
  } else if (L.kind === 'build') {  // levanta un muro de ladrillos
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.fillRect(300 + j * 64 + (i % 2) * 30, gy - 40 - i * 46, 56, 38);
    const hip = [170, 470], nk = [190, 330]; ln(hip, nk); g.beginPath(); g.arc(200, 280, 42, 0, 7); g.fill();
    ln(hip, [150, 560]); ln([150, 560], [140, gy]); ln(hip, [200, 560]); ln([200, 560], [215, gy]);
    const hy = 360 - 40 * Math.max(0, s); ln(nk, [270, hy]); ln(nk, [262, hy + 20]); g.fillRect(262, hy - 30, 56, 38);
  } else {                         // celebra con los brazos arriba
    const j = 20 * Math.max(0, s), hip = [cx, 470 - j], nk = [cx, 330 - j];
    ln(hip, nk); g.beginPath(); g.arc(cx, 280 - j, 42, 0, 7); g.fill();
    ln(hip, [cx - 50, 560 - j]); ln([cx - 50, 560 - j], [cx - 60, gy - j]); ln(hip, [cx + 50, 560 - j]); ln([cx + 50, 560 - j], [cx + 60, gy - j]);
    ln(nk, [cx - 110, 200 - j]); ln(nk, [cx + 110, 200 - j]);
    for (let k = 0; k < 14; k++) { const r = mulberry32(k), x = r() * w, y = ((r() * h + t * 300 * (0.5 + r())) % h); g.fillStyle = [PK.cream, PK.mag, PK.yellow][k % 3]; g.fillRect(x, y, 14, 20); }
    g.fillStyle = PK.coal;
  }
  L.t.needsUpdate = true;
}
const FEED_BIG = feedCanvas(512, 1024, 3);
{
  // el abismo: suelo de vidrio negro que refleja, niebla cian, partículas; el sofá hundido
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), stdM('#06070c', { roughness: 0.12, metalness: 0.7 })); floor.rotation.x = -Math.PI / 2; floor.position.set(RX + 2, 0, -2); ROOM_G.add(floor);
  const grid = new THREE.GridHelper(40, 40, col('#0a4a60'), col('#0a2a40')); grid.position.set(RX + 2, 0.002, -2); grid.material.transparent = true; grid.material.opacity = 0.35; ROOM_G.add(grid);
  // paredes lejanas con rejilla de luz
  const wallTex = (() => { const [c, g] = canvas(512, 512); g.fillStyle = '#05060c'; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(0,229,255,0.18)'; g.lineWidth = 2; for (let i = 0; i <= 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); } return cvTex(c, [10, 3]); })();
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), new THREE.MeshBasicMaterial({ map: wallTex, toneMapped: false })); wall.position.set(RX + 2, 6, -7); ROOM_G.add(wall);
  const sofaM = stdM('#3a1a3a', { roughness: 0.85 }), sofaD = stdM('#24102a', { roughness: 0.9 });
  box(ROOM_G, sofaD, SOFA_X - 0.75, SOFA_X + 0.6, 0.0, 0.3, SOFA_Z - 1.1, SOFA_Z + 0.5);           // base
  box(ROOM_G, sofaM, SOFA_X - 0.62, SOFA_X + 0.62, 0.3, SEAT_Y - 0.02, SOFA_Z - 1.0, SOFA_Z + 0.42); // cojín hundido
  box(ROOM_G, sofaM, SOFA_X - 0.78, SOFA_X - 0.5, 0.3, 1.15, SOFA_Z - 1.1, SOFA_Z + 0.5);          // respaldo (detrás, -x)
  for (const z of [SOFA_Z - 1.1, SOFA_Z + 0.32]) box(ROOM_G, sofaD, SOFA_X - 0.78, SOFA_X + 0.6, 0.3, 0.72, z, z + 0.18); // brazos
  for (const z of [SOFA_Z - 0.7, SOFA_Z - 0.2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.42), stdM('#5a2a5a')); p.position.set(SOFA_X - 0.52, 0.66, z); p.rotation.z = 0.25; ROOM_G.add(p); }
  // latas, envoltorios y un cargador por el suelo
  for (let k = 0; k < 6; k++) { const r = mulberry32(k + 4); cyl(ROOM_G, stdM(['#c02040', '#2080c0', '#c0a020'][k % 3], { metalness: 0.7 }), SOFA_X + 0.8 + r() * 1.4, 0, 0.12, SOFA_Z - 1.6 + r() * 0.4, 0.033, 0.033, 12).rotation.z = k % 2 ? Math.PI / 2 : 0; }
  // pantallas flotantes alrededor (feeds deslizándose y el contador)
  const pos = [[-1.6, 2.2, -2.2, 0.3], [1.4, 2.8, -3.0, -0.1], [-3.2, 1.4, -1.6, 0.6], [3.4, 1.6, -2.4, -0.4], [0.2, 3.6, -3.6, 0], [-2.4, 3.3, -3.2, 0.2], [4.6, 3.0, -3.4, -0.3]];
  pos.forEach(([dx, y, z, ry], i) => {
    const F = feedCanvas(256, 448, 10 + i), s = 0.55 + (i % 3) * 0.15;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s * 0.57, s), new THREE.MeshBasicMaterial({ map: F.t, toneMapped: false })); m.position.set(RX + dx, y, z); m.rotation.y = ry; ROOM_G.add(m);
    const fr = new THREE.Mesh(new THREE.PlaneGeometry(s * 0.57 + 0.04, s + 0.04), basic(col(i % 2 ? PK.mag : PK.cyan))); fr.position.copy(m.position); fr.position.z -= 0.01; fr.rotation.y = ry; ROOM_G.add(fr);
    glowSprite(ROOM_G, m.position.x, y, z - 0.05, s * 2.2, i % 2 ? PK.mag : PK.cyan, 0.35);
    FLOATS.push({ F, m, fr, base: V3(RX + dx, y, z), ph: i * 1.3, pop: 0 });
  });
  // tres pantallas gigantes delante del sofá, giradas hacia el sofá y la cámara
  [['train', PK.cyan, 1.7, -1.5, 1.55], ['build', PK.yellow, 2.3, -1.9, 2.95], ['life', PK.fire, 1.55, -2.3, 4.3]].forEach(([k, c, dx, z, yy], i) => {
    const L = lifeCanvas(k, c); drawLife(L, 0);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.5), new THREE.MeshBasicMaterial({ map: L.t, toneMapped: false })); m.position.set(RX + dx, yy, z); m.rotation.y = -0.6; ROOM_G.add(m);
    const g = glowSprite(ROOM_G, m.position.x, m.position.y, z - 0.1, 2.6, c, 0.4);
    BIG3.push({ L, m, g });
  });
  // el teléfono monumental de 6": cuerpo negro, pantalla cian hipnótica
  PHONE_BIG = new THREE.Group(); PHONE_BIG.position.copy(PHONE_P); PHONE_BIG.rotation.y = -0.85; ROOM_G.add(PHONE_BIG);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.0, 0.12), stdM('#0c0d12', { metalness: 0.6, roughness: 0.25 })); PHONE_BIG.add(body);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 2.78), new THREE.MeshBasicMaterial({ map: FEED_BIG.t, toneMapped: false })); scr.position.z = 0.065; PHONE_BIG.add(scr);
  const notch = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.07, 0.01), basic(col('#000'))); notch.position.set(0, 1.33, 0.071); PHONE_BIG.add(notch);
  PHONE_BIG.add(glowSprite(PHONE_BIG, 0, 0, 0.3, 5, PK.cyan, 0.4));
  // teléfono que estrella (en el suelo, delante del sofá) y sus fragmentos
  const r = mulberry32(21), shM = new THREE.MeshBasicMaterial({ color: col('#9ff4ff'), transparent: true, opacity: 0.85, side: THREE.DoubleSide, toneMapped: false });
  for (let i = 0; i < 40; i++) { const s = 0.04 + r() * 0.08, m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * (0.5 + r())), i % 4 ? shM : stdM('#0c0d12', { side: THREE.DoubleSide })); m.visible = false; ROOM_G.add(m); const a = r() * Math.PI * 2, d = 0.4 + r() * 1.5; SMASH_SH.push({ m, a, d, h: 0.4 + r() * 1.0, t: 0.35 + r() * 0.4, spin: V3(r() * 12, r() * 12, r() * 12) }); }
  // el marco luminoso de pantalla gigante que atraviesa de un salto
  const fm = basic(col(PK.cyan));
  box(ROOM_G, fm, FRAME_X - 0.05, FRAME_X + 0.05, 0, 2.7, -1.25, -1.15); box(ROOM_G, fm, FRAME_X - 0.05, FRAME_X + 0.05, 0, 2.7, 0.15, 0.25); box(ROOM_G, fm, FRAME_X - 0.05, FRAME_X + 0.05, 2.6, 2.7, -1.25, 0.25);
  FRAME_GLASS = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.6), new THREE.MeshBasicMaterial({ map: feedCanvas(256, 512, 40).t, transparent: true, opacity: 0.85, toneMapped: false, side: THREE.DoubleSide })); FRAME_GLASS.rotation.y = Math.PI / 2; FRAME_GLASS.position.set(FRAME_X, 1.3, -0.5); ROOM_G.add(FRAME_GLASS);
  FRAME_GLASS.userData.F = { c: FRAME_GLASS.material.map.image, g: FRAME_GLASS.material.map.image.getContext('2d'), t: FRAME_GLASS.material.map, seed: 40 };
  glowSprite(ROOM_G, FRAME_X, 1.3, -0.5, 4.2, PK.cyan, 0.4);
  for (let i = 0; i < 36; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.08 + r() * 0.12, 0.08 + r() * 0.14), shM); m.visible = false; ROOM_G.add(m); FRAME_SH.push({ m, y: 0.2 + r() * 2.3, z: -1.1 + r() * 1.2, vx: 1.5 + r() * 2.5, vy: r() * 2, vz: (r() - 0.5) * 1.5, spin: V3(r() * 10, r() * 10, r() * 10) }); }
  fogPlane(ROOM_G, RX + 1, 0.6, -2.5, 20, 2.2, '#0a3a50', 0.28);
}
// teléfono de mano (3D pequeño) que aparece en la mano al deslizar
const SMALL_PHONE = new THREE.Group(); scene.add(SMALL_PHONE);
{ const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.13, 0.008), stdM('#0c0d12')); SMALL_PHONE.add(b); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.118), basic(col('#7ff4ff'))); s.position.z = 0.005; SMALL_PHONE.add(s); }
// el teléfono "gigante" que estrella contra el suelo
const SLAM_PHONE = new THREE.Group(); ROOM_G.add(SLAM_PHONE);
{ const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.95, 0.06), stdM('#0c0d12', { metalness: 0.6, roughness: 0.3 })); SLAM_PHONE.add(b); const F = feedCanvas(128, 256, 77); drawFeed(F, 0); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.88), new THREE.MeshBasicMaterial({ map: F.t, toneMapped: false })); s.position.z = 0.032; SLAM_PHONE.add(s); }
const roomCy = plight(ROOM_G, '#00e5ff', 8, 12, RX + 1.5, 2.5, 1.2);
const roomMg = plight(ROOM_G, '#ff006e', 5, 10, RX - 2.5, 2.5, -1.5);
const phoneL = plight(ROOM_G, '#00e5ff', 0, 8, PHONE_P.x - 0.6, PHONE_P.y, PHONE_P.z + 0.6);
const fireRm = plight(ROOM_G, '#ff5e00', 0, 6, RX + 1, 0.4, 0.3);

// ------------------------------------------------------------------ 2. afuera: el amanecer de fuego al otro lado de la pantalla
const SUN_G = new THREE.Group(); scene.add(SUN_G);
const SUN_FRAME_X = UX, SUN_SH = [];
{
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), stdM('#3a2418', { roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.position.set(UX + 6, 0, -8); SUN_G.add(ground);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(40, 1.6), stdM('#8a6040', { roughness: 0.9 })); path.rotation.x = -Math.PI / 2; path.position.set(UX + 10, 0.004, -0.5); SUN_G.add(path);
  const r = mulberry32(8);
  for (let k = 0; k < 140; k++) grassTuft(SUN_G, UX - 8 + r() * 30, -0.5 + (r() < 0.5 ? -1 : 1) * (1.0 + r() * 5), 0.25 + r() * 0.3, ['#5a4020', '#7a5020', '#4a3418'][k % 3], 100 + k);
  for (let k = 0; k < 9; k++) { const x = UX - 6 + k * 4 + r() * 2, z = -6 - r() * 6, h = 1.5 + r() * 3; cyl(SUN_G, stdM('#2a1a10'), x, 0, h, z, 0.08, 0.05, 8); const c = new THREE.Mesh(new THREE.SphereGeometry(0.6 + r() * 0.6, 10, 8), stdM('#3a2a14', { roughness: 1 })); c.position.set(x, h + 0.3, z); SUN_G.add(c); }
  for (let k = 0; k < 5; k++) { const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + r() * 0.5, 0), stdM('#5a4030')); rk.position.set(UX + 2 + k * 3.5, 0.15, -2.4 - r() * 2); SUN_G.add(rk); }
  // el marco de pantalla atravesado (a su espalda), con el vidrio que sale disparado hacia el amanecer
  const fm = basic(col(PK.cyan));
  box(SUN_G, fm, SUN_FRAME_X - 0.05, SUN_FRAME_X + 0.05, 0, 2.7, -1.25, -1.15); box(SUN_G, fm, SUN_FRAME_X - 0.05, SUN_FRAME_X + 0.05, 0, 2.7, 0.15, 0.25); box(SUN_G, fm, SUN_FRAME_X - 0.05, SUN_FRAME_X + 0.05, 2.6, 2.7, -1.25, 0.25);
  glowSprite(SUN_G, SUN_FRAME_X, 1.3, -0.5, 3.2, PK.cyan, 0.35);
  const shM = new THREE.MeshBasicMaterial({ color: col('#bff8ff'), transparent: true, opacity: 0.85, side: THREE.DoubleSide, toneMapped: false });
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.06 + r() * 0.12, 0.06 + r() * 0.14), shM); SUN_G.add(m); SUN_SH.push({ m, y: 0.2 + r() * 2.3, z: -1.1 + r() * 1.2, vx: 1.2 + r() * 2.5, vy: r() * 2, vz: (r() < 0.5 ? -1 : 1) * (0.4 + r()), spin: V3(r() * 10, r() * 10, r() * 10) }); }
  fogPlane(SUN_G, UX + 8, 1.0, -7, 40, 3, '#ff8a40', 0.25);
}
const sunKey = new THREE.DirectionalLight(col('#ffb070'), 0); sunKey.position.set(UX + 40, 6, -60); sunKey.target.position.set(UX, 0, 0); SUN_G.add(sunKey); SUN_G.add(sunKey.target);

// ------------------------------------------------------------------ 3. el escenario monumental: reflectores naranja, magenta y cian
const STAGE_G = new THREE.Group(); scene.add(STAGE_G);
const STAGE_Y = 0.6, STAGE_C = GX + 0.6, SPOTS = [], CROWD = [];
{
  const floorT = (() => { const [c, g] = canvas(512, 512); g.fillStyle = '#121016'; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 3; for (let i = 0; i <= 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); } return cvTex(c, [8, 3]); })();
  const st = box(STAGE_G, stdM('#ffffff', { map: floorT, roughness: 0.2, metalness: 0.4 }), GX - 6, GX + 7, 0, STAGE_Y, -3.5, 1.4);
  box(STAGE_G, stdM('#ff5e00'), GX - 6, GX + 7, STAGE_Y - 0.06, STAGE_Y - 0.02, 1.4, 1.44).material = basic(col(PK.fire));
  const hall = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), stdM('#06050a')); hall.rotation.x = -Math.PI / 2; hall.position.set(GX, 0, 0); STAGE_G.add(hall);
  // fondo: pantalla LED gigante apagada con trama, truss y cortinas
  const led = (() => { const [c, g] = canvas(512, 256); g.fillStyle = '#0a0810'; g.fillRect(0, 0, 512, 256); for (let y = 4; y < 256; y += 8) for (let x = 4; x < 512; x += 8) { g.fillStyle = `rgba(255,${120 + (x + y) % 80},40,${0.08 + 0.1 * Math.sin(x * 0.05) * Math.sin(y * 0.07) + 0.08})`; g.fillRect(x, y, 4, 4); } return cvTex(c); })();
  const back = new THREE.Mesh(new THREE.PlaneGeometry(14, 6.5), new THREE.MeshBasicMaterial({ map: led, toneMapped: false })); back.position.set(GX + 0.5, STAGE_Y + 3.4, -3.4); STAGE_G.add(back);
  const trussM = stdM('#2a2a30', { metalness: 0.8, roughness: 0.3 });
  for (const y of [7.0, 7.4]) for (const z of [-1.2, -0.8]) rod(STAGE_G, trussM, V3(GX - 7, y, z), V3(GX + 8, y, z), 0.04);
  for (const x of [GX - 6.5, GX + 7.5]) for (const z of [-1.2, -0.8]) rod(STAGE_G, trussM, V3(x, 0, z), V3(x, 7.4, z), 0.05);
  for (const [x, side] of [[GX - 6.6, -1], [GX + 7.6, 1]]) { const cu = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 8), stdM('#5a0a20', { roughness: 0.9, side: THREE.DoubleSide })); cu.position.set(x - side * 0.6, 4, -2.8); STAGE_G.add(cu); }
  // reflectores: foco (spot) + cono volumétrico aditivo apuntando al centro del escenario
  const cols = [PK.fire, PK.mag, PK.cyan, PK.gold, PK.mag, PK.fire, PK.cyan];
  cols.forEach((c, i) => {
    const x = GX - 5 + i * 1.75, pos = V3(x, 7.1, -1.0), tgt = V3(STAGE_C, STAGE_Y, -0.4);
    const sp = new THREE.SpotLight(col(c), 0, 16, 0.24, 0.5, 1.2); sp.position.copy(pos); sp.target.position.copy(tgt); STAGE_G.add(sp); STAGE_G.add(sp.target);
    const L = pos.distanceTo(tgt), cone = new THREE.Mesh(new THREE.ConeGeometry(0.75, L, 24, 1, true), new THREE.MeshBasicMaterial({ color: col(c), transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    cone.position.copy(pos.clone().add(tgt).multiplyScalar(0.5)); cone.lookAt(tgt); cone.rotateX(-Math.PI / 2); STAGE_G.add(cone);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.4, 12), trussM); head.position.copy(pos); head.lookAt(tgt); head.rotateX(Math.PI / 2); STAGE_G.add(head);
    const lens = glowSprite(STAGE_G, pos.x, pos.y - 0.15, pos.z, 0.9, c, 0.0);
    SPOTS.push({ sp, cone, lens, i, c });
  });
  // público en silueta delante del escenario (primer término)
  const r = mulberry32(33), hm = stdM('#050408', { roughness: 1 });
  for (let k = 0; k < 34; k++) { const x = GX - 7 + k * 0.45 + r() * 0.2, z = 2.3 + r() * 0.8, h = 1.45 + r() * 0.25; const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, h - 0.5, 4, 8), hm); b.position.set(x, h / 2 - 0.1, z); STAGE_G.add(b); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), hm); hd.position.set(x, h + 0.05, z); STAGE_G.add(hd); CROWD.push({ b, hd, x, h, ph: r() * 6 }); if (k % 5 === 2) { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.55, 4, 6), hm); arm.position.set(x + 0.12, h + 0.25, z); arm.rotation.z = -0.3; STAGE_G.add(arm); CROWD[CROWD.length - 1].arm = arm; } }
  fogPlane(STAGE_G, GX + 0.5, 1.6, -2.0, 18, 3.5, '#5a2a40', 0.25);
}
const stageKey = new THREE.SpotLight(col('#fff0d8'), 0, 14, 0.3, 0.6, 1.2); stageKey.position.set(STAGE_C + 2, 6, 5); stageKey.target.position.set(STAGE_C, STAGE_Y + 1, -0.4); STAGE_G.add(stageKey); STAGE_G.add(stageKey.target);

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
const PL = [actorPlane(9, 1536, 3.4), actorPlane(8, 1536, 3.4), actorPlane(8, 1536, 3.4), actorPlane(7, 2048, 9), actorPlane(6, 2048, 8)];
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

const T = { END: 47.4, ROOM: 2.6, FLIP1: 13.62, PHONE: 15.5, FLIP2: 20.3, TICKET: 23.3, BURN: 26.5, FIST: 30.78, SMASH: 31.38, JUMP: 34.62, SUN: 35.75, F3A: 38.2, F3B: 39.42, F3C: 40.86, STAGE: 42.35 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['eye', 0], ['room', 'ROOM'], ['flip1', 'FLIP1'], ['phone', 'PHONE'], ['flip2', 'FLIP2'], ['ticket', 'TICKET'], ['burn', 'BURN'], ['fist', 'FIST'], ['smash', 'SMASH'], ['jump', 'JUMP'], ['sun', 'SUN'], ['f3a', 'F3A'], ['f3b', 'F3B'], ['f3c', 'F3C'], ['stage', 'STAGE']];
function setAt(t) { let s = 'eye'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { eye: 1, flip1: 1, flip2: 1, ticket: 1, burn: 1, fist: 1, f3a: 1, f3b: 1, f3c: 1 };
const ROOM_SETS = { room: 1, phone: 1, smash: 1, jump: 1 };

// ------------------------------------------------------------------ poses (0 = abajo, 180 = arriba; + hacia donde mira)
const PS = {
  stand: { lean: 3, head: 2, ua_l: 10, fa_l: 14, ua_r: -6, fa_r: 16, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  walkT: { lean: 5, head: -4, ua_l: 0, fa_l: 18, ua_r: 0, fa_r: 18, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  walkProud: { lean: 2, head: -10, ua_l: 0, fa_l: 18, ua_r: 0, fa_r: 18, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  hunch: { lean: 22, head: 34, ua_l: 30, fa_l: 80, ua_r: 30, fa_r: 80, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  guard: { lean: 8, head: 2, ua_l: 52, fa_l: 118, ua_r: 40, fa_r: 110, th_l: -14, sh_l: 0, th_r: 12, sh_r: 0 },
  swing: { lean: 4, head: -4, ua_l: 60, fa_l: 40, ua_r: 60, fa_r: 40, th_l: -16, sh_l: 0, th_r: 14, sh_r: 0 },
  pick: { lean: 48, head: 18, ua_l: 40, fa_l: 30, ua_r: 60, fa_r: 20, th_l: 70, sh_l: -110, th_r: 36, sh_r: -96 },
  chamber: { lean: -4, head: -8, ua_l: -34, fa_l: 40, ua_r: 30, fa_r: 60, th_l: -6, sh_l: 0, th_r: 104, sh_r: -112 },
  kick: { lean: -14, head: -6, ua_l: -44, fa_l: 30, ua_r: 30, fa_r: 60, th_l: -10, sh_l: 0, th_r: 88, sh_r: -2 },
  power: { lean: -5, head: -14, ua_l: -30, fa_l: 14, ua_r: 30, fa_r: 60, th_l: -10, sh_l: 0, th_r: 10, sh_r: 0 },
  // E02
  slouch: { lean: -22, head: 30, ua_l: 30, fa_l: 70, ua_r: 30, fa_r: 110, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  gaze: { lean: -16, head: -18, ua_l: 18, fa_l: 40, ua_r: 24, fa_r: 90, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  slam: { lean: 40, head: 26, ua_l: 110, fa_l: 20, ua_r: 120, fa_r: 16, th_l: -20, sh_l: 0, th_r: 30, sh_r: -30 },
  roar: { lean: -6, head: -16, ua_l: -40, fa_l: 60, ua_r: 50, fa_r: 70, th_l: -14, sh_l: 0, th_r: 14, sh_r: 0 },
  runP: { lean: 16, head: -6, ua_l: 0, fa_l: 80, ua_r: 0, fa_r: 80, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  leap: { lean: 18, head: -10, ua_l: -40, fa_l: 30, ua_r: 150, fa_r: 10, th_l: -60, sh_l: -60, th_r: 84, sh_r: -24 },
  land: { lean: 30, head: 6, ua_l: 40, fa_l: 30, ua_r: 60, fa_r: 20, th_l: 70, sh_l: -110, th_r: 36, sh_r: -96 },
  spread: { lean: -4, head: -12, ua_l: -80, fa_l: 10, ua_r: 82, fa_r: 8, th_l: -12, sh_l: 0, th_r: 12, sh_r: 0 },
  victory: { lean: -6, head: -20, ua_l: -150, fa_l: -10, ua_r: 152, fa_r: 10, th_l: -12, sh_l: 0, th_r: 12, sh_r: 0 },
  shout: { lean: -10, head: -22, ua_l: -52, fa_l: -24, ua_r: 50, fa_r: 22, th_l: -16, sh_l: 0, th_r: 16, sh_r: 0 },
  leash: { lean: -14, head: -6, ua_l: 40, fa_l: 100, ua_r: 50, fa_r: 90, th_l: -18, sh_l: 0, th_r: 10, sh_r: 0 },
  punchB: { lean: 10, head: -4, ua_l: 40, fa_l: 110, ua_r: 90, fa_r: 0, th_l: -16, sh_l: 0, th_r: 18, sh_r: 0 },
  lift: { lean: -4, head: -16, ua_l: 168, fa_l: 4, ua_r: 170, fa_r: 4, th_l: -14, sh_l: 0, th_r: 14, sh_r: 0 },
  sprint: { lean: 20, head: -6, ua_l: -60, fa_l: 90, ua_r: 70, fa_r: 80, th_l: -40, sh_l: -60, th_r: 70, sh_r: -50 },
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

function walkActor(r, Wp, t, base, z = 0, dx = 0) {
  const Hh = hipOf(Wp, t); const x = Hh.x + dx, y = Hh.y;
  r.legW.push({ side: 'r', amt: 1, w: V3(Hh.r.x + dx, Hh.r.y, z) }, { side: 'l', amt: 1, w: V3(Hh.l.x + dx, Hh.l.y, z) });
  let p = breathe(base, t, 0.5); const wk = walking(Wp, t); p = mix(p, armSwing(base, Wp, t, 1, 20), wk);
  return { x, y, p, wk };
}
// ------------------------------------------------------------------ planes de marcha (de perfil, hacia +x)
let W_RUN, W_SUN, W_STAGE;
const flat = () => 0;
const STAND_X = SOFA_X + 1.1, HZ = SOFA_Z - 0.3, LEAP0 = 35.22, LEAP1 = 35.75;
function buildPlans() {
  W_RUN = walkPlan([34.72, 0.2, 3], STAND_X, 0.8, flat, false);
  W_SUN = walkPlan(EV.steps.sun, UX + 0.95, 0.45, flat);
  W_STAGE = walkPlan(EV.steps.stage, STAGE_C - 1.35, 0.45, () => STAGE_Y);
}
const kin = (t) => smooth(prog(t, EV.fist + 0.1, EV.drop));
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0, phone: 0, cables: 0 });
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = 0, Wp = null;
  const plant = (xx, yy, zz, dl = -0.12, dr = 0.12) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'room' || set === 'phone') {
    // tirado en el sofá hundido, el dedo deslizando; luego hipnotizado mirando el teléfono monumental
    x = SOFA_X + 0.02; y = SEAT_Y + 0.07; z = HZ; r.pull = 0.55;
    r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.56, 0, z) }, { side: 'l', amt: 1, w: V3(x + 0.48, 0, z) });
    const up = set === 'phone' ? smooth(prog(t, T.PHONE, T.PHONE + 0.8)) : 0;
    p = mix(breathe(PS.slouch, t, 0.5), breathe(PS.gaze, t, 0.4), up);
    const sc = 0.012 * Math.sin(t * 9);
    r.ikW.push({ side: 'r', amt: 1, w: V3(x + lerp(0.3, 0.36, up), y + lerp(0.36, 0.22, up) + sc, z) });
    r.ikW.push({ side: 'l', amt: 1, w: V3(x + 0.14, y + 0.12, z) });
    r.phone = 1; r.cables = set === 'room' ? smooth(prog(t, EV.pausa - 3.4, EV.pausa - 2.6)) : 1;
    r.mood = up > 0.5 ? 'dazed' : 'tired'; r.shadow = 0;
  } else if (set === 'smash') {
    // ¡APAGA ESO!: el teléfono revienta contra el suelo; se yergue y ruge mientras las pantallas mueren
    x = STAND_X; z = HZ;
    const rise = smooth(prog(t, EV.smash + 0.35, EV.smash + 1.0)), roar = smooth(prog(t, EV.suelta - 0.2, EV.suelta + 0.2));
    p = mix(PS.slam, breathe(PS.stand, t, 0.6), rise);
    p = mix(p, breathe(PS.roar, t, 0.8), roar);
    y = supportDepth(p) + 0.022; plant(x, 0, z, -0.16, 0.16);
    r.mood = roar > 0.5 ? 'shout' : 'fierce';
  } else if (set === 'jump') {
    // corre de perfil y atraviesa el marco de la pantalla de un salto
    z = HZ;
    if (t < LEAP0) { Wp = W_RUN; const o = walkActor(r, Wp, t, PS.runP, z); x = o.x; y = o.y; p = armSwing(o.p, Wp, t, 1, 55); p.lean = 16; }
    else {
      const u = prog(t, LEAP0, LEAP1), x0 = hipOf(W_RUN, LEAP0).x;
      x = lerp(x0, FRAME_X + 0.9, u); p = mix(PS.runP, PS.leap, smooth(prog(u, 0, 0.3)));
      y = supportDepth(PS.stand) + 0.022 + 0.62 * Math.sin(Math.PI * u); r.shadow = 0.4;
    }
    r.mood = 'fierce';
  } else if (set === 'sun') {
    // cae al otro lado: amanecer de fuego; se levanta y camina de perfil hacia el sol
    z = HZ;
    if (t < EV.steps.sun[0] - 0.45) {
      x = UX + 0.95; const ld = smooth(prog(t, T.SUN, T.SUN + 0.12)) * (1 - smooth(prog(t, T.SUN + 0.25, EV.steps.sun[0] - 0.45)));
      p = mix(breathe(PS.stand, t, 0.6), PS.land, ld); y = supportDepth(p) + 0.022; plant(x, 0, z, -0.14, 0.16);
    } else { Wp = W_SUN; const o = walkActor(r, Wp, t, PS.walkProud, z); x = o.x; y = o.y; p = o.p; }
    r.mood = 'proud';
  } else if (set === 'stage') {
    // el escenario: camina al centro, abre los brazos con el aura kintsugi y en el golpe final los levanta
    z = -0.4; Wp = W_STAGE; const o = walkActor(r, Wp, t, PS.walkProud, z); x = o.x; y = o.y; p = o.p;
    const op = smooth(prog(t, EV.espectador, EV.espectador + 0.6)), vic = smooth(prog(t, EV.final - 0.3, EV.final));
    p = mix(p, breathe(PS.spread, t, 0.7), op);
    p = mix(p, breathe(PS.victory, t, 0.6), vic);
    r.mood = vic > 0.5 ? 'shout' : 'proud';
  } else { x = 0; y = 1; r.alpha = 0; p = PS.stand; }
  if (!FLAT[set] && set !== 'room' && set !== 'phone') { const g = kin(t); r.cracks = 1.7 * g; r.spark = g; r.gold = 0.12 * g; }
  r.pose = p; r.plan = Wp;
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
  excited: { open: 0.8, wide: true, glint: 0.4 }, shout: { open: 1, brow: 1.2, wide: true }, fierce: { teeth: true, brow: 1.2 }, focus: { smile: 0.05, brow: 0.6 }, proud: { smile: 0.7, glint: 0.6 }, serene: { smile: 0.55, closed: true },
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
  if (act.rot) { ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(act.rot); ctx.translate(-hip[0], -hip[1]); }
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
      if (act.sign) sign2D(Jp, ppm);
      if (act.cables) cables2D(Jp, ppm, act.cables, t, pl);
      if (act.phone) phone2D(Jp, ppm, t);
    },
    rim: style.rim, glow: style.glow, color: style.color, back: style.back, ink: style.ink,
  });
  if (act.rot) ctx.restore();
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
      post: f.post || face({ ink: f.st.ink, ...(f.face || {}) }), pre: (Jp) => contactShadow(Jp, (f.shadow ?? 0.4) * f.alpha) }));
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

MOOD.dazed = { smile: -0.1, wide: true, glint: 0.9 };
MOOD.tired = { closed: true, smile: -0.25 };

// ------------------------------------------------------------------ el mundo: pantallas que deslizan, el teléfono que revienta, el marco atravesado, el escenario
function updateWorld(t, set) {
  ROOM_G.visible = !!ROOM_SETS[set]; SUN_G.visible = set === 'sun'; STAGE_G.visible = set === 'stage';
  SMALL_PHONE.visible = false;
  if (ROOM_G.visible) {
    const dead = (i) => set === 'smash' || set === 'jump' ? smooth(prog(t, EV.suelta + 0.25 * i, EV.suelta + 0.25 * i + 0.12)) : 0;
    FLOATS.forEach((f, i) => {
      const d = dead(i), cnt = i === 0 ? `[ 0${3 + Math.floor(t / 60)}:${String(Math.floor(t) % 60).padStart(2, '0')}:${String(Math.floor(t * 30) % 60).padStart(2, '0')} ]` : null;
      if (set !== 'smash' || d < 1) drawFeed(f.F, t + i * 0.37, 0.6 + 0.2 * (i % 3), i === 0 ? '[ 03:00:00 ]'.replace('00:00', String(Math.floor(t) % 60).padStart(2, '0') + ':' + String(Math.floor(t * 30) % 60).padStart(2, '0')) : null);
      f.m.position.set(f.base.x, f.base.y + 0.05 * Math.sin(t * 0.9 + f.ph), f.base.z); f.fr.position.copy(f.m.position).add(V3(0, 0, -0.01));
      const s = 1 + 0.25 * Math.sin(Math.PI * clamp(d * 2)) - d; f.m.scale.setScalar(Math.max(0.001, s)); f.fr.scale.setScalar(Math.max(0.001, s)); f.m.visible = f.fr.visible = d < 1;
    });
    BIG3.forEach((b, i) => { const on = set === 'room' && t >= [EV.entrenan, EV.construyen, EV.viven][i] - 0.5; b.m.visible = on || (set === 'phone' && false); b.g.visible = b.m.visible; if (b.m.visible) { drawLife(b.L, t); b.m.scale.setScalar(easeOut(prog(t, [EV.entrenan, EV.construyen, EV.viven][i] - 0.5, [EV.entrenan, EV.construyen, EV.viven][i] - 0.25))); } });
    PHONE_BIG.visible = set === 'phone' || set === 'smash';
    if (PHONE_BIG.visible) { const off = set === 'smash' && t > EV.suelta + 1.1; if (!off) drawFeed(FEED_BIG, t, 0.9); else { FEED_BIG.g.fillStyle = '#020204'; FEED_BIG.g.fillRect(0, 0, 512, 1024); FEED_BIG.t.needsUpdate = true; } PHONE_BIG.position.y = PHONE_P.y + 0.06 * Math.sin(t * 0.8); PHONE_BIG.children[3].material.opacity = off ? 0 : 0.4; }
    // el teléfono estrellado: aparece en el suelo justo en el golpe y revienta en esquirlas cian
    const sm = EV.smash;
    SLAM_PHONE.visible = set === 'smash' && t < sm + 0.12; SLAM_PHONE.position.set(STAND_X + 0.55, 0.06, HZ); SLAM_PHONE.rotation.set(-Math.PI / 2 + 0.15, 0, 0.3);
    for (const s of SMASH_SH) {
      s.m.visible = set === 'smash' || set === 'jump'; if (!s.m.visible) continue;
      const u = clamp((t - sm) / s.t), dt = t - sm;
      s.m.position.set(STAND_X + 0.55 + Math.cos(s.a) * s.d * easeOut(u), 0.012 + 4 * s.h * u * (1 - u) * 0.5, HZ + Math.sin(s.a) * s.d * 0.6 * easeOut(u));
      if (Math.abs(Math.sin(s.a) * s.d * 0.6) < 0.25 && Math.cos(s.a) * s.d < 0.4) s.m.position.z = HZ + 0.3 * Math.sign(Math.sin(s.a) || 1);
      if (u < 1) s.m.rotation.set(s.spin.x * dt, s.spin.y * dt, s.spin.z * dt); else s.m.rotation.set(-Math.PI / 2, s.a, 0);
    }
    // el marco: el vidrio-pantalla revienta cuando lo atraviesa
    const jb = t >= EV.jump; FRAME_GLASS.visible = !jb; if (!jb) drawFeed(FRAME_GLASS.userData.F, t, 1.2);
    for (const s of FRAME_SH) { s.m.visible = jb && set === 'jump'; if (!s.m.visible) continue; const dt = t - EV.jump; s.m.position.set(FRAME_X + s.vx * dt, Math.max(0.01, s.y + s.vy * dt - 4.9 * dt * dt), -0.5 + s.z + 0.5 + s.vz * dt); s.m.rotation.set(s.spin.x * dt, s.spin.y * dt, s.spin.z * dt); }
  }
  if (SUN_G.visible) { const dt = t - EV.jump; for (const s of SUN_SH) { s.m.position.set(SUN_FRAME_X + s.vx * dt, Math.max(0.01, s.y + s.vy * dt - 4.9 * dt * dt), -0.5 + s.z + 0.5 + s.vz * dt); s.m.rotation.set(s.spin.x * dt * (s.m.position.y > 0.02 ? 1 : 0) - (s.m.position.y > 0.02 ? 0 : Math.PI / 2), s.spin.y * dt, 0); } }
  if (STAGE_G.visible) {
    const on = (i) => smooth(prog(t, T.STAGE + 0.15 * i, T.STAGE + 0.15 * i + 0.1)), boost = 1 + 0.6 * pulse(t, EV.final, 0.4);
    SPOTS.forEach((s) => { const a = on(s.i) * (0.85 + 0.15 * Math.sin(t * 3 + s.i)); s.sp.intensity = 90 * a * boost; s.cone.material.opacity = 0.12 * a * boost; s.lens.material.opacity = 0.9 * a; });
    CROWD.forEach((c) => { const j = 0.04 * Math.max(0, Math.sin(t * 7 + c.ph)) * (t > EV.espectador ? 1 : 0.3); c.b.position.y = c.h / 2 - 0.1 + j; c.hd.position.y = c.h + 0.05 + j; if (c.arm) c.arm.position.y = c.h + 0.25 + j; });
  }
}
// ------------------------------------------------------------------ el teléfono de mano (2D, en el plano del héroe) y los cables luminosos que lo atan al sofá
function phone2D(J, ppm, t) {
  const h = J.ha_r, w = ppm * 0.07, hh = ppm * 0.14;
  ctx.save(); ctx.translate(h[0] + J.f * ppm * 0.01, h[1] - ppm * 0.05); ctx.rotate(-0.25 * J.f);
  ctx.shadowColor = PK.cyan; ctx.shadowBlur = ppm * 0.12; ctx.fillStyle = '#0c0d12'; rrect(ctx, -w / 2, -hh / 2, w, hh, ppm * 0.012); ctx.fill();
  ctx.shadowBlur = ppm * 0.06; const g = ctx.createLinearGradient(0, -hh / 2, 0, hh / 2); g.addColorStop(0, PK.cyan); g.addColorStop(0.5 + 0.3 * Math.sin(t * 5), PK.mag); g.addColorStop(1, PK.cyan);
  ctx.fillStyle = g; rrect(ctx, -w / 2 + ppm * 0.006, -hh / 2 + ppm * 0.008, w - ppm * 0.012, hh - ppm * 0.016, ppm * 0.008); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#0a0a0c'; ctx.beginPath(); ctx.arc(h[0], h[1], ppm * 0.026, 0, 7); ctx.fill(); ctx.fillStyle = '#f4efea'; ctx.beginPath(); ctx.arc(h[0], h[1], ppm * 0.017, 0, 7); ctx.fill();
}
function cables2D(J, ppm, a, t, pl) {
  const anchors = [V3(SOFA_X - 0.55, 0.9, SOFA_Z - 0.75), V3(SOFA_X - 0.6, 0.6, SOFA_Z + 0.1), V3(SOFA_X + 0.3, 0.33, SOFA_Z + 0.2)];
  const ends = [J.neck, J.ha_l, J.kn_r];
  ctx.save(); ctx.lineCap = 'round'; ctx.globalAlpha = a;
  anchors.forEach((w, i) => {
    const p0 = toPl(pl, w), p1 = ends[i], mx = (p0[0] + p1[0]) / 2, my = Math.max(p0[1], p1[1]) + ppm * 0.18;
    for (const [lw, c, b] of [[ppm * 0.03, 'rgba(0,229,255,0.35)', ppm * 0.1], [ppm * 0.012, '#bff8ff', ppm * 0.04]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.shadowColor = PK.cyan; ctx.shadowBlur = b; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.quadraticCurveTo(mx, my, p1[0], p1[1]); ctx.stroke(); }
    const u = (t * 0.8 + i * 0.3) % 1, q = [(1 - u) ** 2 * p0[0] + 2 * u * (1 - u) * mx + u * u * p1[0], (1 - u) ** 2 * p0[1] + 2 * u * (1 - u) * my + u * u * p1[1]];
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(q[0], q[1], ppm * 0.015, 0, 7); ctx.fill();
  });
  ctx.restore();
}
// ------------------------------------------------------------------ estilo del héroe: crema y tinta; desde el puño, venas kintsugi naranja y oro
const ST_HERO = { color: '#f4efea', back: '#c8bfb4', ink: '#07080d' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'sun' ? rimC('rgba(255,140,40,0.95)', 1, 1.6) : set === 'stage' ? rimC('rgba(255,0,110,0.9)', 1) : rimC('rgba(0,229,255,0.95)', 1);
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,140,0,${0.3 + 0.4 * g})` : 'rgba(0,229,255,0.35)', rim, face: face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) }) };
}
// ------------------------------------------------------------------ cielo: abismo oscuro, amanecer de fuego, sala del escenario
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const stops = set === 'sun' ? [[0, '#2a1030'], [0.36, '#8a2a30'], [0.46, '#ff6a20'], [0.5, '#ffd080'], [0.53, '#ff9040'], [1, '#2a1410']]
    : set === 'stage' ? [[0, '#05040a'], [0.5, '#140a18'], [1, '#05040a']] : [[0, '#010308'], [0.5, '#04101a'], [1, '#010206']];
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = set === 'sun';
  if (SUN.visible) { SUN.position.set(camera.position.x + 30, 7 + 2 * prog(t, T.SUN, T.F3A), -200); SUN.scale.set(55, 55, 1); SUN.material.color.set('#ffb050'); SUN.material.opacity = 1; SUN.lookAt(camera.position); }
  MOUNT.forEach((m, i) => { m.visible = set === 'sun'; m.position.x = camera.position.x + 8 - i * 10; m.scale.y = 0.45; m.position.y = -40 + m.geometry.parameters.height * 0.25; m.material.color.set(['#5a2420', '#7a3424', '#9a4a2a'][i]); });
  CLOUDS.forEach((m, i) => { const s = CLS[i]; m.visible = set === 'sun'; m.position.set(camera.position.x - 120 + s.a * 240 + t * 0.6, 14 + s.b * 30, -150 - s.c * 80); m.scale.set(40 + 50 * s.d, 14 + 16 * s.d, 1); m.material.color.set('#ff9a60'); m.material.opacity = 0.55; m.lookAt(camera.position); });
  starPts.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos cada 2-4 s; perfil o 3/4, nunca desde atrás)
const SHOTS = [
  [2.6, 'reveal'], [5.63, 'screens'], [9.15, 'pause'], [15.5, 'phoneWide'], [17.9, 'phoneFace'],
  [31.38, 'smashWide'], [32.9, 'smashLow'], [34.62, 'jump'], [35.75, 'sun'], [42.35, 'stageWide'], [44.4, 'stageIn'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const hx = A.hip.x, sh = shotAt(t), u = (a, b) => prog(t, a, b);
  switch (sh.key) {
    case 'reveal': { const e = easeOut(u(2.6, 4.2)); return { tx: lerp(SOFA_X + 0.3, SOFA_X + 0.6, e), ty: lerp(1.15, 1.5, e), tz: HZ, d: lerp(1.3, 5.2, e), yaw: lerp(0.6, 0.35, e), el: lerp(0.05, 0.12, e) }; }
    case 'screens': return { tx: SOFA_X + 1.0, ty: 2.3, tz: -0.9, d: lerp(5.8, 5.4, u(5.63, 9.15)), yaw: 0.3, el: 0.1 };
    case 'pause': return { tx: SOFA_X + 0.3, ty: 1.25, tz: HZ, d: lerp(2.6, 2.3, u(9.15, 13.62)), yaw: 0.45, el: 0.08 };
    case 'phoneWide': return { tx: SOFA_X + 1.35, ty: 1.45, tz: -0.5, d: lerp(5.4, 4.9, u(15.5, 17.9)), yaw: 0.78, el: -0.05 };
    case 'phoneFace': return { tx: SOFA_X - 0.05, ty: 1.15, tz: HZ, d: lerp(2.1, 1.8, u(17.9, 20.3)), yaw: 0.95, el: 0.02 };
    case 'smashWide': return { tx: STAND_X + 0.3, ty: 1.05, tz: HZ, d: 3.9, yaw: 0.3, el: 0.16 };
    case 'smashLow': return { tx: STAND_X, ty: 1.5, tz: HZ - 0.3, d: lerp(3.4, 3.1, u(32.9, 34.62)), yaw: 0.5, el: -0.12 };
    case 'jump': return { tx: Math.min(hx + 0.8, FRAME_X + 0.3), ty: 1.4, tz: HZ, d: 4.8, yaw: 0.55, el: 0.06 };
    case 'sun': return { tx: hx + 0.6, ty: 1.45, tz: HZ, d: 5.6, yaw: 0.1, el: 0.05 };
    case 'stageWide': return { tx: STAGE_C, ty: 2.9, tz: -0.8, d: 9.5, yaw: 0.04, el: 0.18 };
    case 'stageIn': { const e = easeInOut(u(44.4, 47.4)); return { tx: STAGE_C + 0.05, ty: lerp(1.9, 2.4, e), tz: -0.4, d: lerp(4.6, 6.0, e), yaw: 0.06, el: lerp(0.1, 0.14, e) }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
function shakeAmt(t) { return 0.07 * pulse(t, EV.smash, 0.22) + 0.05 * pulse(t, EV.jump, 0.18) + 0.03 * pulse(t, T.SUN, 0.15) + 0.045 * pulse(t, EV.final, 0.2) + 0.012 * pulse(t, EV.suelta, 0.2); }
function applyCam(t, set, A) {
  camera = CAMS.F; VIEW.x0 = 0; VIEW.w = W;
  const c = camKeys(t, set, A);
  const tgt = V3(c.tx + 0.01 * Math.sin(t * 0.9), c.ty + 0.008 * Math.sin(t * 1.1), c.tz);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  const sh = shakeAmt(t);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  camera.near = 0.05; camera.far = 900; camera.updateProjectionMatrix(); camera.lookAt(tgt);
  camera.rotation.z += sh * 0.4 * Math.sin(t * 53);
  camera.updateMatrixWorld();
  const sc = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  for (const p of [mistPts, goldPts, dustPts, starPts]) p.material.uniforms.scale.value = sc;
  skyMesh.position.copy(camera.position);
}
// ------------------------------------------------------------------ luces y ambiente
function setLights(t, set, A) {
  heroL.intensity = 0; moonL.intensity = 0; keyL.intensity = 0;
  heroL.position.copy(A.hip).add(V3(0.5, 0.7, 0.8));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  const g = kin(t);
  if (ROOM_SETS[set]) {
    hemi.intensity = 0.5; hemi.color.set('#3a7aa0'); hemi.groundColor.set('#0a0410');
    keyL.intensity = 0.5; keyL.color.set('#a0e8ff'); keyL.position.set(A.hip.x + 3, 5, 6);
    heroL.color.set('#00e5ff'); heroL.intensity = 1.2;
    phoneL.intensity = set === 'phone' || (set === 'smash' && t < EV.suelta + 1.1) ? 14 : 0;
    fireRm.intensity = set === 'smash' ? 30 * pulse(t, EV.smash, 0.4) + 3 * g : 0; fireRm.position.set(STAND_X + 0.6, 0.5, HZ + 0.4);
    if (set !== 'room' && set !== 'phone') { heroL.color.set('#ff7a20'); heroL.intensity = 1 + 2.5 * g; }
    F('#03121c', 0.03); renderer.toneMappingExposure = 1.3;
  } else if (set === 'sun') {
    hemi.intensity = 1.1; hemi.color.set('#ffb080'); hemi.groundColor.set('#3a1a10');
    sunKey.intensity = 2.4; keyL.intensity = 0.6; keyL.color.set('#ffd0a0'); keyL.position.set(A.hip.x - 3, 4, 6);
    heroL.color.set('#ff9a40'); heroL.intensity = 2.2;
    F('#c06040', 0.012); renderer.toneMappingExposure = 1.15;
  } else if (set === 'stage') {
    hemi.intensity = 0.35; hemi.color.set('#8a4a8a'); hemi.groundColor.set('#100810');
    stageKey.intensity = 40 * smooth(prog(t, T.STAGE + 0.6, T.STAGE + 1.2)); heroL.color.set('#ffb040'); heroL.intensity = 1.5 + 2.5 * g + 3 * pulse(t, EV.final, 0.4);
    F('#140814', 0.02); renderer.toneMappingExposure = 1.25;
  }
}
// ------------------------------------------------------------------ partículas: polvo cian, esquirlas y chispas, polvo de oro al amanecer, chispas del escenario
function particles(t, set, A, J) {
  const cx = camera.position.x;
  for (let i = 0; i < MIST_N; i++) mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  mistPts.done(); RAINL.visible = false;
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (!FLAT[set]) {
      const c = ROOM_SETS[set] ? [0.4, 0.9, 1.0] : set === 'sun' ? [1, 0.8, 0.5] : [1, 0.6, 0.8];
      o = [cx - 3 + s.a * 6 + 0.05 * Math.sin(t * 0.5 + s.d * 6), 0.1 + s.b * 3.6 + 0.08 * Math.sin(t * 0.6 + s.c * 6), -2.6 + s.c * 3.0, c, (set === 'stage' ? 0.35 : 0.25) * (0.4 + 0.6 * s.e), 0.008 + 0.014 * s.e];
    }
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const bursts = [];
  if (set === 'smash' && t < EV.smash + 1) bursts.push([EV.smash, V3(STAND_X + 0.55, 0.05, HZ), 1.6]);
  if (set === 'jump' && t >= EV.jump) bursts.push([EV.jump, V3(FRAME_X, 1.3, HZ), 1.3]);
  if (set === 'stage' && t >= EV.final) bursts.push([EV.final, chest.clone(), 1.5]);
  const g = kin(t);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 220 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.4 + 2.6 * s.a) * b[2], th = s.b * Math.PI * 2, el = 0.15 + s.c * 1.2;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.6;
      if (y > 0.01 && dt < 0.4 + 0.6 * s.d) o = [x, y, zz, i % 2 ? [0.6, 1, 1] : [1, 0.5 + 0.3 * s.e, 0.1], 1.2 * (1 - dt / (0.4 + 0.6 * s.d)), 0.012 + 0.016 * s.e];
    } else if (i >= 220 && i < 340 && g > 0.02 && A.alpha > 0 && !FLAT[set]) {
      const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
      o = [chest.x + Math.cos(a2) * (0.1 + 0.45 * ph), chest.y - 0.35 + s.c * 0.8 + ph * 0.7, chest.z + 0.1 + Math.sin(a2) * 0.15, [1, 0.55 + 0.3 * s.d, 0.05], g * 0.9 * Math.sin(Math.PI * ph), 0.006 + 0.008 * s.d];
    } else if (i >= 340 && set === 'sun') {
      const ph = (t * (0.06 + 0.06 * s.e) + s.a) % 1;
      o = [cx - 6 + s.b * 12 + ph * 2, 0.2 + s.c * 4, -5 + s.d * 5, [1, 0.8, 0.45], 0.7 * Math.sin(Math.PI * ph), 0.014 + 0.02 * s.e];
    } else if (i >= 340 && set === 'stage') {
      const ph = (t * (0.15 + 0.1 * s.e) + s.a) % 1;
      o = [STAGE_C - 5 + s.b * 10, 7 - ph * 7, -2.5 + s.c * 3.5, [[1, 0.37, 0], [1, 0, 0.43], [0, 0.9, 1], [1, 0.76, 0]][i % 4], 0.8 * Math.sin(Math.PI * ph) * (t > EV.final - 0.2 ? 1 : 0.35), 0.016 + 0.014 * s.e];
    }
    if (!o) goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else goldPts.set(i, ...o);
  }
  goldPts.done();
}
// ------------------------------------------------------------------ 2D: tipografía póster (@liesyoutell2): sans ultra negra en bloques que golpean, serif itálica para las excusas
const SANS = '"Inter Display", "Inter", sans-serif', SERIF = '"Liberation Serif", "FreeSerif", serif';
const GRAIN = (() => { const [c, g] = canvas(W, H), r = mulberry32(9); for (let i = 0; i < 60000; i++) { const v = r() < 0.5 ? '10,10,12' : '255,255,255'; g.fillStyle = `rgba(${v},${0.05 + r() * 0.12})`; g.fillRect(r() * W, r() * H, 1 + r() * 2.5, 1 + r() * 2.5); } for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(10,10,12,${0.03 + r() * 0.05})`; g.lineWidth = 1; g.beginPath(); const x = r() * W; g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 60, H); g.stroke(); } return c; })();
function grain(a = 1) { ctx.save(); ctx.globalAlpha = a; ctx.drawImage(GRAIN, 0, 0); ctx.restore(); }
function halftone(cx, cy, R, rgb, a) { ctx.save(); ctx.fillStyle = `rgba(${rgb},${a})`; for (let y = cy - R; y < cy + R; y += 26) for (let x = cx - R; x < cx + R; x += 26) { const d = Math.hypot(x - cx, y - cy) / R; if (d > 1) continue; ctx.beginPath(); ctx.arc(x, y, 10 * (1 - d), 0, 7); ctx.fill(); } ctx.restore(); }
function halo(x, y, r, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${Math.min(1, a)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function vignette(a, rgb = '2,2,4') { const rg = ctx.createRadialGradient(W / 2, H * 0.5, W * 0.42, W / 2, H * 0.5, H * 0.72); rg.addColorStop(0, `rgba(${rgb},0)`); rg.addColorStop(1, `rgba(${rgb},${a})`); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H); }
const jit = (fr, k, a) => (mulberry32(fr * 131 + k * 17)() - 0.5) * 2 * a;
// rectángulos ocupados: cabezas (regla 12) y piezas gráficas
let HEADS = [], RESERVED = [];
const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
function headRect(J) { if (!J) return; const c = S(J.world(J.head)), tp = S(J.world([J.head[0], J.head[1] - J.hr])); const r = Math.max(30, Math.abs(c[1] - tp[1])) + 34; HEADS.push([c[0] - r, c[1] - r, c[0] + r, c[1] + r]); }
function stickHead(J) { const r = J.hr + 40; HEADS.push([J.head[0] - r, J.head[1] - r, J.head[0] + r, J.head[1] + r]); }

// ------------------------------------------------------------------ los pósters a pantalla completa
const INK_FIG = (color, ink, mood, seed = 5) => ({ color, back: lerpC(color, ink, 0.25), ink, glow: 'none', seed, clean: false });
function figure2D(hip, k, pose, fs, st, mood, fr) {
  return drawStick(hip, k, pose, { seed: st.seed + fr * 7, facing: fs, anchorHip: true, color: st.color, back: st.back, ink: st.ink, glow: 'none', post: face({ ink: st.ink, ...(MOOD[mood] || {}) }) });
}
function shockRings(x, y, t, t0, col, n = 4, dir = 1, spread = 1.1) {
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const ph = ((t - t0) * 1.4 + i / n) % 1, R = 60 + ph * 900; ctx.strokeStyle = col; ctx.globalAlpha = (1 - ph) * 0.9; ctx.lineWidth = 26 * (1 - ph) + 6; ctx.beginPath(); ctx.arc(x, y, R, dir > 0 ? -spread / 2 : Math.PI - spread / 2, dir > 0 ? spread / 2 : Math.PI + spread / 2); ctx.stroke(); }
  ctx.restore();
}
// ------------------------------------------------------------------ insignias [ ... ] inclinadas ±2° con microvibración
function badge(txt, x, y, rot, crossed, t0, t, fr, sc = 1) {
  const a = prog(t, t0, t0 + 0.05); if (a <= 0) return null;
  const pop = 1 + 0.4 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.translate(x + jit(fr, 3, 2.5), y + jit(fr, 4, 2.5)); ctx.rotate(rot + jit(fr, 5, 0.006)); ctx.scale(pop * sc, pop * sc); ctx.globalAlpha = a;
  ctx.font = `900 58px ${SANS}`; ctx.letterSpacing = '3px'; const w = ctx.measureText(txt).width + 60, h = 96;
  if (crossed) { ctx.strokeStyle = PK.mag; ctx.lineWidth = 9; ctx.strokeRect(-w / 2, -h / 2, w, h); ctx.fillStyle = PK.mag; }
  else { ctx.fillStyle = PK.coal; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = PK.cream; ctx.lineWidth = 4; ctx.strokeRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18); ctx.fillStyle = PK.cream; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 4);
  if (false && crossed) { const u = easeOut(prog(t, t0 + 0.15, t0 + 0.35)); ctx.strokeStyle = PK.red; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-w / 2 - 10, 18); ctx.lineTo(-w / 2 - 10 + (w + 20) * u, -14); ctx.stroke(); }
  ctx.restore();
  return [x - w / 2 * sc, y - h / 2 * sc, x + w / 2 * sc, y + h / 2 * sc];
}
// ------------------------------------------------------------------ los pósters a pantalla completa (E02)
function phoneShape(x, y, w, h, rot, feedT, glow = PK.cyan) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.shadowColor = glow; ctx.shadowBlur = 50; ctx.fillStyle = PK.coal; rrect(ctx, -w / 2, -h / 2, w, h, w * 0.12); ctx.fill(); ctx.shadowBlur = 0;
  ctx.save(); rrect(ctx, -w / 2 + w * 0.06, -h / 2 + w * 0.06, w * 0.88, h - w * 0.12, w * 0.08); ctx.clip();
  ctx.fillStyle = '#05060a'; ctx.fillRect(-w / 2, -h / 2, w, h);
  const cols = [PK.cyan, PK.mag, '#7a5cff', PK.yellow, PK.fire], bh = h * 0.24, off = (feedT * h * 0.6) % bh;
  for (let k = -1; k < 6; k++) { ctx.fillStyle = cols[(k + 7 + Math.floor(feedT * 0.6 * h / bh)) % 5]; rrect(ctx, -w * 0.38, -h / 2 + k * bh - off + bh * 0.1, w * 0.76, bh * 0.8, 10); ctx.fill(); }
  ctx.restore(); ctx.restore();
}
function poster(t, set, fr) {
  ctx.save();
  const t0 = T[{ eye: 'END', flip1: 'FLIP1', flip2: 'FLIP2', ticket: 'TICKET', burn: 'BURN', fist: 'FIST', f3a: 'F3A', f3b: 'F3B', f3c: 'F3C' }[set]] || 0;
  const shk = (set === 'flip1' || set === 'burn' ? 14 : set.startsWith('f3') ? 10 : 3) * Math.exp(-(t - (set === 'eye' ? 0 : t0)) * 2.5) + (set === 'flip1' ? 4 : 0);
  ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'eye') {
    // plano detalle del ojo: el feed se desliza reflejado dentro de la pupila; al final, zoom-out rápido
    ctx.fillStyle = PK.coal; ctx.fillRect(-40, -40, W + 80, H + 80);
    const z = 1.25 - 0.25 * easeIn(prog(t, 1.9, 2.6)) + 0.06 * prog(t, 0, 1.9), cx = 540, cy = 1080;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(z, z);
    const w = 470, h = 210; ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.moveTo(-w, 0); ctx.quadraticCurveTo(0, -h * 1.9, w, 0); ctx.quadraticCurveTo(0, h * 1.9, -w, 0); ctx.fill();
    ctx.strokeStyle = PK.cream; ctx.lineWidth = 12; ctx.lineCap = 'round'; for (let k = -4; k <= 4; k++) { const a = k * 0.2; ctx.beginPath(); ctx.moveTo(Math.sin(a) * w * 0.85, -h * 0.98 + Math.abs(k) * 22); ctx.lineTo(Math.sin(a) * w * 1.05, -h * 1.4 + Math.abs(k) * 30); ctx.stroke(); }
    ctx.save(); ctx.beginPath(); ctx.moveTo(-w, 0); ctx.quadraticCurveTo(0, -h * 1.9, w, 0); ctx.quadraticCurveTo(0, h * 1.9, -w, 0); ctx.clip();
    ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.arc(0, 0, 250, 0, 7); ctx.fill(); ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(0, 0, 205, 0, 7); ctx.fill();
    phoneShape(0, 0, 190, 330, 0, t * 1.4);
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(-120, -120, 36, 22, -0.6, 0, 7); ctx.fill();
    ctx.restore();
    ctx.restore();
    halo(cx, cy, 520, '0,229,255', 0.18);
    HEADS.push([cx - 480 * z, cy - 330 * z, cx + 480 * z, cy + 330 * z]);
    badge('[ 03:00 HRS SCROLL ]', 540, H - SAFE.bottom - 120, -0.035, false, 0.9, t, fr);
  } else if (set === 'flip1') {
    // ¡TE ESTÁN DOMESTICANDO!: magenta, el stickman atado con una correa digital que sale del teléfono gigante
    ctx.fillStyle = PK.mag; ctx.fillRect(-40, -40, W + 80, H + 80); halftone(0, H, 640, '7,8,13', 0.16);
    const px = 800, py = 1150; phoneShape(px, py, 330, 620, -0.12, t * 1.6);
    const J = figure2D([300, 1330], 2.3, breathe(PS.leash, t, 0.8), 1, { color: PK.cream, back: '#d8cfc4', ink: PK.coal, seed: 5 }, 'hurt', fr);
    const nk = [J.neck[0] + 6, J.neck[1] + 10], pull = Math.sin(t * 9) * 12;
    ctx.strokeStyle = PK.coal; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px - 120, py - 80); ctx.quadraticCurveTo((px + nk[0]) / 2, nk[1] + 60 + pull, nk[0], nk[1]); ctx.stroke();
    ctx.strokeStyle = PK.cyan; ctx.lineWidth = 5; ctx.shadowColor = PK.cyan; ctx.shadowBlur = 20; ctx.beginPath(); ctx.moveTo(px - 120, py - 80); ctx.quadraticCurveTo((px + nk[0]) / 2, nk[1] + 60 + pull, nk[0], nk[1]); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.ellipse(nk[0], nk[1], 34, 14, -0.2, 0, 7); ctx.fill(); ctx.fillStyle = PK.cyan; ctx.fillRect(nk[0] - 8, nk[1] - 4, 16, 8);
    stickHead(J); RESERVED.push([px - 190, py - 340, px + 190, py + 340]);
  } else if (set === 'flip2') {
    // la balanza: el trofeo dorado de los SUEÑOS sale volando y la tarjeta magenta [ 00:15 ] la desploma
    ctx.fillStyle = PK.cream; ctx.fillRect(-40, -40, W + 80, H + 80); halftone(W, 0, 520, '255,0,110', 0.1);
    const out = smooth(prog(t, EV.suenos - 0.05, EV.suenos + 0.35)), card = easeIn(prog(t, EV.segundos - 0.35, EV.segundos)), tilt = 0.34 * smooth(prog(t, EV.segundos, EV.segundos + 0.25)) - 0.06 * out * (1 - card) + 0.04 * Math.sin(t * 30) * pulse(t, EV.segundos, 0.2);
    const cx = 540, cy = 1060, L = 330;
    ctx.fillStyle = PK.coal; ctx.fillRect(cx - 14, cy, 28, 420); ctx.fillRect(cx - 150, cy + 410, 300, 30); ctx.beginPath(); ctx.moveTo(cx - 40, cy); ctx.lineTo(cx + 40, cy); ctx.lineTo(cx, cy - 50); ctx.fill();
    ctx.save(); ctx.translate(cx, cy - 40); ctx.rotate(tilt); ctx.fillStyle = PK.coal; ctx.fillRect(-L, -10, 2 * L, 20); ctx.restore();
    const pan = (s) => { const ex = cx + s * L * Math.cos(tilt), ey = cy - 40 + s * L * Math.sin(tilt); ctx.strokeStyle = PK.coal; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - 90, ey + 150); ctx.moveTo(ex, ey); ctx.lineTo(ex + 90, ey + 150); ctx.stroke(); ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.ellipse(ex, ey + 152, 120, 22, 0, 0, Math.PI); ctx.fill(); return [ex, ey + 150]; };
    const pl = pan(-1), pr = pan(1);
    // trofeo
    const tx = pl[0] - 260 * out, ty = pl[1] - 120 - 520 * out + 900 * out * out;
    ctx.save(); ctx.translate(tx, ty); ctx.rotate(-1.4 * out); ctx.fillStyle = PK.gold; ctx.strokeStyle = PK.coal; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-70, -110); ctx.lineTo(70, -110); ctx.quadraticCurveTo(70, 0, 0, 20); ctx.quadraticCurveTo(-70, 0, -70, -110); ctx.fill(); ctx.stroke();
    ctx.fillRect(-14, 20, 28, 50); ctx.fillRect(-55, 70, 110, 28); ctx.strokeRect(-55, 70, 110, 28);
    ctx.beginPath(); ctx.arc(-80, -70, 26, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke(); ctx.beginPath(); ctx.arc(80, -70, 26, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
    ctx.fillStyle = PK.coal; ctx.font = `900 30px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText('SUEÑOS', 0, 92); ctx.restore();
    // tarjeta [00:15]
    if (card > 0) { const cy2 = pr[1] - 100 - 700 * (1 - card); ctx.save(); ctx.translate(pr[0], cy2); ctx.rotate(0.08 + tilt); ctx.fillStyle = PK.mag; ctx.fillRect(-120, -80, 240, 160); ctx.fillStyle = PK.cream; ctx.font = `900 76px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('00:15', 0, 4); ctx.restore(); }
    RESERVED.push([cx - L - 160, cy - 600, cx + L + 160, cy + 460]);
    if (t >= EV.segundos) badge('[ 15 SEGUNDOS ]', 540, cy + 560, 0.035, false, EV.segundos, t, fr);
  } else if (set === 'ticket' || set === 'burn') {
    // la máquina de excusas imprime «No tengo tiempo.»; en negro, el ticket arde
    const burn = set === 'burn';
    ctx.fillStyle = burn ? PK.coal : PK.cream; ctx.fillRect(-40, -40, W + 80, H + 80); if (!burn) halftone(0, 0, 480, '7,8,13', 0.08);
    const mx = 540, my = 1330, pr = burn ? 1 : easeOut(prog(t, T.TICKET + 0.1, T.TICKET + 1.6)), bu = burn ? smooth(prog(t, T.BURN, T.BURN + 2.4)) : 0;
    const tw = 500, th = 430 * pr, ty = my - 70 - th;
    if (bu < 1) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, ty - 50, W, th * (1 - bu) + 50 + 5); ctx.clip();
      ctx.save(); ctx.translate(mx, ty + th / 2); ctx.rotate(-0.015); ctx.fillStyle = '#fffdf8'; ctx.fillRect(-tw / 2, -th / 2, tw, th);
      ctx.strokeStyle = 'rgba(7,8,13,0.5)'; ctx.lineWidth = 4; for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.moveTo(-tw * 0.32, th / 2 - 110 - k * 40); ctx.lineTo(tw * 0.3 - k * 60, th / 2 - 110 - k * 40); ctx.stroke(); }
      ctx.fillStyle = PK.coal; ctx.font = `italic 700 62px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('«No tengo tiempo.»', 0, -th / 2 + 90); ctx.restore();
      ctx.restore();
      if (bu > 0) {
        const fy = ty + th * (1 - bu);
        for (let k = 0; k < 14; k++) { const x = mx - tw / 2 + k * tw / 13, h = 90 + 60 * Math.sin(t * 13 + k * 1.7); const g = ctx.createLinearGradient(0, fy, 0, fy - h); g.addColorStop(0, PK.gold); g.addColorStop(0.4, PK.fire); g.addColorStop(1, 'rgba(255,0,110,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 30, fy + 10); ctx.quadraticCurveTo(x + 20 * Math.sin(t * 9 + k), fy - h * 0.6, x, fy - h); ctx.quadraticCurveTo(x + 30, fy - h * 0.4, x + 30, fy + 10); ctx.fill(); }
        halo(mx, fy, 520, '255,94,0', 0.5); halo(mx, fy - 60, 300, '255,0,110', 0.3);
      }
    }
    if (!burn || bu < 0.6) { ctx.save(); ctx.globalAlpha = 1 - smooth(prog(bu, 0.3, 0.6)); ctx.fillStyle = burn ? '#1a1b22' : PK.coal; rrect(ctx, mx - 330, my - 90, 660, 230, 30); ctx.fill(); ctx.fillStyle = '#05060a'; ctx.fillRect(mx - 270, my - 82, 540, 22); ctx.fillStyle = PK.cream; ctx.font = `900 46px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText('EXCUSAS', mx, my + 60); ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.arc(mx + 270, my + 60, 14, 0, 7); ctx.fill(); ctx.restore(); }
    if (!burn && t >= EV.tiempo - 0.3) { badge('[ EXCUSAS ]', mx + 110, ty - 80, -0.12, true, EV.tiempo - 0.3, t, fr, 1.2); }
    if (burn) { for (let k = 0; k < 40; k++) { const r = mulberry32(k), ph = (t * (0.3 + 0.4 * r()) + r()) % 1; ctx.fillStyle = k % 3 ? PK.fire : PK.mag; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.arc(mx - 300 + r() * 600 + 30 * Math.sin(t * 3 + k), my - 100 - ph * 900, 4 + 4 * r(), 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
    RESERVED.push([mx - 340, Math.min(ty, my - 520) - 40, mx + 340, my + 150]);
  } else if (set === 'fist') {
    // silencio: plano detalle del puño que se cierra sobre el cable cian; se encienden las venas kintsugi naranjas
    ctx.fillStyle = PK.coal; ctx.fillRect(-40, -40, W + 80, H + 80);
    const cl = smooth(prog(t, T.FIST + 0.05, T.FIST + 0.3)), vein = smooth(prog(t, T.FIST + 0.15, T.SMASH));
    ctx.save(); ctx.lineCap = 'round'; ctx.shadowColor = PK.cyan; ctx.shadowBlur = 50; ctx.strokeStyle = 'rgba(0,229,255,0.5)'; ctx.lineWidth = 70; ctx.beginPath(); ctx.moveTo(-40, 1180); ctx.bezierCurveTo(300, 1120, 700, 1240, W + 40, 1160); ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = '#bff8ff'; ctx.lineWidth = 26; ctx.stroke(); ctx.restore();
    const fx = 560, fy = 1170, ax = 40, ay = 1900;
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = PK.coal; ctx.lineWidth = 240; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(fx - 60, fy + 70); ctx.stroke(); ctx.strokeStyle = PK.cream; ctx.lineWidth = 200; ctx.stroke();
    // venas: grietas que se llenan de naranja y oro desde la muñeca
    const r = mulberry32(5); ctx.shadowColor = PK.fire; ctx.shadowBlur = 30 * vein; ctx.lineWidth = 10;
    for (let k = 0; k < 4; k++) { let x = fx - 80, y = fy + 120 + k * 10; ctx.strokeStyle = lerpC('#3a2a20', k % 2 ? PK.gold : PK.fire, vein); ctx.beginPath(); ctx.moveTo(x, y); const n = Math.floor(2 + 6 * vein); for (let i = 0; i < n; i++) { x -= 60 + r() * 30; y += 90 + r() * 40; x += (r() - 0.5) * 50 + (k - 1.5) * 18; ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.restore();
    // la mano: dedos abiertos que se cierran en puño
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(-0.2);
    ctx.fillStyle = PK.cream; ctx.strokeStyle = PK.coal; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.arc(0, 0, 150, 0, 7); ctx.fill(); ctx.stroke();
    for (let k = 0; k < 4; k++) { const a = -1.9 + k * 0.42, L = lerp(190, 60, cl); ctx.lineCap = 'round'; ctx.strokeStyle = PK.coal; ctx.lineWidth = 84; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 90, Math.sin(a) * 90); ctx.lineTo(Math.cos(a) * (90 + L), Math.sin(a) * (90 + L) + 60 * cl); ctx.stroke(); ctx.strokeStyle = PK.cream; ctx.lineWidth = 50; ctx.stroke(); }
    ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-60 + k * 50, -80 * cl); ctx.lineTo(-50 + k * 50, -20 * cl); ctx.stroke(); }
    ctx.restore();
    if (vein > 0.05) { halo(fx - 120, fy + 220, 400, '255,94,0', 0.35 * vein); }
    halo(fx, fy, 380, '0,229,255', 0.25);
    HEADS.push([fx - 260, fy - 300, fx + 260, fy + 260]);
  } else {
    // los tres pósters rápidos: SUDOR REAL (crema), GOLPES REALES (magenta), RESULTADOS REALES (naranja)
    const bg = set === 'f3a' ? PK.cream : set === 'f3b' ? PK.mag : PK.fire;
    ctx.fillStyle = bg; ctx.fillRect(-40, -40, W + 80, H + 80); halftone(set === 'f3b' ? 0 : W, set === 'f3c' ? 0 : H, 560, '7,8,13', 0.12);
    const ink = { color: PK.cream, back: '#d8cfc4', ink: PK.coal, seed: 9 };
    let J;
    if (set === 'f3a') {
      ctx.strokeStyle = PK.coal; ctx.lineWidth = 10; ctx.lineCap = 'round'; for (let k = 0; k < 8; k++) { const y = 1000 + k * 70, o = ((t * 2200 + k * 330) % 1400); ctx.beginPath(); ctx.moveTo(W - o, y); ctx.lineTo(W - o + 160, y); ctx.stroke(); }
      const ph = t * 9, p = { ...PS.sprint, th_l: -40 * Math.cos(ph) + 15, th_r: 40 * Math.cos(ph) + 15, sh_l: -60 * Math.max(0, Math.sin(ph)) - 10, sh_r: -60 * Math.max(0, -Math.sin(ph)) - 10, ua_l: -60 * Math.cos(ph), ua_r: 60 * Math.cos(ph) };
      J = figure2D([470, 1270 - 20 * Math.abs(Math.sin(ph))], 2.5, p, 1, ink, 'fierce', fr);
      for (let k = 0; k < 5; k++) { const r = mulberry32(k + fr * 3), x = J.head[0] - 60 - r() * 80, y = J.head[1] - 20 + r() * 100; ctx.fillStyle = '#4ac8ff'; ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.quadraticCurveTo(x + 14, y + 6, x, y + 10); ctx.quadraticCurveTo(x - 14, y + 6, x, y - 18); ctx.fill(); }
      ctx.fillStyle = PK.coal; ctx.fillRect(0, 1640, W, 10);
    } else if (set === 'f3b') {
      const hitT = T.F3B + 0.3, sw = 0.25 * Math.sin(Math.PI * clamp((t - hitT) / 0.8)) * Math.exp(-(t - hitT) * 1.5) * (t > hitT ? 1 : 0);
      ctx.save(); ctx.translate(780, 560); ctx.rotate(-sw); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 320); ctx.stroke(); ctx.fillStyle = PK.coal; rrect(ctx, -110, 320, 220, 560, 80); ctx.fill(); ctx.fillStyle = PK.yellow; ctx.fillRect(-110, 520, 220, 40); ctx.restore();
      const pz = smooth(prog(t, hitT - 0.18, hitT)) * (1 - smooth(prog(t, hitT + 0.15, hitT + 0.4)));
      J = figure2D([360, 1300], 2.4, mix(breathe(PS.guard || PS.stand, t, 0.6), PS.punchB, pz), 1, ink, 'fierce', fr);
      if (t > hitT && t < hitT + 0.35) { ctx.save(); ctx.translate(660, 1000); ctx.fillStyle = PK.yellow; ctx.beginPath(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, rr = k % 2 ? 60 : 150; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.fill(); ctx.restore(); }
      ctx.fillStyle = PK.coal; ctx.fillRect(0, 1640, W, 10);
    } else {
      const up = easeOut(prog(t, T.F3C + 0.1, T.F3C + 0.6));
      const p = mix({ ...PS.lift, ua_l: 60, fa_l: 80, ua_r: 62, fa_r: 80, lean: 10 }, PS.lift, up);
      J = figure2D([540, 1300], 2.4, p, 1, ink, 'shout', fr);
      const by = lerp(J.neck[1] + 40, Math.min(J.ha_l[1], J.ha_r[1]), up), bx = (J.ha_l[0] + J.ha_r[0]) / 2;
      ctx.save(); ctx.shadowColor = PK.gold; ctx.shadowBlur = 40; ctx.fillStyle = PK.gold; ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.fillRect(bx - 400, by - 14, 800, 28); ctx.strokeRect(bx - 400, by - 14, 800, 28);
      for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) { const x = bx + s * (300 + k * 34); ctx.fillRect(x - 15, by - 120 + k * 20, 30, 240 - k * 40); ctx.strokeRect(x - 15, by - 120 + k * 20, 30, 240 - k * 40); } }
      ctx.restore();
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + t; ctx.strokeStyle = PK.gold; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(bx + Math.cos(a) * 470, by + Math.sin(a) * 200); ctx.lineTo(bx + Math.cos(a) * 520, by + Math.sin(a) * 230); ctx.stroke(); }
      ctx.fillStyle = PK.coal; ctx.fillRect(0, 1640, W, 10);
      RESERVED.push([bx - 420, by - 140, bx + 420, by + 140]);
    }
    stickHead(J);
  }
  ctx.restore();
  grain(set === 'eye' || set === 'burn' || set === 'fist' ? 0.5 : 1);
}
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { eye: 'black', flip1: 'mag', flip2: 'cream', ticket: 'cream', burn: 'black', fist: 'black', f3a: 'cream', f3b: 'mag', f3c: 'fire', sun: 'sun' };
function parseSub(text) {
  if (text.startsWith('~')) return { serif: true, words: [{ w: text.slice(1), c: 'base' }] };
  const out = []; let mode = null;
  for (const raw of text.split(' ')) {
    const lead = raw.match(/^[¡¿]*/)[0], rest = raw.slice(lead.length); let c = mode, w = raw;
    if (/^[*_^]/.test(rest)) { mode = { '*': 'mag', '_': 'cyan', '^': 'fire' }[rest[0]]; c = mode; }
    const trail = raw.match(/[.,?!]*$/)[0], core = raw.slice(0, raw.length - trail.length);
    w = raw.replace(/[*_^]/g, '');
    out.push({ w, c: c || 'base' });
    if (/[*_^]$/.test(core)) mode = null;
  }
  return { serif: false, words: out };
}
function subColors(bg) {
  if (bg === 'mag') return { base: PK.cream, mag: PK.coal, cyan: PK.yellow, fire: PK.yellow, shadow: 'rgba(7,8,13,0.3)' };
  if (bg === 'cream') return { base: PK.coal, mag: PK.mag, cyan: '#0090b0', fire: PK.fire, shadow: null };
  if (bg === 'fire') return { base: PK.cream, mag: PK.coal, cyan: PK.coal, fire: PK.coal, shadow: 'rgba(7,8,13,0.3)' };
  if (bg === 'sun') return { base: PK.cream, mag: PK.mag, cyan: PK.cyan, fire: PK.mag, shadow: 'rgba(7,8,13,0.9)' };
  return { base: PK.cream, mag: PK.mag, cyan: PK.cyan, fire: PK.fire, shadow: 'rgba(7,8,13,0.9)' };
}
let LAST_SUB = null;
function layoutSub(b) {
  const P = parseSub(b.text), maxW = W - SAFE.left - SAFE.right - 40;
  const one = !P.serif && P.words.length === 1, size = P.serif ? 96 : one ? (/DOMESTICANDO|TIEMPO|AGALLAS/.test(b.text) ? 150 : 170) : 118;
  ctx.save(); ctx.font = P.serif ? `italic 700 ${size}px ${SERIF}` : `900 ${size}px ${SANS}`; ctx.letterSpacing = P.serif ? '0px' : '-2px';
  const sp = ctx.measureText(' ').width, lines = [[]]; let lw = 0;
  for (const o of P.words) { o.wd = ctx.measureText(o.w).width; if (lines[lines.length - 1].length && lw + sp + o.wd > maxW) { lines.push([]); lw = 0; } lines[lines.length - 1].push(o); lw += (lw ? sp : 0) + o.wd; }
  ctx.restore();
  const widths = lines.map((L) => L.reduce((s, o) => s + o.wd, 0) + sp * (L.length - 1)), sc = Math.min(1, maxW / Math.max(...widths));
  const lh = size * (P.serif ? 1.1 : 0.98) * sc;
  return { P, lines, widths, sc, size, sp, lh, h: lh * lines.length, w: Math.max(...widths) * sc };
}
function pickZone(L, prefs, avoid) {
  const Z = { top: SAFE.top + 50, upper: 560, low: 1120, bottom: H - SAFE.bottom - 20 - L.h };
  for (const k of prefs) { const y = Z[k], r = [SAFE.left, y - 20, W - SAFE.right, y + L.h + 20]; if (!avoid.some((a) => hit(a, r))) return y; }
  return Z[prefs[0]];
}
function drawSub(t, set, fr) {
  const idx = SUBS.findIndex((s) => t >= s.t0 && t < s.t1); if (idx < 0) return null;
  const b = SUBS[idx];
  const L = layoutSub(b), bg = BG_OF[set] || 'dark', C = subColors(bg);
  const sh = shotAt(t).i, prefs = FLAT[set] ? ['top', 'upper', 'bottom'] : set === 'stage' ? ['bottom', 'low'] : sh % 2 ? ['bottom', 'top', 'low', 'upper'] : ['top', 'bottom', 'upper', 'low'];
  const y = pickZone(L, prefs, [...HEADS, ...RESERVED]);
  const pop = 1 + 0.42 * (1 - easeOut(prog(t, b.t0, b.t0 + 0.1))), a = prog(t, b.t0, b.t0 + 0.035), rot = (idx % 2 ? -1 : 1) * 0.012;
  const x0 = SAFE.left + 20, cx = x0 + L.w / 2, cy = y + L.h / 2, sj = 5 * (1 - prog(t, b.t0, b.t0 + 0.16));
  ctx.save(); ctx.translate(cx + jit(fr, 20, sj), cy + jit(fr, 21, sj)); ctx.rotate(rot); ctx.scale(pop, pop); ctx.translate(-cx, -cy); ctx.globalAlpha = a;
  ctx.font = L.P.serif ? `italic 700 ${L.size}px ${SERIF}` : `900 ${L.size}px ${SANS}`; ctx.letterSpacing = L.P.serif ? '0px' : '-2px'; ctx.textBaseline = 'alphabetic';
  L.lines.forEach((line, i) => {
    let x = x0; const by = y + L.lh * (i + 0.8);
    ctx.save(); ctx.translate(x0, by); ctx.scale(L.sc, L.sc); ctx.translate(-x0, -by);
    for (const o of line) {
      const c = C[o.c] || C.base;
      if (C.shadow) { ctx.fillStyle = C.shadow; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 24; ctx.fillText(o.w, x + 7, by + 7); ctx.shadowBlur = 0; }
      ctx.fillStyle = c; ctx.fillText(o.w, x, by); x += o.wd + L.sp;
    }
    ctx.restore();
  });
  ctx.restore();
  return [SAFE.left, y - 20, W - SAFE.right, y + L.h + 20];
}
// ------------------------------------------------------------------ el cierre: DEJA DE MIRAR / SÉ EL ESPECTÁCULO
function finalTitle(t, fr) {
  const t0 = SUBS[SUBS.length - 1].t1; if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 330); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 150px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s = Math.min(1, 830 / ctx.measureText('DEJA DE MIRAR').width); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(7,8,13,0.85)'; ctx.fillText('DEJA DE MIRAR', 8, 8); ctx.fillStyle = '#ffffff'; ctx.fillText('DEJA DE MIRAR', 0, 0);
  ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 500); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.cream; ctx.fillRect(-415, -70, 830, 140);
  ctx.font = `900 92px ${SANS}`; ctx.letterSpacing = '-1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 790 / ctx.measureText('SÉ EL ESPECTÁCULO').width); ctx.scale(s2, s2);
  const w1 = ctx.measureText('SÉ EL ').width, w2 = ctx.measureText('ESPECTÁCULO').width, x0 = -(w1 + w2) / 2;
  ctx.textAlign = 'left'; ctx.fillStyle = PK.coal; ctx.fillText('SÉ EL ', x0, 6); ctx.fillStyle = PK.fire; ctx.fillText('ESPECTÁCULO', x0 + w1, 6);
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { room: '#e8f4ff', phone: '#e4f4ff', smash: '#fff0e8', jump: '#f0f8ff', sun: '#fff0e0', stage: '#fff0f4' };
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const set = setAt(t);
  HEADS = []; RESERVED = [];
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  if (FLAT[set]) {
    poster(t, set, fr);
  } else {
    const A = heroAt(tq, set);
    applyCam(t, set, A);
    setLights(t, set, A);
    drawSky(t, set);
    PL.forEach((p) => { p.m.visible = false; });
    updateWorld(t, set);
    const J = A.alpha > 0 ? drawActor(PL[0], A, tq, fr, heroStyle(set, A, t)) : null;
    let WJ = [];
    particles(t, set, A, J);
    renderer.setViewport(0, 0, W, H);
    renderer.render(scene, camera);
    ctx.drawImage(glCanvas, 0, 0);
    if (J) headRect(J);
    const hl = [];
    if (J) { const ch = S(J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2])); const g = kin(t); hl.push([ch[0], ch[1], 160 + 200 * g, '255,120,0', 0.05 + 0.25 * g]); if (A.phone) { const hp = S(J.world(J.ha_r)); hl.push([hp[0], hp[1], 260, '0,229,255', 0.35]); } }
    if (set === 'phone' || (set === 'smash' && t < EV.suelta + 1.1)) { const p = S(PHONE_P); hl.push([p[0], p[1], 900, '0,229,255', 0.3]); }
    if (set === 'smash') { const p = S(V3(STAND_X + 0.55, 0.1, HZ)); hl.push([p[0], p[1], 800, '255,94,0', 0.9 * pulse(t, EV.smash, 0.25)], [p[0], p[1], 500, '0,229,255', 0.7 * pulse(t, EV.smash, 0.15)]); }
    if (set === 'jump') { const p = S(V3(FRAME_X, 1.3, HZ)); hl.push([p[0], p[1], 700, '0,229,255', 0.35 + 0.6 * pulse(t, EV.jump, 0.2)]); }
    if (set === 'sun' && SUN.visible) { const p = S(SUN.position); if (p[2] < 1) hl.push([p[0], p[1], 1100, '255,150,60', 0.55]); }
    if (set === 'stage') { const p = S(V3(STAGE_C, STAGE_Y + 1, -0.4)); hl.push([p[0], p[1], 700, '255,160,60', 0.25 + 0.5 * pulse(t, EV.final, 0.5)]); }
    for (const h of hl) halo(...h);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set] || '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    vignette(set === 'sun' ? 0.35 : 0.6);
    grain(0.35);
  }
  // destello de luz al cruzar la pantalla (cian -> fuego)
  const jf = Math.round(EV.jump * FPS);
  if (frame >= jf && frame < jf + 3) { ctx.fillStyle = `rgba(190,248,255,${[0.9, 0.7, 0.4][frame - jf]})`; ctx.fillRect(0, 0, W, H); }
  const sf = Math.round(T.SUN * FPS);
  if (frame >= sf && frame < sf + 3) { ctx.fillStyle = `rgba(255,160,60,${[0.8, 0.5, 0.25][frame - sf]})`; ctx.fillRect(0, 0, W, H); }
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return SAFE.top + 70; };
  if (set === 'room' && t < 5.63) badge('[ 03:00 HRS SCROLL ]', 520, bY(60), 0.035, false, T.ROOM + 0.2, t, fr);
  if (set === 'room' && t >= EV.pausa - 3.4 && HEADS.length) { const h = HEADS[0], blink = Math.floor(t * 4) % 2 ? 1 : 0.55; ctx.save(); ctx.globalAlpha = blink; const by = Math.max(SAFE.top + 60, h[1] - 90); badge('[ ❚❚ EN PAUSA ]', Math.min(W - SAFE.right - 260, Math.max(SAFE.left + 260, (h[0] + h[2]) / 2)), by, -0.03, false, EV.pausa - 3.4, t, fr); ctx.restore(); }
  if (set === 'phone' && t >= EV.vidrio - 0.3) badge('[ 6" ]', 520, bY(60), -0.035, false, EV.vidrio - 0.3, t, fr);
  finalTitle(t, fr);
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom);
    ctx.strokeStyle = 'rgba(255,0,255,0.8)'; for (const h of HEADS) ctx.strokeRect(h[0], h[1], h[2] - h[0], h[3] - h[1]); ctx.restore();
  }
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SUBS = TL.subs; T.END = TL.duration;
  SUBS[SUBS.length - 1].t1 = Math.min(SUBS[SUBS.length - 1].t1, EV.final - 0.05);
  buildPlans();
  for (const f of [`900 50px ${SANS}`, `italic 700 50px ${SERIF}`, `800 50px ${FONT}`]) await document.fonts.load(f);
  return { ok: 1 };
};
window.__dbg = () => ({ PL, camera, heroAt, scene, THREE, V3, EV, SUBS });
window.__ready = true;
