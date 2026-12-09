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

// ------------------------------------------------------------------ paleta T6 E04 (negro escenario, magenta neón, lima ácido, papel crema, rojo señal + oro kintsugi)
// claves de color del póster: mag = magenta neón, fire = lima ácido, cyan = oro kintsugi, red = rojo señal
const PK = { coal: '#08070D', mag: '#FF007F', fire: '#C8FF00', cyan: '#FFB703', violet: '#7A0040', cream: '#F5F0E8', gold: '#FFB703', yellow: '#C8FF00', red: '#EC1D16', green: '#C8FF00', orange: '#EC1D16', blue: '#FF007F', lime: '#C8FF00' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const STAD_X = 0, STREET_X = 80, PHONE_X = 160, FL_X = 240, BTN_X = 320;
const neonM = (c, o = 1) => new THREE.MeshBasicMaterial({ color: col(c), transparent: o < 1, opacity: o, toneMapped: false });
const flatTex = (draw, w, h) => { const [c, g] = canvas(w, h); draw(g, w, h); return cvTex(c); };
const W_FONT = '"DejaVu Sans", sans-serif';
const neonSign = (grp, txt, x, y, z, w, h, c, size = 150, ry = 0) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: labelTex([{ t: txt, size, y: Math.round(512 * h / w) + 6, c: '#fffdf4', shadow: c, blur: 34, stroke: c, lw: 10 }], 1024, Math.round(1024 * h / w), { bg: 'rgba(0,0,0,0)' }), transparent: true, toneMapped: false, depthWrite: false }));
  m.position.set(x, y, z); m.rotation.y = ry; grp.add(m); glowSprite(grp, x, y, z + 0.1, w * 1.3, c, 0.28); return m;
};

// ------------------------------------------------------------------ 4a. el estadio de la fama: alfombra roja, la nube-podio, gradas y paparazzi... todo de cartón; detrás, una nave vacía
const STAD_G = new THREE.Group(); scene.add(STAD_G);
const CLOUD_TOP = 1.45, FLATS = [], PAPS = [], FLASHES = [];
let PODIUM = null, SPOTS = [];
function crowdTex(seed, tier) {
  return flatTex((g, w, h) => {
    const r = mulberry32(seed), gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a0624'); gr.addColorStop(1, '#16020e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // filas de público pintado: cabezas, brazos arriba, móviles con la pantalla lima
    for (let row = 0; row < 5; row++) {
      const y = 120 + row * 130;
      for (let x = 20 + (row % 2) * 30; x < w; x += 58 + r() * 14) {
        const c = r() < 0.5 ? '#f5d8e4' : r() < 0.5 ? '#ff7ab8' : '#ffe0c8';
        g.fillStyle = '#2a0418'; g.fillRect(x - 22, y + 18, 44, 120);
        g.fillStyle = c; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill();
        if (r() < 0.45) { g.strokeStyle = c; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 14, y + 30); g.lineTo(x + 26 + r() * 10, y - 40); g.stroke(); if (r() < 0.6) { g.fillStyle = '#C8FF00'; g.fillRect(x + 20, y - 64, 18, 28); } }
      }
    }
    // pancartas de fans
    const B = ['¡TE AMAMOS!', '★ ÍDOLO ★', '¡FIRMA AQUÍ!', '¡LEYENDA!', '¡MÍRAME!'];
    for (let k = 0; k < 2; k++) { const x = 120 + r() * (w - 380), y = 160 + r() * (h - 360), txt = B[(seed + k * 2) % B.length]; g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.2); g.fillStyle = k ? '#C8FF00' : '#F5F0E8'; g.fillRect(0, 0, 300, 90); g.fillStyle = '#08070D'; g.font = `900 46px ${W_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 150, 48); g.restore(); }
    // borde de cartón recortado
    g.strokeStyle = '#c89a68'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
  }, 1024, 768);
}
const cardBackTex = flatTex((g, w, h) => {
  g.fillStyle = '#b08458'; g.fillRect(0, 0, w, h); const r = mulberry32(4);
  for (let y = 0; y < h; y += 10) { g.fillStyle = `rgba(90,60,30,${0.12 + r() * 0.08})`; g.fillRect(0, y, w, 3); }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(60,40,20,${r() * 0.15})`; g.fillRect(r() * w, r() * h, 2 + r() * 20, 2 + r() * 6); }
  g.fillStyle = 'rgba(40,24,10,0.75)'; g.font = `900 70px ${W_FONT}`; g.textAlign = 'center'; g.fillText('CARTÓN · FRÁGIL', w / 2, h / 2); g.font = `900 120px ${W_FONT}`; g.fillText('↑ ↑', w / 2, h / 2 + 140);
}, 1024, 768);
const papTex = flatTex((g, w, h) => {
  // silueta de fotógrafo de cartón: cuerpo, cabeza, la cámara al frente y el flash
  g.fillStyle = '#c89a68'; g.beginPath(); g.ellipse(256, 260, 92, 100, 0, 0, 7); g.fill(); g.fillRect(150, 340, 212, 480); g.fillRect(170, 800, 70, 210); g.fillRect(272, 800, 70, 210);
  g.fillStyle = '#1a0a14'; g.beginPath(); g.ellipse(256, 260, 80, 88, 0, 0, 7); g.fill(); g.fillRect(162, 350, 188, 460); g.fillRect(180, 800, 52, 210); g.fillRect(280, 800, 52, 210);
  g.fillStyle = '#2a2a34'; g.fillRect(300, 250, 150, 100); g.fillStyle = '#08070D'; g.beginPath(); g.arc(450, 300, 46, 0, 7); g.fill(); g.fillStyle = '#ff7ab8'; g.beginPath(); g.arc(450, 300, 20, 0, 7); g.fill();
  g.fillStyle = '#F5F0E8'; g.fillRect(320, 210, 60, 40); g.strokeStyle = '#1a0a14'; g.lineWidth = 22; g.lineCap = 'round'; g.beginPath(); g.moveTo(330, 400); g.lineTo(380, 330); g.stroke();
}, 512, 1024);
{
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 64), stdM('#ffffff', { map: tiled(T_STONE, 18, 18), color: col('#2a0a1e'), roughness: 0.22, metalness: 0.5 })); floor.rotation.x = -Math.PI / 2; floor.position.set(STAD_X, 0, -6); STAD_G.add(floor);
  // la alfombra roja con bordes dorados
  box(STAD_G, stdM('#c8102e', { roughness: 0.95 }), STAD_X - 14, STAD_X + 16, 0, 0.03, -0.85, 0.85);
  for (const z of [-0.86, 0.86]) box(STAD_G, stdM('#FFB703', { metalness: 0.8, roughness: 0.3 }), STAD_X - 14, STAD_X + 16, 0, 0.035, z - 0.03, z + 0.03);
  // postes con cordón de terciopelo (solo detrás de la alfombra, nunca entre la cámara y él)
  const postM = stdM('#FFB703', { metalness: 0.9, roughness: 0.25 }), ropeM = stdM('#FF007F', { roughness: 0.8, emissive: col('#5a0030'), emissiveIntensity: 0.5 });
  for (let k = 0; k < 13; k++) { const x = STAD_X - 9 + k * 1.6; cyl(STAD_G, postM, x, 0, 0.95, -1.15, 0.035, 0.035, 10); const tp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), postM); tp.position.set(x, 0.97, -1.15); STAD_G.add(tp); cyl(STAD_G, postM, x, 0, 0.03, -1.15, 0.14, 0.14, 16); if (k < 12) { const a = V3(x, 0.9, -1.15), b = V3(x + 1.6, 0.9, -1.15), m = V3(x + 0.8, 0.68, -1.15); rod(STAD_G, ropeM, a, m, 0.025, 8); rod(STAD_G, ropeM, m, b, 0.025, 8); } }
  // la nube-podio de la celebridad
  PODIUM = new THREE.Group(); PODIUM.position.set(STAD_X, 0, 0); STAD_G.add(PODIUM);
  const cM = stdM('#ffd6ea', { roughness: 0.9, emissive: col('#ff5aa8'), emissiveIntensity: 0.35 }), r = mulberry32(12);
  for (let k = 0; k < 16; k++) { const a = r() * Math.PI * 2, R = r() * 0.55, s = 0.28 + r() * 0.22, s2 = new THREE.Mesh(new THREE.SphereGeometry(s, 18, 12), cM); s2.position.set(Math.cos(a) * R, CLOUD_TOP - 0.42 - r() * 0.5 + (R < 0.25 ? 0.12 : 0), Math.sin(a) * R * 0.7); PODIUM.add(s2); }
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.12, 24), cM); top.position.set(0, CLOUD_TOP - 0.06, 0); PODIUM.add(top);
  cyl(PODIUM, stdM('#FFB703', { metalness: 0.9, roughness: 0.2 }), 0, 0.03, CLOUD_TOP - 0.5, 0, 0.06, 0.06, 12);
  // las gradas: tres filas de paneles de cartón pintados con público (giran sobre su base y caen hacia atrás)
  [[-5.0, 3.6, 11], [-7.6, 5.6, 23], [-10.4, 7.8, 37]].forEach(([z, h, seed], tier) => {
    const tex = crowdTex(seed, tier);
    for (let k = 0; k < 6; k++) {
      const w = 4.4, x = STAD_X - 13.2 + k * w + w / 2 + (tier % 2) * 0.6, piv = new THREE.Group(); piv.position.set(x, 0.004 + tier * 0.03, z); STAD_G.add(piv);
      const front = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, h), stdM('#ffffff', { map: tex, roughness: 0.85, emissive: col('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.18 })); front.position.set(0, h / 2, 0.012); piv.add(front);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, h), stdM('#ffffff', { map: cardBackTex, roughness: 0.9 })); back.rotation.y = Math.PI; back.position.set(0, h / 2, -0.012); piv.add(back);
      rod(piv, stdM('#6a4a2a'), V3(-w / 3, 0, -1.0), V3(-w / 3, h * 0.8, -0.02), 0.04, 6); rod(piv, stdM('#6a4a2a'), V3(w / 3, 0, -1.0), V3(w / 3, h * 0.8, -0.02), 0.04, 6);
      for (let q = 0; q < 4; q++) { const fl = glowSprite(piv, (q / 3 - 0.5) * (w - 1), 0.8 + ((q * 7 + k * 3) % 5) / 5 * (h - 1.2), 0.06, 0.9, '#ffffff', 0); fl.userData = { ph: (q * 0.37 + k * 0.21 + tier * 0.13) % 1 }; FLASHES.push(fl); }
      FLATS.push({ piv, tier, k, z });
    }
  });
  // la pantalla gigante: CELEBRIDAD (también de cartón)
  {
    const piv = new THREE.Group(); piv.position.set(STAD_X + 1.0, 0.12, -11.6); STAD_G.add(piv);
    const tex = labelTex([{ t: '★ CELEBRIDAD ★', size: 120, y: 200, c: '#C8FF00', shadow: '#C8FF00', blur: 30 }, { t: 'EN VIVO · 1 000 000 ojos', size: 56, y: 330, c: '#F5F0E8' }], 1024, 440, { bg: '#1a0012' });
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.75), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); sc.position.set(0, 9.4, 0.02); piv.add(sc);
    const bk = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 9.4 + 1.5), stdM('#ffffff', { map: cardBackTex })); bk.rotation.y = Math.PI; bk.position.set(0, (9.4 + 1.5) / 2, -0.01); piv.add(bk);
    box(piv, stdM('#2a0a1e', { metalness: 0.5 }), -3.3, 3.3, 7.9, 8.0, -0.01, 0.01); box(piv, stdM('#2a0a1e', { metalness: 0.5 }), -0.15, 0.15, 0, 7.95, -0.01, 0.01);
    glowSprite(piv, 0, 9.4, 0.3, 9, '#FF007F', 0.25);
    FLATS.push({ piv, tier: 3, k: 0, z: -11.6 });
  }
  // paparazzi de cartón a un lado de la alfombra (detrás del cordón)
  for (let k = 0; k < 7; k++) {
    const piv = new THREE.Group(), x = STAD_X - 6.2 + k * 2.0 + (k % 2) * 0.4; piv.position.set(x, 0, -2.0 - (k % 2) * 0.5); STAD_G.add(piv);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.8), new THREE.MeshStandardMaterial({ map: papTex, transparent: true, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide })); m.position.set(0, 0.9, 0); if (x > STAD_X) m.scale.x = -1; piv.add(m);
    const fl = glowSprite(piv, (x > STAD_X ? -1 : 1) * 0.33, 1.32, 0.05, 1.6, '#ffffff', 0); fl.userData = { ph: (k * 0.29) % 1 }; FLASHES.push(fl);
    PAPS.push({ piv, k });
  }
  // torres de focos con conos de luz magenta y lima
  for (const [x, c] of [[-9, '#FF007F'], [9.5, '#C8FF00'], [-4, '#C8FF00'], [5, '#FF007F']]) {
    const z = x * x > 30 ? -3.2 : -19.5, hgt = x * x > 30 ? 7.5 : 12;
    for (const dx of [-0.25, 0.25]) box(STAD_G, metalM, STAD_X + x + dx - 0.05, STAD_X + x + dx + 0.05, 0, hgt, z - 0.05, z + 0.05);
    for (let y = 0.8; y < hgt; y += 0.9) rod(STAD_G, metalM, V3(STAD_X + x - 0.25, y, z), V3(STAD_X + x + 0.25, y + 0.45, z), 0.02, 4);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 0.5, 16), stdM('#15151c', { metalness: 0.7 })); head.position.set(STAD_X + x, hgt + 0.2, z); STAD_G.add(head);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, hgt, 32, 1, true), new THREE.MeshBasicMaterial({ color: col(c), transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    const from = V3(STAD_X + x, hgt + 0.1, z), to = V3(STAD_X + x * 0.15, 0, 0), dir = to.clone().sub(from); cone.position.copy(from.clone().add(dir.clone().multiplyScalar(0.5))); cone.quaternion.setFromUnitVectors(V3(0, -1, 0), dir.clone().normalize()); cone.scale.set(1, dir.length() / hgt, 1);
    STAD_G.add(cone); SPOTS.push({ cone, base: 0.07 });
  }
  // la nave vacía de verdad: muro de ladrillo, andamios y una bombilla desnuda
  box(STAD_G, stdM('#ffffff', { map: tiled(T_WALL, 12, 4), color: col('#3a2a34'), roughness: 0.9 }), STAD_X - 30, STAD_X + 30, 0, 16, -24, -23.6);
  for (let k = 0; k < 7; k++) { const x = STAD_X - 18 + k * 6; box(STAD_G, metalM, x - 0.06, x + 0.06, 0, 9, -23.0, -22.88); box(STAD_G, metalM, x - 0.06, x + 0.06, 0, 9, -23.5, -23.38); for (const y of [3, 6, 9]) box(STAD_G, metalM, x - 3, x + 3, y - 0.05, y + 0.05, -23.25, -23.15); }
  rod(STAD_G, stdM('#0a0a0e'), V3(STAD_X - 8, 16, -16), V3(STAD_X - 8, 6.2, -16), 0.012, 4);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), neonM('#fff2c8')); bulb.position.set(STAD_X - 8, 6.1, -16); STAD_G.add(bulb); glowSprite(STAD_G, STAD_X - 8, 6.1, -16, 3, '#ffd8a0', 0.5);
  // el portón abierto al fondo (salida del final)
  box(STAD_G, neonM('#fff2c8'), STAD_X + 16, STAD_X + 16.2, 0, 5, -3.5, 1.5);
  glowSprite(STAD_G, STAD_X + 15.8, 2.5, -1, 12, '#FFB703', 0.35);
}
const stKey = new THREE.SpotLight(col('#ffe8f4'), 0, 24, 0.5, 0.5, 1.2); stKey.position.set(STAD_X + 1, 9, 5); stKey.target.position.set(STAD_X, 1.2, 0); STAD_G.add(stKey, stKey.target);
const stM = plight(STAD_G, '#FF007F', 0, 16, STAD_X - 3, 3, 2), stL = plight(STAD_G, '#C8FF00', 0, 14, STAD_X + 3.5, 2.5, 1.5), stG = plight(STAD_G, '#FFB703', 0, 30, STAD_X + 6, 4, 3, 1.0);

