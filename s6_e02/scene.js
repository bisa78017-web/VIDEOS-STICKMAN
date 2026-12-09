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

// ------------------------------------------------------------------ paleta T6 E02 (negro carbón, verde esmeralda neón, rojo alarma, papel crema, oro kintsugi)
// claves de color del póster: mag = rojo alarma, cyan = verde esmeralda, fire = oro del cierre, gold = oro kintsugi
const PK = { coal: '#08090D', mag: '#FF1E27', fire: '#FFB703', cyan: '#00FF85', violet: '#00A85A', cream: '#F5F0E8', gold: '#FFB703', yellow: '#FFB703', red: '#FF1E27', green: '#00FF85' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const ROOM_X = 0, BILL_X = 60, HALL_X = 120, AVE_X = 400, WALL_Z = -2.4;
const neonM = (c, o = 1) => new THREE.MeshBasicMaterial({ color: col(c), transparent: o < 1, opacity: o, toneMapped: false });
const softBox = (grp, mat, x0, x1, y0, y1, z0, z1, r = 0.06) => { const m = box(grp, mat, x0, x1, y0, y1, z0, z1); m.geometry.dispose(); m.geometry = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, 4, 2, 4); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { const dx = Math.abs(p.getX(i)) / ((x1 - x0) / 2), dz = Math.abs(p.getZ(i)) / ((z1 - z0) / 2); p.setY(i, y - r * Math.max(dx, dz) ** 3); } } m.geometry.computeVertexNormals(); return m; };
const flatTex = (draw, w, h) => { const [c, g] = canvas(w, h); draw(g, w, h); return cvTex(c); };

// ------------------------------------------------------------------ 3d. la sala del bucle: mesa de quejas, sofá hundido frente a la tele, barra del viernes, calendario gigante DOMINGO → LUNES, letrero ↻ OTRA VEZ
// zonas (x): mesa 0, sofá 4.2, barra 8.6; el calendario cuelga sobre el sofá
const TABLE_X = ROOM_X, SOFA_X = ROOM_X + 4.2, BAR_X = ROOM_X + 8.6, SEAT_Y = 0.5;
const ROOM_G = new THREE.Group(); scene.add(ROOM_G);
let CAL = null, CAL_TEX = null, CAL_G = null, TV_SCR = null, LOOP_SIGN = null;
const FRIEND_POS = [[TABLE_X - 0.85, -0.95], [TABLE_X + 0.9, -1.0]];
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), stdM('#ffffff', { map: tiled(T_WOOD, 10, 4), color: col('#3a2e2a'), roughness: 0.55 })); floor.rotation.x = -Math.PI / 2; floor.position.set(ROOM_X + 4, 0, -0.5); ROOM_G.add(floor);
  const wallM = stdM('#ffffff', { map: tiled(T_WALL, 8, 2), color: col('#1c2a26') });
  box(ROOM_G, wallM, ROOM_X - 6, ROOM_X + 14, 0, 3.6, WALL_Z - 0.2, WALL_Z);
  box(ROOM_G, stdM('#10181a'), ROOM_X - 6, ROOM_X + 14, 0, 0.14, WALL_Z, WALL_Z + 0.04);
  box(ROOM_G, neonM('#00FF85', 0.85), ROOM_X - 6, ROOM_X + 14, 3.48, 3.52, WALL_Z + 0.02, WALL_Z + 0.06);
  for (const x of [-2, 3, 8, 12]) glowSprite(ROOM_G, ROOM_X + x, 3.3, WALL_Z + 0.3, 2.6, '#00FF85', 0.18);
  // ventana con la tarde que nunca cambia (atardecer naranja) y la ciudad
  const WX0 = ROOM_X + 1.6, WX1 = ROOM_X + 3.0;
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a3a6a'); gr.addColorStop(0.6, '#ff8a4a'); gr.addColorStop(1, '#ffc070'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1420'; const r = mulberry32(4); for (let x = 0; x < w; x += 18) { const hh = 40 + r() * 90; g.fillRect(x, h - hh, 16, hh); } }, 256, 256), toneMapped: false })); sky.position.set((WX0 + WX1) / 2, 1.9, WALL_Z + 0.01); ROOM_G.add(sky);
  const fr = stdM('#0c0e10', { roughness: 0.5 }); for (const x of [WX0, (WX0 + WX1) / 2, WX1]) box(ROOM_G, fr, x - 0.03, x + 0.03, 1.2, 2.6, WALL_Z, WALL_Z + 0.05); for (const y of [1.2, 2.6]) box(ROOM_G, fr, WX0, WX1, y - 0.03, y + 0.03, WALL_Z, WALL_Z + 0.06);
  // el letrero neón del bucle
  LOOP_SIGN = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.55), new THREE.MeshBasicMaterial({ map: labelTex([{ t: '↻ OTRA VEZ', size: 92, y: 92, c: '#FF1E27', shadow: '#FF1E27', blur: 22 }], 720, 180, { bg: 'rgba(8,9,13,0)' }), transparent: true, toneMapped: false })); LOOP_SIGN.position.set(ROOM_X - 2.6, 2.6, WALL_Z + 0.02); ROOM_G.add(LOOP_SIGN);
  glowSprite(ROOM_G, ROOM_X - 2.6, 2.6, WALL_Z + 0.2, 2.4, '#FF1E27', 0.22);
  // la mesa de quejas: mesa redonda, sillas, vasos, servilletero
  cyl(ROOM_G, darkWood, TABLE_X, 0.72, 0.76, -1.1, 0.62, 0.62, 32); cyl(ROOM_G, metalM, TABLE_X, 0, 0.72, -1.1, 0.05, 0.05, 10); cyl(ROOM_G, metalM, TABLE_X, 0, 0.03, -1.1, 0.3, 0.3, 20);
  for (const [dx, dz] of [[-0.75, -0.95], [0.8, -1.0], [0, -1.75]]) { box(ROOM_G, stdM('#2a1e18'), TABLE_X + dx - 0.2, TABLE_X + dx + 0.2, 0.44, 0.48, dz - 0.2, dz + 0.2); for (const [a, b] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) box(ROOM_G, metalM, TABLE_X + dx + a - 0.015, TABLE_X + dx + a + 0.015, 0, 0.44, dz + b - 0.015, dz + b + 0.015); box(ROOM_G, stdM('#2a1e18'), TABLE_X + dx - 0.2, TABLE_X + dx + 0.2, 0.48, 0.95, dz - 0.22, dz - 0.18); }
  for (const [dx, dz, c] of [[-0.25, -1.0, '#ffb040'], [0.3, -1.2, '#c8f0ff'], [0.05, -0.85, '#ff6a40']]) { cyl(ROOM_G, stdM(c, { transparent: true, opacity: 0.75, roughness: 0.1 }), TABLE_X + dx, 0.76, 0.9, dz, 0.04, 0.035, 14); }
  // el sofá hundido frente a la tele (cojín central aplastado), mesa de centro con control remoto y bolsa de papas
  const sofaM = stdM('#2a4a3a', { roughness: 0.95 }), sofaD = stdM('#1a3026', { roughness: 0.95 });
  box(ROOM_G, sofaD, SOFA_X - 1.1, SOFA_X + 1.1, 0.12, 0.38, -1.75, -0.95);
  softBox(ROOM_G, sofaM, SOFA_X - 1.05, SOFA_X - 0.36, 0.38, 0.54, -1.72, -0.98, 0.03); softBox(ROOM_G, sofaM, SOFA_X + 0.36, SOFA_X + 1.05, 0.38, 0.54, -1.72, -0.98, 0.03);
  softBox(ROOM_G, sofaM, SOFA_X - 0.34, SOFA_X + 0.34, 0.38, 0.44, -1.72, -0.98, 0.05);           // el cojín hundido (de tanto sentarse)
  softBox(ROOM_G, sofaM, SOFA_X - 1.1, SOFA_X + 1.1, 0.38, 1.05, -1.95, -1.72, 0.05);
  for (const sx of [-1, 1]) softBox(ROOM_G, sofaD, SOFA_X + sx * 1.1 - 0.14, SOFA_X + sx * 1.1 + 0.14, 0.12, 0.72, -1.95, -0.95, 0.04);
  for (let k = 0; k < 4; k++) box(ROOM_G, stdM('#111'), SOFA_X - 1.0 + k * 0.66, SOFA_X - 0.94 + k * 0.66, 0, 0.12, -1.0, -0.96);
  box(ROOM_G, darkWood, SOFA_X - 0.5, SOFA_X + 0.5, 0.36, 0.4, -0.25, 0.15); for (const sx of [-0.46, 0.42]) for (const sz of [-0.22, 0.12]) box(ROOM_G, metalM, SOFA_X + sx, SOFA_X + sx + 0.04, 0, 0.36, sz, sz + 0.04);
  box(ROOM_G, stdM('#ff3a2a', { roughness: 0.6 }), SOFA_X + 0.1, SOFA_X + 0.34, 0.4, 0.56, -0.05, 0.05); box(ROOM_G, stdM('#1a1a1a'), SOFA_X - 0.3, SOFA_X - 0.12, 0.4, 0.43, -0.1, -0.04);
  // la tele: en el mueble de la izquierda del sofá, mirando al sofá (brilla azul)
  box(ROOM_G, stdM('#14141a'), SOFA_X + 1.55, SOFA_X + 2.6, 0, 0.5, -2.1, -1.6);
  box(ROOM_G, stdM('#07070a', { metalness: 0.6 }), SOFA_X + 1.62, SOFA_X + 2.56, 0.55, 1.15, -1.98, -1.93);
  TV_SCR = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.52), new THREE.MeshBasicMaterial({ color: col('#4aa8ff'), toneMapped: false })); TV_SCR.position.set(SOFA_X + 2.09, 0.85, -1.925); ROOM_G.add(TV_SCR);
  glowSprite(ROOM_G, SOFA_X + 2.09, 0.85, -1.7, 1.6, '#4aa8ff', 0.35);
  // el calendario gigante sobre el sofá: hoja DOMINGO → LUNES (cambia en vivo)
  const [cc, cg] = canvas(512, 600); CAL_TEX = cvTex(cc); CAL_G = cg;
  CAL = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.23), new THREE.MeshBasicMaterial({ map: CAL_TEX, toneMapped: false })); CAL.position.set(SOFA_X - 0.1, 2.25, WALL_Z + 0.03); ROOM_G.add(CAL);
  box(ROOM_G, stdM('#2a2a2a'), SOFA_X - 0.65, SOFA_X + 0.45, 2.86, 2.9, WALL_Z, WALL_Z + 0.05);
  // la barra del viernes: mostrador, taburetes, estantería con botellas, letrero VIERNES
  box(ROOM_G, stdM('#1a1012', { roughness: 0.4 }), BAR_X - 1.2, BAR_X + 1.6, 0, 1.0, -1.55, -1.05); box(ROOM_G, stdM('#3a2418', { roughness: 0.3, metalness: 0.2 }), BAR_X - 1.25, BAR_X + 1.65, 1.0, 1.06, -1.6, -0.98);
  box(ROOM_G, neonM('#FFB703', 0.9), BAR_X - 1.2, BAR_X + 1.6, 0.06, 0.09, -1.04, -1.02);
  for (const dx of [-0.7, 0.1, 0.9]) { cyl(ROOM_G, metalM, BAR_X + dx, 0, 0.7, -0.75, 0.03, 0.03, 8); cyl(ROOM_G, stdM('#FF1E27'), BAR_X + dx, 0.7, 0.76, -0.75, 0.18, 0.18, 18); }
  for (let s = 0; s < 3; s++) { box(ROOM_G, darkWood, BAR_X - 1.2, BAR_X + 1.6, 1.4 + s * 0.45, 1.43 + s * 0.45, WALL_Z, WALL_Z + 0.3); for (let k = 0; k < 9; k++) cyl(ROOM_G, stdM(['#2a8a4a', '#8a2a2a', '#c8a040', '#3a6aa0'][(k + s) % 4], { transparent: true, opacity: 0.85, roughness: 0.1 }), BAR_X - 1.05 + k * 0.3, 1.43 + s * 0.45, 1.75 + s * 0.45, WALL_Z + 0.15, 0.05, 0.05, 10); }
  const vs = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'VIERNES ✦ 2x1', size: 78, y: 78, c: '#FFB703', shadow: '#FFB703', blur: 20 }], 720, 150, { bg: 'rgba(8,9,13,0)' }), transparent: true, toneMapped: false })); vs.position.set(BAR_X + 0.2, 3.05, WALL_Z + 0.03); ROOM_G.add(vs);
  glowSprite(ROOM_G, BAR_X + 0.2, 3.05, WALL_Z + 0.25, 2.2, '#FFB703', 0.2);
  // planta, lámpara de pie, estante con libros sin abrir, alfombra
  cyl(ROOM_G, stdM('#5a3a2a'), ROOM_X - 3.6, 0, 0.5, -1.8, 0.24, 0.18, 14); for (let k = 0; k < 7; k++) { const a = k * 0.9; rod(ROOM_G, stdM('#2a7a4a'), V3(ROOM_X - 3.6, 0.45, -1.8), V3(ROOM_X - 3.6 + Math.cos(a) * 0.4, 1.1 + 0.2 * Math.sin(k), -1.8 + Math.sin(a) * 0.3), 0.03, 6); }
  cyl(ROOM_G, metalM, ROOM_X + 6.2, 0, 1.7, -1.9, 0.02, 0.02, 8); cyl(ROOM_G, stdM('#F5F0E8', { emissive: col('#ffc070'), emissiveIntensity: 0.6 }), ROOM_X + 6.2, 1.6, 1.95, -1.9, 0.22, 0.12, 16, true);
  glowSprite(ROOM_G, ROOM_X + 6.2, 1.75, -1.8, 1.4, '#ffc070', 0.35);
  for (let s = 0; s < 3; s++) { box(ROOM_G, darkWood, ROOM_X - 2.0, ROOM_X - 0.8, 0.5 + s * 0.5, 0.53 + s * 0.5, WALL_Z, WALL_Z + 0.3); for (let k = 0; k < 6; k++) box(ROOM_G, stdM(['#00A85A', '#FF1E27', '#F5F0E8', '#FFB703'][(k + s) % 4]), ROOM_X - 1.95 + k * 0.19, ROOM_X - 1.8 + k * 0.19, 0.53 + s * 0.5, 0.82 + s * 0.5 - (k % 3) * 0.03, WALL_Z + 0.04, WALL_Z + 0.26); }
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), stdM('#3a1a24', { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.scale.set(1.4, 0.7, 1); rug.position.set(SOFA_X, 0.006, -0.6); ROOM_G.add(rug);
}
const roomKey = new THREE.SpotLight(col('#ffd8b0'), 0, 14, 0.8, 0.6, 1.2); roomKey.position.set(ROOM_X + 4, 3.4, 2.6); roomKey.target.position.set(ROOM_X + 4, 0.5, -1); ROOM_G.add(roomKey, roomKey.target);
const tvL = plight(ROOM_G, '#4aa8ff', 0, 4, SOFA_X + 1.6, 1.0, -1.0), barL = plight(ROOM_G, '#FFB703', 0, 5, BAR_X, 2.0, -0.4), tableL = plight(ROOM_G, '#ffb070', 0, 4, TABLE_X, 2.0, -0.6);
function drawCal(day) {
  const g = CAL_G, w = 512, h = 600; g.clearRect(0, 0, w, h);
  g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, w, h); g.fillStyle = day === 'LUNES' ? '#08090D' : '#FF1E27'; g.fillRect(0, 0, w, 150);
  g.fillStyle = '#F5F0E8'; g.font = '900 96px "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(day, w / 2, 80);
  g.fillStyle = '#08090D'; g.font = '900 290px "DejaVu Sans", sans-serif'; g.fillText(day === 'LUNES' ? '1' : '7', w / 2, 370);
  g.font = '700 40px "DejaVu Sans", sans-serif'; g.fillStyle = 'rgba(8,9,13,0.5)'; g.fillText('↻ OTRA SEMANA', w / 2, 555);
  for (let k = 0; k < 8; k++) { g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(40 + k * 62, 14, 9, 0, 7); g.fill(); }
  CAL_TEX.needsUpdate = true;
}

