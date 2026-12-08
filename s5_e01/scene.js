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
const WX = 0, CX = 60, NX = 120;               // taller de la cápsula, pasillo de jaulas, ciudad de neón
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

// ------------------------------------------------------------------ paleta T5 punk
const PK = { coal: '#0A0A0C', cream: '#F4EFEA', red: '#EC1D16', yellow: '#FFD600', amber: '#FF9E00', cobalt: '#2E6BFF' };
// ------------------------------------------------------------------ 1. el taller industrial: la cápsula-molde de cemento y vidrio, el calendario y la puerta de acero
const SHOP_G = new THREE.Group(); scene.add(SHOP_G);
const CAP_X = WX, CAP_Z = -0.6, PLINTH = 0.16, CAP_X0 = CAP_X - 1.0, CAP_X1 = CAP_X + 0.66, CAP_Z0 = -1.2, CAP_Z1 = -0.02, CAP_TOP = 2.85;
const GLASS_X = CAP_X1;                                  // la pared de vidrio grueso que golpea (mira hacia +x)
const DOOR_X = CAP_X + 4.4, DOOR_W = 1.6, DOOR_H = 3.0, BACK_Z = -3.4;
const CAL_X = WX - 3.2, CAL_Y = 1.75;
const HANGLAMPS = [], NEONS = [], SHARDS = [], HINGES = [];
let GLASS = null, CRACK_T = null, CRACK_C = null, DOOR = null, DOOR_PIV = null, BLAST = null, CAP_FRONT = [], CAL = null, CAL_FIRE = [], HAMMER = null;
const concreteTex = (() => { const [c, g] = canvas(512, 512), r = mulberry32(51); g.fillStyle = '#6a6864'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,250,240'},${r() * 0.07})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 5, 1 + r() * 5); }
  for (let i = 0; i < 14; i++) { const x = r() * 512, y = r() * 512, rr = 20 + r() * 60, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(20,18,16,0.25)'); gr.addColorStop(1, 'rgba(20,18,16,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(30,28,26,0.8)'; g.beginPath(); g.arc(r() * 512, r() * 512, 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3; g.strokeRect(0, 0, 512, 512); return cvTex(c); })();
concreteTex.wrapS = concreteTex.wrapT = THREE.RepeatWrapping;
const concM = (rx, ry, c = '#ffffff') => stdM(c, { map: tiled(concreteTex, rx, ry), roughness: 0.92, metalness: 0.02 });
const steelM = stdM('#3a3e48', { metalness: 0.75, roughness: 0.35 });
// grietas del vidrio: lienzo que se redibuja con cada golpe (impactos acumulados)
function crackCanvas() { const [c, g] = canvas(512, 1024); return { c, g, t: cvTex(c), n: -1 }; }
const CRK = crackCanvas();
const CRACK_PTS = [[0.5, 0.5], [0.46, 0.47], [0.52, 0.42], [0.47, 0.38], [0.54, 0.4], [0.5, 0.36], [0.45, 0.42], [0.5, 0.4]];
function drawCracks3(n) {
  if (CRK.n === n) return; CRK.n = n;
  const g = CRK.g; g.clearRect(0, 0, 512, 1024);
  for (let k = 0; k < n && k < CRACK_PTS.length; k++) {
    const r = mulberry32(300 + k), cx = CRACK_PTS[k][0] * 512, cy = CRACK_PTS[k][1] * 1024, arms = 7 + k, L = 80 + 45 * k;
    g.strokeStyle = 'rgba(235,245,255,0.85)'; g.lineWidth = 2.2;
    for (let a = 0; a < arms; a++) { let x = cx, y = cy, th = a / arms * Math.PI * 2 + r() * 0.4; g.beginPath(); g.moveTo(x, y); const seg = 4 + Math.floor(r() * 4); for (let s = 0; s < seg; s++) { th += (r() - 0.5) * 0.6; const l = L / seg * (0.6 + r() * 0.8); x += Math.cos(th) * l; y += Math.sin(th) * l; g.lineTo(x, y); } g.stroke(); }
    for (let ring = 1; ring <= 2; ring++) { g.beginPath(); for (let a = 0; a <= arms; a++) { const th = a / arms * Math.PI * 2, rr = ring * L * 0.22 * (0.8 + r() * 0.4); a ? g.lineTo(cx + Math.cos(th) * rr, cy + Math.sin(th) * rr) : g.moveTo(cx + Math.cos(th) * rr, cy + Math.sin(th) * rr); } g.lineWidth = 1.4; g.stroke(); }
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 26); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(cx - 26, cy - 26, 52, 52);
  }
  CRK.t.needsUpdate = true;
}
{
  // suelo de hormigón pulido con juntas y manchas; pared del fondo con paneles, rayas de peligro y neones cobalto
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), stdM('#ffffff', { map: tiled(concreteTex, 10, 5), color: col('#8a8680'), roughness: 0.35, metalness: 0.15 })); floor.rotation.x = -Math.PI / 2; floor.position.set(WX + 2, 0, -1); SHOP_G.add(floor);
  box(SHOP_G, concM(8, 2, '#8a8682'), WX - 10, WX + 14, 0, 6, BACK_Z - 0.3, BACK_Z);
  for (let x = WX - 9; x < WX + 14; x += 2.4) box(SHOP_G, stdM('#2a2a2e', { metalness: 0.5 }), x - 0.08, x + 0.08, 0, 6, BACK_Z, BACK_Z + 0.12);
  const hz = labelTex([{ t: '', size: 10, y: 10 }], 16, 16); hz.dispose();
  const stripe = (() => { const [c, g] = canvas(512, 64); g.fillStyle = PK.yellow; g.fillRect(0, 0, 512, 64); g.fillStyle = '#111'; for (let x = -64; x < 512; x += 64) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 32, 64); g.lineTo(x + 64, 0); g.lineTo(x + 32, 0); g.closePath(); g.fill(); } return cvTex(c, [12, 1]); })();
  const st = new THREE.Mesh(new THREE.PlaneGeometry(24, 0.3), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.6 })); st.position.set(WX + 2, 0.9, BACK_Z + 0.01); SHOP_G.add(st);
  for (const [x, y, w] of [[WX - 6.5, 3.2, 2.2], [WX + 1.5, 3.6, 3.0], [WX + 8, 3.1, 2.4]]) {
    const n = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.05), basic(col('#6a9aff'))); n.position.set(x, y, BACK_Z + 0.16); SHOP_G.add(n);
    const gs = glowSprite(SHOP_G, x, y, BACK_Z + 0.3, w * 1.4, PK.cobalt, 0.5); gs.scale.y = 0.9; NEONS.push(gs);
  }
  const neonSign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'NO ENTRY', size: 92, y: 70, c: '#ff3a30', shadow: '#ff2010', blur: 30, sp: 8 }], 512, 128), transparent: true, toneMapped: false })); neonSign.position.set(WX + 5.2, 4.1, BACK_Z + 0.05); SHOP_G.add(neonSign);
  // vigas de acero en I, cables colgantes, focos amarillos con pantalla cónica
  for (let z = -3; z <= 2.5; z += 1.8) { box(SHOP_G, steelM, WX - 10, WX + 14, 4.4, 4.46, z - 0.12, z + 0.12); box(SHOP_G, steelM, WX - 10, WX + 14, 4.0, 4.46, z - 0.025, z + 0.025); box(SHOP_G, steelM, WX - 10, WX + 14, 4.0, 4.06, z - 0.12, z + 0.12); }
  for (const x of [WX - 8, WX - 2.6, WX + 3, WX + 9.2]) box(SHOP_G, steelM, x - 0.14, x + 0.14, 0, 4.46, BACK_Z + 0.15, BACK_Z + 0.45);
  const cableM = stdM('#121214', { roughness: 0.6 });
  for (let k = 0; k < 7; k++) { const x0 = WX - 7 + k * 3.1, pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(V3(x0 + u * 2.6, 4.0 - Math.sin(Math.PI * u) * (0.5 + 0.2 * (k % 3)), -2.6 + 0.6 * (k % 4))); } SHOP_G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.015, 5), cableM)); }
  for (const [x, z, y] of [[WX - 0.3, 0.9, 3.4], [WX - 5.0, -1.4, 2.9], [WX + 2.6, -1.8, 3.2], [WX + 7.2, -0.9, 3.0], [CAL_X + 0.2, -2.3, 3.0]]) {
    rod(SHOP_G, cableM, V3(x, 4.0, z), V3(x, y + 0.2, z), 0.01);
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.24, 18, 1, true), stdM('#2a2622', { metalness: 0.6, side: THREE.DoubleSide })); sh.position.set(x, y + 0.08, z); SHOP_G.add(sh);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), basic(col('#fff0a0'))); b.position.set(x, y - 0.02, z); SHOP_G.add(b);
    HANGLAMPS.push([glowSprite(SHOP_G, x, y - 0.05, z, 1.4, PK.yellow, 0.55), plight(SHOP_G, '#ffd860', 4.5, 6, x, y - 0.2, z, 1.5)]);
  }
  // mobiliario: banco de trabajo con herramientas, bidones, cadenas, palés y una carretilla
  box(SHOP_G, stdM('#4a3a2a', { roughness: 0.7 }), WX - 6.6, WX - 4.4, 0.85, 0.92, BACK_Z + 0.5, BACK_Z + 1.3);
  for (const [lx, lz] of [[-6.55, 0.55], [-4.45, 0.55], [-6.55, 1.25], [-4.45, 1.25]]) box(SHOP_G, steelM, WX + lx - 0.03, WX + lx + 0.03, 0, 0.85, BACK_Z + lz - 0.03, BACK_Z + lz + 0.03);
  box(SHOP_G, stdM('#1a1a1e'), WX - 6.6, WX - 4.4, 1.3, 2.4, BACK_Z + 0.31, BACK_Z + 0.34);
  for (let k = 0; k < 7; k++) { const t2 = box(SHOP_G, steelM, 0, 0.05, 0, 0.35, 0, 0.03); t2.position.set(WX - 6.4 + k * 0.3, 1.8 + (k % 2) * 0.15, BACK_Z + 0.36); t2.rotation.z = (k - 3) * 0.1; }
  for (const [x, z, c] of [[WX + 6.6, -2.4, PK.red], [WX + 7.2, -2.8, '#2a3a5a'], [WX - 7.8, -1.6, PK.yellow]]) { cyl(SHOP_G, stdM(c, { metalness: 0.4, roughness: 0.5 }), x, 0, 0.9, z, 0.3, 0.3, 20); for (const y of [0.25, 0.65]) cyl(SHOP_G, steelM, x, y, y + 0.03, z, 0.31, 0.31, 20); }
  for (const x of [WX - 3.5, WX + 2.2]) { const pts = []; for (let i = 0; i <= 10; i++) pts.push(V3(x + 0.05 * Math.sin(i), 4.0 - i * 0.28, -2.9)); SHOP_G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.025, 5), steelM)); }
  for (let k = 0; k < 3; k++) box(SHOP_G, stdM('#7a5a38', { roughness: 0.9 }), WX + 8.3, WX + 9.5, k * 0.14, k * 0.14 + 0.1, -1.9, -0.9);

  // ---- la cápsula-molde: zócalo, losa trasera y techo de cemento, pared izquierda, barrotes delante y el vidrio grueso a la derecha
  box(SHOP_G, concM(2, 0.4, '#a09a92'), CAP_X0 - 0.12, CAP_X1 + 0.1, 0, PLINTH, CAP_Z0 - 0.12, CAP_Z1 + 0.12);
  box(SHOP_G, concM(1.5, 2, '#9a948c'), CAP_X0 - 0.12, CAP_X1 + 0.1, PLINTH, CAP_TOP, CAP_Z0 - 0.14, CAP_Z0);
  box(SHOP_G, concM(1, 2, '#9a948c'), CAP_X0 - 0.14, CAP_X0, PLINTH, CAP_TOP, CAP_Z0, CAP_Z1 + 0.12);
  const roof = box(SHOP_G, concM(2, 0.5, '#a09a92'), CAP_X0 - 0.14, CAP_X1 + 0.1, CAP_TOP, CAP_TOP + 0.22, CAP_Z0 - 0.14, CAP_Z1 + 0.12);
  for (let x = CAP_X0 + 0.16; x < CAP_X1 - 0.05; x += 0.27) cyl(SHOP_G, steelM, x, PLINTH, CAP_TOP, CAP_Z1 + 0.06, 0.018, 0.018, 8);
  box(SHOP_G, steelM, CAP_X0, CAP_X1, CAP_TOP - 0.12, CAP_TOP - 0.06, CAP_Z1 + 0.03, CAP_Z1 + 0.09);
  // postes de esquina del lado del vidrio (los que salen volando en el martillazo)
  for (const z of [CAP_Z0 + 0.02, CAP_Z1 + 0.04]) { const p = box(SHOP_G, concM(0.4, 2, '#b0aaa2'), CAP_X1 - 0.04, CAP_X1 + 0.12, PLINTH, CAP_TOP, z - 0.08, z + 0.08); CAP_FRONT.push(p); }
  GLASS = new THREE.Mesh(new THREE.PlaneGeometry(CAP_Z1 - CAP_Z0, CAP_TOP - PLINTH), new THREE.MeshStandardMaterial({ color: col('#9ac8ff'), transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.6, side: THREE.DoubleSide, depthWrite: false }));
  GLASS.rotation.y = Math.PI / 2; GLASS.position.set(GLASS_X, (PLINTH + CAP_TOP) / 2, (CAP_Z0 + CAP_Z1) / 2); GLASS.renderOrder = 10; SHOP_G.add(GLASS);
  CRACK_C = new THREE.Mesh(new THREE.PlaneGeometry(CAP_Z1 - CAP_Z0, CAP_TOP - PLINTH), new THREE.MeshBasicMaterial({ map: CRK.t, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  CRACK_C.rotation.y = Math.PI / 2; CRACK_C.position.copy(GLASS.position).add(V3(0.004, 0, 0)); CRACK_C.renderOrder = 11; SHOP_G.add(CRACK_C);
  const capLamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 0.08), basic(col('#cfe0ff'))); capLamp.position.set(CAP_X, CAP_TOP - 0.03, CAP_Z0 + 0.4); SHOP_G.add(capLamp);
  // fragmentos: vidrio (placas finas) y cemento (bloques) con trayectorias que no se cruzan y aterrizan en sitios distintos del suelo
  const r = mulberry32(77), glassShM = new THREE.MeshStandardMaterial({ color: col('#bfe0ff'), transparent: true, opacity: 0.55, metalness: 0.7, roughness: 0.05, side: THREE.DoubleSide });
  for (let i = 0; i < 46; i++) {
    const isGlass = i < 32, s = isGlass ? 0.06 + r() * 0.12 : 0.08 + r() * 0.12;
    const m = isGlass ? new THREE.Mesh(new THREE.PlaneGeometry(s, s * (0.6 + r())), glassShM) : new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.8, s), concM(0.2, 0.2, '#b0aaa2'));
    const z0 = CAP_Z0 + 0.08 + r() * (CAP_Z1 - CAP_Z0 - 0.16), y0 = PLINTH + 0.3 + r() * 1.9;
    const lane = i / 46, land = V3(GLASS_X + 0.6 + 2.6 * Math.pow(r(), 0.7), isGlass ? 0.004 : s * 0.4, -1.9 + 2.6 * lane + (r() - 0.5) * 0.04); if (Math.abs(land.z - CAP_Z) < 0.32) land.z = CAP_Z + Math.sign(land.z - CAP_Z || 1) * (0.32 + 0.3 * r());
    m.visible = false; SHOP_G.add(m);
    SHARDS.push({ m, p0: V3(GLASS_X, y0, z0), land, s, glass: isGlass, spin: V3((r() - 0.5) * 14, (r() - 0.5) * 14, (r() - 0.5) * 14), t: 0.55 + 0.35 * r(), rest: V3(isGlass ? -Math.PI / 2 : 0, r() * 6, 0) });
  }
  // ---- el calendario de pared que arde (cuatro décadas tachadas)
  const calTex = (() => { const [c, g] = canvas(512, 640); g.fillStyle = PK.cream; g.fillRect(0, 0, 512, 640); g.fillStyle = PK.red; g.fillRect(0, 0, 512, 130);
    g.font = '900 86px "Inter Display", "Inter", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = PK.cream; g.fillText('TU VIDA', 256, 68);
    g.strokeStyle = 'rgba(10,10,12,0.5)'; g.lineWidth = 2; for (let y = 160; y <= 620; y += 66) { g.beginPath(); g.moveTo(16, y); g.lineTo(496, y); g.stroke(); } for (let x = 16; x <= 496; x += 68.6) { g.beginPath(); g.moveTo(x, 160); g.lineTo(x, 620); g.stroke(); }
    g.fillStyle = PK.red; g.font = '900 40px "Inter", sans-serif'; for (let k = 0; k < 42; k++) g.fillText('✕', 50 + (k % 7) * 68.6, 193 + Math.floor(k / 7) * 66);
    return cvTex(c); })();
  CAL = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.88), new THREE.MeshStandardMaterial({ map: calTex, roughness: 0.9, emissive: col('#ff5010'), emissiveIntensity: 0 })); CAL.position.set(CAL_X, CAL_Y, BACK_Z + 0.02); SHOP_G.add(CAL);
  box(SHOP_G, stdM('#1a1a1e'), CAL_X - 0.8, CAL_X + 0.8, CAL_Y + 0.92, CAL_Y + 1.0, BACK_Z + 0.01, BACK_Z + 0.06);
  for (let k = 0; k < 9; k++) CAL_FIRE.push(glowSprite(SHOP_G, CAL_X - 0.65 + k * 0.16, CAL_Y - 0.9, BACK_Z + 0.12, 0.6, k % 2 ? PK.amber : PK.red, 0));

  // ---- la pared con la puerta de acero gigante (gira sobre su canto inferior y cae hacia +x)
  const wallM = concM(3, 2, '#7a7672');
  box(SHOP_G, wallM, DOOR_X, DOOR_X + 0.3, 0, 6, BACK_Z, CAP_Z - DOOR_W / 2);
  box(SHOP_G, wallM, DOOR_X, DOOR_X + 0.3, DOOR_H, 6, CAP_Z - DOOR_W / 2, CAP_Z + DOOR_W / 2);
  box(SHOP_G, steelM, DOOR_X - 0.05, DOOR_X, 0, DOOR_H + 0.1, CAP_Z - DOOR_W / 2 - 0.1, CAP_Z - DOOR_W / 2);
  box(SHOP_G, steelM, DOOR_X - 0.05, DOOR_X, DOOR_H, DOOR_H + 0.1, CAP_Z - DOOR_W / 2 - 0.1, CAP_Z + DOOR_W / 2 + 0.1);
  DOOR_PIV = new THREE.Group(); DOOR_PIV.position.set(DOOR_X + 0.3, 0, CAP_Z); SHOP_G.add(DOOR_PIV);
  const doorM = stdM('#4a4e58', { metalness: 0.8, roughness: 0.38 });
  DOOR = new THREE.Mesh(new THREE.BoxGeometry(0.12, DOOR_H - 0.02, DOOR_W - 0.02), doorM); DOOR.position.set(-0.16, DOOR_H / 2, 0); DOOR_PIV.add(DOOR);
  for (const y of [0.6, 1.5, 2.4]) { const rib = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, DOOR_W - 0.1), steelM); rib.position.set(-0.235, y, 0); DOOR_PIV.add(rib); }
  const dl = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W * 0.6, 0.22), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'CERRADO', size: 70, y: 52, c: PK.cream }], 384, 100, { bg: PK.red }) })); dl.rotation.y = -Math.PI / 2; dl.position.set(-0.252, 1.95, 0); DOOR_PIV.add(dl);
  for (const y of [0.4, 1.5, 2.6]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 10), stdM('#8a8a90', { metalness: 0.9, roughness: 0.25 })); h.position.set(DOOR_X - 0.02, y, CAP_Z + DOOR_W / 2 - 0.04); SHOP_G.add(h); HINGES.push({ m: h, p0: h.position.clone(), v: V3(1.2 + 0.4 * y, 2.4 - 0.3 * y, 0.9 + 0.2 * y) }); }
  // detrás de la puerta: la explosión de luz amarilla, roja y naranja
  BLAST = new THREE.Group(); SHOP_G.add(BLAST);
  const bl = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), basic(col('#ffe9a0'))); bl.rotation.y = -Math.PI / 2; bl.position.set(DOOR_X + 6, 3, CAP_Z); BLAST.add(bl);
  for (const [c, s, o] of [[PK.yellow, 7, 0.7], [PK.amber, 10, 0.5], [PK.red, 14, 0.35]]) BLAST.add(glowSprite(BLAST, DOOR_X + 3.5, 1.6, CAP_Z, s, c, o));
  fogPlane(SHOP_G, WX + 1, 1.6, BACK_Z + 0.6, 26, 3.4, '#4a5a8a', 0.12);
}
// el martillo pesado (3D): mango de madera y cabeza de acero; se coloca en la mano en cada fotograma
HAMMER = new THREE.Group(); scene.add(HAMMER);
{
  const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.72, 10), stdM('#6a4428', { roughness: 0.7 })); hd.position.y = 0.36; HAMMER.add(hd);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.12), stdM('#5a5e68', { metalness: 0.9, roughness: 0.3 })); head.position.y = 0.74; HAMMER.add(head);
  const face2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.13, 0.13), stdM('#c8c8d0', { metalness: 1, roughness: 0.15 })); face2.position.set(0.15, 0.74, 0); HAMMER.add(face2);
  HAMMER.userData.glow = glowSprite(HAMMER, 0.15, 0.74, 0, 0.5, PK.amber, 0.0);
}
const shopKey = new THREE.SpotLight(col('#ffe0a0'), 0, 16, 0.6, 0.5, 1.2); shopKey.position.set(WX + 1, 5.5, 3); shopKey.target.position.set(CAP_X, 0.8, CAP_Z); SHOP_G.add(shopKey); SHOP_G.add(shopKey.target);
const cobaltL = plight(SHOP_G, '#3a6aff', 6, 10, WX - 2, 2.6, -1.8);
const capL = plight(SHOP_G, '#bcd4ff', 2.5, 3, CAP_X, CAP_TOP - 0.3, CAP_Z, 1.6);
const blastL = plight(SHOP_G, '#ffb040', 0, 14, DOOR_X + 1.6, 1.8, CAP_Z, 1.2);
const calL = plight(SHOP_G, '#ff6a20', 0, 5, CAL_X, CAL_Y - 0.4, BACK_Z + 0.8, 1.5);

