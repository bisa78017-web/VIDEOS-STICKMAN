// S4 E05 (ES) - "LAS HISTORIAS NO SON RECTAS" - temporada 4, formato narrado cinematográfico, 100% original
// Noche de lluvia: camina solo de perfil frente a unas gradas vacías (0 APLAUSOS), protegiendo una chispa dorada.
// Un gran libro 3D flota en la oscuridad: la página de lo FÁCIL — FIN es gris; la página que pasa es de oro
// (la tormenta, las cicatrices, el ascenso). La montaña: el sendero luminoso en ZIGZAG; sube, cae de rodillas al valle,
// se sacude el polvo y sube a una cima más alta; todo el sendero se enciende en oro. Calle al alba (06:00): en el
// agua le acompaña su versión futura de oro, que sube y lo envuelve. Cima al amanecer ámbar: respira y mira el horizonte.
// Three.js (escenas; 30 fps) + stickman 2D de tinta (12 fps).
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


// ------------------------------------------------------------------ medidas (cada decorado vive en su propia x)
const VX = 0, KX = 60, MX = 120, SX = 180, CX = 240;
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
// el sendero en zigzag de la montaña: sube, cae a un pequeño valle y vuelve a subir, cada vez más alto
// (las cimas y el valle tienen un rellano plano para que los pies y la rodilla apoyen sin hundirse)
const ZZ = [[-6, 0], [-2.2, 0], [-0.55, 1.0], [-0.3, 1.0], [0.45, 0.45], [1.3, 0.45], [3.5, 1.85], [3.95, 1.85], [4.6, 1.5], [5.2, 1.5], [7.2, 2.9], [7.6, 2.9],
  [8.2, 2.6], [8.7, 2.6], [10.8, 4.1], [11.2, 4.1], [11.8, 3.85], [12.3, 3.85], [14.6, 5.6], [15.0, 5.6], [17.5, 7.4]].map(([x, y]) => [MX + x, y]);
const ZZ_Y = (x) => profY(ZZ, x);
const PEAK_A = 1.0, PEAK_B = 1.85, VALE = 0.45;
// la cima del final (sube por la ladera, rellano de la cumbre y el precipicio)
const SUMP = [[-9, -2.6], [-0.3, 1.2], [1.5, 1.2], [1.9, 0.5], [3.2, -4]].map(([x, y]) => [CX + x, y]);
const SUM_Y = (x) => profY(SUMP, x);
// la calle del alba
const LAMP_XS = [-6.5, -1.5, 3.5, 8.5, 13.5];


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


// ------------------------------------------------------------------ 1. valle nocturno bajo la lluvia: camino mojado y gradas vacías (0 APLAUSOS)
function ledTex(lines, w = 1024, h = 384, color = '255,170,60') {
  // marcador de LEDs: el texto se rasteriza y se dibuja como una matriz de puntos encendidos
  const [src, sg] = canvas(w, h);
  sg.fillStyle = '#000'; sg.fillRect(0, 0, w, h); sg.fillStyle = '#fff'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
  for (const [txt, x, y, size] of lines) { sg.font = `900 ${size}px "DejaVu Sans", sans-serif`; sg.fillText(txt, x, y); }
  const d = sg.getImageData(0, 0, w, h).data;
  const [c, g] = canvas(w, h);
  g.fillStyle = '#07080a'; g.fillRect(0, 0, w, h);
  const P = 8;
  for (let y = P / 2; y < h; y += P) for (let x = P / 2; x < w; x += P) {
    const on = d[(Math.floor(y) * w + Math.floor(x)) * 4] > 100;
    g.fillStyle = on ? `rgba(${color},1)` : 'rgba(60,40,20,0.35)';
    g.beginPath(); g.arc(x, y, on ? 3.2 : 2.2, 0, 7); g.fill();
  }
  return cvTex(c);
}
const VAL = new THREE.Group(); VAL.visible = false; scene.add(VAL);
const wetGround = stdM('#ffffff', { map: tiled(T_ROCK, 30, 16), color: col('#3a4a48'), roughness: 0.55, metalness: 0.15 });
box(VAL, wetGround, VX - 40, VX + 40, -0.2, 0, -30, 12);
// camino de tierra mojada (brilla con la luz fría) y charcos
const pathM = stdM('#ffffff', { map: tiled(T_STONE, 40, 1.5), color: col('#4a5260'), roughness: 0.22, metalness: 0.35 });
box(VAL, pathM, VX - 40, VX + 40, -0.02, 0.002, -0.75, 0.75);
const puddleM = new THREE.MeshStandardMaterial({ color: col('#1a2436'), roughness: 0.04, metalness: 0.9, emissive: col('#203250'), emissiveIntensity: 0.25 });
const VPUD = [];
{
  const r = mulberry32(12);
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 28), puddleM); m.rotation.x = -Math.PI / 2;
    m.position.set(VX - 8 + i * 1.5 + r() * 0.8, 0.004, -0.6 + r() * 1.4); m.scale.set(0.35 + r() * 0.5, 0.18 + r() * 0.2, 1); VAL.add(m); VPUD.push(m);
  }
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), puddleM); m.rotation.x = -Math.PI / 2; m.position.set(VX - 10 + r() * 26, 0.003, 1.2 + r() * 4); m.scale.set(0.5 + r() * 1.0, 0.3 + r() * 0.4, 1); VAL.add(m); }
  // hierba mojada en primer término y junto a la valla (nunca sobre el camino)
  for (let i = 0; i < 70; i++) grassTuft(VAL, VX - 12 + r() * 30, 1.2 + r() * 3.5, 0.28, '#2a3a30', 600 + i);
  for (let i = 0; i < 50; i++) grassTuft(VAL, VX - 12 + r() * 30, -1.0 - r() * 1.3, 0.3, '#24322c', 700 + i);
}
// valla baja de alambre entre el camino y las gradas
for (let x = VX - 14; x <= VX + 20; x += 1.6) cyl(VAL, metalM, x, 0, 1.05, -2.45, 0.025, 0.025, 6);
for (const y of [0.35, 0.7, 1.0]) rod(VAL, metalM, V3(VX - 14, y, -2.45), V3(VX + 20, y, -2.45), 0.006, 4);
// gradas: 8 filas de asientos vacíos sobre una estructura de acero, con pasillos y escaleras
const BL = { x0: VX - 10, x1: VX + 16, z0: -4.0, n: 8, dz: 0.78, dy: 0.5 };
{
  const conc = stoneM(T_STONE, 20, 1, '#5a6068'), steel = stdM('#3a4250', { roughness: 0.45, metalness: 0.7 });
  const seatG = new THREE.BoxGeometry(0.42, 0.1, 0.4), backG = new THREE.BoxGeometry(0.42, 0.34, 0.05);
  const seatM = stdM('#5a7ab0', { roughness: 0.45, metalness: 0.1 });
  const N = 8 * 52;
  const seats = new THREE.InstancedMesh(seatG, seatM, N), backs = new THREE.InstancedMesh(backG, seatM, N);
  const mtx = new THREE.Matrix4(); let k = 0;
  for (let i = 0; i < BL.n; i++) {
    const z = BL.z0 - i * BL.dz, y = 0.45 + i * BL.dy;
    box(VAL, conc, BL.x0, BL.x1, y - 0.45 - BL.dy, y, z - BL.dz / 2, z + BL.dz / 2);
    for (let s = 0; s < 52; s++) {
      const x = BL.x0 + 0.4 + s * 0.49;
      if (((x - BL.x0) % 6.5) < 0.9) continue;                         // pasillo con escalones
      mtx.makeTranslation(x, y + 0.3, z + 0.1); seats.setMatrixAt(k, mtx);
      mtx.makeTranslation(x, y + 0.5, z - 0.12); backs.setMatrixAt(k, mtx); k++;
    }
  }
  seats.count = backs.count = k; VAL.add(seats, backs);
  for (let a = 0; a < 4; a++) {
    const x = BL.x0 + a * 6.5 + 0.45;
    for (let i = 0; i < BL.n; i++) { const z = BL.z0 - i * BL.dz, y = 0.45 + i * BL.dy; box(VAL, conc, x - 0.4, x + 0.4, y, y + 0.22, z, z + BL.dz / 2); }
    cyl(VAL, steel, x, 0.45 + BL.n * BL.dy, 0.45 + BL.n * BL.dy + 1.0, BL.z0 - 0.1, 0.02, 0.02, 6);
  }
  // barandilla delantera y cubierta con pilares
  rod(VAL, steel, V3(BL.x0, 1.0, BL.z0 + 0.42), V3(BL.x1, 1.0, BL.z0 + 0.42), 0.025, 6);
  for (let x = BL.x0; x <= BL.x1; x += 2.6) cyl(VAL, steel, x, 0, 1.0, BL.z0 + 0.42, 0.02, 0.02, 6);
  const zb = BL.z0 - BL.n * BL.dz, yt = 0.45 + BL.n * BL.dy;
  box(VAL, conc, BL.x0, BL.x1, 0, yt + 0.4, zb - 0.6, zb);
  for (let x = BL.x0 + 1; x <= BL.x1; x += 5) cyl(VAL, steel, x, yt, yt + 3.2, zb - 0.3, 0.09, 0.09, 10);
  const roof = box(VAL, stdM('#2a303c', { roughness: 0.6, metalness: 0.5 }), BL.x0 - 0.5, BL.x1 + 0.5, yt + 3.2, yt + 3.35, zb - 1.0, BL.z0 - 2.0); roof.rotation.x = -0.06;
}
// torres de focos apagadas (una queda tenue)
const VTOWER_LAMPS = [];
for (const x of [VX - 13, VX + 19]) {
  const steel = stdM('#2e3644', { roughness: 0.5, metalness: 0.7 });
  cyl(VAL, steel, x, 0, 13, -12, 0.25, 0.16, 10);
  box(VAL, steel, x - 1.6, x + 1.6, 12.6, 14.4, -12.2, -11.9);
  for (let i = 0; i < 8; i++) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.28, 16), basic(col(x > VX ? '#3a4458' : '#1a2030'))); l.position.set(x - 1.2 + (i % 4) * 0.8, 13.0 + Math.floor(i / 4) * 0.8, -11.85); VAL.add(l); VTOWER_LAMPS.push(l); }
}
// marcador: 0 APLAUSOS
const SCORE = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.4), new THREE.MeshBasicMaterial({ map: ledTex([['0', 230, 192, 330], ['APLAUSOS', 640, 192, 120]]), toneMapped: false, color: col('#ffffff') }));
// cuelga de la cubierta, delante de las gradas
SCORE.position.set(VX + 2.3, 4.7, -4.7); SCORE.scale.setScalar(0.62); VAL.add(SCORE);
box(VAL, stdM('#1a1e26', { metalness: 0.6, roughness: 0.4 }), VX + 0.2, VX + 4.4, 3.85, 5.55, -4.95, -4.75);
for (const cx of [VX + 0.6, VX + 4.0]) rod(VAL, metalM, V3(cx, 5.55, -4.85), V3(cx, 7.7, -6.4), 0.02, 5);
// focos bajos que apenas iluminan las filas vacías
const valFlood = [[VX - 6, -5.5], [VX + 2.5, -5.5], [VX + 11, -5.5]].map(([x, z]) => { const L = new THREE.PointLight(col('#8aa4e0'), 0, 9, 1.3); L.position.set(x, 4.2, z); VAL.add(L); return L; });
// farolas viejas junto al camino (una apagada)
const VLAMPS = [];
for (const [x, on] of [[VX - 6, true], [VX + 1.5, false], [VX + 9, true]]) {
  cyl(VAL, metalM, x, 0, 3.0, -1.25, 0.05, 0.04, 8);
  rod(VAL, metalM, V3(x, 3.0, -1.25), V3(x + 0.45, 3.15, -1.25), 0.03, 6);
  const l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), basic(col(on ? '#c8dcff' : '#2a3040'))); l.position.set(x + 0.5, 3.08, -1.25); VAL.add(l); if (on) VLAMPS.push(l);
}
// el haz tenue que lo acompaña (cono de luz fría sobre él)
const beamTex = (() => { const [c, g] = canvas(64, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,0.0)'); gr.addColorStop(0.15, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0.08)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); const t = new THREE.CanvasTexture(c); return t; })();
const BEAM = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 1.1, 7, 32, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, color: col('#9ab8ff'), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
BEAM.renderOrder = 6; VAL.add(BEAM);
const BEAM_POOL = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ map: dotTexture(0.05), color: col('#8aa8e8'), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
BEAM_POOL.rotation.x = -Math.PI / 2; BEAM_POOL.renderOrder = 2; VAL.add(BEAM_POOL);
const valSpot = new THREE.SpotLight(col('#a8c4ff'), 0, 9, 0.32, 0.6, 1.0); VAL.add(valSpot); VAL.add(valSpot.target);
const valLampL = new THREE.PointLight(col('#a8c4ff'), 0, 7, 1.4); valLampL.position.set(VX - 5.5, 2.9, -1.0); VAL.add(valLampL);
const valLampR = new THREE.PointLight(col('#a8c4ff'), 0, 7, 1.4); valLampR.position.set(VX + 9.5, 2.9, -1.0); VAL.add(valLampR);
const valScoreL = new THREE.PointLight(col('#ffb060'), 0, 9, 1.6); valScoreL.position.set(VX + 2.3, 4.2, -3.6); VAL.add(valScoreL);


// ------------------------------------------------------------------ 2. el gran libro en el espacio oscuro (páginas grises de lo FÁCIL / páginas de oro)
const PW = 1.45, PH = 1.95, PGW = 768, PGH = 1032;
function pageBase(g, gold) {
  const gr = g.createLinearGradient(0, 0, PGW, PGH);
  if (gold) { gr.addColorStop(0, '#ffe7b0'); gr.addColorStop(0.5, '#f4c878'); gr.addColorStop(1, '#d89a48'); }
  else { gr.addColorStop(0, '#b8b6b0'); gr.addColorStop(1, '#9a9894'); }
  g.fillStyle = gr; g.fillRect(0, 0, PGW, PGH);
  const r = mulberry32(gold ? 7 : 3);
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${gold ? '120,70,20' : '60,60,60'},${r() * 0.05})`; g.fillRect(r() * PGW, r() * PGH, 1 + r() * 3, 1 + r() * 3); }
  const v = g.createRadialGradient(PGW / 2, PGH / 2, PGH * 0.3, PGW / 2, PGH / 2, PGH * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, gold ? 'rgba(120,60,10,0.35)' : 'rgba(40,40,40,0.35)');
  g.fillStyle = v; g.fillRect(0, 0, PGW, PGH);
  g.strokeStyle = gold ? 'rgba(140,80,20,0.6)' : 'rgba(80,80,80,0.4)'; g.lineWidth = 3; g.strokeRect(34, 34, PGW - 68, PGH - 68);
}
const INK = '#2a1606', GLD = '#b06a10';
function pgText(g, txt, x, y, size, color = INK, weight = 900, ls = 6) { g.save(); g.font = `${weight} ${size}px "DejaVu Sans", sans-serif`; g.letterSpacing = `${ls}px`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(txt, x, y); g.restore(); }
function inkFig(g, x, y, s, o = {}) {
  // monigote de tinta (cabeza, tronco, brazos y piernas) con grietas doradas opcionales
  g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 7;
  const lean = o.lean || 0;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(lean * 40, -70); g.stroke();
  g.beginPath(); g.arc(lean * 46, -92, 18, 0, 7); g.fillStyle = '#f2e2c0'; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(lean * 38, -60); g.lineTo(lean * 38 + (o.armA || 26), -60 + (o.armAy || 30)); g.moveTo(lean * 38, -60); g.lineTo(lean * 38 - (o.armB || 20), -60 + (o.armBy || 36)); g.stroke();
  g.beginPath(); g.moveTo(0, 0); g.lineTo(o.legA ?? 18, 44); g.moveTo(0, 0); g.lineTo(-(o.legB ?? 14), 46); g.stroke();
  if (o.cracks) { g.strokeStyle = '#ffcc55'; g.lineWidth = 3.5; g.shadowColor = 'rgba(255,190,80,0.9)'; g.shadowBlur = 10; g.beginPath(); g.moveTo(lean * 30 - 3, -54); g.lineTo(lean * 22 + 5, -38); g.lineTo(lean * 14 - 4, -22); g.lineTo(lean * 6 + 3, -8); g.moveTo(lean * 46 - 8, -102); g.lineTo(lean * 46 + 2, -92); g.lineTo(lean * 46 - 4, -80); g.stroke(); }
  g.restore();
}
function lightningPath(g, x, y, r) { g.beginPath(); g.moveTo(x, y); let xx = x, yy = y; for (let i = 0; i < 5; i++) { xx += (r() - 0.5) * 50; yy += 30 + r() * 20; g.lineTo(xx, yy); } g.stroke(); }
// página izquierda inicial: gris, plana; luego "FÁCIL" y "— FIN —"
const PG_L = (() => { const [c, g] = canvas(PGW, PGH); const tex = cvTex(c); tex.anisotropy = 8; return { c, g, tex, state: '' }; })();
function drawLeftPage(state) {
  if (PG_L.state === state) return; PG_L.state = state;
  const g = PG_L.g; pageBase(g, false);
  g.strokeStyle = 'rgba(90,90,90,0.25)'; g.lineWidth = 2; for (let i = 0; i < 18; i++) { const y = 130 + i * 46; g.beginPath(); g.moveTo(90, y); g.lineTo(PGW - 90, y); g.stroke(); }
  if (state >= '1') pgText(g, 'FÁCIL', PGW / 2, PGH * 0.42, 150, '#4a4a4a', 900, 10);
  if (state >= '2') { pgText(g, '— FIN —', PGW / 2, PGH * 0.6, 74, '#5a5a5a', 800, 8); g.strokeStyle = 'rgba(70,70,70,0.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(PGW * 0.3, PGH * 0.68); g.lineTo(PGW * 0.7, PGH * 0.68); g.stroke(); }
  pgText(g, '1', PGW / 2, PGH - 70, 30, '#6a6a6a', 700, 2);
  PG_L.tex.needsUpdate = true;
}
// cara visible de la página que pasa (gris, vacía)
const PG_FRONT = (() => { const [c, g] = canvas(PGW, PGH); pageBase(g, false); g.strokeStyle = 'rgba(90,90,90,0.25)'; g.lineWidth = 2; for (let i = 0; i < 18; i++) { const y = 130 + i * 46; g.beginPath(); g.moveTo(90, y); g.lineTo(PGW - 90, y); g.stroke(); } pgText(g, '2', PGW / 2, PGH - 70, 30, '#6a6a6a', 700, 2); return cvTex(c); })();
// dorso de la página (queda a la izquierda tras pasarla): la tormenta y las cicatrices
const PG_BACK = (() => {
  const [c, g] = canvas(PGW, PGH); pageBase(g, true); const r = mulberry32(21);
  pgText(g, 'CAPÍTULO 7', PGW / 2, 110, 46, GLD, 900, 8); pgText(g, 'LA TORMENTA', PGW / 2, 165, 58, INK, 900, 6);
  // nubes y lluvia sobre un monigote que avanza
  g.fillStyle = 'rgba(60,40,30,0.75)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(150 + i * 58, 270 + Math.sin(i * 1.7) * 18, 50 + r() * 22, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(70,50,30,0.7)'; g.lineWidth = 3; for (let i = 0; i < 46; i++) { const x = 110 + r() * 560, y = 330 + r() * 160; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 10, y + 32); g.stroke(); }
  g.strokeStyle = '#ffcc55'; g.lineWidth = 6; g.shadowColor = 'rgba(255,190,80,0.9)'; g.shadowBlur = 14; lightningPath(g, 520, 300, r); g.shadowBlur = 0;
  inkFig(g, 300, 520, 1.1, { lean: 0.25, armA: 30, armAy: 10, armB: 10, armBy: 14 });
  g.fillStyle = '#ffd060'; g.shadowColor = 'rgba(255,190,80,1)'; g.shadowBlur = 18; g.beginPath(); g.arc(318, 456, 9, 0, 7); g.fill(); g.shadowBlur = 0;
  g.strokeStyle = 'rgba(140,80,20,0.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(90, 600); g.lineTo(PGW - 90, 600); g.stroke();
  pgText(g, 'CAPÍTULO 12', PGW / 2, 660, 46, GLD, 900, 8); pgText(g, 'LAS CICATRICES', PGW / 2, 715, 58, INK, 900, 6);
  inkFig(g, 250, 920, 1.25, { cracks: true, armA: 22, armAy: 40, armB: 24, armBy: 40 });
  g.fillStyle = 'rgba(90,60,30,0.5)'; g.beginPath(); g.ellipse(250, 978, 70, 10, 0, 0, 7); g.fill();
  inkFig(g, 500, 920, 1.25, { cracks: true, armA: 34, armAy: -40, armB: 30, armBy: -38 });
  g.strokeStyle = '#ffcc55'; g.lineWidth = 4; g.beginPath(); g.moveTo(330, 860); g.lineTo(410, 860); g.lineTo(395, 848); g.moveTo(410, 860); g.lineTo(395, 872); g.stroke();
  pgText(g, '3', PGW / 2, PGH - 52, 30, '#7a4a1a', 700, 2);
  const t = cvTex(c); t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; t.anisotropy = 8; return t;
})();
// nueva página derecha: el ascenso
const PG_R1 = (() => {
  const [c, g] = canvas(PGW, PGH); pageBase(g, true); const r = mulberry32(31);
  pgText(g, 'CAPÍTULO 20', PGW / 2, 110, 46, GLD, 900, 8); pgText(g, 'EL ASCENSO', PGW / 2, 165, 58, INK, 900, 6);
  // sol y montaña con el sendero en zigzag, cada pico más alto
  const sg = g.createRadialGradient(560, 330, 10, 560, 330, 170); sg.addColorStop(0, 'rgba(255,240,190,1)'); sg.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = sg; g.fillRect(380, 160, 360, 360);
  g.fillStyle = 'rgba(90,50,20,0.85)'; g.beginPath(); g.moveTo(70, 880); g.lineTo(250, 560); g.lineTo(330, 640); g.lineTo(520, 300); g.lineTo(700, 880); g.closePath(); g.fill();
  const zz = [[110, 860], [210, 760], [260, 790], [360, 640], [400, 670], [500, 470], [520, 420]];
  g.strokeStyle = '#ffd060'; g.lineWidth = 9; g.lineJoin = 'round'; g.shadowColor = 'rgba(255,200,90,1)'; g.shadowBlur = 16; g.beginPath(); zz.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.shadowBlur = 0;
  inkFig(g, 520, 418, 0.75, { armA: 30, armAy: -46, armB: 24, armBy: -40, cracks: true });
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,230,150,${0.3 + r() * 0.5})`; g.beginPath(); g.arc(120 + r() * 520, 260 + r() * 420, 2 + r() * 4, 0, 7); g.fill(); }
  pgText(g, 'CONTINUARÁ…', PGW / 2, 950, 52, INK, 900, 8);
  pgText(g, '4', PGW / 2, PGH - 52, 30, '#7a4a1a', 700, 2);
  return cvTex(c);
})();

