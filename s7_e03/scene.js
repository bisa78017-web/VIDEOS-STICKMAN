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

// ------------------------------------------------------------------ paleta T7 E03 (negro, magenta tóxico, cian neón, rojo, crema + oro kintsugi)
// claves de color del póster: mag = rojo señal, cyan = cian neón, fire = amarillo peligro
const PK = { coal: '#07070C', mag: '#FF006E', fire: '#FFB703', cyan: '#00E5FF', violet: '#00E5FF', cream: '#F5F0E8', gold: '#FFB703', yellow: '#FFB703', red: '#FF1E27', green: '#00E5FF', orange: '#FF1E27', blue: '#00E5FF', lime: '#FFB703', turq: '#00E5FF', magenta: '#FF006E', white: '#FFFFFF' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const ROOM_X = 0, BACK_X = 60, TRACK_X = 120;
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


// T7 E03: el cuarto oscuro magenta/cian (sofá, escritorio con METAS, la lámpara del interrogatorio), el backstage del cartel CAPÍTULO 20 y la pista nocturna contra tu sombra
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
// ================================================================== EL CUARTO OSCURO (gancho, el sofá y el interrogatorio): paredes violeta noche, neón magenta arriba y cian en el zócalo,
// la ventana con la ciudad, el sofá magenta de perfil, la mesita con latas y papas, el escritorio con la laptop y el cuaderno METAS, el reloj TARDE,
// el contador de COMPARACIONES en la pared, los pósters de lujo, la planta, el bote de basura y la lámpara de interrogatorio que cae del techo
const RM_BEAMS = [];
const ROOM_G = new THREE.Group(); scene.add(ROOM_G);
const SOFA_HX = ROOM_X - 0.05, SEAT = 0.44, DESK_HX = ROOM_X + 2.3, R_BACK = -2.4;
const NOTE_P = V3(ROOM_X + 2.78, 0.785, 0.12);                        // el cuaderno METAS abierto sobre el escritorio
const CLOCK_P = V3(ROOM_X + 3.1, 2.25, R_BACK + 0.03);
const COUNT_P = V3(ROOM_X - 1.15, 2.15, R_BACK + 0.03);
const ILAMP_X = SOFA_HX + 0.32;
let NOTE_LID = null, CLOCK_H = null, CLOCK_M = null, ILAMP = null, COUNTER = null, LAPTOP_C = null, ROOM_WIN = null;
{
  const G = ROOM_G, x0 = ROOM_X;
  // piso de duela oscura
  const wood = flatTex((g, w, h) => { g.fillStyle = '#1c1218'; g.fillRect(0, 0, w, h); const r = mulberry32(4); for (let y = 0; y < h; y += 32) { const o = r() * 200; g.fillStyle = `rgba(${40 + r() * 20},${22 + r() * 10},${30 + r() * 10},1)`; g.fillRect(0, y + 1, w, 30); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, y, w, 2); for (let x = o % 256; x < w; x += 256) g.fillRect(x, y, 2, 32); for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(255,255,255,${r() * 0.03})`; g.fillRect(r() * w, y + r() * 30, 30 + r() * 80, 1); } } }, 512, 512);
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(4, 3);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), stdM('#ffffff', { map: wood, roughness: 0.45, metalness: 0.1 })); fl.rotation.x = -Math.PI / 2; fl.position.set(x0 + 0.5, 0, -0.5); G.add(fl);
  // alfombra redonda bajo el sofá y la mesita
  { const rug = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), stdM('#2a0a22', { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(x0 + 0.35, 0.004, -0.35); G.add(rug);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.32, 1.4, 48), stdM('#FF006E', { roughness: 1, emissive: col('#4a0020'), emissiveIntensity: 0.6 })); ring.rotation.x = -Math.PI / 2; ring.position.set(x0 + 0.35, 0.006, -0.35); G.add(ring); }
  // muros: fondo e izquierdo, papel tapiz violeta con rayas finas
  const wall = flatTex((g, w, h) => { g.fillStyle = '#1a0e26'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 24) { g.fillStyle = 'rgba(255,0,110,0.05)'; g.fillRect(x, 0, 3, h); } const r = mulberry32(7); for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(0,0,0,${r() * 0.15})`; g.fillRect(r() * w, r() * h, 2, 2); } }, 512, 512);
  wall.wrapS = wall.wrapT = THREE.RepeatWrapping; wall.repeat.set(4, 1.5);
  box(G, stdM('#ffffff', { map: wall, roughness: 0.9 }), x0 - 4, x0 + 5.5, 0, 3.6, R_BACK - 0.2, R_BACK);
  { const w2 = wall.clone(); w2.needsUpdate = true; w2.repeat.set(2, 1.5); box(G, stdM('#ffffff', { map: w2, roughness: 0.9 }), x0 - 3.6, x0 - 3.4, 0, 3.6, R_BACK, 2.5); }
  box(G, stdM('#0a0610'), x0 - 4, x0 + 5.5, 3.6, 3.8, R_BACK - 0.2, 2.5);
  // tiras de neón: magenta arriba, cian en el zócalo
  box(G, neonM('#FF006E'), x0 - 3.4, x0 + 5.5, 3.2, 3.24, R_BACK + 0.02, R_BACK + 0.06);
  box(G, neonM('#00E5FF'), x0 - 3.4, x0 + 5.5, 0.08, 0.11, R_BACK + 0.02, R_BACK + 0.05);
  for (let k = 0; k < 6; k++) { glowSprite(G, x0 - 2.6 + k * 1.5, 3.22, R_BACK + 0.2, 1.6, '#FF006E', 0.22); glowSprite(G, x0 - 2.6 + k * 1.5, 0.12, R_BACK + 0.2, 1.0, '#00E5FF', 0.18); }
  // LA VENTANA: la ciudad de noche (rascacielos con ventanas encendidas, cielo magenta), marco y cortinas
  { const cty = flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#12042a'); gr.addColorStop(0.6, '#4a0a3e'); gr.addColorStop(1, '#ff2a7a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,240,250,0.9)'; g.beginPath(); g.arc(w * 0.78, h * 0.2, 26, 0, 7); g.fill();
      const r = mulberry32(12); for (let L = 0; L < 2; L++) { let x = -10; while (x < w) { const bw = 40 + r() * 70, bh = (L ? 160 : 90) + r() * (L ? 200 : 160); g.fillStyle = L ? '#0a0614' : '#1e0c2a'; g.fillRect(x, h - bh, bw, bh); for (let yy = h - bh + 10; yy < h - 6; yy += 14) for (let xx = x + 6; xx < x + bw - 6; xx += 12) if (r() < 0.45) { g.fillStyle = r() < 0.6 ? 'rgba(255,214,140,0.9)' : r() < 0.5 ? 'rgba(0,229,255,0.85)' : 'rgba(255,0,110,0.85)'; g.fillRect(xx, yy, 6, 8); } x += bw + 4; } } }, 512, 384);
    ROOM_WIN = plane(G, cty, 1.7, 1.28, x0 + 1.0, 1.85, R_BACK + 0.02, 0, true);
    const fm = stdM('#0a0610', { roughness: 0.5 });
    box(G, fm, x0 + 0.12, x0 + 1.88, 2.47, 2.55, R_BACK, R_BACK + 0.08); box(G, fm, x0 + 0.12, x0 + 1.88, 1.15, 1.23, R_BACK, R_BACK + 0.12); box(G, fm, x0 + 0.12, x0 + 0.2, 1.15, 2.55, R_BACK, R_BACK + 0.08); box(G, fm, x0 + 1.8, x0 + 1.88, 1.15, 2.55, R_BACK, R_BACK + 0.08); box(G, fm, x0 + 0.97, x0 + 1.03, 1.2, 2.5, R_BACK, R_BACK + 0.06);
    for (const [a, b] of [[x0 - 0.15, x0 + 0.3], [x0 + 1.72, x0 + 2.15]]) { const c = box(G, stdM('#5a0a3a', { roughness: 1 }), a, b, 0.6, 2.75, R_BACK + 0.08, R_BACK + 0.2); }
    glowSprite(G, x0 + 1.0, 1.7, R_BACK + 0.4, 2.6, '#ff2a7a', 0.18); }
  // pósters de lujo enmarcados: el carro y el «influencer», el neón LIKE ♥
  { const p1 = flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff7a2a'); gr.addColorStop(1, '#8a0a5a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#07070C'; g.beginPath(); g.moveTo(30, 230); g.lineTo(60, 190); g.lineTo(150, 175); g.lineTo(200, 150); g.lineTo(260, 170); g.lineTo(320, 185); g.lineTo(340, 230); g.closePath(); g.fill(); g.beginPath(); g.arc(90, 232, 22, 0, 7); g.arc(280, 232, 22, 0, 7); g.fill(); g.fillStyle = '#F5F0E8'; g.font = '900 52px "DejaVu Sans"'; g.textAlign = 'center'; g.fillText('LUJO', w / 2, 80); g.lineWidth = 10; g.strokeStyle = '#07070C'; g.strokeRect(5, 5, w - 10, h - 10); }, 370, 280);
    plane(G, p1, 0.95, 0.72, x0 - 2.35, 1.95, R_BACK + 0.02, 0, false);
    const p2 = flatTex((g, w, h) => { g.fillStyle = '#00E5FF'; g.fillRect(0, 0, w, h); g.fillStyle = '#07070C'; g.beginPath(); g.arc(w / 2, 120, 55, 0, 7); g.fill(); g.fillRect(w / 2 - 80, 180, 160, 140); g.fillStyle = '#FF006E'; g.fillRect(w / 2 - 50, 105, 100, 22); g.fillStyle = '#07070C'; g.font = '900 40px "DejaVu Sans"'; g.textAlign = 'center'; g.fillText('#MINDSET', w / 2, 360); g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); }, 280, 400);
    plane(G, p2, 0.6, 0.86, x0 + 4.4, 1.9, R_BACK + 0.02, 0, false);
    neonSign(G, 'LIKE ♥', x0 - 1.2, 2.85, R_BACK + 0.05, 1.1, 0.34, '#FF006E', 160); }
  // EL CONTADOR DE COMPARACIONES (pantalla LED en la pared)
  { const [c, g] = canvas(512, 192); COUNTER = { c, g, t: cvTex(c), last: null }; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.41), new THREE.MeshBasicMaterial({ map: COUNTER.t, toneMapped: false })); m.position.copy(COUNT_P); G.add(m);
    box(G, stdM('#08080c', { metalness: 0.5 }), COUNT_P.x - 0.6, COUNT_P.x + 0.6, COUNT_P.y - 0.25, COUNT_P.y + 0.25, R_BACK, R_BACK + 0.025); COUNTER.glow = glowSprite(G, COUNT_P.x, COUNT_P.y, COUNT_P.z + 0.15, 1.8, '#FF1E27', 0.25); }
  // EL RELOJ «TARDE»
  { const face = flatTex((g, w, h) => { g.fillStyle = '#F5F0E8'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = '#07070C'; g.stroke(); g.fillStyle = '#07070C'; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.fillRect(w / 2 + Math.cos(a) * 100 - 5, h / 2 + Math.sin(a) * 100 - 5, 10, 10); } g.fillStyle = '#FF1E27'; g.font = '900 40px "DejaVu Sans"'; g.textAlign = 'center'; g.fillText('TARDE', w / 2, h / 2 + 62); }, 256, 256);
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.32, 40), new THREE.MeshStandardMaterial({ map: face, roughness: 0.6 })); m.position.copy(CLOCK_P); G.add(m);
    CLOCK_H = new THREE.Group(); CLOCK_H.position.set(CLOCK_P.x, CLOCK_P.y, CLOCK_P.z + 0.01); G.add(CLOCK_H); box(CLOCK_H, stdM('#07070C'), -0.012, 0.012, 0, 0.16, 0, 0.01);
    CLOCK_M = new THREE.Group(); CLOCK_M.position.set(CLOCK_P.x, CLOCK_P.y, CLOCK_P.z + 0.02); G.add(CLOCK_M); box(CLOCK_M, stdM('#FF1E27'), -0.008, 0.008, 0, 0.25, 0, 0.01); }
  // EL SOFÁ magenta de perfil (respaldo hacia -x, el brazo solo al fondo), cojín cian, una manta
  { const sf = stdM('#5a0f3a', { roughness: 0.85 }), sf2 = stdM('#701448', { roughness: 0.85 }), x = SOFA_HX;
    box(G, sf, x - 0.34, x + 0.36, 0.14, 0.36, -1.0, 0.85); box(G, sf2, x - 0.32, x + 0.36, 0.36, SEAT, -0.98, 0.83);
    box(G, sf, x - 0.56, x - 0.3, 0.14, 0.98, -1.0, 0.85); box(G, sf2, x - 0.42, x - 0.26, 0.44, 0.9, -0.95, 0.8);
    box(G, sf, x - 0.56, x + 0.38, 0.14, 0.66, -1.2, -0.98);
    for (const [dx, dz] of [[-0.5, -1.15], [0.3, -1.15], [-0.5, 0.8], [0.3, 0.8]]) box(G, stdM('#07070C'), x + dx, x + dx + 0.06, 0, 0.14, dz, dz + 0.06);
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.34), stdM('#00a8c0', { roughness: 0.9 })); pil.position.set(x - 0.22, 0.62, -0.72); pil.rotation.z = 0.25; G.add(pil);
    box(G, stdM('#2a0a3a', { roughness: 1 }), x - 0.3, x + 0.34, SEAT, SEAT + 0.03, -0.95, -0.55); }
  // la mesita con latas, papas y el control
  { const x = x0 + 1.0, z = -0.85; box(G, stdM('#0a0a10', { metalness: 0.3, roughness: 0.3 }), x - 0.32, x + 0.32, 0.36, 0.4, z - 0.25, z + 0.25); for (const [dx, dz] of [[-0.28, -0.21], [0.26, -0.21], [-0.28, 0.19], [0.26, 0.19]]) box(G, stdM('#2a2a34'), x + dx, x + dx + 0.03, 0, 0.36, z + dz, z + dz + 0.03);
    for (let k = 0; k < 4; k++) { const can = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.12, 14), stdM(['#00E5FF', '#FF006E', '#c8ff00', '#00E5FF'][k], { metalness: 0.7, roughness: 0.3 })); can.position.set(x - 0.2 + k * 0.1, k === 3 ? 0.43 : 0.46, z + (k % 2 ? 0.1 : -0.06)); if (k === 3) { can.rotation.z = Math.PI / 2; } G.add(can); }
    const bag = box(G, stdM('#FFB703', { roughness: 0.6, metalness: 0.3 }), x + 0.12, x + 0.3, 0.4, 0.43, z - 0.2, z + 0.02); bag.rotation.y = 0.3; box(G, stdM('#111'), x - 0.05, x + 0.1, 0.4, 0.42, z + 0.12, z + 0.17); }
  // la lámpara de pie detrás del sofá y la planta
  { rod(G, metalM, V3(x0 - 0.95, 0, -1.55), V3(x0 - 0.95, 1.75, -1.55), 0.015, 6); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.26, 24, 1, true), stdM('#00E5FF', { side: THREE.DoubleSide, emissive: col('#00a8c0'), emissiveIntensity: 0.6 })); sh.position.set(x0 - 0.95, 1.82, -1.55); G.add(sh); glowSprite(G, x0 - 0.95, 1.72, -1.55, 1.6, '#00E5FF', 0.35); cyl(G, stdM('#111'), x0 - 0.95, 0, 0.03, -1.55, 0.16, 0.16, 20);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.36, 18), stdM('#F5F0E8')); pot.position.set(x0 - 2.7, 0.18, -1.7); G.add(pot); for (let k = 0; k < 10; k++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), stdM('#1a5a3a', { roughness: 0.8 })); lf.scale.set(0.45, 1.5, 0.2); lf.position.set(x0 - 2.7 + 0.13 * Math.cos(k * 0.63), 0.62 + 0.08 * (k % 3), -1.7 + 0.13 * Math.sin(k * 0.63)); lf.rotation.set(0.3 * Math.sin(k), k * 0.63, 0.4 * Math.cos(k * 1.3)); G.add(lf); } }
  // EL ESCRITORIO: la laptop (feed de redes), el cuaderno METAS abierto, la lámpara magenta, la taza, el bote de basura
  { const x = x0 + 2.9, wd = stdM('#120c16', { roughness: 0.4, metalness: 0.2 });
    box(G, wd, x - 0.32, x + 0.32, 0.72, 0.76, -0.62, 0.62); for (const dz of [-0.58, 0.54]) for (const dx of [-0.28, 0.24]) box(G, stdM('#2a2a34', { metalness: 0.6 }), x + dx, x + dx + 0.04, 0, 0.72, dz, dz + 0.04);
    // laptop: base y tapa que mira hacia el héroe (-x)
    box(G, stdM('#b8b8c4', { metalness: 0.8, roughness: 0.25 }), x - 0.2, x + 0.08, 0.76, 0.78, -0.48, -0.08);
    { const [c, g] = canvas(256, 170); LAPTOP_C = { c, g, t: cvTex(c), last: null }; const lid = new THREE.Group(); lid.position.set(x + 0.08, 0.78, -0.28); lid.rotation.z = 0.3; G.add(lid); box(lid, stdM('#b8b8c4', { metalness: 0.8, roughness: 0.25 }), 0, 0.012, 0, 0.27, -0.2, 0.2);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.25), new THREE.MeshBasicMaterial({ map: LAPTOP_C.t, toneMapped: false })); sc.rotation.y = -Math.PI / 2; sc.position.set(-0.002, 0.135, 0); lid.add(sc); glowSprite(G, x - 0.05, 0.92, -0.28, 0.9, '#FF006E', 0.25); }
    // el cuaderno METAS: la página derecha (lista de metas) fija; la tapa izquierda (portada dorada) gira sobre el lomo y lo cierra
    { const page = flatTex((g, w, h) => { g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(7,7,12,0.15)'; g.lineWidth = 2; for (let y = 50; y < h; y += 28) { g.beginPath(); g.moveTo(10, y); g.lineTo(w - 10, y); g.stroke(); } g.fillStyle = '#07070C'; g.font = '900 34px "DejaVu Sans"'; g.fillText('METAS', 20, 38); g.font = '700 22px "DejaVu Sans"'; ['☐ gym 4x', '☐ leer 20 pág', '☐ mi proyecto', '☐ ahorrar'].forEach((s, k) => g.fillText(s, 20, 76 + k * 34)); }, 256, 220);
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.22), new THREE.MeshStandardMaterial({ map: page, roughness: 0.9 })); pm.rotation.x = -Math.PI / 2; pm.rotation.z = Math.PI / 2; pm.position.set(NOTE_P.x + 0.11, NOTE_P.y + 0.002, NOTE_P.z); G.add(pm);
      const cover = flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ffd86a'); gr.addColorStop(1, '#b87800'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#07070C'; g.font = '900 44px "DejaVu Sans"'; g.textAlign = 'center'; g.fillText('METAS', w / 2, h / 2 + 4); g.font = '700 22px "DejaVu Sans"'; g.fillText('2026', w / 2, h / 2 + 40); }, 256, 220);
      NOTE_LID = new THREE.Group(); NOTE_LID.position.set(NOTE_P.x, NOTE_P.y + 0.004, NOTE_P.z); G.add(NOTE_LID);
      // tapa: por fuera la portada dorada METAS (boca abajo mientras está abierto), por dentro una hoja crema rayada
      const lm = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.22), new THREE.MeshStandardMaterial({ map: cover, roughness: 0.5, metalness: 0.3 })); lm.rotation.x = Math.PI / 2; lm.rotation.z = -Math.PI / 2; lm.position.set(-0.11, -0.001, 0); NOTE_LID.add(lm);
      const inside = flatTex((g, w, h) => { g.fillStyle = '#efe8da'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(7,7,12,0.15)'; g.lineWidth = 2; for (let y = 50; y < h; y += 28) { g.beginPath(); g.moveTo(10, y); g.lineTo(w - 10, y); g.stroke(); } g.fillStyle = 'rgba(255,0,110,0.8)'; g.font = '700 26px "DejaVu Sans"'; g.fillText('¡este año sí!', 24, 110); }, 256, 220);
      const im = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.22), new THREE.MeshStandardMaterial({ map: inside, roughness: 0.9 })); im.rotation.x = -Math.PI / 2; im.rotation.z = Math.PI / 2; im.position.set(-0.11, 0.001, 0); NOTE_LID.add(im); }
    // la lámpara de escritorio magenta y la taza
    rod(G, stdM('#FF006E'), V3(x + 0.24, 0.76, -0.55), V3(x + 0.12, 1.2, -0.5), 0.012, 6); { const sh = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.13, 18, 1, true), stdM('#FF006E', { side: THREE.DoubleSide })); sh.position.set(x + 0.08, 1.18, -0.48); sh.rotation.z = 0.7; G.add(sh); glowSprite(G, x + 0.04, 1.1, -0.48, 0.8, '#ff6aa8', 0.35); }
    { const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 16), stdM('#F5F0E8')); mug.position.set(x + 0.15, 0.81, 0.15); G.add(mug); }
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.38, 18, 1, true), stdM('#2a2a34', { side: THREE.DoubleSide, metalness: 0.5 })); bin.position.set(x0 + 2.75, 0.19, -1.15); G.add(bin);
    for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 1), stdM('#F5F0E8', { flatShading: true })); m.position.set(x0 + 2.75 + 0.08 * Math.cos(k * 1.3), 0.4 + 0.03 * (k % 2), -1.15 + 0.08 * Math.sin(k * 1.3)); G.add(m); } }
  // LA LÁMPARA DE INTERROGATORIO (cae del techo en «¡rápido!»)
  { ILAMP = new THREE.Group(); ILAMP.position.set(ILAMP_X, 1.86, 0.0); G.add(ILAMP);
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.26, 28, 1, true), stdM('#3a3e48', { metalness: 0.8, roughness: 0.35, side: THREE.DoubleSide })); sh.position.y = 0.0; ILAMP.add(sh);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.08, 16), stdM('#2a2e38', { metalness: 0.8 })); top.position.y = 0.16; ILAMP.add(top);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), new THREE.MeshStandardMaterial({ color: col('#fffbe8'), emissive: col('#fff0c8'), emissiveIntensity: 3 })); bulb.position.y = -0.1; ILAMP.add(bulb);
    rod(ILAMP, stdM('#08080a'), V3(0, 0.2, 0), V3(0, 4.0, 0), 0.008, 4);
    ILAMP.userData = { bulb, glow: glowSprite(G, 0, 0, 0, 1.8, '#fff4d8', 0.8), halo: glowSprite(G, 0, 0, 0, 0.5, '#ffffff', 0.9) }; }
  for (const c of ['#fff4d8', '#FF006E']) RM_BEAMS.push(beam(G, c));
}
const rmMag = plight(ROOM_G, '#FF006E', 0, 9, ROOM_X - 2.0, 2.6, 1.2), rmCyan = plight(ROOM_G, '#00E5FF', 0, 9, ROOM_X + 3.4, 2.2, 1.4), rmWin = plight(ROOM_G, '#ff3a8a', 0, 6, ROOM_X + 1.0, 1.8, R_BACK + 0.6),
  rmPhone = plight(ROOM_G, '#7dff9a', 0, 2.5, 0, 1, 0), rmLamp = plight(ROOM_G, '#fff4d8', 0, 6, ILAMP_X, 1.4, 0.1), rmDesk = plight(ROOM_G, '#ff6aa8', 0, 3, ROOM_X + 2.97, 1.05, -0.45);
