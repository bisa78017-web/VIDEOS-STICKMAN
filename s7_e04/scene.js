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

// ------------------------------------------------------------------ paleta T7 E04 (negro carbón, verde neón, rojo sangre, naranja fuego, crema + oro kintsugi)
// claves de color del póster: mag = rojo sangre, cyan = verde neón, fire = naranja fuego
const PK = { coal: '#08090C', mag: '#E51C23', fire: '#FF5E00', cyan: '#00FF85', violet: '#00FF85', cream: '#F5F0E8', gold: '#FFB703', yellow: '#FFB703', red: '#E51C23', green: '#00FF85', orange: '#FF5E00', blue: '#00FF85', lime: '#00FF85', turq: '#00FF85', magenta: '#E51C23', white: '#FFFFFF' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const LOOP_X = 0, STAIR_X = 60, ERASE_X = 120;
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


// T7 E04: la pista circular AÑO 1-2-3, el estudio de la película repetida (la escalera de la semana que se derrumba y la escalera dorada de 7 días) y la mesa de dibujo con la torre dorada y el borrador gigante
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
// ================================================================== LA PISTA CIRCULAR (el gancho): un anillo de tartán con bordes de neón verde, la línea INICIO/META de cuadros,
// el muro curvo con los anuncios DÍA 0 · LUNES OTRA VEZ, las gradas vacías, el aro de focos, la flecha ↻ pintada en el centro y el cartel LED AÑO 1 · AÑO 2 · AÑO 3
const LOOP_G = new THREE.Group(); scene.add(LOOP_G);
const LOOP_R = 2.6, LOOP_C = V3(LOOP_X, 0, 0), LOOP_STRIDE = 2 * Math.PI * LOOP_R * 0.16 / 2.37;
let LOOP_BILL = null, LOOP_LED = null; const LOOP_SPOTS = [];
{
  const G = LOOP_G, cx = LOOP_X;
  const floorTex = flatTex((g, w, h) => { g.fillStyle = '#07090a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,255,133,0.10)'; g.lineWidth = 2; for (let k = 0; k <= w; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, h); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(w, k); g.stroke(); } }, 512, 512);
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(10, 10);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(16, 64), stdM('#ffffff', { map: floorTex, roughness: 0.35, metalness: 0.3 })); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, -0.01, 0); G.add(fl);
  // el anillo de tartán con carriles
  const tart = flatTex((g, w, h) => { const r = mulberry32(3); g.fillStyle = '#3a0e14'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '20,4,8' : '140,40,50'},${r() * 0.3})`; g.fillRect(r() * w, r() * h, 2, 2); } }, 256, 256);
  tart.wrapS = tart.wrapT = THREE.RepeatWrapping; tart.repeat.set(6, 6);
  const ring = new THREE.Mesh(new THREE.RingGeometry(LOOP_R - 0.75, LOOP_R + 0.75, 96), stdM('#ffffff', { map: tart, roughness: 0.75 })); ring.rotation.x = -Math.PI / 2; ring.position.set(cx, 0.0, 0); G.add(ring);
  for (const [r0, c] of [[LOOP_R - 0.75, '#00FF85'], [LOOP_R + 0.75, '#00FF85'], [LOOP_R + 0.02, '#e8e4dc']]) {
    const m = new THREE.Mesh(new THREE.RingGeometry(r0 - 0.025, r0 + 0.025, 128), neonM(c)); m.rotation.x = -Math.PI / 2; m.position.set(cx, 0.004, 0); G.add(m);
  }
  // la isla del centro: bordillo de neón y la flecha ↻ (el mismo círculo)
  const isl = new THREE.Mesh(new THREE.CylinderGeometry(LOOP_R - 0.8, LOOP_R - 0.8, 0.1, 64), stdM('#0c0f0e', { roughness: 0.5 })); isl.position.set(cx, 0.05, 0); G.add(isl);
  const arr = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), basic(col('#ffffff'), { map: labelTex([{ t: '↻', size: 420, y: 270, c: '#FF5E00', shadow: '#FF5E00', blur: 30 }], 512, 512), transparent: true })); arr.rotation.x = -Math.PI / 2; arr.position.set(cx, 0.11, 0); G.add(arr);
  // la línea INICIO/META (cuadros) donde está el cartel
  const chk = flatTex((g, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#f5f0e8' : '#08090C'; g.fillRect(i * w / 16, j * h / 2, w / 16, h / 2); } }, 512, 64);
  LOOP_BILL = new THREE.Group(); LOOP_BILL.position.set(cx, 0, 0); G.add(LOOP_BILL);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.24), basic(col('#ffffff'), { map: chk })); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 2; m.position.set(0, 0.006, LOOP_R); LOOP_BILL.add(m); }
  // el cartel LED (fuera del anillo, de cara al centro)
  { const [mc, mg] = canvas(1024, 512); LOOP_LED = { c: mc, g: mg, t: cvTex(mc), last: null };
    const B = new THREE.Group(); B.position.set(0, 0, LOOP_R + 2.4); LOOP_BILL.add(B);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), basic(col('#ffffff'), { map: LOOP_LED.t })); sc.position.set(0, 2.55, 0); sc.rotation.y = Math.PI; B.add(sc);
    box(B, stdM('#14161c', { metalness: 0.6, roughness: 0.4 }), -1.85, 1.85, 1.6, 3.5, 0.02, 0.22);
    for (const x of [-1.4, 1.4]) cyl(B, metalM, x, 0, 1.62, 0.12, 0.07, 0.07, 10);
    box(B, neonM('#00FF85'), -1.86, 1.86, 3.46, 3.52, -0.02, 0.02); box(B, neonM('#00FF85'), -1.86, 1.86, 1.58, 1.64, -0.02, 0.02);
    LOOP_BILL.userData.glow = glowSprite(B, 0, 2.55, -0.3, 5.0, '#00FF85', 0.25); }
  // el muro curvo con los anuncios (por dentro)
  const adT = flatTex((g, w, h) => {
    const P = [['DÍA 0', '#E51C23', '#F5F0E8'], ['LUNES OTRA VEZ', '#08090C', '#00FF85'], ['↻ ↻ ↻', '#FF5E00', '#08090C'], ['EMPIEZO EL LUNES', '#F5F0E8', '#E51C23'], ['VUELTA 156', '#08090C', '#FF5E00'], ['SE VALE TODO', '#00FF85', '#08090C']];
    const n = P.length, cw = w / n;
    P.forEach(([t, bg, fg], k) => { g.fillStyle = bg; g.fillRect(k * cw + 6, 10, cw - 12, h - 20); g.fillStyle = fg; g.font = `900 ${t.length > 10 ? 44 : 70}px "DejaVu Sans"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, k * cw + cw / 2, h / 2 + 4); });
  }, 2048, 160);
  adT.wrapS = THREE.RepeatWrapping; adT.repeat.set(-4, 1);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 0.9, 96, 1, true), stdM('#ffffff', { map: adT, side: THREE.BackSide, roughness: 0.7, emissive: col('#ffffff'), emissiveMap: adT, emissiveIntensity: 0.45 })); wall.position.set(cx, 0.45, 0); G.add(wall);
  const wall2 = new THREE.Mesh(new THREE.CylinderGeometry(7.25, 7.25, 0.12, 96, 1, true), neonM('#00FF85')); wall2.position.set(cx, 0.95, 0); G.add(wall2);
  // gradas vacías y escalonadas en círculo
  const seats = flatTex((g, w, h) => { const r = mulberry32(8); g.fillStyle = '#0c0e10'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = r() < 0.06 ? '#3a3e44' : r() < 0.5 ? '#14221a' : '#2a1012'; g.fillRect(x + 2, 6, 12, h - 12); } }, 512, 32);
  seats.wrapS = THREE.RepeatWrapping; seats.repeat.set(30, 1);
  for (let s = 0; s < 8; s++) { const r0 = 7.5 + s * 0.7, y = 1.0 + s * 0.5;
    const st = new THREE.Mesh(new THREE.CylinderGeometry(r0 + 0.7, r0 + 0.7, 0.5, 96, 1, true), stdM('#ffffff', { map: seats, side: THREE.BackSide, roughness: 0.8 })); st.position.set(cx, y, 0); G.add(st);
    const tp = new THREE.Mesh(new THREE.RingGeometry(r0, r0 + 0.7, 96), stdM('#101214', { side: THREE.DoubleSide })); tp.rotation.x = -Math.PI / 2; tp.position.set(cx, y + 0.25, 0); G.add(tp); }
  // el techo: aro de focos (verde y naranja) y conos de luz sobre la pista
  const truss = new THREE.Mesh(new THREE.TorusGeometry(LOOP_R + 0.2, 0.06, 8, 96), stdM('#2a2e34', { metalness: 0.7, roughness: 0.4 })); truss.rotation.x = Math.PI / 2; truss.position.set(cx, 4.6, 0); G.add(truss);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, x = cx + (LOOP_R + 0.2) * Math.sin(a), z = (LOOP_R + 0.2) * Math.cos(a), c = k % 2 ? '#FF5E00' : '#00FF85';
    cyl(G, stdM('#1a1c20'), x, 4.38, 4.56, z, 0.1, 0.07, 10); glowSprite(G, x, 4.36, z, 0.55, c, 0.9);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4.3, 24, 1, true), new THREE.MeshBasicMaterial({ color: col(c), transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
    cone.position.set(x, 2.2, z); cone.renderOrder = 3; G.add(cone); LOOP_SPOTS.push(cone); }
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.3; rod(G, stdM('#1a1c22', { metalness: 0.6 }), V3(cx + 7.0 * Math.sin(a), 0, 7.0 * Math.cos(a)), V3(cx + (LOOP_R + 0.2) * Math.sin(a), 4.6, (LOOP_R + 0.2) * Math.cos(a)), 0.05, 6); }
  fogPlane(G, cx, 2.5, -12, 30, 8, '#0a1a12', 0.35);
}
const lpGreen = plight(LOOP_G, '#00FF85', 0, 10, LOOP_X, 3, 0), lpOrange = plight(LOOP_G, '#FF5E00', 0, 10, LOOP_X, 3, 0), lpBill = plight(LOOP_G, '#00FF85', 0, 8, LOOP_X, 2.5, 0);
// ================================================================== EL ESTUDIO DE LA PELÍCULA REPETIDA: piso negro brillante con rejilla verde, la tira de película gigante LUN…DOM al fondo,
// el proyector que la ilumina, andamios con focos, el letrero SEMANA EN BUCLE; la escalera de 4 bloques de neón (LUN ✓ … JUE ✓) que se derrumba en rojo
// el domingo hasta el DÍA 0 (con la basura del fin de semana), y al lado la escalera dorada de 7 días (LUN … DOM) hasta la CIMA
const STAIR_G = new THREE.Group(); scene.add(STAIR_G);
const B0 = STAIR_X + 0.3, BW = 0.9, BRISE = 0.35, BZ = 0.5;                  // la escalera de la semana (4 bloques)
const B2 = STAIR_X + 9.0, BRISE2 = 0.3;                                    // la escalera de 7 días
const DAY0_X = B0 - 0.55;
const STEPS1 = [], STEPS2 = [], JUNK = []; let PROJ_BEAM = null, SUMMIT = null, DAY0 = null;
const blockTop1 = (x) => (x < B0 ? 0 : x < B0 + 4 * BW ? BRISE * (Math.floor((x - B0) / BW) + 1) : 0);
const blockTop2 = (x) => (x < B2 ? 0 : x < B2 + 7 * BW ? BRISE2 * (Math.floor((x - B2) / BW) + 1) : x < B2 + 7 * BW + 1.8 ? BRISE2 * 8 : 0);
const faceTex = (txt, bg, fg, sub = '') => labelTex([{ t: txt, size: sub ? 150 : 170, y: sub ? 150 : 200, c: fg }, ...(sub ? [{ t: sub, size: 92, y: 300, c: fg }] : [])], 512, 400, { bg });
{
  const G = STAIR_G, X0 = STAIR_X - 8;
  const grid = flatTex((g, w, h) => { g.fillStyle = '#060807'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,255,133,0.16)'; g.lineWidth = 2; for (let k = 0; k <= w; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, h); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(w, k); g.stroke(); } }, 512, 512);
  grid.wrapS = grid.wrapT = THREE.RepeatWrapping; grid.repeat.set(14, 6);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(34, 16), stdM('#ffffff', { map: grid, roughness: 0.25, metalness: 0.4 })); fl.rotation.x = -Math.PI / 2; fl.position.set(STAIR_X + 6, 0, 0); G.add(fl);
  // la tira de película gigante al fondo (LUN … DOM en bucle)
  const film = flatTex((g, w, h) => {
    g.fillStyle = '#0a0a0c'; g.fillRect(0, 0, w, h);
    for (let x = 10; x < w; x += 40) { g.fillStyle = '#d8d4cc'; rrect(g, x, 14, 22, 30, 5); g.fill(); rrect(g, x, h - 44, 22, 30, 5); g.fill(); }
    const D = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'], cw = w / 7;
    D.forEach((d, k) => { const x = k * cw + 16; const gr = g.createLinearGradient(0, 60, 0, h - 60); const hot = k >= 4;
      gr.addColorStop(0, hot ? '#4a0a0e' : '#0a3a22'); gr.addColorStop(1, hot ? '#1a0406' : '#04140c'); g.fillStyle = gr; g.fillRect(x, 60, cw - 32, h - 120);
      g.fillStyle = hot ? '#E51C23' : '#00FF85'; g.font = '900 64px "DejaVu Sans"'; g.textAlign = 'center'; g.fillText(d, x + (cw - 32) / 2, 150);
      g.strokeStyle = hot ? '#FF5E00' : '#00FF85'; g.lineWidth = 9; g.lineCap = 'round'; const sx = x + (cw - 32) / 2, sy = 300;
      g.beginPath(); g.arc(sx, sy - 60, 26, 0, 7); g.stroke(); g.beginPath(); g.moveTo(sx, sy - 34); g.lineTo(sx, sy + 40); g.moveTo(sx, sy + 40); g.lineTo(sx - 26, sy + 100); g.moveTo(sx, sy + 40); g.lineTo(sx + 26, sy + 100);
      if (hot) { g.moveTo(sx, sy - 10); g.lineTo(sx - 40, sy + 20); g.moveTo(sx, sy - 10); g.lineTo(sx + 44, sy - 40); } else { g.moveTo(sx, sy - 10); g.lineTo(sx - 30, sy - 50); g.moveTo(sx, sy - 10); g.lineTo(sx + 30, sy - 50); }
      g.stroke(); g.fillStyle = 'rgba(245,240,232,0.6)'; g.font = '700 30px "DejaVu Sans"'; g.fillText(hot ? 'BORRADO' : '✓', x + (cw - 32) / 2, h - 90); });
  }, 2048, 512);
  film.wrapS = THREE.RepeatWrapping; film.repeat.set(2, 1);
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(26, 3.4), stdM('#ffffff', { map: film, roughness: 0.6, emissive: col('#ffffff'), emissiveMap: film, emissiveIntensity: 0.55 })); fm.position.set(STAIR_X + 5, 2.6, -4.2); G.add(fm);
  STAIR_G.userData.film = fm;
  box(G, stdM('#08090C'), STAIR_X - 8, STAIR_X + 18, 0, 6.5, -4.6, -4.3);
  // focos en andamios a los lados
  for (const x of [STAIR_X - 4.5, STAIR_X + 4.2, STAIR_X + 13.6]) {
    for (const z of [-3.6, -2.2]) cyl(G, metalM, x, 0, 4.4, z, 0.05, 0.05, 8);
    for (const y of [1.4, 2.8, 4.2]) rod(G, metalM, V3(x, y, -3.6), V3(x, y, -2.2), 0.04, 6);
    for (let k = 0; k < 2; k++) { const c = k % 2 ? '#FF5E00' : '#00FF85'; box(G, stdM('#15171c'), x - 0.16, x + 0.16, 4.3, 4.6, -3.3 + k * 0.9 - 0.14, -3.3 + k * 0.9 + 0.14); glowSprite(G, x, 4.3, -3.3 + k * 0.9 + 0.18, 0.6, c, 0.8); }
  }
  neonSign(G, 'SEMANA EN BUCLE', STAIR_X - 2.6, 4.7, -4.25, 4.2, 0.62, '#00FF85', 96);
  neonSign(G, 'TU CIMA', B2 + 7.2, 5.0, -4.25, 2.6, 0.62, '#FFB703', 110);
  // el proyector (a la izquierda, en alto) con su haz
  { const P = new THREE.Group(); P.position.set(STAIR_X - 5.6, 3.0, 1.0); G.add(P);
    box(P, stdM('#1a1c20', { metalness: 0.6, roughness: 0.35 }), -0.4, 0.4, -0.25, 0.25, -0.3, 0.3);
    for (const z of [-0.18, 0.18]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 24), stdM('#2a2e34', { metalness: 0.7 })); r.position.set(-0.1, 0.55, z); r.rotation.y = Math.PI / 2; P.add(r); }
    cyl(P, metalM, 0, -1.6, -0.25, 0, 0.05, 0.05, 8); const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.2, 16), stdM('#0a0a0c', { metalness: 0.8 })); ln.rotation.z = Math.PI / 2; ln.position.set(0.5, 0, 0); P.add(ln);
    glowSprite(P, 0.62, 0, 0, 0.7, '#fff8e0', 0.9); PROJ_BEAM = beam(G, '#e8fff0'); }
  // el DÍA 0 (la baldosa roja del suelo)
  DAY0 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.02, 1.0), stdM('#ffffff', { map: labelTex([{ t: 'DÍA 0', size: 150, y: 260, c: '#F5F0E8' }], 512, 512, { bg: '#7a0a10' }), roughness: 0.5, emissive: col('#E51C23'), emissiveIntensity: 0.2 }));
  DAY0.position.set(DAY0_X, 0.01, 0); G.add(DAY0);
  // la escalera de la semana: LUN MAR MIÉ JUE (columnas de neón; se encienden al pisarlas; el domingo se derrumban en rojo)
  ['LUN', 'MAR', 'MIÉ', 'JUE'].forEach((d, k) => {
    const h = BRISE * (k + 1), mat = stdM('#0e2a1c', { roughness: 0.35, metalness: 0.2, emissive: col('#00FF85'), emissiveIntensity: 0.05 });
    const grp = new THREE.Group(); grp.position.set(B0 + BW * k + BW / 2, 0, -BZ); G.add(grp);          // pivote: la arista de abajo, atrás (se vencen hacia el fondo)
    const m = new THREE.Mesh(new THREE.BoxGeometry(BW - 0.02, h, 2 * BZ), mat); m.position.set(0, h / 2, BZ); grp.add(m);
    const fT = faceTex(d + ' ✓', '#082014', '#00FF85'), fM = new THREE.MeshBasicMaterial({ map: fT, transparent: true, toneMapped: false, opacity: 0.35 });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(BW * 0.86, Math.min(h * 0.9, 0.7)), fM); f.position.set(0, h - Math.min(h * 0.9, 0.7) / 2 - 0.03, 2 * BZ + 0.006); grp.add(f);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(BW - 0.02, 0.03, 2 * BZ + 0.01), neonM('#00FF85', 0.9)); edge.position.set(0, h + 0.005, BZ); grp.add(edge);
    STEPS1.push({ grp, m, mat, fM, edge, h, k });
  });
  // la basura del fin de semana (aparece el domingo alrededor del DÍA 0): caja de pizza, latas, bolsas de papas, la cartera vacía
  const pz = new THREE.Group(); pz.position.set(DAY0_X - 0.75, 0, 0.55); pz.rotation.y = 0.5; G.add(pz);
  box(pz, stdM('#c89a5a', { roughness: 0.9 }), -0.3, 0.3, 0, 0.05, -0.3, 0.3); const lid = box(pz, stdM('#d8aa6a', { roughness: 0.9 }), -0.3, 0.3, 0.05, 0.06, -0.3, 0.3);
  const pzT = labelTex([{ t: 'PIZZA', size: 120, y: 260, c: '#E51C23' }], 512, 512, { bg: '#d8aa6a' }); lid.material = stdM('#ffffff', { map: pzT, roughness: 0.9 });
  JUNK.push(pz);
  [[0.45, 0.7, '#E51C23'], [0.75, 0.35, '#FF5E00'], [-1.1, -0.2, '#00FF85'], [0.2, 0.95, '#E51C23']].forEach(([dx, dz, c], k) => {
    const g2 = new THREE.Group(); g2.position.set(DAY0_X + dx, 0, dz); G.add(g2);
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 14), stdM(c, { metalness: 0.7, roughness: 0.3 })); if (k % 2) { can.rotation.z = Math.PI / 2; can.position.y = 0.045; } else can.position.y = 0.08; g2.add(can); JUNK.push(g2); });
  [[-0.9, 0.85, 0.3], [0.9, -0.5, -0.4]].forEach(([dx, dz, ry]) => { const g2 = new THREE.Group(); g2.position.set(DAY0_X + dx, 0, dz); g2.rotation.y = ry; G.add(g2);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.36), stdM('#ffffff', { map: labelTex([{ t: 'PAPAS', size: 110, y: 260, c: '#08090C' }], 512, 512, { bg: '#FFB703' }), roughness: 0.4, metalness: 0.4 })); b.position.y = 0.04; b.rotation.z = 0.15; g2.add(b); JUNK.push(g2); });
  { const g2 = new THREE.Group(); g2.position.set(DAY0_X + 0.6, 0, 1.05); g2.rotation.y = -0.4; G.add(g2);
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.15), stdM('#3a2416', { roughness: 0.8 })); wl.position.y = 0.015; g2.add(wl);
    const tg = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.07), basic(col('#ffffff'), { map: labelTex([{ t: '$0', size: 100, y: 80, c: '#E51C23' }], 256, 128, { bg: '#F5F0E8' }) })); tg.position.set(0, 0.032, 0); tg.rotation.x = -Math.PI / 2; g2.add(tg); JUNK.push(g2); }
  // la escalera dorada de 7 días + la CIMA
  ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'].forEach((d, k) => {
    const h = BRISE2 * (k + 1), wk = k >= 5, mat = stdM(wk ? '#FFB703' : '#0e2a1c', wk ? { metalness: 0.85, roughness: 0.25, emissive: col('#6a4a00'), emissiveIntensity: 0.4 } : { roughness: 0.35, metalness: 0.2, emissive: col('#00FF85'), emissiveIntensity: 0.12 });
    const m = box(G, mat, B2 + BW * k + 0.01, B2 + BW * (k + 1) - 0.01, 0, h, -BZ, BZ);
    const fM = new THREE.MeshBasicMaterial({ map: faceTex(d, wk ? '#3a2600' : '#082014', wk ? '#FFB703' : '#00FF85', wk ? 'SAGRADO' : '✓'), transparent: true, toneMapped: false, opacity: 0.9 });
    const fh = Math.min(h * 0.9, 0.62), f = new THREE.Mesh(new THREE.PlaneGeometry(BW * 0.86, fh), fM); f.position.set(B2 + BW * k + BW / 2, h - fh / 2 - 0.03, BZ + 0.006); G.add(f);
    const edge = box(G, neonM(wk ? '#FFB703' : '#00FF85', 0.95), B2 + BW * k + 0.01, B2 + BW * (k + 1) - 0.01, h, h + 0.03, -BZ, BZ + 0.005);
    STEPS2.push({ m, mat, fM, edge, h, k });
  });
  { const h = BRISE2 * 8; SUMMIT = box(G, goldM, B2 + 7 * BW, B2 + 7 * BW + 1.8, 0, h, -BZ - 0.2, BZ + 0.2); box(G, neonM('#FFB703'), B2 + 7 * BW, B2 + 7 * BW + 1.8, h, h + 0.035, -BZ - 0.2, BZ + 0.2);
    const fl2 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), basic(col('#ffffff'), { map: labelTex([{ t: 'CIMA', size: 200, y: 150, c: '#08090C' }], 512, 256, { bg: '#FFB703' }) })); fl2.position.set(B2 + 7 * BW + 0.9, h - 0.36, BZ + 0.206); G.add(fl2);
    // la bandera PROGRESO
    const fx = B2 + 7 * BW + 1.72; cyl(G, stdM('#e8e4dc', { metalness: 0.5 }), fx, h, h + 1.9, -0.35, 0.025, 0.025, 8);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5, 8, 2), stdM('#ffffff', { map: labelTex([{ t: 'PROGRESO', size: 90, y: 128, c: '#08090C' }], 512, 256, { bg: '#00FF85' }), side: THREE.DoubleSide, roughness: 0.7 })); flag.position.set(fx + 0.46, h + 1.62, -0.35); G.add(flag); SUMMIT.userData.flag = flag;
    SUMMIT.userData.glow = glowSprite(G, B2 + 7 * BW + 0.9, h + 0.3, 0, 3.2, '#FFB703', 0.0); }
  // los íconos de los hábitos sobre SÁB y DOM: la luna (sueño), la botella (agua), el libro (hábito)
  { const ic = (t, c, x, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), basic(col('#ffffff'), { map: labelTex([{ t, size: t.length > 1 ? 90 : 180, y: 140, c, shadow: c, blur: 24 }], 256, 256), transparent: true, depthWrite: false })); m.position.set(x, y, 0.1); G.add(m); return m; };
    STAIR_G.userData.icons = [ic('☾', '#F5F0E8', B2 + 5 * BW + 0.25, BRISE2 * 6 + 0.32), ic('H₂O', '#00E5FF', B2 + 5 * BW + 0.65, BRISE2 * 6 + 0.32), ic('★', '#FFB703', B2 + 6 * BW + 0.45, BRISE2 * 7 + 0.32)]; }
}
const stKey = new THREE.DirectionalLight(col('#e8fff0'), 0); stKey.position.set(STAIR_X + 3, 7, 7); stKey.target.position.set(STAIR_X + 2, 0, 0); STAIR_G.add(stKey, stKey.target);
const stGreen = plight(STAIR_G, '#00FF85', 0, 9, STAIR_X + 1, 2.6, 2.4), stRed = plight(STAIR_G, '#E51C23', 0, 9, STAIR_X + 1, 2.0, 2.0), stOrange = plight(STAIR_G, '#FF5E00', 0, 9, STAIR_X - 3, 3, 1), stGold = plight(STAIR_G, '#FFB703', 0, 7, B2 + 4, 3, 2);
// ================================================================== LA MESA DE DIBUJO GIGANTE: el papel cuadriculado infinito, el lápiz gigante, la regla, el sacapuntas con virutas, la taza
// con su mancha, la lámpara de mesa enorme; la torre dorada de 5 pisos (LUN … VIE) y el borrador rojo gigante SÁB · DOM que la frota
const ERASE_G = new THREE.Group(); scene.add(ERASE_G);
const EX = ERASE_X, FLOOR_H = 0.3, TW = 0.9;
const FLOORS = []; let ERASER = null, ELAMP = null;
{
  const G = ERASE_G;
  const paper = flatTex((g, w, h) => { g.fillStyle = '#ece6da'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,120,200,0.22)'; g.lineWidth = 2; for (let k = 0; k <= w; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, h); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(w, k); g.stroke(); }
    g.strokeStyle = 'rgba(40,120,200,0.4)'; g.lineWidth = 3; for (let k = 0; k <= w; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, h); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(w, k); g.stroke(); } }, 512, 512);
  paper.wrapS = paper.wrapT = THREE.RepeatWrapping; paper.repeat.set(10, 6);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(26, 14), stdM('#ffffff', { map: paper, roughness: 0.95 })); pl.rotation.x = -Math.PI / 2; pl.position.set(EX + 1, 0, -1); G.add(pl);
  // el borde de la hoja y la madera de la mesa
  box(G, stdM('#ffffff', { map: tiled(T_WOOD, 6, 2), roughness: 0.5 }), EX - 16, EX + 18, -0.3, -0.02, -20, 8);
  // trazos de lápiz en el papel (planos, bocetos de la semana)
  const sk = flatTex((g, w, h) => { g.strokeStyle = 'rgba(30,30,40,0.55)'; g.lineWidth = 5; g.lineCap = 'round'; g.font = 'italic 700 64px "Liberation Serif"'; g.fillStyle = 'rgba(30,30,40,0.55)';
    g.fillText('plan: lun → vie', 40, 90); g.beginPath(); g.moveTo(40, 160); g.lineTo(460, 160); g.stroke(); for (let k = 0; k < 5; k++) { g.strokeRect(60 + k * 80, 380 - k * 40, 70, 40 + k * 40); } g.fillText('✓ ✓ ✓ ✓ ✓', 60, 470); }, 512, 512);
  const skm = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), basic(col('#ffffff'), { map: sk, transparent: true, depthWrite: false })); skm.rotation.x = -Math.PI / 2; skm.position.set(EX - 2.4, 0.004, -1.6); G.add(skm);
  // el lápiz gigante (cruzado al fondo)
  { const P = new THREE.Group(); P.position.set(EX - 1.5, 0.28, -3.6); P.rotation.y = 0.35; G.add(P);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 6.0, 6), stdM('#FFB703', { roughness: 0.5 })); body.rotation.z = Math.PI / 2; P.add(body);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 6), stdM('#e8c89a', { roughness: 0.8 })); tip.rotation.z = -Math.PI / 2; tip.position.x = 3.45; P.add(tip);
    const lead = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 6), stdM('#1a1a20')); lead.rotation.z = -Math.PI / 2; lead.position.x = 3.82; P.add(lead);
    const fer = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.4, 12), stdM('#c8ccd4', { metalness: 0.8, roughness: 0.3 })); fer.rotation.z = Math.PI / 2; fer.position.x = -3.2; P.add(fer);
    const rub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.4, 12), stdM('#E51C23', { roughness: 0.8 })); rub.rotation.z = Math.PI / 2; rub.position.x = -3.6; P.add(rub); }
  // la regla gigante
  { const rt = flatTex((g, w, h) => { g.fillStyle = '#e8e4d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#08090C'; for (let k = 0; k < 60; k++) { const x = 8 + k * (w - 16) / 60; g.fillRect(x, 0, 3, k % 5 ? 30 : 60); if (k % 10 === 0) { g.font = '700 34px "DejaVu Sans"'; g.fillText(String(k / 10), x + 6, 100); } } }, 1024, 128);
    const r = box(G, stdM('#ffffff', { map: rt, roughness: 0.4, transparent: true, opacity: 0.92 }), EX + 2.2, EX + 7.6, 0, 0.05, -2.4, -1.7); r.rotation.y = -0.12; }
  // el sacapuntas con virutas y la taza con su mancha
  { box(G, stdM('#00FF85', { roughness: 0.4, metalness: 0.3 }), EX + 3.4, EX + 4.0, 0, 0.45, -3.4, -2.9); box(G, stdM('#c8ccd4', { metalness: 0.8, roughness: 0.3 }), EX + 3.4, EX + 3.6, 0.15, 0.4, -2.9, -2.85);
    const r = mulberry32(12); for (let k = 0; k < 10; k++) { const v = new THREE.Mesh(new THREE.TorusGeometry(0.08 + r() * 0.06, 0.02, 4, 10, 4), stdM(k % 2 ? '#FFB703' : '#e8c89a', { side: THREE.DoubleSide })); v.position.set(EX + 4.3 + r() * 0.9, 0.03, -3.0 + r() * 0.8); v.rotation.set(Math.PI / 2, 0, r() * 6); G.add(v); }
    const mug = cyl(G, stdM('#08090C', { roughness: 0.4 }), EX - 4.6, 0, 1.1, -2.6, 0.5, 0.5, 28); const hd = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 8, 20), stdM('#08090C')); hd.position.set(EX - 5.1, 0.6, -2.6); hd.rotation.y = Math.PI / 2; G.add(hd);
    const mt = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), basic(col('#ffffff'), { map: labelTex([{ t: 'LUNES', size: 90, y: 64, c: '#00FF85' }], 256, 128, { bg: '#08090C' }) })); mt.position.set(EX - 4.6, 0.6, -2.09); G.add(mt);
    const st = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 32), basic(col('#8a5a2a'), { transparent: true, opacity: 0.4, depthWrite: false })); st.rotation.x = -Math.PI / 2; st.position.set(EX - 3.3, 0.005, -0.8); G.add(st); }
  // la lámpara de mesa gigante (arriba a la izquierda)
  { const L = new THREE.Group(); L.position.set(EX - 3.4, 0, -2.0); G.add(L);
    cyl(L, stdM('#1a1c22', { metalness: 0.7 }), 0, 0, 0.12, 0, 0.6, 0.6, 24); rod(L, stdM('#2a2e34', { metalness: 0.8, roughness: 0.3 }), V3(0, 0.1, 0), V3(0.6, 3.6, 0.5), 0.06, 8); rod(L, stdM('#2a2e34', { metalness: 0.8 }), V3(0.6, 3.6, 0.5), V3(2.4, 4.4, 1.4), 0.06, 8);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.9, 24, 1, true), stdM('#E51C23', { side: THREE.DoubleSide, roughness: 0.5 })); shade.position.set(2.6, 4.2, 1.5); shade.rotation.z = -0.5; L.add(shade);
    glowSprite(L, 2.8, 3.85, 1.6, 1.4, '#fff0d0', 0.85); ELAMP = beam(G, '#fff0d0'); }
  // LA TORRE DORADA: 5 pisos LUN … VIE (se borran desde arriba; se reparan con oro)
  ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE'].forEach((d, k) => {
    const grp = new THREE.Group(); grp.position.set(EX, FLOOR_H * k, 0); G.add(grp);
    const mat = stdM('#FFB703', { metalness: 0.85, roughness: 0.25, emissive: col('#6a4a00'), emissiveIntensity: 0.35, transparent: true });
    const m = new THREE.Mesh(new THREE.BoxGeometry(TW, FLOOR_H - 0.012, TW), mat); m.position.y = FLOOR_H / 2; grp.add(m);
    const fM = new THREE.MeshBasicMaterial({ map: labelTex([{ t: d, size: 150, y: 140, c: '#08090C' }], 512, 256, { bg: 'rgba(0,0,0,0)' }), transparent: true, toneMapped: false, depthWrite: false });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(TW * 0.7, FLOOR_H * 0.8), fM); f.position.set(0, FLOOR_H / 2, TW / 2 + 0.004); grp.add(f);
    FLOORS.push({ grp, m, mat, fM, k });
  });
  // EL BORRADOR GIGANTE: la goma roja, la funda SÁB · DOM
  { ERASER = new THREE.Group(); G.add(ERASER);
    const rub = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 0.8), stdM('#E51C23', { roughness: 0.85 })); rub.position.y = 0.3; ERASER.add(rub);
    const tipM = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.76), stdM('#b8121a', { roughness: 0.95 })); tipM.position.y = 0.04; ERASER.add(tipM);
    const sl = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.64, 0.84), stdM('#ffffff', { map: labelTex([{ t: 'SÁB · DOM', size: 110, y: 128, c: '#F5F0E8' }], 512, 256, { bg: '#08090C' }), roughness: 0.6 })); sl.position.set(0.12, 0.32, 0); ERASER.add(sl);
    ERASER.userData.glow = glowSprite(ERASER, -0.75, 0.3, 0.2, 1.4, '#FFB703', 0); }
}
const erKey = new THREE.DirectionalLight(col('#fff2e0'), 0); erKey.position.set(EX - 1, 7, 6); erKey.target.position.set(EX, 0, 0); ERASE_G.add(erKey, erKey.target);
const erLamp = plight(ERASE_G, '#fff0d0', 0, 10, EX - 0.8, 4.0, 0), erRed = plight(ERASE_G, '#E51C23', 0, 6, EX + 1, 2, 1.2), erGold = plight(ERASE_G, '#FFB703', 0, 4, EX - 1, 1.4, 0.8);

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

