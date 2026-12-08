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

// ------------------------------------------------------------------ paleta T5 punk (E08: negro profundo, fucsia eléctrico, amarillo ácido, cian neón, crema, oro kintsugi)
// claves de color del póster: mag = fucsia, fire = amarillo ácido, cyan = cian neón; gold = oro
const PK = { coal: '#08080E', mag: '#FF007F', fire: '#F5FF00', cyan: '#00E5FF', violet: '#FF007F', cream: '#F4EFEA', gold: '#FFB703', yellow: '#F5FF00' };
const HX = SX, HZ = 0;
const BED_X0 = -1.3, BED_X1 = 0.15, BED_TOP = 0.56, WALL_Z = -2.4, MAT_X = 1.55;     // cuarto: cama a la izquierda, colchoneta en el centro
const HILL_X = 100;                                                                     // la cuesta bajo la lluvia
const HP = [[90, 0], [100, 0], [104, 0.5], [108, 1.5], [112, 2.6], [116, 3.6], [120, 4.4], [124, 4.9], [128, 5.1], [150, 5.2]];
const hillY = (x) => profY(HP, x);
// ------------------------------------------------------------------ 3d. el cuarto a las 02:00: cama, tira LED fucsia/cian, reloj digital, ventana con ciudad, escritorio con portátil
const ROOM_G = new THREE.Group(); scene.add(ROOM_G);
const HOLOS = [], GROUND_CR = [], LAMPS = [];
let PHONE3D = null, CLOCK_LED = null, MAT = null, DUMB = [];
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), stdM('#ffffff', { map: tiled(T_WOOD, 6, 4), color: col('#3a2e34'), roughness: 0.6 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0.5, 0, -0.5); ROOM_G.add(floor);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.1, 40), stdM('#2a1030', { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(MAT_X, 0.004, -0.6); ROOM_G.add(rug);
  const wallM = stdM('#ffffff', { map: tiled(T_WALL, 5, 2), color: col('#141a30') });
  box(ROOM_G, wallM, -6, 7, 0, 4.2, WALL_Z - 0.2, WALL_Z);
  box(ROOM_G, wallM, -3.6, -3.4, 0, 4.2, WALL_Z, 3);
  box(ROOM_G, stdM('#0a0c18'), -6, 7, 0, 0.1, WALL_Z, WALL_Z + 0.03);
  // tira LED: fucsia arriba, cian bajo la cama
  const led = (c, x0, x1, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: col(c), toneMapped: false })); m.position.set((x0 + x1) / 2, y, z); ROOM_G.add(m); glowSprite(ROOM_G, (x0 + x1) / 2, y, z + 0.05, (x1 - x0) * 0.9, c, 0.35); };
  led('#FF007F', -3.4, 6.5, 3.2, WALL_Z + 0.04); led('#00E5FF', BED_X0 + 0.1, BED_X1 - 0.1, 0.12, 0.08);
  // ventana con la ciudad de noche
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.2), basic(col('#c8d8ff'), { map: T_CITY })); win.position.set(2.6, 1.95, WALL_Z + 0.01); ROOM_G.add(win);
  const fr = stdM('#0c0f14', { roughness: 0.5 });
  box(ROOM_G, fr, 1.85, 3.35, 1.32, 1.38, WALL_Z, WALL_Z + 0.14); box(ROOM_G, fr, 1.85, 3.35, 2.52, 2.58, WALL_Z, WALL_Z + 0.06); box(ROOM_G, fr, 1.87, 1.93, 1.35, 2.56, WALL_Z, WALL_Z + 0.06); box(ROOM_G, fr, 3.27, 3.33, 1.35, 2.56, WALL_Z, WALL_Z + 0.06); box(ROOM_G, fr, 2.57, 2.63, 1.35, 2.56, WALL_Z, WALL_Z + 0.06);
  // reloj digital de pared: 02:00 (bien centrado, lejos del borde)
  CLOCK_LED = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.38), basic(col('#ffffff'), { map: ledTex([['02:00', 512, 192, 300]], 1024, 384, '0,229,255') })); CLOCK_LED.position.set(0.9, 2.65, WALL_Z + 0.02); ROOM_G.add(CLOCK_LED);
  box(ROOM_G, stdM('#05060a'), 0.36, 1.44, 2.43, 2.87, WALL_Z, WALL_Z + 0.015);
  // pósters motivacionales (irónicos)
  const pst = (lines, x, y, bg, rot, w = 0.6, h = 0.84) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), stdM('#ffffff', { map: labelTex(lines, 300, 420, { bg }), roughness: 0.9, metalness: 0 })); m.position.set(x, y, WALL_Z + 0.01); m.rotation.z = rot; ROOM_G.add(m); };
  pst([{ t: 'DREAM', size: 76, y: 140, c: '#08080E' }, { t: 'BIG', size: 120, y: 260, c: '#08080E' }], -0.9, 1.75, '#F5FF00', 0.05);
  pst([{ t: 'NO', size: 90, y: 110, c: '#F4EFEA' }, { t: 'PAIN', size: 90, y: 210, c: '#F4EFEA' }, { t: 'NO GAIN', size: 52, y: 320, c: '#08080E' }], -2.2, 1.9, '#FF007F', -0.04);
  // cama: patas, somier, colchón, almohada y manta revuelta (larga hacia la cámara)
  box(ROOM_G, darkWood, BED_X0, BED_X1, 0.12, 0.34, WALL_Z + 0.05, 0.0);
  box(ROOM_G, darkWood, BED_X0, BED_X1, 0.12, 1.05, WALL_Z + 0.02, WALL_Z + 0.14);
  box(ROOM_G, stdM('#dad6e4', { roughness: 0.9 }), BED_X0 + 0.03, BED_X1 - 0.03, 0.34, BED_TOP, WALL_Z + 0.15, -0.03);
  box(ROOM_G, stdM('#f0eef6', { roughness: 0.95 }), BED_X0 + 0.15, BED_X1 - 0.15, BED_TOP, BED_TOP + 0.12, WALL_Z + 0.2, WALL_Z + 0.6);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(BED_X1 - BED_X0 + 0.04, 0.08, 1.3, 8, 1, 8), stdM('#3a1a5a', { roughness: 0.95 }));
  { const p = blanket.geometry.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getY(i) > 0) p.setY(i, p.getY(i) + 0.05 * Math.sin(p.getX(i) * 7) * Math.cos(p.getZ(i) * 5)); } blanket.geometry.computeVertexNormals(); }
  blanket.position.set((BED_X0 + BED_X1) / 2, BED_TOP + 0.02, -0.75); ROOM_G.add(blanket);
  // mesita con lámpara cian, latas de energética y el cargador
  box(ROOM_G, darkWood, BED_X1 + 0.08, BED_X1 + 0.58, 0, 0.5, WALL_Z + 0.05, WALL_Z + 0.5);
  cyl(ROOM_G, stdM('#202430'), BED_X1 + 0.3, 0.5, 0.78, WALL_Z + 0.25, 0.02, 0.02, 8);
  const shade = cyl(ROOM_G, new THREE.MeshBasicMaterial({ color: col('#7af0ff'), toneMapped: false }), BED_X1 + 0.3, 0.78, 0.92, WALL_Z + 0.25, 0.12, 0.07, 16); glowSprite(ROOM_G, BED_X1 + 0.3, 0.85, WALL_Z + 0.3, 1.2, '#00E5FF', 0.4);
  for (let k = 0; k < 3; k++) cyl(ROOM_G, stdM(k % 2 ? '#F5FF00' : '#FF007F', { metalness: 0.7, roughness: 0.3 }), BED_X1 + 0.14 + k * 0.1, 0.5, 0.62, WALL_Z + 0.42, 0.03, 0.03, 12);
  // estantería con libros sin abrir y trofeos de nada
  const bc = ['#5a1a4a', '#1a3a5a', '#d8c040', '#2a6a6a', '#3a2a4a', '#c8206a'], r = mulberry32(14);
  for (let s = 0; s < 2; s++) { box(ROOM_G, darkWood, 3.7, 5.2, 1.1 + s * 0.65, 1.14 + s * 0.65, WALL_Z, WALL_Z + 0.3); let x = 3.75; while (x < 5.1) { const w = 0.05 + r() * 0.06, h = 0.2 + r() * 0.14; box(ROOM_G, stdM(bc[Math.floor(r() * 6)]), x, x + w, 1.14 + s * 0.65, 1.14 + s * 0.65 + h, WALL_Z + 0.03, WALL_Z + 0.26); x += w + 0.008; } }
  // escritorio con portátil abierto (pantalla fucsia) y silla
  box(ROOM_G, woodM, 3.6, 5.3, 0.72, 0.77, WALL_Z + 0.1, WALL_Z + 0.85); for (const x of [3.65, 5.25]) box(ROOM_G, darkWood, x - 0.03, x + 0.03, 0, 0.72, WALL_Z + 0.15, WALL_Z + 0.8);
  box(ROOM_G, stdM('#1a1c22', { metalness: 0.6 }), 4.1, 4.7, 0.77, 0.79, WALL_Z + 0.35, WALL_Z + 0.75);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.38), basic(col('#ffffff'), { map: labelTex([{ t: '▶ 4:58 / 12:07', size: 36, y: 200, c: '#F4EFEA' }, { t: 'MOTIVACIÓN', size: 52, y: 100, c: '#F5FF00' }], 400, 256, { bg: '#5a0030' }) })); scr.position.set(4.4, 0.99, WALL_Z + 0.36); scr.rotation.x = -0.15; ROOM_G.add(scr); glowSprite(ROOM_G, 4.4, 1.0, WALL_Z + 0.5, 1.4, '#FF007F', 0.35);
  box(ROOM_G, stdM('#20202a'), 4.2, 4.65, 0.45, 0.5, WALL_Z + 1.0, WALL_Z + 1.45); box(ROOM_G, stdM('#20202a'), 4.2, 4.65, 0.5, 1.05, WALL_Z + 1.42, WALL_Z + 1.47);
  // colchoneta y mancuernas cubiertas de polvo (el «mañana» de siempre)
  MAT = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.02, 0.65), stdM('#00a8c0', { roughness: 0.9 })); MAT.position.set(MAT_X, 0.012, -0.55); ROOM_G.add(MAT);
  for (const [x, z] of [[MAT_X + 1.1, -1.1], [MAT_X + 1.35, -1.0]]) { const g = new THREE.Group(); g.position.set(x, 0.07, z); ROOM_G.add(g); const m = stdM('#2a2a32', { metalness: 0.7, roughness: 0.4 }); rod(g, m, V3(-0.16, 0, 0), V3(0.16, 0, 0), 0.02, 8); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.07, 16), m); w.rotation.z = Math.PI / 2; w.position.set(s * 0.14, 0, 0); g.add(w); } DUMB.push(g); }
  // el celular (en la mano se dibuja en 2D; aquí queda boca abajo en la mesita)
  PHONE3D = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.16), stdM('#0a0a10', { metalness: 0.5, roughness: 0.3 })); PHONE3D.position.set(BED_X1 + 0.42, 0.506, WALL_Z + 0.2); PHONE3D.rotation.y = 0.3; ROOM_G.add(PHONE3D);
  // hologramas del scroll: tarjetas fucsia/amarillo que salen del celular en cada swipe
  const H = [['VIDEO', 'MOTIVACIONAL ▶', '#FF007F', '#F4EFEA'], ['PIEL DE', 'GALLINA', '#F5FF00', '#08080E'], ['«mañana', 'la rompo»', '#FF007F', '#F5FF00'], ['SIGUIENTE', 'VIDEO ▶', '#00E5FF', '#08080E'], ['SIGUIENTE', 'VIDEO ▶▶', '#FF007F', '#F4EFEA'], ['02:00', 'AM', '#F5FF00', '#08080E']];
  H.forEach(([a, b, bg, fg], i) => { const serif = a.startsWith('«'); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.62), new THREE.MeshBasicMaterial({ map: labelTex([{ t: a, size: serif ? 76 : 70, y: 92, c: fg, wt: serif ? 700 : 900 }, { t: b, size: serif ? 76 : 56, y: 200, c: fg, wt: serif ? 700 : 900 }], 512, 300, { bg }), transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.renderOrder = 6; ROOM_G.add(m); HOLOS.push(m); });
}
const roomKey = new THREE.SpotLight(col('#ff3aa0'), 0, 9, 0.7, 0.6, 1.2); roomKey.position.set(-0.4, 3.6, 1.6); roomKey.target.position.set(0.2, 0.6, -0.4); ROOM_G.add(roomKey, roomKey.target);
const phoneL = plight(ROOM_G, '#40e8ff', 0, 2.6, 0.4, 1.0, 0.3);
const matL = plight(ROOM_G, '#ffc040', 0, 5, MAT_X, 2.0, 0.6);
// ------------------------------------------------------------------ 3d. la cuesta al amanecer bajo la lluvia (05:30): camino mojado, farolas, reloj de parada, ciudad abajo
const HILL_G = new THREE.Group(); scene.add(HILL_G);
let SUNRISE = null, HILL_CLOCK = null;
{
  const road = stdM('#ffffff', { map: tiled(T_STONE, 30, 1), color: col('#2a2e3a'), roughness: 0.35, metalness: 0.35 });
  profileSolid(HILL_G, HP, -6, -0.9, 0.9, road);
  profileSolid(HILL_G, HP.map(([x, y]) => [x, y - 0.02]), -6, -14, -0.9, stdM('#16261e', { roughness: 1 }));
  profileSolid(HILL_G, HP.map(([x, y]) => [x, y - 0.05]), -6, 0.9, 4, stdM('#18281f', { roughness: 1 }));
  // líneas del carril, mojadas
  const lineM = new THREE.MeshBasicMaterial({ color: col('#d8d8c0'), toneMapped: false });
  for (let x = 90.5; x < 149; x += 1.6) { const y0 = hillY(x), y1 = hillY(x + 0.8), m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.06), lineM); m.position.set(x + 0.4, (y0 + y1) / 2 + 0.006, 0.75); m.rotation.set(-Math.PI / 2, 0, 0); const ang = Math.atan2(y1 - y0, 0.8); m.rotateOnWorldAxis(V3(0, 0, 1), ang); HILL_G.add(m); }
  // guardarraíl y farolas frías
  const railM = stdM('#9aa2b0', { metalness: 0.8, roughness: 0.3 });
  for (let x = 92; x < 148; x += 2) { const y = hillY(x); cyl(HILL_G, railM, x, y, y + 0.55, -1.15, 0.03, 0.03, 6); }
  for (let x = 92; x < 146; x += 2) { rod(HILL_G, railM, V3(x, hillY(x) + 0.5, -1.15), V3(x + 2, hillY(x + 2) + 0.5, -1.15), 0.05, 6); }
  for (const x of [94, 106, 118, 130, 142]) { const y = hillY(x); rod(HILL_G, stdM('#30343e', { metalness: 0.6 }), V3(x, y, -1.6), V3(x, y + 4.2, -1.6), 0.06, 8); rod(HILL_G, stdM('#30343e', { metalness: 0.6 }), V3(x, y + 4.2, -1.6), V3(x + 0.6, y + 4.25, -1.2), 0.04, 6); LAMPS.push(glowSprite(HILL_G, x + 0.6, y + 4.1, -1.15, 1.8, '#bfe0ff', 0.7)); }
  // reloj de la parada de bus: 05:30
  const cx = 103.3, cy = hillY(cx); rod(HILL_G, stdM('#30343e'), V3(cx, cy, -1.9), V3(cx, cy + 2.6, -1.9), 0.05, 8);
  HILL_CLOCK = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.36), basic(col('#ffffff'), { map: ledTex([['05:30', 512, 192, 300]], 1024, 384, '245,255,0') })); HILL_CLOCK.position.set(cx, cy + 2.75, -1.88); HILL_G.add(HILL_CLOCK);
  box(HILL_G, stdM('#08080e'), cx - 0.5, cx + 0.5, cy + 2.55, cy + 2.95, -1.92, -1.9);
  // árboles oscuros y ciudad dormida abajo
  const tr = mulberry32(31);
  for (let k = 0; k < 40; k++) { const x = 88 + k * 1.5 + tr() * 0.8, z = -3 - tr() * 6, h = 2 + tr() * 2.5, y = hillY(x) - 0.2; const m = new THREE.Mesh(new THREE.ConeGeometry(0.45 + tr() * 0.4, h, 7), stdM(tr() < 0.5 ? '#0e1c18' : '#12241c', { roughness: 1 })); m.position.set(x, y + h / 2, z); HILL_G.add(m); }
  for (let k = 0; k < 70; k++) glowSprite(HILL_G, 70 + tr() * 50, -5 - tr() * 3, -30 - tr() * 30, 0.6 + tr() * 0.8, tr() < 0.6 ? '#ffd090' : '#a0c8ff', 0.5 + tr() * 0.4);
  // el sol que sale en la cima (cierre)
  SUNRISE = glowSprite(HILL_G, 150, 9, -30, 34, '#ffb040', 0);
  // grietas kintsugi (oro y fucsia) que se encienden en cada pisada
  const crackTex = (gold) => { const [c, g] = canvas(256, 256), rr = mulberry32(gold ? 5 : 8); g.strokeStyle = gold ? '#ffd060' : '#ff3aa0'; g.lineCap = 'round';
    for (let k = 0; k < 6; k++) { let x = 128, y = 128, a = rr() * 7; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 6; s++) { a += (rr() - 0.5) * 1.2; x += Math.cos(a) * 18; y += Math.sin(a) * 18; g.lineTo(x, y); g.lineWidth = Math.max(2, 7 - s); } g.stroke(); }
    return cvTex(c); };
  const CT = [crackTex(true), crackTex(false)];
  for (let k = 0; k < 44; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), new THREE.MeshBasicMaterial({ map: CT[k % 3 === 2 ? 1 : 0], transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.renderOrder = 5; HILL_G.add(m); GROUND_CR.push(m); }
}
const dawnL = new THREE.DirectionalLight(col('#9ab0d8'), 0); dawnL.position.set(140, 30, 20); scene.add(dawnL);
const sunL = plight(HILL_G, '#ffb040', 0, 40, 140, 9, 4, 1.0);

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

