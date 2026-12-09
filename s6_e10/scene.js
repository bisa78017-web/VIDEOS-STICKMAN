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

// ------------------------------------------------------------------ paleta T6 E10 GRAN FINAL (negro total, rojo alarma, amarillo eléctrico, violeta neón, papel crema + oro kintsugi)
// claves de color del póster: mag = rojo alarma, cyan = violeta neón (más claro para leerse sobre negro), fire = amarillo eléctrico; gold = oro kintsugi
const PK = { coal: '#07070B', mag: '#FF1E27', fire: '#FFE600', cyan: '#B57BFF', violet: '#9D4EDD', cream: '#F5F0E8', gold: '#FFB703', yellow: '#FFE600', red: '#FF1E27', green: '#9D4EDD', orange: '#FF1E27', blue: '#9D4EDD', lime: '#FFE600', turq: '#9D4EDD', magenta: '#FF1E27', white: '#FFFFFF' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const ROOM_X = 0, CAL_X = 80, TOP_X = 160;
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



// ------------------------------------------------------------------ T6 E10: el cuarto violeta (cama, espejo del «yo de mañana», mesa alta con el celular y la laptop, el bloque MAÑANA con su cadena),
// el cielo negro-violeta con el calendario infinito que se quema y el monolito dorado HOY, y la plataforma de oro del amanecer multicolor
const serifTex = (txt, w = 512, h = 160, bg = '#F5F0E8', c = '#07070B') => flatTex((g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = c; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = c; g.font = `italic 700 ${Math.round(h * 0.5)}px "Liberation Serif", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const s = Math.min(1, (w - 40) / g.measureText(txt).width); g.save(); g.translate(w / 2, h / 2 + 4); g.scale(s, s); g.fillText(txt, 0, 0); g.restore(); }, w, h);
// página de calendario: cabecera roja con el nombre, número enorme, anillas
function calPage(g, w, h, head, num, sub = '') {
  g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#FF1E27'; g.fillRect(0, 0, w, h * 0.24);
  g.fillStyle = '#07070B'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(w * (0.15 + k * 0.175), h * 0.03, w * 0.025, 0, 7); g.fill(); }
  g.fillStyle = '#F5F0E8'; g.font = `900 ${Math.round(h * 0.13)}px "DejaVu Sans", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  { const s = Math.min(1, (w * 0.88) / g.measureText(head).width); g.save(); g.translate(w / 2, h * 0.135); g.scale(s, s); g.fillText(head, 0, 0); g.restore(); }
  g.fillStyle = '#07070B'; g.font = `900 ${Math.round(h * 0.5)}px "DejaVu Sans", sans-serif`; { const s = Math.min(1, (w * 0.86) / g.measureText(num).width); g.save(); g.translate(w / 2, h * 0.6); g.scale(s, s); g.fillText(num, 0, 0); g.restore(); }
  if (sub) { g.fillStyle = '#FF1E27'; g.font = `italic 700 ${Math.round(h * 0.08)}px "Liberation Serif", serif`; g.fillText(sub, w / 2, h * 0.9); }
  g.strokeStyle = 'rgba(7,7,11,0.25)'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4);
}

const softBox = (grp, mat, x0, x1, y0, y1, z0, z1, r = 0.06) => { const m = box(grp, mat, x0, x1, y0, y1, z0, z1); m.geometry.dispose(); m.geometry = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, 4, 2, 4); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { const dx = Math.abs(p.getX(i)) / ((x1 - x0) / 2), dz = Math.abs(p.getZ(i)) / ((z1 - z0) / 2); p.setY(i, y - r * (dx * dx + dz * dz) * 0.5); } } m.geometry.computeVertexNormals(); return m; };
// ================================================================== EL CUARTO VIOLETA
const ROOM_G = new THREE.Group(); scene.add(ROOM_G);
const RW_X0 = ROOM_X - 4.0, RW_X1 = ROOM_X + 3.3, RW_Z = -2.6, RH = 3.0;
const MIR_X0 = ROOM_X + 1.45, MIR_X1 = ROOM_X + 2.85, MIR_XC = ROOM_X + 2.15, MIR_Y0 = 0.12, MIR_Y1 = 2.35, AL_Z = -4.8;   // el espejo en la pared del fondo; detrás, el «mundo de mañana»
const HX_M = ROOM_X + 1.12, MZ = -1.45, BEAN = [ROOM_X + 0.74, -1.58], BEAN_R = [ROOM_X + 2.3, -3.75];             // el héroe frente al espejo; su puf; el puf del reflejo
const BED_X0 = RW_X0 + 0.15, BED_X1 = ROOM_X - 1.85, BED_Z0 = -1.95, BED_Z1 = -0.55, BED_TOP = 0.56, LIE_Z = -0.95;
const DESK_X0 = ROOM_X - 0.45, DESK_X1 = ROOM_X + 0.25, DESK_Z0 = -1.1, DESK_Z1 = -0.45, DESK_TOP = 1.0;      // la mesa alta (de pie) del celular y la laptop
const HX_C = ROOM_X - 0.88, ANCH = [ROOM_X - 1.45, 0.05];                                                      // el héroe en la mesa alta; el bloque MAÑANA
let ALARMC = null, PHONE_R = null, LAPTOP = null, CAPE_F = null; const ROOM_NEON = [];
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), stdM('#ffffff', { map: tiled(T_WOOD, 8, 5), color: col('#4a3a5a'), roughness: 0.55 })); fl.rotation.x = -Math.PI / 2; fl.position.set(ROOM_X + 1, 0, -1); ROOM_G.add(fl);
  // paredes violeta oscuro con papel de rayas; zócalo; techo
  const wp = flatTex((g, w, h) => { g.fillStyle = '#1c1030'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = x % 64 ? '#20123a' : '#180c2a'; g.fillRect(x, 0, 32, h); } const r = mulberry32(8); for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.15})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 60, 10 + r() * 40, 0, 0, 7); g.fill(); } }, 512, 512);
  wp.wrapS = wp.wrapT = THREE.RepeatWrapping; wp.repeat.set(5, 2);
  const wallM = stdM('#ffffff', { map: wp, roughness: 0.85 });
  box(ROOM_G, wallM, RW_X0, MIR_X0 - 0.12, 0, RH, RW_Z - 0.2, RW_Z); box(ROOM_G, wallM, MIR_X1 + 0.12, RW_X1, 0, RH, RW_Z - 0.2, RW_Z);
  box(ROOM_G, wallM, MIR_X0 - 0.12, MIR_X1 + 0.12, MIR_Y1 + 0.12, RH, RW_Z - 0.2, RW_Z); box(ROOM_G, wallM, MIR_X0 - 0.12, MIR_X1 + 0.12, 0, MIR_Y0 - 0.1, RW_Z - 0.2, RW_Z);
  box(ROOM_G, wallM, RW_X0 - 0.2, RW_X0, 0, RH, RW_Z, 1.8); box(ROOM_G, wallM, RW_X1, RW_X1 + 0.2, 0, RH, RW_Z, 1.8);
  box(ROOM_G, stdM('#0c0716'), RW_X0, MIR_X0 - 0.12, 0, 0.12, RW_Z, RW_Z + 0.04); box(ROOM_G, stdM('#0c0716'), MIR_X1 + 0.12, RW_X1, 0, 0.12, RW_Z, RW_Z + 0.04); box(ROOM_G, stdM('#08050e'), RW_X0 - 0.2, RW_X1 + 0.2, RH, RH + 0.1, AL_Z, 1.8);
  // marco del espejo: oro viejo + tubo de neón violeta
  const fr = stdM('#b8902a', { metalness: 0.8, roughness: 0.3, emissive: col('#3a2400'), emissiveIntensity: 0.3 }), fz0 = RW_Z - 0.02, fz1 = RW_Z + 0.08;
  box(ROOM_G, fr, MIR_X0 - 0.12, MIR_X1 + 0.12, MIR_Y0 - 0.12, MIR_Y0, fz0, fz1); box(ROOM_G, fr, MIR_X0 - 0.12, MIR_X1 + 0.12, MIR_Y1, MIR_Y1 + 0.12, fz0, fz1);
  box(ROOM_G, fr, MIR_X0 - 0.12, MIR_X0, MIR_Y0, MIR_Y1, fz0, fz1); box(ROOM_G, fr, MIR_X1, MIR_X1 + 0.12, MIR_Y0, MIR_Y1, fz0, fz1);
  const neon = neonM('#c48cff'); for (const [a, b] of [[V3(MIR_X0 - 0.06, MIR_Y0 - 0.06, fz1 + 0.01), V3(MIR_X0 - 0.06, MIR_Y1 + 0.06, fz1 + 0.01)], [V3(MIR_X1 + 0.06, MIR_Y0 - 0.06, fz1 + 0.01), V3(MIR_X1 + 0.06, MIR_Y1 + 0.06, fz1 + 0.01)], [V3(MIR_X0 - 0.06, MIR_Y1 + 0.06, fz1 + 0.01), V3(MIR_X1 + 0.06, MIR_Y1 + 0.06, fz1 + 0.01)]]) ROOM_NEON.push(rod(ROOM_G, neon, a, b, 0.018, 8));
  glowSprite(ROOM_G, MIR_XC, 1.3, RW_Z + 0.2, 2.8, '#9D4EDD', 0.22);
  // detrás del espejo, el «mundo de mañana»: el mismo cuarto en penumbra violeta: piso, paredes, el puf, una lámpara de lava, el póster
  const flR = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.4), stdM('#ffffff', { map: tiled(T_WOOD, 2, 2), color: col('#3a2c4a'), roughness: 0.55 })); flR.rotation.x = -Math.PI / 2; flR.position.set(MIR_XC, 0.001, (RW_Z + AL_Z) / 2); ROOM_G.add(flR);
  box(ROOM_G, wallM, MIR_XC - 1.6, MIR_XC + 1.6, 0, RH, AL_Z - 0.2, AL_Z); box(ROOM_G, wallM, MIR_XC - 1.8, MIR_XC - 1.6, 0, RH, AL_Z, RW_Z - 0.2); box(ROOM_G, wallM, MIR_XC + 1.6, MIR_XC + 1.8, 0, RH, AL_Z, RW_Z - 0.2);
  const bean = (x, z, c, s) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 14), stdM(c, { roughness: 0.9 })); b.scale.set(1.05, 0.62, 1.0); b.position.set(x, 0.25, z); ROOM_G.add(b); const d = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 10), stdM(c, { roughness: 0.9 })); d.scale.set(0.9, 0.7, 0.9); d.position.set(x - s * 0.22, 0.48, z - 0.05); ROOM_G.add(d); };
  bean(BEAN[0], BEAN[1], '#3a1a5a', 1); bean(BEAN_R[0], BEAN_R[1], '#3a1a5a', -1);
  for (const [x, z] of [[MIR_XC + 1.25, AL_Z + 0.45], [ROOM_X + 0.6, -2.3]]) { cyl(ROOM_G, stdM('#c8c0d8', { metalness: 0.8 }), x, 0, 0.12, z, 0.12, 0.09); const lv = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.42, 16), new THREE.MeshStandardMaterial({ color: col('#ff3aa8'), emissive: col('#ff1e78'), emissiveIntensity: 1.2, transparent: true, opacity: 0.85 })); lv.position.set(x, 0.33, z); ROOM_G.add(lv); glowSprite(ROOM_G, x, 0.35, z, 0.8, '#ff3aa8', 0.5); }
  [['mañana', MIR_XC + 0.55, 1.75, 0.1], ['luego', MIR_XC + 0.8, 1.5, -0.12]].forEach(([txt, x, y, rz]) => { const m = plane(ROOM_G, serifTex(txt, 256, 200, '#FFE600', '#07070B'), 0.22, 0.17, x, y, AL_Z + 0.012, 0); m.rotation.z = rz; });
  // el vidrio: tinte violeta y reflejos en diagonal
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(MIR_X1 - MIR_X0, MIR_Y1 - MIR_Y0), new THREE.MeshBasicMaterial({ map: flatTex((g, w, h) => { g.fillStyle = 'rgba(157,78,221,0.18)'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,0.16)'; for (const [x, lw] of [[40, 18], [100, 6], [330, 26], [390, 8]]) { g.lineWidth = lw; g.beginPath(); g.moveTo(x, h); g.lineTo(x + 260, 0); g.stroke(); } }, 512, 768), transparent: true, depthWrite: false, toneMapped: false }));
  glass.position.set(MIR_XC, (MIR_Y0 + MIR_Y1) / 2, RW_Z + 0.03); glass.renderOrder = 10; ROOM_G.add(glass);
  // LA CAMA: cabecera acolchada, colchón, edredón violeta, almohada, sábana arrugada
  box(ROOM_G, stdM('#2a1a3a', { roughness: 0.8 }), BED_X0 - 0.1, BED_X0, 0, 1.25, BED_Z0, BED_Z1);
  for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), stdM('#c48cff', { metalness: 0.6 })); b.position.set(BED_X0 + 0.005, 0.85 + (k % 2) * 0.2, BED_Z0 + 0.3 + k * 0.3); ROOM_G.add(b); }
  box(ROOM_G, darkWood, BED_X0, BED_X1, 0.08, 0.3, BED_Z0, BED_Z1); for (const x of [BED_X0 + 0.05, BED_X1 - 0.05]) for (const z of [BED_Z0 + 0.05, BED_Z1 - 0.05]) box(ROOM_G, darkWood, x - 0.04, x + 0.04, 0, 0.1, z - 0.04, z + 0.04);
  softBox(ROOM_G, stdM('#e8e0f0', { roughness: 0.9 }), BED_X0 + 0.02, BED_X1 - 0.02, 0.3, BED_TOP - 0.04, BED_Z0 + 0.02, BED_Z1 - 0.02, 0.03);
  softBox(ROOM_G, stdM('#5a2a8a', { roughness: 0.95 }), BED_X0 + 0.7, BED_X1 + 0.04, BED_TOP - 0.06, BED_TOP + 0.02, BED_Z0 - 0.01, BED_Z1 + 0.05, 0.05);
  box(ROOM_G, stdM('#5a2a8a', { roughness: 0.95 }), BED_X1 + 0.01, BED_X1 + 0.05, 0.12, BED_TOP, BED_Z0 - 0.01, BED_Z1 + 0.05);
  { const pw = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 10), stdM('#f5f0e8', { roughness: 0.95 })); pw.scale.set(0.8, 0.28, 1.4); pw.position.set(BED_X0 + 0.32, BED_TOP + 0.04, (BED_Z0 + BED_Z1) / 2); ROOM_G.add(pw); }
  // la mesita de noche: el despertador que dice MAÑANA, lámpara, taza, libros sin abrir
  box(ROOM_G, darkWood, BED_X0 + 0.02, BED_X0 + 0.5, 0, 0.55, RW_Z + 0.05, BED_Z0 - 0.08);
  { const [c, g] = canvas(256, 128); ALARMC = { c, g, tex: cvTex(c), last: null }; box(ROOM_G, stdM('#1a1a22', { metalness: 0.5 }), BED_X0 + 0.08, BED_X0 + 0.42, 0.55, 0.72, -2.32, -2.2); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.15), new THREE.MeshBasicMaterial({ map: ALARMC.tex, toneMapped: false })); m.position.set(BED_X0 + 0.25, 0.635, -2.195); ROOM_G.add(m); ALARMC.glow = glowSprite(ROOM_G, BED_X0 + 0.25, 0.64, -2.1, 0.6, '#FF1E27', 0.5); }
  cyl(ROOM_G, stdM('#2a1a3a'), BED_X0 + 0.38, 0.55, 0.62, -2.45, 0.07, 0.06); rod(ROOM_G, metalM, V3(BED_X0 + 0.38, 0.62, -2.45), V3(BED_X0 + 0.38, 0.95, -2.45), 0.01, 6);
  { const sh = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.16, 18, 1, true), stdM('#c48cff', { side: THREE.DoubleSide, emissive: col('#9D4EDD'), emissiveIntensity: 0.5 })); sh.position.set(BED_X0 + 0.38, 1.0, -2.45); ROOM_G.add(sh); glowSprite(ROOM_G, BED_X0 + 0.38, 0.95, -2.4, 0.8, '#c48cff', 0.55); }
  // ventana con la ciudad violeta de noche y la luna
  const night = flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a0418'); gr.addColorStop(1, '#2a0f4a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#f5f0e8'; g.beginPath(); g.arc(w * 0.78, h * 0.22, 26, 0, 7); g.fill(); const r = mulberry32(6); for (let k = 0; k < 50; k++) { g.fillStyle = `rgba(255,255,255,${r() * 0.6})`; g.fillRect(r() * w, r() * h * 0.45, 2, 2); } for (let k = 0; k < 13; k++) { const x = k * w / 13, hh = h * (0.25 + r() * 0.4); g.fillStyle = '#0a0614'; g.fillRect(x, h - hh, w / 13 - 3, hh); for (let j = 0; j < 16; j++) if (r() < 0.42) { g.fillStyle = r() < 0.6 ? '#c48cff' : '#FFE600'; g.globalAlpha = 0.45 + 0.5 * r(); g.fillRect(x + 4 + r() * (w / 13 - 14), h - hh + 6 + r() * (hh - 10), 5, 7); g.globalAlpha = 1; } } }, 512, 384);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.15), basic(col('#ffffff'), { map: night })); win.position.set(ROOM_X - 2.35, 1.95, RW_Z + 0.01); ROOM_G.add(win);
  const wf = stdM('#0c0716', { roughness: 0.5 }); for (const x of [-3.15, -2.35, -1.55]) box(ROOM_G, wf, ROOM_X + x - 0.035, ROOM_X + x + 0.035, 1.37, 2.53, RW_Z, RW_Z + 0.07); for (const y of [1.37, 2.53]) box(ROOM_G, wf, ROOM_X - 3.19, ROOM_X - 1.51, y - 0.035, y + 0.035, RW_Z, RW_Z + 0.08);
  glowSprite(ROOM_G, ROOM_X - 2.35, 1.95, RW_Z + 0.2, 1.6, '#9D4EDD', 0.25);
  // las notas «mañana» pegadas por todas partes, póster LUNES EMPIEZO y un calendario de pared con todo tachado
  [['mañana', -1.15, 1.95, 0.08], ['el lunes', -0.9, 1.72, -0.1], ['en enero', -1.25, 1.55, 0.14], ['mañana sí', -0.78, 1.43, -0.05], ['luego', -1.02, 1.25, 0.1]].forEach(([txt, x, y, rz]) => { const m = plane(ROOM_G, serifTex(txt, 256, 200, '#FFE600', '#07070B'), 0.22, 0.17, ROOM_X + x, y, RW_Z + 0.012, 0); m.rotation.z = rz; });
  plane(ROOM_G, flatTex((g, w, h) => { calPage(g, w, h, 'MAÑANA', '∞', 'sin fecha'); g.strokeStyle = '#FF1E27'; g.lineWidth = 10; g.beginPath(); g.moveTo(20, 80); g.lineTo(w - 20, h - 20); g.moveTo(w - 20, 80); g.lineTo(20, h - 20); g.stroke(); }, 256, 320), 0.42, 0.52, ROOM_X - 0.25, 1.95, RW_Z + 0.012);
  // estante con trofeos de polvo, libros de «disciplina» sin abrir, cables y la tira de neón del techo
  box(ROOM_G, darkWood, ROOM_X + 0.15, ROOM_X + 1.25, 1.75, 1.78, RW_Z + 0.01, RW_Z + 0.28);
  { const r = mulberry32(31); let x = ROOM_X + 0.2; while (x < ROOM_X + 0.85) { const w = 0.04 + r() * 0.05, h = 0.22 + r() * 0.1; box(ROOM_G, stdM(['#9D4EDD', '#FF1E27', '#F5F0E8', '#FFE600', '#2a1046'][Math.floor(r() * 5)], { roughness: 0.7 }), x, x + w, 1.78, 1.78 + h, RW_Z + 0.05, RW_Z + 0.24); x += w + 0.006; } }
  plane(ROOM_G, labelTex([{ t: 'DISCIPLINA', size: 40, y: 40, c: '#07070B' }, { t: '(sin abrir)', size: 30, y: 90, c: '#FF1E27' }], 256, 128, { bg: '#F5F0E8' }), 0.32, 0.16, ROOM_X + 1.05, 1.88, RW_Z + 0.2);
  neonSign(ROOM_G, 'MAÑANA', ROOM_X - 2.35, 2.76, RW_Z + 0.03, 1.1, 0.24, '#c48cff', 140);
  for (const [a, b] of [[V3(RW_X0 + 0.05, RH - 0.05, RW_Z + 0.05), V3(RW_X1 - 0.05, RH - 0.05, RW_Z + 0.05)]]) ROOM_NEON.push(rod(ROOM_G, neonM('#9D4EDD'), a, b, 0.014, 6));
  for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push(V3(ROOM_X - 0.2 + u * 1.6, 0.02 + 0.05 * Math.sin(u * 9 + k), RW_Z + 0.15 + 0.3 * Math.sin(u * 3 + k) + k * 0.08)); } const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.008, 6), stdM('#0a0a10')); ROOM_G.add(tube); }
  // ropa tirada, cajas de pizza, latas
  for (const [x, z, c, s] of [[ROOM_X - 1.2, 0.75, '#2a2a3a', 0.3], [ROOM_X + 1.6, 0.45, '#5a2a8a', 0.22], [ROOM_X + 2.6, -0.2, '#3a3a4a', 0.26]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 8), stdM(c, { roughness: 1 })); m.scale.set(1.4, 0.18, 1.0); m.position.set(x, 0.03, z); ROOM_G.add(m); }
  for (const [x, z, r] of [[ROOM_X - 0.95, -2.1, 0.2], [ROOM_X - 0.8, -2.07, 0.5]]) { const b = box(ROOM_G, stdM('#d8b888', { roughness: 0.9 }), x - 0.2, x + 0.2, 0, 0.04 + 0.02 * r, z - 0.2, z + 0.2); b.rotation.y = r; }
  for (const [x, z] of [[ROOM_X - 0.55, 0.35], [ROOM_X + 2.6, 0.25], [ROOM_X + 0.45, 0.6]]) { const c = cyl(ROOM_G, stdM('#FF1E27', { metalness: 0.7, roughness: 0.3 }), x, 0, 0.12, z, 0.033, 0.033, 12); c.rotation.z = Math.PI / 2; c.position.y = 0.033; }
  // LA MESA ALTA: tablero negro, patas de metal; el celular (pantalla violeta) y la laptop
  box(ROOM_G, stdM('#14101c', { roughness: 0.4 }), DESK_X0, DESK_X1, DESK_TOP - 0.04, DESK_TOP, DESK_Z0, DESK_Z1);
  for (const x of [DESK_X0 + 0.05, DESK_X1 - 0.05]) for (const z of [DESK_Z0 + 0.05, DESK_Z1 - 0.05]) box(ROOM_G, metalM, x - 0.018, x + 0.018, 0, DESK_TOP - 0.04, z - 0.018, z + 0.018);
  { PHONE_R = new THREE.Group(); PHONE_R.position.set(DESK_X0 + 0.16, DESK_TOP + 0.006, -0.62); ROOM_G.add(PHONE_R);
    box(PHONE_R, stdM('#0a0a10', { metalness: 0.6, roughness: 0.3 }), -0.04, 0.04, -0.005, 0.005, -0.075, 0.075);
    const [c, g] = canvas(128, 256); PHONE_R.userData.cv = { c, g, tex: cvTex(c) };
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.14), new THREE.MeshBasicMaterial({ map: PHONE_R.userData.cv.tex, toneMapped: false })); scr.rotation.x = -Math.PI / 2; scr.position.y = 0.0055; PHONE_R.add(scr); PHONE_R.userData.scr = scr;
    PHONE_R.userData.glow = glowSprite(ROOM_G, DESK_X0 + 0.16, DESK_TOP + 0.06, -0.62, 0.5, '#ff3aa8', 0.6); }
  { LAPTOP = new THREE.Group(); LAPTOP.position.set(DESK_X0 + 0.46, DESK_TOP, -0.78); ROOM_G.add(LAPTOP);
    box(LAPTOP, stdM('#c8c0d8', { metalness: 0.7, roughness: 0.3 }), -0.17, 0.17, 0, 0.015, -0.12, 0.12);
    const lid = new THREE.Group(); lid.position.set(0, 0.015, -0.12); LAPTOP.add(lid); LAPTOP.userData.lid = lid;
    box(lid, stdM('#c8c0d8', { metalness: 0.7, roughness: 0.3 }), -0.17, 0.17, 0, 0.23, -0.008, 0);
    const [c, g] = canvas(320, 216); LAPTOP.userData.cv = { c, g, tex: cvTex(c), last: null };
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.205), new THREE.MeshBasicMaterial({ map: LAPTOP.userData.cv.tex, toneMapped: false })); scr.position.set(0, 0.117, 0.002); lid.add(scr);
    LAPTOP.userData.glow = glowSprite(ROOM_G, DESK_X0 + 0.46, DESK_TOP + 0.15, -0.75, 0.9, '#F5F0E8', 0); }
  // EL BLOQUE «MAÑANA»: hierro negro con letras rojas y la argolla
  { const ax = ANCH[0], az = ANCH[1]; box(ROOM_G, stdM('#1a1a22', { metalness: 0.7, roughness: 0.45 }), ax - 0.32, ax + 0.32, 0, 0.36, az - 0.24, az + 0.24);
    box(ROOM_G, stdM('#2a2a34', { metalness: 0.7, roughness: 0.35 }), ax - 0.34, ax + 0.34, 0.33, 0.38, az - 0.26, az + 0.26);
    plane(ROOM_G, labelTex([{ t: 'MAÑANA', size: 92, y: 80, c: '#FF1E27' }, { t: '100 KG', size: 40, y: 150, c: '#8a8a9a' }], 400, 190, { bg: '#1a1a22' }), 0.56, 0.26, ax, 0.18, az + 0.242);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 8, 20), stdM('#8a8aa0', { metalness: 0.9, roughness: 0.25 })); ring.position.set(ax + 0.2, 0.44, az); ROOM_G.add(ring); }
  // la capa desinflada que queda en el piso (aparece al caer)
  { CAPE_F = new THREE.Mesh(new THREE.CircleGeometry(0.34, 9), stdM('#8a2a30', { roughness: 0.95, side: THREE.DoubleSide })); CAPE_F.rotation.x = -Math.PI / 2; CAPE_F.scale.set(1.25, 0.7, 1); CAPE_F.position.set(ROOM_X - 2.05 + 0.35, 0.012, -0.18); CAPE_F.visible = false; ROOM_G.add(CAPE_F); }
  // alfombra violeta, planta, puf
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.4, 40), stdM('#ffffff', { map: flatTex((g, w, h) => { g.fillStyle = '#2a1046'; g.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { g.strokeStyle = k % 2 ? '#9D4EDD' : '#3a1a5a'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, 30 + k * 28, 0, 7); g.stroke(); } }, 512, 512), roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.scale.set(1.3, 0.8, 1); rug.position.set(ROOM_X + 0.2, 0.004, -0.6); ROOM_G.add(rug);
  { const x = RW_X1 - 0.35, z = -0.2; cyl(ROOM_G, stdM('#FF1E27'), x, 0, 0.4, z, 0.16, 0.2, 14); for (let k = 0; k < 9; k++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.9, 4), stdM('#2a5a3a', { roughness: 0.8 })); l.geometry.translate(0, 0.45, 0); l.position.set(x, 0.4, z); l.rotation.set(0.5 * Math.sin(k * 0.8), k * 0.8, 0.5 * Math.cos(k * 0.8)); ROOM_G.add(l); } }
}
const rmKey = new THREE.SpotLight(col('#c8a8ff'), 0, 12, 0.85, 0.6, 1.1); rmKey.position.set(ROOM_X - 0.3, 2.9, 1.2); rmKey.target.position.set(ROOM_X - 0.3, 0.5, -1.0); ROOM_G.add(rmKey, rmKey.target);
const rmMir = plight(ROOM_G, '#b57bff', 0, 6, MIR_XC, 1.5, RW_Z + 0.8), rmRefl = plight(ROOM_G, '#9D4EDD', 0, 5, MIR_XC, 1.8, -3.2), rmWin = plight(ROOM_G, '#6a4aff', 0, 6, ROOM_X - 2.35, 1.9, -2.0),
  rmPhone = plight(ROOM_G, '#ff3aa8', 0, 2.2, DESK_X0 + 0.16, DESK_TOP + 0.3, -0.5), rmLamp = plight(ROOM_G, '#c48cff', 0, 4, BED_X0 + 0.4, 1.0, -2.2), rmCape = plight(ROOM_G, '#FFB703', 0, 6, ROOM_X - 2.0, 1.6, -0.4),
  rmScreen = plight(ROOM_G, '#F5F0E8', 0, 3, DESK_X0 + 0.46, DESK_TOP + 0.3, -0.55);
