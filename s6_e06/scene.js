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

// ------------------------------------------------------------------ paleta T6 E06 (negro carbón, verde lima radioactivo, rojo alarma, azul agua neón, papel crema + oro sol)
// claves de color del póster: mag = lima radioactivo, fire = azul agua neón, cyan = rojo alarma; gold = oro sol
const PK = { coal: '#08090C', mag: '#B8FF00', fire: '#00D4FF', cyan: '#FF1E27', violet: '#4a6a00', cream: '#F5F0E8', gold: '#FFB703', yellow: '#FFB703', red: '#FF1E27', green: '#B8FF00', orange: '#FF1E27', blue: '#00D4FF', lime: '#B8FF00', turq: '#00D4FF' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const ROOM_X = 0, OFFICE_X = 80, INT_X = 160, TRACK_X = 240, DAWN_X = 400;
const neonM = (c, o = 1) => new THREE.MeshBasicMaterial({ color: col(c), transparent: o < 1, opacity: o, toneMapped: false });
const flatTex = (draw, w, h) => { const [c, g] = canvas(w, h); draw(g, w, h); return cvTex(c); };
const W_FONT = '"DejaVu Sans", sans-serif';
const neonSign = (grp, txt, x, y, z, w, h, c, size = 150, ry = 0) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: labelTex([{ t: txt, size, y: Math.round(512 * h / w) + 6, c: '#fffdf4', shadow: c, blur: 34, stroke: c, lw: 10 }], 1024, Math.round(1024 * h / w), { bg: 'rgba(0,0,0,0)' }), transparent: true, toneMapped: false, depthWrite: false }));
  m.position.set(x, y, z); m.rotation.y = ry; grp.add(m); glowSprite(grp, x, y, z + 0.1, w * 1.3, c, 0.28); return m;
};
const plane = (grp, tex, w, h, x, y, z, ry = 0, basic = true) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })); m.position.set(x, y, z); m.rotation.y = ry; grp.add(m); return m; };
const goldM = stdM('#FFB703', { metalness: 0.85, roughness: 0.25, emissive: col('#6a4a00'), emissiveIntensity: 0.4 });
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
    box(grp, m, x, x + w, -2, h, z - 2, z); if (r() < 0.3) { cyl(grp, metalM, x + w / 2, h, h + 2.5, z - 1, 0.05, 0.05, 6); glowSprite(grp, x + w / 2, h + 2.5, z - 1, 0.6, '#FF1E27', 0.8); }
    x += w + 0.3 + r() * 1.2;
  }
}



// ------------------------------------------------------------------ 6a. la sala-basurero: sillón hundido, cortinas cerradas, tele «¿SIGUES VIENDO?», cajas de pizza, latas, bolsas de basura y el foco lima/rojo
const ROOM_G = new THREE.Group(); scene.add(ROOM_G);
const ARM_X = ROOM_X - 0.1, ARM_SEAT = 0.44;
let ROOM_TV = null, ROOM_SPOT = null, ROOM_BLINDS = [];
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), stdM('#ffffff', { map: tiled(T_WOOD, 5, 3), color: col('#5a4a3a'), roughness: 0.6 })); fl.rotation.x = -Math.PI / 2; fl.position.set(ROOM_X, 0, -1.5); ROOM_G.add(fl);
  // alfombra manchada
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), stdM('#ffffff', { map: flatTex((g, w, h) => { g.fillStyle = '#3a1a1e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6a2a30'; g.lineWidth = 14; g.strokeRect(20, 20, w - 40, h - 40); const r = mulberry32(4); for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(30,20,10,${0.3 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 40, 12 + r() * 20, r() * 3, 0, 7); g.fill(); } }, 512, 320), roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(ROOM_X + 0.4, 0.004, -0.6); ROOM_G.add(rug);
  // paredes con papel tapiz verde petróleo a rayas y zócalo
  const wp = flatTex((g, w, h) => { g.fillStyle = '#16302c'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(x, 0, 12, h); } const r = mulberry32(8); for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(20,14,6,${r() * 0.25})`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 40, 20 + r() * 70, 0, 0, 7); g.fill(); } }, 512, 512);
  wp.wrapS = wp.wrapT = THREE.RepeatWrapping; wp.repeat.set(6, 2);
  box(ROOM_G, stdM('#ffffff', { map: wp, roughness: 0.9 }), ROOM_X - 7, ROOM_X + 7, 0, 3.4, -3.6, -3.4);
  box(ROOM_G, stdM('#ffffff', { map: wp, roughness: 0.9 }), ROOM_X - 4.8, ROOM_X - 4.6, 0, 3.4, -3.6, 3);
  box(ROOM_G, stdM('#0c0a08'), ROOM_X - 7, ROOM_X + 7, 0, 0.12, -3.4, -3.36);
  box(ROOM_G, stdM('#0a0a0c'), ROOM_X - 7, ROOM_X + 7, 3.4, 3.5, -3.6, 3);
  // ventana con persianas cerradas; la ciudad roja/lima se cuela entre las lamas
  const city = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.4), basic(col('#ffffff'), { map: flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a0a14'); gr.addColorStop(1, '#0a1a04'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = mulberry32(12); for (let k = 0; k < 40; k++) { g.fillStyle = r() < 0.5 ? '#ff2a3a' : '#b8ff00'; g.globalAlpha = 0.5 + r() * 0.5; g.fillRect(r() * w, h * 0.4 + r() * h * 0.6, 6, 10); } }, 256, 200) }));
  city.position.set(ROOM_X + 2.0, 1.8, -3.39); ROOM_G.add(city);
  for (let k = 0; k < 14; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.075, 0.02), stdM('#c8c0a8', { roughness: 0.7 })); s.position.set(ROOM_X + 2.0, 1.15 + k * 0.1, -3.33); s.rotation.x = 0.5; ROOM_G.add(s); ROOM_BLINDS.push(s); }
  const wf = stdM('#e8e0cc'); box(ROOM_G, wf, ROOM_X + 1.0, ROOM_X + 3.0, 1.04, 1.1, -3.4, -3.28); box(ROOM_G, wf, ROOM_X + 1.0, ROOM_X + 3.0, 2.5, 2.56, -3.4, -3.3); box(ROOM_G, wf, ROOM_X + 1.0, ROOM_X + 1.06, 1.06, 2.54, -3.4, -3.3); box(ROOM_G, wf, ROOM_X + 2.94, ROOM_X + 3.0, 1.06, 2.54, -3.4, -3.3);
  glowSprite(ROOM_G, ROOM_X + 2.0, 1.8, -3.2, 2.6, '#ff2a3a', 0.18);
  // la tele en la pared: «¿SIGUES VIENDO?»
  const tvTex = flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#0a1a3a'); gr.addColorStop(1, '#1a0a2a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#F5F0E8'; g.font = `900 64px ${W_FONT}`; g.textAlign = 'center'; g.fillText('¿SIGUES VIENDO?', w / 2, h * 0.45); g.fillStyle = '#FF1E27'; g.fillRect(w * 0.28, h * 0.58, w * 0.44, 70); g.fillStyle = '#F5F0E8'; g.font = `900 40px ${W_FONT}`; g.fillText('EPISODIO 47 ▶', w / 2, h * 0.58 + 48); }, 640, 360);
  box(ROOM_G, stdM('#0a0a0c', { metalness: 0.5 }), ROOM_X + 3.6, ROOM_X + 5.3, 1.1, 2.08, -3.36, -3.28);
  ROOM_TV = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), basic(col('#ffffff'), { map: tvTex })); ROOM_TV.position.set(ROOM_X + 4.45, 1.59, -3.27); ROOM_G.add(ROOM_TV); glowSprite(ROOM_G, ROOM_X + 4.45, 1.59, -3.1, 3.0, '#4a6aff', 0.35);
  // mueble de la tele con consola y mandos
  box(ROOM_G, darkWood, ROOM_X + 3.4, ROOM_X + 5.5, 0, 0.5, -3.36, -2.9);
  box(ROOM_G, stdM('#14161c'), ROOM_X + 3.7, ROOM_X + 4.2, 0.5, 0.58, -3.3, -3.0); glowSprite(ROOM_G, ROOM_X + 4.15, 0.55, -2.98, 0.15, '#00D4FF', 0.9);
  // el sillón hundido (respaldo a la izquierda, asiento hacia la derecha: él mira hacia la cámara de perfil)
  const velvet = stdM('#5a1a22', { roughness: 0.85 });
  box(ROOM_G, velvet, ARM_X - 0.42, ARM_X + 0.36, 0.12, ARM_SEAT - 0.04, -0.42, 0.3);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.95, 0.74), velvet); back.position.set(ARM_X - 0.48, 0.78, -0.06); back.rotation.z = 0.22; ROOM_G.add(back);
  box(ROOM_G, velvet, ARM_X - 0.48, ARM_X + 0.36, 0.12, 0.72, -0.56, -0.4);
  for (const [dx, dz] of [[-0.38, -0.36], [0.32, -0.36], [-0.38, 0.24], [0.32, 0.24]]) cyl(ROOM_G, darkWood, ARM_X + dx, 0, 0.12, dz, 0.03, 0.025, 8);
  // mesita detrás: torre de cajas de pizza, latas de refresco, bebidas energéticas, papas y el vaso vacío
  box(ROOM_G, darkWood, ROOM_X + 0.55, ROOM_X + 1.45, 0.56, 0.6, -1.2, -0.6); for (const [dx, dz] of [[0.6, -1.15], [1.4, -1.15], [0.6, -0.65], [1.4, -0.65]]) box(ROOM_G, darkWood, ROOM_X + dx - 0.02, ROOM_X + dx + 0.02, 0, 0.56, dz - 0.02, dz + 0.02);
  const pz = labelTex([{ t: 'PIZZA', size: 70, y: 70, c: '#FF1E27' }], 256, 110, { bg: '#e8d8b0' });
  for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), [stdM('#c8b890'), stdM('#c8b890'), stdM('#ffffff', { map: pz }), stdM('#c8b890'), stdM('#c8b890'), stdM('#c8b890')]); m.position.set(ROOM_X + 0.85 + 0.03 * Math.sin(k * 2), 0.63 + k * 0.062, -0.9); m.rotation.y = 0.15 * Math.sin(k * 3); ROOM_G.add(m); }
  const canM = (c) => stdM(c, { metalness: 0.7, roughness: 0.3 });
  for (const [dx, dz, c] of [[1.22, -0.75, '#FF1E27'], [1.32, -0.95, '#B8FF00'], [1.18, -1.05, '#FF1E27'], [1.38, -0.7, '#B8FF00']]) cyl(ROOM_G, canM(c), ROOM_X + dx, 0.6, 0.76, dz, 0.035, 0.035, 12);
  // latas tiradas por el piso y bolsas de papas
  const r = mulberry32(31);
  for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 10), canM(k % 3 ? '#FF1E27' : '#B8FF00')); m.rotation.set(Math.PI / 2, r() * 3, 0); m.position.set(ROOM_X - 2.6 + r() * 5.6, 0.035, -2.8 + r() * 1.9); ROOM_G.add(m); }
  for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.36), stdM(['#FFB703', '#FF1E27', '#00D4FF'][k % 3], { metalness: 0.5, roughness: 0.3 })); m.rotation.set(0, r() * 3, 0.1); m.position.set(ROOM_X - 2.2 + r() * 4.5, 0.02, -2.5 + r() * 1.5); ROOM_G.add(m); }
  // la montaña de bolsas de basura y el bote desbordado
  const bagM = stdM('#121418', { roughness: 0.25, metalness: 0.3 });
  for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), bagM); m.scale.set(1, 0.85 + r() * 0.3, 1); m.position.set(ROOM_X - 3.9 + (k % 4) * 0.5 + r() * 0.2, 0.28 + Math.floor(k / 4) * 0.42, -2.9 + (k % 2) * 0.4); ROOM_G.add(m); const tie = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 6), bagM); tie.position.copy(m.position).add(V3(0, 0.33, 0)); ROOM_G.add(tie); }
  cyl(ROOM_G, stdM('#3a4048', { metalness: 0.7 }), ROOM_X - 1.9, 0, 0.7, -2.6, 0.24, 0.28, 16);
  for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.22), stdM(['#e8d8b0', '#FF1E27', '#FFB703'][k % 3])); m.position.set(ROOM_X - 1.9 + (r() - 0.5) * 0.3, 0.72 + k * 0.04, -2.6 + (r() - 0.5) * 0.3); m.rotation.set(r(), r() * 3, r()); ROOM_G.add(m); }
  // lámpara de pie con pantalla roja
  cyl(ROOM_G, metalM, ROOM_X - 1.3, 0, 1.6, -1.9, 0.02, 0.02, 8); cyl(ROOM_G, stdM('#FF1E27', { emissive: col('#ff1e27'), emissiveIntensity: 0.8, side: THREE.DoubleSide }), ROOM_X - 1.3, 1.5, 1.82, -1.9, 0.26, 0.16, 18); glowSprite(ROOM_G, ROOM_X - 1.3, 1.6, -1.9, 1.6, '#ff3a3a', 0.45);
  // póster «NO MOLESTAR» y calendario sin tachar
  plane(ROOM_G, labelTex([{ t: 'NO', size: 120, y: 120, c: '#08090C' }, { t: 'MOLESTAR', size: 72, y: 230, c: '#08090C' }], 384, 300, { bg: '#B8FF00' }), 0.8, 0.62, ROOM_X - 2.6, 2.1, -3.38);
  plane(ROOM_G, labelTex([{ t: 'GYM', size: 70, y: 64, c: '#F5F0E8' }, { t: '0 / 30', size: 90, y: 170, c: '#FF1E27' }], 300, 230, { bg: '#1a1c22' }), 0.6, 0.46, ROOM_X - 0.7, 2.2, -3.38);
  // cables y el mando en la alfombra
  for (let k = 0; k < 3; k++) rod(ROOM_G, stdM('#0a0a0a'), V3(ROOM_X + 3.8 + k * 0.1, 0.01, -3.0), V3(ROOM_X + 1.4 + k * 0.3, 0.01, -1.6 + k * 0.2), 0.01, 4);
  box(ROOM_G, stdM('#1a1c22'), ROOM_X + 1.6, ROOM_X + 1.82, 0.0, 0.04, -1.5, -1.38);
  // el foco que lo señala: cono lima/rojo desde el techo
  ROOM_SPOT = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.3, 32, 1, true), new THREE.MeshBasicMaterial({ color: col('#B8FF00'), transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  ROOM_SPOT.position.set(ARM_X + 0.1, 1.72, -0.15); ROOM_SPOT.renderOrder = 4; ROOM_G.add(ROOM_SPOT);
  cyl(ROOM_G, metalM, ARM_X + 0.1, 3.3, 3.42, -0.15, 0.14, 0.1, 14);
}
const rmKey = new THREE.SpotLight(col('#B8FF00'), 0, 9, 0.5, 0.5, 1.2); rmKey.position.set(ARM_X + 0.1, 3.3, 0.2); rmKey.target.position.set(ARM_X + 0.1, 0.4, 0); ROOM_G.add(rmKey, rmKey.target);
const rmTV = plight(ROOM_G, '#4a6aff', 0, 7, ROOM_X + 4.4, 1.6, -2.2), rmLamp = plight(ROOM_G, '#ff3a3a', 0, 5, ROOM_X - 1.3, 1.5, -1.6), rmWin = plight(ROOM_G, '#ff2a3a', 0, 6, ROOM_X + 2.0, 1.8, -2.6);

// ------------------------------------------------------------------ 6b. la oficina sin sol: cubículos grises, fluorescentes, la persiana bajada, la planta muerta y los tres cafés
const OFFICE_G = new THREE.Group(); scene.add(OFFICE_G);
const OD_X0 = OFFICE_X + 0.5, OD_X1 = OFFICE_X + 1.75, OD_TOP = 0.76, O_SEAT = 0.5;
let CUPS = [], STEAMS = [], OFF_SCREEN = null, OFF_CLOCK = null;
{
  const carpet = flatTex((g, w, h) => { g.fillStyle = '#2a3036'; g.fillRect(0, 0, w, h); const r = mulberry32(6); for (let k = 0; k < 9000; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '10,12,16' : '80,90,100'},${r() * 0.3})`; g.fillRect(r() * w, r() * h, 2, 2); } }, 256, 256);
  carpet.wrapS = carpet.wrapT = THREE.RepeatWrapping; carpet.repeat.set(10, 6);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(20, 14), stdM('#ffffff', { map: carpet, roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.position.set(OFFICE_X, 0, -3); OFFICE_G.add(fl);
  // techo de plafones con fluorescentes fríos
  box(OFFICE_G, stdM('#c8ccd0', { roughness: 0.9 }), OFFICE_X - 10, OFFICE_X + 10, 2.9, 2.95, -10, 3);
  for (let x = -8; x <= 8; x += 2.4) for (let z = -8; z <= 1; z += 2.4) { box(OFFICE_G, new THREE.MeshBasicMaterial({ color: col('#e8f4ff'), toneMapped: false }), OFFICE_X + x - 0.6, OFFICE_X + x + 0.6, 2.87, 2.9, z - 0.3, z + 0.3); }
  // muro del fondo gris con la ventana de persiana bajada (ni un rayo de sol)
  box(OFFICE_G, stdM('#6a7078', { roughness: 0.9 }), OFFICE_X - 10, OFFICE_X + 10, 0, 2.9, -6.2, -6.0);
  box(OFFICE_G, stdM('#8a9098'), OFFICE_X - 1.2, OFFICE_X + 2.6, 0.9, 2.5, -1.95, -1.9);
  for (let k = 0; k < 16; k++) box(OFFICE_G, stdM('#b8b4a8', { roughness: 0.7 }), OFFICE_X - 1.1, OFFICE_X + 2.5, 0.96 + k * 0.095, 1.04 + k * 0.095, -1.9, -1.86);
  plane(OFFICE_G, labelTex([{ t: 'SOL: 0 MIN', size: 64, y: 70, c: '#F5F0E8' }], 512, 110, { bg: '#FF1E27' }), 0.9, 0.2, OFFICE_X + 0.7, 2.62, -1.85);
  // paredes del cubículo (tela gris) a los lados y detrás
  const fab = stdM('#5a6068', { roughness: 1 });
  box(OFFICE_G, fab, OFFICE_X - 1.3, OFFICE_X - 1.24, 0, 1.55, -1.9, 0.2);
  box(OFFICE_G, fab, OFFICE_X + 2.6, OFFICE_X + 2.66, 0, 1.55, -1.9, -0.2);
  box(OFFICE_G, stdM('#9aa0a8', { metalness: 0.6 }), OFFICE_X - 1.3, OFFICE_X - 1.22, 1.55, 1.6, -1.9, 0.2);
  // el escritorio, el monitor con la hoja de cálculo infinita, el teclado, archivadores y la planta muerta
  box(OFFICE_G, stdM('#b8b0a0', { roughness: 0.6 }), OD_X0, OD_X1, OD_TOP - 0.04, OD_TOP, -1.35, -0.32);
  for (const x of [OD_X0 + 0.04, OD_X1 - 0.04]) box(OFFICE_G, metalM, x - 0.03, x + 0.03, 0, OD_TOP - 0.04, -1.3, -0.4);
  OFF_SCREEN = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.38), basic(col('#ffffff'), { map: flatTex((g, w, h) => { g.fillStyle = '#e8f0e8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9ab09a'; for (let x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 18) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = '#2a6a2a'; g.fillRect(0, 0, w, 22); g.fillStyle = '#FF1E27'; g.font = `900 30px ${W_FONT}`; g.fillText('REPORTE_FINAL_v9.xlsx', 12, 18); }, 512, 320) }));
  OFF_SCREEN.position.set(OD_X0 + 0.5, OD_TOP + 0.33, -1.05); OFFICE_G.add(OFF_SCREEN);
  box(OFFICE_G, stdM('#14161c'), OD_X0 + 0.17, OD_X0 + 0.83, OD_TOP + 0.12, OD_TOP + 0.54, -1.1, -1.07); cyl(OFFICE_G, stdM('#14161c'), OD_X0 + 0.5, OD_TOP, OD_TOP + 0.13, -1.12, 0.03, 0.03, 8);
  glowSprite(OFFICE_G, OD_X0 + 0.5, OD_TOP + 0.33, -0.95, 1.2, '#c8ffd8', 0.25);
  box(OFFICE_G, stdM('#20242c'), OD_X0 + 0.0, OD_X0 + 0.45, OD_TOP, OD_TOP + 0.02, -0.75, -0.58);
  for (let k = 0; k < 4; k++) box(OFFICE_G, stdM(['#e8e0c8', '#c8c0a8'][k % 2]), OD_X1 - 0.38, OD_X1 - 0.08, OD_TOP + k * 0.05, OD_TOP + k * 0.05 + 0.045, -1.25, -0.95);
  cyl(OFFICE_G, stdM('#8a5a3a'), OD_X1 - 0.55, OD_TOP, OD_TOP + 0.14, -1.15, 0.06, 0.07, 12);
  for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.26, 4), stdM('#6a5a2a')); l.position.set(OD_X1 - 0.55 + 0.05 * Math.cos(k * 1.3), OD_TOP + 0.2, -1.15 + 0.05 * Math.sin(k * 1.3)); l.rotation.set(1.4 * Math.sin(k), 0, 1.2 * Math.cos(k * 2)); OFFICE_G.add(l); }
  // la silla de oficina (respaldo a la izquierda)
  box(OFFICE_G, stdM('#20242e'), OFFICE_X - 0.28, OFFICE_X + 0.22, O_SEAT - 0.07, O_SEAT, -0.42, -0.02);
  box(OFFICE_G, stdM('#20242e'), OFFICE_X - 0.34, OFFICE_X - 0.27, O_SEAT, O_SEAT + 0.55, -0.42, -0.02);
  cyl(OFFICE_G, metalM, OFFICE_X - 0.03, 0.06, O_SEAT - 0.07, -0.22, 0.03, 0.03, 8);
  for (let k = 0; k < 5; k++) rod(OFFICE_G, metalM, V3(OFFICE_X - 0.03, 0.05, -0.22), V3(OFFICE_X - 0.03 + 0.28 * Math.cos(k * 1.256), 0.03, -0.22 + 0.28 * Math.sin(k * 1.256)), 0.015, 6);
  // el bidón de agua VACÍO
  cyl(OFFICE_G, stdM('#e8e8ec'), OFFICE_X - 2.4, 0, 0.95, -2.6, 0.16, 0.16, 14);
  const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.45, 18), new THREE.MeshStandardMaterial({ color: col('#bfe8ff'), transparent: true, opacity: 0.3, roughness: 0.1 })); jug.position.set(OFFICE_X - 2.4, 1.2, -2.6); OFFICE_G.add(jug);
  plane(OFFICE_G, labelTex([{ t: 'VACÍO', size: 70, y: 60, c: '#F5F0E8' }], 256, 96, { bg: '#FF1E27' }), 0.32, 0.12, OFFICE_X - 2.4, 0.7, -2.43);
  // filas de cubículos al fondo con sus monitores
  for (let row = 0; row < 3; row++) for (let k = 0; k < 6; k++) { const x = OFFICE_X - 6.5 + k * 2.6, z = -3.0 - row * 1.0; if (x > OFFICE_X - 1.6 && x < OFFICE_X + 3.0 && row === 0) continue; box(OFFICE_G, fab, x - 1.2, x + 1.2, 0, 1.35, z - 0.03, z + 0.03); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.26), basic(col(k % 2 ? '#c8ffd8' : '#c8d8ff'))); s.position.set(x, 1.15, z - 0.4); OFFICE_G.add(s); }
  // el reloj de pared
  OFF_CLOCK = new THREE.Group(); OFF_CLOCK.position.set(OFFICE_X + 2.0, 2.2, -5.95); OFFICE_G.add(OFF_CLOCK);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32), stdM('#F5F0E8')); OFF_CLOCK.add(face);
  const hm = stdM('#08090C'); const hh = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.01), hm); hh.geometry.translate(0, 0.08, 0.01); OFF_CLOCK.add(hh); const mm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.25, 0.01), hm); mm.geometry.translate(0, 0.12, 0.02); OFF_CLOCK.add(mm); OFF_CLOCK.userData = { h: hh, m: mm };
  // impresora y cajas de archivo
  box(OFFICE_G, stdM('#d8d8dc'), OFFICE_X + 3.2, OFFICE_X + 3.9, 0.8, 1.15, -2.2, -1.7); box(OFFICE_G, stdM('#9a9aa0'), OFFICE_X + 3.1, OFFICE_X + 4.0, 0, 0.8, -2.25, -1.65);
  for (let k = 0; k < 4; k++) box(OFFICE_G, stdM('#c8a878'), OFFICE_X - 3.6 + k * 0.45, OFFICE_X - 3.2 + k * 0.45, 0, 0.3 + (k % 2) * 0.3, -1.9, -1.5);
  // los tres cafés (bajan del cielo a la mesa) con su vapor
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(); OFFICE_G.add(g); g.visible = false;
    cyl(g, stdM('#F5F0E8'), 0, 0, 0.12, 0, 0.042, 0.05, 16); cyl(g, stdM('#3a2010'), 0, 0.105, 0.11, 0, 0.046, 0.046, 16);
    const hdl = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12), stdM('#F5F0E8')); hdl.position.set(0.055, 0.06, 0); g.add(hdl);
    plane(g, labelTex([{ t: `${k + 1}`, size: 90, y: 80, c: '#FF1E27' }], 128, 128, { bg: 'rgba(0,0,0,0)' }), 0.06, 0.06, 0, 0.06, 0.052);
    g.userData.home = V3(OD_X0 + 0.62 + k * 0.16, OD_TOP, -0.5 - 0.05 * k); CUPS.push(g);
    const st = glowSprite(OFFICE_G, 0, 0, 0, 0.25, '#e8e8f0', 0.0); STEAMS.push(st);
  }
}
const ofKey = new THREE.SpotLight(col('#e0f0ff'), 0, 9, 0.7, 0.6, 1.2); ofKey.position.set(OFFICE_X + 0.6, 2.85, 0.6); ofKey.target.position.set(OFFICE_X + 0.6, 0.6, -0.6); OFFICE_G.add(ofKey, ofKey.target);
const ofScr = plight(OFFICE_G, '#c8ffd8', 0, 3, OD_X0 + 0.5, OD_TOP + 0.33, -0.7), ofFill = plight(OFFICE_G, '#8aa0c0', 0, 9, OFFICE_X - 2, 2.2, 1.5);