// ------------------------------------------------------------------ 2. el pasillo de las jaulas: lo miran desde la pasarela de arriba
const CAGE_G = new THREE.Group(); scene.add(CAGE_G);
const CG_BZ = -2.6, CAT_Y = 2.7, CAT_Z = -1.9;          // pasarela elevada (los que miran) y el fondo de jaulas
const CAGE_LIGHTS = [];
{
  const grate = (() => { const [c, g] = canvas(256, 256); g.fillStyle = '#2a2c32'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#4a4e58'; g.lineWidth = 5; for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; for (let i = 16; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); } return cvTex(c, [30, 8]); })();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 10), new THREE.MeshStandardMaterial({ map: grate, metalness: 0.6, roughness: 0.4 })); floor.rotation.x = -Math.PI / 2; floor.position.set(CX + 4, 0, -0.5); CAGE_G.add(floor);
  box(CAGE_G, concM(10, 3, '#4a4a50'), CX - 14, CX + 22, 0, 7, CG_BZ - 1.3, CG_BZ - 1.0);
  // fila de jaulas (barrotes, travesaños y candados) a lo largo del fondo
  for (let k = 0; k < 9; k++) {
    const x0 = CX - 8 + k * 2.6, x1 = x0 + 2.3;
    box(CAGE_G, steelM, x0, x1, 0, 0.06, CG_BZ - 0.9, CG_BZ); box(CAGE_G, steelM, x0, x1, 2.2, 2.26, CG_BZ - 0.9, CG_BZ);
    for (let x = x0; x <= x1 + 0.01; x += 0.16) cyl(CAGE_G, steelM, x, 0, 2.26, CG_BZ, 0.014, 0.014, 6);
    box(CAGE_G, steelM, x0, x1, 1.1, 1.14, CG_BZ - 0.02, CG_BZ + 0.02);
    const lock = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 12), stdM('#c8a040', { metalness: 0.9 })); lock.position.set(x0 + 1.15, 1.0, CG_BZ + 0.04); CAGE_G.add(lock);
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.14), new THREE.MeshBasicMaterial({ map: labelTex([{ t: ['PERMISO', 'ESPERA', 'APROBADO', 'NO', 'MAÑANA'][k % 5], size: 56, y: 40, c: k % 2 ? PK.cream : PK.coal }], 256, 80, { bg: k % 2 ? PK.red : PK.yellow }) })); tag.position.set(x0 + 1.15, 1.6, CG_BZ + 0.03); tag.rotation.z = (k % 3 - 1) * 0.06; CAGE_G.add(tag);
  }
  // la pasarela elevada con su barandilla, ménsulas y las lámparas de jaula
  box(CAGE_G, steelM, CX - 14, CX + 22, CAT_Y - 0.08, CAT_Y, CAT_Z - 0.6, CAT_Z + 0.5);
  for (let x = CX - 13; x < CX + 22; x += 3) { rod(CAGE_G, steelM, V3(x, CAT_Y - 0.08, CAT_Z - 0.55), V3(x, CAT_Y - 0.9, CG_BZ - 1.0), 0.03); }
  box(CAGE_G, steelM, CX - 14, CX + 22, CAT_Y + 0.95, CAT_Y + 1.0, CAT_Z + 0.46, CAT_Z + 0.52);
  box(CAGE_G, steelM, CX - 14, CX + 22, CAT_Y + 0.45, CAT_Y + 0.48, CAT_Z + 0.47, CAT_Z + 0.51);
  for (let x = CX - 14; x < CX + 22; x += 1.2) cyl(CAGE_G, steelM, x, CAT_Y, CAT_Y + 1.0, CAT_Z + 0.49, 0.02, 0.02, 6);
  for (let k = 0; k < 6; k++) {
    const x = CX - 6 + k * 4.2;
    const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 8, 1, true), stdM('#1a1a1e', { metalness: 0.6, wireframe: true })); cage.position.set(x, 2.3, 0.3); CAGE_G.add(cage);
    rod(CAGE_G, stdM('#121214'), V3(x, CAT_Y, 0.3), V3(x, 2.45, 0.3), 0.008);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), basic(col(k % 2 ? '#ff6050' : '#ffe070'))); b.position.set(x, 2.3, 0.3); CAGE_G.add(b);
    CAGE_LIGHTS.push(plight(CAGE_G, k % 2 ? '#ff4030' : '#ffd040', 3.5, 5, x, 2.2, 0.4, 1.4));
    glowSprite(CAGE_G, x, 2.3, 0.3, 1.0, k % 2 ? PK.red : PK.yellow, 0.45);
  }
  // tuberías y cables por el techo, señal y bruma
  for (const y of [5.6, 5.9]) rod(CAGE_G, steelM, V3(CX - 14, y, CG_BZ - 0.8), V3(CX + 22, y, CG_BZ - 0.8), 0.09);
  fogPlane(CAGE_G, CX + 4, 1.2, CG_BZ + 0.4, 30, 2.4, '#3a2a3a', 0.16);
}
const cageKey = new THREE.DirectionalLight(col('#c8d0ff'), 0); cageKey.position.set(CX - 4, 6, 8); cageKey.target.position.set(CX + 2, 0, 0); CAGE_G.add(cageKey); CAGE_G.add(cageKey.target);
const cageCob = plight(CAGE_G, '#3a6aff', 5, 14, CX, 4.6, CAT_Z);

