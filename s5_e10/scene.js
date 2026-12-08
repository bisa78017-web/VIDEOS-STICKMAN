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

// ------------------------------------------------------------------ paleta GRAN FINAL T5 (E10: negro total, rojo alarma, amarillo eléctrico, violeta neón, crema, oro kintsugi)
// claves de color del póster: mag = rojo alarma, fire = amarillo eléctrico, cyan = violeta neón; gold = oro
const PK = { coal: '#07070B', mag: '#FF1E27', fire: '#FFE600', cyan: '#9D4EDD', violet: '#9D4EDD', cream: '#F5F0E8', gold: '#FFB703', yellow: '#FFE600', red: '#FF1E27' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const APT_X = 0, VOID_X = 60, FIELD_X = 120, ROOF_X = 180, WALL_Z = -2.4;
const DESK_X = FIELD_X - 0.55, DESK_TOP = 0.72, SEAT_H = 0.42;
const neonM = (c, o = 1) => new THREE.MeshBasicMaterial({ color: col(c), transparent: o < 1, opacity: o, toneMapped: false });
// ------------------------------------------------------------------ 3d. el departamento de noche: ventanal a la ciudad violeta, neón rojo, sofá, tele encendida, reloj 23:47
const APT_G = new THREE.Group(); scene.add(APT_G);
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), stdM('#ffffff', { map: tiled(T_WOOD, 6, 4), color: col('#3a2a40'), roughness: 0.45 })); floor.rotation.x = -Math.PI / 2; floor.position.set(APT_X + 1, 0, -0.5); APT_G.add(floor);
  const wallM = stdM('#ffffff', { map: tiled(T_WALL, 5, 2), color: col('#2a1a40') });
  box(APT_G, wallM, APT_X - 7, APT_X - 0.9, 0, 4, WALL_Z - 0.2, WALL_Z); box(APT_G, wallM, APT_X + 2.9, APT_X + 8, 0, 4, WALL_Z - 0.2, WALL_Z);
  box(APT_G, wallM, APT_X - 0.9, APT_X + 2.9, 0, 0.6, WALL_Z - 0.2, WALL_Z); box(APT_G, wallM, APT_X - 0.9, APT_X + 2.9, 3.2, 4, WALL_Z - 0.2, WALL_Z);
  // ventanal con la ciudad violeta y la luna
  const city = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), basic(col('#c8a0ff'), { map: T_CITY })); city.position.set(APT_X + 1, 1.9, WALL_Z - 2.5); APT_G.add(city);
  glowSprite(APT_G, APT_X + 2.2, 2.9, WALL_Z - 2.4, 0.5, '#f0e0ff', 0.9);
  const fr = stdM('#0c0a12', { roughness: 0.5 }); for (const x of [APT_X - 0.9, APT_X + 1.0, APT_X + 2.9]) box(APT_G, fr, x - 0.04, x + 0.04, 0.6, 3.2, WALL_Z - 0.15, WALL_Z + 0.02); box(APT_G, fr, APT_X - 0.9, APT_X + 2.9, 1.88, 1.94, WALL_Z - 0.15, WALL_Z + 0.02);
  // tiras de neón violeta (techo) y roja (zócalo)
  box(APT_G, neonM('#b070ff'), APT_X - 6, APT_X + 7, 3.9, 3.94, WALL_Z + 0.02, WALL_Z + 0.06); box(APT_G, neonM('#FF1E27'), APT_X - 6, APT_X + 7, 0.04, 0.07, WALL_Z + 0.02, WALL_Z + 0.06);
  for (const x of [-4, -1, 2, 5]) glowSprite(APT_G, APT_X + x, 3.8, WALL_Z + 0.2, 2.6, '#9D4EDD', 0.35);
  // sofá, mesa de centro con tazas y control, lámpara de pie, planta
  const sof = stdM('#3a2446', { roughness: 0.9 }); box(APT_G, sof, APT_X - 3.6, APT_X - 1.6, 0.15, 0.5, -1.9, -1.0); box(APT_G, sof, APT_X - 3.6, APT_X - 1.6, 0.5, 1.0, -1.95, -1.7); box(APT_G, sof, APT_X - 3.7, APT_X - 3.5, 0.15, 0.75, -1.95, -1.0); box(APT_G, sof, APT_X - 1.7, APT_X - 1.5, 0.15, 0.75, -1.95, -1.0);
  box(APT_G, stdM('#FF1E27', { roughness: 0.9 }), APT_X - 3.3, APT_X - 2.9, 0.5, 0.85, -1.7, -1.55);
  box(APT_G, darkWood, APT_X - 3.0, APT_X - 1.9, 0.38, 0.42, -0.6, -0.1); for (const [x, z] of [[-2.95, -0.55], [-1.95, -0.55], [-2.95, -0.15], [-1.95, -0.15]]) box(APT_G, metalM, APT_X + x - 0.02, APT_X + x + 0.02, 0, 0.38, z - 0.02, z + 0.02);
  cyl(APT_G, stdM('#F5F0E8'), APT_X - 2.7, 0.42, 0.52, -0.35, 0.04, 0.045, 12); cyl(APT_G, stdM('#FFE600'), APT_X - 2.4, 0.42, 0.52, -0.4, 0.04, 0.045, 12);
  cyl(APT_G, metalM, APT_X - 4.2, 0, 1.6, -1.6, 0.02, 0.02, 8); const shade = cyl(APT_G, stdM('#F5F0E8', { emissive: col('#ffcc88'), emissiveIntensity: 0.8 }), APT_X - 4.2, 1.6, 1.85, -1.6, 0.18, 0.1, 16); glowSprite(APT_G, APT_X - 4.2, 1.72, -1.5, 1.2, '#ffb060', 0.5);
  cyl(APT_G, stdM('#c86a40'), APT_X + 3.6, 0, 0.4, -1.8, 0.18, 0.22, 14); for (let k = 0; k < 7; k++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.7, 5), stdM('#2a6a3a')); l.position.set(APT_X + 3.6 + Math.cos(k) * 0.1, 0.7, -1.8 + Math.sin(k) * 0.1); l.rotation.set(Math.sin(k) * 0.4, 0, Math.cos(k) * 0.4); APT_G.add(l); }
  // tele encendida con el feed
  box(APT_G, stdM('#07070B', { metalness: 0.6 }), APT_X + 3.3, APT_X + 5.1, 1.2, 2.25, WALL_Z, WALL_Z + 0.06);
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.95), basic(col('#ffffff'), { map: labelTex([{ t: '▶ SIGUIENTE EPISODIO', size: 60, y: 140, c: '#F5F0E8' }, { t: 'en 3... 2... 1...', size: 44, y: 230, c: '#FFE600' }], 640, 360, { bg: '#4a1a70' }) })); tv.position.set(APT_X + 4.2, 1.725, WALL_Z + 0.065); APT_G.add(tv);
  glowSprite(APT_G, APT_X + 4.2, 1.7, WALL_Z + 0.3, 2.4, '#9D4EDD', 0.45);
  // reloj de pared 23:47 y estante
  const clk = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.32), basic(col('#ffffff'), { map: labelTex([{ t: '23:47', size: 110, y: 64, c: '#FF1E27' }], 320, 128, { bg: '#07070B' }) })); clk.position.set(APT_X - 2.6, 2.7, WALL_Z + 0.02); APT_G.add(clk);
  for (let s = 0; s < 2; s++) { box(APT_G, darkWood, APT_X - 6.2, APT_X - 4.6, 1.2 + s * 0.6, 1.24 + s * 0.6, WALL_Z, WALL_Z + 0.3); for (let k = 0; k < 8; k++) box(APT_G, stdM(['#FF1E27', '#9D4EDD', '#FFE600', '#F5F0E8'][(k + s) % 4]), APT_X - 6.15 + k * 0.19, APT_X - 6.0 + k * 0.19, 1.24 + s * 0.6, 1.55 + s * 0.6, WALL_Z + 0.04, WALL_Z + 0.26); }
  // alfombra
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.4, 40), stdM('#4a1a50', { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(APT_X + 0.4, 0.004, 0); APT_G.add(rug);
}
const aptKey = new THREE.SpotLight(col('#d8b8ff'), 0, 10, 0.7, 0.6, 1.2); aptKey.position.set(APT_X + 1.5, 3.6, 2.4); aptKey.target.position.set(APT_X + 0.3, 1.0, 0); APT_G.add(aptKey, aptKey.target);
const aptRed = plight(APT_G, '#FF1E27', 0, 6, APT_X - 1.5, 0.6, 1.2), aptTV = plight(APT_G, '#9D4EDD', 0, 7, APT_X + 3.8, 1.7, -1.4);
// ------------------------------------------------------------------ 3d. la arena del algoritmo: suelo de rejilla violeta, el OJO gigante, 60 hojas de calendario en llamas, las tres pantallas y el cofre del futuro
const VOID_G = new THREE.Group(); scene.add(VOID_G);
const SHEETS = [], SCREENS = [], CHEST_PARTS = [];
let EYE = null, IRIS = null, CHEST_LID = null, CHEST_SIGN = null, PLAT_RING = null;
const gridTex = (() => { const [c, g] = canvas(512, 512); g.fillStyle = '#07070B'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#5a2a90'; g.lineWidth = 3; for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, 512); g.moveTo(0, k * 64); g.lineTo(512, k * 64); g.stroke(); } const t = cvTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(20, 12); return t; })();
const sheetTex = (n) => labelTex([{ t: 'DÍA', size: 60, y: 70, c: '#F5F0E8' }, { t: String(n), size: 150, y: 190, c: '#F5F0E8' }], 256, 300, { bg: '#c8281e' });
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 36), stdM('#ffffff', { map: gridTex, roughness: 0.35, metalness: 0.5, emissive: col('#ffffff'), emissiveMap: gridTex, emissiveIntensity: 0.5 })); fl.rotation.x = -Math.PI / 2; fl.position.set(VOID_X, 0, -6); VOID_G.add(fl);
  cyl(VOID_G, stdM('#14101c', { metalness: 0.7, roughness: 0.3 }), VOID_X, 0, 0.08, 0, 1.3, 1.35, 48);
  PLAT_RING = new THREE.Mesh(new THREE.TorusGeometry(1.33, 0.025, 8, 64), neonM('#FF1E27')); PLAT_RING.rotation.x = Math.PI / 2; PLAT_RING.position.set(VOID_X, 0.08, 0); VOID_G.add(PLAT_RING);
  // el OJO del algoritmo: esclerótica, iris violeta-rojo con anillos, pupila, aro rojo y rayos
  const EX = VOID_X + 0.8, EY = 3.7, EZ = -8;
  EYE = new THREE.Group(); EYE.position.set(EX, EY, EZ); VOID_G.add(EYE);
  const scl = new THREE.Mesh(new THREE.SphereGeometry(2.4, 48, 32), stdM('#e8e0f0', { roughness: 0.3, metalness: 0.1, emissive: col('#401060'), emissiveIntensity: 0.4 })); scl.scale.z = 0.5; EYE.add(scl);
  const irisT = (() => { const [c, g] = canvas(512, 512); const gr = g.createRadialGradient(256, 256, 40, 256, 256, 250); gr.addColorStop(0, '#FF1E27'); gr.addColorStop(0.45, '#9D4EDD'); gr.addColorStop(0.9, '#2a0a40'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,230,0,0.5)'; g.lineWidth = 3; for (let k = 0; k < 60; k++) { const a = k / 60 * Math.PI * 2; g.beginPath(); g.moveTo(256 + Math.cos(a) * 90, 256 + Math.sin(a) * 90); g.lineTo(256 + Math.cos(a) * 230, 256 + Math.sin(a) * 230); g.stroke(); }
    g.fillStyle = '#07070B'; g.beginPath(); g.arc(256, 256, 80, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(220, 215, 22, 0, 7); g.fill(); return cvTex(c); })();
  IRIS = new THREE.Mesh(new THREE.CircleGeometry(1.55, 48), new THREE.MeshBasicMaterial({ map: irisT, transparent: true, toneMapped: false })); IRIS.position.z = 1.22; EYE.add(IRIS);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.08, 10, 80), neonM('#FF1E27')); rim.scale.y = 0.62; rim.position.z = 0.4; EYE.add(rim);
  const rim2 = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.04, 8, 80), neonM('#9D4EDD')); rim2.scale.y = 0.62; rim2.position.z = 0.2; EYE.add(rim2);
  glowSprite(VOID_G, EX, EY, EZ + 0.5, 9, '#9D4EDD', 0.45); glowSprite(VOID_G, EX, EY, EZ + 1.5, 4, '#FF1E27', 0.4);
  // cables/raíces del algoritmo que bajan al suelo
  const cab = stdM('#1a1024', { metalness: 0.6, roughness: 0.4 });
  for (let k = 0; k < 9; k++) { const a = (k / 8 - 0.5) * 2.4; rod(VOID_G, cab, V3(EX + Math.sin(a) * 2.2, EY - 1.0 * Math.cos(a) - 0.4, EZ + 0.3), V3(EX + Math.sin(a) * 6, 0, EZ + 2.5 + Math.cos(a)), 0.09, 8); }
  // columnas de datos a los lados
  for (let k = 0; k < 10; k++) { const x = VOID_X - 9 + k * 2.1 + (k > 4 ? 3 : 0), z = -5 - (k % 3) * 1.5, h = 3 + (k % 4) * 1.2; box(VOID_G, stdM('#0c0a14', { metalness: 0.6, roughness: 0.4 }), x - 0.25, x + 0.25, 0, h, z - 0.25, z + 0.25); box(VOID_G, neonM(k % 2 ? '#9D4EDD' : '#FF1E27'), x - 0.27, x + 0.27, h - 0.05, h, z - 0.27, z + 0.27); }
  // 60 hojas de calendario en llamas
  const T6 = [1, 7, 14, 23, 38, 60].map(sheetTex);
  for (let k = 0; k < 60; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.3), new THREE.MeshBasicMaterial({ map: T6[k % 6], transparent: true, toneMapped: false, side: THREE.DoubleSide })); m.renderOrder = 5; VOID_G.add(m); const fl2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: col('#ff7020'), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); fl2.scale.set(0.45, 0.45, 1); m.add(fl2); SHEETS.push(m); }
  // las tres pantallas parásitas: SERIES, CHISMES, PELEAS
  const scrT = [
    labelTex([{ t: '▶', size: 150, y: 140, c: '#F5F0E8' }, { t: 'SERIES', size: 90, y: 300, c: '#F5F0E8' }, { t: 'T4 · EP 9 de 10', size: 40, y: 380, c: '#FFE600' }], 640, 420, { bg: '#5a1a90' }),
    labelTex([{ t: '¿¿VISTE LO DE??', size: 52, y: 110, c: '#07070B' }, { t: 'CHISMES', size: 96, y: 240, c: '#07070B' }, { t: '+99 mensajes', size: 44, y: 350, c: '#07070B' }], 640, 420, { bg: '#FF1E27' }),
    labelTex([{ t: '@tú vs @él', size: 56, y: 110, c: '#FF1E27' }, { t: 'PELEAS', size: 96, y: 240, c: '#07070B' }, { t: 'responder (47)', size: 44, y: 350, c: '#07070B' }], 640, 420, { bg: '#FFE600' }),
  ];
  scrT.forEach((tx, i) => { const g = new THREE.Group(); const fr2 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 0.06), stdM('#07070B', { metalness: 0.7, roughness: 0.3 })); g.add(fr2); const s = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.92), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false, transparent: true })); s.position.z = 0.035; g.add(s); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: col(['#9D4EDD', '#FF1E27', '#FFE600'][i]), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); gl.scale.set(3, 2.2, 1); gl.position.z = -0.1; g.add(gl); g.userData = { s, gl }; VOID_G.add(g); SCREENS.push(g); });
  // el cofre del futuro (oro apagado) y su letrero
  const goldM = stdM('#ffffff', { map: T_GOLD, metalness: 0.9, roughness: 0.3, color: col('#b08a30') });
  CHEST_PARTS.push(box(VOID_G, goldM, VOID_X - 2.3, VOID_X - 1.5, 0, 0.5, -0.6, -0.1));
  CHEST_LID = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 0.52), goldM); CHEST_LID.position.set(VOID_X - 1.9, 0.56, -0.35); VOID_G.add(CHEST_LID);
  CHEST_PARTS.push(box(VOID_G, stdM('#2a1a08'), VOID_X - 1.96, VOID_X - 1.84, 0.3, 0.46, -0.105, -0.09));
  CHEST_SIGN = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.34), new THREE.MeshBasicMaterial({ map: labelTex([{ t: '[ 00:00 — TU FUTURO ]', size: 64, y: 64, c: '#FFB703' }], 640, 128, { bg: '#07070B' }), transparent: true, toneMapped: false })); CHEST_SIGN.position.set(VOID_X - 1.9, 1.05, -0.35); VOID_G.add(CHEST_SIGN);
}
const voidKey = new THREE.SpotLight(col('#e0c8ff'), 0, 12, 0.6, 0.6, 1.2); voidKey.position.set(VOID_X + 1.5, 5, 3); voidKey.target.position.set(VOID_X, 0.8, 0); VOID_G.add(voidKey, voidKey.target);
const eyeL = plight(VOID_G, '#FF1E27', 0, 14, VOID_X + 0.8, 3.0, -5.5), scrL = plight(VOID_G, '#9D4EDD', 0, 6, VOID_X + 1.8, 1.8, -0.4);
// ------------------------------------------------------------------ 3d. el campo de la hora sagrada: reloj monumental 01:00, caja negra MODO AVIÓN, escritorio, y los 365 bloques que levantan FÍSICO / NEGOCIO / HABILIDAD
const FIELD_G = new THREE.Group(); scene.add(FIELD_G);
const MONS = [{ name: 'FÍSICO', x: FIELD_X + 6.5 }, { name: 'NEGOCIO', x: FIELD_X + 11.0 }, { name: 'HABILIDAD', x: FIELD_X + 15.5 }];
const BLOCKS = []; let BLK = null, CLOCK_FACE = null, PHONE_BOX = null, MON_SIGNS = [];
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), stdM('#ffffff', { map: tiled(T_STONE, 40, 16), color: col('#2a2434'), roughness: 0.6 })); fl.rotation.x = -Math.PI / 2; fl.position.set(FIELD_X + 10, 0, -10); FIELD_G.add(fl);
  // reloj monumental dorado/crema 01:00
  const goldM = stdM('#ffffff', { map: T_GOLD, metalness: 0.95, roughness: 0.25, color: col('#ffd070') });
  const cx = FIELD_X + 0.3, cy = 3.0, cz = -4.2;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.3, 64), goldM); disc.rotation.x = Math.PI / 2; disc.position.set(cx, cy, cz); FIELD_G.add(disc);
  CLOCK_FACE = new THREE.Mesh(new THREE.CircleGeometry(1.85, 64), new THREE.MeshBasicMaterial({ map: (() => { const [c, g] = canvas(1024, 1024); g.fillStyle = '#F5F0E8'; g.beginPath(); g.arc(512, 512, 512, 0, 7); g.fill(); g.fillStyle = '#07070B'; for (let k = 0; k < 60; k++) { const a = k / 60 * Math.PI * 2, r0 = k % 5 ? 440 : 400; g.save(); g.translate(512, 512); g.rotate(a); g.fillRect(-(k % 5 ? 4 : 10), -480, k % 5 ? 8 : 20, 480 - r0); g.restore(); } g.font = '900 300px "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#07070B'; g.fillText('01:00', 512, 520); g.font = '900 70px "DejaVu Sans", sans-serif'; g.fillStyle = '#FFB703'; g.fillText('HORA SAGRADA', 512, 720); return cvTex(c); })(), toneMapped: false }));
  CLOCK_FACE.position.set(cx, cy, cz + 0.16); FIELD_G.add(CLOCK_FACE);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.12, 12, 80), goldM); ring.position.set(cx, cy, cz + 0.16); FIELD_G.add(ring);
  box(FIELD_G, goldM, cx - 0.2, cx + 0.2, 0, cy - 2.0, cz - 0.15, cz + 0.05); box(FIELD_G, goldM, cx - 1.2, cx + 1.2, 0, 0.3, cz - 0.6, cz + 0.6);
  glowSprite(FIELD_G, cx, cy, cz - 0.3, 8.5, '#FFB703', 0.5);
  // caja negra con el celular encerrado: MODO AVIÓN
  PHONE_BOX = new THREE.Group(); PHONE_BOX.position.set(FIELD_X + 0.55, 0, -1.7); PHONE_BOX.rotation.y = -0.3; glowSprite(FIELD_G, FIELD_X + 0.55, 0.75, -1.6, 1.3, '#FF1E27', 0.45); FIELD_G.add(PHONE_BOX);
  const bx = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.7), stdM('#07070B', { metalness: 0.7, roughness: 0.35 })); bx.position.y = 0.275; PHONE_BOX.add(bx);
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), basic(col('#ffffff'), { map: labelTex([{ t: 'MODO AVIÓN', size: 44, y: 54, c: '#FF1E27' }], 320, 104, { bg: '#07070B' }) })); lbl.position.set(0, 0.32, 0.355); PHONE_BOX.add(lbl);
  const lockM = stdM('#c8c8d0', { metalness: 0.9, roughness: 0.2 }); const lk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.05), lockM); lk.position.set(0, 0.12, 0.37); PHONE_BOX.add(lk); const sh = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 8, 16, Math.PI), lockM); sh.position.set(0, 0.185, 0.37); PHONE_BOX.add(sh);
  // escritorio y banco de la hora sagrada (libreta abierta, lámpara)
  box(FIELD_G, darkWood, DESK_X - 0.45, DESK_X + 0.45, DESK_TOP - 0.04, DESK_TOP, -0.35, 0.25); for (const [x, z] of [[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.2], [0.4, 0.2]]) box(FIELD_G, metalM, DESK_X + x - 0.025, DESK_X + x + 0.025, 0, DESK_TOP - 0.04, z - 0.025, z + 0.025);
  const nb = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.28), stdM('#ffffff', { map: labelTex([{ t: 'PLAN · DÍA 1', size: 40, y: 50, c: '#07070B' }, { t: '— — — —', size: 40, y: 120, c: '#9D4EDD' }], 320, 220, { bg: '#F5F0E8' }), roughness: 0.9, metalness: 0 })); nb.rotation.x = -Math.PI / 2; nb.position.set(DESK_X + 0.1, DESK_TOP + 0.003, -0.05); FIELD_G.add(nb);
  cyl(FIELD_G, metalM, DESK_X - 0.35, DESK_TOP, DESK_TOP + 0.4, -0.25, 0.015, 0.015, 8); glowSprite(FIELD_G, DESK_X - 0.3, DESK_TOP + 0.38, -0.18, 0.7, '#ffcc66', 0.6);
  box(FIELD_G, darkWood, DESK_X - 1.05, DESK_X - 0.6, SEAT_H - 0.04, SEAT_H, -0.2, 0.2); for (const [x, z] of [[-1.0, -0.15], [-0.65, -0.15], [-1.0, 0.15], [-0.65, 0.15]]) box(FIELD_G, metalM, DESK_X + x - 0.02, DESK_X + x + 0.02, 0, SEAT_H - 0.04, z - 0.02, z + 0.02);
  // los 365 bloques (instanciados): pesa gigante sobre pedestal, rascacielos, arco escalonado
  const T = [];
  const mon0 = MONS[0].x, mon1 = MONS[1].x, mon2 = MONS[2].x, S = 0.3, z0 = -2.6;
  for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) for (let j = 0; j < 2; j++) T.push([0, mon0 + (i - 2) * S, j * S + S / 2, z0 + (k - 2) * S]);         // pedestal 50
  for (let i = -5; i <= 5; i++) T.push([0, mon0 + i * S, 2 * S + S * 3.5, z0]);                                                                  // barra 11
  for (const sx of [-5, 5]) for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) T.push([0, mon0 + (sx + (sx > 0 ? i : -i)) * S, 2 * S + S * (2.5 + j), z0 + (k - 1) * S]); // discos 36
  for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) for (const sx of [-3, 3]) T.push([0, mon0 + sx * S, 2 * S + S * (2.5 + j), z0 + (k - 1) * S]); // collarines 18  -> 115
  for (let j = 0; j < 14; j++) for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) T.push([1, mon1 + (i - 1) * S, j * S + S / 2, z0 + (k - 1) * S]);     // torre 126
  const arc = []; for (let j = 0; j < 9; j++) for (const sx of [-4, 4]) for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) arc.push([2, mon2 + (sx + (sx > 0 ? i : -i)) * S * 0.9, j * S + S / 2, z0 + (k - 0.5) * S]); // pilares 72
  for (let i = -5; i <= 5; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) if (arc.length < 124) arc.push([2, mon2 + i * S * 0.9, (9 + j) * S + S / 2, z0 + (k - 0.5) * S]); // dintel
  while (arc.length < 124) arc.push([2, mon2 + (arc.length % 7 - 3) * S * 0.9, 11 * S + S / 2, z0]);
  T.push(...arc);
  T.forEach((b, i) => BLOCKS.push({ mon: b[0], p: V3(b[1], b[2], b[3]), c: col(['#FFB703', '#FFE600', '#9D4EDD', '#ffd070'][(i * 7) % 4]) }));
  BLK = new THREE.InstancedMesh(new THREE.BoxGeometry(S * 0.94, S * 0.94, S * 0.94), stdM('#ffffff', { roughness: 0.35, metalness: 0.5, emissive: col('#ffb000'), emissiveIntensity: 0.35 }), BLOCKS.length);
  BLOCKS.forEach((b, i) => BLK.setColorAt(i, b.c)); BLK.instanceMatrix.setUsage(THREE.DynamicDrawUsage); BLK.frustumCulled = false; FIELD_G.add(BLK);
  MON_SIGNS = MONS.map((m) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshBasicMaterial({ map: labelTex([{ t: m.name, size: 80, y: 64, c: '#07070B' }], 512, 128, { bg: '#FFE600' }), transparent: true, opacity: 0, toneMapped: false })); s.position.set(m.x, 0.25, -1.55); FIELD_G.add(s); return s; });
  // postes de luz a lo largo del camino
  for (let k = 0; k < 8; k++) { const x = FIELD_X + 3 + k * 2.6; cyl(FIELD_G, metalM, x, 0, 2.6, -1.3, 0.04, 0.04, 8); glowSprite(FIELD_G, x, 2.65, -1.25, 1.2, k % 2 ? '#9D4EDD' : '#FFB703', 0.55); }
}
const fieldKey = new THREE.DirectionalLight(col('#ffd8a0'), 0); fieldKey.position.set(FIELD_X + 4, 8, 6); scene.add(fieldKey);
const clockL = plight(FIELD_G, '#FFB703', 0, 12, FIELD_X + 0.3, 3.0, -2.5);
// ------------------------------------------------------------------ 3d. la azotea al amanecer: ciudad multicolor, antena con luz roja, tanque de agua, barandal
const ROOF_G = new THREE.Group(); scene.add(ROOF_G);
let SUNDISC = null;
{
  box(ROOF_G, stdM('#3a3440', { roughness: 0.9 }), ROOF_X - 6, ROOF_X + 6, -0.4, 0, -4, 2.5);
  const rail = stdM('#20202a', { metalness: 0.7, roughness: 0.3 });
  for (let x = ROOF_X - 6; x <= ROOF_X + 6; x += 0.6) box(ROOF_G, rail, x - 0.02, x + 0.02, 0, 0.9, -3.98, -3.94); box(ROOF_G, rail, ROOF_X - 6, ROOF_X + 6, 0.88, 0.92, -4.0, -3.92);
  cyl(ROOF_G, stdM('#5a4a3a'), ROOF_X - 3.6, 0, 1.6, -2.6, 0.7, 0.7, 20); cyl(ROOF_G, stdM('#3a2a20'), ROOF_X - 3.6, 1.6, 1.9, -2.6, 0.72, 0.1, 20);
  box(ROOF_G, stdM('#6a6a74', { metalness: 0.5 }), ROOF_X + 2.6, ROOF_X + 3.6, 0, 0.7, -3.2, -2.4); box(ROOF_G, stdM('#6a6a74', { metalness: 0.5 }), ROOF_X + 3.9, ROOF_X + 4.6, 0, 0.5, -3.2, -2.6);
  cyl(ROOF_G, rail, ROOF_X + 4.6, 0, 4.2, -1.8, 0.04, 0.04, 8); glowSprite(ROOF_G, ROOF_X + 4.6, 4.25, -1.8, 0.6, '#FF1E27', 0.9);
  // la ciudad: torres con ventanas de color
  const winTex = (c1) => { const [c, g] = canvas(128, 256); g.fillStyle = '#0c0a14'; g.fillRect(0, 0, 128, 256); const r = mulberry32(c1.length * 7); for (let y = 8; y < 256; y += 16) for (let x = 8; x < 128; x += 16) if (r() > 0.45) { g.fillStyle = r() > 0.7 ? '#FFE600' : c1; g.fillRect(x, y, 9, 10); } const t = cvTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const WT = ['#9D4EDD', '#FF1E27', '#FFB703'].map(winTex), r = mulberry32(17);
  for (let k = 0; k < 70; k++) { const x = ROOF_X - 40 + r() * 80, z = -10 - r() * 60, w = 2 + r() * 4, h = 6 + r() * 26, top = -6 + h * 0.5 - (z < -40 ? 0 : 6); const t = WT[k % 3].clone(); t.needsUpdate = true; t.repeat.set(w / 2, h / 4);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), stdM('#ffffff', { map: t, emissive: col('#ffffff'), emissiveMap: t, emissiveIntensity: 0.9, roughness: 0.6 })); m.position.set(x, top - h / 2, z); ROOF_G.add(m); }
  SUNDISC = glowSprite(ROOF_G, ROOF_X + 8, 4, -120, 40, '#FFB703', 0.9);
  glowSprite(ROOF_G, ROOF_X + 8, 4, -110, 90, '#FF1E27', 0.25);
}
const roofSun = new THREE.DirectionalLight(col('#ffc070'), 0); roofSun.position.set(ROOF_X + 8, 6, -40); scene.add(roofSun);
const roofFill = plight(ROOF_G, '#9D4EDD', 0, 8, ROOF_X - 2, 2, 2);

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