// ------------------------------------------------------------------ 6c. la sala de interrogatorio: hormigón, lámpara colgante, espejo espía, tablero de EVIDENCIA, el vaso vacío con polvo
const INT_G = new THREE.Group(); scene.add(INT_G);
const IT_X0 = INT_X + 0.5, IT_X1 = INT_X + 1.75, IT_TOP = 0.76, GLASS_X = INT_X + 0.98, GLASS_Z = -0.42;
let LAMP = null, VASOS_LED = null, GLASS = null;
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), stdM('#ffffff', { map: tiled(T_STONE, 6, 4), color: col('#4a5048'), roughness: 0.8 })); fl.rotation.x = -Math.PI / 2; fl.position.set(INT_X, 0, -1.5); INT_G.add(fl);
  const conc = stdM('#ffffff', { map: tiled(T_STONE, 4, 2), color: col('#5a6258'), roughness: 0.95 });
  box(INT_G, conc, INT_X - 6, INT_X + 7, 0, 3.4, -3.4, -3.2);
  box(INT_G, conc, INT_X - 3.2, INT_X - 3.0, 0, 3.4, -3.4, 3);
  box(INT_G, conc, INT_X + 4.6, INT_X + 4.8, 0, 3.4, -3.4, 3);
  box(INT_G, stdM('#08090a'), INT_X - 6, INT_X + 7, 3.4, 3.5, -3.4, 3);
  // el espejo espía (vidrio oscuro con siluetas tenues detrás) y su marco
  const mir = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.5), new THREE.MeshStandardMaterial({ color: col('#0c1418'), metalness: 0.95, roughness: 0.08, map: flatTex((g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.25)'; for (const x of [0.3, 0.62]) { g.beginPath(); g.arc(w * x, h * 0.35, 40, 0, 7); g.fill(); g.fillRect(w * x - 60, h * 0.35 + 40, 120, 220); } }, 512, 256) }));
  mir.position.set(INT_X + 0.9, 1.7, -3.19); INT_G.add(mir);
  const frm = stdM('#2a2e30', { metalness: 0.6 }); box(INT_G, frm, INT_X - 0.95, INT_X + 2.75, 0.9, 0.96, -3.2, -3.1); box(INT_G, frm, INT_X - 0.95, INT_X + 2.75, 2.44, 2.5, -3.2, -3.12);
  // tablero de EVIDENCIA con fotos y cuerda roja
  const ev = flatTex((g, w, h) => {
    g.fillStyle = '#8a6a44'; g.fillRect(0, 0, w, h); const r = mulberry32(14); for (let k = 0; k < 3000; k++) { g.fillStyle = `rgba(60,40,20,${r() * 0.3})`; g.fillRect(r() * w, r() * h, 3, 3); }
    g.fillStyle = '#F5F0E8'; g.font = `900 46px ${W_FONT}`; g.textAlign = 'center'; g.fillText('EVIDENCIA', w / 2, 56);
    const P = [[110, 170, 'DONA', '#FFB703'], [300, 150, 'REFRESCO', '#FF1E27'], [470, 210, '2 AM', '#00D4FF'], [190, 340, 'SOFÁ', '#B8FF00'], [400, 360, '0 AGUA', '#F5F0E8']];
    g.strokeStyle = '#d01010'; g.lineWidth = 4; g.beginPath(); P.forEach(([x, y], i) => { if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.lineTo(P[0][0], P[0][1]); g.stroke();
    for (const [x, y, t, c] of P) { g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.3); g.fillStyle = '#F5F0E8'; g.fillRect(-70, -60, 140, 120); g.fillStyle = c; g.fillRect(-60, -50, 120, 76); g.fillStyle = '#08090C'; g.font = `900 24px ${W_FONT}`; g.fillText(t, 0, 50); g.restore(); g.fillStyle = '#d01010'; g.beginPath(); g.arc(x, y - 56, 7, 0, 7); g.fill(); }
  }, 600, 440);
  plane(INT_G, ev, 1.5, 1.1, INT_X - 2.0, 1.75, -3.18, 0, false);
  // la puerta de acero con mirilla y el LED VASOS DE AGUA HOY
  box(INT_G, stdM('#3a4040', { metalness: 0.7, roughness: 0.4 }), INT_X + 3.4, INT_X + 4.4, 0, 2.2, -3.2, -3.12);
  box(INT_G, basic(col('#ffe8a8')), INT_X + 3.75, INT_X + 4.05, 1.55, 1.85, -3.13, -3.11);
  const [lc, lg] = canvas(1024, 256); const lt = cvTex(lc); VASOS_LED = { c: lc, g: lg, t: lt, last: null };
  const led = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), basic(col('#ffffff'), { map: lt })); led.position.set(INT_X + 3.9, 2.75, -3.18); INT_G.add(led);
  // cámara de seguridad con luz REC
  box(INT_G, stdM('#1a1c20'), INT_X + 4.3, INT_X + 4.55, 3.0, 3.15, -3.0, -2.6); glowSprite(INT_G, INT_X + 4.32, 3.07, -2.58, 0.18, '#ff1e27', 0.9);
  // la mesa metálica atornillada, la silla vacía del interrogador y la carpeta EXPEDIENTE
  const steel = stdM('#8a9098', { metalness: 0.8, roughness: 0.35 });
  box(INT_G, steel, IT_X0, IT_X1, IT_TOP - 0.04, IT_TOP, -1.0, -0.18);
  for (const [x, z] of [[IT_X0 + 0.05, -0.95], [IT_X1 - 0.05, -0.95], [IT_X0 + 0.05, -0.23], [IT_X1 - 0.05, -0.23]]) box(INT_G, steel, x - 0.025, x + 0.025, 0, IT_TOP - 0.04, z - 0.025, z + 0.025);
  box(INT_G, stdM('#3a3e44', { metalness: 0.6 }), INT_X - 0.28, INT_X + 0.22, 0.42, 0.47, -0.42, -0.02);
  box(INT_G, stdM('#3a3e44', { metalness: 0.6 }), INT_X - 0.34, INT_X - 0.28, 0.47, 1.0, -0.42, -0.02);
  for (const [dx, dz] of [[-0.25, -0.38], [0.18, -0.38], [-0.25, -0.06], [0.18, -0.06]]) box(INT_G, steel, INT_X + dx - 0.015, INT_X + dx + 0.015, 0, 0.42, dz - 0.015, dz + 0.015);
  box(INT_G, stdM('#3a3e44', { metalness: 0.6 }), INT_X + 2.05, INT_X + 2.5, 0.42, 0.47, -1.0, -0.6); box(INT_G, stdM('#3a3e44', { metalness: 0.6 }), INT_X + 2.5, INT_X + 2.56, 0.47, 1.0, -1.0, -0.6);
  const fold = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.26), stdM('#ffffff', { map: labelTex([{ t: 'EXPEDIENTE', size: 56, y: 70, c: '#08090C' }, { t: 'TU CUERPO', size: 70, y: 170, c: '#FF1E27' }], 384, 280, { bg: '#d8c08a' }), roughness: 0.9 }));
  fold.rotation.set(-Math.PI / 2, 0, 0.12); fold.position.set(IT_X0 + 0.95, IT_TOP + 0.003, -0.62); INT_G.add(fold);
  // la jarra de agua vacía
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.24, 18, 1, true), new THREE.MeshStandardMaterial({ color: col('#d8f0ff'), transparent: true, opacity: 0.25, roughness: 0.05, side: THREE.DoubleSide })); jar.position.set(IT_X0 + 0.62, IT_TOP + 0.12, -0.82); INT_G.add(jar);
  // EL VASO: cristal vacío con polvo en el fondo
  GLASS = new THREE.Group(); GLASS.position.set(GLASS_X, IT_TOP, GLASS_Z); INT_G.add(GLASS);
  const gm = new THREE.MeshStandardMaterial({ color: col('#e8f6ff'), transparent: true, opacity: 0.22, roughness: 0.02, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const gw = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.038, 0.13, 28, 1, true), gm); gw.position.y = 0.065; GLASS.add(gw);
  const gb = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.012, 28), new THREE.MeshStandardMaterial({ color: col('#c8e8f8'), transparent: true, opacity: 0.5, roughness: 0.05 })); gb.position.y = 0.006; GLASS.add(gb);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.0025, 6, 32), new THREE.MeshBasicMaterial({ color: col('#ffffff'), transparent: true, opacity: 0.7, toneMapped: false })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.13; GLASS.add(rim);
  const dust = new THREE.Mesh(new THREE.CircleGeometry(0.034, 20), new THREE.MeshStandardMaterial({ color: col('#8a8070'), roughness: 1, transparent: true, opacity: 0.85 })); dust.rotation.x = -Math.PI / 2; dust.position.y = 0.0135; GLASS.add(dust); { const sh = new THREE.Mesh(new THREE.CircleGeometry(0.06, 24), new THREE.MeshBasicMaterial({ color: col('#000000'), transparent: true, opacity: 0.45, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.001; GLASS.add(sh); }
  const web = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.09), new THREE.MeshBasicMaterial({ map: flatTex((g, w, h) => { g.strokeStyle = 'rgba(230,230,230,0.6)'; g.lineWidth = 1.5; for (let k = 0; k < 8; k++) { const a = k / 8 * 7; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a) * 60, h / 2 + Math.sin(a) * 60); g.stroke(); } for (let rr = 10; rr < 60; rr += 10) { g.beginPath(); g.arc(w / 2, h / 2, rr, 0, 7); g.stroke(); } }, 128, 128), transparent: true, depthWrite: false })); web.position.set(0, 0.09, 0.0); GLASS.add(web);
  // la lámpara colgante (se balancea tras el golpe en la mesa)
  LAMP = new THREE.Group(); LAMP.position.set(INT_X + 1.1, 3.4, -0.6); INT_G.add(LAMP);
  rod(LAMP, stdM('#0a0a0a'), V3(0, 0, 0), V3(0, -1.5, 0), 0.008, 4);
  const sh = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.24, 24, 1, true), stdM('#2a3a2a', { metalness: 0.6, side: THREE.DoubleSide })); sh.position.y = -1.6; LAMP.add(sh);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), basic(col('#fff2c8'))); bulb.position.y = -1.68; LAMP.add(bulb);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.7, 32, 1, true), new THREE.MeshBasicMaterial({ color: col('#fff0c0'), transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); cone.position.y = -2.55; cone.renderOrder = 4; LAMP.add(cone);
  LAMP.userData.bulb = bulb;
}
const itKey = new THREE.SpotLight(col('#fff0c8'), 0, 7, 0.75, 0.55, 1.2); itKey.position.set(INT_X + 1.1, 1.75, -0.6); itKey.target.position.set(INT_X + 1.0, 0, -0.5); INT_G.add(itKey, itKey.target);
const itRim = plight(INT_G, '#00D4FF', 0, 6, INT_X - 1.5, 1.6, 1.0), itRed = plight(INT_G, '#FF1E27', 0, 5, INT_X + 3.9, 2.4, -2.4);

