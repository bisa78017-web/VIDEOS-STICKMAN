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

// ------------------------------------------------------------------ paleta T7 E05 (negro carbón, rojo señal, papel crema, amarillo eléctrico, azul cobalto + oro kintsugi)
// claves de color del póster: mag = rojo señal, cyan = azul cobalto (claro para texto), fire = amarillo eléctrico
const PK = { coal: '#08090D', mag: '#EC1D16', fire: '#FFE600', cyan: '#4D86FF', violet: '#4D86FF', cream: '#F5F0E8', gold: '#FFB703', yellow: '#FFE600', red: '#EC1D16', green: '#2AFF7A', orange: '#FF8A20', blue: '#1E5BFF', lime: '#FFE600', turq: '#4D86FF', magenta: '#EC1D16', white: '#FFFFFF' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const HALL_X = 0, SWITCH_X = 60, PIER_X = 120;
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


// T7 E05: el pasillo azul de la alfombra SÍ A TODO (con la puerta TUS METAS y el aro-barrera), la sala de control del botón SÍ y el muelle con el faro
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
// ================================================================== EL PASILLO (el gancho, la puerta TUS METAS y la barrera): un pasillo largo azul cobalto y negro con piso brillante de baldosas,
// la pared del fondo con puertas numeradas, apliques de neón azul, marcos con caras grises sonrientes, plafones en el techo, columnas, un reloj de pared,
// la alfombra roja [ SÍ A TODO ] con huellas, la puerta dorada TUS METAS (con su reloj 23:58 → 00:00) al final y el aro-barrera amarillo/kintsugi
const HALL_G = new THREE.Group(); scene.add(HALL_G);
const HX0 = HALL_X, CARPET_Z = -0.15, CARPET_W = 1.5, DOOR_X = HALL_X + 8.2, DOOR_RY = -0.75, WALL_Z = -3.2, RING_X = HALL_X - 4.6, RING_R = 1.25;
let HALL_CLOCK = null, DOOR = null, RING = null, CARPET = null; const HALL_LAMPS = [];
{
  const G = HALL_G, cx = HX0;
  // piso: baldosas negras brillantes con juntas azules
  const fT = flatTex((g, w, h) => { g.fillStyle = '#07080d'; g.fillRect(0, 0, w, h); const r = mulberry32(5); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = `rgb(${10 + r() * 8},${12 + r() * 8},${22 + r() * 10})`; g.fillRect(i * w / 4 + 3, j * h / 4 + 3, w / 4 - 6, h / 4 - 6); } g.strokeStyle = 'rgba(30,91,255,0.35)'; g.lineWidth = 3; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * w / 4, 0); g.lineTo(k * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, k * h / 4); g.lineTo(w, k * h / 4); g.stroke(); } }, 512, 512);
  fT.wrapS = fT.wrapT = THREE.RepeatWrapping; fT.repeat.set(16, 4);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), stdM('#ffffff', { map: fT, roughness: 0.18, metalness: 0.5 })); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, 0, -0.5); G.add(fl);
  // la pared del fondo: paneles azul noche, zócalo, cornisa y tiras de neón cobalto
  const wT = flatTex((g, w, h) => { g.fillStyle = '#0a1024'; g.fillRect(0, 0, w, h); g.fillStyle = '#0e1630'; for (let k = 0; k < 4; k++) g.fillRect(k * w / 4 + 10, 30, w / 4 - 20, h - 60); g.strokeStyle = 'rgba(80,120,255,0.18)'; g.lineWidth = 4; for (let k = 0; k < 4; k++) g.strokeRect(k * w / 4 + 22, 44, w / 4 - 44, h - 88); }, 512, 256);
  wT.wrapS = THREE.RepeatWrapping; wT.repeat.set(10, 1);
  box(G, stdM('#ffffff', { map: wT, roughness: 0.7 }), cx - 20, cx + 20, 0, 4.2, WALL_Z - 0.2, WALL_Z);
  box(G, stdM('#05060a', { roughness: 0.5 }), cx - 20, cx + 20, 0, 0.22, WALL_Z, WALL_Z + 0.06);
  box(G, stdM('#05060a', { roughness: 0.5 }), cx - 20, cx + 20, 3.9, 4.2, WALL_Z, WALL_Z + 0.12);
  for (const y of [0.24, 3.86]) box(G, neonM('#1E5BFF'), cx - 20, cx + 20, y, y + 0.03, WALL_Z + 0.07, WALL_Z + 0.1);
  // techo con plafones
  box(G, stdM('#06070c', { roughness: 0.8 }), cx - 20, cx + 20, 4.2, 4.3, WALL_Z, 3);
  for (let k = -9; k <= 9; k++) { const x = cx + k * 2.2; box(G, neonM('#cfe0ff', 0.9), x - 0.5, x + 0.5, 4.17, 4.19, -0.9, -0.3); glowSprite(G, x, 4.1, -0.6, 1.4, '#9ab8ff', 0.18); }
  // puertas numeradas, marcos con caras grises y apliques
  const doorT = (n) => flatTex((g, w, h) => { g.fillStyle = '#121a36'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a3a70'; g.lineWidth = 10; g.strokeRect(24, 24, w - 48, h * 0.42); g.strokeRect(24, h * 0.5, w - 48, h * 0.45); g.fillStyle = '#c8d4ff'; g.font = '900 70px "DejaVu Sans"'; g.textAlign = 'center'; g.fillText(n, w / 2, 120); g.fillStyle = '#d8b060'; g.beginPath(); g.arc(w - 50, h * 0.52, 14, 0, 7); g.fill(); }, 256, 512);
  const faceT = (k) => flatTex((g, w, h) => { g.fillStyle = '#d8d4cc'; g.fillRect(0, 0, w, h); g.fillStyle = '#8c8a94'; g.beginPath(); g.arc(w / 2, h * 0.42, w * 0.3, 0, 7); g.fill(); g.fillRect(w * 0.28, h * 0.66, w * 0.44, h * 0.34); g.strokeStyle = '#2a2830'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h * 0.44, w * 0.14, 0.2, Math.PI - 0.2); g.stroke(); g.fillStyle = '#2a2830'; g.fillRect(w * 0.38, h * 0.33, 10, 14); g.fillRect(w * 0.58, h * 0.33, 10, 14); g.fillStyle = '#EC1D16'; g.font = '900 34px "DejaVu Sans"'; g.textAlign = 'center'; g.fillText(['¿ME AYUDAS?', '¿UN FAVOR?', '¿PUEDES?', '¿PORFA?'][k % 4], w / 2, 34); }, 256, 320);
  const frameM = stdM('#c8a040', { metalness: 0.7, roughness: 0.35 });
  for (let k = -8; k <= 8; k++) {
    const x = cx + k * 2.6;
    if (k % 2 === 0) { box(G, stdM('#05060a'), x - 0.62, x + 0.62, 0, 2.45, WALL_Z, WALL_Z + 0.08); plane(G, doorT(String(100 + k + 9)), 1.1, 2.3, x, 1.17, WALL_Z + 0.09, 0, false); }
    else { box(G, frameM, x - 0.5, x + 0.5, 1.5, 2.8, WALL_Z, WALL_Z + 0.05); plane(G, faceT(k + 9), 0.86, 1.08, x, 2.15, WALL_Z + 0.06, 0, false);
      cyl(G, stdM('#1a1e2a', { metalness: 0.6 }), x + 0.9, 2.9, 3.1, WALL_Z + 0.15, 0.08, 0.12, 12); const L = glowSprite(G, x + 0.9, 2.95, WALL_Z + 0.25, 0.9, '#5f8bff', 0.55); HALL_LAMPS.push(L); }
  }
  // columnas cuadradas cada 5.2 m (dan profundidad), con anillos de neón
  for (let k = -4; k <= 4; k++) { const x = cx + k * 5.2 + 1.3; box(G, stdM('#0c1020', { roughness: 0.4, metalness: 0.3 }), x - 0.22, x + 0.22, 0, 4.2, WALL_Z + 0.02, WALL_Z + 0.46); box(G, neonM('#1E5BFF'), x - 0.23, x + 0.23, 2.0, 2.04, WALL_Z + 0.01, WALL_Z + 0.47); }
  // la alfombra roja [ SÍ A TODO ] con huellas grises
  const cT = flatTex((g, w, h) => {
    const r = mulberry32(12); g.fillStyle = '#9a0e0c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,0,0' : '200,30,24'},${r() * 0.25})`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.fillStyle = '#FFE600'; g.fillRect(0, 8, w, 10); g.fillRect(0, h - 18, w, 10);
    g.font = '900 120px "DejaVu Sans"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(245,240,232,0.92)'; g.fillText('[ SÍ A TODO ]', w / 2, h / 2 + 6);
    g.fillStyle = 'rgba(30,30,40,0.45)'; for (let i = 0; i < 14; i++) { const x = 30 + i * 72, y = i % 2 ? h * 0.3 : h * 0.68; g.beginPath(); g.ellipse(x, y, 20, 9, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 26, y, 8, 7, 0, 0, 7); g.fill(); }
  }, 1024, 256);
  cT.wrapS = THREE.RepeatWrapping; cT.repeat.set(5, 1);
  CARPET = new THREE.Mesh(new THREE.PlaneGeometry(20, CARPET_W), stdM('#ffffff', { map: cT, roughness: 0.9 })); CARPET.rotation.x = -Math.PI / 2; CARPET.position.set(cx - 3.5, 0.006, CARPET_Z); G.add(CARPET);
  // las cuerdas doradas de terciopelo a los lados de la alfombra (postes)
  for (let k = 0; k < 6; k++) { const x = cx - 12 + k * 3.2; for (const z of [CARPET_Z - CARPET_W / 2 - 0.35]) { cyl(G, frameM, x, 0, 0.95, z, 0.05, 0.05, 10); const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), frameM); b.position.set(x, 0.98, z); G.add(b);
    if (k < 5) { const c = new THREE.CatmullRomCurve3([V3(x, 0.9, z), V3(x + 1.6, 0.62, z), V3(x + 3.2, 0.9, z)]); G.add(new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.025, 6), stdM('#8a0c10', { roughness: 0.7 }))); } } }
  // la puerta dorada TUS METAS (al final del pasillo, girada hacia la cámara) con su reloj encima
  DOOR = new THREE.Group(); DOOR.position.set(DOOR_X, 0, -0.6); DOOR.rotation.y = DOOR_RY; G.add(DOOR);
  box(DOOR, stdM('#2a1c06', { metalness: 0.6, roughness: 0.35 }), -0.85, 0.85, 0, 2.75, -0.12, 0.1);
  box(DOOR, goldM, -0.92, 0.92, 2.65, 2.85, -0.14, 0.14); box(DOOR, goldM, -0.92, -0.78, 0, 2.7, -0.14, 0.14); box(DOOR, goldM, 0.78, 0.92, 0, 2.7, -0.14, 0.14);
  const glowP = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.6), basic(col('#ffffff'), { map: gradTex([[0, '#fff6c8'], [1, '#FFB703']]), transparent: true, opacity: 1 })); glowP.position.set(0, 1.32, 0.0); DOOR.add(glowP);
  const leaf = new THREE.Group(); leaf.position.set(-0.76, 0, 0.06); DOOR.add(leaf);
  const leafT = flatTex((g, w, h) => { g.fillStyle = '#d49a10'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a5400'; g.lineWidth = 12; g.strokeRect(26, 26, w - 52, h * 0.4); g.strokeRect(26, h * 0.48, w - 52, h * 0.47); g.fillStyle = '#3a2600'; g.font = '900 62px "DejaVu Sans"'; g.textAlign = 'center'; g.fillText('TUS', w / 2, h * 0.2); g.fillText('METAS', w / 2, h * 0.3); g.fillStyle = '#fff2c0'; g.beginPath(); g.arc(w - 48, h * 0.55, 15, 0, 7); g.fill(); }, 256, 512);
  const lm = new THREE.Mesh(new THREE.BoxGeometry(1.52, 2.6, 0.06), [goldM, goldM, goldM, goldM, stdM('#ffffff', { map: leafT, metalness: 0.5, roughness: 0.35, emissive: col('#4a3000'), emissiveIntensity: 0.4 }), goldM]);
  lm.position.set(0.76, 1.32, 0); leaf.add(lm);
  DOOR.userData = { leaf, glowP, glow: glowSprite(DOOR, 0, 1.4, 0.3, 4.2, '#FFB703', 0.5) };
  // el letrero de neón TUS METAS sobre la puerta y el reloj LED
  neonSign(DOOR, 'TUS METAS', 0, 3.25, 0.05, 1.9, 0.5, '#FFB703', 150);
  { const [c, g] = canvas(512, 192); HALL_CLOCK = { c, g, t: cvTex(c), last: null }; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.41), basic(col('#ffffff'), { map: HALL_CLOCK.t })); m.position.set(0, 3.82, 0.05); DOOR.add(m); box(DOOR, stdM('#0a0a0c'), -0.62, 0.62, 3.58, 4.06, -0.05, 0.03); }
  // el aro-barrera (amarillo eléctrico con grietas kintsugi doradas): nace del piso en «límite»
  const rT = flatTex((g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,230,0,0)'); gr.addColorStop(0.25, 'rgba(255,230,0,0.35)'); gr.addColorStop(1, 'rgba(255,230,0,0.85)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = mulberry32(31); g.strokeStyle = 'rgba(255,183,3,1)'; g.lineWidth = 5; for (let i = 0; i < 22; i++) { let x = r() * w, y = h; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += (r() - 0.5) * 60; y -= 20 + r() * 40; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = 'rgba(255,255,220,0.9)'; g.font = '900 64px "DejaVu Sans"'; g.textAlign = 'center'; for (let k = 0; k < 4; k++) g.fillText('LÍMITE', (k + 0.5) * w / 4, h * 0.78);
  }, 1024, 256);
  rT.wrapS = THREE.RepeatWrapping;
  RING = new THREE.Group(); RING.position.set(RING_X, 0, CARPET_Z); G.add(RING);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(RING_R, RING_R, 2.25, 64, 1, true), new THREE.MeshBasicMaterial({ map: rT, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  wall.position.y = 1.125; wall.renderOrder = 4; RING.add(wall);
  const base = new THREE.Mesh(new THREE.TorusGeometry(RING_R, 0.05, 8, 80), neonM('#FFE600')); base.rotation.x = Math.PI / 2; base.position.y = 0.04; RING.add(base);
  const top = new THREE.Mesh(new THREE.TorusGeometry(RING_R, 0.025, 8, 80), neonM('#FFB703')); top.rotation.x = Math.PI / 2; top.position.y = 2.25; RING.add(top);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(RING_R * 1.6, 48), new THREE.MeshBasicMaterial({ map: SOFT, color: col('#FFE600'), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.01; RING.add(pool);
  RING.userData = { wall, top, base, pool };
  fogPlane(G, cx, 2.0, WALL_Z - 0.3, 40, 5, '#0a1430', 0.2);
}
const hlBlue = plight(HALL_G, '#1E5BFF', 0, 12, HALL_X, 3, 1), hlRed = plight(HALL_G, '#EC1D16', 0, 8, HALL_X, 1, 0), hlGold = plight(HALL_G, '#FFB703', 0, 9, DOOR_X, 1.5, 0.5), hlYel = plight(HALL_G, '#FFE600', 0, 7, RING_X, 1.2, 0.6);
// ================================================================== LA SALA DE CONTROL (la prueba en vivo): suelo de rejilla metálica, la pared de paneles con medidores y luces piloto, tuberías,
// cables gruesos que van del pupitre al interruptor y a los letreros, el pupitre con el botón verde gigante SÍ (con tapa de seguridad), el interruptor de palanca rojo gigante
// en la pared y, arriba, la marquesina dorada TU FUTURO con bombillas y tres letreros menores TU TIEMPO · TU PAZ · TU RESPETO que se apagan uno a uno
const SW_G = new THREE.Group(); scene.add(SW_G);
const SWX = SWITCH_X, DESK_X = SWITCH_X + 0.75, BTN = V3(SWITCH_X + 0.62, 1.06, 0.0), LEVER_P = V3(SWITCH_X + 1.85, 1.6, -1.55), SW_WALL = -2.0;
let SW_BTN = null, SW_LEVER = null; const SIGNS = [];
{
  const G = SW_G, cx = SWX;
  const grT = flatTex((g, w, h) => { g.fillStyle = '#0a0c10'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1c222c'; g.lineWidth = 5; for (let k = 0; k <= w; k += 24) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, h); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(w, k); g.stroke(); } }, 256, 256);
  grT.wrapS = grT.wrapT = THREE.RepeatWrapping; grT.repeat.set(12, 6);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), stdM('#ffffff', { map: grT, roughness: 0.4, metalness: 0.7 })); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, 0, 0); G.add(fl);
  // la pared de paneles
  const pT = flatTex((g, w, h) => { const r = mulberry32(4); g.fillStyle = '#10141c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { g.fillStyle = '#161c28'; g.fillRect(i * w / 6 + 6, j * h / 3 + 6, w / 6 - 12, h / 3 - 12); g.fillStyle = '#05070a'; for (let q = 0; q < 4; q++) g.fillRect(i * w / 6 + 14 + q * 18, j * h / 3 + 16, 10, 10);
    g.fillStyle = ['#1E5BFF', '#EC1D16', '#FFE600', '#2aff7a'][Math.floor(r() * 4)]; g.beginPath(); g.arc(i * w / 6 + w / 12, j * h / 3 + h / 6 + 10, 9, 0, 7); g.fill();
    g.strokeStyle = '#3a4250'; g.lineWidth = 4; g.beginPath(); g.arc(i * w / 6 + w / 12, j * h / 3 + h / 6 + 10, 26, Math.PI, 2 * Math.PI); g.stroke(); g.strokeStyle = '#EC1D16'; g.beginPath(); g.moveTo(i * w / 6 + w / 12, j * h / 3 + h / 6 + 10); g.lineTo(i * w / 6 + w / 12 + 22 * Math.cos(Math.PI + r() * Math.PI), j * h / 3 + h / 6 + 10 - 18 * r()); g.stroke(); } }, 1024, 512);
  pT.wrapS = THREE.RepeatWrapping; pT.repeat.set(3, 1);
  box(G, stdM('#ffffff', { map: pT, roughness: 0.55, metalness: 0.4, emissive: col('#ffffff'), emissiveMap: pT, emissiveIntensity: 0.25 }), cx - 12, cx + 12, 0, 6.5, SW_WALL - 0.2, SW_WALL);
  for (const y of [0.5, 2.9, 3.0]) box(G, stdM('#2a2e38', { metalness: 0.8, roughness: 0.3 }), cx - 12, cx + 12, y, y + 0.06, SW_WALL, SW_WALL + 0.08);
  // tuberías horizontales y verticales
  const pipeM = stdM('#3a3e48', { metalness: 0.85, roughness: 0.35 });
  for (const [y, z, r] of [[0.35, SW_WALL + 0.22, 0.09], [5.6, SW_WALL + 0.3, 0.14], [5.95, SW_WALL + 0.25, 0.07]]) rod(G, pipeM, V3(cx - 12, y, z), V3(cx + 12, y, z), r, 12);
  for (const x of [cx - 4.2, cx + 4.4, cx + 6.3]) rod(G, pipeM, V3(x, 0, SW_WALL + 0.25), V3(x, 6.5, SW_WALL + 0.25), 0.08, 10);
  // el pupitre con el botón SÍ (de cara al héroe, que está a su izquierda)
  const deskM = stdM('#1a1f2a', { metalness: 0.6, roughness: 0.4 });
  const desk = new THREE.Group(); desk.position.set(DESK_X, 0, 0); G.add(desk);
  box(desk, deskM, -0.45, 0.45, 0, 0.92, -0.55, 0.55);
  const top = box(desk, stdM('#2a3040', { metalness: 0.5, roughness: 0.35 }), -0.5, 0.5, 0.92, 0.98, -0.6, 0.6); top.rotation.z = 0.18;
  box(desk, neonM('#1E5BFF'), -0.46, 0.46, 0.86, 0.88, 0.555, 0.565);
  for (let k = 0; k < 6; k++) { const L = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), neonM(['#EC1D16', '#FFE600', '#1E5BFF'][k % 3])); L.position.set(-0.3 + k * 0.12, 0.7, 0.56); desk.add(L); }
  SW_BTN = new THREE.Group(); SW_BTN.position.copy(BTN); SW_BTN.rotation.z = 0.18; G.add(SW_BTN);
  cyl(SW_BTN, stdM('#1a1c20', { metalness: 0.7 }), 0, -0.02, 0.05, 0, 0.2, 0.2, 32);
  const cap = cyl(SW_BTN, stdM('#18c850', { emissive: col('#1aff6a'), emissiveIntensity: 0.6, roughness: 0.3 }), 0, 0.05, 0.13, 0, 0.16, 0.15, 32);
  const lab = new THREE.Mesh(new THREE.CircleGeometry(0.14, 32), basic(col('#ffffff'), { map: labelTex([{ t: 'SÍ', size: 150, y: 140, c: '#08090D' }], 256, 256), transparent: true })); lab.rotation.x = -Math.PI / 2; lab.position.y = 0.132; cap.add(lab); lab.position.set(0, 0.041, 0);
  SW_BTN.userData = { cap, glow: glowSprite(SW_BTN, 0, 0.2, 0, 0.9, '#2aff7a', 0.5) };
  // tapa de seguridad abierta (plástico transparente)
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.02, 0.44), new THREE.MeshStandardMaterial({ color: col('#b8ffd0'), transparent: true, opacity: 0.25, roughness: 0.1 })); lid.position.set(-0.24, 0.24, 0); lid.rotation.z = 1.2; SW_BTN.add(lid);
  // el interruptor de palanca rojo gigante en la pared
  SW_LEVER = new THREE.Group(); SW_LEVER.position.copy(LEVER_P); G.add(SW_LEVER);
  box(SW_LEVER, stdM('#2a2e38', { metalness: 0.7, roughness: 0.3 }), -0.7, 0.7, -1.1, 1.1, -0.25, 0.0);
  box(SW_LEVER, stdM('#FFE600', { emissive: col('#4a4000'), emissiveIntensity: 0.3 }), -0.66, 0.66, -1.06, -0.92, 0.0, 0.02);
  box(SW_LEVER, stdM('#FFE600', { emissive: col('#4a4000'), emissiveIntensity: 0.3 }), -0.66, 0.66, 0.92, 1.06, 0.0, 0.02);
  const onL = plane(SW_LEVER, labelTex([{ t: 'ON', size: 90, y: 64, c: '#2aff7a' }], 256, 128), 0.5, 0.25, 0, 0.72, 0.03), offL = plane(SW_LEVER, labelTex([{ t: 'OFF', size: 90, y: 64, c: '#EC1D16' }], 256, 128), 0.5, 0.25, 0, -0.72, 0.03);
  const arm = new THREE.Group(); arm.position.set(0, 0, 0.08); SW_LEVER.add(arm);
  cyl(arm, stdM('#c8ccd4', { metalness: 0.9, roughness: 0.2 }), 0, 0, 0.75, 0, 0.06, 0.06, 14);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.5, 20), stdM('#EC1D16', { emissive: col('#5a0000'), emissiveIntensity: 0.5, roughness: 0.35 })); knob.rotation.z = Math.PI / 2; knob.position.set(0, 0.78, 0); arm.add(knob);
  const hinge = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), stdM('#3a3e48', { metalness: 0.8 })); arm.add(hinge);
  SW_LEVER.userData = { arm, onL, offL };
  // los cables gruesos (del pupitre al interruptor, del interruptor a los letreros)
  const cabM = stdM('#0c0c10', { roughness: 0.6 });
  G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(DESK_X + 0.2, 0.1, -0.4), V3(DESK_X + 0.8, 0.03, -1.0), V3(LEVER_P.x - 0.3, 0.05, SW_WALL + 0.3), V3(LEVER_P.x - 0.2, 0.6, SW_WALL + 0.35)]), 30, 0.05, 8), cabM));
  G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(LEVER_P.x + 0.3, 2.8, SW_WALL + 0.3), V3(cx + 2.75, 3.3, SW_WALL + 0.35), V3(cx + 2.7, 4.5, SW_WALL + 0.4), V3(cx + 2.05, 4.65, SW_WALL + 0.4)]), 30, 0.05, 8), cabM));
  // la marquesina TU FUTURO (grande) y los tres letreros de bombillas
  const mk = (txt, x, y, w, h, size, k) => {
    const grp = new THREE.Group(); grp.position.set(x, y, SW_WALL + 0.2); G.add(grp);
    box(grp, stdM('#2a1c06', { metalness: 0.6, roughness: 0.4 }), -w / 2 - 0.12, w / 2 + 0.12, -h / 2 - 0.12, h / 2 + 0.12, -0.12, 0.0);
    const on = labelTex([{ t: txt, size, y: Math.round(1024 * h / w / 2) + 8, c: '#fff6d0', shadow: '#FFB703', blur: 40, stroke: '#FFB703', lw: 8 }], 1024, Math.round(1024 * h / w), { bg: 'rgb(40,24,4)' });
    const off = labelTex([{ t: txt, size, y: Math.round(1024 * h / w / 2) + 8, c: '#3a3226' }], 1024, Math.round(1024 * h / w), { bg: 'rgb(14,12,10)' });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic(col('#ffffff'), { map: on })); m.position.z = 0.01; grp.add(m);
    const bulbs = []; const n = Math.round((w + h) * 2 / 0.22);
    for (let i = 0; i < n; i++) { const u = i / n * 2 * (w + h); let bx, by; if (u < w) { bx = -w / 2 + u; by = h / 2 + 0.07; } else if (u < w + h) { bx = w / 2 + 0.07; by = h / 2 - (u - w); } else if (u < 2 * w + h) { bx = w / 2 - (u - w - h); by = -h / 2 - 0.07; } else { bx = -w / 2 - 0.07; by = -h / 2 + (u - 2 * w - h); }
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), neonM('#ffe9a0')); b.position.set(bx, by, 0.03); grp.add(b); bulbs.push(b); }
    const gl = glowSprite(grp, 0, 0, 0.2, w * 1.5, '#FFB703', 0.35);
    SIGNS.push({ grp, m, on, off, bulbs, gl, k });
  };
  mk('TU FUTURO', cx + 0.45, 4.6, 2.9, 0.85, 165, 0);
  mk('TU TIEMPO', cx - 0.95, 3.5, 1.2, 0.42, 118, 1);
  mk('TU PAZ', cx + 0.45, 3.5, 1.2, 0.42, 118, 2);
  mk('TU RESPETO', cx + 1.85, 3.5, 1.2, 0.42, 118, 3);
  // bancos de baterías y un carrito de herramientas para llenar el fondo
  for (const x of [cx + 4.9, cx + 5.6]) { box(G, stdM('#1a1e26', { metalness: 0.6 }), x - 0.3, x + 0.3, 0, 1.6, SW_WALL + 0.05, SW_WALL + 0.7); for (let q = 0; q < 4; q++) box(G, neonM(q < 2 ? '#2aff7a' : '#3a3e48'), x - 0.2, x + 0.2, 0.3 + q * 0.32, 0.36 + q * 0.32, SW_WALL + 0.71, SW_WALL + 0.72); }
  box(G, stdM('#3a0e0e', { metalness: 0.4 }), cx - 1.6, cx - 0.9, 0, 0.85, SW_WALL + 0.4, SW_WALL + 1.0);
  fogPlane(G, cx, 2.5, SW_WALL - 0.5, 24, 7, '#101828', 0.15);
}
const swGreen = plight(SW_G, '#2aff7a', 0, 5, BTN.x, BTN.y + 0.6, 0.6), swGold = plight(SW_G, '#FFB703', 0, 12, SWITCH_X + 0.5, 3.8, 0.5), swRed = plight(SW_G, '#EC1D16', 0, 7, LEVER_P.x, 2.2, -0.6), swBlue = plight(SW_G, '#1E5BFF', 0, 12, SWITCH_X - 1, 3, 2.5);
// ================================================================== EL MUELLE Y EL FARO (el cierre): mar nocturno azul cobalto con reflejos, un muelle de tablones con pilotes, barandas de cuerda,
// siete farolas (una por día) que se encienden en oro, barcas amarradas, boyas, rocas, el faro blanco y rojo con su linterna que se enciende en oro y gira su haz,
// la ciudad lejana en el horizonte y una luna enorme detrás de nubes
const PIER_G = new THREE.Group(); scene.add(PIER_G);
const PX = PIER_X, DECK_Y = 0.0, DECK_Z0 = -1.1, DECK_Z1 = 1.1, LH_X = PIER_X + 2.4, LH_Z = -3.6, LAMP_XS = [0, 1, 2, 3, 4, 5, 6].map((k) => PIER_X - 4.6 + k * 1.45);
let LH = null; const PIER_LAMPS = [];
{
  const G = PIER_G, cx = PX;
  // el mar: plano grande oscuro con ondas pintadas y brillo
  const seaT = flatTex((g, w, h) => { const r = mulberry32(21); g.fillStyle = '#040a1e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, l = 10 + r() * 40; g.strokeStyle = `rgba(${r() < 0.3 ? '255,210,120' : '60,110,255'},${0.08 + r() * 0.18})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y); g.stroke(); } }, 512, 512);
  seaT.wrapS = seaT.wrapT = THREE.RepeatWrapping; seaT.repeat.set(10, 10);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), stdM('#ffffff', { map: seaT, roughness: 0.15, metalness: 0.6, emissive: col('#ffffff'), emissiveMap: seaT, emissiveIntensity: 0.35 })); sea.rotation.x = -Math.PI / 2; sea.position.set(cx, -0.9, -60); G.add(sea);
  PIER_G.userData.sea = seaT;
  // el muelle: tablones (textura de madera), vigas y pilotes
  const plank = flatTex((g, w, h) => { const r = mulberry32(17); for (let i = 0; i < 16; i++) { const c = 70 + r() * 40; g.fillStyle = `rgb(${c},${c * 0.68},${c * 0.45})`; g.fillRect(i * w / 16, 0, w / 16 - 3, h); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(i * w / 16 + w / 16 - 3, 0, 3, h); for (let q = 0; q < 6; q++) { g.fillStyle = 'rgba(30,18,8,0.3)'; g.fillRect(i * w / 16 + r() * w / 16, r() * h, 2, 20 + r() * 60); } } g.fillStyle = '#20140a'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(i * w / 16 + 8, 20, 3, 0, 7); g.arc(i * w / 16 + 8, h - 20, 3, 0, 7); g.fill(); } }, 1024, 256);
  plank.wrapS = THREE.RepeatWrapping; plank.repeat.set(4, 1);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(18, 0.16, DECK_Z1 - DECK_Z0), [stdM('#3a2414'), stdM('#3a2414'), stdM('#ffffff', { map: plank, roughness: 0.8 }), stdM('#2a1a0e'), stdM('#3a2414'), stdM('#3a2414')]);
  deck.position.set(cx - 1, DECK_Y - 0.08, 0); G.add(deck);
  const pileM = stdM('#2a1c12', { roughness: 0.9 });
  for (let k = 0; k < 10; k++) { const x = cx - 9.5 + k * 2; for (const z of [DECK_Z0 + 0.1, DECK_Z1 - 0.1]) { cyl(G, pileM, x, -1.6, 0.35, z, 0.11, 0.1, 10); } box(G, pileM, x - 0.08, x + 0.08, -0.5, -0.18, DECK_Z0, DECK_Z1); }
  // la baranda de cuerda del lado del fondo
  for (let k = 0; k < 9; k++) { const x = cx - 9 + k * 2; if (k < 8) G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(x, 0.85, DECK_Z0 + 0.05), V3(x + 1, 0.6, DECK_Z0 + 0.05), V3(x + 2, 0.85, DECK_Z0 + 0.05)]), 12, 0.022, 6), stdM('#c8b088', { roughness: 0.9 }))); }
  // siete farolas (una por día): poste negro, farol y una plaquita con el número
  LAMP_XS.forEach((x, k) => {
    const z = DECK_Z0 + 0.12, pM = stdM('#14161c', { metalness: 0.6, roughness: 0.4 });
    cyl(G, pM, x, 0, 2.05, z, 0.05, 0.04, 10); box(G, pM, x - 0.03, x + 0.03, 1.98, 2.04, z - 0.0, z + 0.32);
    const lampM = new THREE.MeshStandardMaterial({ color: col('#3a3428'), emissive: col('#FFB703'), emissiveIntensity: 0.0, roughness: 0.3 });
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.3, 12), lampM); lamp.position.set(x, 1.84, z + 0.32); G.add(lamp);
    cyl(G, pM, x, 1.99, 2.04, z + 0.32, 0.16, 0.12, 12);
    const gl = glowSprite(G, x, 1.82, z + 0.36, 1.6, '#FFB703', 0.0);
    const tag = plane(G, labelTex([{ t: `DÍA ${k + 1}`, size: 72, y: 70, c: '#08090D' }], 256, 128, { bg: '#F5F0E8' }), 0.34, 0.17, x, 1.25, z + 0.06, 0, false);
    PIER_LAMPS.push({ lampM, gl, x });
  });
  // barcas amarradas y boyas
  const boat = (x, z, ry, c) => { const g = new THREE.Group(); g.position.set(x, -0.82, z); g.rotation.y = ry; G.add(g);
    const sh = new THREE.Shape(); sh.moveTo(-1.2, 0.35); sh.quadraticCurveTo(-1.0, -0.1, 0, -0.15); sh.quadraticCurveTo(1.0, -0.1, 1.4, 0.4); sh.lineTo(-1.2, 0.35);
    const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.9, bevelEnabled: false }), stdM(c, { roughness: 0.6 })); hull.position.z = -0.45; g.add(hull);
    box(g, stdM('#d8d0c0'), -1.0, 1.2, 0.32, 0.37, -0.42, 0.42); g.userData.ph = x; return g; };
  PIER_G.userData.boats = [boat(cx - 3.5, 2.4, 0.15, '#1E5BFF'), boat(cx + 2.4, 2.6, -0.1, '#EC1D16'), boat(cx - 7, -3.2, 0.3, '#F5F0E8')];
  for (const [x, z, c] of [[cx - 1, 4.5, '#EC1D16'], [cx + 4, 5.5, '#FFE600'], [cx - 6, 6, '#EC1D16']]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), stdM(c, { emissive: col(c), emissiveIntensity: 0.3 })); b.position.set(x, -0.8, z); G.add(b); }
  // las rocas y el faro (rayas blancas y rojas, balcón, linterna dorada)
  const rockM = stdM('#1a1c24', { roughness: 0.95 });
  for (let i = 0; i < 14; i++) { const r = mulberry32(60 + i); const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + r() * 0.9, 0), rockM); m.position.set(LH_X + (r() - 0.5) * 4.5, -0.9 + r() * 0.4, LH_Z + (r() - 0.5) * 3); m.rotation.set(r() * 3, r() * 3, r() * 3); G.add(m); }
  LH = new THREE.Group(); LH.position.set(LH_X, -0.2, LH_Z); G.add(LH);
  const stripeT = flatTex((g, w, h) => { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#EC1D16' : '#F5F0E8'; g.fillRect(0, i * h / 6, w, h / 6); } }, 64, 512);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.15, 6.0, 32), stdM('#ffffff', { map: stripeT, roughness: 0.6 })); tower.position.y = 3.0; LH.add(tower);
  cyl(LH, stdM('#14161c', { metalness: 0.6 }), 0, 6.0, 6.12, 0, 1.15, 1.15, 32);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; cyl(LH, stdM('#14161c'), Math.cos(a) * 1.05, 6.12, 6.55, Math.sin(a) * 1.05, 0.02, 0.02, 6); }
  const lanM = new THREE.MeshStandardMaterial({ color: col('#3a3020'), emissive: col('#FFB703'), emissiveIntensity: 0.05, roughness: 0.2, transparent: true, opacity: 0.9 });
  const lan = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 20), lanM); lan.position.y = 6.6; LH.add(lan);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.6, 20), stdM('#EC1D16', { roughness: 0.5 })); roof.position.y = 7.35; LH.add(roof);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.9), stdM('#2a1a0e')); door.position.set(0.2, 0.65, 1.12); door.rotation.y = 0.15; LH.add(door);
  const lhGlow = glowSprite(LH, 0, 6.6, 0, 6, '#FFB703', 0.0);
  const beamM = new THREE.MeshBasicMaterial({ map: BEAM_T, color: col('#FFD860'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
  const bg = new THREE.ConeGeometry(2.2, 26, 32, 1, true); bg.translate(0, -13, 0); bg.rotateZ(Math.PI / 2);
  const beamPiv = new THREE.Group(); beamPiv.position.y = 6.6; LH.add(beamPiv); const bm = new THREE.Mesh(bg, beamM); bm.renderOrder = 6; beamPiv.add(bm);
  LH.userData = { lanM, lhGlow, beamM, beamPiv };
  // la luna, las nubes y la ciudad del horizonte
  const moon = glowSprite(G, cx - 14, 13, -60, 18, '#cfe0ff', 0.55); const moon2 = new THREE.Mesh(new THREE.CircleGeometry(3.2, 40), basic(col('#e8eeff'))); moon2.position.set(cx - 14, 13, -61); G.add(moon2);
  skyline(G, cx - 40, cx + 40, -70, 77, 2, 9, 0.35);
  fogPlane(G, cx, 1.5, -40, 120, 10, '#0a1838', 0.45);
  fogPlane(G, cx, 0.2, -12, 60, 3, '#1a2a5a', 0.18);
}
const prBlue = plight(PIER_G, '#1E5BFF', 0, 14, PIER_X, 4, 3), prGold = plight(PIER_G, '#FFB703', 0, 10, PIER_X, 2, 1), prFire = plight(PIER_G, '#FF8A20', 0, 5, PIER_X, 1.3, 0.6), prLH = plight(PIER_G, '#FFD860', 0, 18, LH_X, 6.6, LH_Z + 1.5);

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

const T = { END: 74.5, PIE: 7.38, META: 17.70, SWITCH: 23.57, FLIP1: 36.94, WALL: 39.80, FLIP2: 53.54, PIER: 60.78 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['hall', 0], ['pie', 'PIE'], ['meta', 'META'], ['switch', 'SWITCH'], ['flip1', 'FLIP1'], ['wall', 'WALL'], ['flip2', 'FLIP2'], ['pier', 'PIER']];
function setAt(t) { let s = 'hall'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { pie: 1, flip1: 1, flip2: 1 };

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
  // T7 E05: sosteniendo la esquina de la alfombra (agachado, sonrisa incómoda), el saludo servil, la mano sobre el botón, aplastado contra la puerta, las manos que piden,
  // levantar la barrera (palmas al frente y arriba), el respeto (manos juntas), la antorcha en el pecho, apagarla y alzar el puño al faro
  carpetHold: { lean: 34, head: -18, ua_l: 18, fa_l: 40, ua_r: 74, fa_r: 8, th_l: -6, sh_l: 0, th_r: 8, sh_r: 0 },
  bowDeep: { lean: 50, head: -6, ua_l: 14, fa_l: 50, ua_r: 60, fa_r: 14, th_l: -4, sh_l: 0, th_r: 6, sh_r: 0 },
  meekWave: { lean: 8, head: 10, ua_l: 14, fa_l: 40, ua_r: 120, fa_r: 60, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  hover: { lean: 12, head: 22, ua_l: 10, fa_l: 20, ua_r: 58, fa_r: 22, th_l: -8, sh_l: 0, th_r: 10, sh_r: -4 },
  pressDown: { lean: 20, head: 28, ua_l: 10, fa_l: 22, ua_r: 50, fa_r: -2, th_l: -10, sh_l: 0, th_r: 12, sh_r: -4 },
  doorSlump: { lean: 40, head: 34, ua_l: 20, fa_l: 30, ua_r: 100, fa_r: 40, th_l: -4, sh_l: -86, th_r: 84, sh_r: -84 },
  beg: { lean: 16, head: 6, ua_l: 70, fa_l: 30, ua_r: 84, fa_r: 18, th_l: -14, sh_l: 0, th_r: 16, sh_r: -6 },
  grab: { lean: 26, head: 0, ua_l: 96, fa_l: 10, ua_r: 80, fa_r: 40, th_l: -20, sh_l: -6, th_r: 26, sh_r: -14 },
  barrier: { lean: -2, head: -10, ua_l: 110, fa_l: 60, ua_r: 120, fa_r: 50, th_l: -18, sh_l: 0, th_r: 18, sh_r: -6 },
  stop: { lean: 2, head: -6, ua_l: 14, fa_l: 20, ua_r: 96, fa_r: 80, th_l: -14, sh_l: 0, th_r: 16, sh_r: -4 },
  respect: { lean: 6, head: 12, ua_l: 40, fa_l: 110, ua_r: 40, fa_r: 110, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  torch: { lean: 10, head: 18, ua_l: 10, fa_l: 20, ua_r: 30, fa_r: 120, th_l: -6, sh_l: 0, th_r: 8, sh_r: 0 },
  burnBend: { lean: 22, head: 26, ua_l: 34, fa_l: 60, ua_r: 30, fa_r: 124, th_l: -10, sh_l: 0, th_r: 12, sh_r: -6 },
  smother: { lean: 12, head: 20, ua_l: 44, fa_l: 128, ua_r: 40, fa_r: 130, th_l: -8, sh_l: 0, th_r: 10, sh_r: -4 },
  warmHands: { lean: 14, head: 10, ua_l: 60, fa_l: 50, ua_r: 64, fa_r: 46, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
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
// ------------------------------------------------------------------ coreografía del héroe (T7 E05): en el pasillo sostiene la esquina de la alfombra SÍ A TODO con sonrisa incómoda mientras las siluetas
// grises la pisan de perfil; camina de perfil por la alfombra hasta la puerta dorada TUS METAS, que se le cierra en la cara a las 00:00; en la sala de control duda con la mano sobre
// el botón verde SÍ, lo aprieta en el silencio y ve apagarse TU FUTURO, TU TIEMPO, TU PAZ y TU RESPETO; en el pasillo las siluetas lo rodean y le piden, él levanta la barrera
// amarilla en «límite» y solo quedan las dos siluetas cálidas reales; en el muelle camina de perfil entre las siete farolas, arde en el pecho para calentar a los grises,
// apaga ese fuego con las manos y enciende su propio faro con el puño en alto
const METAW = { plan: null }, PIERW = { plan: null };
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0, phone: 0 });
const META_X0 = DOOR_X - 5.7, META_STRIDE = 0.5, PIER_X0 = PIER_X - 5.3, PIER_STRIDE = 0.5, HERO_HALL = V3(HALL_X + 0.9, 0, CARPET_Z + CARPET_W / 2 + 0.45), HERO_SW = V3(SWITCH_X - 0.28, 0, 0.02);
let META_END = 0, PIER_END = 0;
function buildPlans() {
  METAW.plan = walkPlan(EV.steps.meta, META_X0, META_STRIDE, () => 0, true); META_END = METAW.plan.FE[METAW.plan.FE.length - 1].t + 0.1;
  PIERW.plan = walkPlan(EV.steps.pier, PIER_X0, PIER_STRIDE, () => DECK_Y, true); PIER_END = PIERW.plan.FE[PIERW.plan.FE.length - 1].t + 0.1;
  buildShots();
}
// el lado de la pantalla hacia donde mira alguien que mira en la dirección del mundo (dx, dz), según la cámara
function faceW(dx, dz, t, set) { const c = camKeys(t, set, null); const s = dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw); return s >= 0 ? 1 : -1; }
// brillo dorado kintsugi: nace con la barrera en «límite» y vuelve con el faro
function kin(t) {
  if (t >= T.WALL && t < T.FLIP2) return clamp(0.55 * smooth(prog(t, EV.limite - 0.1, EV.limite + 0.3)) + 0.25 * smooth(prog(t, EV.real, EV.usaba)));
  if (t >= T.PIER) return clamp(0.15 * smooth(prog(t, EV.recuperas, EV.entero)) + 0.75 * smooth(prog(t, EV.demas - 0.1, EV.demas + 0.5)));
  return 0;
}
const crackAt = (t) => (t >= T.WALL && t < T.FLIP2 ? smooth(prog(t, EV.limite - 0.1, EV.usaba)) : t >= T.PIER ? smooth(prog(t, EV.demas - 0.1, EV.demas + 0.6)) : 0);
// una secuencia de poses: [[t0, pose, fs], ...] con fundidos cortos
function seqPose(t, L, f = 0.22) {
  let p = breathe(PS[L[0][1]], t, 0.4), fs = L[0][2] || 1;
  for (let k = 1; k < L.length; k++) { const [t0, n, s] = L[k]; if (t < t0 - f) break; p = mix(p, breathe(PS[n], t, 0.4), smooth(prog(t, t0 - f, t0))); if (t >= t0 - f * 0.5 && s) fs = s; }
  return { p, fs };
}
// la puerta TUS METAS: abierta (la hoja girada hacia afuera) hasta «día», cuando se cierra de golpe
const doorOpen = (t) => (t < EV.dia - 0.12 ? 1 : 1 - easeIn(prog(t, EV.dia - 0.12, EV.dia + 0.02)));
// el botón SÍ: se hunde en el silencio; la palanca cae a OFF justo después
const pressAt = (t) => smooth(prog(t, EV.sil[1] - 0.12, EV.sil[1] + 0.06)) * (1 - 0.4 * smooth(prog(t, EV.futuro + 0.4, EV.futuro + 0.7)));
const leverAt = (t) => easeIn(prog(t, EV.futuro - 0.24, EV.futuro - 0.06));
const signOff = (k, t) => { const q = [EV.futuro, EV.tiempo, EV.paz, EV.respeto][k]; return t >= q + 0.12 ? 1 : t >= q - 0.04 ? (Math.floor(t * 40) % 2 ? 1 : 0.3) : 0; };
// la barrera: sube del piso en «límite»
const ringAt = (t) => (t >= T.WALL && t < T.FLIP2 ? easeOut(prog(t, EV.limite - 0.05, EV.limite + 0.28)) : 0);
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = 0;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'hall') {
    // sostiene la esquina de la alfombra, agachado, con la sonrisa incómoda; saluda servil en «favorito»
    x = HERO_HALL.x; z = HERO_HALL.z;
    const q = seqPose(t, [[0, 'carpetHold'], [EV.tapete - 0.1, 'bowDeep'], [EV.mundo + 0.2, 'carpetHold']], 0.22); p = q.p;
    p.head += 4 * Math.sin(t * 2.2);
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.18, 0.16);
    r.fs = 1; r.mood = t < EV.felicidades ? 'awkward' : t < EV.mundo + 0.3 ? 'awkward' : 'unsure';
  } else if (set === 'meta') {
    // camina de perfil por la alfombra hacia la puerta dorada; a las 00:00 se le cierra en la cara
    z = CARPET_Z;
    if (t < METAW.plan.FE[0].t - 0.45) { x = META_X0; p = breathe(PS.tiredWalk, t, 0.4); y = supportDepth(p) + 0.02; plant(x, 0, z, -0.12, 0.12); r.mood = 'tired'; }
    else if (t < META_END) { const o = walkActor(r, METAW.plan, t, PS.tiredWalk, z); x = o.x; y = o.y; p = o.p; p.lean = 14; r.mood = 'tired'; }
    else {
      x = hipOf(METAW.plan, META_END).x;
      const q = seqPose(t, [[META_END, 'tiredWalk'], [EV.ay - 0.1, 'reachOut'], [EV.dia + 0.02, 'recoil'], [EV.dia + 0.32, 'doorSlump']], 0.2); p = q.p;
      y = supportDepth(p) + 0.02; plant(x, 0, z, -0.13, 0.13); r.mood = t < EV.dia ? 'unsure' : t < EV.dia + 0.32 ? 'shock' : 'tired';
    }
    r.fs = 1;
  } else if (set === 'switch') {
    // la sala de control: «¡Rápido!» lo sobresalta; la mano flota sobre el botón SÍ; lo aprieta en el silencio y ve apagarse los letreros
    x = HERO_SW.x; z = HERO_SW.z;
    const q = seqPose(t, [[T.SWITCH, 'recoil'], [EV.contestame - 0.1, 'frozen'], [EV.cada - 0.15, 'hover'], [EV.caer - 0.1, 'meekWave'], [EV.diciendo - 0.15, 'hover'], [EV.sil[1] - 0.15, 'pressDown'], [EV.futuro + 0.35, 'lookUp'], [EV.paz - 0.1, 'awe'], [EV.respeto + 0.2, 'frozen']], 0.2);
    p = q.p; y = supportDepth(p) + 0.02; plant(x, 0, z, -0.15, 0.15);
    // la mano derecha va al botón (IK) mientras flota y aprieta
    const reach = win(t, EV.cada - 0.15, EV.caer - 0.1, 0.2) + win(t, EV.diciendo - 0.15, EV.futuro + 0.35, 0.2);
    if (reach > 0.01) { const dn = pressAt(t), hov = t < EV.sil[0] ? 0.16 + 0.03 * Math.sin(t * 5) : lerp(0.16, 0.05, smooth(prog(t, EV.sil[0], EV.sil[1] - 0.1))); r.ikW.push({ side: 'r', amt: reach, w: V3(BTN.x - 0.02, BTN.y + 0.15 + lerp(hov, -0.04, dn), BTN.z + 0.05) }); }
    r.fs = 1;
    r.mood = t < EV.contestame ? 'shock' : t < EV.sil[0] ? 'unsure' : t < EV.futuro ? 'focus' : 'shock';
  } else if (set === 'wall') {
    // rodeado de siluetas que le piden; en «límite» levanta la barrera; solo quedan las reales
    x = RING_X; z = CARPET_Z + 0.05;
    const q = seqPose(t, [[T.WALL, 'stand'], [EV.quiere3 - 0.1, 'hunch'], [EV.pones - 0.2, 'fists'], [EV.limite - 0.12, 'barrier'], [EV.real - 0.1, 'heroStand'], [EV.aprende - 0.1, 'stop'], [EV.mundo3 - 0.1, 'heroStand']], 0.2);
    p = q.p; const shove = win(t, EV.quiere3 - 0.1, EV.limite - 0.1, 0.15); p.lean += shove * 3 * Math.sin(t * 17); p.head += shove * 3 * Math.sin(t * 13);
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.16, 0.16);
    r.fs = faceW(1, 0, t, set);
    r.mood = t < EV.quiere3 ? 'awkward' : t < EV.pones - 0.2 ? 'hurt' : t < EV.limite - 0.12 ? 'focus' : t < EV.real ? 'fierce' : 'proud';
  } else if (set === 'pier') {
    // el muelle: camina de perfil entre las farolas; el pecho arde para calentar a los grises; apaga el fuego y enciende su faro
    z = 0.25;
    if (t < PIERW.plan.FE[0].t - 0.45) { x = PIER_X0; p = breathe(PS.walkT, t, 0.4); y = supportDepth(p) + DECK_Y + 0.02; plant(x, DECK_Y, z, -0.12, 0.12); r.mood = 'focus'; }
    else if (t < PIER_END) { const o = walkActor(r, PIERW.plan, t, PS.walkProud, z); x = o.x; y = o.y; p = o.p; p.lean = 6; r.mood = t < EV.recuperas ? 'focus' : 'proud'; }
    else {
      x = hipOf(PIERW.plan, PIER_END).x;
      const q = seqPose(t, [[PIER_END, 'heroStand'], [EV.deja - 0.15, 'torch'], [EV.quemarte - 0.1, 'burnBend'], [EV.calientes - 0.12, 'smother'], [EV.demas - 0.12, 'fistUp'], [EV.demas + 0.9, 'heroStand'], [EV.sigueme - 0.15, 'fistUp']], 0.2);
      p = q.p; y = supportDepth(p) + DECK_Y + 0.02; plant(x, DECK_Y, z, -0.14, 0.14);
      r.fire = win(t, EV.deja - 0.1, EV.calientes + 0.12, 0.12) * (0.7 + 0.3 * smooth(prog(t, EV.deja, EV.quemarte + 0.2)));
      r.mood = t < EV.deja - 0.1 ? 'proud' : t < EV.calientes - 0.12 ? 'hurt' : t < EV.demas - 0.12 ? 'focus' : 'fierce';
    }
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

MOOD.awkward = { smile: 0.5, brow: -0.7 };
// ------------------------------------------------------------------ el reloj LED sobre la puerta TUS METAS: 23:58 → 23:59 → 00:00 (rojo) en «día»
function drawHallClock(t) {
  const L = HALL_CLOCK, s = t < EV.ay - 0.3 ? '23:58' : t < EV.dia - 0.05 ? '23:59' : '00:00', red = s === '00:00', bl = red && Math.floor(t * 6) % 2 === 0, key = s + (bl ? 'b' : '');
  if (L.last === key) return; L.last = key;
  const g = L.g, w = 512, h = 192; g.fillStyle = '#050505'; g.fillRect(0, 0, w, h);
  g.font = 'bold 150px "DejaVu Sans Mono"'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(255,183,3,0.1)'; g.fillText('88:88', w / 2, h / 2 + 8);
  g.shadowColor = red ? '#EC1D16' : '#FFB703'; g.shadowBlur = 24; g.fillStyle = red ? (bl ? '#ff6a60' : '#EC1D16') : '#FFB703'; g.fillText(s, w / 2, h / 2 + 8); g.shadowBlur = 0;
  L.t.needsUpdate = true;
}
// ------------------------------------------------------------------ el estado de cada decorado
function updateWorld(t, set) {
  const hall = set === 'hall' || set === 'meta' || set === 'wall', sw = set === 'switch', pr = set === 'pier';
  HALL_G.visible = hall; SW_G.visible = sw; PIER_G.visible = pr;
  if (hall) {
    drawHallClock(t);
    const op = set === 'meta' ? doorOpen(t) : 1, U = DOOR.userData;
    U.leaf.rotation.y = 1.35 * op; U.glowP.material.opacity = 0.15 + 0.85 * op; U.glow.material.opacity = (set === 'meta' ? 0.55 : 0.35) * op + 0.05;
    HALL_LAMPS.forEach((L, k) => { L.material.opacity = 0.45 + 0.15 * Math.sin(t * 2 + k); });
    const R = ringAt(t), RU = RING.userData; RING.visible = R > 0.001;
    RING.scale.set(1, Math.max(0.001, R), 1); RU.wall.material.opacity = 0.75 + 0.25 * pulseOn(t, EV.limite, 0.5); RU.pool.material.opacity = 0.35 + 0.5 * pulseOn(t, EV.limite, 0.6);
    RU.wall.material.map.offset.x = (t * 0.05) % 1;
    CARPET.visible = true;
  }
  if (sw) {
    const dn = pressAt(t), U = SW_BTN.userData;
    U.cap.position.y = 0.09 - 0.06 * dn; U.cap.material.emissiveIntensity = 0.5 + 0.9 * (t < EV.sil[1] ? 0.5 + 0.5 * Math.sin(t * 6) : 1) * (1 - 0.6 * smooth(prog(t, EV.futuro + 0.3, EV.futuro + 1.2)));
    U.glow.material.opacity = 0.35 + 0.4 * pulseOn(t, EV.sil[1], 0.5);
    const lv = leverAt(t); SW_LEVER.userData.arm.rotation.z = lerp(0.0, Math.PI, lv) + 0.08 * pulseOn(t, EV.futuro - 0.06, 0.15) * Math.sin(t * 60);
    SW_LEVER.userData.onL.material.opacity = 1 - 0.8 * lv; SW_LEVER.userData.offL.material.opacity = 0.2 + 0.8 * lv;
    SIGNS.forEach((S2) => { const off = signOff(S2.k, t); S2.m.material.map = off >= 1 ? S2.off : S2.on; S2.m.material.color.setScalar(off >= 1 ? 1 : 1 - 0.7 * off); S2.bulbs.forEach((b, i) => { b.material.color.set(off >= 1 ? '#2a2620' : (Math.floor(t * 8 + i * 0.5) % 3 ? '#ffe9a0' : '#fff8e0')); }); S2.gl.material.opacity = off >= 1 ? 0 : 0.35 * (1 - off); });
  }
  if (pr) {
    PIER_G.userData.sea.offset.x = (t * 0.01) % 1; PIER_G.userData.sea.offset.y = (t * 0.02) % 1;
    PIER_LAMPS.forEach((L, k) => { const on = smooth(prog(t, EV.days7[k] - 0.03, EV.days7[k] + 0.1)); L.lampM.emissiveIntensity = 1.8 * on; L.gl.material.opacity = 0.55 * on + 0.25 * pulseOn(t, EV.days7[k], 0.4); });
    PIER_G.userData.boats.forEach((b, k) => { b.position.y = -0.82 + 0.04 * Math.sin(t * 1.3 + k); b.rotation.z = 0.04 * Math.sin(t * 1.1 + k * 2); });
    const on = smooth(prog(t, EV.demas - 0.05, EV.demas + 0.35)), U = LH.userData;
    U.lanM.emissiveIntensity = 0.05 + 3.5 * on; U.lhGlow.material.opacity = 0.75 * on + 0.4 * pulseOn(t, EV.demas, 0.6); U.beamM.opacity = 0.32 * on;
    U.beamPiv.rotation.y = 2.4 - 0.9 * (t - EV.demas) * (t > EV.demas ? 1 : 0);
  }
}
// ------------------------------------------------------------------ los actores extra: las siluetas grises que pisan la alfombra, la multitud que pide (con las dos reales, cálidas)
// y los grises que se calientan las manos con el fuego de su pecho
let SHADOW_J = null, MOCK_J = [];
function postActor(t, set, A, J) {}
// la multitud del pasillo: [dx, dz, lado, real?, etiqueta]
const CROWD = [[-1.5, 0.3, 1, 0, '¿ME AYUDAS?'], [1.55, 0.25, -1, 0, '¿UN FAVOR?'], [-1.05, -0.95, 1, 0, 'TU TIEMPO'], [1.15, -0.9, -1, 0, 'TU DINERO'], [-1.7, -0.6, 1, 1, ''], [1.75, -0.65, -1, 1, '']];
const fadeOf = (i, t) => (CROWD[i][3] ? 1 : 1 - smooth(prog(t, EV.limite + 0.35 + 0.42 * i, EV.limite + 0.95 + 0.42 * i)));
function crowdFig(i, t) {
  const [dx, dz, side, real] = CROWD[i], arrive = T.WALL + 0.15 * i, w = smooth(prog(t, arrive - 0.6, arrive + 0.9));
  const push = real ? 0 : 0.35 * easeOut(prog(t, EV.limite - 0.05, EV.limite + 0.3));
  const x = RING_X + dx * (1 + 2.2 * (1 - w)) + Math.sign(dx) * push, z = CARPET_Z + dz;
  let p;
  if (w < 0.98) p = walkCyc(t * 5.5 + i * 1.7);
  else if (real) p = breathe(t >= EV.real - 0.1 ? PS.respect : PS.stand, t + i, 0.5);
  else { const q = seqPose(t + 0.07 * i, [[0, 'beg'], [EV.quiere3 - 0.1, 'grab'], [EV.limite - 0.02, 'recoil']], 0.18); p = q.p; p.ua_r += 6 * Math.sin(t * 7 + i); }
  return { hip: V3(x, supportDepth(p) + 0.02, z), pose: p, fs: side * (w < 0.98 ? 1 : 1), seed: 140 + i * 11, st: real ? ST_WARM : ST_GRAY, alpha: fadeOf(i, t), s: real ? 1.0 : 0.98, ikW: [], legW: [], face: real ? MOOD.proud : (t >= EV.limite ? MOOD.shock : MOOD.smug), shadow: 0.5 };
}
function drawMockers(t, fr, set) {
  for (const k of [1, 2, 3, 4]) PL[k].m.visible = false; PLW.m.visible = false; SHADOW_J = null; MOCK_J = [];
  if (set === 'hall') {
    // las siluetas grises caminan de perfil sobre la alfombra (hacia la izquierda), por detrás del héroe
    const figs = []; for (let i = 0; i < 7; i++) { const x = HALL_X + 7.5 - ((t * 0.95 + i * 2.35) % 16.5), ph = t * 5.4 + i * 1.9, p = walkCyc(ph); figs.push({ hip: V3(x, supportDepth(p) + 0.02, CARPET_Z - 0.2 + (i % 2) * 0.25), pose: p, fs: -1, seed: 120 + i * 7, st: ST_GRAY, alpha: 1, s: 0.98 + 0.04 * (i % 3), ikW: [], legW: [], face: MOOD.smug, shadow: 0.5 }); }
    drawGroup(PLW, figs, V3(HALL_X - 1, 0.9, CARPET_Z - 0.2), fr);
  }
  if (set === 'wall') {
    const figs = CROWD.map((c, i) => crowdFig(i, t));
    const J = drawGroup(PL[3], figs, V3(RING_X, 0.9, CARPET_Z - 0.3), fr);
    let k = 0; MOCK_J = figs.map((f, i) => { if (f.alpha <= 0.01) return null; const j = J[k++]; j.world = (q) => plWorld(PL[3], q, f.hip.z); return { J: j, pl: PL[3], i, alpha: f.alpha }; }).filter(Boolean);
  }
  if (set === 'pier') {
    // los grises se acercan a calentarse las manos con el fuego de su pecho; se van cuando lo apaga
    const hx = hipOf(PIERW.plan, PIER_END).x, a = smooth(prog(t, EV.deja - 0.4, EV.deja + 0.1)) * (1 - smooth(prog(t, EV.calientes + 0.1, EV.demas + 0.5)));
    if (a > 0.01) {
      const P = [[0.95, -0.25, -1], [1.55, -0.75, -1], [-0.85, -0.55, 1]];
      const figs = P.map(([dx, dz, f], i) => { const p = breathe(PS.warmHands, t + i, 0.5); p.fa_l += 5 * Math.sin(t * 6 + i); return { hip: V3(hx + dx, supportDepth(p) + DECK_Y + 0.02, 0.25 + dz), pose: p, fs: f, seed: 170 + i * 9, st: ST_GRAY, alpha: a, s: 0.96, ikW: [], legW: [], face: MOOD.smug, shadow: 0.5 }; });
      drawGroup(PL[3], figs, V3(hx + 0.4, 0.9, -0.1), fr);
    }
  }
  return [];
}
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim azul cobalto en el pasillo, verde/oro en la sala de control, amarillo en la barrera, oro en el faro
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#08090D' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'hall' ? rimC('rgba(120,160,255,1)', 1, 1.6) : set === 'meta' ? rimC(doorOpen(t) > 0.5 ? 'rgba(255,183,3,1)' : 'rgba(120,160,255,1)', 1, 1.6)
    : set === 'switch' ? rimC(t < EV.futuro ? 'rgba(42,255,122,1)' : 'rgba(236,29,22,1)', 1, 1.6) : set === 'wall' ? rimC(t >= EV.limite ? 'rgba(255,230,0,1)' : 'rgba(120,160,255,1)', 1, -1.6)
    : rimC(t >= EV.demas ? 'rgba(255,183,3,1)' : 'rgba(120,160,255,1)', 1, 1.6);
  const fc = face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) });
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,200,60,${0.15 + 0.45 * g})` : 'rgba(80,130,255,0.12)', rim, face: fc };
}
// ------------------------------------------------------------------ cielo: interiores azul noche (pasillo, sala de control) y la noche cobalto sobre el mar
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const stops = set === 'pier' ? [[0, '#01020a'], [0.55, '#050c26'], [1, '#0c1a44']] : set === 'switch' ? [[0, '#020306'], [1, '#080a12']] : [[0, '#020308'], [1, '#070b1c']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; }); MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = set === 'pier';
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; de perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: la sonrisa incómoda,
// los pies sobre la alfombra, el botón SÍ en el silencio, la cara bajo los letreros apagados, la cara apretada por la multitud y el pecho en llamas)
const SHOTS = [];
function buildShots() {
  SHOTS.length = 0;
  SHOTS.push([0, 'hWide'], [1.75, 'hFace'], [3.4, 'hCarpet'], [EV.tapete - 0.1, 'hMid'], [EV.mundo - 0.1, 'hWide2'],
    [T.META, 'mWide'], [19.05, 'mFollow'], [EV.ay - 0.25, 'mDoor'], [EV.dia + 0.3, 'mFloor'],
    [T.SWITCH, 'wWide'], [EV.cada - 0.2, 'wHover'], [EV.caer - 0.2, 'wFace'], [EV.diciendo - 0.2, 'wHover2'], [EV.sil[0] + 0.02, 'wBtn'], [EV.futuro - 0.08, 'wLever'], [EV.tiempo - 0.18, 'wSigns'], [EV.respeto + 0.25, 'wDark'],
    [T.WALL, 'aWide'], [EV.quiere3 - 0.2, 'aCrowd'], [EV.saca - 0.15, 'aFace'], [EV.limite - 0.15, 'aBurst'], [EV.real - 0.2, 'aReal'], [EV.aprende - 0.15, 'aPush'],
    [T.PIER, 'pWide'], [EV.dias + 0.7, 'pFollow'], [EV.juro - 0.2, 'pFollow2'], [EV.deja - 0.5, 'pStand'], [EV.quemarte - 0.12, 'pFire'], [EV.calientes - 0.15, 'pSmother'], [EV.demas - 0.12, 'pLight'], [EV.guarda - 0.2, 'pFinal']);
}
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i, t1: (SHOTS[i + 1] || [T.END])[0] }; }
const walkHip = (W, t, end) => hipOf(W.plan, Math.min(Math.max(t, W.plan.FE[0].t - 0.5), end));
function camKeys(t, set, A) {
  const sh = shotAt(t), U = prog(t, sh.t0, sh.t1);
  const hx = HERO_HALL.x, hz = HERO_HALL.z;
  switch (sh.key) {
    case 'hWide': return { tx: HALL_X + 1.6, ty: 1.35, tz: 0.2, d: lerp(6.6, 6.0, U), yaw: 0.2, el: 0.08 };
    case 'hFace': return { tx: hx + 0.2, ty: 1.25, tz: hz, d: lerp(1.75, 1.6, U), yaw: 0.45, el: 0.03 };
    case 'hCarpet': return { tx: HALL_X + 2.6, ty: 0.32, tz: CARPET_Z, d: lerp(2.8, 2.6, U), yaw: 0.35, el: 0.1 };
    case 'hMid': return { tx: hx + 0.5, ty: 1.15, tz: 0.5, d: lerp(3.7, 3.4, U), yaw: 0.28, el: 0.05 };
    case 'hWide2': return { tx: HALL_X + 1.2, ty: 1.6, tz: 0, d: lerp(7.4, 8.2, U), yaw: 0.14, el: 0.12 };
    case 'mWide': return { tx: DOOR_X - 2.6, ty: 1.5, tz: -0.2, d: lerp(7.8, 7.2, U), yaw: 0.2, el: 0.08 };
    case 'mFollow': { const h = walkHip(METAW, t, META_END); return { tx: h.x + 0.7, ty: 1.25, tz: CARPET_Z, d: 4.3, yaw: 0.26, el: 0.05 }; }
    case 'mDoor': return { tx: DOOR_X - 1.0, ty: 1.45, tz: -0.3, d: lerp(3.9, 3.5, U), yaw: 0.12, el: 0.05 };
    case 'mFloor': return { tx: DOOR_X - 1.1, ty: 0.95, tz: -0.2, d: lerp(3.2, 3.0, U), yaw: 0.18, el: 0.12 };
    case 'wWide': return { tx: SWITCH_X + 0.45, ty: 2.55, tz: -0.8, d: lerp(8.6, 8.0, U), yaw: 0.08, el: 0.04 };
    case 'wHover': case 'wHover2': return { tx: SWITCH_X + 0.25, ty: 1.3, tz: 0, d: lerp(3.1, 2.85, U), yaw: 0.42, el: 0.1 };
    case 'wFace': return { tx: SWITCH_X - 0.2, ty: 1.55, tz: 0.02, d: lerp(1.6, 1.5, U), yaw: 0.62, el: 0.02 };
    case 'wBtn': return { tx: BTN.x - 0.05, ty: BTN.y + 0.12, tz: BTN.z, d: lerp(1.05, 0.88, U), yaw: 0.3, el: 0.5 };
    case 'wLever': return { tx: SWITCH_X + 1.3, ty: 2.9, tz: -1.3, d: lerp(5.6, 5.2, U), yaw: 0.16, el: 0.02 };
    case 'wSigns': return { tx: SWITCH_X + 0.45, ty: 2.7, tz: -1.0, d: lerp(7.6, 7.2, U), yaw: 0.06, el: 0.02 };
    case 'wDark': return { tx: SWITCH_X - 0.22, ty: 1.5, tz: 0.02, d: lerp(1.95, 1.8, U), yaw: 0.5, el: 0.0 };
    case 'aWide': return { tx: RING_X, ty: 1.35, tz: -0.25, d: lerp(6.9, 6.4, U), yaw: 0.16, el: 0.1 };
    case 'aCrowd': return { tx: RING_X, ty: 1.2, tz: -0.25, d: lerp(4.5, 4.2, U), yaw: 0.1, el: 0.06 };
    case 'aFace': return { tx: RING_X + 0.05, ty: 1.5, tz: 0, d: lerp(1.75, 1.6, U), yaw: 0.35, el: 0.02 };
    case 'aBurst': return { tx: RING_X, ty: 1.25, tz: -0.25, d: lerp(6.0, 6.7, U), yaw: 0.1, el: 0.12 };
    case 'aReal': return { tx: RING_X, ty: 1.2, tz: -0.35, d: lerp(7.6, 7.2, U), yaw: 0.12, el: 0.07 };
    case 'aPush': return { tx: RING_X + 0.05, ty: 1.4, tz: 0, d: lerp(4.8, 3.6, U), yaw: 0.2, el: 0.04 };
    case 'pWide': return { tx: PIER_X - 3.6, ty: 1.9, tz: -0.3, d: lerp(8.4, 7.8, U), yaw: 0.18, el: 0.08 };
    case 'pFollow': case 'pFollow2': { const h = walkHip(PIERW, t, PIER_END); return { tx: h.x + 0.8, ty: 1.3, tz: 0.2, d: sh.key === 'pFollow' ? 4.8 : 4.4, yaw: sh.key === 'pFollow' ? 0.28 : 0.36, el: 0.06 }; }
    case 'pStand': { const h = hipOf(PIERW.plan, PIER_END); return { tx: h.x + 0.45, ty: 1.35, tz: -0.1, d: lerp(5.2, 4.8, U), yaw: 0.24, el: 0.06 }; }
    case 'pFire': { const h = hipOf(PIERW.plan, PIER_END); return { tx: h.x + 0.04, ty: 1.32, tz: 0.25, d: lerp(1.55, 1.45, U), yaw: 0.42, el: 0.03 }; }
    case 'pSmother': { const h = hipOf(PIERW.plan, PIER_END); return { tx: h.x + 0.35, ty: 1.3, tz: 0.1, d: lerp(3.3, 3.1, U), yaw: 0.3, el: 0.05 }; }
    case 'pLight': { const h = hipOf(PIERW.plan, PIER_END); return { tx: h.x + 1.45, ty: 3.0, tz: -1.2, d: lerp(9.2, 8.7, U), yaw: 0.2, el: 0.06 }; }
    case 'pFinal': { const h = hipOf(PIERW.plan, PIER_END); return { tx: h.x + 0.9, ty: 2.15, tz: -0.2, d: lerp(5.8, 6.4, U), yaw: 0.3, el: 0.04 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) {
  return 0.004 + 0.03 * pulseOn(t, EV.tapete, 0.35) + 0.035 * pulseOn(t, EV.dia, 0.5) + 0.035 * pulseOn(t, T.SWITCH + 0.05, 0.45)
    + 0.03 * pulseOn(t, EV.sil[1], 0.3) + 0.045 * pulseOn(t, EV.futuro, 0.5) + 0.02 * Math.max(pulseOn(t, EV.tiempo, 0.3), pulseOn(t, EV.paz, 0.3), pulseOn(t, EV.respeto, 0.35))
    + 0.035 * pulseOn(t, T.WALL + 0.05, 0.4) + 0.012 * win(t, EV.quiere3 - 0.1, EV.limite - 0.1, 0.15) + 0.06 * pulseOn(t, EV.limite, 0.6)
    + 0.03 * pulseOn(t, T.PIER + 0.05, 0.4) + 0.008 * win(t, EV.deja, EV.calientes, 0.2) + 0.045 * pulseOn(t, EV.demas, 0.6) + 0.03 * pulseOn(t, EV.sigueme, 0.4) + 0.03 * pulseOn(t, EV.final, 0.4);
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
const ALL_L = () => [hlBlue, hlRed, hlGold, hlYel, swGreen, swGold, swRed, swBlue, prBlue, prGold, prFire, prLH];
function setLights(t, set, A) {
  heroL.position.copy(A.hip).add(V3(0.5, 0.7, 0.8));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  const g = kin(t);
  moonL.intensity = 0.1; moonL.color.set('#a8c0ff');
  keyL.intensity = 0.3; keyL.color.set('#e8eeff'); keyL.position.set(A.hip.x + 2, 5, A.hip.z + 6);
  heroL.color.set('#ffc860'); heroL.intensity = 0.2 + 2.4 * g;
  for (const L of ALL_L()) L.intensity = 0;
  renderer.toneMappingExposure = 1.3;
  if (set === 'hall' || set === 'meta' || set === 'wall') {
    hlBlue.position.set(A.hip.x + 1.0, 3.0, 2.2); hlBlue.intensity = 6;
    hlRed.position.set(A.hip.x - 1.5, 1.6, -0.8); hlRed.intensity = set === 'hall' ? 2.5 : 1.2;
    const op = set === 'meta' ? doorOpen(t) : set === 'hall' ? 0.3 : 0.2; hlGold.position.set(DOOR_X - 0.9, 1.5, 0.4); hlGold.intensity = 9 * op;
    hlYel.position.set(RING_X, 1.2, CARPET_Z + 1.2); hlYel.intensity = set === 'wall' ? 9 * ringAt(t) + 10 * pulseOn(t, EV.limite, 0.6) : 0;
    hemi.color.set('#22305a'); hemi.groundColor.set('#05060c'); hemi.intensity = 0.5; keyL.intensity = 0.35;
    F('#060a1a', 0.025);
  } else if (set === 'switch') {
    swGreen.position.set(BTN.x, BTN.y + 0.6, 0.6); swGreen.intensity = t < EV.futuro ? 3 + 2 * pulseOn(t, EV.sil[1], 0.4) : 0.8;
    const lit = [0, 1, 2, 3].reduce((s, k) => s + (1 - Math.min(1, signOff(k, t))), 0) / 4; swGold.intensity = 2 + 9 * lit;
    swRed.position.set(LEVER_P.x, 2.2, -0.6); swRed.intensity = t >= EV.futuro - 0.1 ? 4 + 5 * pulseOn(t, EV.futuro, 0.6) + 2 * Math.abs(Math.sin(t * 5)) : 0.6;
    swBlue.intensity = 2 + 2 * (1 - lit);
    hemi.color.set(lit > 0.5 ? '#3a3018' : '#141c34'); hemi.groundColor.set('#040506'); hemi.intensity = 0.3 + 0.25 * lit; keyL.intensity = 0.15 + 0.25 * lit;
    F('#06080e', 0.02); renderer.toneMappingExposure = 1.25 + 0.1 * lit;
  } else if (set === 'pier') {
    prBlue.position.set(A.hip.x - 2, 4, 3); prBlue.intensity = 5;
    const lamps = smooth(prog(t, EV.days7[0], EV.days7[6] + 0.2)); prGold.position.set(A.hip.x, 2.1, -0.4); prGold.intensity = 4 * lamps;
    prFire.position.copy(A.hip).add(V3(0.25, 0.55, 0.35)); prFire.intensity = 10 * (A.fire || 0) * (0.85 + 0.15 * Math.sin(t * 23));
    prLH.intensity = 26 * smooth(prog(t, EV.demas - 0.05, EV.demas + 0.4));
    moonL.intensity = 0.35; hemi.color.set('#1e2c5a'); hemi.groundColor.set('#04060c'); hemi.intensity = 0.55; keyL.intensity = 0.3;
    F('#081232', 0.012);
  }
}
// ------------------------------------------------------------------ partículas: el polvo azul del pasillo, el humo de las siluetas que se disuelven, las chispas de los letreros que se apagan,
// las brasas del fuego del pecho, el vapor al apagarlo, el oro del faro y las estrellas
function particles(t, set, A, J) {
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; }
  RAINL.visible = false; rainGeo.attributes.position.needsUpdate = true;
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  // humo: las siluetas que se disuelven contra la barrera; el vapor del pecho
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i]; let done = false;
    if (set === 'wall' && i < 72) { const k = i % 4, f = fadeOf(k, t), [dx, dz] = CROWD[k], t0 = EV.limite + 0.35 + 0.42 * k, dt = t - t0 - s.a * 0.5;
      if (dt > 0 && dt < 1.6) { const x = RING_X + dx * 1.2 + Math.sign(dx) * (0.3 + 0.5 * dt * s.b) + (s.c - 0.5) * 0.5, y = 0.2 + s.d * 1.5 + dt * 0.7, z = CARPET_Z + dz + (s.e - 0.5) * 0.4; mistPts.set(i, x, y, z, i % 3 ? [0.55, 0.55, 0.62] : [0.4, 0.4, 0.48], 0.4 * (1 - dt / 1.6), 0.5 + dt * 0.7); done = true; } }
    if (set === 'pier' && i < 50 && t >= EV.calientes && t < EV.calientes + 2.0) { const dt = t - EV.calientes - s.a * 0.5; if (dt > 0) { mistPts.set(i, chest.x + (s.b - 0.5) * 0.3 + 0.2 * dt, chest.y + dt * (0.5 + s.c * 0.6), chest.z + (s.d - 0.5) * 0.3, [0.85, 0.88, 0.95], 0.35 * Math.max(0, 1 - dt / 1.5), 0.3 + dt * 0.6); done = true; } }
    if (!done) mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null; const ph = (t * (0.02 + 0.02 * s.e) + s.a) % 1;
    if (set === 'pier' && (A.fire || 0) > 0.05 && i < 90) { const ph2 = (t * (1.1 + 0.7 * s.e) + s.a) % 1; o = [chest.x + (s.b - 0.5) * 0.25 + 0.15 * ph2, chest.y + ph2 * (0.6 + 0.5 * s.c), chest.z + (s.d - 0.5) * 0.2, i % 3 ? [1, 0.55, 0.1] : [1, 0.85, 0.3], A.fire * (1 - ph2), 0.006 + 0.006 * s.e]; }
    else if (set === 'pier') o = [PIER_X - 8 + s.b * 16, 0.2 + ph * 4, -3 + s.c * 5, i % 3 ? [0.5, 0.65, 1] : [1, 0.8, 0.4], 0.12 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    else if (set === 'switch') o = [SWITCH_X - 4 + s.b * 8, 0.3 + ph * 4.2, -1.8 + s.c * 3, [0.8, 0.85, 1], 0.1 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    else o = [A.hip.x - 5 + s.b * 10, 0.3 + ph * 3.8, -2.8 + s.c * 4, i % 4 ? [0.55, 0.7, 1] : [1, 0.9, 0.5], 0.12 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const bursts = [];
  if (set === 'hall' && t >= EV.tapete && t < EV.tapete + 0.8) bursts.push([EV.tapete, V3(HALL_X - 0.4, 0.05, CARPET_Z), 1.0, [0.93, 0.11, 0.09], [1, 0.9, 0]]);
  if (set === 'meta' && t >= EV.dia && t < EV.dia + 0.9) bursts.push([EV.dia, V3(DOOR_X - 0.4, 1.3, 0.0), 1.4, [1, 0.72, 0.01], [0.93, 0.11, 0.09]]);
  if (set === 'switch') {
    if (t >= EV.sil[1] && t < EV.sil[1] + 0.7) bursts.push([EV.sil[1], V3(BTN.x, BTN.y + 0.15, BTN.z), 0.7, [0.16, 1, 0.48], [1, 1, 1]]);
    if (t >= EV.futuro - 0.06 && t < EV.futuro + 1.0) bursts.push([EV.futuro - 0.06, V3(LEVER_P.x, LEVER_P.y, LEVER_P.z + 0.3), 1.6, [1, 0.9, 0], [0.93, 0.11, 0.09]]);
    SIGNS.forEach((S2) => { const q = [EV.futuro, EV.tiempo, EV.paz, EV.respeto][S2.k]; if (t >= q && t < q + 0.9) bursts.push([q, S2.grp.position.clone().add(V3(0, 0, 0.3)), S2.k ? 1.0 : 1.6, [1, 0.72, 0.01], [1, 0.95, 0.6]]); });
  }
  if (set === 'wall' && t >= EV.limite && t < EV.limite + 1.2) bursts.push([EV.limite, V3(RING_X, 0.3, CARPET_Z + 0.4), 2.6, [1, 0.9, 0], [1, 0.72, 0.01]]);
  if (set === 'wall' && t >= EV.real && t < EV.real + 1.0) bursts.push([EV.real, chest.clone(), 1.4, [1, 0.72, 0.01], [0.3, 0.5, 1]]);
  if (set === 'pier') {
    if (t >= EV.demas && t < EV.demas + 1.4) bursts.push([EV.demas, V3(LH_X, 6.4, LH_Z + 0.8), 3.0, [1, 0.72, 0.01], [1, 0.95, 0.5]]);
    if (t >= EV.demas && t < EV.demas + 1.0) bursts.push([EV.demas, chest.clone(), 1.8, [1, 0.72, 0.01], [1, 0.9, 0]]);
    if (t >= EV.sigueme && t < EV.sigueme + 1.0) bursts.push([EV.sigueme, chest.clone(), 2.0, [1, 0.9, 0.0], [0.3, 0.5, 1]]);
    if (t >= EV.final) bursts.push([EV.final, chest.clone(), 2.8, [1, 0.9, 0.0], [0.93, 0.11, 0.09]]);
  }
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.4 + s.c * 1.8;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > 0.01) o = [x, y, zz, i % 3 === 2 ? [1, 1, 1] : i % 2 ? b[3] : b[4], 1.3 * (1 - dt / (0.4 + 0.8 * s.d)), (b[2] < 1 ? 0.004 : 0.008) + 0.012 * s.e];
    } else if (i >= 300 && i < 420 && A.alpha > 0 && !FLAT[set]) {
      const g = kin(t); if (g > 0.02) {
        const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
        o = [chest.x - 0.25 * ph + Math.cos(a2) * (0.1 + 0.3 * ph), chest.y - 0.3 + s.c * 0.7 + ph * 0.4, chest.z + 0.1 + Math.sin(a2) * 0.15, i % 3 ? [1, 0.85, 0.2] : [1, 0.95, 0.4], g * 0.8 * Math.sin(Math.PI * ph), 0.005 + 0.007 * s.d];
      }
    }
    if (!o) goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else goldPts.set(i, ...o);
  }
  goldPts.done();
  for (let i = 0; i < STAR_N; i++) { const s = STS[i]; if (set === 'pier') { const a = s.a * Math.PI - Math.PI / 2, e = 0.12 + s.b * 0.9, R = 200; starPts.set(i, camera.position.x + R * Math.cos(e) * Math.sin(a), camera.position.y + R * Math.sin(e), camera.position.z - R * Math.cos(e) * Math.cos(a), [0.85, 0.9, 1], (0.3 + 0.7 * s.c) * (0.7 + 0.3 * Math.sin(t * 3 + i)), 0.6 + s.d); } else starPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); }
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
// ------------------------------------------------------------------ dibujos 2D (tinta negra, relleno crema, acentos rojo señal / amarillo eléctrico / azul cobalto)
// una mano gris que entra desde un borde (ángulo a, en radianes) hasta el punto (x, y): brazo grueso con tinta, palma y dedos
function greyHand(x, y, a, s = 1, open = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s); INK(9);
  ctx.fillStyle = '#9a98a4'; ctx.beginPath(); ctx.moveTo(-900, -46); ctx.lineTo(-40, -50); ctx.lineTo(-40, 50); ctx.lineTo(-900, 46); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#b4b2bc'; ctx.beginPath(); ctx.ellipse(0, 0, 70, 62, 0, 0, 7); ctx.fill(); ctx.stroke();
  for (let k = 0; k < 4; k++) { const fy = -45 + k * 30, L = 58 + 14 * open - Math.abs(k - 1.5) * 8; ctx.beginPath(); ctx.moveTo(50, fy); ctx.lineTo(50 + L * (0.6 + 0.4 * open), fy - 6 * (k - 1.5) * open); ctx.lineWidth = 30; ctx.strokeStyle = PK.coal; ctx.stroke(); ctx.lineWidth = 18; ctx.strokeStyle = '#b4b2bc'; ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-10, 50); ctx.lineTo(40, 95 * open + 40); ctx.lineWidth = 32; ctx.strokeStyle = PK.coal; ctx.stroke(); ctx.lineWidth = 20; ctx.strokeStyle = '#b4b2bc'; ctx.stroke();
  ctx.restore();
}
// el reloj-pastel de 24 h: [inicio, fin] en grados (0 = arriba, sentido horario)
const SLICES = [[0, 112, 'FAVOR', 'favor', 'si1', -1], [112, 218, 'PLAN QUE ODIAS', 'plan', 'si2', 1], [218, 352, 'QUEJAS 2 HRS', 'horas', 'si3', 0]];
const PIE_C = [540, 905], PIE_R = 300;
function sector(cx, cy, R, a0, a1, fill) { const r0 = (a0 - 90) * Math.PI / 180, r1 = (a1 - 90) * Math.PI / 180; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, r0, r1); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); }
function pieClock(t, fr) {
  const [cx, cy] = PIE_C, R = PIE_R;
  // sombra y plato
  ctx.save(); ctx.fillStyle = 'rgba(8,9,13,0.18)'; ctx.beginPath(); ctx.arc(cx + 16, cy + 20, R + 26, 0, 7); ctx.fill(); ctx.restore();
  INK(10); ctx.fillStyle = '#ebe4d6'; ctx.beginPath(); ctx.arc(cx, cy, R + 24, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
  ctx.save(); ctx.setLineDash([14, 12]); ctx.strokeStyle = 'rgba(8,9,13,0.35)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, R - 4, 0, 7); ctx.stroke(); ctx.restore();
  // lo que queda del día: el pastel crema con las rebanadas aún sin cortar
  const cut = SLICES.map(([, , , w]) => t >= EV[w] - 0.05);
  const gone = SLICES.map(([, , , w, s]) => easeIn(prog(t, EV[s] + 0.05, EV[s] + 0.55)));
  INK(10);
  SLICES.forEach(([a0, a1], k) => { if (!cut[k]) sector(cx, cy, R, a0, a1, k % 2 ? '#f6e7c8' : '#f2dcb4'); });
  // la migaja que queda para TUS METAS
  const crumb = t >= EV.si3 + 0.1; sector(cx, cy, R, 352, 360, PK.blue);
  // marcas de las 24 horas
  ctx.save(); ctx.strokeStyle = 'rgba(8,9,13,0.55)'; ctx.lineWidth = 5; for (let h = 0; h < 24; h++) { const a = (h / 24 * 360 - 90) * Math.PI / 180, r0 = h % 6 ? R + 4 : R - 6; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * (R + 20), cy + Math.sin(a) * (R + 20)); ctx.stroke(); } ctx.restore();
  ['0', '6', '12', '18'].forEach((s, k) => { const a = (k * 90 - 90) * Math.PI / 180; txtC(s, cx + Math.cos(a) * (R + 60), cy + Math.sin(a) * (R + 60), 40, PK.coal, 900, '0px'); });
  // las rebanadas cortadas: salen hacia su mano gris y se van con ella
  SLICES.forEach(([a0, a1, lab, w, s, side], k) => {
    if (!cut[k]) return;
    const u = easeOut(prog(t, EV[w] - 0.05, EV[w] + 0.3)), g = gone[k], mid = ((a0 + a1) / 2 - 90) * Math.PI / 180;
    const dir = [Math.cos(mid), Math.sin(mid)];
    const ox = Math.cos(mid) * 60 * u + dir[0] * 900 * g, oy = Math.sin(mid) * 60 * u + dir[1] * 900 * g;
    ctx.save(); ctx.translate(ox, oy); INK(10); sector(cx, cy, R, a0, a1, PK.red);
    ctx.save(); ctx.translate(cx + Math.cos(mid) * R * 0.58, cy + Math.sin(mid) * R * 0.58); ctx.rotate(side ? 0 : -0.05); ctx.font = `900 ${lab.length > 8 ? 40 : 54}px ${SANS}`; ctx.letterSpacing = '0px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.cream; const ws = lab.split(' '); if (ws.length > 2) { ctx.fillText(ws.slice(0, 2).join(' '), 0, -22); ctx.fillText(ws[2], 0, 24); } else ctx.fillText(lab, 0, 0); ctx.restore();
    if (t >= EV[s] - 0.05) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV[s] - 0.05, EV[s] + 0.08))); stampMark(cx + Math.cos(mid) * R * 0.75, cy + Math.sin(mid) * R * 0.75 + 70, 0.95 * e, -0.12, 1, 'SÍ', PK.coal, true); }
    ctx.restore();
    // la mano gris que la recibe
    const hx = cx + Math.cos(mid) * (R + 150) + dir[0] * 900 * g, hy = cy + Math.sin(mid) * (R + 150) + dir[1] * 900 * g, ha = Math.atan2(-dir[1], -dir[0]);
    const reach = easeOut(prog(t, EV[w] - 0.35, EV[w] + 0.05));
    if (reach > 0) greyHand(hx - Math.cos(ha) * 500 * (1 - reach), hy - Math.sin(ha) * 500 * (1 - reach), ha, 1.0, 1 - 0.6 * smooth(prog(t, EV[s] - 0.1, EV[s] + 0.1)));
  });
  // la aguja del reloj que corre
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(((t - T.PIE) * 34) * Math.PI / 180); INK(8); ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.moveTo(-10, 20); ctx.lineTo(0, -R + 30); ctx.lineTo(10, 20); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.fillStyle = PK.red; ctx.beginPath(); ctx.arc(cx, cy, 18, 0, 7); ctx.fill(); INK(6); ctx.stroke();
  if (crumb) { const e = 1 + 0.6 * (1 - easeOut(prog(t, EV.si3 + 0.1, EV.si3 + 0.25))); ctx.save(); ctx.translate(540, 1330); ctx.scale(e, e); ctx.rotate(-0.02); ctx.fillStyle = PK.blue; ctx.fillRect(-380, -62, 760, 124); ctx.strokeStyle = PK.coal; ctx.lineWidth = 7; ctx.strokeRect(-380, -62, 760, 124); txtC('[ TUS METAS ]  0 %', 0, 4, 64, PK.cream, 900, '0px'); ctx.restore();
    const q = S2pt(cx + Math.cos((356 - 90) * Math.PI / 180) * R * 0.85, cy + Math.sin((356 - 90) * Math.PI / 180) * R * 0.85); ctx.save(); ctx.strokeStyle = PK.blue; ctx.lineWidth = 6; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(540, 1265); ctx.stroke(); ctx.restore(); }
}
const S2pt = (x, y) => [x, y];
// una careta gris sonriente (la gente que solo te quiere cuando dices que sí)
function mask(x, y, s, crossed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); INK(8); ctx.fillStyle = '#b4b2bc'; ctx.beginPath(); ctx.arc(0, 0, 70, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PK.coal; ctx.fillRect(-28, -22, 12, 18); ctx.fillRect(16, -22, 12, 18); ctx.beginPath(); ctx.arc(0, 8, 34, 0.2, Math.PI - 0.2); ctx.lineWidth = 8; ctx.stroke();
  if (crossed > 0) { strike(-80, -80, 80, 80, crossed, PK.coal, 18); strike(80, -80, -80, 80, crossed, PK.coal, 18); }
  ctx.restore();
}
// una tarjeta de excusa en serif (crema, tinta negra) que se tacha en rojo
function excuseCard(x, y, w, txt, rot, t, t0, tx) {
  if (t < t0) return; const e = 1 + 0.5 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(8,9,13,0.3)'; ctx.fillRect(-w / 2 + 10, -52 + 12, w, 104); ctx.fillStyle = PK.cream; ctx.fillRect(-w / 2, -52, w, 104); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-w / 2, -52, w, 104);
  ctx.font = `italic 700 54px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.coal; const s = Math.min(1, (w - 40) / ctx.measureText(txt).width); ctx.save(); ctx.scale(s, s); ctx.fillText(txt, 0, 4); ctx.restore();
  if (t >= tx) strike(-w / 2 + 10, 0, w / 2 - 10, -6, easeOut(prog(t, tx, tx + 0.14)), PK.red, 16);
  ctx.restore();
}
function poster(t, set, fr) {
  const pk = (q, tau) => pulse(t, q, tau);
  const shk = set === 'pie' ? 2 + 14 * pk(T.PIE + 0.05, 0.3) + 12 * Math.max(pk(EV.favor, 0.25), pk(EV.plan, 0.25), pk(EV.horas, 0.25)) + 14 * Math.max(pk(EV.si1, 0.25), pk(EV.si2, 0.25), pk(EV.si3, 0.3))
    : set === 'flip1' ? 4 + 44 * pk(T.FLIP1, 0.5) + 18 * pk(EV.mundo2, 0.3) + 20 * pk(EV.caerle, 0.3) + 30 * pk(EV.todos, 0.4)
    : 3 + 26 * pk(T.FLIP2, 0.3) + 50 * pk(EV.no_puedo, 0.5) + 40 * pk(EV.punto, 0.45) + 16 * pk(EV.cinco + 0.25, 0.3) + 14 * pk(EV.perdon, 0.3) + 14 * pk(EV.prioridades, 0.3);
  ctx.save(); ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'pie') {
    // MÍRATE REGALANDO TU VIDA EN PEDACITOS: el reloj-pastel de 24 h cortado en rebanadas para las manos grises; la migaja azul para TUS METAS
    fullBg(PK.cream); halftone(880, 1580, 540, '8,9,13', 0.06); halftone(160, 260, 360, '236,29,22', 0.05);
    const f = flipIn(t, T.PIE); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    BIG('MÍRATE,', TEXT_X, 285, 120, PK.coal, PK.red, T.PIE + 0.02, t, -0.03, 820);
    BIG('REGALANDO TU VIDA', TEXT_X, 395, 84, PK.coal, null, EV.regalando - 0.05, t, -0.02, 820);
    if (t >= EV.pedacitos - 0.05) { ctx.save(); ctx.translate(TEXT_X, 492); ctx.rotate(0.02); ctx.fillStyle = PK.red; ctx.fillRect(-310, -50, 620, 100); ctx.restore(); BIG('EN PEDACITOS', TEXT_X, 494, 76, PK.cream, null, EV.pedacitos - 0.05, t, 0.02, 580); }
    pieClock(t, fr);
    ctx.restore(); RESERVED.push([90, 190, 990, 1410]);
  } else if (set === 'flip1') {
    // Póster Flip #1 rojo señal: ¡NO VINISTE A ESTE MUNDO A CAERLE BIEN A TODOS! — las caretas grises sonrientes, tachadas
    fullBg(PK.red); halftone(860, 1500, 600, '8,9,13', 0.22);
    ctx.save(); ctx.globalAlpha = 0.09; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('SÍ · SÍ · SÍ · SÍ · SÍ · SÍ ·', ((q * 280 + t * 90) % 560) - 280, q * 125, 86, PK.coal); ctx.restore();
    const f = flipIn(t, T.FLIP1); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    BIG('¡NO VINISTE A', TEXT_X, 300, 116, PK.cream, PK.coal, T.FLIP1 + 0.02, t, -0.03, 820);
    BIG('ESTE MUNDO A', TEXT_X, 430, 100, PK.cream, PK.coal, EV.mundo2 - 0.05, t, -0.02, 820);
    if (t >= EV.caerle - 0.05) { ctx.save(); ctx.translate(TEXT_X, 600); ctx.rotate(0.02); ctx.fillStyle = PK.coal; ctx.fillRect(-405, -92, 810, 184); ctx.restore(); BIG('CAERLE BIEN', TEXT_X, 604, 150, PK.cream, null, EV.caerle - 0.05, t, 0.02, 760); }
    BIG('A TODOS!', TEXT_X, 810, 190, PK.yellow, PK.coal, EV.todos - 0.05, t, -0.04, 820);
    const xu = easeOut(prog(t, EV.todos + 0.1, EV.todos + 0.35));
    [0, 1, 2, 3, 4].forEach((k) => { const x = 200 + k * 155, y = 1110 + (k % 2) * 40, a = prog(t, T.FLIP1 + 0.25 + 0.12 * k, T.FLIP1 + 0.3 + 0.12 * k); if (a > 0) mask(x, y, 0.9 + 0.1 * (k % 2), xu); });
    if (t >= EV.todos + 0.3) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.todos + 0.3, EV.todos + 0.45))); stampMark(TEXT_X, 1290, 1.0 * e, -0.06, 1, 'NO ERES SU TAPETE', PK.coal, true); }
    ctx.restore(); RESERVED.push([90, 190, 990, 1400]);
  } else if (set === 'flip2') {
    // Póster Flip #2 amarillo eléctrico y negro: «NO PUEDO.» monumental con el punto rojo brutal; cinco excusas tachadas; PERDÓN tachado; PRIORIDADES ✓
    fullBg(PK.yellow); halftone(200, 1600, 560, '8,9,13', 0.1);
    ctx.save(); ctx.globalAlpha = 0.07; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('NO PUEDO. · NO PUEDO. ·', ((q * 280 + t * 60) % 560) - 280, q * 125, 86, PK.coal); ctx.restore();
    const f = flipIn(t, T.FLIP2); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    ctx.save(); ctx.translate(TEXT_X, 255); ctx.rotate(-0.015); ctx.fillStyle = PK.coal; ctx.fillRect(-370, -40, 740, 80); txtC('LA FRASE MÁS PODEROSA', 0, 3, 48, PK.yellow, 900, '1px'); ctx.restore();
    if (t >= EV.no_puedo - 0.03) {
      const e = 1 + 1.2 * (1 - easeOut(prog(t, EV.no_puedo - 0.03, EV.no_puedo + 0.12)));
      ctx.save(); ctx.translate(TEXT_X - 5, 470); ctx.scale(e, e); ctx.rotate(-0.03); ctx.font = `900 236px ${SANS}`; ctx.letterSpacing = '-10px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const s = Math.min(1, 600 / ctx.measureText('NO PUEDO').width); ctx.scale(s, s); ctx.fillStyle = 'rgba(8,9,13,0.25)'; ctx.fillText('NO PUEDO', 14, 14); ctx.fillStyle = PK.coal; ctx.fillText('NO PUEDO', 0, 0); ctx.letterSpacing = '0px'; ctx.restore();
      txtC('«', 165, 372, 96, PK.coal, 900, '0px');
    }
    if (t >= EV.punto - 0.04) { const u = prog(t, EV.punto - 0.04, EV.punto + 0.1), e = 1 + 2.2 * (1 - easeOut(u)); ctx.save(); ctx.translate(862, 520); ctx.scale(e, e); ctx.fillStyle = 'rgba(8,9,13,0.3)'; ctx.beginPath(); ctx.arc(8, 8, 52, 0, 7); ctx.fill(); ctx.fillStyle = PK.red; ctx.beginPath(); ctx.arc(0, 0, 52, 0, 7); ctx.fill(); ctx.restore(); txtC('»', 900, 372, 96, PK.coal, 900, '0px');
      ctx.save(); ctx.translate(TEXT_X, 655); ctx.rotate(0.02); ctx.fillStyle = PK.red; ctx.fillRect(-170, -46, 340, 92); txtC('PUNTO.', 0, 4, 70, PK.cream, 900, '0px'); ctx.restore(); }
    const EXC = ['«es que tengo cita…»', '«me duele la cabeza…»', '«mi tía se casa…»', '«se me cayó el wifi…»', '«mejor otro día…»'];
    EXC.forEach((s, k) => excuseCard(TEXT_X + (k % 2 ? 70 : -70), 790 + k * 92, 600, s, (k % 2 ? 0.025 : -0.03), t, EV.inventar - 0.05 + 0.1 * k, EV.excusas + 0.05 + 0.08 * k));
    if (t >= EV.excusas + 0.4) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.excusas + 0.4, EV.excusas + 0.55))); stampMark(TEXT_X + 170, 975, 0.95 * e, -0.1, 1, '0 EXCUSAS', PK.red, true); }
    if (t >= EV.pedir - 0.05) { ruleCard(TEXT_X - 190, 1330, 380, 'PERDÓN', false, t, EV.pedir - 0.05, 64); if (t >= EV.perdon + 0.1) { const u = easeOut(prog(t, EV.perdon + 0.1, EV.perdon + 0.3)); strike(TEXT_X - 370, 1290, TEXT_X - 10, 1370, u, PK.coal, 22); } }
    if (t >= EV.prioridades - 0.05) { const e = 1 + 0.6 * (1 - easeOut(prog(t, EV.prioridades - 0.05, EV.prioridades + 0.1))); ctx.save(); ctx.translate(TEXT_X + 200, 1330); ctx.scale(e, e); ctx.rotate(-0.02); ctx.fillStyle = PK.blue; ctx.fillRect(-200, -70, 400, 140); ctx.strokeStyle = PK.coal; ctx.lineWidth = 7; ctx.strokeRect(-200, -70, 400, 140); txtC('PRIORIDADES ✓', 0, 4, 46, PK.cream, 900, '0px'); ctx.restore(); }
    ctx.restore(); RESERVED.push([90, 190, 990, 1420]);
  }
  ctx.restore();
}
function ruleCard(x, y, w, txt, ok, t, t0, size = 64) {
  if (t < t0) return; const e = 1 + 0.6 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(ok ? -0.02 : 0.015);
  ctx.fillStyle = 'rgba(8,9,13,0.3)'; ctx.fillRect(-w / 2 + 10, -70 + 12, w, 140);
  ctx.fillStyle = ok ? PK.blue : PK.red; ctx.fillRect(-w / 2, -70, w, 140); ctx.strokeStyle = PK.coal; ctx.lineWidth = 7; ctx.strokeRect(-w / 2, -70, w, 140);
  ctx.font = `900 ${size}px ${SANS}`; ctx.letterSpacing = '-1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.cream; const s = Math.min(1, (w - 40) / ctx.measureText(txt).width); ctx.scale(s, s); ctx.fillText(txt, 0, 6); ctx.letterSpacing = '0px';
  ctx.restore();
}

