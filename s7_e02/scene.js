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

// ------------------------------------------------------------------ paleta T7 E02 (negro carbón, rojo señal, cian neón, amarillo peligro, crema + oro kintsugi)
// claves de color del póster: mag = rojo señal, cyan = cian neón, fire = amarillo peligro
const PK = { coal: '#08090D', mag: '#EC1D16', fire: '#FFE600', cyan: '#00E5FF', violet: '#00E5FF', cream: '#F5F0E8', gold: '#FFB703', yellow: '#FFE600', red: '#EC1D16', green: '#00E5FF', orange: '#EC1D16', blue: '#00E5FF', lime: '#FFE600', turq: '#00E5FF', magenta: '#EC1D16', white: '#FFFFFF' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const STUDIO_X = 0, SHOP_X = 80;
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
// ================================================================== EL ESTUDIO DE LUJO EXAGERADO (gancho): ciclorama cian, la cámara de cine gigante, la silla de director,
// el escritorio de revista, softboxes cian/rojos, el aro de luz, pies C, maletas PRO, cables por el piso y el neón ON AIR
const ST_BEAMS2 = [], SH_BEAMS = [];
const STUDIO_G = new THREE.Group(); scene.add(STUDIO_G);
const HX_ST = STUDIO_X - 0.2, ST_Z = 0.0;
const CAM_P = V3(STUDIO_X + 2.0, 1.55, -0.35);                         // el cuerpo de la cámara de cine (mira hacia el héroe)
let CINE_CAM = null, CAM_LENS = null, CAM_TALLY = null; const SOFTS = [], STUDIO_SCREENS = [];
{
  const G = STUDIO_G, x0 = STUDIO_X;
  // piso negro brillante con reflejos y el ciclorama curvo
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), stdM('#0c0e14', { roughness: 0.25, metalness: 0.4 })); fl.rotation.x = -Math.PI / 2; fl.position.set(x0, 0, -1); G.add(fl);
  for (let k = -7; k <= 7; k++) box(G, stdM('#161a24', { roughness: 0.3, metalness: 0.4 }), x0 + k - 0.006, x0 + k + 0.006, 0.001, 0.004, -7, 5);
  { const g = new THREE.PlaneGeometry(14, 6, 1, 24), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const v = (P.getY(i) + 3) / 6, a = Math.min(1, v * 3); P.setY(i, v < 0.33 ? (1 - Math.cos(a * Math.PI / 2)) * 1.2 : 1.2 + (v - 0.33) * 6 * 0.73); P.setZ(i, v < 0.33 ? -Math.sin(a * Math.PI / 2) * 1.2 : -1.2); }
    g.computeVertexNormals(); const cyc = new THREE.Mesh(g, stdM('#ffffff', { map: gradTex([[0, '#0a2a3a'], [0.45, '#0e5a6a'], [0.75, '#123040'], [1, '#08090D']]), roughness: 0.9, side: THREE.DoubleSide })); cyc.position.set(x0, 0, -2.6); G.add(cyc); }
  // el neón ON AIR y el logo ¡ACCIÓN! sobre el ciclorama
  neonSign(G, 'ON AIR', x0 - 2.9, 2.5, -3.75, 1.4, 0.42, '#EC1D16', 170);
  neonSign(G, '¡ACCIÓN!', x0 + 3.2, 2.7, -3.75, 1.7, 0.42, '#00E5FF', 150);
  // LA CÁMARA DE CINE GIGANTE sobre su cabeza fluida y su dolly con ruedas
  CINE_CAM = new THREE.Group(); CINE_CAM.position.copy(CAM_P); G.add(CINE_CAM); CINE_CAM.rotation.y = 0.35;
  { const C = CINE_CAM, body = stdM('#1a1c22', { metalness: 0.6, roughness: 0.35 }), dark = stdM('#0a0b0e', { metalness: 0.5, roughness: 0.4 }), red = stdM('#EC1D16', { metalness: 0.4, roughness: 0.4 });
    box(C, body, -0.42, 0.42, -0.26, 0.26, -0.28, 0.28); box(C, dark, -0.3, 0.3, 0.26, 0.34, -0.06, 0.06); box(C, red, -0.43, -0.41, -0.2, 0.2, -0.27, 0.27);
    for (const s of [-1, 1]) { const mg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 28), dark); mg.rotation.x = Math.PI / 2; mg.position.set(-0.05 + s * 0.2, 0.5, 0); C.add(mg); }
    box(C, dark, -0.3, 0.12, 0.34, 0.4, -0.02, 0.02);
    // el objetivo (apunta hacia -x local), el parasol y el cristal
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.5, 32), body); lens.rotation.z = Math.PI / 2; lens.position.set(-0.67, 0, 0); C.add(lens);
    for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.19 - k * 0.005, 0.012, 8, 32), stdM('#c8c8d0', { metalness: 0.9, roughness: 0.2 })); r.rotation.y = Math.PI / 2; r.position.set(-0.5 - k * 0.12, 0, 0); C.add(r); }
    const mb = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.24, 0.22, 4, 1, true), stdM('#0a0b0e', { side: THREE.DoubleSide })); mb.rotation.z = Math.PI / 2; mb.rotation.x = Math.PI / 4; mb.position.set(-1.0, 0, 0); C.add(mb);
    CAM_LENS = new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), new THREE.MeshStandardMaterial({ color: col('#0a1a2a'), metalness: 1, roughness: 0.05, emissive: col('#00E5FF'), emissiveIntensity: 0.25 })); CAM_LENS.rotation.y = -Math.PI / 2; CAM_LENS.position.set(-0.93, 0, 0); C.add(CAM_LENS);
    { const gl = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.1, 24, 1, 0.4, 1.2), basic(col('#ffffff'), { transparent: true, opacity: 0.6 })); gl.rotation.y = -Math.PI / 2; gl.position.set(-0.935, 0.03, 0.02); C.add(gl); }
    CAM_TALLY = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), basic(col('#EC1D16'))); CAM_TALLY.position.set(-0.25, 0.3, 0.2); C.add(CAM_TALLY); CAM_TALLY.userData.glow = glowSprite(G, 0, 0, 0, 0.4, '#EC1D16', 0.8);
    // el monitor lateral (pantalla cian)
    { const [c, g] = canvas(256, 160); g.fillStyle = '#04141a'; g.fillRect(0, 0, 256, 160); g.strokeStyle = '#00E5FF'; g.lineWidth = 3; g.strokeRect(20, 20, 216, 120); g.fillStyle = '#EC1D16'; g.beginPath(); g.arc(40, 36, 8, 0, 7); g.fill(); g.fillStyle = '#00E5FF'; g.font = 'bold 22px monospace'; g.fillText('4K RAW', 60, 44); g.fillText('ISO 800', 140, 130);
      const mon = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.22), new THREE.MeshBasicMaterial({ map: cvTex(c), toneMapped: false })); mon.position.set(0.1, 0.12, 0.3); C.add(mon); box(C, dark, -0.09, 0.29, -0.0, 0.24, 0.27, 0.29); } }
  // cabeza fluida, columna y dolly
  { const m = metalM; rod(G, m, V3(CAM_P.x, 0.42, CAM_P.z), V3(CAM_P.x, CAM_P.y - 0.3, CAM_P.z), 0.07, 14); box(G, stdM('#20232c', { metalness: 0.6 }), CAM_P.x - 0.18, CAM_P.x + 0.18, CAM_P.y - 0.34, CAM_P.y - 0.26, CAM_P.z - 0.18, CAM_P.z + 0.18);
    box(G, stdM('#2a2e3a', { metalness: 0.5 }), CAM_P.x - 0.55, CAM_P.x + 0.55, 0.22, 0.42, CAM_P.z - 0.4, CAM_P.z + 0.4);
    for (const [dx, dz] of [[-0.5, -0.36], [0.5, -0.36], [-0.5, 0.36], [0.5, 0.36]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 20), stdM('#101114')); w.rotation.x = Math.PI / 2; w.position.set(CAM_P.x + dx, 0.11, CAM_P.z + dz); G.add(w); }
    rod(G, m, V3(CAM_P.x + 0.3, CAM_P.y - 0.3, CAM_P.z), V3(CAM_P.x + 0.95, CAM_P.y - 0.55, CAM_P.z + 0.3), 0.025, 8); }
  // LA SILLA DE DIRECTOR
  { const x = x0 - 0.95, z = -0.5, wd = stdM('#3a2414', { roughness: 0.5 }), cv = stdM('#111216');
    for (const s of [-1, 1]) { rod(G, wd, V3(x - 0.25, 0, z + s * 0.22), V3(x + 0.25, 0.62, z - s * 0.22), 0.018, 6); rod(G, wd, V3(x + 0.25, 0, z + s * 0.22), V3(x - 0.25, 0.62, z - s * 0.22), 0.018, 6); rod(G, wd, V3(x + s * 0.27, 0.62, z - 0.24), V3(x + s * 0.27, 1.2, z - 0.24), 0.02, 6); }
    box(G, cv, x - 0.27, x + 0.27, 0.6, 0.64, z - 0.24, z + 0.22);
    const back = plane(G, labelTex([{ t: 'DIRECTOR', size: 70, y: 66, c: '#FFE600' }], 512, 128, { bg: '#111216' }), 0.56, 0.16, x, 1.05, z - 0.23, 0, false); }
  // EL ESCRITORIO DE REVISTA: blanco, dos monitores enormes, la laptop nueva, la lámpara de diseño, la planta
  { const x = x0 - 2.7, z = -2.0, wh = stdM('#f2f2f4', { roughness: 0.3 });
    box(G, wh, x - 0.9, x + 0.9, 0.72, 0.76, z - 0.4, z + 0.4); box(G, wh, x - 0.88, x - 0.84, 0, 0.72, z - 0.38, z + 0.38); box(G, wh, x + 0.84, x + 0.88, 0, 0.72, z - 0.38, z + 0.38);
    for (const [dx, c] of [[-0.42, '#00E5FF'], [0.42, '#EC1D16']]) { const [cc, g] = canvas(256, 160); const gr = g.createLinearGradient(0, 0, 256, 160); gr.addColorStop(0, c); gr.addColorStop(1, '#08090D'); g.fillStyle = gr; g.fillRect(0, 0, 256, 160); g.fillStyle = 'rgba(255,255,255,0.8)'; for (let k = 0; k < 5; k++) g.fillRect(20, 20 + k * 26, 120 + (k * 37) % 90, 10);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.44), new THREE.MeshBasicMaterial({ map: cvTex(cc), toneMapped: false })); sc.position.set(x + dx, 1.12, z - 0.18); G.add(sc); STUDIO_SCREENS.push(sc); box(G, stdM('#1a1a1e', { metalness: 0.6 }), x + dx - 0.38, x + dx + 0.38, 0.88, 1.36, z - 0.21, z - 0.19); rod(G, metalM, V3(x + dx, 0.76, z - 0.2), V3(x + dx, 0.9, z - 0.2), 0.02, 6); }
    box(G, stdM('#c8c8cc', { metalness: 0.8, roughness: 0.25 }), x - 0.2, x + 0.2, 0.76, 0.78, z + 0.05, z + 0.3); { const lid = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.27), stdM('#d0d0d4', { metalness: 0.8, roughness: 0.25, side: THREE.DoubleSide })); lid.position.set(x, 0.9, z + 0.05); lid.rotation.x = -0.3; G.add(lid); }
    rod(G, stdM('#FFE600'), V3(x + 0.7, 0.76, z - 0.2), V3(x + 0.55, 1.3, z - 0.1), 0.012, 6); { const sh = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.14, 20, 1, true), stdM('#FFE600', { side: THREE.DoubleSide })); sh.position.set(x + 0.55, 1.28, z - 0.08); sh.rotation.z = 0.5; G.add(sh); glowSprite(G, x + 0.52, 1.2, z, 0.6, '#ffd880', 0.4); }
    { const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.34, 20), stdM('#f2f2f4')); pot.position.set(x + 1.25, 0.17, z + 0.1); G.add(pot); for (let k = 0; k < 9; k++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), stdM('#1f6a3a', { roughness: 0.8 })); lf.scale.set(0.5, 1.4, 0.2); lf.position.set(x + 1.25 + 0.12 * Math.cos(k * 0.7), 0.55 + 0.06 * (k % 3), z + 0.1 + 0.12 * Math.sin(k * 0.7)); lf.rotation.z = Math.cos(k * 0.7) * 0.5; G.add(lf); } } }
  // SOFTBOXES cian y rojo en sus pies C, el aro de luz y los sacos de arena
  for (const [x, z, c, ry] of [[x0 - 2.3, 0.9, '#00E5FF', 0.7], [x0 + 3.1, 0.7, '#EC1D16', -0.8], [x0 + 0.4, -2.4, '#00E5FF', 0.1]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g);
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; rod(g, metalM, V3(0, 0.55, 0), V3(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4), 0.014, 6); }
    rod(g, metalM, V3(0, 0, 0), V3(0, 2.05, 0), 0.02, 6);
    const bx = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.12, 0.45, 4, 1, true), stdM('#111216', { side: THREE.DoubleSide })); bx.rotation.x = Math.PI / 2; bx.rotation.y = Math.PI / 4; bx.position.set(0, 2.2, 0.15); g.add(bx);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.58), basic(col(c))); face.position.set(0, 2.2, 0.38); g.add(face); SOFTS.push({ face, glow: glowSprite(G, x + Math.sin(ry) * 0.5, 2.2, z + Math.cos(ry) * 0.5, 2.4, c, 0.4) });
    box(g, stdM('#3a3020', { roughness: 1 }), -0.12, 0.12, 0, 0.1, 0.2, 0.36); }
  { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 12, 48), basic(col('#fffaf0'))); ring.position.set(x0 - 1.7, 1.75, -1.3); ring.rotation.y = 0.35; G.add(ring); rod(G, metalM, V3(x0 - 1.7, 0, -1.3), V3(x0 - 1.7, 1.33, -1.3), 0.02, 6); glowSprite(G, x0 - 1.7, 1.75, -1.3, 1.6, '#fff4e0', 0.25); }
  // cables por el piso (curvas), maletas de vuelo PRO, cajas de lentes, el carrito de luces
  const cm = stdM('#050506', { roughness: 0.6 });
  for (let k = 0; k < 5; k++) { const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(V3(x0 - 3 + 6 * u, 0.015, -1.5 + k * 0.55 + 0.25 * Math.sin(u * 7 + k))); } const tb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.012, 6), cm); G.add(tb); }
  for (const [x, z, w, h, lab] of [[x0 + 2.9, -1.6, 0.9, 0.55, 'PRO'], [x0 + 3.3, -1.0, 0.6, 0.4, 'LENS'], [x0 - 3.4, -0.4, 0.8, 0.5, 'PRO']]) { box(G, stdM('#1a1c22', { metalness: 0.5, roughness: 0.4 }), x - w / 2, x + w / 2, 0, h, z - 0.25, z + 0.25); for (const e of [-1, 1]) box(G, stdM('#a8a8b0', { metalness: 0.9, roughness: 0.2 }), x + e * w / 2 - 0.03, x + e * w / 2 + 0.03, 0, h, z - 0.26, z + 0.26); plane(G, labelTex([{ t: lab, size: 90, y: 66, c: '#FFE600' }], 256, 128, {}), 0.3, 0.15, x, h * 0.55, z + 0.255, 0, true); }
  // conos de luz desde arriba
  for (const c of ['#00E5FF', '#EC1D16', '#fff4d8']) ST_BEAMS2.push(beam(G, c));
}
const stdKey = new THREE.SpotLight(col('#fff4e8'), 0, 16, 0.4, 0.5, 1.2); stdKey.position.set(STUDIO_X + 1, 6, 5); stdKey.target.position.set(HX_ST, 0.9, ST_Z); STUDIO_G.add(stdKey, stdKey.target);
const stdCyan = plight(STUDIO_G, '#00E5FF', 0, 10, STUDIO_X - 2.3, 2.2, 1.3), stdRed = plight(STUDIO_G, '#EC1D16', 0, 10, STUDIO_X + 2.6, 2.2, 1.0), stdBack = plight(STUDIO_G, '#00E5FF', 0, 12, STUDIO_X, 3, -3), stdRing = plight(STUDIO_G, '#fff4e0', 0, 5, STUDIO_X - 1.7, 1.75, -1.0);