const T = { END: 75.5, STAIRS: 6.55, FRIDAY: 16.0, SUNDAY: 19.85, MATH: 26.8, FLIP1: 36.25, ERASE: 41.46, FLIP2: 53.55, CLIMB: 61.75 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['loop', 0], ['stairs', 'STAIRS'], ['friday', 'FRIDAY'], ['stairs', 'SUNDAY'], ['math', 'MATH'], ['flip1', 'FLIP1'], ['erase', 'ERASE'], ['flip2', 'FLIP2'], ['climb', 'CLIMB']];
function setAt(t) { let s = 'loop'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { friday: 1, math: 1, flip1: 1, flip2: 1 };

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
  // T7 E04: sentado en el suelo hundido (piernas al frente), la mano a la panza, el dios en la cima, frenar el borrador (brazos al frente), el empujón
  floorSlump: { lean: 30, head: 30, ua_l: 20, fa_l: 30, ua_r: 24, fa_r: 34, th_l: 86, sh_l: -2, th_r: 84, sh_r: 0 },
  floorBelly: { lean: -10, head: 18, ua_l: 30, fa_l: 110, ua_r: 26, fa_r: 100, th_l: 86, sh_l: -2, th_r: 84, sh_r: 0 },
  godPose: { lean: -8, head: -22, ua_l: -150, fa_l: -10, ua_r: 152, fa_r: 10, th_l: -14, sh_l: 0, th_r: 14, sh_r: 0 },
  holdBack: { lean: 18, head: -4, ua_l: 84, fa_l: 20, ua_r: 90, fa_r: 14, th_l: -30, sh_l: -14, th_r: 34, sh_r: -22 },
  shove: { lean: 26, head: -8, ua_l: 96, fa_l: 0, ua_r: 100, fa_r: 0, th_l: -36, sh_l: -10, th_r: 44, sh_r: -26 },
  dizzy: { lean: 10, head: 16, ua_l: 30, fa_l: 40, ua_r: 26, fa_r: 44, th_l: -10, sh_l: 0, th_r: 12, sh_r: 0 },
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
// ------------------------------------------------------------------ coreografía del héroe (T7 E04): corre de perfil en la pista circular (vueltas eternas bajo el cartel AÑO 1-2-3); sube la escalera de la
// semana (LUN … JUE, dos pisadas por bloque, el pie de adelante pisa en su palabra) y se cree un dios; el domingo la torre se derrumba y él cae de espaldas al DÍA 0, sentado entre la basura;
// se levanta en «empezando de cero»; en la mesa de dibujo ve el borrador gigante frotar su torre dorada, lo frena con las manos kintsugi en «cinco», aguanta y lo empuja lejos en «viernes»;
// en el cierre sube de perfil la escalera dorada de 7 días hasta la CIMA y alza el puño
const LOOPW = { plan: null }, CL1 = { plan: null }, CL2 = { plan: null };
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0, phone: 0 });
let CL1_END = 0, CL2_END = 0, LOOP_A0 = 0;
// un plan de pisadas con tiempos propios: [[t, lado, x], ...] sobre el suelo gy(x)
function planFrom(list, F0, gy) { const FE = list.map(([t, side, x]) => ({ t, side, x, y: gy(x) })); return { FE, t0: FE[0].t, per: 0.42, sg: 1, F0: { r: { x: F0[0], y: gy(F0[0]) }, l: { x: F0[1], y: gy(F0[1]) } } }; }
function buildPlans() {
  LOOPW.plan = walkPlan(EV.steps.loop, 0, LOOP_STRIDE, () => 0, true);
  // el cartel AÑO: donde está la cadera en el primer paso (0.9 s)
  LOOP_A0 = hipOf(LOOPW.plan, EV.ano_pass[0]).x / LOOP_R; LOOP_BILL.rotation.y = LOOP_A0;
  const L1 = [];
  EV.climb1.forEach((t, k) => { const c = B0 + BW * (k + 0.5), lead = k % 2 ? 'l' : 'r'; L1.push([t, lead, c + 0.13], [t + 0.32, lead === 'r' ? 'l' : 'r', c - 0.13]); });
  CL1.plan = planFrom(L1, [DAY0_X + 0.07, DAY0_X - 0.12], blockTop1); CL1_END = L1[L1.length - 1][0] + 0.1;
  const L2 = [];
  EV.climb2.forEach((t, k) => { const c = k < 7 ? B2 + BW * (k + 0.5) : B2 + 7 * BW + 0.55, lead = k % 2 ? 'l' : 'r'; L2.push([t, lead, c + 0.13], [t + 0.28, lead === 'r' ? 'l' : 'r', c - 0.13]); });
  CL2.plan = planFrom(L2, [B2 - 0.5, B2 - 0.72], blockTop2); CL2_END = L2[L2.length - 1][0] + 0.1;
  buildShots();
}
// el lado de la pantalla hacia donde mira alguien que mira en la dirección del mundo (dx, dz), según la cámara
function faceW(dx, dz, t, set) { const c = camKeys(t, set, null); const s = dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw); return s >= 0 ? 1 : -1; }
// brillo dorado kintsugi: nace en «cinco» (las manos frenan el borrador), crece al empujarlo y vuelve en la subida dorada
function kin(t) {
  if (t >= T.ERASE && t < T.FLIP2) return clamp(0.45 * smooth(prog(t, EV.cinco - 0.1, EV.cinco + 0.3)) + 0.25 * smooth(prog(t, EV.celebrar, EV.autodestruirte)) + 0.3 * smooth(prog(t, EV.viernes2 - 0.1, EV.viernes2 + 0.4)));
  if (t >= T.CLIMB) return clamp(0.4 + 0.3 * smooth(prog(t, EV.sabado2, EV.domingo3 + 0.4)) + 0.3 * smooth(prog(t, EV.lunes2 - 0.1, EV.lunes2 + 0.5)));
  return 0;
}
const crackAt = (t) => (t >= T.ERASE && t < T.FLIP2 ? smooth(prog(t, EV.cinco - 0.1, EV.viernes2)) : t >= T.CLIMB ? 1 : 0);
// una secuencia de poses: [[t0, pose, fs], ...] con fundidos cortos
function seqPose(t, L, f = 0.22) {
  let p = breathe(PS[L[0][1]], t, 0.4), fs = L[0][2] || 1;
  for (let k = 1; k < L.length; k++) { const [t0, n, s] = L[k]; if (t < t0 - f) break; p = mix(p, breathe(PS[n], t, 0.4), smooth(prog(t, t0 - f, t0))); if (t >= t0 - f * 0.5 && s) fs = s; }
  return { p, fs };
}
// la pista circular: la coordenada de la pista s (m) -> el punto del anillo
const loopPt = (s, y = 0) => { const a = s / LOOP_R; return V3(LOOP_X + LOOP_R * Math.sin(a), y, LOOP_R * Math.cos(a)); };
const loopA = (t) => hipOf(LOOPW.plan, t).x / LOOP_R;
// la caída del domingo: de la cima del bloque JUE, de espaldas, hasta sentarse en el DÍA 0
const FALL0 = () => EV.domingo + 0.05, FALL1 = () => EV.domingo + 0.62;
// el borrador: baja, frota, lo frenas en «cinco», forcejeo, y sale volando en «viernes»
function eraserAt(t) {
  const t0 = T.ERASE, tf = EV.borrar - 0.05, tc = EV.cinco, tv = EV.viernes2;
  const e5 = smooth(prog(t, tf + 0.1, EV.costo)), e4 = 0.55 * smooth(prog(t, EV.costo + 0.1, tc - 0.05));
  let x = EX + 0.15, y = FLOOR_H * 5 + 0.0, rz = 0, ry = 0;
  if (t < tf) { const u = easeOut(prog(t, t0 - 0.05, t0 + 0.35)); y = lerp(4.6, FLOOR_H * 5, u); }
  else if (t < tc - 0.12) { const ph = (t - tf) * 2 * Math.PI * 3.1; x = EX + 0.1 + 0.28 * Math.sin(ph); rz = 0.06 * Math.cos(ph); y = FLOOR_H * (5 - e5 - (t > EV.costo ? e4 : 0)) + 0.01 * Math.abs(Math.sin(ph * 2)); }
  else if (t < tv) { const u = smooth(prog(t, tc - 0.12, tc)), xs = EX - 0.12, ys = FLOOR_H * (4 - 0.55) + 0.02; x = lerp(EX + 0.1, xs, u) + 0.015 * Math.sin(t * 47) + 0.03 * win(t, EV.autodestruirte - 0.2, tv, 0.2) * Math.sin(t * 23); y = ys + 0.01 * Math.sin(t * 39); rz = -0.04 * u - 0.03 * win(t, EV.autodestruirte - 0.2, tv, 0.2); }
  else { const dt = t - tv; x = EX - 0.12 + 5.5 * dt; y = FLOOR_H * 3.45 + 0.02 + 3.2 * dt - 4.9 * dt * dt; rz = -4 * dt; ry = 0.8 * dt; if (y < -1) y = -1; }
  const fix = smooth(prog(t, tv + 0.2, tv + 0.9));
  return { x, y, rz, ry, e5: e5 * (1 - fix), e4: e4 * (1 - fix), fix };
}
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = 0;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'loop') {
    // corre de perfil, vuelta tras vuelta; en «campeón» va mareado
    const W = LOOPW.plan, Hh = hipOf(W, t), ph = Math.PI * (t - W.t0) / W.per;
    const fr = loopPt(Hh.r.x), fl = loopPt(Hh.l.x), hp = loopPt(Hh.x);
    r.legW.push({ side: 'r', amt: 1, w: V3(fr.x, Hh.r.y, fr.z) }, { side: 'l', amt: 1, w: V3(fl.x, Hh.l.y, fl.z) });
    const base = { ...PS.runE, lean: 15, head: -4 + 10 * smooth(prog(t, EV.circulo, EV.campeon)) }; p = { ...base };
    p.ua_l = -60 * Math.sin(ph); p.ua_r = 60 * Math.sin(ph); p.fa_l = base.fa_l + 10 * Math.sin(ph); p.fa_r = base.fa_r - 10 * Math.sin(ph); p.head += 2 * Math.sin(2 * ph);
    x = hp.x; z = hp.z; y = Hh.y - 0.03 + 0.03 * Math.abs(Math.sin(ph));
    const a = Hh.x / LOOP_R; r.fs = faceW(Math.cos(a), -Math.sin(a), t, set);
    r.mood = t >= EV.circulo ? 'tired' : t >= EV.tres ? 'grumpy' : 'fierce';
  } else if (set === 'stairs' && t < T.FRIDAY) {
    if (t < CL1.plan.FE[0].t - 0.45) { x = DAY0_X; const q = seqPose(t, [[T.STAIRS, 'stand'], [EV.pelicula, 'readUp'], [EV.cada - 0.1, 'fists']]); p = q.p; y = supportDepth(p) + 0.04; plant(x, 0.02, z, -0.12, 0.07); r.mood = t < EV.cada ? 'unsure' : 'fierce'; }
    else if (t < CL1_END) { const o = walkActor(r, CL1.plan, t, PS.climbW, z); x = o.x; y = o.y; p = o.p; p.lean = 12; r.mood = 'fierce'; }
    else { const hx = hipOf(CL1.plan, CL1_END); x = hx.x; const q = seqPose(t, [[CL1_END, 'climbW'], [EV.dios - 0.15, 'godPose']], 0.2); p = q.p; y = BRISE * 4 + supportDepth(p) + 0.02; plant(x, BRISE * 4, z, -0.13, 0.13); r.mood = t >= EV.dios - 0.15 ? 'proud' : 'fierce'; }
    r.fs = 1;
  } else if (set === 'stairs') {
    // el domingo: la torre se derrumba; cae de espaldas al DÍA 0 y se queda sentado entre la basura
    const xt = B0 + BW * 3.5, f0 = FALL0(), f1 = FALL1();
    if (t < f0) { x = xt; const q = seqPose(t, [[T.SUNDAY, 'godPose'], [EV.domingo - 0.25, 'recoil']], 0.18); p = q.p; y = BRISE * 4 + supportDepth(p) + 0.02; plant(x, BRISE * 4, z, -0.13, 0.13); r.mood = t < EV.domingo - 0.25 ? 'proud' : 'shock'; }
    else if (t < f1) { const u = prog(t, f0, f1); p = mix(PS.slipAir, PS.fallSit, smooth(prog(u, 0.55, 1))); x = lerp(xt, DAY0_X, easeInOut(u)); y = lerp(BRISE * 4 + 0.9, 0.2, u * u) + 0.7 * Math.sin(Math.PI * u) * (1 - u); r.rot = 0.5 * Math.sin(Math.PI * u); r.mood = 'shock'; }
    else if (t < EV.empezando - 0.1) {
      const q = seqPose(t, [[f1, 'fallSit'], [f1 + 0.4, 'floorSlump'], [EV.hinchado - 0.1, 'floorBelly'], [EV.basura + 0.4, 'floorSlump']], 0.2); p = q.p; x = DAY0_X;
      if (t < f1 + 0.25) p = mix(PS.fallSit, p, smooth(prog(t, f1, f1 + 0.25)));
      y = supportDepth(p) + 0.04 - 0.05 * pulseOn(t, f1, 0.12); plant(x + 0.55, 0.02, z, -0.03, 0.03);
      r.mood = t < EV.sin ? 'shock' : t < EV.hinchado ? 'tired' : t < EV.basura + 0.4 ? 'hurt' : 'tired';
    } else {
      const q = seqPose(t, [[EV.empezando - 0.1, 'handsKnees'], [EV.cero - 0.15, 'frozen'], [EV.otra - 0.05, 'shrug'], [EV.vez_e + 0.1, 'frozen']], 0.25); p = q.p; x = DAY0_X;
      const u = smooth(prog(t, EV.empezando - 0.1, EV.empezando + 0.45)); if (u < 1) p = mix(PS.floorSlump, p, u);
      y = lerp(supportDepth(PS.floorSlump) + 0.04, supportDepth(p) + 0.04, u); plant(x + lerp(0.55, 0, u), 0.02, z, lerp(-0.03, -0.13, u), lerp(0.03, 0.12, u));
      r.mood = t < EV.otra ? 'tired' : 'grumpy';
    }
    r.fs = 1;
  } else if (set === 'erase') {
    // la mesa de dibujo: ve el borrador, se lanza, lo frena con las manos kintsugi, aguanta y lo empuja lejos
    const xs = EX - 1.85, xg = EX - 1.38, E = eraserAt(t); z = 0.5;
    const lunge = smooth(prog(t, EV.cinco - 0.45, EV.cinco - 0.02));
    x = lerp(xs, xg, lunge) + (t >= EV.viernes2 ? 0.25 * easeOut(prog(t, EV.viernes2, EV.viernes2 + 0.3)) : 0);
    const q = seqPose(t, [[T.ERASE, 'recoil'], [EV.borrar + 0.3, 'awe'], [EV.costo - 0.2, 'fists'], [EV.cinco - 0.45, 'crouchRun'], [EV.cinco - 0.08, 'holdBack'], [EV.viernes2 - 0.15, 'shove'], [EV.viernes2 + 0.55, 'power']], 0.16);
    p = q.p;
    const hold = win(t, EV.cinco, EV.viernes2 - 0.1, 0.1); p.lean += hold * (2 * Math.sin(t * 31) + 4 * win(t, EV.autodestruirte - 0.2, EV.viernes2, 0.2)); p.head += hold * 2 * Math.sin(t * 27);
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.2, 0.2);
    r.fs = faceW(1, 0, t, set);
    r.mood = t < EV.borrar + 0.3 ? 'shock' : t < EV.cinco - 0.45 ? 'hurt' : t < EV.viernes2 - 0.15 ? 'fierce' : 'proud';
  } else if (set === 'climb') {
    // la subida dorada de 7 días: de perfil, sin caerse jamás; la CIMA, «guarda esto» y el puño en «sígueme»
    if (t < CL2.plan.FE[0].t - 0.45) { x = B2 - 0.6; p = breathe(PS.stand, t, 0.4); y = supportDepth(p) + 0.02; plant(x, 0, z, -0.12, 0.12); r.mood = 'fierce'; }
    else if (t < CL2_END) { const o = walkActor(r, CL2.plan, t, PS.climbW, z); x = o.x; y = o.y; p = o.p; p.lean = 10; r.mood = 'fierce'; }
    else { const hx = hipOf(CL2.plan, CL2_END); x = hx.x; const q = seqPose(t, [[CL2_END, 'climbW'], [CL2_END + 0.35, 'heroStand'], [EV.guarda - 0.1, 'point'], [EV.sigueme - 0.2, 'fistUp']], 0.22); p = q.p; y = BRISE2 * 8 + supportDepth(p) + 0.02; plant(x, BRISE2 * 8, z, -0.13, 0.13); r.mood = t >= EV.sigueme - 0.2 ? 'fierce' : 'proud'; }
    r.fs = 1;
  } else { x = 0; y = 1; r.alpha = 0; p = PS.stand; }
  if (!FLAT[set]) { const g = kin(t); r.spark = g; r.gold = 0.12 * g; r.cracks = crackAt(t); }
  r.pose = p; r.plan = null;
  if (y === null) y = supportDepth(p) + 0.022;
  r.hip = V3(x, y, z);
  return r;
}
function shadowAt(t) { const r = ACT0(); r.alpha = 0; r.hip = V3(0, -5, 0); r.pose = PS.stand; return r; }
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

