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

// ------------------------------------------------------------------ paleta T5 punk (E09: carbón, azul cobalto eléctrico, naranja peligro, lima neón, crema, oro kintsugi)
// claves de color del póster: mag = naranja peligro, fire = lima neón, cyan = azul cobalto; gold = oro
const PK = { coal: '#08090E', mag: '#FF5500', fire: '#B8FF00', cyan: '#1B5CFF', violet: '#FF5500', cream: '#F4EFEA', gold: '#FFC300', yellow: '#B8FF00' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const DESK_X0 = 0.9, DESK_X1 = 2.3, DESK_TOP = 0.76, WALL_Z = -2.4;                    // oficina
const TRK_X = 60, STAIR_X = 120, RING_X = 180, RING_H = 0.62;
const ST_RISE = 0.28, ST_RUN = 0.62, ST_N = 14;
// altura del suelo en la escalera (cada peldaño es plano; el 1 es chueco y bajo)
const stairY = (x) => { const k = Math.floor((x - STAIR_X) / ST_RUN); return k < 0 ? 0 : Math.min(ST_N, k + 1) * ST_RISE; };
// ------------------------------------------------------------------ 3d. la oficina cobalto: pizarra de flechas y post-its, escritorio con la hoja en blanco, calendario de 6 MESES
const OFF_G = new THREE.Group(); scene.add(OFF_G);
const WINS = [];
let PAPER_WALL = null, WALL_CRACK = null;
const boardTex = (() => { const [c, g] = canvas(1024, 512), r = mulberry32(21); g.fillStyle = '#eef2f8'; g.fillRect(0, 0, 1024, 512);
  g.lineCap = 'round';
  for (let k = 0; k < 26; k++) { g.strokeStyle = ['#1B5CFF', '#FF5500', '#08090E', '#2a8a2a'][k % 4]; g.lineWidth = 4 + r() * 3; g.beginPath(); let x = r() * 1024, y = r() * 512; g.moveTo(x, y); for (let s = 0; s < 3; s++) { x += (r() - 0.5) * 400; y += (r() - 0.5) * 260; g.quadraticCurveTo(x + (r() - 0.5) * 200, y + (r() - 0.5) * 200, x, y); } g.stroke();
    const a = Math.atan2(r() - 0.5, r() - 0.5); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 20 * Math.cos(a - 0.5), y - 20 * Math.sin(a - 0.5)); g.moveTo(x, y); g.lineTo(x - 20 * Math.cos(a + 0.5), y - 20 * Math.sin(a + 0.5)); g.stroke(); }
  for (let k = 0; k < 30; k++) { g.save(); g.translate(40 + r() * 940, 30 + r() * 440); g.rotate((r() - 0.5) * 0.4); g.fillStyle = ['#FFE04A', '#FF5500', '#B8FF00', '#6ac8ff', '#ff7ac0'][k % 5]; g.fillRect(-34, -34, 68, 68); g.fillStyle = 'rgba(8,9,14,0.6)'; for (let l = 0; l < 3; l++) g.fillRect(-24, -18 + l * 14, 30 + r() * 18, 4); g.restore(); }
  g.fillStyle = '#08090E'; g.font = '900 52px sans-serif'; g.fillText('PLAN MAESTRO v14', 300, 60); g.fillText('???', 820, 460);
  return cvTex(c); })();
