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

// ------------------------------------------------------------------ paleta T6 E05 (negro carbón, dorado eléctrico, turquesa neón, rojo señal, papel crema)
// claves de color del póster: mag = dorado eléctrico, fire = turquesa neón, cyan = rojo señal
const PK = { coal: '#08090E', mag: '#FFD000', fire: '#00F0FF', cyan: '#EC1D16', violet: '#7a5a00', cream: '#F5F0E8', gold: '#FFD000', yellow: '#FFD000', red: '#EC1D16', green: '#00F0FF', orange: '#EC1D16', blue: '#00F0FF', lime: '#00F0FF', turq: '#00F0FF' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const VAULT_X = 0, ROOF_X = 80, WAIT_X = 160, FORGE_X = 240, CITY_X = 320;
const neonM = (c, o = 1) => new THREE.MeshBasicMaterial({ color: col(c), transparent: o < 1, opacity: o, toneMapped: false });
const flatTex = (draw, w, h) => { const [c, g] = canvas(w, h); draw(g, w, h); return cvTex(c); };
const W_FONT = '"DejaVu Sans", sans-serif';
const neonSign = (grp, txt, x, y, z, w, h, c, size = 150, ry = 0) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: labelTex([{ t: txt, size, y: Math.round(512 * h / w) + 6, c: '#fffdf4', shadow: c, blur: 34, stroke: c, lw: 10 }], 1024, Math.round(1024 * h / w), { bg: 'rgba(0,0,0,0)' }), transparent: true, toneMapped: false, depthWrite: false }));
  m.position.set(x, y, z); m.rotation.y = ry; grp.add(m); glowSprite(grp, x, y, z + 0.1, w * 1.3, c, 0.28); return m;
};
const plane = (grp, tex, w, h, x, y, z, ry = 0, basic = true) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })); m.position.set(x, y, z); m.rotation.y = ry; grp.add(m); return m; };
const goldM = stdM('#FFD000', { metalness: 0.85, roughness: 0.25, emissive: col('#6a4a00'), emissiveIntensity: 0.4 });
// ventanas iluminadas de un edificio (para los rascacielos de fondo)
function windowsTex(seed, lit = 0.55, c1 = '#ffd890', c2 = '#7ff6ff', cols = 8, rows = 16) {
  return flatTex((g, w, h) => {
    const r = mulberry32(seed); g.fillStyle = '#0c0e18'; g.fillRect(0, 0, w, h);
    const cw = w / cols, rh = h / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const on = r() < lit; g.fillStyle = on ? (r() < 0.7 ? c1 : c2) : '#161a28'; g.globalAlpha = on ? 0.55 + 0.45 * r() : 1; g.fillRect(i * cw + cw * 0.18, j * rh + rh * 0.2, cw * 0.64, rh * 0.55); }
    g.globalAlpha = 1;
  }, 256, 512);
}
function skyline(grp, x0, x1, z, seed, hmin, hmax, lit = 0.5) {
  const r = mulberry32(seed); let x = x0;
  while (x < x1) {
    const w = 2 + r() * 4, h = hmin + r() * (hmax - hmin), tex = windowsTex(seed + Math.floor(x * 7), lit);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(Math.max(1, Math.round(w / 2.5)), Math.max(1, Math.round(h / 6)));
    const m = new THREE.MeshStandardMaterial({ color: col('#1a1e2e'), map: tex, emissive: col('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.6, roughness: 0.8 });
    box(grp, m, x, x + w, -2, h, z - 2, z); if (r() < 0.3) { cyl(grp, metalM, x + w / 2, h, h + 2.5, z - 1, 0.05, 0.05, 6); glowSprite(grp, x + w / 2, h + 2.5, z - 1, 0.6, '#EC1D16', 0.8); }
    x += w + 0.3 + r() * 1.2;
  }
}

// ------------------------------------------------------------------ 5a. la bóveda del banco: suelo de mármol, columnas, la puerta circular, cajas de seguridad, la reserva de oro tras rejas y el cofre CAPITAL con candado
const VAULT_G = new THREE.Group(); scene.add(VAULT_G);
const CHEST_X = VAULT_X + 0.85, CHEST_TOP = 0.66;
let CHEST_LOCK = null;
{
  const marble = flatTex((g, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#e8e0d0' : '#14161e'; g.fillRect(i * 64, j * 64, 64, 64); } const r = mulberry32(5); g.strokeStyle = 'rgba(160,140,110,0.35)'; g.lineWidth = 2; for (let k = 0; k < 40; k++) { g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); } g.strokeStyle = '#FFD000'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); } }, 512, 512);
  marble.wrapS = marble.wrapT = THREE.RepeatWrapping; marble.repeat.set(6, 6);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), stdM('#ffffff', { map: marble, roughness: 0.18, metalness: 0.35 })); fl.rotation.x = -Math.PI / 2; fl.position.set(VAULT_X, 0, -4); VAULT_G.add(fl);
  // muro del fondo, zócalo y techo
  const wallM = stdM('#10241c', { roughness: 0.35, metalness: 0.3 });
  box(VAULT_G, wallM, VAULT_X - 12, VAULT_X + 12, 0, 8, -7, -6.4);
  box(VAULT_G, goldM, VAULT_X - 12, VAULT_X + 12, 0, 0.18, -6.45, -6.3);
  box(VAULT_G, goldM, VAULT_X - 12, VAULT_X + 12, 6.3, 6.4, -6.45, -6.3);
  box(VAULT_G, stdM('#0a0c10'), VAULT_X - 12, VAULT_X + 12, 7.4, 7.6, -7, 4);
  // columnas con capitel dorado
  const colM = stdM('#e8e0d0', { roughness: 0.25, metalness: 0.1 });
  for (const dx of [-7.4, -4.0, 4.0, 7.4]) { cyl(VAULT_G, colM, VAULT_X + dx, 0, 6.2, -5.6, 0.34, 0.3, 24); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; box(VAULT_G, stdM('#cfc6b4'), VAULT_X + dx + Math.cos(a) * 0.31 - 0.02, VAULT_X + dx + Math.cos(a) * 0.31 + 0.02, 0.3, 5.9, -5.6 + Math.sin(a) * 0.31 - 0.02, -5.6 + Math.sin(a) * 0.31 + 0.02); } box(VAULT_G, goldM, VAULT_X + dx - 0.48, VAULT_X + dx + 0.48, 6.1, 6.35, -6.08, -5.12); box(VAULT_G, goldM, VAULT_X + dx - 0.46, VAULT_X + dx + 0.46, 0, 0.22, -6.06, -5.14); }
  // la puerta circular de la bóveda (cerrada), con pernos y volante
  const steel = stdM('#a8adb8', { metalness: 0.95, roughness: 0.22 });
  const door = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.45, 64), steel); door.rotation.x = Math.PI / 2; door.position.set(VAULT_X, 2.6, -6.15); VAULT_G.add(door);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.14, 16, 64), goldM); ring.position.set(VAULT_X, 2.6, -6.0); VAULT_G.add(ring);
  for (const R of [1.75, 1.1]) { const rr = new THREE.Mesh(new THREE.TorusGeometry(R, 0.05, 10, 64), stdM('#6a707c', { metalness: 0.9, roughness: 0.3 })); rr.position.set(VAULT_X, 2.6, -5.9); VAULT_G.add(rr); }
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 12), goldM); b.rotation.x = Math.PI / 2; b.position.set(VAULT_X + Math.cos(a) * 2.02, 2.6 + Math.sin(a) * 2.02, -5.88); VAULT_G.add(b); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.3, 24), goldM); hub.rotation.x = Math.PI / 2; hub.position.set(VAULT_X, 2.6, -5.75); VAULT_G.add(hub);
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + 0.3; rod(VAULT_G, goldM, V3(VAULT_X, 2.6, -5.68), V3(VAULT_X + Math.cos(a) * 0.9, 2.6 + Math.sin(a) * 0.9, -5.68), 0.05, 8); const kn = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), goldM); kn.position.set(VAULT_X + Math.cos(a) * 0.9, 2.6 + Math.sin(a) * 0.9, -5.68); VAULT_G.add(kn); }
  neonSign(VAULT_G, '★ BANCO ★', VAULT_X, 5.55, -6.0, 3.6, 0.7, '#FFD000', 160);
  // paredes de cajas de seguridad a los lados de la puerta
  const boxesTex = flatTex((g, w, h) => { g.fillStyle = '#3a3e48'; g.fillRect(0, 0, w, h); let n = 101; for (let j = 0; j < 10; j++) for (let i = 0; i < 6; i++) { const x = 8 + i * 84, y = 8 + j * 100; const gr = g.createLinearGradient(x, y, x + 76, y + 92); gr.addColorStop(0, '#c8ccd4'); gr.addColorStop(1, '#7a808c'); g.fillStyle = gr; g.fillRect(x, y, 76, 92); g.fillStyle = '#2a2e38'; g.beginPath(); g.arc(x + 60, y + 46, 7, 0, 7); g.fill(); g.fillStyle = '#FFD000'; g.fillRect(x + 10, y + 12, 34, 16); g.fillStyle = '#08090E'; g.font = `900 13px ${W_FONT}`; g.fillText(String(n++), x + 13, y + 25); } }, 512, 1024);
  for (const s of [-1, 1]) { plane(VAULT_G, boxesTex, 2.9, 5.6, VAULT_X + s * 5.7, 3.0, -6.36, 0, false); }
  // la reserva de oro tras las rejas (a la izquierda) y el mostrador del gerente (a la derecha)
  const gx = VAULT_X - 5.6, gz = -3.6;
  box(VAULT_G, stdM('#2a1a10', { roughness: 0.5 }), gx - 1.1, gx + 1.1, 0, 0.5, gz - 0.5, gz + 0.5);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - r; i++) { const x = gx - 0.85 + i * 0.32 + r * 0.16, y = 0.5 + r * 0.12; const b = box(VAULT_G, new THREE.MeshStandardMaterial({ map: T_GOLD, metalness: 0.9, roughness: 0.25, emissive: col('#6a4a00'), emissiveIntensity: 0.5 }), x - 0.14, x + 0.14, y, y + 0.11, gz - 0.2, gz + 0.2); }
  for (let k = 0; k < 13; k++) cyl(VAULT_G, steel, gx - 1.3 + k * 0.215, 0, 2.6, gz + 0.75, 0.025, 0.025, 8);
  box(VAULT_G, steel, gx - 1.35, gx + 1.35, 2.55, 2.65, gz + 0.7, gz + 0.8); box(VAULT_G, steel, gx - 1.35, gx + 1.35, 0.0, 0.08, gz + 0.7, gz + 0.8);
  plane(VAULT_G, labelTex([{ t: 'RESERVA · NO TOCAR', size: 54, y: 64, c: '#08090E' }], 640, 128, { bg: '#EC1D16' }), 1.6, 0.32, gx, 1.6, gz + 0.83);
  glowSprite(VAULT_G, gx, 0.9, gz, 2.6, '#FFD000', 0.35);
  // escritorio del gerente con lámpara verde
  const dx = VAULT_X + 4.6, dz = -3.4;
  box(VAULT_G, darkWood, dx - 1.2, dx + 1.2, 0.72, 0.8, dz - 0.5, dz + 0.5); box(VAULT_G, darkWood, dx - 1.15, dx - 0.7, 0, 0.72, dz - 0.45, dz + 0.45); box(VAULT_G, darkWood, dx + 0.7, dx + 1.15, 0, 0.72, dz - 0.45, dz + 0.45);
  cyl(VAULT_G, goldM, dx - 0.6, 0.8, 1.15, dz, 0.025, 0.025, 8); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 0.14, 20, 1, true), stdM('#0a6a3a', { emissive: col('#0a6a3a'), emissiveIntensity: 0.6, side: THREE.DoubleSide })); sh.position.set(dx - 0.6, 1.17, dz); VAULT_G.add(sh); glowSprite(VAULT_G, dx - 0.6, 1.0, dz, 1.4, '#ffe9a0', 0.5);
  plane(VAULT_G, labelTex([{ t: 'GERENTE', size: 60, y: 54, c: '#FFD000' }], 400, 100, { bg: '#08090E' }), 0.6, 0.15, dx + 0.3, 0.88, dz + 0.51);
  for (let k = 0; k < 4; k++) box(VAULT_G, stdM('#f5f0e8'), dx + 0.1 + k * 0.03, dx + 0.6 + k * 0.03, 0.8 + k * 0.012, 0.81 + k * 0.012, dz - 0.25, dz + 0.1);
  // lámparas colgantes de banquero
  for (const lx of [-2.6, 0, 2.6]) { cyl(VAULT_G, metalM, VAULT_X + lx, 4.4, 7.4, -2.6, 0.012, 0.012, 6); const s2 = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.3, 24, 1, true), stdM('#0a5a32', { emissive: col('#0a5a32'), emissiveIntensity: 0.5, side: THREE.DoubleSide })); s2.position.set(VAULT_X + lx, 4.3, -2.6); VAULT_G.add(s2); glowSprite(VAULT_G, VAULT_X + lx, 4.1, -2.6, 1.8, '#ffe9a0', 0.6); }
  // cordón de terciopelo detrás de él
  const postM = goldM, ropeM = stdM('#8a0a1a', { roughness: 0.8 });
  for (let k = 0; k < 4; k++) { const x = VAULT_X - 3.4 + k * 1.7; cyl(VAULT_G, postM, x, 0, 0.95, -1.9, 0.03, 0.03, 10); cyl(VAULT_G, postM, x, 0, 0.03, -1.9, 0.13, 0.13, 16); if (k < 3) { rod(VAULT_G, ropeM, V3(x, 0.9, -1.9), V3(x + 0.85, 0.7, -1.9), 0.025, 8); rod(VAULT_G, ropeM, V3(x + 0.85, 0.7, -1.9), V3(x + 1.7, 0.9, -1.9), 0.025, 8); } }
  // el cofre CAPITAL: madera, herrajes dorados, tapa curva y el candado gigante
  const cw = 1.0, cd = 0.62, ch = 0.48, cz = 0;
  const wd = stdM('#5a3418', { roughness: 0.55 });
  box(VAULT_G, wd, CHEST_X - cw / 2, CHEST_X + cw / 2, 0, ch, cz - cd / 2, cz + cd / 2);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(cd / 2, cd / 2, cw, 24, 1, false, 0, Math.PI), wd); lid.rotation.z = Math.PI / 2; lid.rotation.y = 0; lid.position.set(CHEST_X, ch, cz); lid.scale.set(1, 1, 0.6); VAULT_G.add(lid);
  for (const ex of [-0.42, 0, 0.42]) { box(VAULT_G, goldM, CHEST_X + ex - 0.035, CHEST_X + ex + 0.035, 0, ch + 0.01, cz + cd / 2, cz + cd / 2 + 0.015); }
  box(VAULT_G, goldM, CHEST_X - cw / 2 - 0.01, CHEST_X + cw / 2 + 0.01, ch - 0.04, ch + 0.005, cz - cd / 2 - 0.01, cz + cd / 2 + 0.01);
  plane(VAULT_G, labelTex([{ t: 'CAPITAL', size: 92, y: 66, c: '#FFD000', stroke: '#08090E', lw: 8 }], 512, 128, { bg: '#08090E' }), 0.62, 0.15, CHEST_X, 0.15, cz + cd / 2 + 0.02);
  CHEST_LOCK = new THREE.Group(); CHEST_LOCK.position.set(CHEST_X, ch - 0.12, cz + cd / 2 + 0.05); VAULT_G.add(CHEST_LOCK);
  const lb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.06), goldM); CHEST_LOCK.add(lb);
  const sk = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 10, 24, Math.PI), steel); sk.position.y = 0.09; CHEST_LOCK.add(sk);
  const kh = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), stdM('#08090E')); kh.position.set(0, 0.0, 0.031); CHEST_LOCK.add(kh);
  glowSprite(VAULT_G, CHEST_X, ch + 0.2, cz, 1.4, '#FFD000', 0.25);
}
const vKey = new THREE.SpotLight(col('#fff4dc'), 0, 18, 0.6, 0.5, 1.2); vKey.position.set(VAULT_X + 3, 6, 5); vKey.target.position.set(VAULT_X + 0.3, 0.8, 0); VAULT_G.add(vKey, vKey.target);
const vM = plight(VAULT_G, '#FFD000', 0, 12, VAULT_X - 3, 3, 1.5), vL = plight(VAULT_G, '#00F0FF', 0, 10, VAULT_X + 3.5, 2.2, -1.5), vG = plight(VAULT_G, '#ffd890', 0, 14, VAULT_X, 4.2, -2.6);