// ------------------------------------------------------------------ 3d. la factura: el vacío negro con la caja registradora gigante que imprime el ticket de tus hábitos
const BILL_G = new THREE.Group(); scene.add(BILL_G);
let RECEIPT = null, RC_TEX = null, RC_G = null, RC_LEN = 0;
const REG_P = V3(BILL_X + 1.6, 2.6, -1.4);          // la boca de la impresora
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), stdM('#0a0c10', { roughness: 0.25, metalness: 0.6 })); fl.rotation.x = -Math.PI / 2; fl.position.set(BILL_X, 0, -4); BILL_G.add(fl);
  for (let k = -10; k <= 10; k++) { box(BILL_G, neonM('#00FF85', 0.12), BILL_X + k * 1.2 - 0.01, BILL_X + k * 1.2 + 0.01, 0.002, 0.004, -14, 4); box(BILL_G, neonM('#00FF85', 0.12), BILL_X - 12, BILL_X + 12, 0.002, 0.004, -k * 1.2 - 0.01 - 2, -k * 1.2 + 0.01 - 2); }
  // la caja registradora: cuerpo negro con teclas, pantalla verde «TOTAL», manivela y la ranura del ticket
  const regM = stdM('#15171c', { metalness: 0.6, roughness: 0.3 });
  box(BILL_G, regM, BILL_X + 0.4, BILL_X + 2.8, 0, 1.6, -2.4, -0.9);
  box(BILL_G, stdM('#20232a', { metalness: 0.5, roughness: 0.35 }), BILL_X + 0.5, BILL_X + 2.7, 1.6, 2.5, -2.3, -1.35);
  box(BILL_G, stdM('#2a2e36', { metalness: 0.6 }), BILL_X + 0.9, BILL_X + 2.3, 2.5, 2.62, -1.6, -1.2);
  box(BILL_G, neonM('#00FF85', 0.9), BILL_X + 0.95, BILL_X + 2.25, 2.55, 2.58, -1.21, -1.19);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.06, 14), stdM(j === 4 ? '#FF1E27' : '#F5F0E8', { roughness: 0.4 })); k.rotation.x = Math.PI / 2 - 0.5; k.position.set(BILL_X + 0.8 + j * 0.33, 0.75 + i * 0.2, -0.9 + 0.02); BILL_G.add(k); }
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.45), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'TOTAL  0', size: 96, y: 92, c: '#00FF85', shadow: '#00FF85', blur: 18 }], 560, 180, { bg: '#031a0c' }), toneMapped: false })); scr.position.set(BILL_X + 1.6, 2.05, -1.34); BILL_G.add(scr);
  rod(BILL_G, metalM, V3(BILL_X + 2.8, 1.2, -1.6), V3(BILL_X + 3.2, 1.5, -1.6), 0.04, 8); const kn = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), stdM('#FF1E27')); kn.position.set(BILL_X + 3.22, 1.52, -1.6); BILL_G.add(kn);
  glowSprite(BILL_G, BILL_X + 1.6, 2.1, -1.0, 2.2, '#00FF85', 0.25);
  // el ticket: una tira larga que sale de la ranura y cae en cascada hasta el piso (textura con las líneas de la factura)
  const [rc, rg] = canvas(400, 2400); RC_TEX = cvTex(rc); RC_G = rg; RC_TEX.wrapT = THREE.ClampToEdgeWrapping;
  RECEIPT = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0, 1, 40), new THREE.MeshStandardMaterial({ map: RC_TEX, roughness: 0.9, side: THREE.DoubleSide, emissive: col('#ffffff'), emissiveMap: RC_TEX, emissiveIntensity: 0.25 }));
  BILL_G.add(RECEIPT);
  // columnas de facturas viejas al fondo (pilas de tickets) y letreros flotantes
  const r = mulberry32(8);
  for (let k = 0; k < 14; k++) { const x = BILL_X - 9 + k * 1.4 + r() * 0.4, z = -5 - r() * 5, h = 0.8 + r() * 3.6; box(BILL_G, stdM('#d8d0c0', { roughness: 0.95, emissive: col('#302820'), emissiveIntensity: 0.3 }), x - 0.3, x + 0.3, 0, h, z - 0.3, z + 0.3); box(BILL_G, neonM(k % 3 ? '#00FF85' : '#FF1E27', 0.7), x - 0.32, x + 0.32, h, h + 0.03, z - 0.32, z + 0.32); }
}
const billKey = new THREE.SpotLight(col('#e8fff0'), 0, 14, 0.6, 0.6, 1.2); billKey.position.set(BILL_X - 1, 5, 3); billKey.target.position.set(BILL_X + 1, 1.2, -1); BILL_G.add(billKey, billKey.target);
const billG = plight(BILL_G, '#00FF85', 0, 8, BILL_X + 1.6, 2.4, 0.2), billR = plight(BILL_G, '#FF1E27', 0, 8, BILL_X - 1.5, 1.5, 0.5);
const RC_R0 = 1300;
const RC_LINES = [['FACTURA DE TUS HÁBITOS', 0], ['- - - - - - - - - - - -', 0], ['SOFÁ  x 365 TARDES', 1], ['QUEJAS  x 52 SEMANAS', 1], ['VIERNES  x 52  -$$$', 1], ['EXCUSAS  x ∞', 1], ['ESFUERZO  0', 2], ['INTENTOS  0', 2], ['- - - - - - - - - - - -', 0], ['TOTAL:  0', 3]];
function drawReceipt(nLines) {
  const g = RC_G, w = 400, h = 2400; g.clearRect(0, 0, w, h); g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 20) { g.fillStyle = '#d8d0c0'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 10, 10); g.lineTo(x + 20, 0); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  RC_LINES.slice(0, nLines).forEach(([s, k], i) => { const y = RC_R0 - (0.15 + i * 0.3) * 400; g.font = k === 3 ? '900 64px "DejaVu Sans Mono", monospace' : k === 0 ? '800 30px "DejaVu Sans Mono", monospace' : '700 33px "DejaVu Sans Mono", monospace'; g.fillStyle = k === 3 ? '#FF1E27' : k === 2 ? '#c0101a' : '#08090D'; g.fillText(s, w / 2, y); });
  RC_TEX.needsUpdate = true;
}
// el ticket cuelga de la ranura: los primeros L metros bajan en vertical, el resto se enrosca en el piso
function shapeReceipt(L) {
  const p = RECEIPT.geometry.attributes.position, n = 41, drop = REG_P.y - 0.02, tot = Math.max(0.02, L);
  for (let j = 0; j < n; j++) {
    const s = tot * j / (n - 1);                       // distancia sobre el papel desde la ranura
    let x, y, z;
    if (s < 0.25) { x = REG_P.x; y = REG_P.y + 0.02; z = REG_P.z + 0.05 + s; }
    else if (s < 0.25 + drop) { x = REG_P.x; y = REG_P.y - (s - 0.25); z = REG_P.z + 0.3 + 0.08 * Math.sin((s - 0.25) * 2.4); }
    else { const q = s - 0.25 - drop; x = REG_P.x; y = 0.01 + 0.04 * Math.abs(Math.sin(q * 3)); z = REG_P.z + 0.3 + q; }
    for (const [i, dx] of [[j * 2, -0.5], [j * 2 + 1, 0.5]]) { p.setXYZ(i, x + dx * 0.62, y, z); }
  }
  p.needsUpdate = true; RECEIPT.geometry.computeVertexNormals();
  const uv = RECEIPT.geometry.attributes.uv; for (let j = 0; j < n; j++) { const v = 1 - (RC_R0 - (tot - tot * j / (n - 1)) * 400) / 2400; uv.setY(j * 2, v); uv.setY(j * 2 + 1, v); } uv.needsUpdate = true;
}

