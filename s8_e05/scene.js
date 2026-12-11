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

// ------------------------------------------------------------------ paleta T8 E05 (negro carbón, magenta ácido, oro kintsugi, papel crema, blanco puro)
// claves de color del póster: mag = magenta ácido, cyan = oro kintsugi (texto de acento), fire = magenta ácido
const PK = { coal: '#08090C', mag: '#FF006E', fire: '#FF006E', cyan: '#FFB703', violet: '#FF006E', cream: '#F5F0E8', gold: '#FFB703', yellow: '#FFB703', red: '#FF006E', green: '#FFB703', orange: '#FFB703', neon: '#FFB703', blue: '#FF006E', lime: '#FFB703', turq: '#FF006E', magenta: '#FF006E', white: '#FFFFFF' };
const HX = SX, HZ = 0;
const lerpHex = (a, b, u) => "#" + col(a).lerp(col(b), clamp(u)).getHexString();
const MIRROR_X = 0, HIST_X = 20, TRUST_X = 40, ROAD_X = 60;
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


// T8 E05: la sala del espejo que se agrieta y se suelda en oro, el cuarto del historial de promesas rotas, la barra de confianza y el camino de oro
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
// ================================================================== LA SALA DEL ESPEJO: piso de piedra, neones magenta, el espejo de pared gigante (en el plano YZ, mira hacia -x) que se agrieta y luego se suelda en oro kintsugi
const MIR_G = new THREE.Group(); scene.add(MIR_G);
const MX = MIRROR_X + 1.0, MZ0 = -0.9, MZ1 = 1.3, MY0 = 0.12, MY1 = 2.55, HZ_M = 0.35;
// las grietas: líneas que irradian desde el golpe (u, v) con ramas; la misma geometría en blanco (cristal roto) y en oro (soldadura kintsugi)
function crackTex(c, lw, glow) {
  return flatTex((g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round'; if (glow) { g.shadowColor = glow; g.shadowBlur = 18; }
    let sd = 17; const R = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
    const cx = w * 0.46, cy = h * 0.42;
    for (let k = 0; k < 13; k++) {
      let a = k / 13 * Math.PI * 2 + R() * 0.4, x = cx, y = cy, L = (0.35 + 0.65 * R()) * w * 0.75;
      g.lineWidth = lw * (1.2 - 0.04 * k % 0.5); g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 7; s++) { a += (R() - 0.5) * 0.7; const d = L / 7; x += Math.cos(a) * d; y += Math.sin(a) * d; g.lineTo(x, y);
        if (R() < 0.35) { g.stroke(); g.beginPath(); g.moveTo(x, y); let b = a + (R() < 0.5 ? 0.9 : -0.9), bx = x, by = y; for (let q = 0; q < 3; q++) { b += (R() - 0.5) * 0.6; bx += Math.cos(b) * d * 0.6; by += Math.sin(b) * d * 0.6; g.lineTo(bx, by); } g.stroke(); g.beginPath(); g.moveTo(x, y); } }
      g.stroke();
    }
    g.lineWidth = lw * 0.8; for (const r of [0.05, 0.11]) { g.beginPath(); for (let k = 0; k <= 14; k++) { const a = k / 14 * Math.PI * 2, rr = r * w * (0.8 + 0.4 * R()); k ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.stroke(); }
  }, 1024, 1024);
}
let CRACK_W = null, CRACK_G = null, GLASS = null, MIR_GLOW = null;
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), stoneM(T_STONE, 8, 5, '#3a3440')); floor.rotation.x = -Math.PI / 2; floor.position.set(MIRROR_X, 0, 0); MIR_G.add(floor);
  box(MIR_G, stdM('#ffffff', { map: tiled(T_WALL, 6, 2), color: col('#2a1428') }), MIRROR_X - 8, MIRROR_X + 8, 0, 4.5, -2.6, -2.4);
  for (let k = 0; k < 7; k++) box(MIR_G, neonM(k % 2 ? '#FF006E' : '#FFB703'), MIRROR_X - 6 + k * 2.0, MIRROR_X - 5.96 + k * 2.0, 0.3, 4.2, -2.4, -2.36);
  box(MIR_G, neonM('#FF006E'), MIRROR_X - 8, MIRROR_X + 8, 0.02, 0.05, -2.4, -2.36);
  // el espejo: cristal oscuro semitransparente (detrás vive el reflejo), marco de acero con neón magenta
  GLASS = new THREE.Mesh(new THREE.PlaneGeometry(MZ1 - MZ0, MY1 - MY0), new THREE.MeshStandardMaterial({ color: col('#3a1838'), metalness: 0.9, roughness: 0.12, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }));
  GLASS.rotation.y = -Math.PI / 2; GLASS.position.set(MX, (MY0 + MY1) / 2, (MZ0 + MZ1) / 2); GLASS.renderOrder = 8; MIR_G.add(GLASS);
  const mk = (tex, add) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(MZ1 - MZ0, MY1 - MY0), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.rotation.y = -Math.PI / 2; m.position.set(MX - 0.006 - (add ? 0.004 : 0), (MY0 + MY1) / 2, (MZ0 + MZ1) / 2); m.renderOrder = add ? 10 : 9; MIR_G.add(m); return m; };
  CRACK_W = mk(crackTex('rgba(255,235,245,0.95)', 5, null), false); CRACK_G = mk(crackTex('#FFD060', 9, '#FFB703'), true);
  const fM = stdM('#1a1418', { metalness: 0.85, roughness: 0.3 });
  box(MIR_G, fM, MX, MX + 0.1, MY0 - 0.1, MY0, MZ0 - 0.1, MZ1 + 0.1); box(MIR_G, fM, MX, MX + 0.1, MY1, MY1 + 0.1, MZ0 - 0.1, MZ1 + 0.1);
  box(MIR_G, fM, MX, MX + 0.1, MY0, MY1, MZ0 - 0.1, MZ0); box(MIR_G, fM, MX, MX + 0.1, MY0, MY1, MZ1, MZ1 + 0.1);
  for (const [y0, y1, z0, z1] of [[MY0 - 0.02, MY0, MZ0, MZ1], [MY1, MY1 + 0.02, MZ0, MZ1], [MY0, MY1, MZ0 - 0.02, MZ0], [MY0, MY1, MZ1, MZ1 + 0.02]]) box(MIR_G, neonM('#FF006E'), MX - 0.01, MX, y0, y1, z0, z1);
  MIR_GLOW = glowSprite(MIR_G, MX - 0.1, 1.35, 0.2, 3.2, '#FF006E', 0.12);
  // utilería: una mesita con una vela y un perchero a la izquierda; cajas apiladas al fondo
  box(MIR_G, stdM('#2a2024'), MIRROR_X - 3.0, MIRROR_X - 2.4, 0, 0.7, -1.6, -1.0); cyl(MIR_G, stdM('#F5F0E8'), MIRROR_X - 2.7, 0.7, 0.86, -1.3, 0.04);
  glowSprite(MIR_G, MIRROR_X - 2.7, 0.92, -1.3, 0.5, '#FFB703', 0.5);
  rod(MIR_G, stdM('#1a1418', { metalness: 0.8 }), V3(MIRROR_X - 3.8, 0, -1.2), V3(MIRROR_X - 3.8, 1.9, -1.2), 0.025, 8);
  for (const [x, h] of [[-5.0, 0.6], [-4.4, 0.9], [2.6, 0.7], [3.3, 1.1]]) box(MIR_G, stdM('#221a20'), MIRROR_X + x - 0.3, MIRROR_X + x + 0.3, 0, h, -2.2, -1.7);
}
const mKey = plight(MIR_G, '#ffe8f0', 0, 9, MX - 1.6, 3.0, 2.4), mMag = plight(MIR_G, '#FF006E', 0, 9, MX - 0.4, 1.6, 0.8), mGold = plight(MIR_G, '#FFB703', 0, 8, MX - 0.3, 1.4, 0.4), mFill = plight(MIR_G, '#30203a', 0, 12, MIRROR_X, 2, 4);
// ================================================================== EL HISTORIAL: el cuarto al amanecer: cama, buró con el despertador 06:00, el sillón y la toalla
const HIST_G = new THREE.Group(); scene.add(HIST_G);
const BED_X0 = HIST_X - 2.2, BED_X1 = HIST_X - 0.35, BED_TOP = 0.5, NS_X = HIST_X + 0.05, NS_TOP = 0.6, AL_Z = 0.0, SOFA_X = HIST_X + 2.5, SOFA_SEAT = 0.46;
let ALARM = null, ALARM_LED = null, TOWEL = null, CARDS = [];
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), stdM('#ffffff', { map: tiled(T_WOOD, 6, 4), color: col('#6a5040'), roughness: 0.6 })); floor.rotation.x = -Math.PI / 2; floor.position.set(HIST_X, 0, 0); HIST_G.add(floor);
  box(HIST_G, stdM('#ffffff', { map: tiled(T_WALL, 6, 2), color: col('#3a2a38') }), HIST_X - 8, HIST_X + 8, 0, 4, -2.0, -1.8);
  // ventana con el cielo del amanecer
  plane(HIST_G, gradTex([[0, '#2a1040'], [0.6, '#a03060'], [1, '#ffb070']]), 1.6, 1.2, HIST_X + 0.9, 2.1, -1.78, 0, true);
  const wf = stdM('#1a1418'); box(HIST_G, wf, HIST_X + 0.08, HIST_X + 1.72, 1.48, 1.52, -1.8, -1.74); box(HIST_G, wf, HIST_X + 0.08, HIST_X + 1.72, 2.68, 2.72, -1.8, -1.74); box(HIST_G, wf, HIST_X + 0.88, HIST_X + 0.92, 1.5, 2.7, -1.8, -1.74);
  // la cama: base, colchón, almohada y cobija revuelta
  box(HIST_G, stdM('#2a2024'), BED_X0, BED_X1, 0, 0.3, -1.6, 0.2); box(HIST_G, stdM('#e8e0f0', { roughness: 0.95 }), BED_X0 + 0.02, BED_X1 - 0.02, 0.3, BED_TOP, -1.58, 0.18);
  box(HIST_G, stdM('#2a2024'), BED_X0 - 0.06, BED_X0, 0, 1.0, -1.6, 0.2);
  box(HIST_G, stdM('#f5f0e8', { roughness: 1 }), BED_X0 + 0.1, BED_X0 + 0.55, BED_TOP, BED_TOP + 0.14, -1.3, -0.4);
  const blk = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 1.5), stdM('#8a2050', { roughness: 0.95 })); blk.position.set(BED_X0 + 1.25, BED_TOP + 0.05, -0.75); blk.rotation.y = 0.12; HIST_G.add(blk);
  // el buró y el despertador
  box(HIST_G, stdM('#3a2c28'), NS_X - 0.25, NS_X + 0.25, 0, NS_TOP, -0.3, 0.3);
  ALARM = new THREE.Group(); ALARM.position.set(NS_X, NS_TOP, AL_Z); HIST_G.add(ALARM);
  box(ALARM, stdM('#1a1418', { metalness: 0.5 }), -0.17, 0.17, 0, 0.18, -0.06, 0.06);
  ALARM_LED = plane(ALARM, ledTex([['06:00', 512, 192, 230]], 1024, 384, '255,0,110'), 0.3, 0.12, 0, 0.09, 0.061, 0, true);
  box(ALARM, stdM('#FF006E', { emissive: col('#FF006E'), emissiveIntensity: 0.4 }), -0.05, 0.05, 0.18, 0.21, -0.03, 0.03);
  // el sillón
  const sM = stdM('#4a2a48', { roughness: 0.9 });
  box(HIST_G, sM, SOFA_X - 1.0, SOFA_X + 1.0, 0, SOFA_SEAT, -1.4, -0.45); box(HIST_G, sM, SOFA_X - 1.0, SOFA_X + 1.0, SOFA_SEAT, 1.0, -1.4, -1.15);
  for (const s of [-1, 1]) box(HIST_G, sM, SOFA_X + s * 1.0 - (s > 0 ? 0.18 : 0), SOFA_X + s * 1.0 + (s > 0 ? 0 : 0.18), 0, 0.7, -1.4, -0.45);
  box(HIST_G, stdM('#FF006E', { roughness: 0.9 }), SOFA_X + 0.4, SOFA_X + 0.75, SOFA_SEAT, SOFA_SEAT + 0.3, -1.12, -1.0);
  // lámpara de pie y alfombra
  rod(HIST_G, stdM('#1a1418', { metalness: 0.8 }), V3(SOFA_X + 1.5, 0, -1.3), V3(SOFA_X + 1.5, 1.6, -1.3), 0.02, 8); cyl(HIST_G, stdM('#f0d8b0', { emissive: col('#ffb060'), emissiveIntensity: 0.6 }), SOFA_X + 1.5, 1.55, 1.8, -1.3, 0.22, 0.14);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.1, 40), stdM('#2a1a30', { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(SOFA_X, 0.003, 0.1); HIST_G.add(rug);
  // la toalla (vuela de la mano al piso)
  TOWEL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.3), stdM('#FF006E', { roughness: 1, emissive: col('#4a0020'), emissiveIntensity: 0.4 })); HIST_G.add(TOWEL);
  // las tarjetas de promesas: dos mitades por tarjeta (se parten al caer)
  const TXT = ['«mañana sí»', '«hoy entreno»', '«esta semana no fallo»'];
  TXT.forEach((s, k) => {
    const tex = serifTex(s, 1024, 300, '#F5F0E8', '#08090C'); const hs = [];
    for (const side of [0, 1]) {
      const g = new THREE.PlaneGeometry(0.55, 0.32); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.5 + side * 0.5); g.translate(side ? 0.275 : -0.275, 0, 0);
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide })); HIST_G.add(m); hs.push(m);
    }
    CARDS.push({ hs, k });
  });
}
const hKey = plight(HIST_G, '#ffe0d0', 0, 9, HIST_X + 0.6, 3.0, 2.4), hWin = plight(HIST_G, '#ff7090', 0, 8, HIST_X + 0.9, 2.0, -1.0), hAl = plight(HIST_G, '#FF006E', 0, 3, NS_X, NS_TOP + 0.3, AL_Z + 0.3), hFill = plight(HIST_G, '#302438', 0, 12, HIST_X, 2, 4);
// ================================================================== LA BARRA DE CONFIANZA: sala negra, el tablero gigante CONFIANZA con 10 celdas (solo una encendida) y las X de las promesas falladas
const TRUST_G = new THREE.Group(); scene.add(TRUST_G);
const TB_X = TRUST_X + 0.7, TB_Y = 1.75, TB_Z = -1.0;
let CELLS = [], XS = [], TB_READ = null;
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), stoneM(T_STONE, 8, 5, '#2a2630')); floor.rotation.x = -Math.PI / 2; floor.position.set(TRUST_X, 0, 0); TRUST_G.add(floor);
  box(TRUST_G, stdM('#ffffff', { map: tiled(T_WALL, 6, 2), color: col('#1a1218') }), TRUST_X - 8, TRUST_X + 8, 0, 4.5, -2.0, -1.8);
  box(TRUST_G, stdM('#141016', { metalness: 0.7, roughness: 0.35 }), TB_X - 1.5, TB_X + 1.5, TB_Y - 0.75, TB_Y + 0.8, TB_Z - 0.12, TB_Z);
  plane(TRUST_G, labelTex([{ t: 'CONFIANZA', size: 110, y: 72, c: '#F5F0E8', sp: 6 }], 1024, 140, { bg: '#08090C' }), 2.6, 0.36, TB_X, TB_Y + 0.52, TB_Z + 0.01, 0, true);
  for (let k = 0; k < 10; k++) {
    const x = TB_X - 1.3 + 0.26 * k + 0.13;
    const m = box(TRUST_G, new THREE.MeshStandardMaterial({ color: col(k ? '#2a0a14' : '#FF006E'), emissive: col(k ? '#3a0010' : '#FF006E'), emissiveIntensity: k ? 0.3 : 1.2, metalness: 0.3, roughness: 0.4 }), x - 0.1, x + 0.1, TB_Y - 0.3, TB_Y + 0.25, TB_Z, TB_Z + 0.05);
    CELLS.push(m);
    if (k) { const X = plane(TRUST_G, flatTex((g, w, h) => { g.strokeStyle = '#ff2a40'; g.lineWidth = 22; g.lineCap = 'round'; g.beginPath(); g.moveTo(24, 24); g.lineTo(w - 24, h - 24); g.moveTo(w - 24, 24); g.lineTo(24, h - 24); g.stroke(); }, 256, 256), 0.18, 0.18, x, TB_Y - 0.03, TB_Z + 0.06, 0, true); XS.push(X); }
  }
  TB_READ = plane(TRUST_G, ledTex([['1 / 10 · 10%', 512, 192, 170]], 1024, 384, '255,0,110'), 1.6, 0.6, TB_X, TB_Y - 0.55, TB_Z + 0.02, 0, true);
  for (const s of [-1, 1]) rod(TRUST_G, stdM('#1a1418', { metalness: 0.8 }), V3(TB_X + s * 1.3, TB_Y - 0.75, TB_Z - 0.06), V3(TB_X + s * 1.3, 0, TB_Z - 0.06), 0.04, 8);
}
const tKey = plight(TRUST_G, '#ffe8f0', 0, 9, TRUST_X - 0.6, 3.0, 2.4), tMag = plight(TRUST_G, '#FF006E', 0, 7, TB_X - 1.2, TB_Y, TB_Z + 0.8), tRed = plight(TRUST_G, '#ff2040', 0, 7, TB_X + 0.5, TB_Y, TB_Z + 0.9), tFill = plight(TRUST_G, '#281c2a', 0, 12, TRUST_X, 2, 4);
// ================================================================== EL CAMINO DE ORO: piso negro con vetas kintsugi doradas, faroles de oro y el espejo reconstruido al fondo
const ROAD_G = new THREE.Group(); scene.add(ROAD_G);
{
  const vein = flatTex((g, w, h) => { g.fillStyle = '#16121a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#FFB703'; g.shadowColor = '#FFB703'; g.shadowBlur = 10; g.lineWidth = 5; let sd = 5; const R = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; }; for (let k = 0; k < 14; k++) { let x = R() * w, y = R() * h, a = R() * 6.28; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 8; s++) { a += (R() - 0.5) * 0.9; x += Math.cos(a) * 40; y += Math.sin(a) * 40; g.lineTo(x, y); } g.stroke(); } }, 512, 512);
  vein.wrapS = vein.wrapT = THREE.RepeatWrapping; vein.repeat.set(8, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 10), new THREE.MeshStandardMaterial({ map: vein, emissiveMap: vein, emissive: col('#ffffff'), emissiveIntensity: 0.35, roughness: 0.5, metalness: 0.4 })); floor.rotation.x = -Math.PI / 2; floor.position.set(ROAD_X + 3, 0, 0); ROAD_G.add(floor);
  box(ROAD_G, stdM('#1a0c18'), ROAD_X - 9, ROAD_X + 15, 0, 6, -2.8, -2.6);
  for (let k = 0; k < 9; k++) { const x = ROAD_X - 4 + k * 2.0; cyl(ROAD_G, stdM('#2a2024', { metalness: 0.8 }), x, 0, 1.6, -1.6, 0.04); cyl(ROAD_G, new THREE.MeshStandardMaterial({ color: col('#FFB703'), emissive: col('#FFB703'), emissiveIntensity: 1.4 }), x, 1.6, 1.85, -1.6, 0.1, 0.07); glowSprite(ROAD_G, x, 1.75, -1.55, 0.9, '#FFB703', 0.55); }
  for (let k = 0; k < 6; k++) box(ROAD_G, neonM('#FF006E'), ROAD_X - 6 + k * 4, ROAD_X - 5.96 + k * 4, 0.3, 5.5, -2.6, -2.56);
}
const zKey = plight(ROAD_G, '#ffe8d0', 0, 10, ROAD_X + 2, 3.2, 2.5), zGold = plight(ROAD_G, '#FFB703', 0, 8, ROAD_X, 1.2, 0.8), zMag = plight(ROAD_G, '#FF006E', 0, 8, ROAD_X + 3, 2.5, -1.2), zFill = plight(ROAD_G, '#2a2030', 0, 14, ROAD_X + 2, 2, 5);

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