// ------------------------------------------------------------------ 6d. la pista nocturna: tartán, carriles, gradas, torres de focos (se encienden en «fabrica»), vallas, el marcador de ENERGÍA, las bolsas de basura, las píldoras y el sofá-valla
const TRACK_G = new THREE.Group(); scene.add(TRACK_G);
const FLOODS = [], BAGS = [], PILLS = [];
let SOFA = null, TRACK_LED = null;
const tartanTex = (() => { const [c, g] = canvas(512, 512), r = mulberry32(5); g.fillStyle = '#8a2a1e'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,10,6' : '170,70,50'},${r() * 0.25})`; g.fillRect(r() * 512, r() * 512, 2, 2); } return cvTex(c, [80, 2]); })();
const seatTex = (() => { const [c, g] = canvas(256, 256), r = mulberry32(9); g.fillStyle = '#0e1418'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 16) { g.fillStyle = r() < 0.08 ? '#c8c8d0' : '#1a4a3a'; g.fillRect(x + 2, y + 8, 12, 18); } return cvTex(c, [60, 3]); })();
{
  const X0 = TRACK_X - 30, L = 160;
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(L, 40), stdM('#12301e', { roughness: 1 })); grass.rotation.x = -Math.PI / 2; grass.position.set(X0 + L / 2, -0.005, -12); TRACK_G.add(grass);
  const near = new THREE.Mesh(new THREE.PlaneGeometry(L, 10), stdM('#1a1c22', { roughness: 0.9 })); near.rotation.x = -Math.PI / 2; near.position.set(X0 + L / 2, -0.004, 6); TRACK_G.add(near);
  const track = new THREE.Mesh(new THREE.PlaneGeometry(L, 3.6), stdM('#ffffff', { map: tartanTex, roughness: 0.8 })); track.rotation.x = -Math.PI / 2; track.position.set(X0 + L / 2, 0.0, -0.6); TRACK_G.add(track);
  const lineM = new THREE.MeshBasicMaterial({ color: col('#e8e4dc'), toneMapped: false });
  for (const z of [1.2, 0.6, -0.6, -1.8, -2.4]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.05), lineM); l.rotation.x = -Math.PI / 2; l.position.set(X0 + L / 2, 0.003, z); TRACK_G.add(l); }
  // marcas de distancia cada 10 m
  for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), basic(col('#ffffff'), { map: labelTex([{ t: `${k * 10}`, size: 150, y: 120, c: '#e8e4dc' }], 256, 180), transparent: true })); m.rotation.x = -Math.PI / 2; m.position.set(TRACK_X + k * 10, 0.004, -1.2); TRACK_G.add(m); }
  // vallas publicitarias
  const ads = [['ENERGÍA = MOVIMIENTO', '#B8FF00', '#08090C'], ['SUDA HOY', '#08090C', '#B8FF00'], ['AGUA', '#00D4FF', '#08090C'], ['SOL', '#FFB703', '#08090C'], ['CERO EXCUSAS', '#FF1E27', '#F5F0E8']];
  for (let k = 0; k < 40; k++) { const [t, bg, fg] = ads[k % 5]; const m = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.8), stdM('#ffffff', { map: labelTex([{ t, size: t.length > 12 ? 78 : 120, y: 105, c: fg }], 768, 160, { bg }), roughness: 0.8, metalness: 0, emissive: col('#ffffff'), emissiveMap: null, emissiveIntensity: 0 })); m.position.set(X0 + k * 4, 0.42, -3.2); TRACK_G.add(m); box(TRACK_G, stdM('#111'), X0 - 1.9 + k * 4, X0 + 1.9 + k * 4, 0, 0.02, -3.25, -3.15); }
  // gradas escalonadas vacías y el techo de la tribuna
  for (let s = 0; s < 9; s++) box(TRACK_G, stdM('#ffffff', { map: seatTex, roughness: 0.8 }), X0, X0 + L, 0.8 + s * 0.6, 1.4 + s * 0.6, -6 - s * 0.8, -5.2 - s * 0.8);
  box(TRACK_G, stdM('#0a0d12'), X0, X0 + L, 0, 0.8, -6, -3.6);
  box(TRACK_G, stdM('#0a0d12'), X0, X0 + L, 6.2, 9.5, -14, -12.6);
  // torres de focos (apagadas hasta «fabrica»)
  for (const x of [-18, 8, 34, 60, 86].map((d) => TRACK_X + d)) {
    rod(TRACK_G, stdM('#2a2e38', { metalness: 0.7, roughness: 0.4 }), V3(x, 0, -13), V3(x, 16, -13), 0.25, 8);
    box(TRACK_G, stdM('#1a1c22'), x - 1.6, x + 1.6, 15.6, 17.4, -13.3, -12.9);
    const g = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) g.push(glowSprite(TRACK_G, x - 1.2 + i * 0.8, 16.0 + j * 0.8, -12.7, 1.6, '#f0f4ff', 0.0));
    const cone = new THREE.Mesh(new THREE.ConeGeometry(7, 18, 32, 1, true), new THREE.MeshBasicMaterial({ color: col('#e8f0ff'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    cone.position.set(x, 8, -6); cone.rotation.x = -0.35; cone.renderOrder = 3; TRACK_G.add(cone);
    FLOODS.push({ x, g, cone });
  }
  // el marcador: ENERGÍA %
  const [mc, mg] = canvas(1024, 384); const mt = cvTex(mc); TRACK_LED = { c: mc, g: mg, t: mt, last: null };
  const sb = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.25), basic(col('#ffffff'), { map: mt })); sb.position.set(TRACK_X + 22, 11.5, -13.9); TRACK_G.add(sb);
  box(TRACK_G, stdM('#14161c'), TRACK_X + 18.7, TRACK_X + 25.3, 10.2, 12.8, -14.05, -13.95);
  // la meta
  for (const z of [-2.5, 1.4]) cyl(TRACK_G, stdM('#e8e4dc'), TRACK_X + 58, 0, 2.6, z, 0.05, 0.05, 8);
  const meta = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.5), basic(col('#ffffff'), { map: labelTex([{ t: 'ENERGÍA FABRICADA', size: 64, y: 72, c: '#08090C' }], 1024, 128, { bg: '#B8FF00' }), side: THREE.DoubleSide })); meta.position.set(TRACK_X + 58, 2.4, -0.55); meta.rotation.y = Math.PI / 2; TRACK_G.add(meta);
  // tres bolsas de basura atadas a la cintura con cuerdas (se sueltan en «sedentarismo»)
  const bagM = stdM('#14161a', { roughness: 0.22, metalness: 0.35 });
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(); TRACK_G.add(g);
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.3 - 0.04 * k, 14, 10), bagM); m.scale.set(1.1, 0.8, 1); m.position.y = 0.24 - 0.03 * k; g.add(m);
    const tie = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 6), bagM); tie.position.set(0.2, 0.4 - 0.03 * k, 0); tie.rotation.z = -1.0; g.add(tie);
    const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.13), basic(col('#ffffff'), { map: labelTex([{ t: ['BASURA', 'SOFÁ', 'AZÚCAR'][k], size: 70, y: 66, c: '#F5F0E8' }], 320, 100, { bg: '#FF1E27' }), transparent: true })); lb.position.set(0, 0.26, 0.29); g.add(lb);
    const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(0, 0, 0), V3(1, 1, 0)]), new THREE.LineBasicMaterial({ color: col('#c8b890') })); TRACK_G.add(rope);
    g.userData = { rope, z: [-0.35, 0.05, -0.15][k], lag: [1.1, 1.6, 2.1][k] }; BAGS.push(g);
  }
  // píldoras mágicas flotando en el carril
  for (let k = 0; k < 5; k++) {
    const g = new THREE.Group(); TRACK_G.add(g);
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.16, 6, 14), stdM(['#FF1E27', '#00D4FF', '#FFB703', '#B8FF00', '#ff7ac0'][k], { roughness: 0.25, metalness: 0.1, emissive: col(['#5a0408', '#003a4a', '#4a3000', '#2a4a00', '#4a1a30'][k]), emissiveIntensity: 0.6 })); a.rotation.z = Math.PI / 2; g.add(a);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.1, 14), stdM('#F5F0E8', { roughness: 0.3 })); b.rotation.z = Math.PI / 2; b.position.x = 0.07; g.add(b);
    g.userData.glow = glowSprite(g, 0, 0, 0, 0.6, '#ff7ac0', 0.35);
    PILLS.push(g);
  }
  // el sofá atravesado en el carril: «esperando a sentirte mejor»
  SOFA = new THREE.Group(); TRACK_G.add(SOFA);
  const sv = stdM('#6a1a2a', { roughness: 0.85 });
  box(SOFA, sv, -0.45, 0.45, 0.1, 0.44, -0.75, 0.75); box(SOFA, sv, -0.45, -0.22, 0.44, 0.9, -0.75, 0.75); box(SOFA, sv, -0.45, 0.45, 0.44, 0.62, -0.95, -0.75); box(SOFA, sv, -0.45, 0.45, 0.44, 0.62, 0.75, 0.95);
  for (const [x, z] of [[-0.4, -0.9], [0.4, -0.9], [-0.4, 0.9], [0.4, 0.9]]) cyl(SOFA, darkWood, x, 0, 0.1, z, 0.03, 0.025, 8);
  const cush = stdM('#8a2a3a', { roughness: 0.9 }); box(SOFA, cush, -0.2, 0.42, 0.44, 0.54, -0.7, -0.02); box(SOFA, cush, -0.2, 0.42, 0.44, 0.54, 0.02, 0.7);
  const ss = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.32), basic(col('#ffffff'), { map: labelTex([{ t: 'ESPERANDO…', size: 72, y: 88, c: '#FF1E27' }], 640, 136, { bg: '#08090C' }), transparent: true })); ss.position.set(0, 1.25, -0.5); SOFA.add(ss);
  cyl(SOFA, metalM, 0, 0.9, 1.1, -0.5, 0.015, 0.015, 6);
}
const tkKey = new THREE.DirectionalLight(col('#dfe8ff'), 0); tkKey.position.set(TRACK_X + 20, 16, -6); scene.add(tkKey);
const tkHero = plight(TRACK_G, '#B8FF00', 0, 6, TRACK_X, 1.5, 1.2), tkRed = plight(TRACK_G, '#FF1E27', 0, 10, TRACK_X, 2.5, -2.5);