// ------------------------------------------------------------------ 3d. el pasillo infinito de puertas: pared con puertas metálicas numeradas, neón esmeralda y oro, y cuatro puertas que cruzan el paso (#27, #84, #99, #100)
const HALL_G = new THREE.Group(); scene.add(HALL_G);
const GATES = [];                                      // puertas que cruzan el pasillo
const GATE_X = { g27: HALL_X + 30, g84: HALL_X + 36, g99: HALL_X + 42, g100: HALL_X + 48 };
const DOOR_LIGHTS = [];
const plateTex = (n, c = '#FFB703') => labelTex([{ t: `#${n}`, size: 92, y: 80, c, shadow: c, blur: 10 }], 256, 140, { bg: '#08090D' });
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(90, 6), stdM('#ffffff', { map: tiled(T_STONE, 45, 3), color: col('#1a1e22'), roughness: 0.22, metalness: 0.55 })); fl.rotation.x = -Math.PI / 2; fl.position.set(HALL_X + 25, 0, -0.6); HALL_G.add(fl);
  const wallM = stdM('#16191e', { metalness: 0.4, roughness: 0.5 });
  box(HALL_G, wallM, HALL_X - 20, HALL_X + 70, 0, 4.2, -2.6, -2.4);
  box(HALL_G, stdM('#0e1014'), HALL_X - 20, HALL_X + 70, 4.2, 4.3, -2.6, 2.4);
  // techo con paneles de luz esmeralda cada 3 m
  for (let k = 0; k < 30; k++) { const x = HALL_X - 18 + k * 3; box(HALL_G, neonM('#c8ffe0', 0.9), x - 0.6, x + 0.6, 4.18, 4.2, -1.4, -0.2); }
  // las puertas de la pared: metal con marco oro, placa numerada y luz verde sobre el marco
  const doorM = stdM('#2a3036', { metalness: 0.8, roughness: 0.3 }), frameM = stdM('#b88a20', { metalness: 0.9, roughness: 0.25, emissive: col('#3a2a00'), emissiveIntensity: 0.4 });
  const NUM = [1, 2, 3, 5, 8, 9, 12, 14, 17, 21, 23, 26, 31, 34, 38, 41, 47, 52, 55, 58, 61, 66, 70, 73, 77, 80, 88, 91, 95, 97];
  for (let k = 0; k < 30; k++) {
    const x = HALL_X - 10 + k * 2.0;
    box(HALL_G, frameM, x - 0.55, x + 0.55, 0, 2.45, -2.42, -2.32); box(HALL_G, doorM, x - 0.46, x + 0.46, 0, 2.36, -2.33, -2.28);
    for (const y of [0.6, 1.5]) box(HALL_G, stdM('#3a4248', { metalness: 0.8, roughness: 0.3 }), x - 0.36, x + 0.36, y, y + 0.55, -2.28, -2.26);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), frameM); h.position.set(x + 0.32, 1.15, -2.24); HALL_G.add(h);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.2), new THREE.MeshBasicMaterial({ map: plateTex(NUM[k]), toneMapped: false })); pl.position.set(x, 2.15, -2.255); HALL_G.add(pl);
    const lm = neonM('#00FF85'); box(HALL_G, lm, x - 0.4, x + 0.4, 2.5, 2.54, -2.36, -2.3); DOOR_LIGHTS.push({ x, m: lm });
    glowSprite(HALL_G, x, 2.6, -2.1, 1.3, '#00FF85', 0.16);
  }
  for (let k = 0; k < 15; k++) { const x = HALL_X - 9 + k * 4; box(HALL_G, neonM('#FFB703', 0.8), x - 0.03, x + 0.03, 0.2, 3.9, -2.4, -2.36); }
  // las puertas que cruzan el paso: marco oro sobre el pasillo, hoja metálica con bisagra en z = -1.9 (se abre hacia el fondo) y luz roja detrás
  for (const [key, num] of [['g27', 27], ['g84', 84], ['g99', 99], ['g100', 100]]) {
    const gx = GATE_X[key], g = new THREE.Group(); g.position.set(gx, 0, 0); HALL_G.add(g);
    box(g, frameM, -0.1, 0.1, 0, 2.7, -2.4, -1.9); box(g, frameM, -0.1, 0.1, 0, 2.7, 1.9, 2.2); box(g, frameM, -0.1, 0.1, 2.6, 2.9, -2.4, 2.2);
    box(g, wallM, -0.06, 0.06, 2.9, 4.2, -2.4, 2.2);
    const leaf = new THREE.Group(); leaf.position.set(0, 0, -1.9); g.add(leaf);
    const lm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.58, 3.8), doorM); lm.position.set(0, 1.29, 1.9); leaf.add(lm);
    for (const zz of [0.7, 1.9, 3.1]) { const pnl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.9, 0.9), stdM('#3a4248', { metalness: 0.8, roughness: 0.3 })); pnl.position.set(0, 1.3, zz); leaf.add(pnl); }
    const kn = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), frameM); kn.position.set(-0.07, 1.15, 3.3); leaf.add(kn);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.34), new THREE.MeshBasicMaterial({ map: plateTex(num, num === 100 ? '#00FF85' : '#FFB703'), toneMapped: false })); pl.rotation.y = -Math.PI / 2; pl.position.set(-0.05, 2.05, 1.9); leaf.add(pl);
    const behind = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.6), neonM(num === 100 ? '#c8ffe0' : '#FF1E27', 0.0)); behind.rotation.y = -Math.PI / 2; behind.position.set(0.5, 1.3, 0); g.add(behind);
    const glow = glowSprite(HALL_G, gx + 0.3, 1.4, 0.3, num === 100 ? 7 : 3.5, num === 100 ? '#00FF85' : '#FF1E27', 0.0);
    GATES.push({ key, num, g, leaf, behind, glow, x: gx });
  }
}
const hallKey = new THREE.SpotLight(col('#e8fff4'), 0, 16, 0.7, 0.6, 1.2); hallKey.target.position.set(HALL_X, 1, -1); HALL_G.add(hallKey, hallKey.target);
const hallG = plight(HALL_G, '#00FF85', 0, 9, HALL_X, 2.6, 0.4), hallR = plight(HALL_G, '#FF1E27', 0, 8, HALL_X, 1.4, 0.6), hallW = plight(HALL_G, '#FFB703', 0, 10, HALL_X, 1.6, 0.6);

// ------------------------------------------------------------------ 3d. la avenida luminosa: acera, asfalto mojado con reflejos, edificios con ventanas verde/oro, kiosco LOTERÍA, farolas, letreros
const AVE_G = new THREE.Group(); scene.add(AVE_G);
const KIOSK_X = AVE_X + 0.9;
{
  const side = new THREE.Mesh(new THREE.PlaneGeometry(60, 2.4), stdM('#ffffff', { map: tiled(T_STONE, 30, 1.2), color: col('#4a4c58'), roughness: 0.4, metalness: 0.3 })); side.rotation.x = -Math.PI / 2; side.position.set(AVE_X + 10, 0.0, -0.3); AVE_G.add(side);
  box(AVE_G, stdM('#3a3c48'), AVE_X - 20, AVE_X + 40, 0, 0.08, 0.86, 0.96);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(60, 12), stdM('#14161c', { roughness: 0.15, metalness: 0.6 })); road.rotation.x = -Math.PI / 2; road.position.set(AVE_X + 10, -0.08, 6.9); AVE_G.add(road);
  for (let k = 0; k < 20; k++) box(AVE_G, neonM('#FFB703', 0.8), AVE_X - 18 + k * 3, AVE_X - 16.6 + k * 3, -0.07, -0.06, 3.0, 3.15);
  const winT = (c1, seed) => { const [c, g] = canvas(128, 256); g.fillStyle = '#10121a'; g.fillRect(0, 0, 128, 256); const r = mulberry32(seed); for (let y = 10; y < 256; y += 20) for (let x = 8; x < 128; x += 20) { g.fillStyle = r() > 0.45 ? (r() > 0.5 ? c1 : '#FFB703') : '#1a1e2a'; g.fillRect(x, y, 12, 13); } const t = cvTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const WT = [winT('#00FF85', 3), winT('#ffd890', 7), winT('#F5F0E8', 11)], r = mulberry32(21);
  for (let k = 0; k < 16; k++) {
    const x0 = AVE_X - 12 + k * 3.4, w = 3.2, h = 6 + r() * 12, t = WT[k % 3].clone(); t.needsUpdate = true; t.repeat.set(w / 2, h / 3);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3), stdM('#ffffff', { map: t, color: col(['#4a5060', '#3a4048', '#50485a'][k % 3]), emissive: col('#ffffff'), emissiveMap: t, emissiveIntensity: 0.4, roughness: 0.7 })); m.position.set(x0 + w / 2, h / 2, -3.2); AVE_G.add(m);
  }
  for (let k = 0; k < 40; k++) { const x = AVE_X - 30 + k * 2.4 + r() * 1.5, z = -14 - r() * 30, w = 2 + r() * 4, h = 10 + r() * 30, t = WT[k % 3].clone(); t.needsUpdate = true; t.repeat.set(w / 2, h / 4); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), stdM('#ffffff', { map: t, color: col('#3a3e4a'), emissive: col('#ffffff'), emissiveMap: t, emissiveIntensity: 0.5, roughness: 0.6 })); m.position.set(x, h / 2 - 1, z); AVE_G.add(m); }
  // el kiosco de LOTERÍA (donde rompe el boleto): caseta roja con letrero, vidrio iluminado y boletos colgados
  box(AVE_G, stdM('#8a1018', { roughness: 0.5 }), KIOSK_X - 0.9, KIOSK_X + 0.9, 0, 2.2, -1.9, -1.1);
  box(AVE_G, stdM('#FFB703', { metalness: 0.5, roughness: 0.3 }), KIOSK_X - 1.0, KIOSK_X + 1.0, 2.2, 2.35, -2.0, -1.0);
  const ks = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.42), new THREE.MeshBasicMaterial({ map: labelTex([{ t: '★ LOTERÍA ★', size: 80, y: 74, c: '#FFB703', shadow: '#FFB703', blur: 16 }], 640, 150, { bg: '#2a0408' }), toneMapped: false })); ks.position.set(KIOSK_X, 2.62, -1.45); AVE_G.add(ks);
  const kg = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshBasicMaterial({ color: col('#ffe0a0'), transparent: true, opacity: 0.7, toneMapped: false })); kg.position.set(KIOSK_X, 1.4, -1.09); AVE_G.add(kg);
  for (let k = 0; k < 6; k++) { const tk = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.26), stdM(k % 2 ? '#FFB703' : '#00FF85', { emissive: col(k % 2 ? '#806000' : '#008040'), emissiveIntensity: 0.6 })); tk.position.set(KIOSK_X - 0.55 + k * 0.22, 1.62 - (k % 2) * 0.05, -1.07); AVE_G.add(tk); }
  glowSprite(AVE_G, KIOSK_X, 1.6, -0.8, 1.8, '#FFB703', 0.3);
  // farolas, bancas, árboles con luces, letreros neón verde/oro
  for (let k = 0; k < 10; k++) { const x = AVE_X - 6 + k * 4.0; cyl(AVE_G, metalM, x, 0, 3.4, 0.75, 0.045, 0.05, 8); box(AVE_G, metalM, x - 0.02, x + 0.5, 3.35, 3.4, 0.72, 0.78); glowSprite(AVE_G, x + 0.45, 3.3, 0.75, 1.0, '#ffe0a0', 0.5); }
  for (let k = 0; k < 6; k++) { const x = AVE_X + 4 + k * 5.1; cyl(AVE_G, stdM('#3a2a1a'), x, 0, 1.6, -1.3, 0.08, 0.1, 8); const crown = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), stdM('#1a4a2a', { roughness: 0.9 })); crown.position.set(x, 2.2, -1.3); AVE_G.add(crown); for (let j = 0; j < 8; j++) glowSprite(AVE_G, x + Math.cos(j) * 0.7, 2.2 + Math.sin(j * 1.7) * 0.5, -1.0, 0.25, j % 2 ? '#FFB703' : '#00FF85', 0.9); }
  [['GIMNASIO 24H', '#00FF85', 7.2, 3.6], ['ESCUELA DE OFICIOS', '#FFB703', 14.0, 3.9], ['BIBLIOTECA', '#F5F0E8', 21.0, 3.5]].forEach(([s, c, dx, y]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshBasicMaterial({ map: labelTex([{ t: s, size: 66, y: 66, c, shadow: c, blur: 18 }], 760, 140, { bg: 'rgba(8,9,13,0.85)' }), toneMapped: false })); m.position.set(AVE_X + dx, y, -1.69); AVE_G.add(m); glowSprite(AVE_G, AVE_X + dx, y, -1.4, 2.4, c, 0.18); });
}
const aveKey = new THREE.DirectionalLight(col('#ffe0b0'), 0); aveKey.position.set(AVE_X - 6, 9, 8); scene.add(aveKey);
const aveFill = plight(AVE_G, '#00FF85', 0, 8, AVE_X + 2, 1.8, 1.0), aveGold = plight(AVE_G, '#FFB703', 0, 8, KIOSK_X, 1.6, -0.4);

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