const T = { END: 67.0, HIST: 5.0, TRUST: 21.45, BLACK: 26.7, FLIP1: 30.42, KINT: 33.85, FLIP2: 44.35, CLOSE: 60.4 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['mirror', 0], ['hist', 'HIST'], ['trust', 'TRUST'], ['black', 'BLACK'], ['flip1', 'FLIP1'], ['kint', 'KINT'], ['flip2', 'FLIP2'], ['close', 'CLOSE']];
function setAt(t) { let s = 'mirror'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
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
// ------------------------------------------------------------------ coreografía del héroe (T8 E05): frente al espejo agrietado mientras su reflejo niega con la cabeza; sentado en la cama aplasta 5 veces el despertador;
// tirado en el sillón; se levanta prometiendo, tira la toalla; frente a la barra de confianza; frente al espejo que se suelda en oro camina de perfil 4 pasos y alza el puño; camina de perfil por el camino de oro
PS.shakeNo = { lean: 4, head: 14, ua_l: 14, fa_l: 22, ua_r: 10, fa_r: 26, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 };
PS.promise = { lean: -6, head: -10, ua_l: 10, fa_l: 30, ua_r: 120, fa_r: 40, th_l: -10, sh_l: 0, th_r: 10, sh_r: 0 };
PS.droop = { lean: 26, head: 30, ua_l: 4, fa_l: 6, ua_r: 6, fa_r: 8, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 };
PS.bedSlap = { lean: 22, head: 20, ua_l: 26, fa_l: 50, ua_r: 80, fa_r: 10, th_l: 86, sh_l: -84, th_r: 82, sh_r: -80 };
const KW = { plan: null }, RW = { plan: null };
let K_END = 0, R_END = 0;
const restX = (W) => hipOf(W.plan, 1e4).x;
const HX_M = MX - 0.75, HX_K = MX - 2.45, SIT_X = HIST_X - 0.6, SOFA_HX = SOFA_X - 0.25;
function buildPlans() {
  KW.plan = walkPlan(EV.steps.kint, HX_K, 0.42, () => 0, true); K_END = restX(KW);
  RW.plan = walkPlan(EV.steps.walk, ROAD_X - 1.6, 0.42, () => 0, true); R_END = restX(RW);
  buildShots();
}
const HITS = () => [0, 1, 2, 3, 4].map((k) => EV.apagas + 0.08 + 0.3 * k);
const DAYS = () => [EV.reputacion, EV.hechos, EV.acero];
const daysDone = (t) => DAYS().filter((q) => t >= q).length;
// el oro kintsugi: grietas del espejo y del cuerpo soldadas día a día
const kintProg = (t) => DAYS().reduce((a, q) => a + smooth(prog(t, q - 0.1, q + 0.6)) / 3, 0);
const handsOn = (t, set) => (set === 'kint' ? 0.35 * kintProg(t) + 0.65 * smooth(prog(t, EV.acero - 0.2, EV.acero + 0.3)) * (1 - 0.7 * smooth(prog(t, EV.rompes, EV.rompes + 0.3))) : set === 'close' ? 0.6 : 0);
function kin(t) {
  if (t >= T.KINT && t < T.FLIP2) return 0.15 + 0.75 * kintProg(t);
  if (t >= T.CLOSE) return 0.9 + 0.1 * smooth(prog(t, EV.cumple - 0.2, EV.cumple + 0.4));
  return 0;
}
const crackAt = (t) => (t >= T.KINT && t < T.FLIP2 ? 1 : t >= T.CLOSE ? 1 : 0);
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0 });
function seqPose(t, L, f = 0.22) {
  let p = breathe(PS[L[0][1]], t, 0.4), fs = L[0][2] || 1;
  for (let k = 1; k < L.length; k++) { const [t0, n, s] = L[k]; if (t < t0 - f) break; p = mix(p, breathe(PS[n], t, 0.4), smooth(prog(t, t0 - f, t0))); if (t >= t0 - f * 0.5 && s) fs = s; }
  return { p, fs };
}
// la toalla: en la mano hasta «tiraste», luego vuela en parábola y cae plana
const TOWEL_T0 = () => EV.tiraste + 0.1;
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = 0;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  if (set === 'mirror') {
    x = HX_M; z = HZ_M;
    p = seqPose(t, [[0, 'mirrorLook'], [EV.confias - 0.1, 'lookUp'], [EV.porque - 0.1, 'recoil'], [EV.mientes + 0.3, 'cover'], [EV.dias - 0.1, 'droop']], 0.18).p;
    y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = t < EV.porque ? 'unsure' : 'shock';
  } else if (set === 'hist') {
    if (t < EV.quedas - 0.05) {
      x = SIT_X; z = 0.25;
      const H = HITS(); let L = [[T.HIST, 'bedSit'], [EV.manana - 0.1, 'bedSit']];
      H.forEach((q) => { L.push([q - 0.12, 'bedSlap'], [q + 0.12, 'bedSit']); });
      L.push([EV.hoy - 0.1, 'bedSit']);
      p = seqPose(t, L, 0.1).p; y = BED_TOP + 0.05;
      // la mano derecha aplasta el despertador en cada golpe
      let gr = 0; for (const q of H) gr = Math.max(gr, smooth(prog(t, q - 0.14, q - 0.02)) * (1 - smooth(prog(t, q + 0.04, q + 0.16))));
      if (gr > 0) r.ikW.push({ side: 'r', amt: gr, w: V3(NS_X - 0.02, NS_TOP + 0.22, AL_Z) });
      r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.48, 0, z) }, { side: 'l', amt: 1, w: V3(x + 0.4, 0, z) });
      r.mood = t < EV.apagas ? 'tired' : t < EV.hoy ? 'grumpy' : 'smug';
    } else if (t < EV.esta - 0.15) {
      x = SOFA_HX; z = -0.75; p = seqPose(t, [[EV.quedas, 'slump'], [EV.sillon, 'slumpCan']], 0.2).p; y = SOFA_SEAT + 0.07;
      r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.52, 0, z) }, { side: 'l', amt: 1, w: V3(x + 0.44, 0, z) }); r.mood = 'numb';
    } else {
      x = SOFA_HX + 0.1; z = 0.25;
      p = seqPose(t, [[EV.esta - 0.15, 'promise'], [EV.martes - 0.1, 'droop'], [EV.tiraste - 0.2, 'windup'], [TOWEL_T0(), 'throwF'], [TOWEL_T0() + 0.5, 'droop'], [EV.luego - 0.1, 'shrug'], [EV.mente - 0.1, 'tapHead'], [EV.ahora - 0.1, 'chest'], [EV.cambiar + 0.3, 'droop']], 0.18).p;
      y = supportDepth(p) + 0.02; plant(x, 0, z);
      r.mood = t < EV.martes ? 'smug' : t < EV.luego ? 'tired' : t < EV.ahora ? 'unsure' : t < EV.cambiar + 0.3 ? 'smug' : 'hurt';
    }
  } else if (set === 'trust') {
    x = TB_X - 1.6; z = 0.3;
    p = seqPose(t, [[T.TRUST, 'stand'], [EV.amigo - 0.1, 'lookUp'], [EV.nueve + 0.4, 'stand'], [EV.confiarias - 0.15, 'shrug']], 0.2).p;
    y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = t < EV.confiarias ? 'unsure' : 'hurt';
  } else if (set === 'kint') {
    z = HZ_M;
    if (t < KW.plan.FE[0].t - 0.45) { x = HX_K; p = seqPose(t, [[T.KINT, 'heroStand'], [EV.reputacion - 0.1, 'chest'], [EV.hechos - 0.1, 'heroStand']], 0.2).p; y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = 'focus'; }
    else if (t < KW.plan.FE[KW.plan.FE.length - 1].t + 0.1) { const o = walkActor(r, KW.plan, t, PS.walkProud, z); x = o.x; y = o.y; p = o.p; r.mood = 'proud'; }
    else { x = K_END; p = seqPose(t, [[K_END, 'heroStand'], [EV.acero - 0.15, 'fistUp'], [EV.rompes - 0.1, 'cover'], [EV.dentro + 0.3, 'heroStand']], 0.2).p; y = supportDepth(p) + 0.02; plant(x, 0, z); r.mood = t < EV.rompes ? 'proud' : t < EV.dentro + 0.3 ? 'hurt' : 'focus'; }
  } else if (set === 'close') {
    z = 0;
    if (t < RW.plan.FE[RW.plan.FE.length - 1].t + 0.1) { const o = walkActor(r, RW.plan, t, PS.walkProud, z); x = o.x; y = o.y; p = o.p; }
    else { x = R_END; p = seqPose(t, [[R_END, 'heroStand'], [EV.cumple - 0.15, 'fistUp']], 0.2).p; y = supportDepth(p) + 0.02; plant(x, 0, z); }
    r.mood = 'proud';
  } else { x = 0; y = 1; r.alpha = 0; p = PS.stand; }
  if (!FLAT[set]) { const g = kin(t); r.spark = g; r.gold = 0.12 * g; r.cracks = crackAt(t); }
  r.pose = p; r.plan = null;
  if (y === null) y = supportDepth(p) + 0.022;
  r.hip = V3(x, y, z);
  return r;
}
function shadowAt(t) { const r = ACT0(); r.alpha = 0; r.hip = V3(0, -5, 0); r.pose = PS.stand; return r; }
// el reflejo: el héroe espejado en x respecto al cristal; en el gancho niega con la cabeza, decepcionado
function reflectOf(A, t, set) {
  const R = { ...A, fs: -(A.fs || 1), ikW: A.ikW.map((q) => ({ ...q, w: V3(2 * MX - q.w.x, q.w.y, q.w.z) })), legW: A.legW.map((q) => ({ ...q, w: V3(2 * MX - q.w.x, q.w.y, q.w.z) })), hip: V3(2 * MX - A.hip.x, A.hip.y, A.hip.z) };
  if (set === 'mirror') { const sh = smooth(prog(t, EV.porque - 0.2, EV.porque + 0.1)); R.pose = mix(breathe(PS.mirrorLook, t, 0.5), { ...PS.shakeNo, head: PS.shakeNo.head + 16 * Math.sin(t * 13) }, sh); R.mood = sh > 0.5 ? 'hurt' : 'numb'; R.ikW = []; }
  return R;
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

MOOD.awkward = { smile: 0.5, brow: -0.7 };
// ------------------------------------------------------------------ el estado de cada decorado
const lightUp = (t, set) => (set === 'kint' ? kintProg(t) : set === 'close' ? 1 : 0);
// cada tarjeta de promesa cae girando desde arriba, golpea el piso y se parte en dos mitades que se separan
const CARD_AT = () => [[EV.manana, BED_X0 + 0.5, 0.55], [EV.hoy, SOFA_X - 1.3, 0.45], [EV.esta, SOFA_X + 1.1, 0.1]];
function cardState(k, t) {
  const [t0, x, z] = CARD_AT()[k]; if (t < t0) return null;
  const y0 = 2.6, fall = 0.75, dt = t - t0;
  if (dt < fall) { const u = dt / fall; return { x: x + 0.1 * Math.sin(dt * 5 + k), y: lerp(y0, 0.012, u * u), z, rx: -Math.PI / 2 * u * u + 0.4 * Math.sin(dt * 7) * (1 - u), ry: 0.4 * Math.sin(dt * 3 + k), sep: 0 }; }
  const e = 1 - Math.exp(-(dt - fall) * 7);
  return { x, y: 0.012 + 0.002 * k, z, rx: -Math.PI / 2, ry: 0, sep: e };
}
function updateWorld(t, set) {
  MIR_G.visible = set === 'mirror' || set === 'kint'; HIST_G.visible = set === 'hist'; TRUST_G.visible = set === 'trust'; ROAD_G.visible = set === 'close';
  if (MIR_G.visible) {
    const c = set === 'mirror' ? smooth(prog(t, EV.porque - 0.05, EV.porque + 0.15)) : 1, k = set === 'kint' ? kintProg(t) : 0;
    const rot = set === 'kint' ? pulseOn(t, EV.rompes, 1.4) : 0;
    CRACK_W.material.opacity = c * (0.9 - 0.75 * k); CRACK_W.scale.set(0.6 + 0.4 * c, 0.6 + 0.4 * c, 1);
    CRACK_W.material.color.set(rot > 0.05 ? '#ff4a9a' : '#ffffff');
    CRACK_G.material.opacity = Math.min(1, k * 1.1) * (1 - 0.6 * rot) * (0.85 + 0.15 * Math.sin(t * 6));
    GLASS.material.color.set(set === 'kint' ? lerpC('#3a1838', '#4a3410', k) : '#3a1838');
    MIR_GLOW.material.color.set(set === 'kint' && rot < 0.2 ? '#FFB703' : '#FF006E'); MIR_GLOW.material.opacity = set === 'kint' ? 0.12 + 0.3 * k + 0.3 * pulseOn(t, EV.acero, 0.8) : 0.12 + 0.35 * pulseOn(t, EV.porque, 0.8);
  }
  if (set === 'hist') {
    const H = HITS(); let sq = 0; for (const q of H) sq = Math.max(sq, pulseOn(t, q, 0.18));
    ALARM.scale.set(1 + 0.15 * sq, 1 - 0.3 * sq, 1 + 0.15 * sq); ALARM.rotation.z = 0.05 * Math.sin(t * 60) * (t < H[0] && t > EV.manana ? 1 : 0);
    const off = t >= H[4] + 0.05; ALARM_LED.material.color.setScalar(off ? 0.25 : (t > EV.manana && Math.floor(t * 4) % 2) ? 0.5 : 1);
    // la toalla: en la mano (sigue la muñeca vía LAST_J del cuadro anterior) y luego vuela al piso
    const t0 = TOWEL_T0(), hx = SOFA_HX + 0.1;
    if (t < EV.esta - 0.15) { TOWEL.visible = false; }
    else if (t < t0) { TOWEL.visible = true; TOWEL.position.set(hx + 0.32, 1.05, 0.32); TOWEL.rotation.set(1.3, 0, 0.2); }
    else { const u = Math.min(1, (t - t0) / 0.7); TOWEL.visible = true; TOWEL.position.set(hx + 0.32 + 1.3 * u, Math.max(0.011, 1.05 + 1.3 * u - 2.35 * u * u), 0.32 + 0.3 * u); TOWEL.rotation.set(1.3 * (1 - u), u * 4, 0.2 * (1 - u)); }
    CARDS.forEach((C, k) => { const s = cardState(k, t); for (const m of C.hs) m.visible = !!s; if (!s) return;
      C.hs.forEach((m, side) => { const sg = side ? 1 : -1; m.position.set(s.x + sg * 0.06 * s.sep, s.y + 0.0005 * side, s.z + sg * 0.03 * s.sep); m.rotation.set(s.rx, 0, 0, 'YXZ'); m.rotation.y = s.ry + sg * 0.22 * s.sep; }); });
  }
  if (set === 'trust') {
    const bl = Math.floor(t * 6) % 2; CELLS[0].material.color.set(bl ? '#FF006E' : '#ff2040'); CELLS[0].material.emissive.set(bl ? '#FF006E' : '#ff2040'); CELLS[0].material.emissiveIntensity = 1.0 + 0.6 * bl;
    XS.forEach((X, k) => { const q = EV.fallara + (EV.diez + 0.2 - EV.fallara) * k / 8; const u = easeOut(prog(t, q, q + 0.08)); X.visible = t >= q; X.scale.setScalar(Math.max(0.01, u * (1 + 0.6 * (1 - u)))); });
    TB_READ.material.color.setScalar(t > EV.nueve && Math.floor(t * 5) % 2 ? 0.55 : 1);
  }
}
// ------------------------------------------------------------------ el reflejo del espejo (en el gancho y en la soldadura kintsugi)
let SHADOW_J = null, MOCK_J = [];
const ST_REFL = { color: '#e8d0e4', back: '#b89ab0', ink: '#120612', glow: 'rgba(255,0,110,0.16)', rim: { col: 'rgba(255,0,110,1)', dx: -1.6, dy: -1.6, wid: 2.0, blur: 6, a: 0.9 } };
let LAST_A = null;
function postActor(t, set, A, J) { LAST_A = A; }
function drawMockers(t, fr, set) {
  for (const k of [1, 2, 3, 4]) PL[k].m.visible = false; PLW.m.visible = false; SHADOW_J = null; MOCK_J = [];
  if ((set === 'mirror' || set === 'kint') && LAST_A) {
    const R = reflectOf(LAST_A, t, set), g = set === 'kint' ? kin(t) : 0;
    const st = set === 'kint' && g > 0.3 ? { ...ST_REFL, color: '#f6ecd8', rim: { ...ST_REFL.rim, col: 'rgba(255,183,3,1)' }, glow: `rgba(255,183,3,${0.1 + 0.35 * g})` } : ST_REFL;
    const J = drawActor(PL[1], R, t, fr, { ...st, seed: 41, face: face({ ink: st.ink, ...(MOOD[R.mood] || {}) }) });
    MOCK_J = [{ J, pl: PL[1] }];
  }
  return MOCK_J;
}
// ------------------------------------------------------------------ estilo del héroe: tinta negra sobre crema; rim magenta del espejo y del cuarto; oro kintsugi al soldarse y en el camino
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#08090D' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function handGlow(fc, h, t) {
  return (J, k, f) => {
    fc(J, k, f); if (h <= 0.01) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const p of [J.ha_l, J.ha_r]) {
      const R = SEG.head * k * (0.9 + 0.25 * Math.sin(t * 13 + p[0])), g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], R);
      g.addColorStop(0, `rgba(255,250,230,${0.95 * h})`); g.addColorStop(0.3, `rgba(255,183,3,${0.6 * h})`); g.addColorStop(0.7, `rgba(255,0,110,${0.25 * h})`); g.addColorStop(1, 'rgba(255,0,110,0)');
      ctx.fillStyle = g; ctx.fillRect(p[0] - R, p[1] - R, 2 * R, 2 * R);
    }
    ctx.restore();
  };
}
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'kint' || set === 'close' ? rimC(g > 0.3 ? 'rgba(255,183,3,1)' : 'rgba(255,0,110,1)', 1, 1.6) : set === 'trust' ? rimC('rgba(255,32,64,1)', 1, 1.6) : rimC('rgba(255,0,110,1)', 1, 1.6);
  const fc = handGlow(face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) }), handsOn(t, set), t);
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,183,3,${0.15 + 0.45 * g})` : 'rgba(255,0,110,0.1)', rim, face: fc };
}
// ------------------------------------------------------------------ cielo: interiores oscuros (la nave de la rueda, la oficina de noche, la nave del empujón, la sala de la pizarra)
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const L = lightUp(t, set), g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  for (const [o, c] of [[0, lerpC('#06040a', '#1a1404', L)], [0.6, lerpC('#0c0812', '#201806', L)], [1, lerpC('#140c16', '#2a1e08', L)]]) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; CLOUDS.forEach((m) => { m.visible = false; }); MOUNT.forEach((m) => { m.visible = false; });
  starPts.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; de perfil o 3/4 de frente, nunca desde atrás; primerísimos planos: el cristal que se agrieta con el reflejo,
// la mano que aplasta el despertador, la barra de confianza 1/10, la cara en «¿confiarías?», el espejo soldado en oro y la caminata de oro de perfil)
const SHOTS = [];
function buildShots() {
  SHOTS.length = 0;
  SHOTS.push([0, 'mWide'], [EV.porque - 0.15, 'mGlass'], [EV.dias - 0.1, 'mMid'],
    [T.HIST, 'hWide'], [EV.apagas - 0.2, 'hAlarm'], [EV.hoy - 0.1, 'hBed'], [EV.quedas - 0.05, 'hSofa'], [EV.esta - 0.15, 'hStand'], [EV.luego - 0.1, 'hMid'],
    [T.TRUST, 'tWide'], [EV.amigo - 0.15, 'tBar'], [EV.confiarias - 0.15, 'tFace'],
    [T.KINT, 'kWide'], [EV.hechos - 0.15, 'kGlass'], [KW.plan.FE[0].t - 0.35, 'kWalk'], [EV.acero - 0.15, 'kFist'], [EV.rompes - 0.1, 'kMid'],
    [T.CLOSE, 'zWalk'], [EV.guarda - 0.2, 'zFinal']);
}
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i, t1: (SHOTS[i + 1] || [T.END])[0] }; }
function camKeys(t, set, A) {
  const sh = shotAt(t), U = prog(t, sh.t0, sh.t1), hx = A.hip.x, hy = A.hip.y;
  switch (sh.key) {
    case 'mWide': return { tx: MX - 0.2, ty: 1.35, tz: 0.3, d: lerp(4.6, 4.2, U), yaw: -0.75, el: 0.05 };
    case 'mGlass': return { tx: MX + 0.1, ty: 1.45, tz: 0.55, d: lerp(2.3, 2.1, U), yaw: -0.95, el: 0.04 };
    case 'mMid': return { tx: MX - 0.3, ty: 1.3, tz: 0.35, d: lerp(3.4, 3.2, U), yaw: -0.7, el: 0.05 };
    case 'hWide': return { tx: HIST_X + 0.2, ty: 1.4, tz: -0.2, d: lerp(5.6, 5.2, U), yaw: 0.1, el: 0.08 };
    case 'hAlarm': return { tx: NS_X - 0.3, ty: NS_TOP + 0.55, tz: AL_Z + 0.1, d: lerp(2.3, 2.15, U), yaw: 0.55, el: 0.1 };
    case 'hBed': return { tx: SIT_X + 0.3, ty: 1.0, tz: 0.1, d: lerp(3.0, 2.8, U), yaw: 0.3, el: 0.08 };
    case 'hSofa': return { tx: SOFA_X, ty: 1.0, tz: -0.6, d: lerp(3.6, 3.3, U), yaw: 0.15, el: 0.1 };
    case 'hStand': return { tx: SOFA_HX + 0.6, ty: 1.25, tz: 0.2, d: lerp(3.6, 3.4, U), yaw: 0.3, el: 0.06 };
    case 'hMid': return { tx: SOFA_HX + 0.3, ty: 1.4, tz: 0.2, d: lerp(3.0, 2.7, U), yaw: 0.55, el: 0.05 };
    case 'tWide': return { tx: TB_X - 0.3, ty: 1.55, tz: -0.3, d: lerp(6.4, 6.0, U), yaw: 0.15, el: 0.06 };
    case 'tBar': return { tx: TB_X - 0.6, ty: TB_Y + 0.15, tz: TB_Z, d: lerp(2.9, 2.7, U), yaw: 0.08, el: 0.02 };
    case 'tFace': return { tx: hx + 0.05, ty: hy + 0.9, tz: 0.3, d: lerp(1.5, 1.35, U), yaw: 0.8, el: 0.02 };
    case 'kWide': return { tx: MX - 1.4, ty: 1.4, tz: 0.3, d: lerp(5.6, 5.2, U), yaw: -0.5, el: 0.05 };
    case 'kGlass': return { tx: MX + 0.1, ty: 1.45, tz: 0.55, d: lerp(2.4, 2.2, U), yaw: -0.95, el: 0.04 };
    case 'kWalk': return { tx: hx + 0.4, ty: 1.3, tz: HZ_M, d: 3.4, yaw: -0.15, el: 0.04 };
    case 'kFist': return { tx: MX - 0.4, ty: 1.45, tz: 0.35, d: lerp(3.0, 3.3, U), yaw: -0.7, el: 0.06 };
    case 'kMid': return { tx: MX - 0.5, ty: 1.35, tz: 0.35, d: lerp(3.4, 3.6, U), yaw: -0.6, el: 0.05 };
    case 'zWalk': return { tx: hx + 0.15, ty: hy + 0.2, tz: 0, d: 2.3, yaw: 0.12, el: 0.03 };
    case 'zFinal': return { tx: hx + 0.4, ty: 2.0, tz: -0.2, d: lerp(4.4, 4.9, U), yaw: 0.2, el: 0.06 };
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
const pulseOn = (t, t0, tau) => (t >= t0 ? pulse(t, t0, tau) : 0);
function shakeAmt(t) {
  let s = 0.004 + 0.04 * pulseOn(t, EV.porque, 0.6) + 0.02 * pulseOn(t, EV.quedas, 0.4) + 0.02 * pulseOn(t, EV.tiraste, 0.4) + 0.02 * pulseOn(t, EV.nueve, 0.4) + 0.02 * pulseOn(t, EV.confiarias, 0.4)
    + 0.03 * pulseOn(t, EV.reputacion, 0.5) + 0.03 * pulseOn(t, EV.hechos, 0.5) + 0.06 * pulseOn(t, EV.acero, 0.7) + 0.03 * pulseOn(t, EV.rompes, 0.5) + 0.03 * pulseOn(t, EV.sigueme, 0.4) + 0.04 * pulseOn(t, EV.final, 0.4);
  for (const q of HITS()) s += 0.025 * pulseOn(t, q, 0.2);
  return s;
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
const ALL_L = () => [mKey, mMag, mGold, mFill, hKey, hWin, hAl, hFill, tKey, tMag, tRed, tFill, zKey, zGold, zMag, zFill];
function setLights(t, set, A) {
  heroL.position.copy(A.hip).add(V3(0.5, 0.7, 0.8));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  const g = kin(t), L = lightUp(t, set);
  moonL.intensity = 0.1; moonL.color.set('#c0c8e0');
  keyL.intensity = 0.25; keyL.color.set('#f0f0ff'); keyL.position.set(A.hip.x + 2, 5, A.hip.z + 6);
  heroL.color.set('#ffd070'); heroL.intensity = 0.2 + 2.0 * g;
  for (const Lt of ALL_L()) Lt.intensity = 0;
  renderer.toneMappingExposure = 1.3;
  hemi.groundColor.set('#050505');
  if (set === 'mirror' || set === 'kint') {
    mKey.intensity = 7; mMag.intensity = set === 'kint' ? 5 * (1 - L) + 6 * pulseOn(t, EV.rompes, 1.2) : 7 + 8 * pulseOn(t, EV.porque, 0.8); mGold.intensity = set === 'kint' ? 3 + 12 * L + 10 * pulseOn(t, EV.acero, 0.8) : 0; mFill.intensity = 2.4;
    hemi.color.set(L > 0.4 ? '#2a2414' : '#2a1a28'); hemi.intensity = 0.5; F('#0a060a', 0.02);
  } else if (set === 'hist') {
    hKey.intensity = 6; hWin.intensity = 6; hAl.intensity = 2 + 5 * (t > EV.manana && t < HITS()[4] ? (Math.floor(t * 4) % 2) : 0); hFill.intensity = 2.6;
    hemi.color.set('#2a2030'); hemi.intensity = 0.55; F('#0c080c', 0.02);
  } else if (set === 'trust') {
    tKey.intensity = 5; tMag.intensity = 4 + 4 * (Math.floor(t * 6) % 2); tRed.intensity = 3 + 6 * pulseOn(t, EV.nueve, 0.6); tFill.intensity = 2.2;
    hemi.color.set('#24161e'); hemi.intensity = 0.5; F('#0a0608', 0.02);
  } else if (set === 'close') {
    zKey.intensity = 7; zGold.position.copy(A.hip).add(V3(0.3, 0.3, 0.8)); zGold.intensity = 8 + 6 * pulseOn(t, EV.cumple, 0.8); zMag.intensity = 4; zFill.intensity = 2.6;
    hemi.color.set('#2a2414'); hemi.intensity = 0.55; F('#0c0808', 0.018);
  }
}
// ------------------------------------------------------------------ partículas: polvo; esquirlas de cristal del espejo; chispas en cada manotazo; polvo de oro en la soldadura y en el camino
function particles(t, set, A, J) {
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; } RAINL.visible = false;
  rainGeo.attributes.position.needsUpdate = true;
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  for (let i = 0; i < MIST_N; i++) mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  mistPts.done();
  const L = lightUp(t, set);
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null; const ph = (t * (0.02 + 0.02 * s.e) + s.a) % 1;
    if (!FLAT[set]) {
      const cx = set === 'mirror' || set === 'kint' ? MIRROR_X : set === 'hist' ? HIST_X : set === 'trust' ? TRUST_X : A.hip.x + 1;
      const c = L > 0.3 ? [1, 0.85, 0.4] : [1, 0.7, 0.85];
      o = [cx - 3 + s.b * 6, 0.2 + ph * 3, -1.4 + s.c * 2.4, c, (0.1 + 0.25 * L) * Math.sin(Math.PI * ph), 0.004 + 0.004 * s.e];
    }
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const bursts = [];
  if (set === 'mirror' && t >= EV.porque && t < EV.porque + 1.4) bursts.push([EV.porque, V3(MX - 0.05, 1.55, 0.1), 1.2, [1, 0.85, 0.95], [1, 0, 0.43]]);
  if (set === 'hist') { for (const q of HITS()) if (t >= q && t < q + 0.6) bursts.push([q, V3(NS_X, NS_TOP + 0.2, AL_Z), 0.5, [1, 0, 0.43], [1, 1, 1]]); CARD_AT().forEach(([q], k) => { const tl = q + 0.75; if (t >= tl && t < tl + 0.8) bursts.push([tl, V3(CARD_AT()[k][1], 0.05, CARD_AT()[k][2]), 0.6, [0.96, 0.94, 0.9], [1, 0, 0.43]]); }); }
  if (set === 'kint') { for (const q of DAYS()) if (t >= q && t < q + 1.2) bursts.push([q, V3(MX - 0.05, 1.4, 0.2), 1.5, [1, 0.72, 0.01], [1, 1, 0.8]]); if (t >= EV.acero && t < EV.acero + 1.2) bursts.push([EV.acero, chest.clone(), 1.8, [1, 0.72, 0.01], [1, 0, 0.43]]); }
  if (set === 'close' && t >= EV.final) bursts.push([EV.final, chest.clone(), 2.4, [1, 0.72, 0.01], [1, 0, 0.43]]);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 300 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.0 + 2.2 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.4 + s.c * 1.8;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.7;
      if (dt >= 0 && dt < 0.4 + 0.8 * s.d && y > 0.01) o = [x, y, zz, i % 3 === 2 ? [1, 1, 1] : i % 2 ? b[3] : b[4], 1.3 * (1 - dt / (0.4 + 0.8 * s.d)), (b[2] < 1 ? 0.004 : 0.008) + 0.012 * s.e];
    } else if (i >= 300 && i < 400 && !FLAT[set] && A.alpha > 0 && kin(t) > 0.3 && J) {
      // el aura dorada: motas que suben desde el cuerpo
      const ph = (t * (0.5 + 0.5 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
      o = [chest.x + Math.cos(a2) * (0.15 + 0.2 * s.c), chest.y - 0.5 + ph * 1.4, chest.z + Math.sin(a2) * 0.15, i % 3 ? [1, 0.72, 0.01] : [1, 0.95, 0.6], kin(t) * 0.8 * Math.sin(Math.PI * ph), 0.004 + 0.006 * s.d];
    } else if (i >= 400 && A.alpha > 0 && !FLAT[set] && handsOn(t, set) > 0.02 && J) {
      const h = handsOn(t, set), p = J.world(i % 2 ? J.ha_l : J.ha_r), ph = (t * (0.8 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
      o = [p.x + Math.cos(a2) * (0.04 + 0.12 * ph), p.y + ph * 0.3, p.z + Math.sin(a2) * 0.06, i % 3 ? [1, 0.72, 0.01] : [1, 0, 0.43], h * 0.8 * Math.sin(Math.PI * ph), 0.004 + 0.006 * s.d];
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
  if (set === 'black') {
    // JAMÁS. seco y demoledor sobre negro puro; luego ESO HACES CONTIGO. en magenta (y el silencio duro)
    fullBg('#020203');
    const q = EV.jamas - 0.04, e = 1 + 0.3 * (1 - easeOut(prog(t, q, q + 0.1)));
    if (t >= q) {
      ctx.save(); ctx.translate(540 + jit(fr, 3, 6 * pk(EV.jamas, 0.4)), 760); ctx.scale(e, e); ctx.font = `900 250px ${SANS}`; ctx.letterSpacing = '-8px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const s = Math.min(1, 800 / ctx.measureText('JAMÁS.').width); ctx.scale(s, s); ctx.shadowColor = PK.mag; ctx.shadowBlur = 40; ctx.fillStyle = PK.white; ctx.fillText('JAMÁS.', 0, 0); ctx.shadowBlur = 0; ctx.letterSpacing = '0px'; ctx.restore();
    }
    if (t >= EV.exactamente - 0.05) boxWord('ESO HACES', TEXT_X, 1010, 640, 130, 110, PK.mag, PK.coal, EV.exactamente - 0.05, t, -0.02);
    if (t >= EV.contigo - 0.05) boxWord('CONTIGO.', TEXT_X, 1160, 560, 130, 110, PK.cream, PK.coal, EV.contigo - 0.05, t, 0.02);
    RESERVED.push([90, 190, 990, 1430]);
    return;
  }
  const shk = set === 'flip1' ? 8 + 60 * pk(T.FLIP1, 0.55) + 26 * pk(EV.confianza, 0.35) + 34 * pk(EV.arregla, 0.4) + 24 * pk(EV.bonitas, 0.35)
    : 3 + 26 * pk(T.FLIP2, 0.3) + 14 * Math.max(pk(EV.uno, 0.3), pk(EV.dos, 0.3), pk(EV.tres, 0.3)) + 12 * Math.max(pk(EV.horas, 0.3), pk(EV.ganas2, 0.3), pk(EV.caminar, 0.3));
  ctx.save(); ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'flip1') {
    // Póster Flip #1 magenta ácido: CONFIANZA = / CUMPLIR / TU PALABRA y «frases bonitas» tachado (tiembla con el drop)
    fullBg(PK.mag); halftone(860, 1500, 600, '8,9,12', 0.22); halftone(150, 300, 360, '255,183,3', 0.2);
    ctx.save(); ctx.globalAlpha = 0.09; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('PALABRA · CUMPLE · PALABRA ·', ((q * 280 + t * 90) % 560) - 280, q * 125, 80, PK.coal); ctx.restore();
    const f = flipIn(t, T.FLIP1); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    BIG('CONFIANZA =', TEXT_X, 340, 130, PK.cream, PK.coal, EV.confianza - 0.12, t, -0.03, 780);
    boxWord('CUMPLIR', TEXT_X, 530, 640, 180, 160, PK.coal, PK.gold, EV.arregla - 0.05, t, 0.025);
    BIG('TU PALABRA', TEXT_X, 730, 140, PK.cream, PK.coal, EV.frases - 0.1, t, -0.02, 780);
    if (t >= EV.bonitas - 0.05) { excuseCard(TEXT_X, 940, 720, '«frases bonitas»', -0.03, t, EV.bonitas - 0.05, EV.bonitas + 0.3); }
    if (t >= EV.espejo - 0.05) { const e = 1 + 0.9 * (1 - easeOut(prog(t, EV.espejo - 0.05, EV.espejo + 0.05))); stampMark(TEXT_X + 30, 1180, 1.0 * e, -0.05, 1, 'FRENTE AL ESPEJO: NO', PK.coal, true); }
    ctx.restore(); RESERVED.push([90, 190, 990, 1320]);
  } else if (set === 'flip2') {
    // Póster Flip #2 papel crema: RECONSTRUYE TU PALABRA · HOY MISMO · 1 · 1 PROMESA EN 24H / 2 · CÚMPLELA SIN EXCUSAS / 3 · 7 DÍAS DE ACERO
    fullBg(PK.cream); halftone(200, 1600, 560, '8,9,12', 0.08); halftone(900, 300, 380, '255,0,110', 0.14);
    ctx.save(); ctx.globalAlpha = 0.06; ctx.translate(540, 960); ctx.rotate(-0.1); for (let q = -9; q <= 9; q++) txtC('TU PALABRA VALE ORO ·', ((q * 280 + t * 60) % 560) - 280, q * 125, 80, PK.coal); ctx.restore();
    const f = flipIn(t, T.FLIP2); ctx.save(); ctx.translate(540, 760); ctx.scale(f.s, f.s); ctx.rotate(f.r); ctx.translate(-540, -760);
    ctx.save(); ctx.translate(TEXT_X, 320); ctx.rotate(-0.02); ctx.fillStyle = 'rgba(8,9,12,0.3)'; ctx.fillRect(-380 + 12, -70 + 12, 760, 140); ctx.fillStyle = PK.coal; ctx.fillRect(-380, -70, 760, 140); { ctx.font = `900 84px ${SANS}`; ctx.letterSpacing = '-3px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s = Math.min(1, 700 / ctx.measureText('RECONSTRUYE TU PALABRA').width); ctx.save(); ctx.scale(s, s); ctx.fillStyle = PK.gold; ctx.fillText('RECONSTRUYE TU PALABRA', 0, 6); ctx.restore(); ctx.letterSpacing = '0px'; } ctx.restore();
    if (t >= EV.hoy2 - 0.05) { const q = EV.hoy2 - 0.05, e = 1 + 0.9 * (1 - easeOut(prog(t, q, q + 0.1))); stampMark(TEXT_X + 120, 455, 0.8 * e, 0.05, 1, 'HOY MISMO', PK.mag, true); }
    const ROWS = [['1 · 1 PROMESA EN 24H', EV.uno, EV.horas, PK.coal, PK.cream], ['2 · CÚMPLELA SIN EXCUSAS', EV.dos, EV.ganas2, PK.mag, PK.coal], ['3 · 7 DÍAS DE ACERO', EV.tres, EV.caminar, PK.gold, PK.coal]];
    ROWS.forEach(([s, q, ok, bg, fg], k) => {
      if (t < q - 0.05) return; const e = 1 + 0.6 * (1 - easeOut(prog(t, q - 0.05, q + 0.1))), y = 650 + k * 215;
      ctx.save(); ctx.translate(TEXT_X - 20, y); ctx.scale(e, e); ctx.rotate(k % 2 ? 0.012 : -0.012);
      ctx.fillStyle = 'rgba(8,9,12,0.3)'; ctx.fillRect(-370 + 12, -70 + 12, 740, 140); ctx.fillStyle = bg; ctx.fillRect(-370, -70, 740, 140); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-370, -70, 740, 140);
      ctx.font = `900 64px ${SANS}`; ctx.letterSpacing = '-2px'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const sc = Math.min(1, 560 / ctx.measureText(s).width); ctx.save(); ctx.translate(-340, 6); ctx.scale(sc, sc); ctx.fillStyle = fg; ctx.fillText(s, 0, 0); ctx.restore(); ctx.letterSpacing = '0px';
      if (t >= ok) { const u = easeOut(prog(t, ok, ok + 0.15)); ctx.save(); ctx.translate(300, 0); ctx.scale(u, u); ctx.fillStyle = k === 2 ? PK.coal : PK.gold; ctx.beginPath(); ctx.arc(0, 0, 48, 0, 7); ctx.fill(); INK(8); ctx.stroke(); ctx.strokeStyle = k === 2 ? PK.gold : PK.coal; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-20, 2); ctx.lineTo(-5, 18); ctx.lineTo(22, -16); ctx.stroke(); ctx.restore(); }
      ctx.restore();
    });
    if (t >= EV.postura - 0.1) { const e = 1 + 0.8 * (1 - easeOut(prog(t, EV.postura - 0.1, EV.postura + 0.05))); stampMark(TEXT_X + 40, 1310, 0.85 * e, 0.05, 1, 'MIRA TU POSTURA', PK.coal, true); }
    ctx.restore(); RESERVED.push([90, 190, 990, 1390]);
  }
  ctx.restore();
}
// ------------------------------------------------------------------ rótulos sobre el 3D
function topTag(txt, bg, fg, y, t0, t, rot = -0.02, crossed = false) {
  if (t < t0) return null; const e = 1 + 0.6 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.font = `900 64px ${SANS}`; const w = Math.min(800, ctx.measureText(txt).width + 64);
  ctx.translate(TEXT_X, y); ctx.scale(e, e); ctx.rotate(rot); ctx.fillStyle = bg; ctx.fillRect(-w / 2, -52, w, 104); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-w / 2, -52, w, 104); { const k = Math.min(1, (w - 50) / ctx.measureText(txt).width); ctx.save(); ctx.scale(k, k); ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 4); ctx.restore(); }
  if (crossed) strike(-w / 2 + 20, 30, w / 2 - 20, -30, easeOut(prog(t, t0 + 0.12, t0 + 0.3)), PK.red, 14);
  ctx.restore();
  return [TEXT_X - w / 2, y - 64, TEXT_X + w / 2, y + 64];
}
const stampAt = (txt, y, c, t0, t, rot = -0.05, s = 1.05) => { if (t < t0) return null; const e = 1 + 1.0 * (1 - easeOut(prog(t, t0, t0 + 0.1))); stampMark(TEXT_X, y, s * e, rot, 1, txt, c, true); return [110, y - 100, 970, y + 100]; };
// el despertador 24 h limpio (x: 310..770, dentro de 130..950); tiembla y destella en cada manotazo
function clock2D(t, y, txt, t0, hit = 0) {
  if (t < t0) return null; const e = 1 + 0.5 * (1 - easeOut(prog(t, t0, t0 + 0.12))) - 0.12 * hit;
  ctx.save(); ctx.translate(TEXT_X + 10 * hit * Math.sin(t * 90), y); ctx.scale(e, e); ctx.rotate(-0.015 + 0.04 * hit * Math.sin(t * 70));
  ctx.fillStyle = 'rgba(8,9,12,0.92)'; rrect(ctx, -230, -78, 460, 156, 20); ctx.fill(); ctx.strokeStyle = hit > 0.3 ? PK.white : PK.mag; ctx.lineWidth = 6 + 6 * hit; rrect(ctx, -230, -78, 460, 156, 20); ctx.stroke();
  ctx.font = `900 120px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = PK.mag; ctx.shadowBlur = 22; ctx.fillStyle = '#ffd0e4'; ctx.fillText(txt, 0, 8); ctx.shadowBlur = 0;
  ctx.restore();
  return [TEXT_X - 240, y - 90, TEXT_X + 240, y + 90];
}
function overlays(t, set, fr, J) {
  const R = [], P = (r) => { if (r) R.push(r); };
  if (set === 'mirror') {
    if (t >= 0.2 && t < EV.porque - 0.1) P(topTag('¿NO CONFÍAS EN TI?', PK.cream, PK.coal, 330, 0.2, t, -0.02));
    if (t >= EV.porque - 0.05) P(stampAt('[ PROMESAS ROTAS ]', 340, PK.mag, EV.porque - 0.05, t, -0.05, 1.0));
  }
  if (set === 'hist') {
    if (t < EV.quedas - 0.1) { let h = 0; for (const q of HITS()) h = Math.max(h, pulseOn(t, q, 0.2)); P(clock2D(t, 330, '06:00', T.HIST + 0.05, h)); }
    if (t >= EV.mira - 0.05 && t < EV.manana - 0.1) P(topTag('HISTORIAL DE PROMESAS ROTAS', PK.mag, PK.coal, 480, EV.mira - 0.05, t, 0.02));
    if (t >= EV.cinco - 0.05 && t < EV.quedas - 0.1) P(topTag('5 ALARMAS APAGADAS', PK.cream, PK.coal, 480, EV.cinco - 0.05, t, 0.02));
    if (t >= EV.sillon - 0.05 && t < EV.esta - 0.15) P(topTag('0 ENTRENOS', PK.mag, PK.coal, 330, EV.sillon - 0.05, t, -0.02));
    if (t >= EV.martes - 0.05 && t < EV.luego - 0.1) P(topTag('MARTES: TOALLA TIRADA', PK.cream, PK.coal, 330, EV.martes - 0.05, t, -0.02));
    if (t >= EV.mente - 0.05) P(topTag('TU MENTE: «NO TE CREO»', PK.coal, PK.mag, 330, EV.mente - 0.05, t, -0.02));
  }
  if (set === 'trust') {
    if (t >= EV.amigo - 0.05 && t < EV.confiarias - 0.15) P(topTag('SI UN AMIGO...', PK.cream, PK.coal, 330, EV.amigo - 0.05, t, -0.02));
    if (t >= EV.nueve - 0.05 && t < EV.confiarias - 0.15) P(topTag('TE FALLA 9 DE 10', PK.mag, PK.coal, 455, EV.nueve - 0.05, t, 0.02));
    if (t >= EV.confiarias - 0.1) P(topTag('¿CONFIARÍAS EN ÉL?', PK.gold, PK.coal, 330, EV.confiarias - 0.1, t, -0.02));
  }
  if (set === 'kint') {
    const n = daysDone(t), D = ['[ DÍA 1 ✓ ]', '[ DÍA 1 ✓ · DÍA 2 ✓ ]', '[ DÍA 1 ✓ · DÍA 2 ✓ · DÍA 3 ✓ ]'];
    if (n > 0) P(topTag(D[n - 1], PK.gold, PK.coal, 330, DAYS()[n - 1] - 0.02, t, -0.02));
    else if (t >= EV.real - 0.1) P(topTag('LA CONFIANZA REAL', PK.cream, PK.coal, 330, EV.real - 0.1, t, -0.02));
    if (t >= EV.reputacion + 0.4 && t < EV.acero - 0.15) P(topTag('REPUTACIÓN CONTIGO MISMO', PK.cream, PK.coal, 455, EV.reputacion + 0.4, t, 0.02));
    if (t >= EV.acero - 0.05 && t < EV.rompes - 0.1) P(stampAt('DE ACERO', 470, PK.gold, EV.acero - 0.05, t, -0.05, 1.1));
    if (t >= EV.rompes - 0.05) P(topTag('CADA PROMESA ROTA TE PUDRE', PK.mag, PK.coal, 455, EV.rompes - 0.05, t, 0.02));
  }
  if (set === 'close') {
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
// ------------------------------------------------------------------ el cierre: RESPETA TU DINERO (crema) / NO FINANCIES TU JAULA (negro sobre verde neón)
function finalTitle(t, fr) {
  const t0 = FINAL_TITLE_T(); if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 320); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 120px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s1 = Math.min(1, 800 / ctx.measureText('TU PALABRA').width, 800 / ctx.measureText('VALE ORO').width); ctx.save(); ctx.scale(s1, s1);
  ctx.fillStyle = 'rgba(8,9,12,0.85)'; ctx.fillText('TU PALABRA', 7, -58 + 7); ctx.fillStyle = PK.cream; ctx.fillText('TU PALABRA', 0, -58);
  ctx.fillStyle = 'rgba(8,9,12,0.85)'; ctx.fillText('VALE ORO', 7, 64 + 7); ctx.fillStyle = PK.cream; ctx.fillText('VALE ORO', 0, 64); ctx.restore();
  ctx.letterSpacing = '0px'; ctx.restore();
  const t1 = EV.cumple - 0.05; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 630); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = 'rgba(8,9,12,0.5)'; ctx.fillRect(-415 + 14, -100 + 14, 830, 200);
  ctx.fillStyle = PK.gold; ctx.fillRect(-415, -100, 830, 200); ctx.strokeStyle = PK.coal; ctx.lineWidth = 8; ctx.strokeRect(-415, -100, 830, 200);
  ctx.font = `900 150px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  { const s2 = Math.min(1, 770 / ctx.measureText('CUMPLE HOY').width); ctx.save(); ctx.scale(s2, s2); ctx.fillStyle = PK.coal; ctx.fillText('CUMPLE HOY', 0, 8); ctx.restore(); }
  ctx.letterSpacing = '0px'; ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false, LAST_J = null;
const GRADE = { mirror: '#fff0f6', hist: '#fff2f4', trust: '#fff0f2', kint: '#fff8ec', close: '#fffaee' };
function render3D(t, tq, fr, set) {
  const A = heroAt(shotAt(tq).i === shotAt(t).i ? tq : t, set);
  applyCam(t, set, A);
  setLights(t, set, A);
  drawSky(t, set);
  PL.forEach((p) => { p.m.visible = false; });
  updateWorld(t, set);
  const J = A.alpha > 0 ? drawActor(PL[0], A, tq, fr, heroStyle(set, A, t)) : null;
  postActor(t, set, A, J);
  drawMockers(tq, fr, set);
  particles(t, set, A, J);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
  renderer.render(scene, camera);
  ctx.drawImage(glCanvas, 0, 0, W, H, 0, 0, W, H);
  const hl = [];
  if (J) { const ch = S(J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2])); const g = kin(t); if (g > 0.01) hl.push([ch[0], ch[1], 160 + 260 * g, '255,183,3', 0.04 + 0.28 * g]); }
  if (set === 'kint') { const q = S(V3(MX, 1.4, 0.2)); if (q[2] < 1) hl.push([q[0], q[1], 560, '255,183,3', 0.25 * lightUp(t, set) + 0.25 * pulseOn(t, EV.acero, 0.8)]); }
  if (set === 'trust') { const q = S(V3(TB_X - 1.17, TB_Y, TB_Z)); if (q[2] < 1) hl.push([q[0], q[1], 260, '255,0,110', 0.18 + 0.12 * (Math.floor(t * 6) % 2)]); } if (set === 'mirror' && t >= EV.porque) { const q = S(V3(MX, 1.5, 0.2)); if (q[2] < 1) hl.push([q[0], q[1], 520, '255,0,110', 0.3 * pulseOn(t, EV.porque, 1.0)]); }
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
  for (const [tt, c] of [[EV.porque, '255,240,250'], [T.HIST, '255,255,255'], [EV.quedas, '255,255,255'], [T.TRUST, '255,255,255'], [T.FLIP1, '255,255,255'], [T.KINT, '255,255,255'], [EV.reputacion, '255,183,3'], [EV.hechos, '255,183,3'], [EV.acero, '255,183,3'], [T.FLIP2, '8,9,12'], [T.CLOSE, '255,255,255'], [EV.final, '255,183,3']]) { const gf = Math.round(tt * FPS); if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(${c},${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); } }
  { const o = overlays(t, set, fr, LAST_J); if (o) RESERVED.push(o); }
  if (set === 'close' && t >= FINAL_TITLE_T() - 0.05) RESERVED.push([90, 190, 990, 780]);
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