// ================================================================== EL BACKSTAGE DEL CARTEL (desde el DROP): set de cine; al frente el cartel publicitario «CAPÍTULO 20 · FILTRO» (atardecer, palmeras,
// el deportivo, el que posa, marco de focos); detrás la verdad: bastidores de madera, puntales y sacos de arena, facturas rojas DEUDAS pegadas con cinta,
// la pila de FRACASOS, la bolsa de dinero «PAGÓ: PAPÁ»; alrededor: focos de cine en sus pies, la cámara en trípode, cajas de manzana y cables
const BACK_G = new THREE.Group(); scene.add(BACK_G);
const BX = BACK_X, HX_B = BACK_X + 2.65, HZ_B = 1.5;
const BB = { x0: BX - 2.3, x1: BX + 2.3, y0: 0.62, y1: 3.4 };          // el cartel (cara al frente en z = 0)
const SIGN_P = V3(BX, 3.78, 0.02), PILE_P = V3(BX + 0.95, 0, -1.0), BAG_P = V3(BX - 1.35, 0, -1.05);
const BULBS = [], INVOICES = [], BK_BEAMS = []; let BOARD_FACE = null, BOARD_SIGN = null;
{
  const G = BACK_G, x0 = BX;
  // piso de estudio negro con marcas de cinta, telón negro al fondo
  const conc = flatTex((g, w, h) => { g.fillStyle = '#16161c'; g.fillRect(0, 0, w, h); const r = mulberry32(31); for (let k = 0; k < 3000; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '80,80,90'},${0.05 + r() * 0.15})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } }, 512, 512);
  conc.wrapS = conc.wrapT = THREE.RepeatWrapping; conc.repeat.set(6, 4);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), stdM('#ffffff', { map: conc, roughness: 0.55, metalness: 0.15 })); fl.rotation.x = -Math.PI / 2; fl.position.set(x0, 0, -1); G.add(fl);
  for (const [x, z, ry] of [[HX_B, HZ_B, 0], [HX_B + 0.25, HZ_B, Math.PI / 2], [x0 - 0.6, 1.0, 0.3]]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.05), basic(col('#FFB703'))); t.rotation.x = -Math.PI / 2; t.rotation.z = ry; t.position.set(x, 0.003, z); G.add(t); }
  { const cur = flatTex((g, w, h) => { for (let x = 0; x < w; x++) { const s = 0.5 + 0.5 * Math.sin(x / w * Math.PI * 60); const c = Math.round(8 + 14 * s); g.fillStyle = `rgb(${c},${c},${c + 4})`; g.fillRect(x, 0, 1, h); } }, 512, 64);
    box(G, stdM('#ffffff', { map: cur, roughness: 1 }), x0 - 9, x0 + 9, 0, 7, -5.0, -4.8); box(G, stdM('#ffffff', { map: cur, roughness: 1 }), x0 - 7.2, x0 - 7.0, 0, 7, -4.8, 4); }
  // EL CARTEL: la cara pintada (atardecer perfecto)
  BOARD_FACE = flatTex((g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a0a4a'); gr.addColorStop(0.35, '#c8106a'); gr.addColorStop(0.62, '#ff7a2a'); gr.addColorStop(0.7, '#ffcf6a'); gr.addColorStop(0.71, '#1a6a8a'); gr.addColorStop(1, '#0a2a4a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,240,200,0.95)'; g.beginPath(); g.arc(w * 0.62, h * 0.62, 80, Math.PI, 0); g.fill();
    g.fillStyle = 'rgba(255,220,160,0.35)'; for (let k = 0; k < 8; k++) g.fillRect(w * 0.62 - 90 + k * 6, h * 0.72 + k * 12, 180 - k * 12, 5);
    // palmeras
    const palm = (x, y, s) => { g.strokeStyle = '#120818'; g.lineWidth = 14 * s; g.beginPath(); g.moveTo(x, h * 0.92); g.quadraticCurveTo(x + 30 * s, y + 120 * s, x + 10 * s, y); g.stroke(); g.fillStyle = '#120818'; for (let k = 0; k < 7; k++) { const a = -Math.PI + k * Math.PI / 6; g.beginPath(); g.ellipse(x + 10 * s + Math.cos(a) * 70 * s, y + Math.sin(a) * 30 * s + 20 * s, 80 * s, 14 * s, a, 0, 7); g.fill(); } };
    palm(90, 170, 1.2); palm(950, 140, 1.3); palm(820, 260, 0.8);
    // el deportivo rojo
    g.save(); g.translate(560, 520); g.fillStyle = '#FF1E27'; g.strokeStyle = '#07070C'; g.lineWidth = 8; g.beginPath(); g.moveTo(-230, 40); g.lineTo(-210, -10); g.lineTo(-90, -30); g.lineTo(-30, -75); g.lineTo(90, -78); g.lineTo(170, -30); g.lineTo(240, -15); g.lineTo(250, 40); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#1a2a3a'; g.beginPath(); g.moveTo(-20, -66); g.lineTo(80, -68); g.lineTo(140, -32); g.lineTo(-70, -30); g.closePath(); g.fill(); g.fillStyle = '#07070C'; for (const x of [-140, 160]) { g.beginPath(); g.arc(x, 40, 42, 0, 7); g.fill(); g.fillStyle = '#c8c8d0'; g.beginPath(); g.arc(x, 40, 18, 0, 7); g.fill(); g.fillStyle = '#07070C'; }
    g.fillStyle = '#fff4c0'; g.fillRect(222, -12, 22, 10); g.restore();
    // el que posa (lentes oscuros, brazos cruzados) y el «♥ 98.4K»
    g.save(); g.translate(300, 430); g.strokeStyle = '#07070C'; g.lineWidth = 14; g.lineCap = 'round'; g.fillStyle = '#F5F0E8'; g.beginPath(); g.arc(0, -150, 42, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#07070C'; g.fillRect(-34, -164, 68, 18);
    g.beginPath(); g.moveTo(0, -108); g.lineTo(4, 30); g.moveTo(4, 30); g.lineTo(-30, 140); g.moveTo(4, 30); g.lineTo(44, 140); g.moveTo(-40, -50); g.lineTo(46, -50); g.moveTo(0, -90); g.lineTo(-40, -50); g.moveTo(0, -90); g.lineTo(46, -50); g.stroke(); g.restore();
    g.fillStyle = 'rgba(7,7,12,0.65)'; rrect(g, 40, 40, 260, 70, 35); g.fill(); g.fillStyle = '#FF006E'; g.font = '900 46px "DejaVu Sans"'; g.fillText('♥ 98.4K', 62, 92);
    g.fillStyle = '#F5F0E8'; g.font = 'italic 700 54px "Liberation Serif"'; g.textAlign = 'right'; g.fillText('vida perfecta ✨', w - 40, 92);
    g.fillStyle = 'rgba(255,255,255,0.9)'; const r = mulberry32(5); for (let k = 0; k < 26; k++) { const x = r() * w, y = r() * h * 0.6, s = 3 + r() * 7; g.beginPath(); g.moveTo(x, y - s * 2); g.lineTo(x + s * 0.5, y - s * 0.5); g.lineTo(x + s * 2, y); g.lineTo(x + s * 0.5, y + s * 0.5); g.lineTo(x, y + s * 2); g.lineTo(x - s * 0.5, y + s * 0.5); g.lineTo(x - s * 2, y); g.lineTo(x - s * 0.5, y - s * 0.5); g.fill(); }
  }, 1024, 620);
  { const w = BB.x1 - BB.x0, h = BB.y1 - BB.y0, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: BOARD_FACE, roughness: 0.55, emissive: col('#ffffff'), emissiveMap: BOARD_FACE, emissiveIntensity: 0.35 })); m.position.set(x0, (BB.y0 + BB.y1) / 2, 0.005); G.add(m); BOARD_FACE.mesh = m;
    // el marco negro y los focos de marquesina alrededor
    const fm = stdM('#0a0a10', { metalness: 0.4, roughness: 0.4 });
    box(G, fm, BB.x0 - 0.12, BB.x1 + 0.12, BB.y1, BB.y1 + 0.12, -0.04, 0.06); box(G, fm, BB.x0 - 0.12, BB.x1 + 0.12, BB.y0 - 0.12, BB.y0, -0.04, 0.06); box(G, fm, BB.x0 - 0.12, BB.x0, BB.y0, BB.y1, -0.04, 0.06); box(G, fm, BB.x1, BB.x1 + 0.12, BB.y0, BB.y1, -0.04, 0.06);
    const bm = new THREE.MeshStandardMaterial({ color: col('#fff4d0'), emissive: col('#ffcf70'), emissiveIntensity: 2.2 });
    const add = (x, y) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), bm); b.position.set(x, y, 0.08); G.add(b); BULBS.push(b); };
    for (let k = 0; k <= 22; k++) { const x = lerp(BB.x0 - 0.06, BB.x1 + 0.06, k / 22); add(x, BB.y1 + 0.06); add(x, BB.y0 - 0.06); }
    for (let k = 1; k < 13; k++) { const y = lerp(BB.y0 - 0.06, BB.y1 + 0.06, k / 13); add(BB.x0 - 0.06, y); add(BB.x1 + 0.06, y); }
    for (let k = 0; k < 6; k++) glowSprite(G, lerp(BB.x0, BB.x1, k / 5), BB.y1 + 0.06, 0.2, 1.0, '#ffcf70', 0.3);
    // el letrero de neón encima
    BOARD_SIGN = neonSign(G, 'CAPÍTULO 20 · FILTRO', SIGN_P.x, SIGN_P.y, SIGN_P.z, 3.6, 0.5, '#FF006E', 78);
    box(G, fm, SIGN_P.x - 1.9, SIGN_P.x + 1.9, SIGN_P.y - 0.3, SIGN_P.y + 0.3, -0.06, -0.01);
    // la espalda del cartel: triplay con vetas
    const ply = flatTex((g, w, h) => { g.fillStyle = '#a8865a'; g.fillRect(0, 0, w, h); const r = mulberry32(14); for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(${90 + r() * 40},${60 + r() * 30},${30 + r() * 20},${0.2 + r() * 0.3})`; g.fillRect(0, y, w, 2); } g.strokeStyle = 'rgba(40,24,10,0.6)'; g.lineWidth = 3; for (let x = 0; x < w; x += w / 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.fillStyle = 'rgba(20,10,5,0.4)'; g.font = '900 40px "DejaVu Sans"'; g.fillText('PROP 20 — NO TOCAR', 40, h - 30); }, 1024, 620);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.24, h + 0.24), stdM('#ffffff', { map: ply, roughness: 0.9 })); back.rotation.y = Math.PI; back.position.set(x0, (BB.y0 + BB.y1) / 2, -0.045); G.add(back); }
  // bastidores (montantes y travesaños 2x4), puntales diagonales con sacos de arena
  { const wd = stdM('#c8a070', { roughness: 0.8 });
    for (const dx of [-2.2, -1.1, 0, 1.1, 2.2]) { box(G, wd, x0 + dx - 0.04, x0 + dx + 0.04, 0, BB.y1 + 0.1, -0.15, -0.05);
      rod(G, wd, V3(x0 + dx, 2.7, -0.12), V3(x0 + dx, 0.02, -1.7), 0.035, 6);
      const sb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), stdM('#3a3a2a', { roughness: 1 })); sb.scale.set(1.2, 0.45, 0.8); sb.position.set(x0 + dx + 0.18, 0.08, -1.6); G.add(sb); }
    for (const y of [0.62, 2.0, 3.35]) box(G, wd, BB.x0, BB.x1, y - 0.04, y + 0.04, -0.15, -0.05);
    // cinta gris en cruz y cables
    for (let k = 0; k < 4; k++) { const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(V3(x0 - 2.5 + 5 * u, 0.015, -0.6 - k * 0.5 + 0.2 * Math.sin(u * 6 + k))); } G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.012, 6), stdM('#050506'))); } }
  // LAS FACTURAS ROJAS (DEUDAS) pegadas detrás con cinta
  { const inv = (title, amt, stamp) => flatTex((g, w, h) => { g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, w, h); g.fillStyle = '#07070C'; g.font = '900 34px "DejaVu Sans"'; g.fillText(title, 18, 46); g.font = '700 20px "DejaVu Sans Mono"'; for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(7,7,12,0.5)'; g.fillRect(18, 70 + k * 24, 150 + (k * 47) % 80, 8); } g.fillStyle = '#FF1E27'; g.font = '900 40px "DejaVu Sans"'; g.fillText(amt, 18, 230);
      g.save(); g.translate(w * 0.62, h * 0.5); g.rotate(-0.35); g.strokeStyle = '#FF1E27'; g.lineWidth = 8; g.strokeRect(-110, -36, 220, 72); g.fillStyle = '#FF1E27'; g.font = '900 40px "DejaVu Sans"'; g.textAlign = 'center'; g.fillText(stamp, 0, 14); g.restore(); }, 300, 260);
    [['DEUDA', '-$48.000', 'VENCIDO', -1.55, 2.55, 0.12], ['PRÉSTAMO', '-$20.000', 'IMPAGO', -0.55, 2.4, -0.1], ['TARJETA', '-$12.300', 'MOROSO', 0.4, 2.62, 0.08], ['ALQUILER', '-$3.900', 'VENCIDO', -1.65, 1.45, -0.06], ['LEASING', 'AUTO $199/HR', 'DEUDA', 0.55, 1.35, 0.1]].forEach(([a, b, c, dx, y, rot]) => {
      const m = plane(G, inv(a, b, c), 0.62, 0.54, x0 + dx, y, -0.16, Math.PI, true); m.rotation.z = rot; INVOICES.push(m);
      for (const s of [-1, 1]) { const tp = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.05), basic(col('#c8c8c0'))); tp.rotation.y = Math.PI; tp.position.set(x0 + dx + s * 0.25, y + 0.27, -0.165); tp.rotation.z = 0.5 * s; G.add(tp); } }); }
  // LA PILA DE FRACASOS: bolas de papel, hojas con FRACASO, la caja PROYECTOS FALLIDOS, el trofeo roto
  { const pm = stdM('#efe8da', { roughness: 1, flatShading: true }), r = mulberry32(23);
    for (let k = 0; k < 30; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06 + r() * 0.04, 1), pm); const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.6; m.position.set(PILE_P.x + Math.cos(a) * d, 0.06 + (0.6 - d) * 0.35 * r(), PILE_P.z + Math.sin(a) * d * 0.7); G.add(m); }
    const fz = flatTex((g, w, h) => { g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, w, h); g.fillStyle = '#FF1E27'; g.font = '900 46px "DejaVu Sans"'; g.textAlign = 'center'; g.fillText('FRACASO', w / 2, h / 2 + 14); g.strokeStyle = '#FF1E27'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); }, 300, 120);
    for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.2), new THREE.MeshStandardMaterial({ map: fz, roughness: 0.9, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2 + 0.2 * (k % 2); m.rotation.z = Math.PI + (k - 1.5) * 0.5; m.position.set(PILE_P.x - 0.35 + k * 0.25, 0.1 + 0.05 * k, PILE_P.z + 0.35 - (k % 2) * 0.3); G.add(m); }
    const bx = new THREE.Group(); bx.position.set(PILE_P.x + 0.75, 0, PILE_P.z - 0.35); bx.rotation.y = 0.4; G.add(bx); box(bx, stdM('#a07a4a', { roughness: 0.95 }), -0.35, 0.35, 0, 0.42, -0.25, 0.25);
    plane(bx, labelTex([{ t: 'PROYECTOS', size: 60, y: 50, c: '#07070C' }, { t: 'FALLIDOS', size: 60, y: 116, c: '#FF1E27' }], 512, 160, {}), 0.6, 0.19, 0, 0.27, -0.255, Math.PI, false);
    const tro = goldM; cyl(G, tro, PILE_P.x - 0.55, 0, 0.08, PILE_P.z - 0.4, 0.1, 0.1, 16); const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.05, 0.18, 16, 1, true), tro); cup.position.set(PILE_P.x - 0.4, 0.12, PILE_P.z - 0.35); cup.rotation.z = 1.3; G.add(cup); }
  // LA BOLSA DE DINERO «PAGÓ: PAPÁ»
  { const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(new THREE.Vector2(0.02 + 0.36 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - 0.35 * u), u * 0.72)); }
    const bag = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), stdM('#8a6a3a', { roughness: 0.95 })); bag.position.copy(BAG_P); G.add(bag);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 8, 16), stdM('#c8a040', { metalness: 0.7 })); tie.rotation.x = Math.PI / 2; tie.position.set(BAG_P.x, 0.7, BAG_P.z); G.add(tie);
    const ds = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: labelTex([{ t: '$', size: 220, y: 140, c: '#FFB703' }], 256, 256, { bg: 'rgba(0,0,0,0)' }), transparent: true, toneMapped: false })); ds.rotation.y = Math.PI; ds.position.set(BAG_P.x, 0.3, BAG_P.z - 0.37); G.add(ds);
    for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 16), goldM); c.position.set(BAG_P.x + 0.25 + 0.08 * Math.cos(k), 0.006 + 0.012 * (k % 3), BAG_P.z - 0.2 + 0.08 * Math.sin(k * 2)); G.add(c); }
    const tag = plane(G, labelTex([{ t: 'PAGÓ:', size: 54, y: 52, c: '#07070C' }, { t: 'PAPÁ', size: 78, y: 128, c: '#FF1E27' }], 320, 170, { bg: '#F5F0E8' }), 0.36, 0.19, BAG_P.x - 0.12, 0.62, BAG_P.z - 0.36, Math.PI, false); tag.rotation.z = -0.2; }
  // los focos de cine en sus pies (iluminan la cara del cartel), la cámara en trípode, cajas de manzana
  for (const [x, z, ry] of [[x0 - 3.6, 1.6, -2.4], [x0 + 3.9, -0.6, 2.2]]) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g);
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; rod(g, metalM, V3(0, 0.6, 0), V3(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45), 0.016, 6); } rod(g, metalM, V3(0, 0, 0), V3(0, 2.4, 0), 0.022, 6);
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.4, 20), stdM('#1a1c22', { metalness: 0.6 })); hd.rotation.x = Math.PI / 2; hd.position.set(0, 2.5, 0.1); g.add(hd);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.21, 24), basic(col('#fff4d8'))); lens.position.set(0, 2.5, 0.31); g.add(lens); for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), stdM('#0a0a0e', { side: THREE.DoubleSide })); d.position.set(s * 0.33, 2.5, 0.36); d.rotation.y = s * 0.6; g.add(d); } }
  { const tp = V3(x0 - 1.9, 1.45, 1.9); for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + 0.3; rod(G, metalM, tp.clone().add(V3(0, -0.15, 0)), V3(tp.x + Math.cos(a) * 0.4, 0, tp.z + Math.sin(a) * 0.4), 0.016, 6); }
    const cm = new THREE.Group(); cm.position.copy(tp); cm.rotation.y = 0.9; G.add(cm); box(cm, stdM('#1a1c22', { metalness: 0.6 }), -0.18, 0.18, -0.12, 0.12, -0.12, 0.12); const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.22, 20), stdM('#0a0a0e', { metalness: 0.6 })); ln.rotation.z = Math.PI / 2; ln.position.set(-0.29, 0, 0); cm.add(ln); const tl = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), basic(col('#FF1E27'))); tl.position.set(-0.1, 0.14, 0.08); cm.add(tl); }
  for (const [x, z, h] of [[x0 + 2.6, -1.6, 0.3], [x0 + 2.75, -1.5, 0.15], [x0 - 3.0, -1.2, 0.3]]) { const ab = new THREE.Group(); ab.position.set(x, h > 0.2 ? 0 : 0.3, z); G.add(ab); box(ab, stdM('#b88a52', { roughness: 0.9 }), -0.25, 0.25, 0, 0.3, -0.15, 0.15); }
  for (const c of ['#fff4d8', '#ffcf70']) BK_BEAMS.push(beam(G, c));
}
const bkFront = plight(BACK_G, '#ffcf9a', 0, 12, BX - 1.0, 2.6, 3.2), bkMag = plight(BACK_G, '#FF006E', 0, 9, BX, 3.6, 1.0), bkCyan = plight(BACK_G, '#00E5FF', 0, 10, BX + 3.4, 2.4, 2.4),
  bkBack = plight(BACK_G, '#b8c8ff', 0, 8, BX - 0.4, 2.6, -2.2), bkWork = plight(BACK_G, '#ffe0b0', 0, 5, BX + 0.6, 1.2, -1.6);
// ================================================================== LA PISTA NOCTURNA (el cierre): tartán, carriles, gradas, torres de focos magenta/cian, vallas TÚ vs TÚ, las pantallas gigantes del feed falso
// (se apagan en «apaga la envidia»), las marcas DÍA 1 … DÍA 30, la cinta de meta TU CARRERA y el marcador +1 %
const TRACK_G = new THREE.Group(); scene.add(TRACK_G);
const RUN_STRIDE = 0.8, FIN_X = TRACK_X + 41.7, SH_LANE = -1.2;
const FLOODS = [], SCREENS = []; let TAPE = null, TRACK_LED = null;
const tartanTex = (() => { const [c, g] = canvas(512, 512), r = mulberry32(5); g.fillStyle = '#6a1a2e'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '30,6,14' : '150,50,80'},${r() * 0.25})`; g.fillRect(r() * 512, r() * 512, 2, 2); } return cvTex(c, [80, 2]); })();
const seatTex = (() => { const [c, g] = canvas(256, 256), r = mulberry32(9); g.fillStyle = '#0e0c18'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 16) { g.fillStyle = r() < 0.08 ? '#c8c8d0' : r() < 0.5 ? '#3a0a2a' : '#0a2a3a'; g.fillRect(x + 2, y + 8, 12, 18); } return cvTex(c, [60, 3]); })();
{
  const X0 = TRACK_X - 30, L = 160;
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(L, 40), stdM('#0e2418', { roughness: 1 })); grass.rotation.x = -Math.PI / 2; grass.position.set(X0 + L / 2, -0.005, -12); TRACK_G.add(grass);
  const near = new THREE.Mesh(new THREE.PlaneGeometry(L, 10), stdM('#14141c', { roughness: 0.9 })); near.rotation.x = -Math.PI / 2; near.position.set(X0 + L / 2, -0.004, 6); TRACK_G.add(near);
  const track = new THREE.Mesh(new THREE.PlaneGeometry(L, 3.6), stdM('#ffffff', { map: tartanTex, roughness: 0.75 })); track.rotation.x = -Math.PI / 2; track.position.set(X0 + L / 2, 0.0, -0.6); TRACK_G.add(track);
  const lineM = new THREE.MeshBasicMaterial({ color: col('#e8e4dc'), toneMapped: false });
  for (const z of [1.2, 0.6, -0.6, -1.8, -2.4]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.05), lineM); l.rotation.x = -Math.PI / 2; l.position.set(X0 + L / 2, 0.003, z); TRACK_G.add(l); }
  // marcas DÍA 1 … DÍA 30 en el carril
  [1, 5, 10, 15, 20, 25, 30].forEach((d, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.42), basic(col('#ffffff'), { map: labelTex([{ t: `DÍA ${d}`, size: 120, y: 110, c: '#e8e4dc' }], 512, 200), transparent: true })); m.rotation.x = -Math.PI / 2; m.position.set(TRACK_X + 1 + k * 7, 0.004, 0.9); TRACK_G.add(m); });
  // vallas publicitarias
  const ads = [['TÚ vs TÚ', '#FF006E', '#F5F0E8'], ['+1% HOY', '#00E5FF', '#07070C'], ['SIN FILTROS', '#07070C', '#00E5FF'], ['TU CARRERA', '#FFB703', '#07070C'], ['JUEGA TU PARTIDO', '#07070C', '#FF006E']];
  for (let k = 0; k < 40; k++) { const [t, bg, fg] = ads[k % 5]; const m = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.8), stdM('#ffffff', { map: labelTex([{ t, size: t.length > 12 ? 82 : 120, y: 105, c: fg }], 768, 160, { bg }), roughness: 0.8, emissive: col('#ffffff'), emissiveMap: null, emissiveIntensity: 0 })); m.material.emissiveMap = m.material.map; m.material.emissiveIntensity = 0.35; m.position.set(X0 + k * 4, 0.42, -3.2); TRACK_G.add(m); box(TRACK_G, stdM('#111'), X0 - 1.9 + k * 4, X0 + 1.9 + k * 4, 0, 0.02, -3.25, -3.15); }
  // gradas y techo de la tribuna
  for (let s = 0; s < 9; s++) box(TRACK_G, stdM('#ffffff', { map: seatTex, roughness: 0.8 }), X0, X0 + L, 0.8 + s * 0.6, 1.4 + s * 0.6, -6 - s * 0.8, -5.2 - s * 0.8);
  box(TRACK_G, stdM('#08080e'), X0, X0 + L, 0, 0.8, -6, -3.6);
  box(TRACK_G, stdM('#08080e'), X0, X0 + L, 6.2, 9.5, -14, -12.6);
  box(TRACK_G, neonM('#FF006E'), X0, X0 + L, 0.78, 0.82, -3.62, -3.58);
  // torres de focos (magenta y cian)
  [-18, 8, 34, 60, 86].map((d) => TRACK_X + d).forEach((x, n) => {
    rod(TRACK_G, stdM('#2a2e38', { metalness: 0.7, roughness: 0.4 }), V3(x, 0, -13), V3(x, 16, -13), 0.25, 8);
    box(TRACK_G, stdM('#1a1c22'), x - 1.6, x + 1.6, 15.6, 17.4, -13.3, -12.9);
    const c = n % 2 ? '#00E5FF' : '#FF006E';
    const g = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) g.push(glowSprite(TRACK_G, x - 1.2 + i * 0.8, 16.0 + j * 0.8, -12.7, 1.6, j ? c : '#f0f4ff', 0.8));
    const cone = new THREE.Mesh(new THREE.ConeGeometry(7, 18, 32, 1, true), new THREE.MeshBasicMaterial({ color: col(c), transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    cone.position.set(x, 8, -6); cone.rotation.x = -0.35; cone.renderOrder = 3; TRACK_G.add(cone);
    FLOODS.push({ x, g, cone });
  });
  // LAS PANTALLAS GIGANTES DEL FEED FALSO (formato vertical, sobre las gradas): se apagan en «apaga la envidia»
  const feed = (k) => flatTex((g, w, h) => {
    const P = [['#ff7a2a', '#8a0a5a', '♥ 1.2M', '@lujo.diario'], ['#00E5FF', '#0a2a6a', '♥ 870K', '@cuerpo.filtro'], ['#ffcf6a', '#c8106a', '♥ 2.4M', '@millonario19'], ['#FF006E', '#2a0a4a', '♥ 640K', '@vida.perfecta']][k % 4];
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, P[0]); gr.addColorStop(1, P[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(7,7,12,0.85)'; g.fillRect(0, 0, w, 64); g.fillStyle = '#F5F0E8'; g.font = '700 34px "DejaVu Sans"'; g.fillText(P[3], 20, 44);
    g.strokeStyle = '#07070C'; g.lineWidth = 16; g.lineCap = 'round'; g.fillStyle = '#F5F0E8'; const cx = w / 2, cy = h * 0.5; g.beginPath(); g.arc(cx, cy - 120, 46, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#07070C'; g.fillRect(cx - 38, cy - 134, 76, 20);
    g.beginPath(); g.moveTo(cx, cy - 74); g.lineTo(cx, cy + 60); g.lineTo(cx - 40, cy + 170); g.moveTo(cx, cy + 60); g.lineTo(cx + 44, cy + 170); g.moveTo(cx, cy - 40); g.lineTo(cx - 80, cy - 100 - 20 * (k % 2)); g.moveTo(cx, cy - 40); g.lineTo(cx + 80, cy - 10); g.stroke();
    g.fillStyle = 'rgba(7,7,12,0.85)'; g.fillRect(0, h - 90, w, 90); g.fillStyle = '#FF006E'; g.font = '900 52px "DejaVu Sans"'; g.fillText(P[2], 24, h - 28);
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '900 40px "DejaVu Sans"'; g.fillText('✨', w - 80, 120); g.fillText('✨', 40, h * 0.3);
  }, 384, 640);
  for (let k = 0; k < 6; k++) { const x = TRACK_X + 26 + k * 5.2, y = 6.4, z = -9.6;
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.0), new THREE.MeshBasicMaterial({ map: feed(k), toneMapped: false, color: col('#ffffff') })); sc.position.set(x, y, z); TRACK_G.add(sc);
    box(TRACK_G, stdM('#0a0a10', { metalness: 0.5 }), x - 1.32, x + 1.32, y - 2.12, y + 2.12, z - 0.15, z - 0.01); rod(TRACK_G, metalM, V3(x, 0, z - 0.1), V3(x, y - 2.1, z - 0.1), 0.12, 8);
    SCREENS.push({ sc, glow: glowSprite(TRACK_G, x, y, z + 0.4, 6.0, k % 2 ? '#00E5FF' : '#FF006E', 0.3) }); }
  // LA META: postes, la cinta (dos mitades que se rompen) y el arco TU CARRERA
  for (const z of [-2.5, 1.3]) cyl(TRACK_G, stdM('#e8e4dc'), FIN_X, 0, 2.9, z, 0.05, 0.05, 8);
  { const arch = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.55), basic(col('#ffffff'), { map: labelTex([{ t: 'META: TU CARRERA', size: 74, y: 76, c: '#07070C' }], 1024, 140, { bg: '#FFB703' }), side: THREE.DoubleSide })); arch.position.set(FIN_X, 2.65, -0.6); arch.rotation.y = Math.PI / 2; TRACK_G.add(arch);
    const tm = stdM('#FF006E', { roughness: 0.6, emissive: col('#6a0030'), emissiveIntensity: 0.6, side: THREE.DoubleSide }), A = new THREE.Group(), B = new THREE.Group(); A.position.set(FIN_X, 1.1, -2.5); B.position.set(FIN_X, 1.1, 1.3); TRACK_G.add(A, B);
    const la = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 1.9), tm); la.rotation.x = -Math.PI / 2; la.position.z = 0.95; A.add(la); const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 1.9), tm); lb.rotation.x = -Math.PI / 2; lb.position.z = -0.95; B.add(lb);
    TAPE = { A, B }; }
  // el marcador LED (+1 %)
  { const [mc, mg] = canvas(1024, 384); TRACK_LED = { c: mc, g: mg, t: cvTex(mc), last: null }; const sb = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.25), basic(col('#ffffff'), { map: TRACK_LED.t })); sb.position.set(TRACK_X + 40, 11.5, -13.9); TRACK_G.add(sb); box(TRACK_G, stdM('#14161c'), TRACK_X + 36.7, TRACK_X + 43.3, 10.2, 12.8, -14.05, -13.95); }
}
const trKey = new THREE.DirectionalLight(col('#e8f0ff'), 0); trKey.position.set(TRACK_X + 10, 14, 8); trKey.target.position.set(TRACK_X + 20, 0, -1); TRACK_G.add(trKey, trKey.target);
const trMag = plight(TRACK_G, '#FF006E', 0, 14, 0, 3, 2.5), trCyan = plight(TRACK_G, '#00E5FF', 0, 14, 0, 3, -3), trGold = plight(TRACK_G, '#FFB703', 0, 4, 0, 1.2, 0.6);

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