// ------------------------------------------------------------------ 5b. la azotea de noche: depósito de agua, aire acondicionado, antena, luces de guirnalda; enfrente, la torre gris «OFICINA 2005»; arriba, la red global que sale del teléfono
const ROOF_G = new THREE.Group(); scene.add(ROOF_G);
const PH_HX = ROOF_X + 0.3, PH_HY = 1.12, PH_HZ = 0.12;          // dónde sostiene el teléfono (en las manos, frente al pecho)
const OFF_Z = -22;
let PHONE3 = null, PH3_C = null, PH3_G = null, PH3_T = null, NET = null, NET_NODES = [], NET_LINES = null, NET_LABELS = [], OFFICE_WIN = null, OFFICE_SIGN = null;
function drawPhone3(t, u) {
  // la pantalla: fondo turquesa→dorado, la cuadrícula de herramientas gratis que se encienden en cascada
  const g = PH3_G, w = 512, h = 1024;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#003a44'); gr.addColorStop(0.55, '#062a3a'); gr.addColorStop(1, '#3a2a00'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#F5F0E8'; g.font = `700 30px ${W_FONT}`; g.textAlign = 'left'; g.fillText('20:26', 34, 52); g.textAlign = 'right'; g.fillText('5G ▮▮▮', w - 34, 52);
  g.textAlign = 'center'; g.fillStyle = '#00F0FF'; g.font = `900 52px ${W_FONT}`; g.fillText('GRATIS', w / 2, 150);
  const apps = [['▶', 'VIDEO'], ['✎', 'DISEÑO'], ['◎', 'CURSOS'], ['✦', 'IA'], ['⌂', 'TIENDA'], ['✉', 'CLIENTES'], ['◈', 'MAPAS'], ['♫', 'AUDIO'], ['$', 'COBROS']];
  apps.forEach(([ic, nm], i) => {
    const on = u > i / apps.length, x = 90 + (i % 3) * 166, y = 270 + Math.floor(i / 3) * 210;
    g.fillStyle = on ? (i % 2 ? '#FFD000' : '#00F0FF') : 'rgba(255,255,255,0.12)'; rrect(g, x - 62, y - 62, 124, 124, 30); g.fill();
    g.fillStyle = on ? '#08090E' : 'rgba(255,255,255,0.3)'; g.font = `900 64px ${W_FONT}`; g.fillText(ic, x, y + 22);
    g.fillStyle = on ? '#F5F0E8' : 'rgba(255,255,255,0.3)'; g.font = `800 26px ${W_FONT}`; g.fillText(nm, x, y + 96);
  });
  g.fillStyle = '#FFD000'; rrect(g, 60, 900, w - 120, 70, 35); g.fill(); g.fillStyle = '#08090E'; g.font = `900 34px ${W_FONT}`; g.fillText('PODER ▸ ALCANCE ▸ HERRAMIENTAS', w / 2, 946);
  PH3_T.needsUpdate = true;
}
{
  // el techo de la azotea, pretil y suelo de grava
  const roofTex = tiled(T_STONE, 8, 6);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(24, 9), stdM('#ffffff', { map: roofTex, color: col('#3a3e4c'), roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.position.set(ROOF_X, 0, -1.5); ROOF_G.add(fl);
  const parM = stdM('#4a4e5c', { roughness: 0.85 });
  box(ROOF_G, parM, ROOF_X - 12, ROOF_X + 12, -0.05, 0.85, -6.2, -5.9); box(ROOF_G, stdM('#6a6e7a'), ROOF_X - 12, ROOF_X + 12, 0.85, 0.92, -6.25, -5.85);
  // depósito de agua sobre patas
  const tx = ROOF_X - 5.2, tz = -4.3; for (const [a, b] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) box(ROOF_G, metalM, tx + a - 0.05, tx + a + 0.05, 0, 1.6, tz + b - 0.05, tz + b + 0.05);
  cyl(ROOF_G, stdM('#6a4a2a', { roughness: 0.8 }), tx, 1.6, 3.4, tz, 0.95, 0.95, 28); const cone = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.6, 28), stdM('#4a3420')); cone.position.set(tx, 3.7, tz); ROOF_G.add(cone);
  for (const y of [1.9, 2.5, 3.1]) { const bnd = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.025, 6, 40), metalM); bnd.rotation.x = Math.PI / 2; bnd.position.set(tx, y, tz); ROOF_G.add(bnd); }
  // aires acondicionados con rejilla y ventilador
  for (const [ax, az] of [[3.6, -4.6], [5.0, -4.6], [4.3, -3.2]]) { box(ROOF_G, stdM('#9aa0ac', { metalness: 0.5, roughness: 0.4 }), ROOF_X + ax - 0.55, ROOF_X + ax + 0.55, 0, 0.8, az - 0.45, az + 0.45); const fan = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), stdM('#1a1c24')); fan.rotation.x = -Math.PI / 2; fan.position.set(ROOF_X + ax, 0.81, az); ROOF_G.add(fan); }
  // antena con luz roja y guirnalda de bombillas
  cyl(ROOF_G, metalM, ROOF_X + 7.2, 0, 6.5, -5.2, 0.06, 0.04, 8); for (let k = 0; k < 4; k++) rod(ROOF_G, metalM, V3(ROOF_X + 7.2, 1 + k * 1.4, -5.2), V3(ROOF_X + 7.2 + (k % 2 ? 0.5 : -0.5), 1.6 + k * 1.4, -5.2), 0.015, 5);
  ROOF_G.userData.beacon = glowSprite(ROOF_G, ROOF_X + 7.2, 6.55, -5.2, 0.8, '#EC1D16', 0.9);
  for (const [x0, x1] of [[-7.5, -1.5], [-1.5, 4.5]]) { cyl(ROOF_G, metalM, ROOF_X + x0, 0, 2.6, -3.4, 0.03, 0.03, 6); for (let k = 0; k <= 12; k++) { const u = k / 12, x = ROOF_X + x0 + (x1 - x0) * u, y = 2.55 - 0.45 * Math.sin(Math.PI * u); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), neonM(k % 3 ? '#ffe2a0' : '#00F0FF')); bulb.position.set(x, y, -3.4); ROOF_G.add(bulb); glowSprite(ROOF_G, x, y, -3.4, 0.3, k % 3 ? '#ffd890' : '#00F0FF', 0.6); } }
  cyl(ROOF_G, metalM, ROOF_X + 4.5, 0, 2.6, -3.4, 0.03, 0.03, 6);
  // macetas, una silla plegable, una caja de herramientas
  for (const [px, pz, s] of [[-2.6, -5.4, 1], [-1.6, -5.5, 0.8], [6.0, -2.2, 0.9]]) { cyl(ROOF_G, stdM('#8a4a2a'), ROOF_X + px, 0, 0.45 * s, pz, 0.22 * s, 0.17 * s, 14); for (let k = 0; k < 6; k++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(0.06 * s, 0.6 * s, 5), stdM('#2a7a4a')); lf.position.set(ROOF_X + px + Math.cos(k) * 0.08, 0.7 * s, pz + Math.sin(k) * 0.08); lf.rotation.set(Math.sin(k) * 0.4, 0, Math.cos(k) * 0.4); ROOF_G.add(lf); } }
  // la ciudad de noche en capas y la torre gris de 2005 enfrente
  skyline(ROOF_G, ROOF_X - 60, ROOF_X + 60, -55, 7, 10, 34, 0.45);
  skyline(ROOF_G, ROOF_X - 40, ROOF_X + 40, -36, 9, 6, 22, 0.5);
  const offTex = flatTex((g, w, h) => {
    g.fillStyle = '#8a8e96'; g.fillRect(0, 0, w, h); const r = mulberry32(12);
    for (let j = 0; j < 14; j++) for (let i = 0; i < 6; i++) { const x = 14 + i * 82, y = 14 + j * 72; g.fillStyle = '#c8d0c0'; g.fillRect(x, y, 70, 58); g.fillStyle = 'rgba(120,130,110,0.5)'; for (let b = 0; b < 6; b++) g.fillRect(x, y + b * 10, 70, 4); if (r() < 0.6) { g.fillStyle = '#d8d0b0'; g.fillRect(x + 18, y + 26, 30, 24); g.fillStyle = '#4a6a5a'; g.fillRect(x + 22, y + 29, 22, 16); } }
  }, 512, 1024);
  offTex.wrapS = offTex.wrapT = THREE.RepeatWrapping; offTex.repeat.set(2, 2);
  OFFICE_WIN = new THREE.MeshStandardMaterial({ color: col('#6a6e76'), map: offTex, emissive: col('#fff4c8'), emissiveMap: offTex, emissiveIntensity: 0.28, roughness: 0.7 });
  box(ROOF_G, OFFICE_WIN, ROOF_X - 7, ROOF_X + 7, -14, 17, OFF_Z - 6, OFF_Z);
  box(ROOF_G, stdM('#5a5e66'), ROOF_X - 7.3, ROOF_X + 7.3, 17, 17.6, OFF_Z - 6.3, OFF_Z + 0.3);
  OFFICE_SIGN = new THREE.Mesh(new THREE.PlaneGeometry(11, 2.2), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'OFICINA 2005', size: 150, y: 120, c: '#e8e4d8', stroke: '#3a3e48', lw: 8 }, { t: 'FAX · CD-ROM · 56K', size: 60, y: 225, c: '#b8bcc4' }], 1024, 260, { bg: '#2a2e36' }), toneMapped: false, transparent: true })); OFFICE_SIGN.position.set(ROOF_X, 15.4, OFF_Z + 0.05); ROOF_G.add(OFFICE_SIGN);
  // el teléfono 3D en sus manos: cuerpo negro, borde dorado y la pantalla viva
  PHONE3 = new THREE.Group(); ROOF_G.add(PHONE3);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.014), stdM('#0a0b10', { metalness: 0.6, roughness: 0.25 })); PHONE3.add(body);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.204, 0.01), goldM); rim.position.z = -0.003; PHONE3.add(rim);
  [PH3_C, PH3_G] = canvas(512, 1024); PH3_T = cvTex(PH3_C);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.18), new THREE.MeshBasicMaterial({ map: PH3_T, toneMapped: false })); scr.position.z = 0.0075; PHONE3.add(scr);
  PHONE3.userData.glow = glowSprite(PHONE3, 0, 0, 0.05, 0.9, '#00F0FF', 0.5);
  PHONE3.position.set(PH_HX, PH_HY, PH_HZ);
  drawPhone3(0, 0);
  // la red global: nodos sobre una cúpula enorme, líneas entre vecinos y las herramientas con nombre
  NET = new THREE.Group(); NET.position.set(PH_HX, PH_HY, PH_HZ); ROOF_G.add(NET);
  const r = mulberry32(77), P = [];
  for (let i = 0; i < 90; i++) { const th = r() * Math.PI * 2, ph = 0.15 + r() * 1.25, R = 6 + r() * 20; const p = V3(Math.cos(th) * Math.sin(ph) * R * 1.2, Math.cos(ph) * R * 0.75 + 1.5, -Math.abs(Math.sin(th)) * Math.sin(ph) * R - 3); P.push(p); const n = new THREE.Mesh(new THREE.SphereGeometry(0.16 + 0.2 * r(), 10, 8), neonM(i % 4 ? '#00F0FF' : '#FFD000')); n.position.copy(p); NET.add(n); NET_NODES.push({ m: n, d: p.length(), g: glowSprite(NET, p.x, p.y, p.z, 2.6, i % 4 ? '#00F0FF' : '#FFD000', 0.5) }); }
  const segs = [];
  P.forEach((p, i) => { const nb = P.map((q, j) => [q.distanceTo(p), j]).filter(([d, j]) => j !== i).sort((a, b) => a[0] - b[0]).slice(0, 2); for (const [, j] of nb) if (j > i) segs.push([p, P[j]]); });
  for (let k = 0; k < 14; k++) segs.push([V3(0, 0, 0), P[k * 6]]);
  const pos = new Float32Array(segs.length * 6); segs.forEach(([a, b], i) => { pos.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  NET_LINES = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: col('#00F0FF'), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); NET.add(NET_LINES);
  const tools = ['CURSOS', 'IA', 'VIDEO', 'TIENDA', 'DISEÑO', 'CLIENTES', 'MAPAS', 'COBROS'];
  tools.forEach((nm, k) => { const p = P[3 + k * 9]; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex([{ t: nm, size: 84, y: 70, c: '#08090E' }], 512, 140, { bg: k % 2 ? '#FFD000' : '#00F0FF' }), transparent: true, depthWrite: false, toneMapped: false })); sp.position.set(p.x, p.y + 0.9, p.z); sp.scale.set(3.2, 0.88, 1); NET.add(sp); NET_LABELS.push({ s: sp, d: p.length() }); });
}
const rfKey = new THREE.SpotLight(col('#e8f4ff'), 0, 16, 0.55, 0.6, 1.2); rfKey.position.set(ROOF_X + 2.5, 5, 5); rfKey.target.position.set(ROOF_X, 1, 0); ROOF_G.add(rfKey, rfKey.target);
const rfPh = plight(ROOF_G, '#00F0FF', 0, 5, PH_HX + 0.1, PH_HY, PH_HZ + 0.4), rfM = plight(ROOF_G, '#7a5aff', 0, 14, ROOF_X - 4, 3, -2), rfG = plight(ROOF_G, '#FFD000', 0, 12, ROOF_X + 3, 2, -1);

