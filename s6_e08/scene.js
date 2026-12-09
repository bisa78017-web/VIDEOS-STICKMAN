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

// ------------------------------------------------------------------ paleta T6 E08 (negro carbón, naranja fuego, magenta eléctrico, papel crema + oro kintsugi / blanco neón)
// claves de color del póster: mag = naranja fuego, cyan = magenta eléctrico (la culpa), fire = oro; gold = oro kintsugi
const PK = { coal: '#08080C', mag: '#FF5E00', fire: '#FFB703', cyan: '#FF006E', violet: '#FF006E', cream: '#F5F0E8', gold: '#FFB703', yellow: '#FFB703', red: '#FF006E', green: '#FF5E00', orange: '#FF5E00', blue: '#FF006E', lime: '#FF5E00', turq: '#FF006E', magenta: '#FF006E', white: '#FFFFFF' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const ROOM_X = 0, BED_X = 80, SHOP_X = 160;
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


// ------------------------------------------------------------------ T6 E08: el salón del sofá enorme (con el escritorio de las «pausas merecidas» y el reloj de 10 HORAS), el dormitorio de las tareas colgando y el taller de los checks dorados
const TASKS = ['INFORME', 'EMAILS', 'GYM', 'PROYECTO', 'LLAMADA'];
const softBox = (grp, mat, x0, x1, y0, y1, z0, z1, r = 0.06) => { const m = box(grp, mat, x0, x1, y0, y1, z0, z1); m.geometry.dispose(); m.geometry = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, 4, 2, 4); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { const dx = Math.abs(p.getX(i)) / ((x1 - x0) / 2), dz = Math.abs(p.getZ(i)) / ((z1 - z0) / 2); p.setY(i, y - r * (dx * dx + dz * dz) * 0.5); } } m.geometry.computeVertexNormals(); return m; };
// ---- el salón
const ROOM_G = new THREE.Group(); scene.add(ROOM_G);
const SOFA_X = ROOM_X - 1.3, SEAT = 0.48, DESK_X = ROOM_X + 2.4, DESK_TOP = 0.76, CHAIR_X = DESK_X - 0.78, CHAIR_SEAT = 0.5;
const BOX_P = V3(DESK_X + 0.42, DESK_TOP, -0.3);
let TASKB = null, LAPTOP = null, PHONE = null, CLOCK3 = null, TASKBOX = null, RM_RAYS = null, RM_TROPHY = null, RM_GOLDS = [];
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(18, 10), stdM('#ffffff', { map: tiled(T_WOOD, 6, 3), color: col('#6a5444'), roughness: 0.55 })); fl.rotation.x = -Math.PI / 2; fl.position.set(ROOM_X, 0, -1.5); ROOM_G.add(fl);
  // pared de fondo color berenjena con molduras, pared lateral y techo
  const wp = flatTex((g, w, h) => { g.fillStyle = '#2a1424'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(255,255,255,0.03)'; g.fillRect(x, 0, 30, h); } const r = mulberry32(5); for (let k = 0; k < 24; k++) { g.fillStyle = `rgba(10,6,10,${r() * 0.2})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 50, 10 + r() * 30, 0, 0, 7); g.fill(); } }, 512, 256);
  wp.wrapS = wp.wrapT = THREE.RepeatWrapping; wp.repeat.set(6, 2);
  const wallM = stdM('#ffffff', { map: wp, roughness: 0.9 });
  box(ROOM_G, wallM, ROOM_X - 7, ROOM_X - 2.35, 0, 3.4, -3.6, -3.4); box(ROOM_G, wallM, ROOM_X - 0.35, ROOM_X + 7, 0, 3.4, -3.6, -3.4);
  box(ROOM_G, wallM, ROOM_X - 2.35, ROOM_X - 0.35, 0, 1.25, -3.6, -3.4); box(ROOM_G, wallM, ROOM_X - 2.35, ROOM_X - 0.35, 2.65, 3.4, -3.6, -3.4);
  box(ROOM_G, wallM, ROOM_X - 4.8, ROOM_X - 4.6, 0, 3.4, -3.6, 3);
  box(ROOM_G, stdM('#120a10'), ROOM_X - 7, ROOM_X + 7, 0, 0.12, -3.4, -3.36);
  box(ROOM_G, stdM('#f0e6d6', { roughness: 0.6 }), ROOM_X - 7, ROOM_X + 7, 2.2, 2.25, -3.4, -3.37);
  box(ROOM_G, stdM('#0a0608'), ROOM_X - 7, ROOM_X + 7, 3.4, 3.5, -3.6, 3);
  // ventanal detrás del sofá: la ciudad de noche y la luna
  const night = flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a0620'); gr.addColorStop(0.7, '#2a0a2a'); gr.addColorStop(1, '#4a1a10'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = mulberry32(3); for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(255,255,255,${r() * 0.6})`; g.fillRect(r() * w, r() * h * 0.5, 2, 2); } g.fillStyle = '#f6ecd0'; g.beginPath(); g.arc(w * 0.72, h * 0.25, 34, 0, 7); g.fill(); for (let k = 0; k < 14; k++) { const x = k * w / 14, hh = h * (0.25 + r() * 0.35); g.fillStyle = '#0c0814'; g.fillRect(x, h - hh, w / 14 - 4, hh); for (let j = 0; j < 20; j++) if (r() < 0.4) { g.fillStyle = r() < 0.6 ? '#ffb060' : '#ff4a9a'; g.fillRect(x + 4 + r() * (w / 14 - 14), h - hh + 6 + r() * (hh - 10), 5, 7); } } }, 512, 384);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.4), basic(col('#ffffff'), { map: night })); win.position.set(ROOM_X - 1.35, 1.95, -3.55); ROOM_G.add(win);
  const wf = stdM('#1a0e14'); for (const x of [-2.35, -1.35, -0.35]) box(ROOM_G, wf, ROOM_X + x - 0.04, ROOM_X + x + 0.04, 1.25, 2.65, -3.5, -3.36); for (const y of [1.25, 2.65]) box(ROOM_G, wf, ROOM_X - 2.39, ROOM_X - 0.31, y - 0.04, y + 0.04, -3.5, -3.34);
  glowSprite(ROOM_G, ROOM_X - 0.9, 2.3, -3.3, 1.4, '#c8d0ff', 0.18);
  // EL SOFÁ ENORME de terciopelo magenta oscuro: tres cojines, respaldo, brazos redondeados y cojines de color
  const vel = stdM('#4a0a26', { roughness: 0.92 }), vel2 = stdM('#5e0e30', { roughness: 0.9 });
  box(ROOM_G, vel, SOFA_X - 1.2, SOFA_X + 1.2, 0.12, 0.36, -0.6, 0.25);
  for (let k = 0; k < 3; k++) softBox(ROOM_G, vel2, SOFA_X - 1.18 + k * 0.795, SOFA_X - 0.405 + k * 0.795, 0.36, SEAT, -0.58, 0.26, 0.05);
  box(ROOM_G, vel, SOFA_X - 1.2, SOFA_X + 1.2, 0.12, 1.08, -0.86, -0.6);
  for (let k = 0; k < 3; k++) softBox(ROOM_G, vel2, SOFA_X - 1.15 + k * 0.78, SOFA_X - 0.41 + k * 0.78, SEAT, 0.98, -0.66, -0.5, 0.06);
  for (const s of [-1, 1]) { softBox(ROOM_G, vel, SOFA_X + s * 1.2 - (s > 0 ? 0 : 0.24), SOFA_X + s * 1.2 + (s > 0 ? 0.24 : 0), 0.12, 0.72, -0.86, 0.28, 0.08); }
  for (const [dx, dz] of [[-1.35, -0.78], [1.35, -0.78], [-1.35, 0.2], [1.35, 0.2]]) cyl(ROOM_G, stdM('#c8a060', { metalness: 0.7, roughness: 0.3 }), SOFA_X + dx, 0, 0.12, dz, 0.025, 0.035, 10);
  for (const [dx, c, rz] of [[-0.95, '#FF5E00', 0.3], [0.95, '#FFB703', -0.25]]) { const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.38, 0.12), stdM(c, { roughness: 0.95 })); c1.position.set(SOFA_X + dx, SEAT + 0.22, -0.45); c1.rotation.set(-0.3, 0, rz); ROOM_G.add(c1); }
  // manta arrugada sobre el brazo y control remoto
  const bl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.9), stdM('#F5F0E8', { roughness: 1 })); bl.position.set(SOFA_X + 1.32, 0.74, -0.25); bl.rotation.z = 0.15; ROOM_G.add(bl);
  // mesita baja con papas, latas y el celular boca arriba brillando
  box(ROOM_G, darkWood, ROOM_X - 0.75, ROOM_X + 0.25, 0.3, 0.34, 0.75, 1.15); for (const [dx, dz] of [[-0.7, 0.8], [0.2, 0.8], [-0.7, 1.1], [0.2, 1.1]]) box(ROOM_G, darkWood, ROOM_X + dx - 0.02, ROOM_X + dx + 0.02, 0, 0.3, dz - 0.02, dz + 0.02);
  for (const [dx, dz, c] of [[-0.55, 0.9, '#FF006E'], [-0.42, 1.02, '#FF5E00'], [0.08, 0.86, '#c8ccd4']]) cyl(ROOM_G, stdM(c, { metalness: 0.6, roughness: 0.3 }), ROOM_X + dx, 0.34, 0.46, dz, 0.033, 0.033, 12);
  { const bag = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.1), stdM('#ffffff', { map: labelTex([{ t: 'PAPAS', size: 54, y: 60, c: '#FF006E' }, { t: 'XXL', size: 70, y: 140, c: '#08080C' }], 160, 200, { bg: '#FFB703' }) })); bag.position.set(ROOM_X - 0.15, 0.48, 0.95); bag.rotation.set(-0.4, 0.3, 0.2); ROOM_G.add(bag); }
  // lámpara de pie naranja junto al sofá y mesita lateral con plantas
  cyl(ROOM_G, metalM, ROOM_X - 3.0, 0, 1.55, -0.9, 0.02, 0.02, 8); cyl(ROOM_G, metalM, ROOM_X - 3.0, 0, 0.03, -0.9, 0.2, 0.2, 20);
  cyl(ROOM_G, stdM('#FF5E00', { emissive: col('#ff5e00'), emissiveIntensity: 0.7, side: THREE.DoubleSide }), ROOM_X - 3.0, 1.45, 1.75, -0.9, 0.26, 0.17, 18); glowSprite(ROOM_G, ROOM_X - 3.0, 1.55, -0.9, 1.7, '#ff7a2a', 0.4);
  for (const [x, z, h] of [[ROOM_X - 4.1, -2.6, 1.2], [ROOM_X + 4.3, -2.9, 1.5]]) { cyl(ROOM_G, stdM('#c86a3a'), x, 0, 0.42, z, 0.18, 0.22, 14); for (let k = 0; k < 9; k++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.06, h * 0.7, 4), stdM('#2a6a3a', { roughness: 0.8 })); l.geometry.translate(0, h * 0.35, 0); l.position.set(x, 0.42, z); l.rotation.set(0.55 * Math.sin(k * 0.8), k * 0.8, 0.55 * Math.cos(k * 0.8)); ROOM_G.add(l); } }
  // alfombra redonda de rayas
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.6, 48), stdM('#ffffff', { map: flatTex((g, w, h) => { for (let k = 0; k < 10; k++) { g.fillStyle = ['#3a1020', '#5a1a2a', '#FF5E00', '#3a1020', '#F5F0E8'][k % 5]; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - k * w / 20, 0, 7); g.fill(); } }, 512, 512), roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.scale.set(1.4, 0.8, 1); rug.position.set(ROOM_X - 0.6, 0.004, 0.6); ROOM_G.add(rug);
  // pizarra «TAREAS HOY» en la pared (0 / 5 al principio, 5 / 5 al final)
  { const [c, g] = canvas(768, 576); TASKB = { c, g, tex: cvTex(c), last: null }; box(ROOM_G, stdM('#c8ccd4', { metalness: 0.6 }), ROOM_X + 0.4, ROOM_X + 1.56, 1.3, 2.18, -3.4, -3.36); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.82), stdM('#ffffff', { map: TASKB.tex, roughness: 0.5, emissive: col('#ffffff'), emissiveMap: TASKB.tex, emissiveIntensity: 0.25 })); m.position.set(ROOM_X + 0.98, 1.74, -3.355); ROOM_G.add(m); }
  // notas adhesivas «MAÑANA EMPIEZO» y pósteres motivacionales irónicos
  for (let k = 0; k < 7; k++) { const r = mulberry32(k + 30); const n = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), stdM('#ffffff', { map: labelTex([{ t: ['MAÑANA', 'LUEGO', 'EL LUNES', 'DESPUÉS', 'MAÑANA', 'YA MERO', 'LUEGO'][k], size: 34, y: 64, c: '#08080C' }], 128, 128, { bg: ['#FFB703', '#FF5E00', '#F5F0E8', '#FF006E'][k % 4] }), roughness: 0.9 })); n.position.set(ROOM_X + 1.85 + (k % 4) * 0.2 + r() * 0.05, 1.45 + Math.floor(k / 4) * 0.2 + r() * 0.04, -3.35); n.rotation.z = (r() - 0.5) * 0.3; ROOM_G.add(n); }
  plane(ROOM_G, labelTex([{ t: 'TRABAJA', size: 64, y: 90, c: '#F5F0E8' }, { t: 'DURO', size: 96, y: 190, c: '#FF5E00' }], 256, 300, { bg: '#120a10' }), 0.5, 0.58, ROOM_X + 3.4, 1.85, -3.38);
  plane(ROOM_G, labelTex([{ t: '☾ 5 MIN', size: 50, y: 70, c: '#FFB703' }, { t: 'MÁS', size: 70, y: 150, c: '#F5F0E8' }], 256, 220, { bg: '#3a0a24' }), 0.46, 0.4, ROOM_X - 3.3, 1.95, -3.38);
  // EL ESCRITORIO: laptop, lámpara, taza, el celular, la cajita «TAREA: 1 HR» y la silla de oficina
  box(ROOM_G, stdM('#2a1a12', { roughness: 0.55 }), DESK_X - 0.55, DESK_X + 0.6, DESK_TOP - 0.05, DESK_TOP, -1.0, -0.2);
  for (const [dx, dz] of [[-0.5, -0.95], [0.55, -0.95], [-0.5, -0.25], [0.55, -0.25]]) box(ROOM_G, metalM, DESK_X + dx - 0.022, DESK_X + dx + 0.022, 0, DESK_TOP - 0.05, dz - 0.022, dz + 0.022);
  box(ROOM_G, stdM('#3a2418'), DESK_X + 0.05, DESK_X + 0.58, DESK_TOP - 0.3, DESK_TOP - 0.05, -0.98, -0.24);
  { LAPTOP = new THREE.Group(); LAPTOP.position.set(DESK_X - 0.2, DESK_TOP, -0.6); ROOM_G.add(LAPTOP);
    box(LAPTOP, stdM('#c8ccd4', { metalness: 0.7, roughness: 0.3 }), -0.02, 0.3, 0, 0.018, -0.2, 0.2);
    const lid = new THREE.Group(); lid.position.set(0.3, 0.018, 0); LAPTOP.add(lid); LAPTOP.userData.lid = lid;
    box(lid, stdM('#c8ccd4', { metalness: 0.7, roughness: 0.3 }), -0.012, 0, 0, 0.28, -0.2, 0.2);
    const [c, g] = canvas(512, 352); LAPTOP.userData.scr = { c, g, tex: cvTex(c), last: null };
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.26), new THREE.MeshBasicMaterial({ map: LAPTOP.userData.scr.tex, toneMapped: false })); scr.rotation.y = -Math.PI / 2; scr.position.set(-0.014, 0.14, 0); lid.add(scr);
    lid.rotation.z = 0.32; LAPTOP.userData.glow = glowSprite(ROOM_G, DESK_X - 0.27, DESK_TOP + 0.18, -0.6, 0.9, '#ff9a4a', 0.35); }
  { PHONE = new THREE.Group(); PHONE.position.set(DESK_X - 0.28, DESK_TOP + 0.006, -0.34); ROOM_G.add(PHONE);
    box(PHONE, stdM('#08080C', { metalness: 0.5, roughness: 0.3 }), -0.04, 0.04, 0, 0.01, -0.08, 0.08);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.072, 0.15), new THREE.MeshBasicMaterial({ map: labelTex([{ t: '♥ 99+', size: 40, y: 70, c: '#FF006E' }, { t: 'REELS', size: 34, y: 150, c: '#F5F0E8' }], 128, 256, { bg: '#2a0a3a' }), toneMapped: false })); s.rotation.x = -Math.PI / 2; s.position.y = 0.011; PHONE.add(s); PHONE.userData.scr = s; }
  cyl(ROOM_G, stdM('#F5F0E8'), DESK_X - 0.42, DESK_TOP, DESK_TOP + 0.11, -0.86, 0.045, 0.045, 14);
  cyl(ROOM_G, stdM('#08080C'), DESK_X + 0.45, DESK_TOP, DESK_TOP + 0.02, -0.88, 0.08, 0.08, 14); rod(ROOM_G, stdM('#08080C'), V3(DESK_X + 0.45, DESK_TOP, -0.88), V3(DESK_X + 0.38, DESK_TOP + 0.45, -0.8), 0.012, 6);
  { const sh = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.14, 16, 1, true), stdM('#FF5E00', { side: THREE.DoubleSide, emissive: col('#ff5e00'), emissiveIntensity: 0.5 })); sh.position.set(DESK_X + 0.3, DESK_TOP + 0.43, -0.74); sh.rotation.z = 0.7; ROOM_G.add(sh); }
  { box(ROOM_G, stdM('#3a2418'), DESK_X - 0.52, DESK_X - 0.1, DESK_TOP - 0.17, DESK_TOP - 0.05, -0.98, -0.24); box(ROOM_G, stdM('#4a2e1e'), DESK_X - 0.5, DESK_X - 0.12, DESK_TOP - 0.155, DESK_TOP - 0.065, -0.24, -0.22); box(ROOM_G, metalM, DESK_X - 0.36, DESK_X - 0.26, DESK_TOP - 0.12, DESK_TOP - 0.1, -0.22, -0.2); }
  // la cajita diminuta de la tarea de 1 hora (se aplasta bajo el reloj)
  TASKBOX = new THREE.Group(); TASKBOX.position.copy(BOX_P); ROOM_G.add(TASKBOX);
  { const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), [stdM('#c8a070'), stdM('#c8a070'), stdM('#d8b080'), stdM('#a88050'), stdM('#ffffff', { map: labelTex([{ t: 'TAREA', size: 40, y: 44, c: '#08080C' }, { t: '1 HR', size: 50, y: 100, c: '#FF006E' }], 128, 128, { bg: '#e8c898' }) }), stdM('#c8a070')]); m.position.y = 0.06; TASKBOX.add(m); }
  // EL RELOJ GIGANTE «10 HORAS» que cae sobre la cajita
  CLOCK3 = new THREE.Group(); ROOM_G.add(CLOCK3);
  { const R = 0.5;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.06, R + 0.06, 0.16, 48), stdM('#FF006E', { metalness: 0.5, roughness: 0.3 })); rim.rotation.x = Math.PI / 2; CLOCK3.add(rim);
    const face = new THREE.Mesh(new THREE.CircleGeometry(R, 48), new THREE.MeshBasicMaterial({ map: flatTex((g, w, h) => { g.fillStyle = '#F5F0E8'; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 7); g.fill(); g.fillStyle = '#08080C'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let k = 1; k <= 12; k++) { const a = k / 12 * Math.PI * 2; if (k % 3) { g.fillRect(w / 2 + Math.sin(a) * w * 0.42 - 6, h / 2 - Math.cos(a) * h * 0.42 - 6, 12, 12); continue; } g.font = `900 72px ${W_FONT}`; g.fillText(String(k), w / 2 + Math.sin(a) * w * 0.38, h / 2 - Math.cos(a) * h * 0.38); } g.fillStyle = '#FF006E'; rrect(g, w / 2 - 125, h * 0.68 - 34, 250, 68, 28); g.fill(); g.fillStyle = '#F5F0E8'; g.font = `900 46px ${W_FONT}`; g.fillText('10 HORAS', w / 2, h * 0.68 + 3); }, 512, 512), toneMapped: false })); face.position.z = 0.081; CLOCK3.add(face);
    const hand = (L, wd, c) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(wd, L, 0.01), basic(col(c))); m.position.y = L / 2 - 0.03; g.add(m); g.position.z = 0.09; CLOCK3.add(g); return g; };
    CLOCK3.userData.h = hand(R * 0.55, 0.04, '#08080C'); CLOCK3.userData.m = hand(R * 0.82, 0.025, '#FF5E00');
    for (const s of [-1, 1]) { const bell = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), stdM('#FF006E', { metalness: 0.6, roughness: 0.3 })); bell.position.set(s * 0.36, R * 0.92, 0); bell.rotation.z = -s * 0.5; CLOCK3.add(bell); }
    for (const s of [-1, 1]) rod(CLOCK3, metalM, V3(s * 0.3, -R * 0.85, 0), V3(s * 0.42, -R - 0.12, 0), 0.025, 6);
    CLOCK3.userData.glow = glowSprite(ROOM_G, 0, 0, 0, 2.2, '#FF006E', 0.0); CLOCK3.userData.R = R; }
  // silla de oficina
  { const ch = stdM('#14141c', { roughness: 0.6 }); box(ROOM_G, ch, CHAIR_X - 0.26, CHAIR_X + 0.24, CHAIR_SEAT - 0.07, CHAIR_SEAT, -0.85, -0.35); box(ROOM_G, ch, CHAIR_X - 0.32, CHAIR_X - 0.26, CHAIR_SEAT, CHAIR_SEAT + 0.6, -0.82, -0.38); cyl(ROOM_G, metalM, CHAIR_X, 0.08, CHAIR_SEAT - 0.07, -0.6, 0.03, 0.03, 8); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; rod(ROOM_G, metalM, V3(CHAIR_X, 0.08, -0.6), V3(CHAIR_X + 0.26 * Math.cos(a), 0.04, -0.6 + 0.26 * Math.sin(a)), 0.015, 6); } }
  // estantería con libros y el trofeo (de oro al final)
  for (let s = 0; s < 4; s++) { box(ROOM_G, darkWood, ROOM_X + 3.9, ROOM_X + 5.0, 0.5 + s * 0.5, 0.53 + s * 0.5, -3.4, -3.05); const r = mulberry32(s + 9); let x = ROOM_X + 3.94; while (x < ROOM_X + 4.8) { const w = 0.04 + r() * 0.05, h = 0.25 + r() * 0.15; box(ROOM_G, stdM(['#FF5E00', '#FF006E', '#F5F0E8', '#3a1a2a', '#FFB703'][Math.floor(r() * 5)]), x, x + w, 0.53 + s * 0.5, 0.53 + s * 0.5 + h, -3.35, -3.12); x += w + 0.01; } }
  for (const x of [ROOM_X + 3.88, ROOM_X + 5.02]) box(ROOM_G, darkWood, x - 0.02, x + 0.02, 0, 2.1, -3.4, -3.05);
  RM_TROPHY = new THREE.Group(); RM_TROPHY.position.set(ROOM_X + 4.75, 2.03, -3.22); ROOM_G.add(RM_TROPHY);
  { const tm = stdM('#8a8a92', { metalness: 0.8, roughness: 0.3 }); RM_TROPHY.userData.m = tm; cyl(RM_TROPHY, tm, 0, 0, 0.05, 0, 0.06, 0.06, 12); cyl(RM_TROPHY, tm, 0, 0.05, 0.13, 0, 0.015, 0.015, 8); const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.035, 0.12, 16, 1, true), tm); cup.position.y = 0.19; RM_TROPHY.add(cup); }
  // rayos dorados que entran al final (la sala se inunda de luz)
  RM_RAYS = new THREE.Group(); ROOM_G.add(RM_RAYS);
  for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 5.0), new THREE.MeshBasicMaterial({ map: SOFT, color: col('#ffc060'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.position.set(ROOM_X - 1.9 + k * 0.4, 1.6, -2.4 + k * 0.1); m.rotation.set(0, 0.2, 0.5); m.renderOrder = 5; RM_RAYS.add(m); }
  for (const [x, y, z] of [[ROOM_X - 1.3, 1.6, -0.2], [DESK_X, 1.4, -0.6], [ROOM_X + 1.0, 2.4, -2.8]]) RM_GOLDS.push(glowSprite(ROOM_G, x, y, z, 3.6, '#ffb84a', 0));
}
const rmKey = new THREE.SpotLight(col('#ff9a6a'), 0, 9, 0.6, 0.5, 1.2); rmKey.position.set(SOFA_X + 0.4, 3.3, 1.4); rmKey.target.position.set(SOFA_X, 0.5, -0.2); ROOM_G.add(rmKey, rmKey.target);
const rmLamp = plight(ROOM_G, '#ff9a4a', 0, 4, DESK_X + 0.25, DESK_TOP + 0.4, -0.55), rmWin = plight(ROOM_G, '#8a9aff', 0, 7, ROOM_X - 1.35, 2.0, -2.6), rmFloor = plight(ROOM_G, '#ff6a2a', 0, 5, ROOM_X - 3.0, 1.5, -0.6), rmGold = plight(ROOM_G, '#ffc060', 0, 12, ROOM_X - 0.6, 2.6, 0.8);

// ---- el dormitorio: la cama, las tareas pendientes colgando del techo como sombras
const BED_G = new THREE.Group(); scene.add(BED_G);
const MATT = 0.56, B_WALL = -2.4;
const PILLOW = { x0: BED_X - 1.18, x1: BED_X - 0.74 };
let BED_CLOCK = null; const HANG = [];
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 10), stdM('#ffffff', { map: tiled(T_WOOD, 7, 4), color: col('#3a2a30'), roughness: 0.5 })); floor.rotation.x = -Math.PI / 2; floor.position.set(BED_X, 0, -1); BED_G.add(floor);
  const wallM = stdM('#ffffff', { map: tiled(T_WALL, 6, 2), color: col('#2a1830') });
  const WX0 = BED_X + 1.5, WX1 = BED_X + 3.3, WY0 = 1.0, WY1 = 2.6;
  box(BED_G, wallM, BED_X - 6, WX0, 0, 3.6, B_WALL - 0.2, B_WALL); box(BED_G, wallM, WX1, BED_X + 8, 0, 3.6, B_WALL - 0.2, B_WALL);
  box(BED_G, wallM, WX0, WX1, 0, WY0, B_WALL - 0.2, B_WALL); box(BED_G, wallM, WX0, WX1, WY1, 3.6, B_WALL - 0.2, B_WALL);
  box(BED_G, wallM, BED_X - 3.4, BED_X - 3.2, 0, 3.6, B_WALL, 1.6);
  box(BED_G, stdM('#0a0610'), BED_X - 6, BED_X + 8, 3.6, 3.7, B_WALL - 0.2, 2);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), basic(col('#ffffff'), { map: flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#06061a'); gr.addColorStop(1, '#2a0a2a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = mulberry32(8); for (let k = 0; k < 80; k++) { g.fillStyle = `rgba(255,255,255,${r() * 0.7})`; g.fillRect(r() * w, r() * h * 0.6, 2, 2); } for (let k = 0; k < 20; k++) { const x = k * w / 20, hh = h * (0.15 + r() * 0.3); g.fillStyle = '#0a0812'; g.fillRect(x, h - hh, w / 20 - 3, hh); for (let j = 0; j < 12; j++) if (r() < 0.35) { g.fillStyle = r() < 0.5 ? '#ff9a4a' : '#ff4a9a'; g.fillRect(x + 3 + r() * (w / 20 - 10), h - hh + 5 + r() * (hh - 8), 4, 5); } } }, 512, 320) })); sky.position.set(BED_X + 2.4, 2.0, B_WALL - 3.2); BED_G.add(sky);
  glowSprite(BED_G, BED_X + 3.0, 2.35, B_WALL - 2.6, 0.55, '#e8f0ff', 0.9);
  const fr = stdM('#0c0a14', { roughness: 0.5 });
  for (const x of [WX0, (WX0 + WX1) / 2, WX1]) box(BED_G, fr, x - 0.04, x + 0.04, WY0, WY1, B_WALL - 0.15, B_WALL + 0.03);
  for (const y of [WY0, WY1]) box(BED_G, fr, WX0, WX1, y - 0.04, y + 0.04, B_WALL - 0.15, B_WALL + 0.06);
  const cur = stdM('#5a1a3a', { roughness: 0.95 }); for (let k = 0; k < 6; k++) box(BED_G, cur, WX0 - 0.35 + k * 0.08, WX0 - 0.29 + k * 0.08, 0.3, 2.9, B_WALL + 0.1 + (k % 2) * 0.05, B_WALL + 0.16 + (k % 2) * 0.05);
  // la cama
  const bedW = stdM('#2a1820', { roughness: 0.6 });
  box(BED_G, bedW, BED_X - 1.3, BED_X + 0.95, 0.06, 0.34, -1.75, -0.2);
  softBox(BED_G, stdM('#e0d8dc', { roughness: 0.9 }), BED_X - 1.26, BED_X + 0.92, 0.34, 0.5, -1.72, -0.23, 0.02);
  softBox(BED_G, stdM('#6a1a3a', { roughness: 0.95 }), BED_X - 0.62, BED_X + 0.95, 0.42, MATT, -1.76, -0.18, 0.05);
  box(BED_G, stdM('#4a0e2a', { roughness: 0.95 }), BED_X - 0.66, BED_X - 0.58, 0.42, MATT + 0.02, -1.76, -0.18);
  box(BED_G, stdM('#2a1420', { roughness: 0.8 }), BED_X - 1.42, BED_X - 1.3, 0, 1.25, -1.8, -0.15);
  for (let k = 0; k < 4; k++) softBox(BED_G, stdM('#3a1a2a', { roughness: 0.9 }), BED_X - 1.3, BED_X - 1.22, 0.55 + k * 0.17, 0.7 + k * 0.17, -1.75, -0.2, 0.01);
  softBox(BED_G, stdM('#f0e8ee', { roughness: 0.95 }), PILLOW.x0, PILLOW.x1, MATT - 0.06, MATT + 0.13, -1.5, -0.4, 0.06);
  // mesita con el despertador y la lámpara apagada; ropa tirada, pantuflas
  box(BED_G, darkWood, BED_X - 2.2, BED_X - 1.55, 0, 0.58, -1.45, -0.85);
  box(BED_G, stdM('#08080C', { metalness: 0.5, roughness: 0.3 }), BED_X - 2.05, BED_X - 1.7, 0.58, 0.76, -1.2, -1.02);
  { const [c, g] = canvas(420, 140); BED_CLOCK = { c, g, tex: cvTex(c), last: null }; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.11), new THREE.MeshBasicMaterial({ map: BED_CLOCK.tex, toneMapped: false })); m.position.set(BED_X - 1.875, 0.67, -1.015); BED_G.add(m); glowSprite(BED_G, BED_X - 1.875, 0.67, -0.95, 0.6, '#FF006E', 0.35); }
  cyl(BED_G, metalM, BED_X - 1.68, 0.58, 0.9, -1.32, 0.012, 0.012, 8); cyl(BED_G, stdM('#F5F0E8'), BED_X - 1.68, 0.9, 1.06, -1.32, 0.12, 0.07, 14);
  for (const [x, z, c] of [[BED_X + 1.4, 0.3, '#FF5E00'], [BED_X + 1.7, 0.1, '#F5F0E8'], [BED_X + 1.25, -0.05, '#3a1a4a']]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.3), stdM(c, { roughness: 1 })); m.position.set(x, 0.03, z); m.rotation.y = x * 3.1; BED_G.add(m); }
  for (const dx of [-0.12, 0.12]) box(BED_G, stdM('#FF006E', { roughness: 1 }), BED_X + 0.6 + dx - 0.05, BED_X + 0.6 + dx + 0.05, 0, 0.05, 0.25, 0.5);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), stdM('#3a1a2a', { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.scale.set(1.5, 1, 1); rug.position.set(BED_X + 2.2, 0.004, 0.1); BED_G.add(rug);
  for (let s = 0; s < 3; s++) { box(BED_G, darkWood, BED_X - 3.1, BED_X - 2.3, 0.6 + s * 0.55, 0.63 + s * 0.55, B_WALL, B_WALL + 0.32); for (let k = 0; k < 6; k++) box(BED_G, stdM(['#FF5E00', '#FF006E', '#F5F0E8', '#FFB703', '#3a1a2a'][(k + s) % 5]), BED_X - 3.05 + k * 0.12, BED_X - 2.96 + k * 0.12, 0.63 + s * 0.55, 0.85 + s * 0.55 - (k % 3) * 0.03, B_WALL + 0.04, B_WALL + 0.28); }
  // escritorio con la laptop cerrada y la silla con ropa
  box(BED_G, darkWood, BED_X + 3.5, BED_X + 4.9, 0.74, 0.78, -2.35, -1.75); for (const x of [3.55, 4.85]) box(BED_G, metalM, BED_X + x - 0.025, BED_X + x + 0.025, 0, 0.74, -2.3, -1.8);
  box(BED_G, stdM('#2a2a34', { metalness: 0.6 }), BED_X + 3.8, BED_X + 4.3, 0.78, 0.8, -2.2, -1.9);
  // las 5 TAREAS PENDIENTES colgando del techo sobre la cama: tarjetas oscuras con letras magenta y sus sombras en la pared
  TASKS.forEach((name, k) => {
    const g = new THREE.Group(); g.position.set(BED_X - 1.15 + k * 0.48, 3.6, -1.0 - 0.12 * (k % 2)); BED_G.add(g);
    const L = 1.25 + 0.22 * ((k * 7) % 3);
    rod(g, stdM('#c8c0d0'), V3(0, 0, 0), V3(0, -L, 0), 0.004, 4);
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), new THREE.MeshBasicMaterial({ map: labelTex([{ t: name, size: 58, y: 70, c: '#ff4a9a', shadow: '#FF006E', blur: 20 }, { t: '[ PENDIENTE ]', size: 30, y: 128, c: '#F5F0E8' }], 300, 200, { bg: '#120a14' }), toneMapped: false, side: THREE.DoubleSide })); card.position.y = -L - 0.14; g.add(card);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.34), new THREE.MeshBasicMaterial({ color: col('#000000'), transparent: true, opacity: 0.45, depthWrite: false })); sh.position.set(BED_X - 1.0 + k * 0.62, 3.6 - L - 0.24, B_WALL + 0.02); BED_G.add(sh);
    HANG.push({ g, card, sh, L, k });
  });
  glowSprite(BED_G, BED_X - 0.2, 2.1, -1.0, 2.6, '#FF006E', 0.12);
}
const bedKey = new THREE.SpotLight(col('#c8a8ff'), 0, 10, 0.7, 0.6, 1.2); bedKey.position.set(BED_X + 1.2, 3.4, 2.6); bedKey.target.position.set(BED_X - 0.2, 0.6, -0.8); BED_G.add(bedKey, bedKey.target);
const bedWin = plight(BED_G, '#9ab8ff', 0, 7, BED_X + 2.4, 1.8, B_WALL + 0.6), bedMag = plight(BED_G, '#FF006E', 0, 4, BED_X - 0.4, 2.2, -0.9), bedFill = plight(BED_G, '#4a3a8a', 0, 9, BED_X, 2.5, 2.0);