const BOOK_G = new THREE.Group(); BOOK_G.visible = false; scene.add(BOOK_G);
const BOOK = new THREE.Group(); BOOK_G.add(BOOK);
const BOOK_POS = V3(KX + 0.55, 3.05, -1.5);
BOOK.position.copy(BOOK_POS); BOOK.rotation.set(-0.1, -0.12, 0);
{
  const leather = stdM('#3a1c10', { roughness: 0.6, metalness: 0.15 }), goldTrim = stdM('#c8902c', { roughness: 0.3, metalness: 0.9, emissive: col('#ff9a30'), emissiveIntensity: 0.3 });
  box(BOOK, leather, -PW - 0.07, 0, -PH / 2 - 0.07, PH / 2 + 0.07, -0.16, -0.1).rotation.y = 0.02;
  box(BOOK, leather, 0, PW + 0.07, -PH / 2 - 0.07, PH / 2 + 0.07, -0.16, -0.1).rotation.y = -0.02;
  cyl(BOOK, leather, 0, -PH / 2 - 0.07, PH / 2 + 0.07, -0.13, 0.07, 0.07, 12);
  const paperEdge = stdM('#d8d0bc', { roughness: 0.9 });
  box(BOOK, paperEdge, -PW + 0.01, -0.005, -PH / 2 + 0.01, PH / 2 - 0.01, -0.1, -0.004);
  box(BOOK, paperEdge, 0.005, PW - 0.01, -PH / 2 + 0.01, PH / 2 - 0.01, -0.1, -0.004);
  for (const [x, y] of [[-PW - 0.07, PH / 2 + 0.07], [-PW - 0.07, -PH / 2 - 0.07], [PW + 0.07, PH / 2 + 0.07], [PW + 0.07, -PH / 2 - 0.07]]) { const m = box(BOOK, goldTrim, x - 0.09, x + 0.09, y - 0.09, y + 0.09, -0.17, -0.09); m.rotation.z = Math.PI / 4; }
}
const pageMat = (map, side = THREE.FrontSide) => new THREE.MeshBasicMaterial({ map, side, toneMapped: false, color: col('#ffffff') });
const PAGE_LEFT = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), pageMat(PG_L.tex)); PAGE_LEFT.position.set(-PW / 2, 0, 0.0); BOOK.add(PAGE_LEFT);
const PAGE_R1 = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), pageMat(PG_R1)); PAGE_R1.position.set(PW / 2, 0, 0.0); BOOK.add(PAGE_R1);
const TURN_G = new THREE.PlaneGeometry(PW, PH, 40, 1); TURN_G.translate(PW / 2, 0, 0);
const TURN_X0 = Float32Array.from(TURN_G.attributes.position.array);
const PAGE_TF = new THREE.Mesh(TURN_G, pageMat(PG_FRONT, THREE.FrontSide)), PAGE_TB = new THREE.Mesh(TURN_G, pageMat(PG_BACK, THREE.BackSide));
BOOK.add(PAGE_TF, PAGE_TB);
function setTurn(th) {
  // la página gira sobre el lomo y se curva: la punta va algo por detrás del lomo (u = 0 lomo, 1 punta)
  const P = TURN_G.attributes.position.array, N = 40, ds = PW / N, curl = 0.9 * Math.sin(th);
  const xs = [0], zs = [0];
  for (let i = 0; i < N; i++) { const ph = th - curl * (i / N); xs.push(xs[i] + Math.cos(ph) * ds); zs.push(zs[i] + Math.sin(ph) * ds); }
  for (let v = 0; v < P.length / 3; v++) { const i = Math.round(TURN_X0[v * 3] / ds); P[v * 3] = xs[i]; P[v * 3 + 2] = zs[i] + 0.008; }
  TURN_G.attributes.position.needsUpdate = true; TURN_G.computeVertexNormals(); TURN_G.computeBoundingSphere();
}
setTurn(0);
// suelo oscuro brillante con anillos dorados tenues bajo sus pies
const ringTex = (() => { const [c, g] = canvas(1024, 1024); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); for (let i = 1; i < 14; i++) { g.strokeStyle = `rgba(255,190,90,${0.5 - i * 0.03})`; g.lineWidth = 3; g.beginPath(); g.arc(512, 512, i * 36, 0, 7); g.stroke(); } return cvTex(c); })();
box(BOOK_G, stdM('#0a0c12', { roughness: 0.12, metalness: 0.7 }), KX - 30, KX + 30, -0.2, 0, -30, 10);
const BOOK_RINGS = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.4 }));
BOOK_RINGS.rotation.x = -Math.PI / 2; BOOK_RINGS.position.set(KX - 0.6, 0.004, 0); BOOK_RINGS.renderOrder = 2; BOOK_G.add(BOOK_RINGS);
// páginas sueltas que flotan al fondo (grises; doradas tras pasar la página) y columnas de luz lejanas
const LOOSE = [];
{
  const r = mulberry32(44), lm = (i) => new THREE.MeshBasicMaterial({ map: i % 2 ? PG_FRONT : PG_R1, side: THREE.DoubleSide, toneMapped: false, transparent: true, opacity: 0.5, fog: true, color: col('#808080') });
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.67), lm(i)); m.userData = { x: KX - 6 + r() * 14, y: 0.8 + r() * 6, z: -4 - r() * 9, s: r() * 6, sp: 0.2 + r() * 0.4 }; BOOK_G.add(m); LOOSE.push(m); }
  for (let i = 0; i < 7; i++) { const x = KX - 9 + i * 3.2 + r(), z = -14 - r() * 6; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 18), new THREE.MeshBasicMaterial({ map: beamTex, color: col('#3a4a78'), transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); m.position.set(x, 9, z); BOOK_G.add(m); }
}
const BOOK_GLOW = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshBasicMaterial({ map: dotTexture(0.02), color: col('#ffb860'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
BOOK_GLOW.renderOrder = -1; BOOK.add(BOOK_GLOW); BOOK_GLOW.position.set(0, 0, -0.4);
const bookL = new THREE.PointLight(col('#ffb860'), 0, 9, 1.2); bookL.position.set(KX + 0.4, 2.2, 0.4); BOOK_G.add(bookL);
const bookCold = new THREE.PointLight(col('#8aa4e0'), 0, 8, 1.4); bookCold.position.set(KX - 1.5, 2.2, 1.5); BOOK_G.add(bookCold);


// ------------------------------------------------------------------ 3. la montaña: sendero luminoso en ZIGZAG (sube, cae a un valle, vuelve a subir más alto)
const MNT = new THREE.Group(); MNT.visible = false; scene.add(MNT);
const rockCold = stoneM(T_ROCK, 3, 3, '#8a9ac0');
{
  // repisa maciza bajo el sendero (la cara de delante es un acantilado de roca)
  const sh = new THREE.Shape(); sh.moveTo(ZZ[0][0] - MX, -9); ZZ.forEach(([x, y]) => sh.lineTo(x - MX, y)); sh.lineTo(ZZ[ZZ.length - 1][0] - MX, -9); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.85, bevelEnabled: false }); const m = new THREE.Mesh(g, rockCold); m.position.set(MX, 0, -0.3); MNT.add(m);
  // pared de la montaña detrás del sendero, que sube hasta una cumbre lejana
  const r = mulberry32(8), top = [];
  for (let i = 0; i <= 90; i++) { const x = -12 + i * 0.42; const env = 13 - Math.abs(x - 20) * 0.55; top.push([x, Math.max(profY(ZZ, MX + x) + 1.1 + r() * 0.5, env + Math.sin(x * 1.7) * 0.4 + r() * 0.3)]); }
  const s2 = new THREE.Shape(); s2.moveTo(-12, -9); top.forEach(([x, y]) => s2.lineTo(x, y)); s2.lineTo(top[top.length - 1][0], -9); s2.closePath();
  const w2 = new THREE.Mesh(new THREE.ExtrudeGeometry(s2, { depth: 3.0, bevelEnabled: false }), stoneM(T_ROCK, 0.6, 0.6, '#6a7896')); w2.position.set(MX, 0, -3.3); MNT.add(w2);
  // suelo del valle (al pie) y montañas de capas detrás
  box(MNT, stdM('#ffffff', { map: tiled(T_ROCK, 20, 10), color: col('#3a4458'), roughness: 0.9 }), MX - 30, MX + 40, -0.3, 0, -0.3, 14);
  for (let k = 0; k < 3; k++) {
    const s3 = new THREE.Shape(), z = -9 - k * 7; s3.moveTo(-30, -9);
    for (let i = 0; i <= 40; i++) { const x = -30 + i * 2; s3.lineTo(x, 5 + k * 3 + Math.sin(i * 0.9 + k) * 2.2 + Math.sin(i * 2.3) * 0.8); }
    s3.lineTo(50, -9); s3.closePath();
    const mm = new THREE.Mesh(new THREE.ExtrudeGeometry(s3, { depth: 1, bevelEnabled: false }), stoneM(T_ROCK, 1, 1, ['#2a3450', '#222a44', '#1a2038'][k])); mm.position.set(MX, 0, z); MNT.add(mm);
  }
  // pinos oscuros en las laderas lejanas
  const pine = stdM('#14202a', { roughness: 1 });
  for (let i = 0; i < 46; i++) { const x = MX - 14 + r() * 40, z = -6 - r() * 10, h = 0.9 + r() * 1.4; const yb = Math.max(0, profY(ZZ, x) - 3) * 0.3; const c = new THREE.Mesh(new THREE.ConeGeometry(h * 0.3, h, 7), pine); c.position.set(x, yb + h / 2, z); MNT.add(c); }
  // piedras pequeñas en el borde de atrás del sendero (no se cruzan con la línea de los pies)
  for (let i = 0; i < 40; i++) { const x = MX - 5 + r() * 21, s = 0.06 + r() * 0.1; const b = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockCold); b.position.set(x, profY(ZZ, x) + s * 0.4, -0.24 + r() * 0.04); b.rotation.set(r() * 3, r() * 3, r() * 3); MNT.add(b); }
  // una banderita dorada en lo alto del sendero (la cumbre que viene)
  cyl(MNT, metalM, MX + 14.8, 5.6, 6.8, 0.1, 0.02, 0.02, 6);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.28), stdM('#e8a848', { side: THREE.DoubleSide, emissive: col('#ff9a40'), emissiveIntensity: 0.6 })); fl.position.set(MX + 15.03, 6.62, 0.1); MNT.add(fl);
}
// tramos del sendero luminoso (cada uno con su material: azul frío -> oro)
const pathTex = (() => {
  const [c, g] = canvas(256, 128);
  const gy = g.createLinearGradient(0, 0, 0, 128); gy.addColorStop(0, 'rgba(255,255,255,0.95)'); gy.addColorStop(0.08, 'rgba(255,255,255,0.25)'); gy.addColorStop(0.5, 'rgba(255,255,255,0.12)'); gy.addColorStop(0.92, 'rgba(255,255,255,0.25)'); gy.addColorStop(1, 'rgba(255,255,255,0.95)');
  g.fillStyle = gy; g.fillRect(0, 0, 256, 128);
  g.fillStyle = 'rgba(255,255,255,0.55)'; for (let x = 0; x < 256; x += 64) g.fillRect(x + 8, 60, 34, 8);
  const t = cvTex(c); t.wrapS = THREE.RepeatWrapping; return t;
})();
const edgeTex = (() => { const [c, g] = canvas(256, 64); const gy = g.createLinearGradient(0, 0, 0, 64); gy.addColorStop(0, 'rgba(255,255,255,1)'); gy.addColorStop(0.25, 'rgba(255,255,255,0.75)'); gy.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gy; g.fillRect(0, 0, 256, 64); const t = cvTex(c); t.wrapS = THREE.RepeatWrapping; return t; })();
const ZSEG = [];
for (let i = 0; i < ZZ.length - 1; i++) {
  const [x0, y0] = ZZ[i], [x1, y1] = ZZ[i + 1], L = Math.hypot(x1 - x0, y1 - y0);
  if (x1 <= MX - 2.2) continue;
  const tex = pathTex.clone(); tex.needsUpdate = true; tex.repeat.set(L / 0.9, 1);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.82), new THREE.MeshBasicMaterial({ map: tex, color: col('#6a9aff'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  m.geometry.rotateX(-Math.PI / 2);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2 + 0.006, 0.12); m.rotation.z = Math.atan2(y1 - y0, x1 - x0); m.renderOrder = 3;
  MNT.add(m);
  // borde frontal luminoso (se lee desde el lado aunque la cinta de arriba quede de canto)
  const ft = edgeTex.clone(); ft.needsUpdate = true; ft.repeat.set(L / 0.9, 1);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(L + 0.02, 0.16), new THREE.MeshBasicMaterial({ map: ft, color: col('#6a9aff'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  f.position.set((x0 + x1) / 2, (y0 + y1) / 2 - 0.075, 0.562); f.rotation.z = Math.atan2(y1 - y0, x1 - x0); f.renderOrder = 3; MNT.add(f);
  ZSEG.push({ m, f, x0, x1, y0, y1, d0: 0 });
}
{ let d = 0; for (const s of ZSEG) { s.d0 = d; d += Math.hypot(s.x1 - s.x0, s.y1 - s.y0); } }
// la "línea recta hacia arriba" que no existe: una flecha azul discontinua que se rompe en pedazos
const lineTex = (() => { const [c, g] = canvas(512, 32); for (let x = 0; x < 512; x += 64) { g.fillStyle = 'rgba(255,255,255,0.95)'; g.fillRect(x + 6, 10, 40, 12); } return cvTex(c); })();
const STRAIGHT = { a: V3(MX - 2.2, 0.05, 0.75), b: V3(MX + 11.2, 4.6, 0.75), parts: [] };
{
  const n = 12, dir = STRAIGHT.b.clone().sub(STRAIGHT.a), L = dir.length() / n, ang = Math.atan2(dir.y, dir.x);
  for (let i = 0; i < n; i++) {
    const tx = lineTex.clone(); tx.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L * 0.98, 0.12), new THREE.MeshBasicMaterial({ map: tx, color: col('#9ac4ff'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
    const c = STRAIGHT.a.clone().add(dir.clone().multiplyScalar((i + 0.5) / n)); m.position.copy(c); m.rotation.z = ang; m.renderOrder = 4; MNT.add(m);
    STRAIGHT.parts.push({ m, c, ang, r: mulberry32(90 + i)() });
  }
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 3), new THREE.MeshBasicMaterial({ color: col('#9ac4ff'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  head.position.copy(STRAIGHT.b); head.rotation.z = ang - Math.PI / 2; head.renderOrder = 4; MNT.add(head); STRAIGHT.head = head;
}
// marca de altura: la cima de antes (línea dorada punteada) para ver que la nueva está más alta
const PEAKLINE = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.035), new THREE.MeshBasicMaterial({ map: (() => { const t = lineTex.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(5, 1); return t; })(), color: col('#ffd27a'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
PEAKLINE.position.set(MX - 0.42 + 2.6, PEAK_A + 0.01, 0.7); PEAKLINE.renderOrder = 4; MNT.add(PEAKLINE);
const mntGold = new THREE.PointLight(col('#ffb860'), 0, 6, 1.3); MNT.add(mntGold);
const mntRim = new THREE.DirectionalLight(col('#9ab8ff'), 0); mntRim.position.set(MX - 6, 8, -6); MNT.add(mntRim); MNT.add(mntRim.target); mntRim.target.position.set(MX, 0, 0);


// ------------------------------------------------------------------ 4. calle tranquila al alba (06:00): suelo mojado que refleja (reflejo plano real: decorado espejado)
function facadeTex(seed, cols, floors, base, shop) {
  const W0 = 512, H0 = 128 * floors + 160, r = mulberry32(seed);
  const [c, g] = canvas(W0, H0), [ce, ge] = canvas(W0, H0);
  g.fillStyle = base; g.fillRect(0, 0, W0, H0); ge.fillStyle = '#000'; ge.fillRect(0, 0, W0, H0);
  for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.05})`; g.fillRect(r() * W0, r() * H0, 2 + r() * 6, 2 + r() * 6); }
  const cw = W0 / cols;
  for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
    const x = k * cw + cw * 0.22, y = 26 + f * 128, w = cw * 0.56, h = 84, lit = r() < 0.22;
    g.fillStyle = '#1a1e28'; g.fillRect(x - 5, y - 5, w + 10, h + 10);
    g.fillStyle = lit ? '#ffcf86' : '#2a3446'; g.fillRect(x, y, w, h);
    if (lit) { ge.fillStyle = '#ffb860'; ge.fillRect(x, y, w, h); }
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillRect(x, y + h * 0.45, w, 4);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x - 8, y + h + 5, w + 16, 8);
  }
  const yS = H0 - 160;
  g.fillStyle = '#20242c'; g.fillRect(0, yS, W0, 160);
  if (shop === 'pan') {
    g.fillStyle = '#ffd08a'; g.fillRect(30, yS + 46, W0 - 60, 104); ge.fillStyle = '#ffb050'; ge.fillRect(30, yS + 46, W0 - 60, 104);
    g.fillStyle = '#3a2412'; g.fillRect(30, yS + 6, W0 - 60, 38); g.font = '900 30px "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd890'; g.fillText('PANADERÍA', W0 / 2, yS + 26);
    ge.font = g.font; ge.textAlign = 'center'; ge.textBaseline = 'middle'; ge.fillStyle = '#ffc070'; ge.fillText('PANADERÍA', W0 / 2, yS + 26);
    for (let k = 0; k < 6; k++) { g.fillStyle = '#c88a40'; g.beginPath(); g.ellipse(80 + k * 70, yS + 120, 26, 12, 0, 0, 7); g.fill(); }
  } else {
    g.fillStyle = '#4a505a'; g.fillRect(24, yS + 20, W0 - 48, 140);
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 3; for (let y = yS + 28; y < H0; y += 12) { g.beginPath(); g.moveTo(24, y); g.lineTo(W0 - 24, y); g.stroke(); }
  }
  return [cvTex(c), cvTex(ce), H0 / W0];
}
const STR = new THREE.Group(); STR.visible = false; scene.add(STR);         // luces y suelo (no se espejan)
const STRB = new THREE.Group(); STRB.visible = false; scene.add(STRB);      // decorado que se refleja
{
  const r = mulberry32(19);
  let x = SX - 16;
  const cols = ['#6a5a58', '#5a6270', '#7a6a5a', '#56606a', '#6a5e6e', '#5e6658'];
  let i = 0;
  while (x < SX + 26) {
    const w = 3.2 + r() * 2.2, fl = 3 + Math.floor(r() * 3), shop = Math.abs(x + w / 2 - (SX + 6.5)) < 2 ? 'pan' : 'shut';
    const [map, em, asp] = facadeTex(70 + i, Math.round(w / 1.2), fl, cols[i % cols.length], shop);
    const h = w * asp;
    const M = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: col('#ffffff'), emissiveIntensity: 1.0, roughness: 0.8, metalness: 0.05 });
    const b = box(STRB, [stdM('#3a3a40'), stdM('#3a3a40'), stdM('#2a2a30'), stdM('#2a2a30'), M, M].length ? M : M, x, x + w, 0, h, -9, -2.6);
    b.material = [stdM(cols[i % cols.length]), stdM(cols[i % cols.length]), stdM('#2a2a30'), stdM('#2a2a30'), M, M];
    // cornisa y balcones con barandilla
    box(STRB, stdM('#2a2c34', { roughness: 0.6 }), x - 0.05, x + w + 0.05, h, h + 0.18, -2.75, -2.45);
    for (let f = 1; f < fl; f++) { const y = 1.25 + f * 1.0 * (h - 1.25) / fl; box(STRB, stdM('#2a2c34'), x + 0.3, x + w - 0.3, y - 0.05, y, -2.6, -2.25); rod(STRB, metalM, V3(x + 0.3, y + 0.5, -2.27), V3(x + w - 0.3, y + 0.5, -2.27), 0.012, 4); for (let px = x + 0.35; px < x + w - 0.3; px += 0.25) rod(STRB, metalM, V3(px, y, -2.27), V3(px, y + 0.5, -2.27), 0.008, 4); }
    x += w + 0.04; i++;
  }
  // toldo de la panadería, macetas, bicicleta apoyada y un banco (todo pegado a las fachadas)
  const aw = box(STRB, stdM('#7a3a24', { roughness: 0.7 }), SX + 4.6, SX + 8.4, 2.05, 2.1, -2.6, -1.75); aw.rotation.x = 0.18;
  for (const px of [SX - 4.2, SX + 2.1, SX + 9.6]) { cyl(STRB, stdM('#5a3a2a'), px, 0, 0.45, -2.35, 0.16, 0.2, 12); const bush = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), stdM('#2a4030', { roughness: 1 })); bush.position.set(px, 0.62, -2.35); STRB.add(bush); }
  const bk = new THREE.Group(); STRB.add(bk); bk.position.set(SX - 1.0, 0, -2.4);
  for (const wx of [-0.45, 0.45]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 20), metalM); wh.position.set(wx, 0.32, 0); bk.add(wh); }
  rod(bk, metalM, V3(-0.45, 0.32, 0), V3(0, 0.62, 0), 0.02); rod(bk, metalM, V3(0, 0.62, 0), V3(0.45, 0.32, 0), 0.02); rod(bk, metalM, V3(0, 0.62, 0), V3(0.05, 0.32, 0), 0.02); rod(bk, metalM, V3(-0.1, 0.7, 0), V3(0.5, 0.75, 0), 0.02);
  box(STRB, woodM, SX + 11.0, SX + 12.6, 0.42, 0.48, -2.5, -2.1); for (const bx of [SX + 11.1, SX + 12.5]) box(STRB, metalM, bx - 0.03, bx + 0.03, 0, 0.42, -2.45, -2.15);
  // farolas encendidas (aún de noche para ellas)
  for (const lx of LAMP_XS) {
    const x0 = SX + lx; cyl(STRB, metalM, x0, 0, 3.4, -1.9, 0.06, 0.045, 10); rod(STRB, metalM, V3(x0, 3.4, -1.9), V3(x0 + 0.5, 3.55, -1.9), 0.03, 6);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), basic(col('#ffd8a0'))); l.position.set(x0 + 0.55, 3.45, -1.9); STRB.add(l);
  }
  // reloj de calle LED: 06:00 (24 h)
  const clk = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.62), new THREE.MeshBasicMaterial({ map: ledTex([['06:00', 512, 192, 300]], 1024, 384, '120,220,255'), toneMapped: false }));
  clk.position.set(SX + 1.0, 3.0, -2.2); STRB.add(clk);
  box(STRB, metalM, SX + 0.2, SX + 1.8, 2.65, 3.35, -2.32, -2.24); rod(STRB, metalM, V3(SX + 1.0, 3.35, -2.28), V3(SX + 1.0, 4.4, -2.6), 0.03);
  // torre lejana con su luz roja y antenas, sobre los tejados
  box(STRB, stdM('#3a3e4a'), SX + 15, SX + 17, 0, 19, -22, -20);
  const red = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), basic(col('#ff4a3a'))); red.position.set(SX + 16, 19.4, -21); STRB.add(red);
}
const MIRROR = STRB.clone(); MIRROR.scale.y = -1; MIRROR.visible = false; scene.add(MIRROR);
// suelo de piedra mojada: semitransparente sobre el decorado espejado (se ven los reflejos)
const wetTex = (() => { const [c, g] = canvas(512, 512), r = mulberry32(5); g.fillStyle = '#9aa4b4'; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(20,24,34,0.6)'; g.lineWidth = 3; for (let y = 0; y < 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); for (let x = (y / 64) % 2 ? 0 : 64; x < 512; x += 128) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke(); } } for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(r() * 512, r() * 512, 3 + r() * 8, 3 + r() * 8); } return cvTex(c, [40, 12]); })();
const WET = new THREE.Mesh(new THREE.PlaneGeometry(80, 24), new THREE.MeshStandardMaterial({ map: wetTex, color: col('#2a3242'), roughness: 0.12, metalness: 0.55, transparent: true, opacity: 0.58 }));
WET.rotation.x = -Math.PI / 2; WET.position.set(SX + 4, 0, 9.4); WET.renderOrder = 5; STR.add(WET);
// ondas en los charcos (anillos que se abren donde pisa)
const rippleTex = (() => { const [c, g] = canvas(256, 256); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 5; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.stroke(); g.lineWidth = 3; g.globalAlpha = 0.5; g.beginPath(); g.arc(128, 128, 92, 0, 7); g.stroke(); return cvTex(c); })();
const RIPPLES = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: rippleTex, color: col('#ffe0b0'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 6; STR.add(m); return m; });
const strLamps = LAMP_XS.map((lx) => { const L = new THREE.PointLight(col('#ffc890'), 0, 6, 1.5); L.position.set(SX + lx + 0.55, 3.3, -1.6); STR.add(L); return L; });
const strDawn = new THREE.DirectionalLight(col('#ffc8a0'), 0); strDawn.position.set(SX + 30, 6, -20); STR.add(strDawn); STR.add(strDawn.target); strDawn.target.position.set(SX, 0, 0);
const strPan = new THREE.PointLight(col('#ffb060'), 0, 7, 1.4); strPan.position.set(SX + 6.5, 1.2, -1.6); STR.add(strPan);


// ------------------------------------------------------------------ 5. la cima panorámica al amanecer ámbar (mar de nubes doradas)
const SUMG = new THREE.Group(); SUMG.visible = false; scene.add(SUMG);
const rockWarm = stoneM(T_STONE, 3, 3, '#9a7a6a');
{
  const sh = new THREE.Shape(); sh.moveTo(SUMP[0][0] - CX, -14); SUMP.forEach(([x, y]) => sh.lineTo(x - CX, y)); sh.lineTo(SUMP[SUMP.length - 1][0] - CX, -14); sh.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 3.6, bevelEnabled: false }), rockWarm); m.position.set(CX, 0, -2.6); SUMG.add(m);
  // laderas de roca alrededor (por delante y por detrás de la línea de los pies, nunca encima)
  const r = mulberry32(14);
  for (let i = 0; i < 26; i++) {
    const x = CX - 8 + r() * 10, front = r() < 0.5, z = front ? 1.1 + r() * 1.6 : -2.4 - r() * 2.2, s = 0.25 + r() * 0.6;
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockWarm); b.position.set(x, SUM_Y(x) - s * (front ? 0.9 : 0.4), z); b.rotation.set(r() * 3, r() * 3, r() * 3); SUMG.add(b);
  }
  for (let i = 0; i < 40; i++) { const x = CX - 8 + r() * 9.4; grassTuft(SUMG, x, r() < 0.5 ? 0.75 + r() * 0.3 : -0.9 - r() * 1.4, 0.26, '#a08a48', 900 + i, SUM_Y(x)); }
  // hito de piedras en la cumbre (detrás de él)
  for (let k = 0; k < 6; k++) { const s = 0.22 - k * 0.028; const b = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockWarm); b.position.set(CX + 0.95 + (k % 2) * 0.03, 1.2 + 0.18 + k * 0.3 - s * 0.3, -1.0); b.rotation.set(k, k * 2, 0); SUMG.add(b); }
  // mar de nubes doradas abajo y picos que asoman
  for (let i = 0; i < 34; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false, toneMapped: false, color: col(r() < 0.5 ? '#ffd8a0' : '#f0a878'), opacity: 0.75 }));
    const s = 14 + r() * 22; m.scale.set(s, s * 0.55, 1); m.position.set(CX - 30 + r() * 90, -3.2 - r() * 2.2, -12 - r() * 70); m.renderOrder = -2; SUMG.add(m); m.userData.base = m.position.x;
  }
  for (let i = 0; i < 14; i++) { const h = 4 + r() * 8; const c = new THREE.Mesh(new THREE.ConeGeometry(h * 0.7, h, 6), stoneM(T_ROCK, 1, 1, '#6a4a58')); c.position.set(CX - 30 + r() * 100, -5 + h / 2, -40 - r() * 60); c.rotation.y = r() * 3; SUMG.add(c); }
  // el sendero dorado por el que sube (tramos encendidos) y, abajo en otra ladera, el zigzag ya recorrido
  for (let i = 0; i < SUMP.length - 3; i++) {
    const [x0, y0] = SUMP[i], [x1, y1] = SUMP[i + 1], L = Math.hypot(x1 - x0, y1 - y0);
    const tex = pathTex.clone(); tex.needsUpdate = true; tex.repeat.set(L / 0.9, 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.8), new THREE.MeshBasicMaterial({ map: tex, color: col('#ffc060'), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.geometry.rotateX(-Math.PI / 2); m.position.set((x0 + x1) / 2, (y0 + y1) / 2 + 0.006, 0.1); m.rotation.z = Math.atan2(y1 - y0, x1 - x0); m.renderOrder = 3; SUMG.add(m);
  }
  const zz = [[-16, -9], [-13, -6.5], [-12.2, -7.2], [-9.5, -4.6], [-8.9, -5.1], [-6.2, -2.9]];
  const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(zz.map(([x, y]) => V3(CX + x, y, -6)), false, 'catmullrom', 0.05), 80, 0.06, 6), basic(col('#ffc864'), { fog: false }));
  SUMG.add(line);
}
const sumKey = new THREE.DirectionalLight(col('#ffc890'), 0); sumKey.position.set(CX + 30, 4, -40); SUMG.add(sumKey); SUMG.add(sumKey.target); sumKey.target.position.set(CX, 0, 0);
const sumFill = new THREE.PointLight(col('#ffb070'), 0, 7, 1.3); SUMG.add(sumFill);


// ------------------------------------------------------------------ luces globales
const hemi = new THREE.HemisphereLight(col('#6a80b8'), col('#0a0c14'), 0.8); scene.add(hemi);
const moonL = new THREE.DirectionalLight(col('#a8c4ff'), 1.3); moonL.position.set(-2, 5, -8); scene.add(moonL);
const keyL = new THREE.DirectionalLight(col('#b4c4e4'), 0.6); keyL.position.set(3, 5, 8); scene.add(keyL);
const heroL = new THREE.PointLight(col('#ffb060'), 0, 4, 1.4); scene.add(heroL);

// ------------------------------------------------------------------ partículas, lluvia y planos
const MIST_N = 90, mistPts = softPoints(MIST_N, SOFT, 3, THREE.NormalBlending), MIS = seeds(MIST_N, 71);
const GOLD_N = 420, goldPts = softPoints(GOLD_N, DOT, 13, THREE.AdditiveBlending), GOS = seeds(GOLD_N, 47);
const DUST_N = 220, dustPts = softPoints(DUST_N, SOFT, 13, THREE.NormalBlending), DUS = seeds(DUST_N, 43);
const STAR_N = 260, starPts = softPoints(STAR_N, DOT, -6, THREE.AdditiveBlending), STS = seeds(STAR_N, 91);
// lluvia: trazos finos que caen inclinados
const RAIN_N = 900, RNS = seeds(RAIN_N, 13);
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAIN_N * 6), 3));
const RAINL = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: col('#a8c0f0'), transparent: true, opacity: 0.4, depthWrite: false, fog: false, toneMapped: false }));
RAINL.frustumCulled = false; RAINL.renderOrder = 12; scene.add(RAINL);
// planos: 0 protagonista, 1 su reflejo dorado (la versión futura)
const PL = [actorPlane(9, 1536, 3.4), actorPlane(4, 1536, 3.4)];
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
const T = { END: 81.3, BOOK: 17.2, MOUNT: 37.7, STREET: 51.95, SUMMIT: 66.6 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
function setAt(t) { return t < T.BOOK ? 'valley' : t < T.MOUNT ? 'book' : t < T.STREET ? 'mount' : t < T.SUMMIT ? 'street' : 'summit'; }

// ------------------------------------------------------------------ poses (0 = abajo, 180 = arriba; + hacia donde mira)
const PS = {
  stand: { lean: 3, head: 2, ua_l: 10, fa_l: 14, ua_r: -6, fa_r: 16, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  tall: { lean: -2, head: -10, ua_l: 8, fa_l: 12, ua_r: -4, fa_r: 14, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  lookUp: { lean: -5, head: -32, ua_l: 6, fa_l: 10, ua_r: -4, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  lookDown: { lean: 10, head: 30, ua_l: 8, fa_l: 16, ua_r: 0, fa_r: 20, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  protect: { lean: 9, head: 12, ua_l: 12, fa_l: 128, ua_r: 8, fa_r: 134, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  think: { lean: 0, head: -18, ua_l: 14, fa_l: 120, ua_r: 30, fa_r: 140, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  chest: { lean: -2, head: -14, ua_l: 10, fa_l: 14, ua_r: 26, fa_r: 112, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  reach: { lean: -4, head: -26, ua_l: 10, fa_l: 14, ua_r: 120, fa_r: 14, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  walkT: { lean: 5, head: -4, ua_l: 0, fa_l: 18, ua_r: 0, fa_r: 18, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  climb: { lean: 15, head: -8, ua_l: 0, fa_l: 30, ua_r: 0, fa_r: 30, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  slip: { lean: -24, head: -22, ua_l: 140, fa_l: 30, ua_r: 105, fa_r: 40, th_l: 30, sh_l: -10, th_r: -20, sh_r: -10 },
  kneel: { lean: 22, head: 26, ua_l: 18, fa_l: 30, ua_r: 40, fa_r: 20, th_l: 88, sh_l: -88, th_r: -2, sh_r: -90 },
  dust: { lean: 16, head: 24, ua_l: 22, fa_l: 46, ua_r: 44, fa_r: 62, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  fist: { lean: -4, head: -14, ua_l: 10, fa_l: 12, ua_r: 158, fa_r: 18, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  breathIn: { lean: -7, head: -16, ua_l: -16, fa_l: 8, ua_r: -18, fa_r: 10, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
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
  const [t0, per, n] = steps, FE = [];
  for (let k = 0; k < n; k++) { const x = x0 + (k + 1) * stride; FE.push({ t: t0 + k * per, side: k % 2 ? 'l' : 'r', x, y: gy(x) }); }
  if (close && n) { const last = FE[FE.length - 1], x = last.x - 0.17; FE.push({ t: last.t + per * 0.8, side: last.side === 'r' ? 'l' : 'r', x, y: gy(x) }); }
  return { FE, t0, per, F0: { r: { x: x0 + 0.07, y: gy(x0 + 0.07) }, l: { x: x0 - 0.1, y: gy(x0 - 0.1) } } };
}
function listPlan(events, F0, t0 = 0, per = 0.4) { return { FE: events, F0, t0, per }; }
function footAt(Wp, side, t) {
  let prev = { ...Wp.F0[side], t: -1e9 }, next = null;
  for (const e of Wp.FE) { if (e.side !== side) continue; if (e.t <= t) prev = e; else { next = e; break; } }
  if (!next) return { x: prev.x, y: prev.y, planted: true };
  // despega cuando el otro pie ya apoyó y aterriza justo en su pisada
  let lift = -1e9; for (const e of Wp.FE) { if (e.t < next.t && e.side !== side) lift = e.t; }
  lift = Math.max(lift + 0.06, prev.t + 0.05, next.t - 0.42);
  if (t <= lift) return { x: prev.x, y: prev.y, planted: true };
  const u = smooth(prog(t, lift, next.t)), arc = Math.sin(Math.PI * u) * 0.1;
  return { x: lerp(prev.x, next.x, u), y: lerp(prev.y, next.y, easeOut(u)) + arc, planted: false };
}
function hipOf(Wp, t) {
  const r = footAt(Wp, 'r', t), l = footAt(Wp, 'l', t);
  const x = (r.x + l.x) / 2 + 0.04;
  const lim = (f) => f.y + Math.sqrt(Math.max(0.01, LEG_MAX * LEG_MAX - (x - f.x) ** 2));
  const y = Math.min(lim(r), lim(l), Math.max(r.y, l.y) + 0.76);
  return { x, y, r, l };
}
const walking = (Wp, t) => { const a = Wp.FE.length ? Wp.FE[0].t - 0.45 : 1e9, b = Wp.FE.length ? Wp.FE[Wp.FE.length - 1].t + 0.2 : -1; return smooth(prog(t, a, a + 0.35)) * (1 - smooth(prog(t, b - 0.3, b))); };
function armSwing(p, Wp, t, amt, base = 20) { const ph = Math.PI * (t - Wp.t0) / Wp.per, q = { ...p }; q.ua_l = lerp(p.ua_l, -base * Math.sin(ph), amt); q.ua_r = lerp(p.ua_r, base * Math.sin(ph), amt); q.fa_l = lerp(p.fa_l, 24, amt); q.fa_r = lerp(p.fa_r, 24, amt); return q; }

// planes de marcha de cada escena
let W_RAIN, W_BOOK, W_M1, W_M2, W_ST, W_SU;
const M = (x) => MX + x;
const KNEEL_X = M(0.9), RISE0 = 44.95, RISE1 = 45.5, SLIP0 = 43.43;
function buildPlans() {
  W_RAIN = walkPlan(EV.steps.rain, VX - 4.3, 0.36, () => 0);
  W_BOOK = listPlan([], { r: { x: KX - 0.52, y: 0 }, l: { x: KX - 0.7, y: 0 } });
  // subida 1: desde el pie del sendero hasta el rellano de la primera cima
  const ev1 = [];
  for (let i = 0; i < 6; i++) { const x = M(-2.53 + (i + 1) * 0.34); ev1.push({ t: 41.55 + i * 0.37, side: i % 2 ? 'l' : 'r', x, y: ZZ_Y(x) }); }
  W_M1 = listPlan(ev1, { r: { x: M(-2.45), y: 0 }, l: { x: M(-2.62), y: 0 } }, 41.55, 0.37);
  // subida 2: desde el valle, ya en pie, hasta la segunda cima (más alta)
  const ev2 = [];
  for (let i = 0; i < 8; i++) { const x = M(1.02 + (i + 1) * 0.335); ev2.push({ t: 46.75 + i * 0.42, side: i % 2 ? 'l' : 'r', x, y: ZZ_Y(x) }); }
  ev2.push({ t: 46.75 + 7 * 0.42 + 0.34, side: 'r', x: M(3.56), y: ZZ_Y(M(3.56)) });
  W_M2 = listPlan(ev2, { r: { x: M(0.8), y: VALE }, l: { x: M(1.02), y: VALE } }, 46.75, 0.42);
  W_ST = walkPlan(EV.steps.street, SX - 4.2, 0.37, () => 0);
  W_SU = walkPlan(EV.steps.summit, CX - 2.75, 0.37, SUM_Y);
}

// ------------------------------------------------------------------ protagonista
function heroAt(t, set) {
  const r = { fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0.6, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0 };
  let p, x, y = null, z = 0, Wp = null;
  const feet = (Hh) => r.legW.push({ side: 'r', amt: 1, w: V3(Hh.r.x, Hh.r.y, z) }, { side: 'l', amt: 1, w: V3(Hh.l.x, Hh.l.y, z) });
  if (set === 'valley') {
    // camina solo de perfil bajo la lluvia, protegiendo la chispa dorada de su pecho
    Wp = W_RAIN; const Hh = hipOf(Wp, t); x = Hh.x; y = Hh.y; feet(Hh);
    p = breathe(PS.protect, t, 0.6);
    p.head += 6 * win(t, EV.ve - 0.2, EV.aplaude + 1.4, 0.5) * -1.4;                  // mira de reojo las gradas vacías
    p.lean += 3 * win(t, EV.oscuridad - 0.3, EV.esfuerzo + 0.8, 0.4);
    r.spark = 0.8 + 0.2 * Math.sin(t * 3.1); r.mood = t < EV.ve - 0.3 ? 'calm' : t < EV.esfuerzo ? 'unsure' : 'focus';
    r.cracks = 0.55;
  } else if (set === 'book') {
    // frente al gran libro: se pregunta, ve lo FÁCIL — FIN y la página que pasa lo baña en oro
    Wp = W_BOOK; const Hh = hipOf(Wp, t); x = Hh.x; y = Hh.y; feet(Hh);
    p = breathe(PS.lookUp, t, 0.8);
    p = mix(p, breathe(PS.think, t, 0.6), win(t, EV.pregunta - 0.4, EV.facil - 0.3, 0.4));
    p.head += 7 * Math.sin((t - EV.ninguna) * 9) * win(t, EV.ninguna, EV.ninguna + 0.9, 0.2);    // niega con la cabeza
    p = mix(p, breathe(PS.reach, t, 0.6), win(t, EV.page + 0.5, EV.cayo + 0.6, 0.45));
    p = mix(p, breathe(PS.chest, t, 0.7), win(t, EV.capitulos - 0.3, T.MOUNT + 0.5, 0.45));
    const gold = smooth(prog(t, EV.page + 0.3, EV.page + 1.2));
    r.spark = 0.55 + 0.45 * gold; r.mood = t < EV.ninguna ? 'calm' : t < EV.page + 0.6 ? 'unsure' : 'proud';
    r.cracks = 0.6 + 0.8 * gold; r.shadow = 0.6;
  } else if (set === 'mount') {
    r.mood = 'focus';
    if (t < SLIP0) {
      // mira el sendero; "se ve así": empieza a subir (pisadas en cada tramo de la pendiente)
      Wp = W_M1; const Hh = hipOf(Wp, t); x = Hh.x; y = Hh.y; feet(Hh);
      p = breathe(PS.lookUp, t, 0.8);
      const wk = walking(Wp, t); p = mix(p, armSwing(PS.climb, Wp, t, 1), wk);
      r.mood = t < 41.3 ? 'calm' : 'fierce';
    } else if (t < EV.fall) {
      // resbala desde la cima y cae de rodillas al pequeño valle
      const u = prog(t, SLIP0, EV.fall);
      x = lerp(M(-0.6), KNEEL_X, easeIn(u)); const g0 = ZZ_Y(x);
      const kd = supportDepth(PS.kneel) + 0.022;
      y = g0 + lerp(0.72, kd, smooth(prog(u, 0.55, 1)));
      p = mix(mix(PS.climb, PS.slip, smooth(prog(u, 0, 0.35))), PS.kneel, smooth(prog(u, 0.6, 1)));
      const fa = 1 - smooth(prog(u, 0.6, 0.95));
      r.legW.push({ side: 'l', amt: fa, w: V3(x + 0.24, ZZ_Y(x + 0.24), z) }, { side: 'r', amt: fa, w: V3(x - 0.14, ZZ_Y(x - 0.14), z) });
      r.mood = 'hurt';
    } else if (t < RISE0) {
      // de rodillas: la grieta kintsugi brilla más fuerte
      x = KNEEL_X; y = VALE + supportDepth(PS.kneel) + 0.022; p = breathe(PS.kneel, t, 1.4);
      p.head += 6 * smooth(prog(t, EV.fall + 0.4, RISE0));
      r.mood = 'hurt';
    } else {
      Wp = W_M2; const Hh = hipOf(Wp, t);
      if (t < RISE1) {
        // se levanta
        const u = smooth(prog(t, RISE0, RISE1));
        x = lerp(KNEEL_X, Hh.x, u); y = lerp(VALE + supportDepth(PS.kneel) + 0.022, Hh.y, u);
        p = mix(PS.kneel, PS.dust, u);
        r.legW.push({ side: 'r', amt: u, w: V3(Hh.r.x, Hh.r.y, z) }, { side: 'l', amt: u, w: V3(Hh.l.x, Hh.l.y, z) });
        r.mood = 'fierce';
      } else {
        x = Hh.x; y = Hh.y; feet(Hh);
        // se sacude el polvo (palmadas) y vuelve a subir; arriba, más alto que antes, puño al cielo
        p = breathe(PS.dust, t, 0.8);
        const pat = Math.sin((t - RISE1) * 15);
        p.ua_r += 14 * pat; p.fa_r += 10 * pat; p.ua_l -= 8 * pat;
        p = mix(p, breathe(PS.tall, t, 0.8), smooth(prog(t, 46.3, 46.7)));
        const wk = walking(Wp, t); p = mix(p, armSwing(PS.climb, Wp, t, 1), wk);
        p = mix(p, breathe(PS.fist, t, 0.7), win(t, EV.alto - 0.1, T.STREET + 0.5, 0.35));
        r.mood = t > EV.alto - 0.3 ? 'proud' : 'fierce';
      }
    }
    r.cracks = 0.8 + 1.4 * pulse(t, EV.fall, 1.1) + 0.6 * smooth(prog(t, EV.alto - 0.3, EV.antes_end));
    r.spark = 0.5;
  } else if (set === 'street') {
    // camina de perfil por la calle mojada; abajo, su versión futura de oro camina a su mismo ritmo
    Wp = W_ST; const Hh = hipOf(Wp, t); x = Hh.x; y = Hh.y; feet(Hh);
    p = breathe(PS.walkT, t, 0.5); const wk = walking(Wp, t); p = mix(p, armSwing(PS.walkT, Wp, t, 1, 18), wk);
    p.head += 12 * win(t, EV.primero - 0.2, EV.silencio + 1.6, 0.5);                 // mira el reflejo
    r.gold = smooth(prog(t, EV.manana - 0.1, EV.convertiste + 0.2));
    r.cracks = 0.7 + 1.1 * r.gold; r.mood = r.gold > 0.5 ? 'proud' : 'calm';
  } else {
    // la cima: llega de perfil, se detiene, mira el horizonte y respira hondo
    Wp = W_SU; const Hh = hipOf(Wp, t); x = Hh.x; y = Hh.y; feet(Hh);
    p = breathe(PS.tall, t, 0.8); const wk = walking(Wp, t); p = mix(p, armSwing(PS.climb, Wp, t, 1, 18), wk);
    const br = win(t, EV.respira - 0.15, EV.guarda + 0.2, 0.6);
    p = mix(p, PS.breathIn, br); y += 0.012 * br;
    r.gold = 1; r.cracks = 1.6 + 0.3 * Math.sin(t * 1.4); r.mood = br > 0.4 ? 'serene' : 'proud';
  }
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
  excited: { open: 0.8, wide: true, glint: 0.4 }, fierce: { teeth: true, brow: 1.2 }, focus: { smile: 0.05, brow: 0.6 }, proud: { smile: 0.7, glint: 0.6 }, serene: { smile: 0.55, closed: true },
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
  const J = drawStick(hip, kk, act.pose, {
    seed: (style.seed || 3) + fr * 7, facing: act.fs, ik, legIk: toIk(pl, act.legW), anchorHip: true, cracks: act.cracks || 0, dark: act.dark || 0, alpha: act.alpha,
    pre: (Jp) => { if (act.shadow) contactShadow(Jp, act.shadow * (act.alpha ?? 1)); },
    post: (Jp, k, ff) => {
      Jp.f = ff; style.face(Jp, k, ff);
      if (act.sketch) sketch2D(Jp, ppm);
      if (act.pen) pen2D(Jp, ppm);
      if (act.spark > 0.01) spark2D(Jp, ppm, act.spark);
    },
    rim: style.rim, glow: style.glow, color: style.color, back: style.back, ink: style.ink,
  });
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  J.world = (q) => plWorld(pl, q, act.hip.z);
  J.ppm = ppm;
  return J;
}
const coldRim = (a = 1) => ({ col: 'rgba(185,220,255,0.95)', dx: -1.6, dy: -1.6, wid: 1.9, blur: 5, a });
const goldRim = (a) => ({ col: 'rgba(255,208,130,0.95)', dx: 1.6, dy: -1.4, wid: 2.1, blur: 7, a });
// chispa dorada que protege en el pecho
function spark2D(J, ppm, a) {
  const cx = lerp(J.neck[0], J.hip[0], 0.3) + J.f * ppm * 0.07, cy = lerp(J.neck[1], J.hip[1], 0.3);
  const hx = (J.ha_l[0] + J.ha_r[0]) / 2, hy = (J.ha_l[1] + J.ha_r[1]) / 2, near = Math.hypot(hx - cx, hy - cy) < ppm * 0.25;
  const x = near ? lerp(cx, hx, 0.5) : cx, y = near ? lerp(cy, hy, 0.5) : cy;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const R = ppm * (0.1 + 0.08 * a), g = ctx.createRadialGradient(x, y, 0, x, y, R);
  g.addColorStop(0, `rgba(255,236,170,${0.95 * a})`); g.addColorStop(0.25, `rgba(255,190,90,${0.6 * a})`); g.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2);
  ctx.fillStyle = `rgba(255,250,225,${a})`; ctx.beginPath(); ctx.arc(x, y, ppm * 0.016, 0, 7); ctx.fill();
  ctx.restore();
}
const ST_HERO = { color: '#f1e6d1', back: '#c2b49c', ink: '#120904' }, ST_GF = { color: '#ffd98a', back: '#e2a44a', ink: '#3a1e06' };
function heroStyle(set, A, t) {
  const g = A.gold || 0, cold = set === 'valley' || set === 'mount' || (set === 'book' && t < EV.page + 0.5);
  return {
    color: lerpC(ST_HERO.color, ST_GF.color, g), back: lerpC(ST_HERO.back, ST_GF.back, g), ink: lerpC(ST_HERO.ink, ST_GF.ink, g), seed: 3,
    glow: g > 0.01 ? `rgba(255,190,90,${0.4 + 0.5 * g})` : cold ? 'rgba(150,190,255,0.32)' : 'rgba(255,190,100,0.45)',
    rim: cold ? coldRim(1) : goldRim(1),
    face: face({ ink: lerpC(ST_HERO.ink, ST_GF.ink, g), ...(MOOD[A.mood] || {}) }),
  };
}
// reflejo en el agua: su versión futura de oro, espejada bajo el suelo y al mismo paso
function drawReflection(pl, act, fr, alpha) {
  const hipM = V3(act.hip.x, -act.hip.y, act.hip.z);
  placePlane(pl, hipM.clone().add(V3(0, -0.2, 0)));
  pl.m.visible = alpha > 0.005;
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  if (pl.m.visible) {
    const hip = toPl(pl, hipM), p2 = toPl(pl, hipM.clone().add(V3(0, -1, 0)));
    const ppm = Math.abs(p2[1] - hip[1]), kk = ppm * MPU;
    const flipY = (q) => [q[0], 2 * hip[1] - q[1]];
    const legIk = act.legW.filter((q) => q.amt > 0.001).map((q) => ({ side: q.side, amt: q.amt, target: flipY(toPl(pl, V3(q.w.x, -q.w.y, q.w.z))) }));
    ctx.save(); ctx.translate(0, 2 * hip[1]); ctx.scale(1, -1);
    drawStick(hip, kk, act.pose, {
      seed: 5 + fr * 7, facing: act.fs, legIk, anchorHip: true, cracks: 1.9, alpha,
      color: ST_GF.color, back: ST_GF.back, ink: ST_GF.ink, glow: 'rgba(255,190,90,0.95)', rim: goldRim(1),
      post: (Jp, k, ff) => { Jp.f = ff; face({ ink: ST_GF.ink, smile: 0.7, glint: 0.8 })(Jp, k, ff); },
    });
    ctx.restore();
  }
  pl.tex.needsUpdate = true; ctx = out.getContext('2d');
}

// ------------------------------------------------------------------ valle: el haz que lo acompaña
function updateValley(t, A) {
  const hx = A.hip.x + 0.05;
  BEAM.position.set(hx, 3.5, 0); BEAM.rotation.z = 0.04 * Math.sin(t * 0.4);
  BEAM.material.opacity = 0.2 + 0.03 * Math.sin(t * 2.3);
  BEAM_POOL.position.set(hx, 0.006, 0); BEAM_POOL.scale.set(1.15, 0.8, 1);
  valSpot.position.set(hx + 0.2, 6.5, 0.4); valSpot.target.position.set(hx, 0, 0); valSpot.target.updateMatrixWorld();
}
// ------------------------------------------------------------------ libro: aparece, FÁCIL — FIN, la página pasa y todo se vuelve oro
function updateBook(t) {
  const a = smooth(prog(t, T.BOOK + 0.15, EV.pregunta + 0.5));
  BOOK.scale.setScalar(lerp(0.25, 1, easeOut(a)));
  BOOK.visible = a > 0.01;
  BOOK.position.set(BOOK_POS.x, BOOK_POS.y + 0.05 * Math.sin(t * 0.8), BOOK_POS.z);
  BOOK.rotation.set(-0.1 + 0.015 * Math.sin(t * 0.6), -0.12 + 0.02 * Math.sin(t * 0.45), 0.01 * Math.sin(t * 0.7));
  drawLeftPage(t < EV.facil - 0.05 ? '0' : t < EV.ninguna - 0.05 ? '1' : '2');
  const lift = 0.06 * smooth(prog(t, EV.page - 0.45, EV.page - 0.05));
  const u = prog(t, EV.page - 0.05, EV.page + 1.0);
  setTurn(lift + (Math.PI - lift) * easeInOut(u));
  const turned = smooth(prog(t, EV.page + 0.35, EV.page + 1.0));
  const gray = lerp(0.82, 0.62, smooth(prog(t, EV.ninguna - 0.1, EV.ninguna + 0.5)));
  PAGE_LEFT.material.color.setScalar(gray); PAGE_TF.material.color.setScalar(gray);
  const shine = 1 + 0.12 * pulse(t, EV.grandes, 0.8) + 0.12 * pulse(t, EV.capitulos, 0.8) + 0.04 * Math.sin(t * 2.1);
  PAGE_TB.material.color.setScalar(Math.min(1.15, shine)); PAGE_R1.material.color.setScalar(Math.min(1.15, shine) * lerp(0.75, 1, turned));
  BOOK_GLOW.material.color.set(lerpC('#7a8ab8', '#ffb860', turned)); BOOK_GLOW.material.opacity = (0.18 + 0.62 * turned) * a + 0.25 * pulse(t, EV.page + 0.6, 0.6);
  LOOSE.forEach((m, i) => {
    const d = m.userData; m.position.set(d.x + 0.3 * Math.sin(t * d.sp + d.s), d.y + 0.25 * Math.sin(t * d.sp * 0.7 + d.s * 2), d.z);
    m.rotation.set(0.4 * Math.sin(t * d.sp + i), t * d.sp * 0.6 + d.s, 0.3 * Math.sin(t * 0.5 + i));
    m.material.color.set(lerpC('#707070', '#ffc878', turned)); m.material.opacity = 0.45 * a;
  });
  BOOK_RINGS.material.opacity = 0.12 + 0.35 * turned;
}
// ------------------------------------------------------------------ montaña: línea recta imposible, sendero que se enciende, oro al final
function updateMount(t, A) {
  const la = smooth(prog(t, EV.camino - 0.1, EV.camino + 0.7)), br = EV.asi - 0.05;
  STRAIGHT.parts.forEach((P, i) => {
    const ag = t - br - P.r * 0.15;
    if (ag < 0) { P.m.position.copy(P.c); P.m.rotation.set(0, 0, P.ang); P.m.material.opacity = 0.85 * la * (0.8 + 0.2 * Math.sin(t * 6 + i)); return; }
    P.m.position.set(P.c.x + (P.r - 0.5) * 0.8 * ag, P.c.y + 0.6 * ag - 4.9 * ag * ag * 0.6, P.c.z + 0.3 * ag);
    P.m.rotation.set(0, 0, P.ang + (P.r - 0.5) * 6 * ag); P.m.material.opacity = 0.85 * (1 - smooth(prog(ag, 0.2, 0.9)));
  });
  STRAIGHT.head.material.opacity = 0.85 * la * (1 - smooth(prog(t, br, br + 0.4)));
  // el zigzag se revela tramo a tramo; los tramos que recorre se encienden y al final todo el sendero arde en oro
  const rev = (t - EV.asi + 0.1) * 5.0, wave = (t - (EV.alto - 0.15)) * 7.0;
  for (const s of ZSEG) {
    const on = smooth(prog(rev, s.d0, s.d0 + 1.2));
    const passed = A ? smooth(prog(A.hip.x, s.x0 - 0.2, s.x1 + 0.1)) : 0;
    const gold = Math.max(0.8 * passed * (t > 42.6 ? 1 : 0), smooth(prog(wave, s.d0, s.d0 + 1.5)));
    s.m.material.color.set(lerpC('#5a8cff', '#ffc054', gold));
    s.m.material.opacity = on * (0.5 + 0.45 * gold) * (0.92 + 0.08 * Math.sin(t * 4 + s.d0));
    s.f.material.color.copy(s.m.material.color); s.f.material.opacity = Math.min(1, s.m.material.opacity * 1.6);
  }
  PEAKLINE.material.opacity = 0.9 * smooth(prog(t, EV.alto - 0.1, EV.alto + 0.4));
}
// ------------------------------------------------------------------ calle: ondas en el agua donde pisa
function updateStreet(t) {
  const ev = W_ST.FE.filter((e) => e.t <= t && t - e.t < 1.4).slice(-RIPPLES.length);
  RIPPLES.forEach((m, i) => {
    const e = ev[i]; if (!e) { m.visible = false; return; }
    const ag = t - e.t; m.visible = true; m.position.set(e.x + 0.05, 0.004, 0.02); const s = 0.12 + 1.1 * easeOut(prog(ag, 0, 1.4)); m.scale.set(s, s * 0.9, 1);
    m.material.opacity = 0.55 * (1 - prog(ag, 0, 1.4));
  });
}
// ------------------------------------------------------------------ cielo
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
const SKYS = {
  valley: { st: [[0, '#04060c'], [0.36, '#0c1424'], [0.49, '#182236'], [0.55, '#10182a'], [1, '#05070c']], mount: ['#0c1220', '#101828', '#141e30'], clouds: '#1c2438' },
  book: { st: [[0, '#020308'], [0.45, '#070a16'], [0.5, '#0a0e1c'], [1, '#020306']], stars: 1 },
  mount: { st: [[0, '#04060f'], [0.34, '#0e1630'], [0.47, '#243256'], [0.52, '#34365a'], [0.58, '#141a30'], [1, '#06080e']], sun: V3(-0.55, 0.42, -1), sunC: '#d8e4ff', sunS: 22, mount: ['#141c32', '#1a2440', '#222c4c'], stars: 0.8 },
  street: { st: [[0, '#2e3c6a'], [0.28, '#7a6a90'], [0.43, '#e89a84'], [0.5, '#ffcf9e'], [0.57, '#e89a84'], [0.72, '#7a6a90'], [1, '#2e3c6a']], sun: V3(0.75, 0.025, -1), sunC: '#ffd8a8', sunS: 120, clouds: '#e8a090' },
  summit: { st: [[0, '#2a2448'], [0.28, '#7a5268'], [0.42, '#f49a66'], [0.5, '#ffe4ac'], [0.55, '#f0a060'], [1, '#5a3428']], sun: V3(0.2, 0.05, -1), sunC: '#ffe8c0', sunS: 230, mount: ['#7a4a5a', '#8a5a60', '#a8705e'], clouds: 'warm' },
};
{ const r = mulberry32(5); for (let i = 0; i < STAR_N; i++) { const a = r() * Math.PI * 2, e = 0.05 + r() * 1.2; starPts.set(i, Math.cos(a) * Math.cos(e) * 200, Math.sin(e) * 200, Math.sin(a) * Math.cos(e) * 200, [0.8 + 0.2 * r(), 0.85 + 0.15 * r(), 1], 0.4 + 0.6 * r(), 0.25 + r() * 0.5); } starPts.done(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512), S0 = SKYS[set];
  for (const [o, c] of S0.st) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = !!S0.sun;
  if (S0.sun) { SUN.position.copy(camera.position).add(S0.sun.clone().normalize().multiplyScalar(240)); SUN.scale.set(S0.sunS, S0.sunS, 1); SUN.material.color.set(S0.sunC); SUN.lookAt(camera.position); }
  MOUNT.forEach((m, i) => { m.visible = !!S0.mount; if (!m.visible) return; m.material.color.set(S0.mount[i]); m.position.x = camera.position.x + 20 - i * 10; m.position.y = -18 + m.geometry.parameters.height / 2 - i * 6 - (set === 'summit' ? 30 : 16); });
  CLOUDS.forEach((m, i) => {
    const s = CLS[i]; m.visible = !!S0.clouds; if (!m.visible) return;
    m.position.set(camera.position.x + (s.a - 0.5) * 260 + t * 0.4 * (s.c - 0.5), (set === 'summit' ? 8 : 18) + s.b * 40, -120 - s.c * 70); m.lookAt(camera.position); const sc = 40 + 30 * s.d; m.scale.set(sc, sc, 1);
    m.material.color.set(S0.clouds === 'warm' ? (s.a > 0.4 ? lerpC('#ffb27a', '#ffe0b0', s.e) : '#a8708a') : S0.clouds); m.material.opacity = set === 'valley' ? 0.8 : 0.5;
  });
  starPts.visible = !!S0.stars; starPts.position.copy(camera.position); starPts.material.uniforms.scale.value = 2000 * (S0.stars || 0);
}

// ------------------------------------------------------------------ cámaras
function camKeys(t, set, A) {
  const L = (a, b, u) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], u); return o; };
  const seq = (k) => { let i = 0; while (i < k.length - 2 && t >= k[i + 1][0]) i++; return L(k[i][1], k[i + 1][1], smooth(prog(t, k[i][0], k[i + 1][0]))); };
  const hx = A.hip.x, hy = A.hip.y;
  if (set === 'valley') {
    const up = win(t, EV.ve - 0.6, EV.aplaude + 1.9, 1.0);
    return { tx: hx + 0.3 + 0.5 * up, ty: lerp(0.85, 1.75, up), tz: lerp(-0.2, -1.6, up), d: lerp(6.0, 11.5, up) + 0.6 * smooth(prog(t, EV.oscuridad, T.BOOK)), yaw: 0.22 - 0.06 * up, el: lerp(0.09, 0.07, up) };
  }
  if (set === 'book') return seq([[T.BOOK, { tx: KX + 0.15, ty: 1.10, tz: -0.6, d: 10.00, yaw: 0.06, el: 0.0 }], [EV.pregunta + 0.4, { tx: KX + 0.15, ty: 1.20, tz: -0.6, d: 9.27, yaw: 0.05, el: 0.0 }],
    [EV.facil - 0.4, { tx: KX + 0.25, ty: 1.40, tz: -0.7, d: 8.54, yaw: 0.03, el: -0.02 }], [EV.page + 1.3, { tx: KX + 0.3, ty: 1.45, tz: -0.7, d: 8.05, yaw: -0.02, el: -0.03 }],
    [EV.capitulos, { tx: KX + 0.35, ty: 1.50, tz: -0.8, d: 7.56, yaw: -0.05, el: -0.03 }], [T.MOUNT, { tx: KX + 0.35, ty: 1.50, tz: -0.8, d: 7.20, yaw: -0.06, el: -0.03 }]]);
  if (set === 'mount') {
    const wide = seq([[T.MOUNT, { tx: M(-0.3), ty: 2.0, tz: -0.4, d: 12.0, yaw: 0.06, el: 0.05 }], [EV.recta, { tx: M(-0.8), ty: 1.6, tz: -0.4, d: 10.5, yaw: 0.08, el: 0.06 }], [EV.asi + 0.2, { tx: M(-0.6), ty: 1.4, tz: -0.2, d: 8.2, yaw: 0.16, el: 0.12 }]]);
    const fol = { tx: hx + 0.55, ty: hy + 0.45, tz: -0.1, d: 7.6, yaw: 0.18, el: 0.13 };
    const out = { tx: M(1.9), ty: 1.75, tz: -0.2, d: 10.8, yaw: 0.1, el: 0.1 };
    let c = L(wide, fol, smooth(prog(t, EV.asi + 0.2, 42.2)));
    c = L(c, out, smooth(prog(t, EV.alto - 0.4, EV.antes_end + 0.6)));
    return c;
  }
  if (set === 'street') return { tx: hx + 0.4, ty: 0.25, tz: 0.1, d: 5.4 + 0.3 * smooth(prog(t, EV.manana, T.SUMMIT)), yaw: 0.34, el: 0.07 };
  // cima: dolly-out lento y continuo hasta el final
  const u = prog(t, T.SUMMIT, T.END), uo = easeInOut(prog(t, 69.0, T.END));
  return { tx: lerp(hx + 0.45, CX + 0.9, smooth(prog(t, 70.5, T.END))), ty: lerp(hy + 0.55, hy + 1.6, uo), tz: lerp(-0.1, -0.6, u), d: lerp(4.8, 13.5, uo), yaw: lerp(0.26, 0.16, u), el: lerp(0.06, 0.1, uo) };
}
function applyCam(t, set, A) {
  camera = CAMS.F; VIEW.x0 = 0; VIEW.w = W;
  const c = camKeys(t, set, A);
  const tgt = V3(c.tx + 0.012 * Math.sin(t * 0.7), c.ty + 0.01 * Math.sin(t * 0.9), c.tz);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  let sh = 0;
  if (set === 'mount') sh += 0.035 * pulse(t, EV.fall, 0.18);
  if (set === 'book') sh += 0.01 * pulse(t, EV.page + 0.95, 0.15);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  camera.near = 0.05; camera.far = 600; camera.updateProjectionMatrix(); camera.lookAt(tgt); camera.updateMatrixWorld();
  const sc = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  for (const p of [mistPts, goldPts, dustPts]) p.material.uniforms.scale.value = sc;
  skyMesh.position.copy(camera.position);
}

// ------------------------------------------------------------------ luces y ambiente
const GROUPS = { valley: [VAL], book: [BOOK_G], mount: [MNT], street: [STR, STRB, MIRROR], summit: [SUMG] };
function setLights(t, set, A) {
  for (const k in GROUPS) for (const g of GROUPS[k]) g.visible = false;
  for (const g of GROUPS[set]) g.visible = true;
  heroL.intensity = 0; keyL.color.set('#b4c4e4'); moonL.color.set('#a8c4ff'); hemi.color.set('#6a80b8'); hemi.groundColor.set('#0a0c14');
  const chest = A.hip.clone().add(V3(0, 0.5, 0));
  if (set === 'valley') {
    hemi.intensity = 0.9; hemi.color.set('#6a80c0'); moonL.intensity = 1.1; moonL.position.set(VX - 6, 8, 6); keyL.intensity = 0.4; keyL.position.set(VX + 4, 6, 10);
    valFlood.forEach((L) => { L.intensity = 1.6; });
    valSpot.intensity = 9; valLampL.intensity = 1.6; valLampR.intensity = 1.6; valScoreL.intensity = 2.2;
    heroL.intensity = 0.9; heroL.color.set('#ffb060'); heroL.position.copy(chest).add(V3(0.25, 0, 0.35));
    scene.fog.color.set('#121a2e'); scene.fog.density = 0.024; renderer.toneMappingExposure = 1.18;
  } else if (set === 'book') {
    const gold = smooth(prog(t, EV.page + 0.3, EV.page + 1.2));
    hemi.intensity = 0.4; hemi.color.set('#5a6a98'); moonL.intensity = 0.3; keyL.intensity = 0.3;
    bookL.intensity = 0.6 + 4.2 * gold + 2.5 * pulse(t, EV.page + 0.6, 0.5); bookCold.intensity = 2.2 * (1 - gold) + 0.4;
    heroL.intensity = 0.6 + 1.2 * gold; heroL.color.set('#ffb060'); heroL.position.copy(chest).add(V3(0.4, 0.4, 0.4));
    scene.fog.color.set('#05070e'); scene.fog.density = 0.03; renderer.toneMappingExposure = 1.1;
  } else if (set === 'mount') {
    hemi.intensity = 1.0; hemi.color.set('#6a82c8'); hemi.groundColor.set('#0a0e1a'); moonL.intensity = 1.6; moonL.position.set(MX - 8, 9, 6); keyL.intensity = 0.6; keyL.color.set('#9ab0e0'); keyL.position.set(MX + 4, 5, 10);
    mntRim.intensity = 1.8; mntGold.position.copy(chest).add(V3(0.3, 0.2, 0.6)); mntGold.intensity = 1.2 + 2.6 * smooth(prog(t, EV.alto - 0.2, EV.antes_end)) + 2.0 * pulse(t, EV.fall, 0.6);
    scene.fog.color.set('#141c34'); scene.fog.density = 0.014; renderer.toneMappingExposure = 1.2;
  } else if (set === 'street') {
    const g = A.gold || 0;
    hemi.intensity = 0.75; hemi.color.set('#9aa0c8'); hemi.groundColor.set('#2a2228'); moonL.intensity = 0.25; keyL.intensity = 0.5; keyL.color.set('#ffd8c0');
    strDawn.intensity = 1.6; strLamps.forEach((L) => { L.intensity = 2.2; }); strPan.intensity = 2.4;
    heroL.intensity = 0.8 + 2.2 * g; heroL.color.set('#ffb060'); heroL.position.copy(chest).add(V3(0.3, 0.2, 0.6));
    scene.fog.color.set('#6a6070'); scene.fog.density = 0.018; renderer.toneMappingExposure = 1.1;
  } else {
    hemi.intensity = 1.0; hemi.color.set('#e8c0a0'); hemi.groundColor.set('#3a2418'); moonL.intensity = 0.15; keyL.intensity = 0.65; keyL.color.set('#ffe6c8');
    sumKey.intensity = 3.0; sumFill.position.copy(chest).add(V3(0.6, 0.6, 0.9)); sumFill.intensity = 2.2;
    heroL.intensity = 1.4; heroL.color.set('#ffb060'); heroL.position.copy(chest).add(V3(-0.3, 0.6, 0.8));
    scene.fog.color.set('#d09a78'); scene.fog.density = 0.009; renderer.toneMappingExposure = 1.04;
  }
}

// ------------------------------------------------------------------ partículas
function particles(t, set, A, J) {
  const cx = camera.position.x, hx = A.hip.x;
  // lluvia (solo en el valle)
  const P = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) {
    const s = RNS[i];
    if (set !== 'valley') { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; continue; }
    const sp = 7 + 3 * s.d, ph = ((t * sp / 9 + s.a) % 1), x = cx - 7 + s.b * 14 - ph * 1.2, y = 9 - ph * 9.4, z = -9 + s.c * 13;
    P[i * 6] = x; P[i * 6 + 1] = y; P[i * 6 + 2] = z; P[i * 6 + 3] = x - 0.06; P[i * 6 + 4] = y - 0.32 - 0.15 * s.e; P[i * 6 + 5] = z;
  }
  rainGeo.attributes.position.needsUpdate = true; RAINL.visible = set === 'valley';
  // niebla baja
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i];
    if (set === 'valley') mistPts.set(i, cx - 10 + s.a * 24 + 0.15 * t * (s.d - 0.3), 0.1 + s.b * 0.8, -8 + s.c * 7, [0.45, 0.55, 0.75], 0.16 * (0.5 + 0.5 * s.e), 1.6 + 2 * s.e);
    else if (set === 'mount') mistPts.set(i, MX - 6 + s.a * 26 + 0.1 * t * (s.d - 0.3), 0.2 + s.b * 2.0, -2 - s.c * 12, [0.45, 0.55, 0.8], 0.2 * (0.5 + 0.5 * s.e), 2 + 2.5 * s.e);
    else if (set === 'street') mistPts.set(i, cx - 10 + s.a * 26, 0.05 + s.b * 0.4, -8 + s.c * 6, [1, 0.85, 0.8], 0.07 * (0.5 + 0.5 * s.e), 1.4 + s.e);
    else if (set === 'summit') mistPts.set(i, CX - 25 + s.a * 60 + 0.2 * t * (s.d - 0.3), -2.4 - s.b * 2.4, -6 - s.c * 40, [1, 0.82, 0.62], 0.25 * (0.5 + 0.5 * s.e), 4 + 5 * s.e);
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  // polvo / motas en el aire
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'book') { const gold = smooth(prog(t, EV.page + 0.3, EV.page + 1.4)), an = t * (0.1 + 0.1 * s.d) + s.a * 6.28, R = 1.2 + 3.5 * s.b; o = [KX + 0.4 + Math.cos(an) * R, 0.4 + s.c * 5.4 + 0.2 * Math.sin(t * 0.5 + s.e * 6), -1.5 + Math.sin(an) * R * 0.6, gold > 0.5 ? [1, 0.8, 0.5] : [0.7, 0.78, 1.0], 0.35 + 0.3 * gold]; }
    else if (set === 'street') o = [cx - 4 + s.a * 9, 0.3 + s.b * 3.5, -2.4 + s.c * 4, [1, 0.88, 0.7], 0.2];
    else if (set === 'summit') o = [CX - 4 + s.a * 12, -0.5 + s.b * 5, -4 + s.c * 6, [1, 0.84, 0.55], 0.35];
    if (!o) { dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); continue; }
    dustPts.set(i, o[0] + 0.05 * Math.sin(t * 0.5 + s.d * 6), o[1] + 0.06 * Math.sin(t * 0.6 + s.c * 6), o[2], o[3], o[4] * (0.4 + 0.6 * s.e), 0.008 + 0.012 * s.e);
  }
  dustPts.done();
  // oro: estallido al pasar la página, polvo dorado al sacudirse, chispas en el sendero, el reflejo que sube y la cima
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (set === 'book') {
      const ag = t - EV.page - 0.55 - s.e * 0.2;
      if (ag > 0 && ag < 2.4 && i < 260) { const a2 = s.a * Math.PI * 2, sp = 0.6 + 1.8 * s.b; o = [BOOK.position.x + Math.cos(a2) * sp * ag * 0.8, BOOK.position.y + (s.c - 0.5) * 1.6 + 0.35 * ag, BOOK.position.z + 0.2 + Math.abs(Math.sin(a2)) * sp * ag * 0.6, [1, 0.82, 0.45], 1.0 * (1 - ag / 2.4), 0.012 + 0.02 * s.d]; }
      else if (t > EV.page + 0.8 && i >= 260) { const ph = (t * 0.22 + s.a) % 1; o = [BOOK.position.x - 1.5 + s.b * 3, BOOK.position.y - 1 + ph * 2.8, BOOK.position.z + 0.1 + s.c * 0.6, [1, 0.82, 0.5], 0.6 * Math.sin(Math.PI * ph), 0.01 + 0.015 * s.e]; }
    } else if (set === 'mount') {
      const ag = t - EV.dust - s.e * 0.7;
      if (ag > 0 && ag < 1.3 && i < 200) { const a2 = s.a * Math.PI * 2, sp = 0.3 + 0.9 * s.b; o = [A.hip.x + Math.cos(a2) * sp * ag, A.hip.y - 0.2 + s.c * 0.7 + 0.25 * ag, Math.sin(a2) * 0.3, [1, 0.8, 0.42], 0.9 * (1 - ag / 1.3), 0.01 + 0.014 * s.d]; }
      else if (i >= 200 && t > EV.alto - 0.2) { const sg = ZSEG[i % ZSEG.length], ph = (t * 0.4 + s.a) % 1, x = lerp(sg.x0, sg.x1, s.b); o = [x, lerp(sg.y0, sg.y1, s.b) + 0.03 + ph * 0.6, (s.c - 0.3) * 0.7, [1, 0.8, 0.45], 0.7 * Math.sin(Math.PI * ph) * smooth(prog(t, EV.alto - 0.2, EV.antes_end)), 0.01 + 0.015 * s.e]; }
    } else if (set === 'street') {
      // el oro sube del reflejo y envuelve su cuerpo real
      const ag = t - EV.manana + 0.2 - s.e * 1.6;
      if (ag > 0 && ag < 1.6 && i < 320) { const u = ag / 1.6, an = s.a * 6.28 + u * 5; o = [A.hip.x + Math.cos(an) * 0.32 * (1 - u * 0.6), -1.0 + u * 2.7 + 0.2 * s.c, Math.sin(an) * 0.25, [1, 0.82, 0.45], 1.0 * Math.sin(Math.PI * u), 0.012 + 0.016 * s.d]; }
      else if (t > EV.convertiste && i >= 320) { const ph = (t * 0.3 + s.a) % 1; o = [A.hip.x - 0.4 + s.b * 0.8, A.hip.y - 0.6 + ph * 1.8, (s.c - 0.5) * 0.4, [1, 0.82, 0.5], 0.6 * Math.sin(Math.PI * ph), 0.01 + 0.012 * s.e]; }
    } else if (set === 'summit') {
      const ph = (t * (0.08 + 0.06 * s.e) + s.a) % 1; o = [CX - 5 + s.b * 14, -0.4 + ph * 6, -5 + s.c * 7.5, [1, 0.84, 0.5], 0.6 * Math.sin(Math.PI * ph) * (0.6 + 0.4 * s.d), 0.012 + 0.024 * s.e];
    }
    if (!o) goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); else goldPts.set(i, ...o);
  }
  goldPts.done();
}
// ------------------------------------------------------------------ 2D: halos, subtítulos, rótulos del split, sellos
function halo(x, y, r, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${Math.min(1, a)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function vignette(a, rgb = '2,2,3') {
  const rg = ctx.createRadialGradient(W / 2, H * 0.5, W * 0.45, W / 2, H * 0.5, H * 0.72);
  rg.addColorStop(0, `rgba(${rgb},0)`); rg.addColorStop(1, `rgba(${rgb},${a})`);
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
}
function sunRays(x, y, a, t, base = Math.PI * 0.45) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const r = mulberry32(77);
  for (let i = 0; i < 16; i++) {
    const th = base + i * 0.13 + (r() - 0.5) * 0.05, wd = 0.02 + r() * 0.03, op = (0.04 + r() * 0.05) * (0.8 + 0.2 * Math.sin(t * 0.8 + i)), Lr = 2000;
    const g = ctx.createRadialGradient(x, y, 0, x, y, Lr);
    g.addColorStop(0, `rgba(255,200,120,${op * a})`); g.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(th - wd) * Lr, y + Math.sin(th - wd) * Lr); ctx.lineTo(x + Math.cos(th + wd) * Lr, y + Math.sin(th + wd) * Lr); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
// subtítulos editoriales: 3-6 palabras, palabra clave en oro ámbar, degradado oscuro detrás
const SUB_Y = H - SAFE.bottom - 150;
function drawSub(t) {
  const b = SUBS.find((s) => t >= s.t0 && t < s.t1);
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, `rgba(4,4,8,${0.72 * a})`); g.addColorStop(0.7, `rgba(4,4,8,${0.72 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const near = SUBS.some((s) => t >= s.t0 - 0.3 && t < s.t1 + 0.3);
  band(SUB_Y - 120, SUB_Y + 70, near ? 1 : 0);
  if (!b) return;
  const a = smooth(prog(t, b.t0, b.t0 + 0.08)) * (1 - smooth(prog(t, b.t1 - 0.1, b.t1)));
  const pop = 1 - 0.08 * (1 - easeOut(prog(t, b.t0, b.t0 + 0.16)));
  const words = [];
  let key = false;
  for (const raw of b.text.split(' ')) { const st = raw.startsWith('*') || raw.startsWith('¿*'), en = raw.replace(/[.,?!¿¡]*$/, '').endsWith('*'); if (st) key = true; words.push({ w: raw.replace(/\*/g, ''), key }); if (en) key = false; }
  ctx.save(); ctx.font = `900 64px ${FONT}`; ctx.letterSpacing = '1px';
  const sp = ctx.measureText(' ').width, ws = words.map((o) => ctx.measureText(o.w).width), tw = ws.reduce((s, v) => s + v, 0) + sp * (words.length - 1);
  const maxW = W - SAFE.left - SAFE.right - 30, sc = Math.min(1, maxW / tw) * pop;
  ctx.translate(TEXT_X, SUB_Y); ctx.scale(sc, sc); ctx.globalAlpha = a; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  let x = -tw / 2;
  words.forEach((o, i) => {
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(6,4,2,0.92)'; ctx.strokeText(o.w, x, 0);
    ctx.shadowColor = o.key ? 'rgba(255,180,80,0.65)' : 'rgba(0,0,0,0)'; ctx.shadowBlur = o.key ? 18 : 0;
    ctx.fillStyle = o.key ? '#ffc44f' : '#f6f1e8'; ctx.fillText(o.w, x, 0); ctx.shadowBlur = 0;
    x += ws[i] + sp;
  });
  ctx.restore();
}
// rótulo editorial (zona segura superior)
function titleCard(txt, y, size, a, t0, t) {
  if (a <= 0.01) return;
  ctx.save(); ctx.font = `900 ${size}px ${FONT}`; ctx.letterSpacing = '8px'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const mw = ctx.measureText(txt).width, maxW = W - SAFE.left - SAFE.right - 20, s = Math.min(1, maxW / mw) * (0.94 + 0.06 * easeOut(prog(t, t0, t0 + 0.5)));
  ctx.translate(TEXT_X, y); ctx.scale(s, s); ctx.globalAlpha = a;
  ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(20,10,4,0.85)'; ctx.strokeText(txt, 0, 0);
  ctx.shadowColor = 'rgba(255,180,80,0.9)'; ctx.shadowBlur = 30; ctx.fillStyle = '#ffd27a'; ctx.fillText(txt, 0, 0); ctx.shadowBlur = 0;
  const lw = Math.min(mw, maxW / s) * 0.5 * easeOut(prog(t, t0 + 0.1, t0 + 0.8));
  ctx.strokeStyle = 'rgba(255,214,140,0.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-lw, -size * 1.0); ctx.lineTo(lw, -size * 1.0); ctx.moveTo(-lw, size * 0.42); ctx.lineTo(lw, size * 0.42); ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { valley: '#b8c8ee', book: '#e8e2f4', mount: '#c4d0f0', street: '#fff0e4', summit: '#ffe6c4' };
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const set = setAt(t);
  const A = heroAt(tq, set);
  applyCam(t, set, A);
  setLights(t, set, A);
  drawSky(t, set);
  PL.forEach((p) => { p.m.visible = false; });
  if (set === 'valley') updateValley(t, A);
  if (set === 'book') updateBook(t);
  if (set === 'mount') updateMount(t, A);
  if (set === 'street') updateStreet(t);
  const J = drawActor(PL[0], A, tq, fr, heroStyle(set, A, t));
  if (set === 'street') drawReflection(PL[1], A, fr, 0.9 * smooth(prog(t, T.STREET + 0.4, T.STREET + 1.6)));
  particles(t, set, A, J);
  renderer.setViewport(0, 0, W, H);
  renderer.render(scene, camera);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  const chest = S(J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2]));
  const hl = [];
  if (set === 'valley') { for (const l of VLAMPS) { const p = S(l.position.clone()); hl.push([p[0], p[1], 150, '160,200,255', 0.35]); } const sp = S(SCORE.position.clone()); hl.push([sp[0], sp[1], 260, '255,170,80', 0.22]); hl.push([chest[0], chest[1], 150, '255,190,100', 0.3]); }
  if (set === 'book') { const turned = smooth(prog(t, EV.page + 0.3, EV.page + 1.2)); const bp = S(BOOK.position.clone()); hl.push([bp[0], bp[1], 520, turned > 0.01 ? '255,190,100' : '140,160,220', 0.18 + 0.4 * turned + 0.5 * pulse(t, EV.page + 0.6, 0.5)]); hl.push([chest[0], chest[1], 160, '255,190,100', 0.2 + 0.25 * turned]); }
  if (set === 'mount') { const sp = S(SUN.position.clone()); if (sp[2] < 1) hl.push([sp[0], sp[1], 220, '190,210,255', 0.35]); hl.push([chest[0], chest[1], 200, '255,190,100', 0.15 + 0.6 * pulse(t, EV.fall, 0.9) + 0.35 * smooth(prog(t, EV.alto - 0.2, EV.antes_end))]); }
  if (set === 'street') { for (const lx of LAMP_XS) { const p = S(V3(SX + lx + 0.55, 3.45, -1.9)); hl.push([p[0], p[1], 130, '255,200,140', 0.35]); const q = S(V3(SX + lx + 0.55, -3.45, -1.9)); hl.push([q[0], q[1], 110, '255,200,140', 0.18]); } const sp = S(SUN.position.clone()); if (sp[2] < 1) hl.push([sp[0], sp[1], 600, '255,190,120', 0.35, 'rays']); const g = A.gold || 0; hl.push([chest[0], chest[1], 260, '255,190,100', 0.12 + 0.55 * g]); const rc = S(V3(A.hip.x, -A.hip.y - 0.2, 0)); hl.push([rc[0], rc[1], 240, '255,190,100', 0.3 * smooth(prog(t, T.STREET + 0.4, T.STREET + 1.6))]); }
  if (set === 'summit') { const sp = S(SUN.position.clone()); if (sp[2] < 1) hl.push([sp[0], sp[1], 900, '255,190,110', 0.65, 'rays']); hl.push([chest[0], chest[1], 230, '255,190,100', 0.3]); }
  for (const h of hl) { halo(h[0], h[1], h[2], h[3], h[4]); if (h[5] === 'rays') sunRays(h[0], h[1], 1, t, set === 'summit' ? Math.PI * 0.58 : Math.PI * 0.55); }
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set]; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  // destellos: la página que pasa y el oro que sube
  const gold = 0.35 * pulse(t, EV.page + 0.6, 0.25) + 0.3 * pulse(t, EV.manana + 1.2, 0.5) + 0.25 * pulse(t, EV.antes_end - 0.3, 0.4);
  if (gold > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,140,${Math.min(0.6, gold)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  vignette(set === 'summit' ? 0.35 : set === 'street' ? 0.45 : 0.62);
  // fundidos suaves a negro entre capítulos
  let bk = 0; for (const c of [T.BOOK, T.MOUNT, T.STREET, T.SUMMIT]) bk = Math.max(bk, 1 - smooth(prog(Math.abs(t - c), 0.0, 0.32)));
  bk = Math.max(bk, 1 - smooth(prog(t, 0, 0.6)), smooth(prog(t, T.END - 0.5, T.END)));
  if (bk > 0.01) { ctx.fillStyle = `rgba(2,2,4,${bk})`; ctx.fillRect(0, 0, W, H); }
  // rótulos: la hora del alba y el cierre
  if (set === 'street') { const a = win(t, T.STREET + 0.5, EV.actuar + 1.2, 0.5); titleCard('06:00', SAFE.top + 120, 96, a, T.STREET + 0.5, t); }
  if (t >= EV.guarda - 0.15) titleCard('GUARDA ESTE VIDEO.', SAFE.top + 200, 74, smooth(prog(t, EV.guarda - 0.15, EV.guarda + 0.35)) * (1 - smooth(prog(t, T.END - 0.45, T.END))), EV.guarda - 0.15, t);
  drawSub(t);
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SUBS = TL.subs; T.END = TL.duration;
  SUBS[SUBS.length - 1].t1 = Math.min(SUBS[SUBS.length - 1].t1, EV.voice_end + 0.5);
  buildPlans();
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  return { ok: 1 };
};
window.__dbg = () => ({ PL, camera, heroAt, scene, THREE, V3, EV, SUBS });
window.__ready = true;
