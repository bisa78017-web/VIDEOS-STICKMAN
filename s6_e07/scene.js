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

// ------------------------------------------------------------------ paleta T6 E07 (negro carbón, amarillo eléctrico, rojo alarma, azul cobalto, papel crema + oro kintsugi)
// claves de color del póster: mag = amarillo eléctrico, fire = azul cobalto, cyan = rojo alarma; gold = oro kintsugi
const PK = { coal: '#08090E', mag: '#FFE600', fire: '#3D74FF', cyan: '#FF1E27', violet: '#1E5BFF', cream: '#F5F0E8', gold: '#FFB703', yellow: '#FFE600', red: '#FF1E27', green: '#FFE600', orange: '#FF1E27', blue: '#1E5BFF', lime: '#FFE600', turq: '#1E5BFF' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const HOME_X = 0, STATION_X = 80, CLASS_X = 160, ROOM_X = 240, ROOF_X = 320, STAIRS_X = 400;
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



// ------------------------------------------------------------------ 7a. «CLUB DORADO +90»: el salón de jubilados donde camina el abuelo de 25 años (papel crema, alfombra roja, bingo, telenovela, mecedoras)
const HOME_G = new THREE.Group(); scene.add(HOME_G);
let CANE = null, ROCKERS = [], FANS = [], CUCKOO = null, HM_TV = null;
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), stdM('#ffffff', { map: tiled(T_WOOD, 6, 3), color: col('#9a7a58'), roughness: 0.55 })); fl.rotation.x = -Math.PI / 2; fl.position.set(HOME_X, 0, -1.5); HOME_G.add(fl);
  // alfombra corredor roja con greca dorada por donde camina
  const run = new THREE.Mesh(new THREE.PlaneGeometry(11, 1.1), stdM('#ffffff', { map: flatTex((g, w, h) => { g.fillStyle = '#8a1a20'; g.fillRect(0, 0, w, h); g.strokeStyle = '#FFB703'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); for (let x = 40; x < w - 30; x += 60) { g.strokeStyle = 'rgba(255,183,3,0.55)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 40); g.lineTo(x + 30, h / 2); g.lineTo(x, h - 40); g.stroke(); } }, 1024, 128), roughness: 0.9 }));
  run.rotation.x = -Math.PI / 2; run.position.set(HOME_X + 1.2, 0.004, 0); HOME_G.add(run);
  // papel tapiz crema con florecitas, zócalo de madera y moldura
  const wp = flatTex((g, w, h) => { g.fillStyle = '#efe2c6'; g.fillRect(0, 0, w, h); const r = mulberry32(5); for (let k = 0; k < 90; k++) { const x = r() * w, y = r() * h; g.fillStyle = ['#d8a8a0', '#a8c0a0', '#e0c080'][k % 3]; for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(x + 6 * Math.cos(p * 1.26), y + 6 * Math.sin(p * 1.26), 4, 0, 7); g.fill(); } } for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(160,120,80,0.08)'; g.fillRect(x, 0, 24, h); } }, 512, 512);
  wp.wrapS = wp.wrapT = THREE.RepeatWrapping; wp.repeat.set(7, 2);
  box(HOME_G, stdM('#ffffff', { map: wp, roughness: 0.9 }), HOME_X - 8, HOME_X + 9, 0, 3.4, -3.2, -3.0);
  box(HOME_G, stdM('#6a4a2e', { roughness: 0.6 }), HOME_X - 8, HOME_X + 9, 0, 1.0, -3.0, -2.95);
  box(HOME_G, stdM('#4a321e'), HOME_X - 8, HOME_X + 9, 1.0, 1.06, -3.0, -2.92);
  box(HOME_G, stdM('#e8dcc0'), HOME_X - 8, HOME_X + 9, 3.3, 3.4, -3.0, 2);
  // el cartel dorado del club
  plane(HOME_G, labelTex([{ t: '★ CLUB DORADO ★', size: 96, y: 92, c: '#FFB703', stroke: '#5a3a08', lw: 8 }, { t: 'SOCIOS +90 AÑOS', size: 58, y: 190, c: '#08090E' }], 1024, 250, { bg: 'rgba(0,0,0,0)' }), 3.4, 0.83, HOME_X + 0.6, 2.72, -2.94);
  // ventana al jardín con cortinas de encaje y radiador
  plane(HOME_G, flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9ad0f0'); gr.addColorStop(0.6, '#d8f0ff'); gr.addColorStop(0.62, '#6aa850'); gr.addColorStop(1, '#3a7a30'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = mulberry32(3); for (let k = 0; k < 9; k++) { g.fillStyle = '#2a6a28'; g.beginPath(); g.arc(r() * w, h * 0.6, 30 + r() * 40, 0, 7); g.fill(); } g.fillStyle = '#ffffff'; g.fillRect(w / 2 - 4, 0, 8, h); g.fillRect(0, h / 2 - 4, w, 8); }, 256, 256), 1.5, 1.3, HOME_X - 3.9, 1.85, -2.93);
  const lace = stdM('#fffaf0', { transparent: true, opacity: 0.75, side: THREE.DoubleSide });
  for (const dx of [-0.92, 0.62]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.6, 8, 1), lace); const p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.04 * Math.sin(p.getX(i) * 30)); c.position.set(HOME_X - 3.9 + dx + 0.15, 1.85, -2.88); HOME_G.add(c); }
  box(HOME_G, stdM('#d8d0c0', { metalness: 0.5 }), HOME_X - 4.5, HOME_X - 3.3, 0.2, 0.75, -2.95, -2.82);
  for (let k = 0; k < 9; k++) box(HOME_G, stdM('#c8c0b0', { metalness: 0.5 }), HOME_X - 4.45 + k * 0.13, HOME_X - 4.4 + k * 0.13, 0.22, 0.73, -2.84, -2.8);
  // tablero de BINGO
  plane(HOME_G, flatTex((g, w, h) => { g.fillStyle = '#1a2a6a'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFE600'; g.font = `900 78px ${W_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; 'BINGO'.split('').forEach((c, i) => g.fillText(c, 60 + i * 98, 60)); const r = mulberry32(12); g.font = `700 34px ${W_FONT}`; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const on = r() < 0.4; g.fillStyle = on ? '#FF1E27' : '#F5F0E8'; g.beginPath(); g.arc(60 + i * 98, 140 + j * 72, 30, 0, 7); g.fill(); g.fillStyle = on ? '#F5F0E8' : '#1a2a6a'; g.fillText(String(1 + i * 15 + Math.floor(r() * 15)), 60 + i * 98, 141 + j * 72); } }, 512, 512), 1.1, 1.1, HOME_X - 1.7, 1.9, -2.93);
  // reloj cucú con péndulo
  box(HOME_G, stdM('#5a3418'), HOME_X + 2.35, HOME_X + 2.75, 1.85, 2.3, -2.98, -2.82);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.2, 4), stdM('#3a2010')); roof.position.set(HOME_X + 2.55, 2.4, -2.9); roof.rotation.y = Math.PI / 4; HOME_G.add(roof);
  cyl(HOME_G, stdM('#f5f0e8'), HOME_X + 2.55, 2.04, 2.05, -2.81, 0.12, 0.12, 20).rotation.x = Math.PI / 2;
  CUCKOO = new THREE.Group(); CUCKOO.position.set(HOME_X + 2.55, 1.85, -2.86); HOME_G.add(CUCKOO);
  rod(CUCKOO, stdM('#c8a040', { metalness: 0.8 }), V3(0, 0, 0), V3(0, -0.45, 0), 0.008, 4); const bob = new THREE.Mesh(new THREE.CircleGeometry(0.06, 18), stdM('#FFB703', { metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide })); bob.position.y = -0.48; CUCKOO.add(bob);
  // la tele vieja con la telenovela sobre su mueble
  box(HOME_G, darkWood, HOME_X + 3.6, HOME_X + 5.0, 0, 0.62, -2.95, -2.45);
  box(HOME_G, stdM('#3a2a1a'), HOME_X + 3.75, HOME_X + 4.85, 0.62, 1.5, -2.9, -2.4);
  HM_TV = plane(HOME_G, flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ff6aa0'); gr.addColorStop(1, '#8a2a6a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `900 46px ${W_FONT}`; g.textAlign = 'center'; g.fillText('TELENOVELA', w / 2, h / 2 - 10); g.font = `700 30px ${W_FONT}`; g.fillText('CAPÍTULO 4.812', w / 2, h / 2 + 40); }, 384, 288), 0.82, 0.62, HOME_X + 4.3, 1.06, -2.39);
  glowSprite(HOME_G, HOME_X + 4.3, 1.06, -2.3, 1.6, '#ff6aa0', 0.3);
  // dos mecedoras con mantas tejidas
  const rockM = stdM('#6a4020', { roughness: 0.6 }), blanket = stdM('#ffffff', { map: flatTex((g, w, h) => { for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { g.fillStyle = ((x + y) / 16) % 2 ? '#d84a3a' : '#f0c060'; g.fillRect(x, y, 16, 16); } }, 128, 128), roughness: 1 });
  for (const [x, z, ry] of [[HOME_X - 2.7, -2.05, 0.35], [HOME_X + 1.7, -2.2, -0.3]]) {
    const R = new THREE.Group(); R.position.set(x, 0, z); R.rotation.y = ry; HOME_G.add(R); ROCKERS.push(R);
    box(R, rockM, -0.28, 0.28, 0.42, 0.47, -0.25, 0.25); box(R, rockM, -0.28, 0.28, 0.47, 1.15, -0.3, -0.25); box(R, blanket, -0.27, 0.27, 0.55, 1.05, -0.24, -0.22);
    for (const sz of [-0.24, 0.24]) { const rk = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.02, 6, 24, 0.8), rockM); rk.rotation.set(0, Math.PI / 2, 0); rk.position.set(sz, 0.92, 0); rk.rotation.z = -Math.PI / 2 - 0.4; R.add(rk); box(R, rockM, sz - 0.02, sz + 0.02, 0.05, 0.42, -0.02, 0.02); }
  }
  // mesa de dominó con dos sillas y fichas
  box(HOME_G, darkWood, HOME_X + 5.4, HOME_X + 6.6, 0.72, 0.76, -1.9, -1.1); cyl(HOME_G, darkWood, HOME_X + 6.0, 0, 0.72, -1.5, 0.05, 0.05, 8); cyl(HOME_G, darkWood, HOME_X + 6.0, 0, 0.03, -1.5, 0.3, 0.3, 16);
  for (let k = 0; k < 14; k++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.05), stdM('#f8f4e8')); d.position.set(HOME_X + 5.6 + (k % 7) * 0.12, 0.77, -1.6 + Math.floor(k / 7) * 0.2); d.rotation.y = 0.2 * Math.sin(k); HOME_G.add(d); }
  for (const dx of [5.2, 6.8]) { box(HOME_G, rockM, HOME_X + dx - 0.2, HOME_X + dx + 0.2, 0.44, 0.48, -1.7, -1.3); box(HOME_G, rockM, HOME_X + dx + (dx < 6 ? -0.2 : 0.16), HOME_X + dx + (dx < 6 ? -0.16 : 0.2), 0.48, 1.0, -1.7, -1.3); }
  // andadera junto a la pared y perchero con sombreros
  const al = stdM('#c8ccd4', { metalness: 0.8, roughness: 0.3 });
  for (const [dx, dz] of [[0, 0], [0.5, 0], [0, 0.4], [0.5, 0.4]]) rod(HOME_G, al, V3(HOME_X - 0.9 + dx, 0, -2.7 + dz), V3(HOME_X - 0.9 + dx * 0.9 + 0.025, 0.85, -2.7 + dz * 0.9 + 0.02), 0.015, 6);
  rod(HOME_G, al, V3(HOME_X - 0.88, 0.85, -2.68), V3(HOME_X - 0.47, 0.85, -2.68), 0.015, 6); rod(HOME_G, al, V3(HOME_X - 0.88, 0.85, -2.32), V3(HOME_X - 0.47, 0.85, -2.32), 0.015, 6);
  for (const dz of [-2.7, -2.34]) for (const dx of [-0.9, -0.42]) { const wh = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), stdM('#2a2a2a')); wh.position.set(HOME_X + dx, 0.04, dz); HOME_G.add(wh); }
  cyl(HOME_G, darkWood, HOME_X + 7.4, 0, 1.85, -2.6, 0.03, 0.03, 8); cyl(HOME_G, darkWood, HOME_X + 7.4, 0, 0.04, -2.6, 0.25, 0.25, 12);
  for (const [dy, c] of [[1.8, '#3a3a4a'], [1.62, '#8a6a4a']]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.1, 16), stdM(c)); h.position.set(HOME_X + 7.4 + (dy > 1.7 ? 0.12 : -0.12), dy, -2.6); HOME_G.add(h); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 20), stdM(c)); b.position.set(h.position.x, dy - 0.05, -2.6); HOME_G.add(b); }
  // fotos enmarcadas y helechos
  for (const [x, y, c] of [[HOME_X - 0.4, 2.15, '#c8a070'], [HOME_X + 0.25, 1.95, '#a8b0c0'], [HOME_X + 3.3, 2.2, '#b8a8c8']]) { box(HOME_G, stdM('#FFB703', { metalness: 0.7, roughness: 0.3 }), x - 0.22, x + 0.22, y - 0.28, y + 0.28, -2.99, -2.95); plane(HOME_G, flatTex((g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(60,40,30,0.6)'; g.beginPath(); g.arc(w / 2, h * 0.42, w * 0.2, 0, 7); g.fill(); g.fillRect(w * 0.25, h * 0.62, w * 0.5, h * 0.4); }, 64, 80), 0.36, 0.46, x, y, -2.945); }
  const fern = stdM('#3a7a30', { roughness: 0.8 });
  for (const x of [HOME_X - 5.2, HOME_X + 2.95]) { cyl(HOME_G, stdM('#b85a30'), x, 0, 0.42, -2.6, 0.16, 0.22, 14); for (let k = 0; k < 9; k++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.6, 4), fern); l.position.set(x + 0.2 * Math.cos(k * 0.7), 0.62, -2.6 + 0.2 * Math.sin(k * 0.7)); l.rotation.set(0.7 * Math.sin(k * 0.7), 0, -0.7 * Math.cos(k * 0.7)); HOME_G.add(l); } }
  // ventiladores de techo
  for (const x of [HOME_X - 1.5, HOME_X + 3.5]) { const F = new THREE.Group(); F.position.set(x, 3.05, -1.2); HOME_G.add(F); FANS.push(F); cyl(HOME_G, metalM, x, 3.1, 3.3, -1.2, 0.015, 0.015, 6); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.012, 0.12), darkWood); b.position.x = 0.38; const p = new THREE.Group(); p.rotation.y = k * Math.PI / 2; p.add(b); F.add(p); } }
  // el bastón: un objeto 3D que la patada manda volando
  CANE = new THREE.Group(); HOME_G.add(CANE); CANE.visible = false;
  rod(CANE, stdM('#5a3418', { roughness: 0.5 }), V3(0, -0.45, 0), V3(0, 0.38, 0), 0.016, 8);
  const hk = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 8, 16, Math.PI), stdM('#5a3418')); hk.position.set(0.07, 0.38, 0); CANE.add(hk);
  cyl(CANE, stdM('#1a1a1a'), 0, -0.47, -0.43, 0, 0.02, 0.02, 8);
}
let hmKey, hmWin, hmFill;
{ hmKey = plight(HOME_G, '#ffe2b0', 0, 9, HOME_X + 0.8, 2.9, 1.2); hmWin = plight(HOME_G, '#bfe6ff', 0, 7, HOME_X - 3.9, 1.9, -2.2); hmFill = plight(HOME_G, '#ffcf90', 0, 8, HOME_X + 4.5, 2.4, -0.8); }