// ------------------------------------------------------------------ 6e. el malecón al amanecer: tablones, barandilla, mar dorado, sol, palmeras, fuente de agua, barras de ejercicio, gaviotas
const DAWN_G = new THREE.Group(); scene.add(DAWN_G);
const GULLS = [];
let SEA = null;
{
  const X0 = DAWN_X - 30, L = 90;
  const planks = flatTex((g, w, h) => { const r = mulberry32(3); for (let x = 0; x < w; x += 32) { g.fillStyle = `rgb(${120 + r() * 30},${80 + r() * 20},${50 + r() * 15})`; g.fillRect(x, 0, 30, h); g.fillStyle = 'rgba(30,18,8,0.7)'; g.fillRect(x + 30, 0, 2, h); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(30,18,8,0.5)'; g.fillRect(x + 13, r() * h, 3, 3); } } }, 256, 256);
  planks.wrapS = planks.wrapT = THREE.RepeatWrapping; planks.repeat.set(L / 2, 1);
  const bw = new THREE.Mesh(new THREE.PlaneGeometry(L, 4.0), stdM('#ffffff', { map: planks, roughness: 0.75 })); bw.rotation.x = -Math.PI / 2; bw.position.set(X0 + L / 2, 0.0, -0.4); DAWN_G.add(bw);
  box(DAWN_G, stdM('#5a3a22'), X0, X0 + L, -0.6, 0.0, 1.55, 1.7);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(L, 14), stdM('#c8a070', { roughness: 1 })); sand.rotation.x = -Math.PI / 2; sand.position.set(X0 + L / 2, -0.5, -9); DAWN_G.add(sand);
  const sandN = new THREE.Mesh(new THREE.PlaneGeometry(L, 8), stdM('#b89060', { roughness: 1 })); sandN.rotation.x = -Math.PI / 2; sandN.position.set(X0 + L / 2, -0.5, 5.5); DAWN_G.add(sandN);
  // el mar dorado con destellos
  const seaTex = flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffb060'); gr.addColorStop(0.3, '#c86a50'); gr.addColorStop(1, '#2a4a6a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = mulberry32(2); for (let k = 0; k < 900; k++) { const y = r() * h, x = r() * w; g.fillStyle = `rgba(255,${200 + r() * 55},${120 + r() * 80},${0.2 + 0.6 * (1 - y / h) * r()})`; g.fillRect(x, y, 8 + r() * 26, 2); } }, 512, 512);
  SEA = new THREE.Mesh(new THREE.PlaneGeometry(400, 160), new THREE.MeshBasicMaterial({ map: seaTex, toneMapped: false })); SEA.rotation.x = -Math.PI / 2; SEA.position.set(DAWN_X, -0.6, -96); DAWN_G.add(SEA);
  // barandilla
  const rail = stdM('#e8e4dc', { metalness: 0.5, roughness: 0.35 });
  for (let x = X0; x < X0 + L; x += 1.6) cyl(DAWN_G, rail, x, 0, 1.0, -2.3, 0.03, 0.03, 8);
  box(DAWN_G, rail, X0, X0 + L, 0.96, 1.02, -2.33, -2.27); box(DAWN_G, rail, X0, X0 + L, 0.55, 0.58, -2.32, -2.28);
  // palmeras sobre la arena
  const r = mulberry32(17);
  for (let k = 0; k < 9; k++) {
    const x = X0 + 6 + k * 9 + r() * 3, z = -4.5 - r() * 3, h = 4 + r() * 2.5;
    const pts = []; for (let i = 0; i <= 6; i++) pts.push(V3(x + 0.4 * Math.sin(i * 0.3) * (i / 6), -0.5 + h * i / 6, z));
    for (let i = 0; i < 6; i++) rod(DAWN_G, stdM('#5a4028'), pts[i], pts[i + 1], 0.14 - 0.012 * i, 8);
    for (let f = 0; f < 7; f++) { const a = f / 7 * Math.PI * 2, leaf = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.38), stdM('#1a4a2a', { side: THREE.DoubleSide, roughness: 0.8 })); leaf.geometry.translate(1.1, 0, 0); leaf.position.copy(pts[6]); leaf.rotation.set(0, a, -0.45); DAWN_G.add(leaf); }
  }
  // farolas, bancos, la fuente de agua y las barras de ejercicio
  for (let x = X0 + 4; x < X0 + L; x += 12) { cyl(DAWN_G, stdM('#2a2e38', { metalness: 0.6 }), x, 0, 3.0, -1.9, 0.05, 0.06, 8); box(DAWN_G, stdM('#2a2e38'), x - 0.3, x + 0.05, 2.95, 3.0, -1.92, -1.88); glowSprite(DAWN_G, x - 0.25, 2.9, -1.9, 0.6, '#ffd8a0', 0.4); }
  for (const x of [DAWN_X - 6, DAWN_X + 9, DAWN_X + 21]) { box(DAWN_G, woodM, x - 0.8, x + 0.8, 0.42, 0.48, -2.0, -1.6); box(DAWN_G, woodM, x - 0.8, x + 0.8, 0.5, 0.85, -2.08, -2.02); for (const dx of [-0.7, 0.7]) box(DAWN_G, metalM, x + dx - 0.03, x + dx + 0.03, 0, 0.42, -1.95, -1.65); }
  cyl(DAWN_G, stdM('#8a9098', { metalness: 0.6 }), DAWN_X + 3.2, 0, 0.9, -1.9, 0.12, 0.16, 14); cyl(DAWN_G, stdM('#b8c0c8', { metalness: 0.7 }), DAWN_X + 3.2, 0.9, 0.98, -1.9, 0.2, 0.14, 16);
  plane(DAWN_G, labelTex([{ t: 'AGUA', size: 80, y: 70, c: '#08090C' }], 256, 110, { bg: '#00D4FF' }), 0.36, 0.15, DAWN_X + 3.2, 0.55, -1.73);
  for (const x of [DAWN_X + 13, DAWN_X + 14.6]) cyl(DAWN_G, stdM('#FFB703', { metalness: 0.5 }), x, 0, 2.3, -1.9, 0.04, 0.04, 8);
  rod(DAWN_G, stdM('#e8e4dc', { metalness: 0.8 }), V3(DAWN_X + 13, 2.25, -1.9), V3(DAWN_X + 14.6, 2.25, -1.9), 0.025, 8);
  plane(DAWN_G, labelTex([{ t: '20 MIN', size: 70, y: 66, c: '#08090C' }], 256, 100, { bg: '#B8FF00' }), 0.5, 0.2, DAWN_X + 13.8, 1.7, -1.88);
  // la ciudad lejana a la derecha y las gaviotas
  skyline(DAWN_G, DAWN_X + 30, DAWN_X + 90, -40, 29, 6, 22, 0.25);
  const gullTex = flatTex((g, w, h) => { g.strokeStyle = '#1a1410'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(8, 30); g.quadraticCurveTo(30, 8, 50, 30); g.quadraticCurveTo(70, 8, 92, 30); g.stroke(); }, 100, 40);
  for (let k = 0; k < 8; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gullTex, transparent: true, depthWrite: false })); s.scale.set(0.9, 0.36, 1); DAWN_G.add(s); s.userData = { a: r() * 10, y: 5 + r() * 5, z: -14 - r() * 12, sp: 1.2 + r() }; GULLS.push(s); }
}
const dwSun = new THREE.DirectionalLight(col('#ffc890'), 0); dwSun.position.set(DAWN_X + 30, 6, -60); scene.add(dwSun);
const dwKey = plight(DAWN_G, '#ffb060', 0, 9, DAWN_X + 1.5, 1.7, -1.2), dwFill = plight(DAWN_G, '#6a9aff', 0, 9, DAWN_X - 2, 2.0, 2.5);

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