// la cadena: eslabones de acero violeta-negro entre la argolla del bloque y la muñeca del héroe
const CH_N = 22, CHAIN = [];
{ const m = stdM('#3a3448', { metalness: 0.9, roughness: 0.28, emissive: col('#1a0a2a'), emissiveIntensity: 0.4 });
  for (let k = 0; k < CH_N; k++) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 8, 18), m); l.scale.set(1.35, 1, 1); ROOM_G.add(l); CHAIN.push({ m: l, p: V3(0, 0, 0), v: V3(0, 0, 0), q: new THREE.Quaternion(), w: V3(0, 0, 0) }); } }

// ================================================================== EL CIELO DEL CALENDARIO INFINITO Y EL MONOLITO HOY
const CAL_G = new THREE.Group(); scene.add(CAL_G);
const HX_K = CAL_X - 0.95, MONO_X = CAL_X + 0.95, MONO_Z = -1.55, MONO_W = 1.3, MONO_H = 3.0, MONO_D = 0.45;
let MONOL = null, MONOC = null; const SHEETS3 = [], RUBBLE = [];
function burnSheet(sh, u) {
  // el papel se quema de abajo hacia arriba con el borde incandescente
  const key = Math.round(u * 60); if (sh.last === key) return; sh.last = key;
  const g = sh.g, w = sh.c.width, h = sh.c.height;
  g.clearRect(0, 0, w, h); g.drawImage(sh.base, 0, 0);
  if (u <= 0) { sh.tex.needsUpdate = true; return; }
  const d = g.getImageData(0, 0, w, h), P = d.data, N = sh.noise, uu = u * 1.12;
  for (let i = 0, n = w * h; i < n; i++) {
    const v = N[i];
    if (v < uu - 0.07) P[i * 4 + 3] = 0;
    else if (v < uu - 0.035) { P[i * 4] = 255; P[i * 4 + 1] = 210; P[i * 4 + 2] = 40; }
    else if (v < uu) { P[i * 4] = 255; P[i * 4 + 1] = 60; P[i * 4 + 2] = 20; }
    else if (v < uu + 0.05) { const k = 0.35; P[i * 4] *= k; P[i * 4 + 1] *= k; P[i * 4 + 2] *= k; }
  }
  g.putImageData(d, 0, 0); sh.tex.needsUpdate = true;
}
{
  // la meseta de roca negra-violeta, con grietas y escombros; el borde del acantilado
  const rk = flatTex((g, w, h) => { g.fillStyle = '#1a1424'; g.fillRect(0, 0, w, h); const r = mulberry32(21); for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,40,90' : '5,4,10'},${0.1 + r() * 0.3})`; g.fillRect(r() * w, r() * h, 2 + r() * 10, 2 + r() * 10); } g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 3; for (let k = 0; k < 18; k++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (r() - 0.5) * 80; y += (r() - 0.5) * 80; g.lineTo(x, y); } g.stroke(); } }, 512, 512);
  rk.wrapS = rk.wrapT = THREE.RepeatWrapping; rk.repeat.set(8, 6);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), stdM('#ffffff', { map: rk, roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.position.set(CAL_X, 0, -6); CAL_G.add(fl);
  // grietas luminosas donde sale el monolito
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshBasicMaterial({ map: flatTex((g, w, h) => { const r = mulberry32(5); g.strokeStyle = '#FFB703'; g.shadowColor = '#FFE600'; g.shadowBlur = 16; for (let k = 0; k < 12; k++) { let x = w / 2, y = h / 2; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++) { x += (r() - 0.5) * 70; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); } }, 512, 320), transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }));
  crack.rotation.x = -Math.PI / 2; crack.position.set(MONO_X, 0.01, MONO_Z); CAL_G.add(crack); CAL_G.userData.crack = crack;
  // rocas y escombros alrededor, columnas rotas de un templo viejo
  const rm = stdM('#2a2238', { roughness: 0.95 }), r = mulberry32(77);
  for (let k = 0; k < 26; k++) { const s = 0.12 + r() * 0.45, x = CAL_X - 7 + r() * 14, z = -0.6 - r() * 9; if (Math.abs(x - MONO_X) < 1.2 && Math.abs(z - MONO_Z) < 1.0) continue; if (Math.abs(x - HX_K) < 0.7 && z > -1.2) continue; const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rm); m.position.set(x, s * 0.55, z); m.rotation.set(r() * 3, r() * 3, r() * 3); CAL_G.add(m); }
  for (const [x, z, h, br] of [[CAL_X - 3.6, -3.6, 3.4, 0], [CAL_X - 2.4, -5.8, 2.1, 1], [CAL_X + 3.2, -4.4, 2.8, 0], [CAL_X + 4.6, -2.6, 1.3, 1], [CAL_X - 5.2, -1.8, 1.7, 1]]) {
    const cm = stdM('#3a3048', { roughness: 0.8 }); cyl(CAL_G, cm, x, 0, 0.25, z, 0.42, 0.42, 8); cyl(CAL_G, cm, x, 0.25, h, z, 0.28, 0.3, 14);
    if (!br) cyl(CAL_G, cm, x, h, h + 0.22, z, 0.42, 0.38, 8); else { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.7, 14), cm); c.position.set(x + 0.6, 0.3, z + 0.3); c.rotation.z = Math.PI / 2; c.rotation.y = 0.6; CAL_G.add(c); }
  }
  // hojas de calendario arrancadas tiradas en el suelo (primer plano)
  for (let k = 0; k < 14; k++) { const x = CAL_X - 4 + r() * 7.5, z = 0.2 - r() * 4.5; if (Math.abs(x - HX_K) < 0.45 && z > -0.6) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.35), stdM('#ffffff', { map: flatTex((g, w, h) => calPage(g, w, h, 'MAÑANA', String(1 + (k % 28))), 96, 120), roughness: 0.9, side: THREE.DoubleSide })); m.rotation.set(-Math.PI / 2, 0, r() * 6); m.position.set(x, 0.006 + k * 0.0003, z); CAL_G.add(m); RUBBLE.push(m); }
  // montañas violeta lejanas y niebla
  for (const [z, w, seed, c, y] of [[-60, 140, 11, '#2a1046', -4], [-90, 200, 23, '#1c0a32', -6], [-130, 280, 37, '#12061f', -9]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.25), new THREE.MeshBasicMaterial({ map: ridgeTex(seed, 0.4, 6), color: col(c), transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.position.set(CAL_X, y + w * 0.125, z); m.renderOrder = -4; CAL_G.add(m); }
  for (const [z, y, o] of [[-12, 0.8, 0.35], [-22, 1.5, 0.3], [-34, 2.5, 0.25]]) fogPlane(CAL_G, CAL_X, y, z, 60, 6, '#6a3aa8', o);
  // EL CALENDARIO INFINITO: hojas MAÑANA hasta el horizonte + las tres cercanas LUNES / PRÓXIMO MES / 1 DE ENERO
  const mk = (head, num, sub, x, y, z, s, ry, rz, near) => {
    const [c, g] = canvas(192, 240), [bc, bg] = canvas(192, 240); calPage(bg, 192, 240, head, num, sub);
    const noise = new Float32Array(192 * 240), rr = mulberry32(Math.round(x * 13 + z * 7));
    const lo = Array.from({ length: 9 * 11 }, () => rr());
    for (let j = 0; j < 240; j++) for (let i = 0; i < 192; i++) { const gx = i / 24, gy = j / 24, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy, L = (a, b) => lo[Math.min(10, b) * 9 + Math.min(8, a)], v = lerp(lerp(L(ix, iy), L(ix + 1, iy), fx), lerp(L(ix, iy + 1), L(ix + 1, iy + 1), fx), fy); noise[j * 192 + i] = 0.55 * (j / 240) + 0.45 * v; }
    // (el valor más bajo arde primero: la base de la hoja, que está abajo en el lienzo -> j grande; invertimos)
    for (let i = 0; i < noise.length; i++) noise[i] = 1 - noise[i];
    const sh = { c, g, base: bc, noise, tex: cvTex(c), last: null, head, near };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 1.25), new THREE.MeshBasicMaterial({ map: sh.tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: !near }));
    m.position.set(x, y, z); m.rotation.set(0, ry, rz); m.renderOrder = near ? 2 : 1; CAL_G.add(m); sh.m = m; sh.base0 = V3(x, y, z); sh.glow = glowSprite(CAL_G, x, y - s * 0.3, z + 0.1, s * 1.6, '#FF7A1A', 0); burnSheet(sh, 0); SHEETS3.push(sh); return sh;
  };
  const rr = mulberry32(404);
  for (let k = 0; k < 30; k++) { const ring = Math.floor(k / 10), ang = (k % 10) / 10 * Math.PI * 1.1 - 0.05 + rr() * 0.2, R = 14 + ring * 11 + rr() * 4; const x = CAL_X + 1 + Math.cos(Math.PI - ang) * R * 0.95, z = -6 - Math.sin(ang) * R * 0.75 - ring * 4, y = 4 + ring * 3.5 + rr() * 5; mk('MAÑANA', String(1 + Math.floor(rr() * 30)), k % 3 ? '' : 'algún día', x, y, z, 2.4 + ring * 1.6 + rr(), (rr() - 0.5) * 0.5, (rr() - 0.5) * 0.25, false); }
  mk('LUNES', '7', 'empiezo', CAL_X - 2.1, 3.2, -6.0, 1.7, 0.18, 0.06, true);
  mk('PRÓXIMO MES', '1', 'ahora sí', CAL_X + 0.6, 4.4, -7.6, 1.9, 0.0, -0.05, true);
  mk('ENERO', '1', 'año nuevo, yo nuevo', CAL_X + 3.4, 3.3, -6.2, 1.8, -0.2, 0.05, true);
  // EL MONOLITO HOY: oro kintsugi incandescente con su reloj de las 15:00
  MONOL = new THREE.Group(); MONOL.position.set(MONO_X, 0, MONO_Z); CAL_G.add(MONOL);
  const mm = stdM('#ffffff', { map: T_GOLD, metalness: 0.75, roughness: 0.28, emissive: col('#ffb030'), emissiveIntensity: 0.35, emissiveMap: T_GOLD });
  box(MONOL, mm, -MONO_W / 2, MONO_W / 2, 0, MONO_H, -MONO_D / 2, MONO_D / 2);
  box(MONOL, stdM('#2a1a08', { metalness: 0.8, roughness: 0.4 }), -MONO_W / 2 - 0.08, MONO_W / 2 + 0.08, 0, 0.16, -MONO_D / 2 - 0.08, MONO_D / 2 + 0.08);
  { const [c, g] = canvas(512, 1180); MONOC = { c, g, tex: cvTex(c), last: null }; const face = new THREE.Mesh(new THREE.PlaneGeometry(MONO_W - 0.12, (MONO_W - 0.12) * 1180 / 512), new THREE.MeshBasicMaterial({ map: MONOC.tex, toneMapped: false, transparent: true })); face.position.set(0, MONO_H / 2 + 0.02, MONO_D / 2 + 0.003); MONOL.add(face); }
  MONOL.userData.glow = glowSprite(CAL_G, MONO_X, 1.6, MONO_Z + 0.4, 5.5, '#FFB703', 0);
}
const calKey = new THREE.DirectionalLight(col('#c8a8ff'), 0); calKey.position.set(CAL_X - 4, 6, 5); calKey.target.position.set(CAL_X, 0, -2); CAL_G.add(calKey, calKey.target);
const calMono = plight(CAL_G, '#FFB703', 0, 9, MONO_X, 1.6, MONO_Z + 1.2), calFire = plight(CAL_G, '#FF5A1A', 0, 18, CAL_X, 5, -6), calRim = plight(CAL_G, '#9D4EDD', 0, 10, CAL_X - 3, 2.5, -3);