// ------------------------------------------------------------------ rótulos sobre el 3D: TAPETE FAVORITO, 00:00 · CERRADO, SÍ A ELLOS = NO A TI, las peticiones sobre las siluetas, LÍMITE, REAL ✓,
// TIEMPO ✓ / RESPETO ✓ y QUEMÁNDOTE
function tagAt(p, txt, bg, fg, t0, t, dy = -120, rot = 0.03, avoid = [], size = 60) {
  if (t < t0 || p[2] >= 1 || p[0] < -40 || p[0] > 1120) return null; const e = 1 + 0.6 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.font = `900 ${size}px ${SANS}`; const w = ctx.measureText(txt).width + size * 0.9; const x = clamp(p[0], 130 + w / 2, 950 - w / 2); let y = clamp(p[1] + dy, 240, 1500);
  for (let k = 0; k < 6 && avoid.some(a => x - w / 2 < a[2] && x + w / 2 > a[0] && y - size < a[3] && y + size > a[1]); k++) y -= size * 2;
  ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(rot); ctx.fillStyle = bg; ctx.fillRect(-w / 2, -size * 0.8, w, size * 1.6); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-w / 2, -size * 0.8, w, size * 1.6); txtC(txt, 0, size * 0.07, size, fg, 900, '0px'); ctx.restore();
  return [x - w / 2, y - size, x + w / 2, y + size];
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
  if (set === 'hall' && t >= EV.tapete - 0.05) { const e = 1 + 1.0 * (1 - easeOut(prog(t, EV.tapete - 0.05, EV.tapete + 0.1))); stampMark(TEXT_X, 330, 1.15 * e, -0.06, 1, 'TAPETE FAVORITO', PK.red, true); R.push([110, 240, 970, 420]); }
  if (set === 'meta' && t >= EV.dia - 0.03) { const e = 1 + 1.0 * (1 - easeOut(prog(t, EV.dia - 0.03, EV.dia + 0.1))); stampMark(TEXT_X, 330, 1.1 * e, -0.05, 1, '00:00 · CERRADO', PK.red, true); R.push([110, 240, 970, 420]); }
  if (set === 'switch' && t >= EV.respeto_e + 0.05) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.respeto_e + 0.05, EV.respeto_e + 0.2))); stampMark(TEXT_X, 330, 1.0 * e, -0.05, 1, 'SÍ A ELLOS = NO A TI', PK.red, true); R.push([110, 250, 970, 410]); }
  if (set === 'wall') {
    if (t >= EV.limite - 0.05 && t < EV.real - 0.1) { const e = 1 + 1.0 * (1 - easeOut(prog(t, EV.limite - 0.05, EV.limite + 0.1))); ctx.save(); ctx.translate(TEXT_X, 330); ctx.scale(1.15 * e, 1.15 * e); ctx.rotate(-0.05); ctx.font = `900 58px ${SANS}`; const w = ctx.measureText('LÍMITE').width + 64; ctx.fillStyle = PK.yellow; rrect(ctx, -w / 2, -50, w, 100, 8); ctx.fill(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.stroke(); txtC('LÍMITE', 0, 4, 58, PK.coal, 900, '0px'); ctx.restore(); R.push([200, 250, 880, 410]); }
    // las peticiones sobre las cabezas de los que piden; REAL ✓ sobre las dos siluetas cálidas
    for (const m of MOCK_J) {
      const [, , , real, lab] = CROWD[m.i], h = S(m.J.world([m.J.head[0], m.J.head[1] - m.J.hr]));
      if (!real && lab && t >= T.WALL + 0.9 + 0.2 * m.i && m.alpha > 0.5) { ctx.save(); ctx.globalAlpha = m.alpha; const r = tagAt(h, lab, PK.cream, PK.coal, T.WALL + 0.9 + 0.2 * m.i, t, -70, (m.i % 2 ? 0.04 : -0.04), [...R, ...HEADS], 40); ctx.restore(); if (r) R.push(r); }
      if (real && t >= EV.real - 0.05) { const r = tagAt(h, 'REAL ✓', PK.blue, PK.cream, EV.real - 0.05, t, -80, 0.03, [...R, ...HEADS], 44); if (r) R.push(r); }
    }
    if (t >= EV.usaba - 0.05) { const r = topTag('SOLO TE USABAN', PK.cream, PK.red, 330, EV.usaba - 0.05, t, -0.02, false); if (r) R.push(r); }
  }
  if (set === 'pier') {
    if (t >= EV.siete - 0.05 && t < EV.deja - 0.2) { const n = EV.days7.filter((q) => t >= q - 0.03).length; const r = topTag(`${n} / 7 DÍAS DICIENDO «NO»`, PK.coal, PK.yellow, 300, EV.siete - 0.05, t, -0.02); if (r) R.push(r); }
    [['TIEMPO ✓', EV.tiempo2], ['RESPETO ✓', EV.respeto2]].forEach(([s, q], k) => { if (t >= q - 0.05 && t < EV.deja - 0.2) { const r = topTag(s, k ? PK.gold : PK.blue, k ? PK.coal : PK.cream, 430 + k * 125, q - 0.05, t, k ? 0.02 : -0.015); if (r) R.push(r); } });
    if (t >= EV.quemarte - 0.05 && t < EV.calientes + 0.1) { const e = 1 + 1.0 * (1 - easeOut(prog(t, EV.quemarte - 0.05, EV.quemarte + 0.1))); stampMark(TEXT_X, 330, 1.05 * e, -0.05, 1, 'TE ESTÁS QUEMANDO', PK.red, true); R.push([110, 250, 970, 410]); }
  }
  return R.length ? R.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]) : null;
}
const FINAL_TITLE_T = () => EV.guarda - 0.1;
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { pie: 'cream', flip1: 'red', flip2: 'yel' };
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
  if (set === 'flip1' || set === 'flip2') return null;
  const idx = SUBS.findIndex((s) => t >= s.t0 && t < s.t1); if (idx < 0) return null;
  const b = SUBS[idx];
  if (set === 'pie' && /MÍRATE|REGALANDO|TU VIDA|PEDACITOS/.test(b.text || '')) return null;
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
// ------------------------------------------------------------------ el cierre: «NO PUEDO.» PUNTO. (crema) / RECUPERA TU RESPETO HOY (amarillo sobre barra roja)
function finalTitle(t, fr) {
  const t0 = FINAL_TITLE_T(); if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 300); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 124px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s1 = Math.min(1, 800 / ctx.measureText('«NO PUEDO.»').width); ctx.save(); ctx.scale(s1, s1);
  ctx.fillStyle = 'rgba(8,9,13,0.85)'; ctx.fillText('«NO PUEDO.»', 7, 7); ctx.fillStyle = PK.cream; ctx.fillText('«NO PUEDO.»', 0, 0); ctx.restore();
  ctx.font = `900 92px ${SANS}`; ctx.letterSpacing = '0px'; ctx.fillStyle = 'rgba(8,9,13,0.85)'; ctx.fillText('PUNTO.', 5, 115); ctx.fillStyle = PK.cream; ctx.fillText('PUNTO.', 0, 110);
  ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 610); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.red; ctx.fillRect(-415, -120, 830, 240); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.strokeRect(-415, -120, 830, 240);
  ctx.font = `900 100px ${SANS}`; ctx.letterSpacing = '-3px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 780 / ctx.measureText('RECUPERA TU').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.yellow; ctx.fillText('RECUPERA TU', 0, -50); ctx.fillText('RESPETO HOY', 0, 58);
  ctx.letterSpacing = '0px'; ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false, LAST_J = null;
