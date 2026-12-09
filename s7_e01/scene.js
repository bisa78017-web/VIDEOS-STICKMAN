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

// ------------------------------------------------------------------ paleta T7 E01 (negro carbón, violeta neón, amarillo eléctrico, rojo alarma, papel crema + oro kintsugi)
// claves de color del póster: mag = rojo alarma, cyan = violeta neón (más claro para leerse sobre negro), fire = amarillo eléctrico; gold = oro kintsugi
const PK = { coal: '#08080D', mag: '#FF1E27', fire: '#FFE600', cyan: '#B57BFF', violet: '#9D4EDD', cream: '#F5F0E8', gold: '#FFB703', yellow: '#FFE600', red: '#FF1E27', green: '#9D4EDD', orange: '#FF1E27', blue: '#9D4EDD', lime: '#FFE600', turq: '#9D4EDD', magenta: '#FF1E27', white: '#FFFFFF' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const STAGE_X = 0, SITE_X = 80;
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



// ------------------------------------------------------------------ T7 E01: el TEATRO (escenario de tablas, telón rojo, proscenio dorado, decorado de cartón, la brújula gigante, la puerta iluminada,
// el contrato dorado y el reloj de 5 s que bajan de la tramoya, la bombilla gigante, la lupa de papel crema y la platea en sombra) y la OBRA al amanecer (la pirámide de 90 bloques luminosos)
const serifTex = (txt, w = 512, h = 160, bg = '#F5F0E8', c = '#08080D') => flatTex((g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = c; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = c; g.font = `italic 700 ${Math.round(h * 0.5)}px "Liberation Serif", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const s = Math.min(1, (w - 40) / g.measureText(txt).width); g.save(); g.translate(w / 2, h / 2 + 4); g.scale(s, s); g.fillText(txt, 0, 0); g.restore(); }, w, h);
const gradTex = (stops, w = 8, h = 256) => flatTex((g) => { const gr = g.createLinearGradient(0, 0, 0, h); for (const [o, c] of stops) gr.addColorStop(o, c); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, w, h);
// cono de luz volumétrico (ápice en el origen, base a distancia 1 hacia -y): se orienta y escala cada cuadro
const BEAM_T = gradTex([[0, 'rgba(255,255,255,0)'], [0.55, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,1)']]);
function beam(grp, c) {
  const g = new THREE.ConeGeometry(1, 1, 40, 1, true); g.translate(0, -0.5, 0);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: BEAM_T, color: col(c), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
  m.renderOrder = 6; grp.add(m);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ map: SOFT, color: col(c), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  pool.rotation.x = -Math.PI / 2; pool.renderOrder = 5; grp.add(pool);
  return { m, pool };
}
function aimBeam(b, src, dst, rad, op = 0.16) {
  const d = dst.clone().sub(src), L = d.length(); b.m.position.copy(src); b.m.quaternion.setFromUnitVectors(V3(0, -1, 0), d.normalize()); b.m.scale.set(rad, L, rad); b.m.material.opacity = op; b.m.visible = op > 0.001;
  b.pool.position.set(dst.x, dst.y + 0.004, dst.z); b.pool.scale.set(rad * 1.25, rad * 1.25, 1); b.pool.material.opacity = 2.6 * op; b.pool.visible = op > 0.001;
}
// ================================================================== EL TEATRO
const STAGE_G = new THREE.Group(); scene.add(STAGE_G);
const ST_FRONT = 1.6, ST_BACK = -3.4, PRO_X = 4.3, PRO_Z = 1.42, PRO_TOP = 4.6;
const HX_S = STAGE_X - 0.15, SZ = -0.2;                              // el héroe en el centro del escenario
const COMP = V3(STAGE_X - 1.55, 1.3, -0.55), COMP_R = 0.62;           // la brújula gigante sobre su trípode
const DOOR_X = STAGE_X + 1.35, DOOR_W = 1.05, DOOR_H = 2.25;          // la puerta iluminada del fondo
const SCROLL_X = STAGE_X + 1.05, SCROLL_Z = -0.75, SCROLL_W = 1.0, SCROLL_H = 1.36, SCROLL_Y = 1.62;   // el contrato dorado (centro, ya bajado)
const CLK5 = V3(STAGE_X - 0.95, 2.45, -1.1), BULB_Y = 2.72;
const LUPA = V3(STAGE_X - 0.55, 0.92, 0.32), LUPA_R = 0.74;
let COMPASS = null, NEEDLE = null, DOOR_LIGHT = null, SCROLL = null, CLOCK5 = null, BULB = null, LUPA_G = null, SEATS = null, FLOOR_ARROW = null; const ST_BEAMS = [], FOOT = [], MAIN_CURT = [];
{
  // tablas del escenario (barniz oscuro, brillo), borde con moldura dorada, candilejas
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(10.6, ST_FRONT - ST_BACK + 0.2), stdM('#ffffff', { map: tiled(T_WOOD, 6, 3), color: col('#7a4a30'), roughness: 0.32, metalness: 0.1 }));
  fl.rotation.x = -Math.PI / 2; fl.position.set(STAGE_X, 0, (ST_FRONT + ST_BACK) / 2); STAGE_G.add(fl);
  box(STAGE_G, stdM('#1a0c08', { roughness: 0.6 }), STAGE_X - 5.3, STAGE_X + 5.3, -1.1, 0, ST_FRONT, ST_FRONT + 0.06);
  box(STAGE_G, goldM, STAGE_X - 5.3, STAGE_X + 5.3, -0.06, 0.012, ST_FRONT + 0.04, ST_FRONT + 0.1);
  for (let k = 0; k < 17; k++) { const x = STAGE_X - 4 + k * 0.5; const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), basic(col('#ffe8a0'))); b.position.set(x, 0.04, ST_FRONT - 0.08); STAGE_G.add(b); FOOT.push(glowSprite(STAGE_G, x, 0.08, ST_FRONT - 0.05, 0.5, '#ffd060', 0.5)); box(STAGE_G, stdM('#2a1a10', { metalness: 0.5 }), x - 0.09, x + 0.09, 0, 0.05, ST_FRONT - 0.14, ST_FRONT - 0.02); }
  // el foso y la PLATEA en sombra: butacas de terciopelo y las cabezas del público (siluetas)
  SEATS = new THREE.Group(); STAGE_G.add(SEATS);
  { const pit = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.0), stdM('#050304')); pit.rotation.x = -Math.PI / 2; pit.position.set(STAGE_X, -1.1, ST_FRONT + 0.55); SEATS.add(pit);
    const fl2 = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), stdM('#1a0a10', { roughness: 0.9 })); fl2.rotation.x = -Math.PI / 2; fl2.position.set(STAGE_X, -1.15, ST_FRONT + 5); SEATS.add(fl2);
    const seatM = stdM('#5a0a14', { roughness: 0.85 }), headM = stdM('#0a0608', { roughness: 0.9 }), r = mulberry32(17);
    for (let row = 0; row < 4; row++) { const z = ST_FRONT + 1.4 + row * 0.95, yb = -1.15 + row * 0.28;
      for (let k = 0; k < 16; k++) { const x = STAGE_X - 4.8 + k * 0.64 + (row % 2) * 0.32; box(SEATS, seatM, x - 0.26, x + 0.26, yb, yb + 0.95, z, z + 0.12); box(SEATS, stdM('#3a060c'), x - 0.27, x + 0.27, yb + 0.92, yb + 0.99, z - 0.02, z + 0.14);
        if (r() < 0.72) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), headM); h.scale.set(1, 1.15, 1); h.position.set(x + (r() - 0.5) * 0.08, yb + 1.12 + r() * 0.06, z - 0.12); SEATS.add(h); box(SEATS, headM, x - 0.17, x + 0.17, yb + 0.6, yb + 1.0, z - 0.2, z - 0.05); } } } }
  // PROSCENIO dorado + telón de terciopelo rojo recogido a los lados + bambalina festoneada
  const pm = stdM('#ffffff', { map: T_GOLD, metalness: 0.75, roughness: 0.3, emissive: col('#6a3a00'), emissiveIntensity: 0.25, emissiveMap: T_GOLD });
  for (const s of [-1, 1]) { box(STAGE_G, pm, STAGE_X + s * PRO_X - 0.3, STAGE_X + s * PRO_X + 0.3, -1.1, PRO_TOP, PRO_Z - 0.2, PRO_Z + 0.2); for (let k = 0; k < 6; k++) box(STAGE_G, goldM, STAGE_X + s * PRO_X - 0.34, STAGE_X + s * PRO_X + 0.34, 0.4 + k * 0.75, 0.46 + k * 0.75, PRO_Z - 0.22, PRO_Z + 0.24); }
  box(STAGE_G, pm, STAGE_X - PRO_X - 0.3, STAGE_X + PRO_X + 0.3, PRO_TOP, PRO_TOP + 0.7, PRO_Z - 0.2, PRO_Z + 0.2);
  { const cr = new THREE.Mesh(new THREE.CircleGeometry(0.5, 32), pm); cr.position.set(STAGE_X, PRO_TOP + 0.35, PRO_Z + 0.21); STAGE_G.add(cr); plane(STAGE_G, labelTex([{ t: 'T7', size: 120, y: 92, c: '#08080D' }], 256, 160, { bg: 'rgba(0,0,0,0)' }), 0.5, 0.31, STAGE_X, PRO_TOP + 0.35, PRO_Z + 0.22); }
  const velvet = flatTex((g, w, h) => { for (let x = 0; x < w; x++) { const s = 0.5 + 0.5 * Math.sin(x / w * Math.PI * 22); const c = Math.round(70 + 110 * s); g.fillStyle = `rgb(${c},${Math.round(c * 0.06)},${Math.round(c * 0.1)})`; g.fillRect(x, 0, 1, h); } const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.25, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.35)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 512, 256);
  const curtain = (x0, x1, y0, y1, z, folds, gath = 0) => { const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0, 60, 8), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = (P.getX(i) + (x1 - x0) / 2) / (x1 - x0), v = (P.getY(i) + (y1 - y0) / 2) / (y1 - y0); P.setZ(i, 0.09 * Math.sin(u * Math.PI * folds) * (1 + gath * (1 - v))); if (gath) P.setX(i, P.getX(i) * (1 - 0.35 * gath * Math.pow(1 - v, 2) * Math.sin(v * Math.PI * 0.9))); } g.computeVertexNormals(); const m = new THREE.Mesh(g, stdM('#ffffff', { map: velvet, roughness: 0.85, side: THREE.DoubleSide })); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); STAGE_G.add(m); return m; };
  curtain(STAGE_X - PRO_X + 0.25, STAGE_X - 2.75, 0, PRO_TOP, PRO_Z - 0.32, 9, 0.6); curtain(STAGE_X + 2.75, STAGE_X + PRO_X - 0.25, 0, PRO_TOP, PRO_Z - 0.32, 9, 0.6);
  // EL TELÓN PRINCIPAL: dos paños que se abren en el gancho (cada paño se recoge hacia su lado)
  for (const s of [-1, 1]) { const w = PRO_X - 0.25, g = new THREE.PlaneGeometry(w, PRO_TOP - 0.3, 70, 6), P = g.attributes.position; g.translate(-s * w / 2, 0, 0);
    for (let i = 0; i < P.count; i++) P.setZ(i, 0.1 * Math.sin(P.getX(i) / w * Math.PI * 24));
    g.computeVertexNormals(); const m = new THREE.Mesh(g, stdM('#ffffff', { map: velvet, roughness: 0.8, side: THREE.DoubleSide })); m.position.set(STAGE_X + s * (PRO_X - 0.25), (PRO_TOP - 0.3) / 2, PRO_Z - 0.12); STAGE_G.add(m); MAIN_CURT.push(m); }
  { const g = new THREE.PlaneGeometry(2 * PRO_X - 0.5, 0.9, 80, 6), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = (P.getX(i) + PRO_X) / (2 * PRO_X), v = (P.getY(i) + 0.45) / 0.9; P.setZ(i, 0.06 * Math.sin(u * Math.PI * 30)); P.setY(i, P.getY(i) + (1 - v) * 0.18 * Math.abs(Math.sin(u * Math.PI * 7))); } g.computeVertexNormals(); const m = new THREE.Mesh(g, stdM('#ffffff', { map: velvet, roughness: 0.85, side: THREE.DoubleSide })); m.position.set(STAGE_X, PRO_TOP - 0.42, PRO_Z - 0.3); STAGE_G.add(m);
    for (let k = 0; k < 15; k++) { const tz = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 8), goldM); tz.rotation.x = Math.PI; tz.position.set(STAGE_X - PRO_X + 0.5 + k * 0.55, PRO_TOP - 0.98, PRO_Z - 0.28); STAGE_G.add(tz); } }
  for (const s of [-1, 1]) { const rope = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 20), goldM); rope.position.set(STAGE_X + s * 3.3, 1.1, PRO_Z - 0.2); STAGE_G.add(rope); }
  // paredes laterales y fondo negro de tramoya; el telón de fondo pintado (cielo falso violeta con estrellas pintadas)
  const blackM = stdM('#0a070c', { roughness: 0.95 });
  box(STAGE_G, blackM, STAGE_X - 5.3, STAGE_X - 5.1, 0, 6, ST_BACK - 0.6, PRO_Z); box(STAGE_G, blackM, STAGE_X + 5.1, STAGE_X + 5.3, 0, 6, ST_BACK - 0.6, PRO_Z);
  const drop = flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#12062a'); gr.addColorStop(0.6, '#3a1260'); gr.addColorStop(1, '#5a1a6a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = mulberry32(5); for (let k = 0; k < 90; k++) { const x = r() * w, y = r() * h * 0.7, s = 2 + r() * 5; g.fillStyle = `rgba(255,230,120,${0.4 + r() * 0.5})`; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, rr = i % 2 ? s * 0.45 : s; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); } g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3; for (let x = 0; x < w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }, 1024, 512);
  const dm = stdM('#ffffff', { map: drop, roughness: 0.9 });
  box(STAGE_G, dm, STAGE_X - 5.1, DOOR_X - DOOR_W / 2 - 0.08, 0, 5.6, ST_BACK - 0.1, ST_BACK); box(STAGE_G, dm, DOOR_X + DOOR_W / 2 + 0.08, STAGE_X + 5.1, 0, 5.6, ST_BACK - 0.1, ST_BACK); box(STAGE_G, dm, DOOR_X - DOOR_W / 2 - 0.08, DOOR_X + DOOR_W / 2 + 0.08, DOOR_H + 0.08, 5.6, ST_BACK - 0.1, ST_BACK);
  box(STAGE_G, blackM, STAGE_X - 5.3, STAGE_X + 5.3, 5.6, 6.0, ST_BACK - 0.6, PRO_Z);
  // decorado de CARTÓN: luna, nubes colgadas de alambres, dos árboles de triplay con sus puntales a la vista (es teatro)
  const card = (c) => stdM(c, { roughness: 0.95, side: THREE.DoubleSide });
  { const moon = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), card('#f0e0a0')); moon.position.set(STAGE_X - 2.6, 3.9, ST_BACK + 0.35); STAGE_G.add(moon); rod(STAGE_G, metalM, V3(STAGE_X - 2.6, 4.32, ST_BACK + 0.35), V3(STAGE_X - 2.6, 5.6, ST_BACK + 0.35), 0.004, 4); glowSprite(STAGE_G, STAGE_X - 2.6, 3.9, ST_BACK + 0.4, 1.4, '#ffe8a0', 0.3); }
  for (const [x, y, z, s] of [[-1.2, 4.3, -2.6, 1], [2.9, 4.0, -2.9, 0.8], [0.4, 4.6, -2.2, 0.7]]) { const sh = new THREE.Shape(); sh.moveTo(-0.7, 0); sh.bezierCurveTo(-0.75, 0.35, -0.35, 0.45, -0.2, 0.3); sh.bezierCurveTo(-0.1, 0.6, 0.35, 0.6, 0.35, 0.32); sh.bezierCurveTo(0.6, 0.42, 0.85, 0.2, 0.7, 0); sh.lineTo(-0.7, 0); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), card('#e8e0f0')); m.scale.set(s, s, 1); m.position.set(STAGE_X + x, y, z); STAGE_G.add(m); rod(STAGE_G, metalM, V3(STAGE_X + x, y + 0.5 * s, z), V3(STAGE_X + x, 5.6, z), 0.004, 4); }
  for (const [x, s] of [[-3.6, 1], [3.75, -1]]) { const sh = new THREE.Shape(); sh.moveTo(-0.15, 0); sh.lineTo(-0.12, 1.2); sh.bezierCurveTo(-0.9, 1.1, -0.9, 2.2, -0.3, 2.3); sh.bezierCurveTo(-0.4, 3.0, 0.5, 3.2, 0.55, 2.5); sh.bezierCurveTo(1.1, 2.3, 0.9, 1.2, 0.12, 1.2); sh.lineTo(0.15, 0); sh.lineTo(-0.15, 0);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), card('#2a4a3a')); m.position.set(STAGE_X + x, 0, -2.4); STAGE_G.add(m); rod(STAGE_G, darkWood, V3(STAGE_X + x, 1.6, -2.42), V3(STAGE_X + x + 0.6 * s * 0 , 0, -3.1), 0.03, 6); box(STAGE_G, stdM('#3a2a20'), STAGE_X + x - 0.25, STAGE_X + x + 0.25, 0, 0.18, -3.25, -2.95); }
  // la PUERTA ILUMINADA: marco, hoja entreabierta, luz dorada que se derrama por el piso; letrero de neón SALIDA
  { const fm = stdM('#2a1a12', { roughness: 0.6 }), z = ST_BACK;
    box(STAGE_G, fm, DOOR_X - DOOR_W / 2 - 0.1, DOOR_X - DOOR_W / 2, 0, DOOR_H + 0.1, z - 0.05, z + 0.12); box(STAGE_G, fm, DOOR_X + DOOR_W / 2, DOOR_X + DOOR_W / 2 + 0.1, 0, DOOR_H + 0.1, z - 0.05, z + 0.12); box(STAGE_G, fm, DOOR_X - DOOR_W / 2 - 0.1, DOOR_X + DOOR_W / 2 + 0.1, DOOR_H, DOOR_H + 0.12, z - 0.05, z + 0.12);
    const lit = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W, DOOR_H), new THREE.MeshBasicMaterial({ map: flatTex((g, w, h) => { const gr = g.createRadialGradient(w / 2, h * 0.6, 4, w / 2, h * 0.6, h * 0.7); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, '#fff4c0'); gr.addColorStop(1, '#ffb703'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 128, 256), toneMapped: false })); lit.position.set(DOOR_X, DOOR_H / 2, z - 0.06); STAGE_G.add(lit);
    const leaf = new THREE.Group(); leaf.position.set(DOOR_X + DOOR_W / 2, 0, z - 0.04); STAGE_G.add(leaf); box(leaf, stdM('#5a2a1a', { roughness: 0.5 }), -DOOR_W, 0, 0, DOOR_H, -0.05, 0); leaf.rotation.y = 1.05; { const k = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), goldM); k.position.set(-DOOR_W + 0.1, 1.05, 0.02); leaf.add(k); }
    const spill = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,230,150,0.9)'); gr.addColorStop(1, 'rgba(255,183,3,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(w * 0.36, 0); g.lineTo(w * 0.64, 0); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill(); }, 256, 256), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    spill.rotation.x = -Math.PI / 2; spill.scale.set(2.6, 2.8, 1); spill.position.set(DOOR_X - 0.15, 0.006, z + 1.4); spill.renderOrder = 4; STAGE_G.add(spill);
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3.2), new THREE.MeshBasicMaterial({ map: gradTex([[0, 'rgba(255,230,160,0)'], [1, 'rgba(255,230,160,0.5)']]), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    shaft.position.set(DOOR_X - 0.1, 1.2, z + 0.9); shaft.rotation.x = -0.9; shaft.renderOrder = 4; STAGE_G.add(shaft);
    DOOR_LIGHT = { lit, spill, shaft, leaf, glow: glowSprite(STAGE_G, DOOR_X, 1.2, z + 0.15, 3.2, '#FFE600', 0.45) };
    DOOR_LIGHT.sign = neonSign(STAGE_G, 'SALIDA', DOOR_X, DOOR_H + 0.42, z + 0.06, 0.95, 0.24, '#FFE600', 150); }
  // la FLECHA de neón del piso: de los pies del héroe a la puerta (se enciende cuando la brújula se clava)
  { const g = new THREE.Group(); g.position.set(STAGE_X + 0.35, 0.008, -1.25); g.rotation.y = 0.72; STAGE_G.add(g); const nm = neonM('#FFE600');
    for (let k = 0; k < 5; k++) { const ch = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.05), nm); ch.rotation.x = -Math.PI / 2; ch.position.set(-0.9 + k * 0.36, 0, 0); g.add(ch); }
    const hd = new THREE.Shape(); hd.moveTo(0, 0.2); hd.lineTo(0.34, 0); hd.lineTo(0, -0.2); hd.lineTo(0.06, 0); hd.lineTo(0, 0.2); const h = new THREE.Mesh(new THREE.ShapeGeometry(hd), nm); h.rotation.x = -Math.PI / 2; h.position.set(0.95, 0, 0); g.add(h);
    FLOOR_ARROW = { g, glow: glowSprite(STAGE_G, STAGE_X + 0.4, 0.05, -1.3, 2.4, '#FFE600', 0.4) }; }
  // TRAMOYA: varas con cañones de luz, cuerdas y sacos de arena, escalera, la «luz fantasma», baúles de utilería, el perchero de vestuario, máscaras
  for (const [z, n] of [[-1.0, 7], [-2.5, 6]]) { rod(STAGE_G, metalM, V3(STAGE_X - 4.6, 4.35, z), V3(STAGE_X + 4.6, 4.35, z), 0.025, 6);
    for (let k = 0; k < n; k++) { const x = STAGE_X - 3.6 + k * (7.2 / (n - 1)); const lg = new THREE.Group(); lg.position.set(x, 4.2, z); lg.rotation.x = 0.6 + 0.1 * Math.sin(k); STAGE_G.add(lg); cyl(lg, stdM('#14141a', { metalness: 0.6, roughness: 0.4 }), 0, -0.18, 0.18, 0, 0.1, 0.12); const lens = new THREE.Mesh(new THREE.CircleGeometry(0.085, 16), basic(col(k % 3 ? '#ffe8b0' : '#c48cff'))); lens.rotation.x = Math.PI / 2; lens.position.y = -0.185; lg.add(lens); for (const s of [-1, 1]) { const bd = box(lg, stdM('#14141a'), -0.1, 0.1, -0.3, -0.18, -0.005, 0.005); bd.position.z = s * 0.1; bd.rotation.x = s * 0.5; } } }
  for (let k = 0; k < 7; k++) { const x = STAGE_X + 4.55 - k * 0.07; rod(STAGE_G, stdM('#c8b890', { roughness: 0.9 }), V3(x, 0.9 + (k % 3) * 0.4, -1.8 + k * 0.12), V3(x, 5.6, -1.8 + k * 0.12), 0.008, 4); if (k % 2 === 0) { const sb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), stdM('#6a5a3a', { roughness: 1 })); sb.scale.set(0.9, 1.3, 0.9); sb.position.set(x, 0.75 + (k % 3) * 0.4, -1.8 + k * 0.12); STAGE_G.add(sb); } }
  box(STAGE_G, darkWood, STAGE_X + 4.75, STAGE_X + 4.95, 0.8, 1.0, -2.3, -0.9);
  for (const s of [-0.22, 0.22]) rod(STAGE_G, darkWood, V3(STAGE_X - 4.6 + s, 0, -3.0), V3(STAGE_X - 4.45 + s, 4.2, -3.2), 0.025, 6); for (let k = 0; k < 12; k++) { const u = (k + 0.5) / 12; rod(STAGE_G, darkWood, V3(STAGE_X - 4.82 + 0.15 * u, 4.2 * u, -3.0 - 0.2 * u), V3(STAGE_X - 4.38 + 0.15 * u, 4.2 * u, -3.0 - 0.2 * u), 0.015, 4); }
  { const x = STAGE_X + 3.3, z = -2.7; cyl(STAGE_G, metalM, x, 0, 0.06, z, 0.25, 0.25, 16); rod(STAGE_G, metalM, V3(x, 0.06, z), V3(x, 1.65, z), 0.02, 6); const bl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), basic(col('#fff4d0'))); bl.position.set(x, 1.72, z); STAGE_G.add(bl); for (let k = 0; k < 4; k++) rod(STAGE_G, metalM, V3(x, 1.65, z), V3(x + 0.09 * Math.cos(k * 1.57), 1.82, z + 0.09 * Math.sin(k * 1.57)), 0.006, 4); glowSprite(STAGE_G, x, 1.72, z, 1.2, '#fff4d0', 0.6); }
  for (const [x, z, w, h, lbl, ry] of [[-4.2, -1.4, 0.7, 0.55, 'UTILERÍA', 0.2], [-3.9, -0.7, 0.55, 0.42, 'FRÁGIL', -0.3], [4.0, 0.4, 0.62, 0.5, 'ACTO III', 0.4]]) { const cg = new THREE.Group(); cg.position.set(STAGE_X + x, 0, z); cg.rotation.y = ry; STAGE_G.add(cg); box(cg, stdM('#6a4a2a', { roughness: 0.85 }), -w / 2, w / 2, 0, h, -w * 0.4, w * 0.4); box(cg, stdM('#3a2a1a'), -w / 2 - 0.01, w / 2 + 0.01, h - 0.05, h, -w * 0.4 - 0.01, w * 0.4 + 0.01); plane(cg, labelTex([{ t: lbl, size: 64, y: 70, c: '#08080D' }], 320, 110, { bg: '#d8c090' }), w * 0.8, w * 0.27, 0, h * 0.55, w * 0.4 + 0.004); }
  { const x = STAGE_X - 3.3, z = -3.0; rod(STAGE_G, metalM, V3(x - 0.6, 1.7, z), V3(x + 0.6, 1.7, z), 0.015, 6); for (const s of [-0.6, 0.6]) rod(STAGE_G, metalM, V3(x + s, 0, z), V3(x + s, 1.7, z), 0.015, 6);
    for (const [dx, c] of [[-0.4, '#FF1E27'], [-0.12, '#9D4EDD'], [0.18, '#FFE600'], [0.42, '#F5F0E8']]) { const cs = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.85, 10, 1, true), stdM(c, { roughness: 0.8, side: THREE.DoubleSide })); cs.position.set(x + dx, 1.22, z + 0.05); STAGE_G.add(cs); } }
  for (const [x, rz, c, smile] of []) { const mask = plane(STAGE_G, flatTex((g, w, h) => { g.fillStyle = c; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.42, h * 0.46, 0, 0, 7); g.fill(); g.strokeStyle = '#08080D'; g.lineWidth = 8; g.stroke(); g.fillStyle = '#08080D'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + s * w * 0.17, h * 0.4, w * 0.09, h * 0.05, s * smile * 0.3, 0, 7); g.fill(); } g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h * (smile > 0 ? 0.55 : 0.8), w * 0.18, smile > 0 ? 0.2 : Math.PI + 0.2, smile > 0 ? Math.PI - 0.2 : 2 * Math.PI - 0.2); g.stroke(); }, 256, 300), 0.34, 0.4, STAGE_X + x, 3.05, ST_BACK + 0.02); mask.rotation.z = rz; }
  // LA BRÚJULA GIGANTE: trípode de latón, caja, rosa de los vientos (canvas), aguja de neón amarillo
  { COMPASS = new THREE.Group(); COMPASS.position.copy(COMP); STAGE_G.add(COMPASS);
    const brass = stdM('#c8a040', { metalness: 0.85, roughness: 0.3, emissive: col('#3a2400'), emissiveIntensity: 0.3 });
    for (const a of [0.4, 2.5, 4.6]) rod(STAGE_G, brass, V3(COMP.x, COMP.y - 0.55, COMP.z - 0.12), V3(COMP.x + 0.5 * Math.cos(a), 0, COMP.z - 0.12 + 0.4 * Math.sin(a)), 0.025, 6);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(COMP_R + 0.06, COMP_R + 0.06, 0.14, 48, 1, true), brass); rim.rotation.x = Math.PI / 2; COMPASS.add(rim);
    const back = new THREE.Mesh(new THREE.CircleGeometry(COMP_R + 0.06, 48), brass); back.position.z = -0.07; back.rotation.y = Math.PI; COMPASS.add(back);
    const face = new THREE.Mesh(new THREE.CircleGeometry(COMP_R, 48), new THREE.MeshBasicMaterial({ toneMapped: false, map: flatTex((g, w, h) => { g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.strokeStyle = '#08080D'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, w * 0.46, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, w * 0.38, 0, 7); g.stroke();
      for (let k = 0; k < 72; k++) { const a = k * Math.PI / 36, r0 = k % 9 === 0 ? w * 0.36 : w * 0.42; g.lineWidth = k % 9 === 0 ? 5 : 2; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * w * 0.46, Math.sin(a) * w * 0.46); g.stroke(); }
      g.fillStyle = 'rgba(157,78,221,0.25)'; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = k % 2 ? w * 0.16 : w * 0.32; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - 0.18) * r * 0.3, Math.sin(a - 0.18) * r * 0.3); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + 0.18) * r * 0.3, Math.sin(a + 0.18) * r * 0.3); g.fill(); }
      g.fillStyle = '#08080D'; g.font = '900 56px "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], ['O', -1, 0]].forEach(([l, x, y]) => g.fillText(l, x * w * 0.29, y * w * 0.29)); }, 512, 512) }));
    face.position.z = 0.01; COMPASS.add(face);
    const gl = new THREE.Mesh(new THREE.CircleGeometry(COMP_R, 48), new THREE.MeshBasicMaterial({ color: col('#ffffff'), transparent: true, opacity: 0.08, depthWrite: false })); gl.position.z = 0.07; COMPASS.add(gl);
    NEEDLE = new THREE.Group(); NEEDLE.position.z = 0.04; COMPASS.add(NEEDLE);
    const ns = new THREE.Shape(); ns.moveTo(COMP_R * 0.92, 0); ns.lineTo(0, 0.07); ns.lineTo(-COMP_R * 0.6, 0.035); ns.lineTo(-COMP_R * 0.6, -0.035); ns.lineTo(0, -0.07); ns.lineTo(COMP_R * 0.92, 0);
    const nd = new THREE.Mesh(new THREE.ShapeGeometry(ns), neonM('#FFE600')); NEEDLE.add(nd); const cap = new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), brass); cap.position.z = 0.005; NEEDLE.add(cap);
    COMPASS.userData.glow = glowSprite(STAGE_G, COMP.x, COMP.y, COMP.z + 0.15, 1.6, '#FFE600', 0.0); }
  // EL CONTRATO DORADO (baja de la tramoya colgado de dos cuerdas) y EL RELOJ DE 5 SEGUNDOS
  { SCROLL = new THREE.Group(); STAGE_G.add(SCROLL); const [c, g] = canvas(640, 870); SCROLL.userData.cv = { c, g, tex: cvTex(c), last: null };
    const pm2 = new THREE.Mesh(new THREE.PlaneGeometry(SCROLL_W, SCROLL_H), new THREE.MeshBasicMaterial({ map: SCROLL.userData.cv.tex, toneMapped: false })); SCROLL.add(pm2);
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, SCROLL_W + 0.16, 16), goldM); r.rotation.z = Math.PI / 2; r.position.set(0, s * (SCROLL_H / 2 + 0.03), 0.01); SCROLL.add(r); for (const e of [-1, 1]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), goldM); k.position.set(e * (SCROLL_W / 2 + 0.1), s * (SCROLL_H / 2 + 0.03), 0.01); SCROLL.add(k); } }
    SCROLL.userData.ropes = [-1, 1].map((s) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), stdM('#c8b890')); r.geometry.translate(0, 0.5, 0); r.position.set(s * SCROLL_W * 0.42, SCROLL_H / 2 + 0.06, 0); SCROLL.add(r); return r; });
    SCROLL.userData.glow = glowSprite(STAGE_G, SCROLL_X, SCROLL_Y, SCROLL_Z - 0.1, 2.4, '#FFB703', 0.0); }
  { CLOCK5 = new THREE.Group(); STAGE_G.add(CLOCK5); const [c, g] = canvas(512, 512); CLOCK5.userData.cv = { c, g, tex: cvTex(c), last: null };
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), new THREE.MeshBasicMaterial({ map: CLOCK5.userData.cv.tex, toneMapped: false })); f.position.z = 0.03; CLOCK5.add(f);
    const rimM = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.035, 10, 40), stdM('#14141a', { metalness: 0.7, roughness: 0.3 })); CLOCK5.add(rimM); const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.05, 40), stdM('#14141a')); bk.rotation.x = Math.PI / 2; CLOCK5.add(bk);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 4, 6), stdM('#c8b890')); r.geometry.translate(0, 2.43, 0); CLOCK5.add(r);
    CLOCK5.userData.glow = glowSprite(STAGE_G, CLK5.x, CLK5.y, CLK5.z + 0.1, 1.6, '#FF1E27', 0); }
  // LA BOMBILLA GIGANTE (cuelga de su cable sobre la cabeza del héroe)
  { BULB = new THREE.Group(); STAGE_G.add(BULB);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.26, 32, 24), new THREE.MeshStandardMaterial({ color: col('#fff8e0'), transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.1, emissive: col('#FFE600'), emissiveIntensity: 0 })); glass.scale.set(1, 1.15, 1); BULB.add(glass);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.16, 24), glass.material); neck.position.y = 0.3; BULB.add(neck);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 20), stdM('#b8a070', { metalness: 0.9, roughness: 0.3 })); base.position.y = 0.45; BULB.add(base); for (let k = 0; k < 4; k++) { const th = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.008, 6, 20), stdM('#8a7a50', { metalness: 0.9 })); th.rotation.x = Math.PI / 2; th.position.y = 0.39 + k * 0.035; BULB.add(th); }
    const fil = new THREE.Mesh(new THREE.TorusKnotGeometry(0.05, 0.006, 60, 6, 2, 5), basic(col('#ffb040'))); fil.position.y = -0.02; BULB.add(fil); rod(BULB, metalM, V3(-0.03, 0.08, 0), V3(-0.03, 0.4, 0), 0.004, 4); rod(BULB, metalM, V3(0.03, 0.08, 0), V3(0.03, 0.4, 0), 0.004, 4);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 3, 6), stdM('#08080D')); cord.geometry.translate(0, 0.53 + 1.5, 0); BULB.add(cord);
    BULB.userData = { glass, neck, fil, glow: glowSprite(STAGE_G, 0, 0, 0, 3.2, '#FFE600', 0), halo: glowSprite(STAGE_G, 0, 0, 0, 1.2, '#fff8e0', 0) }; }
  // LA LUPA GIGANTE DE PAPEL CREMA (aro de cartón, cristal de papel con «buscando mi pasión», mango recargado en el piso)
  { LUPA_G = new THREE.Group(); LUPA_G.position.copy(LUPA); STAGE_G.add(LUPA_G); const paper = stdM('#F5F0E8', { roughness: 0.95 }), ink = stdM('#08080D', { roughness: 0.8 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(LUPA_R, 0.085, 14, 56), paper); LUPA_G.add(ring); for (const s of [-1, 1]) { const ln = new THREE.Mesh(new THREE.TorusGeometry(LUPA_R + s * 0.086, 0.012, 6, 56), ink); ln.position.z = 0.03; LUPA_G.add(ln); }
    const lens = new THREE.Mesh(new THREE.CircleGeometry(LUPA_R - 0.05, 48), new THREE.MeshBasicMaterial({ map: flatTex((g, w, h) => { const gr = g.createRadialGradient(w * 0.42, h * 0.38, 10, w / 2, h / 2, w * 0.5); gr.addColorStop(0, '#fffdf6'); gr.addColorStop(1, '#e8dcc4'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(8,8,13,0.12)'; g.lineWidth = 3; for (let y = 60; y < h; y += 44) { g.beginPath(); g.moveTo(40, y); g.lineTo(w - 40, y + 6); g.stroke(); }
      g.fillStyle = '#08080D'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 700 66px "Liberation Serif", serif'; g.fillText('«buscando', w / 2, h * 0.43); g.fillText('mi pasión»', w / 2, h * 0.58); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 14; g.beginPath(); g.arc(w / 2, h / 2, w * 0.36, 3.6, 4.4); g.stroke(); }, 512, 512), toneMapped: false, transparent: true, opacity: 0.97 }));
    lens.position.z = 0.005; LUPA_G.add(lens);
    const hd = new THREE.Group(); hd.position.set(0.52, -0.52, 0); hd.rotation.z = -0.78; LUPA_G.add(hd); const hm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.55, 16), paper); hm.position.y = -0.38; hd.add(hm); const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 16), ink); cl.position.y = -0.08; hd.add(cl);
    LUPA_G.rotation.y = 0.12; }
  // la follow-spot y los cañones del público: conos volumétricos (se orientan cada cuadro)
  for (const c of ['#fff4d8', '#e8d8ff', '#fff0c0', '#ffd8e8']) ST_BEAMS.push(beam(STAGE_G, c));
}
const stKey = new THREE.SpotLight(col('#fff0d8'), 0, 16, 0.32, 0.5, 1.2); stKey.position.set(STAGE_X, 6.5, 6); stKey.target.position.set(HX_S, 0.8, SZ); STAGE_G.add(stKey, stKey.target);
const stSweep1 = new THREE.SpotLight(col('#e8d8ff'), 0, 18, 0.18, 0.5, 1.2), stSweep2 = new THREE.SpotLight(col('#fff0c0'), 0, 18, 0.18, 0.5, 1.2); for (const L of [stSweep1, stSweep2]) STAGE_G.add(L, L.target);
const stDoor = plight(STAGE_G, '#FFD060', 0, 7, DOOR_X, 1.3, ST_BACK + 0.8), stFill = plight(STAGE_G, '#9D4EDD', 0, 12, STAGE_X - 2, 3, 1.5), stFoot = plight(STAGE_G, '#ffb060', 0, 6, STAGE_X, 0.3, ST_FRONT + 0.2),
  stBulb = plight(STAGE_G, '#FFE600', 0, 6, HX_S, BULB_Y, SZ + 0.3), stScroll = plight(STAGE_G, '#FFB703', 0, 3.5, SCROLL_X, SCROLL_Y, SCROLL_Z + 0.9), stRed = plight(STAGE_G, '#FF1E27', 0, 5, CLK5.x, CLK5.y, CLK5.z + 0.8);

// ================================================================== LA OBRA AL AMANECER: la pirámide escalonada de 90 bloques luminosos
const SITE_G = new THREE.Group(); scene.add(SITE_G);
const PYR_X = SITE_X + 0.9, PYR_Z = -1.6, BW = 0.6, BH = 0.34, BD = 0.8, PYR_L = 12, TOP_Y = PYR_L * BH;   // 13 + 12 + ... + 2 = 90 bloques
const PAL_X = SITE_X + 0.25, PAL_Z = 0.25, PAL_H = 0.14;
const HX_G = SITE_X - 2.95, LIE_X = SITE_X - 1.9, LIE_Z = 0.85;
const PYR = [];                                                         // {m, x, y, k}
let BLOCK_C = null, BLOCK_HOY = null, SIGN90 = null; const PAL_BLOCKS = [];
const blockTexOf = (label, seed) => flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffe680'); gr.addColorStop(1, '#ffb703'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = mulberry32(seed);
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4; for (let k = 0; k < 3; k++) { g.beginPath(); let x = r() * w, y = 0; g.moveTo(x, y); while (y < h) { x += (r() - 0.5) * 40; y += 10 + r() * 20; g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = '#8a5a00'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); if (label) { g.fillStyle = '#08080D'; g.font = `900 ${Math.round(h * 0.42)}px "DejaVu Sans", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, w / 2, h * 0.54); } }, 256, 145);
{
  // suelo de tierra apisonada y losa de cimentación
  const dirt = flatTex((g, w, h) => { g.fillStyle = '#4a3226'; g.fillRect(0, 0, w, h); const r = mulberry32(12); for (let k = 0; k < 1600; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '20,10,8' : '120,90,70'},${0.1 + r() * 0.25})`; g.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 4); } for (let k = 0; k < 14; k++) { g.strokeStyle = 'rgba(20,10,8,0.35)'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, r() * h); g.bezierCurveTo(w * 0.3, r() * h, w * 0.6, r() * h, w, r() * h); g.stroke(); } }, 512, 512);
  dirt.wrapS = dirt.wrapT = THREE.RepeatWrapping; dirt.repeat.set(10, 10);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), stdM('#ffffff', { map: dirt, roughness: 0.95 })); gr.rotation.x = -Math.PI / 2; gr.position.set(SITE_X, 0, -10); SITE_G.add(gr);
  box(SITE_G, stdM('#8a8a90', { map: tiled(T_STONE, 4, 2), roughness: 0.85 }), PYR_X - 4.6, PYR_X + 4.6, -0.02, 0.0, PYR_Z - 1.0, PYR_Z + 1.0);
  for (let k = 0; k < 10; k++) rod(SITE_G, stdM('#6a3a2a', { metalness: 0.6, roughness: 0.6 }), V3(PYR_X - 4.4 + k * 0.95, 0, PYR_Z - 1.05), V3(PYR_X - 4.4 + k * 0.95, 0.5 + 0.2 * (k % 3), PYR_Z - 1.05), 0.012, 4);
  // LA PIRÁMIDE: 90 bloques dorados kintsugi (los rótulos DÍA 1, DÍA 30, DÍA 60, DÍA 90)
  const plainT = blockTexOf('', 3), mats = {};
  const matOf = (label) => mats[label] || (mats[label] = stdM('#ffffff', { map: label ? blockTexOf(label, label.length * 7) : plainT, emissive: col('#ffb703'), emissiveIntensity: 0.55, emissiveMap: label ? blockTexOf(label, label.length * 7) : plainT, roughness: 0.4, metalness: 0.3 }));
  let k = 0;
  for (let L = 0; L < PYR_L; L++) { const n = 13 - L; for (let j = 0; j < n; j++) { const x = PYR_X + (j - (n - 1) / 2) * BW, y = L * BH + BH / 2; const lab = k === 0 ? 'DÍA 1' : k === 29 ? 'DÍA 30' : k === 59 ? 'DÍA 60' : k === 89 ? 'DÍA 90' : '';
    const m = new THREE.Mesh(new THREE.BoxGeometry(BW - 0.03, BH - 0.025, BD), [matOf(''), matOf(''), matOf(''), matOf(''), matOf(lab), matOf('')]); m.position.set(x, y, PYR_Z); SITE_G.add(m); PYR.push({ m, x, y, k, L }); k++; } }
  SITE_G.userData.pyrGlow = glowSprite(SITE_G, PYR_X, 1.8, PYR_Z + 0.6, 9, '#FFB703', 0);
  // el letrero de neón 90 DÍAS (placa al pie de la pirámide) y el cartel de obra
  SIGN90 = neonSign(SITE_G, '90 DÍAS', PYR_X, 0.62, PYR_Z + 1.25, 2.0, 0.5, '#FFE600', 170); rod(SITE_G, metalM, V3(PYR_X - 0.8, 0, PYR_Z + 1.24), V3(PYR_X - 0.8, 0.4, PYR_Z + 1.24), 0.02, 6); rod(SITE_G, metalM, V3(PYR_X + 0.8, 0, PYR_Z + 1.24), V3(PYR_X + 0.8, 0.4, PYR_Z + 1.24), 0.02, 6);
  { const x = SITE_X - 4.6, z = -0.9; for (const s of [-0.7, 0.7]) rod(SITE_G, stdM('#c8c0b0', { metalness: 0.5 }), V3(x + s, 0, z), V3(x + s, 1.9, z), 0.03, 6);
    plane(SITE_G, labelTex([{ t: 'OBRA EN', size: 74, y: 80, c: '#08080D' }, { t: 'CONSTRUCCIÓN', size: 74, y: 170, c: '#08080D' }, { t: 'responsable: TÚ', size: 50, y: 262, c: '#FF1E27' }], 640, 320, { bg: '#F5F0E8' }), 1.5, 0.75, x, 1.45, z + 0.04, 0, false);
    for (let i = 0; i < 6; i++) box(SITE_G, stdM(i % 2 ? '#FFE600' : '#08080D'), x - 0.75 + i * 0.25, x - 0.5 + i * 0.25, 0.98, 1.05, z + 0.03, z + 0.06); }
  // EL PALÉ con los bloques que esperan (el héroe agarra el de arriba)
  box(SITE_G, stdM('#8a6a4a', { roughness: 0.9 }), PAL_X - 0.45, PAL_X + 0.45, 0, PAL_H, PAL_Z - 0.4, PAL_Z + 0.4); for (const dz of [-0.28, 0, 0.28]) box(SITE_G, stdM('#6a4a2a'), PAL_X - 0.47, PAL_X + 0.47, 0.03, 0.08, PAL_Z + dz - 0.06, PAL_Z + dz + 0.06);
  const pm = stdM('#ffffff', { map: plainT, emissive: col('#ffb703'), emissiveIntensity: 0.55, emissiveMap: plainT, roughness: 0.4, metalness: 0.3 });
  for (const [dx, dz, l] of [[-0.16, -0.18, 0], [0.16, -0.18, 0], [-0.16, 0.2, 0], [0.16, 0.2, 0], [0, -0.18, 1]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.36), pm); m.position.set(PAL_X + dx, PAL_H + 0.16 + l * 0.33, PAL_Z + dz); SITE_G.add(m); PAL_BLOCKS.push(m); }
  BLOCK_C = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.36), pm); SITE_G.add(BLOCK_C); BLOCK_C.userData.glow = glowSprite(SITE_G, 0, 0, 0, 1.2, '#FFE600', 0.5);
  { const t2 = blockTexOf('HOY', 77), hm = stdM('#ffffff', { map: t2, emissive: col('#ffb703'), emissiveIntensity: 0.7, emissiveMap: t2, roughness: 0.4, metalness: 0.3 });
    BLOCK_HOY = new THREE.Mesh(new THREE.BoxGeometry(BW - 0.03, BH - 0.025, BD * 0.7), [hm, hm, hm, hm, hm, hm]); SITE_G.add(BLOCK_HOY); BLOCK_HOY.userData.glow = glowSprite(SITE_G, 0, 0, 0, 1.6, '#FFE600', 0.6); }
  // GRÚA TORRE (celosía), andamios, sacos de cemento, carretilla, conos, vallas con balizas, varillas
  { const cm = stdM('#FFE600', { metalness: 0.4, roughness: 0.5 }), x = SITE_X - 7.5, z = -6.5, Ht = 13;
    for (const [dx, dz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) rod(SITE_G, cm, V3(x + dx, 0, z + dz), V3(x + dx, Ht, z + dz), 0.05, 6);
    for (let y = 0; y < Ht; y += 1.0) { rod(SITE_G, cm, V3(x - 0.5, y, z + 0.5), V3(x + 0.5, y + 1, z + 0.5), 0.025, 4); rod(SITE_G, cm, V3(x + 0.5, y, z - 0.5), V3(x - 0.5, y + 1, z - 0.5), 0.025, 4); rod(SITE_G, cm, V3(x - 0.5, y, z - 0.5), V3(x - 0.5, y + 1, z + 0.5), 0.025, 4); }
    rod(SITE_G, cm, V3(x - 4, Ht, z), V3(x + 18, Ht, z), 0.12, 6); rod(SITE_G, cm, V3(x - 4, Ht + 0.9, z), V3(x + 18, Ht, z), 0.05, 4); rod(SITE_G, cm, V3(x, Ht + 2.2, z), V3(x + 18, Ht, z), 0.035, 4); rod(SITE_G, cm, V3(x, Ht + 2.2, z), V3(x - 4, Ht, z), 0.035, 4); rod(SITE_G, cm, V3(x, Ht, z), V3(x, Ht + 2.2, z), 0.08, 6);
    box(SITE_G, stdM('#3a3a44'), x - 4.2, x - 2.6, Ht - 0.9, Ht - 0.1, z - 0.5, z + 0.5); box(SITE_G, stdM('#2a2a30'), x - 0.7, x + 0.7, Ht - 1.3, Ht - 0.1, z - 0.7, z + 0.7);
    rod(SITE_G, metalM, V3(x + 11, Ht, z), V3(x + 11, 5.2, z), 0.012, 4); box(SITE_G, stdM('#14141a'), x + 10.8, x + 11.2, 4.9, 5.2, z - 0.15, z + 0.15); glowSprite(SITE_G, x + 18, Ht + 0.1, z, 1.2, '#FF1E27', 0.9); glowSprite(SITE_G, x, Ht + 2.3, z, 1.2, '#FF1E27', 0.9); }
  { const sm = stdM('#b8b8c0', { metalness: 0.6, roughness: 0.4 }), x0 = PYR_X + 4.0, z0 = PYR_Z - 0.6; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const x = x0 + i * 0.9, y = j * 1.1; rod(SITE_G, sm, V3(x, y, z0), V3(x, y + 1.1, z0), 0.02, 6); rod(SITE_G, sm, V3(x, y, z0 + 0.9), V3(x, y + 1.1, z0 + 0.9), 0.02, 6); rod(SITE_G, sm, V3(x, y + 1.1, z0), V3(x, y + 1.1, z0 + 0.9), 0.015, 4); if (i < 2) { rod(SITE_G, sm, V3(x, y + 1.1, z0), V3(x + 0.9, y + 1.1, z0), 0.015, 4); rod(SITE_G, sm, V3(x, y, z0), V3(x + 0.9, y + 1.1, z0), 0.012, 4); box(SITE_G, stdM('#8a6a4a'), x, x + 0.9, y + 1.1, y + 1.14, z0, z0 + 0.9); } } }
  for (const [x, y, z, r] of [[SITE_X - 3.6, 0, -0.3, 0.3], [SITE_X - 3.15, 0, -0.45, -0.2], [SITE_X - 3.38, 0.14, -0.38, 0.1]]) { const cg = new THREE.Group(); cg.position.set(x, y, z); cg.rotation.y = r; SITE_G.add(cg); const b = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 8), stdM('#c8c0a8', { roughness: 1 })); b.scale.set(1, 0.3, 0.66); b.position.y = 0.07; cg.add(b); }
  { const x = SITE_X + 5.0, z = 0.5, wb = new THREE.Group(); wb.position.set(x, 0, z); wb.rotation.y = -0.5; SITE_G.add(wb); const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.3, 4, 1, true), stdM('#FF1E27', { side: THREE.DoubleSide, metalness: 0.4 })); tray.rotation.y = Math.PI / 4; tray.position.y = 0.45; tray.scale.set(1.3, 1, 0.9); wb.add(tray); const wh = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.05, 8, 16), stdM('#14141a')); wh.position.set(0.55, 0.15, 0); wb.add(wh); rod(wb, metalM, V3(-0.4, 0.3, -0.25), V3(-1.0, 0.55, -0.3), 0.02, 6); rod(wb, metalM, V3(-0.4, 0.3, 0.25), V3(-1.0, 0.55, 0.3), 0.02, 6); }
  for (const [x, z] of [[SITE_X - 1.0, 1.6], [SITE_X + 3.4, 1.3], [SITE_X + 3.9, 0.9], [SITE_X - 4.3, 1.1]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 16), stdM('#ff6a1a', { roughness: 0.6 })); c.position.set(x, 0.21, z); SITE_G.add(c); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.07, 16, 1, true), stdM('#ffffff', { emissive: col('#ffffff'), emissiveIntensity: 0.3, side: THREE.DoubleSide })); s.position.set(x, 0.24, z); SITE_G.add(s); box(SITE_G, stdM('#14141a'), x - 0.15, x + 0.15, 0, 0.03, z - 0.15, z + 0.15); }
  SITE_G.userData.blink = [];
  for (let i = 0; i < 5; i++) { const x = SITE_X - 6 + i * 2.2, z = -3.8; box(SITE_G, stdM(i % 2 ? '#FF1E27' : '#F5F0E8'), x - 1, x + 1, 0.55, 0.75, z, z + 0.05); for (const s of [-0.9, 0.9]) box(SITE_G, stdM('#2a2a30'), x + s - 0.03, x + s + 0.03, 0, 0.9, z, z + 0.05); const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), basic(col('#FFE600'))); b.position.set(x + 0.9, 0.98, z + 0.03); SITE_G.add(b); SITE_G.userData.blink.push([b, glowSprite(SITE_G, x + 0.9, 0.98, z + 0.1, 0.7, '#FFE600', 0.8)]); }
  // ciudad lejana, sierras en capas, el sol del amanecer y sus rayos
  skyline(SITE_G, SITE_X - 40, SITE_X + 40, -38, 7, 6, 22, 0.35);
  for (const [z, w, seed, c, y] of [[-60, 180, 41, '#5a1a5a', -6], [-90, 260, 53, '#3a0f4a', -8]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.22), new THREE.MeshBasicMaterial({ map: ridgeTex(seed, 0.4, 8), color: col(c), transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.position.set(SITE_X, y + w * 0.11, z); m.renderOrder = -4; SITE_G.add(m); }
  const sun = new THREE.Mesh(new THREE.CircleGeometry(8, 48), basic(col('#fff4c8'), { fog: false })); sun.position.set(SITE_X + 22, 4, -110); sun.lookAt(SITE_X, 2, 0); sun.renderOrder = -3; SITE_G.add(sun);
  SITE_G.userData.sun = [sun, glowSprite(SITE_G, SITE_X + 22, 4, -109, 70, '#FFE600', 0.5), glowSprite(SITE_G, SITE_X + 22, 3, -105, 120, '#FF1E27', 0.22)];
  const rays = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshBasicMaterial({ map: flatTex((g, w, h) => { g.translate(w / 2, h / 2); for (let k = 0; k < 28; k++) { g.rotate(Math.PI * 2 / 28); const gr = g.createLinearGradient(0, 0, w / 2, 0); gr.addColorStop(0, 'rgba(255,240,180,0.5)'); gr.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, -10 - (k % 3) * 8); g.lineTo(w / 2, 10 + (k % 3) * 8); g.closePath(); g.fill(); } }, 1024, 1024), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  rays.position.set(SITE_X + 22, 4, -112); rays.lookAt(SITE_X, 2, 0); rays.renderOrder = -3; SITE_G.add(rays); SITE_G.userData.rays = rays;
}
const gKey = new THREE.DirectionalLight(col('#ffd8a0'), 0); gKey.position.set(SITE_X + 20, 9, -30); gKey.target.position.set(SITE_X, 0, 0); SITE_G.add(gKey, gKey.target);
const gFill = plight(SITE_G, '#b070ff', 0, 14, SITE_X - 3, 3, 4), gPyr = plight(SITE_G, '#FFB703', 0, 9, PYR_X, 2.0, PYR_Z + 1.6), gHands = plight(SITE_G, '#FFE600', 0, 2.5, PAL_X, 0.9, PAL_Z + 0.5);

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

const T = { END: 64.1, CARDS: 10.0, CORAJE: 20.08, TEST: 23.15, BULB: 30.35, DROP: 34.02, LUPA: 36.3, SITE: 43.95, FLIP2: 51.55, TOP: 55.15 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['stage', 0], ['cards', 'CARDS'], ['coraje', 'CORAJE'], ['test', 'TEST'], ['bulb', 'BULB'], ['nox', 'DROP'], ['lupa', 'LUPA'], ['site', 'SITE'], ['flip2', 'FLIP2'], ['top', 'TOP']];
function setAt(t) { let s = 'stage'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { cards: 1, coraje: 1, nox: 1, flip2: 1 };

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
  // T7 E01: el actor perdido en el escenario, la mano en la frente, mirando el contrato, la idea en la cabeza, escondido tras la lupa, acostado mirando el cielo, cargar el bloque
  lostArms: { lean: -10, head: -20, ua_l: -132, fa_l: -36, ua_r: 128, fa_r: 34, th_l: -14, sh_l: 0, th_r: 16, sh_r: -8 },
  swoon: { lean: -14, head: -28, ua_l: 12, fa_l: 24, ua_r: 150, fa_r: 140, th_l: -12, sh_l: 0, th_r: 14, sh_r: -6 },
  readUp: { lean: -6, head: -24, ua_l: 10, fa_l: 22, ua_r: 30, fa_r: 70, th_l: -8, sh_l: 0, th_r: 8, sh_r: 0 },
  tapHead: { lean: -4, head: -10, ua_l: 12, fa_l: 30, ua_r: 150, fa_r: 150, th_l: -10, sh_l: 0, th_r: 10, sh_r: 0 },
  hideLow: { lean: 34, head: 16, ua_l: 60, fa_l: 100, ua_r: 70, fa_r: 96, th_l: -4, sh_l: -86, th_r: 84, sh_r: -84 },
  kneelGrip: { lean: 34, head: 26, ua_l: 60, fa_l: 20, ua_r: 66, fa_r: 16, th_l: -4, sh_l: -86, th_r: 84, sh_r: -84 },
  carryChest: { lean: -6, head: 6, ua_l: 44, fa_l: 100, ua_r: 48, fa_r: 96, th_l: -10, sh_l: 0, th_r: 12, sh_r: -4 },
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

// ------------------------------------------------------------------ coreografía del héroe (T7 E01): en el escenario hace el papel del «perdido» (brazos al cielo, la mano en la frente) mientras la brújula
// apunta a la puerta iluminada; mira el contrato dorado que baja; la bombilla le estalla sobre la cabeza; se esconde detrás de la lupa de papel; acostado en la tierra mirando el cielo;
// agarra un bloque luminoso y lo levanta mientras se apilan los 90 días; en la cima de la pirámide coloca el bloque HOY y alza el puño
function buildPlans() {}
const GRAB = () => EV.manos - 0.05, UP0 = () => EV.dificil2 - 0.3, PLACE0 = () => EV.real - 0.55, PLACE1 = () => EV.real + 0.02;
// brillo dorado: la idea; las manos que construyen; la cima
function kin(t) {
  if (t >= T.BULB && t < T.DROP) return 0.65 * smooth(prog(t, EV.exacto, EV.exacto + 0.2)) * (1 - 0.4 * smooth(prog(t, EV.instante, EV.instante + 0.6)));
  if (t >= T.SITE && t < T.FLIP2) return 0.25 * smooth(prog(t, GRAB(), GRAB() + 0.3)) + 0.6 * smooth(prog(t, EV.dificil2, EV.seguidos + 0.2));
  if (t >= T.TOP) return 0.7 + 0.3 * smooth(prog(t, EV.sigueme - 0.2, EV.sigueme + 0.4));
  return 0;
}
const crackAt = (t) => (t >= T.SITE && t < T.FLIP2 ? smooth(prog(t, GRAB(), GRAB() + 0.5)) : t >= T.TOP ? 1 : 0);
const ACT0 = () => ({ carry: 0, carryUp: 0, fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0, grey: 0, db: 0 });
// los bloques: el del palé (agarre por la cara izquierda) y el bloque HOY en la cima
const PAL_TOP = () => V3(PAL_X, PAL_H + 0.16 + 0.33, PAL_Z - 0.18);
const HOY_REST = () => V3(PYR_X + BW / 2, TOP_Y + BH / 2, PYR_Z);
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'stage') {
    // el actor «perdido»: brazos al cielo -> mira la brújula que se clava -> el pánico ante la puerta -> el foco: la mano en la frente
    x = HX_S; z = SZ; r.fs = -1;
    p = breathe(PS.lostArms, t, 0.6); p.head += 6 * Math.sin(t * 1.7);
    if (t >= EV.deja - 0.2) p = mix(p, breathe(PS.shrug, t, 0.4), smooth(prog(t, EV.deja - 0.2, EV.deja + 0.1)) * (1 - smooth(prog(t, EV.si1 - 0.2, EV.si1 + 0.1))));
    if (t >= EV.si1 - 0.2) p = mix(p, breathe(PS.watch, t, 0.4), smooth(prog(t, EV.si1 - 0.2, EV.si1 + 0.15)) * (1 - smooth(prog(t, EV.panico - 0.2, EV.panico + 0.05))));
    if (t >= EV.panico - 0.2) p = mix(p, breathe(PS.cover, t, 0.3), smooth(prog(t, EV.panico - 0.2, EV.panico + 0.05)) * (1 - smooth(prog(t, EV.nose - 0.3, EV.nose + 0.1))));
    if (t >= EV.nose - 0.3) p = mix(p, breathe(PS.swoon, t, 0.5), smooth(prog(t, EV.nose - 0.3, EV.nose + 0.1)));
    if (t >= EV.si1 && t < EV.panico - 0.2) r.fs = 1;
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.13, 0.13);
    r.mood = t >= EV.nose - 0.2 ? 'hurt' : t >= EV.panico - 0.1 ? 'shock' : t >= EV.si1 ? 'unsure' : 'hurt';
  } else if (set === 'test') {
    // «¡Rápido!»: señala al público; el contrato baja: lo lee hacia arriba; «no puedes fallar»; mira el reloj de 5 s
    x = HX_S; z = SZ; r.fs = 1;
    p = breathe(PS.point, t, 0.4);
    if (t >= EV.si5 - 0.3) p = mix(p, breathe(PS.readUp, t, 0.4), smooth(prog(t, EV.si5 - 0.3, EV.si5 + 0.2)));
    if (t >= EV.fallar - 0.1) p = mix(p, breathe(PS.awe, t, 0.4), smooth(prog(t, EV.fallar - 0.1, EV.fallar + 0.2)) * (1 - smooth(prog(t, EV.empezarias - 0.3, EV.empezarias))));
    if (t >= EV.empezarias - 0.3) { r.fs = -1; p = mix(p, breathe(PS.checkWatch, t, 0.3), smooth(prog(t, EV.empezarias - 0.3, EV.empezarias))); p.head = lerp(p.head, -26, smooth(prog(t, EV.empezarias - 0.3, EV.empezarias))); }
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.12, 0.12);
    r.mood = t >= EV.empezarias ? 'focus' : t >= EV.fallar ? 'excited' : t >= EV.si5 ? 'unsure' : 'fierce';
  } else if (set === 'bulb') {
    // el silencio: congelado bajo la bombilla -> ¡EXACTO!: estalla; se toca la cabeza: «se te vino al instante»
    x = HX_S; z = SZ; r.fs = 1;
    p = breathe(PS.frozen, t, 0.25);
    if (t >= EV.exacto - 0.05) p = mix(p, breathe(PS.awe, t, 0.3), smooth(prog(t, EV.exacto - 0.05, EV.exacto + 0.15)) * (1 - smooth(prog(t, EV.cabeza - 0.4, EV.cabeza))));
    if (t >= EV.cabeza - 0.4) p = mix(p, breathe(PS.tapHead, t, 0.3), smooth(prog(t, EV.cabeza - 0.4, EV.cabeza)));
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.12, 0.12);
    r.mood = t >= EV.exacto ? (t >= EV.cabeza ? 'excited' : 'shock') : 'numb';
  } else if (set === 'lupa') {
    // agachado detrás de la lupa de papel, asomándose; con los reflectores se encoge
    x = LUPA.x - 0.55; z = LUPA.z - 0.42; r.fs = -1;
    p = breathe(PS.peek, t, 0.35); p.head += 4 * Math.sin(t * 1.3);
    const duck = Math.max(win(t, EV.duele - 0.15, EV.duele + 0.7, 0.15), win(t, EV.expone - 0.15, EV.expone + 0.6, 0.15), win(t, EV.juzgarte - 0.15, EV.buscas + 0.3, 0.15));
    p = mix(p, breathe(PS.hideLow, t, 0.3), duck);
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.1, 0.12); r.pull = 0.08;
    r.mood = duck > 0.5 ? 'shock' : 'unsure';
  } else if (set === 'site') {
    const g0 = GRAB(), u0 = UP0();
    if (t < EV.proposito3 - 0.1) {
      // acostado boca arriba en la tierra, mirando el cielo vacío
      x = LIE_X; y = 0.07; z = LIE_Z; p = breathe(PS.lieArm, t, 0.4); r.rot = -Math.PI / 2; r.shadow = 0; r.pull = 0.3; r.mood = t >= EV.techo ? 'grumpy' : 'numb'; r.fs = 1;
    } else {
      // de rodillas en el palé: las manos (venas de oro) agarran el bloque; se levanta con él; lo alza sobre la cabeza mientras se apilan los 90 días
      const bp = PAL_TOP(); x = PAL_X - 0.58; z = bp.z; r.fs = 1;
      if (t < u0) {
        const gr = smooth(prog(t, g0 - 0.6, g0)), lift = smooth(prog(t, g0 + 0.15, u0)) * 0.05; p = mix(breathe(PS.kneel, t, 0.25), breathe(PS.kneelGrip, t, 0.25), gr);
        r.ikW.push({ side: 'r', amt: gr, w: V3(bp.x - 0.15, bp.y + 0.1 + lift, bp.z) }, { side: 'l', amt: gr, w: V3(bp.x - 0.15, bp.y - 0.08 + lift, bp.z) });
        y = supportDepth(p) + 0.02; r.mood = t >= g0 ? 'fierce' : 'focus';
      } else {
        const u = smooth(prog(t, u0, u0 + 0.45)), up = smooth(prog(t, u0 + 0.35, u0 + 0.8));
        p = mix(mix(PS.kneelGrip, breathe(PS.carryChest, t, 0.3), u), breathe(PS.lift, t, 0.3), up);
        y = lerp(supportDepth(PS.kneelGrip), supportDepth(PS.carryChest), u) + 0.02; plant(x, 0, z, -0.13, 0.13); r.mood = up > 0.5 ? 'proud' : 'fierce'; r.carryUp = up;
      }
      r.carry = 1; r.pull = 0.3;
    }
  } else if (set === 'top') {
    // en la cima de la pirámide: el bloque HOY contra el pecho -> lo baja y lo asienta sobre el bloque de al lado -> de pie -> el puño
    x = PYR_X - BW / 2 - 0.02; z = PYR_Z; r.fs = 1;
    const a = PLACE0(), b = PLACE1();
    p = breathe(PS.carryChest, t, 0.35); r.mood = 'focus';
    if (t >= a) { const u = smooth(prog(t, a, b)), rel = smooth(prog(t, b + 0.15, b + 0.5)); p = mix(mix(PS.carryChest, breathe(PS.place, t, 0.2), u), breathe(PS.heroStand, t, 0.4), rel); r.mood = 'fierce';
      if (rel < 1) { const hp = HOY_REST(), lx = hp.x - (BW - 0.03) / 2 - 0.005; r.ikW.push({ side: 'r', amt: u * (1 - rel), w: V3(lx, hp.y + 0.1, hp.z) }, { side: 'l', amt: u * (1 - rel), w: V3(lx, hp.y - 0.08, hp.z) }); } }
    if (t >= EV.sigueme - 0.2) p = mix(p, breathe(PS.fistUp, t, 0.4), smooth(prog(t, EV.sigueme - 0.2, EV.sigueme + 0.2)));
    y = TOP_Y + supportDepth(p) + 0.02; plant(x, TOP_Y, z, -0.1, 0.1);
    if (t >= EV.sigueme) r.mood = 'fierce'; r.carry = t < b ? 2 : 0;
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

// ------------------------------------------------------------------ lienzos: el contrato dorado (la cláusula y el sello GARANTÍA 0% FALLO) y el reloj de 5 segundos
function drawContract(t) {
  const st = t >= EV.fallar - 0.02 ? 1 : 0, ink = smooth(prog(t, EV.escrito - 0.3, EV.fallar - 0.1)), key = st + ':' + Math.round(ink * 12); const C = SCROLL.userData.cv; if (C.last === key) return; C.last = key;
  const g = C.g, w = 640, h = 870;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fff6d8'); gr.addColorStop(1, '#f0dca0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#b8860b'; g.lineWidth = 14; g.strokeRect(22, 22, w - 44, h - 44); g.lineWidth = 3; g.strokeRect(42, 42, w - 84, h - 84);
  g.fillStyle = '#08080D'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 92px ${W_FONT}`; g.fillText('CONTRATO', w / 2, 130);
  g.fillStyle = '#9D4EDD'; g.fillRect(150, 188, w - 300, 8);
  g.fillStyle = '#08080D'; g.font = 'italic 700 46px "Liberation Serif", serif';
  const L = ['Yo, el abajo firmante,', 'empezaría HOY mismo', 'si me garantizan', 'que no puedo fallar.'];
  L.forEach((s, k) => { const a = clamp(ink * 4 - k); if (a <= 0) return; g.globalAlpha = a; g.fillText(s, w / 2, 280 + k * 74); }); g.globalAlpha = 1;
  g.strokeStyle = 'rgba(8,8,13,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(120, 740); g.lineTo(380, 740); g.stroke(); g.font = 'italic 34px "Liberation Serif", serif'; g.fillStyle = 'rgba(8,8,13,0.6)'; g.fillText('firma', 250, 770);
  if (st) {
    g.save(); g.translate(w / 2, 610); g.rotate(-0.12);
    g.strokeStyle = '#FF1E27'; g.lineWidth = 10; rrect(g, -265, -62, 530, 124, 14); g.stroke(); g.lineWidth = 4; rrect(g, -250, -48, 500, 96, 10); g.stroke();
    g.fillStyle = '#FF1E27'; g.font = `900 40px ${W_FONT}`; { const q = Math.min(1, 470 / g.measureText('GARANTÍA: 0% FALLO').width); g.scale(q, q); } g.fillText('GARANTÍA: 0% FALLO', 0, 4); g.restore();
  }
  C.tex.needsUpdate = true;
}
const CNT0 = () => EV.segundos, CNT1 = () => EV.exacto - 0.04;
function drawClock5(t) {
  const u = clamp(prog(t, CNT0(), CNT1())), n = Math.max(0, Math.ceil(5 * (1 - u) - 1e-6)), key = n + ':' + Math.round(u * 60); const C = CLOCK5.userData.cv; if (C.last === key) return; C.last = key;
  const g = C.g, w = 512, c = w / 2; g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, w, w);
  g.fillStyle = 'rgba(255,30,39,0.85)'; g.beginPath(); g.moveTo(c, c); g.arc(c, c, 238, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - u)); g.closePath(); g.fill();
  g.strokeStyle = '#08080D'; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 5; g.lineWidth = 12; g.beginPath(); g.moveTo(c + Math.cos(a) * 200, c + Math.sin(a) * 200); g.lineTo(c + Math.cos(a) * 244, c + Math.sin(a) * 244); g.stroke(); }
  g.fillStyle = '#08080D'; g.beginPath(); g.arc(c, c, 120, 0, 7); g.fill(); g.fillStyle = n <= 1 ? '#FFE600' : '#F5F0E8'; g.font = `900 190px ${W_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), c, c + 10);
  C.tex.needsUpdate = true;
}
// ------------------------------------------------------------------ el mundo de cada decorado
const STAGE_SETS = { stage: 1, test: 1, bulb: 1, lupa: 1 };
const BLK_T = (k) => EV.dificil2 + 0.08 + 1.55 * (1 - Math.pow(1 - k / 89, 1.6));
const builtN = (t, set) => (set === 'top' ? 90 : set === 'site' ? PYR.filter((b) => t >= BLK_T(b.k)).length : 0);
function updateWorld(t, set) {
  const st = !!STAGE_SETS[set], site = set === 'site' || set === 'top';
  STAGE_G.visible = st; SITE_G.visible = site;
  if (st) {
    // la brújula: la aguja gira loca y se CLAVA apuntando a la puerta («sí sabes perfectamente»)
    const P = EV.perfectamente, tgt = -0.07;
    const ang = t < P ? tgt + Math.PI * 2 * 7 * (1 - easeOut(prog(t, 0, P))) + 0.6 * Math.sin(t * 3) * (1 - prog(t, 0, P)) : tgt + 0.35 * Math.exp(-(t - P) * 6) * Math.sin((t - P) * 30);
    NEEDLE.rotation.z = set === 'stage' ? ang : tgt + 0.02 * Math.sin(t * 2);
    COMPASS.userData.glow.material.opacity = set === 'stage' ? 0.15 + 0.55 * pulseOn(t, P, 0.6) + 0.15 * (t >= P ? 1 : 0) : 0.12;
    COMPASS.visible = set !== 'lupa';
    const arr = set === 'stage' ? (t >= P ? (t < P + 0.35 ? (Math.floor(t * 30) % 3 ? 1 : 0.2) : 1) : 0) : set === 'test' ? 0.5 : 0;
    FLOOR_ARROW.g.visible = arr > 0; FLOOR_ARROW.g.children.forEach((m) => { m.material.opacity = arr; m.material.transparent = true; }); FLOOR_ARROW.glow.material.opacity = 0.45 * arr;
    // la puerta iluminada: late; más fuerte cuando la brújula se clava
    const dl = set === 'bulb' ? 0.15 : set === 'lupa' ? 0.35 : 0.75 + 0.25 * Math.sin(t * 2.2) + (set === 'stage' ? 0.5 * pulseOn(t, P, 0.8) : 0);
    DOOR_LIGHT.glow.material.opacity = 0.45 * dl; DOOR_LIGHT.spill.material.opacity = 0.9 * dl; DOOR_LIGHT.shaft.material.opacity = 0.8 * dl; DOOR_LIGHT.lit.material.color.setScalar(0.4 + 0.6 * Math.min(1, dl));
    // el contrato dorado baja de la tramoya
    SCROLL.visible = set === 'test'; if (SCROLL.visible) {
      const d = easeOut(prog(t, EV.si5 - 0.1, EV.escrito - 0.2)), bob = 0.03 * Math.exp(-Math.max(0, t - EV.escrito + 0.2) * 3) * Math.sin((t - EV.escrito) * 12) * (d >= 1 ? 1 : 0);
      SCROLL.position.set(SCROLL_X, lerp(SCROLL_Y + 3.2, SCROLL_Y, d) + bob, SCROLL_Z); SCROLL.rotation.z = 0.04 * Math.sin(t * 1.6) * (1 - 0.6 * d);
      SCROLL.userData.ropes.forEach((r) => { r.scale.y = 5; }); drawContract(t);
      SCROLL.userData.glow.position.copy(SCROLL.position).add(V3(0, 0, -0.1)); SCROLL.userData.glow.material.opacity = 0.5 * d + 0.5 * pulseOn(t, EV.fallar, 0.5);
    } else SCROLL.userData.glow.material.opacity = 0;
    // el reloj de 5 segundos cae de la tramoya y cuenta 5 -> 0; con ¡EXACTO! sube
    const ck = (set === 'test' && t >= EV.cinco - 0.25) || (set === 'bulb' && t < EV.exacto - 0.02);
    CLOCK5.visible = ck; if (ck) { const dn = easeOut(prog(t, EV.cinco - 0.25, EV.cinco + 0.1)), up = smooth(prog(t, EV.exacto + 0.05, EV.exacto + 0.6)); CLOCK5.position.set(CLK5.x, lerp(CLK5.y + 2.5, CLK5.y, dn) + 3 * up + 0.02 * Math.sin((t - EV.cinco) * 14) * Math.exp(-(t - EV.cinco) * 3), CLK5.z); CLOCK5.rotation.z = 0.05 * Math.sin(t * 2.3); drawClock5(t);
      CLOCK5.userData.glow.position.copy(CLOCK5.position).add(V3(0, 0, 0.1)); CLOCK5.userData.glow.material.opacity = 0.3 + 0.5 * pulse(t * 4.35 % 1, 0, 0.2); } else CLOCK5.userData.glow.material.opacity = 0;
    // la bombilla: baja en el silencio, apagada; ¡EXACTO!: se enciende a tope y REVIENTA (los vidrios salen en partículas)
    BULB.visible = set === 'bulb'; const bu = BULB.userData;
    if (BULB.visible) {
      const dn = easeOut(prog(t, T.BULB, T.BULB + 0.45)), E0 = EV.exacto, on = smooth(prog(t, E0 - 0.06, E0)), boom = t >= E0 + 0.06;
      BULB.position.set(HX_S + 0.02, lerp(BULB_Y + 1.6, BULB_Y, dn) + 0.015 * Math.sin(t * 2.6), SZ); BULB.rotation.z = 0.05 * Math.sin(t * 1.9) + (boom ? 0.25 * Math.exp(-(t - E0) * 3) * Math.sin((t - E0) * 14) : 0);
      bu.glass.visible = true; bu.neck.visible = true; bu.glass.material.opacity = 0.55 + 0.4 * on; bu.glass.material.emissiveIntensity = 0.25 + 3.5 * on; bu.fil.material.color.set(on > 0.5 ? '#fffbe0' : '#6a4a20');
      const fl = boom ? 0.55 + 0.45 * Math.exp(-(t - E0) * 1.4) + 0.08 * Math.sin(t * 31) : on;
      bu.glow.position.copy(BULB.position); bu.glow.scale.setScalar(2.2 + 2.5 * pulseOn(t, E0, 0.4)); bu.glow.material.opacity = 0.55 * fl;
      bu.halo.position.copy(BULB.position); bu.halo.material.opacity = 0.9 * on;
    } else { bu.glow.material.opacity = 0; bu.halo.material.opacity = 0; }
    // el telón principal se abre en el gancho
    { const o = set === 'stage' ? easeInOut(prog(t, 0.05, 1.25)) : 1; MAIN_CURT.forEach((m) => { m.scale.x = lerp(1, 0.04, o); m.visible = o < 0.999; }); }
    // la lupa de papel
    LUPA_G.visible = set === 'lupa'; if (LUPA_G.visible) LUPA_G.rotation.z = 0.02 * Math.sin(t * 1.4);
    FOOT.forEach((f, k) => { f.material.opacity = set === 'bulb' ? 0.05 : 0.45 + 0.08 * Math.sin(t * 3 + k); });
    // los conos de luz: la follow-spot (sobre el héroe desde «escúchate») y los reflectores que barren la lupa
    const hf = V3(HX_S, 0, SZ), follow = set === 'stage' ? 0.14 * smooth(prog(t, EV.escuchate - 0.15, EV.escuchate + 0.1)) : set === 'test' ? 0.12 : 0;
    aimBeam(ST_BEAMS[0], V3(STAGE_X + 2.2, 7.5, 7.5), hf, 0.8, follow);
    if (set === 'lupa') {
      const sw = (k, ph, sp) => V3(LUPA.x + 1.6 * Math.sin(t * sp + ph), 0, LUPA.z - 0.2 + 0.6 * Math.cos(t * sp * 0.7 + ph));
      const hit = [EV.duele, EV.expone, EV.juzgarte];
      for (let k = 0; k < 3; k++) { const h = win(t, hit[k] - 0.25, hit[k] + 0.75, 0.2), d = sw(k, k * 2.1, 0.9 + 0.25 * k).lerp(V3(LUPA.x + 0.05, 0, LUPA.z - 0.15), h); aimBeam(ST_BEAMS[k + 1], V3(STAGE_X - 3 + k * 3, 6.5, 8), d, 0.55, 0.1 + 0.08 * h); }
    } else for (let k = 1; k < 4; k++) aimBeam(ST_BEAMS[k], V3(0, 6, 8), V3(0, 0, 0), 0.5, 0);
  }
  if (site) {
    // la pirámide de los 90 días: cada bloque cae en su lugar en orden
    PYR.forEach((b) => { const t0 = BLK_T(b.k); if (set === 'top') { b.m.visible = true; b.m.position.y = b.y; b.m.scale.setScalar(1); return; }
      b.m.visible = t >= t0 - 0.12; if (!b.m.visible) return; const u = clamp((t - (t0 - 0.12)) / 0.12); b.m.position.y = b.y + 0.9 * (1 - u * u); b.m.scale.setScalar(1 + 0.12 * pulseOn(t, t0, 0.15)); });
    const nB = builtN(t, set), done = set === 'top' ? 1 : smooth(prog(t, BLK_T(89), BLK_T(89) + 0.4));
    SITE_G.userData.pyrGlow.material.opacity = 0.05 + 0.4 * nB / 90 + 0.2 * done;
    SIGN90.material.opacity = set === 'top' ? 1 : done > 0 ? (t < BLK_T(89) + 0.3 ? (Math.floor(t * 30) % 2 ? 1 : 0.2) : 1) : 0.08; SIGN90.material.transparent = true;
    // el amanecer: el sol sube mientras se construye
    const sunU = set === 'top' ? 1 : smooth(prog(t, EV.dificil2 - 0.5, EV.seguidos + 1.5));
    const [sun, s1, s2] = SITE_G.userData.sun; const sy = lerp(-6, 4, sunU); sun.position.y = sy; s1.position.y = sy; s2.position.y = sy - 1; s1.material.opacity = 0.2 + 0.3 * sunU; s2.material.opacity = 0.1 + 0.12 * sunU;
    const rays = SITE_G.userData.rays; rays.position.y = sy; rays.rotation.z = t * 0.03; rays.material.opacity = (0.4 + 0.1 * Math.sin(t * 1.3)) * sunU; rays.material.transparent = true;
    SITE_G.userData.blink.forEach(([b, gl], k) => { const on = Math.floor(t * 2 + k * 0.5) % 2; b.visible = !!on; gl.material.opacity = on ? 0.6 : 0; });
    // el palé: el bloque de arriba se va a las manos
    PAL_BLOCKS[4].visible = !(set === 'site' && t >= GRAB()); PAL_BLOCKS.forEach((m) => { if (set === 'top') m.visible = true; });
    BLOCK_C.visible = false; BLOCK_C.userData.glow.material.opacity = 0; BLOCK_HOY.visible = set === 'top'; BLOCK_HOY.userData.glow.material.opacity = 0;
  }
}
// ------------------------------------------------------------------ los bloques en las manos: siguen el punto medio de las manos (de lado al agarrar; encima al alzar)
function postActor(t, set, A, J) {
  if (!J) return;
  const hl = J.world(J.ha_l), hr = J.world(J.ha_r), m = hl.clone().add(hr).multiplyScalar(0.5);
  if (set === 'site' && A.carry && t >= GRAB()) {
    const up = A.carryUp || 0, p = m.clone().add(V3(lerp(A.fs * 0.155, 0, up), lerp(0, 0.19, up), 0));
    BLOCK_C.visible = true; BLOCK_C.position.copy(p); BLOCK_C.rotation.set(0, 0, 0.05 * Math.sin(t * 3) * up);
    BLOCK_C.userData.glow.position.copy(p); BLOCK_C.userData.glow.material.opacity = 0.35 + 0.4 * up;
  }
  if (set === 'top') {
    const hp = HOY_REST(), held = t < PLACE1(), p = held ? m.clone().add(V3(A.fs * ((BW - 0.03) / 2 + 0.005), 0, 0)) : hp;
    if (held && A.carry !== 2) { const a = PLACE0(), u = smooth(prog(t, a, PLACE1())); p.lerp(hp, u); }
    BLOCK_HOY.position.copy(p); BLOCK_HOY.userData.glow.position.copy(p); BLOCK_HOY.userData.glow.material.opacity = 0.5 + 0.5 * pulseOn(t, EV.real, 0.6);
  }
}
function drawMockers() { for (const k of [1, 2, 3, 4]) PL[k].m.visible = false; if (typeof PLW !== "undefined") PLW.m.visible = false; return []; }
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim según la luz de cada decorado; venas kintsugi doradas en las manos que construyen
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#07070B' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'stage' ? rimC(t >= EV.perfectamente ? 'rgba(255,230,0,1)' : 'rgba(196,140,255,1)', 1, 1.6) : set === 'test' ? rimC('rgba(255,183,3,1)', 1, 1.6)
    : set === 'bulb' ? rimC(t >= EV.exacto ? 'rgba(255,230,0,1)' : 'rgba(120,110,150,0.6)', 1, 0) : set === 'lupa' ? rimC('rgba(232,216,255,1)', 1, -1.6)
    : set === 'site' ? rimC(t >= EV.dificil2 ? 'rgba(255,183,3,1)' : 'rgba(176,112,255,1)', 1, 1.6) : rimC('rgba(255,210,120,1)', 1, 1.6);
  const fc = face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) });
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,200,60,${0.15 + 0.45 * g})` : 'rgba(157,78,221,0.14)', rim, face: fc };
}
// ------------------------------------------------------------------ cielo: el teatro (negro violeta), la obra antes del amanecer -> amanecer, la cima (amanecer pleno)
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
const SUNU = (t, set) => (set === 'top' ? 1 : set === 'site' ? smooth(prog(t, EV.dificil2 - 0.5, EV.seguidos + 1.5)) : 0);
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512), u = SUNU(t, set);
  const dawn = [[0, '#1a0638'], [0.28, '#5a1a8a'], [0.42, '#c8287a'], [0.5, '#FF1E27'], [0.56, '#ff8a20'], [0.62, '#FFE600'], [0.7, '#fff4d0'], [1, '#2a1030']];
  const pre = [[0, '#05030c'], [0.28, '#0e0626'], [0.42, '#1e0a3a'], [0.5, '#3a1250'], [0.56, '#4a1a5a'], [0.62, '#5a2a60'], [0.7, '#3a2050'], [1, '#0a0612']];
  const stops = set === 'site' || set === 'top' ? dawn.map(([o, c], k) => [o, lerpC(pre[k][1], c, u)]) : [[0, '#04020a'], [1, '#0a0614']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; }); MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = set === 'site' && u < 0.6;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; de perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: el sello del contrato, el reloj de 5 s,
