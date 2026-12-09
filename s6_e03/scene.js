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

// ------------------------------------------------------------------ paleta T6 E03 (negro carbón, naranja eléctrico, azul eléctrico, amarillo neón, papel crema + oro kintsugi)
// claves de color del póster: mag = naranja eléctrico, cyan = azul eléctrico, fire = amarillo neón, gold = oro kintsugi
const PK = { coal: '#08090E', mag: '#FF5E00', fire: '#FFE600', cyan: '#2563EB', violet: '#1A3FA8', cream: '#F5F0E8', gold: '#FFB703', yellow: '#FFE600', red: '#FF5E00', green: '#2563EB', orange: '#FF5E00', blue: '#2563EB' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const MIND_X = 0, VINYL_X = 80, SHOWER_X = 140, INTERRO_X = 200, CRATER_X = 260;
const neonM = (c, o = 1) => new THREE.MeshBasicMaterial({ color: col(c), transparent: o < 1, opacity: o, toneMapped: false });
const flatTex = (draw, w, h) => { const [c, g] = canvas(w, h); draw(g, w, h); return cvTex(c); };
const W_FONT = '"DejaVu Sans", sans-serif';

// ------------------------------------------------------------------ 3a. la cabeza-laberinto: sala azul eléctrico, muros del laberinto en anillos, flechas y signos ? que giran; al fondo, el marco de luz hacia el horizonte
const FRAME_X = MIND_X + 8.0;
const MIND_G = new THREE.Group(); scene.add(MIND_G);
const SPIN = new THREE.Group(); MIND_G.add(SPIN);           // flechas y ? que orbitan alrededor del héroe
let FRAME_GLOW = null, FRAME_PLANE = null, HORIZON = null;
{
  const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 64), stdM('#ffffff', { map: tiled(T_STONE, 10, 10), color: col('#14244a'), roughness: 0.25, metalness: 0.5 })); floor.rotation.x = -Math.PI / 2; floor.position.set(MIND_X, 0, 0); MIND_G.add(floor);
  // los anillos del laberinto: muros bajos con huecos y canto azul neón
  const wallM = stdM('#1c2c5c', { roughness: 0.5, metalness: 0.2 }), edgeM = neonM('#4d8bff');
  [[2.7, 0.3], [3.9, 1.9], [5.1, 3.6]].forEach(([R, gap0], ri) => {
    const n = 26 + ri * 8;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + gap0; if (k % 7 === 0 || (ri === 0 && k > n * 0.38 && k < n * 0.62)) continue;
      const g = new THREE.Group(); g.position.set(MIND_X + Math.cos(a) * R, 0, Math.sin(a) * R); g.rotation.y = -a; MIND_G.add(g);
      const w = (2 * Math.PI * R) / n * 1.02, h = 0.9 + 0.35 * ri;
      box(g, wallM, -0.12, 0.12, 0, h, -w / 2, w / 2); box(g, edgeM, -0.13, 0.13, h, h + 0.035, -w / 2, w / 2);
    }
  });
  // la pared del fondo (dentro de la cabeza): oscura, con líneas neón azules y naranjas
  const back = stdM('#ffffff', { map: tiled(T_WALL, 10, 2), color: col('#0e1630') });
  box(MIND_G, back, MIND_X - 16, FRAME_X - 0.15, 0, 7, -7.2, -7.0);
  for (let k = 0; k < 6; k++) box(MIND_G, neonM(k % 2 ? '#FF5E00' : '#2563EB', 0.9), MIND_X - 15, FRAME_X - 0.2, 1.2 + k * 0.95, 1.24 + k * 0.95, -6.98, -6.95);
  for (const x of [-9, -4, 1, 5]) glowSprite(MIND_G, MIND_X + x, 4.4, -6.6, 5, '#2563EB', 0.25);
  // flechas y ? flotando: planos con textura que miran a cámara (sprites)
  const arrT = labelTex([{ t: '➜', size: 210, y: 190, c: '#4d8bff', shadow: '#2563EB', blur: 26 }], 280, 280, { bg: 'rgba(0,0,0,0)' });
  const arrO = labelTex([{ t: '➜', size: 210, y: 190, c: '#FF5E00', shadow: '#FF5E00', blur: 26 }], 280, 280, { bg: 'rgba(0,0,0,0)' });
  const qT = labelTex([{ t: '?', size: 230, y: 200, c: '#FFE600', shadow: '#FF5E00', blur: 24 }], 280, 280, { bg: 'rgba(0,0,0,0)' });
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2, R = 1.5 + (k % 3) * 0.45, y = 0.7 + ((k * 7) % 5) * 0.42;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: k % 3 === 2 ? qT : k % 2 ? arrO : arrT, transparent: true, depthWrite: false, toneMapped: false }));
    s.position.set(Math.cos(a) * R, y, Math.sin(a) * R); s.scale.setScalar(k % 3 === 2 ? 0.55 : 0.48); s.material.rotation = -a + (k % 2 ? Math.PI : 0); s.userData = { a, R, y, k };
    SPIN.add(s);
  }
  SPIN.position.set(MIND_X, 0, 0);
  // el marco de luz: un portal crema/amarillo en el muro que separa la cabeza de la realidad
  const frM = neonM('#FFF4C8'), wall2 = stdM('#ffffff', { map: tiled(T_WALL, 4, 2), color: col('#0e1630') });
  box(MIND_G, wall2, FRAME_X - 0.15, FRAME_X + 0.15, 0, 7, -7.2, -0.75);
  box(MIND_G, wall2, FRAME_X - 0.15, FRAME_X + 0.15, 2.7, 7, -0.75, 0.75);
  box(MIND_G, wall2, FRAME_X - 0.15, FRAME_X + 0.15, 0, 7, 0.75, 1.1);
  for (const z of [-0.75, 0.75]) box(MIND_G, frM, FRAME_X - 0.18, FRAME_X + 0.18, 0, 2.72, z - 0.06, z + 0.06);
  box(MIND_G, frM, FRAME_X - 0.18, FRAME_X + 0.18, 2.66, 2.78, -0.81, 0.81);
  FRAME_PLANE = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.66), new THREE.MeshBasicMaterial({ color: col('#fff2c0'), transparent: true, opacity: 0.0, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }));
  FRAME_PLANE.rotation.y = Math.PI / 2; FRAME_PLANE.position.set(FRAME_X, 1.33, 0); MIND_G.add(FRAME_PLANE);
  FRAME_GLOW = glowSprite(MIND_G, FRAME_X, 1.4, 0.3, 6, '#FFE600', 0.4);
  // el horizonte: suelo cálido, camino, colinas y el sol que sale (más allá del marco)
  HORIZON = new THREE.Group(); MIND_G.add(HORIZON);
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), stdM('#ffffff', { map: tiled(T_STONE, 20, 15), color: col('#e8b47a'), roughness: 0.8 })); gnd.rotation.x = -Math.PI / 2; gnd.position.set(FRAME_X + 40, 0.002, -20); HORIZON.add(gnd);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(60, 1.6), stdM('#f5f0e8', { roughness: 0.6, emissive: col('#ffd8a0'), emissiveIntensity: 0.25 })); road.rotation.x = -Math.PI / 2; road.position.set(FRAME_X + 30, 0.006, 0); HORIZON.add(road);
  for (let k = 0; k < 14; k++) box(HORIZON, neonM('#FFE600'), FRAME_X + 1 + k * 2.2, FRAME_X + 1.9 + k * 2.2, 0.008, 0.012, -0.04, 0.04);
  for (let k = 0; k < 7; k++) { const hill = new THREE.Mesh(new THREE.SphereGeometry(6 + (k % 3) * 3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), stdM(k % 2 ? '#c87a4a' : '#e09a5a', { roughness: 0.9 })); hill.scale.y = 0.35; hill.position.set(FRAME_X + 6 + k * 7, 0, -26 - (k % 2) * 6); HORIZON.add(hill); }
  const sun = new THREE.Mesh(new THREE.CircleGeometry(4.5, 48), neonM('#FFE9A0')); sun.position.set(FRAME_X + 20, 4.5, -40); HORIZON.add(sun);
  glowSprite(HORIZON, FRAME_X + 20, 4.5, -39, 26, '#FFB703', 0.55);
  for (let k = 0; k < 10; k++) { const x = FRAME_X + 2 + k * 3.2, s = k % 2 ? 1 : -1; cyl(HORIZON, stdM('#5a3a24'), x, 0, 1.1, -2.6 - (k % 3), 0.07, 0.05, 8); const crown = new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 10), stdM(k % 2 ? '#3a8a4a' : '#5aa84a', { roughness: 0.8 })); crown.position.set(x, 1.5, -2.6 - (k % 3)); HORIZON.add(crown); }
}
const mindKey = new THREE.SpotLight(col('#c8d8ff'), 0, 20, 0.6, 0.5, 1.2); mindKey.position.set(MIND_X + 1.5, 6, 4); mindKey.target.position.set(MIND_X, 1, 0); MIND_G.add(mindKey, mindKey.target);
const mindB = plight(MIND_G, '#2563EB', 0, 12, MIND_X - 2, 2.5, 2), mindO = plight(MIND_G, '#FF5E00', 0, 10, MIND_X + 2.5, 1.5, -2), mindSun = plight(MIND_G, '#ffd8a0', 0, 30, FRAME_X + 4, 4, 3, 1.0);