// ------------------------------------------------------------------ 7b. el andén «ESTACIÓN TIEMPO»: azulejos crema, franja cobalto, tablero LED, el tren que pasa y el siguiente que llega justo detrás
const STATION_G = new THREE.Group(); scene.add(STATION_G);
let TRAIN1 = null, TRAIN2 = null, ST_LED = null, ST_TUBES = [];
const PLAT_EDGE = -0.8;
{
  const con = stdM('#ffffff', { map: flatTex((g, w, h) => { g.fillStyle = '#8a8680'; g.fillRect(0, 0, w, h); const r = mulberry32(4); for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,40,40' : '200,200,190'},${0.1 * r()})`; g.fillRect(r() * w, r() * h, 3, 3); } g.strokeStyle = 'rgba(40,40,40,0.35)'; g.lineWidth = 3; for (let x = 0; x < w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }, 512, 512), roughness: 0.85 });
  con.map.wrapS = con.map.wrapT = THREE.RepeatWrapping; con.map.repeat.set(10, 2);
  box(STATION_G, con, STATION_X - 30, STATION_X + 30, -1.1, 0, PLAT_EDGE, 4);
  box(STATION_G, stdM('#FFE600', { roughness: 0.6 }), STATION_X - 30, STATION_X + 30, 0, 0.01, PLAT_EDGE + 0.02, PLAT_EDGE + 0.32);
  for (let x = -30; x < 30; x += 0.16) box(STATION_G, stdM('#d8c000'), STATION_X + x, STATION_X + x + 0.06, 0.01, 0.018, PLAT_EDGE + 0.06, PLAT_EDGE + 0.28);
  box(STATION_G, stdM('#ffffff'), STATION_X - 30, STATION_X + 30, -0.02, 0.005, PLAT_EDGE + 0.4, PLAT_EDGE + 0.45);
  // la fosa: grava, durmientes y rieles
  box(STATION_G, stdM('#2a2622', { roughness: 1 }), STATION_X - 60, STATION_X + 60, -1.2, -1.1, -4.2, PLAT_EDGE);
  for (let x = -60; x < 60; x += 0.6) box(STATION_G, stdM('#3a2a20'), STATION_X + x, STATION_X + x + 0.22, -1.1, -1.04, -3.2, -1.2);
  for (const z of [-2.92, -1.48]) box(STATION_G, stdM('#a8aab0', { metalness: 0.9, roughness: 0.25 }), STATION_X - 60, STATION_X + 60, -1.04, -0.94, z - 0.035, z + 0.035);
  // la pared de enfrente: azulejos crema, franja cobalto y amarilla, el nombre de la estación y los anuncios
  const tiles = flatTex((g, w, h) => { g.fillStyle = '#efe6d0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8bca0'; g.lineWidth = 4; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, 512, 512);
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(30, 3);
  box(STATION_G, stdM('#ffffff', { map: tiles, roughness: 0.35, metalness: 0.1 }), STATION_X - 60, STATION_X + 60, -1.2, 4.2, -4.4, -4.2);
  box(STATION_G, stdM('#1E5BFF', { roughness: 0.4 }), STATION_X - 60, STATION_X + 60, 1.9, 2.25, -4.2, -4.17);
  box(STATION_G, stdM('#FFE600', { roughness: 0.4 }), STATION_X - 60, STATION_X + 60, 2.25, 2.33, -4.2, -4.17);
  for (const x of [-12, 0, 12]) plane(STATION_G, labelTex([{ t: 'ESTACIÓN TIEMPO', size: 84, y: 66, c: '#F5F0E8' }], 1024, 132, { bg: '#08090E' }), 3.2, 0.42, STATION_X + x + 2.6, 2.7, -4.16);
  const ad = (x, l1, l2, bg, fg) => { box(STATION_G, stdM('#1a1c22', { metalness: 0.6 }), x - 1.05, x + 1.05, 0.4, 1.7, -4.18, -4.12); plane(STATION_G, labelTex([{ t: l1, size: 90, y: 110, c: fg }, { t: l2, size: 60, y: 230, c: fg }], 512, 320, { bg }), 1.95, 1.2, x, 1.05, -4.11); };
  ad(STATION_X - 5.2, '+50 AÑOS', 'POR DELANTE', '#FFE600', '#08090E'); ad(STATION_X + 4.6, '¿JUBILADO', 'A LOS 25?', '#FF1E27', '#F5F0E8'); ad(STATION_X - 15, 'HOY', 'EMPIEZA', '#1E5BFF', '#F5F0E8'); ad(STATION_X + 15, 'TREN', 'CADA 2 MIN', '#F5F0E8', '#08090E');
  // bocas de túnel
  for (const x of [-26, 26]) { const arch = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32, 0, Math.PI), basic(col('#020203'))); arch.position.set(STATION_X + x, 1.0, -4.15); STATION_G.add(arch); box(STATION_G, basic(col('#020203')), STATION_X + x - 2.6, STATION_X + x + 2.6, -1.1, 1.0, -4.16, -4.14); }
  // techo, tubos fluorescentes y cables
  box(STATION_G, stdM('#1a1c20'), STATION_X - 60, STATION_X + 60, 3.9, 4.0, -4.4, 4);
  for (let x = -24; x <= 24; x += 4) { const tb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.08), basic(col('#f0fff8'))); tb.position.set(STATION_X + x, 3.6, -0.4); STATION_G.add(tb); ST_TUBES.push(tb); rod(STATION_G, metalM, V3(STATION_X + x - 0.6, 3.62, -0.4), V3(STATION_X + x - 0.6, 3.9, -0.4), 0.006, 4); rod(STATION_G, metalM, V3(STATION_X + x + 0.6, 3.62, -0.4), V3(STATION_X + x + 0.6, 3.9, -0.4), 0.006, 4); glowSprite(STATION_G, STATION_X + x, 3.55, -0.3, 2.2, '#e8fff0', 0.16); }
  // columnas de azulejo con franja
  for (const x of [-9, 9, -19, 19]) { box(STATION_G, stdM('#ffffff', { map: tiles, roughness: 0.35 }), STATION_X + x - 0.3, STATION_X + x + 0.3, 0, 3.9, 0.9, 1.5); box(STATION_G, stdM('#1E5BFF'), STATION_X + x - 0.31, STATION_X + x + 0.31, 1.9, 2.2, 0.89, 1.51); }
  // tablero LED de salidas colgado
  box(STATION_G, stdM('#0a0a0c', { metalness: 0.6 }), STATION_X + 0.6, STATION_X + 3.6, 2.75, 3.35, -0.55, -0.4);
  rod(STATION_G, metalM, V3(STATION_X + 0.9, 3.35, -0.48), V3(STATION_X + 0.9, 3.9, -0.48), 0.01, 4); rod(STATION_G, metalM, V3(STATION_X + 3.3, 3.35, -0.48), V3(STATION_X + 3.3, 3.9, -0.48), 0.01, 4);
  { const [c, g] = canvas(1024, 192); ST_LED = { c, g, tex: cvTex(c), last: null }; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.54), basic(col('#ffffff'), { map: ST_LED.tex })); m.position.set(STATION_X + 2.1, 3.05, -0.39); STATION_G.add(m); glowSprite(STATION_G, STATION_X + 2.1, 3.05, -0.3, 3.2, '#FFB703', 0.16); }
  // banca, máquina expendedora, papelera y reloj de andén
  const bench = stdM('#1E5BFF', { metalness: 0.5, roughness: 0.4 });
  box(STATION_G, bench, STATION_X - 3.3, STATION_X - 1.8, 0.42, 0.46, 0.9, 1.3); box(STATION_G, bench, STATION_X - 3.3, STATION_X - 1.8, 0.46, 0.85, 1.28, 1.32); for (const dx of [-3.2, -1.9]) box(STATION_G, metalM, STATION_X + dx - 0.02, STATION_X + dx + 0.02, 0, 0.42, 0.95, 1.25);
  box(STATION_G, stdM('#FF1E27', { roughness: 0.4 }), STATION_X + 5.6, STATION_X + 6.5, 0, 1.9, 0.9, 1.6);
  plane(STATION_G, flatTex((g, w, h) => { g.fillStyle = '#101418'; g.fillRect(0, 0, w, h); const r = mulberry32(2); for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) { g.fillStyle = ['#FFE600', '#1E5BFF', '#FF1E27', '#F5F0E8'][(i + j) % 4]; g.fillRect(12 + i * 46, 14 + j * 60, 34, 44); } }, 200, 320), 0.6, 0.95, STATION_X + 5.95, 1.25, 0.89);
  cyl(STATION_G, stdM('#2a2e36', { metalness: 0.6 }), STATION_X - 6.2, 0, 0.8, 1.1, 0.22, 0.2, 14);
  rod(STATION_G, metalM, V3(STATION_X - 0.8, 3.9, 0.2), V3(STATION_X - 0.8, 2.95, 0.2), 0.01, 4); cyl(STATION_G, stdM('#f5f0e8'), STATION_X - 0.8, 2.8, 2.82, 0.2, 0.2, 0.2, 24).rotation.x = Math.PI / 2;
  // los trenes: tres vagones cobalto con franja amarilla y ventanas encendidas
  const winTex = flatTex((g, w, h) => { g.fillStyle = '#1E5BFF'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFE600'; g.fillRect(0, h * 0.72, w, h * 0.08); for (let i = 0; i < 6; i++) { g.fillStyle = '#fff2c8'; g.fillRect(30 + i * 160, h * 0.2, 120, h * 0.38); g.fillStyle = 'rgba(60,40,20,0.5)'; g.fillRect(50 + i * 160, h * 0.34, 30, h * 0.24); } g.fillStyle = '#0a1a4a'; g.fillRect(w - 70, h * 0.15, 40, h * 0.6); }, 1024, 256);
  const mkTrain = () => {
    const G = new THREE.Group(); STATION_G.add(G);
    for (let k = 0; k < 3; k++) {
      const x0 = -k * 8.2;
      const m = new THREE.Mesh(new THREE.BoxGeometry(8.0, 2.9, 2.6), [stdM('#1E5BFF'), stdM('#1E5BFF'), stdM('#c8ccd4', { metalness: 0.6 }), stdM('#1E5BFF'), new THREE.MeshStandardMaterial({ map: winTex, emissive: col('#ffffff'), emissiveMap: winTex, emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.4 }), stdM('#1E5BFF')]);
      m.position.set(x0 - 4.0, 0.42, -2.2); G.add(m);
      box(G, stdM('#2a2e36', { metalness: 0.6 }), x0 - 7.6, x0 - 0.4, -1.05, -1.0, -3.3, -1.1);
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.3, 20, 12, 0, Math.PI), stdM('#1E5BFF', { metalness: 0.4, roughness: 0.3 })); nose.rotation.y = Math.PI / 2; nose.scale.set(1.0, 1.1, 0.6); nose.position.set(0, 0.42, -2.2); G.add(nose);
    for (const dz of [-0.7, 0.7]) { const hl = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16), basic(col('#fffbe0'))); hl.position.set(0.79, -0.4, -2.2 + dz); hl.rotation.y = Math.PI / 2; G.add(hl); }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: col('#fff4c8'), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); glow.position.set(1.0, -0.3, -2.2); glow.scale.setScalar(3.2); G.add(glow); G.userData.glow = glow;
    return G;
  };
  TRAIN1 = mkTrain(); TRAIN2 = mkTrain();
}
let stKey, stFill, stTrain;
{ stKey = plight(STATION_G, '#f4fff4', 0, 14, STATION_X + 0.5, 3.3, 1.6); stFill = plight(STATION_G, '#c8d8ff', 0, 12, STATION_X - 3, 3, -2.5); stTrain = plight(STATION_G, '#fff2c8', 0, 7, STATION_X, 1.2, -1.2); }

// ------------------------------------------------------------------ 7c. el aula de la matemática que duele: pizarra verde con tiza, pupitres, globo terráqueo, reloj, abecedario y tubos de luz
const CLASS_G = new THREE.Group(); scene.add(CLASS_G);
let CHALK = null, CL_LAMPS = [], CL_CLOCK = null;
const BOARD_X0 = CLASS_X - 0.9, BOARD_X1 = CLASS_X + 2.5, BOARD_Y0 = 0.95, BOARD_Y1 = 2.25, BOARD_Z = -2.16;
{
  const lin = flatTex((g, w, h) => { for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.fillStyle = ((x + y) / 64) % 2 ? '#c8c4b0' : '#9a968a'; g.fillRect(x, y, 64, 64); } }, 512, 512); lin.wrapS = lin.wrapT = THREE.RepeatWrapping; lin.repeat.set(10, 5);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(18, 10), stdM('#ffffff', { map: lin, roughness: 0.4 })); fl.rotation.x = -Math.PI / 2; fl.position.set(CLASS_X, 0, -1.5); CLASS_G.add(fl);
  box(CLASS_G, stdM('#a8c0a0', { roughness: 0.9 }), CLASS_X - 8, CLASS_X + 9, 0, 3.6, -2.4, -2.2);
  box(CLASS_G, stdM('#5a6a50'), CLASS_X - 8, CLASS_X + 9, 0, 0.9, -2.2, -2.17);
  box(CLASS_G, stdM('#e8ecdc'), CLASS_X - 8, CLASS_X + 9, 3.5, 3.6, -2.4, 2);
  // la pizarra con marco de madera y bandeja de tizas
  box(CLASS_G, darkWood, BOARD_X0 - 0.08, BOARD_X1 + 0.08, BOARD_Y0 - 0.08, BOARD_Y1 + 0.08, -2.2, -2.18);
  { const [c, g] = canvas(1536, 600); CHALK = { c, g, tex: cvTex(c), last: null }; const m = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_X1 - BOARD_X0, BOARD_Y1 - BOARD_Y0), stdM('#ffffff', { map: CHALK.tex, roughness: 0.95, emissive: col('#ffffff'), emissiveMap: CHALK.tex, emissiveIntensity: 0.12 })); m.position.set((BOARD_X0 + BOARD_X1) / 2, (BOARD_Y0 + BOARD_Y1) / 2, BOARD_Z + 0.005); CLASS_G.add(m); }
  box(CLASS_G, darkWood, BOARD_X0, BOARD_X1, BOARD_Y0 - 0.1, BOARD_Y0 - 0.07, -2.17, -2.06);
  for (let k = 0; k < 5; k++) { const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.08, 6), stdM(['#ffffff', '#FFE600', '#ff8aa0'][k % 3])); ch.rotation.z = Math.PI / 2; ch.position.set(BOARD_X0 + 0.3 + k * 0.13, BOARD_Y0 - 0.06, -2.11); CLASS_G.add(ch); }
  // abecedario y números sobre la pizarra
  plane(CLASS_G, labelTex([{ t: 'A  B  C  D  E  F  G  1  2  3  4  5  +  −  =', size: 54, y: 46, c: '#08090E' }], 1536, 92, { bg: '#F5F0E8' }), 3.6, 0.22, (BOARD_X0 + BOARD_X1) / 2, 2.55, -2.165);
  // reloj de pared
  CL_CLOCK = new THREE.Group(); CL_CLOCK.position.set(CLASS_X + 3.4, 2.75, -2.16); CLASS_G.add(CL_CLOCK);
  { const f = new THREE.Mesh(new THREE.CircleGeometry(0.26, 28), stdM('#f5f0e8')); CL_CLOCK.add(f); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 8, 28), stdM('#08090E')); CL_CLOCK.add(rim); const hm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.15, 0.01), basic(col('#08090E'))); hm.geometry.translate(0, 0.07, 0); hm.position.z = 0.01; CL_CLOCK.add(hm); const mm = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.22, 0.01), basic(col('#FF1E27'))); mm.geometry.translate(0, 0.1, 0); mm.position.z = 0.015; CL_CLOCK.add(mm); CL_CLOCK.userData = { h: hm, m: mm }; }
  // escritorio del profesor con manzana, libros y globo terráqueo
  box(CLASS_G, darkWood, CLASS_X - 3.6, CLASS_X - 2.2, 0.74, 0.8, -1.5, -0.8); box(CLASS_G, darkWood, CLASS_X - 3.6, CLASS_X - 2.2, 0, 0.74, -1.5, -1.42);
  for (const dx of [-3.55, -2.25]) box(CLASS_G, darkWood, CLASS_X + dx - 0.03, CLASS_X + dx + 0.03, 0, 0.74, -1.4, -0.84);
  { const ap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), stdM('#d81e27', { roughness: 0.35 })); ap.position.set(CLASS_X - 2.5, 0.86, -1.0); CLASS_G.add(ap); }
  for (let k = 0; k < 4; k++) box(CLASS_G, stdM(['#1E5BFF', '#FF1E27', '#FFE600', '#3a7a3a'][k]), CLASS_X - 3.4, CLASS_X - 3.0, 0.8 + k * 0.05, 0.85 + k * 0.05, -1.3, -1.0);
  { const gl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), stdM('#ffffff', { map: flatTex((g, w, h) => { g.fillStyle = '#2a6ac8'; g.fillRect(0, 0, w, h); const r = mulberry32(8); g.fillStyle = '#5aa848'; for (let k = 0; k < 14; k++) { g.beginPath(); g.ellipse(r() * w, h * 0.2 + r() * h * 0.6, 14 + r() * 26, 8 + r() * 18, r() * 3, 0, 7); g.fill(); } }, 256, 128), roughness: 0.5 })); gl.position.set(CLASS_X - 2.75, 1.12, -1.2); CLASS_G.add(gl); cyl(CLASS_G, metalM, CLASS_X - 2.75, 0.8, 0.96, -1.2, 0.05, 0.02, 8); }
  // pupitres de alumnos con sillas
  const deskM = stdM('#c89860', { roughness: 0.6 }), legM = stdM('#2a2e36', { metalness: 0.6 });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = CLASS_X + 3.1 + i * 1.25, z = -1.4 + j * 1.2; box(CLASS_G, deskM, x - 0.4, x + 0.4, 0.7, 0.74, z - 0.25, z + 0.25); for (const [dx, dz] of [[-0.36, -0.2], [0.36, -0.2], [-0.36, 0.2], [0.36, 0.2]]) box(CLASS_G, legM, x + dx - 0.015, x + dx + 0.015, 0, 0.7, z + dz - 0.015, z + dz + 0.015); box(CLASS_G, stdM('#1E5BFF'), x - 0.22, x + 0.22, 0.42, 0.46, z + 0.35, z + 0.75); box(CLASS_G, stdM('#1E5BFF'), x - 0.22, x + 0.22, 0.46, 0.85, z + 0.73, z + 0.77); box(CLASS_G, stdM('#F5F0E8'), x - 0.2, x + 0.05, 0.741, 0.745, z - 0.1, z + 0.12); }
  // mapa del mundo, corcho con exámenes y estantería
  plane(CLASS_G, flatTex((g, w, h) => { g.fillStyle = '#d8e8f0'; g.fillRect(0, 0, w, h); const r = mulberry32(6); g.fillStyle = '#e8c878'; for (let k = 0; k < 8; k++) { g.beginPath(); g.ellipse(r() * w, r() * h, 30 + r() * 60, 20 + r() * 40, r() * 3, 0, 7); g.fill(); } g.strokeStyle = '#8a6a4a'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); }, 384, 256), 1.5, 1.0, CLASS_X + 5.0, 2.1, -2.165);
  box(CLASS_G, stdM('#b8865a', { roughness: 1 }), CLASS_X - 3.9, CLASS_X - 2.5, 1.5, 2.4, -2.2, -2.17);
  for (let k = 0; k < 5; k++) plane(CLASS_G, labelTex([{ t: 'EXAMEN', size: 22, y: 20, c: '#08090E' }, { t: ['10', '9', 'A+', '8', '10'][k], size: 46, y: 66, c: '#FF1E27' }], 96, 110, { bg: '#F5F0E8' }), 0.2, 0.24, CLASS_X - 3.75 + k * 0.27, 1.95 + 0.12 * Math.sin(k * 2), -2.165);
  box(CLASS_G, darkWood, CLASS_X - 6.0, CLASS_X - 4.6, 0, 2.0, -2.2, -1.85);
  for (let s = 0; s < 4; s++) { box(CLASS_G, darkWood, CLASS_X - 6.0, CLASS_X - 4.6, 0.05 + s * 0.5, 0.08 + s * 0.5, -2.2, -1.82); for (let k = 0; k < 9; k++) box(CLASS_G, stdM(['#1E5BFF', '#FF1E27', '#FFE600', '#F5F0E8', '#3a7a3a'][(k + s) % 5]), CLASS_X - 5.95 + k * 0.14, CLASS_X - 5.84 + k * 0.14, 0.08 + s * 0.5, 0.4 + s * 0.5 - (k % 3) * 0.04, -2.15, -1.9); }
  // lámparas de techo (se apagan en el silencio)
  for (const x of [CLASS_X - 2, CLASS_X + 1, CLASS_X + 4]) { const lp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.4), basic(col('#f4fff0'))); lp.position.set(x, 3.42, -0.6); CLASS_G.add(lp); CL_LAMPS.push(lp); }
}
let clKey, clBoard, clFill;
{ clKey = plight(CLASS_G, '#f4fff0', 0, 12, CLASS_X + 0.8, 3.2, 0.6); clBoard = plight(CLASS_G, '#e8fff0', 0, 5, CLASS_X + 0.8, 1.6, -1.2); clFill = plight(CLASS_G, '#ffe8c8', 0, 9, CLASS_X - 3, 2.4, 0.5); }


