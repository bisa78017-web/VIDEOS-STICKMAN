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

// ------------------------------------------------------------------ paleta T5 punk (E06: carbón, crema, rojo, amarillo neón, turquesa, oro)
// claves de color del póster: mag = rojo, fire = amarillo neón, cyan = turquesa; violet = rosa resaltador
const PK = { coal: '#090A0E', mag: '#EC1D16', fire: '#F9FF00', cyan: '#00E5D1', violet: '#FF3EA5', cream: '#F5F0E8', gold: '#FFB703', yellow: '#F9FF00' };
const HX = SX, HZ = 0, DX = SX;
// ------------------------------------------------------------------ 3d. el cuarto de estudio nocturno: escritorio, ventana con ciudad, estantes, puerta al pasillo
const STUDY_G = new THREE.Group(); scene.add(STUDY_G);
const STOOL_X = DX - 0.02, STOOL_Y = 0.52, DESK_X0 = DX + 0.5, DESK_X1 = DX + 1.75, DESK_TOP = 0.78, DOOR_X = DX - 3.2, WALL_Z = -2.4;
const BOOK = { L: null, R: null, x: DESK_X0 + 0.42, z: 0.06 }, AES = [], MESSY = [], CLEAN = [];
let PHONE3D = null, HL3D = null, EXAM3D = null, DOOR_LEAF = null, TIMER3D = null, TIMER_CV = null, SHEET3D = null, PEN3D = null, RING = null, LEDS = [];
const pageTex = (hl) => { const [c, g] = canvas(256, 320), r = mulberry32(hl ? 5 : 3); g.fillStyle = '#f4efe2'; g.fillRect(0, 0, 256, 320);
  g.fillStyle = '#2a2a30'; g.font = '900 22px sans-serif'; g.fillText('CAPÍTULO 4', 24, 36);
  for (let y = 62; y < 300; y += 16) { const w = 150 + r() * 70; if (hl) { g.fillStyle = ['rgba(249,255,0,0.75)', 'rgba(255,62,165,0.6)', 'rgba(0,229,209,0.6)'][Math.floor(r() * 3)]; g.fillRect(18, y - 9, w + 10, 13); } g.fillStyle = 'rgba(40,40,48,0.75)'; g.fillRect(22, y - 5, w, 4); }
  return cvTex(c); };