// la cara asomada tras la lupa, las manos kintsugi que agarran el bloque, el bloque HOY)
const SHOTS = [
  [0, 'sWide'], [2.9, 'sCompass'], [5.3, 'sFace'], [6.7, 'sSpot'],
  [T.TEST, 'tPoint'], [24.7, 'tScroll'], [27.15, 'tStamp'], [28.35, 'tLook'], [29.6, 'tClock'],
  [T.BULB, 'bDark'], [32.1, 'bHead'],
  [T.LUPA, 'lWide'], [38.8, 'lLupa'], [41.5, 'lEyes'],
  [T.SITE, 'gLie'], [46.7, 'gHands'], [48.85, 'gBuild'],
  [T.TOP, 'pClimb'], [57.9, 'pPlace'], [59.6, 'pHero'], [61.9, 'pWide'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b), hp = A.hip;
  switch (sh.key) {
    case 'sWide': return { tx: STAGE_X - 0.1, ty: 1.75, tz: -0.6, d: lerp(7.6, 6.9, u(0, 2.9)), yaw: 0.06, el: 0.05 };
    case 'sCompass': return { tx: STAGE_X - 0.95, ty: 1.45, tz: -0.4, d: lerp(4.7, 4.3, u(2.9, 5.3)), yaw: 0.12, el: 0.02 };
    case 'sFace': return { tx: HX_S + 0.1, ty: 1.45, tz: SZ, d: lerp(2.85, 2.6, u(5.3, 6.7)), yaw: -0.22, el: 0.02 };
    case 'sSpot': return { tx: HX_S + 0.2, ty: 1.05, tz: SZ, d: lerp(4.5, 4.0, u(6.7, T.CARDS)), yaw: 0.1, el: 0.14 };
    case 'tPoint': return { tx: HX_S + 0.15, ty: 1.4, tz: SZ, d: lerp(3.0, 2.75, u(T.TEST, 24.7)), yaw: 0.2, el: 0.02 };
    case 'tScroll': return { tx: STAGE_X + 0.55, ty: 1.6, tz: -0.4, d: lerp(4.6, 4.3, u(24.7, 27.15)), yaw: 0.04, el: 0.02 };
    case 'tStamp': return { tx: SCROLL_X, ty: SCROLL_Y - 0.22, tz: SCROLL_Z, d: lerp(2.25, 2.05, u(27.15, 28.35)), yaw: -0.05, el: 0.0 };
    case 'tLook': return { tx: HX_S - 0.25, ty: 1.75, tz: SZ, d: lerp(3.0, 2.8, u(28.35, 29.6)), yaw: -0.15, el: -0.06 };
    case 'tClock': return { tx: CLK5.x, ty: CLK5.y - 0.5, tz: CLK5.z, d: lerp(2.7, 2.5, u(29.6, T.BULB)), yaw: 0.04, el: 0.0 };
    case 'bDark': return { tx: HX_S, ty: 2.0, tz: SZ, d: lerp(3.9, 3.6, u(T.BULB, 32.1)), yaw: 0.08, el: 0.0 };
    case 'bHead': return { tx: HX_S + 0.05, ty: 1.85, tz: SZ, d: lerp(2.5, 2.3, u(32.1, T.DROP)), yaw: 0.18, el: 0.0 };
    case 'lWide': return { tx: STAGE_X - 0.35, ty: 1.35, tz: 0.0, d: lerp(6.2, 5.6, u(T.LUPA, 38.8)), yaw: 0.05, el: 0.16 };
    case 'lLupa': return { tx: LUPA.x - 0.4, ty: 1.05, tz: LUPA.z, d: lerp(3.5, 3.2, u(38.8, 41.5)), yaw: 0.1, el: 0.04 };
    case 'lEyes': return { tx: LUPA.x - 0.85, ty: 1.1, tz: LUPA.z, d: lerp(2.1, 1.9, u(41.5, T.SITE)), yaw: 0.15, el: 0.03 };
    case 'gLie': return { tx: LIE_X + 0.05, ty: 0.75, tz: LIE_Z, d: lerp(3.9, 3.5, u(T.SITE, 46.7)), yaw: 0.12, el: 0.3 };
    case 'gHands': return { tx: PAL_X - 0.3, ty: 0.75, tz: PAL_Z - 0.18, d: lerp(2.5, 2.15, u(46.7, 48.85)), yaw: 0.18, el: 0.08 };
    case 'gBuild': { const e = easeOut(u(48.85, 50.9)); return { tx: lerp(PAL_X - 0.3, PYR_X - 0.2, e), ty: lerp(1.4, 3.3, e), tz: lerp(0, -0.6, e), d: lerp(4.4, 14.5, e), yaw: 0.06, el: 0.04 }; }
    case 'pClimb': return { tx: PYR_X - 0.05, ty: TOP_Y + 1.25, tz: PYR_Z, d: lerp(4.0, 3.6, u(T.TOP, 57.9)), yaw: 0.14, el: -0.08 };
    case 'pPlace': { const h = HOY_REST(); return { tx: h.x - 0.3, ty: h.y + 0.35, tz: h.z, d: lerp(3.0, 2.85, u(57.9, 59.6)), yaw: 0.22, el: 0.04 }; }
    case 'pHero': return { tx: PYR_X - 0.15, ty: TOP_Y + 1.75, tz: PYR_Z, d: lerp(4.0, 3.7, u(59.6, 61.9)), yaw: 0.1, el: -0.1 };
    case 'pWide': { const e = easeOut(u(61.9, T.END)); return { tx: PYR_X - 0.1, ty: lerp(TOP_Y + 1.75, TOP_Y + 0.9, e), tz: PYR_Z, d: lerp(4.0, 8.5, e), yaw: 0.1, el: lerp(-0.1, -0.03, e) }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) {
  return 0.012 * pulseOn(t, EV.perfectamente, 0.3) + 0.015 * pulseOn(t, EV.panico, 0.3) + 0.03 * pulseOn(t, EV.coraje, 0.45) + 0.012 * pulseOn(t, EV.fallar, 0.3)
    + 0.04 * pulseOn(t, EV.exacto, 0.45) + 0.045 * pulseOn(t, T.DROP, 0.45) + 0.01 * win(t, EV.dificil2, EV.seguidos + 0.1, 0.15) + 0.02 * pulseOn(t, EV.construirte, 0.35)
    + 0.015 * pulseOn(t, EV.real + 0.05, 0.3) + 0.03 * pulseOn(t, EV.final, 0.4);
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
const ALL_L = () => [stKey, stSweep1, stSweep2, stDoor, stFill, stFoot, stBulb, stScroll, stRed, gKey, gFill, gPyr, gHands];
function setLights(t, set, A) {
  heroL.position.copy(A.hip).add(V3(0.5, 0.7, 0.8));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  const g = kin(t);
  moonL.intensity = 0.15; moonL.color.set('#8a7ae8');
  hemi.color.set('#3a2a5a'); hemi.groundColor.set('#06040c'); hemi.intensity = 0.4;
  keyL.intensity = 0.3; keyL.color.set('#e8e0ff'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set('#ffc860'); heroL.intensity = 0.3 + 2.4 * g;
  for (const L of ALL_L()) L.intensity = 0;
  renderer.toneMappingExposure = 1.3;
  if (STAGE_SETS[set]) {
    stKey.target.position.set(HX_S, 0.9, SZ);
    const dark = set === 'bulb' ? 1 - 0.55 * smooth(prog(t, EV.exacto - 0.05, EV.exacto + 0.1)) : 0;
    stKey.intensity = (set === 'lupa' ? 8 : 26) * (1 - 0.92 * dark); stFill.intensity = 4 * (1 - 0.8 * dark); stFoot.intensity = set === 'bulb' ? 0.3 : 3; stDoor.intensity = set === 'bulb' ? 1 : 6 + 2 * Math.sin(t * 2.2);
    keyL.intensity = 0.35 * (1 - 0.8 * dark); hemi.color.set('#4a2a6a'); hemi.intensity = 0.5 * (1 - 0.7 * dark);
    if (set === 'stage') { stKey.intensity *= 0.55 + 0.45 * smooth(prog(t, EV.escuchate - 0.15, EV.escuchate + 0.1)); stDoor.intensity += 6 * pulseOn(t, EV.perfectamente, 0.8); }
    if (set === 'test') { stScroll.intensity = 4 * smooth(prog(t, EV.si5, EV.escrito)) + 4 * pulseOn(t, EV.fallar, 0.5); stRed.intensity = t >= EV.cinco - 0.2 ? 3 + 2 * Math.sin(t * 27) : 0; }
    if (set === 'bulb') { stBulb.position.set(HX_S, BULB_Y - 0.1, SZ + 0.35); const on = smooth(prog(t, EV.exacto - 0.06, EV.exacto)); stBulb.intensity = 0.4 + 10 * on * (t >= EV.exacto + 0.06 ? 0.35 + 0.65 * Math.exp(-(t - EV.exacto) * 1.5) : 1); stRed.intensity = t < EV.exacto ? 2.5 : 0; heroL.intensity += 1.2 * on; }
    if (set === 'lupa') {
      const hit = [EV.duele, EV.expone, EV.juzgarte];
      [stSweep1, stSweep2].forEach((L, k) => { const h = Math.max(win(t, hit[k] - 0.25, hit[k] + 0.75, 0.2), k === 1 ? win(t, hit[2] - 0.25, hit[2] + 0.75, 0.2) : 0); L.position.set(STAGE_X - 3 + k * 6, 6.5, 8); L.target.position.set(LUPA.x + 1.5 * Math.sin(t * (0.9 + 0.3 * k) + k * 2) * (1 - h), 0, LUPA.z - 0.2); L.target.updateMatrixWorld(); L.intensity = 16 + 14 * h; });
    }
    F('#0a0614', 0.02); renderer.toneMappingExposure = set === 'bulb' ? 1.25 : 1.3;
  } else if (set === 'site' || set === 'top') {
    const su = SUNU(t, set);
    gKey.intensity = 0.4 + 2.4 * su; gFill.intensity = 5 - 2 * su; gPyr.intensity = 9 * clamp(builtN(t, set) / 90) + (set === 'top' ? 2 : 0); gHands.intensity = set === 'site' ? 4 * smooth(prog(t, GRAB() - 0.2, GRAB() + 0.2)) : 0;
    if (set === 'top') { gHands.position.copy(HOY_REST()).add(V3(0, 0.3, 0.6)); gHands.intensity = 4 + 4 * pulseOn(t, EV.real, 0.6); } else gHands.position.set(PAL_X, 0.9, PAL_Z + 0.5);
    keyL.intensity = 0.3 + 0.3 * su; keyL.color.set('#ffe0b0'); hemi.color.set(lerpC('#3a2a6a', '#e8a0c8', su)); hemi.groundColor.set('#2a1420'); hemi.intensity = 0.5 + 0.25 * su; moonL.intensity = 0.2 * (1 - su);
    F(lerpC('#1a0a2a', '#c8608a', su), 0.012 - 0.008 * su);
  }
}
// ------------------------------------------------------------------ partículas: polvo en los conos de luz del teatro, vidrios y chispas de la bombilla, polvo de oro de la obra, ráfagas de cada golpe
function particles(t, set, A, J) {
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; }
  RAINL.visible = false; rainGeo.attributes.position.needsUpdate = true;
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i], ph = (t * (0.3 + 0.2 * s.e) + s.a) % 1;
    if (STAGE_SETS[set] && i < 50) mistPts.set(i, STAGE_X - 4 + s.b * 8, 0.05 + ph * 0.5, -2.8 + s.c * 4, [0.5, 0.35, 0.7], 0.22 * Math.sin(Math.PI * ph), 0.5 + 0.6 * ph);
    else if (set === 'site' && i < 40) mistPts.set(i, SITE_X - 6 + s.b * 12, 0.05 + ph * 0.4, -3 + s.c * 4, [0.7, 0.55, 0.6], 0.2 * Math.sin(Math.PI * ph), 0.6 + 0.6 * ph);
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null; const ph = (t * (0.02 + 0.02 * s.e) + s.a) % 1;
    if (STAGE_SETS[set]) o = [STAGE_X - 3.5 + s.b * 7, 0.3 + ph * 4, -2.6 + s.c * 4, i % 3 ? [1, 0.92, 0.75] : [0.8, 0.7, 1], (set === 'bulb' ? 0.08 : 0.22) * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    else if (set === 'site' || set === 'top') o = [(set === 'top' ? PYR_X - 3 : SITE_X - 5) + s.b * 8, (set === 'top' ? TOP_Y - 1 : 0.2) + ph * 4, -3 + s.c * 4.5, i % 2 ? [1, 0.85, 0.45] : [1, 0.6, 0.8], 0.35 * Math.sin(Math.PI * ph), 0.005 + 0.006 * s.e];
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const bursts = [];
  if (set === 'bulb' && t >= EV.exacto + 0.06 && t < EV.exacto + 1.4) { const b = V3(HX_S + 0.02, BULB_Y, SZ); bursts.push([EV.exacto + 0.06, b, 2.4, [1, 1, 0.85], [1, 0.9, 0.0]], [EV.exacto + 0.06, b, 1.6, [1, 0.9, 0.0], [1, 1, 1]]); }
  if (set === 'stage' && t >= EV.perfectamente && t < EV.perfectamente + 0.8) bursts.push([EV.perfectamente, COMP.clone().add(V3(0, 0, 0.15)), 0.7, [1, 0.9, 0.0], [1, 1, 0.8]]);
  if (set === 'test' && t >= EV.fallar && t < EV.fallar + 0.8) bursts.push([EV.fallar, V3(SCROLL_X, SCROLL_Y - 0.27, SCROLL_Z + 0.05), 0.6, [1, 0.12, 0.15], [1, 0.72, 0.01]]);
  if (set === 'site' && t >= GRAB() && t < GRAB() + 0.8) bursts.push([GRAB(), PAL_TOP(), 0.6, [1, 0.9, 0.0], [1, 0.72, 0.01]]);
  if (set === 'site' && t >= BLK_T(89) && t < BLK_T(89) + 1.2) bursts.push([BLK_T(89), V3(PYR_X, TOP_Y, PYR_Z + 0.4), 3.0, [1, 0.9, 0.0], [1, 0.72, 0.01]]);
  if (set === 'top' && t >= EV.real && t < EV.real + 0.9) bursts.push([EV.real, HOY_REST(), 0.9, [1, 0.9, 0.0], [1, 1, 0.8]]);
  if (set === 'top' && t >= EV.final) bursts.push([EV.final, chest.clone(), 3.0, [1, 0.9, 0.0], [1, 0.12, 0.15]]);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.4 + s.c * 1.8;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > 0.01) o = [x, y, zz, i % 3 === 2 ? [1, 0.12, 0.15] : i % 2 ? b[3] : b[4], 1.3 * (1 - dt / (0.4 + 0.8 * s.d)), (b[2] < 1 ? 0.004 : 0.008) + 0.012 * s.e];
    } else if (i < 300 && set === 'site' && t >= EV.dificil2 && t < BLK_T(89) + 0.3) {
      // chispas de cada bloque que aterriza
      const k = Math.floor(s.a * 90), t0 = BLK_T(k), dt = t - t0;
      if (dt >= 0 && dt < 0.5) { const b = PYR[k], th = s.b * 6.28; o = [b.x + Math.cos(th) * dt * 1.2, b.y - BH / 2 + dt * 1.5 * s.c, PYR_Z + BD / 2 + 0.05, i % 2 ? [1, 0.9, 0.0] : [1, 0.72, 0.01], 1.1 * (1 - dt / 0.5), 0.004 + 0.005 * s.d]; }
    } else if (i >= 300 && i < 420 && A.alpha > 0 && !FLAT[set]) {
      const g = kin(t); if (g > 0.02) {
        const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
        o = [chest.x + Math.cos(a2) * (0.1 + 0.4 * ph), chest.y - 0.3 + s.c * 0.7 + ph * 0.6, chest.z + 0.1 + Math.sin(a2) * 0.15, i % 3 ? [1, 0.85, 0.2] : [1, 0.72, 0.01], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
      }
    } else if (i >= 420 && set === 'top') {
      const ph = (t * (0.08 + 0.06 * s.e) + s.a) % 1;
      o = [PYR_X - 3 + s.b * 6, TOP_Y - 0.5 + ph * 3.5, PYR_Z - 1 + s.c * 2.6, [1, 0.8, 0.3], 0.6 * Math.sin(Math.PI * ph), 0.008 + 0.01 * s.d];
    }
    if (!o) goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else goldPts.set(i, ...o);
  }
  goldPts.done();
  for (let i = 0; i < STAR_N; i++) { const s = STS[i]; if (set === 'site') { const th = s.a * Math.PI * 2, ph = 0.25 + s.b * 0.9; starPts.set(i, SITE_X + Math.cos(th) * 200 * Math.cos(ph), 20 + 200 * Math.sin(ph) * 0.7, -40 - Math.abs(Math.sin(th)) * 180, [0.9, 0.85, 1], (0.5 + 0.5 * Math.sin(t * 2 + i)) * (1 - SUNU(t, set)), 0.6 + s.c); } else starPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); }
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
// una tarjeta de crema numerada [1] [2] [3]: apagada (gris) hasta que la voz la nombra; se enciende en rojo o amarillo
function card2D(x, y, w, h, n, title, line, on, c, rot) {
  const e = 1 + 0.12 * (on > 0 && on < 1 ? Math.sin(Math.PI * on) : 0);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(e, e);
  ctx.fillStyle = 'rgba(8,8,13,0.25)'; ctx.fillRect(-w / 2 + 16, -h / 2 + 18, w, h);
  ctx.fillStyle = on > 0.5 ? PK.cream : '#d8d0c4'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = on > 0.5 ? c : '#9a948c'; ctx.fillRect(-w / 2, -h / 2, 170, h); ctx.strokeRect(-w / 2, -h / 2, 170, h);
  txtC(`[${n}]`, -w / 2 + 85, 4, 74, on > 0.5 ? (c === PK.fire ? PK.coal : PK.cream) : '#6a645c', 900, '0px');
  ctx.textAlign = 'left'; ctx.font = `900 76px ${SANS}`; ctx.fillStyle = on > 0.5 ? PK.coal : '#8a847c'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(title).width, sc = Math.min(1, (w - 230) / tw); ctx.save(); ctx.translate(-w / 2 + 200, -34); ctx.scale(sc, sc); ctx.fillText(title, 0, 0); ctx.restore();
  ctx.font = `italic 700 46px ${SERIF}`; ctx.fillStyle = on > 0.5 ? (c === PK.fire ? PK.violet : PK.mag) : '#8a847c'; ctx.fillText(line, -w / 2 + 202, 50);
  if (on > 0.5) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25 * pulse(on * 2, 1, 0.3); ctx.fillStyle = c; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore(); }
  ctx.restore();
}
// una brújula plana (el póster COBARDE): la aguja gira y se clava
function compass2D(x, y, R, ang, ink = PK.coal, paper = PK.cream, needle = PK.fire) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(8,8,13,0.3)'; ctx.beginPath(); ctx.arc(10, 12, R + 16, 0, 7); ctx.fill();
  ctx.fillStyle = PK.gold; ctx.beginPath(); ctx.arc(0, 0, R + 16, 0, 7); ctx.fill(); ctx.fillStyle = paper; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 6; ctx.stroke();
  for (let k = 0; k < 16; k++) { ctx.save(); ctx.rotate(k * Math.PI / 8); ctx.fillStyle = ink; ctx.fillRect(-3, -R + 6, 6, k % 4 ? 14 : 28); ctx.restore(); }
  ctx.font = `900 ${Math.round(R * 0.26)}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ink; [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], ['O', -1, 0]].forEach(([l, a, b]) => ctx.fillText(l, a * R * 0.66, b * R * 0.66));
  ctx.rotate(ang); ctx.fillStyle = needle; ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(R * 0.85, 0); ctx.lineTo(0, 18); ctx.lineTo(-R * 0.55, 0); ctx.lineTo(0, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.fill(); ctx.restore();
}
const strike = (x0, y0, x1, y1, u, c = PK.mag, w = 26) => { if (u <= 0) return; ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(lerp(x0, x1, u), lerp(y0, y1, u)); ctx.stroke(); ctx.restore(); };
function poster(t, set, fr) {
  const pk = (q, tau) => pulse(t, q, tau);
  const shk = set === 'cards' ? 2 + 10 * Math.max(pk(EV.habito, 0.2), pk(EV.conversacion, 0.2), pk(EV.proyecto, 0.2)) : set === 'coraje' ? 3 + 34 * pk(EV.coraje, 0.45) + 8 * pk(EV.claridad + 0.3, 0.2)
    : set === 'nox' ? 4 + 36 * pk(T.DROP, 0.45) + 22 * pk(EV.cobarde, 0.35) : 2 + 12 * pk(EV.encontrarte + 0.25, 0.25) + 30 * pk(EV.construirte, 0.4);
  ctx.save(); ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'cards') {
    // papel crema: SÍ SABES... y las tres tarjetas que se encienden una por una
    fullBg(PK.cream); halftone(880, 1550, 520, '8,8,13', 0.05);
    ctx.save(); ctx.globalAlpha = 0.05; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('SÍ SABES · SÍ SABES · SÍ SABES · SÍ SABES · SÍ SABES · SÍ SABES ·', ((q * 280 + t * 60) % 560) - 280, q * 125, 80, PK.coal); ctx.restore();
    const f = flipIn(t, T.CARDS); ctx.save(); ctx.translate(540, 800); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -800);
    BIG('SÍ SABES', TEXT_X, 330, 150, PK.coal, PK.fire, T.CARDS + 0.02, t, -0.03, 830);
    [[EV.habito, 'EL HÁBITO', 'que te destruye hoy', PK.mag], [EV.conversacion, 'LA CONVERSACIÓN', 'que llevas meses evitando', PK.fire], [EV.proyecto, 'EL PROYECTO', 'que te quema por dentro', PK.mag]].forEach(([t0, a, b, c], k) => {
      const on = prog(t, t0 - 0.12, t0 + 0.2), sl = easeOut(prog(t, T.CARDS + 0.1 + 0.08 * k, T.CARDS + 0.35 + 0.08 * k));
      card2D(TEXT_X + (1 - sl) * 1100 * (k % 2 ? 1 : -1), 600 + k * 300, 840, 240, k + 1, a, b, on, c, (k % 2 ? 1 : -1) * 0.02);
    });
    ctx.restore(); RESERVED.push([90, 190, 990, 1440]);
  } else if (set === 'coraje') {
    // rojo: NO TE FALTA CLARIDAD (tachada) -> ¡TE FALTA CORAJE! amarillo sobre negro, con sacudida
    fullBg(PK.mag); halftone(200, 1600, 560, '8,8,13', 0.18);
    ctx.save(); ctx.globalAlpha = 0.08; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('CORAJE · CORAJE · CORAJE · CORAJE · CORAJE · CORAJE ·', ((q * 280 + t * 90) % 560) - 280, q * 125, 86, PK.coal); ctx.restore();
    const f = flipIn(t, T.CORAJE); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    BIG('NO TE FALTA', TEXT_X, 380, 110, PK.cream, PK.coal, T.CORAJE + 0.02, t, -0.03, 830);
    BIG('CLARIDAD', TEXT_X, 540, 150, PK.cream, PK.coal, EV.claridad - 0.06, t, -0.02, 830);
    strike(TEXT_X - 380, 560, TEXT_X + 380, 520, easeOut(prog(t, EV.claridad + 0.3, EV.claridad + 0.48)), PK.coal, 30);
    if (t >= EV.falta2 - 0.1) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.coraje - 0.06, EV.coraje + 0.1))); ctx.save(); ctx.translate(TEXT_X, 1010); ctx.rotate(-0.04);
      ctx.fillStyle = PK.coal; ctx.fillRect(-430, -300, 860, 520); ctx.strokeStyle = PK.fire; ctx.lineWidth = 10; ctx.strokeRect(-410, -280, 820, 480); ctx.restore();
      BIG('¡TE FALTA', TEXT_X, 830, 120, PK.cream, PK.mag, EV.falta2 - 0.1, t, -0.04, 760);
      if (t >= EV.coraje - 0.06) { ctx.save(); ctx.translate(TEXT_X, 1050); ctx.scale(e, e); ctx.rotate(-0.04); ctx.font = `900 200px ${SANS}`; const w = ctx.measureText('CORAJE!').width, sc = Math.min(1, 760 / w); ctx.scale(sc, sc); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 14; ctx.strokeStyle = PK.mag; ctx.strokeText('CORAJE!', 0, 0); ctx.fillStyle = PK.fire; ctx.fillText('CORAJE!', 0, 0); ctx.restore(); } }
    ctx.restore(); RESERVED.push([90, 190, 990, 1340]);
  } else if (set === 'nox') {
    // Póster Flip #1 en rojo alarma: la brújula plana que se clava; ¡NO ESTÁS PERDIDO, / ESTÁS COBARDE!
    fullBg(PK.mag); halftone(860, 1500, 560, '8,8,13', 0.2);
    ctx.save(); ctx.globalAlpha = 0.09; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('COBARDE · COBARDE · COBARDE · COBARDE · COBARDE ·', ((q * 280 + t * 90) % 560) - 280, q * 125, 86, PK.coal); ctx.restore();
    const f = flipIn(t, T.DROP); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    const ang = t < EV.perdido ? t * 22 : -Math.PI / 2 + 0.3 * Math.exp(-(t - EV.perdido) * 6) * Math.sin((t - EV.perdido) * 30);
    compass2D(TEXT_X, 440, 190, ang);
    BIG('¡NO ESTÁS', TEXT_X, 760, 130, PK.cream, PK.coal, T.DROP + 0.03, t, -0.04, 830);
    BIG('PERDIDO,', TEXT_X, 905, 150, PK.cream, PK.coal, EV.perdido - 0.05, t, -0.02, 830);
    BIG('ESTÁS', TEXT_X, 1065, 120, PK.fire, PK.coal, EV.estas2 - 0.05, t, -0.03, 830);
    BIG('COBARDE!', TEXT_X, 1215, 175, PK.fire, PK.coal, EV.cobarde - 0.05, t, -0.03, 840);
    ctx.restore(); RESERVED.push([90, 190, 990, 1320]);
  } else if (set === 'flip2') {
    // Póster Flip #2 en amarillo y negro: REGLA DE HOY / DEJA DE ENCONTRARTE (tachado rojo) / EMPIEZA A CONSTRUIRTE (gigante, losa negra)
    fullBg(PK.fire); halftone(200, 1600, 520, '8,8,13', 0.1);
    ctx.save(); ctx.globalAlpha = 0.07; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('CONSTRÚYETE · CONSTRÚYETE · CONSTRÚYETE · CONSTRÚYETE ·', ((q * 280 + t * 60) % 560) - 280, q * 125, 80, PK.coal); ctx.restore();
    const f = flipIn(t, T.FLIP2); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    ctx.save(); ctx.translate(TEXT_X, 330); ctx.rotate(-0.03); ctx.fillStyle = PK.coal; ctx.fillRect(-380, -62, 760, 124); txtC('REGLA DE HOY', 0, 4, 84, PK.fire, 900, '4px'); ctx.restore();
    BIG('DEJA DE', TEXT_X, 510, 110, PK.coal, PK.cream, EV.deja2 - 0.05, t, -0.03, 830);
    BIG('ENCONTRARTE', TEXT_X, 650, 130, PK.coal, PK.cream, EV.encontrarte - 0.05, t, -0.02, 840);
    strike(TEXT_X - 420, 680, TEXT_X + 420, 620, easeOut(prog(t, EV.encontrarte + 0.25, EV.encontrarte + 0.42)), PK.mag, 30);
    BIG('EMPIEZA A', TEXT_X, 830, 110, PK.coal, PK.cream, EV.empieza - 0.05, t, -0.03, 830);
    if (t >= EV.construirte - 0.06) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.construirte - 0.06, EV.construirte + 0.1))); ctx.save(); ctx.translate(TEXT_X, 1050); ctx.scale(e, e); ctx.rotate(-0.04);
      ctx.fillStyle = PK.coal; ctx.fillRect(-445, -150, 890, 300); ctx.font = `900 210px ${SANS}`; ctx.letterSpacing = '-6px'; const w = ctx.measureText('CONSTRUIRTE').width, sc = Math.min(1, 840 / w); ctx.scale(sc, sc); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.fire; ctx.fillText('CONSTRUIRTE', 0, 8); ctx.letterSpacing = '0px'; ctx.restore();
      // los bloquecitos dorados que se apilan bajo la palabra
      for (let k = 0; k < 9; k++) { const t0 = EV.construirte + 0.15 + k * 0.06; if (t < t0) continue; const L = k < 4 ? 0 : k < 7 ? 1 : 2, j = k < 4 ? k : k < 7 ? k - 4 : k - 7, n = 4 - L, x = TEXT_X + (j - (n - 1) / 2) * 120, y = 1330 - L * 70 - 200 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
        ctx.fillStyle = PK.gold; ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.fillRect(x - 56, y - 32, 112, 64); ctx.strokeRect(x - 56, y - 32, 112, 64); } }
    ctx.restore(); RESERVED.push([90, 190, 990, 1380]);
  }
  ctx.restore();
}

// ------------------------------------------------------------------ rótulos sobre el 3D: DEJA EL TEATRO, la puerta LO QUE SÍ SABES, el ¡EXACTO! gigante, las palomitas de la lupa, el contador DÍA n, el bloque 1 HORA · HOY
function tagAt(p, txt, bg, fg, t0, t, dy = -120, rot = 0.03, avoid = []) {
  if (t < t0 || p[2] >= 1 || p[0] < -40 || p[0] > 1120) return null; const e = 1 + 0.6 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.font = `900 60px ${SANS}`; const w = ctx.measureText(txt).width + 56; const x = clamp(p[0], 130 + w / 2, 950 - w / 2); let y = clamp(p[1] + dy, 240, 1500);
  for (let k = 0; k < 6 && avoid.some(a => x - w / 2 < a[2] && x + w / 2 > a[0] && y - 60 < a[3] && y + 60 > a[1]); k++) y += 130;
  ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(rot); ctx.fillStyle = bg; ctx.fillRect(-w / 2, -48, w, 96); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-w / 2, -48, w, 96); txtC(txt, 0, 4, 60, fg, 900, '0px'); ctx.restore();
  return [x - w / 2, y - 60, x + w / 2, y + 60];
}
function overlays(t, set, fr, J) {
  const R = [];
  if (set === 'stage') {
    if (t >= EV.deja - 0.05 && t < 2.9) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.deja - 0.05, EV.deja + 0.1))); stampMark(TEXT_X, 320, 1.25 * e, -0.05, 1, 'DEJA EL TEATRO', PK.mag, true); R.push([110, 220, 970, 420]); }
    if (t >= EV.panico - 0.1) { const p = S(V3(DOOR_X, DOOR_H + 0.1, ST_BACK)); const r = tagAt(p, 'LO QUE SÍ SABES', PK.fire, PK.coal, EV.panico - 0.1, t, -110, -0.03, R); if (r) R.push(r); }
  }
  if (set === 'bulb' && t >= EV.exacto - 0.02 && t < EV.instante + 0.6) {
    const e = 1 + 1.1 * (1 - easeOut(prog(t, EV.exacto - 0.02, EV.exacto + 0.12)));
    ctx.save(); ctx.translate(TEXT_X + jit(fr, 7, 8 * pulse(t, EV.exacto, 0.4)), 380); ctx.scale(e, e); ctx.rotate(-0.04); ctx.font = `900 230px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; { const q = Math.min(1, 800 / ctx.measureText('EXACTO.').width); ctx.scale(q, q); }
    ctx.lineWidth = 22; ctx.strokeStyle = PK.coal; ctx.strokeText('EXACTO.', 0, 0); ctx.shadowColor = 'rgba(255,230,0,0.9)'; ctx.shadowBlur = 40; ctx.fillStyle = PK.fire; ctx.fillText('EXACTO.', 0, 0); ctx.restore(); R.push([90, 230, 990, 530]);
  }
  if (set === 'lupa') {
    if (t < EV.buscas - 0.05) [[EV.duele - 0.1, '✓ NO DUELE'], [EV.expone - 0.1, '✓ NO TE EXPONE'], [EV.juzgarte - 0.1, '✓ NADIE TE JUZGA']].forEach(([t0, txt], k) => { const r = badge(txt, 330 + 36 * k, 300 + k * 118, (k % 2 ? 1 : -1) * 0.025, false, t0, t, fr, 0.9); if (r) R.push(r); });
    if (t >= EV.buscas - 0.05) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.buscas - 0.05, EV.buscas + 0.1))); stampMark(TEXT_X, 340, 1.05 * e, -0.06, 1, 'BUSCAR = ESCONDERTE', PK.mag, true); R.push([110, 250, 990, 430]); }
  }
  if (set === 'site' && t >= EV.dificil2) {
    const n = builtN(t, set), e = 1 + 0.15 * pulse(t, BLK_T(Math.max(0, n - 1)), 0.08);
    ctx.save(); ctx.translate(TEXT_X, 330); ctx.scale(e, e); ctx.fillStyle = 'rgba(8,8,13,0.9)'; ctx.fillRect(-300, -90, 600, 180); ctx.strokeStyle = PK.gold; ctx.lineWidth = 6; ctx.strokeRect(-300, -90, 600, 180);
    ctx.font = `bold 120px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = n >= 90 ? PK.fire : PK.cream; ctx.fillText(`DÍA ${String(Math.max(1, n)).padStart(2, '0')}`, 0, 8); ctx.restore(); R.push([220, 230, 860, 430]);
  }
  if (set === 'top' && t >= 57.9 && t < 59.6) { const c = S(HOY_REST()); if (c[2] < 1) R.push([c[0] - 200, c[1] - 160, c[0] + 200, c[1] + 160]); }
  if (set === 'top' && t >= EV.hora - 0.1 && t < 59.6) { const p = S(HOY_REST().add(V3(0, BH / 2, 0))); const r = tagAt(p, '1 HORA · HOY', PK.fire, PK.coal, EV.hora - 0.1, t, -150, -0.03, R); if (r) R.push(r); }
  return R.length ? R.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]) : null;
}
const FINAL_TITLE_T = () => EV.sigueme - 0.1;
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { cards: 'cream', coraje: 'red', nox: 'red', flip2: 'gold' };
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
  if (set === 'coraje' || set === 'nox' || set === 'flip2') return null;
  const idx = SUBS.findIndex((s) => t >= s.t0 && t < s.t1); if (idx < 0) return null;
  const b = SUBS[idx];
  if (set === 'bulb' && /EXACTO/.test(b.text || '')) return null;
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
// ------------------------------------------------------------------ el cierre: DEJA EL TEATRO (crema) / CONSTRÚYETE HOY (negro sobre barra amarilla)
function finalTitle(t, fr) {
  const t0 = FINAL_TITLE_T(); if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 320); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 104px ${SANS}`; ctx.letterSpacing = '1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s1 = Math.min(1, 800 / ctx.measureText('DEJA EL TEATRO').width); ctx.scale(s1, s1);
  ctx.fillStyle = 'rgba(8,8,13,0.85)'; ctx.fillText('DEJA EL TEATRO', 6, 6); ctx.fillStyle = PK.cream; ctx.fillText('DEJA EL TEATRO', 0, 0);
  ctx.letterSpacing = '0px'; ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 545); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.fire; ctx.fillRect(-415, -125, 830, 250); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.strokeRect(-415, -125, 830, 250);
  ctx.font = `900 118px ${SANS}`; ctx.letterSpacing = '-3px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 780 / ctx.measureText('CONSTRÚYETE').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.coal; ctx.fillText('CONSTRÚYETE', 0, -56); ctx.fillText('HOY', 0, 66); ctx.fillStyle = PK.mag; ctx.fillRect(-150, 128, 300, 14);
  ctx.letterSpacing = '0px'; ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false, LAST_J = null;