// ------------------------------------------------------------------ 3b. el disco rayado dentro de la cabeza: tocadiscos gigante, vinilo que gira, brazo con aguja, bocinas y cables
const VINYL_G = new THREE.Group(); scene.add(VINYL_G);
const REC_R = 3.0, REC_Y = 0.42;
let RECORD = null, TONEARM = null, NEEDLE_P = null;
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 16), stdM('#ffffff', { map: tiled(T_STONE, 12, 6), color: col('#120c1c'), roughness: 0.3, metalness: 0.4 })); floor.rotation.x = -Math.PI / 2; floor.position.set(VINYL_X, 0, -2); VINYL_G.add(floor);
  // la base del tocadiscos: madera oscura y metal
  box(VINYL_G, stdM('#ffffff', { map: tiled(T_WOOD, 3, 1), color: col('#3a2418'), roughness: 0.5 }), VINYL_X - 3.6, VINYL_X + 5.2, 0, 0.24, -3.6, 3.4);
  box(VINYL_G, metalM, VINYL_X - 3.6, VINYL_X + 5.2, 0.24, 0.27, -3.6, 3.4);
  cyl(VINYL_G, stdM('#1a1a20', { metalness: 0.7, roughness: 0.3 }), VINYL_X, 0.27, REC_Y - 0.02, 0, REC_R + 0.12, REC_R + 0.12, 64);
  // el vinilo: surcos, brillo, etiqueta naranja «MIEDO» y la raya
  const recTex = flatTex((g, w, h) => {
    g.fillStyle = '#0c0c10'; g.fillRect(0, 0, w, h); const c = w / 2;
    for (let r = 120; r < c - 6; r += 3) { g.strokeStyle = `rgba(${r % 9 ? '60,60,70' : '110,110,130'},0.55)`; g.lineWidth = 1.2; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
    const sh = g.createLinearGradient(0, 0, w, h); sh.addColorStop(0.35, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(160,190,255,0.16)'); sh.addColorStop(0.65, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.beginPath(); g.arc(c, c, c - 4, 0, 7); g.fill();
    g.fillStyle = '#FF5E00'; g.beginPath(); g.arc(c, c, 120, 0, 7); g.fill(); g.fillStyle = '#08090E'; g.font = `900 52px ${W_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MIEDO', c, c - 40); g.font = `700 26px ${W_FONT}`; g.fillText('LADO B · 33 RPM', c, c + 40);
    g.beginPath(); g.arc(c, c, 12, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,230,0,0.9)'; g.lineWidth = 5; g.beginPath(); g.moveTo(c + 160, c - 30); g.lineTo(c + 470, c - 120); g.stroke();
  }, 1024, 1024);
  RECORD = new THREE.Mesh(new THREE.CircleGeometry(REC_R, 96), new THREE.MeshStandardMaterial({ map: recTex, roughness: 0.25, metalness: 0.3 })); RECORD.rotation.x = -Math.PI / 2; RECORD.position.set(VINYL_X, REC_Y, 0); VINYL_G.add(RECORD);
  cyl(VINYL_G, metalM, VINYL_X, REC_Y, REC_Y + 0.12, 0, 0.05, 0.05, 12);
  // el brazo: pivote, varilla y cabezal con la aguja sobre el surco
  const piv = V3(VINYL_X + 4.2, REC_Y + 0.35, -2.6);
  cyl(VINYL_G, metalM, piv.x, 0.27, piv.y + 0.1, piv.z, 0.28, 0.22, 24);
  TONEARM = new THREE.Group(); TONEARM.position.copy(piv); VINYL_G.add(TONEARM);
  const armM = stdM('#c8ccd8', { metalness: 0.9, roughness: 0.2 });
  rod(TONEARM, armM, V3(0, 0, 0), V3(-2.6, -0.12, 2.2), 0.055, 12);
  box(TONEARM, stdM('#b8bccb', { metalness: 0.9, roughness: 0.2 }), -2.85, -2.45, -0.2, -0.08, 2.05, 2.45); box(TONEARM, neonM('#FF5E00'), -2.86, -2.44, -0.14, -0.11, 2.04, 2.46); glowSprite(TONEARM, -2.66, -0.31, 2.3, 0.35, '#FFE600', 0.9);
  box(TONEARM, armM, 0.05, 0.6, -0.12, 0.12, -0.3, 0.3);
  NEEDLE_P = V3(-2.66, -0.32, 2.3);
  rod(TONEARM, neonM('#FFE600'), V3(-2.66, -0.2, 2.3), NEEDLE_P, 0.012, 6);
  // bocinas apiladas, cables y luces de escenario dentro del cráneo
  for (const [x, z, s] of [[-6.2, -3.4, 1.4], [7.4, -3.2, 1.6], [-7.6, -1.2, 1.0]]) {
    box(VINYL_G, stdM('#15151c', { roughness: 0.6 }), VINYL_X + x - 0.7 * s, VINYL_X + x + 0.7 * s, 0, 2.2 * s, z - 0.6, z + 0.6);
    for (const [y, r] of [[0.65, 0.42], [1.6, 0.28]]) { const sp = new THREE.Mesh(new THREE.CircleGeometry(r * s, 32), stdM('#2a2a34', { metalness: 0.5, roughness: 0.3 })); sp.position.set(VINYL_X + x, y * s, z + 0.61); VINYL_G.add(sp); const rg = new THREE.Mesh(new THREE.RingGeometry(r * s, r * s + 0.05, 32), neonM(x < 0 ? '#FF5E00' : '#2563EB')); rg.position.set(VINYL_X + x, y * s, z + 0.615); VINYL_G.add(rg); }
  }
  for (let k = 0; k < 5; k++) rod(VINYL_G, stdM('#0a0a0e'), V3(VINYL_X - 6 + k * 3, 0.02, -3.2), V3(VINYL_X - 4.5 + k * 2.6, 0.02, -1.2 - (k % 2)), 0.04, 6);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(16, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), stdM('#1a1028', { side: THREE.BackSide, roughness: 0.9 })); dome.position.set(VINYL_X, 0, -2); VINYL_G.add(dome);
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; box(VINYL_G, neonM(k % 2 ? '#FF5E00' : '#2563EB', 0.7), VINYL_X + Math.cos(a) * 9 - 0.03, VINYL_X + Math.cos(a) * 9 + 0.03, 0, 6, -2 + Math.sin(a) * 9 - 0.03, -2 + Math.sin(a) * 9 + 0.03); }
  glowSprite(VINYL_G, VINYL_X, 3, -5, 10, '#FF5E00', 0.18);
}
const vinKey = new THREE.SpotLight(col('#ffe0c0'), 0, 18, 0.55, 0.5, 1.2); vinKey.position.set(VINYL_X + 1, 7, 3); vinKey.target.position.set(VINYL_X, REC_Y, 0); VINYL_G.add(vinKey, vinKey.target);
const vinO = plight(VINYL_G, '#FF5E00', 0, 12, VINYL_X - 3, 2.5, 2), vinB = plight(VINYL_G, '#2563EB', 0, 12, VINYL_X + 3.5, 2.2, 1.5);

// ------------------------------------------------------------------ 3c. la ducha de las guerras imaginarias: azulejos, mampara, regadera, vapor, toallero, espejo empañado y el odómetro AVANCE REAL
const SHOWER_G = new THREE.Group(); scene.add(SHOWER_G);
let ODO = null;
{
  const tileTex = flatTex((g, w, h) => { g.fillStyle = '#c8d4e4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a9ab4'; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); } }, 256, 256);
  tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping; tileTex.repeat.set(5, 3);
  const tileM = stdM('#ffffff', { map: tileTex, roughness: 0.2, metalness: 0.1 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), stdM('#ffffff', { map: tileTex, color: col('#7a8aa8'), roughness: 0.15, metalness: 0.2 })); fl.rotation.x = -Math.PI / 2; fl.position.set(SHOWER_X, 0, -1); SHOWER_G.add(fl);
  box(SHOWER_G, tileM, SHOWER_X - 5, SHOWER_X + 5, 0, 3.4, -2.6, -2.4);
  box(SHOWER_G, tileM, SHOWER_X - 2.6, SHOWER_X - 2.4, 0, 3.4, -2.4, 0.6);
  box(SHOWER_G, stdM('#e8eef6', { roughness: 0.3 }), SHOWER_X - 2.4, SHOWER_X + 2.2, 0, 0.12, -2.4, 0.4);       // plato de ducha
  // la regadera: tubo cromado y cabezal grande
  const chrome = stdM('#d8e0ec', { metalness: 0.95, roughness: 0.12 });
  rod(SHOWER_G, chrome, V3(SHOWER_X - 0.3, 1.0, -2.38), V3(SHOWER_X - 0.3, 2.7, -2.38), 0.03, 10);
  rod(SHOWER_G, chrome, V3(SHOWER_X - 0.3, 2.7, -2.38), V3(SHOWER_X - 0.3, 2.75, -1.7), 0.03, 10);
  cyl(SHOWER_G, chrome, SHOWER_X - 0.3, 2.62, 2.7, -1.7, 0.24, 0.12, 24);
  for (const x of [-0.5, -0.1]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), chrome); k.position.set(SHOWER_X + x, 1.1, -2.36); SHOWER_G.add(k); }
  // la mampara de vidrio con el canto cromado
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.2), new THREE.MeshStandardMaterial({ color: col('#bcd8ff'), transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide }));
  glass.position.set(SHOWER_X + 2.2, 1.22, -1.4); glass.rotation.y = Math.PI / 2; SHOWER_G.add(glass);
  box(SHOWER_G, chrome, SHOWER_X + 2.18, SHOWER_X + 2.22, 0.12, 2.32, -0.62, -0.58);
  // toallero con toalla naranja, repisa con botes, espejo empañado
  box(SHOWER_G, chrome, SHOWER_X + 2.8, SHOWER_X + 4.2, 1.5, 1.53, -2.38, -2.34);
  box(SHOWER_G, stdM('#FF5E00', { roughness: 0.9 }), SHOWER_X + 3.0, SHOWER_X + 3.7, 0.9, 1.52, -2.36, -2.3);
  box(SHOWER_G, chrome, SHOWER_X - 1.9, SHOWER_X - 1.1, 1.4, 1.43, -2.4, -2.22);
  [['#2563EB', 0.22], ['#FFE600', 0.18], ['#F5F0E8', 0.26]].forEach(([c, h], i) => cyl(SHOWER_G, stdM(c, { roughness: 0.4 }), SHOWER_X - 1.75 + i * 0.25, 1.43, 1.43 + h, -2.31, 0.06, 0.06, 12));
  const mir = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), stdM('#a8b8cc', { metalness: 0.6, roughness: 0.55, emissive: col('#405068'), emissiveIntensity: 0.3 })); mir.position.set(SHOWER_X + 3.5, 2.3, -2.37); SHOWER_G.add(mir);
  // el odómetro en la pared: AVANCE REAL 0.0 mm
  ODO = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), new THREE.MeshBasicMaterial({ map: ledTex([['AVANCE REAL', 512, 100, 80], ['0.0 mm', 512, 270, 170]], 1024, 384, '255,94,0'), toneMapped: false }));
  ODO.position.set(SHOWER_X + 0.9, 2.55, -2.36); SHOWER_G.add(ODO); box(SHOWER_G, stdM('#15151c'), SHOWER_X + 0.1, SHOWER_X + 1.7, 2.26, 2.84, -2.4, -2.37);
  glowSprite(SHOWER_G, SHOWER_X + 0.9, 2.55, -2.2, 1.8, '#FF5E00', 0.25);
  // la puerta del baño y el lavabo fuera de la ducha
  box(SHOWER_G, stdM('#e8eef6', { roughness: 0.25 }), SHOWER_X + 2.9, SHOWER_X + 4.1, 0.8, 0.95, -2.4, -1.85);
  cyl(SHOWER_G, stdM('#d8dde8'), SHOWER_X + 3.5, 0, 0.8, -2.2, 0.12, 0.16, 16);
}
const showKey = new THREE.SpotLight(col('#e0ecff'), 0, 14, 0.7, 0.6, 1.2); showKey.position.set(SHOWER_X, 3.3, 1.5); showKey.target.position.set(SHOWER_X, 1, -1); SHOWER_G.add(showKey, showKey.target);
const showB = plight(SHOWER_G, '#2563EB', 0, 8, SHOWER_X - 1.5, 2.4, 0.4), showO = plight(SHOWER_G, '#FF5E00', 0, 6, SHOWER_X + 1.4, 1.2, 0.8);

// ------------------------------------------------------------------ 3d. el interrogatorio: cuarto de concreto, mesa de metal, silla, lámpara que se balancea, espejo-ventana y el calendario de TRES SEMANAS
const INTERRO_G = new THREE.Group(); scene.add(INTERRO_G);
const ITABLE_X = INTERRO_X + 0.7;
let LAMP = null, CAL3 = null, CAL3_TEX = null;
const CAL3_C = canvas(1024, 768);
function drawCal3(n) {
  const [c, g] = CAL3_C; g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, 1024, 768);
  g.fillStyle = '#08090E'; g.fillRect(0, 0, 1024, 140); g.fillStyle = '#FFE600'; g.font = `900 84px ${W_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('3 SEMANAS', 512, 74);
  for (let d = 0; d < 21; d++) {
    const x = 40 + (d % 7) * 136, y = 170 + Math.floor(d / 7) * 196;
    g.strokeStyle = '#08090E'; g.lineWidth = 4; g.strokeRect(x, y, 128, 180); g.fillStyle = '#08090E'; g.font = `700 40px ${W_FONT}`; g.textAlign = 'left'; g.fillText(String(d + 1), x + 12, y + 34);
    if (d < n) { g.strokeStyle = '#FF5E00'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 18, y + 54); g.lineTo(x + 110, y + 160); g.moveTo(x + 110, y + 54); g.lineTo(x + 18, y + 160); g.stroke(); }
  }
  if (CAL3_TEX) CAL3_TEX.needsUpdate = true;
}
{
  const conc = stdM('#ffffff', { map: tiled(T_WALL, 6, 2), color: col('#3a4050'), roughness: 0.85 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), stdM('#ffffff', { map: tiled(T_STONE, 7, 4), color: col('#2a2c34'), roughness: 0.6 })); fl.rotation.x = -Math.PI / 2; fl.position.set(INTERRO_X, 0, -1); INTERRO_G.add(fl);
  box(INTERRO_G, conc, INTERRO_X - 7, INTERRO_X + 7, 0, 4, -3.2, -3.0);
  // espejo-ventana oscuro con reflejo azul
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.4), stdM('#0a1020', { metalness: 0.9, roughness: 0.1, emissive: col('#0c1a3a'), emissiveIntensity: 0.6 })); mirror.position.set(INTERRO_X - 2.2, 1.9, -2.98); INTERRO_G.add(mirror);
  box(INTERRO_G, metalM, INTERRO_X - 3.75, INTERRO_X - 0.65, 1.15, 1.2, -3.0, -2.9);
  // el calendario de tres semanas
  drawCal3(0); CAL3_TEX = cvTex(CAL3_C[0]);
  CAL3 = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.275), stdM('#ffffff', { map: CAL3_TEX, roughness: 0.8, emissive: col('#ffffff'), emissiveMap: CAL3_TEX, emissiveIntensity: 0.25 })); CAL3.position.set(INTERRO_X + 2.4, 2.0, -2.98); INTERRO_G.add(CAL3);
  // mesa de metal y dos sillas
  box(INTERRO_G, stdM('#6a7080', { metalness: 0.7, roughness: 0.35 }), ITABLE_X - 0.8, ITABLE_X + 0.8, 0.72, 0.77, -1.25, -0.35);
  for (const [x, z] of [[-0.75, -1.2], [0.75, -1.2], [-0.75, -0.4], [0.75, -0.4]]) box(INTERRO_G, metalM, ITABLE_X + x - 0.03, ITABLE_X + x + 0.03, 0, 0.72, z - 0.03, z + 0.03);
  const chairM = stdM('#2a2e38', { metalness: 0.5, roughness: 0.4 });
  const chair = (cx, cz, flip) => { box(INTERRO_G, chairM, cx - 0.24, cx + 0.24, 0.44, 0.48, cz - 0.24, cz + 0.24); for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) box(INTERRO_G, chairM, cx + dx - 0.02, cx + dx + 0.02, 0, 0.44, cz + dz - 0.02, cz + dz + 0.02); box(INTERRO_G, chairM, cx + flip * 0.22 - 0.02, cx + flip * 0.22 + 0.02, 0.48, 1.0, cz - 0.24, cz + 0.24); };
  chair(ITABLE_X - 1.35, -0.8, -1); chair(ITABLE_X + 1.25, -0.8, 1);
  // sobre la mesa: un vaso de agua y papeles
  cyl(INTERRO_G, new THREE.MeshStandardMaterial({ color: col('#bcd8ff'), transparent: true, opacity: 0.4, roughness: 0.05 }), ITABLE_X + 0.4, 0.77, 0.95, -0.9, 0.05, 0.045, 14);
  box(INTERRO_G, stdM('#F5F0E8', { roughness: 0.9 }), ITABLE_X - 0.2, ITABLE_X + 0.2, 0.772, 0.776, -0.95, -0.65);
  // la lámpara colgante: cable, pantalla cónica y bombilla
  LAMP = new THREE.Group(); LAMP.position.set(ITABLE_X - 0.2, 3.95, -0.8); INTERRO_G.add(LAMP);
  rod(LAMP, stdM('#0a0a0e'), V3(0, 0, 0), V3(0, -1.6, 0), 0.012, 6);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.3, 24, 1, true), stdM('#1a1c22', { metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide })); shade.position.y = -1.7; LAMP.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), neonM('#fff4c8')); bulb.position.y = -1.8; LAMP.add(bulb);
  glowSprite(LAMP, 0, -1.85, 0, 1.4, '#FFE600', 0.5);
  // la puerta con ventanilla y una cámara de seguridad
  box(INTERRO_G, stdM('#2a2e38', { metalness: 0.5 }), INTERRO_X + 4.2, INTERRO_X + 5.3, 0, 2.3, -2.99, -2.9);
  box(INTERRO_G, neonM('#2563EB', 0.8), INTERRO_X + 4.5, INTERRO_X + 5.0, 1.6, 1.95, -2.9, -2.88);
  box(INTERRO_G, stdM('#15151c'), INTERRO_X - 4.8, INTERRO_X - 4.4, 3.3, 3.5, -3.0, -2.7); const rec = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), neonM('#FF5E00')); rec.position.set(INTERRO_X - 4.45, 3.4, -2.68); INTERRO_G.add(rec);
}
const intKey = new THREE.SpotLight(col('#fff0c8'), 0, 9, 0.65, 0.4, 1.3); INTERRO_G.add(intKey, intKey.target);
const intB = plight(INTERRO_G, '#2563EB', 0, 8, INTERRO_X - 2, 1.8, 0.5), intO = plight(INTERRO_G, '#FF5E00', 0, 6, ITABLE_X + 1.5, 1.2, 0.8);

