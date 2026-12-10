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

// ------------------------------------------------------------------ paleta T7 E06 (negro carbón, rojo alarma, amarillo eléctrico, papel crema + oro kintsugi)
// claves de color del póster: mag = rojo alarma, cyan = oro kintsugi (texto de acento), fire = amarillo eléctrico
const PK = { coal: '#08090C', mag: '#EC1D16', fire: '#FFE600', cyan: '#FFB703', violet: '#FFB703', cream: '#F5F0E8', gold: '#FFB703', yellow: '#FFE600', red: '#EC1D16', green: '#2AFF7A', orange: '#FF8A20', blue: '#1E5BFF', lime: '#FFE600', turq: '#FFB703', magenta: '#EC1D16', white: '#FFFFFF' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const BED_X = 0, INT_X = 60, RAIN_X = 120, HANG_X = 180;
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


// T7 E06: el dormitorio de la sirena y el calendario, la sala de interrogatorio, la calle bajo la lluvia y el hangar de la turbina dorada
// ---- el dormitorio a oscuras: la cama, la sirena roja giratoria, el calendario de pared que arranca hojas, la ventana con la ciudad
const softBox = (grp, mat, x0, x1, y0, y1, z0, z1, r = 0.06) => { const m = box(grp, mat, x0, x1, y0, y1, z0, z1); m.geometry.dispose(); m.geometry = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, 4, 2, 4); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { const dx = Math.abs(p.getX(i)) / ((x1 - x0) / 2), dz = Math.abs(p.getZ(i)) / ((z1 - z0) / 2); p.setY(i, y - r * (dx * dx + dz * dz) * 0.5); } } m.geometry.computeVertexNormals(); return m; };
const BED_G = new THREE.Group(); scene.add(BED_G);
const MATT = 0.56, B_WALL = -2.4;
const PILLOW = { x0: BED_X - 1.18, x1: BED_X - 0.74 };
const CAL = { x: BED_X + 0.05, y: 2.15, z: B_WALL + 0.05, w: 1.05, h: 1.25 };
let SIREN = null, CAL_PAGES = null;
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 10), stdM('#ffffff', { map: tiled(T_WOOD, 7, 4), color: col('#3a2a30'), roughness: 0.5 })); floor.rotation.x = -Math.PI / 2; floor.position.set(BED_X, 0, -1); BED_G.add(floor);
  const wallM = stdM('#ffffff', { map: tiled(T_WALL, 6, 2), color: col('#261a26') });
  const WX0 = BED_X + 1.5, WX1 = BED_X + 3.3, WY0 = 1.0, WY1 = 2.6;
  box(BED_G, wallM, BED_X - 6, WX0, 0, 3.6, B_WALL - 0.2, B_WALL); box(BED_G, wallM, WX1, BED_X + 8, 0, 3.6, B_WALL - 0.2, B_WALL);
  box(BED_G, wallM, WX0, WX1, 0, WY0, B_WALL - 0.2, B_WALL); box(BED_G, wallM, WX0, WX1, WY1, 3.6, B_WALL - 0.2, B_WALL);
  box(BED_G, wallM, BED_X - 3.4, BED_X - 3.2, 0, 3.6, B_WALL, 1.6);
  box(BED_G, stdM('#0a0610'), BED_X - 6, BED_X + 8, 3.6, 3.7, B_WALL - 0.2, 2);
  box(BED_G, stdM('#160e16', { roughness: 0.6 }), BED_X - 3.2, BED_X + 8, 0, 0.12, B_WALL, B_WALL + 0.03);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), basic(col('#ffffff'), { map: flatTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#05050f'); gr.addColorStop(1, '#2a0a12'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = mulberry32(8); for (let k = 0; k < 80; k++) { g.fillStyle = `rgba(255,255,255,${r() * 0.7})`; g.fillRect(r() * w, r() * h * 0.6, 2, 2); } for (let k = 0; k < 20; k++) { const x = k * w / 20, hh = h * (0.15 + r() * 0.3); g.fillStyle = '#0a0812'; g.fillRect(x, h - hh, w / 20 - 3, hh); for (let j = 0; j < 12; j++) if (r() < 0.35) { g.fillStyle = r() < 0.5 ? '#ffb040' : '#ff5040'; g.fillRect(x + 3 + r() * (w / 20 - 10), h - hh + 5 + r() * (hh - 8), 4, 5); } } }, 512, 320) })); sky.position.set(BED_X + 2.4, 2.0, B_WALL - 3.2); BED_G.add(sky);
  glowSprite(BED_G, BED_X + 3.0, 2.35, B_WALL - 2.6, 0.55, '#e8f0ff', 0.9);
  const fr = stdM('#0c0a14', { roughness: 0.5 });
  for (const x of [WX0, (WX0 + WX1) / 2, WX1]) box(BED_G, fr, x - 0.04, x + 0.04, WY0, WY1, B_WALL - 0.15, B_WALL + 0.03);
  for (const y of [WY0, WY1]) box(BED_G, fr, WX0, WX1, y - 0.04, y + 0.04, B_WALL - 0.15, B_WALL + 0.06);
  const cur = stdM('#4a1018', { roughness: 0.95 }); for (let k = 0; k < 6; k++) box(BED_G, cur, WX0 - 0.35 + k * 0.08, WX0 - 0.29 + k * 0.08, 0.3, 2.9, B_WALL + 0.1 + (k % 2) * 0.05, B_WALL + 0.16 + (k % 2) * 0.05);
  // la cama deshecha
  const bedW = stdM('#2a1820', { roughness: 0.6 });
  box(BED_G, bedW, BED_X - 1.3, BED_X + 0.95, 0.06, 0.34, -1.75, -0.2);
  softBox(BED_G, stdM('#e0d8dc', { roughness: 0.9 }), BED_X - 1.26, BED_X + 0.92, 0.34, 0.5, -1.72, -0.23, 0.02);
  softBox(BED_G, stdM('#7a141c', { roughness: 0.95 }), BED_X - 0.62, BED_X + 0.95, 0.42, MATT, -1.76, -0.18, 0.05);
  box(BED_G, stdM('#4a0a10', { roughness: 0.95 }), BED_X - 0.66, BED_X - 0.58, 0.42, MATT + 0.02, -1.76, -0.18);
  box(BED_G, stdM('#2a1420', { roughness: 0.8 }), BED_X - 1.42, BED_X - 1.3, 0, 1.25, -1.8, -0.15);
  for (let k = 0; k < 4; k++) softBox(BED_G, stdM('#3a1a22', { roughness: 0.9 }), BED_X - 1.3, BED_X - 1.22, 0.55 + k * 0.17, 0.7 + k * 0.17, -1.75, -0.2, 0.01);
  softBox(BED_G, stdM('#f0e8ee', { roughness: 0.95 }), PILLOW.x0, PILLOW.x1, MATT - 0.06, MATT + 0.13, -1.5, -0.4, 0.06);
  // la mesita con el reloj y la caja de pañuelos del drama; ropa tirada, pantuflas, latas
  box(BED_G, darkWood, BED_X - 2.2, BED_X - 1.55, 0, 0.58, -1.45, -0.85);
  plane(BED_G, labelTex([{ t: '03:17', size: 120, y: 92, c: '#ff3a2a', shadow: '#EC1D16', blur: 24 }], 420, 140, { bg: '#050505' }), 0.33, 0.11, BED_X - 1.875, 0.67, -1.015);
  box(BED_G, stdM('#08080C', { metalness: 0.5, roughness: 0.3 }), BED_X - 2.05, BED_X - 1.7, 0.58, 0.76, -1.2, -1.02);
  box(BED_G, stdM('#F5F0E8', { roughness: 0.9 }), BED_X - 2.12, BED_X - 1.88, 0.58, 0.72, -1.4, -1.22);
  for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), stdM('#F5F0E8', { roughness: 1 })); m.position.set(BED_X - 2.0 + 0.12 * Math.sin(k * 3), 0.03, -0.6 + 0.15 * k); m.scale.y = 0.6; BED_G.add(m); }
  for (const [x, z, c] of [[BED_X + 1.4, 0.3, '#EC1D16'], [BED_X + 1.7, 0.1, '#F5F0E8'], [BED_X + 1.25, -0.05, '#3a1a2a']]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.3), stdM(c, { roughness: 1 })); m.position.set(x, 0.03, z); m.rotation.y = x * 3.1; BED_G.add(m); }
  for (const dx of [-0.12, 0.12]) box(BED_G, stdM('#FFE600', { roughness: 1 }), BED_X + 0.6 + dx - 0.05, BED_X + 0.6 + dx + 0.05, 0, 0.05, 0.25, 0.5);
  for (const [x, z] of [[BED_X + 2.0, 0.55], [BED_X + 2.25, 0.4]]) { const m = cyl(BED_G, stdM('#c8c8d0', { metalness: 0.8, roughness: 0.3 }), x, 0, 0.12, z, 0.033, 0.033, 12); }
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), stdM('#3a1018', { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.scale.set(1.5, 1, 1); rug.position.set(BED_X + 2.2, 0.004, 0.1); BED_G.add(rug);
  for (let s = 0; s < 3; s++) { box(BED_G, darkWood, BED_X - 3.1, BED_X - 2.3, 0.6 + s * 0.55, 0.63 + s * 0.55, B_WALL, B_WALL + 0.32); for (let k = 0; k < 6; k++) box(BED_G, stdM(['#EC1D16', '#FFE600', '#F5F0E8', '#FFB703', '#3a1a2a'][(k + s) % 5]), BED_X - 3.05 + k * 0.12, BED_X - 2.96 + k * 0.12, 0.63 + s * 0.55, 0.85 + s * 0.55 - (k % 3) * 0.03, B_WALL + 0.04, B_WALL + 0.28); }
  // escritorio con la laptop cerrada, la guitarra apoyada y el póster «ESPERANDO LA MUSA»
  box(BED_G, darkWood, BED_X + 3.5, BED_X + 4.9, 0.74, 0.78, -2.35, -1.75); for (const x of [3.55, 4.85]) box(BED_G, metalM, BED_X + x - 0.025, BED_X + x + 0.025, 0, 0.74, -2.3, -1.8);
  box(BED_G, stdM('#2a2a34', { metalness: 0.6 }), BED_X + 3.8, BED_X + 4.3, 0.78, 0.8, -2.2, -1.9);
  { const g = new THREE.Group(); g.position.set(BED_X + 1.15, 0, B_WALL + 0.25); g.rotation.z = 0.12; BED_G.add(g); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.1, 20), stdM('#8a3a14', { roughness: 0.5 })); body.rotation.x = Math.PI / 2; body.position.y = 0.32; g.add(body); box(g, stdM('#2a1408'), -0.03, 0.03, 0.5, 1.25, -0.03, 0.03); }
  plane(BED_G, labelTex([{ t: 'ESPERANDO', size: 70, y: 110, c: '#F5F0E8' }, { t: 'LA MUSA', size: 96, y: 210, c: '#FFE600' }, { t: '— desde 2019 —', size: 40, y: 290, c: '#c8b8c0' }], 512, 360, { bg: '#2a0a12' }), 0.95, 0.67, BED_X - 2.05, 2.55, B_WALL + 0.03, 0, false);
  // la sirena de ambulancia en la repisa: domo rojo con el haz giratorio
  {
    const g = new THREE.Group(); g.position.set(BED_X - 2.7, 2.31, B_WALL + 0.17); BED_G.add(g);
    cyl(g, stdM('#1a1a22', { metalness: 0.6 }), 0, 0, 0.08, 0, 0.13, 0.15, 18);
    const domeM = new THREE.MeshBasicMaterial({ color: col('#ff2a20'), transparent: true, opacity: 0.9, toneMapped: false });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.12, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeM); dome.position.y = 0.08; g.add(dome);
    const beamPiv = new THREE.Group(); beamPiv.position.y = 0.14; g.add(beamPiv);
    const beamM = new THREE.MeshBasicMaterial({ map: SOFT, color: col('#ff2a20'), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4.0, 24, 1, true), beamM); beam.rotation.z = Math.PI / 2; beam.position.x = 2.0; beamPiv.add(beam);
    const gl = glowSprite(g, 0, 0.14, 0.05, 0.9, '#ff2a20', 0.8);
    SIREN = { g, dome, domeM, beamPiv, beamM, gl };
  }
  // el calendario de pared sobre la cama: la hoja visible y la que se arranca (gira hacia arriba y cae)
  {
    box(BED_G, stdM('#1a1216', { roughness: 0.6 }), CAL.x - CAL.w / 2 - 0.05, CAL.x + CAL.w / 2 + 0.05, CAL.y - CAL.h / 2 - 0.05, CAL.y + CAL.h / 2 + 0.12, B_WALL, B_WALL + 0.04);
    for (const dx of [-0.3, 0, 0.3]) cyl(BED_G, metalM, CAL.x + dx, CAL.y + CAL.h / 2 + 0.06, CAL.y + CAL.h / 2 + 0.1, CAL.z + 0.03, 0.02, 0.02, 8);
    const mk = () => { const [c, g] = canvas(420, 500); const tex = cvTex(c); return { c, g, tex, last: null }; };
    const back = mk(), front = mk();
    const backM = new THREE.Mesh(new THREE.PlaneGeometry(CAL.w, CAL.h), stdM('#ffffff', { map: back.tex, roughness: 0.9, emissive: col('#ffffff'), emissiveMap: back.tex, emissiveIntensity: 0.35 })); backM.position.set(CAL.x, CAL.y, CAL.z + 0.01); BED_G.add(backM);
    const piv = new THREE.Group(); piv.position.set(CAL.x, CAL.y + CAL.h / 2, CAL.z + 0.02); BED_G.add(piv);
    const frontM = new THREE.Mesh(new THREE.PlaneGeometry(CAL.w, CAL.h), stdM('#ffffff', { map: front.tex, roughness: 0.9, side: THREE.DoubleSide, emissive: col('#ffffff'), emissiveMap: front.tex, emissiveIntensity: 0.35 })); frontM.position.y = -CAL.h / 2; piv.add(frontM);
    CAL_PAGES = { back, front, piv, frontM };
  }
  glowSprite(BED_G, BED_X - 0.2, 2.1, -1.0, 2.6, '#EC1D16', 0.1);
}
const bedKey = new THREE.SpotLight(col('#c8a8ff'), 0, 10, 0.7, 0.6, 1.2); bedKey.position.set(BED_X + 1.2, 3.4, 2.6); bedKey.target.position.set(BED_X - 0.2, 0.6, -0.8); BED_G.add(bedKey, bedKey.target);
const bedWin = plight(BED_G, '#9ab8ff', 0, 7, BED_X + 2.4, 1.8, B_WALL + 0.6), bedRed = plight(BED_G, '#ff2a20', 0, 8, BED_X - 2.2, 2.3, B_WALL + 0.8), bedFill = plight(BED_G, '#4a3060', 0, 9, BED_X, 2.5, 2.0);
// ---- la sala de interrogatorio: paredes de concreto, el espejo falso, la mesa de metal, la silla, el foco colgante que le cae encima, carpetas y el reloj
const INT_G = new THREE.Group(); scene.add(INT_G);
const I_WALL = -2.3, TABLE_X0 = INT_X - 0.15, TABLE_X1 = INT_X + 1.05, TABLE_TOP = 0.76, ICHAIR_X = INT_X - 0.48, ICHAIR_SEAT = 0.48;
const LAMP_P = V3(INT_X + 0.05, 2.45, -0.15);
let INT_LAMP = null;
{
  const G = INT_G, cx = INT_X;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), stdM('#ffffff', { map: tiled(T_STONE, 8, 5), color: col('#3a3a40'), roughness: 0.75 })); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, 0, -1); G.add(fl);
  const wM = stdM('#ffffff', { map: tiled(T_STONE, 6, 2), color: col('#2a2c34'), roughness: 0.9 });
  box(G, wM, cx - 8, cx - 1.6, 0, 3.8, I_WALL - 0.2, I_WALL); box(G, wM, cx + 2.6, cx + 8, 0, 3.8, I_WALL - 0.2, I_WALL);
  box(G, wM, cx - 1.6, cx + 2.6, 0, 0.9, I_WALL - 0.2, I_WALL); box(G, wM, cx - 1.6, cx + 2.6, 2.6, 3.8, I_WALL - 0.2, I_WALL);
  // el espejo falso: vidrio oscuro con dos siluetas que miran desde el otro lado
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.7), new THREE.MeshStandardMaterial({ color: col('#0a0e16'), metalness: 0.9, roughness: 0.12, emissive: col('#ffffff'), emissiveMap: flatTex((g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(70,90,130,0.25)'; for (const x of [0.62, 0.78]) { g.beginPath(); g.arc(w * x, h * 0.38, 26, 0, 7); g.fill(); g.fillRect(w * x - 40, h * 0.5, 80, h * 0.5); } const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,255,255,0.08)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 512, 210), emissiveIntensity: 0.8 })); glass.position.set(cx + 0.5, 1.75, I_WALL - 0.05); G.add(glass);
  for (const [x0, x1, y0, y1] of [[-1.62, 2.62, 0.86, 0.92], [-1.62, 2.62, 2.58, 2.64], [-1.66, -1.58, 0.86, 2.64], [2.58, 2.66, 0.86, 2.64]]) box(G, stdM('#14161c', { metalness: 0.7, roughness: 0.4 }), cx + x0, cx + x1, y0, y1, I_WALL - 0.05, I_WALL + 0.04);
  box(G, stdM('#0c0d10'), cx - 8, cx + 8, 3.8, 3.9, I_WALL - 0.2, 3);
  box(G, stdM('#1a1c22', { roughness: 0.7 }), cx - 8, cx + 8, 0, 0.14, I_WALL, I_WALL + 0.04);
  // tuberías, ducto, la puerta de acero con su ventanita y el reloj de pared
  const pipeM = stdM('#4a4e58', { metalness: 0.8, roughness: 0.35 });
  for (const [y, z, r] of [[3.45, I_WALL + 0.22, 0.08], [3.65, I_WALL + 0.3, 0.12]]) rod(G, pipeM, V3(cx - 8, y, z), V3(cx + 8, y, z), r, 12);
  rod(G, pipeM, V3(cx - 2.4, 0, I_WALL + 0.2), V3(cx - 2.4, 3.8, I_WALL + 0.2), 0.06, 10);
  box(G, stdM('#2a2e38', { metalness: 0.7, roughness: 0.4 }), cx + 3.2, cx + 4.3, 0, 2.3, I_WALL, I_WALL + 0.06);
  box(G, stdM('#0a0c12', { metalness: 0.9, roughness: 0.1 }), cx + 3.5, cx + 4.0, 1.55, 1.95, I_WALL + 0.06, I_WALL + 0.07);
  cyl(G, stdM('#c8c8d0', { metalness: 0.9, roughness: 0.2 }), cx + 3.35, 1.05, 1.1, I_WALL + 0.1, 0.04, 0.04, 10);
  plane(G, labelTex([{ t: 'SALA 2', size: 70, y: 70, c: '#FFE600' }], 300, 120, { bg: '#14161c' }), 0.5, 0.2, cx + 3.75, 2.5, I_WALL + 0.07);
  { const R = 0.32; cyl(G, stdM('#F5F0E8', { roughness: 0.8 }), cx - 1.0, 3.0, 3.03, I_WALL + 0.04, R, R, 32).rotation.x = Math.PI / 2;
    const face = new THREE.Mesh(new THREE.CircleGeometry(R * 0.94, 32), basic(col('#ffffff'), { map: flatTex((g, w, h) => { g.fillStyle = '#f5f0e8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#08090c'; g.lineWidth = 6; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 100, h / 2 + Math.sin(a) * 100); g.lineTo(w / 2 + Math.cos(a) * 118, h / 2 + Math.sin(a) * 118); g.stroke(); } g.lineWidth = 10; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + 60, h / 2 - 40); g.stroke(); g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 - 10, h / 2 - 90); g.stroke(); }, 256, 256) })); face.position.set(cx - 1.0, 3.0, I_WALL + 0.06); G.add(face); }
  // la mesa de metal, la silla del interrogado y la silla vacía del interrogador
  const metal = stdM('#5a5e68', { metalness: 0.85, roughness: 0.3 });
  box(G, metal, TABLE_X0, TABLE_X1, TABLE_TOP - 0.04, TABLE_TOP, -0.55, 0.45);
  for (const [x, z] of [[TABLE_X0 + 0.06, -0.5], [TABLE_X1 - 0.06, -0.5], [TABLE_X0 + 0.06, 0.4], [TABLE_X1 - 0.06, 0.4]]) box(G, metal, x - 0.025, x + 0.025, 0, TABLE_TOP - 0.04, z - 0.025, z + 0.025);
  cyl(G, stdM('#c8c8d0', { metalness: 0.95, roughness: 0.15 }), TABLE_X0 + 0.25, TABLE_TOP, TABLE_TOP + 0.03, 0.1, 0.05, 0.05, 12);
  const chairM = stdM('#2a2c34', { metalness: 0.7, roughness: 0.4 });
  box(G, chairM, ICHAIR_X - 0.22, ICHAIR_X + 0.2, ICHAIR_SEAT - 0.04, ICHAIR_SEAT, -0.42, -0.02);
  for (const [x, z] of [[ICHAIR_X - 0.2, -0.4], [ICHAIR_X + 0.18, -0.4], [ICHAIR_X - 0.2, -0.04], [ICHAIR_X + 0.18, -0.04]]) box(G, chairM, x - 0.018, x + 0.018, 0, ICHAIR_SEAT - 0.04, z - 0.018, z + 0.018);
  box(G, chairM, ICHAIR_X - 0.22, ICHAIR_X - 0.18, ICHAIR_SEAT, ICHAIR_SEAT + 0.5, -0.42, -0.02);
  { const ox = TABLE_X1 + 0.45; box(G, chairM, ox - 0.2, ox + 0.22, ICHAIR_SEAT - 0.04, ICHAIR_SEAT, -0.5, -0.1); box(G, chairM, ox + 0.18, ox + 0.22, ICHAIR_SEAT, ICHAIR_SEAT + 0.5, -0.5, -0.1); for (const [x, z] of [[ox - 0.18, -0.48], [ox + 0.2, -0.48], [ox - 0.18, -0.12], [ox + 0.2, -0.12]]) box(G, chairM, x - 0.018, x + 0.018, 0, ICHAIR_SEAT - 0.04, z - 0.018, z + 0.018); }
  // carpetas, la grabadora, el vaso de café
  for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.015, 0.25), stdM(['#c8a060', '#b89050', '#d8b070'][k], { roughness: 0.9 })); m.position.set(TABLE_X1 - 0.3, TABLE_TOP + 0.01 + 0.016 * k, -0.25 + 0.02 * k); m.rotation.y = 0.1 * k - 0.1; G.add(m); }
  plane(G, labelTex([{ t: 'EXPEDIENTE', size: 46, y: 60, c: '#08090C' }, { t: 'SIN GANAS', size: 60, y: 130, c: '#EC1D16' }], 340, 180, { bg: '#d8b070' }), 0.3, 0.16, TABLE_X1 - 0.3, TABLE_TOP + 0.06, -0.24, 0, false).rotation.x = -Math.PI / 2;
  box(G, stdM('#1a1a1e', { metalness: 0.5 }), TABLE_X1 - 0.38, TABLE_X1 - 0.12, TABLE_TOP, TABLE_TOP + 0.07, 0.12, 0.3);
  glowSprite(G, TABLE_X1 - 0.33, TABLE_TOP + 0.08, 0.31, 0.08, '#EC1D16', 0.9);
  cyl(G, stdM('#F5F0E8', { roughness: 0.9 }), TABLE_X0 + 0.65, TABLE_TOP, TABLE_TOP + 0.12, 0.25, 0.045, 0.035, 14);
  // el foco de interrogatorio: el cable, la pantalla cónica de metal y su cono de luz sobre él
  {
    const g = new THREE.Group(); g.position.copy(LAMP_P); G.add(g);
    rod(g, stdM('#111'), V3(0, 0, 0), V3(0, 3.8 - LAMP_P.y, 0), 0.012, 6);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.24, 24, 1, true), stdM('#3a3e48', { metalness: 0.8, roughness: 0.35, side: THREE.DoubleSide })); shade.position.y = -0.1; g.add(shade);
    const bulbM = new THREE.MeshBasicMaterial({ color: col('#fff6d8'), toneMapped: false }); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), bulbM); bulb.position.y = -0.2; g.add(bulb);
    const coneM = new THREE.MeshBasicMaterial({ map: SOFT, color: col('#fff1c8'), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.0, LAMP_P.y - 0.2, 32, 1, true), coneM); cone.position.y = -0.2 - (LAMP_P.y - 0.2) / 2; g.add(cone);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.1, 40), new THREE.MeshBasicMaterial({ map: SOFT, color: col('#fff1c8'), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); pool.rotation.x = -Math.PI / 2; pool.position.set(LAMP_P.x, 0.01, LAMP_P.z); G.add(pool);
    const gl = glowSprite(g, 0, -0.2, 0.05, 0.7, '#fff1c8', 0.8);
    INT_LAMP = { g, bulbM, coneM, pool, gl };
  }
  fogPlane(G, cx, 2.0, I_WALL - 0.3, 16, 5, '#0c0e14', 0.18);
}
const intSpot = new THREE.SpotLight(col('#fff1c8'), 0, 7, 0.55, 0.45, 1.3); intSpot.position.copy(LAMP_P).add(V3(0, -0.2, 0)); intSpot.target.position.set(LAMP_P.x - 0.3, 0.4, LAMP_P.z); INT_G.add(intSpot, intSpot.target);
const intRed = plight(INT_G, '#EC1D16', 0, 8, INT_X + 2.5, 1.8, 1.5), intBlue = plight(INT_G, '#3a4a8a', 0, 10, INT_X - 2.5, 2.6, 1.8);
// ---- la calle bajo la lluvia: asfalto mojado con charcos, fachadas con neones, faroles, escaleras de incendio, la ciudad al fondo;
// cada paso del héroe enciende en el suelo una grieta de oro kintsugi
const RAIN_G = new THREE.Group(); scene.add(RAIN_G);
const R_FACADE = -3.0, WALK_ZR = 0.35;
const STEP_T = flatTex((g, w, h) => {
  const r = mulberry32(77); g.clearRect(0, 0, w, h); g.lineCap = 'round';
  const rays = (x, y, a, L, wd, d) => { if (d > 3 || L < 8) return; const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); rays(x2, y2, a + (r() - 0.5) * 1.2, L * 0.65, wd * 0.7, d + 1); if (r() < 0.6) rays(x2, y2, a + (r() - 0.5) * 2, L * 0.5, wd * 0.6, d + 1); };
  g.shadowColor = '#FFB703'; g.shadowBlur = 18; g.strokeStyle = '#ffe9a0';
  for (let k = 0; k < 7; k++) rays(w / 2, h / 2, k / 7 * Math.PI * 2 + r() * 0.5, 70 + r() * 40, 9, 0);
  const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, 60); gr.addColorStop(0, 'rgba(255,233,160,0.9)'); gr.addColorStop(1, 'rgba(255,183,3,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
}, 256, 256);
const GOLD_STEPS = [];
let NEON_SIGNS = [];
{
  const G = RAIN_G, cx = RAIN_X;
  // asfalto mojado (brillante), la acera, el bordillo, las líneas de la calle y los charcos que reflejan los neones
  const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), stdM('#ffffff', { map: tiled(T_STONE, 20, 8), color: col('#1a1c24'), roughness: 0.18, metalness: 0.6 })); asphalt.rotation.x = -Math.PI / 2; asphalt.position.set(cx, 0, 2); G.add(asphalt);
  box(G, stdM('#2a2c34', { roughness: 0.4, metalness: 0.3 }), cx - 20, cx + 20, 0, 0.1, R_FACADE, -1.4);
  box(G, stdM('#4a4c54', { roughness: 0.5 }), cx - 20, cx + 20, 0, 0.12, -1.45, -1.35);
  for (let k = -8; k <= 8; k++) box(G, neonM('#c8c0a0', 0.55), cx + k * 2.2 - 0.6, cx + k * 2.2 + 0.6, 0.004, 0.008, 2.55, 2.65);
  const puddleM = (c, o) => new THREE.MeshBasicMaterial({ map: SOFT, color: col(c), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  for (const [x, z, w, c] of [[-2.4, 0.9, 1.6, '#EC1D16'], [0.8, 1.4, 2.2, '#FFE600'], [3.6, 0.6, 1.4, '#EC1D16'], [-5.0, 1.6, 2.0, '#FFB703'], [6.0, 1.5, 1.8, '#4a7aff']]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.45), puddleM(c, 0.28)); m.rotation.x = -Math.PI / 2; m.position.set(cx + x, 0.006, z); G.add(m); }
  // las fachadas: ladrillo oscuro, vitrinas iluminadas, toldos, escaleras de incendio y los neones
  const brick = stdM('#ffffff', { map: tiled(T_WALL, 10, 3), color: col('#3a1c1c'), roughness: 0.85 });
  box(G, brick, cx - 20, cx + 20, 0, 9, R_FACADE - 0.3, R_FACADE);
  const shopX = [-6.2, -2.6, 1.0, 4.6, 8.2];
  shopX.forEach((sx, k) => {
    const x = cx + sx;
    const vit = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ map: windowsTex(300 + k, 0.8, ['#ffd890', '#ff8a6a', '#fff1c8', '#ffb070', '#ffe0a0'][k], '#7ff6ff', 6, 3), toneMapped: false })); vit.position.set(x, 1.0, R_FACADE + 0.02); G.add(vit);
    box(G, stdM('#14161c', { metalness: 0.6 }), x - 1.3, x + 1.3, 0.12, 0.2, R_FACADE, R_FACADE + 0.1);
    const aw = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.06, 0.9), stdM(['#EC1D16', '#1a1c24', '#FFB703', '#EC1D16', '#2a2c34'][k], { roughness: 0.7 })); aw.position.set(x, 2.05, R_FACADE + 0.45); aw.rotation.x = 0.28; G.add(aw);
    for (let j = 0; j < 3; j++) { const wtex = windowsTex(400 + k * 3 + j, 0.45, '#ffd890', '#ff6a5a', 3, 2); const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshStandardMaterial({ color: col('#20222a'), map: wtex, emissive: col('#ffffff'), emissiveMap: wtex, emissiveIntensity: 0.7 })); m.position.set(x, 3.3 + j * 1.8, R_FACADE + 0.02); G.add(m); }
    if (k % 2 === 0) { const esc = stdM('#14161c', { metalness: 0.8, roughness: 0.4 }); for (let j = 0; j < 3; j++) { box(G, esc, x - 1.2, x + 1.2, 2.75 + j * 1.8, 2.8 + j * 1.8, R_FACADE, R_FACADE + 0.7); box(G, esc, x - 1.2, x + 1.2, 3.55 + j * 1.8, 3.58 + j * 1.8, R_FACADE + 0.66, R_FACADE + 0.7); rod(G, esc, V3(x - 1.0, 2.8 + j * 1.8, R_FACADE + 0.35), V3(x + 0.6, 4.55 + j * 1.8, R_FACADE + 0.35), 0.02, 6); } }
  });
  NEON_SIGNS = [
    neonSign(G, 'ABIERTO 24H', cx - 6.2, 2.55, R_FACADE + 0.12, 1.8, 0.45, '#EC1D16', 150),
    neonSign(G, 'GYM', cx - 2.6, 2.6, R_FACADE + 0.12, 1.0, 0.5, '#FFE600', 200),
    neonSign(G, 'NO PARES', cx + 1.0, 2.6, R_FACADE + 0.12, 1.7, 0.45, '#FFB703', 150),
    neonSign(G, 'TALLER', cx + 4.6, 2.55, R_FACADE + 0.12, 1.4, 0.42, '#EC1D16', 160),
    neonSign(G, 'CAFÉ', cx + 8.2, 2.6, R_FACADE + 0.12, 1.0, 0.45, '#FFE600', 190),
  ];
  // faroles a lo largo de la acera, un hidrante, bolardos en primer plano, el cable con focos de colores sobre la calle
  for (const dx of [-7.5, -3.8, 0.0, 3.8, 7.5]) { const x = cx + dx; cyl(G, metalM, x, 0.1, 3.6, -1.75, 0.06, 0.05, 10); rod(G, metalM, V3(x, 3.55, -1.75), V3(x + 0.55, 3.75, -1.75), 0.035, 8); box(G, stdM('#1a1c22', { metalness: 0.7 }), x + 0.4, x + 0.8, 3.62, 3.72, -1.9, -1.6); glowSprite(G, x + 0.6, 3.55, -1.75, 1.4, '#ffd890', 0.7); const pool = new THREE.Mesh(new THREE.CircleGeometry(1.3, 32), puddleM('#ffd890', 0.22)); pool.rotation.x = -Math.PI / 2; pool.position.set(x + 0.6, 0.007, -1.0); G.add(pool); }
  { const x = cx - 1.6; cyl(G, stdM('#EC1D16', { roughness: 0.5 }), x, 0.1, 0.62, -1.6, 0.11, 0.11, 14); cyl(G, stdM('#EC1D16'), x, 0.62, 0.72, -1.6, 0.13, 0.08, 14); }
  for (const dx of [-5.5, -1.8, 2.0, 5.8]) cyl(G, stdM('#1a1c22', { metalness: 0.7, roughness: 0.3 }), cx + dx, 0, 0.75, 2.2, 0.07, 0.07, 12);
  { const pts = []; for (let k = 0; k <= 30; k++) { const u = k / 30; pts.push(V3(cx - 9 + 18 * u, 5.2 - 0.6 * Math.sin(Math.PI * u), -1.0)); } G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.012, 6), stdM('#111'))); for (let k = 1; k < 30; k += 2) glowSprite(G, pts[k].x, pts[k].y - 0.08, -1.0, 0.35, ['#FFE600', '#EC1D16', '#FFB703'][k % 3], 0.85); }
  // la ciudad lejana, mojada en niebla
  skyline(G, cx - 30, cx + 30, -16, 91, 8, 26, 0.4);
  fogPlane(G, cx, 4, -8, 60, 14, '#1a1020', 0.35);
  fogPlane(G, cx, 1.2, R_FACADE + 1.2, 40, 3, '#2a1a24', 0.12);
}
// las grietas de oro: una por pisada, se crean al conocer el plan de pasos
function buildGoldSteps(plan) {
  for (const m of GOLD_STEPS) RAIN_G.remove(m.mesh);
  GOLD_STEPS.length = 0;
  plan.FE.forEach((e, k) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), new THREE.MeshBasicMaterial({ map: STEP_T, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    mesh.rotation.x = -Math.PI / 2; mesh.rotation.z = k * 1.7; mesh.position.set(e.x, 0.012, WALK_ZR + (e.side === 'r' ? 0.06 : -0.06)); RAIN_G.add(mesh);
    GOLD_STEPS.push({ mesh, t: e.t });
  });
}
const rnKey = plight(RAIN_G, '#8aa0ff', 0, 14, RAIN_X, 4.5, 3.5), rnRed = plight(RAIN_G, '#EC1D16', 0, 9, RAIN_X - 4, 2.4, -2.0), rnYel = plight(RAIN_G, '#FFE600', 0, 9, RAIN_X + 2, 2.4, -2.0), rnGold = plight(RAIN_G, '#FFB703', 0, 4, RAIN_X, 0.4, 0.6);
// ---- el hangar: piso de concreto con franjas de peligro, cerchas de acero, pasarelas, lámparas industriales, cajas; la turbina dorada con su consola de arranque
const HANG_G = new THREE.Group(); scene.add(HANG_G);
const H_WALL = -4.2, TURB = V3(HANG_X + 2.0, 1.55, -1.6), TURB_R = 1.15, ENG_BTN = V3(HANG_X + 0.42, 1.02, 0.32);
let TURBINE = null, ENG_CAP = null;
{
  const G = HANG_G, cx = HANG_X;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 16), stdM('#ffffff', { map: tiled(T_STONE, 14, 8), color: col('#4a4a50'), roughness: 0.55, metalness: 0.2 })); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, 0, -1); G.add(fl);
  const hz = flatTex((g, w, h) => { for (let k = -2; k < 20; k++) { g.fillStyle = k % 2 ? '#08090C' : '#FFE600'; g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32 + 32, 0); g.lineTo(k * 32 + 16, h); g.lineTo(k * 32 - 16, h); g.closePath(); g.fill(); } }, 512, 32);
  hz.wrapS = THREE.RepeatWrapping; hz.repeat.set(8, 1);
  for (const z of [-0.45, 1.05]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 0.16), stdM('#ffffff', { map: hz, roughness: 0.6 })); m.rotation.x = -Math.PI / 2; m.position.set(cx + 1, 0.004, z); G.add(m); }
  const wallM = stdM('#ffffff', { map: tiled(T_STONE, 10, 3), color: col('#24262e'), roughness: 0.8 });
  box(G, wallM, cx - 15, cx + 15, 0, 9, H_WALL - 0.3, H_WALL);
  // el gran portón corredizo con paneles y la noche afuera por una rendija
  for (let k = 0; k < 6; k++) box(G, stdM('#3a3e48', { metalness: 0.7, roughness: 0.45 }), cx - 6.5 + k * 1.3, cx - 5.25 + k * 1.3, 0, 5.2, H_WALL, H_WALL + 0.12);
  box(G, neonM('#2a3a6a', 0.9), cx + 1.3, cx + 1.45, 0, 5.2, H_WALL + 0.01, H_WALL + 0.02);
  // las cerchas de acero y las pasarelas con barandal
  const steel = stdM('#2a2e38', { metalness: 0.85, roughness: 0.35 });
  for (let k = -3; k <= 3; k++) { const x = cx + k * 3; rod(G, steel, V3(x, 0, H_WALL + 0.4), V3(x, 7.5, H_WALL + 0.4), 0.1, 8); rod(G, steel, V3(x, 7.5, H_WALL + 0.4), V3(x, 7.0, 3), 0.08, 8); for (let j = 0; j < 4; j++) rod(G, steel, V3(x, 7.4 - j * 0.12, H_WALL + 0.4 + j * 1.8), V3(x + 1.5, 6.6, H_WALL + 1.3 + j * 1.8), 0.03, 6); }
  box(G, steel, cx - 12, cx + 12, 3.6, 3.68, H_WALL + 0.3, H_WALL + 1.5);
  for (let k = -12; k <= 12; k += 0.6) rod(G, steel, V3(cx + k, 3.68, H_WALL + 1.45), V3(cx + k, 4.4, H_WALL + 1.45), 0.015, 5);
  rod(G, steel, V3(cx - 12, 4.4, H_WALL + 1.45), V3(cx + 12, 4.4, H_WALL + 1.45), 0.03, 6);
  // lámparas industriales colgantes
  for (const dx of [-4.5, -1.5, 1.5, 4.5]) { const x = cx + dx; rod(G, stdM('#111'), V3(x, 7.2, -0.6), V3(x, 5.3, -0.6), 0.01, 4); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.3, 20, 1, true), stdM('#c8a020', { metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide })); sh.position.set(x, 5.2, -0.6); G.add(sh); glowSprite(G, x, 5.05, -0.6, 1.2, '#ffd890', 0.7); }
  // cajas, barriles, banco de herramientas y un carrito
  for (const [x, z, s, c] of [[-4.6, -2.8, 0.9, '#5a3a1a'], [-3.6, -3.0, 0.7, '#4a2e14'], [-4.2, -2.9, 0.55, '#6a4a24'], [4.6, -3.0, 0.8, '#5a3a1a']]) { const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), stdM(c, { roughness: 0.85 })); m.position.set(cx + x, s / 2 + (x === -4.2 ? 0.9 : 0), z); G.add(m); }
  for (const [x, z] of [[-2.9, -3.3], [-2.4, -3.5], [5.6, -2.6]]) { cyl(G, stdM('#EC1D16', { roughness: 0.5, metalness: 0.4 }), cx + x, 0, 0.9, z, 0.28, 0.28, 18); }
  box(G, darkWood, cx - 2.2, cx - 0.6, 0.85, 0.92, H_WALL + 0.35, H_WALL + 1.05); for (const x of [-2.15, -0.65]) box(G, steel, cx + x - 0.03, cx + x + 0.03, 0, 0.85, H_WALL + 0.4, H_WALL + 1.0);
  box(G, stdM('#1a1c22', { metalness: 0.6 }), cx - 2.2, cx - 0.6, 1.0, 2.2, H_WALL + 0.02, H_WALL + 0.06);
  // la turbina dorada: carcasa, anillo de entrada, el disco de álabes que gira, el núcleo que se enciende
  {
    const g = new THREE.Group(); g.position.copy(TURB); G.add(g);
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(TURB_R, TURB_R * 0.85, 2.4, 40, 1, true), stdM('#FFB703', { metalness: 0.9, roughness: 0.25, emissive: col('#6a4a00'), emissiveIntensity: 0.25, side: THREE.DoubleSide })); shell.rotation.x = Math.PI / 2; shell.position.z = -0.9; g.add(shell);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(TURB_R, 0.09, 12, 48), stdM('#ffd060', { metalness: 0.95, roughness: 0.18 })); lip.position.z = 0.3; g.add(lip);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(TURB_R * 0.95, 40), stdM('#0a0a0e', { metalness: 0.5, roughness: 0.6 })); inner.position.z = -0.5; g.add(inner);
    const coreM = new THREE.MeshBasicMaterial({ color: col('#3a2400'), toneMapped: false }); const core = new THREE.Mesh(new THREE.CircleGeometry(TURB_R * 0.55, 40), coreM); core.position.z = -0.45; g.add(core);
    const fan = new THREE.Group(); fan.position.z = 0.05; g.add(fan);
    const bladeM = stdM('#d8d0b8', { metalness: 0.9, roughness: 0.2, side: THREE.DoubleSide });
    for (let k = 0; k < 18; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, TURB_R * 0.82, 0.02), bladeM); b.position.set(Math.cos(k / 18 * Math.PI * 2) * TURB_R * 0.5, Math.sin(k / 18 * Math.PI * 2) * TURB_R * 0.5, 0); b.rotation.z = k / 18 * Math.PI * 2 - Math.PI / 2; b.rotation.y = 0.5; fan.add(b); }
    const hub = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.4, 24), stdM('#FFB703', { metalness: 0.95, roughness: 0.2 })); hub.rotation.x = Math.PI / 2; hub.position.z = 0.2; fan.add(hub);
    // franja en espiral en el cono (para que se note el giro)
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.22), new THREE.MeshBasicMaterial({ color: col('#08090C'), side: THREE.DoubleSide })); sp.position.set(0.08, 0, 0.3); sp.rotation.y = 0.6; fan.add(sp);
    const ringM = new THREE.MeshBasicMaterial({ map: SOFT, color: col('#FFB703'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); const ring = new THREE.Mesh(new THREE.RingGeometry(TURB_R * 0.6, TURB_R * 1.6, 48), ringM); ring.position.z = 0.35; g.add(ring);
    // soporte y pedestal
    box(G, steel, TURB.x - 0.9, TURB.x + 0.9, 0, 0.35, TURB.z - 2.1, TURB.z + 0.2);
    for (const dz of [-1.8, -0.2]) { rod(G, steel, V3(TURB.x - 0.6, 0.35, TURB.z + dz), V3(TURB.x - 0.3, TURB.y - TURB_R * 0.8, TURB.z + dz), 0.06, 8); rod(G, steel, V3(TURB.x + 0.6, 0.35, TURB.z + dz), V3(TURB.x + 0.3, TURB.y - TURB_R * 0.8, TURB.z + dz), 0.06, 8); }
    plane(G, labelTex([{ t: 'IMPULSO', size: 84, y: 106, c: '#08090C' }], 512, 160, { bg: '#FFE600' }), 1.0, 0.31, TURB.x, 0.2, TURB.z + 0.21);
    const gl = glowSprite(g, 0, 0, 0.5, 3.6, '#FFB703', 0);
    TURBINE = { g, fan, coreM, ringM, gl, shell };
  }
  // la consola de arranque con el gran botón dorado y el cable hacia la turbina
  {
    box(G, stdM('#1a1c22', { metalness: 0.7, roughness: 0.35 }), ENG_BTN.x - 0.28, ENG_BTN.x + 0.28, 0, ENG_BTN.y - 0.06, ENG_BTN.z - 0.24, ENG_BTN.z + 0.2);
    box(G, stdM('#2a2e38', { metalness: 0.7 }), ENG_BTN.x - 0.3, ENG_BTN.x + 0.3, ENG_BTN.y - 0.06, ENG_BTN.y - 0.02, ENG_BTN.z - 0.26, ENG_BTN.z + 0.22);
    cyl(G, stdM('#08090C', { metalness: 0.6 }), ENG_BTN.x, ENG_BTN.y - 0.02, ENG_BTN.y + 0.02, ENG_BTN.z, 0.14, 0.14, 24);
    const capM = stdM('#FFB703', { metalness: 0.7, roughness: 0.3, emissive: col('#FFB703'), emissiveIntensity: 0.5 }); const cap = cyl(G, capM, ENG_BTN.x, ENG_BTN.y + 0.02, ENG_BTN.y + 0.08, ENG_BTN.z, 0.11, 0.1, 24); ENG_CAP = { cap, capM, y0: cap.position.y };
    plane(G, labelTex([{ t: 'ARRANQUE', size: 62, y: 84, c: '#FFE600' }], 400, 130, { bg: '#08090C' }), 0.4, 0.13, ENG_BTN.x, ENG_BTN.y - 0.25, ENG_BTN.z + 0.21);
    for (let k = 0; k < 4; k++) glowSprite(G, ENG_BTN.x - 0.18 + k * 0.12, ENG_BTN.y - 0.45, ENG_BTN.z + 0.21, 0.08, k < 2 ? '#2aff7a' : '#EC1D16', 0.9);
    G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(ENG_BTN.x + 0.1, 0.05, ENG_BTN.z - 0.2), V3(ENG_BTN.x + 0.8, 0.03, ENG_BTN.z - 0.6), V3(TURB.x - 0.8, 0.05, TURB.z + 0.1), V3(TURB.x - 0.85, 0.3, TURB.z - 0.2)]), 40, 0.035, 8), stdM('#111', { roughness: 0.6 })));
    TURBINE.cap = cap; TURBINE.capM = capM;
  }
  fogPlane(G, cx, 3, H_WALL + 0.8, 30, 8, '#14141c', 0.25);
}
const hgKey = plight(HANG_G, '#ffd890', 0, 14, HANG_X - 1, 5.0, 2.5), hgGold = plight(HANG_G, '#FFB703', 0, 12, TURB.x, TURB.y, TURB.z + 1.2), hgBlue = plight(HANG_G, '#3a5aff', 0, 12, HANG_X - 4, 3, -1.5);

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