// ------------------------------------------------------------------ 3. la ciudad nocturna de neón (rojo, ámbar y cobalto)
const CITY_G = new THREE.Group(); scene.add(CITY_G);
const NEON_SIGNS = [];
{
  const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), stdM('#1a1a20', { roughness: 0.18, metalness: 0.5 })); asphalt.rotation.x = -Math.PI / 2; asphalt.position.set(NX + 6, 0, -6); CITY_G.add(asphalt);
  const walk = box(CITY_G, concM(14, 1, '#5a5a60'), NX - 20, NX + 30, 0, 0.02, -1.2, 0.9);
  for (let x = NX - 20; x < NX + 30; x += 1.5) box(CITY_G, stdM('#2a2a30'), x - 0.01, x + 0.01, 0.02, 0.024, -1.2, 0.9);
  for (let x = NX - 18; x < NX + 30; x += 2.2) { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.12), basic(col('#d8d0b0'))); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.003, -3.2); CITY_G.add(d); }
  const r = mulberry32(5), neonC = [PK.red, PK.amber, PK.cobalt, PK.yellow, '#ff3aa0'];
  // fachadas (fila cercana y lejana) con ventanas encendidas
  for (const [z, hmin, hmax, dk] of [[-6.5, 5, 12, 0], [-16, 10, 28, 1], [-34, 18, 50, 2]]) {
    let x = NX - 24;
    while (x < NX + 34) {
      const w = 3 + r() * 5, h = hmin + r() * (hmax - hmin);
      box(CITY_G, stdM(['#1e1c24', '#16141c', '#100e16'][dk], { roughness: 0.8 }), x, x + w, 0, h, z - 4, z);
      const wn = (() => { const [c, g] = canvas(128, 256); g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, 128, 256); for (let yy = 8; yy < 248; yy += 16) for (let xx = 6; xx < 122; xx += 14) if (r() < 0.3) { g.fillStyle = r() < 0.6 ? 'rgba(255,190,110,0.9)' : r() < 0.5 ? 'rgba(120,160,255,0.9)' : 'rgba(255,80,70,0.85)'; g.fillRect(xx, yy, 8, 10); } return cvTex(c); })();
      const wm = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, h * 0.92), new THREE.MeshBasicMaterial({ map: wn, transparent: true, toneMapped: false })); wm.position.set(x + w / 2, h / 2, z + 0.01); CITY_G.add(wm);
      if (dk < 2 && r() < 0.8) {
        const c = neonC[Math.floor(r() * neonC.length)], words = ['BAR', 'HOY', 'ABIERTO', '24H', 'RUIDO', 'LIVE', 'HOTEL', 'TATTOO'];
        const sgn = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.6), new THREE.MeshBasicMaterial({ map: labelTex([{ t: words[Math.floor(r() * words.length)], size: 90, y: 66, c: '#ffffff', shadow: c, blur: 34 }], 512, 140), transparent: true, toneMapped: false, color: col(c) }));
        sgn.position.set(x + w / 2, 2.6 + r() * Math.min(5, h - 3), z + 0.06); CITY_G.add(sgn); NEON_SIGNS.push(sgn);
        glowSprite(CITY_G, sgn.position.x, sgn.position.y, z + 0.4, 3.2, c, dk ? 0.3 : 0.45);
      }
      x += w + 0.4 + r() * 1.2;
    }
  }
  // farolas, semáforo, cables cruzando la calle, charcos que reflejan el neón y vapor de alcantarilla
  for (let x = NX - 16; x < NX + 30; x += 6) { cyl(CITY_G, steelM, x, 0, 4.2, -1.0, 0.06, 0.05, 8); rod(CITY_G, steelM, V3(x, 4.1, -1.0), V3(x + 0.8, 4.2, -1.0), 0.04); const l = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.18), basic(col('#ffd8a0'))); l.position.set(x + 0.8, 4.15, -1.0); CITY_G.add(l); glowSprite(CITY_G, x + 0.8, 4.05, -1.0, 2.2, PK.amber, 0.4); }
  for (let k = 0; k < 6; k++) { const pts = []; const x0 = NX - 14 + k * 8; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(V3(x0 + u * 1.5, 6.5 - Math.sin(Math.PI * u) * 0.8, -6.4 + u * 9)); } CITY_G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.015, 5), stdM('#0a0a0c'))); }
  for (let k = 0; k < 10; k++) { const p = new THREE.Mesh(new THREE.CircleGeometry(0.5 + r() * 0.8, 24), new THREE.MeshStandardMaterial({ color: col('#0a0a12'), roughness: 0.02, metalness: 1 })); p.rotation.x = -Math.PI / 2; p.scale.y = 0.5; p.position.set(NX - 14 + k * 4.4 + r(), 0.006, -2.2 - r() * 3); CITY_G.add(p); }
  fogPlane(CITY_G, NX + 6, 1.2, -4.5, 40, 3, '#5a2a4a', 0.2);
}
const cityRed = plight(CITY_G, '#ff2a20', 6, 14, NX + 2, 3, -3);
const cityCob = plight(CITY_G, '#3a6aff', 6, 14, NX + 10, 3, -3);
const cityAmb = plight(CITY_G, '#ff9e00', 4, 10, NX + 6, 2.5, 2);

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
function project(v) { const p = v.clone().project(camera); return [VIEW.x0 + (p.x + 1) / 2 * VIEW.w, (1 - p.y) / 2 * H, p.z]; }
const S = (v) => project(v);
const MPU = 1.8 / RIG_H;

