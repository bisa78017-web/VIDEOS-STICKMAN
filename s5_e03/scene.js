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
const SX = 0, FX = 60;                          // la pista bajo la tormenta (con el muro), la forja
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

// ------------------------------------------------------------------ paleta T5 punk (E03: tormenta -> forja incandescente)
// claves de color del póster: mag = rojo sangre, cyan = azul tormenta, fire = naranja forja
const PK = { coal: '#09090B', mag: '#E51C23', cyan: '#2855FF', fire: '#FF6B00', cream: '#F6F1EA', gold: '#FFC300', yellow: '#FFD600' };
// ------------------------------------------------------------------ 1. la pista industrial bajo la tormenta: asfalto mojado, contenedores, el muro de acero y la cama de los que se rinden
const STORM_G = new THREE.Group(); scene.add(STORM_G);
const WX = SX + 3.4, HX = WX - 3.4, HZ = 0, BED_X = SX - 7.4, BED_Z = -2.6;
const PLATES = [], DEBRIS = [], LAMPS = [];
let WALL_CRACK = null, BED_LAMP = null, FIRE_GLOW = null, PILLOW = null;
{
  // asfalto mojado con carriles pintados y charcos
  const asphalt = (() => { const [c, g] = canvas(1024, 1024), r = mulberry32(5); g.fillStyle = '#16171c'; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '120,130,150'},${r() * 0.18})`; g.fillRect(r() * 1024, r() * 1024, 1 + r() * 3, 1 + r() * 3); }
    for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(70,90,130,0.25)'; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 40 + r() * 90, 14 + r() * 30, r() * 3, 0, 7); g.fill(); }
    return cvTex(c, [6, 6]); })();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), stdM('#ffffff', { map: asphalt, roughness: 0.22, metalness: 0.45 })); ground.rotation.x = -Math.PI / 2; ground.position.set(SX - 10, 0, -10); STORM_G.add(ground);
  const lineM = basic(col('#c8c4b8'), { transparent: true, opacity: 0.55 }), yM = basic(col('#c8a020'), { transparent: true, opacity: 0.6 });
  for (const z of [-1.3, 1.3]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(40, 0.07), lineM); l.rotation.x = -Math.PI / 2; l.position.set(SX - 12, 0.004, z); STORM_G.add(l); }
  for (let k = 0; k < 14; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.06), yM); l.rotation.x = -Math.PI / 2; l.position.set(SX - 30 + k * 2.2, 0.004, 0); STORM_G.add(l); }
  const r = mulberry32(77);
  // contenedores de carga al fondo, apilados
  const cc = ['#5a1a18', '#1a2a5a', '#2a2a2e', '#6a3010', '#1a3a3a'];
  const ribT = (() => { const [c, g] = canvas(256, 128); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 128); for (let x = 0; x < 256; x += 16) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, 0, 5, 128); } return cvTex(c, [4, 1]); })();
  for (let k = 0; k < 9; k++) for (let j = 0; j < (k % 3 === 1 ? 2 : 1); j++) { const x0 = SX - 22 + k * 3.4 + r() * 0.5, z0 = -8.5 - r() * 1.5; box(STORM_G, stdM(cc[(k + j) % 5], { map: ribT, roughness: 0.5, metalness: 0.5 }), x0, x0 + 2.9, j * 1.3, j * 1.3 + 1.28, z0, z0 + 1.2); }
  // valla de malla metálica y postes con farolas de sodio
  const mesh = (() => { const [c, g] = canvas(256, 256); g.strokeStyle = 'rgba(190,200,220,0.6)'; g.lineWidth = 3; for (let i = -256; i < 512; i += 24) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); g.beginPath(); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke(); } return cvTex(c, [24, 2]); })();
  const fence = new THREE.Mesh(new THREE.PlaneGeometry(40, 2.4), new THREE.MeshStandardMaterial({ map: mesh, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.4 })); fence.position.set(SX - 12, 1.2, -5.2); STORM_G.add(fence);
  const poleM = stdM('#2a2c32', { metalness: 0.7, roughness: 0.35 });
  for (let k = 0; k < 6; k++) { const x = SX - 20 + k * 4.4; cyl(STORM_G, poleM, x, 0, 2.4, -5.2, 0.04, 0.04, 8); }
  for (let k = 0; k < 4; k++) { const x = SX - 16 + k * 6.5, z = -6.4; cyl(STORM_G, poleM, x, 0, 6.2, z, 0.09, 0.07, 10); rod(STORM_G, poleM, V3(x, 6.1, z), V3(x + 0.9, 6.2, z + 0.4), 0.04); const lamp = box(STORM_G, basic(col('#ffb050')), x + 0.75, x + 1.15, 6.08, 6.16, z + 0.25, z + 0.55); LAMPS.push(glowSprite(STORM_G, x + 0.95, 6.0, z + 0.4, 2.2, '#ff9a30', 0.55)); plight(STORM_G, '#ff9a40', 6, 12, x + 0.95, 5.6, z + 0.6); }
  // bidones, palés, tuberías
  for (let k = 0; k < 7; k++) { const x = SX - 14 + r() * 13, z = -3.6 - r() * 1.2; cyl(STORM_G, stdM(['#7a1a14', '#1a3070', '#3a3a3a'][k % 3], { metalness: 0.5, roughness: 0.4 }), x, 0, 0.88, z, 0.29, 0.29, 16); }
  for (let k = 0; k < 3; k++) rod(STORM_G, stdM('#3a3e48', { metalness: 0.7, roughness: 0.3 }), V3(SX - 25, 0.35 + k * 0.42, -4.6 - k * 0.1), V3(SX + 2, 0.35 + k * 0.42, -4.6 - k * 0.1), 0.12);
  // torre de focos junto al muro (luz azul tormenta)
  const tx = WX - 0.8, tz = -3.4; cyl(STORM_G, poleM, tx, 0, 7.5, tz, 0.1, 0.08, 10); box(STORM_G, poleM, tx - 0.6, tx + 0.6, 7.4, 7.9, tz - 0.1, tz + 0.1);
  for (let k = 0; k < 3; k++) glowSprite(STORM_G, tx - 0.4 + k * 0.4, 7.65, tz + 0.15, 1.2, '#8aa8ff', 0.8);
  // ----- el muro de acero: placas remachadas (cada una es una pieza que puede salir volando)
  const plateT = (() => { const [c, g] = canvas(256, 256), rr = mulberry32(9); g.fillStyle = '#5a6070'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${rr() < 0.5 ? '20,22,30' : '160,170,190'},${rr() * 0.15})`; g.fillRect(rr() * 256, rr() * 256, 1 + rr() * 4, 1 + rr() * 2); }
    g.fillStyle = 'rgba(90,40,20,0.35)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(rr() * 256, rr() * 256, 10 + rr() * 30, 30 + rr() * 60, 0, 0, 7); g.fill(); }
    g.strokeStyle = '#1a1c22'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 248);
    g.fillStyle = '#2a2c34'; for (const [x, y] of [[22, 22], [234, 22], [22, 234], [234, 234], [128, 22], [128, 234], [22, 128], [234, 128]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = 'rgba(200,210,230,0.5)'; g.beginPath(); g.arc(x - 2, y - 2, 3, 0, 7); g.fill(); g.fillStyle = '#2a2c34'; }
    return cvTex(c); })();
  const pM = stdM('#ffffff', { map: plateT, metalness: 0.75, roughness: 0.35 });
  const hz = (() => { const [c, g] = canvas(256, 64); for (let x = -64; x < 320; x += 48) { g.fillStyle = '#e8b000'; g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 24, 64); g.lineTo(x + 56, 0); g.lineTo(x + 32, 0); g.fill(); } return cvTex(c, [1, 1]); })();
  const hzM = stdM('#ffffff', { map: hz, color: col('#ffffff'), roughness: 0.6 }); hzM.color.set('#222'); hzM.emissive = col('#000');
  const PW = 1.0, PH = 0.92;
  for (let j = 0; j < 7; j++) for (let i = 0; i < 13; i++) {
    const z0 = -7 + i * PW, y0 = j * PH, m = new THREE.Mesh(new THREE.BoxGeometry(0.28, PH - 0.02, PW - 0.02), j === 0 ? stdM('#2a2a2a', { metalness: 0.6, roughness: 0.4 }) : pM);
    m.position.set(WX + 0.14, y0 + PH / 2, z0 + PW / 2); STORM_G.add(m);
    const cz = z0 + PW / 2 - HZ, cy = y0 + PH / 2 - 1.25, d = Math.hypot(cz, cy * 1.1);
    PLATES.push({ m, base: m.position.clone(), d, fly: d < 2.35, vx: 2.5 + r() * 3, vy: 1 + r() * 3 + cy * 0.8, vz: cz * (2.2 + r()) + (r() - 0.5) * 2, spin: V3(r() * 8, r() * 8, r() * 8), land: 0.14 + r() * 0.1, dist: 1.0 + r() * 2.2 });
  }
  // franja de peligro amarilla/negra en la base y el cartel
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(13, 0.5), new THREE.MeshStandardMaterial({ map: (() => { const t = hz.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(10, 1); return t; })(), roughness: 0.6 }));
  stripe.rotation.y = -Math.PI / 2; stripe.position.set(WX - 0.005, 0.5, -0.5); STORM_G.add(stripe);
  // grietas al rojo en la cara del muro (se encienden con el golpe)
  const [cc2, cg] = canvas(1024, 1024), rr = mulberry32(13);
  cg.lineCap = 'round';
  for (let k = 0; k < 16; k++) { let x = 512, y = 560, a = k / 16 * Math.PI * 2 + rr() * 0.3; cg.beginPath(); cg.moveTo(x, y); for (let s = 0; s < 9; s++) { a += (rr() - 0.5) * 0.7; const L = 25 + rr() * 45; x += Math.cos(a) * L; y += Math.sin(a) * L; cg.lineTo(x, y); }
    for (const [w, c] of [[22, 'rgba(229,28,35,0.55)'], [9, '#ff6b00'], [3, '#ffe0a0']]) { cg.strokeStyle = c; cg.lineWidth = w; cg.stroke(); } }
  WALL_CRACK = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: cvTex(cc2), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  WALL_CRACK.rotation.y = -Math.PI / 2; WALL_CRACK.position.set(WX - 0.01, 1.25 + 0.2, HZ); WALL_CRACK.renderOrder = 5; STORM_G.add(WALL_CRACK);
  // del otro lado del muro: cielo de fuego dorado (solo se ve cuando el muro revienta)
  FIRE_GLOW = glowSprite(STORM_G, WX + 22, 3, HZ - 2, 40, '#ff8a20', 0.0);
  const beyond = new THREE.Mesh(new THREE.PlaneGeometry(60, 16), new THREE.MeshBasicMaterial({ map: (() => { const [c, g] = canvas(64, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#2a0806'); gr.addColorStop(0.45, '#c0300a'); gr.addColorStop(0.62, '#ff9a20'); gr.addColorStop(0.7, '#ffe080'); gr.addColorStop(1, '#3a1408'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); return cvTex(c); })(), toneMapped: false, fog: false }));
  beyond.rotation.y = -Math.PI / 2; beyond.position.set(WX + 30, 6, HZ); STORM_G.add(beyond); FIRE_GLOW.userData.bg = beyond;
  // escombros del muro ya caídos (plano heroico final): losas en el suelo, humeantes
  for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3 + r() * 0.5, 0.05 + r() * 0.08, 0.3 + r() * 0.6), pM); m.position.set(WX + 0.8 + r() * 4, 0.04, HZ - 2.4 + r() * 4.8); m.rotation.set((r() - 0.5) * 0.3, r() * 3, (r() - 0.5) * 0.3); if (Math.abs(m.position.z - HZ) < 0.55 && m.position.x < WX + 2.6) m.position.z += 1.1 * Math.sign(m.position.z - HZ || 1); m.visible = false; STORM_G.add(m); DEBRIS.push(m); }
  // ----- la cama de los que se rinden y la almohada boxeadora (guiño al póster de referencia)
  const bx = BED_X, bz = BED_Z;
  box(STORM_G, stdM('#3a2a20', { roughness: 0.7 }), bx - 1.6, bx + 1.6, 0, 0.55, bz - 1.2, bz + 1.2);
  box(STORM_G, stdM('#e8e2d8', { roughness: 0.9 }), bx - 1.55, bx + 1.55, 0.55, 0.95, bz - 1.15, bz + 1.15);
  box(STORM_G, stdM('#2a3a7a', { roughness: 0.9 }), bx - 0.4, bx + 1.6, 0.6, 1.02, bz - 1.2, bz + 1.2);
  box(STORM_G, stdM('#3a2a20'), bx - 1.75, bx - 1.6, 0, 1.9, bz - 1.25, bz + 1.25);
  const pf = (() => { const [c, g] = canvas(512, 256); g.fillStyle = '#f4efe6'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#111'; g.lineWidth = 14; g.lineCap = 'round';
    g.beginPath(); g.moveTo(150, 90); g.lineTo(225, 120); g.moveTo(362, 90); g.lineTo(287, 120); g.stroke(); g.fillStyle = '#111'; g.beginPath(); g.arc(205, 140, 14, 0, 7); g.arc(307, 140, 14, 0, 7); g.fill();
    g.beginPath(); g.moveTo(210, 200); g.quadraticCurveTo(256, 175, 302, 200); g.stroke(); return cvTex(c); })();
  PILLOW = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), stdM('#ffffff', { map: pf, roughness: 0.9 })); PILLOW.scale.set(0.35, 0.55, 0.9); PILLOW.position.set(bx - 1.15, 1.3, bz); PILLOW.rotation.y = Math.PI / 2; STORM_G.add(PILLOW);
  for (const s of [-1, 1]) { const gl = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), stdM('#c8141a', { roughness: 0.35, metalness: 0.1 })); gl.position.set(bx - 0.95, 1.15, bz + s * 0.95); STORM_G.add(gl); }
  BED_LAMP = plight(STORM_G, '#ffc070', 9, 7, bx + 0.6, 2.2, bz + 1.4);
  glowSprite(STORM_G, bx + 0.6, 2.2, bz + 1.4, 2.0, '#ffc070', 0.5);
  cyl(STORM_G, stdM('#3a2a20'), bx + 0.6, 0, 2.0, bz + 1.6, 0.04, 0.04, 8);
  fogPlane(STORM_G, SX - 4, 0.5, -3.0, 30, 1.6, '#2a3a6a', 0.3);
  fogPlane(STORM_G, SX - 4, 2.5, -9, 40, 5, '#1a2650', 0.35);
}
const stormKey = new THREE.DirectionalLight(col('#7a9aff'), 0); stormKey.position.set(SX - 6, 9, 6); STORM_G.add(stormKey);
const towerL = new THREE.SpotLight(col('#9ab0ff'), 0, 20, 0.5, 0.6, 1.2); towerL.position.set(WX - 0.8, 7.5, -3.2); towerL.target.position.set(HX, 0, HZ); STORM_G.add(towerL); STORM_G.add(towerL.target);
const mindR = plight(STORM_G, '#ff1a22', 0, 8, HX - 1.2, 1.6, HZ + 1.0);
const mindB = plight(STORM_G, '#3060ff', 0, 8, HX + 1.0, 1.8, HZ - 1.0);
const wallHot = plight(STORM_G, '#ff6b00', 0, 9, WX - 0.6, 1.3, HZ + 0.3);