// ------------------------------------------------------------------ 5c. la sala de espera: linóleo, sillas de plástico, la puerta INVERSORES cerrada, el turnero, el reloj que vuela, la planta muerta y el dispensador de agua
const WAIT_G = new THREE.Group(); scene.add(WAIT_G);
const SEAT_Y = 0.46, DOOR_X = WAIT_X + 3.1;
let CHAIR0 = null, WCLOCK = null, TURN_LED = null, FLUOS = [], WEBS = [];
function chair(grp, x, z, c = '#c87a2a') {
  const g = new THREE.Group(); g.position.set(x, 0, z); grp.add(g);
  const m = stdM(c, { roughness: 0.45 }), leg = stdM('#2a2c34', { metalness: 0.7, roughness: 0.3 });
  box(g, m, -0.22, 0.22, SEAT_Y - 0.04, SEAT_Y, -0.22, 0.22); box(g, m, -0.26, -0.22, SEAT_Y, SEAT_Y + 0.42, -0.21, 0.21);
  for (const [a, b] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) box(g, leg, a - 0.015, a + 0.015, 0, SEAT_Y - 0.04, b - 0.015, b + 0.015);
  return g;
}
{
  const lino = flatTex((g, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#c8c0a4' : '#5a8a84'; g.fillRect(i * 32, j * 32, 32, 32); } const r = mulberry32(2); for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(40,30,20,${r() * 0.15})`; g.fillRect(r() * 256, r() * 256, 2 + r() * 6, 2 + r() * 4); } }, 256, 256);
  lino.wrapS = lino.wrapT = THREE.RepeatWrapping; lino.repeat.set(10, 4);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), stdM('#ffffff', { map: lino, roughness: 0.55 })); fl.rotation.x = -Math.PI / 2; fl.position.set(WAIT_X, 0, -1); WAIT_G.add(fl);
  // pared del fondo verde pálido con zócalo de madera, techo con fluorescentes
  const wallM = stdM('#a8c4b0', { roughness: 0.9 });
  box(WAIT_G, wallM, WAIT_X - 7, WAIT_X + 7, 0, 3.4, -3.6, -3.4); box(WAIT_G, stdM('#6a4a2a'), WAIT_X - 7, WAIT_X + 7, 0, 1.0, -3.42, -3.36); box(WAIT_G, stdM('#4a3420'), WAIT_X - 7, WAIT_X + 7, 1.0, 1.05, -3.42, -3.33);
  box(WAIT_G, stdM('#d8d4c8'), WAIT_X - 7, WAIT_X + 7, 3.4, 3.5, -3.6, 2);
  for (const fx of [-3.5, 0, 3.5]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.4), neonM('#e8fff4')); p.position.set(WAIT_X + fx, 3.38, -1.2); WAIT_G.add(p); FLUOS.push(p); }
  // la pared lateral con la puerta INVERSORES (cerrada), el letrero y el turnero
  const parM = stdM('#94b4a0', { roughness: 0.9 });
  box(WAIT_G, parM, DOOR_X, DOOR_X + 0.15, 0, 3.4, -3.4, -2.0); box(WAIT_G, parM, DOOR_X, DOOR_X + 0.15, 2.3, 3.4, -2.0, -0.6); box(WAIT_G, parM, DOOR_X, DOOR_X + 0.15, 0, 3.4, -0.6, 1.6);
  const dM = stdM('#6a4a2a', { roughness: 0.6 }); box(WAIT_G, dM, DOOR_X - 0.03, DOOR_X + 0.02, 0, 2.3, -2.0, -0.6);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.7), stdM('#c8e8f0', { roughness: 0.2, metalness: 0.2, emissive: col('#c8e8f0'), emissiveIntensity: 0.2 })); glass.rotation.y = -Math.PI / 2; glass.position.set(DOOR_X - 0.04, 1.75, -1.3); WAIT_G.add(glass);
  const sign = plane(WAIT_G, labelTex([{ t: 'INVERSORES', size: 96, y: 74, c: '#FFD000' }], 640, 150, { bg: '#08090E' }), 1.1, 0.26, DOOR_X - 0.05, 2.55, -1.3, -Math.PI / 2);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), goldM); knob.position.set(DOOR_X - 0.07, 1.05, -0.78); WAIT_G.add(knob);
  plane(WAIT_G, labelTex([{ t: 'CERRADO', size: 70, y: 56, c: '#F5F0E8' }], 400, 110, { bg: '#EC1D16' }), 0.5, 0.14, DOOR_X - 0.05, 1.3, -1.3, -Math.PI / 2);
  // el turnero LED sobre el fondo
  const [tc, tg] = canvas(1024, 256); TURN_LED = { c: tc, g: tg, t: cvTex(tc), last: '' };
  const led = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: TURN_LED.t, toneMapped: false })); led.position.set(WAIT_X + 1.2, 2.75, -3.33); WAIT_G.add(led); box(WAIT_G, stdM('#1a1c24'), WAIT_X - 0.03, WAIT_X + 2.43, 2.42, 3.08, -3.4, -3.35);
  // el reloj de pared (las agujas vuelan)
  WCLOCK = new THREE.Group(); WCLOCK.position.set(WAIT_X - 1.6, 2.5, -3.32); WAIT_G.add(WCLOCK);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), new THREE.MeshBasicMaterial({ map: flatTex((g) => { g.fillStyle = '#F5F0E8'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = '#08090E'; g.lineWidth = 10; g.stroke(); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.lineWidth = 6; g.beginPath(); g.moveTo(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); g.lineTo(128 + Math.sin(a) * 116, 128 - Math.cos(a) * 116); g.stroke(); } }, 256, 256), toneMapped: false })); WCLOCK.add(face);
  for (const [L, wd, nm] of [[0.25, 0.04, 'h'], [0.36, 0.025, 'm']]) { const hd = new THREE.Mesh(new THREE.BoxGeometry(wd, L, 0.01), neonM('#08090E')); hd.geometry.translate(0, L / 2, 0); hd.position.z = 0.01; WCLOCK.add(hd); WCLOCK.userData[nm] = hd; }
  // la fila de sillas (todas vacías salvo la suya) mirando a la puerta
  CHAIR0 = chair(WAIT_G, WAIT_X - 0.05, 0);
  chair(WAIT_G, WAIT_X - 0.05, -1.0, '#2a8a9a'); chair(WAIT_G, WAIT_X - 0.05, -2.0, '#c87a2a'); chair(WAIT_G, WAIT_X - 1.2, -2.0, '#2a8a9a');
  // la planta muerta, el dispensador de agua, la mesita con revistas y los carteles viejos
  const px = WAIT_X - 4.2, pz = -2.6; cyl(WAIT_G, stdM('#7a4a2a'), px, 0, 0.5, pz, 0.26, 0.2, 16); for (let k = 0; k < 7; k++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.7, 5), stdM('#7a6a3a')); lf.position.set(px + Math.cos(k * 1.3) * 0.15, 0.62, pz + Math.sin(k * 1.3) * 0.1); lf.rotation.set(Math.sin(k) * 0.9, 0, Math.cos(k) * 0.9 + 0.4); WAIT_G.add(lf); }
  const wx = WAIT_X - 2.9; box(WAIT_G, stdM('#e8e8ec'), wx - 0.2, wx + 0.2, 0, 1.0, -3.1, -2.7); cyl(WAIT_G, stdM('#7ac8e8', { transparent: true, opacity: 0.6, roughness: 0.1 }), wx, 1.0, 1.5, -2.9, 0.16, 0.16, 16);
  box(WAIT_G, stdM('#6a4a2a'), WAIT_X - 2.2, WAIT_X - 1.4, 0.38, 0.42, -2.6, -2.0); for (const [a, b] of [[-2.15, -2.55], [-1.45, -2.55], [-2.15, -2.05], [-1.45, -2.05]]) box(WAIT_G, metalM, WAIT_X + a - 0.02, WAIT_X + a + 0.02, 0, 0.38, b - 0.02, b + 0.02);
  plane(WAIT_G, labelTex([{ t: 'MILLONARIOS', size: 46, y: 50, c: '#FFD000' }, { t: 'HOY', size: 80, y: 130, c: '#F5F0E8' }], 256, 330, { bg: '#2a2e3a' }), 0.3, 0.38, WAIT_X - 1.85, 0.44, -2.3).rotation.x = -Math.PI / 2;
  const pst = (txt, sub, x, c) => plane(WAIT_G, labelTex([{ t: txt, size: 64, y: 120, c: '#08090E' }, { t: sub, size: 40, y: 220, c: '#08090E' }], 512, 340, { bg: c }), 1.1, 0.73, x, 1.95, -3.33, 0, false);
  pst('¡PRONTO TE', 'FINANCIAMOS!', WAIT_X - 3.6, '#d8d0b0'); pst('ESPERE SU', 'TURNO', WAIT_X + 4.4, '#c8b8a0');
  const exitS = plane(WAIT_G, labelTex([{ t: 'SALIDA →', size: 80, y: 64, c: '#ffffff' }], 400, 128, { bg: '#0a8a4a' }), 0.7, 0.22, WAIT_X - 5.0, 2.9, -3.33); WAIT_G.userData.exit = exitS; glowSprite(WAIT_G, WAIT_X - 5.0, 2.9, -3.2, 0.9, '#2aff8a', 0.35);
  // telarañas (aparecen mientras espera)
  const webTex = flatTex((g, w, h) => { g.strokeStyle = 'rgba(240,240,240,0.85)'; g.lineWidth = 2; for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI / 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * w, Math.sin(a) * h); g.stroke(); } for (let r = 30; r < w; r += 30) { g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 8 * Math.PI / 2; const rr = r * (0.9 + 0.1 * Math.sin(k * 3)); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.stroke(); } }, 256, 256);
  for (const [x, y, z, s, ry] of [[WAIT_X - 0.3, SEAT_Y + 0.42, 0.0, 0.5, Math.PI / 2], [WAIT_X - 0.3, SEAT_Y + 0.42, -1.0, 0.6, Math.PI / 2], [DOOR_X - 0.06, 2.3, -0.6, 0.7, -Math.PI / 2], [WAIT_X - 6.9, 3.38, -3.38, 1.0, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: webTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(Math.PI, ry, 0); m.geometry.translate(s / 2, s / 2, 0); WAIT_G.add(m); WEBS.push(m); }
}
const wKey = new THREE.SpotLight(col('#f4fff8'), 0, 14, 0.7, 0.6, 1.2); wKey.position.set(WAIT_X + 1.5, 3.3, 3); wKey.target.position.set(WAIT_X, 0.8, -0.5); WAIT_G.add(wKey, wKey.target);
const wF = plight(WAIT_G, '#e8fff4', 0, 12, WAIT_X, 3.2, -1.2), wD = plight(WAIT_G, '#FFD000', 0, 6, DOOR_X - 0.5, 2.5, -1.3), wR = plight(WAIT_G, '#00F0FF', 0, 6, WAIT_X - 1.5, 1.6, 1.2);

// ------------------------------------------------------------------ 5d. el taller futurista turquesa/dorado: yunque, forja, panel de herramientas de neón, tuberías, pantallas holográficas y el candado PROBLEMA REAL
const FORGE_G = new THREE.Group(); scene.add(FORGE_G);
const ANVIL_X = FORGE_X + 0.62, ANVIL_TOP = 0.78, LOCK_X = FORGE_X + 2.35, LOCK_Y = 1.2;
let KEY3 = null, LOCK3 = null, LOCK_SHACKLE = null, IDEAS = [], FORGE_MOUTH = null, HOLOS = [];
{
  const plate = flatTex((g, w, h) => { g.fillStyle = '#12161e'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,240,255,0.55)'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = 'rgba(160,170,190,0.25)'; for (const [x, y] of [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } const r = mulberry32(8); for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(200,210,230,${r() * 0.06})`; g.fillRect(r() * w, r() * h, 2 + r() * 30, 1 + r() * 3); } }, 256, 256);
  plate.wrapS = plate.wrapT = THREE.RepeatWrapping; plate.repeat.set(14, 7);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(26, 13), stdM('#ffffff', { map: plate, roughness: 0.3, metalness: 0.7, emissive: col('#ffffff'), emissiveMap: plate, emissiveIntensity: 0.25 })); fl.rotation.x = -Math.PI / 2; fl.position.set(FORGE_X, 0, -3); FORGE_G.add(fl);
  // muro del fondo con el panel de herramientas de neón
  box(FORGE_G, stdM('#0e1218', { roughness: 0.6, metalness: 0.4 }), FORGE_X - 13, FORGE_X + 13, 0, 7, -7.4, -7);
  const peg = flatTex((g, w, h) => {
    g.fillStyle = '#0a1016'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,240,255,0.12)'; for (let x = 16; x < w; x += 32) for (let y = 16; y < h; y += 32) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowBlur = 18;
    const tool = (c, f) => { g.strokeStyle = c; g.shadowColor = c; g.lineWidth = 9; g.beginPath(); f(); g.stroke(); };
    tool('#00F0FF', () => { g.moveTo(120, 120); g.lineTo(120, 420); g.moveTo(70, 120); g.lineTo(170, 120); g.lineTo(170, 170); g.lineTo(70, 170); g.closePath(); });
    tool('#FFD000', () => { g.moveTo(300, 100); g.lineTo(300, 430); g.arc(300, 90, 30, Math.PI * 0.6, Math.PI * 2.4); });
    tool('#00F0FF', () => { g.moveTo(470, 110); g.lineTo(470, 300); g.lineTo(440, 330); g.moveTo(470, 300); g.lineTo(500, 330); g.moveTo(455, 300); g.lineTo(455, 430); g.lineTo(485, 430); g.lineTo(485, 300); });
    tool('#FFD000', () => { for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.moveTo(700 + Math.cos(a) * 60, 230 + Math.sin(a) * 60); g.lineTo(700 + Math.cos(a) * 90, 230 + Math.sin(a) * 90); } g.moveTo(760, 230); g.arc(700, 230, 60, 0, Math.PI * 2); });
    tool('#00F0FF', () => { g.moveTo(880, 110); g.lineTo(880, 430); g.moveTo(860, 430); g.lineTo(900, 430); g.moveTo(850, 110); g.lineTo(910, 110); });
    g.shadowBlur = 0; g.fillStyle = '#FFD000'; g.font = `900 56px ${W_FONT}`; g.textAlign = 'center'; g.fillText('TALLER · RESUELVE · COBRA', w / 2, 500);
  }, 1024, 540);
  plane(FORGE_G, peg, 9.5, 5.0, FORGE_X + 0.5, 3.2, -6.95);
  glowSprite(FORGE_G, FORGE_X + 0.5, 3.2, -6.7, 10, '#00F0FF', 0.12);
  // tuberías con válvulas doradas
  for (const [y, c] of [[5.9, '#5a6070'], [6.25, '#3a4050']]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 26, 12), stdM(c, { metalness: 0.8, roughness: 0.3 })); p.rotation.z = Math.PI / 2; p.position.set(FORGE_X, y, -6.8); FORGE_G.add(p); }
  for (const vx of [-6, -1.5, 4, 8.5]) { const v = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 20), goldM); v.position.set(FORGE_X + vx, 5.9, -6.62); FORGE_G.add(v); }
  for (const px of [-9, 9.5]) cyl(FORGE_G, stdM('#4a5060', { metalness: 0.8 }), FORGE_X + px, 0, 6.2, -6.6, 0.12, 0.12, 12);
  // la forja: horno con la boca encendida y su chimenea
  const fx = FORGE_X - 3.6, fz = -3.4;
  box(FORGE_G, stdM('#2a2a30', { roughness: 0.8 }), fx - 1.0, fx + 1.0, 0, 1.6, fz - 0.8, fz + 0.8);
  box(FORGE_G, stdM('#1a1a20'), fx - 0.5, fx + 0.5, 1.6, 6.9, fz - 0.4, fz + 0.4);
  FORGE_MOUTH = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.6), neonM('#ff8a1a')); FORGE_MOUTH.position.set(fx, 0.75, fz + 0.81); FORGE_G.add(FORGE_MOUTH);
  glowSprite(FORGE_G, fx, 0.8, fz + 1.0, 3.2, '#ff8a1a', 0.7);
  // el banco de trabajo con tornillo y cajas de piezas
  const bx = FORGE_X + 5.6, bz = -3.2; box(FORGE_G, stdM('#3a2a1c'), bx - 1.4, bx + 1.4, 0.86, 0.94, bz - 0.5, bz + 0.5); for (const [a, b] of [[-1.3, -0.4], [1.3, -0.4], [-1.3, 0.4], [1.3, 0.4]]) box(FORGE_G, metalM, bx + a - 0.04, bx + a + 0.04, 0, 0.86, bz + b - 0.04, bz + b + 0.04);
  box(FORGE_G, stdM('#2a4a6a', { metalness: 0.6 }), bx - 1.1, bx - 0.7, 0.94, 1.2, bz - 0.2, bz + 0.2);
  for (let k = 0; k < 3; k++) box(FORGE_G, stdM(['#00a8b8', '#c89a00', '#3a3e4a'][k]), bx - 0.2 + k * 0.45, bx + 0.2 + k * 0.45, 0.94, 1.14 + 0.06 * k, bz - 0.2, bz + 0.2);
  for (const [cx, cz, s] of [[-6.4, -5.2, 1], [-5.4, -5.6, 0.7], [7.8, -5.2, 0.9]]) box(FORGE_G, stdM('#5a4028', { roughness: 0.8 }), FORGE_X + cx - 0.45 * s, FORGE_X + cx + 0.45 * s, 0, 0.9 * s, cz - 0.45 * s, cz + 0.45 * s);
  // pantallas holográficas flotantes
  for (const [hx, hy, hz, txt, c] of [[-1.6, 3.4, -4.2, 'PROBLEMA → SOLUCIÓN', '#00F0FF'], [3.0, 3.8, -4.6, '+ $ COBRADO', '#FFD000'], [-6.6, 3.0, -4.8, 'CLIENTE REAL ✓', '#00F0FF']]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.9), new THREE.MeshBasicMaterial({ map: labelTex([{ t: txt, size: 80, y: 128, c }], 1024, 384, { bg: 'rgba(0,30,40,0.55)' }), transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    m.position.set(FORGE_X + hx, hy, hz); FORGE_G.add(m); HOLOS.push(m); glowSprite(FORGE_G, FORGE_X + hx, hy, hz + 0.05, 2.8, c, 0.15);
  }
  // cadenas que cuelgan del techo
  for (const cx of [-2.4, 1.6, 4.4]) for (let k = 0; k < 14; k++) { const lk = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 12), metalM); lk.position.set(FORGE_X + cx, 7 - k * 0.11, -2.8); lk.rotation.y = k % 2 ? Math.PI / 2 : 0; FORGE_G.add(lk); }
  // el yunque
  const ax = ANVIL_X, steel = stdM('#2a2e38', { metalness: 0.9, roughness: 0.35 });
  box(FORGE_G, steel, ax - 0.2, ax + 0.2, 0, 0.36, -0.18, 0.18); box(FORGE_G, steel, ax - 0.13, ax + 0.13, 0.36, 0.62, -0.12, 0.12); box(FORGE_G, steel, ax - 0.34, ax + 0.3, 0.62, ANVIL_TOP, -0.15, 0.15);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.36, 16), steel); horn.rotation.z = -Math.PI / 2; horn.position.set(ax + 0.48, ANVIL_TOP - 0.07, 0); FORGE_G.add(horn);
  box(FORGE_G, neonM('#00F0FF'), ax - 0.34, ax + 0.3, ANVIL_TOP - 0.012, ANVIL_TOP - 0.004, 0.151, 0.156);
  // la llave SOLUCIÓN REAL (brilla)
  KEY3 = new THREE.Group(); FORGE_G.add(KEY3);
  const kM = stdM('#FFD000', { metalness: 0.9, roughness: 0.2, emissive: col('#ffb000'), emissiveIntensity: 1.1 });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 10, 28), kM); bow.position.x = -0.16; KEY3.add(bow);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 10), kM); shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.04; KEY3.add(shaft);
  for (const [dx, h] of [[0.12, 0.06], [0.16, 0.04], [0.19, 0.07]]) { const tth = new THREE.Mesh(new THREE.BoxGeometry(0.022, h, 0.02), kM); tth.position.set(dx, -h / 2, 0); KEY3.add(tth); }
  KEY3.userData.glow = glowSprite(KEY3, 0, 0, 0.05, 0.9, '#FFD000', 0.7);
  KEY3.userData.label = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex([{ t: 'SOLUCIÓN REAL', size: 80, y: 70, c: '#08090E' }], 640, 140, { bg: '#FFD000' }), transparent: true, depthWrite: false, toneMapped: false })); KEY3.userData.label.scale.set(0.95, 0.21, 1); KEY3.userData.label.position.set(0.02, 0.24, 0); KEY3.add(KEY3.userData.label);
  // el candado gigante PROBLEMA REAL en su poste (el ojo de la cerradura mira hacia él)
  cyl(FORGE_G, stdM('#3a3e4a', { metalness: 0.8 }), LOCK_X + 0.25, 0, LOCK_Y - 0.3, 0, 0.09, 0.12, 12); box(FORGE_G, stdM('#3a3e4a', { metalness: 0.8 }), LOCK_X - 0.05, LOCK_X + 0.55, 0, 0.06, -0.3, 0.3);
  LOCK3 = new THREE.Group(); LOCK3.position.set(LOCK_X + 0.25, LOCK_Y, 0); FORGE_G.add(LOCK3);
  const lb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.26), stdM('#EC1D16', { metalness: 0.5, roughness: 0.35, emissive: col('#4a0400'), emissiveIntensity: 0.4 })); LOCK3.add(lb);
  LOCK_SHACKLE = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 12, 28, Math.PI), stdM('#d8dce8', { metalness: 0.6, roughness: 0.25, emissive: col('#3a3e48'), emissiveIntensity: 0.6 })); LOCK_SHACKLE.position.y = 0.27; LOCK3.add(LOCK_SHACKLE);
  const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.2), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'PROBLEMA', size: 92, y: 70, c: '#F5F0E8' }, { t: 'REAL', size: 92, y: 170, c: '#F5F0E8' }], 512, 230, { bg: 'rgba(0,0,0,0)' }), transparent: true, toneMapped: false })); ph.position.set(0, -0.05, 0.131); LOCK3.add(ph);
  const khole = new THREE.Mesh(new THREE.CircleGeometry(0.04, 14), stdM('#08090E')); khole.rotation.y = -Math.PI / 2; khole.position.set(-0.252, 0, 0); LOCK3.add(khole);
  LOCK3.userData.glow = glowSprite(LOCK3, 0, 0, 0.2, 1.6, '#EC1D16', 0.3);
  // las ideas bonitas: burbujas pastel con su etiqueta
  for (const [c, dx, dy, dz] of [['#ffb8d8', -1.0, 2.2, -0.6], ['#c8b8ff', 0.2, 2.5, -0.9], ['#b8f0e0', 1.3, 2.1, -0.7], ['#ffe0b0', -0.2, 1.9, -1.2]]) {
    const g = new THREE.Group(); g.position.set(FORGE_X + dx, dy, dz); FORGE_G.add(g);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), new THREE.MeshStandardMaterial({ color: col(c), transparent: true, opacity: 0.8, roughness: 0.1, emissive: col(c), emissiveIntensity: 1.0 })); g.add(b);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex([{ t: 'idea bonita ♥', size: 64, y: 62, c: '#7a3a5a' }], 512, 120, { bg: c }), transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(0.62, 0.15, 1); s.position.y = 0.34; g.add(s);
    g.userData.base = V3(FORGE_X + dx, dy, dz); IDEAS.push(g);
  }
}
const fgKey = new THREE.SpotLight(col('#e8fcff'), 0, 16, 0.6, 0.5, 1.2); fgKey.position.set(FORGE_X + 2.5, 6, 5); fgKey.target.position.set(FORGE_X + 0.8, 0.9, 0); FORGE_G.add(fgKey, fgKey.target);
const fgT = plight(FORGE_G, '#00F0FF', 0, 12, FORGE_X - 2.5, 2.4, 1.2), fgG = plight(FORGE_G, '#FFD000', 0, 8, ANVIL_X, 1.3, 0.6), fgF = plight(FORGE_G, '#ff8a1a', 0, 10, FORGE_X - 3.6, 1.0, -2.2), fgL = plight(FORGE_G, '#EC1D16', 0, 5, LOCK_X, LOCK_Y, 0.8);