const GRADE = { hall: '#f2f5ff', meta: '#f6f4ff', switch: '#f4f6ff', wall: '#fbf9ee', pier: '#f4f6ff' };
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
  if (set === 'meta') { const p = S(V3(DOOR_X - 0.2, 1.4, -0.3)); if (p[2] < 1) hl.push([p[0], p[1], 520, '255,183,3', 0.06 + 0.3 * doorOpen(t)]); }
  if (set === 'hall') { const p = S(V3(DOOR_X - 0.2, 1.4, -0.3)); if (p[2] < 1) hl.push([p[0], p[1], 300, '255,183,3', 0.1]); }
  if (set === 'switch') { const p = S(V3(BTN.x, BTN.y + 0.1, BTN.z)); if (p[2] < 1) hl.push([p[0], p[1], 220, '42,255,122', (t < EV.futuro ? 0.12 : 0.04) + 0.35 * pulse(t, EV.sil[1], 0.4)]);
    SIGNS.forEach((S2) => { const q = S(S2.grp.position); if (q[2] < 1 && signOff(S2.k, t) < 1) hl.push([q[0], q[1], S2.k ? 240 : 420, '255,183,3', 0.12]); }); }
  if (set === 'wall') { const p = S(V3(RING_X, 0.9, CARPET_Z)); if (p[2] < 1 && ringAt(t) > 0) hl.push([p[0], p[1], 520, '255,230,0', 0.1 * ringAt(t) + 0.4 * pulse(t, EV.limite, 0.6)]); }
  if (set === 'pier') { const p = S(V3(LH_X, 6.6, LH_Z)); if (p[2] < 1) hl.push([p[0], p[1], 560, '255,183,3', 0.5 * smooth(prog(t, EV.demas - 0.05, EV.demas + 0.4)) + 0.3 * pulse(t, EV.demas, 0.7)]);
    if (J && (A.fire || 0) > 0.02) { const c = S(J.world([(J.neck[0] + J.hip[0]) / 2, lerp(J.neck[1], J.hip[1], 0.35)])); hl.push([c[0], c[1], 300, '255,120,30', 0.35 * A.fire]); } }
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
  for (const [tt, c] of [[EV.tapete, '236,29,22'], [T.PIE, '245,240,232'], [EV.dia, '236,29,22'], [T.SWITCH, '255,255,255'], [EV.futuro - 0.06, '236,29,22'], [T.FLIP1, '255,255,255'], [T.WALL, '30,91,255'], [EV.limite, '255,230,0'], [T.FLIP2, '8,9,13'], [EV.punto, '236,29,22'], [T.PIER, '30,91,255'], [EV.demas, '255,183,3'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr, LAST_J); if (o) RESERVED.push(o); }
  if (set === 'pier' && t >= FINAL_TITLE_T() - 0.05) RESERVED.push([90, 190, 990, 760]);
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