// ------------------------------------------------------------------ 4b. la calle: acera, fachadas con neones (PIZZA, TACOS, BANCO), farolas, parada de bus, edificios al fondo y la lupa gigante
const STREET_G = new THREE.Group(); scene.add(STREET_G);
const WALK_Y = 0.12;
let LUPA = null;
{
  const sideTex = flatTex((g, w, h) => { g.fillStyle = '#5a5660'; g.fillRect(0, 0, w, h); const r = mulberry32(8); for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.06})`; g.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 5); } g.strokeStyle = 'rgba(20,18,24,0.6)'; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); } }, 256, 256);
  sideTex.wrapS = sideTex.wrapT = THREE.RepeatWrapping; sideTex.repeat.set(24, 4);
  box(STREET_G, stdM('#ffffff', { map: sideTex, roughness: 0.6, metalness: 0.15 }), STREET_X - 16, STREET_X + 16, 0, WALK_Y, -2.4, 1.3);
  box(STREET_G, stdM('#8a8690', { roughness: 0.5 }), STREET_X - 16, STREET_X + 16, 0, WALK_Y + 0.01, 1.22, 1.38);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), stdM('#ffffff', { map: tiled(T_ROCK, 10, 3), color: col('#1a1820'), roughness: 0.35, metalness: 0.3 })); road.rotation.x = -Math.PI / 2; road.position.set(STREET_X, 0.001, 7.3); STREET_G.add(road);
  for (let k = 0; k < 12; k++) box(STREET_G, neonM('#C8FF00', 0.8), STREET_X - 16 + k * 3, STREET_X - 14.6 + k * 3, 0.003, 0.006, 4.2, 4.32);
  // fachadas: cinco locales con vitrina iluminada, toldo y neón
  const SH = [['PIZZA', '#EC1D16', '#ffd8a0'], ['BANCO', '#FFB703', '#c8d8ff'], ['TACOS', '#C8FF00', '#ffe0b0'], ['FLORES', '#FF007F', '#ffd0e8'], ['CAFÉ', '#F5F0E8', '#ffe8c8']];
  SH.forEach(([name, c, glass], i) => {
    const x0 = STREET_X - 12 + i * 4.8, x1 = x0 + 4.6;
    box(STREET_G, stdM('#ffffff', { map: tiled(T_WALL, 2, 2), color: col(i % 2 ? '#3a2a40' : '#2a2030'), roughness: 0.85 }), x0, x1, 0, 6.5, -3.0, -2.6);
    const wt = flatTex((g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, glass); gr.addColorStop(1, '#3a2030'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(40,20,30,0.55)'; for (let k = 0; k < 3; k++) g.fillRect(30, 90 + k * 110, w - 60, 14);
      const r = mulberry32(50 + i); for (let k = 0; k < 18; k++) { g.fillStyle = [c, '#F5F0E8', '#3a2a40', '#FFB703'][k % 4]; g.fillRect(40 + r() * (w - 110), 46 + Math.floor(k / 6) * 110, 26 + r() * 30, 40 + r() * 10); }
      g.fillStyle = 'rgba(20,10,20,0.85)'; g.fillRect(0, h - 120, w, 120); g.fillStyle = 'rgba(20,10,20,0.9)'; g.beginPath(); g.arc(w * 0.7, h - 150, 34, 0, 7); g.fill(); g.fillRect(w * 0.7 - 30, h - 120, 60, 120);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(w * 0.1, 0); g.lineTo(w * 0.3, 0); g.lineTo(w * 0.15, h); g.lineTo(-w * 0.05, h); g.closePath(); g.fill();
      g.fillStyle = c; g.font = `900 40px ${W_FONT}`; g.textAlign = 'left'; g.fillText('ABIERTO', 30, h - 60);
    }, 512, 300);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.9), new THREE.MeshStandardMaterial({ map: wt, emissive: col('#ffffff'), emissiveMap: wt, emissiveIntensity: 0.4, roughness: 0.15, metalness: 0.2 })); win.position.set((x0 + x1) / 2 - 0.4, 1.35, -2.58); STREET_G.add(win);
    box(STREET_G, stdM('#15151c', { metalness: 0.6 }), (x0 + x1) / 2 - 2.05, (x0 + x1) / 2 + 1.25, 0.35, 0.42, -2.6, -2.5);
    box(STREET_G, stdM('#1a1a22'), x1 - 1.0, x1 - 0.25, 0, 2.3, -2.6, -2.56);
    // toldo a rayas
    const aw = flatTex((g, w, h) => { for (let k = 0; k < 10; k++) { g.fillStyle = k % 2 ? c : '#F5F0E8'; g.fillRect(k * w / 10, 0, w / 10, h); } }, 256, 64);
    const awn = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.9), stdM('#ffffff', { map: aw, roughness: 0.8, side: THREE.DoubleSide })); awn.position.set((x0 + x1) / 2, 2.75, -2.2); awn.rotation.x = -0.9; STREET_G.add(awn);
    neonSign(STREET_G, name, (x0 + x1) / 2, 3.75, -2.55, 1.9, 0.5, c, 190);
    // ventanas del primer piso
    for (const dx of [-1.3, 0, 1.3]) { const wv = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.1), stdM('#2a2030', { emissive: col(((i + dx * 3 + 9) | 0) % 3 ? '#c87a50' : '#3a3050'), emissiveIntensity: 0.45 })); box(STREET_G, stdM('#15151c'), (x0 + x1) / 2 + dx - 0.46, (x0 + x1) / 2 + dx + 0.46, 4.4, 4.46, -2.6, -2.45); wv.position.set((x0 + x1) / 2 + dx, 5.0, -2.58); STREET_G.add(wv); }
  });
  // edificios lejanos con ventanas
  const city = new THREE.Mesh(new THREE.PlaneGeometry(80, 26), new THREE.MeshBasicMaterial({ map: T_CITY, toneMapped: false, fog: false })); city.position.set(STREET_X, 11, -16); STREET_G.add(city);
  // farolas, banco, papelera, boca de riego y la parada de bus con su anuncio
  for (const x of [-10, -3.5, 3, 9.5]) { cyl(STREET_G, metalM, STREET_X + x, WALK_Y, 3.6, -2.1, 0.06, 0.05, 10); rod(STREET_G, metalM, V3(STREET_X + x, 3.55, -2.1), V3(STREET_X + x + 0.6, 3.7, -1.7), 0.04, 6); const l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), neonM('#fff0c8')); l.position.set(STREET_X + x + 0.62, 3.62, -1.68); STREET_G.add(l); glowSprite(STREET_G, STREET_X + x + 0.62, 3.6, -1.68, 2.4, '#ffd8a0', 0.45); }
  box(STREET_G, woodM, STREET_X + 5.0, STREET_X + 6.6, WALK_Y + 0.42, WALK_Y + 0.48, -2.35, -1.95); for (const x of [5.1, 6.5]) box(STREET_G, metalM, STREET_X + x - 0.03, STREET_X + x + 0.03, WALK_Y, WALK_Y + 0.42, -2.3, -2.0);
  cyl(STREET_G, stdM('#2a5a3a', { metalness: 0.4 }), STREET_X - 6.6, WALK_Y, WALK_Y + 0.75, -2.15, 0.22, 0.25, 14);
  cyl(STREET_G, stdM('#EC1D16', { metalness: 0.4, roughness: 0.4 }), STREET_X + 1.6, WALK_Y, WALK_Y + 0.55, -2.2, 0.1, 0.12, 12);
  box(STREET_G, metalM, STREET_X - 9.2, STREET_X - 9.15, WALK_Y, WALK_Y + 2.4, -2.45, -2.4);
  const ad = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.8), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'NADIE', size: 120, y: 300, c: '#08070D' }, { t: 'TE MIRA', size: 100, y: 440, c: '#FF007F' }, { t: '(en serio)', size: 54, y: 600, c: '#08070D', wt: 700 }], 600, 900, { bg: '#C8FF00' }), toneMapped: false })); ad.position.set(STREET_X - 8.5, WALK_Y + 1.3, -2.42); STREET_G.add(ad);
  // la lupa gigante: aro cromado, cristal azulado y mango negro
  LUPA = new THREE.Group(); STREET_G.add(LUPA);
  const chrome = stdM('#FFB703', { metalness: 0.5, roughness: 0.25, emissive: col('#b06a00'), emissiveIntensity: 0.35 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.07, 14, 48), chrome); LUPA.add(ring);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.74, 48), new THREE.MeshStandardMaterial({ color: col('#bcd8ff'), transparent: true, opacity: 0.18, roughness: 0.02, metalness: 0.4, depthWrite: false, side: THREE.DoubleSide })); LUPA.add(glass);
  rod(LUPA, stdM('#15151c', { roughness: 0.4 }), V3(0.55, -0.55, 0), V3(1.25, -1.25, 0), 0.07, 12);
  const glare = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.55, 32, 1, 0.4, 1.0), new THREE.MeshBasicMaterial({ color: col('#ffffff'), transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false })); glare.position.z = 0.01; LUPA.add(glare);
}
const strKey = new THREE.DirectionalLight(col('#ffe0f0'), 0); strKey.position.set(STREET_X + 4, 8, 6); strKey.target.position.set(STREET_X, 0, 0); STREET_G.add(strKey, strKey.target);
const strM = plight(STREET_G, '#FF007F', 0, 14, STREET_X - 4, 3, 1), strL = plight(STREET_G, '#C8FF00', 0, 12, STREET_X + 4, 2.5, 1.5);

// ------------------------------------------------------------------ 4c. el cuarto del creador: un teléfono gigante como escenario, aro de luz, trípode, cohete PROYECTO y la cáscara de plátano
const PHONE_G = new THREE.Group(); scene.add(PHONE_G);
const SCREEN_Y = 0.22;
let ROCKET = null, BANANA = null, PH_SCREEN = null;
const PH_C = canvas(768, 1024);
function drawPhoneUI(t, prog0) {
  const [c, g] = PH_C, w = 768, h = 1024;
  g.fillStyle = '#0d0a14'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#F5F0E8'; g.font = `700 34px ${W_FONT}`; g.textAlign = 'left'; g.fillText('9:41', 40, 54); g.textAlign = 'right'; g.fillText('▮▮▮ 100%', w - 40, 54);
  // la publicación: miniatura magenta con su silueta y la barra de subida
  g.fillStyle = '#FF007F'; g.fillRect(60, 110, w - 120, 520); g.fillStyle = '#08070D'; g.beginPath(); g.arc(w / 2, 300, 60, 0, 7); g.fill(); g.fillRect(w / 2 - 12, 360, 24, 150); g.lineWidth = 22; g.strokeStyle = '#08070D'; g.lineCap = 'round'; g.beginPath(); g.moveTo(w / 2, 400); g.lineTo(w / 2 + 90, 330); g.moveTo(w / 2, 400); g.lineTo(w / 2 - 80, 450); g.moveTo(w / 2, 505); g.lineTo(w / 2 - 60, 600); g.moveTo(w / 2, 505); g.lineTo(w / 2 + 60, 600); g.stroke();
  g.fillStyle = '#F5F0E8'; g.font = `900 60px ${W_FONT}`; g.textAlign = 'left'; g.fillText('MI VIDEO', 70, 700);
  g.fillStyle = '#2a2234'; g.fillRect(70, 740, w - 140, 34); g.fillStyle = '#C8FF00'; g.fillRect(70, 740, (w - 140) * clamp(prog0), 34);
  g.fillStyle = '#F5F0E8'; g.font = `700 36px ${W_FONT}`; g.fillText(prog0 < 1 ? `SUBIENDO… ${Math.round(prog0 * 100)}%` : '¡PUBLICADO!  ♥ 0', 70, 830);
  g.fillStyle = '#EC1D16'; g.beginPath(); g.arc(w - 100, 830, 18, 0, 7); g.fill(); g.fillStyle = '#F5F0E8'; g.font = `900 30px ${W_FONT}`; g.textAlign = 'right'; g.fillText('EN VIVO', w - 130, 841);
  for (let k = 0; k < 5; k++) { g.fillStyle = k === 2 ? '#C8FF00' : '#5a5068'; g.beginPath(); g.arc(110 + k * 137, 960, k === 2 ? 34 : 22, 0, 7); g.fill(); }
  if (PH_SCREEN) PH_SCREEN.material.map.needsUpdate = true;
}
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), stdM('#ffffff', { map: tiled(T_WOOD, 5, 4), color: col('#3a2a30'), roughness: 0.45 })); fl.rotation.x = -Math.PI / 2; fl.position.set(PHONE_X, 0, -1); PHONE_G.add(fl);
  // pared de fondo: paneles acústicos, tiras LED magenta / lima y el neón EN VIVO
  box(PHONE_G, stdM('#ffffff', { map: tiled(T_WALL, 6, 2), color: col('#1c1424') }), PHONE_X - 8, PHONE_X + 8, 0, 5, -4.4, -4.2);
  for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) { const x = PHONE_X - 6.6 + i * 0.62, y = 1.2 + j * 0.62; if (i > 3 && i < 7 && j > 1) continue; box(PHONE_G, stdM((i + j) % 2 ? '#2a1a34' : '#221430', { roughness: 1 }), x, x + 0.56, y, y + 0.56, -4.2, -4.08); }
  for (const [y, c] of [[0.3, '#FF007F'], [4.6, '#C8FF00']]) box(PHONE_G, neonM(c), PHONE_X - 8, PHONE_X + 8, y, y + 0.05, -4.19, -4.16);
  neonSign(PHONE_G, '● EN VIVO', PHONE_X - 3.9, 3.95, -4.15, 2.6, 0.7, '#EC1D16', 170);
  // estantería con figuritas y una planta
  box(PHONE_G, woodM, PHONE_X + 2.4, PHONE_X + 5.6, 2.2, 2.26, -4.15, -3.8); box(PHONE_G, woodM, PHONE_X + 2.4, PHONE_X + 5.6, 3.2, 3.26, -4.15, -3.8);
  [['#FF007F', 0.3], ['#C8FF00', 0.22], ['#FFB703', 0.36], ['#F5F0E8', 0.26]].forEach(([c, h], i) => box(PHONE_G, stdM(c, { roughness: 0.4 }), PHONE_X + 2.6 + i * 0.7, PHONE_X + 2.82 + i * 0.7, 2.26, 2.26 + h, -4.05, -3.88));
  cyl(PHONE_G, stdM('#c86a3a'), PHONE_X + 6.6, 0, 0.5, -3.6, 0.25, 0.3, 16); const pl = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), stdM('#3a8a4a', { roughness: 0.8 })); pl.position.set(PHONE_X + 6.6, 0.95, -3.6); PHONE_G.add(pl);
  // el teléfono gigante: carcasa negra, bisel cromado y la pantalla encendida
  box(PHONE_G, stdM('#111016', { metalness: 0.6, roughness: 0.25 }), PHONE_X - 1.7, PHONE_X + 1.7, 0, SCREEN_Y - 0.005, -3.4, 1.15);
  box(PHONE_G, stdM('#c8ccd8', { metalness: 0.95, roughness: 0.15 }), PHONE_X - 1.72, PHONE_X + 1.72, 0.08, 0.12, -3.42, 1.17);
  drawPhoneUI(0, 0); const sTex = cvTex(PH_C[0]);
  PH_SCREEN = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 4.15), new THREE.MeshBasicMaterial({ map: sTex, toneMapped: false })); PH_SCREEN.rotation.x = -Math.PI / 2; PH_SCREEN.position.set(PHONE_X, SCREEN_Y, -1.12); PHONE_G.add(PH_SCREEN);
  glowSprite(PHONE_G, PHONE_X, 0.6, -1.1, 6, '#FF007F', 0.18);
  // aro de luz y trípode con el móvil que lo graba
  const RLX = PHONE_X + 2.2, TPX = PHONE_X + 1.3, TPZ = -0.7;
  const rl = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 12, 48), neonM('#fff6ea')); rl.position.set(RLX, 1.85, -2.0); rl.rotation.y = -0.6; PHONE_G.add(rl); glowSprite(PHONE_G, RLX, 1.85, -1.9, 2.6, '#fff0e0', 0.5);
  cyl(PHONE_G, metalM, RLX, 0, 1.22, -2.0, 0.03, 0.03, 8);
  for (const a of [0, 2.1, 4.2]) rod(PHONE_G, metalM, V3(RLX, 0.5, -2.0), V3(RLX + Math.cos(a) * 0.45, 0, -2.0 + Math.sin(a) * 0.45), 0.02, 6);
  for (const a of [0.5, 2.6, 4.7]) rod(PHONE_G, metalM, V3(TPX, SCREEN_Y + 0.85, TPZ), V3(TPX + Math.cos(a) * 0.3, SCREEN_Y, TPZ + Math.sin(a) * 0.3), 0.018, 6);
  box(PHONE_G, stdM('#111016', { metalness: 0.5 }), TPX - 0.05, TPX + 0.05, SCREEN_Y + 0.85, SCREEN_Y + 1.3, TPZ - 0.15, TPZ + 0.15);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), neonM('#EC1D16')); lens.position.set(TPX - 0.06, SCREEN_Y + 1.22, TPZ); PHONE_G.add(lens); glowSprite(PHONE_G, TPX - 0.06, SCREEN_Y + 1.22, TPZ, 0.3, '#EC1D16', 0.8);
  // escritorio con monitor y pósters en la pared
  box(PHONE_G, woodM, PHONE_X - 5.6, PHONE_X - 3.0, 0.75, 0.8, -3.9, -3.0); for (const [x, z] of [[-5.5, -3.8], [-3.1, -3.8], [-5.5, -3.1], [-3.1, -3.1]]) box(PHONE_G, metalM, PHONE_X + x - 0.03, PHONE_X + x + 0.03, 0, 0.75, z - 0.03, z + 0.03);
  const mon = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7), new THREE.MeshBasicMaterial({ map: labelTex([{ t: '▶ EDITANDO', size: 70, y: 120, c: '#C8FF00' }, { t: '▮▮▮▮▮▮▯▯', size: 60, y: 230, c: '#FF007F' }], 512, 300, { bg: '#120a1c' }), toneMapped: false })); mon.position.set(PHONE_X - 4.3, 1.25, -3.6); PHONE_G.add(mon); box(PHONE_G, stdM('#111016'), PHONE_X - 4.95, PHONE_X - 3.65, 0.88, 1.62, -3.68, -3.62); glowSprite(PHONE_G, PHONE_X - 4.3, 1.25, -3.4, 2.2, '#C8FF00', 0.2);
  for (const [x, txt, c] of [[-1.2, 'SÍGUEME', '#FF007F'], [0.6, '1M', '#C8FF00']]) { const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.4), new THREE.MeshBasicMaterial({ map: labelTex([{ t: txt, size: txt.length > 3 ? 78 : 110, y: 380, c: '#08070D' }, { t: '★', size: 200, y: 170, c: '#08070D' }], 440, 560, { bg: c }), toneMapped: false })); pm.position.set(PHONE_X + x, 3.0, -4.05); PHONE_G.add(pm); }
  // el cohete PROYECTO
  ROCKET = new THREE.Group(); PHONE_G.add(ROCKET);
  cyl(ROCKET, stdM('#F5F0E8', { roughness: 0.4 }), 0, 0, 0.62, 0, 0.13, 0.13, 18);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 18), stdM('#FF007F', { roughness: 0.4 })); nose.position.y = 0.77; ROCKET.add(nose);
  for (const a of [0, 2.1, 4.2]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.16), stdM('#C8FF00')); f.position.set(Math.cos(a) * 0.14, 0.1, Math.sin(a) * 0.14); f.rotation.y = -a; ROCKET.add(f); }
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.42), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'PROYECTO', size: 64, y: 128, c: '#08070D', x: 128 }], 256, 256, { bg: '#F5F0E8' }), toneMapped: false, transparent: true })); lab.rotation.z = Math.PI / 2; lab.position.set(0, 0.32, 0.135); ROCKET.add(lab);
  ROCKET.userData.flame = glowSprite(ROCKET, 0, -0.1, 0, 0.8, '#FFB703', 0);
  // la cáscara de plátano
  BANANA = new THREE.Group(); PHONE_G.add(BANANA);
  const bM = stdM('#ffd84a', { roughness: 0.55, emissive: col('#806000'), emissiveIntensity: 0.25 }), tipM = stdM('#5a3a14');
  for (const a of [0.3, 2.4, 4.5]) { const pg = new THREE.Group(); pg.rotation.y = a; const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.2, 4, 8), bM); p.rotation.z = Math.PI / 2 - 0.2; p.scale.set(1, 1, 0.55); p.position.set(0.14, 0.03, 0); pg.add(p); const tp = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), tipM); tp.position.set(0.26, 0.055, 0); pg.add(tp); BANANA.add(pg); }
  const bb = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.1, 4, 10), bM); bb.position.y = 0.09; BANANA.add(bb); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.05, 8), tipM); st.position.y = 0.19; BANANA.add(st);
}
const phKey = new THREE.SpotLight(col('#fff0f6'), 0, 14, 0.6, 0.5, 1.2); phKey.position.set(PHONE_X + 2.4, 3.6, 2.6); phKey.target.position.set(PHONE_X, 0.9, -0.5); PHONE_G.add(phKey, phKey.target);
const phM = plight(PHONE_G, '#FF007F', 0, 10, PHONE_X - 2.4, 2.2, 0.8), phL = plight(PHONE_G, '#C8FF00', 0, 9, PHONE_X + 2.0, 1.6, 1.2), phS = plight(PHONE_G, '#d8c8ff', 0, 5, PHONE_X, 0.9, -0.8);

// ------------------------------------------------------------------ 4d. el corte del edificio: abajo, penumbra, sofás y los que se burlan; arriba, obra con luz lima y oro: los que construyen
const FLOORS_G = new THREE.Group(); scene.add(FLOORS_G);
const SLAB_Y = 3.0, TOP_Y = 3.3, RISE = TOP_Y / 12, RUN = 0.36, ST_X0 = FL_X + 0.95, ST_X1 = ST_X0 + 12 * RUN;
const stairY = (x) => (x < ST_X0 ? 0 : x >= ST_X1 ? TOP_Y : (Math.floor((x - ST_X0) / RUN) + 1) * RISE);
let FL_TV = null;
{
  const conc = stdM('#ffffff', { map: tiled(T_WALL, 6, 2), color: col('#2a2228'), roughness: 0.9 });
  // planta baja (penumbra): suelo, pared, sofás, tele, palomitas y el neón JA JA JA
  const f0 = new THREE.Mesh(new THREE.PlaneGeometry(20, 6), stdM('#ffffff', { map: tiled(T_STONE, 8, 3), color: col('#2a2026'), roughness: 0.7 })); f0.rotation.x = -Math.PI / 2; f0.position.set(FL_X + 1, 0, -0.5); FLOORS_G.add(f0);
  box(FLOORS_G, conc, FL_X - 9, FL_X + 11, 0, SLAB_Y, -3.2, -3.0);
  const sofaM = stdM('#4a1a3a', { roughness: 0.95 }), sofa = (cx) => { box(FLOORS_G, sofaM, cx - 1.1, cx + 1.1, 0, 0.45, -2.5, -1.75); box(FLOORS_G, sofaM, cx - 1.1, cx + 1.1, 0.45, 1.0, -2.75, -2.45); for (const s of [-1, 1]) box(FLOORS_G, sofaM, cx + s * 1.1 - 0.14, cx + s * 1.1 + 0.14, 0, 0.7, -2.75, -1.75); };
  sofa(FL_X - 4.4); sofa(FL_X - 1.9);
  box(FLOORS_G, stdM('#15151c'), FL_X - 7.6, FL_X - 6.2, 0, 0.6, -2.9, -2.4); FL_TV = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.95), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'JA JA JA', size: 120, y: 200, c: '#FF007F', shadow: '#FF007F', blur: 20 }], 640, 380, { bg: '#0c1430' }), toneMapped: false })); FL_TV.position.set(FL_X - 6.9, 1.2, -2.95); FLOORS_G.add(FL_TV);
  glowSprite(FLOORS_G, FL_X - 6.9, 1.2, -2.7, 3, '#6a8aff', 0.35);
  cyl(FLOORS_G, stdM('#EC1D16'), FL_X - 3.15, 0, 0.42, -1.4, 0.14, 0.17, 14); for (let k = 0; k < 8; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), stdM('#fff4d8')); p.position.set(FL_X - 3.15 + Math.cos(k) * 0.08, 0.44 + (k % 3) * 0.03, -1.4 + Math.sin(k) * 0.08); FLOORS_G.add(p); }
  for (let k = 0; k < 5; k++) cyl(FLOORS_G, stdM(k % 2 ? '#C8FF00' : '#8a8a9a', { metalness: 0.7 }), FL_X - 5.6 + k * 0.9, 0, 0.14, -1.3 - (k % 2) * 0.3, 0.035, 0.035, 10);
  neonSign(FLOORS_G, 'JA JA JA', FL_X - 3.2, 2.35, -2.98, 2.6, 0.6, '#FF007F', 170);
  // la losa con el hueco de la escalera
  box(FLOORS_G, stdM('#3a3440', { roughness: 0.8 }), FL_X - 9, ST_X0 - 0.05, SLAB_Y, TOP_Y, -3.2, 1.1);
  box(FLOORS_G, stdM('#3a3440', { roughness: 0.8 }), ST_X1 + 0.05, FL_X + 11, SLAB_Y, TOP_Y, -3.2, 1.1);
  box(FLOORS_G, stdM('#3a3440', { roughness: 0.8 }), ST_X0 - 0.05, ST_X1 + 0.05, SLAB_Y, TOP_Y, -3.2, -0.75);
  box(FLOORS_G, neonM('#C8FF00', 0.9), FL_X - 9, FL_X + 11, TOP_Y - 0.03, TOP_Y, 1.1, 1.13);
  // la escalera: doce peldaños de hormigón con canto lima y barandilla detrás
  for (let k = 0; k < 12; k++) { const x0 = ST_X0 + k * RUN; box(FLOORS_G, stdM('#4a4450', { roughness: 0.8 }), x0, x0 + RUN, 0, (k + 1) * RISE, -0.7, 0.4); box(FLOORS_G, neonM('#C8FF00', 0.7), x0, x0 + 0.03, (k + 1) * RISE - 0.03, (k + 1) * RISE, -0.7, 0.4); }
  rod(FLOORS_G, metalM, V3(ST_X0, 0.95, -0.68), V3(ST_X1, TOP_Y + 0.95, -0.68), 0.025, 8);
  for (let k = 0; k <= 12; k += 3) rod(FLOORS_G, metalM, V3(ST_X0 + k * RUN, k * RISE, -0.68), V3(ST_X0 + k * RUN, k * RISE + 0.95, -0.68), 0.02, 6);
  // planta de arriba: obra iluminada, muro con ventanales, andamio, vigas de oro kintsugi, mesa de planos, focos de obra y el neón EN OBRA
  const f1 = new THREE.Mesh(new THREE.PlaneGeometry(20, 4.3), stdM('#ffffff', { map: tiled(T_WOOD, 8, 2), color: col('#c8b898'), roughness: 0.6 })); f1.rotation.x = -Math.PI / 2; f1.position.set(FL_X + 1, TOP_Y + 0.002, -1.05); FLOORS_G.add(f1);
  box(FLOORS_G, stdM('#ffffff', { map: tiled(T_WALL, 6, 2), color: col('#e8e0c8'), roughness: 0.8 }), FL_X - 9, FL_X + 11, TOP_Y, TOP_Y + 3.4, -3.2, -3.0);
  for (let k = 0; k < 6; k++) { const wv = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: T_CITY, toneMapped: false })); wv.position.set(FL_X - 6.5 + k * 3.2, TOP_Y + 1.9, -2.98); FLOORS_G.add(wv); box(FLOORS_G, stdM('#2a2a34'), FL_X - 7.35 + k * 3.2, FL_X - 5.65 + k * 3.2, TOP_Y + 1.05, TOP_Y + 1.1, -2.98, -2.9); }
  neonSign(FLOORS_G, 'EN OBRA', FL_X + 1.4, TOP_Y + 2.95, -2.97, 2.4, 0.55, '#C8FF00', 170);
  const goldM = stdM('#ffffff', { map: T_GOLD, metalness: 0.7, roughness: 0.3, emissive: col('#ff9a20'), emissiveIntensity: 0.25 });
  // estructura dorada a medio construir (izquierda) y bloques apilados (derecha)
  for (let k = 0; k < 4; k++) box(FLOORS_G, goldM, FL_X - 5.6 + k * 1.2, FL_X - 5.45 + k * 1.2, TOP_Y, TOP_Y + 2.6, -2.6, -2.45);
  box(FLOORS_G, goldM, FL_X - 5.7, FL_X - 1.65, TOP_Y + 2.55, TOP_Y + 2.7, -2.62, -2.43);
  for (let k = 0; k < 3; k++) box(FLOORS_G, goldM, FL_X - 5.6, FL_X - 1.75, TOP_Y + 0.6 + k * 0.7, TOP_Y + 0.68 + k * 0.7, -2.58, -2.47);
  [[7.0, 0], [7.65, 0], [8.3, 0], [7.3, 1], [7.95, 1], [7.6, 2]].forEach(([x, row]) => box(FLOORS_G, goldM, FL_X + x, FL_X + x + 0.6, TOP_Y + row * 0.42, TOP_Y + row * 0.42 + 0.4, -2.5, -2.0));
  box(FLOORS_G, woodM, FL_X + 9.0, FL_X + 10.3, TOP_Y + 0.8, TOP_Y + 0.85, -2.7, -1.9); for (const [x, z] of [[9.05, -2.65], [10.25, -2.65], [9.05, -1.95], [10.25, -1.95]]) box(FLOORS_G, metalM, FL_X + x - 0.03, FL_X + x + 0.03, TOP_Y, TOP_Y + 0.8, z - 0.03, z + 0.03);
  const bp = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.75), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'PLANO', size: 70, y: 90, c: '#F5F0E8' }, { t: '▭ ▭ ▭', size: 90, y: 220, c: '#9ad0ff' }], 512, 320, { bg: '#1a3a8a' }), toneMapped: false })); bp.rotation.x = -Math.PI / 2; bp.position.set(FL_X + 9.65, TOP_Y + 0.86, -2.3); FLOORS_G.add(bp);
  for (const x of [-7.6, -0.6, 5.8]) { cyl(FLOORS_G, metalM, FL_X + x, TOP_Y, TOP_Y + 1.8, -2.75, 0.03, 0.03, 8); const lp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.2), stdM('#FFB703', { metalness: 0.4 })); lp.position.set(FL_X + x, TOP_Y + 1.9, -2.7); FLOORS_G.add(lp); glowSprite(FLOORS_G, FL_X + x, TOP_Y + 1.9, -2.5, 2.2, '#fff2b0', 0.55); }
  // techo, gancho de grúa y el cielo nocturno por encima
  box(FLOORS_G, stdM('#3a3440'), FL_X - 9, FL_X + 11, TOP_Y + 3.4, TOP_Y + 3.6, -3.2, 1.1);
  rod(FLOORS_G, stdM('#15151c'), V3(FL_X + 3.2, TOP_Y + 3.4, -1.8), V3(FL_X + 3.2, TOP_Y + 2.2, -1.8), 0.015, 4); const hook = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 8, 16, Math.PI * 1.4), stdM('#FFB703', { metalness: 0.8 })); hook.position.set(FL_X + 3.2, TOP_Y + 2.1, -1.8); FLOORS_G.add(hook);
  // muro lateral izquierdo cortado
  box(FLOORS_G, conc, FL_X - 9.2, FL_X - 9.0, 0, TOP_Y + 3.6, -3.2, 1.1);
}
const flLow = plight(FLOORS_G, '#6a5aff', 0, 9, FL_X - 3, 2.2, 0.5), flLowM = plight(FLOORS_G, '#FF007F', 0, 8, FL_X - 3.2, 1.8, -2.2);
const flTop = new THREE.SpotLight(col('#fff4d0'), 0, 16, 0.75, 0.5, 1.2); flTop.position.set(FL_X + 2, TOP_Y + 3.2, 2); flTop.target.position.set(FL_X + 2, TOP_Y, -1.5); FLOORS_G.add(flTop, flTop.target);
const flTopL = plight(FLOORS_G, '#C8FF00', 0, 12, FL_X + 6, TOP_Y + 2.0, 0.5), flTopG = plight(FLOORS_G, '#FFB703', 0, 12, FL_X - 3.5, TOP_Y + 2.0, 0.5);

// ------------------------------------------------------------------ 4e. la arena del botón: suelo de rejilla lima, pilares de neón, pantalla LED, el pedestal y el botón PUBLICAR, las ondas expansivas y el cronómetro de 15 s
const BTN_G = new THREE.Group(); scene.add(BTN_G);
const BTN_CX = BTN_X + 0.6, BTN_TOP = 0.98;
let BTN_CAP = null, WAVES = [], WATCH = null;
{
  const grid = flatTex((g, w, h) => { g.fillStyle = '#0a0610'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(200,255,0,0.55)'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * w / 8, 0); g.lineTo(i * w / 8, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 8); g.lineTo(w, i * h / 8); g.stroke(); } }, 256, 256);
  grid.wrapS = grid.wrapT = THREE.RepeatWrapping; grid.repeat.set(12, 12);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(24, 64), stdM('#ffffff', { map: grid, roughness: 0.25, metalness: 0.5, emissive: col('#ffffff'), emissiveMap: grid, emissiveIntensity: 0.35 })); fl.rotation.x = -Math.PI / 2; fl.position.set(BTN_X, 0, -3); BTN_G.add(fl);
  for (let k = 0; k < 14; k++) { const a = Math.PI * (0.05 + 0.9 * k / 13), x = BTN_X + Math.cos(a) * 11, z = -3 - Math.sin(a) * 9; box(BTN_G, stdM('#15151c', { metalness: 0.6 }), x - 0.18, x + 0.18, 0, 6, z - 0.18, z + 0.18); box(BTN_G, neonM(k % 2 ? '#FF007F' : '#C8FF00'), x - 0.03, x + 0.03, 0.2, 5.8, z + 0.18, z + 0.22); }
  const led = new THREE.Mesh(new THREE.PlaneGeometry(14, 4.5), new THREE.MeshBasicMaterial({ map: ledTex([['PUBLICAR', 512, 150, 170], ['▶ ▶ ▶', 512, 300, 100]], 1024, 384, '255,0,127'), toneMapped: false })); led.position.set(BTN_X, 4.6, -11.5); BTN_G.add(led);
  glowSprite(BTN_G, BTN_X, 4.6, -11, 16, '#FF007F', 0.22);
  // arco de truss por encima
  for (let k = 0; k <= 20; k++) { const a = Math.PI * k / 20, x = BTN_X + Math.cos(a) * 7, y = Math.sin(a) * 6.5; const b = V3(x, y, -5); if (k < 20) { const a2 = Math.PI * (k + 1) / 20; rod(BTN_G, metalM, b, V3(BTN_X + Math.cos(a2) * 7, Math.sin(a2) * 6.5, -5), 0.06, 6); } }
  // el pedestal y el botón rojo
  cyl(BTN_G, stdM('#1a1a22', { metalness: 0.7, roughness: 0.3 }), BTN_CX, 0, 0.82, 0, 0.5, 0.42, 32);
  cyl(BTN_G, neonM('#C8FF00'), BTN_CX, 0.3, 0.34, 0, 0.465, 0.465, 32);
  cyl(BTN_G, stdM('#c8ccd8', { metalness: 0.95, roughness: 0.15 }), BTN_CX, 0.82, 0.88, 0, 0.47, 0.47, 32);
  const capTex = labelTex([{ t: 'PUBLICAR', size: 92, y: 256, c: '#F5F0E8', shadow: '#08070D', blur: 10 }], 512, 512, { bg: '#EC1D16' });
  BTN_CAP = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.12, 32), [stdM('#EC1D16', { emissive: col('#EC1D16'), emissiveIntensity: 0.4, roughness: 0.3 }), new THREE.MeshStandardMaterial({ map: capTex, emissive: col('#ffffff'), emissiveMap: capTex, emissiveIntensity: 0.45, roughness: 0.3 }), stdM('#EC1D16')]);
  BTN_CAP.position.set(BTN_CX, BTN_TOP - 0.06, 0); BTN_CAP.rotation.y = -Math.PI / 2; BTN_G.add(BTN_CAP);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), new THREE.MeshBasicMaterial({ map: labelTex([{ t: '[ PUBLICAR ]', size: 80, y: 82, c: '#C8FF00' }], 640, 160, { bg: '#08070D' }), toneMapped: false })); plate.position.set(BTN_CX, 0.6, 0.47); BTN_G.add(plate);
  glowSprite(BTN_G, BTN_CX, BTN_TOP, 0, 1.6, '#EC1D16', 0.35);
  // ondas expansivas: tres anillos (magenta, lima, oro)
  for (const c of ['#FF007F', '#C8FF00', '#FFB703']) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 96), new THREE.MeshBasicMaterial({ color: col(c), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.rotation.x = Math.PI / 2; m.position.set(BTN_CX, 0.08, 0); BTN_G.add(m); WAVES.push(m); }
  // el cronómetro de 15 s que flota y estalla
  WATCH = new THREE.Group(); BTN_G.add(WATCH);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 40), stdM('#c8ccd8', { metalness: 0.95, roughness: 0.15 })); body.rotation.x = Math.PI / 2; WATCH.add(body);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.48, 40), new THREE.MeshBasicMaterial({ map: flatTex((g, w, h) => { g.fillStyle = '#08070D'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); g.strokeStyle = '#EC1D16'; g.lineWidth = 26; g.beginPath(); g.arc(256, 256, 210, -Math.PI / 2, -Math.PI / 2 + Math.PI * 0.5); g.stroke(); g.fillStyle = '#C8FF00'; g.font = `900 170px ${W_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('15s', 256, 270); }, 512, 512), toneMapped: false })); face.position.z = 0.081; WATCH.add(face);
  cyl(WATCH, stdM('#c8ccd8', { metalness: 0.95 }), 0, 0.55, 0.7, 0, 0.06, 0.06, 12); const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16), stdM('#EC1D16')); knob.position.y = 0.73; WATCH.add(knob);
  WATCH.userData.glow = glowSprite(WATCH, 0, 0, 0.2, 2.2, '#C8FF00', 0.35);
}
const btKey = new THREE.SpotLight(col('#fff0f6'), 0, 16, 0.55, 0.5, 1.2); btKey.position.set(BTN_X + 2, 6, 4); btKey.target.position.set(BTN_X + 0.3, 0.8, 0); BTN_G.add(btKey, btKey.target);
const btM = plight(BTN_G, '#FF007F', 0, 12, BTN_X - 2.5, 2.4, 1.5), btL = plight(BTN_G, '#C8FF00', 0, 12, BTN_X + 3, 2.0, 1.2), btR = plight(BTN_G, '#EC1D16', 0, 4, BTN_CX, 1.4, 0.6);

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

