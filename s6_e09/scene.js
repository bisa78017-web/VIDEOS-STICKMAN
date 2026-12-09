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

// ------------------------------------------------------------------ paleta T6 E09 (negro carbón, rojo sangre, cian eléctrico, papel crema + oro kintsugi)
// claves de color del póster: mag = rojo sangre, cyan = cian eléctrico, fire = oro; gold = oro kintsugi
const PK = { coal: '#08090C', mag: '#E51C23', fire: '#FFB703', cyan: '#00E5FF', violet: '#00E5FF', cream: '#F5F0E8', gold: '#FFB703', yellow: '#FFB703', red: '#E51C23', green: '#00E5FF', orange: '#E51C23', blue: '#00E5FF', lime: '#00E5FF', turq: '#00E5FF', magenta: '#E51C23', white: '#FFFFFF' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const BAR_X = 0, NEW_X = 80, STAIR_X = 160;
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



// ------------------------------------------------------------------ T6 E09: la mesa nocturna azul/gris de los que se ríen (con la alarma roja, el barro y las manos grises), la mesa nueva cian/oro y la escalera dorada
const softBox = (grp, mat, x0, x1, y0, y1, z0, z1, r = 0.06) => { const m = box(grp, mat, x0, x1, y0, y1, z0, z1); m.geometry.dispose(); m.geometry = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, 4, 2, 4); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { const dx = Math.abs(p.getX(i)) / ((x1 - x0) / 2), dz = Math.abs(p.getZ(i)) / ((z1 - z0) / 2); p.setY(i, y - r * (dx * dx + dz * dz) * 0.5); } } m.geometry.computeVertexNormals(); return m; };
const serifTex = (txt, w = 512, h = 160, bg = '#F5F0E8', c = '#08090C') => flatTex((g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = c; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = c; g.font = `italic 700 ${Math.round(h * 0.5)}px "Liberation Serif", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const s = Math.min(1, (w - 40) / g.measureText(txt).width); g.save(); g.translate(w / 2, h / 2 + 4); g.scale(s, s); g.fillText(txt, 0, 0); g.restore(); }, w, h);
// ---- la mesa nocturna
const BAR_G = new THREE.Group(); scene.add(BAR_G);
const TB_X0 = BAR_X - 1.55, TB_X1 = BAR_X + 1.0, TB_Z0 = -0.95, TB_Z1 = -0.15, TB_TOP = 0.76, TB_ZC = -0.55;
const MOCK_POS = [[BAR_X - 1.15, -1.25], [BAR_X - 0.45, -1.25], [BAR_X + 0.25, -1.25]], MOCK_END = [BAR_X - 2.02, TB_ZC];
const HX_T = TB_X1 + 0.42, HSEAT = 0.5, DOOR_X = BAR_X + 3.6, DOOR_Z0 = -0.38, DOOR_Z1 = 0.38;
let PLANB = null, ALARM = null, MUD = null, CHAIR_H = null, DOORL = null; const HANDS = [];
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(18, 10), stdM('#ffffff', { map: tiled(T_STONE, 7, 4), color: col('#3a4250'), roughness: 0.45, metalness: 0.2 })); fl.rotation.x = -Math.PI / 2; fl.position.set(BAR_X, 0, -1); BAR_G.add(fl);
  // pared del fondo de azulejo gris azulado, zócalo, techo con vigas
  const tile = flatTex((g, w, h) => { g.fillStyle = '#1c222e'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 64) { g.fillStyle = `hsl(215, 14%, ${15 + ((x * 7 + y * 3) % 6)}%)`; g.fillRect(x + 2, y + 2, 60, 28); } const r = mulberry32(4); for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(0,0,0,${0.1 + r() * 0.2})`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 50, 6 + r() * 30, 0, 0, 7); g.fill(); } }, 512, 512);
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(6, 2);
  const wallM = stdM('#ffffff', { map: tile, roughness: 0.8 });
  box(BAR_G, wallM, BAR_X - 6, DOOR_X, 0, 3.3, -2.8, -2.6); box(BAR_G, wallM, BAR_X - 4.4, BAR_X - 4.2, 0, 3.3, -2.6, 2);
  box(BAR_G, stdM('#0c0f16'), BAR_X - 6, DOOR_X, 0, 0.14, -2.6, -2.56);
  box(BAR_G, stdM('#06080c'), BAR_X - 6, DOOR_X + 0.2, 3.3, 3.4, -2.8, 2);
  for (let k = 0; k < 5; k++) box(BAR_G, stdM('#10141c'), BAR_X - 4 + k * 1.8, BAR_X - 3.85 + k * 1.8, 3.1, 3.3, -2.6, 2);
  // la pared derecha con LA PUERTA: hoja abierta hacia la luz cian y ámbar
  const wr = stdM('#ffffff', { map: tile, roughness: 0.8 });
  box(BAR_G, wr, DOOR_X, DOOR_X + 0.18, 0, 3.3, -2.8, DOOR_Z0); box(BAR_G, wr, DOOR_X, DOOR_X + 0.18, 0, 3.3, DOOR_Z1, 1.1); box(BAR_G, wr, DOOR_X, DOOR_X + 0.18, 2.15, 3.3, DOOR_Z0, DOOR_Z1);
  const fr = stdM('#0a0c12', { roughness: 0.5 }); box(BAR_G, fr, DOOR_X - 0.03, DOOR_X + 0.21, 2.1, 2.17, DOOR_Z0 - 0.05, DOOR_Z1 + 0.05); for (const z of [DOOR_Z0, DOOR_Z1]) box(BAR_G, fr, DOOR_X - 0.03, DOOR_X + 0.21, 0, 2.17, z - 0.05, z + 0.05);
  DOORL = new THREE.Group(); DOORL.position.set(DOOR_X + 0.09, 0, DOOR_Z1); BAR_G.add(DOORL);
  box(DOORL, stdM('#2a303c', { roughness: 0.6 }), -0.03, 0.03, 0.01, 2.08, -(DOOR_Z1 - DOOR_Z0), 0); cyl(DOORL, stdM('#c8a060', { metalness: 0.8, roughness: 0.3 }), 0.06, 1.0, 1.06, -(DOOR_Z1 - DOOR_Z0) + 0.08, 0.025, 0.025, 8);
  // del otro lado: la luz nueva (cian arriba, ámbar abajo)
  const beyond = new THREE.Mesh(new THREE.PlaneGeometry(4, 3.4), basic(col('#ffffff'), { map: flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7ff6ff'); gr.addColorStop(0.55, '#e8fbff'); gr.addColorStop(1, '#ffc860'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 64, 256) })); beyond.position.set(DOOR_X + 2.2, 1.6, 0); beyond.rotation.y = -Math.PI / 2; BAR_G.add(beyond);
  box(BAR_G, stdM('#f0e0c0', { emissive: col('#ffd890'), emissiveIntensity: 0.6 }), DOOR_X + 0.18, DOOR_X + 2.2, -0.01, 0.0, -1.6, 1.6);
  glowSprite(BAR_G, DOOR_X + 0.4, 1.1, 0, 2.6, '#7ff6ff', 0.45); glowSprite(BAR_G, DOOR_X + 0.3, 0.3, 0, 1.8, '#ffc860', 0.4);
  // ventana con la ciudad nocturna azul
  const night = flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#04081a'); gr.addColorStop(1, '#10203a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = mulberry32(6); for (let k = 0; k < 50; k++) { g.fillStyle = `rgba(255,255,255,${r() * 0.5})`; g.fillRect(r() * w, r() * h * 0.4, 2, 2); } for (let k = 0; k < 12; k++) { const x = k * w / 12, hh = h * (0.3 + r() * 0.4); g.fillStyle = '#060a14'; g.fillRect(x, h - hh, w / 12 - 4, hh); for (let j = 0; j < 18; j++) if (r() < 0.4) { g.fillStyle = r() < 0.7 ? '#6aa8ff' : '#ffd890'; g.globalAlpha = 0.5 + 0.5 * r(); g.fillRect(x + 4 + r() * (w / 12 - 14), h - hh + 6 + r() * (hh - 10), 5, 7); g.globalAlpha = 1; } } }, 512, 384);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.2), basic(col('#ffffff'), { map: night })); win.position.set(BAR_X + 1.9, 1.85, -2.59); BAR_G.add(win);
  for (const x of [1.05, 1.9, 2.75]) box(BAR_G, fr, BAR_X + x - 0.04, BAR_X + x + 0.04, 1.25, 2.45, -2.6, -2.52); for (const y of [1.25, 2.45]) box(BAR_G, fr, BAR_X + 1.01, BAR_X + 2.79, y - 0.04, y + 0.04, -2.6, -2.5);
  glowSprite(BAR_G, BAR_X + 1.9, 1.9, -2.4, 1.6, '#4a7aff', 0.2);
  // neón «SIEMPRE IGUAL» y la barra con botellas
  neonSign(BAR_G, 'SIEMPRE IGUAL', BAR_X - 3.4, 2.75, -2.57, 1.9, 0.34, '#3a7aff', 120);
  box(BAR_G, stdM('#161a24', { roughness: 0.4 }), BAR_X - 4.2, BAR_X - 2.8, 0, 1.05, -2.55, -1.9); box(BAR_G, stdM('#3a4250', { metalness: 0.6, roughness: 0.25 }), BAR_X - 4.2, BAR_X - 2.75, 1.05, 1.1, -2.58, -1.85);
  for (let s = 0; s < 3; s++) { box(BAR_G, darkWood, BAR_X - 4.1, BAR_X - 2.7, 1.45 + s * 0.42, 1.48 + s * 0.42, -2.6, -2.4); const r = mulberry32(s + 3); for (let k = 0; k < 9; k++) { const x = BAR_X - 4.0 + k * 0.15, h = 0.22 + r() * 0.12; cyl(BAR_G, stdM(['#2a6a4a', '#6a3a1a', '#c8d8f0', '#3a3a6a', '#8a2a2a'][Math.floor(r() * 5)], { transparent: true, opacity: 0.85, roughness: 0.1, metalness: 0.2 }), x, 1.48 + s * 0.42, 1.48 + s * 0.42 + h, -2.5, 0.035, 0.04, 10); } }
  glowSprite(BAR_G, BAR_X - 3.4, 2.0, -2.4, 1.8, '#3a7aff', 0.2);
  // la tele colgada con estática azul
  box(BAR_G, stdM('#08090C', { metalness: 0.4 }), BAR_X - 2.35, BAR_X - 1.15, 1.55, 2.25, -2.6, -2.52);
  plane(BAR_G, flatTex((g, w, h) => { const r = mulberry32(2); for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const v = 40 + r() * 120; g.fillStyle = `rgb(${v * 0.6},${v * 0.8},${v})`; g.fillRect(x, y, 4, 4); } }, 256, 160), 1.1, 0.62, BAR_X - 1.75, 1.9, -2.515);
  glowSprite(BAR_G, BAR_X - 1.75, 1.9, -2.4, 1.6, '#6a9aff', 0.25);
  // pósteres viejos y un tablero de dardos
  plane(BAR_G, labelTex([{ t: 'LUNES', size: 70, y: 80, c: '#8a9ab8' }, { t: 'OTRA VEZ', size: 54, y: 160, c: '#c8d0e0' }], 256, 220, { bg: '#1a2030' }), 0.55, 0.47, BAR_X - 3.6, 2.6, -2.58);
  { const db = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), stdM('#ffffff', { map: flatTex((g, w, h) => { for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#c8c0a8' : '#2a2a30'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - k * w / 12, 0, 7); g.fill(); } g.fillStyle = '#8a2a2a'; g.beginPath(); g.arc(w / 2, h / 2, 10, 0, 7); g.fill(); }, 128, 128) })); db.position.set(BAR_X + 3.1, 1.75, -2.58); BAR_G.add(db); }
  // LA MESA: tablero gris azulado, patas de metal; latas, papas, celulares encendidos, cartas
  box(BAR_G, stdM('#3a4454', { roughness: 0.5 }), TB_X0, TB_X1, TB_TOP - 0.05, TB_TOP, TB_Z0, TB_Z1);
  box(BAR_G, stdM('#2a323e', { roughness: 0.5 }), TB_X0 + 0.03, TB_X1 - 0.03, TB_TOP - 0.13, TB_TOP - 0.05, TB_Z0 + 0.03, TB_Z1 - 0.03);
  for (const [x, z] of [[TB_X0 + 0.06, TB_Z0 + 0.06], [TB_X1 - 0.06, TB_Z0 + 0.06], [TB_X0 + 0.06, TB_Z1 - 0.06], [TB_X1 - 0.06, TB_Z1 - 0.06]]) box(BAR_G, metalM, x - 0.025, x + 0.025, 0, TB_TOP - 0.13, z - 0.025, z + 0.025);
  for (const [x, z, c] of [[BAR_X - 1.2, -0.78, '#c8ccd4'], [BAR_X - 0.62, -0.84, '#E51C23'], [BAR_X + 0.05, -0.8, '#3a7aff'], [BAR_X + 0.28, -0.72, '#c8ccd4'], [BAR_X - 1.38, -0.66, '#3a7aff']]) cyl(BAR_G, stdM(c, { metalness: 0.7, roughness: 0.3 }), x, TB_TOP, TB_TOP + 0.12, z, 0.033, 0.033, 12);
  { const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), stdM('#c8ccd4', { side: THREE.DoubleSide, metalness: 0.5 })); bowl.position.set(BAR_X - 0.75, TB_TOP + 0.1, -0.55); BAR_G.add(bowl); for (let k = 0; k < 9; k++) { const c = new THREE.Mesh(new THREE.CircleGeometry(0.035, 8), stdM('#e0b050', { side: THREE.DoubleSide })); c.position.set(BAR_X - 0.75 + (k % 3 - 1) * 0.06, TB_TOP + 0.09 + (k % 2) * 0.01, -0.55 + (Math.floor(k / 3) - 1) * 0.06); c.rotation.set(-1.2 + k * 0.3, k, 0); BAR_G.add(c); } }
  for (const [x, z, rot] of [[BAR_X - 1.0, -0.45, 0.4], [BAR_X - 0.15, -0.42, -0.3]]) { const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.15), basic(col('#ffffff'), { map: labelTex([{ t: 'jaja', size: 40, y: 80, c: '#ffffff' }], 96, 192, { bg: '#3a6aff' }) })); ph.rotation.set(-Math.PI / 2, 0, rot); ph.position.set(x, TB_TOP + 0.004, z); BAR_G.add(ph); glowSprite(BAR_G, x, TB_TOP + 0.05, z, 0.35, '#4a7aff', 0.45); }
  for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.09), stdM(k % 2 ? '#F5F0E8' : '#E51C23')); c.rotation.set(-Math.PI / 2, 0, k * 0.7); c.position.set(BAR_X - 0.4 + k * 0.06, TB_TOP + 0.002 + k * 0.0005, -0.32 - (k % 3) * 0.03); BAR_G.add(c); }
  // EL PLANO LUMINOSO del héroe: lienzo cian con su META
  { const [c, g] = canvas(512, 384); PLANB = { c, g, tex: cvTex(c), last: null }; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), new THREE.MeshBasicMaterial({ map: PLANB.tex, toneMapped: false, transparent: true })); m.rotation.set(-Math.PI / 2, 0, 0); m.position.set(TB_X1 - 0.3, TB_TOP + 0.003, TB_ZC - 0.02); BAR_G.add(m); PLANB.m = m; PLANB.glow = glowSprite(BAR_G, TB_X1 - 0.3, TB_TOP + 0.08, TB_ZC, 0.9, '#00E5FF', 0); }
  // taburetes detrás de la mesa, la silla del extremo izquierdo y LA SILLA DEL HÉROE (se desliza hacia atrás)
  for (const [x, z] of MOCK_POS) { cyl(BAR_G, stdM('#20242e', { roughness: 0.6 }), x, HSEAT - 0.05, HSEAT, z, 0.19, 0.19, 18); cyl(BAR_G, metalM, x, 0, HSEAT - 0.05, z, 0.025, 0.025, 8); cyl(BAR_G, metalM, x, 0.2, 0.22, z, 0.16, 0.16, 16); }
  const chair = (grp, x, z, s) => { const m = stdM('#2a2e3a', { roughness: 0.6 }); box(grp, m, x - 0.22, x + 0.22, HSEAT - 0.05, HSEAT, z - 0.22, z + 0.22); box(grp, m, x + s * 0.2 - 0.03, x + s * 0.2 + 0.03, HSEAT, HSEAT + 0.55, z - 0.21, z + 0.21); for (const [dx, dz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) box(grp, metalM, x + dx - 0.018, x + dx + 0.018, 0, HSEAT - 0.05, z + dz - 0.018, z + dz + 0.018); };
  chair(BAR_G, MOCK_END[0] - 0.02, MOCK_END[1], -1);
  CHAIR_H = new THREE.Group(); BAR_G.add(CHAIR_H); chair(CHAIR_H, HX_T + 0.04, TB_ZC, 1);
  // la lámpara colgante fría y LA ALARMA ROJA del techo (gira y ciega a las siluetas cómodas)
  rod(BAR_G, stdM('#08090C'), V3(BAR_X - 0.3, 3.3, TB_ZC), V3(BAR_X - 0.3, 2.35, TB_ZC), 0.01, 4);
  { const sh = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.22, 24, 1, true), stdM('#3a4250', { side: THREE.DoubleSide, metalness: 0.6, roughness: 0.4 })); sh.position.set(BAR_X - 0.3, 2.26, TB_ZC); BAR_G.add(sh); glowSprite(BAR_G, BAR_X - 0.3, 2.16, TB_ZC, 1.0, '#c8dcff', 0.7); }
  ALARM = new THREE.Group(); ALARM.position.set(BAR_X + 0.45, 2.95, TB_ZC - 0.2); BAR_G.add(ALARM);
  { cyl(ALARM, stdM('#1a1c22', { metalness: 0.6 }), 0, 0.2, 0.35, 0, 0.12, 0.12, 16);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: col('#E51C23'), emissive: col('#E51C23'), emissiveIntensity: 0.2, transparent: true, opacity: 0.9, roughness: 0.2 })); dome.rotation.x = Math.PI; dome.position.y = 0.2; ALARM.add(dome); ALARM.userData.dome = dome;
    const rot = new THREE.Group(); rot.position.y = 0.12; ALARM.add(rot); ALARM.userData.rot = rot;
    for (const s of [-1, 1]) { const beam = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4.0, 24, 1, true), new THREE.MeshBasicMaterial({ map: SOFT, color: col('#ff2a2a'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); beam.geometry.translate(0, -2.0, 0); beam.rotation.z = s * 1.15; rot.add(beam); }
    ALARM.userData.glow = glowSprite(BAR_G, BAR_X + 0.45, 3.05, TB_ZC - 0.2, 1.4, '#ff2a2a', 0); }
  // EL BARRO (crece bajo los pies del héroe) y LAS MANOS GRISES con sus «bromitas»
  MUD = new THREE.Mesh(new THREE.CircleGeometry(1, 48), stdM('#ffffff', { map: flatTex((g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, '#1e140c'); gr.addColorStop(0.8, '#2e2014'); gr.addColorStop(1, 'rgba(46,32,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = mulberry32(12); for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(120,90,60,${0.1 + 0.2 * r()})`; g.lineWidth = 2; g.beginPath(); g.ellipse(w / 2 + (r() - 0.5) * w * 0.7, h / 2 + (r() - 0.5) * h * 0.7, 6 + r() * 30, 3 + r() * 12, r() * 3, 0, 7); g.stroke(); } }, 256, 256), transparent: true, roughness: 0.15, metalness: 0.2, depthWrite: false }));
  MUD.rotation.x = -Math.PI / 2; MUD.position.set(HX_T + 0.05, 0.006, TB_ZC + 0.15); MUD.scale.set(0.001, 0.001, 1); MUD.scale.z = 1; MUD.renderOrder = 2; BAR_G.add(MUD);
  const grey = stdM('#6a6e78', { roughness: 0.7 }), greyD = stdM('#4a4e58', { roughness: 0.8 }), mudM = stdM('#2a1c10', { roughness: 0.3, metalness: 0.2 });
  [['«bromitas»', -0.5, 0.42, 0.0], ['«¿tú? jaja»', 0.48, 0.5, 0.25], ['«no te creas tanto»', -0.42, -0.2, 0.55], ['«bájale»', 0.52, -0.12, 0.85], ['«sé realista»', 0.05, 0.62, 1.15]].forEach(([txt, dx, dz, delay], k) => {
    const g = new THREE.Group(); g.position.set(HX_T + 0.05 + dx, 0, TB_ZC + 0.15 + dz); BAR_G.add(g);
    const arm = new THREE.Group(); g.add(arm);
    cyl(arm, grey, 0, 0, 0.62, 0, 0.045, 0.055, 10); cyl(arm, mudM, 0, 0, 0.22, 0, 0.058, 0.062, 10);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.04), grey); palm.position.y = 0.68; arm.add(palm);
    for (let f = 0; f < 4; f++) { const fg = new THREE.Group(); fg.position.set(-0.036 + f * 0.024, 0.74, 0); arm.add(fg); cyl(fg, greyD, 0, 0, 0.08, 0, 0.011, 0.013, 6); fg.rotation.x = 0.5; }
    { const th = new THREE.Group(); th.position.set(0.05, 0.66, 0); arm.add(th); cyl(th, greyD, 0, 0, 0.06, 0, 0.012, 0.014, 6); th.rotation.z = -0.9; }
    arm.rotation.set(dz > 0 ? -0.35 : 0.35, 0, dx > 0 ? 0.42 : -0.42);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.17), new THREE.MeshBasicMaterial({ map: serifTex(txt, 640, 176, '#F5F0E8', '#08090C'), toneMapped: false, transparent: true, depthWrite: false })); lab.renderOrder = 6; BAR_G.add(lab);
    HANDS.push({ g, arm, lab, delay, dx, dz, k });
  });
}
const barKey = new THREE.SpotLight(col('#9ab8ff'), 0, 10, 0.7, 0.6, 1.2); barKey.position.set(BAR_X - 0.3, 2.2, TB_ZC); barKey.target.position.set(BAR_X - 0.3, 0, TB_ZC); BAR_G.add(barKey, barKey.target);
const barRed = new THREE.SpotLight(col('#ff1a1a'), 0, 9, 0.45, 0.5, 1.0); barRed.position.set(BAR_X + 0.45, 3.0, TB_ZC - 0.2); BAR_G.add(barRed, barRed.target);
const barFill = plight(BAR_G, '#4a6aff', 0, 9, BAR_X + 0.6, 2.4, 1.6), barWin = plight(BAR_G, '#4a7aff', 0, 6, BAR_X + 1.9, 1.8, -2.0), barTv = plight(BAR_G, '#6a9aff', 0, 4, BAR_X - 1.75, 1.8, -2.1), barDoor = plight(BAR_G, '#7ff6ff', 0, 7, DOOR_X - 0.3, 1.4, 0), barPlan = plight(BAR_G, '#00E5FF', 0, 2.5, TB_X1 - 0.3, TB_TOP + 0.3, TB_ZC), barMud = plight(BAR_G, '#c8a070', 0, 3, HX_T, 0.6, 0.6);

