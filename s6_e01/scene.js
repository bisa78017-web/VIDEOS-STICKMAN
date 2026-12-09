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

// ------------------------------------------------------------------ paleta T6 E01 (negro medianoche, violeta eléctrico, rojo alarma, cian pantalla, crema + oro kintsugi)
// claves de color del póster: mag = rojo alarma, cyan = cian pantalla, violet = violeta eléctrico, fire = amarillo del cierre, gold = oro
const PK = { coal: '#07070D', mag: '#FF1E27', fire: '#FFE600', cyan: '#00E5FF', violet: '#9D4EDD', cream: '#F5F0E8', gold: '#FFB703', yellow: '#FFE600', red: '#FF1E27' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const BED_X = 0, BRAIN_X = 60, STREET_X = 120, ROOF_X = 180, WALL_Z = -2.4;
const MATT = 0.56;                                  // altura del colchón (encima del edredón)
const PILLOW = { x0: BED_X - 1.18, x1: BED_X - 0.74, z: -0.95 };
const CASINO_P = V3(BED_X - 0.6, MATT + 0.012, -1.38);   // el celular duerme a 10 cm de la almohada
const CHG = V3(BED_X + 4.45, 0.8, -0.5);                  // cargador en la otra esquina del cuarto
const neonM = (c, o = 1) => new THREE.MeshBasicMaterial({ color: col(c), transparent: o < 1, opacity: o, toneMapped: false });
const softBox = (grp, mat, x0, x1, y0, y1, z0, z1, r = 0.06) => { const m = box(grp, mat, x0, x1, y0, y1, z0, z1); m.geometry.dispose(); m.geometry = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, 4, 2, 4); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { const dx = Math.abs(p.getX(i)) / ((x1 - x0) / 2), dz = Math.abs(p.getZ(i)) / ((z1 - z0) / 2); p.setY(i, y - r * (dx * dx + dz * dz) * 0.5); } } m.geometry.computeVertexNormals(); return m; };
// ------------------------------------------------------------------ 3d. el cuarto a las 2 AM: cama con edredón violeta, almohada, buró con reloj 02:00, ventana a la ciudad, escritorio, estante, rincón del cargador
const BED_G = new THREE.Group(); scene.add(BED_G);
let WIN_SKY = null, BED_CLOCK = null, SLOT = null, SLOT_REELS = [], SLOT_BULBS = [], CHG_LED = null, LAMP_GLOW = null;
const slotTex = [];
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 10), stdM('#ffffff', { map: tiled(T_WOOD, 7, 4), color: col('#2a2440'), roughness: 0.5 })); floor.rotation.x = -Math.PI / 2; floor.position.set(BED_X + 1, 0, -0.5); BED_G.add(floor);
  const wallM = stdM('#ffffff', { map: tiled(T_WALL, 6, 2), color: col('#1e1838') });
  const WX0 = BED_X + 1.5, WX1 = BED_X + 3.3, WY0 = 1.0, WY1 = 2.6;
  box(BED_G, wallM, BED_X - 6, WX0, 0, 3.6, WALL_Z - 0.2, WALL_Z); box(BED_G, wallM, WX1, BED_X + 8, 0, 3.6, WALL_Z - 0.2, WALL_Z);
  box(BED_G, wallM, WX0, WX1, 0, WY0, WALL_Z - 0.2, WALL_Z); box(BED_G, wallM, WX0, WX1, WY1, 3.6, WALL_Z - 0.2, WALL_Z);
  box(BED_G, wallM, BED_X + 5.3, BED_X + 5.5, 0, 3.6, WALL_Z, 1.6);                       // pared lateral: la otra esquina
  box(BED_G, wallM, BED_X - 3.4, BED_X - 3.2, 0, 3.6, WALL_Z, 1.6);
  // ventana: cielo que cambia (noche → amanecer), ciudad, luna
  WIN_SKY = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), new THREE.MeshBasicMaterial({ color: col('#0a0a24'), toneMapped: false })); WIN_SKY.position.set(BED_X + 2.4, 2.0, WALL_Z - 3.2); BED_G.add(WIN_SKY);
  const city = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.9), new THREE.MeshBasicMaterial({ map: T_CITY, color: col('#9ad8ff'), transparent: true, toneMapped: false })); city.position.set(BED_X + 2.4, 0.75, WALL_Z - 2.8); BED_G.add(city);
  glowSprite(BED_G, BED_X + 3.0, 2.35, WALL_Z - 2.6, 0.55, '#e8f6ff', 0.9);
  const fr = stdM('#0c0a14', { roughness: 0.5 });
  for (const x of [WX0, (WX0 + WX1) / 2, WX1]) box(BED_G, fr, x - 0.04, x + 0.04, WY0, WY1, WALL_Z - 0.15, WALL_Z + 0.03);
  for (const y of [WY0, WY1]) box(BED_G, fr, WX0, WX1, y - 0.04, y + 0.04, WALL_Z - 0.15, WALL_Z + 0.06);
  box(BED_G, stdM('#3a3450'), WX0 - 0.1, WX1 + 0.1, WY0 - 0.08, WY0 - 0.02, WALL_Z, WALL_Z + 0.18);
  // cortina violeta a medio cerrar
  const cur = stdM('#4a2a7a', { roughness: 0.95 }); for (let k = 0; k < 6; k++) box(BED_G, cur, WX0 - 0.35 + k * 0.08, WX0 - 0.29 + k * 0.08, 0.3, 2.9, WALL_Z + 0.1 + (k % 2) * 0.05, WALL_Z + 0.16 + (k % 2) * 0.05);
  // tira LED violeta en el techo y cian junto al zócalo
  box(BED_G, neonM('#9D4EDD'), BED_X - 3.2, BED_X + 5.3, 3.5, 3.54, WALL_Z + 0.02, WALL_Z + 0.06); box(BED_G, neonM('#00E5FF', 0.8), BED_X - 3.2, BED_X + 5.3, 0.03, 0.06, WALL_Z + 0.02, WALL_Z + 0.06);
  for (const x of [-2.4, 0.4, 3.2]) glowSprite(BED_G, BED_X + x, 3.4, WALL_Z + 0.25, 2.4, '#9D4EDD', 0.3);
  // la cama: base, colchón, edredón violeta, cabecero acolchado, almohada
  const bedW = stdM('#241a30', { roughness: 0.6 });
  box(BED_G, bedW, BED_X - 1.3, BED_X + 0.95, 0.06, 0.34, -1.75, -0.2);
  for (const [x, z] of [[-1.25, -1.7], [0.9, -1.7], [-1.25, -0.25], [0.9, -0.25]]) box(BED_G, metalM, BED_X + x - 0.03, BED_X + x + 0.03, 0, 0.08, z - 0.03, z + 0.03);
  softBox(BED_G, stdM('#d8d4e4', { roughness: 0.9 }), BED_X - 1.26, BED_X + 0.92, 0.34, 0.5, -1.72, -0.23, 0.02);
  softBox(BED_G, stdM('#5a2a9a', { roughness: 0.95 }), BED_X - 0.62, BED_X + 0.95, 0.42, MATT, -1.76, -0.18, 0.05);
  box(BED_G, stdM('#3a1a6a', { roughness: 0.95 }), BED_X - 0.66, BED_X - 0.58, 0.42, MATT + 0.02, -1.76, -0.18);
  box(BED_G, stdM('#2a1a40', { roughness: 0.8 }), BED_X - 1.42, BED_X - 1.3, 0, 1.25, -1.8, -0.15);
  for (let k = 0; k < 4; k++) softBox(BED_G, stdM('#34224c', { roughness: 0.9 }), BED_X - 1.3, BED_X - 1.22, 0.55 + k * 0.17, 0.7 + k * 0.17, -1.75, -0.2, 0.01);
  softBox(BED_G, stdM('#efeaf6', { roughness: 0.95 }), PILLOW.x0, PILLOW.x1, MATT - 0.06, MATT + 0.13, -1.5, -0.4, 0.06);
  // buró con el reloj digital 02:00 y lámpara apagada
  box(BED_G, darkWood, BED_X - 2.2, BED_X - 1.55, 0, 0.58, -1.45, -0.85); box(BED_G, stdM('#120c1a'), BED_X - 2.16, BED_X - 1.59, 0.28, 0.3, -0.86, -0.84);
  box(BED_G, stdM('#07070D', { metalness: 0.5, roughness: 0.3 }), BED_X - 2.05, BED_X - 1.7, 0.58, 0.76, -1.2, -1.02);
  BED_CLOCK = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.11), new THREE.MeshBasicMaterial({ map: labelTex([{ t: '02:00', size: 104, y: 74, c: '#FF1E27', shadow: '#FF1E27', blur: 18 }], 420, 140, { bg: '#07070D' }), toneMapped: false }));
  BED_CLOCK.position.set(BED_X - 1.875, 0.67, -1.015); BED_G.add(BED_CLOCK); glowSprite(BED_G, BED_X - 1.875, 0.67, -0.95, 0.6, '#FF1E27', 0.35);
  cyl(BED_G, metalM, BED_X - 1.68, 0.58, 0.9, -1.32, 0.012, 0.012, 8); cyl(BED_G, stdM('#F5F0E8'), BED_X - 1.68, 0.9, 1.06, -1.32, 0.12, 0.07, 14);
  LAMP_GLOW = glowSprite(BED_G, BED_X - 1.68, 0.96, -1.25, 0.9, '#ffc070', 0.0);
  // escritorio con laptop cerrada, silla con ropa, estante de libros, pósters, alfombra
  box(BED_G, darkWood, BED_X + 3.5, BED_X + 4.9, 0.74, 0.78, -2.35, -1.75); for (const x of [3.55, 4.85]) box(BED_G, metalM, BED_X + x - 0.025, BED_X + x + 0.025, 0, 0.74, -2.3, -1.8);
  box(BED_G, stdM('#2a2a34', { metalness: 0.6 }), BED_X + 3.8, BED_X + 4.3, 0.78, 0.8, -2.2, -1.9);
  box(BED_G, stdM('#3a2a4a'), BED_X + 3.95, BED_X + 4.45, 0.45, 0.5, -1.6, -1.15); box(BED_G, stdM('#3a2a4a'), BED_X + 3.95, BED_X + 4.45, 0.5, 1.05, -1.62, -1.56);
  box(BED_G, stdM('#FF1E27', { roughness: 1 }), BED_X + 3.97, BED_X + 4.3, 0.5, 0.58, -1.55, -1.25);
  for (let s = 0; s < 3; s++) { box(BED_G, darkWood, BED_X - 3.1, BED_X - 2.3, 0.6 + s * 0.55, 0.63 + s * 0.55, WALL_Z, WALL_Z + 0.32); for (let k = 0; k < 6; k++) box(BED_G, stdM(['#9D4EDD', '#00E5FF', '#F5F0E8', '#FF1E27', '#FFB703', '#3a3a5a'][(k + s * 2) % 6]), BED_X - 3.05 + k * 0.12, BED_X - 2.96 + k * 0.12, 0.63 + s * 0.55, 0.88 + s * 0.55 - (k % 3) * 0.03, WALL_Z + 0.05, WALL_Z + 0.28); }
  const poster = (x, y, w, h, lines, bg) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), stdM('#ffffff', { map: labelTex(lines, 256, Math.round(256 * h / w), { bg }), roughness: 0.9 })); m.position.set(x, y, WALL_Z + 0.02); BED_G.add(m); };
  poster(BED_X - 0.5, 2.15, 0.6, 0.85, [{ t: 'NIGHT', size: 46, y: 140, c: '#00E5FF' }, { t: 'MODE', size: 46, y: 200, c: '#F5F0E8' }], '#2a1050');
  poster(BED_X + 0.45, 2.3, 0.5, 0.5, [{ t: '☾', size: 150, y: 130, c: '#FFB703' }], '#07070D');
  poster(BED_X + 4.2, 1.9, 0.7, 0.5, [{ t: 'SLEEP', size: 54, y: 70, c: '#FF1E27' }, { t: 'IS FOR', size: 34, y: 120, c: '#F5F0E8' }, { t: 'WINNERS', size: 40, y: 160, c: '#FFB703' }], '#101018');
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), stdM('#3a1a5a', { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.scale.set(1.5, 1, 1); rug.position.set(BED_X + 2.2, 0.004, 0.1); BED_G.add(rug);
  // rincón del cargador: mesita alta junto a la pared lateral, enchufe con LED
  box(BED_G, darkWood, CHG.x - 0.3, CHG.x + 0.3, 0.76, CHG.y, CHG.z - 0.28, CHG.z + 0.22); cyl(BED_G, metalM, CHG.x, 0, 0.76, CHG.z - 0.03, 0.03, 0.03, 8); cyl(BED_G, metalM, CHG.x, 0, 0.02, CHG.z - 0.03, 0.22, 0.22, 20);
  box(BED_G, stdM('#e8e4f0'), BED_X + 5.27, BED_X + 5.3, 0.3, 0.42, CHG.z - 0.12, CHG.z + 0.0);
  CHG_LED = glowSprite(BED_G, BED_X + 5.25, 0.36, CHG.z - 0.06, 0.25, '#00E5FF', 0.0);
  rod(BED_G, stdM('#F5F0E8'), V3(BED_X + 5.27, 0.33, CHG.z - 0.06), V3(CHG.x + 0.25, 0.79, CHG.z - 0.05), 0.008, 6);
  // el TRAGAMONEDAS: holograma sobre el celular junto a la almohada
  SLOT = new THREE.Group(); SLOT.position.set(CASINO_P.x + 0.05, MATT + 0.62, CASINO_P.z + 0.05); BED_G.add(SLOT);
  const sF = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.05), new THREE.MeshBasicMaterial({ color: col('#2a0a50'), transparent: true, opacity: 0.75, toneMapped: false })); SLOT.add(sF);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.13), new THREE.MeshBasicMaterial({ map: labelTex([{ t: '★ CASINO ★', size: 60, y: 54, c: '#FFE600' }], 400, 100, { bg: '#FF1E27' }), toneMapped: false, transparent: true })); top.position.set(0, 0.29, 0.03); SLOT.add(top);
  const SYM = ['7', '♥', '★', '$', '🔔', '7'];
  for (let k = 0; k < 3; k++) {
    const [c, g] = canvas(128, 768); g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, 128, 768); g.textAlign = 'center'; g.textBaseline = 'middle';
    SYM.forEach((s, i) => { g.font = '900 96px "DejaVu Sans", sans-serif'; g.fillStyle = ['#FF1E27', '#9D4EDD', '#00a8c0', '#2a8a3a', '#d09000', '#FF1E27'][i]; g.fillText(s, 64, 64 + i * 128); });
    const tx = cvTex(c); tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1, 1 / 6); slotTex.push(tx);
    const r = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.22), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false })); r.position.set(-0.19 + k * 0.19, 0.0, 0.03); SLOT.add(r); SLOT_REELS.push(r);
  }
  const rimS = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.012, 8, 4), neonM('#00E5FF')); rimS.rotation.z = Math.PI / 4; rimS.scale.set(1.2, 0.85, 1); rimS.position.z = 0.03; SLOT.add(rimS);
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: col(k % 2 ? '#FFE600' : '#FF1E27'), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); b.scale.set(0.07, 0.07, 1); b.position.set(Math.cos(a) * 0.37, Math.sin(a) * 0.27, 0.04); SLOT.add(b); SLOT_BULBS.push(b); }
  const lever = new THREE.Group(); lever.position.set(0.36, 0.0, 0.0); SLOT.add(lever); rod(lever, neonM('#F5F0E8'), V3(0, 0, 0), V3(0.05, 0.2, 0), 0.01, 6); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), neonM('#FF1E27')); knob.position.set(0.05, 0.2, 0); lever.add(knob);
  SLOT.userData.glow = glowSprite(BED_G, CASINO_P.x + 0.05, MATT + 0.45, CASINO_P.z + 0.1, 1.6, '#9D4EDD', 0.5);
  SLOT.userData.glow2 = glowSprite(BED_G, CASINO_P.x, MATT + 0.1, CASINO_P.z + 0.1, 0.8, '#00E5FF', 0.6);
}
const bedKey = new THREE.SpotLight(col('#b8a8ff'), 0, 10, 0.7, 0.6, 1.2); bedKey.position.set(BED_X + 1.2, 3.4, 2.6); bedKey.target.position.set(BED_X - 0.2, 0.6, -0.8); BED_G.add(bedKey, bedKey.target);
const phoneL = plight(BED_G, '#00E5FF', 0, 3.5, BED_X - 0.2, 1.3, -0.6), casinoL = plight(BED_G, '#9D4EDD', 0, 4, CASINO_P.x, MATT + 0.6, CASINO_P.z + 0.3), winL = plight(BED_G, '#9ad8ff', 0, 7, BED_X + 2.4, 1.8, WALL_Z + 0.6), chgL = plight(BED_G, '#00E5FF', 0, 3, CHG.x, 1.2, CHG.z + 0.3);
// ------------------------------------------------------------------ 3d. el cerebro frito: vacío de rejilla, cerebro gigante con pliegues, columnas, cables y letreros de neón
const BRAIN_G = new THREE.Group(); scene.add(BRAIN_G);
const BRAIN_C = V3(BRAIN_X + 0.3, 3.0, -4.2);
let BRAIN = null, BRAIN_MAT = null, PLAT_RING = null; const BR_SIGNS = [], BR_PTS = [];
const gridTex = (() => { const [c, g] = canvas(512, 512); g.fillStyle = '#07070D'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#3a1a70'; g.lineWidth = 3; for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, 512); g.moveTo(0, k * 64); g.lineTo(512, k * 64); g.stroke(); } const t = cvTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(20, 12); return t; })();
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 36), stdM('#ffffff', { map: gridTex, roughness: 0.35, metalness: 0.5, emissive: col('#ffffff'), emissiveMap: gridTex, emissiveIntensity: 0.5 })); fl.rotation.x = -Math.PI / 2; fl.position.set(BRAIN_X, 0, -6); BRAIN_G.add(fl);
  cyl(BRAIN_G, stdM('#14101c', { metalness: 0.7, roughness: 0.3 }), BRAIN_X, 0, 0.08, 0, 1.3, 1.35, 48);
  PLAT_RING = new THREE.Mesh(new THREE.TorusGeometry(1.33, 0.025, 8, 64), neonM('#9D4EDD')); PLAT_RING.rotation.x = Math.PI / 2; PLAT_RING.position.set(BRAIN_X, 0.08, 0); BRAIN_G.add(PLAT_RING);
  BRAIN = new THREE.Group(); BRAIN.position.copy(BRAIN_C); BRAIN_G.add(BRAIN);
  BRAIN_MAT = stdM('#e08ac8', { roughness: 0.45, metalness: 0.1, emissive: col('#6a1a6a'), emissiveIntensity: 0.5 });
  const foldM = stdM('#c8649e', { roughness: 0.5, metalness: 0.1, emissive: col('#4a0a4a'), emissiveIntensity: 0.45 });
  for (const sx of [-1, 1]) {
    const hemi2 = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), BRAIN_MAT); hemi2.scale.set(1.0, 1.05, 1.45); hemi2.position.x = sx * 0.78; BRAIN.add(hemi2);
    const r = mulberry32(sx > 0 ? 5 : 9);
    const capG = new THREE.SphereGeometry(0.07, 10, 8);
    const onS = (d) => V3(sx * 0.78 + d.x * 0.985, d.y * 1.035, d.z * 1.43);
    for (let k = 0; k < 46; k++) {
      const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1); let d = V3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
      if (d.x * sx < -0.6) continue;
      let t0 = V3(r() - 0.5, r() - 0.5, r() - 0.5).cross(d).normalize(); const pts = [];
      for (let j = 0; j < 9; j++) {
        pts.push(onS(d)); if (j % 2 === 0) BR_PTS.push(onS(d).multiplyScalar(1.0));
        t0.applyAxisAngle(d, (r() - 0.5) * 1.9); d = d.clone().addScaledVector(t0, 0.17).normalize(); t0 = t0.sub(d.clone().multiplyScalar(t0.dot(d))).normalize();
      }
      BRAIN.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.07, 8, false), foldM));
      for (const e of [pts[0], pts[pts.length - 1]]) { const c = new THREE.Mesh(capG, foldM); c.position.copy(e); BRAIN.add(c); }
    }
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 1.6, 20), BRAIN_MAT); stem.position.set(0, -1.4, -0.3); BRAIN.add(stem);
  glowSprite(BRAIN_G, BRAIN_C.x, BRAIN_C.y, BRAIN_C.z + 0.5, 9, '#9D4EDD', 0.4); BRAIN.userData.redGlow = glowSprite(BRAIN_G, BRAIN_C.x, BRAIN_C.y, BRAIN_C.z + 1.2, 5, '#FF1E27', 0.0);
  const cab = stdM('#1a1024', { metalness: 0.6, roughness: 0.4 });
  for (let k = 0; k < 9; k++) { const a = (k / 8 - 0.5) * 2.6; rod(BRAIN_G, cab, V3(BRAIN_C.x + Math.sin(a) * 1.6, BRAIN_C.y - 1.2, BRAIN_C.z + 0.2), V3(BRAIN_C.x + Math.sin(a) * 6, 0, BRAIN_C.z + 2.5 + Math.cos(a)), 0.08, 8); }
  for (let k = 0; k < 10; k++) { const x = BRAIN_X - 9 + k * 2.1 + (k > 4 ? 3 : 0), z = -5 - (k % 3) * 1.5, h = 3 + (k % 4) * 1.2; box(BRAIN_G, stdM('#0c0a14', { metalness: 0.6, roughness: 0.4 }), x - 0.25, x + 0.25, 0, h, z - 0.25, z + 0.25); box(BRAIN_G, neonM(k % 2 ? '#9D4EDD' : '#00E5FF'), x - 0.27, x + 0.27, h - 0.05, h, z - 0.27, z + 0.27); }
  // letreros de neón que se encienden: MALAS DECISIONES, COMIDA BASURA, ME RINDO
  [['MALAS DECISIONES', -2.3, 2.6, -1.6, 0.2], ['COMIDA BASURA', 2.6, 1.7, -1.4, -0.25], ['ME RINDO', -2.0, 0.9, -0.9, 0.3]].forEach(([s, dx, y, z, ry]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), new THREE.MeshBasicMaterial({ map: labelTex([{ t: s, size: 66, y: 66, c: '#FF1E27', shadow: '#FF1E27', blur: 20 }], 640, 150, { bg: 'rgba(7,7,13,0.85)' }), transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
    m.position.set(BRAIN_X + dx, y, z); m.rotation.y = ry; BRAIN_G.add(m); BR_SIGNS.push(m);
  });
}
const brainKey = new THREE.SpotLight(col('#e0c8ff'), 0, 12, 0.6, 0.6, 1.2); brainKey.position.set(BRAIN_X + 1.5, 5, 3); brainKey.target.position.set(BRAIN_X, 0.8, 0); BRAIN_G.add(brainKey, brainKey.target);
const brainL = plight(BRAIN_G, '#FF1E27', 0, 12, BRAIN_C.x, BRAIN_C.y, BRAIN_C.z + 2.4), brainV = plight(BRAIN_G, '#9D4EDD', 0, 10, BRAIN_C.x - 1, BRAIN_C.y + 1, BRAIN_C.z + 1.5);
// ------------------------------------------------------------------ 3d. la calle gris de la mañana: acera, asfalto, edificios, cafetería, parada de bus, semáforo y los 5 despertadores rojos
const STREET_G = new THREE.Group(); scene.add(STREET_G);
const ALARMS = [];
{
  const side = new THREE.Mesh(new THREE.PlaneGeometry(60, 2.4), stdM('#ffffff', { map: tiled(T_STONE, 30, 1.2), color: col('#7a7c88'), roughness: 0.8 })); side.rotation.x = -Math.PI / 2; side.position.set(STREET_X + 10, 0.0, -0.3); STREET_G.add(side);
  box(STREET_G, stdM('#5a5c66'), STREET_X - 20, STREET_X + 40, 0, 0.08, 0.86, 0.96);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(60, 12), stdM('#2a2c34', { roughness: 0.9 })); road.rotation.x = -Math.PI / 2; road.position.set(STREET_X + 10, -0.08, 6.9); STREET_G.add(road);
  for (let k = 0; k < 20; k++) box(STREET_G, neonM('#c8c8b0', 0.7), STREET_X - 18 + k * 3, STREET_X - 16.6 + k * 3, -0.07, -0.06, 3.0, 3.15);
  box(STREET_G, stdM('#4a4c58'), STREET_X - 20, STREET_X + 40, 0, 0.05, -1.5, -1.4);
  // fachadas: edificios con ventanas frías y locales
  const winT = (c1, seed) => { const [c, g] = canvas(128, 256); g.fillStyle = '#b8bcc8'; g.fillRect(0, 0, 128, 256); const r = mulberry32(seed); for (let y = 10; y < 256; y += 20) for (let x = 8; x < 128; x += 20) { g.fillStyle = r() > 0.85 ? c1 : '#5a6274'; g.fillRect(x, y, 12, 13); } const t = cvTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const WT = [winT('#a8c8e8', 3), winT('#e8d0a0', 7), winT('#9D4EDD', 11)], r = mulberry32(21);
  for (let k = 0; k < 16; k++) {
    const x0 = STREET_X - 12 + k * 3.4, w = 3.2, h = 5 + r() * 9, t = WT[k % 3].clone(); t.needsUpdate = true; t.repeat.set(w / 2, h / 3);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3), stdM('#ffffff', { map: t, color: col(['#8a8c9a', '#7a6c74', '#6a7488'][k % 3]), emissive: col('#ffffff'), emissiveMap: t, emissiveIntensity: 0.08, roughness: 0.8 })); m.position.set(x0 + w / 2, h / 2, -3.2); STREET_G.add(m);
    box(STREET_G, stdM('#2a2a34'), x0 + 0.05, x0 + w - 0.05, 0, 0.12, -1.72, -1.68);
  }
  // cafetería «CAFÉ 24H» con toldo, mesa y vapor; parada de bus; banca; bote de basura; semáforo
  const awn = stdM('#FF1E27', { roughness: 0.9 }); for (let k = 0; k < 8; k++) box(STREET_G, k % 2 ? awn : stdM('#F5F0E8', { roughness: 0.9 }), STREET_X + 3.0 + k * 0.4, STREET_X + 3.4 + k * 0.4, 2.3, 2.36, -1.7, -1.0);
  const cafeS = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.5), new THREE.MeshBasicMaterial({ map: labelTex([{ t: '☕ CAFÉ 24H', size: 76, y: 70, c: '#FFB703', shadow: '#FFB703', blur: 16 }], 512, 120, { bg: '#1a1218' }), toneMapped: false })); cafeS.position.set(STREET_X + 4.6, 2.75, -1.69); STREET_G.add(cafeS);
  box(STREET_G, stdM('#2a1a18'), STREET_X + 3.1, STREET_X + 6.2, 0.1, 2.2, -1.72, -1.69); const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshBasicMaterial({ color: col('#ffb870'), transparent: true, opacity: 0.55, toneMapped: false })); glass.position.set(STREET_X + 4.65, 1.25, -1.68); STREET_G.add(glass);
  cyl(STREET_G, metalM, STREET_X + 5.6, 0, 0.72, -1.25, 0.03, 0.03, 8); cyl(STREET_G, stdM('#3a3a44'), STREET_X + 5.6, 0.72, 0.75, -1.25, 0.3, 0.3, 20);
  for (let k = 0; k < 3; k++) { cyl(STREET_G, stdM('#F5F0E8'), STREET_X + 5.45 + k * 0.14, 0.75, 0.86, -1.2, 0.04, 0.045, 12); glowSprite(STREET_G, STREET_X + 5.45 + k * 0.14, 0.98, -1.2, 0.18, '#ffffff', 0.25); }
  box(STREET_G, metalM, STREET_X + 9.0, STREET_X + 9.05, 0, 2.3, -1.3, -1.25); box(STREET_G, metalM, STREET_X + 11.0, STREET_X + 11.05, 0, 2.3, -1.3, -1.25); box(STREET_G, stdM('#3a5a8a', { metalness: 0.4 }), STREET_X + 8.9, STREET_X + 11.15, 2.3, 2.38, -1.6, -0.9);
  const busS = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.3), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'BUS 7:15', size: 60, y: 54, c: '#F5F0E8' }], 320, 100, { bg: '#2a4a8a' }), toneMapped: false })); busS.position.set(STREET_X + 10.0, 2.55, -1.25); STREET_G.add(busS);
  box(STREET_G, darkWood, STREET_X + 9.3, STREET_X + 10.8, 0.42, 0.46, -1.35, -1.05);
  cyl(STREET_G, stdM('#3a5a4a'), STREET_X + 7.6, 0, 0.8, -1.2, 0.22, 0.25, 16);
  cyl(STREET_G, metalM, STREET_X + 14.0, 0, 3.0, 0.7, 0.05, 0.05, 8); box(STREET_G, stdM('#1a1a20'), STREET_X + 13.85, STREET_X + 14.15, 2.3, 3.0, 0.6, 0.8);
  for (const [y, c] of [[2.88, '#3a0a0a'], [2.65, '#ffb000'], [2.42, '#0a3a1a']]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), neonM(c)); l.position.set(STREET_X + 14.0, y, 0.81); STREET_G.add(l); }
  for (let k = 0; k < 9; k++) { const x = STREET_X - 6 + k * 4.2; cyl(STREET_G, metalM, x, 0, 3.2, 0.75, 0.045, 0.05, 8); box(STREET_G, metalM, x - 0.02, x + 0.5, 3.15, 3.2, 0.72, 0.78); glowSprite(STREET_G, x + 0.45, 3.1, 0.75, 0.6, '#d8e0ff', 0.3); }
  // los 5 despertadores rojos (flotan sobre la acera y suenan en cadena)
  for (let k = 0; k < 5; k++) {
    const g = new THREE.Group(); g.position.set(STREET_X + 1.6 + k * 1.25, 2.2 + 0.25 * Math.sin(k * 1.7), -0.6 - 0.35 * (k % 2)); STREET_G.add(g);
    const bodyM = stdM('#FF1E27', { metalness: 0.5, roughness: 0.3, emissive: col('#600008'), emissiveIntensity: 0.5 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 32), bodyM); body.rotation.x = Math.PI / 2; g.add(body);
    const fc = new THREE.Mesh(new THREE.CircleGeometry(0.26, 32), new THREE.MeshBasicMaterial({ map: (() => { const [c, gg] = canvas(256, 256); gg.fillStyle = '#F5F0E8'; gg.beginPath(); gg.arc(128, 128, 128, 0, 7); gg.fill(); gg.fillStyle = '#07070D'; for (let i = 0; i < 12; i++) { gg.save(); gg.translate(128, 128); gg.rotate(i / 12 * Math.PI * 2); gg.fillRect(-4, -116, 8, 22); gg.restore(); } gg.lineCap = 'round'; gg.strokeStyle = '#07070D'; gg.lineWidth = 12; gg.beginPath(); gg.moveTo(128, 128); gg.lineTo(128 + 50 * Math.cos(-1.2 + k), 128 + 50 * Math.sin(-1.2 + k)); gg.stroke(); gg.lineWidth = 8; gg.beginPath(); gg.moveTo(128, 128); gg.lineTo(128, 40); gg.stroke(); return cvTex(c); })(), toneMapped: false })); fc.position.z = 0.081; g.add(fc);
    for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), stdM('#d8d0c0', { metalness: 0.9, roughness: 0.2 })); b.position.set(sx * 0.18, 0.28, 0); b.rotation.z = -sx * 0.5; g.add(b); const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8), metalM); lg.position.set(sx * 0.18, -0.33, 0); lg.rotation.z = sx * 0.4; g.add(lg); }
    g.userData.glow = glowSprite(STREET_G, g.position.x, g.position.y, g.position.z + 0.1, 1.2, '#FF1E27', 0.0);
    ALARMS.push(g);
  }
}
const streetSun = new THREE.DirectionalLight(col('#c8d4f0'), 0); streetSun.position.set(STREET_X - 6, 9, 8); scene.add(streetSun);
const streetFill = plight(STREET_G, '#ffb070', 0, 6, STREET_X + 4.6, 1.4, -0.8);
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
  const winTex = (c1) => { const [c, g] = canvas(128, 256); g.fillStyle = '#0c0a14'; g.fillRect(0, 0, 128, 256); const r = mulberry32(c1.length * 7 + c1.charCodeAt(2)); for (let y = 8; y < 256; y += 16) for (let x = 8; x < 128; x += 16) if (r() > 0.45) { g.fillStyle = r() > 0.7 ? '#FFB703' : c1; g.fillRect(x, y, 9, 10); } const t = cvTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const WT = ['#9D4EDD', '#00E5FF', '#FF1E27'].map(winTex), r = mulberry32(17);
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

const T = { END: 70.7, CLOCKS: 7.78, SABOT: 15.95, PILLOW: 19.0, EXACTO: 27.1, ZOMBIE: 28.2, BRAIN: 39.75, RECOVER: 48.7, PROTO: 50.85, FINAL: 64.45 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['bed', 0], ['clocks', 'CLOCKS'], ['sabot', 'SABOT'], ['pillow', 'PILLOW'], ['exacto', 'EXACTO'], ['zombie', 'ZOMBIE'], ['brain', 'BRAIN'], ['recover', 'RECOVER'], ['proto', 'PROTO'], ['final', 'FINAL']];
function setAt(t) { let s = 'bed'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { clocks: 1, sabot: 1, exacto: 1, recover: 1 };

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
  // T6 E01: en la cama (piernas estiradas sobre el edredón), acostado, zombi
  bedPhone: { lean: 14, head: 16, ua_l: 52, fa_l: 74, ua_r: 50, fa_r: 72, th_l: 86, sh_l: -2, th_r: 84, sh_r: 0 },
  bedBook: { lean: 10, head: 20, ua_l: 50, fa_l: 66, ua_r: 46, fa_r: 70, th_l: 86, sh_l: -2, th_r: 84, sh_r: 0 },
  bedUp: { lean: 4, head: -34, ua_l: 44, fa_l: 72, ua_r: 40, fa_r: 74, th_l: 86, sh_l: -2, th_r: 84, sh_r: 0 },
  lie: { lean: 0, head: -4, ua_l: 8, fa_l: 10, ua_r: 4, fa_r: 8, th_l: -2, sh_l: 0, th_r: 2, sh_r: 0 },
  lieSide: { lean: 0, head: 8, ua_l: 40, fa_l: 60, ua_r: 30, fa_r: 50, th_l: 10, sh_l: -14, th_r: 16, sh_r: -20 },
  zombie: { lean: 24, head: 26, ua_l: 4, fa_l: 6, ua_r: 2, fa_r: 4, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  plug: { lean: 20, head: 14, ua_l: 10, fa_l: 16, ua_r: 78, fa_r: 10, th_l: -8, sh_l: -4, th_r: 10, sh_r: -6 },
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
// ------------------------------------------------------------------ coreografía del héroe (T6 E01): en la cama a las 2 AM con el brillo al 100 %, acostado junto al casino, zombi por la calle, frente al cerebro frito, el protocolo y la azotea
const ZW = { plan: null }, PW = { plan: null };
const ZOMBIE_X0 = STREET_X - 1.6, PROTO_X0 = BED_X + 1.15;
function buildPlans() {
  ZW.plan = walkPlan(EV.steps.zombie, ZOMBIE_X0, 0.42, () => 0, true);
  PW.plan = walkPlan(EV.steps.plug, PROTO_X0, 0.56, () => 0, true);
}
const PLUG_T = () => EV.steps.plug[0] + EV.steps.plug[1] * (EV.steps.plug[2] - 1) + 0.18;   // deja el celular en el cargador
// brillo kintsugi: nace con «¡RECUPERA TUS NOCHES!» y llega al máximo con las siete noches
const kin = (t) => clamp(t < T.RECOVER ? 0 : t < T.PROTO ? smooth(prog(t, EV.recupera, EV.recupera + 1.0)) : t < T.FINAL ? 0.5 + 0.5 * smooth(prog(t, EV.siete, EV.cabeza)) : 1);
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0 });
// ---- el celular: plano 3D grande (estilizado) delante de la cara; las manos se dibujan detrás
const PH_W = 0.2, PH_H = 0.36, PH_OFF = V3(0.5, 0.5, 0.2);
// dónde «duerme» el héroe: acostado con la cabeza en la almohada
const LIE = () => V3(BED_X - 0.12, MATT + 0.1, -0.78);
const BEDSIT = () => V3(BED_X - 0.5, MATT + 0.035, -0.62);
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ, gy = 0;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  const lie = (mood) => { const L = LIE(); x = L.x; y = L.y; z = L.z; p = breathe(PS.lie, t, 0.3); r.rot = -Math.PI / 2; r.shadow = 0; r.pull = 0.55; r.mood = mood; };
  r.hold = null; r.tap = null; r.book = null;
  if (set === 'bed') {
    // sentado en la cama con la espalda en la almohada: el celular a un palmo de la cara, brillo al 100 %; el pulgar no para de deslizar
    const B = BEDSIT(); x = B.x; y = B.y; z = B.z; r.pull = 0.75; r.shadow = 0;
    p = breathe(PS.bedPhone, t, 0.4); p.head += 2 * Math.sin(t * 0.9); r.mood = t >= EV.insomnio2 && t < EV.brillo ? 'shock' : 'numb';
    const P = V3(x, y, z).add(PH_OFF);
    r.hold = { p: P, lift: 1, kind: 'phone' };
    r.ikW.push({ side: 'l', amt: 1, w: P.clone().add(V3(-0.03, -PH_H * 0.38, 0)) });
    const sw = ((t * 1.3) % 1), v = lerp(-0.25, 0.25, smooth(prog(sw, 0.15, 0.6)));
    r.ikW.push({ side: 'r', amt: 0.9, w: P.clone().add(V3(0.03, -PH_H * 0.12 + v * 0.1, 0)) });
  } else if (set === 'pillow') {
    // acostado, ojos bien abiertos: el celular a 10 cm de la almohada brilla como un casino
    lie(t >= EV.vibrando ? 'shock' : 'numb');
    if (t >= EV.vibrando) p.head -= 10 * smooth(prog(t, EV.vibrando, EV.vibrando + 0.3));
  } else if (set === 'zombie') {
    // camina de perfil por la calle gris, encorvado, arrastrando los pies
    const o = walkActor(r, ZW.plan, t, PS.zombie); x = o.x; y = o.y - 0.02;
    p = { ...o.p, lean: 24 + 3 * Math.sin(t * 1.7), head: 26, ua_l: 6 + 10 * Math.sin(t * 2.4), fa_l: 8, ua_r: 4 - 10 * Math.sin(t * 2.4), fa_r: 6 };
    const al = win(t, EV.cinco - 0.05, EV.cinco + 1.1, 0.12);
    if (al > 0) p = mix(p, { ...p, ...PS.cover, th_l: p.th_l, sh_l: p.sh_l, th_r: p.th_r, sh_r: p.sh_r }, al * 0.85);
    if (t >= EV.treinta) p.lean += 6 * smooth(prog(t, EV.treinta, EV.treinta + 0.5));
    r.mood = al > 0.3 ? 'hurt' : 'tired';
  } else if (set === 'brain') {
    // diminuto sobre la plataforma frente al cerebro que chisporrotea; con «se rinde» cae de rodillas
    x = BRAIN_X - 0.15; gy = 0.08;
    p = breathe(PS.hunch, t, 0.5);
    if (t >= EV.malas) p = mix(p, PS.hunch, 1);
    const kn = smooth(prog(t, EV.rinde - 0.1, EV.rinde + 0.35));
    if (kn > 0) p = mix(p, breathe(PS.kneel, t, 0.4), kn);
    y = gy + supportDepth(p) + 0.02; plant(x, gy, z); r.mood = t >= EV.rinde ? 'hurt' : t >= EV.drop ? 'unsure' : 'tired';
  } else if (set === 'proto') {
    const plugT = PLUG_T();
    if (t < 53.0) {
      // se levanta y camina de perfil hasta la otra esquina: deja el celular cargando y lo pone en MODO AVIÓN
      if (t < EV.steps.plug[0] - 0.05) { x = PROTO_X0; p = breathe(PS.stand, t, 0.6); y = supportDepth(p) + 0.02; plant(x, 0, z); }
      else { const o = walkActor(r, PW.plan, t, PS.walkT); x = o.x; y = o.y - 0.02; p = o.p; }
      const reach = win(t, plugT - 0.35, 53.2, 0.25);
      if (reach > 0) { p = mix(p, breathe(PS.plug, t, 0.4), reach); r.ikW.push({ side: 'r', amt: reach, w: V3(CHG.x - 0.12, CHG.y + 0.1, CHG.z) }); }
      r.mood = t >= EV.avion ? 'proud' : 'focus';
    } else if (t < EV.siete - 0.2) {
      // en la cama con un libro; con «el techo» mira hacia arriba
      const B = BEDSIT(); x = B.x; y = B.y; z = B.z; r.pull = 0.75; r.shadow = 0;
      const up = win(t, EV.techo - 0.1, EV.cero + 0.4, 0.2);
      p = mix(breathe(PS.bedBook, t, 0.4), PS.bedUp, up); r.mood = up > 0.5 ? 'serene' : 'focus';
      const P = V3(x, y, z).add(V3(0.38, 0.45, 0.2)).add(V3(0, 0.05 * up, 0));
      r.book = { p: P, open: 1 - 0.6 * up };
      r.ikW.push({ side: 'l', amt: 1, w: P.clone().add(V3(-0.1, -0.05, 0)) }, { side: 'r', amt: 1, w: P.clone().add(V3(0.1, -0.05, 0)) });
    } else if (t < EV.animo - 0.1) {
      // siete noches durmiendo: ojos cerrados, el cuarto se oscurece y amanece siete veces
      lie('serene'); p = breathe(PS.lie, t, 0.6);
    } else {
      // amanece: de pie junto a la ventana, con las grietas de oro encendidas
      x = BED_X + 1.55; p = mix(breathe(PS.power, t, 0.6), breathe(PS.victory, t, 0.6), smooth(prog(t, EV.cabeza + 0.1, EV.cabeza + 0.5)));
      y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = 'proud';
    }
  } else if (set === 'final') {
    // de pie en la azotea al amanecer: poder → brazos arriba con el golpe final
    x = ROOF_X; p = breathe(PS.power, t, 0.6); if (t >= EV.final - 0.1) p = mix(p, breathe(PS.victory, t, 0.6), smooth(prog(t, EV.final - 0.1, EV.final + 0.25)));
    y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = t >= EV.sigueme ? 'fierce' : 'proud';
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

// ------------------------------------------------------------------ el celular 3D (pantalla viva: el feed al 100 % de brillo, el casino junto a la almohada, cargando → MODO AVIÓN)
const [PH_CV, PH_G] = canvas(360, 652);
const PH_TEX = cvTex(PH_CV);
const PHONE = new THREE.Group(); scene.add(PHONE);
let PH_GLOW = null;
{
  const body = new THREE.Mesh(new THREE.BoxGeometry(PH_W + 0.016, PH_H + 0.016, 0.014), stdM('#07070D', { metalness: 0.7, roughness: 0.25 })); body.position.z = -0.008; PHONE.add(body);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(PH_W, PH_H), new THREE.MeshBasicMaterial({ map: PH_TEX, toneMapped: false })); PHONE.add(scr);
  PH_GLOW = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: col('#00E5FF'), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); PH_GLOW.scale.set(0.9, 1.0, 1); PH_GLOW.position.z = -0.03; PHONE.add(PH_GLOW);
}
// el libro de la noche (tapas violeta, hojas crema)
const BOOK = new THREE.Group(); scene.add(BOOK);
{
  const cv = stdM('#9D4EDD', { roughness: 0.7 }), pg = stdM('#F5F0E8', { roughness: 0.95 });
  for (const sx of [-1, 1]) { const h = new THREE.Group(); h.userData.sx = sx; BOOK.add(h); const c = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.22, 0.008), cv); c.position.x = sx * 0.075; h.add(c); const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.205, 0.02), pg); p.position.set(sx * 0.072, 0, 0.012); h.add(p); }
}
function phoneUI(t, set) {
  const g = PH_G, w = 360, h = 652;
  g.save(); g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
  const F = (wt, s) => `${wt} ${s}px "DejaVu Sans", sans-serif`;
  const bar = (clock, bat) => { g.fillStyle = 'rgba(7,7,13,0.8)'; g.font = F(700, 20); g.textAlign = 'left'; g.fillText(clock, 22, 24); g.textAlign = 'right'; g.fillText(bat, w - 18, 24); g.textAlign = 'center'; };
  if (set === 'bed') {
    // el feed infinito con el brillo al máximo: blanco cian cegador
    const C = ['#e8fcff', '#bff6ff', '#9ef0ff', '#d0faff'], sc = (t * 1.3) * h * 0.6;
    for (let k = -1; k < 3; k++) { const idx = Math.floor(sc / h) + k, y = idx * h - sc; g.fillStyle = C[((idx % 4) + 4) % 4]; g.fillRect(0, y, w, h); g.fillStyle = 'rgba(0,120,150,0.35)'; g.font = F(900, 130); g.fillText('▶', w / 2, y + h / 2); g.fillStyle = '#07070D'; g.font = F(800, 24); g.fillText('♥ 2.1M', w - 70, y + h - 150); g.font = F(700, 20); g.textAlign = 'left'; g.fillText('@feed · un video más', 20, y + h - 60); g.textAlign = 'center'; }
    bar('2:00', '▮▮▮ 8%');
    if (t >= EV.brillo - 0.2) { const u = smooth(prog(t, EV.brillo - 0.2, EV.cien + 0.2)); g.fillStyle = 'rgba(7,7,13,0.78)'; rrect(g, 30, 60, w - 60, 70, 20); g.fill(); g.fillStyle = '#FFE600'; g.font = F(900, 30); g.fillText('☀', 66, 96); g.fillStyle = '#3a3a4a'; rrect(g, 96, 88, 200, 16, 8); g.fill(); g.fillStyle = '#00E5FF'; rrect(g, 96, 88, 200 * (0.7 + 0.3 * u), 16, 8); g.fill(); g.fillStyle = '#F5F0E8'; g.font = F(900, 20); g.fillText(`${Math.round(70 + 30 * u)}%`, 322, 97); }
  } else if (set === 'pillow') {
    // el casino: notificaciones y luces sin parar
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a0a6a'); gr.addColorStop(1, '#07070D'); g.fillStyle = gr; g.fillRect(0, 0, w, h); bar('2:47', '▮ 3%'); g.fillStyle = '#F5F0E8'; g.textAlign = 'left'; g.font = F(700, 20); g.fillText('2:47', 22, 24); g.textAlign = 'center';
    g.font = F(900, 64); g.fillStyle = '#F5F0E8'; g.fillText('2:47', w / 2, 100);
    const N = [['♥ 38 me gusta', '#FF1E27'], ['▶ nuevo video', '#9D4EDD'], ['✉ 12 mensajes', '#00E5FF'], ['★ ¡ganaste!', '#FFE600'], ['@ te mencionó', '#FF1E27'], ['▶ en vivo', '#9D4EDD']];
    const k0 = Math.floor(t * 3);
    for (let i = 0; i < 5; i++) { const n = N[(k0 + i) % N.length], y = 180 + i * 86; g.fillStyle = 'rgba(245,240,232,0.12)'; rrect(g, 20, y - 34, w - 40, 70, 16); g.fill(); g.fillStyle = n[1]; rrect(g, 34, y - 20, 40, 40, 10); g.fill(); g.fillStyle = '#F5F0E8'; g.font = F(800, 24); g.textAlign = 'left'; g.fillText(n[0], 90, y + 2); g.textAlign = 'center'; }
  } else if (set === 'proto') {
    // cargando lejos de la cama → MODO AVIÓN (todo se apaga)
    const av = t >= EV.avion, u = smooth(prog(t, EV.avion, EV.avion + 0.5));
    g.fillStyle = '#07070D'; g.fillRect(0, 0, w, h);
    g.font = F(900, 30); g.fillStyle = av ? '#FFB703' : '#00E5FF'; g.fillText(av ? '✈ MODO AVIÓN' : '⚡ CARGANDO', w / 2, 150);
    g.strokeStyle = '#F5F0E8'; g.lineWidth = 6; rrect(g, 90, 240, 180, 330, 24); g.stroke(); g.fillStyle = '#F5F0E8'; g.fillRect(150, 222, 60, 18);
    const lvl = 0.3 + 0.05 * Math.sin(t * 2) + 0.1 * smooth(prog(t, PLUG_T(), PLUG_T() + 3)); g.fillStyle = '#00E5FF'; g.fillRect(102, 558 - 306 * lvl, 156, 306 * lvl);
    g.font = F(900, 40); g.fillStyle = '#F5F0E8'; g.fillText(`${Math.round(lvl * 100)}%`, w / 2, 610);
    if (av) { g.globalAlpha = u; g.fillStyle = 'rgba(7,7,13,0.7)'; g.fillRect(0, 0, w, h); g.font = F(900, 150); g.fillStyle = '#FFB703'; g.fillText('✈', w / 2, 360); g.font = F(900, 30); g.fillStyle = '#F5F0E8'; g.fillText('0 notificaciones', w / 2, 520); g.globalAlpha = 1; }
  }
  g.restore(); PH_TEX.needsUpdate = true;
}
// ------------------------------------------------------------------ el mundo: ventana que cambia, el casino que gira, los despertadores, el cerebro y sus letreros, el sol de la azotea
const _sky = (a, b, u) => col(a).lerp(col(b), clamp(u));
function windowSky(t, set) {
  if (set === 'proto' && t >= EV.siete - 0.2) {
    // siete noches: el cielo de la ventana pasa de noche a amanecer siete veces
    if (t < EV.animo - 0.1) { const NI = EV.nights; let k = 0; for (let i = 0; i < NI.length; i++) if (t >= NI[i]) k = i; const ph = clamp(prog(t, NI[k], NI[k] + 0.55)); const day = Math.sin(Math.PI * ph); return _sky('#0a0a24', '#ffb070', day); }
    return _sky('#ff9a50', '#ffd890', smooth(prog(t, EV.animo, EV.cabeza + 0.5)));
  }
  return col('#0a0a24');
}
function updateWorld(t, set) {
  BED_G.visible = set === 'bed' || set === 'pillow' || set === 'proto'; BRAIN_G.visible = set === 'brain'; STREET_G.visible = set === 'zombie'; ROOF_G.visible = set === 'final';
  PHONE.visible = false; BOOK.visible = false;
  if (BED_G.visible) {
    WIN_SKY.material.color.copy(windowSky(t, set));
    SLOT.visible = set === 'pillow'; SLOT.userData.glow.visible = SLOT.userData.glow2.visible = set === 'pillow';
    if (set === 'pillow') {
      const vib = t >= EV.vibrando && t < EV.sil[0] ? 1 : 0, jack = t >= EV.casino ? 1 : 0;
      SLOT.position.y = MATT + 0.62 + 0.015 * Math.sin(t * 2.2); if (shotAt(t).key === 'pCM') SLOT.position.y = 9; SLOT.rotation.y = 0.25 + 0.05 * Math.sin(t * 0.7); SLOT.scale.setScalar(1 + 0.12 * (t >= EV.casino ? pulse(t, EV.casino, 0.4) : 0));
      SLOT_REELS.forEach((r, k) => { const stop = EV.casino + 0.15 * k; const sp = t < stop ? (t * (5 + k)) % 1 : 0; slotTex[k].offset.y = t < stop ? sp : 5 / 6; });
      SLOT_BULBS.forEach((b, k) => { b.material.opacity = ((Math.floor(t * 8) + k) % 2 ? 0.95 : 0.25) * (t >= EV.sil[0] && t < EV.sil[1] ? 0.4 : 1); });
      SLOT.userData.glow.material.opacity = 0.45 + 0.25 * jack + 0.1 * Math.sin(t * 9);
      PHONE.visible = true; PHONE.position.copy(CASINO_P).add(V3(0.012 * vib * Math.sin(t * 90), 0.004, 0.01 * vib * Math.cos(t * 77))); PHONE.rotation.set(-Math.PI / 2, 0, 0.5 + 0.04 * vib * Math.sin(t * 60)); PHONE.scale.setScalar(1);
      PH_GLOW.material.color.set('#9D4EDD'); PH_GLOW.material.opacity = 0.7; phoneUI(t, set);
    }
    CHG_LED.material.opacity = set === 'proto' && t >= PLUG_T() ? 0.9 : 0;
    LAMP_GLOW.material.opacity = set === 'proto' && t >= EV.libro - 0.3 && t < EV.siete - 0.2 ? 0.6 : 0;
    BED_CLOCK.visible = true;
  }
  if (BRAIN_G.visible) {
    const pre = t < EV.drop, dr = t >= EV.drop ? pulse(t, EV.drop, 0.6) : 0;
    BRAIN.scale.setScalar(1 + 0.03 * Math.sin(t * 3) + 0.08 * dr);
    BRAIN.rotation.y = -0.25 + 0.12 * Math.sin(t * 0.4); BRAIN.rotation.x = 0.05 * Math.sin(t * 0.5);
    const fl = (Math.sin(t * 37) > 0.2 ? 1 : 0.4);
    BRAIN_MAT.emissive.set(pre ? '#6a1a6a' : '#8a0a2a'); BRAIN_MAT.emissiveIntensity = (pre ? 0.5 : 0.7 + 0.6 * fl) + 1.2 * dr;
    BRAIN.userData.redGlow.material.opacity = pre ? 0.15 * smooth(prog(t, EV.destruyendo, EV.drop)) : 0.35 + 0.25 * fl;
    const ST = [EV.malas, EV.basura, EV.rinde];
    BR_SIGNS.forEach((m, i) => { const a = t >= ST[i] ? smooth(prog(t, ST[i], ST[i] + 0.08)) : 0; m.material.opacity = a * (Math.sin(t * 29 + i * 3) > -0.6 ? 1 : 0.3); m.scale.setScalar(1 + 0.25 * (t >= ST[i] ? pulse(t, ST[i], 0.2) : 0)); });
    PLAT_RING.material.color.set(pre ? '#9D4EDD' : '#FF1E27');
  }
  if (STREET_G.visible) {
    ALARMS.forEach((g, k) => {
      const t0 = EV.cinco + 0.18 * k, ring = t >= t0 && t < EV.cinco + 1.6 ? 1 : 0;
      g.rotation.set(0, -0.35, ring * 0.14 * Math.sin(t * 70 + k)); g.position.y = 2.2 + 0.25 * Math.sin(k * 1.7) + 0.05 * Math.sin(t * 1.3 + k) + ring * 0.02 * Math.sin(t * 90);
      g.scale.setScalar(1 + 0.25 * (t >= t0 ? pulse(t, t0, 0.18) : 0)); g.userData.glow.material.opacity = ring ? 0.6 + 0.3 * Math.sin(t * 40) : 0.12;
    });
  }
  if (ROOF_G.visible) { const u = smooth(prog(t, T.FINAL, T.END)); SUNDISC.position.y = lerp(1, 9, u); SUNDISC.material.opacity = 0.7 + 0.3 * u; }
}
// el celular y el libro siguen a la mano (después de calcular al héroe)
function postActor(t, set, A, J) {
  const toCam = (p, d) => p.clone().add(camera.position.clone().sub(p).normalize().multiplyScalar(d));
  if (set === 'bed' && A.hold) {
    PHONE.visible = true; PHONE.position.copy(toCam(A.hold.p, A.pull + 0.06)); PHONE.quaternion.copy(camera.quaternion); PHONE.rotateY(-0.35); PHONE.scale.setScalar(0.62);
    PH_GLOW.material.color.set('#00E5FF'); PH_GLOW.material.opacity = 0.75; phoneUI(t, set);
  }
  if (set === 'proto' && t < EV.libro - 0.3) {
    PHONE.visible = true; PH_GLOW.material.color.set(t >= EV.avion ? '#FFB703' : '#00E5FF'); PH_GLOW.material.opacity = t >= EV.avion ? 0.35 : 0.5;
    if (t < PLUG_T() && J) { const hp = J.world(J.ha_r); PHONE.position.copy(toCam(hp, 0.08)).add(V3(0.02, 0.06, 0)); PHONE.quaternion.copy(camera.quaternion); PHONE.scale.setScalar(0.75); }
    else { PHONE.position.set(CHG.x + 0.02, CHG.y + 0.17, CHG.z + 0.05); PHONE.rotation.set(-0.25, 0.2, 0); PHONE.scale.setScalar(1); }
    phoneUI(t, set);
  }
  if (A.book) {
    BOOK.visible = true; BOOK.position.copy(toCam(A.book.p, A.pull + 0.05)); BOOK.quaternion.copy(camera.quaternion); BOOK.rotateX(-0.35);
    BOOK.children.forEach((h) => { h.rotation.y = -h.userData.sx * (Math.PI / 2) * (1 - A.book.open) * 0.9; });
  }
}
function drawMockers(t, fr, set) { PL[1].m.visible = false; PL[3].m.visible = false; PLW.m.visible = false; return []; }
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim cian de la pantalla; venas kintsugi oro desde «¡RECUPERA!»
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#07070D' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'bed' ? rimC('rgba(0,229,255,1)', 1, 2.2) : set === 'pillow' ? rimC('rgba(157,78,221,0.95)', 1, -1.6) : set === 'brain' ? rimC('rgba(255,30,39,0.95)', 1, 1.6) : set === 'zombie' ? rimC('rgba(200,212,240,0.8)', 1, 1.6) : set === 'proto' || set === 'final' ? rimC('rgba(255,183,3,0.95)', 1, 1.6) : rimC('rgba(157,78,221,0.95)', 1, 1.6);
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,183,3,${0.25 + 0.5 * g})` : set === 'bed' ? 'rgba(0,229,255,0.35)' : 'rgba(157,78,221,0.2)', rim, face: face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) }) };
}
// ------------------------------------------------------------------ cielo: noche violeta del algoritmo → amanecer dorado de la hora sagrada → azotea en oro, violeta y rojo
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const stops = set === 'zombie' ? [[0, '#5a6478'], [0.42, '#9aa4b8'], [0.5, '#c8ccd4'], [0.56, '#7a808e'], [1, '#2a2c34']]
    : set === 'final' ? [[0, '#2a1a5a'], [0.36, '#c03a60'], [0.47, '#ffb040'], [0.52, '#ffe080'], [0.58, '#6a2a40'], [1, '#0a0610']]
    : set === 'brain' ? [[0, '#06040e'], [0.5, '#1a0a2a'], [1, '#06040e']]
    : [[0, '#05050c'], [0.5, '#0c0a1c'], [1, '#05050c']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; });
  MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: la cara, el reloj, el casino, el cerebro, el celular)
const SHOTS = [
  [0, 'hECU'], [3.2, 'hMid'], [5.85, 'hClock'], [T.CLOCKS, 'flat'],
  [T.PILLOW, 'pWide'], [21.25, 'pTop'], [23.15, 'pCM'], [24.7, 'pCasino'], [T.EXACTO, 'flat'],
  [T.ZOMBIE, 'zTrack'], [31.6, 'zAlarm'], [33.0, 'zClose'], [36.5, 'zWide'],
  [T.BRAIN, 'bECU'], [43.88, 'bWide'], [45.3, 'bLow'], [47.0, 'bMid'], [T.RECOVER, 'flat'],
  [T.PROTO, 'kWalk'], [53.0, 'kPhone'], [55.85, 'kBook'], [59.15, 'kNights'], [62.3, 'kWake'], [T.FINAL, 'fWide'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b);
  switch (sh.key) {
    case 'hECU': { const e = easeOut(u(0, 3.2)); return { tx: A.hip.x + 0.34, ty: A.hip.y + 0.74, tz: A.hip.z + 0.6, d: lerp(1.5, 1.2, e), yaw: 0.22, el: 0.02 }; }
    case 'hMid': return { tx: BED_X - 0.6, ty: 1.0, tz: -0.7, d: lerp(3.3, 3.0, u(3.2, 5.85)), yaw: 0.32, el: 0.12 };
    case 'hClock': return { tx: BED_X - 1.86, ty: 0.7, tz: -1.0, d: lerp(1.3, 1.15, u(5.85, T.CLOCKS)), yaw: 0.08, el: 0.04 };
    case 'pWide': { const e = easeOut(u(T.PILLOW, 21.25)); return { tx: BED_X + 0.1, ty: 1.0, tz: -0.9, d: lerp(4.6, 4.2, e), yaw: 0.22, el: 0.22 }; }
    case 'pTop': return { tx: BED_X - 0.5, ty: 0.75, tz: -1.0, d: 2.9, yaw: 0.12, el: 0.62 };
    case 'pCM': return { tx: (PILLOW.x1 + CASINO_P.x) / 2 - 0.02, ty: MATT + 0.05, tz: CASINO_P.z + 0.1, d: lerp(1.05, 0.95, u(23.15, 24.7)), yaw: 0.55, el: 0.72 };
    case 'pCasino': return { tx: CASINO_P.x + 0.02, ty: MATT + 0.45, tz: CASINO_P.z + 0.1, d: lerp(2.1, 1.75, u(24.7, T.EXACTO)), yaw: 0.3, el: 0.12 };
    case 'zTrack': return { tx: A.hip.x + 0.45, ty: A.hip.y + 0.7, tz: -0.3, d: 4.2, yaw: 0.12, el: 0.05 };
    case 'zAlarm': return { tx: A.hip.x + 1.1, ty: 1.75, tz: -0.5, d: 5.8, yaw: 0.18, el: -0.1 };
    case 'zClose': return { tx: A.hip.x + 0.3, ty: A.hip.y + 0.75, tz: 0, d: lerp(2.9, 2.6, u(33.0, 36.5)), yaw: 0.35, el: 0.05 };
    case 'zWide': { const e = easeOut(u(36.5, T.BRAIN)); return { tx: A.hip.x + 1.4, ty: 1.6, tz: -1.0, d: lerp(7.0, 7.8, e), yaw: 0.14, el: 0.08 }; }
    case 'bECU': { const e = u(T.BRAIN, 43.88); return { tx: BRAIN_C.x + 0.5, ty: BRAIN_C.y - 0.25, tz: BRAIN_C.z + 0.8, d: lerp(5.4, 4.5, e), yaw: 0.18, el: 0.04 }; }
    case 'bWide': { const e = easeOut(u(43.88, 45.3)); return { tx: BRAIN_X + 0.1, ty: 2.2, tz: -2.0, d: lerp(10.5, 9.5, e), yaw: 0.15, el: 0.02 }; }
    case 'bLow': return { tx: A.hip.x + 0.4, ty: A.hip.y + 1.3, tz: -0.8, d: 4.6, yaw: 0.3, el: -0.16 };
    case 'bMid': return { tx: A.hip.x + 0.2, ty: A.hip.y + 0.6, tz: -0.3, d: lerp(3.6, 3.3, u(47.0, T.RECOVER)), yaw: -0.25, el: 0.05 };
    case 'kWalk': return { tx: A.hip.x + 0.55, ty: A.hip.y + 0.7, tz: -0.3, d: 4.4, yaw: 0.14, el: 0.06 };
    case 'kPhone': return { tx: CHG.x - 0.1, ty: CHG.y + 0.25, tz: CHG.z, d: lerp(1.25, 1.12, u(53.0, 55.85)), yaw: 0.82, el: 0.12 };
    case 'kBook': return { tx: BEDSIT().x + 0.3, ty: BEDSIT().y + 0.6, tz: -0.4, d: 2.5, yaw: 0.3, el: 0.08 };
    case 'kNights': return { tx: BED_X + 0.15, ty: 1.35, tz: -1.0, d: lerp(6.3, 5.9, u(59.15, 62.3)), yaw: 0.06, el: 0.1 };
    case 'kWake': return { tx: A.hip.x + 0.45, ty: A.hip.y - 0.05, tz: -0.6, d: 6.4, yaw: 0.22, el: 0.04 };
    case 'fWide': { const e = easeOut(u(T.FINAL, T.END)); return { tx: A.hip.x + 0.3, ty: A.hip.y + 0.95, tz: -0.6, d: lerp(6.4, 7.6, e), yaw: 0.26, el: 0.02 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) { let a = 0.02 * pulseOn(t, EV.vibrando, 0.3) + 0.03 * pulseOn(t, EV.casino, 0.35) + 0.035 * pulseOn(t, EV.cinco, 0.5) + 0.02 * pulseOn(t, EV.destruyendo, 0.4) + 0.06 * pulseOn(t, EV.drop, 0.5) + 0.02 * pulseOn(t, EV.malas, 0.25) + 0.02 * pulseOn(t, EV.basura, 0.25) + 0.03 * pulseOn(t, EV.rinde, 0.3) + 0.012 * pulseOn(t, PLUG_T(), 0.3) + 0.05 * pulseOn(t, EV.final, 0.4); if (t >= EV.drop && t < T.RECOVER) a += 0.006; return a; }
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
  bedKey.intensity = 0; phoneL.intensity = 0; casinoL.intensity = 0; winL.intensity = 0; chgL.intensity = 0; brainKey.intensity = 0; brainL.intensity = 0; brainV.intensity = 0; streetSun.intensity = 0; streetFill.intensity = 0; roofSun.intensity = 0; roofFill.intensity = 0;
  if (set === 'bed') { bedKey.intensity = 10; phoneL.position.copy(A.hip).add(V3(0.5, 0.75, 0.5)); phoneL.intensity = 9 + 1.5 * Math.sin(t * 7); winL.intensity = 1.5; hemi.intensity = 0.28; F('#0a0818', 0.02); }
  else if (set === 'pillow') { bedKey.intensity = 9; casinoL.intensity = 6 + 3 * (Math.floor(t * 8) % 2) + 6 * pulseOn(t, EV.casino, 0.5); casinoL.color.set(Math.floor(t * 4) % 2 ? '#9D4EDD' : '#00E5FF'); winL.intensity = 1.5; hemi.intensity = 0.28; F('#0a0818', 0.02);
    if (t >= EV.sil[0] && t < EV.sil[1]) { casinoL.intensity = 3; bedKey.intensity = 4; } }
  else if (set === 'proto') {
    const day = WIN_SKY.material.color, br = (day.r + day.g + day.b) / 3;
    bedKey.intensity = 20 + 10 * br; winL.color.copy(day); winL.intensity = 3 + 10 * br; chgL.intensity = t >= PLUG_T() ? 2.5 : 0; hemi.color.set(lerpC('#6a4aa0', '#e0a070', br)); hemi.intensity = 0.55 + 0.4 * br; F(lerpC('#0a0818', '#3a2a30', br), 0.018);
  }
  else if (set === 'zombie') { streetSun.intensity = 1.6; streetFill.intensity = 3; hemi.color.set('#a8b4cc'); hemi.groundColor.set('#2a2a30'); hemi.intensity = 0.75; moonL.intensity = 0; keyL.intensity = 0.5; keyL.color.set('#dce4f4'); F('#8a92a4', 0.03); }
  else if (set === 'brain') { const dr = t >= EV.drop; brainKey.intensity = 18; brainL.intensity = dr ? 14 + 22 * pulseOn(t, EV.drop, 0.6) + 8 * (Math.sin(t * 37) > 0.2 ? 1 : 0) : 3 + 8 * smooth(prog(t, EV.destruyendo, EV.drop)); brainV.intensity = 10; hemi.color.set('#6a2a80'); hemi.intensity = 0.4; F('#0a0614', 0.022); }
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
    if (set === 'brain') { const ph = (t * 0.02 + s.a) % 1; mistPts.set(i, BRAIN_X - 8 + ph * 16, 0.2 + s.b * 3, -6 + s.c * 5, [0.5, 0.3, 0.8], 0.18, 2.4 + 2 * s.d); }
    else if (set === 'zombie') { const ph = (t * 0.01 + s.a) % 1; mistPts.set(i, A.hip.x - 12 + ph * 24, 0.2 + s.b * 2.5, -3 + s.c * 4, [0.78, 0.8, 0.86], 0.22, 3 + 3 * s.d); }
    else if (set === 'final') { const ph = (t * 0.015 + s.a) % 1; mistPts.set(i, ROOF_X - 12 + ph * 24, -3 + s.b * 6, -12 - s.c * 20, [1, 0.6, 0.55], 0.2, 4 + 4 * s.d); }
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'bed' || set === 'pillow' || set === 'proto') { const ph = (t * (0.02 + 0.03 * s.e) + s.a) % 1; o = [BED_X - 2 + s.b * 6, 0.3 + ph * 2.6, -2 + s.c * 2.4, i % 2 ? [0.6, 0.9, 1] : [0.75, 0.5, 1], 0.28 * Math.sin(Math.PI * ph), 0.004 + 0.005 * s.e]; }
    else if (set === 'brain') { const ph = (t * (0.08 + 0.1 * s.e) + s.a) % 1; o = [BRAIN_C.x - 3 + s.b * 6, 0.4 + ph * 5, BRAIN_C.z + 0.5 + s.c * 3, i % 2 ? [1, 0.2, 0.25] : [0.7, 0.4, 1], 0.6 * Math.sin(Math.PI * ph), 0.006 + 0.008 * s.e]; }
    else if (set === 'zombie') { const ph = (t * (0.02 + 0.03 * s.e) + s.a) % 1; o = [A.hip.x - 4 + s.b * 9, 0.2 + ph * 3, -1.5 + s.c * 2.4, [0.85, 0.85, 0.9], 0.25 * Math.sin(Math.PI * ph), 0.004 + 0.005 * s.e]; }
    else if (set === 'final') { const ph = (t * (0.06 + 0.08 * s.e) + s.a) % 1; o = [ROOF_X - 5 + s.b * 10, ph * 5, -3 + s.c * 4, i % 3 ? [1, 0.72, 0.05] : [0, 0.9, 1], 0.6 * Math.sin(Math.PI * ph), 0.008 + 0.012 * s.e]; }
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const bursts = [];
  if (set === 'pillow' && t >= EV.casino) bursts.push([EV.casino, V3(CASINO_P.x + 0.05, MATT + 0.62, CASINO_P.z + 0.1), 0.7, [1, 0.9, 0], [1, 0.12, 0.15]]);
  if (set === 'zombie') for (let k = 0; k < 5; k++) { const t0 = EV.cinco + 0.18 * k; if (t >= t0 && t < t0 + 1.2) bursts.push([t0, ALARMS[k].position.clone(), 0.8, [1, 0.12, 0.15], [1, 0.9, 0.8]]); }
  if (set === 'brain') { if (t >= EV.drop) bursts.push([EV.drop, BRAIN_C.clone().add(V3(0, 0, 1.3)), 2.6, [1, 0.12, 0.15], [0.62, 0.3, 0.87]]); for (const q of [EV.malas, EV.basura, EV.rinde]) if (t >= q && t < q + 1.0) bursts.push([q, BRAIN_C.clone().add(V3(Math.sin(q * 7) * 1.2, 0.6, 1.2)), 1.2, [1, 0.12, 0.15], [1, 0.9, 0.3]]); }
  if (set === 'proto' && t >= PLUG_T() && t < PLUG_T() + 1) bursts.push([PLUG_T(), V3(CHG.x, CHG.y + 0.1, CHG.z + 0.1), 0.5, [0, 0.9, 1], [1, 1, 1]]);
  if (set === 'proto' && t >= EV.cabeza) bursts.push([EV.cabeza, chest.clone(), 1.8, [1, 0.72, 0.05], [0, 0.9, 1]]);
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
      o = [chest.x + Math.cos(a2) * (0.1 + 0.4 * ph), chest.y - 0.3 + s.c * 0.7 + ph * 0.6, chest.z + 0.1 + Math.sin(a2) * 0.15, i % 3 ? [1, 0.72, 0.05] : [0, 0.9, 1], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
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

// ------------------------------------------------------------------ los pósters a pantalla completa (T6 E01)
const ST_INK = { color: PK.cream, back: '#d8cfc4', ink: PK.coal, seed: 9 };
const fullBg = (c) => { ctx.fillStyle = c; ctx.fillRect(-40, -40, W + 80, H + 80); };
const fig = (hip, k, pose, o = {}) => drawStick(hip, k, pose, { seed: 9 + (o.fr || 0) * 7, facing: o.f || 1, anchorHip: true, color: o.color || PK.cream, back: o.back || '#d8cfc4', ink: o.ink || PK.coal, glow: o.glow || 'none', cracks: o.cracks || 0, rim: o.rim, ik: o.ik,
  post: (J, k2, f) => { face({ ink: o.ink || PK.coal, ...(MOOD[o.mood] || {}) })(J, k2, f); if (o.after) o.after(J, k2, f); } });
const txtC = (s, x, y, size, c, wt = 900, ls = '-2px') => { ctx.font = `${wt} ${size}px ${SANS}`; ctx.letterSpacing = ls; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = c; ctx.fillText(s, x, y); ctx.letterSpacing = '0px'; };
function stampMark(x, y, s, rot, a, txt, c = PK.mag, fill = false, font = SANS, it = '') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha *= a;
  ctx.font = `${it}900 58px ${font}`; const w = ctx.measureText(txt).width + 64;
  if (fill) { ctx.fillStyle = c; rrect(ctx, -w / 2, -50, w, 100, 8); ctx.fill(); ctx.fillStyle = PK.cream; }
  else { ctx.strokeStyle = c; ctx.lineWidth = 10; rrect(ctx, -w / 2, -50, w, 100, 8); ctx.stroke(); ctx.fillStyle = c; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 4); ctx.restore();
}
function badge(txt, x, y, rot, crossed, t0, t, fr, sc = 1) {
  const a = prog(t, t0, t0 + 0.05); if (a <= 0) return null;
  const pop = 1 + 0.4 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.translate(x + jit(fr, 3, 2.5), y + jit(fr, 4, 2.5)); ctx.rotate(rot + jit(fr, 5, 0.006)); ctx.scale(pop * sc, pop * sc); ctx.globalAlpha = a;
  ctx.font = `900 58px ${SANS}`; ctx.letterSpacing = '3px'; const w = ctx.measureText(txt).width + 60, h = 96;
  if (crossed) { ctx.fillStyle = 'rgba(7,7,13,0.8)'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = PK.mag; ctx.lineWidth = 9; ctx.strokeRect(-w / 2, -h / 2, w, h); ctx.fillStyle = PK.mag; }
  else { ctx.fillStyle = PK.coal; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = PK.cream; ctx.lineWidth = 4; ctx.strokeRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18); ctx.fillStyle = PK.cream; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 4);
  ctx.restore();
  return [x - w / 2 * sc, y - h / 2 * sc, x + w / 2 * sc, y + h / 2 * sc];
}
const hazard = (y, h, c1 = PK.fire, c2 = PK.coal) => { ctx.save(); ctx.beginPath(); ctx.rect(0, y, W, h); ctx.clip(); ctx.fillStyle = c1; ctx.fillRect(0, y, W, h); ctx.fillStyle = c2; for (let x = -h; x < W + h; x += 2 * h) { ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + h, y); ctx.lineTo(x + 2 * h, y); ctx.lineTo(x + h, y + h); ctx.closePath(); ctx.fill(); } ctx.restore(); };
// el celular en 2D (rectángulo con brillo) en la mano del monito del póster
function phone2Dp(x, y, s, rot, on, c = PK.cyan) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  if (on) { const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 220); g.addColorStop(0, 'rgba(0,229,255,0.55)'); g.addColorStop(1, 'rgba(0,229,255,0)'); ctx.fillStyle = g; ctx.fillRect(-220, -220, 440, 440); }
  ctx.fillStyle = PK.coal; rrect(ctx, -34, -60, 68, 120, 12); ctx.fill(); ctx.fillStyle = on ? c : '#2a2a34'; rrect(ctx, -27, -52, 54, 104, 8); ctx.fill();
  ctx.restore();
}
// batería 2D (contorno + nivel)
function battery2D(x, y, w, lvl, c, label, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; const h = w * 0.42;
  ctx.fillStyle = 'rgba(7,7,13,0.82)'; rrect(ctx, x - w / 2 - 18, y - h / 2 - 18, w + 60, h + 36, 18); ctx.fill();
  ctx.strokeStyle = PK.cream; ctx.lineWidth = 8; rrect(ctx, x - w / 2, y - h / 2, w, h, 14); ctx.stroke(); ctx.fillStyle = PK.cream; ctx.fillRect(x + w / 2 + 4, y - h * 0.18, 14, h * 0.36);
  ctx.fillStyle = c; ctx.fillRect(x - w / 2 + 12, y - h / 2 + 12, (w - 24) * clamp(lvl), h - 24);
  if (label) { ctx.font = `900 ${Math.round(h * 0.62)}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 8; ctx.strokeStyle = PK.coal; ctx.strokeText(label, x, y + 4); ctx.fillStyle = PK.cream; ctx.fillText(label, x, y + 4); }
  ctx.restore();
  return [x - w / 2 - 30, y - h / 2 - 30, x + w / 2 + 50, y + h / 2 + 30];
}
function clockCard(x, y, s, txt, rot, dig = PK.mag) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(7,7,13,0.3)'; rrect(ctx, -398, -150, 820, 320, 34); ctx.fill();
  ctx.fillStyle = PK.coal; rrect(ctx, -410, -160, 820, 320, 34); ctx.fill(); ctx.strokeStyle = '#2a2a3a'; ctx.lineWidth = 8; rrect(ctx, -384, -134, 768, 268, 22); ctx.stroke();
  ctx.font = `900 250px ${SANS}`; ctx.letterSpacing = '6px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = dig; ctx.shadowBlur = 30; ctx.fillStyle = dig; ctx.fillText(txt, 0, 12); ctx.shadowBlur = 0; ctx.letterSpacing = '0px';
  ctx.restore();
}
function poster(t, set, fr) {
  ctx.save();
  const pk = (t0, tau = 0.25) => (t >= t0 ? pulse(t, t0, tau) : 0);
  const shk = set === 'clocks' ? 2 + 16 * Math.max(pk(EV.medianoche, 0.2), pk(EV.una, 0.2), pk(EV.dos2, 0.2)) : set === 'sabot' ? 6 + 34 * Math.max(pk(T.SABOT, 0.35), pk(EV.autosabotaje, 0.4)) : set === 'exacto' ? 3 + 26 * pk(T.EXACTO, 0.35) : set === 'recover' ? 3 + 22 * pk(EV.recupera + 0.1, 0.4) : 2;
  ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'clocks') {
    // «Un video más» → 00:00 · «El último» → 01:30 · «Ya me duermo» → 02:40: relojes gigantes limpios y el monito pegado a la pantalla
    fullBg(PK.cream);
    ctx.save(); ctx.globalAlpha = 0.07; ctx.translate(540, 960); ctx.rotate(-0.15); for (let k = -8; k <= 8; k++) txtC('UN VIDEO MÁS · UN VIDEO MÁS', ((k * 300 + t * 60) % 600) - 300, k * 130, 92, PK.coal); ctx.restore();
    const steps = [[T.CLOCKS, '23:59'], [EV.medianoche, '00:00'], [EV.una, '01:30'], [EV.dos2, '02:40']];
    let cur = steps[0]; for (const q of steps) if (t >= q[0]) cur = q;
    const e = 1 + 0.5 * (1 - easeOut(prog(t, cur[0], cur[0] + 0.14)));
    let txt = cur[1]; if (cur[1] === '23:59' && Math.floor(t * 2) % 2) txt = '23 59';
    clockCard(540, 760, 0.96 * e, txt, -0.025, cur[1] === '02:40' ? PK.mag : cur[1] === '23:59' ? PK.violet : PK.mag);
    // la línea de tiempo: tres fichas que se encienden
    [['00:00', EV.medianoche], ['01:30', EV.una], ['02:40', EV.dos2]].forEach(([s, q], i) => {
      const x = 285 + i * 255, on = t >= q, p2 = 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
      ctx.save(); ctx.translate(x, 1010); ctx.scale(on ? p2 : 1, on ? p2 : 1); ctx.fillStyle = on ? PK.mag : 'rgba(7,7,13,0.08)'; rrect(ctx, -110, -46, 220, 92, 16); ctx.fill();
      if (!on) { ctx.strokeStyle = 'rgba(7,7,13,0.35)'; ctx.lineWidth = 5; ctx.setLineDash([12, 10]); rrect(ctx, -110, -46, 220, 92, 16); ctx.stroke(); ctx.setLineDash([]); }
      txtC(s, 0, 4, 62, on ? PK.cream : 'rgba(7,7,13,0.35)', 900, '0px'); ctx.restore();
      if (i < 2) { ctx.fillStyle = 'rgba(7,7,13,0.35)'; ctx.fillRect(x + 118, 1006, 20, 8); }
    });
    // el monito sentado en la cama, encorvado sobre el celular que lo ilumina de cian
    ctx.fillStyle = PK.violet; rrect(ctx, 280, 1300, 520, 46, 10); ctx.fill(); ctx.fillStyle = '#efeaf6'; rrect(ctx, 290, 1270, 120, 40, 14); ctx.fill(); ctx.fillStyle = PK.coal; ctx.fillRect(280, 1346, 16, 50); ctx.fillRect(784, 1346, 16, 50);
    const p = breathe(PS.sitPhone, t, 0.5), k = 1.15, hip = [470, 1296];
    const J = fig(hip, k, p, { mood: t >= EV.dos2 ? 'tired' : 'numb', fr, rim: rimC('rgba(0,229,255,1)', 1, 2.2) }); stickHead(J);
    const hx = (J.ha_l[0] + J.ha_r[0]) / 2, hy = (J.ha_l[1] + J.ha_r[1]) / 2;
    phone2Dp(hx + 10, hy - 14, 0.62, -0.25, true);
    RESERVED.push([130, 580, 950, 1400]);
  } else if (set === 'sabot') {
    // Póster Flip #1: «insomnio» tachado → ¡ES AUTOSABOTAJE! con la batería que se le vacía sobre la cabeza
    fullBg(PK.mag);
    hazard(500, 36); hazard(1345, 36);
    if (t < EV.autosabotaje) {
      ctx.save(); ctx.translate(540, 760); ctx.rotate(-0.03); ctx.font = `italic 700 150px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.cream; ctx.fillText('«insomnio»', 0, 0);
      const u = easeOut(prog(t, EV.insomnio3 + 0.25, EV.insomnio3 + 0.5)); if (u > 0) { ctx.strokeStyle = PK.coal; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-330, -70); ctx.lineTo(-330 + 660 * u, 70 * (2 * u - 1)); ctx.stroke(); }
      ctx.restore();
    } else {
      const e = 1 + 0.6 * (1 - easeOut(prog(t, EV.autosabotaje, EV.autosabotaje + 0.16)));
      ctx.save(); ctx.translate(540, 770); ctx.scale(e * 0.92, e * 0.92); ctx.rotate(-0.04); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `900 110px ${SANS}`; ctx.fillStyle = PK.coal; ctx.fillText('¡ES', -250, -175);
      ctx.font = `900 190px ${SANS}`; ctx.letterSpacing = '-8px'; const s2 = Math.min(1, 820 / ctx.measureText('SABOTAJE!').width);
      ctx.fillStyle = 'rgba(7,7,13,0.5)'; ctx.fillText('AUTO', 12, -40); ctx.save(); ctx.scale(s2, 1); ctx.fillText('SABOTAJE!', 12 / s2, 140); ctx.restore();
      ctx.fillStyle = PK.cream; ctx.fillText('AUTO', 0, -52); ctx.save(); ctx.scale(s2, 1); ctx.fillText('SABOTAJE!', 0, 128); ctx.restore(); ctx.letterSpacing = '0px';
      ctx.restore();
    }
    const p = mix(breathe(PS.phoneLook, t, 0.5), PS.hunch, smooth(prog(t, EV.autosabotaje, EV.autosabotaje + 0.6)) * 0.5), k = 1.1, hip = [470, 1335 - supportDepth(p) / MPU * k];
    const J = fig(hip, k, p, { mood: t >= EV.autosabotaje ? 'hurt' : 'numb', fr }); stickHead(J);
    const hx = (J.ha_l[0] + J.ha_r[0]) / 2, hy = (J.ha_l[1] + J.ha_r[1]) / 2; phone2Dp(hx + 12, hy - 18, 0.7, -0.2, true);
    ctx.fillStyle = PK.coal; ctx.fillRect(300, 1338, 420, 6);
    const lvl = 1 - smooth(prog(t, T.SABOT, T.PILLOW - 0.2)); battery2D(790, 1170, 150, lvl, lvl > 0.35 ? '#44dd88' : PK.fire, `${Math.round(lvl * 100)}%`);
    RESERVED.push([110, 495, 970, 1385]);
  } else if (set === 'exacto') {
    // ¡EXACTO!: corte seco a negro
    fullBg(PK.coal);
    const e = 1 + 0.7 * (1 - easeOut(prog(t, T.EXACTO, T.EXACTO + 0.14)));
    ctx.save(); ctx.translate(540, 900); ctx.scale(e, e); ctx.rotate(-0.03);
    ctx.font = `900 230px ${SANS}`; ctx.letterSpacing = '-8px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s = Math.min(1, 860 / ctx.measureText('EXACTO.').width); ctx.scale(s, s);
    ctx.fillStyle = PK.cream; ctx.fillText('EXACTO.', 0, 0); ctx.letterSpacing = '0px';
    const u = easeOut(prog(t, T.EXACTO + 0.1, T.EXACTO + 0.35)); ctx.fillStyle = PK.mag; ctx.fillRect(-420, 120, 840 * u, 34);
    ctx.restore();
    RESERVED.push([110, 740, 970, 1080]);
  } else if (set === 'recover') {
    // Póster Flip #2: violeta y crema; arranca el cable del brillo tóxico y se encienden sus grietas de oro
    fullBg(PK.violet);
    ctx.save(); ctx.translate(540, 1000); ctx.strokeStyle = 'rgba(245,240,232,0.16)'; ctx.lineWidth = 34; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + t * 0.3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 260, Math.sin(a) * 260); ctx.lineTo(Math.cos(a) * 1300, Math.sin(a) * 1300); ctx.stroke(); } ctx.restore();
    const ty = EV.recupera + 0.1, yank = smooth(prog(t, ty - 0.05, ty + 0.2)), g = smooth(prog(t, ty, ty + 1.2));
    ctx.fillStyle = PK.cream; rrect(ctx, 120, 790, 840, 600, 40); ctx.fill();
    const p = mix(mix(breathe(PS.stand, t, 0.5), PS.swing, yank), breathe(PS.power, t, 0.5), smooth(prog(t, ty + 0.4, ty + 0.9))), k = 2.0, hip = [610, 1350 - supportDepth(p) / MPU * k];
    // el cable: del celular (en el piso, a la izquierda) a la mano; con el tirón se suelta y el celular se apaga
    const ph = [270, 1310];
    const J = fig(hip, k, p, { mood: g > 0.4 ? 'fierce' : 'tired', fr, cracks: 1.8 * g, glow: g > 0.05 ? `rgba(255,183,3,${0.4 + 0.5 * g})` : 'none' });
    stickHead(J);
    const hnd = J.ha_r || J.ha_l; ctx.strokeStyle = PK.coal; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ph[0] + 40, ph[1]);
    if (yank < 0.5) ctx.quadraticCurveTo((ph[0] + hnd[0]) / 2, ph[1] + 40, hnd[0], hnd[1]); else { ctx.quadraticCurveTo(ph[0] + 120, ph[1] + 30, ph[0] + 170, ph[1] - 40 - 60 * yank); }
    ctx.stroke(); phone2Dp(ph[0], ph[1] - 20, 1.0, -1.4, yank < 0.5);
    if (t >= ty && t < ty + 0.5) { ctx.fillStyle = `rgba(255,183,3,${1 - prog(t, ty, ty + 0.5)})`; for (let k2 = 0; k2 < 10; k2++) { const a = k2 * 0.63; ctx.beginPath(); ctx.arc(ph[0] + 170 + Math.cos(a) * 60 * prog(t, ty, ty + 0.5), ph[1] - 100 + Math.sin(a) * 60 * prog(t, ty, ty + 0.5), 8, 0, 7); ctx.fill(); } }
    ctx.fillStyle = PK.coal; ctx.fillRect(170, 1355, 740, 6);
    const e = 1 + 0.5 * (1 - easeOut(prog(t, ty, ty + 0.15)));
    ctx.save(); ctx.translate(540, 560); ctx.scale(e, e); ctx.rotate(-0.03); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 150px ${SANS}`; ctx.letterSpacing = '-5px'; ctx.fillStyle = 'rgba(7,7,13,0.35)'; ctx.fillText('¡RECUPERA', 10, -70); ctx.fillStyle = PK.cream; ctx.fillText('¡RECUPERA', 0, -80);
    ctx.fillStyle = PK.coal; ctx.fillRect(-400, 20, 800, 150); ctx.font = `900 120px ${SANS}`; ctx.fillStyle = PK.gold; ctx.fillText('TUS NOCHES!', 0, 100); ctx.letterSpacing = '0px';
    ctx.restore();
    RESERVED.push([110, 400, 970, 1400]);
  }
  ctx.restore();
  grain(1);
}
// rayos 2D del cortocircuito alrededor del cerebro
function drawBolts(t, fr) {
  const pre = t < EV.drop, n = pre ? (t >= EV.destruyendo ? 3 : 1) : 7 + 3 * (Math.sin(t * 13) > 0 ? 1 : 0);
  BRAIN.updateMatrixWorld();
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    const r = mulberry32(fr * 97 + i * 13), q = BR_PTS[Math.floor(r() * BR_PTS.length)].clone().applyMatrix4(BRAIN.matrixWorld), p = S(q);
    if (p[2] >= 1) continue;
    const c = S(BRAIN_C), dx = p[0] - c[0], dy = p[1] - c[1], dl = Math.hypot(dx, dy) || 1, len = (pre ? 90 : 160) + 220 * r();
    const pts = [[p[0], p[1]]]; let x = p[0], y = p[1];
    for (let k = 0; k < 6; k++) { x += dx / dl * len / 6 + (r() - 0.5) * 60; y += dy / dl * len / 6 + (r() - 0.5) * 60; pts.push([x, y]); }
    const colr = r() > 0.45 ? '255,30,39' : '157,78,221';
    for (const [w, a] of [[22, 0.25], [9, 0.8], [3, 1]]) { ctx.strokeStyle = w === 3 ? 'rgba(255,255,255,1)' : `rgba(${colr},${a})`; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([a1, b1], k) => (k ? ctx.lineTo(a1, b1) : ctx.moveTo(a1, b1))); ctx.stroke(); }
  }
  ctx.restore();
}
// overlays sobre el 3D: sello «¿INSOMNIO?», la regla de 10 cm, cafés y batería, las siete noches, la batería al 100 %
function overlays(t, set, fr, A) {
  if (set === 'bed' && t >= EV.insomnio2 && t < EV.brillo - 0.1) {
    const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.insomnio2, EV.insomnio2 + 0.12)));
    stampMark(540, 560, 1.25 * e, -0.08, 1, '«¿INSOMNIO?»', PK.mag, false, SERIF, 'italic ');
    return [150, 470, 930, 650];
  }
  if (set === 'pillow' && shotAt(t).key === 'pCM') {
    // la regla: de la almohada al celular, 10 CM
    const a = S(V3(PILLOW.x1, MATT + 0.1, CASINO_P.z)), b = S(V3(CASINO_P.x - 0.07, MATT + 0.1, CASINO_P.z)), u = easeOut(prog(t, EV.diez - 0.1, EV.diez + 0.25));
    if (a[2] < 1 && b[2] < 1 && u > 0) {
      const y = Math.min(a[1], b[1]) - 90, xb = lerp(a[0], b[0], u);
      ctx.save(); ctx.strokeStyle = PK.fire; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(a[0], y - 34); ctx.lineTo(a[0], y + 34); ctx.moveTo(a[0], y); ctx.lineTo(xb, y); if (u > 0.98) { ctx.moveTo(b[0], y - 34); ctx.lineTo(b[0], y + 34); } ctx.stroke();
      ctx.setLineDash([10, 12]); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(a[0], y + 34); ctx.lineTo(a[0], a[1]); ctx.moveTo(b[0], y + 34); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.setLineDash([]);
      ctx.shadowBlur = 0; const cx = (a[0] + b[0]) / 2; ctx.font = `900 96px ${SANS}`; const w = ctx.measureText('10 CM').width + 50; ctx.fillStyle = PK.coal; ctx.fillRect(cx - w / 2, y - 160, w, 116); ctx.fillStyle = PK.fire; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('10 CM', cx, y - 100);
      ctx.restore();
      return [cx - w / 2 - 20, y - 150, cx + w / 2 + 20, y + 40];
    }
    return null;
  }
  if (set === 'zombie') {
    if (t >= EV.tres && t < EV.treinta) {
      for (let i = 0; i < 3; i++) { const q = EV.tres + 0.14 * i; if (t < q) continue; const e = 1 + 0.5 * (1 - easeOut(prog(t, q, q + 0.12))), x = 330 + i * 210;
        ctx.save(); ctx.translate(x, 600); ctx.scale(e, e); ctx.rotate((i - 1) * 0.08);
        ctx.fillStyle = 'rgba(7,7,13,0.85)'; rrect(ctx, -86, -96, 172, 192, 22); ctx.fill();
        ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.moveTo(-48, -36); ctx.lineTo(48, -36); ctx.lineTo(38, 56); ctx.lineTo(-38, 56); ctx.closePath(); ctx.fill(); ctx.strokeStyle = PK.cream; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(52, 8, 20, -1.2, 1.2); ctx.stroke();
        ctx.fillStyle = '#6a3a1a'; ctx.fillRect(-42, -30, 84, 14); ctx.strokeStyle = 'rgba(245,240,232,0.6)'; ctx.lineWidth = 5; for (const sx of [-16, 10]) { ctx.beginPath(); ctx.moveTo(sx, -50); ctx.quadraticCurveTo(sx + 14, -66, sx, -82); ctx.stroke(); }
        ctx.restore(); }
      return [220, 490, 860, 710];
    }
    if (t >= EV.treinta) { const bl = Math.floor(t * 4) % 2 ? 1 : 0.55; return battery2D(540, 600, 330, 0.3, PK.mag, '30%', bl); }
    return null;
  }
  if (set === 'proto' && t >= EV.siete - 0.2) {
    // 7 NOCHES ✓✓✓✓✓✓✓
    const a = prog(t, EV.siete - 0.2, EV.siete) * (1 - prog(t, 62.3, 62.6)); if (a <= 0) return null; ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(7,7,13,0.82)'; rrect(ctx, 130, 400, 820, 250, 26); ctx.fill();
    txtC('7 NOCHES', 540, 462, 74, PK.cream, 900, '2px');
    EV.nights.forEach((q, i) => { const x = 171 + i * 108, on = t >= q, e = on ? 1 + 0.5 * (1 - easeOut(prog(t, q, q + 0.12))) : 1;
      ctx.save(); ctx.translate(x + 45, 575); ctx.scale(e, e); ctx.fillStyle = on ? (i % 2 ? PK.cyan : PK.gold) : 'rgba(245,240,232,0.08)'; rrect(ctx, -45, -45, 90, 90, 14); ctx.fill();
      ctx.strokeStyle = on ? PK.coal : 'rgba(0,229,255,0.7)'; ctx.lineWidth = on ? 12 : 5; if (on) { ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-22, 2); ctx.lineTo(-6, 20); ctx.lineTo(24, -18); ctx.stroke(); } else { rrect(ctx, -45, -45, 90, 90, 14); ctx.stroke(); }
      ctx.restore(); });
    ctx.restore();
    return [120, 390, 960, 660];
  }
  if (set === 'final' && t < FINAL_TITLE_T()) {
    const lvl = lerp(0.3, 1, smooth(prog(t, T.FINAL + 0.2, EV.lejos))), c = lvl > 0.98 ? '#44dd88' : PK.cyan;
    return battery2D(540, 470, 330, lvl, c, `${Math.round(lvl * 100)}%`, prog(t, T.FINAL, T.FINAL + 0.15));
  }
  if (set === 'final' && t >= FINAL_TITLE_T()) return [110, 200, 970, 600];
  return null;
}
const FINAL_TITLE_T = () => EV.lejos + 0.75;
// el dedo en primerísimo plano (2D sobre el celular 3D)
function drawFinger(tp, t) { }
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { clocks: 'cream', sabot: 'red', exacto: 'dark', recover: 'violet' };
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
  if (bg === 'cream') return { base: PK.coal, mag: PK.mag, cyan: PK.violet, fire: PK.coal, hl: true, serif: PK.violet, shadow: null };
  if (bg === 'violet') return { base: PK.cream, mag: PK.coal, cyan: PK.coal, fire: PK.fire, shadow: 'rgba(7,7,13,0.35)' };
  if (bg === 'red') return { base: PK.cream, mag: PK.coal, cyan: PK.coal, fire: PK.fire, shadow: 'rgba(7,7,11,0.35)' };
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
  const one = !P.serif && P.words.length === 1, size = P.serif ? 96 : one ? (/MEDIANOCHE|DESPIERTAS|FUNCIONAR|OBSTÁCULO|DISCIPLINA|DECISIONES|AUTOSABOTAJE|CARGADOR|SEGUIDAS|SÍGUEME|VIBRANDO|INSOMNIO/.test(b.text) ? 160 : 190) : 118;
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
  const sh = shotAt(t).i, prefs = set === 'final' ? ['bottom', 'low', 'top'] : set === 'zombie' || set === 'proto' ? ['bottom', 'top', 'low'] : set === 'pillow' ? ['top', 'bottom', 'upper'] : set === 'bed' ? ['bottom', 'top', 'low'] : FLAT[set] ? (idx % 2 ? ['bottom', 'top'] : ['top', 'bottom']) : sh % 2 ? ['bottom', 'top', 'low', 'upper'] : ['top', 'bottom', 'upper', 'low'];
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
  const t0 = FINAL_TITLE_T(); if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 330); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 150px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s = Math.min(1, 830 / ctx.measureText('CARGADOR LEJOS').width); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillText('CARGADOR LEJOS', 8, 8); ctx.fillStyle = PK.cream; ctx.fillText('CARGADOR LEJOS', 0, 0);
  ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 500); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.mag; ctx.fillRect(-415, -72, 830, 144);
  ctx.font = `900 110px ${SANS}`; ctx.letterSpacing = '-1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 790 / ctx.measureText('RECUPERA TUS NOCHES').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.fire; ctx.fillText('RECUPERA TUS NOCHES', 0, 6);
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { bed: '#eefcff', pillow: '#f6eeff', zombie: '#eef2fa', brain: '#fff0f6', proto: '#fff6ee', final: '#fff2ea' };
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
    if (set === 'bed' && A.hold) { const p = S(A.hold.p); if (p[2] < 1) hl.push([p[0] - 60, p[1], 620, '0,229,255', 0.42 + 0.05 * Math.sin(t * 7)]); }
    if (set === 'pillow') { const p = S(SLOT.position.clone().add(V3(0, 0, 0))); const sil = t >= EV.sil[0] && t < EV.sil[1]; if (p[2] < 1) hl.push([p[0], p[1], 520, Math.floor(t * 4) % 2 ? '157,78,221' : '0,229,255', (sil ? 0.12 : 0.3) + 0.4 * (t >= EV.casino ? pulse(t, EV.casino, 0.5) : 0)]); }
    if (set === 'zombie') ALARMS.forEach((g, k) => { const t0 = EV.cinco + 0.18 * k; if (t >= t0 && t < EV.cinco + 1.6) { const p = S(g.position); if (p[2] < 1) hl.push([p[0], p[1], 260, '255,30,39', 0.35 + 0.3 * pulse(t, t0, 0.3)]); } });
    if (set === 'brain') { const p = S(BRAIN_C); if (p[2] < 1) hl.push([p[0], p[1], 900, t >= EV.drop ? '255,30,39' : '157,78,221', (t >= EV.drop ? 0.3 : 0.18) + 0.4 * (t >= EV.drop ? pulse(t, EV.drop, 0.6) : 0)]); }
    if (set === 'proto' && t >= PLUG_T() && t < EV.libro - 0.3) { const p = S(V3(CHG.x, CHG.y + 0.2, CHG.z)); if (p[2] < 1) hl.push([p[0], p[1], 360, t >= EV.avion ? '255,183,3' : '0,229,255', 0.25 + 0.4 * pulse(t, PLUG_T(), 0.5)]); }
    if (set === 'proto' && t >= EV.siete - 0.2) { const p = S(V3(BED_X + 2.4, 1.8, WALL_Z)); const c = WIN_SKY.material.color, br = (c.r + c.g + c.b) / 3; if (p[2] < 1) hl.push([p[0], p[1], 700, '255,176,112', 0.5 * br]); }
    if (set === 'final') { const p = S(V3(ROOF_X + 8, 3, -110)); hl.push([Math.max(-200, Math.min(W + 200, p[0])), p[1], 900, '255,183,3', 0.35 + 0.3 * (t >= EV.final ? pulse(t, EV.final, 1) : 0)]); }
    for (const h of hl) halo(...h);
    if (set === 'brain') drawBolts(t, fr);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set] || '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    vignette(0.55);
    grain(0.35);
  }
  // destellos: flash crema de 3 cuadros con la primera llamarada; flash lima en la onda expansiva
  for (const [tt, c] of [[T.SABOT, '255,30,39'], [T.EXACTO, '245,240,232'], [EV.drop, '157,78,221'], [EV.recupera + 0.1, '255,183,3'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr, null); if (o) RESERVED.push(o); }
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return null; };
  const bdg = (txt, rot, cr, t0, sc = 1) => { const y = bY(60); if (y) RESERVED.push(badge(txt, 540, y, rot, cr, t0, t, fr, sc)); };
  if (set === 'bed' && t >= EV.cien && t < T.CLOCKS) bdg('[ BRILLO: 100% ]', 0.02, true, EV.cien, 0.9);
  if (set === 'zombie' && t >= EV.energia && t < EV.disciplina) bdg('[ ENERGÍA: 0 ]', -0.03, true, EV.energia);
  if (set === 'zombie' && t >= EV.disciplina && t < T.BRAIN) bdg('[ DISCIPLINA: 0 ]', 0.03, true, EV.disciplina);
  if (set === 'proto' && t >= EV.avion && t < EV.libro - 0.3) bdg('[ ✈ MODO AVIÓN ]', 0.02, false, EV.avion, 0.9);
  if (set === 'proto' && t >= EV.cero && t < EV.siete - 0.2) bdg('[ PANTALLAS: 0 ]', -0.03, true, EV.cero);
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