// ================================================================== LA PLATAFORMA DE ORO DEL AMANECER MULTICOLOR
const TOP_G = new THREE.Group(); scene.add(TOP_G);
const HX_T = TOP_X - 0.2, PLAT_Y = 0.42;
{
  // la plataforma hexagonal de oro kintsugi con escalón, sobre un pico de roca violeta
  const gm = stdM('#ffffff', { map: T_GOLD, metalness: 0.75, roughness: 0.28, emissive: col('#ff9a20'), emissiveIntensity: 0.3, emissiveMap: T_GOLD });
  const hex = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.75, 0.22, 6), gm); hex.position.set(TOP_X, PLAT_Y - 0.11, -0.2); hex.rotation.y = Math.PI / 6; TOP_G.add(hex);
  const hex2 = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.3, 0.2, 6), stdM('#3a2a10', { metalness: 0.6, roughness: 0.4 })); hex2.position.set(TOP_X, PLAT_Y - 0.31, -0.2); hex2.rotation.y = Math.PI / 6; TOP_G.add(hex2);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.018, 6, 6), basic(col('#fff0a0'))); edge.rotation.x = Math.PI / 2; edge.rotation.z = Math.PI / 6; edge.position.set(TOP_X, PLAT_Y + 0.002, -0.2); TOP_G.add(edge);
  const rockM = stdM('#2a1a3a', { roughness: 0.95 }); const spire = new THREE.Mesh(new THREE.ConeGeometry(2.6, 9, 7), rockM); spire.position.set(TOP_X, PLAT_Y - 0.42 - 4.5, -0.2); spire.rotation.x = Math.PI; TOP_G.add(spire);
  // los eslabones rotos que quedaron en la plataforma
  const lm = stdM('#3a3448', { metalness: 0.9, roughness: 0.3 }); for (const [x, z, ry] of [[TOP_X - 1.0, 0.25, 0.4], [TOP_X - 0.82, 0.38, 1.7], [TOP_X + 0.95, 0.45, 2.6]]) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 8, 18), lm); l.scale.set(1.35, 1, 1); l.rotation.set(Math.PI / 2, 0, ry); l.position.set(x, PLAT_Y + 0.012, z); TOP_G.add(l); }
  // mar de nubes y picos en capas (violeta -> rojo -> oro), sol enorme con rayos
  const cl = flatTex((g, w, h) => { const r = mulberry32(9); for (let k = 0; k < 140; k++) { const x = r() * w, y = h * (0.35 + r() * 0.5), rr = 20 + r() * 60, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(255,236,220,${0.3 + r() * 0.3})`); gr.addColorStop(1, 'rgba(255,236,220,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); } }, 1024, 256);
  for (const [z, y, w, c, o] of [[-14, -2.2, 60, '#ffb0c8', 0.85], [-30, -3.5, 110, '#ff8ab0', 0.8], [-55, -5, 180, '#c870ff', 0.75], [6, -2.8, 50, '#ffd0e0', 0.7]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.18), new THREE.MeshBasicMaterial({ map: cl, color: col(c), transparent: true, opacity: o, depthWrite: false, fog: false, toneMapped: false })); m.position.set(TOP_X + 6, y, z); m.renderOrder = -2; TOP_G.add(m); }
  for (const [z, w, seed, c, y] of [[-70, 160, 51, '#6a1a5a', -7], [-100, 220, 63, '#3a0f4a', -9], [-150, 320, 75, '#24083a', -12]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.25), new THREE.MeshBasicMaterial({ map: ridgeTex(seed, 0.42, 7), color: col(c), transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.position.set(TOP_X + 10, y + w * 0.125, z); m.renderOrder = -4; TOP_G.add(m); }
  for (const [x, z, h] of [[TOP_X + 9, -8, 7], [TOP_X - 8, -10, 9], [TOP_X + 16, -14, 11], [TOP_X - 15, -6, 5]]) { const p = new THREE.Mesh(new THREE.ConeGeometry(h * 0.32, h, 6), rockM); p.position.set(x, -3 + h / 2 - 1.5, z); TOP_G.add(p); glowSprite(TOP_G, x, -3 + h - 1.6, z + 0.5, h * 0.3, '#FFB703', 0.25); }
  const sun = new THREE.Mesh(new THREE.CircleGeometry(9, 48), basic(col('#fff4c8'), { fog: false })); sun.position.set(TOP_X + 34, 3.5, -95); sun.lookAt(TOP_X, 1, 0); sun.renderOrder = -3; TOP_G.add(sun);
  glowSprite(TOP_G, TOP_X + 34, 3.5, -94, 70, '#FFE600', 0.55); glowSprite(TOP_G, TOP_X + 34, 3.5, -93, 34, '#fff4c8', 0.8); glowSprite(TOP_G, TOP_X + 34, 2, -90, 120, '#FF1E27', 0.25);
  const rays = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ map: flatTex((g, w, h) => { g.translate(w / 2, h / 2); for (let k = 0; k < 28; k++) { g.rotate(Math.PI * 2 / 28); const gr = g.createLinearGradient(0, 0, w / 2, 0); gr.addColorStop(0, 'rgba(255,240,180,0.55)'); gr.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, -10 - (k % 3) * 8); g.lineTo(w / 2, 10 + (k % 3) * 8); g.closePath(); g.fill(); } }, 1024, 1024), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, opacity: 0.5 }));
  rays.position.set(TOP_X + 34, 3.5, -96); rays.lookAt(TOP_X, 1, 0); rays.renderOrder = -3; TOP_G.add(rays); TOP_G.userData.rays = rays;
  // estandartes de tela a los lados (rojo, amarillo, violeta) ondeando en mástiles de oro
  TOP_G.userData.flags = [];
  for (const [x, z, c] of [[TOP_X - 1.45, -0.95, '#FF1E27'], [TOP_X + 1.35, -1.05, '#FFE600'], [TOP_X - 0.1, -1.7, '#9D4EDD']]) { rod(TOP_G, gm, V3(x, PLAT_Y, z), V3(x, PLAT_Y + 2.6, z), 0.025, 8); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5, 12, 4), stdM(c, { side: THREE.DoubleSide, roughness: 0.8, emissive: col(c), emissiveIntensity: 0.25 })); f.position.set(x + 0.46, PLAT_Y + 2.3, z); TOP_G.add(f); TOP_G.userData.flags.push(f); }
}
const tpKey = new THREE.DirectionalLight(col('#ffe0b0'), 0); tpKey.position.set(TOP_X + 30, 8, -30); tpKey.target.position.set(TOP_X, 0, 0); TOP_G.add(tpKey, tpKey.target);
const tpFill = plight(TOP_G, '#c870ff', 0, 10, TOP_X - 3, 2.5, 3), tpGold = plight(TOP_G, '#FFB703', 0, 6, TOP_X, PLAT_Y + 0.5, 0.6);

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

const T = { END: 66.3, MIRROR: 7.62, CAPE: 13.3, DROP: 24.74, CAL: 25.95, CHECK: 41.5, HOUR: 48.3, CHAIN: 52.42, TOP: 61.62 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['hook', 0], ['mirror', 'MIRROR'], ['cape', 'CAPE'], ['nox', 'DROP'], ['cal', 'CAL'], ['check', 'CHECK'], ['hour', 'HOUR'], ['chain', 'CHAIN'], ['top', 'TOP']];
function setAt(t) { let s = 'hook'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { hook: 1, nox: 1, check: 1 };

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
  // T6 E10: frente al espejo, hundido en el puf con el celular, la pose de superhéroe con capa, flotando, el bajón, el monolito, teclear de pie, el jalón de la cadena
  mirrorLook: { lean: -2, head: -4, ua_l: 6, fa_l: 20, ua_r: -4, fa_r: 22, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  beanPhone: { lean: -24, head: 30, ua_l: 40, fa_l: 86, ua_r: 44, fa_r: 84, th_l: 70, sh_l: -58, th_r: 66, sh_r: -54 },
  hero: { lean: -6, head: -16, ua_l: -40, fa_l: -96, ua_r: 40, fa_r: 96, th_l: -14, sh_l: 0, th_r: 16, sh_r: 0 },
  fly: { lean: 10, head: -18, ua_l: 20, fa_l: 30, ua_r: 165, fa_r: 6, th_l: -10, sh_l: -30, th_r: 20, sh_r: -50 },
  bedSit: { lean: 6, head: 8, ua_l: 30, fa_l: 50, ua_r: 26, fa_r: 56, th_l: 86, sh_l: -84, th_r: 82, sh_r: -80 },
  bedSlumpPh: { lean: -10, head: 26, ua_l: 44, fa_l: 86, ua_r: 46, fa_r: 84, th_l: 86, sh_l: -84, th_r: 82, sh_r: -80 },
  awe: { lean: -8, head: -22, ua_l: 20, fa_l: 40, ua_r: 26, fa_r: 44, th_l: -8, sh_l: 0, th_r: 8, sh_r: 0 },
  reachOut: { lean: 6, head: -10, ua_l: 6, fa_l: 14, ua_r: 112, fa_r: 0, th_l: -8, sh_l: 0, th_r: 10, sh_r: -4 },
  touchMono: { lean: 8, head: -12, ua_l: 10, fa_l: 20, ua_r: 86, fa_r: 8, th_l: -10, sh_l: 0, th_r: 12, sh_r: -4 },
  typeStand: { lean: 14, head: 22, ua_l: 40, fa_l: 74, ua_r: 44, fa_r: 70, th_l: -6, sh_l: 0, th_r: 8, sh_r: 0 },
  slamDown: { lean: 22, head: 20, ua_l: 20, fa_l: 40, ua_r: 78, fa_r: 6, th_l: -10, sh_l: 0, th_r: 12, sh_r: -4 },
  yank: { lean: 30, head: -6, ua_l: -30, fa_l: -10, ua_r: 40, fa_r: 90, th_l: -34, sh_l: -12, th_r: 44, sh_r: -30 },
  heroStand: { lean: -4, head: -12, ua_l: 8, fa_l: 20, ua_r: -6, fa_r: 18, th_l: -10, sh_l: 0, th_r: 12, sh_r: 0 },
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
// ------------------------------------------------------------------ coreografía del héroe (T6 E10): frente al espejo del «yo de mañana» y se hunde en el puf con el celular; dormido en la cama, se despierta con
// capa de superhéroe y flota; SPOILER: cae sentado al borde de la cama y la capa se desinfla; en la meseta mira el calendario infinito que arde y el monolito HOY; toca el monolito;
// en la mesa alta: cierra el celular, teclea, y jala la cadena del bloque MAÑANA hasta reventarla; de pie en la plataforma de oro frente al amanecer
function buildPlans() {}
const BEAN_SIT = () => EV.viendo - 0.05, BEAN_IN = () => EV.viendo + 0.45;
const CAPE_ON = () => EV.superpoderes - 0.05, FLOAT0 = () => EV.magicamente - 0.2, FALL0 = () => EV.spoiler - 0.05, DEFL0 = () => EV.misma2 - 0.2, DEFL1 = () => EV.pereza + 0.35;
const LIE_X = BED_X0 + 1.15, SIT_X = ROOM_X - 2.05, SIT_Z = -0.42, STAND_X = ROOM_X - 0.6, STAND_Z = -0.3;
const YANK0 = () => EV.rompe - 0.05, BRK = () => EV.brk;
// brillo dorado: el falso poder de la capa; el monolito; la cadena rota; la plataforma
function kin(t) {
  if (t >= T.CAPE && t < T.DROP) return 0.85 * smooth(prog(t, CAPE_ON(), CAPE_ON() + 0.3)) * (1 - smooth(prog(t, FALL0(), FALL0() + 0.25)));
  if (t >= T.CAL && t < T.CHECK) return 0.35 * smooth(prog(t, EV.hoy3 - 0.3, EV.hoy3 + 0.5));
  if (t >= T.HOUR && t < T.CHAIN) return 0.4 + 0.3 * smooth(prog(t, EV.esta2 - 0.2, EV.esta2 + 0.4));
  if (t >= T.CHAIN && t < T.TOP) return 0.9 * smooth(prog(t, BRK(), BRK() + 0.3));
  if (t >= T.TOP) return 0.75 + 0.25 * smooth(prog(t, EV.sigueme - 0.2, EV.sigueme + 0.4));
  return 0;
}
const crackAt = (t) => (t >= T.CHAIN ? smooth(prog(t, BRK(), BRK() + 0.4)) : 0);
// la capa: tamaño, viento, gris (desinflada), caída
function capeAt(t) {
  if (t < T.CAPE || t >= T.DROP) return null;
  const amt = easeOut(prog(t, CAPE_ON(), CAPE_ON() + 0.25)); if (amt <= 0) return null;
  const d = smooth(prog(t, DEFL0(), DEFL1()));
  if (d >= 0.999) return null;
  const fall = smooth(prog(t, DEFL1() - 0.25, DEFL1()));
  return { amt: amt * (1 - 0.55 * d), wind: (t < FALL0() ? 0.55 + 0.45 * smooth(prog(t, FLOAT0(), FLOAT0() + 0.4)) : 0.1) * (1 - d), grey: d, fall };
}
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0, grey: 0, db: 0 });
const PHONE_P = () => V3(DESK_X0 + 0.16, DESK_TOP + 0.012, -0.62), KEYS_P = (s) => V3(DESK_X0 + 0.42 + (s === 'r' ? 0.06 : -0.04), DESK_TOP + 0.03, -0.72);
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'mirror') {
    // de pie frente al espejo, esperanzado; ve a su «yo de mañana» tirado con el celular; se deja caer en su propio puf con el celular: idéntico
    const s0 = BEAN_SIT(), s1 = BEAN_IN(); z = MZ; r.fs = 1;
    if (t < s0) {
      x = HX_M; p = breathe(PS.mirrorLook, t, 0.5);
      if (t >= EV.exactamente - 0.1) p = mix(p, breathe({ ...PS.frozen, head: 4 }, t, 0.3), smooth(prog(t, EV.exactamente - 0.1, EV.exactamente + 0.3)));
      y = supportDepth(p) + 0.02; plant(x, 0, z, -0.1, 0.1);
      r.mood = t >= EV.floja - 0.1 ? 'grumpy' : t >= EV.exactamente ? 'shock' : 'excited';
    } else {
      const u = smooth(prog(t, s0, s1)); x = lerp(HX_M, BEAN[0] + 0.08, u); z = lerp(MZ, BEAN[1] + 0.05, u); p = mix(PS.mirrorLook, breathe(PS.beanPhone, t, 0.3), u);
      y = lerp(supportDepth(PS.mirrorLook) + 0.02, 0.44, u) + 0.06 * Math.sin(Math.PI * u);
      r.legW.push({ side: 'r', amt: 1, w: V3(lerp(HX_M + 0.1, BEAN[0] + 0.62, u), 0, z) }, { side: 'l', amt: 1, w: V3(lerp(HX_M - 0.1, BEAN[0] + 0.55, u), 0, z) });
      r.phone = u > 0.5 ? 1 : 0; r.pull = lerp(0.05, 0.25, u); r.mood = 'numb';
    }
  } else if (set === 'cape') {
    // dormido -> se sienta -> SALTA con capa -> flota -> SPOILER: cae sentado al borde de la cama -> la capa se desinfla -> el celular otra vez
    const wake = EV.despertar - 0.1, jump = CAPE_ON(), f0 = FLOAT0(), fall = FALL0();
    if (t < wake) {
      x = LIE_X; y = BED_TOP + 0.07; z = LIE_Z; p = breathe(PS.lie, t, 0.4); r.rot = -Math.PI / 2; r.shadow = 0; r.pull = 0.5; r.mood = 'tired';
    } else if (t < jump) {
      const u = smooth(prog(t, wake, wake + 0.35)); x = LIE_X; z = LIE_Z; r.rot = -Math.PI / 2 * (1 - u); r.shadow = 0; r.pull = 0.5;
      p = mix(PS.lie, breathe(PS.bedUp, t, 0.3), u); y = BED_TOP + 0.07; r.mood = u > 0.5 ? 'shock' : 'tired';
    } else if (t < fall) {
      // el salto: de la cama al suelo en pose de héroe; luego levita
      const u = smooth(prog(t, jump, jump + 0.4)), fl = smooth(prog(t, f0, f0 + 0.6)), hov = 0.32 * fl + 0.04 * Math.sin(t * 2.4) * fl;
      x = lerp(LIE_X, STAND_X, u); z = lerp(LIE_Z, STAND_Z, u); const base = mix(breathe(PS.hero, t, 0.6), breathe(PS.fly, t, 0.5), fl);
      p = u < 1 ? mix(PS.bedUp, base, u) : base; p.lean += 6 * Math.sin(Math.PI * u);
      const yS = supportDepth(base) + 0.02; y = lerp(BED_TOP + 0.07, yS, u) + 0.35 * Math.sin(Math.PI * u) + hov;
      if (fl < 0.05) plant(x, 0, z, -0.16, 0.16); else { r.legW = []; }
      r.shadow = 1 - 0.6 * fl; r.pull = lerp(0.5, 0.08, u); r.mood = t >= EV.ganas ? 'excited' : 'proud';
    } else {
      // SPOILER: cae y se sienta al borde de la cama; la capa se desinfla; se hunde con el celular
      const u = smooth(prog(t, fall, fall + 0.4)); z = lerp(STAND_Z, SIT_Z, u); x = lerp(STAND_X, SIT_X, u);
      const sitP = t >= EV.pereza - 0.1 ? mix(PS.sitTable, breathe(PS.sitPhone, t, 0.3), smooth(prog(t, EV.pereza - 0.1, EV.pereza + 0.3))) : breathe(PS.sitTable, t, 0.3);
      p = mix(PS.fly, sitP, u); y = lerp(supportDepth(PS.fly) + 0.35, BED_TOP + 0.03, u) + 0.12 * Math.sin(Math.PI * u);
      r.legW.push({ side: 'r', amt: u, w: V3(x + 0.5, 0, z) }, { side: 'l', amt: u, w: V3(x + 0.44, 0, z) });
      r.phone = t >= EV.pereza ? 1 : 0; r.pull = 0.12; r.shadow = 0.5; r.mood = t >= EV.pereza ? 'numb' : 'shock';
    }
    r.cape = capeAt(t);
  } else if (set === 'cal' || set === 'hour') {
    if (set === 'cal') {
      // en la meseta: mira el cielo; quiere alcanzar «mañana»; las hojas arden; sube el monolito HOY; señala el reloj de las 15:00
      x = HX_K; z = 0; r.fs = 1;
      p = breathe(PS.awe, t, 0.5);
      if (t >= EV.segundo - 0.3) p = mix(p, breathe(PS.reachOut, t, 0.4), smooth(prog(t, EV.segundo - 0.3, EV.segundo + 0.1)) * (1 - smooth(prog(t, EV.manana10 + 0.2, EV.manana10 + 0.5))));
      if (t >= EV.manana10 + 0.2) p = mix(p, breathe(PS.guard, t, 0.5), smooth(prog(t, EV.manana10 + 0.2, EV.manana10 + 0.5)) * (1 - smooth(prog(t, EV.cada - 0.2, EV.cada + 0.2))));
      if (t >= EV.cada - 0.2) p = mix(p, breathe(PS.watch, t, 0.5), smooth(prog(t, EV.cada - 0.2, EV.cada + 0.2)));
      if (t >= EV.tres - 0.3) p = mix(p, breathe(PS.point, t, 0.4), smooth(prog(t, EV.tres - 0.3, EV.tres)) * (1 - smooth(prog(t, EV.tampoco - 0.2, EV.tampoco + 0.2))));
      if (t >= EV.tampoco - 0.2) p = mix(p, breathe(PS.power, t, 0.5), smooth(prog(t, EV.tampoco - 0.2, EV.tampoco + 0.2)));
      y = supportDepth(p) + 0.02; plant(x, 0, z, -0.12, 0.12);
      r.mood = t >= EV.tampoco ? 'fierce' : t >= EV.tres - 0.2 ? 'fierce' : t >= EV.hoy3 ? 'serene' : t >= EV.manana10 + 0.2 ? 'shock' : t >= EV.segundo - 0.3 ? 'excited' : 'unsure';
    } else {
      // la mano sobre el monolito: «la única hora que tienes garantizada es ESTA»
      x = MONO_X - MONO_W / 2 - 0.62; z = MONO_Z; r.fs = 1;
      p = breathe(PS.touchMono, t, 0.4); r.ikW.push({ side: 'r', amt: 1, w: V3(MONO_X - MONO_W / 2 - 0.005, 1.32, MONO_Z + 0.05) });
      if (t >= EV.esta2 - 0.2) p.head = lerp(p.head, -20, smooth(prog(t, EV.esta2 - 0.2, EV.esta2 + 0.2)));
      y = supportDepth(p) + 0.02; plant(x, 0, z, -0.12, 0.12); r.mood = t >= EV.esta2 ? 'proud' : 'serene';
    }
  } else if (set === 'chain') {
    // en la mesa alta con la cadena en la muñeca: el celular brillando -> lo cierra de un golpe -> teclea -> se endereza -> JALA hacia arriba y la cadena revienta
    x = HX_C; z = -0.65; r.fs = 1;
    const slam0 = EV.pantalla - 0.25, slam1 = EV.pantalla + 0.1, type0 = EV.haz - 0.05, type1 = EV.cumple, y0 = YANK0(), b = BRK();
    if (t < slam0) {
      p = breathe(PS.planDown, t, 0.3); p.head = 30; r.ikW.push({ side: 'r', amt: 1, w: PHONE_P().add(V3(-0.02, 0.01, 0.04)) }, { side: 'l', amt: 0.85, w: V3(DESK_X0 + 0.05, DESK_TOP + 0.01, -0.68) });
      if (t >= EV.incomoda - 0.2) p.head = lerp(30, 2, smooth(prog(t, EV.incomoda - 0.2, EV.incomoda + 0.3)));
      r.mood = t >= EV.hora2 ? 'fierce' : t >= EV.incomoda ? 'unsure' : 'numb';
    } else if (t < type0) {
      const u = prog(t, slam0, slam1), lift = Math.sin(Math.PI * clamp(u * 1.4)) * (u < 0.7 ? 1 : 0);
      p = breathe(PS.slamDown, t, 0.3); r.ikW.push({ side: 'r', amt: 1, w: PHONE_P().add(V3(0, 0.02 + 0.32 * lift, 0.04)) });
      r.mood = 'fierce';
    } else if (t < type1) {
      p = breathe(PS.typeStand, t, 0.2); const k = Math.floor(t * 12);
      for (const s of ['r', 'l']) r.ikW.push({ side: s, amt: 1, w: KEYS_P(s).add(V3(0, 0.02 * ((k + (s === 'r' ? 1 : 0)) % 2), 0)) });
      r.mood = 'focus';
    } else if (t < y0) {
      p = breathe(PS.heroStand, t, 0.4); r.mood = 'fierce';
    } else if (t < b) {
      // el jalón: el brazo encadenado sube con todo, piernas abiertas, el cuerpo tiembla
      const u = smooth(prog(t, y0, y0 + 0.35)); p = mix(PS.heroStand, { ...PS.fistUp, lean: -4 + 3 * Math.sin(t * 40), th_l: -20, th_r: 22 }, u); r.mood = 'shout';
      r.ikW.push({ side: 'r', amt: u, w: V3(HX_C - 0.4 + 0.006 * Math.sin(t * 50), 2.12, -0.62) });
    } else {
      p = breathe({ ...PS.fistUp, th_l: -16, th_r: 18 }, t, 0.5); r.mood = t >= b + 0.15 ? 'excited' : 'shout';
      r.ikW.push({ side: 'r', amt: 1, w: V3(HX_C - 0.4, 2.12 + 0.04 * (1 - Math.exp(-(t - b) * 4)), -0.62) });
    }
    if (t >= y0) r.fs = -1; // se gira hacia la argolla y jala hacia arriba: la cadena queda a su lado, nunca sobre la cara
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.13, 0.13);
    r.chain = 1;
  } else if (set === 'top') {
    // de pie en la plataforma de oro frente al amanecer; el puño en alto con «sígueme»
    x = HX_T; z = 0; r.fs = 1;
    p = breathe(PS.heroStand, t, 0.5);
    if (t >= EV.sigueme - 0.2) p = mix(p, breathe(PS.fistUp, t, 0.4), smooth(prog(t, EV.sigueme - 0.2, EV.sigueme + 0.2)));
    y = PLAT_Y + supportDepth(p) + 0.02; plant(x, PLAT_Y, z, -0.12, 0.12); r.mood = t >= EV.sigueme ? 'fierce' : 'serene';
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
    pre: (Jp) => { if (act.shadow) contactShadow(Jp, act.shadow * (act.alpha ?? 1)); if (act.cape) cape2D(Jp, ppm, act.cape, t, act.fs); },
    post: (Jp, k, ff) => {
      Jp.f = ff; style.face(Jp, k, ff);
      if (act.spark > 0.01) spark2D(Jp, ppm, act.spark);
      if (act.fire > 0.01) fire2D(Jp, ppm, act.fire, t);
      if (act.hammer) hammer2D(Jp, ppm);
      if (act.pen) pencil2D(Jp, ppm);
      if (act.db) dumbbell2D(Jp, ppm);
      if (act.sign) sign2D(Jp, ppm);
      if (act.cables) cables2D(Jp, ppm, act.cables, t, pl);
      if (act.phone) phone2D(Jp, ppm, t, act.phone);
      if (act.chain) shackle2D(Jp, ppm);
      if (act.cape && act.cape.grey < 0.35 && act.cape.amt > 0.5) emblem2D(Jp, ppm, 1 - act.cape.grey / 0.35);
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

// ------------------------------------------------------------------ utilería 2D pegada al personaje: la capa (detrás del cuerpo), el rayo del pecho, el celular, el grillete
function cape2D(J, ppm, c, t, fs) {
  const bx = -fs, a = 0.22 + 1.05 * c.wind + (0.1 + 0.12 * c.wind) * Math.sin(t * 9.5) * (1 - c.grey);
  const d = [bx * Math.sin(a), Math.cos(a)], n = [d[1], -d[0]];
  const drop = c.fall * Math.abs(J.hip[1] - J.neck[1]) * 1.6;
  const nk = [J.neck[0] + bx * 0.012 * ppm, J.neck[1] + 0.02 * ppm + drop], L = 0.8 * ppm * c.amt * (1 - 0.35 * c.grey), w0 = 0.11 * ppm, w1 = 0.36 * ppm * c.amt;
  const P = (s, u) => { const w = lerp(w0, w1, u), wav = (0.03 * ppm) * Math.sin(u * 5 + t * 11) * (0.3 + c.wind) * (1 - c.grey); return [nk[0] + d[0] * L * u + n[0] * (s * w / 2 + wav), nk[1] + d[1] * L * u + n[1] * (s * w / 2 + wav)]; };
  ctx.save(); ctx.globalAlpha *= 1 - c.fall;
  const col1 = lerpHex('#FF1E27', '#6a6a72', c.grey), col2 = lerpHex('#a80a14', '#4a4a52', c.grey);
  ctx.beginPath(); const L0 = P(-1, 0); ctx.moveTo(L0[0], L0[1]);
  for (let i = 1; i <= 10; i++) { const q = P(-1, i / 10); ctx.lineTo(q[0], q[1]); }
  for (let i = 0; i <= 12; i++) { const u = i / 12, s = lerp(-1, 1, u), w = w1, wav = 0.04 * ppm * Math.sin(u * 9 + t * 13) * (0.2 + c.wind) * (1 - c.grey * 0.5) + (c.grey > 0 ? 0.03 * ppm * Math.sin(u * 17) * c.grey : 0); ctx.lineTo(nk[0] + d[0] * (L + wav) + n[0] * s * w / 2, nk[1] + d[1] * (L + wav) + n[1] * s * w / 2); }
  for (let i = 10; i >= 0; i--) { const q = P(1, i / 10); ctx.lineTo(q[0], q[1]); }
  ctx.closePath();
  const g = ctx.createLinearGradient(nk[0] + n[0] * w1, nk[1] + n[1] * w1, nk[0] - n[0] * w1, nk[1] - n[1] * w1); g.addColorStop(0, col1); g.addColorStop(1, col2);
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = Math.max(3, 0.012 * ppm); ctx.strokeStyle = '#07070B'; ctx.lineJoin = 'round'; ctx.stroke();
  // pliegues
  ctx.strokeStyle = 'rgba(7,7,11,0.35)'; ctx.lineWidth = Math.max(2, 0.006 * ppm);
  for (const s of [-0.4, 0.15, 0.6]) { ctx.beginPath(); const a0 = P(s, 0.15), a1 = P(s * 1.1, 0.95); ctx.moveTo(a0[0], a0[1]); ctx.quadraticCurveTo((a0[0] + a1[0]) / 2 + n[0] * 0.03 * ppm * Math.sin(t * 7 + s * 4), (a0[1] + a1[1]) / 2, a1[0], a1[1]); ctx.stroke(); }
  ctx.restore();
}
function emblem2D(J, ppm, a) {
  const x = lerp(J.neck[0], J.hip[0], 0.32), y = lerp(J.neck[1], J.hip[1], 0.32), s = 0.075 * ppm;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, s * 1.1, 0, 7); ctx.fillStyle = '#FF1E27'; ctx.fill(); ctx.lineWidth = Math.max(2, 0.008 * ppm); ctx.strokeStyle = '#07070B'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-0.15 * s, -0.85 * s); ctx.lineTo(0.45 * s, -0.85 * s); ctx.lineTo(0.05 * s, -0.1 * s); ctx.lineTo(0.5 * s, -0.1 * s); ctx.lineTo(-0.35 * s, 0.95 * s); ctx.lineTo(-0.05 * s, 0.15 * s); ctx.lineTo(-0.5 * s, 0.15 * s); ctx.closePath();
  ctx.fillStyle = '#FFE600'; ctx.fill(); ctx.stroke(); ctx.restore();
}
function phone2D(J, ppm, t, on = 1) {
  const hx = (J.ha_l[0] + J.ha_r[0]) / 2, hy = (J.ha_l[1] + J.ha_r[1]) / 2, w = 0.075 * ppm, h = 0.14 * ppm;
  ctx.save(); ctx.translate(hx, hy - h * 0.2); ctx.rotate(-0.35 * (J.f || 1));
  ctx.fillStyle = '#05050a'; rrect(ctx, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 6); ctx.fill();
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#ff3aa8'); g.addColorStop(1, '#6a2aff'); ctx.fillStyle = g; rrect(ctx, -w / 2, -h / 2, w, h, 4); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let k = 0; k < 3; k++) ctx.fillRect(-w * 0.35, -h * 0.35 + ((k * h * 0.3 + t * h * 1.6) % (h * 0.8)), w * 0.7, h * 0.08);
  ctx.globalCompositeOperation = 'lighter'; const R = ppm * 0.22, gg = ctx.createRadialGradient(0, 0, 0, 0, 0, R); gg.addColorStop(0, 'rgba(255,60,170,0.45)'); gg.addColorStop(1, 'rgba(157,78,221,0)'); ctx.fillStyle = gg; ctx.fillRect(-R, -R, R * 2, R * 2);
  ctx.restore();
}
function shackle2D(J, ppm) {
  const [x, y] = J.ha_r, el = J.el_r, a = Math.atan2(y - el[1], x - el[0]), r = 0.03 * ppm;
  ctx.save(); ctx.translate(lerp(el[0], x, 0.82), lerp(el[1], y, 0.82)); ctx.rotate(a);
  ctx.fillStyle = '#2a2632'; ctx.strokeStyle = '#07070B'; ctx.lineWidth = Math.max(2, 0.008 * ppm); rrect(ctx, -r * 0.9, -r, r * 1.8, r * 2, r * 0.4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(196,140,255,0.8)'; ctx.fillRect(-r * 0.7, -r * 0.8, r * 1.4, r * 0.3); ctx.restore();
}

// ------------------------------------------------------------------ pantallas: el despertador MAÑANA, el celular de la mesa, la laptop, la cara del monolito HOY
function drawAlarm(t) {
  const blink = Math.floor(t * 2) % 2, key = blink; if (ALARMC.last === key) return; ALARMC.last = key;
  const g = ALARMC.g; g.fillStyle = '#0a0406'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#FF1E27'; g.font = `900 52px ${W_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MAÑANA', 128, 46);
  g.font = `bold 40px "DejaVu Sans Mono", monospace`; g.fillText(blink ? '07:00' : '07 00', 128, 98); ALARMC.tex.needsUpdate = true;
}
function drawPhoneR(t, on) {
  const C = PHONE_R.userData.cv, g = C.g, key = on ? Math.floor(t * 12) : -1; if (C.last === key) return; C.last = key;
  if (!on) { g.fillStyle = '#05050a'; g.fillRect(0, 0, 128, 256); C.tex.needsUpdate = true; return; }
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ff3aa8'); gr.addColorStop(1, '#6a2aff'); g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
  for (let k = 0; k < 5; k++) { const y = (k * 52 + t * 90) % 260 - 10; g.fillStyle = 'rgba(255,255,255,0.85)'; rrect(g, 10, y, 108, 36, 8); g.fill(); g.fillStyle = '#6a2aff'; g.fillRect(18, y + 8, 20, 20); g.fillStyle = '#888'; g.fillRect(44, y + 10, 64, 6); g.fillRect(44, y + 22, 44, 6); }
  C.tex.needsUpdate = true;
}
function drawLaptop(t, open, typing) {
  const C = LAPTOP.userData.cv, g = C.g, n = Math.floor(clamp(typing) * 9), key = (open > 0.5 ? 1 : 0) + ':' + n + ':' + (Math.floor(t * 3) % 2); if (C.last === key) return; C.last = key;
  g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, 320, 216); g.fillStyle = '#FF1E27'; g.fillRect(0, 0, 320, 34); g.fillStyle = '#F5F0E8'; g.font = `900 22px ${W_FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('MI PROYECTO · HOY', 12, 18);
  for (let k = 0; k < n; k++) { g.fillStyle = k % 3 === 2 ? '#9D4EDD' : '#07070B'; g.fillRect(14, 48 + k * 18, 120 + ((k * 73) % 160), 8); }
  if (Math.floor(t * 3) % 2) { g.fillStyle = '#07070B'; g.fillRect(14 + (n ? 120 + (((n - 1) * 73) % 160) + 6 : 0), 44 + Math.max(0, n - 1) * 18, 4, 16); }
  C.tex.needsUpdate = true;
}
function drawMono(t, set) {
  const tres = EV.tres, sec = Math.floor(t * 2), ring = set === 'hour' ? smooth(prog(t, EV.esta2 - 0.15, EV.esta2 + 0.5)) : 0;
  const set15 = t >= tres, key = (set15 ? 'S' : Math.floor(t * 12)) + ':' + (set === 'hour' ? sec : 0) + ':' + Math.round(ring * 20);
  if (MONOC.last === key) return; MONOC.last = key;
  const g = MONOC.g, w = 512, h = 1180; g.clearRect(0, 0, w, h);
  // placa oscura con HOY grabado en oro
  g.fillStyle = 'rgba(20,12,4,0.88)'; rrect(g, 34, 40, w - 68, 300, 20); g.fill(); g.strokeStyle = '#ffe9a0'; g.lineWidth = 6; rrect(g, 34, 40, w - 68, 300, 20); g.stroke();
  g.font = `900 250px ${W_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#07070B'; g.strokeText('HOY', w / 2, 196); const gg = g.createLinearGradient(0, 80, 0, 300); gg.addColorStop(0, '#fff6c8'); gg.addColorStop(1, '#FFB703'); g.fillStyle = gg; g.fillText('HOY', w / 2, 196);
  // la esfera del reloj
  const cx = w / 2, cy = 640, R = 200;
  g.fillStyle = '#F5F0E8'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.lineWidth = 16; g.strokeStyle = '#07070B'; g.stroke();
  if (ring > 0) { g.lineWidth = 26; g.strokeStyle = '#FFE600'; g.beginPath(); g.arc(cx, cy, R - 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ring); g.stroke(); }
  g.fillStyle = '#07070B'; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.save(); g.translate(cx + Math.sin(a) * (R - 26), cy - Math.cos(a) * (R - 26)); g.rotate(a); g.fillRect(-5, -16, 10, k % 3 ? 22 : 34); g.restore(); }
  g.font = `900 46px ${W_FONT}`; for (const [k, s] of [[0, '12'], [3, '3'], [6, '6'], [9, '9']]) { const a = k / 12 * Math.PI * 2; g.fillText(s, cx + Math.sin(a) * (R - 78), cy - Math.cos(a) * (R - 78) + 2); }
  const spin = set15 ? 0 : t * 9, hA = set15 ? Math.PI / 2 : spin * 0.4, mA = set15 ? 0 : spin * 4.8;
  const hand = (a, L, wd, c) => { g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = c; rrect(g, -wd / 2, -L, wd, L + 20, wd / 2); g.fill(); g.restore(); };
  hand(hA, R * 0.52, 22, '#07070B'); hand(mA, R * 0.8, 14, '#07070B');
  if (set === 'hour') hand(sec * Math.PI / 30, R * 0.85, 5, '#FF1E27');
  g.fillStyle = '#FF1E27'; g.beginPath(); g.arc(cx, cy, 14, 0, 7); g.fill();
  // la lectura digital
  g.fillStyle = 'rgba(10,6,4,0.92)'; rrect(g, 70, 900, w - 140, 170, 16); g.fill(); g.strokeStyle = '#ffe9a0'; g.lineWidth = 5; rrect(g, 70, 900, w - 140, 170, 16); g.stroke();
  g.font = `bold 128px "DejaVu Sans Mono", monospace`; g.fillStyle = set15 ? '#FF1E27' : '#5a1a1a'; g.fillText(set15 ? '15:00' : '--:--', w / 2, 990);
  MONOC.tex.needsUpdate = true;
}

// ------------------------------------------------------------------ el mundo de cada decorado
const burnU = (t, k, sh) => {
  if (sh.head === 'LUNES') return prog(t, EV.lunes - 0.05, EV.lunes + 1.0);
  if (sh.head === 'PRÓXIMO MES') return prog(t, EV.mes - 0.15, EV.mes + 0.9);
  if (sh.head === 'ENERO') return prog(t, EV.enero - 0.1, EV.enero + 1.0);
  const t0 = EV.manana10 - 0.2 + 1.1 * ((k * 0.37) % 1); return prog(t, t0, t0 + 1.5);
};
function updateWorld(t, set) {
  const room = set === 'mirror' || set === 'cape' || set === 'chain', cal = set === 'cal' || set === 'hour';
  ROOM_G.visible = room; CAL_G.visible = cal; TOP_G.visible = set === 'top';
  if (room) {
    drawAlarm(t); ALARMC.glow.material.opacity = 0.35 + 0.15 * (Math.floor(t * 2) % 2);
    ROOM_NEON.forEach((m, k) => { m.material.color.set(Math.sin(t * 23 + k) > 0.97 ? '#5a3a8a' : '#c48cff'); });
    CAPE_F.visible = set === 'cape' && t >= DEFL1() - 0.08; if (CAPE_F.visible) { const u = easeOut(prog(t, DEFL1() - 0.08, DEFL1() + 0.25)); CAPE_F.scale.set(1.25 * (0.6 + 0.4 * u), 0.7 * (0.6 + 0.4 * u), 1); }
    // la mesa alta: el celular brillando, cerrado de un golpe; la laptop que se abre
    const slam = set === 'chain' ? smooth(prog(t, EV.pantalla - 0.02, EV.pantalla + 0.12)) : 0, on = slam < 0.5;
    drawPhoneR(t, on); PHONE_R.rotation.z = Math.PI * slam; PHONE_R.position.y = DESK_TOP + 0.006 + 0.012 * Math.sin(Math.PI * slam); PHONE_R.userData.glow.material.opacity = on ? 0.55 + 0.1 * Math.sin(t * 5) : 0;
    const open = set === 'chain' ? smooth(prog(t, EV.haz - 0.35, EV.haz + 0.1)) : 0; LAPTOP.userData.lid.rotation.x = lerp(Math.PI / 2 - 0.02, -0.25, open);
    drawLaptop(t, open, set === 'chain' ? prog(t, EV.haz, EV.cumple + 0.2) : 0); LAPTOP.userData.glow.material.opacity = 0.45 * open;
    CHAIN.forEach((c) => { c.m.visible = set === 'chain'; });
  }
  if (cal) {
    drawMono(t, set);
    const rise = set === 'hour' ? 1 : easeOut(prog(t, EV.llama - 1.1, EV.hoy3 + 0.05));
    MONOL.position.y = lerp(-MONO_H - 0.3, 0, rise) + (rise < 1 && rise > 0 ? 0.015 * Math.sin(t * 60) : 0); MONOL.visible = rise > 0.001;
    MONOL.userData.glow.material.opacity = (set === 'hour' ? 0.5 : 0.45 * smooth(prog(t, EV.hoy3 - 0.4, EV.hoy3 + 0.4))) + 0.06 * Math.sin(t * 3);
    CAL_G.userData.crack.material.opacity = set === 'hour' ? 0.35 : 0.9 * smooth(prog(t, EV.llama - 1.5, EV.llama - 1.0)) * (1 - 0.6 * smooth(prog(t, EV.hoy3, EV.hoy3 + 0.6)));
    SHEETS3.forEach((sh, k) => {
      const u = set === 'hour' ? 1 : burnU(t, k, sh); sh.m.visible = u < 0.999; if (!sh.m.visible) { sh.glow.material.opacity = 0; return; }
      burnSheet(sh, u); sh.glow.material.opacity = (sh.near ? 0.9 : 0.7) * Math.sin(Math.PI * clamp(u * 1.1)) * (u > 0 ? 1 : 0);
      sh.m.position.y = sh.base0.y + 0.15 * Math.sin(t * 0.7 + k) + (u > 0 ? 0.6 * u : 0); sh.m.rotation.z += 0;
      sh.glow.position.y = sh.m.position.y - sh.m.geometry.parameters.height * (0.45 - 0.7 * clamp(u));
    });
  }
  if (TOP_G.visible) {
    TOP_G.userData.rays.material.rotation = 0; TOP_G.userData.rays.rotation.z = t * 0.03; TOP_G.userData.rays.material.opacity = 0.4 + 0.1 * Math.sin(t * 1.3);
    TOP_G.userData.flags.forEach((f, k) => { const P = f.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) + 0.45; P.setZ(i, 0.09 * x * Math.sin(x * 7 - t * 6 + k)); } P.needsUpdate = true; f.geometry.computeVertexNormals(); });
  }
}
// ------------------------------------------------------------------ la cadena (posiciones cerradas en el tiempo: antes floja/tensa, después del reventón: media cadena cae al piso, la otra cuelga de la muñeca)
const CH_A = () => V3(ANCH[0] + 0.2, 0.44, ANCH[1]), CH_L = 1.8, CH_MID = 11;
let CH_HAND = null;
function chainPts(A, B, t) {
  const d = A.distanceTo(B), taut = d >= CH_L * 0.985, pts = [];
  const sag = taut ? 0 : Math.sqrt(Math.max(0, 0.375 * d * (CH_L - d)));
  const vib = taut ? 0.012 * Math.sin(t * 70) : 0;
  for (let k = 0; k < CH_N; k++) {
    const u = (k + 0.5) / CH_N, p = A.clone().lerp(B, u); p.y -= 4 * sag * u * (1 - u); p.z += vib * Math.sin(Math.PI * u * 3);
    p.y = Math.max(p.y, 0.045); pts.push(p);
  }
  return pts;
}
function orientLinks(pts, ex) {
  for (let k = 0; k < CH_N; k++) {
    const c = CHAIN[k], a = pts[Math.max(0, k - 1)], b = pts[Math.min(CH_N - 1, k + 1)], tg = b.clone().sub(a); if (tg.lengthSq() < 1e-8) tg.set(1, 0, 0); tg.normalize();
    c.m.position.copy(pts[k]); c.m.quaternion.setFromUnitVectors(V3(1, 0, 0), tg); if (k % 2) c.m.rotateX(Math.PI / 2); if (ex && ex[k]) c.m.rotateZ(ex[k]);
  }
}
function postActor(t, set, A, J) {
  if (set !== 'chain' || !J) return;
  const hand = J.world(J.ha_r); CH_HAND = hand.clone();
  const b = BRK(), Aa = CH_A();
  if (t < b) { orientLinks(chainPts(Aa, hand, t)); return; }
  // en el reventón: la cadena estaba tensa entre la argolla y la mano en alto (objetivo fijo)
  const dt = t - b, B0 = V3(HX_C - 0.4, 2.12, -0.62), pts0 = chainPts(Aa, B0, b), out = [], spin = [];
  for (let k = 0; k < CH_N; k++) {
    const p0 = pts0[k];
    if (k < CH_MID) {
      // la mitad del bloque: retrocede hacia la argolla y cae; rebota en el piso y se queda
      const v = Aa.clone().sub(p0).multiplyScalar(1.3); v.y = 1.2 * (k / CH_MID);
      let x = p0.x + v.x * dt * Math.exp(-dt * 1.2), z = p0.z + 0.05 * Math.sin(k) * dt, y = p0.y + v.y * dt - 4.9 * dt * dt;
      const fy = (x > ANCH[0] - 0.36 && x < ANCH[0] + 0.36) ? 0.42 : 0.045;
      if (y < fy) { const tl = (v.y + Math.sqrt(v.y * v.y + 19.6 * Math.max(0, p0.y - fy))) / 9.8, bt = dt - tl; y = fy + Math.max(0, 0.25 * v.y * Math.abs(Math.sin(bt * 9)) * Math.exp(-bt * 6)); }
      out.push(V3(x, y, z)); spin.push(dt * 6 * (k % 3 - 1) * Math.exp(-dt * 2));
    } else if (k === CH_MID) {
      // el eslabón que revienta sale disparado girando
      out.push(V3(p0.x + 1.4 * dt, p0.y + 3.2 * dt - 4.9 * dt * dt, p0.z + 0.6 * dt)); spin.push(dt * 30);
    } else {
      // la mitad de la mano: cuelga y oscila como péndulo amortiguado
      const j = CH_N - 1 - k, th = 0.9 * Math.exp(-dt / 0.7) * Math.cos(dt * 7.5) + 0.06 * Math.sin(t * 2), sp = CH_L / CH_N;
      out.push(V3(hand.x + Math.sin(th) * sp * (j + 0.5), Math.max(0.045, hand.y - Math.cos(th) * sp * (j + 0.5)), hand.z)); spin.push(0);
    }
  }
  orientLinks(out, spin);
  CHAIN[CH_MID].m.visible = dt < 0.9;
}
// ------------------------------------------------------------------ el «yo de mañana» del espejo: idéntico, tirado en el puf con el celular
const ST_REFL = { color: '#cdbfe0', back: '#9a88b8', ink: '#0c0618', glow: 'rgba(157,78,221,0.2)', rim: { col: 'rgba(196,140,255,1)', dx: 1.6, dy: -1.6, wid: 2.0, blur: 6, a: 0.9 } };
function drawMockers(t, fr, set) {
  for (const k of [1, 2, 3, 4]) PL[k].m.visible = false; PLW.m.visible = false;
  if (set === 'mirror') {
    const R = { ...ACT0(), fs: -1, phone: 1, pull: 0.25, shadow: 0.5, mood: 'numb' };
    R.pose = breathe(PS.beanPhone, t + 0.7, 0.3); R.hip = V3(BEAN_R[0] - 0.08, 0.44, BEAN_R[1]);
    R.legW.push({ side: 'r', amt: 1, w: V3(BEAN_R[0] - 0.62, 0, BEAN_R[1]) }, { side: 'l', amt: 1, w: V3(BEAN_R[0] - 0.55, 0, BEAN_R[1]) });
    const J = drawActor(PL[1], R, t, fr, { ...ST_REFL, seed: 41, face: face({ ink: ST_REFL.ink, ...MOOD.numb }) });
    MOCK_J = [{ J, pl: PL[1] }]; return MOCK_J;
  }
  MOCK_J = []; return [];
}
let MOCK_J = [];
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim según la luz de cada decorado; venas kintsugi doradas al reventar la cadena
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#07070B' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'mirror' ? rimC('rgba(196,140,255,1)', 1, 1.6) : set === 'cape' ? rimC(g > 0.2 ? 'rgba(255,200,60,1)' : 'rgba(196,140,255,0.95)', 1, -1.6)
    : set === 'cal' ? rimC(t >= EV.hoy3 ? 'rgba(255,183,3,1)' : 'rgba(255,120,40,1)', 1, 1.6) : set === 'hour' ? rimC('rgba(255,200,60,1)', 1, 1.6)
    : set === 'chain' ? rimC(t >= BRK() ? 'rgba(255,230,0,1)' : 'rgba(255,58,168,0.95)', 1, 1.6) : rimC('rgba(255,210,120,1)', 1, 1.6);
  const fc = face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) });
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,200,60,${0.15 + 0.45 * g})` : 'rgba(157,78,221,0.14)', rim, face: fc };
}
// ------------------------------------------------------------------ cielo: el cuarto (noche violeta), el cielo negro-violeta del calendario, el amanecer multicolor de la plataforma
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const stops = set === 'top' ? [[0, '#1a0638'], [0.28, '#5a1a8a'], [0.42, '#c8287a'], [0.5, '#FF1E27'], [0.56, '#ff8a20'], [0.62, '#FFE600'], [0.7, '#fff4d0'], [1, '#2a1030']]
    : set === 'cal' || set === 'hour' ? [[0, '#05030c'], [0.35, '#120628'], [0.52, '#2a0f4a'], [0.62, '#4a1a6a'], [1, '#07040e']] : [[0, '#04020a'], [1, '#0a0614']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; }); MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = set === 'cal' || set === 'hour';
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; de perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: la cara frente al espejo, el reflejo,
// la esfera de las 15:00, el celular que se cierra, el eslabón que revienta)
const SHOTS = [
  [T.MIRROR, 'mWide'], [9.0, 'mRefl'], [10.25, 'mFace'], [10.95, 'mSame'],
  [T.CAPE, 'cBed'], [14.35, 'cWake'], [14.95, 'cHero'], [16.85, 'cFloat'], [20.5, 'cSpoil'], [22.2, 'cSlump'],
  [T.CAL, 'kWide'], [27.9, 'kReach'], [28.75, 'kBurn'], [30.2, 'kRise'], [33.05, 'kClock'], [35.95, 'kFace'], [37.2, 'kLunes'],
  [T.HOUR, 'hTouch'], [50.45, 'hClock'],
  [T.CHAIN, 'xWide'], [55.3, 'xPhone'], [56.95, 'xType'], [57.95, 'xStand'], [60.05, 'xYank'], [60.55, 'xSnap'], [61.12, 'xFist'],
  [T.TOP, 'tHero'], [63.6, 'tWide'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
const CLOCK_P = () => V3(MONO_X, 1.4, MONO_Z + MONO_D / 2);
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b), hp = A.hip;
  switch (sh.key) {
    case 'mWide': return { tx: ROOM_X + 1.55, ty: 1.15, tz: -2.0, d: lerp(4.9, 4.5, u(T.MIRROR, 9.0)), yaw: 0.12, el: 0.07 };
    case 'mRefl': return { tx: MIR_XC + 0.05, ty: 1.0, tz: -3.0, d: lerp(2.9, 2.6, u(9.0, 10.25)), yaw: 0.02, el: 0.05 };
    case 'mFace': return { tx: hp.x + 0.02, ty: hp.y + 0.62, tz: MZ, d: lerp(1.3, 1.15, u(10.25, 10.95)), yaw: 0.3, el: 0.03 };
    case 'mSame': return { tx: ROOM_X + 1.45, ty: 0.95, tz: -2.4, d: lerp(5.4, 5.7, u(10.95, T.CAPE)), yaw: 0.0, el: 0.08 };
    case 'cBed': return { tx: (BED_X0 + BED_X1) / 2 + 0.1, ty: 0.95, tz: -1.0, d: lerp(3.5, 3.2, u(T.CAPE, 14.35)), yaw: 0.12, el: 0.16 };
    case 'cWake': return { tx: LIE_X + 0.15, ty: 1.05, tz: -1.0, d: lerp(2.3, 2.1, u(14.35, 14.95)), yaw: 0.22, el: 0.06 };
    case 'cHero': return { tx: STAND_X - 0.35, ty: 1.25, tz: -0.5, d: lerp(4.4, 4.0, u(14.95, 16.85)), yaw: -0.08, el: -0.04 };
    case 'cFloat': return { tx: hp.x - 0.1, ty: hp.y + 0.35, tz: -0.35, d: lerp(3.3, 2.9, u(16.85, 20.5)), yaw: 0.22, el: -0.02 };
    case 'cSpoil': return { tx: ROOM_X - 1.45, ty: 1.0, tz: -0.7, d: lerp(4.5, 4.3, u(20.5, 22.2)), yaw: 0.1, el: 0.06 };
    case 'cSlump': return { tx: SIT_X + 0.3, ty: 1.08, tz: -0.4, d: lerp(3.0, 2.6, u(22.2, T.DROP)), yaw: 0.16, el: 0.1 };
    case 'kWide': return { tx: CAL_X - 0.2, ty: 2.7, tz: -4.0, d: lerp(10.0, 9.3, u(T.CAL, 27.9)), yaw: -0.04, el: 0.02 };
    case 'kReach': return { tx: hp.x + 0.35, ty: 1.55, tz: -0.4, d: lerp(3.4, 3.1, u(27.9, 28.75)), yaw: -0.24, el: -0.12 };
    case 'kBurn': return { tx: CAL_X - 0.6, ty: 6.5, tz: -14, d: lerp(15.5, 14.5, u(28.75, 30.2)), yaw: 0.02, el: 0.04 };
    case 'kRise': return { tx: MONO_X - 0.95, ty: 1.55, tz: -0.9, d: lerp(6.8, 6.4, u(30.2, 33.05)), yaw: -0.16, el: 0.03 };
    case 'kClock': return { tx: CAL_X + 0.12, ty: 1.75, tz: -0.8, d: lerp(6.6, 6.2, u(33.05, 35.95)), yaw: 0.03, el: 0.04 };
    case 'kFace': { const c = CLOCK_P(); return { tx: c.x, ty: c.y - 0.15, tz: c.z, d: lerp(2.75, 2.5, u(35.95, 37.2)), yaw: 0.0, el: 0.02 }; }
    case 'kLunes': { const v = smooth(u(37.4, 40.9)); return { tx: CAL_X + lerp(-1.9, 3.2, v), ty: 3.6, tz: -5.6, d: lerp(7.4, 6.9, u(37.2, T.CHECK)), yaw: -0.06 + 0.1 * v, el: 0.05 }; }
    case 'hTouch': return { tx: MONO_X - 0.38, ty: 1.45, tz: MONO_Z + 0.2, d: lerp(4.8, 4.5, u(T.HOUR, 50.45)), yaw: 0.15, el: 0.04 };
    case 'hClock': { const c = CLOCK_P(); return { tx: c.x, ty: c.y - 0.28, tz: c.z, d: lerp(2.75, 2.5, u(50.45, T.CHAIN)), yaw: 0.0, el: 0.02 }; }
    case 'xWide': return { tx: HX_C - 0.15, ty: 1.45, tz: -0.55, d: lerp(3.9, 3.6, u(T.CHAIN, 55.3)), yaw: 0.08, el: 0.06 };
    case 'xPhone': { const p = PHONE_P(); return { tx: p.x - 0.12, ty: p.y + 0.4, tz: p.z, d: lerp(2.3, 2.1, u(55.3, 56.95)), yaw: 0.1, el: 0.12 }; }
    case 'xType': return { tx: HX_C + 0.45, ty: 1.25, tz: -0.7, d: lerp(2.3, 2.1, u(56.95, 57.95)), yaw: 0.32, el: 0.06 };
    case 'xStand': return { tx: HX_C - 0.3, ty: 1.32, tz: -0.5, d: lerp(3.5, 3.3, u(57.95, 60.05)), yaw: -0.08, el: 0.05 };
    case 'xYank': return { tx: HX_C - 0.3, ty: 1.2, tz: -0.4, d: 3.9, yaw: 0.0, el: -0.03 };
    case 'xSnap': { const m = CH_A().lerp(V3(HX_C - 0.4, 2.12, -0.62), (CH_MID + 0.5) / CH_N); return { tx: m.x, ty: m.y, tz: m.z, d: lerp(1.0, 0.85, u(60.55, 61.12)), yaw: 0.18, el: 0.05 }; }
    case 'xFist': return { tx: HX_C - 0.25, ty: 1.35, tz: -0.5, d: lerp(3.2, 3.5, u(61.12, T.TOP)), yaw: 0.05, el: -0.04 };
    case 'tHero': return { tx: HX_T + 0.25, ty: 2.25, tz: -0.1, d: lerp(4.0, 3.6, u(T.TOP, 63.6)), yaw: -0.34, el: -0.08 };
    case 'tWide': { const e = easeOut(u(63.6, T.END)); return { tx: HX_T + 0.3, ty: lerp(2.35, 2.45, e), tz: -0.2, d: lerp(4.2, 6.6, e), yaw: lerp(-0.34, -0.24, e), el: -0.05 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) {
  return 0.02 * pulseOn(t, EV.superpoderes, 0.4) + 0.02 * pulseOn(t, EV.spoiler, 0.35) + 0.015 * pulseOn(t, EV.manana10, 0.5) + 0.012 * win(t, EV.llama - 1.1, EV.hoy3 + 0.1, 0.2) + 0.025 * pulseOn(t, EV.hoy3, 0.4)
    + 0.012 * pulseOn(t, EV.tres, 0.3) + 0.012 * (pulseOn(t, EV.lunes, 0.3) + pulseOn(t, EV.mes, 0.3) + pulseOn(t, EV.enero, 0.3)) + 0.015 * pulseOn(t, EV.pantalla + 0.1, 0.3)
    + 0.01 * win(t, YANK0(), BRK(), 0.1) + 0.05 * pulseOn(t, BRK(), 0.45) + 0.03 * pulseOn(t, EV.final, 0.4);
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
const ALL_L = () => [rmKey, rmMir, rmRefl, rmWin, rmPhone, rmLamp, rmCape, rmScreen, calKey, calMono, calFire, calRim, tpKey, tpFill, tpGold];
const burnLevel = (t) => { let s = 0; SHEETS3.forEach((sh, k) => { const u = burnU(t, k, sh); if (u > 0 && u < 1) s += (sh.near ? 1.6 : 0.25) * Math.sin(Math.PI * u); }); return s; };
function setLights(t, set, A) {
  heroL.position.copy(A.hip).add(V3(0.5, 0.7, 0.8));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  const g = kin(t);
  moonL.intensity = 0.2; moonL.color.set('#8a7ae8');
  hemi.color.set('#3a2a5a'); hemi.groundColor.set('#06040c'); hemi.intensity = 0.4;
  keyL.intensity = 0.3; keyL.color.set('#e8e0ff'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set('#ffc860'); heroL.intensity = 0.3 + 2.4 * g;
  for (const L of ALL_L()) L.intensity = 0;
  renderer.toneMappingExposure = 1.3;
  if (set === 'mirror' || set === 'cape' || set === 'chain') {
    rmKey.intensity = 8; rmMir.intensity = set === 'mirror' ? 4 : 2; rmRefl.intensity = 3; rmWin.intensity = 3; rmLamp.intensity = 2.5;
    rmPhone.intensity = set === 'chain' ? 2.5 * (t < EV.pantalla ? 1 : 0) : 0; rmScreen.intensity = set === 'chain' ? 3 * smooth(prog(t, EV.haz - 0.3, EV.haz + 0.2)) : 0;
    rmCape.intensity = set === 'cape' ? 7 * g : 0; if (set === 'cape') rmCape.position.copy(A.hip).add(V3(0.2, 0.8, 0.8));
    if (set === 'cape' && t >= EV.sil[0] && t < T.DROP) { rmKey.intensity = 3; rmWin.intensity = 1.5; }
    hemi.color.set('#4a2a7a'); hemi.intensity = 0.45; F('#0a0614', 0.02);
    if (set === 'chain' && t >= BRK()) { heroL.color.set('#ffe060'); heroL.intensity += 2.5 * pulseOn(t, BRK(), 0.6); }
  } else if (set === 'cal' || set === 'hour') {
    calKey.intensity = 1.2; calRim.intensity = 7; calMono.intensity = set === 'hour' ? 9 : 9 * smooth(prog(t, EV.hoy3 - 0.5, EV.hoy3 + 0.3));
    calFire.intensity = set === 'cal' ? 12 * clamp(burnLevel(t)) : 0; keyL.intensity = 0.25; hemi.color.set('#5a3a8a'); hemi.groundColor.set('#0a0612'); hemi.intensity = 0.55;
    F('#140a24', 0.012); renderer.toneMappingExposure = 1.35;
  } else if (set === 'top') {
    tpKey.intensity = 2.6; tpFill.intensity = 6; tpGold.intensity = 3 + 2 * g; keyL.intensity = 0.5; keyL.color.set('#ffe0b0'); hemi.color.set('#e8a0c8'); hemi.groundColor.set('#3a1a30'); hemi.intensity = 0.7; moonL.intensity = 0;
    renderer.toneMappingExposure = 1.3; F('#c8608a', 0.004);
  }
}
// ------------------------------------------------------------------ partículas: polvo violeta del cuarto, chispas doradas de la capa y humo gris al desinflarse, brasas del calendario, chispas de la cadena, polvo de oro del amanecer
function particles(t, set, A, J) {
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; }
  RAINL.visible = false; rainGeo.attributes.position.needsUpdate = true;
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i], ph = (t * (0.3 + 0.2 * s.e) + s.a) % 1;
    // el humo gris de la capa que se desinfla
    const sm = set === 'cape' ? win(t, DEFL0(), DEFL1() + 1.2, 0.3) : 0;
    if (sm > 0) mistPts.set(i, chest.x - 0.3 + (s.b - 0.5) * 1.2, chest.y - 0.6 + ph * 1.2, chest.z + (s.c - 0.5) * 0.8, [0.55, 0.55, 0.6], 0.45 * sm * Math.sin(Math.PI * ph), 0.2 + 0.35 * ph);
    else if (set === 'cal' && i < 60) mistPts.set(i, CAL_X - 8 + s.b * 16, 0.1 + ph * 0.6, -1 - s.c * 8, [0.5, 0.3, 0.75], 0.3 * Math.sin(Math.PI * ph), 0.5 + 0.6 * ph);
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null; const ph = (t * (0.02 + 0.02 * s.e) + s.a) % 1;
    if (set === 'mirror' || set === 'cape' || set === 'chain') o = [ROOM_X - 3.5 + s.b * 6.5, 0.3 + ph * 2.5, -2.4 + s.c * 2.6, i % 3 ? [0.75, 0.6, 1] : [1, 0.75, 0.95], 0.22 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    else if (set === 'cal' || set === 'hour') { const ph2 = (t * (0.08 + 0.08 * s.e) + s.a) % 1; o = [CAL_X - 9 + s.b * 18, ph2 * 9, -2 - s.c * 14, i % 2 ? [1, 0.55, 0.15] : [1, 0.8, 0.3], 0.55 * Math.sin(Math.PI * ph2), 0.01 + 0.012 * s.d]; }
    else if (set === 'top') o = [HX_T - 4 + s.b * 9, 0.4 + ph * 4.5, -3 + s.c * 4.5, i % 2 ? [1, 0.85, 0.45] : [1, 0.6, 0.8], 0.4 * Math.sin(Math.PI * ph), 0.005 + 0.006 * s.e];
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const bursts = [];
  if (set === 'cape' && t >= EV.superpoderes - 0.05 && t < EV.superpoderes + 0.9) bursts.push([EV.superpoderes - 0.05, chest.clone(), 1.3, [1, 0.9, 0.0], [1, 0.12, 0.15]]);
  if (set === 'cal' && t >= EV.hoy3 && t < EV.hoy3 + 1.0) bursts.push([EV.hoy3, V3(MONO_X, 0.2, MONO_Z + 0.4), 1.6, [1, 0.8, 0.2], [1, 0.95, 0.5]]);
  if (set === 'hour' && t >= EV.esta2 && t < EV.esta2 + 0.9) bursts.push([EV.esta2, CLOCK_P().add(V3(0, 0, 0.1)), 0.8, [1, 0.9, 0.0], [1, 0.72, 0.01]]);
  if (set === 'chain' && t >= BRK() && t < BRK() + 1.3) { const m = CH_A().lerp(V3(HX_C - 0.4, 2.12, -0.62), (CH_MID + 0.5) / CH_N); bursts.push([BRK(), m, 2.6, [1, 0.9, 0.0], [1, 0.12, 0.15]], [BRK(), m, 2.0, [1, 0.72, 0.01], [1, 1, 0.8]]); }
  if (set === 'top' && t >= EV.final) bursts.push([EV.final, chest.clone(), 3.0, [1, 0.9, 0.0], [1, 0.12, 0.15]]);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.4 + s.c * 1.8;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > 0.01) o = [x, y, zz, i % 3 === 2 ? [1, 0.12, 0.15] : i % 2 ? b[3] : b[4], 1.3 * (1 - dt / (0.4 + 0.8 * s.d)), (b[2] < 1 ? 0.004 : 0.008) + 0.012 * s.e];
    } else if (i < 300 && set === 'chain' && t >= YANK0() && t < BRK()) {
      // chispas de tensión en el eslabón débil
      const m = CH_A().lerp(CH_HAND || V3(HX_C, 1.8, -0.65), (CH_MID + 0.5) / CH_N), ph = (t * (3 + 3 * s.e) + s.a) % 1, th = s.b * 6.28;
      if (s.c < 0.35 + 0.6 * prog(t, YANK0(), BRK())) o = [m.x + Math.cos(th) * ph * 0.35, m.y + Math.sin(th) * ph * 0.25 - 1.5 * ph * ph * 0.2, m.z + 0.05, i % 2 ? [1, 0.9, 0.0] : [1, 0.3, 0.1], 1.2 * (1 - ph), 0.004 + 0.005 * s.d];
    } else if (i >= 300 && i < 420 && A.alpha > 0 && !FLAT[set]) {
      const g = kin(t); if (g > 0.02) {
        const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
        o = [chest.x + Math.cos(a2) * (0.1 + 0.4 * ph), chest.y - 0.3 + s.c * 0.7 + ph * 0.6, chest.z + 0.1 + Math.sin(a2) * 0.15, i % 3 ? [1, 0.85, 0.2] : [1, 0.72, 0.01], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
      }
    } else if (i >= 300 && set === 'cal') {
      // pavesas de las hojas que arden
      const sh = SHEETS3[i % SHEETS3.length], u = burnU(t, i % SHEETS3.length, sh);
      if (u > 0.02 && u < 1.15) { const ph = (t * (0.4 + 0.5 * s.e) + s.a) % 1, hh = sh.m.geometry.parameters.height, ww = sh.m.geometry.parameters.width; o = [sh.m.position.x + (s.b - 0.5) * ww, sh.m.position.y - hh * 0.5 + hh * clamp(u) + ph * 2.5, sh.m.position.z + 0.2, i % 2 ? [1, 0.5, 0.1] : [1, 0.85, 0.3], 0.9 * Math.sin(Math.PI * ph) * (1 - clamp(u - 0.9) * 10), (sh.near ? 0.02 : 0.05) + 0.03 * s.d]; }
    } else if (i >= 420 && set === 'top') {
      const ph = (t * (0.08 + 0.06 * s.e) + s.a) % 1;
      o = [HX_T - 3 + s.b * 7, 0.5 + ph * 4, -2 + s.c * 2.6, [1, 0.8, 0.3], 0.6 * Math.sin(Math.PI * ph), 0.008 + 0.01 * s.d];
    }
    if (!o) goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else goldPts.set(i, ...o);
  }
  goldPts.done();
  for (let i = 0; i < STAR_N; i++) { const s = STS[i]; if (set === 'cal' || set === 'hour') { const th = s.a * Math.PI * 2, ph = 0.25 + s.b * 0.9; starPts.set(i, CAL_X + Math.cos(th) * 200 * Math.cos(ph), 20 + 200 * Math.sin(ph) * 0.7, -40 - Math.abs(Math.sin(th)) * 180, [0.9, 0.85, 1], 0.5 + 0.5 * Math.sin(t * 2 + i), 0.6 + s.c); } else starPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); }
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
// el reloj de pared que corre sin parar
function wallClock(cx, cy, R, t, speed) {
  ctx.save(); ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(7,7,11,0.18)'; ctx.beginPath(); ctx.arc(10, 12, R + 14, 0, 7); ctx.fill();
  ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(0, 0, R + 14, 0, 7); ctx.fill(); ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
  ctx.fillStyle = PK.coal; for (let k = 0; k < 12; k++) { ctx.save(); ctx.rotate(k * Math.PI / 6); ctx.fillRect(-4, -R + 8, 8, k % 3 ? 16 : 28); ctx.restore(); }
  const a = t * speed; for (const [ang, L, w, c] of [[a / 12, R * 0.5, 14, PK.coal], [a, R * 0.78, 9, PK.coal], [a * 6, R * 0.86, 4, PK.mag]]) { ctx.save(); ctx.rotate(ang); ctx.fillStyle = c; rrect(ctx, -w / 2, -L, w, L + 14, w / 2); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill();
  ctx.restore();
}
// una hoja de calendario MAÑANA con su promesa en serif cursiva
function sheet2D(x, y, w, h, rot, txt1, txt2, k, crush) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1 - 0.06 * crush, 1 - 0.1 * crush);
  ctx.fillStyle = 'rgba(7,7,11,0.22)'; ctx.fillRect(-w / 2 + 14, -h / 2 + 16, w, h);
  ctx.fillStyle = '#fffaf0'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = PK.mag; ctx.fillRect(-w / 2, -h / 2, w, h * 0.27);
  ctx.fillStyle = PK.coal; for (let q = 0; q < 4; q++) { ctx.beginPath(); ctx.arc(-w / 2 + w * (0.2 + q * 0.2), -h / 2 + 6, 10, 0, 7); ctx.fill(); }
  txtC('MAÑANA', 0, -h / 2 + h * 0.145, Math.round(h * 0.15), PK.cream, 900, '4px');
  ctx.font = `italic 700 ${Math.round(h * 0.17)}px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const [s, yy, c] of [[txt1, h * 0.09, k % 2 ? PK.mag : PK.coal], [txt2, h * 0.3, k % 2 ? PK.coal : PK.mag]]) { const sc = Math.min(1, (w * 0.86) / ctx.measureText(s).width); ctx.save(); ctx.translate(0, yy); ctx.scale(sc, sc); ctx.fillStyle = c; ctx.fillText(s, 0, 0); ctx.restore(); }
  if (crush > 0) { ctx.strokeStyle = `rgba(7,7,11,${0.35 * crush})`; ctx.lineWidth = 3; for (let q = 0; q < 6; q++) { ctx.beginPath(); ctx.moveTo(-w / 2 + (q * 71) % w, -h / 2); ctx.lineTo(-w / 2 + (q * 113 + 40) % w, h / 2); ctx.stroke(); } }
  ctx.restore();
}
// el cheque a «MI YO DEL FUTURO» (mitad izquierda/derecha para romperlo)
function check2D(w, h, t, side) {
  ctx.fillStyle = '#eef4e4'; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip(); ctx.strokeStyle = 'rgba(80,120,80,0.16)'; ctx.lineWidth = 2; for (let q = -20; q < 40; q++) { ctx.beginPath(); ctx.moveTo(-w / 2 + q * 30, -h / 2); ctx.quadraticCurveTo(-w / 2 + q * 30 + 40, 0, -w / 2 + q * 30, h / 2); ctx.stroke(); } ctx.restore();
  ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-w / 2, -h / 2, w, h); ctx.lineWidth = 2; ctx.strokeRect(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = `900 30px ${SANS}`; ctx.fillStyle = PK.coal; ctx.fillText('BANCO DE LAS PROMESAS', -w / 2 + 40, -h / 2 + 52);
  ctx.textAlign = 'right'; ctx.font = `700 28px ${SANS}`; ctx.fillText('FECHA:', w / 2 - 210, -h / 2 + 52); ctx.font = `italic 700 40px ${SERIF}`; ctx.fillStyle = PK.mag; ctx.fillText('mañana', w / 2 - 40, -h / 2 + 52);
  ctx.textAlign = 'left'; ctx.font = `700 26px ${SANS}`; ctx.fillStyle = PK.coal; ctx.fillText('PÁGUESE A:', -w / 2 + 40, -h / 2 + 130);
  ctx.font = `italic 700 58px ${SERIF}`; ctx.fillStyle = PK.coal; ctx.fillText('«Mi yo del futuro»', -w / 2 + 200, -h / 2 + 130); ctx.fillRect(-w / 2 + 200, -h / 2 + 162, w - 260, 3);
  ctx.font = `700 26px ${SANS}`; ctx.fillText('LA SUMA DE:', -w / 2 + 40, -h / 2 + 216); ctx.font = `italic 700 42px ${SERIF}`; ctx.fillStyle = PK.mag; ctx.fillText('la dieta, el gym y el proyecto', -w / 2 + 210, -h / 2 + 216); ctx.fillStyle = PK.coal; ctx.fillRect(-w / 2 + 210, -h / 2 + 244, w - 270, 3);
  ctx.strokeRect(w / 2 - 250, -h / 2 + 270, 210, 70); ctx.font = `900 40px ${MONO}`; ctx.textAlign = 'center'; ctx.fillText('$ ∞', w / 2 - 145, -h / 2 + 306);
  ctx.fillRect(-w / 2 + 40, h / 2 - 50, 380, 3); ctx.font = `700 22px ${SANS}`; ctx.fillText('FIRMA', -w / 2 + 230, h / 2 - 30);
  // la firma que se escribe sola
  const u = clamp(prog(t, EV.firmar, EV.firmar + 1.1)); if (u > 0) { ctx.save(); ctx.strokeStyle = '#1a2a8a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); const N = Math.floor(80 * u); for (let i = 0; i <= N; i++) { const s = i / 80, x = -w / 2 + 60 + s * 340, y = h / 2 - 72 + 18 * Math.sin(s * 26) * Math.sin(s * 3 + 1) - 10 * Math.sin(s * 7); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); ctx.restore(); }
}
// las manos de tinta con venas kintsugi que rompen el cheque
function inkHand(x0, y0, x1, y1, s, side, grip) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = PK.coal; ctx.lineWidth = 64 * s; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = PK.cream; ctx.lineWidth = 46 * s; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  // venas de oro
  ctx.strokeStyle = PK.gold; ctx.lineWidth = 5 * s; ctx.shadowColor = 'rgba(255,183,3,0.9)'; ctx.shadowBlur = 14;
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
  for (const [o, ph] of [[-0.25, 0], [0.2, 2]]) { ctx.beginPath(); for (let i = 0; i <= 10; i++) { const u = i / 10, w = 18 * s * (o + 0.25 * Math.sin(u * 9 + ph)); const px = x0 + dx * u * 0.92 + nx * w, py = y0 + dy * u * 0.92 + ny * w; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke(); }
  ctx.shadowBlur = 0;
  // el puño que agarra el borde
  ctx.translate(x1, y1); ctx.rotate(Math.atan2(dy, dx));
  ctx.fillStyle = PK.cream; ctx.strokeStyle = PK.coal; ctx.lineWidth = 9 * s; rrect(ctx, -30 * s, -42 * s, 84 * s, 84 * s, 26 * s); ctx.fill(); ctx.stroke();
  for (let f = 0; f < 3; f++) { ctx.beginPath(); ctx.moveTo((10 + f * 16) * s, -40 * s); ctx.lineTo((10 + f * 16) * s, (-10 + 30 * grip) * s); ctx.stroke(); }
  ctx.strokeStyle = PK.gold; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(-20 * s, 20 * s); ctx.lineTo(10 * s, -5 * s); ctx.lineTo(40 * s, 10 * s); ctx.stroke();
  ctx.restore();
}
function poster(t, set, fr) {
  const pk = (q, tau) => pulse(t, q, tau);
  const shk = set === 'hook' ? 2 + 14 * Math.max(...EV.sheets.map((q) => pk(q, 0.2))) + 34 * pk(EV.mentira, 0.45) : set === 'nox' ? 4 + 36 * pk(T.DROP, 0.45) : 2 + 26 * Math.max(pk(EV.pagar, 0.35), pk(EV.unico, 0.3), pk(EV.hoy5, 0.3));
  ctx.save(); ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'hook') {
    // papel crema: el reloj que corre sin parar y las 4 hojas «MAÑANA...» que caen con golpe; el sello ¡MENTIRA! las aplasta
    fullBg(PK.cream); halftone(860, 1500, 520, '7,7,11', 0.05);
    ctx.save(); ctx.globalAlpha = 0.05; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('MAÑANA · MAÑANA · MAÑANA · MAÑANA · MAÑANA · MAÑANA · MAÑANA ·', ((q * 280 + t * 60) % 560) - 280, q * 125, 80, PK.coal); ctx.restore();
    wallClock(TEXT_X, 340, 118, t, 6 + 2 * t);
    const SH = [[300, 720, -0.06, 'empiezo', 'la dieta.'], [742, 735, 0.05, 'entreno.', '(sin falta)'], [305, 1175, 0.04, 'suelto', 'el celular.'], [745, 1160, -0.05, 'lanzo mi', 'proyecto.']];
    const crush = smooth(prog(t, EV.mentira - 0.02, EV.mentira + 0.1));
    SH.forEach(([x, y, r, a, b], k) => {
      const t0 = EV.sheets[k] - 0.18; if (t < t0) return;
      const u = prog(t, t0, t0 + 0.18), e = easeIn(u), bounce = u >= 1 ? 14 * Math.exp(-(t - t0 - 0.18) * 12) * Math.abs(Math.sin((t - t0 - 0.18) * 30)) : 0;
      sheet2D(x, lerp(-300, y, e) - bounce, 400, 420, r + 0.5 * (1 - e) * (k % 2 ? 1 : -1), a, b, k, crush);
    });
    if (t >= EV.mentira - 0.03) { const e = easeOut(prog(t, EV.mentira - 0.03, EV.mentira + 0.09)), s = 2.6 - 1.25 * e; stampMark(TEXT_X, 950, s, -0.12, 1, '¡MENTIRA!', PK.mag, true); if (e > 0.9) { ctx.save(); ctx.globalAlpha = 0.25 * (1 - prog(t, EV.mentira + 0.1, EV.mentira + 0.6)); halftone(TEXT_X, 950, 520, '255,30,39', 1); ctx.restore(); } }
    RESERVED.push([90, 190, 990, 1400]);
  } else if (set === 'nox') {
    // Póster Flip #1 en rojo alarma: ¡MAÑANA / NO EXISTE! en amarillo eléctrico; la hoja MAÑANA tachada
    fullBg(PK.mag); halftone(820, 1500, 560, '7,7,11', 0.2);
    ctx.save(); ctx.globalAlpha = 0.09; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('HOY · HOY · HOY · HOY · HOY · HOY · HOY · HOY · HOY · HOY ·', ((q * 280 + t * 90) % 560) - 280, q * 125, 86, PK.coal); ctx.restore();
    const f = flipIn(t, T.DROP); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    sheet2D(TEXT_X, 520, 330, 330, -0.08, 'algún', 'día...', 1, 0);
    const xu = easeOut(prog(t, T.DROP + 0.05, T.DROP + 0.25)); ctx.save(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 30; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(TEXT_X - 190, 330); ctx.lineTo(TEXT_X - 190 + 380 * xu, 330 + 380 * xu); ctx.stroke(); if (xu >= 1) { const x2 = easeOut(prog(t, T.DROP + 0.25, T.DROP + 0.4)); ctx.beginPath(); ctx.moveTo(TEXT_X + 190, 330); ctx.lineTo(TEXT_X + 190 - 380 * x2, 330 + 380 * x2); ctx.stroke(); } ctx.restore();
    ctx.restore();
    BIG('¡MAÑANA', TEXT_X, 1000, 200, PK.fire, PK.coal, T.DROP + 0.04, t, -0.04, 830);
    BIG('NO EXISTE!', TEXT_X, 1190, 200, PK.fire, PK.coal, T.DROP + 0.36, t, -0.02, 830);
    RESERVED.push([90, 190, 990, 1300]);
  } else if (set === 'check') {
    // Póster Flip #2 en papel crema: el cheque a «MI YO DEL FUTURO»; SIN FONDOS; las manos con venas de oro lo parten; detrás: HOY
    fullBg(PK.cream); halftone(200, 1600, 520, '7,7,11', 0.05);
    ctx.save(); ctx.globalAlpha = 0.05; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('SIN FONDOS · SIN FONDOS · SIN FONDOS · SIN FONDOS · SIN FONDOS ·', ((q * 280 + t * 60) % 560) - 280, q * 125, 80, PK.coal); ctx.restore();
    const f = flipIn(t, T.CHECK), tr = EV.unico - 0.1, sep = easeIn(prog(t, tr + 0.12, tr + 0.85)), CY = 760, CW = 860, CH = 420;
    // detrás del cheque: la hoja HOY
    if (t >= tr + 0.2) { const e = 1 + 0.5 * (1 - easeOut(prog(t, EV.hoy5 - 0.05, EV.hoy5 + 0.1))); ctx.save(); ctx.translate(TEXT_X, 800); ctx.rotate(0.02); ctx.scale(t >= EV.hoy5 - 0.05 ? e : 0.92, t >= EV.hoy5 - 0.05 ? e : 0.92);
      ctx.fillStyle = 'rgba(7,7,11,0.25)'; ctx.fillRect(-300 + 16, -320 + 18, 600, 640); ctx.fillStyle = PK.fire; ctx.fillRect(-300, -320, 600, 640); ctx.strokeStyle = PK.coal; ctx.lineWidth = 10; ctx.strokeRect(-300, -320, 600, 640);
      ctx.fillStyle = PK.mag; ctx.fillRect(-300, -320, 600, 150); txtC('EL ÚNICO DÍA', 0, -245, 64, PK.cream, 900, '2px'); txtC('HOY', 0, 60, 300, PK.coal, 900, '-8px'); ctx.restore(); }
    ctx.save(); ctx.translate(540, CY); ctx.scale(f.s, f.s); ctx.rotate(f.r - 0.03); ctx.translate(-540, -CY);
    const shape = (s) => { ctx.beginPath(); const jag = (y) => 12 * Math.sin(y * 0.09) + 8 * Math.sin(y * 0.23); if (s < 0) { ctx.moveTo(-CW / 2 - 5, -CH / 2 - 5); ctx.lineTo(jag(-CH / 2), -CH / 2 - 5); for (let y = -CH / 2; y <= CH / 2; y += 10) ctx.lineTo(jag(y), y); ctx.lineTo(-CW / 2 - 5, CH / 2 + 5); } else { ctx.moveTo(CW / 2 + 5, -CH / 2 - 5); ctx.lineTo(jag(-CH / 2), -CH / 2 - 5); for (let y = -CH / 2; y <= CH / 2; y += 10) ctx.lineTo(jag(y), y); ctx.lineTo(CW / 2 + 5, CH / 2 + 5); } ctx.closePath(); };
    for (const s of [-1, 1]) {
      if (sep >= 1) continue;
      ctx.save(); ctx.translate(TEXT_X + s * (40 * prog(t, tr, tr + 0.12) + 520 * sep), CY + 700 * sep * sep); ctx.rotate(s * (0.05 * prog(t, tr, tr + 0.12) + 0.9 * sep));
      if (t >= tr) { shape(s); ctx.clip(); }
      ctx.fillStyle = 'rgba(7,7,11,0.22)'; ctx.fillRect(-CW / 2 + 16, -CH / 2 + 18, CW, CH);
      check2D(CW, CH, t, s);
      if (t >= EV.pagar - 0.03) { const e = easeOut(prog(t, EV.pagar - 0.03, EV.pagar + 0.09)), sc = 2.4 - 1.25 * e; stampMark(40, 30, sc, -0.14, 1, 'SIN FONDOS', PK.mag, false); }
      ctx.restore();
    }
    // las manos (primerísimo plano): suben, agarran, tiran
    if (t >= tr - 0.45 && sep < 0.6) {
      const inn = easeOut(prog(t, tr - 0.45, tr - 0.1)), pull = 40 * prog(t, tr, tr + 0.12) + 520 * sep;
      for (const s of [-1, 1]) { const gx = TEXT_X + s * (CW / 2 - 70 + pull), gy = CY + 40 + 700 * sep * sep; inkHand(TEXT_X + s * 620, 1900, lerp(TEXT_X + s * 560, gx, inn), lerp(1700, gy, inn), 1.25, s, prog(t, tr - 0.2, tr)); }
    }
    ctx.restore();
    RESERVED.push([90, 190, 990, 1300]);
  }
  ctx.restore();
}

// ------------------------------------------------------------------ rótulos sobre el 3D: YO DE MAÑANA / YO DE HOY, las 3 promesas doradas y el SPOILER, la cuenta regresiva de la hora, la lista de las 3 acciones
function tagAt(p, txt, bg, fg, t0, t, dy = -120, rot = 0.03, avoid = []) {
  if (t < t0 || p[2] >= 1 || p[0] < -40 || p[0] > 1120) return null; const e = 1 + 0.6 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.font = `900 60px ${SANS}`; const w = ctx.measureText(txt).width + 56; const x = clamp(p[0], 130 + w / 2, 950 - w / 2); let y = clamp(p[1] + dy, 240, 1500);
  for (let k = 0; k < 6 && avoid.some(a => x - w / 2 < a[2] && x + w / 2 > a[0] && y - 60 < a[3] && y + 60 > a[1]); k++) y += 130;
  ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(rot); ctx.fillStyle = bg; ctx.fillRect(-w / 2, -48, w, 96); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-w / 2, -48, w, 96); txtC(txt, 0, 4, 60, fg, 900, '0px'); ctx.restore();
  return [x - w / 2, y - 60, x + w / 2, y + 60];
}
function overlays(t, set, fr, J) {
  const R = [];
  if (set === 'mirror') {
    // la etiqueta del reflejo y, al final, la del héroe: la misma persona
    const MJ = MOCK_J[0] && MOCK_J[0].J;
    if (MJ && t >= EV.manana5 - 0.1) { const p = S(MJ.world(MJ.head)); const r = tagAt(p, 'YO DE MAÑANA', PK.violet, PK.cream, EV.manana5 - 0.1, t, -200, -0.03); if (r) R.push(r); }
    if (J && t >= EV.hoy1 - 0.05) { const p = S(J.world(J.head)); const r = tagAt(p, 'YO DE HOY', PK.fire, PK.coal, EV.hoy1 - 0.05, t, -200, 0.03, R); if (r) R.push(r); }
    if (t >= EV.hoy1 + 0.3) { const s = 1 + 0.8 * (1 - easeOut(prog(t, EV.hoy1 + 0.3, EV.hoy1 + 0.45))); stampMark(TEXT_X, 300, 1.05 * s, -0.04, 1, '= LA MISMA PERSONA', PK.mag, true); R.push([110, 220, 970, 380]); }
  }
  if (set === 'cape') {
    // las tres promesas doradas que se tachan con el SPOILER; luego el sello SPOILER: MISMA PEREZA
    const sp = t >= EV.spoiler - 0.05;
    [[EV.ganas, 'GANAS'], [EV.disciplina, 'DISCIPLINA'], [EV.cero, 'CERO MIEDO']].forEach(([t0, txt], k) => {
      if (t < t0 - 0.06) return; const fall = sp ? easeIn(prog(t, EV.spoiler + 0.14 + 0.04 * k, EV.spoiler + 0.36 + 0.04 * k)) : 0; if (fall >= 1) return;
      const e = 1 + 0.5 * (1 - easeOut(prog(t, t0 - 0.06, t0 + 0.08))), y = 300 + k * 125 + 260 * fall;
      ctx.save(); ctx.translate(330 + k * 18 - 1100 * fall, y); ctx.scale(e, e); ctx.rotate((k % 2 ? 1 : -1) * 0.025 - 0.5 * fall);
      ctx.font = `900 56px ${SANS}`; const w = ctx.measureText('✓ ' + txt).width + 70; ctx.fillStyle = PK.coal; ctx.fillRect(-w / 2, -50, w, 100); ctx.strokeStyle = PK.fire; ctx.lineWidth = 6; ctx.strokeRect(-w / 2, -50, w, 100);
      txtC('✓ ' + txt, 0, 4, 56, PK.fire, 900, '1px');
      if (sp) { const u = easeOut(prog(t, EV.spoiler, EV.spoiler + 0.18)); ctx.strokeStyle = PK.mag; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-w / 2 + 14, 22); ctx.lineTo(-w / 2 + 14 + (w - 28) * u, -22); ctx.stroke(); }
      ctx.restore(); R.push([100, y - 60, 640, y + 60]);
    });
    if (t >= EV.spoiler + 0.4) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.spoiler + 0.4, EV.spoiler + 0.55))); stampMark(TEXT_X, 330, 1.35 * e, -0.06, 1, 'SPOILER:', PK.mag, true); R.push([110, 230, 970, 430]);
      if (t >= EV.pereza - 0.1) { const e2 = 1 + 0.9 * (1 - easeOut(prog(t, EV.pereza - 0.1, EV.pereza + 0.05))); stampMark(TEXT_X + 20, 470, 1.05 * e2, 0.04, 1, 'MISMA PEREZA', PK.coal, true); R.push([110, 400, 970, 560]); } }
  }
  if (set === 'chain') {
    // «antes de que termine esta hora»: la cuenta regresiva; luego la lista de las 3 acciones con sus checks dorados
    if (t >= EV.una2 && t < EV.cierra - 0.1) {
      const left = Math.max(0, 3599 - Math.floor((t - EV.una2) * 37)), mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0'), e = 1 + 0.4 * (1 - easeOut(prog(t, EV.una2, EV.una2 + 0.12)));
      ctx.save(); ctx.translate(TEXT_X, 330); ctx.scale(e, e); ctx.fillStyle = 'rgba(7,7,11,0.9)'; ctx.fillRect(-330, -100, 660, 200); ctx.strokeStyle = PK.mag; ctx.lineWidth = 6; ctx.strokeRect(-330, -100, 660, 200);
      txtC('QUEDA DE ESTA HORA', 0, -55, 40, PK.mag, 900, '4px'); ctx.font = `bold 108px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.cream; ctx.fillText(`${mm}:${ss}`, 0, 30); ctx.restore(); R.push([200, 220, 880, 440]);
    }
    if (t >= EV.cierra - 0.1 && t < YANK0()) {
      [[EV.cierra, EV.pantalla + 0.1, 'CIERRA LA PANTALLA'], [EV.haz, EV.trabajo + 0.2, 'HAZ EL TRABAJO'], [EV.cumple, EV.promesa2 + 0.1, 'CUMPLE LA PROMESA']].forEach(([t0, tc, txt], k) => {
        if (t < t0 - 0.08) return; const e = 1 + 0.4 * (1 - easeOut(prog(t, t0 - 0.08, t0 + 0.05))), y = 285 + k * 112, done = t >= tc;
        ctx.save(); ctx.translate(140, y); ctx.scale(e, e); ctx.fillStyle = 'rgba(7,7,11,0.88)'; ctx.fillRect(0, -46, 790, 92); ctx.strokeStyle = done ? PK.fire : PK.cream; ctx.lineWidth = 5; ctx.strokeRect(0, -46, 790, 92);
        ctx.strokeStyle = PK.cream; ctx.lineWidth = 6; ctx.strokeRect(24, -28, 56, 56);
        if (done) { const u = easeOut(prog(t, tc, tc + 0.15)); ctx.strokeStyle = PK.fire; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(30 + 18 * Math.min(1, u * 2), 18 * Math.min(1, u * 2)); if (u > 0.5) ctx.lineTo(48 + 46 * (u - 0.5) * 2, 18 - 52 * (u - 0.5) * 2); ctx.stroke(); }
        ctx.font = `900 50px ${SANS}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = done ? PK.fire : PK.cream; ctx.fillText(txt, 108, 4); ctx.restore();
      });
      R.push([110, 220, 960, 600]);
    }
  }
  return R.length ? R.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]) : null;
}
const FINAL_TITLE_T = () => EV.sigueme - 0.1;
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { hook: 'cream', nox: 'red', check: 'cream' };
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
  const one = !P.serif && P.words.length === 1, size = P.serif ? 96 : one ? (b.text.replace(/[^A-ZÁÉÍÓÚÑ]/g, '').length >= 9 ? 150 : 190) : 118;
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
  if (set === 'hook' || set === 'nox') return null;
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
// ------------------------------------------------------------------ el cierre de la temporada: MAÑANA NO EXISTE (crema) / ROMPE LA CADENA HOY (amarillo eléctrico sobre barra roja alarma)
function finalTitle(t, fr) {
  const t0 = FINAL_TITLE_T(); if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 320); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 96px ${SANS}`; ctx.letterSpacing = '1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s1 = Math.min(1, 800 / ctx.measureText('MAÑANA NO EXISTE').width); ctx.scale(s1, s1);
  ctx.fillStyle = 'rgba(7,7,11,0.85)'; ctx.fillText('MAÑANA NO EXISTE', 6, 6); ctx.fillStyle = PK.cream; ctx.fillText('MAÑANA NO EXISTE', 0, 0);
  ctx.letterSpacing = '0px'; ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 545); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.mag; ctx.fillRect(-415, -125, 830, 250); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.strokeRect(-415, -125, 830, 250);
  ctx.font = `900 118px ${SANS}`; ctx.letterSpacing = '-3px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 780 / ctx.measureText('CADENA HOY').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.coal; ctx.fillText('ROMPE LA', 6, -50); ctx.fillText('CADENA HOY', 6, 72); ctx.fillStyle = PK.fire; ctx.fillText('ROMPE LA', 0, -56); ctx.fillText('CADENA HOY', 0, 66); ctx.letterSpacing = '0px';
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false, LAST_J = null;
const GRADE = { mirror: '#f4eeff', cape: '#f6efff', chain: '#f8f0ff', cal: '#fff0f6', hour: '#fff6ea', top: '#fff4ee' };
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
  if (set === 'mirror') { const p = S(V3(MIR_XC, 1.2, RW_Z)); if (p[2] < 1) hl.push([p[0], p[1], 520, '157,78,221', 0.18]); }
  if (set === 'cal' || set === 'hour') { const p = S(V3(MONO_X, 1.6, MONO_Z + 0.3)); const m = set === 'hour' ? 1 : smooth(prog(t, EV.hoy3 - 0.4, EV.hoy3 + 0.4)); if (p[2] < 1 && m > 0) hl.push([p[0], p[1], 700, '255,183,3', 0.22 * m]); }
  if (set === 'chain') { if (t < EV.pantalla) { const p = S(PHONE_P()); if (p[2] < 1) hl.push([p[0], p[1], 260, '255,58,168', 0.2]); } if (t >= BRK()) { const m = CH_A().lerp(V3(HX_C + 0.12, 2.02, -0.65), (CH_MID + 0.5) / CH_N), p = S(m); if (p[2] < 1) hl.push([p[0], p[1], 900, '255,230,0', 0.55 * pulse(t, BRK(), 0.5)]); } }
  if (set === 'top') { const p = S(V3(TOP_X + 34, 3.5, -95)); if (p[2] < 1) hl.push([p[0], p[1], 900, '255,200,90', 0.3]); }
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
  for (const [tt, c] of [[EV.mentira, '255,30,39'], [EV.superpoderes - 0.05, '255,230,0'], [EV.spoiler - 0.05, '245,240,232'], [T.DROP, '255,230,0'], [EV.hoy3, '255,183,3'], [T.CHECK, '245,240,232'], [EV.pagar, '255,30,39'], [EV.brk, '255,230,0'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr, LAST_J); if (o) RESERVED.push(o); }
  if (set === 'top' && t >= FINAL_TITLE_T() - 0.05) RESERVED.push([90, 190, 990, 760]);
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return null; };
  const bdg = (txt, rot, cr, t0, sc = 1) => { const y = bY(60); if (y) RESERVED.push(badge(txt, TEXT_X, y, rot, cr, t0, t, fr, sc)); };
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
window.__dbg = () => ({ PL, camera, heroAt, scene, THREE, V3, EV, SUBS, J: () => LAST_J, setAt, CHAIN, MONOL, MOCK_J: () => MOCK_J });
window.__ready = true;