// ------------------------------------------------------------------ 7d. la sala del «mismo sitio»: el sillón de siempre, la tele «¿SIGUES VIENDO?», el calendario que pasa los años, telarañas;
// por la tarde entra el sol y en el escritorio espera el calendario de 365 DÍAS
const ROOM_G = new THREE.Group(); scene.add(ROOM_G);
const ARM_X = ROOM_X - 0.1, ARM_SEAT = 0.44;
let ROOM_TV = null, ROOM_SPOT = null, ROOM_BLINDS = [], ROOM_PLANT = null, ROOM_CANE = null, ROOM_WEBS = [], ROOM_CAL = null, DESK_CAL = null, ROOM_SUN = null;
const DESK_X = ROOM_X + 2.6, DESK_TOP = 0.78;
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
  box(ROOM_G, stdM('#14161c'), ROOM_X + 3.7, ROOM_X + 4.2, 0.5, 0.58, -3.3, -3.0); glowSprite(ROOM_G, ROOM_X + 4.15, 0.55, -2.98, 0.15, '#1E5BFF', 0.9);
  // el sillón hundido (respaldo a la izquierda, asiento hacia la derecha: él mira hacia la cámara de perfil)
  const velvet = stdM('#5a1a22', { roughness: 0.85 });
  box(ROOM_G, velvet, ARM_X - 0.42, ARM_X + 0.36, 0.12, ARM_SEAT - 0.04, -0.42, 0.3);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.95, 0.74), velvet); back.position.set(ARM_X - 0.48, 0.78, -0.06); back.rotation.z = 0.22; ROOM_G.add(back);
  box(ROOM_G, velvet, ARM_X - 0.48, ARM_X + 0.36, 0.12, 0.72, -0.56, -0.4);
  for (const [dx, dz] of [[-0.38, -0.36], [0.32, -0.36], [-0.38, 0.24], [0.32, 0.24]]) cyl(ROOM_G, darkWood, ARM_X + dx, 0, 0.12, dz, 0.03, 0.025, 8);
  // mesita detrás: torre de cajas de pizza, latas de refresco, bebidas energéticas, papas y el vaso vacío
  box(ROOM_G, darkWood, ROOM_X + 0.55, ROOM_X + 1.45, 0.56, 0.6, -1.2, -0.6); for (const [dx, dz] of [[0.6, -1.15], [1.4, -1.15], [0.6, -0.65], [1.4, -0.65]]) box(ROOM_G, darkWood, ROOM_X + dx - 0.02, ROOM_X + dx + 0.02, 0, 0.56, dz - 0.02, dz + 0.02);
  // mesita: el control remoto, una taza, el frasco de pastillas y un libro sin abrir «EMPIEZA ALGÚN DÍA»
  box(ROOM_G, stdM('#1a1c22'), ROOM_X + 0.8, ROOM_X + 0.98, 0.6, 0.63, -0.8, -0.74);
  cyl(ROOM_G, stdM('#F5F0E8'), ROOM_X + 1.2, 0.6, 0.7, -0.95, 0.04, 0.04, 14);
  cyl(ROOM_G, stdM('#FF8A00', { transparent: true, opacity: 0.8 }), ROOM_X + 1.32, 0.6, 0.72, -0.7, 0.03, 0.03, 12);
  { const bk = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.24), [stdM('#1E5BFF'), stdM('#1E5BFF'), stdM('#ffffff', { map: labelTex([{ t: 'EMPIEZA', size: 44, y: 44, c: '#FFE600' }, { t: 'ALGÚN DÍA', size: 34, y: 92, c: '#F5F0E8' }], 256, 128, { bg: '#1E5BFF' }) }), stdM('#F5F0E8'), stdM('#F5F0E8'), stdM('#F5F0E8')]); bk.position.set(ROOM_X + 0.95, 0.625, -1.0); bk.rotation.y = 0.3; ROOM_G.add(bk); }
  // planta que se marchita, el bastón apoyado y telarañas que crecen
  cyl(ROOM_G, stdM('#b85a30'), ROOM_X - 1.0, 0, 0.36, -1.2, 0.14, 0.18, 14);
  ROOM_PLANT = new THREE.Group(); ROOM_PLANT.position.set(ROOM_X - 1.0, 0.36, -1.2); ROOM_G.add(ROOM_PLANT);
  for (let k = 0; k < 8; k++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.55, 4), stdM('#4a8a3a', { roughness: 0.8 })); l.geometry.translate(0, 0.27, 0); l.rotation.set(0.5 * Math.sin(k * 0.8), k * 0.8, 0.5 * Math.cos(k * 0.8)); ROOM_PLANT.add(l); }
  ROOM_CANE = new THREE.Group(); ROOM_CANE.position.set(ARM_X + 0.42, 0.45, -0.32); ROOM_CANE.rotation.z = -0.18; ROOM_G.add(ROOM_CANE);
  rod(ROOM_CANE, stdM('#5a3418'), V3(0, -0.45, 0), V3(0, 0.38, 0), 0.016, 8); { const hk = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 8, 16, Math.PI), stdM('#5a3418')); hk.position.set(0.07, 0.38, 0); ROOM_CANE.add(hk); }
  const web = flatTex((g, w, h) => { g.strokeStyle = 'rgba(235,240,255,0.75)'; g.lineWidth = 2; for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI / 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * w, Math.sin(a) * h); g.stroke(); } for (let r = 30; r < w; r += 34) { g.beginPath(); for (let k = 0; k <= 9; k++) { const a = k / 9 * Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } }, 256, 256);
  for (const [x, y, z, ry, rz] of [[ARM_X - 0.6, 1.2, -0.42, 0, Math.PI / 2], [ROOM_X - 4.6, 3.4, -3.35, 0, -Math.PI / 2], [ROOM_X + 5.5, 1.05, -3.3, 0, Math.PI], [ARM_X + 0.36, 0.72, -0.56, 0, Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: web, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.geometry.translate(0.3, -0.3, 0); m.position.set(x, y, z); m.rotation.set(0, ry, rz); m.scale.setScalar(0.01); ROOM_G.add(m); ROOM_WEBS.push(m); }
  // el calendario de pared que pasa los años (2025 → 2030)
  { const [c, g] = canvas(384, 480); ROOM_CAL = { c, g, tex: cvTex(c), last: null }; box(ROOM_G, stdM('#08090E'), ROOM_X - 2.95, ROOM_X - 2.15, 1.55, 2.55, -3.38, -3.36); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.95), basic(col('#ffffff'), { map: ROOM_CAL.tex })); m.position.set(ROOM_X - 2.55, 2.05, -3.355); ROOM_G.add(m); }
  // el escritorio de la tarde con el calendario de mesa 365 DÍAS, el marcador y la lámpara
  box(ROOM_G, stdM('#6a4a30', { roughness: 0.6 }), DESK_X - 0.55, DESK_X + 0.55, DESK_TOP - 0.04, DESK_TOP, -0.75, -0.05);
  for (const [dx, dz] of [[-0.5, -0.7], [0.5, -0.7], [-0.5, -0.1], [0.5, -0.1]]) box(ROOM_G, stdM('#4a321e'), DESK_X + dx - 0.025, DESK_X + dx + 0.025, 0, DESK_TOP - 0.04, dz - 0.025, dz + 0.025);
  { const [c, g] = canvas(768, 640); DESK_CAL = { c, g, tex: cvTex(c), last: null };
    const st = new THREE.Group(); st.position.set(DESK_X + 0.05, DESK_TOP, -0.42); st.rotation.x = -0.22; ROOM_G.add(st);
    box(st, stdM('#08090E'), -0.3, 0.3, 0, 0.5, -0.02, 0.0);
    const pg = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.47), stdM('#ffffff', { map: DESK_CAL.tex, roughness: 0.9, emissive: col('#ffffff'), emissiveMap: DESK_CAL.tex, emissiveIntensity: 0.18 })); pg.position.set(0, 0.25, 0.004); st.add(pg);
    for (let k = 0; k < 7; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 6, 12), stdM('#c8ccd4', { metalness: 0.9 })); ring.position.set(-0.24 + k * 0.08, 0.5, 0.0); ring.rotation.y = Math.PI / 2; st.add(ring); }
    DESK_CAL.stand = st; }
  cyl(ROOM_G, stdM('#08090E'), DESK_X - 0.38, DESK_TOP, DESK_TOP + 0.02, -0.55, 0.07, 0.07, 14); rod(ROOM_G, stdM('#08090E'), V3(DESK_X - 0.38, DESK_TOP, -0.55), V3(DESK_X - 0.32, DESK_TOP + 0.4, -0.5), 0.01, 6);
  { const sh = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.12, 16, 1, true), stdM('#FFE600', { side: THREE.DoubleSide, emissive: col('#ffb000'), emissiveIntensity: 0.4 })); sh.position.set(DESK_X - 0.28, DESK_TOP + 0.38, -0.48); sh.rotation.z = 0.6; ROOM_G.add(sh); }
  // rayo de sol de la tarde que entra por la ventana
  ROOM_SUN = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 4.2), new THREE.MeshBasicMaterial({ map: SOFT, color: col('#ffc060'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  ROOM_SUN.position.set(ROOM_X + 1.6, 1.4, -1.8); ROOM_SUN.rotation.set(0.0, 0.3, 0.55); ROOM_SUN.renderOrder = 5; ROOM_G.add(ROOM_SUN);
  // lámpara de pie con pantalla roja
  cyl(ROOM_G, metalM, ROOM_X - 1.3, 0, 1.6, -1.9, 0.02, 0.02, 8); cyl(ROOM_G, stdM('#FF1E27', { emissive: col('#ff1e27'), emissiveIntensity: 0.8, side: THREE.DoubleSide }), ROOM_X - 1.3, 1.5, 1.82, -1.9, 0.26, 0.16, 18); glowSprite(ROOM_G, ROOM_X - 1.3, 1.6, -1.9, 1.6, '#ff3a3a', 0.45);
  // póster «NO MOLESTAR» y calendario sin tachar
  
  plane(ROOM_G, labelTex([{ t: 'ALGÚN', size: 70, y: 70, c: '#F5F0E8' }, { t: 'DÍA…', size: 90, y: 170, c: '#FFE600' }], 300, 230, { bg: '#1a1c22' }), 0.6, 0.46, ROOM_X - 0.9, 2.2, -3.38);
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

// ------------------------------------------------------------------ 7e. la cima de la torre construida en 5 años: azotea dorada al atardecer, helipuerto, letras «TU NEGOCIO», mancuernas, guitarra, la ciudad abajo
const ROOF_G = new THREE.Group(); scene.add(ROOF_G);
const TOWER = new THREE.Group(); ROOF_G.add(TOWER);         // todo lo que sube con la torre
const ROOF_Y = 0;                                         // el piso de la azotea (la torre crece por debajo)
let ROOF_SIGN = [], ROOF_GUITAR = null, ROOF_DB = null, ROOF_FLAG = null, ROOF_SUN = null;
{
  // la torre: columna de vidrio dorado con kintsugi que baja hasta la calle
  const glass = windowsTex(77, 0.7, '#ffd890', '#ffe8b0', 10, 40); glass.wrapS = glass.wrapT = THREE.RepeatWrapping; glass.repeat.set(2, 6);
  const tw = new THREE.Mesh(new THREE.BoxGeometry(9, 60, 6), new THREE.MeshStandardMaterial({ color: col('#3a2a18'), map: glass, emissive: col('#ffffff'), emissiveMap: glass, emissiveIntensity: 0.5, roughness: 0.3, metalness: 0.6 }));
  tw.position.set(ROOF_X + 1.0, -30.05, -1.8); TOWER.add(tw);
  for (let k = 0; k < 7; k++) { const vein = new THREE.Mesh(new THREE.BoxGeometry(0.06, 60, 0.02), basic(col('#FFB703'))); vein.position.set(ROOF_X - 3.0 + k * 1.3 + 0.3 * Math.sin(k * 3), -30, 1.21); vein.rotation.z = 0.05 * Math.sin(k * 7); TOWER.add(vein); }
  // piso de la azotea, borde y barandal de vidrio
  const deck = flatTex((g, w, h) => { g.fillStyle = '#5a4a3a'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = x % 64 ? '#6a5640' : '#584632'; g.fillRect(x, 0, 30, h); } g.fillStyle = 'rgba(0,0,0,0.2)'; for (let y = 0; y < h; y += 128) g.fillRect(0, y, w, 3); }, 512, 512);
  deck.wrapS = deck.wrapT = THREE.RepeatWrapping; deck.repeat.set(5, 3);
  box(TOWER, stdM('#ffffff', { map: deck, roughness: 0.7 }), ROOF_X - 3.5, ROOF_X + 5.5, ROOF_Y - 0.1, ROOF_Y, -4.8, 1.2);
  box(TOWER, stdM('#2a2018', { metalness: 0.4 }), ROOF_X - 3.5, ROOF_X + 5.5, ROOF_Y, ROOF_Y + 0.25, 1.1, 1.25);
  const gl = new THREE.MeshStandardMaterial({ color: col('#ffe8b0'), transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.2, depthWrite: false });
  box(TOWER, gl, ROOF_X - 3.5, ROOF_X + 5.5, ROOF_Y + 0.25, ROOF_Y + 1.15, 1.15, 1.19);
  box(TOWER, goldM, ROOF_X - 3.5, ROOF_X + 5.5, ROOF_Y + 1.15, ROOF_Y + 1.2, 1.12, 1.22);
  box(TOWER, gl, ROOF_X - 3.5, ROOF_X + 5.5, ROOF_Y + 0.25, ROOF_Y + 1.15, -4.8, -4.76); box(TOWER, goldM, ROOF_X - 3.5, ROOF_X + 5.5, ROOF_Y + 1.15, ROOF_Y + 1.2, -4.82, -4.74);
  // helipuerto con la H
  const hp = new THREE.Mesh(new THREE.CircleGeometry(1.4, 40), stdM('#ffffff', { map: flatTex((g, w, h) => { g.fillStyle = '#2a2a30'; g.fillRect(0, 0, w, h); g.strokeStyle = '#FFE600'; g.lineWidth = 18; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 20, 0, 7); g.stroke(); g.fillStyle = '#F5F0E8'; g.font = `900 220px ${W_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', w / 2, h / 2 + 10); }, 512, 512), roughness: 0.8 }));
  hp.rotation.x = -Math.PI / 2; hp.position.set(ROOF_X + 3.6, ROOF_Y + 0.005, -2.4); TOWER.add(hp);
  // las letras doradas «TU NEGOCIO» sobre su estructura
  const letters = 'TU NEGOCIO'.split('');
  letters.forEach((ch, i) => { if (ch === ' ') return; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.8), new THREE.MeshBasicMaterial({ map: labelTex([{ t: ch, size: 210, y: 140, c: '#fff6d8', shadow: '#FFB703', blur: 30, stroke: '#FFB703', lw: 10 }], 256, 300, { bg: 'rgba(0,0,0,0)' }), transparent: true, toneMapped: false, depthWrite: false })); m.position.set(ROOF_X - 2.6 + i * 0.6, ROOF_Y + 2.45, -4.2); TOWER.add(m); ROOF_SIGN.push(m); });
  for (let x = -2.9; x <= 3.0; x += 0.6) rod(TOWER, metalM, V3(ROOF_X + x, ROOF_Y, -4.3), V3(ROOF_X + x, ROOF_Y + 2.0, -4.3), 0.025, 6);
  box(TOWER, metalM, ROOF_X - 3.0, ROOF_X + 3.1, ROOF_Y + 1.98, ROOF_Y + 2.04, -4.34, -4.26);
  // mancuernas y banco (el cuerpo), guitarra en su soporte (la habilidad)
  ROOF_DB = new THREE.Group(); ROOF_DB.position.set(ROOF_X - 2.3, ROOF_Y, -1.7); TOWER.add(ROOF_DB);
  box(ROOF_DB, stdM('#1a1c22'), -0.6, 0.6, 0.38, 0.46, -0.18, 0.18); for (const dx of [-0.5, 0.5]) box(ROOF_DB, metalM, dx - 0.03, dx + 0.03, 0, 0.38, -0.03, 0.03);
  for (const dz of [-0.45, 0.45]) { rod(ROOF_DB, metalM, V3(-0.35, 0.1, dz), V3(0.35, 0.1, dz), 0.015, 6); for (const dx of [-0.28, 0.28]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 16), stdM('#FFB703', { metalness: 0.8, roughness: 0.3 })); p.rotation.z = Math.PI / 2; p.position.set(dx, 0.1, dz); ROOF_DB.add(p); } }
  ROOF_GUITAR = new THREE.Group(); ROOF_GUITAR.position.set(ROOF_X + 1.65, ROOF_Y, -2.9); TOWER.add(ROOF_GUITAR);
  { const bodyM = stdM('#c8401e', { roughness: 0.35, metalness: 0.2 }); const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), bodyM); b1.scale.set(1, 1.1, 0.3); b1.position.y = 0.45; ROOF_GUITAR.add(b1); const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 12), bodyM); b2.scale.set(1, 1.1, 0.3); b2.position.y = 0.72; ROOF_GUITAR.add(b2); box(ROOF_GUITAR, stdM('#3a2010'), -0.025, 0.025, 0.8, 1.35, -0.02, 0.02); box(ROOF_GUITAR, stdM('#1a1010'), -0.04, 0.04, 1.35, 1.45, -0.02, 0.02); const hole = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), basic(col('#1a0a04'))); hole.position.set(0, 0.6, 0.065); ROOF_GUITAR.add(hole); rod(ROOF_GUITAR, metalM, V3(-0.15, 0, 0.1), V3(0, 0.4, 0), 0.01, 4); rod(ROOF_GUITAR, metalM, V3(0.15, 0, 0.1), V3(0, 0.4, 0), 0.01, 4); }
  // bandera y aires acondicionados, maceteros con olivos
  ROOF_FLAG = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55, 12, 1), new THREE.MeshStandardMaterial({ map: labelTex([{ t: 'AÑO 5', size: 120, y: 110, c: '#08090E' }], 384, 230, { bg: '#FFE600' }), side: THREE.DoubleSide, roughness: 0.8 }));
  rod(TOWER, metalM, V3(ROOF_X + 4.9, ROOF_Y, -3.9), V3(ROOF_X + 4.9, ROOF_Y + 3.2, -3.9), 0.025, 6); ROOF_FLAG.position.set(ROOF_X + 5.36, ROOF_Y + 2.9, -3.9); TOWER.add(ROOF_FLAG);
  for (const x of [ROOF_X - 3.0, ROOF_X + 4.9]) { box(TOWER, stdM('#c8ccd4', { metalness: 0.6 }), x - 0.35, x + 0.35, ROOF_Y, ROOF_Y + 0.7, -3.4, -2.8); cyl(TOWER, stdM('#2a2e36'), x, ROOF_Y + 0.7, ROOF_Y + 0.72, -3.1, 0.22, 0.22, 16); }
  for (const x of [ROOF_X - 3.0, ROOF_X + 3.6]) { box(TOWER, stdM('#3a3028'), x - 0.3, x + 0.3, ROOF_Y, ROOF_Y + 0.45, 0.55, 0.95); cyl(TOWER, stdM('#5a3a20'), x, ROOF_Y + 0.45, ROOF_Y + 1.0, 0.75, 0.03, 0.04, 6); const cr = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), stdM('#7a8a4a', { roughness: 0.9 })); cr.position.set(x, ROOF_Y + 1.2, 0.75); cr.scale.y = 0.8; TOWER.add(cr); }
  // la ciudad abajo, en capas, y el sol del atardecer
  skyline(ROOF_G, ROOF_X - 70, ROOF_X + 70, -40, 5, 5, 24, 0.55);
  skyline(ROOF_G, ROOF_X - 90, ROOF_X + 90, -80, 9, 10, 40, 0.4);
  { const g = new THREE.Group(); g.position.y = -38; ROOF_G.add(g); skyline(g, ROOF_X - 60, ROOF_X + 60, -18, 13, 6, 26, 0.6); ROOF_G.userData.low = g; }
  ROOF_SUN = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: col('#ffb84a'), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); ROOF_SUN.position.set(ROOF_X + 30, 6, -150); ROOF_SUN.scale.setScalar(60); ROOF_G.add(ROOF_SUN);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(7, 40), basic(col('#fff0c0'))); disc.position.set(ROOF_X + 30, 6, -151); ROOF_G.add(disc);
}
let rfSun, rfKey, rfFill;
{ rfSun = new THREE.DirectionalLight(col('#ffc070'), 0); rfSun.position.set(ROOF_X + 30, 10, -40); rfSun.target.position.set(ROOF_X, 0, 0); ROOF_G.add(rfSun, rfSun.target); rfKey = plight(ROOF_G, '#ffd090', 0, 9, ROOF_X + 1.5, 2.6, 2.0); rfFill = plight(ROOF_G, '#a080ff', 0, 10, ROOF_X - 3, 2.5, 1.5); }

// ------------------------------------------------------------------ 7f. la escalera del principiante: escalones de neón en la ciudad nocturna, MES 1 → MES 6 → MES 12, los neones VERGÜENZA y PÁNICO
const STAIRS_G = new THREE.Group(); scene.add(STAIRS_G);
const ST_RUN = 0.4, ST_RISE = 0.18, ST_N = 20, ST_X0 = STAIRS_X + 0.6;            // primer escalón en ST_X0
let MES = [], NEONS = [], MASK = null, ST_STEPS = [];
function stairY(x) { if (x < ST_X0) return 0; const k = Math.floor((x - ST_X0) / ST_RUN) + 1; return Math.min(ST_N, k) * ST_RISE; }
{
  // la plaza de abajo: asfalto mojado con reflejos
  const asph = flatTex((g, w, h) => { g.fillStyle = '#12141c'; g.fillRect(0, 0, w, h); const r = mulberry32(3); for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,230,0' : '30,91,255'},${0.05 * r()})`; g.fillRect(r() * w, r() * h, 6 + r() * 30, 2); } }, 512, 512);
  asph.wrapS = asph.wrapT = THREE.RepeatWrapping; asph.repeat.set(6, 3);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), stdM('#ffffff', { map: asph, roughness: 0.25, metalness: 0.4 })); fl.rotation.x = -Math.PI / 2; fl.position.set(STAIRS_X + 6, 0, -3); STAIRS_G.add(fl);
  // los escalones: bloques de concreto con borde de neón (amarillo → oro)
  for (let k = 0; k < ST_N; k++) {
    const x0 = ST_X0 + k * ST_RUN, top = (k + 1) * ST_RISE, u = k / (ST_N - 1);
    const c = '#' + col('#FFE600').lerp(col('#FFB703'), u).getHexString();
    box(STAIRS_G, stdM('#2a2c34', { roughness: 0.6 }), x0, k === ST_N - 1 ? x0 + 3.0 : x0 + ST_RUN, 0, top, -1.4, 0.7);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 2.1), basic(col(c))); edge.position.set(x0 + 0.015, top + 0.005, -0.35); STAIRS_G.add(edge); ST_STEPS.push(edge);
    glowSprite(STAIRS_G, x0 + 0.02, top + 0.02, 0.72, 0.5, c, 0.35);
  }
  // los carteles de los meses en el costado de la escalera
  for (const [k, txt] of [[3, 'MES 1'], [10, 'MES 6'], [ST_N - 1, 'MES 12']]) {
    const x = ST_X0 + k * ST_RUN + (k === ST_N - 1 ? 1.2 : 0.2), y = (k + 1) * ST_RISE;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.42), new THREE.MeshBasicMaterial({ map: labelTex([{ t: txt, size: 118, y: 96, c: '#08090E' }], 512, 196, { bg: '#FFE600' }), toneMapped: false }));
    m.position.set(x, y + 1.95, -1.2); STAIRS_G.add(m); rod(STAIRS_G, metalM, V3(x, y, -1.2), V3(x, y + 1.74, -1.2), 0.02, 6);
    const gl = glowSprite(STAIRS_G, x, y + 1.95, -1.1, 2.2, '#FFE600', 0.0); MES.push({ k, m, gl, x, y });
  }
  // los neones VERGÜENZA y PÁNICO colgados sobre los primeros escalones (revientan al pasar)
  for (const [x, y, txt] of [[ST_X0 - 0.7, 2.5, 'VERGÜENZA'], [ST_X0 + 1.1, 3.0, 'PÁNICO']]) {
    const g = new THREE.Group(); g.position.set(x, y, -1.0); STAIRS_G.add(g);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.5), new THREE.MeshBasicMaterial({ map: labelTex([{ t: txt, size: 150, y: 128, c: '#fff4f4', shadow: '#FF1E27', blur: 34, stroke: '#FF1E27', lw: 10 }], 1024, 256, { bg: 'rgba(0,0,0,0)' }), transparent: true, toneMapped: false, depthWrite: false }));
    g.add(m); const gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: col('#FF1E27'), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); gs.scale.set(3, 1.2, 1); g.add(gs);
    rod(g, metalM, V3(-0.8, 0.25, 0), V3(-0.8, 3, 0), 0.008, 4); rod(g, metalM, V3(0.8, 0.25, 0), V3(0.8, 3, 0), 0.008, 4);
    NEONS.push({ g, m, gs });
  }
  // la ciudad nocturna detrás: edificios con ventanas y anuncios cobalto/amarillos
  skyline(STAIRS_G, STAIRS_X - 30, STAIRS_X + 40, -14, 21, 8, 30, 0.5);
  skyline(STAIRS_G, STAIRS_X - 40, STAIRS_X + 50, -40, 33, 14, 50, 0.35);
  for (const [x, y, txt, c] of [[STAIRS_X - 4, 6, 'EMPIEZA', '#1E5BFF'], [STAIRS_X + 13, 8.5, 'DÍA 1', '#FFE600'], [STAIRS_X + 4, 10, 'SIN EGO', '#1E5BFF']]) neonSign(STAIRS_G, txt, x, y, -12.5, 4.2, 1.1, c, 190);
  // farolas de la plaza y vapor del suelo
  for (const x of [STAIRS_X - 3.5, STAIRS_X + 10.5]) { cyl(STAIRS_G, metalM, x, 0, 3.4, -1.9, 0.05, 0.06, 8); const lp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), basic(col('#ffe8b0'))); lp.position.set(x, 3.45, -1.9); STAIRS_G.add(lp); glowSprite(STAIRS_G, x, 3.45, -1.8, 1.8, '#ffd890', 0.45); }
  // la máscara/corona del EGO (3D cuando cae)
  MASK = new THREE.Group(); STAIRS_G.add(MASK); MASK.visible = false;
  { const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.14, 8, 1, true), stdM('#FFB703', { metalness: 0.9, roughness: 0.25, side: THREE.DoubleSide, emissive: col('#5a3a00'), emissiveIntensity: 0.4 })); MASK.add(crown);
    for (let k = 0; k < 8; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 4), goldM); const a = k / 8 * Math.PI * 2; sp.position.set(0.16 * Math.cos(a), 0.11, 0.16 * Math.sin(a)); MASK.add(sp); }
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.09), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'EGO', size: 90, y: 62, c: '#08090E' }], 256, 110, { bg: '#FFE600' }), toneMapped: false })); lab.position.set(0, 0.0, 0.17); MASK.add(lab); }
}
let saKey, saRim, saFill;
{ saKey = plight(STAIRS_G, '#ffe8a0', 0, 10, STAIRS_X + 1, 3.4, 2.2); saRim = plight(STAIRS_G, '#3a6aff', 0, 14, STAIRS_X - 2, 3, -3); saFill = plight(STAIRS_G, '#ffd070', 0, 12, STAIRS_X + 8, 5.5, 1.5); }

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
function project(v) { const p = v.clone().project(camera); return [VIEW.x0 + (p.x + 1) / 2 * VIEW.w, (VIEW.y0 || 0) + (1 - p.y) / 2 * (VIEW.h || H), p.z]; }
const S = (v) => project(v);
const MPU = 1.8 / RIG_H;