// ------------------------------------------------------------------ guion (tiempos de la voz en build/timeline.json)
let EV = null, SUBS = [];
const T = { END: 49.5, FLIP1: 8.3, CAGE: 10.0, FLIP2: 19.47, EYES: 23.8, CAL: 27.4, HAM: 30.4, BLOWS: 31.1, EXIT: 36.86, DOOR: 38.75, LIGHT: 40.4, FLIP3: 42.95, CITY: 45.1 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['cap', 0], ['flip1', 'FLIP1'], ['cage', 'CAGE'], ['flip2', 'FLIP2'], ['eyes', 'EYES'], ['cal', 'CAL'], ['ham', 'HAM'], ['blows', 'BLOWS'], ['exit', 'EXIT'], ['door', 'DOOR'], ['light', 'LIGHT'], ['flip3', 'FLIP3'], ['city', 'CITY']];
function setAt(t) { let s = 'cap'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { flip1: 1, flip2: 1, eyes: 1, flip3: 1 };                 // pósters 2D a pantalla completa
const SHOP_SETS = { cap: 1, cal: 1, ham: 1, blows: 1, exit: 1, door: 1, light: 1 };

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
  // pósters 2D
  shout: { lean: -10, head: -22, ua_l: -52, fa_l: -24, ua_r: 50, fa_r: 22, th_l: -16, sh_l: 0, th_r: 16, sh_r: 0 },
  bow: { lean: 64, head: 30, ua_l: 6, fa_l: 4, ua_r: 4, fa_r: 6, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  // los que miran desde arriba
  crossed: { lean: -6, head: 14, ua_l: 34, fa_l: 128, ua_r: 30, fa_r: 136, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  watch: { lean: 6, head: 24, ua_l: 34, fa_l: 120, ua_r: 30, fa_r: 100, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  point: { lean: 4, head: 20, ua_l: 12, fa_l: 20, ua_r: 70, fa_r: 6, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  lean: { lean: 18, head: 26, ua_l: 60, fa_l: 40, ua_r: 64, fa_r: 36, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
};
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
// ------------------------------------------------------------------ planes de marcha (todo de perfil, hacia +x)
let W_CAGE, W_EXIT, W_LIGHT, W_CITY;
const flat = () => 0;
const HIP_CAP = CAP_X - 0.02, HIP_SW = CAP_X - 0.54, KICK_X = 3.78;
const gyExit = (x) => (x < CAP_X1 + 0.12 ? PLINTH : 0);
const DOOR_TOP = 0.12;
const gyLight = (x) => (x > DOOR_X + 0.32 && x < DOOR_X + 0.3 + DOOR_H ? DOOR_TOP : 0);
function buildPlans() {
  W_CAGE = walkPlan(EV.steps.cage, CX - 2.5, 0.38, flat);
  W_EXIT = walkPlan(EV.steps.door, HIP_SW, 0.55, gyExit);
  W_LIGHT = walkPlan(EV.steps.light, KICK_X, 0.6, gyLight);
  W_CITY = walkPlan(EV.steps.city, NX - 1.8, 0.55, flat);
}
PS.final = { lean: -4, head: -14, ua_l: 160, fa_l: 16, ua_r: 30, fa_r: 60, th_l: -10, sh_l: 0, th_r: 10, sh_r: 0 };
// el oro kintsugi entra con el drop
const kin = (t) => smooth(prog(t, EV.drop, EV.drop + 0.5));
// hombro en el mundo (para colocar el martillo y las manos)
function shoulderW(hip, p, fs = 1) { const J = joints(p, 1); return V3(hip.x + J.sh[0] * MPU * fs, hip.y - J.sh[1] * MPU, hip.z); }
const dirA = (a) => { const r = a * Math.PI / 180; return [Math.sin(r), Math.cos(r)]; };
// el swing del martillo: la cabeza toca el vidrio exactamente en cada golpe (a = 50°), a = -20° arriba, sin salir de la cápsula
const HITS = () => [...EV.blows, EV.smash];
function swingA(t) {
  const H = HITS(); let hp = -1e9, hn = null;
  for (const h of H) { if (h <= t) hp = h; else { hn = h; break; } }
  if (t >= EV.smash) return lerp(50, 96, easeOut(prog(t, EV.smash, EV.smash + 0.2)));
  let a = hp > 0 ? 50 - 30 * smooth(prog(t, hp, hp + 0.3)) : 20;
  if (hn !== null) {
    if (t >= hn - 0.2) a = lerp(-20, 50, easeIn(prog(t, hn - 0.2, hn)));
    else if (t >= hn - 0.55) a = lerp(a, -20, smooth(prog(t, hn - 0.55, hn - 0.2)));
  }
  return a;
}
const gripSwing = (sh, a) => { const d = dirA(a + 45); return V3(sh.x + 0.5 * d[0], sh.y + 0.5 * d[1], sh.z); };
// el martillo descansando en el hombro derecho, con la cabeza detrás de la espalda
const gripShoulder = (sh) => V3(sh.x + 0.2, sh.y - 0.2, sh.z);
const HAM_SH = -60;
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0, ham: null, sign: 0 });
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = 0, Wp = null;
  const plant = (xx, yy, zz, dl = -0.12, dr = 0.12) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  const holdHam = (g, a, two = false) => { r.ham = { g, a }; r.ikW.push({ side: 'r', amt: 1, w: g }); if (two) { const d = dirA(a); r.ikW.push({ side: 'l', amt: 1, w: V3(g.x + 0.13 * d[0], g.y + 0.13 * d[1], g.z) }); } };
  if (set === 'cap') {
    // encerrado en la cápsula: golpea el vidrio grueso desde dentro (el puño toca el vidrio en cada golpe)
    z = CAP_Z; x = HIP_CAP; p = breathe(PS.guard, t, 0.8); y = PLINTH + supportDepth(p) + 0.022; plant(x, PLINTH, z, -0.16, 0.12);
    let hit = 0, near = 1e9; for (const q of EV.punches) { const d = t - q; if (d > -0.32 && d < near && d < 0.3) near = d; }
    if (near < 1e9) hit = near < -0.12 ? 0.35 * smooth(prog(near, -0.32, -0.12)) : near <= 0.08 ? 1 : 1 - smooth(prog(near, 0.08, 0.3));
    const sh = shoulderW(V3(x, y, z), p), rest = V3(sh.x + 0.16, sh.y - 0.12, z), wind = V3(sh.x - 0.05, sh.y - 0.1, z), hitP = V3(GLASS_X - 0.025, 1.42, z);
    const tgt = near < -0.12 ? rest.clone().lerp(wind, smooth(prog(near, -0.32, -0.12))) : near <= 0 ? wind.clone().lerp(hitP, easeIn(prog(near, -0.12, 0))) : near < 0.3 ? hitP.clone().lerp(rest, smooth(prog(near, 0.08, 0.3))) : rest;
    r.ikW.push({ side: 'r', amt: 1, w: tgt });
    p.lean += 6 * hit; p.head -= 4 * hit;
    r.mood = 'fierce'; r.fist = 1;
  } else if (set === 'cage') {
    // pasillo de jaulas: camina encorvado de perfil con el cartel de [PERMISO] en las manos
    Wp = W_CAGE; const o = walkActor(r, Wp, t, PS.hunch, z); x = o.x; y = o.y; p = breathe(PS.hunch, t, 0.5);
    r.ikW.push({ side: 'l', amt: 1, w: V3(x + 0.12, y + 0.26, z) }, { side: 'r', amt: 1, w: V3(x + 0.5, y + 0.26, z) });
    r.sign = 1; r.mood = 'unsure';
    const shr = smooth(prog(t, EV.encogiendote - 0.2, EV.encogiendote + 0.4)); p.lean += 6 * shr; p.head += 8 * shr;
  } else if (set === 'ham') {
    // silencio total: se agacha, agarra el martillo pesado y se levanta con él (chispas ámbar)
    z = CAP_Z; x = HIP_SW;
    const up = smooth(prog(t, EV.hammer + 0.3, EV.drop));
    p = mix(PS.pick, PS.swing, up); y = PLINTH + supportDepth(p) + 0.022; plant(x, PLINTH, z, -0.16, 0.14);
    const sh = shoulderW(V3(x, y, z), p), floorG = V3(HAM_REST.x, HAM_REST.y + 0.03, HAM_REST.z), a = lerp(-90, 20, up);
    const g = floorG.clone().lerp(gripSwing(sh, 20), up);
    if (t < EV.hammer + 0.25) { r.ham = null; r.ikW.push({ side: 'r', amt: smooth(prog(t, EV.hammer, EV.hammer + 0.25)), w: floorG }); }
    else holdHam(g, a, up > 0.4);
    r.mood = 'fierce';
  } else if (set === 'blows') {
    // el drop: martillazos contra el vidrio; las grietas de oro le recorren el cuerpo
    z = CAP_Z; x = HIP_SW; p = PS.swing; y = PLINTH + supportDepth(p) + 0.022; plant(x, PLINTH, z, -0.17, 0.15);
    const a = swingA(t), sh = shoulderW(V3(x, y, z), p);
    p = { ...p, lean: p.lean + 10 * clamp((a - 10) / 40) - 4 * clamp(-a / 20) };
    holdHam(gripSwing(shoulderW(V3(x, y, z), p), a), a, true);
    r.mood = 'fierce';
  } else if (set === 'exit') {
    // sale por el hueco del vidrio roto, martillo en la mano derecha
    Wp = W_EXIT; z = CAP_Z; const o = walkActor(r, Wp, t, PS.walkT, z); x = o.x; y = o.y; p = o.p;
    const f = smooth(prog(t, EV.smash + 0.2, EV.smash + 0.6));
    const sh = shoulderW(V3(x, y, z), p), a = lerp(swingA(t), 150, f);
    const g = gripSwing(sh, swingA(t)).lerp(V3(x + 0.14, y - 0.02, z), f);
    holdHam(g, a, f < 0.5);
    r.mood = 'fierce';
  } else if (set === 'door') {
    // la patada frontal de perfil: la planta del pie se clava en la puerta en el instante del golpe
    z = CAP_Z; x = KICK_X; const k = EV.kick;
    const ch = smooth(prog(t, k - 0.45, k - 0.18)), ext = easeIn(prog(t, k - 0.15, k)), back = smooth(prog(t, k + 0.18, k + 0.4)), down = smooth(prog(t, k + 0.4, k + 0.7));
    p = breathe(PS.power, t, 0.6);
    p = mix(p, PS.chamber, ch * (1 - down));
    p = mix(p, PS.kick, ext * (1 - back));
    p = mix(p, PS.stand, down);
    y = supportDepth(mix(PS.stand, PS.power, 1 - down)) + 0.022;
    r.legW.push({ side: 'l', amt: 1, w: V3(x - 0.12, 0, z) });
    if (ch < 0.02 || down > 0.98) r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.12, 0, z) });
    const contact = ext * (1 - back); if (contact > 0.02) r.legW.push({ side: 'r', amt: contact, w: V3(DOOR_X + 0.06, y + 0.04, z) });
    holdHam(gripShoulder(shoulderW(V3(x, y, z), p)), HAM_SH);
    r.mood = 'fierce';
  } else if (set === 'light') {
    // cruza el umbral, pisa la puerta derribada y camina hacia la luz
    Wp = W_LIGHT; z = CAP_Z; const o = walkActor(r, Wp, t, PS.walkProud, z); x = o.x; y = o.y; p = o.p;
    holdHam(gripShoulder(shoulderW(V3(x, y, z), p)), HAM_SH);
    r.mood = 'proud';
  } else if (set === 'city') {
    // la ciudad de neón: travelling lateral de perfil; al final clava el martillo en el suelo y levanta el puño
    Wp = W_CITY; const o = walkActor(r, Wp, t, PS.walkProud, z); x = o.x; y = o.y; p = o.p;
    const fin = smooth(prog(t, EV.final - 0.25, EV.final));
    p = mix(p, breathe(PS.final, t, 0.6), fin);
    const sh = shoulderW(V3(x, y, z), p);
    const gS = gripShoulder(sh), gF = V3(x + 0.3, y - 0.13, z);
    holdHam(gS.clone().lerp(gF, fin), lerp(HAM_SH, 160, easeIn(fin)));
    r.mood = fin > 0.5 ? 'shout' : 'proud';
  } else { x = 0; y = 1; r.alpha = 0; p = PS.stand; }
  if (SHOP_SETS[set] || set === 'city') { const g = kin(t); r.cracks = 1.6 * g; r.spark = g; r.gold = 0.12 * g; }
  r.pose = p; r.plan = Wp;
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
  const ik = [...(act.ik || []).filter((q) => q.amt > 0.001 && q.target), ...toIk(pl, act.ikW)];
  if (act.rot) { ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(act.rot); ctx.translate(-hip[0], -hip[1]); }
  const J = drawStick(hip, kk, act.pose, {
    seed: (style.seed || 3) + fr * 7, facing: act.fs, ik, legIk: toIk(pl, act.legW), anchorHip: true, cracks: act.cracks || 0, dark: act.dark || 0, alpha: act.alpha,
    pre: (Jp) => { if (act.shadow) contactShadow(Jp, act.shadow * (act.alpha ?? 1)); },
    post: (Jp, k, ff) => {
      Jp.f = ff; style.face(Jp, k, ff);
      if (act.spark > 0.01) spark2D(Jp, ppm, act.spark);
      if (act.fire > 0.01) fire2D(Jp, ppm, act.fire, t);
      if (act.hammer) hammer2D(Jp, ppm);
      if (act.pen) pencil2D(Jp, ppm);
      if (act.db) dumbbell2D(Jp, ppm);
      if (act.sign) sign2D(Jp, ppm);
    },
    rim: style.rim, glow: style.glow, color: style.color, back: style.back, ink: style.ink,
  });
  if (act.rot) ctx.restore();
  if (style.holo) holoMask(pl, ppm, act.solid || 0, t);
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  J.world = (q) => plWorld(pl, q, act.hip.z);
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