// ------------------------------------------------------------------ el cartel LED de la pista circular: AÑO 1 -> AÑO 2 -> AÑO 3 (cambia cada vez que pasas debajo)
function lapAt(t) { const P = EV.ano_pass; return t < P[0] - 0.05 ? 0 : t < P[1] - 0.05 ? 1 : t < P[2] - 0.05 ? 2 : 3; }
function drawYearLED(t) {
  const L = LOOP_LED, n = lapAt(t), fl = n > 0 && t - EV.ano_pass[n - 1] < 0.4 && Math.floor(t * 20) % 2 === 0, key = n + (fl ? 'f' : '');
  if (L.last === key) return; L.last = key;
  const g = L.g, w = 1024, h = 512; g.fillStyle = '#050807'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,255,133,0.07)'; for (let x = 0; x < w; x += 10) for (let y = 0; y < h; y += 10) g.fillRect(x, y, 6, 6);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 64px "DejaVu Sans"'; g.fillStyle = '#F5F0E8'; g.fillText('INICIO · META', w / 2, 78);
  ['AÑO 1', 'AÑO 2', 'AÑO 3'].forEach((s, k) => { const on = k < n, cur = k === n - 1; g.font = `900 ${cur ? 120 : 84}px "DejaVu Sans"`; g.fillStyle = cur ? (fl ? '#F5F0E8' : '#00FF85') : on ? 'rgba(0,255,133,0.45)' : 'rgba(80,90,90,0.5)'; g.shadowColor = '#00FF85'; g.shadowBlur = cur ? 30 : 0; g.fillText(s, w / 2 + (k - 1) * 330, 270); g.shadowBlur = 0; });
  g.font = '900 64px "DejaVu Sans"'; g.fillStyle = '#E51C23'; g.fillText(n >= 3 ? 'VUELTA 156 · MISMO CÍRCULO' : 'MISMO CÍRCULO', w / 2, 430);
  L.t.needsUpdate = true;
}
// ------------------------------------------------------------------ la escalera de la semana: cuándo se enciende cada bloque y cómo se derrumba el domingo
const litAt = (k, t) => smooth(prog(t, EV.climb1[k] - 0.04, EV.climb1[k] + 0.12));
function collapseAt(k, t) {
  // el derrumbe: del más alto al más bajo, cada columna se vence hacia el frente (pivote en su arista de abajo) y rebota al caer
  const t0 = EV.domingo + 0.02 + 0.07 * (3 - k), dt = t - t0;
  if (dt <= 0) return { a: 0, red: smooth(prog(t, EV.domingo - 0.15, EV.domingo + 0.1)), dx: 0 };
  const T0 = 0.42 + 0.05 * k, u = Math.min(1, (dt / T0) ** 2), bounce = dt > T0 ? 0.12 * Math.exp(-(dt - T0) * 7) * Math.abs(Math.sin((dt - T0) * 16)) : 0;
  return { a: Math.PI / 2 * u - bounce, red: 1, dx: 0.15 * (k - 1.5) * Math.min(1, dt / T0) };
}
const LAMP_SW = () => 0;
function updateWorld(t, set) {
  const lp = set === 'loop', st = set === 'stairs' || set === 'climb', er = set === 'erase';
  LOOP_G.visible = lp; STAIR_G.visible = st; ERASE_G.visible = er;
  if (lp) {
    drawYearLED(t);
    const n = lapAt(t), pk = n > 0 ? pulseOn(t, EV.ano_pass[n - 1], 0.5) : 0; LOOP_BILL.userData.glow.material.opacity = 0.08 + 0.3 * pk;
    LOOP_SPOTS.forEach((c, k) => { c.material.opacity = 0.035 + 0.02 * Math.sin(t * 3 + k); });
  }
  if (st) {
    // la película al fondo corre
    STAIR_G.userData.film.material.map.offset.x = (t * 0.05) % 1;
    aimBeam(PROJ_BEAM, V3(STAIR_X - 5.0, 3.0, 1.0), V3(STAIR_X + 1.0, 2.6, -4.15), 1.6, set === 'stairs' && t < T.FRIDAY ? 0.07 : 0.03);
    const sun = t >= T.SUNDAY;
    STEPS1.forEach((S2, k) => {
      const c = sun && t < T.MATH ? collapseAt(k, t) : { a: 0, red: 0, dx: 0 }, lit = sun ? 1 : litAt(k, t);
      S2.grp.rotation.x = -c.a; S2.grp.rotation.y = 0.12 * (k - 1.5) * Math.min(1, c.a); S2.grp.position.x = B0 + BW * k + BW / 2 + c.dx; S2.grp.visible = set === 'stairs';
      S2.mat.color.set(lerpHex('#0e2a1c', '#3a0608', c.red)); S2.mat.emissive.set(lerpHex('#00FF85', '#E51C23', c.red)); S2.mat.emissiveIntensity = 0.05 + 0.35 * lit * (1 - c.red) + 0.25 * c.red;
      S2.fM.opacity = 0.3 + 0.7 * lit; S2.fM.color.set(c.red > 0.5 ? '#ff6a70' : '#ffffff');
      S2.edge.material.color.set(lerpHex('#00FF85', '#E51C23', c.red)); S2.edge.material.opacity = 0.3 + 0.65 * lit;
    });
    const junk = sun && t < T.MATH ? smooth(prog(t, EV.domingo + 0.5, EV.domingo + 0.9)) : 0;
    JUNK.forEach((j, k) => { const s = smooth(prog(junk, k * 0.08, k * 0.08 + 0.5)); j.visible = s > 0.01; j.scale.setScalar(Math.max(0.001, s)); });
    DAY0.material.emissiveIntensity = sun && t < T.MATH ? 0.25 + 1.6 * pulseOn(t, EV.cero, 0.6) + 0.4 * Math.abs(Math.sin(t * 4)) * (t >= EV.cero ? 1 : 0) : 0.2;
    // la escalera dorada: los bloques se encienden al pisarlos; los íconos de los hábitos aparecen en sus palabras
    STEPS2.forEach((S2, k) => { const on = set === 'climb' ? smooth(prog(t, EV.climb2[k] - 0.05, EV.climb2[k] + 0.15)) : 0; S2.mat.emissiveIntensity = (k >= 5 ? 0.4 : 0.12) + (k >= 5 ? 0.9 : 0.7) * on; S2.fM.opacity = 0.55 + 0.45 * on; });
    const ic = STAIR_G.userData.icons; [EV.sueno2, EV.agua, EV.habito].forEach((q, k) => { const s = set === 'climb' ? easeOut(prog(t, q - 0.05, q + 0.25)) : 0; ic[k].visible = s > 0.01; ic[k].scale.setScalar(Math.max(0.001, s * (1 + 0.15 * Math.sin(t * 5 + k)))); ic[k].position.y = (k < 2 ? BRISE2 * 6 : BRISE2 * 7) + 0.3 + 0.04 * Math.sin(t * 2.4 + k); });
    SUMMIT.userData.glow.material.opacity = set === 'climb' ? 0.15 + 0.6 * smooth(prog(t, EV.lunes2 - 0.2, EV.lunes2 + 0.4)) : 0;
    const fl = SUMMIT.userData.flag, pos = fl.geometry.attributes.position; if (!fl.userData.base) fl.userData.base = Float32Array.from(pos.array);
    for (let i = 0; i < pos.count; i++) { const bx = fl.userData.base[i * 3]; pos.array[i * 3 + 2] = 0.06 * Math.sin(bx * 6 + t * 7) * (bx + 0.45); } pos.needsUpdate = true;
  }
  if (er) {
    const E = eraserAt(t);
    ERASER.position.set(E.x, E.y, 0.0); ERASER.rotation.z = E.rz; ERASER.rotation.y = E.ry; ERASER.visible = E.y > -0.9;
    ERASER.userData.glow.material.opacity = 0.8 * win(t, EV.cinco - 0.05, EV.viernes2 + 0.1, 0.1);
    // los pisos VIE y JUE se borran (se adelgazan y se vuelven papel) y vuelven con oro
    FLOORS.forEach((F, k) => {
      const e = k === 4 ? E.e5 : k === 3 ? E.e4 : 0, keep = 1 - e;
      F.grp.scale.y = Math.max(0.02, keep); F.mat.opacity = 0.25 + 0.75 * keep; F.fM.opacity = keep;
      F.mat.emissiveIntensity = 0.35 + 1.6 * E.fix * (k >= 3 ? 1 : 0.3) * pulseOn(t, EV.viernes2 + 0.3, 0.8);
      F.grp.position.y = FLOOR_H * k;
    });
    aimBeam(ELAMP, V3(EX - 0.8, 3.9, -0.5), V3(EX - 0.4, 0, 0.2), 1.9, 0.07);
  }
}
// ------------------------------------------------------------------ sin actores extra en este episodio
let SHADOW_J = null;
function postActor(t, set, A, J) {}
function drawMockers(t, fr, set) { for (const k of [1, 2, 3, 4]) PL[k].m.visible = false; PLW.m.visible = false; SHADOW_J = null; return []; }
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim verde neón (la pista, la semana), rojo el domingo, cálido en la mesa, oro en la subida
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#08090C' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t), sun = set === 'stairs' && t >= T.SUNDAY;
  const rim = set === 'loop' ? rimC('rgba(0,255,133,1)', 1, -1.6) : sun ? rimC('rgba(229,28,35,1)', 1, -1.6) : set === 'stairs' ? rimC('rgba(0,255,133,1)', 1, 1.6) : set === 'erase' ? rimC(g > 0.4 ? 'rgba(255,183,3,1)' : 'rgba(255,240,208,1)', 1, -1.6) : rimC('rgba(255,183,3,1)', 1, -1.6);
  const fc = face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) });
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,200,60,${0.15 + 0.45 * g})` : sun ? 'rgba(229,28,35,0.12)' : 'rgba(0,255,133,0.12)', rim, face: fc };
}
// ------------------------------------------------------------------ cielo: interiores (el cuarto violeta, el set negro) y la noche magenta sobre la pista
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const stops = set === 'loop' ? [[0, '#020403'], [1, '#08140e']] : set === 'erase' ? [[0, '#0a0604'], [1, '#1a120a']] : set === 'climb' ? [[0, '#040302'], [1, '#141008']] : [[0, '#030404'], [1, '#0a0e0c']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; }); MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; de perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: la cara mareada en la pista,
// el pie que pisa LUN, la cara en el DÍA 0, el borrador que frota la torre, las manos kintsugi contra el borrador y la cara dorada en la subida)
const SHOTS = [];
function buildShots() {
  SHOTS.length = 0;
  SHOTS.push([0, 'lRun'], [1.55, 'lHigh'], [2.75, 'lSign'], [4.15, 'lFace'], [5.15, 'lWide'],
    [T.STAIRS, 'sWide'], [EV.climb1[0] - 0.3, 'sFoot'], [EV.climb1[1] - 0.45, 'sClimb'], [EV.jueves - 0.3, 'sGod'],
    [T.SUNDAY, 'sTop'], [EV.domingo - 0.08, 'sCollapse'], [EV.sin - 0.15, 'sFloor'], [EV.hinchado - 0.2, 'sJunk'], [EV.empezando - 0.2, 'sZero'],
    [T.ERASE, 'eWide'], [EV.borrar + 0.25, 'eRub'], [EV.costo - 0.25, 'eHero'], [EV.cinco - 0.12, 'eGrab'], [EV.necesitas - 0.2, 'eHold'], [EV.pero - 0.2, 'eCele'], [EV.autodestruirte - 0.2, 'eFace'], [EV.viernes2 - 0.25, 'eShove'],
    [T.CLIMB, 'cWide'], [EV.climb2[1] - 0.3, 'cFollow'], [EV.habito - 0.3, 'cFace'], [EV.sabado2 - 0.3, 'cFollow2'], [EV.lunes2 - 0.35, 'cSummit'], [EV.guarda - 0.25, 'cFinal']);
}
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i, t1: (SHOTS[i + 1] || [T.END])[0] }; }
const climbHip = (W, t, end) => hipOf(W.plan, Math.min(t, end));
function camKeys(t, set, A) {
  const sh = shotAt(t), u = (a, b) => prog(t, a, b), U = prog(t, sh.t0, sh.t1);
  switch (sh.key) {
    // la pista circular: la cámara en el centro del anillo, mirando hacia afuera, gira con el corredor (siempre de perfil)
    case 'lRun': case 'lHigh': case 'lSign': case 'lFace': case 'lWide': {
      const a = loopA(t), hp = loopPt(hipOf(LOOPW.plan, t).x, 1.0);
      const k = { lRun: [1.05, 3.4, 0.1], lHigh: [0.85, 3.9, 0.42], lSign: [1.45, 3.3, -0.02], lFace: [1.33, 1.5, 0.05], lWide: [1.1, 3.9, 0.2] }[sh.key];
      return { tx: hp.x, ty: k[0], tz: hp.z, d: k[1] * (sh.key === 'lFace' ? lerp(1.05, 0.95, U) : 1), yaw: a + Math.PI + (sh.key === 'lSign' ? -0.12 : 0.04), el: k[2] };
    }
    case 'sWide': return { tx: STAIR_X + 1.0, ty: 1.4, tz: 0, d: lerp(7.6, 7.0, U), yaw: 0.16, el: 0.08 };
    case 'sFoot': return { tx: B0 + 0.45, ty: 0.75, tz: 0.1, d: lerp(2.7, 2.5, U), yaw: 0.32, el: 0.12 };
    case 'sClimb': { const h = climbHip(CL1, t, CL1_END); return { tx: h.x + 0.3, ty: h.y + 0.25, tz: 0, d: 4.6, yaw: 0.22, el: 0.05 }; }
    case 'sGod': return { tx: B0 + BW * 3.2, ty: 2.0, tz: 0, d: lerp(4.3, 3.9, U), yaw: 0.25, el: -0.12 };
    case 'sTop': return { tx: B0 + BW * 3.3, ty: 2.15, tz: 0, d: lerp(3.4, 3.2, U), yaw: 0.25, el: -0.08 };
    case 'sCollapse': return { tx: STAIR_X + 1.3, ty: 1.2, tz: 0.3, d: lerp(7.4, 7.9, U), yaw: 0.2, el: 0.12 };
    case 'sFloor': return { tx: DAY0_X + 0.4, ty: 0.55, tz: 0.2, d: lerp(3.0, 2.8, U), yaw: 0.35, el: 0.14 };
    case 'sJunk': return { tx: DAY0_X + 0.2, ty: 0.55, tz: 0.4, d: lerp(3.6, 3.3, U), yaw: 0.55, el: 0.3 };
    case 'sZero': return { tx: DAY0_X + 0.3, ty: 1.3, tz: 0, d: lerp(4.2, 3.9, U), yaw: 0.25, el: 0.06 };
    case 'eWide': return { tx: EX - 0.6, ty: 1.55, tz: 0, d: lerp(6.8, 6.3, U), yaw: 0.18, el: 0.1 };
    case 'eRub': return { tx: EX + 0.1, ty: FLOOR_H * 4.6, tz: 0.1, d: lerp(2.3, 2.05, U), yaw: 0.35, el: 0.22 };
    case 'eHero': return { tx: EX - 1.25, ty: 1.15, tz: 0.5, d: lerp(3.4, 3.1, U), yaw: 0.35, el: 0.04 };
    case 'eGrab': return { tx: EX - 0.95, ty: 1.3, tz: 0.45, d: lerp(1.75, 1.6, U), yaw: 0.42, el: 0.06 };
    case 'eHold': return { tx: EX - 0.65, ty: 1.2, tz: 0, d: lerp(4.6, 4.3, U), yaw: 0.22, el: 0.06 };
    case 'eCele': return { tx: EX - 0.45, ty: 1.3, tz: 0, d: lerp(5.2, 5.6, U), yaw: 0.12, el: 0.08 };
    case 'eFace': return { tx: EX - 1.2, ty: 1.45, tz: 0.5, d: lerp(1.9, 1.75, U), yaw: 0.55, el: 0.02 };
    case 'eShove': return { tx: EX + 0.7, ty: 1.45, tz: 0, d: lerp(7.0, 7.6, U), yaw: 0.12, el: 0.08 };
    case 'cWide': return { tx: B2 + 2.3, ty: 1.6, tz: 0, d: lerp(11.2, 10.6, U), yaw: 0.14, el: 0.1 };
    case 'cFollow': case 'cFollow2': { const h = climbHip(CL2, t, CL2_END); return { tx: h.x + 0.35, ty: h.y + 0.3, tz: 0, d: sh.key === 'cFollow' ? 5.0 : 4.8, yaw: 0.24, el: 0.06 }; }
    case 'cFace': { const h = climbHip(CL2, t, CL2_END); return { tx: h.x + 0.1, ty: h.y + 0.58, tz: 0, d: lerp(1.9, 1.75, U), yaw: 0.45, el: 0.03 }; }
    case 'cSummit': return { tx: B2 + 5.5, ty: 2.4, tz: 0, d: lerp(9.4, 9.0, U), yaw: 0.16, el: 0.1 };
    case 'cFinal': { const h = climbHip(CL2, T.END, CL2_END); return { tx: h.x - 0.05, ty: h.y + 0.85, tz: 0, d: lerp(5.4, 5.9, U), yaw: 0.14, el: 0.04 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) {
  return 0.006 * (t < T.STAIRS ? 1 : 0) + 0.012 * Math.max(...EV.ano_pass.map((q) => pulseOn(t, q, 0.25))) + 0.006 * Math.max(...EV.climb1.map((q) => pulseOn(t, q, 0.2))) + 0.02 * pulseOn(t, EV.dios, 0.4)
    + 0.05 * pulseOn(t, EV.domingo + 0.15, 0.6) + 0.025 * pulseOn(t, FALL1(), 0.3) + 0.015 * pulseOn(t, EV.cero, 0.3) + 0.02 * pulseOn(t, EV.otra, 0.3)
    + 0.04 * pulseOn(t, T.ERASE + 0.3, 0.5) + 0.006 * win(t, EV.borrar, EV.cinco - 0.15, 0.1) + 0.035 * pulseOn(t, EV.cinco, 0.45) + 0.008 * win(t, EV.autodestruirte - 0.2, EV.viernes2, 0.2) + 0.045 * pulseOn(t, EV.viernes2, 0.5)
    + 0.008 * Math.max(...EV.climb2.map((q) => pulseOn(t, q, 0.2))) + 0.03 * pulseOn(t, EV.lunes2, 0.4) + 0.03 * pulseOn(t, EV.sigueme, 0.4) + 0.03 * pulseOn(t, EV.final, 0.4);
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
const ALL_L = () => [lpGreen, lpOrange, lpBill, stKey, stGreen, stRed, stOrange, stGold, erKey, erLamp, erRed, erGold];
function setLights(t, set, A) {
  heroL.position.copy(A.hip).add(V3(0.5, 0.7, 0.8));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  const g = kin(t);
  moonL.intensity = 0.08; moonL.color.set('#a8ffd0');
  keyL.intensity = 0.3; keyL.color.set('#f0fff4'); keyL.position.set(A.hip.x + 2, 5, A.hip.z + 6);
  heroL.color.set('#ffc860'); heroL.intensity = 0.2 + 2.4 * g;
  for (const L of ALL_L()) L.intensity = 0;
  renderer.toneMappingExposure = 1.3;
  if (set === 'loop') {
    const a = loopA(t), hp = A.hip, n = lapAt(t), pk = n > 0 ? pulseOn(t, EV.ano_pass[n - 1], 0.5) : 0;
    lpGreen.position.set(LOOP_X + 0.6 * Math.sin(a), 2.6, 0.6 * Math.cos(a)); lpGreen.intensity = 7;
    lpOrange.position.set(hp.x + 1.2 * Math.cos(a), 3.2, hp.z - 1.2 * Math.sin(a)); lpOrange.intensity = 4;
    lpBill.position.set(LOOP_X + (LOOP_R + 1.6) * Math.sin(LOOP_A0), 2.4, (LOOP_R + 1.6) * Math.cos(LOOP_A0)); lpBill.intensity = 2 + 5 * pk;
    hemi.color.set('#1a3a28'); hemi.groundColor.set('#030605'); hemi.intensity = 0.45; keyL.intensity = 0.25; keyL.position.set(LOOP_X, 6, 0);
    F('#06100a', 0.03); renderer.toneMappingExposure = 1.3;
  } else if (set === 'stairs' || set === 'climb') {
    const sun = set === 'stairs' && t >= T.SUNDAY, cl = set === 'climb';
    stKey.intensity = cl ? 1.2 : 0.8; stKey.color.set(cl ? '#fff4dc' : '#e8fff0');
    stGreen.position.set(A.hip.x + 1.2, 2.6, 2.4); stGreen.intensity = sun ? 1.5 : cl ? 3 : 7;
    stRed.position.set(A.hip.x + 0.8, 2.0, 2.0); stRed.intensity = sun ? 9 + 8 * pulseOn(t, EV.domingo + 0.1, 0.6) : 0;
    stOrange.position.set(A.hip.x - 3, 3, 1); stOrange.intensity = cl ? 2 : 4;
    stGold.position.set(A.hip.x + 0.5, 2.5, 2); stGold.intensity = cl ? 5 + 6 * g : 0;
    hemi.color.set(sun ? '#3a1414' : cl ? '#3a3018' : '#183a26'); hemi.groundColor.set('#040505'); hemi.intensity = 0.42;
    F(sun ? '#140606' : cl ? '#120e06' : '#06100a', 0.022); renderer.toneMappingExposure = 1.3;
  } else if (set === 'erase') {
    erKey.intensity = 1.1; erLamp.intensity = 9; erRed.position.set(eraserAt(t).x + 0.6, 2.2, 1.2); erRed.intensity = 3; erGold.position.copy(A.hip).add(V3(0.6, 0.6, 0.7)); erGold.intensity = 6 * g;
    hemi.color.set('#4a3a2a'); hemi.groundColor.set('#1a1208'); hemi.intensity = 0.55; keyL.intensity = 0.35; keyL.color.set('#fff0d8');
    F('#1a1208', 0.012); renderer.toneMappingExposure = 1.2;
  }
}
// ------------------------------------------------------------------ partículas: polvo en los conos de la pista, chispas verdes al pisar, el polvo rojo del derrumbe, las migas del borrador,
// el oro kintsugi, el confeti de «celebrar» y las chispas doradas de la subida
function particles(t, set, A, J) {
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; }
  RAINL.visible = false; rainGeo.attributes.position.needsUpdate = true;
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const hands = J && A.alpha > 0 ? J.world([(J.ha_l[0] + J.ha_r[0]) / 2, (J.ha_l[1] + J.ha_r[1]) / 2]) : chest;
  // humo / polvo: el polvo rojo del derrumbe y las migas del borrador
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i], ph = (t * (0.32 + 0.25 * s.e) + s.a) % 1;
    if (set === 'stairs' && t >= EV.domingo && t < EV.domingo + 3.2 && i < 70) { const dt = t - EV.domingo - 0.3 - s.a * 0.4; if (dt > 0) { const x = B0 + s.b * 3.8 + (s.c - 0.5) * dt * 1.4, y = 0.1 + dt * (0.5 + s.d * 0.8), z = (s.e - 0.3) * 1.6 + dt * 0.3; mistPts.set(i, x, y, z, i % 3 ? [0.55, 0.1, 0.12] : [0.35, 0.32, 0.32], 0.55 * Math.max(0, 1 - dt / 2.6), 0.3 + dt * 0.5); continue; } }
    if (set === 'loop' && i < 30) { const a = loopA(t) - 0.3 - s.b * 0.5; mistPts.set(i, LOOP_X + (LOOP_R + (s.c - 0.5) * 1.2) * Math.sin(a), 0.05 + ph * 0.25, (LOOP_R + (s.c - 0.5) * 1.2) * Math.cos(a), [0.3, 0.5, 0.4], 0.12 * Math.sin(Math.PI * ph), 0.5 + 0.5 * ph); continue; }
    mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  const E = set === 'erase' ? eraserAt(t) : null, rubbing = E && t >= EV.borrar - 0.05 && t < EV.cinco - 0.12;
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null; const ph = (t * (0.02 + 0.02 * s.e) + s.a) % 1;
    if (rubbing && i < 140) { const ph2 = (t * (1.2 + 0.8 * s.e) + s.a) % 1, x = E.x + (s.b - 0.5) * 1.4 + (s.c - 0.5) * 1.6 * ph2, y = E.y + 0.02 + 0.6 * ph2 * (1 - ph2) * 2 - 1.2 * ph2 * ph2, z = (s.d - 0.5) * 0.9 + (s.e - 0.5) * ph2; if (y > 0.01) o = [x, y, z, i % 3 ? [0.95, 0.75, 0.75] : [1, 0.85, 0.3], 0.9 * (1 - ph2), 0.01 + 0.014 * s.e]; }
    else if (set === 'erase') o = [EX - 3 + s.b * 6, 0.3 + ph * 3.6, -1.8 + s.c * 3.4, [1, 0.92, 0.75], 0.2 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    else if (set === 'stairs' || set === 'climb') o = [STAIR_X - 3 + s.b * (set === 'climb' ? 16 : 9), 0.3 + ph * 4, -2.5 + s.c * 4, set === 'climb' ? [1, 0.85, 0.4] : [0.6, 1, 0.75], 0.16 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    else if (set === 'loop') o = [LOOP_X - 6 + s.b * 12, 0.5 + ph * 3.8, -6 + s.c * 12, i % 2 ? [0.5, 1, 0.7] : [1, 0.6, 0.3], 0.14 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const bursts = [];
  if (set === 'stairs' && t < T.FRIDAY) EV.climb1.forEach((q, k) => { if (t >= q && t < q + 0.7) bursts.push([q, V3(B0 + BW * (k + 0.5) + 0.13, BRISE * (k + 1) + 0.03, 0.1), 0.8, [0, 1, 0.52], [0.9, 1, 0.9]]); });
  if (set === 'stairs' && t >= EV.dios && t < EV.dios + 1) bursts.push([EV.dios, chest.clone(), 1.6, [0, 1, 0.52], [1, 0.72, 0.01]]);
  if (set === 'stairs' && t >= EV.cero && t < EV.cero + 0.8) bursts.push([EV.cero, V3(DAY0_X, 0.05, 0.2), 1.1, [0.9, 0.11, 0.14], [1, 0.37, 0]]);
  if (set === 'erase') {
    if (t >= EV.cinco && t < EV.cinco + 1.0) bursts.push([EV.cinco, hands.clone(), 1.6, [1, 0.72, 0.01], [1, 0.9, 0.3]]);
    if (t >= EV.celebrar && t < EV.celebrar + 1.2) bursts.push([EV.celebrar, V3(EX - 0.9, 2.3, 0.3), 1.8, [0, 1, 0.52], [1, 0.37, 0]]);
    if (t >= EV.viernes2 && t < EV.viernes2 + 1.0) bursts.push([EV.viernes2, hands.clone(), 2.6, [1, 0.72, 0.01], [0.9, 0.11, 0.14]]);
    if (t >= EV.viernes2 + 0.3 && t < EV.viernes2 + 1.4) bursts.push([EV.viernes2 + 0.3, V3(EX, FLOOR_H * 4, 0.2), 1.2, [1, 0.72, 0.01], [1, 0.9, 0.3]]);
  }
  if (set === 'climb') {
    EV.climb2.forEach((q, k) => { if (t >= q && t < q + 0.6) bursts.push([q, V3(k < 7 ? B2 + BW * (k + 0.5) + 0.13 : B2 + 7 * BW + 0.68, BRISE2 * (k + 1) + 0.03, 0.1), 0.9, [1, 0.72, 0.01], [0, 1, 0.52]]); });
    if (t >= EV.lunes2 && t < EV.lunes2 + 1.2) bursts.push([EV.lunes2, chest.clone(), 2.4, [1, 0.72, 0.01], [1, 0.9, 0.3]]);
    if (t >= EV.sigueme && t < EV.sigueme + 1.0) bursts.push([EV.sigueme, chest.clone(), 2.2, [1, 0.9, 0.0], [0, 1, 0.52]]);
    if (t >= EV.final) bursts.push([EV.final, chest.clone(), 3.0, [1, 0.9, 0.0], [0.9, 0.11, 0.14]]);
  }
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.4 + s.c * 1.8;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > 0.01) o = [x, y, zz, i % 3 === 2 ? [1, 0.37, 0] : i % 2 ? b[3] : b[4], 1.3 * (1 - dt / (0.4 + 0.8 * s.d)), (b[2] < 1 ? 0.004 : 0.008) + 0.012 * s.e];
    } else if (i >= 300 && i < 420 && A.alpha > 0 && !FLAT[set]) {
      const g = kin(t); if (g > 0.02) {
        const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2, src = set === 'erase' && i % 2 ? hands : chest;
        o = [src.x - 0.25 * ph + Math.cos(a2) * (0.1 + 0.3 * ph), src.y - 0.3 + s.c * 0.7 + ph * 0.4, src.z + 0.1 + Math.sin(a2) * 0.15, i % 3 ? [1, 0.85, 0.2] : [0, 1, 0.52], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
      }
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
// ------------------------------------------------------------------ dibujos 2D (tinta negra, relleno crema, acentos verde neón / rojo sangre / naranja fuego)
// el reloj digital limpio 18:00 (LED naranja) dentro de x 130..950
function ledClock(x, y, t) {
  const on = t >= EV.seis - 0.05, txt = on ? '18:00' : (Math.floor(t * 2) % 2 ? '17:59' : '17 59'), pk = pulseOn(t, EV.seis, 0.4);
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#050505'; rrect(ctx, -400, -170, 800, 340, 34); ctx.fill(); ctx.strokeStyle = '#2a2a2e'; ctx.lineWidth = 14; ctx.stroke();
  ctx.strokeStyle = PK.fire; ctx.lineWidth = 4; rrect(ctx, -372, -142, 744, 284, 22); ctx.stroke();
  ctx.font = `bold 250px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,94,0,0.10)'; ctx.fillText('88:88', 0, 14);
  ctx.shadowColor = PK.fire; ctx.shadowBlur = 30 + 50 * pk; ctx.fillStyle = on ? '#FF5E00' : '#c84a00'; ctx.fillText(txt, 0, 14); ctx.shadowBlur = 0;
  ctx.restore();
}
// la tarjeta crema «uf, me lo merezco»
function deserveCard(x, y, t, t0) {
  if (t < t0) return; const e = 1 + 0.5 * (1 - easeOut(prog(t, t0, t0 + 0.14)));
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(-0.04);
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(-390 + 14, -110 + 16, 780, 220);
  ctx.fillStyle = PK.cream; ctx.fillRect(-390, -110, 780, 220); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-374, -94, 748, 188);
  ctx.font = `italic 700 104px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.coal;
  const s = Math.min(1, 700 / ctx.measureText('«uf, me lo merezco»').width); ctx.scale(s, s); ctx.fillText('«uf, me lo merezco»', 0, 8); ctx.restore();
}
// el calendario del año: 26 filas x 14 columnas (dos semanas por fila); las columnas S y D se encienden en rojo y vuelan a la basura
const CAL = { x0: 190, y0: 520, cw: 46, ch: 15, gx: 4, gy: 5 };
const isWk = (c) => c % 7 >= 5;
function trashCan(x, y, s, t, lidOpen) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); INK(9);
  ctx.beginPath(); ctx.moveTo(-120, -110); ctx.lineTo(-95, 140); ctx.lineTo(95, 140); ctx.lineTo(120, -110); ctx.closePath(); ctx.fillStyle = '#3a3e44'; ctx.fill(); ctx.stroke();
  for (const q of [-50, 0, 50]) { ctx.beginPath(); ctx.moveTo(q, -80); ctx.lineTo(q * 0.85, 115); ctx.stroke(); }
  ctx.save(); ctx.translate(-130, -118); ctx.rotate(-1.2 * lidOpen); ctx.fillStyle = '#4a4e54'; ctx.fillRect(0, -22, 260, 22); ctx.strokeRect(0, -22, 260, 22); ctx.fillRect(105, -44, 50, 22); ctx.strokeRect(105, -44, 50, 22); ctx.restore();
  ctx.fillStyle = PK.red; ctx.fillRect(-90, -10, 180, 64); ctx.strokeRect(-90, -10, 180, 64); txtC('BASURA', 0, 23, 38, PK.cream, 900, '0px');
  ctx.restore();
}
function calendar(t) {
  const { x0, y0, cw, ch, gx, gy } = CAL, sweep = prog(t, EV.sabado - 0.05, EV.domingo2 + 0.7), fly0 = EV.tirados - 0.05;
  const D = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  for (let c = 0; c < 14; c++) txtC(D[c % 7], x0 + c * (cw + gx) + cw / 2, y0 - 26, 30, isWk(c) && sweep > 0 ? PK.red : PK.coal, 900, '0px');
  let n = 0;
  for (let r = 0; r < 26; r++) for (let c = 0; c < 14; c++) {
    const x = x0 + c * (cw + gx), y = y0 + r * (ch + gy), wk = isWk(c);
    if (!wk) { ctx.fillStyle = 'rgba(8,9,12,0.16)'; ctx.fillRect(x, y, cw, ch); continue; }
    const on = sweep * 26 > r ? 1 : 0; n += on;
    const k = r * 4 + (c % 7 - 5) + (c >= 7 ? 2 : 0), fu = easeIn(prog(t, fly0 + 0.012 * k, fly0 + 0.012 * k + 0.45));
    if (fu >= 1) continue;
    const tx = 540 + (k % 5 - 2) * 18, ty = 1330;
    const px = lerp(x, tx, fu), py = lerp(y, ty, fu) - 160 * Math.sin(Math.PI * fu);
    ctx.save(); ctx.translate(px + cw / 2, py + ch / 2); ctx.rotate(fu * (k % 2 ? 3 : -3)); ctx.fillStyle = on ? PK.red : 'rgba(8,9,12,0.16)'; ctx.fillRect(-cw / 2, -ch / 2, cw, ch); ctx.restore();
  }
  return n;
}
// la gráfica de torta: 30 % = 100 DÍAS (la rebanada sale disparada)
function pie(x, y, R, t, t0) {
  const u = easeOut(prog(t, t0, t0 + 0.55)), a0 = -Math.PI / 2, aS = 2 * Math.PI * 0.3 * u, pop = 26 * easeOut(prog(t, t0 + 0.5, t0 + 0.8));
  ctx.save(); ctx.translate(x, y); INK(10);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, a0 + aS, a0 + 2 * Math.PI); ctx.closePath(); ctx.fillStyle = PK.cream; ctx.fill(); ctx.stroke();
  const mid = a0 + aS / 2; ctx.save(); ctx.translate(Math.cos(mid) * pop, Math.sin(mid) * pop);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, a0, a0 + aS); ctx.closePath(); ctx.fillStyle = PK.coal; ctx.fill(); ctx.stroke();
  if (u > 0.9) { ctx.save(); ctx.translate(Math.cos(mid) * R * 0.58, Math.sin(mid) * R * 0.58); ctx.rotate(0.1); txtC('30 %', 0, -16, 66, PK.fire, 900, '-2px'); txtC('SÁB+DOM', 0, 40, 30, PK.cream, 900, '0px'); ctx.restore(); }
  ctx.restore();
  if (u > 0.9) { ctx.save(); ctx.rotate(-0.05); txtC('LUN–VIE', -R * 0.3, R * 0.22, 46, PK.coal, 900, '0px'); ctx.restore(); }
  ctx.restore();
}
// el marcador deportivo rojo [ TÚ vs TÚ ]
function scoreboard(x, y, t, t0) {
  if (t < t0) return; const e = 1 + 0.5 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
  ctx.fillStyle = '#060404'; rrect(ctx, -400, -130, 800, 260, 20); ctx.fill(); ctx.strokeStyle = PK.cream; ctx.lineWidth = 8; ctx.stroke();
  ctx.fillStyle = 'rgba(229,28,35,0.12)'; for (let i = -390; i < 390; i += 12) for (let j = -120; j < 120; j += 12) ctx.fillRect(i, j, 7, 7);
  ctx.font = `900 92px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = PK.red; ctx.shadowBlur = 24; ctx.fillStyle = '#ff3a40';
  ctx.fillText('TÚ', -250, -44); ctx.fillText('TÚ', 250, -44); ctx.fillStyle = PK.cream; ctx.font = `900 60px ${SANS}`; ctx.fillText('vs', 0, -44); ctx.shadowBlur = 0;
  ctx.font = `bold 78px ${MONO}`; ctx.fillStyle = '#00FF85'; ctx.shadowColor = '#00FF85'; ctx.shadowBlur = 18; ctx.fillText('265', -250, 62); ctx.fillStyle = '#ff3a40'; ctx.shadowColor = PK.red; ctx.fillText('100', 250, 62); ctx.shadowBlur = 0;
  ctx.font = `900 28px ${SANS}`; ctx.fillStyle = 'rgba(245,240,232,0.7)'; ctx.fillText('LUN–VIE', -250, 112); ctx.fillText('SÁB–DOM', 250, 112);
  ctx.restore();
}
// una tarjeta de la regla (✓ verde / ✗ roja)
function ruleCard(x, y, w, txt, ok, t, t0, size = 64) {
  if (t < t0) return; const e = 1 + 0.6 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(ok ? -0.02 : 0.015);
  ctx.fillStyle = 'rgba(8,9,12,0.3)'; ctx.fillRect(-w / 2 + 10, -70 + 12, w, 140);
  ctx.fillStyle = ok ? PK.green : PK.red; ctx.fillRect(-w / 2, -70, w, 140); ctx.strokeStyle = PK.coal; ctx.lineWidth = 7; ctx.strokeRect(-w / 2, -70, w, 140);
  ctx.font = `900 ${size}px ${SANS}`; ctx.letterSpacing = '-1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ok ? PK.coal : PK.cream; const s = Math.min(1, (w - 40) / ctx.measureText(txt).width); ctx.scale(s, s); ctx.fillText(txt, 0, 6); ctx.letterSpacing = '0px';
  ctx.restore();
}
function poster(t, set, fr) {
  const pk = (q, tau) => pulse(t, q, tau);
  const shk = set === 'friday' ? 2 + 22 * pk(T.FRIDAY + 0.05, 0.35) + 16 * pk(EV.seis, 0.3) + 8 * pk(EV.me, 0.25)
    : set === 'math' ? 2 + 14 * pk(EV.saca, 0.3) + 10 * pk(EV.sabado, 0.25) + 18 * pk(EV.treinta, 0.3) + 18 * pk(EV.cien, 0.3) + 12 * pk(EV.tirados + 0.4, 0.4)
    : set === 'flip1' ? 4 + 40 * pk(T.FLIP1, 0.5) + 16 * pk(EV.ganar, 0.3) + 16 * pk(EV.partido, 0.3) + 14 * pk(EV.contra, 0.3) + 22 * pk(EV.tercio, 0.35)
    : 2 + 30 * pk(T.FLIP2, 0.4) + 10 * Math.max(pk(EV.comida, 0.2), pk(EV.salida, 0.2)) + 14 * pk(EV.no48, 0.25) + 26 * pk(EV.total, 0.35);
  ctx.save(); ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'friday') {
    // VIERNES 18:00 — el reloj limpio y la tarjeta crema «uf, me lo merezco»
    fullBg(PK.coal); halftone(540, 1500, 620, '255,94,0', 0.1);
    ctx.save(); ctx.globalAlpha = 0.07; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('VIERNES · VIERNES · VIERNES ·', ((q * 280 + t * 60) % 560) - 280, q * 125, 86, PK.fire); ctx.restore();
    const f = flipIn(t, T.FRIDAY); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    BIG('VIERNES', TEXT_X, 330, 150, PK.fire, PK.coal, T.FRIDAY + 0.05, t, -0.03, 820);
    ledClock(TEXT_X, 640, t);
    if (t >= EV.seis - 0.05) txtC('A LAS 6 DE LA TARDE', TEXT_X, 885, 64, PK.cream, 900, '1px');
    deserveCard(TEXT_X, 1110, t, EV.me - 0.08);
    if (t >= EV.merezco_e - 0.1) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.merezco_e - 0.1, EV.merezco_e + 0.05))); stampMark(TEXT_X + 150, 1330, 0.95 * e, -0.08, 1, '48 HRS LIBRES', PK.red, true); }
    ctx.restore(); RESERVED.push([90, 190, 990, 1420]);
  } else if (set === 'math') {
    // SACA LA CUENTA: el año entero, los fines de semana en rojo, 30 %, 100 DÍAS ... a la basura
    fullBg(PK.cream); halftone(900, 1560, 520, '8,9,12', 0.06);
    const f = flipIn(t, T.MATH); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    BIG('SACA LA CUENTA,', TEXT_X, 300, 112, PK.coal, PK.green, EV.saca - 0.06, t, -0.03, 820);
    if (t >= EV.genio - 0.06) { const e = 1 + 0.5 * (1 - easeOut(prog(t, EV.genio - 0.06, EV.genio + 0.08))); ctx.save(); ctx.translate(TEXT_X + 230, 405); ctx.scale(e, e); ctx.rotate(-0.06); ctx.font = `italic 700 84px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.red; ctx.fillText('genio.', 0, 0); ctx.restore(); }
    const n = calendar(t);
    const lid = smooth(prog(t, EV.tirados - 0.3, EV.tirados)) * (1 - smooth(prog(t, EV.basura2_e - 0.1, EV.basura2_e + 0.15)));
    if (t >= EV.sabado - 0.05 && t < EV.son2 - 0.1) { txtC(`${Math.min(104, Math.round(n))} DÍAS DE FIN DE SEMANA`, TEXT_X, 1090, 48, PK.red, 900, '0px'); }
    if (t >= EV.treinta - 0.06 && t < EV.son2 - 0.1) BIG('≈ 30 % DE TU AÑO', TEXT_X, 1200, 96, PK.red, PK.coal, EV.treinta - 0.06, t, -0.03, 820);
    if (t >= EV.son2 - 0.1 && t < EV.tirados - 0.1) { const c = Math.round(100 * easeOut(prog(t, EV.cien - 0.1, EV.dias + 0.2))); BIG(`${c} DÍAS`, TEXT_X, 1180, 170, PK.red, PK.coal, EV.son2 - 0.1, t, -0.03, 820); }
    if (t >= EV.tirados - 0.3) trashCan(TEXT_X, 1330, 1.1 + 0.06 * pk(EV.basura2, 0.3), t, lid);
    ctx.restore();
    // el silencio seco: todo se apaga; solo queda el bote con sus 100 días
    const sil = smooth(prog(t, EV.sil[0], EV.sil[0] + 0.08));
    if (sil > 0) { ctx.fillStyle = `rgba(8,9,12,${0.93 * sil})`; ctx.fillRect(-40, -40, W + 80, H + 80); ctx.save(); ctx.globalAlpha = sil; txtC('100', TEXT_X, 1180, 200, 'rgba(229,28,35,0.55)', 900, '-6px'); ctx.restore(); }
    RESERVED.push([90, 190, 990, 1480]);
  } else if (set === 'flip1') {
    // Póster Flip #1 rojo sangre: la torta 30 % = 100 DÍAS, 100 DÍAS / A LA BASURA y el marcador TÚ vs TÚ
    fullBg(PK.red); halftone(860, 1500, 600, '8,9,12', 0.22);
    ctx.save(); ctx.globalAlpha = 0.09; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('100 DÍAS · 100 DÍAS · 100 DÍAS ·', ((q * 280 + t * 90) % 560) - 280, q * 125, 86, PK.coal); ctx.restore();
    const f = flipIn(t, T.FLIP1); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    BIG('¿CÓMO DIABLOS?', TEXT_X, 290, 96, PK.cream, PK.coal, T.FLIP1 + 0.02, t, -0.03, 820);
    pie(TEXT_X, 590, 215, t, EV.diablos);
    BIG('100 DÍAS', TEXT_X, 920, 180, PK.cream, PK.coal, EV.ganar - 0.06, t, -0.03, 820);
    if (t >= EV.partido - 0.06) { ctx.save(); ctx.translate(TEXT_X, 1058); ctx.rotate(0.02); ctx.fillStyle = PK.coal; ctx.fillRect(-380, -62, 760, 124); ctx.restore(); BIG('A LA BASURA', TEXT_X, 1060, 100, PK.cream, null, EV.partido - 0.06, t, 0.02, 720); }
    scoreboard(TEXT_X, 1290, t, EV.juegas - 0.05);
    if (t >= EV.tercio - 0.05) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.tercio - 0.05, EV.tercio + 0.1))); stampMark(TEXT_X, 1290, 0.95 * e, -0.1, 1, '1/3 EN TU CONTRA', PK.coal, true); }
    ctx.restore(); RESERVED.push([90, 190, 990, 1440]);
  } else if (set === 'flip2') {
    // Póster Flip #2 crema: REGLA INTELIGENTE — 1 COMIDA ✓ · 1 SALIDA ✓ vs 48 HRS DE DESCONTROL ✗
    fullBg(PK.cream); halftone(200, 1600, 520, '8,9,12', 0.07);
    const f = flipIn(t, T.FLIP2); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    ctx.save(); ctx.translate(TEXT_X, 300); ctx.rotate(-0.025); ctx.fillStyle = PK.coal; ctx.fillRect(-400, -78, 800, 156); txtC('REGLA', 0, 6, 128, PK.cream, 900, '-3px'); ctx.restore();
    if (t >= EV.inteligente - 0.05) { ctx.save(); ctx.translate(TEXT_X, 435); ctx.rotate(0.015); ctx.fillStyle = PK.green; ctx.fillRect(-330, -52, 660, 104); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-330, -52, 660, 104); ctx.restore(); BIG('INTELIGENTE', TEXT_X, 437, 88, PK.coal, null, EV.inteligente - 0.05, t, 0.015, 620); }
    if (t >= EV.fin2 - 0.05) { ctx.save(); ctx.font = `italic 700 66px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.coal; ctx.fillText('para este fin de semana:', TEXT_X, 560); ctx.restore(); }
    BIG('DISFRUTA', TEXT_X, 680, 104, PK.coal, PK.green, EV.disfruta - 0.06, t, -0.02, 820);
    ruleCard(320, 840, 370, '1 COMIDA ✓', true, t, EV.comida - 0.08); ruleCard(745, 840, 360, '1 SALIDA ✓', true, t, EV.salida - 0.08);
    if (t >= EV.no48 - 0.1) txtC('NO', TEXT_X, 975, 60, PK.red, 900, '0px');
    ruleCard(TEXT_X, 1110, 780, t >= EV.descontrol - 0.08 ? '48 HRS DE DESCONTROL' : '48 HRS', false, t, EV.no48 - 0.08, 80);
    if (t >= EV.total - 0.05) { const u = easeOut(prog(t, EV.total - 0.05, EV.total + 0.15)); strike(TEXT_X - 380, 1040, TEXT_X + 380, 1180, u, PK.coal, 30); strike(TEXT_X - 380, 1180, TEXT_X + 380, 1040, easeOut(prog(t, EV.total + 0.05, EV.total + 0.25)), PK.coal, 30);
      const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.total, EV.total + 0.12))); stampMark(TEXT_X + 120, 1300, 1.0 * e, -0.08, 1, 'TOTAL ✗', PK.red, true); }
    ctx.restore(); RESERVED.push([90, 190, 990, 1400]);
  }
  ctx.restore();
}