// ----- las burbujas de la mente: [ PARA YA ] [ RÍNDETE ] ... flotando en 3D alrededor del héroe
const BUBBLES = [];
{
  const txt = ['[ PARA YA ]', '[ RÍNDETE ]', '[ NO PUEDES ]', '[ DESCANSA ]', '[ MAÑANA ]', '[ ES DEMASIADO ]'];
  txt.forEach((s, i) => {
    const red = i % 2 === 0, [c, g] = canvas(512, 160);
    g.fillStyle = red ? 'rgba(120,8,14,0.85)' : 'rgba(14,30,120,0.85)'; rrect(g, 8, 8, 496, 144, 70); g.fill();
    g.strokeStyle = red ? '#ff4a50' : '#6a8cff'; g.lineWidth = 8; rrect(g, 8, 8, 496, 144, 70); g.stroke();
    g.fillStyle = '#ffffff'; g.font = '900 56px "Inter Display", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 256, 84);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cvTex(c), transparent: true, depthWrite: false, toneMapped: false })); sp.scale.set(1.1, 0.34, 1); sp.renderOrder = 6; STORM_G.add(sp);
    BUBBLES.push({ sp, a: i / txt.length * Math.PI * 2, r: 1.05 + 0.25 * (i % 3), y: 1.0 + 0.45 * (i % 3) + 0.15 * (i % 2), red, t0: 0 });
  });
}