const PAGE_PLAIN = pageTex(false), PAGE_HL = pageTex(true);
{
  const floorT = stdM('#ffffff', { map: tiled(T_WOOD, 8, 5), color: col('#4a3a34'), roughness: 0.6 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 14), floorT); floor.rotation.x = -Math.PI / 2; floor.position.set(DX - 1, 0, -1); STUDY_G.add(floor);
  // alfombra
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), stdM('#2a1a2e', { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(DX + 0.5, 0.004, 0.2); STUDY_G.add(rug);
  // pared del fondo (azul petróleo) con zócalo, y una pared lateral a la derecha
  const wallM = stdM('#ffffff', { map: tiled(T_WALL, 5, 2), color: col('#1e3440') });
  box(STUDY_G, wallM, DOOR_X, DX + 6, 0, 4.2, WALL_Z - 0.2, WALL_Z);
  // pared lateral izquierda (x = DOOR_X) con el hueco de la puerta al pasillo
  box(STUDY_G, wallM, DOOR_X - 0.2, DOOR_X, 0, 4.2, WALL_Z - 0.2, -1.85); box(STUDY_G, wallM, DOOR_X - 0.2, DOOR_X, 0, 4.2, -0.75, 2.0); box(STUDY_G, wallM, DOOR_X - 0.2, DOOR_X, 2.2, 4.2, -1.85, -0.75);
  box(STUDY_G, stdM('#10181e'), DX - 8, DX + 6, 0, 0.12, WALL_Z, WALL_Z + 0.03);
  // ventana con la ciudad de noche
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.3), basic(col('#ffffff'), { map: T_CITY })); win.position.set(DX + 1.1, 2.05, WALL_Z + 0.01); STUDY_G.add(win);
  const fr = stdM('#0c0f14', { roughness: 0.5 });
  box(STUDY_G, fr, DX + 0.3, DX + 1.9, 1.36, 1.42, WALL_Z, WALL_Z + 0.14); box(STUDY_G, fr, DX + 0.3, DX + 1.9, 2.68, 2.74, WALL_Z, WALL_Z + 0.06);
  box(STUDY_G, fr, DX + 0.32, DX + 0.38, 1.4, 2.72, WALL_Z, WALL_Z + 0.06); box(STUDY_G, fr, DX + 1.82, DX + 1.88, 1.4, 2.72, WALL_Z, WALL_Z + 0.06); box(STUDY_G, fr, DX + 1.07, DX + 1.13, 1.4, 2.72, WALL_Z, WALL_Z + 0.06);
  // estante con libros y una planta
  const bc = ['#7a1a1a', '#1a3a5a', '#d8b040', '#2a6a5a', '#3a2a4a', '#c86a2a'], r = mulberry32(12);
  for (let s = 0; s < 2; s++) { box(STUDY_G, darkWood, DX + 2.4, DX + 4.0, 1.0 + s * 0.7, 1.04 + s * 0.7, WALL_Z, WALL_Z + 0.3); let x = DX + 2.45; while (x < DX + 3.9) { const w = 0.05 + r() * 0.06, h = 0.22 + r() * 0.14; box(STUDY_G, stdM(bc[Math.floor(r() * 6)]), x, x + w, 1.04 + s * 0.7, 1.04 + s * 0.7 + h, WALL_Z + 0.03, WALL_Z + 0.26); x += w + 0.008; } }
  // pósters en la pared
  const pst = (txt, sub, x, y, c1, c2, rot) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.86), basic(col('#ffffff'), { map: labelTex([{ t: txt, size: 92, y: 150, c: c2 }, { t: sub, size: 40, y: 300, c: c2, wt: 700 }], 300, 420, { bg: c1 }) })); m.position.set(x, y, WALL_Z + 0.01); m.rotation.z = rot; STUDY_G.add(m); };
  pst('FOCUS', '★ ★ ★', DX - 0.9, 2.1, '#EC1D16', '#F5F0E8', 0.04); pst('LUNES', 'EXAMEN', DX - 1.7, 1.9, '#F9FF00', '#090A0E', -0.05);
  // reloj de pared: las 3 de la mañana
  const clockT = (() => { const [c, g] = canvas(256, 256); g.fillStyle = '#F5F0E8'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.strokeStyle = '#090A0E'; g.lineWidth = 12; g.stroke();
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.fillStyle = '#090A0E'; g.fillRect(128 + 96 * Math.sin(a) - 4, 128 - 96 * Math.cos(a) - 4, 8, 8); }
    g.lineCap = 'round'; g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 60); g.stroke(); g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(186, 128); g.stroke(); g.fillStyle = '#EC1D16'; g.beginPath(); g.arc(128, 128, 10, 0, 7); g.fill(); return cvTex(c); })();
  const ck = new THREE.Mesh(new THREE.CircleGeometry(0.26, 32), basic(col('#ffffff'), { map: clockT })); ck.position.set(DX - 0.2, 2.9, WALL_Z + 0.02); STUDY_G.add(ck);
  // la puerta al pasillo: marco, hoja con bisagra a la izquierda, pasillo iluminado detrás
  const hall = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), basic(col('#ffd890'))); hall.rotation.y = Math.PI / 2; hall.position.set(DOOR_X - 0.8, 1.15, -1.3); STUDY_G.add(hall);
  box(STUDY_G, darkWood, DOOR_X - 0.22, DOOR_X + 0.05, 0, 2.25, -1.9, -1.8); box(STUDY_G, darkWood, DOOR_X - 0.22, DOOR_X + 0.05, 0, 2.25, -0.8, -0.7); box(STUDY_G, darkWood, DOOR_X - 0.22, DOOR_X + 0.05, 2.15, 2.25, -1.9, -0.7);
  const hinge = new THREE.Group(); hinge.position.set(DOOR_X - 0.08, 0, -1.8); STUDY_G.add(hinge);
  box(hinge, stdM('#5a2a1e', { roughness: 0.6 }), 0, 1.0, 0.01, 2.14, -0.03, 0.03); cyl(hinge, stdM('#d8b040', { metalness: 0.8, roughness: 0.3 }), 0.88, 0.98, 1.02, -0.07, 0.03, 0.03, 10);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.2), basic(col('#ffffff'), { map: labelTex([{ t: 'NO MOLESTAR', size: 34, y: 40, c: '#F5F0E8' }], 256, 80, { bg: '#EC1D16' }) })); sign.position.set(0.5, 1.6, -0.035); sign.rotation.y = Math.PI; hinge.add(sign);
  DOOR_LEAF = hinge;
  // escritorio: tablero, faldón y patas; silla con respaldo
  box(STUDY_G, woodM, DESK_X0, DESK_X1, DESK_TOP - 0.05, DESK_TOP, -0.45, 0.42);
  box(STUDY_G, darkWood, DESK_X0 + 0.05, DESK_X1 - 0.05, DESK_TOP - 0.2, DESK_TOP - 0.05, -0.43, -0.39);
  for (const [lx, lz] of [[DESK_X0 + 0.05, -0.4], [DESK_X1 - 0.05, -0.4], [DESK_X0 + 0.05, 0.37], [DESK_X1 - 0.05, 0.37]]) box(STUDY_G, darkWood, lx - 0.03, lx + 0.03, 0, DESK_TOP - 0.05, lz - 0.03, lz + 0.03);
  cyl(STUDY_G, darkWood, STOOL_X, STOOL_Y - 0.05, STOOL_Y, 0, 0.2, 0.2, 20);
  for (const a of [0.6, 2.7, 4.8]) rod(STUDY_G, darkWood, V3(STOOL_X + 0.13 * Math.cos(a), STOOL_Y - 0.05, 0.13 * Math.sin(a)), V3(STOOL_X + 0.2 * Math.cos(a), 0, 0.2 * Math.sin(a)), 0.02, 6);
  // el libro abierto: dos medias tapas con páginas, la derecha gira sobre el lomo para cerrarse
  const cover = stdM('#7a1a1a', { roughness: 0.7 });
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(BOOK.x, DESK_TOP + 0.012, BOOK.z); STUDY_G.add(g); box(g, cover, s < 0 ? -0.2 : 0, s < 0 ? 0 : 0.2, -0.006, 0.0, -0.14, 0.14);
    const pg = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.27), stdM('#ffffff', { map: PAGE_PLAIN, roughness: 0.9 })); pg.rotation.x = -Math.PI / 2; pg.position.set(s * 0.1, 0.012, 0); g.add(pg); box(g, stdM('#ece4d0'), s < 0 ? -0.195 : 0.005, s < 0 ? -0.005 : 0.195, 0, 0.01, -0.135, 0.135); g.page = pg; if (s < 0) BOOK.L = g; else BOOK.R = g; }
  // celular (pantalla encendida) y resaltador
  PHONE3D = new THREE.Group(); box(PHONE3D, stdM('#111216', { metalness: 0.5, roughness: 0.3 }), -0.04, 0.04, -0.075, 0.075, -0.006, 0.006);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.135), basic(col('#ffffff'), { map: labelTex([{ t: '♥ 99+', size: 60, y: 120, c: '#EC1D16' }, { t: '▶', size: 120, y: 300, c: '#F5F0E8' }], 200, 400, { bg: '#1a6a8a' }) })); scr.position.z = 0.007; PHONE3D.add(scr); STUDY_G.add(PHONE3D);
  HL3D = new THREE.Group(); cyl(HL3D, stdM('#F9FF00', { emissive: col('#F9FF00'), emissiveIntensity: 0.4 }), 0, -0.07, 0.07, 0, 0.018, 0.018, 12); cyl(HL3D, stdM('#090A0E'), 0, 0.07, 0.1, 0, 0.018, 0.012, 12); STUDY_G.add(HL3D);
  // escritorio desordenado de la noche: latas, envoltorios, tazas
  const can = stdM('#c81a2a', { metalness: 0.7, roughness: 0.3 });
  for (const [x, z] of [[DESK_X1 - 0.2, -0.25], [DESK_X1 - 0.32, -0.3]]) MESSY.push(cyl(STUDY_G, can, x, DESK_TOP, DESK_TOP + 0.12, z, 0.033, 0.033, 12));
  MESSY.push(cyl(STUDY_G, stdM('#e8e4dc'), DESK_X1 - 0.5, DESK_TOP, DESK_TOP + 0.1, -0.3, 0.04, 0.045, 14));
  for (let k = 0; k < 4; k++) { const p = box(STUDY_G, stdM(k % 2 ? '#d8cfa8' : '#ece4d0'), 0, 0.2, 0, 0.004, 0, 0.26); p.position.set(DESK_X1 - 0.5 + k * 0.06, DESK_TOP + 0.003 + k * 0.004, 0.15); p.rotation.y = (k - 1.5) * 0.3; MESSY.push(p); }
  // la versión «aesthetic»: aro de luz turquesa, tarjeta de playlist, apuntes de cinco colores, plantita, tira LED rosa en la pared
  const ringM = new THREE.MeshBasicMaterial({ color: col('#00E5D1'), toneMapped: false });
  RING = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.015, 8, 40), ringM); RING.position.set(DESK_X1 - 0.25, DESK_TOP + 0.4, -0.3); STUDY_G.add(RING); AES.push({ m: RING, v: V3(1.2, 2.2, 0.5), s: 3 });
  const st = rod(STUDY_G, stdM('#1a1a1e'), V3(DESK_X1 - 0.25, DESK_TOP, -0.3), V3(DESK_X1 - 0.25, DESK_TOP + 0.2, -0.3), 0.01); AES.push({ m: st, v: V3(1.0, 1.4, 0.3), s: 4 });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.3), basic(col('#ffffff'), { map: labelTex([{ t: '♪ LO-FI', size: 64, y: 90, c: '#F9FF00' }, { t: 'PARA', size: 44, y: 170, c: '#F5F0E8' }, { t: 'ESTUDIAR', size: 44, y: 225, c: '#F5F0E8' }, { t: '3:00:00', size: 48, y: 320, c: '#00E5D1' }], 256, 360, { bg: '#2a0e3a' }) }));
  pl.position.set(DESK_X0 + 0.95, DESK_TOP + 0.16, -0.2); pl.rotation.y = -0.3; STUDY_G.add(pl); AES.push({ m: pl, v: V3(2.0, 1.6, 0.9), s: 6 });
  const nc = ['#EC1D16', '#F9FF00', '#00E5D1', '#FF3EA5', '#FFB703'];
  for (let k = 0; k < 5; k++) { const n = box(STUDY_G, stdM(nc[k], { roughness: 0.8 }), -0.09, 0.09, -0.008, 0.008, -0.12, 0.12); n.position.set(DESK_X0 + 0.8 + (k % 2) * 0.05, DESK_TOP + 0.01 + k * 0.017, 0.2); n.rotation.y = (k - 2) * 0.15; AES.push({ m: n, v: V3(1.2 + 0.3 * k, 1.2 + 0.2 * k, 1.4 - 0.4 * k), s: 5 + k }); }
  const pot = cyl(STUDY_G, stdM('#F5F0E8'), DESK_X1 - 0.12, DESK_TOP, DESK_TOP + 0.1, 0.25, 0.05, 0.06, 14); AES.push({ m: pot, v: V3(1.6, 1.0, 1.2), s: 2 });
  const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 7), stdM('#2a8a5a')); leaf.position.set(DESK_X1 - 0.12, DESK_TOP + 0.21, 0.25); STUDY_G.add(leaf); AES.push({ m: leaf, v: V3(1.6, 1.3, 1.2), s: 3 });
  for (let k = 0; k < 3; k++) { const pen = cyl(STUDY_G, stdM(nc[k + 1]), 0, 0, 0.16, 0, 0.007, 0.007, 6); pen.position.set(DESK_X0 + 0.65 + k * 0.04, DESK_TOP + 0.008, -0.05); pen.rotation.x = Math.PI / 2; AES.push({ m: pen, v: V3(1.5, 0.9, 1.6), s: 8 }); }
  for (let k = 0; k < 14; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.02), new THREE.MeshBasicMaterial({ color: col(k % 2 ? '#FF3EA5' : '#00E5D1'), toneMapped: false })); l.position.set(DX - 1.0 + k * 0.22, 3.6, WALL_Z + 0.03); STUDY_G.add(l); LEDS.push(l); }
  // el examen: hoja negra con «EXAMEN» y un ? rojo
  EXAM3D = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), basic(col('#ffffff'), { map: labelTex([{ t: 'EXAMEN', size: 72, y: 80, c: '#F5F0E8', sp: 4 }, { t: '?', size: 260, y: 300, c: '#EC1D16' }, { t: '_____  _____', size: 30, y: 450, c: '#8a8a90' }], 300, 400, { bg: '#090A0E' }), side: THREE.DoubleSide })); STUDY_G.add(EXAM3D);
  // escritorio limpio: temporizador circular, hoja en blanco y lápiz
  TIMER_CV = canvas(256, 256); const tt = cvTex(TIMER_CV[0]);
  TIMER3D = new THREE.Group(); cyl(TIMER3D, stdM('#F5F0E8', { roughness: 0.4 }), 0, 0, 0.05, 0, 0.11, 0.11, 32); const face_ = new THREE.Mesh(new THREE.CircleGeometry(0.1, 32), basic(col('#ffffff'), { map: tt })); face_.position.set(0, 0.025, 0.027); TIMER3D.add(face_); TIMER3D.tex = tt;
  TIMER3D.children[0].rotation.x = Math.PI / 2; TIMER3D.position.set(DESK_X1 - 0.5, DESK_TOP + 0.11, -0.25); STUDY_G.add(TIMER3D); CLEAN.push(TIMER3D);
  SHEET3D = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.34), stdM('#ffffff', { roughness: 0.9 })); SHEET3D.rotation.x = -Math.PI / 2; SHEET3D.rotation.z = 0.1; SHEET3D.position.set(DESK_X0 + 0.42, DESK_TOP + 0.004, 0.08); STUDY_G.add(SHEET3D); CLEAN.push(SHEET3D);
  PEN3D = cyl(STUDY_G, stdM('#090A0E'), 0, -0.07, 0.07, 0, 0.007, 0.004, 8);
  fogPlane(STUDY_G, DX, 1.4, -1.8, 12, 2.6, '#1e3440', 0.12);
}
// el reloj circular 25:00 (cuenta atrás) dibujado en el lienzo del temporizador
function drawTimerFace(g, sec, size = 256) {
  const c = size / 2; g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, size, size);
  g.strokeStyle = '#d8d0c4'; g.lineWidth = size * 0.07; g.beginPath(); g.arc(c, c, size * 0.4, 0, 7); g.stroke();
  g.strokeStyle = '#EC1D16'; g.lineCap = 'round'; g.beginPath(); g.arc(c, c, size * 0.4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sec / 1500); g.stroke();
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  g.fillStyle = '#090A0E'; g.font = `900 ${size * 0.22}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`, c, c + 4);
}
const DESK_BEAM = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4.0, 32, 1, true), new THREE.MeshBasicMaterial({ color: col('#9ff8ee'), transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
DESK_BEAM.position.set(DX + 0.8, 2.4, 0); DESK_BEAM.renderOrder = 4; STUDY_G.add(DESK_BEAM);
const DESK_SPOT = new THREE.SpotLight(col('#d8fff8'), 24, 9, 0.42, 0.5, 1.3); DESK_SPOT.position.set(DX + 0.6, 4.4, 0.6); DESK_SPOT.target.position.set(DX + 0.8, 0.6, 0); STUDY_G.add(DESK_SPOT, DESK_SPOT.target);
const screenL = plight(STUDY_G, '#40c8ff', 0, 2.2, DX + 0.4, 1.2, 0.3);
const winL = plight(STUDY_G, '#4a6ab8', 6, 7, DX + 1.1, 2.0, -1.6);
const neonL = plight(STUDY_G, '#FF3EA5', 0, 6, DX + 0.5, 3.2, -1.8);
const ringL = plight(STUDY_G, '#00E5D1', 0, 3, DESK_X1 - 0.25, DESK_TOP + 0.4, -0.1);
const hallL = plight(STUDY_G, '#ffc060', 0, 5, DOOR_X + 0.4, 1.6, -1.3);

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

const T = { END: 65.3, DESK: 3.5, STAC: 6.6, COLOR: 12.95, SLAM: 18.84, EYES: 20.5, BLANK: 23.8, NADA: 24.98, LEER: 27.78, AEST: 29.73, ASKS: 37.95, BRAIN: 40.0, WORK: 47.38, DOOR: 49.85, TIMER: 51.0, SHEET: 54.78, FINAL: 57.4 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['clock3', 0], ['desk', 'DESK'], ['stac', 'STAC'], ['color', 'COLOR'], ['slam', 'SLAM'], ['eyes', 'EYES'], ['blank', 'BLANK'], ['nada', 'NADA'], ['leer', 'LEER'], ['aest', 'AEST'], ['asks', 'ASKS'], ['brain', 'BRAIN'], ['work', 'WORK'], ['door', 'DOOR'], ['timer', 'TIMER'], ['sheet', 'SHEET'], ['final', 'FINAL']];
function setAt(t) { let s = 'clock3'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { clock3: 1, stac: 1, color: 1, eyes: 1, blank: 1, nada: 1, leer: 1, asks: 1, brain: 1, work: 1, sheet: 1, final: 1 };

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
  // E06: sentado en el escritorio
  sitHunch: { lean: 26, head: 30, ua_l: 30, fa_l: 70, ua_r: 34, fa_r: 74, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitWrite: { lean: 20, head: 24, ua_l: 34, fa_l: 64, ua_r: 30, fa_r: 62, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitUp: { lean: 2, head: -2, ua_l: 22, fa_l: 60, ua_r: 26, fa_r: 64, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitSmug: { lean: -8, head: -10, ua_l: 30, fa_l: 110, ua_r: 24, fa_r: 60, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitRaise: { lean: -6, head: -6, ua_l: 26, fa_l: 60, ua_r: 160, fa_r: 20, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitSlam: { lean: 24, head: 12, ua_l: 26, fa_l: 60, ua_r: 70, fa_r: 10, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitShock: { lean: -18, head: -14, ua_l: 70, fa_l: 110, ua_r: 64, fa_r: 116, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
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
// ------------------------------------------------------------------ coreografía del héroe (E06): el escritorio nocturno, el marcador, el examen, la puerta y el temporizador
const SIT_X = STOOL_X + 0.03, SIT_Y = STOOL_Y + 0.06, BOOK_TX = DESK_X0 + 0.9;
const SLAM = () => EV.marcador;                                         // el marcador golpea la mesa
const THROW = () => EV.door - 0.3, SHUT = () => EV.door;               // el celular sale volando / la puerta se cierra
const DOOR_W = { plan: null };
function buildPlans() { DOOR_W.plan = walkPlan([T.DOOR + 0.02, 0.24, 3], DOOR_X + 2.25, -0.4, () => 0); }
const kin = (t) => clamp(t >= T.DOOR ? 0.4 + 0.6 * smooth(prog(t, T.DOOR, T.TIMER + 1)) : 0);
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0 });
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ;
  const seat = () => { x = SIT_X; y = SIT_Y; r.pull = 0.55; r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.36, 0, 0.04) }, { side: 'l', amt: 1, w: V3(x + 0.28, 0, -0.04) }); };
  if (set === 'desk') {
    // tres horas «estudiando»: encorvado, el celular en la mano, el libro abierto que ni mira
    seat(); p = breathe(PS.sitHunch, t, 0.4); p.head += 3 * Math.sin(t * 1.3);
    const sc = 0.012 * Math.sin(t * 9);
    r.ikW.push({ side: 'l', amt: 1, w: V3(x + 0.36, 1.16 + sc, 0.14) }, { side: 'r', amt: 1, w: V3(BOOK.x - 0.12, DESK_TOP + 0.02, 0.1) });
    r.mood = t < EV.nada1 ? 'tired' : 'unsure';
  } else if (set === 'slam') {
    // ¡SUELTA EL MARCADOR!: lo levanta y lo estampa contra la mesa
    seat(); const up = smooth(prog(t, T.SLAM, SLAM() - 0.18)), dn = smooth(prog(t, SLAM() - 0.12, SLAM()));
    p = mix(breathe(PS.sitUp, t, 0.4), PS.sitRaise, up * (1 - dn)); p = mix(p, PS.sitSlam, dn);
    if (dn > 0) r.ikW.push({ side: 'r', amt: dn, w: V3(DESK_X0 + 0.34, DESK_TOP + 0.04, 0.16) });
    r.ikW.push({ side: 'l', amt: 1, w: V3(DESK_X0 + 0.1, DESK_TOP + 0.02, -0.08) });
    r.mood = t >= SLAM() - 0.12 ? 'fierce' : 'focus';
  } else if (set === 'aest') {
    // el escritorio «bonito»: recostado, satisfecho; el examen cae y barre todo
    seat(); const hit_ = smooth(prog(t, EV.exam - 0.05, EV.exam + 0.12));
    p = mix(breathe(PS.sitSmug, t, 0.6), breathe(PS.sitShock, t, 0.6), hit_);
    if (hit_ < 0.5) r.ikW.push({ side: 'r', amt: 1 - 2 * hit_, w: V3(DESK_X0 + 0.15, DESK_TOP + 0.02, 0.14) });
    r.mood = t < EV.exam ? 'smug' : 'shout';
  } else if (set === 'door') {
    // de perfil hacia la puerta: lanza el celular al pasillo y la puerta se cierra de golpe
    z = -1.3; r.fs = -1; const o = walkActor(r, DOOR_W.plan, t, PS.walkT, z); x = o.x; y = o.y; p = o.p;
    const w1 = smooth(prog(t, THROW() - 0.2, THROW() - 0.04)), f1 = smooth(prog(t, THROW() - 0.04, THROW() + 0.06)), b1 = smooth(prog(t, SHUT() + 0.1, SHUT() + 0.4));
    p = mix(p, PS.windup, w1 * (1 - f1)); p = mix(p, PS.throwF, f1 * (1 - b1)); p = mix(p, breathe(PS.fists, t, 0.5), b1);
    r.mood = f1 > 0.3 ? 'shout' : 'fierce';
  } else if (set === 'timer') {
    // escritorio limpio: 25:00, cierra el libro y escribe todo lo que recuerda
    seat(); const cl = smooth(prog(t, EV.cierra2 - 0.1, EV.cierra2 + 0.35)), wr = smooth(prog(t, EV.escribe - 0.2, EV.escribe + 0.1));
    p = mix(breathe(PS.sitUp, t, 0.4), breathe(PS.sitWrite, t, 0.4), wr);
    if (wr < 0.5) r.ikW.push({ side: 'r', amt: 1, w: V3(BOOK_TX + 0.12 - 0.24 * cl, DESK_TOP + 0.02 + 0.1 * Math.sin(Math.PI * cl), 0.06) });
    else r.ikW.push({ side: 'r', amt: 1, w: V3(DESK_X0 + 0.36 + 0.06 * Math.sin(t * 5.3) + 0.03 * Math.sin(t * 13), DESK_TOP + 0.012 + 0.008 * Math.abs(Math.sin(t * 9)), 0.1) });
    r.ikW.push({ side: 'l', amt: 1, w: V3(DESK_X0 + 0.12, DESK_TOP + 0.01, -0.06) });
    r.mood = 'focus';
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

// ------------------------------------------------------------------ el mundo: libro, celular, resaltador, el examen que barre el escritorio «bonito», la puerta y el temporizador
const pp = (a, b, u) => a.clone().lerp(b, u);
function arc3(a, b, h, u) { const p = pp(a, b, u); p.y += h * Math.sin(Math.PI * u); return p; }
const SHEET_CV = canvas(256, 336); const SHEET_TEX = cvTex(SHEET_CV[0]); SHEET3D.material.map = SHEET_TEX; SHEET3D.material.needsUpdate = true;
let AES_INIT = false;
function updateWorld(t, set) {
  STUDY_G.visible = true;
  if (!AES_INIT) { AES.forEach((a) => { a.p0 = a.m.position.clone(); a.r0 = a.m.rotation.clone(); }); AES_INIT = true; }
  // el libro: páginas subrayadas de colores en el plano del marcador; en el escritorio limpio se mueve a la derecha y se cierra
  const bx = set === 'timer' ? BOOK_TX : BOOK.x, cl = set === 'timer' ? smooth(prog(t, EV.cierra2 - 0.1, EV.cierra2 + 0.35)) : 0;
  for (const g of [BOOK.L, BOOK.R]) { g.position.x = bx; g.visible = true; g.page.material.map = set === 'slam' || set === 'aest' ? PAGE_HL : PAGE_PLAIN; }
  BOOK.R.rotation.z = Math.PI * cl * 0.985; BOOK.R.position.y = DESK_TOP + 0.012 + 0.012 * cl;
  for (const m of MESSY) m.visible = set === 'desk' || set === 'slam' || set === 'door';
  for (const m of CLEAN) m.visible = set === 'timer';
  // el escritorio «bonito» y el examen
  const dt = t - EV.exam;
  for (const a of AES) {
    a.m.visible = set === 'aest'; if (!a.m.visible) continue;
    if (dt <= 0) { a.m.position.copy(a.p0); a.m.rotation.copy(a.r0); continue; }
    const u = Math.min(dt, 1.6), yy = a.p0.y + a.v.y * u - 4.9 * u * u;
    a.m.position.set(a.p0.x + a.v.x * u, Math.max(0.03, yy), a.p0.z + a.v.z * u); a.m.rotation.set(a.r0.x + a.s * u * 0.6, a.r0.y + a.s * u, a.r0.z + a.s * u * 0.8);
  }
  for (const l of LEDS) { l.visible = set === 'aest'; l.material.color.set(Math.floor(t * 4 + l.position.x * 5) % 2 ? '#FF3EA5' : '#00E5D1'); }
  EXAM3D.visible = set === 'aest' && t >= EV.exam - 0.5;
  if (EXAM3D.visible) {
    const u = easeIn(prog(t, EV.exam - 0.5, EV.exam)), a = V3(DESK_X0 + 0.55, 3.0, 0.1), b = V3(DESK_X0 + 0.55, DESK_TOP + 0.012, 0.06);
    EXAM3D.position.copy(pp(a, b, u)); EXAM3D.rotation.set(-Math.PI / 2 * u + (1 - u) * 0.4, (1 - u) * 2.2, 0.15 + (1 - u) * 1.4);
    if (u >= 1) { EXAM3D.rotation.set(-Math.PI / 2, 0, 0.15); EXAM3D.position.y = DESK_TOP + 0.012 + 0.03 * pulse(t, EV.exam, 0.08); }
  }
  // la puerta: abierta; se cierra de golpe cuando el celular sale al pasillo
  DOOR_LEAF.rotation.y = set === 'door' ? -Math.PI / 2 * easeIn(prog(t, SHUT() - 0.22, SHUT())) - 0.03 * pulse(t, SHUT(), 0.12) * (t >= SHUT() ? 1 : 0) : set === 'timer' ? -Math.PI / 2 : -0.3;
  // temporizador 25:00 y la hoja que se llena de lo que recuerda
  if (set === 'timer') {
    const sec = Math.max(0, 1500 - Math.max(0, t - EV.minutos) * 8);
    drawTimerFace(TIMER_CV[1], sec); TIMER3D.tex.needsUpdate = true;
    const g = SHEET_CV[1], wr = clamp(prog(t, EV.escribe, T.SHEET));
    g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, 256, 336); g.strokeStyle = 'rgba(40,60,120,0.25)'; g.lineWidth = 2; for (let y = 40; y < 336; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
    const rr = mulberry32(31), n = Math.floor(wr * 12); g.strokeStyle = '#1a1a22'; g.lineWidth = 3;
    for (let k = 0; k < 12; k++) { const w = 120 + rr() * 110; if (k > n) break; const f = k < n ? 1 : wr * 12 - n; g.beginPath(); let x = 16; g.moveTo(x, 36 + k * 22); while (x < 16 + w * f) { x += 6; g.lineTo(x, 36 + k * 22 - 3 * Math.sin(x * 0.7 + k)); } g.stroke(); }
    SHEET_TEX.needsUpdate = true;
  }
  RING.visible = set === 'aest' && dt < 0.05; DESK_BEAM.visible = set !== 'door';
}
// los objetos en la mano: celular, resaltador y lápiz
let PH2D = null;
function postActor(t, set, A, J) {
  PH2D = null;
  PHONE3D.visible = false; HL3D.visible = false; PEN3D.visible = false; PHONE3D.scale.setScalar(1);
  const hand = (side) => (J ? J.world(side === 'l' ? J.ha_l : J.ha_r) : A.hip.clone());
  if (set === 'desk') { const h = hand('l'); PHONE3D.visible = true; PHONE3D.position.set(h.x + 0.03, h.y + 0.05, h.z + 0.04); PHONE3D.rotation.set(-0.1, -0.3, 0.2); PHONE3D.scale.setScalar(1.5); HL3D.visible = true; HL3D.position.set(DESK_X0 + 0.95, DESK_TOP + 0.02, 0.22); HL3D.rotation.set(0, 0.4, Math.PI / 2); }
  if (set === 'slam') {
    HL3D.visible = true;
    if (t < SLAM() + 0.02) { const h = hand('r'); HL3D.position.set(h.x, h.y + 0.04, h.z + 0.03); HL3D.rotation.set(0, 0, -0.5 + 1.6 * smooth(prog(t, SLAM() - 0.15, SLAM()))); }
    else { HL3D.position.set(DESK_X0 + 0.36, DESK_TOP + 0.02, 0.16); HL3D.rotation.set(0, 0.3, Math.PI / 2); }
  }
  if (set === 'aest') { PHONE3D.visible = true; const dt = t - EV.exam, u = Math.min(Math.max(0, dt), 1.4); PHONE3D.position.set(DESK_X0 + 0.3 + 1.1 * u, Math.max(0.03, DESK_TOP + 0.008 + 1.3 * u - 4.9 * u * u), 0.25 + 0.8 * u); PHONE3D.rotation.set(-Math.PI / 2 + 5 * u, 3 * u, 0.3); }
  if (set === 'door' && t < SHUT() + 0.05) {
    PHONE3D.visible = true;
    if (t < THROW()) { const h = hand('r'); PHONE3D.position.set(h.x, h.y + 0.04, h.z + 0.03); PHONE3D.rotation.set(0, 0.5, 0.2); }
    else { const u = prog(t, THROW(), SHUT() - 0.02), a = V3(A.hip.x - 0.4, 1.5, -1.3), b = V3(DOOR_X - 0.6, 0.9, -1.4); PHONE3D.position.copy(arc3(a, b, 0.4, u)); PHONE3D.rotation.set(9 * u, 4 * u, 7 * u); }
  }
  if ((set === 'desk' || set === 'door') && PHONE3D.visible) { PH2D = { p: PHONE3D.position.clone(), rot: set === 'door' && t >= THROW() ? 7 * prog(t, THROW(), SHUT()) : -0.25 }; PHONE3D.visible = false; }
  if (set === 'timer' && t >= EV.escribe - 0.2) { const h = hand('r'); PEN3D.visible = true; PEN3D.position.set(h.x + 0.01, h.y + 0.05, h.z + 0.02); PEN3D.rotation.set(0, 0, -0.5); }
}
function drawMockers(t, fr, set) { PL[3].m.visible = false; PLW.m.visible = false; return []; }
// ------------------------------------------------------------------ estilo del héroe: crema y tinta; venas kintsugi turquesa cuando por fin se pone a trabajar
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#09090b' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'desk' ? rimC('rgba(64,200,255,0.9)', 1, 1.6) : set === 'aest' ? rimC('rgba(255,62,165,0.9)', 1) : set === 'slam' ? rimC('rgba(249,255,0,0.9)', 1, 1.6) : rimC('rgba(0,229,209,0.95)', 1, 1.6);
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(0,229,209,${0.3 + 0.5 * g})` : 'rgba(64,200,255,0.25)', rim, face: face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) }) };
}
// ------------------------------------------------------------------ cielo: cuarto cerrado de noche
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  for (const [o, c] of [[0, '#05070c'], [0.5, '#0e1a24'], [1, '#05070c']]) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; MOUNT.forEach((m) => { m.visible = false; }); CLOUDS.forEach((m) => { m.visible = false; });
  starPts.visible = false; RAINL.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; perfil o 3/4 de frente, nunca desde atrás)
const SHOTS = [
  [0, 'flat'], [T.DESK, 'dWide'], [5.0, 'dClose'], [T.STAC, 'flat'], [T.SLAM, 'sSide'], [T.EYES, 'flat'],
  [T.AEST, 'aWide'], [32.3, 'aFall'], [34.6, 'aClose'], [T.ASKS, 'flat'], [T.DOOR, 'door'], [T.TIMER, 'tSide'], [53.0, 'tClose'], [T.SHEET, 'flat'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b);
  switch (sh.key) {
    case 'dWide': { const e = easeOut(u(T.DESK, 5.0)); return { tx: DX + 0.6, ty: lerp(1.45, 1.3, e), tz: -0.4, d: lerp(4.6, 4.1, e), yaw: 0.3, el: 0.12 }; }
    case 'dClose': { const e = u(5.0, T.STAC); return { tx: SIT_X + 0.35, ty: 1.12, tz: 0.05, d: lerp(2.2, 2.0, e), yaw: 0.5, el: 0.04 }; }
    case 'sSide': { const e = u(T.SLAM, T.EYES); return { tx: DX + 0.55, ty: 1.08, tz: 0, d: lerp(3.3, 3.0, e), yaw: 0.22, el: 0.1 }; }
    case 'aWide': { const e = easeOut(u(T.AEST, 32.3)); return { tx: DX + 0.5, ty: 1.3, tz: -0.3, d: lerp(4.6, 4.2, e), yaw: lerp(0.42, 0.3, e), el: 0.1 }; }
    case 'aFall': { const e = u(32.3, 34.6); return { tx: DX + 0.6, ty: lerp(1.5, 1.2, e), tz: 0, d: lerp(3.9, 4.3, e), yaw: 0.2, el: lerp(0.1, 0.22, e) }; }
    case 'aClose': { const e = u(34.6, T.ASKS); return { tx: DX + 0.4, ty: 1.15, tz: 0.1, d: lerp(3.2, 3.0, e), yaw: 0.45, el: 0.08 }; }
    case 'door': { const e = u(T.DOOR, T.TIMER); return { tx: DOOR_X + 1.25, ty: 1.15, tz: -1.3, d: lerp(4.0, 3.7, e), yaw: 0.42, el: 0.07 }; }
    case 'tSide': { const e = easeOut(u(T.TIMER, 53.0)); return { tx: DX + 0.78, ty: 1.15, tz: -0.1, d: lerp(4.5, 4.2, e), yaw: 0.2, el: 0.12 }; }
    case 'tClose': { const e = u(53.0, T.SHEET); return { tx: DX + 0.65, ty: 1.0, tz: 0.05, d: lerp(3.4, 3.2, e), yaw: 0.3, el: 0.26 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) { return 0.035 * pulseOn(t, SLAM(), 0.25) + 0.05 * pulseOn(t, EV.exam, 0.35) + 0.04 * pulseOn(t, SHUT(), 0.3); }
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
  heroL.position.copy(A.hip).add(V3(0.5, 0.7, 0.8));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  const g = kin(t);
  moonL.intensity = 0.4; moonL.color.set('#6a8ad8');
  hemi.color.set('#4a6a8a'); hemi.groundColor.set('#0a0a10'); hemi.intensity = 0.6;
  keyL.intensity = 0.5; keyL.color.set('#d0e8ff'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set(g > 0.05 ? '#00E5D1' : '#80c8ff'); heroL.intensity = 0.8 + 2.0 * g;
  DESK_SPOT.intensity = 24; screenL.intensity = 0; neonL.intensity = 0; ringL.intensity = 0; hallL.intensity = 0; winL.intensity = 6;
  if (set === 'desk') { screenL.intensity = 3.5 + 0.6 * Math.sin(t * 7); DESK_SPOT.intensity = 14; F('#0a1218', 0.03); }
  else if (set === 'slam') { DESK_SPOT.intensity = 30 + 40 * pulseOn(t, SLAM(), 0.2); F('#0a1218', 0.025); }
  else if (set === 'aest') { const on = t < EV.exam ? 1 : 0.25; neonL.intensity = 18 * on + 4; ringL.intensity = 6 * on; hemi.color.set('#8a4a8a'); F('#1a0a1c', 0.03); }
  else if (set === 'door') { hallL.intensity = 18; DESK_SPOT.intensity = 10; F('#100e0a', 0.025); }
  else if (set === 'timer') { DESK_SPOT.intensity = 34; hemi.intensity = 0.75; F('#081414', 0.02); }
  renderer.toneMappingExposure = 1.3;
}
// ------------------------------------------------------------------ partículas: polvo en el haz del flexo, chispas del marcador, papeles del examen, aura turquesa
function particles(t, set, A, J) {
  for (let i = 0; i < MIST_N; i++) mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (!FLAT[set] && i < 120) { const ph = (t * (0.02 + 0.03 * s.e) + s.a) % 1; o = [DX + 0.1 + s.b * 1.6 + 0.1 * Math.sin(t * 0.4 + s.d * 6), 0.8 + ph * 2.6, -0.6 + s.c * 1.2, [0.8, 1, 0.95], 0.35 * Math.sin(Math.PI * ph), 0.006 + 0.008 * s.e]; }
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const bursts = [];
  if (set === 'slam' && t >= SLAM()) bursts.push([SLAM(), V3(DESK_X0 + 0.36, DESK_TOP + 0.05, 0.16), 1.2, [0.98, 1, 0], [1, 0.72, 0.01]]);
  if (set === 'aest' && t >= EV.exam) bursts.push([EV.exam, V3(DESK_X0 + 0.6, DESK_TOP + 0.05, 0.05), 1.6, [0.93, 0.11, 0.09], [0, 0.9, 0.82]]);
  if (set === 'door' && t >= SHUT()) bursts.push([SHUT(), V3(DOOR_X + 0.05, 1.2, -1.3), 1.0, [1, 0.85, 0.5], [0, 0.9, 0.82]]);
  const g = kin(t);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 260 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.1 + s.c * 1.4;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && y > 0.01 && dt < 0.3 + 0.6 * s.d) o = [x, y, zz, i % 2 ? b[3] : b[4], 1.2 * (1 - dt / (0.3 + 0.6 * s.d)), 0.008 + 0.012 * s.e];
    } else if (i >= 260 && i < 380 && g > 0.02 && A.alpha > 0 && !FLAT[set]) {
      const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
      o = [chest.x + Math.cos(a2) * (0.1 + 0.4 * ph), chest.y - 0.3 + s.c * 0.7 + ph * 0.6, chest.z + 0.1 + Math.sin(a2) * 0.15, [0, 0.9, 0.82], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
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
function bodyRect(J) { if (!J) return; const P = ['neck', 'hip', 'kn_l', 'kn_r', 'ft_l', 'ft_r', 'ha_l', 'ha_r', 'el_l', 'el_r'].filter((k) => J[k]).map((k) => S(J.world(J[k]))).filter((p) => p[2] < 1); if (!P.length) return; const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); HEADS.push([Math.min(...xs) - 30, Math.min(...ys) - 30, Math.max(...xs) + 30, Math.max(...ys) + 30]); }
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
// ------------------------------------------------------------------ los pósters a pantalla completa (E06)
const ST_INK = { color: PK.cream, back: '#d8cfc4', ink: PK.coal, seed: 9 };
const CARD = [130, 500, 950, 1330];                                     // zona de tarjetas centrales (los subtítulos van arriba o abajo)
const fullBg = (c) => { ctx.fillStyle = c; ctx.fillRect(-40, -40, W + 80, H + 80); };
function clockFace(cx, cy, R, a1, a2, o = {}) {
  ctx.save(); ctx.translate(cx, cy);
  ctx.fillStyle = o.face || PK.cream; ctx.strokeStyle = o.rim || PK.mag; ctx.lineWidth = R * 0.11; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = PK.coal; ctx.lineWidth = R * 0.03; ctx.beginPath(); ctx.arc(0, 0, R * 0.93, 0, 7); ctx.stroke();
  for (let k = 0; k < 60; k++) { const a = k * Math.PI / 30, big = k % 5 === 0; ctx.lineWidth = big ? R * 0.045 : R * 0.015; ctx.beginPath(); ctx.moveTo(Math.sin(a) * R * (big ? 0.72 : 0.8), -Math.cos(a) * R * (big ? 0.72 : 0.8)); ctx.lineTo(Math.sin(a) * R * 0.86, -Math.cos(a) * R * 0.86); ctx.stroke(); }
  ctx.lineCap = 'round'; ctx.strokeStyle = PK.coal;
  ctx.lineWidth = R * 0.08; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(a1) * R * 0.45, -Math.cos(a1) * R * 0.45); ctx.stroke();
  ctx.lineWidth = R * 0.05; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(a2) * R * 0.72, -Math.cos(a2) * R * 0.72); ctx.stroke();
  ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.arc(0, 0, R * 0.07, 0, 7); ctx.fill();
  ctx.restore();
}
function bookIcon(cx, cy, s, hl = 0) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = PK.mag; ctx.strokeStyle = PK.coal; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(-330, -190); ctx.lineTo(0, -150); ctx.lineTo(330, -190); ctx.lineTo(330, 210); ctx.lineTo(0, 250); ctx.lineTo(-330, 210); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (const s2 of [-1, 1]) {
    ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.moveTo(0, -130); ctx.quadraticCurveTo(s2 * 150, -190, s2 * 305, -160); ctx.lineTo(s2 * 305, 185); ctx.quadraticCurveTo(s2 * 150, 160, 0, 225); ctx.closePath(); ctx.fill(); ctx.lineWidth = 8; ctx.stroke();
    for (let k = 0; k < 9; k++) { const y = -105 + k * 34, w = 200 - (k % 3) * 30; if (hl > 0 && k < 9 * hl) { ctx.fillStyle = ['rgba(249,255,0,0.85)', 'rgba(255,62,165,0.7)', 'rgba(0,229,209,0.7)'][k % 3]; ctx.fillRect(s2 > 0 ? 40 : -40 - w, y - 14, w, 24); } ctx.fillStyle = 'rgba(9,10,14,0.7)'; ctx.fillRect(s2 > 0 ? 50 : -50 - w + 20, y - 4, w - 20, 7); }
  }
  ctx.restore();
}
function phoneIcon(cx, cy, s, t, rot = 0) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(s, s);
  halo(0, 0, 520, '0,229,209', 0.45);
  ctx.fillStyle = PK.coal; ctx.strokeStyle = PK.cream; ctx.lineWidth = 16; rrect(ctx, -190, -360, 380, 720, 56); ctx.fill(); ctx.stroke();
  const gr = ctx.createLinearGradient(0, -320, 0, 320); gr.addColorStop(0, '#00E5D1'); gr.addColorStop(1, '#0a3a6a'); ctx.fillStyle = gr; rrect(ctx, -160, -320, 320, 620, 30); ctx.fill();
  for (let k = 0; k < 3; k++) { const y = -240 + k * 130 + ((t * 300) % 130); ctx.fillStyle = 'rgba(245,240,232,0.85)'; rrect(ctx, -130, y, 260, 100, 18); ctx.fill(); ctx.fillStyle = PK.mag; ctx.font = `900 46px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(['♥ 99+', '▶ 0:15', '💬 12'][k], 0, y + 52); }
  ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.arc(150, -330, 52, 0, 7); ctx.fill(); ctx.fillStyle = PK.cream; ctx.font = `900 46px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('9+', 150, -328);
  ctx.restore();
}
function gear(cx, cy, R, teeth, ang, fill, a = 1) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.globalAlpha *= a; ctx.fillStyle = fill; ctx.strokeStyle = PK.coal; ctx.lineWidth = 10;
  ctx.beginPath(); for (let k = 0; k < teeth * 2; k++) { const a0 = k * Math.PI / teeth, r = k % 2 ? R * 0.82 : R; ctx.lineTo(Math.cos(a0 - 0.12) * r, Math.sin(a0 - 0.12) * r); ctx.lineTo(Math.cos(a0 + 0.12) * r, Math.sin(a0 + 0.12) * r); } ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(0, 0, R * 0.28, 0, 7); ctx.fill();
  ctx.restore();
}
function brainShape(cx, cy, s, fill) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.fillStyle = fill; ctx.strokeStyle = PK.coal; ctx.lineWidth = 16;
  const L = [[-230, -60, 150], [-120, -170, 150], [40, -190, 160], [190, -110, 150], [250, 40, 130], [120, 120, 150], [-60, 110, 160], [-220, 80, 130]];
  ctx.beginPath(); for (const [x, y, r] of L) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); } ctx.fill();
  ctx.save(); ctx.globalCompositeOperation = 'destination-over'; ctx.lineWidth = 34; ctx.beginPath(); for (const [x, y, r] of L) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); } ctx.stroke(); ctx.restore();
  ctx.strokeStyle = 'rgba(9,10,14,0.45)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  for (const [x0, y0, x1, y1, cx1, cy1] of [[-280, -20, -60, -40, -170, -120], [-20, -260, 0, 60, 60, -100], [120, -200, 300, 20, 260, -120], [-240, 120, 120, 180, -60, 60]]) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx1, cy1, x1, y1); ctx.stroke(); }
  ctx.restore();
}
function flames(cx, cy, w, h, t, fr, a = 1) {
  ctx.save(); ctx.globalAlpha = a;
  for (let k = 0; k < 16; k++) { const r = mulberry32(k * 13), x = cx + (r() - 0.5) * w, hh = h * (0.5 + 0.6 * r()), ph = t * (6 + 4 * r()) + k;
    ctx.fillStyle = [PK.gold, PK.fire, PK.mag][k % 3]; ctx.beginPath(); ctx.moveTo(x - 50, cy); ctx.quadraticCurveTo(x - 30 + 30 * Math.sin(ph), cy - hh * 0.6, x + 15 * Math.sin(ph * 1.3), cy - hh * (1 + 0.15 * Math.sin(ph))); ctx.quadraticCurveTo(x + 40, cy - hh * 0.5, x + 50, cy); ctx.fill(); }
  ctx.restore();
}
function paperSheet(cx, cy, w, h, rot, lines, o = {}) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(9,10,14,0.25)'; ctx.fillRect(-w / 2 + 16, -h / 2 + 18, w, h);
  ctx.fillStyle = o.bg || '#fffdf6'; ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeRect(-w / 2, -h / 2, w, h);
  if (o.ruled) { ctx.strokeStyle = 'rgba(0,120,200,0.25)'; ctx.lineWidth = 3; for (let y = -h / 2 + 120; y < h / 2 - 20; y += 52) { ctx.beginPath(); ctx.moveTo(-w / 2 + 10, y); ctx.lineTo(w / 2 - 10, y); ctx.stroke(); } ctx.strokeStyle = 'rgba(236,29,22,0.4)'; ctx.beginPath(); ctx.moveTo(-w / 2 + 70, -h / 2); ctx.lineTo(-w / 2 + 70, h / 2); ctx.stroke(); }
  if (lines) lines(w, h);
  ctx.restore();
}
function poster(t, set, fr) {
  ctx.save();
  const pk = (t0, tau = 0.25) => (t >= t0 ? pulse(t, t0, tau) : 0);
  const STC = [EV.libro1, EV.celular1, EV.libro2, EV.celular2, EV.libro3, EV.celular3];
  const shk = set === 'stac' ? (t >= EV.eso1 ? 22 * pk(EV.eso1, 0.3) + 16 * pk(EV.estudiar1, 0.3) + 3 : 14 * Math.max(...STC.map((x) => pk(x, 0.18)))) : set === 'clock3' ? 3 + 8 * pk(0, 0.4) : set === 'color' ? 14 * pk(EV.colorear, 0.25) : set === 'eyes' ? 2 + 10 * pk(EV.ya, 0.25) : set === 'leer' ? 16 * pk(T.LEER, 0.3) + 12 * pk(EV.aprender, 0.25) : set === 'brain' ? 20 * pk(T.BRAIN, 0.4) + 12 * pk(EV.funciona, 0.25) : set === 'work' ? 10 + 16 * pk(EV.ponlo, 0.3) : set === 'final' ? 14 * pk(T.FINAL, 0.3) + 22 * pk(EV.final, 0.25) : 2;
  ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'clock3') {
    // crema + rojo: un reloj que gira a lo loco (tres horas pasando en un segundo)
    fullBg(PK.cream); halftone(W, H, 700, '236,29,22', 0.1); halftone(0, 0, 500, '9,10,14', 0.06);
    const sp = 1 + 2 * smooth(prog(t, 1.6, 3.0)); clockFace(540, 910, 330, t * 2.2 * sp, t * 26 * sp);
    for (let k = 0; k < 3; k++) { const a = -0.6 + k * 0.5 + t * 2; ctx.save(); ctx.strokeStyle = PK.mag; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(540, 910, 400 + k * 34, a, a + 0.6); ctx.stroke(); ctx.restore(); }
    if (t >= EV.horas) { ctx.save(); ctx.translate(540, 1300); ctx.rotate(-0.03); const pop = 1 + 0.4 * (1 - easeOut(prog(t, EV.horas, EV.horas + 0.12))); ctx.scale(pop, pop); ctx.fillStyle = PK.coal; ctx.fillRect(-220, -50, 440, 100); ctx.fillStyle = PK.fire; ctx.font = `900 64px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('03:00 AM', 0, 4); ctx.restore(); }
    RESERVED.push(CARD);
  } else if (set === 'stac') {
    // LIBRO / CELULAR: un corte seco por palabra; ¡ESO NO ES ESTUDIAR! en rojo
    if (t >= EV.eso1) {
      fullBg(PK.mag); halftone(0, H, 700, '9,10,14', 0.15);
      const a = smooth(prog(t, EV.eso1, EV.eso1 + 0.1)); bookIcon(370, 860, 0.62); phoneIcon(760, 880, 0.55, t, 0.12);
      ctx.save(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 70; ctx.lineCap = 'round'; const u1 = easeOut(prog(t, EV.eso1, EV.eso1 + 0.14)), u2 = easeOut(prog(t, EV.estudiar1, EV.estudiar1 + 0.14));
      ctx.beginPath(); ctx.moveTo(170, 560); ctx.lineTo(lerp(170, 910, u1), lerp(560, 1240, u1)); ctx.stroke(); if (u2 > 0) { ctx.beginPath(); ctx.moveTo(910, 560); ctx.lineTo(lerp(910, 170, u2), lerp(560, 1240, u2)); ctx.stroke(); } ctx.restore();
    } else {
      let k = 0; STC.forEach((x, i) => { if (t >= x - 0.04) k = i; });
      const t0 = STC[k] - 0.04, z = 1 + 0.18 * (1 - easeOut(prog(t, t0, t0 + 0.16)));
      ctx.translate(540, 920); ctx.scale(z, z); ctx.translate(-540, -920);
      if (k % 2 === 0) { fullBg(PK.cream); halftone(W, 0, 600, '236,29,22', 0.1); bookIcon(540, 920, 1.25); }
      else { fullBg(PK.coal); halftone(0, H, 700, '0,229,209', 0.1); phoneIcon(540, 920, 1.0, t, (k % 4 === 1 ? -1 : 1) * 0.08); }
    }
    RESERVED.push(CARD);
  } else if (set === 'color') {
    // la página «estudiada»: CAPÍTULO 4 se llena de resaltador hasta ser un cuadro; luego, COLOREAR
    fullBg('#e8e2d6'); halftone(W, H, 600, '255,62,165', 0.12);
    const fill = smooth(prog(t, EV.subrayaste - 0.1, EV.eso2)), art = smooth(prog(t, EV.picasso - 0.05, EV.picasso + 0.2));
    if (art > 0) { ctx.save(); ctx.globalAlpha = art; ctx.fillStyle = PK.gold; ctx.fillRect(130, 470, 820, 900); ctx.fillStyle = '#a86a24'; ctx.fillRect(160, 500, 760, 840); ctx.restore(); }
    paperSheet(540, 920, 700, 800, -0.02, (w, h) => {
      ctx.fillStyle = PK.coal; ctx.font = `900 56px ${SANS}`; ctx.textAlign = 'left'; ctx.fillText('CAPÍTULO 4', -w / 2 + 50, -h / 2 + 90);
      const N = 14, cols = ['rgba(249,255,0,0.9)', 'rgba(255,62,165,0.75)', 'rgba(0,229,209,0.75)', 'rgba(255,183,3,0.8)'];
      for (let k = 0; k < N; k++) {
        const y = -h / 2 + 160 + k * 44, ww = w - 120 - (k * 37 % 90), f = clamp(fill * N * 1.2 - k);
        if (f > 0) { ctx.fillStyle = cols[(k + (fill > 0.6 ? 1 : 0)) % 4]; ctx.fillRect(-w / 2 + 44, y - 22, (ww + 12) * f, 34); }
        ctx.fillStyle = 'rgba(9,10,14,0.65)'; ctx.fillRect(-w / 2 + 50, y - 8, ww, 8);
      }
      if (fill > 0 && fill < 1) { const k = Math.min(N - 1, Math.floor(fill * N * 1.2)), f = clamp(fill * N * 1.2 - k), y = -h / 2 + 160 + k * 44, x = -w / 2 + 44 + (w - 120) * f;
        ctx.save(); ctx.translate(x, y - 60); ctx.rotate(0.7); ctx.fillStyle = PK.fire; ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; rrect(ctx, -30, -150, 60, 190, 14); ctx.fill(); ctx.stroke(); ctx.fillStyle = PK.coal; ctx.fillRect(-30, -190, 60, 50); ctx.restore(); }
    });
    if (art > 0) { ctx.save(); ctx.globalAlpha = art; ctx.fillStyle = PK.cream; ctx.strokeStyle = PK.coal; ctx.lineWidth = 5; ctx.fillRect(620, 1260, 300, 80); ctx.strokeRect(620, 1260, 300, 80); ctx.fillStyle = PK.coal; ctx.font = `italic 700 40px ${SERIF}`; ctx.textAlign = 'center'; ctx.fillText('«Picasso», 2026', 770, 1312); ctx.restore(); }
    if (t >= EV.colorear - 0.05) {
      const L = 'COLOREAR'.split(''), cl = [PK.mag, PK.fire, PK.cyan, PK.violet, PK.gold, PK.mag, PK.cyan, PK.fire];
      L.forEach((c, i) => { const t0 = EV.colorear - 0.05 + i * 0.07; if (t < t0) return; const u = easeOut(prog(t, t0, t0 + 0.14)), x = 175 + i * 104, y = 900 - 30 * Math.sin(t * 9 + i) - 80 * (1 - u);
        ctx.save(); ctx.translate(x, y); ctx.rotate((i % 2 ? 1 : -1) * 0.08); ctx.scale(0.6 + 0.4 * u, 0.6 + 0.4 * u); ctx.fillStyle = cl[i]; ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.fillRect(-48, -60, 96, 120); ctx.strokeRect(-48, -60, 96, 120);
        ctx.fillStyle = PK.coal; ctx.font = `900 90px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c, 0, 6); ctx.restore(); });
    }
    RESERVED.push(CARD);
  } else if (set === 'eyes') {
    // ECU: ojos cerrados y un anillo rojo que se vacía (3, 2, 1)
    fullBg('#06070b'); halo(540, 920, 700, '236,29,22', 0.25);
    const cx = 540, cy = 900, R = 360, cl = smooth(prog(t, EV.ojos - 0.1, EV.ojos + 0.15));
    ctx.fillStyle = PK.cream; ctx.strokeStyle = PK.coal; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.stroke();
    for (const ex of [cx - 130, cx + 130]) {
      ctx.strokeStyle = PK.coal; ctx.lineCap = 'round'; ctx.lineWidth = 24;
      if (cl < 0.5) { ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.ellipse(ex, cy - 30, 44, 44 * (1 - cl * 1.6), 0, 0, 7); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(ex, cy - 50, 56, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke(); for (let k = -1; k <= 1; k++) { ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(ex + k * 30, cy + 2); ctx.lineTo(ex + k * 38, cy + 22); ctx.stroke(); } }
    }
    ctx.lineWidth = 20; ctx.beginPath(); ctx.moveTo(cx - 70, cy + 170); ctx.quadraticCurveTo(cx, cy + 140 + 20 * Math.sin(t * 20), cx + 70, cy + 170); ctx.stroke();
    const d = t >= EV.que ? 0.5 + 0.5 * Math.sin(t * 9) : 0; ctx.fillStyle = 'rgba(0,229,209,0.9)'; ctx.beginPath(); ctx.ellipse(cx + 300, cy - 200 + 30 * ((t * 1.4) % 1), 18, 28, 0, 0, 7); ctx.globalAlpha = d; ctx.fill(); ctx.globalAlpha = 1;
    const u = clamp(prog(t, EV.rapido, T.BLANK)); ctx.strokeStyle = 'rgba(236,29,22,0.25)'; ctx.lineWidth = 34; ctx.beginPath(); ctx.arc(cx, cy, R + 60, 0, 7); ctx.stroke();
    ctx.strokeStyle = PK.mag; ctx.shadowColor = PK.mag; ctx.shadowBlur = 30; ctx.beginPath(); ctx.arc(cx, cy, R + 60, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - u)); ctx.stroke(); ctx.shadowBlur = 0;
    const n = Math.max(1, 3 - Math.floor(u * 3)); ctx.save(); ctx.translate(cx, cy - R - 60); ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.arc(0, 0, 62, 0, 7); ctx.fill(); ctx.fillStyle = PK.cream; ctx.font = `900 84px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(n), 0, 6); ctx.restore();
    HEADS.push([cx - R - 100, cy - R - 130, cx + R + 100, cy + R + 66]);
  } else if (set === 'blank') {
    // silencio seco: crema vacía y unos puntos suspensivos que flotan
    fullBg(PK.cream);
    for (let k = 0; k < 3; k++) { const a = prog(t, T.BLANK + 0.2 + k * 0.25, T.BLANK + 0.3 + k * 0.25); ctx.fillStyle = PK.coal; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(420 + k * 120, 920 - 16 * Math.sin(t * 4 + k), 26, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1; RESERVED.push(CARD);
  } else if (set === 'nada') {
    // NADA: la cabeza vacía, ojos en blanco, y hojas en blanco que flotan (y se van)
    fullBg(PK.cream); halftone(0, H, 700, '9,10,14', 0.06);
    const fly = smooth(prog(t, EV.aprendiste2 || 26.9, (EV.aprendiste2 || 26.9) + 0.8));
    for (let k = 0; k < 7; k++) { const r = mulberry32(k * 7 + 3), a = k / 7 * Math.PI * 2 + t * 0.4, R = 400 + 30 * Math.sin(t + k) + 700 * fly * r();
      paperSheet(540 + Math.cos(a) * R, 920 + Math.sin(a) * R * 0.9, 150, 190, 0.3 * Math.sin(t * 1.2 + k), null, { bg: '#ffffff' }); }
    const cx = 540, cy = 920, R = 300;
    ctx.fillStyle = '#fffdf6'; ctx.strokeStyle = PK.coal; ctx.lineWidth = 20; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.stroke();
    ctx.setLineDash([18, 18]); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(9,10,14,0.3)'; ctx.beginPath(); ctx.arc(cx, cy - 20, 150, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    for (const ex of [cx - 110, cx + 110]) { ctx.fillStyle = '#ffffff'; ctx.strokeStyle = PK.coal; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(ex, cy - 20, 54, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(cx - 60, cy + 150); ctx.lineTo(cx + 60, cy + 150); ctx.stroke();
    const sw = ((t * 1.7) % 1); ctx.fillStyle = 'rgba(9,10,14,0.35)'; ctx.font = `italic 700 54px ${SERIF}`; ctx.textAlign = 'center'; ctx.globalAlpha = 1 - sw; ctx.fillText('…', cx + 200, cy - 250 - 60 * sw); ctx.globalAlpha = 1;
    HEADS.push([cx - R - 20, cy - R - 20, cx + R + 20, cy + R + 20]); RESERVED.push(CARD);
  } else if (set === 'leer') {
    // LEER ≠ APRENDER: negro / rojo en diagonal, un ojo sobre el libro contra un cerebro encendido
    fullBg(PK.coal); ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.moveTo(-40, 1150); ctx.lineTo(W + 40, 690); ctx.lineTo(W + 40, H + 40); ctx.lineTo(-40, H + 40); ctx.fill();
    bookIcon(330, 730, 0.5);
    ctx.save(); ctx.translate(330, 600); ctx.fillStyle = PK.cream; ctx.strokeStyle = PK.cream; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(0, 0, 110, 56, 0, 0, 7); ctx.fill(); ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(0, 6, 34, 0, 7); ctx.fill(); ctx.restore();
    const on = smooth(prog(t, EV.aprender - 0.05, EV.aprender + 0.2)); brainShape(760, 1130, 0.5, lerpC('#8a8690', '#FF9FC8', on)); if (on > 0) halo(760, 1130, 380, '249,255,0', 0.5 * on);
    ctx.save(); ctx.translate(560, 920); ctx.rotate(-0.4); ctx.fillStyle = PK.cream; ctx.fillRect(-120, -60, 240, 40); ctx.fillRect(-120, 20, 240, 40); ctx.strokeStyle = PK.fire; ctx.lineWidth = 34; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(60, -140); ctx.lineTo(-60, 140); ctx.stroke(); ctx.restore();
    RESERVED.push(CARD);
  } else if (set === 'asks') {
    // el examen solo pregunta: PREGUNTA 1, renglones vacíos y un cursor que parpadea
    fullBg(PK.coal); halftone(W, 0, 700, '236,29,22', 0.12);
    paperSheet(540, 900, 720, 760, 0.02, (w, h) => {
      ctx.fillStyle = PK.mag; ctx.fillRect(-w / 2, -h / 2, w, 130); ctx.fillStyle = PK.cream; ctx.font = `900 76px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PREGUNTA 1', 0, -h / 2 + 68);
      ctx.fillStyle = PK.coal; ctx.font = `italic 700 64px ${SERIF}`; ctx.fillText('¿Qué sabes?', 0, -h / 2 + 230);
      ctx.strokeStyle = 'rgba(9,10,14,0.5)'; ctx.lineWidth = 5; for (let k = 0; k < 5; k++) { const y = -h / 2 + 360 + k * 80; ctx.beginPath(); ctx.moveTo(-w / 2 + 60, y); ctx.lineTo(w / 2 - 60, y); ctx.stroke(); }
      if (Math.floor(t * 3) % 2) { ctx.fillStyle = PK.coal; ctx.fillRect(-w / 2 + 64, -h / 2 + 300, 10, 54); }
      if (t >= EV.sabes) { const u = 1 + 0.5 * (1 - easeOut(prog(t, EV.sabes, EV.sabes + 0.12))); ctx.save(); ctx.translate(w / 2 - 130, h / 2 - 140); ctx.rotate(-0.2); ctx.scale(u, u); ctx.strokeStyle = PK.mag; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(0, 0, 100, 0, 7); ctx.stroke(); ctx.fillStyle = PK.mag; ctx.font = `900 130px ${SANS}`; ctx.fillText('?', 0, 8); ctx.restore(); }
    });
    RESERVED.push(CARD);
  } else if (set === 'brain' || set === 'work') {
    // el cerebro funciona: engranajes que se encienden; «nunca lo obligas» -> se apagan; ¡PONLO A TRABAJAR! -> en llamas
    const work = set === 'work';
    fullBg(work ? PK.mag : '#071014'); halftone(work ? 0 : W, work ? H : 0, 700, work ? '9,10,14' : '0,229,209', 0.14);
    const lit = work ? 1 : smooth(prog(t, T.BRAIN, T.BRAIN + 0.5)) * (1 - 0.75 * smooth(prog(t, EV.solo2, EV.obligas + 0.3)));
    const sp = work ? 9 : lerp(0.6, 1, lit) * (1 + 3 * smooth(prog(t, EV.funciona - 0.1, EV.funciona + 0.2)) * (1 - smooth(prog(t, EV.solo2, EV.obligas))));
    if (work) flames(540, 1400, 980, 1000, t, fr, 0.95);
    halo(540, 900, 650, work ? '249,255,0' : '0,229,209', 0.35 * lit);
    brainShape(540, 900, 1.15, lerpC('#6a6a74', '#FF9FC8', lit));
    const ang = t * sp;
    if (work) flames(540, 640, 560, 260, t * 1.3, fr, 0.9);
    gear(420, 840, 150, 10, ang, lerpC('#4a4a52', PK.cyan, lit)); gear(640, 760, 110, 8, -ang * 1.36 + 0.2, lerpC('#4a4a52', PK.fire, lit)); gear(650, 1010, 120, 9, -ang * 1.25, lerpC('#4a4a52', PK.gold, lit));
    if (!work && t >= EV.memoria - 0.1 && t < EV.cerebro) for (let k = 0; k < 6; k++) { const u = ((t - EV.memoria) * 0.6 + k / 6) % 1, x = -60 + u * 1200, y = 640 + 60 * Math.sin(u * 9 + k) + (k % 2) * 520; ctx.fillStyle = k % 2 ? PK.fire : PK.cyan; ctx.font = `900 ${90 + 20 * (k % 3)}px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText(k % 2 ? '♪' : '♫', x, y); }
    if (!work && t >= EV.solo2) { const a = smooth(prog(t, EV.solo2, EV.solo2 + 0.3)); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = PK.cream; ctx.font = `900 ${80}px ${SANS}`; ctx.textAlign = 'center'; for (let k = 0; k < 3; k++) { const ph = ((t - EV.solo2) * 0.8 + k / 3) % 1; ctx.globalAlpha = a * (1 - ph); ctx.fillText('z', 820 + 60 * k + 20 * ph, 620 - 120 * ph - 40 * k); } ctx.restore(); }
    RESERVED.push(CARD);
  } else if (set === 'sheet') {
    // la hoja de lo que recuerda: lo que no salió, marcado en rojo -> ESO estudias
    fullBg(PK.cream); halftone(W, H, 600, '236,29,22', 0.08);
    const mk = smooth(prog(t, EV.recuerdes2 - 0.3, EV.recuerdes2 + 0.4)), es = t >= EV.estudias - 0.05;
    paperSheet(540, 910, 720, 820, -0.015, (w, h) => {
      ctx.fillStyle = PK.coal; ctx.font = `900 52px ${SANS}`; ctx.textAlign = 'left'; ctx.fillText('LO QUE RECUERDO:', -w / 2 + 90, -h / 2 + 80);
      const rr = mulberry32(77), gaps = [2, 5, 8];
      for (let k = 0; k < 11; k++) { const y = -h / 2 + 160 + k * 52; if (gaps.includes(k)) { if (mk > 0) { ctx.save(); ctx.strokeStyle = PK.mag; ctx.lineWidth = 9; ctx.globalAlpha = mk; ctx.beginPath(); ctx.ellipse(-w / 2 + 250, y - 10, 180 * mk, 30, -0.03, 0, 7); ctx.stroke(); ctx.font = `900 46px ${SANS}`; ctx.fillStyle = PK.mag; ctx.fillText('?', -w / 2 + 90, y + 4); ctx.restore(); } continue; }
        ctx.strokeStyle = '#1a1a40'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); let x = -w / 2 + 90; ctx.moveTo(x, y); const ww = 300 + rr() * 220; while (x < -w / 2 + 90 + ww) { x += 12; ctx.lineTo(x, y - 6 * Math.sin(x * 0.4 + k)); } ctx.stroke(); }
      if (es) { const u = easeOut(prog(t, EV.estudias - 0.05, EV.estudias + 0.15)); ctx.save(); ctx.translate(w / 2 - 170, -h / 2 + 330); ctx.rotate(-0.12); ctx.scale(0.6 + 0.4 * u, 0.6 + 0.4 * u); ctx.fillStyle = PK.mag; ctx.fillRect(-150, -55, 300, 110); ctx.fillStyle = PK.cream; ctx.font = `900 48px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ESTUDIA', 0, -14); ctx.fillText('ESTO', 0, 32); ctx.restore();
        ctx.strokeStyle = PK.mag; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(w / 2 - 230, -h / 2 + 390); ctx.quadraticCurveTo(-60, -60, -w / 2 + 440, -h / 2 + 260); ctx.stroke(); }
    });
    RESERVED.push(CARD);
  } else if (set === 'final') {
    // negro + rojo + amarillo: sentado de verdad, libro abierto, 25:00 corriendo y el celular fuera del cuadro
    fullBg(PK.coal); ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.moveTo(-40, 1560); ctx.lineTo(W + 40, 1320); ctx.lineTo(W + 40, 1500); ctx.lineTo(-40, 1740); ctx.fill();
    halftone(W, 0, 640, '249,255,0', 0.08);
    const k = 3.4, ppm = k / MPU, hipX = 190, hipY = 1150, deskY = hipY - 0.2 * ppm, floorY = hipY + 0.58 * ppm;
    ctx.fillStyle = '#2a2430'; ctx.fillRect(hipX - 0.2 * ppm, hipY + 0.04 * ppm, 0.4 * ppm, 0.05 * ppm); ctx.fillRect(hipX - 12, hipY + 0.09 * ppm, 24, floorY - hipY - 0.09 * ppm);
    const dx0 = hipX + 0.45 * ppm, dx1 = Math.min(1000, dx0 + 1.2 * ppm); ctx.fillStyle = '#6a4a34'; ctx.fillRect(dx0, deskY, dx1 - dx0, 22); ctx.fillStyle = '#3a2618'; ctx.fillRect(dx0 + 14, deskY + 22, 22, floorY - deskY - 22); ctx.fillRect(dx1 - 36, deskY + 22, 22, floorY - deskY - 22);
    ctx.fillStyle = PK.cream; ctx.fillRect(0, floorY, W, 8);
    bookIcon(dx0 + 0.36 * ppm, deskY - 50, 0.42);
    const sec = Math.max(0, 1500 - (t - T.FINAL) * 1); const tc = canvas(256, 256); drawTimerFace(tc[1], sec); ctx.drawImage(tc[0], Math.min(dx1 - 0.42 * ppm, 940 - 0.42 * ppm), deskY - 0.42 * ppm - 10, 0.42 * ppm, 0.42 * ppm);
    halo(dx0 + 0.36 * ppm, deskY - 60, 360, '0,229,209', 0.35);
    const p = breathe(PS.sitWrite, t, 0.5), pen = [dx0 + 0.3 * ppm + 18 * Math.sin(t * 5.3), deskY - 12 - 4 * Math.abs(Math.sin(t * 9))];
    const J = drawStick([hipX, hipY], k, p, { seed: 9 + fr * 7, facing: 1, anchorHip: true, color: PK.cream, back: '#e0d8cc', ink: PK.coal, glow: 'rgba(0,229,209,0.8)', cracks: 1.4, rim: { col: 'rgba(0,229,209,0.95)', dx: 1.6, dy: -1.6, wid: 2.4, blur: 8, a: 1 }, ik: [{ side: 'r', target: pen, amt: 1 }, { side: 'l', target: [dx0 + 0.1 * ppm, deskY - 6], amt: 1 }], post: face({ ink: PK.coal, ...(MOOD.focus || {}) }) });
    // el celular sale volando fuera del cuadro con «CELULAR AFUERA»
    if (t < EV.celular5 + 0.8) { const u = easeIn(prog(t, EV.celular5 - 0.1, EV.celular5 + 0.6)); phoneIcon(900 + 500 * u, 860 - 300 * u, 0.3, t, 0.3 + 6 * u); }
    if (t >= EV.guarda - 0.05 && t < EV.libro5 + 0.2) { const u = easeOut(prog(t, EV.guarda - 0.05, EV.guarda + 0.12)); ctx.save(); ctx.translate(800, 720); ctx.scale(u, u); ctx.fillStyle = PK.fire; ctx.strokeStyle = PK.coal; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-70, -100); ctx.lineTo(70, -100); ctx.lineTo(70, 100); ctx.lineTo(0, 50); ctx.lineTo(-70, 100); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    stickHead(J); RESERVED.push([200, 640, 950, 1380]);
  }
  ctx.restore();
  grain(set === 'eyes' || set === 'brain' ? 0.5 : 1);
}
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { clock3: 'cream', color: 'cream', eyes: 'black', blank: 'cream', nada: 'cream', leer: 'black', asks: 'black', brain: 'black', work: 'mag', sheet: 'cream', final: 'black' };
function bgOf(set, t) { if (set !== 'stac') return BG_OF[set] || 'dark'; if (t >= EV.eso1) return 'mag'; let k = 0; [EV.libro1, EV.celular1, EV.libro2, EV.celular2, EV.libro3, EV.celular3].forEach((x, i) => { if (t >= x - 0.04) k = i; }); return k % 2 ? 'black' : 'cream'; }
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
  if (bg === 'cream') return { base: PK.coal, mag: PK.mag, cyan: '#00A89A', fire: PK.coal, hl: true, serif: PK.mag, shadow: null };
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
  const one = !P.serif && P.words.length === 1, size = P.serif ? 96 : one ? (/MARCADOR|APRENDER|ESTUDIAR|FUNCIONA|RECUERDES|SÍGUEME/.test(b.text) ? 160 : 190) : 118;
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
  const L = layoutSub(b), bg = bgOf(set, t), C = subColors(bg);
  const sh = shotAt(t).i, prefs = set === 'leer' || set === 'final' ? ['top', 'bottom'] : FLAT[set] ? (idx % 2 ? ['bottom', 'top'] : ['top', 'bottom']) : sh % 2 ? ['bottom', 'top', 'low', 'upper'] : ['top', 'bottom', 'upper', 'low'];
  const y = pickZone(L, prefs, [...HEADS, ...RESERVED]);
  const pop = 1 + 0.42 * (1 - easeOut(prog(t, b.t0, b.t0 + 0.1))), a = prog(t, b.t0, b.t0 + 0.035), rot = (idx % 2 ? -1 : 1) * 0.012;
  const x0 = SAFE.left + 20, cx = x0 + L.w / 2, cy = y + L.h / 2, sj = 5 * (1 - prog(t, b.t0, b.t0 + 0.16));
  ctx.save(); ctx.translate(cx + jit(fr, 20, sj), cy + jit(fr, 21, sj)); ctx.rotate(rot); ctx.scale(pop, pop); ctx.translate(-cx, -cy); ctx.globalAlpha = a;
  ctx.font = L.P.serif ? `italic 700 ${L.size}px ${SERIF}` : `900 ${L.size}px ${SANS}`; ctx.letterSpacing = L.P.serif ? '0px' : '-2px'; ctx.textBaseline = 'alphabetic';
  L.lines.forEach((line, i) => {
    let x = x0; const by = y + L.lh * (i + 0.8);
    ctx.save(); ctx.translate(x0, by); ctx.scale(L.sc, L.sc); ctx.translate(-x0, -by);
    for (const o of line) {
      const c = L.P.serif && C.serif ? C.serif : C.hl && o.c === 'fire' ? PK.coal : C[o.c] || C.base;
      if (C.hl && o.c === 'fire') { ctx.save(); ctx.fillStyle = PK.fire; ctx.fillRect(x - 10, by - L.size * 0.78, o.wd + 20, L.size * 0.9); ctx.restore(); }
      if (C.shadow) { ctx.fillStyle = C.shadow; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 24; ctx.fillText(o.w, x + 7, by + 7); ctx.shadowBlur = 0; }
      ctx.fillStyle = c; ctx.fillText(o.w, x, by); x += o.wd + L.sp;
    }
    ctx.restore();
  });
  ctx.restore();
  return [SAFE.left, y - 20, W - SAFE.right, y + L.h + 20];
}
// ------------------------------------------------------------------ el cierre: LIBRO ABIERTO / CELULAR AFUERA · ¡YA!
function finalTitle(t, fr) {
  const t0 = SUBS[SUBS.length - 1].t1; if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 330); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 150px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s = Math.min(1, 830 / ctx.measureText('LIBRO ABIERTO').width); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillText('LIBRO ABIERTO', 8, 8); ctx.fillStyle = PK.cream; ctx.fillText('LIBRO ABIERTO', 0, 0);
  ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 500); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.mag; ctx.fillRect(-415, -72, 830, 144);
  ctx.font = `900 110px ${SANS}`; ctx.letterSpacing = '-1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 790 / ctx.measureText('CELULAR AFUERA · ¡YA!').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.fire; ctx.fillText('CELULAR AFUERA · ¡YA!', 0, 6);
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { desk: '#e8f2ff', slam: '#fffff0', aest: '#fff0fa', door: '#fff4e8', timer: '#f0fffc' };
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
    if (J) { headRect(J); bodyRect(J); }
    const hl = [];
    if (J) { const ch = S(J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2])); const g = kin(t); hl.push([ch[0], ch[1], 160 + 220 * g, '255,120,0', 0.05 + 0.3 * g]); }
    if (set === 'desk' && PHONE3D.visible) { const p = S(PHONE3D.position); if (p[2] < 1) hl.push([p[0], p[1], 260, '64,200,255', 0.45]); }
    if (set === 'slam' && t >= SLAM()) { const p = S(V3(DESK_X0 + 0.36, DESK_TOP + 0.05, 0.16)); if (p[2] < 1) hl.push([p[0], p[1], 520, '249,255,0', 0.9 * pulse(t, SLAM(), 0.4)]); }
    if (set === 'aest') { const p = S(RING.position); if (p[2] < 1 && t < EV.exam) hl.push([p[0], p[1], 300, '0,229,209', 0.4]); if (t >= EV.exam) { const q = S(V3(DESK_X0 + 0.6, DESK_TOP, 0.05)); hl.push([q[0], q[1], 600, '236,29,22', 0.7 * pulse(t, EV.exam, 0.5)]); } }
    if (set === 'timer') { const p = S(TIMER3D.position); if (p[2] < 1) hl.push([p[0], p[1], 220, '236,29,22', 0.25]); }
    for (const h of hl) halo(...h);
    if (PH2D) { const p = S(PH2D.p), q = S(PH2D.p.clone().add(V3(0, 0.16, 0))), hh = Math.max(40, Math.abs(p[1] - q[1])); if (p[2] < 1) { halo(p[0], p[1], hh * 2.4, '0,229,209', 0.5); ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(PH2D.rot); ctx.fillStyle = PK.coal; ctx.strokeStyle = PK.cream; ctx.lineWidth = hh * 0.06; rrect(ctx, -hh * 0.27, -hh * 0.5, hh * 0.54, hh, hh * 0.08); ctx.fill(); ctx.stroke(); const gr = ctx.createLinearGradient(0, -hh * 0.45, 0, hh * 0.45); gr.addColorStop(0, '#00E5D1'); gr.addColorStop(1, '#0a3a6a'); ctx.fillStyle = gr; rrect(ctx, -hh * 0.22, -hh * 0.44, hh * 0.44, hh * 0.86, hh * 0.05); ctx.fill(); ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.arc(hh * 0.2, -hh * 0.46, hh * 0.09, 0, 7); ctx.fill(); ctx.restore(); } }
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set] || '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    vignette(0.55);
    grain(0.35);
  }
  // destellos: flash crema de 3 cuadros con la primera llamarada; flash lima en la onda expansiva
  for (const [tt, c] of [[SLAM(), '249,255,0'], [EV.exam, '245,240,232'], [T.BRAIN, '0,229,209'], [SHUT(), '245,240,232']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return null; };
  const bdg = (txt, rot, cr, t0, sc = 1) => { const y = bY(60); if (y) RESERVED.push(badge(txt, 540, y, rot, cr, t0, t, fr, sc)); };
  if (set === 'desk' && t >= EV.nada1 - 0.05) bdg('[ 3 HORAS = 0 ]', -0.03, true, EV.nada1 - 0.05);
  if (set === 'aest' && t >= EV.carajo - 0.05 && t < EV.exam - 0.5) bdg('[ 3 HORAS SENTADO ]', 0.025, false, EV.carajo - 0.05, 0.9);
  if (set === 'aest' && t >= EV.exam) bdg('[ EXAMEN ]', -0.04, true, EV.exam);
  if (set === 'timer' && t >= EV.minutos - 0.05) bdg('[ 25:00 · SIN CELULAR ]', -0.02, false, EV.minutos - 0.05, 0.85);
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