// ---- la mesa nueva: cian y oro, libros, planos, el rincón de pesas y los constructores luminosos
const NEW_G = new THREE.Group(); scene.add(NEW_G);
const NT_X0 = NEW_X - 1.0, NT_X1 = NEW_X + 1.4, NT_TOP = 0.76, HX_N = NT_X0 - 0.4;
const BUILD_POS = [[NEW_X - 0.15, -1.25], [NEW_X + 0.75, -1.25]], GYM_P = [NEW_X + 2.75, -1.15];
let NPLAN = null, WBOARD = null; const NLAMPS = [];
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(18, 10), stdM('#ffffff', { map: tiled(T_WOOD, 7, 4), color: col('#a8865c'), roughness: 0.5 })); fl.rotation.x = -Math.PI / 2; fl.position.set(NEW_X, 0, -1); NEW_G.add(fl);
  const wallM = stdM('#ffffff', { map: tiled(T_WALL, 6, 2), color: col('#e8e0d0') });
  box(NEW_G, wallM, NEW_X - 6, NEW_X - 1.1, 0, 3.6, -2.8, -2.6); box(NEW_G, wallM, NEW_X + 1.9, NEW_X + 6, 0, 3.6, -2.8, -2.6); box(NEW_G, wallM, NEW_X - 1.1, NEW_X + 1.9, 0, 0.7, -2.8, -2.6); box(NEW_G, wallM, NEW_X - 1.1, NEW_X + 1.9, 3.0, 3.6, -2.8, -2.6);
  box(NEW_G, stdM('#2a2018'), NEW_X - 6, NEW_X + 6, 3.6, 3.7, -2.8, 2);
  // el ventanal del amanecer: cielo cian que se vuelve ámbar, la ciudad que despierta
  const dawn = flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3ad8f0'); gr.addColorStop(0.5, '#bff4ff'); gr.addColorStop(0.78, '#ffd890'); gr.addColorStop(1, '#ff9a4a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff4d0'; g.beginPath(); g.arc(w * 0.62, h * 0.8, 46, 0, 7); g.fill(); const r = mulberry32(14); for (let k = 0; k < 16; k++) { const x = k * w / 16, hh = h * (0.12 + r() * 0.25); g.fillStyle = `rgba(40,60,90,${0.55 + 0.2 * r()})`; g.fillRect(x, h - hh, w / 16 - 3, hh); } }, 512, 384);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.3), basic(col('#ffffff'), { map: dawn })); win.position.set(NEW_X + 0.4, 1.85, -2.72); NEW_G.add(win);
  const wf = stdM('#c8a060', { metalness: 0.7, roughness: 0.3 }); for (const x of [-1.1, -0.1, 0.9, 1.9]) box(NEW_G, wf, NEW_X + x - 0.04, NEW_X + x + 0.04, 0.7, 3.0, -2.72, -2.62); for (const y of [0.7, 1.85, 3.0]) box(NEW_G, wf, NEW_X - 1.14, NEW_X + 1.94, y - 0.04, y + 0.04, -2.72, -2.6);
  glowSprite(NEW_G, NEW_X + 0.4, 1.8, -2.4, 4.0, '#bff4ff', 0.35);
  // librero alto lleno a la izquierda
  for (let s = 0; s < 6; s++) { box(NEW_G, darkWood, NEW_X - 4.6, NEW_X - 2.0, 0.2 + s * 0.5, 0.24 + s * 0.5, -2.6, -2.25); const r = mulberry32(s + 40); let x = NEW_X - 4.55; while (x < NEW_X - 2.1) { const w = 0.04 + r() * 0.05, h = 0.28 + r() * 0.14; box(NEW_G, stdM(['#00b8d0', '#FFB703', '#F5F0E8', '#E51C23', '#1a3a5a', '#c8a060'][Math.floor(r() * 6)]), x, x + w, 0.24 + s * 0.5, 0.24 + s * 0.5 + h, -2.55, -2.3); x += w + 0.008; } }
  for (const x of [NEW_X - 4.62, NEW_X - 1.98]) box(NEW_G, darkWood, x - 0.03, x + 0.03, 0, 3.2, -2.6, -2.25);
  // la pizarra de planes y el letrero de neón
  { const [c, g] = canvas(1024, 640); WBOARD = { c, g, tex: cvTex(c), last: null }; box(NEW_G, stdM('#c8ccd4', { metalness: 0.6 }), NEW_X + 2.15, NEW_X + 3.95, 1.05, 2.35, -2.6, -2.56); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.2), stdM('#ffffff', { map: WBOARD.tex, roughness: 0.5, emissive: col('#ffffff'), emissiveMap: WBOARD.tex, emissiveIntensity: 0.25 })); m.position.set(NEW_X + 3.05, 1.7, -2.555); NEW_G.add(m); }
  neonSign(NEW_G, 'SUBE EL ESTÁNDAR', NEW_X - 3.3, 3.25, -2.56, 2.4, 0.38, '#00E5FF', 120);
  // la mesa nueva: madera clara con filo de oro
  box(NEW_G, stdM('#d8b888', { roughness: 0.45 }), NT_X0, NT_X1, NT_TOP - 0.05, NT_TOP, -0.95, -0.15);
  box(NEW_G, goldM, NT_X0 - 0.01, NT_X1 + 0.01, NT_TOP - 0.065, NT_TOP - 0.045, -0.96, -0.14);
  for (const [x, z] of [[NT_X0 + 0.07, -0.88], [NT_X1 - 0.07, -0.88], [NT_X0 + 0.07, -0.22], [NT_X1 - 0.07, -0.22]]) box(NEW_G, stdM('#2a2018'), x - 0.03, x + 0.03, 0, NT_TOP - 0.05, z - 0.03, z + 0.03);
  // pilas de libros, el plano cian, laptop, maqueta del proyecto, taza
  for (const [x, z, n] of [[NEW_X - 0.55, -0.78, 4], [NEW_X + 1.15, -0.7, 3], [NEW_X + 0.35, -0.86, 2]]) { const r = mulberry32(Math.round(x * 10)); for (let k = 0; k < n; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.17), stdM(['#00b8d0', '#FFB703', '#E51C23', '#F5F0E8', '#1a3a5a'][(k + n) % 5])); b.position.set(x + (r() - 0.5) * 0.03, NT_TOP + 0.023 + k * 0.046, z); b.rotation.y = (r() - 0.5) * 0.4; NEW_G.add(b); } }
  { const open = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22), stdM('#ffffff', { map: flatTex((g, w, h) => { g.fillStyle = '#f8f2e4'; g.fillRect(0, 0, w, h); g.fillStyle = '#b0a890'; g.fillRect(w / 2 - 2, 0, 4, h); for (let k = 0; k < 9; k++) { g.fillStyle = '#8a8a8a'; g.fillRect(14, 16 + k * 14, w / 2 - 30, 4); g.fillRect(w / 2 + 14, 16 + k * 14, w / 2 - 30, 4); } }, 256, 160) })); open.rotation.x = -Math.PI / 2; open.position.set(NEW_X - 0.15, NT_TOP + 0.004, -0.42); NEW_G.add(open); }
  { const [c, g] = canvas(512, 384); NPLAN = { c, g, tex: cvTex(c) }; g.fillStyle = '#062a3a'; g.fillRect(0, 0, 512, 384); g.strokeStyle = '#00E5FF'; g.lineWidth = 3; for (let x = 0; x < 512; x += 32) { g.globalAlpha = 0.25; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 384); g.stroke(); } for (let y = 0; y < 384; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); } g.globalAlpha = 1; g.lineWidth = 6; g.strokeRect(80, 90, 200, 180); g.strokeRect(280, 150, 140, 120); g.beginPath(); g.moveTo(80, 90); g.lineTo(180, 30); g.lineTo(280, 90); g.stroke(); g.fillStyle = '#FFB703'; g.font = `900 44px ${W_FONT}`; g.textAlign = 'center'; g.fillText('PROYECTO', 256, 340); NPLAN.tex.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.4), new THREE.MeshBasicMaterial({ map: NPLAN.tex, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.set(NEW_X + 0.55, NT_TOP + 0.004, -0.45); NEW_G.add(m); glowSprite(NEW_G, NEW_X + 0.55, NT_TOP + 0.08, -0.45, 1.0, '#00E5FF', 0.4); }
  { box(NEW_G, stdM('#c8ccd4', { metalness: 0.7, roughness: 0.3 }), NEW_X + 0.95, NEW_X + 1.3, NT_TOP, NT_TOP + 0.015, -0.48, -0.25); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'CAPÍTULO 7', size: 50, y: 60, c: '#08090C' }, { t: '▮▮▮▮▮▮▯▯', size: 50, y: 140, c: '#00a8c0' }], 320, 200, { bg: '#F5F0E8' }), toneMapped: false })); scr.position.set(NEW_X + 1.125, NT_TOP + 0.13, -0.5); scr.rotation.x = -0.25; NEW_G.add(scr); }
  for (const [x, z, s] of [[NEW_X + 0.2, -0.75, 0.12], [NEW_X + 0.32, -0.72, 0.2], [NEW_X + 0.12, -0.66, 0.08]]) box(NEW_G, stdM('#F5F0E8', { emissive: col('#00E5FF'), emissiveIntensity: 0.15 }), x - 0.04, x + 0.04, NT_TOP, NT_TOP + s, z - 0.04, z + 0.04);
  cyl(NEW_G, stdM('#08090C'), NEW_X - 0.3, NT_TOP, NT_TOP + 0.1, -0.3, 0.04, 0.04, 14);
  // taburetes de los constructores
  for (const [x, z] of BUILD_POS) { cyl(NEW_G, stdM('#2a2018', { roughness: 0.6 }), x, 0.45, 0.5, z, 0.19, 0.19, 18); cyl(NEW_G, goldM, x, 0, 0.45, z, 0.025, 0.025, 8); }
  // el rincón de pesas: rack, mancuernas y banco
  box(NEW_G, stdM('#1a1c22', { metalness: 0.6 }), NEW_X + 2.0, NEW_X + 2.06, 0, 2.1, -2.3, -2.24); box(NEW_G, stdM('#1a1c22', { metalness: 0.6 }), NEW_X + 3.7, NEW_X + 3.76, 0, 2.1, -2.3, -2.24);
  cyl(NEW_G, metalM, NEW_X + 2.03, 1.6, 1.6, -2.15, 0.02, 0.02, 8); { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.9, 8), metalM); bar.rotation.z = Math.PI / 2; bar.position.set(NEW_X + 2.88, 1.6, -2.15); NEW_G.add(bar); for (const s of [-1, 1]) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 24), stdM('#E51C23', { roughness: 0.5 })); pl.rotation.z = Math.PI / 2; pl.position.set(NEW_X + 2.88 + s * 0.7, 1.6, -2.15); NEW_G.add(pl); } }
  for (let k = 0; k < 5; k++) { const x = NEW_X + 2.2 + k * 0.32; box(NEW_G, stdM('#2a2c32'), x - 0.1, x + 0.1, 0.35, 0.39, -2.2, -1.95); for (const s of [-1, 1]) cyl(NEW_G, stdM(k % 2 ? '#00b8d0' : '#2a2c32'), x + s * 0.07, 0.39, 0.47, -2.07, 0.035, 0.035, 10); }
  box(NEW_G, stdM('#08090C', { roughness: 0.5 }), NEW_X + 3.1, NEW_X + 4.1, 0.38, 0.45, -0.75, -0.45); for (const x of [3.2, 4.0]) box(NEW_G, metalM, NEW_X + x - 0.02, NEW_X + x + 0.02, 0, 0.38, -0.65, -0.55);
  // plantas y lámparas colgantes cálidas
  for (const [x, z, h] of [[NEW_X - 1.6, -2.2, 1.3], [NEW_X + 4.6, -2.2, 1.6]]) { cyl(NEW_G, stdM('#c8a060'), x, 0, 0.42, z, 0.18, 0.22, 14); for (let k = 0; k < 9; k++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.06, h * 0.7, 4), stdM('#2a7a4a', { roughness: 0.8 })); l.geometry.translate(0, h * 0.35, 0); l.position.set(x, 0.42, z); l.rotation.set(0.55 * Math.sin(k * 0.8), k * 0.8, 0.55 * Math.cos(k * 0.8)); NEW_G.add(l); } }
  for (const x of [NEW_X - 0.4, NEW_X + 0.9]) { rod(NEW_G, stdM('#08090C'), V3(x, 3.6, -0.55), V3(x, 2.25, -0.55), 0.01, 4); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.2, 20, 1, true), stdM('#FFB703', { side: THREE.DoubleSide, metalness: 0.7, roughness: 0.3 })); sh.position.set(x, 2.16, -0.55); NEW_G.add(sh); NLAMPS.push(glowSprite(NEW_G, x, 2.06, -0.55, 0.9, '#ffd890', 0.8)); }
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.4), stdM('#ffffff', { map: flatTex((g, w, h) => { g.fillStyle = '#0a4a5a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#FFB703'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); g.strokeStyle = '#00E5FF'; g.lineWidth = 4; g.strokeRect(34, 34, w - 68, h - 68); }, 512, 300), roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(NEW_X + 0.2, 0.004, -0.4); NEW_G.add(rug);
}
const nwKey = new THREE.SpotLight(col('#ffe0b0'), 0, 12, 0.8, 0.6, 1.1); nwKey.position.set(NEW_X, 3.5, 1.6); nwKey.target.position.set(NEW_X, 0.8, -0.8); NEW_G.add(nwKey, nwKey.target);
const nwWin = plight(NEW_G, '#9ff0ff', 0, 9, NEW_X + 0.4, 2.0, -1.8), nwGold = plight(NEW_G, '#ffc860', 0, 8, NEW_X + 0.3, 2.1, -0.4), nwPlan = plight(NEW_G, '#00E5FF', 0, 2.5, NEW_X + 0.55, NT_TOP + 0.4, -0.45);

