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

// ------------------------------------------------------------------ paleta T5 punk (E07: carbón, rojo sangre, crema, naranja brasa, azul acero, oro kintsugi)
// claves de color del póster: mag = rojo sangre, fire = naranja brasa, cyan = azul acero; gold = oro
const PK = { coal: '#09090C', mag: '#E51C23', fire: '#FF6B00', cyan: '#2B6CFF', violet: '#FFC300', cream: '#F5F0E8', gold: '#FFC300', yellow: '#FFC300' };
const HX = SX, HZ = 0, GZ = -1.2;                       // carril del héroe / carril del corredor gris
const CROWN_X = -12, STAD_X = 40, BLOCK_X = 70, BLOCK_Z = -4.2, BLOCK_H = 2.0;
// ------------------------------------------------------------------ 3d. el estadio nocturno vacío: pista de tartán, gradas azules, torres de focos, vallas publicitarias
const TRACK_G = new THREE.Group(); scene.add(TRACK_G);
const CROWN_P = [], FLOODS = [], LETTERS = [], ADS = [];
let CROWN_LABEL = null, SPOT_RED = null, SPOT_AMB = null, BLOCK = null;
const tartanTex = (() => { const [c, g] = canvas(512, 512), r = mulberry32(5); g.fillStyle = '#7a2a1e'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,10,6' : '160,70,50'},${r() * 0.25})`; g.fillRect(r() * 512, r() * 512, 2, 2); } return cvTex(c, [60, 2]); })();
const seatTex = (() => { const [c, g] = canvas(256, 256), r = mulberry32(9); g.fillStyle = '#0e1428'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 16) { g.fillStyle = r() < 0.08 ? '#c8c8d0' : '#1f3a8a'; g.fillRect(x + 2, y + 8, 12, 18); } return cvTex(c, [40, 3]); })();
{
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(160, 40), stdM('#12301e', { roughness: 1 })); grass.rotation.x = -Math.PI / 2; grass.position.set(30, -0.005, -12); TRACK_G.add(grass);
  const near = new THREE.Mesh(new THREE.PlaneGeometry(160, 10), stdM('#1a1c22', { roughness: 0.9 })); near.rotation.x = -Math.PI / 2; near.position.set(30, -0.004, 6); TRACK_G.add(near);
  const track = new THREE.Mesh(new THREE.PlaneGeometry(160, 3.6), stdM('#ffffff', { map: tartanTex, roughness: 0.8 })); track.rotation.x = -Math.PI / 2; track.position.set(30, 0.0, -0.6); TRACK_G.add(track);
  const lineM = new THREE.MeshBasicMaterial({ color: col('#e8e4dc'), toneMapped: false });
  for (const z of [1.2, 0.6, -0.6, -1.8, -2.4]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(160, 0.05), lineM); l.rotation.x = -Math.PI / 2; l.position.set(30, 0.003, z); TRACK_G.add(l); }
  // marcas de salida y números de carril
  for (const [z, n] of [[0, '4'], [-1.2, '5']]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), basic(col('#ffffff'), { map: labelTex([{ t: n, size: 200, y: 128, c: '#e8e4dc' }], 256, 256), transparent: true })); m.rotation.x = -Math.PI / 2; m.position.set(-1, 0.004, z); TRACK_G.add(m); }
  // vallas publicitarias
  const ads = [['1,000 HORAS', '#E51C23', '#F5F0E8'], ['SIN EXCUSAS', '#09090C', '#FF6B00'], ['DÍA 1', '#FF6B00', '#09090C'], ['ENTRENA', '#2B6CFF', '#F5F0E8']];
  for (let k = 0; k < 22; k++) { const [t, bg, fg] = ads[k % 4]; const m = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.8), stdM('#ffffff', { map: labelTex([{ t, size: 120, y: 105, c: fg }], 768, 160, { bg }), roughness: 0.8, metalness: 0 })); m.position.set(-20 + k * 4, 0.42, -3.2); TRACK_G.add(m); ADS.push(m); box(TRACK_G, stdM('#111'), -21.9 + k * 4, -18.1 + k * 4, 0, 0.02, -3.25, -3.15); }
  // gradas escalonadas con asientos azules vacíos
  for (let s = 0; s < 9; s++) box(TRACK_G, stdM('#ffffff', { map: seatTex, roughness: 0.8 }), -30, 100, 0.8 + s * 0.6, 1.4 + s * 0.6, -6 - s * 0.8, -5.2 - s * 0.8);
  box(TRACK_G, stdM('#0a0d18'), -30, 100, 0, 0.8, -6, -3.6);
  box(TRACK_G, stdM('#0a0d18'), -30, 100, 6.2, 9.5, -14, -12.6);
  // torres de focos
  for (const x of [-18, 8, 34, 60, 86]) {
    rod(TRACK_G, stdM('#2a2e38', { metalness: 0.7, roughness: 0.4 }), V3(x, 0, -13), V3(x, 16, -13), 0.25, 8);
    box(TRACK_G, stdM('#1a1c22'), x - 1.6, x + 1.6, 15.6, 17.4, -13.3, -12.9);
    const g = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) g.push(glowSprite(TRACK_G, x - 1.2 + i * 0.8, 16.0 + j * 0.8, -12.7, 1.6, '#f0f4ff', 0.9));
    FLOODS.push({ x, g });
  }
  // marcador del estadio
  const sb = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.4), basic(col('#ffffff'), { map: ledTex([['LOCAL 0', 512, 110, 120], ['VISITA 0', 512, 270, 120]], 1024, 384, '255,107,0') })); sb.position.set(22, 11.5, -13.9); TRACK_G.add(sb);
  // la corona de «talento»: aro y cinco puntas, cada pieza vuela por separado al romperse
  const gold = stdM('#FFC300', { metalness: 0.9, roughness: 0.25, emissive: col('#8a5a00'), emissiveIntensity: 0.6 });
  const crown = new THREE.Group(); crown.position.set(CROWN_X + 0.95, 1.05, HZ); TRACK_G.add(crown);
  for (let k = 0; k < 5; k++) {
    const seg = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 12, Math.PI * 2 / 5), gold); seg.rotation.set(Math.PI / 2, 0, k * Math.PI * 2 / 5); crown.add(seg); CROWN_P.push({ m: seg, v: V3(1.6 + 0.6 * Math.cos(k), 2.2 + 0.5 * k % 2, 0.8 * Math.sin(k * 1.3)), s: 6 + k });
    const a = k * Math.PI * 2 / 5 + 0.6, sp = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 6), gold); sp.position.set(0.22 * Math.cos(a), 0.1, 0.22 * Math.sin(a)); crown.add(sp); CROWN_P.push({ m: sp, v: V3(1.2 + 0.8 * Math.sin(k), 2.8 + 0.3 * k, 1.0 * Math.cos(k * 2)), s: 9 - k });
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: col(k % 2 ? '#E51C23' : '#2B6CFF'), toneMapped: false })); gem.position.set(0.24 * Math.cos(a + 0.6), 0.0, 0.24 * Math.sin(a + 0.6)); crown.add(gem); CROWN_P.push({ m: gem, v: V3(2 + k * 0.3, 1.8, 0.6 - 0.3 * k), s: 4 });
  }
  CROWN_P.forEach((p) => { p.p0 = p.m.position.clone(); p.r0 = p.m.rotation.clone(); });
  CROWN_P.group = crown;
  CROWN_LABEL = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.24), basic(col('#ffffff'), { map: labelTex([{ t: '«TALENTO»', size: 70, y: 64, c: '#FFC300', wt: 700 }], 512, 128), transparent: true, depthWrite: false })); CROWN_LABEL.position.set(CROWN_X + 0.95, 1.5, HZ); TRACK_G.add(CROWN_LABEL);
  // el bloque de 1,000 horas (cierre) y las letras rotas de TALENTO tiradas a sus pies
  const blockTex = labelTex([{ t: '1,000', size: 210, y: 270, c: '#09090C' }, { t: 'HORAS', size: 150, y: 470, c: '#09090C' }], 768, 640, { bg: '#FFC300' });
  BLOCK = new THREE.Mesh(new THREE.BoxGeometry(3.0, BLOCK_H, 2.4), [stdM('#c89000'), stdM('#c89000'), stdM('#ffd860', { emissive: col('#ffb000'), emissiveIntensity: 0.4 }), stdM('#c89000'), stdM('#ffffff', { map: blockTex, emissive: col('#ffb000'), emissiveIntensity: 0.35 }), stdM('#c89000')]);
  BLOCK.position.set(BLOCK_X, BLOCK_H / 2, BLOCK_Z); TRACK_G.add(BLOCK);
  'TALENTO'.split('').forEach((ch, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.1), [stdM('#6a6a72'), stdM('#6a6a72'), stdM('#6a6a72'), stdM('#6a6a72'), stdM('#ffffff', { map: labelTex([{ t: ch, size: 200, y: 150, c: '#F5F0E8' }], 256, 320, { bg: '#5a5a62' }) }), stdM('#6a6a72')]);
    const r = mulberry32(i * 11 + 3); m.position.set(BLOCK_X - 2.6 + i * 0.8 + (r() - 0.5) * 0.3, 0.06 + r() * 0.08, BLOCK_Z + 1.9 + (r() - 0.5) * 0.6); m.rotation.set(-Math.PI / 2 + (r() - 0.5) * 0.9, (r() - 0.5) * 1.2, (r() - 0.5) * 0.8); TRACK_G.add(m); LETTERS.push(m); });
}
const SPOT_CONE = (c, o) => new THREE.Mesh(new THREE.ConeGeometry(1.4, 7, 32, 1, true), new THREE.MeshBasicMaterial({ color: col(c), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
SPOT_RED = SPOT_CONE('#ff3020', 0.12); SPOT_RED.position.set(CROWN_X + 0.4, 3.5, HZ); SPOT_RED.renderOrder = 4; TRACK_G.add(SPOT_RED);
SPOT_AMB = SPOT_CONE('#ffb040', 0.12); SPOT_AMB.position.set(STAD_X, 3.5, HZ); SPOT_AMB.renderOrder = 4; TRACK_G.add(SPOT_AMB);
const keyRed = new THREE.SpotLight(col('#ff4030'), 0, 12, 0.45, 0.5, 1.2); keyRed.position.set(CROWN_X + 0.4, 7, 0.5); keyRed.target.position.set(CROWN_X + 0.4, 0, 0); TRACK_G.add(keyRed, keyRed.target);
const keyAmb = new THREE.SpotLight(col('#ffb050'), 0, 12, 0.45, 0.5, 1.2); keyAmb.position.set(STAD_X, 7, 0.5); keyAmb.target.position.set(STAD_X, 0, 0); TRACK_G.add(keyAmb, keyAmb.target);
const floodL = new THREE.DirectionalLight(col('#dfe8ff'), 0); floodL.position.set(20, 16, -10); scene.add(floodL);
const blockL = plight(TRACK_G, '#ffb000', 0, 9, BLOCK_X, BLOCK_H + 1.5, BLOCK_Z + 2.5);
const crownL = plight(TRACK_G, '#ffc300', 0, 3, CROWN_X + 0.95, 1.2, 0.5);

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

const T = { END: 68.6, BABY: 5.0, NADIE: 10.45, TRACK: 12.3, GYM: 16.62, STAD: 19.85, TAG: 22.06, EYES: 25.42, RACE: 27.3, CRUSH: 35.0, SPEED: 37.5, GRAPH: 41.45, SIL: 48.0, TRAIN: 48.74, GRID: 52.5, VS: 57.9, FINAL: 62.4 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['crown', 0], ['baby', 'BABY'], ['nadie', 'NADIE'], ['track', 'TRACK'], ['gym', 'GYM'], ['stad', 'STAD'], ['tag', 'TAG'], ['eyes', 'EYES'], ['race', 'RACE'], ['crush', 'CRUSH'], ['speed', 'SPEED'], ['graph', 'GRAPH'], ['sil', 'SIL'], ['train', 'TRAIN'], ['grid', 'GRID'], ['vs', 'VS'], ['final', 'FINAL']];
function setAt(t) { let s = 'crown'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { baby: 1, nadie: 1, gym: 1, tag: 1, eyes: 1, crush: 1, speed: 1, graph: 1, sil: 1, train: 1, grid: 1, vs: 1 };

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
  // E07
  handsKnees: { lean: 52, head: -10, ua_l: 40, fa_l: 10, ua_r: 46, fa_r: 8, th_l: -6, sh_l: -20, th_r: 14, sh_r: -26 },
  runB: { lean: 16, head: -6, ua_l: 0, fa_l: 90, ua_r: 0, fa_r: 90, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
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
// ------------------------------------------------------------------ coreografía del héroe (E07): la patada a la corona, la pista, el estadio vacío, la carrera y la cima de las 1,000 horas
const KICK = () => EV.kick;
const RUN_T = { plan: null }, RACE_H = { plan: null }, RACE_G = { plan: null };
function buildPlans() {
  RUN_T.plan = walkPlan([T.TRACK + 0.05, 0.2, 24], 0, 0.72, () => 0, false);
  RACE_H.plan = walkPlan([T.RACE + 0.05, 0.18, 44], 0, 0.8, () => 0, false);
  RACE_G.plan = walkPlan([T.RACE + 0.02, 0.22, 36], 6, 0.65, () => 0, false);
}
const kin = (t) => clamp(t >= T.RACE ? 0.5 + 0.5 * smooth(prog(t, EV.doble - 0.5, EV.doble + 0.5)) : t >= T.TRACK ? 0.25 : 0);
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0 });
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'crown') {
    // de perfil frente a la corona flotante: carga la pierna y la revienta de una patada lateral
    x = CROWN_X; const c0 = smooth(prog(t, KICK() - 0.38, KICK() - 0.1)), k0 = smooth(prog(t, KICK() - 0.1, KICK())), k1 = smooth(prog(t, KICK() + 0.25, KICK() + 0.6));
    p = breathe(PS.fists, t, 0.6); p = mix(p, PS.chamber, c0 * (1 - k0)); p = mix(p, PS.kick, k0 * (1 - k1)); p = mix(p, breathe(PS.power, t, 0.6), k1);
    y = supportDepth(PS.stand) + 0.02;
    if (c0 > 0.05 && k1 < 0.95) r.legW.push({ side: 'l', amt: 1, w: V3(x - 0.14, 0, z) }); else plant(x, 0, z, -0.16, 0.16);
    r.mood = k0 > 0.3 && k1 < 0.7 ? 'shout' : t > KICK() ? 'fierce' : 'smug';
  } else if (set === 'track') {
    // mil horas aburridas: corre de perfil, vuelta tras vuelta
    const o = walkActor(r, RUN_T.plan, t, PS.runB); x = o.x; y = o.y - 0.03; p = o.p; p.lean = 16; r.mood = 'focus';
  } else if (set === 'stad') {
    // el estadio vacío: manos en las rodillas, jadeando bajo el único foco
    x = STAD_X; p = breathe(PS.handsKnees, t, 1.6); p.lean += 3 * Math.sin(t * 5); y = supportDepth(p) + 0.02; plant(x, 0, z, -0.22, 0.2); r.mood = 'pant';
  } else if (set === 'race') {
    // la carrera: el corredor con corona se frena, él lo rebasa con estela de fuego
    const o = walkActor(r, RACE_H.plan, t, PS.runB); x = o.x; y = o.y - 0.04; p = o.p; p.lean = 20; r.mood = 'fierce'; r.fire = smooth(prog(t, EV.doble - 0.4, EV.doble + 0.3));
  } else if (set === 'final') {
    // en la cima del bloque de 1,000 horas, puños arriba; las letras de TALENTO, rotas, a sus pies
    x = BLOCK_X - 0.2; z = BLOCK_Z + 0.3; const up = smooth(prog(t, EV.superarlos - 0.2, EV.superarlos + 0.1));
    p = mix(breathe(PS.fists, t, 0.7), breathe(PS.victory, t, 0.7), up); y = BLOCK_H + supportDepth(p) + 0.02; plant(x, BLOCK_H, z, -0.18, 0.18); r.mood = up > 0.5 ? 'shout' : 'fierce';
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

// ------------------------------------------------------------------ el mundo: la corona que revienta, focos del estadio, el bloque de 1,000 horas
const pp = (a, b, u) => a.clone().lerp(b, u);
function updateWorld(t, set) {
  TRACK_G.visible = true;
  // la corona: flota y gira; con la patada, cada pieza sale en parábola con gravedad
  const dk = t - KICK(), cg = CROWN_P.group;
  cg.visible = set === 'crown'; CROWN_LABEL.visible = set === 'crown' && dk < 0.05;
  if (cg.visible) {
    cg.position.y = 1.05 + 0.05 * Math.sin(t * 2.2); cg.rotation.y = t * 0.8; cg.rotation.z = 0.15 * Math.sin(t * 1.3);
    if (dk > 0) cg.rotation.set(0, 0, 0);
    for (const p of CROWN_P) {
      if (dk <= 0) { p.m.position.copy(p.p0); p.m.rotation.copy(p.r0); continue; }
      const u = Math.min(dk, 1.8), yy = p.p0.y + p.v.y * u - 4.9 * u * u;
      p.m.position.set(p.p0.x + p.v.x * u, Math.max(-1.0, yy), p.p0.z + p.v.z * u); p.m.rotation.set(p.r0.x + p.s * u, p.r0.y + p.s * u * 0.7, p.r0.z + p.s * u * 0.4);
    }
    CROWN_LABEL.quaternion.copy(camera.quaternion);
  }
  // focos del estadio: apagados en la corona y en el estadio vacío (un solo foco); encendidos en la pista, la carrera y el cierre
  const on = set === 'track' || set === 'race' || set === 'final';
  for (const F of FLOODS) F.g.forEach((s, i) => { s.material.opacity = on ? 0.85 + 0.1 * Math.sin(t * 3 + i) : set === 'stad' && F.x === 34 && i === 0 ? 0.9 : 0.06; });
  SPOT_RED.visible = set === 'crown'; SPOT_AMB.visible = set === 'stad';
  BLOCK.visible = true; for (const m of ADS) m.visible = set !== 'crown';
  for (const L of LETTERS) L.visible = true;
}
function postActor(t, set, A, J) {}
// ------------------------------------------------------------------ el corredor gris con corona («talento»): confiado, se frena y queda atrás
const ST_TAL = { color: '#9a98a4', back: '#78768a', ink: '#14121c', glow: 'rgba(200,190,210,0.2)', rim: coldRim(0.5) };
function crown2D(J, a = 1) {
  const x = J.head[0], y = J.head[1] - J.hr * 0.95, w = J.hr * 1.1;
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = '#c8a040'; ctx.strokeStyle = '#14121c'; ctx.lineWidth = J.hr * 0.08;
  ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, y - w * 0.55); ctx.lineTo(x - w / 4, y - w * 0.25); ctx.lineTo(x, y - w * 0.6); ctx.lineTo(x + w / 4, y - w * 0.25); ctx.lineTo(x + w / 2, y - w * 0.55); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
let RUNNER_J = null;
function drawMockers(t, fr, set) {
  PL[3].m.visible = false; PLW.m.visible = false; PL[1].m.visible = false; RUNNER_J = null;
  if (set !== 'race') return [];
  const rr = ACT0(), o = walkActor(rr, RACE_G.plan, t, { ...PS.runB, lean: 6, head: -16 }, GZ);
  const slow = smooth(prog(t, EV.doble - 0.6, EV.doble + 0.6)), p = mix(o.p, { ...o.p, lean: -4, head: -4 }, slow);
  const fig = { hip: V3(o.x, o.y - 0.03, GZ), pose: p, fs: 1, seed: 61, st: ST_TAL, alpha: 1, s: 1, ikW: [], legW: rr.legW, shadow: 0.5, post: (J, k, f) => { face({ ink: ST_TAL.ink, ...(slow > 0.5 ? MOOD.hurt : MOOD.smug) })(J, k, f); crown2D(J); } };
  const Js = drawGroup(PL[1], [fig], V3(o.x, 1.0, GZ), fr);
  RUNNER_J = Js[0] || null;
  return Js;
}
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; venas kintsugi naranja/oro cuando el hambre lo enciende
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#09090b' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'crown' ? rimC('rgba(255,64,48,0.95)', 1, 1.6) : set === 'stad' ? rimC('rgba(255,176,80,0.95)', 1, 1.6) : set === 'final' ? rimC('rgba(255,195,0,0.95)', 1, 1.6) : rimC('rgba(43,108,255,0.9)', 1);
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,107,0,${0.3 + 0.5 * g})` : 'rgba(255,107,0,0.2)', rim, face: face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) }) };
}
// ------------------------------------------------------------------ cielo: noche de estadio, azul acero con estrellas
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const dark = set === 'crown' || set === 'stad';
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  for (const [o, c] of dark ? [[0, '#020206'], [0.5, '#06070e'], [1, '#020206']] : [[0, '#03050c'], [0.45, '#0c1a3a'], [0.5, '#1a2a5a'], [1, '#03050c']]) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; MOUNT.forEach((m) => { m.visible = false; }); CLOUDS.forEach((m) => { m.visible = false; });
  starPts.visible = !dark; RAINL.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; perfil o 3/4 de frente, nunca desde atrás)
const SHOTS = [
  [0, 'cWide'], [2.6, 'cLow'], [T.BABY, 'flat'], [T.TRACK, 'tTrack'], [T.GYM, 'flat'], [T.STAD, 'stad'], [T.TAG, 'flat'],
  [T.RACE, 'rTrack'], [31.2, 'rClose'], [33.3, 'rWide'], [T.CRUSH, 'flat'], [T.FINAL, 'fLow'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
const runnerX = (t) => hipOf(RACE_G.plan, t).x;
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b);
  switch (sh.key) {
    case 'cWide': { const e = easeOut(u(0, 2.6)); return { tx: CROWN_X + 0.45, ty: 1.15, tz: 0, d: lerp(4.6, 4.0, e), yaw: 0.22, el: 0.06 }; }
    case 'cLow': { const e = u(2.6, T.BABY); return { tx: CROWN_X + 0.3, ty: 1.3, tz: 0, d: lerp(3.4, 3.1, e), yaw: 0.4, el: -0.1 }; }
    case 'tTrack': { const e = u(T.TRACK, T.GYM); return { tx: A.hip.x + 0.6, ty: 1.55, tz: -0.4, d: lerp(7.0, 6.4, e), yaw: 0.16, el: 0.05 }; }
    case 'stad': { const e = easeInOut(u(T.STAD, T.TAG)); return { tx: STAD_X + 0.6, ty: lerp(3.2, 1.8, e), tz: -2, d: lerp(12, 6.5, e), yaw: 0.14, el: lerp(0.16, 0.08, e) }; }
    case 'rTrack': { const mx = clamp((A.hip.x + runnerX(t)) / 2, A.hip.x + 0.3, A.hip.x + 0.7); return { tx: mx, ty: 1.2, tz: -0.6, d: 7.0, yaw: 0.18, el: 0.08 }; }
    case 'rClose': { return { tx: A.hip.x + 0.2, ty: 1.15, tz: -0.4, d: 4.0, yaw: 0.32, el: 0.04 }; }
    case 'rWide': { const e = u(33.3, T.CRUSH); return { tx: A.hip.x - 0.3, ty: 1.4, tz: -0.6, d: lerp(6.5, 7.5, e), yaw: 0.12, el: 0.1 }; }
    case 'fLow': { const e = easeOut(u(T.FINAL, T.END)); return { tx: BLOCK_X - 0.1, ty: lerp(2.4, 2.9, e), tz: BLOCK_Z + 0.6, d: lerp(11.5, 10.0, e), yaw: 0.22, el: -0.06 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) { return 0.05 * pulseOn(t, KICK(), 0.35) + 0.03 * pulseOn(t, EV.doble, 0.3) + 0.05 * pulseOn(t, EV.superarlos, 0.35) + 0.04 * pulseOn(t, EV.final, 0.3); }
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
  moonL.intensity = 0.25; moonL.color.set('#6a8ad8');
  hemi.color.set('#3a5aa0'); hemi.groundColor.set('#060608'); hemi.intensity = 0.45;
  keyL.intensity = 0.4; keyL.color.set('#d0e0ff'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set('#ff8a30'); heroL.intensity = 0.6 + 2.0 * g;
  keyRed.intensity = 0; keyAmb.intensity = 0; floodL.intensity = 0; blockL.intensity = 0; crownL.intensity = 0;
  if (set === 'crown') { keyRed.intensity = 60; crownL.intensity = t < KICK() ? 4 : 4 * pulse(t, KICK(), 0.5); hemi.intensity = 0.12; F('#050204', 0.05); }
  else if (set === 'stad') { keyAmb.intensity = 70; hemi.intensity = 0.2; F('#06070c', 0.025); }
  else if (set === 'final') { floodL.intensity = 1.6; blockL.intensity = 30 + 40 * pulseOn(t, EV.superarlos, 0.5); hemi.color.set('#8a6a40'); F('#0a0806', 0.012); }
  else { floodL.intensity = 1.8; F('#060a18', 0.012); }
  renderer.toneMappingExposure = 1.3;
}
// ------------------------------------------------------------------ partículas: chispas de la corona, sudor, estela de fuego en la carrera, polvo dorado del cierre
function particles(t, set, A, J) {
  for (let i = 0; i < MIST_N; i++) mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'race' && A.fire > 0.05) { const ph = (t * (1.4 + 1.2 * s.e) + s.a) % 1; o = [A.hip.x - 0.2 - ph * 2.4, 0.5 + s.b * 0.9 + 0.3 * ph, HZ - 0.1 + s.c * 0.2, i % 3 ? [1, 0.42, 0] : [1, 0.76, 0], A.fire * 0.8 * (1 - ph), 0.012 + 0.016 * s.d]; }
    else if (set === 'stad') { const ph = (t * (0.03 + 0.04 * s.e) + s.a) % 1; o = [STAD_X - 1.4 + s.b * 2.8, 0.2 + ph * 6, -0.8 + s.c * 1.6, [1, 0.75, 0.45], 0.4 * Math.sin(Math.PI * ph), 0.006 + 0.008 * s.e]; }
    else if (set === 'final') { const ph = (t * (0.05 + 0.08 * s.e) + s.a) % 1; o = [BLOCK_X - 5 + s.b * 10, ph * 7, BLOCK_Z - 2 + s.c * 5, i % 2 ? [1, 0.76, 0] : [1, 0.42, 0], 0.6 * Math.sin(Math.PI * ph), 0.01 + 0.012 * s.e]; }
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const bursts = [];
  if (set === 'crown' && t >= KICK()) bursts.push([KICK(), V3(CROWN_X + 0.95, 1.05, 0), 2.0, [0.9, 0.11, 0.14], [1, 0.42, 0]]);
  if (set === 'final' && t >= EV.superarlos) bursts.push([EV.superarlos, V3(BLOCK_X, BLOCK_H + 0.2, BLOCK_Z + 0.3), 2.4, [1, 0.76, 0], [1, 0.42, 0]]);
  if (set === 'stad') for (let k = 0; k < 6; k++) bursts.push([T.STAD + k * 0.4, chest.clone().add(V3(0.1, 0.35, 0)), 0.3, [0.7, 0.85, 1], [0.9, 0.95, 1]]);
  const g = kin(t);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 260 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.1 + s.c * 1.4;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && y > 0.01 && dt < 0.4 + 0.8 * s.d) o = [x, y, zz, i % 2 ? b[3] : b[4], 1.2 * (1 - dt / (0.4 + 0.8 * s.d)), 0.008 + 0.014 * s.e];
    } else if (i >= 260 && i < 380 && g > 0.02 && A.alpha > 0 && !FLAT[set]) {
      const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
      o = [chest.x + Math.cos(a2) * (0.1 + 0.4 * ph), chest.y - 0.3 + s.c * 0.7 + ph * 0.6, chest.z + 0.1 + Math.sin(a2) * 0.15, [1, 0.5, 0.05], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
    }
    if (!o) goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else goldPts.set(i, ...o);
  }
  goldPts.done();
  for (let i = 0; i < STAR_N; i++) { const s = STS[i]; starPts.set(i, A.hip.x - 120 + s.a * 240, 30 + s.b * 60, -120 - s.c * 40, [0.8, 0.85, 1], 0.4 + 0.4 * s.d, 0.4 + 0.6 * s.e); }
  starPts.done();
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
// ------------------------------------------------------------------ los pósters a pantalla completa (E07)
const ST_INK = { color: PK.cream, back: '#d8cfc4', ink: PK.coal, seed: 9 };
const CARD = [130, 500, 950, 1330];                                     // zona de tarjetas centrales (los subtítulos van arriba o abajo)
const fullBg = (c) => { ctx.fillStyle = c; ctx.fillRect(-40, -40, W + 80, H + 80); };
function flames(cx, cy, w, h, t, fr, a = 1) {
  ctx.save(); ctx.globalAlpha = a;
  for (let k = 0; k < 16; k++) { const r = mulberry32(k * 13), x = cx + (r() - 0.5) * w, hh = h * (0.5 + 0.6 * r()), ph = t * (6 + 4 * r()) + k;
    ctx.fillStyle = [PK.gold, PK.fire, PK.mag][k % 3]; ctx.beginPath(); ctx.moveTo(x - w * 0.06, cy); ctx.quadraticCurveTo(x - w * 0.04 + w * 0.04 * Math.sin(ph), cy - hh * 0.6, x + w * 0.02 * Math.sin(ph * 1.3), cy - hh * (1 + 0.15 * Math.sin(ph))); ctx.quadraticCurveTo(x + w * 0.05, cy - hh * 0.5, x + w * 0.06, cy); ctx.fill(); }
  ctx.restore();
}
const fig = (hip, k, pose, o = {}) => drawStick(hip, k, pose, { seed: 9 + (o.fr || 0) * 7, facing: o.f || 1, anchorHip: true, color: o.color || PK.cream, back: o.back || '#d8cfc4', ink: o.ink || PK.coal, glow: o.glow || 'none', cracks: o.cracks || 0, rim: o.rim, ik: o.ik, post: o.post || face({ ink: o.ink || PK.coal, ...(MOOD[o.mood] || {}) }) });
function crownShape(x, y, w, c = PK.gold, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = c; ctx.strokeStyle = PK.coal; ctx.lineWidth = w * 0.06;
  ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2, -w * 0.55); ctx.lineTo(-w / 4, -w * 0.22); ctx.lineTo(0, -w * 0.62); ctx.lineTo(w / 4, -w * 0.22); ctx.lineTo(w / 2, -w * 0.55); ctx.lineTo(w / 2, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
function poster(t, set, fr) {
  ctx.save();
  const pk = (t0, tau = 0.25) => (t >= t0 ? pulse(t, t0, tau) : 0);
  const shk = set === 'nadie' ? 24 * pk(T.NADIE, 0.35) + 4 : set === 'crush' ? 26 * pk(EV.aplasta, 0.3) + 6 : set === 'tag' ? 10 * pk(EV.comprar, 0.3) : set === 'eyes' ? 12 * pk(EV.hambre, 0.3) + 2 : set === 'train' ? 18 * pk(T.TRAIN, 0.4) + 8 * pk(EV.entrenamiento, 0.25) : set === 'vs' ? 24 * pk(EV.horas2, 0.3) : set === 'speed' ? 3 + 4 * clamp(prog(t, T.SPEED, EV.tercer)) : 2;
  ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  const floor = (y, c = 'rgba(245,240,232,0.6)') => { ctx.fillStyle = c; ctx.fillRect(110, y, 860, 5); };
  if (set === 'baby') {
    // nacieron llorando, sin saber caminar: el bebé stickman con coronita torcida que se cae de cara
    fullBg(PK.coal); halo(540, 980, 600, '229,28,35', 0.18);
    const fall = smooth(prog(t, EV.caminar + 0.1, EV.caminar + 0.55)), stand = smooth(prog(t, EV.caminar - 0.6, EV.caminar));
    const cx = 540, by = 1240; floor(by + 6);
    ctx.save(); ctx.translate(cx + 240 * fall, by); ctx.scale(2, 2); ctx.rotate(1.45 * fall); ctx.translate(0, -60 * stand * (1 - fall));
    const wob = stand * (1 - fall) * 0.12 * Math.sin(t * 14); ctx.rotate(wob);
    ctx.strokeStyle = PK.cream; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -120); ctx.lineTo(0, -40); ctx.moveTo(0, -40); ctx.lineTo(-40, 0); ctx.moveTo(0, -40); ctx.lineTo(40, 0); ctx.moveTo(0, -100); ctx.lineTo(-70, -60 - 30 * stand); ctx.moveTo(0, -100); ctx.lineTo(70, -60 - 30 * stand); ctx.stroke();
    ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(0, -220, 100, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PK.cream; for (const ex of [-34, 34]) { ctx.beginPath(); ctx.arc(ex, -230, 11, 0, 7); ctx.fill(); }
    const cry = t >= EV.llorando - 0.1 && t < EV.caminar; ctx.lineWidth = 8;
    if (cry) { ctx.beginPath(); ctx.ellipse(0, -175, 24, 18 + 6 * Math.sin(t * 20), 0, 0, 7); ctx.stroke(); for (const s of [-1, 1]) { const ph = (t * 1.8 + (s > 0 ? 0.5 : 0)) % 1; ctx.fillStyle = PK.cyan; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.ellipse(s * 50, -205 + 140 * ph, 9, 14, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; } }
    else { ctx.beginPath(); ctx.arc(0, -190, 26, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke(); }
    crownShape(28, -312, 110, PK.mag, 0.35 + 0.8 * fall);
    ctx.restore();
    RESERVED.push(CARD);
  } else if (set === 'nadie') {
    // ¡NADIE NACE BUENO!: papel tapiz rojo con la frase repetida e inclinada; él ruge en tinta negra
    fullBg(PK.mag);
    ctx.save(); ctx.translate(540, 960); ctx.rotate(-0.2); ctx.font = `900 120px ${SANS}`; ctx.letterSpacing = '-3px'; ctx.fillStyle = 'rgba(120,8,12,0.55)'; ctx.textAlign = 'left';
    for (let k = -9; k <= 9; k++) ctx.fillText('NADIE NACE BUENO · NADIE NACE BUENO', -1500 + ((k * 260 + t * 120) % 520), k * 128); ctx.restore();
    const p = breathe({ ...PS.shout, ua_l: -150, fa_l: -20, ua_r: 150, fa_r: 20 }, t, 0.8), k = 3.2, hip = [620, 1330 - supportDepth(p) / MPU * k];
    const J = fig(hip, k, p, { color: PK.coal, back: '#2a0a0c', ink: PK.coal, mood: 'shout', fr }); stickHead(J);
    RESERVED.push([200, 600, 950, 1340]);
  } else if (set === 'gym') {
    // LAS FIESTAS / LOS GIMNASIOS VACÍOS: franja roja con la fiesta, papel crema con la barra solitaria bajo la lámpara
    fullBg(PK.cream);
    const sw = easeInOut(prog(t, EV.gimnasios - 0.3, EV.gimnasios + 0.1)), split = lerp(1080, 230, sw);
    ctx.fillStyle = PK.mag; ctx.fillRect(-40, -40, split + 40, H + 80);
    // la fiesta (se pierde)
    ctx.save(); ctx.beginPath(); ctx.rect(-40, -40, split + 40, H + 80); ctx.clip();
    for (let k = 0; k < 7; k++) { const x = 120 + k * 140 - (1 - sw) * 0, bob = 12 * Math.sin(t * 9 + k * 1.3), p = { ...PS.victory, lean: 6 * Math.sin(t * 8 + k), ua_l: -130 + 30 * Math.sin(t * 9 + k), ua_r: 130 - 30 * Math.sin(t * 9 + k + 1) };
      fig([x, 1250 - supportDepth(p) / MPU * 1.4 - bob], 1.4, p, { color: '#ffb0a8', back: '#c86060', ink: '#5a0a0c', mood: 'excited', fr }); }
    for (let k = 0; k < 6; k++) { const x = 140 + k * 160, y = 700 + 40 * Math.sin(t * 2 + k); ctx.strokeStyle = 'rgba(245,240,232,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y + 60); ctx.lineTo(x + 10, y + 200); ctx.stroke(); ctx.fillStyle = ['#F5F0E8', '#FFC300', '#09090C'][k % 3]; ctx.beginPath(); ctx.ellipse(x, y, 44, 56, 0, 0, 7); ctx.fill(); }
    ctx.restore();
    if (sw > 0.05) {
      const cx = lerp(1400, 640, sw);
      ctx.fillStyle = 'rgba(9,9,12,0.12)'; ctx.beginPath(); ctx.moveTo(cx - 40, 640); ctx.lineTo(cx + 40, 640); ctx.lineTo(cx + 300, 1300); ctx.lineTo(cx - 300, 1300); ctx.fill();
      ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(cx, 500); ctx.lineTo(cx, 600); ctx.stroke(); ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.moveTo(cx - 60, 640); ctx.lineTo(cx + 60, 640); ctx.lineTo(cx + 30, 600); ctx.lineTo(cx - 30, 600); ctx.fill();
      const up = 0.5 + 0.5 * Math.sin(t * 3.4), p = { ...PS.lift, ua_l: lerp(100, 168, up), ua_r: lerp(100, 170, up), fa_l: lerp(70, 4, up), fa_r: lerp(70, 4, up) }, k = 2.2, hip = [cx, 1300 - supportDepth(p) / MPU * k];
      const J = fig(hip, k, p, { mood: 'pant', fr });
      const hy = Math.min(J.ha_l[1], J.ha_r[1]) - 6; ctx.strokeStyle = PK.coal; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(cx - 200, hy); ctx.lineTo(cx + 200, hy); ctx.stroke();
      for (const s of [-1, 1]) for (const d of [150, 180]) { ctx.fillStyle = PK.coal; ctx.fillRect(cx + s * d - 9, hy - 50, 18, 100); }
      ctx.fillStyle = PK.coal; ctx.fillRect(cx - 320, 1300, 640, 6); stickHead(J);
    }
    RESERVED.push(CARD);
  } else if (set === 'tag') {
    // lo que el talento jamás puede comprar: la etiqueta [$ ???] cuelga, se balancea y arde
    fullBg(PK.coal); halftone(W, H, 700, '255,107,0', 0.1);
    const burn = smooth(prog(t, EV.comprar, EV.comprar + 0.6)), ang = 0.12 * Math.sin(t * 2.2);
    ctx.save(); ctx.translate(540, 470); ctx.rotate(ang);
    ctx.strokeStyle = PK.cream; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 260); ctx.stroke();
    ctx.translate(0, 260); ctx.rotate(-0.15);
    if (burn > 0) { halo(0, 300, 600, '255,107,0', 0.6 * burn); flames(0, 640, 560, 600 * burn, t, fr, burn); }
    ctx.fillStyle = lerpC('#111114', '#2a1206', burn); ctx.strokeStyle = PK.cream; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(90, 0); ctx.lineTo(260, 170); ctx.lineTo(260, 620); ctx.lineTo(-260, 620); ctx.lineTo(-260, 170); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 70, 26, 0, 7); ctx.stroke();
    ctx.fillStyle = PK.cream; ctx.font = `900 180px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$???', 0, 380);
    ctx.restore();
    RESERVED.push(CARD);
  } else if (set === 'eyes') {
    // plano detalle: los ojos le arden en naranja y oro (¡TIENES HAMBRE!)
    fullBg('#060406'); const ig = smooth(prog(t, EV.hambre - 0.1, EV.hambre + 0.2));
    halo(540, 930, 800, '255,107,0', 0.2 + 0.4 * ig);
    const cx = 540, cy = 930, R = 380;
    ctx.fillStyle = PK.cream; ctx.strokeStyle = PK.coal; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.stroke();
    for (const ex of [cx - 150, cx + 150]) {
      const s = ex < cx ? -1 : 1;
      ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.ellipse(ex, cy - 30, 70, 50, 0, 0, 7); ctx.fill();
      if (ig > 0) { flames(ex, cy + 10, 160, 200 * ig, t * 1.5, fr, ig); halo(ex, cy - 30, 220, '255,195,0', 0.8 * ig); ctx.fillStyle = PK.gold; ctx.beginPath(); ctx.ellipse(ex, cy - 30, 40, 30, 0, 0, 7); ctx.fill(); ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(ex, cy - 30, 14, 0, 7); ctx.fill(); }
      ctx.strokeStyle = PK.coal; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex - s * 100, cy - 100 - 40 * ig); ctx.lineTo(ex + s * 90, cy - 150 + 30 * ig); ctx.stroke();
    }
    ctx.strokeStyle = PK.coal; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(cx - 110, cy + 200); ctx.lineTo(cx + 110, cy + 195 - 20 * ig); ctx.stroke();
    HEADS.push([cx - R - 20, cy - R - 20, cx + R + 20, cy + R + 20]);
  } else if (set === 'crush') {
    // ¡EL HAMBRE APLASTA AL TALENTO!: una bota naranja en llamas aplasta la corona gris
    fullBg(PK.coal); ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.moveTo(-40, 1380); ctx.lineTo(W + 40, 1160); ctx.lineTo(W + 40, H + 40); ctx.lineTo(-40, H + 40); ctx.fill();
    const u = easeIn(prog(t, EV.aplasta - 0.3, EV.aplasta)), sq = t >= EV.aplasta ? 1 : 0;
    const cy = 1180; floor(cy + 10, PK.cream);
    ctx.save(); ctx.translate(540, cy); ctx.scale(1 + 0.5 * sq, 1 - 0.75 * sq); crownShape(0, 0, 360, '#8a8890'); ctx.restore();
    if (sq) for (let k = 0; k < 10; k++) { const a = -Math.PI + k * Math.PI / 9, d = 200 + 300 * prog(t, EV.aplasta, EV.aplasta + 0.5); ctx.fillStyle = k % 2 ? '#8a8890' : PK.gold; ctx.fillRect(540 + Math.cos(a) * d - 12, cy - 60 + Math.sin(a) * d * 0.5 - 12, 24, 24); }
    const by = lerp(300, cy - 90 * (1 - 0.75 * sq) - 20, u);
    flames(540, by - 120, 420, 420, t, fr, 0.9);
    ctx.save(); ctx.translate(540, by); ctx.fillStyle = PK.fire; ctx.strokeStyle = PK.coal; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(-120, -380); ctx.lineTo(80, -380); ctx.lineTo(90, -120); ctx.lineTo(260, -60); ctx.quadraticCurveTo(300, -30, 290, 0); ctx.lineTo(-140, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PK.coal; ctx.fillRect(-140, -26, 430, 26); ctx.restore();
    RESERVED.push([130, 300, 950, 1340]);
  } else if (set === 'speed') {
    // el velocímetro se dispara al rojo... y cae en el tercer intento
    fullBg(PK.coal);
    const cx = 540, cy = 1060, R = 380, rise = easeOut(prog(t, T.SPEED + 0.1, EV.tercer - 0.2)), drop = easeIn(prog(t, EV.tercer, EV.tercer + 0.5)), v = rise * (1 - 0.92 * drop);
    for (let k = 0; k <= 40; k++) { const a = Math.PI * (1 + k / 40), red = k > 28; ctx.strokeStyle = red ? PK.mag : PK.cream; ctx.lineWidth = red ? 12 : 6; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R * 0.82, cy + Math.sin(a) * R * 0.82); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke(); }
    if (v > 0.7) halo(cx + R * 0.7, cy - R * 0.6, 400, '229,28,35', (v - 0.7) * 2);
    const a = Math.PI * (1 + v) + 0.02 * Math.sin(t * 40) * v; ctx.strokeStyle = PK.cream; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R * 0.86, cy + Math.sin(a) * R * 0.86); ctx.stroke();
    ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, 7); ctx.fill();
    [1, 2, 3].forEach((n, i) => { const t0 = T.SPEED + 0.6 + i * 0.7, on = t >= t0; ctx.save(); ctx.translate(300 + i * 240, 1210); ctx.globalAlpha = on ? 1 : 0.25; ctx.strokeStyle = n === 3 && t >= EV.tercer ? PK.mag : PK.cream; ctx.lineWidth = 6; ctx.strokeRect(-90, -50, 180, 100);
      ctx.fillStyle = ctx.strokeStyle; ctx.font = `900 40px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`INTENTO ${n}`, 0, 2);
      if (n === 3 && t >= EV.tercer) { ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(-100, -60); ctx.lineTo(100, 60); ctx.stroke(); } ctx.restore(); });
    RESERVED.push([130, 620, 950, 1280]);
  } else if (set === 'graph') {
    // la gráfica: el camino punteado sube hacia LO QUE QUIERES; la flecha roja marca TÚ PARASTE AQUÍ
    fullBg(PK.coal);
    const P = (u) => [200 + u * 660, 1260 - 640 * Math.pow(u, 1.6) + 30 * Math.sin(u * 9) * (1 - u)];
    const dr = easeOut(prog(t, T.GRAPH + 0.1, T.GRAPH + 2.2));
    ctx.fillStyle = PK.cream; for (let k = 0; k <= 60 * dr; k++) { const [x, y] = P(k / 60); ctx.globalAlpha = k < 4 ? 1 : 0.75; ctx.beginPath(); ctx.arc(x, y, k < 4 ? 8 : 5, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1; floor(1290, 'rgba(245,240,232,0.35)');
    if (dr > 0.95) { const [fx, fy] = P(1); ctx.strokeStyle = PK.cream; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 140); ctx.stroke(); const wv = 8 * Math.sin(t * 7); ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.moveTo(fx, fy - 140); ctx.lineTo(fx + 110, fy - 110 + wv); ctx.lineTo(fx, fy - 80); ctx.fill();
      ctx.fillStyle = PK.cream; ctx.font = `900 34px ${SANS}`; ctx.textAlign = 'right'; ctx.fillText('LO QUE QUIERES', fx + 100, fy - 170); }
    const [sx, sy] = P(0.05); const p = { ...PS.hunch }, J = fig([sx, sy - supportDepth(p) / MPU * 1.0 - 6], 1.0, p, { mood: 'unsure', fr });
    if (t >= T.GRAPH + 0.5) { const a = smooth(prog(t, T.GRAPH + 0.5, T.GRAPH + 0.8)); ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = PK.mag; ctx.fillStyle = PK.mag; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(sx + 60, sy + 120); ctx.lineTo(sx + 14, sy + 40); ctx.stroke(); ctx.beginPath(); ctx.moveTo(sx + 6, sy + 24); ctx.lineTo(sx + 40, sy + 50); ctx.lineTo(sx + 2, sy + 64); ctx.fill();
      ctx.font = `900 44px ${SANS}`; ctx.textAlign = 'left'; ctx.fillText('TÚ PARASTE AQUÍ', sx + 40, sy + 170); ctx.restore(); }
    // NI CAMINAR, NI HABLAR: el bebé que aprende, tachado de «natural»
    RESERVED.push([130, 480, 950, 1360]);
  } else if (set === 'sil') {
    fullBg('#020203'); const p = { ...PS.stand, lean: 90, head: 10 }; ctx.globalAlpha = 0.85; fig([540, 1290], 1.6, PS.kneel, { mood: 'tired', fr, color: '#3a3a40', back: '#2a2a30', ink: '#000' }); ctx.globalAlpha = 1; floor(1300, 'rgba(245,240,232,0.25)');
    RESERVED.push(CARD);
  } else if (set === 'train') {
    // ¡TE FALTA ENTRENAMIENTO!: se levanta del suelo con aura kintsugi; las letras caen en cajas rojas una a una
    fullBg(PK.coal); halftone(0, H, 700, '229,28,35', 0.1);
    const up = smooth(prog(t, T.TRAIN, EV.falta + 0.6)), p = mix(PS.kneel, breathe(PS.fists, t, 0.6), up), k = 2.6, base = 1320;
    halo(540, 1100, 520, '255,195,0', 0.25 + 0.35 * up);
    const J = drawStick([540, base - supportDepth(p) / MPU * k], k, p, { seed: 9 + fr * 7, facing: 1, anchorHip: true, color: PK.cream, back: '#e0d8cc', ink: PK.coal, glow: `rgba(255,140,0,${0.4 + 0.4 * up})`, cracks: 1.6 * up, rim: { col: 'rgba(255,195,0,0.95)', dx: 1.6, dy: -1.6, wid: 2.4, blur: 8, a: up }, post: face({ ink: PK.coal, ...(MOOD.fierce || {}) }) });
    floor(base + 4); stickHead(J);
    const L = 'ENTRENAMIENTO'.split(''), bw = 58, gap = 5, x0 = 540 - (L.length * (bw + gap) - gap) / 2;
    L.forEach((c, i) => { const t0 = EV.entrenamiento - 0.05 + i * 0.06; if (t < t0) return; const u = easeOut(prog(t, t0, t0 + 0.1)), x = x0 + i * (bw + gap) + bw / 2, y = 620 - 60 * (1 - u);
      ctx.save(); ctx.translate(x, y); ctx.scale(0.5 + 0.5 * u, 0.5 + 0.5 * u); ctx.strokeStyle = PK.mag; ctx.lineWidth = 5; ctx.fillStyle = 'rgba(229,28,35,0.18)'; ctx.fillRect(-bw / 2, -42, bw, 84); ctx.strokeRect(-bw / 2, -42, bw, 84);
      ctx.fillStyle = PK.mag; ctx.font = `900 58px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c, 0, 4); ctx.restore(); });
    RESERVED.push([130, 560, 950, 1340]);
  } else if (set === 'grid') {
    // DALE 100 DÍAS: la cuadrícula se enciende casilla a casilla, con DÍA N arriba bien separado
    fullBg(PK.coal);
    const n = Math.min(100, Math.floor(100 * Math.pow(clamp(prog(t, EV.dale, EV.dale + 3.3)), 1 / 0.8)) + (t >= EV.dale ? 1 : 0)), S_ = 74, x0 = 540 - 5 * S_, y0 = 640;
    for (let k = 0; k < 100; k++) { const x = x0 + (k % 10) * S_, y = y0 + Math.floor(k / 10) * S_, on = k < n;
      ctx.fillStyle = on ? [PK.mag, PK.fire, PK.gold][Math.floor(k / 34)] : '#1a1a20'; ctx.fillRect(x + 5, y + 5, S_ - 10, S_ - 10);
      if (on) { ctx.strokeStyle = PK.coal; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 20, y + 38); ctx.lineTo(x + 32, y + 50); ctx.lineTo(x + 54, y + 24); ctx.stroke(); } }
    ctx.fillStyle = n >= 100 ? PK.gold : PK.mag; ctx.font = `900 64px ${SANS}`; ctx.textAlign = 'right'; ctx.fillText(`DÍA ${Math.max(1, n)}`, x0 + 10 * S_, y0 - 40);
    RESERVED.push([130, 560, 950, 1400]);
  } else if (set === 'vs') {
    // ELLOS: TALENTO = 1 contra TÚ: HORAS = 1,000, que aplasta la tarjeta gris
    fullBg(PK.coal);
    const hit_ = t >= EV.horas2, sq = smooth(prog(t, EV.horas2, EV.horas2 + 0.2)), cnt = Math.round(1000 * easeIn(clamp(prog(t, EV.malditas - 0.2, EV.horas2))));
    const card = (x, y, w, h, title, val, c, bg, sc, rot = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc[0], sc[1]); ctx.fillStyle = bg; ctx.strokeStyle = c; ctx.lineWidth = 8; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = c; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 ${w > 400 ? 44 : 30}px ${SANS}`; ctx.fillText(title, 0, -h / 2 + 60); ctx.font = `900 ${w > 400 ? 150 : 170}px ${SANS}`; ctx.fillText(val, 0, 40); ctx.restore(); };
    const la = smooth(prog(t, EV.ellos - 0.1, EV.ellos + 0.15));
    if (la > 0) card(lerp(330, 300, sq), lerp(940, 1150, sq), 320, 400, 'ELLOS: TALENTO', '1', '#6a6a72', '#141418', [la * (1 + 0.1 * sq), la * (1 - 0.65 * sq)], 0.25 * sq);
    if (t >= EV.malditas - 0.2) { const pop = 1 + 0.35 * (1 - easeOut(prog(t, EV.horas2, EV.horas2 + 0.15))) * (hit_ ? 1 : 0); halo(680, 900, 520, '229,28,35', 0.3 + 0.4 * sq);
      card(lerp(760, 640, sq), 900, lerp(380, 560, sq), lerp(420, 560, sq), 'TÚ: HORAS', cnt.toLocaleString('en-US'), PK.mag, '#1a0506', [pop, pop]); }
    RESERVED.push([130, 560, 950, 1360]);
  }
  ctx.restore();
  grain(set === 'eyes' || set === 'sil' ? 0.5 : 1);
}
// overlays sobre el 3D: contador de horas en la pista, marcador de la carrera
function overlays(t, set, fr) {
  if (set === 'track') {
    const vv = 0; const v = t < EV.mil ? 523 * easeOut(prog(t, T.TRACK, EV.mil)) : t < EV.horas ? lerp(523, 1000, easeIn(prog(t, EV.mil, EV.horas))) : 1000;
    const y = 620, pop = 1 + 0.25 * pulse(t, EV.horas, 0.2) * (t >= EV.horas ? 1 : 0);
    ctx.save(); ctx.translate(540, y); ctx.scale(pop, pop); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 200px ${SANS}`; ctx.letterSpacing = '-6px'; ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillText(Math.round(v).toLocaleString('en-US'), 8, 8); ctx.fillStyle = v >= 1000 ? PK.gold : PK.cream; ctx.fillText(Math.round(v).toLocaleString('en-US'), 0, 0);
    ctx.font = `900 56px ${SANS}`; ctx.letterSpacing = '6px'; ctx.fillStyle = PK.fire; ctx.fillText('HORAS', 0, 130); ctx.restore();
    return [200, y - 120, 880, y + 170];
  }
  if (set === 'race' && t >= EV.doble) {
    const sc = t >= EV.veces ? '10-0' : t >= EV.todas ? '2-0' : '1-0', t0 = t >= EV.veces ? EV.veces : t >= EV.todas ? EV.todas : EV.doble, pop = 1 + 0.4 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
    ctx.save(); ctx.translate(540, 700); ctx.scale(pop, pop); ctx.fillStyle = 'rgba(9,9,12,0.85)'; ctx.fillRect(-170, -70, 340, 140); ctx.strokeStyle = PK.fire; ctx.lineWidth = 5; ctx.strokeRect(-170, -70, 340, 140);
    ctx.font = `900 100px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.fire; ctx.fillText(sc, 0, 6); ctx.restore();
    return [350, 620, 730, 780];
  }
  return null;
}
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { baby: 'black', nadie: 'mag', gym: 'cream', tag: 'black', eyes: 'black', crush: 'black', speed: 'black', graph: 'black', sil: 'black', train: 'black', grid: 'black', vs: 'black' };
function bgOf(set, t) { if (set === 'gym') return t < EV.gimnasios ? 'mag' : 'cream'; return BG_OF[set] || 'dark'; }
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
  const one = !P.serif && P.words.length === 1, size = P.serif ? 96 : one ? (/SOBREVALORADO|ENTRENAMIENTO|SUPERARLOS|APLAUDIÓ|PRINCIPIO/.test(b.text) ? 160 : 190) : 118;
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
// ------------------------------------------------------------------ el cierre: DÍA 1 EMPIEZA HOY / SAL A SUPERARLOS
function finalTitle(t, fr) {
  const t0 = SUBS[SUBS.length - 1].t1; if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 330); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 150px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s = Math.min(1, 830 / ctx.measureText('DÍA 1 EMPIEZA HOY').width); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillText('DÍA 1 EMPIEZA HOY', 8, 8); ctx.fillStyle = PK.cream; ctx.fillText('DÍA 1 EMPIEZA HOY', 0, 0);
  ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 500); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.mag; ctx.fillRect(-415, -72, 830, 144);
  ctx.font = `900 110px ${SANS}`; ctx.letterSpacing = '-1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 790 / ctx.measureText('SAL A SUPERARLOS').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.fire; ctx.fillText('SAL A SUPERARLOS', 0, 6);
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { crown: '#fff0ee', track: '#eef2ff', stad: '#fff4e8', race: '#fff2ea', final: '#fff6e0' };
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
    if (set === 'crown') { const p = S(V3(CROWN_X + 0.95, 1.05, 0)); if (p[2] < 1) hl.push([p[0], p[1], 300, '255,195,0', t < KICK() ? 0.45 : 0.9 * pulse(t, KICK(), 0.5)]); }
    if (set === 'race' && A.fire > 0.05 && J) { const p = S(A.hip); hl.push([p[0] - 80, p[1], 360, '255,107,0', 0.35 * A.fire]); }
    if (set === 'final') { const p = S(V3(BLOCK_X, BLOCK_H * 0.6, BLOCK_Z + 1.2)); if (p[2] < 1) hl.push([p[0], p[1], 700, '255,195,0', 0.3 + 0.6 * (t >= EV.superarlos ? pulse(t, EV.superarlos, 0.6) : 0)]); }
    for (const h of hl) halo(...h);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set] || '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    vignette(0.55);
    grain(0.35);
  }
  // destellos: flash crema de 3 cuadros con la primera llamarada; flash lima en la onda expansiva
  for (const [tt, c] of [[KICK(), '255,107,0'], [T.NADIE, '245,240,232'], [EV.aplasta, '255,107,0'], [T.TRAIN, '255,195,0'], [EV.horas2, '229,28,35']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr); if (o) RESERVED.push(o); }
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return null; };
  const bdg = (txt, rot, cr, t0, sc = 1) => { const y = bY(60); if (y) RESERVED.push(badge(txt, 540, y, rot, cr, t0, t, fr, sc)); };
  if (set === 'stad' && t >= EV.aplaudio - 0.05) bdg('[ APLAUSOS: 0 ]', -0.03, true, EV.aplaudio - 0.05);
  if (set === 'race' && t >= EV.sabes && t < EV.doble) bdg('[ NADIE TE ELIGIÓ ]', 0.02, false, EV.sabes, 0.9);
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