const T = { END: 71.3, DAY: 7.86, OFFICE: 12.78, CLOCK: 19.0, INT: 23.74, EXACTO: 32.42, ENGINE: 33.36, TRACK: 39.5, PROTO: 54.3, DAWN: 63.96 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['room', 0], ['day', 'DAY'], ['office', 'OFFICE'], ['clock', 'CLOCK'], ['interro', 'INT'], ['exacto', 'EXACTO'], ['engine', 'ENGINE'], ['track', 'TRACK'], ['proto', 'PROTO'], ['dawn', 'DAWN']];
function setAt(t) { let s = 'room'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { day: 1, clock: 1, exacto: 1, engine: 1, proto: 1 };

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
  // T6 E06: desplomado en el sillón con la lata, la mirada a cámara, tecleando encorvado, interrogado, carrera, salto y el amanecer
  slumpCan: { lean: -28, head: 22, ua_l: 10, fa_l: 20, ua_r: 30, fa_r: 96, th_l: 72, sh_l: -62, th_r: 68, sh_r: -58 },
  slumpLift: { lean: -22, head: 8, ua_l: 10, fa_l: 20, ua_r: 54, fa_r: 120, th_l: 72, sh_l: -62, th_r: 68, sh_r: -58 },
  slumpLook: { lean: -24, head: -8, ua_l: 12, fa_l: 24, ua_r: 26, fa_r: 80, th_l: 72, sh_l: -62, th_r: 68, sh_r: -58 },
  sitType: { lean: 30, head: 30, ua_l: 34, fa_l: 64, ua_r: 38, fa_r: 60, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitBlind: { lean: 10, head: -18, ua_l: 34, fa_l: 64, ua_r: 38, fa_r: 60, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitCower: { lean: 18, head: 22, ua_l: 60, fa_l: 120, ua_r: 56, fa_r: 124, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitOne: { lean: 8, head: 10, ua_l: 40, fa_l: 90, ua_r: 120, fa_r: 40, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitZero: { lean: 4, head: 16, ua_l: -30, fa_l: -80, ua_r: 30, fa_r: 80, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  runE: { lean: 14, head: -6, ua_l: 0, fa_l: 95, ua_r: 0, fa_r: 95, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  hurdle: { lean: 28, head: -10, ua_l: -50, fa_l: 40, ua_r: 120, fa_r: 20, th_l: 96, sh_l: -10, th_r: -40, sh_r: -90 },
  sunFace: { lean: -6, head: -16, ua_l: 6, fa_l: 14, ua_r: 4, fa_r: 16, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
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
// ------------------------------------------------------------------ coreografía del héroe (T6 E06): desplomado al 8 % en el sillón-basurero, encorvado ocho horas en la oficina sin sol,
// interrogado frente al vaso vacío, la carrera nocturna arrastrando la basura (píldoras, sofá-valla) y el amanecer al 100 %
const RP1 = { plan: null }, RP2 = { plan: null }, JG = { plan: null };
const RUN_X0 = TRACK_X, RUN_STRIDE = 0.8, JOG_STRIDE = 0.62;
let TO_X = 0, LAND_X = 0, SOFA_X = 0, PILL_P = [];
const CUT_T = () => EV.sedentarismo + 0.25, JUMP0 = () => EV.jump[0], JUMP1 = () => EV.jump[1];
const PILL_T = () => [0, 0.18, 0.31, 0.47, 0.6].map((d) => EV.pildoras + 0.1 + d);
const HAND = { x: 0, y: 0, z: 0, ok: false };
function buildPlans() {
  RP1.plan = walkPlan(EV.steps.run, RUN_X0, RUN_STRIDE, () => 0, false);
  const r1 = EV.steps.run; TO_X = RUN_X0 + r1[2] * RUN_STRIDE; LAND_X = TO_X + 2.6; SOFA_X = TO_X + 1.25;
  RP2.plan = walkPlan(EV.steps.run2, LAND_X, RUN_STRIDE, () => 0, false);
  JG.plan = walkPlan(EV.steps.jog, DAWN_X + 0.05, JOG_STRIDE, () => 0, true);
  PILL_P = PILL_T().map((tp, k) => V3(trackHipX(tp) + 0.42, [1.45, 1.08, 1.7, 0.98, 1.32][k], [0.05, -0.12, 0.02, -0.08, 0.1][k]));
  SOFA.position.set(SOFA_X, 0, 0);
}
// cadera del corredor en la pista (también la usan las bolsas y las píldoras)
function trackHipX(t) {
  if (t < JUMP0()) return hipOf(RP1.plan, t).x;
  if (t < JUMP1()) { const a = hipOf(RP1.plan, JUMP0()).x; return lerp(a, LAND_X + 0.04, prog(t, JUMP0(), JUMP1())); }
  if (t < EV.steps.run2[0] - 0.02) return LAND_X + 0.04;
  return hipOf(RP2.plan, t).x;
}
// brillo kintsugi: nace con la primera zancada y explota en «fabrica»
const kin = (t) => (t < T.TRACK + 0.2 ? 0 : t < T.PROTO ? clamp(0.3 * smooth(prog(t, T.TRACK + 0.2, T.TRACK + 1.4)) + 0.7 * smooth(prog(t, EV.fabrica - 0.1, EV.fabrica + 0.6))) : 1);
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0, can: 0, hammer: false, phone: false, sweat: 0 });
function runActor(r, Wp, t, base, swing = 62) {
  const Hh = hipOf(Wp, t);
  r.legW.push({ side: 'r', amt: 1, w: V3(Hh.r.x, Hh.r.y, 0) }, { side: 'l', amt: 1, w: V3(Hh.l.x, Hh.l.y, 0) });
  const ph = Math.PI * (t - Wp.t0) / Wp.per, wk = walking(Wp, t), p = { ...base };
  p.ua_l = lerp(base.ua_l, -swing * Math.sin(ph), wk); p.ua_r = lerp(base.ua_r, swing * Math.sin(ph), wk);
  p.fa_l = base.fa_l + 10 * Math.sin(ph); p.fa_r = base.fa_r - 10 * Math.sin(ph); p.head += 2 * Math.sin(2 * ph);
  return { x: Hh.x, y: Hh.y - 0.03 + 0.03 * Math.abs(Math.sin(ph)), p };
}
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'room') {
    // desplomado al 8 %: la lata en la mano; «mira cómo tratas tu cuerpo» la levanta; «mírate» mira a cámara
    x = ARM_X + 0.02; z = 0; r.pull = 0.2; r.can = 1;
    p = breathe(PS.slumpCan, t, 0.35);
    if (t >= EV.claro - 0.1 && t < EV.mira - 0.1) { p.head += 6 * smooth(prog(t, EV.claro - 0.1, EV.claro + 0.4)); }
    if (t >= EV.mira - 0.1) p = mix(p, breathe(PS.slumpLift, t, 0.3), smooth(prog(t, EV.mira - 0.1, EV.mira + 0.2)) * (1 - smooth(prog(t, EV.mirate - 0.2, EV.mirate + 0.1))));
    if (t >= EV.mirate - 0.2) p = mix(p, breathe(PS.slumpLook, t, 0.3), smooth(prog(t, EV.mirate - 0.2, EV.mirate + 0.1)));
    y = ARM_SEAT + 0.03; r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.62, 0, z) }, { side: 'l', amt: 1, w: V3(x + 0.55, 0, z) });
    r.mood = t >= EV.mirate ? 'numb' : 'tired';
  } else if (set === 'office') {
    // ocho horas encorvado tecleando; mira la persiana bajada; los tres cafés le dan temblores
    x = OFFICE_X + 0.0; z = 0; r.pull = 0.16;
    p = breathe(PS.sitType, t, 0.3);
    const ty = Math.sin(t * 38) * 6; p.fa_r += ty; p.fa_l -= ty;
    if (t >= EV.sin - 0.15 && t < EV.tres - 0.15) p = mix(p, breathe(PS.sitBlind, t, 0.3), smooth(prog(t, EV.sin - 0.15, EV.sin + 0.15)) * (1 - smooth(prog(t, EV.sol + 0.4, EV.tres - 0.15))));
    if (t >= EV.tres) { const j = smooth(prog(t, EV.tres + 0.6, EV.cansancio)); p.head += 5 * j * Math.sin(t * 47); p.lean += 3 * j * Math.sin(t * 41); }
    r.ikW.push({ side: 'r', amt: 0.85, w: V3(OD_X0 + 0.26 + 0.03 * Math.sin(t * 33), OD_TOP + 0.03, 0) }, { side: 'l', amt: 0.85, w: V3(OD_X0 + 0.08 + 0.03 * Math.sin(t * 29), OD_TOP + 0.03, 0) });
    y = O_SEAT + 0.035; r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.5, 0, z) }, { side: 'l', amt: 1, w: V3(x + 0.44, 0, z) });
    r.mood = t >= EV.tres + 0.6 ? 'shock' : 'numb';
  } else if (set === 'interro') {
    // ¡RÁPIDO!: el golpe en la mesa lo sobresalta; se encoge; «¿cero?» se encoge de hombros; «¿uno?» levanta la mano a medias
    x = INT_X - 0.02; z = 0; r.pull = 0.16;
    p = breathe(PS.sitTable, t, 0.4);
    const sl = smooth(prog(t, EV.rapido, EV.rapido + 0.1)) * (1 - smooth(prog(t, EV.rapido + 0.5, EV.contestame + 0.2)));
    p = mix(p, PS.sitShock, sl);
    if (t >= EV.cuantos - 0.2) p = mix(p, breathe(PS.sitCower, t, 0.4), smooth(prog(t, EV.cuantos - 0.2, EV.cuantos + 0.2)));
    if (t >= EV.cero2 - 0.15) p = mix(p, breathe(PS.sitZero, t, 0.4), smooth(prog(t, EV.cero2 - 0.15, EV.cero2 + 0.1)));
    if (t >= EV.uno - 0.15) p = mix(p, breathe(PS.sitOne, t, 0.4), smooth(prog(t, EV.uno - 0.15, EV.uno + 0.1)));
    y = 0.47 + 0.035; r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.5, 0, z) }, { side: 'l', amt: 1, w: V3(x + 0.44, 0, z) });
    r.sweat = smooth(prog(t, EV.cuantos, EV.cansado)); r.mood = sl > 0.3 ? 'shock' : t >= EV.cero2 ? 'unsure' : t >= EV.cuantos ? 'hurt' : 'numb';
  } else if (set === 'track') {
    // de perfil: arranca arrastrando tres bolsas de basura; las suelta en «sedentarismo»; atraviesa las píldoras; salta el sofá; sprint dorado
    z = 0; r.pull = 0.08;
    if (t < EV.steps.run[0] - 0.1) { x = RUN_X0; p = breathe(PS.crouchRun, t, 0.3); y = supportDepth(p) + 0.02; plant(x, 0, z, -0.3, 0.25); r.mood = 'fierce'; }
    else if (t < JUMP0()) { const o = runActor(r, RP1.plan, t, PS.runE, t < CUT_T() ? 40 : 62); x = o.x; y = o.y; p = o.p; p.lean = t < CUT_T() ? 24 : 16; r.mood = t < CUT_T() ? 'hurt' : 'fierce'; }
    else if (t < JUMP1()) {
      const u = prog(t, JUMP0(), JUMP1()), a = hipOf(RP1.plan, JUMP0());
      x = lerp(a.x, LAND_X + 0.04, u); y = lerp(a.y, 0.86, u) + 0.95 * Math.sin(Math.PI * u);
      p = mix(PS.runE, PS.hurdle, smooth(clamp(u * 3)) * (1 - smooth(prog(u, 0.75, 1)))); r.mood = 'fierce';
    } else if (t < EV.steps.run2[0] - 0.02) { const u = prog(t, JUMP1(), EV.steps.run2[0]); x = LAND_X + 0.04; p = mix(PS.land, PS.runE, smooth(u)); y = supportDepth(p) + 0.02; plant(x, 0, z, -0.16, 0.2); r.mood = 'fierce'; }
    else { const o = runActor(r, RP2.plan, t, PS.runE, 70); x = o.x; y = o.y; p = o.p; p.lean = 18; r.mood = t >= EV.fabrica ? 'proud' : 'fierce'; }
    r.fire = smooth(prog(t, EV.fabrica - 0.1, EV.fabrica + 0.4)) * 0.6;
  } else if (set === 'dawn') {
    // la cara recibe el sol (la batería sube a OVERDRIVE); trota de perfil por el malecón; brazos arriba en el golpe final
    z = 0;
    if (t < EV.steps.jog[0] - 0.08) { x = DAWN_X; p = breathe(PS.sunFace, t, 0.5); p.head = lerp(8, -16, smooth(prog(t, T.DAWN, EV.dias + 0.6))); y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = t >= EV.reconocer ? 'proud' : 'serene'; }
    else {
      const o = runActor(r, JG.plan, t, { ...PS.runE, lean: 10 }, 44); x = o.x; y = o.y; p = o.p; r.mood = 'proud';
      if (t >= EV.final - 0.15) { const u = smooth(prog(t, EV.final - 0.15, EV.final + 0.2)); p = mix(p, breathe(PS.victory, t, 0.6), u); }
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

// ------------------------------------------------------------------ objetos 2D: la lata de refresco en la mano, gotas de sudor frío
function can2D(J, ppm) {
  const h = J.ha_r, w = 0.07 * ppm, hh = 0.12 * ppm;
  ctx.save(); ctx.translate(h[0] + 0.01 * ppm * J.f, h[1] - hh * 0.2); ctx.rotate(-0.15 * J.f);
  ctx.fillStyle = '#FF1E27'; ctx.strokeStyle = '#08090C'; ctx.lineWidth = Math.max(2, ppm * 0.007); rrect(ctx, -w / 2, -hh / 2, w, hh, w * 0.18); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#B8FF00'; ctx.fillRect(-w / 2 + 2, -hh * 0.08, w - 4, hh * 0.16);
  ctx.fillStyle = '#c8ccd0'; ctx.fillRect(-w / 2 + 2, -hh / 2 + 1, w - 4, hh * 0.1);
  ctx.restore();
}
function sweat2D(J, ppm, a, t) {
  if (a <= 0.02) return;
  ctx.save(); ctx.globalAlpha *= a;
  for (let k = 0; k < 3; k++) { const ph = (t * 0.9 + k * 0.37) % 1, x = J.head[0] + (k - 1) * J.hr * 0.7 * J.f, y = J.head[1] - J.hr * 0.6 + ph * J.hr * 1.6; ctx.fillStyle = '#8ae8ff'; ctx.strokeStyle = '#08090C'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - ppm * 0.03); ctx.quadraticCurveTo(x + ppm * 0.016, y, x, y + ppm * 0.012); ctx.quadraticCurveTo(x - ppm * 0.016, y, x, y - ppm * 0.03); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}

// ------------------------------------------------------------------ el mundo: el foco y la tele de la sala, los cafés y el reloj de la oficina, la lámpara y el LED del interrogatorio,
// los focos y el marcador de la pista, las bolsas, las píldoras, el mar y las gaviotas
function ledWrite(L, txt, rgb, size = 120) { if (L.last === txt) return; const g = L.g; g.fillStyle = '#0a0606'; g.fillRect(0, 0, L.c.width, L.c.height); g.fillStyle = `rgb(${rgb})`; g.font = `900 ${size}px ${W_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = `rgb(${rgb})`; g.shadowBlur = 24; g.fillText(txt, L.c.width / 2, L.c.height / 2); g.shadowBlur = 0; L.t.needsUpdate = true; L.last = txt; }
function updateWorld(t, set) {
  ROOM_G.visible = set === 'room'; OFFICE_G.visible = set === 'office'; INT_G.visible = set === 'interro'; TRACK_G.visible = set === 'track'; DAWN_G.visible = set === 'dawn';
  tkKey.visible = set === 'track'; dwSun.visible = set === 'dawn';
  if (ROOM_G.visible) {
    const red = Math.floor(t * 1.6) % 2 === 1 || (t >= EV.mira && t < EV.mirate);
    ROOM_SPOT.material.color.set(red ? '#FF1E27' : '#B8FF00'); ROOM_SPOT.material.opacity = 0.11 + 0.04 * Math.sin(t * 23);
    ROOM_TV.material.color.setScalar(0.8 + 0.2 * Math.sin(t * 13) * Math.sin(t * 7));
  }
  if (OFFICE_G.visible) {
    CUPS.forEach((g, k) => { const tl = EV.tres + 0.1 + 0.32 * k, u = prog(t, tl - 0.3, tl), h = g.userData.home; g.visible = t >= tl - 0.3; if (!g.visible) return; g.position.set(h.x, h.y + 1.6 * (1 - easeIn(u)) - (u >= 1 ? 0.012 * Math.exp(-(t - tl) / 0.05) * Math.sin((t - tl) * 60) : 0), h.z); g.rotation.y = 0.5 * k; const st = STEAMS[k]; st.position.set(h.x, h.y + 0.2 + 0.05 * Math.sin(t * 3 + k), h.z); st.material.opacity = u >= 1 ? 0.25 + 0.1 * Math.sin(t * 5 + k) : 0; });
    const sp = 0.5 + 6 * smooth(prog(t, EV.ocho, EV.sol)); OFF_CLOCK.userData.m.rotation.z = -(t - T.OFFICE) * sp; OFF_CLOCK.userData.h.rotation.z = -(t - T.OFFICE) * sp / 12 - 1.2;
  }
  if (INT_G.visible) {
    const sw = t >= EV.rapido ? 0.22 * Math.exp(-(t - EV.rapido) / 2.6) * Math.sin((t - EV.rapido) * 3.1) : 0.02 * Math.sin(t * 0.8);
    LAMP.rotation.z = sw; LAMP.rotation.x = 0.4 * sw;
    LAMP.userData.bulb.material.color.set(t >= EV.sil[0] ? '#3a3020' : Math.sin(t * 37) > 0.96 ? '#a89870' : '#fff2c8');
    const txt = t < EV.cero2 ? 'VASOS DE AGUA HOY: ??' : t < EV.uno ? 'VASOS DE AGUA HOY: 0' : t < EV.sil[0] ? 'VASOS DE AGUA HOY: ¿1?' : 'VASOS DE AGUA HOY: 0';
    ledWrite(VASOS_LED, txt, t >= EV.cero2 ? '255,30,39' : '255,183,3', 88);
  }
  if (TRACK_G.visible) {
    FLOODS.forEach((f, k) => { const on = t >= EV.fabrica - 0.05 + 0.22 * k ? 1 : 0; f.g.forEach((s) => { s.material.opacity = 0.9 * on; }); f.cone.material.opacity = 0.05 * on; });
    const pc = t < EV.fabrica ? Math.round(8 + 50 * smooth(prog(t, EV.steps.run[0], EV.fabrica - 0.1))) : 100;
    ledWrite(TRACK_LED, `ENERGÍA ${pc}%`, pc >= 100 ? '184,255,0' : pc < 30 ? '255,30,39' : '255,183,3', 150);
    const hx = trackHipX(t), tc = CUT_T();
    BAGS.forEach((g, k) => {
      const d = g.userData; let bx;
      if (t < tc) bx = hx - d.lag; else { const xc = trackHipX(tc) - d.lag, dt = t - tc; bx = xc + 4.0 * 0.35 * (1 - Math.exp(-dt / 0.35)); }
      const roll = t < tc ? 0.15 * Math.sin(t * 17 + k) : Math.min(1.4, (t - tc) * 3) * (k % 2 ? 1 : -1);
      g.position.set(bx, 0.02 + (t < tc ? 0.04 * Math.abs(Math.sin(t * 10 + k)) : 0), d.z); g.rotation.set(0, 0, roll);
      d.rope.visible = t < tc;
      if (d.rope.visible) { const p = d.rope.geometry.attributes.position.array; p[0] = hx; p[1] = 0.95; p[2] = 0.0; p[3] = bx + 0.2; p[4] = 0.4; p[5] = d.z; d.rope.geometry.attributes.position.needsUpdate = true; }
    });
    PILLS.forEach((g, k) => { const tp = PILL_T()[k], P = PILL_P[k]; g.visible = t < tp + 0.12; if (!g.visible) return; const b = prog(t, tp, tp + 0.12); g.position.set(P.x, P.y + 0.08 * Math.sin(t * 3 + k), P.z); g.rotation.set(0.3 * Math.sin(t + k), t * 0.8 + k, 0.4 * Math.sin(t * 1.3 + k)); g.scale.setScalar(1 + 1.2 * b); g.children.forEach((c) => { if (c.material) { c.material.transparent = true; c.material.opacity = 1 - b; } }); });
  }
  if (DAWN_G.visible) {
    GULLS.forEach((s) => { const d = s.userData, ph = (t * 0.05 * d.sp + d.a) % 1; s.position.set(DAWN_X - 20 + ph * 50, d.y + 0.4 * Math.sin(t * 2 + d.a), d.z); s.scale.set(0.9, 0.36 * (0.6 + 0.4 * Math.abs(Math.sin(t * 6 + d.a))), 1); });
  }
}
function postActor(t, set, A, J) { HAND.ok = false; if (J) { const h = J.world(J.ha_r); HAND.x = h.x; HAND.y = h.y; HAND.z = h.z; HAND.ok = true; } }
function drawMockers(t, fr, set) { PL[1].m.visible = false; PL[3].m.visible = false; PL[4].m.visible = false; PLW.m.visible = false; return []; }
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim según el decorado; venas kintsugi lima y oro desde la pista
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#08090C' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'room' ? rimC('rgba(184,255,0,0.95)', 1, 1.6) : set === 'office' ? rimC('rgba(200,255,216,0.8)', 1, 1.6) : set === 'interro' ? rimC('rgba(0,212,255,0.9)', 1, -1.6)
    : set === 'track' ? rimC(g > 0.5 ? 'rgba(184,255,0,1)' : 'rgba(255,30,39,0.95)', 1, -1.6) : rimC('rgba(255,183,3,1)', 1, 1.6);
  const fc = face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) });
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(184,255,0,${0.2 + 0.45 * g})` : 'rgba(0,212,255,0.14)', rim, face: (J, k, f) => { fc(J, k, f); if (A.sweat > 0) sweat2D(J, k / MPU, A.sweat, t); if (A.can) can2D(J, k / MPU); } };
}
// ------------------------------------------------------------------ cielo: bóveda y taller cerrados; la azotea de noche con estrellas; la calle al amanecer turquesa→dorado
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const rise = smooth(prog(t, T.DAWN, T.END));
  const stops = set === 'track' ? [[0, '#02040c'], [0.4, '#06102a'], [0.5, '#0c1a3a'], [0.56, '#04060c'], [1, '#020306']]
    : set === 'dawn' ? [[0, lerpC('#2a3a7a', '#4a6aa0', rise)], [0.36, lerpC('#c86a6a', '#f0a070', rise)], [0.47, lerpC('#ffa050', '#ffc870', rise)], [0.52, '#ffe8b0'], [0.56, '#c88a50'], [1, '#3a2a20']]
    : [[0, '#05060a'], [0.5, '#0a0c12'], [1, '#05060a']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = set === 'dawn'; if (SUN.visible) { SUN.position.set(DAWN_X + 34, 3 + 5 * rise, -140); SUN.scale.setScalar(46); SUN.lookAt(camera.position); }
  CLOUDS.forEach((m) => { m.visible = false; });
  MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = set === 'track';
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: los bolsillos, el candado, la pantalla del teléfono y el martillo sobre la llave)
const SHOTS = [
  [0, 'rWide'], [1.96, 'rFace'], [4.38, 'rJunk'], [6.36, 'rLook'], [T.DAY, 'flat'],
  [T.OFFICE, 'oWide'], [14.84, 'oBlind'], [16.36, 'oCups'], [T.CLOCK, 'flat'],
  [T.INT, 'iWide'], [25.6, 'iHero'], [29.45, 'iGlass'], [31.0, 'iXcu'], [T.EXACTO, 'flat'],
  [T.TRACK, 'tStart'], [42.1, 'tLow'], [43.95, 'tPills'], [46.4, 'tSofa'], [49.3, 'tSprint'], [51.6, 'tFlood'], [T.PROTO, 'flat'],
  [T.DAWN, 'dXcu'], [66.9, 'dJog'], [69.85, 'dWide'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b), hp = A.hip;
  switch (sh.key) {
    case 'rWide': { const e = easeOut(u(0, 1.96)); return { tx: ROOM_X + 0.6, ty: 1.3, tz: -1.0, d: lerp(6.6, 5.6, e), yaw: lerp(-0.16, -0.08, e), el: 0.1 }; }
    case 'rFace': return { tx: ARM_X - 0.22, ty: 1.02, tz: 0, d: lerp(1.75, 1.55, u(1.96, 4.38)), yaw: 0.28, el: 0.04 };
    case 'rJunk': return { tx: ROOM_X + 0.35, ty: 0.9, tz: -0.5, d: lerp(3.0, 2.7, u(4.38, 6.36)), yaw: 0.3, el: 0.16 };
    case 'rLook': return { tx: ROOM_X + 0.05, ty: 1.15, tz: -0.5, d: lerp(4.0, 3.5, u(6.36, T.DAY)), yaw: 0.04, el: 0.06 };
    case 'oWide': return { tx: OFFICE_X + 0.6, ty: 1.15, tz: -0.6, d: lerp(4.4, 3.9, u(T.OFFICE, 14.84)), yaw: 0.22, el: 0.12 };
    case 'oBlind': return { tx: OFFICE_X + 0.7, ty: 1.55, tz: -1.1, d: lerp(3.6, 3.3, u(14.84, 16.36)), yaw: -0.24, el: 0.02 };
    case 'oCups': return { tx: OD_X0 + 0.12, ty: OD_TOP + 0.36, tz: -0.4, d: lerp(2.75, 2.5, u(16.36, T.CLOCK)), yaw: 0.2, el: 0.18 };
    case 'iWide': return { tx: INT_X + 0.6, ty: 1.4, tz: -1.0, d: lerp(5.4, 4.8, u(T.INT, 25.6)), yaw: 0.12, el: 0.12 };
    case 'iHero': return { tx: INT_X + 0.45, ty: 1.05, tz: -0.3, d: lerp(2.6, 2.2, u(25.6, 29.45)), yaw: 0.36, el: 0.06 };
    case 'iGlass': return { tx: GLASS_X - 0.55, ty: IT_TOP + 0.3, tz: -0.25, d: lerp(1.7, 1.5, u(29.45, 31.0)), yaw: 0.6, el: 0.1 };
    case 'iXcu': return { tx: GLASS_X, ty: IT_TOP + 0.075, tz: GLASS_Z, d: lerp(0.72, 0.6, u(31.0, T.EXACTO)), yaw: 0.95, el: 0.12 };
    case 'tStart': return { tx: hp.x + 0.9, ty: 1.1, tz: -0.3, d: 4.6, yaw: 0.06, el: 0.08 };
    case 'tLow': return { tx: hp.x - 0.4, ty: 0.75, tz: 0, d: 3.8, yaw: 0.22, el: 0.03 };
    case 'tPills': return { tx: hp.x + 0.9, ty: 1.3, tz: 0, d: 3.8, yaw: 0.1, el: 0.04 };
    case 'tSofa': return { tx: hp.x + 0.35, ty: 1.45, tz: -0.3, d: 6.4, yaw: 0.04, el: 0.06 };
    case 'tSprint': return { tx: hp.x + 0.8, ty: 1.2, tz: -0.2, d: 3.4, yaw: 0.15, el: 0.0 };
    case 'tFlood': { const e = easeOut(u(51.6, T.PROTO)); return { tx: hp.x + 1.3, ty: lerp(1.5, 2.3, e), tz: -2.0, d: lerp(6.2, 8.2, e), yaw: 0.12, el: 0.05 }; }
    case 'dXcu': return { tx: hp.x + 0.02, ty: hp.y + 0.72, tz: 0, d: lerp(1.0, 0.88, u(T.DAWN, 66.9)), yaw: 0.5, el: 0.02 };
    case 'dJog': return { tx: hp.x + 0.8, ty: 1.5, tz: -0.3, d: 5.0, yaw: 0.05, el: 0.05 };
    case 'dWide': { const e = easeOut(u(69.85, T.END)); return { tx: hp.x + 0.5, ty: 2.0, tz: -1.5, d: lerp(7.0, 8.2, e), yaw: 0.1, el: 0.05 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) {
  let a = 0.03 * pulseOn(t, EV.rapido, 0.4) + 0.012 * pulseOn(t, EV.cero2 + 0.35, 0.25) + 0.012 * pulseOn(t, EV.uno + 0.35, 0.25) + 0.02 * pulseOn(t, CUT_T(), 0.3)
    + 0.04 * pulseOn(t, JUMP1(), 0.35) + 0.04 * pulseOn(t, EV.fabrica, 0.5) + 0.05 * pulseOn(t, EV.final, 0.4);
  if (t >= T.TRACK && t < T.PROTO) a += 0.006;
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
  heroL.color.set('#c8ff60'); heroL.intensity = 0.3 + 2.2 * g;
  for (const L of [rmKey, rmTV, rmLamp, rmWin, ofKey, ofScr, ofFill, itKey, itRim, itRed, tkKey, tkHero, tkRed, dwSun, dwKey, dwFill]) L.intensity = 0;
  if (set === 'room') {
    const red = ROOM_SPOT.material.color.r > 0.9 && ROOM_SPOT.material.color.g < 0.5;
    rmKey.color.set(red ? '#FF1E27' : '#B8FF00'); rmKey.intensity = 22; rmTV.intensity = 5 + 1.5 * Math.sin(t * 13); rmLamp.intensity = 3; rmWin.intensity = 2; keyL.intensity = 0.15; moonL.intensity = 0.05; hemi.color.set('#3a4a4a'); hemi.intensity = 0.28; F('#0a0c0c', 0.03);
  } else if (set === 'office') {
    const fl = Math.sin(t * 29) > 0.97 ? 0.7 : 1;
    ofKey.intensity = 14 * fl; ofScr.intensity = 2; ofFill.intensity = 6 * fl; keyL.intensity = 0.4; hemi.color.set('#8a98a8'); hemi.intensity = 0.7 * fl; moonL.intensity = 0.1; F('#1a1e22', 0.02);
  } else if (set === 'interro') {
    const off = t >= EV.sil[0] ? 0.22 : 1;
    itKey.intensity = 26 * off; itRim.intensity = 5; itRed.intensity = 1.5 + 2 * (Math.sin(t * 3) > 0 ? 1 : 0); keyL.intensity = 0.15 * off; hemi.color.set('#3a4a40'); hemi.intensity = 0.42 * off + 0.06; moonL.intensity = 0.05; F('#060806', 0.02);
  } else if (set === 'track') {
    const on = smooth(prog(t, EV.fabrica - 0.05, EV.fabrica + 0.9));
    tkKey.intensity = 0.4 + 2.4 * on; tkHero.position.set(A.hip.x + 0.4, 1.5, 1.0); tkHero.intensity = 2 + 8 * g; tkRed.position.set(A.hip.x - 2, 2.5, -2.5); tkRed.intensity = 6 * (1 - on);
    moonL.intensity = 0.45; moonL.color.set('#8aa8e8'); keyL.intensity = 0.3 + 0.5 * on; hemi.color.set(on > 0.5 ? '#6a8aa8' : '#2a3a6a'); hemi.intensity = 0.4 + 0.3 * on; F('#04060e', 0.008);
  } else if (set === 'dawn') {
    const rise = smooth(prog(t, T.DAWN, T.END));
    dwSun.intensity = 2.2 + 1.2 * rise; dwKey.intensity = 10 + 4 * rise; dwFill.intensity = 3; keyL.intensity = 0.7; keyL.color.set('#ffe0b0'); hemi.color.set(lerpC('#8a7aa0', '#f0c090', rise)); hemi.groundColor.set('#3a2a1a'); hemi.intensity = 0.7; moonL.intensity = 0.0; F(lerpC('#6a4a5a', '#c89070', rise), 0.006);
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
    if (set === 'room') { const ph = (t * 0.02 + s.a) % 1; mistPts.set(i, ROOM_X - 5 + ph * 10, 0.3 + s.b * 3, -1.5 - s.c * 2, [0.5, 0.6, 0.4], 0.06, 2 + 2 * s.d); }
    else if (set === 'track') { const ph = (t * 0.02 + s.a) % 1; mistPts.set(i, A.hip.x - 14 + ph * 30, 0.3 + s.b * 4, -4 - s.c * 10, [0.6, 0.7, 1], 0.06 + 0.05 * smooth(prog(t, EV.fabrica, EV.fabrica + 1)), 4 + 4 * s.d); }
    else if (set === 'dawn') { const ph = (t * 0.02 + s.a) % 1; mistPts.set(i, DAWN_X - 12 + ph * 30, 0.2 + s.b * 3, -5 - s.c * 14, [1, 0.8, 0.6], 0.08, 4 + 4 * s.d); }
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'room') { const ph = (t * (0.02 + 0.02 * s.e) + s.a) % 1, rr = 0.8 * Math.sqrt(s.b); o = [ARM_X + 0.1 + rr * Math.cos(s.c * 7), 0.3 + ph * 3, -0.15 + rr * Math.sin(s.c * 7), ROOM_SPOT.material.color.g > 0.5 ? [0.8, 1, 0.4] : [1, 0.4, 0.4], 0.45 * Math.sin(Math.PI * ph), 0.004 + 0.005 * s.e]; }
    else if (set === 'office') { const ph = (t * (0.02 + 0.02 * s.e) + s.a) % 1; o = [OFFICE_X - 3 + s.b * 6, 2.8 - ph * 2.6, -2 + s.c * 2, [0.9, 0.95, 1], 0.25 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e]; }
    else if (set === 'interro') {
      if (t >= EV.sil[0] - 0.4) { const ph = (t * (0.03 + 0.03 * s.e) + s.a) % 1, rr = 0.034 * Math.sqrt(s.b); o = [GLASS_X + rr * Math.cos(s.c * 7), IT_TOP + 0.016 + 0.1 * ph, GLASS_Z + rr * Math.sin(s.c * 7), [0.85, 0.8, 0.7], 0.7 * Math.sin(Math.PI * ph), 0.0006 + 0.0008 * s.e]; }
      else { const ph = (t * (0.02 + 0.02 * s.e) + s.a) % 1, rr = 0.9 * Math.sqrt(s.b); o = [INT_X + 1.1 + rr * Math.cos(s.c * 7), 0.2 + ph * 1.6, -0.6 + rr * Math.sin(s.c * 7), [1, 0.95, 0.8], 0.35 * Math.sin(Math.PI * ph), 0.003 + 0.004 * s.e]; }
    }
    else if (set === 'dawn') { if (t >= EV.final) { const dt = t - EV.final, y = 5.5 - (1.2 + 1.2 * s.a) * dt; if (y > 0) o = [A.hip.x - 4 + s.b * 8, y, -3 + s.c * 4, i % 3 === 0 ? [0, 0.83, 1] : i % 3 === 1 ? [0.72, 1, 0] : [1, 0.72, 0.01], 0.9, 0.012 + 0.01 * s.e]; } else { const ph = (t * (0.05 + 0.05 * s.e) + s.a) % 1; o = [A.hip.x - 4 + s.b * 8, ph * 3.5, -3 + s.c * 4, [1, 0.85, 0.4], 0.35 * Math.sin(Math.PI * ph), 0.004 + 0.005 * s.e]; } }
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const bursts = [];
  if (set === 'track') {
    PILL_T().forEach((tp, k) => { if (t >= tp && t < tp + 0.7) bursts.push([tp, PILL_P[k].clone(), 0.9, [1, 0.5, 0.75], [1, 1, 1]]); });
    if (t >= CUT_T() && t < CUT_T() + 0.7) bursts.push([CUT_T(), V3(trackHipX(CUT_T()) - 1.5, 0.15, -0.1), 0.6, [0.6, 0.6, 0.6], [0.9, 0.9, 0.8]]);
    if (t >= JUMP1() && t < JUMP1() + 0.7) bursts.push([JUMP1(), V3(LAND_X, 0.05, 0.1), 0.8, [0.72, 1, 0], [1, 0.72, 0.01]]);
    if (t >= EV.fabrica && t < EV.fabrica + 1.2) bursts.push([EV.fabrica, chest.clone(), 2.4, [0.72, 1, 0], [1, 0.72, 0.01]]);
  }
  if (set === 'dawn' && t >= EV.dias + 2.2 && t < EV.dias + 3.2) bursts.push([EV.dias + 2.2, chest.clone().add(V3(0, 0.5, 0)), 1.2, [0.72, 1, 0], [1, 0.72, 0.01]]);
  if (set === 'dawn' && t >= EV.final) bursts.push([EV.final, chest.clone(), 3.0, [0.72, 1, 0], [0, 0.83, 1]]);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.1 + s.c * 1.4;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > -0.05) o = [x, y, zz, i % 2 ? b[3] : b[4], 1.2 * (1 - dt / (0.4 + 0.8 * s.d)), (b[2] < 1 ? 0.004 : 0.008) + 0.012 * s.e];
    } else if (i >= 300 && i < 420 && kin(t) > 0.02 && A.alpha > 0 && !FLAT[set]) {
      const g = kin(t), ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
      const back = set === 'track' ? -0.6 * ph : 0;
      o = [chest.x + Math.cos(a2) * (0.1 + 0.4 * ph) + back, chest.y - 0.3 + s.c * 0.7 + ph * 0.6, chest.z + 0.1 + Math.sin(a2) * 0.15, i % 3 ? [0.72, 1, 0] : [1, 0.72, 0.01], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
    }
    if (!o) goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else goldPts.set(i, ...o);
  }
  goldPts.done();
  for (let i = 0; i < STAR_N; i++) { const s = STS[i]; if (set === 'track') starPts.set(i, A.hip.x - 60 + s.a * 120, 20 + s.b * 22, -70 - s.c * 10, [0.85, 0.95, 1], 0.4 + 0.3 * Math.sin(t * 3 + i), 0.04 + 0.05 * s.d); else starPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); }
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
// iconos 2D del día normal: el celular que te despierta, el vaso vacío, la dona con azúcar, la taza de café, la batería
function phoneIcon(cx, cy, s, t, t0) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = PK.coal; rrect(ctx, -190, -350, 380, 700, 54); ctx.fill();
  const g = ctx.createLinearGradient(0, -320, 0, 320); g.addColorStop(0, '#1a2a6a'); g.addColorStop(1, '#0a0a2a'); ctx.fillStyle = g; rrect(ctx, -165, -320, 330, 640, 36); ctx.fill();
  txtC('6:00', 0, -220, 120, PK.cream, 800, '-2px');
  const n = Math.min(6, Math.floor((t - t0) / 0.22) + 1);
  for (let k = 0; k < n; k++) { const y = -90 + k * 70, e = easeOut(prog(t, t0 + k * 0.22, t0 + k * 0.22 + 0.12)); ctx.save(); ctx.globalAlpha = e; ctx.translate(0, -20 * (1 - e)); ctx.fillStyle = 'rgba(245,240,232,0.92)'; rrect(ctx, -145, y - 28, 290, 56, 14); ctx.fill(); ctx.fillStyle = [PK.red, PK.lime, PK.blue][k % 3]; ctx.beginPath(); ctx.arc(-112, y, 16, 0, 7); ctx.fill(); ctx.fillStyle = PK.coal; ctx.fillRect(-82, y - 12, 160 - 20 * (k % 3), 9); ctx.fillRect(-82, y + 4, 110, 7); ctx.restore(); }
  ctx.shadowColor = PK.blue; ctx.shadowBlur = 60; ctx.strokeStyle = PK.blue; ctx.lineWidth = 6; rrect(ctx, -190, -350, 380, 700, 54); ctx.stroke(); ctx.shadowBlur = 0;
  ctx.restore();
}
function glassIcon(cx, cy, s, fill, c = PK.cream) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.lineJoin = 'round';
  if (fill > 0) { ctx.save(); ctx.beginPath(); ctx.moveTo(-150, -230); ctx.lineTo(150, -230); ctx.lineTo(115, 240); ctx.lineTo(-115, 240); ctx.closePath(); ctx.clip(); ctx.fillStyle = PK.blue; ctx.fillRect(-160, 240 - 470 * fill, 320, 470 * fill); ctx.restore(); }
  ctx.strokeStyle = c; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(-150, -230); ctx.lineTo(-115, 240); ctx.lineTo(115, 240); ctx.lineTo(150, -230); ctx.stroke();
  ctx.restore();
}
function donutIcon(cx, cy, s, t) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = '#c88a4a'; ctx.beginPath(); ctx.arc(0, 0, 230, 0, 7); ctx.arc(0, 0, 70, 0, 7, true); ctx.fill('evenodd');
  ctx.fillStyle = '#ff7ac0'; ctx.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * Math.PI * 2, r = 200 + 18 * Math.sin(k * 2.7); k ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.arc(0, 0, 92, 0, 7, true); ctx.fill('evenodd');
  const r = mulberry32(5); for (let k = 0; k < 46; k++) { const a = r() * 7, d = 110 + r() * 80; ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d); ctx.rotate(r() * 3); ctx.fillStyle = [PK.lime, PK.blue, PK.cream, PK.gold][k % 4]; ctx.fillRect(-14, -5, 28, 10); ctx.restore(); }
  ctx.strokeStyle = PK.coal; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, 0, 230, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 70, 0, 7); ctx.stroke();
  ctx.restore();
}
function cupIcon(cx, cy, s, c = PK.cream) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.fillStyle = c; ctx.strokeStyle = PK.coal; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(-70, -80); ctx.lineTo(70, -80); ctx.lineTo(55, 80); ctx.lineTo(-55, 80); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(80, -10, 34, -1.3, 1.3); ctx.stroke(); ctx.fillStyle = '#3a2010'; ctx.fillRect(-62, -78, 124, 18);
  ctx.restore();
}
function batteryIcon(cx, cy, s, pct, label, c) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(8,9,12,0.85)'; rrect(ctx, -150, -60, 300, 120, 18); ctx.fill();
  ctx.strokeStyle = c; ctx.lineWidth = 10; rrect(ctx, -130, -42, 240, 84, 12); ctx.stroke(); ctx.fillStyle = c; ctx.fillRect(114, -18, 16, 36);
  ctx.fillRect(-120, -32, 220 * clamp(pct / 100), 64);
  ctx.font = `900 54px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = pct > 45 ? PK.coal : PK.cream; ctx.fillText(label, -10, 4);
  ctx.restore();
}
function sunIcon(cx, cy, s, t) { ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.rotate(t * 0.6); ctx.fillStyle = PK.gold; for (let k = 0; k < 12; k++) { ctx.rotate(Math.PI / 6); ctx.fillRect(60, -9, 44, 18); } ctx.beginPath(); ctx.arc(0, 0, 52, 0, 7); ctx.fill(); ctx.restore(); }
function dropIcon(cx, cy, s, c) { ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, -60); ctx.quadraticCurveTo(48, 10, 0, 40); ctx.quadraticCurveTo(-48, 10, 0, -60); ctx.fill(); ctx.restore(); }
const BIG = (txt, x, y, size, c, sh, t0, t, rot = -0.03, maxW = 860) => { if (t < t0) return; const e = 1 + 0.9 * (1 - easeOut(prog(t, t0, t0 + 0.12))); ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(rot); ctx.font = `900 ${size}px ${SANS}`; ctx.letterSpacing = '-6px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s = Math.min(1, maxW / ctx.measureText(txt).width); ctx.scale(s, s); if (sh) { ctx.fillStyle = sh; ctx.fillText(txt, 12, 12); } ctx.fillStyle = c; ctx.fillText(txt, 0, 0); ctx.letterSpacing = '0px'; ctx.restore(); };
const flipIn = (t, t0) => { const e = easeOut(prog(t, t0, t0 + 0.14)); return { s: 0.7 + 0.3 * e, r: 0.25 * (1 - e) }; };

function poster(t, set, fr) {
  const pk = (q, tau) => pulse(t, q, tau);
  const shk = set === 'engine' ? 4 + 30 * Math.max(pk(T.ENGINE, 0.4), pk(EV.basurero, 0.3), pk(EV.ferrari, 0.4)) : set === 'exacto' ? 20 * pk(EV.exacto, 0.3) : set === 'day' ? 2 + 18 * Math.max(pk(EV.celular, 0.2), pk(EV.cero, 0.2), pk(EV.azucar, 0.2)) : 2 + 14 * Math.max(pk(EV.dos, 0.25), pk(EV.diez, 0.25), pk(EV.veinte, 0.25), pk(EV.excusas, 0.3));
  ctx.save(); ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'day') {
    // el día normal en tres tarjetas de corte seco: CELULAR (crema), 0 AGUA (rojo), AZÚCAR (crema)
    const k = t < EV.cero - 0.04 ? 0 : t < EV.azucar - 0.04 ? 1 : 2, t0 = [T.DAY, EV.cero - 0.04, EV.azucar - 0.04][k], f = flipIn(t, t0);
    fullBg(k === 1 ? PK.red : PK.cream);
    ctx.save(); ctx.globalAlpha = 0.06; ctx.translate(540, 960); ctx.rotate(-0.12); const bgW = ['CELULAR', 'CERO AGUA', 'AZÚCAR'][k]; for (let q = -9; q <= 9; q++) txtC(`${bgW} · ${bgW}`, ((q * 300 + t * 50) % 600) - 300, q * 130, 96, PK.coal); ctx.restore();
    ctx.save(); ctx.translate(540, 820); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -820);
    if (k === 0) {
      phoneIcon(540, 800, 0.95, t, T.DAY + 0.2);
      // el ojo que apenas se abre
      const o = smooth(prog(t, EV.abres || EV.celular + 0.9, (EV.abres || EV.celular + 0.9) + 0.4));
      ctx.save(); ctx.translate(540, 300); ctx.fillStyle = PK.cream; ctx.strokeStyle = PK.coal; ctx.lineWidth = 12; ctx.beginPath(); ctx.ellipse(0, 0, 150, 70 * (0.12 + 0.88 * o), 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.ellipse(0, 0, 50, 50 * (0.12 + 0.88 * o), 0, 0, 7); ctx.fill(); ctx.restore();
    } else if (k === 1) {
      glassIcon(540, 760, 1.25, 0, PK.cream); txtC('0', 540, 800, 400, PK.cream, 900, '-10px');
      if (t >= EV.agua + 0.1) { const e = 1 + 0.8 * (1 - easeOut(prog(t, EV.agua + 0.1, EV.agua + 0.22))); stampMark(540, 1170, 1.3 * e, -0.1, 1, '0 ML', PK.coal, true); }
    } else {
      donutIcon(540, 760, 1.25, t);
      for (let q = 0; q < 6; q++) { const u = prog(t, EV.azucar + 0.1 + q * 0.1, EV.azucar + 0.4 + q * 0.1); if (u <= 0) continue; const x = 540 + (q - 2.5) * 34 * (1 - u), y = 230 + 530 * easeIn(u); ctx.save(); ctx.globalAlpha = 1 - prog(u, 0.82, 1); ctx.translate(x, y); ctx.rotate(q * 0.9 + 4 * u); ctx.lineWidth = 5; ctx.strokeStyle = PK.coal; ctx.fillStyle = '#ffffff'; ctx.fillRect(-26, -26, 52, 52); ctx.fillStyle = '#d8d2c4'; ctx.fillRect(-26, 8, 52, 18); ctx.fillStyle = '#ece6da'; ctx.fillRect(8, -26, 18, 52); ctx.strokeRect(-26, -26, 52, 52); ctx.restore(); }
      if (t >= EV.manana) { const e = 1 + 0.8 * (1 - easeOut(prog(t, EV.manana, EV.manana + 0.12))); stampMark(760, 1120, 1.2 * e, 0.12, 1, '+40 g', PK.red, true); }
    }
    ctx.restore();
    RESERVED.push([100, 200, 980, 1300]);
  } else if (set === 'clock') {
    // las 15:00: reloj limpio (x 130..950) y la batería del cuerpo en rojo; la queja en serif
    fullBg(PK.cream);
    ctx.save(); ctx.globalAlpha = 0.05; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('15:00 · 15:00 · 15:00', ((q * 280 + t * 40) % 560) - 280, q * 125, 90, PK.coal); ctx.restore();
    const f = flipIn(t, T.CLOCK), cx = 540, cy = 700, R = 330;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(f.s, f.s); ctx.rotate(f.r);
    ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(0, 0, R + 34, 0, 7); ctx.fill(); ctx.fillStyle = '#fffdf6'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
    for (let k = 0; k < 60; k++) { const a = k / 60 * Math.PI * 2, big = k % 5 === 0; ctx.strokeStyle = PK.coal; ctx.lineWidth = big ? 12 : 4; ctx.beginPath(); ctx.moveTo(Math.sin(a) * (R - (big ? 50 : 24)), -Math.cos(a) * (R - (big ? 50 : 24))); ctx.lineTo(Math.sin(a) * (R - 8), -Math.cos(a) * (R - 8)); ctx.stroke(); }
    const sweep = 1 - smooth(prog(t, T.CLOCK, T.CLOCK + 0.9)), hA = Math.PI / 2 - sweep * 4, mA = -sweep * 40;
    ctx.lineCap = 'round'; ctx.strokeStyle = PK.coal; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(hA) * 190, -Math.cos(hA) * 190); ctx.stroke();
    ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(mA) * 270, -Math.cos(mA) * 270); ctx.stroke();
    ctx.strokeStyle = PK.red; ctx.lineWidth = 6; const sA = t * 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(sA) * 290, -Math.cos(sA) * 290); ctx.stroke();
    ctx.fillStyle = PK.red; ctx.beginPath(); ctx.arc(0, 0, 22, 0, 7); ctx.fill();
    ctx.restore();
    if (t >= EV.tarde - 0.05) { const e = 1 + 0.6 * (1 - easeOut(prog(t, EV.tarde - 0.05, EV.tarde + 0.1))); ctx.save(); ctx.translate(540, 1150); ctx.scale(e, e); ctx.rotate(-0.02); ctx.fillStyle = PK.coal; ctx.fillRect(-300, -95, 600, 190); txtC('15:00', 0, 6, 170, PK.red, 900, '-4px'); ctx.restore(); }
    if (t >= EV.no_se - 0.05) { const pct = Math.max(3, Math.round(12 - 9 * prog(t, EV.no_se, EV.agotado_e))); batteryIcon(790, 330, 1.0, pct, `${pct}%`, PK.red); }
    RESERVED.push([110, 200, 970, 1260]);
  } else if (set === 'exacto') {
    // negro puro: EXACTO.
    fullBg('#000000');
    BIG('EXACTO.', 540, 900, 260, PK.lime, 'rgba(184,255,0,0.18)', EV.exacto - 0.02, t, -0.04, 900);
  } else if (set === 'engine') {
    // Póster Flip #1 en rojo alarma: arriba TU CUERPO HOY (motor ahogado en humo gris y basura); abajo LO QUE LE EXIGES (pistones encendidos en lima)
    fullBg(PK.red);
    ctx.save(); ctx.globalAlpha = 0.08; for (let q = 0; q < 12; q++) txtC('MOTOR · MOTOR · MOTOR', 540 + ((q % 2) * 120), 120 + q * 160, 120, PK.coal); ctx.restore();
    const f = flipIn(t, T.ENGINE);
    ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    // panel superior
    ctx.fillStyle = PK.coal; rrect(ctx, 110, 230, 860, 560, 24); ctx.fill();
    txtC('TU CUERPO HOY', 540, 290, 58, PK.cream, 900, '4px');
    ctx.save(); ctx.translate(540, 560);
    ctx.fillStyle = '#4a4e56'; rrect(ctx, -260, -150, 520, 300, 30); ctx.fill(); ctx.fillStyle = '#2a2e36'; for (let k = 0; k < 4; k++) rrect(ctx, -230 + k * 120, -210, 100, 80, 12), ctx.fill();
    ctx.strokeStyle = '#1a1c20'; ctx.lineWidth = 12; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(-240, -110 + k * 44); ctx.lineTo(240, -110 + k * 44); ctx.stroke(); }
    // basura entrando por arriba
    if (t >= EV.basurero - 0.1) { const r = mulberry32(4); for (let k = 0; k < 10; k++) { const u = ((t - EV.basurero + k * 0.13) * 1.4) % 1; ctx.save(); ctx.translate(-200 + r() * 400, -240 + 200 * u); ctx.rotate(u * 6 + k); ctx.fillStyle = [PK.cream, PK.gold, '#ff7ac0', PK.red][k % 4]; ctx.fillRect(-20, -14, 40, 28); ctx.restore(); } }
    // humo gris que ahoga
    const sm = 0.6 + 0.4 * smooth(prog(t, T.ENGINE, EV.basurero));
    for (let k = 0; k < 14; k++) { const ph = (t * 0.5 + k * 0.071) % 1, x = -220 + (k * 37 % 440), y = -60 - 220 * ph, rr = 50 + 70 * ph; ctx.fillStyle = `rgba(140,140,148,${sm * 0.55 * (1 - ph)})`; ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill(); }
    ctx.restore();
    if (t >= EV.basurero) { const e = 1 + 0.8 * (1 - easeOut(prog(t, EV.basurero, EV.basurero + 0.12))); stampMark(540, 730, 1.15 * e, -0.06, 1, 'BASURERO', PK.red, true); }
    // panel inferior: pistones lima
    if (t >= EV.exigiendole - 0.05) {
      const e = easeOut(prog(t, EV.exigiendole - 0.05, EV.exigiendole + 0.15));
      ctx.save(); ctx.globalAlpha = e; ctx.translate(0, 80 * (1 - e));
      ctx.fillStyle = PK.coal; rrect(ctx, 110, 830, 860, 500, 24); ctx.fill();
      txtC('LO QUE LE EXIGES', 540, 890, 58, PK.lime, 900, '4px');
      const fire = smooth(prog(t, EV.ferrari - 0.1, EV.ferrari + 0.2));
      for (let k = 0; k < 4; k++) { const x = 250 + k * 194, ph = Math.sin(t * 22 + k * 1.6), y = 1130 - 60 * ph * (0.3 + 0.7 * fire); ctx.fillStyle = '#2a2e36'; ctx.fillRect(x - 70, 960, 140, 330); ctx.fillStyle = fire > 0.1 ? PK.lime : '#8a8e96'; rrect(ctx, x - 58, y - 90, 116, 90, 10); ctx.fill(); ctx.strokeStyle = '#c8ccd0'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 20 * ph, 1280); ctx.stroke(); if (fire > 0.1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y - 110, 0, x, y - 110, 120); g.addColorStop(0, `rgba(184,255,0,${0.9 * fire})`); g.addColorStop(1, 'rgba(184,255,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - 120, y - 230, 240, 240); ctx.restore(); } }
      ctx.restore();
      if (t >= EV.ferrari) { const e2 = 1 + 0.9 * (1 - easeOut(prog(t, EV.ferrari, EV.ferrari + 0.12))); stampMark(540, 1290, 1.2 * e2, 0.05, 1, 'FERRARI', PK.lime, true); }
    }
    ctx.restore();
    RESERVED.push([100, 220, 980, 1340]);
  } else if (set === 'proto') {
    // Póster Flip #2 en papel crema: PROTOCOLO DE MAÑANA en tres bloques limpios
    fullBg(PK.cream);
    ctx.save(); ctx.globalAlpha = 0.05; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('AGUA · SOL · SUDOR · AGUA · SOL', ((q * 280 + t * 60) % 560) - 280, q * 125, 86, PK.coal); ctx.restore();
    if (t >= EV.protocolo - 0.05) { const e = 1 + 0.5 * (1 - easeOut(prog(t, EV.protocolo - 0.05, EV.protocolo + 0.1))); ctx.save(); ctx.translate(540, 300); ctx.scale(e, e); ctx.rotate(-0.025); ctx.fillStyle = PK.coal; ctx.fillRect(-420, -100, 840, 200); txtC('PROTOCOLO', 0, -30, 96, PK.cream, 900, '-3px'); txtC('DE MAÑANA', 0, 56, 64, PK.lime, 900, '6px'); ctx.restore(); }
    const block = (i, t0, title, c, draw) => {
      if (t < t0 - 0.05) return; const y = 470 + i * 240, e = easeOut(prog(t, t0 - 0.05, t0 + 0.15)), x = 540 + 900 * (1 - e) * (i % 2 ? 1 : -1);
      ctx.save(); ctx.translate(x, y); ctx.rotate([-0.015, 0.012, -0.01][i]);
      ctx.fillStyle = 'rgba(8,9,12,0.2)'; ctx.fillRect(-410, 16, 830, 220); ctx.fillStyle = c; ctx.fillRect(-420, 0, 840, 220);
      ctx.fillStyle = PK.coal; ctx.fillRect(-420, 0, 200, 220); draw();
      ctx.font = `900 76px ${SANS}`; ctx.letterSpacing = '-2px'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const s = Math.min(1, 580 / ctx.measureText(title).width); ctx.save(); ctx.translate(-190, 112); ctx.scale(s, s); ctx.fillStyle = PK.coal; ctx.fillText(title, 0, 0); ctx.restore(); ctx.letterSpacing = '0px';
      ctx.restore();
    };
    block(0, EV.dos, '[ 2 VASOS AGUA ]', PK.blue, () => { const fl = smooth(prog(t, EV.dos + 0.1, EV.despertar + 0.3)); glassIcon(-360, 110, 0.28, fl, PK.cream); glassIcon(-280, 110, 0.28, smooth(prog(t, EV.dos + 0.5, EV.despertar + 0.6)), PK.cream); });
    block(1, EV.diez, '[ 10 MIN SOL ]', PK.gold, () => { sunIcon(-320, 110, 0.75, t); });
    block(2, EV.veinte, '[ 20 MIN SUDOR ]', PK.lime, () => { for (let k = 0; k < 3; k++) { const ph = (t * 1.3 + k * 0.33) % 1; dropIcon(-370 + k * 50, 60 + 110 * ph, 0.5, PK.blue); } });
    if (t >= EV.excusas) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.excusas, EV.excusas + 0.12))); stampMark(830, 445, 0.9 * e, 0.1, 1, 'SIN EXCUSAS', PK.red, true); }
    if (t >= EV.sudar + 0.15) { const e = 1 + 0.8 * (1 - easeOut(prog(t, EV.sudar + 0.15, EV.sudar + 0.3))); stampMark(760, 1235, 1.0 * e, -0.06, 1, '7 DÍAS', PK.coal, true); }
    RESERVED.push([100, 200, 980, 1330]);
  }
  ctx.restore();
}

function overlays(t, set, fr, J) {
  if (set === 'room' && J) {
    // la batería roja al 8 % sobre la cabeza, parpadeando
    const p = S(J.world([J.head[0], J.head[1] - J.hr * 3.0])), on = Math.sin(t * 9) > -0.3;
    if (p[2] < 1) { const x = clamp(p[0], 260, 820), y = clamp(p[1], 300, 1400); ctx.save(); ctx.globalAlpha = on ? 1 : 0.55; batteryIcon(x, y, 1.0, 8, '8%', PK.red); ctx.restore(); return [x - 160, y - 70, x + 160, y + 70]; }
  }
  if (set === 'office') {
    // tarjetas póster: 8 HRS ENCORVADO (crema) y 3 CAFÉS (rojo)
    const card = (txt, t0, bg, fg, cups) => { const e = 1 + 0.5 * (1 - easeOut(prog(t, t0, t0 + 0.12))); ctx.save(); ctx.translate(540, 360); ctx.scale(e, e); ctx.rotate(-0.03); ctx.fillStyle = 'rgba(8,9,12,0.35)'; ctx.fillRect(-390, -80, 800, 180); ctx.fillStyle = bg; ctx.fillRect(-400, -95, 800, 180); ctx.font = `900 96px ${SANS}`; ctx.letterSpacing = '-3px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s = Math.min(1, (cups ? 430 : 740) / ctx.measureText(txt).width); ctx.save(); ctx.translate(cups ? 150 : 0, 0); ctx.scale(s, s); ctx.fillStyle = fg; ctx.fillText(txt, 0, 4); ctx.restore(); ctx.letterSpacing = '0px'; if (cups) for (let k = 0; k < 3; k++) if (t >= t0 + 0.32 * k) cupIcon(-330 + k * 82, 0, 0.36, PK.cream); ctx.restore(); return [130, 250, 950, 470]; };
    if (t >= EV.ocho && t < EV.tres - 0.05) return card('8 HRS ENCORVADO', EV.ocho, PK.cream, PK.coal, false);
    if (t >= EV.tres - 0.05) return card('3 CAFÉS', EV.tres - 0.05, PK.red, PK.cream, true);
  }
  if (set === 'dawn' && t < FINAL_TITLE_T()) {
    // la batería sube de 8 % a OVERDRIVE y los siete días se marcan
    let R = null;
    if (t >= EV.siete - 0.05) { const n = Math.min(7, Math.floor((t - EV.siete) / 0.11) + 1); ctx.save(); ctx.translate(540, 320); for (let k = 0; k < 7; k++) { const x = -330 + k * 110; ctx.fillStyle = k < n ? PK.lime : 'rgba(8,9,12,0.7)'; ctx.fillRect(x - 46, -46, 92, 92); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(x - 46, -46, 92, 92); txtC(k < n ? '✓' : `${k + 1}`, x, 4, 60, k < n ? PK.coal : PK.cream); } ctx.restore(); R = [160, 260, 920, 380]; }
    if (t >= EV.dias) { const pct = Math.round(8 + 92 * smooth(prog(t, EV.dias + 0.1, EV.dias + 2.2))), full = pct >= 100; const e = full ? 1 + 0.3 * (1 - easeOut(prog(t, EV.dias + 2.2, EV.dias + 2.35))) : 1; ctx.save(); ctx.translate(540, 470); ctx.scale(e, e); batteryIcon(0, 0, 1.25, pct, full ? '100%' : `${pct}%`, full ? PK.lime : pct > 50 ? PK.gold : PK.red); ctx.restore(); if (full) { ctx.save(); ctx.translate(540, 590); ctx.rotate(-0.03); ctx.fillStyle = PK.lime; ctx.fillRect(-250, -42, 500, 84); txtC('OVERDRIVE', 0, 4, 66, PK.coal, 900, '4px'); ctx.restore(); } R = [160, 260, 920, 650]; }
    return R;
  }
  if (set === 'dawn' && t >= FINAL_TITLE_T()) return [110, 220, 970, 900];
  return null;
}
const FINAL_TITLE_T = () => EV.sigueme - 0.1;
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { clock: 'cream', engine: 'red', proto: 'cream' };
function bgOf(set, t) { if (set === 'day') return t >= EV.cero - 0.04 && t < EV.azucar - 0.04 ? 'red' : 'cream'; return BG_OF[set] || 'dark'; }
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
  if (set === 'exacto') return null;
  const idx = SUBS.findIndex((s) => t >= s.t0 && t < s.t1); if (idx < 0) return null;
  const b = SUBS[idx];
  const L = layoutSub(b), bg = bgOf(set, t), C = subColors(bg);
  const sh = shotAt(t).i, prefs = set === 'dawn' ? ['bottom', 'low', 'top'] : !FLAT[set] ? ['bottom', 'top', 'low'] : set !== 'clock' ? ['bottom', 'top'] : FLAT[set] ? (idx % 2 ? ['bottom', 'top'] : ['top', 'bottom']) : sh % 2 ? ['bottom', 'top', 'low', 'upper'] : ['top', 'bottom', 'upper', 'low'];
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
// ------------------------------------------------------------------ el cierre: AGUA · SOL · SUDOR / ENCIENDE EL MOTOR HOY
function finalTitle(t, fr) {
  const t0 = FINAL_TITLE_T(); if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 380); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 130px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const parts = [['AGUA', PK.blue], [' · ', PK.cream], ['SOL', PK.gold], [' · ', PK.cream], ['SUDOR', PK.blue]];
  const wsum = parts.reduce((q, [w]) => q + ctx.measureText(w).width, 0), s = Math.min(1, 860 / wsum); ctx.scale(s, s);
  let x = -wsum / 2; for (const [w, c] of parts) { ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillText(w, x + 8, 8); ctx.shadowColor = c; ctx.shadowBlur = 26; ctx.fillStyle = c; ctx.fillText(w, x, 0); ctx.shadowBlur = 0; x += ctx.measureText(w).width; }
  ctx.letterSpacing = '0px'; ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 650); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.lime; ctx.fillRect(-415, -125, 830, 250);
  ctx.font = `900 104px ${SANS}`; ctx.letterSpacing = '-2px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 790 / ctx.measureText('EL MOTOR HOY').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.coal; ctx.fillText('ENCIENDE', 0, -50); ctx.fillText('EL MOTOR HOY', 0, 62); ctx.letterSpacing = '0px';
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false, LAST_J = null;
const GRADE = { room: '#f4fff0', office: '#f0f6f4', interro: '#f6f8ee', track: '#f0f6ff', dawn: '#fff4e6' };
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const set = setAt(t);
  HEADS = []; RESERVED = [];
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  LAST_J = null;
  if (FLAT[set]) {
    poster(t, set, fr);
  } else {
    const A = heroAt(shotAt(tq).i === shotAt(t).i ? tq : t, set);
    applyCam(t, set, A);
    setLights(t, set, A);
    drawSky(t, set);
    PL.forEach((p) => { p.m.visible = false; });
    updateWorld(t, set);
    const J = A.alpha > 0 ? drawActor(PL[0], A, tq, fr, heroStyle(set, A, t)) : null; LAST_J = J;
    drawMockers(tq, fr, set);
    postActor(t, set, A, J);
    particles(t, set, A, J);
    renderer.setViewport(0, 0, W, H);
    renderer.render(scene, camera);
    ctx.drawImage(glCanvas, 0, 0);
    if (J) { headRect(J); bodyRect(J); }
    const hl = [];
    if (J) { const ch = S(J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2])); const g = kin(t); hl.push([ch[0], ch[1], 160 + 240 * g, '184,255,0', 0.04 + 0.3 * g]); }
    if (set === 'room' && J) { const p = S(J.world(J.neck)); if (p[2] < 1) hl.push([p[0], p[1], 420, ROOM_SPOT.material.color.g > 0.5 ? '184,255,0' : '255,30,39', 0.16]); }
    if (set === 'office') { const p = S(V3(OD_X0 + 0.5, OD_TOP + 0.33, -1.05)); if (p[2] < 1) hl.push([p[0], p[1], 360, '200,255,216', 0.12]); }
    if (set === 'interro') { const p = S(V3(GLASS_X, IT_TOP + 0.08, GLASS_Z)); if (p[2] < 1) hl.push([p[0], p[1], t >= EV.sil[0] ? 520 : 240, '0,212,255', t >= EV.sil[0] ? 0.22 : 0.1]); }
    if (set === 'dawn') { const p = S(SUN.position); if (p[2] < 1) hl.push([p[0], p[1], 900, '255,183,3', 0.35]); }
    for (const h of hl) halo(...h);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set] || '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    vignette(0.55);
    grain(0.35);
  }
  // destellos: flash crema de 3 cuadros con la primera llamarada; flash lima en la onda expansiva
  for (const [tt, c] of [[EV.rapido, '245,240,232'], [EV.exacto, '184,255,0'], [T.ENGINE, '245,240,232'], [EV.ferrari, '184,255,0'], [EV.fabrica, '184,255,0'], [EV.dias + 2.2, '184,255,0'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr, LAST_J); if (o) RESERVED.push(o); }
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return null; };
  const bdg = (txt, rot, cr, t0, sc = 1) => { const y = bY(60); if (y) RESERVED.push(badge(txt, 540, y, rot, cr, t0, t, fr, sc)); };
  if (set === 'track' && t >= CUT_T() + 0.1 && t < EV.deja) bdg('[ SEDENTARISMO ]', 0.02, true, CUT_T() + 0.1, 0.9);
  if (set === 'track' && t >= EV.fabrica + 0.25) bdg('[ ENERGÍA = MOVIMIENTO ]', -0.02, false, EV.fabrica + 0.25, 0.82);
  if (set === 'interro' && t >= EV.cansado && t < EV.sil[0]) bdg('[ VASOS HOY: 0 ]', 0.02, true, EV.cansado, 0.9);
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