const GRADE = { stage: '#f6eeff', test: '#fff6ee', bulb: '#fff8ea', lupa: '#f2ecff', site: '#fff0f4', top: '#fff4ee' };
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
  if (set === 'stage' || set === 'test') { const p = S(V3(DOOR_X, 1.2, ST_BACK)); if (p[2] < 1) hl.push([p[0], p[1], 520, '255,230,0', set === 'stage' ? 0.14 + 0.3 * pulse(t, EV.perfectamente, 0.6) : 0.12]); }
  if (set === 'test' && t >= EV.si5) { const p = S(V3(SCROLL_X, SCROLL_Y, SCROLL_Z)); if (p[2] < 1) hl.push([p[0], p[1], 600, '255,183,3', 0.16 + 0.3 * pulse(t, EV.fallar, 0.5)]); }
  if (set === 'bulb' && t >= EV.exacto - 0.05) { const p = S(V3(HX_S, BULB_Y, SZ)); if (p[2] < 1) hl.push([p[0], p[1], 900, '255,230,0', 0.1 + 0.35 * pulse(t, EV.exacto, 0.5)]); }
  if (set === 'site' && t >= EV.dificil2) { const p = S(V3(PYR_X, 2, PYR_Z)); if (p[2] < 1) hl.push([p[0], p[1], 1000, '255,183,3', 0.12 + 0.25 * builtN(t, set) / 90]); }
  if (set === 'top') { const p = S(HOY_REST()); if (p[2] < 1) hl.push([p[0], p[1], 700, '255,200,90', 0.18 + 0.4 * pulse(t, EV.real, 0.6)]); }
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
  for (const [tt, c] of [[EV.perfectamente, '255,230,0'], [EV.coraje, '255,230,0'], [EV.fallar, '255,30,39'], [EV.exacto, '255,248,220'], [T.DROP, '255,230,0'], [BLK_T(89), '255,183,3'], [EV.construirte, '8,8,13'], [EV.real, '255,230,0'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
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
window.__dbg = () => ({ PL, camera, heroAt, scene, THREE, V3, EV, SUBS, J: () => LAST_J, setAt, PYR, BULB });
window.__ready = true;