// ---- la escalera dorada solitaria: escalones de oro con filo luminoso sobre el vacío del amanecer; abajo, la plaza gris del PROMEDIO
const STAIR_G = new THREE.Group(); scene.add(STAIR_G);
const ST_RUN = 0.36, ST_RISE = 0.18, ST_N = 18, ST_X0 = STAIR_X + 0.5;
function stairY(x) { if (x < ST_X0) return 0; const k = Math.floor((x - ST_X0) / ST_RUN) + 1; return Math.min(ST_N, k) * ST_RISE; }
const ST_EDGES = [];
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), stdM('#ffffff', { map: tiled(T_STONE, 14, 7), color: col('#5a5e66'), roughness: 0.6 })); fl.rotation.x = -Math.PI / 2; fl.position.set(STAIR_X - 6, 0, -8); STAIR_G.add(fl);
  const gm = stdM('#ffffff', { map: T_GOLD, metalness: 0.75, roughness: 0.3, emissive: col('#6a4400'), emissiveIntensity: 0.35 });
  for (let k = 0; k < ST_N; k++) {
    const x0 = ST_X0 + k * ST_RUN, top = (k + 1) * ST_RISE;
    box(STAIR_G, gm, x0, k === ST_N - 1 ? x0 + 3.0 : x0 + ST_RUN, top - 0.08, top, -1.0, 0.45);
    box(STAIR_G, stdM('#3a2a10', { metalness: 0.5, roughness: 0.5 }), x0 + 0.02, x0 + ST_RUN, top - 0.18, top - 0.08, -0.98, 0.43);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 1.45), basic(col('#fff0b0'))); edge.position.set(x0 + 0.012, top + 0.004, -0.275); STAIR_G.add(edge); ST_EDGES.push(edge);
    glowSprite(STAIR_G, x0 + 0.02, top + 0.02, 0.47, 0.45, '#FFB703', 0.3);
  }
  // la viga diagonal de oro que sostiene la escalera y los postes del pasamanos
  { const L = Math.hypot(ST_N * ST_RUN, ST_N * ST_RISE), ang = Math.atan2(ST_RISE, ST_RUN); for (const z of [-1.0, 0.45]) { const b = new THREE.Mesh(new THREE.BoxGeometry(L, 0.14, 0.06), gm); b.position.set(ST_X0 + ST_N * ST_RUN / 2, ST_N * ST_RISE / 2 - 0.12, z); b.rotation.z = ang; STAIR_G.add(b); } }
  for (let k = 0; k < ST_N; k += 3) { const x = ST_X0 + k * ST_RUN + 0.18, y = (k + 1) * ST_RISE; rod(STAIR_G, gm, V3(x, y, -1.0), V3(x, y + 0.95, -1.0), 0.015, 6); }
  { const L = Math.hypot(ST_N * ST_RUN, ST_N * ST_RISE), ang = Math.atan2(ST_RISE, ST_RUN); const rl = new THREE.Mesh(new THREE.BoxGeometry(L, 0.03, 0.03), gm); rl.position.set(ST_X0 + ST_N * ST_RUN / 2 + 0.18, ST_N * ST_RISE / 2 + 0.95 + ST_RISE, -1.0); rl.rotation.z = ang; STAIR_G.add(rl); }
  // la luz de arriba: el sol que asoma al final de la escalera
  glowSprite(STAIR_G, ST_X0 + ST_N * ST_RUN + 2.5, ST_N * ST_RISE + 1.6, -2.5, 8.0, '#ffd890', 0.55); glowSprite(STAIR_G, ST_X0 + ST_N * ST_RUN + 2.5, ST_N * ST_RISE + 1.6, -2.4, 3.0, '#fff4d0', 0.8);
  // la plaza gris del promedio: el letrero, farolas apagadas y bloques grises
  neonSign(STAIR_G, 'PROMEDIO', STAIR_X - 7.0, 2.6, -6.2, 3.0, 0.75, '#c8ccd8', 150);
  for (const [x, z, w, h] of [[STAIR_X - 12, -9, 3, 5], [STAIR_X - 8.5, -10, 2.5, 7], [STAIR_X - 4.5, -9.5, 3.2, 4], [STAIR_X - 15, -8, 2, 3.5]]) box(STAIR_G, stdM('#8a8e98', { roughness: 0.9 }), x, x + w, 0, h, z - 1, z);
  for (const x of [STAIR_X - 10, STAIR_X - 4]) { cyl(STAIR_G, metalM, x, 0, 3.2, -5.2, 0.05, 0.06, 8); }
  skyline(STAIR_G, STAIR_X - 40, STAIR_X + 40, -60, 51, 6, 16, 0.1);
}
const stPlaza = plight(STAIR_G, '#c8ccd8', 0, 16, STAIR_X - 6, 4.5, -2.5), stKey = plight(STAIR_G, '#ffe0a0', 0, 12, ST_X0 + 2, 4.2, 2.4), stSun = plight(STAIR_G, '#ffd070', 0, 16, ST_X0 + ST_N * ST_RUN + 1.5, ST_N * ST_RISE + 2, -1), stCyan = plight(STAIR_G, '#5ae8ff', 0, 14, ST_X0 - 2, 3.5, 1.5);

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