const T = { END: 72.6, ROOM: 5.4, MATH: 20.25, BILL: 26.2, HALL: 30.91, CARDS: 53.95, FINAL: 64.7 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['dice', 0], ['room', 'ROOM'], ['math', 'MATH'], ['bill', 'BILL'], ['hall', 'HALL'], ['cards', 'CARDS'], ['final', 'FINAL']];
function setAt(t) { let s = 'dice'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { dice: 1, math: 1, cards: 1 };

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
  // T6 E02: sentado a la mesa de quejas, hundido en el sofá, en la barra, culpando al cielo, tocando la puerta, el puño, rompiendo el boleto
  sitTable: { lean: 10, head: 6, ua_l: 40, fa_l: 90, ua_r: 30, fa_r: 100, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitMoan: { lean: -6, head: -10, ua_l: -40, fa_l: -90, ua_r: 50, fa_r: 110, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  slump: { lean: -26, head: 18, ua_l: 18, fa_l: 30, ua_r: 30, fa_r: 60, th_l: 70, sh_l: -60, th_r: 66, sh_r: -58 },
  barLean: { lean: 8, head: 4, ua_l: 60, fa_l: 70, ua_r: 96, fa_r: 40, th_l: -6, sh_l: 0, th_r: 10, sh_r: -4 },
  blameSky: { lean: -8, head: -30, ua_l: 10, fa_l: 20, ua_r: 160, fa_r: 8, th_l: -6, sh_l: 0, th_r: 8, sh_r: 0 },
  lookUp: { lean: -10, head: -36, ua_l: 14, fa_l: 20, ua_r: 10, fa_r: 22, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  knockUp: { lean: 6, head: -4, ua_l: 10, fa_l: 30, ua_r: 70, fa_r: 110, th_l: -8, sh_l: 0, th_r: 10, sh_r: 0 },
  knockHit: { lean: 10, head: -2, ua_l: 10, fa_l: 30, ua_r: 84, fa_r: 40, th_l: -8, sh_l: 0, th_r: 10, sh_r: 0 },
  ripHold: { lean: 2, head: 14, ua_l: 60, fa_l: 60, ua_r: 64, fa_r: 56, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  ripApart: { lean: -4, head: 6, ua_l: 20, fa_l: 40, ua_r: 120, fa_r: 20, th_l: -10, sh_l: 0, th_r: 10, sh_r: 0 },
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
// ------------------------------------------------------------------ coreografía del héroe (T6 E02): la sala del bucle (mesa de quejas, sofá, barra, domingo → lunes), la factura, el pasillo de las 100 puertas y la avenida
const RW = { plan: null }, AW = { plan: null };
const RUN_X0 = HALL_X - 2, RUN_STRIDE = 0.95, WALK_X0 = KIOSK_X + 1.7, WALK_STRIDE = 0.62;
function buildPlans() {
  RW.plan = walkPlan(EV.steps.run, RUN_X0, RUN_STRIDE, () => 0, true);
  AW.plan = walkPlan(EV.steps.walk, WALK_X0, WALK_STRIDE, () => 0, true);
}
const RUN_END_X = () => RUN_X0 + RUN_STRIDE * EV.steps.run[2] - 0.17;
// los golpes en las puertas: nudillos (3 toques) y el portazo medio segundo después
const KNOCKS = () => [{ key: 'g27', t: EV.veces - 0.2 }, { key: 'g84', t: EV.puertas2 - 0.2 }];
const FIST_T = () => EV.aguanto, REJECT_T = () => EV.rechazos, BURST_T = () => EV.suerte6 - 0.05;
// brillo kintsugi: nace con el primer portazo, crece con cada rechazo y estalla con la puerta #100
const kin = (t) => {
  if (t < EV.veces) return 0;
  let g = 0.3 * smooth(prog(t, EV.veces + 0.3, EV.veces + 0.8)) + 0.2 * smooth(prog(t, EV.puertas2 + 0.3, EV.puertas2 + 0.8)) + 0.25 * smooth(prog(t, FIST_T(), FIST_T() + 0.4)) + 0.25 * smooth(prog(t, BURST_T(), BURST_T() + 0.6));
  if (t >= T.FINAL) g = 1;
  return clamp(g);
};
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0 });
// la zona de la sala en cada momento (cortes secos entre la mesa, el sofá, la barra y el calendario)
function roomZone(t) { return t < EV.sofa - 0.25 ? 'table' : t < EV.viernes - 0.35 ? 'sofa' : t < EV.excusas - 0.38 ? 'bar' : t < EV.lunes - 0.45 ? 'sunday' : 'monday'; }
const GATE_OF = (k) => GATES.find((g) => g.key === k);
function hallPhase(t) {
  if (t < EV.steps.run[0] - 0.05) return 'ready';
  if (t < 41.7) return 'run';
  if (t < 44.3) return 'sky';
  if (t < 46.6) return 'g27';
  if (t < 48.85) return 'g84';
  if (t < 50.6) return 'g99';
  return 'g100';
}
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ, gy = 0;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  const sitAt = (xx, seat, zz, pose) => { x = xx; z = zz; p = pose; y = seat + 0.035; r.legW.push({ side: 'r', amt: 1, w: V3(xx + 0.5, 0, zz) }, { side: 'l', amt: 1, w: V3(xx + 0.44, 0, zz) }); };
  r.ticket = null; r.bills = null;
  if (set === 'room') {
    const zn = roomZone(t);
    if (zn === 'table') {
      // a la mesa de quejas con los mismos amigos: asiente con fastidio, se queja con los brazos
      const moan = Math.sin(t * 2.6) > 0.3 ? 1 : 0;
      sitAt(TABLE_X - 0.12, 0.48, -1.75, mix(breathe(PS.sitTable, t, 0.5), PS.sitMoan, 0.6 * moan * smooth(prog(t, EV.amigos, EV.amigos + 0.3))));
      r.fs = 1; r.mood = t >= EV.quejan ? 'grumpy' : 'numb'; r.pull = 0.2;
    } else if (zn === 'sofa' || zn === 'sunday') {
      // hundido en el cojín aplastado del sofá, frente a la tele
      sitAt(SOFA_X - 0.15, 0.42, -1.3, breathe(PS.slump, t, 0.4)); r.mood = zn === 'sunday' ? 'tired' : 'numb'; r.pull = 0.25;
      if (zn === 'sofa') { const s = smooth(prog(t, EV.sofa - 0.25, EV.sofa + 0.15)); y += 0.12 * (1 - s); }
    } else if (zn === 'bar') {
      // en la barra del viernes: el dinero que no tiene se le quema en la mano
      x = BAR_X - 1.6; z = -0.78; p = breathe(PS.barLean, t, 0.5); y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = 'smug';
      r.ikW.push({ side: 'r', amt: 1, w: V3(BAR_X - 1.15, 1.08, -1.0) });
      r.bills = { t0: EV.dinero - 0.15 };
    } else {
      // el lunes: se levanta del sofá y se encoge de hombros, «¡qué mala suerte tengo!»
      const up = smooth(prog(t, EV.lunes - 0.45, EV.lunes + 0.2));
      x = SOFA_X - 0.15 + 0.35 * up; z = lerp(-1.3, -0.55, up);
      const st = breathe(PS.stand, t, 0.5), sh = breathe(PS.shrug, t, 0.6);
      p = mix(PS.slump, mix(st, sh, smooth(prog(t, EV.mala2 - 0.2, EV.mala2 + 0.15))), up);
      y = lerp(0.42 + 0.035, supportDepth(p) + 0.02, up); if (up > 0.5) plant(x, 0, z);
      r.mood = t >= EV.mala2 ? 'unsure' : 'numb'; r.pull = 0.25;
    }
  } else if (set === 'bill') {
    // frente a la caja registradora gigante: lee su factura; con «TOTAL: 0» se queda helado
    x = BILL_X - 0.4; z = -0.2; const look = smooth(prog(t, EV.factura, EV.factura + 0.4));
    p = mix(breathe(PS.stand, t, 0.5), breathe(PS.lookUp, t, 0.4), 0.6 * look);
    if (t >= EV.maldicion && t < EV.factura) p.head += 8 * Math.sin(t * 14);
    y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = t >= EV.repetidos ? 'shock' : t >= EV.maldicion ? 'unsure' : 'numb';
  } else if (set === 'hall') {
    const ph = hallPhase(t);
    if (ph === 'ready') {
      x = RUN_X0; p = mix(breathe(PS.stand, t, 0.6), PS.guard, smooth(prog(t, EV.cerradas, EV.cerradas + 0.4)) * 0.7); y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = t >= EV.puertas ? 'fierce' : 'focus';
    } else if (ph === 'run') {
      // corre de perfil por el pasillo infinito, puerta tras puerta
      const o = walkActor(r, RW.plan, t, PS.sprint); x = o.x; y = o.y - 0.02; p = o.p;
      const wk = walking(RW.plan, t), q = Math.sin(Math.PI * (t - RW.plan.t0) / RW.plan.per);
      if (wk > 0.1) { p = { ...p, lean: 18 + 3 * q, head: -8, ua_l: -60 * q, fa_l: 90, ua_r: 60 * q, fa_r: 90 }; }
      r.mood = 'fierce';
    } else if (ph === 'sky') {
      // ¿le cayó del cielo?: mira arriba; el boleto dorado cae y lo aparta de un manotazo
      x = RUN_END_X() + 0.3; const sw = smooth(prog(t, EV.cielo + 0.25, EV.cielo + 0.45)) * (1 - smooth(prog(t, EV.cielo + 0.9, EV.cielo + 1.3)));
      p = mix(breathe(PS.lookUp, t, 0.5), PS.swat, sw); y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = sw > 0.3 ? 'fierce' : 'unsure';
    } else {
      // en cada puerta: toca tres veces; con el portazo retrocede, las grietas de oro se encienden; la #100 estalla en luz
      const G = GATE_OF(ph); x = G.x - 0.62; z = -0.2;
      const k0 = ph === 'g27' ? KNOCKS()[0].t : ph === 'g84' ? KNOCKS()[1].t : ph === 'g99' ? FIST_T() : null;
      if (ph !== 'g100') {
        const kn = (tt) => { const d = tt - k0; if (d < -0.25 || d > 0.4) return 0; const ph2 = ((d + 0.25) % 0.11) / 0.11; return ph2 < 0.5 ? smooth(ph2 * 2) : 1 - smooth((ph2 - 0.5) * 2); };
        let base = breathe(PS.stand, t, 0.5);
        const kk = win(t, k0 - 0.4, k0 + 0.45, 0.12);
        if (ph === 'g99') { const hitU = smooth(prog(t, k0 - 0.18, k0)) * (1 - smooth(prog(t, k0 + 0.25, k0 + 0.55))); p = mix(mix(base, PS.knockUp, kk), PS.punch, hitU); }
        else p = mix(mix(base, PS.knockUp, kk), PS.knockHit, kk * kn(t));
        const sl = ph === 'g99' ? REJECT_T() : k0 + 0.5, rc = t >= sl ? pulse(t, sl, 0.35) : 0;
        if (rc > 0) { p = mix(p, PS.recoil, rc * 0.8); x -= 0.18 * rc; }
        if (t >= sl + 0.4) p = mix(p, breathe(PS.fists, t, 0.6), smooth(prog(t, sl + 0.4, sl + 0.9)));
        r.mood = t >= sl && t < sl + 0.6 ? 'hurt' : t >= sl + 0.6 ? 'fierce' : 'focus';
      } else {
        const b = BURST_T();
        p = mix(breathe(PS.fists, t, 0.6), PS.knockUp, win(t, EV.eso2 - 0.3, b - 0.05, 0.15));
        if (t >= b) p = mix(p, breathe(PS.victory, t, 0.6), smooth(prog(t, b + 0.1, b + 0.5)));
        r.mood = t >= b ? 'proud' : 'fierce';
      }
      y = supportDepth(p) + 0.02; plant(x, 0, z);
    }
  } else if (set === 'final') {
    const ripT = EV.ganador + 0.15;
    if (t < EV.steps.walk[0] - 0.08) {
      // junto al kiosco de LOTERÍA: sostiene el boleto ganador... y lo rompe en el aire
      x = WALK_X0; p = mix(breathe(PS.ripHold, t, 0.4), PS.ripApart, smooth(prog(t, ripT, ripT + 0.18)));
      y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = t >= ripT ? 'fierce' : 'unsure';
      r.ticket = { ripT };
    } else {
      // camina erguido de perfil por la avenida luminosa
      const o = walkActor(r, AW.plan, t, PS.walkProud); x = o.x; y = o.y - 0.02; p = o.p; r.mood = t >= EV.sigueme ? 'proud' : 'fierce';
      if (t >= EV.final - 0.1) p = mix(p, breathe(PS.victory, t, 0.6), smooth(prog(t, EV.final - 0.1, EV.final + 0.25)));
    }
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
MOOD.numb = { smile: -0.1, brow: 0.2 };
MOOD.shock = { open: 0.7, wide: true, smile: -0.3 };
MOOD.grumpy = { smile: -0.45, brow: 0.9 };
MOOD.moan = { open: 0.45, brow: 1.0, smile: -0.4 };

// ------------------------------------------------------------------ el boleto de lotería 3D (cae del cielo en el pasillo; se rompe en la avenida) y los billetes que se queman en la barra
const tkTex = flatTex((g, w, h) => { g.fillStyle = '#FFB703'; g.fillRect(0, 0, w, h); g.strokeStyle = '#08090D'; g.lineWidth = 8; g.setLineDash([14, 10]); g.strokeRect(14, 14, w - 28, h - 28); g.setLineDash([]); g.fillStyle = '#08090D'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 54px "DejaVu Sans", sans-serif'; g.fillText('★ LOTERÍA ★', w / 2, 70); g.font = '900 92px "DejaVu Sans", sans-serif'; g.fillText('$1,000,000', w / 2, 170); g.font = '700 38px "DejaVu Sans Mono", monospace'; g.fillText('N° 07 14 21 33 48', w / 2, 262); }, 512, 320);
const TICKET = new THREE.Group(); scene.add(TICKET);
const TK_HALF = [];
for (const sx of [-1, 1]) {
  const t = tkTex.clone(); t.needsUpdate = true; t.repeat.set(0.5, 1); t.offset.set(sx < 0 ? 0 : 0.5, 0);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.21), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.6, emissive: col('#ffffff'), emissiveMap: t, emissiveIntensity: 0.35 }));
  m.position.x = sx * 0.085; TICKET.add(m); TK_HALF.push(m);
}
const TK_GLOW = glowSprite(TICKET, 0, 0, -0.02, 0.9, '#FFB703', 0.45);
const billTex = flatTex((g, w, h) => { g.fillStyle = '#2a8a4a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8f0c0'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#d8f0c0'; g.font = '900 70px "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$100', w / 2, h / 2 + 4); }, 256, 120);
const BILLS = [];
for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.12), new THREE.MeshStandardMaterial({ map: billTex, side: THREE.DoubleSide, roughness: 0.8, emissive: col('#000000'), transparent: true })); scene.add(m); BILLS.push(m); }

// ------------------------------------------------------------------ el mundo: calendario, tele, ticket que se imprime, puertas que se cierran, el boleto que cae
function updateWorld(t, set) {
  ROOM_G.visible = set === 'room'; BILL_G.visible = set === 'bill'; HALL_G.visible = set === 'hall'; AVE_G.visible = set === 'final';
  TICKET.visible = false; BILLS.forEach((b) => { b.visible = false; });
  if (ROOM_G.visible) {
    const day = t >= EV.lunes ? 'LUNES' : 'DOMINGO'; if (CAL.userData.day !== day) { drawCal(day); CAL.userData.day = day; }
    CAL.scale.y = t >= EV.lunes && t < EV.lunes + 0.2 ? Math.abs(Math.cos(Math.PI * prog(t, EV.lunes, EV.lunes + 0.2))) + 0.05 : 1;
    TV_SCR.material.color.set(['#4aa8ff', '#6ad0ff', '#3a80ff', '#8ab8ff'][Math.floor(t * 3) % 4]);
    LOOP_SIGN.material.opacity = Math.sin(t * 9) > -0.7 ? 1 : 0.35;
  }
  if (BILL_G.visible) {
    if (!RECEIPT.userData.drawn) { drawReceipt(RC_LINES.length); RECEIPT.userData.drawn = 1; }
    const L = 3.0 * smooth(prog(t, EV.factura, EV.repetidos_e - 0.05)) + 0.03 * Math.sin(t * 40) * (t > EV.factura && t < EV.repetidos_e ? 1 : 0);
    shapeReceipt(Math.max(0.02, L));
  }
  if (HALL_G.visible) {
    // con «puertas cerradas» las luces verdes de la pared se vuelven rojas en ola
    DOOR_LIGHTS.forEach((d, i) => { const q = EV.puertas + 0.03 * i; d.m.color.set(t >= q ? (t >= BURST_T() ? '#00FF85' : '#FF1E27') : '#00FF85'); });
    for (const G of GATES) {
      let open = 0, red = 0;
      if (G.key === 'g27' || G.key === 'g84') { const k0 = KNOCKS()[G.key === 'g27' ? 0 : 1].t, sl = k0 + 0.5; open = 0.22 * smooth(prog(t, k0 + 0.3, sl - 0.06)) * (t < sl ? 1 : 0); red = t >= k0 + 0.3 ? (t < sl ? 0.8 : 0.9 * pulse(t, sl, 0.4)) : 0; }
      if (G.key === 'g99') { const sl = REJECT_T(); open = 0.22 * smooth(prog(t, sl - 0.3, sl - 0.05)) * (t < sl ? 1 : 0); red = t >= sl - 0.3 ? (t < sl ? 0.8 : 0.9 * pulse(t, sl, 0.4)) : 0; }
      if (G.key === 'g100') { const b = BURST_T(); open = 1.55 * easeOut(prog(t, b, b + 0.35)); red = t >= b ? 1 : 0; }
      G.leaf.rotation.y = open; G.behind.material.opacity = clamp(red); G.glow.material.opacity = (G.key === 'g100' ? 0.9 : 0.6) * clamp(red);
      if (t >= (G.key === 'g99' ? REJECT_T() : G.key === 'g100' ? 1e9 : KNOCKS()[G.key === 'g27' ? 0 : 1].t + 0.5)) G.g.position.x = G.x + 0.02 * Math.sin(t * 80) * pulse(t, G.key === 'g99' ? REJECT_T() : KNOCKS()[G.key === 'g27' ? 0 : 1].t + 0.5, 0.2);
    }
    // el boleto dorado cae del techo y sale volando del manotazo
    const c0 = EV.cielo - 0.35, hx = RUN_END_X() + 0.3;
    if (t >= c0 && t < c0 + 2.4) {
      TICKET.visible = true; const u = t - c0, sw = EV.cielo + 0.4;
      if (t < sw) TICKET.position.set(hx + 0.35 + 0.1 * Math.sin(u * 5), 4.0 - 1.4 * u * u * 1.6, 0.25); else { const v = t - sw; TICKET.position.set(hx + 0.6 + 4 * v, 1.55 + 1.2 * v - 2 * v * v, 0.25 + 0.6 * v); }
      TICKET.rotation.set(0.3 * Math.sin(u * 4), 0.6 * Math.sin(u * 3), 0.4 * Math.sin(u * 5) + (t >= sw ? (t - sw) * 12 : 0)); TICKET.scale.setScalar(1.6);
      TK_HALF.forEach((m) => { m.position.set(Math.sign(m.position.x || 1) * 0.085, 0, 0); m.rotation.set(0, 0, 0); });
    }
  }
}
// el boleto y los billetes siguen a las manos (después de calcular al héroe)
function postActor(t, set, A, J) {
  const toCam = (p, d) => p.clone().add(camera.position.clone().sub(p).normalize().multiplyScalar(d));
  if (set === 'final' && A.ticket && J) {
    const hl = J.world(J.ha_l), hr = J.world(J.ha_r), mid = hl.clone().add(hr).multiplyScalar(0.5), rp = A.ticket.ripT, u = t >= rp ? t - rp : -1;
    TICKET.visible = true; TICKET.position.copy(toCam(mid, A.pull + 0.07)); TICKET.quaternion.copy(camera.quaternion); TICKET.scale.setScalar(1.7);
    TK_GLOW.material.opacity = u < 0 ? 0.45 : 0.45 * (1 - clamp(u / 0.4));
    TK_HALF.forEach((m, i) => { const sx = i ? 1 : -1; if (u < 0) { m.position.set(sx * 0.085, 0, 0); m.rotation.set(0, 0, 0); } else { m.position.set(sx * (0.085 + 0.9 * u), 0.5 * u - 2.6 * u * u, 0.05 * u); m.rotation.set(u * 4, u * 3 * sx, sx * u * 6); } });
    if (u > 1.4) TICKET.visible = false;
  }
  if (set === 'room' && A.bills && J) {
    const hl = J.world(J.ha_l);
    BILLS.forEach((b, k) => {
      const t0 = A.bills.t0 + 0.16 * k, u = t - t0; if (u < 0 || u > 1.9) return;
      b.visible = true; b.position.set(hl.x - 0.05 + 0.35 * Math.sin(k * 2.1) * u, hl.y + 0.05 + 0.75 * u, hl.z + 0.12 + 0.2 * Math.cos(k * 1.3) * u);
      b.rotation.set(u * 3 + k, u * 2, u * 4 * (k % 2 ? 1 : -1)); const burn = clamp((u - 0.3) / 1.2);
      b.material.color.set(lerpHex('#ffffff', '#3a1a08', burn)); b.material.emissive.set(lerpHex('#000000', '#ff5a10', Math.sin(Math.PI * burn))); b.material.opacity = 1 - clamp((u - 1.3) / 0.6); b.scale.setScalar(1 - 0.5 * burn);
    });
  }
}
// los mismos amigos de siempre, a la mesa: grises, se quejan sin parar
function drawMockers(t, fr, set) {
  PL[1].m.visible = false; PL[3].m.visible = false; PLW.m.visible = false;
  if (set !== 'room' || roomZone(t) !== 'table') return [];
  const figs = FRIEND_POS.map(([x, zz], i) => {
    const bob = Math.sin(t * (7 + i) + i * 1.7), moan = (Math.floor(t * 1.6 + i) % 2) ? 1 : 0;
    const p = { ...PS.sitMoan, lean: PS.sitMoan.lean + 4 * bob, head: PS.sitMoan.head + 6 * bob, ua_l: moan ? -50 : 30, fa_l: moan ? -80 : 90 };
    return { hip: V3(x, 0.48 + 0.035, zz), pose: p, fs: i ? -1 : 1, seed: 50 + i * 7, st: ST_GRAY, alpha: 1, s: 0.96, ikW: [], legW: [{ side: 'r', amt: 1, w: V3(x + (i ? -0.5 : 0.5), 0, zz) }, { side: 'l', amt: 1, w: V3(x + (i ? -0.44 : 0.44), 0, zz) }], face: MOOD.moan, shadow: 0.4 };
  });
  return drawGroup(PL[3], figs, V3(TABLE_X, 0.9, -0.9), fr);
}
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim según el decorado; venas kintsugi oro con cada rechazo
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#08090D' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'room' ? rimC(roomZone(t) === 'bar' ? 'rgba(255,183,3,0.95)' : roomZone(t) === 'table' ? 'rgba(255,176,112,0.9)' : 'rgba(74,168,255,0.95)', 1, 1.6) : set === 'bill' ? rimC('rgba(0,255,133,0.95)', 1, 1.6) : set === 'hall' ? rimC(t >= BURST_T() ? 'rgba(0,255,133,1)' : 'rgba(255,30,39,0.9)', 1, 1.6) : rimC('rgba(255,183,3,0.95)', 1, 1.6);
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,183,3,${0.25 + 0.5 * g})` : 'rgba(0,255,133,0.18)', rim, face: face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) }) };
}
// ------------------------------------------------------------------ cielo: interiores oscuros; la avenida de noche con un resplandor verde y oro
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const stops = set === 'final' ? [[0, '#0a0c1a'], [0.38, '#1a2a3a'], [0.48, '#2a6a4a'], [0.53, '#ffb060'], [0.6, '#2a1a20'], [1, '#08090d']]
    : set === 'room' ? [[0, '#141a1c'], [0.5, '#1c2422'], [1, '#0c0e10']]
    : [[0, '#05060a'], [0.5, '#0a0e10'], [1, '#05060a']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; });
  MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: el ticket TOTAL 0 y el puño en la puerta)
const SHOTS = [
  [0, 'flat'], [T.ROOM, 'rWide'], [6.85, 'rTable'], [9.13, 'rSofa'], [11.55, 'rBar'], [14.29, 'rSunday'], [16.65, 'rMonday'], [18.3, 'rShrug'], [T.MATH, 'flat'],
  [T.BILL, 'bWide'], [28.2, 'bPrint'], [29.55, 'bTotal'],
  [T.HALL, 'hDrop'], [33.2, 'hRun'], [36.4, 'hRunLow'], [38.6, 'hRunWide'], [41.7, 'hSky'], [44.3, 'hK27'], [46.6, 'hK84'], [48.85, 'hFist'], [50.6, 'hDoor'], [T.CARDS, 'flat'],
  [T.FINAL, 'fRip'], [66.6, 'fWalk'], [69.3, 'fWide'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b), gx = (k) => GATE_X[k];
  switch (sh.key) {
    case 'rWide': { const e = easeOut(u(T.ROOM, 6.85)); return { tx: ROOM_X + 1.7, ty: 1.45, tz: -1.0, d: lerp(8.4, 7.8, e), yaw: 0.06, el: 0.1 }; }
    case 'rTable': return { tx: TABLE_X, ty: 1.05, tz: -1.2, d: lerp(4.4, 4.1, u(6.85, 9.13)), yaw: 0.18, el: 0.16 };
    case 'rSofa': return { tx: SOFA_X + 0.2, ty: 1.05, tz: -1.1, d: lerp(3.4, 3.1, u(9.13, 11.55)), yaw: -0.22, el: 0.1 };
    case 'rBar': return { tx: BAR_X - 1.2, ty: 1.35, tz: -0.9, d: lerp(3.3, 3.0, u(11.55, 14.29)), yaw: 0.3, el: 0.06 };
    case 'rSunday': return { tx: SOFA_X - 0.1, ty: 1.55, tz: -1.4, d: lerp(4.1, 3.8, u(14.29, 16.65)), yaw: 0.04, el: 0.04 };
    case 'rMonday': return { tx: SOFA_X + 0.05, ty: 1.5, tz: -1.2, d: lerp(4.0, 3.7, u(16.65, 18.3)), yaw: 0.12, el: 0.04 };
    case 'rShrug': return { tx: A.hip.x + 0.25, ty: A.hip.y + 0.55, tz: A.hip.z + 0.3, d: lerp(2.5, 2.2, u(18.3, T.MATH)), yaw: 0.25, el: 0.04 };
    case 'bWide': { const e = easeOut(u(T.BILL, 28.2)); return { tx: BILL_X + 0.7, ty: 1.6, tz: -1.0, d: lerp(7.2, 6.4, e), yaw: 0.2, el: 0.08 }; }
    case 'bPrint': return { tx: REG_P.x - 0.1, ty: 1.6, tz: -1.0, d: lerp(3.6, 3.3, u(28.2, 29.55)), yaw: 0.15, el: 0.06 };
    case 'bTotal': return { tx: REG_P.x, ty: REG_P.y - 0.32, tz: REG_P.z + 0.35, d: lerp(1.35, 1.15, u(29.55, T.HALL)), yaw: 0.08, el: 0.02 };
    case 'hDrop': { const e = easeOut(u(T.HALL, 33.2)); return { tx: HALL_X - 0.9, ty: 1.7, tz: -1.0, d: lerp(8.4, 7.4, e), yaw: 0.14, el: -0.02 }; }
    case 'hRun': return { tx: A.hip.x + 0.7, ty: A.hip.y + 0.65, tz: -0.4, d: 4.6, yaw: 0.1, el: 0.04 };
    case 'hRunLow': return { tx: A.hip.x + 0.8, ty: A.hip.y + 0.8, tz: -0.4, d: 3.8, yaw: 0.26, el: -0.12 };
    case 'hRunWide': return { tx: A.hip.x + 1.2, ty: 1.9, tz: -1.0, d: 7.4, yaw: 0.08, el: 0.04 };
    case 'hSky': return { tx: A.hip.x + 0.15, ty: A.hip.y + 1.0, tz: -0.2, d: lerp(4.6, 4.3, u(41.7, 44.3)), yaw: 0.25, el: -0.2 };
    case 'hK27': return { tx: gx('g27') - 0.5, ty: 1.3, tz: 0.0, d: lerp(4.4, 4.0, u(44.3, 46.6)), yaw: -0.62, el: 0.04 };
    case 'hK84': return { tx: gx('g84') - 0.5, ty: 1.25, tz: 0.0, d: lerp(3.8, 3.5, u(46.6, 48.85)), yaw: -0.5, el: 0.06 };
    case 'hFist': return { tx: gx('g99') - 0.5, ty: 1.35, tz: -0.1, d: lerp(2.6, 2.3, u(48.85, 50.6)), yaw: -0.35, el: 0.03 };
    case 'hDoor': { const e = easeOut(u(BURST_T(), BURST_T() + 1.2)); return { tx: gx('g100') - 0.6, ty: 1.45, tz: 0.1, d: lerp(5.2, 6.2, e), yaw: -0.45, el: 0.04 }; }
    case 'fRip': return { tx: A.hip.x + 0.35, ty: A.hip.y + 0.6, tz: -0.4, d: lerp(3.5, 3.2, u(T.FINAL, 66.6)), yaw: -0.15, el: 0.05 };
    case 'fWalk': return { tx: A.hip.x + 0.7, ty: A.hip.y + 0.7, tz: -0.3, d: 4.6, yaw: 0.12, el: 0.05 };
    case 'fWide': { const e = easeOut(u(69.3, T.END)); return { tx: A.hip.x + 0.5, ty: A.hip.y + 0.95, tz: -0.6, d: lerp(6.0, 7.2, e), yaw: 0.16, el: 0.03 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) {
  let a = 0.012 * pulseOn(t, EV.sofa, 0.3) + 0.02 * pulseOn(t, EV.dinero, 0.3) + 0.06 * pulseOn(t, EV.drop, 0.5) + 0.025 * pulseOn(t, EV.puertas, 0.3) + 0.025 * pulseOn(t, EV.cerradas, 0.3)
    + 0.03 * pulseOn(t, KNOCKS()[0].t + 0.5, 0.35) + 0.03 * pulseOn(t, KNOCKS()[1].t + 0.5, 0.35) + 0.03 * pulseOn(t, FIST_T(), 0.3) + 0.035 * pulseOn(t, REJECT_T(), 0.35) + 0.06 * pulseOn(t, BURST_T(), 0.6) + 0.02 * pulseOn(t, EV.ganador + 0.15, 0.3) + 0.05 * pulseOn(t, EV.final, 0.4);
  if (t >= EV.drop && t < T.CARDS) a += 0.004;
  return a;
}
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
  moonL.intensity = 0.2; moonL.color.set('#8ac8a8');
  hemi.color.set('#3a5a4a'); hemi.groundColor.set('#06080a'); hemi.intensity = 0.45;
  keyL.intensity = 0.35; keyL.color.set('#e8f0e8'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set('#ffb040'); heroL.intensity = 0.3 + 2.0 * g;
  for (const L of [roomKey, tvL, barL, tableL, billKey, billG, billR, hallKey, hallG, hallR, hallW, aveKey, aveFill, aveGold]) L.intensity = 0;
  if (set === 'room') {
    const zn = roomZone(t); roomKey.intensity = 28; keyL.intensity = 0.6; tableL.intensity = zn === 'table' ? 5 : 1.5; tvL.intensity = (zn === 'sofa' || zn === 'sunday' || zn === 'monday') ? 4 + 1.5 * Math.sin(t * 9) : 1; barL.intensity = zn === 'bar' ? 6 + 4 * pulseOn(t, EV.dinero, 0.5) : 1.2;
    hemi.color.set('#8a8270'); hemi.intensity = 0.95; F('#141a18', 0.012);
  } else if (set === 'bill') {
    billKey.intensity = 26; billG.intensity = 6 + 3 * (t >= EV.factura && t < EV.repetidos_e ? Math.abs(Math.sin(t * 18)) : 0); billR.intensity = t >= EV.repetidos ? 8 : 0; hemi.intensity = 0.55; F('#05080a', 0.014);
    if (t >= EV.sil[0]) { billG.intensity = 2; billKey.intensity = 8; }
  } else if (set === 'hall') {
    hallKey.position.set(A.hip.x + 1.5, 4.0, 3.0); hallKey.target.position.set(A.hip.x, 1, -1); hallKey.intensity = 16;
    hallG.position.set(A.hip.x + 1.0, 2.6, 0.6); hallG.intensity = t >= EV.puertas && t < BURST_T() ? 3 : 7;
    let red = 0; for (const G of GATES) red = Math.max(red, G.behind.material.opacity * (G.key === 'g100' ? 0 : 1));
    hallR.position.set(A.hip.x + 0.6, 1.4, 0.4); hallR.intensity = 3 + 14 * red + (t >= EV.puertas && t < 33.2 ? 6 : 0);
    if (t >= BURST_T()) { const G = GATE_OF('g100'); hallW.position.set(G.x + 0.4, 1.5, 0.2); hallW.color.set('#c8ffe0'); hallW.intensity = 30 * smooth(prog(t, BURST_T(), BURST_T() + 0.3)); }
    hemi.color.set('#4a7a62'); hemi.intensity = 0.6; F('#06100c', 0.012);
  } else if (set === 'final') {
    aveKey.intensity = 0.9; aveFill.position.set(A.hip.x + 1.5, 1.8, 1.0); aveFill.intensity = 5; aveGold.intensity = 6; hemi.color.set('#4a6a5a'); hemi.groundColor.set('#0a0a10'); hemi.intensity = 0.65; F('#0e1a16', 0.012);
  }
  renderer.toneMappingExposure = 1.3;
}
// ------------------------------------------------------------------ partículas: polvo en la luz, chispas rojas de cada portazo, oro de las grietas, estallido verde y oro de la puerta #100, confeti del boleto
function particles(t, set, A, J) {
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; }
  rainGeo.attributes.position.needsUpdate = true; RAINL.visible = false;
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i];
    if (set === 'hall') { const ph = (t * 0.02 + s.a) % 1; mistPts.set(i, A.hip.x - 8 + ph * 16, 0.2 + s.b * 3, -2.2 + s.c * 3, [0.3, 0.8, 0.55], 0.14, 2.4 + 2 * s.d); }
    else if (set === 'final') { const ph = (t * 0.015 + s.a) % 1; mistPts.set(i, A.hip.x - 12 + ph * 24, -2 + s.b * 6, -10 - s.c * 20, [0.5, 0.9, 0.7], 0.15, 4 + 4 * s.d); }
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'room') { const ph = (t * (0.02 + 0.03 * s.e) + s.a) % 1; o = [ROOM_X - 3 + s.b * 13, 0.3 + ph * 2.8, -2 + s.c * 2.4, i % 2 ? [1, 0.8, 0.6] : [0.6, 1, 0.8], 0.25 * Math.sin(Math.PI * ph), 0.004 + 0.005 * s.e]; }
    else if (set === 'bill') { const ph = (t * (0.03 + 0.04 * s.e) + s.a) % 1; o = [BILL_X - 3 + s.b * 7, 0.2 + ph * 3.5, -2.5 + s.c * 3, i % 3 ? [0, 1, 0.52] : [1, 0.12, 0.15], 0.4 * Math.sin(Math.PI * ph), 0.004 + 0.006 * s.e]; }
    else if (set === 'hall') { const ph = (t * (0.04 + 0.05 * s.e) + s.a) % 1; o = [A.hip.x - 4 + s.b * 9, 0.2 + ph * 3.6, -2 + s.c * 2.6, i % 2 ? [0, 1, 0.52] : [1, 0.72, 0.05], 0.35 * Math.sin(Math.PI * ph), 0.004 + 0.006 * s.e]; }
    else if (set === 'final') { const ph = (t * (0.05 + 0.06 * s.e) + s.a) % 1; o = [A.hip.x - 5 + s.b * 10, ph * 4.5, -2 + s.c * 3, i % 3 ? [1, 0.72, 0.05] : [0, 1, 0.52], 0.5 * Math.sin(Math.PI * ph), 0.006 + 0.01 * s.e]; }
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const bursts = [];
  if (set === 'room' && t >= EV.dinero && t < EV.dinero + 2.5 && J) bursts.push([EV.dinero + 0.3, J.world(J.ha_l).add(V3(0, 0.5, 0.1)), 0.6, [1, 0.45, 0.05], [1, 0.12, 0.15]]);
  if (set === 'hall') {
    for (const [k, sl] of [['g27', KNOCKS()[0].t + 0.5], ['g84', KNOCKS()[1].t + 0.5], ['g99', REJECT_T()]]) if (t >= sl && t < sl + 1.2) bursts.push([sl, V3(GATE_X[k] - 0.1, 1.2, 0.1), 1.0, [1, 0.12, 0.15], [1, 0.72, 0.05]]);
    if (t >= FIST_T() && t < FIST_T() + 1.0) bursts.push([FIST_T(), V3(GATE_X.g99 - 0.1, 1.25, 0.1), 0.6, [1, 0.72, 0.05], [1, 1, 0.8]]);
    if (t >= BURST_T()) bursts.push([BURST_T(), V3(GATE_X.g100 + 0.2, 1.4, 0.2), 3.0, [0, 1, 0.52], [1, 0.72, 0.05]]);
  }
  if (set === 'final' && t >= EV.ganador + 0.15 && t < EV.ganador + 1.6 && J) bursts.push([EV.ganador + 0.15, J.world(J.ha_l).add(J.world(J.ha_r)).multiplyScalar(0.5), 0.9, [1, 0.72, 0.05], [0, 1, 0.52]]);
  if (set === 'final' && t >= EV.final) bursts.push([EV.final, chest.clone(), 3.0, [1, 0.72, 0.05], [0, 1, 0.52]]);
  const g = kin(t);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.1 + s.c * 1.4;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > 0.005) o = [x, y, zz, i % 2 ? b[3] : b[4], 1.2 * (1 - dt / (0.4 + 0.8 * s.d)), (b[2] < 1 ? 0.004 : 0.008) + 0.012 * s.e];
    } else if (i >= 300 && i < 420 && g > 0.02 && A.alpha > 0 && !FLAT[set]) {
      const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
      o = [chest.x + Math.cos(a2) * (0.1 + 0.4 * ph), chest.y - 0.3 + s.c * 0.7 + ph * 0.6, chest.z + 0.1 + Math.sin(a2) * 0.15, i % 3 ? [1, 0.72, 0.05] : [0, 1, 0.52], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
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

// ------------------------------------------------------------------ los pósters a pantalla completa (T6 E02)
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
// el dado 2D: cubo isométrico rojo con la cara de arriba mostrando n puntos
function die2D(x, y, s, rot, n) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const top = [[0, -170], [150, -85], [0, 0], [-150, -85]], left = [[-150, -85], [0, 0], [0, 175], [-150, 90]], right = [[150, -85], [0, 0], [0, 175], [150, 90]];
  const poly = (P, c) => { ctx.fillStyle = c; ctx.beginPath(); P.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.fill(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 10; ctx.lineJoin = 'round'; ctx.stroke(); };
  ctx.fillStyle = 'rgba(8,9,13,0.25)'; ctx.beginPath(); ctx.ellipse(10, 190, 170, 34, 0, 0, 7); ctx.fill();
  poly(top, '#ff4a50'); poly(left, '#d0101a'); poly(right, '#a00810');
  const pip = (u, v, f) => { const P = f === 'top' ? [u * 150 - v * 150, -85 + u * 85 + v * 85 - 85] : null; };
  ctx.fillStyle = PK.cream;
  const T2 = (u, v) => [(u - v) * 150 * 0.5, -85 + (u + v - 1) * 85 * 0.5];
  const spots = { 1: [[0, 0]], 2: [[-0.5, -0.5], [0.5, 0.5]], 3: [[-0.5, -0.5], [0, 0], [0.5, 0.5]], 6: [[-0.5, -0.5], [-0.5, 0], [-0.5, 0.5], [0.5, -0.5], [0.5, 0], [0.5, 0.5]] }[n] || [[0, 0]];
  for (const [u, v] of spots) { const [px, py] = T2(u, v); ctx.beginPath(); ctx.ellipse(px, py, n === 1 ? 34 : 18, n === 1 ? 20 : 11, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(245,240,232,0.85)'; for (const [a, b] of [[-75, 60], [-75, 120]]) { ctx.beginPath(); ctx.ellipse(a, b, 14, 18, 0.5, 0, 7); ctx.fill(); } for (const [a, b] of [[75, 30], [75, 90], [75, 150]]) { ctx.beginPath(); ctx.ellipse(a, b - 20, 14, 18, -0.5, 0, 7); ctx.fill(); }
  ctx.restore();
}
// maceta 2D (vacía: cero esfuerzo, cero resultados)
function pot2D(x, y, s, sprout) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#b8562a'; ctx.beginPath(); ctx.moveTo(-90, -60); ctx.lineTo(90, -60); ctx.lineTo(66, 80); ctx.lineTo(-66, 80); ctx.closePath(); ctx.fill(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 9; ctx.stroke();
  ctx.fillStyle = '#d06a36'; rrect(ctx, -104, -84, 208, 34, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3a2416'; ctx.beginPath(); ctx.ellipse(0, -84, 92, 14, 0, 0, 7); ctx.fill();
  if (sprout > 0) { ctx.strokeStyle = '#6a5a3a'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -86); ctx.quadraticCurveTo(10, -110, -4, -86 - 50 * sprout); ctx.stroke(); }
  ctx.restore();
}
function poster(t, set, fr) {
  ctx.save();
  const pk = (t0, tau = 0.25) => (t >= t0 ? pulse(t, t0, tau) : 0);
  const shk = set === 'dice' ? 3 + 26 * Math.max(pk(0.55, 0.3), pk(EV.suerte + 0.1, 0.25)) : set === 'math' ? 5 + 30 * Math.max(pk(T.MATH + 0.05, 0.35), pk(EV.matematica, 0.3), pk(EV.cero, 0.25), pk(EV.cero2, 0.3)) : set === 'cards' ? 2 + 14 * Math.max(pk(EV.habito, 0.2), pk(EV.fuga, 0.2), pk(EV.habilidad, 0.2)) : 2;
  ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'dice') {
    // ¿«MALA SUERTE»?: el dado gigante rojo cae y queda en 1; el monito culpa al cielo
    fullBg(PK.cream);
    ctx.save(); ctx.globalAlpha = 0.06; ctx.translate(540, 960); ctx.rotate(-0.15); for (let k = -8; k <= 8; k++) txtC('MALA SUERTE · MALA SUERTE', ((k * 300 + t * 50) % 600) - 300, k * 130, 92, PK.coal); ctx.restore();
    const fall = clamp(t / 0.55), land = t >= 0.55, bnc = land ? Math.abs(Math.sin(Math.PI * prog(t, 0.55, 0.85))) * 60 * (1 - prog(t, 0.55, 0.85)) : 0;
    const dy = land ? 690 - bnc : -260 + 950 * fall * fall, rot = land ? 0.04 * Math.sin(t * 2) : 4 * (1 - fall) - 0.2;
    die2D(540, dy, 1.25, rot, land ? 1 : [6, 3, 2][Math.floor(t * 14) % 3]);
    if (t >= EV.suerte + 0.1) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.suerte + 0.1, EV.suerte + 0.22))); stampMark(540, 420, 1.35 * e, -0.06, 1, '«¿MALA SUERTE?»', PK.mag, false, SERIF, 'italic '); }
    // el universo: planeta y estrellas garabateados arriba a la derecha, al que señala
    if (t >= EV.universo) { const e = easeOut(prog(t, EV.universo, EV.universo + 0.2)); ctx.save(); ctx.translate(840, 950); ctx.scale(e, e); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.fillStyle = '#ffd86a'; ctx.beginPath(); ctx.arc(0, 0, 56, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 0, 96, 22, -0.35, 0, 7); ctx.stroke(); for (const [a, b] of [[-120, -70], [90, -100], [-80, 90]]) { ctx.save(); ctx.translate(a, b); ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 9 : 22, q = k * Math.PI / 5; ctx.lineTo(Math.cos(q) * r, Math.sin(q) * r); } ctx.closePath(); ctx.fillStyle = PK.mag; ctx.fill(); ctx.restore(); } ctx.restore(); }
    const p = t < EV.culpa ? mix(breathe(PS.shrug, t, 0.5), PS.stand, 0.2) : breathe(PS.blameSky, t, 0.5), k = 1.7, hip = [235, 1320 - supportDepth(p) / MPU * k];
    const J = fig(hip, k, p, { mood: t >= EV.genio ? 'smug' : t >= EV.culpa ? 'grumpy' : 'unsure', fr }); stickHead(J);
    ctx.fillStyle = PK.coal; ctx.fillRect(150, 1323, 780, 6);
    RESERVED.push([110, 330, 970, 1350]);
  } else if (set === 'math') {
    // Póster Flip #1: verde esmeralda y negro; «mala suerte» tachada → MATEMÁTICA → 0 ESFUERZO = 0 RESULTADOS
    fullBg(PK.green);
    ctx.save(); ctx.globalAlpha = 0.1; ctx.fillStyle = PK.coal; ctx.font = `900 120px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const SY = ['+', '−', '×', '÷', '=', '0', '%', '∑']; for (let i = 0; i < 40; i++) { const r = mulberry32(i * 7 + 3); ctx.fillText(SY[i % 8], r() * W, ((r() * H + t * 30 * (0.5 + r())) % (H + 200)) - 100); } ctx.restore();
    if (t < EV.matematica) {
      ctx.save(); ctx.translate(540, 760); ctx.rotate(-0.03); ctx.font = `italic 700 150px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.coal; ctx.fillText('«mala suerte»', 0, 0);
      const u = easeOut(prog(t, EV.mala3 + 0.2, EV.mala3 + 0.45)); if (u > 0) { ctx.strokeStyle = PK.mag; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-430, -60); ctx.lineTo(-430 + 860 * u, -60 + 120 * u); ctx.stroke(); }
      ctx.restore();
    } else if (t < EV.cero) {
      const e = 1 + 0.6 * (1 - easeOut(prog(t, EV.matematica, EV.matematica + 0.16)));
      ctx.save(); ctx.translate(540, 760); ctx.scale(e, e); ctx.rotate(-0.04); ctx.font = `900 170px ${SANS}`; ctx.letterSpacing = '-8px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 860 / ctx.measureText('MATEMÁTICA.').width); ctx.scale(s2, s2);
      ctx.fillStyle = 'rgba(8,9,13,0.25)'; ctx.fillText('MATEMÁTICA.', 12, 12); ctx.fillStyle = PK.coal; ctx.fillText('MATEMÁTICA.', 0, 0); ctx.letterSpacing = '0px'; ctx.restore();
    } else {
      // la fórmula monumental
      const row = (txt0, txt1, y, t0, zc) => { if (t < t0) return; const e = 1 + 0.6 * (1 - easeOut(prog(t, t0, t0 + 0.14)));
        ctx.save(); ctx.translate(540, y); ctx.scale(e, e); ctx.rotate(-0.02); ctx.fillStyle = PK.coal; rrect(ctx, -420, -110, 840, 220, 26); ctx.fill();
        ctx.fillStyle = zc; ctx.beginPath(); ctx.arc(-300, 0, 84, 0, 7); ctx.fill(); ctx.font = `900 150px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.coal; ctx.fillText('0', -300, 8);
        ctx.font = `900 92px ${SANS}`; ctx.letterSpacing = '-3px'; ctx.textAlign = 'left'; const s3 = Math.min(1, 560 / ctx.measureText(txt1).width); ctx.save(); ctx.translate(-190, 6); ctx.scale(s3, s3); ctx.fillStyle = PK.cream; ctx.fillText(txt1, 0, 0); ctx.restore(); ctx.letterSpacing = '0px';
        if (txt0) { ctx.font = `900 130px ${SANS}`; ctx.fillStyle = PK.coal; ctx.textAlign = 'center'; ctx.fillText(txt0, 0, -170); }
        ctx.restore(); };
      row(null, 'ESFUERZO', 620, EV.cero, PK.green);
      row('=', 'RESULTADOS', 930, EV.cero2, PK.mag);
    }
    // el monito riega una maceta vacía: siembra cero, cosecha cero
    const p = t >= EV.siembras ? breathe(PS.holdOut, t, 0.5) : breathe(PS.stand, t, 0.5), k = 1.5, hip = [700, 1560 - supportDepth(p) / MPU * k];
    const J = fig(hip, k, p, { f: -1, mood: t >= EV.cosechas ? 'hurt' : 'unsure', fr }); stickHead(J);
    pot2D(380, 1465, 1.3, t >= EV.cosechas ? 0.25 * smooth(prog(t, EV.cosechas, EV.cosechas + 0.5)) : 0);
    if (t >= EV.siembras && t < EV.cosechas + 0.3) { ctx.fillStyle = '#6a4a2a'; for (let k2 = 0; k2 < 3; k2++) { const u = ((t - EV.siembras) * 1.4 + k2 * 0.3) % 1; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(lerp(J.ha_r[0], 380, u), lerp(J.ha_r[1], 1355, u) - 60 * Math.sin(Math.PI * u), 7, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
    if (t >= EV.cosechas + 0.3) { ctx.font = `900 120px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.mag; ctx.fillText('?', 380, 1225 + 6 * Math.sin(t * 6)); }
    ctx.fillStyle = PK.coal; ctx.fillRect(170, 1563, 740, 6);
    RESERVED.push([110, 470, 970, 1585]);
  } else if (set === 'cards') {
    // Póster Flip #2: papel crema; 3 CAMBIOS × 30 DÍAS; tres tarjetas que se marcan en verde
    fullBg(PK.cream);
    const e0 = 1 + 0.5 * (1 - easeOut(prog(t, T.CARDS, T.CARDS + 0.15)));
    ctx.save(); ctx.translate(540, 585); ctx.scale(e0, e0); ctx.rotate(-0.025); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 132px ${SANS}`; ctx.letterSpacing = '-5px'; ctx.fillStyle = PK.coal; ctx.fillText('3 CAMBIOS', 0, -40);
    ctx.fillStyle = PK.green; rrect(ctx, -300, 40, 600, 110, 14); ctx.fill(); ctx.font = `900 86px ${SANS}`; ctx.fillStyle = PK.coal; ctx.fillText('× 30 DÍAS', 0, 98); ctx.letterSpacing = '0px';
    ctx.restore();
    const CARDS = [['1', 'HÁBITO', 'que te suba', EV.habito, '↑'], ['2', 'CORTA FUGA', 'de tiempo o dinero', EV.fuga, '✂'], ['3', 'HABILIDAD', 'sin fallar', EV.habilidad, '★']];
    CARDS.forEach(([n, ttl, sub, q, ic], i) => {
      const y = 835 + i * 195, on = t >= q, e = on ? 1 + 0.35 * (1 - easeOut(prog(t, q, q + 0.14))) : 1, x = 640;
      ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.rotate((i - 1) * 0.012);
      if (on) { ctx.fillStyle = 'rgba(8,9,13,0.2)'; rrect(ctx, -292, -78, 600, 172, 20); ctx.fill(); ctx.fillStyle = PK.coal; rrect(ctx, -300, -86, 600, 172, 20); ctx.fill(); }
      else { ctx.strokeStyle = 'rgba(8,9,13,0.3)'; ctx.lineWidth = 6; ctx.setLineDash([16, 12]); rrect(ctx, -300, -86, 600, 172, 20); ctx.stroke(); ctx.setLineDash([]); }
      ctx.fillStyle = on ? PK.green : 'rgba(8,9,13,0.12)'; rrect(ctx, -284, -64, 128, 128, 18); ctx.fill();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 84px ${SANS}`; ctx.fillStyle = on ? PK.coal : 'rgba(8,9,13,0.35)'; ctx.fillText(`[${n}]`, -220, 6);
      ctx.textAlign = 'left'; ctx.font = `900 64px ${SANS}`; ctx.letterSpacing = '-2px'; const s4 = Math.min(1, 340 / ctx.measureText(ttl).width); ctx.save(); ctx.translate(-136, -12); ctx.scale(s4, s4); ctx.fillStyle = on ? PK.cream : 'rgba(8,9,13,0.3)'; ctx.fillText(ttl, 0, 0); ctx.restore(); ctx.letterSpacing = '0px';
      ctx.font = `italic 700 40px ${SERIF}`; ctx.fillStyle = on ? PK.green : 'rgba(8,9,13,0.25)'; ctx.fillText(sub, -136, 48);
      if (on) { const u = easeOut(prog(t, q + 0.1, q + 0.3)); ctx.strokeStyle = PK.green; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(220, 4); ctx.lineTo(220 + 22 * Math.min(1, u * 2), 4 + 26 * Math.min(1, u * 2)); if (u > 0.5) ctx.lineTo(242 + 40 * (u - 0.5) * 2, 30 - 66 * (u - 0.5) * 2); ctx.stroke(); }
      ctx.restore();
    });
    // la tira de 30 días que se llena
    const filled = Math.floor(30 * smooth(prog(t, EV.dias, T.FINAL - 0.3)));
    for (let d = 0; d < 30; d++) { const x = 140 + (d % 15) * 54, y = 1430 + Math.floor(d / 15) * 54; ctx.fillStyle = d < filled ? (d % 2 ? PK.green : '#00A85A') : 'rgba(8,9,13,0.1)'; rrect(ctx, x, y, 44, 44, 8); ctx.fill(); }
    // el monito señala las tarjetas
    const p = breathe(PS.point, t, 0.5), k = 1.25, hip = [190, 1390 - supportDepth(p) / MPU * k];
    const J = fig(hip, k, p, { mood: 'fierce', fr }); stickHead(J);
    RESERVED.push([110, 400, 970, 1500]);
  }
  ctx.restore();
  grain(1);
}
// overlays sobre el 3D: quejas de los amigos, sello «EXCUSAS», contador 10,000 INTENTOS, RECHAZADO en cada portazo, ¡10,000 INTENTOS! con la puerta #100
function overlays(t, set, fr, A) {
  if (set === 'room') {
    const zn = roomZone(t);
    if (zn === 'table' && t >= EV.amigos - 0.1 && PL[3].m.visible) {
      const out = [];
      FRIEND_POS.forEach(([x, zz], i) => { const q = EV.amigos + 0.45 * i; if (t < q) return; const p = S(V3(x, 1.65, zz)); if (p[2] >= 1) return; const e = 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12))), txt = ['#@%!', '¡UFF!', 'ME TIENEN HARTO', 'NADIE ME AYUDA'][(Math.floor(t * 1.2) + i) % 4];
        ctx.font = `900 46px ${SANS}`; const w = ctx.measureText(txt).width + 50; p[0] = clamp(p[0], SAFE.left + w / 2 + 10, W - SAFE.right - w / 2 - 10); ctx.save(); ctx.translate(p[0], p[1] - 80); ctx.scale(e, e); ctx.fillStyle = PK.cream; rrect(ctx, -w / 2, -48, w, 92, 22); ctx.fill(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-14, 42); ctx.lineTo(i ? 18 : -30, 80); ctx.lineTo(14, 42); ctx.fillStyle = PK.cream; ctx.fill(); ctx.fillStyle = PK.mag; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 2); ctx.restore();
        out.push([p[0] - w / 2, p[1] - 140, p[0] + w / 2, p[1] - 20]); });
      return out.length ? [Math.min(...out.map((o) => o[0])), Math.min(...out.map((o) => o[1])), Math.max(...out.map((o) => o[2])), Math.max(...out.map((o) => o[3]))] : null;
    }
    if (zn === 'sunday' && t >= EV.domingo) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.domingo, EV.domingo + 0.12))); stampMark(540, 560, 1.2 * e, -0.08, 1, '«EXCUSAS»', PK.mag, false, SERIF, 'italic '); return [170, 470, 910, 650]; }
    return null;
  }
  if (set === 'hall') {
    if (t >= EV.diezmil && t < 41.7) {
      const u = easeOut(prog(t, EV.diezmil, EV.diezmil + 0.7)), n = Math.round(10000 * u), e = 1 + 0.4 * (1 - easeOut(prog(t, EV.diezmil, EV.diezmil + 0.12)));
      ctx.save(); ctx.translate(540, 560); ctx.scale(e, e); ctx.fillStyle = 'rgba(8,9,13,0.85)'; rrect(ctx, -380, -120, 760, 240, 26); ctx.fill(); ctx.strokeStyle = PK.gold; ctx.lineWidth = 6; rrect(ctx, -366, -106, 732, 212, 20); ctx.stroke();
      txtC(n.toLocaleString('en-US'), 0, -22, 130, PK.gold, 900, '-3px'); txtC('INTENTOS', 0, 72, 58, PK.cream, 900, '6px'); ctx.restore();
      return [150, 430, 930, 690];
    }
    for (const sl of [KNOCKS()[0].t + 0.5, KNOCKS()[1].t + 0.5, REJECT_T()]) if (t >= sl && t < sl + 0.9) { const e = 1 + 0.9 * (1 - easeOut(prog(t, sl, sl + 0.12))); stampMark(540, 560, 1.15 * e, -0.07, 1 - prog(t, sl + 0.7, sl + 0.9), 'RECHAZADO', PK.mag, true); return [170, 470, 910, 650]; }
    if (t >= BURST_T() + 0.1) { const q = BURST_T() + 0.1, e = 1 + 0.6 * (1 - easeOut(prog(t, q, q + 0.15)));
      ctx.save(); ctx.translate(540, 520); ctx.scale(e, e); ctx.rotate(-0.03); ctx.font = `900 120px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s5 = Math.min(1, 840 / ctx.measureText('¡10,000 INTENTOS!').width); ctx.scale(s5, s5);
      ctx.fillStyle = 'rgba(8,9,13,0.6)'; ctx.fillText('¡10,000 INTENTOS!', 8, 8); ctx.fillStyle = PK.gold; ctx.fillText('¡10,000 INTENTOS!', 0, 0); ctx.letterSpacing = '0px'; ctx.restore();
      return [110, 440, 970, 600]; }
    return null;
  }
  if (set === 'final' && t >= FINAL_TITLE_T()) return [110, 200, 970, 600];
  return null;
}
const FINAL_TITLE_T = () => EV.suerte7 + 0.55;
function drawFinger(tp, t) { }
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { dice: 'cream', math: 'green', cards: 'cream' };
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
  if (bg === 'cream') return { base: PK.coal, mag: PK.mag, cyan: PK.violet, fire: PK.coal, hl: true, serif: PK.mag, shadow: null };
  if (bg === 'green') return { base: PK.coal, mag: PK.mag, cyan: PK.cream, fire: PK.cream, serif: PK.coal, shadow: null };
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
  const one = !P.serif && P.words.length === 1, size = P.serif ? 96 : one ? (/CONVIÉRTETE|PRACTIQUES|REPETIDOS|SÍGUEME|MALDICIÓN|AGUANTÓ|GANADOR|DIARIO/.test(b.text) ? 160 : 190) : 118;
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
  const sh = shotAt(t).i, prefs = set === 'final' ? ['bottom', 'low', 'top'] : set === 'hall' || set === 'room' ? ['bottom', 'top', 'low'] : set === 'bill' ? ['top', 'bottom', 'upper'] : set === 'dice' ? ['bottom', 'low', 'top'] : set === 'cards' ? ['top', 'bottom'] : FLAT[set] ? (idx % 2 ? ['bottom', 'top'] : ['top', 'bottom']) : sh % 2 ? ['bottom', 'top', 'low', 'upper'] : ['top', 'bottom', 'upper', 'low'];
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
  const s = Math.min(1, 830 / ctx.measureText('3 CAMBIOS · 30 DÍAS').width); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillText('3 CAMBIOS · 30 DÍAS', 8, 8); ctx.fillStyle = PK.cream; ctx.fillText('3 CAMBIOS · 30 DÍAS', 0, 0);
  ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 500); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.green; ctx.fillRect(-415, -72, 830, 144);
  ctx.font = `900 110px ${SANS}`; ctx.letterSpacing = '-1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 790 / ctx.measureText('SÉ TU PROPIA SUERTE').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.coal; ctx.fillText('SÉ TU PROPIA SUERTE', 0, 6);
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { room: '#fff4ea', bill: '#eefff4', hall: '#f0fff6', final: '#fff6ea' };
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
    const A = heroAt(shotAt(tq).i === shotAt(t).i ? tq : t, set);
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
    if (set === 'room' && (roomZone(t) === 'sofa' || roomZone(t) === 'sunday' || roomZone(t) === 'monday')) { const p = S(TV_SCR.position); if (p[2] < 1) hl.push([p[0], p[1], 520, '74,168,255', 0.25 + 0.05 * Math.sin(t * 9)]); }
    if (set === 'room' && roomZone(t) === 'bar') { const p = S(V3(BAR_X + 0.2, 3.05, WALL_Z)); if (p[2] < 1) hl.push([p[0], p[1], 520, '255,183,3', 0.25]); }
    if (set === 'bill') { const p = S(V3(BILL_X + 1.6, 2.1, -1.3)); if (p[2] < 1) hl.push([p[0], p[1], 700, '0,255,133', 0.22 + 0.15 * (t >= EV.factura && t < EV.repetidos_e ? Math.abs(Math.sin(t * 18)) : 0)]); if (t >= EV.repetidos) { const q = S(V3(REG_P.x, REG_P.y - 0.3, REG_P.z + 0.35)); if (q[2] < 1) hl.push([q[0], q[1], 420, '255,30,39', 0.3 * (1 - (t >= EV.sil[0] ? 0.5 : 0))]); } }
    if (set === 'hall') for (const G of GATES) { const o = G.behind.material.opacity; if (o > 0.02) { const p = S(V3(G.x + 0.2, 1.3, 0.2)); if (p[2] < 1) hl.push([p[0], p[1], G.key === 'g100' ? 1100 : 600, G.key === 'g100' ? '0,255,133' : '255,30,39', (G.key === 'g100' ? 0.55 : 0.35) * o]); } }
    if (set === 'final') { const p = S(V3(KIOSK_X, 1.6, -1.2)); if (p[2] < 1) hl.push([p[0], p[1], 520, '255,183,3', 0.28 + 0.3 * (t >= EV.ganador + 0.15 ? pulse(t, EV.ganador + 0.15, 0.6) : 0)]); }
    for (const h of hl) halo(...h);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set] || '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    vignette(0.55);
    grain(0.35);
  }
  // destellos: flash crema de 3 cuadros con la primera llamarada; flash lima en la onda expansiva
  for (const [tt, c] of [[T.MATH, '0,255,133'], [EV.drop, '255,30,39'], [BURST_T(), '0,255,133'], [T.CARDS, '245,240,232'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr, null); if (o) RESERVED.push(o); }
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return null; };
  const bdg = (txt, rot, cr, t0, sc = 1) => { const y = bY(60); if (y) RESERVED.push(badge(txt, 540, y, rot, cr, t0, t, fr, sc)); };
  if (set === 'room' && roomZone(t) === 'bar' && t >= EV.tienes) bdg('[ SALDO: -$$$ ]', -0.03, true, EV.tienes, 0.9);
  if (set === 'hall' && t >= EV.cerradas && t < 33.2) bdg('[ PUERTAS: CERRADAS ]', 0.02, true, EV.cerradas, 0.85);
  if (set === 'hall' && t >= EV.flojos && t < EV.diezmil) bdg('[ FLOJOS: 0 INTENTOS ]', -0.02, true, EV.flojos, 0.85);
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