const T = { END: 65.4, STREET: 6.62, NOENTI: 17.55, PHONE: 19.2, QUINCE: 25.33, SCALE: 29.0, FLOORS: 40.6, BUTTON: 48.24, FINAL: 59.8 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['stadium', 0], ['street', 'STREET'], ['noenti', 'NOENTI'], ['phone', 'PHONE'], ['quince', 'QUINCE'], ['scale', 'SCALE'], ['floors', 'FLOORS'], ['button', 'BUTTON'], ['final', 'FINAL']];
function setAt(t) { let s = 'stadium'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { noenti: 1, quince: 1, scale: 1 };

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
  // T6 E04: la diva en la nube, el resbalón y el sentón, presionar el botón, los que se ríen sentados y señalan, martillazos
  diva: { lean: -6, head: -14, ua_l: -40, fa_l: 84, ua_r: 150, fa_r: 24, th_l: -8, sh_l: 0, th_r: 14, sh_r: -10 },
  slipAir: { lean: -34, head: 10, ua_l: 120, fa_l: 30, ua_r: 140, fa_r: 20, th_l: 70, sh_l: -10, th_r: 92, sh_r: -20 },
  fallSit: { lean: -12, head: -6, ua_l: -34, fa_l: 10, ua_r: -40, fa_r: 8, th_l: 86, sh_l: -2, th_r: 84, sh_r: 0 },
  pressBtn: { lean: 24, head: 22, ua_l: 10, fa_l: 30, ua_r: 64, fa_r: -6, th_l: -14, sh_l: -6, th_r: 16, sh_r: -10 },
  sitLaugh: { lean: -18, head: -24, ua_l: 30, fa_l: 110, ua_r: 86, fa_r: 0, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitLaugh2: { lean: 14, head: -8, ua_l: 40, fa_l: 100, ua_r: 50, fa_r: 110, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  hammerUp: { lean: 6, head: 16, ua_l: 40, fa_l: 50, ua_r: 160, fa_r: 30, th_l: -10, sh_l: 0, th_r: 12, sh_r: -4 },
  hammerDown: { lean: 20, head: 24, ua_l: 40, fa_l: 50, ua_r: 64, fa_r: 8, th_l: -10, sh_l: 0, th_r: 12, sh_r: -4 },
};
// ciclo de caminar sin IK para los transeúntes (vistos de perfil, de lejos)
function walkCyc(ph) { const s = Math.sin(ph), c = Math.cos(ph); return { lean: 5, head: 3, ua_l: -24 * s, fa_l: 22, ua_r: 24 * s, fa_r: 22, th_l: 26 * s, sh_l: -8 - 30 * Math.max(0, -c), th_r: -26 * s, sh_r: -8 - 30 * Math.max(0, c) }; }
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
// ------------------------------------------------------------------ coreografía del héroe (T6 E04): la diva en la nube que se cae, la calle donde nadie lo mira, el teléfono-escenario y el resbalón,
// la subida por la escalera desde los que se burlan hasta los que construyen, el botón PUBLICAR y la salida de perfil por el estadio vacío
const AW = { plan: null }, PW = { plan: null }, SW = { plan: null };
const WALK_X0 = STAD_X - 3.2, WALK_STRIDE = 0.62;
const STAIR_X0 = ST_X0 - RUN / 2, PH_X0 = PHONE_X - 0.2, BAN_X = PHONE_X - 0.2 + 2 * 0.28 + 0.02;
function buildPlans() {
  AW.plan = walkPlan(EV.steps.walk, WALK_X0, WALK_STRIDE, () => 0.03, true);
  SW.plan = walkPlan(EV.steps.stairs, STAIR_X0, RUN, stairY, true);
  PW.plan = walkPlan([21.85, 0.3, 2], PH_X0, 0.28, () => SCREEN_Y, false);
}
const POP_T = () => EV.bajate - 0.05, FALL0 = () => EV.bajate + 0.02, FALL1 = () => EV.bajate + 0.5;
const SLIP0 = () => EV.ridiculo - 0.12, SLIP1 = () => EV.ridiculo + 0.3;
const PRESS_T = () => T.BUTTON + 0.02, BOOM_T = () => EV.segundos3;
// brillo kintsugi: nace con el DROP del botón y ya no se apaga
const kin = (t) => (t < T.BUTTON ? 0 : clamp(0.35 + 0.65 * smooth(prog(t, T.BUTTON + 0.6, T.BUTTON + 2.0))));
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0, shades: false });
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'stadium') {
    // la diva saluda desde su nube; el pinchazo la revienta, cae a la alfombra y el estadio de cartón se desploma detrás
    x = STAD_X; z = 0; r.shades = true;
    if (t < FALL0()) {
      p = breathe(PS.diva, t, 0.6); p.ua_r += 14 * Math.sin(t * 7); p.fa_r += 10 * Math.sin(t * 7 + 1);
      if (t >= POP_T()) p = mix(p, PS.slipAir, smooth(prog(t, POP_T(), FALL0())));
      y = CLOUD_TOP + supportDepth(PS.diva) + 0.02; plant(x, CLOUD_TOP, z); r.mood = t >= POP_T() ? 'shock' : 'diva';
    } else if (t < FALL1()) {
      const u = prog(t, FALL0(), FALL1()); p = mix(PS.slipAir, PS.land, smooth(prog(u, 0.6, 1)));
      const top = CLOUD_TOP + supportDepth(PS.diva) + 0.02, bot = 0.03 + supportDepth(PS.land) + 0.02;
      y = lerp(top + 0.15 * Math.sin(Math.PI * Math.min(u * 2, 1)) * (u < 0.5 ? 1 : 0), bot, u * u); x = STAD_X + 0.12 * u; r.mood = 'shock';
    } else {
      x = STAD_X + 0.12; const rec = smooth(prog(t, FALL1() + 0.25, FALL1() + 0.85));
      p = mix(breathe(PS.land, t, 0.4), breathe(PS.stand, t, 0.6), rec);
      if (t >= EV.nadie - 0.1) { p = mix(p, breathe(PS.lookUp, t, 0.5), smooth(prog(t, EV.nadie - 0.1, EV.nadie + 0.3))); r.fs = t >= EV.nadie + 0.35 ? -1 : 1; }
      y = 0.03 + supportDepth(p) + 0.02; plant(x, 0.03, z); r.mood = t >= EV.nadie ? 'shock' : 'hurt';
    }
  } else if (set === 'street') {
    // posa para un estadio imaginario bajo la lupa; luego la gente pasa sin mirarlo
    x = STREET_X; z = 0.5; r.shades = t < EV.nadie2;
    if (t < EV.nadie2) { p = breathe(PS.diva, t, 0.5); p.ua_r = 40 + 8 * Math.sin(t * 2); p.fa_r = 100; p.head = -18; r.mood = 'diva'; }
    else {
      const d = smooth(prog(t, EV.nadie2, EV.nadie2 + 0.5)); p = mix(PS.diva, breathe(PS.stand, t, 0.6), d);
      if (t >= EV.noche - 0.3) p = mix(p, breathe(PS.shrug, t, 0.5), smooth(prog(t, EV.noche - 0.3, EV.noche + 0.1)));
      const looks = [EV.verdad + 1.2, EV.gente, EV.ex - 0.2, EV.cenar]; let k = 0; looks.forEach((q) => { if (t >= q) k++; }); r.fs = k % 2 ? -1 : 1;
      r.mood = t >= EV.gente ? 'unsure' : 'shock';
    }
    y = WALK_Y + supportDepth(p) + 0.02; plant(x, WALK_Y, z);
  } else if (set === 'phone') {
    // graba, lanza el cohete PROYECTO, pisa el plátano y cae sentado sobre la pantalla
    z = 0; const pl = PW.plan;
    if (t < SLIP0()) {
      if (t < pl.t0 - 0.05) {
        x = PH_X0; p = breathe(PS.stand, t, 0.6);
        if (t >= EV.publicas - 0.2) p = mix(p, breathe(PS.point, t, 0.4), smooth(prog(t, EV.publicas - 0.2, EV.publicas + 0.1)) * (1 - smooth(prog(t, EV.lanzas - 0.1, EV.lanzas + 0.2))));
        if (t >= EV.lanzas - 0.1) { p = mix(p, breathe(PS.lookUp, t, 0.5), smooth(prog(t, EV.lanzas - 0.1, EV.lanzas + 0.25))); p.ua_r = lerp(p.ua_r, 150, smooth(prog(t, EV.lanzas, EV.lanzas + 0.25))); }
        y = SCREEN_Y + supportDepth(p) + 0.02; plant(x, SCREEN_Y, z); r.mood = t >= EV.lanzas ? 'proud' : t >= EV.publicas ? 'excited' : 'focus';
      } else { const o = walkActor(r, pl, t, PS.walkProud); x = o.x; y = o.y; p = o.p; r.mood = 'proud'; }
    } else {
      const u = prog(t, SLIP0(), SLIP1()), xs = BAN_X + 0.05;
      x = xs + 0.25 * smooth(u); const sitY = SCREEN_Y + Math.max(0.04, supportDepth(PS.fallSit) + 0.02), stY = SCREEN_Y + supportDepth(PS.stand) + 0.02;
      p = u < 0.5 ? mix(PS.walkProud, PS.slipAir, smooth(u * 2)) : mix(PS.slipAir, PS.fallSit, smooth((u - 0.5) * 2));
      y = lerp(stY + 0.25 * Math.sin(Math.PI * Math.min(1, u * 1.6)), sitY, smooth(prog(u, 0.3, 1)));
      if (t >= SLIP1()) { p = breathe(PS.fallSit, t, 0.4); y = sitY; if (t >= EV.sabes - 0.2) { p.head = lerp(p.head, -14, smooth(prog(t, EV.sabes - 0.2, EV.sabes + 0.2))); } }
      r.mood = t < SLIP1() + 0.3 ? 'shock' : t >= EV.sil[0] ? 'numb' : t >= EV.sabes ? 'unsure' : 'hurt'; r.pull = 0.2;
    }
  } else if (set === 'floors') {
    // abajo se ríen de él; se gira, sube los doce peldaños sin mirar atrás y llega a la obra de arriba
    const pl = SW.plan; z = 0;
    if (t < pl.t0 - 0.05) {
      x = STAIR_X0; const turn = t >= EV.abajo - 0.2; p = turn ? mix(breathe(PS.hunch, t, 0.5), breathe(PS.stand, t, 0.5), smooth(prog(t, EV.abajo - 0.2, EV.abajo + 0.3))) : breathe(PS.hunch, t, 0.5);
      p.lean = lerp(p.lean, 8, turn ? 0 : 0.6); r.fs = turn ? 1 : -1; y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = turn ? 'focus' : 'hurt';
    } else { const o = walkActor(r, pl, t, PS.walkProud); x = o.x; y = o.y; p = o.p; r.mood = 'fierce'; if (t > pl.FE[pl.FE.length - 1].t + 0.1) { p = mix(p, breathe(PS.power, t, 0.5), smooth(prog(t, pl.FE[pl.FE.length - 1].t + 0.1, pl.FE[pl.FE.length - 1].t + 0.5))); r.mood = 'proud'; } }
    r.pull = 0.25;
  } else if (set === 'button') {
    // ¡DROP!: el dedo presiona PUBLICAR; la onda expansiva; el reto; el gancho que revienta el cronómetro de 15 s; imparable
    x = BTN_X; z = 0; r.pull = 0.55;
    const pr = smooth(prog(t, T.BUTTON - 0.05, PRESS_T())) * (1 - smooth(prog(t, PRESS_T() + 0.6, PRESS_T() + 0.95)));
    p = mix(breathe(PS.power, t, 0.5), PS.pressBtn, Math.max(pr, t < PRESS_T() + 0.6 ? 1 : 0) * (1 - smooth(prog(t, PRESS_T() + 0.6, PRESS_T() + 0.95))));
    if (pr > 0.01 || t < PRESS_T() + 0.6) { const dn = 0.12 * (1 - smooth(prog(t, T.BUTTON - 0.05, PRESS_T()))) - 0.035 * smooth(prog(t, PRESS_T(), PRESS_T() + 0.06)); r.ikW.push({ side: 'r', amt: Math.max(pr, t < PRESS_T() + 0.6 ? 1 : 0), w: V3(BTN_CX - 0.08, BTN_TOP + 0.03 + dn, 0) }); }
    if (t >= EV.haz - 0.2 && t < EV.sube - 0.2) p = mix(p, breathe(PS.fists, t, 0.6), smooth(prog(t, EV.haz - 0.2, EV.haz + 0.1)));
    const ticks = [EV.sube, EV.manda, EV.pregunta, EV.intenta]; for (const q of ticks) { const u = smooth(prog(t, q, q + 0.12)) * (1 - smooth(prog(t, q + 0.3, q + 0.55))); if (u > 0) p = mix(p, PS.swat, u); }
    if (t >= EV.sube - 0.2 && t < EV.sobrevive - 0.2) p = mix(p, breathe(PS.fists, t, 0.5), 0.5);
    if (t >= EV.sobrevive - 0.2) p = mix(p, breathe(PS.lookUp, t, 0.5), smooth(prog(t, EV.sobrevive - 0.2, EV.sobrevive + 0.3)) * (1 - smooth(prog(t, BOOM_T() - 0.3, BOOM_T() - 0.1))));
    { const u = smooth(prog(t, BOOM_T() - 0.25, BOOM_T())) * (1 - smooth(prog(t, BOOM_T() + 0.35, BOOM_T() + 0.7))); if (u > 0) p = mix(p, PS.upper, u); }
    if (t >= BOOM_T() + 0.5) p = mix(p, breathe(PS.power, t, 0.5), smooth(prog(t, BOOM_T() + 0.5, BOOM_T() + 0.9)));
    if (t >= EV.imparable - 0.1) p = mix(p, breathe(PS.victory, t, 0.6), smooth(prog(t, EV.imparable - 0.1, EV.imparable + 0.3)));
    y = supportDepth(p) + 0.02; plant(x, 0, z);
    r.mood = t >= EV.imparable ? 'proud' : t >= BOOM_T() - 0.3 ? 'fierce' : t >= EV.sube ? 'proud' : 'fierce';
  } else if (set === 'final') {
    // de perfil por la alfombra del estadio vacío: que hablen lo que quieran
    if (t < EV.steps.walk[0] - 0.08) { x = WALK_X0; p = breathe(PS.stand, t, 0.5); p.head -= 6; y = 0.03 + supportDepth(p) + 0.02; plant(x, 0.03, z); r.mood = 'proud'; }
    else {
      const o = walkActor(r, AW.plan, t, PS.walkProud); x = o.x; y = o.y; p = o.p; r.mood = 'proud';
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
  if (o.shades) {
    // gafas de diva: montura negra rectangular con reflejo magenta
    const sx = hx + f * hr * 0.36, sy = hy - hr * 0.14;
    ctx.fillStyle = '#08070D'; rrect(ctx, sx - hr * 0.3, sy - hr * 0.16, hr * 0.6, hr * 0.3, hr * 0.08); ctx.fill();
    ctx.strokeStyle = '#08070D'; ctx.lineWidth = hr * 0.07; ctx.beginPath(); ctx.moveTo(sx - f * hr * 0.3, sy - hr * 0.06); ctx.lineTo(hx - f * hr * 0.3, hy - hr * 0.2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,0,127,0.8)'; ctx.beginPath(); ctx.moveTo(sx - hr * 0.2, sy - hr * 0.1); ctx.lineTo(sx - hr * 0.08, sy - hr * 0.1); ctx.lineTo(sx - hr * 0.18, sy + hr * 0.08); ctx.lineTo(sx - hr * 0.28, sy + hr * 0.08); ctx.closePath(); ctx.fill();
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

MOOD.diva = { smile: 0.45, brow: -0.3 };
MOOD.laughing = { laugh: true, open: 0.9 };

// ------------------------------------------------------------------ los transeúntes de la calle (de perfil, mirando su móvil; nunca a él) y tres de ellos con su burbuja: DEUDAS, SU EX, ¿PIZZA O TACOS?
const PEDS = [
  { tc: 8.6, xc: -2.4, v: 0.9, z: -1.75 }, { tc: 9.8, xc: 2.6, v: -1.05, z: -1.6 }, { tc: 10.6, xc: -1.0, v: 1.0, z: -1.7 }, { tc: 11.3, xc: 1.6, v: -0.9, z: -1.85 },
  { tc: 12.4, xc: -0.3, v: 0.95, z: -1.75 }, { tc: 13.1, xc: 2.9, v: -0.85, z: -1.65 },
  { tc: 14.3, xc: -1.25, v: 0.8, z: -1.6, bub: 0 }, { tc: 15.75, xc: 0.9, v: -0.75, z: -1.8, bub: 1 }, { tc: 17.05, xc: -0.7, v: 0.8, z: -1.6, bub: 2 },
  { tc: 16.1, xc: 2.4, v: -0.95, z: -1.7 }, { tc: 12.0, xc: -3.6, v: 0.9, z: -1.85 },
];
const BUB_TXT = ['[ DEUDAS ]', '[ SU EX ]', '[ ¿PIZZA O TACOS? ]'];
const ST_PED = { color: '#5a4a64', back: '#3a2e44', ink: '#08070D', glow: 'rgba(255,0,127,0.18)', rim: { col: 'rgba(255,0,127,0.7)', dx: -1.4, dy: -1.4, wid: 1.6, blur: 4, a: 0.8 } };
const ST_MOCK = { color: '#4a3a56', back: '#2e2238', ink: '#08070D', glow: 'rgba(120,100,255,0.2)', rim: { col: 'rgba(140,120,255,0.75)', dx: 1.4, dy: -1.4, wid: 1.6, blur: 4, a: 0.8 } };
const ST_BUILD = { color: '#fff0c8', back: '#e2c890', ink: '#2a1808', glow: 'rgba(200,255,0,0.35)', rim: { col: 'rgba(200,255,0,0.9)', dx: 1.6, dy: -1.4, wid: 2, blur: 6, a: 1 }, seed: 31 };
let BUBS = [];
// martillo pequeño en la mano derecha de los que construyen
function hammerSmall(J, ppm) {
  const h = J.ha_r, e = J.el_r, dx = h[0] - e[0], dy = h[1] - e[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#6a4020'; ctx.lineWidth = ppm * 0.03; ctx.beginPath(); ctx.moveTo(h[0] - ux * ppm * 0.05, h[1] - uy * ppm * 0.05); ctx.lineTo(h[0] + ux * ppm * 0.22, h[1] + uy * ppm * 0.22); ctx.stroke();
  ctx.strokeStyle = '#2a2a34'; ctx.lineWidth = ppm * 0.07; const hx = h[0] + ux * ppm * 0.22, hy = h[1] + uy * ppm * 0.22; ctx.beginPath(); ctx.moveTo(hx - uy * ppm * 0.08, hy + ux * ppm * 0.08); ctx.lineTo(hx + uy * ppm * 0.06, hy - ux * ppm * 0.06); ctx.stroke(); ctx.restore();
}
function phoneHold(J, ppm) { const h = J.ha_r; ctx.save(); ctx.fillStyle = '#15151c'; ctx.fillRect(h[0] - ppm * 0.03, h[1] - ppm * 0.09, ppm * 0.06, ppm * 0.11); ctx.fillStyle = '#C8FF00'; ctx.fillRect(h[0] - ppm * 0.022, h[1] - ppm * 0.08, ppm * 0.044, ppm * 0.08); ctx.restore(); }

// ------------------------------------------------------------------ el mundo: la nube que revienta, flashes, el estadio de cartón que cae, la lupa, la pantalla que sube el video, el cohete, el plátano, el botón y las ondas, el cronómetro
function updateWorld(t, set) {
  STAD_G.visible = set === 'stadium' || set === 'final'; STREET_G.visible = set === 'street'; PHONE_G.visible = set === 'phone'; FLOORS_G.visible = set === 'floors'; BTN_G.visible = set === 'button';
  if (STAD_G.visible) {
    const fin = set === 'final';
    const pu = prog(t, POP_T(), POP_T() + 0.16); PODIUM.visible = !fin && pu < 1; PODIUM.scale.setScalar(1 + 0.5 * easeOut(pu)); PODIUM.children.forEach((m) => { if (m.material) { m.material.transparent = pu > 0; m.material.opacity = 1 - pu; } });
    FLATS.forEach((f, i) => { const t0 = EV.nadie + 0.02 + 0.16 * f.tier + 0.06 * ((f.k * 7) % 6), u = fin ? 1 : prog(t, t0, t0 + 0.6), e = u < 1 ? easeIn(u) : 1, bounce = u >= 1 && !fin ? 0.06 * Math.exp(-(t - t0 - 0.6) / 0.12) * Math.sin((t - t0 - 0.6) * 30) : 0; f.piv.rotation.x = -Math.PI / 2 * e + bounce; });
    PAPS.forEach((p) => { const t0 = EV.nadie - 0.08 + 0.07 * p.k, u = fin ? 1 : prog(t, t0, t0 + 0.45); p.piv.rotation.x = -Math.PI / 2 * (u < 1 ? easeIn(u) : 1); });
    const on = !fin && t < EV.nadie + 0.2 ? 1 : 0;
    FLASHES.forEach((f) => { const ph = (t * 1.9 + f.userData.ph) % 1; f.material.opacity = on * (ph < 0.06 ? 0.95 * (1 - ph / 0.06) : 0); });
    SPOTS.forEach((s, i) => { s.cone.material.opacity = fin ? 0.0 : t < EV.nadie + 0.3 ? s.base * (0.8 + 0.2 * Math.sin(t * 5 + i)) : s.base * 0.15; });
  }
  if (STREET_G.visible) {
    const go = prog(t, EV.nadie2 - 0.15, EV.nadie2 + 0.6);
    LUPA.visible = go < 1; LUPA.position.set(STREET_X + 0.62 + 4 * easeIn(go), 2.0 + 0.06 * Math.sin(t * 2.2) + 3 * easeIn(go), 0.75); LUPA.rotation.set(0.1, -0.35 + 0.06 * Math.sin(t * 1.6), 0.25 + 1.2 * go); LUPA.position.z = 1.05; LUPA.scale.setScalar(1 - 0.5 * go);
  }
  if (PHONE_G.visible) {
    const up = t < EV.publicas ? 0 : Math.round(100 * prog(t, EV.publicas, EV.lanzas - 0.1)) / 100;
    if (PH_SCREEN.userData.up !== up) { drawPhoneUI(t, up); PH_SCREEN.userData.up = up; }
    const lt = t - (EV.lanzas + 0.1), ly = lt > 0 ? 0.3 * lt + 3.2 * lt * lt : 0;
    ROCKET.position.set(PHONE_X - 0.95 + (lt > 0 ? 0.25 * lt : 0), SCREEN_Y + ly, -0.75); ROCKET.rotation.z = lt > 0 ? -0.08 * Math.min(1, lt) : 0; ROCKET.visible = ly < 14;
    ROCKET.userData.flame.material.opacity = lt > 0 ? 0.9 * (0.8 + 0.2 * Math.sin(t * 60)) : 0; ROCKET.userData.flame.scale.setScalar(lt > 0 ? 0.9 + 0.2 * Math.sin(t * 47) : 0.8);
    const bs = prog(t, SLIP0(), SLIP0() + 0.5); BANANA.position.set(BAN_X + 0.9 * easeOut(bs), SCREEN_Y + 0.25 * Math.sin(Math.PI * bs), 0.05); BANANA.rotation.y = 8 * easeOut(bs);
  }
  if (FLOORS_G.visible) { FL_TV.material.color.setScalar(0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 7)); }
  if (BTN_G.visible) {
    const dn = smooth(prog(t, PRESS_T(), PRESS_T() + 0.06)) * (1 - smooth(prog(t, PRESS_T() + 0.6, PRESS_T() + 0.8)));
    BTN_CAP.position.y = BTN_TOP - 0.06 - 0.035 * dn;
    WAVES.forEach((m, i) => { const t0 = T.BUTTON + 0.05 + 0.2 * i, u = prog(t, t0, t0 + 1.3); m.visible = t >= t0 && u < 1; m.scale.setScalar(0.3 + 13 * easeOut(u)); m.material.opacity = 0.9 * (1 - u); m.position.y = 0.06 + 0.4 * i * (1 - u); });
    const wa = smooth(prog(t, EV.sobrevive - 0.3, EV.sobrevive + 0.3));
    WATCH.visible = wa > 0 && t < BOOM_T(); WATCH.scale.setScalar(Math.max(0.001, wa * (1 + 0.15 * pulseOn(t, EV.quince3, 0.2)))); WATCH.position.set(BTN_X + 0.25, 2.55 + 0.06 * Math.sin(t * 2.5), -0.35); WATCH.rotation.set(0.05 * Math.sin(t * 1.7), -0.25 + 0.15 * Math.sin(t * 1.1), 0.08 * Math.sin(t * 6) * prog(t, EV.quince3 - 0.3, BOOM_T()));
  }
}
function postActor(t, set, A, J) { }
// los otros: transeúntes en la calle; abajo los que se ríen en el sofá, arriba los que construyen
function drawMockers(t, fr, set) {
  PL[1].m.visible = false; PL[3].m.visible = false; PL[4].m.visible = false; PLW.m.visible = false; BUBS = [];
  if (set === 'street') {
    const figs = PEDS.map((q, i) => {
      const x = STREET_X + q.xc + q.v * (t - q.tc), ph = (x - STREET_X) / 0.52 * Math.PI * Math.sign(q.v), p = walkCyc(ph), phone = i % 3 !== 1;
      if (phone) { p.ua_r = 30; p.fa_r = 80; p.head = 22; }
      const hipY = WALK_Y + supportDepth(p) + 0.01, a = smooth(prog(t, 8.0, 8.3)) * clamp(1 - Math.abs(x - STREET_X) / 9);
      if (q.bub !== undefined) { const t0 = [EV.deudas, EV.ex, EV.cenar][q.bub], t1 = [EV.ex - 0.1, EV.cenar - 0.1, T.NOENTI][q.bub]; if (t >= t0 - 0.1 && t < t1) BUBS.push({ w: V3(x, hipY + 1.05, q.z), txt: BUB_TXT[q.bub], t0, a: smooth(prog(t, t0 - 0.1, t0 + 0.05)) * (1 - smooth(prog(t, t1 - 0.12, t1))), i: q.bub }); }
      return { hip: V3(x, hipY, q.z), pose: p, fs: Math.sign(q.v), seed: 70 + i * 5, st: ST_PED, alpha: a, s: 0.92 + 0.08 * ((i * 3) % 3) / 2, ikW: [], legW: [], face: MOOD.numb, shadow: 0.35, post: phone ? (J, k, f) => { face({ ink: ST_PED.ink, ...MOOD.numb })(J, k, f); phoneHold(J, k / MPU); } : null };
    });
    return drawGroup(PL[3], figs, V3(STREET_X, 1.0, -1.7), fr);
  }
  if (set === 'floors') {
    // abajo: cuatro en los sofás, muertos de risa y señalándolo
    const mk = [[-5.2, 0], [-4.1, 1], [-2.75, 2], [-1.6, 3]].map(([dx, i]) => {
      const x = FL_X + dx, b = Math.sin(t * 13 + i * 1.7), base = i % 2 ? PS.sitLaugh2 : PS.sitLaugh, p = { ...base, lean: base.lean + 7 * b, head: base.head + 6 * Math.sin(t * 15 + i) };
      if (i % 2 === 0) p.ua_r = 86 + 6 * Math.sin(t * 9 + i);
      return { hip: V3(x, 0.45 + 0.035, -2.05), pose: p, fs: 1, seed: 90 + i * 7, st: ST_MOCK, alpha: 1, s: 1, ikW: [], legW: [{ side: 'r', amt: 1, w: V3(x + 0.48, 0, -2.05) }, { side: 'l', amt: 1, w: V3(x + 0.42, 0, -2.05) }], face: MOOD.laughing, shadow: 0.2 };
    });
    drawGroup(PL[3], mk, V3(FL_X - 3.2, 0.9, -1.55), fr);
    // arriba: martillan, colocan bloques y leen planos; ninguno mira hacia abajo
    const bd = [[-4.9, 'ham', -1], [-2.9, 'place', -1], [6.55, 'ham', 1], [9.0, 'read', 1]].map(([dx, k, f], i) => {
      const x = FL_X + dx, hb = Math.sin(t * 7.5 + i * 1.3);
      let p = k === 'ham' ? mix(PS.hammerDown, PS.hammerUp, 0.5 + 0.5 * hb) : k === 'place' ? breathe(mix(PS.place, PS.carry, 0.5 + 0.5 * Math.sin(t * 2.2)), t, 0.6) : breathe(PS.phoneLook, t, 0.4);
      const hipY = TOP_Y + supportDepth(p) + 0.02;
      return { hip: V3(x, hipY, -1.95), pose: p, fs: f, seed: 120 + i * 7, st: ST_BUILD, alpha: 1, s: 1, ikW: [], legW: [{ side: 'r', amt: 1, w: V3(x + 0.13 * f, TOP_Y, -1.95) }, { side: 'l', amt: 1, w: V3(x - 0.13 * f, TOP_Y, -1.95) }], face: MOOD.focus, shadow: 0.4,
        post: k === 'ham' ? (J, kk, ff) => { face({ ink: ST_BUILD.ink, ...MOOD.focus })(J, kk, ff); hammerSmall(J, kk / MPU); } : null };
    });
    drawGroup(PL[4], bd, V3(FL_X + 2, TOP_Y + 1.0, -1.95), fr);
    return [];
  }
  return [];
}
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim según el decorado; gafas de diva en el estadio y bajo la lupa; venas kintsugi oro desde el DROP
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#08070D' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'stadium' ? rimC('rgba(255,0,127,0.95)', 1, 1.6) : set === 'street' ? rimC('rgba(200,255,0,0.9)', 1, 1.6) : set === 'phone' ? rimC('rgba(255,0,127,0.9)', 1, 1.6)
    : set === 'floors' ? rimC(t >= EV.nadie3 ? 'rgba(200,255,0,0.95)' : 'rgba(140,120,255,0.9)', 1, 1.6) : set === 'button' ? rimC('rgba(200,255,0,1)', 1, 1.6) : rimC('rgba(255,183,3,0.95)', 1, -1.6);
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,170,20,${0.25 + 0.5 * g})` : 'rgba(255,0,127,0.18)', rim, face: face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}), shades: A.shades }) };
}
// ------------------------------------------------------------------ cielo: negro escenario con bruma magenta; la calle de noche; arriba de la obra, cielo lima al amanecer; el estadio vacío dorado al final
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const stops = set === 'final' ? [[0, '#2a0a1e'], [0.4, '#6a2a3a'], [0.5, '#ffb070'], [0.56, '#3a1a20'], [1, '#08070d']]
    : set === 'street' ? [[0, '#0a0614'], [0.42, '#2a0a2e'], [0.5, '#5a1a4a'], [0.56, '#1a0a14'], [1, '#08070d']]
    : set === 'button' ? [[0, '#06040a'], [0.5, '#1a0614'], [1, '#06040a']]
    : [[0, '#05040a'], [0.5, '#12060e'], [1, '#05040a']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; });
  MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = set === 'street';
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: la diva con gafas, su cara en el sentón y el dedo sobre PUBLICAR)
const SHOTS = [
  [0, 'aWide'], [1.25, 'aDiva'], [2.35, 'aPop'], [4.5, 'aFall'],
  [T.STREET, 'bLupa'], [9.6, 'bWide'], [12.45, 'bBub'], [15.5, 'bBub2'], [T.NOENTI, 'flat'],
  [T.PHONE, 'cWide'], [20.95, 'cRocket'], [22.25, 'cSlip'], [23.1, 'cFace'], [24.93, 'cSil'], [T.QUINCE, 'flat'],
  [T.FLOORS, 'dLow'], [42.1, 'dLaugh'], [43.95, 'dCrane'], [46.7, 'dTop'],
  [T.BUTTON, 'eXcu'], [49.3, 'eWave'], [51.4, 'eList'], [55.55, 'eWatch'], [57.9, 'ePower'],
  [T.FINAL, 'fWalk'], [62.3, 'fWide'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b), hp = A.hip;
  switch (sh.key) {
    case 'aWide': { const e = easeOut(u(0, 1.25)); return { tx: STAD_X, ty: 2.3, tz: -1.0, d: lerp(11.5, 9.8, e), yaw: lerp(-0.12, 0.08, e), el: 0.1 }; }
    case 'aDiva': return { tx: hp.x + 0.12, ty: hp.y + 0.78, tz: 0, d: lerp(2.5, 2.2, u(1.25, 2.35)), yaw: 0.55, el: 0.02 };
    case 'aPop': return { tx: STAD_X + 0.1, ty: 1.35, tz: 0, d: lerp(5.4, 5.0, u(2.35, 4.5)), yaw: 0.28, el: 0.08 };
    case 'aFall': { const e = easeOut(u(4.5, T.STREET)); return { tx: STAD_X + 0.5, ty: 2.4, tz: -3, d: lerp(12.5, 15.5, e), yaw: 0.12, el: lerp(0.16, 0.3, e) }; }
    case 'bLupa': return { tx: STREET_X + 0.3, ty: 1.55, tz: 0.5, d: lerp(3.6, 3.2, u(T.STREET, 9.6)), yaw: 0.38, el: -0.14 };
    case 'bWide': return { tx: STREET_X, ty: 1.7, tz: -0.6, d: lerp(8.6, 8.0, u(9.6, 12.45)), yaw: 0.06, el: 0.06 };
    case 'bBub': return { tx: STREET_X - 0.5, ty: 1.75, tz: -0.6, d: 6.2, yaw: 0.04, el: 0.04 };
    case 'bBub2': return { tx: STREET_X - 0.1, ty: 1.75, tz: -0.6, d: lerp(6.2, 5.8, u(15.5, T.NOENTI)), yaw: 0.12, el: 0.04 };
    case 'cWide': return { tx: PHONE_X + 0.3, ty: 1.1, tz: -0.6, d: lerp(6.4, 5.8, u(T.PHONE, 20.95)), yaw: 0.22, el: 0.32 };
    case 'cRocket': return { tx: PHONE_X - 0.4, ty: 1.6 + 0.45 * Math.min(4, ROCKET.position.y), tz: -0.5, d: lerp(4.8, 5.2, u(20.95, 22.25)), yaw: 0.3, el: -0.12 };
    case 'cSlip': return { tx: BAN_X + 0.1, ty: 0.95, tz: 0, d: 3.6, yaw: 0.2, el: 0.06 };
    case 'cFace': return { tx: hp.x + 0.2, ty: hp.y + 0.6, tz: 0, d: lerp(2.1, 1.85, u(23.1, 24.93)), yaw: 0.5, el: 0.04 };
    case 'cSil': return { tx: hp.x + 0.1, ty: 0.4, tz: -0.4, d: 4.6, yaw: 0.3, el: 1.05 };
    case 'dLow': return { tx: FL_X - 1.6, ty: 1.35, tz: -1.0, d: lerp(7.2, 6.6, u(T.FLOORS, 42.1)), yaw: 0.1, el: 0.05 };
    case 'dLaugh': return { tx: FL_X - 3.3, ty: 1.05, tz: -1.8, d: lerp(3.6, 3.3, u(42.1, 43.95)), yaw: 0.28, el: 0.02 };
    case 'dCrane': { const e = smooth(u(43.95, 46.7)); return { tx: hp.x + 0.5, ty: lerp(1.6, 4.4, e), tz: -0.5, d: lerp(6.0, 6.8, e), yaw: 0.06, el: 0.03 }; }
    case 'dTop': return { tx: FL_X + 3.2, ty: TOP_Y + 1.4, tz: -1.0, d: lerp(8.6, 9.2, u(46.7, T.BUTTON)), yaw: 0.04, el: 0.06 };
    case 'eXcu': return { tx: BTN_X + 0.3, ty: 1.05, tz: 0, d: lerp(2.3, 2.0, u(T.BUTTON, 49.3)), yaw: 0.12, el: 0.14 };
    case 'eWave': { const e = easeOut(u(49.3, 51.4)); return { tx: BTN_X + 0.3, ty: 1.3, tz: -0.5, d: lerp(6.5, 7.4, e), yaw: 0.25, el: 0.22 }; }
    case 'eList': return { tx: BTN_X + 0.35, ty: 1.2, tz: 0, d: lerp(4.4, 4.0, u(51.4, 55.55)), yaw: 0.3, el: 0.06 };
    case 'eWatch': return { tx: BTN_X + 0.2, ty: 1.9, tz: -0.2, d: lerp(4.4, 4.0, u(55.55, 57.9)), yaw: 0.22, el: -0.12 };
    case 'ePower': return { tx: BTN_X + 0.2, ty: 1.25, tz: 0, d: lerp(3.6, 3.3, u(57.9, T.FINAL)), yaw: 0.35, el: -0.08 };
    case 'fWalk': return { tx: hp.x + 0.45, ty: 1.2, tz: 0, d: 5.2, yaw: 0.05, el: 0.05 };
    case 'fWide': { const e = easeOut(u(62.3, T.END)); return { tx: hp.x + 0.4, ty: 1.6, tz: -0.5, d: lerp(7.4, 9.0, e), yaw: 0.22, el: 0.07 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) {
  let a = 0.025 * pulseOn(t, POP_T(), 0.3) + 0.03 * pulseOn(t, FALL1(), 0.3) + 0.045 * pulseOn(t, EV.nadie + 0.3, 0.6) + 0.02 * pulseOn(t, EV.lanzas + 0.1, 0.4) + 0.03 * pulseOn(t, SLIP1() - 0.05, 0.3)
    + 0.04 * pulseOn(t, T.BUTTON, 0.6) + 0.04 * pulseOn(t, BOOM_T(), 0.4) + 0.03 * pulseOn(t, EV.imparable, 0.35) + 0.05 * pulseOn(t, EV.final, 0.4);
  if (t >= T.BUTTON && t < T.FINAL) a += 0.004;
  if (t < T.STREET) a += 0.003;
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
  moonL.intensity = 0.2; moonL.color.set('#c8a8e8');
  hemi.color.set('#5a3a6a'); hemi.groundColor.set('#08060c'); hemi.intensity = 0.45;
  keyL.intensity = 0.35; keyL.color.set('#f8ecf4'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set('#ffb040'); heroL.intensity = 0.3 + 2.2 * g;
  for (const L of [stKey, stM, stL, stG, strKey, strM, strL, phKey, phM, phL, phS, flLow, flLowM, flTop, flTopL, flTopG, btKey, btM, btL, btR]) L.intensity = 0;
  if (set === 'stadium') {
    const after = smooth(prog(t, EV.nadie + 0.2, EV.nadie + 1.0)), fl = FLASHES.reduce((s, f) => s + f.material.opacity, 0);
    stKey.intensity = lerp(42, 16, after); stM.intensity = lerp(12, 3, after) + 0.25 * fl; stL.intensity = lerp(8, 2, after); keyL.intensity = 0.5; hemi.color.set('#7a3a6a'); hemi.intensity = lerp(0.75, 0.4, after); F(lerpC('#1a0614', '#0c0a10', after), 0.014);
  } else if (set === 'final') {
    stKey.intensity = 26; stG.intensity = 14 + 10 * smooth(prog(t, EV.hablen, EV.hablen + 1)); stL.intensity = 5; keyL.intensity = 0.9; keyL.color.set('#ffe0b0'); hemi.color.set('#c8907a'); hemi.groundColor.set('#2a1418'); hemi.intensity = 0.8; F('#3a1a20', 0.01);
  } else if (set === 'street') {
    strKey.intensity = 1.3; strM.intensity = 9; strL.intensity = 7; keyL.intensity = 0.6; hemi.color.set('#8a5a8a'); hemi.intensity = 0.75; F('#1a0a1a', 0.02);
  } else if (set === 'phone') {
    const off = t >= EV.sil[0] ? 0.12 : 1;
    phKey.intensity = 26 * off; phM.intensity = 7 * (off < 1 ? 0.3 : 1); phL.intensity = 5 * off; phS.intensity = 5 + 2 * pulseOn(t, EV.publicas, 0.5); hemi.intensity = 0.5 * (off < 1 ? 0.5 : 1); hemi.color.set('#6a4a7a'); F('#0c0814', 0.02);
  } else if (set === 'floors') {
    flLow.intensity = 5; flLowM.intensity = 5; flTop.intensity = 34; flTopL.intensity = 9; flTopG.intensity = 9; keyL.intensity = 0.3; hemi.color.set('#6a5a7a'); hemi.intensity = 0.5; F('#0c0a10', 0.015);
  } else if (set === 'button') {
    btKey.intensity = 34; btM.intensity = 9 + 14 * pulseOn(t, T.BUTTON, 0.7); btL.intensity = 8 + 12 * pulseOn(t, T.BUTTON + 0.2, 0.7) + 10 * pulseOn(t, BOOM_T(), 0.6); btR.intensity = 3 + 6 * pulseOn(t, PRESS_T(), 0.4); hemi.color.set('#5a3a6a'); hemi.intensity = 0.55; F('#0c060e', 0.016);
  }
  renderer.toneMappingExposure = 1.3;
}
// ------------------------------------------------------------------ partículas: confeti dorado, polvo de cartón, brasas, nube que revienta, estrellas de la calle, chispas del botón
function particles(t, set, A, J) {
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; }
  RAINL.visible = false; rainGeo.attributes.position.needsUpdate = true;
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i];
    if (set === 'stadium' || set === 'final') { const ph = (t * 0.02 + s.a) % 1; mistPts.set(i, STAD_X - 12 + ph * 26, 0.3 + s.b * 4, -4 - s.c * 12, set === 'final' ? [1, 0.75, 0.55] : [1, 0.4, 0.7], 0.1, 4 + 4 * s.d); }
    else if (set === 'street') { const ph = (t * 0.03 + s.a) % 1; mistPts.set(i, STREET_X - 8 + ph * 16, 0.4 + s.b * 3, -3 - s.c * 8, [0.8, 0.5, 0.8], 0.1, 3 + 3 * s.d); }
    else if (set === 'button') { const ph = (t * 0.02 + s.a) % 1; mistPts.set(i, BTN_X - 8 + ph * 16, 0.2 + s.b * 3.5, -2 - s.c * 8, [1, 0.3, 0.6], 0.1, 3 + 3 * s.d); }
    else if (set === 'floors') { const ph = (t * 0.03 + s.a) % 1; mistPts.set(i, FL_X - 8 + ph * 18, 0.3 + s.b * 2.4, -2.8 + s.c * 2, [0.5, 0.45, 0.9], 0.08, 2 + 2 * s.d); }
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'stadium') { const ph = (t * (0.05 + 0.05 * s.e) + s.a) % 1; o = [STAD_X - 8 + s.b * 16, 0.2 + ph * 6, -6 + s.c * 6, i % 3 ? [1, 0.2, 0.6] : [1, 0.85, 0.5], 0.35 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.e]; }
    else if (set === 'final') { const ph = (t * (0.08 + 0.06 * s.e) + s.a) % 1; o = [A.hip.x - 6 + s.b * 12, 5.5 - ph * 5.5, -3 + s.c * 4, i % 3 ? [1, 0.75, 0.1] : i % 2 ? [0.8, 1, 0] : [1, 0, 0.5], 0.7 * Math.sin(Math.PI * ph), 0.008 + 0.01 * s.e]; }
    else if (set === 'phone') { const ph = (t * (0.03 + 0.03 * s.e) + s.a) % 1; o = [PHONE_X - 4 + s.b * 8, 0.3 + ph * 3.5, -3.5 + s.c * 4, i % 2 ? [1, 0.2, 0.6] : [0.8, 1, 0.2], 0.3 * Math.sin(Math.PI * ph), 0.004 + 0.005 * s.e]; }
    else if (set === 'floors') { const top = i % 2 === 0, ph = (t * (0.03 + 0.04 * s.e) + s.a) % 1; o = [FL_X - 6 + s.b * 16, (top ? TOP_Y + 0.2 : 0.2) + ph * 2.6, -2.8 + s.c * 2.8, top ? [1, 0.85, 0.3] : [0.5, 0.45, 1], (top ? 0.5 : 0.25) * Math.sin(Math.PI * ph), 0.004 + 0.006 * s.e]; }
    else if (set === 'button') {
      // confeti dorado que cae después de reventar el cronómetro
      if (t >= BOOM_T()) { const dt = t - BOOM_T(), y = 2.55 + (1.5 + 2 * s.a) * Math.min(dt, 0.4) - 0.9 * Math.max(0, dt - 0.4) * (0.8 + 0.4 * s.b); if (y > 0.02) o = [BTN_X + 0.25 + (s.c - 0.5) * (1 + 5 * Math.min(1, dt)), y, -0.35 + (s.d - 0.5) * 3, i % 3 ? [1, 0.72, 0.05] : i % 2 ? [0.8, 1, 0] : [1, 0, 0.5], 0.9, 0.012 + 0.01 * s.e]; }
      else { const ph = (t * (0.05 + 0.05 * s.e) + s.a) % 1; o = [BTN_X - 6 + s.b * 12, 0.1 + ph * 4, -6 + s.c * 6, i % 2 ? [1, 0, 0.5] : [0.8, 1, 0], 0.3 * Math.sin(Math.PI * ph), 0.004 + 0.006 * s.e]; }
    }
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const bursts = [];
  if (set === 'stadium' && t >= POP_T() && t < POP_T() + 1.2) bursts.push([POP_T(), V3(STAD_X, CLOUD_TOP - 0.3, 0), 1.6, [1, 0.6, 0.85], [1, 1, 1]]);
  if (set === 'stadium' && t >= FALL1() && t < FALL1() + 0.8) bursts.push([FALL1(), V3(STAD_X + 0.12, 0.05, 0), 0.6, [1, 0.3, 0.5], [1, 0.85, 0.6]]);
  if (set === 'stadium') FLATS.forEach((f) => { const t1 = EV.nadie + 0.62 + 0.16 * f.tier + 0.06 * ((f.k * 7) % 6); if (f.k % 2 === 0 && t >= t1 && t < t1 + 0.9) bursts.push([t1, V3(f.piv.position.x, 0.1, f.piv.position.z - 1.5), 1.2, [0.75, 0.55, 0.35], [0.5, 0.35, 0.2]]); });
  if (set === 'phone' && t >= EV.lanzas + 0.1 && t < EV.lanzas + 1.6) bursts.push([EV.lanzas + 0.1, V3(PHONE_X - 0.95, SCREEN_Y + 0.05, -0.75), 0.8, [1, 0.72, 0.05], [1, 0.4, 0.1]]);
  if (set === 'phone' && t >= SLIP1() - 0.05 && t < SLIP1() + 0.8) bursts.push([SLIP1() - 0.05, V3(A.hip.x, SCREEN_Y + 0.05, 0), 0.5, [1, 0.85, 0.3], [1, 1, 1]]);
  if (set === 'button') {
    if (t >= PRESS_T() && t < PRESS_T() + 1.4) bursts.push([PRESS_T(), V3(BTN_CX, BTN_TOP + 0.05, 0), 2.4, [1, 0, 0.5], [0.8, 1, 0]]);
    if (t >= BOOM_T() && t < BOOM_T() + 1.4) bursts.push([BOOM_T(), V3(BTN_X + 0.25, 2.55, -0.35), 2.6, [1, 0.72, 0.05], [0.8, 1, 0]]);
  }
  if (set === 'final' && t >= EV.final) bursts.push([EV.final, chest.clone(), 3.0, [1, 0.72, 0.05], [0.8, 1, 0]]);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.1 + s.c * 1.4;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > -0.05) o = [x, y, zz, i % 2 ? b[3] : b[4], 1.2 * (1 - dt / (0.4 + 0.8 * s.d)), (b[2] < 1 ? 0.004 : 0.008) + 0.012 * s.e];
    } else if (i >= 300 && i < 420 && kin(t) > 0.02 && A.alpha > 0 && !FLAT[set]) {
      const g = kin(t), ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
      o = [chest.x + Math.cos(a2) * (0.1 + 0.4 * ph), chest.y - 0.3 + s.c * 0.7 + ph * 0.6, chest.z + 0.1 + Math.sin(a2) * 0.15, i % 3 ? [1, 0.72, 0.05] : [0.8, 1, 0], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
    }
    if (!o) goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else goldPts.set(i, ...o);
  }
  goldPts.done();
  for (let i = 0; i < STAR_N; i++) { const s = STS[i]; if (set === 'street') starPts.set(i, STREET_X - 40 + s.a * 80, 14 + s.b * 14, -30 - s.c * 10, [1, 0.85, 0.95], 0.5 + 0.4 * Math.sin(t * 3 + i), 0.03 + 0.04 * s.d); else starPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); }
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

// ------------------------------------------------------------------ los pósters a pantalla completa (T6 E04)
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
// el cronómetro limpio: aro crema, bisel rojo, dígitos lima (rojo en los últimos segundos) y la aguja que barre
function stopwatch2D(cx, cy, R, secs, glow) {
  ctx.save(); ctx.translate(cx, cy);
  ctx.fillStyle = PK.cream; ctx.fillRect(-46, -R - 92, 92, 62); ctx.fillStyle = PK.red; rrect(ctx, -70, -R - 118, 140, 40, 12); ctx.fill();
  ctx.save(); ctx.rotate(0.7); ctx.fillStyle = PK.cream; ctx.fillRect(-24, -R - 50, 48, 40); ctx.restore();
  ctx.fillStyle = PK.red; ctx.beginPath(); ctx.arc(0, 0, R + 26, 0, 7); ctx.fill();
  ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.arc(0, 0, R + 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#0d0a14'; ctx.beginPath(); ctx.arc(0, 0, R - 14, 0, 7); ctx.fill();
  for (let k = 0; k < 60; k++) { const a = k / 60 * Math.PI * 2; ctx.strokeStyle = k % 5 ? 'rgba(245,240,232,0.45)' : PK.lime; ctx.lineWidth = k % 5 ? 4 : 9; ctx.beginPath(); ctx.moveTo(Math.sin(a) * (R - 34), -Math.cos(a) * (R - 34)); ctx.lineTo(Math.sin(a) * (R - (k % 5 ? 52 : 70)), -Math.cos(a) * (R - (k % 5 ? 52 : 70))); ctx.stroke(); }
  // arco rojo de lo que queda
  ctx.strokeStyle = PK.red; ctx.lineWidth = 18; ctx.beginPath(); ctx.arc(0, 0, R - 92, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * secs / 60); ctx.stroke();
  const ss = Math.ceil(secs - 1e-6), txt = `00:${String(ss).padStart(2, '0')}`;
  ctx.font = `900 170px ${SANS}`; ctx.letterSpacing = '-6px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = ss <= 5 ? PK.red : PK.lime; ctx.shadowBlur = 24 + 30 * glow; ctx.fillStyle = ss <= 5 ? PK.red : PK.lime; ctx.fillText(txt, 0, 10); ctx.shadowBlur = 0; ctx.letterSpacing = '0px';
  const a = -secs / 15 * Math.PI * 2; ctx.strokeStyle = PK.cream; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(a) * (R - 60), -Math.cos(a) * (R - 60)); ctx.stroke();
  ctx.fillStyle = PK.red; ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.fill();
  ctx.restore();
}
// el swipe: la yema del dedo como un punto de luz sobre el cristal, con su estela hacia arriba y la flecha
function swipeTouch(x, y, u) {
  ctx.save();
  const tail = 900 * Math.min(1, u * 1.4), g = ctx.createLinearGradient(x, y, x, y + tail); g.addColorStop(0, 'rgba(245,240,232,0.85)'); g.addColorStop(1, 'rgba(245,240,232,0)');
  ctx.fillStyle = g; rrect(ctx, x - 70, y, 140, tail, 70); ctx.fill();
  ctx.fillStyle = 'rgba(245,240,232,0.95)'; ctx.beginPath(); ctx.arc(x, y, 92, 0, 7); ctx.fill();
  ctx.strokeStyle = PK.lime; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(x, y, 92 + 60 * u, 0, 7); ctx.globalAlpha = 1 - u; ctx.stroke(); ctx.globalAlpha = 1;
  ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.moveTo(x, y - 52); ctx.lineTo(x + 42, y + 6); ctx.lineTo(x + 16, y + 6); ctx.lineTo(x + 16, y + 48); ctx.lineTo(x - 16, y + 48); ctx.lineTo(x - 16, y + 6); ctx.lineTo(x - 42, y + 6); ctx.closePath(); ctx.fill();
  ctx.restore();
}
// una tarjeta del feed: miniatura con icono, título y corazones
function feedCard(x, y, w, h, kind, a = 1) {
  ctx.save(); ctx.globalAlpha *= a;
  ctx.fillStyle = '#1a1424'; rrect(ctx, x, y, w, h, 28); ctx.fill();
  const tc = ['#FF007F', '#C8FF00', '#FFB703', '#7a6aff'][kind % 4]; ctx.fillStyle = tc; rrect(ctx, x + 24, y + 24, w - 48, h - 170, 18); ctx.fill();
  const cx = x + w / 2, cy = y + 24 + (h - 170) / 2; ctx.fillStyle = PK.coal; ctx.strokeStyle = PK.coal; ctx.lineWidth = 14; ctx.lineCap = 'round';
  if (kind % 4 === 0) { ctx.beginPath(); ctx.arc(cx, cy + 20, 110, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(cx - 100, cy - 40); ctx.lineTo(cx - 70, cy - 150); ctx.lineTo(cx - 20, cy - 80); ctx.moveTo(cx + 100, cy - 40); ctx.lineTo(cx + 70, cy - 150); ctx.lineTo(cx + 20, cy - 80); ctx.fill(); ctx.fillStyle = tc; ctx.beginPath(); ctx.arc(cx - 40, cy + 5, 16, 0, 7); ctx.arc(cx + 40, cy + 5, 16, 0, 7); ctx.fill(); }
  else if (kind % 4 === 1) { ctx.beginPath(); ctx.ellipse(cx, cy + 30, 160, 60, 0, 0, 7); ctx.fill(); ctx.fillRect(cx + 140, cy + 18, 140, 22); for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(cx - 60 + k * 60, cy - 40); ctx.quadraticCurveTo(cx - 40 + k * 60, cy - 90, cx - 60 + k * 60, cy - 140); ctx.stroke(); } }
  else if (kind % 4 === 2) { ctx.font = `900 120px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('JAJA', cx, cy); }
  else { for (let k = 0; k < 5; k++) { ctx.fillRect(cx - 200 + k * 85, cy + 100 - (40 + k * 45), 60, 40 + k * 45); } }
  ctx.fillStyle = PK.cream; ctx.font = `900 54px ${SANS}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(['GATO BAILANDO', 'RECETA EN 30 s', 'MEME DEL DÍA', 'CRIPTO HOY'][kind % 4], x + 32, y + h - 100);
  ctx.fillStyle = PK.mag; ctx.font = `700 40px ${SANS}`; ctx.fillText(`♥ ${[12, 48, 230, 7][kind % 4]}K`, x + 32, y + h - 44);
  ctx.restore();
}
// la balanza: viga que se inclina, cadenas, platos y lo que pesa en cada lado
function pan2D(x, y, w) { ctx.save(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; for (const dx of [-w / 2 + 10, 0, w / 2 - 10]) { ctx.beginPath(); ctx.moveTo(x, y - 190); ctx.lineTo(x + dx, y - 6); ctx.stroke(); } ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.quadraticCurveTo(x, y + 70, x + w / 2, y); ctx.closePath(); ctx.fill(); ctx.fillStyle = PK.gold; ctx.fillRect(x - w / 2, y - 6, w, 10); ctx.restore(); }
function star2D(x, y, R, c) { ctx.save(); ctx.fillStyle = c; ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? R * 0.45 : R; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
function poster(t, set, fr) {
  ctx.save();
  const pk = (t0, tau = 0.25) => (t >= t0 ? pulse(t, t0, tau) : 0);
  const shk = set === 'noenti' ? 10 + 46 * Math.max(pk(EV.no_, 0.4), pk(EV.ti2, 0.35)) : set === 'quince' ? 3 + 16 * Math.max(pk(T.QUINCE + 0.03, 0.3), pk(27.0, 0.2)) : 2 + 10 * Math.max(pk(EV.suenos, 0.2), pk(EV.dinero, 0.2), pk(EV.futuro, 0.25)) + 30 * pk(EV.patetico, 0.35);
  ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'noenti') {
    // Póster Flip #1: magenta neón; ¡NO EN TI! gigante en lima ácido
    fullBg(PK.mag);
    ctx.save(); ctx.translate(540, 960); ctx.rotate(t * 0.4); ctx.fillStyle = 'rgba(122,0,64,0.45)'; for (let k = 0; k < 16; k++) { ctx.rotate(Math.PI / 8); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-90, -1500); ctx.lineTo(90, -1500); ctx.closePath(); if (k % 2) ctx.fill(); } ctx.restore();
    halftone(540, 960, 760, '8,7,13', 0.12);
    const lines = [['¡NO', 640, EV.no_], ['EN', 960, EV.no_ + 0.3], ['TI!', 1280, EV.ti2]];
    for (const [txt, y, q] of lines) {
      if (t < q - 0.04) continue; const e = 1 + 0.8 * (1 - easeOut(prog(t, q - 0.04, q + 0.12)));
      ctx.save(); ctx.translate(540, y); ctx.scale(e, e); ctx.rotate(-0.05); ctx.font = `900 380px ${SANS}`; ctx.letterSpacing = '-16px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s = Math.min(1, 860 / ctx.measureText(txt).width); ctx.scale(s, s);
      ctx.fillStyle = PK.coal; ctx.fillText(txt, 20, 20); ctx.fillStyle = PK.lime; ctx.fillText(txt, 0, 0); ctx.letterSpacing = '0px'; ctx.restore();
    }
    RESERVED.push([90, 300, 990, 1560]);
  } else if (set === 'quince') {
    // ¡QUINCE SEGUNDOS!: cronómetro 00:15 → 00:00; el dedo gigante desliza y la escena sale volando; el feed sigue como si nada
    const sw = easeIn(prog(t, 27.0, 27.2));
    fullBg('#0d0a14');
    if (sw > 0) {
      // el feed que sigue: tarjetas que suben sin parar
      const off = (t - 27.0) * 260 + 1500 * (1 - Math.exp(-(t - 27.0) / 0.25));
      for (let k = 0; k < 6; k++) { const y = 1920 + 60 + k * 700 - off; if (y > -700 && y < 1920) feedCard(110, y, 860, 640, k); }
      // la tarjeta de tu video, ya olvidada, se aleja arriba
      { const dg = ctx.createLinearGradient(0, 1250, 0, 1920); dg.addColorStop(0, 'rgba(8,7,13,0)'); dg.addColorStop(0.35, 'rgba(8,7,13,0.82)'); dg.addColorStop(1, 'rgba(8,7,13,0.92)'); ctx.fillStyle = dg; ctx.fillRect(0, 1250, W, 670); }
      if (t >= EV.olvidaron - 0.1) { const u = prog(t, EV.olvidaron - 0.1, EV.existes + 0.6); ctx.save(); ctx.globalAlpha = 0.9 * (1 - u); ctx.fillStyle = 'rgba(245,240,232,0.1)'; rrect(ctx, 160, 230 - 200 * u, 760, 150, 26); ctx.fill(); ctx.strokeStyle = 'rgba(245,240,232,0.5)'; ctx.setLineDash([16, 12]); ctx.lineWidth = 5; rrect(ctx, 160, 230 - 200 * u, 760, 150, 26); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = PK.cream; ctx.font = `italic 700 54px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('tu video · visto hace 15 s', 540, 305 - 200 * u); ctx.restore(); }
    }
    ctx.save(); ctx.translate(0, -H * sw);
    fullBg('#0d0a14');
    const rg = ctx.createRadialGradient(540, 900, 50, 540, 900, 900); rg.addColorStop(0, 'rgba(236,29,22,0.35)'); rg.addColorStop(1, 'rgba(236,29,22,0)'); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.06; for (let k = 0; k < 14; k++) txtC('00:15', 540 + ((k % 2) * 300 - 150), 150 + k * 140, 110, PK.lime); ctx.restore();
    const secs = 15 - 15 * prog(t, EV.quince + 0.05, 26.85), e = 1 + 0.35 * (1 - easeOut(prog(t, T.QUINCE, T.QUINCE + 0.2)));
    ctx.save(); ctx.translate(540, 900); ctx.scale(e, e); ctx.translate(-540, -900); stopwatch2D(540, 900, 360, secs, pulse(t, Math.floor(t * 4) / 4, 0.1)); ctx.restore();
    ctx.restore();
    if (t >= 26.85 && t < 27.4) { const u = easeInOut(prog(t, 26.85, 27.2)); ctx.globalAlpha = 1 - prog(t, 27.25, 27.4); swipeTouch(560, lerp(1500, 300, u), u); ctx.globalAlpha = 1; }
    RESERVED.push(sw < 0.5 ? [130, 420, 950, 1330] : [100, 180, 980, 1700]);
  } else if (set === 'scale') {
    // Póster Flip #2: papel crema; la balanza: TU FUTURO ENTERO contra 15 SEGUNDOS DE OPINIÓN
    fullBg(PK.cream);
    ctx.save(); ctx.globalAlpha = 0.05; ctx.translate(540, 960); ctx.rotate(-0.12); for (let k = -8; k <= 8; k++) txtC('OPINIÓN · OPINIÓN · OPINIÓN', ((k * 260 + t * 50) % 520) - 260, k * 130, 84, PK.coal); ctx.restore();
    const drops = [EV.suenos, EV.dinero, EV.futuro], n = drops.filter((q) => t >= q + 0.25).length;
    const tilt = -(0.02 + [0, 0.14, 0.26, 0.4][n] * 1 + (n === 3 ? 0.04 * smooth(prog(t, EV.diez, EV.diez + 0.5)) : 0)) + 0.015 * Math.sin(t * 3);
    const PX = 540, PY = 720, L = 380;
    // la base y el poste
    ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.moveTo(PX - 190, 1500); ctx.lineTo(PX + 190, 1500); ctx.lineTo(PX + 90, 1440); ctx.lineTo(PX - 90, 1440); ctx.closePath(); ctx.fill(); ctx.fillRect(PX - 22, PY, 44, 740);
    ctx.fillStyle = PK.gold; ctx.beginPath(); ctx.moveTo(PX, PY - 70); ctx.lineTo(PX - 46, PY + 10); ctx.lineTo(PX + 46, PY + 10); ctx.closePath(); ctx.fill();
    // la viga inclinada
    ctx.save(); ctx.translate(PX, PY); ctx.rotate(tilt); ctx.fillStyle = PK.coal; rrect(ctx, -L - 20, -16, 2 * L + 40, 32, 12); ctx.fill(); ctx.fillStyle = PK.gold; ctx.beginPath(); ctx.arc(0, 0, 22, 0, 7); ctx.fill(); ctx.restore();
    const lx = PX - L * Math.cos(tilt), ly = PY - L * Math.sin(tilt), rx = PX + L * Math.cos(tilt), ry = PY + L * Math.sin(tilt);
    const lp = [lx, ly + 200], rp = [rx, ry + 200];
    pan2D(lp[0], lp[1], 300); pan2D(rp[0], rp[1], 300);
    // lo que pones de tu lado: SUEÑOS (estrella), DINERO (lingotes), FUTURO (sol dorado)
    const fall = (q, tx, ty) => { const u = prog(t, q - 0.05, q + 0.25), b = u >= 1 ? 8 * Math.exp(-(t - q - 0.25) / 0.08) * Math.sin((t - q) * 40) : 0; return [tx, lerp(ty - 700, ty, easeIn(u)) - b]; };
    if (t >= EV.futuro - 0.05) { const [x, y] = fall(EV.futuro, lp[0] + 40, lp[1] - 110); halo(x, y, 180, '255,183,3', 0.35); ctx.fillStyle = PK.gold; ctx.strokeStyle = PK.coal; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, y, 92, 0, 7); ctx.fill(); ctx.stroke(); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + t; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 104, y + Math.sin(a) * 104); ctx.lineTo(x + Math.cos(a) * 134, y + Math.sin(a) * 134); ctx.stroke(); } }
    if (t >= EV.dinero - 0.05) { const [x, y] = fall(EV.dinero, lp[0] - 70, lp[1] - 44); for (const [dx, dy] of [[-50, 0], [50, 0], [0, -44]]) { ctx.fillStyle = PK.gold; ctx.strokeStyle = PK.coal; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + dx - 50, y + dy + 20); ctx.lineTo(x + dx + 50, y + dy + 20); ctx.lineTo(x + dx + 36, y + dy - 20); ctx.lineTo(x + dx - 36, y + dy - 20); ctx.closePath(); ctx.fill(); ctx.stroke(); } txtC('$', x, y - 46, 50, PK.coal); }
    if (t >= EV.suenos - 0.05) { const [x, y] = fall(EV.suenos, lp[0] - 60, lp[1] - 150); star2D(x, y, 70, PK.lime); }
    // del otro lado: el cronómetro de 15 s y diez personas diminutas que ni admiras
    if (t >= EV.quince2 - 0.05) { const [x, y] = fall(EV.quince2, rp[0] - 90, rp[1] - 36); ctx.fillStyle = PK.cream; ctx.strokeStyle = PK.red; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = PK.red; ctx.font = `900 26px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('15s', x, y + 2); }
    if (t >= EV.diez - 0.05) for (let k = 0; k < 10; k++) { const q = EV.diez + 0.04 * k; if (t < q) continue; const e = easeOut(prog(t, q, q + 0.12)), p = breathe(k === 4 ? PS.laugh : PS.stand, t + k, 0.6), kk = 0.16 * e, hip = [rp[0] - 50 + (k % 5) * 26, rp[1] - 6 - (k >= 5 ? 40 : 0) - supportDepth(p) / MPU * kk]; fig(hip, kk, p, { color: '#9a98a4', back: '#78768a', mood: t >= EV.admiras ? 'smug' : 'numb', fr, f: -1 }); }
    // rótulos de cada plato
    if (t >= EV.futuro) { const e = 1 + 0.4 * (1 - easeOut(prog(t, EV.futuro, EV.futuro + 0.12))); ctx.save(); ctx.translate(lp[0], lp[1] + 120); ctx.scale(e, e); ctx.fillStyle = PK.coal; ctx.fillRect(-180, -50, 360, 100); ctx.font = `900 40px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.lime; ctx.fillText('TU FUTURO', 0, -16); ctx.fillText('ENTERO', 0, 26); ctx.restore(); }
    if (t >= EV.quince2) { const e = 1 + 0.4 * (1 - easeOut(prog(t, EV.quince2, EV.quince2 + 0.12))); ctx.save(); ctx.translate(Math.min(rp[0], 820), rp[1] + 110); ctx.scale(e, e); ctx.font = `italic 700 40px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.mag; ctx.fillText('15 segundos', 0, -20); ctx.fillText('de opinión', 0, 22); ctx.restore(); }
    // el héroe, abajo a la derecha, mira la balanza y se lleva la mano a la cabeza
    { const p = t >= EV.patetico ? breathe(PS.cover, t, 0.5) : t >= EV.admiras ? breathe(PS.shrug, t, 0.6) : breathe(PS.stand, t, 0.6), k = 0.95, hip = [880, 1490 - supportDepth(p) / MPU * k]; const J = fig(hip, k, p, { mood: t >= EV.patetico ? 'hurt' : t >= EV.admiras ? 'unsure' : 'focus', fr, f: -1 }); stickHead(J); }
    if (t >= EV.patetico) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.patetico, EV.patetico + 0.12))); stampMark(500, 1250, 1.15 * e, -0.08, 1, '¡NEGOCIO PATÉTICO!', PK.mag, true); }
    RESERVED.push([90, 420, 990, 1560]);
  }
  ctx.restore();
  grain(1);
}
// overlays sobre el 3D: las burbujas de lo que piensa la gente, la lista del reto de hoy
function overlays(t, set, fr, A) {
  if (set === 'street' && BUBS.length) {
    let box_ = null;
    for (const b of BUBS) {
      const p = S(b.w); if (p[2] >= 1) continue;
      ctx.font = `900 64px ${SANS}`; const w = ctx.measureText(b.txt).width + 90, h = 150;
      const e = 1 + 0.5 * (1 - easeOut(prog(t, b.t0 - 0.1, b.t0 + 0.08))), bx = clamp(p[0], SAFE.left + w / 2 + 10, W - SAFE.right - w / 2 - 10), by = Math.max(SAFE.top + 160, p[1] - 230);
      ctx.save(); ctx.globalAlpha = b.a; ctx.translate(bx, by); ctx.scale(e, e); ctx.rotate([-0.04, 0.05, -0.03][b.i]);
      ctx.fillStyle = 'rgba(8,7,13,0.35)'; rrect(ctx, -w / 2 + 10, -h / 2 + 12, w, h, 60); ctx.fill();
      ctx.fillStyle = PK.cream; rrect(ctx, -w / 2, -h / 2, w, h, 60); ctx.fill(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.stroke();
      for (const [dx, dy, r] of [[-20, h / 2 + 34, 22], [-36, h / 2 + 80, 13]]) { ctx.beginPath(); ctx.arc(dx + (p[0] - bx) * 0.3, dy, r, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = [PK.red, PK.mag, PK.coal][b.i]; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.txt, 0, 4);
      ctx.restore();
      const r = [bx - w / 2 * e, by - h / 2 * e, bx + w / 2 * e, by + h / 2 * e + 100]; box_ = box_ ? [Math.min(box_[0], r[0]), Math.min(box_[1], r[1]), Math.max(box_[2], r[2]), Math.max(box_[3], r[3])] : r;
    }
    return box_;
  }
  if (set === 'button' && t >= EV.sube - 0.15 && t < EV.sobrevive + 0.1) {
    // la lista del reto: cuatro casillas que se marcan en lima
    const a = smooth(prog(t, EV.sube - 0.15, EV.sube + 0.05)) * (1 - smooth(prog(t, EV.sobrevive - 0.2, EV.sobrevive + 0.1)));
    const items = [['SUBE ESE VIDEO', EV.sube], ['MANDA ESE MENSAJE', EV.manda], ['PREGUNTA', EV.pregunta], ['INTENTA', EV.intenta]];
    ctx.save(); ctx.globalAlpha = a; ctx.translate(540, 250); ctx.rotate(-0.015);
    ctx.fillStyle = 'rgba(8,7,13,0.35)'; ctx.fillRect(-370, 14, 760, 470); ctx.fillStyle = PK.cream; ctx.fillRect(-380, 0, 760, 470);
    ctx.fillStyle = PK.lime; ctx.fillRect(-380, 0, 760, 92); ctx.fillStyle = PK.coal; ctx.font = `900 60px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('RETO DE HOY', 0, 50);
    items.forEach(([txt, q], i) => {
      const y = 150 + i * 86; ctx.strokeStyle = PK.coal; ctx.lineWidth = 7; ctx.strokeRect(-330, y - 30, 60, 60);
      if (t >= q) { const u = easeOut(prog(t, q, q + 0.18)); ctx.strokeStyle = PK.mag; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-322, y); ctx.lineTo(-322 + 22 * Math.min(1, u * 2), y + 22 * Math.min(1, u * 2)); if (u > 0.5) ctx.lineTo(-300 + 50 * (u - 0.5) * 2, y + 22 - 70 * (u - 0.5) * 2); ctx.stroke(); }
      ctx.fillStyle = t >= q ? PK.coal : 'rgba(8,7,13,0.4)'; ctx.font = `900 50px ${SANS}`; ctx.textAlign = 'left'; ctx.fillText(txt, -240, y + 4);
    });
    ctx.restore();
    return [150, 240, 930, 740];
  }
  if (set === 'final' && t >= FINAL_TITLE_T()) return [110, 220, 970, 900];
  return null;
}
const FINAL_TITLE_T = () => EV.sigueme - 0.1;
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { noenti: 'mag', quince: 'dark', scale: 'cream' };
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
  if (set === 'noenti') return null;
  const idx = SUBS.findIndex((s) => t >= s.t0 && t < s.t1); if (idx < 0) return null;
  const b = SUBS[idx];
  const L = layoutSub(b), bg = bgOf(set, t), C = subColors(bg);
  const sh = shotAt(t).i, prefs = set === 'final' ? ['bottom', 'low', 'top'] : !FLAT[set] ? ['bottom', 'top', 'low'] : set === 'scale' ? ['top', 'bottom'] : set === 'quince' ? ['bottom', 'top'] : FLAT[set] ? (idx % 2 ? ['bottom', 'top'] : ['top', 'bottom']) : sh % 2 ? ['bottom', 'top', 'low', 'upper'] : ['top', 'bottom', 'upper', 'low'];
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
// ------------------------------------------------------------------ el cierre: SOBREVIVE 15 SEGUNDOS / QUE HABLEN LO QUE QUIERAN
function finalTitle(t, fr) {
  const t0 = FINAL_TITLE_T(); if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 360); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 132px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s = Math.min(1, 830 / ctx.measureText('15 SEGUNDOS').width); ctx.scale(s, s);
  for (const [txt, y] of [['SOBREVIVE', -62], ['15 SEGUNDOS', 62]]) { ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillText(txt, 8, y + 8); ctx.fillStyle = PK.cream; ctx.fillText(txt, 0, y); }
  ctx.letterSpacing = '0px'; ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 650); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.lime; ctx.fillRect(-415, -125, 830, 250);
  ctx.font = `900 104px ${SANS}`; ctx.letterSpacing = '-2px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 790 / ctx.measureText('LO QUE QUIERAN').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.coal; ctx.fillText('QUE HABLEN', 0, -50); ctx.fillText('LO QUE QUIERAN', 0, 62); ctx.letterSpacing = '0px';
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { stadium: '#fff0f6', street: '#f8f0ff', phone: '#fff0f8', floors: '#f4f0ff', button: '#fff4f8', final: '#fff6ec' };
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
    if (set === 'stadium' && t < POP_T() + 0.1) { const p = S(V3(STAD_X, CLOUD_TOP - 0.3, 0)); if (p[2] < 1) hl.push([p[0], p[1], 520, '255,0,127', 0.22]); }
    if (set === 'stadium' && t < EV.nadie + 0.2) { const fl = FLASHES.reduce((q, f) => q + f.material.opacity, 0); if (fl > 0.1) hl.push([540, 700, 1100, '255,255,255', Math.min(0.25, 0.05 * fl)]); }
    if (set === 'final') { const p = S(V3(STAD_X + 15.8, 2.5, -1)); if (p[2] < 1) hl.push([p[0], p[1], 900, '255,190,90', 0.3 + 0.3 * smooth(prog(t, EV.hablen, EV.hablen + 1))]); }
    if (set === 'phone') { const p = S(V3(PHONE_X, SCREEN_Y, -1.1)); if (p[2] < 1) hl.push([p[0], p[1], 600, '255,0,127', t >= EV.sil[0] ? 0.3 : 0.15]); }
    if (set === 'floors') { const p = S(V3(FL_X + 2, TOP_Y + 2.2, -2)); if (p[2] < 1) hl.push([p[0], p[1], 800, '200,255,0', 0.18]); }
    if (set === 'button') { const p = S(V3(BTN_CX, BTN_TOP, 0)); if (p[2] < 1) hl.push([p[0], p[1], 420 + 600 * pulseOn(t, PRESS_T(), 0.5), '236,29,22', 0.2 + 0.5 * pulseOn(t, PRESS_T(), 0.5)]); if (t >= BOOM_T() - 0.4) { const q = S(V3(BTN_X + 0.25, 2.55, -0.35)); if (q[2] < 1) hl.push([q[0], q[1], 500 + 500 * pulseOn(t, BOOM_T(), 0.5), '255,183,3', 0.15 + 0.5 * pulseOn(t, BOOM_T(), 0.5)]); } }
    for (const h of hl) halo(...h);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set] || '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    vignette(0.55);
    grain(0.35);
  }
  // destellos: flash crema de 3 cuadros con la primera llamarada; flash lima en la onda expansiva
  for (const [tt, c] of [[POP_T(), '255,214,234'], [EV.no_, '255,0,127'], [T.QUINCE, '200,255,0'], [27.0, '245,240,232'], [T.BUTTON, '255,0,127'], [BOOM_T(), '255,183,3'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr, null); if (o) RESERVED.push(o); }
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return null; };
  const bdg = (txt, rot, cr, t0, sc = 1) => { const y = bY(60); if (y) RESERVED.push(badge(txt, 540, y, rot, cr, t0, t, fr, sc)); };
  if (set === 'stadium' && t >= EV.nadie + 0.75) bdg('[ ESTADIO: 100% CARTÓN ]', -0.02, false, EV.nadie + 0.75, 0.82);
  if (set === 'street' && t >= EV.nadie2 && t < EV.gente - 0.1) bdg('[ PENSANDO EN TI: 0 ]', 0.02, true, EV.nadie2, 0.9);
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