// ---- el taller: pizarra de 5 tareas con sus casillas, banco de trabajo, panel de herramientas, lámparas industriales naranjas
const SHOP_G = new THREE.Group(); scene.add(SHOP_G);
const SB_X0 = SHOP_X - 2.6, SB_X1 = SHOP_X + 2.6, SB_Y0 = 0.95, SB_Y1 = 2.55, SB_Z = -2.52, HERO_SZ = -2.05;
const taskX = (k) => SHOP_X - 2.0 + k;
const CHECK_Y = 2.08;
let SBOARD = null; const SH_LAMPS = [];
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), stdM('#ffffff', { map: tiled(T_STONE, 6, 3), color: col('#6a5a52'), roughness: 0.8 })); fl.rotation.x = -Math.PI / 2; fl.position.set(SHOP_X, 0, -1); SHOP_G.add(fl);
  for (const z of [-1.55, 0.4]) box(SHOP_G, neonM('#FFB703', 0.8), SHOP_X - 6, SHOP_X + 6, 0.002, 0.006, z, z + 0.06);
  const brick = flatTex((g, w, h) => { g.fillStyle = '#3a1a14'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < w; x += 64) { g.fillStyle = `hsl(${12 + (x * y) % 9}, 45%, ${22 + ((x + y) % 7)}%)`; g.fillRect(x + 2, y + 2, 60, 28); } }, 512, 512);
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(5, 2);
  box(SHOP_G, stdM('#ffffff', { map: brick, roughness: 0.95 }), SHOP_X - 7, SHOP_X + 7, 0, 4.2, -2.8, -2.6);
  box(SHOP_G, stdM('#ffffff', { map: brick, roughness: 0.95 }), SHOP_X - 5.4, SHOP_X - 5.2, 0, 4.2, -2.8, 2);
  box(SHOP_G, stdM('#0a0808'), SHOP_X - 7, SHOP_X + 7, 4.2, 4.3, -2.8, 2);
  for (let k = 0; k < 6; k++) box(SHOP_G, metalM, SHOP_X - 6 + k * 2.4, SHOP_X - 5.9 + k * 2.4, 3.9, 4.2, -2.8, 2);
  // la PIZARRA DE TAREAS: marco de madera y el lienzo que se llena de checks dorados
  box(SHOP_G, stdM('#5a3a20'), SB_X0 - 0.08, SB_X1 + 0.08, SB_Y0 - 0.08, SB_Y1 + 0.08, -2.6, -2.55);
  { const [c, g] = canvas(2048, 640); SBOARD = { c, g, tex: cvTex(c), last: null }; const m = new THREE.Mesh(new THREE.PlaneGeometry(SB_X1 - SB_X0, SB_Y1 - SB_Y0), stdM('#ffffff', { map: SBOARD.tex, roughness: 0.6, emissive: col('#ffffff'), emissiveMap: SBOARD.tex, emissiveIntensity: 0.3 })); m.position.set(SHOP_X, (SB_Y0 + SB_Y1) / 2, SB_Z); SHOP_G.add(m); }
  neonSign(SHOP_G, 'HECHO > PERFECTO', SHOP_X, 3.25, -2.56, 3.2, 0.5, '#FF5E00', 120);
  // panel de herramientas, banco de trabajo con tornillo, caja de herramientas y cajas
  box(SHOP_G, stdM('#c8a070', { roughness: 0.8 }), SHOP_X + 3.2, SHOP_X + 5.0, 1.1, 2.4, -2.59, -2.56);
  const tool = stdM('#14141c', { metalness: 0.6, roughness: 0.4 });
  for (let k = 0; k < 7; k++) { const x = SHOP_X + 3.4 + k * 0.23; box(SHOP_G, tool, x - 0.02, x + 0.02, 1.4 + (k % 3) * 0.1, 2.15, -2.55, -2.52); box(SHOP_G, k % 2 ? stdM('#FF5E00') : tool, x - 0.06, x + 0.06, 2.05, 2.25, -2.55, -2.52); }
  box(SHOP_G, stdM('#6a4a2a', { roughness: 0.6 }), SHOP_X + 3.1, SHOP_X + 5.1, 0.86, 0.92, -2.5, -1.8); for (const x of [3.15, 5.05]) for (const z of [-2.45, -1.85]) box(SHOP_G, metalM, SHOP_X + x - 0.03, SHOP_X + x + 0.03, 0, 0.86, z - 0.03, z + 0.03);
  box(SHOP_G, stdM('#FF006E', { metalness: 0.5 }), SHOP_X + 3.4, SHOP_X + 3.9, 0.92, 1.12, -2.3, -2.0); box(SHOP_G, metalM, SHOP_X + 4.5, SHOP_X + 4.7, 0.92, 1.06, -2.2, -2.0);
  for (const [x, z, s] of [[SHOP_X - 4.2, -2.1, 0.6], [SHOP_X - 4.6, -1.5, 0.5], [SHOP_X - 4.25, -2.1, 0.45]]) box(SHOP_G, stdM('#8a6a3a', { roughness: 0.9 }), x - s / 2, x + s / 2, x === SHOP_X - 4.25 ? 0.6 : 0, x === SHOP_X - 4.25 ? 0.6 + s : s, z - s / 2, z + s / 2);
  for (const [x, z] of [[SHOP_X - 3.6, -0.8], [SHOP_X + 5.6, -1.0]]) { cyl(SHOP_G, stdM('#FF5E00', { metalness: 0.4, roughness: 0.5 }), x, 0, 0.9, z, 0.28, 0.28, 18); cyl(SHOP_G, stdM('#08080C'), x, 0.88, 0.92, z, 0.29, 0.29, 18); }
  // lámparas industriales naranjas colgando
  for (let k = 0; k < 5; k++) { const x = SHOP_X - 4 + k * 2; rod(SHOP_G, stdM('#08080C'), V3(x, 4.2, -1.2), V3(x, 3.3, -1.2), 0.01, 4); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 20, 1, true), stdM('#FF5E00', { side: THREE.DoubleSide, metalness: 0.5, roughness: 0.4 })); sh.position.set(x, 3.2, -1.2); SHOP_G.add(sh); SH_LAMPS.push(glowSprite(SHOP_G, x, 3.08, -1.2, 1.0, '#ffd08a', 0.8)); }
  // ventanal lateral al atardecer
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.0), basic(col('#ffffff'), { map: flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff7a2a'); gr.addColorStop(1, '#ffd08a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(60,20,10,0.8)'; for (let k = 0; k < 4; k++) g.fillRect(0, k * h / 4, w, 6); g.fillRect(w / 2 - 3, 0, 6, h); }, 256, 256) })); sun.position.set(SHOP_X - 5.18, 2.2, -0.6); sun.rotation.y = Math.PI / 2; SHOP_G.add(sun);
  glowSprite(SHOP_G, SHOP_X - 4.6, 2.2, -0.6, 3.0, '#ff9a4a', 0.35);
}
const shKey = new THREE.SpotLight(col('#ffb070'), 0, 12, 0.8, 0.6, 1.1); shKey.position.set(SHOP_X, 3.9, 1.5); shKey.target.position.set(SHOP_X, 1.4, -2.2); SHOP_G.add(shKey, shKey.target);
const shFill = plight(SHOP_G, '#ff7a2a', 0, 12, SHOP_X - 2, 3.0, -0.5), shFill2 = plight(SHOP_G, '#ffd08a', 0, 12, SHOP_X + 2, 3.0, -0.5), shWin = plight(SHOP_G, '#ff9a4a', 0, 8, SHOP_X - 4.6, 2.2, -0.6);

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

const T = { END: 74.0, CHART: 5.74, EVE: 17.8, DESK: 21.55, BED: 36.1, DROP: 43.91, SHOP: 45.9, FOCUS: 54.1, REST: 64.0 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['sofa', 0], ['chart', 'CHART'], ['eve', 'EVE'], ['desk', 'DESK'], ['bed', 'BED'], ['drop', 'DROP'], ['shop', 'SHOP'], ['focus', 'FOCUS'], ['rest', 'REST']];
function setAt(t) { let s = 'sofa'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { chart: 1, drop: 1 };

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
  // T6 E08: el desplome dramático, acostado secándose el sudor imaginario, el celular sobre la cara, el check en la pizarra, el rey del sofá
  flopBack: { lean: -40, head: -26, ua_l: -150, fa_l: -20, ua_r: 150, fa_r: 20, th_l: 30, sh_l: -40, th_r: 46, sh_r: -60 },
  lieWipe: { lean: 0, head: -6, ua_l: 20, fa_l: 30, ua_r: 150, fa_r: 110, th_l: -2, sh_l: 0, th_r: 4, sh_r: -6 },
  liePhone: { lean: 0, head: 10, ua_l: 76, fa_l: 40, ua_r: 80, fa_r: 36, th_l: -2, sh_l: 0, th_r: 6, sh_r: -10 },
  lieArm: { lean: 0, head: -4, ua_l: 20, fa_l: 30, ua_r: 160, fa_r: 150, th_l: -2, sh_l: 0, th_r: 8, sh_r: -12 },
  sitHoldPh: { lean: 20, head: 26, ua_l: 34, fa_l: 104, ua_r: 30, fa_r: 100, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitReach: { lean: 26, head: 18, ua_l: 34, fa_l: 64, ua_r: 70, fa_r: 20, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  tick: { lean: -2, head: -18, ua_l: -14, fa_l: 30, ua_r: 150, fa_r: 20, th_l: -8, sh_l: 0, th_r: 8, sh_r: 0 },
  sofaKing: { lean: -26, head: -6, ua_l: 160, fa_l: 140, ua_r: 160, fa_r: 140, th_l: 88, sh_l: -4, th_r: 82, sh_r: 2 },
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
// ------------------------------------------------------------------ coreografía del héroe (T6 E08): entra arrastrando los pies y se desploma en el sofá enorme como si viniera de la guerra;
// por la noche, el celular sobre la cara; en el escritorio, el celular, la cabeza entre las manos, el humo de la culpa y el reloj de 10 HORAS; en la cama, las tareas colgando;
// en el taller, los checks dorados uno a uno; 90 minutos de enfoque sin celular; la campana y el sofá ganado, con corona
const WI = { plan: null }, SH = { plan: null }, RS = { plan: null };
const WALK_Z = 0.55, WI_X0 = SOFA_X - 1.75, WI_STRIDE = 0.62, SHOP_X0 = SHOP_X - 3.0, SHOP_STRIDE = 0.5, RS_STRIDE = -0.36;
const LIE_S = () => V3(SOFA_X + 0.15, SEAT + 0.1, -0.15);
const SEAT_D = () => V3(CHAIR_X + 0.04, CHAIR_SEAT + 0.04, -0.6);
const LIE_B = () => V3(BED_X - 0.12, MATT + 0.1, -0.78), BEDSIT = () => V3(BED_X - 0.5, MATT + 0.035, -0.62);
const SOFA_K = () => V3(SOFA_X + 0.85, SEAT + 0.06, -0.12);
const DRAMA = 1.08, FALL0 = 1.33, FALL1 = 1.57;
const PH_GRAB = () => EV.celular - 0.55, PH_IN = () => EV.celular;
const LID0 = () => EV.prometiste_e - 0.35, LID1 = () => EV.prometiste_e;
const HAND = { x: 0, y: 0, z: 0, ok: false };
let WI_END = 0, RS_END = 0;
function buildPlans() {
  WI.plan = walkPlan(EV.steps.walkin, WI_X0, WI_STRIDE, () => 0, true);
  WI_END = hipOf(WI.plan, FALL0).x;
  SH.plan = walkPlan(EV.steps.shop, SHOP_X0, SHOP_STRIDE, () => 0, true);
  RS.plan = walkPlan(EV.steps.rest, CHAIR_X + 0.04, RS_STRIDE, () => 0, true);
  RS_END = EV.steps.rest[0] + EV.steps.rest[1] * (EV.steps.rest[2] + 0.8);
}
const checksDone = (t) => EV.checks.filter((c) => t >= c).length;
// brillo dorado: crece con cada check en el taller; tras la campana, el descanso ganado brilla entero
function kin(t) {
  if (t >= T.SHOP && t < T.FOCUS) return 0.12 * checksDone(t) + 0.4 * smooth(prog(t, EV.checks[4] + 0.2, EV.checks[4] + 0.7));
  if (t >= T.FOCUS && t < T.REST) return 0.5 * smooth(prog(t, EV.despues - 0.4, EV.despues));
  if (t >= T.REST) return 0.5 + 0.5 * smooth(prog(t, EV.bell, EV.bell + 0.6));
  return 0;
}
// dónde está el celular de la mesa en cada momento (lo agarra y lo mete al cajón)
const PH0 = () => V3(DESK_X - 0.28, DESK_TOP + 0.006, -0.34);
function phonePos(t) {
  const P0 = PH0(), up = V3(DESK_X - 0.36, DESK_TOP + 0.22, -0.18), dr = V3(DESK_X - 0.31, DESK_TOP - 0.11, -0.16);
  const u0 = smooth(prog(t, PH_GRAB() + 0.18, PH_GRAB() + 0.38)), u1 = smooth(prog(t, PH_GRAB() + 0.38, PH_IN()));
  return P0.clone().lerp(up, u0).lerp(dr, u1);
}
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0, phone: 0, sweat: 0, crown: 0, smoke: 0 });
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  const sitDesk = () => { const S0 = SEAT_D(); x = S0.x; y = S0.y; z = S0.z; r.pull = 0.03; r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.55, 0, z) }, { side: 'l', amt: 1, w: V3(x + 0.48, 0, z) }); };
  const lieSofa = () => { const L = LIE_S(); x = L.x; y = L.y; z = L.z; r.rot = -Math.PI / 2; r.shadow = 0; r.pull = 0.55; };
  if (set === 'sofa') {
    // entra arrastrando los pies, alza los brazos como en una tragedia y se desploma de espaldas en el sofá; se seca un sudor que no existe
    if (t < DRAMA) {
      const o = walkActor(r, WI.plan, t, PS.tiredWalk, WALK_Z); x = o.x; y = o.y - 0.02; p = o.p; z = WALK_Z; r.mood = 'tired';
    } else if (t < FALL0) {
      x = WI_END; z = WALK_Z; const u = smooth(prog(t, DRAMA, FALL0 - 0.05));
      p = mix(PS.tiredWalk, PS.flopBack, u); p.lean = lerp(14, -20, u); y = supportDepth(p) + 0.02; plant(x, 0, z, -0.1, 0.1); r.mood = 'moan';
    } else if (t < FALL1 + 0.25) {
      const u = easeIn(prog(t, FALL0, FALL1)), L = LIE_S(), b = t > FALL1 ? 0.05 * Math.abs(Math.sin((t - FALL1) * 18)) * Math.exp(-(t - FALL1) / 0.1) : 0;
      x = lerp(WI_END, L.x, u); z = lerp(WALK_Z, L.z, u); y = lerp(supportDepth(PS.flopBack) + 0.02, L.y, u) + 0.12 * Math.sin(Math.PI * u) + b;
      p = mix(PS.flopBack, PS.lie, u); r.rot = -Math.PI / 2 * u; r.shadow = 1 - u; r.pull = lerp(0.05, 0.55, u); r.mood = 'shock';
    } else {
      lieSofa(); p = breathe(PS.lie, t, 0.4);
      const wp = win(t, 1.85, 3.35, 0.2);
      if (wp > 0) { p = mix(p, breathe(PS.lieWipe, t, 0.3), wp); const L = LIE_S(); r.ikW.push({ side: 'r', amt: wp, w: V3(L.x - 0.74 + 0.07 * Math.sin((t - 1.85) * 11), L.y + 0.17, L.z + 0.06) }); }
      r.sweat = win(t, 1.9, 3.4, 0.1); r.mood = t < EV.campeon ? 'moan' : 'serene';
    }
  } else if (set === 'eve') {
    // de noche, el celular a un palmo de la cara; «uf»: lo suelta sobre el pecho y se tapa los ojos con el brazo
    lieSofa(); const u = smooth(prog(t, EV.uf - 0.12, EV.uf + 0.2));
    p = mix(breathe(PS.liePhone, t, 0.3), breathe(PS.lieArm, t, 0.3), u);
    if (u < 0.5) { p.fa_r += 6 * Math.sin(t * 9); r.phone = 1; }
    r.mood = t >= EV.agotadisimo ? 'tired' : t >= EV.uf - 0.1 ? 'moan' : 'numb';
  } else if (set === 'desk') {
    // en la silla: desliza reels; «evitar»: la cabeza entre las manos; humo de culpa; el reloj de 10 HORAS cae y aplasta la cajita
    sitDesk();
    p = breathe(PS.sitHoldPh, t, 0.4); r.phone = t < EV.evitar - 0.05 ? 1 : 0; p.fa_r += r.phone ? 5 * Math.sin(t * 8) : 0;
    const hd = smooth(prog(t, EV.evitar - 0.1, EV.evitar + 0.25));
    if (hd > 0) p = mix(p, breathe(PS.sitHead, t, 0.4), hd);
    const up = win(t, CLOCK_LAND_T() - 0.85, CLOCK_LAND_T() + 1.3, 0.2);
    if (up > 0) { const q = breathe(PS.sitShock, t, 0.4); q.head = -26; p = mix(p, q, up); }
    if (t >= EV.productivo - 0.2) p = mix(p, breathe(PS.sitDroop, t, 0.3), smooth(prog(t, EV.productivo - 0.2, EV.productivo + 0.2)) * (1 - smooth(prog(t, EV.culpa - 0.2, EV.culpa + 0.15))));
    if (t >= EV.culpa - 0.2) p = mix(p, breathe(PS.sitHead, t, 0.3), smooth(prog(t, EV.culpa - 0.2, EV.culpa + 0.15)));
    r.smoke = smooth(prog(t, EV.quema - 0.2, EV.quema + 0.6)) * (0.6 + 0.4 * smooth(prog(t, EV.culpa, EV.acumulada + 0.4)));
    r.mood = up > 0.4 ? 'shock' : t >= EV.culpa ? 'hurt' : t >= EV.quema ? 'moan' : hd > 0.5 ? 'hurt' : 'numb';
  } else if (set === 'bed') {
    // acostado, las 5 tareas colgando sobre la cara; «te levantas»: se sienta en la cama, vacío
    const L = LIE_B(), B = BEDSIT(), u = smooth(prog(t, EV.levantas - 0.15, EV.levantas + 0.35));
    x = lerp(L.x, B.x, u); y = lerp(L.y, B.y, u) + 0.06 * Math.sin(Math.PI * u); z = lerp(L.z, B.z, u);
    p = mix(breathe(PS.lie, t, 0.3), breathe(PS.bedUp, t, 0.3), u); if (u >= 1) { p.head = lerp(-34, 18, smooth(prog(t, EV.vacio - 0.2, EV.vacio + 0.4))); p.lean = lerp(4, 22, smooth(prog(t, EV.vacio - 0.2, EV.vacio + 0.4))); }
    r.rot = -Math.PI / 2 * (1 - u); r.shadow = 0; r.pull = lerp(0.55, 0.75, u);
    r.mood = t >= EV.levantas ? 'numb' : t >= EV.acuestas ? 'tired' : t >= EV.remordimiento ? 'moan' : t >= EV.pudre ? 'hurt' : 'numb';
  } else if (set === 'shop') {
    // el taller: «el 100 %» con el puño; camina de perfil junto a la pizarra y pone cada check dorado al pasar
    z = HERO_SZ;
    const o = walkActor(r, SH.plan, t, PS.tallWalk, HERO_SZ); x = o.x; y = o.y; p = o.p;
    if (t < EV.steps.shop[0] - 0.3) { const f = win(t, EV.n100 - 0.2, EV.steps.shop[0] - 0.3, 0.2); p = mix(breathe(PS.power, t, 0.5), breathe(PS.fistUp, t, 0.4), f); }
    EV.checks.forEach((c, k) => {
      const w = win(t, c - 0.32, c + 0.22, 0.14); if (w <= 0) return;
      p = mix(p, { ...PS.tick, th_l: p.th_l, sh_l: p.sh_l, th_r: p.th_r, sh_r: p.sh_r, ua_l: p.ua_l }, w);
      const u = prog(t, c - 0.1, c + 0.12); r.ikW.push({ side: 'r', amt: w, w: V3(taskX(k) - 0.1 + 0.16 * u, CHECK_Y - 0.06 + 0.1 * Math.sin(Math.PI * u) - 0.06 * u, SB_Z + 0.12) });
    });
    const sEnd = EV.steps.shop[0] + EV.steps.shop[1] * (EV.steps.shop[2] + 0.8);
    if (t >= sEnd - 0.1) p = mix(p, breathe(PS.victory, t, 0.6), smooth(prog(t, sEnd - 0.1, sEnd + 0.25)));
    r.mood = t >= sEnd ? 'excited' : checksDone(t) ? 'proud' : 'fierce';
  } else if (set === 'focus') {
    // 90 minutos: teclea sin parar; agarra el celular y lo mete al cajón; termina y cierra la laptop
    sitDesk();
    p = breathe(PS.sitType, t, 0.3); const sp = t >= EV.terminas ? 26 : 15; p.fa_l += 7 * Math.sin(t * sp); p.fa_r += 7 * Math.sin(t * sp + 1.7);
    const g = win(t, PH_GRAB() - 0.15, PH_IN() + 0.2, 0.15);
    if (g > 0) { p = mix(p, breathe(PS.sitReach, t, 0.3), g); r.ikW.push({ side: 'r', amt: g, w: phonePos(t).add(V3(0, 0.03, 0)) }); }
    const lw = win(t, LID0() - 0.25, LID1() + 0.25, 0.15);
    if (lw > 0) { p = mix(p, breathe(PS.sitReach, t, 0.3), lw); r.ikW.push({ side: 'r', amt: lw, w: lidTip(t) }); }
    if (t >= LID1() + 0.1) p = mix(p, breathe(PS.sitUp, t, 0.3), smooth(prog(t, LID1() + 0.1, LID1() + 0.5)));
    r.mood = t >= LID1() ? 'proud' : 'focus';
  } else if (set === 'rest') {
    // la campana: se levanta, camina de perfil al sofá y se tira en él como un rey; la corona «0% CULPA»
    const S0 = SEAT_D(), w0 = EV.steps.rest[0];
    if (t < w0) {
      const u = smooth(prog(t, EV.bell + 0.05, w0)); x = S0.x; z = lerp(S0.z, 0, u);
      p = mix(PS.sitUp, PS.tallWalk, u); p.lean = lerp(2, 20, Math.sin(Math.PI * u)); y = lerp(S0.y, supportDepth(PS.tallWalk) + 0.02, u);
      r.legW.push({ side: 'r', amt: 1, w: V3(lerp(x + 0.55, x + 0.07, u), 0, z) }, { side: 'l', amt: 1, w: V3(lerp(x + 0.48, x - 0.1, u), 0, z) }); r.fs = u > 0.5 ? -1 : 1;
    } else if (t < RS_END + 0.05) {
      const o = walkActor(r, RS.plan, t, PS.tallWalk, 0); x = o.x; y = o.y; p = o.p; z = 0; r.fs = -1;
    } else {
      const K = SOFA_K(), u = smooth(prog(t, RS_END + 0.05, RS_END + 0.5)), x1 = hipOf(RS.plan, RS_END + 0.05).x;
      x = lerp(x1, K.x, u); z = lerp(0, K.z, u); y = lerp(supportDepth(PS.tallWalk) + 0.02, K.y, u) + 0.28 * Math.sin(Math.PI * u);
      p = mix(PS.tallWalk, breathe(PS.sofaKing, t, 0.3), u); r.fs = -1; r.shadow = 1 - u; r.pull = lerp(0.05, 0.35, u);
      if (u < 0.6) plant(x, 0, z);
    }
    r.crown = smooth(prog(t, EV.rey - 0.1, EV.rey + 0.2));
    r.mood = t >= EV.final - 0.1 ? 'laughing' : t >= RS_END + 0.4 ? 'serene' : 'proud';
  } else { x = 0; y = 1; r.alpha = 0; p = PS.stand; }
  if (!FLAT[set]) { const g = kin(t); r.spark = g; r.gold = 0.12 * g; }
  r.pose = p; r.plan = null;
  if (y === null) y = supportDepth(p) + 0.022;
  r.hip = V3(x, y, z);
  return r;
}
const CLOCK_LAND_T = () => EV.clock_land;
// la punta de la tapa de la laptop (la mano la acompaña al cerrarla)
function lidTip(t) { const L = LAPTOP.userData.lid; L.updateMatrixWorld(true); return V3(-0.012, 0.27, 0).applyMatrix4(L.matrixWorld); }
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
  const ic = Math.cos(-(act.rot || 0)), is = Math.sin(-(act.rot || 0)), irq = (q) => (act.rot ? [hip[0] + (q[0] - hip[0]) * ic - (q[1] - hip[1]) * is, hip[1] + (q[0] - hip[0]) * is + (q[1] - hip[1]) * ic] : q);
  const ik = [...(act.ik || []).filter((q) => q.amt > 0.001 && q.target), ...toIk(pl, act.ikW).map((q) => ({ ...q, target: irq(q.target) }))];
  if (act.rot) { ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(act.rot); ctx.translate(-hip[0], -hip[1]); }
  const J = drawStick(hip, kk, act.pose, {
    seed: (style.seed || 3) + fr * 7, facing: act.fs, ik, legIk: toIk(pl, act.legW).map((q) => ({ ...q, target: irq(q.target) })), anchorHip: true, cracks: act.cracks || 0, dark: act.dark || 0, alpha: act.alpha,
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
  const rc = Math.cos(act.rot || 0), rs = Math.sin(act.rot || 0), rq = (q) => (act.rot ? [hip[0] + (q[0] - hip[0]) * rc - (q[1] - hip[1]) * rs, hip[1] + (q[0] - hip[0]) * rs + (q[1] - hip[1]) * rc] : q);
  J.world = (q) => plWorld(pl, rq(q), act.hip.z);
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

// ------------------------------------------------------------------ objetos 2D: el celular en las manos, el sudor imaginario y la corona «0% CULPA»
function phone2D(J, ppm, t) {
  const hx = (J.ha_l[0] + J.ha_r[0]) / 2, hy = (J.ha_l[1] + J.ha_r[1]) / 2, w = 0.075 * ppm, h = 0.14 * ppm;
  ctx.save(); ctx.translate(hx, hy - h * 0.15); ctx.rotate(-0.4 * J.f);
  ctx.fillStyle = '#05050a'; rrect(ctx, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 6); ctx.fill();
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#FF006E'); g.addColorStop(1, '#5a1aff'); ctx.fillStyle = g; rrect(ctx, -w / 2, -h / 2, w, h, 4); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let k = 0; k < 3; k++) ctx.fillRect(-w * 0.35, -h * 0.35 + ((k * h * 0.3 + t * h * 1.6) % (h * 0.8)), w * 0.7, h * 0.08);
  ctx.globalCompositeOperation = 'lighter'; const R = ppm * 0.22, gg = ctx.createRadialGradient(0, 0, 0, 0, 0, R); gg.addColorStop(0, 'rgba(255,60,160,0.45)'); gg.addColorStop(1, 'rgba(255,0,110,0)'); ctx.fillStyle = gg; ctx.fillRect(-R, -R, R * 2, R * 2);
  ctx.restore();
}
function sweat2D(J, a, t) {
  if (a <= 0.02) return;
  const hr = J.hr, x = J.head[0], y = J.head[1];
  ctx.save(); ctx.globalAlpha *= a;
  for (let k = 0; k < 4; k++) {
    const ph = ((t * 1.6 + k * 0.27) % 1), ang = -Math.PI / 2 + J.f * (0.3 + 0.45 * k), d = hr * (1.1 + 1.6 * ph);
    const px = x + Math.cos(ang) * d, py = y + Math.sin(ang) * d + hr * 1.4 * ph * ph, s = hr * (0.2 - 0.08 * ph);
    ctx.fillStyle = '#9ad8ff'; ctx.strokeStyle = '#08080C'; ctx.lineWidth = Math.max(2, hr * 0.05);
    ctx.beginPath(); ctx.moveTo(px, py - s * 1.6); ctx.quadraticCurveTo(px + s, py, px, py + s); ctx.quadraticCurveTo(px - s, py, px, py - s * 1.6); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}
function crown2D(J, ppm, a, t) {
  if (a <= 0.01) return;
  const hr = J.hr, pop = 1 + 0.5 * (1 - easeOut(clamp(a))), x = J.head[0], y = J.head[1] - hr * 1.05, w = hr * 2.1 * pop, h = hr * 1.0 * pop;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter'; const R = hr * (2.6 + 0.2 * Math.sin(t * 5)), g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(255,200,60,${0.55 * a})`); g.addColorStop(1, 'rgba(255,183,3,0)'); ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2); ctx.globalCompositeOperation = 'source-over';
  ctx.translate(x, y); ctx.rotate(-0.1 * J.f); ctx.globalAlpha *= clamp(a * 2);
  ctx.fillStyle = '#FFB703'; ctx.strokeStyle = '#08080C'; ctx.lineWidth = Math.max(3, hr * 0.08);
  ctx.beginPath(); ctx.moveTo(-w / 2, h * 0.3); for (let k = 0; k <= 4; k++) { const px = -w / 2 + k * w / 4; ctx.lineTo(px, -h * 0.55); if (k < 4) ctx.lineTo(px + w / 8, -h * 0.05); } ctx.lineTo(w / 2, h * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#08080C'; ctx.fillRect(-w * 0.46, -h * 0.02, w * 0.92, h * 0.4);
  ctx.fillStyle = '#FFB703'; ctx.font = `900 ${Math.round(h * 0.3)}px ${W_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('0% CULPA', 0, h * 0.19);
  for (const k of [-1, 0, 1]) { ctx.fillStyle = k ? '#FF006E' : '#FF5E00'; ctx.beginPath(); ctx.arc(k * w * 0.25, -h * 0.5, hr * 0.08, 0, 7); ctx.fill(); }
  ctx.restore();
}

// ------------------------------------------------------------------ pantallas y pizarras
function drawTaskBoard(n) {
  if (TASKB.last === n) return; TASKB.last = n;
  const g = TASKB.g, w = TASKB.c.width, h = TASKB.c.height;
  g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, w, h); g.fillStyle = '#08080C'; g.fillRect(0, 0, w, 96);
  g.fillStyle = '#FF5E00'; g.font = `900 64px ${W_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TAREAS HOY', w / 2, 52);
  TASKS.forEach((name, k) => {
    const y = 140 + k * 76; g.strokeStyle = '#08080C'; g.lineWidth = 6; g.strokeRect(40, y - 26, 52, 52);
    g.fillStyle = '#08080C'; g.font = `800 50px ${W_FONT}`; g.textAlign = 'left'; g.fillText(name, 120, y + 2);
    if (k < n) { g.strokeStyle = '#FFB703'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(46, y); g.lineTo(64, y + 20); g.lineTo(100, y - 30); g.stroke(); }
  });
  g.fillStyle = n >= 5 ? '#FFB703' : '#FF006E'; g.font = `900 54px ${W_FONT}`; g.textAlign = 'right'; g.fillText(`${n} / 5`, w - 30, h - 46);
  TASKB.tex.needsUpdate = true;
}
function drawLaptop(mode, t) {
  const S = LAPTOP.userData.scr, key = mode + ':' + (mode === 'reels' ? Math.floor(t * 3) : Math.floor(t * 4));
  if (S.last === key) return; S.last = key;
  const g = S.g, w = S.c.width, h = S.c.height;
  if (mode === 'reels') {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#3a0a3a'); gr.addColorStop(1, '#0a0a2a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = mulberry32(Math.floor(t * 3)); for (let k = 0; k < 3; k++) { g.fillStyle = ['#FF006E', '#FF5E00', '#5a1aff'][Math.floor(r() * 3)]; rrect(g, 24 + k * 162, 40, 140, 230, 14); g.fill(); g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = `900 40px ${W_FONT}`; g.textAlign = 'center'; g.fillText('▶', 94 + k * 162, 160); }
    g.fillStyle = '#F5F0E8'; g.font = `800 36px ${W_FONT}`; g.textAlign = 'left'; g.fillText('♥ 99+   REELS', 24, 318);
  } else {
    g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, w, h); g.fillStyle = '#08080C'; g.fillRect(0, 0, w, 50); g.fillStyle = '#FF5E00'; g.font = `900 32px ${W_FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('INFORME.doc', 18, 27);
    const u = clamp(prog(t, EV.n90, EV.prometiste_e)), n = Math.floor(2 + 16 * u);
    for (let k = 0; k < n && k < 14; k++) { g.fillStyle = k % 5 === 0 ? '#08080C' : '#6a6a72'; g.fillRect(24, 72 + k * 19, (k % 5 === 0 ? 220 : 300 + ((k * 53) % 150)) * (k === n - 1 ? 0.6 : 1), 9); }
    g.fillStyle = '#FFB703'; g.fillRect(0, h - 22, w * u, 22);
  }
  S.tex.needsUpdate = true;
}
function drawBedClock(txt) { if (BED_CLOCK.last === txt) return; BED_CLOCK.last = txt; const g = BED_CLOCK.g, w = BED_CLOCK.c.width, h = BED_CLOCK.c.height; g.fillStyle = '#050307'; g.fillRect(0, 0, w, h); g.shadowColor = '#FF006E'; g.shadowBlur = 24; g.fillStyle = '#ff3a8a'; g.font = `900 110px ${W_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 6); g.shadowBlur = 0; BED_CLOCK.tex.needsUpdate = true; }
// la pizarra del taller: 5 casillas que se llenan de checks dorados y la barra de progreso hasta el 100% HECHO
const SBX = (k) => (taskX(k) - SB_X0) / (SB_X1 - SB_X0) * 2048, SBY = (y) => (SB_Y1 - y) / (SB_Y1 - SB_Y0) * 640;
function drawShopBoard(t) {
  const us = EV.checks.map((c) => clamp(prog(t, c - 0.06, c + 0.16))), stamp = prog(t, EV.checks[4] + 0.25, EV.checks[4] + 0.4);
  const key = us.map((u) => Math.round(u * 12)).join('') + Math.round(stamp * 6); if (SBOARD.last === key) return; SBOARD.last = key;
  const g = SBOARD.g, w = SBOARD.c.width, h = SBOARD.c.height;
  g.fillStyle = '#16110e'; g.fillRect(0, 0, w, h); const r = mulberry32(3); for (let k = 0; k < 140; k++) { g.fillStyle = `rgba(240,230,220,${0.02 + 0.03 * r()})`; g.beginPath(); g.ellipse(r() * w, r() * h, 30 + r() * 120, 8 + r() * 20, r() * 3, 0, 7); g.fill(); }
  g.fillStyle = '#F5F0E8'; g.font = `900 62px ${W_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PENDIENTES DE HOY', w / 2, 52);
  const cy = SBY(CHECK_Y);
  TASKS.forEach((name, k) => {
    const cx = SBX(k), u = us[k];
    g.strokeStyle = u > 0 ? '#FFB703' : '#F5F0E8'; g.lineWidth = 10; g.strokeRect(cx - 70, cy - 70, 140, 140);
    g.fillStyle = u >= 1 ? '#FFB703' : '#F5F0E8'; g.font = `900 52px ${W_FONT}`; g.fillText(name, cx, cy + 128);
    if (u > 0) {
      g.save(); g.shadowColor = '#FFB703'; g.shadowBlur = 40; g.strokeStyle = '#FFC83A'; g.lineWidth = 26; g.lineCap = 'round'; g.lineJoin = 'round';
      const P = [[cx - 52, cy - 4], [cx - 14, cy + 40], [cx + 70, cy - 78]], L1 = Math.hypot(38, 44), L2 = Math.hypot(84, 118), d = u * (L1 + L2);
      g.beginPath(); g.moveTo(...P[0]); if (d <= L1) g.lineTo(P[0][0] + 38 * d / L1, P[0][1] + 44 * d / L1); else { g.lineTo(...P[1]); const v = (d - L1) / L2; g.lineTo(P[1][0] + 84 * v, P[1][1] - 118 * v); } g.stroke(); g.restore();
    }
  });
  const fill = us.reduce((a, b) => a + b, 0) / 5;
  g.fillStyle = '#2a2420'; g.fillRect(120, 520, w - 240, 70); g.fillStyle = '#FFB703'; g.fillRect(120, 520, (w - 240) * fill, 70); g.strokeStyle = '#F5F0E8'; g.lineWidth = 6; g.strokeRect(120, 520, w - 240, 70);
  g.fillStyle = fill > 0.5 ? '#08080C' : '#F5F0E8'; g.font = `900 50px ${W_FONT}`; g.fillText(`${Math.round(fill * 100)}%`, 120 + Math.max(90, (w - 240) * fill / 2), 557);
  if (stamp > 0) { g.save(); g.translate(w - 380, 470); g.rotate(-0.12); g.scale(1 + 0.6 * (1 - stamp), 1 + 0.6 * (1 - stamp)); g.fillStyle = '#FF5E00'; g.fillRect(-300, -70, 600, 140); g.strokeStyle = '#08080C'; g.lineWidth = 10; g.strokeRect(-300, -70, 600, 140); g.fillStyle = '#08080C'; g.font = `900 92px ${W_FONT}`; g.fillText('100% HECHO', 0, 6); g.restore(); }
  SBOARD.tex.needsUpdate = true;
}

// ------------------------------------------------------------------ el mundo de cada decorado
function clockY(t) {
  const t0 = EV.clock_land - 0.95, t1 = EV.clock_land, rest = DESK_TOP + 0.62;
  if (t < t1) return lerp(3.15, rest, easeIn(prog(t, t0, t1)));
  return rest + 0.08 * Math.abs(Math.sin((t - t1) * 14)) * Math.exp(-(t - t1) / 0.12);
}
function updateWorld(t, set) {
  const room = set === 'sofa' || set === 'eve' || set === 'desk' || set === 'focus' || set === 'rest';
  ROOM_G.visible = room; BED_G.visible = set === 'bed'; SHOP_G.visible = set === 'shop';
  if (room) {
    drawTaskBoard(set === 'rest' ? Math.min(5, Math.floor(prog(t, EV.bell + 0.15, EV.bell + 1.4) * 5.99)) : 0);
    // el reloj de 10 HORAS: cae del techo y aplasta la cajita de 1 HORA
    const land = set === 'desk' && t >= EV.clock_land;
    CLOCK3.visible = set === 'desk' && t >= EV.clock_land - 0.95;
    if (CLOCK3.visible) {
      CLOCK3.position.set(BOX_P.x, clockY(t), BOX_P.z + 0.05); CLOCK3.rotation.z = land ? 0.06 * Math.sin((t - EV.clock_land) * 20) * Math.exp(-(t - EV.clock_land) / 0.3) : 0.25 * (1 - prog(t, EV.clock_land - 0.95, EV.clock_land));
      CLOCK3.userData.m.rotation.z = -t * 9; CLOCK3.userData.h.rotation.z = -t * 0.75;
      CLOCK3.userData.glow.position.copy(CLOCK3.position); CLOCK3.userData.glow.material.opacity = land ? 0.25 + 0.1 * Math.sin(t * 6) : 0.12;
    } else CLOCK3.userData.glow.material.opacity = 0;
    const sq = land ? 1 : 0; TASKBOX.scale.set(1 + 0.35 * sq, 1 - 0.62 * sq, 1 + 0.35 * sq);
    // el celular de la mesa: en las manos (noche, reels), sobre la mesa, al cajón
    PHONE.visible = (set === 'desk' && t >= EV.evitar - 0.05) || (set === 'focus' && t < PH_IN()) || set === 'sofa';
    if (set === 'focus') PHONE.position.copy(phonePos(t)); else PHONE.position.copy(PH0());
    // la laptop: reels en el escritorio; el informe en el enfoque; se cierra al terminar
    const L = LAPTOP.userData.lid, closed = set === 'rest' || (set === 'focus' && t >= LID1()), sofa = set === 'sofa' || set === 'eve';
    L.rotation.z = set === 'focus' ? lerp(-0.25, Math.PI / 2 - 0.05, smooth(prog(t, LID0(), LID1()))) : closed ? Math.PI / 2 - 0.05 : sofa ? Math.PI / 2 - 0.05 : -0.25;
    drawLaptop(set === 'focus' ? 'doc' : 'reels', t); LAPTOP.userData.glow.material.opacity = closed || sofa ? 0 : set === 'focus' ? 0.4 : 0.3;
    // la sala se inunda de oro con la campana
    const gold = set === 'rest' ? smooth(prog(t, EV.bell, EV.bell + 0.6)) : 0;
    RM_RAYS.children.forEach((m, k) => { m.material.opacity = gold * (0.3 + 0.08 * Math.sin(t * 1.5 + k)); m.rotation.z = 0.5 + 0.03 * Math.sin(t * 0.7 + k); });
    RM_GOLDS.forEach((m, k) => { m.material.opacity = gold * (0.5 + 0.08 * Math.sin(t * 2 + k)); });
    RM_TROPHY.userData.m.color.set(gold > 0.5 ? '#FFB703' : '#8a8a92'); RM_TROPHY.userData.m.emissive = col('#ff9a00'); RM_TROPHY.userData.m.emissiveIntensity = gold * 0.8;
    RM_TROPHY.rotation.y = gold * t * 1.2;
  }
  if (BED_G.visible) {
    drawBedClock(t >= EV.levantas - 0.05 ? '07:00' : '23:47');
    const drop = smooth(prog(t, EV.pudre - 0.2, EV.remordimiento + 0.3)) * (1 - smooth(prog(t, EV.levantas - 0.3, EV.levantas + 0.2)));
    const beat = pulse(t, EV.remordimiento, 0.18) + pulse(t, EV.remordimiento + 0.45, 0.18) + pulse(t, EV.remordimiento + 0.9, 0.18);
    HANG.forEach((H, k) => {
      H.g.position.y = 3.6 - 0.35 * drop; H.g.rotation.z = (0.05 + 0.08 * drop) * Math.sin(t * 1.3 + k * 1.1); H.g.rotation.x = 0.04 * Math.sin(t * 0.9 + k);
      H.card.scale.setScalar(1 + 0.1 * beat); H.card.rotation.y = 0.15 * Math.sin(t * 0.7 + k * 2);
      H.sh.position.x = BED_X - 1.0 + k * 0.62 + 0.12 * Math.sin(t * 1.3 + k * 1.1); H.sh.position.y = 3.6 - H.L - 0.24 - 0.35 * drop; H.sh.material.opacity = 0.35 + 0.2 * drop;
    });
  }
  if (SHOP_G.visible) {
    drawShopBoard(t);
    SH_LAMPS.forEach((m, k) => { m.material.opacity = 0.5 + 0.35 * clamp(checksDone(t) / 5) + 0.05 * Math.sin(t * 3 + k); });
  }
}
function postActor(t, set, A, J) { HAND.ok = false; if (J) { const h = J.world(J.ha_r); HAND.x = h.x; HAND.y = h.y; HAND.z = h.z; HAND.ok = true; } }
function drawMockers(t, fr, set) { PL[1].m.visible = false; PL[3].m.visible = false; PL[4].m.visible = false; PLW.m.visible = false; return []; }
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim según la luz de cada decorado; dorado cuando el descanso está ganado
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#08080C' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'sofa' ? rimC('rgba(255,94,0,0.95)', 1, 1.6) : set === 'eve' ? rimC('rgba(255,60,160,0.95)', 1, -1.6) : set === 'desk' ? rimC('rgba(255,0,110,0.95)', 1, -1.6)
    : set === 'bed' ? rimC('rgba(200,168,255,0.9)', 1, 1.6) : set === 'focus' ? rimC('rgba(255,140,40,1)', 1, -1.6) : rimC('rgba(255,183,3,1)', 1, 1.6);
  const fc = face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) });
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,200,60,${0.15 + 0.45 * g})` : set === 'desk' ? 'rgba(255,0,110,0.14)' : 'rgba(255,94,0,0.1)', rim,
    face: (J, k, f) => { fc(J, k, f); const ppm = k / MPU; if (!J.hr) J.hr = SEG.head * k; if (A.sweat > 0) sweat2D(J, A.sweat, t); if (A.crown > 0) crown2D(J, ppm, A.crown, t); } };
}
// ------------------------------------------------------------------ cielo: interiores cerrados (el salón de noche, el dormitorio, el taller al atardecer)
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const stops = set === 'shop' ? [[0, '#2a1210'], [0.5, '#3a1a10'], [1, '#120806']] : set === 'rest' ? [[0, '#2a1a08'], [0.5, '#3a2410'], [1, '#120a04']] : [[0, '#05050a'], [0.5, '#0a0810'], [1, '#05050a']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; }); MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; de perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: la cara del «uf», la cabeza humeante,
// la cara bajo las tareas colgando, la mano del check dorado, la cara del enfoque)
const SHOTS = [
  [0, 'oWide'], [1.95, 'oLie'], [3.9, 'oHigh'], [T.CHART, 'flat'],
  [T.EVE, 'eLie'], [19.3, 'eECU'],
  [T.DESK, 'dWide'], [24.7, 'dMed'], [26.95, 'dSmoke'], [28.35, 'dClock'], [31.9, 'dMed2'], [34.05, 'dECU'],
  [T.BED, 'bWide'], [37.0, 'bECU'], [39.35, 'bLow'], [40.85, 'bWide2'], [42.0, 'bSit'], [43.15, 'bECU2'], [T.DROP, 'flat'],
  [T.SHOP, 'sStand'], [47.55, 'sTrack'], [50.55, 'sHand'], [51.55, 'sWide'],
  [T.FOCUS, 'fWide'], [55.55, 'fFace'], [57.55, 'fPhone'], [59.3, 'fMed'], [61.9, 'fLid'],
  [T.REST, 'rBell'], [64.6, 'rWalk'], [66.3, 'rSofa'], [68.95, 'rWide'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b), hp = A.hip;
  switch (sh.key) {
    case 'oWide': return { tx: Math.max(hp.x + 0.45, SOFA_X - 0.2), ty: 1.2, tz: -0.3, d: lerp(5.4, 5.0, u(0, 1.95)), yaw: 0.08, el: 0.08 };
    case 'oLie': return { tx: SOFA_X + 0.0, ty: 0.85, tz: -0.2, d: lerp(4.7, 4.4, u(1.95, 3.9)), yaw: 0.14, el: 0.16 };
    case 'oHigh': return { tx: SOFA_X + 0.0, ty: 0.5, tz: -0.2, d: lerp(4.6, 4.9, u(3.9, T.CHART)), yaw: 0.06, el: 0.5 };
    case 'eLie': return { tx: SOFA_X - 0.05, ty: 0.85, tz: -0.2, d: lerp(4.5, 4.2, u(T.EVE, 19.3)), yaw: 0.12, el: 0.22 };
    case 'eECU': return { tx: SOFA_X - 0.9, ty: SEAT + 0.16, tz: -0.15, d: lerp(1.4, 1.25, u(19.3, T.DESK)), yaw: 0.1, el: 0.45 };
    case 'dWide': return { tx: CHAIR_X + 0.4, ty: 1.15, tz: -0.6, d: lerp(4.0, 3.7, u(T.DESK, 24.7)), yaw: 0.12, el: 0.08 };
    case 'dMed': return { tx: CHAIR_X + 0.25, ty: 1.15, tz: -0.6, d: lerp(2.5, 2.3, u(24.7, 26.95)), yaw: 0.3, el: 0.05 };
    case 'dSmoke': return { tx: CHAIR_X + 0.15, ty: 1.55, tz: -0.6, d: lerp(2.2, 2.4, u(26.95, 28.35)), yaw: 0.18, el: 0.02 };
    case 'dClock': return { tx: CHAIR_X + 0.62, ty: 1.5, tz: -0.5, d: lerp(4.9, 4.5, u(28.35, 31.9)), yaw: 0.1, el: 0.06 };
    case 'dMed2': return { tx: CHAIR_X + 0.45, ty: 1.2, tz: -0.5, d: lerp(3.4, 3.1, u(31.9, 34.05)), yaw: -0.3, el: 0.08 };
    case 'dECU': return { tx: hp.x + 0.5, ty: hp.y + 0.6, tz: -0.6, d: lerp(1.35, 1.2, u(34.05, T.BED)), yaw: -0.38, el: 0.04 };
    case 'bWide': return { tx: BED_X - 0.2, ty: 1.5, tz: -1.0, d: lerp(4.8, 4.4, u(T.BED, 37.0)), yaw: 0.1, el: 0.08 };
    case 'bECU': return { tx: BED_X - 1.08, ty: MATT + 0.12, tz: -0.78, d: lerp(1.5, 1.35, u(37.0, 39.35)), yaw: 0.16, el: 0.28 };
    case 'bLow': return { tx: BED_X - 0.3, ty: 1.9, tz: -1.0, d: lerp(2.6, 2.4, u(39.35, 40.85)), yaw: 0.2, el: -0.3 };
    case 'bWide2': return { tx: BED_X - 0.1, ty: 1.4, tz: -1.0, d: 4.0, yaw: -0.08, el: 0.06 };
    case 'bSit': return { tx: BED_X - 0.35, ty: 1.15, tz: -0.7, d: lerp(2.5, 2.3, u(42.0, 43.15)), yaw: 0.2, el: 0.04 };
    case 'bECU2': return { tx: hp.x + 0.4, ty: hp.y + 0.74, tz: -0.62, d: lerp(1.3, 1.15, u(43.15, T.DROP)), yaw: 0.24, el: 0.02 };
    case 'sStand': return { tx: SHOP_X0 + 0.45, ty: 1.55, tz: HERO_SZ, d: lerp(4.4, 4.1, u(T.SHOP, 47.55)), yaw: 0.16, el: 0.05 };
    case 'sTrack': return { tx: hp.x + 0.25, ty: 1.6, tz: HERO_SZ - 0.1, d: 4.4, yaw: 0.08, el: 0.05 };
    case 'sHand': return { tx: taskX(3) + 0.05, ty: CHECK_Y - 0.15, tz: SB_Z + 0.3, d: lerp(1.7, 1.55, u(50.55, 51.55)), yaw: 0.12, el: 0.02 };
    case 'sWide': { const e = easeOut(u(51.55, T.FOCUS)); return { tx: SHOP_X + 1.35, ty: 1.7, tz: HERO_SZ - 0.2, d: lerp(5.9, 6.5, e), yaw: 0.04, el: 0.05 }; }
    case 'fWide': return { tx: CHAIR_X + 0.5, ty: 1.15, tz: -0.6, d: lerp(3.6, 3.3, u(T.FOCUS, 55.55)), yaw: 0.14, el: 0.08 };
    case 'fFace': return { tx: hp.x + 0.45, ty: hp.y + 0.66, tz: -0.6, d: lerp(1.45, 1.3, u(55.55, 57.55)), yaw: 0.3, el: 0.03 };
    case 'fPhone': return { tx: DESK_X - 0.35, ty: DESK_TOP + 0.1, tz: -0.35, d: lerp(1.8, 1.6, u(57.55, 59.3)), yaw: 0.28, el: 0.12 };
    case 'fMed': return { tx: CHAIR_X + 0.35, ty: 1.15, tz: -0.6, d: lerp(2.6, 2.4, u(59.3, 61.9)), yaw: -0.14, el: 0.05 };
    case 'fLid': return { tx: DESK_X - 0.3, ty: DESK_TOP + 0.22, tz: -0.6, d: lerp(1.9, 1.7, u(61.9, T.REST)), yaw: 0.22, el: 0.1 };
    case 'rBell': return { tx: ROOM_X + 0.95, ty: 1.4, tz: -0.6, d: lerp(5.6, 6.0, u(T.REST, 64.6)), yaw: 0.06, el: 0.06 };
    case 'rWalk': return { tx: hp.x - 0.4, ty: 1.2, tz: -0.2, d: 4.0, yaw: 0.08, el: 0.05 };
    case 'rSofa': return { tx: SOFA_X + 0.85, ty: 1.0, tz: -0.2, d: lerp(3.1, 2.9, u(66.3, 68.95)), yaw: -0.12, el: 0.1 };
    case 'rWide': { const e = easeOut(u(68.95, T.END)); return { tx: SOFA_X + 0.7, ty: 1.35, tz: -0.6, d: lerp(4.4, 5.4, e), yaw: -0.06, el: 0.06 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) {
  return 0.03 * pulseOn(t, FALL1, 0.3) + 0.045 * pulseOn(t, EV.clock_land, 0.4) + 0.012 * win(t, EV.clock_land - 0.95, EV.clock_land, 0.2) + 0.015 * pulseOn(t, EV.remordimiento, 0.5)
    + 0.03 * pulseOn(t, EV.bell, 0.5) + 0.04 * pulseOn(t, EV.final, 0.4) + 0.012 * pulseOn(t, EV.checks[4], 0.3) + 0.015 * pulseOn(t, RS_END + 0.45, 0.3);
}
function applyCam(t, set, A) {
  camera = CAMS.F; VIEW.x0 = 0; VIEW.y0 = 0; VIEW.w = W; VIEW.h = H;
  const c = camKeys(t, set, A);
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
const ALL_L = () => [rmKey, rmLamp, rmWin, rmFloor, rmGold, bedKey, bedWin, bedMag, bedFill, shKey, shFill, shFill2, shWin];
function setLights(t, set, A) {
  heroL.position.copy(A.hip).add(V3(0.5, 0.7, 0.8));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  const g = kin(t);
  moonL.intensity = 0.15; moonL.color.set('#a8a8e8');
  hemi.color.set('#4a2a4a'); hemi.groundColor.set('#08060a'); hemi.intensity = 0.4;
  keyL.intensity = 0.3; keyL.color.set('#f0e8f0'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set('#ffc860'); heroL.intensity = 0.3 + 2.2 * g;
  for (const L of ALL_L()) L.intensity = 0;
  renderer.toneMappingExposure = 1.3;
  if (set === 'sofa') {
    rmKey.color.set('#ff9a6a'); rmKey.intensity = 14; rmFloor.intensity = 6; rmWin.intensity = 3; rmLamp.intensity = 1; hemi.color.set('#6a3a4a'); hemi.intensity = 0.5; F('#120810', 0.02);
  } else if (set === 'eve') {
    rmKey.color.set('#7a6aff'); rmKey.intensity = 6; rmWin.intensity = 4; rmFloor.intensity = 1.5; heroL.color.set('#ff4aa0'); heroL.position.copy(A.hip).add(V3(-0.4, 0.6, 0.3)); heroL.intensity = A.phone ? 3.5 + 0.6 * Math.sin(t * 7) : 0.6;
    hemi.color.set('#3a2a6a'); hemi.intensity = 0.3; keyL.intensity = 0.15; F('#08061a', 0.025);
  } else if (set === 'desk') {
    const land = pulseOn(t, EV.clock_land, 0.6);
    rmKey.color.set('#ff6aa8'); rmKey.position.set(CHAIR_X + 0.5, 3.2, 1.4); rmKey.target.position.set(CHAIR_X + 0.4, 0.8, -0.6); rmKey.intensity = 12 + 8 * land;
    rmLamp.intensity = 4; rmWin.intensity = 2; rmFloor.intensity = 1; heroL.color.set('#FF006E'); heroL.intensity = 1.2 + 2.5 * smooth(prog(t, EV.culpa, EV.culpa + 0.5));
    hemi.color.set('#5a2a4a'); hemi.intensity = 0.45; F('#140810', 0.02);
  } else if (set === 'bed') {
    const beat = pulseOn(t, EV.remordimiento, 0.2) + pulseOn(t, EV.remordimiento + 0.45, 0.2) + pulseOn(t, EV.remordimiento + 0.9, 0.2);
    bedKey.intensity = t >= EV.sil[0] && t < EV.sil[1] + 0.05 ? 4 : 9; bedWin.intensity = t >= EV.levantas ? 6 : 2.5; bedWin.color.set(t >= EV.levantas ? '#c8b8e8' : '#9ab8ff'); bedMag.intensity = 3 + 6 * beat + 3 * smooth(prog(t, EV.pudre, EV.pudre + 0.6)); bedFill.intensity = 3;
    hemi.color.set('#3a2a5a'); hemi.intensity = 0.3; keyL.intensity = 0.15; F('#0a0614', 0.022);
  } else if (set === 'shop') {
    const n = checksDone(t);
    shKey.intensity = 10 + 2 * n; shFill.intensity = 5 + n; shFill2.intensity = 5 + n; shWin.intensity = 6; keyL.intensity = 0.55; keyL.color.set('#ffd8a8'); hemi.color.set('#c8783a'); hemi.groundColor.set('#2a140a'); hemi.intensity = 0.6 + 0.05 * n; moonL.intensity = 0; F('#2a140a', 0.012);
  } else if (set === 'focus') {
    rmKey.color.set('#ffb070'); rmKey.position.set(CHAIR_X + 0.5, 3.2, 1.4); rmKey.target.position.set(CHAIR_X + 0.4, 0.8, -0.6); rmKey.intensity = 12; rmLamp.intensity = 6; rmWin.intensity = 1; rmFloor.intensity = 2;
    heroL.color.set('#ff9a4a'); heroL.position.copy(A.hip).add(V3(0.6, 0.6, 0.2)); heroL.intensity = 2.2; hemi.color.set('#6a3a2a'); hemi.intensity = 0.45; keyL.intensity = 0.35; keyL.color.set('#ffd8b0'); F('#1a0c08', 0.018);
  } else if (set === 'rest') {
    const gold = smooth(prog(t, EV.bell, EV.bell + 0.6));
    rmKey.color.set(lerpC('#ffb070', '#ffd27a', gold)); rmKey.position.set(SOFA_X + 0.4, 3.3, 1.4); rmKey.target.position.set(SOFA_X + 0.6, 0.5, -0.2); rmKey.intensity = 12 + 8 * gold;
    rmGold.intensity = 18 * gold; rmFloor.intensity = 4; rmLamp.intensity = 3; hemi.color.set(lerpC('#6a3a2a', '#f0b060', gold)); hemi.groundColor.set('#3a200a'); hemi.intensity = 0.45 + 0.4 * gold; keyL.intensity = 0.4 + 0.4 * gold; keyL.color.set('#ffe0a0');
    renderer.toneMappingExposure = 1.3 + 0.15 * gold; F(lerpC('#1a0c08', '#5a3a14', gold), 0.014);
  }
}
// ------------------------------------------------------------------ partículas: polvo del salón, humo magenta de la culpa, motas del dormitorio, chispas doradas de los checks, la lluvia de oro de la campana
function particles(t, set, A, J) {
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; }
  RAINL.visible = false; rainGeo.attributes.position.needsUpdate = true;
  const head = J && A.alpha > 0 ? J.world(J.head) : A.hip.clone().add(V3(0, 0.8, 0));
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i], ph = (t * (0.35 + 0.25 * s.e) + s.a) % 1;
    // el humo magenta de la culpa sale de la cabeza y se queda bajo el techo
    if (set === 'desk' && A.smoke > 0.01) mistPts.set(i, head.x + (s.b - 0.5) * (0.15 + 0.9 * ph) + 0.2 * Math.sin(t + i), head.y + 0.1 + ph * 1.9, head.z + 0.15 + (s.c - 0.5) * 0.4 * ph, i % 3 ? [1, 0.0, 0.43] : [0.7, 0.1, 0.55], A.smoke * 0.55 * Math.sin(Math.PI * ph), 0.16 + 0.55 * ph);
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null; const ph = (t * (0.02 + 0.02 * s.e) + s.a) % 1;
    if (set === 'sofa' || set === 'eve') o = [SOFA_X - 2 + s.b * 4, 0.3 + ph * 2.6, -1.4 + s.c * 2, [1, 0.6, 0.5], 0.25 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    else if (set === 'bed') o = [BED_X - 2 + s.b * 4.5, 0.3 + ph * 2.8, -2 + s.c * 2.2, i % 2 ? [1, 0.3, 0.7] : [0.7, 0.6, 1], 0.25 * Math.sin(Math.PI * ph), 0.004 + 0.005 * s.e];
    else if (set === 'shop') o = [SHOP_X - 4 + s.b * 8, 0.2 + ph * 3.2, -2.3 + s.c * 2.6, [1, 0.8, 0.5], 0.35 * Math.sin(Math.PI * ph), 0.004 + 0.005 * s.e];
    else if (set === 'focus') o = [CHAIR_X - 0.6 + s.b * 2.4, 0.5 + ph * 2.2, -1.6 + s.c * 1.6, [1, 0.75, 0.45], 0.3 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    else if (set === 'rest') o = [ROOM_X - 3 + s.b * 6, 0.2 + ph * 3.0, -2.6 + s.c * 3, [1, 0.85, 0.4], (0.2 + 0.4 * kin(t)) * Math.sin(Math.PI * ph), 0.005 + 0.006 * s.e];
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const bursts = [];
  if (set === 'shop') EV.checks.forEach((c, k) => { if (t >= c && t < c + 0.8) bursts.push([c, V3(taskX(k), CHECK_Y, SB_Z + 0.08), 0.8, [1, 0.85, 0.2], [1, 0.72, 0.01]]); });
  if (set === 'shop' && t >= EV.checks[4] + 0.25 && t < EV.checks[4] + 1.6) bursts.push([EV.checks[4] + 0.25, V3(SHOP_X + 1.4, 1.2, SB_Z + 0.1), 2.4, [1, 0.37, 0], [1, 0.72, 0.01]]);
  if (set === 'desk' && t >= EV.clock_land && t < EV.clock_land + 0.8) bursts.push([EV.clock_land, V3(BOX_P.x, DESK_TOP + 0.05, BOX_P.z + 0.1), 0.9, [1, 0, 0.43], [1, 0.9, 0.9]]);
  if (set === 'rest' && t >= EV.bell && t < EV.bell + 1.4) bursts.push([EV.bell, V3(ROOM_X + 0.4, 2.6, -1.0), 2.8, [1, 0.85, 0.2], [1, 0.72, 0.01]]);
  if (set === 'rest' && t >= EV.final) bursts.push([EV.final, chest.clone(), 3.0, [1, 0.85, 0.2], [1, 0.37, 0]]);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.1 + s.c * 1.4;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.abs(Math.sin(th)) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > -0.05) o = [x, y, zz, i % 2 ? b[3] : b[4], 1.2 * (1 - dt / (0.4 + 0.8 * s.d)), (b[2] < 1 ? 0.004 : 0.008) + 0.012 * s.e];
    } else if (i >= 300 && i < 420 && A.alpha > 0 && !FLAT[set]) {
      const g = kin(t); if (g > 0.02) {
        const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
        o = [chest.x + Math.cos(a2) * (0.1 + 0.4 * ph), chest.y - 0.3 + s.c * 0.7 + ph * 0.6, chest.z + 0.1 + Math.sin(a2) * 0.15, i % 3 ? [1, 0.85, 0.2] : [1, 0.72, 0.01], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
      }
    } else if (i >= 420 && set === 'rest') {
      const g = smooth(prog(t, EV.bell, EV.bell + 0.8)), ph = (t * (0.08 + 0.06 * s.e) + s.a) % 1;
      if (g > 0) o = [ROOM_X - 3 + s.b * 6, 3.2 - ph * 3.2, -2.4 + s.c * 2.8, [1, 0.8, 0.3], g * 0.7 * Math.sin(Math.PI * ph), 0.008 + 0.01 * s.d];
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
const BIG = (txt, x, y, size, c, sh, t0, t, rot = -0.03, maxW = 860) => { if (t < t0) return; const e = 1 + 0.9 * (1 - easeOut(prog(t, t0, t0 + 0.12))); ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(rot); ctx.font = `900 ${size}px ${SANS}`; ctx.letterSpacing = '-6px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s = Math.min(1, maxW / ctx.measureText(txt).width); ctx.scale(s, s); if (sh) { ctx.fillStyle = sh; ctx.fillText(txt, 12, 12); } ctx.fillStyle = c; ctx.fillText(txt, 0, 0); ctx.letterSpacing = '0px'; ctx.restore(); };
const flipIn = (t, t0) => { const e = easeOut(prog(t, t0, t0 + 0.14)); return { s: 0.7 + 0.3 * e, r: 0.25 * (1 - e) }; };
function sofaIcon(s, lock) {
  ctx.save(); ctx.scale(s, s); ctx.fillStyle = PK.cyan; ctx.strokeStyle = PK.coal; ctx.lineWidth = 10;
  rrect(ctx, -170, -70, 340, 90, 18); ctx.fill(); ctx.stroke(); rrect(ctx, -200, -10, 400, 80, 18); ctx.fill(); ctx.stroke();
  for (const x of [-210, 170]) { rrect(ctx, x, -40, 40, 120, 14); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = PK.coal; for (const x of [-170, 150]) ctx.fillRect(x, 70, 20, 34);
  if (lock) { ctx.fillStyle = PK.gold; ctx.strokeStyle = PK.coal; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, -40, 34, Math.PI, 0); ctx.stroke(); rrect(ctx, -50, -40, 100, 80, 10); ctx.fill(); ctx.stroke(); ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(0, -8, 11, 0, 7); ctx.fill(); ctx.fillRect(-5, -8, 10, 28); }
  ctx.restore();
}
function poster(t, set, fr) {
  const pk = (q, tau) => pulse(t, q, tau);
  const shk = set === 'drop' ? 3 + 34 * Math.max(pk(T.DROP, 0.4), pk(EV.descanso4, 0.35)) : 2 + 22 * Math.max(pk(EV.n2, 0.35), 0.4 * pk(EV.n40, 0.25), 0.4 * pk(EV.n15, 0.25));
  ctx.save(); ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'chart') {
    // Póster Flip #1 en papel crema: TU JORNADA DE «alto rendimiento»; las barras: 15m TRABAJO diminuta, 40m PAUSA magenta, 120m CULPA gigante; el monigote tirado encima mirando el techo
    fullBg(PK.cream);
    ctx.save(); ctx.globalAlpha = 0.05; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('PAUSA · PAUSA · PAUSA · PAUSA · PAUSA', ((q * 280 + t * 60) % 560) - 280, q * 125, 86, PK.coal); ctx.restore();
    const f = flipIn(t, T.CHART); ctx.save(); ctx.translate(540, 700); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -700);
    if (t >= EV.jornada - 0.08) { const e = 1 + 0.5 * (1 - easeOut(prog(t, EV.jornada - 0.08, EV.jornada + 0.08))); ctx.save(); ctx.translate(TEXT_X, 300); ctx.scale(e, e); ctx.rotate(-0.02); ctx.fillStyle = PK.coal; ctx.fillRect(-370, -64, 740, 128); txtC('TU JORNADA DE', 0, 4, 84, PK.cream, 900, '2px'); ctx.restore(); }
    if (t >= EV.alto - 0.05) { const e = 1 + 0.6 * (1 - easeOut(prog(t, EV.alto - 0.05, EV.alto + 0.1))); ctx.save(); ctx.translate(TEXT_X, 430); ctx.scale(e, e); ctx.rotate(0.03); ctx.font = `italic 700 104px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.cyan; ctx.fillText('«alto rendimiento»', 0, 0); ctx.restore(); }
    // el gráfico de barras
    const base = 1230, X0 = 130, X1 = 900;
    ctx.fillStyle = PK.coal; ctx.fillRect(X0, base, X1 - X0, 10);
    const bars = [[250, EV.n15, 60, PK.mag, '15m', 'TRABAJO', PK.coal], [510, EV.n40, 180, PK.cyan, '40m', 'PAUSA', PK.cyan], [770, EV.n2, 640, PK.coal, '120m', 'CULPA', PK.cyan]];
    bars.forEach(([cx, t0, hgt, c, num, lab, nc], k) => {
      if (t < t0 - 0.05) return; const u = easeOut(prog(t, t0 - 0.05, t0 + (k === 2 ? 0.55 : 0.3))), h = hgt * u, w = 200;
      ctx.fillStyle = 'rgba(8,8,12,0.2)'; ctx.fillRect(cx - w / 2 + 12, base - h + 12, w, h - 12);
      ctx.fillStyle = c; ctx.fillRect(cx - w / 2, base - h, w, h);
      if (k === 2) { ctx.save(); ctx.beginPath(); ctx.rect(cx - w / 2, base - h, w, h); ctx.clip(); ctx.strokeStyle = PK.cyan; ctx.lineWidth = 16; for (let y = base - h - 200; y < base + 200; y += 64) { ctx.beginPath(); ctx.moveTo(cx - w / 2 - 20, y + 120); ctx.lineTo(cx + w / 2 + 20, y); ctx.stroke(); } ctx.restore(); }
      ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.strokeRect(cx - w / 2, base - h, w, h);
      if (k === 2) txtC(num, cx - 215, base - h + 60, 92, nc, 900, '-2px'); else txtC(num, cx, base - h - 50, 78, nc, 900, '-2px');
      txtC(lab, cx, base + 56, 52, PK.coal, 900, '1px');
    });
    // «pausa merecida» entre comillas, y el celular con sus corazones
    if (t >= EV.merecida - 0.1) { const e = 1 + 0.7 * (1 - easeOut(prog(t, EV.merecida - 0.1, EV.merecida + 0.05))); stampMark(330, 860, 0.85 * e, -0.08, 1, '«merecida»', PK.cyan, false, SERIF, 'italic '); }
    if (t >= EV.redes - 0.05) { const e = easeOut(prog(t, EV.redes - 0.05, EV.redes + 0.15)); ctx.save(); ctx.translate(510, base - 90 - 40 * (1 - e)); ctx.rotate(-0.15); ctx.globalAlpha = e; ctx.fillStyle = PK.coal; rrect(ctx, -34, -60, 68, 120, 12); ctx.fill(); ctx.fillStyle = PK.cyan; rrect(ctx, -26, -50, 52, 100, 8); ctx.fill(); txtC('♥', 0, -6, 46, PK.cream, 900, '0px'); ctx.restore(); }
    // el monigote tirado encima de la torre de CULPA, mirando el techo
    if (t >= EV.mirando - 0.1) {
      const e = easeOut(prog(t, EV.mirando - 0.1, EV.mirando + 0.2)), top = base - 640;
      ctx.save(); ctx.globalAlpha = e; ctx.translate(800, top - 30); ctx.rotate(-Math.PI / 2); fig([0, 0], 1.6, breathe(PS.lie, t, 0.3), { fr, mood: 'numb', f: 1 }); ctx.restore();
      if (t >= EV.techo - 0.05) { const u = prog(t, EV.techo - 0.05, EV.techo + 0.3); ctx.save(); ctx.setLineDash([18, 14]); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(600, 515); ctx.lineTo(600 + 330 * u, 515); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
    }
    ctx.restore();
    RESERVED.push([100, 200, 980, 1310]);
  } else if (set === 'drop') {
    // Póster Flip #2 en naranja y negro: ¡GÁNATE EL DESCANSO! con sacudida; el sofá con candado
    fullBg(PK.mag);
    halftone(820, 1500, 520, '8,8,12', 0.18);
    ctx.save(); ctx.globalAlpha = 0.08; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('GÁNATELO · GÁNATELO · GÁNATELO', ((q * 280 + t * 70) % 560) - 280, q * 125, 86, PK.coal); ctx.restore();
    const f = flipIn(t, T.DROP); ctx.save(); ctx.translate(540, 700); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -700);
    ctx.save(); ctx.translate(TEXT_X, 560); ctx.rotate(-0.03); ctx.fillStyle = PK.coal; ctx.fillRect(-400, -100, 800, 200); txtC('¡GÁNATE EL', 0, 6, 136, PK.cream, 900, '-3px'); ctx.restore();
    BIG('DESCANSO!', TEXT_X, 830, 250, PK.cream, PK.coal, EV.descanso4 - 0.06, t, -0.04, 830);
    ctx.restore();
    if (t >= EV.descanso4) { const e = easeOut(prog(t, EV.descanso4, EV.descanso4 + 0.2)); ctx.save(); ctx.translate(TEXT_X, 1130 + 120 * (1 - e)); ctx.globalAlpha = e; sofaIcon(1.15, true); ctx.restore(); }
    RESERVED.push([100, 200, 980, 1290]);
  }
  ctx.restore();
}

// ------------------------------------------------------------------ rótulos sobre el 3D: la lista 0/5, CANSADO DE TRABAJAR / EVITAR, 10 HORAS vs TAREA 1 HR, ESTRÉS PRODUCTIVO, CULPA ACUMULADA, la batería VACÍA, el temporizador 90:00
function cardLine(t, txt, y, t0, tCross, rot = -0.02, sub = null) {
  if (t < t0) return; const e = 1 + 0.5 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, y); ctx.scale(e, e); ctx.rotate(rot);
  ctx.font = `900 80px ${SANS}`; ctx.letterSpacing = '0px'; const w = Math.min(800, ctx.measureText(txt).width + 70);
  ctx.fillStyle = PK.cream; ctx.fillRect(-w / 2, -62, w, 124); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.strokeRect(-w / 2, -62, w, 124);
  ctx.save(); const s = Math.min(1, (w - 60) / ctx.measureText(txt).width); ctx.scale(s, s); txtC(txt, 0, 6, 80, PK.coal, 900, '0px'); ctx.restore();
  if (tCross !== null && t >= tCross) { const u = easeOut(prog(t, tCross, tCross + 0.22)); ctx.strokeStyle = PK.cyan; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-w / 2 + 10, 26); ctx.lineTo(-w / 2 + 10 + (w - 20) * u, -20); ctx.stroke(); }
  ctx.restore();
}
function tagAt(p, txt, bg, fg, t0, t, dy = -120, rot = 0.03) {
  if (t < t0 || p[2] >= 1) return null; const e = 1 + 0.6 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.font = `900 60px ${SANS}`; const w = ctx.measureText(txt).width + 56; const x = clamp(p[0], 130 + w / 2, 950 - w / 2), y = clamp(p[1] + dy, 240, 1500);
  ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(rot); ctx.fillStyle = bg; ctx.fillRect(-w / 2, -48, w, 96); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-w / 2, -48, w, 96); txtC(txt, 0, 4, 60, fg, 900, '0px'); ctx.restore();
  return [x - w / 2, y - 60, x + w / 2, y + 60];
}
function overlays(t, set, fr, J) {
  if (set === 'sofa' && t >= EV.todavia - 0.1) {
    // la lista de hoy: 5 pendientes, ninguna casilla marcada
    const e = easeOut(prog(t, EV.todavia - 0.1, EV.todavia + 0.15)), y0 = 250;
    ctx.save(); ctx.translate(TEXT_X, y0 + 230 - 160 * (1 - e)); ctx.rotate(-0.025); ctx.globalAlpha = e;
    ctx.fillStyle = 'rgba(8,8,12,0.35)'; ctx.fillRect(-300, -214, 620, 460); ctx.fillStyle = PK.cream; ctx.fillRect(-310, -230, 620, 460); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.strokeRect(-310, -230, 620, 460);
    ctx.fillStyle = PK.coal; ctx.fillRect(-310, -230, 620, 84); txtC('HOY', 0, -186, 62, PK.mag, 900, '6px');
    TASKS.forEach((n, k) => { const y = -110 + k * 54; ctx.strokeStyle = PK.coal; ctx.lineWidth = 5; ctx.strokeRect(-250, y - 20, 40, 40); ctx.font = `800 42px ${SANS}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.coal; ctx.fillText(n, -186, y + 2); });
    ctx.fillStyle = PK.cyan; ctx.fillRect(-310, 160, 620, 70); txtC('[ 0 / 5 COMPLETADAS ]', 0, 197, 44, PK.cream, 900, '1px');
    ctx.restore();
    return [TEXT_X - 330, y0 - 20, TEXT_X + 330, y0 + 480];
  }
  if (set === 'desk') {
    if (t >= EV.cansado - 0.05 && t < EV.quema - 0.1) {
      cardLine(t, 'CANSADO DE TRABAJAR', 310, EV.cansado - 0.05, EV.trabajar + 0.3);
      if (t >= EV.evitar - 0.05) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.evitar - 0.05, EV.evitar + 0.1))); stampMark(TEXT_X + 40, 470, 1.25 * e, 0.05, 1, 'CANSADO DE EVITAR', PK.mag, true); }
      return [110, 220, 970, 560];
    }
    if (t >= EV.n10 - 0.1 && t < EV.eso - 0.1) {
      const R = [];
      const c = tagAt(S(CLOCK3.position.clone().add(V3(0, 0.6, 0))), '10 HORAS', PK.cyan, PK.cream, EV.n10 - 0.1, t, -70, -0.03); if (c) R.push(c);
      const b = tagAt(S(V3(BOX_P.x, DESK_TOP + 0.05, BOX_P.z)), 'TAREA: 1 HR', PK.cream, PK.coal, EV.tarea, t, 200, 0.03); if (b) R.push(b);
      for (const r of R) RESERVED.push(r);
      return null;
    }
    if (t >= EV.estres - 0.05 && t < EV.culpa - 0.1) { cardLine(t, 'ESTRÉS PRODUCTIVO', 330, EV.estres - 0.05, EV.productivo + 0.3, 0.02); return [110, 240, 970, 420]; }
    if (t >= EV.culpa - 0.05) {
      // el medidor de culpa acumulada se llena hasta el 99 %
      const e = easeOut(prog(t, EV.culpa - 0.05, EV.culpa + 0.15)), fill = 0.99 * smooth(prog(t, EV.culpa, EV.acumulada + 0.8));
      ctx.save(); ctx.translate(TEXT_X, 330); ctx.scale(0.8 + 0.2 * e, 0.8 + 0.2 * e); ctx.globalAlpha = e;
      ctx.fillStyle = PK.coal; ctx.fillRect(-400, -100, 800, 200); txtC('CULPA ACUMULADA', 0, -52, 54, PK.cream, 900, '2px');
      ctx.strokeStyle = PK.cream; ctx.lineWidth = 6; ctx.strokeRect(-370, -8, 740, 84); ctx.fillStyle = PK.cyan; ctx.fillRect(-364, -2, 728 * fill, 72);
      for (let k = 1; k < 10; k++) { ctx.fillStyle = 'rgba(8,8,12,0.35)'; ctx.fillRect(-364 + 72.8 * k, -2, 3, 72); }
      txtC(`${Math.round(fill * 100)}%`, -364 + Math.max(70, 728 * fill - 80), 36, 52, PK.cream, 900, '0px');
      ctx.restore();
      return [110, 220, 970, 440];
    }
    return null;
  }
  if (set === 'bed' && t >= EV.levantas - 0.05) {
    // la batería del que descansó sin ganárselo: VACÍO
    const e = 1 + 0.6 * (1 - easeOut(prog(t, EV.levantas - 0.05, EV.levantas + 0.1))), bl = Math.sin(t * 9) > 0 ? 1 : 0.5;
    ctx.save(); ctx.translate(TEXT_X, 340); ctx.scale(e, e); ctx.rotate(-0.03);
    ctx.strokeStyle = PK.cream; ctx.lineWidth = 14; ctx.strokeRect(-260, -80, 470, 160); ctx.fillStyle = PK.cream; ctx.fillRect(214, -34, 34, 68);
    ctx.fillStyle = `rgba(255,0,110,${bl})`; ctx.fillRect(-246, -66, 30, 132);
    if (t >= EV.vacio - 0.05) txtC('VACÍO', -10, 4, 96, PK.cyan, 900, '4px');
    ctx.restore();
    return [190, 240, 900, 440];
  }
  if (set === 'focus' && t >= EV.n90 - 0.1) {
    // el temporizador de 90 minutos: cuenta atrás hasta 00:00 en «y después»
    const e = 1 + 0.5 * (1 - easeOut(prog(t, EV.n90 - 0.1, EV.n90 + 0.05))), u = clamp(prog(t, EV.n90, EV.despues)), s = Math.round(90 * 60 * (1 - u));
    const done = u >= 1, txt = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    ctx.save(); ctx.translate(TEXT_X, 330); ctx.scale(e, e);
    ctx.fillStyle = 'rgba(8,8,12,0.88)'; ctx.fillRect(-380, -120, 760, 240); ctx.strokeStyle = done ? PK.gold : PK.mag; ctx.lineWidth = 10; ctx.strokeRect(-380, -120, 760, 240);
    ctx.fillStyle = PK.mag; ctx.fillRect(-380, 90, 760 * u, 30);
    ctx.font = `bold 170px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = done ? PK.gold : PK.mag; ctx.shadowBlur = 30; ctx.fillStyle = done ? PK.gold : PK.cream; ctx.fillText(txt, 0, -6); ctx.shadowBlur = 0;
    txtC(done ? 'HECHO' : 'ENFOQUE TOTAL', 0, -94, 30, done ? PK.gold : PK.mag, 900, '6px');
    ctx.restore();
    return [110, 200, 970, 460];
  }
  if (set === 'rest' && t >= FINAL_TITLE_T()) return [110, 220, 970, 820];
  return null;
}
const FINAL_TITLE_T = () => EV.sigueme - 0.1;
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { chart: 'cream', drop: 'orange' };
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
  if (bg === 'orange') return { base: PK.coal, mag: PK.cream, cyan: PK.cream, fire: PK.cream, serif: PK.coal, shadow: null };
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
  const one = !P.serif && P.words.length === 1, size = P.serif ? 96 : one ? (/SINTIÉNDOTE|POSPONIENDO|DESCANSAR|TERMINAS|DESCANSAS|PRIMERO|CANSADO|CULPABLE/.test(b.text) ? 160 : 190) : 118;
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
  const prefs = !FLAT[set] ? ['bottom', 'top', 'low'] : ['bottom', 'top'];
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
// ------------------------------------------------------------------ el cierre: 90 MIN ENFOQUE TOTAL / PRIMERO SUDOR · LUEGO SOFÁ
function finalTitle(t, fr) {
  const t0 = FINAL_TITLE_T(); if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 360); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 190px ${SANS}`; ctx.letterSpacing = '-5px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillText('90 MIN', 8, -40 + 8); ctx.shadowColor = 'rgba(255,183,3,0.85)'; ctx.shadowBlur = 30; ctx.fillStyle = PK.cream; ctx.fillText('90 MIN', 0, -40); ctx.shadowBlur = 0;
  ctx.font = `900 86px ${SANS}`; ctx.letterSpacing = '4px'; ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillText('ENFOQUE TOTAL', 5, 105); ctx.fillStyle = PK.gold; ctx.fillText('ENFOQUE TOTAL', 0, 100);
  ctx.letterSpacing = '0px'; ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 680); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.mag; ctx.fillRect(-415, -125, 830, 250);
  ctx.font = `900 104px ${SANS}`; ctx.letterSpacing = '-2px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 790 / ctx.measureText('PRIMERO SUDOR').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.coal; ctx.fillText('PRIMERO SUDOR', 0, -52); ctx.fillText('LUEGO SOFÁ', 0, 60); ctx.letterSpacing = '0px';
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false, LAST_J = null;
const GRADE = { sofa: '#fff0ec', eve: '#f0ecff', desk: '#fff0f4', bed: '#f2ecff', shop: '#fff4e4', focus: '#fff2e6', rest: '#fff4dc' };
function render3D(t, tq, fr, set) {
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
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
  renderer.render(scene, camera);
  ctx.drawImage(glCanvas, 0, 0, W, H, 0, 0, W, H);
  const hl = [];
  if (J) { const ch = S(J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2])); const g = kin(t); if (g > 0.01) hl.push([ch[0], ch[1], 160 + 260 * g, '255,183,3', 0.04 + 0.28 * g]); }
  if (set === 'desk' && A.smoke > 0.05 && J) { const p = S(J.world(J.head)); hl.push([p[0], p[1] - 160, 420, '255,0,110', 0.16 * A.smoke]); }
  if (set === 'desk' && t >= EV.clock_land - 0.95) { const p = S(CLOCK3.position); if (p[2] < 1) hl.push([p[0], p[1], 520, '255,0,110', 0.14 + 0.25 * pulse(t, EV.clock_land, 0.4)]); }
  if (set === 'eve' && A.phone) { const p = S(A.hip.clone().add(V3(-0.45, 0.35, 0))); if (p[2] < 1) hl.push([p[0], p[1], 360, '255,40,150', 0.2]); }
  if (set === 'bed') { const p = S(V3(BED_X - 0.2, 2.1, -1.0)); if (p[2] < 1) hl.push([p[0], p[1], 600, '255,0,110', 0.08 + 0.1 * smooth(prog(t, EV.pudre, EV.pudre + 0.6))]); }
  if (set === 'shop') { const p = S(V3(SHOP_X, 1.75, SB_Z)); if (p[2] < 1) hl.push([p[0], p[1], 700, '255,170,40', 0.06 + 0.04 * checksDone(t)]); }
  if (set === 'focus') { const p = S(V3(DESK_X - 0.27, DESK_TOP + 0.2, -0.6)); if (p[2] < 1) hl.push([p[0], p[1], 380, '255,140,40', t < LID1() ? 0.18 : 0.05]); }
  if (set === 'rest') { const g = smooth(prog(t, EV.bell, EV.bell + 0.6)); const p = S(V3(ROOM_X - 1.0, 2.4, -1.6)); if (p[2] < 1) hl.push([p[0], p[1], 900, '255,190,70', 0.32 * g]); }
  ctx.save();
  for (const q of hl) halo(...q);
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set] || '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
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
  } else {
    const J = render3D(t, tq, fr, set); LAST_J = J;
    if (J) { headRect(J); bodyRect(J); }
    vignette(0.55);
    grain(0.35);
  }
  // destellos de 3 cuadros
  for (const [tt, c] of [[FALL1, '245,240,232'], [EV.clock_land, '255,0,110'], [T.CHART, '245,240,232'], [T.DROP, '255,94,0'], [EV.checks[4] + 0.25, '255,183,3'], [EV.bell, '255,183,3'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr, LAST_J); if (o) RESERVED.push(o); }
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return null; };
  const bdg = (txt, rot, cr, t0, sc = 1) => { const y = bY(60); if (y) RESERVED.push(badge(txt, TEXT_X, y, rot, cr, t0, t, fr, sc)); };
  if (set === 'eve' && t >= EV.agotadisimo + 0.3) bdg('[ BATERÍA: 100% ]', -0.02, false, EV.agotadisimo + 0.3, 0.85);
  if (set === 'shop' && t >= EV.gota) bdg('[ CULPA: 0% ]', 0.02, false, EV.gota, 0.9);
  if (set === 'focus' && t >= EV.celular && t < EV.pausitas - 0.05) bdg('[ SIN CELULAR ]', -0.02, true, EV.celular, 0.85);
  if (set === 'focus' && t >= EV.pausitas && t < EV.terminas - 0.05) bdg('[ SIN PAUSITAS ]', 0.02, true, EV.pausitas, 0.85);
  if (set === 'rest' && t >= EV.bell + 0.15 && t < EV.rey - 0.1) bdg('[ 5 / 5 HECHO ]', -0.02, false, EV.bell + 0.15, 0.9);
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
window.__dbg = () => ({ PL, camera, heroAt, scene, THREE, V3, EV, SUBS, J: () => LAST_J, setAt, SOFA_X, CHAIR_X, BED_X, DESK_X });
window.__ready = true;