// ------------------------------------------------------------------ 3e. el cráter: hoyo azul y negro con grietas naranjas, llanura, y las nubes mentales (¿Y SI FALLA?, RIDÍCULO, NO ESTOY LISTO) que revientan a puñetazos
const CRATER_G = new THREE.Group(); scene.add(CRATER_G);
const PIT_Y = -1.6, RIM_R = 3.2, LAND_X = CRATER_X + 4.4;
const CLOUDS3 = [];
{
  const P = [[0.01, PIT_Y], [1.4, PIT_Y], [2.1, PIT_Y + 0.5], [2.8, -0.3], [RIM_R, 0.28], [3.6, 0.22], [4.4, 0.0], [30, 0.0]].map(([r, y]) => new THREE.Vector2(r, y));
  const rockTex = flatTex((g, w, h) => { g.fillStyle = '#0e1630'; g.fillRect(0, 0, w, h); const r = mulberry32(9); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,70,140' : '4,6,14'},${0.3 * r()})`; g.fillRect(r() * w, r() * h, 2 + r() * 10, 2 + r() * 10); } g.strokeStyle = 'rgba(255,94,0,0.8)'; g.lineWidth = 3; for (let k = 0; k < 16; k++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); } }, 512, 512);
  rockTex.wrapS = rockTex.wrapT = THREE.RepeatWrapping; rockTex.repeat.set(10, 4);
  const lathe = new THREE.Mesh(new THREE.LatheGeometry(P, 72), stdM('#ffffff', { map: rockTex, roughness: 0.85, emissive: col('#ff5e00'), emissiveMap: rockTex, emissiveIntensity: 0.0, side: THREE.DoubleSide }));
  lathe.position.set(CRATER_X, 0, 0); CRATER_G.add(lathe); CRATER_G.userData.lathe = lathe;
  // rocas sueltas en el borde
  const r = mulberry32(5);
  for (let k = 0; k < 26; k++) { const a = r() * Math.PI * 2, R = RIM_R + 0.2 + r() * 1.6; const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12 + r() * 0.3, 0), stdM('#1a2448', { roughness: 0.9, flatShading: true })); m.position.set(CRATER_X + Math.cos(a) * R, 0.1, Math.sin(a) * R); m.rotation.set(r() * 3, r() * 3, r() * 3); if (Math.abs(m.position.z) < 0.6 && m.position.x > CRATER_X) continue; CRATER_G.add(m); }
  // glow naranja desde el fondo del hoyo
  glowSprite(CRATER_G, CRATER_X, PIT_Y + 0.4, 0, 5, '#FF5E00', 0.35);
  // las nubes mentales: racimos de esferas gris-azuladas con su letrero
  const cM = stdM('#7a8ab8', { roughness: 0.9, emissive: col('#2a3a6a'), emissiveIntensity: 0.6 });
  [['¿Y SI FALLA?', CRATER_X + 5.6, 2.5, -0.6], ['RIDÍCULO', CRATER_X + 6.9, 3.1, -1.1], ['NO ESTOY LISTO', CRATER_X + 8.1, 2.6, -0.7]].forEach(([txt, x, y, z], i) => {
    const g = new THREE.Group(); g.position.set(x, y, z); CRATER_G.add(g);
    const rr = mulberry32(20 + i);
    for (let k = 0; k < 9; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.32 + rr() * 0.28, 16, 12), cM); s.position.set((rr() - 0.5) * 1.3, (rr() - 0.5) * 0.45, (rr() - 0.5) * 0.5); g.add(s); }
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.38), new THREE.MeshBasicMaterial({ map: labelTex([{ t: txt, size: 76, y: 92, c: '#F5F0E8', shadow: '#08090E', blur: 8 }], 760, 190, { bg: 'rgba(8,9,14,0.75)' }), transparent: true, toneMapped: false })); lab.position.set(0, 0, 0.62); g.add(lab);
    CLOUDS3.push({ g, x, y, z });
  });
  // tormenta mental al fondo: más nubes oscuras y relámpagos
  for (let k = 0; k < 14; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1.6 + (k % 4) * 0.6, 16, 12), stdM('#3a4a80', { roughness: 1, emissive: col('#1a2a5a'), emissiveIntensity: 0.8 })); s.position.set(CRATER_X - 14 + k * 3.2, 9 + (k % 3), -26 - (k % 2) * 4); s.scale.y = 0.5; CRATER_G.add(s); }
}
const crKey = new THREE.DirectionalLight(col('#c8d8ff'), 0); crKey.position.set(CRATER_X + 3, 8, 6); crKey.target.position.set(CRATER_X + 2, 0, 0); CRATER_G.add(crKey, crKey.target);
const crO = plight(CRATER_G, '#FF5E00', 0, 10, CRATER_X, PIT_Y + 1.0, 0.5), crG = plight(CRATER_G, '#FFB703', 0, 9, LAND_X, 1.6, 1.0), crB = plight(CRATER_G, '#2563EB', 0, 14, CRATER_X - 2, 3, 2);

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

