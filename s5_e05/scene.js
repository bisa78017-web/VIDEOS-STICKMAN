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

// ------------------------------------------------------------------ paleta T5 punk (E05: concierto punk + gasolina ácida)
// claves de color del póster: mag = rojo furia, fire = lima ácido, cyan = violeta eléctrico
const PK = { coal: '#08070D', mag: '#FF1F3D', fire: '#C8FF00', cyan: '#A855F7', violet: '#8A2BE2', cream: '#F4EFEA', gold: '#FFB703', yellow: '#C8FF00' };
const HX = SX, HZ = 0, FX = SX + 14, TX = SX + 28;
const PUNK_G = new THREE.Group(); scene.add(PUNK_G);
const BEAMS = [], GEARS = [], FLAMES = [], BLOCKS = [], DOUBTS = [], SPEAKER_CONES = [];
let IDEA = null, CARD3D = null, DOOR_L = null, DOOR_R = null, MOUTH = null, WAVE_RING = null, TOWER_N = 0;
const brickTex = (() => { const [c, g] = canvas(512, 512), r = mulberry32(41); g.fillStyle = '#1a1420'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < 512; x += 64) { const v = 30 + r() * 26; g.fillStyle = `rgb(${v + 10},${v * 0.7},${v + 14})`; g.fillRect(x + 2, y + 2, 60, 28); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '200,255,0' : '255,31,61'},${0.08 + r() * 0.1})`; g.font = `900 ${20 + r() * 40}px sans-serif`; g.fillText(['NO', 'X', '!!', 'ZZ', '★', 'A'][i % 6], r() * 480, r() * 512); }
  return cvTex(c, [4, 2]); })();
const floorTex = (() => { const [c, g] = canvas(512, 512), r = mulberry32(7); g.fillStyle = '#121016'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '90,80,110'},${r() * 0.25})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
  g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 3; for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
  return cvTex(c, [24, 6]); })();
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 16), stdM('#ffffff', { map: floorTex, roughness: 0.45, metalness: 0.3 })); floor.rotation.x = -Math.PI / 2; floor.position.set(SX + 14, 0, -1); PUNK_G.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(70, 14), stdM('#ffffff', { map: brickTex, roughness: 0.9 })); wall.position.set(SX + 14, 7, -6.5); PUNK_G.add(wall);
  const steel = stdM('#2a2832', { metalness: 0.8, roughness: 0.35 }), dark = stdM('#0e0d12', { roughness: 0.6 });
  // ---------------- escenario underground (x ≈ 0): tarima, amplis, truss con focos, haces violetas, humo, cables
  box(PUNK_G, stdM('#1c1a22', { roughness: 0.5, metalness: 0.4 }), HX - 7, HX + 7, 0, 0.02, -5.8, -3.2);
  const ampT = (() => { const [c, g] = canvas(256, 256); g.fillStyle = '#0c0b10'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#1e1c26'; for (const [x, y] of [[64, 64], [192, 64], [64, 192], [192, 192]]) { g.beginPath(); g.arc(x, y, 54, 0, 7); g.fill(); g.strokeStyle = '#3a3646'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#08070b'; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); g.fillStyle = '#1e1c26'; } return cvTex(c); })();
  for (const [x, h] of [[HX - 5.4, 2], [HX - 4.2, 3], [HX + 4.6, 2.6], [HX + 5.8, 1.8]]) for (let y = 0; y < h; y += 1) { const m = box(PUNK_G, stdM('#ffffff', { map: ampT, roughness: 0.7 }), x - 0.55, x + 0.55, y, y + 0.98, -5.6, -4.8); SPEAKER_CONES.push(m); }
  for (const x of [HX - 6.5, HX + 6.5]) box(PUNK_G, steel, x - 0.12, x + 0.12, 0, 7, -4.6, -4.36);
  box(PUNK_G, steel, HX - 6.6, HX + 6.6, 6.8, 7.05, -4.6, -4.36);
  for (let i = 0; i < 7; i++) {
    const x = HX - 5.4 + i * 1.8, c = i % 3 === 1 ? PK.fire : i % 3 === 2 ? PK.mag : PK.violet;
    const lamp = box(PUNK_G, dark, x - 0.16, x + 0.16, 6.3, 6.75, -4.6, -4.2); glowSprite(PUNK_G, x, 6.4, -4.1, 0.9, c, 0.9);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 7, 24, 1, true), new THREE.MeshBasicMaterial({ color: col(c), transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    cone.position.set(x, 3, -3.2); cone.renderOrder = 6; PUNK_G.add(cone); BEAMS.push({ m: cone, x, ph: i * 1.3 });
  }
  const cableM = stdM('#050507', { roughness: 0.8 });
  for (let k = 0; k < 6; k++) { const pts = []; for (let s = 0; s <= 20; s++) { const u = s / 20; pts.push(V3(HX - 6 + k * 2.2 + u * 1.5, 0.03, -5 + u * 6 + 0.3 * Math.sin(u * 9 + k))); } const cb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.025, 6), cableM); PUNK_G.add(cb); }
  const mic = box(PUNK_G, steel, HX + 3.2, HX + 3.24, 0, 1.5, -3.9, -3.86);
  for (const [x, z] of [[HX - 3, -2], [HX + 1.5, -3.2], [HX - 6, 1], [HX + 6, -1]]) fogPlane(PUNK_G, x, 1.2, z, 7, 2.6, '#5a2a9a', 0.35);
  // la idea luminosa (plano verde ácido con retícula)
  const ideaT = (() => { const [c, g] = canvas(256, 192); g.fillStyle = 'rgba(200,255,0,0.25)'; g.fillRect(0, 0, 256, 192); g.strokeStyle = '#d8ff40'; g.lineWidth = 3; g.strokeRect(4, 4, 248, 184); g.lineWidth = 1.5; for (let x = 0; x < 256; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 192); g.stroke(); } for (let y = 0; y < 192; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
    g.lineWidth = 5; g.strokeStyle = '#ffffff'; g.beginPath(); g.moveTo(40, 150); g.lineTo(90, 70); g.lineTo(140, 110); g.lineTo(210, 40); g.stroke(); return cvTex(c); })();
  IDEA = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), new THREE.MeshBasicMaterial({ map: ideaT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); IDEA.renderOrder = 9; PUNK_G.add(IDEA);
  // ---------------- la caldera punk (x ≈ 14): horno con boca al rojo, tuberías, manómetros, engranajes
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.2, 5, 32), stdM('#2a1a2e', { metalness: 0.7, roughness: 0.35 })); boiler.position.set(FX + 2.0, 2.5, -1.6); PUNK_G.add(boiler);
  for (const y of [0.6, 2.4, 4.2]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.09, 8, 48), stdM('#6a3aa0', { metalness: 0.8, roughness: 0.3 })); ring.rotation.x = Math.PI / 2; ring.position.set(FX + 2.0, y, -1.6); PUNK_G.add(ring); }
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; const rv = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), steel); rv.position.set(FX + 2.0 + Math.cos(a) * 2.13, 2.4, -1.6 + Math.sin(a) * 2.13); PUNK_G.add(rv); }
  const mouthT = (() => { const [c, g] = canvas(256, 256); const gr = g.createRadialGradient(128, 150, 10, 128, 150, 140); gr.addColorStop(0, '#fff6c0'); gr.addColorStop(0.3, '#ffb703'); gr.addColorStop(0.65, '#ff1f3d'); gr.addColorStop(1, '#3a0610'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return cvTex(c); })();
  MOUTH = new THREE.Mesh(new THREE.CircleGeometry(0.95, 32), new THREE.MeshBasicMaterial({ map: mouthT, toneMapped: false })); MOUTH.position.set(FX + 0.4, 1.25, -0.9); MOUTH.rotation.y = -0.9; PUNK_G.add(MOUTH);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.12, 10, 40), stdM('#8a8a96', { metalness: 0.9, roughness: 0.25 })); lip.position.copy(MOUTH.position); lip.rotation.y = -0.9; PUNK_G.add(lip);
  for (let k = 0; k < 6; k++) { const s = glowSprite(PUNK_G, FX + 0.5, 1.4, -0.8, 1.2, k % 2 ? PK.mag : PK.gold, 0.0); FLAMES.push(s); }
  const pipeM = stdM('#3a2a48', { metalness: 0.8, roughness: 0.3 });
  for (const [x, y, z, len, rx, rz] of [[FX + 2, 6.0, -1.6, 3, 0, 0], [FX + 3.6, 3.5, -3, 6, 0, Math.PI / 2], [FX - 1.2, 5.6, -3.4, 7, 0, Math.PI / 2], [FX + 4.6, 2.5, -1, 5, 0, 0]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, len, 16), pipeM); p.position.set(x, y, z); p.rotation.set(rx, 0, rz); PUNK_G.add(p); }
  const gauge = (x, y, z) => { const [c, g] = canvas(128, 128); g.fillStyle = PK.cream; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.strokeStyle = PK.mag; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 48, 0.2, 1.2); g.stroke(); const m = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), basic(col('#ffffff'), { map: cvTex(c) })); m.position.set(x, y, z); PUNK_G.add(m); return m; };
  gauge(FX + 1.2, 3.6, -0.2); gauge(FX - 0.6, 2.6, -3.3);
  const gearShape = (R, teeth, hole) => { const sh = new THREE.Shape(); for (let k = 0; k <= teeth * 4; k++) { const a = k / (teeth * 4) * Math.PI * 2, rr = (k % 4 < 2) ? R : R * 0.84; k ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); sh.holes.push(h); return sh; };
  [[FX - 3.2, 3.4, -5.6, 1.8, 16, PK.violet, 0.5], [FX - 0.6, 4.6, -5.7, 1.2, 12, PK.gold, -0.75], [FX + 5.2, 4.2, -5.6, 2.2, 18, PK.mag, 0.4], [FX - 5.4, 1.6, -5.5, 1.1, 10, PK.fire, -0.9]].forEach(([x, y, z, R, n, c, sp]) => {
    const g = new THREE.Mesh(new THREE.ExtrudeGeometry(gearShape(R, n, R * 0.25), { depth: 0.3, bevelEnabled: false }), stdM(c, { metalness: 0.6, roughness: 0.35, emissive: col(c), emissiveIntensity: 0.15 })); g.position.set(x, y, z); PUNK_G.add(g); GEARS.push({ g, sp });
  });
  fogPlane(PUNK_G, FX, 0.8, -2.5, 14, 2.2, '#6a1a3a', 0.3);
  // la tarjeta «ESTÁS LOCO» y la puerta gris (se parte en dos) que van al fuego
  CARD3D = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), new THREE.MeshStandardMaterial({ map: labelTex([{ t: '«estás loco»', size: 60, y: 100, c: '#111', wt: 700 }], 512, 300, { bg: '#d8d4d0' }), side: THREE.DoubleSide, roughness: 0.8 })); CARD3D.visible = false; PUNK_G.add(CARD3D);
  const doorT = (() => { const [c, g] = canvas(128, 256); g.fillStyle = '#7a7a82'; g.fillRect(0, 0, 128, 256); g.strokeStyle = '#4a4a52'; g.lineWidth = 6; g.strokeRect(14, 16, 100, 100); g.strokeRect(14, 136, 100, 104); g.fillStyle = '#2a2a30'; g.beginPath(); g.arc(104, 130, 7, 0, 7); g.fill(); g.fillStyle = '#ff1f3d'; g.font = '900 26px sans-serif'; g.fillText('NO', 40, 76); return cvTex(c); })();
  const half = (side) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.0, 0.06), [stdM('#5a5a62'), stdM('#5a5a62'), stdM('#5a5a62'), stdM('#5a5a62'), stdM('#ffffff', { map: doorT }), stdM('#ffffff', { map: doorT })]); m.position.x = side * 0.225; g.add(m); g.visible = false; PUNK_G.add(g); return g; };
  DOOR_L = half(-1); DOOR_R = half(1);
  // ---------------- el taller y la obra (x ≈ 28): bloques luminosos que se apilan hasta un rascacielos dorado/violeta/lima
  const r = mulberry32(5), bc = [PK.gold, PK.violet, PK.fire, PK.gold, PK.mag];
  for (let lv = 0; lv < 22; lv++) {
    const w = 3.0 - lv * 0.09, n = lv < 2 ? 3 : 2;
    for (let k = 0; k < n; k++) for (let q = 0; q < 2; q++) {
      const c = bc[(lv + k * 2 + q) % bc.length], bw = w / n, x0 = TX + 0.6 - w / 2 + k * bw, z0 = -2.6 - w / 2 + q * w / 2;
      const m = box(PUNK_G, new THREE.MeshStandardMaterial({ color: col('#15131c'), emissive: col(c), emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.4 }), x0 + 0.03, x0 + bw - 0.03, lv * 0.62, lv * 0.62 + 0.58, z0 + 0.03, z0 + w / 2 - 0.03);
      m.visible = false; BLOCKS.push({ m, lv, i: BLOCKS.length, by: lv * 0.62 });
    }
  }
  TOWER_N = BLOCKS.length;
  // bloques sueltos que él coloca (los primeros, cerca de él)
  for (let k = 0; k < 5; k++) { const c = bc[k % bc.length], m = box(PUNK_G, new THREE.MeshStandardMaterial({ color: col('#15131c'), emissive: col(c), emissiveIntensity: 1.1, roughness: 0.3 }), -0.22, 0.22, 0, 0.44, -0.22, 0.22); m.visible = false; BLOCKS.push({ m, small: k }); }
  for (const [x, z, h] of [[TX - 6, -5, 9], [TX + 6, -5.2, 7], [TX + 8, -3, 5]]) { box(PUNK_G, steel, x - 0.15, x + 0.15, 0, h, z - 0.15, z + 0.15); glowSprite(PUNK_G, x, h, z + 0.2, 1.4, PK.violet, 0.7); }
  for (const [x, z] of [[TX - 4, -1.5], [TX - 5, 0.8]]) { box(PUNK_G, stdM('#2a2430', { roughness: 0.7 }), x - 0.5, x + 0.5, 0, 0.9, z - 0.4, z + 0.4); box(PUNK_G, stdM('#3a3040'), x - 0.6, x + 0.6, 0.9, 1.0, z - 0.5, z + 0.5); }
  WAVE_RING = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 8, 80), new THREE.MeshBasicMaterial({ color: col(PK.fire), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); WAVE_RING.rotation.x = Math.PI / 2; WAVE_RING.position.set(TX + 0.6, 1.0, -1.3); WAVE_RING.renderOrder = 8; PUNK_G.add(WAVE_RING);
  // tarjetas de duda que la onda barre
  ['«imposible»', '«estás loco»', '«no vas a durar»', '«jajaja»', '«te equivocas»', '«1 semana máx.»'].forEach((s, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.34), new THREE.MeshStandardMaterial({ map: labelTex([{ t: s, size: 54, y: 90, c: '#111', wt: 700 }], 512, 190, { bg: i % 2 ? '#d8d4d0' : '#f4efea' }), side: THREE.DoubleSide, roughness: 0.8 }));
    m.visible = false; PUNK_G.add(m); DOUBTS.push({ m, x: TX + 2.4 + (i % 3) * 1.3, y: 2.1 + (i % 2) * 0.7 + (i > 2 ? 0.4 : 0), z: -1.2 - (i % 3) * 0.6, ph: i * 1.7, vx: 4 + i * 0.7, vy: 2 + (i % 3), spin: 6 + i });
  });
  fogPlane(PUNK_G, TX, 1, -3.5, 14, 2.4, '#3a1a6a', 0.3);
}
const stageKey = new THREE.SpotLight(col('#c8a0ff'), 0, 16, 0.5, 0.6, 1.2); stageKey.position.set(HX - 1, 7, 3); stageKey.target.position.set(HX + 0.5, 0.8, -0.8); PUNK_G.add(stageKey, stageKey.target);
const violetL = plight(PUNK_G, '#8a2be2', 20, 16, HX + 1, 4, -3);
const limeL = plight(PUNK_G, '#c8ff00', 0, 10, HX - 3, 3, -3);
const fireL = plight(PUNK_G, '#ff5a20', 30, 12, FX + 0.4, 1.5, 0.2);
const towerL = plight(PUNK_G, '#ffb703', 0, 22, TX + 0.6, 6, 1.5);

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
const PLW = actorPlane(7, 2048, 18);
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

const T = { END: 43.8, ECU: 9.26, GAS: 12.07, FURN: 14.4, COMM: 23.65, SHH: 30.23, BUILD: 31.4, TOWER: 33.46, FINAL: 39.78 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['stage', 0], ['ecu', 'ECU'], ['gas', 'GAS'], ['furnace', 'FURN'], ['comm', 'COMM'], ['shh', 'SHH'], ['build', 'BUILD'], ['tower', 'TOWER'], ['final', 'FINAL']];
function setAt(t) { let s = 'stage'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { ecu: 1, gas: 1, comm: 1, shh: 1, final: 1 };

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
  // E05
  hold: { lean: 2, head: 12, ua_l: 52, fa_l: 48, ua_r: 62, fa_r: 42, th_l: -4, sh_l: 0, th_r: 6, sh_r: 0 },
  windup: { lean: -12, head: -8, ua_l: 40, fa_l: 30, ua_r: -140, fa_r: -30, th_l: -16, sh_l: 0, th_r: 18, sh_r: -6 },
  throwF: { lean: 20, head: -6, ua_l: -24, fa_l: 30, ua_r: 105, fa_r: 0, th_l: -22, sh_l: -8, th_r: 26, sh_r: -8 },
  laugh: { lean: -12, head: -22, ua_l: 24, fa_l: 100, ua_r: 86, fa_r: 0, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  place: { lean: 24, head: 20, ua_l: 70, fa_l: 30, ua_r: 80, fa_r: 25, th_l: -16, sh_l: -12, th_r: 18, sh_r: -14 },
  carry: { lean: -2, head: 4, ua_l: 40, fa_l: 80, ua_r: 46, fa_r: 76, th_l: -10, sh_l: 0, th_r: 12, sh_r: -6 },
  flyAway: { lean: -40, head: 30, ua_l: 150, fa_l: 30, ua_r: 120, fa_r: 40, th_l: 40, sh_l: -60, th_r: 70, sh_r: -40 },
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
// ------------------------------------------------------------------ coreografía del héroe (E05)
const STAGE_X = HX, FURN_X = FX - 1.5, DOOR_X = FX - 0.72, BUILD_X = TX - 2.6, TOWER_HX = TX - 1.7;
const THR1 = () => EV.al1 - 0.12, FL1 = () => THR1() + 0.2;            // tarjeta lanzada / llamarada 1
const KICK = () => EV.al2 - 0.5, FL2 = () => EV.al2;                   // patada a la puerta / llamarada 2
const OVER = () => EV.combustible - 0.36;                              // la máquina revienta en OVERDRIVE
const PLACE = (k) => EV.trabaja + 0.36 * k;                            // bloques que coloca frenético
function buildPlans() {}
const kin = (t) => clamp(0.5 * smooth(prog(t, T.GAS, T.GAS + 0.6)) + 0.5 * smooth(prog(t, OVER(), OVER() + 0.6)));
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0 });
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'stage') {
    // de perfil sosteniendo la idea luminosa, mientras se ríen de él; levanta la vista al final
    x = STAGE_X; p = breathe(PS.hold, t, 0.7); p.head = lerp(12, -4, smooth(prog(t, 6.6, 8.6)));
    y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = t < 6.6 ? 'unsure' : 'calm';
  } else if (set === 'furnace') {
    x = FURN_X; z = -0.1; const u1 = prog(t, EV.burla - 0.1, EV.burla + 0.3), w1 = smooth(prog(t, THR1() - 0.32, THR1() - 0.08)), f1 = smooth(prog(t, THR1() - 0.08, THR1() + 0.06)), b1 = smooth(prog(t, THR1() + 0.35, THR1() + 0.8));
    p = breathe(PS.fists, t, 0.6);
    p = mix(p, { ...PS.hold, ua_l: 10, fa_l: 40, head: 4 }, smooth(u1)); p = mix(p, PS.windup, w1); p = mix(p, PS.throwF, f1); p = mix(p, breathe(PS.fists, t, 0.6), b1);
    // la patada que parte la puerta
    const k0 = smooth(prog(t, KICK() - 0.28, KICK() - 0.04)), k1 = smooth(prog(t, KICK() + 0.12, KICK() + 0.45));
    p = mix(p, PS.kick, k0 * (1 - k1));
    // la máquina ruge: puños arriba
    p = mix(p, breathe(PS.power, t, 0.8), smooth(prog(t, OVER() - 0.3, OVER())));
    y = supportDepth(PS.stand) + 0.02;
    if (k0 * (1 - k1) > 0.05) { r.legW.push({ side: 'l', amt: 1, w: V3(x - 0.14, 0, z) }); y = supportDepth({ ...PS.stand }) + 0.02; }
    else plant(x, 0, z, -0.16, 0.16);
    r.mood = t >= OVER() ? 'shout' : f1 > 0.3 || k0 > 0.3 ? 'shout' : 'fierce';
  } else if (set === 'build') {
    // trabaja como un animal: levanta y coloca bloques luminosos a toda velocidad
    x = BUILD_X; const ph = Math.max(0, t - PLACE(0) + 0.2) / 0.36, c = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2);
    p = mix(PS.carry, PS.place, t < PLACE(0) - 0.2 ? 0 : c); p.lean += 2 * Math.sin(t * 20);
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.2, 0.18); r.mood = 'fierce';
  } else if (set === 'tower') {
    // de pie ante su obra colosal; con la onda expansiva, aura y puños arriba
    x = TOWER_HX; const w = smooth(prog(t, EV.wave - 0.3, EV.wave)), fin = smooth(prog(t, EV.traguen - 0.3, EV.traguen));
    p = mix(breathe(PS.fists, t, 0.7), breathe(PS.power, t, 0.7), w);
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.18, 0.18); r.mood = w > 0.5 ? 'shout' : 'fierce';
  } else { x = 0; y = 1; r.alpha = 0; p = PS.stand; }
  if (!FLAT[set]) { const g = kin(t); r.cracks = 1.8 * g; r.spark = g; r.gold = 0.12 * g; }
  r.pose = p; r.plan = null;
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
MOOD.mock = { open: 0.7, smile: 0.9, brow: -0.2 };

// ------------------------------------------------------------------ el mundo: haces del escenario, la caldera que traga, la obra que crece y la onda expansiva
const pp = (a, b, u) => a.clone().lerp(b, u);
function arc3(a, b, h, u) { const p = pp(a, b, u); p.y += h * Math.sin(Math.PI * u); return p; }
function towerGrow(t, set) { return set === 'tower' ? 0.12 + 0.88 * easeInOut(prog(t, T.TOWER + 0.1, EV.wave)) : set === 'build' ? 0.06 + 0.06 * prog(t, T.BUILD, T.TOWER) : 0; }
function updateWorld(t, set) {
  PUNK_G.visible = true;
  for (const B of BEAMS) { B.m.rotation.z = 0.35 * Math.sin(t * 0.9 + B.ph); B.m.material.opacity = set === 'stage' ? 0.08 + 0.04 * Math.sin(t * 3 + B.ph) : 0.05; }
  const rev = set === 'furnace' ? 1 + 7 * smooth(prog(t, OVER() - 0.3, OVER() + 0.5)) : 1;
  for (const G of GEARS) G.g.rotation.z = G.sp * (t + (set === 'furnace' ? 3 * Math.max(0, t - OVER()) * smooth(prog(t, OVER(), OVER() + 0.5)) * 2 : 0));
  // llamas en la boca de la caldera: titilan y estallan con cada cosa que entra
  const fl = set === 'furnace' ? Math.max(pulse(t, FL1(), 0.5), pulse(t, FL2(), 0.6), smooth(prog(t, OVER() - 0.2, OVER() + 0.4)) * 0.8) : 0;
  FLAMES.forEach((s, i) => {
    const ph = t * (7 + i) + i * 2, big = 1 + 2.2 * fl;
    s.position.set(FX + 0.45 + 0.1 * Math.sin(ph), 1.3 + 0.35 * i * 0.3 * big + 0.1 * Math.sin(ph * 1.3), -0.75);
    s.scale.setScalar((0.9 + 0.25 * Math.sin(ph)) * big * (0.8 + 0.1 * i));
    const c = t >= FL2() && t < FL2() + 0.9 ? (i % 2 ? PK.violet : PK.gold) : t >= FL1() && t < FL1() + 0.8 ? (i % 2 ? PK.mag : PK.fire) : (i % 2 ? PK.mag : PK.gold);
    s.material.color.set(c); s.material.opacity = set === 'furnace' ? 0.45 + 0.35 * fl : 0;
  });
  // la puerta gris: de pie; la patada la parte y las dos mitades vuelan a la caldera
  const dBase = V3(DOOR_X, 0, -0.25), mouth = V3(FX + 0.35, 1.2, -0.85);
  for (const [D, s] of [[DOOR_L, -1], [DOOR_R, 1]]) {
    D.visible = set === 'furnace' && t < FL2();
    if (!D.visible) continue;
    if (t < KICK()) { D.position.set(DOOR_X, 1.0, -0.25); D.rotation.set(0, 0, 0); continue; }
    const u = easeIn(prog(t, KICK(), FL2())), a = V3(DOOR_X + s * 0.23, 1.0, -0.25);
    D.position.copy(arc3(a, mouth, 0.9 + 0.3 * s, u)); D.rotation.set(0, s * 1.4 * u, s * 0.6 + 4 * u * s); D.scale.setScalar(1 - 0.6 * u);
  }
  // la obra: crece por niveles, los bloques se encienden al llegar
  const g = towerGrow(t, set), lvMax = g * 22;
  for (const B of BLOCKS) {
    if (B.small !== undefined) {
      const k = B.small, t0 = PLACE(k), on = (set === 'build' && t >= t0 - 0.12) || set === 'tower';
      B.m.visible = on; if (!on) continue;
      const col2 = k % 2, lvl = Math.floor(k / 2), u = set === 'build' ? easeOut(prog(t, t0 - 0.12, t0)) : 1;
      B.m.position.set(BUILD_X + 0.8 + col2 * 0.48, lvl * 0.44 + 0.22 + (1 - u) * 0.5, HZ - 0.1); B.m.scale.setScalar(set === 'tower' ? 0.001 : 1);
      if (set === 'tower') B.m.visible = false;
      continue;
    }
    B.m.visible = B.lv < lvMax; if (!B.m.visible) continue;
    const pop = clamp(lvMax - B.lv); B.m.scale.set(1, Math.max(0.05, pop), 1); B.m.position.y = B.by + 0.29 * Math.max(0.05, pop);
    B.m.material.emissiveIntensity = 0.7 + 0.5 * pulse(t, EV.wave, 0.5) * (t >= EV.wave ? 1 : 0) + 0.2 * Math.sin(t * 4 + B.lv * 0.5);
  }
  // la onda expansiva
  const dw = t - EV.wave; WAVE_RING.visible = set === 'tower' && dw >= 0 && dw < 1.2;
  if (WAVE_RING.visible) { const R = 0.5 + dw * 14; WAVE_RING.scale.set(R, R, 1 + dw * 6); WAVE_RING.material.opacity = 1 - dw / 1.2; }
  for (const D of DOUBTS) {
    D.m.visible = set === 'tower' && (dw < 0 || dw < 1.6); if (!D.m.visible) continue;
    if (dw < 0) { D.m.position.set(D.x, D.y + 0.1 * Math.sin(t * 2 + D.ph), D.z); D.m.rotation.set(0, 0.2 * Math.sin(t + D.ph), 0.1 * Math.sin(t * 1.5 + D.ph)); D.m.quaternion.copy(camera.quaternion); continue; }
    const hit = Math.max(0, dw - (D.x - TX) * 0.05);
    D.m.position.set(D.x + D.vx * hit, D.y + D.vy * hit - 4.9 * hit * hit * 0.5, D.z + 0.6 * hit); D.m.rotation.set(D.spin * hit * 0.5, D.spin * hit, D.spin * hit * 0.3);
  }
}
// la tarjeta en su mano: se agarra, se lanza en arco y desaparece en la boca de la caldera
function postActor(t, set, A, J) {
  CARD3D.visible = false; IDEA.visible = false;
  if (set === 'stage' && J) {
    const h = J.world([(J.ha_l[0] + J.ha_r[0]) / 2, (J.ha_l[1] + J.ha_r[1]) / 2]);
    IDEA.visible = true; IDEA.position.set(h.x + 0.12, h.y + 0.14, h.z + 0.12); IDEA.quaternion.copy(camera.quaternion);
    IDEA.material.opacity = 0.85 + 0.15 * Math.sin(t * 6);
  }
  if (set === 'furnace' && t >= EV.burla - 0.1 && t < FL1()) {
    CARD3D.visible = true;
    const mouth = V3(FX + 0.35, 1.25, -0.85);
    if (t < THR1() || !J) { const h = J ? J.world(J.ha_r) : A.hip; CARD3D.position.set(h.x + 0.05, h.y + 0.1, h.z + 0.08); CARD3D.quaternion.copy(camera.quaternion); CARD3D.rotateZ(-0.2); }
    else { const h0 = V3(FURN_X + 0.4, 1.7, -0.02), u = prog(t, THR1(), FL1()); CARD3D.position.copy(arc3(h0, mouth, 0.5, u)); CARD3D.rotation.set(0, 6 * u, 9 * u); CARD3D.scale.setScalar(1 - 0.5 * u); }
  }
}
// ------------------------------------------------------------------ los que se burlan: siluetas grises en semicírculo que lo señalan riéndose; en la torre, la onda los barre
const MOCK_POS = [[2.07, -1.34], [1.56, -1.94], [0.75, -2.3], [-0.75, -2.3], [-1.56, -1.94], [-2.07, -1.34]];
function drawMockers(t, fr, set) {
  let figs; PLW.m.visible = false; PL[3].m.visible = false;
  if (set === 'stage') {
    figs = MOCK_POS.map(([dx, dz], i) => {
      const x = HX + dx, zz = dz, bob = Math.sin(t * 11 + i * 1.7);
      const p = { ...PS.laugh, lean: PS.laugh.lean + 5 * bob, head: PS.laugh.head + 6 * bob, ua_r: i % 2 ? 86 : 70 };
      const y = supportDepth(p) + 0.02 + 0.015 * Math.abs(bob);
      return { hip: V3(x, y, zz), pose: p, fs: dx < 0 ? 1 : -1, seed: 50 + i * 7, st: ST_GRAY, alpha: 1, s: 0.92 + 0.06 * (i % 3), ikW: [], legW: [{ side: 'r', amt: 1, w: V3(x + 0.12, 0, zz) }, { side: 'l', amt: 1, w: V3(x - 0.12, 0, zz) }], face: MOOD.mock, shadow: 0.5 };
    });
    return drawGroup(PL[3], figs, V3(HX, 1.0, -1.9), fr);
  }
  if (set === 'tower') {
    const dw = t - EV.wave;
    figs = [[3.2, 0.2], [4.3, -0.4], [5.3, 0.3], [6.2, -0.6]].map(([dx, dz], i) => {
      const x0 = TX + dx, hit = Math.max(0, dw - dx * 0.05), bob = Math.sin(t * 11 + i * 1.7);
      if (dw < 0 || hit <= 0) { const p = { ...PS.laugh, lean: PS.laugh.lean + 5 * bob, head: PS.laugh.head + 6 * bob }; return { hip: V3(x0, supportDepth(p) + 0.02, dz), pose: p, fs: -1, seed: 60 + i * 5, st: ST_GRAY, alpha: 1, s: 0.95, ikW: [], legW: [{ side: 'r', amt: 1, w: V3(x0 + 0.12, 0, dz) }, { side: 'l', amt: 1, w: V3(x0 - 0.12, 0, dz) }], face: MOOD.mock, shadow: 0.5 }; }
      const vx = 6 + i, vy = 3.2 + 0.6 * (i % 2), y0 = supportDepth(PS.flyAway) + 0.02, yy = y0 + vy * hit - 4.9 * hit * hit;
      return { hip: V3(x0 + vx * hit, Math.max(y0, yy), dz), pose: PS.flyAway, fs: -1, seed: 60 + i * 5, st: ST_GRAY, alpha: 1 - smooth(prog(hit, 0.6, 1.0)), s: 0.95, ikW: [], legW: [], face: MOOD.hurt || MOOD.shout, shadow: 0.2 };
    });
    return drawGroup(PLW, figs, V3(TX + 9, 2.4, -0.2), fr);
  }
  PL[3].m.visible = false; PLW.m.visible = false; return [];
}
// ------------------------------------------------------------------ estilo del héroe: crema y tinta; venas kintsugi en lima ácido
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#09090b' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'furnace' ? rimC('rgba(255,120,60,0.95)', 1, 1.6) : set === 'tower' ? rimC('rgba(255,183,3,0.95)', 1, 1.6) : rimC('rgba(168,85,247,0.95)', 1);
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(200,255,0,${0.3 + 0.5 * g})` : 'rgba(168,85,247,0.35)', rim, face: face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) }) };
}
// ------------------------------------------------------------------ cielo: sala cerrada (el fondo es la pared de ladrillo; el cielo solo asoma arriba)
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const stops = set === 'tower' ? [[0, '#0a0614'], [0.45, '#2a0e4a'], [0.5, '#ffb703'], [0.53, '#8a2be2'], [1, '#050308']] : [[0, '#050308'], [0.5, '#140a24'], [1, '#050308']];
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; MOUNT.forEach((m) => { m.visible = false; }); CLOUDS.forEach((m) => { m.visible = false; });
  starPts.visible = false; RAINL.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; perfil o 3/4 de lado, nunca desde atrás)