// ------------------------------------------------------------------ 5e. la calle al amanecer: acera, farolas, locales, el solar donde los 50 mensajes vuelven como bloques dorados y levantan TU NEGOCIO
const CITY_G = new THREE.Group(); scene.add(CITY_G);
const CW_Y = 0.12, LOT_X0 = CITY_X + 1.2, LOT_Z = -6.4;
let PLANES = [], BLOCKS = [], BIZ_SIGN = null;
{
  const swTex = tiled(T_STONE, 30, 3);
  box(CITY_G, stdM('#ffffff', { map: swTex, color: col('#5a5a66'), roughness: 0.8 }), CITY_X - 20, CITY_X + 26, 0, CW_Y, -2.6, 1.4);
  box(CITY_G, stdM('#8a8a94'), CITY_X - 20, CITY_X + 26, 0, CW_Y + 0.01, 1.3, 1.45);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(50, 12), stdM('#1a1c24', { roughness: 0.6, metalness: 0.2 })); road.rotation.x = -Math.PI / 2; road.position.set(CITY_X + 3, 0, 7.4); CITY_G.add(road);
  for (let k = 0; k < 14; k++) box(CITY_G, neonM('#d8d0b0'), CITY_X - 18 + k * 3.4, CITY_X - 16.6 + k * 3.4, 0.005, 0.01, 4.4, 4.55);
  // el solar detrás de la acera: suelo de tierra, valla baja y cimientos
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), stdM('#3a2a20', { roughness: 1 })); lot.rotation.x = -Math.PI / 2; lot.position.set(LOT_X0 + 3.5, 0.005, LOT_Z + 0.5); CITY_G.add(lot);
  for (let k = 0; k <= 18; k++) { const x = LOT_X0 - 2 + k * 0.6; box(CITY_G, stdM('#c89a00'), x - 0.03, x + 0.03, 0, 0.9, -2.75, -2.7); } box(CITY_G, stdM('#c89a00'), LOT_X0 - 2, LOT_X0 + 8.8, 0.82, 0.88, -2.76, -2.69);
  box(CITY_G, stdM('#6a6a72'), LOT_X0 - 0.2, LOT_X0 + 7.2, 0, 0.12, LOT_Z - 1.6, LOT_Z + 1.6);
  // locales vacíos «SE RENTA» y una cafetería abierta a los lados del solar
  const shop = (x0, x1, txt, c, open) => {
    box(CITY_G, stdM('#2a2a36', { roughness: 0.7 }), x0, x1, 0, 4.2, -5.4, -2.9);
    const tex = flatTex((g, w, h) => { g.fillStyle = open ? '#3a2a1a' : '#14141c'; g.fillRect(0, 0, w, h); if (open) { g.fillStyle = 'rgba(255,208,0,0.5)'; for (let k = 0; k < 5; k++) g.fillRect(40 + k * 90, 140, 50, 80); } else { g.fillStyle = '#F5F0E8'; g.fillRect(w / 2 - 120, h / 2 - 50, 240, 100); g.fillStyle = '#EC1D16'; g.font = `900 48px ${W_FONT}`; g.textAlign = 'center'; g.fillText('SE RENTA', w / 2, h / 2 + 16); } }, 512, 320);
    plane(CITY_G, tex, x1 - x0 - 0.4, 2.0, (x0 + x1) / 2, 1.3, -2.88, 0, false).material.emissive = col(open ? '#3a2a10' : '#000000');
    neonSign(CITY_G, txt, (x0 + x1) / 2, 3.3, -2.86, x1 - x0 - 0.6, 0.55, c, 130);
  };
  shop(CITY_X - 9.0, CITY_X - 5.4, 'CAFÉ', '#FFD000', true); shop(CITY_X - 5.2, CITY_X - 1.6, 'SE RENTA', '#EC1D16', false); shop(CITY_X + 10.4, CITY_X + 14.0, 'TALLER', '#00F0FF', true);
  // farolas, banco, buzón, boca de riego
  for (const lx of [-7, -1.2, 5, 11]) { cyl(CITY_G, metalM, CITY_X + lx, CW_Y, 4.2, -2.2, 0.06, 0.05, 10); rod(CITY_G, metalM, V3(CITY_X + lx, 4.1, -2.2), V3(CITY_X + lx + 0.5, 4.2, -2.2), 0.04, 6); const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), neonM('#ffe2a0')); lamp.position.set(CITY_X + lx + 0.55, 4.1, -2.2); CITY_G.add(lamp); glowSprite(CITY_G, CITY_X + lx + 0.55, 4.1, -2.2, 2.0, '#ffd890', 0.55); }
  box(CITY_G, stdM('#1a5a8a'), CITY_X - 3.0, CITY_X - 2.6, CW_Y, CW_Y + 1.0, -2.35, -1.95); box(CITY_G, stdM('#EC1D16'), CITY_X + 8.0, CITY_X + 8.2, CW_Y, CW_Y + 0.6, -2.3, -2.1);
  box(CITY_G, darkWood, CITY_X - 10.6, CITY_X - 9.2, CW_Y + 0.42, CW_Y + 0.48, -2.4, -2.0); box(CITY_G, darkWood, CITY_X - 10.6, CITY_X - 9.2, CW_Y + 0.48, CW_Y + 0.9, -2.42, -2.36);
  // el horizonte al amanecer
  skyline(CITY_G, CITY_X - 70, CITY_X + 80, -60, 21, 12, 40, 0.3);
  skyline(CITY_G, CITY_X - 50, CITY_X + 60, -34, 23, 8, 22, 0.35);
  // los 50 mensajes: avioncitos de papel de luz turquesa
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0.16, 0, 0, -0.1, 0, 0.09, -0.06, 0.012, 0, 0.16, 0, 0, -0.06, 0.012, 0, -0.1, 0, -0.09, 0.16, 0, 0, -0.06, 0.012, 0, -0.08, -0.04, 0]), 3)); pg.computeVertexNormals();
  for (let i = 0; i < 50; i++) { const m = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ color: col(i % 7 ? '#00F0FF' : '#FFD000'), side: THREE.DoubleSide, toneMapped: false })); const g = new THREE.Group(); g.add(m); g.userData.glow = glowSprite(g, 0, 0, 0, 0.6, i % 7 ? '#00F0FF' : '#FFD000', 0.6); g.visible = false; CITY_G.add(g); PLANES.push(g); }
  // TU NEGOCIO: los bloques dorados que encajan en el solar
  const bM = new THREE.MeshStandardMaterial({ map: T_GOLD, metalness: 0.55, roughness: 0.45, emissive: col('#ffb000'), emissiveIntensity: 0.12 });
  const bEdge = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.08, 0.78, 1.6)), bLM = new THREE.LineBasicMaterial({ color: col('#3a2400') });
  const cols = 6, rows = 5;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols - (j === rows - 1 ? 2 : 0); i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.78, 1.6), bM); const x = LOT_X0 + 0.6 + i * 1.12 + (j === rows - 1 ? 1.12 : 0), y = 0.12 + 0.4 + j * 0.8; m.add(new THREE.LineSegments(bEdge, bLM)); m.userData.home = V3(x, y, LOT_Z); m.visible = false; CITY_G.add(m); BLOCKS.push(m); }
  BIZ_SIGN = neonSign(CITY_G, 'TU NEGOCIO', LOT_X0 + 3.4, 2.15, LOT_Z + 0.86, 4.6, 0.82, '#00F0FF', 128); BIZ_SIGN.visible = false;
}
const ctKey = new THREE.SpotLight(col('#fff0d8'), 0, 22, 0.7, 0.6, 1.2); ctKey.position.set(CITY_X + 3, 7, 6); ctKey.target.position.set(CITY_X + 2, 1, -2); CITY_G.add(ctKey, ctKey.target);
const ctT = plight(CITY_G, '#00F0FF', 0, 14, CITY_X - 2, 2.4, 1.5), ctG = plight(CITY_G, '#FFD000', 0, 16, LOT_X0 + 3.5, 3, LOT_Z + 2.5), ctS = plight(CITY_G, '#ffb070', 0, 40, CITY_X + 6, 6, -10);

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

