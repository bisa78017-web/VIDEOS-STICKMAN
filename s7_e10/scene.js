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

// ------------------------------------------------------------------ paleta T7 E10 (negro carbón, oro kintsugi, rojo fuego, papel crema, blanco relámpago)
// claves de color del póster: mag = rojo fuego, cyan = oro kintsugi (texto de acento), fire = oro kintsugi
const PK = { coal: '#08090C', mag: '#EC1D16', fire: '#FFB703', cyan: '#FFB703', violet: '#EC1D16', cream: '#F5F0E8', gold: '#FFB703', yellow: '#FFB703', red: '#EC1D16', green: '#FFB703', orange: '#EC1D16', blue: '#FFB703', lime: '#FFB703', turq: '#EC1D16', magenta: '#EC1D16', white: '#FFFFFF' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const SHOP_X = 0, HALL_X = 40, SITE_X = 80;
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


// T7 E10: el taller en penumbra con el haz de oro, el pasillo de las gradas vacías, la obra de la torre dorada en la sombra y el amanecer en la cima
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
// ================================================================== EL TALLER EN PENUMBRA: concreto, banco de trabajo, el tablero de herramientas, estantes y un único haz de oro
const SHOP_G = new THREE.Group(); scene.add(SHOP_G);
const SH_WALL = -2.6, HERO_SH = V3(SHOP_X, 0, 0);
let SHOP_BEAM = null;
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 12), stdM('#ffffff', { map: tiled(T_STONE, 6, 4), color: col('#3a3634'), roughness: 0.85 })); floor.rotation.x = -Math.PI / 2; floor.position.set(SHOP_X, 0, -1); SHOP_G.add(floor);
  const wallM = stdM('#ffffff', { map: tiled(T_WALL, 6, 2), color: col('#1e1a18') });
  box(SHOP_G, wallM, SHOP_X - 8, SHOP_X + 8, 0, 4.2, SH_WALL - 0.2, SH_WALL); box(SHOP_G, wallM, SHOP_X - 5.2, SHOP_X - 5.0, 0, 4.2, SH_WALL, 2.5); box(SHOP_G, stdM('#0a0908'), SHOP_X - 8, SHOP_X + 8, 4.2, 4.3, SH_WALL - 0.2, 3);
  // vigas del techo y la lámpara colgante apagada
  for (let i = -3; i <= 3; i++) box(SHOP_G, stdM('#14110f', { roughness: 0.7 }), SHOP_X + i * 1.6 - 0.08, SHOP_X + i * 1.6 + 0.08, 3.95, 4.2, SH_WALL, 2.5);
  // el tablero de herramientas
  box(SHOP_G, stdM('#3a2c1e', { roughness: 0.8 }), SHOP_X - 3.6, SHOP_X - 1.0, 1.2, 2.7, SH_WALL, SH_WALL + 0.04);
  const tm = stdM('#8a8a92', { metalness: 0.8, roughness: 0.35 });
  for (let i = 0; i < 7; i++) { const x = SHOP_X - 3.4 + i * 0.36; rod(SHOP_G, tm, V3(x, 1.5 + 0.2 * (i % 3), SH_WALL + 0.07), V3(x + 0.04 * (i % 2 ? 1 : -1), 2.3 + 0.15 * (i % 2), SH_WALL + 0.07), 0.018 + 0.01 * (i % 2), 6); box(SHOP_G, stdM(i % 3 ? '#2a2420' : '#EC1D16'), x - 0.05, x + 0.05, 2.25 + 0.15 * (i % 2), 2.42 + 0.15 * (i % 2), SH_WALL + 0.04, SH_WALL + 0.1); }
  // el banco de trabajo con planos, la sierra y una caja de clavos
  const wd = stdM('#4a3424', { roughness: 0.6 });
  box(SHOP_G, wd, SHOP_X - 3.7, SHOP_X - 0.9, 0.86, 0.94, SH_WALL + 0.1, SH_WALL + 0.85); for (const x of [-3.6, -1.0]) for (const z of [0.15, 0.8]) box(SHOP_G, wd, SHOP_X + x - 0.04, SHOP_X + x + 0.04, 0, 0.86, SH_WALL + z - 0.04, SH_WALL + z + 0.04);
  box(SHOP_G, wd, SHOP_X - 3.65, SHOP_X - 0.95, 0.25, 0.3, SH_WALL + 0.12, SH_WALL + 0.83);
  plane(SHOP_G, flatTex((g, w, h) => { g.fillStyle = '#1E4A8A'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(245,240,232,0.7)'; g.lineWidth = 3; for (let k = 0; k < 6; k++) g.strokeRect(20 + k * 30, 20 + k * 12, 200 - k * 40, 120 - k * 18); }, 256, 170), 0.9, 0.6, SHOP_X - 2.3, 0.945, SH_WALL + 0.5, 0, false).rotation.x = -Math.PI / 2;
  box(SHOP_G, stdM('#c8c8d0', { metalness: 0.8, roughness: 0.3 }), SHOP_X - 1.6, SHOP_X - 1.1, 0.94, 0.96, SH_WALL + 0.3, SH_WALL + 0.45);
  // estantes con cajas y botes
  for (let s = 0; s < 4; s++) { box(SHOP_G, wd, SHOP_X + 1.4, SHOP_X + 3.6, 0.4 + s * 0.65, 0.44 + s * 0.65, SH_WALL, SH_WALL + 0.45); for (let k = 0; k < 5; k++) box(SHOP_G, stdM(['#6a4a2a', '#2a2a30', '#8a6a3a', '#EC1D16', '#3a2c1e'][(k + s) % 5], { roughness: 0.8 }), SHOP_X + 1.5 + k * 0.42, SHOP_X + 1.82 + k * 0.42, 0.44 + s * 0.65, 0.66 + s * 0.65 - (k % 2) * 0.06, SH_WALL + 0.05, SH_WALL + 0.4); }
  for (const x of [1.4, 3.6]) box(SHOP_G, wd, SHOP_X + x - 0.03, SHOP_X + x + 0.03, 0, 2.6, SH_WALL, SH_WALL + 0.45);
  // tablones apoyados, un caballete y virutas
  for (let k = 0; k < 4; k++) { const m = box(SHOP_G, stdM('#7a5a3a', { roughness: 0.7 }), -0.06, 0.06, 0, 2.4, -0.11, 0.11); m.position.set(SHOP_X + 4.3 + k * 0.18, 0, SH_WALL + 0.3); m.rotation.z = 0.12; }
  for (const x of [2.0, 3.0]) { box(SHOP_G, wd, SHOP_X + x - 0.04, SHOP_X + x + 0.04, 0, 0.62, 0.6, 0.68); } box(SHOP_G, wd, SHOP_X + 1.9, SHOP_X + 3.1, 0.62, 0.68, 0.55, 0.73);
  for (let k = 0; k < 30; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), stdM('#c8a070', { roughness: 1 })); m.position.set(SHOP_X - 2.6 + Math.sin(k * 7.1) * 0.9, 0.01, SH_WALL + 1.1 + Math.cos(k * 3.3) * 0.4); m.scale.y = 0.3; SHOP_G.add(m); }
  // el cartel pintado a mano
  plane(SHOP_G, labelTex([{ t: 'AQUÍ NO HAY', size: 64, y: 90, c: '#F5F0E8' }, { t: 'PÚBLICO', size: 110, y: 200, c: '#FFB703' }], 512, 260, { bg: '#14110f' }), 1.3, 0.66, SHOP_X - 0.2, 2.75, SH_WALL + 0.02, 0, false);
  SHOP_BEAM = beam(SHOP_G, '#FFB703');
}
const shKey = new THREE.SpotLight(col('#ffcf70'), 0, 9, 0.32, 0.5, 1.2); shKey.position.set(SHOP_X + 0.3, 4.1, 0.6); shKey.target.position.set(SHOP_X, 0.8, 0); SHOP_G.add(shKey, shKey.target);
const shFill = plight(SHOP_G, '#2a2440', 0, 10, SHOP_X - 2, 2.5, 2.5), shRim = plight(SHOP_G, '#FFB703', 0, 6, SHOP_X - 1.2, 2.2, -1.2);
// ================================================================== EL PASILLO DE LAS GRADAS VACÍAS: piso pulido, cinco filas de gradas con asientos rojos, el marcador APLAUSOS 0, luces de techo,
// burbujas «0 LIKES» flotando y la alfombra roja enrollada en el camino
const HALL_G = new THREE.Group(); scene.add(HALL_G);
const HALL_X0 = HALL_X - 7.2, HALL_Z = 0, CARPET_X = HALL_X - 7.2 + 12.75;
const BUBBLES = []; let CARPET = null;
const MOCKS = [[HALL_X - 4.2, 1], [HALL_X - 2.4, 2], [HALL_X + 0.4, 1], [HALL_X + 2.2, 3], [HALL_X + 4.6, 2], [HALL_X + 6.5, 1]];   // [x, fila]
const GR_Z0 = -1.6, GR_DZ = 0.75, GR_DY = 0.45;
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), stdM('#2a2624', { roughness: 0.25, metalness: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.position.set(HALL_X, 0, -2); HALL_G.add(floor);
  // la franja del camino
  box(HALL_G, stdM('#3a3430', { roughness: 0.5 }), HALL_X - 14, HALL_X + 14, 0, 0.004, -0.5, 0.5);
  for (let k = -14; k <= 14; k += 2) box(HALL_G, stdM('#FFB703', { roughness: 0.6 }), HALL_X + k, HALL_X + k + 0.9, 0.004, 0.006, 0.47, 0.5);
  // las gradas: cinco filas escalonadas, asientos rojos vacíos
  const conc = stdM('#ffffff', { map: tiled(T_STONE, 8, 1), color: col('#4a4644'), roughness: 0.85 });
  for (let r = 0; r < 5; r++) {
    const z0 = GR_Z0 - r * GR_DZ, y = (r + 1) * GR_DY; box(HALL_G, conc, HALL_X - 14, HALL_X + 14, 0, y, z0 - GR_DZ, z0);
    for (let k = 0; k < 34; k++) { const x = HALL_X - 13.2 + k * 0.8; box(HALL_G, stdM('#8a1410', { roughness: 0.6 }), x - 0.22, x + 0.22, y, y + 0.08, z0 - 0.55, z0 - 0.15); box(HALL_G, stdM('#6a0e0c', { roughness: 0.6 }), x - 0.22, x + 0.22, y + 0.08, y + 0.5, z0 - 0.6, z0 - 0.52); }
  }
  box(HALL_G, stdM('#1a1716'), HALL_X - 14, HALL_X + 14, 0, 4.6, GR_Z0 - 5 * GR_DZ - 0.3, GR_Z0 - 5 * GR_DZ);
  // el marcador APLAUSOS 0 y los neones apagados
  plane(HALL_G, labelTex([{ t: 'APLAUSOS', size: 90, y: 110, c: '#F5F0E8' }, { t: '0', size: 200, y: 300, c: '#EC1D16', shadow: '#EC1D16', blur: 30 }], 512, 380, { bg: '#08090C' }), 2.2, 1.63, HALL_X + 1.0, 3.75, GR_Z0 - 5 * GR_DZ + 0.02, 0, true);
  box(HALL_G, metalM, HALL_X - 0.15, HALL_X + 2.15, 2.85, 2.93, GR_Z0 - 5 * GR_DZ, GR_Z0 - 5 * GR_DZ + 0.1);
  neonSign(HALL_G, 'FANS', HALL_X - 5.5, 3.7, GR_Z0 - 5 * GR_DZ + 0.05, 2.0, 0.6, '#5a2a2a', 150);
  neonSign(HALL_G, 'VIP', HALL_X + 7.0, 3.7, GR_Z0 - 5 * GR_DZ + 0.05, 1.4, 0.55, '#5a2a2a', 150);
  // luces de techo
  for (let k = -6; k <= 6; k++) { box(HALL_G, stdM('#1a1a20', { metalness: 0.6 }), HALL_X + k * 2 - 0.35, HALL_X + k * 2 + 0.35, 4.5, 4.56, -0.2, 0.2); glowSprite(HALL_G, HALL_X + k * 2, 4.45, 0, 1.0, '#fff0d0', 0.35); }
  // la alfombra roja enrollada (eje a lo largo de z)
  { const g = new THREE.Group(); g.position.set(CARPET_X, 0.2, 0.05); HALL_G.add(g); const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.3, 24), stdM('#b0101a', { roughness: 0.8 })); roll.rotation.x = Math.PI / 2; g.add(roll);
    for (const s of [-1, 1]) { const end = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.2, 24, 3), stdM('#7a0a10', { roughness: 0.9, side: THREE.DoubleSide })); end.position.z = s * 0.651; g.add(end); for (let k = 1; k < 5; k++) { const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.04 * k, 0.004, 4, 24), stdM('#d8b060')); r2.position.z = s * 0.652; g.add(r2); } }
    CARPET = { g, z0: 0.05 }; }
  // las burbujas «0 LIKES»
  const likeTex = flatTex((g, w, h) => { g.fillStyle = '#EC1D16'; g.beginPath(); g.ellipse(w / 2, h / 2 - 10, w / 2 - 8, h / 2 - 22, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(w / 2 - 20, h - 40); g.lineTo(w / 2, h - 4); g.lineTo(w / 2 + 14, h - 42); g.fill();
    g.fillStyle = '#F5F0E8'; const s = 26, cx = 72, cy = h / 2 - 12; g.beginPath(); g.moveTo(cx, cy + s); g.bezierCurveTo(cx - s * 2, cy - s * 0.4, cx - s * 0.6, cy - s * 1.6, cx, cy - s * 0.5); g.bezierCurveTo(cx + s * 0.6, cy - s * 1.6, cx + s * 2, cy - s * 0.4, cx, cy + s); g.fill();
    g.font = '900 64px "DejaVu Sans"'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('0 LIKES', 118, h / 2 - 8); }, 400, 180);
  for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.45), new THREE.MeshBasicMaterial({ map: likeTex, transparent: true, toneMapped: false, depthWrite: false })); const x = HALL_X - 9 + k * 1.6, y = 2.0 + 0.9 * ((k * 7) % 3) / 2, z = -0.9 - 0.7 * (k % 3); m.position.set(x, y, z); HALL_G.add(m); BUBBLES.push({ m, x, y, z, k }); }
}
const hlKey = new THREE.DirectionalLight(col('#fff0d8'), 0); hlKey.position.set(HALL_X + 4, 8, 7); hlKey.target.position.set(HALL_X, 0, -1); HALL_G.add(hlKey, hlKey.target);
const hlRed = plight(HALL_G, '#EC1D16', 0, 12, HALL_X + 1, 3.2, -3.5), hlFill = plight(HALL_G, '#3a3050', 0, 14, HALL_X, 3, 3);

