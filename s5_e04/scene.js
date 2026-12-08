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
const SX = 0;                                   // el interior del reloj de arena y, al otro lado del cristal, la plataforma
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

// ------------------------------------------------------------------ paleta T5 punk (E04: afiche suizo de alarma)
// claves de color del póster: mag = rojo alarma, fire = amarillo peligro, cyan = azul cobalto
const PK = { coal: '#090A0E', mag: '#FF1E27', fire: '#FFE600', cyan: '#1E5BFF', cream: '#F4EFEA', gold: '#FFC300', yellow: '#FFE600' };
// ------------------------------------------------------------------ el reloj de arena monumental: cristal cobalto, acero amarillo, engranajes y una avalancha de calendario
const HG_G = new THREE.Group(); scene.add(HG_G);
const WX = SX + 3.0, R_HG = 7.5, CX = WX - R_HG, CZ = 0, HX = WX - 2.3, HZ = 0;
const SHARDS = [], SHEETS = [], GEARS = [], TILES = [];
let CRACK1 = null, CRACK2 = null, MOUND = null, SANDFALL = null, FLOOR_T = null;
{
  // arena gris del fondo del reloj (la textura se desliza en la carrera)
  FLOOR_T = (() => { const [c, g] = canvas(512, 512), r = mulberry32(3); g.fillStyle = '#6a6a70'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 14000; i++) { const v = r(); g.fillStyle = `rgba(${v < 0.5 ? '40,40,46' : '170,170,180'},${0.15 + r() * 0.25})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
    g.strokeStyle = 'rgba(40,40,48,0.25)'; g.lineWidth = 3; for (let y = 0; y < 512; y += 40) { g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + 6 * Math.sin(x * 0.05 + y)); g.stroke(); }
    return cvTex(c, [10, 10]); })();
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R_HG + 0.3, 48), stdM('#ffffff', { map: FLOOR_T, roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.position.set(CX, 0.002, CZ); HG_G.add(floor);
  // dunas de arena contra el cristal
  const r = mulberry32(17), sandM = stdM('#76767e', { map: FLOOR_T, roughness: 1 });
  for (let k = 0; k < 9; k++) { const a = Math.PI * (0.55 + k * 0.11), d = R_HG - 0.9, m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), sandM); m.scale.set(1.2 + r(), 0.5 + r() * 0.9, 1.2 + r()); m.position.set(CX + Math.cos(a) * d, 0, CZ + Math.sin(a) * d * 0.9 - 0.4); HG_G.add(m); }
  // el cristal: 16 facetas cobalto, costillas de acero amarillo y aros
  const N = 16, glassM = new THREE.MeshStandardMaterial({ color: col('#2a5cff'), transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false });
  const steel = stdM('#ffd400', { metalness: 0.7, roughness: 0.3 }), fw = 2 * R_HG * Math.tan(Math.PI / N);
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2;
    if (i !== 0) { const p = new THREE.Mesh(new THREE.PlaneGeometry(fw, 9), glassM); p.position.set(CX + Math.cos(a) * R_HG, 4.5, CZ + Math.sin(a) * R_HG); p.rotation.y = -a + Math.PI / 2; p.renderOrder = 2; HG_G.add(p); }
    const b = a + Math.PI / N, rr = R_HG / Math.cos(Math.PI / N); const rib = box(HG_G, steel, -0.09, 0.09, 0, 9, -0.09, 0.09); rib.position.set(CX + Math.cos(b) * rr, 4.5, CZ + Math.sin(b) * rr);
  }
  for (const y of [0.12, 4.2, 8.8]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(R_HG / Math.cos(Math.PI / N), 0.11, 8, 64), steel); ring.rotation.x = Math.PI / 2; ring.position.set(CX, y, CZ); HG_G.add(ring); }
  // la faceta del frente (+x) hecha de esquirlas triangulares: la que rompe
  const sM = new THREE.MeshStandardMaterial({ color: col('#3a6cff'), transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false });
  const nx = 6, ny = 12, cw = fw / nx, ch = 9 / ny, jit2 = (i, j) => { const q = mulberry32(i * 31 + j * 7); return [(i > 0 && i < nx ? (q() - 0.5) * cw * 0.6 : 0), (j > 0 && j < ny ? (q() - 0.5) * ch * 0.6 : 0)]; };
  const P = (i, j) => { const [dx, dy] = jit2(i, j); return [-fw / 2 + i * cw + dx, j * ch + dy]; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (const tri of [[P(i, j), P(i + 1, j), P(i + 1, j + 1)], [P(i, j), P(i + 1, j + 1), P(i, j + 1)]]) {
    const cxz = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tri.flatMap(([z, y]) => [0, y - cy, z - cxz])), 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, sM); m.position.set(WX, cy, CZ + cxz); m.renderOrder = 2; HG_G.add(m);
    const d = Math.hypot(cxz - HZ, cy - 1.3);
    SHARDS.push({ m, base: m.position.clone(), d, fly: d < 2.6, vx: 2 + r() * 5, vy: (cy - 1.1) * 1.4 + r() * 1.5, vz: (cxz - HZ) * (1.4 + r()), spin: V3(r() * 12, r() * 12, r() * 12), dist: 1.6 + r() * 3.4 });
  }
  // grietas en telaraña (dos fases: puñetazo «empieza mal» y «hazlo temblando»)
  const web = (seed, nR, nL) => { const [c, g] = canvas(1024, 1024), rr = mulberry32(seed); g.lineCap = 'round'; g.lineJoin = 'round';
    for (let k = 0; k < nR; k++) { let x = 512, y = 512, a = k / nR * Math.PI * 2 + rr() * 0.3; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < nL; s++) { a += (rr() - 0.5) * 0.4; const L = 30 + rr() * 40; x += Math.cos(a) * L; y += Math.sin(a) * L; g.lineTo(x, y); } for (const [w, cc] of [[16, 'rgba(255,230,0,0.4)'], [6, '#ffe600'], [2, '#ffffff']]) { g.strokeStyle = cc; g.lineWidth = w; g.stroke(); } }
    for (let ring = 1; ring <= Math.floor(nL / 2); ring++) { g.beginPath(); for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI * 2, R = ring * 70 + rr() * 20; g.lineTo(512 + Math.cos(a) * R, 512 + Math.sin(a) * R); } g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; g.stroke(); }
    return cvTex(c); };
  const crackPlane = (tex, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.rotation.y = -Math.PI / 2 + 0.85; m.position.set(WX - 0.03, 1.35, HZ + 0.05); m.renderOrder = 5; HG_G.add(m); return m; };
  CRACK1 = crackPlane(web(5, 7, 3), 2.0); CRACK2 = crackPlane(web(9, 16, 9), 5.4);
  // engranajes gigantes cobalto y amarillo al fondo
  const gearShape = (R, teeth, hole) => { const sh = new THREE.Shape(); for (let k = 0; k <= teeth * 4; k++) { const a = k / (teeth * 4) * Math.PI * 2, rr = (k % 4 < 2) ? R : R * 0.85; k ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); sh.holes.push(h); return sh; };
  [[CX - 1.2, 3.6, CZ - 4.2, 2.4, 20, PK.cyan, 0.25], [CX + 2.4, 2.2, CZ - 3.9, 1.5, 14, PK.yellow, -0.4], [CX - 3.6, 6.4, CZ - 3.2, 1.8, 16, PK.yellow, 0.33], [CX + 2.6, 6.6, CZ - 4.0, 2.0, 18, PK.cyan, -0.3]].forEach(([x, y, z, R, n, c, sp]) => {
    const g = new THREE.Mesh(new THREE.ExtrudeGeometry(gearShape(R, n, R * 0.25), { depth: 0.3, bevelEnabled: false }), stdM(c, { metalness: 0.6, roughness: 0.35 })); g.position.set(x, y, z); HG_G.add(g); GEARS.push({ g, sp });
    for (let k = 0; k < 4; k++) { const sk = box(HG_G, stdM('#1a1a20'), -0.05, 0.05, -R * 0.8, R * 0.8, 0.29, 0.35); g.add(sk); sk.position.set(0, 0, 0); sk.rotation.z = k * Math.PI / 4; }
  });
  // el cuello del reloj arriba y el chorro de arena que no para
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.35, R_HG, 3, 32, 1, true), glassM); neck.position.set(CX, 10.5, CZ); HG_G.add(neck);
  const sandT = (() => { const [c, g] = canvas(64, 512), rr = mulberry32(8); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(200,200,210,${rr()})`; g.fillRect(rr() * 64, rr() * 512, 2, 3 + rr() * 6); } return cvTex(c, [1, 3]); })();
  SANDFALL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 12, 16, 1, true), new THREE.MeshBasicMaterial({ map: sandT, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }));
  SANDFALL.position.set(CX - 0.6, 6, CZ - 1.4); HG_G.add(SANDFALL);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.1, 32), sandM); cone.position.set(CX - 0.6, 0.55, CZ - 1.4); HG_G.add(cone);
  // hojas gigantes del calendario: LUNES, 2024, 2025, 2026 ...
  const txt = ['LUNES', '2024', 'MAÑANA', '2025', 'LUNES', '2026', 'LUNES', '2024', '2025', 'MAÑANA', '2026', 'LUNES', '2025', '2024'];
  txt.forEach((s, i) => {
    const [c, g] = canvas(256, 320); g.fillStyle = PK.cream; g.fillRect(0, 0, 256, 320); g.fillStyle = i % 3 === 0 ? PK.mag : i % 3 === 1 ? PK.cyan : PK.coal; g.fillRect(0, 0, 256, 72);
    g.fillStyle = '#fff'; for (const x of [50, 128, 206]) { g.beginPath(); g.arc(x, 18, 9, 0, 7); g.fill(); }
    g.fillStyle = PK.coal; g.font = `900 ${s.length > 5 ? 54 : 76}px "Inter Display", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 128, 200);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.12), new THREE.MeshStandardMaterial({ map: cvTex(c), side: THREE.DoubleSide, roughness: 0.8 })); m.visible = false; HG_G.add(m);
    const side = i % 2 ? 1 : -1, lx = HX + (r() - 0.5) * 3.2, lz = HZ + side * (0.55 + r() * 1.6);
    SHEETS.push({ m, t0: 6.0 + i * 0.36 + r() * 0.2, x0: lx + (r() - 0.5) * 2, lx, lz, ph: r() * 6, rot: r() * 3 });
  });
  // montículo de arena y hojas que lo entierra hasta las rodillas
  MOUND = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), stdM('#b8b4a8', { map: FLOOR_T, roughness: 1 })); MOUND.position.set(HX, 0, HZ); MOUND.scale.set(0.85, 0.001, 0.7); HG_G.add(MOUND);
  fogPlane(HG_G, CX, 0.6, CZ - 3.5, 12, 1.6, '#3a4a8a', 0.3);
}
const hgKey = new THREE.DirectionalLight(col('#c8d4ff'), 0); hgKey.position.set(CX + 3, 12, 5); HG_G.add(hgKey);
const cobaltL = plight(HG_G, '#1e5bff', 14, 14, CX - 2, 4, CZ - 2.5);
const yellowL = plight(HG_G, '#ffe600', 8, 10, CX + 2.5, 5, CZ - 3);
const glassL = plight(HG_G, '#ffe600', 0, 8, WX - 0.4, 1.4, HZ + 0.4);

// ------------------------------------------------------------------ afuera: plataforma luminosa multicolor (afiche suizo)
const OUT_G = new THREE.Group(); scene.add(OUT_G);
const PLAT_Y = 0.22;
{
  const cols = [PK.yellow, PK.mag, PK.cyan, PK.cream, PK.yellow, PK.cyan, PK.mag];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) {
    const c = cols[(i * 3 + j * 5) % cols.length], m = box(OUT_G, new THREE.MeshStandardMaterial({ color: col('#111'), emissive: col(c), emissiveIntensity: 0.0, roughness: 0.3, metalness: 0.2 }), WX + 0.6 + i * 0.82, WX + 1.38 + i * 0.82, 0, PLAT_Y, -2.4 + j * 0.82, -1.62 + j * 0.82);
    TILES.push({ m, i, j });
  }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), stdM('#07070a', { roughness: 0.4, metalness: 0.4 })); ground.rotation.x = -Math.PI / 2; ground.position.set(WX + 10, -0.001, 0); OUT_G.add(ground);
  // columnas de luz de colores alrededor (afiche suizo: bloques planos)
  [[WX + 8, -6, PK.mag], [WX + 3, -8, PK.yellow], [WX + 12, -4, PK.cyan], [WX + 14, -9, PK.yellow], [WX + 6, -12, PK.cyan]].forEach(([x, z, c], k) => { box(OUT_G, basic(col(c)), x - 0.4, x + 0.4, 0, 6 + k, z - 0.4, z + 0.4); glowSprite(OUT_G, x, 3 + k * 0.5, z + 0.5, 5, c, 0.35); });
  fogPlane(OUT_G, WX + 8, 1, -6, 30, 3, '#2a1a4a', 0.3);
}
const outKey = new THREE.SpotLight(col('#fff0d8'), 0, 14, 0.4, 0.6, 1.2); outKey.position.set(WX + 4, 6, 4); outKey.target.position.set(WX + 2.2, 0.2, 0); OUT_G.add(outKey); OUT_G.add(outKey.target);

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

const T = { END: 39.3, GLASS: 5.95, CLOCK: 13.56, RUN: 15.31, GRAIN: 21.8, FACE: 22.9, WALL: 23.62, PUNCH: 25.12, TREMBLE: 26.5, SPLIT: 29.18, JUMP: 34.05, OUT: 35.6 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['cards', 0], ['glass', 'GLASS'], ['clock', 'CLOCK'], ['run', 'RUN'], ['grain', 'GRAIN'], ['face', 'FACE'], ['wall', 'WALL'], ['punch', 'PUNCH'], ['tremble', 'TREMBLE'], ['split', 'SPLIT'], ['jump', 'JUMP'], ['out', 'OUT']];
function setAt(t) { let s = 'cards'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { cards: 1, clock: 1, grain: 1, face: 1, punch: 1, split: 1 };
const INSIDE = { glass: 1, run: 1, tremble: 1 };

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
  // E03 / E04
  point: { lean: 4, head: 4, ua_l: 6, fa_l: 14, ua_r: 82, fa_r: 4, th_l: -6, sh_l: 0, th_r: 8, sh_r: 0 },
  cover: { lean: 12, head: -20, ua_l: 150, fa_l: 80, ua_r: 140, fa_r: 90, th_l: -10, sh_l: 0, th_r: 12, sh_r: 0 },
  guardUp: { lean: 8, head: -4, ua_l: 70, fa_l: 110, ua_r: 60, fa_r: 115, th_l: -18, sh_l: -6, th_r: 20, sh_r: -10 },
  leap: { lean: 18, head: -10, ua_l: -40, fa_l: 30, ua_r: 150, fa_r: 10, th_l: -60, sh_l: -60, th_r: 84, sh_r: -24 },
  land: { lean: 30, head: 6, ua_l: 40, fa_l: 30, ua_r: 60, fa_r: 20, th_l: 70, sh_l: -110, th_r: 36, sh_r: -96 },
  kneel: { lean: 24, head: 26, ua_l: 14, fa_l: 20, ua_r: 34, fa_r: 50, th_l: -4, sh_l: -86, th_r: 84, sh_r: -84 },
  kneelUp: { lean: 12, head: -22, ua_l: 10, fa_l: 24, ua_r: 30, fa_r: 56, th_l: -4, sh_l: -86, th_r: 84, sh_r: -84 },
  brace: { lean: 14, head: 0, ua_l: 60, fa_l: 120, ua_r: 50, fa_r: 116, th_l: -22, sh_l: -18, th_r: 26, sh_r: -24 },
  recoil: { lean: -16, head: 18, ua_l: 80, fa_l: 110, ua_r: 30, fa_r: 120, th_l: -26, sh_l: -20, th_r: 22, sh_r: -16 },
  fists: { lean: 6, head: 6, ua_l: 14, fa_l: 50, ua_r: -10, fa_r: 56, th_l: -10, sh_l: 0, th_r: 10, sh_r: 0 },
  press: { lean: 26, head: 30, ua_l: 110, fa_l: 60, ua_r: 120, fa_r: 50, th_l: -14, sh_l: -10, th_r: 16, sh_r: -12 },
  scream: { lean: 24, head: -8, ua_l: -34, fa_l: 24, ua_r: -24, fa_r: 30, th_l: -22, sh_l: -6, th_r: 26, sh_r: -14 },
  crouchRun: { lean: 34, head: -14, ua_l: -40, fa_l: 80, ua_r: 50, fa_r: 90, th_l: -30, sh_l: -60, th_r: 60, sh_r: -70 },
  runF: { lean: 18, head: -8, ua_l: 0, fa_l: 85, ua_r: 0, fa_r: 85, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  punch: { lean: 22, head: -6, ua_l: -30, fa_l: 70, ua_r: 88, fa_r: 0, th_l: -34, sh_l: -10, th_r: 40, sh_r: -24 },
  power: { lean: -5, head: -14, ua_l: -30, fa_l: 14, ua_r: 30, fa_r: 60, th_l: -10, sh_l: 0, th_r: 10, sh_r: 0 },
  victory: { lean: -6, head: -20, ua_l: -150, fa_l: -10, ua_r: 152, fa_r: 10, th_l: -12, sh_l: 0, th_r: 12, sh_r: 0 },
  shout: { lean: -10, head: -22, ua_l: -52, fa_l: -24, ua_r: 50, fa_r: 22, th_l: -16, sh_l: 0, th_r: 16, sh_r: 0 },
  sprint: { lean: 20, head: -6, ua_l: -60, fa_l: 90, ua_r: 70, fa_r: 80, th_l: -40, sh_l: -60, th_r: 70, sh_r: -50 },
  punchB: { lean: 10, head: -4, ua_l: 40, fa_l: 110, ua_r: 90, fa_r: 0, th_l: -16, sh_l: 0, th_r: 18, sh_r: 0 },
  lift: { lean: -4, head: -16, ua_l: 168, fa_l: 4, ua_r: 170, fa_r: 4, th_l: -14, sh_l: 0, th_r: 14, sh_r: 0 },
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
// ------------------------------------------------------------------ planes de carrera (de perfil, hacia +x)
let W_TREAD, W_JUMP;
const flat = () => 0;
const TREAD_X = HX - 0.5, TR_STRIDE = 0.7, TR_PER = 0.25, TR_V = TR_STRIDE / TR_PER;
const L0 = () => EV.rompe - 0.2, L1 = () => EV.rompe + 0.45, LAND_X = WX + 1.9;
function buildPlans() {
  W_TREAD = walkPlan([T.RUN + 0.2, TR_PER, 26], TREAD_X, TR_STRIDE, flat, false);
  W_JUMP = walkPlan([L0() - 0.6, 0.2, 3], WX - 0.9 - 3 * 0.55, 0.55, flat, false);
}
const kin = (t) => clamp(0.6 * smooth(prog(t, T.FACE + 0.1, T.WALL)) + 0.4 * smooth(prog(t, EV.rompe, EV.rompe + 0.5)));
const treadDx = (t) => -TR_V * Math.max(0, t - (T.RUN + 0.2 - 0.45));
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0 });
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ, Wp = null;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  const tremble = (q, a) => { const o = { ...q }; for (const k of ['ua_l', 'fa_l', 'ua_r', 'fa_r']) o[k] += a * 4 * Math.sin(t * 61 + k.length * 3 + (k.endsWith('r') ? 1.7 : 0)); return o; };
  if (set === 'glass') {
    // el calendario lo devora: hojas gigantes caen, la arena lo entierra hasta las rodillas
    x = HX; r.fs = -1; const cov = smooth(prog(t, EV.calendario - 0.6, EV.calendario));
    p = mix(breathe(PS.fists, t, 0.6), breathe(PS.cover, t, 0.6), cov);
    p.head = lerp(-14, p.head, cov);
    y = supportDepth(p) + 0.02; plant(x, 0, z);
    r.mood = cov > 0.5 ? 'hurt' : 'unsure';
  } else if (set === 'run') {
    // corre de perfil sobre la arena que lo arrastra hacia atrás (cinta: los pies apoyados se van con el suelo)
    Wp = W_TREAD; const dx = treadDx(t), o = walkActor(r, Wp, t, PS.runF, z, dx); x = o.x; y = o.y; p = armSwing(o.p, Wp, t, 1, 55); p.lean = 18;
    r.mood = 'fierce';
  } else if (set === 'wall') {
    // de frente al cristal, decidido
    x = WX - 0.95; p = breathe(PS.fists, t, 0.8); y = supportDepth(p) + 0.02; plant(x, 0, z, -0.18, 0.18); r.mood = 'fierce';
  } else if (set === 'tremble') {
    // levanta los puños temblando y golpea otra vez: el cristal se raja en telaraña
    x = WX - 0.6; const hitT = EV.temblando + 0.3;
    const pz = smooth(prog(t, hitT - 0.18, hitT)) * (1 - smooth(prog(t, hitT + 0.35, hitT + 0.7)));
    p = mix(tremble(breathe(PS.guardUp, t, 0.5), 1 - pz), PS.punch, pz);
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.22, 0.2);
    if (pz > 0.01) r.ikW.push({ side: 'r', amt: pz, w: V3(WX - 0.03, y + 0.5, z + 0.05) });
    r.mood = pz > 0.3 ? 'shout' : 'fierce';
  } else if (set === 'jump') {
    // carrera corta de perfil y salto que atraviesa el cristal
    if (t < L0()) { Wp = W_JUMP; const o = walkActor(r, Wp, t, PS.runF, z); x = o.x; y = o.y; p = armSwing(o.p, Wp, t, 1, 55); p.lean = 18; }
    else {
      const u = prog(t, L0(), L1()), x0 = hipOf(W_JUMP, L0()).x;
      x = lerp(x0, LAND_X, u); p = mix(PS.runF, PS.leap, smooth(prog(u, 0, 0.3)));
      p = mix(p, PS.land, smooth(prog(u, 0.85, 1)));
      y = supportDepth(PS.stand) + 0.022 + lerp(0, PLAT_Y, smooth(prog(u, 0.5, 1))) + 0.7 * Math.sin(Math.PI * u); r.shadow = 0.4;
      if (u >= 1) { y = supportDepth(p) + PLAT_Y + 0.02; plant(x, PLAT_Y, z, -0.2, 0.2); r.shadow = 1; }
    }
    r.mood = 'shout';
  } else if (set === 'out') {
    // aterriza firme sobre la plataforma luminosa; en el golpe final, puños arriba
    x = LAND_X; const ld = 1 - smooth(prog(t, T.OUT, T.OUT + 0.5)), vic = smooth(prog(t, EV.final - 0.25, EV.final));
    p = mix(breathe(PS.power, t, 0.7), PS.land, ld); p = mix(p, breathe({ ...PS.victory, ua_l: 118, fa_l: 50, ua_r: 128, fa_r: 44, head: -8 }, t, 0.6), vic);
    y = supportDepth(p) + PLAT_Y + 0.02; plant(x, PLAT_Y, z, -0.18, 0.18);
    r.mood = vic > 0.5 ? 'shout' : 'proud';
  } else { x = 0; y = 1; r.alpha = 0; p = PS.stand; }
  if (!FLAT[set]) { const g = kin(t); r.cracks = 1.8 * g; r.spark = g; r.gold = 0.12 * g; }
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

MOOD.tired = { closed: true, smile: -0.25 };
MOOD.pant = { open: 0.55, brow: 0.8, smile: -0.2 };

// ------------------------------------------------------------------ el mundo: hojas de calendario que caen, arena que entierra, engranajes, grietas y el cristal que revienta
const BREAK = () => EV.rompe;
function updateWorld(t, set) {
  HG_G.visible = true; OUT_G.visible = true;
  // engranajes: giran lento, más rápido mientras corre
  for (const G of GEARS) G.g.rotation.z = G.sp * t * (set === 'run' ? 2.4 : 1);
  SANDFALL.material.map.offset.y = -t * 1.6;
  // cinta de arena: el suelo se desliza hacia atrás a la velocidad de la zancada
  FLOOR_T.offset.x = set === 'run' ? -treadDx(t) * 10 / (2 * (R_HG + 0.3)) : 0;
  // hojas del calendario: caen revoloteando y quedan tiradas alrededor
  for (const S of SHEETS) {
    const on = set === 'glass' && t >= S.t0; S.m.visible = on; if (!on) continue;
    const u = prog(t, S.t0, S.t0 + 1.5), e = easeIn(u);
    const x = lerp(S.x0, S.lx, u) + (1 - u) * 0.35 * Math.sin(t * 5 + S.ph), y = lerp(8.5, 0.03 + 0.01 * (S.ph % 1), e), z = S.lz + (1 - u) * 0.3 * Math.cos(t * 4 + S.ph);
    S.m.position.set(x, y, z);
    if (u < 1) S.m.rotation.set(Math.sin(t * 3 + S.ph) * 0.9 * (1 - u) + (-Math.PI / 2) * u, S.rot + t * 1.5 * (1 - u), Math.cos(t * 3.4 + S.ph) * 0.6 * (1 - u));
    else S.m.rotation.set(-Math.PI / 2, 0, S.rot);
  }
  // montículo de arena y papel: lo entierra hasta las rodillas
  const md = set === 'glass' ? smooth(prog(t, EV.anos, EV.devorando + 0.8)) : 0;
  MOUND.visible = md > 0.01; MOUND.scale.set(0.85 + 0.3 * md, 0.52 * md + 0.001, 0.7 + 0.25 * md);
  // grietas: puñetazo «empieza mal» (pequeña) y «hazlo temblando» (telaraña grande)
  const broke = t >= BREAK() && (set === 'jump' || set === 'out'), hit2 = EV.temblando + 0.3;
  CRACK1.material.opacity = !broke && t >= EV.mal ? 1 : 0;
  CRACK2.material.opacity = !broke && t >= hit2 ? Math.min(1, prog(t, hit2, hit2 + 0.08)) : 0;
  CRACK2.scale.setScalar(t >= hit2 ? 0.6 + 0.4 * easeOut(prog(t, hit2, hit2 + 0.25)) : 1);
  const dt = t - BREAK();
  for (const P of SHARDS) {
    if (!P.fly || !broke) { P.m.position.copy(P.base); P.m.rotation.set(0, 0, 0); P.m.visible = true; if (!broke && set === 'tremble' && t >= hit2) P.m.position.x += 0.012 * Math.sin(t * 80 + P.d * 9) * Math.exp(-(t - hit2) * 3); continue; }
    const tl = Math.min(dt, 1.5), yy = P.base.y + P.vy * tl - 4.9 * tl * tl, floorY = P.base.x + Math.min(P.dist, P.vx * tl) > WX + 0.6 ? PLAT_Y + 0.02 : 0.03;
    P.m.position.set(P.base.x + Math.min(P.dist, P.vx * tl), Math.max(floorY, yy), P.base.z + P.vz * tl * 0.7);
    if (yy > floorY) P.m.rotation.set(P.spin.x * tl, P.spin.y * tl, P.spin.z * tl); else P.m.rotation.set(0, P.spin.y * 0.2, Math.PI / 2);
  }
  // baldosas de la plataforma: se encienden en ola cuando él aterriza
  const lit = smooth(prog(t, BREAK() + 0.35, BREAK() + 0.8));
  for (const Q of TILES) { const w = 0.5 + 0.5 * Math.sin(t * 4 - Q.i * 0.9 - Q.j * 0.6); Q.m.material.emissiveIntensity = (set === 'jump' || set === 'out') ? 0.18 + lit * (0.7 + 0.6 * w) + 1.2 * pulse(t, EV.final, 0.4) * (t >= EV.final ? 1 : 0) : 0.18; }
}
// ------------------------------------------------------------------ estilo del héroe: crema y tinta; las venas kintsugi en amarillo eléctrico
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#09090b' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'out' || set === 'jump' ? rimC('rgba(255,230,0,0.95)', 1, 1.6) : rimC('rgba(70,120,255,0.95)', 1);
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,230,0,${0.3 + 0.5 * g})` : 'rgba(70,120,255,0.35)', rim, face: face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) }) };
}
// ------------------------------------------------------------------ cielo: dentro del reloj, penumbra cobalto; afuera, negro con bandas de color (afiche suizo)
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const out = set === 'out' || (set === 'jump' && t >= BREAK());
  const stops = out ? [[0, '#06060a'], [0.44, '#14102a'], [0.49, '#ff1e27'], [0.505, '#ffe600'], [0.52, '#1e5bff'], [0.56, '#0a0a14'], [1, '#030305']]
    : [[0, '#020308'], [0.4, '#0a1238'], [0.5, '#1a2a6a'], [0.6, '#0a1030'], [1, '#020308']];
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; MOUNT.forEach((m) => { m.visible = false; }); CLOUDS.forEach((m) => { m.visible = false; });
  starPts.visible = false; RAINL.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; perfil o 3/4 de lado, nunca desde atrás)