const T = { END: 67.4, PHONE: 6.6, NUKE: 12.63, EYE: 14.58, SCREENS: 25.1, SMASH: 39.76, CLOCK: 42.66, BUILD: 48.3, CLOSE: 55.45, FINAL: 62.2 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['stamps', 0], ['phone', 'PHONE'], ['nuke', 'NUKE'], ['eye', 'EYE'], ['screens', 'SCREENS'], ['smash', 'SMASH'], ['clock', 'CLOCK'], ['build', 'BUILD'], ['close', 'CLOSE'], ['final', 'FINAL']];
function setAt(t) { let s = 'stamps'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { stamps: 1, nuke: 1, smash: 1 };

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
  // E10
  dramatic: { lean: -14, head: -24, ua_l: -120, fa_l: -30, ua_r: 130, fa_r: 30, th_l: -16, sh_l: 0, th_r: 18, sh_r: -10 },
  faint: { lean: -20, head: -30, ua_l: 160, fa_l: 40, ua_r: 40, fa_r: 60, th_l: -10, sh_l: 0, th_r: 14, sh_r: -6 },
  checkWatch: { lean: 2, head: 22, ua_l: 64, fa_l: 104, ua_r: 8, fa_r: 16, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  hypno: { lean: 14, head: -16, ua_l: 6, fa_l: 4, ua_r: 4, fa_r: 6, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  phoneLook: { lean: 6, head: 24, ua_l: 50, fa_l: 70, ua_r: 50, fa_r: 70, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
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
// ------------------------------------------------------------------ coreografía del héroe (E10): la prueba en vivo con el celular, el ojo del algoritmo, las tres pantallas, la hora sagrada, los 365 bloques y la azotea
const BUILD_W = { plan: null };
function buildPlans() {
  const b = EV.steps.build;
  BUILD_W.plan = walkPlan([b[0], b[1], b[2]], FIELD_X + 3.0, 0.74, () => 0, true);
}
// brillo kintsugi: nace al reventar las pantallas y llega al máximo al cerrar la app
const kin = (t) => clamp(t < T.SMASH ? 0 : t < T.BUILD ? 0.55 + 0.15 * smooth(prog(t, T.CLOCK, T.BUILD)) : t < T.CLOSE ? 0.7 + 0.3 * smooth(prog(t, EV.h365, EV.destino)) : t < EV.cierra ? 0.45 : 1);
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0 });
// ---- el celular: plano 3D grande (estilizado) delante de la mano; las manos se dibujan encima
const PH_W = 0.26, PH_H = 0.47, PH_OFF = V3(0.42, 0.52, 0.16);
function phoneHold(t, set) {
  // devuelve { on, p (centro), lift (0..1) }
  if (set === 'phone') { if (t < EV.saca - 0.05) return { on: false }; const u = easeOut(prog(t, EV.saca - 0.05, EV.saca + 0.4)); return { on: true, lift: u }; }
  if (set === 'close') { const d = smooth(prog(t, EV.cierra + 0.9, EV.cierra + 1.5)); return { on: d < 0.99, lift: 1 - d }; }
  return { on: false };
}
// dónde toca el dedo (u, v en fracciones de la pantalla) y cuánto aprieta
function tapAt(t, set) {
  if (set === 'phone') {
    const taps = [[EV.abre, 0.22, 0.12], [EV.ajustes + 0.3, 0.22, 0.12], [EV.entra, 0.0, -0.12], [EV.pantalla, 0.0, -0.12], [EV.pantalla + 0.25, 0.0, 0.0], [EV.pantalla + 0.5, 0.0, 0.0], [EV.pantalla + 0.75, 0.0, 0.0]];
    let cur = taps[0], press = 0;
    for (const q of taps) { if (t >= q[0] - 0.35) cur = q; press = Math.max(press, win(t, q[0] - 0.08, q[0] + 0.12, 0.06)); }
    return { u: cur[1], v: cur[2], press, amt: smooth(prog(t, EV.saca + 0.3, EV.saca + 0.7)) };
  }
  if (set === 'close') {
    if (t < EV.cierra - 0.25) { const ph = ((t - T.CLOSE) * 1.25) % 1; return { u: 0.05, v: lerp(-0.3, 0.2, smooth(prog(ph, 0.1, 0.6))), press: ph > 0.1 && ph < 0.6 ? 1 : 0, amt: 1 }; }
    const e = easeOut(prog(t, EV.cierra - 0.05, EV.cierra + 0.35)); return { u: 0.05, v: lerp(-0.42, 0.75, e), press: e < 1 ? 1 : 0, amt: 1 - smooth(prog(t, EV.cierra + 0.5, EV.cierra + 0.9)) };
  }
  return { u: 0, v: 0, press: 0, amt: 0 };
}
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ, gy = 0;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  r.hold = null; r.tap = null;
  if (set === 'phone' || set === 'close') {
    // de pie en la sala con el celular: el dedo toca AJUSTES → TIEMPO EN PANTALLA; en el cierre, desliza la app hacia arriba
    x = APT_X + 0.15;
    const ph = phoneHold(t, set);
    p = breathe(ph.on ? PS.phoneLook : PS.stand, t, 0.5);
    if (set === 'phone' && t < EV.saca) { p = mix(breathe(PS.stand, t, 0.6), PS.recoil, win(t, T.PHONE, EV.saca, 0.15) * 0.7); r.mood = 'shock'; }
    else r.mood = set === 'close' ? (t >= EV.cierra + 0.3 ? 'fierce' : t >= EV.milagro ? 'focus' : 'numb') : 'focus';
    if (set === 'close' && t >= EV.cierra + 0.9) p = mix(p, breathe(PS.power, t, 0.6), smooth(prog(t, EV.cierra + 0.9, EV.cierra + 1.4)));
    y = supportDepth(p) + 0.02; plant(x, 0, z);
    if (ph.on) {
      const base = V3(x, y, z).add(PH_OFF), pocket = V3(x + 0.12, y - 0.05, z - 0.07), P = pocket.clone().lerp(base, ph.lift);
      r.hold = { p: P, lift: ph.lift };
      r.ikW.push({ side: 'l', amt: 1, w: P.clone().add(V3(-0.05, -PH_H * 0.42, 0)) });
      const tp = tapAt(t, set);
      if (tp.amt > 0.01) r.ikW.push({ side: 'r', amt: tp.amt, w: P.clone().add(V3(tp.u * PH_W * 0.5 + 0.02, -PH_H * 0.1, -0.16)) });
      r.tap = { P, ...tp };
    }
  } else if (set === 'eye') {
    // sobre la plataforma frente al OJO: hipnotizado; las hojas del calendario le salen del pecho; «ocupadísimo» mirando el reloj de pulsera
    x = VOID_X - 0.2; gy = 0.08; const cw = win(t, EV.juras, EV.deja - 0.1, 0.25);
    p = mix(breathe(PS.hypno, t, 0.5), PS.checkWatch, cw); p.head += 4 * Math.sin(t * 1.3);
    y = gy + supportDepth(p) + 0.02; plant(x, gy, z); r.mood = cw > 0.5 ? 'smug' : 'numb';
  } else if (set === 'screens') {
    // frente a SERIES / CHISMES / PELEAS; «¡DEJA DE MENTIRTE!» lo sacude; con «una maldita hora» se gira al cofre del futuro y lo señala
    x = VOID_X - 0.2; gy = 0.08;
    const jolt = win(t, EV.deja - 0.05, EV.deja + 0.7, 0.12), turn = t >= EV.pero + 0.2;
    p = breathe(PS.hypno, t, 0.5); p.head = 0;
    if (t >= EV.deja - 0.05 && t < EV.encuentras) p = mix(mix(breathe(PS.stand, t, 0.6), PS.recoil, jolt), PS.stand, 0);
    if (turn) { r.fs = -1; p = mix(breathe(PS.stand, t, 0.6), PS.point, smooth(prog(t, EV.maldita - 0.2, EV.maldita + 0.1))); if (t >= EV.construir) p = mix(p, breathe(PS.fists, t, 0.6), smooth(prog(t, EV.construir, EV.construir + 0.3))); }
    y = gy + supportDepth(p) + 0.02; plant(x, gy, z);
    r.mood = turn ? 'fierce' : t >= EV.deja - 0.05 && t < EV.encuentras ? (jolt > 0.3 ? 'shock' : 'unsure') : 'numb';
  } else if (set === 'clock') {
    // sentado en el banco frente al reloj 01:00: escribe en la libreta, el celular encerrado atrás
    x = DESK_X - 0.83; p = breathe(PS.sitWrite, t, 0.4); p.fa_r += 10 * Math.sin(t * 9); p.head += 3 * Math.sin(t * 2);
    y = SEAT_H + 0.035; r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.42, 0, z) }, { side: 'l', amt: 1, w: V3(x + 0.36, 0, z) }); r.mood = 'focus';
  } else if (set === 'build') {
    // camina de perfil mientras los 365 bloques levantan FÍSICO → NEGOCIO → HABILIDAD
    if (t < EV.steps.build[0] - 0.05) { x = FIELD_X + 3.0; p = breathe(PS.stand, t, 0.6); y = supportDepth(p) + 0.02; plant(x, 0, z); }
    else { const o = walkActor(r, BUILD_W.plan, t, PS.walkProud); x = o.x; y = o.y - 0.02; p = o.p; }
    r.mood = t >= EV.habilidad ? 'proud' : 'fierce';
  } else if (set === 'final') {
    // de pie en la azotea sobre la ciudad al amanecer: poder → brazos arriba con el golpe final
    x = ROOF_X; p = breathe(PS.power, t, 0.6); if (t >= EV.final - 0.1) p = mix(p, breathe(PS.victory, t, 0.6), smooth(prog(t, EV.final - 0.1, EV.final + 0.25)));
    y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = 'fierce';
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
MOOD.shock = { open: 0.7, wide: true, smile: -0.3 };

// ------------------------------------------------------------------ el celular 3D (pantalla viva: AJUSTES → TIEMPO EN PANTALLA; el feed que se cierra)
const [PH_CV, PH_G] = canvas(360, 652);
const PH_TEX = cvTex(PH_CV);
const PHONE = new THREE.Group(); scene.add(PHONE);
{
  const body = new THREE.Mesh(new THREE.BoxGeometry(PH_W + 0.02, PH_H + 0.02, 0.018), stdM('#07070B', { metalness: 0.7, roughness: 0.25 })); body.position.z = -0.011; PHONE.add(body);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(PH_W, PH_H), new THREE.MeshBasicMaterial({ map: PH_TEX, toneMapped: false })); PHONE.add(scr);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: col('#9D4EDD'), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); gl.scale.set(0.8, 0.9, 1); gl.position.z = -0.03; PHONE.add(gl);
}
function phoneUI(t, set) {
  const g = PH_G, w = 360, h = 652;
  g.save(); g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
  const F = (wt, s) => `${wt} ${s}px "DejaVu Sans", sans-serif`;
  const bar = () => { g.fillStyle = 'rgba(245,240,232,0.9)'; g.font = F(700, 20); g.textAlign = 'left'; g.fillText('23:47', 22, 24); g.textAlign = 'right'; g.fillText('▮▮▮ 12%', w - 18, 24); g.textAlign = 'center'; };
  if (set === 'phone') {
    if (t < EV.ajustes + 0.25) {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4a1a80'); gr.addColorStop(1, '#07070B'); g.fillStyle = gr; g.fillRect(0, 0, w, h); bar();
      g.font = F(900, 72); g.fillStyle = '#F5F0E8'; g.fillText('23:47', w / 2, 110);
      const C = ['#FF1E27', '#FFE600', '#9D4EDD', '#22c0ff', '#ff7ac0', '#44dd88'];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = 30 + c * 80, y = 200 + r * 96, gear = r === 1 && c === 3; g.fillStyle = gear ? '#8a8a96' : C[(r * 4 + c) % 6]; rrect(g, x, y, 60, 60, 14); g.fill();
        if (gear) { g.font = F(900, 40); g.fillStyle = '#F5F0E8'; g.fillText('⚙', x + 30, y + 32); g.font = F(700, 14); g.fillText('Ajustes', x + 30, y + 76); if (t >= EV.abre - 0.1) { g.strokeStyle = '#FFE600'; g.lineWidth = 5; rrect(g, x - 6, y - 6, 72, 72, 18); g.stroke(); } } }
    } else if (t < EV.entra + 0.2) {
      g.fillStyle = '#101018'; g.fillRect(0, 0, w, h); bar(); g.font = F(900, 40); g.fillStyle = '#F5F0E8'; g.textAlign = 'left'; g.fillText('Ajustes', 24, 80);
      const rows = [['Wi-Fi', '#22c0ff'], ['Notificaciones', '#FF1E27'], ['Sonidos', '#ff7ac0'], ['Batería', '#44dd88'], ['Tiempo en pantalla', '#9D4EDD']];
      rows.forEach(([lab, c], i) => { const y = 160 + i * 64 + (i === 4 ? 20 : 0); const hi = i === 4 && t >= EV.entra - 0.15; g.fillStyle = hi ? '#3a2a5a' : '#1c1c26'; g.fillRect(12, y - 28, w - 24, 56); g.fillStyle = c; rrect(g, 24, y - 18, 36, 36, 8); g.fill(); g.fillStyle = '#F5F0E8'; g.font = F(i === 4 ? 900 : 600, i === 4 ? 24 : 22); g.fillText(lab, 74, y + 1); g.fillStyle = '#6a6a7a'; g.fillText('›', w - 40, y); });
      g.textAlign = 'center';
    } else {
      g.fillStyle = '#0c0812'; g.fillRect(0, 0, w, h); bar();
      g.font = F(900, 28); g.fillStyle = '#F5F0E8'; g.fillText('TIEMPO EN PANTALLA', w / 2, 82);
      g.font = F(600, 20); g.fillStyle = '#a090c0'; g.fillText('Promedio diario', w / 2, 128);
      const sil = t >= EV.sil[0], u = clamp(prog(t, EV.entra + 0.2, EV.sil[0])) * 0.97;
      g.font = F(900, 86); g.fillStyle = sil ? '#FF1E27' : '#3a3050'; g.fillText(sil ? '?:??' : '--:--', w / 2, 230);
      for (let k = 0; k < 7; k++) { const hh = 40 + 120 * Math.abs(Math.sin(k * 1.7 + 1)) * Math.min(1, u * 1.3); g.fillStyle = k === 6 ? '#FF1E27' : '#5a2a90'; g.fillRect(40 + k * 42, 470 - hh, 30, hh); }
      g.fillStyle = '#2a2236'; rrect(g, 40, 510, w - 80, 22, 11); g.fill(); g.fillStyle = '#FFE600'; rrect(g, 40, 510, (w - 80) * u, 22, 11); g.fill();
      g.font = F(700, 20); g.fillStyle = '#F5F0E8'; g.fillText(sil ? 'Calculando...' : `Cargando ${Math.round(u * 100)}%`, w / 2, 570);
    }
  } else if (set === 'close') {
    // el feed infinito; con «Cierra» la ventana de la app sale disparada hacia arriba y queda la HORA SAGRADA
    const out = easeIn(prog(t, EV.cierra - 0.02, EV.cierra + 0.4));
    g.fillStyle = '#07070B'; g.fillRect(0, 0, w, h);
    if (out > 0.2) { g.globalAlpha = smooth(prog(out, 0.2, 1)); g.font = F(900, 30); g.fillStyle = '#FFB703'; g.fillText('HORA SAGRADA', w / 2, 260); g.font = F(900, 80); g.fillText('1:00:00', w / 2, 340); g.globalAlpha = 1; }
    if (out < 1) {
      g.save(); g.translate(w / 2, h / 2 - out * h * 1.1); g.scale(1 - 0.35 * out, 1 - 0.35 * out); g.translate(-w / 2, -h / 2);
      rrect(g, 0, 0, w, h, out > 0.01 ? 30 : 0); g.clip();
      const off = ((t - T.CLOSE) * 1.25) % 1, sc = (Math.floor((t - T.CLOSE) * 1.25) + smooth(prog(off, 0.1, 0.6))) * h;
      const C = ['#FF1E27', '#9D4EDD', '#FFE600', '#22c0ff'];
      for (let k = -1; k < 3; k++) { const idx = Math.floor(sc / h) + k, y = idx * h - sc; g.fillStyle = C[((idx % 4) + 4) % 4]; g.fillRect(0, y, w, h); g.fillStyle = 'rgba(7,7,11,0.35)'; g.font = F(900, 140); g.fillText('▶', w / 2, y + h / 2); g.fillStyle = '#F5F0E8'; g.font = F(900, 28); g.fillText('♥ 1.2M', w - 70, y + h - 160); g.fillText('✉ 34K', w - 70, y + h - 110); g.font = F(700, 22); g.textAlign = 'left'; g.fillText('@algoritmo · sigue mirando', 20, y + h - 60); g.textAlign = 'center'; }
      g.restore();
    }
  }
  g.restore(); PH_TEX.needsUpdate = true;
}
// ------------------------------------------------------------------ el mundo: hojas en llamas hacia el OJO, las pantallas, el cofre, los 365 bloques, el sol de la azotea
const bez = (a, b, c, u) => a.clone().multiplyScalar((1 - u) * (1 - u)).add(b.clone().multiplyScalar(2 * u * (1 - u))).add(c.clone().multiplyScalar(u * u));
const SHEET_T = (k) => EV.sesenta + k * (EV.algoritmo + 0.8 - EV.sesenta) / 60;
const BLOCK_T = (i) => { const n0 = 115, n1 = 126; if (i < n0) return lerp(EV.h365, EV.fisico - 0.3, i / n0); if (i < n0 + n1) return lerp(EV.fisico - 0.2, EV.negocio + 0.4, (i - n0) / n1); return lerp(EV.negocio + 0.4, EV.habilidad + 0.4, (i - n0 - n1) / (BLOCKS.length - n0 - n1)); };
const MON_DONE = () => [BLOCK_T(114) + 0.3, BLOCK_T(240) + 0.3, BLOCK_T(BLOCKS.length - 1) + 0.3];
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
function updateWorld(t, set) {
  APT_G.visible = set === 'phone' || set === 'close'; VOID_G.visible = set === 'eye' || set === 'screens'; FIELD_G.visible = set === 'clock' || set === 'build'; ROOF_G.visible = set === 'final';
  PHONE.visible = false;
  // el OJO: el iris sigue al héroe y late con «algoritmo»
  if (VOID_G.visible) {
    const pl = pulse(t, EV.algoritmo, 0.5) * (t >= EV.algoritmo ? 1 : 0);
    EYE.scale.setScalar(set === 'eye' ? 1 + 0.06 * pl + 0.01 * Math.sin(t * 2) : 0.92);
    IRIS.position.x = -0.35 + 0.1 * Math.sin(t * 0.7); IRIS.position.y = -0.3 + 0.06 * Math.sin(t * 0.9); IRIS.scale.setScalar(1 + 0.15 * pl);
    PLAT_RING.material.color.set(set === 'eye' ? '#FF1E27' : '#9D4EDD');
  }
  // 60 hojas de calendario en llamas: salen del pecho y vuelan al ojo
  SHEETS.forEach((m, k) => {
    const t0 = SHEET_T(k), u = prog(t, t0, t0 + 1.7);
    m.visible = set === 'eye' && t >= t0 && u < 1;
    if (!m.visible) return;
    const a = V3(VOID_X - 0.12, 1.25, 0.08), c = V3(VOID_X + 0.8 + 0.4 * Math.sin(k), 3.7 + 0.3 * Math.cos(k * 1.3), -7.4), b = V3(VOID_X + 0.3 + 1.6 * Math.sin(k * 2.3), 3.2 + 0.8 * Math.cos(k), -1.5);
    m.position.copy(bez(a, b, c, easeIn(u)));
    m.rotation.set(t * 3 + k, t * 2.2 + k * 0.7, t * 1.7);
    m.scale.setScalar(0.6 + 0.8 * Math.sin(Math.PI * Math.min(1, u * 1.3)) * (1 - 0.6 * u));
  });
  // las tres pantallas parásitas: se encienden con SERIES / CHISMES / PELEAS
  const SP = [[VOID_X + 1.35, 1.95, -1.0, -0.55], [VOID_X + 2.75, 2.45, -1.9, -0.45], [VOID_X + 2.55, 1.15, -0.7, -0.6]], ON = [EV.series, EV.chismes, EV.peleas];
  SCREENS.forEach((g, i) => {
    g.visible = set === 'screens';
    if (!g.visible) return;
    const [x, y, z, ry] = SP[i];
    g.position.set(x, y + 0.05 * Math.sin(t * 1.4 + i * 2), z); g.rotation.set(0.03 * Math.sin(t + i), ry, 0.02 * Math.sin(t * 1.2 + i));
    const lit = t >= ON[i] ? 1 : 0.55, fl = 0.92 + 0.08 * Math.sin(t * 37 + i * 5);
    g.userData.s.material.opacity = lit * fl; g.userData.gl.material.opacity = (t >= ON[i] ? 0.55 + 0.4 * pulse(t, ON[i], 0.5) : 0.2) * fl;
    g.scale.setScalar(1 + 0.12 * (t >= ON[i] ? pulse(t, ON[i], 0.3) : 0));
  });
  CHEST_SIGN.visible = CHEST_LID.visible = set === 'screens'; CHEST_PARTS.forEach((m) => { m.visible = set === 'screens'; });
  if (set === 'screens') { const m = smooth(prog(t, EV.maldita - 0.2, EV.maldita + 0.2)); CHEST_SIGN.material.opacity = 0.28 + 0.3 * m * (Math.sin(t * 23) > -0.3 ? 1 : 0.2) + 0.25 * (t >= EV.futuro ? pulse(t, EV.futuro, 0.6) : 0); CHEST_LID.rotation.x = 0; }
  // los 365 bloques: cada uno cae del cielo a su sitio
  if (FIELD_G.visible) {
    BLOCKS.forEach((b, i) => {
      const t0 = BLOCK_T(i), u = set === 'build' ? clamp(prog(t, t0 - 0.35, t0)) : 0;
      if (u <= 0) { _m4.makeScale(0, 0, 0); BLK.setMatrixAt(i, _m4); return; }
      const e = easeIn(u), p = b.p.clone().add(V3(0.6 * (1 - e) * Math.sin(i), 5 * (1 - e), 0.4 * (1 - e) * Math.cos(i)));
      _q.setFromEuler(new THREE.Euler((1 - e) * 3 * Math.sin(i), (1 - e) * 2, 0)); _s.setScalar(1 + 0.25 * (t >= t0 ? pulse(t, t0, 0.15) : 0));
      _m4.compose(p, _q, _s); BLK.setMatrixAt(i, _m4);
    });
    BLK.instanceMatrix.needsUpdate = true;
    const D = MON_DONE(); MON_SIGNS.forEach((s, i) => { s.material.opacity = set === 'build' ? smooth(prog(t, D[i], D[i] + 0.2)) : 0; s.scale.setScalar(1 + 0.3 * (t >= D[i] ? pulse(t, D[i], 0.2) : 0)); });
    PHONE_BOX.children[2].material.emissive = col('#FF1E27'); PHONE_BOX.children[2].material.emissiveIntensity = t >= EV.celular2 ? 0.8 * pulse(t, EV.celular2, 0.8) : 0;
  }
  if (ROOF_G.visible) { const u = smooth(prog(t, T.FINAL, T.END)); SUNDISC.position.y = lerp(1, 9, u); SUNDISC.material.opacity = 0.7 + 0.3 * u; }
}
// el celular sigue a la mano (después de calcular al héroe) y mira siempre a cámara
function postActor(t, set, A, J) {
  if (!A.hold) return;
  PHONE.visible = true; PHONE.position.copy(A.hold.p); PHONE.quaternion.copy(camera.quaternion); PHONE.scale.setScalar(0.5 + 0.5 * A.hold.lift);
  phoneUI(t, set);
}
function drawMockers(t, fr, set) { PL[1].m.visible = false; PL[3].m.visible = false; PLW.m.visible = false; return []; }
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; venas kintsugi oro desde que revienta las pantallas
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#07070b' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'eye' ? rimC('rgba(255,30,39,0.95)', 1, 1.6) : set === 'clock' || set === 'build' || set === 'final' ? rimC('rgba(255,183,3,0.95)', 1, 1.6) : rimC('rgba(157,78,221,0.95)', 1, 1.6);
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,183,3,${0.25 + 0.5 * g})` : 'rgba(157,78,221,0.2)', rim, face: face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) }) };
}
// ------------------------------------------------------------------ cielo: noche violeta del algoritmo → amanecer dorado de la hora sagrada → azotea en oro, violeta y rojo
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const u = set === 'build' ? smooth(prog(t, EV.h365, EV.destino)) : set === 'clock' ? 0.15 * smooth(prog(t, T.CLOCK, T.BUILD)) : 0;
  const stops = set === 'clock' || set === 'build' ? [[0, lerpC('#0a0618', '#3a2a6a', u)], [0.4, lerpC('#2a1050', '#ff7a40', u)], [0.5, lerpC('#5a2a70', '#ffd070', u)], [0.56, lerpC('#1a0c28', '#7a3a30', u)], [1, '#08060c']]
    : set === 'final' ? [[0, '#2a1a5a'], [0.36, '#c03a60'], [0.47, '#ffb040'], [0.52, '#ffe080'], [0.58, '#6a2a40'], [1, '#0a0610']]
    : [[0, '#06040e'], [0.5, '#120a24'], [1, '#06040e']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; });
  const mt = set === 'clock' || set === 'build';
  MOUNT.forEach((m, i) => { m.visible = mt; m.material.color.set(lerpC(['#140a24', '#1e1032', '#2a1640'][i], ['#4a2030', '#6a3038', '#8a4a40'][i], u)); });
  starPts.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; perfil o 3/4 de frente, nunca desde atrás; 3 primerísimos planos)
const SHOTS = [
  [0, 'flat'], [T.PHONE, 'pMid'], [7.82, 'pECU'], [T.NUKE, 'flat'],
  [T.EYE, 'eWide'], [17.2, 'eLow'], [20.5, 'eEye'], [22.0, 'eMid'],
  [T.SCREENS, 'sMid'], [27.9, 'sWide'], [31.15, 'sScr'], [34.5, 'sChest'], [37.3, 'sWide2'], [T.SMASH, 'flat'],
  [T.CLOCK, 'cWide'], [44.6, 'cBox'], [46.6, 'cClose'], [T.BUILD, 'bTrack'], [50.9, 'bWide'], [53.4, 'bTrack2'],
  [T.CLOSE, 'kMid'], [59.55, 'kECU'], [60.9, 'kMid2'], [T.FINAL, 'fWide'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b);
  const P = A.hold ? A.hold.p : A.hip.clone().add(PH_OFF);
  switch (sh.key) {
    case 'pMid': return { tx: A.hip.x + 0.25, ty: A.hip.y + 0.55, tz: 0, d: lerp(4.2, 3.8, u(T.PHONE, 7.82)), yaw: 0.3, el: 0.03 };
    case 'pECU': { const e = easeOut(u(7.82, 9.0)); return { tx: P.x - 0.08, ty: P.y + 0.06, tz: P.z, d: lerp(1.9, 1.35, e) - 0.1 * u(10.2, T.NUKE), yaw: 0.22, el: 0.04 }; }
    case 'eWide': { const e = easeOut(u(T.EYE, 17.2)); return { tx: VOID_X + 0.3, ty: 2.3, tz: -2.5, d: lerp(12.5, 11.0, e), yaw: 0.18, el: -0.02 }; }
    case 'eLow': return { tx: A.hip.x + 0.4, ty: A.hip.y + 0.9, tz: -0.6, d: 4.6, yaw: 0.34, el: -0.16 };
    case 'eEye': { const e = u(20.5, 22.0); return { tx: VOID_X + 0.6, ty: 3.6, tz: -6.8, d: lerp(3.4, 2.9, e), yaw: 0.1, el: 0.0 }; }
    case 'eMid': return { tx: A.hip.x + 0.25, ty: A.hip.y + 0.8, tz: 0, d: 4.3, yaw: 0.36, el: 0.03 };
    case 'sMid': return { tx: A.hip.x + 0.4, ty: A.hip.y + 0.6, tz: -0.2, d: 4.0, yaw: 0.3, el: 0.03 };
    case 'sWide': { const e = easeOut(u(27.9, 31.15)); return { tx: VOID_X + 1.0, ty: 1.75, tz: -0.8, d: lerp(6.8, 6.2, e), yaw: 0.22, el: 0.05 }; }
    case 'sScr': return { tx: VOID_X + 0.9, ty: 1.7, tz: -0.6, d: 5.6, yaw: 0.4, el: 0.04 };
    case 'sChest': return { tx: VOID_X - 1.1, ty: 1.15, tz: -0.2, d: 6.6, yaw: -0.06, el: 0.04 };
    case 'sWide2': { const e = u(37.3, T.SMASH); return { tx: VOID_X + 0.2, ty: 1.6, tz: -0.6, d: lerp(6.6, 7.2, e), yaw: -0.12, el: 0.05 }; }
    case 'cWide': { const e = easeOut(u(T.CLOCK, 44.6)); return { tx: FIELD_X + 0.0, ty: 2.1, tz: -1.6, d: lerp(8.6, 7.6, e), yaw: 0.2, el: 0.04 }; }
    case 'cBox': return { tx: FIELD_X - 0.45, ty: 1.05, tz: -0.9, d: 5.6, yaw: 0.16, el: 0.08 };
    case 'cClose': { const e = u(46.6, T.BUILD); return { tx: A.hip.x + 0.45, ty: A.hip.y + 0.55, tz: 0, d: lerp(3.0, 2.7, e), yaw: 0.42, el: 0.08 }; }
    case 'bTrack': return { tx: A.hip.x + 0.6, ty: A.hip.y + 1.0, tz: -1.0, d: 7.4, yaw: 0.16, el: 0.05 };
    case 'bWide': { const e = easeOut(u(50.9, 53.4)); return { tx: lerp(A.hip.x + 1.5, FIELD_X + 11, 0.5), ty: 2.6, tz: -1.8, d: lerp(12, 13.5, e), yaw: 0.12, el: 0.05 }; }
    case 'bTrack2': return { tx: A.hip.x + 0.2, ty: A.hip.y + 1.3, tz: -1.4, d: 8.6, yaw: 0.2, el: 0.06 };
    case 'kMid': { const e = u(T.CLOSE, 59.55); return { tx: A.hip.x + 0.25, ty: A.hip.y + 0.6, tz: 0, d: lerp(3.6, 3.1, e), yaw: 0.32, el: 0.04 }; }
    case 'kECU': return { tx: P.x - 0.06, ty: P.y + 0.1, tz: P.z, d: 1.35, yaw: 0.22, el: 0.04 };
    case 'kMid2': return { tx: A.hip.x + 0.2, ty: A.hip.y + 0.7, tz: 0, d: lerp(3.6, 4.4, u(60.9, T.FINAL)), yaw: 0.3, el: 0.04 };
    case 'fWide': { const e = easeOut(u(T.FINAL, T.END)); return { tx: A.hip.x + 0.3, ty: A.hip.y + 0.95, tz: -0.6, d: lerp(6.4, 7.6, e), yaw: 0.26, el: 0.02 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) { return 0.03 * pulseOn(t, EV.sesenta, 0.3) + 0.03 * pulseOn(t, EV.algoritmo, 0.35) + 0.04 * pulseOn(t, EV.deja, 0.3) + 0.02 * pulseOn(t, EV.una3, 0.4) + 0.02 * pulseOn(t, EV.fisico, 0.25) + 0.02 * pulseOn(t, EV.negocio, 0.25) + 0.02 * pulseOn(t, EV.habilidad, 0.25) + 0.015 * pulseOn(t, EV.cierra, 0.3) + 0.05 * pulseOn(t, EV.final, 0.4); }
function applyCam(t, set, A) {
  camera = CAMS.F; VIEW.x0 = 0; VIEW.w = W;
  const c = camKeys(t, set, A);
  const tgt = V3(c.tx + 0.01 * Math.sin(t * 0.9), c.ty + 0.008 * Math.sin(t * 1.1), c.tz);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  const sh = shakeAmt(t) * (c.d < 2 ? 0.4 : 1);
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
  moonL.intensity = 0.2; moonL.color.set('#8a6ad8');
  hemi.color.set('#5a3a90'); hemi.groundColor.set('#06040a'); hemi.intensity = 0.45;
  keyL.intensity = 0.35; keyL.color.set('#d8c8ff'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set('#ffb040'); heroL.intensity = 0.3 + 2.0 * g;
  aptKey.intensity = 0; aptRed.intensity = 0; aptTV.intensity = 0; voidKey.intensity = 0; eyeL.intensity = 0; scrL.intensity = 0; fieldKey.intensity = 0; clockL.intensity = 0; roofSun.intensity = 0; roofFill.intensity = 0;
  if (set === 'phone' || set === 'close') { aptKey.intensity = 26; aptRed.intensity = 2.5; aptTV.intensity = 4 + Math.sin(t * 6); hemi.intensity = 0.4; F('#120a24', 0.02); }
  else if (set === 'eye') { voidKey.intensity = 22; eyeL.intensity = 10 + 30 * pulseOn(t, EV.algoritmo, 0.6) + 6 * smooth(prog(t, EV.sesenta, EV.sesenta + 1)); hemi.color.set('#6a2a80'); hemi.intensity = 0.4; F('#0a0614', 0.025); }
  else if (set === 'screens') { voidKey.intensity = 18; eyeL.intensity = 5; scrL.intensity = 3 + 5 * smooth(prog(t, EV.series, EV.peleas + 0.3)) * (0.9 + 0.1 * Math.sin(t * 31)); hemi.intensity = 0.4; F('#0a0614', 0.025); }
  else if (set === 'clock' || set === 'build') { const u = set === 'build' ? smooth(prog(t, EV.h365, EV.destino)) : 0; clockL.intensity = set === 'clock' ? 12 + 8 * pulseOn(t, EV.una3, 0.8) : 4; fieldKey.intensity = 0.6 + 1.4 * u; fieldKey.color.set(lerpC('#b090ff', '#ffc080', u)); hemi.color.set(lerpC('#5a3a90', '#c89060', u)); hemi.intensity = 0.5 + 0.2 * u; F(lerpC('#1a1030', '#6a3a40', u), 0.018); }
  else if (set === 'final') { roofSun.intensity = 2.4; roofFill.intensity = 4; hemi.color.set('#c87a70'); hemi.groundColor.set('#1a0a14'); hemi.intensity = 0.6; F('#7a3a50', 0.012); }
  renderer.toneMappingExposure = 1.3;
}
// ------------------------------------------------------------------ partículas: motas violeta, brasas de las hojas, chispas de cada bloque, chispas de la app cerrada, polvo de oro del cierre
function particles(t, set, A, J) {
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; }
  rainGeo.attributes.position.needsUpdate = true; RAINL.visible = false;
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i];
    if (set === 'eye' || set === 'screens') { const ph = (t * 0.02 + s.a) % 1; mistPts.set(i, VOID_X - 8 + ph * 16, 0.2 + s.b * 3, -6 + s.c * 5, [0.5, 0.3, 0.8], 0.18, 2.4 + 2 * s.d); }
    else if (set === 'final') { const ph = (t * 0.015 + s.a) % 1; mistPts.set(i, ROOF_X - 12 + ph * 24, -3 + s.b * 6, -12 - s.c * 20, [1, 0.6, 0.55], 0.2, 4 + 4 * s.d); }
    else if (set === 'build') { const ph = (t * 0.02 + s.a) % 1; mistPts.set(i, A.hip.x - 10 + ph * 20, 0.2 + s.b * 1.5, -5 + s.c * 4, [0.8, 0.6, 0.7], 0.14, 2.4 + 2 * s.d); }
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'phone' || set === 'close') { const ph = (t * (0.03 + 0.04 * s.e) + s.a) % 1; o = [APT_X - 2 + s.b * 5, 0.2 + ph * 3, -2 + s.c * 2.6, i % 2 ? [0.7, 0.45, 1] : [1, 0.3, 0.35], 0.3 * Math.sin(Math.PI * ph), 0.004 + 0.006 * s.e]; }
    else if (set === 'eye' && t >= EV.sesenta) { const ph = (t * (0.15 + 0.2 * s.e) + s.a) % 1; o = [VOID_X - 0.5 + s.b * 2.5, 0.8 + ph * 3.2, -3 + s.c * 3, i % 2 ? [1, 0.45, 0.1] : [1, 0.85, 0.2], 0.8 * Math.sin(Math.PI * ph), 0.006 + 0.01 * s.e]; }
    else if (set === 'clock' || set === 'build') { const ph = (t * (0.05 + 0.06 * s.e) + s.a) % 1; o = [A.hip.x - 6 + s.b * 12, ph * 4, -4 + s.c * 4.5, i % 3 ? [1, 0.72, 0.05] : [0.7, 0.45, 1], 0.5 * Math.sin(Math.PI * ph), 0.006 + 0.01 * s.e]; }
    else if (set === 'final') { const ph = (t * (0.06 + 0.08 * s.e) + s.a) % 1; o = [ROOF_X - 5 + s.b * 10, ph * 5, -3 + s.c * 4, i % 3 ? [1, 0.72, 0.05] : [1, 0.3, 0.35], 0.6 * Math.sin(Math.PI * ph), 0.008 + 0.012 * s.e]; }
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const bursts = [];
  if (set === 'close' && t >= EV.cierra + 0.15 && A.hold) bursts.push([EV.cierra + 0.15, A.hold.p.clone().add(V3(0, PH_H * 0.55, 0.05)), 0.9, [1, 0.9, 0], [1, 0.72, 0.05]]);
  if (set === 'build') { const D = MON_DONE(); D.forEach((d, i) => { if (t >= d - 0.3 && t < d + 0.9) bursts.push([d - 0.3, V3(MONS[i].x, 2.2 + i * 0.8, -2.4), 2.2, [1, 0.9, 0], [0.62, 0.3, 0.87]]); }); }
  if (set === 'clock' && t >= EV.una3) bursts.push([EV.una3, V3(FIELD_X + 0.3, 3.0, -3.8), 3.0, [1, 0.72, 0.05], [1, 0.95, 0.8]]);
  if (set === 'screens' && t >= EV.deja) bursts.push([EV.deja, chest.clone(), 1.2, [1, 0.12, 0.15], [0.62, 0.3, 0.87]]);
  if (set === 'final' && t >= EV.final) bursts.push([EV.final, chest.clone(), 3.0, [1, 0.72, 0.05], [1, 0.12, 0.15]]);
  const g = kin(t);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.1 + s.c * 1.4;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > 0.005) o = [x, y, zz, i % 2 ? b[3] : b[4], 1.2 * (1 - dt / (0.4 + 0.8 * s.d)), (b[2] < 1 ? 0.004 : 0.008) + 0.012 * s.e];
    } else if (i >= 300 && i < 420 && g > 0.02 && A.alpha > 0 && !FLAT[set]) {
      const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
      o = [chest.x + Math.cos(a2) * (0.1 + 0.4 * ph), chest.y - 0.3 + s.c * 0.7 + ph * 0.6, chest.z + 0.1 + Math.sin(a2) * 0.15, i % 3 ? [1, 0.72, 0.05] : [1, 0.12, 0.15], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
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

// ------------------------------------------------------------------ los pósters a pantalla completa (E10)
const ST_INK = { color: PK.cream, back: '#d8cfc4', ink: PK.coal, seed: 9 };
const fullBg = (c) => { ctx.fillStyle = c; ctx.fillRect(-40, -40, W + 80, H + 80); };
const fig = (hip, k, pose, o = {}) => drawStick(hip, k, pose, { seed: 9 + (o.fr || 0) * 7, facing: o.f || 1, anchorHip: true, color: o.color || PK.cream, back: o.back || '#d8cfc4', ink: o.ink || PK.coal, glow: o.glow || 'none', cracks: o.cracks || 0, rim: o.rim, ik: o.ik,
  post: (J, k2, f) => { face({ ink: o.ink || PK.coal, ...(MOOD[o.mood] || {}) })(J, k2, f); if (o.after) o.after(J, k2, f); } });
const txtC = (s, x, y, size, c, wt = 900, ls = '-2px') => { ctx.font = `${wt} ${size}px ${SANS}`; ctx.letterSpacing = ls; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = c; ctx.fillText(s, x, y); ctx.letterSpacing = '0px'; };
function stampMark(x, y, s, rot, a, txt, c = PK.mag, fill = false) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha *= a;
  ctx.font = `900 58px ${SANS}`; const w = ctx.measureText(txt).width + 64;
  if (fill) { ctx.fillStyle = c; rrect(ctx, -w / 2, -50, w, 100, 8); ctx.fill(); ctx.fillStyle = PK.cream; }
  else { ctx.strokeStyle = c; ctx.lineWidth = 10; rrect(ctx, -w / 2, -50, w, 100, 8); ctx.stroke(); ctx.fillStyle = c; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 4); ctx.restore();
}
function badge(txt, x, y, rot, crossed, t0, t, fr, sc = 1) {
  const a = prog(t, t0, t0 + 0.05); if (a <= 0) return null;
  const pop = 1 + 0.4 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.translate(x + jit(fr, 3, 2.5), y + jit(fr, 4, 2.5)); ctx.rotate(rot + jit(fr, 5, 0.006)); ctx.scale(pop * sc, pop * sc); ctx.globalAlpha = a;
  ctx.font = `900 58px ${SANS}`; ctx.letterSpacing = '3px'; const w = ctx.measureText(txt).width + 60, h = 96;
  if (crossed) { ctx.fillStyle = 'rgba(7,7,11,0.8)'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = PK.mag; ctx.lineWidth = 9; ctx.strokeRect(-w / 2, -h / 2, w, h); ctx.fillStyle = PK.mag; }
  else { ctx.fillStyle = PK.coal; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = PK.cream; ctx.lineWidth = 4; ctx.strokeRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18); ctx.fillStyle = PK.cream; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 4);
  ctx.restore();
  return [x - w / 2 * sc, y - h / 2 * sc, x + w / 2 * sc, y + h / 2 * sc];
}
const hazard = (y, h) => { ctx.save(); ctx.beginPath(); ctx.rect(0, y, W, h); ctx.clip(); ctx.fillStyle = PK.fire; ctx.fillRect(0, y, W, h); ctx.fillStyle = PK.coal; for (let x = -h; x < W + h; x += 2 * h) { ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + h, y); ctx.lineTo(x + 2 * h, y); ctx.lineTo(x + h, y + h); ctx.closePath(); ctx.fill(); } ctx.restore(); };
function poster(t, set, fr) {
  ctx.save();
  const pk = (t0, tau = 0.25) => (t >= t0 ? pulse(t, t0, tau) : 0);
  const shk = set === 'nuke' ? 8 + 34 * pk(T.NUKE, 0.4) : set === 'smash' ? 4 + 30 * pk(EV.vidrios, 0.4) : set === 'stamps' ? 2 + 12 * Math.max(pk(EV.trabajo, 0.2), pk(EV.cansancio, 0.2), pk(EV.trafico, 0.2), pk(EV.universo, 0.2), pk(EV.pobrecito, 0.2)) : 2;
  ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'stamps') {
    // «No tengo tiempo...»: le caen encima los sellos TRABAJO, CANSANCIO, TRÁFICO, EL UNIVERSO; abajo, el sello rojo ¡POBRECITO!
    fullBg(PK.cream);
    ctx.save(); ctx.globalAlpha = 0.07; ctx.translate(540, 960); ctx.rotate(-0.15); for (let k = -8; k <= 8; k++) txtC('NO TENGO TIEMPO · NO TENGO TIEMPO', ((k * 300 + t * 50) % 600) - 300, k * 130, 92, PK.coal); ctx.restore();
    ctx.font = `italic 700 92px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.coal; ctx.fillText('«No tengo tiempo...»', 540, 470);
    const nS = [EV.trabajo, EV.cansancio, EV.trafico, EV.universo].filter((q) => t >= q).length;
    const p = mix(breathe(PS.dramatic, t, 0.8), PS.faint, clamp(nS / 4) * 0.6), k = 1.55, hip = [540, 1180 - supportDepth(p) / MPU * k];
    const J = fig(hip, k, p, { mood: 'hurt', fr }); stickHead(J);
    ctx.fillStyle = PK.coal; ctx.fillRect(240, 1185, 600, 6);
    const S4 = [[EV.trabajo, 'TRABAJO', 290, 620, -0.18], [EV.cansancio, 'CANSANCIO', 790, 700, 0.14], [EV.trafico, 'TRÁFICO', 270, 900, 0.1], [EV.universo, 'EL UNIVERSO', 770, 980, -0.12]];
    for (const [t0, s, x, y, r] of S4) if (t >= t0) { const e = 1 + 0.9 * (1 - easeOut(prog(t, t0, t0 + 0.12))); stampMark(x, y, 0.85 * e, r, 1, s, PK.coal); }
    if (t >= EV.pobrecito) { const e = 1 + 0.8 * (1 - easeOut(prog(t, EV.pobrecito, EV.pobrecito + 0.12))); stampMark(540, 1265, e, -0.05, 1, '[ ¡POBRECITO! ]', PK.mag, true); }
    RESERVED.push([130, 390, 950, 1325]);
  } else if (set === 'nuke') {
    // 4 HRS / DÍA: rojo alarma, barras de uso que se disparan al techo, cinta de peligro
    fullBg(PK.mag);
    hazard(430, 46); hazard(1390, 46);
    for (let k = 0; k < 7; k++) { const t0 = T.NUKE + 0.05 * k, u = easeOut(clamp(prog(t, t0, t0 + 0.45))), hh = u * (380 + 520 * (k === 6 ? 1 : 0.55 + 0.4 * Math.abs(Math.sin(k * 1.9)))); ctx.fillStyle = k === 6 ? PK.coal : 'rgba(7,7,11,0.55)'; ctx.fillRect(170 + k * 108, 1385 - hh, 80, hh); }
    const e = 1 + 0.6 * (1 - easeOut(prog(t, T.NUKE, T.NUKE + 0.18)));
    ctx.save(); ctx.translate(540, 860); ctx.scale(e, e); ctx.rotate(-0.04);
    ctx.font = `900 330px ${SANS}`; ctx.letterSpacing = '-12px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(7,7,11,0.55)'; ctx.fillText('4 HRS', 14, 14); ctx.fillStyle = PK.fire; ctx.fillText('4 HRS', 0, 0);
    ctx.font = `900 120px ${SANS}`; ctx.letterSpacing = '0px'; ctx.fillStyle = PK.coal; ctx.fillRect(-250, 150, 500, 140); ctx.fillStyle = PK.fire; ctx.fillText('/ DÍA', 0, 224);
    ctx.restore();
    RESERVED.push([110, 420, 970, 1440]);
  } else if (set === 'smash') {
    // ¡DEJA DE REGALAR TU VIDA A UNA PANTALLA!: amarillo eléctrico; brazos arriba, venas kintsugi; las tres pantallas revientan en cristales
    fullBg(PK.fire);
    ctx.save(); ctx.translate(540, 960); ctx.strokeStyle = 'rgba(255,30,39,0.25)'; ctx.lineWidth = 30; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + t * 0.4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 250, Math.sin(a) * 250); ctx.lineTo(Math.cos(a) * 1300, Math.sin(a) * 1300); ctx.stroke(); } ctx.restore();
    const tb = EV.vidrios, hitE = t >= tb, SC = [[260, 700, -0.12, PK.cyan, 'SERIES'], [820, 660, 0.1, PK.mag, 'CHISMES'], [540, 520, 0.02, PK.coal, 'PELEAS']];
    if (!hitE) SC.forEach(([x, y, r, c, s]) => { ctx.save(); ctx.translate(x + jit(fr, 9, 3), y); ctx.rotate(r); ctx.fillStyle = PK.coal; ctx.fillRect(-150, -95, 300, 190); ctx.fillStyle = c; ctx.fillRect(-138, -83, 276, 166); txtC(s, 0, 0, 52, c === PK.coal ? PK.fire : PK.cream); ctx.restore(); });
    else { const dt = t - tb; ctx.strokeStyle = `rgba(255,30,39,${pulse(t, tb, 0.4)})`; ctx.lineWidth = 16; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(540, 900, 200 + 900 * dt + k * 70, 0, 7); ctx.stroke(); }
      SC.forEach(([x, y, r, c], j) => { for (let k = 0; k < 22; k++) { const rr = mulberry32(j * 50 + k), a = rr() * Math.PI * 2, sp = 500 + 1100 * rr(); const px = x + Math.cos(a) * sp * dt, py = y + Math.sin(a) * sp * dt + 1600 * dt * dt; if (py > H + 80) continue; ctx.save(); ctx.translate(px, py); ctx.rotate(dt * 9 * (rr() - 0.5) + a); ctx.fillStyle = k % 3 ? c : 'rgba(220,240,255,0.9)'; ctx.strokeStyle = PK.coal; ctx.lineWidth = 3; const s = 20 + 40 * rr(); ctx.beginPath(); ctx.moveTo(-s, -s * 0.4); ctx.lineTo(s * 0.8, -s * 0.7); ctx.lineTo(s * 0.2, s * 0.8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); } }); }
    const p = mix(breathe(PS.stand, t, 0.6), PS.victory, smooth(prog(t, T.SMASH, tb))), k = 1.8, hip = [540, 1330 - supportDepth(p) / MPU * k];
    const J = fig(hip, k, p, { mood: 'shout', fr, cracks: 1.8 * smooth(prog(t, T.SMASH, tb + 0.2)), glow: 'rgba(255,183,3,0.9)' }); stickHead(J);
    ctx.fillStyle = PK.coal; ctx.fillRect(240, 1335, 600, 6);
    RESERVED.push([110, 400, 970, 1345]);
  }
  ctx.restore();
  grain(1);
}
// overlays sobre el 3D: el contador del algoritmo, «ocupadísimo» tachado, la lista de la hora sagrada, los 365 bloques, el remate final
function overlays(t, set, fr) {
  const box = (txt, y, bg, fg, t0, size = 64, rot = -0.02) => { const e = 1 + 0.3 * (1 - easeOut(prog(t, t0, t0 + 0.12))); ctx.save(); ctx.translate(540, y); ctx.scale(e, e); ctx.rotate(rot); ctx.font = `900 ${size}px ${SANS}`; ctx.letterSpacing = '-1px'; const w = Math.min(820, ctx.measureText(txt).width + 60); ctx.fillStyle = bg; ctx.fillRect(-w / 2, -size * 0.75, w, size * 1.5); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = fg; ctx.fillText(txt, 0, 4, w - 40); ctx.letterSpacing = '0px'; ctx.restore(); return [540 - w / 2 - 20, y - size, 540 + w / 2 + 20, y + size]; };
  if (set === 'eye') {
    const [txt, t0] = t >= EV.sesenta ? ['60 DÍAS ENTEROS', EV.sesenta] : t >= EV.mil ? ['1,460 HRS / AÑO', EV.mil] : ['4 HRS / DÍA', T.EYE];
    const r = box(txt, 470, PK.mag, PK.fire, t0, 72, -0.02);
    if (t >= EV.ocupadisimo) {
      const a = prog(t, EV.ocupadisimo, EV.ocupadisimo + 0.1), u = easeOut(prog(t, EV.ocupadisimo + 0.35, EV.ocupadisimo + 0.6));
      ctx.save(); ctx.globalAlpha = a; ctx.translate(540, 600); ctx.rotate(0.03); ctx.font = `italic 700 92px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const w = ctx.measureText('«ocupadísimo»').width;
      ctx.fillStyle = 'rgba(7,7,11,0.6)'; ctx.fillRect(-w / 2 - 24, -62, w + 48, 124); ctx.fillStyle = PK.cream; ctx.fillText('«ocupadísimo»', 0, 0);
      if (u > 0) { ctx.strokeStyle = PK.mag; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-w / 2 - 10, 10); ctx.lineTo(-w / 2 - 10 + (w + 20) * u, -6); ctx.stroke(); }
      ctx.restore(); return [r[0], r[1], r[2], 670];
    }
    return r;
  }
  if (set === 'clock') {
    const L = [[EV.una3, '01:00 · HORA SAGRADA', PK.gold, PK.coal], [EV.celular2, '✓ SIN CELULAR', PK.coal, PK.fire], [EV.ruido, '✓ SIN RUIDO', PK.coal, PK.fire], [EV.negociar, '✓ SIN NEGOCIAR', PK.mag, PK.cream]];
    let cur = null; for (const q of L) if (t >= q[0]) cur = q; if (!cur) return null;
    return box(cur[1], 540, cur[2], cur[3], cur[0], 64);
  }
  if (set === 'build' && t >= EV.h365 - 0.3) {
    const n = BLOCKS.filter((b, i) => t >= BLOCK_T(i)).length;
    return box(`${n} / 365 HORAS`, 540, PK.gold, PK.coal, EV.h365 - 0.3, 64, 0);
  }
  if (set === 'final' && t >= T.FINAL + 0.2) return [110, 200, 970, 600];
  return null;
}
// el dedo en primerísimo plano (2D sobre el celular 3D): toca, desliza; anillo amarillo en cada toque
function drawFinger(tp, t) {
  const tip = tp.P.clone().add(V3(tp.u * PH_W, tp.v * PH_H, 0.02)), p = S(tip), q = S(tip.clone().add(V3(0, PH_H, 0))), ph = Math.abs(p[1] - q[1]);
  if (p[2] >= 1 || ph < 420) return;
  const a = clamp(tp.amt), off = (1 - tp.press) * 0.07 * ph, x = p[0] + off, y = p[1] + off * 1.2, bx = x + 0.42 * ph, by = y + 0.95 * ph, wf = ph * 0.085;
  ctx.save(); ctx.globalAlpha = a; ctx.lineCap = 'round';
  if (tp.press > 0.5) { ctx.strokeStyle = 'rgba(255,230,0,0.9)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(p[0], p[1], wf * (0.8 + 0.6 * Math.abs(Math.sin(t * 12))), 0, 7); ctx.stroke(); }
  ctx.shadowColor = 'rgba(157,78,221,0.8)'; ctx.shadowBlur = 14;
  ctx.strokeStyle = PK.coal; ctx.lineWidth = wf + 12; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(x, y); ctx.stroke(); ctx.shadowBlur = 0;
  ctx.strokeStyle = '#f6f1ea'; ctx.lineWidth = wf; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(x, y); ctx.stroke();
  ctx.strokeStyle = 'rgba(7,7,11,0.35)'; ctx.lineWidth = 3; const mx = lerp(x, bx, 0.3), my = lerp(y, by, 0.3); ctx.beginPath(); ctx.moveTo(mx - wf * 0.3, my + wf * 0.12); ctx.lineTo(mx + wf * 0.3, my - wf * 0.12); ctx.stroke();
  ctx.restore();
}
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { stamps: 'cream', nuke: 'red', smash: 'yel' };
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
  if (bg === 'red') return { base: PK.cream, mag: PK.coal, cyan: PK.coal, fire: PK.fire, shadow: 'rgba(7,7,11,0.35)' };
  if (bg === 'lime') return { base: PK.coal, mag: PK.mag, cyan: PK.violet, fire: PK.mag, shadow: null };
  if (bg === 'magY') return { base: PK.fire, mag: PK.coal, cyan: PK.cream, fire: PK.fire, shadow: 'rgba(7,8,13,0.35)' };
  if (bg === 'yel') return { base: PK.coal, mag: PK.mag, cyan: PK.coal, fire: PK.mag, serif: PK.mag, shadow: null };
  if (bg === 'fire') return { base: PK.coal, mag: PK.mag, cyan: PK.cyan, fire: PK.mag, shadow: null };
  if (bg === 'fireOld') return { base: PK.cream, mag: PK.coal, cyan: PK.coal, fire: PK.coal, shadow: 'rgba(7,8,13,0.3)' };
  return { base: PK.cream, mag: PK.mag, cyan: '#c08cff', fire: PK.fire, shadow: 'rgba(7,8,13,0.9)' };
}
let LAST_SUB = null;
function layoutSub(b) {
  const P = parseSub(b.text), maxW = W - SAFE.left - SAFE.right - 40;
  const one = !P.serif && P.words.length === 1, size = P.serif ? 96 : one ? (/CONSTRUYEN|ENTEROS|REGALADOS|SÍGUEME|COMENTARIOS/.test(b.text) ? 160 : 190) : 118;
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
  const sh = shotAt(t).i, prefs = set === 'final' ? ['bottom', 'low', 'top'] : set === 'eye' || set === 'clock' || set === 'build' ? ['top', 'bottom', 'low'] : FLAT[set] ? (idx % 2 ? ['bottom', 'top'] : ['top', 'bottom']) : sh % 2 ? ['bottom', 'top', 'low', 'upper'] : ['top', 'bottom', 'upper', 'low'];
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
  const s = Math.min(1, 830 / ctx.measureText('1 HORA SAGRADA AL DÍA').width); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillText('1 HORA SAGRADA AL DÍA', 8, 8); ctx.fillStyle = PK.cream; ctx.fillText('1 HORA SAGRADA AL DÍA', 0, 0);
  ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 500); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.mag; ctx.fillRect(-415, -72, 830, 144);
  ctx.font = `900 110px ${SANS}`; ctx.letterSpacing = '-1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 790 / ctx.measureText('CIERRA ESTA APP · CONSTRUYE').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.fire; ctx.fillText('CIERRA ESTA APP · CONSTRUYE', 0, 6);
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { phone: '#f6eeff', close: '#f6eeff', eye: '#fff0f4', screens: '#f6eeff', clock: '#fff6ea', build: '#fff6ea', final: '#fff2ea' };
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
    if (set === 'eye' || set === 'screens') { const p = S(V3(VOID_X + 0.8, 3.7, -7.6)); if (p[2] < 1) hl.push([p[0], p[1], set === 'eye' ? 700 : 500, '255,30,39', (set === 'eye' ? 0.3 : 0.15) + 0.35 * (t >= EV.algoritmo ? pulse(t, EV.algoritmo, 0.6) : 0)]); }
    if (set === 'screens') SCREENS.forEach((g, i) => { const p = S(g.position); if (p[2] < 1) hl.push([p[0], p[1], 260, ['157,78,221', '255,30,39', '255,230,0'][i], 0.12 + 0.2 * (t >= [EV.series, EV.chismes, EV.peleas][i] ? 1 : 0)]); });
    if (set === 'clock') { const p = S(V3(FIELD_X + 0.3, 3.0, -4.0)); if (p[2] < 1) hl.push([p[0], p[1], 760, '255,183,3', 0.3 + 0.35 * (t >= EV.una3 ? pulse(t, EV.una3, 0.8) : 0)]); }
    if (set === 'build') { const D = MON_DONE(); MONS.forEach((m, i) => { if (t >= D[i]) { const p = S(V3(m.x, 2.4, -2.6)); if (p[2] < 1) hl.push([p[0], p[1], 520, '255,183,3', 0.18 + 0.4 * pulse(t, D[i], 0.6)]); } }); }
    if ((set === 'phone' || set === 'close') && A.hold) { const p = S(A.hold.p); if (p[2] < 1) hl.push([p[0], p[1], 360, set === 'close' && t >= EV.cierra ? '255,230,0' : '157,78,221', 0.25 + (set === 'close' && t >= EV.cierra ? 0.5 * pulse(t, EV.cierra + 0.15, 0.6) : 0)]); }
    if (set === 'final') { const p = S(V3(ROOF_X + 8, 3, -110)); hl.push([Math.max(-200, Math.min(W + 200, p[0])), p[1], 900, '255,183,3', 0.35 + 0.3 * (t >= EV.final ? pulse(t, EV.final, 1) : 0)]); }
    for (const h of hl) halo(...h);
    if (A.tap && A.tap.amt > 0.05) drawFinger(A.tap, t);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set] || '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    vignette(0.55);
    grain(0.35);
  }
  // destellos: flash crema de 3 cuadros con la primera llamarada; flash lima en la onda expansiva
  for (const [tt, c] of [[EV.drop, '255,30,39'], [EV.vidrios, '255,230,0'], [EV.una3, '255,183,3'], [EV.cierra + 0.15, '255,230,0'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr); if (o) RESERVED.push(o); }
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return null; };
  const bdg = (txt, rot, cr, t0, sc = 1) => { const y = bY(60); if (y) RESERVED.push(badge(txt, 540, y, rot, cr, t0, t, fr, sc)); };
  if (set === 'screens' && t >= EV.respetar && t < EV.encuentras) bdg('[ RESPETO: 0 ]', -0.03, true, EV.respetar);
  if (set === 'phone' && t >= EV.saca && t < EV.abre) bdg('[ PRUEBA EN VIVO ]', 0.02, false, EV.saca, 0.85);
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