// ------------------------------------------------------------------ el martillo, el vidrio, los fragmentos, la puerta y el fuego
const HAM_REST = V3(CAP_X - 0.12, PLINTH + 0.028, CAP_Z - 0.34);
function placeHammer(A, set) {
  HAMMER.visible = !!SHOP_SETS[set] || set === 'city';
  if (!HAMMER.visible) return;
  if (!A.ham) { HAMMER.position.copy(HAM_REST); HAMMER.rotation.set(0, 0, Math.PI / 2); HAMMER.userData.glow.material.opacity = 0; return; }
  const d = dirA(A.ham.a), g = A.ham.g;
  HAMMER.position.set(g.x - 0.04 * d[0], g.y - 0.04 * d[1], g.z - 0.02);
  HAMMER.rotation.set(0, 0, -A.ham.a * Math.PI / 180);
}
// cabeza del martillo (cara de golpe) en el mundo
function hammerFace() { HAMMER.updateMatrixWorld(true); return V3(0.15, 0.74, 0).applyMatrix4(HAMMER.matrixWorld); }
const glassHits = (t) => EV.punches.filter((q, i) => i >= 3 && t >= q).length + EV.blows.filter((q) => t >= q).length;
function updateWorld(t, set) {
  SHOP_G.visible = !!SHOP_SETS[set]; CAGE_G.visible = set === 'cage'; CITY_G.visible = set === 'city';
  // vidrio: grietas acumuladas; en el martillazo final estalla
  const sm = EV.smash, broken = t >= sm;
  drawCracks3(Math.min(CRACK_PTS.length, glassHits(t)));
  GLASS.visible = CRACK_C.visible = !broken;
  CAP_FRONT.forEach((p) => { p.visible = !broken; });
  for (const s of SHARDS) {
    s.m.visible = broken;
    if (!broken) continue;
    const u = clamp((t - sm) / s.t), e = easeOut(u);
    s.m.position.set(lerp(s.p0.x, s.land.x, e), lerp(s.p0.y, s.land.y, u) + 4 * (0.35 + 0.25 * s.s) * u * (1 - u) * (1 - 0.6 * u), lerp(s.p0.z, s.land.z, e));
    if (u < 1) s.m.rotation.set(s.spin.x * (t - sm), s.spin.y * (t - sm), s.spin.z * (t - sm));
    else s.m.rotation.set(s.rest.x, s.rest.y, s.rest.z);
  }
  // la puerta de acero: la patada la derriba hacia +x (cae sobre su canto inferior, rebota y queda plana)
  const k = EV.kick, fall = prog(t, k, k + 0.55);
  let ang = (Math.PI / 2) * easeIn(fall);
  if (t > k + 0.55) ang = Math.PI / 2 - 0.07 * Math.sin(Math.PI * prog(t, k + 0.55, k + 0.75)) * (t < k + 0.75 ? 1 : 0);
  DOOR_PIV.rotation.z = -ang; DOOR_PIV.position.y = -0.1 * smooth(prog(t, k + 0.35, k + 0.55));
  for (const h of HINGES) {
    const dt = Math.max(0, t - k); if (dt <= 0) { h.m.position.copy(h.p0); h.m.rotation.set(0, 0, 0); continue; }
    const y = Math.max(0.035, h.p0.y + h.v.y * dt - 4.9 * dt * dt), air = y > 0.036;
    h.m.position.set(h.p0.x + h.v.x * Math.min(dt, 1.0), y, h.p0.z + h.v.z * Math.min(dt, 1.0)); h.m.rotation.set(air ? dt * 9 : 0, 0, air ? dt * 6 : Math.PI / 2);
  }
  const bl = smooth(prog(t, k + 0.05, k + 0.45));
  BLAST.visible = bl > 0.01; BLAST.children[0].rotation.y = 0; BLAST.children[0].position.set(DOOR_X + 4.5, 3, BACK_Z + 0.2);
  BLAST.children.forEach((c, i) => { if (i) c.material.opacity = [0, 0.75, 0.55, 0.4][i] * bl * (0.9 + 0.1 * Math.sin(t * 17 + i)); });
  // el calendario arde (las llamas suben mientras el reloj corre)
  const cf = smooth(prog(t, EV.clock - 0.2, EV.clock + 1.2));
  CAL.material.emissiveIntensity = 0.5 * cf * (0.8 + 0.2 * Math.sin(t * 13));
  CAL_FIRE.forEach((m, i) => { const fl = 0.7 + 0.3 * Math.sin(t * 11 + i * 2.3) * Math.sin(t * 6.1 + i); m.material.opacity = 0.75 * cf * fl; m.scale.set(0.5 + 0.4 * fl, (0.7 + 0.9 * fl) * (0.6 + cf), 1); m.position.y = CAL_Y - 0.9 + 0.35 * (0.6 + cf) * fl; });
  // neones que parpadean y lámparas que tiemblan con los golpes
  const hitP = Math.max(0, ...EV.blows.map((q) => pulse(t, q, 0.12)), pulse(t, sm, 0.2));
  HANGLAMPS.forEach(([g, L], i) => { const fl = 1 - 0.5 * hitP * (i % 2); g.material.opacity = 0.55 * fl; L.intensity = 4.5 * fl; });
  NEONS.forEach((n, i) => { n.material.opacity = 0.5 * (t % (2.3 + i) < 0.08 ? 0.3 : 1); });
  NEON_SIGNS.forEach((n, i) => { n.material.opacity = (t * (0.7 + i * 0.13)) % 3.1 < 0.06 ? 0.25 : 1; });
}
// ------------------------------------------------------------------ el cartel de [PERMISO] en las manos (2D, en el plano del héroe)
function sign2D(J, ppm) {
  const hl = J.ha_l, hr = J.ha_r, cx = (hl[0] + hr[0]) / 2, cy = (hl[1] + hr[1]) / 2 - ppm * 0.1, w = ppm * 0.5, h = ppm * 0.3;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.05 * J.f);
  ctx.fillStyle = PK.coal; ctx.strokeStyle = PK.cream; ctx.lineWidth = ppm * 0.012; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeRect(-w / 2 + ppm * 0.015, -h / 2 + ppm * 0.015, w - ppm * 0.03, h - ppm * 0.03);
  ctx.fillStyle = PK.cream; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 ${ppm * 0.075}px "Inter Display", "Inter", sans-serif`;
  ctx.fillText('[ PERMISO ]', 0, -h * 0.12); ctx.fillStyle = PK.red; ctx.font = `italic 700 ${ppm * 0.06}px "Liberation Serif", serif`; ctx.fillText('¿puedo?', 0, h * 0.24);
  ctx.restore();
  // los puños por delante del cartel
  for (const q of [hl, hr]) { ctx.fillStyle = '#0a0a0c'; ctx.beginPath(); ctx.arc(q[0], q[1], ppm * 0.032, 0, 7); ctx.fill(); ctx.fillStyle = '#f4efea'; ctx.beginPath(); ctx.arc(q[0], q[1], ppm * 0.021, 0, 7); ctx.fill(); }
}
// ------------------------------------------------------------------ los que miran: grises, ojos almendrados rojos y amarillos
const almondEyes = (c) => (J, k, f) => {
  const hr = SEG.head * k, ex = J.head[0] + f * hr * 0.4, ey = J.head[1] - hr * 0.08, w = hr * 0.34, h = hr * 0.12;
  ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = hr * 0.7; ctx.fillStyle = c;
  ctx.beginPath(); ctx.moveTo(ex - f * w, ey + h * 0.3); ctx.quadraticCurveTo(ex, ey - h * 1.9, ex + f * w, ey - h * 0.5); ctx.quadraticCurveTo(ex, ey + h * 1.5, ex - f * w, ey + h * 0.3); ctx.fill(); ctx.fill();
  ctx.shadowBlur = 0; ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.ellipse(ex + f * w * 0.3, ey - h * 0.2, hr * 0.03, h * 0.85, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#1a1a1e'; ctx.lineWidth = hr * 0.1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex - f * w, ey - h * 2.2); ctx.lineTo(ex + f * w * 1.1, ey - h * 1.2); ctx.stroke();
  ctx.restore();
};
const ST_WATCH = { color: '#8a8992', back: '#6a6974', ink: '#16151c', glow: 'rgba(255,60,40,0.25)', rim: { col: 'rgba(90,130,255,0.9)', dx: -1.6, dy: -1.6, wid: 1.8, blur: 5, a: 0.8 } };
const WATCH_P = ['crossed', 'watch', 'point', 'lean', 'crossed', 'watch'];
const WATCH_X = WATCH_P.map((n, i) => CX - 3 + i * 2.05);
function drawWatchers(t, A, fr) {
  const figs = WATCH_P.map((n, i) => {
    const x = WATCH_X[i], p = breathe(PS[n], t, 0.5, i), fs = Math.sign(A.hip.x - x) || 1;
    return { hip: V3(x, CAT_Y + supportDepth(p) + 0.02, CAT_Z), pose: p, fs, seed: 60 + i * 7, alpha: 1, st: ST_WATCH, post: almondEyes(i % 2 ? PK.yellow : PK.red), shadow: 0.3,
      legW: [{ side: 'r', amt: 1, w: V3(x + 0.1 * fs, CAT_Y, CAT_Z) }, { side: 'l', amt: 1, w: V3(x - 0.1 * fs, CAT_Y, CAT_Z) }] };
  });
  const tg = new THREE.Vector3(); camera.getWorldDirection(tg);
  const s = (CAT_Z - camera.position.z) / tg.z;
  return drawGroup(PL[3], figs, V3(camera.position.x + tg.x * s, CAT_Y + 0.9, CAT_Z), fr);
}
// ------------------------------------------------------------------ estilo del héroe: crema y tinta; tras el drop, grietas de oro y chispas amarillas
const ST_HERO = { color: '#f4efea', back: '#c8bfb4', ink: '#0a0a0c' };
const cobRim = (a = 1) => ({ col: 'rgba(110,150,255,0.95)', dx: -1.6, dy: -1.6, wid: 2.0, blur: 6, a });
const redRim = (a = 1) => ({ col: 'rgba(255,80,60,0.95)', dx: 1.6, dy: -1.4, wid: 2.0, blur: 6, a });
const ambRim = (a = 1) => ({ col: 'rgba(255,190,80,0.95)', dx: 1.6, dy: -1.4, wid: 2.2, blur: 7, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'cage' ? redRim(1) : set === 'light' || set === 'door' ? ambRim(1) : set === 'city' ? redRim(1) : cobRim(1);
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,214,0,${0.3 + 0.4 * g})` : 'rgba(80,120,255,0.3)', rim, face: face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) }) };
}
// ------------------------------------------------------------------ cielo: interiores oscuros; la ciudad, noche de neón
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const stops = set === 'city' ? [[0, '#05040c'], [0.42, '#1a0c24'], [0.5, '#4a1a30'], [0.53, '#2a1430'], [1, '#05040a']] : [[0, '#020206'], [0.5, '#0a0c16'], [1, '#020206']];
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; MOUNT.forEach((m) => { m.visible = false; }); CLOUDS.forEach((m) => { m.visible = false; });
  starPts.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos cada 2-4 s; perfil o 3/4, nunca desde atrás)