const T = { END: 68.4, VINYL: 6.25, SHOWER: 13.3, INTERRO: 19.62, NIUNA: 25.85, WHEEL: 27.2, CRATER: 37.03, PROTO: 49.55, FINAL: 61.45 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['mind', 0], ['vinyl', 'VINYL'], ['shower', 'SHOWER'], ['interro', 'INTERRO'], ['niuna', 'NIUNA'], ['wheel', 'WHEEL'], ['crater', 'CRATER'], ['proto', 'PROTO'], ['final', 'FINAL']];
function setAt(t) { let s = 'mind'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { niuna: 1, wheel: 1, proto: 1 };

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
  // T6 E03: congelado de miedo, con la espada (alto, tajo, estocada), sentado con la cabeza entre las manos, agachado en el hoyo, gancho al cielo
  frozen: { lean: 4, head: 16, ua_l: 6, fa_l: 40, ua_r: 4, fa_r: 44, th_l: -2, sh_l: 0, th_r: 2, sh_r: 0 },
  swordUp: { lean: -6, head: -10, ua_l: 150, fa_l: 20, ua_r: 160, fa_r: 14, th_l: -16, sh_l: 0, th_r: 18, sh_r: -8 },
  swordCut: { lean: 22, head: 0, ua_l: 70, fa_l: 10, ua_r: 64, fa_r: 6, th_l: -24, sh_l: -10, th_r: 30, sh_r: -16 },
  swordJab: { lean: 18, head: -4, ua_l: -20, fa_l: 40, ua_r: 92, fa_r: 0, th_l: -30, sh_l: -8, th_r: 36, sh_r: -18 },
  sitHead: { lean: 30, head: 34, ua_l: 60, fa_l: 120, ua_r: 56, fa_r: 124, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitStiff: { lean: -4, head: -6, ua_l: 30, fa_l: 50, ua_r: 26, fa_r: 54, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  upper: { lean: -10, head: -26, ua_l: 20, fa_l: 60, ua_r: 165, fa_r: 6, th_l: -16, sh_l: -6, th_r: 18, sh_r: -10 },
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
// ------------------------------------------------------------------ coreografía del héroe (T6 E03): congelado en la cabeza-laberinto, corriendo en el disco rayado, espadazos en la ducha, el interrogatorio,
// el salto fuera del cráter y los puñetazos a las nubes mentales, y la salida de perfil por el marco de luz
const AW = { plan: null }, CW = [];
const WALK_X0 = FRAME_X - 2.4, WALK_STRIDE = 0.62;
const CLOUD_T = () => [EV.hoyo, EV.moverte, EV.salir];
function buildPlans() {
  AW.plan = walkPlan(EV.steps.walk, WALK_X0, WALK_STRIDE, () => 0, true);
  // tres tramos cortos entre las nubes: camina, gancho al cielo, camina otra vez
  CW.length = 0; let x0 = LAND_X;
  for (const [t0, per, n] of [[40.45, 0.28, 3], [41.8, 0.18, 4], [42.95, 0.17, 4]]) { const pl = walkPlan([t0, per, n], x0, 0.34, () => 0, true); CW.push(pl); x0 = x0 + 0.34 * n - 0.17; }
}
const LEAP0 = () => T.CRATER + 0.16, LEAP1 = () => T.CRATER + 0.95;
// brillo kintsugi: nace con el DROP y ya no se apaga
const kin = (t) => (t < T.CRATER ? 0 : clamp(0.35 + 0.65 * smooth(prog(t, T.CRATER + 0.6, T.CRATER + 2.0))));
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0 });
// ciclo de carrera en el sitio (sobre el vinilo que gira)
function runInPlace(t, sp = 11) {
  const s = Math.sin(t * sp), c = Math.cos(t * sp);
  return { lean: 16, head: -4, ua_l: -50 * s, fa_l: 80, ua_r: 50 * s, fa_r: 80, th_l: 38 * s, sh_l: -40 * Math.max(0, -c) - 10, th_r: -38 * s, sh_r: -40 * Math.max(0, c) - 10 };
}
// espadazos en la ducha: alterna tajo, estocada y la guardia alta; se gira hacia cada sombra
const SWINGS = () => { const g = EV.guerras; return [g, g + 0.45, g + 0.95, g + 1.5, g + 2.05, g + 2.6]; };
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  const sitAt = (xx, seat, zz, pose) => { x = xx; z = zz; p = pose; y = seat + 0.035; r.legW.push({ side: 'r', amt: 1, w: V3(xx + 0.5, 0, zz) }, { side: 'l', amt: 1, w: V3(xx + 0.44, 0, zz) }); };
  r.sword = null;
  if (set === 'mind') {
    // congelado en el centro del laberinto: tiembla; con «paralizado» se encoge y se cubre
    x = MIND_X; z = 0; const fr0 = smooth(prog(t, EV.paralizado - 0.2, EV.paralizado + 0.3));
    p = mix(breathe(PS.frozen, t, 0.3), PS.cover, 0.45 * fr0); p.head += 2.2 * Math.sin(t * 31) * (0.4 + fr0); p.lean += 1.2 * Math.sin(t * 27);
    y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = t >= EV.miedo ? 'hurt' : 'unsure'; r.fs = 1;
  } else if (set === 'vinyl') {
    // corre en el sitio sobre el disco que gira (el bucle); con la aguja que raya, tropieza y se agarra la cabeza con cada pregunta
    x = VINYL_X - 0.9; z = 1.55;
    p = runInPlace(t);
    const st = 9.0, stu = t >= st ? Math.exp(-(t - st) / 0.35) : 0;
    p = mix(p, PS.stumble, 0.8 * stu);
    let q = 0; for (const k of [EV.falla, EV.rien, EV.pierdo, EV.perfecto]) if (t >= k) q = Math.max(q, Math.exp(-(t - k) / 0.45));
    p = mix(p, PS.cover, 0.55 * q);
    y = REC_Y + supportDepth(p) + 0.02; r.mood = t >= EV.falla ? 'shock' : 'unsure'; r.fs = 1;
  } else if (set === 'shower') {
    // en la ducha, espada en mano contra sombras que no existen
    x = SHOWER_X - 0.7; z = -1.0;
    const S = SWINGS(); let k = -1; S.forEach((q, i) => { if (t >= q - 0.12) k = i; });
    const base = breathe(PS.swordUp, t, 0.5);
    if (t < S[0] - 0.12) { p = mix(breathe(PS.guard, t, 0.5), base, smooth(prog(t, EV.peleando - 0.2, EV.peleando + 0.3))); r.fs = Math.sin(t * 2.4) > 0 ? 1 : -1; }
    else if (t < S[S.length - 1] + 0.5) {
      const q = S[k], u = smooth(prog(t, q - 0.12, q + 0.08)), back = smooth(prog(t, q + 0.18, q + 0.4));
      p = mix(mix(base, k % 2 ? PS.swordJab : PS.swordCut, u), base, back * 0.6); r.fs = k % 3 === 2 ? -1 : 1; x += (k % 2 ? 0.12 : -0.08) * u;
    } else { const d = smooth(prog(t, S[S.length - 1] + 0.5, EV.vida + 0.2)); p = mix(base, breathe(PS.handsKnees, t, 0.8), d); p = mix(p, breathe(PS.lookUp, t, 0.4), smooth(prog(t, EV.milimetro - 0.4, EV.milimetro))); r.fs = 1; }
    y = 0.12 + supportDepth(p) + 0.02; plant(x, 0.12, z); r.sword = { on: 1 }; r.mood = t >= EV.milimetro - 0.3 ? 'numb' : t >= EV.guerras - 0.2 ? 'fierce' : 'focus';
  } else if (set === 'interro') {
    // el interrogatorio: sentado bajo la lámpara, la cabeza entre las manos; con el silencio se queda rígido
    const cx = ITABLE_X - 1.35 - 0.05;
    const jolt = t >= EV.rapido ? Math.exp(-(t - EV.rapido) / 0.4) : 0, stiff = smooth(prog(t, EV.sil[0] - 0.15, EV.sil[0] + 0.1));
    let pp = mix(breathe(PS.sitHead, t, 0.5), PS.sitStiff, Math.max(0.9 * jolt, stiff));
    if (t >= EV.tres && t < EV.sil[0]) pp.head += 4 * Math.sin(t * 9);
    sitAt(cx, 0.48, -0.8, pp); r.fs = 1; r.mood = stiff > 0.5 ? 'shock' : jolt > 0.3 ? 'shock' : 'tired'; r.pull = 0.2;
  } else if (set === 'crater') {
    // ¡DROP!: agachado en el fondo del hoyo, salta fuera, aterriza y revienta las nubes mentales a puñetazos
    const a = LEAP0(), b = LEAP1();
    if (t < a) { x = CRATER_X; z = 0; p = breathe(PS.land, t, 0.4); y = PIT_Y + supportDepth(p) + 0.02; plant(x, PIT_Y, z); r.mood = 'fierce'; }
    else if (t < b) {
      const u = (t - a) / (b - a); x = lerp(CRATER_X, LAND_X, u); z = 0; p = mix(PS.leap, PS.land, smooth(prog(u, 0.75, 1)));
      y = lerp(PIT_Y, 0, u) + 2.3 * 4 * u * (1 - u) + supportDepth(p) + 0.02 - (u > 0.85 ? 0.1 * smooth(prog(u, 0.85, 1)) : 0); r.mood = 'proud';
    } else {
      const CT = CLOUD_T(); let pl = null; for (const P of CW) if (t >= P.t0 - 0.3) pl = P;
      if (!pl) { x = LAND_X; z = 0; const rec = smooth(prog(t, b, b + 0.45)); p = mix(PS.land, breathe(PS.power, t, 0.5), rec); y = supportDepth(p) + 0.02; plant(x, 0, z); }
      else { const o = walkActor(r, pl, t, PS.fists); x = o.x; y = o.y; p = o.p; }
      // gancho a cada nube
      for (const k0 of CT) { const hu = smooth(prog(t, k0 - 0.18, k0)) * (1 - smooth(prog(t, k0 + 0.3, k0 + 0.6))); if (hu > 0) p = mix(p, PS.upper, hu); }
      if (t >= EV.cinco - 0.3) p = mix(p, breathe(PS.power, t, 0.5), smooth(prog(t, EV.cinco - 0.3, EV.cinco + 0.1)));
      if (t >= EV.pensando) p = mix(p, breathe(PS.victory, t, 0.5), smooth(prog(t, EV.pensando, EV.pensando + 0.4)));
      if (y === null) y = supportDepth(p) + 0.02;
      r.mood = t >= EV.cinco - 0.3 ? 'proud' : 'fierce';
    }
    r.fs = 1;
  } else if (set === 'final') {
    // de perfil: cruza el marco de luz y sale de la cabeza-laberinto hacia el horizonte
    if (t < EV.steps.walk[0] - 0.08) { x = WALK_X0; p = breathe(PS.stand, t, 0.5); p.head -= 6; y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = 'focus'; }
    else {
      const o = walkActor(r, AW.plan, t, PS.walkProud); x = o.x; y = o.y - 0.02; p = o.p; r.mood = t >= EV.realidad ? 'proud' : 'fierce';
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

// ------------------------------------------------------------------ la espada de las guerras imaginarias (hoja cromada, guarda naranja) que sigue a la mano derecha
const SWORD = new THREE.Group(); scene.add(SWORD);
{
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.9, 0.012), new THREE.MeshStandardMaterial({ color: col('#e8eef8'), metalness: 0.95, roughness: 0.12, emissive: col('#4d8bff'), emissiveIntensity: 0.25 })); blade.position.y = 0.55; SWORD.add(blade);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 4), blade.material); tip.position.y = 1.04; SWORD.add(tip);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.04), new THREE.MeshStandardMaterial({ color: col('#FF5E00'), metalness: 0.5, roughness: 0.3 })); guard.position.y = 0.09; SWORD.add(guard);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 8), new THREE.MeshStandardMaterial({ color: col('#15151c') })); SWORD.add(grip);
}
// sombras inexistentes: siluetas azul-negras translúcidas que aparecen, reciben el tajo y se deshacen en humo
const ST_SHADOW = { color: '#1c2a5a', back: '#0e1636', ink: '#04060e', glow: 'rgba(37,99,235,0.45)', rim: coldRim(0.6) };
const SHADOW_POS = [[1.05, -1.3], [-1.3, -1.1], [1.25, -0.6], [-1.15, -1.6], [1.1, -1.45], [-1.35, -0.75]];