// ------------------------------------------------------------------ guion (tiempos de la voz en build/timeline.json)
let EV = null, SUBS = [];

const T = { END: 70.6, STATION: 9.06, CLASS: 17.84, PLUS5: 23.6, SPLIT: 28.6, STAIRS: 38.82, PICK: 52.26, PM: 56.4, AYER: 62.76, FINAL: 66.72 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['home', 0], ['station', 'STATION'], ['class', 'CLASS'], ['plus5', 'PLUS5'], ['split', 'SPLIT'], ['stairs', 'STAIRS'], ['pick', 'PICK'], ['pm', 'PM'], ['ayer', 'AYER'], ['roof', 'FINAL']];
function setAt(t) { let s = 'home'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { plus5: 1, pick: 1, ayer: 1 };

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
  // T6 E07: el abuelo de 25 con bastón, la patada, mirando el tren, señalando, la tiza, el viejo en el sillón, la flexión en la azotea, la corona del EGO, la insignia, firmar
  oldWalk: { lean: 34, head: 26, ua_l: 34, fa_l: 60, ua_r: 30, fa_r: 20, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  tallWalk: { lean: 2, head: -8, ua_l: 0, fa_l: 18, ua_r: 0, fa_r: 18, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  watch: { lean: 2, head: -6, ua_l: 8, fa_l: 20, ua_r: -8, fa_r: 18, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  pointBack: { lean: -4, head: -8, ua_l: 6, fa_l: 14, ua_r: 96, fa_r: 6, th_l: -8, sh_l: 0, th_r: 8, sh_r: 0 },
  chalk: { lean: 4, head: -14, ua_l: 6, fa_l: 30, ua_r: 120, fa_r: 30, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  oldSit: { lean: 30, head: 34, ua_l: 26, fa_l: 50, ua_r: 30, fa_r: 60, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  oldSigh: { lean: 18, head: -4, ua_l: 26, fa_l: 50, ua_r: 50, fa_r: 110, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  flex: { lean: -4, head: -12, ua_l: -96, fa_l: -96, ua_r: 96, fa_r: 96, th_l: -12, sh_l: 0, th_r: 12, sh_r: 0 },
  crownUp: { lean: -2, head: -6, ua_l: 150, fa_l: 70, ua_r: 150, fa_r: 70, th_l: -8, sh_l: 0, th_r: 8, sh_r: 0 },
  crownThrow: { lean: 12, head: 10, ua_l: 40, fa_l: 30, ua_r: 60, fa_r: 20, th_l: -10, sh_l: 0, th_r: 12, sh_r: -4 },
  badgeOn: { lean: -4, head: 14, ua_l: 60, fa_l: 110, ua_r: 6, fa_r: 18, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  climbW: { lean: 12, head: -10, ua_l: 0, fa_l: 30, ua_r: 0, fa_r: 30, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  sitPM: { lean: 8, head: -6, ua_l: 20, fa_l: 50, ua_r: 26, fa_r: 60, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  write: { lean: 16, head: 22, ua_l: 20, fa_l: 60, ua_r: 60, fa_r: 40, th_l: -6, sh_l: 0, th_r: 8, sh_r: 0 },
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
// ------------------------------------------------------------------ coreografía del héroe (T6 E07): el abuelo de 25 que patea el bastón, el andén del tren que «se le pasó», la pizarra de la matemática,
// el split (viejo en el sillón / en la cima de su torre), la corona del EGO que cae, la escalera MES 1 → MES 12, levantarse del sillón para firmar el DÍA 1 y la azotea final
const HU = { plan: null }, WK = { plan: null }, CL = { plan: null }, RI = { plan: null }, RF = { plan: null };
const HUN_X0 = HOME_X - 2.3, HUN_STRIDE = 0.32, WALK_STRIDE = 0.62, CLIMB_X0 = STAIRS_X, CLIMB_STRIDE = 0.4, RISE_STRIDE = 0.44, ROOF_X0 = ROOF_X - 1.7, ROOF_STRIDE = 0.62;
const KICK_T = () => EV.kick, CANE_DROP = () => EV.kick - 0.32;
const CROWN_UP = () => EV.ego - 0.5, CROWN_OFF = () => EV.ego - 0.35, CROWN_LAND = () => EV.ego + 0.05;
const STAND_T = () => EV.empiezala + 0.45, WRITE_T = () => EV.n365 + 0.02;
const HAND = { x: 0, y: 0, z: 0, ok: false };
let KICK_X = 0, WALK_X0 = 0;
function buildPlans() {
  HU.plan = walkPlan(EV.steps.hunch, HUN_X0, HUN_STRIDE, () => 0, true);
  KICK_X = hipOf(HU.plan, EV.steps.hunch[0] + EV.steps.hunch[1] * EV.steps.hunch[2] + 0.4).x;
  WALK_X0 = KICK_X + 0.1;
  WK.plan = walkPlan(EV.steps.walk, WALK_X0, WALK_STRIDE, () => 0, true);
  CL.plan = walkPlan(EV.steps.climb, CLIMB_X0, CLIMB_STRIDE, stairY, true);
  RI.plan = walkPlan(EV.steps.rise, ARM_X + 0.2, RISE_STRIDE, () => 0, true);
  RF.plan = walkPlan(EV.steps.roof, ROOF_X0, ROOF_STRIDE, () => 0, true);
}
// la torre sube con él (split derecho): de la calle a la cima en dos segundos
const towerY = (t) => -14 * (1 - easeInOut(prog(t, T.SPLIT + 0.2, EV.cuerpo - 0.2)));
// brillo kintsugi: en la cima de la torre, desde la insignia DÍA 1, al firmar y en la azotea final
function kin(t, side) {
  if (side === 'L') return 0;
  if (side === 'R') return 0.35 + 0.65 * smooth(prog(t, EV.cuerpo - 0.3, EV.cuerpo + 0.4));
  if (t >= T.STAIRS && t < T.PICK) return 0.25 * smooth(prog(t, EV.principiante, EV.principiante + 0.5)) + 0.75 * smooth(prog(t, EV.llegaste - 0.3, EV.llegaste + 0.5));
  if (t >= T.PM && t < T.AYER) return smooth(prog(t, WRITE_T() + 0.4, EV.gracias + 0.3));
  if (t >= T.FINAL) return 1;
  return 0;
}
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0, cane: 0, crown: 0, crownLift: 0, badge: 0, beard: 0, old: 0, chalk: false, marker: false, sweat: 0 });
function heroAt(t, set, side) {
  const r = ACT0();
  let p, x, y = null, z = HZ;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'split' && side === 'L') set = 'splitL';
  if (set === 'split' && side === 'R') set = 'splitR';
  if (set === 'home') {
    // 25 años y camina como de 98: encorvado, pasitos cortos, el bastón; lo deja caer, lo patea y se yergue
    z = 0; r.pull = 0.12;
    const hEnd = EV.steps.hunch[0] + EV.steps.hunch[1] * (EV.steps.hunch[2] + 0.8);
    if (t < hEnd) {
      const o = walkActor(r, HU.plan, t, PS.oldWalk); x = o.x; y = o.y - 0.05; p = o.p; p.lean = 34; p.head = 26 + 3 * Math.sin(t * 5);
      r.cane = 1; r.ikW.push({ side: 'r', amt: 1, w: V3(x + 0.3, 0.8 + 0.02 * Math.sin(t * 6), 0.02) }); r.mood = 'tired';
    } else if (t < KICK_T() + 0.35) {
      x = KICK_X; const u0 = prog(t, hEnd, CANE_DROP()), u1 = prog(t, CANE_DROP() + 0.05, KICK_T() - 0.05), u2 = prog(t, KICK_T() - 0.05, KICK_T() + 0.1);
      p = mix(mix(PS.oldWalk, PS.stand, smooth(u0)), PS.chamber, smooth(u1)); if (t >= KICK_T() - 0.05) p = mix(PS.chamber, PS.kick, smooth(u2));
      p.lean = lerp(34, p.lean, smooth(u0)); y = supportDepth(p) + 0.02; r.legW.push({ side: 'l', amt: 1, w: V3(x - 0.05, 0, z) });
      r.cane = t < CANE_DROP() ? 1 : 0; if (r.cane) r.ikW.push({ side: 'r', amt: 1 - u0, w: V3(x + 0.3, 0.8, 0.02) });
      r.mood = t < CANE_DROP() ? 'tired' : 'fierce';
    } else {
      const o = walkActor(r, WK.plan, t, PS.tallWalk); x = o.x; y = o.y; p = o.p;
      if (t < EV.steps.walk[0]) { const u = smooth(prog(t, KICK_T() + 0.35, KICK_T() + 0.7)); p = mix(PS.kick, breathe(PS.power, t, 0.4), u); y = supportDepth(p) + 0.02; plant(x, 0, z); r.legW.splice(0, 2); }
      const wEnd = EV.steps.walk[0] + EV.steps.walk[1] * (EV.steps.walk[2] + 0.8);
      if (t >= EV.abuelo - 0.2) { const u = smooth(prog(t, EV.abuelo - 0.2, EV.abuelo + 0.1)); p = mix(p, breathe(PS.shrug, t, 0.4), u * (t > wEnd ? 1 : 0.6)); }
      r.mood = t >= EV.abuelo ? 'smug' : 'proud';
    }
  } else if (set === 'station') {
    // en el andén: mira pasar el tren, gira hacia el siguiente que ya llega y lo señala; se ríe de la excusa barata
    x = STATION_X + 0.3; z = 0.2; r.pull = 0.1;
    p = breathe(PS.watch, t, 0.5);
    const turn = t >= EV.tren + 0.35; r.fs = turn ? -1 : 1;
    if (t >= EV.toalla && t < EV.tren + 0.35) p.head = -6 + 10 * Math.sin((t - EV.toalla) * 2.2);
    if (turn) p = mix(p, breathe(PS.pointBack, t, 0.4), smooth(prog(t, EV.tren + 0.45, EV.tren + 0.75)) * (1 - smooth(prog(t, EV.barata - 0.3, EV.barata))));
    if (t >= EV.barata - 0.1) p = mix(p, breathe(PS.laugh, t, 0.8), smooth(prog(t, EV.barata - 0.1, EV.barata + 0.15)));
    y = supportDepth(p) + 0.02; plant(x, 0, z);
    r.mood = t >= EV.barata - 0.1 ? 'laughing' : turn ? 'excited' : t >= EV.paso ? 'unsure' : 'calm';
  } else if (set === 'class') {
    // junto a la pizarra con la tiza: escribe la cuenta; en el silencio se queda helado
    x = BOARD_X0 - 0.35; z = -1.7; r.pull = 0.1; r.chalk = true;
    p = breathe(t < EV.escucha + 0.4 ? PS.stand : PS.chalk, t, 0.4);
    if (t >= EV.escucha && t < EV.escucha + 0.4) p = mix(PS.stand, PS.chalk, smooth(prog(t, EV.escucha, EV.escucha + 0.4)));
    const cur = chalkCursor(t);
    if (t >= EV.escucha + 0.2) r.ikW.push({ side: 'r', amt: smooth(prog(t, EV.escucha + 0.2, EV.escucha + 0.5)), w: V3(Math.min(cur.x, BOARD_X0 + 0.45) + 0.02 * Math.sin(t * 30), cur.y + 0.02 * Math.sin(t * 23), BOARD_Z + 0.04) });
    y = supportDepth(p) + 0.02; plant(x, 0, z);
    r.mood = t >= EV.sil[0] ? 'shock' : t >= EV.doler ? 'fierce' : 'focus';
  } else if (set === 'splitL') {
    // el mismo sillón, cinco años después: canas, barba, bastón; «ay, ya es muy tarde»
    x = ARM_X + 0.02; z = 0; r.pull = 0.2;
    p = breathe(PS.oldSit, t, 0.3);
    if (t >= EV.ay - 0.15) p = mix(p, breathe(PS.oldSigh, t, 0.3), smooth(prog(t, EV.ay - 0.15, EV.ay + 0.2)));
    y = ARM_SEAT + 0.04; r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.55, 0, z) }, { side: 'l', amt: 1, w: V3(x + 0.48, 0, z) });
    r.old = smooth(prog(t, T.SPLIT, EV.querias)); r.beard = r.old; r.mood = t >= EV.ay ? 'moan' : 'numb';
  } else if (set === 'splitR') {
    // en la cima de su torre: el cuerpo (flexión), el negocio (puño a las letras), la habilidad (señala la guitarra)
    x = ROOF_X + 0.1; z = 0; r.pull = 0.1;
    p = breathe(PS.stand, t, 0.5); y = null;
    if (t >= EV.cuerpo - 0.15) p = mix(p, breathe(PS.flex, t, 0.4), smooth(prog(t, EV.cuerpo - 0.15, EV.cuerpo + 0.1)) * (1 - smooth(prog(t, EV.negocio - 0.15, EV.negocio))));
    if (t >= EV.negocio - 0.15) p = mix(p, breathe(PS.fistUp, t, 0.4), smooth(prog(t, EV.negocio - 0.15, EV.negocio + 0.1)) * (1 - smooth(prog(t, EV.habilidad - 0.15, EV.habilidad))));
    if (t >= EV.habilidad - 0.15) p = mix(p, breathe(PS.point, t, 0.4), smooth(prog(t, EV.habilidad - 0.15, EV.habilidad + 0.1)) * (1 - smooth(prog(t, EV.querias + 0.4, EV.querias + 0.8))));
    if (t >= EV.querias + 0.4) p = mix(p, breathe(PS.power, t, 0.4), smooth(prog(t, EV.querias + 0.4, EV.querias + 0.8)));
    const ty = towerY(t); y = supportDepth(p) + 0.02 + ty; plant(x, ty, z);
    r.mood = t >= EV.cuerpo ? 'proud' : 'smug';
  } else if (set === 'stairs') {
    // primerísimo plano: se quita la corona-máscara del EGO y la tira; se pone la insignia DÍA 1 · PRINCIPIANTE y sube de perfil
    z = 0; r.pull = 0.1;
    if (t < EV.steps.climb[0] - 0.1) {
      x = CLIMB_X0 - 0.05; p = breathe(PS.stand, t, 0.4); p.head = 16; p.lean = 8;
      r.crown = t < CROWN_OFF() + 0.12 ? 1 : 0;
      if (t >= CROWN_UP() - 0.3 && t < CROWN_OFF() + 0.15) { const u = smooth(prog(t, CROWN_UP() - 0.3, CROWN_UP())); p = mix(p, PS.crownUp, u); r.crownLift = 0.12 * smooth(prog(t, CROWN_UP(), CROWN_OFF())); }
      if (t >= CROWN_OFF()) { const u = smooth(prog(t, CROWN_OFF(), CROWN_OFF() + 0.15)) * (1 - smooth(prog(t, (EV.verguenza - 0.22) - 0.3, (EV.verguenza - 0.22)))); p = mix(p, PS.crownThrow, u); }
      if (t >= CROWN_LAND()) { p.head = lerp(16, -8, smooth(prog(t, CROWN_LAND(), CROWN_LAND() + 0.4))); p.lean = lerp(8, 0, smooth(prog(t, CROWN_LAND(), CROWN_LAND() + 0.4))); }
      if (t >= (EV.verguenza - 0.22) - 0.3) p = mix(p, breathe(PS.badgeOn, t, 0.4), smooth(prog(t, (EV.verguenza - 0.22) - 0.3, (EV.verguenza - 0.22))) * (1 - smooth(prog(t, EV.principiante - 0.1, EV.principiante + 0.3))));
      if (t >= EV.principiante - 0.1) p = mix(p, breathe(PS.power, t, 0.4), smooth(prog(t, EV.principiante - 0.1, EV.principiante + 0.3)));
      y = supportDepth(p) + 0.02; plant(x, 0, z, -0.06, 0.07);
      r.mood = t < CROWN_OFF() ? 'grumpy' : t < (EV.verguenza - 0.22) ? 'fierce' : t >= EV.principiante ? 'proud' : 'unsure';
    } else {
      const o = walkActor(r, CL.plan, t, PS.climbW); x = o.x; y = o.y; p = o.p; p.lean = 12;
      const cEnd = EV.steps.climb[0] + EV.steps.climb[1] * (EV.steps.climb[2] + 0.8);
      if (t >= EV.llegaste - 0.05) { const u = smooth(prog(t, Math.max(EV.llegaste - 0.05, cEnd - 0.2), Math.max(EV.llegaste + 0.3, cEnd + 0.1))); p = mix(p, breathe(PS.victory, t, 0.6), u); }
      r.mood = t >= EV.llegaste ? 'excited' : 'fierce';
    }
    r.badge = t >= (EV.verguenza - 0.22) ? 1 + smooth(prog(t, EV.principiante, EV.principiante + 0.4)) : 0;
  } else if (set === 'pm') {
    // la tarde entra por la ventana: se levanta del mismo sillón, camina al escritorio y firma DÍA 1 en el calendario de 365 días
    z = 0; r.pull = 0.16;
    if (t < STAND_T()) {
      x = ARM_X + 0.02; p = breathe(PS.sitPM, t, 0.3); y = ARM_SEAT + 0.04; r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.55, 0, z) }, { side: 'l', amt: 1, w: V3(x + 0.48, 0, z) });
      r.mood = 'focus';
    } else if (t < EV.steps.rise[0]) {
      const u = smooth(prog(t, STAND_T(), EV.steps.rise[0])); x = lerp(ARM_X + 0.02, ARM_X + 0.2, u);
      p = mix(PS.sitPM, PS.tallWalk, u); p.lean = lerp(8, 24, Math.sin(Math.PI * u)); y = lerp(ARM_SEAT + 0.04, supportDepth(PS.tallWalk) + 0.02, u);
      r.legW.push({ side: 'r', amt: 1, w: V3(lerp(ARM_X + 0.57, ARM_X + 0.34, u), 0, z) }, { side: 'l', amt: 1, w: V3(lerp(ARM_X + 0.5, ARM_X + 0.1, u), 0, z) }); r.mood = 'fierce';
    } else {
      const o = walkActor(r, RI.plan, t, PS.tallWalk); x = o.x; y = o.y; p = o.p;
      const rEnd = EV.steps.rise[0] + EV.steps.rise[1] * (EV.steps.rise[2] + 0.8);
      if (t >= rEnd - 0.2) {
        const u = smooth(prog(t, rEnd - 0.2, WRITE_T())); p = mix(p, breathe(PS.write, t, 0.3), u); r.marker = true;
        const wp = writePoint(t); r.ikW.push({ side: 'r', amt: u, w: wp });
      }
      r.mood = t >= EV.gracias - 0.1 ? 'proud' : 'fierce';
    }
  } else if (set === 'roof') {
    // la azotea dorada: camina de perfil hacia el borde y alza los brazos en el golpe final
    z = 0;
    const o = walkActor(r, RF.plan, t, PS.tallWalk); x = o.x; y = o.y; p = o.p; r.mood = 'proud';
    if (t >= EV.final - 0.25) { const u = smooth(prog(t, EV.final - 0.25, EV.final + 0.1)); p = mix(p, breathe(PS.victory, t, 0.6), u); r.mood = 'excited'; }
  } else { x = 0; y = 1; r.alpha = 0; p = PS.stand; }
  if (!FLAT[set]) { const g = kin(t, side); r.cracks = 1.8 * g; r.spark = g; r.gold = 0.12 * g; }
  r.pose = p; r.plan = null;
  if (y === null) y = supportDepth(p) + 0.022;
  r.hip = V3(x, y, z);
  return r;
}
// el cursor de la tiza (lo escrito en la pizarra) y el punto donde firma el calendario
function chalkCursor(t) {
  const L = chalkLines(t); let c = { x: BOARD_X0 + 0.3, y: BOARD_Y1 - 0.25 };
  for (const l of L) if (l.u > 0) c = { x: BOARD_X0 + 0.25 + (BOARD_X1 - BOARD_X0 - 0.5) * l.w * l.u, y: BOARD_Y1 - (l.y / 600) * (BOARD_Y1 - BOARD_Y0) };
  return c;
}
function writePoint(t) {
  const st = DESK_CAL.stand, u = prog(t, WRITE_T(), WRITE_T() + 1.6);
  const lx = -0.17 + 0.12 * u + 0.025 * Math.sin(u * 40), ly = 0.33 + 0.02 * Math.sin(u * 23);
  const p = V3(lx, ly, 0.02); st.updateMatrixWorld(true); return p.applyMatrix4(st.matrixWorld);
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

// ------------------------------------------------------------------ objetos 2D: el bastón, la corona-máscara del EGO, la insignia DÍA 1, la barba y las canas, la tiza y el marcador
function cane2D(J, ppm) {
  const h = J.ha_r, L = 0.8 * ppm;
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#5a3418'; ctx.lineWidth = Math.max(3, ppm * 0.026);
  ctx.beginPath(); ctx.moveTo(h[0], h[1] + L); ctx.lineTo(h[0], h[1] - ppm * 0.02); ctx.arc(h[0] + J.f * ppm * 0.06, h[1] - ppm * 0.02, ppm * 0.06, Math.PI, J.f > 0 ? 0 : Math.PI * 2, J.f < 0); ctx.stroke();
  ctx.strokeStyle = '#111'; ctx.lineWidth = Math.max(4, ppm * 0.03); ctx.beginPath(); ctx.moveTo(h[0], h[1] + L - ppm * 0.03); ctx.lineTo(h[0], h[1] + L); ctx.stroke();
  ctx.restore();
}
function crown2D(J, ppm, lift) {
  const hr = J.hr, x = J.head[0], y = J.head[1] - hr * 0.95 - lift * ppm, w = hr * 1.5, h = hr * 0.7;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.08 * J.f);
  ctx.fillStyle = '#FFB703'; ctx.strokeStyle = '#08090E'; ctx.lineWidth = Math.max(3, hr * 0.08);
  ctx.beginPath(); ctx.moveTo(-w / 2, h * 0.3); for (let k = 0; k <= 4; k++) { const px = -w / 2 + k * w / 4; ctx.lineTo(px, -h * 0.55); if (k < 4) ctx.lineTo(px + w / 8, 0); } ctx.lineTo(w / 2, h * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFE600'; ctx.fillRect(-w * 0.36, h * 0.0, w * 0.72, h * 0.42); ctx.strokeRect(-w * 0.36, h * 0.0, w * 0.72, h * 0.42);
  ctx.fillStyle = '#08090E'; ctx.font = `900 ${Math.round(h * 0.38)}px ${W_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('EGO', 0, h * 0.22);
  for (const k of [-1, 0, 1]) { ctx.fillStyle = k ? '#FF1E27' : '#1E5BFF'; ctx.beginPath(); ctx.arc(k * w * 0.3, -h * 0.18, hr * 0.07, 0, 7); ctx.fill(); }
  ctx.restore();
}
function badge2D(J, ppm, v, t) {
  const x = lerp(J.neck[0], J.hip[0], 0.32) + J.f * ppm * 0.02, y = lerp(J.neck[1], J.hip[1], 0.32), w = ppm * 0.3, h = ppm * 0.13;
  const glow = clamp(v - 1);
  ctx.save();
  if (glow > 0.01) { ctx.globalCompositeOperation = 'lighter'; const R = ppm * (0.25 + 0.1 * Math.sin(t * 6)) * glow, g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(255,200,80,${0.8 * glow})`); g.addColorStop(0.5, `rgba(61,116,255,${0.35 * glow})`); g.addColorStop(1, 'rgba(30,91,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2); ctx.globalCompositeOperation = 'source-over'; }
  ctx.translate(x, y); ctx.rotate(-0.06 * J.f);
  ctx.fillStyle = glow > 0.5 ? '#FFB703' : '#F5F0E8'; ctx.strokeStyle = '#1E5BFF'; ctx.lineWidth = Math.max(2, ppm * 0.01); rrect(ctx, -w / 2, -h / 2, w, h, h * 0.2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#08090E'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.round(h * 0.42)}px ${W_FONT}`; ctx.fillText('DÍA 1', 0, -h * 0.17); ctx.font = `800 ${Math.round(h * 0.24)}px ${W_FONT}`; ctx.fillText('PRINCIPIANTE', 0, h * 0.24);
  ctx.restore();
}
function beard2D(J, a) {
  if (a <= 0.02) return;
  const hr = J.hr, x = J.head[0], y = J.head[1], f = J.f;
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = '#e8ecf4'; ctx.fillStyle = '#e8ecf4'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, hr * 0.06);
  ctx.beginPath(); ctx.moveTo(x + f * hr * 0.05, y + hr * 0.25); ctx.quadraticCurveTo(x + f * hr * 0.45, y + hr * 1.35 * a, x + f * hr * 0.85, y + hr * 0.3); ctx.quadraticCurveTo(x + f * hr * 0.5, y + hr * 0.55, x + f * hr * 0.05, y + hr * 0.25); ctx.fill();
  for (let k = 0; k < 6; k++) { const px = x + f * hr * (0.15 + k * 0.12); ctx.beginPath(); ctx.moveTo(px, y + hr * 0.5); ctx.lineTo(px + f * hr * 0.03, y + hr * (0.75 + 0.35 * a)); ctx.stroke(); }
  // canas: mechones blancos sobre la cabeza y cejas pobladas
  for (let k = 0; k < 5; k++) { const ang = -Math.PI / 2 - f * (0.9 - k * 0.35); ctx.beginPath(); ctx.moveTo(x + Math.cos(ang) * hr * 0.95, y + Math.sin(ang) * hr * 0.95); ctx.lineTo(x + Math.cos(ang) * hr * 1.18, y + Math.sin(ang) * hr * 1.18 - hr * 0.05); ctx.stroke(); }
  ctx.lineWidth = Math.max(3, hr * 0.1); ctx.beginPath(); ctx.moveTo(x + f * hr * 0.22, y - hr * 0.38); ctx.lineTo(x + f * hr * 0.62, y - hr * 0.32); ctx.stroke();
  ctx.restore();
}
function stick2D(J, ppm, c, len = 0.08, wd = 0.014) {
  const h = J.ha_r; ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = c; ctx.lineWidth = Math.max(3, ppm * wd);
  ctx.beginPath(); ctx.moveTo(h[0] - J.f * ppm * 0.01, h[1] + ppm * 0.02); ctx.lineTo(h[0] + J.f * ppm * len * 0.5, h[1] - ppm * len * 0.8); ctx.stroke(); ctx.restore();
}

// ------------------------------------------------------------------ la pizarra: la matemática que se escribe con tiza
function chalkLines(t) {
  return [
    { txt: 'MATEMÁTICA SIMPLE', y: 110, size: 86, w: 0.55, u: prog(t, EV.matematica - 0.1, EV.matematica + 0.8), c: '#F5F0E8', line: true },
    { txt: 'DENTRO DE 5 AÑOS…', y: 260, size: 80, w: 0.52, u: prog(t, EV.dentro - 0.05, EV.anos2 + 0.35), c: '#F5F0E8' },
    { txt: '25 + 5 = 30', y: 450, size: 150, w: 0.58, u: prog(t, EV.vas - 0.05, EV.mas + 0.2), c: '#FFE600', circle: t >= EV.mas + 0.05 ? prog(t, EV.mas + 0.05, EV.mas + 0.35) : 0 },
  ];
}
function drawChalk(t) {
  const L = chalkLines(t), key = L.map((l) => Math.round(l.u * 30) + ':' + Math.round((l.circle || 0) * 10)).join('|');
  if (CHALK.last === key) return; CHALK.last = key;
  const g = CHALK.g, w = CHALK.c.width, h = CHALK.c.height;
  g.fillStyle = '#1e3a2a'; g.fillRect(0, 0, w, h);
  const r = mulberry32(4); for (let k = 0; k < 220; k++) { g.fillStyle = `rgba(230,240,230,${0.03 + 0.04 * r()})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 90, 6 + r() * 20, r() * 3, 0, 7); g.fill(); }
  for (const l of L) {
    if (l.u <= 0) continue;
    g.save(); g.font = `900 ${l.size}px ${W_FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left';
    const x0 = 70, tw = g.measureText(l.txt).width, cw = tw * l.u;
    g.beginPath(); g.rect(x0 - 10, l.y - l.size, cw + 10, l.size * 2); g.clip();
    g.fillStyle = l.c; g.globalAlpha = 0.92; g.fillText(l.txt, x0, l.y);
    g.globalCompositeOperation = 'destination-out'; const rr = mulberry32(l.y); for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(0,0,0,${0.3 * rr()})`; g.fillRect(x0 + rr() * tw, l.y - l.size * 0.5 + rr() * l.size, 3, 2); }
    g.restore();
    if (l.line && l.u >= 1) { g.strokeStyle = '#FF8AA0'; g.lineWidth = 8; g.beginPath(); g.moveTo(x0, l.y + l.size * 0.6); g.lineTo(x0 + tw, l.y + l.size * 0.62); g.stroke(); }
    if (l.circle > 0) { g.save(); g.font = `900 ${l.size}px ${W_FONT}`; const a = g.measureText('25 + 5 = ').width, b = g.measureText('30').width; g.strokeStyle = '#FF1E27'; g.lineWidth = 12; g.beginPath(); g.ellipse(x0 + a + b / 2, l.y, b * 0.75, l.size * 0.62, -0.05, -0.4, -0.4 + Math.PI * 2 * l.circle); g.stroke(); g.restore(); }
  }
  CHALK.tex.needsUpdate = true;
}
// el calendario de pared (los años pasan) y el de mesa (365 DÍAS, se firma el DÍA 1)
function drawWallCal(year) {
  if (ROOM_CAL.last === year) return; ROOM_CAL.last = year;
  const g = ROOM_CAL.g, w = ROOM_CAL.c.width, h = ROOM_CAL.c.height;
  g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, w, h); g.fillStyle = '#FF1E27'; g.fillRect(0, 0, w, 120);
  g.fillStyle = '#F5F0E8'; g.font = `900 92px ${W_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(year), w / 2, 64);
  g.fillStyle = '#08090E'; for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { g.strokeStyle = '#c8c0b0'; g.lineWidth = 2; g.strokeRect(20 + i * 49, 150 + j * 62, 46, 58); }
  g.strokeStyle = 'rgba(8,9,14,0.6)'; g.lineWidth = 5; for (let k = 0; k < 35; k++) { const i = k % 7, j = Math.floor(k / 7); g.beginPath(); g.moveTo(26 + i * 49, 156 + j * 62); g.lineTo(60 + i * 49, 200 + j * 62); g.stroke(); }
  ROOM_CAL.tex.needsUpdate = true;
}
function drawDeskCal(u) {
  const key = Math.round(u * 40); if (DESK_CAL.last === key) return; DESK_CAL.last = key;
  const g = DESK_CAL.g, w = DESK_CAL.c.width, h = DESK_CAL.c.height;
  g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, w, h); g.fillStyle = '#08090E'; g.fillRect(0, 0, w, 130);
  g.fillStyle = '#FFE600'; g.font = `900 96px ${W_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('365 DÍAS', w / 2, 68);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { g.strokeStyle = '#a8a090'; g.lineWidth = 3; g.strokeRect(34 + i * 100, 160 + j * 92, 94, 86); g.fillStyle = '#8a8478'; g.font = `700 26px ${W_FONT}`; g.textAlign = 'left'; g.fillText(String(j * 7 + i + 1), 44 + i * 100, 182 + j * 92); }
  if (u > 0) {
    g.save(); g.fillStyle = '#FFE600'; g.globalAlpha = 0.85 * clamp(u * 3); g.fillRect(36, 162, 90, 82); g.restore();
    g.save(); g.beginPath(); g.rect(30, 150, 110 * clamp(u * 1.4), 100); g.clip(); g.fillStyle = '#FF1E27'; g.font = `900 34px ${W_FONT}`; g.textAlign = 'center'; g.fillText('DÍA 1', 81, 212); g.restore();
    if (u > 0.7) { g.strokeStyle = '#FF1E27'; g.lineWidth = 9; g.beginPath(); g.ellipse(81, 203, 58, 52, -0.1, 0, Math.PI * 2 * prog(u, 0.7, 1)); g.stroke(); }
  }
  DESK_CAL.tex.needsUpdate = true;
}
function ledWrite(L, txt, rgb, size = 120) { if (L.last === txt) return; L.last = txt; const g = L.g; g.fillStyle = '#060608'; g.fillRect(0, 0, L.c.width, L.c.height); g.fillStyle = `rgb(${rgb})`; g.font = `900 ${size}px ${W_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, L.c.width / 2, L.c.height / 2 + 6); g.fillStyle = 'rgba(0,0,0,0.35)'; for (let y = 0; y < L.c.height; y += 6) g.fillRect(0, y, L.c.width, 2); L.tex.needsUpdate = true; }

// ------------------------------------------------------------------ el mundo de cada decorado
const trainX1 = (t) => STATION_X - 3 + 14 * (t - 12.9);
const trainX2 = (t) => (t < 15.3 ? -1e3 : STATION_X - 14 + 21 * (1 - Math.exp(-(t - 15.3) / 0.6)));
const neonBreak = (k) => (k === 0 ? EV.principiante + 0.25 : EV.panico + 0.4);
function maskPos(t) {
  const x0 = CLIMB_X0 + 0.1, y0 = 1.95, u = prog(t, CROWN_OFF() + 0.12, CROWN_LAND());
  const y = u < 1 ? lerp(y0, 0.09, easeIn(u)) : 0.09 + 0.12 * Math.abs(Math.sin((t - CROWN_LAND()) * 9)) * Math.exp(-(t - CROWN_LAND()) / 0.18);
  return { x: x0 + 0.5 * u + (u >= 1 ? 0.04 * Math.min(1, (t - CROWN_LAND()) * 3) : 0), y, rz: u < 1 ? 2.4 * u : 2.4 + 0.3 * (1 - Math.exp(-(t - CROWN_LAND()) / 0.2)) };
}
function updateWorld(t, set) {
  HOME_G.visible = set === 'home'; STATION_G.visible = set === 'station'; CLASS_G.visible = set === 'class';
  ROOM_G.visible = set === 'splitL' || set === 'pm'; ROOF_G.visible = set === 'splitR' || set === 'roof'; STAIRS_G.visible = set === 'stairs';
  rfSun.visible = ROOF_G.visible;
  if (HOME_G.visible) {
    FANS.forEach((f, k) => { f.rotation.y = t * (3 + k); }); ROCKERS.forEach((R, k) => { R.rotation.x = 0.08 * Math.sin(t * 1.6 + k * 1.3); });
    CUCKOO.rotation.z = 0.35 * Math.sin(t * 3.4); HM_TV.material.color.setScalar(0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 5));
    CANE.visible = t >= CANE_DROP();
    if (CANE.visible) {
      const x0 = KICK_X + 0.32;
      if (t < KICK_T()) { CANE.position.set(x0, 0.46, 0.02); CANE.rotation.set(0, 0, -0.08 * smooth(prog(t, CANE_DROP(), KICK_T()))); }
      else { const u = prog(t, KICK_T(), KICK_T() + 0.85), b = t > KICK_T() + 0.85 ? Math.abs(Math.sin((t - KICK_T() - 0.85) * 10)) * 0.12 * Math.exp(-(t - KICK_T() - 0.85) / 0.25) : 0; CANE.position.set(x0 + 3.4 * easeOut(u), 0.46 + 1.3 * Math.sin(Math.PI * u) - 0.4 * u + b, 0.02 - 0.6 * u); CANE.rotation.set(0.3 * u, 0, -0.08 - 8.5 * easeOut(u) - (u >= 1 ? 0 : 0)); if (u >= 1) CANE.rotation.z = -Math.PI / 2 - 0.08; }
    }
  }
  if (STATION_G.visible) {
    TRAIN1.position.x = trainX1(t); TRAIN1.visible = t > 11.6 && t < 17.0;
    TRAIN2.position.x = trainX2(t); TRAIN2.visible = t >= 15.3; TRAIN2.userData.glow.material.opacity = 0.9;
    ST_TUBES.forEach((tb, k) => { tb.material.color.setScalar(Math.sin(t * 23 + k * 3) > 0.97 ? 0.4 : 1); });
    ledWrite(ST_LED, t < EV.tren + 0.3 ? 'TREN 1 ▸ AHORA' : t < 17.0 ? 'TREN 2 ▸ LLEGANDO' : 'TREN 2 ▸ EN ANDÉN', t < EV.tren + 0.3 ? '255,30,39' : '255,230,0', 112);
  }
  if (CLASS_G.visible) {
    drawChalk(t);
    const off = t >= EV.sil[0] && t < EV.sil[1] + 1 ? 0.12 : 1; CL_LAMPS.forEach((l) => l.material.color.setScalar(off));
    CL_CLOCK.userData.m.rotation.z = -t * 1.3; CL_CLOCK.userData.h.rotation.z = -t * 0.11 - 1;
  }
  if (ROOM_G.visible) {
    const old = set === 'splitL';
    const u = old ? smooth(prog(t, T.SPLIT, EV.querias)) : 0;
    drawWallCal(old ? 2025 + Math.min(5, Math.floor(prog(t, T.SPLIT + 0.3, EV.querias) * 5.99)) : 2025);
    ROOM_WEBS.forEach((m, k) => m.scale.setScalar(old ? 0.01 + 1.1 * smooth(prog(u, 0.1 + 0.15 * k, 0.6 + 0.1 * k)) : 0.01));
    ROOM_PLANT.children.forEach((l, k) => { l.rotation.x = (0.5 + 1.1 * u) * Math.sin(k * 0.8); l.rotation.z = (0.5 + 1.1 * u) * Math.cos(k * 0.8); l.material.color.set(lerpHex('#4a8a3a', '#7a6a3a', u)); });
    ROOM_CANE.visible = old; ROOM_SPOT.visible = old; ROOM_SPOT.material.color.set('#3D74FF'); ROOM_SPOT.material.opacity = 0.1;
    ROOM_TV.material.color.setScalar(old ? 0.8 + 0.2 * Math.sin(t * 13) * Math.sin(t * 7) : 0.08);
    ROOM_BLINDS.forEach((b) => { b.rotation.x = old ? 0.5 : lerp(0.5, 1.45, smooth(prog(t, T.PM, T.PM + 0.8))); });
    ROOM_SUN.material.opacity = old ? 0 : 0.32 * smooth(prog(t, T.PM, T.PM + 0.8));
    drawDeskCal(old ? 0 : prog(t, WRITE_T(), WRITE_T() + 1.6));
  }
  if (ROOF_G.visible) {
    const split = set === 'splitR';
    TOWER.position.y = split ? towerY(t) : 0; ROOF_G.userData.low.position.y = -38;
    const sg = split ? smooth(prog(t, EV.negocio - 0.1, EV.negocio + 0.3)) : 1;
    ROOF_SIGN.forEach((m, k) => { m.material.opacity = 0.25 + 0.75 * smooth(prog(sg, k * 0.08, k * 0.08 + 0.3)); m.material.transparent = true; });
    ROOF_GUITAR.children.slice(0, 2).forEach((m) => { m.material.emissive = col('#ff8a30'); m.material.emissiveIntensity = (split ? smooth(prog(t, EV.habilidad, EV.habilidad + 0.3)) : 1) * (0.35 + 0.15 * Math.sin(t * 5)); });
    ROOF_DB.children.forEach((m) => { if (m.material && m.material.color && m.material.color.getHexString() === 'ffb703') { m.material.emissive = col('#ffb703'); m.material.emissiveIntensity = (split ? smooth(prog(t, EV.cuerpo, EV.cuerpo + 0.3)) : 1) * 0.6; } });
    const p = ROOF_FLAG.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const xx = p.getX(i); p.setZ(i, 0.06 * Math.sin(xx * 6 - t * 6) * (xx + 0.45)); } p.needsUpdate = true;
  }
  if (STAIRS_G.visible) {
    NEONS.forEach((n, k) => { const tb = neonBreak(k), on = t < tb; n.m.visible = on; n.gs.visible = on; if (on) { const fl = t > tb - 0.5 && Math.sin(t * 60) > 0.3 ? 0.4 : 1; n.m.material.opacity = fl; n.gs.material.opacity = 0.35 * fl; n.m.material.transparent = true; } n.g.rotation.z = on ? 0.03 * Math.sin(t * 1.3 + k) : 0; });
    const hx = t >= EV.steps.climb[0] - 0.1 ? hipOf(CL.plan, t).x : CLIMB_X0;
    MES.forEach((M, i) => { const on = hx >= ST_X0 + M.k * ST_RUN + 0.1; M.gl.material.opacity = on ? 0.55 : 0; M.m.material.color.setScalar(on ? 1 : 0.45); });
    ST_STEPS.forEach((e, k) => { const on = hx >= ST_X0 + k * ST_RUN - 0.2; e.material.color.set(on ? '#FFE600' : '#5a5a3a'); if (k >= 10 && on) e.material.color.set('#FFB703'); });
    MASK.visible = t >= CROWN_OFF() + 0.12;
    if (MASK.visible) { const m = maskPos(t); MASK.position.set(m.x, m.y, 0.15); MASK.rotation.set(0.4, 0.3, m.rz); }
  }
}
function postActor(t, set, A, J) { HAND.ok = false; if (J) { const h = J.world(J.ha_r); HAND.x = h.x; HAND.y = h.y; HAND.z = h.z; HAND.ok = true; } }
function drawMockers(t, fr, set) { PL[1].m.visible = false; PL[3].m.visible = false; PL[4].m.visible = false; PLW.m.visible = false; return []; }
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim según el decorado; venas kintsugi oro y amarillo
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#08090C' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t, side) {
  const g = kin(t, side);
  const S2 = side === 'L' ? 'splitL' : side === 'R' ? 'splitR' : set;
  const rim = S2 === 'home' ? rimC('rgba(255,200,120,0.9)', 1, 1.6) : S2 === 'station' ? rimC('rgba(61,116,255,0.95)', 1, -1.6) : S2 === 'class' ? rimC('rgba(220,255,230,0.8)', 1, 1.6)
    : S2 === 'splitL' ? rimC('rgba(120,160,255,0.95)', 1, 1.6) : S2 === 'stairs' ? rimC(g > 0.3 ? 'rgba(255,183,3,1)' : 'rgba(61,116,255,1)', 1, -1.6) : rimC('rgba(255,183,3,1)', 1, 1.6);
  const fc = face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) });
  const oldC = A.old > 0 ? { color: lerpHex('#f6f1ea', '#b8bcc8', A.old), back: lerpHex('#c8bfb4', '#8a90a0', A.old) } : {};
  return { ...ST_HERO, ...oldC, seed: 3, glow: g > 0.01 ? `rgba(255,200,60,${0.2 + 0.45 * g})` : S2 === 'splitL' ? 'rgba(100,140,255,0.16)' : 'rgba(61,116,255,0.12)', rim,
    face: (J, k, f) => { fc(J, k, f); const ppm = k / MPU; if (!J.hr) J.hr = SEG.head * k; if (A.beard > 0) beard2D(J, A.beard); if (A.cane) cane2D(J, ppm); if (A.crown) crown2D(J, ppm, A.crownLift); if (A.badge > 0) badge2D(J, ppm, A.badge, t); if (A.chalk) stick2D(J, ppm, '#f4f4ec'); if (A.marker) stick2D(J, ppm, '#08090E', 0.12, 0.022); } };
}
// ------------------------------------------------------------------ cielo: interiores cerrados; la azotea al atardecer; la escalera de noche con estrellas
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const stops = set === 'splitR' || set === 'roof' ? [[0, '#24164a'], [0.34, '#a8487a'], [0.45, '#ff8a40'], [0.51, '#ffd27a'], [0.55, '#c87040'], [1, '#2a1610']]
    : set === 'stairs' ? [[0, '#02030c'], [0.4, '#06103a'], [0.5, '#1a1460'], [0.56, '#05060e'], [1, '#020306']]
    : [[0, '#05060a'], [0.5, '#0a0c12'], [1, '#05060a']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false;
  CLOUDS.forEach((m) => { m.visible = false; });
  MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = set === 'stairs';
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: los pies con el bastón, el rostro del ¿ABUELO?,
// la pizarra, la corona del EGO, la insignia y la mano que firma el DÍA 1)
const SHOTS = [
  [0, 'hWide'], [2.74, 'hFeet'], [4.3, 'hKick'], [5.65, 'hWalk'], [8.1, 'hFace'],
  [T.STATION, 'sWide'], [12.0, 'sTrain'], [15.2, 'sTurn'],
  [T.CLASS, 'cBoard'], [20.3, 'cXcu'], [22.1, 'cEq'], [T.PLUS5, 'flat'],
  [T.SPLIT, 'split'],
  [T.STAIRS, 'aXcu'], [40.2, 'aDrop'], [41.6, 'aBadge'], [43.55, 'aClimb'], [47.4, 'aLow'], [50.3, 'aTop'], [T.PICK, 'flat'],
  [T.PM, 'pWide'], [59.35, 'pXcu'], [61.45, 'pFace'], [T.AYER, 'flat'],
  [T.FINAL, 'rWalk'], [69.15, 'rWide'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A, side) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b), hp = A.hip;
  if (side === 'L') return { tx: ARM_X + 0.42, ty: 0.92, tz: -0.2, d: lerp(3.9, 3.3, u(T.SPLIT, T.STAIRS)), yaw: 0.16, el: 0.05 };
  if (side === 'R') { const ty = towerY(t); return { tx: ROOF_X + 0.25, ty: ty + 1.05 + 0.5 * (1 - smooth(u(T.SPLIT, EV.cuerpo))), tz: -0.2, d: lerp(3.8, 3.2, u(T.SPLIT, T.STAIRS)), yaw: 0.14, el: lerp(0.2, 0.12, smooth(u(T.SPLIT, EV.cuerpo))) }; }
  switch (sh.key) {
    case 'hWide': return { tx: hp.x + 0.55, ty: 1.2, tz: -0.4, d: lerp(5.0, 4.6, u(0, 2.74)), yaw: 0.04, el: 0.06 };
    case 'hFeet': return { tx: hp.x + 0.25, ty: 0.5, tz: 0, d: lerp(2.2, 2.0, u(2.74, 4.3)), yaw: 0.28, el: 0.03 };
    case 'hKick': return { tx: KICK_X + 1.1, ty: 0.95, tz: -0.3, d: 3.8, yaw: 0.1, el: 0.05 };
    case 'hWalk': return { tx: hp.x + 0.6, ty: 1.2, tz: -0.4, d: 4.4, yaw: 0.06, el: 0.05 };
    case 'hFace': return { tx: hp.x + 0.1, ty: hp.y + 0.78, tz: 0, d: lerp(1.75, 1.55, u(8.1, T.STATION)), yaw: 0.36, el: 0.02 };
    case 'sWide': return { tx: STATION_X + 0.9, ty: 1.55, tz: -1.0, d: lerp(7.0, 6.4, u(T.STATION, 12.0)), yaw: 0.06, el: 0.06 };
    case 'sTrain': return { tx: STATION_X + 0.6, ty: 1.25, tz: -0.7, d: 4.6, yaw: 0.1, el: 0.03 };
    case 'sTurn': return { tx: STATION_X - 0.1, ty: 1.35, tz: -0.9, d: lerp(5.4, 5.0, u(15.2, T.CLASS)), yaw: -0.18, el: 0.04 };
    case 'cBoard': return { tx: CLASS_X + 0.05, ty: 1.45, tz: -1.6, d: lerp(6.6, 6.0, u(T.CLASS, 20.3)), yaw: 0.04, el: 0.03 };
    case 'cXcu': return { tx: BOARD_X0 + 0.25, ty: 1.75, tz: -1.9, d: 2.3, yaw: -0.22, el: 0.0 };
    case 'cEq': return { tx: CLASS_X + 0.1, ty: 1.5, tz: -1.9, d: lerp(5.8, 5.3, u(22.1, T.PLUS5)), yaw: 0.04, el: 0.02 };
    case 'aXcu': return { tx: CLIMB_X0 - 0.02, ty: 1.66, tz: 0, d: lerp(1.3, 1.12, u(T.STAIRS, 40.2)), yaw: 0.3, el: 0.02 };
    case 'aDrop': return { tx: CLIMB_X0 + 0.25, ty: 1.0, tz: -0.1, d: 2.9, yaw: 0.26, el: 0.04 };
    case 'aBadge': return { tx: CLIMB_X0 + 0.02, ty: 1.3, tz: 0, d: lerp(1.6, 1.4, u(41.6, 43.55)), yaw: 0.28, el: 0.02 };
    case 'aClimb': return { tx: hp.x + 0.9, ty: hp.y + 1.1, tz: -0.3, d: 5.2, yaw: 0.06, el: 0.05 };
    case 'aLow': return { tx: hp.x + 0.5, ty: hp.y + 0.85, tz: -0.2, d: 4.4, yaw: 0.3, el: -0.05 };
    case 'aTop': { const e = easeOut(u(50.3, T.PICK)); return { tx: ST_X0 + 6.6, ty: 4.4, tz: -0.9, d: lerp(7.5, 9.0, e), yaw: 0.14, el: 0.05 }; }
    case 'pWide': return { tx: ROOM_X + 1.0, ty: 1.2, tz: -0.5, d: lerp(5.2, 4.8, u(T.PM, 59.35)), yaw: 0.04, el: 0.05 };
    case 'pXcu': return { tx: DESK_X - 0.05, ty: DESK_TOP + 0.24, tz: -0.36, d: lerp(1.25, 1.08, u(59.35, 61.45)), yaw: 0.16, el: 0.14 };
    case 'pFace': return { tx: hp.x + 0.2, ty: hp.y + 0.8, tz: 0, d: lerp(1.8, 1.6, u(61.45, T.AYER)), yaw: 0.42, el: 0.02 };
    case 'rWalk': return { tx: hp.x + 0.65, ty: 1.75, tz: -0.4, d: 4.9, yaw: 0.08, el: 0.06 };
    case 'rWide': { const e = easeOut(u(69.15, T.END)); return { tx: hp.x + 0.5, ty: 2.3, tz: -1.2, d: lerp(6.4, 7.6, e), yaw: 0.12, el: 0.06 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) {
  let a = 0.03 * pulseOn(t, EV.kick, 0.35) + 0.02 * pulseOn(t, EV.abuelo, 0.3) + 0.012 * win(t, 12.6, 15.0, 0.4) + 0.04 * pulseOn(t, T.STAIRS, 0.5)
    + 0.035 * pulseOn(t, CROWN_LAND(), 0.35) + 0.03 * pulseOn(t, EV.llegaste, 0.4) + 0.05 * pulseOn(t, EV.final, 0.4) + 0.02 * pulseOn(t, neonBreak(0), 0.25) + 0.02 * pulseOn(t, neonBreak(1), 0.25);
  return a;
}
const CARD = { L: [40, 180, 490, 1160], R: [550, 180, 490, 1160] };
function applyCam(t, set, A, side) {
  camera = side === 'L' ? CAMS.L : side === 'R' ? CAMS.R : CAMS.F; const cr = side ? CARD[side] : [0, 0, W, H]; VIEW.x0 = cr[0]; VIEW.y0 = cr[1]; VIEW.w = cr[2]; VIEW.h = cr[3]; if (side) camera.aspect = cr[2] / cr[3];
  const c = camKeys(t, set, A, side);
  const tgt = V3(c.tx + 0.01 * Math.sin(t * 0.9), c.ty + 0.008 * Math.sin(t * 1.1), c.tz);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  const sh = shakeAmt(t) * (c.d < 2 ? 0.4 : 1);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  camera.near = 0.05; camera.far = 900; camera.updateProjectionMatrix(); camera.lookAt(tgt);
  camera.rotation.z += sh * 0.4 * Math.sin(t * 53);
  camera.updateMatrixWorld();
  const sc = VIEW.h / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  for (const p of [mistPts, goldPts, dustPts, starPts]) p.material.uniforms.scale.value = sc;
  skyMesh.position.copy(camera.position);
}
// ------------------------------------------------------------------ luces y ambiente
const ALL_L = () => [hmKey, hmWin, hmFill, stKey, stFill, stTrain, clKey, clBoard, clFill, rmKey, rmTV, rmLamp, rmWin, rfSun, rfKey, rfFill, saKey, saRim, saFill];
function setLights(t, set, A) {
  heroL.position.copy(A.hip).add(V3(0.5, 0.7, 0.8));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  const g = kin(t, set === 'splitL' ? 'L' : set === 'splitR' ? 'R' : undefined);
  moonL.intensity = 0.2; moonL.color.set('#a8c8e8');
  hemi.color.set('#3a5a6a'); hemi.groundColor.set('#06080c'); hemi.intensity = 0.45;
  keyL.intensity = 0.35; keyL.color.set('#f0f4f8'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set('#ffc860'); heroL.intensity = 0.3 + 2.2 * g;
  for (const L of ALL_L()) L.intensity = 0;
  renderer.toneMappingExposure = 1.3;
  if (set === 'home') {
    hmKey.intensity = 12; hmWin.intensity = 6; hmFill.intensity = 6; keyL.intensity = 0.6; keyL.color.set('#ffe8c8'); hemi.color.set('#f0d8b0'); hemi.groundColor.set('#3a2a1a'); hemi.intensity = 0.85; moonL.intensity = 0.1; F('#3a2a1a', 0.012);
  } else if (set === 'station') {
    const tp = win(t, 12.3, 15.6, 0.5), fl = Math.sin(t * 23) > 0.97 ? 0.75 : 1;
    stKey.intensity = 16 * fl; stFill.intensity = 5; stTrain.position.set(clamp(trainX1(t) - 8, STATION_X - 6, STATION_X + 6), 1.2, -1.2); stTrain.intensity = 10 * tp + 6 * smooth(prog(t, 15.6, 17));
    keyL.intensity = 0.5; hemi.color.set('#a8b8c8'); hemi.intensity = 0.7; moonL.intensity = 0.1; F('#1a1c22', 0.012);
  } else if (set === 'class') {
    const off = t >= EV.sil[0] && t < EV.sil[1] + 1 ? 0.12 : 1;
    clKey.intensity = 14 * off; clBoard.intensity = 4 + 3 * (1 - off); clFill.intensity = 6 * off; keyL.intensity = 0.4 * off; hemi.color.set('#c8d8c0'); hemi.intensity = 0.75 * off + 0.05; moonL.intensity = 0.05; F('#1a2018', 0.01);
  } else if (set === 'splitL') {
    rmKey.color.set('#6a8aff'); rmKey.intensity = 18; rmTV.intensity = 5 + 1.5 * Math.sin(t * 13); rmWin.color.set('#3a5aff'); rmWin.intensity = 2; keyL.intensity = 0.12; moonL.intensity = 0.1; moonL.color.set('#6a8aff'); hemi.color.set('#2a3a6a'); hemi.intensity = 0.35; F('#060a18', 0.03);
  } else if (set === 'pm') {
    const sun = smooth(prog(t, T.PM, T.PM + 0.8));
    rmKey.color.set('#ffd8a0'); rmKey.intensity = 6 + 6 * sun; rmWin.color.set('#ffb050'); rmWin.intensity = 4 + 10 * sun; rmLamp.color.set('#ffb060'); rmLamp.intensity = 2; keyL.intensity = 0.5; keyL.color.set('#ffd8a8'); hemi.color.set('#c89a70'); hemi.groundColor.set('#2a1a10'); hemi.intensity = 0.55 + 0.25 * sun; moonL.intensity = 0; F('#2a1a10', 0.02);
  } else if (set === 'splitR' || set === 'roof') {
    rfSun.intensity = 2.6; rfKey.intensity = 9; rfFill.intensity = 5; keyL.intensity = 0.7; keyL.color.set('#ffd8a8'); hemi.color.set('#f0a878'); hemi.groundColor.set('#3a1a2a'); hemi.intensity = 0.75; moonL.intensity = 0; F('#c87850', 0.004);
  } else if (set === 'stairs') {
    saKey.position.set(A.hip.x + 0.6, A.hip.y + 2.4, 2.0); saKey.intensity = 10 + 6 * g; saRim.position.set(A.hip.x - 2, A.hip.y + 2.5, -2.5); saRim.intensity = 14; saFill.intensity = 6; moonL.intensity = 0.4; moonL.color.set('#6a8aff'); keyL.intensity = 0.25; hemi.color.set('#2a3a8a'); hemi.groundColor.set('#05060e'); hemi.intensity = 0.45; F('#05081a', 0.012);
  }
}
// ------------------------------------------------------------------ partículas: polvo en el sol del club, polvo de tiza, polvo frío del sillón, chispas de neón, oro al llegar, confeti del final
function particles(t, set, A, J) {
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; }
  RAINL.visible = false; rainGeo.attributes.position.needsUpdate = true;
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i], ph = (t * 0.02 + s.a) % 1;
    if (set === 'stairs') mistPts.set(i, A.hip.x - 10 + ph * 24, 0.1 + s.b * 1.2, -1.5 - s.c * 8, [0.4, 0.5, 1], 0.08, 3 + 3 * s.d);
    else if (set === 'splitR' || set === 'roof') mistPts.set(i, ROOF_X - 20 + ph * 40, -6 + s.b * 6, -10 - s.c * 30, [1, 0.75, 0.5], 0.1, 6 + 6 * s.d);
    else if (set === 'station') mistPts.set(i, STATION_X - 10 + ph * 20, 0.5 + s.b * 3, -1.5 - s.c * 2.5, [0.9, 0.95, 1], 0.04, 3 + 2 * s.d);
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null; const ph = (t * (0.02 + 0.02 * s.e) + s.a) % 1;
    if (set === 'home') o = [HOME_X - 4.6 + s.b * 3, 0.3 + ph * 2.6, -2.6 + s.c * 1.8, [1, 0.92, 0.7], 0.35 * Math.sin(Math.PI * ph), 0.004 + 0.005 * s.e];
    else if (set === 'class') o = [BOARD_X0 + s.b * (BOARD_X1 - BOARD_X0), 2.3 - ph * 2.2, -2.1 + s.c * 0.6, [1, 1, 0.95], 0.3 * Math.sin(Math.PI * ph), 0.003 + 0.004 * s.e];
    else if (set === 'splitL') o = [ARM_X - 1.5 + s.b * 3.4, 0.3 + ph * 2.6, -1.4 + s.c * 1.4, [0.6, 0.7, 1], 0.3 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    else if (set === 'pm') o = [ROOM_X + 0.4 + s.b * 2.6 + ph * 0.6, 0.4 + ph * 2.2, -2.2 + s.c * 1.8, [1, 0.85, 0.55], 0.5 * Math.sin(Math.PI * ph), 0.004 + 0.005 * s.e];
    else if (set === 'station' && t >= 12.3 && t < 15.6) o = [A.hip.x - 4 + s.b * 8, 0.1 + ph * 1.5, -0.9 - s.c * 0.5, [0.8, 0.8, 0.75], 0.25 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const bursts = [];
  if (set === 'home' && t >= EV.kick && t < EV.kick + 0.7) bursts.push([EV.kick, V3(KICK_X + 0.32, 0.4, 0.05), 0.7, [1, 0.9, 0.6], [1, 0.72, 0.01]]);
  if (set === 'stairs') {
    NEONS.forEach((n, k) => { const tb = neonBreak(k); if (t >= tb && t < tb + 0.9) bursts.push([tb, n.g.position.clone(), 1.2, [1, 0.12, 0.15], [1, 0.9, 0.9]]); });
    if (t >= CROWN_LAND() && t < CROWN_LAND() + 0.8) { const m = maskPos(CROWN_LAND()); bursts.push([CROWN_LAND(), V3(m.x, 0.1, 0.15), 0.9, [1, 0.72, 0.01], [1, 0.9, 0.3]]); }
    if (t >= EV.principiante && t < EV.principiante + 0.9) bursts.push([EV.principiante, chest.clone(), 0.8, [1, 0.72, 0.01], [0.24, 0.45, 1]]);
    if (t >= EV.llegaste && t < EV.llegaste + 1.4) bursts.push([EV.llegaste, chest.clone().add(V3(0, 0.4, 0)), 2.6, [1, 0.9, 0], [1, 0.72, 0.01]]);
  }
  if (set === 'pm' && t >= EV.gracias && t < EV.gracias + 1.0) bursts.push([EV.gracias, chest.clone(), 1.0, [1, 0.9, 0], [1, 0.72, 0.01]]);
  if (set === 'splitR' && t >= EV.cuerpo && t < EV.cuerpo + 1.0) bursts.push([EV.cuerpo, chest.clone(), 1.3, [1, 0.9, 0], [1, 0.72, 0.01]]);
  if (set === 'roof' && t >= EV.final) bursts.push([EV.final, chest.clone(), 3.0, [1, 0.9, 0], [0.24, 0.45, 1]]);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.1 + s.c * 1.4;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > -0.05) o = [x, y, zz, i % 2 ? b[3] : b[4], 1.2 * (1 - dt / (0.4 + 0.8 * s.d)), (b[2] < 1 ? 0.004 : 0.008) + 0.012 * s.e];
    } else if (i >= 300 && i < 420 && A.alpha > 0 && !FLAT[set]) {
      const g = kin(t, set === 'splitL' ? 'L' : set === 'splitR' ? 'R' : undefined); if (g > 0.02) {
        const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
        o = [chest.x + Math.cos(a2) * (0.1 + 0.4 * ph), chest.y - 0.3 + s.c * 0.7 + ph * 0.6, chest.z + 0.1 + Math.sin(a2) * 0.15, i % 3 ? [1, 0.9, 0] : [1, 0.72, 0.01], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
      }
    }
    if (!o) goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else goldPts.set(i, ...o);
  }
  goldPts.done();
  for (let i = 0; i < STAR_N; i++) { const s = STS[i]; if (set === 'stairs') starPts.set(i, A.hip.x - 60 + s.a * 120, 22 + s.b * 22, -70 - s.c * 10, [0.85, 0.95, 1], 0.4 + 0.3 * Math.sin(t * 3 + i), 0.04 + 0.05 * s.d); else starPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); }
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
// iconos de póster: monigotes de tinta, la guitarra, la mancuerna, la tienda, el globo de diálogo, el reloj
const BIG = (txt, x, y, size, c, sh, t0, t, rot = -0.03, maxW = 860) => { if (t < t0) return; const e = 1 + 0.9 * (1 - easeOut(prog(t, t0, t0 + 0.12))); ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(rot); ctx.font = `900 ${size}px ${SANS}`; ctx.letterSpacing = '-6px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s = Math.min(1, maxW / ctx.measureText(txt).width); ctx.scale(s, s); if (sh) { ctx.fillStyle = sh; ctx.fillText(txt, 12, 12); } ctx.fillStyle = c; ctx.fillText(txt, 0, 0); ctx.letterSpacing = '0px'; ctx.restore(); };
const flipIn = (t, t0) => { const e = easeOut(prog(t, t0, t0 + 0.14)); return { s: 0.7 + 0.3 * e, r: 0.25 * (1 - e) }; };
function guitarIcon(s) { ctx.save(); ctx.scale(s, s); ctx.rotate(-0.5); ctx.fillStyle = PK.red; ctx.strokeStyle = PK.coal; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(0, 40, 62, 66, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, -40, 46, 46, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.fill(); ctx.fillRect(-9, -150, 18, 110); ctx.fillRect(-16, -176, 32, 30); ctx.restore(); }
function dumbbellIcon(s) { ctx.save(); ctx.scale(s, s); ctx.fillStyle = PK.coal; ctx.fillRect(-90, -10, 180, 20); for (const x of [-110, 90]) { ctx.fillRect(x, -48, 22, 96); ctx.fillRect(x + (x < 0 ? 24 : -24), -34, 18, 68); } ctx.restore(); }
function shopIcon(s) { ctx.save(); ctx.scale(s, s); ctx.fillStyle = PK.cream; ctx.strokeStyle = PK.coal; ctx.lineWidth = 10; ctx.fillRect(-90, -30, 180, 110); ctx.strokeRect(-90, -30, 180, 110); for (let k = 0; k < 5; k++) { ctx.fillStyle = k % 2 ? PK.cream : PK.red; ctx.beginPath(); ctx.moveTo(-100 + k * 40, -70); ctx.lineTo(-60 + k * 40, -70); ctx.lineTo(-60 + k * 40, -30); ctx.arc(-80 + k * 40, -30, 20, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.fillStyle = PK.blue; ctx.fillRect(-60, 10, 50, 70); ctx.strokeRect(-60, 10, 50, 70); ctx.fillStyle = PK.yellow; ctx.fillRect(10, 10, 60, 40); ctx.strokeRect(10, 10, 60, 40); ctx.restore(); }
function bubbleIcon(s) { ctx.save(); ctx.scale(s, s); ctx.fillStyle = PK.blue; ctx.strokeStyle = PK.coal; ctx.lineWidth = 10; rrect(ctx, -100, -70, 200, 120, 26); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-40, 48); ctx.lineTo(-70, 92); ctx.lineTo(-6, 48); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = PK.cream; ctx.font = `900 54px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('HELLO', 0, -8); ctx.restore(); }
function clockIcon(cx, cy, R, t, sp) { ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = PK.cream; ctx.strokeStyle = PK.coal; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); ctx.stroke(); for (let k = 0; k < 12; k++) { ctx.save(); ctx.rotate(k * Math.PI / 6); ctx.fillStyle = PK.coal; ctx.fillRect(-5, -R + 14, 10, k % 3 ? 20 : 36); ctx.restore(); } ctx.save(); ctx.rotate(t * sp); ctx.fillStyle = PK.red; ctx.fillRect(-5, -R * 0.82, 10, R * 0.9); ctx.restore(); ctx.save(); ctx.rotate(t * sp / 12); ctx.fillStyle = PK.coal; ctx.fillRect(-9, -R * 0.5, 18, R * 0.56); ctx.restore(); ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.fill(); ctx.restore(); }

function poster(t, set, fr) {
  const pk = (q, tau) => pulse(t, q, tau);
  const shk = set === 'plus5' ? 3 + 34 * Math.max(pk(T.PLUS5, 0.4), pk(EV.envejecer, 0.35), 0.6 * pk(EV.igual2, 0.3)) : set === 'ayer' ? 2 + 30 * Math.max(pk(EV.ayer + 0.05, 0.25), pk(EV.hoy2, 0.4)) : 2 + 12 * Math.max(pk(EV.elige, 0.25), pk(EV.cosa, 0.2));
  ctx.save(); ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'plus5') {
    // Póster Flip #1 en amarillo eléctrico y negro: +5 AÑOS monumental; haces algo o no haces nada: +5 igual; ¡VAS A ENVEJECER IGUAL!
    fullBg(PK.yellow);
    ctx.save(); ctx.globalAlpha = 0.07; ctx.translate(540, 960); ctx.rotate(-0.12); for (let q = -9; q <= 9; q++) txtC('TIC · TAC · TIC · TAC · TIC · TAC', ((q * 260 + t * 90) % 520) - 260, q * 120, 84, PK.coal); ctx.restore();
    const f = flipIn(t, T.PLUS5); ctx.save(); ctx.translate(540, 560); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -560);
    BIG('+5', 540, 500, 520, PK.coal, null, T.PLUS5, t, -0.04, 760);
    ctx.save(); ctx.translate(540, 800); ctx.rotate(-0.03); ctx.fillStyle = PK.coal; ctx.fillRect(-360, -82, 720, 164); txtC('AÑOS', 0, 6, 150, PK.yellow, 900, '8px'); ctx.restore();
    ctx.restore();
    if (t < EV.vas2 - 0.05) {
      // dos tarjetas: HACES ALGO / NO HACES NADA, las dos con su +5
      const card = (x, t0, title, pose, sitting) => {
        if (t < t0) return; const e = easeOut(prog(t, t0, t0 + 0.14)); ctx.save(); ctx.translate(x, 1090 + 300 * (1 - e)); ctx.rotate(x < 540 ? -0.03 : 0.03); ctx.globalAlpha = e;
        ctx.fillStyle = PK.cream; ctx.fillRect(-200, -150, 400, 300); ctx.strokeStyle = PK.coal; ctx.lineWidth = 10; ctx.strokeRect(-200, -150, 400, 300);
        if (sitting) { ctx.fillStyle = PK.red; ctx.fillRect(-120, 40, 160, 50); ctx.fillRect(-130, -10, 30, 100); }
        fig([sitting ? -40 : -40, sitting ? 40 : 55], 1.2, pose, { fr, mood: sitting ? 'numb' : 'fierce', f: 1 });
        ctx.fillStyle = PK.coal; ctx.fillRect(40, -130, 140, 80); txtC('+5', 110, -88, 70, PK.yellow, 900);
        txtC(title, 0, 118, 44, PK.coal, 900, '0px');
        ctx.restore();
      };
      card(300, EV.hagas, 'HACES ALGO', PS.sprint, false);
      card(780, EV.nada - 0.15, 'NO HACES NADA', PS.sitDroop, true);
    } else {
      const e = 1 + 0.6 * (1 - easeOut(prog(t, EV.vas2 - 0.05, EV.vas2 + 0.1)));
      ctx.save(); ctx.translate(540, 1120); ctx.scale(e, e); ctx.rotate(0.025); ctx.fillStyle = PK.coal; ctx.fillRect(-430, -150, 860, 300);
      ctx.font = `900 150px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s = Math.min(1, 800 / ctx.measureText('¡VAS A ENVEJECER').width); ctx.scale(s, s);
      ctx.fillStyle = PK.cream; ctx.fillText('¡VAS A ENVEJECER', 0, -66); if (t >= EV.igual2 - 0.05) { ctx.fillStyle = PK.yellow; ctx.font = `900 200px ${SANS}`; ctx.fillText('IGUAL!', 0, 84); } ctx.letterSpacing = '0px';
      ctx.restore();
    }
    RESERVED.push([100, 200, 980, 1290]);
  } else if (set === 'pick') {
    // papel crema: ELIGE HOY entre cuatro tarjetas; el marcador rojo encierra una; «algún día» tachado
    fullBg(PK.cream);
    ctx.save(); ctx.globalAlpha = 0.05; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('HOY · HOY · HOY · HOY · HOY · HOY', ((q * 280 + t * 60) % 560) - 280, q * 125, 86, PK.coal); ctx.restore();
    if (t >= EV.elige - 0.05) { const e = 1 + 0.5 * (1 - easeOut(prog(t, EV.elige - 0.05, EV.elige + 0.1))); ctx.save(); ctx.translate(540, 300); ctx.scale(e, e); ctx.rotate(-0.025); ctx.fillStyle = PK.coal; ctx.fillRect(-380, -90, 760, 180); txtC('ELIGE', -110, 4, 120, PK.cream, 900, '-3px'); txtC('HOY', 210, 4, 120, PK.yellow, 900, '-3px'); ctx.restore(); }
    const cards = [['GUITARRA', guitarIcon, PK.yellow], ['GYM', dumbbellIcon, PK.blue], ['NEGOCIO', shopIcon, PK.yellow], ['IDIOMA', bubbleIcon, PK.cream]];
    const pickK = 2, dim = smooth(prog(t, EV.hubieras - 0.1, EV.hubieras + 0.3));
    cards.forEach(([name, icon, bg], k) => {
      const t0 = EV.hoy + 0.08 * k; if (t < t0) return; const e = easeOut(prog(t, t0, t0 + 0.16)), x = 300 + (k % 2) * 480, y = 640 + Math.floor(k / 2) * 380;
      ctx.save(); ctx.translate(x, y + 200 * (1 - e)); ctx.rotate((k % 2 ? 0.02 : -0.02)); ctx.globalAlpha = e * (k === pickK ? 1 : 1 - 0.55 * dim);
      ctx.fillStyle = 'rgba(8,9,14,0.25)'; ctx.fillRect(-196, -146, 400, 300); ctx.fillStyle = k === 1 ? PK.blue : bg; ctx.fillRect(-206, -158, 400, 300); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.strokeRect(-206, -158, 400, 300);
      ctx.save(); ctx.translate(-6, -30); icon(0.85); ctx.restore();
      ctx.fillStyle = PK.coal; ctx.fillRect(-206, 72, 400, 70); txtC(name, -6, 108, 52, k === 1 ? PK.yellow : PK.cream, 900, '2px');
      ctx.restore();
    });
    if (t >= EV.cosa) { const u = prog(t, EV.cosa, EV.cosa + 0.45); ctx.save(); ctx.strokeStyle = PK.red; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(300, 1020, 250, 195, -0.06, -0.6, -0.6 + Math.PI * 2.1 * u); ctx.stroke(); ctx.restore(); }
    if (t >= EV.hace - 0.05) { const e = 1 + 0.7 * (1 - easeOut(prog(t, EV.hace - 0.05, EV.hace + 0.1))); stampMark(540, 1255, 1.3 * e, -0.04, 1, '«ALGÚN DÍA»', PK.coal, false, SERIF, 'italic '); if (t >= EV.cinco3 + 0.2) { const u = prog(t, EV.cinco3 + 0.2, EV.cinco3 + 0.4); ctx.save(); ctx.strokeStyle = PK.red; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(300, 1285); ctx.lineTo(300 + 480 * u, 1228); ctx.stroke(); ctx.restore(); } }
    RESERVED.push([100, 200, 980, 1310]);
  } else if (set === 'ayer') {
    // Póster Flip #2 en rojo alarma: AYER tachado en blanco / HOY gigante en amarillo eléctrico
    fullBg(PK.red);
    ctx.save(); ctx.globalAlpha = 0.08; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('HOY · HOY · HOY · HOY · HOY · HOY', ((q * 280 + t * 70) % 560) - 280, q * 125, 86, PK.coal); ctx.restore();
    const f = flipIn(t, T.AYER); ctx.save(); ctx.translate(540, 560); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -560);
    if (t >= EV.mejor - 0.1) { ctx.save(); ctx.translate(540, 330); ctx.rotate(-0.02); ctx.fillStyle = PK.coal; ctx.fillRect(-330, -56, 660, 112); txtC('EL MEJOR DÍA:', 0, 4, 70, PK.cream, 900, '2px'); ctx.restore(); }
    BIG('AYER', 540, 560, 300, PK.cream, 'rgba(8,9,14,0.35)', EV.mejor - 0.1, t, -0.03, 820);
    if (t >= EV.ayer + 0.05) { const u = easeOut(prog(t, EV.ayer + 0.05, EV.ayer + 0.3)); ctx.save(); ctx.strokeStyle = PK.cream; ctx.lineWidth = 34; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(150, 610); ctx.lineTo(150 + 780 * u, 500); ctx.stroke(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(160, 630); ctx.lineTo(160 + 770 * u, 522); ctx.stroke(); ctx.restore(); }
    ctx.restore();
    if (t >= EV.segundo - 0.1) { ctx.save(); ctx.translate(540, 820); ctx.rotate(0.02); ctx.fillStyle = PK.cream; ctx.fillRect(-330, -52, 660, 104); txtC('EL 2º MEJOR:', 0, 4, 66, PK.coal, 900, '2px'); ctx.restore(); }
    BIG('HOY', 540, 1080, 400, PK.yellow, PK.coal, EV.hoy2 - 0.04, t, -0.04, 840);
    RESERVED.push([100, 200, 980, 1300]);
  }
  ctx.restore();
}

// ------------------------------------------------------------------ rótulos sobre el 3D: 25 AÑOS / ACTITUD: 98 / ¿ABUELO?, la barra de vida, la excusa de oferta
function overlays(t, set, fr, J) {
  if (set === 'home') {
    let R = null;
    if (J && t >= EV.n25 - 0.05 && t < EV.abuelo - 0.1) {
      const p = S(J.world(J.head)), old = t >= EV.n98 - 0.05; if (p[2] < 1) {
        const x = clamp(p[0], 300, 760), y = clamp(p[1] - 250, 260, 900), t0 = old ? EV.n98 - 0.05 : EV.n25 - 0.05, e = 1 + 0.6 * (1 - easeOut(prog(t, t0, t0 + 0.1)));
        ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(old ? 0.04 : -0.04); ctx.fillStyle = old ? PK.red : PK.yellow; ctx.fillRect(-230, -56, 460, 112); txtC(old ? 'ACTITUD: 98' : 'EDAD: 25', 0, 4, 70, old ? PK.cream : PK.coal, 900, '1px'); ctx.restore();
        R = [x - 240, y - 70, x + 240, y + 70];
      }
    }
    if (t >= EV.abuelo + 0.02) { const e = 1 + 1.0 * (1 - easeOut(prog(t, EV.abuelo + 0.02, EV.abuelo + 0.14))); stampMark(540, 420, 1.55 * e, -0.08, 1, '¿ABUELO?', PK.red, true); R = [140, 320, 940, 520]; }
    return R;
  }
  if (set === 'station' && t >= EV.quedan - 0.05 && t < 14.2) {
    // la barra de vida: llena solo al 30 % y QUEDAN +50 AÑOS
    const e = easeOut(prog(t, EV.quedan - 0.05, EV.quedan + 0.2)), fill = 0.3 * smooth(prog(t, EV.quedan, EV.n50 + 0.3));
    ctx.save(); ctx.translate(540, 330); ctx.scale(0.8 + 0.2 * e, 0.8 + 0.2 * e); ctx.globalAlpha = e;
    ctx.fillStyle = PK.coal; ctx.fillRect(-410, -70, 820, 140); ctx.strokeStyle = PK.cream; ctx.lineWidth = 6; ctx.strokeRect(-392, -52, 784, 104);
    ctx.fillStyle = PK.blue; ctx.fillRect(-386, -46, 772 * fill, 92); ctx.fillStyle = PK.yellow; ctx.fillRect(-386 + 772 * fill - 8, -46, 8, 92);
    for (let k = 1; k < 10; k++) { ctx.fillStyle = 'rgba(245,240,232,0.25)'; ctx.fillRect(-386 + 77.2 * k, -46, 3, 92); }
    txtC(`VIDA ${Math.round(fill * 100)}%`, -386 + 772 * fill / 2 + 10, 4, 44, PK.cream, 900, '1px');
    ctx.restore();
    if (t >= EV.n50 - 0.05) { const e2 = 1 + 0.6 * (1 - easeOut(prog(t, EV.n50 - 0.05, EV.n50 + 0.1))); ctx.save(); ctx.translate(600, 470); ctx.scale(e2, e2); ctx.rotate(0.03); ctx.fillStyle = PK.yellow; ctx.fillRect(-300, -52, 600, 104); txtC('QUEDAN +50 AÑOS', 0, 4, 62, PK.coal, 900, '1px'); ctx.restore(); }
    return [120, 250, 960, 530];
  }
  if (set === 'station' && t >= EV.barata) {
    const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.barata, EV.barata + 0.12)));
    ctx.save(); ctx.translate(560, 470); ctx.scale(e, e); ctx.rotate(-0.07);
    ctx.fillStyle = PK.yellow; ctx.beginPath(); ctx.moveTo(-300, -80); ctx.lineTo(220, -80); ctx.lineTo(300, 0); ctx.lineTo(220, 80); ctx.lineTo(-300, 80); ctx.closePath(); ctx.fill(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.stroke();
    ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(225, 0, 16, 0, 7); ctx.fill();
    txtC('EXCUSA', -50, -28, 54, PK.coal, 900, '2px'); txtC('$0.99', -50, 34, 70, PK.red, 900, '0px');
    ctx.restore();
    return [240, 370, 880, 570];
  }
  if (set === 'roof' && t >= FINAL_TITLE_T()) return [110, 220, 970, 820];
  return null;
}
const FINAL_TITLE_T = () => EV.sigueme - 0.1;
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { plus5: 'yel', pick: 'cream', ayer: 'red' };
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
  const idx = SUBS.findIndex((s) => t >= s.t0 && t < s.t1); if (idx < 0) return null;
  const b = SUBS[idx];
  const L = layoutSub(b), bg = bgOf(set, t), C = subColors(bg);
  const sh = shotAt(t).i, prefs = set === 'split' ? ['bottom'] : !FLAT[set] ? ['bottom', 'top', 'low'] : set !== 'clock' ? ['bottom', 'top'] : FLAT[set] ? (idx % 2 ? ['bottom', 'top'] : ['top', 'bottom']) : sh % 2 ? ['bottom', 'top', 'low', 'upper'] : ['top', 'bottom', 'upper', 'low'];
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
  if (L.P.serif && /tren/.test(b.text) && t >= b.t0 + 0.55) { const u = easeOut(prog(t, b.t0 + 0.55, b.t0 + 0.8)), ly = y + L.lh * 0.5; ctx.strokeStyle = PK.red; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0 - 10, ly + 14); ctx.lineTo(x0 - 10 + (L.w + 20) * u, ly - 10); ctx.stroke(); }
  ctx.restore();
  return [SAFE.left, y - 20, W - SAFE.right, y + L.h + 20];
}
// ------------------------------------------------------------------ el cierre: ENVEJECES IGUAL / EMPIEZA ESTA TARDE
function finalTitle(t, fr) {
  const t0 = FINAL_TITLE_T(); if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 380); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 150px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s = Math.min(1, 820 / ctx.measureText('ENVEJECES').width); ctx.scale(s, s);
  for (const [w, y] of [['ENVEJECES', -78], ['IGUAL', 70]]) { ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillText(w, 8, y + 8); ctx.shadowColor = 'rgba(255,183,3,0.8)'; ctx.shadowBlur = 26; ctx.fillStyle = PK.cream; ctx.fillText(w, 0, y); ctx.shadowBlur = 0; }
  ctx.letterSpacing = '0px'; ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 680); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.yellow; ctx.fillRect(-415, -125, 830, 250);
  ctx.font = `900 104px ${SANS}`; ctx.letterSpacing = '-2px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 790 / ctx.measureText('ESTA TARDE').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.coal; ctx.fillText('EMPIEZA', 0, -50); ctx.fillText('ESTA TARDE', 0, 62); ctx.letterSpacing = '0px';
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false, LAST_J = null;
const GRADE = { home: '#fff4e8', station: '#eef2ff', class: '#f6f4ea', splitL: '#dfe6ff', splitR: '#fff0dc', stairs: '#eef0ff', pm: '#fff4e4', roof: '#fff0dc' };
function render3D(t, tq, fr, set, side) {
  const S2 = side ? 'split' + side : set;
  const A = heroAt(side ? tq : shotAt(tq).i === shotAt(t).i ? tq : t, set, side);
  applyCam(t, set, A, side);
  setLights(t, S2, A);
  drawSky(t, S2);
  PL.forEach((p) => { p.m.visible = false; });
  updateWorld(t, S2);
  const J = A.alpha > 0 ? drawActor(PL[0], A, tq, fr, heroStyle(set, A, t, side)) : null;
  drawMockers(tq, fr, S2);
  postActor(t, S2, A, J);
  particles(t, S2, A, J);
  const [x, y, w, h] = side ? CARD[side] : [0, 0, W, H];
  renderer.setScissorTest(!!side); renderer.setViewport(x, H - y - h, w, h); renderer.setScissor(x, H - y - h, w, h);
  renderer.render(scene, camera);
  renderer.setScissorTest(false);
  ctx.drawImage(glCanvas, x, y, w, h, x, y, w, h);
  const hl = [];
  if (J) { const ch = S(J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2])); const g = kin(t, side); if (g > 0.01) hl.push([ch[0], ch[1], (160 + 240 * g) * (side ? 0.6 : 1), '255,183,3', 0.04 + 0.3 * g]); }
  if (S2 === 'splitR' || S2 === 'roof') { const p = S(ROOF_SUN.getWorldPosition(V3(0, 0, 0))); if (p[2] < 1) hl.push([p[0], p[1], side ? 500 : 900, '255,170,60', 0.3]); }
  if (S2 === 'pm' && t >= EV.n365 - 0.3) { const p = S(DESK_CAL.stand.getWorldPosition(V3(0, 0, 0))); if (p[2] < 1) hl.push([p[0], p[1] - 60, 380, '255,230,0', 0.12 + 0.12 * kin(t)]); }
  if (S2 === 'splitL' || S2 === 'pm') { const p = S(V3(ROOM_X - 1.2, 1.0, -1.6)); if (p[2] < 1) hl.push([p[0], p[1], side ? 260 : 420, '90,130,255', S2 === 'pm' ? 0.1 : 0.18]); }
  if (S2 === 'station' && t >= 11.6 && t < 16.2) { const p = S(V3(STATION_X, 1.4, -2.2)); if (p[2] < 1) hl.push([p[0], p[1], 600, '255,230,140', 0.18 * win(t, 12.0, 15.8, 0.4)]); }
  ctx.save(); if (side) { ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); }
  for (const q of hl) halo(...q);
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[S2] || '#ffffff'; ctx.fillRect(x, y, w, h); ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
  return J;
}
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
  } else if (set === 'split') {
    // pantalla dividida sin texto encima: a la izquierda, el sofá frío envejeciendo; a la derecha, la azotea dorada del edificio de 5 años
    ctx.fillStyle = PK.coal; ctx.fillRect(0, 0, W, H);
    const e = easeOut(prog(t, T.SPLIT, T.SPLIT + 0.25));
    for (const side of ['L', 'R']) { render3D(t, tq, fr, set, side); VIEW.x0 = 0; VIEW.y0 = 0; VIEW.w = W; VIEW.h = H; }
    camera = CAMS.F;
    const [lx, ly, lw, lh] = CARD.L, [rx, ry, rw, rh] = CARD.R;
    // la tarjeta que habla se enciende, la otra se apaga un poco
    const lFocus = win(t, EV.o_sentado - 0.1, EV.ay + 1.2, 0.25), rFocus = win(t, EV.unica, EV.querias + 0.5, 0.25);
    ctx.fillStyle = `rgba(8,9,14,${0.5 * lFocus})`; ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = `rgba(8,9,14,${0.4 * rFocus})`; ctx.fillRect(lx, ly, lw, lh);
    ctx.save(); ctx.lineWidth = 10;
    ctx.strokeStyle = PK.blue; ctx.shadowColor = PK.blue; ctx.shadowBlur = 30 * (0.4 + lFocus); ctx.strokeRect(lx, ly, lw, lh);
    ctx.strokeStyle = PK.gold; ctx.shadowColor = PK.gold; ctx.shadowBlur = 30 * (0.4 + rFocus); ctx.strokeRect(rx, ry, rw, rh);
    // costura kintsugi dorada en la tarjeta del que construye
    ctx.shadowBlur = 18; ctx.lineWidth = 6; ctx.strokeStyle = PK.gold; ctx.beginPath(); const r = mulberry32(77); let px = rx + rw * 0.18, py = ry; ctx.moveTo(px, py);
    const u = smooth(prog(t, T.SPLIT + 0.2, EV.cuerpo)); while (py < ry + rh * u) { px = clamp(px + (r() - 0.45) * 60, rx + 20, rx + rw - 20); py += 40 + r() * 50; ctx.lineTo(px, Math.min(py, ry + rh * u)); } ctx.stroke();
    ctx.restore();
    // entrada: las tarjetas se abren desde el centro
    if (e < 1) { ctx.fillStyle = PK.coal; ctx.fillRect(0, 0, W * 0.5 * (1 - e), H); ctx.fillRect(W - W * 0.5 * (1 - e), 0, W * 0.5 * (1 - e), H); }
    vignette(0.45); grain(0.35);
  } else {
    const J = render3D(t, tq, fr, set); LAST_J = J;
    if (J) { headRect(J); bodyRect(J); }
    vignette(0.55);
    grain(0.35);
  }
  // destellos de 3 cuadros
  for (const [tt, c] of [[EV.kick, '245,240,232'], [EV.abuelo, '255,30,39'], [T.PLUS5, '255,230,0'], [EV.envejecer, '245,240,232'], [T.STAIRS, '255,183,3'], [CROWN_LAND(), '255,230,0'], [EV.llegaste, '255,183,3'], [EV.hoy2, '255,230,0'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr, LAST_J); if (o) RESERVED.push(o); }
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return null; };
  const bdg = (txt, rot, cr, t0, sc = 1) => { const y = bY(60); if (y) RESERVED.push(badge(txt, 540, y, rot, cr, t0, t, fr, sc)); };
  if (set === 'station' && t >= EV.tren + 0.5) bdg('[ PRÓXIMO TREN: YA ]', -0.02, false, EV.tren + 0.5, 0.85);
  if (set === 'stairs' && t >= EV.ano) bdg('[ 1 AÑO DESPUÉS ]', 0.02, false, EV.ano, 0.85);
  if (set === 'pm' && t >= EV.gracias) bdg('[ DÍA 1 / 365 ]', -0.02, false, EV.gracias, 0.9);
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