// ================================================================== LA OBRA EN LA SOMBRA: la torre escalonada de 90 bloques dorados que se enciende entera; el amanecer en la cima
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
  for (let L = 0; L < PYR_L; L++) { const n = 13 - L; for (let j = 0; j < n; j++) { const x = PYR_X + (j - (n - 1) / 2) * BW, y = L * BH + BH / 2; const lab = '';
    const m = new THREE.Mesh(new THREE.BoxGeometry(BW - 0.03, BH - 0.025, BD), [matOf(''), matOf(''), matOf(''), matOf(''), matOf(lab), matOf('')]); m.position.set(x, y, PYR_Z); SITE_G.add(m); PYR.push({ m, x, y, k, L }); k++; } }
  SITE_G.userData.pyrGlow = glowSprite(SITE_G, PYR_X, 1.8, PYR_Z + 0.6, 9, '#FFB703', 0);
  // el letrero de neón 90 DÍAS (placa al pie de la pirámide) y el cartel de obra
  SIGN90 = neonSign(SITE_G, 'EN SILENCIO', PYR_X, 0.62, PYR_Z + 1.25, 2.0, 0.5, '#FFE600', 170); rod(SITE_G, metalM, V3(PYR_X - 0.8, 0, PYR_Z + 1.24), V3(PYR_X - 0.8, 0.4, PYR_Z + 1.24), 0.02, 6); rod(SITE_G, metalM, V3(PYR_X + 0.8, 0, PYR_Z + 1.24), V3(PYR_X + 0.8, 0.4, PYR_Z + 1.24), 0.02, 6);
  { const x = SITE_X - 4.6, z = -0.9; for (const s of [-0.7, 0.7]) rod(SITE_G, stdM('#c8c0b0', { metalness: 0.5 }), V3(x + s, 0, z), V3(x + s, 1.9, z), 0.03, 6);
    plane(SITE_G, labelTex([{ t: 'OBRA EN', size: 74, y: 80, c: '#08080D' }, { t: 'CONSTRUCCIÓN', size: 74, y: 170, c: '#08080D' }, { t: 'sin público', size: 50, y: 262, c: '#EC1D16' }], 640, 320, { bg: '#F5F0E8' }), 1.5, 0.75, x, 1.45, z + 0.04, 0, false);
    for (let i = 0; i < 6; i++) box(SITE_G, stdM(i % 2 ? '#FFE600' : '#08080D'), x - 0.75 + i * 0.25, x - 0.5 + i * 0.25, 0.98, 1.05, z + 0.03, z + 0.06); }
  // EL PALÉ con los bloques que esperan (el héroe agarra el de arriba)
  box(SITE_G, stdM('#8a6a4a', { roughness: 0.9 }), PAL_X - 0.45, PAL_X + 0.45, 0, PAL_H, PAL_Z - 0.4, PAL_Z + 0.4); for (const dz of [-0.28, 0, 0.28]) box(SITE_G, stdM('#6a4a2a'), PAL_X - 0.47, PAL_X + 0.47, 0.03, 0.08, PAL_Z + dz - 0.06, PAL_Z + dz + 0.06);
  const pm = stdM('#ffffff', { map: plainT, emissive: col('#ffb703'), emissiveIntensity: 0.55, emissiveMap: plainT, roughness: 0.4, metalness: 0.3 });
  for (const [dx, dz, l] of [[-0.16, -0.18, 0], [0.16, -0.18, 0], [-0.16, 0.2, 0], [0.16, 0.2, 0], [0, -0.18, 1]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.36), pm); m.position.set(PAL_X + dx, PAL_H + 0.16 + l * 0.33, PAL_Z + dz); SITE_G.add(m); PAL_BLOCKS.push(m); }
  BLOCK_C = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.36), pm); SITE_G.add(BLOCK_C); BLOCK_C.userData.glow = glowSprite(SITE_G, 0, 0, 0, 1.2, '#FFE600', 0.5);
  { const t2 = blockTexOf('CIMA', 77), hm = stdM('#ffffff', { map: t2, emissive: col('#ffb703'), emissiveIntensity: 0.7, emissiveMap: t2, roughness: 0.4, metalness: 0.3 });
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

const T = { END: 87.2, HALL: 7.65, EYES: 23.3, FLIP1: 32.4, SITE: 42.85, FLIP2: 60.1, TOP: 77.3 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['shop', 0], ['hall', 'HALL'], ['eyes', 'EYES'], ['flip1', 'FLIP1'], ['site', 'SITE'], ['flip2', 'FLIP2'], ['top', 'TOP']];
function setAt(t) { let s = 'shop'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { flip1: 1, flip2: 1 };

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
  sitStretchUp: { lean: -6, head: -20, ua_l: 168, fa_l: 8, ua_r: 172, fa_r: 4, th_l: 86, sh_l: -84, th_r: 82, sh_r: -80 },
  sitReach: { lean: 40, head: 20, ua_l: 70, fa_l: 4, ua_r: 74, fa_r: 2, th_l: 86, sh_l: -84, th_r: 82, sh_r: -80 },
  sitTwist: { lean: 4, head: -6, ua_l: 120, fa_l: 60, ua_r: 30, fa_r: 110, th_l: 86, sh_l: -84, th_r: 82, sh_r: -80 },
  point: { lean: 6, head: -2, ua_l: 12, fa_l: 22, ua_r: 88, fa_r: 2, th_l: -10, sh_l: 0, th_r: 12, sh_r: 0 },
  pointLean: { lean: 18, head: 6, ua_l: 18, fa_l: 30, ua_r: 84, fa_r: 0, th_l: -16, sh_l: 0, th_r: 18, sh_r: -4 },
  kickBooks: { lean: -14, head: 8, ua_l: 60, fa_l: 30, ua_r: -40, fa_r: 20, th_l: -10, sh_l: 0, th_r: 72, sh_r: -6 },
  crouchSet: { lean: 34, head: -10, ua_l: -30, fa_l: 40, ua_r: 40, fa_r: 50, th_l: 30, sh_l: -70, th_r: -10, sh_r: -40 },
  glassPress: { lean: 4, head: 4, ua_l: 40, fa_l: 60, ua_r: 44, fa_r: 56, th_l: -4, sh_l: 0, th_r: 6, sh_r: 0 },
  halfSmile: { lean: -2, head: -8, ua_l: 6, fa_l: 16, ua_r: -4, fa_r: 14, th_l: -6, sh_l: 0, th_r: 8, sh_r: 0 },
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
// ------------------------------------------------------------------ coreografía del héroe (T7 E10): en el taller en penumbra, bajo el único haz de oro, media sonrisa; camina de perfil por el pasillo de las
// gradas vacías (los grises se ríen y lo señalan) y aparta de un manotazo la alfombra roja enrollada; los ojos se le encienden de oro; en la obra en la sombra agarra el bloque, se levanta y lo alza
// mientras la torre de 90 bloques crece y se enciende entera; en la cima, al amanecer, alza el puño
const HALLW = { plan: null };
const HALL_STRIDE = 0.55;
let HALL_END = 0;
function buildPlans() {
  HALLW.plan = walkPlan(EV.steps.hall, HALL_X0, HALL_STRIDE, () => 0, true); HALL_END = HALLW.plan.FE[HALLW.plan.FE.length - 1].t + 0.1;
  buildShots();
}
const HALL_STOP = () => hipOf(HALLW.plan, HALL_END).x;
const GRAB = () => EV.presion - 0.05, UP0 = () => EV.trabaja - 0.3;
// brillo dorado: el haz del taller (tenue), los ojos que se encienden, las manos que construyen, la cima
function kin(t) {
  if (t < T.HALL) return 0.18;
  if (t >= T.EYES && t < T.FLIP1) return 0.15 + 0.25 * smooth(prog(t, EV.escuchame - 0.2, EV.escuchame + 0.6)) + 0.55 * smooth(prog(t, EV.ganar2 - 0.4, EV.ganar2 + 0.2));
  if (t >= T.SITE && t < T.FLIP2) return 0.25 * smooth(prog(t, GRAB(), GRAB() + 0.3)) + 0.5 * smooth(prog(t, EV.luz - 0.2, EV.luz + 0.4));
  if (t >= T.TOP) return 0.7 + 0.3 * smooth(prog(t, EV.sigueme - 0.2, EV.sigueme + 0.4));
  return 0;
}
// los ojos de oro
function eyeGlow(t, set) {
  if (set === 'eyes') return 0.25 * smooth(prog(t, EV.escuchame - 0.3, EV.escuchame + 0.4)) + 0.75 * smooth(prog(t, EV.ganar2 - 0.4, EV.ganar2 + 0.2));
  if (set === 'site') return 0.3 + 0.7 * smooth(prog(t, EV.luz - 0.2, EV.luz + 0.3));
  if (set === 'top') return 1;
  if (set === 'shop') return 0.25 * smooth(prog(t, EV.estorba - 0.2, EV.estorba + 0.2));
  return 0;
}
const crackAt = (t) => (t >= T.EYES && t < T.FLIP1 ? smooth(prog(t, EV.ganar2 - 0.3, EV.ganar2 + 0.5)) : t >= T.SITE && t < T.FLIP2 ? smooth(prog(t, GRAB(), GRAB() + 0.5)) : t >= T.TOP ? 1 : 0);
const ACT0 = () => ({ carry: 0, carryUp: 0, fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0, grey: 0 });
function seqPose(t, L, f = 0.22) {
  let p = breathe(PS[L[0][1]], t, 0.4), fs = L[0][2] || 1;
  for (let k = 1; k < L.length; k++) { const [t0, n, s] = L[k]; if (t < t0 - f) break; p = mix(p, breathe(PS[n], t, 0.4), smooth(prog(t, t0 - f, t0))); if (t >= t0 - f * 0.5 && s) fs = s; }
  return { p, fs };
}
// el bloque del palé (agarre por la cara izquierda)
const PAL_TOP = () => V3(PAL_X, PAL_H + 0.16 + 0.33, PAL_Z - 0.18);
// la alfombra roja: el manotazo la manda a rodar contra las gradas
const CARPET_T = () => EV.alfombra - 0.05;
const TOP_X = () => PYR_X - BW / 2 - 0.02;
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = 0;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'shop') {
    // bajo el haz de oro, media sonrisa; «¡te estorba menos!»: aprieta los puños; «trabajas»: se arremanga
    x = HERO_SH.x; z = HERO_SH.z;
    p = seqPose(t, [[0, 'halfSmile'], [EV.estorba - 0.1, 'fists'], [EV.trabajas + 0.1, 'warmHands']], 0.2).p;
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.13, 0.13);
    r.mood = t >= EV.estorba - 0.1 ? 'fierce' : 'smug';
  } else if (set === 'hall') {
    z = HALL_Z;
    if (t < HALLW.plan.FE[0].t - 0.45) { x = HALL_X0; p = breathe(PS.stand, t, 0.4); y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = 'focus'; }
    else if (t < HALL_END) {
      const o = walkActor(r, HALLW.plan, t, PS.walkProud, z); x = o.x; y = o.y; p = o.p; r.mood = t >= EV.rie ? 'focus' : 'calm';
      // el manotazo a la alfombra (sólo los brazos)
      const sw = win(t, CARPET_T() - 0.3, CARPET_T() + 0.35, 0.18);
      if (sw > 0) p = { ...p, ua_r: lerp(p.ua_r, PS.swat.ua_r, sw), fa_r: lerp(p.fa_r, PS.swat.fa_r, sw), lean: p.lean + 6 * sw, head: lerp(p.head, 14, sw) };
      if (sw > 0.3) r.mood = 'fierce';
    } else { x = HALL_STOP(); p = seqPose(t, [[HALL_END, 'heroStand'], [EV.nada - 0.15, 'halfSmile']], 0.2).p; y = supportDepth(p) + 0.02; plant(x, 0, z, -0.15, 0.15); r.mood = 'smug'; }
  } else if (set === 'eyes') {
    // parado al final del pasillo; los ojos se encienden
    x = HALL_STOP(); z = HALL_Z;
    p = seqPose(t, [[T.EYES, 'halfSmile'], [EV.obligacion - 0.1, 'point'], [EV.cabeza - 0.1, 'tapHead'], [EV.sabes - 0.1, 'heroStand'], [EV.ganar2 - 0.2, 'fists']], 0.2).p;
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.14, 0.14);
    r.mood = t >= EV.ganar2 - 0.2 ? 'fierce' : t >= EV.sabes - 0.1 ? 'focus' : 'smug';
  } else if (set === 'site') {
    // de rodillas en el palé: agarra el bloque; se levanta con él; lo alza sobre la cabeza mientras se apila la torre
    const g0 = GRAB(), u0 = UP0(), bp = PAL_TOP(); x = PAL_X - 0.58; z = bp.z; r.fs = 1;
    if (t < u0) {
      const gr = smooth(prog(t, g0 - 0.6, g0)), lift = smooth(prog(t, g0 + 0.15, u0)) * 0.05; p = mix(breathe(PS.kneel, t, 0.25), breathe(PS.kneelGrip, t, 0.25), gr);
      r.ikW.push({ side: 'r', amt: gr, w: V3(bp.x - 0.15, bp.y + 0.1 + lift, bp.z) }, { side: 'l', amt: gr, w: V3(bp.x - 0.15, bp.y - 0.08 + lift, bp.z) });
      y = supportDepth(p) + 0.02; r.mood = t >= g0 ? 'fierce' : 'focus';
    } else {
      const u = smooth(prog(t, u0, u0 + 0.45)), up = smooth(prog(t, u0 + 0.35, u0 + 0.8));
      p = mix(mix(PS.kneelGrip, breathe(PS.carryChest, t, 0.3), u), breathe(PS.lift, t, 0.3), up);
      y = lerp(supportDepth(PS.kneelGrip), supportDepth(PS.carryChest), u) + 0.02; plant(x, 0, z, -0.13, 0.13); r.mood = up > 0.5 ? (t >= EV.luz ? 'proud' : 'fierce') : 'fierce'; r.carryUp = up;
    }
    r.carry = 1; r.pull = 0.3;
  } else if (set === 'top') {
    // en la cima de la torre, al amanecer: de pie; «ruido»: el pecho; «sígueme»: el puño
    x = TOP_X(); z = PYR_Z; r.fs = 1;
    p = seqPose(t, [[T.TOP, 'heroStand'], [EV.exito - 0.1, 'halfSmile'], [EV.ruido - 0.15, 'chest'], [EV.guarda - 0.2, 'heroStand'], [EV.sigueme - 0.2, 'fistUp']], 0.2).p;
    y = TOP_Y + supportDepth(p) + 0.02; plant(x, TOP_Y, z, -0.1, 0.1);
    r.mood = t >= EV.sigueme - 0.2 ? 'fierce' : t >= EV.exito ? 'proud' : 'serene';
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

// ------------------------------------------------------------------ el mundo de cada decorado
const BLK_T = (k) => EV.blocks[k];
const builtN = (t, set) => (set === 'top' ? 90 : set === 'site' ? EV.blocks.filter((q) => t >= q).length : 0);
const LUZ = (t, set) => (set === 'top' ? 1 : set === 'site' ? smooth(prog(t, EV.luz - 0.15, EV.luz + 0.35)) : 0);
const CIMA_REST = () => V3(PYR_X + BW / 2, TOP_Y + BH / 2, PYR_Z);
function updateWorld(t, set) {
  const site = set === 'site' || set === 'top', hall = set === 'hall' || set === 'eyes';
  SHOP_G.visible = set === 'shop'; HALL_G.visible = hall; SITE_G.visible = site;
  if (set === 'shop') aimBeam(SHOP_BEAM, V3(SHOP_X + 0.25, 4.15, 0.5), V3(SHOP_X, 0, 0), 0.85, 0.14 + 0.05 * pulseOn(t, EV.estorba, 0.6));
  if (hall) {
    // las burbujas «0 LIKES» aparecen con «gusta» y flotan
    for (const B of BUBBLES) {
      const t0 = EV.gusta - 0.1 + 0.09 * B.k, on = set === 'eyes' ? 1 : smooth(prog(t, t0, t0 + 0.15)), pop = 1 + 0.35 * pulseOn(t, t0 + 0.15, 0.2);
      B.m.visible = on > 0.01; B.m.scale.setScalar(Math.max(0.01, on) * pop); B.m.position.set(B.x + 0.05 * Math.sin(t * 0.8 + B.k), B.y + 0.08 * Math.sin(t * 1.3 + B.k * 2), B.z); B.m.quaternion.copy(camera.quaternion);
      B.m.material.opacity = set === 'eyes' ? 0.45 : 0.95;
    }
    // la alfombra roja enrollada: el manotazo la manda rodando contra las gradas
    const u = clamp(prog(t, CARPET_T(), CARPET_T() + 0.75)), e = easeOut(u), g = CARPET.g;
    g.position.set(CARPET_X + 0.35 * e, 0.2 + 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - u), lerp(CARPET.z0, -1.38, e));
    g.rotation.set(-7 * e, 0.6 * e, 0);
  }
  if (site) {
    // la torre de los 90 bloques: cada bloque cae en su lugar en la sombra; con «luz» se enciende entera
    PYR.forEach((b) => { const t0 = BLK_T(b.k); if (set === 'top') { b.m.visible = true; b.m.position.y = b.y; b.m.scale.setScalar(1); return; }
      b.m.visible = t >= t0 - 0.12; if (!b.m.visible) return; const u = clamp((t - (t0 - 0.12)) / 0.12); b.m.position.y = b.y + 0.9 * (1 - u * u); b.m.scale.setScalar(1 + 0.12 * pulseOn(t, t0, 0.15)); });
    const L = LUZ(t, set), M = PYR[0].m.material[0];
    M.emissiveIntensity = 0.04 + 1.0 * L + 0.6 * pulseOn(t, EV.luz, 0.5) * (set === 'site' ? 1 : 0); M.color.setScalar(0.32 + 0.68 * L);
    SITE_G.userData.pyrGlow.material.opacity = 0.03 + 0.55 * L;
    SIGN90.material.opacity = set === 'top' ? 1 : L > 0 ? (t < EV.luz + 0.3 ? (Math.floor(t * 30) % 2 ? 1 : 0.2) : 1) : 0.06; SIGN90.material.transparent = true;
    // el amanecer sólo en la cima
    const sunU = set === 'top' ? smooth(prog(t, T.TOP - 0.5, EV.ruido + 0.5)) : 0;
    const [sun, s1, s2] = SITE_G.userData.sun; const sy = set === 'top' ? lerp(1, 6, sunU) : -30; sun.position.y = sy; s1.position.y = sy; s2.position.y = sy - 1; s1.material.opacity = 0.3 + 0.3 * sunU + 0.3 * pulseOn(t, EV.ruido, 0.8); s2.material.opacity = 0.12 + 0.12 * sunU;
    const rays = SITE_G.userData.rays; rays.position.y = sy; rays.rotation.z = t * 0.03; rays.material.opacity = set === 'top' ? (0.45 + 0.1 * Math.sin(t * 1.3)) * sunU + 0.3 * pulseOn(t, EV.ruido, 0.8) : 0; rays.material.transparent = true;
    SITE_G.userData.blink.forEach(([b, gl], k) => { const on = Math.floor(t * 2 + k * 0.5) % 2; b.visible = !!on; gl.material.opacity = on ? 0.6 : 0; });
    // el palé: el bloque de arriba se va a las manos
    PAL_BLOCKS[4].visible = !(set === 'site' && t >= GRAB()); PAL_BLOCKS.forEach((m) => { if (set === 'top') m.visible = true; });
    BLOCK_C.visible = false; BLOCK_C.userData.glow.material.opacity = 0;
    BLOCK_HOY.visible = set === 'top'; BLOCK_HOY.position.copy(CIMA_REST()); BLOCK_HOY.userData.glow.position.copy(CIMA_REST()); BLOCK_HOY.userData.glow.material.opacity = set === 'top' ? 0.45 + 0.4 * pulseOn(t, EV.ruido, 0.6) : 0;
  }
}
// ------------------------------------------------------------------ el bloque en las manos: sigue el punto medio de las manos (de lado al agarrar; encima al alzar)
function postActor(t, set, A, J) {
  if (!J) return;
  const hl = J.world(J.ha_l), hr = J.world(J.ha_r), m = hl.clone().add(hr).multiplyScalar(0.5);
  if (set === 'site' && A.carry && t >= GRAB()) {
    const up = A.carryUp || 0, p = m.clone().add(V3(lerp(A.fs * 0.155, 0, up), lerp(0, 0.19, up), 0));
    BLOCK_C.visible = true; BLOCK_C.position.copy(p); BLOCK_C.rotation.set(0, 0, 0.05 * Math.sin(t * 3) * up);
    BLOCK_C.userData.glow.position.copy(p); BLOCK_C.userData.glow.material.opacity = 0.35 + 0.4 * up;
  }
}
// ------------------------------------------------------------------ los grises de las gradas: de pie sobre los asientos, miran; con «ríe» se carcajean; con «aplaudan» lo señalan
let SHADOW_J = null, MOCK_J = [];
function drawMockers(t, fr, set) {
  for (const k of [1, 2, 3, 4]) PL[k].m.visible = false; PLW.m.visible = false; SHADOW_J = null; MOCK_J = [];
  if (set !== 'hall') return [];
  const hx = heroAt(t, set).hip.x;
  const figs = MOCKS.map(([x, r], i) => {
    const sy = (r + 1) * GR_DY + 0.08, z = GR_Z0 - r * GR_DZ - 0.35, bob = Math.sin(t * 11 + i * 1.7), fs = hx > x ? 1 : -1;
    const lg = smooth(prog(t, EV.rie - 0.3 + 0.06 * i, EV.rie + 0.05 + 0.06 * i)), pt = smooth(prog(t, EV.aplaudan - 0.2 + 0.05 * i, EV.aplaudan + 0.1 + 0.05 * i)), wk = 1 - smooth(prog(t, EV.demostrado - 0.3, EV.demostrado + 0.3));
    let p = breathe(PS.watch, t + i, 0.4);
    if (lg > 0) p = mix(p, { ...PS.laugh, lean: PS.laugh.lean + 5 * bob, head: PS.laugh.head + 6 * bob }, lg);
    if (pt > 0) p = mix(p, { ...(i % 2 ? PS.point : PS.laugh), ua_r: PS.point.ua_r + 4 * bob }, pt * 0.8);
    if (t >= EV.demostrado - 0.3) p = mix(PS.watch, p, wk);
    return { hip: V3(x, sy + supportDepth(p) + 0.02, z), pose: p, fs, seed: 140 + i * 11, st: ST_GRAY, alpha: 1, s: 0.97, ikW: [], legW: [{ side: 'r', amt: 1, w: V3(x + 0.12, sy, z) }, { side: 'l', amt: 1, w: V3(x - 0.12, sy, z) }],
      face: lg > 0.5 && wk > 0.5 ? { laugh: true, smile: 0.6 } : { smile: -0.2, brow: 0.6 }, shadow: 0.3 };
  });
  MOCK_J = drawGroup(PLW, figs, V3(HALL_X + 1, 1.8, -1.5), fr);
  return MOCK_J;
}
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim de oro en el haz; rojo en el pasillo; oro al final; ojos de oro que se encienden
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#08090D' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function goldEyes(fc, eg, t) {
  return (J, k, f) => {
    fc(J, k, f); if (eg <= 0.01) return;
    const hr = SEG.head * k, ex = J.head[0] + f * hr * 0.42, ey = J.head[1] - hr * 0.12;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const R = hr * (0.35 + 0.55 * eg), g = ctx.createRadialGradient(ex, ey, 0, ex, ey, R); g.addColorStop(0, `rgba(255,220,90,${0.9 * eg})`); g.addColorStop(0.4, `rgba(255,183,3,${0.45 * eg})`); g.addColorStop(1, 'rgba(255,183,3,0)');
    ctx.fillStyle = g; ctx.fillRect(ex - R, ey - R, 2 * R, 2 * R);
    ctx.strokeStyle = `rgba(255,214,90,${0.8 * eg})`; ctx.lineWidth = Math.max(1.5, hr * 0.03); ctx.lineCap = 'round';
    for (let q = 0; q < 5; q++) { const a = q * 1.256 + t * 2.1, l0 = hr * 0.16, l1 = hr * (0.24 + 0.14 * eg * (0.5 + 0.5 * Math.sin(t * 13 + q * 2))); ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * l0, ey + Math.sin(a) * l0); ctx.lineTo(ex + Math.cos(a) * l1, ey + Math.sin(a) * l1); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = lerpHex('#08090D', '#FFD95A', clamp(eg * 1.2)); ctx.beginPath(); ctx.ellipse(ex, ey, hr * 0.1, hr * 0.13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.9 * eg})`; ctx.beginPath(); ctx.arc(ex + f * hr * 0.02, ey - hr * 0.04, hr * 0.035, 0, 7); ctx.fill();
    ctx.restore();
  };
}
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'shop' ? rimC('rgba(255,183,3,1)', 1, 0) : set === 'hall' ? rimC('rgba(236,29,22,1)', 0.9, 1.6) : set === 'eyes' ? rimC(t >= EV.ganar2 - 0.2 ? 'rgba(255,183,3,1)' : 'rgba(236,29,22,1)', 1, 1.6)
    : set === 'site' ? rimC(t >= EV.luz ? 'rgba(255,183,3,1)' : 'rgba(160,140,120,0.7)', 1, 1.6) : rimC('rgba(255,210,120,1)', 1, 1.6);
  const fc = goldEyes(face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) }), eyeGlow(t, set), t);
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,200,60,${0.15 + 0.45 * g})` : 'rgba(236,29,22,0.12)', rim, face: fc };
}
// ------------------------------------------------------------------ cielo: penumbra del taller, el pasillo rojo oscuro, la obra en la sombra, el amanecer de la cima
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const dawn = [[0, '#1a0a20'], [0.3, '#5a1424'], [0.44, '#EC1D16'], [0.52, '#ff7a1a'], [0.6, '#FFB703'], [0.68, '#fff0c8'], [1, '#2a1410']];
  const stops = set === 'top' ? dawn : set === 'site' ? [[0, '#020206'], [0.6, '#0a0a14'], [1, '#05050a']] : [[0, '#030204'], [1, '#0a0608']];
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; }); MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = set === 'site';
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; de perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: la cara de media sonrisa en el haz,
// la cara al final del pasillo, los ojos de oro, las manos que agarran el bloque, la cara en la cima al amanecer)
const SHOTS = [];
function buildShots() {
  SHOTS.length = 0;
  SHOTS.push([0, 'sWide'], [EV.mejor - 0.1, 'sFace'], [EV.estorba - 0.15, 'sMid'],
    [T.HALL, 'hWalk'], [EV.amigos - 0.1, 'hBleach'], [EV.rie - 0.1, 'hMock'], [EV.quieres - 0.1, 'hWalk2'], [CARPET_T() - 0.45, 'hCarpet'], [EV.demostrado - 0.15, 'hFace'],
    [T.EYES, 'eECU'], [EV.obligacion - 0.1, 'eMid'], [EV.sabes - 0.1, 'eECU2'],
    [T.SITE, 'gWide'], [EV.presion - 0.1, 'gGrab'], [EV.aplausos - 0.2, 'gTower'], [EV.sombra - 0.2, 'gLift'], [EV.luz - 0.15, 'gLight'], [EV.mismos - 0.15, 'gHero'], [EV.yo - 0.2, 'gFace'],
    [T.TOP, 'tFace'], [EV.exito - 0.1, 'tWide'], [EV.guarda - 0.2, 'tFinal']);
}
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i, t1: (SHOTS[i + 1] || [T.END])[0] }; }
const walkHip = (W, t, end) => hipOf(W.plan, Math.min(Math.max(t, W.plan.FE[0].t - 0.5), end));
const HEAD_Y = 1.64;
function camKeys(t, set, A) {
  const sh = shotAt(t), U = prog(t, sh.t0, sh.t1);
  switch (sh.key) {
    case 'sWide': return { tx: SHOP_X + 0.1, ty: 1.35, tz: -0.7, d: lerp(5.8, 5.2, U), yaw: 0.32, el: 0.08 };
    case 'sFace': return { tx: SHOP_X + 0.06, ty: HEAD_Y, tz: 0, d: lerp(1.55, 1.4, U), yaw: 0.62, el: 0.02 };
    case 'sMid': return { tx: SHOP_X + 0.15, ty: 1.25, tz: -0.2, d: lerp(3.1, 2.8, U), yaw: 0.45, el: 0.05 };
    case 'hWalk': case 'hWalk2': { const h = walkHip(HALLW, t, HALL_END); return { tx: h.x + 0.5, ty: 1.35, tz: -0.5, d: sh.key === 'hWalk' ? 5.0 : 4.3, yaw: 0.14, el: 0.06 }; }
    case 'hBleach': { const h = walkHip(HALLW, t, HALL_END); return { tx: h.x + 1.4, ty: 2.0, tz: -1.6, d: 7.6, yaw: 0.16, el: 0.1 }; }
    case 'hMock': { const h = walkHip(HALLW, t, HALL_END); return { tx: h.x + 1.6, ty: 2.3, tz: -2.2, d: lerp(4.6, 4.2, U), yaw: 0.1, el: 0.02 }; }
    case 'hCarpet': return { tx: CARPET_X - 0.6, ty: 1.0, tz: -0.6, d: lerp(5.0, 4.7, U), yaw: 0.26, el: 0.1 };
    case 'hFace': return { tx: HALL_STOP() + 0.06, ty: HEAD_Y, tz: 0, d: lerp(1.75, 1.6, U), yaw: 0.6, el: 0.02 };
    case 'eECU': return { tx: HALL_STOP() + 0.08, ty: HEAD_Y + 0.02, tz: 0, d: lerp(1.0, 0.88, U), yaw: 0.72, el: 0.0 };
    case 'eMid': return { tx: HALL_STOP() + 0.25, ty: 1.4, tz: -0.2, d: lerp(2.9, 2.6, U), yaw: 0.45, el: 0.05 };
    case 'eECU2': return { tx: HALL_STOP() + 0.08, ty: HEAD_Y + 0.02, tz: 0, d: lerp(0.95, 0.78, U), yaw: 0.72, el: 0.0 };
    case 'gWide': return { tx: SITE_X + 0.4, ty: 1.6, tz: -0.6, d: lerp(7.8, 7.2, U), yaw: 0.2, el: 0.1 };
    case 'gGrab': return { tx: PAL_X - 0.3, ty: 0.75, tz: PAL_Z - 0.18, d: lerp(2.4, 2.1, U), yaw: 0.2, el: 0.08 };
    case 'gTower': return { tx: PYR_X - 0.2, ty: 2.1, tz: -1.0, d: lerp(9.5, 10.5, U), yaw: 0.14, el: 0.06 };
    case 'gLift': return { tx: PAL_X - 0.45, ty: 1.55, tz: 0, d: lerp(3.8, 3.5, U), yaw: 0.3, el: 0.04 };
    case 'gLight': return { tx: PYR_X - 0.3, ty: 2.3, tz: -0.8, d: lerp(11.0, 12.0, U), yaw: 0.12, el: 0.05 };
    case 'gHero': return { tx: PAL_X - 0.4, ty: 1.75, tz: 0, d: lerp(4.4, 4.0, U), yaw: 0.34, el: -0.05 };
    case 'gFace': return { tx: PAL_X - 0.5, ty: 1.45, tz: 0.07, d: lerp(3.0, 2.8, U), yaw: 0.5, el: -0.04 };
    case 'tFace': return { tx: TOP_X() + 0.06, ty: TOP_Y + HEAD_Y, tz: PYR_Z, d: lerp(1.35, 1.2, U), yaw: 0.3, el: 0.0 };
    case 'tWide': return { tx: PYR_X - 0.1, ty: lerp(3.0, 3.4, U), tz: -1.2, d: lerp(12.5, 13.8, U), yaw: 0.1, el: 0.06 };
    case 'tFinal': return { tx: TOP_X() + 0.2, ty: TOP_Y + 1.95, tz: PYR_Z, d: lerp(4.8, 5.3, U), yaw: 0.16, el: -0.06 };
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) {
  return 0.004 + 0.03 * pulseOn(t, EV.estorba, 0.4) + 0.012 * pulseOn(t, EV.rie, 0.3) + 0.035 * pulseOn(t, CARPET_T(), 0.4) + 0.02 * pulseOn(t, EV.nada, 0.3)
    + 0.04 * pulseOn(t, EV.ganar2, 0.45) + 0.03 * pulseOn(t, GRAB(), 0.35) + 0.01 * win(t, EV.blocks[0], EV.blocks[89] + 0.1, 0.15) + 0.05 * pulseOn(t, EV.luz, 0.5)
    + 0.03 * pulseOn(t, EV.ruido, 0.4) + 0.03 * pulseOn(t, EV.sigueme, 0.4) + 0.04 * pulseOn(t, EV.final, 0.4);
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
const ALL_L = () => [shKey, shFill, shRim, hlKey, hlRed, hlFill, gKey, gFill, gPyr, gHands];
function setLights(t, set, A) {
  heroL.position.copy(A.hip).add(V3(0.5, 0.7, 0.8));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  const g = kin(t);
  moonL.intensity = 0.08; moonL.color.set('#8a90b0');
  keyL.intensity = 0.15; keyL.color.set('#fff0e0'); keyL.position.set(A.hip.x + 2, 5, A.hip.z + 6);
  heroL.color.set('#ffc860'); heroL.intensity = 0.2 + 2.4 * g;
  for (const L of ALL_L()) L.intensity = 0;
  renderer.toneMappingExposure = 1.3;
  if (set === 'shop') {
    shKey.intensity = 34 + 12 * pulseOn(t, EV.estorba, 0.6); shFill.intensity = 1.6; shRim.intensity = 3.5;
    hemi.color.set('#2a2018'); hemi.groundColor.set('#050403'); hemi.intensity = 0.3;
    F('#070504', 0.03);
  } else if (set === 'hall' || set === 'eyes') {
    const e = set === 'eyes';
    hlKey.intensity = e ? 0.35 : 1.1; hlRed.intensity = (e ? 3 : 5) + 3 * pulseOn(t, EV.rie, 0.8) + 2 * pulseOn(t, EV.nada, 0.5); hlFill.intensity = e ? 1.2 : 3;
    hemi.color.set('#2a1416'); hemi.groundColor.set('#060304'); hemi.intensity = e ? 0.25 : 0.4;
    if (e) { const eg = eyeGlow(t, set); heroL.intensity += 2.5 * eg; heroL.position.copy(A.hip).add(V3(0.6, 0.8, 0.5)); }
    F('#0a0506', 0.02);
  } else if (set === 'site' || set === 'top') {
    const L = LUZ(t, set), top = set === 'top';
    gKey.intensity = top ? 2.6 + 1.2 * pulseOn(t, EV.ruido, 0.8) : 0.12; gKey.color.set(top ? '#ffc890' : '#8890b0');
    gFill.intensity = top ? 3 : 1.4; gFill.color.set(top ? '#ff8a60' : '#30304a');
    gPyr.intensity = top ? 6 : 1.0 + 13 * L + 8 * pulseOn(t, EV.luz, 0.6);
    gHands.intensity = set === 'site' ? 3 * smooth(prog(t, GRAB() - 0.2, GRAB() + 0.2)) : 0; gHands.position.set(PAL_X, 0.9, PAL_Z + 0.5);
    keyL.intensity = top ? 0.45 : 0.08 + 0.25 * L; keyL.color.set('#ffe0b0');
    hemi.color.set(top ? '#e8a070' : lerpC('#141420', '#4a3418', L)); hemi.groundColor.set(top ? '#2a1410' : '#040406'); hemi.intensity = top ? 0.7 : 0.3 + 0.25 * L; moonL.intensity = top ? 0 : 0.12;
    F(top ? '#a8503a' : lerpC('#04040a', '#1a1006', L), top ? 0.006 : 0.016);
  }
}
// ------------------------------------------------------------------ partículas: motas de oro en el haz del taller, polvo del pasillo, chispas de cada bloque, la ignición de la torre, el oro del pecho y del golpe final
function particles(t, set, A, J) {
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; } RAINL.visible = false;
  rainGeo.attributes.position.needsUpdate = true;
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i], ph = (t * (0.3 + 0.2 * s.e) + s.a) % 1;
    if (set === 'site' && i < 40) mistPts.set(i, SITE_X - 6 + s.b * 12, 0.05 + ph * 0.4, -3 + s.c * 4, [0.4, 0.36, 0.34], 0.18 * Math.sin(Math.PI * ph), 0.6 + 0.6 * ph);
    else if ((set === 'hall' || set === 'eyes') && i < 30) mistPts.set(i, HALL_X - 8 + s.b * 18, 0.05 + ph * 0.4, -1.4 + s.c * 2.4, [0.5, 0.2, 0.2], 0.14 * Math.sin(Math.PI * ph), 0.6 + 0.6 * ph);
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null; const ph = (t * (0.02 + 0.02 * s.e) + s.a) % 1;
    if (set === 'shop') { const r = 0.85 * Math.sqrt(s.b) * (0.2 + 0.8 * (1 - ph)), th = s.c * 6.28; o = [SHOP_X + 0.25 * ph + Math.cos(th) * r, 4.1 - ph * 4.0, 0.5 * ph + Math.sin(th) * r, [1, 0.85, 0.4], 0.45 * Math.sin(Math.PI * ph), 0.004 + 0.005 * s.e]; }
    else if (set === 'hall' || set === 'eyes') o = [HALL_X - 8 + s.b * 18, 0.3 + ph * 4, -1.8 + s.c * 3.2, i % 3 ? [1, 0.9, 0.8] : [1, 0.4, 0.3], 0.16 * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    else if (set === 'site' || set === 'top') o = [(set === 'top' ? PYR_X - 3 : SITE_X - 5) + s.b * 8, (set === 'top' ? TOP_Y - 1 : 0.2) + ph * 4, -3 + s.c * 4.5, i % 2 ? [1, 0.85, 0.45] : [1, 0.6, 0.4], (set === 'site' ? 0.12 + 0.25 * LUZ(t, set) : 0.35) * Math.sin(Math.PI * ph), 0.005 + 0.006 * s.e];
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const bursts = [];
  if (set === 'shop' && t >= EV.estorba && t < EV.estorba + 0.9) bursts.push([EV.estorba, chest.clone(), 0.9, [1, 0.9, 0.0], [1, 0.72, 0.01]]);
  if (set === 'hall' && t >= CARPET_T() && t < CARPET_T() + 0.9) bursts.push([CARPET_T(), V3(CARPET_X, 0.3, 0.05), 0.8, [0.93, 0.11, 0.09], [1, 0.72, 0.01]]);
  if (set === 'eyes' && t >= EV.ganar2 && t < EV.ganar2 + 1.0) bursts.push([EV.ganar2, chest.clone().add(V3(0.1, 0.55, 0.1)), 0.9, [1, 0.9, 0.0], [1, 0.72, 0.01]]);
  if (set === 'site' && t >= GRAB() && t < GRAB() + 0.8) bursts.push([GRAB(), PAL_TOP(), 0.6, [1, 0.9, 0.0], [1, 0.72, 0.01]]);
  if (set === 'site' && t >= EV.luz && t < EV.luz + 1.4) bursts.push([EV.luz, V3(PYR_X, TOP_Y * 0.6, PYR_Z + 0.5), 3.4, [1, 0.9, 0.0], [1, 0.72, 0.01]], [EV.luz, V3(PYR_X - 2, 1.0, PYR_Z + 0.5), 2.4, [1, 0.9, 0.0], [1, 1, 0.8]]);
  if (set === 'top' && t >= EV.ruido && t < EV.ruido + 1.0) bursts.push([EV.ruido, chest.clone(), 1.6, [1, 0.9, 0.0], [1, 1, 0.8]]);
  if (set === 'top' && t >= EV.final) bursts.push([EV.final, chest.clone(), 3.0, [1, 0.9, 0.0], [0.93, 0.11, 0.09]]);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.4 + s.c * 1.8;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > 0.01) o = [x, y, zz, i % 3 === 2 ? [1, 1, 1] : i % 2 ? b[3] : b[4], 1.3 * (1 - dt / (0.4 + 0.8 * s.d)), (b[2] < 1 ? 0.004 : 0.008) + 0.012 * s.e];
    } else if (i < 300 && set === 'site' && t >= EV.blocks[0] && t < EV.blocks[89] + 0.5) {
      // chispas de cada bloque que aterriza
      const k = Math.floor(s.a * 90), dt = t - BLK_T(k);
      if (dt >= 0 && dt < 0.5) { const b = PYR[k], th = s.b * 6.28; o = [b.x + Math.cos(th) * dt * 1.2, b.y - BH / 2 + dt * 1.5 * s.c, PYR_Z + BD / 2 + 0.05, i % 2 ? [1, 0.9, 0.0] : [1, 0.72, 0.01], 0.9 * (1 - dt / 0.5), 0.004 + 0.005 * s.d]; }
    } else if (i >= 300 && i < 420 && A.alpha > 0 && !FLAT[set]) {
      const g = kin(t); if (g > 0.05) {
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
  for (let i = 0; i < STAR_N; i++) { const s = STS[i]; if (set === 'site') { const th = s.a * Math.PI * 2, ph = 0.25 + s.b * 0.9; starPts.set(i, SITE_X + Math.cos(th) * 200 * Math.cos(ph), 20 + 200 * Math.sin(ph) * 0.7, -40 - Math.abs(Math.sin(th)) * 180, [0.9, 0.85, 1], 0.5 + 0.5 * Math.sin(t * 2 + i), 0.6 + s.c); } else starPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); }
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
// una tarjeta serif crema (tinta negra) que puede tacharse en rojo
function excuseCard(x, y, w, txt, rot, t, t0, tx) {
  if (t < t0) return; const e = 1 + 0.5 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(8,9,12,0.3)'; ctx.fillRect(-w / 2 + 10, -52 + 12, w, 104); ctx.fillStyle = PK.cream; ctx.fillRect(-w / 2, -52, w, 104); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-w / 2, -52, w, 104);
  ctx.font = `italic 700 54px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.coal; const s = Math.min(1, (w - 40) / ctx.measureText(txt).width); ctx.save(); ctx.scale(s, s); ctx.fillText(txt, 0, 4); ctx.restore();
  if (t >= tx) strike(-w / 2 + 10, 0, w / 2 - 10, -6, easeOut(prog(t, tx, tx + 0.14)), PK.red, 16);
  ctx.restore();
}
// un bloque de texto en caja (pop)
function boxWord(txt, x, y, w, h, size, bg, fg, t0, t, rot = 0.02) {
  if (t < t0) return; const e = 1 + 0.9 * (1 - easeOut(prog(t, t0, t0 + 0.1)));
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(rot); ctx.fillStyle = 'rgba(8,9,12,0.35)'; ctx.fillRect(-w / 2 + 14, -h / 2 + 14, w, h); ctx.fillStyle = bg; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = PK.coal; ctx.lineWidth = 7; ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.font = `900 ${size}px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s = Math.min(1, (w - 60) / ctx.measureText(txt).width); ctx.scale(s, s); ctx.fillStyle = fg; ctx.fillText(txt, 0, 8); ctx.letterSpacing = '0px'; ctx.restore();
}
function poster(t, set, fr) {
  const pk = (q, tau) => pulse(t, q, tau);
  const sil = t >= EV.sil[0] && t < EV.sil[1];
  const shk = set === 'flip1' ? (sil ? 0 : 6 + 40 * pk(T.FLIP1, 0.5) + 24 * pk(EV.fans, 0.35) + 30 * pk(EV.resultados, 0.4) + 52 * pk(EV.drop, 0.55) + 14 * pk(EV.silencio, 0.3) + 22 * pk(EV.ventaja, 0.35))
    : 3 + 26 * pk(T.FLIP2, 0.3) + 14 * Math.max(pk(EV.uno, 0.3), pk(EV.dos, 0.3), pk(EV.tres, 0.3)) + 12 * Math.max(pk(EV.nada2, 0.3), pk(EV.silencioso, 0.3), pk(EV.bocas, 0.3)) + 16 * pk(EV.combustible, 0.3) + 16 * pk(EV.hechos, 0.3);
  ctx.save(); ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'flip1') {
    // Póster Flip #1 rojo fuego + oro: NO NECESITAS FANS, NECESITAS RESULTADOS (se congela en el silencio seco; tiembla en el drop); EL SILENCIO DE LA GENTE = TU VENTAJA INJUSTA
    fullBg(PK.red); halftone(860, 1500, 600, '8,9,12', 0.22); halftone(150, 300, 360, '255,183,3', 0.12);
    ctx.save(); ctx.globalAlpha = 0.09; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('RESULTADOS · NO FANS · RESULTADOS · NO FANS ·', ((q * 280 + (sil ? EV.sil[0] : t) * 90) % 560) - 280, q * 125, 80, PK.coal); ctx.restore();
    const f = flipIn(t, T.FLIP1); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    BIG('NO NECESITAS', TEXT_X, 300, 150, PK.cream, PK.coal, T.FLIP1 + 0.02, t, -0.03, 820);
    boxWord('FANS', TEXT_X, 470, 520, 160, 130, PK.coal, PK.cream, EV.fans - 0.05, t, 0.025);
    if (t >= EV.necesitas3 - 0.1) { ctx.save(); ctx.translate(TEXT_X, 470); ctx.rotate(0.025); strike(-230, 40, 230, -40, easeOut(prog(t, EV.necesitas3 - 0.1, EV.necesitas3 + 0.08)), PK.gold, 22); ctx.restore(); }
    BIG('NECESITAS', TEXT_X, 680, 150, PK.cream, PK.coal, EV.necesitas3 - 0.05, t, -0.02, 820);
    boxWord('RESULTADOS', TEXT_X, 860, 820, 190, 150, PK.gold, PK.coal, EV.resultados - 0.05, t, -0.02);
    if (t >= EV.drop - 0.02) { const k = 1 + 0.12 * pk(EV.drop, 0.3); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const R = 520 * k, g = ctx.createRadialGradient(TEXT_X, 860, 0, TEXT_X, 860, R); g.addColorStop(0, 'rgba(255,183,3,0.35)'); g.addColorStop(1, 'rgba(255,183,3,0)'); ctx.fillStyle = g; ctx.fillRect(TEXT_X - R, 860 - R, 2 * R, 2 * R); ctx.restore(); }
    if (t >= EV.silencio - 0.05) { const e = 1 + 0.7 * (1 - easeOut(prog(t, EV.silencio - 0.05, EV.silencio + 0.1))); ctx.save(); ctx.translate(TEXT_X, 1110); ctx.scale(e, e); ctx.rotate(-0.025); ctx.fillStyle = PK.cream; ctx.fillRect(-400, -62, 800, 124); ctx.strokeStyle = PK.coal; ctx.lineWidth = 7; ctx.strokeRect(-400, -62, 800, 124);
      ctx.font = `italic 700 62px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PK.coal; const tx = 'el silencio de la gente'; const s = Math.min(1, 740 / ctx.measureText(tx).width); ctx.scale(s, s); ctx.fillText(tx, 0, 4); ctx.restore(); }
    if (t >= EV.empiezas - 0.05) { const r = 1; ctx.save(); ctx.translate(TEXT_X, 1215); ctx.rotate(0.01); txtC('CUANDO EMPIEZAS =', 0, 0, 56, PK.cream, 900, '2px'); ctx.restore(); }
    if (t >= EV.ventaja - 0.05) { const e = 1 + 1.0 * (1 - easeOut(prog(t, EV.ventaja - 0.05, EV.ventaja + 0.1))); stampMark(TEXT_X, 1350, 1.05 * e, -0.05, 1, 'TU VENTAJA INJUSTA', PK.gold, true); }
    ctx.restore(); RESERVED.push([90, 190, 990, 1430]);
  } else if (set === 'flip2') {
    // Póster Flip #2 crema: REGLA FINAL DE LA TEMPORADA 1 · CALLA TUS PLANES / 2 · USA SUS DUDAS / 3 · HABLA CON HECHOS
    fullBg(PK.cream); halftone(200, 1600, 560, '8,9,12', 0.08); halftone(900, 300, 380, '255,183,3', 0.16);
    ctx.save(); ctx.globalAlpha = 0.06; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('EN SILENCIO · CON HECHOS · EN SILENCIO · CON HECHOS ·', ((q * 280 + t * 60) % 560) - 280, q * 125, 80, PK.coal); ctx.restore();
    const f = flipIn(t, T.FLIP2); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    ctx.save(); ctx.translate(TEXT_X, 320); ctx.rotate(-0.02); ctx.fillStyle = 'rgba(8,9,12,0.3)'; ctx.fillRect(-330 + 12, -70 + 12, 660, 140); ctx.fillStyle = PK.coal; ctx.fillRect(-330, -70, 660, 140); txtC('REGLA FINAL', 0, -2, 96, PK.gold, 900, '1px'); ctx.restore();
    if (t >= EV.temporada - 0.15) { ctx.save(); ctx.translate(TEXT_X, 435); ctx.rotate(-0.02); txtC('DE LA TEMPORADA 7', 0, 0, 56, PK.coal, 900, '2px'); ctx.restore(); }
    const ROWS = [['1 · CALLA TUS PLANES', EV.uno, EV.nada2, PK.coal, PK.cream], ['2 · USA SUS DUDAS', EV.dos, EV.silencioso, PK.red, PK.cream], ['3 · HABLA CON HECHOS', EV.tres, EV.bocas, PK.gold, PK.coal]];
    ROWS.forEach(([s, q, ok, bg, fg], k) => {
      if (t < q - 0.05) return; const e = 1 + 0.6 * (1 - easeOut(prog(t, q - 0.05, q + 0.1))), y = 640 + k * 215;
      ctx.save(); ctx.translate(TEXT_X - 20, y); ctx.scale(e, e); ctx.rotate(k % 2 ? 0.012 : -0.012);
      ctx.fillStyle = 'rgba(8,9,12,0.3)'; ctx.fillRect(-370 + 12, -70 + 12, 740, 140); ctx.fillStyle = bg; ctx.fillRect(-370, -70, 740, 140); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-370, -70, 740, 140);
      ctx.font = `900 66px ${SANS}`; ctx.letterSpacing = '-2px'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const sc = Math.min(1, 560 / ctx.measureText(s).width); ctx.save(); ctx.translate(-340, 6); ctx.scale(sc, sc); ctx.fillStyle = fg; ctx.fillText(s, 0, 0); ctx.restore(); ctx.letterSpacing = '0px';
      if (t >= ok) { const u = easeOut(prog(t, ok, ok + 0.15)); ctx.save(); ctx.translate(300, 0); ctx.scale(u, u); ctx.fillStyle = k === 2 ? PK.cream : PK.gold; ctx.beginPath(); ctx.arc(0, 0, 48, 0, 7); ctx.fill(); INK(8); ctx.stroke(); ctx.strokeStyle = PK.coal; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(-6, 18); ctx.lineTo(24, -18); ctx.stroke(); ctx.restore(); }
      ctx.restore();
    });
    if (t >= EV.combustible - 0.1 && t < EV.tres - 0.1) { const e = 1 + 0.8 * (1 - easeOut(prog(t, EV.combustible - 0.1, EV.combustible + 0.05))); stampMark(TEXT_X + 60, 1300, 0.85 * e, 0.05, 1, 'DUDA = COMBUSTIBLE', PK.red, true); }
    if (t >= EV.hechos - 0.1) { const e = 1 + 0.8 * (1 - easeOut(prog(t, EV.hechos - 0.1, EV.hechos + 0.05))); stampMark(TEXT_X + 60, 1300, 0.9 * e, 0.05, 1, 'HECHOS > PALABRAS', PK.gold, true); }
    ctx.restore(); RESERVED.push([90, 190, 990, 1380]);
  }
  ctx.restore();
}
// ------------------------------------------------------------------ rótulos sobre el 3D
function topTag(txt, bg, fg, y, t0, t, rot = -0.02, crossed = false) {
  if (t < t0) return null; const e = 1 + 0.6 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.font = `900 64px ${SANS}`; const w = Math.min(800, ctx.measureText(txt).width + 64);
  ctx.translate(TEXT_X, y); ctx.scale(e, e); ctx.rotate(rot); ctx.fillStyle = bg; ctx.fillRect(-w / 2, -52, w, 104); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-w / 2, -52, w, 104); { const k = Math.min(1, (w - 50) / ctx.measureText(txt).width); ctx.save(); ctx.scale(k, k); txtC(txt, 0, 4 / k, 64, fg, 900, '0px'); ctx.restore(); }
  if (crossed) strike(-w / 2 + 20, 30, w / 2 - 20, -30, easeOut(prog(t, t0 + 0.12, t0 + 0.3)), PK.red, 14);
  ctx.restore();
  return [TEXT_X - w / 2, y - 64, TEXT_X + w / 2, y + 64];
}
const stampAt = (txt, y, c, t0, t, rot = -0.05, s = 1.05) => { if (t < t0) return null; const e = 1 + 1.0 * (1 - easeOut(prog(t, t0, t0 + 0.1))); stampMark(TEXT_X, y, s * e, rot, 1, txt, c, true); return [110, y - 100, 970, y + 100]; };
function overlays(t, set, fr, J) {
  const R = [], P = (r) => { if (r) R.push(r); };
  if (set === 'shop') {
    if (t < EV.estorba - 0.1) { excuseCard(TEXT_X, 340, 680, '«nadie cree en mí»', -0.03, t, 0.15, EV.bendicion - 0.05); R.push([170, 270, 910, 410]); }
    if (t >= EV.bendicion - 0.05 && t < EV.estorba - 0.1) P(topTag('ES UNA BENDICIÓN', PK.gold, PK.coal, 510, EV.bendicion - 0.05, t, 0.02));
    P(stampAt('[ SIN ESTORBOS ]', 340, PK.gold, EV.estorba - 0.05, t, -0.05, 1.15));
    if (t >= EV.trabajas - 0.05) P(topTag('MIENTRAS TRABAJAS', PK.coal, PK.gold, 520, EV.trabajas - 0.05, t, 0.02));
  }
  if (set === 'hall') {
    if (t >= EV.amigos - 0.05 && t < EV.quieres - 0.1) P(topTag('AMIGOS: 0 LIKES', PK.red, PK.cream, 330, EV.amigos - 0.05, t, -0.02));
    if (t >= EV.familia - 0.05 && t < EV.quieres - 0.1) P(topTag('FAMILIA: «JA, JA, JA»', PK.cream, PK.red, 455, EV.familia - 0.05, t, 0.02));
    if (t >= EV.quieres - 0.05 && t < EV.pongan - 0.1) P(topTag('¿QUIERES APLAUSOS?', PK.cream, PK.coal, 330, EV.quieres - 0.05, t, -0.02, t >= EV.ganar));
    if (t >= EV.pongan - 0.05 && t < EV.demostrado - 0.1) P(stampAt('ALFOMBRA ROJA: NO', 340, PK.red, EV.pongan - 0.05, t));
    if (t >= EV.demostrado - 0.1) P(topTag('NO HAS DEMOSTRADO NADA', PK.coal, PK.cream, 330, EV.demostrado - 0.1, t, -0.02));
  }
  if (set === 'eyes') {
    if (t >= EV.obligacion - 0.05 && t < EV.cabeza - 0.1) P(topTag('NO ES SU OBLIGACIÓN', PK.cream, PK.coal, 330, EV.obligacion - 0.05, t, -0.02));
    if (t >= EV.vision - 0.05 && t < EV.sabes - 0.1) P(topTag('LA VISIÓN ES TUYA', PK.gold, PK.coal, 455, EV.vision - 0.05, t, 0.02));
    if (t >= EV.necesitas - 0.05 && t < EV.ganar2 - 0.05) P(topTag('LO QUE NECESITAS', PK.cream, PK.coal, 330, EV.necesitas - 0.05, t, -0.02));
    P(stampAt('PARA GANAR', 340, PK.gold, EV.ganar2 - 0.03, t, -0.05, 1.2));
  }
  if (set === 'site') {
    const L = [['SIN PRESIÓN', EV.sin1], ['SIN CÁMARAS', EV.camaras], ['SIN APLAUSOS FALSOS', EV.aplausos], ['SIN EGO', EV.ego]];
    if (t < EV.trabaja - 0.1) L.forEach(([s, q], k) => { if (t >= q - 0.05) P(topTag(s, k % 2 ? PK.coal : PK.gold, k % 2 ? PK.gold : PK.coal, 300 + k * 120, q - 0.05, t, k % 2 ? 0.02 : -0.02)); });
    if (t >= EV.tiempo - 0.05 && t < EV.trabaja - 0.1) P(topTag('SÓLO TIEMPO', PK.cream, PK.coal, 780, EV.tiempo - 0.05, t, -0.02));
    if (t >= EV.trabaja - 0.1 && t < EV.luz - 0.1) P(stampAt('EN LA SOMBRA', 340, PK.coal, EV.trabaja - 0.1, t, -0.04, 1.1));
    if (t >= EV.luz - 0.05 && t < EV.mismos - 0.1) P(stampAt(t >= EV.ignorarte - 0.05 ? 'IMPOSIBLE DE IGNORAR' : '¡A LA LUZ!', 340, PK.gold, EV.luz - 0.05, t, -0.05, 1.1));
    if (t >= EV.mismos - 0.1 && t < EV.yo - 0.15) P(topTag(t >= EV.dudan - 0.05 ? 'LOS MISMOS QUE DUDAN' : 'LOS MISMOS', PK.red, PK.cream, 330, EV.mismos - 0.1, t, -0.02));
    if (t >= EV.yo - 0.15) {
      excuseCard(TEXT_X - 40, 330, 760, '«yo siempre supe que podías»', -0.04, t, EV.yo - 0.15, 1e9);
      excuseCard(TEXT_X + 50, 470, 700, '«yo siempre supe que podías»', 0.035, t, EV.supe - 0.05, 1e9);
      excuseCard(TEXT_X - 10, 610, 640, '«yo siempre supe que podías»', -0.02, t, EV.podias - 0.05, 1e9);
      R.push([110, 260, 970, t >= EV.podias - 0.05 ? 680 : t >= EV.supe - 0.05 ? 540 : 400]);
    }
  }
  if (set === 'top') {
    if (t >= EV.construye - 0.05 && t < EV.exito - 0.1) P(topTag('CONSTRUYE EN SILENCIO', PK.cream, PK.coal, 330, EV.construye - 0.05, t, -0.02));
    if (t >= EV.exito - 0.05 && t < FINAL_TITLE_T() - 0.05) P(topTag('QUE EL ÉXITO HAGA EL RUIDO', PK.gold, PK.coal, 330, EV.exito - 0.05, t, -0.02));
  }
  return R.length ? R.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]) : null;
}
const FINAL_TITLE_T = () => EV.guarda - 0.1;
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { flip1: 'red', flip2: 'cream' };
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
// ------------------------------------------------------------------ el cierre: CONSTRUYE EN SILENCIO (crema) / NOS VEMOS EN LA CIMA · FIN T7 (negro sobre oro)
function finalTitle(t, fr) {
  const t0 = FINAL_TITLE_T(); if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 320); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 120px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s1 = Math.min(1, 800 / ctx.measureText('EN SILENCIO').width); ctx.save(); ctx.scale(s1, s1);
  ctx.fillStyle = 'rgba(8,9,12,0.85)'; ctx.fillText('CONSTRUYE', 7, -58 + 7); ctx.fillStyle = PK.cream; ctx.fillText('CONSTRUYE', 0, -58);
  ctx.fillStyle = 'rgba(8,9,12,0.85)'; ctx.fillText('EN SILENCIO', 7, 64 + 7); ctx.fillStyle = PK.cream; ctx.fillText('EN SILENCIO', 0, 64); ctx.restore();
  ctx.letterSpacing = '0px'; ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 630); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = 'rgba(8,9,12,0.5)'; ctx.fillRect(-415 + 14, -110 + 14, 830, 220);
  ctx.fillStyle = PK.gold; ctx.fillRect(-415, -110, 830, 220); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.strokeRect(-415, -110, 830, 220);
  ctx.font = `900 112px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; { const s2 = Math.min(1, 770 / ctx.measureText('NOS VEMOS EN LA CIMA').width); ctx.save(); ctx.scale(s2, s2); ctx.fillStyle = PK.coal; ctx.fillText('NOS VEMOS EN LA CIMA', 0, -28); ctx.restore(); }
  ctx.letterSpacing = '6px'; ctx.font = `900 54px ${SANS}`; ctx.fillStyle = PK.red; ctx.fillText('· FIN T7 ·', 0, 62);
  ctx.letterSpacing = '0px'; ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false, LAST_J = null;
const GRADE = { shop: '#fff6ea', hall: '#fff2f0', eyes: '#fff6ea', site: '#fff8ee', top: '#fff8f0' };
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
  if (set === 'shop') { const q = S(V3(SHOP_X, 1.2, 0)); if (q[2] < 1) hl.push([q[0], q[1], 520, '255,183,3', 0.16]); }
  if (set === 'site' || set === 'top') { const L = LUZ(t, set), q = S(V3(PYR_X, TOP_Y * 0.5, PYR_Z + 0.4)); if (q[2] < 1 && L > 0.01) hl.push([q[0], q[1], 900, '255,183,3', 0.12 * L + 0.2 * pulseOn(t, EV.luz, 0.6)]); }
  if (set === 'top') { const q = S(V3(SITE_X + 22, SITE_G.userData.sun[0].position.y, -110)); if (q[2] < 1) hl.push([q[0], q[1], 700, '255,160,60', 0.25]); }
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
  for (const [tt, c] of [[EV.estorba, '255,183,3'], [T.HALL, '255,255,255'], [CARPET_T(), '236,29,22'], [T.EYES, '255,255,255'], [EV.ganar2, '255,183,3'], [T.FLIP1, '255,255,255'], [EV.drop, '255,183,3'], [T.SITE, '255,255,255'], [EV.luz, '255,183,3'], [T.FLIP2, '8,9,12'], [T.TOP, '255,255,255'], [EV.ruido, '255,183,3'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr, LAST_J); if (o) RESERVED.push(o); }
  if (set === 'top' && t >= FINAL_TITLE_T() - 0.05) RESERVED.push([90, 190, 990, 780]);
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