const T = { END: 73.8, POST: 5.95, ROOM2: 13.45, FLIP1: 19.12, INTERRO: 23.6, NADA: 31.08, DROP: 36.02, FLIP2: 51.06, TRACK: 57.4 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['room', 0], ['post', 'POST'], ['room', 'ROOM2'], ['flip1', 'FLIP1'], ['room', 'INTERRO'], ['nada', 'NADA'], ['back', 'DROP'], ['flip2', 'FLIP2'], ['track', 'TRACK']];
function setAt(t) { let s = 'room'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { post: 1, flip1: 1, nada: 1, flip2: 1 };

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
  // T7 E03: la tos del humo venenoso con el celular, el trago entero (la mano a la boca), el pecho «tu capítulo 1», la salida agachada de la carrera, el respiro en la meta
  sitCough: { lean: 30, head: 14, ua_l: 34, fa_l: 104, ua_r: 64, fa_r: 132, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  gulp: { lean: 6, head: 10, ua_l: 10, fa_l: 22, ua_r: 64, fa_r: 140, th_l: -6, sh_l: 0, th_r: 8, sh_r: 0 },
  chest: { lean: -2, head: 6, ua_l: 8, fa_l: 18, ua_r: 40, fa_r: 128, th_l: -8, sh_l: 0, th_r: 8, sh_r: 0 },
  setRun: { lean: 46, head: -16, ua_l: 60, fa_l: 10, ua_r: 56, fa_r: 8, th_l: 70, sh_l: -110, th_r: 30, sh_r: -96 },
  sitLookUp: { lean: -6, head: -24, ua_l: 34, fa_l: 74, ua_r: 30, fa_r: 80, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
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
// ------------------------------------------------------------------ coreografía del héroe (T7 E03): hundido en el sofá con el celular (el humo venenoso, la tos); de pie en el escritorio: se siente basura,
// cierra el cuaderno METAS de un golpe, camina de perfil al sofá y se desploma; el interrogatorio bajo la lámpara; en el backstage del cartel: mira el CAPÍTULO 20, se toca el pecho
// (tu capítulo 1), descubre las deudas y se traga el cartel entero; en la pista nocturna: sale agachado, corre de perfil contra su sombra gris (HACE 30 DÍAS), la adelanta y rompe la meta
const WALK = { plan: null }, RUN = { plan: null }, SHADOW = { plan: null };
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0, phone: 0 });
let WALK_END = 0, SIT_T = 0, RUN_END = 0;
function buildPlans() {
  WALK.plan = walkPlan(EV.steps.walk, DESK_HX, -0.42, () => 0, true);
  WALK_END = WALK.plan.FE[WALK.plan.FE.length - 1].t + 0.05; SIT_T = WALK_END + 0.42;
  RUN.plan = walkPlan(EV.steps.run, TRACK_X, RUN_STRIDE, () => 0, true);
  SHADOW.plan = walkPlan(EV.steps.run, TRACK_X, RUN_STRIDE, () => 0, true);
  RUN_END = RUN.plan.FE[RUN.plan.FE.length - 1].t + 0.1;
  buildShots();
}
// el lado de la pantalla hacia donde mira alguien que mira en la dirección del mundo (dx, dz), según la cámara
function faceW(dx, dz, t, set) { const c = camKeys(t, set, null); const s = dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw); return s >= 0 ? 1 : -1; }
// brillo dorado kintsugi: solo en la pista; nace con la carrera, crece en «+1 %» y explota al adelantar
function kin(t) {
  if (t < T.TRACK) return 0;
  return clamp(0.22 * smooth(prog(t, EV.steps.run[0], EV.steps.run[0] + 1.2)) + 0.38 * smooth(prog(t, EV.uno - 0.2, EV.uno + 0.5)) + 0.4 * smooth(prog(t, EV.ganando - 0.1, EV.ganando + 0.5)));
}
const crackAt = (t) => (t >= T.TRACK ? smooth(prog(t, EV.steps.run[0], EV.uno)) : 0);
// una secuencia de poses: [[t0, pose, fs], ...] con fundidos cortos
function seqPose(t, L, f = 0.22) {
  let p = breathe(PS[L[0][1]], t, 0.4), fs = L[0][2] || 1;
  for (let k = 1; k < L.length; k++) { const [t0, n, s] = L[k]; if (t < t0 - f) break; p = mix(p, breathe(PS[n], t, 0.4), smooth(prog(t, t0 - f, t0))); if (t >= t0 - f * 0.5 && s) fs = s; }
  return { p, fs };
}
// la zancada de carrera con los pies sobre el tartán (z del carril) y un corrimiento dx (la sombra)
function runActor(r, Wp, t, base, swing = 62, z = 0, dx = 0) {
  const Hh = hipOf(Wp, t);
  r.legW.push({ side: 'r', amt: 1, w: V3(Hh.r.x + dx, Hh.r.y, z) }, { side: 'l', amt: 1, w: V3(Hh.l.x + dx, Hh.l.y, z) });
  const ph = Math.PI * (t - Wp.t0) / Wp.per, wk = walking(Wp, t), p = { ...base };
  p.ua_l = lerp(base.ua_l, -swing * Math.sin(ph), wk); p.ua_r = lerp(base.ua_r, swing * Math.sin(ph), wk);
  p.fa_l = base.fa_l + 10 * Math.sin(ph); p.fa_r = base.fa_r - 10 * Math.sin(ph); p.head += 2 * Math.sin(2 * ph);
  return { x: Hh.x + dx, y: Hh.y - 0.03 + 0.03 * Math.abs(Math.sin(ph)), p, wk };
}
const runHipX = (t) => (t < EV.steps.run[0] - 0.1 ? TRACK_X : hipOf(RUN.plan, Math.min(t, RUN_END)).x);
// la sombra va adelante 1.1 m, la alcanzas en «vas ganando» y se queda atrás
const shadowGap = (t) => (t < EV.ganando ? 1.1 * (1 - smooth(prog(t, EV.steps.run[0], EV.ganando))) : -1.9 * Math.pow(prog(t, EV.ganando, EV.carrera + 0.2), 1.4));
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = 0;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  const sit = (xx) => { x = xx; y = SEAT + 0.03; plant(xx + 0.58, 0, z, -0.035, 0.035); };
  if (set === 'room' && t < T.POST) {
    // el gancho: hundido en el sofá, el humo del celular a la cara, la tos en «¡qué gran idea!»
    const q = seqPose(t, [[0, 'sitHoldPh', 1], [EV.idea - 0.15, 'sitCough', 1], [EV.idea + 0.95, 'sitHoldPh', 1], [EV.gratis - 0.1, 'sitDroop', 1]]);
    p = q.p; r.fs = 1; const cg = win(t, EV.idea - 0.1, EV.idea + 0.95, 0.08); p.head += 9 * Math.sin(t * 38) * cg; p.lean += 6 * Math.abs(Math.sin(t * 19)) * cg;
    sit(SOFA_HX); r.phone = 1;
    r.mood = cg > 0.3 ? 'hurt' : t >= EV.gratis - 0.1 ? 'tired' : 'numb';
  } else if (set === 'room' && t < T.FLIP1) {
    if (t < EV.vuelves - 0.05) {
      // de pie en el escritorio: la foto lo hunde; cierra el cuaderno METAS de un golpe
      x = DESK_HX;
      const q = seqPose(t, [[T.ROOM2, 'holdPhone', 1], [EV.basura - 0.1, 'hunch', 1], [EV.cierras - 0.15, 'slamDown', 1], [EV.metas + 0.4, 'hunch', 1]], 0.18);
      p = q.p; r.fs = 1; y = supportDepth(p) + 0.02; plant(x, 0, z, -0.12, 0.12); r.phone = t < EV.basura + 0.4 ? 1 : 0;
      r.mood = t < EV.basura - 0.1 ? 'shock' : t < EV.cierras - 0.15 ? 'hurt' : t < EV.metas + 0.4 ? 'grumpy' : 'tired';
    } else if (t < WALK_END) {
      // camina de perfil (hacia -x) al sofá, arrastrando los pies
      const o = walkActor(r, WALK.plan, t, PS.tiredWalk, z); x = o.x; y = o.y; p = o.p; p.head += 6; r.fs = -1; r.mood = 'tired';
    } else if (t < SIT_T) {
      // se da la vuelta y se desploma en el sofá
      const u = smooth(prog(t, WALK_END, SIT_T)), hw = hipOf(WALK.plan, WALK_END);
      p = mix(PS.tiredWalk, PS.sitDroop, u); x = lerp(hw.x, SOFA_HX, u); y = lerp(hw.y, SEAT + 0.03, easeInOut(u)) + 0.05 * Math.sin(Math.PI * u);
      plant(lerp((hw.r.x + hw.l.x) / 2, SOFA_HX + 0.58, u), 0, z, lerp(-0.08, -0.035, u), lerp(0.08, 0.035, u)); r.fs = u < 0.25 ? -1 : 1; r.mood = 'tired';
    } else {
      const q = seqPose(t, [[SIT_T, 'sitDroop', 1]]); p = q.p; p.head += 6 * smooth(prog(t, EV.vida, EV.vida + 0.6)); r.fs = 1; sit(SOFA_HX); r.mood = 'tired';
    }
  } else if (set === 'room') {
    // el interrogatorio bajo la lámpara
    const q = seqPose(t, [[T.INTERRO, 'sitDroop', 1], [EV.rapido - 0.05, 'sitShock', 1], [EV.contestame + 0.1, 'sitCower', 1], [EV.ultimas, 'sitLookUp', 1], [EV.mejoro - 0.55, 'sitZero', 1], [EV.sil[0] + 0.05, 'sitCower', 1]], 0.16);
    p = q.p; r.fs = 1; sit(SOFA_HX);
    if (t >= EV.ultimas && t < EV.mejoro - 0.55) p.head += 5 * Math.sin(t * 13);
    r.mood = t < EV.rapido - 0.05 ? 'tired' : t < EV.contestame + 0.1 ? 'shock' : t < EV.mejoro - 0.55 ? 'unsure' : t < EV.sil[0] ? 'hurt' : 'numb';
  } else if (set === 'back') {
    // frente al cartel: lo admira, se toca el pecho (su capítulo 1), señala el CAPÍTULO 20, descubre la verdad y se lo traga entero
    x = HX_B; z = HZ_B;
    const q = seqPose(t, [[T.DROP, 'awe'], [EV.capitulo - 0.15, 'chest'], [EV.capitulo20 - 0.25, 'point'], [EV.filtros - 0.1, 'awe'], [EV.deudas - 0.55, 'lookUp'], [EV.deudas - 0.05, 'recoil'], [EV.fracasos - 0.1, 'awe'], [EV.pago - 0.15, 'shrug'], [EV.cartel - 0.2, 'awe'], [EV.tragas - 0.15, 'gulp'], [EV.entero + 0.45, 'frozen']], 0.2);
    p = q.p; r.fs = faceW(-1, 0, t, set);
    if (t >= EV.tragas - 0.05 && t < EV.entero + 0.4) p.head += 7 * Math.sin(t * 24) * win(t, EV.tragas, EV.entero + 0.4, 0.08);
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.12, 0.12);
    r.mood = t < EV.capitulo - 0.15 ? 'excited' : t < EV.capitulo20 - 0.25 ? 'unsure' : t < EV.deudas - 0.55 ? 'hurt' : t < EV.pago - 0.15 ? 'shock' : t < EV.tragas - 0.15 ? 'grumpy' : 'shock';
  } else if (set === 'track') {
    z = 0;
    if (t < EV.steps.run[0] - 0.1) {
      // en posición de salida
      x = TRACK_X; p = breathe(PS.setRun, t, 0.3); y = supportDepth(p) + 0.02; plant(x, 0, z, -0.32, 0.22); r.mood = 'fierce';
    } else if (t < RUN_END) {
      const o = runActor(r, RUN.plan, t, PS.runE, 64, z); x = o.x; y = o.y; p = o.p; p.lean = 16 + 4 * win(t, EV.vas - 0.3, EV.ganando + 0.6, 0.2);
      // al salir: de agachado a erguido en las primeras zancadas
      const u0 = smooth(prog(t, EV.steps.run[0] - 0.1, EV.steps.run[0] + 0.5)); p = mix(PS.setRun, p, u0); if (u0 < 1) y = lerp(supportDepth(PS.setRun) + 0.02, o.y, u0);
      r.mood = t >= EV.ganando - 0.1 ? 'excited' : 'fierce';
    } else {
      // pasa la meta: manos a las rodillas, se endereza y alza el puño
      const hx = hipOf(RUN.plan, RUN_END), q = seqPose(t, [[RUN_END, 'runE'], [RUN_END + 0.35, 'handsKnees'], [EV.guarda - 0.1, 'heroStand'], [EV.sigueme - 0.2, 'fistUp']], 0.25);
      x = hx.x; p = q.p; y = supportDepth(p) + 0.02; plant(x, 0, z, -0.13, 0.13);
      r.mood = t >= EV.sigueme - 0.2 ? 'fierce' : t >= EV.guarda - 0.1 ? 'proud' : 'tired';
    }
    r.fs = 1;
  } else { x = 0; y = 1; r.alpha = 0; p = PS.stand; }
  if (!FLAT[set]) { const g = kin(t); r.spark = g; r.gold = 0.12 * g; r.cracks = crackAt(t); }
  r.pose = p; r.plan = null;
  if (y === null) y = supportDepth(p) + 0.022;
  r.hip = V3(x, y, z);
  return r;
}
// la sombra gris (tú hace 30 días) en el carril de al lado
function shadowAt(t) {
  const r = ACT0(); if (t < T.TRACK) { r.alpha = 0; r.hip = V3(0, -5, 0); r.pose = PS.stand; return r; }
  const z = SH_LANE;
  if (t < EV.steps.run[0] - 0.1) { const x = TRACK_X + 1.1; r.pose = breathe(PS.setRun, t, 0.3); r.hip = V3(x, supportDepth(r.pose) + 0.02, z); r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.22, 0, z) }, { side: 'l', amt: 1, w: V3(x - 0.32, 0, z) }); }
  else { const tt = Math.min(t, RUN_END), o = runActor(r, SHADOW.plan, tt, { ...PS.runE, lean: 9, head: 6 }, 44, z, shadowGap(tt)); r.pose = o.p; r.hip = V3(o.x, o.y, z); const u0 = smooth(prog(t, EV.steps.run[0] - 0.1, EV.steps.run[0] + 0.5)); r.pose = mix(PS.setRun, o.p, u0); }
  r.fs = 1; r.mood = 'tired'; r.shadow = 0.5; r.alpha = 0.62 * (1 - smooth(prog(t, EV.carrera - 0.3, EV.carrera + 0.7)));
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
function shackle2D(J, ppm) {
  const [x, y] = J.ha_r, el = J.el_r, a = Math.atan2(y - el[1], x - el[0]), r = 0.03 * ppm;
  ctx.save(); ctx.translate(lerp(el[0], x, 0.82), lerp(el[1], y, 0.82)); ctx.rotate(a);
  ctx.fillStyle = '#2a2632'; ctx.strokeStyle = '#07070B'; ctx.lineWidth = Math.max(2, 0.008 * ppm); rrect(ctx, -r * 0.9, -r, r * 1.8, r * 2, r * 0.4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(196,140,255,0.8)'; ctx.fillRect(-r * 0.7, -r * 0.8, r * 1.4, r * 0.3); ctx.restore();
}

// el celular en las manos: pantalla magenta/violeta con el feed que se desliza
function phone2D(J, ppm, t, on = 1) {
  const hx = (J.ha_l[0] + J.ha_r[0]) / 2, hy = (J.ha_l[1] + J.ha_r[1]) / 2, w = 0.075 * ppm, h = 0.14 * ppm;
  ctx.save(); ctx.translate(hx, hy - h * 0.2); ctx.rotate(-0.35 * (J.f || 1));
  ctx.fillStyle = '#05050a'; rrect(ctx, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 6); ctx.fill();
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#FF006E'); g.addColorStop(1, '#6a2aff'); ctx.fillStyle = g; rrect(ctx, -w / 2, -h / 2, w, h, 4); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let k = 0; k < 3; k++) ctx.fillRect(-w * 0.35, -h * 0.35 + ((k * h * 0.3 + t * h * 1.6) % (h * 0.8)), w * 0.7, h * 0.08);
  ctx.globalCompositeOperation = 'lighter'; const R = ppm * 0.22, gg = ctx.createRadialGradient(0, 0, 0, 0, 0, R); gg.addColorStop(0, 'rgba(120,255,150,0.35)'); gg.addColorStop(1, 'rgba(255,0,110,0)'); ctx.fillStyle = gg; ctx.fillRect(-R, -R, R * 2, R * 2);
  ctx.restore();
}
// ------------------------------------------------------------------ pantallas: el contador de COMPARACIONES, la laptop con el feed, el marcador de la pista
function countAt(t) {
  if (t < T.INTERRO) return { n: Math.floor(14 + t * 0.6), hot: false };
  if (t < EV.rapido) return { n: 25, hot: false };
  if (t < EV.ultimas) return { n: 0, hot: false };
  if (t < EV.internet + 0.3) return { n: Math.round(100 * easeOut(prog(t, EV.ultimas, EV.internet + 0.3))), hot: false };
  return { n: 100, hot: true };
}
function drawCounter(t) {
  const C = COUNTER, q = countAt(t), blink = q.hot && Math.floor(t * 4) % 2 === 0, key = q.n + (blink ? 'b' : '');
  if (C.last === key) return; C.last = key;
  const g = C.g, w = 512, h = 192; g.fillStyle = '#060204'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,30,39,0.08)'; for (let x = 0; x < w; x += 8) for (let y = 0; y < h; y += 8) g.fillRect(x, y, 5, 5);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = blink ? '#F5F0E8' : '#FF1E27'; g.shadowColor = '#FF1E27'; g.shadowBlur = 20;
  g.font = '900 34px "DejaVu Sans"'; g.fillText('COMPARACIONES', w / 2, 40);
  g.font = '900 120px "DejaVu Sans Mono"'; g.fillText(String(q.n).padStart(3, '0'), w / 2, 128); g.shadowBlur = 0;
  C.t.needsUpdate = true; C.glow.material.opacity = q.hot ? 0.55 : 0.25;
}
function drawLaptop(t) {
  const C = LAPTOP_C, fr = Math.floor(t * 10); if (C.last === fr) return; C.last = fr;
  const g = C.g, w = 256, h = 170, s = (t * 40) % 120;
  g.fillStyle = '#0a0612'; g.fillRect(0, 0, w, h);
  for (let k = -1; k < 3; k++) { const y = k * 120 - s + 10; const gr = g.createLinearGradient(0, y, 0, y + 100); gr.addColorStop(0, ['#ff7a2a', '#00E5FF', '#FF006E'][(k + 3) % 3]); gr.addColorStop(1, '#2a0a4a'); g.fillStyle = gr; g.fillRect(40, y, 176, 100); g.fillStyle = '#FF006E'; g.font = '900 20px "DejaVu Sans"'; g.fillText('♥ ' + (12 + ((k + 7) * 37) % 90) + 'K', 48, y + 92); }
  g.fillStyle = 'rgba(7,7,12,0.85)'; g.fillRect(0, 0, w, 22); g.fillStyle = '#F5F0E8'; g.font = '700 14px "DejaVu Sans"'; g.fillText('feed · infinito', 8, 16);
  C.t.needsUpdate = true;
}
function drawLED(t) {
  const L = TRACK_LED, txt = t >= EV.ganando - 0.05 ? 'VAS GANANDO' : t >= EV.uno - 0.05 ? '+1% HOY' : 'TÚ vs TÚ', rgb = t >= EV.ganando - 0.05 ? '255,183,3' : t >= EV.uno - 0.05 ? '0,229,255' : '255,0,110';
  if (L.last === txt) return; L.last = txt; const g = L.g; g.fillStyle = '#06040a'; g.fillRect(0, 0, 1024, 384);
  g.fillStyle = `rgb(${rgb})`; g.font = '900 150px "DejaVu Sans"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = `rgb(${rgb})`; g.shadowBlur = 30; g.fillText(txt, 512, 200); g.shadowBlur = 0; L.t.needsUpdate = true;
}
// ------------------------------------------------------------------ el mundo de cada decorado
const LAMP_Y = (t) => { if (t < EV.rapido - 0.05) return 4.8; const u = prog(t, EV.rapido - 0.05, EV.rapido + 0.12); return lerp(4.8, 1.86, u * u) + (u >= 1 ? 0.06 * Math.exp(-(t - EV.rapido - 0.12) * 6) * Math.sin((t - EV.rapido - 0.12) * 30) : 0); };
const LAMP_SW = (t) => (t < EV.rapido ? 0 : 0.2 * Math.exp(-(t - EV.rapido) * 0.9) * Math.sin((t - EV.rapido) * 4.2) + 0.09 * smooth(prog(t, EV.sil[0] - 0.2, EV.sil[0] + 0.2)) * Math.sin((t - EV.sil[0]) * 2.6));
const lampOn = (t, set) => set === 'room' && t >= T.INTERRO && t >= EV.rapido - 0.05;
function updateWorld(t, set) {
  const rm = set === 'room', bk = set === 'back', tr = set === 'track';
  ROOM_G.visible = rm; BACK_G.visible = bk; TRACK_G.visible = tr;
  if (rm) {
    // el cuaderno METAS: abierto hasta «cierras»; se cierra de golpe
    NOTE_LID.rotation.z = -Math.PI * easeOut(prog(t, EV.cierras - 0.02, EV.cierras + 0.22)) * (t >= T.ROOM2 ? 1 : 0);
    // el reloj TARDE: gira loco en «llegaste tarde a la vida»
    const spin = 2 * Math.PI * 5 * easeInOut(prog(t, EV.llegaste, EV.vida + 0.5));
    CLOCK_M.rotation.z = -(1.2 + spin + t * 0.05); CLOCK_H.rotation.z = -(2.6 + spin / 12);
    drawCounter(t); drawLaptop(t);
    // la lámpara de interrogatorio
    const on = lampOn(t, set); ILAMP.visible = t >= T.INTERRO && t >= EV.rapido - 0.08;
    ILAMP.position.y = LAMP_Y(t); ILAMP.rotation.z = LAMP_SW(t); ILAMP.rotation.x = 0.4 * LAMP_SW(t + 0.7);
    const bp = ILAMP.localToWorld(V3(0, -0.12, 0)), u = ILAMP.userData, fl = on ? (t < EV.rapido + 0.2 && Math.floor(t * 30) % 2 ? 0.4 : 1) : 0;
    u.glow.position.copy(bp); u.halo.position.copy(bp); u.glow.material.opacity = 0.8 * fl; u.halo.material.opacity = 0.9 * fl; u.bulb.material.emissiveIntensity = 0.3 + 3 * fl;
    aimBeam(RM_BEAMS[0], bp, V3(SOFA_HX + 0.15, 0.0, 0.05), 0.85, 0.15 * fl);
    aimBeam(RM_BEAMS[1], V3(ROOM_X + 1, 4, 0), V3(ROOM_X + 1, 0, 0), 0.5, 0);
  }
  if (bk) {
    BULBS[0].material.emissiveIntensity = 1.6 + 0.8 * Math.sin(t * 9) + 2.5 * pulseOn(t, EV.filtros, 0.5);
    BOARD_FACE.mesh.material.emissiveIntensity = 0.32 + 0.5 * pulseOn(t, EV.filtros, 0.8) + 0.15 * win(t, EV.capitulo20 - 0.2, EV.persona + 0.6, 0.3);
    aimBeam(BK_BEAMS[0], V3(BX - 3.6, 2.5, 1.6), V3(BX - 0.6, 1.4, 0.05), 1.4, 0.1);
    aimBeam(BK_BEAMS[1], V3(BX + 3.9, 2.5, -0.6), V3(BX + 1.2, 0, -1.1), 1.1, 0.08 * smooth(prog(t, EV.deudas - 0.8, EV.deudas)));
  }
  if (tr) {
    FLOODS.forEach((f, k) => { f.cone.material.opacity = 0.05 + 0.02 * Math.sin(t * 0.7 + k); });
    // las pantallas del feed falso: se apagan en «apaga la envidia»
    const off = t >= EV.apaga, fl = off && t < EV.apaga + 0.3 ? (Math.floor(t * 30) % 2 ? 1 : 0.1) : off ? 0 : 1;
    SCREENS.forEach((S2, k) => { const f = off && t < EV.apaga + 0.3 + k * 0.04 ? fl : off ? 0 : 1; S2.sc.material.color.set(f > 0.5 ? '#ffffff' : '#0a0a0e'); S2.glow.material.opacity = 0.3 * f; });
    // la cinta de meta: se rompe cuando la cadera la cruza
    const u = easeOut(prog(t, EV.carrera - 0.02, EV.carrera + 0.5)); TAPE.A.rotation.y = 1.25 * u; TAPE.B.rotation.y = -1.25 * u; TAPE.A.rotation.z = TAPE.B.rotation.z = -0.5 * u;
    drawLED(t);
  }
}
// ------------------------------------------------------------------ la sombra gris (tú hace 30 días) corre en el carril de al lado
let SHADOW_J = null;
function postActor(t, set, A, J) {}
function drawMockers(t, fr, set) {
  for (const k of [2, 3, 4]) PL[k].m.visible = false; PLW.m.visible = false; PL[1].m.visible = false; SHADOW_J = null;
  if (set !== 'track') return [];
  const S2 = shadowAt(t); if (S2.alpha <= 0.01) return [];
  SHADOW_J = drawActor(PL[1], S2, t, fr, { color: '#9a9aa8', back: '#7a7a88', ink: '#2a2a36', seed: 5, glow: 'none', rim: rimC('rgba(180,190,210,0.7)', 0.6, -1.6), face: face({ ink: '#2a2a36', ...MOOD.tired }) });
  return [];
}
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim magenta del cuarto (y verde tóxico del celular), cálido del cartel, cian y oro en la pista
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#07070B' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'room' ? (lampOn(t, set) ? rimC('rgba(255,244,216,1)', 1, 1.6) : rimC('rgba(255,0,110,1)', 1, -1.6)) : set === 'back' ? rimC('rgba(255,207,112,1)', 1, -1.6) : rimC(g > 0.5 ? 'rgba(255,183,3,1)' : 'rgba(0,229,255,1)', 1, -1.6);
  const fc = face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) });
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,200,60,${0.15 + 0.45 * g})` : set === 'room' ? 'rgba(255,0,110,0.12)' : 'rgba(0,229,255,0.12)', rim, face: fc };
}
// ------------------------------------------------------------------ cielo: interiores (el cuarto violeta, el set negro) y la noche magenta sobre la pista
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const stops = set === 'track' ? [[0, '#020310'], [0.5, '#0a0a26'], [0.72, '#2a0a3a'], [1, '#5a0c48']] : set === 'back' ? [[0, '#030205'], [1, '#0a0810']] : [[0, '#06030a'], [1, '#14081c']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; }); MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = set === 'track';
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; de perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: la cara en la tos y en el silencio,
// el cuaderno que se cierra, el reloj TARDE, el trago entero y el corredor kintsugi; en los pósters: el medidor de energía que se vacía)
const SHOTS = [];
function buildShots() {
  SHOTS.length = 0;
  SHOTS.push([0, 'rWide'], [1.6, 'rSmoke'], [3.05, 'rCough'], [4.6, 'rDroop'],
    [T.ROOM2, 'dDesk'], [EV.cierras - 0.3, 'dNote'], [EV.metas + 0.5, 'dWalk'], [EV.tarde - 0.2, 'dClock'], [EV.vida + 0.25, 'dSlump'],
    [T.INTERRO, 'iSlam'], [EV.ultimas - 0.15, 'iCount'], [EV.mejoro - 0.65, 'iZero'], [EV.sil[0], 'iSilence'],
    [T.DROP, 'bFront'], [EV.capitulo - 0.25, 'bHero'], [EV.capitulo20 - 0.3, 'bSign'], [EV.filtros - 0.3, 'bFilter'], [42.55, 'bOrbit'], [43.35, 'bDebt'], [EV.fracasos - 0.15, 'bFail'], [EV.pago - 0.45, 'bPaid'], [EV.cartel - 0.4, 'bSwallow'], [EV.tragas - 0.25, 'bGulp'],
    [T.TRACK, 'tWide'], [EV.tipo - 0.3, 'tShadow'], [EV.si - 0.1, 'tECU'], [EV.vas - 0.4, 'tPass'], [EV.apaga - 0.5, 'tScreens'], [EV.enfocate - 0.2, 'tFinish'], [EV.guarda - 0.2, 'tFinal']);
}
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i, t1: (SHOTS[i + 1] || [T.END])[0] }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b), U = prog(t, sh.t0, sh.t1);
  switch (sh.key) {
    case 'rWide': return { tx: ROOM_X + 0.9, ty: 1.25, tz: -0.7, d: lerp(6.4, 5.8, U), yaw: 0.12, el: 0.08 };
    case 'rSmoke': return { tx: SOFA_HX + 0.4, ty: 0.98, tz: 0, d: lerp(3.1, 2.8, U), yaw: 0.45, el: 0.05 };
    case 'rCough': return { tx: SOFA_HX + 0.32, ty: 1.22, tz: 0, d: lerp(2.0, 1.85, U), yaw: 0.6, el: 0.03 };
    case 'rDroop': return { tx: SOFA_HX + 0.6, ty: 1.15, tz: -0.5, d: lerp(3.6, 3.9, U), yaw: 0.25, el: 0.12 };
    case 'dDesk': return { tx: DESK_HX + 0.25, ty: 0.85, tz: 0, d: lerp(3.0, 2.7, U), yaw: 0.35, el: 0.04 };
    case 'dNote': return { tx: NOTE_P.x + 0.02, ty: NOTE_P.y + 0.4, tz: NOTE_P.z, d: lerp(2.4, 2.2, U), yaw: 0.55, el: 0.22 };
    case 'dWalk': { const hx = clamp(hipOf(WALK.plan, Math.min(t, WALK_END)).x, SOFA_HX + 0.3, DESK_HX); return { tx: hx - 0.2, ty: 0.85, tz: 0, d: 4.4, yaw: -0.15, el: 0.05 }; }
    case 'dClock': return { tx: CLOCK_P.x, ty: CLOCK_P.y - 0.05, tz: CLOCK_P.z, d: lerp(1.6, 1.4, U), yaw: 0.15, el: -0.05 };
    case 'dSlump': return { tx: SOFA_HX + 0.4, ty: 0.95, tz: -0.3, d: lerp(3.1, 2.9, U), yaw: 0.4, el: 0.08 };
    case 'iSlam': return { tx: SOFA_HX + 0.3, ty: 1.25, tz: 0, d: lerp(3.4, 3.1, U), yaw: 0.3, el: 0.02 };
    case 'iCount': return { tx: ROOM_X - 0.45, ty: 1.45, tz: -1.0, d: lerp(4.9, 4.5, U), yaw: 0.3, el: 0.06 };
    case 'iZero': return { tx: SOFA_HX + 0.25, ty: 1.0, tz: 0, d: lerp(2.6, 2.4, U), yaw: 0.5, el: 0.04 };
    case 'iSilence': return { tx: SOFA_HX + 0.22, ty: 1.22, tz: 0, d: lerp(2.0, 1.8, U), yaw: 0.65, el: 0.02 };
    case 'bFront': return { tx: BX + 0.6, ty: 2.0, tz: 0.5, d: lerp(12.6, 11.8, U), yaw: 0.12, el: 0.05 };
    case 'bHero': return { tx: HX_B - 0.6, ty: 1.3, tz: 0.9, d: lerp(4.4, 4.0, U), yaw: -0.15, el: 0.04 };
    case 'bSign': return { tx: BX, ty: 3.0, tz: 0, d: lerp(5.6, 5.1, U), yaw: 0.1, el: -0.06 };
    case 'bFilter': return { tx: BX + 0.3, ty: 1.95, tz: 0.4, d: lerp(10.4, 9.6, U), yaw: -0.12, el: 0.05 };
    case 'bOrbit': { const e = easeInOut(U); return { tx: BX, ty: lerp(1.95, 1.8, e), tz: lerp(0.3, -0.4, e), d: lerp(8.2, 4.2, e), yaw: lerp(-0.15, -2.6, e), el: 0.05 + 0.05 * Math.sin(Math.PI * e) }; }
    case 'bDebt': return { tx: BX - 0.5, ty: 1.95, tz: -0.15, d: lerp(4.5, 4.2, U), yaw: -3.1, el: 0.04 };
    case 'bFail': return { tx: PILE_P.x + 0.2, ty: 0.45, tz: PILE_P.z, d: lerp(2.4, 2.1, U), yaw: -2.5, el: 0.28 };
    case 'bPaid': return { tx: BAG_P.x, ty: 0.55, tz: BAG_P.z, d: lerp(2.1, 1.85, U), yaw: -2.95, el: 0.15 };
    case 'bSwallow': return { tx: BX + 0.6, ty: 1.95, tz: 0.5, d: lerp(12.4, 11.6, U), yaw: 0.1, el: 0.05 };
    case 'bGulp': return { tx: HX_B - 0.35, ty: 1.35, tz: HZ_B, d: lerp(2.5, 2.2, U), yaw: -0.25, el: 0.03 };
    case 'tWide': { const hx = runHipX(t); return { tx: hx + 0.9, ty: 1.7, tz: -1.2, d: lerp(8.8, 8.2, U), yaw: 0.12, el: 0.07 }; }
    case 'tShadow': { const hx = runHipX(t); return { tx: hx + 0.4, ty: 1.0, tz: -0.6, d: 5.0, yaw: 0.18, el: 0.04 }; }
    case 'tECU': { const hx = runHipX(t); return { tx: hx + 0.12, ty: 1.32, tz: 0, d: lerp(1.75, 1.6, U), yaw: 0.4, el: 0.02 }; }
    case 'tPass': { const hx = runHipX(t); return { tx: hx + 0.3, ty: 1.0, tz: -0.6, d: 4.8, yaw: 0.1, el: 0.04 }; }
    case 'tScreens': { const hx = runHipX(t); return { tx: hx + 0.35, ty: 2.6, tz: -3, d: 8.5, yaw: 0.06, el: 0.02 }; }
    case 'tFinish': { const hx = runHipX(t), he = runHipX(T.END); return { tx: Math.min(Math.max(FIN_X - 0.4, hx + 0.5), he - 0.1), ty: 1.25, tz: -0.4, d: lerp(6.0, 5.6, U), yaw: 0.2, el: 0.04 }; }
    case 'tFinal': { const hx = runHipX(T.END); return { tx: hx - 0.1, ty: 1.3, tz: -0.2, d: lerp(5.6, 6.1, U), yaw: 0.12, el: 0.04 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) {
  return 0.012 * win(t, EV.idea - 0.1, EV.idea + 0.9, 0.1) + 0.012 * pulseOn(t, EV.cierras + 0.1, 0.3) + 0.035 * pulseOn(t, EV.rapido, 0.45) + 0.006 * win(t, EV.ultimas, EV.internet + 0.3, 0.1)
    + 0.05 * pulseOn(t, T.DROP, 0.5) + 0.02 * pulseOn(t, EV.deudas, 0.3) + 0.012 * pulseOn(t, EV.fracasos, 0.3) + 0.015 * pulseOn(t, EV.tragas, 0.35)
    + 0.03 * pulseOn(t, EV.ganando, 0.4) + 0.02 * pulseOn(t, EV.apaga, 0.3) + 0.035 * pulseOn(t, EV.carrera, 0.4) + 0.03 * pulseOn(t, EV.sigueme, 0.4) + 0.03 * pulseOn(t, EV.final, 0.4);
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
const ALL_L = () => [rmMag, rmCyan, rmWin, rmPhone, rmLamp, rmDesk, bkFront, bkMag, bkCyan, bkBack, bkWork, trKey, trMag, trCyan, trGold];
function setLights(t, set, A) {
  heroL.position.copy(A.hip).add(V3(0.5, 0.7, 0.8));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  const g = kin(t);
  moonL.intensity = 0.08; moonL.color.set('#8ab4e8');
  keyL.intensity = 0.3; keyL.color.set('#ffe0f4'); keyL.position.set(A.hip.x + 2, 5, 6);
  heroL.color.set('#ffc860'); heroL.intensity = 0.2 + 2.4 * g;
  for (const L of ALL_L()) L.intensity = 0;
  renderer.toneMappingExposure = 1.3;
  if (set === 'room') {
    const lamp = lampOn(t, set), sil = smooth(prog(t, EV.sil[0], EV.sil[0] + 0.25)) * (t >= T.INTERRO ? 1 : 0), ph = A.phone ? 1 : 0;
    rmMag.intensity = (lamp ? 3.5 : 8) * (1 - 0.6 * sil); rmCyan.intensity = (lamp ? 2.5 : 6) * (1 - 0.6 * sil); rmWin.intensity = 3 * (1 - 0.5 * sil); rmDesk.intensity = t >= T.ROOM2 && t < T.FLIP1 ? 3 : 1.2;
    rmPhone.position.copy(A.hip).add(V3(0.32, 0.5, 0.15)); rmPhone.intensity = 3.2 * ph;
    rmLamp.position.copy(ILAMP.localToWorld(V3(0, -0.2, 0))); rmLamp.intensity = lamp ? (t < EV.rapido + 0.2 && Math.floor(t * 30) % 2 ? 4 : 11) + 3 * sil : 0;
    hemi.color.set('#3a1a4a'); hemi.groundColor.set('#05030a'); hemi.intensity = 0.38 * (1 - 0.5 * sil); keyL.intensity = (lamp ? 0.15 : 0.3) * (1 - 0.6 * sil);
    F('#0c0614', 0.028); renderer.toneMappingExposure = 1.3;
  } else if (set === 'back') {
    const behind = Math.cos(camKeys(t, set, A).yaw) < 0 ? 1 : 0;
    bkFront.intensity = 18; bkMag.intensity = 5 + 6 * pulseOn(t, EV.filtros, 0.8); bkCyan.intensity = 5; bkBack.intensity = 2 + 5 * behind; bkWork.intensity = 1 + 3 * behind;
    hemi.color.set('#2a2030'); hemi.groundColor.set('#05040a'); hemi.intensity = 0.35; keyL.intensity = 0.3; keyL.color.set('#ffe8d0');
    F('#0a0810', 0.02); renderer.toneMappingExposure = 1.25;
  } else if (set === 'track') {
    const hx = runHipX(t);
    trKey.intensity = 1.1; trMag.position.set(hx + 1.5, 3, 2.5); trMag.intensity = 9; trCyan.position.set(hx - 2, 3, -3); trCyan.intensity = 7; trGold.position.set(hx + 0.2, 1.2, 0.7); trGold.intensity = 4 * g;
    hemi.color.set('#1a2040'); hemi.groundColor.set('#05060a'); hemi.intensity = 0.45; moonL.intensity = 0.25;
    F('#0a0818', 0.012); renderer.toneMappingExposure = 1.3;
  }
}
// ------------------------------------------------------------------ partículas: el humo venenoso del celular a la cara, polvo en los conos, chispas doradas en la pista, estrellas
function particles(t, set, A, J) {
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; }
  RAINL.visible = false; rainGeo.attributes.position.needsUpdate = true;
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  // el humo: del celular (entre las manos) a la cara, verde tóxico y magenta
  const smokeOn = set === 'room' && J && A.phone ? (t < T.POST ? 1 - 0.7 * smooth(prog(t, EV.gratis, EV.gratis + 0.8)) : 0.55) : 0;
  const ph0 = smokeOn ? J.world([(J.ha_l[0] + J.ha_r[0]) / 2, (J.ha_l[1] + J.ha_r[1]) / 2]) : null, fc = smokeOn ? J.world(J.head) : null;
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i], ph = (t * (0.32 + 0.25 * s.e) + s.a) % 1;
    if (smokeOn && i < 86) {
      const w = Math.sin(Math.PI * ph), cu = 0.06 + 0.1 * ph;
      const x = lerp(ph0.x, fc.x, ph) + cu * Math.sin(t * 3 + s.b * 9 + ph * 7), y = lerp(ph0.y, fc.y + 0.06, Math.pow(ph, 0.8)) + 0.05 * Math.sin(t * 2.3 + s.c * 7), z = lerp(ph0.z, fc.z, ph) + 0.04 + cu * Math.cos(t * 2.1 + s.d * 9);
      mistPts.set(i, x, y, z, i % 2 ? [0.45, 1, 0.5] : [1, 0.1, 0.55], 0.8 * w * smokeOn, 0.09 + 0.26 * ph);
    } else if (set === 'back' && i < 40) mistPts.set(i, BX - 4 + s.b * 8, 0.05 + ph * 0.3, -2 + s.c * 4.5, [0.6, 0.5, 0.6], 0.12 * Math.sin(Math.PI * ph), 0.6 + 0.6 * ph);
    else if (set === 'track' && i < 40) { const hx = runHipX(t); mistPts.set(i, hx - 6 + s.b * 14, 0.05 + ph * 0.25, -3 + s.c * 5, [0.5, 0.3, 0.6], 0.1 * Math.sin(Math.PI * ph), 0.8 + 0.6 * ph); }
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  const lamp = lampOn(t, set);
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null; const ph = (t * (0.02 + 0.02 * s.e) + s.a) % 1;
    if (set === 'room' && lamp) o = [ILAMP_X - 0.1 + (s.b - 0.5) * 1.3 * ph, 1.5 - ph * 1.5, (s.c - 0.5) * 1.1 * ph, [1, 0.95, 0.85], 0.4 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    else if (set === 'room') o = [ROOM_X - 2 + s.b * 5.5, 0.3 + ph * 2.8, -2.2 + s.c * 3.4, i % 3 ? [1, 0.4, 0.7] : [0.5, 0.9, 1], 0.18 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    else if (set === 'back') o = [BX - 3 + s.b * 6, 0.3 + ph * 3.4, -1.6 + s.c * 3.2, [1, 0.85, 0.6], 0.22 * Math.sin(Math.PI * ph), 0.004 + 0.005 * s.e];
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const bursts = [];
  if (set === 'back' && t >= EV.filtros && t < EV.filtros + 1.0) bursts.push([EV.filtros, V3(BX, 2.2, 0.2), 1.4, [1, 0.6, 0.85], [1, 1, 1]]);
  if (set === 'track') {
    if (t >= EV.uno && t < EV.uno + 0.9) bursts.push([EV.uno, chest.clone(), 1.2, [1, 0.9, 0.0], [0, 0.9, 1]]);
    if (t >= EV.ganando && t < EV.ganando + 1.0) bursts.push([EV.ganando, chest.clone(), 2.4, [1, 0.9, 0.0], [1, 0.72, 0.01]]);
    if (t >= EV.carrera && t < EV.carrera + 1.0) bursts.push([EV.carrera, V3(FIN_X, 1.1, 0), 2.0, [1, 0.0, 0.43], [1, 0.72, 0.01]]);
    if (t >= EV.sigueme && t < EV.sigueme + 1.0) bursts.push([EV.sigueme, chest.clone(), 2.2, [1, 0.9, 0.0], [0, 0.9, 1]]);
    if (t >= EV.final) bursts.push([EV.final, chest.clone(), 3.0, [1, 0.9, 0.0], [1, 0.0, 0.43]]);
  }
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.4 + s.c * 1.8;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > 0.01) o = [x, y, zz, i % 3 === 2 ? [1, 0.0, 0.43] : i % 2 ? b[3] : b[4], 1.3 * (1 - dt / (0.4 + 0.8 * s.d)), (b[2] < 1 ? 0.004 : 0.008) + 0.012 * s.e];
    } else if (i >= 300 && i < 420 && A.alpha > 0 && !FLAT[set]) {
      const g = kin(t); if (g > 0.02) {
        const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
        o = [chest.x - 0.25 * ph + Math.cos(a2) * (0.1 + 0.3 * ph), chest.y - 0.3 + s.c * 0.7 + ph * 0.4, chest.z + 0.1 + Math.sin(a2) * 0.15, i % 3 ? [1, 0.85, 0.2] : [0, 0.9, 1], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
      }
    }
    if (!o) goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else goldPts.set(i, ...o);
  }
  goldPts.done();
  for (let i = 0; i < STAR_N; i++) { const s = STS[i]; if (set === 'track') starPts.set(i, TRACK_X - 80 + s.b * 220, 26 + s.c * 70, -120 - s.d * 40, [0.85 + 0.15 * s.e, 0.85, 1], (0.4 + 0.5 * s.e) * (0.7 + 0.3 * Math.sin(t * (1 + 3 * s.a) + s.b * 9)), 0.12 + 0.18 * s.e); else starPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); }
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
// ------------------------------------------------------------------ dibujos 2D (tinta negra, relleno crema, acentos magenta/cian/rojo)
// el frasco de veneno: el líquido tóxico verde y magenta, burbujas, la etiqueta LIKES con la calavera
function flask2D(x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); INK(9);
  ctx.beginPath(); ctx.moveTo(-50, -230); ctx.lineTo(-50, -120); ctx.arc(0, 40, 170, -Math.PI / 2 - 0.3, Math.PI * 1.5 + 0.3, false); ctx.lineTo(50, -230); ctx.closePath(); ctx.fillStyle = PK.cream; ctx.fill();
  ctx.save(); ctx.clip(); const lv = -20 + 6 * Math.sin(t * 3); const g = ctx.createLinearGradient(0, lv, 0, 220); g.addColorStop(0, '#7dff9a'); g.addColorStop(0.5, '#2ad86a'); g.addColorStop(1, PK.mag); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-200, lv); for (let k = 0; k <= 20; k++) ctx.lineTo(-200 + k * 20, lv + 8 * Math.sin(k * 0.9 + t * 6)); ctx.lineTo(200, 230); ctx.lineTo(-200, 230); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; for (let k = 0; k < 9; k++) { const ph = (t * 0.8 + k * 0.37) % 1, bx = -110 + ((k * 53) % 220), by = 190 - ph * 220; ctx.beginPath(); ctx.arc(bx, by, 6 + (k % 3) * 4, 0, 7); ctx.fill(); } ctx.restore();
  ctx.beginPath(); ctx.moveTo(-50, -230); ctx.lineTo(-50, -120); ctx.arc(0, 40, 170, -Math.PI / 2 - 0.3, Math.PI * 1.5 + 0.3, false); ctx.lineTo(50, -230); ctx.closePath(); ctx.stroke();
  ctx.fillStyle = '#5a3a24'; rrect(ctx, -62, -280, 124, 56, 10); ctx.fill(); ctx.stroke();
  // la etiqueta
  ctx.save(); ctx.rotate(-0.06); ctx.fillStyle = PK.cream; ctx.fillRect(-120, 0, 240, 150); ctx.strokeRect(-120, 0, 240, 150);
  ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(0, 52, 34, 0, 7); ctx.fill(); ctx.fillRect(-20, 74, 40, 20); ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.arc(-13, 50, 9, 0, 7); ctx.arc(13, 50, 9, 0, 7); ctx.fill();
  ctx.fillStyle = PK.mag; ctx.font = `900 38px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♥ LIKES', 0, 124); ctx.restore();
  // el vapor que sale del frasco
  ctx.globalAlpha = 0.5; for (let k = 0; k < 4; k++) { const ph = (t * 0.6 + k * 0.25) % 1; ctx.fillStyle = k % 2 ? '#7dff9a' : PK.mag; ctx.beginPath(); ctx.arc(30 * Math.sin(ph * 6 + k), -300 - ph * 80, 18 + 22 * ph, 0, 7); ctx.fill(); }
  ctx.restore();
}
// la publicación falsa dentro del celular: el que posa con el deportivo, los likes, la etiqueta ALQUILADO
function postPhone(t, fr) {
  const y0 = 830 + 900 * (1 - easeOut(prog(t, EV.abres - 0.1, EV.abres + 0.25))), x0 = TEXT_X, w = 660, h = 1130;
  ctx.save(); ctx.translate(x0, y0); ctx.rotate(-0.015);
  ctx.fillStyle = 'rgba(7,7,12,0.25)'; rrect(ctx, -w / 2 + 18, -h / 2 + 22, w, h, 60); ctx.fill();
  ctx.fillStyle = PK.coal; rrect(ctx, -w / 2, -h / 2, w, h, 60); ctx.fill();
  const iw = w - 44, ix = -iw / 2, top = -h / 2 + 70;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(ix, top, iw, h - 120);
  // cabecera: avatar + usuario + verificado
  ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.arc(ix + 50, top + 50, 32, 0, 7); ctx.fill(); ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.arc(ix + 50, top + 42, 13, 0, 7); ctx.fill(); ctx.fillRect(ix + 34, top + 58, 32, 14);
  ctx.fillStyle = PK.coal; ctx.font = `800 36px ${SANS}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('@vida.perfecta19', ix + 96, top + 50); ctx.fillStyle = PK.cyan; ctx.beginPath(); ctx.arc(ix + 430, top + 50, 15, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 20px ${SANS}`; ctx.fillText('✓', ix + 422, top + 52);
  // la foto: atardecer, palmeras, el deportivo, el que posa
  const py = top + 100, ph = 640;
  ctx.save(); ctx.beginPath(); ctx.rect(ix, py, iw, ph); ctx.clip();
  const g = ctx.createLinearGradient(0, py, 0, py + ph); g.addColorStop(0, '#2a0a4a'); g.addColorStop(0.4, '#c8106a'); g.addColorStop(0.68, '#ff8a3a'); g.addColorStop(0.7, '#1a4a6a'); g.addColorStop(1, '#0a1a2a'); ctx.fillStyle = g; ctx.fillRect(ix, py, iw, ph);
  ctx.fillStyle = 'rgba(255,240,200,0.95)'; ctx.beginPath(); ctx.arc(ix + iw * 0.7, py + ph * 0.69, 70, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = '#120818'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(ix + 70, py + ph); ctx.quadraticCurveTo(ix + 100, py + 260, ix + 80, py + 150); ctx.stroke(); ctx.fillStyle = '#120818'; for (let k = 0; k < 7; k++) { const a = -Math.PI + k * Math.PI / 6; ctx.beginPath(); ctx.ellipse(ix + 80 + Math.cos(a) * 60, py + 150 + Math.sin(a) * 25 + 15, 70, 12, a, 0, 7); ctx.fill(); }
  const cp = 1 + 0.06 * pulseOn(t, EV.coche, 0.3); ctx.save(); ctx.translate(ix + 360, py + 520); ctx.scale(cp, cp);
  ctx.fillStyle = PK.red; ctx.strokeStyle = PK.coal; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-200, 40); ctx.lineTo(-180, 0); ctx.lineTo(-80, -22); ctx.lineTo(-30, -62); ctx.lineTo(80, -66); ctx.lineTo(150, -24); ctx.lineTo(210, -12); ctx.lineTo(220, 40); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1a2a3a'; ctx.beginPath(); ctx.moveTo(-18, -54); ctx.lineTo(72, -56); ctx.lineTo(124, -24); ctx.lineTo(-62, -22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PK.coal; for (const x of [-120, 140]) { ctx.beginPath(); ctx.arc(x, 40, 36, 0, 7); ctx.fill(); ctx.fillStyle = '#c8c8d0'; ctx.beginPath(); ctx.arc(x, 40, 15, 0, 7); ctx.fill(); ctx.fillStyle = PK.coal; }
  ctx.restore();
  // el que posa (lentes oscuros) apoyado en el carro
  ctx.save(); ctx.translate(ix + 150, py + 380); ctx.strokeStyle = PK.coal; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.arc(0, -110, 34, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = PK.coal; ctx.fillRect(-28, -122, 56, 15);
  ctx.beginPath(); ctx.moveTo(0, -76); ctx.lineTo(6, 40); ctx.moveTo(6, 40); ctx.lineTo(-24, 150); ctx.moveTo(6, 40); ctx.lineTo(46, 150); ctx.moveTo(0, -50); ctx.lineTo(-40, 0); ctx.lineTo(20, -20); ctx.moveTo(0, -50); ctx.lineTo(60, -80); ctx.lineTo(70, -130); ctx.stroke(); ctx.restore();
  // los flashes de la cámara en «posando»
  for (const q of [EV.posando, EV.posando + 0.22]) if (t >= q && t < q + 0.25) { ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - (t - q) / 0.25)})`; ctx.fillRect(ix, py, iw, ph); }
  ctx.restore();
  // la barra de likes: el contador sube
  const lk = 12.4 + 86.3 * easeInOut(prog(t, EV.abres + 0.35, EV.alquilado)), ly = py + ph + 60, pop = 1 + 0.15 * Math.abs(Math.sin(t * 9)) * win(t, EV.abres + 0.35, EV.alquilado, 0.1);
  ctx.save(); ctx.translate(ix + 70, ly); ctx.scale(pop, pop); ctx.fillStyle = PK.mag; ctx.font = `900 64px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♥', 0, 4); ctx.restore();
  ctx.fillStyle = PK.coal; ctx.font = `900 52px ${SANS}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(`${lk.toFixed(1)}K`, ix + 120, ly + 2);
  ctx.font = `700 46px ${SANS}`; ctx.fillText('💬  ➤', ix + 360, ly + 2);
  ctx.fillStyle = '#3a3a46'; ctx.font = `700 34px ${SANS}`; ctx.fillText('#rico #19años #mindset ✨', ix + 24, ly + 86);
  // el sticker «19 AÑOS»
  if (t >= EV.anos - 0.1) { const e = 1 + 0.6 * (1 - easeOut(prog(t, EV.anos - 0.1, EV.anos + 0.05))); ctx.save(); ctx.translate(ix + 470, py + 70); ctx.rotate(0.12); ctx.scale(e, e); ctx.fillStyle = PK.fire; ctx.fillRect(-120, -44, 240, 88); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-120, -44, 240, 88); txtC('19 AÑOS', 0, 4, 56, PK.coal, 900, '0px'); ctx.restore(); }
  // LA ETIQUETA ROJA QUE CUELGA DEL ESPEJO: [ ALQUILADO · $199/HR ]
  if (t >= EV.alquilado - 0.05) {
    const u = t - EV.alquilado + 0.05, sw = 0.35 * Math.exp(-u * 2.2) * Math.sin(u * 9) - 0.06, ax = ix + 400, ay = py + 455;
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(sw); INK(5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 62); ctx.stroke();
    const e = 1 + 0.5 * (1 - easeOut(prog(t, EV.alquilado - 0.05, EV.alquilado + 0.1))); ctx.translate(0, 130); ctx.scale(0.75 * e, 0.75 * e);
    ctx.fillStyle = PK.red; rrect(ctx, -250, -100, 500, 200, 18); ctx.fill(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.stroke();
    ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(0, -72, 14, 0, 7); ctx.fill();
    txtC('[ ALQUILADO', 0, -8, 62, PK.cream, 900, '0px'); txtC('· $199/HR ]', 0, 58, 62, PK.cream, 900, '0px'); ctx.restore();
  }
  ctx.restore();
}
// el cuaderno METAS con su interruptor: ON -> OFF
function metasSwitch(x, y, t, tOff) {
  const off = t >= tOff, k = easeOut(prog(t, tOff, tOff + 0.12));
  ctx.save(); ctx.translate(x, y); INK(8);
  ctx.globalAlpha = 1 - 0.45 * k; const g = ctx.createLinearGradient(-90, -110, 90, 110); g.addColorStop(0, '#ffd86a'); g.addColorStop(1, '#b87800'); ctx.fillStyle = g; rrect(ctx, -250, -95, 170, 190, 10); ctx.fill(); ctx.stroke();
  txtC('METAS', -165, 0, 40, PK.coal, 900, '0px'); ctx.globalAlpha = 1;
  ctx.fillStyle = off ? '#3a3a46' : PK.cyan; rrect(ctx, -20, -60, 260, 120, 60); ctx.fill(); ctx.stroke();
  const kx = lerp(170, 40, k); ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.arc(kx, 0, 48, 0, 7); ctx.fill(); ctx.stroke();
  txtC(off ? 'OFF' : 'ON', off ? 160 : 60, 2, 44, off ? PK.cream : PK.coal, 900, '0px');
  ctx.restore();
}
// la batería de energía (primerísimo plano): se vacía en energía, enfoque, ganas -> 0 %
function battery(x, y, t) {
  const steps = [[EV.energia, 66], [EV.enfoque, 33], [EV.ganas, 12], [EV.moverte, 0]]; let lv = 100;
  for (const [q, v] of steps) if (t >= q) lv = lerp(lv, v, easeOut(prog(t, q, q + 0.35)));
  const W2 = 330, H2 = 820, dead = t >= EV.moverte + 0.3, bl = dead && Math.floor(t * 5) % 2 === 0;
  ctx.save(); ctx.translate(x, y); INK(14);
  ctx.fillStyle = '#16161e'; rrect(ctx, -W2 / 2, -H2 / 2, W2, H2, 34); ctx.fill(); ctx.stroke(); ctx.fillStyle = PK.cream; rrect(ctx, -60, -H2 / 2 - 54, 120, 60, 12); ctx.fill(); ctx.stroke();
  const c = lv > 55 ? '#2ad86a' : lv > 25 ? PK.fire : PK.red, hh = (H2 - 40) * lv / 100;
  ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 40; ctx.fillStyle = c; rrect(ctx, -W2 / 2 + 20, H2 / 2 - 20 - hh, W2 - 40, Math.max(0, hh), 20); ctx.fill(); ctx.restore();
  ctx.strokeStyle = 'rgba(245,240,232,0.25)'; ctx.lineWidth = 6; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-W2 / 2 + 20, H2 / 2 - 20 - (H2 - 40) * k / 4); ctx.lineTo(W2 / 2 - 20, H2 / 2 - 20 - (H2 - 40) * k / 4); ctx.stroke(); }
  ctx.font = `bold 120px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = bl ? PK.red : PK.cream; ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 20; ctx.fillText(`${Math.round(lv)}%`, 0, 0); ctx.shadowBlur = 0;
  if (dead) { ctx.strokeStyle = PK.red; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-90, -H2 / 2 + 70); ctx.lineTo(40, -150); ctx.lineTo(-40, -110); ctx.lineTo(70, -H2 / 2 + 300); ctx.stroke(); }
  ctx.restore();
}
// una cuenta tóxica con su botón [ DEJAR DE SEGUIR ✗ ]
function accRow(y, k, t, tIn, tClick, name, c) {
  if (t < tIn) return; const a = easeOut(prog(t, tIn, tIn + 0.15)), done = t >= tClick, d = easeOut(prog(t, tClick, tClick + 0.12));
  ctx.save(); ctx.translate((1 - a) * 300, y); ctx.globalAlpha = a * (done ? 1 - 0.55 * d : 1);
  ctx.fillStyle = k % 2 ? 'rgba(7,7,12,0.05)' : 'rgba(7,7,12,0)'; ctx.fillRect(SAFE.left + 10, -40, W - SAFE.left - SAFE.right - 20, 80);
  ctx.fillStyle = c; ctx.beginPath(); ctx.arc(SAFE.left + 56, 0, 30, 0, 7); ctx.fill(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.arc(SAFE.left + 56, -8, 11, 0, 7); ctx.fill(); ctx.fillRect(SAFE.left + 43, 6, 26, 12);
  ctx.fillStyle = PK.coal; ctx.font = `800 36px ${SANS}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(name, SAFE.left + 100, 2);
  if (done) { const tw = ctx.measureText(name).width; ctx.strokeStyle = PK.mag; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(SAFE.left + 96, 2); ctx.lineTo(SAFE.left + 100 + (tw + 8) * d, 2); ctx.stroke(); }
  const bx = W - SAFE.right - 172, press = done ? 1 - 0.08 * Math.sin(Math.PI * prog(t, tClick, tClick + 0.15)) : 1;
  ctx.save(); ctx.translate(bx, 0); ctx.scale(press, press); ctx.fillStyle = done ? '#b8b4ac' : PK.mag; rrect(ctx, -165, -30, 330, 60, 12); ctx.fill(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 5; ctx.stroke();
  txtC(done ? 'ELIMINADA ✓' : '[ DEJAR DE SEGUIR ✗ ]', 0, 2, done ? 32 : 25, done ? PK.coal : PK.cream, 900, '0px'); ctx.restore();
  // el dedo que toca
  if (t >= tClick - 0.12 && t < tClick + 0.2) { const u = prog(t, tClick - 0.12, tClick + 0.2); ctx.globalAlpha = Math.sin(Math.PI * u); ctx.fillStyle = PK.cream; ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(bx + 40, 30 + 20 * (1 - u), 26, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillRect(bx + 26, 50 + 20 * (1 - u), 28, 60); ctx.strokeRect(bx + 26, 50 + 20 * (1 - u), 28, 60); }
  ctx.restore();
}
const ACCS = [['@lujo.diario', '#FF006E'], ['@cuerpo.filtro', '#00E5FF'], ['@millonario19', '#FFB703'], ['@vida.perfecta19', '#FF006E'], ['@viajes.prestados', '#00E5FF'], ['@guru.rico', '#FF1E27'], ['@flex.diario', '#FFB703'], ['@auto.alquilado', '#FF1E27'], ['@fama.vacia', '#00E5FF'], ['@envidia.tv', '#FF006E']];
function poster(t, set, fr) {
  const pk = (q, tau) => pulse(t, q, tau), B = EV.blocks;
  const shk = set === 'post' ? 2 + 14 * pk(EV.alquilado, 0.3) + 8 * pk(EV.posando, 0.2) + 6 * pk(EV.anos, 0.2)
    : set === 'flip1' ? 3 + 30 * pk(T.FLIP1, 0.4) + 18 * pk(EV.foto, 0.3) + 16 * pk(EV.tres, 0.3)
    : set === 'nada' ? 3 + 46 * pk(EV.en_n, 0.5) + 10 * Math.max(pk(EV.energia, 0.2), pk(EV.enfoque, 0.2), pk(EV.ganas, 0.2)) + 24 * pk(EV.moverte, 0.35)
    : 2 + 30 * pk(T.FLIP2, 0.4) + 7 * Math.max(...B.map((q) => pk(q, 0.12))) + 18 * pk(EV.ansiedad_e, 0.35);
  ctx.save(); ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'post') {
    // papel crema: EL VENENO DE CADA MAÑANA (el frasco de LIKES) -> el celular con la publicación falsa
    fullBg(PK.cream); halftone(900, 1500, 520, '7,7,12', 0.05);
    ctx.save(); ctx.globalAlpha = 0.05; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('LIKE · LIKE · LIKE · LIKE · LIKE · LIKE · LIKE ·', ((q * 280 + t * 60) % 560) - 280, q * 125, 80, PK.coal); ctx.restore();
    if (t < EV.abres - 0.1) {
      const f = flipIn(t, T.POST); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
      BIG('MÍRATE', TEXT_X, 320, 140, PK.coal, PK.cyan, T.POST + 0.02, t, -0.03, 820);
      BIG('EL VENENO', TEXT_X, 480, 150, PK.mag, PK.coal, EV.veneno - 0.06, t, -0.03, 820);
      flask2D(TEXT_X, 1010, 1.1 + 0.04 * pk(EV.veneno, 0.3), t);
      BIG('CADA MAÑANA', TEXT_X, 1325, 104, PK.coal, null, EV.manana - 0.06, t, 0.02, 820);
      ctx.restore(); RESERVED.push([90, 190, 990, 1395]);
    } else { postPhone(t, fr); RESERVED.push([90, 250, 990, 1400]); }
  } else if (set === 'flip1') {
    // Póster Flip #1 magenta: ¡TE ARRUINASTE LA SEMANA POR UNA FOTO FALSA DE 3 SEGUNDOS! (y el cuaderno METAS se apaga)
    fullBg(PK.mag); halftone(860, 1500, 560, '7,7,12', 0.2);
    ctx.save(); ctx.globalAlpha = 0.09; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('FOTO FALSA · FOTO FALSA · FOTO FALSA ·', ((q * 280 + t * 90) % 560) - 280, q * 125, 86, PK.coal); ctx.restore();
    const f = flipIn(t, T.FLIP1); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    BIG('¡TE ARRUINASTE', TEXT_X, 320, 104, PK.cream, PK.coal, T.FLIP1 + 0.02, t, -0.03, 820);
    BIG('LA SEMANA', TEXT_X, 460, 140, PK.coal, PK.cream, EV.semana - 0.06, t, -0.03, 820);
    BIG('POR UNA', TEXT_X, 585, 76, PK.cream, null, EV.semana + 0.45, t, -0.02, 820);
    if (t >= EV.foto - 0.06) { ctx.save(); ctx.translate(TEXT_X, 770); ctx.rotate(0.02); ctx.fillStyle = PK.coal; ctx.fillRect(-420, -120, 840, 240); ctx.strokeStyle = PK.cream; ctx.lineWidth = 6; ctx.strokeRect(-404, -104, 808, 208); ctx.restore();
      BIG('FOTO', TEXT_X - 170, 770, 130, PK.cream, null, EV.foto - 0.06, t, 0.02, 380); BIG('FALSA', TEXT_X + 175, 770, 130, PK.mag, null, EV.falsa - 0.06, t, 0.02, 380); }
    if (t >= EV.tres - 0.06) { BIG('3 SEGUNDOS', TEXT_X, 1010, 128, PK.fire, PK.coal, EV.tres - 0.06, t, -0.02, 820);
      const u = prog(t, EV.tres, EV.tres + 0.9); ctx.save(); ctx.translate(TEXT_X, 1120); ctx.fillStyle = 'rgba(7,7,12,0.85)'; ctx.fillRect(-330, -16, 660, 32); ctx.fillStyle = PK.cream; ctx.fillRect(-330, -16, 660 * u, 32); ctx.restore(); }
    ctx.save(); ctx.translate(TEXT_X + 70, 1300); ctx.scale(1.55, 1.55); metasSwitch(0, 0, t, EV.tres + 0.35); ctx.restore();
    ctx.restore(); RESERVED.push([90, 190, 990, 1420]);
  } else if (set === 'nada') {
    fullBg(PK.coal); halftone(540, 960, 760, '255,30,39', 0.08);
    if (t < EV.robo - 0.15) {
      // ¡EN NADA! el golpe seco: grietas rojas
      const e = 1 + 1.3 * (1 - easeOut(prog(t, EV.en_n - 0.02, EV.en_n + 0.14)));
      ctx.save(); ctx.strokeStyle = PK.red; ctx.lineWidth = 7; ctx.globalAlpha = smooth(prog(t, EV.en_n, EV.en_n + 0.1)); const r = mulberry32(4);
      for (let k = 0; k < 12; k++) { let x = 540, y = 860, a = k * Math.PI / 6 + r() * 0.3; ctx.beginPath(); ctx.moveTo(x, y); for (let s = 0; s < 6; s++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * 90; y += Math.sin(a) * 90; ctx.lineTo(x, y); } ctx.stroke(); } ctx.restore();
      ctx.save(); ctx.translate(TEXT_X, 860); ctx.scale(e, e); ctx.rotate(-0.04);
      ctx.font = `900 200px ${SANS}`; ctx.letterSpacing = '-8px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.cream; ctx.fillText('¡EN', 0, -190);
      if (t >= EV.nada - 0.06) { ctx.font = `900 290px ${SANS}`; const q = Math.min(1, 820 / ctx.measureText('NADA!').width); ctx.scale(q, q); ctx.fillStyle = 'rgba(245,240,232,0.25)'; ctx.fillText('NADA!', 12, 92); ctx.fillStyle = PK.red; ctx.fillText('NADA!', 0, 80); }
      ctx.letterSpacing = '0px'; ctx.restore(); RESERVED.push([90, 190, 990, 1300]);
    } else {
      // primerísimo plano: la batería que se vacía (energía, enfoque, ganas -> 0 %)
      const f = flipIn(t, EV.robo - 0.15); ctx.save(); ctx.translate(540, 860); ctx.scale(f.s, f.s); ctx.rotate(f.r * 0.5); ctx.translate(-540, -860);
      BIG('TE ROBÓ:', TEXT_X, 300, 110, PK.cream, PK.mag, EV.robo - 0.15, t, -0.03, 820);
      battery(TEXT_X - 175, 880, t);
      [['ENERGÍA', EV.energia, 640], ['ENFOQUE', EV.enfoque, 860], ['GANAS', EV.ganas, 1080]].forEach(([s, q, y]) => { if (t < q - 0.05) return; const e = 1 + 0.6 * (1 - easeOut(prog(t, q - 0.05, q + 0.1))); ctx.save(); ctx.translate(TEXT_X + 215, y); ctx.scale(e, e); ctx.rotate(-0.04); ctx.fillStyle = PK.cream; ctx.fillRect(-190, -56, 380, 112); ctx.strokeStyle = PK.red; ctx.lineWidth = 8; ctx.strokeRect(-190, -56, 380, 112); txtC(s, 0, 4, 62, PK.coal, 900, '0px'); ctx.restore(); strike(TEXT_X + 35, y + 30, TEXT_X + 395, y - 30, easeOut(prog(t, q + 0.15, q + 0.35)), PK.red, 14); });
      if (t >= EV.moverte - 0.05) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.moverte - 0.05, EV.moverte + 0.1))); stampMark(TEXT_X + 215, 1290, 0.9 * e, -0.08, 1, 'SIN GANAS', PK.red, true); }
      ctx.restore(); RESERVED.push([90, 190, 990, 1420]);
    }
  } else if (set === 'flip2') {
    // Póster Flip #2 crema: LIMPIEZA HOY MISMO + las 10 cuentas tóxicas con su botón [ DEJAR DE SEGUIR ✗ ]
    fullBg(PK.cream); halftone(200, 1600, 520, '7,7,12', 0.07);
    const f = flipIn(t, T.FLIP2); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    ctx.save(); ctx.translate(TEXT_X, 300); ctx.rotate(-0.025); ctx.fillStyle = PK.coal; ctx.fillRect(-420, -82, 840, 164); txtC('LIMPIEZA', -60, 6, 120, PK.cream, 900, '-3px');
    const n = B.filter((q) => t >= q).length; ctx.font = `bold 60px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = n >= 10 ? PK.fire : PK.mag; ctx.fillText(`${n}/10`, 300, 8); ctx.restore();
    if (t >= EV.mismo - 0.35) { ctx.save(); ctx.translate(TEXT_X, 440); ctx.rotate(0.015); ctx.fillStyle = PK.mag; ctx.fillRect(-300, -52, 600, 104); ctx.restore(); BIG('HOY MISMO', TEXT_X, 442, 92, PK.cream, null, EV.mismo - 0.35, t, 0.015, 560); }
    ACCS.forEach(([nm, c], k) => accRow(570 + k * 86, k, t, T.FLIP2 + 0.5 + 0.12 * k, B[k], nm, c));
    if (t >= EV.ansiedad_e - 0.1) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.ansiedad_e - 0.1, EV.ansiedad_e + 0.05))); stampMark(TEXT_X, 960, 1.1 * e, -0.1, 1, 'FEED LIMPIO ✓', PK.mag, true); }
    ctx.restore(); RESERVED.push([90, 190, 990, 1430]);
  }
  ctx.restore();
}