const T = { END: 63.7, RECEIPT: 5.6, PRIOR: 16.95, ROOF: 20.3, WAIT: 29.4, FORGE: 35.76, STEPS: 40.75, PLANES: 49.75, FINAL: 52.9 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['vault', 0], ['receipt', 'RECEIPT'], ['prior', 'PRIOR'], ['roof', 'ROOF'], ['wait', 'WAIT'], ['forge', 'FORGE'], ['steps', 'STEPS'], ['planes', 'PLANES'], ['final', 'FINAL']];
function setAt(t) { let s = 'vault'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { receipt: 1, prior: 1, steps: 1 };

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
  // T6 E05: bolsillos vacíos, apoyado en el cofre, el teléfono en las manos y en alto, sentado esperando, la llave en el candado
  pocketsOut: { lean: 4, head: 30, ua_l: -20, fa_l: 30, ua_r: 20, fa_r: 30, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  leanWatch: { lean: 8, head: 20, ua_l: 64, fa_l: 104, ua_r: 50, fa_r: 20, th_l: -4, sh_l: 0, th_r: 16, sh_r: -6 },
  smugLean: { lean: -4, head: -12, ua_l: -30, fa_l: 120, ua_r: 50, fa_r: 20, th_l: -4, sh_l: 0, th_r: 16, sh_r: -6 },
  holdPhone: { lean: 4, head: 26, ua_l: 34, fa_l: 86, ua_r: 38, fa_r: 82, th_l: -4, sh_l: 0, th_r: 6, sh_r: 0 },
  holdPhoneUp: { lean: -4, head: -22, ua_l: 34, fa_l: 86, ua_r: 38, fa_r: 82, th_l: -6, sh_l: 0, th_r: 8, sh_r: 0 },
  phoneUp: { lean: -6, head: -24, ua_l: 14, fa_l: 20, ua_r: 162, fa_r: 8, th_l: -8, sh_l: 0, th_r: 10, sh_r: 0 },
  sitWatch: { lean: 14, head: 20, ua_l: 64, fa_l: 104, ua_r: 30, fa_r: 60, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitDroop: { lean: 30, head: 40, ua_l: 20, fa_l: 30, ua_r: 24, fa_r: 34, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  keyIn: { lean: 6, head: 4, ua_l: 10, fa_l: 40, ua_r: 86, fa_r: 4, th_l: -14, sh_l: 0, th_r: 16, sh_r: -6 },
  fistUp: { lean: -6, head: -16, ua_l: 14, fa_l: 50, ua_r: 150, fa_r: 30, th_l: -12, sh_l: 0, th_r: 12, sh_r: 0 },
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
// ------------------------------------------------------------------ coreografía del héroe (T6 E05): los bolsillos vacíos frente al cofre CAPITAL, el teléfono que despliega la red,
// la sala de espera donde se levanta, la forja de la llave SOLUCIÓN REAL, los 50 mensajes y la salida de perfil frente a TU NEGOCIO
const AW = { plan: null }, KW = { plan: null };
const WALK_X0 = CITY_X - 3.0, WALK_STRIDE = 0.62, VX = VAULT_X - 0.2, FG_X0 = FORGE_X + 0.02, FG_X1 = LOCK_X - 0.8;
function buildPlans() {
  AW.plan = walkPlan(EV.steps.walk, WALK_X0, WALK_STRIDE, () => CW_Y, true);
  KW.plan = walkPlan([37.95, 0.34, 3], FG_X0, (FG_X1 - FG_X0) / 3, () => 0, true);
}
const HITS = () => [T.FORGE, T.FORGE + 0.55, T.FORGE + 1.1], GRAB_T = () => 37.62, INSERT_T = () => EV.problemas - 0.1, TURN_T = () => EV.reales;
const STAND_T = () => EV.construye - 0.02, HAND = { x: 0, y: 0, z: 0, ok: false };
// brillo kintsugi: nace con el DROP de la forja y ya no se apaga
const kin = (t) => (t < T.FORGE ? 0 : clamp(0.35 + 0.65 * smooth(prog(t, T.FORGE + 0.4, T.FORGE + 1.8))));
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0, pockets: 0, hammer: false, phone: false });
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'vault') {
    // saca los bolsillos vacíos; «¡claro!»; se apoya en el cofre mirando el reloj; «¿verdad, tiburón?»
    x = VX; z = 0;
    if (t < EV.claro - 0.12) { p = breathe(PS.pocketsOut, t, 0.6); p.head += 4 * Math.sin(t * 3); r.pockets = smooth(prog(t, 0.05, 0.4)); r.mood = 'hurt'; }
    else if (t < EV.cuando - 0.1) { const u = smooth(prog(t, EV.claro - 0.12, EV.claro + 0.15)); p = mix(PS.pocketsOut, breathe(PS.shrug, t, 0.6), u); r.pockets = 1 - u; r.mood = 'smug'; }
    else {
      const u = smooth(prog(t, EV.cuando - 0.1, EV.cuando + 0.25)); p = mix(PS.shrug, breathe(PS.leanWatch, t, 0.5), u);
      r.ikW.push({ side: 'r', amt: u, w: V3(CHEST_X - 0.36, CHEST_TOP + 0.04, 0) });
      if (t >= EV.verdad - 0.12) { p = mix(p, breathe(PS.smugLean, t, 0.5), smooth(prog(t, EV.verdad - 0.12, EV.verdad + 0.15))); r.mood = 'smug'; } else r.mood = 'calm';
      p.th_r += 6 * Math.max(0, Math.sin(t * 9)) * (t < EV.verdad ? 1 : 0);
    }
    y = supportDepth(p) + 0.02; plant(x, 0, z);
  } else if (set === 'roof') {
    // el teléfono en las dos manos; la red sale de la pantalla; al final mira hacia arriba
    x = ROOF_X; z = 0;
    const up = smooth(prog(t, EV.alcance - 0.2, EV.alcance + 0.3));
    p = mix(breathe(PS.holdPhone, t, 0.4), breathe(PS.holdPhoneUp, t, 0.4), up);
    r.ikW.push({ side: 'r', amt: 1, w: V3(PH_HX + 0.045, PH_HY - 0.06, 0) }, { side: 'l', amt: 1, w: V3(PH_HX - 0.045, PH_HY - 0.07, 0) });
    y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = t >= EV.millonario ? 'proud' : t >= EV.poder ? 'excited' : 'focus';
  } else if (set === 'wait') {
    // sentado frente a la puerta INVERSORES; mira el reloj; se levanta de golpe; la silla cae; «no se espera»
    z = 0; r.pull = 0.18;
    if (t < STAND_T()) {
      x = WAIT_X - 0.12; const w2 = smooth(prog(t, EV.financiarte - 0.2, EV.financiarte + 0.2)) * (1 - smooth(prog(t, EV.ganas + 0.2, EV.capital3)));
      p = mix(breathe(PS.sitDroop, t, 0.5), breathe(PS.sitWatch, t, 0.4), w2);
      if (t >= EV.alguien - 0.15 && t < EV.financiarte - 0.2) { const u = smooth(prog(t, EV.alguien - 0.15, EV.alguien + 0.15)); p.head = lerp(p.head, -4, u); p.lean = lerp(p.lean, 12, u); }
      if (t >= EV.capital3 - 0.1) { const u = smooth(prog(t, EV.capital3 - 0.1, EV.capital3 + 0.2)); p = mix(p, { ...PS.sitStiff, head: -14 }, u); }
      y = SEAT_Y + 0.035; r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.5, 0, z) }, { side: 'l', amt: 1, w: V3(x + 0.44, 0, z) });
      r.mood = t >= EV.capital3 ? 'fierce' : t >= EV.financiarte ? 'tired' : 'numb';
    } else {
      const u = smooth(prog(t, STAND_T(), STAND_T() + 0.3)); x = WAIT_X - 0.12 + 0.3 * u;
      p = mix(PS.sitStiff, breathe(PS.power, t, 0.5), u);
      if (t >= EV.no_se - 0.15) { p = mix(p, breathe(PS.fists, t, 0.5), smooth(prog(t, EV.no_se - 0.15, EV.no_se + 0.1))); r.fs = t >= EV.no_se + 0.05 ? -1 : 1; }
      y = lerp(SEAT_Y + 0.035, supportDepth(p) + 0.02, u); plant(x + 0.12 * (1 - u), 0, z); r.mood = 'fierce';
    }
  } else if (set === 'forge') {
    // ¡DROP!: tres martillazos sobre la llave; las ideas bonitas revientan; agarra la llave, camina al candado y lo abre
    z = 0; r.pull = 0.3;
    if (t < KW.plan.t0 - 0.05) {
      x = FG_X0; r.hammer = t < GRAB_T();
      let ph = 0; for (const h of HITS().slice(1)) if (t >= h - 0.42 && t < h) ph = Math.max(ph, smooth(prog(t, h - 0.42, h - 0.16)) * (1 - smooth(prog(t, h - 0.1, h))));
      p = mix(breathe(PS.hammerDown, t, 0.3), PS.hammerUp, ph);
      if (t >= HITS()[2] + 0.13) p = mix(PS.hammerDown, breathe(PS.stand, t, 0.5), smooth(prog(t, HITS()[2] + 0.13, HITS()[2] + 0.5)));
      if (t >= EV.ideas - 0.2 && t < GRAB_T() - 0.2) { p.head = lerp(p.head, -10, smooth(prog(t, EV.ideas - 0.2, EV.ideas + 0.1))); }
      if (t >= GRAB_T() - 0.25) { const u = smooth(prog(t, GRAB_T() - 0.25, GRAB_T())) * (1 - smooth(prog(t, GRAB_T() + 0.1, GRAB_T() + 0.3))); r.ikW.push({ side: 'r', amt: u, w: V3(ANVIL_X - 0.1, ANVIL_TOP + 0.03, 0) }); p = mix(p, PS.pressBtn, u * 0.7); }
      y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = t >= EV.ideas ? 'smug' : 'fierce';
    } else if (t < INSERT_T()) { const o = walkActor(r, KW.plan, t, PS.walkProud); x = o.x; y = o.y; p = o.p; p.ua_r = 40; p.fa_r = 50; r.mood = 'fierce'; }
    else {
      x = FG_X1 - 0.085; const u = smooth(prog(t, INSERT_T(), INSERT_T() + 0.25));
      p = mix(breathe(PS.stand, t, 0.4), breathe(PS.keyIn, t, 0.3), u);
      r.ikW.push({ side: 'r', amt: u * (1 - smooth(prog(t, TURN_T() + 0.45, TURN_T() + 0.75))), w: V3(LOCK_X - 0.36, LOCK_Y - 0.01, 0) });
      if (t >= TURN_T() + 0.45) p = mix(p, breathe(PS.fistUp, t, 0.5), smooth(prog(t, TURN_T() + 0.45, TURN_T() + 0.75)));
      y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = t >= TURN_T() ? 'proud' : 'fierce';
    }
  } else if (set === 'planes') {
    // el teléfono en alto: salen los cincuenta mensajes
    x = WALK_X0; z = 0; r.phone = true;
    const u = smooth(prog(t, T.PLANES, EV.manda + 0.05));
    p = mix(breathe(PS.holdPhone, t, 0.4), breathe(PS.phoneUp, t, 0.4), u);
    if (t >= EV.trabajo) p = mix(p, breathe(PS.power, t, 0.5), smooth(prog(t, EV.trabajo, EV.trabajo + 0.4)));
    y = CW_Y + supportDepth(p) + 0.02; plant(x, CW_Y, z); r.mood = t >= EV.manda ? 'fierce' : 'focus';
  } else if (set === 'final') {
    // de perfil por la acera: detrás, los mensajes vuelven como bloques dorados y levantan TU NEGOCIO
    if (t < EV.steps.walk[0] - 0.08) { x = WALK_X0; p = breathe(PS.power, t, 0.5); y = CW_Y + supportDepth(p) + 0.02; plant(x, CW_Y, z); r.mood = 'proud'; }
    else {
      const o = walkActor(r, AW.plan, t, PS.walkProud); x = o.x; y = o.y; p = o.p; r.mood = 'proud';
      if (t >= EV.final - 0.15) p = mix(p, breathe(PS.victory, t, 0.6), smooth(prog(t, EV.final - 0.15, EV.final + 0.2)));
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

MOOD.laughing = { laugh: true, open: 0.9 };

// ------------------------------------------------------------------ objetos 2D en la mano: martillo de forja, teléfono turquesa, bolsillos vacíos con su polilla
function hammer2D(J, ppm) {
  const h = J.ha_r, e = J.el_r, dx = h[0] - e[0], dy = h[1] - e[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const tip = [h[0] + ux * ppm * 0.34, h[1] + uy * ppm * 0.34];
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = '#3a2614'; ctx.lineWidth = ppm * 0.035; ctx.beginPath(); ctx.moveTo(h[0] - ux * ppm * 0.05, h[1] - uy * ppm * 0.05); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
  ctx.strokeStyle = '#2a2e38'; ctx.lineWidth = ppm * 0.09; ctx.beginPath(); ctx.moveTo(tip[0] - uy * ppm * 0.09, tip[1] + ux * ppm * 0.09); ctx.lineTo(tip[0] + uy * ppm * 0.07, tip[1] - ux * ppm * 0.07); ctx.stroke();
  ctx.strokeStyle = '#00F0FF'; ctx.lineWidth = ppm * 0.012; ctx.beginPath(); ctx.moveTo(tip[0] - uy * ppm * 0.09, tip[1] + ux * ppm * 0.09); ctx.lineTo(tip[0] + uy * ppm * 0.07, tip[1] - ux * ppm * 0.07); ctx.stroke();
  ctx.restore();
}
function phone2D(J, ppm, t) {
  const h = J.ha_r, w = 0.08 * ppm, hh = 0.15 * ppm;
  ctx.save(); ctx.translate(h[0], h[1] - hh * 0.35); ctx.rotate(0.15 * J.f);
  ctx.shadowColor = '#00F0FF'; ctx.shadowBlur = 30; ctx.fillStyle = '#05070c'; rrect(ctx, -w / 2 - 3, -hh / 2 - 3, w + 6, hh + 6, 6); ctx.fill(); ctx.shadowBlur = 0;
  const g = ctx.createLinearGradient(0, -hh / 2, 0, hh / 2); g.addColorStop(0, '#00F0FF'); g.addColorStop(1, '#FFD000'); ctx.fillStyle = g; rrect(ctx, -w / 2, -hh / 2, w, hh, 4); ctx.fill();
  ctx.fillStyle = '#08090E'; ctx.font = `900 ${Math.round(hh * 0.3)}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✉', 0, 0);
  ctx.restore();
}
function pockets2D(J, ppm, a, t) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= a;
  for (const s of [-1, 1]) {
    const x = J.hip[0] + s * 0.075 * ppm, y = J.hip[1] + 0.01 * ppm, w = 0.08 * ppm, h = 0.11 * ppm * a;
    ctx.fillStyle = '#F5F0E8'; ctx.strokeStyle = '#08090E'; ctx.lineWidth = Math.max(2, ppm * 0.008);
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w * 0.38, y + h); ctx.quadraticCurveTo(x, y + h * 1.25, x - w * 0.38, y + h); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // la polilla que sale del bolsillo
  const u = prog(t, 0.35, 1.8);
  if (u > 0 && u < 1) { const x = J.hip[0] + 0.07 * ppm + 0.35 * ppm * u + 0.04 * ppm * Math.sin(u * 20), y = J.hip[1] - 0.9 * ppm * u, f = Math.sin(t * 40) * 0.5 + 0.5; ctx.fillStyle = '#8a8478'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + s * 0.016 * ppm, y, 0.018 * ppm, 0.01 * ppm * (0.4 + f), s * 0.5, 0, 7); ctx.fill(); } }
  ctx.restore();
}

// ------------------------------------------------------------------ el mundo: candado del cofre, pantalla del teléfono, la red, la oficina que se apaga, el reloj, las telarañas, la silla, la llave, las ideas, el candado, los avioncitos y los bloques dorados
function updateWorld(t, set) {
  VAULT_G.visible = set === 'vault'; ROOF_G.visible = set === 'roof'; WAIT_G.visible = set === 'wait'; FORGE_G.visible = set === 'forge'; CITY_G.visible = set === 'planes' || set === 'final';
  if (VAULT_G.visible) { const w = prog(t, EV.capital - 0.1, EV.capital + 0.5); CHEST_LOCK.rotation.z = w > 0 && w < 1 ? 0.35 * Math.sin(w * 30) * (1 - w) : 0; }
  if (ROOF_G.visible) {
    const u = Math.round(20 * prog(t, EV.telefono - 0.3, EV.gratis + 0.1)) / 20;
    if (PHONE3.userData.u !== u) { drawPhone3(t, u); PHONE3.userData.u = u; }
    PHONE3.userData.glow.material.opacity = 0.35 + 0.3 * u;
    const g = smooth(prog(t, EV.poder - 0.4, EV.gratis + 0.4)), R = 2 + 32 * g;
    NET_NODES.forEach((n) => { const on = smooth(clamp((R - n.d) / 3)); n.m.visible = on > 0.02; n.m.scale.setScalar(on * (1 + 0.25 * Math.sin(t * 6 + n.d))); n.g.material.opacity = 0.6 * on; });
    NET_LINES.material.opacity = 0.95 * g; NET_LINES.geometry.setDrawRange(0, Math.floor(NET_LINES.geometry.attributes.position.count * clamp(g * 1.2)));
    NET_LABELS.forEach((l) => { const on = smooth(clamp((R - l.d - 1) / 2)); l.s.visible = on > 0.02; l.s.material.opacity = on; });
    const off = smooth(prog(t, EV.veinte, EV.veinte + 0.6));
    OFFICE_WIN.emissiveIntensity = 0.28 * (1 - off) + 0.25 * off * (Math.sin(t * 40) > 0.6 && t < EV.veinte + 0.4 ? 1 : 0); OFFICE_WIN.color.set(off > 0.5 ? '#3a3e46' : '#6a6e76');
    OFFICE_SIGN.material.opacity = 1 - 0.75 * off;
    ROOF_G.userData.beacon.material.opacity = (t * 1.2) % 1 < 0.3 ? 0.9 : 0.1;
  }
  if (WAIT_G.visible) {
    const sp = t < EV.sigues ? 0.3 : 0.3 + 14 * smooth(prog(t, EV.sigues, EV.sigues + 1));
    WCLOCK.userData.m.rotation.z = -(t - T.WAIT) * sp * 2; WCLOCK.userData.h.rotation.z = -(t - T.WAIT) * sp * 2 / 12;
    const txt = t >= EV.sil[0] ? '' : `TURNO: INVERSOR ${'.'.repeat(1 + Math.floor(t * 2) % 3)}`;
    if (TURN_LED.last !== txt) { const g = TURN_LED.g; g.fillStyle = '#100404'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#ff3a1a'; g.font = `900 110px ${W_FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.shadowColor = '#ff3a1a'; g.shadowBlur = 20; g.fillText(txt, 40, 128); g.shadowBlur = 0; TURN_LED.t.needsUpdate = true; TURN_LED.last = txt; }
    const web = smooth(prog(t, EV.esperando, EV.ganas));
    WEBS.forEach((m, i) => { m.material.opacity = 0.75 * smooth(clamp(web * 1.6 - i * 0.2)); m.scale.setScalar(0.4 + 0.6 * web); });
    if (t >= STAND_T()) WEBS.forEach((m, i) => { if (i < 1) m.material.opacity *= 1 - smooth(prog(t, STAND_T(), STAND_T() + 0.2)); });
    const f = prog(t, STAND_T() + 0.02, STAND_T() + 0.36), th = 1.45 * (f < 1 ? easeIn(f) : 1) - (f >= 1 ? 0.12 * Math.exp(-(t - STAND_T() - 0.36) / 0.08) * Math.sin((t - STAND_T()) * 40) : 0);
    CHAIR0.rotation.z = th; CHAIR0.position.set(WAIT_X - 0.05 + (-0.22 + 0.22 * Math.cos(th)) - 0.0, 0.22 * Math.sin(th), 0);
    const dark = t >= EV.sil[0];
    FLUOS.forEach((m, i) => { m.material.color.set(dark ? '#1a2220' : (Math.sin(t * 31 + i * 7) > 0.97 ? '#8aa898' : '#e8fff4')); });
  }
  if (FORGE_G.visible) {
    const hits = HITS().filter((h) => t >= h).length, heat = 0.35 + 0.22 * hits + 0.4 * pulseOn(t, HITS()[Math.max(0, hits - 1)], 0.25);
    KEY3.userData.glow.material.opacity = Math.min(1, heat); KEY3.children[0].material.emissiveIntensity = 0.5 + heat;
    KEY3.userData.label.material.opacity = 1;
    const op = smooth(prog(t, TURN_T() + 0.05, TURN_T() + 0.25)); LOCK_SHACKLE.position.y = 0.27 + 0.17 * op; LOCK_SHACKLE.rotation.y = 0.9 * smooth(prog(t, TURN_T() + 0.25, TURN_T() + 0.6));
    LOCK3.children[0].material.emissive.set(op > 0.5 ? '#140c00' : '#4a0400'); LOCK3.children[2].material.color.set(op > 0.5 ? '#08090E' : '#ffffff'); LOCK3.children[0].material.color.set(op > 0.5 ? '#FFD000' : '#EC1D16'); LOCK3.userData.glow.material.color.set(op > 0.5 ? '#FFD000' : '#EC1D16'); LOCK3.userData.glow.material.opacity = (op > 0.5 ? 0.12 : 0.25) + 0.25 * pulseOn(t, TURN_T() + 0.1, 0.6);
    IDEAS.forEach((g, k) => { const tp = EV.bonitas + 0.09 * k, b = g.userData.base, pu = prog(t, tp, tp + 0.12); g.visible = t < tp + 0.12; g.position.set(b.x + 0.15 * Math.sin(t * 1.3 + k), b.y + 0.12 * Math.sin(t * 1.9 + k * 2), b.z); g.scale.setScalar((1 + 0.6 * pu) * smooth(prog(t, T.FORGE, T.FORGE + 0.3 + 0.1 * k))); g.children.forEach((c) => { c.material.opacity = (c.isSprite ? 1 : 0.75) * (1 - pu); }); });
    FORGE_MOUTH.material.color.setRGB(1, 0.45 + 0.15 * Math.sin(t * 17) * Math.sin(t * 5), 0.08);
    HOLOS.forEach((m, i) => { m.position.y += 0.002 * Math.sin(t * 2 + i); m.material.opacity = 0.75 + 0.15 * Math.sin(t * 9 + i * 3); });
  }
  if (CITY_G.visible) {
    BLOCKS.forEach((m, k) => { const tl = EV.no_f + 0.12 * k, u = prog(t, tl - 0.35, tl), h = m.userData.home; m.visible = set === 'final' && t >= tl - 0.35; if (!m.visible) return; m.position.set(h.x, h.y + 12 * (1 - easeIn(u)) - (u >= 1 ? 0.05 * Math.exp(-(t - tl) / 0.06) * Math.sin((t - tl) * 50) : 0), h.z); m.rotation.y = 0.6 * (1 - u); });
    BIZ_SIGN.visible = set === 'final' && t >= EV.arranca && (t > EV.arranca + 0.4 || Math.sin(t * 60) > 0);
  }
}
function postActor(t, set, A, J) {
  HAND.ok = false;
  if (J && (set === 'forge' || set === 'planes')) { const h = J.world(J.ha_r); HAND.x = h.x; HAND.y = h.y; HAND.z = h.z; HAND.ok = true; }
  if (CITY_G.visible) updPlanes(t);
  if (set === 'forge') {
    if (t < GRAB_T()) { KEY3.position.set(ANVIL_X - 0.04, ANVIL_TOP + 0.03, 0.02); KEY3.rotation.set(-Math.PI / 2, 0, 0); KEY3.userData.label.visible = t >= HITS()[2]; }
    else if (t < INSERT_T() + 0.2 && HAND.ok) { KEY3.position.set(HAND.x + 0.15, HAND.y + 0.01, HAND.z + 0.02); KEY3.rotation.set(0, 0, 0); KEY3.userData.label.visible = true; }
    else if (t >= INSERT_T() + 0.2) { const ins = smooth(prog(t, INSERT_T(), INSERT_T() + 0.25)); KEY3.position.set(LOCK_X - 0.17, LOCK_Y, 0.0); KEY3.rotation.set(Math.PI / 2 * smooth(prog(t, TURN_T() - 0.05, TURN_T() + 0.15)), 0, 0); KEY3.userData.label.visible = t < TURN_T(); }
  }
}
function updPlanes(t) {
    const hx = HAND.ok ? HAND.x : WALK_X0 + 0.2, hy = HAND.ok ? HAND.y : 2.0;
    PLANES.forEach((g, i) => {
      const t0 = EV.manda + i * 0.044, u = (t - t0) / 4.6, r1 = ((i * 37) % 50) / 50 - 0.5, r2 = ((i * 13) % 50) / 50;
      g.visible = u >= 0 && u < 1 && t < T.FINAL + 1.5;
      if (!g.visible) return;
      const e = easeOut(u), x = hx + r1 * 12 * e + 1.2 * e, y = hy + 0.2 + (1.2 + 6 * r2) * e + 0.8 * Math.sin(u * 3 + i) * e, z = 0.02 - 16 * e * e - 3 * u;
      g.position.set(x, y, z); g.lookAt(x + r1 * 12 + 1.2, y + (1.2 + 6 * r2) * 0.3, z - 16); g.rotateY(-Math.PI / 2); g.rotation.z += 0.3 * Math.sin(t * 5 + i);
      g.userData.glow.material.opacity = 0.5 * Math.min(1, u * 4) * (1 - 0.6 * u); g.scale.setScalar(0.9 + 1.6 * Math.min(1, u * 2.5));
    });
}
function drawMockers(t, fr, set) { PL[1].m.visible = false; PL[3].m.visible = false; PL[4].m.visible = false; PLW.m.visible = false; return []; }
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim según el decorado; venas kintsugi doradas desde el DROP de la forja
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#08090E' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'vault' ? rimC('rgba(255,208,0,0.95)', 1, 1.6) : set === 'roof' ? rimC('rgba(0,240,255,0.95)', 1, 1.6) : set === 'wait' ? rimC(t >= EV.sil[0] ? 'rgba(0,240,255,1)' : 'rgba(180,220,200,0.8)', 1, 1.6)
    : set === 'forge' ? rimC('rgba(0,240,255,1)', 1, 1.6) : set === 'planes' ? rimC('rgba(0,240,255,1)', 1, 1.6) : rimC('rgba(255,208,0,0.95)', 1, -1.6);
  const fc = face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) });
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,190,20,${0.25 + 0.5 * g})` : 'rgba(0,240,255,0.16)', rim, face: (J, k, f) => { fc(J, k, f); if (A.pockets > 0) pockets2D(J, k / MPU, A.pockets, t); } };
}
// ------------------------------------------------------------------ cielo: bóveda y taller cerrados; la azotea de noche con estrellas; la calle al amanecer turquesa→dorado
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const dawn = smooth(prog(t, T.FINAL, T.END));
  const stops = set === 'roof' ? [[0, '#04060e'], [0.42, '#0a1430'], [0.5, '#1a2a50'], [0.56, '#0a0c18'], [1, '#05060a']]
    : set === 'planes' || set === 'final' ? [[0, lerpC('#0a1a3a', '#1a3a6a', dawn)], [0.38, lerpC('#0a6a7a', '#2aa8b8', dawn)], [0.47, lerpC('#ff9a3a', '#ffd060', dawn)], [0.52, '#ffe8a0'], [0.56, '#2a2018'], [1, '#08090e']]
    : [[0, '#05060a'], [0.5, '#0a0c12'], [1, '#05060a']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = set === 'planes' || set === 'final'; if (SUN.visible) { SUN.position.set(CITY_X + 30, 6 + 6 * dawn, -120); SUN.scale.setScalar(40); SUN.lookAt(camera.position); }
  CLOUDS.forEach((m) => { m.visible = false; });
  MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = set === 'roof' || set === 'planes';
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: los bolsillos, el candado, la pantalla del teléfono y el martillo sobre la llave)
const SHOTS = [
  [0, 'aWide'], [1.2, 'aPock'], [2.45, 'aLock'], [3.4, 'aLean'], [T.RECEIPT, 'flat'],
  [T.ROOF, 'cXcu'], [22.7, 'cPull'], [25.3, 'cNet'], [27.45, 'cOffice'],
  [T.WAIT, 'dWide'], [30.45, 'dDoor'], [32.2, 'dUp'],
  [T.FORGE, 'eXcu'], [36.95, 'eIdeas'], [37.85, 'eWalk'], [39.3, 'eLock'], [T.STEPS, 'flat'],
  [T.PLANES, 'pLow'], [51.3, 'pSky'],
  [T.FINAL, 'fWalk'], [57.0, 'fBiz'], [59.95, 'fWide'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b), hp = A.hip;
  switch (sh.key) {
    case 'aWide': { const e = easeOut(u(0, 1.2)); return { tx: VAULT_X + 0.2, ty: 1.6, tz: -1.2, d: lerp(8.6, 7.2, e), yaw: lerp(-0.18, -0.05, e), el: 0.12 }; }
    case 'aPock': return { tx: hp.x + 0.02, ty: hp.y - 0.02, tz: 0, d: lerp(1.25, 1.1, u(1.2, 2.45)), yaw: 0.25, el: 0.05 };
    case 'aLock': return { tx: CHEST_X, ty: CHEST_TOP - 0.15, tz: 0.3, d: lerp(1.1, 0.95, u(2.45, 3.4)), yaw: 0.18, el: 0.12 };
    case 'aLean': return { tx: VAULT_X + 0.35, ty: 1.15, tz: 0, d: lerp(3.8, 3.4, u(3.4, T.RECEIPT)), yaw: 0.32, el: 0.06 };
    case 'cXcu': return { tx: PH_HX - 0.05, ty: PH_HY + 0.12, tz: PH_HZ, d: lerp(1.05, 1.25, u(T.ROOF, 22.7)), yaw: 0.1, el: 0.08 };
    case 'cPull': { const e = easeInOut(u(22.7, 25.3)); return { tx: lerp(PH_HX - 0.05, ROOF_X - 0.5, e), ty: lerp(PH_HY + 0.12, 3.2, e), tz: lerp(PH_HZ, -3, e), d: lerp(1.25, 9.5, e), yaw: lerp(0.1, 0.42, e), el: lerp(0.08, 0.06, e) }; }
    case 'cNet': return { tx: ROOF_X - 0.5, ty: lerp(3.4, 4.4, u(25.3, 27.45)), tz: -3, d: lerp(9.5, 10.5, u(25.3, 27.45)), yaw: 0.42, el: 0.04 };
    case 'cOffice': return { tx: ROOF_X + 0.6, ty: 7.2, tz: -10, d: lerp(20, 22, u(27.45, T.WAIT)), yaw: -0.18, el: 0.02 };
    case 'dWide': return { tx: WAIT_X + 0.6, ty: 1.4, tz: -1.2, d: lerp(6.8, 6.2, u(T.WAIT, 30.45)), yaw: 0.12, el: 0.1 };
    case 'dDoor': return { tx: WAIT_X + 1.3, ty: 1.25, tz: -0.7, d: lerp(5.6, 5.2, u(30.45, 32.2)), yaw: -0.2, el: 0.06 };
    case 'dUp': return { tx: WAIT_X + 0.2, ty: 1.05, tz: 0, d: lerp(3.6, 3.2, u(32.2, T.FORGE)), yaw: 0.3, el: 0.02 };
    case 'eXcu': return { tx: ANVIL_X - 0.25, ty: ANVIL_TOP + 0.35, tz: 0, d: lerp(2.3, 2.0, u(T.FORGE, 36.95)), yaw: 0.3, el: 0.22 };
    case 'eIdeas': return { tx: FORGE_X + 0.3, ty: 1.6, tz: -0.4, d: lerp(4.6, 4.2, u(36.95, 37.85)), yaw: 0.12, el: 0.02 };
    case 'eWalk': return { tx: hp.x + 0.4, ty: 1.15, tz: 0, d: 3.8, yaw: 0.06, el: 0.04 };
    case 'eLock': return { tx: LOCK_X - 0.45, ty: LOCK_Y + 0.0, tz: 0, d: lerp(3.0, 2.7, u(39.3, T.STEPS)), yaw: 0.4, el: 0.06 };
    case 'pLow': return { tx: hp.x + 0.15, ty: 1.9, tz: -0.5, d: lerp(4.4, 4.0, u(T.PLANES, 51.3)), yaw: 0.35, el: -0.22 };
    case 'pSky': { const e = easeOut(u(51.3, T.FINAL)); return { tx: hp.x + 2, ty: lerp(3.0, 4.5, e), tz: -6, d: lerp(9, 11, e), yaw: 0.2, el: -0.02 }; }
    case 'fWalk': return { tx: hp.x + 0.5, ty: 1.3, tz: -0.3, d: 5.0, yaw: 0.05, el: 0.06 };
    case 'fBiz': return { tx: hp.x + 0.9, ty: 1.9, tz: -2.2, d: 8.4, yaw: 0.08, el: 0.06 };
    case 'fWide': { const e = easeOut(u(59.95, T.END)); return { tx: 0.5 * (hp.x + LOT_X0 + 3.4), ty: 3.5, tz: -2.4, d: lerp(10.4, 11.6, e), yaw: 0.16, el: 0.07 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) {
  let a = 0.02 * pulseOn(t, EV.capital, 0.3) + 0.02 * pulseOn(t, EV.verdad, 0.3) + 0.02 * pulseOn(t, EV.veinte, 0.5) + 0.03 * pulseOn(t, STAND_T() + 0.36, 0.3)
    + 0.05 * pulseOn(t, T.FORGE, 0.5) + 0.03 * pulseOn(t, T.FORGE + 0.55, 0.3) + 0.03 * pulseOn(t, T.FORGE + 1.1, 0.3) + 0.03 * pulseOn(t, TURN_T() + 0.1, 0.4) + 0.025 * pulseOn(t, EV.manda, 0.6) + 0.05 * pulseOn(t, EV.final, 0.4);
  if (t >= T.FORGE && t < T.STEPS) a += 0.004;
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
  moonL.intensity = 0.2; moonL.color.set('#a8c8e8');
  hemi.color.set('#3a5a6a'); hemi.groundColor.set('#06080c'); hemi.intensity = 0.45;
  keyL.intensity = 0.35; keyL.color.set('#f0f4f8'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set('#ffc040'); heroL.intensity = 0.3 + 2.2 * g;
  for (const L of [vKey, vM, vL, vG, rfKey, rfPh, rfM, rfG, wKey, wF, wD, wR, fgKey, fgT, fgG, fgF, fgL, ctKey, ctT, ctG, ctS]) L.intensity = 0;
  if (set === 'vault') {
    vKey.intensity = 34; vM.intensity = 8; vL.intensity = 5; vG.intensity = 6; keyL.intensity = 0.4; hemi.color.set('#6a5a3a'); hemi.intensity = 0.55; F('#0c0a06', 0.02);
  } else if (set === 'roof') {
    const net = smooth(prog(t, EV.poder - 0.4, EV.gratis + 0.4));
    rfKey.intensity = 10; rfPh.intensity = 3 + 4 * smooth(prog(t, EV.telefono - 0.3, EV.telefono + 0.3)); rfM.intensity = 4; rfG.intensity = 2 + 8 * net; moonL.intensity = 0.5; hemi.color.set('#3a5a8a'); hemi.intensity = 0.5 + 0.3 * net; F('#060a16', 0.006);
  } else if (set === 'wait') {
    const on = t >= EV.sil[0] ? 0 : 1, fl = Math.sin(t * 31) > 0.97 ? 0.6 : 1;
    wKey.intensity = 16 * on * fl; wF.intensity = 9 * on * fl; wD.intensity = 2 + 2 * on; wR.intensity = on ? 1.5 : 4; keyL.intensity = 0.4 * on; hemi.color.set('#7a9a8a'); hemi.intensity = on ? 0.6 * fl : 0.08; moonL.intensity = on ? 0.2 : 0.02; F(on ? '#141c18' : '#020304', 0.02);
  } else if (set === 'forge') {
    const hit = Math.max(...HITS().map((h) => pulseOn(t, h, 0.35)));
    fgKey.intensity = 26; fgT.intensity = 10; fgG.intensity = 4 + 14 * hit + 6 * kin(t); fgF.intensity = 8 + 2 * Math.sin(t * 13); fgL.intensity = t > TURN_T() + 0.15 ? 0.8 + 2 * pulseOn(t, TURN_T() + 0.1, 0.6) : 2; hemi.color.set('#2a5a6a'); hemi.intensity = 0.5; F('#060c10', 0.016);
  } else if (set === 'planes' || set === 'final') {
    const dawn = smooth(prog(t, T.PLANES, T.END));
    ctKey.intensity = 18 + 10 * dawn; ctT.intensity = 6 * (1 - 0.5 * dawn); ctG.intensity = set === 'final' ? 4 + 7 * smooth(prog(t, EV.no_f, EV.arranca)) : 0; ctS.intensity = 30 + 40 * dawn;
    keyL.intensity = 0.6 + 0.6 * dawn; keyL.color.set('#ffe8c0'); hemi.color.set(lerpC('#3a6a8a', '#c8a07a', dawn)); hemi.groundColor.set('#1a1410'); hemi.intensity = 0.6 + 0.3 * dawn; F(lerpC('#0a1a2a', '#3a2a20', dawn), 0.008);
  }
  renderer.toneMappingExposure = 1.3;
}
// ------------------------------------------------------------------ partículas: polvo dorado de la bóveda, estrellas, polvo de la sala, chispas de la forja, monedas del candado, estelas de los mensajes, confeti del final
function particles(t, set, A, J) {
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; }
  RAINL.visible = false; rainGeo.attributes.position.needsUpdate = true;
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i];
    if (set === 'vault') { const ph = (t * 0.02 + s.a) % 1; mistPts.set(i, VAULT_X - 8 + ph * 16, 0.3 + s.b * 4, -2 - s.c * 4, [1, 0.85, 0.5], 0.07, 3 + 3 * s.d); }
    else if (set === 'forge') { const ph = (t * 0.03 + s.a) % 1; mistPts.set(i, FORGE_X - 8 + ph * 16, 0.2 + s.b * 3, -2 - s.c * 5, i % 2 ? [0.3, 0.9, 1] : [1, 0.6, 0.2], 0.08, 3 + 3 * s.d); }
    else if (set === 'final' || set === 'planes') { const ph = (t * 0.02 + s.a) % 1; mistPts.set(i, CITY_X - 10 + ph * 24, 0.4 + s.b * 3, -6 - s.c * 14, [1, 0.8, 0.6], 0.08, 4 + 4 * s.d); }
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'vault') { const ph = (t * (0.04 + 0.04 * s.e) + s.a) % 1; o = [VAULT_X - 5 + s.b * 10, 0.2 + ph * 5, -5 + s.c * 5, [1, 0.85, 0.4], 0.35 * Math.sin(Math.PI * ph), 0.004 + 0.006 * s.e]; }
    else if (set === 'wait') { if (t < EV.sil[0]) { const ph = (t * (0.02 + 0.02 * s.e) + s.a) % 1; o = [WAIT_X - 5 + s.b * 10, 3.3 - ph * 3.2, -3 + s.c * 3.5, [0.9, 0.95, 0.9], 0.3 * Math.sin(Math.PI * ph), 0.004 + 0.005 * s.e]; } }
    else if (set === 'forge') { const ph = (t * (0.15 + 0.15 * s.e) + s.a) % 1; o = [FORGE_X - 3.6 + (s.b - 0.5) * 1.2, 1.0 + ph * 5.5, -3.0 + (s.c - 0.5) * 0.8, i % 2 ? [1, 0.6, 0.1] : [1, 0.85, 0.3], 0.8 * Math.sin(Math.PI * ph), 0.006 + 0.008 * s.e]; }
    else if (set === 'roof') { const ph = (t * (0.03 + 0.03 * s.e) + s.a) % 1; o = [ROOF_X - 6 + s.b * 12, 0.3 + ph * 4, -4 + s.c * 4.5, [0.4, 0.95, 1], 0.3 * Math.sin(Math.PI * ph), 0.004 + 0.005 * s.e]; }
    else if (set === 'final') { if (t >= EV.final) { const dt = t - EV.final, y = 5.5 - (1.2 + 1.2 * s.a) * dt; if (y > CW_Y) o = [A.hip.x - 4 + s.b * 8, y, -3 + s.c * 4, i % 2 ? [1, 0.82, 0] : [0, 0.94, 1], 0.9, 0.012 + 0.01 * s.e]; } else { const ph = (t * (0.05 + 0.05 * s.e) + s.a) % 1; o = [A.hip.x - 6 + s.b * 12, CW_Y + ph * 4, -6 + s.c * 6, [1, 0.85, 0.3], 0.35 * Math.sin(Math.PI * ph), 0.005 + 0.006 * s.e]; } }
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const bursts = [];
  if (set === 'forge') {
    for (const h of HITS()) if (t >= h && t < h + 0.9) bursts.push([h, V3(ANVIL_X - 0.04, ANVIL_TOP + 0.05, 0.05), 1.6, [1, 0.82, 0], [0, 0.94, 1]]);
    if (t >= TURN_T() + 0.1 && t < TURN_T() + 1.6) bursts.push([TURN_T() + 0.1, V3(LOCK_X + 0.25, LOCK_Y + 0.2, 0.1), 2.2, [1, 0.82, 0], [1, 0.95, 0.6]]);
    IDEAS.forEach((g, k) => { const tp = EV.bonitas + 0.09 * k; if (t >= tp && t < tp + 0.6) bursts.push([tp, g.userData.base.clone(), 0.6, [1, 0.72, 0.85], [0.8, 0.75, 1]]); });
  }
  if (set === 'wait' && t >= STAND_T() + 0.36 && t < STAND_T() + 1.0) bursts.push([STAND_T() + 0.36, V3(WAIT_X - 0.5, 0.05, 0), 0.5, [0.8, 0.85, 0.8], [1, 1, 1]]);
  if (set === 'vault' && t >= EV.verdad && t < EV.verdad + 0.8) bursts.push([EV.verdad, V3(CHEST_X, CHEST_TOP + 0.2, 0.2), 0.8, [1, 0.82, 0], [1, 1, 1]]);
  if (set === 'planes' && t >= EV.manda && t < EV.manda + 1.2 && HAND.ok) bursts.push([EV.manda, V3(HAND.x, HAND.y + 0.1, 0.05), 1.4, [0, 0.94, 1], [1, 0.82, 0]]);
  if (set === 'final') BLOCKS.forEach((m, k) => { const tl = EV.no_f + 0.12 * k; if (k % 3 === 0 && t >= tl && t < tl + 0.6) bursts.push([tl, m.userData.home.clone().add(V3(0, -0.35, 0.8)), 0.9, [1, 0.82, 0], [1, 0.95, 0.6]]); });
  if (set === 'final' && t >= EV.final) bursts.push([EV.final, chest.clone(), 3.0, [1, 0.82, 0], [0, 0.94, 1]]);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.1 + s.c * 1.4;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > -0.05) o = [x, y, zz, i % 2 ? b[3] : b[4], 1.2 * (1 - dt / (0.4 + 0.8 * s.d)), (b[2] < 1 ? 0.004 : 0.008) + 0.012 * s.e];
    } else if (i >= 300 && i < 420 && kin(t) > 0.02 && A.alpha > 0 && !FLAT[set]) {
      const g = kin(t), ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
      o = [chest.x + Math.cos(a2) * (0.1 + 0.4 * ph), chest.y - 0.3 + s.c * 0.7 + ph * 0.6, chest.z + 0.1 + Math.sin(a2) * 0.15, i % 3 ? [1, 0.82, 0] : [0, 0.94, 1], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
    } else if (i >= 420 && set === 'planes') {
      // estelas de los avioncitos
      const k = i - 420, pl = PLANES[k % 50]; if (pl && pl.visible) o = [pl.position.x - 0.15 * (k / 50 | 0), pl.position.y - 0.03, pl.position.z + 0.4 * (1 + (k / 50 | 0)), [0, 0.94, 1], 0.5, 0.01];
    }
    if (!o) goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else goldPts.set(i, ...o);
  }
  goldPts.done();
  for (let i = 0; i < STAR_N; i++) { const s = STS[i]; if (set === 'roof') starPts.set(i, ROOF_X - 60 + s.a * 120, 18 + s.b * 22, -70 - s.c * 10, [0.85, 0.95, 1], 0.5 + 0.4 * Math.sin(t * 3 + i), 0.04 + 0.05 * s.d); else if (set === 'planes') starPts.set(i, CITY_X - 60 + s.a * 120, 26 + s.b * 22, -70 - s.c * 10, [1, 0.95, 0.85], 0.25 + 0.2 * Math.sin(t * 3 + i), 0.03 + 0.04 * s.d); else starPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); }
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

// ------------------------------------------------------------------ los pósters a pantalla completa (T6 E05)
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
const MONO = '"DejaVu Sans Mono", monospace';
// una línea del recibo: concepto, importe y su marca (✓ cobrado en rojo / ✗ nunca comprado)
function receiptLine(y, txt, amt, ok, t0, t, w0) {
  const a = prog(t, t0 - 0.05, t0 + 0.08); if (a <= 0) return;
  const e = easeOut(prog(t, t0 - 0.05, t0 + 0.18)), x = w0 + 60 - 120 * (1 - e);
  ctx.save(); ctx.globalAlpha = a;
  ctx.font = `700 58px ${MONO}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = ok ? PK.coal : 'rgba(8,9,14,0.45)'; ctx.fillText(txt, x, y);
  ctx.textAlign = 'right'; ctx.fillStyle = ok ? PK.red : 'rgba(8,9,14,0.45)'; ctx.font = `900 62px ${MONO}`; ctx.fillText(amt, x + 650, y);
  const mx = x + 700, pop = 1 + 0.5 * (1 - easeOut(prog(t, t0 + 0.12, t0 + 0.26)));
  if (t >= t0 + 0.12) { ctx.save(); ctx.translate(mx, y); ctx.scale(pop, pop); ctx.fillStyle = ok ? PK.red : PK.coal; ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.fill(); ctx.fillStyle = PK.cream; ctx.font = `900 46px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText(ok ? '✓' : '✗', 0, 3); ctx.restore(); }
  if (!ok && t >= t0 + 0.2) { ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 10, y + 2); ctx.lineTo(x - 10 + 660 * easeOut(prog(t, t0 + 0.2, t0 + 0.4)), y + 2); ctx.stroke(); }
  ctx.restore();
}
// avioncito de papel 2D
function plane2D(x, y, s, rot, c) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(60, 0); ctx.lineTo(-40, -34); ctx.lineTo(-18, 0); ctx.lineTo(-40, 34); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.moveTo(60, 0); ctx.lineTo(-18, 0); ctx.lineTo(-30, 14); ctx.closePath(); ctx.fill(); ctx.restore(); }

function poster(t, set, fr) {
  const pk = (q, tau) => pulse(t, q, tau);
  const shk = set === 'prior' ? 8 + 40 * Math.max(pk(EV.no_, 0.35), pk(EV.prioridad, 0.45)) : set === 'receipt' ? 2 + 12 * Math.max(...[EV.suscripciones, EV.domicilio, EV.quemar, EV.impresionar].map((q) => pk(q + 0.2, 0.2))) : 2 + 14 * Math.max(pk(EV.una, 0.25), pk(EV.dos, 0.25), pk(EV.gratis2, 0.3));
  ctx.save(); ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'receipt') {
    // Póster Flip #1: papel crema; el estado de cuenta sale de la ranura del banco y los cargos bajan en rojo
    fullBg(PK.cream);
    ctx.save(); ctx.globalAlpha = 0.06; ctx.translate(540, 960); ctx.rotate(-0.12); for (let k = -9; k <= 9; k++) txtC('$ $ $ $ $ $ $ $ $', ((k * 300 + t * 40) % 600) - 300, k * 120, 90, PK.coal); ctx.restore();
    // la ranura de la impresora del banco
    ctx.fillStyle = PK.coal; rrect(ctx, 90, 200, 900, 84, 20); ctx.fill(); ctx.fillStyle = '#2a2e3a'; ctx.fillRect(130, 252, 820, 14);
    txtC('BANCO · HISTORIAL', 540, 232, 40, PK.gold, 900, '4px');
    const lines = [['LIBRO', '$0', false, EV.libro], ['HERRAMIENTA', '$0', false, EV.herramienta], ['SUSCRIPCIONES', '-$45', true, EV.suscripciones], ['DELIVERY', '-$80', true, EV.domicilio], ['FIESTA FINDE', '-$120', true, EV.quemar], ['IMPRESIONAR', '-$200', true, EV.impresionar]];
    const shown = lines.filter((q) => t >= q[3] - 0.05).length, len = 330 + 140 * Math.max(0.6, shown) + 220 * smooth(prog(t, EV.gente, EV.gente + 0.3));
    const out = Math.min(len, 200 + 900 * easeOut(prog(t, T.RECEIPT, EV.historial + 0.3)) + 140 * shown + 220 * smooth(prog(t, EV.gente, EV.gente + 0.3)));
    ctx.save(); ctx.beginPath(); ctx.rect(0, 262, W, H); ctx.clip();
    ctx.save(); ctx.shadowColor = 'rgba(8,9,14,0.3)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12; ctx.fillStyle = '#fffdf6';
    ctx.beginPath(); ctx.moveTo(130, 262); ctx.lineTo(950, 262); ctx.lineTo(950, 262 + out); for (let x = 950; x > 130; x -= 30) ctx.lineTo(x - 15, 262 + out + (x / 30 % 2 ? 18 : 0)); ctx.lineTo(130, 262 + out); ctx.closePath(); ctx.fill(); ctx.restore();
    txtC('ESTADO DE CUENTA', 540, 350, 72, PK.coal, 900, '2px'); ctx.fillStyle = PK.coal; for (let x = 190; x < 900; x += 24) ctx.fillRect(x, 384, 12, 4);
    lines.forEach(([txt, amt, ok, q], i) => receiptLine(500 + i * 140, txt, amt, ok, q, t, 160));
    if (t >= EV.gente) { const y = 500 + 6 * 140 + 10, e = 1 + 0.6 * (1 - easeOut(prog(t, EV.gente, EV.gente + 0.14))); ctx.fillStyle = PK.coal; for (let x = 190; x < 900; x += 24) ctx.fillRect(x, y - 50, 12, 4); ctx.save(); ctx.translate(540, y + 40); ctx.scale(e, e); ctx.rotate(-0.04); ctx.strokeStyle = PK.red; ctx.lineWidth = 10; rrect(ctx, -330, -60, 660, 120, 14); ctx.stroke(); txtC('SALDO: $0.00', 0, 4, 84, PK.red); ctx.restore(); }
    ctx.restore();
    RESERVED.push([110, 190, 970, Math.min(1480, 262 + out + 30)]);
  } else if (set === 'prior') {
    // ¡NO TE FALTA CAPITAL (tachado), TE FALTA PRIORIDAD!: negro arriba, rojo señal abajo, golpe y temblor
    fullBg(PK.coal);
    const cut = smooth(prog(t, EV.prioridad - 0.5, EV.prioridad - 0.1));
    ctx.fillStyle = PK.red; ctx.beginPath(); ctx.moveTo(0, lerp(1920, 1000, cut)); ctx.lineTo(W, lerp(1920, 840, cut)); ctx.lineTo(W, H + 40); ctx.lineTo(0, H + 40); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.globalAlpha = 0.07; for (let k = 0; k < 12; k++) txtC('PRIORIDAD', 540, 120 + k * 160, 150, PK.gold); ctx.restore();
    const big = (txt, y, size, c, sh, t0, rot = -0.04) => { if (t < t0) return; const e = 1 + 0.9 * (1 - easeOut(prog(t, t0, t0 + 0.12))); ctx.save(); ctx.translate(540, y); ctx.scale(e, e); ctx.rotate(rot); ctx.font = `900 ${size}px ${SANS}`; ctx.letterSpacing = '-8px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s = Math.min(1, 880 / ctx.measureText(txt).width); ctx.scale(s, s); ctx.fillStyle = sh; ctx.fillText(txt, 14, 14); ctx.fillStyle = c; ctx.fillText(txt, 0, 0); ctx.letterSpacing = '0px'; ctx.restore(); };
    big('¡NO TE FALTA', 430, 150, PK.cream, 'rgba(236,29,22,0.6)', EV.no_);
    big('CAPITAL,', 620, 220, PK.gold, 'rgba(236,29,22,0.6)', EV.capital2);
    if (t >= EV.capital2 + 0.45) { const u = easeOut(prog(t, EV.capital2 + 0.45, EV.capital2 + 0.62)); ctx.strokeStyle = PK.red; ctx.lineWidth = 34; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(130, 680); ctx.lineTo(130 + 820 * u, 680 - 140 * u); ctx.stroke(); }
    big('TE FALTA', 1060, 170, PK.cream, PK.coal, EV.prioridad - 0.4, 0.02);
    big('PRIORIDAD!', 1300, 260, PK.coal, PK.cream, EV.prioridad, -0.05);
  } else if (set === 'steps') {
    // Póster Flip #2: dorado eléctrico y negro; el protocolo con $0 en tres pasos limpios
    fullBg(PK.gold);
    ctx.save(); ctx.globalAlpha = 0.07; ctx.translate(540, 960); ctx.rotate(-0.1); for (let k = -9; k <= 9; k++) txtC('$0 · $0 · $0 · $0 · $0', ((k * 280 + t * 60) % 560) - 280, k * 125, 86, PK.coal); ctx.restore();
    if (t >= EV.protocolo - 0.05) { const e = 1 + 0.5 * (1 - easeOut(prog(t, EV.protocolo - 0.05, EV.protocolo + 0.1))); ctx.save(); ctx.translate(540, 330); ctx.scale(e, e); ctx.rotate(-0.025); ctx.fillStyle = PK.coal; ctx.fillRect(-420, -90, 840, 180); txtC('PROTOCOLO $0', 0, 6, 120, PK.gold, 900, '-4px'); ctx.restore(); }
    const card = (i, t0, title, sub, draw) => {
      if (t < t0 - 0.05) return; const y = 560 + i * 300, e = easeOut(prog(t, t0 - 0.05, t0 + 0.15)), x = 540 + 900 * (1 - e) * (i % 2 ? 1 : -1);
      ctx.save(); ctx.translate(x, y); ctx.rotate([-0.02, 0.015, -0.01][i]);
      ctx.fillStyle = 'rgba(8,9,14,0.25)'; ctx.fillRect(-410, 18, 830, 250); ctx.fillStyle = PK.coal; ctx.fillRect(-420, 0, 840, 250);
      ctx.fillStyle = PK.turq; ctx.fillRect(-420, 0, 110, 250); txtC(String(i + 1), -365, 128, 120, PK.coal);
      ctx.font = `900 74px ${SANS}`; ctx.letterSpacing = '-2px'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const s = Math.min(1, 660 / ctx.measureText(title).width); ctx.save(); ctx.translate(-280, 86); ctx.scale(s, s); ctx.fillStyle = PK.cream; ctx.fillText(title, 0, 0); ctx.restore(); ctx.letterSpacing = '0px';
      ctx.font = `italic 700 46px ${SERIF}`; ctx.fillStyle = PK.gold; ctx.textAlign = 'left'; ctx.fillText(sub, -280, 180);
      if (draw) draw(); ctx.restore();
    };
    card(0, EV.una, '[$0 · 1 HABILIDAD]', 'que el mercado pague', null);
    card(1, EV.dos, '[2 HRS × 30 DÍAS]', '', () => { const n = Math.floor(30 * prog(t, EV.treinta - 0.05, EV.usando + 0.3)); for (let k = 0; k < 30; k++) { const cx = -270 + (k % 15) * 44, cy = 160 + Math.floor(k / 15) * 44; ctx.fillStyle = k < n ? PK.turq : 'rgba(245,240,232,0.18)'; ctx.fillRect(cx, cy, 34, 34); } });
    card(2, EV.gratis2 + 0.45, '[50 MENSAJES]', 'reales, ofreciendo tu trabajo', () => { for (let k = 0; k < 5; k++) plane2D(250 + k * 30, 70 + (k % 2) * 30, 0.5, -0.3, PK.turq); });
    if (t >= EV.gratis2) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.gratis2, EV.gratis2 + 0.12))); stampMark(760, 990, 1.2 * e, 0.12, 1, 'GRATIS', PK.turq, true); }
    RESERVED.push([100, 220, 980, 1460]);
  }
  ctx.restore();
}

function overlays(t, set, fr, A) {
  if (set === 'vault' && t >= EV.verdad - 0.04) {
    // el sello crema: «¿VERDAD, TIBURÓN?» en serif cursiva roja
    const e = 1 + 1.0 * (1 - easeOut(prog(t, EV.verdad - 0.04, EV.verdad + 0.1)));
    ctx.save(); ctx.translate(540, 470); ctx.scale(e, e); ctx.rotate(-0.09);
    ctx.fillStyle = PK.cream; rrect(ctx, -400, -120, 800, 240, 18); ctx.fill(); ctx.strokeStyle = PK.red; ctx.lineWidth = 12; rrect(ctx, -380, -100, 760, 200, 12); ctx.stroke();
    ctx.font = `italic 700 104px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.red; const s = Math.min(1, 700 / ctx.measureText('¿verdad, tiburón?').width); ctx.scale(s, s); ctx.fillText('¿verdad, tiburón?', 0, 8);
    ctx.restore();
    return [110, 300, 970, 640];
  }
  if (set === 'planes' && t >= EV.manda) {
    const n = Math.min(50, Math.floor((t - EV.manda) / 0.044) + 1), e = 1 + 0.3 * (1 - easeOut(prog(t, EV.manda, EV.manda + 0.12)));
    ctx.save(); ctx.translate(540, 330); ctx.scale(e, e); ctx.rotate(-0.02); ctx.fillStyle = PK.coal; ctx.fillRect(-380, -70, 760, 140); ctx.strokeStyle = PK.turq; ctx.lineWidth = 6; ctx.strokeRect(-366, -56, 732, 112);
    txtC(`✉ ${n}/50 ENVIADOS`, 0, 4, 70, n >= 50 ? PK.gold : PK.turq, 900, '1px'); ctx.restore();
    return [140, 240, 940, 420];
  }
  if (set === 'final' && t >= FINAL_TITLE_T()) return [110, 220, 970, 900];
  return null;
}
const FINAL_TITLE_T = () => EV.sigueme - 0.1;
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { receipt: 'cream', prior: 'red', steps: 'gold' };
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
  if (bg === 'cream') return { base: PK.coal, mag: PK.red, cyan: PK.red, fire: PK.coal, hl: true, serif: PK.red, shadow: null };
  if (bg === 'gold') return { base: PK.coal, mag: PK.red, cyan: PK.red, fire: PK.coal, hl: true, serif: PK.red, shadow: null };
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
  if (set === 'prior') return null;
  if (set === 'vault' && t >= EV.verdad - 0.06) return null;
  const idx = SUBS.findIndex((s) => t >= s.t0 && t < s.t1); if (idx < 0) return null;
  const b = SUBS[idx];
  const L = layoutSub(b), bg = bgOf(set, t), C = subColors(bg);
  const sh = shotAt(t).i, prefs = set === 'final' ? ['bottom', 'low', 'top'] : !FLAT[set] ? ['bottom', 'top', 'low'] : set === 'receipt' || set === 'steps' ? ['bottom', 'top'] : FLAT[set] ? (idx % 2 ? ['bottom', 'top'] : ['top', 'bottom']) : sh % 2 ? ['bottom', 'top', 'low', 'upper'] : ['top', 'bottom', 'upper', 'low'];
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
// ------------------------------------------------------------------ el cierre: PROTOCOLO $0 / ARRANCA CON LO QUE TIENES
function finalTitle(t, fr) {
  const t0 = FINAL_TITLE_T(); if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 380); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 150px ${SANS}`; ctx.letterSpacing = '-5px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s = Math.min(1, 840 / ctx.measureText('PROTOCOLO $0').width); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillText('PROTOCOLO $0', 9, 9); ctx.shadowColor = PK.turq; ctx.shadowBlur = 30; ctx.fillStyle = PK.turq; ctx.fillText('PROTOCOLO $0', 0, 0); ctx.shadowBlur = 0;
  ctx.letterSpacing = '0px'; ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 650); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.gold; ctx.fillRect(-415, -125, 830, 250);
  ctx.font = `900 104px ${SANS}`; ctx.letterSpacing = '-2px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 790 / ctx.measureText('LO QUE TIENES').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.coal; ctx.fillText('ARRANCA CON', 0, -50); ctx.fillText('LO QUE TIENES', 0, 62); ctx.letterSpacing = '0px';
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { vault: '#fff6e8', roof: '#f0f8ff', wait: '#f4fff8', forge: '#f0fcff', planes: '#f4fcff', final: '#fff6ea' };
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
    if (set === 'vault') { const p = S(V3(CHEST_X, CHEST_TOP, 0.2)); if (p[2] < 1) hl.push([p[0], p[1], 420, '255,208,0', 0.18 + 0.3 * pulseOn(t, EV.verdad, 0.5)]); }
    if (set === 'roof') { const p = S(V3(PH_HX, PH_HY, PH_HZ)); if (p[2] < 1) hl.push([p[0], p[1], 260 + 400 * smooth(prog(t, EV.telefono - 0.3, EV.poder)), '0,240,255', 0.25]); }
    if (set === 'forge') { const p = S(V3(ANVIL_X, ANVIL_TOP, 0)); if (p[2] < 1) hl.push([p[0], p[1], 300 + 500 * Math.max(...HITS().map((h) => pulseOn(t, h, 0.4))), '255,208,0', 0.15 + 0.4 * Math.max(...HITS().map((h) => pulseOn(t, h, 0.4)))]); if (t >= TURN_T()) { const q = S(V3(LOCK_X + 0.25, LOCK_Y, 0)); if (q[2] < 1) hl.push([q[0], q[1], 400 + 500 * pulseOn(t, TURN_T() + 0.1, 0.6), '255,208,0', 0.2 + 0.5 * pulseOn(t, TURN_T() + 0.1, 0.6)]); } }
    if (set === 'planes' && HAND.ok) { const p = S(V3(HAND.x, HAND.y, 0)); if (p[2] < 1) hl.push([p[0], p[1], 300 + 400 * pulseOn(t, EV.manda, 0.8), '0,240,255', 0.2 + 0.4 * pulseOn(t, EV.manda, 0.8)]); }
    if (set === 'final' && t >= EV.no_f) { const p = S(V3(LOT_X0 + 3.4, 2.4, LOT_Z)); if (p[2] < 1) hl.push([p[0], p[1], 900, '255,190,40', 0.12 + 0.25 * smooth(prog(t, EV.no_f, EV.arranca))]); }
    for (const h of hl) halo(...h);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set] || '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    vignette(0.55);
    grain(0.35);
  }
  // destellos: flash crema de 3 cuadros con la primera llamarada; flash lima en la onda expansiva
  for (const [tt, c] of [[EV.verdad, '245,240,232'], [EV.no_, '236,29,22'], [EV.prioridad, '236,29,22'], [T.FORGE, '255,208,0'], [TURN_T() + 0.1, '255,208,0'], [EV.manda, '0,240,255'], [EV.final, '255,208,0']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr, null); if (o) RESERVED.push(o); }
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return null; };
  const bdg = (txt, rot, cr, t0, sc = 1) => { const y = bY(60); if (y) RESERVED.push(badge(txt, 540, y, rot, cr, t0, t, fr, sc)); };
  if (set === 'roof' && t >= EV.veinte + 0.2) bdg('[ OFICINA 2005 < TU TELÉFONO ]', -0.02, false, EV.veinte + 0.2, 0.78);
  if (set === 'wait' && t >= EV.esperando && t < STAND_T()) bdg('[ ESPERANDO: ∞ ]', 0.02, true, EV.esperando, 0.9);
  if (set === 'forge' && t >= TURN_T() + 0.3) bdg('[ PROBLEMA RESUELTO = $ ]', -0.02, false, TURN_T() + 0.3, 0.82);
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