const SHOTS = [
  [0, 'flat'], [T.GLASS, 'gWide'], [9.68, 'gClose'], [T.CLOCK, 'flat'], [T.RUN, 'run'], [18.27, 'run2'], [T.GRAIN, 'flat'],
  [T.WALL, 'wall'], [T.PUNCH, 'flat'], [T.TREMBLE, 'tremble'], [T.SPLIT, 'flat'], [T.JUMP, 'burst'], [T.OUT, 'out'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b);
  switch (sh.key) {
    case 'gWide': { const e = easeOut(u(T.GLASS, 9.68)); return { tx: HX - 0.2, ty: lerp(2.2, 1.5, e), tz: HZ, d: lerp(4.0, 3.4, e), yaw: lerp(0.15, 0.3, e), el: lerp(0.32, 0.14, e) }; }
    case 'gClose': { const e = u(9.68, T.CLOCK); return { tx: HX + 0.05, ty: lerp(0.98, 0.9, e), tz: HZ, d: lerp(3.3, 3.0, e), yaw: 0.42, el: 0.14 }; }
    case 'run': { const e = u(T.RUN, 18.27); return { tx: A.hip.x + 0.25, ty: 1.15, tz: HZ, d: lerp(3.4, 3.0, e), yaw: 0.12, el: 0.04 }; }
    case 'run2': { const e = u(18.27, T.GRAIN); return { tx: A.hip.x + 0.15, ty: 1.05, tz: HZ, d: lerp(2.3, 1.9, e), yaw: lerp(0.5, 0.4, e), el: -0.05 }; }
    case 'wall': { const e = easeOut(u(T.WALL, T.PUNCH)); return { tx: WX - 1.1, ty: 1.25, tz: HZ, d: lerp(3.4, 3.0, e), yaw: 0.2, el: 0.05 }; }
    case 'tremble': { const e = u(T.TREMBLE, T.SPLIT); return { tx: WX - 0.75, ty: 1.25, tz: HZ, d: lerp(3.2, 2.8, e), yaw: 0.1, el: 0.03 }; }
    case 'burst': { const e = easeOut(u(BREAK() - 0.1, T.OUT)); return { tx: lerp(WX - 0.2, LAND_X - 0.1, e), ty: 1.2, tz: HZ, d: lerp(3.6, 4.6, e), yaw: 0.95, el: 0.03 }; }
    case 'out': { const e = easeInOut(u(T.OUT, T.END)); return { tx: LAND_X - 0.1, ty: lerp(1.3, 1.5, e), tz: HZ, d: lerp(3.6, 4.4, e), yaw: lerp(0.6, 0.45, e), el: lerp(-0.12, -0.06, e) }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
function shakeAmt(t) {
  return 0.06 * pulse(t, BREAK(), 0.35) + 0.03 * pulse(t, EV.temblando + 0.3, 0.25) + 0.04 * pulse(t, EV.final, 0.2) + 0.02 * pulse(t, T.OUT, 0.15) + (t >= T.RUN && t < T.GRAIN ? 0.006 : 0);
}
function applyCam(t, set, A) {
  camera = CAMS.F; VIEW.x0 = 0; VIEW.w = W;
  const c = camKeys(t, set, A);
  const tgt = V3(c.tx + 0.01 * Math.sin(t * 0.9), c.ty + 0.008 * Math.sin(t * 1.1), c.tz);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  if (INSIDE[set] || set === 'wall') {   // la cámara se queda dentro del reloj, nunca detrás del cristal
    camera.position.x = Math.min(camera.position.x, WX - 0.4);
    const dx = camera.position.x - CX, dz = camera.position.z - CZ, rr = Math.hypot(dx, dz), lim = R_HG - 0.25;
    if (rr > lim) { camera.position.x = CX + dx * lim / rr; camera.position.z = CZ + dz * lim / rr; }
  }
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
  const g = kin(t), out = set === 'out' || (set === 'jump' && t >= BREAK());
  hgKey.intensity = 1.1; cobaltL.intensity = 14; yellowL.intensity = 8; outKey.intensity = 0;
  hemi.color.set('#5a74d0'); hemi.groundColor.set('#0a0c18'); hemi.intensity = 0.7;
  keyL.intensity = 0.55; keyL.color.set('#dfe6ff'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set(g > 0.05 ? '#ffe600' : '#8aa8ff'); heroL.intensity = 1.0 + 2.0 * g;
  const hit2 = EV.temblando + 0.3;
  glassL.intensity = set === 'tremble' ? 18 * pulse(t, hit2, 0.4) * (t >= hit2 ? 1 : 0) + (t >= hit2 ? 2 : 0) : set === 'wall' ? 1.5 : 0;
  if (set === 'run') { yellowL.intensity = 10 + 2 * Math.sin(t * 6); }
  if (out) {
    outKey.intensity = 40; hemi.color.set('#ffe9a0'); hemi.groundColor.set('#1a0a20'); hemi.intensity = 0.8;
    keyL.color.set('#fff0d0'); keyL.intensity = 1.0; heroL.color.set('#ffe600'); heroL.intensity = 2.2 + 3 * pulse(t, EV.final, 0.4) * (t >= EV.final ? 1 : 0);
    glassL.intensity = 20 * pulse(t, BREAK(), 0.5); F('#0a0812', 0.02); renderer.toneMappingExposure = 1.2;
  } else { F('#060a1c', 0.028); renderer.toneMappingExposure = 1.3; }
}
// ------------------------------------------------------------------ partículas: polvo de arena, granos, chispas del cristal, aura amarilla
function particles(t, set, A, J) {
  for (let i = 0; i < MIST_N; i++) mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  mistPts.done();
  const out = set === 'out' || (set === 'jump' && t >= BREAK());
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'run') { const ph = (t * (0.9 + 0.8 * s.e) + s.a) % 1; o = [A.hip.x + 1.6 - ph * 4.5, 0.05 + 0.5 * s.b * Math.sin(Math.PI * ph), HZ - 1.2 + s.c * 2.4, [0.75, 0.75, 0.8], 0.5 * Math.sin(Math.PI * ph), 0.008 + 0.012 * s.d]; }    // arena que vuela hacia atrás
    else if (set === 'glass' || set === 'wall' || set === 'tremble') { const ph = (t * (0.05 + 0.08 * s.e) + s.a) % 1; o = [CX - 3 + s.b * 6 + 0.2 * Math.sin(t + s.d * 6), 0.2 + (1 - ph) * 6, CZ - 3 + s.c * 5, [0.7, 0.78, 1], 0.4 * Math.sin(Math.PI * ph), 0.006 + 0.01 * s.e]; }
    else if (out) { const ph = (t * (0.1 + 0.15 * s.e) + s.a) % 1, c = [[1, 0.9, 0], [1, 0.12, 0.15], [0.12, 0.36, 1]][i % 3]; o = [WX + 0.5 + s.b * 7, PLAT_Y + ph * 3.5, HZ - 2.5 + s.c * 5, c, 0.7 * Math.sin(Math.PI * ph), 0.01 + 0.014 * s.e]; }
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const bursts = [], hit2 = EV.temblando + 0.3;
  if (set === 'tremble' && t >= hit2) bursts.push([hit2, V3(WX - 0.05, 1.35, HZ), 1.4]);
  if ((set === 'jump' || set === 'out') && t >= BREAK()) bursts.push([BREAK(), V3(WX, 1.3, HZ), 2.6], [BREAK() + 0.03, V3(WX, 0.9, HZ + 0.3), 2.2]);
  if (set === 'out' && t >= EV.final) bursts.push([EV.final, chest.clone(), 1.6]);
  const g = kin(t);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 260 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.2 + 2.6 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.3 + s.c * 1.5;
      const dir = b[1].x >= WX - 0.1 ? 1 : -1, x = b[1].x + dir * Math.abs(Math.cos(el) * Math.cos(th)) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.8;
      if (dt >= 0 && y > 0.01 && dt < 0.4 + 0.8 * s.d) o = [x, y, zz, i % 3 === 0 ? [1, 1, 1] : i % 3 === 1 ? [1, 0.9, 0.05] : [0.4, 0.6, 1], 1.3 * (1 - dt / (0.4 + 0.8 * s.d)), 0.012 + 0.018 * s.e];
    } else if (i >= 260 && i < 380 && g > 0.02 && A.alpha > 0 && !FLAT[set]) {
      const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
      o = [chest.x + Math.cos(a2) * (0.1 + 0.45 * ph), chest.y - 0.35 + s.c * 0.8 + ph * 0.7, chest.z + 0.1 + Math.sin(a2) * 0.15, [1, 0.9, 0.05], g * 0.9 * Math.sin(Math.PI * ph), 0.006 + 0.008 * s.d];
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
// ------------------------------------------------------------------ los pósters a pantalla completa (E04)
const ST_INK = { color: PK.cream, back: '#d8cfc4', ink: PK.coal, seed: 9 };
const EXC = () => SUBS.filter((s) => s.text.startsWith('~') && s.t0 < T.GLASS);
function calCard(txt, x, y, w, h, rot, sc, a = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.globalAlpha = a;
  ctx.shadowColor = 'rgba(9,10,14,0.35)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 14; ctx.fillStyle = '#fffdf8'; rrect(ctx, -w / 2, -h / 2, w, h, 18); ctx.fill(); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.save(); rrect(ctx, -w / 2, -h / 2, w, h, 18); ctx.clip(); ctx.fillStyle = PK.mag; ctx.fillRect(-w / 2, -h / 2, w, 92); ctx.restore();
  ctx.strokeStyle = PK.coal; ctx.lineWidth = 7; rrect(ctx, -w / 2, -h / 2, w, h, 18); ctx.stroke();
  for (const k of [-0.3, 0, 0.3]) { ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(k * w, -h / 2, 14, 0, 7); ctx.fill(); ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.arc(k * w, -h / 2, 6, 0, 7); ctx.fill(); }
  ctx.fillStyle = PK.coal; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `italic 700 92px ${SERIF}`;
  const s = Math.min(1, (w - 70) / ctx.measureText(txt).width); ctx.save(); ctx.translate(0, 50); ctx.scale(s, s); ctx.fillText(txt, 0, 0); ctx.restore();
  ctx.restore();
}
function clockFace(x, y, R, a1, a2, rim = PK.mag) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = rim; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
  ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.arc(0, 0, R * 0.8, 0, 7); ctx.fill();
  ctx.strokeStyle = PK.coal; ctx.lineCap = 'round';
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; ctx.lineWidth = k % 3 ? R * 0.025 : R * 0.05; ctx.beginPath(); ctx.moveTo(Math.sin(a) * R * 0.66, -Math.cos(a) * R * 0.66); ctx.lineTo(Math.sin(a) * R * 0.74, -Math.cos(a) * R * 0.74); ctx.stroke(); }
  ctx.lineWidth = R * 0.07; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(a1) * R * 0.42, -Math.cos(a1) * R * 0.42); ctx.stroke();
  ctx.lineWidth = R * 0.045; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(a2) * R * 0.62, -Math.cos(a2) * R * 0.62); ctx.stroke();
  ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.arc(0, 0, R * 0.07, 0, 7); ctx.fill();
  ctx.restore();
}
function hazard(y0, h, a = 1) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = PK.coal; ctx.fillRect(-40, y0, W + 80, h); ctx.beginPath(); ctx.rect(-40, y0, W + 80, h); ctx.clip(); ctx.fillStyle = PK.fire; for (let x = -200; x < W + 200; x += 120) { ctx.beginPath(); ctx.moveTo(x, y0 + h); ctx.lineTo(x + 60, y0 + h); ctx.lineTo(x + 60 + h, y0); ctx.lineTo(x + h, y0); ctx.fill(); } ctx.restore(); }
function crackLines(cx, cy, seed, n, L, u, c = PK.coal, w = 8) {
  const r = mulberry32(seed); ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = c; ctx.lineWidth = w;
  for (let k = 0; k < n; k++) { let x = cx, y = cy, a = k / n * Math.PI * 2 + r() * 0.4; ctx.beginPath(); ctx.moveTo(x, y); const segs = 6; for (let s = 0; s < segs * u; s++) { a += (r() - 0.5) * 0.6; const l = L / segs * (0.6 + r() * 0.8); x += Math.cos(a) * l; y += Math.sin(a) * l; ctx.lineTo(x, y); } ctx.stroke(); }
  ctx.restore();
}
// trazo de dedo grueso (crema con contorno tinta)
function finger(pts, w) { ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.strokeStyle = PK.coal; ctx.lineWidth = w + 22; ctx.stroke(); ctx.strokeStyle = PK.cream; ctx.lineWidth = w; ctx.stroke(); ctx.restore(); }
function poster(t, set, fr) {
  ctx.save();
  const t0 = T[{ cards: 'GLASS', clock: 'CLOCK', grain: 'GRAIN', face: 'FACE', punch: 'PUNCH', split: 'SPLIT' }[set]];
  const shk = set === 'cards' ? 30 * pulse(t, EV.mentira - 0.05, 0.3) * (t >= EV.mentira - 0.05 ? 1 : 0) : set === 'clock' ? 8 + 10 * Math.exp(-(t - T.CLOCK) * 3) : set === 'punch' ? 22 * pulse(t, EV.mal, 0.3) * (t >= EV.mal ? 1 : 0) + 10 * Math.exp(-(t - T.PUNCH) * 4) : set === 'split' ? 12 * Math.exp(-(t - T.SPLIT) * 4) : 3;
  ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'cards') {
    // crema: caen las tarjetas de calendario con cada excusa; él las aparta con un dedo; arriba un reloj rojo gira desbocado
    ctx.fillStyle = PK.cream; ctx.fillRect(-40, -40, W + 80, H + 80); halftone(W, H, 620, '255,30,39', 0.1);
    clockFace(540, 520, 170, t * 9, t * 1.1);
    for (let k = 0; k < 8; k++) { const a = t * 9 + k * 0.08; ctx.strokeStyle = `rgba(255,30,39,${0.5 - k * 0.06})`; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(540, 520, 200 + k * 4, a - 0.5, a); ctx.stroke(); }
    const ex = EXC(); let pushT = 1e9;
    ex.forEach((s, k) => {
      const nx = ex[k + 1] ? ex[k + 1].t0 : EV.mentira - 0.1;
      if (t < s.t0) return;
      const fall = easeOut(prog(t, s.t0, s.t0 + 0.22)), push = easeIn(prog(t, nx - 0.18, nx + 0.12));
      if (t >= nx - 0.25 && t < nx + 0.15) pushT = nx;
      const x = 600 + push * 760, y = lerp(-300, 1080, fall) + push * 120, rot = (k % 2 ? 0.05 : -0.04) * (1 - fall) + (k % 2 ? 0.025 : -0.02) + push * 0.5;
      if (push < 1) calCard(s.text.slice(1), x, y, 640, 380, rot, 1, 1);
    });
    // el stickman de tinta, de perfil, apunta y empuja con el dedo
    const pz = pushT < 1e9 ? pulse(t, pushT, 0.25) : 0, p = mix(breathe(PS.point, t, 0.8), { ...PS.point, ua_r: 92, fa_r: 0, lean: 12 }, pz);
    const hip = [200 + 30 * pz, 1600 - supportDepth(p) / MPU * 2.4]; const J = figure2D(hip, 2.4, p, 1, ST_INK, 'unsure', fr);
    ctx.fillStyle = PK.coal; ctx.fillRect(0, 1600, W, 10); stickHead(J);
    RESERVED.push([260, 860, 940, 1300], [330, 310, 750, 730]);
    // ¡MENTIRA!: el sello rojo rompe la crema
    if (t >= EV.mentira - 0.05) {
      const ts = EV.mentira - 0.05, SY = 1230, pop = 1 + 1.2 * (1 - easeOut(prog(t, ts, ts + 0.14))), br = easeIn(prog(t, T.GLASS - 0.45, T.GLASS));
      { const h = HEADS[HEADS.length - 1]; ctx.save(); ctx.beginPath(); ctx.rect(-40, -40, W + 80, H + 80); ctx.rect(h[0], h[1], h[2] - h[0], h[3] - h[1]); ctx.clip('evenodd'); crackLines(540, SY, 11, 14, 900, smooth(prog(t, ts + 0.05, T.GLASS - 0.1)), PK.coal, 10); ctx.restore(); }
      if (br > 0) { ctx.save(); ctx.globalAlpha = br; ctx.fillStyle = '#0a1238'; ctx.fillRect(-40, -40, W + 80, H + 80); ctx.restore(); }
      ctx.save(); ctx.translate(560, SY); ctx.rotate(-0.12); ctx.scale(pop, pop); ctx.globalAlpha = Math.min(1, prog(t, ts, ts + 0.04));
      ctx.font = `900 150px ${SANS}`; ctx.letterSpacing = '-2px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tw = Math.min(820, ctx.measureText('¡MENTIRA!').width + 120), s = Math.min(1, 700 / ctx.measureText('¡MENTIRA!').width);
      ctx.strokeStyle = PK.mag; ctx.lineWidth = 16; ctx.strokeRect(-tw / 2, -130, tw, 260); ctx.lineWidth = 6; ctx.strokeRect(-tw / 2 + 22, -108, tw - 44, 216);
      ctx.fillStyle = PK.mag; ctx.font = `900 110px ${SANS}`; ctx.fillText('[', -tw / 2 + 50, 6); ctx.fillText(']', tw / 2 - 50, 6);
      ctx.save(); ctx.scale(s, s); ctx.font = `900 150px ${SANS}`; ctx.fillText('¡MENTIRA!', 0, 8); ctx.restore();
      ctx.restore();
      RESERVED.push([90, SY - 180, 990, SY + 180]);
    }
  } else if (set === 'clock') {
    // amarillo y negro: un despertador rojo gigante que no para de sonar
    ctx.fillStyle = PK.fire; ctx.fillRect(-40, -40, W + 80, H + 80); hazard(1640, 120); halftone(0, H, 600, '9,10,14', 0.12);
    const cx = 540, cy = 1150, R = 270, ring = Math.sin(t * 70) * 0.07;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ring);
    ctx.strokeStyle = PK.coal; ctx.lineWidth = 26; ctx.lineCap = 'round'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * R * 0.55, R * 0.8); ctx.lineTo(s * R * 0.8, R * 1.12); ctx.stroke(); }
    for (const s of [-1, 1]) { ctx.save(); ctx.rotate(s * 0.62); ctx.fillStyle = PK.mag; ctx.strokeStyle = PK.coal; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, -R - 40, 110, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = PK.coal; ctx.fillRect(-14, -R - 100, 28, 70); ctx.beginPath(); ctx.arc(14 * Math.sin(t * 70), -R - 100, 26, 0, 7); ctx.fill();
    ctx.restore();
    clockFace(cx + 4 * Math.sin(t * 70), cy, R, t * 3, t * 14);
    ctx.strokeStyle = PK.coal; ctx.lineWidth = 14; ctx.lineCap = 'round';
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + s * (0.75 + k * 0.28), r0 = R + 180 + 20 * Math.sin(t * 40 + k), r1 = r0 + 70; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke(); }
    RESERVED.push([cx - 420, cy - R - 260, cx + 420, cy + R + 140]);
  } else if (set === 'grain') {
    // plano detalle: un grano de arena se evapora entre sus dedos
    ctx.fillStyle = PK.coal; ctx.fillRect(-40, -40, W + 80, H + 80); halo(540, 1050, 700, '30,91,255', 0.35);
    const ev = smooth(prog(t, EV.vuelve, EV.vuelve + 0.7)), op = 18 * ev;
    finger([[200, 1900], [320, 1380], [470 - op, 1090]], 120);            // índice
    finger([[900, 1900], [820, 1420], [620 + op, 1130]], 130);            // pulgar
    finger([[60, 1900], [180, 1500], [330, 1290]], 110);
    const gr = 34 * (1 - ev);
    if (gr > 1) { halo(545, 1105, 260, '255,230,0', 0.9 * (1 - ev)); ctx.fillStyle = PK.fire; ctx.beginPath(); ctx.arc(545, 1105, gr, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(538, 1098, gr * 0.35, 0, 7); ctx.fill(); }
    for (let k = 0; k < 60; k++) { const r = mulberry32(k * 5), dt = t - EV.vuelve - r() * 0.4; if (dt < 0) continue; const x = 545 + (r() - 0.5) * 60 + Math.sin(dt * 4 + k) * 40 * dt, y = 1100 - dt * (300 + 400 * r()); const a = Math.max(0, 1 - dt / (0.6 + 0.6 * r())); if (a <= 0) continue; ctx.fillStyle = k % 4 ? `rgba(255,230,0,${a})` : `rgba(244,239,234,${a})`; ctx.beginPath(); ctx.arc(x, y, 3 + 5 * r() * a, 0, 7); ctx.fill(); }
    RESERVED.push([130, 980, 950, 1900]);
  } else if (set === 'face') {
    // silencio: su cara decidida, venas kintsugi en amarillo eléctrico
    ctx.fillStyle = PK.coal; ctx.fillRect(-40, -40, W + 80, H + 80);
    const cx = 540, cy = 1100, R = 430, ig = smooth(prog(t, T.FACE + 0.05, T.FACE + 0.45));
    halo(cx, cy, 760, '255,230,0', 0.25 * ig);
    ctx.fillStyle = PK.cream; ctx.strokeStyle = PK.coal; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
    const r = mulberry32(21); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let k = 0; k < 7; k++) { let x = cx + (r() - 0.5) * 2 * R, y = cy + (r() < 0.5 ? -R : R) * 0.95, a = Math.atan2(cy - y, cx - x) + (r() - 0.5) * 0.8; const pts = [[x, y]]; for (let s = 0; s < 7; s++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 55; y += Math.sin(a) * 55; pts.push([x, y]); }
      const u = Math.floor(pts.length * ig); if (u < 2) continue; ctx.beginPath(); pts.slice(0, u).forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.shadowColor = PK.fire; ctx.shadowBlur = 30; ctx.strokeStyle = PK.fire; ctx.lineWidth = 14; ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = '#fffbd0'; ctx.lineWidth = 4; ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = PK.coal; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
    for (const ex of [cx - 160, cx + 160]) { const s = ex < cx ? -1 : 1; ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.ellipse(ex, cy - 40, 46, 30, 0, 0, 7); ctx.fill(); ctx.fillStyle = PK.fire; ctx.beginPath(); ctx.arc(ex + 10, cy - 46, 10, 0, 7); ctx.fill();
      ctx.strokeStyle = PK.coal; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex - s * 90, cy - 100); ctx.lineTo(ex + s * 90, cy - 175); ctx.stroke(); }
    ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(cx - 110, cy + 190); ctx.lineTo(cx + 110, cy + 180); ctx.stroke();
    HEADS.push([cx - R - 20, cy - R - 20, cx + R + 20, cy + R + 20]);
  } else if (set === 'punch') {
    // ¡EMPIEZA MAL!: rojo alarma; un puñetazo torpe contra el cristal cobalto
    ctx.fillStyle = PK.mag; ctx.fillRect(-40, -40, W + 80, H + 80); halftone(0, 0, 640, '9,10,14', 0.13);
    const gx = 760, gw = 170, gy0 = 760, gy1 = 1600;
    ctx.fillStyle = 'rgba(30,91,255,0.85)'; ctx.fillRect(gx, gy0, gw, gy1 - gy0); ctx.strokeStyle = PK.fire; ctx.lineWidth = 16; ctx.strokeRect(gx, gy0, gw, gy1 - gy0);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(gx + 20, gy0 + 20); ctx.lineTo(gx + 60, gy0 + 20); ctx.lineTo(gx + 20, gy0 + 200); ctx.fill();
    const pz = smooth(prog(t, EV.mal - 0.16, EV.mal)) * (1 - 0.6 * smooth(prog(t, EV.mal + 0.25, EV.mal + 0.6)));
    const p = mix(breathe(PS.guardUp, t, 0.6), { ...PS.punch, lean: 26 }, pz), hip = [430 + 60 * pz, 1600 - supportDepth(p) / MPU * 2.5];
    const J = figure2D(hip, 2.5, p, 1, ST_INK, pz > 0.4 ? 'shout' : 'fierce', fr);
    ctx.fillStyle = PK.coal; ctx.fillRect(0, 1600, W, 12);
    if (t >= EV.mal) { crackLines(gx + 10, 1150, 7, 7, 140, smooth(prog(t, EV.mal, EV.mal + 0.12)), '#ffffff', 6); halo(gx, 1150, 300, '255,230,0', 0.7 * pulse(t, EV.mal, 0.3)); }
    stickHead(J); RESERVED.push([200, J.head[1] - 140, 960, 1620]);
  } else if (set === 'split') {
    // la tarjeta partida: PLAN PERFECTO = 0 (gris, apagado) contra PASO FEO HOY = x1000 (amarillo/cobalto)
    ctx.fillStyle = '#121318'; ctx.fillRect(-40, -40, W + 80, H + 80);
    const a1 = easeOut(prog(t, T.SPLIT + 0.05, T.SPLIT + 0.3)), a2 = easeOut(prog(t, 31.36, 31.6));
    if (a1 > 0) {
      ctx.save(); ctx.translate(0, (1 - a1) * 900); ctx.fillStyle = PK.fire; ctx.fillRect(-40, 930, W + 80, H); ctx.fillStyle = PK.cyan; ctx.fillRect(-40, 930, W + 80, 26);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.coal; ctx.font = `900 112px ${SANS}`; ctx.letterSpacing = '-3px'; ctx.fillText('PASO FEO HOY', 540, 1090);
      const xs = easeOut(prog(t, 30.54, 30.8)); if (xs > 0) { ctx.save(); ctx.translate(540, 1270); ctx.scale(1 + 0.5 * (1 - xs), 1 + 0.5 * (1 - xs)); ctx.fillStyle = PK.cyan; ctx.fillRect(-300, -86, 600, 172); ctx.fillStyle = PK.fire; ctx.font = `900 140px ${SANS}`; ctx.fillText('= x1000', 0, 8); ctx.restore(); }
      ctx.restore();
    }
    if (a2 > 0) {
      ctx.save(); ctx.globalAlpha = a2; ctx.fillStyle = '#8a8a90'; ctx.fillRect(-40, -40, W + 80, 970);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#5a5a60'; ctx.font = `900 100px ${SANS}`; ctx.letterSpacing = '-2px';
      ctx.fillText('PLAN PERFECTO', 540, 560); const z = prog(t, EV.perfecto, EV.perfecto + 0.2); if (z > 0) { ctx.font = `900 150px ${SANS}`; ctx.fillStyle = '#4a4a50'; ctx.fillText('= 0', 540, 740); }
      const cr = smooth(prog(t, EV.ejecutar, EV.ejecutar + 0.6)); if (cr > 0) crackLines(540, 640, 4, 9, 520, cr, '#3a3a40', 7);
      ctx.restore();
    }
    RESERVED.push([90, 420, 990, 1380]);
  }
  ctx.restore();
  grain(set === 'face' || set === 'grain' ? 0.5 : 1);
}
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { cards: 'cream', clock: 'fire', grain: 'black', face: 'black', punch: 'magY', split: 'yel' };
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
  if (bg === 'cream') return { base: PK.coal, mag: PK.mag, cyan: PK.cyan, fire: PK.fire, shadow: null };
  if (bg === 'magY') return { base: PK.fire, mag: PK.coal, cyan: PK.cream, fire: PK.fire, shadow: 'rgba(7,8,13,0.35)' };
  if (bg === 'yel') return { base: PK.coal, mag: PK.mag, cyan: PK.cyan, fire: PK.cyan, shadow: null };
  if (bg === 'fire') return { base: PK.coal, mag: PK.mag, cyan: PK.cyan, fire: PK.mag, shadow: null };
  if (bg === 'fireOld') return { base: PK.cream, mag: PK.coal, cyan: PK.coal, fire: PK.coal, shadow: 'rgba(7,8,13,0.3)' };
  return { base: PK.cream, mag: '#ff2a32', cyan: '#7a9aff', fire: PK.fire, shadow: 'rgba(7,8,13,0.9)' };
}
let LAST_SUB = null;
function layoutSub(b) {
  const P = parseSub(b.text), maxW = W - SAFE.left - SAFE.right - 40;
  const one = !P.serif && P.words.length === 1, size = P.serif ? 96 : one ? (/PERFECTO|ENSAYAR|CRISTAL/.test(b.text) ? 160 : 190) : 118;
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
  if (set === 'cards' && b.t0 < EV.mentira + 0.5) return null;          // las excusas van en las tarjetas; ¡MENTIRA! es el sello
  const L = layoutSub(b), bg = BG_OF[set] || 'dark', C = subColors(bg);
  const sh = shotAt(t).i, prefs = set === 'split' ? ['bottom'] : FLAT[set] ? ['top', 'upper', 'bottom'] : set === 'out' ? ['bottom', 'low'] : sh % 2 ? ['bottom', 'top', 'low', 'upper'] : ['top', 'bottom', 'upper', 'low'];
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
// ------------------------------------------------------------------ el cierre: ROMPE EL CRISTAL / HOY MISMO
function finalTitle(t, fr) {
  const t0 = SUBS[SUBS.length - 1].t1; if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 330); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 150px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s = Math.min(1, 830 / ctx.measureText('ROMPE EL CRISTAL').width); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillText('ROMPE EL CRISTAL', 8, 8); ctx.fillStyle = PK.fire; ctx.fillText('ROMPE EL CRISTAL', 0, 0);
  ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 500); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.mag; ctx.fillRect(-415, -72, 830, 144);
  ctx.font = `900 110px ${SANS}`; ctx.letterSpacing = '-1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 790 / ctx.measureText('HOY MISMO').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.cream; ctx.fillText('HOY MISMO', 0, 6);
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { glass: '#e8eeff', run: '#eceeff', wall: '#eef0ff', tremble: '#f0f0ff', jump: '#fffaf0', out: '#fffaf0' };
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
    particles(t, set, A, J);
    renderer.setViewport(0, 0, W, H);
    renderer.render(scene, camera);
    ctx.drawImage(glCanvas, 0, 0);
    if (J) headRect(J);
    const hl = [];
    if (J) { const ch = S(J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2])); const g = kin(t); hl.push([ch[0], ch[1], 160 + 220 * g, '255,120,0', 0.05 + 0.3 * g]); }
    const hit2 = EV.temblando + 0.3;
    if (set === 'tremble' && t >= hit2) { const p = S(V3(WX, 1.35, HZ)); hl.push([p[0], p[1], 700, '255,230,0', 0.3 + 0.7 * pulse(t, hit2, 0.3)]); }
    if ((set === 'jump' || set === 'out') && t >= BREAK()) { const p = S(V3(WX, 1.3, HZ)); if (p[2] < 1) hl.push([p[0], p[1], 900, '120,170,255', 0.9 * pulse(t, BREAK(), 0.5)]); }
    if (set === 'out' && J) { const ch = S(J.world(J.neck)); hl.push([ch[0], ch[1] + 120, 700, '255,230,0', 0.25 + 0.5 * pulse(t, EV.final, 0.5) * (t >= EV.final ? 1 : 0)]); }
    for (const h of hl) halo(...h);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set] || '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    vignette(set === 'out' ? 0.4 : 0.6);
    grain(0.35);
  }
  // destellos: el cristal que revienta
  const gf = Math.round(BREAK() * FPS);
  if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(255,250,220,${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); }
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return SAFE.top + 70; };
  if (set === 'glass' && t >= 7.16 && t < 12.44) { const y = 2024 + Math.min(3, Math.floor(3 * clamp(prog(t, EV.anos - 0.4, EV.anos + 0.8)) + 1e-6)); badge(`[ ${y} ]`, 540, bY(60), -0.035, y === 2027, 7.16, t, fr); }
  if (set === 'out' && t >= EV.hoy - 0.1 && t < SUBS[SUBS.length - 1].t1) badge('[ HOY ]', 540, bY(60), 0.03, true, EV.hoy - 0.1, t, fr);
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
  EV.drop = EV.drop || 23.68;
  buildPlans();
  for (const f of [`900 50px ${SANS}`, `italic 700 50px ${SERIF}`, `800 50px ${FONT}`]) await document.fonts.load(f);
  return { ok: 1 };
};
window.__dbg = () => ({ PL, camera, heroAt, scene, THREE, V3, EV, SUBS });
window.__ready = true;