// ------------------------------------------------------------------ rótulos sobre el 3D: TU CAPÍTULO 1, el sello DEUDAS, FRACASOS, INICIO PAGADO, HACE 30 DÍAS, +1 % HOY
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
function headTop(J, dy = 0.3) { return J ? S(J.world([J.head[0], J.head[1] - J.hr])).map((v, i) => (i === 1 ? v - dy * 100 : v)) : null; }
function overlays(t, set, fr, J) {
  const R = [];
  if (set === 'back') {
    if (J && t >= EV.capitulo - 0.05 && t < EV.capitulo20 - 0.3) { const r = tagAt(S(J.world([J.head[0], J.head[1] - J.hr])), 'TU CAPÍTULO 1', PK.cream, PK.coal, EV.capitulo - 0.05, t, -140, -0.03, R); if (r) R.push(r); }
    if (t >= EV.deudas - 0.05 && t < EV.fracasos - 0.15) { const e = 1 + 1.0 * (1 - easeOut(prog(t, EV.deudas - 0.05, EV.deudas + 0.1))); stampMark(TEXT_X, 330, 1.25 * e, -0.07, 1, 'DEUDAS', PK.red, true); R.push([120, 240, 900, 420]); }
    if (t >= EV.fracasos - 0.05 && t < EV.pago - 0.45) { const r = tagAt(S(V3(PILE_P.x, 0.55, PILE_P.z)), 'FRACASOS', PK.red, PK.cream, EV.fracasos - 0.05, t, -300, 0.04, R); if (r) R.push(r); }
    if (t >= EV.inicio - 0.05 && t < EV.cartel - 0.4) { const r = tagAt(S(V3(BAG_P.x, 0.8, BAG_P.z)), 'INICIO PAGADO', PK.fire, PK.coal, EV.inicio - 0.05, t, -360, -0.03, R); if (r) R.push(r); }
  }
  if (set === 'track') {
    if (SHADOW_J && t >= EV.hace - 0.05 && t < EV.si - 0.1) { const r = tagAt(S(SHADOW_J.world([SHADOW_J.head[0], SHADOW_J.head[1] - SHADOW_J.hr])), 'HACE 30 DÍAS', '#9a9aa8', PK.coal, EV.hace - 0.05, t, -130, -0.03, R); if (r) R.push(r); }
    if (J && t >= EV.uno - 0.05 && t < EV.vas - 0.4) { const r = tagAt(S(J.world([J.head[0], J.head[1] - J.hr])), '+1% HOY', PK.cyan, PK.coal, EV.uno - 0.05, t, -170, 0.03, R); if (r) R.push(r); }
  }
  return R.length ? R.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]) : null;
}
const FINAL_TITLE_T = () => EV.sigueme - 0.1;
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { post: 'cream', flip1: 'mag', nada: 'dark', flip2: 'cream' };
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
  if (set === 'flip1' || set === 'nada') return null;
  const idx = SUBS.findIndex((s) => t >= s.t0 && t < s.t1); if (idx < 0) return null;
  const b = SUBS[idx];
  if (set === 'flip2' && /LIMPIEZA|HOY MISMO/.test(b.text || '')) return null;
  if (set === 'back' && /DEUDAS/.test(b.text || '')) return null;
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
// ------------------------------------------------------------------ el cierre: TÚ vs TÚ HACE 30 DÍAS (crema) / JUEGA TU PROPIO PARTIDO (blanco sobre barra magenta)
function finalTitle(t, fr) {
  const t0 = FINAL_TITLE_T(); if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 300); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 128px ${SANS}`; ctx.letterSpacing = '0px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(7,7,12,0.85)'; ctx.fillText('TÚ vs TÚ', 6, 6); ctx.fillStyle = PK.cream; ctx.fillText('TÚ vs TÚ', 0, 0);
  ctx.font = `900 78px ${SANS}`; ctx.fillStyle = 'rgba(7,7,12,0.85)'; ctx.fillText('HACE 30 DÍAS', 5, 115); ctx.fillStyle = PK.cream; ctx.fillText('HACE 30 DÍAS', 0, 110);
  ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 590); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.mag; ctx.fillRect(-415, -125, 830, 250); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.strokeRect(-415, -125, 830, 250);
  ctx.font = `900 104px ${SANS}`; ctx.letterSpacing = '-3px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 780 / ctx.measureText('PROPIO PARTIDO').width); ctx.scale(s2, s2);
  ctx.fillStyle = '#FFFFFF'; ctx.fillText('JUEGA TU', 0, -52); ctx.fillText('PROPIO PARTIDO', 0, 62);
  ctx.letterSpacing = '0px'; ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false, LAST_J = null;
const GRADE = { room: '#fff0fa', back: '#fff4ec', track: '#f2f6ff' };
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
  if (set === 'room' && J && A.phone) { const p = S(J.world([(J.ha_l[0] + J.ha_r[0]) / 2, (J.ha_l[1] + J.ha_r[1]) / 2])); if (p[2] < 1) hl.push([p[0], p[1], 220, '120,255,150', 0.18]); }
  if (set === 'room' && lampOn(t, set)) { const p = S(ILAMP.localToWorld(V3(0, -0.12, 0))); if (p[2] < 1) hl.push([p[0], p[1], 420, '255,244,216', 0.3]); }
  if (set === 'room') { const p = S(COUNT_P); if (p[2] < 1) hl.push([p[0], p[1], 260, '255,30,39', countAt(t).hot ? 0.25 : 0.08]); }
  if (set === 'back') { const p = S(V3(BX, 2.0, 0.1)); if (p[2] < 1) hl.push([p[0], p[1], 520, '255,120,180', 0.08 + 0.3 * pulse(t, EV.filtros, 0.7)]); }
  if (set === 'track' && t >= EV.carrera) { const p = S(V3(FIN_X, 1.1, 0)); if (p[2] < 1) hl.push([p[0], p[1], 500, '255,0,110', 0.35 * pulse(t, EV.carrera, 0.7)]); }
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
  for (const [tt, c] of [[T.FLIP1, '255,0,110'], [EV.rapido, '255,255,255'], [EV.en_n, '255,30,39'], [T.DROP, '255,0,110'], [EV.filtros, '255,255,255'], [T.FLIP2, '7,7,12'], [EV.ganando, '255,183,3'], [EV.apaga, '0,229,255'], [EV.carrera, '255,0,110'], [EV.sigueme, '255,183,3'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr, LAST_J); if (o) RESERVED.push(o); }
  if (set === 'track' && t >= FINAL_TITLE_T() - 0.05) RESERVED.push([90, 190, 990, 730]);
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