// ================================================================== EL TALLER HUMILDE (clímax y cierre): garaje de ladrillo, UNA sola bombilla que parpadea, mesa hecha con una puerta
// sobre dos caballetes, el celular barato sobre una pila de libros, cajas PRESTADO, tablero de herramientas, bolas de papel (los errores), el logo de su obra que crece en la pared
const SHOP_G = new THREE.Group(); scene.add(SHOP_G);
const HX_SH = SHOP_X - 0.6, SH_Z = 0.1, HX_F = SHOP_X + 0.4, HZ_F = 0.95, SH_BACK = -2.6;
const BULB_W = V3(SHOP_X - 0.1, 2.35, -0.2);
const PHONE_W = V3(SHOP_X + 0.55, 1.2, 0.1);                          // el celular barato en su trípode de libros (mira hacia el héroe)
const LOGO_P = V3(SHOP_X + 0.4, 2.4, SH_BACK + 0.06);
const GCAM_P = V3(SHOP_X - 0.5, 1.3, -0.95);                           // la cámara dorada del cierre
let SHOP_BULB = null, PHONE_C = null, LOGO_G = null, GOLD_CAM = null; const PAPERS = [], DELIV = [], G_TRIPOD = [];
{
  const G = SHOP_G, x0 = SHOP_X;
  const conc = flatTex((g, w, h) => { g.fillStyle = '#4a4a4c'; g.fillRect(0, 0, w, h); const r = mulberry32(21); for (let k = 0; k < 2400; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '20,20,22' : '120,118,112'},${0.08 + r() * 0.2})`; g.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 4); } g.strokeStyle = 'rgba(10,10,12,0.5)'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let i = 0; i < 8; i++) { x += (r() - 0.5) * 80; y += (r() - 0.5) * 80; g.lineTo(x, y); } g.stroke(); } }, 512, 512);
  conc.wrapS = conc.wrapT = THREE.RepeatWrapping; conc.repeat.set(5, 4);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), stdM('#ffffff', { map: conc, roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.position.set(x0, 0, -0.5); G.add(fl);
  // muros de ladrillo (fondo e izquierdo), lámina corrugada a la derecha
  const brick = flatTex((g, w, h) => { g.fillStyle = '#3a2a24'; g.fillRect(0, 0, w, h); const r = mulberry32(8); for (let row = 0; row < 16; row++) for (let i = -1; i < 9; i++) { const x = i * 64 + (row % 2) * 32 + 3, y = row * 32 + 3; g.fillStyle = `rgb(${110 + r() * 40},${50 + r() * 20},${36 + r() * 14})`; g.fillRect(x, y, 58, 26); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x, y + 20, 58, 6); } }, 512, 512);
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(4, 2);
  box(G, stdM('#ffffff', { map: brick, roughness: 0.95 }), x0 - 5, x0 + 5, 0, 4.2, SH_BACK - 0.2, SH_BACK);
  { const b2 = brick.clone(); b2.needsUpdate = true; b2.repeat.set(3, 2); box(G, stdM('#ffffff', { map: b2, roughness: 0.95 }), x0 - 3.6, x0 - 3.4, 0, 4.2, SH_BACK, 3); }
  { const cor = flatTex((g, w, h) => { for (let x = 0; x < w; x++) { const s = 0.5 + 0.5 * Math.sin(x / w * Math.PI * 40); const c = Math.round(70 + 70 * s); g.fillStyle = `rgb(${c},${c + 6},${c + 10})`; g.fillRect(x, 0, 1, h); } const r = mulberry32(3); for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(120,60,20,${0.1 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 40, 6 + r() * 30, 0, 0, 7); g.fill(); } }, 512, 256);
    box(G, stdM('#ffffff', { map: cor, roughness: 0.6, metalness: 0.4 }), x0 + 3.4, x0 + 3.5, 0, 4.2, SH_BACK, 3); }
  box(G, stdM('#1a1614'), x0 - 5, x0 + 5, 4.2, 4.4, SH_BACK - 0.2, 3);
  for (let k = 0; k < 4; k++) box(G, darkWood, x0 - 3.4, x0 + 3.4, 4.0, 4.2, -2 + k * 1.3, -1.85 + k * 1.3);
  // LA BOMBILLA desnuda colgando de su cable (la única luz)
  { SHOP_BULB = new THREE.Group(); SHOP_BULB.position.copy(BULB_W); G.add(SHOP_BULB); const gl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 14), new THREE.MeshStandardMaterial({ color: col('#fff4d0'), emissive: col('#ffcf70'), emissiveIntensity: 2, transparent: true, opacity: 0.9 })); gl.scale.set(1, 1.25, 1); SHOP_BULB.add(gl);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 12), stdM('#8a7a50', { metalness: 0.9 })); base.position.y = 0.1; SHOP_BULB.add(base); rod(SHOP_BULB, stdM('#08080a'), V3(0, 0.13, 0), V3(0, 4.2 - BULB_W.y, 0), 0.006, 4);
    SHOP_BULB.userData = { gl, glow: glowSprite(G, BULB_W.x, BULB_W.y, BULB_W.z, 2.2, '#ffcf70', 0.6), halo: glowSprite(G, BULB_W.x, BULB_W.y, BULB_W.z, 0.6, '#fffaf0', 0.8) }; }
  // LA MESA: una puerta vieja sobre dos caballetes; el celular barato sobre una pila de libros con liga; una lata como micrófono
  { const x = x0 + 0.55, z = 0.1, wd = stdM('#6a4a32', { roughness: 0.8 });
    box(G, wd, x - 0.85, x + 0.85, 0.74, 0.78, z - 0.42, z + 0.42); box(G, stdM('#5a3a24'), x - 0.6, x - 0.45, 0.78, 0.785, z - 0.1, z + 0.1);
    for (const s of [-1, 1]) for (const e of [-1, 1]) rod(G, wd, V3(x + s * 0.65, 0.74, z), V3(x + s * 0.65 + e * 0.12, 0, z + e * 0.32), 0.022, 6);
    // la pila de libros
    [['#8a2a2a', 0.1], ['#2a4a6a', 0.08], ['#c8a040', 0.09], ['#3a5a3a', 0.07]].forEach(([c, h], k) => { const y0 = 0.78 + [0, 0.1, 0.18, 0.27][k]; box(G, stdM(c, { roughness: 0.8 }), x - 0.16 + k * 0.01, x + 0.14 - k * 0.012, y0, y0 + h, z - 0.11, z + 0.11); });
    // el celular barato (pantalla rajada con REC), parado de lado, mira hacia el héroe (-x)
    PHONE_C = new THREE.Group(); PHONE_C.position.copy(PHONE_W); PHONE_C.rotation.y = 1.2; G.add(PHONE_C);
    box(PHONE_C, stdM('#1a1a1e', { roughness: 0.5 }), -0.045, 0.045, -0.08, 0.08, -0.006, 0.006);
    { const [c, g] = canvas(128, 224); PHONE_C.userData.cv = { c, g, tex: cvTex(c), last: null }; const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.14), new THREE.MeshBasicMaterial({ map: PHONE_C.userData.cv.tex, toneMapped: false })); scr.position.z = 0.007; PHONE_C.add(scr); }
    rod(G, stdM('#EC1D16'), V3(PHONE_W.x - 0.03, PHONE_W.y - 0.06, PHONE_W.z - 0.05), V3(PHONE_W.x - 0.03, PHONE_W.y - 0.06, PHONE_W.z + 0.05), 0.012, 6);
    // la lata-micrófono con cinta, el foco de escritorio con pinza, cables pegados con cinta
    { const can = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 16), stdM('#b8b8c0', { metalness: 0.8, roughness: 0.3 })); can.position.set(x - 0.35, 0.84, z + 0.15); G.add(can); box(G, stdM('#c8b890'), x - 0.39, x - 0.31, 0.85, 0.87, z + 0.11, z + 0.19); rod(G, stdM('#08080a'), V3(x - 0.35, 0.78, z + 0.15), V3(x - 0.8, 0.78, z + 0.3), 0.006, 4); }
    // las hojas de guion tachadas sobre la mesa
    for (let k = 0; k < 4; k++) { const p = plane(G, flatTex((g, w, h) => { g.fillStyle = '#f2ece0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#08090D'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(14, 20 + i * 22); g.lineTo(w - 14 - (i * 23) % 50, 20 + i * 22); g.stroke(); } g.strokeStyle = '#EC1D16'; g.lineWidth = 6; g.beginPath(); g.moveTo(10, 40 + k * 30); g.lineTo(w - 10, 90 + k * 30); g.stroke(); }, 128, 180), 0.2, 0.28, x + 0.25 + k * 0.08, 0.782 + k * 0.001, z - 0.1 + k * 0.04, 0, false); p.rotation.x = -Math.PI / 2; p.rotation.z = 0.3 * (k - 1.5); } }
  // el tablero de herramientas, la repisa con frascos, cajas PRESTADO, el balde, la escalera, el ventilador viejo, la sábana como fondo
  { const pb = flatTex((g, w, h) => { g.fillStyle = '#8a6a4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2a1a'; for (let y = 10; y < h; y += 20) for (let x = 10; x < w; x += 20) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } g.strokeStyle = '#1a1a1e'; g.lineWidth = 8; g.beginPath(); g.moveTo(60, 40); g.lineTo(60, 160); g.stroke(); g.lineWidth = 14; g.beginPath(); g.moveTo(140, 50); g.lineTo(140, 120); g.stroke(); g.fillStyle = '#EC1D16'; g.fillRect(126, 120, 28, 50); g.strokeStyle = '#a8a8b0'; g.lineWidth = 6; g.beginPath(); g.arc(240, 80, 30, 0, 7); g.stroke(); g.beginPath(); g.moveTo(320, 30); g.lineTo(380, 150); g.stroke(); g.fillStyle = '#FFE600'; g.fillRect(420, 60, 50, 90); }, 512, 256);
    plane(G, pb, 2.0, 1.0, x0 - 2.2, 1.7, SH_BACK + 0.02, 0, false); }
  box(G, darkWood, x0 - 3.3, x0 - 1.4, 2.6, 2.64, SH_BACK + 0.02, SH_BACK + 0.3);
  for (let k = 0; k < 6; k++) { const j = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16 + (k % 3) * 0.04, 12), stdM(['#8a5a2a', '#2a5a4a', '#c8c0a0'][k % 3], { roughness: 0.4, transparent: true, opacity: 0.85 })); j.position.set(x0 - 3.15 + k * 0.32, 2.72 + (k % 3) * 0.02, SH_BACK + 0.16); G.add(j); }
  for (const [x, z, w, h, d, ry, lab] of [[x0 - 2.6, -1.6, 0.7, 0.5, 0.5, 0.2, 'PRESTADO'], [x0 - 2.55, -1.55, 0.55, 0.4, 0.42, -0.1, ''], [x0 + 2.4, -1.8, 0.8, 0.6, 0.55, -0.3, 'FRÁGIL'], [x0 + 2.75, -0.6, 0.5, 0.35, 0.4, 0.4, 'CABLES']]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g); const y0 = lab ? 0 : 0.5;
    box(g, stdM('#a07a4a', { roughness: 0.95 }), -w / 2, w / 2, y0, y0 + h, -d / 2, d / 2); box(g, stdM('#c8a878'), -w / 2, w / 2, y0 + h / 2 - 0.02, y0 + h / 2 + 0.02, -d / 2 - 0.002, d / 2 + 0.002);
    if (lab) plane(g, labelTex([{ t: lab, size: 70, y: 66, c: '#08090D' }], 512, 128, {}), w * 0.85, w * 0.21, 0, y0 + h * 0.7, d / 2 + 0.003, 0, false); }
  { const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.36, 18, 1, true), stdM('#4a5a6a', { metalness: 0.6, side: THREE.DoubleSide })); bk.position.set(x0 + 2.6, 0.18, 0.4); G.add(bk); }
  { const x = x0 + 3.05; for (const s of [-0.22, 0.22]) rod(G, stdM('#8a8a90', { metalness: 0.6 }), V3(x, 0, -1.9 + s), V3(x - 0.3, 2.8, -1.9 + s), 0.02, 6); for (let k = 1; k < 9; k++) rod(G, stdM('#8a8a90', { metalness: 0.6 }), V3(x - 0.3 * k / 9 * 1.0, 2.8 * k / 9, -2.12), V3(x - 0.3 * k / 9, 2.8 * k / 9, -1.68), 0.012, 4); }
  // las BOLAS DE PAPEL (los mil errores): en el piso y en el bote que se desborda
  { const pm = stdM('#efe8da', { roughness: 1, flatShading: true }); const r = mulberry32(17);
    for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05 + r() * 0.03, 1), pm); const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) * (0.8 + r() * 0.4), P.getY(i) * (0.8 + r() * 0.4), P.getZ(i) * (0.8 + r() * 0.4)); m.geometry.computeVertexNormals();
      let x = x0 - 1.8 + r() * 4.2, z = -1.4 + r() * 2.4; if (Math.abs(x - HX_SH) < 0.45 && Math.abs(z - SH_Z) < 0.4) x += 0.9; if (Math.abs(x - HX_F) < 0.5 && Math.abs(z - HZ_F) < 0.45) x -= 1.1; if (x > x0 - 0.3 && x < x0 + 1.45 && z > -0.35 && z < 0.55) z = 0.75 + r() * 0.3; m.position.set(x, 0.05, z); G.add(m); PAPERS.push({ m, x, z, k }); }
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.45, 18, 1, true), stdM('#2a2a30', { side: THREE.DoubleSide, metalness: 0.5 })); bin.position.set(x0 + 1.9, 0.225, 0.95); G.add(bin); for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 1), pm); m.position.set(x0 + 1.9 + 0.1 * Math.cos(k * 1.1), 0.47 + 0.04 * (k % 2), 0.95 + 0.1 * Math.sin(k * 1.1)); G.add(m); } }
  // EL LOGO DE SU OBRA en la pared (aro de neón + botón de play + HAMBRE): crece de pequeño a gigante
  { LOGO_G = new THREE.Group(); LOGO_G.position.copy(LOGO_P); G.add(LOGO_G);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 10, 48), neonM('#00E5FF')); LOGO_G.add(ring); const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.018, 8, 48), neonM('#FFE600')); LOGO_G.add(ring2);
    const tri = new THREE.Shape(); tri.moveTo(-0.16, 0.24); tri.lineTo(0.28, 0); tri.lineTo(-0.16, -0.24); tri.lineTo(-0.16, 0.24); const tm = new THREE.Mesh(new THREE.ShapeGeometry(tri), neonM('#FFE600')); tm.position.z = 0.01; LOGO_G.add(tm);
    const word = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.32), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'HAMBRE', size: 190, y: 130, c: '#fffdf4', shadow: '#FFE600', blur: 30, stroke: '#FFE600', lw: 8 }], 1024, 256, { bg: 'rgba(0,0,0,0)' }), transparent: true, toneMapped: false, depthWrite: false })); word.position.set(0, -0.82, 0.01); LOGO_G.add(word);
    LOGO_G.userData = { word, glow: glowSprite(G, LOGO_P.x, LOGO_P.y, LOGO_P.z + 0.15, 2.4, '#00E5FF', 0.5), glow2: glowSprite(G, LOGO_P.x, LOGO_P.y, LOGO_P.z + 0.2, 1.6, '#FFE600', 0.4) }; }
  // LA CÁMARA DORADA DEL CIERRE (el equipo pro ganado) sobre trípode dorado
  { GOLD_CAM = new THREE.Group(); GOLD_CAM.position.copy(GCAM_P); GOLD_CAM.rotation.y = Math.PI - 0.5; G.add(GOLD_CAM); const gm = stdM('#FFB703', { metalness: 0.9, roughness: 0.22, emissive: col('#6a4a00'), emissiveIntensity: 0.5 }), dk = stdM('#2a2010', { metalness: 0.7, roughness: 0.3 });
    box(GOLD_CAM, gm, -0.28, 0.28, -0.17, 0.17, -0.17, 0.17); const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.32, 28), gm); ln.rotation.z = Math.PI / 2; ln.position.set(-0.44, 0, 0); GOLD_CAM.add(ln);
    const gl = new THREE.Mesh(new THREE.CircleGeometry(0.1, 28), new THREE.MeshStandardMaterial({ color: col('#1a1004'), metalness: 1, roughness: 0.05, emissive: col('#FFE600'), emissiveIntensity: 0.3 })); gl.rotation.y = -Math.PI / 2; gl.position.set(-0.605, 0, 0); GOLD_CAM.add(gl);
    box(GOLD_CAM, dk, -0.2, 0.08, 0.17, 0.22, -0.03, 0.03); for (const s of [-1, 1]) { const mg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 24), gm); mg.rotation.x = Math.PI / 2; mg.position.set(s * 0.13, 0.33, 0); GOLD_CAM.add(mg); }
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; G_TRIPOD.push(rod(G, gm, V3(GCAM_P.x, GCAM_P.y - 0.2, GCAM_P.z), V3(GCAM_P.x + Math.cos(a) * 0.38, 0, GCAM_P.z + Math.sin(a) * 0.38), 0.018, 8)); }
    GOLD_CAM.userData = { glow: glowSprite(G, GCAM_P.x, GCAM_P.y, GCAM_P.z + 0.2, 2.2, '#FFB703', 0.5), legs: [] }; }
  // la tabla de 10 entregas en la pared (se marcan en el cierre)
  for (const c of ['#ffcf70', '#FFE600']) SH_BEAMS.push(beam(G, c));
}
const shBulb = plight(SHOP_G, '#ffcf70', 0, 7, BULB_W.x, BULB_W.y - 0.1, BULB_W.z), shFill = plight(SHOP_G, '#00E5FF', 0, 10, SHOP_X - 2, 2.5, 2), shLogo = plight(SHOP_G, '#FFE600', 0, 6, LOGO_P.x, LOGO_P.y, LOGO_P.z + 0.8), shGold = plight(SHOP_G, '#FFB703', 0, 4, GCAM_P.x, GCAM_P.y + 0.3, GCAM_P.z + 0.6), shRed = plight(SHOP_G, '#EC1D16', 0, 9, SHOP_X + 2.5, 2.5, 1.5);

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

const T = { END: 73.7, CARDS: 10.76, FLIP1: 26.98, DROP: 37.98, FLIP2: 50.24, HANDS: 60.6, FINAL: 66.2 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['studio', 0], ['cards', 'CARDS'], ['flip1', 'FLIP1'], ['shop', 'DROP'], ['flip2', 'FLIP2'], ['hands', 'HANDS'], ['final', 'FINAL']];
function setAt(t) { let s = 'studio'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { cards: 1, flip1: 1, flip2: 1, hands: 1 };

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
  // T7 E02: la claqueta en alto, el chasquido de la claqueta, presumir en el estudio, teclear/crear apasionado, hablarle al celular, lanzar la bola de papel
  clapUp: { lean: -4, head: -14, ua_l: -24, fa_l: 40, ua_r: 150, fa_r: 30, th_l: -10, sh_l: 0, th_r: 12, sh_r: 0 },
  clapOut: { lean: 6, head: -4, ua_l: 20, fa_l: 60, ua_r: 84, fa_r: 20, th_l: -12, sh_l: 0, th_r: 14, sh_r: -4 },
  clapShow: { lean: -6, head: -10, ua_l: -30, fa_l: 110, ua_r: 64, fa_r: 70, th_l: -8, sh_l: 0, th_r: 10, sh_r: 0 },
  create: { lean: 18, head: 12, ua_l: 46, fa_l: 60, ua_r: 54, fa_r: 50, th_l: -14, sh_l: 0, th_r: 18, sh_r: -6 },
  create2: { lean: 14, head: 6, ua_l: 70, fa_l: 40, ua_r: 40, fa_r: 80, th_l: -14, sh_l: 0, th_r: 18, sh_r: -6 },
  talkCam: { lean: 4, head: -6, ua_l: 30, fa_l: 80, ua_r: 74, fa_r: 30, th_l: -12, sh_l: 0, th_r: 14, sh_r: -4 },
  throwBall: { lean: 10, head: 4, ua_l: 20, fa_l: 40, ua_r: 130, fa_r: 40, th_l: -14, sh_l: 0, th_r: 16, sh_r: -6 },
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
// ------------------------------------------------------------------ coreografía del héroe (T7 E02): en el estudio de lujo posa con la claqueta vacía (la alza, la chasquea en «¡claro!», señala la cámara de cine
// y el escritorio de revista, pose de diva en «¿verdad, director?»); en el taller humilde crea apasionado frente al celular barato (le habla, teclea, lanza la bola de papel de los mil errores, el puño en
// «¡HAMBRE!» y el silencio); en el cierre, junto a la cámara dorada ganada: de pie, señala «¡arráncalo hoy!» y alza el puño
function buildPlans() {}
// brillo dorado (kintsugi): desde el drop en el taller; a tope en «hambre» y en el silencio; el cierre
function kin(t) {
  if (t >= T.DROP && t < T.FLIP2) return 0.45 * smooth(prog(t, T.DROP, T.DROP + 0.3)) + 0.55 * smooth(prog(t, EV.herramienta, EV.hambre + 0.1));
  if (t >= T.FINAL) return 0.75 + 0.25 * smooth(prog(t, EV.sigueme - 0.2, EV.sigueme + 0.4));
  return 0;
}
const crackAt = (t) => (t >= T.DROP && t < T.FLIP2 ? smooth(prog(t, T.DROP, T.DROP + 0.5)) : t >= T.FINAL ? 1 : 0);
const ACT0 = () => ({ carry: 0, carryUp: 0, fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0, grey: 0, db: 0, phone: 0 });
// una secuencia de poses: [[t0, pose, fs], ...] con fundidos cortos
function seqPose(t, L, f = 0.22) {
  let p = breathe(PS[L[0][1]], t, 0.4), fs = L[0][2] || 1;
  for (let k = 1; k < L.length; k++) { const [t0, n, s] = L[k]; if (t < t0 - f) break; p = mix(p, breathe(PS[n], t, 0.4), smooth(prog(t, t0 - f, t0))); if (t >= t0 - f * 0.5 && s) fs = s; }
  return { p, fs };
}
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'studio') {
    // el «director» con la claqueta vacía
    x = HX_ST; z = ST_Z;
    const q = seqPose(t, [[0, 'clapUp', 1], [1.55, 'clapShow', 1], [EV.claro - 0.35, 'clapOut', 1], [EV.claro + 0.5, 'clapShow', 1], [EV.camara - 0.2, 'point', 1], [EV.laptop - 0.15, 'point', -1], [EV.verdad - 0.25, 'clapShow', 1]]);
    p = q.p; r.fs = q.fs; p.head += 5 * Math.sin(t * 1.9);
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.13, 0.13); r.phone = 2;
    r.mood = t >= EV.verdad - 0.1 ? 'smug' : t >= EV.claro - 0.1 && t < EV.claro + 0.6 ? 'excited' : 'smug';
  } else if (set === 'shop') {
    // el taller: crea frente al celular barato
    x = HX_SH; z = SH_Z;
    const q = seqPose(t, [[T.DROP, 'create', 1], [EV.mejores - 0.2, 'talkCam', 1], [EV.mala - 0.3, 'create2', 1], [EV.ruido - 0.15, 'talkCam', 1], [EV.mil - 0.35, 'throwBall', 1], [EV.mil, 'throwF', 1], [EV.mil + 0.45, 'create', 1],
      [EV.herramienta, 'create2', 1], [EV.maestro, 'create', 1], [EV.es_h, 'fistUp', 1]], 0.18);
    p = q.p; r.fs = q.fs;
    // al crear: las manos se mueven rápido (teclear/armar)
    const busy = (t < EV.mejores - 0.2 || (t >= EV.mala - 0.3 && t < EV.ruido - 0.15) || (t >= EV.mil + 0.45 && t < EV.es_h - 0.2)) ? 1 : 0;
    if (busy) { p.fa_l += 12 * Math.sin(t * 17); p.fa_r += 12 * Math.sin(t * 15 + 1); p.head += 4 * Math.sin(t * 5); }
    if (t >= EV.sil[0]) { p.head -= 4 * smooth(prog(t, EV.sil[0], EV.sil[1])); }
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.13, 0.13);
    r.mood = t >= EV.es_h - 0.1 ? 'fierce' : busy ? 'focus' : 'excited';
  } else if (set === 'final') {
    x = HX_F; z = HZ_F;
    const q = seqPose(t, [[T.FINAL, 'heroStand', 1], [EV.arrancalo - 0.25, 'point', 1], [EV.guarda - 0.1, 'heroStand', 1], [EV.sigueme - 0.2, 'fistUp', 1]]);
    p = q.p; r.fs = q.fs;
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.12, 0.12);
    r.mood = t >= EV.arrancalo - 0.2 && t < EV.guarda ? 'shout' : t >= EV.sigueme - 0.1 ? 'fierce' : 'proud';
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
  if (on === 2) return clapper2D(J, ppm, t);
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

// la claqueta vacía en la mano derecha: tablilla negra (ESCENA: — / TOMA: 0) y el palo a rayas que se abre y CHASQUEA en «¡claro!»
function clapper2D(J, ppm, t) {
  const [x, y] = J.ha_r, w = 0.24 * ppm, h = 0.17 * ppm, f = J.f || 1;
  const C0 = EV.claro, open = t < C0 - 0.35 ? 0.45 : t < C0 ? 0.45 + 0.35 * smooth(prog(t, C0 - 0.35, C0 - 0.08)) - 0.8 * smooth(prog(t, C0 - 0.08, C0)) : 0.03 + 0.35 * smooth(prog(t, C0 + 0.6, C0 + 1.0));
  ctx.save(); ctx.translate(x + f * w * 0.35, y - h * 0.25); ctx.rotate(-0.12 * f);
  const lw = Math.max(3, 0.01 * ppm);
  ctx.fillStyle = '#111216'; ctx.strokeStyle = '#07070B'; ctx.lineWidth = lw; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = '#F5F0E8'; ctx.font = `900 ${Math.round(h * 0.2)}px ${W_FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('ESCENA: —', -w * 0.42, -h * 0.12); ctx.fillText('TOMA: 0', -w * 0.42, h * 0.22);
  ctx.strokeStyle = 'rgba(245,240,232,0.6)'; ctx.lineWidth = Math.max(1.5, 0.004 * ppm); ctx.beginPath(); ctx.moveTo(-w / 2, h * 0.05); ctx.lineTo(w / 2, h * 0.05); ctx.stroke();
  const stripes = (yy) => { ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, yy, w, h * 0.22); ctx.clip(); ctx.fillStyle = '#F5F0E8'; ctx.fillRect(-w / 2, yy, w, h * 0.22); ctx.fillStyle = '#111216'; for (let k = -2; k < 8; k++) { ctx.beginPath(); ctx.moveTo(-w / 2 + k * w / 6, yy + h * 0.22); ctx.lineTo(-w / 2 + k * w / 6 + w / 12, yy); ctx.lineTo(-w / 2 + k * w / 6 + w / 6, yy); ctx.lineTo(-w / 2 + k * w / 6 + w / 12, yy + h * 0.22); ctx.fill(); } ctx.restore(); ctx.strokeStyle = '#07070B'; ctx.lineWidth = lw; ctx.strokeRect(-w / 2, yy, w, h * 0.22); };
  stripes(-h / 2 - h * 0.22);
  ctx.save(); ctx.translate(-w / 2, -h / 2 - h * 0.22); ctx.rotate(-open); ctx.translate(w / 2, h / 2 + h * 0.22); stripes(-h / 2 - h * 0.46); ctx.restore();
  ctx.restore();
}
// ------------------------------------------------------------------ la pantalla del celular barato: REC parpadeante, el contador y la silueta del creador
function drawPhoneScreen(t) {
  const C = PHONE_C.userData.cv, fr = Math.floor(t * 12); if (C.last === fr) return; C.last = fr;
  const g = C.g, w = 128, h = 224;
  g.fillStyle = '#0a1418'; g.fillRect(0, 0, w, h);
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a2a1a'); gr.addColorStop(1, '#120c08'); g.fillStyle = gr; g.fillRect(4, 22, w - 8, h - 50);
  // la silueta del creador en la pantalla (tinta crema)
  g.strokeStyle = '#F5F0E8'; g.lineWidth = 5; g.lineCap = 'round'; const bob = 3 * Math.sin(t * 6);
  g.beginPath(); g.arc(w / 2, 82 + bob, 16, 0, 7); g.stroke(); g.beginPath(); g.moveTo(w / 2, 98 + bob); g.lineTo(w / 2, 150); g.moveTo(w / 2, 112 + bob); g.lineTo(w / 2 - 26, 128 + 8 * Math.sin(t * 9)); g.moveTo(w / 2, 112 + bob); g.lineTo(w / 2 + 28, 100 + 10 * Math.sin(t * 7)); g.moveTo(w / 2, 150); g.lineTo(w / 2 - 16, 190); g.moveTo(w / 2, 150); g.lineTo(w / 2 + 16, 190); g.stroke();
  // rajadura de la pantalla
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(w, 40); g.lineTo(80, 70); g.lineTo(96, 110); g.lineTo(60, 150); g.moveTo(80, 70); g.lineTo(40, 60); g.stroke();
  if (fr % 12 < 8) { g.fillStyle = '#EC1D16'; g.beginPath(); g.arc(16, 12, 6, 0, 7); g.fill(); }
  g.fillStyle = '#F5F0E8'; g.font = 'bold 15px monospace'; g.fillText('REC', 26, 17);
  const s = Math.max(0, t - T.DROP); g.fillText('00:' + String(Math.floor(s)).padStart(2, '0'), 72, 17);
  g.fillStyle = '#FFE600'; g.fillRect(4, h - 22, (w - 8) * clamp(s / 12), 6);
  C.tex.needsUpdate = true;
}
// ------------------------------------------------------------------ el mundo de cada decorado
const SHOP_SETS = { shop: 1, final: 1 };
const FLICK = (t) => {
  // la bombilla parpadea: chispazos en «mala luz»; en el silencio se apaga
  if (t >= EV.sil[0] && t < T.FLIP2) return 0.05 * (1 - smooth(prog(t, EV.sil[0], EV.sil[0] + 0.15)));
  const bad = win(t, EV.mala - 0.1, EV.luz + 0.7, 0.1);
  const n = Math.sin(t * 23) * Math.sin(t * 7.3 + 1) > 0.55 ? 0.35 : 1;
  const hard = bad > 0 && (Math.floor(t * 18) % 3 === 0) ? 0.08 : 1;
  return (t < T.DROP + 0.25 ? smooth(prog(t, T.DROP - 0.02, T.DROP + 0.08)) * (Math.floor(t * 30) % 2 ? 1 : 0.3) : 1) * (bad > 0 ? hard : n);
};
const LOGO_S = (t, set) => (set === 'final' ? 0.85 : 0.25 + 0.15 * smooth(prog(t, T.DROP + 0.5, EV.mil)) + 1.1 * easeOut(prog(t, EV.herramienta, EV.hambre)));
const PAPER_T = (k) => EV.mil - 0.15 + 0.045 * k;
function updateWorld(t, set) {
  const st = set === 'studio', sh = !!SHOP_SETS[set];
  STUDIO_G.visible = st; SHOP_G.visible = sh;
  if (st) {
    // las luces del estudio se encienden en cadena al arrancar
    SOFTS.forEach((s, k) => { const on = smooth(prog(t, 0.08 + 0.18 * k, 0.14 + 0.18 * k)) * (t < 0.7 && Math.floor(t * 30 + k) % 3 === 0 ? 0.4 : 1); s.face.material.color.set(k === 1 ? '#EC1D16' : '#00E5FF').multiplyScalar(0.15 + 0.85 * on); s.glow.material.opacity = 0.42 * on; });
    CAM_TALLY.material.color.set(Math.floor(t * 2) % 2 ? '#EC1D16' : '#4a0806'); CAM_TALLY.userData.glow.position.copy(CINE_CAM.localToWorld(CAM_TALLY.position.clone())); CAM_TALLY.userData.glow.material.opacity = Math.floor(t * 2) % 2 ? 0.8 : 0.1;
    CAM_LENS.material.emissiveIntensity = 0.25 + 0.6 * win(t, EV.camara - 0.3, EV.laptop, 0.2);
    CINE_CAM.rotation.y = 0.35 + 0.03 * Math.sin(t * 0.7);
    const hf = V3(HX_ST, 0, ST_Z);
    aimBeam(ST_BEAMS2[0], V3(STUDIO_X - 2.0, 5.5, 2.0), hf.clone().add(V3(-0.2, 0, 0.1)), 0.9, 0.11 * smooth(prog(t, 0.1, 0.4)));
    aimBeam(ST_BEAMS2[1], V3(STUDIO_X + 2.6, 5.5, 1.5), hf.clone().add(V3(0.2, 0, 0)), 0.9, 0.11 * smooth(prog(t, 0.3, 0.6)));
    aimBeam(ST_BEAMS2[2], V3(STUDIO_X, 6.0, 0.5), hf, 0.7, 0.1 + 0.08 * pulseOn(t, EV.verdad, 0.6));
  }
  if (sh) {
    const fl = set === 'final' ? 1 : FLICK(t), bu = SHOP_BULB.userData;
    SHOP_BULB.rotation.z = (set === 'shop' ? 0.12 * Math.exp(-Math.max(0, t - T.DROP) * 0.6) * Math.sin((t - T.DROP) * 3.1) : 0) + 0.02 * Math.sin(t * 1.3);
    bu.gl.material.emissiveIntensity = 0.2 + 2.2 * fl; bu.glow.material.opacity = 0.6 * fl; bu.halo.material.opacity = 0.85 * fl;
    const bp = SHOP_BULB.localToWorld(V3(0, -0.02, 0)); bu.glow.position.copy(bp); bu.halo.position.copy(bp);
    aimBeam(SH_BEAMS[0], bp, V3(HX_SH + 0.35, 0, SH_Z + 0.1), 1.2, 0.13 * fl);
    aimBeam(SH_BEAMS[1], V3(0, 6, 0), V3(0, 0, 0), 0.5, 0);
    // el celular graba
    PHONE_C.visible = true; drawPhoneScreen(t);
    // el logo de su obra crece en la pared y late; HAMBRE se enciende con la palabra
    const ls = LOGO_S(t, set), lu = LOGO_G.userData, hon = set === 'final' ? 1 : smooth(prog(t, EV.hambre - 0.05, EV.hambre + 0.05)), silD = set === 'shop' ? 1 - 0.7 * smooth(prog(t, EV.sil[0], EV.sil[0] + 0.3)) : 1;
    LOGO_G.scale.setScalar(ls * (1 + 0.04 * pulseOn(t, EV.hambre, 0.3))); LOGO_G.position.y = set === 'final' ? 2.8 : LOGO_P.y; LOGO_G.rotation.z = 0.02 * Math.sin(t * 0.8);
    lu.word.material.opacity = hon * silD; lu.word.material.transparent = true;
    LOGO_G.children.forEach((m) => { if (m !== lu.word) { m.material.transparent = true; m.material.opacity = (0.45 + 0.55 * smooth(prog(t, EV.herramienta - 0.3, EV.herramienta + 0.3)) + (set === 'final' ? 1 : 0)) * silD; } });
    lu.glow.scale.setScalar(2.4 * ls); lu.glow.material.opacity = (0.3 + 0.4 * hon) * silD; lu.glow2.scale.setScalar(1.6 * ls); lu.glow2.material.opacity = (0.2 + 0.5 * hon) * silD;
    // las bolas de papel (los mil errores) llueven del techo
    PAPERS.forEach((q) => { const t0 = PAPER_T(q.k); if (set === 'final') { q.m.position.y = 0.05; q.m.visible = true; return; } const u = clamp((t - t0) / 0.5); q.m.visible = true; q.m.position.y = t < t0 ? 0.05 + (t < EV.mil - 0.2 ? 0 : 0) : 0.05; if (t >= EV.mil - 0.2 && t < t0 + 0.5) { q.m.position.y = 0.05 + 3.6 * (1 - u * u); q.m.rotation.set(t * 5 + q.k, t * 3, 0); } if (t < EV.mil - 0.2) q.m.visible = q.k % 3 === 0; });
    // la cámara dorada ganada y la tabla de 10 entregas: solo en el cierre
    GOLD_CAM.visible = set === 'final'; GOLD_CAM.userData.glow.material.opacity = set === 'final' ? 0.45 + 0.15 * Math.sin(t * 2.5) + 0.4 * pulseOn(t, EV.sigueme, 0.6) : 0;
    G_TRIPOD.forEach((m) => { m.visible = set === 'final'; });
  }
}
// ------------------------------------------------------------------ nada pegado a las manos fuera de la claqueta
function postActor(t, set, A, J) {}
function drawMockers() { for (const k of [1, 2, 3, 4]) PL[k].m.visible = false; if (typeof PLW !== "undefined") PLW.m.visible = false; return []; }
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim cian/rojo en el estudio, cálido de la bombilla en el taller, oro en el cierre
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#07070B' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'studio' ? rimC('rgba(0,229,255,1)', 1, -1.6) : set === 'shop' ? rimC(t >= EV.sil[0] ? 'rgba(255,183,3,0.8)' : 'rgba(255,207,112,1)', 1, 1.6) : rimC('rgba(255,183,3,1)', 1, 1.6);
  const fc = face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) });
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,200,60,${0.15 + 0.45 * g})` : 'rgba(0,229,255,0.12)', rim, face: fc };
}
// ------------------------------------------------------------------ cielo: interiores (el estudio cian oscuro, el taller pardo)
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const stops = set === 'studio' ? [[0, '#020608'], [1, '#06121a']] : [[0, '#050302'], [1, '#120c08']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; }); MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; de perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: el objetivo de la cámara de cine,
// la pantalla del celular barato, la cara en el silencio; en el póster: la mano que agarra el equipo básico)
const SHOTS = [
  [0, 'aWide'], [2.0, 'aHero'], [3.85, 'aClap'], [5.5, 'aLens'], [6.85, 'aDesk'], [8.85, 'aDirector'],
  [T.DROP, 'wDrop'], [39.45, 'wPhone'], [41.55, 'wLamp'], [43.0, 'wTalk'], [44.4, 'wPapers'], [46.2, 'wLogo'], [48.85, 'wSilence'],
  [T.FINAL, 'fGold'], [68.6, 'fWide'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b);
  switch (sh.key) {
    case 'aWide': return { tx: STUDIO_X + 0.25, ty: 1.6, tz: -0.6, d: lerp(8.2, 7.3, u(0, 2.0)), yaw: 0.08, el: 0.06 };
    case 'aHero': return { tx: HX_ST + 0.15, ty: 0.75, tz: ST_Z, d: lerp(3.8, 3.5, u(2.0, 3.85)), yaw: -0.15, el: 0.03 };
    case 'aClap': return { tx: HX_ST + 0.3, ty: 0.85, tz: ST_Z, d: lerp(3.2, 2.95, u(3.85, 5.5)), yaw: 0.22, el: 0.02 };
    case 'aLens': { const L = CINE_CAM.localToWorld(V3(-0.93, 0, 0)); return { tx: L.x, ty: L.y, tz: L.z, d: lerp(1.3, 1.0, u(5.5, 6.85)), yaw: -0.75, el: 0.03 }; }
    case 'aDesk': return { tx: STUDIO_X - 2.6, ty: 1.1, tz: -2.0, d: lerp(2.9, 2.55, u(6.85, 8.85)), yaw: 0.25, el: 0.08 };
    case 'aDirector': return { tx: HX_ST - 0.35, ty: 0.85, tz: -0.2, d: lerp(3.9, 3.5, u(8.85, T.CARDS)), yaw: 0.12, el: 0.03 };
    case 'wDrop': return { tx: HX_SH + 0.7, ty: 1.55, tz: -0.5, d: lerp(5.8, 5.1, u(T.DROP, 39.45)), yaw: 0.18, el: 0.08 };
    case 'wPhone': return { tx: PHONE_W.x + 0.02, ty: PHONE_W.y + 0.02, tz: PHONE_W.z, d: lerp(0.66, 0.56, u(39.45, 41.55)), yaw: 0.75, el: 0.02 };
    case 'wLamp': return { tx: HX_SH + 0.25, ty: 1.85, tz: SH_Z, d: lerp(2.7, 2.4, u(41.55, 43.0)), yaw: 0.35, el: -0.16 };
    case 'wTalk': return { tx: HX_SH + 0.5, ty: 1.25, tz: SH_Z, d: lerp(3.0, 2.7, u(43.0, 44.4)), yaw: 0.5, el: 0.04 };
    case 'wPapers': return { tx: HX_SH + 0.65, ty: 1.6, tz: -0.3, d: lerp(4.7, 4.3, u(44.4, 46.2)), yaw: 0.1, el: 0.1 };
    case 'wLogo': { const e = easeInOut(u(46.2, 48.85)); return { tx: HX_SH + 0.7, ty: lerp(1.6, 2.0, e), tz: -0.8, d: lerp(4.4, 5.8, e), yaw: 0.06, el: -0.04 }; }
    case 'wSilence': return { tx: HX_SH + 0.08, ty: 1.62, tz: SH_Z, d: lerp(2.2, 1.85, u(48.85, T.FLIP2)), yaw: 0.32, el: 0.0 };
    case 'fGold': return { tx: HX_F - 0.5, ty: 0.85, tz: 0.0, d: lerp(5.2, 4.9, u(T.FINAL, 68.6)), yaw: 0.1, el: 0.05 };
    case 'fWide': { const e = easeOut(u(68.6, 70.1)), e2 = u(70.1, T.END); return { tx: HX_F - 0.5, ty: lerp(0.85, 1.45, e), tz: lerp(0.0, -0.2, e), d: lerp(4.9, 6.6, e) + 0.4 * e2, yaw: 0.1, el: 0.05 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) {
  return 0.025 * pulseOn(t, EV.claro, 0.3) + 0.012 * pulseOn(t, EV.verdad, 0.3) + 0.05 * pulseOn(t, T.DROP, 0.5) + 0.02 * pulseOn(t, EV.mala, 0.3) + 0.006 * win(t, EV.ruido, EV.fondo + 0.5, 0.1)
    + 0.02 * pulseOn(t, EV.mil, 0.35) + 0.045 * pulseOn(t, EV.hambre, 0.45) + 0.03 * pulseOn(t, EV.sigueme, 0.4) + 0.03 * pulseOn(t, EV.final, 0.4);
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
const ALL_L = () => [stdKey, stdCyan, stdRed, stdBack, stdRing, shBulb, shFill, shLogo, shGold, shRed];
function setLights(t, set, A) {
  heroL.position.copy(A.hip).add(V3(0.5, 0.7, 0.8));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  const g = kin(t);
  moonL.intensity = 0.1; moonL.color.set('#8ab4e8');
  keyL.intensity = 0.3; keyL.color.set('#e8f4ff'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set('#ffc860'); heroL.intensity = 0.3 + 2.4 * g;
  for (const L of ALL_L()) L.intensity = 0;
  renderer.toneMappingExposure = 1.3;
  if (set === 'studio') {
    const on = smooth(prog(t, 0.08, 0.5));
    stdKey.intensity = 22 * on; stdCyan.intensity = 7 * on; stdRed.intensity = 6 * smooth(prog(t, 0.26, 0.5)); stdBack.intensity = 5; stdRing.intensity = 3 * on;
    hemi.color.set('#1a4a5a'); hemi.groundColor.set('#05080c'); hemi.intensity = 0.45; keyL.intensity = 0.35;
    F('#06121a', 0.018); renderer.toneMappingExposure = 1.25;
  } else if (SHOP_SETS[set]) {
    const fl = set === 'final' ? 1 : FLICK(t), sil = set === 'shop' ? smooth(prog(t, EV.sil[0], EV.sil[0] + 0.2)) : 0;
    shBulb.position.copy(SHOP_BULB.localToWorld(V3(0, -0.1, 0))); shBulb.intensity = 9 * fl;
    shFill.intensity = (set === 'final' ? 2.5 : 1.3) * (1 - 0.8 * sil); shLogo.intensity = (set === 'final' ? 5 : 1 + 4 * smooth(prog(t, EV.herramienta, EV.hambre))) * (1 - 0.7 * sil);
    shGold.intensity = set === 'final' ? 5 + 4 * pulseOn(t, EV.sigueme, 0.6) : 0;
    hemi.color.set('#4a3020'); hemi.groundColor.set('#0a0604'); hemi.intensity = (0.12 + 0.3 * fl) * (1 - 0.6 * sil); keyL.intensity = 0.25 * (1 - 0.8 * sil); keyL.color.set('#ffe0b0');
    heroL.intensity += 1.0 * sil;
    F('#120c08', 0.03); renderer.toneMappingExposure = 1.3;
  }
}
// ------------------------------------------------------------------ partículas: polvo en los conos del estudio, polvo en el cono de la bombilla, chispas de la bombilla que falla, ascuas doradas del hambre y el cierre
function particles(t, set, A, J) {
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; }
  RAINL.visible = false; rainGeo.attributes.position.needsUpdate = true;
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const sh = !!SHOP_SETS[set];
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i], ph = (t * (0.3 + 0.2 * s.e) + s.a) % 1;
    if (set === 'studio' && i < 50) mistPts.set(i, STUDIO_X - 4 + s.b * 8, 0.05 + ph * 0.4, -2.4 + s.c * 4, [0.3, 0.7, 0.8], 0.18 * Math.sin(Math.PI * ph), 0.5 + 0.6 * ph);
    else if (sh && i < 30) mistPts.set(i, SHOP_X - 3 + s.b * 6, 0.05 + ph * 0.3, -2 + s.c * 3, [0.5, 0.4, 0.3], 0.14 * Math.sin(Math.PI * ph), 0.5 + 0.5 * ph);
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  const fl = set === 'shop' ? FLICK(t) : 1;
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null; const ph = (t * (0.02 + 0.02 * s.e) + s.a) % 1;
    if (set === 'studio') o = [STUDIO_X - 3 + s.b * 6, 0.3 + ph * 4, -2.2 + s.c * 3.6, i % 3 ? [0.75, 0.95, 1] : [1, 0.6, 0.6], 0.2 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    else if (sh) o = [HX_SH + 0.35 + (s.b - 0.5) * 2.4 * (1 - ph * 0.4), 0.2 + ph * 2.2, SH_Z + (s.c - 0.5) * 1.8, [1, 0.85, 0.55], 0.3 * fl * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const bursts = [], bp = SHOP_BULB.localToWorld(V3(0, 0, 0));
  if (set === 'shop') for (const q of [EV.mala, EV.luz, EV.mala + 0.45]) if (t >= q && t < q + 0.8) bursts.push([q, bp, 0.7, [1, 0.9, 0.5], [1, 1, 1]]);
  if (set === 'shop' && t >= T.DROP && t < T.DROP + 0.8) bursts.push([T.DROP, chest.clone(), 2.0, [1, 0.9, 0.0], [1, 0.72, 0.01]]);
  if (set === 'shop' && t >= EV.hambre && t < EV.hambre + 1.0) bursts.push([EV.hambre, chest.clone(), 2.6, [1, 0.9, 0.0], [1, 0.72, 0.01]]);
  if (set === 'final' && t >= EV.sigueme && t < EV.sigueme + 1.0) bursts.push([EV.sigueme, GCAM_P.clone(), 1.6, [1, 0.9, 0.0], [1, 1, 0.8]]);
  if (set === 'final' && t >= EV.final) bursts.push([EV.final, chest.clone(), 3.0, [1, 0.9, 0.0], [1, 0.12, 0.1]]);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.4 + s.c * 1.8;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > 0.01) o = [x, y, zz, i % 3 === 2 ? [1, 0.12, 0.1] : i % 2 ? b[3] : b[4], 1.3 * (1 - dt / (0.4 + 0.8 * s.d)), (b[2] < 1 ? 0.004 : 0.008) + 0.012 * s.e];
    } else if (i >= 300 && i < 420 && A.alpha > 0 && !FLAT[set]) {
      const g = kin(t); if (g > 0.02) {
        const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
        o = [chest.x + Math.cos(a2) * (0.1 + 0.4 * ph), chest.y - 0.3 + s.c * 0.7 + ph * 0.6, chest.z + 0.1 + Math.sin(a2) * 0.15, i % 3 ? [1, 0.85, 0.2] : [1, 0.72, 0.01], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
      }
    } else if (i >= 420 && set === 'final') {
      const ph = (t * (0.08 + 0.06 * s.e) + s.a) % 1;
      o = [SHOP_X - 2 + s.b * 4.5, 0.2 + ph * 3.2, -1.5 + s.c * 2.6, [1, 0.8, 0.3], 0.5 * Math.sin(Math.PI * ph), 0.006 + 0.008 * s.d];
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
const strike = (x0, y0, x1, y1, u, c = PK.mag, w = 26) => { if (u <= 0) return; ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(lerp(x0, x1, u), lerp(y0, y1, u)); ctx.stroke(); ctx.restore(); };
// ------------------------------------------------------------------ dibujos 2D de las compras inútiles (tinta negra, relleno crema, acentos de paleta)
const INK = (w = 8) => { ctx.strokeStyle = PK.coal; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; };
function sneaker2D(x, y, s, web) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); INK(7);
  ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.moveTo(-110, 30); ctx.lineTo(-100, -40); ctx.quadraticCurveTo(-60, -70, -20, -40); ctx.lineTo(40, -10); ctx.quadraticCurveTo(110, 0, 115, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.moveTo(-60, -20); ctx.quadraticCurveTo(0, 10, 70, 6); ctx.lineTo(60, 22); ctx.quadraticCurveTo(-10, 20, -70, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-118, 28, 236, 22); ctx.strokeRect(-118, 28, 236, 22);
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-50 + k * 16, -48 + k * 9); ctx.lineTo(-30 + k * 16, -36 + k * 9); ctx.stroke(); }
  // la etiqueta $200 colgando
  ctx.save(); ctx.translate(-20, -42); ctx.rotate(0.25); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(40, -40); ctx.stroke(); ctx.fillStyle = PK.fire; ctx.translate(60, -62); ctx.rotate(0.15); ctx.fillRect(-56, -30, 112, 56); ctx.strokeRect(-56, -30, 112, 56); ctx.fillStyle = PK.coal; ctx.font = `900 38px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$200', 0, 2); ctx.restore();
  // telarañas
  if (web > 0) { ctx.save(); ctx.globalAlpha = web; ctx.strokeStyle = 'rgba(8,9,13,0.55)'; ctx.lineWidth = 2.5; for (const [cx, cy, R] of [[95, -10, 70], [-100, 40, 55]]) { for (let a = 0; a < 6; a++) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a * 1.05 + 0.3) * R, cy + Math.sin(a * 1.05 + 0.3) * R); ctx.stroke(); } for (let r = 16; r < R; r += 16) { ctx.beginPath(); for (let a = 0; a <= 6; a++) { const q = [cx + Math.cos(a * 1.05 + 0.3) * r, cy + Math.sin(a * 1.05 + 0.3) * r]; a ? ctx.lineTo(...q) : ctx.moveTo(...q); } ctx.stroke(); } } ctx.restore(); }
  ctx.restore();
}
function notebook2D(x, y, s, pages) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); INK(7);
  const g = ctx.createLinearGradient(-90, -110, 90, 110); g.addColorStop(0, '#ffe27a'); g.addColorStop(0.5, PK.gold); g.addColorStop(1, '#b87800');
  ctx.fillStyle = g; rrect(ctx, -95, -115, 190, 230, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PK.cream; rrect(ctx, -70, -88, 150, 190, 6); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(8,9,13,0.18)'; ctx.lineWidth = 3; for (let k = 0; k < 9; k++) { ctx.beginPath(); ctx.moveTo(-58, -64 + k * 19); ctx.lineTo(68, -64 + k * 19); ctx.stroke(); }
  ctx.strokeStyle = PK.coal; ctx.lineWidth = 4; for (let k = 0; k < Math.min(2, pages); k++) { ctx.beginPath(); ctx.moveTo(-54, -70 + k * 19); for (let i = 0; i < 9; i++) ctx.lineTo(-54 + i * 13, -70 + k * 19 + (i % 2 ? -5 : 4)); ctx.stroke(); }
  INK(7); for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(-95, -90 + k * 36, 9, 0, 7); ctx.stroke(); }
  ctx.fillStyle = PK.coal; ctx.font = `900 22px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText('PREMIUM', 5, 96); ctx.restore();
}
function mic2D(x, y, s, phoneGlow) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); INK(7);
  // el micrófono de estudio en su araña
  ctx.fillStyle = '#c8ccd4'; rrect(ctx, -110, -120, 92, 160, 46); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(8,9,13,0.5)'; ctx.lineWidth = 3; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(-104, -90 + k * 18); ctx.lineTo(-24, -90 + k * 18); ctx.stroke(); }
  INK(7); ctx.beginPath(); ctx.arc(-64, -40, 70, 0.3, Math.PI - 0.3); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-64, 30); ctx.lineTo(-64, 110); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-104, 110); ctx.lineTo(-24, 110); ctx.stroke();
  ctx.fillStyle = PK.fire; ctx.font = `900 30px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('VS', 6, -10);
  // el celular que ya tienes (esperando)
  ctx.save(); ctx.translate(76, -10); ctx.rotate(0.1);
  if (phoneGlow > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, 110); gg.addColorStop(0, `rgba(255,230,0,${0.7 * phoneGlow})`); gg.addColorStop(1, 'rgba(255,230,0,0)'); ctx.fillStyle = gg; ctx.fillRect(-110, -110, 220, 220); ctx.restore(); }
  ctx.fillStyle = PK.coal; rrect(ctx, -38, -70, 76, 140, 12); ctx.fill(); ctx.fillStyle = PK.cyan; rrect(ctx, -30, -58, 60, 112, 6); ctx.fill();
  ctx.fillStyle = PK.coal; ctx.font = `900 18px ${SANS}`; ctx.fillText('REC?', 0, 0); ctx.restore();
  ctx.restore();
}
// una tarjeta de crema: el dibujo a la izquierda; título, la línea serif y el sello rojo a la derecha
function buyCard(cy, t, tIn, k, title, line, stampTxt, tStamp, draw) {
  if (t < tIn) return;
  const sl = easeOut(prog(t, tIn, tIn + 0.22)), x = TEXT_X + (1 - sl) * 1100 * (k % 2 ? 1 : -1), w = 840, h = 300, rot = (k % 2 ? 1 : -1) * 0.015;
  ctx.save(); ctx.translate(x, cy); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(8,9,13,0.22)'; ctx.fillRect(-w / 2 + 14, -h / 2 + 16, w, h);
  ctx.fillStyle = '#fffaf0'; ctx.fillRect(-w / 2, -h / 2, w, h); INK(8); ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = k === 1 ? PK.fire : PK.cyan; ctx.globalAlpha = 0.35; ctx.fillRect(-w / 2 + 12, -h / 2 + 12, 296, h - 24); ctx.globalAlpha = 1;
  draw(-w / 2 + 160, 4);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = `900 74px ${SANS}`; ctx.letterSpacing = '-2px'; ctx.fillStyle = PK.coal;
  { const q = Math.min(1, 480 / ctx.measureText(title).width); ctx.save(); ctx.translate(-w / 2 + 330, -78); ctx.scale(q, q); ctx.fillText(title, 0, 0); ctx.restore(); }
  ctx.letterSpacing = '0px'; ctx.font = `italic 700 44px ${SERIF}`; ctx.fillStyle = PK.mag; ctx.fillText(line, -w / 2 + 332, -12);
  if (t >= tStamp - 0.04) { const e = 1 + 1.0 * (1 - easeOut(prog(t, tStamp - 0.04, tStamp + 0.1))); ctx.save(); ctx.translate(w / 2 - 225, 78); ctx.scale(e, e); ctx.rotate(-0.08); ctx.strokeStyle = PK.mag; ctx.lineWidth = 9; ctx.font = `900 76px ${SANS}`; const sw = ctx.measureText(stampTxt).width + 48, sq = Math.min(1, 400 / sw); ctx.scale(sq, sq); ctx.fillStyle = 'rgba(236,29,22,0.08)'; ctx.fillRect(-sw / 2, -52, sw, 104); ctx.strokeRect(-sw / 2, -52, sw, 104); ctx.fillStyle = PK.mag; ctx.textAlign = 'center'; ctx.fillText(stampTxt, 0, 4); ctx.restore(); }
  ctx.restore();
}
// la tarjeta de crédito gigante
function credit2D(x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(8,9,13,0.35)'; rrect(ctx, -380 + 18, -235 + 22, 760, 470, 34); ctx.fill();
  const g = ctx.createLinearGradient(-380, -235, 380, 235); g.addColorStop(0, '#1a1c22'); g.addColorStop(0.55, '#2c2f38'); g.addColorStop(1, '#0c0d12'); ctx.fillStyle = g; rrect(ctx, -380, -235, 760, 470, 34); ctx.fill(); INK(9); ctx.stroke();
  ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = PK.cyan; ctx.beginPath(); ctx.moveTo(-380, 60); ctx.quadraticCurveTo(0, -80, 380, 40); ctx.lineTo(380, 120); ctx.quadraticCurveTo(0, -10, -380, 140); ctx.fill(); ctx.restore();
  const cg = ctx.createLinearGradient(-300, -90, -190, 10); cg.addColorStop(0, '#ffe27a'); cg.addColorStop(1, '#b87800'); ctx.fillStyle = cg; rrect(ctx, -300, -90, 110, 84, 12); ctx.fill(); ctx.strokeStyle = 'rgba(8,9,13,0.6)'; ctx.lineWidth = 3; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-300, -48); ctx.lineTo(-190, -48); ctx.moveTo(-245, -90); ctx.lineTo(-245, -6); ctx.stroke();
  ctx.fillStyle = PK.cream; ctx.font = `bold 52px ${MONO}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('4000 1234 5678 9010', -300, 70);
  ctx.font = `900 34px ${SANS}`; ctx.fillText('PROCRASTINADOR PRO', -300, 150); ctx.textAlign = 'right'; ctx.fillStyle = PK.fire; ctx.font = `900 44px ${SANS}`; ctx.fillText('GOLD', 330, -170);
  ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.arc(250, 150, 46, 0, 7); ctx.fill(); ctx.fillStyle = PK.fire; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(310, 150, 46, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  ctx.restore();
}
// la mano (primerísimo plano) que agarra el equipo: piel crema, tinta negra, venas kintsugi doradas
function handECU(t, gold) {
  const g = kin2(t), lw = 11;
  ctx.save(); INK(lw);
  // antebrazo y palma (detrás del equipo)
  ctx.fillStyle = '#f6f1ea'; ctx.beginPath(); ctx.moveTo(470, 1120); ctx.lineTo(1130, 1330); ctx.lineTo(1130, 1520); ctx.lineTo(600, 1290); ctx.quadraticCurveTo(430, 1250, 430, 1150); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(560, 1150, 200, 140, -0.25, 0, 7); ctx.fill(); ctx.stroke();
  veins([[640, 1210], [760, 1270], [880, 1300], [1000, 1360], [1130, 1400]], g); veins([[700, 1180], [800, 1250], [830, 1330]], g);
  // el equipo: el celular barato -> la cámara dorada (match cut)
  if (!gold) {
    ctx.fillStyle = PK.coal; rrect(ctx, 360, 690, 300, 530, 34); ctx.fill(); ctx.stroke();
    const sg = ctx.createLinearGradient(0, 720, 0, 1190); sg.addColorStop(0, '#08343c'); sg.addColorStop(1, '#03161a'); ctx.fillStyle = sg; rrect(ctx, 382, 720, 256, 470, 18); ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const hg = ctx.createRadialGradient(510, 950, 0, 510, 950, 330); hg.addColorStop(0, 'rgba(0,229,255,0.35)'); hg.addColorStop(1, 'rgba(0,229,255,0)'); ctx.fillStyle = hg; ctx.fillRect(180, 620, 660, 660); ctx.restore();
    if (Math.floor(t * 2) % 2) { ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.arc(415, 760, 13, 0, 7); ctx.fill(); }
    ctx.fillStyle = PK.cream; ctx.font = `bold 34px ${MONO}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('REC', 438, 762);
    ctx.strokeStyle = PK.cream; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(510, 880, 34, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(510, 914); ctx.lineTo(510, 1030); ctx.moveTo(510, 950); ctx.lineTo(450, 990 + 12 * Math.sin(t * 8)); ctx.moveTo(510, 950); ctx.lineTo(575, 910 + 14 * Math.sin(t * 6)); ctx.moveTo(510, 1030); ctx.lineTo(475, 1110); ctx.moveTo(510, 1030); ctx.lineTo(545, 1110); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(638, 760); ctx.lineTo(585, 830); ctx.lineTo(610, 900); ctx.stroke();
    INK(lw);
  } else {
    const gg = ctx.createLinearGradient(330, 760, 700, 1160); gg.addColorStop(0, '#fff0a0'); gg.addColorStop(0.35, PK.gold); gg.addColorStop(0.7, '#c88a00'); gg.addColorStop(1, '#ffe27a');
    ctx.fillStyle = gg; rrect(ctx, 300, 790, 420, 330, 30); ctx.fill(); ctx.stroke(); ctx.fillRect(360, 730, 180, 64); ctx.strokeRect(360, 730, 180, 64);
    ctx.fillStyle = '#2a1c04'; ctx.beginPath(); ctx.arc(510, 955, 132, 0, 7); ctx.fill(); ctx.stroke();
    for (const [r, c] of [[118, PK.gold], [92, '#6a4a00'], [70, '#111']]) { ctx.strokeStyle = c; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(510, 955, r, 0, 7); ctx.stroke(); }
    const lg = ctx.createRadialGradient(480, 925, 5, 510, 955, 64); lg.addColorStop(0, '#9ff6ff'); lg.addColorStop(0.4, '#0a3a4a'); lg.addColorStop(1, '#020608'); ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(510, 955, 62, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(478, 922, 18, 10, -0.6, 0, 7); ctx.fill();
    ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.arc(670, 830, 12, 0, 7); ctx.fill();
    // destellos
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [sx, sy, ph] of [[340, 800, 0], [690, 1100, 1.7], [560, 740, 3.1]]) { const a = 0.5 + 0.5 * Math.sin(t * 9 + ph); ctx.fillStyle = `rgba(255,240,180,${a})`; ctx.beginPath(); ctx.moveTo(sx, sy - 40); ctx.lineTo(sx + 8, sy); ctx.lineTo(sx, sy + 40); ctx.lineTo(sx - 8, sy); ctx.fill(); ctx.beginPath(); ctx.moveTo(sx - 40, sy); ctx.lineTo(sx, sy - 8); ctx.lineTo(sx + 40, sy); ctx.lineTo(sx, sy + 8); ctx.fill(); } ctx.restore();
    INK(lw);
  }
  // los dedos que envuelven por la izquierda y el pulgar por la derecha
  ctx.fillStyle = '#f6f1ea';
  for (const [y0, L] of [[860, 120], [950, 128], [1040, 122], [1125, 104]]) { ctx.beginPath(); rrect(ctx, 300, y0 - 38, L, 76, 38); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(300 + L - 30, y0 - 20); ctx.quadraticCurveTo(300 + L - 14, y0, 300 + L - 30, y0 + 20); ctx.stroke(); }
  ctx.save(); ctx.translate(650, 1090); ctx.rotate(-1.15); ctx.beginPath(); rrect(ctx, -40, -44, 190, 88, 44); ctx.fill(); ctx.stroke(); ctx.restore();
  veins([[310, 860], [350, 870], [400, 852]], g); veins([[320, 1040], [372, 1050], [410, 1036]], g); veins([[660, 1080], [690, 1010], [720, 960]], g);
  ctx.restore();
}
const kin2 = (t) => 0.5 + 0.5 * smooth(prog(t, EV.blocks[0], EV.blocks[9]));
function veins(pts, g) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = 'rgba(255,183,3,0.95)'; ctx.shadowBlur = 18 + 20 * g;
  ctx.strokeStyle = '#FFB703'; ctx.lineWidth = 7 + 3 * g; ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
  ctx.shadowBlur = 0; ctx.strokeStyle = '#fff4c0'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
}
function poster(t, set, fr) {
  const pk = (q, tau) => pulse(t, q, tau), B = EV.blocks;
  const shk = set === 'cards' ? 2 + 12 * Math.max(pk(EV.kilometro, 0.2), pk(EV.paginas, 0.2), pk(EV.audio, 0.2))
    : set === 'flip1' ? 3 + 30 * pk(T.FLIP1, 0.4) + 14 * pk(EV.novato, 0.3) + 10 * pk(EV.comprar, 0.25) + 34 * pk(EV.procrastinacion, 0.4) + 10 * pk(EV.tarjeta, 0.25)
    : set === 'flip2' ? 3 + 34 * pk(T.FLIP2, 0.45) + 14 * pk(EV.treinta, 0.3) + 14 * pk(EV.diez, 0.3) + 8 * pk(EV.usando, 0.25)
    : 2 + 6 * Math.max(...B.map((q) => pk(q, 0.12))) + 26 * pk(B[9], 0.4);
  ctx.save(); ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'cards') {
    // papel crema: MÍRATE BIEN y las tres compras inútiles (tenis, libreta, micrófono) con sus sellos
    fullBg(PK.cream); halftone(900, 1500, 520, '8,9,13', 0.05);
    ctx.save(); ctx.globalAlpha = 0.05; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('COMPRAR · COMPRAR · COMPRAR · COMPRAR · COMPRAR · COMPRAR ·', ((q * 280 + t * 60) % 560) - 280, q * 125, 80, PK.coal); ctx.restore();
    const f = flipIn(t, T.CARDS); ctx.save(); ctx.translate(540, 800); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -800);
    BIG('MÍRATE BIEN', TEXT_X, 290, 120, PK.coal, PK.cyan, T.CARDS + 0.02, t, -0.03, 820);
    buyCard(560, t, EV.tenis - 0.45, 0, 'TENIS DE $200', '3 meses guardados', '0 KM', EV.kilometro, (x, y) => sneaker2D(x, y + 10, 1.05, smooth(prog(t, EV.meses - 0.1, EV.meses + 0.5))));
    buyCard(900, t, EV.compraste2 - 0.25, 1, 'LIBRETA CARA', 'casi en blanco', '2 PÁGS', EV.paginas, (x, y) => notebook2D(x, y, 1.05, t >= EV.dos ? 2 : 0));
    buyCard(1240, t, EV.quieres - 0.1, 2, 'MICRÓFONO PRO', 'y el celular, esperando', '0 AUDIOS', EV.audio, (x, y) => mic2D(x, y, 1.0, win(t, EV.celular - 0.1, T.FLIP1, 0.15) * (0.6 + 0.4 * Math.sin(t * 10))));
    ctx.restore(); RESERVED.push([90, 190, 990, 1400]);
  } else if (set === 'flip1') {
    // Póster Flip #1 en rojo señal: ¿QUIERES EL DISFRAZ DE PROFESIONAL / ANTES DEL TRABAJO DE NOVATO? -> la tarjeta de crédito que se desliza y el contador [ AVANCE REAL: 0% ]
    fullBg(PK.mag); halftone(860, 1500, 560, '8,9,13', 0.2);
    ctx.save(); ctx.globalAlpha = 0.09; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('DISFRAZ · DISFRAZ · DISFRAZ · DISFRAZ · DISFRAZ · DISFRAZ ·', ((q * 280 + t * 90) % 560) - 280, q * 125, 86, PK.coal); ctx.restore();
    if (t < EV.comprar - 0.08) {
      const f = flipIn(t, T.FLIP1); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
      BIG('¿QUIERES EL', TEXT_X, 350, 110, PK.cream, PK.coal, T.FLIP1 + 0.02, t, -0.03, 820);
      BIG('DISFRAZ', TEXT_X, 520, 200, PK.fire, PK.coal, EV.disfraz - 0.05, t, -0.03, 820);
      BIG('DE PROFESIONAL', TEXT_X, 690, 110, PK.cream, PK.coal, EV.profesional - 0.1, t, -0.02, 820);
      if (t >= 28.7) { ctx.save(); ctx.translate(TEXT_X, 1030); ctx.rotate(0.02); ctx.fillStyle = PK.coal; ctx.fillRect(-420, -190, 840, 380); ctx.strokeStyle = PK.fire; ctx.lineWidth = 8; ctx.strokeRect(-402, -172, 804, 344); ctx.restore();
        BIG('ANTES DEL', TEXT_X, 940, 96, PK.cream, null, 28.72, t, 0.02, 760); BIG('TRABAJO', TEXT_X, 1040, 110, PK.cream, null, EV.trabajo - 0.1, t, 0.02, 760); BIG('DE NOVATO?', TEXT_X, 1145, 110, PK.fire, null, EV.novato - 0.05, t, 0.02, 760); }
      ctx.restore(); RESERVED.push([90, 190, 990, 1260]);
    } else {
      const f = flipIn(t, EV.comprar - 0.08); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
      // el lector (ranura) y la tarjeta que se desliza dos veces
      ctx.fillStyle = PK.coal; rrect(ctx, 110, 590, 820, 70, 20); ctx.fill(); ctx.fillStyle = '#2a2c34'; ctx.fillRect(130, 618, 780, 14);
      const sw = (q) => (t >= q && t < q + 0.55 ? easeInOut(prog(t, q, q + 0.55)) : null);
      const s1 = sw(EV.comprar), s2 = sw(EV.tarjeta - 0.1), sp = s1 ?? s2, cx = sp !== null ? lerp(-140, 1220, sp) : TEXT_X;
      ctx.save(); ctx.beginPath(); ctx.rect(-40, 160, W + 80, 470); ctx.clip(); credit2D(cx, 420 + (sp !== null ? 0 : 6 * Math.sin(t * 3)), 0.98, sp !== null ? 0 : -0.04); ctx.restore();
      ctx.fillStyle = PK.coal; rrect(ctx, 110, 590, 820, 40, 14); ctx.fill();
      // ILUSIÓN: sube a 99 % · AVANCE REAL: 0 %
      if (t >= EV.ilusion - 0.1) {
        const il = Math.round(99 * easeOut(prog(t, EV.ilusion, EV.avanzaste + 0.8))), crash = t >= EV.procrastinacion - 0.05, ilv = crash ? 0 : il;
        ctx.save(); ctx.translate(TEXT_X, 800); ctx.fillStyle = 'rgba(8,9,13,0.85)'; ctx.fillRect(-420, -70, 840, 140); ctx.strokeStyle = PK.fire; ctx.lineWidth = 6; ctx.strokeRect(-420, -70, 840, 140);
        ctx.fillStyle = crash && Math.floor(t * 20) % 2 ? PK.mag : PK.fire; ctx.fillRect(-400, 20, 800 * ilv / 99, 30);
        ctx.font = `bold 56px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.cream; ctx.fillText(crash ? 'ILUSIÓN: ERROR' : `ILUSIÓN: ${il}%`, 0, -22); ctx.restore();
      }
      if (t >= EV.avanzaste - 0.05) { const e = 1 + 0.8 * (1 - easeOut(prog(t, EV.avanzaste - 0.05, EV.avanzaste + 0.1))); ctx.save(); ctx.translate(TEXT_X, 1000); ctx.scale(e, e); ctx.rotate(-0.02);
        ctx.fillStyle = PK.cream; ctx.fillRect(-420, -78, 840, 156); ctx.strokeStyle = PK.coal; ctx.lineWidth = 9; ctx.strokeRect(-420, -78, 840, 156);
        ctx.font = `bold 66px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const tx = '[ AVANCE REAL: 0% ]', q = Math.min(1, 800 / ctx.measureText(tx).width); ctx.scale(q, q); ctx.fillStyle = PK.coal; ctx.fillText(tx, 0, 4); ctx.restore(); }
      if (t >= EV.procrastinacion - 0.05) { const e = 1 + 1.0 * (1 - easeOut(prog(t, EV.procrastinacion - 0.05, EV.procrastinacion + 0.1))); stampMark(TEXT_X, 1185, 1.08 * e, -0.06, 1, 'PROCRASTINACIÓN', PK.coal, true); }
      ctx.restore(); RESERVED.push([90, 190, 990, 1260]);
    }
  } else if (set === 'flip2') {
    // Póster Flip #2 en amarillo peligro y negro: REGLA DE ACERO / GÁNATE EL EQUIPO CARO / CON RESULTADOS DEL BARATO / 30 DÍAS · 10 ENTREGAS / SOLO LO QUE YA TIENES HOY
    fullBg(PK.fire); halftone(200, 1600, 520, '8,9,13', 0.1);
    ctx.save(); ctx.globalAlpha = 0.07; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('GÁNATELO · GÁNATELO · GÁNATELO · GÁNATELO · GÁNATELO ·', ((q * 280 + t * 60) % 560) - 280, q * 125, 80, PK.coal); ctx.restore();
    const f = flipIn(t, T.FLIP2); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    ctx.save(); ctx.translate(TEXT_X, 300); ctx.rotate(-0.03); ctx.fillStyle = PK.coal; ctx.fillRect(-400, -64, 800, 128); txtC('REGLA DE ACERO', 0, 4, 84, PK.fire, 900, '3px'); ctx.restore();
    BIG('GÁNATE', TEXT_X, 465, 150, PK.coal, PK.cream, EV.ganate - 0.06, t, -0.03, 820);
    BIG('EL EQUIPO CARO', TEXT_X, 600, 112, PK.coal, PK.cream, EV.ganate + 0.22, t, -0.02, 820);
    BIG('CON RESULTADOS', TEXT_X, 745, 104, PK.mag, null, EV.resultados - 0.08, t, -0.03, 820);
    if (t >= EV.barato - 0.06) { ctx.save(); ctx.translate(TEXT_X, 880); ctx.rotate(-0.02); ctx.fillStyle = PK.cream; ctx.fillRect(-330, -58, 660, 116); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-330, -58, 660, 116); ctx.restore(); BIG('DEL BARATO', TEXT_X, 882, 96, PK.coal, null, EV.barato - 0.06, t, -0.02, 620); }
    if (t >= EV.treinta - 0.06) {
      ctx.save(); ctx.translate(TEXT_X, 1205); ctx.rotate(0.02); ctx.fillStyle = PK.coal; ctx.fillRect(-420, -235, 840, 470); ctx.strokeStyle = PK.cream; ctx.lineWidth = 6; ctx.strokeRect(-404, -219, 808, 438); ctx.restore();
      BIG('30 DÍAS', TEXT_X, 1075, 170, PK.fire, null, EV.treinta - 0.06, t, 0.02, 760);
      BIG('· 10 ENTREGAS ·', TEXT_X, 1225, 100, PK.cream, null, EV.diez - 0.06, t, 0.02, 760);
      if (t >= EV.usando - 0.05) { BIG('SOLO LO QUE YA TIENES', TEXT_X, 1350, 80, PK.fire, null, EV.usando - 0.05, t, 0.02, 740); strike(TEXT_X - 360, 1398, TEXT_X - 205, 1398, easeOut(prog(t, EV.usando + 0.05, EV.usando + 0.25)), PK.mag, 10); }
    }
    ctx.restore(); RESERVED.push([90, 190, 990, 1450]);
  } else if (set === 'hands') {
    // primerísimo plano: la mano kintsugi agarra el celular barato; las 10 entregas se marcan 1 -> 10 ✓; match cut: el celular se vuelve la cámara dorada
    const gold = t >= B[9] + 0.02;
    fullBg(PK.coal); halftone(520, 960, 700, '0,229,255', 0.07);
    ctx.save(); const rg = ctx.createRadialGradient(520, 960, 50, 520, 960, 760); rg.addColorStop(0, gold ? 'rgba(255,183,3,0.35)' : 'rgba(0,229,255,0.16)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H); ctx.restore();
    const n = B.filter((q) => t >= q).length;
    ctx.save(); ctx.translate(TEXT_X, 280); ctx.fillStyle = PK.cream; ctx.fillRect(-420, -50, 840, 100); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-420, -50, 840, 100);
    ctx.font = `900 64px ${SANS}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.coal; ctx.fillText('ENTREGAS', -390, 6); ctx.textAlign = 'right'; ctx.font = `bold 70px ${MONO}`; ctx.fillStyle = n >= 10 ? PK.mag : PK.coal; ctx.fillText(`${n}/10`, 390, 6); ctx.restore();
    for (let k = 0; k < 10; k++) {
      const cx = TEXT_X - 336 + (k % 5) * 168, cy = 400 + Math.floor(k / 5) * 116, on = t >= B[k], e = on ? 1 + 0.5 * (1 - easeOut(prog(t, B[k], B[k] + 0.1))) : 1;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(e, e); ctx.fillStyle = on ? PK.gold : 'rgba(245,240,232,0.12)'; ctx.fillRect(-70, -48, 140, 96); ctx.strokeStyle = on ? PK.fire : 'rgba(245,240,232,0.5)'; ctx.lineWidth = 5; ctx.strokeRect(-70, -48, 140, 96);
      ctx.font = `900 52px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = on ? PK.coal : 'rgba(245,240,232,0.6)'; ctx.fillText(on ? '✓' : String(k + 1), 0, 4); ctx.restore();
    }
    const z = 1 + 0.04 * prog(t, T.HANDS, T.FINAL) + 0.05 * pk(B[9], 0.3);
    ctx.save(); ctx.translate(510, 980); ctx.scale(z, z); ctx.translate(-510, -980); handECU(t, gold); ctx.restore();
    if (gold) { const e = 1 + 0.9 * (1 - easeOut(prog(t, B[9] + 0.15, B[9] + 0.3))); if (t >= B[9] + 0.15) stampMark(760, 690, 0.9 * e, -0.14, 1, 'GANADO ✓', PK.mag, true); }
    RESERVED.push([90, 190, 990, 1420]);
  }
  ctx.restore();
}