const SHOTS = [
  [0, 'sWide'], [4.64, 'sClose'], [6.58, 'sMock'], [T.ECU, 'flat'], [T.FURN, 'fSide'], [19.06, 'fRoar'], [T.COMM, 'flat'],
  [T.BUILD, 'build'], [T.TOWER, 'tLow'], [36.3, 'tWave'], [37.58, 'tHero'], [T.FINAL, 'flat'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b);
  switch (sh.key) {
    case 'sWide': { const e = easeOut(u(0, 4.64)); return { tx: HX + 0.1, ty: 1.3, tz: -1.0, d: lerp(8.4, 7.4, e), yaw: lerp(0.12, 0.04, e), el: lerp(0.14, 0.08, e) }; }
    case 'sClose': { const e = u(4.64, 6.58); return { tx: STAGE_X + 0.15, ty: 1.35, tz: HZ, d: lerp(2.6, 2.3, e), yaw: 0.45, el: 0.04 }; }
    case 'sMock': { const e = u(6.58, T.ECU); return { tx: HX + 1.0, ty: 1.3, tz: -1.3, d: lerp(5.2, 4.6, e), yaw: -0.16, el: 0.06 }; }
    case 'fSide': { const e = u(T.FURN, 19.06); return { tx: FX - 0.55, ty: 1.4, tz: -0.3, d: lerp(5.4, 5.0, e), yaw: 0.06, el: 0.06 }; }
    case 'fRoar': { const e = easeOut(u(19.06, T.COMM)); return { tx: FX - 0.7, ty: lerp(1.6, 1.9, e), tz: -0.4, d: lerp(5.6, 6.6, e), yaw: 0.18, el: lerp(0.08, 0.14, e) }; }
    case 'build': { const e = u(T.BUILD, T.TOWER); return { tx: BUILD_X + 0.55, ty: 1.05, tz: HZ, d: lerp(3.3, 3.0, e), yaw: 0.15, el: 0.05 }; }
    case 'tLow': { const e = easeInOut(u(T.TOWER, 36.3)); return { tx: TX - 0.5, ty: lerp(2.6, 5.0, e), tz: -0.8, d: lerp(9.0, 11.5, e), yaw: 0.18, el: lerp(-0.14, -0.06, e) }; }
    case 'tWave': { const e = easeOut(u(36.3, 37.58)); return { tx: TX + 2.6, ty: 2.6, tz: -0.6, d: lerp(10.5, 11.5, e), yaw: 0.08, el: 0.04 }; }
    case 'tHero': { const e = u(37.58, T.FINAL); return { tx: TOWER_HX + 0.7, ty: lerp(2.0, 2.3, e), tz: -0.3, d: lerp(6.4, 7.0, e), yaw: 0.16, el: -0.1 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
function shakeAmt(t) {
  return 0.04 * pulse(t, FL1(), 0.25) + 0.05 * pulse(t, FL2(), 0.3) + 0.05 * pulse(t, OVER(), 0.4) + (t >= OVER() && t < T.COMM ? 0.008 : 0) + 0.07 * pulse(t, EV.wave, 0.4) + 0.012 * (t >= T.BUILD && t < T.TOWER ? 1 : 0);
}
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
  stageKey.intensity = 0; violetL.intensity = 0; limeL.intensity = 0; fireL.intensity = 0; towerL.intensity = 0;
  hemi.color.set('#6a4aa0'); hemi.groundColor.set('#0a0610'); hemi.intensity = 0.55;
  keyL.intensity = 0.5; keyL.color.set('#e0d0ff'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set(g > 0.05 ? '#c8ff00' : '#b890ff'); heroL.intensity = 1.0 + 2.0 * g;
  if (set === 'stage') { stageKey.intensity = 60; violetL.intensity = 26 + 6 * Math.sin(t * 4); limeL.intensity = 6 + 4 * Math.sin(t * 7); F('#120820', 0.035); }
  else if (set === 'furnace') {
    const fl = Math.max(pulse(t, FL1(), 0.4), pulse(t, FL2(), 0.5));
    fireL.intensity = 30 + 8 * Math.sin(t * 13) + 70 * fl + 40 * smooth(prog(t, OVER(), OVER() + 0.4)); fireL.color.set(t >= FL2() && t < FL2() + 0.8 ? '#b060ff' : t >= FL1() && t < FL1() + 0.6 ? '#d8ff40' : '#ff5a20');
    violetL.intensity = 10; violetL.position.set(FX - 3, 4, -3); hemi.color.set('#a04a60'); F('#1a0810', 0.03);
  } else if (set === 'build' || set === 'tower') {
    towerL.intensity = 30 + 50 * towerGrow(t, set) + 80 * pulse(t, EV.wave, 0.5) * (t >= EV.wave ? 1 : 0); violetL.intensity = 14; violetL.position.set(TX - 4, 5, -2);
    hemi.color.set('#8a6ac0'); heroL.color.set('#ffd060'); F('#100a1c', 0.022);
  }
  renderer.toneMappingExposure = 1.3;
}
// ------------------------------------------------------------------ partículas: humo del escenario, brasas de la caldera, chispas lima/oro, onda expansiva
function particles(t, set, A, J) {
  for (let i = 0; i < MIST_N; i++) mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'stage') { const ph = (t * (0.04 + 0.05 * s.e) + s.a) % 1; o = [HX - 5 + s.b * 10 + 0.3 * Math.sin(t * 0.5 + s.d * 6), 0.2 + ph * 5, -4 + s.c * 5, i % 3 ? [0.75, 0.55, 1] : [0.8, 1, 0.3], 0.5 * Math.sin(Math.PI * ph), 0.008 + 0.01 * s.e]; }
    else if (set === 'furnace') { const sp = t >= OVER() ? 2.2 : 1, ph = (t * (0.3 + 0.4 * s.e) * sp + s.a) % 1; o = [FX + 0.3 - s.b * 4 * (t >= OVER() ? 2 : 1) + 0.2 * Math.sin(t * 3 + s.d * 9), 0.4 + ph * 5, -2.5 + s.c * 3, i % 4 === 0 ? [0.8, 1, 0.2] : [1, 0.55 + 0.3 * s.d, 0.15], 0.9 * Math.sin(Math.PI * ph), 0.01 + 0.014 * s.e]; }
    else if (set === 'build' || set === 'tower') { const ph = (t * (0.06 + 0.1 * s.e) + s.a) % 1, c = [[1, 0.72, 0.01], [0.66, 0.33, 0.97], [0.78, 1, 0]][i % 3]; o = [TX - 6 + s.b * 14, ph * 9, -4 + s.c * 6, c, 0.6 * Math.sin(Math.PI * ph), 0.01 + 0.014 * s.e]; }
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const bursts = [], mouth = V3(FX + 0.4, 1.3, -0.8);
  if (set === 'furnace') { if (t >= FL1()) bursts.push([FL1(), mouth, 1.6, [1, 0.15, 0.25], [0.8, 1, 0]]); if (t >= FL2()) bursts.push([FL2(), mouth, 2.0, [0.6, 0.2, 1], [1, 0.72, 0]]); if (t >= OVER()) bursts.push([OVER(), mouth.clone().add(V3(-1, 1, 0)), 2.4, [0.8, 1, 0], [1, 0.72, 0]]); }
  if (set === 'build') for (let k = 0; k < 5; k++) if (t >= PLACE(k)) bursts.push([PLACE(k), V3(BUILD_X + 0.8 + (k % 2) * 0.48, Math.floor(k / 2) * 0.44 + 0.44, HZ), 0.7, [1, 0.72, 0], [0.8, 1, 0]]);
  if (set === 'tower' && t >= EV.wave) bursts.push([EV.wave, V3(TX + 0.6, 1.2, -1.2), 3.0, [0.8, 1, 0], [1, 0.72, 0]], [EV.wave + 0.05, V3(TX + 0.6, 6, -1.2), 2.6, [0.66, 0.33, 0.97], [1, 0.72, 0]]);
  const g = kin(t);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 260 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.2 + 2.6 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.2 + s.c * 1.5;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && y > 0.01 && dt < 0.4 + 0.8 * s.d) o = [x, y, zz, i % 2 ? b[3] : b[4], 1.3 * (1 - dt / (0.4 + 0.8 * s.d)), 0.012 + 0.018 * s.e];
    } else if (i >= 260 && i < 380 && g > 0.02 && A.alpha > 0 && !FLAT[set]) {
      const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
      o = [chest.x + Math.cos(a2) * (0.1 + 0.45 * ph), chest.y - 0.35 + s.c * 0.8 + ph * 0.7, chest.z + 0.1 + Math.sin(a2) * 0.15, [0.8, 1, 0.1], g * 0.9 * Math.sin(Math.PI * ph), 0.006 + 0.008 * s.d];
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
// ------------------------------------------------------------------ los pósters a pantalla completa (E05)
const ST_INK = { color: PK.cream, back: '#d8cfc4', ink: PK.coal, seed: 9 };
function finger(pts, w, fill = PK.cream) { ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.strokeStyle = PK.coal; ctx.lineWidth = w + 22; ctx.stroke(); ctx.strokeStyle = fill; ctx.lineWidth = w; ctx.stroke(); ctx.restore(); }
function bigFace(cx, cy, R, eyeGlow, t, o = {}) {
  ctx.fillStyle = PK.cream; ctx.strokeStyle = PK.coal; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.stroke();
  for (const ex of [cx - 160, cx + 160]) {
    const s = ex < cx ? -1 : 1;
    ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.ellipse(ex, cy - 40, 52, 34, 0, 0, 7); ctx.fill();
    if (eyeGlow > 0.01) { halo(ex, cy - 40, 220, '200,255,0', 0.8 * eyeGlow); ctx.fillStyle = lerpC('#3a3a30', PK.fire, eyeGlow); ctx.beginPath(); ctx.ellipse(ex, cy - 40, 40, 26, 0, 0, 7); ctx.fill(); ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(ex + 6, cy - 40, 13, 0, 7); ctx.fill(); }
    ctx.strokeStyle = PK.coal; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex - s * 95, cy - 98); ctx.lineTo(ex + s * 85, cy - 170 + (o.brow || 0) * s); ctx.stroke();
  }
}
function walk2D(t, per, amp = 26) {
  const ph = Math.PI * 2 * t / per, s = Math.sin(ph), c = Math.cos(ph);
  return { lean: 8, head: 2, ua_l: 22 * s, fa_l: 30, ua_r: -22 * s, fa_r: 30, th_l: amp * s, sh_l: -40 * Math.max(0, -c) * (s > 0 ? 1 : 0.4) , th_r: -amp * s, sh_r: -40 * Math.max(0, c) * (s < 0 ? 1 : 0.4) };
}
function commentBubble(txt, x, y, w, rot, a, seed) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a;
  ctx.fillStyle = seed % 2 ? '#dcd8d4' : '#ffffff'; ctx.strokeStyle = PK.coal; ctx.lineWidth = 6;
  rrect(ctx, -w / 2, -52, w, 104, 22); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-w / 2 + 40, 50); ctx.lineTo(-w / 2 + 30, 86); ctx.lineTo(-w / 2 + 74, 50); ctx.closePath(); ctx.fillStyle = seed % 2 ? '#dcd8d4' : '#ffffff'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8a8890'; ctx.beginPath(); ctx.arc(-w / 2 + 52, 0, 26, 0, 7); ctx.fill();
  ctx.fillStyle = PK.mag; ctx.font = `900 26px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(seed % 3 ? '☠' : 'ja', -w / 2 + 52, 2);
  ctx.fillStyle = PK.coal; ctx.font = `italic 700 44px ${SERIF}`; ctx.textAlign = 'left';
  const s = Math.min(1, (w - 120) / ctx.measureText(txt).width); ctx.save(); ctx.translate(-w / 2 + 96, 4); ctx.scale(s, s); ctx.fillText(txt, 0, 0); ctx.restore();
  ctx.restore();
}
const COMMENTS = ['«te equivocas»', '«imposible»', '«estás loco»', '«no sirve»', '«¿y tú quién eres?»', '«ríndete ya»'];
function poster(t, set, fr) {
  ctx.save();
  const shk = set === 'gas' ? 26 * Math.exp(-(t - T.GAS) * 3) + 4 : set === 'comm' ? 20 * pulse(t, EV.x, 0.25) * (t >= EV.x ? 1 : 0) : set === 'shh' ? 10 * Math.exp(-(t - T.SHH) * 5) : set === 'final' ? 18 * Math.exp(-(t - T.FINAL) * 4) + 22 * pulse(t, EV.final, 0.25) * (t >= EV.final ? 1 : 0) : 2;
  ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'ecu') {
    // plano detalle: en vez de agachar la cabeza, media sonrisa rebelde; los ojos se encienden en lima ácido
    ctx.fillStyle = '#0c0618'; ctx.fillRect(-40, -40, W + 80, H + 80); halo(540, 1100, 800, '138,43,226', 0.4);
    const cx = 540, cy = 1120, R = 430, ig = smooth(prog(t, EV.sabes + 0.2, EV.enojes + 0.4)), sm = smooth(prog(t, T.ECU + 0.2, EV.sabes + 0.3));
    bigFace(cx, cy, R, ig, t, { brow: 0 });
    ctx.strokeStyle = PK.coal; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - 120, cy + 190); ctx.quadraticCurveTo(cx + 20, cy + 200 + 30 * sm, cx + 130, cy + 170 - 70 * sm); ctx.stroke();
    if (t >= 11.4) { const a = smooth(prog(t, 11.4, 11.6)); halo(cx - 160, cy - 40, 300, '200,255,0', 0.5 * a); halo(cx + 160, cy - 40, 300, '200,255,0', 0.5 * a); }
    HEADS.push([cx - R - 20, cy - R - 20, cx + R + 20, cy + R + 20]);
  } else if (set === 'gas') {
    // lima ácido y negro: un bidón vierte fuego violeta/rojo
    ctx.fillStyle = PK.fire; ctx.fillRect(-40, -40, W + 80, H + 80);
    ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.moveTo(-40, 1180); ctx.lineTo(W + 40, 900); ctx.lineTo(W + 40, H + 40); ctx.lineTo(-40, H + 40); ctx.fill();
    halftone(W, 0, 600, '8,7,13', 0.12);
    const ang = -0.5 + 0.05 * Math.sin(t * 6), bx = 590, by = 860;
    // chorro que cae y se enciende
    for (let k = 0; k < 40; k++) { const r = mulberry32(k * 7 + fr), y = 960 + k * 18, wv = 14 * Math.sin(t * 20 + k * 0.6); ctx.fillStyle = k < 12 ? 'rgba(200,255,0,0.0)' : k % 2 ? PK.mag : PK.violet; }
    ctx.save(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 34; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx - 150, by + 70); ctx.quadraticCurveTo(bx - 220, by + 250, bx - 200 + 10 * Math.sin(t * 30), 1240); ctx.stroke(); ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 16; ctx.stroke(); ctx.restore();
    for (let k = 0; k < 14; k++) { const ph = (t * 2.2 + k / 14) % 1, x = bx - 200 + (mulberry32(k)() - 0.5) * 260, h = 160 + 260 * mulberry32(k + 9)(); ctx.fillStyle = k % 3 === 0 ? PK.violet : k % 3 === 1 ? PK.mag : PK.gold; ctx.globalAlpha = 0.9 - 0.6 * ph;
      ctx.beginPath(); ctx.moveTo(x - 60, 1560); ctx.quadraticCurveTo(x - 30 + 40 * Math.sin(t * 9 + k), 1560 - h * (0.6 + 0.4 * ph), x + 10 * Math.sin(t * 13 + k), 1560 - h * (1 + 0.3 * ph)); ctx.quadraticCurveTo(x + 40, 1560 - h * 0.5, x + 60, 1560); ctx.fill(); }
    ctx.globalAlpha = 1; halo(bx - 200, 1450, 520, '255,31,61', 0.5);
    ctx.save(); ctx.translate(bx, by); ctx.rotate(ang); ctx.scale(0.82, 0.82);
    ctx.fillStyle = PK.coal; ctx.strokeStyle = PK.cream; ctx.lineWidth = 10; rrect(ctx, -170, -230, 340, 420, 30); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = PK.fire; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(-120, -160); ctx.lineTo(120, 130); ctx.moveTo(120, -160); ctx.lineTo(-120, 130); ctx.stroke();
    ctx.fillStyle = PK.coal; ctx.strokeStyle = PK.cream; ctx.lineWidth = 8; ctx.fillRect(-150, -300, 120, 70); ctx.strokeRect(-150, -300, 120, 70); rrect(ctx, 30, -300, 120, 50, 18); ctx.stroke();
    ctx.restore();
    RESERVED.push([200, 560, 930, 1600]);
  } else if (set === 'comm') {
    // papel crema: la torre de comentarios tóxicos lo provoca; él ni la mira y pasa de perfil hacia su taller
    ctx.fillStyle = PK.cream; ctx.fillRect(-40, -40, W + 80, H + 80); halftone(0, H, 600, '255,31,61', 0.08);
    // el taller: portón oscuro con luz lima a la derecha
    ctx.fillStyle = PK.coal; ctx.fillRect(820, 1080, 260, 540); halo(900, 1400, 300, '200,255,0', 0.35); ctx.fillStyle = PK.fire; ctx.fillRect(820, 1060, 260, 20);
    ctx.font = `900 40px ${SANS}`; ctx.textAlign = 'center'; ctx.fillStyle = PK.fire; ctx.fillText('TALLER', 900, 1150);
    // la torre de comentarios
    COMMENTS.forEach((c, i) => { const t0 = T.COMM + 0.15 + i * 0.45, a = prog(t, t0, t0 + 0.1); if (a <= 0) return; const pop = 1 + 0.3 * (1 - easeOut(prog(t, t0, t0 + 0.15))), wig = (t < EV.x ? 6 : 0) * Math.sin(t * 9 + i * 2);
      ctx.save(); ctx.translate(480, 1080 - i * 104); ctx.scale(pop, pop); commentBubble(c, wig, 0, 560, (i % 2 ? 0.03 : -0.025), a, i); ctx.restore(); });
    const bx0 = 200, bx1 = 760, by0 = 1080 - 5 * 104 - 70, by1 = 1150;
    if (t >= EV.x) { ctx.save(); ctx.strokeStyle = PK.mag; ctx.lineCap = 'round'; ctx.lineWidth = 48; const u1 = easeOut(prog(t, EV.x, EV.x + 0.12)), u2 = easeOut(prog(t, EV.x + 0.14, EV.x + 0.26));
      ctx.beginPath(); ctx.moveTo(bx0, by0); ctx.lineTo(lerp(bx0, bx1, u1), lerp(by0, by1, u1)); ctx.stroke(); if (u2 > 0) { ctx.beginPath(); ctx.moveTo(bx1, by0); ctx.lineTo(lerp(bx1, bx0, u2), lerp(by0, by1, u2)); ctx.stroke(); } ctx.restore(); }
    // él camina de perfil, decidido, sin mirar
    const per = 0.56, x = lerp(110, 900, prog(t, T.COMM + 0.2, EV.sombra + 0.9)), p = walk2D(t, per), k = 1.3, bob = 8 * Math.abs(Math.sin(Math.PI * 2 * t / per));
    const inDoor = smooth(prog(x, 820, 900));
    const hip = [x, 1620 - supportDepth(p) / MPU * k - bob];
    ctx.save(); if (inDoor > 0) { ctx.beginPath(); ctx.rect(-40, -40, 820 + 40 + (1 - inDoor) * 300, H + 80); ctx.clip(); }
    const J = figure2D(hip, k, p, 1, ST_INK, 'fierce', fr); ctx.restore();
    ctx.fillStyle = PK.coal; ctx.fillRect(0, 1620, 820, 10);
    stickHead(J); RESERVED.push([bx0 - 60, by0 + 10, bx1 + 60, by1 + 40]);
  } else if (set === 'shh') {
    // ¡CALLA LA BOCA!: negro/violeta, un dedo en los labios, ojos lima
    ctx.fillStyle = '#0a0612'; ctx.fillRect(-40, -40, W + 80, H + 80);
    ctx.fillStyle = '#2a0e4a'; ctx.beginPath(); ctx.moveTo(-40, 1400); ctx.lineTo(W + 40, 1000); ctx.lineTo(W + 40, H + 40); ctx.lineTo(-40, H + 40); ctx.fill();
    const cx = 540, cy = 1080, R = 420;
    bigFace(cx, cy, R, 1, t, {});
    ctx.strokeStyle = PK.coal; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - 100, cy + 200); ctx.lineTo(cx + 100, cy + 200); ctx.stroke();
    finger([[cx + 60, H + 80], [cx + 30, cy + 420], [cx + 6, cy + 120]], 92);
    ctx.save(); ctx.font = `900 120px ${SANS}`; ctx.fillStyle = PK.fire; ctx.textAlign = 'center'; ctx.rotate(-0.08); ctx.globalAlpha = smooth(prog(t, EV.calla, EV.calla + 0.15)); ctx.fillText('SHHH', 300, 1680); ctx.restore();
    HEADS.push([cx - R - 20, cy - R - 20, cx + R + 20, cy + R + 20]); RESERVED.push([100, 1560, 600, 1720]);
  } else if (set === 'final') {
    // negro + rojo furia + lima: él en la cima de su obra con aura kintsugi
    ctx.fillStyle = PK.coal; ctx.fillRect(-40, -40, W + 80, H + 80);
    ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.moveTo(-40, 1300); ctx.lineTo(W + 40, 1060); ctx.lineTo(W + 40, 1300); ctx.lineTo(-40, 1540); ctx.fill();
    halftone(0, 0, 640, '200,255,0', 0.08);
    const cols = [PK.gold, PK.cyan, PK.fire, PK.mag, PK.cream], gr = easeOut(prog(t, T.FINAL, T.FINAL + 0.4));
    for (let lv = 0; lv < 6; lv++) { const w = 460 - lv * 26, y = 1700 - (lv + 1) * 86 * gr; for (let k = 0; k < 3; k++) { ctx.fillStyle = cols[(lv + k) % 5]; ctx.fillRect(540 - w / 2 + k * w / 3 + 4, y + 4, w / 3 - 8, 78); } }
    const topY = 1700 - 6 * 86 * gr; halo(540, topY - 200, 600, '200,255,0', 0.35 + 0.4 * pulse(t, EV.final, 0.5) * (t >= EV.final ? 1 : 0));
    const p = breathe({ ...PS.victory, head: -10, ua_l: 128, fa_l: 18, ua_r: -128, fa_r: -18 }, t, 0.6), k = 1.6, hip = [540, topY - supportDepth(p) / MPU * k];
    const J = drawStick(hip, k, p, { seed: 9 + fr * 7, facing: 1, anchorHip: true, color: PK.cream, back: '#e0d8cc', ink: PK.coal, glow: 'rgba(200,255,0,0.8)', cracks: 1.6, rim: { col: 'rgba(200,255,0,0.95)', dx: 1.6, dy: -1.6, wid: 2.4, blur: 8, a: 1 }, post: face({ ink: PK.coal, ...(MOOD.shout || {}) }) });
    stickHead(J); RESERVED.push([240, topY - 40, 840, 1720]);
  }
  ctx.restore();
  grain(set === 'ecu' || set === 'shh' ? 0.5 : 1);
}
// ------------------------------------------------------------------ medidor de combustible: [ COMBUSTIBLE: 100% ] -> 300% -> OVERDRIVE · 1000%
function meter(t, x, y) {
  let v, label, c;
  if (t >= OVER()) { v = 1; label = 'OVERDRIVE · 1000%'; c = PK.fire; }
  else if (t >= FL2()) { v = 0.3 + 0.1 * smooth(prog(t, FL2(), FL2() + 0.4)); label = 'COMBUSTIBLE: 300%'; c = PK.gold; }
  else { v = 0.1 + 0.05 * smooth(prog(t, FL1(), FL1() + 0.4)); label = `COMBUSTIBLE: ${t >= FL1() ? 150 : 100}%`; c = PK.cyan; }
  const blink = t >= OVER() ? (Math.floor(t * 8) % 2 ? 1 : 0.6) : 1, w = 560, h = 40, pop = 1 + 0.3 * Math.max(pulse(t, FL2(), 0.15) * (t >= FL2() ? 1 : 0), pulse(t, OVER(), 0.15) * (t >= OVER() ? 1 : 0));
  ctx.save(); ctx.translate(x, y); ctx.scale(pop, pop); ctx.rotate(-0.02);
  ctx.fillStyle = 'rgba(8,7,13,0.88)'; ctx.fillRect(-w / 2 - 14, -66, w + 28, 128);
  ctx.font = `900 40px ${SANS}`; ctx.letterSpacing = '2px'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = c; ctx.globalAlpha = blink; ctx.fillText(`[ ${label} ]`, -w / 2, -32);
  ctx.globalAlpha = 1; ctx.strokeStyle = PK.cream; ctx.lineWidth = 4; ctx.strokeRect(-w / 2, 4, w, h);
  ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 20; ctx.fillRect(-w / 2 + 6, 10, Math.max(8, (w - 12) * v), h - 12);
  ctx.restore();
  return [x - w / 2 - 14, y - 66, x + w / 2 + 14, y + 62];
}
// tarjetas de burla flotando sobre los que se ríen (serif cursiva, ícono rojo)
function mockCards(t, fr, avoid) {
  const out = [];
  [['«jajaja»', 0.3, 1], ['«estás loco»', EV.loco - 0.1, 4], ['«1 semana máximo»', EV.durar - 0.2, 0]].forEach(([txt, t0, i]) => {
    if (t < t0) return;
    const [dx, dz] = MOCK_POS[i], p = S(V3(HX + dx, 2.75 + 0.25 * i, dz)); if (p[2] > 1) return;
    ctx.save(); ctx.font = `italic 700 44px ${SERIF}`; const w = Math.min(560, ctx.measureText(txt).width + 140); ctx.restore();
    let x = clamp(p[0], 130 + w / 2, 950 - w / 2), y = clamp(p[1], SAFE.top + 60, H - SAFE.bottom - 60);
    for (let k = 0; k < 8 && [...HEADS, ...avoid, ...out].some((a) => hit(a, [x - w / 2, y - 60, x + w / 2, y + 90])); k++) y += 80;
    y = clamp(y, SAFE.top + 60, H - SAFE.bottom - 90);
    const pop = 1 + 0.35 * (1 - easeOut(prog(t, t0, t0 + 0.14)));
    ctx.save(); ctx.translate(x, y + 4 * Math.sin(t * 2 + i)); ctx.scale(pop, pop); commentBubble(txt, 0, 0, w, (i % 2 ? 0.03 : -0.03), Math.min(1, prog(t, t0, t0 + 0.06)), i + 1); ctx.restore();
    out.push([x - w / 2, y - 60, x + w / 2, y + 90]);
  });
  return out;
}
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { ecu: 'black', gas: 'lime', comm: 'cream', shh: 'black', final: 'black' };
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
  if (bg === 'lime') return { base: PK.coal, mag: PK.mag, cyan: PK.violet, fire: PK.mag, shadow: null };
  if (bg === 'magY') return { base: PK.fire, mag: PK.coal, cyan: PK.cream, fire: PK.fire, shadow: 'rgba(7,8,13,0.35)' };
  if (bg === 'yel') return { base: PK.coal, mag: PK.mag, cyan: PK.cyan, fire: PK.cyan, shadow: null };
  if (bg === 'fire') return { base: PK.coal, mag: PK.mag, cyan: PK.cyan, fire: PK.mag, shadow: null };
  if (bg === 'fireOld') return { base: PK.cream, mag: PK.coal, cyan: PK.coal, fire: PK.coal, shadow: 'rgba(7,8,13,0.3)' };
  return { base: PK.cream, mag: PK.mag, cyan: PK.cyan, fire: PK.fire, shadow: 'rgba(7,8,13,0.9)' };
}
let LAST_SUB = null;
function layoutSub(b) {
  const P = parseSub(b.text), maxW = W - SAFE.left - SAFE.right - 40;
  const one = !P.serif && P.words.length === 1, size = P.serif ? 96 : one ? (/SUBESTIMARON|EXPLICÁNDOLE|COMBUSTIBLE|RESULTADOS/.test(b.text) ? 160 : 190) : 118;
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
  const sh = shotAt(t).i, prefs = set === 'gas' ? ['top', 'upper'] : FLAT[set] ? ['top', 'upper', 'bottom'] : set === 'tower' ? ['top', 'bottom'] : set === 'furnace' ? ['bottom', 'low'] : set === 'stage' ? ['bottom', 'low', 'top'] : sh % 2 ? ['bottom', 'top', 'low', 'upper'] : ['top', 'bottom', 'upper', 'low'];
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
// ------------------------------------------------------------------ el cierre: CERO EXPLICACIONES / QUE SE TRAGUEN CADA DUDA
function finalTitle(t, fr) {
  const t0 = SUBS[SUBS.length - 1].t1; if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 330); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 150px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s = Math.min(1, 830 / ctx.measureText('CERO EXPLICACIONES').width); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillText('CERO EXPLICACIONES', 8, 8); ctx.fillStyle = PK.cream; ctx.fillText('CERO EXPLICACIONES', 0, 0);
  ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 500); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.mag; ctx.fillRect(-415, -72, 830, 144);
  ctx.font = `900 110px ${SANS}`; ctx.letterSpacing = '-1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 790 / ctx.measureText('QUE SE TRAGUEN CADA DUDA').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.fire; ctx.fillText('QUE SE TRAGUEN CADA DUDA', 0, 6);
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { stage: '#f4ecff', furnace: '#fff0ec', build: '#fff8f0', tower: '#fff8f0' };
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
    drawMockers(tq, fr, set);
    postActor(t, set, A, J);
    particles(t, set, A, J);
    renderer.setViewport(0, 0, W, H);
    renderer.render(scene, camera);
    ctx.drawImage(glCanvas, 0, 0);
    if (J) headRect(J);
    const hl = [];
    if (J) { const ch = S(J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2])); const g = kin(t); hl.push([ch[0], ch[1], 160 + 220 * g, '255,120,0', 0.05 + 0.3 * g]); }
    if (set === 'furnace') { const p = S(V3(FX + 0.4, 1.3, -0.8)); if (p[2] < 1) hl.push([p[0], p[1], 520, '255,90,40', 0.35 + 0.7 * Math.max(pulse(t, FL1(), 0.4), pulse(t, FL2(), 0.5))]); if (t >= OVER()) hl.push([W / 2, H * 0.4, 900, '200,255,0', 0.5 * pulse(t, OVER(), 0.6)]); }
    if (set === 'tower') { const p = S(V3(TX + 0.6, 5, -1.3)); if (p[2] < 1) hl.push([p[0], p[1], 800, '255,183,3', 0.3 + 0.8 * pulse(t, EV.wave, 0.6) * (t >= EV.wave ? 1 : 0)]); }
    if (set === 'stage' && J) { const p = S(IDEA.position); hl.push([p[0], p[1], 260, '200,255,0', 0.35]); }
    for (const h of hl) halo(...h);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set] || '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    vignette(set === 'tower' ? 0.45 : 0.6);
    grain(0.35);
  }
  // destellos: flash crema de 3 cuadros con la primera llamarada; flash lima en la onda expansiva
  for (const [tt, c] of [[FL1(), '244,239,234'], [EV.wave, '200,255,0']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  if (set === 'furnace') RESERVED.push(meter(t, 540, SAFE.top + 90));
  if (set === 'stage') RESERVED.push(...mockCards(t, fr, RESERVED));
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return SAFE.top + 70; };
  if (set === 'build' && t >= EV.animal - 0.1) badge('[ MODO ANIMAL ]', 540, bY(60), -0.03, true, EV.animal - 0.1, t, fr);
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
  EV.drop = EV.drop || 12.07;
  buildPlans();
  for (const f of [`900 50px ${SANS}`, `italic 700 50px ${SERIF}`, `800 50px ${FONT}`]) await document.fonts.load(f);
  return { ok: 1 };
};
window.__dbg = () => ({ PL, camera, heroAt, scene, THREE, V3, EV, SUBS });
window.__ready = true;