const T = { END: 67.5, FIVE: 20.08, EXACTO: 30.92, DROP: 32.09, TABLE2: 34.85, NEW: 48.2, STAIRS: 58.2 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['table', 0], ['five', 'FIVE'], ['exacto', 'EXACTO'], ['cage', 'DROP'], ['table2', 'TABLE2'], ['newt', 'NEW'], ['stairs', 'STAIRS']];
function setAt(t) { let s = 'table'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { five: 1, exacto: 1, cage: 1 };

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
  // T6 E09: el plano sobre la mesa, el barro, sentado sereno, la mano en la mesa nueva, mirando hacia arriba a los grandes
  planDown: { lean: 30, head: 22, ua_l: 60, fa_l: 20, ua_r: 66, fa_r: 16, th_l: -8, sh_l: 0, th_r: 10, sh_r: -4 },
  planHold: { lean: 6, head: 16, ua_l: 52, fa_l: 50, ua_r: 58, fa_r: 46, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  mudBrace: { lean: 6, head: 8, ua_l: 30, fa_l: 40, ua_r: -24, fa_r: 36, th_l: -16, sh_l: -10, th_r: 16, sh_r: -12 },
  sitCalm: { lean: 4, head: 2, ua_l: 34, fa_l: 74, ua_r: 30, fa_r: 80, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitPoint: { lean: -8, head: -12, ua_l: 30, fa_l: 110, ua_r: 96, fa_r: 6, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  cover2: { lean: -10, head: -14, ua_l: 130, fa_l: 100, ua_r: 124, fa_r: 106, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  handTable: { lean: 18, head: 4, ua_l: 10, fa_l: 20, ua_r: 60, fa_r: 10, th_l: -8, sh_l: 0, th_r: 10, sh_r: -4 },
  lookUpS: { lean: -6, head: -26, ua_l: 14, fa_l: 20, ua_r: 60, fa_r: 10, th_l: -6, sh_l: 0, th_r: 8, sh_r: 0 },
  readSit: { lean: 18, head: 22, ua_l: 50, fa_l: 66, ua_r: 46, fa_r: 70, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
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
// ------------------------------------------------------------------ coreografía del héroe (T6 E09): apoya su plano luminoso en la mesa nocturna mientras los demás se ríen; se ilumina en oro, la alarma roja
// ciega a los cómodos, las manos grises del barro intentan jalarlo; de vuelta en la mesa: los chismes, se vuelve gris, se sacude; empuja la silla, se levanta con venas kintsugi y sale
// de perfil por la puerta hacia la luz; la mano en la mesa nueva; sube de perfil la escalera dorada
const EX = { plan: null }, CL = { plan: null };
const EXIT_Z = 0.0, EXIT_STRIDE = 0.7, CLIMB_X0 = ST_X0 - ST_RUN / 2;
const PLAN_DOWN = 0.55, PLAN_ON = 1.0;
const RISE0 = () => EV.chair + 0.1, RISE1 = () => EV.steps.exit[0] - 0.05;
let EX_END = 0, CL_END = 0;
function buildPlans() {
  EX.plan = walkPlan(EV.steps.exit, HX_T, EXIT_STRIDE, () => 0, true);
  EX_END = EV.steps.exit[0] + EV.steps.exit[1] * (EV.steps.exit[2] + 0.8);
  CL.plan = walkPlan(EV.steps.climb, CLIMB_X0, ST_RUN, stairY, true);
  CL_END = EV.steps.climb[0] + EV.steps.climb[1] * (EV.steps.climb[2] + 0.8);
}
// brillo dorado: al decidir mejorar; apagado en la mesa de los chismes; las venas kintsugi al levantarse; entero en la mesa nueva y en la escalera
function kin(t) {
  if (t < T.FIVE) return 0.65 * smooth(prog(t, EV.mejorar - 0.2, EV.mejorar + 0.6));
  if (t >= T.TABLE2 && t < T.NEW) return 0.15 * smooth(prog(t, EV.simplemente - 0.3, EV.simplemente)) + 0.55 * smooth(prog(t, RISE0(), RISE1()));
  if (t >= T.NEW && t < T.STAIRS) return 0.55 + 0.2 * smooth(prog(t, EV.estandar - 0.2, EV.estandar + 0.4));
  if (t >= T.STAIRS) return 0.6 + 0.4 * smooth(prog(t, EV.arriba - 0.3, EV.arriba + 0.6));
  return 0;
}
const greyAt = (t) => (t >= T.TABLE2 && t < T.NEW ? smooth(prog(t, EV.convertir - 0.2, EV.anos + 0.3)) * (1 - smooth(prog(t, EV.odies - 0.35, EV.odies + 0.1))) : 0);
const crackAt = (t) => (t >= T.TABLE2 && t < T.NEW ? smooth(prog(t, RISE0(), RISE1() + 0.3)) : t >= T.NEW ? 1 : 0);
// las dos manos sobre el plano (x hacia la mesa)
const planHand = (side) => V3(TB_X1 - (side === 'r' ? 0.1 : 0.16), TB_TOP + 0.02, TB_ZC);
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0, grey: 0, db: 0 });
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'table') {
    // de pie al final de la mesa (mirando a la izquierda): baja su plano luminoso y lo aplana con las dos manos; se ríen; se endereza, brilla en oro; la alarma; el barro y las manos grises
    x = HX_T; z = TB_ZC; r.fs = -1;
    const down = smooth(prog(t, PLAN_DOWN, PLAN_ON)) * (1 - smooth(prog(t, EV.demonios - 0.3, EV.demonios + 0.2)));
    p = mix(breathe(PS.planHold, t, 0.4), breathe(PS.planDown, t, 0.3), down);
    if (down > 0.02) for (const s of ['r', 'l']) r.ikW.push({ side: s, amt: down, w: planHand(s) });
    if (t >= EV.rien - 0.1) p.head = lerp(p.head, -6, smooth(prog(t, EV.rien - 0.1, EV.rien + 0.2)) * down);
    if (t >= EV.demonios - 0.3) p = mix(p, breathe(PS.stand, t, 0.4), smooth(prog(t, EV.demonios - 0.3, EV.demonios + 0.2)));
    if (t >= EV.escucha - 0.2) p = mix(p, breathe(PS.power, t, 0.4), smooth(prog(t, EV.escucha - 0.2, EV.escucha + 0.3)));
    const mud = smooth(prog(t, EV.barro - 0.1, EV.barro + 0.6));
    if (mud > 0) { const q = breathe(PS.mudBrace, t, 0.6); q.lean += 3 * Math.sin(t * 6); q.ua_r += 10 * Math.sin(t * 5); p = mix(p, q, mud); }
    y = supportDepth(p) + 0.02 - 0.05 * mud; plant(x, -0.05 * mud, z, -0.1, 0.1);
    r.mood = t >= EV.barro ? 'fierce' : t >= EV.mejorar ? 'proud' : t >= EV.escucha ? 'serene' : t >= EV.demonios ? 'grumpy' : t >= EV.rien ? 'hurt' : 'excited';
  } else if (set === 'table2') {
    // sentado al final de la mesa de los chismes: escucha; se vuelve gris («en dos años»); se sacude; empuja la silla hacia atrás, se levanta sereno con venas de oro y sale de perfil
    const r0 = RISE0(), r1 = RISE1();
    if (t < r0) {
      x = HX_T; y = HSEAT + 0.04; z = TB_ZC; r.fs = -1; r.pull = 0.03;
      r.legW.push({ side: 'r', amt: 1, w: V3(x - 0.55, 0, z) }, { side: 'l', amt: 1, w: V3(x - 0.48, 0, z) });
      p = breathe(PS.sitTable, t, 0.4);
      const g = greyAt(t); if (g > 0) p = mix(p, breathe(PS.sitDroop, t, 0.3), g);
      if (t >= EV.odies - 0.35) p = mix(p, breathe(PS.sitCalm, t, 0.3), smooth(prog(t, EV.odies - 0.35, EV.odies + 0.1)));
      r.mood = t >= EV.odies ? 'serene' : g > 0.5 ? 'numb' : t >= EV.chismes ? 'grumpy' : 'calm';
    } else if (t < r1) {
      // se levanta (la silla ya va hacia atrás) y da un paso hacia la cámara para salir de perfil
      const u = smooth(prog(t, r0, r1)); x = HX_T; z = lerp(TB_ZC, EXIT_Z, smooth(prog(t, r0 + 0.2, r1))); r.fs = u > 0.55 ? 1 : -1;
      p = mix(PS.sitCalm, PS.tallWalk, u); p.lean = lerp(4, 18, Math.sin(Math.PI * u)); y = lerp(HSEAT + 0.04, supportDepth(PS.tallWalk) + 0.02, u);
      r.legW.push({ side: 'r', amt: 1, w: V3(lerp(x - 0.55, x + 0.07, u), 0, z) }, { side: 'l', amt: 1, w: V3(lerp(x - 0.48, x - 0.1, u), 0, z) });
      r.pull = lerp(0.03, 0.05, u); r.mood = 'serene';
    } else {
      const o = walkActor(r, EX.plan, t, PS.tallWalk, EXIT_Z); x = o.x; y = o.y; p = o.p; z = EXIT_Z; r.fs = 1; r.mood = 'serene';
    }
    r.grey = greyAt(t);
  } else if (set === 'newt') {
    // la mano baja y se apoya en la mesa nueva (primerísimo plano); escucha a los constructores; «el más pequeño del cuarto»: los mira hacia arriba
    x = HX_N; z = -0.55; r.fs = 1;
    const land = smooth(prog(t, T.NEW, EV.hand));
    p = breathe(PS.handTable, t, 0.3);
    r.ikW.push({ side: 'r', amt: 1, w: V3(lerp(NT_X0 + 0.02, NT_X0 + 0.14, land), lerp(NT_TOP + 0.28, NT_TOP + 0.02, land), -0.5) });
    if (t >= EV.pequeno - 0.9) p = mix(p, breathe(PS.lookUpS, t, 0.3), smooth(prog(t, EV.pequeno - 0.9, EV.pequeno - 0.4)) * (1 - smooth(prog(t, EV.cuarto + 0.3, EV.cuarto + 0.7))));
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.1, 0.1);
    r.mood = t >= EV.pequeno - 0.5 && t < EV.cuarto + 0.5 ? 'unsure' : t >= EV.estandar ? 'proud' : 'serene';
  } else if (set === 'stairs') {
    // sube de perfil la escalera dorada, solo, sin prisa; arriba, el puño
    z = -0.25; r.pull = 0.1;
    if (t < EV.steps.climb[0] - 0.1) { x = CLIMB_X0 - 0.05; p = breathe(PS.stand, t, 0.4); y = supportDepth(p) + 0.02; plant(x, 0, z, -0.06, 0.07); r.mood = 'serene'; }
    else {
      const o = walkActor(r, CL.plan, t, PS.climbW, z); x = o.x; y = o.y; p = o.p; p.lean = 12;
      if (t >= CL_END - 0.2) { const u = smooth(prog(t, CL_END - 0.2, CL_END + 0.3)); p = mix(p, breathe(PS.power, t, 0.5), u); }
      if (t >= EV.sigueme - 0.2) p = mix(p, breathe(PS.fistUp, t, 0.4), smooth(prog(t, EV.sigueme - 0.2, EV.sigueme + 0.2)));
      r.mood = t >= EV.sigueme ? 'excited' : t >= CL_END ? 'proud' : 'fierce';
    }
  } else { x = 0; y = 1; r.alpha = 0; p = PS.stand; }
  if (!FLAT[set]) { const g = kin(t); r.spark = g; r.gold = 0.12 * g; r.cracks = crackAt(t); }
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
MOOD.blind = { closed: true, open: 0.5, brow: 1.2, smile: -0.4 };

// ------------------------------------------------------------------ pantallas y pizarras: el plano luminoso de la META, la pizarra de planes de la mesa nueva
function drawPlan(t) {
  const on = smooth(prog(t, PLAN_DOWN, PLAN_ON + 0.2)), key = Math.round(on * 10) + ':' + (t >= EV.meta - 0.05 ? 1 : 0);
  if (PLANB.last === key) return; PLANB.last = key;
  const g = PLANB.g, w = PLANB.c.width, h = PLANB.c.height;
  g.clearRect(0, 0, w, h); g.fillStyle = `rgba(4,30,44,${0.6 + 0.35 * on})`; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#00E5FF'; g.globalAlpha = 0.25 * on + 0.1; g.lineWidth = 2; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.globalAlpha = 0.4 + 0.6 * on; g.lineWidth = 7; g.strokeRect(60, 70, 170, 150); g.beginPath(); g.moveTo(60, 70); g.lineTo(145, 20); g.lineTo(230, 70); g.stroke(); g.strokeRect(250, 130, 190, 90);
  g.beginPath(); g.moveTo(60, 270); g.lineTo(200, 250); g.lineTo(330, 300); g.lineTo(450, 260); g.stroke();
  if (t >= EV.meta - 0.05) { g.fillStyle = '#FFB703'; g.font = `900 64px ${W_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MI META', w / 2, 340); }
  g.globalAlpha = 1; PLANB.tex.needsUpdate = true;
}
function drawWhiteboard(t) {
  const n = t >= EV.estandar ? 3 : t >= EV.proyectos ? 2 : 1; if (WBOARD.last === n) return; WBOARD.last = n;
  const g = WBOARD.g, w = WBOARD.c.width, h = WBOARD.c.height;
  g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, w, h); g.fillStyle = '#08090C'; g.font = `900 64px ${W_FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('PLAN · 2 AÑOS', 40, 60);
  g.strokeStyle = '#00a8c0'; g.lineWidth = 10; g.beginPath(); g.moveTo(60, 560); g.lineTo(300, 460); g.lineTo(520, 400); g.lineTo(760, 250); g.lineTo(960, 130); g.stroke();
  for (const [x, y, txt] of [[300, 460, 'LEER'], [520, 400, 'CREAR'], [760, 250, 'ENTRENAR']].slice(0, n)) { g.fillStyle = '#FFB703'; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); g.fillStyle = '#08090C'; g.font = `800 44px ${W_FONT}`; g.fillText(txt, x - 40, y + 60); }
  WBOARD.tex.needsUpdate = true;
}

// ------------------------------------------------------------------ el mundo de cada decorado
function updateWorld(t, set) {
  const bar = set === 'table' || set === 'table2';
  BAR_G.visible = bar; NEW_G.visible = set === 'newt'; STAIR_G.visible = set === 'stairs';
  if (bar) {
    drawPlan(set === 'table2' ? 99 : t); PLANB.glow.material.opacity = (set === 'table2' ? 0.25 : 0.55 * smooth(prog(t, PLAN_DOWN, PLAN_ON))) + 0.05 * Math.sin(t * 4);
    // la alarma roja: gira y lanza sus haces sobre la mesa
    const al = set === 'table' ? win(t, EV.prendes - 0.05, EV.sales - 0.2, 0.15) : 0;
    ALARM.userData.rot.rotation.y = t * 7.5; ALARM.userData.rot.children.forEach((b) => { b.material.opacity = 0.22 * al; });
    ALARM.userData.dome.material.emissiveIntensity = 0.2 + 2.5 * al * (0.6 + 0.4 * Math.sin(t * 15)); ALARM.userData.glow.material.opacity = 0.75 * al;
    // el barro crece bajo el héroe y las manos grises salen una a una con sus «bromitas»
    const mud = set === 'table' ? smooth(prog(t, EV.barro - 0.15, EV.barro + 0.7)) : 0;
    MUD.visible = mud > 0.01; MUD.scale.set(0.05 + 1.05 * mud, 0.05 + 0.8 * mud, 1);
    HANDS.forEach((Hd) => {
      const tA = EV.barro + 0.25 + Hd.delay, tL = EV.bromitas - 0.4 + 0.12 * Hd.k, u = set === 'table' ? easeOut(prog(t, tA, tA + 0.5)) : 0;
      Hd.g.visible = u > 0.01; Hd.g.position.y = -0.78 + 0.62 * u + 0.03 * Math.sin(t * 3 + Hd.k);
      Hd.arm.rotation.y = 0.2 * Math.sin(t * 2.2 + Hd.k); Hd.arm.children.forEach((c, i) => { if (i >= 3 && i < 7) c.rotation.x = 0.5 + 0.5 * Math.sin(t * 6 + Hd.k + i); });
      const lu = set === 'table' ? easeOut(prog(t, tL, tL + 0.2)) : 0; Hd.lab.visible = lu > 0.01 && u > 0.5;
      const tip = V3(0, 0.82, 0); Hd.arm.updateMatrixWorld(true); tip.applyMatrix4(Hd.arm.matrixWorld);
      const LP = [[-0.62, 1.05], [0.6, 0.85], [-0.64, 0.6], [0.62, 0.38], [0.58, 1.32]][Hd.k]; Hd.lab.position.set(HX_T + LP[0], LP[1] + 0.02 * Math.sin(t * 2 + Hd.k), TB_ZC + 0.55); Hd.lab.scale.setScalar(0.6 + 0.4 * lu); Hd.lab.rotation.z = (Hd.k % 2 ? 0.08 : -0.06);
    });
    // la silla del héroe se desliza hacia atrás (sin pelear) y la puerta queda abierta a la luz
    CHAIR_H.position.x = set === 'table2' ? 0.5 * easeOut(prog(t, EV.chair, EV.chair + 0.5)) : 0; CHAIR_H.visible = set === 'table2';
    DOORL.rotation.y = set === 'table2' ? lerp(-1.45, -0.2, smooth(prog(t, EX_END - 0.05, EX_END + 0.35))) : -1.45;
  }
  if (NEW_G.visible) { drawWhiteboard(t); NLAMPS.forEach((m, k) => { m.material.opacity = 0.7 + 0.08 * Math.sin(t * 2 + k); }); }
  if (STAIR_G.visible) { const h = CL.plan ? hipOf(CL.plan, Math.max(t, EV.steps.climb[0])).x : 0; ST_EDGES.forEach((e, k) => { const x = ST_X0 + k * ST_RUN; e.material.color.set(h >= x - 0.1 ? '#ffe68a' : '#a88a40'); }); }
}
function postActor(t, set, A, J) {}
// ------------------------------------------------------------------ las siluetas cómodas de la mesa: se ríen, se tapan los ojos con la alarma, se burlan; luego los chismes; los constructores luminosos de la mesa nueva; la multitud gris del promedio
const ST_MOCK = { color: '#8a92a4', back: '#6a7284', ink: '#0c1018', glow: 'rgba(120,150,220,0.15)', rim: { col: 'rgba(120,170,255,0.9)', dx: -1.6, dy: -1.6, wid: 1.9, blur: 5, a: 0.8 } };
const ST_BUILD = { color: '#eafcff', back: '#a8e0ee', ink: '#06303e', glow: 'rgba(0,229,255,0.55)', rim: { col: 'rgba(255,200,80,1)', dx: 1.6, dy: -1.4, wid: 2.1, blur: 7, a: 1 } };
function mockPose(t, i, set) {
  const bob = Math.sin(t * (7 + i) + i * 1.7), hb = Math.sin(t * (3.3 + 0.4 * i) + i);
  let p, mood = 'laughing', fs = 1;
  if (set === 'table') {
    if (t >= EV.prendes && t < EV.sales - 0.2) { p = { ...PS.cover2, lean: PS.cover2.lean + 3 * bob }; mood = 'blind'; }
    else if (t >= EV.escucha && t < EV.prendes) { p = { ...PS.sitSmug, head: PS.sitSmug.head + 3 * hb }; mood = 'smug'; }
    else { const pt = (i === 1 && t < EV.escucha) || (i === 2 && t >= EV.sales); p = pt ? { ...PS.sitPoint, lean: PS.sitPoint.lean + 5 * bob } : { ...(i % 2 ? PS.sitLaugh2 : PS.sitLaugh), lean: (i % 2 ? PS.sitLaugh2 : PS.sitLaugh).lean + 6 * bob, head: (i % 2 ? PS.sitLaugh2 : PS.sitLaugh).head + 6 * bob }; }
  } else {
    // la mesa de los chismes: se hablan entre ellos (0 ↔ 1, 2 ↔ el del extremo); al final miran al héroe salir sin drama
    fs = i === 1 || i === 2 ? -1 : 1;
    if (t >= RISE0()) { p = { ...PS.sitStiff, head: -4 }; mood = 'unsure'; fs = 1; }
    else { const talk = (Math.floor(t * 1.4 + i * 0.5) % 2) === 0; p = talk ? { ...PS.sitMoan, lean: PS.sitMoan.lean + 4 * bob, head: PS.sitMoan.head + 6 * bob } : { ...PS.sitLaugh2, lean: PS.sitLaugh2.lean + 4 * bob }; mood = t >= EV.fiestas - 0.1 && t < EV.adivina ? 'laughing' : talk ? 'moan' : 'smug'; }
  }
  return { p, mood, fs };
}
function drawMockers(t, fr, set) {
  for (const k of [1, 2, 3, 4]) PL[k].m.visible = false; PLW.m.visible = false;
  if (set === 'table' || set === 'table2') {
    const figs = MOCK_POS.map(([x, zz], i) => { const m = mockPose(t, i, set); return { hip: V3(x, HSEAT + 0.035, zz), pose: m.p, fs: m.fs, seed: 50 + i * 7, st: ST_MOCK, alpha: 1, s: 0.97, ikW: [], legW: [{ side: 'r', amt: 1, w: V3(x + m.fs * 0.5, 0, zz) }, { side: 'l', amt: 1, w: V3(x + m.fs * 0.44, 0, zz) }], face: MOOD[m.mood], shadow: 0 }; });
    const J = drawGroup(PL[3], figs, V3(BAR_X - 0.45, 0.9, -1.25), fr);
    const m = mockPose(t, 3, set), [ex, ez] = MOCK_END;
    const J2 = drawGroup(PL[1], [{ hip: V3(ex, HSEAT + 0.035, ez), pose: m.p, fs: 1, seed: 80, st: ST_MOCK, alpha: 1, s: 0.97, ikW: [], legW: [{ side: 'r', amt: 1, w: V3(ex + 0.5, 0, ez) }, { side: 'l', amt: 1, w: V3(ex + 0.44, 0, ez) }], face: MOOD[m.mood], shadow: 0.4 }], V3(ex, 0.9, ez + 0.06), fr);
    MOCK_J = [...J.map((j) => ({ J: j, pl: PL[3] })), ...J2.map((j) => ({ J: j, pl: PL[1] }))];
    return MOCK_J;
  }
  if (set === 'newt') {
    const figs = BUILD_POS.map(([x, zz], i) => ({ hip: V3(x, 0.5 + 0.035, zz), pose: breathe(i ? PS.sitType : PS.readSit, t + i, 0.4), fs: i ? -1 : 1, seed: 90 + i * 9, st: ST_BUILD, alpha: 1, s: 1.16, ikW: [], legW: [{ side: 'r', amt: 1, w: V3(x + (i ? -0.55 : 0.55), 0, zz) }, { side: 'l', amt: 1, w: V3(x + (i ? -0.48 : 0.48), 0, zz) }], face: MOOD.focus, shadow: 0 }));
    figs.forEach((f, i) => { if (i) { f.pose.fa_l += 7 * Math.sin(t * 15); f.pose.fa_r += 7 * Math.sin(t * 15 + 1.7); } });
    MOCK_J = drawGroup(PL[3], figs, V3(NEW_X + 0.3, 0.95, -1.25), fr).map((j) => ({ J: j, pl: PL[3] }));
    // el de las pesas: curl alterno con mancuernas
    const c = 0.5 + 0.5 * Math.sin(t * 3.2), c2 = 0.5 + 0.5 * Math.sin(t * 3.2 + Math.PI);
    const A = { ...ACT0(), fs: -1, db: 1, pull: 0.05, shadow: 0.6, mood: 'fierce', pose: { lean: 2, head: -4, ua_l: 14, fa_l: 20 + 115 * c, ua_r: 14, fa_r: 20 + 115 * c2, th_l: -10, sh_l: 0, th_r: 10, sh_r: 0 } };
    A.pose.lean += 0; const yy = supportDepth(A.pose) * 1.16 + 0.02; A.hip = V3(GYM_P[0], yy, GYM_P[1]); A.legW.push({ side: 'r', amt: 1, w: V3(GYM_P[0] + 0.14, 0, GYM_P[1]) }, { side: 'l', amt: 1, w: V3(GYM_P[0] - 0.14, 0, GYM_P[1]) });
    drawActor(PL[1], A, t, fr, { ...ST_BUILD, seed: 71, face: face({ ink: ST_BUILD.ink, ...MOOD.fierce }) });
    return MOCK_J;
  }
  if (set === 'stairs') {
    // la multitud gris camina en plano, directo al PROMEDIO
    const figs = []; for (let i = 0; i < 9; i++) { const x = STAIR_X - 1.5 - ((t * 0.55 + i * 1.3) % 9), zz = -4.2 - (i % 3) * 0.5, ph = t * 5.2 + i * 1.9; figs.push({ hip: V3(x, supportDepth(walkCyc(ph)) + 0.02, zz), pose: walkCyc(ph), fs: -1, seed: 120 + i * 5, st: ST_GRAY, alpha: 1, s: 0.95 + 0.06 * (i % 3), ikW: [], legW: [], face: MOOD.numb, shadow: 0.3 }); }
    drawGroup(PLW, figs, V3(STAIR_X - 6, 0.9, -4.7), fr);
  }
  MOCK_J = []; return [];
}
let MOCK_J = [];
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim según la luz de cada decorado; gris en «dos años»; venas kintsugi doradas
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#08090C' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t), gr = A.grey || 0;
  const alarm = set === 'table' && t >= EV.prendes && t < EV.sales;
  const rim = set === 'table' ? rimC(alarm && Math.sin(t * 15) > 0 ? 'rgba(255,40,40,1)' : t >= EV.mejorar ? 'rgba(255,183,3,1)' : 'rgba(120,170,255,0.95)', 1, -1.6)
    : set === 'table2' ? rimC(t >= RISE0() ? 'rgba(127,246,255,1)' : 'rgba(120,170,255,0.95)', 1, t >= RISE0() ? 1.6 : -1.6) : set === 'newt' ? rimC('rgba(0,229,255,1)', 1, -1.6) : rimC('rgba(255,183,3,1)', 1, 1.6);
  const fc = face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) });
  return { ...ST_HERO, color: lerpHex(ST_HERO.color, '#8a8e98', gr), back: lerpHex(ST_HERO.back, '#6a6e78', gr), seed: 3, glow: g > 0.01 ? `rgba(255,200,60,${0.15 + 0.45 * g})` : gr > 0.3 ? 'rgba(120,120,130,0.1)' : 'rgba(120,170,255,0.12)', rim, face: fc };
}
// ------------------------------------------------------------------ cielo: la noche azul de la mesa, la mesa nueva (interior), el amanecer cian/ámbar de la escalera
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const stops = set === 'stairs' ? [[0, '#0a3a5a'], [0.35, '#3ab8d8'], [0.55, '#ffd890'], [0.7, '#ff9a4a'], [1, '#2a1a10']] : set === 'newt' ? [[0, '#2a2418'], [1, '#120c08']] : [[0, '#04060c'], [0.5, '#080c16'], [1, '#04060a']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; }); MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; de perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: las manos sobre el plano, la cara que se enciende,
// las manos del barro, la cara serena, la mano en la mesa nueva, la cara del «más pequeño»)
const SHOTS = [
  [0, 'tWide'], [2.0, 'tMock'], [3.2, 'tPlan'], [4.4, 'tHero'], [6.45, 'tGold'], [9.45, 'tFace'], [10.7, 'tAlarm'], [13.85, 'tMud'], [16.0, 'tHands'], [18.6, 'tLabels'], [T.FIVE, 'flat'],
  [T.TABLE2, 'cWide'], [37.6, 'cMock'], [39.75, 'cHero'], [42.4, 'cCalm'], [45.55, 'cStand'], [46.55, 'cExit'],
  [T.NEW, 'nHand'], [50.1, 'nWide'], [52.95, 'nGym'], [54.7, 'nMed'], [56.45, 'nFace'],
  [T.STAIRS, 'sLow'], [59.85, 'sTrack'], [61.55, 'sCrowd'], [62.85, 'sTop'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b), hp = A.hip;
  switch (sh.key) {
    case 'tWide': return { tx: BAR_X + 0.15, ty: 1.2, tz: -0.7, d: lerp(6.7, 6.3, u(0, 2.0)), yaw: 0.05, el: 0.1 };
    case 'tMock': return { tx: BAR_X - 0.75, ty: 1.15, tz: -1.0, d: lerp(3.2, 3.0, u(2.0, 3.2)), yaw: -0.12, el: 0.08 };
    case 'tPlan': return { tx: TB_X1 - 0.1, ty: TB_TOP + 0.3, tz: TB_ZC, d: lerp(1.55, 1.4, u(3.2, 4.4)), yaw: 0.32, el: 0.42 };
    case 'tHero': return { tx: HX_T - 0.2, ty: 1.35, tz: TB_ZC, d: lerp(2.4, 2.2, u(4.4, 6.45)), yaw: 0.36, el: 0.04 };
    case 'tGold': return { tx: HX_T - 0.45, ty: 1.3, tz: -0.6, d: lerp(3.9, 3.6, u(6.45, 9.45)), yaw: 0.12, el: 0.06 };
    case 'tFace': return { tx: hp.x - 0.05, ty: hp.y + 0.62, tz: TB_ZC, d: lerp(1.3, 1.15, u(9.45, 10.7)), yaw: 0.4, el: 0.03 };
    case 'tAlarm': return { tx: BAR_X + 0.15, ty: 1.45, tz: -0.7, d: lerp(6.8, 6.4, u(10.7, 13.85)), yaw: 0.05, el: 0.16 };
    case 'tMud': return { tx: HX_T + 0.05, ty: 0.85, tz: TB_ZC + 0.2, d: lerp(3.0, 2.7, u(13.85, 16.0)), yaw: 0.3, el: 0.12 };
    case 'tHands': return { tx: HX_T + 0.05, ty: 0.55, tz: TB_ZC + 0.25, d: lerp(1.9, 1.7, u(16.0, 18.6)), yaw: 0.32, el: 0.22 };
    case 'tLabels': return { tx: HX_T + 0.08, ty: 1.0, tz: TB_ZC + 0.1, d: lerp(3.3, 3.6, u(18.6, T.FIVE)), yaw: 0.26, el: 0.1 };
    case 'cWide': return { tx: BAR_X + 0.1, ty: 1.15, tz: -0.7, d: lerp(6.6, 6.2, u(T.TABLE2, 37.6)), yaw: -0.04, el: 0.1 };
    case 'cMock': return { tx: BAR_X - 0.9, ty: 1.2, tz: -1.0, d: lerp(3.1, 2.9, u(37.6, 39.75)), yaw: 0.1, el: 0.08 };
    case 'cHero': return { tx: HX_T - 0.25, ty: 1.1, tz: TB_ZC, d: lerp(2.3, 2.1, u(39.75, 42.4)), yaw: 0.42, el: 0.05 };
    case 'cCalm': return { tx: hp.x - 0.32, ty: hp.y + 0.42, tz: TB_ZC, d: lerp(2.3, 2.1, u(42.4, 45.55)), yaw: 0.42, el: 0.03 };
    case 'cStand': return { tx: HX_T + 0.2, ty: 1.05, tz: -0.3, d: lerp(3.0, 2.9, u(45.55, 46.55)), yaw: 0.2, el: 0.06 };
    case 'cExit': return { tx: Math.min(hp.x + 0.55, DOOR_X - 0.35), ty: 1.15, tz: EXIT_Z - 0.2, d: 3.7, yaw: -0.18, el: 0.06 };
    case 'nHand': return { tx: NT_X0 + 0.05, ty: NT_TOP + 0.22, tz: -0.5, d: lerp(1.75, 1.55, u(T.NEW, 50.1)), yaw: 0.3, el: 0.16 };
    case 'nWide': return { tx: NEW_X - 0.1, ty: 1.35, tz: -0.9, d: lerp(5.8, 5.5, u(50.1, 52.95)), yaw: 0.06, el: 0.08 };
    case 'nGym': return { tx: GYM_P[0] - 0.1, ty: 1.55, tz: GYM_P[1], d: lerp(2.6, 2.4, u(52.95, 54.7)), yaw: -0.2, el: 0.05 };
    case 'nMed': return { tx: NEW_X - 0.35, ty: 1.25, tz: -0.8, d: lerp(3.4, 3.1, u(54.7, 56.45)), yaw: 0.14, el: 0.06 };
    case 'nFace': return { tx: hp.x + 0.08, ty: hp.y + 0.62, tz: -0.55, d: lerp(1.3, 1.15, u(56.45, T.STAIRS)), yaw: -0.42, el: 0.02 };
    case 'sLow': return { tx: hp.x + 0.7, ty: 1.4, tz: -0.3, d: lerp(5.4, 5.0, u(T.STAIRS, 59.85)), yaw: 0.1, el: -0.02 };
    case 'sTrack': return { tx: hp.x + 0.35, ty: hp.y + 0.85, tz: -0.3, d: 3.6, yaw: 0.08, el: 0.05 };
    case 'sCrowd': { const e = easeOut(u(61.55, 62.85)); return { tx: STAIR_X - 6.6, ty: 1.7, tz: -4.8, d: lerp(5.6, 6.2, e), yaw: 0.0, el: 0.12 }; }
    case 'sTop': { const e = easeOut(u(62.85, T.END)); return { tx: hp.x + 0.2, ty: hp.y + 0.7, tz: -0.4, d: lerp(4.2, 6.2, e), yaw: 0.12, el: 0.05 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) {
  return 0.012 * win(t, EV.prendes, EV.sales - 0.2, 0.2) + 0.02 * pulseOn(t, EV.prendes + 0.15, 0.4) + 0.02 * pulseOn(t, EV.barro, 0.4) + 0.008 * win(t, EV.barro, T.FIVE, 0.3) + 0.03 * pulseOn(t, EV.jalan, 0.35)
    + 0.015 * pulseOn(t, EV.anos, 0.35) + 0.012 * pulseOn(t, EV.chair, 0.3) + 0.02 * pulseOn(t, EV.hand, 0.3) + 0.03 * pulseOn(t, EV.final, 0.4);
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
const ALL_L = () => [barKey, barRed, barFill, barWin, barTv, barDoor, barPlan, barMud, nwKey, nwWin, nwGold, nwPlan, stKey, stSun, stCyan, stPlaza];
function setLights(t, set, A) {
  heroL.position.copy(A.hip).add(V3(0.5, 0.7, 0.8));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  const g = kin(t);
  moonL.intensity = 0.2; moonL.color.set('#8aa0e8');
  hemi.color.set('#3a4a6a'); hemi.groundColor.set('#06080c'); hemi.intensity = 0.4;
  keyL.intensity = 0.3; keyL.color.set('#e8f0ff'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set('#ffc860'); heroL.intensity = 0.3 + 2.4 * g;
  for (const L of ALL_L()) L.intensity = 0;
  renderer.toneMappingExposure = 1.3;
  if (set === 'table' || set === 'table2') {
    const al = set === 'table' ? win(t, EV.prendes - 0.05, EV.sales - 0.2, 0.15) : 0;
    barKey.intensity = 9 - 4 * al; barFill.intensity = 4; barWin.intensity = 3; barTv.intensity = 2.5; barPlan.intensity = set === 'table' ? 3 * smooth(prog(t, PLAN_DOWN, PLAN_ON)) : 1;
    barRed.intensity = 40 * al; const a = t * 7.5; barRed.target.position.set(ALARM.position.x + 2.2 * Math.cos(a), 0.4, ALARM.position.z + 2.2 * Math.sin(a)); barRed.target.updateMatrixWorld();
    barMud.intensity = set === 'table' ? 2.5 * smooth(prog(t, EV.barro, EV.barro + 0.6)) : 0;
    barDoor.intensity = set === 'table2' ? 2 + 10 * smooth(prog(t, RISE0(), RISE1())) : 1.5;
    hemi.color.set(al > 0.2 ? '#6a2a2a' : '#34405a'); hemi.intensity = 0.4; F('#06080e', 0.02);
    if (set === 'table2' && t >= RISE0()) { heroL.color.set('#9ff4ff'); heroL.position.copy(A.hip).add(V3(0.8, 0.6, 0.2)); heroL.intensity += 1.2 * smooth(prog(t, RISE0(), RISE1())); }
  } else if (set === 'newt') {
    nwKey.intensity = 12; nwWin.intensity = 7; nwGold.intensity = 6; nwPlan.intensity = 3; keyL.intensity = 0.55; keyL.color.set('#ffe8c8'); hemi.color.set('#c8b890'); hemi.groundColor.set('#2a2018'); hemi.intensity = 0.65; moonL.intensity = 0; F('#2a2418', 0.012);
    renderer.toneMappingExposure = 1.35;
  } else if (set === 'stairs') {
    const up = smooth(prog(t, EV.arriba - 0.3, EV.arriba + 0.6));
    stKey.intensity = 10; stSun.intensity = 14 + 10 * up; stCyan.intensity = 8; stPlaza.intensity = 9; keyL.intensity = 0.6; keyL.color.set('#ffe0a0'); hemi.color.set('#7ac8e0'); hemi.groundColor.set('#3a2a14'); hemi.intensity = 0.6; moonL.intensity = 0;
    renderer.toneMappingExposure = 1.3 + 0.1 * up; F(lerpC('#3a6a80', '#c8a060', 0.4 + 0.3 * up), 0.006);
  }
}
// ------------------------------------------------------------------ partículas: polvo azul de la mesa, barro que salpica, motas de la mesa nueva, chispas doradas, polvo de oro de la escalera
function particles(t, set, A, J) {
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; }
  RAINL.visible = false; rainGeo.attributes.position.needsUpdate = true;
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i], ph = (t * (0.3 + 0.2 * s.e) + s.a) % 1;
    // vapor del barro bajo los pies del héroe
    if (set === 'table' && t >= EV.barro) mistPts.set(i, HX_T + (s.b - 0.5) * 1.6, 0.02 + ph * 0.5, TB_ZC + 0.15 + (s.c - 0.5) * 1.2, [0.35, 0.28, 0.2], 0.35 * smooth(prog(t, EV.barro, EV.barro + 0.6)) * Math.sin(Math.PI * ph), 0.18 + 0.3 * ph);
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null; const ph = (t * (0.02 + 0.02 * s.e) + s.a) % 1;
    if (set === 'table' || set === 'table2') o = [BAR_X - 2.5 + s.b * 6, 0.3 + ph * 2.6, -2.2 + s.c * 2.6, i % 3 ? [0.6, 0.75, 1] : [1, 1, 1], 0.22 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    else if (set === 'newt') o = [NEW_X - 3 + s.b * 6.5, 0.2 + ph * 3.0, -2.4 + s.c * 2.6, i % 2 ? [1, 0.85, 0.5] : [0.6, 0.95, 1], 0.3 * Math.sin(Math.PI * ph), 0.004 + 0.005 * s.e];
    else if (set === 'stairs') o = [ST_X0 - 3 + s.b * 10, 0.2 + ph * 5.0, -2.5 + s.c * 3.4, [1, 0.85, 0.45], 0.4 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.e];
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const bursts = [];
  if (set === 'table' && t >= EV.mejorar && t < EV.mejorar + 0.9) bursts.push([EV.mejorar, chest.clone(), 1.2, [1, 0.85, 0.2], [1, 0.72, 0.01]]);
  if (set === 'table' && t >= EV.barro && t < EV.barro + 0.8) bursts.push([EV.barro, V3(HX_T, 0.05, TB_ZC + 0.15), 0.9, [0.3, 0.22, 0.14], [0.45, 0.35, 0.22]]);
  if (set === 'table2' && t >= RISE0() + 0.3 && t < RISE0() + 1.3) bursts.push([RISE0() + 0.3, chest.clone(), 1.1, [1, 0.85, 0.2], [0.5, 0.95, 1]]);
  if (set === 'newt' && t >= EV.hand && t < EV.hand + 0.8) bursts.push([EV.hand, V3(NT_X0 + 0.14, NT_TOP + 0.03, -0.5), 0.6, [1, 0.85, 0.2], [0, 0.9, 1]]);
  if (set === 'stairs' && t >= EV.final) bursts.push([EV.final, chest.clone(), 3.0, [1, 0.85, 0.2], [1, 0.72, 0.01]]);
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
    } else if (i >= 420 && set === 'stairs') {
      const ph = (t * (0.08 + 0.06 * s.e) + s.a) % 1;
      o = [ST_X0 + s.b * 8, 0.5 + ph * 5, -2 + s.c * 2.6, [1, 0.8, 0.3], 0.6 * Math.sin(Math.PI * ph), 0.008 + 0.01 * s.d];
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
const P5_X = [170, 340, 510, 680, 850], P5_Y = 860;
// la jaula abierta (2D): cúpula de barrotes, aro, base y la puerta que se abre de golpe
function cage2D(cx, cy, s, open, t) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.lineCap = 'round';
  const R = 230, top = -330, base = 230;
  ctx.fillStyle = 'rgba(8,9,12,0.22)'; ctx.beginPath(); ctx.ellipse(16, base + 40, R + 40, 40, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = PK.coal; ctx.lineWidth = 16;
  for (let k = 0; k <= 8; k++) { const x = -R + k * R / 4; if (k === 6 || k === 7) continue; const yTop = top + 160 - 160 * Math.sqrt(Math.max(0, 1 - (x / R) ** 2)); ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x, Math.max(yTop, top + 160 - 160)); ctx.quadraticCurveTo(x * 0.5, top - 20, 0, top - 30); ctx.stroke(); }
  ctx.lineWidth = 22; ctx.beginPath(); ctx.ellipse(0, base, R + 10, 28, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 20, R + 4, 22, 0, 0, Math.PI); ctx.stroke();
  ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(0, top - 50, 26, 0, 7); ctx.fill(); ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, top - 90, 30, 0.2, Math.PI * 2 - 0.2 + 0.2); ctx.stroke();
  // la puerta (entre el barrote 6 y el 8) gira sobre su bisagra derecha
  const x0 = -R + 5.6 * R / 4, x1 = -R + 7.4 * R / 4, ang = open * 1.35;
  ctx.save(); ctx.translate(x1, 0); ctx.scale(Math.cos(ang), 1); ctx.translate(-x1, 0); ctx.rotate(0);
  ctx.strokeStyle = PK.coal; ctx.lineWidth = 12; ctx.strokeRect(x0, -110, x1 - x0, base + 110 - 6); for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x0 + k * (x1 - x0) / 3, -110); ctx.lineTo(x0 + k * (x1 - x0) / 3, base - 6); ctx.stroke(); }
  ctx.restore();
  ctx.restore();
}
// el pájaro dorado: alas que baten y estela de oro
function bird2D(x, y, s, flap, aura) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (aura > 0) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 260); g.addColorStop(0, `rgba(255,220,120,${0.85 * aura})`); g.addColorStop(1, 'rgba(255,183,3,0)'); ctx.fillStyle = g; ctx.fillRect(-260, -260, 520, 520); ctx.globalCompositeOperation = 'source-over'; }
  ctx.fillStyle = PK.gold; ctx.strokeStyle = PK.coal; ctx.lineWidth = 9; ctx.lineJoin = 'round';
  const w = 120 * flap;
  for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-10, -6); ctx.quadraticCurveTo(-60, -40 - w * 0.6 * sg, -150, -w * sg - 10); ctx.quadraticCurveTo(-70, -10, 20, 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(0, 0, 70, 34, -0.15, 0, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-60, 6); ctx.lineTo(-120, 30); ctx.lineTo(-110, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(62, -22, 26, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.moveTo(84, -24); ctx.lineTo(120, -16); ctx.lineTo(84, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(68, -28, 6, 0, 7); ctx.fill();
  ctx.restore();
}
function poster(t, set, fr) {
  const pk = (q, tau) => pulse(t, q, tau);
  const shk = set === 'cage' ? 3 + 34 * Math.max(pk(T.DROP, 0.4), pk(EV.jaula - 0.35, 0.35)) : set === 'exacto' ? 2 + 26 * pk(EV.exacto, 0.3) : 2 + 16 * Math.max(...EV.xs.map((q) => pk(q, 0.22)));
  ctx.save(); ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'five') {
    // Póster Flip #1 en papel crema: TUS 5 PERSONAS; cinco siluetas #1..#5 que se marcan [ ✗ ] en rojo una por una; 0 / 5
    fullBg(PK.cream);
    ctx.save(); ctx.globalAlpha = 0.05; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('¿QUIÉN TE SUBE? · ¿QUIÉN TE BAJA? · ¿QUIÉN TE SUBE? · ¿QUIÉN TE BAJA? ·', ((q * 280 + t * 60) % 560) - 280, q * 125, 80, PK.coal); ctx.restore();
    const f = flipIn(t, T.FIVE); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    { const e = 1 + 0.5 * (1 - easeOut(prog(t, T.FIVE, T.FIVE + 0.14))); ctx.save(); ctx.translate(TEXT_X, 310); ctx.scale(e, e); ctx.rotate(-0.02); ctx.fillStyle = PK.coal; ctx.fillRect(-390, -70, 780, 140); txtC('TUS 5 PERSONAS', 0, 4, 92, PK.cream, 900, '0px'); ctx.restore(); }
    if (t >= EV.semana - 0.1) { const e = 1 + 0.6 * (1 - easeOut(prog(t, EV.semana - 0.1, EV.semana + 0.05))); ctx.save(); ctx.translate(TEXT_X, 445); ctx.scale(e, e); ctx.rotate(0.02); ctx.font = `italic 700 80px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.mag; ctx.fillText('«de esta semana»', 0, 0); ctx.restore(); }
    // las cinco siluetas
    P5_X.forEach((x, k) => {
      const t0 = EV.cinco - 0.05 + 0.14 * k; if (t < t0) return;
      const e = easeOut(prog(t, t0, t0 + 0.15)), xd = t >= EV.xs[k], gr = xd ? smooth(prog(t, EV.xs[k], EV.xs[k] + 0.2)) : 0;
      ctx.save(); ctx.translate(x, P5_Y + 60 * (1 - e)); ctx.globalAlpha = e;
      ctx.fillStyle = 'rgba(8,9,12,0.12)'; ctx.beginPath(); ctx.ellipse(0, 128, 62, 14, 0, 0, 7); ctx.fill();
      const pose = breathe(xd ? PS.phoneLook : k % 2 ? PS.stand : PS.watch, t + k, 0.6);
      fig([0, 0], 1.35, pose, { fr: fr + k, mood: xd ? 'numb' : 'calm', f: k < 2 ? 1 : -1, color: lerpHex(PK.cream, '#9a9ca4', gr), back: lerpHex('#d8cfc4', '#7a7c84', gr) });
      txtC(`#${k + 1}`, 0, 175, 64, xd ? PK.mag : PK.coal, 900, '0px');
      if (xd) { const u = easeOut(prog(t, EV.xs[k], EV.xs[k] + 0.1)), s = 1 + 0.8 * (1 - u); ctx.save(); ctx.translate(0, -40); ctx.rotate(-0.08 + 0.04 * k % 2); ctx.scale(s, s); ctx.fillStyle = PK.mag; ctx.fillRect(-70, -52, 140, 104); ctx.strokeStyle = PK.coal; ctx.lineWidth = 7; ctx.strokeRect(-70, -52, 140, 104); txtC('✗', 0, 4, 92, PK.cream, 900, '0px'); ctx.restore(); }
      ctx.restore();
    });
    // las preguntas y el resultado
    const q = t >= EV.xs[4] + 0.45 ? null : t >= EV.cuantas2 - 0.05 ? '¿SE EXIGEN DE VERDAD?' : t >= EV.cuantas - 0.05 ? '¿CONSTRUYEN TU FUTURO?' : null;
    if (q) { const t0 = q[1] === 'S' ? EV.cuantas2 - 0.05 : EV.cuantas - 0.05, e = 1 + 0.4 * (1 - easeOut(prog(t, t0, t0 + 0.12))); ctx.save(); ctx.translate(TEXT_X, 1240); ctx.scale(e, e); ctx.rotate(0.015); ctx.fillStyle = PK.cream; ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.fillRect(-400, -56, 800, 112); ctx.strokeRect(-400, -56, 800, 112); ctx.font = `900 62px ${SANS}`; const s = Math.min(1, 740 / ctx.measureText(q).width); ctx.scale(s, s); txtC(q, 0, 4, 62, PK.coal, 900, '0px'); ctx.restore(); }
    if (t >= EV.xs[4] + 0.45) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.xs[4] + 0.45, EV.xs[4] + 0.6))); stampMark(TEXT_X, 1240, 1.5 * e, -0.05, 1, '0 / 5', PK.mag, true); }
    ctx.restore();
    RESERVED.push([100, 220, 980, 1310]);
  } else if (set === 'exacto') {
    // corte negro: EXACTO. gigante
    fullBg(PK.coal); halftone(540, 960, 700, '229,28,35', 0.08);
    if (t >= EV.exacto - 0.04) { BIG('EXACTO.', TEXT_X, 930, 250, PK.cream, PK.mag, EV.exacto - 0.04, t, -0.04, 830); const e = easeOut(prog(t, EV.exacto + 0.1, EV.exacto + 0.3)); ctx.save(); ctx.globalAlpha = e; txtC('0 DE 5', TEXT_X, 1130, 70, PK.mag, 900, '12px'); ctx.restore(); }
    RESERVED.push([90, 200, 990, 1720]);
  } else if (set === 'cage') {
    // Póster Flip #2 en rojo sangre: la jaula abierta y el pájaro dorado que sale disparado; ¡CAMBIA / DE MESA!
    fullBg(PK.mag); halftone(820, 1500, 520, '8,9,12', 0.18);
    ctx.save(); ctx.globalAlpha = 0.08; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('VUELA · VUELA · VUELA · VUELA · VUELA · VUELA · VUELA · VUELA ·', ((q * 280 + t * 70) % 560) - 280, q * 125, 86, PK.coal); ctx.restore();
    const f = flipIn(t, T.DROP); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    const tOpen = EV.jaula - 0.35, open = easeOut(prog(t, tOpen, tOpen + 0.2)), out = prog(t, tOpen + 0.1, tOpen + 1.0);
    cage2D(TEXT_X - 30, 600, 0.95, open, t);
    const flap = 0.35 + 0.65 * Math.abs(Math.sin(t * (out > 0 ? 22 : 9)));
    if (out <= 0) bird2D(TEXT_X - 40 + 10 * Math.sin(t * 5), 670 + 8 * Math.sin(t * 7), 0.85, flap, 0.25);
    else {
      const e = easeIn(clamp(out)), bx = lerp(TEXT_X + 60, 1250, e), by = lerp(650, 60, e) - 120 * Math.sin(Math.PI * clamp(out));
      for (let k = 1; k <= 10; k++) { const u = clamp(out - k * 0.035), ex = lerp(TEXT_X + 60, 1250, easeIn(u)), ey = lerp(650, 60, easeIn(u)) - 120 * Math.sin(Math.PI * u); halo(ex, ey, 90 - 6 * k, '255,183,3', 0.5 - 0.04 * k); }
      bird2D(bx, by, 0.85 + 0.3 * e, flap, 1);
    }
    ctx.restore();
    BIG('¡CAMBIA', TEXT_X, 1000, 190, PK.cream, PK.coal, T.DROP + 0.02, t, -0.04, 820);
    BIG('DE MESA!', TEXT_X, 1175, 190, PK.cream, PK.coal, T.DROP + 0.16, t, -0.02, 820);
    RESERVED.push([100, 200, 980, 1290]);
  }
  ctx.restore();
}