// ------------------------------------------------------------------ el mundo: flechas que orbitan, marco de luz, vinilo que gira y aguja que salta, lámpara que se balancea, calendario de 3 semanas, nubes que revientan
function updateWorld(t, set) {
  MIND_G.visible = set === 'mind' || set === 'final'; VINYL_G.visible = set === 'vinyl'; SHOWER_G.visible = set === 'shower'; INTERRO_G.visible = set === 'interro'; CRATER_G.visible = set === 'crater';
  SWORD.visible = false;
  if (MIND_G.visible) {
    const fast = set === 'mind' ? 1 + 1.6 * smooth(prog(t, EV.paralizado, EV.miedo)) : 0.35;
    SPIN.rotation.y = -t * 0.9 * fast - (set === 'mind' ? 0.8 * t * t * 0.02 : 0);
    SPIN.children.forEach((s) => { const d = s.userData; s.position.y = d.y + 0.12 * Math.sin(t * 2.4 + d.k); s.material.opacity = set === 'final' ? 0.35 : 1; });
    SPIN.visible = set === 'mind' || t < EV.sal + 0.6;
    const op = set === 'final' ? 0.12 + 0.18 * smooth(prog(t, EV.sal - 0.2, EV.sal + 0.4)) : 0.1;
    FRAME_PLANE.material.opacity = op * (1 - 0.15 * Math.sin(t * 7)); FRAME_GLOW.material.opacity = 0.35 + 0.5 * (set === 'final' ? smooth(prog(t, EV.sal - 0.2, EV.sal + 0.4)) : 0);
    HORIZON.visible = set === 'final';
  }
  if (VINYL_G.visible) {
    // 33 rpm frenéticos; la aguja salta en la raya (9 s) y con cada pregunta
    RECORD.rotation.z = -t * 3.6;
    let jump = 0; for (const k of [9.0, EV.rien, EV.pierdo, EV.perfecto]) if (t >= k) jump = Math.max(jump, Math.exp(-(t - k) / 0.12) * (k === 9.0 ? 1 : 0.5));
    TONEARM.rotation.set(0, 0.05 * Math.sin(t * 40) * jump, -0.06 * jump - 0.01 * Math.sin(t * 25));
  }
  if (SHOWER_G.visible) {
    ODO.material.opacity = 1; ODO.scale.setScalar(1 + 0.12 * pulseOn(t, EV.milimetro - 0.2, 0.3));
  }
  if (INTERRO_G.visible) {
    // la lámpara se balancea; con el silencio se apaga en seco
    const sw = 0.22 * Math.sin(t * 2.1) * (t >= EV.rapido ? 1.3 : 0.6);
    LAMP.rotation.z = sw; LAMP.rotation.x = 0.08 * Math.sin(t * 1.3);
    const bulbW = new THREE.Vector3(0, -1.8, 0); LAMP.localToWorld(bulbW);
    intKey.position.copy(bulbW); intKey.target.position.set(bulbW.x + 0.4 * Math.sin(sw), 0, -0.8);
    const n = t < EV.tres ? 0 : Math.min(21, Math.floor(21 * prog(t, EV.tres, EV.resuelto)));
    if (CAL3.userData.n !== n) { drawCal3(n); CAL3.userData.n = n; }
  }
  if (CRATER_G.visible) {
    CRATER_G.userData.lathe.material.emissiveIntensity = 0.25 + 0.35 * pulseOn(t, T.CRATER, 0.8);
    CLOUDS3.forEach((c, i) => {
      const k0 = CLOUD_T()[i], u = t >= k0 ? prog(t, k0, k0 + 0.35) : 0;
      c.g.visible = u < 1; c.g.position.set(c.x + 0.08 * Math.sin(t * 1.3 + i), c.y + 0.1 * Math.sin(t * 1.7 + i) + 0.6 * u, c.z);
      c.g.scale.setScalar((1 + 0.6 * easeOut(u)) * (1 - u * u)); c.g.rotation.z = 0.4 * u;
    });
  }
}
// la espada sigue a la mano derecha, orientada con el antebrazo
function postActor(t, set, A, J) {
  if (set === 'shower' && A.sword && J) {
    const el = J.world(J.el_r), ha = J.world(J.ha_r), dir = ha.clone().sub(el).normalize();
    SWORD.visible = true; SWORD.position.copy(ha.clone().add(camera.position.clone().sub(ha).normalize().multiplyScalar(A.pull + 0.03)));
    SWORD.quaternion.setFromUnitVectors(V3(0, 1, 0), dir); SWORD.scale.setScalar(1.2);
  }
}
// las sombras de la ducha: aparecen frente a él, reciben el espadazo y se deshacen
function drawMockers(t, fr, set) {
  PL[1].m.visible = false; PL[3].m.visible = false; PLW.m.visible = false;
  if (set !== 'shower') return [];
  const S = SWINGS();
  const figs = SHADOW_POS.map(([dx, zz], i) => {
    const hit = S[i], appear = hit - 0.55, a = t < appear ? 0 : t < hit + 0.02 ? smooth(prog(t, appear, appear + 0.25)) * 0.8 : 0.8 * (1 - smooth(prog(t, hit + 0.02, hit + 0.3)));
    const x = SHOWER_X - 0.7 + dx, ph = Math.sin(t * 6 + i);
    const p = { ...PS.guard, lean: PS.guard.lean + 6 * ph, head: PS.guard.head - 10, ua_r: PS.guard.ua_r + 20 * ph };
    return { hip: V3(x, 0.12 + 0.98, zz), pose: p, fs: dx > 0 ? -1 : 1, seed: 60 + i * 5, st: ST_SHADOW, alpha: a, s: 0.95 + 0.05 * (i % 2), ikW: [], legW: [], face: MOOD.grumpy, shadow: 0.0 };
  });
  return drawGroup(PL[3], figs, V3(SHOWER_X - 0.7, 1.0, -1.0), fr);
}
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim según el decorado; venas kintsugi oro y naranja desde el DROP
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#08090E' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'mind' ? rimC('rgba(77,139,255,0.95)', 1, 1.6) : set === 'vinyl' ? rimC('rgba(255,94,0,0.95)', 1, 1.6) : set === 'shower' ? rimC('rgba(77,139,255,0.9)', 1, 1.6)
    : set === 'interro' ? rimC('rgba(255,230,0,0.85)', 1, 1.6) : set === 'crater' ? rimC('rgba(255,94,0,1)', 1, 1.6) : rimC('rgba(255,230,0,0.95)', 1, -1.6);
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,150,20,${0.25 + 0.5 * g})` : 'rgba(77,139,255,0.18)', rim, face: face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) }) };
}
// ------------------------------------------------------------------ cielo: la cabeza azul noche, el cráter con tormenta mental, el horizonte del amanecer
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const stops = set === 'final' ? [[0, '#3a6ab8'], [0.34, '#8ab0e0'], [0.46, '#ffd8a0'], [0.5, '#ffb070'], [0.56, '#e8946a'], [1, '#c87a4a']]
    : set === 'crater' ? [[0, '#05081a'], [0.35, '#0e1a44'], [0.5, '#2a3a7a'], [0.56, '#3a2a40'], [1, '#08090e']]
    : set === 'mind' ? [[0, '#04060e'], [0.5, '#0a1430'], [1, '#04060e']]
    : [[0, '#05060a'], [0.5, '#0a0c14'], [1, '#05060a']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; });
  MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: la aguja sobre el surco y su cara en el interrogatorio)
const SHOTS = [
  [0, 'mWide'], [2.3, 'mClose'], [3.55, 'mTop'], [4.95, 'mFace'],
  [T.VINYL, 'vNeedle'], [8.62, 'vWide'], [10.55, 'vHero'], [12.0, 'vTop'],
  [T.SHOWER, 'sWide'], [14.95, 'sFight'], [16.35, 'sLow'], [17.85, 'sOdo'],
  [T.INTERRO, 'iWide'], [21.45, 'iFace'], [23.25, 'iCal'], [25.15, 'iSil'], [T.NIUNA, 'flat'],
  [T.CRATER, 'cLeap'], [38.45, 'cLand'], [40.25, 'cWalk'], [42.55, 'cPunch'], [44.95, 'cPower'], [T.PROTO, 'flat'],
  [T.FINAL, 'fFrame'], [63.5, 'fWalk'], [65.35, 'fWide'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b), hp = A.hip;
  switch (sh.key) {
    case 'mWide': { const e = u(0, 2.3); return { tx: MIND_X, ty: 1.35, tz: 0, d: lerp(7.4, 6.2, easeOut(e)), yaw: lerp(-0.35, 0.3, e), el: 0.26 }; }
    case 'mClose': return { tx: MIND_X + 0.1, ty: 1.45, tz: 0, d: lerp(3.3, 3.0, u(2.3, 3.55)), yaw: 0.5, el: 0.08 };
    case 'mTop': return { tx: MIND_X, ty: 0.9, tz: 0, d: lerp(6.0, 5.2, u(3.55, 4.95)), yaw: 0.3 + 0.3 * u(3.55, 4.95), el: 0.95 };
    case 'mFace': return { tx: MIND_X + 0.12, ty: hp.y + 0.82, tz: 0, d: lerp(2.5, 2.2, u(4.95, T.VINYL)), yaw: 0.62, el: 0.04 };
    case 'vNeedle': return { tx: VINYL_X + 1.54, ty: REC_Y + 0.1, tz: -0.3, d: lerp(1.25, 1.0, u(T.VINYL, 8.62)), yaw: 0.75, el: 0.14 };
    case 'vWide': return { tx: VINYL_X - 0.5, ty: REC_Y + 0.95, tz: 0.9, d: lerp(5.8, 5.2, u(8.62, 10.55)), yaw: 0.35, el: 0.3 };
    case 'vHero': return { tx: hp.x + 0.15, ty: hp.y + 0.45, tz: hp.z, d: lerp(3.0, 2.7, u(10.55, 12.0)), yaw: 0.5, el: 0.12 };
    case 'vTop': return { tx: VINYL_X - 0.2, ty: REC_Y, tz: 0.4, d: lerp(6.6, 7.4, u(12.0, T.SHOWER)), yaw: 0.25, el: 1.15 };
    case 'sWide': return { tx: SHOWER_X - 0.2, ty: 1.4, tz: -1.0, d: lerp(5.4, 5.0, u(T.SHOWER, 14.95)), yaw: 0.15, el: 0.1 };
    case 'sFight': return { tx: hp.x + 0.1, ty: 1.35, tz: -1.0, d: lerp(3.6, 3.2, u(14.95, 16.35)), yaw: 0.28, el: 0.06 };
    case 'sLow': return { tx: hp.x + 0.2, ty: 1.3, tz: -1.0, d: lerp(3.0, 2.8, u(16.35, 17.85)), yaw: 0.6, el: -0.14 };
    case 'sOdo': return { tx: SHOWER_X + 0.1, ty: 1.6, tz: -1.3, d: lerp(5.6, 5.3, u(17.85, T.INTERRO)), yaw: 0.06, el: 0.04 };
    case 'iWide': return { tx: ITABLE_X - 0.3, ty: 1.35, tz: -0.9, d: lerp(5.0, 4.6, u(T.INTERRO, 21.45)), yaw: 0.22, el: 0.22 };
    case 'iFace': return { tx: hp.x + 0.75, ty: hp.y + 0.62, tz: hp.z, d: lerp(2.5, 2.25, u(21.45, 23.25)), yaw: 0.6, el: 0.05 };
    case 'iCal': return { tx: INTERRO_X + 2.4, ty: 1.85, tz: -1.6, d: lerp(4.4, 4.1, u(23.25, 25.15)), yaw: 0.06, el: 0.02 };
    case 'iSil': return { tx: hp.x + 0.3, ty: 1.2, tz: -0.8, d: 3.0, yaw: 0.55, el: 0.45 };
    case 'cLeap': { const e = easeOut(u(T.CRATER, 38.45)); return { tx: CRATER_X + 1.8, ty: 0.1, tz: 0, d: lerp(9.5, 8.6, e), yaw: 0.2, el: 0.42 }; }
    case 'cLand': return { tx: LAND_X + 0.25, ty: 1.25, tz: 0, d: lerp(3.8, 3.4, u(38.45, 40.25)), yaw: 0.48, el: 0.0 };
    case 'cWalk': return { tx: hp.x + 0.4, ty: 1.75, tz: -0.3, d: lerp(5.8, 5.4, u(40.25, 42.55)), yaw: 0.2, el: 0.02 };
    case 'cPunch': return { tx: hp.x + 0.35, ty: 1.9, tz: -0.3, d: lerp(5.2, 4.9, u(42.55, 44.95)), yaw: 0.3, el: -0.14 };
    case 'cPower': return { tx: hp.x - 0.3, ty: 1.55, tz: 0, d: lerp(6.6, 7.2, u(44.95, T.PROTO)), yaw: 0.3, el: 0.08 };
    case 'fFrame': return { tx: FRAME_X - 1.1, ty: 1.4, tz: 0, d: lerp(7.8, 7.4, u(T.FINAL, 63.5)), yaw: 0.0, el: 0.05 };
    case 'fWalk': return { tx: hp.x + 0.4, ty: 1.2, tz: 0, d: 5.2, yaw: 0.06, el: 0.04 };
    case 'fWide': { const e = easeOut(u(65.35, T.END)); return { tx: hp.x + 0.4, ty: 1.55, tz: -0.3, d: lerp(7.0, 8.4, e), yaw: 0.3, el: 0.05 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) {
  let a = 0.012 * pulseOn(t, EV.analitico + 0.1, 0.3) + 0.02 * pulseOn(t, 9.0, 0.35) + 0.012 * pulseOn(t, EV.rien, 0.25) + 0.012 * pulseOn(t, EV.pierdo, 0.25) + 0.012 * pulseOn(t, EV.perfecto, 0.25)
    + 0.02 * pulseOn(t, EV.rapido, 0.3) + 0.07 * pulseOn(t, T.CRATER, 0.6) + 0.03 * pulseOn(t, LEAP1(), 0.35) + 0.035 * pulseOn(t, EV.hoyo, 0.3) + 0.035 * pulseOn(t, EV.moverte, 0.3) + 0.035 * pulseOn(t, EV.salir, 0.3) + 0.05 * pulseOn(t, EV.final, 0.4);
  if (t >= T.CRATER && t < T.PROTO) a += 0.004;
  if (t < T.VINYL) a += 0.003;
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
  moonL.intensity = 0.2; moonL.color.set('#8aa8e8');
  hemi.color.set('#3a4a7a'); hemi.groundColor.set('#06080e'); hemi.intensity = 0.45;
  keyL.intensity = 0.35; keyL.color.set('#e8ecf8'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set('#ff9a30'); heroL.intensity = 0.3 + 2.2 * g;
  for (const L of [mindKey, mindB, mindO, mindSun, vinKey, vinO, vinB, showKey, showB, showO, intKey, intB, intO, crKey, crO, crG, crB]) L.intensity = 0;
  if (set === 'mind') {
    mindKey.intensity = 30; mindB.intensity = 8 + 2 * Math.sin(t * 5); mindO.intensity = 3 + 3 * pulseOn(t, EV.analitico + 0.1, 0.4); keyL.intensity = 0.5; hemi.color.set('#4a5a9a'); hemi.intensity = 0.7; F('#060a1a', 0.02);
  } else if (set === 'final') {
    mindKey.intensity = 14; mindB.intensity = 3; mindSun.intensity = 10 + 22 * smooth(prog(t, EV.sal - 0.2, EV.sal + 0.6)); keyL.intensity = 0.9; keyL.color.set('#ffe0b0'); hemi.color.set('#c8a88a'); hemi.groundColor.set('#3a2a20'); hemi.intensity = 0.9; F('#e8c8a0', 0.006);
  } else if (set === 'vinyl') {
    vinKey.intensity = 40; vinO.intensity = 8 + 6 * pulseOn(t, 9.0, 0.4); vinB.intensity = 7; if (shotAt(t).key === 'vNeedle') { vinO.position.set(VINYL_X + 2.4, REC_Y + 0.8, 0.6); vinO.intensity = 10; } else vinO.position.set(VINYL_X - 3, 2.5, 2); hemi.color.set('#5a3a6a'); hemi.intensity = 0.55; F('#0c0814', 0.018);
  } else if (set === 'shower') {
    showKey.intensity = 24; showB.intensity = 5; showO.intensity = 2 + 4 * pulseOn(t, EV.milimetro - 0.2, 0.5); hemi.color.set('#7a8aa8'); hemi.intensity = 0.8; keyL.intensity = 0.5; F('#a8b8d0', 0.035);
  } else if (set === 'interro') {
    const off = t >= EV.sil[0] && t < T.NIUNA ? 0.08 : 1, fl = t >= EV.rapido && t < EV.rapido + 0.25 ? 0.4 : 1;
    intKey.intensity = 22 * off * fl; intB.intensity = 3 * (off < 1 ? 0.6 : 1); intO.intensity = 1.5 * off; hemi.intensity = 0.35 * (off < 1 ? 0.5 : 1); keyL.intensity = 0.15; F('#05060a', 0.02);
  } else if (set === 'crater') {
    crKey.intensity = 1.4; crO.intensity = 8 + 10 * pulseOn(t, T.CRATER, 0.8); crG.position.set(A.hip.x + 0.8, 1.8, 1.0); crG.intensity = 4 + 6 * g; crB.intensity = 10; hemi.color.set('#3a4a8a'); hemi.intensity = 0.6; F('#0a1028', 0.016);
  }
  renderer.toneMappingExposure = 1.3;
}
// ------------------------------------------------------------------ partículas: vapor y chorro de la ducha, chispas del vinilo, brasas del cráter y nubes que revientan, polvo dorado del horizonte
function particles(t, set, A, J) {
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; }
  RAINL.visible = set === 'shower';
  if (set === 'shower') for (let i = 0; i < 420; i++) {
    const s = RNS[i], ph = (t * (2.2 + s.c) + s.a) % 1, x = SHOWER_X - 0.3 + (s.b - 0.5) * (0.35 + ph * 0.5), zz = -1.7 + (s.d - 0.5) * (0.35 + ph * 0.5), y = 2.6 - ph * 2.5;
    P.set([x, y, zz, x, y - 0.14, zz], i * 6);
  }
  rainGeo.attributes.position.needsUpdate = true;
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i];
    if (set === 'shower') { const ph = (t * 0.05 + s.a) % 1; mistPts.set(i, SHOWER_X - 2.5 + s.b * 6, 0.2 + ph * 3.0, -2.3 + s.c * 2.8, [0.85, 0.9, 1], 0.22, 2.0 + 2 * s.d); }
    else if (set === 'crater') { const ph = (t * 0.02 + s.a) % 1; mistPts.set(i, CRATER_X - 6 + ph * 18, 0.2 + s.b * 2.5, -4 + s.c * 5, [0.3, 0.4, 0.8], 0.12, 3 + 3 * s.d); }
    else if (set === 'final') { const ph = (t * 0.015 + s.a) % 1; mistPts.set(i, A.hip.x - 6 + ph * 24, 0.3 + s.b * 4, -8 - s.c * 14, [1, 0.85, 0.65], 0.14, 4 + 4 * s.d); }
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'mind') { const ph = (t * (0.03 + 0.04 * s.e) + s.a) % 1; o = [MIND_X - 6 + s.b * 12, 0.2 + ph * 3.5, -5 + s.c * 7, i % 3 ? [0.3, 0.55, 1] : [1, 0.37, 0], 0.35 * Math.sin(Math.PI * ph), 0.004 + 0.006 * s.e]; }
    else if (set === 'vinyl') { const ph = (t * (0.04 + 0.05 * s.e) + s.a) % 1; o = [VINYL_X - 5 + s.b * 10, 0.4 + ph * 3.5, -4 + s.c * 6, i % 2 ? [1, 0.37, 0] : [0.3, 0.55, 1], 0.3 * Math.sin(Math.PI * ph), 0.004 + 0.006 * s.e]; }
    else if (set === 'interro') { const ph = (t * (0.02 + 0.02 * s.e) + s.a) % 1; const lp = intKey.position; o = [lp.x - 0.8 + s.b * 1.6, 0.4 + ph * 3.0, -1.6 + s.c * 1.6, [1, 0.95, 0.75], (t >= EV.sil[0] && t < T.NIUNA ? 0.05 : 0.4) * Math.sin(Math.PI * ph), 0.003 + 0.004 * s.e]; }
    else if (set === 'crater') { const ph = (t * (0.08 + 0.08 * s.e) + s.a) % 1; o = [CRATER_X - 3 + s.b * 12, -1.4 + ph * 5.5, -3 + s.c * 5, i % 3 ? [1, 0.37, 0] : [1, 0.72, 0.05], 0.6 * Math.sin(Math.PI * ph), 0.006 + 0.008 * s.e]; }
    else if (set === 'final') { const ph = (t * (0.05 + 0.06 * s.e) + s.a) % 1; o = [A.hip.x - 5 + s.b * 10, ph * 4.5, -2 + s.c * 3, i % 3 ? [1, 0.9, 0.3] : [1, 0.55, 0.2], 0.5 * Math.sin(Math.PI * ph), 0.006 + 0.01 * s.e]; }
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const bursts = [];
  if (set === 'vinyl' && t >= 9.0 && t < 10.2) bursts.push([9.0, V3(VINYL_X + 1.54, REC_Y + 0.05, -0.3), 0.6, [1, 0.9, 0.2], [1, 0.37, 0]]);
  if (set === 'shower') SWINGS().forEach((q, i) => { if (t >= q && t < q + 0.8) bursts.push([q, V3(SHOWER_X - 0.7 + SHADOW_POS[i][0], 1.3, SHADOW_POS[i][1]), 0.5, [0.3, 0.55, 1], [0.8, 0.85, 1]]); });
  if (set === 'crater') {
    if (t >= T.CRATER && t < T.CRATER + 1.5) bursts.push([T.CRATER + 0.15, V3(CRATER_X, PIT_Y + 0.2, 0), 2.6, [1, 0.37, 0], [1, 0.72, 0.05]]);
    if (t >= LEAP1() && t < LEAP1() + 1.0) bursts.push([LEAP1(), V3(LAND_X, 0.05, 0), 1.2, [1, 0.72, 0.05], [1, 0.37, 0]]);
    CLOUD_T().forEach((k0, i) => { if (t >= k0 && t < k0 + 1.2) { const c = CLOUDS3[i]; bursts.push([k0, V3(c.x, c.y, c.z), 2.0, [0.55, 0.65, 0.95], [1, 0.72, 0.05]]); } });
  }
  if (set === 'final' && t >= EV.sal && t < EV.sal + 1.5) bursts.push([EV.sal, V3(FRAME_X, 1.4, 0), 1.6, [1, 0.9, 0.3], [1, 1, 0.9]]);
  if (set === 'final' && t >= EV.final) bursts.push([EV.final, chest.clone(), 3.0, [1, 0.72, 0.05], [1, 0.37, 0]]);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.1 + s.c * 1.4;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > PIT_Y - 0.5) o = [x, y, zz, i % 2 ? b[3] : b[4], 1.2 * (1 - dt / (0.4 + 0.8 * s.d)), (b[2] < 1 ? 0.004 : 0.008) + 0.012 * s.e];
    } else if (i >= 300 && i < 420 && kin(t) > 0.02 && A.alpha > 0 && !FLAT[set]) {
      const g = kin(t), ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
      o = [chest.x + Math.cos(a2) * (0.1 + 0.4 * ph), chest.y - 0.3 + s.c * 0.7 + ph * 0.6, chest.z + 0.1 + Math.sin(a2) * 0.15, i % 3 ? [1, 0.72, 0.05] : [1, 0.37, 0], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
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

// ------------------------------------------------------------------ los pósters a pantalla completa (T6 E03)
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
// la rueda de hámster 2D: aro con radios que gira, patas y base
function wheel2D(cx, cy, R, ang) {
  ctx.save(); ctx.translate(cx, cy);
  ctx.strokeStyle = PK.coal; ctx.lineWidth = 14; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-R * 0.55, R * 1.18); ctx.lineTo(0, 0); ctx.lineTo(R * 0.55, R * 1.18); ctx.stroke();
  ctx.fillStyle = PK.coal; ctx.fillRect(-R * 0.75, R * 1.15, R * 1.5, 18);
  ctx.rotate(ang);
  ctx.lineWidth = 22; ctx.strokeStyle = PK.blue; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke();
  ctx.lineWidth = 8; ctx.strokeStyle = PK.coal; ctx.beginPath(); ctx.arc(0, 0, R + 14, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, R - 14, 0, 7); ctx.stroke();
  for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (R - 14), Math.sin(a) * (R - 14)); ctx.stroke(); }
  for (let k = 0; k < 36; k++) { const a = k * Math.PI / 18; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (R - 14), Math.sin(a) * (R - 14)); ctx.lineTo(Math.cos(a) * (R + 14), Math.sin(a) * (R + 14)); ctx.stroke(); }
  ctx.fillStyle = PK.orange; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.fill(); ctx.stroke();
  ctx.restore();
}
// cartel de catástrofe ficticia: tablilla con icono garabateado que flota sin hacer daño
function placard(x, y, s, rot, txt, icon, c) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.strokeStyle = PK.coal; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 50); ctx.lineTo(0, 150); ctx.stroke();
  ctx.font = `900 50px ${SANS}`; const w = ctx.measureText(txt).width + 120;
  ctx.fillStyle = c; rrect(ctx, -w / 2, -50, w, 100, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PK.coal; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 28, 4); ctx.font = `900 54px ${SANS}`; ctx.fillText(icon, -w / 2 + 42, 2);
  ctx.restore();
}
// el lápiz gigante del primerísimo plano: cuerpo amarillo, goma rosa, punta de grafito
function pencilBig(x, y, rot, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(8,9,14,0.25)'; ctx.fillRect(18, -24, 560, 52);
  ctx.fillStyle = '#e8c89a'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(90, -32); ctx.lineTo(90, 32); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(30, -11); ctx.lineTo(30, 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PK.yellow; ctx.fillRect(90, -32, 400, 64); ctx.fillStyle = '#e0c800'; ctx.fillRect(90, 8, 400, 24);
  ctx.fillStyle = '#c8ccd8'; ctx.fillRect(490, -34, 50, 68); ctx.fillStyle = '#ff8aa0'; rrect(ctx, 540, -32, 70, 64, 14); ctx.fill();
  ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(90, -32, 400, 64); ctx.strokeRect(490, -34, 50, 68);
  ctx.restore();
}
// texto escrito a mano: aparece de izquierda a derecha con la punta del lápiz
function writeOn(txt, x, y, size, c, u, font = SANS, it = '') {
  ctx.save(); ctx.font = `${it}900 ${size}px ${font}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const w = ctx.measureText(txt).width;
  ctx.beginPath(); ctx.rect(x - 10, y - size, (w + 20) * clamp(u), size * 2); ctx.clip(); ctx.fillStyle = c; ctx.fillText(txt, x, y); ctx.restore();
  return [x + w * clamp(u), y + size * 0.35];
}
// el temporizador neón 10:00
function timer2D(x, y, s, secs, glow) {
  const m = Math.floor(secs / 60), sc = Math.floor(secs % 60), txt = `${String(m).padStart(2, '0')}:${String(sc).padStart(2, '0')}`;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#0d0f18'; rrect(ctx, -330, -150, 660, 300, 40); ctx.fill(); ctx.strokeStyle = PK.yellow; ctx.lineWidth = 10; rrect(ctx, -312, -132, 624, 264, 30); ctx.stroke();
  ctx.fillStyle = PK.coal; ctx.fillRect(-60, -190, 120, 44); ctx.fillStyle = PK.orange; ctx.fillRect(-40, -206, 80, 22);
  ctx.font = `900 200px ${SANS}`; ctx.letterSpacing = '-6px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = PK.yellow; ctx.shadowBlur = 30 + 30 * glow; ctx.fillStyle = PK.yellow; ctx.fillText(txt, 0, 12); ctx.shadowBlur = 0; ctx.letterSpacing = '0px';
  ctx.restore();
}
function poster(t, set, fr) {
  ctx.save();
  const pk = (t0, tau = 0.25) => (t >= t0 ? pulse(t, t0, tau) : 0);
  const shk = set === 'niuna' ? 8 + 46 * Math.max(pk(T.NIUNA, 0.45), pk(EV.una2, 0.35)) : set === 'wheel' ? 3 + 18 * Math.max(pk(T.WHEEL + 0.05, 0.3), pk(EV.huir, 0.25), pk(EV.cien, 0.3)) : 2 + 12 * Math.max(pk(T.PROTO + 0.05, 0.3), pk(EV.real2, 0.25), pk(EV.mismo, 0.25), pk(EV.negociar + 0.4, 0.25));
  ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'niuna') {
    // Póster Flip #1: naranja eléctrico; ¡NI UNA! monumental en negro con sombra amarilla
    fullBg(PK.orange);
    hazard(150, 60, PK.coal, PK.orange); hazard(H - 230, 60, PK.coal, PK.orange);
    const e = 1 + 0.7 * (1 - easeOut(prog(t, T.NIUNA, T.NIUNA + 0.16))), e2 = 1 + 0.7 * (1 - easeOut(prog(t, EV.una2, EV.una2 + 0.16)));
    for (const [txt, y, ee, on] of [['¡NI', 760, e, true], ['UNA!', 1140, e2, t >= EV.una2 - 0.05]]) {
      if (!on) continue;
      ctx.save(); ctx.translate(540, y); ctx.scale(ee, ee); ctx.rotate(-0.04); ctx.font = `900 400px ${SANS}`; ctx.letterSpacing = '-18px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s = Math.min(1, 860 / ctx.measureText(txt).width); ctx.scale(s, s);
      ctx.fillStyle = PK.yellow; ctx.fillText(txt, 18, 18); ctx.fillStyle = PK.coal; ctx.fillText(txt, 0, 0); ctx.letterSpacing = '0px'; ctx.restore();
    }
    // grietas que salen del golpe
    ctx.strokeStyle = PK.coal; ctx.lineWidth = 7; const r = mulberry32(7); const u = easeOut(prog(t, T.NIUNA, T.NIUNA + 0.25));
    for (let k = 0; k < 9; k++) { let x = 540, y = 950, a = k * 0.7 + r(); ctx.beginPath(); ctx.moveTo(x, y); for (let j = 0; j < 5; j++) { x += Math.cos(a) * 110 * u; y += Math.sin(a) * 110 * u; a += (r() - 0.5) * 0.8; ctx.lineTo(x, y); } ctx.globalAlpha = 0.25; ctx.stroke(); ctx.globalAlpha = 1; }
    RESERVED.push([90, 200, 990, 1700]);
  } else if (set === 'wheel') {
    // Póster Flip #2: papel crema; corre en la rueda de hámster con corbata elegante; catástrofes que flotan sin tocarlo
    fullBg(PK.cream);
    ctx.save(); ctx.globalAlpha = 0.05; ctx.translate(540, 960); ctx.rotate(-0.12); for (let k = -8; k <= 8; k++) txtC('PENSAR · PENSAR · PENSAR', ((k * 260 + t * 60) % 520) - 260, k * 130, 88, PK.coal); ctx.restore();
    const cx = 540, cy = 1040, R = 310, spin = t * 5.2 * (t >= EV.sentado ? 1 + 0.6 * smooth(prog(t, EV.sentado, EV.duele)) : 1);
    wheel2D(cx, cy, R, spin);
    // él corre dentro, abajo, siempre en el mismo sitio
    const p = runInPlace(t, 14), k = 2.0, hip = [cx - 10, cy + R - 28 - supportDepth(p) / MPU * k];
    const tie = t >= EV.traje - 0.1, tieU = easeOut(prog(t, EV.traje - 0.1, EV.traje + 0.15));
    const J = fig(hip, k, p, { mood: t >= EV.cien ? 'shock' : 'focus', fr, after: (Jp) => {
      if (!tie) return; const n = Jp.neck, h = Jp.hip, dx = h[0] - n[0], dy = h[1] - n[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      ctx.save(); ctx.translate(n[0] + ux * 10, n[1] + uy * 10); ctx.rotate(Math.atan2(uy, ux) - Math.PI / 2); ctx.scale(tieU, tieU);
      ctx.fillStyle = PK.orange; ctx.strokeStyle = PK.coal; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.lineTo(7, 18); ctx.lineTo(-7, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-7, 18); ctx.lineTo(7, 18); ctx.lineTo(20, 120); ctx.lineTo(0, 145); ctx.lineTo(-20, 120); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); } });
    stickHead(J);
    // gotas de sudor: el «trabajo»
    if (t >= EV.trabajo) for (let q = 0; q < 3; q++) { const u = ((t * 1.6 + q * 0.33) % 1); ctx.fillStyle = PK.blue; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(J.head[0] + 70 + 40 * u, J.head[1] - 40 - 30 * Math.sin(Math.PI * u) + 60 * u, 10, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    // las catástrofes ficticias flotan alrededor
    const CAT = [['METEORITO', '☄', PK.orange, 250, 600, EV.cien], ['RIDÍCULO', '☹', PK.yellow, 820, 700, EV.cien + 0.35], ['FIN DEL MUNDO', '✺', '#8ab0ff', 330, 1560, EV.cien + 0.7], ['DESPIDO', '✉', PK.yellow, 840, 1500, EV.catastrofes + 0.3]];
    CAT.forEach(([txt, ic, c, x, y, q], i) => { if (t < q) return; const e = easeOut(prog(t, q, q + 0.2)); placard(x + 14 * Math.sin(t * 1.4 + i), y + 18 * Math.sin(t * 1.9 + i * 2), 0.9 * e, 0.12 * Math.sin(t * 1.2 + i), txt, ic, c); });
    if (t >= EV.huir) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.huir, EV.huir + 0.12))); stampMark(540, 560, 1.3 * e, -0.06, t < EV.cien - 0.2 ? 1 : 1 - prog(t, EV.cien - 0.2, EV.cien), '¡ES HUIR!', PK.orange, true); }
    RESERVED.push([110, 470, 970, 1640]);
  } else if (set === 'proto') {
    // el protocolo de 10 minutos: temporizador neón; primerísimo plano del lápiz que tacha el miedo y marca PASO #1
    fullBg(PK.coal);
    ctx.save(); ctx.globalAlpha = 0.07; for (let k = 0; k < 14; k++) txtC('10:00', 540 + ((k % 2) * 300 - 150), 150 + k * 140, 110, PK.yellow); ctx.restore();
    const pg = smooth(prog(t, EV.escribe - 0.25, EV.escribe + 0.15)) * (1 - smooth(prog(t, EV.hazlo - 0.2, EV.hazlo + 0.15)));
    const secs = t < EV.diez ? 600 : Math.max(0, 600 - (t - EV.diez) * 7);
    // el temporizador: grande al centro, luego se encoge a la esquina mientras escribe
    const ts = lerp(1.25, 0.5, pg), tx = lerp(540, 780, pg), ty = lerp(820, 330, pg), tp = 1 + 0.35 * (1 - easeOut(prog(t, T.PROTO, T.PROTO + 0.2)));
    if (pg < 0.98) { const p = breathe(PS.point, t, 0.5), k = 1.25, hip = [210, 1480 - supportDepth(p) / MPU * k]; ctx.globalAlpha = 1 - pg; const J = fig(hip, k, p, { mood: 'fierce', fr }); stickHead(J); ctx.globalAlpha = 1; }
    timer2D(tx, ty, ts * tp, secs, pulse(t, Math.floor(t * 2) / 2, 0.15));
    if (pg > 0.01) {
      // la hoja de la libreta entra desde abajo: el primerísimo plano
      ctx.save(); ctx.translate(0, (1 - pg) * 1300); ctx.rotate(-0.025 * pg);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(110, 490, 880, 950); ctx.fillStyle = PK.cream; ctx.fillRect(95, 470, 880, 950);
      ctx.strokeStyle = 'rgba(37,99,235,0.35)'; ctx.lineWidth = 3; for (let y = 590; y < 1410; y += 90) { ctx.beginPath(); ctx.moveTo(95, y); ctx.lineTo(975, y); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(255,94,0,0.6)'; ctx.beginPath(); ctx.moveTo(190, 470); ctx.lineTo(190, 1420); ctx.stroke();
      let tip = [230, 610];
      tip = writeOn('PEOR ESCENARIO REAL:', 220, 545, 54, PK.coal, prog(t, EV.escribe + 0.1, EV.peor + 0.7));
      if (t >= EV.peor + 0.3) { const q = writeOn('MIEDO', 300, 680, 140, PK.orange, prog(t, EV.peor + 0.3, EV.real2 - 0.1), SANS); if (t < EV.real2) tip = q; }
      if (t >= EV.real2) { const u = easeOut(prog(t, EV.real2, EV.real2 + 0.22)); ctx.strokeStyle = PK.coal; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(270, 710); ctx.lineTo(270 + 520 * u, 650 - 20 * u); ctx.stroke(); tip = [270 + 520 * u, 650 - 20 * u]; }
      if (t >= EV.real2 + 0.35) { const q = writeOn('«me equivoco y aprendo»', 230, 810, 56, PK.blue, prog(t, EV.real2 + 0.35, EV.escribe2 - 0.1), SERIF, 'italic '); if (t < EV.escribe2) tip = q; }
      if (t >= EV.escribe2) { const q = writeOn('PASO #1:', 220, 960, 110, PK.coal, prog(t, EV.escribe2, EV.paso + 0.5)); if (t < EV.paso + 0.5) tip = q; }
      if (t >= EV.paso + 0.5) { const q = writeOn('abrir el archivo', 230, 1090, 70, PK.coal, prog(t, EV.paso + 0.5, EV.mismo - 0.1), SERIF, 'italic '); if (t < EV.mismo) tip = q; }
      if (t >= EV.mismo) { const u = easeOut(prog(t, EV.mismo, EV.mismo + 0.3)); ctx.strokeStyle = PK.yellow; ctx.lineWidth = 16; ctx.beginPath(); ctx.ellipse(440, 960, 280, 100, -0.04, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * u); ctx.stroke(); tip = [440 + 280 * Math.cos(-Math.PI / 2 + 2 * Math.PI * u), 960 + 100 * Math.sin(-Math.PI / 2 + 2 * Math.PI * u)];
        const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.mismo + 0.2, EV.mismo + 0.32))); if (t >= EV.mismo + 0.2) stampMark(740, 1270, 1.2 * e, -0.1, 1, 'HAZLO HOY', PK.orange, true); }
      pencilBig(tip[0] + 6 * Math.sin(t * 30), tip[1] + 4 * Math.cos(t * 26), -0.55, 1.05);
      ctx.restore();
    }
    if (t >= EV.hazlo - 0.1) {
      // la mente negocia: «mejor mañana...» y se tacha
      const q = EV.mente, e = easeOut(prog(t, q, q + 0.2));
      if (t >= q) { ctx.save(); ctx.translate(540, 1300); ctx.scale(e, e); ctx.fillStyle = PK.cream; rrect(ctx, -330, -90, 660, 180, 40); ctx.fill(); ctx.beginPath(); ctx.moveTo(-60, 86); ctx.lineTo(-110, 160); ctx.lineTo(0, 86); ctx.fill(); ctx.font = `italic 700 72px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.coal; ctx.fillText('«mejor mañana…»', 0, 4); ctx.restore(); }
      if (t >= EV.negociar + 0.4) { const u = easeOut(prog(t, EV.negociar + 0.4, EV.negociar + 0.6)); ctx.strokeStyle = PK.orange; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(240, 1220); ctx.lineTo(240 + 600 * u, 1220 + 170 * u); ctx.moveTo(840, 1220); ctx.lineTo(840 - 600 * u, 1220 + 170 * u); ctx.stroke(); }
    }
    RESERVED.push(pg > 0.5 ? [95, 250, 990, 1440] : [110, 600, 970, 1560]);
  }
  ctx.restore();
  grain(1);
}
// overlays sobre el 3D: sello «MUY ANALÍTICO» tachado, las cuatro preguntas que saltan alrededor del disco, los dos bloques 5 MIN > 5 MESES
function overlays(t, set, fr, A) {
  if (set === 'mind' && t >= EV.analitico + 0.1) {
    const q = EV.analitico + 0.1, e = 1 + 0.9 * (1 - easeOut(prog(t, q, q + 0.12)));
    stampMark(540, 560, 1.25 * e, -0.06, 1, '«MUY ANALÍTICO»', PK.cream, false, SERIF, 'italic ');
    if (t >= EV.paralizado - 0.1) { const u = easeOut(prog(t, EV.paralizado - 0.1, EV.paralizado + 0.1)); ctx.strokeStyle = PK.orange; ctx.lineWidth = 24; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(150, 610); ctx.lineTo(150 + 780 * u, 610 - 110 * u); ctx.stroke(); }
    return [130, 460, 950, 660];
  }
  if (set === 'vinyl' && t >= EV.falla - 0.05) {
    const Q = [['¿Y si falla?', EV.falla, 330, 420, -0.08], ['¿Y si se ríen?', EV.rien, 760, 430, 0.07], ['¿Y si pierdo?', EV.pierdo, 340, 1430, 0.05], ['¿Y si no sale perfecto?', EV.perfecto, 590, 1580, -0.05]];
    Q.forEach(([txt, q, x, y, rot], i) => {
      if (t < q - 0.05) return; const e = 1 + 0.6 * (1 - easeOut(prog(t, q - 0.05, q + 0.1))), hop = Math.abs(Math.sin((t - q) * 7 + i)) * 16;
      ctx.save(); ctx.translate(clamp(x, 330, 750), y - hop); ctx.rotate(rot + 0.04 * Math.sin(t * 5 + i)); ctx.scale(e, e);
      ctx.font = `italic 700 66px ${SERIF}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; const w = ctx.measureText(txt).width; const s = Math.min(1, 700 / w); ctx.scale(s, s);
      ctx.fillStyle = 'rgba(8,9,14,0.75)'; rrect(ctx, -w / 2 - 30, -62, w + 60, 124, 20); ctx.fill(); ctx.fillStyle = i % 2 ? PK.yellow : PK.cream; ctx.fillText(txt, 0, 4); ctx.restore();
    });
    return [110, 330, 970, 1650];
  }
  if (set === 'crater' && t >= EV.cinco) {
    const b1 = EV.cinco, b2 = EV.cinco2, e1 = 1 + 0.6 * (1 - easeOut(prog(t, b1, b1 + 0.14))), e2 = 1 + 0.6 * (1 - easeOut(prog(t, b2, b2 + 0.14)));
    ctx.save(); ctx.translate(540, 470); ctx.scale(e1, e1); ctx.rotate(-0.02); ctx.fillStyle = PK.yellow; ctx.fillRect(-400, -95, 800, 190); ctx.font = `900 112px ${SANS}`; ctx.letterSpacing = '-3px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.coal; const s1 = Math.min(1, 760 / ctx.measureText('5 MIN ACCIÓN').width); ctx.scale(s1, s1); ctx.fillText('5 MIN ACCIÓN', 0, 8); ctx.letterSpacing = '0px'; ctx.restore();
    if (t >= b2 - 0.25) { txtC('>', 540, 650, 130, PK.orange, 900, '0px'); }
    if (t >= b2) { ctx.save(); ctx.translate(540, 830); ctx.scale(e2, e2); ctx.rotate(0.02); ctx.fillStyle = 'rgba(8,9,14,0.85)'; ctx.fillRect(-400, -80, 800, 160); ctx.strokeStyle = PK.cream; ctx.lineWidth = 5; ctx.strokeRect(-388, -68, 776, 136); ctx.font = `900 84px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.cream; const s2 = Math.min(1, 740 / ctx.measureText('5 MESES PENSANDO').width); ctx.scale(s2, s2); ctx.fillText('5 MESES PENSANDO', 0, 6); ctx.restore(); }
    return [110, 360, 970, t >= b2 ? 930 : 580];
  }
  if (set === 'final' && t >= FINAL_TITLE_T()) return [110, 220, 970, 680];
  return null;
}
const FINAL_TITLE_T = () => EV.realidad + 0.35;
function drawFinger(tp, t) { }
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { niuna: 'mag', wheel: 'cream', proto: 'dark' };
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
  if (set === 'niuna' || (set === 'vinyl' && t >= EV.falla - 0.1 && t < EV.llevas - 0.05)) return null;
  const idx = SUBS.findIndex((s) => t >= s.t0 && t < s.t1); if (idx < 0) return null;
  const b = SUBS[idx];
  const L = layoutSub(b), bg = bgOf(set, t), C = subColors(bg);
  const sh = shotAt(t).i, prefs = set === 'final' ? ['bottom', 'low', 'top'] : set === 'crater' || set === 'mind' || set === 'shower' || set === 'interro' || set === 'vinyl' ? ['bottom', 'top', 'low'] : set === 'wheel' ? ['top', 'bottom'] : FLAT[set] ? (idx % 2 ? ['bottom', 'top'] : ['top', 'bottom']) : sh % 2 ? ['bottom', 'top', 'low', 'upper'] : ['top', 'bottom', 'upper', 'low'];
  const y = pickZone(L, prefs, [...HEADS, ...RESERVED]);
  const pop = 1 + 0.42 * (1 - easeOut(prog(t, b.t0, b.t0 + 0.1))), a = prog(t, b.t0, b.t0 + 0.035), rot = (idx % 2 ? -1 : 1) * 0.012;
  const x0 = SAFE.left + 20, cx = x0 + L.w / 2, cy = y + L.h / 2, sj = 5 * (1 - prog(t, b.t0, b.t0 + 0.16));
  ctx.save(); ctx.translate(cx + jit(fr, 20, sj), cy + jit(fr, 21, sj)); ctx.rotate(rot); ctx.scale(pop, pop); ctx.translate(-cx, -cy); ctx.globalAlpha = a;
  ctx.font = L.P.serif ? `italic 700 ${L.size}px ${SERIF}` : `900 ${L.size}px ${SANS}`; ctx.letterSpacing = L.P.serif ? '0px' : '-2px'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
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
  ctx.save(); ctx.translate(TEXT_X, 360); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 132px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s = Math.min(1, 830 / ctx.measureText('LA ACCIÓN MATA').width); ctx.scale(s, s);
  for (const [txt, y] of [['LA ACCIÓN MATA', -62], ['LA ANSIEDAD', 62]]) { ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillText(txt, 8, y + 8); ctx.fillStyle = PK.cream; ctx.fillText(txt, 0, y); }
  ctx.letterSpacing = '0px'; ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 580); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.orange; ctx.fillRect(-415, -76, 830, 152);
  ctx.font = `900 120px ${SANS}`; ctx.letterSpacing = '-1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 790 / ctx.measureText('MUÉVETE YA').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.yellow; ctx.fillText('MUÉVETE YA', 0, 6); ctx.letterSpacing = '0px';
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { mind: '#eef2ff', vinyl: '#fff2ec', shower: '#f2f6ff', interro: '#fff8e8', crater: '#fff2ea', final: '#fff8ee' };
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
    if (set === 'mind' || set === 'final') { const p = S(V3(FRAME_X, 1.4, 0)); if (p[2] < 1) hl.push([p[0], p[1], set === 'final' ? 900 : 420, '255,230,120', set === 'final' ? 0.25 + 0.35 * smooth(prog(t, EV.sal - 0.2, EV.sal + 0.5)) : 0.12]); }
    if (set === 'vinyl') { const p = S(V3(VINYL_X + 1.54, REC_Y + 0.05, -0.3)); if (p[2] < 1) hl.push([p[0], p[1], 380, '255,94,0', 0.2 + 0.4 * pulseOn(t, 9.0, 0.4)]); }
    if (set === 'interro' && !(t >= EV.sil[0])) { const p = S(intKey.position); if (p[2] < 1) hl.push([p[0], p[1], 520, '255,230,150', 0.3]); }
    if (set === 'crater') { const p = S(V3(CRATER_X, PIT_Y + 0.6, 0)); if (p[2] < 1) hl.push([p[0], p[1], 700, '255,94,0', 0.2 + 0.3 * pulseOn(t, T.CRATER, 0.8)]); }
    for (const h of hl) halo(...h);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set] || '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    vignette(0.55);
    grain(0.35);
  }
  // destellos: flash crema de 3 cuadros con la primera llamarada; flash lima en la onda expansiva
  for (const [tt, c] of [[EV.ni, '255,94,0'], [T.CRATER, '255,230,0'], [T.PROTO, '245,240,232'], [EV.sal, '255,244,200'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr, null); if (o) RESERVED.push(o); }
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return null; };
  const bdg = (txt, rot, cr, t0, sc = 1) => { const y = bY(60); if (y) RESERVED.push(badge(txt, 540, y, rot, cr, t0, t, fr, sc)); };
  if (set === 'crater' && t >= EV.mata && t < EV.pensar) bdg('[ ANSIEDAD: 0% ]', -0.02, false, EV.mata, 0.9);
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