const T = { END: 64.7, ROOM: 5.1, CERO: 13.22, SAVED: 18.5, EXACTO: 28.45, ECG: 29.89, HILL: 36.45, WORK: 45.72, C3: 57.72, C2: 58.37, C1: 59.02, FINAL: 59.62 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['cal', 0], ['room', 'ROOM'], ['cero', 'CERO'], ['saved', 'SAVED'], ['exacto', 'EXACTO'], ['ecg', 'ECG'], ['hill', 'HILL'], ['work', 'WORK'], ['c3', 'C3'], ['c2', 'C2'], ['c1', 'C1'], ['final', 'FINAL']];
function setAt(t) { let s = 'cal'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { cal: 1, cero: 1, saved: 1, exacto: 1, ecg: 1, c3: 1, c2: 1, c1: 1 };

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
  // E08
  shrug: { lean: 0, head: 12, ua_l: -38, fa_l: -100, ua_r: 38, fa_r: 100, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  squat: { lean: 34, head: -14, ua_l: 84, fa_l: 4, ua_r: 90, fa_r: 0, th_l: 88, sh_l: -96, th_r: 84, sh_r: -92 },
  tiredWalk: { lean: 14, head: 10, ua_l: 0, fa_l: 14, ua_r: 0, fa_r: 14, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  sitPhone: { lean: 24, head: 26, ua_l: 34, fa_l: 104, ua_r: 26, fa_r: 74, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitSwipe: { lean: 22, head: 24, ua_l: 34, fa_l: 104, ua_r: 46, fa_r: 96, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  holdOut: { lean: 6, head: 18, ua_l: 60, fa_l: 30, ua_r: 0, fa_r: 14, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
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
// ------------------------------------------------------------------ coreografía del héroe (E08): en la cama con el scroll a las 02:00, cuesta arriba bajo la lluvia, la regla de los 5 minutos y la carrera hacia el sol
const HILL_W = { plan: null }, FIN_W = { plan: null };
const SWIPES = () => [EV.video, EV.piel, EV.manana, EV.siguiente, EV.siguiente2, EV.dos];
function buildPlans() {
  const h = EV.steps.hill, f = EV.steps.final;
  HILL_W.plan = walkPlan([h[0], h[1], h[2]], HILL_X + 0.4, 0.5, hillY, false);
  FIN_W.plan = walkPlan([f[0], f[1], f[2]], 121.5, 0.82, hillY, false);
}
// brillo kintsugi: se enciende en la cuesta, crece con la constancia y estalla al final
const kin = (t) => clamp(t >= T.FINAL ? 1 : t >= T.WORK ? 0.25 + 0.7 * smooth(prog(t, 52.0, EV.despues)) : t >= T.HILL ? 0.15 + 0.5 * smooth(prog(t, EV.nadie, EV.ganan2)) : 0);
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0 });
// sentadillas: torpes al principio (HORRIBLE), limpias desde los 52 s
function squatAmt(t) {
  if (t < EV.cinco2) return 0;
  const clean = smooth(prog(t, 51.6, 52.4)), per = lerp(0.8, 0.7, clean), ph = ((t - EV.cinco2) / per) % 1;
  const d = Math.sin(Math.PI * ph) ** 2;
  return d * lerp(0.75 + 0.25 * Math.sin(t * 9), 1, clean);
}
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'room') {
    // sentado al borde de la cama, encorvado sobre el celular; cada «siguiente» es un swipe del pulgar
    x = BED_X1 - 0.1; y = BED_TOP + 0.1; r.pull = 0.55;
    r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.42, 0, 0.05) }, { side: 'l', amt: 1, w: V3(x + 0.34, 0, -0.05) });
    let sw = 0; for (const s of SWIPES()) sw = Math.max(sw, win(t, s - 0.12, s + 0.12, 0.08));
    p = mix(breathe(PS.sitPhone, t, 0.4), PS.sitSwipe, sw); p.head += 2 * Math.sin(t * 1.1);
    r.mood = t >= EV.dos ? 'tired' : 'numb';
  } else if (set === 'hill') {
    // cuesta arriba, de perfil, contra el viento y la lluvia: cansado, serio, sin parar
    const o = walkActor(r, HILL_W.plan, t, PS.tiredWalk); x = o.x; y = o.y - 0.02; p = o.p; p.lean = 16 + 3 * Math.sin(t * 1.7); p.head = 8;
    r.mood = 'focus';
  } else if (set === 'work') {
    // la regla de los 5 minutos: suelta el celular y arranca sentadillas, feas primero, limpias después
    x = MAT_X - 0.1; const drop = smooth(prog(t, EV.negocies - 0.25, EV.negocies + 0.05));
    const sq = squatAmt(t);
    p = t < EV.negocies + 0.2 ? mix(breathe(PS.holdOut, t, 0.6), breathe(PS.stand, t, 0.6), drop) : mix(breathe(PS.stand, t, 0.4), PS.squat, sq);
    if (t >= EV.cinco2 && t < 52) { p.lean += 6 * Math.sin(t * 7); p.ua_l += 14 * Math.sin(t * 5); }
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.18, 0.18);
    r.mood = t < EV.cinco2 ? 'focus' : t < 52 ? 'pant' : 'fierce';
  } else if (set === 'final') {
    // ¡MUÉVETE!: sale disparado de perfil por la cresta, hacia el sol
    const o = walkActor(r, FIN_W.plan, t, PS.runB); x = o.x; y = o.y - 0.04; p = o.p; p.lean = 22; r.mood = 'fierce'; r.fire = 1;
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
MOOD.numb = { smile: -0.1, brow: 0.2 };

// ------------------------------------------------------------------ el mundo: hologramas del scroll, el celular, las grietas kintsugi de cada pisada, el sol
const pp = (a, b, u) => a.clone().lerp(b, u);
function crackOn(m, x, t0, t, k) {
  const y = hillY(x), ang = Math.atan2(hillY(x + 0.2) - hillY(x - 0.2), 0.4);
  m.position.set(x, y + 0.012, 0.02 + 0.08 * Math.sin(k * 2.1)); m.rotation.set(-Math.PI / 2, 0, k * 1.3); m.rotateOnWorldAxis(V3(0, 0, 1), ang);
  const s = 0.8 + 0.7 * smooth(prog(t, t0, t0 + 0.25)); m.scale.setScalar(s);
  m.material.opacity = t >= t0 ? 0.55 + 0.45 * pulse(t, t0, 0.5) : 0;
}
function updateWorld(t, set) {
  const inRoom = set === 'room' || set === 'work', inHill = set === 'hill' || set === 'final';
  ROOM_G.visible = inRoom; HILL_G.visible = inHill; CLOCK_LED.visible = set === 'room';
  // hologramas: cada swipe saca una tarjeta del celular; la anterior sale volando a la izquierda
  const S = SWIPES();
  HOLOS.forEach((m, i) => {
    const a = S[i], b = i + 1 < S.length ? S[i + 1] : EV.cero;
    m.visible = set === 'room' && t >= a - 0.12 && t < b + 0.3;
    if (!m.visible) return;
    const e = easeOut(prog(t, a - 0.12, a + 0.2)), out = easeIn(prog(t, b - 0.05, b + 0.3));
    m.position.copy(pp(V3(BED_X1 + 0.25, 1.0, 0.25), V3(0.7, 1.72 + 0.04 * Math.sin(t * 2 + i), 0.3), e)).add(V3(-2.4 * out, 0.3 * out, 0));
    m.scale.setScalar(0.15 + 0.6 * e); m.rotation.set(0, -0.25 + 0.5 * out, 0.06 * Math.sin(t * 1.6 + i));
    m.material.opacity = 0.92 * (1 - out);
  });
  // la colchoneta y las mancuernas solo cuentan en la regla de los 5 minutos
  PHONE3D.visible = set === 'work' && t >= EV.negocies;
  if (PHONE3D.visible) { const u = Math.min(1, (t - EV.negocies) / 0.25); PHONE3D.position.set(MAT_X - 0.75, Math.max(0.012, 0.6 * (1 - u) - 0.0), 0.15); PHONE3D.rotation.set(Math.PI * u, 0.3, 0); }
  // grietas kintsugi: una por pisada en la cuesta y en la carrera final
  const FE = [...(inHill ? HILL_W.plan.FE : []), ...(set === 'final' ? FIN_W.plan.FE : [])];
  GROUND_CR.forEach((m, k) => { m.visible = false; });
  if (set === 'hill') HILL_W.plan.FE.forEach((e, k) => { if (k < GROUND_CR.length) { GROUND_CR[k].visible = true; crackOn(GROUND_CR[k], e.x, e.t, t, k); } });
  if (set === 'final') FIN_W.plan.FE.forEach((e, k) => { if (k < GROUND_CR.length) { GROUND_CR[k].visible = true; crackOn(GROUND_CR[k], e.x, e.t, t, k + 7); } });
  for (const L of LAMPS) L.material.opacity = set === 'final' ? 0.15 : 0.7 + 0.05 * Math.sin(t * 13);
  SUNRISE.material.opacity = set === 'final' ? 0.55 + 0.35 * smooth(prog(t, EV.muevete, EV.muevete + 1.5)) : set === 'hill' ? 0.08 : 0;
}
// el celular en la mano: se dibuja en 2D sobre la mano proyectada (el plano del actor lo taparía)
let PH2D = null;
function postActor(t, set, A, J) {
  PH2D = null;
  if (!J) return;
  if (set === 'room' || (set === 'work' && t < EV.negocies)) { const h = J.world(J.ha_l); PH2D = { p: h.clone().add(V3(0.03, 0.06, 0.05)), rot: set === 'room' ? -0.3 : -0.1 }; }
}
function drawMockers(t, fr, set) { PL[1].m.visible = false; PL[3].m.visible = false; PLW.m.visible = false; return []; }
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; venas kintsugi oro/fucsia cuando avanza sin ganas
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#08080e' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'room' ? rimC('rgba(0,229,255,0.95)', 1, 1.6) : set === 'hill' ? rimC('rgba(170,200,255,0.9)', 1) : set === 'final' ? rimC('rgba(255,183,3,0.95)', 1, 1.6) : rimC(t >= 52 ? 'rgba(255,183,3,0.95)' : 'rgba(255,0,127,0.9)', 1, 1.6);
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,183,3,${0.25 + 0.5 * g})` : 'rgba(0,229,255,0.15)', rim, face: face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) }) };
}
// ------------------------------------------------------------------ cielo: el cuarto (sin cielo), amanecer frío y lluvioso, amanecer dorado del cierre
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const stops = set === 'hill' ? [[0, '#1a2234'], [0.42, '#3a4660'], [0.5, '#6a6a80'], [0.56, '#2a3248'], [1, '#0a0e18']]
    : set === 'final' ? [[0, '#2a1a40'], [0.38, '#c86040'], [0.5, '#ffc060'], [0.55, '#8a4030'], [1, '#1a0e10']]
    : [[0, '#05040c'], [0.5, '#0a0818'], [1, '#05040c']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; });
  MOUNT.forEach((m, i) => { m.visible = set === 'hill' || set === 'final'; m.material.color.set(set === 'final' ? ['#5a3040', '#7a4048', '#9a5a50'][i] : ['#1a2030', '#2a3040', '#3a4256'][i]); });
  starPts.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; perfil o 3/4 de frente, nunca desde atrás)
const SHOTS = [
  [0, 'flat'], [T.ROOM, 'rWide'], [9.05, 'rClose'], [11.15, 'rWide2'], [T.CERO, 'flat'],
  [T.HILL, 'hSide'], [EV_NADIE(), 'hLow'], [43.55, 'hWide'], [T.WORK, 'wSide'], [49.05, 'wClose'], [53.85, 'wWide'], [T.C3, 'flat'], [T.FINAL, 'fRun'],
];
function EV_NADIE() { return 39.9; }
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b);
  switch (sh.key) {
    case 'rWide': { const e = easeOut(u(T.ROOM, 9.05)); return { tx: 0.45, ty: 1.45, tz: -0.6, d: lerp(5.8, 5.3, e), yaw: 0.22, el: 0.04 }; }
    case 'rClose': { const e = u(9.05, 11.15); return { tx: 0.45, ty: 1.35, tz: 0, d: lerp(3.2, 3.0, e), yaw: 0.42, el: 0.02 }; }
    case 'rWide2': { const e = u(11.15, T.CERO); return { tx: 0.45, ty: 1.5, tz: -0.6, d: lerp(5.2, 5.6, e), yaw: 0.12, el: 0.05 }; }
    case 'hSide': return { tx: A.hip.x + 0.4, ty: A.hip.y + 0.75, tz: -0.3, d: 6.2, yaw: 0.14, el: 0.05 };
    case 'hLow': return { tx: A.hip.x + 0.2, ty: A.hip.y + 0.55, tz: 0, d: 3.6, yaw: 0.5, el: -0.1 };
    case 'hWide': { const e = u(43.55, T.WORK); return { tx: A.hip.x + 1.2, ty: A.hip.y + 1.1, tz: -0.6, d: lerp(8.5, 9.5, e), yaw: 0.2, el: 0.1 }; }
    case 'wSide': { const e = u(T.WORK, 49.05); return { tx: MAT_X + 0.1, ty: 1.75, tz: -0.4, d: lerp(5.6, 5.2, e), yaw: 0.2, el: 0.05 }; }
    case 'wClose': return { tx: MAT_X - 0.05, ty: 1.5, tz: 0, d: 4.4, yaw: 0.5, el: 0.02 };
    case 'wWide': { const e = u(53.85, T.C3); return { tx: MAT_X + 0.2, ty: 1.75, tz: -0.4, d: lerp(5.4, 6.0, e), yaw: 0.14, el: 0.07 }; }
    case 'fRun': { const e = easeOut(u(T.FINAL, T.END)); return { tx: A.hip.x + 0.9, ty: A.hip.y + 0.55, tz: -0.3, d: lerp(6.0, 7.5, e), yaw: 0.2, el: 0.04 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) { return 0.03 * pulseOn(t, EV.ganan2, 0.3) + 0.025 * pulseOn(t, EV.despues, 0.3) + 0.07 * pulseOn(t, EV.muevete, 0.45) + 0.04 * pulseOn(t, EV.final, 0.3) + (t >= T.HILL && t < T.WORK ? 0.004 : 0); }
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
  MOUNT.forEach((m, i) => { m.position.x = camera.position.x - 10 - i * 10; });
}
// ------------------------------------------------------------------ luces y ambiente
function setLights(t, set, A) {
  heroL.position.copy(A.hip).add(V3(0.5, 0.7, 0.8));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  const g = kin(t);
  moonL.intensity = 0.2; moonL.color.set('#6a7ad8');
  hemi.color.set('#5a3a90'); hemi.groundColor.set('#06040a'); hemi.intensity = 0.4;
  keyL.intensity = 0.3; keyL.color.set('#d0c0ff'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set('#ffb040'); heroL.intensity = 0.4 + 2.0 * g;
  roomKey.intensity = 0; phoneL.intensity = 0; matL.intensity = 0; dawnL.intensity = 0; sunL.intensity = 0;
  if (set === 'room') { roomKey.intensity = 30; phoneL.intensity = 3.5 + 0.8 * Math.sin(t * 9); hemi.intensity = 0.3; F('#0a0618', 0.03); }
  else if (set === 'work') { roomKey.intensity = 22; matL.intensity = 2 + 10 * smooth(prog(t, 52.0, EV.despues)); hemi.intensity = 0.35; F('#0a0618', 0.025); }
  else if (set === 'hill') { dawnL.intensity = 1.1; dawnL.color.set('#9ab0d8'); hemi.color.set('#7a8ab0'); hemi.groundColor.set('#10141c'); hemi.intensity = 0.55; moonL.intensity = 0; F('#4a5670', 0.035); }
  else if (set === 'final') { sunL.intensity = 70; dawnL.intensity = 1.8; dawnL.color.set('#ffc080'); hemi.color.set('#c89060'); hemi.groundColor.set('#201010'); hemi.intensity = 0.6; F('#8a5040', 0.014); }
  renderer.toneMappingExposure = 1.3;
}
// ------------------------------------------------------------------ partículas: lluvia, motas del celular, sudor y polvo dorado, chispas de cada grieta
function particles(t, set, A, J) {
  const cx = camera.position.x;
  const P = rainGeo.attributes.position.array, rainOn = set === 'hill';
  for (let i = 0; i < RAIN_N; i++) {
    const s = RNS[i];
    if (!rainOn) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; continue; }
    const sp = 8 + 3 * s.d, ph = ((t * sp / 9 + s.a) % 1), x = cx - 6 + s.b * 12 + ph * 1.6, y = A.hip.y + 7 - ph * 9, z = -6 + s.c * 9;
    P[i * 6] = x; P[i * 6 + 1] = y; P[i * 6 + 2] = z; P[i * 6 + 3] = x - 0.1; P[i * 6 + 4] = y - 0.34 - 0.15 * s.e; P[i * 6 + 5] = z;
  }
  rainGeo.attributes.position.needsUpdate = true; RAINL.visible = rainOn;
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i];
    if (set === 'hill' || set === 'final') { const ph = (t * 0.02 + s.a) % 1; mistPts.set(i, A.hip.x - 10 + ph * 20, hillY(A.hip.x) + 0.2 + s.b * 1.2, -4 + s.c * 4, set === 'final' ? [1, 0.75, 0.55] : [0.6, 0.66, 0.8], 0.22, 2.4 + 2 * s.d); }
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'room') { const ph = (t * (0.03 + 0.04 * s.e) + s.a) % 1; o = [-1.4 + s.b * 3.6, 0.2 + ph * 2.8, -2 + s.c * 2.4, i % 2 ? [0.4, 0.9, 1] : [1, 0.3, 0.7], 0.35 * Math.sin(Math.PI * ph), 0.004 + 0.006 * s.e]; }
    else if (set === 'work' && t >= 52) { const ph = (t * (0.08 + 0.1 * s.e) + s.a) % 1; o = [MAT_X - 1.2 + s.b * 2.4, ph * 2.6, -1.2 + s.c * 1.6, i % 2 ? [1, 0.72, 0.05] : [1, 0.2, 0.55], 0.6 * Math.sin(Math.PI * ph) * smooth(prog(t, 52, 53)), 0.006 + 0.008 * s.e]; }
    else if (set === 'final') { const ph = (t * (0.06 + 0.08 * s.e) + s.a) % 1; o = [A.hip.x - 6 + s.b * 14, hillY(A.hip.x) + ph * 5, -3 + s.c * 4, i % 2 ? [1, 0.72, 0.05] : [1, 0.45, 0.2], 0.6 * Math.sin(Math.PI * ph), 0.01 + 0.012 * s.e]; }
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const bursts = [];
  if (set === 'hill') for (const e of HILL_W.plan.FE) if (t >= e.t && t < e.t + 0.8) bursts.push([e.t, V3(e.x, e.y + 0.02, 0.05), 0.5, [1, 0.72, 0.05], [1, 0.0, 0.5]]);
  if (set === 'final') { if (t >= EV.muevete) bursts.push([EV.muevete, chest.clone(), 2.6, [1, 0.72, 0.05], [1, 0.0, 0.5]]); for (const e of FIN_W.plan.FE) if (t >= e.t && t < e.t + 0.6) bursts.push([e.t, V3(e.x, e.y + 0.02, 0.05), 0.7, [1, 0.72, 0.05], [1, 0.45, 0.1]]); }
  if (set === 'work' && t >= EV.despues) bursts.push([EV.despues, chest.clone(), 1.4, [1, 0.72, 0.05], [1, 0.0, 0.5]]);
  if (set === 'work' && t >= EV.cinco2 && t < 52) for (let k = 0; k < 4; k++) bursts.push([EV.cinco2 + k * 0.7, chest.clone().add(V3(0.05, 0.4, 0)), 0.3, [0.7, 0.85, 1], [0.9, 0.95, 1]]);
  const g = kin(t);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.1 + s.c * 1.4;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > (set === 'hill' || set === 'final' ? hillY(x) : 0) + 0.005) o = [x, y, zz, i % 2 ? b[3] : b[4], 1.2 * (1 - dt / (0.4 + 0.8 * s.d)), 0.008 + 0.014 * s.e];
    } else if (i >= 300 && i < 420 && g > 0.02 && A.alpha > 0 && !FLAT[set]) {
      const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
      o = [chest.x + Math.cos(a2) * (0.1 + 0.4 * ph), chest.y - 0.3 + s.c * 0.7 + ph * 0.6, chest.z + 0.1 + Math.sin(a2) * 0.15, i % 3 ? [1, 0.72, 0.05] : [1, 0.1, 0.55], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
    }
    if (!o) goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else goldPts.set(i, ...o);
  }
  goldPts.done();
  for (let i = 0; i < STAR_N; i++) starPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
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

// ------------------------------------------------------------------ los pósters a pantalla completa (E08)
const ST_INK = { color: PK.cream, back: '#d8cfc4', ink: PK.coal, seed: 9 };
const CARD = [130, 500, 950, 1330];                                     // zona de tarjetas centrales (los subtítulos van arriba o abajo)
const fullBg = (c) => { ctx.fillStyle = c; ctx.fillRect(-40, -40, W + 80, H + 80); };
const fig = (hip, k, pose, o = {}) => drawStick(hip, k, pose, { seed: 9 + (o.fr || 0) * 7, facing: o.f || 1, anchorHip: true, color: o.color || PK.cream, back: o.back || '#d8cfc4', ink: o.ink || PK.coal, glow: o.glow || 'none', cracks: o.cracks || 0, rim: o.rim, ik: o.ik, post: o.post || face({ ink: o.ink || PK.coal, ...(MOOD[o.mood] || {}) }) });
function stampMark(x, y, s, rot, a, txt = 'SIN GANAS') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha *= a;
  ctx.strokeStyle = PK.mag; ctx.lineWidth = 6; rrect(ctx, -70, -26, 140, 52, 6); ctx.stroke();
  ctx.fillStyle = PK.mag; ctx.font = `900 30px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 2); ctx.restore();
}
function playTile(x, y, s, c, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.fillStyle = c; rrect(ctx, -40, -28, 80, 56, 10); ctx.fill();
  ctx.fillStyle = c === PK.fire ? PK.coal : PK.cream; ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(16, 0); ctx.lineTo(-10, 14); ctx.closePath(); ctx.fill(); ctx.restore();
}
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
function poster(t, set, fr) {
  ctx.save();
  const pk = (t0, tau = 0.25) => (t >= t0 ? pulse(t, t0, tau) : 0);
  const shk = set === 'cero' ? 26 * pk(EV.cero, 0.35) + 4 : set === 'saved' ? 3 + 10 * pk(EV.cuantos2, 0.3) : set === 'ecg' ? 20 * pk(T.ECG, 0.35) + 10 * pk(EV.dedo, 0.3) : set === 'c3' || set === 'c2' || set === 'c1' ? 30 * pk(T[set.toUpperCase()], 0.3) : 2;
  ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'cal') {
    // ¿SIN MOTIVACIÓN?: el calendario con todos los días pasados sellados [ SIN GANAS ]; él se encoge de hombros
    fullBg(PK.cream);
    const x0 = 150, y0 = 560, cw = 112, ch = 80;
    ctx.fillStyle = PK.coal; ctx.fillRect(x0, y0 - 80, cw * 7, 80); ctx.fillStyle = PK.cream; ctx.font = `900 46px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ESTE MES', x0 + cw * 3.5, y0 - 38);
    ctx.strokeStyle = PK.coal; ctx.lineWidth = 3;
    const today = 18;
    for (let d = 0; d < 28; d++) { const cx = x0 + (d % 7) * cw, cy = y0 + Math.floor(d / 7) * ch; ctx.strokeRect(cx, cy, cw, ch); ctx.fillStyle = d === today ? PK.mag : PK.coal; ctx.font = `800 26px ${SANS}`; ctx.textAlign = 'left'; ctx.fillText(String(d + 1), cx + 8, cy + 22);
      if (d < today) { const t0 = 0.15 + 0.09 * d; if (t >= t0) { const e = 1 + 0.6 * (1 - easeOut(prog(t, t0, t0 + 0.1))); stampMark(cx + cw / 2, cy + ch / 2 + 8, 0.72 * e, (d % 3 - 1) * 0.12, 1); } } }
    if (t >= EV.ayer) { const cx = x0 + (today - 1) % 7 * cw, cy = y0 + Math.floor((today - 1) / 7) * ch; halo(cx + cw / 2, cy + ch / 2, 120, '255,0,127', 0.4 * pulse(t, EV.ayer, 0.6)); }
    const sh = smooth(prog(t, EV.sorpresa - 0.3, EV.sorpresa)), p = mix(breathe(PS.stand, t, 0.8), PS.shrug, sh), k = 1.2, hip = [830, 1340 - supportDepth(p) / MPU * k];
    const J = fig(hip, k, p, { mood: 'tired', fr }); stickHead(J);
    ctx.fillStyle = PK.coal; ctx.fillRect(560, 1342, 380, 5);
    RESERVED.push([130, 470, 950, 1345]);
  } else if (set === 'cero') {
    // ¡CERO HECHO!: póster fucsia, cubeta de palomitas de ENTRETENIMIENTO y el contador congelado
    fullBg(PK.mag);
    ctx.save(); ctx.translate(540, 960); ctx.rotate(-0.18); ctx.font = `900 110px ${SANS}`; ctx.fillStyle = 'rgba(120,0,60,0.45)'; ctx.textAlign = 'left';
    for (let k = -9; k <= 9; k++) ctx.fillText('0 HECHO · 0 HECHO · 0 HECHO', -1500 + ((k * 260 + t * 90) % 520), k * 120); ctx.restore();
    const cx = 540, by = 1240, pop = 1 + 0.25 * pk(EV.cero, 0.3);
    ctx.save(); ctx.translate(cx, by); ctx.scale(pop, pop);
    // palomitas que saltan
    for (let k = 0; k < 22; k++) { const r = mulberry32(k * 7 + 1), ph = (t * (0.8 + r()) + r()) % 1, x = (r() - 0.5) * 300, y = -440 - 220 * Math.sin(Math.PI * ph) - r() * 40; ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.arc(x, y, 22 + 8 * r(), 0, 7); ctx.arc(x + 14, y - 8, 16, 0, 7); ctx.fill(); }
    ctx.fillStyle = PK.cream; for (let k = 0; k < 14; k++) { ctx.beginPath(); ctx.arc(-170 + k * 26, -430 + 10 * Math.sin(k), 30, 0, 7); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-190, -420); ctx.lineTo(190, -420); ctx.lineTo(140, 0); ctx.lineTo(-140, 0); ctx.closePath(); ctx.fillStyle = PK.cream; ctx.fill();
    ctx.save(); ctx.clip(); for (let k = -4; k <= 4; k += 2) { ctx.fillStyle = PK.coal; ctx.fillRect(k * 48 - 24, -440, 48, 460); } ctx.restore();
    ctx.lineWidth = 8; ctx.strokeStyle = PK.coal; ctx.stroke();
    ctx.fillStyle = PK.fire; ctx.fillRect(-230, -250, 460, 96); ctx.fillStyle = PK.coal; ctx.font = `900 54px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ENTRETENIMIENTO', 0, -200);
    ctx.restore();
    RESERVED.push([120, 560, 960, 1340]);
  } else if (set === 'saved') {
    // los «Guardados»: los videos caen al platillo; el contador vuela a 147; APLICADOS: 0 no pesa nada
    fullBg(PK.coal); halo(540, 900, 600, '255,0,127', 0.14);
    const n = t < EV.guardaste ? 0 : t < EV.veinte ? Math.round(20 * prog(t, EV.guardaste, EV.veinte)) : t < EV.cincuenta ? Math.round(lerp(20, 50, prog(t, EV.veinte, EV.cincuenta))) : Math.round(lerp(50, 147, easeIn(prog(t, EV.cincuenta, EV.cuantos2 - 0.1))));
    const tilt = 0.24 * clamp(n / 147) * (t >= EV.aplicaste ? 1.15 : 1) + 0.03 * Math.sin(t * 3);
    const px = 540, py = 880, arm = 250;
    // contador
    ctx.save(); ctx.translate(540, 600); const pp2 = 1 + 0.2 * pk(EV.cuantos2 - 0.1, 0.25); ctx.scale(pp2, pp2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 150px ${SANS}`; ctx.letterSpacing = '-5px'; ctx.fillStyle = PK.fire; ctx.fillText(String(n), 0, 0); ctx.font = `900 46px ${SANS}`; ctx.letterSpacing = '4px'; ctx.fillStyle = PK.cream; ctx.fillText('GUARDADOS', 0, 100); ctx.restore();
    // balanza
    ctx.strokeStyle = PK.cream; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, 1300); ctx.moveTo(px - 160, 1300); ctx.lineTo(px + 160, 1300); ctx.stroke();
    const L = [px - arm * Math.cos(tilt), py + arm * Math.sin(tilt)], R = [px + arm * Math.cos(tilt), py - arm * Math.sin(tilt)];
    ctx.beginPath(); ctx.moveTo(...L); ctx.lineTo(...R); ctx.stroke(); ctx.fillStyle = PK.fire; ctx.beginPath(); ctx.arc(px, py, 18, 0, 7); ctx.fill();
    const pan = (P, w, c) => { ctx.strokeStyle = PK.cream; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(P[0], P[1]); ctx.lineTo(P[0] - w, P[1] + 150); ctx.moveTo(P[0], P[1]); ctx.lineTo(P[0] + w, P[1] + 150); ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(P[0], P[1] + 156, w + 20, 22, 0, 0, 7); ctx.fill(); };
    pan(L, 130, PK.mag); pan(R, 110, '#3a3a48');
    // fichas apiladas en el platillo izquierdo + las que caen
    const C = [PK.mag, PK.fire, PK.cyan], shown = Math.min(n, 24);
    for (let k = 0; k < shown; k++) { const row = Math.floor(k / 4), col_ = k % 4; playTile(L[0] - 90 + col_ * 58 + (row % 2) * 18, L[1] + 125 - row * 30, 0.65, C[k % 3], (k % 5 - 2) * 0.08); }
    if (n > 0 && n < 147) for (let k = 0; k < 5; k++) { const ph = (t * 2.2 + k / 5) % 1; playTile(L[0] - 60 + k * 30, 700 + ph * (L[1] - 600), 0.7, C[k % 3], ph * 3); }
    if (t >= EV.cuantos2 - 0.2) { const a = smooth(prog(t, EV.cuantos2 - 0.2, EV.cuantos2 + 0.1)); ctx.save(); ctx.globalAlpha = a; ctx.translate(R[0], R[1] + 230); ctx.textAlign = 'center'; ctx.font = `900 40px ${SANS}`; ctx.fillStyle = PK.cream; ctx.fillText('APLICADOS:', 0, 0); ctx.font = `900 120px ${SANS}`; ctx.fillStyle = PK.mag; ctx.fillText('0', 0, 110); ctx.restore(); }
    RESERVED.push([130, 480, 950, 1370]);
  } else if (set === 'exacto') {
    // EXACTO.: negro seco; la mirada fija del stickman, quieta
    fullBg(PK.coal);
    const cx = 540, cy = 1000, R = 260;
    ctx.fillStyle = PK.cream; ctx.strokeStyle = PK.cream; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    ctx.fillStyle = PK.coal; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * 90, cy - 30, 26, 0, 7); ctx.fill(); ctx.fillRect(cx + s * 90 - 60, cy - 100, 120, 14); }
    ctx.fillRect(cx - 70, cy + 120, 140, 12);
    RESERVED.push([200, 700, 880, 1300]);
  } else if (set === 'ecg') {
    // LA MOTIVACIÓN ES UNA DROGA BARATA: el pulso sube a SUBIDÓN y cae a 0 PASOS; él corre en la caminadora sin moverse
    fullBg(PK.fire);
    const gy = 860, x0 = 130, x1 = 950, head = clamp(prog(t, T.ECG, EV.dedo + 0.4));
    const ecgY = (u) => { const tt = lerp(T.ECG, EV.dedo + 0.4, u); if (tt > EV.dedo) return gy; const amp = 60 + 260 * smooth(prog(tt, EV.droga, EV.subidon)) * (1 - smooth(prog(tt, EV.avanzaste, EV.dedo))); const ph = (tt * 2.4) % 1; return gy - (ph < 0.1 ? amp * Math.sin(ph / 0.1 * Math.PI) : ph < 0.16 ? -amp * 0.3 * Math.sin((ph - 0.1) / 0.06 * Math.PI) : 0); };
    ctx.strokeStyle = 'rgba(8,8,14,0.15)'; ctx.lineWidth = 2; for (let y = 560; y < 1180; y += 40) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); } for (let x = x0; x <= x1; x += 40) { ctx.beginPath(); ctx.moveTo(x, 560); ctx.lineTo(x, 1180); ctx.stroke(); }
    ctx.strokeStyle = t >= EV.subidon && t < EV.avanzaste ? PK.mag : PK.coal; ctx.lineWidth = 10; ctx.lineJoin = 'round'; ctx.beginPath();
    const N = 240; for (let i = 0; i <= N * head; i++) { const u = i / N, x = lerp(x0, x1, u), y = ecgY(u); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    if (t >= EV.subidon && t < EV.dedo) { ctx.save(); ctx.translate(lerp(x0, x1, clamp(prog(EV.subidon, T.ECG, EV.dedo + 0.4))) + 40, 600); ctx.rotate(-0.06); ctx.fillStyle = PK.mag; ctx.fillRect(-10, -50, 330, 80); ctx.fillStyle = PK.cream; ctx.font = `900 60px ${SANS}`; ctx.textAlign = 'left'; ctx.fillText('SUBIDÓN', 4, 12); ctx.restore(); }
    if (t >= EV.dedo) { const e = 1 + 0.4 * (1 - easeOut(prog(t, EV.dedo, EV.dedo + 0.15))); ctx.save(); ctx.translate(700, gy - 90); ctx.scale(e, e); ctx.fillStyle = PK.coal; ctx.fillRect(-170, -60, 340, 100); ctx.fillStyle = PK.fire; ctx.font = `900 64px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('0 PASOS', 0, -8); ctx.restore(); }
    // la caminadora
    const ty = 1290; ctx.fillStyle = PK.coal; ctx.fillRect(250, ty, 560, 30); ctx.fillRect(760, ty - 220, 18, 230); ctx.fillRect(700, ty - 230, 120, 22);
    ctx.fillStyle = PK.fire; for (let k = 0; k < 12; k++) { const x = 250 + ((k * 50 - t * 420) % 560 + 560) % 560; ctx.fillRect(x, ty + 10, 22, 8); }
    const ph = t * 7, p = { ...PS.runB, lean: 16, ua_l: 50 * Math.sin(ph), ua_r: -50 * Math.sin(ph), fa_l: 90, fa_r: 90, th_l: 40 * Math.sin(ph), sh_l: -50 - 30 * Math.cos(ph), th_r: -40 * Math.sin(ph), sh_r: -50 + 30 * Math.cos(ph) }, k = 1.4;
    const J = fig([520, ty - supportDepth(p) / MPU * k - 4 - 8 * Math.abs(Math.sin(ph))], k, p, { mood: t >= EV.dedo ? 'tired' : 'excited', fr }); stickHead(J);
    RESERVED.push([130, 540, 950, 1340]);
  } else if (set === 'c3' || set === 'c2' || set === 'c1') {
    // 3 · 2 · 1: pantallas gigantes fucsia, cian y amarillo ácido
    const [bg, fg, txt] = set === 'c3' ? [PK.mag, PK.cream, '3'] : set === 'c2' ? [PK.cyan, PK.coal, '2'] : [PK.fire, PK.coal, '1'];
    fullBg(bg); const t0 = T[set.toUpperCase()], e = 1 + 0.5 * (1 - easeOut(prog(t, t0, t0 + 0.14)));
    ctx.save(); ctx.translate(540, 1000); ctx.scale(e, e); ctx.rotate(set === 'c2' ? 0.04 : -0.04); ctx.font = `900 1100px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(8,8,14,0.25)'; ctx.fillText(txt, 22, 22); ctx.fillStyle = fg; ctx.fillText(txt, 0, 0); ctx.restore();
    RESERVED.push([90, 190, 990, 1620]);
  }
  ctx.restore();
  grain(set === 'exacto' ? 0.5 : 1);
}
// overlays sobre el 3D: el marcador congelado [ HECHO: 0 ] en el cuarto, el temporizador 05:00 de la regla, el remate final
function overlays(t, set, fr) {
  if (set === 'room' && t >= EV.mirate && !(t >= 9.05 && t < 11.15)) {
    const pop = 1 + 0.3 * (1 - easeOut(prog(t, EV.mirate, EV.mirate + 0.15)));
    ctx.save(); ctx.translate(540, 640); ctx.scale(pop, pop); ctx.rotate(-0.02); ctx.fillStyle = 'rgba(8,8,14,0.82)'; ctx.fillRect(-250, -64, 500, 128); ctx.strokeStyle = PK.fire; ctx.lineWidth = 6; ctx.strokeRect(-250, -64, 500, 128);
    ctx.font = `900 82px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.fire; ctx.fillText('[ HECHO: 0 ]', 0, 6); ctx.restore();
    return [270, 560, 810, 720];
  }
  if (set === 'work') {
    const el = Math.max(0, t - EV.regla), rem = Math.max(0, 300 - Math.floor(el)), mm = String(Math.floor(rem / 60)).padStart(2, '0'), ss = String(rem % 60).padStart(2, '0');
    const pop = 1 + 0.3 * (1 - easeOut(prog(t, EV.regla, EV.regla + 0.15))), gold = smooth(prog(t, 52.0, 52.4));
    ctx.save(); ctx.translate(540, 600); ctx.scale(pop, pop); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = gold > 0.5 ? PK.gold : PK.cyan; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, 0, 130, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (rem / 300)); ctx.stroke();
    ctx.font = `900 92px ${SANS}`; ctx.letterSpacing = '-2px'; ctx.fillStyle = PK.fire; ctx.fillText(`${mm}:${ss}`, 0, 4); ctx.restore();
    let lab = null, lc = PK.mag, lt = 0;
    if (t >= EV.despues - 0.1) { lab = 'ACCIÓN → GANAS'; lc = PK.gold; lt = EV.despues - 0.1; } else if (t >= EV.horrible) { lab = 'HORRIBLE'; lt = EV.horrible; }
    if (lab) { const e = 1 + 0.35 * (1 - easeOut(prog(t, lt, lt + 0.12))); ctx.save(); ctx.translate(540, 790); ctx.scale(e, e); ctx.rotate(-0.03); ctx.font = `900 64px ${SANS}`; const w = ctx.measureText(lab).width + 50; ctx.fillStyle = lc; ctx.fillRect(-w / 2, -46, w, 92); ctx.fillStyle = PK.coal; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 0, 4); ctx.restore(); }
    return [240, 440, 840, lab ? 850 : 750];
  }
  if (set === 'final' && t >= EV.muevete) return [110, 200, 970, 600];
  return null;
}
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { cal: 'cream', cero: 'mag', saved: 'black', exacto: 'black', ecg: 'yel' };
function bgOf(set, t) { return BG_OF[set] || 'dark'; }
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
  if (bg === 'cream') return { base: PK.coal, mag: PK.mag, cyan: '#0090A8', fire: PK.coal, hl: true, serif: PK.mag, shadow: null };
  if (bg === 'lime') return { base: PK.coal, mag: PK.mag, cyan: PK.violet, fire: PK.mag, shadow: null };
  if (bg === 'magY') return { base: PK.fire, mag: PK.coal, cyan: PK.cream, fire: PK.fire, shadow: 'rgba(7,8,13,0.35)' };
  if (bg === 'yel') return { base: PK.coal, mag: PK.mag, cyan: PK.coal, fire: PK.mag, serif: PK.mag, shadow: null };
  if (bg === 'fire') return { base: PK.coal, mag: PK.mag, cyan: PK.cyan, fire: PK.mag, shadow: null };
  if (bg === 'fireOld') return { base: PK.cream, mag: PK.coal, cyan: PK.coal, fire: PK.coal, shadow: 'rgba(7,8,13,0.3)' };
  return { base: PK.cream, mag: PK.mag, cyan: PK.cyan, fire: PK.fire, shadow: 'rgba(7,8,13,0.9)' };
}
let LAST_SUB = null;
function layoutSub(b) {
  const P = parseSub(b.text), maxW = W - SAFE.left - SAFE.right - 40;
  const one = !P.serif && P.words.length === 1, size = P.serif ? 96 : one ? (/MOTIVACIÓN|GUARDASTE|APLICASTE|AVANZASTE|ABURRIDOS|DISCIPLINA|SÍGUEME/.test(b.text) ? 160 : 190) : 118;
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
  if (set === 'c3' || set === 'c2' || set === 'c1') return null;
  const idx = SUBS.findIndex((s) => t >= s.t0 && t < s.t1); if (idx < 0) return null;
  const b = SUBS[idx];
  const L = layoutSub(b), bg = bgOf(set, t), C = subColors(bg);
  const sh = shotAt(t).i, prefs = set === 'final' ? ['bottom', 'low', 'top'] : set === 'work' ? ['top', 'bottom', 'low'] : FLAT[set] ? (idx % 2 ? ['bottom', 'top'] : ['top', 'bottom']) : sh % 2 ? ['bottom', 'top', 'low', 'upper'] : ['top', 'bottom', 'upper', 'low'];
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
// ------------------------------------------------------------------ el cierre: REGLA DE 5 MINUTOS / ¡MUÉVETE HOY! (estalla con el ¡MUÉVETE!)
function finalTitle(t, fr) {
  const t0 = EV.muevete; if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 330); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 150px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s = Math.min(1, 830 / ctx.measureText('REGLA DE 5 MINUTOS').width); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillText('REGLA DE 5 MINUTOS', 8, 8); ctx.fillStyle = PK.cream; ctx.fillText('REGLA DE 5 MINUTOS', 0, 0);
  ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 500); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.mag; ctx.fillRect(-415, -72, 830, 144);
  ctx.font = `900 110px ${SANS}`; ctx.letterSpacing = '-1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 790 / ctx.measureText('¡MUÉVETE HOY!').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.fire; ctx.fillText('¡MUÉVETE HOY!', 0, 6);
  ctx.restore();
}
// el celular en la mano (2D sobre la mano proyectada): pantalla fucsia/cian que parpadea con el scroll
function drawPhone2D(P) {
  const p = S(P.p), q = S(P.p.clone().add(V3(0, 0.16, 0))), hh = Math.max(40, Math.abs(p[1] - q[1])); if (p[2] >= 1) return;
  halo(p[0], p[1], hh * 2.4, '0,229,255', 0.5);
  ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(P.rot); ctx.fillStyle = PK.coal; ctx.strokeStyle = PK.cream; ctx.lineWidth = hh * 0.06; rrect(ctx, -hh * 0.27, -hh * 0.5, hh * 0.54, hh, hh * 0.08); ctx.fill(); ctx.stroke();
  const gr = ctx.createLinearGradient(0, -hh * 0.45, 0, hh * 0.45); gr.addColorStop(0, '#FF007F'); gr.addColorStop(1, '#00E5FF'); ctx.fillStyle = gr; rrect(ctx, -hh * 0.22, -hh * 0.44, hh * 0.44, hh * 0.86, hh * 0.05); ctx.fill();
  ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.moveTo(-hh * 0.06, -hh * 0.1); ctx.lineTo(hh * 0.1, 0); ctx.lineTo(-hh * 0.06, hh * 0.1); ctx.closePath(); ctx.fill(); ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { room: '#f6eeff', hill: '#eaf0ff', work: '#fff6f2', final: '#fff4e2' };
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
    if (set === 'room' && PH2D) { const p = S(PH2D.p); if (p[2] < 1) hl.push([p[0], p[1], 300, '0,229,255', 0.4]); }
    if (set === 'final') { const p = S(V3(150, 9, -30)); hl.push([Math.min(W + 100, p[0]), p[1], 900, '255,183,3', 0.25 + 0.5 * (t >= EV.muevete ? smooth(prog(t, EV.muevete, EV.muevete + 1)) : 0)]); }
    if (set === 'work' && t >= 52) { const p = S(A.hip); hl.push([p[0], p[1], 520, '255,183,3', 0.35 * smooth(prog(t, 52, EV.despues))]); }
    for (const h of hl) halo(...h);
    if (PH2D) drawPhone2D(PH2D);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set] || '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    vignette(0.55);
    grain(0.35);
  }
  // destellos: flash crema de 3 cuadros con la primera llamarada; flash lima en la onda expansiva
  for (const [tt, c] of [[EV.cero, '255,0,127'], [T.ECG, '245,255,0'], [EV.tres, '255,0,127'], [EV.dos2, '0,229,255'], [EV.uno, '245,255,0'], [EV.muevete, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr); if (o) RESERVED.push(o); }
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return null; };
  const bdg = (txt, rot, cr, t0, sc = 1) => { const y = bY(60); if (y) RESERVED.push(badge(txt, 540, y, rot, cr, t0, t, fr, sc)); };
  if (set === 'hill' && t >= EV.nadie && t < EV.ganan2) bdg('[ GANAS: 0 ]', -0.03, true, EV.nadie);
  if (set === 'saved' && t >= EV.exacto - 0.6) bdg('[ 147 = 0 ]', 0.02, false, EV.cuantos2);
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