// ------------------------------------------------------------------ rótulos sobre el 3D: las risas «JAJAJA», los chismes, EN 2 AÑOS, sin odio / sin drama / sin discursos, la lista de la mesa nueva, el ESTÁNDAR
function tagAt(p, txt, bg, fg, t0, t, dy = -120, rot = 0.03) {
  if (t < t0 || p[2] >= 1) return null; const e = 1 + 0.6 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.font = `900 60px ${SANS}`; const w = ctx.measureText(txt).width + 56; const x = clamp(p[0], 130 + w / 2, 950 - w / 2), y = clamp(p[1] + dy, 240, 1500);
  ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(rot); ctx.fillStyle = bg; ctx.fillRect(-w / 2, -48, w, 96); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-w / 2, -48, w, 96); txtC(txt, 0, 4, 60, fg, 900, '0px'); ctx.restore();
  return [x - w / 2, y - 60, x + w / 2, y + 60];
}
// globo de diálogo sobre una cabeza (con su colita hacia la boca)
function bubble(p, txt, bg, fg, t0, t, k, size = 54, dy = -150) {
  if (t < t0 || p[2] >= 1) return null; const e = easeOut(prog(t, t0, t0 + 0.12)), s = 0.6 + 0.4 * e + 0.15 * (1 - e);
  ctx.save(); ctx.font = `900 ${size}px ${SANS}`; const w = ctx.measureText(txt).width + 50, h = size + 38;
  const x = clamp(p[0] + (k % 2 ? 30 : -30), SAFE.left + w / 2 + 6, W - SAFE.right - w / 2 - 6), y = clamp(p[1] + dy + 10 * Math.sin(t * 6 + k), SAFE.top + h / 2 + 6, 1500);
  ctx.translate(x, y); ctx.scale(s, s); ctx.rotate((k % 2 ? 1 : -1) * 0.05); ctx.globalAlpha = e;
  ctx.fillStyle = bg; ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; rrect(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-14, h / 2 - 3); ctx.lineTo(clamp((p[0] - x) * 0.3, -40, 40), h / 2 + 34); ctx.lineTo(16, h / 2 - 3); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = bg; ctx.fillRect(-12, h / 2 - 8, 26, 8);
  txtC(txt, 0, 3, size, fg, 900, '1px'); ctx.restore();
  return [x - w / 2, y - h / 2, x + w / 2, y + h / 2 + 34];
}
const mockHead = (i) => (i < 3 ? V3(MOCK_POS[i][0], HSEAT + 0.86, MOCK_POS[i][1]) : V3(MOCK_END[0], HSEAT + 0.86, MOCK_END[1]));
function overlays(t, set, fr, J) {
  const R = [];
  if (set === 'table') {
    // las risas: «JAJAJA» sobre las cabezas al contar la meta, y otra vez con las «bromitas»
    const laughing = (t >= EV.rien - 0.25 && t < EV.escucha - 0.1) || (t >= EV.jalan - 0.1 && t < T.FIVE);
    if (laughing) { const t0 = t < EV.escucha ? EV.rien - 0.25 : EV.jalan - 0.1; [0, 1, 2, 3].forEach((i) => { const p = S(mockHead(i)); if (p[0] < 40 || p[0] > W - 40) return; let dy = -120 - 40 * (i % 2); for (let q = 0; q < 3; q++) { const ty = p[1] + dy; if (!R.some((r) => Math.abs((r[1] + r[3]) / 2 - ty) < 90 && Math.abs((r[0] + r[2]) / 2 - p[0]) < 260)) break; dy -= 100; } const r = bubble(p, ['JAJAJA', 'JAJA', 'JAJAJA', 'JA JA'][i], PK.cream, PK.coal, t0 + 0.18 * i, t, i, 48, dy); if (r) R.push(r); }); }
  }
  if (set === 'table2') {
    // los chismes, las quejas y las fiestas en globos
    if (t >= EV.chismes - 0.1 && t < EV.adivina - 0.05) [[0, 'CHISMES', PK.mag, PK.cream, EV.chismes], [1, 'QUEJAS', PK.cyan, PK.coal, EV.quejas], [3, 'FIESTAS', PK.gold, PK.coal, EV.fiestas]].forEach(([i, txt, bg, fg, t0], k) => { const r = bubble(S(mockHead(i)), txt, bg, fg, t0 - 0.06, t, k, 58, -140); if (r) R.push(r); });
    // EN 2 AÑOS: el contador de días y el sello IGUAL A ELLOS
    if (t >= EV.convertir - 0.1 && t < EV.odies - 0.35) {
      const e = 1 + 0.5 * (1 - easeOut(prog(t, EV.convertir - 0.1, EV.convertir + 0.05))), d = Math.round(730 * smooth(prog(t, EV.convertir, EV.anos + 0.1)));
      ctx.save(); ctx.translate(TEXT_X, 330); ctx.scale(e, e); ctx.rotate(-0.02);
      ctx.fillStyle = 'rgba(8,9,12,0.9)'; ctx.fillRect(-370, -110, 740, 220); ctx.strokeStyle = PK.cream; ctx.lineWidth = 6; ctx.strokeRect(-370, -110, 740, 220);
      txtC('EN 2 AÑOS', 0, -62, 50, PK.cyan, 900, '8px'); ctx.font = `bold 120px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.cream; ctx.fillText(`DÍA ${String(d).padStart(3, '0')}`, 0, 30);
      ctx.restore();
      if (t >= EV.anos + 0.05) { const s = 1 + 0.9 * (1 - easeOut(prog(t, EV.anos + 0.05, EV.anos + 0.2))); stampMark(TEXT_X + 30, 520, 1.1 * s, 0.05, 1, 'IGUAL A ELLOS', PK.mag, true); }
      R.push([110, 200, 970, 600]);
    }
    // sin odio, sin drama, sin discursos: tres fichas tachadas
    if (t >= EV.odies - 0.1 && t < EV.simplemente) {
      [[EV.odies, 'ODIO'], [EV.drama, 'DRAMA'], [EV.discursos, 'DISCURSOS']].forEach(([t0, txt], k) => {
        if (t < t0 - 0.08) return; const e = 1 + 0.5 * (1 - easeOut(prog(t, t0 - 0.08, t0 + 0.05))), y = 300 + k * 130;
        ctx.save(); ctx.translate(340 + (k - 1) * 20, y); ctx.scale(e, e); ctx.rotate((k % 2 ? 1 : -1) * 0.025);
        ctx.font = `900 56px ${SANS}`; const w = ctx.measureText(txt).width + 90; ctx.fillStyle = 'rgba(8,9,12,0.85)'; ctx.fillRect(-w / 2, -50, w, 100); ctx.strokeStyle = PK.cream; ctx.lineWidth = 5; ctx.strokeRect(-w / 2, -50, w, 100);
        txtC(txt, 0, 4, 56, PK.cream, 900, '2px');
        const u = easeOut(prog(t, t0 + 0.12, t0 + 0.3)); ctx.strokeStyle = PK.mag; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-w / 2 + 14, 22); ctx.lineTo(-w / 2 + 14 + (w - 28) * u, -22); ctx.stroke();
        ctx.restore();
      });
      R.push([100, 230, 640, 600]);
    }
  }
  if (set === 'newt') {
    // la lista de la mesa nueva: LIBROS, PROYECTOS, GIMNASIOS, PERSONAS con su check dorado
    if (t >= EV.libros - 0.1 && t < EV.estandar - 0.1) {
      const items = [[EV.libros, 'LIBROS'], [EV.proyectos, 'PROYECTOS'], [EV.gimnasios, 'GIMNASIOS'], [EV.personas2, 'PERSONAS']];
      const e = easeOut(prog(t, EV.libros - 0.1, EV.libros + 0.1));
      ctx.save(); ctx.translate(TEXT_X, 250); ctx.globalAlpha = e; ctx.rotate(-0.015);
      ctx.fillStyle = 'rgba(8,9,12,0.86)'; ctx.fillRect(-330, -40, 660, 380); ctx.strokeStyle = PK.cyan; ctx.lineWidth = 6; ctx.strokeRect(-330, -40, 660, 380);
      txtC('TUS 2 HORAS', 0, 14, 44, PK.cyan, 900, '8px');
      items.forEach(([t0, txt], k) => { if (t < t0 - 0.06) return; const s = 1 + 0.4 * (1 - easeOut(prog(t, t0 - 0.06, t0 + 0.08))), y = 92 + k * 66; ctx.save(); ctx.translate(-250, y); ctx.scale(s, s); ctx.strokeStyle = PK.gold; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-4, 16); ctx.lineTo(22, -20); ctx.stroke(); ctx.font = `900 54px ${SANS}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.cream; ctx.fillText(txt, 46, 4); ctx.restore(); });
      ctx.restore();
      R.push([170, 200, 850, 600]);
    }
    // el ESTÁNDAR que sube
    if (t >= EV.estandar - 0.1 && t < EV.pequeno - 0.4) {
      const e = easeOut(prog(t, EV.estandar - 0.1, EV.estandar + 0.1)), u = easeOut(prog(t, EV.estandar, EV.estandar + 0.9));
      ctx.save(); ctx.translate(TEXT_X, 330); ctx.globalAlpha = e;
      ctx.fillStyle = 'rgba(8,9,12,0.86)'; ctx.fillRect(-360, -110, 720, 220); txtC('ESTÁNDAR', -90, -50, 62, PK.cream, 900, '4px');
      ctx.fillStyle = '#2a2c34'; ctx.fillRect(-320, 10, 460, 60); ctx.fillStyle = PK.gold; ctx.fillRect(-320, 10, 460 * (0.25 + 0.75 * u), 60);
      ctx.fillStyle = PK.gold; ctx.beginPath(); ctx.moveTo(250, -80 - 20 * u); ctx.lineTo(320, 0 - 20 * u); ctx.lineTo(280, 0 - 20 * u); ctx.lineTo(280, 80); ctx.lineTo(220, 80); ctx.lineTo(220, 0 - 20 * u); ctx.lineTo(180, 0 - 20 * u); ctx.closePath(); ctx.fill();
      ctx.restore();
      R.push([130, 200, 950, 460]);
    }
  }
  if (set === 'stairs' && t >= FINAL_TITLE_T()) R.push([110, 220, 970, 760]);
  for (const r of R) RESERVED.push(r);
  return null;
}
const FINAL_TITLE_T = () => EV.sigueme - 0.1;
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { five: 'cream', cage: 'red', exacto: 'dark' };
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
  if (bg === 'cream') return { base: PK.coal, mag: PK.mag, cyan: PK.mag, fire: PK.coal, hl: true, serif: PK.mag, shadow: null };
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
  const one = !P.serif && P.words.length === 1, size = P.serif ? 96 : one ? (/CONSTRUYENDO|SIMPLEMENTE|ACOMPAÑADO|PROYECTOS|GIMNASIOS|INVIERTE|ADIVINA|DIRECTO|PERSONAS/.test(b.text) ? 160 : 190) : 118;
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
// ------------------------------------------------------------------ el cierre: SIN DRAMA · SIN ODIO (crema) / CAMBIA DE MESA (oro sobre barra roja)
function finalTitle(t, fr) {
  const t0 = FINAL_TITLE_T(); if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 330); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 92px ${SANS}`; ctx.letterSpacing = '2px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s1 = Math.min(1, 800 / ctx.measureText('SIN DRAMA · SIN ODIO').width); ctx.scale(s1, s1);
  ctx.fillStyle = 'rgba(8,9,12,0.85)'; ctx.fillText('SIN DRAMA · SIN ODIO', 6, 6); ctx.fillStyle = PK.cream; ctx.fillText('SIN DRAMA · SIN ODIO', 0, 0);
  ctx.letterSpacing = '0px'; ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 560); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.mag; ctx.fillRect(-415, -125, 830, 250); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.strokeRect(-415, -125, 830, 250);
  ctx.font = `900 124px ${SANS}`; ctx.letterSpacing = '-3px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 780 / ctx.measureText('DE MESA').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.coal; ctx.fillText('CAMBIA', 6, -50); ctx.fillText('DE MESA', 6, 72); ctx.fillStyle = PK.gold; ctx.fillText('CAMBIA', 0, -56); ctx.fillText('DE MESA', 0, 66); ctx.letterSpacing = '0px';
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false, LAST_J = null;
const GRADE = { table: '#eef2ff', table2: '#eef2ff', newt: '#fff8ee', stairs: '#fff6e4' };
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
  if (set === 'table') { const p = S(V3(TB_X1 - 0.3, TB_TOP + 0.05, TB_ZC)); if (p[2] < 1) hl.push([p[0], p[1], 300, '0,229,255', 0.2 * smooth(prog(t, PLAN_DOWN, PLAN_ON))]); const al = win(t, EV.prendes - 0.05, EV.sales - 0.2, 0.15); if (al > 0) { const q = S(ALARM.position); if (q[2] < 1) hl.push([q[0], q[1], 700, '255,30,30', al * (0.25 + 0.2 * Math.sin(t * 15))]); } }
  if (set === 'table2' && t >= RISE0()) { const p = S(V3(DOOR_X + 0.3, 1.2, 0)); if (p[2] < 1) hl.push([p[0], p[1], 800, '127,246,255', 0.25 * smooth(prog(t, RISE0(), RISE1()))]); }
  if (set === 'newt') { const p = S(V3(NEW_X + 0.55, NT_TOP + 0.05, -0.45)); if (p[2] < 1) hl.push([p[0], p[1], 360, '0,229,255', 0.16]); }
  if (set === 'stairs') { const p = S(V3(ST_X0 + ST_N * ST_RUN + 2.5, ST_N * ST_RISE + 1.6, -2.5)); if (p[2] < 1) hl.push([p[0], p[1], 900, '255,200,90', 0.25 + 0.15 * smooth(prog(t, EV.arriba, EV.arriba + 0.6))]); }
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
  for (const [tt, c] of [[T.FIVE, '245,240,232'], [EV.exacto, '229,28,35'], [T.DROP, '255,183,3'], [EV.jaula - 0.3, '255,183,3'], [EV.hand, '0,229,255'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr, LAST_J); if (o) RESERVED.push(o); }
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return null; };
  const bdg = (txt, rot, cr, t0, sc = 1) => { const y = bY(60); if (y) RESERVED.push(badge(txt, TEXT_X, y, rot, cr, t0, t, fr, sc)); };
  if (set === 'table' && t >= EV.excusas && t < EV.jalan - 0.1) bdg('[ SIN EXCUSAS ]', -0.02, true, EV.excusas, 0.85);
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
window.__dbg = () => ({ PL, camera, heroAt, scene, THREE, V3, EV, SUBS, J: () => LAST_J, setAt, HX_T, TB_X1, NT_X0, ST_X0, MOCK_J: () => MOCK_J });
window.__ready = true;