// ------------------------------------------------------------------ 2. la forja: yunque, horno abierto, canales de metal fundido y meteoros incandescentes
const FORGE_G = new THREE.Group(); scene.add(FORGE_G);
const FHX = FX, METEORS = [];
{
  const lava = (() => { const [c, g] = canvas(1024, 1024), r = mulberry32(19); g.fillStyle = '#141010'; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '90,70,60'},${r() * 0.2})`; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 4, 2 + r() * 4); }
    g.lineCap = 'round'; for (let k = 0; k < 10; k++) { let x = r() * 1024, y = r() * 1024; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 8; s++) { x += (r() - 0.5) * 220; y += (r() - 0.5) * 220; g.lineTo(x, y); } for (const [w, cc] of [[26, 'rgba(255,80,0,0.35)'], [10, '#ff6b00'], [4, '#ffd070']]) { g.strokeStyle = cc; g.lineWidth = w; g.stroke(); } }
    return cvTex(c, [3, 3]); })();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ map: lava, emissiveMap: lava, emissive: col('#ff7a30'), emissiveIntensity: 0.7, roughness: 0.6, metalness: 0.2 })); fl.rotation.x = -Math.PI / 2; fl.position.set(FX, 0, -5); FORGE_G.add(fl);
  const stone = stdM('#ffffff', { map: tiled(T_ROCK, 4, 2), roughness: 0.9 });
  box(FORGE_G, stone, FX - 14, FX + 14, 0, 9, -9, -8.4);
  // el horno: boca incandescente
  box(FORGE_G, stone, FX - 3.5, FX + 0.5, 0, 4.2, -8.4, -6.6);
  const mouth = box(FORGE_G, basic(col('#ffb040')), FX - 2.6, FX - 0.4, 0.6, 2.4, -6.62, -6.58);
  glowSprite(FORGE_G, FX - 1.5, 1.5, -6.2, 5, '#ff6a10', 0.9);
  // yunque
  const ironM = stdM('#2a2a30', { metalness: 0.85, roughness: 0.3 });
  box(FORGE_G, ironM, FX + 1.6, FX + 2.4, 0, 0.45, -2.2, -1.6); box(FORGE_G, ironM, FX + 1.75, FX + 2.25, 0.45, 0.7, -2.1, -1.7); box(FORGE_G, ironM, FX + 1.3, FX + 2.7, 0.7, 0.92, -2.15, -1.65);
  // cadenas colgantes y vigas
  for (let k = 0; k < 7; k++) { const x = FX - 6 + k * 2.1; rod(FORGE_G, ironM, V3(x, 9, -4 - (k % 3)), V3(x, 4.2 + (k % 2) * 1.2, -4 - (k % 3)), 0.025); }
  for (const z of [-3, -6]) rod(FORGE_G, ironM, V3(FX - 14, 8.6, z), V3(FX + 14, 8.6, z), 0.18);
  // pilares con antorchas
  for (const x of [FX - 7, FX + 6]) { box(FORGE_G, stone, x - 0.5, x + 0.5, 0, 9, -7.6, -6.6); glowSprite(FORGE_G, x, 3.2, -6.4, 1.6, '#ff8a30', 0.8); plight(FORGE_G, '#ff7a20', 8, 10, x, 3.2, -6.0); }
  fogPlane(FORGE_G, FX, 0.8, -4, 30, 2.2, '#6a2a10', 0.35);
  // meteoros: bolas incandescentes con estela que caen sobre él
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); const core = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), basic(col('#fff0b0'))); g.add(core); g.add(glowSprite(g, 0, 0, 0, 0.9, '#ff7a10', 0.95)); for (let k = 1; k < 7; k++) g.add(glowSprite(g, k * 0.13, k * 0.16, 0, 0.6 - k * 0.06, '#ff5a00', 0.6 - k * 0.07)); g.visible = false; FORGE_G.add(g); METEORS.push(g); }
}
const forgeL = plight(FORGE_G, '#ff6a10', 30, 14, FX - 1.5, 1.6, -5.5);
const forgeKey = new THREE.DirectionalLight(col('#ffb070'), 0); forgeKey.position.set(FX + 4, 6, 6); FORGE_G.add(forgeKey);
const impactL = plight(FORGE_G, '#ffb040', 0, 6, FHX, 1.4, 0.4);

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

const T = { END: 46.2, BIEN: 1.94, LEGS: 3.02, HEADF: 4.76, HANDS: 6.31, KNEEL: 7.7, PERF: 8.84, CROWD: 9.62, EYES: 19.0, DUELA: 19.6, FORGE: 20.87, FACIL: 24.08, COMODO: 27.56, MIND: 29.28, LEV: 37.49, DUST: 38.61, RUN: 39.75, HERO: 41.73 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['storm', 0], ['bien', 'BIEN'], ['legs', 'LEGS'], ['headf', 'HEADF'], ['hands', 'HANDS'], ['kneel', 'KNEEL'], ['perf', 'PERF'], ['crowd', 'CROWD'], ['eyes', 'EYES'], ['duela', 'DUELA'], ['forge', 'FORGE'], ['facil', 'FACIL'], ['comodo', 'COMODO'], ['mind', 'MIND'], ['lev', 'LEV'], ['dust', 'DUST'], ['run', 'RUN'], ['hero', 'HERO']];
function setAt(t) { let s = 'storm'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const FLAT = { bien: 1, legs: 1, headf: 1, hands: 1, perf: 1, eyes: 1, duela: 1, facil: 1, comodo: 1, lev: 1 };
const STORM_SETS = { storm: 1, kneel: 1, crowd: 1, mind: 1, dust: 1, run: 1, hero: 1 };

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
  // E03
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
  lift: { lean: -4, head: -16, ua_l: 168, fa_l: 4, ua_r: 170, fa_r: 4, th_l: -14, sh_l: 0, th_r: 14, sh_r: 0 },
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
// ------------------------------------------------------------------ planes de marcha / carrera (de perfil, hacia +x, hacia el muro)
let W_RUN, QUIT = [];
const flat = () => 0;
const HIT_X = WX - 0.6;                        // cadera en el impacto: el puño toca el muro exactamente
let RUN0, RUN_END;
function buildPlans() {
  const st = EV.steps.run, n = st[2];
  RUN0 = st[0]; RUN_END = st[0] + st[1] * (n - 1);
  W_RUN = walkPlan(st, HIT_X - 0.22 - n * 0.62, 0.62, flat, false);
  // los que se rinden: se dan media vuelta y caminan de perfil hacia la cama (pisadas reales)
  const r = mulberry32(61);
  QUIT = [];
  for (let i = 0; i < 9; i++) {
    const x0 = HX - 1.6 + i * 0.42 + r() * 0.2, z = -1.4 - (i % 3) * 0.75 - r() * 0.2, turn = EV.rinden - 0.4 + i * 0.22 + r() * 0.15, per = 0.48 + r() * 0.08;
    const Wp = walkPlan([turn + 0.35, per, 24], x0, -(0.62 + r() * 0.08), flat, false);
    QUIT.push({ x0, z, turn, Wp, s: 1, seed: 70 + i * 5 });
  }
}
const kin = (t) => clamp(0.35 * smooth(prog(t, T.FORGE, T.FORGE + 0.4)) + 0.3 * smooth(prog(t, EV.dolor + 0.2, EV.dolor + 2.8)) + 0.35 * smooth(prog(t, EV.gritale, EV.gritale + 0.5)));
const METEOR_T = [0.3, 1.15, 1.95, 2.6];
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0 });
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = HZ, Wp = null;
  const plant = (xx, yy, zz, dl = -0.14, dr = 0.14) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + dr, yy, zz) }, { side: 'l', amt: 1, w: V3(xx + dl, yy, zz) }); };
  const pant = (q, amt = 1) => { const b = Math.sin(t * 2 * Math.PI * 1.6), o = { ...q }; o.lean += 5 * b * amt; o.head += 4 * b * amt; o.ua_l += 4 * b * amt; o.ua_r += 4 * b * amt; return o; };
  if (set === 'storm' || set === 'kneel') {
    // una rodilla en el asfalto mojado, jadeando; en el segundo plano levanta la mirada, feroz
    x = HX; const up = set === 'kneel' ? smooth(prog(t, T.KNEEL + 0.1, T.KNEEL + 0.5)) : 0;
    p = pant(mix(PS.kneel, PS.kneelUp, up), 1.2 - 0.5 * up);
    y = supportDepth(p) + 0.018;
    const J0 = joints(p, 1);
    r.legW.push({ side: 'r', amt: 1, w: V3(x + J0.ft_r[0] * MPU, 0, z + 0.12) }, { side: 'l', amt: 1, w: V3(x + J0.ft_l[0] * MPU, 0.03, z - 0.12) });
    r.ikW.push({ side: 'l', amt: 1 - up * 0.3, w: V3(x + 0.12, 0.01, z - 0.2) });
    r.mood = up > 0.5 ? 'fierce' : 'pant';
  } else if (set === 'crowd') {
    // de pie, solo, frente al muro bajo la lluvia, mientras todos se van
    x = HX; p = pant(mix(PS.fists, breathe(PS.fists, t, 0.8), 0.5), 0.5); y = supportDepth(p) + 0.02; plant(x, 0, z);
    r.mood = 'fierce';
  } else if (set === 'forge') {
    // aguanta los meteoros incandescentes: cada golpe lo sacude y sus grietas kintsugi brillan más
    x = FHX; z = 0;
    let hitA = 0; for (const m of METEOR_T) hitA = Math.max(hitA, pulse(t, EV.dolor + m, 0.12) * (t >= EV.dolor + m ? 1 : 0));
    p = mix(breathe(PS.brace, t, 0.6), PS.recoil, 0.8 * hitA);
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.2, 0.2);
    r.mood = hitA > 0.3 ? 'hurt' : 'fierce'; r.rot = -0.08 * hitA;
  } else if (set === 'mind') {
    // las voces lo rodean y lo aplastan; al «¡grítale!» se inclina hacia delante y ruge
    x = HX; const sc = smooth(prog(t, EV.gritale - 0.15, EV.gritale + 0.1)), down = smooth(prog(t, T.MIND, EV.mente));
    p = mix(breathe(PS.fists, t, 0.6), breathe(PS.press, t, 0.8), 0.8 * down * (1 - sc));
    p = mix(p, pant(PS.scream, 0.4), sc);
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.18, 0.2);
    r.mood = sc > 0.3 ? 'shout' : down > 0.5 ? 'hurt' : 'fierce';
  } else if (set === 'dust') {
    // se sacude los hombros: polvo encendido en oro
    x = HX; p = breathe(PS.fists, t, 0.6); y = supportDepth(p) + 0.02; plant(x, 0, z);
    const u = prog(t, EV.limpia - 0.05, EV.limpia + 0.9), side = u < 0.5 ? 'r' : 'l', ph = (u * 2) % 1;
    const sw = Math.sin(Math.PI * ph);
    if (u > 0 && u < 1) r.ikW.push({ side, amt: sw, w: V3(x + 0.06 + 0.1 * ph, y + 0.47 - 0.08 * ph, z + (side === 'r' ? -0.14 : 0.14)) });
    r.mood = 'fierce';
  } else if (set === 'run') {
    // carrera de perfil y puñetazo brutal contra el muro de acero
    if (t < RUN0 - 0.3) { x = W_RUN.F0.r.x - 0.07; p = breathe(PS.crouchRun, t, 0.6); y = supportDepth(p) + 0.02; plant(x, 0, z, -0.3, 0.25); }
    else if (t < RUN_END + 0.1) { Wp = W_RUN; const o = walkActor(r, Wp, t, PS.runF, z); x = o.x; y = o.y; p = armSwing(o.p, Wp, t, 1, 60); p.lean = 18; }
    else {
      const x1 = hipOf(W_RUN, RUN_END + 0.1).x, u = smooth(prog(t, RUN_END + 0.1, EV.golpe));
      x = lerp(x1, HIT_X, u); p = mix(armSwing(PS.runF, W_RUN, RUN_END + 0.1, 1, 60), PS.punch, u);
      if (t > EV.golpe + 0.35) p = mix(p, breathe(PS.power, t, 0.6), smooth(prog(t, EV.golpe + 0.35, EV.golpe + 0.8)));
      y = supportDepth(p) + 0.02; const lf = footAt(W_RUN, 'l', RUN_END + 0.1), rf = footAt(W_RUN, 'r', RUN_END + 0.1);
      r.legW.push({ side: 'l', amt: 1, w: V3(lerp(lf.x, x - 0.25, u), 0, z) }, { side: 'r', amt: 1, w: V3(lerp(rf.x, x + 0.3, u), 0, z) });
      const reach = smooth(prog(t, EV.golpe - 0.12, EV.golpe)) * (1 - smooth(prog(t, EV.golpe + 0.3, EV.golpe + 0.6)));
      if (reach > 0) r.ikW.push({ side: 'r', amt: reach, w: V3(WX - 0.02, y + 0.5, z + 0.05) });
    }
    r.mood = t > EV.golpe - 0.3 ? 'shout' : 'fierce';
  } else if (set === 'hero') {
    // de pie entre los escombros humeantes, aura dorada; en el golpe final levanta los puños
    x = WX + 1.1; const vic = smooth(prog(t, EV.final - 0.25, EV.final));
    p = mix(breathe(PS.power, t, 0.7), breathe(PS.victory, t, 0.6), vic);
    y = supportDepth(p) + 0.02; plant(x, 0, z, -0.18, 0.18);
    r.mood = vic > 0.5 ? 'shout' : 'proud';
  } else { x = 0; y = 1; r.alpha = 0; p = PS.stand; }
  // las grietas kintsugi: aparecen con el dolor de la forja y ya no se apagan
  if (!FLAT[set]) { const g = kin(t); r.cracks = 1.8 * g; r.spark = set === 'forge' || set === 'hero' || t > EV.gritale ? g : 0; r.gold = 0.12 * g; }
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
      if (act.cables) cables2D(Jp, ppm, act.cables, t, pl);
      if (act.phone) phone2D(Jp, ppm, t);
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

MOOD.tired = { closed: true, smile: -0.25 };
MOOD.pant = { open: 0.55, brow: 0.8, smile: -0.2 };

// ------------------------------------------------------------------ el mundo: lluvia y relámpagos, los que se rinden, la forja, las burbujas de la mente, el muro que revienta
const lightning = (t) => { let a = 0; for (const c of [0.25, 9.6, 15.4]) a = Math.max(a, (t >= c ? Math.exp(-(t - c) / 0.12) : 0) * (0.6 + 0.4 * Math.sin((t - c) * 60))); return Math.max(0, a); };
function updateWorld(t, set) {
  STORM_G.visible = !!STORM_SETS[set]; FORGE_G.visible = set === 'forge';
  if (STORM_G.visible) {
    const broke = t >= EV.golpe + 0.1, dt = t - EV.golpe - 0.1;
    // grietas al rojo en el instante del impacto, luego las placas salen volando hacia el cielo de fuego
    WALL_CRACK.material.opacity = set === 'run' && t >= EV.golpe ? (broke ? Math.max(0, 1 - dt * 3) : 1) : 0;
    for (const P of PLATES) {
      if (!P.fly) { P.m.position.copy(P.base); P.m.rotation.set(0, 0, 0); P.m.visible = true; continue; }
      if (set === 'hero') { P.m.visible = false; continue; }
      if (!broke || set !== 'run') { P.m.position.copy(P.base); P.m.rotation.set(0, 0, 0); P.m.visible = true; if (set === 'run' && t >= EV.golpe) P.m.position.x += 0.02 * Math.sin(t * 90 + P.d * 9) * (1 - P.d / 2.35); continue; }
      const tl = Math.min(dt, 1.4), yy = P.base.y + P.vy * tl - 4.9 * tl * tl;
      P.m.visible = true; P.m.position.set(P.base.x + Math.min(P.dist, P.vx * tl), Math.max(0.08, yy), P.base.z + P.vz * tl * 0.8);
      if (yy > 0.08) P.m.rotation.set(P.spin.x * tl, P.spin.y * tl, P.spin.z * tl);
    }
    DEBRIS.forEach((m) => { m.visible = set === 'hero'; });
    const fire = set === 'hero' || (set === 'run' && broke);
    FIRE_GLOW.material.opacity = fire ? 0.9 : 0; FIRE_GLOW.userData.bg.visible = fire;
    // las burbujas: orbitan alrededor del héroe y revientan con el grito
    for (const [i, B] of BUBBLES.entries()) {
      const on = set === 'mind' ? smooth(prog(t, T.MIND + 0.3 + i * 0.35, T.MIND + 0.55 + i * 0.35)) : 0, die = prog(t, EV.gritale, EV.gritale + 0.22);
      B.sp.visible = on > 0.01 && die < 1;
      if (!B.sp.visible) continue;
      const a = B.a + t * 0.35 * (B.red ? 1 : -1), rr = B.r * (1 - 0.25 * smooth(prog(t, T.MIND, EV.mente + 1)));
      B.sp.position.set(HX + Math.cos(a) * rr * 0.75, B.y + 0.06 * Math.sin(t * 2 + i), HZ + Math.sin(a) * rr);
      const s = (1 + 1.2 * die) * on; B.sp.scale.set(1.1 * s, 0.34 * s, 1); B.sp.material.opacity = 1 - die;
      B.sp.material.rotation = 0.06 * Math.sin(t * 3 + i);
    }
  }
  if (FORGE_G.visible) {
    // meteoros: bajan en diagonal desde arriba a la derecha y estallan sobre sus hombros / pecho
    METEORS.forEach((g, i) => {
      const th = EV.dolor + METEOR_T[i], u = prog(t, th - 0.45, th);
      g.visible = t >= th - 0.45 && t < th; if (!g.visible) return;
      const tgt = V3(FHX + 0.05, 1.2 + 0.18 * (i % 2), 0.05), src = V3(FHX + 3.2, 4.6, -1.2 + 0.6 * i);
      g.position.lerpVectors(src, tgt, easeIn(u)); g.lookAt(camera.position);
    });
  }
}
// ------------------------------------------------------------------ los que se rinden: siluetas grises que se dan media vuelta y caminan de perfil hacia la cama
function drawQuitters(t, fr) {
  const figs = QUIT.map((q) => {
    const r = { ikW: [], legW: [] }; let p, x, y;
    if (t < q.Wp.FE[0].t - 0.45) { x = q.x0; p = breathe(PS.hunch, t, 0.6); y = supportDepth(p) + 0.02; r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.12, 0, q.z) }, { side: 'l', amt: 1, w: V3(x - 0.12, 0, q.z) }); }
    else { const o = walkActor(r, q.Wp, t, { ...PS.walkT, lean: 14, head: 22 }, q.z); x = o.x; y = o.y; p = o.p; }
    const alpha = 1 - smooth(prog(x, BED_X + 2.5, BED_X + 1.9));
    return { hip: V3(x, y, q.z), pose: p, fs: t >= q.turn ? -1 : 1, seed: q.seed, st: ST_GRAY, alpha, s: q.s, ikW: r.ikW, legW: r.legW, face: MOOD.tired, shadow: 0.5 };
  });
  const vis = figs.filter((f) => f.alpha > 0.01);
  if (!vis.length) return [];
  const cx = vis.reduce((s, f) => s + f.hip.x, 0) / vis.length;
  return drawGroup(PL[3], figs, V3(cx, 1.0, -2.2), fr);
}
// ------------------------------------------------------------------ estilo del héroe: crema y tinta; las grietas kintsugi se encienden en oro/naranja
const ST_HERO = { color: '#f6f1ea', back: '#c8bfb4', ink: '#09090b' };
const rimC = (c, a = 1, dx = -1.6) => ({ col: c, dx, dy: -1.6, wid: 2.0, blur: 6, a });
function heroStyle(set, A, t) {
  const g = kin(t);
  const rim = set === 'forge' || set === 'hero' ? rimC('rgba(255,140,40,0.95)', 1, 1.6) : set === 'mind' ? rimC(t >= EV.gritale ? 'rgba(255,190,60,0.95)' : 'rgba(255,40,50,0.9)', 1) : rimC('rgba(110,150,255,0.95)', 1);
  return { ...ST_HERO, seed: 3, glow: g > 0.01 ? `rgba(255,140,0,${0.3 + 0.5 * g})` : 'rgba(110,150,255,0.35)', rim, face: face({ ink: ST_HERO.ink, ...(MOOD[A.mood] || {}) }) };
}
// ------------------------------------------------------------------ cielo: tormenta azul con relámpagos, forja roja, cielo de fuego dorado tras el muro
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const fire = set === 'hero' || (set === 'run' && t >= EV.golpe + 0.1), L = lightning(t);
  const stops = fire ? [[0, '#1a0604'], [0.38, '#7a1a08'], [0.47, '#ff7a14'], [0.5, '#ffe080'], [0.54, '#ff9a30'], [1, '#2a0c06']]
    : set === 'forge' ? [[0, '#0a0404'], [0.5, '#2a0c06'], [1, '#0a0402']]
    : [[0, lerpC('#04060e', '#8aa0ff', L)], [0.42, lerpC('#0c1430', '#b0c0ff', L)], [0.5, lerpC('#18224a', '#c8d4ff', L)], [1, '#020308']];
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = fire;
  if (SUN.visible) { SUN.position.set(camera.position.x + 60, 9, camera.position.z - 160); SUN.scale.set(70, 70, 1); SUN.material.color.set('#ffb040'); SUN.material.opacity = 1; SUN.lookAt(camera.position); }
  MOUNT.forEach((m) => { m.visible = false; });
  CLOUDS.forEach((m, i) => { const s = CLS[i]; m.visible = STORM_SETS[set]; m.position.set(camera.position.x - 120 + s.a * 240 + t * 2.5, 18 + s.b * 26, camera.position.z - 150 - s.c * 80); m.scale.set(50 + 60 * s.d, 18 + 18 * s.d, 1); m.material.color.set(fire ? '#ff8a40' : lerpC('#2a3460', '#c0d0ff', L)); m.material.opacity = fire ? 0.6 : 0.8; m.lookAt(camera.position); });
  starPts.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50; cortes secos; perfil o 3/4 de lado, nunca desde atrás)
const SHOTS = [
  [0, 'kneelWide'], [7.7, 'kneelClose'], [9.62, 'crowdA'], [14.06, 'crowdB'], [17.66, 'crowdC'],
  [20.87, 'forge'], [29.28, 'mind'], [33.76, 'shout'], [38.61, 'dust'], [39.75, 'run'], [40.8, 'burst'], [41.73, 'hero'],
];
function shotAt(t) { let s = SHOTS[0], i = 0; SHOTS.forEach((q, k) => { if (t >= q[0]) { s = q; i = k; } }); return { key: s[1], t0: s[0], i }; }
function camKeys(t, set, A) {
  const hx = A.hip.x, sh = shotAt(t), u = (a, b) => prog(t, a, b);
  switch (sh.key) {
    case 'kneelWide': { const e = easeOut(u(0, 1.94)); return { tx: HX + 0.35, ty: lerp(0.95, 0.85, e), tz: HZ, d: lerp(4.4, 3.4, e), yaw: 0.42, el: 0.1 }; }
    case 'kneelClose': return { tx: HX + 0.12, ty: 0.92, tz: HZ, d: lerp(1.75, 1.5, u(7.7, 8.84)), yaw: 0.95, el: -0.1 };
    case 'crowdA': return { tx: HX - 1.4, ty: 1.3, tz: -1.0, d: lerp(8.4, 7.6, u(9.62, 14.06)), yaw: 0.16, el: 0.08 };
    case 'crowdB': return { tx: BED_X + 0.5, ty: 1.3, tz: -1.6, d: lerp(6.6, 6.0, u(14.06, 17.66)), yaw: 0.3, el: 0.12 };
    case 'crowdC': return { tx: HX + 0.6, ty: 1.25, tz: HZ, d: lerp(3.8, 3.3, u(17.66, 19)), yaw: 0.5, el: 0.05 };
    case 'forge': { const e = u(20.87, 24.08); return { tx: FHX + 0.4, ty: 1.3, tz: 0, d: lerp(3.9, 3.3, e), yaw: lerp(0.62, 0.5, e), el: 0.06 }; }
    case 'mind': { const e = u(29.28, 33.76); return { tx: HX + 0.1, ty: 1.2, tz: HZ, d: lerp(4.2, 3.4, e), yaw: lerp(0.35, 0.8, e), el: 0.1 }; }
    case 'shout': { const e = easeOut(u(33.76, 37.49)); return { tx: HX + 0.15, ty: 1.25, tz: HZ, d: lerp(2.9, 3.6, smooth(u(EV.gritale, EV.gritale + 0.6))), yaw: 0.85, el: -0.1 + 0.04 * e }; }
    case 'dust': return { tx: HX + 0.1, ty: 1.3, tz: HZ, d: lerp(2.6, 2.4, u(38.61, 39.75)), yaw: 0.6, el: 0.04 };
    case 'run': return { tx: Math.min(hx + 0.55, WX - 1.0), ty: 1.25, tz: HZ, d: 4.4, yaw: 0.08, el: 0.05 };
    case 'burst': { const e = easeOut(u(40.8, 41.73)); return { tx: WX - 0.4, ty: 1.4, tz: HZ, d: lerp(6.2, 7.0, e), yaw: 1.2, el: 0.04 }; }
    case 'hero': { const e = easeInOut(u(41.73, 46.2)); return { tx: WX + 1.15, ty: lerp(1.35, 1.6, e), tz: HZ, d: lerp(3.6, 4.6, e), yaw: lerp(0.62, 0.5, e), el: lerp(-0.14, -0.08, e) }; }
  }
  return { tx: 0, ty: 1, tz: 0, d: 5, yaw: 0, el: 0 };
}
function shakeAmt(t) {
  let m = 0; if (EV.dolor) for (const k of METEOR_T) m += 0.035 * pulse(t, EV.dolor + k, 0.14);
  return m + 0.07 * pulse(t, EV.golpe, 0.25) + 0.05 * pulse(t, EV.gritale, 0.3) + 0.045 * pulse(t, EV.final, 0.2) + 0.03 * pulse(t, T.HERO, 0.15);
}
function applyCam(t, set, A) {
  camera = CAMS.F; VIEW.x0 = 0; VIEW.w = W;
  const c = camKeys(t, set, A);
  const tgt = V3(c.tx + 0.01 * Math.sin(t * 0.9), c.ty + 0.008 * Math.sin(t * 1.1), c.tz);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  if (set !== 'hero' && shotAt(t).key !== 'burst' && STORM_SETS[set] && camera.position.x > WX - 0.4) camera.position.x = WX - 0.4;   // la cámara nunca queda detrás del muro
  const sh = shakeAmt(t);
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
  heroL.position.copy(A.hip).add(V3(0.5, 0.7, 0.8));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  const g = kin(t), L = lightning(t);
  stormKey.intensity = 0; towerL.intensity = 0; mindR.intensity = 0; mindB.intensity = 0; wallHot.intensity = 0; forgeKey.intensity = 0; impactL.intensity = 0;
  if (STORM_SETS[set]) {
    const fire = set === 'hero' || (set === 'run' && t >= EV.golpe + 0.1);
    hemi.intensity = 0.55 + 2.5 * L; hemi.color.set('#5a70c0'); hemi.groundColor.set('#05060c');
    stormKey.intensity = 0.9 + 4 * L; towerL.intensity = 40;
    keyL.intensity = 0.4; keyL.color.set('#a8b8ff'); keyL.position.set(A.hip.x + 3, 5, 6);
    heroL.color.set(g > 0.05 ? '#ff8a30' : '#8aa0ff'); heroL.intensity = 1.0 + 2.2 * g;
    BED_LAMP.intensity = set === 'crowd' ? 9 : 4;
    if (set === 'mind') { const sc = t >= EV.gritale; mindR.intensity = sc ? 4 : 10; mindB.intensity = sc ? 3 : 9; if (sc) { heroL.color.set('#ffb040'); heroL.intensity = 3 + 8 * pulse(t, EV.gritale, 0.4); } }
    if (set === 'run') wallHot.intensity = t >= EV.golpe ? 30 * pulse(t, EV.golpe, 0.5) + (fire ? 6 : 0) : 0;
    if (fire) { hemi.color.set('#ff9a50'); hemi.groundColor.set('#2a0a04'); hemi.intensity = 0.9; stormKey.color.set('#ffb070'); stormKey.position.set(WX + 12, 6, -4); stormKey.intensity = 2.4; towerL.intensity = 8; heroL.color.set('#ffb040'); heroL.intensity = 2.5 + 3 * pulse(t, EV.final, 0.4); F('#401408', 0.018); renderer.toneMappingExposure = 1.2; }
    else { stormKey.color.set('#7a9aff'); stormKey.position.set(SX - 6, 9, 6); F('#0a1020', 0.03); renderer.toneMappingExposure = 1.3; }
  } else if (set === 'forge') {
    let hA = 0; for (const k of METEOR_T) hA = Math.max(hA, pulse(t, EV.dolor + k, 0.18) * (t >= EV.dolor + k ? 1 : 0));
    hemi.intensity = 0.4; hemi.color.set('#ff8050'); hemi.groundColor.set('#200804');
    forgeKey.intensity = 1.2; keyL.intensity = 0.4; keyL.color.set('#ffc090'); keyL.position.set(A.hip.x + 2, 4, 6);
    forgeL.intensity = 30 + 6 * Math.sin(t * 7);
    impactL.intensity = 40 * hA; impactL.position.set(FHX + 0.3, 1.4, 0.4);
    heroL.color.set('#ff9a40'); heroL.intensity = 1.5 + 2.5 * g;
    F('#200a04', 0.035); renderer.toneMappingExposure = 1.25;
  }
}
// ------------------------------------------------------------------ partículas: lluvia, brasas de la forja, chispas de impacto, onda dorada, polvo de oro, aura
function particles(t, set, A, J) {
  const cx = camera.position.x, cz = camera.position.z;
  const fire = set === 'hero' || (set === 'run' && t >= EV.golpe + 0.1);
  // lluvia inclinada (sobre la pista, hasta que revienta el muro)
  const P = rainGeo.attributes.position.array, rainOn = STORM_SETS[set] && !fire;
  for (let i = 0; i < RAIN_N; i++) {
    const s = RNS[i];
    if (!rainOn) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; continue; }
    const tc = camera.position.clone().add(camera.getWorldDirection(V3(0, 0, 0)).multiplyScalar(4));
    const sp = 8 + 3 * s.d, ph = ((t * sp / 9 + s.a) % 1), x = tc.x - 6 + s.b * 12 - ph * 1.4, y = 8 - ph * 8.4, z = tc.z - 6 + s.c * 10;
    P[i * 6] = x; P[i * 6 + 1] = y; P[i * 6 + 2] = z; P[i * 6 + 3] = x - 0.07; P[i * 6 + 4] = y - 0.34 - 0.15 * s.e; P[i * 6 + 5] = z;
  }
  rainGeo.attributes.position.needsUpdate = true; RAINL.visible = rainOn; RAINL.material.opacity = 0.45 + 0.4 * lightning(t);
  for (let i = 0; i < MIST_N; i++) mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  mistPts.done();
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'forge') { const ph = (t * (0.15 + 0.2 * s.e) + s.a) % 1; o = [FHX - 4 + s.b * 8 + 0.2 * Math.sin(t + s.d * 6), ph * 5, -4 + s.c * 5, [1, 0.45 + 0.3 * s.d, 0.1], 0.9 * Math.sin(Math.PI * ph), 0.01 + 0.015 * s.e]; }
    else if (fire) { const ph = (t * (0.1 + 0.15 * s.e) + s.a) % 1; o = [WX - 1 + s.b * 6, 0.1 + ph * 4, HZ - 3 + s.c * 5, [1, 0.55 + 0.3 * s.d, 0.15], 0.8 * Math.sin(Math.PI * ph), 0.012 + 0.016 * s.e]; }
    else if (STORM_SETS[set]) { o = [cx - 4 + s.a * 8, 0.02 + 0.03 * s.b, cz - 6 + s.c * 6, [0.6, 0.7, 1], 0.35 * Math.max(0, Math.sin(t * 9 + s.d * 40)), 0.01 + 0.012 * s.e]; }   // salpicaduras
    if (!o) dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else dustPts.set(i, ...o);
  }
  dustPts.done();
  const chest = J && A.alpha > 0 ? J.world([(J.neck[0] + J.hip[0]) * 0.5, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  const bursts = [];
  if (set === 'forge') for (const k of METEOR_T) if (t >= EV.dolor + k && t < EV.dolor + k + 1) bursts.push([EV.dolor + k, V3(FHX + 0.08, 1.25, 0.1), 1.2]);
  if (set === 'mind' && t >= EV.gritale) { bursts.push([EV.gritale, chest.clone(), 2.0]); for (const B of BUBBLES) bursts.push([EV.gritale + 0.05, B.sp.position.clone(), 0.8]); }
  if (set === 'dust' && t >= EV.limpia) bursts.push([EV.limpia, A.hip.clone().add(V3(0.05, 0.5, -0.12)), 0.7], [EV.limpia + 0.45, A.hip.clone().add(V3(0.05, 0.5, 0.12)), 0.7]);
  if (set === 'run' && t >= EV.golpe) bursts.push([EV.golpe, V3(WX - 0.05, A.hip.y + 0.5, HZ), 2.2]);
  if (set === 'hero' && t >= EV.final) bursts.push([EV.final, chest.clone(), 1.6]);
  const g = kin(t);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 240 && bursts.length) {
      const b = bursts[i % bursts.length], dt = t - b[0], sp = (1.2 + 2.6 * s.a) * b[2], th = s.b * Math.PI * 2, el = -0.3 + s.c * 1.5;
      const x = b[1].x + Math.cos(el) * Math.cos(th) * sp * dt, y = b[1].y + Math.sin(el) * sp * dt - 4.9 * dt * dt, zz = b[1].z + Math.sin(th) * Math.cos(el) * sp * dt * 0.6;
      if (dt >= 0 && y > 0.01 && dt < 0.4 + 0.6 * s.d) o = [x, y, zz, i % 3 === 0 ? [1, 0.12, 0.12] : [1, 0.5 + 0.35 * s.e, 0.08], 1.3 * (1 - dt / (0.4 + 0.6 * s.d)), 0.012 + 0.018 * s.e];
    } else if (i >= 240 && i < 360 && g > 0.02 && A.alpha > 0 && !FLAT[set]) {
      const ph = (t * (0.6 + 0.6 * s.e) + s.a) % 1, a2 = s.b * Math.PI * 2;
      o = [chest.x + Math.cos(a2) * (0.1 + 0.45 * ph), chest.y - 0.35 + s.c * 0.8 + ph * 0.7, chest.z + 0.1 + Math.sin(a2) * 0.15, [1, 0.55 + 0.3 * s.d, 0.05], g * 0.9 * Math.sin(Math.PI * ph), 0.006 + 0.008 * s.d];
    }
    if (!o) goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else goldPts.set(i, ...o);
  }
  goldPts.done();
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
// ------------------------------------------------------------------ insignias [ ... ] inclinadas ±2° con microvibración
function badge(txt, x, y, rot, crossed, t0, t, fr, sc = 1) {
  const a = prog(t, t0, t0 + 0.05); if (a <= 0) return null;
  const pop = 1 + 0.4 * (1 - easeOut(prog(t, t0, t0 + 0.12)));
  ctx.save(); ctx.translate(x + jit(fr, 3, 2.5), y + jit(fr, 4, 2.5)); ctx.rotate(rot + jit(fr, 5, 0.006)); ctx.scale(pop * sc, pop * sc); ctx.globalAlpha = a;
  ctx.font = `900 58px ${SANS}`; ctx.letterSpacing = '3px'; const w = ctx.measureText(txt).width + 60, h = 96;
  if (crossed) { ctx.strokeStyle = PK.mag; ctx.lineWidth = 9; ctx.strokeRect(-w / 2, -h / 2, w, h); ctx.fillStyle = PK.mag; }
  else { ctx.fillStyle = PK.coal; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = PK.cream; ctx.lineWidth = 4; ctx.strokeRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18); ctx.fillStyle = PK.cream; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 4);
  if (false && crossed) { const u = easeOut(prog(t, t0 + 0.15, t0 + 0.35)); ctx.strokeStyle = PK.red; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-w / 2 - 10, 18); ctx.lineTo(-w / 2 - 10 + (w + 20) * u, -14); ctx.stroke(); }
  ctx.restore();
  return [x - w / 2 * sc, y - h / 2 * sc, x + w / 2 * sc, y + h / 2 * sc];
}
// ------------------------------------------------------------------ los pósters a pantalla completa (E03)
function bolt(x0, y0, x1, y1, seed, w, c) {
  const r = mulberry32(seed); ctx.beginPath(); ctx.moveTo(x0, y0); const n = 7;
  for (let i = 1; i < n; i++) { const u = i / n; ctx.lineTo(lerp(x0, x1, u) + (r() - 0.5) * 70, lerp(y0, y1, u) + (r() - 0.5) * 30); } ctx.lineTo(x1, y1);
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.shadowColor = c; ctx.shadowBlur = 30; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = '#fff6d0'; ctx.lineWidth = w * 0.35; ctx.stroke(); ctx.restore();
}
function rainLines(t, a = 0.35, c = '160,180,255') {
  ctx.save(); ctx.strokeStyle = `rgba(${c},${a})`; ctx.lineWidth = 2.5; for (let k = 0; k < 90; k++) { const r = mulberry32(k), ph = (t * (1.4 + r()) + r()) % 1, x = r() * (W + 200) - ph * 120, y = ph * (H + 200) - 100; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 18, y + 70); ctx.stroke(); } ctx.restore();
}
const ST_INK = { color: PK.cream, back: '#d8cfc4', ink: PK.coal, seed: 9 };
function poster(t, set, fr) {
  ctx.save();
  const t0 = T[{ bien: 'BIEN', legs: 'LEGS', headf: 'HEADF', hands: 'HANDS', perf: 'PERF', eyes: 'EYES', duela: 'DUELA', facil: 'FACIL', comodo: 'COMODO', lev: 'LEV' }[set]];
  const shk = (set === 'perf' ? 26 : set === 'duela' ? 22 : set === 'bien' || set === 'lev' ? 14 : 4) * Math.exp(-(t - t0) * 3) + (set === 'legs' ? 5 : 0);
  ctx.translate(jit(fr, 1, shk), jit(fr, 2, shk));
  if (set === 'bien' || set === 'perf' || set === 'lev') {
    // flash crema ¡BIEN!, rojo sangre ¡PERFECTO!, crema/rojo ¡LEVÁNTATE!: nuestro stickman en tinta, feroz
    const bg = set === 'perf' ? PK.mag : PK.cream;
    ctx.fillStyle = bg; ctx.fillRect(-40, -40, W + 80, H + 80);
    if (set === 'lev') { ctx.fillStyle = PK.mag; ctx.beginPath(); ctx.moveTo(-40, 1250); ctx.lineTo(W + 40, 1050); ctx.lineTo(W + 40, H + 40); ctx.lineTo(-40, H + 40); ctx.fill(); }
    halftone(set === 'perf' ? W : 0, H, 620, set === 'perf' ? '9,9,11' : '229,28,35', 0.13);
    const st = set === 'perf' ? { color: PK.cream, back: '#e8d8cc', ink: PK.coal, seed: 9 } : ST_INK;
    let p, hip, J;
    if (set === 'bien') { p = { ...PS.kneelUp, head: -26 }; const yy = supportDepth(p) / MPU; hip = [470, 1560 - yy * 2.6]; }
    else if (set === 'perf') { p = breathe(PS.fists, t, 1); hip = [520, 1560 - supportDepth(p) / MPU * 2.6]; }
    else { const u = easeOut(prog(t, EV.levantate - 0.05, EV.levantate + 0.25)); p = mix(PS.kneelUp, PS.power, u); hip = [520, 1560 - supportDepth(p) / MPU * 2.6]; }
    J = figure2D(hip, 2.6, p, 1, st, set === 'bien' ? 'fierce' : 'shout', fr);
    ctx.fillStyle = PK.coal; ctx.fillRect(0, 1560, W, 12);
    if (set === 'lev') { for (let k = 0; k < 10; k++) { const a = -Math.PI * (0.1 + 0.08 * k), R = 360 + 40 * Math.sin(t * 20 + k); ctx.strokeStyle = PK.coal; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(J.neck[0] + Math.cos(a) * 260, J.neck[1] + Math.sin(a) * 260); ctx.lineTo(J.neck[0] + Math.cos(a) * R, J.neck[1] + Math.sin(a) * R); ctx.stroke(); } }
    if (set === 'perf') shockRings(J.neck[0], J.neck[1], t, T.PERF, 'rgba(246,241,234,0.8)', 4, 1, 6.3);
    stickHead(J); RESERVED.push([hip[0] - 300, J.head[1] - 140, hip[0] + 300, 1580]);
  } else if (set === 'legs') {
    // plano detalle: las piernas temblando, rayos naranjas por los muslos
    ctx.fillStyle = '#05060c'; ctx.fillRect(-40, -40, W + 80, H + 80); rainLines(t, 0.25);
    const tr = 7 * Math.sin(t * 70);
    for (const [x, s] of [[360, -1], [720, 1]]) {
      ctx.save(); ctx.translate(x + tr * s, 0); ctx.lineCap = 'round';
      ctx.strokeStyle = PK.coal; ctx.lineWidth = 250; ctx.beginPath(); ctx.moveTo(0, 300); ctx.lineTo(s * 30, 1050); ctx.lineTo(-s * 10, 1750); ctx.stroke();
      ctx.strokeStyle = PK.cream; ctx.lineWidth = 210; ctx.stroke(); ctx.restore();
      const fl = Math.floor(t * 12) % 3;
      bolt(x - 40 * s, 420 + fl * 40, x + 30 * s, 1000 + fl * 60, fr * 3 + x, 12, PK.fire);
      bolt(x + 20 * s, 1100, x - 30 * s, 1600, fr * 5 + x, 9, PK.gold);
    }
    ctx.fillStyle = '#1a2238'; ctx.fillRect(0, 1760, W, 200);
    for (let k = 0; k < 8; k++) { const r = mulberry32(k + fr), x = 200 + r() * 700; ctx.strokeStyle = 'rgba(160,190,255,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, 1780, 30 + r() * 40, 8, 0, 0, 7); ctx.stroke(); }
    RESERVED.push([200, 300, 880, 1760]);
  } else if (set === 'headf') {
    // plano detalle: la sien palpita en rojo
    ctx.fillStyle = '#07070b'; ctx.fillRect(-40, -40, W + 80, H + 80); rainLines(t, 0.2);
    const cx = 520, cy = 1080, R = 470, beat = Math.max(Math.exp(-((t * 1.6) % 1) * 6), Math.exp(-(((t * 1.6) % 1) - 0.25 + 1) % 1 * 8) * 0.6);
    ctx.fillStyle = PK.cream; ctx.strokeStyle = PK.coal; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.stroke();
    // ojo cerrado apretado y ceja
    ctx.lineCap = 'round'; ctx.lineWidth = 20; ctx.beginPath(); ctx.moveTo(cx + 130, cy + 40); ctx.quadraticCurveTo(cx + 230, cy + 10, cx + 320, cy + 50); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 110, cy - 70); ctx.lineTo(cx + 330, cy - 20); ctx.stroke();
    // gotas de sudor/lluvia
    for (let k = 0; k < 4; k++) { const ph = (t * 0.6 + k * 0.25) % 1, x = cx - 60 + k * 70, y = cy - 300 + ph * 520; ctx.fillStyle = 'rgba(120,160,255,0.85)'; ctx.beginPath(); ctx.moveTo(x, y - 26); ctx.quadraticCurveTo(x + 18, y + 6, x, y + 14); ctx.quadraticCurveTo(x - 18, y + 6, x, y - 26); ctx.fill(); }
    // la vena de la sien
    const vx = cx - 120, vy = cy - 150;
    ctx.save(); ctx.shadowColor = PK.mag; ctx.shadowBlur = 40 * beat; ctx.strokeStyle = lerpC('#8a2020', '#ff2a30', beat); ctx.lineWidth = 16 + 14 * beat;
    ctx.beginPath(); ctx.moveTo(vx - 80, vy - 160); ctx.bezierCurveTo(vx - 10, vy - 80, vx - 90, vy + 10, vx - 20, vy + 120); ctx.moveTo(vx - 50, vy - 30); ctx.lineTo(vx + 40, vy - 70); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.strokeStyle = `rgba(229,28,35,${0.8 * beat})`; ctx.lineWidth = 10; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(vx - 40, vy - 20, 120 + k * 70 + 60 * (1 - beat), -2.4, 0.4); ctx.stroke(); } ctx.restore();
    halo(vx - 40, vy - 20, 400, '229,28,35', 0.35 * beat);
    HEADS.push([cx - R - 20, cy - R - 20, cx + R + 20, cy + R + 20]);
  } else if (set === 'hands') {
    // plano detalle: las manos clavadas en el asfalto mojado
    ctx.fillStyle = '#0c1020'; ctx.fillRect(-40, -40, W + 80, H + 80);
    const gy = 1250; ctx.fillStyle = '#161a26'; ctx.fillRect(0, gy, W, H - gy);
    for (let k = 0; k < 40; k++) { const r = mulberry32(k); ctx.fillStyle = `rgba(120,140,200,${0.08 + r() * 0.1})`; ctx.fillRect(r() * W, gy + r() * 700, 3 + r() * 6, 2); }
    rainLines(t, 0.4);
    for (const [hx, s] of [[330, -1], [760, 1]]) {
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = PK.coal; ctx.lineWidth = 190; ctx.beginPath(); ctx.moveTo(hx - s * 120, 200); ctx.lineTo(hx, gy - 120); ctx.stroke(); ctx.strokeStyle = PK.cream; ctx.lineWidth = 150; ctx.stroke();
      const cl = 0.5 + 0.5 * Math.sin(t * 9 + s);
      for (let k = 0; k < 4; k++) { const fx = hx - 120 + k * 80; ctx.strokeStyle = PK.coal; ctx.lineWidth = 74; ctx.beginPath(); ctx.moveTo(hx + (k - 1.5) * 34, gy - 120); ctx.lineTo(fx, gy - 10 - 20 * cl); ctx.lineTo(fx + 10 * s, gy + 6); ctx.stroke(); ctx.strokeStyle = PK.cream; ctx.lineWidth = 46; ctx.stroke(); }
      ctx.restore();
      for (let k = 0; k < 6; k++) { const r = mulberry32(k * 7 + fr), x = hx - 150 + r() * 300; ctx.strokeStyle = 'rgba(160,190,255,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, gy + 20 + r() * 30, 20 + r() * 50, 6 + r() * 6, 0, 0, 7); ctx.stroke(); }
    }
    RESERVED.push([150, 200, 930, gy + 60]);
  } else if (set === 'eyes') {
    // silencio: plano detalle de sus ojos ardiendo en naranja forja
    ctx.fillStyle = PK.coal; ctx.fillRect(-40, -40, W + 80, H + 80);
    const ig = smooth(prog(t, T.EYES + 0.05, T.EYES + 0.4)), cy = 1050;
    for (const cx of [300, 790]) {
      const w = 210, h = 105; ctx.save(); ctx.fillStyle = PK.cream; ctx.beginPath(); ctx.moveTo(cx - w, cy); ctx.quadraticCurveTo(cx, cy - h * 1.6, cx + w, cy); ctx.quadraticCurveTo(cx, cy + h * 1.3, cx - w, cy); ctx.fill(); ctx.clip();
      const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 110); g.addColorStop(0, '#fff4c0'); g.addColorStop(0.35, lerpC('#2a2a2a', PK.gold, ig)); g.addColorStop(0.7, lerpC('#111', PK.fire, ig)); g.addColorStop(1, lerpC('#111', '#7a1a04', ig));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 100, 0, 7); ctx.fill(); ctx.fillStyle = PK.coal; ctx.beginPath(); ctx.arc(cx, cy, 34, 0, 7); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = PK.cream; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - 200, cy - 190); ctx.lineTo(cx + 170, cy - 140 + (cx > 540 ? -0 : 0)); ctx.stroke();
      halo(cx, cy, 330, '255,107,0', 0.55 * ig);
      for (let k = 0; k < 8; k++) { const r = mulberry32(k + cx), ph = (t * (0.8 + r()) + r()) % 1; ctx.fillStyle = k % 2 ? PK.fire : PK.gold; ctx.globalAlpha = (1 - ph) * ig; ctx.beginPath(); ctx.arc(cx - 90 + r() * 180, cy - 60 - ph * 260, 4 + 4 * r(), 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
    }
    HEADS.push([60, cy - 260, W - 60, cy + 180]);
  } else if (set === 'duela') {
    // ¡QUE DUELA!: diagonal naranja forja / negro, el yunque y las chispas por toda la pantalla
    ctx.fillStyle = PK.coal; ctx.fillRect(-40, -40, W + 80, H + 80);
    ctx.fillStyle = PK.fire; ctx.beginPath(); ctx.moveTo(-40, -40); ctx.lineTo(W + 40, -40); ctx.lineTo(W + 40, 760); ctx.lineTo(-40, 1180); ctx.fill();
    halftone(W, 0, 600, '9,9,11', 0.14);
    const ax = 540, ay = 1500;
    ctx.fillStyle = '#1a1a1e'; ctx.strokeStyle = PK.fire; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(ax - 330, ay - 160); ctx.lineTo(ax + 250, ay - 160); ctx.quadraticCurveTo(ax + 420, ay - 150, ax + 430, ay - 100); ctx.lineTo(ax + 160, ay - 60); ctx.lineTo(ax + 110, ay + 40); ctx.lineTo(ax + 200, ay + 120); ctx.lineTo(ax - 200, ay + 120); ctx.lineTo(ax - 110, ay + 40); ctx.lineTo(ax - 160, ay - 60); ctx.lineTo(ax - 330, ay - 110); ctx.closePath(); ctx.fill(); ctx.stroke();
    halo(ax, ay - 170, 420, '255,160,40', 0.7 * pulse(t, EV.drop, 0.4) + 0.2);
    for (let k = 0; k < 70; k++) { const r = mulberry32(k * 3), dt = t - EV.drop, sp = 600 + r() * 1600, a = -Math.PI * (0.05 + 0.9 * r()), x = ax + Math.cos(a) * sp * dt, y = ay - 170 + Math.sin(a) * sp * dt + 900 * dt * dt; if (dt < 0 || dt > 1.4) continue; ctx.strokeStyle = r() < 0.5 ? PK.gold : '#fff0b0'; ctx.lineWidth = 4 + 4 * r(); ctx.globalAlpha = 1 - dt / 1.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(a) * 40, y - Math.sin(a) * 40); ctx.stroke(); } ctx.globalAlpha = 1;
    RESERVED.push([ax - 440, ay - 260, ax + 440, ay + 140]);
  } else if (set === 'facil' || set === 'comodo') {
    // tarjeta crema FÁCIL = CUALQUIERA tachada en rojo / tarjeta negra CÓMODO = 0 VALOR partida en dos
    const crm = set === 'facil';
    ctx.fillStyle = crm ? PK.cream : '#121216'; ctx.fillRect(-40, -40, W + 80, H + 80); halftone(crm ? 0 : W, H, 560, crm ? '229,28,35' : '246,241,234', 0.08);
    const cx = 540, cy = 1180, w = 760, h = 420, inT = easeOut(prog(t, (crm ? T.FACIL : T.COMODO) + 0.05, (crm ? T.FACIL : T.COMODO) + 0.3));
    const brk = crm ? 0 : easeOut(prog(t, EV.nada, EV.nada + 0.35));
    const half = (s) => {
      ctx.save(); ctx.translate(cx + s * 140 * brk, cy + 60 * brk * (s > 0 ? 1 : -0.4)); ctx.rotate(-0.04 + s * 0.12 * brk); ctx.scale(inT, inT);
      ctx.beginPath(); if (s < 0) { ctx.moveTo(-w / 2 - 10, -h / 2 - 10); ctx.lineTo(20, -h / 2 - 10); ctx.lineTo(-30, 0); ctx.lineTo(30, h / 2 + 10); ctx.lineTo(-w / 2 - 10, h / 2 + 10); } else { ctx.moveTo(w / 2 + 10, -h / 2 - 10); ctx.lineTo(20, -h / 2 - 10); ctx.lineTo(-30, 0); ctx.lineTo(30, h / 2 + 10); ctx.lineTo(w / 2 + 10, h / 2 + 10); } ctx.closePath(); if (!crm) ctx.clip();
      ctx.fillStyle = crm ? '#fffdf8' : PK.coal; ctx.strokeStyle = crm ? PK.coal : PK.cream; ctx.lineWidth = 10; rrect(ctx, -w / 2, -h / 2, w, h, 26); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = crm ? PK.coal : PK.cream;
      ctx.font = `900 120px ${SANS}`; ctx.fillText(crm ? 'FÁCIL' : 'CÓMODO', 0, -90);
      ctx.font = `900 70px ${SANS}`; ctx.fillStyle = crm ? PK.coal : PK.mag; ctx.fillText(crm ? '= CUALQUIERA' : '= 0 VALOR', 0, 70);
      ctx.restore();
    };
    if (crm) half(1); else { half(-1); half(1); if (brk > 0 && brk < 1) halo(cx, cy, 500, '229,28,35', 0.6 * (1 - brk)); }
    if (crm) { const u = easeOut(prog(t, EV.cualquiera + 0.1, EV.cualquiera + 0.35)); if (u > 0) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.06); ctx.strokeStyle = PK.mag; ctx.lineCap = 'round'; ctx.lineWidth = 34; ctx.beginPath(); ctx.moveTo(-w / 2 - 20, 30); ctx.lineTo(-w / 2 - 20 + (w + 40) * u, -20); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-w / 2 - 20, -90); ctx.lineTo(-w / 2 - 20 + (w + 40) * u, -150); ctx.stroke(); ctx.restore(); } }
    RESERVED.push([cx - w / 2 - 160, cy - h / 2 - 90, cx + w / 2 + 160, cy + h / 2 + 120]);
  }
  ctx.restore();
  grain(set === 'eyes' || set === 'legs' || set === 'headf' || set === 'hands' || set === 'comodo' ? 0.5 : 1);
}
// ------------------------------------------------------------------ medidor de fatiga: [ RESISTENCIA: 1% ] rojo parpadeando -> OVERDRIVE dorado
function meter(t, set, x, y) {
  let v, label, c;
  if (set === 'forge') { v = 0.01 + 0.6 * smooth(prog(t, EV.dolor, EV.forjando + 0.6)); label = `RESISTENCIA: ${Math.round(v * 100)}%`; c = lerpC(PK.mag, PK.fire, v * 1.6); }
  else if (t >= EV.gritale) { v = 1; label = 'OVERDRIVE'; c = PK.gold; }
  else { v = 0.01; label = 'RESISTENCIA: 1%'; c = PK.mag; }
  const blink = v < 0.05 ? (Math.floor(t * 5) % 2 ? 1 : 0.35) : 1, w = 520, h = 40;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.02);
  ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillRect(-w / 2 - 14, -66, w + 28, 128);
  ctx.font = `900 40px ${SANS}`; ctx.letterSpacing = '2px'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = c; ctx.globalAlpha = blink; ctx.fillText(`[ ${label} ]`, -w / 2, -32);
  ctx.globalAlpha = 1; ctx.strokeStyle = PK.cream; ctx.lineWidth = 4; ctx.strokeRect(-w / 2, 4, w, h);
  ctx.fillStyle = c; ctx.globalAlpha = blink; ctx.shadowColor = c; ctx.shadowBlur = 20; ctx.fillRect(-w / 2 + 6, 10, Math.max(8, (w - 12) * v), h - 12);
  ctx.restore();
  return [x - w / 2 - 14, y - 66, x + w / 2 + 14, y + 62];
}
// el sello crema «una excusa bonita» que cae sobre la escena de los que se rinden
function excuseStamp(t, fr) {
  const t0 = EV.excusa - 0.2; if (t < t0 || t > T.EYES) return null;
  const pop = 1 + 0.5 * (1 - easeOut(prog(t, t0, t0 + 0.12))), x = 540, y = [760, 1300, 500, 1000].find((yy) => !HEADS.some((h) => hit(h, [x - 400, yy - 110, x + 400, yy + 110]))) ?? 1300;
  ctx.save(); ctx.translate(x + jit(fr, 9, 2), y + jit(fr, 10, 2)); ctx.rotate(-0.05); ctx.scale(pop, pop);
  ctx.fillStyle = PK.cream; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30; ctx.fillRect(-380, -95, 760, 190); ctx.shadowBlur = 0;
  ctx.strokeStyle = PK.mag; ctx.lineWidth = 8; ctx.strokeRect(-362, -78, 724, 156);
  ctx.fillStyle = PK.coal; ctx.font = `italic 700 84px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('«una excusa bonita»', 0, 6);
  ctx.restore();
  return [x - 400, y - 110, x + 400, y + 110];
}
// ------------------------------------------------------------------ subtítulos póster: 2-4 palabras que golpean; rojo/amarillo en las claves; serif entre comillas para las excusas
const BG_OF = { bien: 'cream', legs: 'black', headf: 'black', hands: 'black', perf: 'mag', eyes: 'black', duela: 'fire', facil: 'cream', comodo: 'black', lev: 'cream' };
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
  if (bg === 'cream') return { base: PK.coal, mag: PK.mag, cyan: PK.cyan, fire: PK.fire, shadow: null };
  if (bg === 'fire') return { base: PK.cream, mag: PK.coal, cyan: PK.coal, fire: PK.coal, shadow: 'rgba(7,8,13,0.3)' };
  return { base: PK.cream, mag: '#ff2a32', cyan: '#7a9aff', fire: PK.fire, shadow: 'rgba(7,8,13,0.9)' };
}
let LAST_SUB = null;
function layoutSub(b) {
  const P = parseSub(b.text), maxW = W - SAFE.left - SAFE.right - 40;
  const one = !P.serif && P.words.length === 1, size = P.serif ? 96 : one ? (/LEVÁNTATE|PERFECTO|TRANQUILOS/.test(b.text) ? 160 : 190) : 118;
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
  if (set === 'crowd' && b.text.startsWith('~')) return null;           // la excusa va en el sello crema
  const L = layoutSub(b), bg = BG_OF[set] || 'dark', C = subColors(bg);
  const sh = shotAt(t).i, prefs = FLAT[set] ? ['top', 'upper', 'bottom'] : set === 'hero' ? ['bottom', 'low'] : sh % 2 ? ['bottom', 'top', 'low', 'upper'] : ['top', 'bottom', 'upper', 'low'];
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
// ------------------------------------------------------------------ el cierre: QUE DUELA TODO / MENOS RENDIRTE
function finalTitle(t, fr) {
  const t0 = SUBS[SUBS.length - 1].t1; if (t < t0) return;
  const pop = (q) => 1 + 0.4 * (1 - easeOut(prog(t, q, q + 0.12)));
  ctx.save(); ctx.translate(TEXT_X, 330); ctx.scale(pop(t0), pop(t0)); ctx.rotate(-0.02);
  ctx.font = `900 150px ${SANS}`; ctx.letterSpacing = '-4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s = Math.min(1, 830 / ctx.measureText('QUE DUELA TODO').width); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(9,9,11,0.85)'; ctx.fillText('QUE DUELA TODO', 8, 8); ctx.fillStyle = '#ffffff'; ctx.fillText('QUE DUELA TODO', 0, 0);
  ctx.restore();
  const t1 = t0 + 0.3; if (t < t1) return;
  ctx.save(); ctx.translate(TEXT_X, 500); ctx.scale(pop(t1), pop(t1)); ctx.rotate(0.015);
  ctx.fillStyle = PK.mag; ctx.fillRect(-415, -72, 830, 144);
  ctx.font = `900 100px ${SANS}`; ctx.letterSpacing = '-1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s2 = Math.min(1, 790 / ctx.measureText('MENOS RENDIRTE').width); ctx.scale(s2, s2);
  ctx.fillStyle = PK.gold; ctx.shadowColor = 'rgba(255,195,0,0.6)'; ctx.shadowBlur = 20; ctx.fillText('MENOS RENDIRTE', 0, 6);
  ctx.restore();
}
// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { storm: '#e4ecff', kneel: '#e4ecff', crowd: '#e8eeff', forge: '#fff0e4', mind: '#fff0f4', dust: '#f4f0ff', run: '#f4f0ff', hero: '#fff0e0' };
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
    const QJ = set === 'crowd' ? drawQuitters(tq, fr) : [];
    particles(t, set, A, J);
    renderer.setViewport(0, 0, W, H);
    renderer.render(scene, camera);
    ctx.drawImage(glCanvas, 0, 0);
    if (J) headRect(J);
    const hl = [];
    if (J) { const ch = S(J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2])); const g = kin(t); hl.push([ch[0], ch[1], 160 + 220 * g, '255,120,0', 0.05 + 0.3 * g]); }
    if (set === 'crowd') { const p = S(V3(BED_X + 0.6, 2.2, BED_Z + 1.4)); if (p[2] < 1) hl.push([p[0], p[1], 500, '255,190,110', 0.35]); }
    if (set === 'forge') { for (const k of METEOR_T) { const p = S(V3(FHX + 0.1, 1.25, 0.1)); hl.push([p[0], p[1], 650, '255,170,60', 0.9 * pulse(t, EV.dolor + k, 0.2) * (t >= EV.dolor + k ? 1 : 0)]); } }
    if (set === 'mind' && J) { const ch = S(J.world(J.neck)); hl.push([ch[0], ch[1], 900, '255,190,60', 0.9 * pulse(t, EV.gritale, 0.35) * (t >= EV.gritale ? 1 : 0)]); }
    if (set === 'run' && t >= EV.golpe) { const p = S(V3(WX, A.hip.y + 0.5, HZ)); hl.push([p[0], p[1], 900, '255,107,0', 0.4 + 0.7 * pulse(t, EV.golpe, 0.3)], [p[0], p[1], 500, '229,28,35', 0.6 * pulse(t, EV.golpe, 0.2)]); }
    if (set === 'hero' && J) { const ch = S(J.world(J.neck)); hl.push([ch[0], ch[1] + 120, 700, '255,170,40', 0.3 + 0.5 * pulse(t, EV.final, 0.5)]); }
    for (const h of hl) halo(...h);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set] || '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    vignette(set === 'hero' ? 0.4 : 0.6);
    grain(0.35);
  }
  // destellos: el relámpago y el muro que revienta
  const gf = Math.round(EV.golpe * FPS);
  if (frame >= gf && frame < gf + 3) { ctx.fillStyle = `rgba(255,200,120,${[0.85, 0.6, 0.3][frame - gf]})`; ctx.fillRect(0, 0, W, H); }
  if (STORM_SETS[set]) { const L = lightning(t); if (L > 0.05) { ctx.fillStyle = `rgba(200,215,255,${0.35 * L})`; ctx.fillRect(0, 0, W, H); } }
  const stampR = set === 'crowd' ? excuseStamp(t, fr) : null; if (stampR) RESERVED.push(stampR);
  const mY = H - SAFE.bottom - 90;
  if ((set === 'storm' || set === 'kneel') && !HEADS.some((h) => hit(h, [260, mY - 70, 820, mY + 64]))) RESERVED.push(meter(t, set, 540, mY));
  else if (set === 'storm' || set === 'kneel' || set === 'forge' || (set === 'mind' && t >= EV.gritale)) RESERVED.push(meter(t, set, 540, SAFE.top + 90));
  const subR = drawSub(t, set, fr);
  const bAvoid = [...HEADS, ...RESERVED, ...(subR ? [subR] : [])];
  const bY = (h) => { for (const y of [SAFE.top + 70, 640, 1180, H - SAFE.bottom - 70]) if (!bAvoid.some((a) => hit(a, [200, y - h, 880, y + h]))) return y; return SAFE.top + 70; };
  if (set === 'mind' && t >= EV.negocies - 0.1 && t < EV.gritale) badge('[ SIN NEGOCIAR ]', 540, bY(60), -0.035, true, EV.negocies - 0.1, t, fr);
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
  EV.drop = EV.drop || 19.63;
  buildPlans();
  for (const f of [`900 50px ${SANS}`, `italic 700 50px ${SERIF}`, `800 50px ${FONT}`]) await document.fonts.load(f);
  return { ok: 1 };
};
window.__dbg = () => ({ PL, camera, heroAt, scene, THREE, V3, EV, SUBS });
window.__ready = true;