const tutTex = (n) => labelTex([{ t: '▶', size: 120, y: 110, c: '#F4EFEA' }, { t: `TUTORIAL #${n}`, size: 40, y: 220, c: '#F4EFEA' }], 384, 256, { bg: '#1B5CFF' });
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 10), stdM('#ffffff', { map: tiled(T_WOOD, 6, 4), color: col('#2a3040'), roughness: 0.5 })); floor.rotation.x = -Math.PI / 2; floor.position.set(1, 0, -0.5); OFF_G.add(floor);
  const wallM = stdM('#ffffff', { map: tiled(T_WALL, 5, 2), color: col('#14245a') });
  box(OFF_G, wallM, -7, 8, 0, 4.2, WALL_Z - 0.2, WALL_Z); box(OFF_G, wallM, -3.8, -3.6, 0, 4.2, WALL_Z, 3);
  box(OFF_G, stdM('#0a1030'), -7, 8, 0, 0.1, WALL_Z, WALL_Z + 0.03);
  // la pizarra gigante con marco de aluminio
  const brd = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), stdM('#ffffff', { map: boardTex, roughness: 0.4, metalness: 0 })); brd.position.set(-0.4, 1.95, WALL_Z + 0.03); OFF_G.add(brd);
  const al = stdM('#b8bcc8', { metalness: 0.8, roughness: 0.3 }); box(OFF_G, al, -2.15, 1.35, 1.06, 1.12, WALL_Z, WALL_Z + 0.12); box(OFF_G, al, -2.15, 1.35, 2.8, 2.86, WALL_Z, WALL_Z + 0.06);
  // calendario de colores bonitos: 6 MESES
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), stdM('#ffffff', { map: labelTex([{ t: '6', size: 230, y: 190, c: '#FF5500' }, { t: 'MESES', size: 80, y: 360, c: '#08090E' }], 320, 400, { bg: '#F4EFEA' }), roughness: 0.9, metalness: 0 })); cal.position.set(2.4, 2.0, WALL_Z + 0.02); OFF_G.add(cal);
  box(OFF_G, stdM('#FF5500'), 2.0, 2.8, 2.5, 2.58, WALL_Z + 0.01, WALL_Z + 0.03);
  // ventana con la ciudad
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.1), basic(col('#9ab8ff'), { map: T_CITY })); win.position.set(4.1, 1.95, WALL_Z + 0.01); OFF_G.add(win);
  const fr = stdM('#0c0f14', { roughness: 0.5 }); box(OFF_G, fr, 3.4, 4.8, 1.36, 1.42, WALL_Z, WALL_Z + 0.14); box(OFF_G, fr, 3.4, 4.8, 2.48, 2.54, WALL_Z, WALL_Z + 0.06); box(OFF_G, fr, 4.07, 4.13, 1.4, 2.5, WALL_Z, WALL_Z + 0.06);
  // escritorio: hoja en blanco, portátil con un tutorial, taza, libretas nuevas apiladas sin abrir
  box(OFF_G, woodM, DESK_X0, DESK_X1, DESK_TOP - 0.05, DESK_TOP, -1.2, -0.35);
  for (const x of [DESK_X0 + 0.05, DESK_X1 - 0.05]) box(OFF_G, metalM, x - 0.03, x + 0.03, 0, DESK_TOP - 0.05, -1.15, -0.4);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.42), stdM('#ffffff', { roughness: 0.9, metalness: 0 })); sheet.rotation.set(-Math.PI / 2, 0, 0.15); sheet.position.set(DESK_X0 + 0.45, DESK_TOP + 0.003, -0.6); OFF_G.add(sheet);
  box(OFF_G, stdM('#1a1c22', { metalness: 0.6 }), DESK_X0 + 0.8, DESK_X0 + 1.25, DESK_TOP, DESK_TOP + 0.02, -1.05, -0.75);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.3), basic(col('#ffffff'), { map: tutTex(41) })); scr.position.set(DESK_X0 + 1.02, DESK_TOP + 0.17, -1.06); scr.rotation.x = -0.12; OFF_G.add(scr); glowSprite(OFF_G, DESK_X0 + 1.02, DESK_TOP + 0.2, -0.95, 1.0, '#1B5CFF', 0.4);
  const nb = ['#FF5500', '#B8FF00', '#1B5CFF', '#F4EFEA', '#ff7ac0'];
  for (let k = 0; k < 6; k++) box(OFF_G, stdM(nb[k % 5], { roughness: 0.8 }), DESK_X1 - 0.42 + (k % 2) * 0.02, DESK_X1 - 0.12, DESK_TOP + k * 0.035, DESK_TOP + k * 0.035 + 0.03, -1.0, -0.8);
  cyl(OFF_G, stdM('#F4EFEA'), DESK_X0 + 0.2, DESK_TOP, DESK_TOP + 0.1, -0.9, 0.04, 0.045, 14);
  // silla de oficina, planta y estante de carpetas
  box(OFF_G, stdM('#20242e'), DESK_X0 + 0.3, DESK_X0 + 0.75, 0.45, 0.52, -0.25, 0.2); box(OFF_G, stdM('#20242e'), DESK_X0 + 0.3, DESK_X0 + 0.35, 0.52, 1.05, -0.25, 0.2); cyl(OFF_G, metalM, DESK_X0 + 0.52, 0.05, 0.45, -0.02, 0.03, 0.03, 8);
  cyl(OFF_G, stdM('#c86a40'), -2.8, 0, 0.4, -1.8, 0.18, 0.22, 14); for (let k = 0; k < 7; k++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.7, 5), stdM('#2a7a3a')); l.position.set(-2.8 + Math.cos(k) * 0.1, 0.7, -1.8 + Math.sin(k) * 0.1); l.rotation.set(Math.sin(k) * 0.4, 0, Math.cos(k) * 0.4); OFF_G.add(l); }
  for (let s = 0; s < 3; s++) { box(OFF_G, darkWood, 5.2, 6.8, 0.6 + s * 0.6, 0.64 + s * 0.6, WALL_Z, WALL_Z + 0.35); for (let k = 0; k < 9; k++) box(OFF_G, stdM(nb[(k + s) % 5]), 5.25 + k * 0.17, 5.38 + k * 0.17, 0.64 + s * 0.6, 0.98 + s * 0.6, WALL_Z + 0.04, WALL_Z + 0.3); }
  // fluorescentes cobalto
  for (const x of [-1.5, 1.5, 4.5]) { box(OFF_G, new THREE.MeshBasicMaterial({ color: col('#bcd0ff'), toneMapped: false }), x - 0.8, x + 0.8, 3.6, 3.64, -1.2, -0.9); glowSprite(OFF_G, x, 3.5, -1.0, 2.4, '#6a90ff', 0.35); }
  // la pared de papel crema donde se esconde: «Estoy investigando...»
  PAPER_WALL = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.05), stdM('#ffffff', { map: labelTex([{ t: '«Estoy', size: 120, y: 170, c: '#08090E', wt: 700 }, { t: 'investigando...»', size: 110, y: 330, c: '#08090E', wt: 700 }], 1024, 492, { bg: '#F4EFEA' }), roughness: 0.95, metalness: 0, side: THREE.DoubleSide }));
  PAPER_WALL.position.set(0.15, 0.525, 0.45); OFF_G.add(PAPER_WALL);
  for (const x of [-1.15, 1.45]) box(OFF_G, stdM('#3a3022'), x - 0.03, x + 0.03, 0, 1.1, 0.42, 0.48);
  WALL_CRACK = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.05), new THREE.MeshBasicMaterial({ map: (() => { const [c, g] = canvas(128, 512); g.strokeStyle = '#FF5500'; g.lineWidth = 12; g.lineJoin = 'round'; g.beginPath(); let x = 64; g.moveTo(x, 0); for (let y = 40; y <= 512; y += 40) { x = 64 + (y / 40 % 2 ? 30 : -30); g.lineTo(x, y); } g.stroke(); return cvTex(c); })(), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  WALL_CRACK.position.set(0.15, 0.525, 0.47); OFF_G.add(WALL_CRACK);
  // diez ventanas de tutoriales flotando alrededor (se cierran de golpe)
  for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), new THREE.MeshBasicMaterial({ map: tutTex(31 + k), transparent: true, toneMapped: false, side: THREE.DoubleSide })); m.renderOrder = 6; OFF_G.add(m); WINS.push(m); }
}
const offKey = new THREE.SpotLight(col('#8ab0ff'), 0, 10, 0.7, 0.6, 1.2); offKey.position.set(0.4, 3.8, 2.0); offKey.target.position.set(0.6, 0.8, -0.5); OFF_G.add(offKey, offKey.target);
const offFill = plight(OFF_G, '#FF5500', 0, 5, 2.5, 1.6, 1.2);
// ------------------------------------------------------------------ 3d. la pista industrial: hormigón, vigas de acero, lámparas de sodio, contenedores
const TRK_G = new THREE.Group(); scene.add(TRK_G);
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(90, 24), stdM('#ffffff', { map: tiled(T_STONE, 40, 10), color: col('#4a4e58'), roughness: 0.7 })); fl.rotation.x = -Math.PI / 2; fl.position.set(TRK_X + 30, 0, -6); TRK_G.add(fl);
  const lineM = new THREE.MeshBasicMaterial({ color: col('#B8FF00'), toneMapped: false });
  for (const z of [0.7, -0.7]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(80, 0.06), lineM); l.rotation.x = -Math.PI / 2; l.position.set(TRK_X + 35, 0.004, z); TRK_G.add(l); }
  for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), basic(col('#ffffff'), { map: labelTex([{ t: `${k * 5}m`, size: 90, y: 128, c: '#B8FF00' }], 256, 256), transparent: true })); m.rotation.x = -Math.PI / 2; m.position.set(TRK_X + k * 5, 0.005, 1.0); TRK_G.add(m); }
  const steel = stdM('#3a3e48', { metalness: 0.8, roughness: 0.35 });
  for (let x = TRK_X - 6; x < TRK_X + 80; x += 6) { box(TRK_G, steel, x - 0.15, x + 0.15, 0, 7, -5.2, -4.9); box(TRK_G, steel, x - 0.15, x + 0.15, 6.7, 7.0, -5.2, 3); }
  box(TRK_G, steel, TRK_X - 6, TRK_X + 80, 6.4, 6.7, -5.2, -4.9);
  for (let x = TRK_X - 3; x < TRK_X + 80; x += 6) { const L = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.3), new THREE.MeshBasicMaterial({ color: col('#ffb060'), toneMapped: false })); L.position.set(x, 6.3, -1.5); TRK_G.add(L); glowSprite(TRK_G, x, 6.1, -1.4, 3.2, '#ff9a40', 0.45); }
  const cc = ['#FF5500', '#1B5CFF', '#4a5058', '#B8FF00'], r = mulberry32(5);
  for (let k = 0; k < 14; k++) { const x = TRK_X - 4 + k * 6 + r() * 2, h = 2.4; box(TRK_G, stdM(cc[k % 4], { roughness: 0.6, metalness: 0.4 }), x, x + 4.2, 0, h, -4.6, -2.4); if (k % 3 === 0) box(TRK_G, stdM(cc[(k + 1) % 4], { roughness: 0.6, metalness: 0.4 }), x + 0.3, x + 4.0, h, h * 2, -4.6, -2.4); }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.8), basic(col('#ffffff'), { map: labelTex([{ t: 'PUBLICA · FALLA · REPITE', size: 64, y: 82, c: '#08090E' }], 1024, 160, { bg: '#B8FF00' }) })); sign.position.set(TRK_X + 10, 4.6, -4.85); TRK_G.add(sign);
}
const trkL = new THREE.DirectionalLight(col('#ffc890'), 0); trkL.position.set(TRK_X + 20, 12, 8); scene.add(trkL);
// ------------------------------------------------------------------ 3d. la escalera monumental: peldaño 1 tosco y humeante, #10 → #50 → #100 brillando
const STAIR_G = new THREE.Group(); scene.add(STAIR_G);
const STEP_GLOW = [];
{
  const base = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), stdM('#14161e', { roughness: 0.9 })); base.rotation.x = -Math.PI / 2; base.position.set(STAIR_X + 5, 0, -6); STAIR_G.add(base);
  const lab = [[1, '#1', '#FF5500'], [5, '#10', '#B8FF00'], [9, '#50', '#B8FF00'], [13, '#100', '#FFC300']];
  for (let k = 0; k < ST_N; k++) {
    const x0 = STAIR_X + k * ST_RUN, y1 = (k + 1) * ST_RISE;
    if (k === 0) { const m = box(STAIR_G, stdM('#5a4434', { roughness: 1 }), x0 + 0.02, x0 + ST_RUN, 0, y1, -1.0, 1.0); m.rotation.z = 0.04; m.rotation.y = 0.05; }
    else { const g = clamp((k - 3) / 10); box(STAIR_G, stdM(lerpHex('#2a3046', '#d8b040', g), { roughness: 0.5 - 0.3 * g, metalness: 0.2 + 0.6 * g, emissive: col('#ffb000'), emissiveIntensity: 0.25 * g * g }), x0, x0 + ST_RUN, 0, y1, -1.0, 1.0); }
    const ed = new THREE.Mesh(new THREE.BoxGeometry(ST_RUN, 0.02, 2.0), new THREE.MeshBasicMaterial({ color: col(k === 0 ? '#ff7030' : '#B8FF00'), transparent: true, opacity: 0, toneMapped: false })); ed.position.set(x0 + ST_RUN / 2, y1 + 0.011, 0); STAIR_G.add(ed); STEP_GLOW.push(ed);
  }
  for (const [k, t, c] of lab) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), basic(col('#ffffff'), { map: labelTex([{ t, size: 150, y: 120, c }], 512, 256), transparent: true })); m.position.set(STAIR_X + (k - 1) * ST_RUN + ST_RUN / 2, (k - 1) * ST_RISE + 0.14, 1.005); STAIR_G.add(m); }
  // columnas y estandartes a los lados
  for (let k = 0; k < 6; k++) { const x = STAIR_X - 1 + k * 1.8, y = stairY(x + 0.3); cyl(STAIR_G, stdM('#20263a', { metalness: 0.5 }), x, 0, y + 3.4, -2.2, 0.18, 0.18, 12); glowSprite(STAIR_G, x, y + 3.5, -2.0, 1.6, k > 3 ? '#FFC300' : '#6a90ff', 0.5); }
}
const stairL = plight(STAIR_G, '#FFC300', 0, 14, STAIR_X + 8.5, 5.5, 2.0);
// ------------------------------------------------------------------ 3d. el ring de boxeo: lona, cuerdas cobalto/naranja/lima, reflectores, público en sombra, humo
const RING_G = new THREE.Group(); scene.add(RING_G);
const ROPES = [];
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), stdM('#0a0b10', { roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.position.set(RING_X, 0, -5); RING_G.add(fl);
  box(RING_G, stdM('#10131c'), RING_X - 3.1, RING_X + 3.1, 0, RING_H - 0.04, -3.1, 3.1);
  const canvasT = labelTex([{ t: 'VERSIÓN 1', size: 120, y: 520, c: 'rgba(8,9,14,0.25)' }, { t: '48 H', size: 200, y: 360, c: 'rgba(255,85,0,0.35)' }], 1024, 1024, { bg: '#e8e2d6' });
  const cv = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.06, 6.0), [stdM('#1B5CFF'), stdM('#1B5CFF'), stdM('#ffffff', { map: canvasT, roughness: 0.9, metalness: 0 }), stdM('#1B5CFF'), stdM('#1B5CFF'), stdM('#1B5CFF')]); cv.position.set(RING_X, RING_H - 0.03, 0); RING_G.add(cv);
  const posts = [[-2.9, -2.9], [2.9, -2.9], [2.9, 2.9], [-2.9, 2.9]];
  for (const [dx, dz] of posts) cyl(RING_G, stdM('#c8c8d0', { metalness: 0.8, roughness: 0.3 }), RING_X + dx, RING_H, RING_H + 1.4, dz, 0.07, 0.07, 10);
  const rc = ['#1B5CFF', '#FF5500', '#B8FF00'];
  for (let l = 0; l < 3; l++) { const y = RING_H + 0.45 + l * 0.4, m = new THREE.MeshStandardMaterial({ color: col(rc[l]), emissive: col(rc[l]), emissiveIntensity: 0.5, roughness: 0.4 });
    for (let s = 0; s < 4; s++) { const [ax, az] = posts[s], [bx, bz] = posts[(s + 1) % 4]; if (s === 2) continue; ROPES.push(rod(RING_G, m, V3(RING_X + ax, y, az), V3(RING_X + bx, y, bz), 0.035, 8)); } }
  // público en sombra y focos
  const r = mulberry32(3);
  for (let k = 0; k < 80; k++) { const x = RING_X - 12 + r() * 24, z = -6 - r() * 5, h = 1.4 + r() * 0.4, y = (z < -8 ? 1.0 : 0.3); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, h - 0.5, 4, 8), stdM('#06070a', { roughness: 1 })); b.position.set(x, y + h / 2, z); RING_G.add(b); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), stdM('#06070a')); hd.position.set(x, y + h + 0.1, z); RING_G.add(hd); }
  box(RING_G, stdM('#0c0e14'), RING_X - 14, RING_X + 14, 0, 0.7, -12, -8);
  for (let k = 0; k < 120; k++) glowSprite(RING_G, RING_X - 14 + r() * 28, 1.5 + r() * 4, -12 - r() * 4, 0.12, '#ffffff', 0.5 * r());
}
const SPOT_C = (c, o) => new THREE.Mesh(new THREE.ConeGeometry(1.6, 9, 32, 1, true), new THREE.MeshBasicMaterial({ color: col(c), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
const RSPOTS = [['#1B5CFF', -2.2], ['#FF5500', 0], ['#B8FF00', 2.2]].map(([c, dx]) => { const m = SPOT_C(c, 0.1); m.position.set(RING_X + dx, RING_H + 4.6, -0.6); m.rotation.z = -dx * 0.08; m.renderOrder = 4; RING_G.add(m); return m; });
const ringKey = new THREE.SpotLight(col('#ffe0c0'), 0, 14, 0.5, 0.5, 1.2); ringKey.position.set(RING_X, 7, 1); ringKey.target.position.set(RING_X, RING_H, 0); RING_G.add(ringKey, ringKey.target);
const ringBlue = plight(RING_G, '#1B5CFF', 0, 8, RING_X - 3, 2.5, 1.5), ringOr = plight(RING_G, '#FF5500', 0, 8, RING_X + 3, 2.5, 1.5);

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

const T = { END: 68.9, STAC: 6.3, TOY: 13.7, PHONE: 18.45, WALL: 22.9, DESP: 31.01, RACE: 32.35, TYPO: 38.0, CRUSH: 40.95, STAIRS: 44.35, CLOSE: 53.35, RING: 59.6, FINAL: 62.4 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['office', 0], ['stac', 'STAC'], ['toy', 'TOY'], ['phone', 'PHONE'], ['wall', 'WALL'], ['desp', 'DESP'], ['race', 'RACE'], ['typo', 'TYPO'], ['crush', 'CRUSH'], ['stairs', 'STAIRS'], ['close', 'CLOSE'], ['ring', 'RING'], ['final', 'FINAL']];
function setAt(t) { let s = 'office'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { stac: 1, toy: 1, phone: 1, desp: 1, typo: 1, crush: 1 };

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
  // E09
  peek: { lean: 30, head: -26, ua_l: 60, fa_l: 110, ua_r: 70, fa_r: 100, th_l: -4, sh_l: -86, th_r: 84, sh_r: -84 },
  marker: { lean: 2, head: -10, ua_l: 8, fa_l: 14, ua_r: 120, fa_r: 20, th_l: -6, sh_l: 0, th_r: 8, sh_r: 0 },
  swat: { lean: 10, head: -6, ua_l: 30, fa_l: 60, ua_r: 100, fa_r: 10, th_l: -14, sh_l: 0, th_r: 14, sh_r: 0 },
  stumble: { lean: 44, head: 10, ua_l: 80, fa_l: 40, ua_r: 100, fa_r: 30, th_l: 30, sh_l: -60, th_r: -20, sh_r: -30 },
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
// ------------------------------------------------------------------ coreografía del héroe (E09): la pizarra del plan maestro, escondido tras «estoy investigando», la escalera del intento 1 al 100, las ventanas que se cierran y el ring
const RACE_W = { plan: null }, STAIR_W = { plan: null };
function buildPlans() {
  const r = EV.steps.race, s = EV.steps.stairs;
  RACE_W.plan = walkPlan([r[0], r[1], r[2]], TRK_X, 0.75, () => 0, false);
  STAIR_W.plan = walkPlan([s[0], s[1], s[2]], STAIR_X - 0.5, ST_RUN, stairY, false);
}
const STUMBLES = () => [EV.publico + 0.3, EV.equivoco + 0.3];
// brillo kintsugi: se enciende al pisar el intento 1 y crece hasta el ring
const kin = (t) => clamp(t >= T.RING ? 1 : t >= T.CLOSE ? 0.6 + 0.3 * smooth(prog(t, EV.h48, EV.h48 + 1)) : t >= T.STAIRS ? 0.1 + 0.8 * smooth(prog(t, EV.steps.stairs[0], EV.uno)) : 0);
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0 });
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'office') {
    // delante de la pizarra del «plan maestro», rotulador en alto, orgulloso de seis meses de flechas
    x = 0.35; p = mix(breathe(PS.marker, t, 0.6), breathe(PS.fists, t, 0.6), smooth(prog(t, EV.borrador - 0.2, EV.borrador + 0.1)) * 0.6);
    p.ua_r += 10 * Math.sin(t * 6) * (t < EV.borrador ? 1 : 0); y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = t < EV.borrador ? 'smug' : 'unsure';
  } else if (set === 'wall') {
    // agachado detrás de la pared de papel: solo asoman los ojos; en el silencio, la grieta naranja lo deja al descubierto
    x = 0.55; p = breathe(PS.peek, t, 0.5); p.head += 6 * Math.sin(t * 2.4); y = supportDepth(p) + 0.01; plant(x, 0, z, -0.2, 0.25);
    r.mood = t >= T.DESP - 0.8 ? 'shock' : 'unsure'; r.pull = 0.05;
  } else if (set === 'race') {
    // la carrera es del novato (lima): el héroe no está en pista; la cámara sigue al corredor
    const H = hipOf(RACE_W.plan, t); x = H.x; y = H.y; r.alpha = 0; p = PS.stand;
  } else if (set === 'stairs') {
    // el peldaño 1, tosco y humeante: lo mira con vergüenza... y lo pisa firme; sube de perfil hasta el #100
    if (t < EV.steps.stairs[0] - 0.3) { x = STAIR_X - 0.5; p = breathe(PS.hunch, t, 0.6); y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = 'unsure'; }
    else { const o = walkActor(r, STAIR_W.plan, t, PS.walkProud); x = o.x; y = o.y - 0.02; p = o.p; p.lean = 10; r.mood = t > EV.nadie ? 'fierce' : 'focus'; }
  } else if (set === 'close') {
    // cierra de golpe las diez ventanas de tutoriales y arranca el reloj de 48:00
    x = 0.6; const sw = t < EV.h48 ? Math.abs(Math.sin((t - EV.cierra) * 9)) : 0;
    p = mix(breathe(PS.fists, t, 0.6), PS.swat, t >= EV.cierra && t < EV.h48 ? sw : 0); if (t >= EV.h48) p = mix(p, breathe(PS.power, t, 0.6), smooth(prog(t, EV.h48, EV.h48 + 0.3)));
    y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = 'fierce';
  } else if (set === 'ring' || set === 'final') {
    // ¡SUBE AL RING!: guardia arriba en la lona; con «pelea» lanza el golpe
    x = set === 'ring' ? RING_X - 0.6 : RING_X - 0.2; const bob = 0.025 * Math.sin(t * 7);
    p = breathe(PS.guardUp, t, 0.8); if (set === 'final' && t >= EV.pelea - 0.1 && t < EV.subido + 0.4) p = mix(p, PS.punch, win(t, EV.pelea - 0.1, EV.subido + 0.4, 0.12));
    if (set === 'final' && t >= EV.subido + 0.4) p = mix(p, breathe(PS.victory, t, 0.6), smooth(prog(t, EV.subido + 0.4, EV.subido + 0.8)));
    y = RING_H + supportDepth(p) + 0.02 + bob; plant(x, RING_H, z, -0.2, 0.2); r.mood = 'fierce';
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
MOOD.shock = { open: 0.7, wide: true, smile: -0.3 };

// ------------------------------------------------------------------ el mundo: pared de papel y su grieta, las diez ventanas, peldaños que se encienden, reflectores del ring
function updateWorld(t, set) {
  const inOff = set === 'office' || set === 'wall' || set === 'close';
  OFF_G.visible = inOff; TRK_G.visible = set === 'race'; STAIR_G.visible = set === 'stairs'; RING_G.visible = set === 'ring' || set === 'final';
  PAPER_WALL.visible = set === 'wall';
  WALL_CRACK.visible = set === 'wall' && t >= EV.sil[0];
  if (WALL_CRACK.visible) { const g = smooth(prog(t, EV.sil[0], EV.sil[0] + 0.25)); WALL_CRACK.scale.set(1, g, 1); WALL_CRACK.position.y = 0.525 + 0.525 * (1 - g); WALL_CRACK.material.opacity = 0.8 + 0.2 * Math.sin(t * 40); }
  // las ventanas de tutoriales: flotan alrededor y se cierran una a una (cada «clic»)
  WINS.forEach((m, k) => {
    const tc = EV.cierra + 0.11 * k, a = (k / 10) * Math.PI * 2 + t * 0.4;
    m.visible = set === 'close' && t < tc + 0.12;
    if (!m.visible) return;
    const s = t < tc ? 1 : 1 - smooth(prog(t, tc, tc + 0.12));
    m.position.set(0.7 + 1.25 * Math.cos(a), 1.35 + 0.75 * Math.sin(a * 1.3), 0.62 + 0.18 * Math.sin(a)); m.rotation.set(0, -0.3 + 0.2 * Math.sin(a), 0.1 * Math.sin(t + k)); m.scale.set(s, s, 1);
  });
  // la escalera: cada peldaño que pisa se enciende (el 1 en naranja)
  if (set === 'stairs') STEP_GLOW.forEach((m, k) => { const e = STAIR_W.plan.FE[k]; m.material.opacity = e && t >= e.t ? 0.35 + 0.5 * pulse(t, e.t, 0.4) : 0; });
  RSPOTS.forEach((m, i) => { m.visible = set === 'ring' || set === 'final'; m.material.opacity = 0.08 + 0.05 * Math.sin(t * 2 + i) + (t >= EV.campana ? 0.1 * pulse(t, EV.campana, 0.6) : 0); });
}
function postActor(t, set, A, J) {}
// ------------------------------------------------------------------ el novato (lima): sabe la mitad, tropieza en #1 y #3, se levanta y se va con +2 AÑOS
const ST_NOV = { color: '#d8ff70', back: '#8ab800', ink: '#14200a', glow: 'rgba(184,255,0,0.35)', rim: { col: 'rgba(184,255,0,0.95)', dx: 1.6, dy: -1.6, wid: 2.0, blur: 6, a: 1 } };
let RUNNER_J = null;
function drawMockers(t, fr, set) {
  PL[3].m.visible = false; PLW.m.visible = false; PL[1].m.visible = false; RUNNER_J = null;
  if (set !== 'race') return [];
  const rr = ACT0(), o = walkActor(rr, RACE_W.plan, t, { ...PS.runB, lean: 16, head: -6 }, 0);
  let st = 0; for (const s of STUMBLES()) st = Math.max(st, win(t, s, s + 0.45, 0.12));
  const p = mix(o.p, PS.stumble, st);
  const fig = { hip: V3(o.x, o.y - 0.04 - 0.18 * st, 0), pose: p, fs: 1, seed: 61, st: ST_NOV, alpha: 1, s: 1, ikW: [], legW: st > 0.3 ? [] : rr.legW, shadow: 0.6, post: face({ ink: ST_NOV.ink, ...(st > 0.3 ? MOOD.hurt : MOOD.fierce) }) };
  const Js = drawGroup(PL[1], [fig], V3(o.x, 1.0, 0), fr);
  RUNNER_J = Js[0] || null;
  return Js;
}
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; venas kintsugi oro al pisar el intento 1
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#08090e' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'stairs' ? rimC('rgba(255,195,0,0.95)', 1, 1.6) : set === 'ring' || set === 'final' ? rimC('rgba(255,85,0,0.95)', 1, 1.6) : rimC('rgba(27,92,255,0.95)', 1, 1.6);
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,195,0,${0.25 + 0.5 * g})` : 'rgba(27,92,255,0.18)', rim, face: face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) }) };
}
// ------------------------------------------------------------------ cielo: interiores oscuros; la pista industrial con cielo de sodio violeta
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const stops = set === 'race' ? [[0, '#0c0a1e'], [0.4, '#2a1a3a'], [0.5, '#6a3a30'], [0.56, '#1a1220'], [1, '#08070c']]
    : set === 'ring' || set === 'final' ? [[0, '#04040a'], [0.5, '#0a0a16'], [1, '#04040a']]
    : [[0, '#060a1a'], [0.5, '#0a1030'], [1, '#060a1a']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; });
  MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; perfil o 3/4 de frente, nunca desde atrás)
const SHOTS = [
  [0, 'oWide'], [T.STAC, 'flat'], [T.WALL, 'wWall'], [28.1, 'wClose'], [T.DESP, 'flat'], [T.RACE, 'rTrack'], [EV_EQ(), 'rWide'], [T.TYPO, 'flat'],
  [T.STAIRS, 'sLow'], [47.55, 'sClimb'], [49.75, 'sWide'], [T.CLOSE, 'cMid'], [55.3, 'cWide'], [T.RING, 'gFists'], [61.0, 'gMid'], [T.FINAL, 'fWide'],
];
function EV_EQ() { return 35.5; }
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b);
  switch (sh.key) {
    case 'oWide': { const e = easeOut(u(0, T.STAC)); return { tx: 0.5, ty: 1.55, tz: -0.8, d: lerp(6.4, 5.4, e), yaw: 0.26, el: 0.05 }; }
    case 'wWall': { const e = u(T.WALL, 28.1); return { tx: 0.3, ty: 1.2, tz: 0.2, d: lerp(7.0, 6.4, e), yaw: 0.2, el: 0.05 }; }
    case 'wClose': { const e = easeOut(u(28.1, T.DESP)); return { tx: 0.4, ty: 1.05, tz: 0.3, d: lerp(5.2, 4.6, e), yaw: 0.28, el: 0.03 }; }
    case 'rTrack': return { tx: A.hip.x + 0.5, ty: A.hip.y + 0.55, tz: 0, d: 6.2, yaw: 0.3, el: 0.04 };
    case 'rWide': return { tx: A.hip.x + 1.0, ty: A.hip.y + 0.9, tz: -0.4, d: 8.4, yaw: 0.18, el: 0.08 };
    case 'sLow': { const e = u(T.STAIRS, 47.55); return { tx: STAIR_X - 0.1, ty: 0.85, tz: 0, d: lerp(4.2, 3.8, e), yaw: 0.36, el: 0.02 }; }
    case 'sClimb': return { tx: A.hip.x + 0.5, ty: A.hip.y + 0.55, tz: 0, d: 5.6, yaw: 0.26, el: 0.04 };
    case 'sWide': { const e = easeOut(u(49.75, T.CLOSE)); return { tx: lerp(A.hip.x + 0.8, STAIR_X + 5.5, 0.4), ty: A.hip.y + 0.9, tz: -0.4, d: lerp(8.0, 9.4, e), yaw: 0.2, el: 0.1 }; }
    case 'cMid': return { tx: 0.65, ty: 1.4, tz: 0.2, d: 5.0, yaw: 0.22, el: 0.04 };
    case 'cWide': { const e = u(55.3, T.RING); return { tx: 0.7, ty: 1.65, tz: 0, d: lerp(5.0, 5.6, e), yaw: 0.16, el: 0.06 }; }
    case 'gFists': { const e = easeOut(u(T.RING, 61.0)); return { tx: A.hip.x + 0.15, ty: A.hip.y + 0.62, tz: 0.1, d: lerp(2.0, 2.4, e), yaw: 0.4, el: 0.02 }; }
    case 'gMid': return { tx: A.hip.x + 0.2, ty: A.hip.y + 0.55, tz: 0, d: 4.2, yaw: 0.28, el: 0.05 };
    case 'fWide': { const e = easeOut(u(T.FINAL, T.END)); return { tx: A.hip.x + 0.3, ty: A.hip.y + 0.85, tz: -0.3, d: lerp(6.6, 7.6, e), yaw: 0.22, el: 0.06 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) { return 0.035 * pulseOn(t, EV.sil[0] + 0.05, 0.3) + 0.03 * pulseOn(t, EV.cierra, 0.25) + 0.04 * pulseOn(t, EV.campana, 0.35) + 0.06 * pulseOn(t, EV.subido, 0.4) + 0.04 * pulseOn(t, EV.final, 0.3) + 0.02 * pulseOn(t, STAIR_W.plan ? STAIR_W.plan.FE[0].t : 99, 0.3); }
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
  moonL.intensity = 0.2; moonL.color.set('#6a7ad8');
  hemi.color.set('#3a5ab0'); hemi.groundColor.set('#06060c'); hemi.intensity = 0.45;
  keyL.intensity = 0.35; keyL.color.set('#c0d0ff'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set('#ffb040'); heroL.intensity = 0.3 + 2.0 * g;
  offKey.intensity = 0; offFill.intensity = 0; trkL.intensity = 0; stairL.intensity = 0; ringKey.intensity = 0; ringBlue.intensity = 0; ringOr.intensity = 0;
  if (set === 'office' || set === 'close') { offKey.intensity = 28; offFill.intensity = set === 'close' ? 4 + 3 * pulseOn(t, EV.h48, 0.5) : 1.2; hemi.intensity = 0.5; F('#0a1030', 0.02); }
  else if (set === 'wall') { offKey.intensity = 18; offFill.intensity = t >= EV.sil[0] ? 9 * (0.8 + 0.2 * Math.sin(t * 30)) : 0.6; hemi.intensity = 0.4; F('#0a1030', 0.025); }
  else if (set === 'race') { trkL.intensity = 1.6; hemi.color.set('#7a5a80'); hemi.groundColor.set('#100c10'); hemi.intensity = 0.55; moonL.intensity = 0.3; F('#2a1a2a', 0.022); }
  else if (set === 'stairs') { stairL.intensity = 10 + 30 * g; hemi.color.set('#4a5a90'); hemi.intensity = 0.5; keyL.intensity = 0.6; F('#0c1020', 0.02); }
  else if (set === 'ring' || set === 'final') { ringKey.intensity = 60 + 40 * pulseOn(t, EV.campana, 0.6); ringBlue.intensity = 5; ringOr.intensity = 5 + 6 * pulseOn(t, EV.subido, 0.6); hemi.intensity = 0.35; F('#08080e', 0.03); }
  renderer.toneMappingExposure = 1.3;
}
// ------------------------------------------------------------------ partículas: humo del ring y la pista, polvo de papel, chispas de cada peldaño y del golpe
function particles(t, set, A, J) {
  const cx = camera.position.x;
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; }
  rainGeo.attributes.position.needsUpdate = true; RAINL.visible = false;
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i];
    if (set === 'ring' || set === 'final') { const ph = (t * 0.02 + s.a) % 1; mistPts.set(i, RING_X - 7 + ph * 14, RING_H + 0.4 + s.b * 3.2, -5 + s.c * 4, [0.55, 0.6, 0.85], 0.2, 2.4 + 2 * s.d); }
    else if (set === 'race') { const ph = (t * 0.03 + s.a) % 1; mistPts.set(i, A.hip.x - 9 + ph * 20, 0.2 + s.b * 2.5, -5 + s.c * 4, [0.7, 0.5, 0.45], 0.18, 2.4 + 2 * s.d); }
    else if (set === 'stairs' && i < 30) { const ph = (t * 0.25 + s.a) % 1; mistPts.set(i, STAIR_X + 0.3 + (s.b - 0.5) * 0.6, ST_RISE + ph * 1.2, (s.c - 0.5) * 1.6, [0.55, 0.5, 0.48], 0.3 * Math.sin(Math.PI * ph), 0.5 + 0.6 * s.d); }
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'office' || set === 'close') { const ph = (t * (0.03 + 0.04 * s.e) + s.a) % 1; o = [-2.4 + s.b * 6, 0.2 + ph * 3.2, -2 + s.c * 2.6, i % 2 ? [0.5, 0.65, 1] : [1, 0.6, 0.3], 0.3 * Math.sin(Math.PI * ph), 0.004 + 0.006 * s.e]; }
    else if (set === 'wall' && t >= EV.sil[0]) { const dt = t - EV.sil[0], th = s.b * Math.PI * 2, sp = 0.6 + 1.4 * s.a; o = [0.15 + Math.cos(th) * sp * dt, 0.62 + Math.sin(th) * sp * dt * 0.8 - 0.8 * dt * dt, 0.6 + s.c * 0.6, [1, 0.45, 0.1], 0.8 * Math.max(0, 1 - dt / 0.9), 0.006 + 0.01 * s.e]; }
    else if (set === 'ring' || set === 'final') { const ph = (t * (0.05 + 0.08 * s.e) + s.a) % 1; o = [RING_X - 4 + s.b * 8, RING_H + ph * 4, -3 + s.c * 4, i % 3 ? [1, 0.72, 0.05] : [0.4, 0.6, 1], 0.5 * Math.sin(Math.PI * ph), 0.006 + 0.01 * s.e]; }
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const fist = J && A.alpha > 0 && J.ha_r ? J.world(J.ha_r) : chest.clone().add(V3(0.4, 0.2, 0));
  const bursts = [];
  if (set === 'stairs') STAIR_W.plan.FE.forEach((e, k) => { if (t >= e.t && t < e.t + 0.8) bursts.push([e.t, V3(e.x, e.y + 0.02, 0.05), k === 0 ? 0.9 : 0.5, k === 0 ? [1, 0.33, 0] : [1, 0.76, 0], k === 0 ? [1, 0.6, 0.2] : [0.72, 1, 0]]); });
  if (set === 'race' && RUNNER_J) for (const s of STUMBLES()) if (t >= s && t < s + 0.8) bursts.push([s, V3(A.hip.x + 0.3, 0.05, 0.05), 0.6, [0.72, 1, 0], [0.9, 0.9, 0.9]]);
  if (set === 'close' && t >= EV.h48) bursts.push([EV.h48, chest.clone(), 1.6, [1, 0.33, 0], [1, 0.76, 0]]);
  if (set === 'ring' && t >= EV.campana) bursts.push([EV.campana, V3(A.hip.x, RING_H + 1.8, 0), 2.0, [1, 0.76, 0], [0.11, 0.36, 1]]);
  if (set === 'final' && t >= EV.subido) bursts.push([EV.subido, fist.clone(), 2.6, [1, 0.33, 0], [1, 0.76, 0]]);
  if (set === 'final' && t >= EV.final) bursts.push([EV.final, chest.clone(), 3.0, [0.72, 1, 0], [1, 0.76, 0]]);
  const g = kin(t);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.1 + s.c * 1.4;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      const fl = set === 'stairs' ? stairY(x) : set === 'ring' || set === 'final' ? RING_H : 0;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > fl + 0.005) o = [x, y, zz, i % 2 ? b[3] : b[4], 1.2 * (1 - dt / (0.4 + 0.8 * s.d)), 0.008 + 0.014 * s.e];
    } else if (i >= 300 && i < 420 && g > 0.02 && A.alpha > 0 && !FLAT[set]) {
      const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
      o = [chest.x + Math.cos(a2) * (0.1 + 0.4 * ph), chest.y - 0.3 + s.c * 0.7 + ph * 0.6, chest.z + 0.1 + Math.sin(a2) * 0.15, i % 3 ? [1, 0.76, 0] : [1, 0.33, 0], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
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

// ------------------------------------------------------------------ los pósters a pantalla completa (E09)
const ST_INK = { color: PK.cream, back: '#d8cfc4', ink: PK.coal, seed: 9 };
const fullBg = (c) => { ctx.fillStyle = c; ctx.fillRect(-40, -40, W + 80, H + 80); };
const fig = (hip, k, pose, o = {}) => drawStick(hip, k, pose, { seed: 9 + (o.fr || 0) * 7, facing: o.f || 1, anchorHip: true, color: o.color || PK.cream, back: o.back || '#d8cfc4', ink: o.ink || PK.coal, glow: o.glow || 'none', cracks: o.cracks || 0, rim: o.rim, ik: o.ik,
  post: (J, k2, f) => { face({ ink: o.ink || PK.coal, ...(MOOD[o.mood] || {}) })(J, k2, f); if (o.after) o.after(J, k2, f); } });
const txtC = (s, x, y, size, c, wt = 900, ls = '-2px') => { ctx.font = `${wt} ${size}px ${SANS}`; ctx.letterSpacing = ls; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = c; ctx.fillText(s, x, y); ctx.letterSpacing = '0px'; };
function stampMark(x, y, s, rot, a, txt, c = PK.mag) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha *= a;
  ctx.font = `900 54px ${SANS}`; const w = ctx.measureText(txt).width + 60;
  ctx.strokeStyle = c; ctx.lineWidth = 9; rrect(ctx, -w / 2, -48, w, 96, 8); ctx.stroke();
  ctx.fillStyle = c; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 4); ctx.restore();
}
function badge(txt, x, y, rot, crossed, t0, t, fr, sc = 1) {
  const a = prog(t, t0, t0 + 0.05); if (a <= 0) return null;
  const pop = 1 + 0.4 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.translate(x + jit(fr, 3, 2.5), y + jit(fr, 4, 2.5)); ctx.rotate(rot + jit(fr, 5, 0.006)); ctx.scale(pop * sc, pop * sc); ctx.globalAlpha = a;
  ctx.font = `900 58px ${SANS}`; ctx.letterSpacing = '3px'; const w = ctx.measureText(txt).width + 60, h = 96;
  if (crossed) { ctx.fillStyle = 'rgba(8,9,14,0.8)'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = PK.mag; ctx.lineWidth = 9; ctx.strokeRect(-w / 2, -h / 2, w, h); ctx.fillStyle = PK.mag; }
  else { ctx.fillStyle = PK.coal; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = PK.cream; ctx.lineWidth = 4; ctx.strokeRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18); ctx.fillStyle = PK.cream; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 4);
  ctx.restore();
  return [x - w / 2 * sc, y - h / 2 * sc, x + w / 2 * sc, y + h / 2 * sc];
}
// las tarjetas que se apilan: TUTORIAL (cobalto), LIBRETA (naranja), CALENDARIO (crema de colores)
function card(kind, x, y, rot, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(8,9,14,0.25)'; rrect(ctx, -182, -100, 380, 220, 14); ctx.fill();
  if (kind === 'tut') {
    ctx.fillStyle = PK.cyan; rrect(ctx, -190, -110, 380, 220, 14); ctx.fill(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.moveTo(-30, -60); ctx.lineTo(40, -20); ctx.lineTo(-30, 20); ctx.closePath(); ctx.fill();
    txtC('TUTORIAL', 0, 70, 50, PK.cream);
  } else if (kind === 'lib') {
    ctx.fillStyle = PK.mag; rrect(ctx, -190, -110, 380, 220, 10); ctx.fill(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = PK.coal; for (let k = 0; k < 9; k++) { ctx.beginPath(); ctx.arc(-150 + k * 38, -110, 9, 0, 7); ctx.fill(); }
    ctx.fillStyle = PK.cream; ctx.fillRect(-120, -40, 240, 70); txtC('LIBRETA', 0, -4, 50, PK.coal); txtC('NUEVA', 0, 70, 36, PK.coal);
  } else {
    ctx.fillStyle = PK.cream; rrect(ctx, -190, -110, 380, 220, 10); ctx.fill(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = PK.coal; ctx.fillRect(-190, -110, 380, 50); txtC('CALENDARIO', 0, -84, 34, PK.cream);
    const cc = [PK.mag, PK.fire, PK.cyan, PK.gold, '#ff7ac0'];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) { ctx.fillStyle = cc[(r * 7 + c) % 5]; ctx.fillRect(-170 + c * 49, -45 + r * 50, 40, 40); }
  }
  ctx.restore();
}
function poster(t, set, fr) {
  ctx.save();
  const pk = (t0, tau = 0.25) => (t >= t0 ? pulse(t, t0, tau) : 0);
  const shk = set === 'toy' ? 3 + 16 * pk(EV.oficina, 0.3) : set === 'desp' ? 14 + 18 * pk(T.DESP, 0.3) : set === 'crush' ? 4 + 34 * pk(EV.aplasta, 0.35) : set === 'stac' ? 2 + 8 * Math.max(pk(EV.tutorial, 0.2), pk(EV.libreta, 0.2), pk(EV.calendario, 0.2), pk(EV.tutorial2, 0.2), pk(EV.libreta2, 0.2), pk(EV.tutorial3, 0.2), pk(EV.libreta3, 0.2)) : 2;
  ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'stac') {
    // TUTORIAL, LIBRETA, CALENDARIO... cada uno cae de golpe sobre la pila; él la mira orgulloso, sin un solo borrador
    fullBg(PK.cream);
    ctx.save(); ctx.globalAlpha = 0.08; ctx.translate(540, 960); ctx.rotate(-0.15); for (let k = -8; k <= 8; k++) txtC('PLANEANDO · PLANEANDO · PLANEANDO', ((k * 300 + t * 60) % 600) - 300, k * 130, 96, PK.coal); ctx.restore();
    const seq = [['tut', EV.tutorial], ['lib', EV.libreta], ['cal', EV.calendario], ['tut', EV.tutorial2], ['lib', EV.libreta2], ['tut', EV.tutorial3], ['lib', EV.libreta3]];
    seq.forEach(([kind, t0], k) => {
      if (t < t0 - 0.12) return;
      const e = easeIn(clamp(prog(t, t0 - 0.12, t0))), yT = 1290 - k * 92, y = lerp(-200, yT, e), rot = (k % 2 ? -1 : 1) * (0.05 + 0.03 * (k % 3)) + (1 - e) * 0.4;
      card(kind, 420 + (k % 3 - 1) * 26, y, rot, 1 + 0.12 * pk(t0, 0.15));
    });
    const p = breathe(PS.marker, t, 0.6), k = 1.15, hip = [860, 1360 - supportDepth(p) / MPU * k];
    const J = fig(hip, k, mix(p, PS.point, 0.6), { mood: 'smug', fr, f: -1 }); stickHead(J);
    ctx.fillStyle = PK.coal; ctx.fillRect(180, 1395, 800, 6);
    RESERVED.push([150, 560, 990, 1400]);
  } else if (set === 'toy') {
    // ¡ESTÁS JUGANDO A LA OFICINA!: escritorio de juguete, corbata de papel, torre de bloques «IMPERIO» que se tambalea
    fullBg(PK.cyan);
    ctx.strokeStyle = 'rgba(244,239,234,0.12)'; ctx.lineWidth = 2; for (let x = 0; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const gy = 1330;
    // torre de bloques IMPERIO
    const tw = t >= EV.imperio ? 0.05 * Math.sin((t - EV.imperio) * 7) * Math.exp(-(t - EV.imperio) * 0.4) : 0;
    ctx.save(); ctx.translate(300, gy); ctx.rotate(tw);
    const bc = [PK.mag, PK.fire, PK.cream, PK.gold, PK.mag, PK.fire, PK.cream];
    for (let k = 0; k < 7; k++) { const by = -66 - k * 66, a = t >= EV.imperio - 0.4 + k * 0.08 ? 1 : 0; if (!a) continue; ctx.fillStyle = bc[k]; ctx.fillRect(-80 + (k % 2) * 10, by, 160, 62); ctx.strokeStyle = PK.coal; ctx.lineWidth = 5; ctx.strokeRect(-80 + (k % 2) * 10, by, 160, 62); txtC('IMPERIO'[6 - k], (k % 2) * 10, by + 33, 46, PK.coal); }
    ctx.restore();
    // escritorio de juguete
    ctx.fillStyle = PK.gold; ctx.fillRect(560, gy - 190, 330, 26); ctx.fillStyle = PK.coal; ctx.fillRect(580, gy - 164, 18, 164); ctx.fillRect(852, gy - 164, 18, 164);
    ctx.fillStyle = PK.mag; ctx.fillRect(600, gy - 240, 80, 50); ctx.fillStyle = PK.cream; ctx.fillRect(700, gy - 214, 70, 24); ctx.fillStyle = PK.fire; ctx.beginPath(); ctx.arc(820, gy - 206, 18, 0, 7); ctx.fill();
    const p = breathe(PS.marker, t, 0.7); p.ua_r += 14 * Math.sin(t * 5); const k = 1.25, hip = [500, gy - supportDepth(p) / MPU * k];
    const J = fig(hip, k, p, { mood: t >= EV.genio ? 'proud' : 'smug', fr, after: (J) => {
      // corbata de papel crema y, con «genio», corona de papel
      const n = J.neck, h = J.hip, dx = h[0] - n[0], dy = h[1] - n[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, px = -uy, py = ux;
      const P = (a, b) => [n[0] + ux * a + px * b, n[1] + uy * a + py * b];
      ctx.fillStyle = PK.cream; ctx.strokeStyle = PK.coal; ctx.lineWidth = 4; ctx.beginPath(); for (const q of [P(6, -10), P(6, 10), P(L * 0.55, 14), P(L * 0.68, 0), P(L * 0.55, -14)]) ctx.lineTo(...q); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (t >= EV.genio) { const hd = J.head, r = J.hr, cy = hd[1] - r * 0.9; ctx.fillStyle = PK.gold; ctx.beginPath(); ctx.moveTo(hd[0] - r * 0.9, cy); for (let i = 0; i <= 4; i++) { ctx.lineTo(hd[0] - r * 0.9 + i * r * 0.45, cy - (i % 2 ? r * 0.2 : r * 0.75)); } ctx.lineTo(hd[0] + r * 0.9, cy); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    } }); stickHead(J);
    ctx.fillStyle = PK.coal; ctx.fillRect(150, gy, 800, 6);
    if (t >= EV.oficina) { const e = 1 + 0.7 * (1 - easeOut(prog(t, EV.oficina, EV.oficina + 0.12))); stampMark(540, 760, e, -0.1, 1, '[ JUGANDO A LA OFICINA ]', PK.mag); }
    RESERVED.push([150, 640, 990, 1340]);
  } else if (set === 'phone') {
    // TODO EL CONOCIMIENTO DEL MUNDO: biblioteca holográfica que se encoge hasta caber en el bolsillo
    fullBg(PK.coal); halo(540, 900, 700, '27,92,255', 0.3);
    const sh = smooth(prog(t, EV.bolsillo - 0.5, EV.bolsillo + 0.3)), p = mix(breathe(PS.stand, t, 0.7), PS.holdOut, 0.85), k = 1.15, hip = [380, 1340 - supportDepth(p) / MPU * k];
    const J = fig(hip, k, p, { mood: 'unsure', fr }); stickHead(J);
    const hand = J.ha_l[0] > J.ha_r[0] ? J.ha_l : J.ha_r;
    const cx = lerp(560, hand[0] + 14, sh), cy = lerp(820, hand[1] - 40, sh), s = lerp(1, 0.09, sh);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    const rnd = mulberry32(4);
    for (let r = 0; r < 5; r++) { const y = -320 + r * 140; ctx.fillStyle = 'rgba(90,140,255,0.25)'; ctx.fillRect(-380, y + 110, 760, 10);
      for (let b = 0; b < 26; b++) { const bw = 18 + rnd() * 14, bh = 70 + rnd() * 36, x = -370 + b * 29; ctx.fillStyle = ['rgba(120,170,255,0.75)', 'rgba(184,255,0,0.65)', 'rgba(244,239,234,0.6)', 'rgba(255,85,0,0.6)'][(b + r) % 4]; ctx.fillRect(x, y + 110 - bh, bw, bh); } }
    ctx.strokeStyle = 'rgba(120,170,255,0.9)'; ctx.lineWidth = 6 / Math.max(s, 0.3); ctx.strokeRect(-400, -360, 800, 610);
    ctx.restore();
    if (sh > 0.6) { ctx.save(); ctx.translate(hand[0] + 14, hand[1] - 40); ctx.fillStyle = PK.coal; ctx.strokeStyle = PK.cream; ctx.lineWidth = 4; rrect(ctx, -30, -55, 60, 110, 10); ctx.fill(); ctx.stroke(); halo(0, 0, 120, '27,92,255', 0.6 * sh); ctx.restore(); }
    if (t >= EV.informacion) { const u = clamp(prog(t, EV.informacion, EV.informacion + 0.8)); ctx.save(); ctx.translate(540, 1240); ctx.fillStyle = 'rgba(244,239,234,0.15)'; ctx.fillRect(-300, -26, 600, 52); ctx.fillStyle = PK.fire; ctx.fillRect(-300, -26, 600 * u, 52); txtC(`INFO: ${Math.round(100 * u)}%`, 0, 2, 38, PK.coal); ctx.restore(); }
    RESERVED.push([150, 440, 990, 1380]);
  } else if (set === 'desp') {
    // ¡DESPIERTA!: naranja peligro, el despertador gigante que salta
    fullBg(PK.mag);
    ctx.save(); ctx.translate(540, 900); ctx.strokeStyle = 'rgba(8,9,14,0.18)'; ctx.lineWidth = 26; for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2 + t * 0.6; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 300, Math.sin(a) * 300); ctx.lineTo(Math.cos(a) * 1200, Math.sin(a) * 1200); ctx.stroke(); } ctx.restore();
    const j = 12 * Math.sin(t * 70), R = 230;
    ctx.save(); ctx.translate(540 + j, 900); ctx.rotate(0.06 * Math.sin(t * 60));
    ctx.fillStyle = PK.coal; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 170, -200, 90, Math.PI, 0); ctx.fill(); ctx.fillRect(s * 120 - 14, R - 20, 28, 80); }
    ctx.beginPath(); ctx.arc(0, 0, R + 20, 0, 7); ctx.fill(); ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.arc(0, 0, R - 10, 0, 7); ctx.fill();
    ctx.strokeStyle = PK.coal; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -150); ctx.moveTo(0, 0); ctx.lineTo(110, 40); ctx.stroke();
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; ctx.fillStyle = PK.coal; ctx.fillRect(Math.cos(a) * 190 - 6, Math.sin(a) * 190 - 6, 12, 12); }
    ctx.restore();
    for (const s of [-1, 1]) { ctx.strokeStyle = PK.coal; ctx.lineWidth = 12; ctx.lineCap = 'round'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(540, 900, 300 + k * 50 + 10 * Math.sin(t * 30 + k), s > 0 ? -0.5 : Math.PI - 0.5, s > 0 ? 0.5 : Math.PI + 0.5); ctx.stroke(); } }
    const p = breathe(PS.recoil, t, 0.5), k = 0.9, hip = [800, 1330 - supportDepth(p) / MPU * k];
    const J = fig(hip, k, p, { mood: 'shock', fr, f: -1 }); stickHead(J);
    RESERVED.push([150, 560, 990, 1340]);
  } else if (set === 'typo') {
    // MIENTRAS TÚ ELEGÍAS LA TIPOGRAFÍA: tres «A» casi iguales bajo la lupa; PUBLICADOS: 0
    fullBg(PK.cream);
    const fonts = [`italic 700 260px ${SERIF}`, `900 260px ${SANS}`, `800 260px ${FONT}`], xs = [250, 540, 830];
    fonts.forEach((f, i) => { ctx.font = f; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.coal; ctx.fillText('A', xs[i], 830); txtC(['v1', 'v2', 'v37'][i], xs[i], 990, 40, PK.cyan); });
    const ph = (t - T.TYPO) * 1.3, mx = 540 + 290 * Math.sin(ph), my = 830 + 30 * Math.cos(ph * 2);
    ctx.save(); ctx.beginPath(); ctx.arc(mx, my, 130, 0, 7); ctx.clip(); ctx.fillStyle = 'rgba(27,92,255,0.12)'; ctx.fill(); ctx.translate(mx, my); ctx.scale(1.4, 1.4); ctx.translate(-mx, -my);
    fonts.forEach((f, i) => { ctx.font = f; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.coal; ctx.fillText('A', xs[i], 830); }); ctx.restore();
    ctx.strokeStyle = PK.coal; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(mx, my, 130, 0, 7); ctx.stroke(); ctx.lineCap = 'round'; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(mx + 92, my + 92); ctx.lineTo(mx + 190, my + 190); ctx.stroke();
    if (t >= EV.titulo) { const e = 1 + 0.4 * (1 - easeOut(prog(t, EV.titulo, EV.titulo + 0.12))); ctx.save(); ctx.translate(540, 1200); ctx.scale(e, e); ctx.fillStyle = PK.coal; ctx.fillRect(-260, -50, 520, 100); txtC('PUBLICADOS: 0', 0, 4, 56, PK.mag); ctx.restore(); }
    RESERVED.push([150, 620, 990, 1270]);
  } else if (set === 'crush') {
    // ¡LO FEO PUBLICADO APLASTA LO PERFECTO EN TU CABEZA!
    fullBg(PK.coal);
    const ta = EV.aplasta, fall = easeIn(clamp(prog(t, ta - 0.22, ta))), hitE = t >= ta;
    // el bloque gris y pulido «PERFECTO EN TU CABEZA = 0» dentro de una nube de pensamiento
    if (!hitE) {
      ctx.save(); ctx.translate(540, 1100); ctx.fillStyle = 'rgba(244,239,234,0.10)'; for (const [x, y, r] of [[-200, -20, 140], [0, -70, 170], [200, -20, 140], [-100, 70, 130], [110, 70, 130]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#9aa0ac'; rrect(ctx, -250, -110, 500, 220, 20); ctx.fill(); ctx.strokeStyle = '#d8dce4'; ctx.lineWidth = 4; ctx.stroke();
      txtC('PERFECTO', 0, -50, 70, PK.coal); txtC('EN TU CABEZA', 0, 14, 44, PK.coal); txtC('= 0', 0, 70, 50, PK.mag); ctx.restore();
    } else {
      const dt = t - ta; for (let k = 0; k < 26; k++) { const r = mulberry32(k * 3 + 2), a = -Math.PI * r(), sp = 500 + 900 * r(); const x = 540 + Math.cos(a) * sp * dt * (r() > 0.5 ? 1 : -1), y = 1180 - Math.sin(-a) * sp * dt * 0.6 + 1400 * dt * dt; if (y > H + 50) continue; ctx.save(); ctx.translate(x, y); ctx.rotate(dt * 8 * (r() - 0.5)); ctx.fillStyle = '#9aa0ac'; ctx.fillRect(-20 - 30 * r(), -14, 40 + 60 * r(), 28); ctx.restore(); }
    }
    // el bloque lima, tosco, «FEO PUBLICADO = REAL»
    if (t >= EV.feo2 - 0.1) {
      const y = hitE ? 1180 : lerp(560, 1180, fall), sq = hitE ? 1 + 0.15 * pulse(t, ta, 0.15) : 1;
      ctx.save(); ctx.translate(540, y); ctx.scale(sq, 2 - sq); ctx.rotate(-0.03);
      ctx.fillStyle = PK.fire; ctx.beginPath(); const rr = mulberry32(8); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rx = 270 + rr() * 16, ry = 120 + rr() * 12; ctx.lineTo(Math.max(-rx, Math.min(rx, Math.cos(a) * rx * 1.5)), Math.max(-ry, Math.min(ry, Math.sin(a) * ry * 1.5))); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.stroke();
      txtC('FEO PUBLICADO', 0, -30, 62, PK.coal); txtC('= REAL', 0, 50, 62, PK.mag); ctx.restore();
    }
    if (hitE) { ctx.strokeStyle = `rgba(184,255,0,${0.8 * pulse(t, ta, 0.3)})`; ctx.lineWidth = 10; for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, r0 = 300 + 600 * (t - ta); ctx.beginPath(); ctx.moveTo(540 + Math.cos(a) * r0, 1180 + Math.sin(a) * r0 * 0.6); ctx.lineTo(540 + Math.cos(a) * (r0 + 80), 1180 + Math.sin(a) * (r0 + 80) * 0.6); ctx.stroke(); } }
    // él sube encima del bloque lima: brazo arriba
    if (t >= ta + 0.45) { const p = mix(breathe(PS.stand, t, 0.6), PS.victory, smooth(prog(t, ta + 0.45, ta + 0.8))), k = 0.95, hip = [540, 1180 - 130 - supportDepth(p) / MPU * k]; const J = fig(hip, k, p, { mood: 'fierce', fr }); stickHead(J); }
    RESERVED.push([150, 560, 990, 1340]);
  }
  ctx.restore();
  grain(1);
}
// overlays sobre el 3D: contador de publicaciones del novato, INTENTO #n en la escalera, ventanas abiertas → 48:00:00, ROUND 1, el remate final
function overlays(t, set, fr) {
  const box = (txt, y, bg, fg, t0, size = 64, rot = -0.02) => { const e = 1 + 0.3 * (1 - easeOut(prog(t, t0, t0 + 0.12))); ctx.save(); ctx.translate(540, y); ctx.scale(e, e); ctx.rotate(rot); ctx.font = `900 ${size}px ${SANS}`; ctx.letterSpacing = '-1px'; const w = ctx.measureText(txt).width + 60; ctx.fillStyle = bg; ctx.fillRect(-w / 2, -size * 0.75, w, size * 1.5); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = fg; ctx.fillText(txt, 0, 4); ctx.letterSpacing = '0px'; ctx.restore(); return [540 - w / 2 - 20, y - size, 540 + w / 2 + 20, y + size]; };
  if (set === 'race' && t >= EV.mitad) {
    if (t >= EV.dos) return box('+2 AÑOS DE VENTAJA', 560, PK.mag, PK.coal, EV.dos, 66);
    const n = Math.max(1, Math.min(10, 1 + Math.floor(9 * prog(t, EV.publico, EV.dos - 0.4))));
    return box(`#${n} PUBLICADO`, 560, PK.fire, PK.coal, EV.publico + Math.floor(9 * prog(t, EV.publico, EV.dos - 0.4)) / 9 * (EV.dos - 0.4 - EV.publico), 64);
  }
  if (set === 'stairs' && STAIR_W.plan) {
    const FE = STAIR_W.plan.FE, kk = FE.filter((e) => t >= e.t).length; if (!kk) return null;
    const n = kk === 1 ? 1 : Math.round(1 + 99 * Math.pow((kk - 1) / (FE.length - 1), 1.6));
    return box(`INTENTO #${n}`, 560, n === 1 ? PK.mag : n >= 90 ? PK.gold : PK.fire, PK.coal, FE[kk - 1].t, 64);
  }
  if (set === 'close') {
    if (t >= EV.h48) {
      const el = (t - EV.h48) * 3600, rem = Math.max(0, 48 * 3600 - el), hh = String(Math.floor(rem / 3600)).padStart(2, '0'), mm = String(Math.floor(rem / 60) % 60).padStart(2, '0'), ss = String(Math.floor(rem) % 60).padStart(2, '0');
      const r1 = box(`${hh}:${mm}:${ss}`, 560, PK.coal, PK.mag, EV.h48, 96, 0);
      if (t >= EV.fea) { const r2 = box('VERSIÓN 1 · FEA', 720, PK.fire, PK.coal, EV.fea, 56, 0.02); return [r1[0], r1[1], r1[2], r2[3]]; }
      return r1;
    }
    const open = t < EV.cierra ? 10 : Math.max(0, 10 - Math.floor((t - EV.cierra) / 0.11));
    return box(`TUTORIALES ABIERTOS: ${open}`, 560, PK.cyan, PK.cream, T.CLOSE, 54);
  }
  if (set === 'ring' && t >= EV.campana && t < EV.campana + 1.3) return box('ROUND 1', 560, PK.cream, PK.coal, EV.campana, 90, 0);
  if (set === 'final' && t >= T.FINAL + 0.2) return [110, 200, 970, 600];
  return null;
}
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { stac: 'cream', toy: 'blue', phone: 'dark', desp: 'orange', typo: 'cream', crush: 'dark' };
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
  if (bg === 'cream') return { base: PK.coal, mag: PK.mag, cyan: PK.cyan, fire: PK.coal, hl: true, serif: PK.cyan, shadow: null };
  if (bg === 'blue') return { base: PK.cream, mag: PK.mag, cyan: PK.fire, fire: PK.fire, serif: PK.fire, shadow: 'rgba(7,8,13,0.4)' };
  if (bg === 'orange') return { base: PK.cream, mag: PK.coal, cyan: PK.coal, fire: PK.coal, shadow: 'rgba(7,8,13,0.3)' };
  if (bg === 'lime') return { base: PK.coal, mag: PK.mag, cyan: PK.violet, fire: PK.mag, shadow: null };
  if (bg === 'magY') return { base: PK.fire, mag: PK.coal, cyan: PK.cream, fire: PK.fire, shadow: 'rgba(7,8,13,0.35)' };
  if (bg === 'yel') return { base: PK.coal, mag: PK.mag, cyan: PK.coal, fire: PK.mag, serif: PK.mag, shadow: null };
  if (bg === 'fire') return { base: PK.coal, mag: PK.mag, cyan: PK.cyan, fire: PK.mag, shadow: null };
  if (bg === 'fireOld') return { base: PK.cream, mag: PK.coal, cyan: PK.coal, fire: PK.coal, shadow: 'rgba(7,8,13,0.3)' };
  return { base: PK.cream, mag: PK.mag, cyan: '#6a9cff', fire: PK.fire, shadow: 'rgba(7,8,13,0.9)' };
}
let LAST_SUB = null;
function layoutSub(b) {
  const P = parseSub(b.text), maxW = W - SAFE.left - SAFE.right - 40;
  const one = !P.serif && P.words.length === 1, size = P.serif ? 96 : one ? (/CONSTRUYENDO|INFORMACIÓN|PUBLICADO|PREPARARTE|DESPIERTA|SÍGUEME|ARREGLAS|TUTORIAL|LIBRETA|BONITOS/.test(b.text) ? 160 : 190) : 118;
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
  const sh = shotAt(t).i, prefs = set === 'final' ? ['bottom', 'low', 'top'] : set === 'close' || set === 'race' || set === 'stairs' ? ['top', 'bottom', 'low'] : FLAT[set] ? (idx % 2 ? ['bottom', 'top'] : ['top', 'bottom']) : sh % 2 ? ['bottom', 'top', 'low', 'upper'] : ['top', 'bottom', 'upper', 'low'];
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
// ------------------------------------------------------------------ el cierre: 48 HORAS · VERSIÓN 1 / ¡SUBE AL RING HOY!
function finalTitle(t, fr) {
  const t0 = T.FINAL + 0.2; if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 330); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 150px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s = Math.min(1, 830 / ctx.measureText('48 HORAS · VERSIÓN 1').width); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillText('48 HORAS · VERSIÓN 1', 8, 8); ctx.fillStyle = PK.cream; ctx.fillText('48 HORAS · VERSIÓN 1', 0, 0);
  ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 500); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.mag; ctx.fillRect(-415, -72, 830, 144);
  ctx.font = `900 110px ${SANS}`; ctx.letterSpacing = '-1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 790 / ctx.measureText('¡SUBE AL RING HOY!').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.coal; ctx.fillText('¡SUBE AL RING HOY!', 0, 6);
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { office: '#eef2ff', wall: '#f2f2ff', close: '#eef2ff', race: '#fff0ea', stairs: '#fff8ec', ring: '#fff2ee', final: '#fff2ee' };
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
    if (set === 'wall' && t >= EV.sil[0]) { const p = S(V3(0.15, 0.53, 0.47)); hl.push([p[0], p[1], 420, '255,85,0', 0.5 * (0.7 + 0.3 * Math.sin(t * 30))]); }
    if (set === 'stairs') { const p = S(V3(STAIR_X + 8.5, 4.4, 0)); hl.push([p[0], p[1], 700, '255,195,0', 0.15 + 0.3 * kin(t)]); }
    if (set === 'close' && t >= EV.h48) { const p = S(A.hip); hl.push([p[0], p[1], 520, '255,85,0', 0.35 * pulse(t, EV.h48, 0.8) + 0.12]); }
    if (set === 'ring' || set === 'final') { const p = S(V3(A.hip.x, RING_H + 4.2, -0.6)); hl.push([p[0], p[1], 600, '255,224,192', 0.25 + 0.3 * (t >= EV.campana ? pulse(t, EV.campana, 0.8) : 0)]); }
    for (const h of hl) halo(...h);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set] || '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    vignette(0.55);
    grain(0.35);
  }
  // destellos: flash crema de 3 cuadros con la primera llamarada; flash lima en la onda expansiva
  for (const [tt, c] of [[EV.drop, '255,85,0'], [EV.aplasta, '184,255,0'], [EV.campana, '244,239,234'], [EV.subido, '255,85,0'], [T.STAC, '27,92,255']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr); if (o) RESERVED.push(o); }
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return null; };
  const bdg = (txt, rot, cr, t0, sc = 1) => { const y = bY(60); if (y) RESERVED.push(badge(txt, 540, y, rot, cr, t0, t, fr, sc)); };
  if (set === 'office' && t >= EV.borrador) bdg('[ BORRADORES: 0 ]', -0.03, true, EV.borrador);
  if (set === 'wall' && t >= EV.panico && t < EV.escondes) bdg('[ MIEDO AL RIDÍCULO ]', 0.02, true, EV.panico, 0.85);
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