// ------------------------------------------------------------------ rótulos sobre el 3D: CAMPEÓN DEL CÍRCULO, SIN DINERO / SIN SUEÑO / HINCHADO, DÍA 0 · OTRA VEZ, CUEVA ✗ / ROBOT ✗,
// CELEBRAR ✓ / AUTODESTRUIRTE ✗, la lista de los hábitos sagrados y LUNES = AVANZAR
function tagAt(p, txt, bg, fg, t0, t, dy = -120, rot = 0.03, avoid = []) {
  if (t < t0 || p[2] >= 1 || p[0] < -40 || p[0] > 1120) return null; const e = 1 + 0.6 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.font = `900 60px ${SANS}`; const w = ctx.measureText(txt).width + 56; const x = clamp(p[0], 130 + w / 2, 950 - w / 2); let y = clamp(p[1] + dy, 240, 1500);
  for (let k = 0; k < 6 && avoid.some(a => x - w / 2 < a[2] && x + w / 2 > a[0] && y - 60 < a[3] && y + 60 > a[1]); k++) y += 130;
  ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(rot); ctx.fillStyle = bg; ctx.fillRect(-w / 2, -48, w, 96); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-w / 2, -48, w, 96); txtC(txt, 0, 4, 60, fg, 900, '0px'); ctx.restore();
  return [x - w / 2, y - 60, x + w / 2, y + 60];
}
// una fila fija de rótulos (arriba, en la zona segura)
function topTag(txt, bg, fg, y, t0, t, rot = -0.02, crossed = false) {
  if (t < t0) return null; const e = 1 + 0.6 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.font = `900 64px ${SANS}`; const w = Math.min(800, ctx.measureText(txt).width + 64);
  ctx.translate(TEXT_X, y); ctx.scale(e, e); ctx.rotate(rot); ctx.fillStyle = bg; ctx.fillRect(-w / 2, -52, w, 104); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-w / 2, -52, w, 104); txtC(txt, 0, 4, 64, fg, 900, '0px');
  if (crossed) strike(-w / 2 + 20, 30, w / 2 - 20, -30, easeOut(prog(t, t0 + 0.12, t0 + 0.3)), PK.red, 14);
  ctx.restore();
  return [TEXT_X - w / 2, y - 64, TEXT_X + w / 2, y + 64];
}
function overlays(t, set, fr, J) {
  const R = [];
  const ht = J ? S(J.world([J.head[0], J.head[1] - J.hr])) : null;
  if (set === 'loop' && J && t >= EV.campeon - 0.05) { const r = tagAt(ht, 'CAMPEÓN DEL CÍRCULO', PK.cream, PK.red, EV.campeon - 0.05, t, -150, -0.03, R); if (r) R.push(r); }
  if (set === 'stairs' && t >= T.SUNDAY) {
    [['SIN DINERO', EV.dinero, 0], ['SIN SUEÑO', EV.sueno, 1], ['HINCHADO DE BASURA', EV.hinchado, 2]].forEach(([s, q, k]) => { if (t >= q - 0.05 && t < EV.empezando - 0.15) { const r = topTag(s, k === 2 ? PK.red : PK.cream, k === 2 ? PK.cream : PK.coal, 290 + k * 130, q - 0.05, t, (k % 2 ? 0.02 : -0.02)); if (r) R.push(r); } });
    if (t >= EV.cero - 0.05) { const e = 1 + 1.0 * (1 - easeOut(prog(t, EV.cero - 0.05, EV.cero + 0.1))); stampMark(TEXT_X, 330, 1.3 * e, -0.06, 1, 'DÍA 0', PK.red, true); R.push([120, 230, 960, 430]);
      if (t >= EV.otra - 0.05) { const r = topTag('OTRA VEZ', PK.coal, PK.cream, 480, EV.otra - 0.05, t, 0.03); if (r) R.push(r); } }
  }
  if (set === 'erase') {
    if (t >= EV.cueva - 0.05 && t < EV.pero - 0.1) { const r = topTag('CUEVA', PK.cream, PK.coal, 290, EV.cueva - 0.05, t, -0.02, true); if (r) R.push(r); }
    if (t >= EV.robot - 0.05 && t < EV.pero - 0.1) { const r = topTag('ROBOT SIN VIDA', PK.cream, PK.coal, 420, EV.robot - 0.05, t, 0.02, true); if (r) R.push(r); }
    if (t >= EV.celebrar - 0.05 && t < EV.viernes2 + 0.6) { const r = topTag('CELEBRAR ✓', PK.green, PK.coal, 290, EV.celebrar - 0.05, t, -0.02); if (r) R.push(r); }
    if (t >= EV.autodestruirte - 0.05 && t < EV.viernes2 + 0.6) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.autodestruirte - 0.05, EV.autodestruirte + 0.1))); stampMark(TEXT_X, 440, 0.95 * e, 0.04, 1, 'AUTODESTRUIRTE ✗', PK.red, true); R.push([120, 360, 960, 520]); }
  }
  if (set === 'climb' && t < EV.lunes2 - 0.3) {
    [['✓ SUEÑO', EV.sueno2], ['✓ AGUA', EV.agua], ['✓ 1 HÁBITO SAGRADO', EV.habito]].forEach(([s, q], k) => { if (t >= q - 0.05) { const r = topTag(s, k === 2 ? PK.gold : PK.green, PK.coal, 280 + k * 125, q - 0.05, t, k % 2 ? 0.015 : -0.015); if (r) R.push(r); } });
  }
  if (set === 'climb' && t >= EV.lunes2 - 0.05 && t < FINAL_TITLE_T() - 0.05) { const r0 = topTag('LUNES = AVANZAR', PK.green, PK.coal, 330, EV.lunes2 - 0.05, t, -0.03); if (r0) R.push(r0);
    if (t >= EV.reconstruir - 0.05) { const r = topTag('NO RECONSTRUIR', PK.cream, PK.red, 480, EV.reconstruir - 0.05, t, 0.02, true); if (r) R.push(r); } }
  return R.length ? R.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]) : null;
}
const FINAL_TITLE_T = () => EV.sigueme - 0.1;
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { friday: 'dark', math: 'cream', flip1: 'red', flip2: 'cream' };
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
  if (set === 'friday' || set === 'flip1' || set === 'flip2') return null;
  if (set === 'math' && t >= EV.sil[0]) return null;
  const idx = SUBS.findIndex((s) => t >= s.t0 && t < s.t1); if (idx < 0) return null;
  const b = SUBS[idx];
  if (set === 'math' && /SACA|CUENTA|genio/.test(b.text || '')) return null;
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
// ------------------------------------------------------------------ el cierre: PROTEGE TUS 100 DÍAS (crema) / DISFRUTA SIN DESTRUIRTE (negro sobre barra verde neón)
function finalTitle(t, fr) {
  const t0 = FINAL_TITLE_T(); if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 290); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 96px ${SANS}`; ctx.letterSpacing = '0px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(8,9,12,0.85)'; ctx.fillText('PROTEGE TUS', 5, 5); ctx.fillStyle = PK.cream; ctx.fillText('PROTEGE TUS', 0, 0);
  ctx.font = `900 150px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.fillStyle = 'rgba(8,9,12,0.85)'; ctx.fillText('100 DÍAS', 7, 127); ctx.fillStyle = PK.cream; ctx.fillText('100 DÍAS', 0, 120);
  ctx.letterSpacing = '0px'; ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 610); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.green; ctx.fillRect(-415, -120, 830, 240); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.strokeRect(-415, -120, 830, 240);
  ctx.font = `900 100px ${SANS}`; ctx.letterSpacing = '-3px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 780 / ctx.measureText('DISFRUTA SIN').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.coal; ctx.fillText('DISFRUTA SIN', 0, -50); ctx.fillText('DESTRUIRTE', 0, 58);
  ctx.letterSpacing = '0px'; ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false, LAST_J = null;