// ------------------------------------------------------------------ rótulos sobre el 3D: el sello «¿VERDAD, DIRECTOR?», las etiquetas de precio, las palomitas del taller (los mejores empezaron así)
function tagAt(p, txt, bg, fg, t0, t, dy = -120, rot = 0.03, avoid = []) {
  if (t < t0 || p[2] >= 1 || p[0] < -40 || p[0] > 1120) return null; const e = 1 + 0.6 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.font = `900 60px ${SANS}`; const w = ctx.measureText(txt).width + 56; const x = clamp(p[0], 130 + w / 2, 950 - w / 2); let y = clamp(p[1] + dy, 240, 1500);
  for (let k = 0; k < 6 && avoid.some(a => x - w / 2 < a[2] && x + w / 2 > a[0] && y - 60 < a[3] && y + 60 > a[1]); k++) y += 130;
  ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(rot); ctx.fillStyle = bg; ctx.fillRect(-w / 2, -48, w, 96); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-w / 2, -48, w, 96); txtC(txt, 0, 4, 60, fg, 900, '0px'); ctx.restore();
  return [x - w / 2, y - 60, x + w / 2, y + 60];
}
function serifStamp(x, y, s, rot, txt) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.font = `italic 700 92px ${SERIF}`; const w = Math.min(800, ctx.measureText(txt).width + 80), q = Math.min(1, 720 / ctx.measureText(txt).width);
  ctx.fillStyle = 'rgba(8,9,13,0.35)'; ctx.fillRect(-w / 2 + 12, -70 + 14, w, 140);
  ctx.fillStyle = PK.cream; ctx.fillRect(-w / 2, -70, w, 140); ctx.strokeStyle = PK.mag; ctx.lineWidth = 8; ctx.strokeRect(-w / 2 + 10, -60, w - 20, 120);
  ctx.fillStyle = PK.mag; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.scale(q, q); ctx.fillText(txt, 0, 6); ctx.restore();
}
const SHOP_BADGES = () => [[EV.basura - 0.05, EV.mala - 0.1, '✓ BASURA PRESTADA'], [EV.mala - 0.05, EV.ruido - 0.1, '✓ MALA LUZ'], [EV.ruido - 0.05, EV.mil - 0.1, '✓ RUIDO DE FONDO'], [EV.mil - 0.05, EV.herramienta - 0.1, '✓ MIL ERRORES']];
function overlays(t, set, fr, J) {
  const R = [];
  if (set === 'studio') {
    if (t >= EV.camara - 0.05 && t < 6.85) { const L = CINE_CAM.localToWorld(V3(-0.3, 0.4, 0)); const r = tagAt(S(L), '$ 45.000', PK.fire, PK.coal, EV.camara - 0.05, t, -260, -0.04, R); if (r) R.push(r); }
    if (t >= EV.laptop - 0.05 && t < 8.85) { const r = tagAt(S(V3(STUDIO_X - 2.7, 0.8, -1.85)), '$ 3.000', PK.cyan, PK.coal, EV.laptop - 0.05, t, -330, 0.03, R); if (r) R.push(r); }
    if (t >= EV.revista - 0.1 && t < 8.85) { const r = tagAt(S(V3(STUDIO_X - 2.7, 1.4, -2.2)), 'DE REVISTA', PK.mag, PK.cream, EV.revista - 0.1, t, -260, -0.03, R); if (r) R.push(r); }
    if (t >= EV.verdad - 0.05) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.verdad - 0.05, EV.verdad + 0.1))); serifStamp(TEXT_X, 330, 1.0 * e, -0.05, '«¿VERDAD, DIRECTOR?»'); R.push([100, 250, 980, 420]); }
  }
  if (set === 'shop') {
    for (const [a, b, txt] of SHOP_BADGES()) if (t >= a && t < b) { const r = badge(txt, TEXT_X, 300, -0.025, false, a, t, fr, 1.0); if (r) R.push(r); }
  }
  return R.length ? R.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]) : null;
}
const FINAL_TITLE_T = () => EV.sigueme - 0.1;
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { cards: 'cream', flip1: 'red', flip2: 'gold', hands: 'dark' };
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
  if (set === 'flip2' || (set === 'flip1' && t < EV.comprar - 0.1)) return null;
  const idx = SUBS.findIndex((s) => t >= s.t0 && t < s.t1); if (idx < 0) return null;
  const b = SUBS[idx];
  if (set === 'studio' && /verdad|director/.test(b.text || '')) return null;
  if (set === 'flip1' && /PROCRASTINACI/.test(b.text || '')) return null;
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
// ------------------------------------------------------------------ el cierre: GÁNATE EL EQUIPO (crema) / USA LO QUE TIENES HOY (amarillo sobre barra roja)
function finalTitle(t, fr) {
  const t0 = FINAL_TITLE_T(); if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 320); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 104px ${SANS}`; ctx.letterSpacing = '1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s1 = Math.min(1, 800 / ctx.measureText('GÁNATE EL EQUIPO').width); ctx.scale(s1, s1);
  ctx.fillStyle = 'rgba(8,9,13,0.85)'; ctx.fillText('GÁNATE EL EQUIPO', 6, 6); ctx.fillStyle = PK.cream; ctx.fillText('GÁNATE EL EQUIPO', 0, 0);
  ctx.letterSpacing = '0px'; ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 545); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.mag; ctx.fillRect(-415, -125, 830, 250); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.strokeRect(-415, -125, 830, 250);
  ctx.font = `900 112px ${SANS}`; ctx.letterSpacing = '-3px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 780 / ctx.measureText('TIENES HOY').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.fire; ctx.fillText('USA LO QUE', 0, -52); ctx.fillText('TIENES HOY', 0, 62);
  ctx.letterSpacing = '0px'; ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false, LAST_J = null;
const GRADE = { studio: '#eef8ff', shop: '#fff2e4', final: '#fff4e8' };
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
  if (set === 'studio') { const p = S(CINE_CAM.localToWorld(V3(-0.93, 0, 0))); if (p[2] < 1) hl.push([p[0], p[1], 260, '0,229,255', 0.12 + 0.25 * win(t, EV.camara - 0.3, EV.laptop, 0.2)]); }
  if (SHOP_SETS[set]) { const fl = set === 'final' ? 1 : FLICK(t); const p = S(SHOP_BULB.localToWorld(V3(0, 0, 0))); if (p[2] < 1) hl.push([p[0], p[1], 520, '255,207,112', 0.22 * fl]);
    const q = S(LOGO_P); if (q[2] < 1) hl.push([q[0], q[1], 300 + 500 * LOGO_S(t, set) / 1.45, '255,230,0', (set === 'final' ? 0.14 : 0.05 + 0.2 * smooth(prog(t, EV.herramienta, EV.hambre))) * (set === 'shop' ? 1 - 0.6 * smooth(prog(t, EV.sil[0], EV.sil[0] + 0.3)) : 1)]); }
  if (set === 'final') { const p = S(GCAM_P); if (p[2] < 1) hl.push([p[0], p[1], 500, '255,183,3', 0.2 + 0.4 * pulse(t, EV.sigueme, 0.6)]); }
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
  for (const [tt, c] of [[EV.claro, '255,255,255'], [T.DROP, '255,230,0'], [EV.mala, '255,248,220'], [EV.hambre, '255,183,3'], [T.FLIP2, '8,9,13'], [EV.blocks[9] + 0.02, '255,183,3'], [EV.sigueme, '255,230,0'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr, LAST_J); if (o) RESERVED.push(o); }
  if (set === 'final' && t >= FINAL_TITLE_T() - 0.05) RESERVED.push([90, 190, 990, 760]);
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
window.__dbg = () => ({ PL, camera, heroAt, scene, THREE, V3, EV, SUBS, J: () => LAST_J, setAt });
window.__ready = true;