const SHOTS = [
  // [inicio, set, clave]
  [0, 'capECU'], [2.6, 'capMed'], [5.6, 'capGlass'],
  [10.0, 'cageTrack'], [13.21, 'cageLow'], [15.33, 'cageClose'],
  [27.4, 'cal'], [30.4, 'ham'],
  [31.1, 'blowMed'], [33.0, 'blowECU'], [35.0, 'blowWide'], [36.86, 'smash'],
  [38.75, 'door'], [40.4, 'light'], [45.1, 'city'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const hx = A.hip.x, sh = shotAt(t), u = (a, b) => prog(t, a, b);
  switch (sh.key) {
    case 'capECU': return { tx: GLASS_X - 0.16, ty: 1.5, tz: CAP_Z, d: lerp(1.5, 1.3, u(0, 2.6)), yaw: 0.62, el: 0.03 };
    case 'capMed': return { tx: CAP_X - 0.05, ty: 1.35, tz: CAP_Z, d: lerp(4.4, 4.0, u(2.6, 5.6)), yaw: 0.2, el: 0.06 };
    case 'capGlass': return { tx: CAP_X + 0.25, ty: 1.5, tz: CAP_Z, d: lerp(2.5, 2.2, u(5.6, 8.3)), yaw: 0.95, el: 0.02 };
    case 'cageTrack': return { tx: hx + 0.45, ty: 1.75, tz: -0.8, d: 5.4, yaw: 0.12, el: 0.06 };
    case 'cageLow': return { tx: hx + 0.9, ty: 2.5, tz: -1.1, d: 5.2, yaw: 0.16, el: -0.2 };
    case 'cageClose': return { tx: hx + 0.25, ty: 1.1, tz: -0.4, d: lerp(3.3, 2.8, u(15.33, 19.47)), yaw: 0.28, el: 0.1 };
    case 'cal': return { tx: CAL_X, ty: CAL_Y - 0.1, tz: BACK_Z, d: lerp(3.4, 2.6, u(27.4, 30.4)), yaw: 0.12, el: 0.02 };
    case 'ham': return { tx: CAP_X - 0.35, ty: 1.0, tz: CAP_Z, d: 2.8, yaw: 0.42, el: 0.1 };
    case 'blowMed': return { tx: CAP_X - 0.05, ty: 1.5, tz: CAP_Z, d: lerp(3.9, 3.5, u(31.1, 33)), yaw: 0.6, el: 0.04 };
    case 'blowECU': return { tx: GLASS_X - 0.32, ty: 1.75, tz: CAP_Z, d: lerp(1.9, 1.6, u(33, 35)), yaw: 1.05, el: 0.0 };
    case 'blowWide': return { tx: CAP_X + 0.5, ty: 1.45, tz: CAP_Z, d: 4.6, yaw: 0.42, el: 0.05 };
    case 'smash': return { tx: lerp(CAP_X + 0.9, hx + 0.8, smooth(u(37.4, 38.7))), ty: 1.3, tz: CAP_Z + 0.2, d: lerp(5.2, 4.6, u(36.86, 38.75)), yaw: 0.3, el: 0.06 };
    case 'door': return { tx: KICK_X + 0.6, ty: 1.35, tz: CAP_Z, d: 5.0, yaw: -0.06, el: 0.05 };
    case 'light': return { tx: hx + 0.6, ty: 1.35, tz: CAP_Z, d: 5.2, yaw: 0.1, el: 0.05 };
    case 'city': { const e = easeInOut(u(47.8, 49.5)); return { tx: lerp(hx + 0.3, hx + 0.15, e), ty: lerp(1.55, 1.75, e), tz: -0.2, d: lerp(6.4, 7.6, e), yaw: 0.07, el: 0.06 }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
// sacudidas: puñetazos, martillazos, el estallido, la patada, el golpe final
function shakeAmt(t) {
  let s = 0;
  for (const q of EV.punches) s += 0.012 * pulse(t, q, 0.1);
  for (const q of EV.blows) s += 0.03 * pulse(t, q, 0.12);
  s += 0.07 * pulse(t, EV.smash, 0.2) + 0.06 * pulse(t, EV.kick, 0.18) + 0.04 * pulse(t, EV.kick + 0.55, 0.15) + 0.04 * pulse(t, EV.final, 0.15) + 0.02 * pulse(t, EV.drop, 0.25);
  return s;
}
function applyCam(t, set, A) {
  camera = CAMS.F; VIEW.x0 = 0; VIEW.w = W;
  const c = camKeys(t, set, A);
  const tgt = V3(c.tx + 0.01 * Math.sin(t * 0.9), c.ty + 0.008 * Math.sin(t * 1.1), c.tz);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  const sh = shakeAmt(t) * (set === 'cal' ? 0.3 : 1);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  camera.near = 0.05; camera.far = 900; camera.updateProjectionMatrix(); camera.lookAt(tgt);
  camera.rotation.z += sh * 0.4 * Math.sin(t * 53);
  camera.updateMatrixWorld();
  const sc = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  for (const p of [mistPts, goldPts, dustPts, starPts]) p.material.uniforms.scale.value = sc;
  skyMesh.position.copy(camera.position);
}

// ------------------------------------------------------------------ luces y ambiente
function setLights(t, set, A) {
  heroL.intensity = 0; moonL.intensity = 0; keyL.intensity = 0;
  const chest = A.hip.clone().add(V3(0, 0.5, 0)); heroL.position.copy(chest).add(V3(0.4, 0.3, 0.8));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  const g = kin(t);
  shopKey.intensity = 0; blastL.intensity = 0; calL.intensity = 0; cobaltL.intensity = 6; capL.intensity = 2.5;
  if (SHOP_SETS[set]) {
    hemi.intensity = 0.55; hemi.color.set('#5a70c0'); hemi.groundColor.set('#141018');
    keyL.intensity = 0.7; keyL.color.set('#b8c8ff'); keyL.position.set(A.hip.x + 3, 5, 7);
    shopKey.intensity = 60; heroL.color.set('#ffd860'); heroL.intensity = 0.6 + 2.4 * g;
    F('#0a0c18', 0.03); renderer.toneMappingExposure = 1.25;
    if (set === 'cal') { calL.intensity = 10 * smooth(prog(t, EV.clock - 0.2, EV.clock + 1)) * (0.8 + 0.2 * Math.sin(t * 13)); shopKey.intensity = 20; hemi.intensity = 0.35; }
    if (set === 'ham') { shopKey.intensity = 12; hemi.intensity = 0.25; cobaltL.intensity = 2; capL.intensity = 4; heroL.intensity = 1.4; heroL.color.set('#ff9e00'); renderer.toneMappingExposure = 1.15; }
    if (set === 'blows' || set === 'exit') { const hp = Math.max(0, ...EV.blows.map((q) => pulse(t, q, 0.1)), pulse(t, EV.smash, 0.25)); heroL.intensity += 6 * hp; shopKey.intensity = 70; }
    if (set === 'door' || set === 'light') {
      const bl = smooth(prog(t, EV.kick + 0.05, EV.kick + 0.45));
      blastL.intensity = 40 * bl; heroL.color.set('#ffb040'); heroL.intensity = 1 + 4 * bl; heroL.position.set(A.hip.x + 1.2, 1.4, A.hip.z + 0.6);
      hemi.color.set(lerpC('#5a70c0', '#c08060', bl)); renderer.toneMappingExposure = 1.25 + 0.25 * bl;
      if (set === 'light') { blastL.position.set(A.hip.x + 2.2, 1.6, CAP_Z); F('#3a2010', 0.03); }
      else blastL.position.set(DOOR_X + 1.6, 1.8, CAP_Z);
    }
  } else if (set === 'cage') {
    hemi.intensity = 0.6; hemi.color.set('#6a5a8a'); hemi.groundColor.set('#120a10');
    cageKey.intensity = 1.0; heroL.color.set('#ff6050'); heroL.intensity = 1.0;
    F('#140a12', 0.028); renderer.toneMappingExposure = 1.3;
  } else if (set === 'city') {
    hemi.intensity = 0.7; hemi.color.set('#8a5a9a'); hemi.groundColor.set('#100810');
    keyL.intensity = 0.6; keyL.color.set('#ff9e70'); keyL.position.set(A.hip.x + 3, 5, 6);
    cityRed.position.x = A.hip.x - 2; cityCob.position.x = A.hip.x + 4; cityAmb.position.x = A.hip.x + 1;
    heroL.color.set('#ffd860'); heroL.intensity = 1.6 + 1.5 * g;
    F('#1a0a18', 0.022); renderer.toneMappingExposure = 1.3;
  }
}

// ------------------------------------------------------------------ partículas: polvo, chispas amarillas, astillas, ascuas, chispas del martillo
function particles(t, set, A, J) {
  const cx = camera.position.x;
  for (let i = 0; i < MIST_N; i++) mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  mistPts.done();
  RAINL.visible = false;
  // polvo en suspensión (y la nube de polvo de cemento del estallido)
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (SHOP_SETS[set] || set === 'cage' || set === 'city') {
      o = [cx - 3 + s.a * 6 + 0.05 * Math.sin(t * 0.5 + s.d * 6), 0.2 + s.b * 3.2 + 0.06 * Math.sin(t * 0.6 + s.c * 6), -2.2 + s.c * 2.8, set === 'city' ? [1, 0.6, 0.7] : [0.75, 0.8, 1.0], 0.22 * (0.4 + 0.6 * s.e), 0.008 + 0.012 * s.e];
      if (SHOP_SETS[set] && t >= EV.smash && i < 150) { const dt = t - EV.smash, R = 0.2 + 1.6 * (1 - Math.exp(-dt * 2.2)); o = [GLASS_X + 0.4 + Math.cos(s.a * 6.28) * R * 0.8 + 0.6 * s.b, 0.3 + s.c * 2.2 + 0.25 * dt, CAP_Z + Math.sin(s.a * 6.28) * R * 0.5, [0.8, 0.78, 0.74], 0.5 * Math.exp(-dt * 0.5) * (0.5 + 0.5 * s.e), 0.05 + 0.08 * s.d]; }
    }
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(...[i, ...o]);
  }
  dustPts.done();
  // chispas: las grietas de oro sueltan chispas amarillas; cada golpe dispara una lluvia en el punto de contacto; el calendario suelta ascuas
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const hf = HAMMER.visible && A.ham ? hammerFace() : null;
  const bursts = [];
  if (SHOP_SETS[set]) { for (const q of [...EV.blows, EV.smash]) if (t >= q && t < q + 0.9) bursts.push([q, V3(GLASS_X, 1.76, CAP_Z), q === EV.smash ? 2 : 1]); for (const q of EV.punches) if (t >= q && t < q + 0.6) bursts.push([q, V3(GLASS_X - 0.02, 1.42, CAP_Z), 0.4]); }
  if (set === 'door' && t >= EV.kick && t < EV.kick + 0.9) bursts.push([EV.kick, V3(DOOR_X + 0.06, 1.0, CAP_Z), 1.2]);
  if (set === 'city' && t >= EV.final && t < EV.final + 0.9 && hf) bursts.push([EV.final, V3(hf.x, 0.02, hf.z), 1.4]);
  const g = kin(t);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 200 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.6 + 2.6 * s.a) * b[2], th = s.b * Math.PI * 2, el = 0.2 + s.c * 1.1;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt * (b[2] > 1 ? 1.2 : 0.8) * (b[1].x === GLASS_X ? (Math.cos(th) < 0 ? -0.3 : 1) : 1);
      const y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.6;
      if (y > 0.01 && dt < 0.4 + 0.5 * s.d) o = [x, y, zz, [1, 0.84 + 0.16 * s.e, 0.2 + 0.4 * s.e], 1.2 * (1 - dt / (0.4 + 0.5 * s.d)), 0.012 + 0.016 * s.e];
    } else if (i >= 200 && i < 330 && g > 0.02 && A.alpha > 0 && set !== 'cal') {
      // chispas amarillas que se desprenden de las grietas de oro
      const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
      o = [chest.x + Math.cos(a2) * (0.1 + 0.4 * ph), chest.y - 0.35 + s.c * 0.8 + ph * 0.7, chest.z + 0.1 + Math.sin(a2) * 0.15, [1, 0.86, 0.1], g * 0.9 * Math.sin(Math.PI * ph), 0.006 + 0.008 * s.d];
    } else if (i >= 330 && i < 420 && set === 'cal') {
      const ph = (t * (0.25 + 0.3 * s.e) + s.a) % 1, cf = smooth(prog(t, EV.clock - 0.2, EV.clock + 1.2));
      o = [CAL_X - 0.8 + s.b * 1.6 + 0.2 * Math.sin(t + s.d * 6), CAL_Y - 0.9 + ph * 2.6, BACK_Z + 0.2 + s.c * 0.4, [1, 0.55 + 0.35 * s.d, 0.15], cf * Math.sin(Math.PI * ph), 0.012 + 0.016 * s.e];
    } else if (i >= 420 && hf && (set === 'ham' || set === 'blows') ) {
      // el martillo chisporrotea en ámbar
      const ph = (t * (1.2 + s.e) + s.a) % 1, a2 = s.b * 6.28;
      o = [hf.x + Math.cos(a2) * 0.12 * ph, hf.y + 0.25 * ph - 0.05, hf.z + Math.sin(a2) * 0.1 * ph, [1, 0.62, 0.0], 0.9 * (1 - ph), 0.008 + 0.01 * s.d];
    }
    if (!o) goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else goldPts.set(i, ...o);
  }
  goldPts.done();
  HAMMER.userData.glow.material.opacity = (set === 'ham' || set === 'blows') ? 0.5 + 0.3 * Math.sin(t * 23) : 0.15 * g;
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
function stickHead(J) { const r = J.hr + 40; HEADS.push([J.head[0] - r, J.head[1] - r, J.head[0] + r, J.head[1] + r]); }

// ------------------------------------------------------------------ los pósters a pantalla completa
const INK_FIG = (color, ink, mood, seed = 5) => ({ color, back: lerpC(color, ink, 0.25), ink, glow: 'none', seed, clean: false });
function figure2D(hip, k, pose, fs, st, mood, fr) {
  return drawStick(hip, k, pose, { seed: st.seed + fr * 7, facing: fs, anchorHip: true, color: st.color, back: st.back, ink: st.ink, glow: 'none', post: face({ ink: st.ink, ...(MOOD[mood] || {}) }) });
}
function shockRings(x, y, t, t0, col, n = 4, dir = 1, spread = 1.1) {
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const ph = ((t - t0) * 1.4 + i / n) % 1, R = 60 + ph * 900; ctx.strokeStyle = col; ctx.globalAlpha = (1 - ph) * 0.9; ctx.lineWidth = 26 * (1 - ph) + 6; ctx.beginPath(); ctx.arc(x, y, R, dir > 0 ? -spread / 2 : Math.PI - spread / 2, dir > 0 ? spread / 2 : Math.PI + spread / 2); ctx.stroke(); }
  ctx.restore();
}
function poster(t, set, fr) {
  ctx.save();
  const shk = set === 'flip1' ? 14 * Math.exp(-(t - T.FLIP1) * 2.2) + 4 : set === 'flip3' ? 8 : 0;
  ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'flip1') {
    // ¡DESPIERTA!: fondo rojo, el stickman grita y la onda expansiva sale de su boca
    ctx.fillStyle = PK.red; ctx.fillRect(-40, -40, W + 80, H + 80);
    halftone(W, H, 620, '10,10,12', 0.14); halftone(0, 300, 380, '255,214,0', 0.18);
    const J = figure2D([420, 1290], 2.7, breathe(PS.shout, t, 0.6), 1, { color: PK.cream, back: '#d8cfc4', ink: PK.coal, seed: 5 }, 'shout', fr);
    const m = [J.head[0] + J.hr * 0.55, J.head[1] + J.hr * 0.35];
    shockRings(m[0], m[1], t, T.FLIP1, PK.yellow, 4, 1, 1.2); shockRings(m[0], m[1], t + 0.35, T.FLIP1, PK.cream, 3, 1, 0.8);
    stickHead(J);
  } else if (set === 'flip2') {
    // TE ESTÁN ROBANDO LOS AÑOS: crema, reloj rojo gigante que corre hacia atrás, el stickman hace una reverencia
    ctx.fillStyle = PK.cream; ctx.fillRect(-40, -40, W + 80, H + 80);
    halftone(W, 0, 520, '236,29,22', 0.12);
    const cx = 540, cy = 610, R = 290, sp = (t - T.FLIP2);
    ctx.fillStyle = '#fffaf4'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    ctx.strokeStyle = PK.red; ctx.lineWidth = 42; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
    ctx.strokeStyle = PK.coal; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, L = i % 5 ? 14 : 40; ctx.lineWidth = i % 5 ? 4 : 11; ctx.beginPath(); ctx.moveTo(cx + Math.sin(a) * (R - 30), cy - Math.cos(a) * (R - 30)); ctx.lineTo(cx + Math.sin(a) * (R - 30 - L), cy - Math.cos(a) * (R - 30 - L)); ctx.stroke(); }
    const hand = (a, L, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - Math.sin(a) * 30, cy + Math.cos(a) * 30); ctx.lineTo(cx + Math.sin(a) * L, cy - Math.cos(a) * L); ctx.stroke(); };
    hand(-sp * 0.9 + 2.2, R * 0.55, 22, PK.coal); hand(-sp * 9 + 0.4, R * 0.8, 12, PK.red);
    ctx.fillStyle = PK.red; ctx.beginPath(); ctx.arc(cx, cy, 20, 0, 7); ctx.fill();
    // flecha de giro antihorario
    ctx.strokeStyle = PK.red; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(cx, cy, R + 60, -0.4 - sp * 2, -1.5 - sp * 2, true); ctx.stroke();
    const ah = -1.5 - sp * 2, ax = cx + Math.cos(ah) * (R + 60), ay = cy + Math.sin(ah) * (R + 60);
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(ah - Math.PI / 2); ctx.fillStyle = PK.red; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(30, 0); ctx.lineTo(0, -40); ctx.closePath(); ctx.fill(); ctx.restore();
    const bow = smooth(prog(t, EV.gracias - 0.6, EV.gracias));
    const J = figure2D([700, 1420], 1.9, mix(breathe(PS.stand, t, 0.5), PS.bow, 0.35 + 0.65 * bow), -1, { color: '#fffaf4', back: '#d8cfc4', ink: PK.coal, seed: 7 }, bow > 0.5 ? 'unsure' : 'calm', fr);
    RESERVED.push([cx - R - 80, cy - R - 80, cx + R + 80, cy + R + 80]);
    stickHead(J);
  } else if (set === 'eyes') {
    // los ojos se encienden en amarillo sobre negro (plano detalle)
    ctx.fillStyle = PK.coal; ctx.fillRect(-40, -40, W + 80, H + 80);
    const z = 1 + 0.07 * prog(t, T.EYES, T.CAL), ig = smooth(prog(t, EV.caer - 0.2, EV.caer + 0.6)) * 0.45 + smooth(prog(t, EV.equivocarte - 0.1, EV.equivocarte + 0.6)) * 0.55;
    ctx.save(); ctx.translate(560, 1300); ctx.scale(z, z);
    const R = 600; ctx.fillStyle = '#141418'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
    ctx.lineWidth = 14; ctx.shadowBlur = 40; ctx.shadowColor = PK.cobalt; ctx.strokeStyle = 'rgba(80,130,255,0.9)'; ctx.beginPath(); ctx.arc(0, 0, R, Math.PI * 0.95, Math.PI * 1.55); ctx.stroke();
    ctx.shadowColor = PK.red; ctx.strokeStyle = 'rgba(236,29,22,0.9)'; ctx.beginPath(); ctx.arc(0, 0, R, Math.PI * 1.65, Math.PI * 2.1); ctx.stroke(); ctx.shadowBlur = 0;
    for (const s of [-1, 1]) {
      const ex = s * 190, ey = -150, w = 150, h = 62, c = lerpC('#2a2a30', PK.yellow, ig);
      ctx.save(); ctx.shadowColor = PK.yellow; ctx.shadowBlur = 90 * ig; ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(ex - w, ey + h * 0.2); ctx.quadraticCurveTo(ex, ey - h * 1.9, ex + w, ey + h * 0.2 * -s); ctx.quadraticCurveTo(ex, ey + h * 1.6, ex - w, ey + h * 0.2); ctx.fill(); if (ig > 0.3) ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.ellipse(ex + s * 10, ey - 6, 14, 52, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex - s * 170, ey - 150 - 30 * ig); ctx.lineTo(ex + s * 150, ey - 100 + 10 * ig); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    halo(370, 1150, 400, '255,214,0', 0.35 * ig); halo(750, 1150, 400, '255,214,0', 0.35 * ig);
    HEADS.push([0, 1300 - 600 * z - 30, W, H]);
  } else if (set === 'flip3') {
    // ¡VINISTE A HACER RUIDO!: amarillo y negro, ondas de sonido, el sello tachado del adorno educado
    ctx.fillStyle = PK.yellow; ctx.fillRect(-40, -40, W + 80, H + 80);
    ctx.fillStyle = PK.coal; for (let i = -4; i < 40; i++) { ctx.beginPath(); ctx.moveTo(i * 80, H); ctx.lineTo(i * 80 + 40, H); ctx.lineTo(i * 80 + 40 + 120, H - 120); ctx.lineTo(i * 80 + 120, H - 120); ctx.closePath(); ctx.fill(); }
    halftone(W, 700, 420, '10,10,12', 0.14);
    const J = figure2D([300, 1330], 2.4, breathe(PS.shout, t, 0.6), 1, { color: PK.cream, back: '#d8cfc4', ink: PK.coal, seed: 9 }, 'shout', fr);
    const m = [J.head[0] + J.hr * 0.55, J.head[1] + J.hr * 0.35];
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = PK.coal;
    for (let i = 0; i < 6; i++) { const ph = ((t - T.FLIP3) * 1.6 + i / 6) % 1, R = 90 + ph * 760; ctx.globalAlpha = 1 - ph * 0.7; ctx.lineWidth = 22 - 12 * ph; ctx.beginPath(); for (let a = -0.6; a <= 0.6; a += 0.02) { const rr = R + 14 * Math.sin(a * 40 + t * 30); const x = m[0] + Math.cos(a) * rr, y = m[1] + Math.sin(a) * rr; a > -0.6 ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
    ctx.restore();
    badge('[ ADORNO EDUCADO ]', 560, 1530, -0.07, true, T.FLIP3, t, fr, 1.15);
    stickHead(J);
  }
  ctx.restore();
  grain(set === 'eyes' ? 0.5 : 1);
}
// ------------------------------------------------------------------ insignias [ ... ] inclinadas ±2° con microvibración
function badge(txt, x, y, rot, crossed, t0, t, fr, sc = 1) {
  const a = prog(t, t0, t0 + 0.05); if (a <= 0) return null;
  const pop = 1 + 0.4 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.translate(x + jit(fr, 3, 2.5), y + jit(fr, 4, 2.5)); ctx.rotate(rot + jit(fr, 5, 0.006)); ctx.scale(pop * sc, pop * sc); ctx.globalAlpha = a;
  ctx.font = `900 58px ${SANS}`; ctx.letterSpacing = '3px'; const w = ctx.measureText(txt).width + 60, h = 96;
  if (crossed) { ctx.strokeStyle = PK.red; ctx.lineWidth = 9; ctx.strokeRect(-w / 2, -h / 2, w, h); ctx.fillStyle = PK.red; }
  else { ctx.fillStyle = PK.coal; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = PK.cream; ctx.lineWidth = 4; ctx.strokeRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18); ctx.fillStyle = PK.cream; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 4);
  if (crossed) { const u = easeOut(prog(t, t0 + 0.15, t0 + 0.35)); ctx.strokeStyle = PK.red; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-w / 2 - 10, 18); ctx.lineTo(-w / 2 - 10 + (w + 20) * u, -14); ctx.stroke(); }
  ctx.restore();
  return [x - w / 2 * sc, y - h / 2 * sc, x + w / 2 * sc, y + h / 2 * sc];
}
// ------------------------------------------------------------------ las tarjetas de las excusas (cápsula): crema, icono y serif itálica, se acumulan
const CARDS = () => [[EV.aplauso - 0.32, '«¿Un aplauso?»', 'clap'], [SUBS[4].t0, '«¿Una señal del cielo?»', 'cloud'], [SUBS[7].t0, '«¿Ya estás listo?»', 'stamp']];
function cardIcon(kind, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (kind === 'clap') {
    const w = Math.sin(t * 22) * 0.12;
    for (const sg of [-1, 1]) { ctx.save(); ctx.rotate(sg * (0.35 + w)); ctx.fillStyle = PK.coal; rrect(ctx, sg * 8 - 22, -48, 44, 82, 20); ctx.fill(); ctx.restore(); }
    ctx.strokeStyle = PK.red; ctx.lineWidth = 7; for (const [a, b] of [[-0.9, 0.5], [-1.6, 0.55], [-2.3, 0.5]]) { ctx.beginPath(); ctx.moveTo(Math.cos(a) * 58, Math.sin(a) * 58); ctx.lineTo(Math.cos(a) * 80, Math.sin(a) * 80); ctx.stroke(); }
  } else if (kind === 'cloud') {
    ctx.fillStyle = '#fffaf4'; ctx.strokeStyle = PK.coal; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(-26, -16, 26, Math.PI * 0.8, Math.PI * 1.9); ctx.arc(8, -30, 32, Math.PI * 1.1, Math.PI * 1.95); ctx.arc(38, -8, 22, Math.PI * 1.4, Math.PI * 0.5); ctx.lineTo(-40, 14); ctx.arc(-44, -4, 18, Math.PI * 0.5, Math.PI * 1.3); ctx.closePath(); ctx.fill(); ctx.stroke();
    const dy = 8 * Math.sin(t * 8); ctx.strokeStyle = PK.cobalt; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(0, 22 + dy); ctx.lineTo(0, 62 + dy); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-16, 46 + dy); ctx.lineTo(0, 64 + dy); ctx.lineTo(16, 46 + dy); ctx.stroke();
  } else {
    ctx.rotate(-0.22); ctx.strokeStyle = '#1f9d4a'; ctx.lineWidth = 7; ctx.strokeRect(-62, -26, 124, 52); ctx.lineWidth = 3; ctx.strokeRect(-55, -19, 110, 38);
    ctx.fillStyle = '#1f9d4a'; ctx.font = `900 22px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('APROBADO', 0, 2);
  }
  ctx.restore();
}
function drawCards(t, fr) {
  if (t >= T.FLIP1) return;
  const top = !HEADS.some((h) => hit(h, [90, 230, 760, 840]));
  CARDS().forEach(([t0, txt, kind], k) => {
    if (t < t0) return;
    const cw = 640, ch = 170, x = 100 + [0, 70, 20][k], y = top ? 240 + k * 196 : 1620 - ch - (2 - k) * 196;
    const pop = 1 + 0.35 * (1 - easeOut(prog(t, t0, t0 + 0.12))), rot = [-0.035, 0.03, -0.02][k];
    ctx.save(); ctx.translate(x + cw / 2 + jit(fr, 10 + k, 1.5), y + ch / 2); ctx.rotate(rot); ctx.scale(pop, pop);
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(-cw / 2 + 12, -ch / 2 + 14, cw, ch);
    ctx.fillStyle = PK.cream; ctx.fillRect(-cw / 2, -ch / 2, cw, ch); ctx.strokeStyle = PK.coal; ctx.lineWidth = 6; ctx.strokeRect(-cw / 2, -ch / 2, cw, ch);
    ctx.strokeStyle = 'rgba(10,10,12,0.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-cw / 2 + 170, -ch / 2 + 20); ctx.lineTo(-cw / 2 + 170, ch / 2 - 20); ctx.stroke();
    cardIcon(kind, -cw / 2 + 86, 4, 1, t);
    ctx.fillStyle = PK.coal; ctx.font = `italic 700 56px ${SERIF}`; ctx.textBaseline = 'middle'; const tw = ctx.measureText(txt).width, s = Math.min(1, (cw - 200) / tw);
    ctx.save(); ctx.translate(-cw / 2 + 190, 4); ctx.scale(s, s); ctx.fillText(txt, 0, 0); ctx.restore();
    ctx.restore();
    RESERVED.push([x - 20, y - 20, x + cw + 20, y + ch + 20]);
  });
}
// ------------------------------------------------------------------ el reloj de paletas 20 → 30 → 45 → 60 sobre el calendario que arde
function flipClock(t, fr) {
  if (t < EV.clock || t >= T.HAM) return;
  const TS = [EV.clock, EV.clock + 0.45, EV.clock + 0.85, EV.sesenta], V = ['20', '30', '45', '60'];
  let k = 0; TS.forEach((q, i) => { if (t >= q) k = i; });
  const u = clamp((t - TS[k]) / 0.16), cur = V[k], old = k ? V[k - 1] : '  ';
  const cw = 250, ch = 360, gap = 24, x0 = W / 2 - cw - gap / 2 - 30, y0 = 250, pop = 1 + 0.25 * (1 - easeOut(prog(t, EV.clock, EV.clock + 0.12)));
  ctx.save(); ctx.translate(W / 2 - 30, y0 + ch / 2); ctx.scale(pop, pop); ctx.translate(-(W / 2 - 30), -(y0 + ch / 2));
  const card = (x, dTop, dBot, flap, flapTop) => {
    const half = (d, topHalf) => { ctx.save(); ctx.beginPath(); ctx.rect(x, topHalf ? y0 : y0 + ch / 2, cw, ch / 2); ctx.clip(); ctx.fillStyle = '#16161a'; rrect(ctx, x, y0, cw, ch, 22); ctx.fill(); ctx.fillStyle = PK.red; ctx.font = `900 300px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d, x + cw / 2, y0 + ch / 2 + 14); ctx.restore(); };
    half(dTop, true); half(dBot, false);
    if (flap !== null) { ctx.save(); const sy = Math.abs(flap); ctx.translate(0, y0 + ch / 2); ctx.scale(1, Math.max(0.001, sy)); ctx.translate(0, -(y0 + ch / 2)); half(flapTop ? flapTop[0] : '', flapTop ? true : false); ctx.restore(); }
    ctx.fillStyle = PK.coal; ctx.fillRect(x, y0 + ch / 2 - 3, cw, 6);
  };
  for (let i = 0; i < 2; i++) {
    const x = x0 + i * (cw + gap), dn = cur[i], dO = old[i] || ' ';
    if (u < 1 && dn !== dO) {
      if (u < 0.5) { card(x, dn, dO, null); ctx.save(); ctx.beginPath(); ctx.rect(x, y0, cw, ch / 2); ctx.clip(); ctx.translate(0, y0 + ch / 2); ctx.scale(1, 1 - u * 2); ctx.translate(0, -(y0 + ch / 2)); ctx.fillStyle = '#16161a'; rrect(ctx, x, y0, cw, ch, 22); ctx.fill(); ctx.fillStyle = PK.red; ctx.font = `900 300px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(dO, x + cw / 2, y0 + ch / 2 + 14); ctx.restore(); }
      else { card(x, dn, dO, null); ctx.save(); ctx.beginPath(); ctx.rect(x, y0 + ch / 2, cw, ch / 2); ctx.clip(); ctx.translate(0, y0 + ch / 2); ctx.scale(1, (u - 0.5) * 2); ctx.translate(0, -(y0 + ch / 2)); ctx.fillStyle = '#16161a'; rrect(ctx, x, y0, cw, ch, 22); ctx.fill(); ctx.fillStyle = PK.red; ctx.font = `900 300px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(dn, x + cw / 2, y0 + ch / 2 + 14); ctx.restore(); ctx.fillStyle = PK.coal; ctx.fillRect(x, y0 + ch / 2 - 3, cw, 6); }
    } else card(x, dn, dn, null);
  }
  ctx.fillStyle = PK.cream; ctx.font = `900 64px ${SANS}`; ctx.letterSpacing = '6px'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.save(); ctx.translate(x0 + 2 * cw + gap + 22, y0 + ch - 40); ctx.rotate(-Math.PI / 2); ctx.fillText('AÑOS', 0, 0); ctx.restore();
  ctx.restore();
  RESERVED.push([x0 - 30, y0 - 30, x0 + 2 * cw + gap + 110, y0 + ch + 30]);
}
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { flip1: 'red', flip2: 'cream', flip3: 'yellow', eyes: 'black' };
function parseSub(text) {
  if (text.startsWith('~')) return { serif: true, words: [{ w: text.slice(1), c: 'base' }] };
  const out = []; let mode = null;
  for (const raw of text.split(' ')) {
    const lead = raw.match(/^[¡¿]*/)[0], rest = raw.slice(lead.length); let c = mode, w = raw;
    if (rest.startsWith('*') || rest.startsWith('_')) { mode = rest[0] === '*' ? 'red' : 'yellow'; c = mode; }
    const trail = raw.match(/[.,?!]*$/)[0], core = raw.slice(0, raw.length - trail.length);
    w = raw.replace(/[*_]/g, '');
    out.push({ w, c: c || 'base' });
    if (core.endsWith('*') || core.endsWith('_')) mode = null;
  }
  return { serif: false, words: out };
}
function subColors(bg) {
  if (bg === 'red') return { base: PK.cream, red: PK.coal, yellow: PK.yellow, shadow: 'rgba(10,10,12,0.35)' };
  if (bg === 'cream') return { base: PK.coal, red: PK.red, yellow: PK.red, shadow: null };
  if (bg === 'yellow') return { base: PK.coal, red: PK.red, yellow: PK.red, shadow: null };
  return { base: PK.cream, red: PK.red, yellow: PK.yellow, shadow: 'rgba(10,10,12,0.9)' };
}
let LAST_SUB = null;
function layoutSub(b) {
  const P = parseSub(b.text), maxW = W - SAFE.left - SAFE.right - 40;
  const one = !P.serif && P.words.length === 1, size = P.serif ? 96 : one ? (/NADA/.test(b.text) ? 250 : 170) : 118;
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
  const idx = SUBS.findIndex((s) => t >= s.t0 && t < s.t1); if (idx < 0) return null;
  const b = SUBS[idx];
  if (set === 'cap' && b.text.startsWith('~')) return null;           // las excusas de la cápsula van en tarjetas
  const L = layoutSub(b), bg = BG_OF[set] || 'dark', C = subColors(bg);
  const sh = shotAt(t).i, prefs = set === 'flip1' || set === 'flip3' || set === 'eyes' ? ['top', 'upper'] : set === 'flip2' ? ['low', 'bottom'] : set === 'cal' || set === 'city' ? ['bottom', 'low'] : sh % 2 ? ['bottom', 'top', 'low', 'upper'] : ['top', 'bottom', 'upper', 'low'];
  const y = pickZone(L, prefs, [...HEADS, ...RESERVED]);
  const pop = 1 + 0.42 * (1 - easeOut(prog(t, b.t0, b.t0 + 0.1))), a = prog(t, b.t0, b.t0 + 0.035), rot = (idx % 2 ? -1 : 1) * 0.012;
  const x0 = SAFE.left + 20, cx = x0 + L.w / 2, cy = y + L.h / 2, sj = 5 * (1 - prog(t, b.t0, b.t0 + 0.16));
  ctx.save(); ctx.translate(cx + jit(fr, 20, sj), cy + jit(fr, 21, sj)); ctx.rotate(rot); ctx.scale(pop, pop); ctx.translate(-cx, -cy); ctx.globalAlpha = a;
  ctx.font = L.P.serif ? `italic 700 ${L.size}px ${SERIF}` : `900 ${L.size}px ${SANS}`; ctx.letterSpacing = L.P.serif ? '0px' : '-2px'; ctx.textBaseline = 'alphabetic';
  L.lines.forEach((line, i) => {
    let x = x0; const by = y + L.lh * (i + 0.8);
    ctx.save(); ctx.translate(x0, by); ctx.scale(L.sc, L.sc); ctx.translate(-x0, -by);
    for (const o of line) {
      const c = C[o.c] || C.base;
      if (C.shadow) { ctx.fillStyle = C.shadow; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 24; ctx.fillText(o.w, x + 7, by + 7); ctx.shadowBlur = 0; }
      ctx.fillStyle = c; ctx.fillText(o.w, x, by); x += o.wd + L.sp;
    }
    ctx.restore();
  });
  ctx.restore();
  return [SAFE.left, y - 20, W - SAFE.right, y + L.h + 20];
}
// ------------------------------------------------------------------ el cierre: SIN PERMISO / TOMA LO TUYO HOY
function finalTitle(t, fr) {
  const t0 = SUBS[SUBS.length - 1].t1; if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 330); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 168px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s = Math.min(1, 830 / ctx.measureText('SIN PERMISO').width); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(10,10,12,0.85)'; ctx.fillText('SIN PERMISO', 8, 8); ctx.fillStyle = '#ffffff'; ctx.fillText('SIN PERMISO', 0, 0);
  ctx.restore();
  const t1 = Math.max(t0 + 0.25, EV.final); if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 500); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.red; ctx.fillRect(-415, -66, 830, 132);
  ctx.font = `900 88px ${SANS}`; ctx.letterSpacing = '0px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 780 / ctx.measureText('TOMA LO TUYO HOY').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.yellow; ctx.fillText('TOMA LO TUYO HOY', 0, 6);
  ctx.restore();
}

// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { cap: '#e4e8ff', cal: '#fff0e4', ham: '#ffe8d8', blows: '#f4f0ff', exit: '#f4f0ff', door: '#fff4e8', light: '#fff4e0', cage: '#f4e4ec', city: '#fff0f4' };
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const set = setAt(t);
  HEADS = []; RESERVED = [];
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  if (FLAT[set]) {
    poster(t, set, fr);
  } else {
    const A = heroAt(tq, set);
    applyCam(t, set, A);
    setLights(t, set, A);
    drawSky(t, set);
    PL.forEach((p) => { p.m.visible = false; });
    updateWorld(t, set);
    const J = A.alpha > 0 ? drawActor(PL[0], A, tq, fr, heroStyle(set, A, t)) : null;
    placeHammer(A, set);
    let WJ = [];
    if (set === 'cage') WJ = drawWatchers(tq, A, fr);
    particles(t, set, A, J);
    renderer.setViewport(0, 0, W, H);
    renderer.render(scene, camera);
    ctx.drawImage(glCanvas, 0, 0);
    if (J) headRect(J);
    if (set === 'cage') WJ.forEach((Jw) => { const c = S(plWorld(PL[3], Jw.head, CAT_Z)); const r = 70; if (c[2] < 1) HEADS.push([c[0] - r, c[1] - r, c[0] + r, c[1] + r]); });
    // halos de luz
    const hl = [];
    if (J) { const ch = S(J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2])); const g = kin(t); hl.push([ch[0], ch[1], 160 + 200 * g, '255,214,0', 0.06 + 0.25 * g]); }
    if (HAMMER.visible && A.ham && (set === 'ham' || set === 'blows')) { const p = S(hammerFace()); hl.push([p[0], p[1], 160, '255,158,0', 0.35 + 0.15 * Math.sin(t * 23)]); }
    if (SHOP_SETS[set]) { for (const q of [...EV.blows, EV.smash]) { const p = S(V3(GLASS_X, 1.76, CAP_Z)); hl.push([p[0], p[1], q === EV.smash ? 900 : 380, '255,230,150', (q === EV.smash ? 0.9 : 0.6) * pulse(t, q, 0.12) * (t >= q ? 1 : 0)]); } }
    if (set === 'cal') { const p = S(V3(CAL_X, CAL_Y - 0.4, BACK_Z)); hl.push([p[0], p[1], 700, '255,110,20', 0.4 * smooth(prog(t, EV.clock - 0.2, EV.clock + 1.2))]); }
    if (set === 'door' || set === 'light') { const bl = smooth(prog(t, EV.kick + 0.05, EV.kick + 0.45)); const p = S(V3(DOOR_X + 3, 1.6, CAP_Z)); hl.push([p[0], p[1], 1300, '255,200,60', 0.75 * bl], [p[0], p[1], 600, '255,250,220', 0.6 * bl]); }
    if (set === 'city') { hl.push([W * 0.2, H * 0.38, 600, '236,29,22', 0.16], [W * 0.85, H * 0.42, 600, '46,107,255', 0.18]); }
    for (const h of hl) halo(...h);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set] || '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    vignette(set === 'light' ? 0.3 : 0.62);
    grain(0.35);
  }
  // destello crema de 3 fotogramas en el martillazo final
  const sf = Math.round(EV.smash * FPS);
  if (frame >= sf && frame < sf + 3) { ctx.fillStyle = `rgba(244,239,234,${[0.95, 0.75, 0.45][frame - sf]})`; ctx.fillRect(0, 0, W, H); }
  // gráficos: tarjetas, reloj de paletas, insignias, subtítulo y cierre
  drawCards(t, fr);
  flipClock(t, fr);
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return SAFE.top + 70; };
  if (t >= SUBS[10].t0 && t < T.FLIP2 - 6.2) badge('[ PERMISO ]', 520, bY(60), 0.035, false, SUBS[10].t0, t, fr);
  const iJ = SUBS.findIndex((q) => q.text.includes('JAULA')), iA = SUBS.findIndex((q) => q.text.includes('ADORNO'));
  if (t >= SUBS[iJ].t0 && t < EV.smash) badge('[ SIN EXCUSA ]', 520, bY(60), -0.035, false, SUBS[iJ].t0, t, fr);
  if (t >= SUBS[iA].t0 && t < T.FLIP3) badge('[ ADORNO EDUCADO ]', 520, bY(60), 0.035, true, SUBS[iA].t0, t, fr);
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
  SUBS[SUBS.length - 1].t1 = Math.min(SUBS[SUBS.length - 1].t1, 48.0);
  buildPlans();
  for (const f of [`900 50px ${SANS}`, `italic 700 50px ${SERIF}`, `800 50px ${FONT}`]) await document.fonts.load(f);
  return { ok: 1 };
};
window.__dbg = () => ({ PL, camera, heroAt, scene, THREE, V3, EV, SUBS });
window.__ready = true;