const T = { END: 66.0, INT: 21.40, BLACK: 30.25, FLIP1: 31.72, RAIN: 38.45, FLIP2: 45.70, HANG: 56.30 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['bed', 0], ['interrog', 'INT'], ['black', 'BLACK'], ['flip1', 'FLIP1'], ['rain', 'RAIN'], ['flip2', 'FLIP2'], ['hangar', 'HANG']];
function setAt(t) { let s = 'bed'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { black: 1, flip1: 1, flip2: 1 };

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
  sitDrama: { lean: -12, head: -26, ua_l: 26, fa_l: 50, ua_r: 158, fa_r: 148, th_l: 86, sh_l: -84, th_r: 82, sh_r: -80 },
  sitBlank: { lean: 2, head: -4, ua_l: 22, fa_l: 40, ua_r: 20, fa_r: 44, th_l: 86, sh_l: -84, th_r: 82, sh_r: -80 },
  sitFlinch: { lean: -14, head: -16, ua_l: 50, fa_l: 70, ua_r: 46, fa_r: 74, th_l: 86, sh_l: -84, th_r: 82, sh_r: -80 },
  sitShame: { lean: 26, head: 36, ua_l: 26, fa_l: 60, ua_r: 24, fa_r: 64, th_l: 86, sh_l: -84, th_r: 82, sh_r: -80 },
  ignite: { lean: 18, head: 22, ua_l: 60, fa_l: 20, ua_r: 64, fa_r: 16, th_l: -12, sh_l: 0, th_r: 14, sh_r: -4 },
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
// ------------------------------------------------------------------ coreografía del héroe (T7 E06): acostado en la cama con la mano en la frente mientras gira la sirena SIN MUSA; se sienta como
// artista dramático y se queda inmóvil entre las tarjetas de excusas; se vuelve a acostar a mirar el techo mientras el calendario arranca semanas; en la sala de interrogatorio, sentado bajo
// el foco, se encoge ante las pruebas (el atleta, el empresario); bajo la lluvia camina de perfil y cada pisada enciende el suelo en oro; en el hangar aprieta con las dos manos el botón
// dorado ARRANQUE y la turbina IMPULSO ruge
const RAINW = { plan: null };
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0, phone: 0 });
const RAIN_X0 = RAIN_X - 3.2, RAIN_STRIDE = 0.5;
const LIE_B = V3(BED_X - 0.12, MATT + 0.1, -0.78), BEDSIT = V3(BED_X - 0.5, MATT + 0.035, -0.62);
const HERO_INT = V3(ICHAIR_X, ICHAIR_SEAT + 0.035, -0.22), HERO_HG = V3(HANG_X - 0.24, 0, ENG_BTN.z);
let RAIN_END = 0;
function buildPlans() {
  RAINW.plan = walkPlan(EV.steps.rain, RAIN_X0, RAIN_STRIDE, () => 0, true); RAIN_END = RAINW.plan.FE[RAINW.plan.FE.length - 1].t + 0.1;
  buildGoldSteps(RAINW.plan);
  buildShots();
}
// brillo dorado kintsugi: las pisadas bajo la lluvia y la turbina encendida
function kin(t) {
  if (t >= T.RAIN && t < T.FLIP2) return clamp(0.2 + 0.5 * smooth(prog(t, EV.profesionales - 0.2, EV.toca + 0.3)));
  if (t >= T.HANG) return clamp(0.15 + 0.8 * smooth(prog(t, EV.impulso - 0.05, EV.impulso + 0.6)));
  return 0;
}
const crackAt = (t) => (t >= T.RAIN && t < T.FLIP2 ? smooth(prog(t, EV.profesionales - 0.2, EV.toca + 0.3)) : t >= T.HANG ? smooth(prog(t, EV.impulso, EV.impulso + 0.8)) : 0);
// una secuencia de poses: [[t0, pose, fs], ...] con fundidos cortos
function seqPose(t, L, f = 0.22) {
  let p = breathe(PS[L[0][1]], t, 0.4), fs = L[0][2] || 1;
  for (let k = 1; k < L.length; k++) { const [t0, n, s] = L[k]; if (t < t0 - f) break; p = mix(p, breathe(PS[n], t, 0.4), smooth(prog(t, t0 - f, t0))); if (t >= t0 - f * 0.5 && s) fs = s; }
  return { p, fs };
}
// la turbina: arranca en «impulso»
const turbOn = (t) => smooth(prog(t, EV.impulso - 0.05, EV.impulso + 0.9));
const btnDown = (t) => smooth(prog(t, EV.impulso - 0.22, EV.impulso - 0.02)) * (1 - 0.6 * smooth(prog(t, EV.cargo, EV.cargo + 0.3)));
// el calendario: cuántas hojas lleva arrancadas
const pagesGone = (t) => EV.pages.filter((q) => t >= q + 0.18).length;
// sentado o acostado en la cama: u = 0 acostado, 1 sentado
const bedUpAt = (t) => smooth(prog(t, EV.mirate - 0.25, EV.mirate + 0.3)) * (1 - smooth(prog(t, EV.asi - 0.2, EV.asi + 0.35)));
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = 0;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'bed') {
    // acostado con la mano en la frente; se sienta como artista dramático; se queda inmóvil; se vuelve a acostar a mirar el techo
    const u = bedUpAt(t);
    x = lerp(LIE_B.x, BEDSIT.x, u); y = lerp(LIE_B.y, BEDSIT.y, u) + 0.06 * Math.sin(Math.PI * u); z = lerp(LIE_B.z, BEDSIT.z, u);
    let lieP = t < EV.asi ? breathe(PS.lieArm, t, 0.3) : breathe(PS.lie, t, 0.25);
    if (t < EV.mirate) { lieP = { ...lieP }; lieP.ua_r += 8 * Math.sin(t * 3.1); lieP.head += 4 * Math.sin(t * 2.3); }
    const q = seqPose(t, [[0, 'bedUp'], [EV.artista - 0.15, 'sitDrama'], [EV.es1 - 0.1, 'sitBlank']], 0.25), sp = { ...q.p, th_l: 86, sh_l: -2, th_r: 84, sh_r: 0 };
    p = mix(lieP, sp, u);
    if (t >= EV.asi + 0.3) p.head = lerp(p.head, -10, smooth(prog(t, EV.asi + 0.3, EV.semanas)));
    r.rot = -Math.PI / 2 * (1 - u); r.shadow = 0; r.pull = lerp(0.55, 0.75, u);
    r.mood = t < EV.mirate ? 'moan' : t < EV.es1 ? 'hurt' : t < EV.asi ? 'numb' : 'tired';
    if (t >= EV.asi && t < EV.semanas) r.mood = 'numb';
  } else if (set === 'interrog') {
    // sentado bajo el foco: «¡Rápido!» lo sobresalta; mira las pruebas; en «chispa» baja la cabeza
    x = HERO_INT.x; y = HERO_INT.y; z = HERO_INT.z; r.pull = 0.03;
    const q = seqPose(t, [[T.INT, 'sitFlinch'], [EV.contestame + 0.3, 'sitStiff'], [EV.atleta - 0.1, 'sitLookUp'], [EV.feliz + 0.3, 'sitBlank'], [EV.empresario - 0.1, 'sitLookUp'], [EV.trabajaba + 0.5, 'sitBlank'], [EV.chispa - 0.15, 'sitShame']], 0.2);
    p = q.p; const tr = win(t, T.INT, EV.contestame + 0.4, 0.1); p.head += tr * 3 * Math.sin(t * 19); p.lean += tr * 2 * Math.sin(t * 15);
    r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.5, 0, z + 0.06) }, { side: 'l', amt: 1, w: V3(x + 0.44, 0, z - 0.06) });
    r.mood = t < EV.contestame + 0.3 ? 'shock' : t < EV.chispa - 0.15 ? 'unsure' : 'hurt';
  } else if (set === 'rain') {
    // camina de perfil bajo la lluvia; cada pisada enciende el suelo en oro
    z = WALK_ZR;
    if (t < RAINW.plan.FE[0].t - 0.45) { x = RAIN_X0; p = breathe(PS.walkT, t, 0.4); y = supportDepth(p) + 0.02; plant(x, 0, z, -0.12, 0.12); r.mood = 'focus'; }
    else if (t < RAIN_END) { const o = walkActor(r, RAINW.plan, t, PS.walkProud, z); x = o.x; y = o.y; p = o.p; p.lean = 6; r.mood = t < EV.profesionales ? 'focus' : 'fierce'; }
    else {
      x = hipOf(RAINW.plan, RAIN_END).x;
      const q = seqPose(t, [[RAIN_END, 'heroStand'], [EV.tengan - 0.15, 'fistUp']], 0.2);
      p = q.p; y = supportDepth(p) + 0.02; plant(x, 0, z, -0.14, 0.14); r.mood = 'fierce';
    }
  } else if (set === 'hangar') {
    // junto a la consola: las dos manos sobre el botón dorado ARRANQUE; lo aprieta en «impulso»; la turbina ruge; puño en alto
    x = HERO_HG.x; z = HERO_HG.z;
    const q = seqPose(t, [[T.HANG, 'ignite'], [EV.cargo + 0.2, 'awe'], [EV.deja - 0.15, 'fistUp'], [EV.dedo_e, 'heroStand'], [EV.sigueme - 0.15, 'fistUp']], 0.2);
    p = q.p; y = supportDepth(p) + 0.02; plant(x, 0, z, -0.15, 0.15);
    const reach = win(t, T.HANG - 0.3, EV.cargo + 0.25, 0.2);
    if (reach > 0.01) {
      const dn = btnDown(t), hov = t < EV.impulso - 0.22 ? 0.12 + 0.02 * Math.sin(t * 6) : lerp(0.12, 0.0, dn);
      r.ikW.push({ side: 'r', amt: reach, w: V3(ENG_BTN.x - 0.03, ENG_BTN.y + 0.1 + hov, ENG_BTN.z + 0.03) }, { side: 'l', amt: reach, w: V3(ENG_BTN.x - 0.06, ENG_BTN.y + 0.13 + hov, ENG_BTN.z - 0.04) });
    }
    r.mood = t < EV.impulso - 0.1 ? 'focus' : t < EV.cargo + 0.2 ? 'excited' : t < EV.deja - 0.15 ? 'proud' : 'fierce';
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
MOOD.moan = { open: 0.35, brow: 1.1, smile: -0.5 };
// ------------------------------------------------------------------ el calendario de pared: SEM 1 → SEM 4 → MES 3 (la hoja de enfrente gira hacia arriba y cae)
const CAL_LABELS = ['HOY', 'SEM 1', 'SEM 2', 'SEM 3', 'SEM 4', 'SEM 5', 'SEM 6', 'MES 2', 'SEM 9', 'SEM 10', 'SEM 11', 'SEM 12', 'MES 3'];
function drawCalPage(P, k) {
  if (P.last === k) return; P.last = k;
  const g = P.g, w = 420, h = 500, lab = CAL_LABELS[Math.min(k, CAL_LABELS.length - 1)], last = k >= CAL_LABELS.length - 1;
  g.fillStyle = '#F5F0E8'; g.fillRect(0, 0, w, h);
  g.fillStyle = last ? '#EC1D16' : '#08090C'; g.fillRect(0, 0, w, 120);
  for (let i = 0; i < 6; i++) { g.fillStyle = '#5a5048'; g.beginPath(); g.arc(45 + i * 66, 24, 9, 0, 7); g.fill(); }
  g.font = 'bold 64px "DejaVu Sans"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = last ? '#F5F0E8' : '#FFE600'; g.fillText(k ? '2026' : 'HOY', w / 2, 76);
  g.font = 'bold 130px "DejaVu Sans"'; const fs = Math.min(1, (w - 40) / g.measureText(lab).width); g.save(); g.translate(w / 2, 265); g.scale(fs, fs); g.fillStyle = last ? '#EC1D16' : '#08090C'; g.fillText(lab, 0, 0); g.restore();
  g.strokeStyle = 'rgba(8,9,12,0.35)'; g.lineWidth = 3; for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) g.strokeRect(22 + c * 54, 360 + r * 42, 50, 38);
  g.font = 'italic bold 34px "Liberation Serif"'; g.fillStyle = '#EC1D16'; g.fillText('sin ganas', w / 2, h - 18);
  P.tex.needsUpdate = true;
}
// ------------------------------------------------------------------ el estado de cada decorado
function updateWorld(t, set) {
  const bed = set === 'bed', it = set === 'interrog', rn = set === 'rain', hg = set === 'hangar';
  BED_G.visible = bed; INT_G.visible = it; RAIN_G.visible = rn; HANG_G.visible = hg;
  if (bed) {
    // la sirena gira y late (más fuerte en el gancho)
    const sp = t < EV.musa_e + 0.5 ? 1 : 0.35;
    SIREN.beamPiv.rotation.y = t * 4.2; SIREN.beamM.opacity = 0.32 * sp; SIREN.gl.material.opacity = (0.45 + 0.4 * Math.abs(Math.sin(t * 4.2))) * sp; SIREN.domeM.emissiveIntensity = 0.6 + 1.6 * Math.abs(Math.sin(t * 4.2)) * sp;
    // el calendario: la hoja k gira hacia arriba y cae en EV.pages[k]
    let k = 0; for (const q of EV.pages) if (t >= q + 0.2) k++;
    const cur = EV.pages[k], u = cur !== undefined ? prog(t, cur, cur + 0.2) : 0;
    drawCalPage(CAL_PAGES.front, k); drawCalPage(CAL_PAGES.back, Math.min(k + 1, CAL_LABELS.length - 1));
    CAL_PAGES.piv.rotation.x = -2.6 * easeIn(u); CAL_PAGES.frontM.visible = k < CAL_LABELS.length - 1 || u === 0;
    if (k >= EV.pages.length) { drawCalPage(CAL_PAGES.front, CAL_LABELS.length - 1); CAL_PAGES.piv.rotation.x = 0; }
  }
  if (it) {
    // el foco oscila un poco y parpadea cuando lo golpean (el «¡rápido!»)
    const sw = 0.05 * Math.sin(t * 1.7) + 0.08 * pulseOn(t, T.INT, 0.6) * Math.sin(t * 9);
    INT_LAMP.g.rotation.z = sw; const fl = t < T.INT + 0.4 && Math.floor(t * 20) % 3 === 0 ? 0.4 : 1;
    INT_LAMP.coneM.opacity = 0.16 * fl; INT_LAMP.pool.material.opacity = 0.4 * fl; INT_LAMP.gl.material.opacity = 0.8 * fl;
  }
  if (rn) {
    NEON_SIGNS.forEach((m, k) => { m.material.opacity = (k * 7 + Math.floor(t * 9)) % 23 === 0 ? 0.35 : 1; });
    // cada pisada enciende una grieta de oro que se queda brillando
    for (const s of GOLD_STEPS) s.mesh.material.opacity = t < s.t - 0.02 ? 0 : 0.55 + 0.45 * pulse(t, s.t, 0.5) + 0.25 * kin(t);
  }
  if (hg) {
    const on = turbOn(t), U = TURBINE;
    U.fan.rotation.z = -(t < EV.impulso ? 0.15 * t : 0.15 * EV.impulso + 14 * (t - EV.impulso) * on);
    U.coreM.emissiveIntensity = 0.2 + 2.6 * on; U.ringM.opacity = 0.65 * on + 0.3 * pulseOn(t, EV.impulso, 0.6); U.gl.material.opacity = 0.75 * on;
    const dn = btnDown(t); ENG_CAP.cap.position.y = ENG_CAP.y0 - 0.045 * dn; ENG_CAP.capM.emissiveIntensity = 0.5 + 1.8 * (t < EV.impulso ? 0.5 + 0.5 * Math.sin(t * 7) : 1);
  }
}
// ------------------------------------------------------------------ sin actores extra
let SHADOW_J = null, MOCK_J = [];
function postActor(t, set, A, J) {}
function drawMockers(t, fr, set) {
  for (const k of [1, 2, 3, 4]) PL[k].m.visible = false; PLW.m.visible = false; SHADOW_J = null; MOCK_J = [];
  return [];
}
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim rojo de la sirena en la cama, blanco duro del foco en el interrogatorio,
// azul de la lluvia que se vuelve oro con las pisadas, oro de la turbina
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#08090D' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'bed' ? rimC(Math.sin(t * 4.2) > 0 ? 'rgba(236,29,22,1)' : 'rgba(150,120,255,1)', 1, -1.6)
    : set === 'interrog' ? rimC('rgba(255,241,200,1)', 1, 1.6)
    : set === 'rain' ? rimC(t >= EV.profesionales ? 'rgba(255,183,3,1)' : 'rgba(140,160,255,1)', 1, 1.6)
    : rimC(t >= EV.impulso ? 'rgba(255,183,3,1)' : 'rgba(255,230,0,1)', 1, 1.6);
  const fc = face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) });
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,200,60,${0.15 + 0.45 * g})` : 'rgba(236,29,22,0.1)', rim, face: fc };
}
// ------------------------------------------------------------------ cielo: noche violeta en el dormitorio, concreto negro en el interrogatorio, la noche mojada de la ciudad, el hangar oscuro
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const stops = set === 'rain' ? [[0, '#020206'], [0.6, '#0c0a18'], [1, '#2a1424']] : set === 'bed' ? [[0, '#030208'], [1, '#120a1c']] : set === 'hangar' ? [[0, '#030304'], [1, '#14100a']] : [[0, '#020203'], [1, '#08080a']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; }); MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; de perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: la cara acostada bajo la sirena,
// los ojos bajo el foco del interrogatorio, la cara avergonzada en «chispa», los pies que encienden el oro, las manos sobre el botón ARRANQUE y la cara dorada frente a la turbina)
const SHOTS = [];
function buildShots() {
  SHOTS.length = 0;
  SHOTS.push([0, 'bWide'], [EV.ay - 0.1, 'bFace'], [EV.ambulancia - 0.15, 'bSiren'], [EV.musa - 0.12, 'bWide2'],
    [EV.mirate - 0.1, 'bSit'], [EV.es1 - 0.1, 'bCards'], [EV.asi - 0.1, 'bCal'], [EV.techo - 0.1, 'bCeil'], [EV.vida - 0.1, 'bCal2'],
    [T.INT, 'iWide'], [EV.contestame - 0.1, 'iEyes'], [EV.atleta - 0.15, 'iMid'], [EV.empresario - 0.15, 'iMid2'], [EV.chispa - 0.15, 'iShame'],
    [T.RAIN, 'rWide'], [EV.steps.rain[0] + 0.6, 'rFollow'], [EV.ganas3 - 0.1, 'rFeet'], [EV.profesionales - 0.15, 'rFollow2'], [EV.tengan - 0.15, 'rHero'],
    [T.HANG, 'gWide'], [EV.seis - 0.12, 'gHands'], [EV.impulso + 0.45, 'gTurb'], [EV.deja - 0.12, 'gFace'], [EV.milagro - 0.1, 'gMid'], [EV.guarda - 0.2, 'gFinal']);
}
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i, t1: (SHOTS[i + 1] || [T.END])[0] }; }
const walkHip = (W, t, end) => hipOf(W.plan, Math.min(Math.max(t, W.plan.FE[0].t - 0.5), end));
function camKeys(t, set, A) {
  const sh = shotAt(t), U = prog(t, sh.t0, sh.t1);
  switch (sh.key) {
    case 'bWide': return { tx: BED_X - 0.9, ty: 1.45, tz: -1.1, d: lerp(6.4, 6.0, U), yaw: 0.12, el: 0.1 };
    case 'bFace': return { tx: LIE_B.x - 0.55, ty: LIE_B.y + 0.3, tz: LIE_B.z, d: lerp(2.3, 2.1, U), yaw: 0.3, el: 0.32 };
    case 'bSiren': return { tx: BED_X - 1.5, ty: 1.55, tz: -1.4, d: lerp(4.4, 4.1, U), yaw: 0.22, el: 0.06 };
    case 'bWide2': return { tx: BED_X - 0.9, ty: 1.5, tz: -1.1, d: lerp(5.4, 5.9, U), yaw: 0.06, el: 0.12 };
    case 'bSit': return { tx: BEDSIT.x + 0.15, ty: 1.15, tz: BEDSIT.z, d: lerp(2.9, 2.6, U), yaw: 0.38, el: 0.05 };
    case 'bCards': return { tx: BEDSIT.x + 0.05, ty: 1.35, tz: BEDSIT.z - 0.3, d: lerp(4.3, 4.0, U), yaw: 0.18, el: 0.06 };
    case 'bCal': case 'bCal2': return { tx: BED_X - 0.25, ty: 1.5, tz: -1.5, d: lerp(4.0, 3.7, U), yaw: 0.04, el: 0.02 };
    case 'bCeil': return { tx: LIE_B.x - 0.8, ty: LIE_B.y + 0.18, tz: LIE_B.z, d: lerp(1.35, 1.25, U), yaw: 0.25, el: 0.18 };
    case 'iWide': return { tx: INT_X + 0.25, ty: 1.35, tz: -0.4, d: lerp(5.3, 5.0, U), yaw: 0.16, el: 0.12 };
    case 'iEyes': return { tx: HERO_INT.x - 0.1, ty: 1.33, tz: HERO_INT.z, d: lerp(0.95, 0.85, U), yaw: 0.5, el: 0.1 };
    case 'iMid': return { tx: INT_X - 0.15, ty: 1.15, tz: -0.3, d: lerp(3.4, 3.2, U), yaw: 0.26, el: 0.1 };
    case 'iMid2': return { tx: INT_X - 0.25, ty: 1.2, tz: -0.3, d: lerp(3.0, 2.8, U), yaw: 0.42, el: 0.06 };
    case 'iShame': return { tx: HERO_INT.x + 0.3, ty: 1.0, tz: HERO_INT.z, d: lerp(2.3, 2.15, U), yaw: 0.45, el: 0.22 };
    case 'rWide': return { tx: RAIN_X - 1.6, ty: 1.7, tz: -0.6, d: lerp(7.6, 7.0, U), yaw: 0.14, el: 0.08 };
    case 'rFollow': case 'rFollow2': { const h = walkHip(RAINW, t, RAIN_END); return { tx: h.x + 0.8, ty: 1.25, tz: WALK_ZR - 0.1, d: sh.key === 'rFollow' ? 4.4 : 3.8, yaw: sh.key === 'rFollow' ? 0.22 : 0.34, el: 0.06 }; }
    case 'rFeet': { const h = walkHip(RAINW, t, RAIN_END); return { tx: h.x + 0.5, ty: 0.3, tz: WALK_ZR, d: 2.4, yaw: 0.3, el: 0.26 }; }
    case 'rHero': { const h = hipOf(RAINW.plan, RAIN_END); return { tx: h.x + 0.05, ty: 1.35, tz: WALK_ZR, d: lerp(3.9, 3.5, U), yaw: 0.32, el: -0.06 }; }
    case 'gWide': return { tx: HANG_X + 1.0, ty: 1.55, tz: -0.5, d: lerp(6.8, 6.4, U), yaw: 0.12, el: 0.08 };
    case 'gHands': return { tx: ENG_BTN.x - 0.08, ty: ENG_BTN.y + 0.14, tz: ENG_BTN.z, d: lerp(1.0, 0.86, U), yaw: 0.32, el: 0.38 };
    case 'gTurb': return { tx: HANG_X + 0.45, ty: 1.5, tz: -0.6, d: lerp(5.3, 5.8, U), yaw: 0.1, el: 0.06 };
    case 'gFace': return { tx: HERO_HG.x + 0.05, ty: 1.55, tz: HERO_HG.z, d: lerp(1.55, 1.42, U), yaw: 0.45, el: 0.03 };
    case 'gMid': return { tx: HANG_X + 0.2, ty: 1.3, tz: -0.2, d: lerp(3.6, 3.3, U), yaw: 0.24, el: 0.05 };
    case 'gFinal': return { tx: HANG_X + 0.8, ty: 2.25, tz: -0.5, d: lerp(6.2, 6.8, U), yaw: 0.14, el: 0.05 };
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) {
  return 0.004 + 0.025 * pulseOn(t, EV.ay, 0.3) + 0.035 * pulseOn(t, EV.ambulancia, 0.4) + 0.03 * pulseOn(t, EV.musa, 0.4) + 0.02 * pulseOn(t, EV.dramatico, 0.3)
    + 0.012 * win(t, EV.pages[0], EV.pages[11] + 0.2, 0.1) + 0.045 * pulseOn(t, T.INT + 0.05, 0.45) + 0.025 * Math.max(pulseOn(t, EV.atleta, 0.3), pulseOn(t, EV.empresario, 0.3))
    + 0.03 * pulseOn(t, T.RAIN + 0.05, 0.4) + 0.012 * win(t, EV.steps.rain[0], RAIN_END, 0.2) * Math.abs(Math.sin(t * 7.1)) + 0.04 * pulseOn(t, EV.toca, 0.5) + 0.03 * pulseOn(t, EV.tengan, 0.4)
    + 0.03 * pulseOn(t, T.HANG + 0.05, 0.4) + 0.06 * pulseOn(t, EV.impulso, 0.8) + 0.02 * turbOn(t) * (t < EV.guarda ? 1 : 0.4) + 0.04 * pulseOn(t, EV.deja, 0.5) + 0.03 * pulseOn(t, EV.dedo, 0.4) + 0.03 * pulseOn(t, EV.final, 0.4);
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
const ALL_L = () => [bedKey, bedWin, bedRed, bedFill, intSpot, intRed, intBlue, rnKey, rnRed, rnYel, rnGold, hgKey, hgGold, hgBlue];
function setLights(t, set, A) {
  heroL.position.copy(A.hip).add(V3(0.5, 0.7, 0.8));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  const g = kin(t);
  moonL.intensity = 0.1; moonL.color.set('#a8c0ff');
  keyL.intensity = 0.3; keyL.color.set('#e8eeff'); keyL.position.set(A.hip.x + 2, 5, A.hip.z + 6);
  heroL.color.set('#ffc860'); heroL.intensity = 0.2 + 2.4 * g;
  for (const L of ALL_L()) L.intensity = 0;
  renderer.toneMappingExposure = 1.3;
  if (set === 'bed') {
    const sr = Math.abs(Math.sin(t * 4.2)) * (t < EV.musa_e + 0.5 ? 1 : 0.4);
    bedKey.intensity = 7; bedWin.intensity = 3; bedRed.intensity = 2 + 9 * sr; bedFill.intensity = 2.5;
    hemi.color.set('#2a1e44'); hemi.groundColor.set('#06040a'); hemi.intensity = 0.45; keyL.intensity = 0.2;
    F('#0c0814', 0.02);
  } else if (set === 'interrog') {
    intSpot.intensity = 16 * (t < T.INT + 0.4 && Math.floor(t * 20) % 3 === 0 ? 0.4 : 1); intRed.intensity = 1.2 + 1.5 * pulseOn(t, EV.chispa, 0.8); intBlue.intensity = 2.5;
    hemi.color.set('#1a1c24'); hemi.groundColor.set('#030304'); hemi.intensity = 0.25; keyL.intensity = 0.08;
    F('#050506', 0.03); renderer.toneMappingExposure = 1.2;
  } else if (set === 'rain') {
    rnKey.position.set(A.hip.x + 1, 4.5, 3.5); rnKey.intensity = 7; rnRed.intensity = 6; rnYel.intensity = 5;
    rnGold.position.set(A.hip.x, 0.5, WALK_ZR + 0.6); rnGold.intensity = 2 + 5 * g;
    hemi.color.set('#1c1e3a'); hemi.groundColor.set('#06060c'); hemi.intensity = 0.45; keyL.intensity = 0.25;
    F('#120c1a', 0.022);
  } else if (set === 'hangar') {
    const on = turbOn(t);
    hgKey.intensity = 6; hgGold.intensity = 3 + 22 * on + 8 * pulseOn(t, EV.impulso, 0.6); hgBlue.intensity = 3 * (1 - 0.5 * on);
    hemi.color.set(on > 0.5 ? '#3a2c14' : '#1a1c26'); hemi.groundColor.set('#050403'); hemi.intensity = 0.35 + 0.2 * on; keyL.intensity = 0.2;
    F('#0c0a06', 0.018); renderer.toneMappingExposure = 1.25 + 0.1 * on;
  }
}
// ------------------------------------------------------------------ partículas: la lluvia (trazos inclinados y salpicaduras de oro en cada pisada), el polvo bajo el foco, las chispas
// de la turbina al arrancar y el oro alrededor del pecho
function particles(t, set, A, J) {
  const P = rainGeo.attributes.position.array;
  if (set === 'rain') {
    const cx = camera.position.x, cz = camera.position.z;
    for (let i = 0; i < RAIN_N; i++) {
      const s = RNS[i], H0 = 6, ph = ((t * (7.5 + 2 * s.e) / H0) + s.a) % 1, y = H0 * (1 - ph), x = cx - 5 + s.b * 10 - 0.6 * ph, z = cz - 1 - s.c * 9, L = 0.25 + 0.2 * s.d;
      P[i * 6] = x; P[i * 6 + 1] = y; P[i * 6 + 2] = z; P[i * 6 + 3] = x + 0.06 * L; P[i * 6 + 4] = y + L; P[i * 6 + 5] = z;
    }
    RAINL.visible = true;
  } else { for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; } RAINL.visible = false; }
  rainGeo.attributes.position.needsUpdate = true;
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  // vapor: el aliento bajo la lluvia y el humo de la turbina
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i]; let done = false;
    if (set === 'hangar' && i < 60 && t >= EV.impulso) { const dt = (t - EV.impulso + s.a * 2) % 2.0; mistPts.set(i, TURB.x + (s.b - 0.5) * 2.2 + 0.6 * dt, 0.3 + s.c * 2.6 + dt * 0.4, TURB.z + 0.4 + dt * 0.8, [0.75, 0.68, 0.55], 0.22 * Math.sin(Math.PI * dt / 2), 0.7 + dt * 0.8); done = true; }
    if (set === 'interrog' && i < 40) { const ph = (t * 0.05 + s.a) % 1; mistPts.set(i, LAMP_P.x + (s.b - 0.5) * 1.6, 0.4 + s.c * 1.8, LAMP_P.z + (s.d - 0.5) * 1.4, [0.85, 0.82, 0.72], 0.07 * Math.sin(Math.PI * ph), 0.6 + s.e * 0.5); done = true; }
    if (!done) mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null; const ph = (t * (0.02 + 0.02 * s.e) + s.a) % 1;
    if (set === 'interrog') { const r = Math.sqrt(s.b) * 0.9, a = s.c * 6.283; o = [LAMP_P.x + Math.cos(a) * r, 0.3 + ph * 2.0, LAMP_P.z + Math.sin(a) * r, [1, 0.95, 0.8], 0.25 * Math.sin(Math.PI * ph), 0.003 + 0.003 * s.e]; }
    else if (set === 'bed') o = [BED_X - 2.5 + s.b * 5, 0.3 + ph * 2.6, -2.1 + s.c * 2.4, i % 2 ? [1, 0.35, 0.3] : [0.7, 0.6, 1], 0.18 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    else if (set === 'hangar') o = [HANG_X - 3 + s.b * 7, 0.2 + ph * 4.5, -3.8 + s.c * 4.5, i % 3 ? [1, 0.8, 0.4] : [0.7, 0.75, 1], (0.12 + 0.2 * turbOn(t)) * Math.sin(Math.PI * ph), 0.004 + 0.005 * s.e];
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const bursts = [];
  if (set === 'rain') for (const s of GOLD_STEPS) if (t >= s.t && t < s.t + 0.7) bursts.push([s.t, s.mesh.position.clone(), 0.55, [1, 0.72, 0.01], [1, 0.95, 0.5]]);
  if (set === 'rain' && t >= EV.toca && t < EV.toca + 1.0) bursts.push([EV.toca, chest.clone(), 1.6, [1, 0.72, 0.01], [1, 0.9, 0]]);
  if (set === 'hangar') {
    if (t >= EV.impulso - 0.02 && t < EV.impulso + 0.9) bursts.push([EV.impulso - 0.02, V3(ENG_BTN.x, ENG_BTN.y + 0.1, ENG_BTN.z), 0.9, [1, 0.9, 0], [1, 1, 1]]);
    if (t >= EV.impulso + 0.1 && t < EV.impulso + 1.5) bursts.push([EV.impulso + 0.1, V3(TURB.x, TURB.y, TURB.z + 0.4), 3.0, [1, 0.72, 0.01], [1, 0.95, 0.5]]);
    if (t >= EV.deja && t < EV.deja + 1.0) bursts.push([EV.deja, chest.clone(), 1.8, [1, 0.72, 0.01], [1, 0.9, 0]]);
    if (t >= EV.sigueme && t < EV.sigueme + 1.0) bursts.push([EV.sigueme, chest.clone(), 2.0, [1, 0.9, 0.0], [0.93, 0.11, 0.09]]);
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
// ------------------------------------------------------------------ dibujos 2D (tinta negra, relleno crema, acentos rojo alarma / amarillo eléctrico / oro kintsugi)
// una polaroid de evidencia con un monito dibujado: 'run' (el atleta corriendo) o 'brief' (el empresario con su maletín)
function polaroid(x, y, rot, s, kind, cap, t, t0, tSub, sub) {
  if (t < t0) return null; const e = 1 + 0.6 * (1 - easeOut(prog(t, t0, t0 + 0.14)));
  ctx.save(); ctx.translate(x, y); ctx.scale(s * e, s * e); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(8,9,13,0.4)'; ctx.fillRect(-150 + 12, -175 + 14, 300, 350);
  ctx.fillStyle = PK.cream; ctx.fillRect(-150, -175, 300, 350); ctx.strokeStyle = PK.coal; ctx.lineWidth = 5; ctx.strokeRect(-150, -175, 300, 350);
  ctx.fillStyle = '#1a1a20'; ctx.fillRect(-128, -153, 256, 230);
  // el amanecer / la oficina
  const gr = ctx.createLinearGradient(0, -153, 0, 77); if (kind === 'run') { gr.addColorStop(0, '#2a1a40'); gr.addColorStop(1, '#FFB703'); } else { gr.addColorStop(0, '#101420'); gr.addColorStop(1, '#3a3e50'); } ctx.fillStyle = gr; ctx.fillRect(-128, -153, 256, 230);
  if (kind === 'run') { ctx.fillStyle = '#FFE600'; ctx.beginPath(); ctx.arc(60, 40, 34, Math.PI, 0); ctx.fill(); }
  else { ctx.fillStyle = '#FFE600'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) ctx.fillRect(-110 + i * 30, -130 + j * 40, 18, 26); }
  ctx.fillStyle = PK.coal; ctx.fillRect(-128, 60, 256, 17);
  // el monito
  ctx.strokeStyle = PK.cream; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const L = (pts) => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.stroke(); };
  if (kind === 'run') { ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.arc(-6, -86, 17, 0, 7); ctx.fill(); L([-12, -66, -22, -10]); L([-22, -10, 8, 20, 0, 58]); L([-22, -10, -46, 18, -70, 22]); L([-14, -56, 16, -40, 34, -58]); L([-14, -56, -40, -40, -54, -20]); }
  else { ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.arc(0, -88, 17, 0, 7); ctx.fill(); L([0, -68, 0, -10]); L([0, -10, -16, 58]); L([0, -10, 16, 58]); L([0, -56, -26, -20]); L([0, -56, 22, -26, 30, 4]); ctx.fillStyle = PK.coal; ctx.strokeStyle = PK.cream; ctx.lineWidth = 5; ctx.fillRect(18, 4, 44, 32); ctx.strokeRect(18, 4, 44, 32); }
  ctx.font = `900 34px ${SANS}`; ctx.letterSpacing = '0px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.coal; ctx.fillText(cap, 0, 125);
  if (t >= tSub) { const e2 = 1 + 0.8 * (1 - easeOut(prog(t, tSub, tSub + 0.1))); ctx.save(); ctx.translate(0, 0); ctx.scale(e2, e2); ctx.rotate(-0.12); ctx.font = `900 34px ${SANS}`; const w = ctx.measureText(sub).width + 30; ctx.fillStyle = PK.red; ctx.fillRect(-w / 2, -26, w, 52); ctx.strokeStyle = PK.coal; ctx.lineWidth = 4; ctx.strokeRect(-w / 2, -26, w, 52); ctx.fillStyle = PK.cream; ctx.fillText(sub, 0, 2); ctx.restore(); }
  // la chincheta
  ctx.fillStyle = PK.red; ctx.beginPath(); ctx.arc(0, -165, 14, 0, 7); ctx.fill(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  const R = 190 * s; return [x - R, y - R * 1.1, x + R, y + R * 1.1];
}
// un celular dibujado
function phoneIcon(x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); INK(6); ctx.fillStyle = PK.coal; rrect(ctx, -34, -60, 68, 120, 12); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#3a6aff'; ctx.fillRect(-26, -48, 52, 90); ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.arc(0, 51, 5, 0, 7); ctx.fill(); ctx.restore(); }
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
  const shk = set === 'black' ? 10 * pk(EV.exacto, 0.25)
    : set === 'flip1' ? 4 + 46 * pk(T.FLIP1, 0.5) + 16 * pk(EV.antes, 0.3) + 22 * pk(EV.empezar, 0.3) + 30 * pk(EV.despues, 0.45) + 14 * pk(EV.recompensa, 0.3) + 16 * pk(EV.hacerlo, 0.3)
    : 3 + 26 * pk(T.FLIP2, 0.3) + 14 * pk(EV.cinco, 0.3) + 18 * pk(EV.excusas, 0.3) + 14 * Math.max(pk(EV.uno, 0.3), pk(EV.dos, 0.3), pk(EV.tres, 0.3)) + 22 * pk(EV.celular, 0.35);
  ctx.save(); ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'black') {
    // «Exacto.» seco sobre negro puro
    fullBg('#000000');
    if (t >= EV.exacto - 0.03) {
      const e = 1 + 0.25 * (1 - easeOut(prog(t, EV.exacto - 0.03, EV.exacto + 0.1)));
      ctx.save(); ctx.translate(TEXT_X, 900); ctx.scale(e, e); ctx.rotate(-0.02); ctx.font = `italic 700 210px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const s = Math.min(1, 760 / ctx.measureText('Exacto.').width); ctx.scale(s, s); ctx.fillStyle = PK.cream; ctx.fillText('Exacto', -30, 0);
      const w = ctx.measureText('Exacto').width; ctx.fillStyle = PK.red; ctx.beginPath(); ctx.arc(w / 2 - 30 + 34, 52, 22, 0, 7); ctx.fill(); ctx.restore();
    }
  } else if (set === 'flip1') {
    // Póster Flip #1 rojo alarma: ¡LAS GANAS NO LLEGAN ANTES! — la flecha monumental ACCIÓN → MOTIVACIÓN; = RECOMPENSA; NO EL PERMISO
    fullBg(PK.red); halftone(860, 1500, 600, '8,9,13', 0.22); halftone(150, 300, 360, '255,230,0', 0.08);
    ctx.save(); ctx.globalAlpha = 0.08; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('ACCIÓN → GANAS · ACCIÓN → GANAS ·', ((q * 280 + t * 90) % 560) - 280, q * 125, 80, PK.coal); ctx.restore();
    const f = flipIn(t, T.FLIP1); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    BIG('¡LAS GANAS', TEXT_X, 290, 130, PK.cream, PK.coal, T.FLIP1 + 0.02, t, -0.03, 820);
    if (t >= EV.antes - 0.05) { ctx.save(); ctx.translate(TEXT_X, 415); ctx.rotate(0.02); ctx.fillStyle = PK.coal; ctx.fillRect(-400, -58, 800, 116); ctx.restore(); BIG('NO LLEGAN ANTES!', TEXT_X, 418, 88, PK.yellow, null, EV.antes - 0.05, t, 0.02, 760); }
    // ACCIÓN (amarillo) → flecha → MOTIVACIÓN (crema sobre negro)
    if (t >= EV.empezar - 0.05) { const e = 1 + 0.8 * (1 - easeOut(prog(t, EV.empezar - 0.05, EV.empezar + 0.1))); ctx.save(); ctx.translate(TEXT_X, 610); ctx.scale(e, e); ctx.rotate(-0.025); ctx.fillStyle = 'rgba(8,9,13,0.35)'; ctx.fillRect(-330 + 14, -82 + 14, 660, 164); ctx.fillStyle = PK.yellow; ctx.fillRect(-330, -82, 660, 164); ctx.strokeStyle = PK.coal; ctx.lineWidth = 9; ctx.strokeRect(-330, -82, 660, 164); txtC('ACCIÓN', 0, 6, 130, PK.coal, 900, '-4px'); ctx.restore(); }
    const au = easeOut(prog(t, EV.llegan2 - 0.1, EV.despues - 0.05));
    if (au > 0) { const y0 = 712, y1 = lerp(y0, 930, au); ctx.save(); ctx.translate(TEXT_X, 0); INK(12); ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.moveTo(-44, y0); ctx.lineTo(44, y0); ctx.lineTo(44, y1 - 70); ctx.lineTo(110, y1 - 70); ctx.lineTo(0, y1); ctx.lineTo(-110, y1 - 70); ctx.lineTo(-44, y1 - 70); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    if (t >= EV.despues - 0.05) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.despues - 0.05, EV.despues + 0.1))); ctx.save(); ctx.translate(TEXT_X, 1040); ctx.scale(e, e); ctx.rotate(0.02); ctx.fillStyle = 'rgba(8,9,13,0.35)'; ctx.fillRect(-400 + 14, -90 + 14, 800, 180); ctx.fillStyle = PK.coal; ctx.fillRect(-400, -90, 800, 180); ctx.strokeStyle = PK.cream; ctx.lineWidth = 6; ctx.strokeRect(-388, -78, 776, 156);
      ctx.font = `900 118px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s = Math.min(1, 720 / ctx.measureText('MOTIVACIÓN').width); ctx.scale(s, s); ctx.fillStyle = PK.cream; ctx.fillText('MOTIVACIÓN', 0, 8); ctx.letterSpacing = '0px'; ctx.restore(); }
    if (t >= EV.recompensa - 0.05) { const e = 1 + 0.6 * (1 - easeOut(prog(t, EV.recompensa - 0.05, EV.recompensa + 0.1))); ctx.save(); ctx.translate(TEXT_X + 60, 1215); ctx.scale(e, e); ctx.rotate(-0.03); ctx.fillStyle = PK.gold; ctx.fillRect(-300, -58, 600, 116); ctx.strokeStyle = PK.coal; ctx.lineWidth = 7; ctx.strokeRect(-300, -58, 600, 116); txtC('= RECOMPENSA', 0, 4, 70, PK.coal, 900, '0px'); ctx.restore(); }
    if (t >= EV.permiso - 0.05) { const e = 1 + 0.6 * (1 - easeOut(prog(t, EV.permiso - 0.05, EV.permiso + 0.1))); ctx.save(); ctx.translate(TEXT_X - 60, 1375); ctx.scale(e, e); ctx.rotate(0.025); ctx.fillStyle = PK.cream; ctx.fillRect(-300, -58, 600, 116); ctx.strokeStyle = PK.coal; ctx.lineWidth = 7; ctx.strokeRect(-300, -58, 600, 116); txtC('≠ PERMISO', 0, 4, 70, PK.coal, 900, '0px');
      if (t >= EV.hacerlo) strike(-280, 30, 280, -30, easeOut(prog(t, EV.hacerlo, EV.hacerlo + 0.15)), PK.coal, 18); ctx.restore(); }
    ctx.restore(); RESERVED.push([90, 190, 990, 1460]);
  } else if (set === 'flip2') {
    // Póster Flip #2 amarillo eléctrico y negro: el cronómetro 05:00 y la lista 1 · 5 MINUTOS / 2 · FUERA CELULAR / 3 · IMPULSO
    fullBg(PK.yellow); halftone(200, 1600, 560, '8,9,13', 0.1);
    ctx.save(); ctx.globalAlpha = 0.07; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('5 MIN · SIN EXCUSAS · 5 MIN ·', ((q * 280 + t * 60) % 560) - 280, q * 125, 80, PK.coal); ctx.restore();
    const f = flipIn(t, T.FLIP2); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    ctx.save(); ctx.translate(TEXT_X, 258); ctx.rotate(-0.015); ctx.fillStyle = PK.coal; ctx.fillRect(-390, -44, 780, 88); txtC('PROTOCOLO DE 5 MINUTOS', 0, 3, 50, PK.yellow, 900, '1px'); ctx.restore();
    // el cronómetro: 05:00 nítido; corre desde «cinco minutos»
    { const e = 1 + 0.5 * (1 - easeOut(prog(t, T.FLIP2 + 0.1, T.FLIP2 + 0.25))), left = Math.max(0, 300 - Math.max(0, t - EV.minutos)), mm = Math.floor(left / 60), ss = Math.floor(left % 60), txt = `0${mm}:${ss < 10 ? '0' : ''}${ss}`;
      ctx.save(); ctx.translate(TEXT_X, 505); ctx.scale(e, e);
      INK(10); ctx.fillStyle = PK.coal; ctx.fillRect(-46, -178, 92, 44); ctx.strokeRect(-46, -178, 92, 44); ctx.fillRect(250, -150, 60, 34);
      ctx.fillStyle = 'rgba(8,9,13,0.3)'; rrect(ctx, -380 + 14, -135 + 14, 760, 270, 60); ctx.fill();
      ctx.fillStyle = PK.coal; rrect(ctx, -380, -135, 760, 270, 60); ctx.fill(); ctx.strokeStyle = PK.cream; ctx.lineWidth = 6; rrect(ctx, -360, -115, 720, 230, 44); ctx.stroke();
      ctx.font = `bold 190px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(255,230,0,0.08)'; ctx.fillText('88:88', 0, 10); ctx.fillStyle = PK.yellow; ctx.shadowColor = PK.yellow; ctx.shadowBlur = 18; ctx.fillText(txt, 0, 10); ctx.shadowBlur = 0;
      ctx.restore(); }
    if (t >= EV.excusas - 0.05) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.excusas - 0.05, EV.excusas + 0.1))); stampMark(TEXT_X + 200, 680, 0.95 * e, -0.08, 1, 'SIN EXCUSAS', PK.red, true); }
    const ROWS = [['1 · 5 MINUTOS', EV.uno, EV.cinco2], ['2 · FUERA CELULAR', EV.dos, EV.celular], ['3 · IMPULSO', EV.tres, EV.seis]];
    ROWS.forEach(([s, q, ok], k) => {
      if (t < q - 0.05) return; const e = 1 + 0.6 * (1 - easeOut(prog(t, q - 0.05, q + 0.1))), y = 860 + k * 175;
      ctx.save(); ctx.translate(TEXT_X - 20, y); ctx.scale(e, e); ctx.rotate(k % 2 ? 0.012 : -0.012);
      ctx.fillStyle = 'rgba(8,9,13,0.3)'; ctx.fillRect(-360 + 12, -66 + 12, 720, 132); ctx.fillStyle = PK.coal; ctx.fillRect(-360, -66, 720, 132);
      ctx.font = `900 74px ${SANS}`; ctx.letterSpacing = '-2px'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const sc = Math.min(1, 560 / ctx.measureText(s).width); ctx.save(); ctx.translate(-330, 6); ctx.scale(sc, sc); ctx.fillStyle = PK.yellow; ctx.fillText(s, 0, 0); ctx.restore(); ctx.letterSpacing = '0px';
      if (t >= ok) { const u = easeOut(prog(t, ok, ok + 0.15)); ctx.save(); ctx.translate(290, 0); ctx.scale(u, u); ctx.fillStyle = k === 2 ? PK.gold : PK.red; ctx.beginPath(); ctx.arc(0, 0, 50, 0, 7); ctx.fill(); INK(8); ctx.strokeStyle = PK.cream; ctx.beginPath(); ctx.moveTo(-22, 2); ctx.lineTo(-6, 20); ctx.lineTo(24, -18); ctx.stroke(); ctx.restore(); }
      ctx.restore();
    });
    // el celular, tachado y fuera
    if (t >= EV.dos + 0.2 && t < EV.tres) { const out = easeIn(prog(t, EV.habitacion, EV.habitacion + 0.5)); phoneIcon(860 + 300 * out, 1240, 1.1); if (t >= EV.celular) { const u = easeOut(prog(t, EV.celular, EV.celular + 0.12)); strike(800 + 300 * out, 1170, 920 + 300 * out, 1310, u, PK.red, 20); strike(920 + 300 * out, 1170, 800 + 300 * out, 1310, u, PK.red, 20); } }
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
  if (set === 'bed') {
    // la sirena ilumina el sello [ SIN MUSA ]
    if (t >= EV.musa - 0.05 && t < EV.mirate - 0.1) { const e = 1 + 1.0 * (1 - easeOut(prog(t, EV.musa - 0.05, EV.musa + 0.1))); stampMark(TEXT_X, 340, 1.2 * e, -0.07, 1, '[ SIN MUSA ]', PK.red, true); R.push([110, 240, 970, 440]); }
    if (t >= EV.artista - 0.05 && t < EV.es1 - 0.1) { const r = topTag('ARTISTA DRAMÁTICO', PK.cream, PK.red, 330, EV.artista - 0.05, t, -0.02); if (r) R.push(r); }
    // las tarjetas editoriales en serif, apilándose
    if (t >= EV.es1 - 0.1 && t < EV.asi - 0.1) {
      const C = [['«no me siento inspirado»', EV.es1 - 0.05, 340, -0.035, -30], ['«vibra baja»', EV.es2 - 0.05, 480, 0.03, 60], ['«a que fluya»', EV.es3 - 0.05, 620, -0.02, -50]];
      C.forEach(([s, q, y, rot, dx]) => { excuseCard(TEXT_X + dx, y, s.length > 14 ? 720 : 480, s, rot, t, q, 1e9); if (t >= q) R.push([TEXT_X + dx - 380, y - 70, TEXT_X + dx + 380, y + 70]); });
    }
    if (t >= EV.igual - 0.05) { const e = 1 + 1.0 * (1 - easeOut(prog(t, EV.igual - 0.05, EV.igual + 0.1))); stampMark(TEXT_X, 330, 1.1 * e, -0.05, 1, 'TODO IGUAL', PK.red, true); R.push([110, 240, 970, 420]); }
  }
  if (set === 'interrog') {
    // las pruebas: el atleta y el empresario que no esperaban las ganas
    if (t < EV.chispa - 0.15) {
      const a = polaroid(330, 520, -0.07, 0.95, 'run', 'EL ATLETA', t, EV.atleta - 0.05, EV.entrenaba, 'SIN GANAS'); if (a) R.push(a);
      const b = polaroid(750, 560, 0.06, 0.95, 'brief', 'EL EMPRESARIO', t, EV.empresario - 0.05, EV.trabajaba, 'SIN GANAS'); if (b) R.push(b);
    }
    if (t >= EV.chispa - 0.05) { const e = 1 + 1.0 * (1 - easeOut(prog(t, EV.chispa - 0.05, EV.chispa + 0.1))); stampMark(TEXT_X, 330, 1.0 * e, -0.05, 1, 'NO ESPERARON LA CHISPA', PK.red, true); R.push([110, 250, 970, 410]); }
  }
  if (set === 'rain' && shotAt(t).key !== 'rFeet') {
    // la tarjeta dividida: AFICIONADO (si hay ganas, tachado) vs PROFESIONAL (cuando toca)
    const card = (x, q, top, bot, bg, fg) => { if (t < q - 0.05) return; const e = 1 + 0.6 * (1 - easeOut(prog(t, q - 0.05, q + 0.1))); ctx.save(); ctx.translate(x, 380); ctx.scale(e, e); ctx.rotate(x < TEXT_X ? -0.02 : 0.02); ctx.fillStyle = 'rgba(8,9,13,0.4)'; ctx.fillRect(-190 + 10, -100 + 12, 380, 200); ctx.fillStyle = bg; ctx.fillRect(-190, -100, 380, 200); ctx.strokeStyle = PK.coal; ctx.lineWidth = 7; ctx.strokeRect(-190, -100, 380, 200);
      ctx.font = `900 46px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; let s = Math.min(1, 340 / ctx.measureText(top).width); ctx.save(); ctx.scale(s, s); ctx.fillStyle = fg; ctx.fillText(top, 0, -42 / s); ctx.restore();
      ctx.font = `900 54px ${SANS}`; s = Math.min(1, 340 / ctx.measureText(bot).width); ctx.save(); ctx.scale(s, s); ctx.fillStyle = fg; ctx.fillText(bot, 0, 36 / s); ctx.restore(); ctx.restore(); R.push([x - 200, 270, x + 200, 490]); };
    card(330, EV.aficionados, 'AFICIONADO:', 'SI HAY GANAS', PK.cream, PK.coal);
    if (t >= EV.profesionales - 0.05) strike(160, 440, 500, 320, easeOut(prog(t, EV.profesionales - 0.05, EV.profesionales + 0.15)), PK.red, 18);
    card(748, EV.profesionales, 'PROFESIONAL:', 'CUANDO TOCA', PK.yellow, PK.coal);
    if (t >= EV.tengan - 0.05) { const e = 1 + 1.0 * (1 - easeOut(prog(t, EV.tengan - 0.05, EV.tengan + 0.1))); stampMark(TEXT_X, 600, 1.0 * e, -0.05, 1, 'CON GANAS O SIN GANAS', PK.gold, true); R.push([110, 520, 970, 680]); }
  }
  if (set === 'hangar') {
    if (t >= EV.impulso - 0.03 && t < EV.deja - 0.1) { const e = 1 + 1.0 * (1 - easeOut(prog(t, EV.impulso - 0.03, EV.impulso + 0.1))); stampMark(TEXT_X, 330, 1.1 * e, -0.05, 1, 'MINUTO 6: IMPULSO', PK.gold, true); R.push([110, 240, 970, 420]); }
    if (t >= EV.milagro - 0.05 && t < FINAL_TITLE_T() - 0.05) { const r = topTag('«MILAGRO EMOCIONAL»', PK.cream, PK.coal, 330, EV.milagro - 0.05, t, -0.02, true); if (r) R.push(r); }
  }
  return R.length ? R.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]) : null;
}
const FINAL_TITLE_T = () => EV.guarda - 0.1;
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { black: 'dark', flip1: 'red', flip2: 'yel' };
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
  if (set === 'flip1' || set === 'flip2' || set === 'black') return null;
  const idx = SUBS.findIndex((s) => t >= s.t0 && t < s.t1); if (idx < 0) return null;
  const b = SUBS[idx];
  const L = layoutSub(b), bg = bgOf(set, t), C = subColors(bg);
  const prefs = !FLAT[set] ? ['bottom', 'top', 'low', 'upper'] : ['bottom', 'top'];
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
// ------------------------------------------------------------------ el cierre: LA ACCIÓN CREA GANAS (crema) / MUÉVETE HOY (negro sobre amarillo eléctrico)
function finalTitle(t, fr) {
  const t0 = FINAL_TITLE_T(); if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 320); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 118px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s1 = Math.min(1, 800 / ctx.measureText('LA ACCIÓN').width); ctx.save(); ctx.scale(s1, s1);
  ctx.fillStyle = 'rgba(8,9,13,0.85)'; ctx.fillText('LA ACCIÓN', 7, -55 + 7); ctx.fillStyle = PK.cream; ctx.fillText('LA ACCIÓN', 0, -55);
  ctx.fillStyle = 'rgba(8,9,13,0.85)'; ctx.fillText('CREA GANAS', 7, 62 + 7); ctx.fillStyle = PK.cream; ctx.fillText('CREA GANAS', 0, 62); ctx.restore();
  ctx.letterSpacing = '0px'; ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 610); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = 'rgba(8,9,13,0.5)'; ctx.fillRect(-415 + 14, -95 + 14, 830, 190);
  ctx.fillStyle = PK.yellow; ctx.fillRect(-415, -95, 830, 190); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.strokeRect(-415, -95, 830, 190);
  ctx.font = `900 132px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 770 / ctx.measureText('MUÉVETE HOY').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.coal; ctx.fillText('MUÉVETE HOY', 0, 8);
  ctx.letterSpacing = '0px'; ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false, LAST_J = null;
const GRADE = { bed: '#f8f2ff', interrog: '#fbf8f0', rain: '#f2f4ff', hangar: '#fff8ec' };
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
  if (set === 'bed') { const p = S(V3(BED_X - 2.7, 2.35, B_WALL + 0.2)); if (p[2] < 1) hl.push([p[0], p[1], 380, '236,29,22', (t < EV.musa_e + 0.5 ? 0.25 : 0.1) * (0.4 + 0.6 * Math.abs(Math.sin(t * 4.2)))]); }
  if (set === 'interrog') { const p = S(V3(LAMP_P.x, LAMP_P.y - 0.2, LAMP_P.z)); if (p[2] < 1) hl.push([p[0], p[1], 340, '255,241,200', 0.22]); }
  if (set === 'hangar') { const p = S(TURB); if (p[2] < 1) hl.push([p[0], p[1], 620, '255,183,3', 0.06 + 0.4 * turbOn(t) + 0.3 * pulse(t, EV.impulso, 0.7)]); }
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
  for (const [tt, c] of [[EV.ambulancia, '236,29,22'], [EV.musa, '236,29,22'], [T.INT, '255,255,255'], [EV.exacto - 0.02, '245,240,232'], [T.FLIP1, '255,255,255'], [EV.despues, '255,230,0'], [T.RAIN, '30,40,120'], [EV.toca, '255,183,3'], [T.FLIP2, '8,9,13'], [T.HANG, '255,255,255'], [EV.impulso, '255,183,3'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr, LAST_J); if (o) RESERVED.push(o); }
  if (set === 'hangar' && t >= FINAL_TITLE_T() - 0.05) RESERVED.push([90, 190, 990, 760]);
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