const GRADE = { loop: '#f2fff6', stairs: '#f4fff6', erase: '#fff6ec', climb: '#fffbea' };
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
  if (set === 'loop') { const P2 = LOOP_BILL.localToWorld(V3(0, 2.55, LOOP_R + 2.4)), p = S(P2); const n = lapAt(t); if (p[2] < 1) hl.push([p[0], p[1], 380, '0,255,133', 0.05 + 0.2 * (n > 0 ? pulse(t, EV.ano_pass[n - 1], 0.5) : 0)]); }
  if (set === 'stairs' && t < T.FRIDAY) EV.climb1.forEach((q, k) => { if (t >= q) { const p = S(V3(B0 + BW * (k + 0.5), BRISE * (k + 1), BZ)); if (p[2] < 1) hl.push([p[0], p[1], 260, '0,255,133', 0.06 + 0.3 * pulse(t, q, 0.4)]); } });
  if (set === 'stairs' && t >= T.SUNDAY) { const p = S(V3(DAY0_X, 0.05, 0)); if (p[2] < 1) hl.push([p[0], p[1], 300, '229,28,35', 0.08 + 0.4 * pulse(t, EV.cero, 0.6) + 0.3 * pulse(t, EV.domingo + 0.3, 0.8)]); }
  if (set === 'erase' && J) { const p = S(J.world([(J.ha_l[0] + J.ha_r[0]) / 2, (J.ha_l[1] + J.ha_r[1]) / 2])); const g = kin(t); if (p[2] < 1 && g > 0.01) hl.push([p[0], p[1], 260, '255,183,3', 0.15 + 0.4 * pulse(t, EV.cinco, 0.5) + 0.3 * g]); }
  if (set === 'climb') { const p = S(V3(B2 + 7 * BW + 0.9, BRISE2 * 8 + 0.3, 0)); if (p[2] < 1) hl.push([p[0], p[1], 520, '255,183,3', 0.08 + 0.4 * pulse(t, EV.lunes2, 0.8)]); }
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
  for (const [tt, c] of [[EV.ano_pass[1], '0,255,133'], [T.FRIDAY, '255,94,0'], [EV.domingo + 0.15, '229,28,35'], [EV.cero, '229,28,35'], [T.FLIP1, '255,255,255'], [T.ERASE, '229,28,35'], [EV.cinco, '255,183,3'], [EV.viernes2, '255,183,3'], [T.FLIP2, '8,9,12'], [EV.total, '229,28,35'], [EV.lunes2, '255,183,3'], [EV.sigueme, '0,255,133'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr, LAST_J); if (o) RESERVED.push(o); }
  if (set === 'climb' && t >= FINAL_TITLE_T() - 0.05) RESERVED.push([90, 190, 990, 760]);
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
