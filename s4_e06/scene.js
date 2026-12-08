// S4 E06 (ES) - "EL CEMENTERIO DEL TALENTO" - temporada 4, formato narrado cinematográfico, 100% original
// Sala oscura de tres monolitos fríos (TALENTO / EGO / ORGULLO) que se apagan; una chispa de oro en el pecho.
// Cementerio azul de estrellas apagadas; el EGO espera aplausos en su podio mientras él trabaja solo bajo un haz ámbar;
// el ORGULLO de brazos cruzados frente al muro y un mentor que tiende la escalera; la ventana de la fiesta,
// el taller a las 03:00 bajo la lluvia; la cuesta DIFÍCIL en la tormenta con fuego en el pecho;
// y la campana del PROMEDIO frente al pico dorado y un amanecer gigante.
// Stickman 2D de tinta a 12 fps sobre escenas Three.js a 30 fps. Noir Ámbar + Kintsugi + Azul Frío.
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
const HX = 0, GX = 60, EX = 120, DX = 150, WX = 180, UX = 240, OX = 300, LX = 360, NX = 420;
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

// suelos por los que se camina (perfiles en x)
// la pendiente DIFÍCIL (tormenta): sube recta y empinada
const SLP = [[-8, 0], [-3.2, 0], [6.5, 4.4], [12, 6.9]].map(([x, y]) => [LX + x, y]);
const SLP_Y = (x) => profY(SLP, x);
// el pico dorado sobre la curva: ladera de oro y rellano de la cima
const PKP = [[-9, -0.2], [-3.2, -0.2], [0.0, 1.55], [1.2, 1.55], [1.6, 1.1], [3.4, -1.2]].map(([x, y]) => [NX + x, y]);
const PK_Y = (x) => profY(PKP, x);
const PEAK_TOP = 1.55;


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

// ------------------------------------------------------------------ 1. sala oscura: tres monolitos azules fríos (TALENTO, EGO, ORGULLO)
const HALL = new THREE.Group(); scene.add(HALL);
function monoTex(word) {
  // piedra oscura pulida con la palabra grabada (mapa) y su brillo (mapa emisivo)
  const [c, g] = canvas(512, 1536), [e, ge] = canvas(512, 1536), r = mulberry32(word.length * 13);
  const gr = g.createLinearGradient(0, 0, 0, 1536); gr.addColorStop(0, '#1c2230'); gr.addColorStop(1, '#0c1018'); g.fillStyle = gr; g.fillRect(0, 0, 512, 1536);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '160,180,220'},${r() * 0.06})`; g.fillRect(r() * 512, r() * 1536, 1 + r() * 4, 1 + r() * 4); }
  for (let k = 0; k < 5; k++) { let x = r() * 512, y = r() * 1536; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (r() - 0.5) * 50; y += 30 + r() * 50; g.lineTo(x, y); } g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; g.stroke(); }
  ge.fillStyle = '#000'; ge.fillRect(0, 0, 512, 1536);
  const fs = word.length > 5 ? 92 : 120;
  for (const [ctx2, fill] of [[g, '#0a0e16'], [ge, '#ffffff']]) {
    ctx2.save(); ctx2.translate(256, 640); ctx2.font = `900 ${fs}px "DejaVu Sans", sans-serif`; ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle';
    ctx2.letterSpacing = '6px'; ctx2.fillStyle = fill; ctx2.fillText(word, 0, 0); ctx2.restore();
    ctx2.strokeStyle = fill === '#ffffff' ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.6)'; ctx2.lineWidth = 6;
    ctx2.strokeRect(40, 120, 432, 1300); ctx2.strokeRect(58, 138, 396, 1264);
  }
  return [cvTex(c), cvTex(e)];
}
const MONO = ['TALENTO', 'EGO', 'ORGULLO'].map((wd, i) => {
  const [map, em] = monoTex(wd), x = HX - 1.75 + i * 1.75, z = -2.7 - (i === 1 ? 0.45 : 0);
  const side = stdM('#141a26', { roughness: 0.35, metalness: 0.3 });
  const face = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: col('#6aa8ff'), emissiveIntensity: 1.6, roughness: 0.32, metalness: 0.25 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.05, 3.15, 0.55), [side, side, side, side, face, side]);
  m.position.set(x, 0.36 + 1.575, z); HALL.add(m);
  box(HALL, stdM('#10141e', { roughness: 0.4 }), x - 0.72, x + 0.72, 0.18, 0.36, z - 0.45, z + 0.45);             // pedestal
  // el tachón: una raya de luz que cruza la palabra y deja una cicatriz oscura
  const slash = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.06), new THREE.MeshBasicMaterial({ color: col('#ffe0b0'), transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
  slash.position.set(x, 0.36 + 3.15 * (1 - 640 / 1536), z + 0.281); slash.rotation.z = 0.16; slash.renderOrder = 3; HALL.add(slash);
  const glow = glowSprite(HALL, x, 2.1, z + 0.5, 3.4, '#4a88ff', 0.35);
  const L = plight(HALL, '#5a90ff', 6, 7, x, 2.0, z + 1.2, 1.4);
  return { m, face, slash, glow, L, x, z, word: wd };
});
// suelo pulido, escalinata, columnas a ambos lados, arcos al fondo, cadenas colgando, braseros apagados
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), stdM('#ffffff', { map: tiled(T_ROCK, 10, 10), color: col('#5a6680'), roughness: 0.22, metalness: 0.45 }));
  floor.rotation.x = -Math.PI / 2; HALL.add(floor);
  const stepM = stdM('#1a2030', { roughness: 0.5 });
  for (let k = 0; k < 3; k++) box(HALL, stepM, HX - 4.2 + k * 0.25, HX + 4.2 - k * 0.25, 0, 0.06 * (k + 1), -4.2 + k * 0.3, -1.85 - k * 0.12);
  const colM = stdM('#ffffff', { map: tiled(T_STONE, 1, 4), color: col('#4a5468'), roughness: 0.8 });
  for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) {
    const x = HX + sx * (3.6 + 0.15 * k), z = 1.5 - k * 2.6;
    cyl(HALL, colM, x, 0, 7.5, z, 0.32, 0.28, 16); box(HALL, stepM, x - 0.45, x + 0.45, 0, 0.3, z - 0.45, z + 0.45); box(HALL, stepM, x - 0.42, x + 0.42, 7.3, 7.6, z - 0.42, z + 0.42);
  }
  const archM = stdM('#20283a', { roughness: 0.8 });
  for (let k = -3; k <= 3; k++) {
    const x = HX + k * 2.6;
    box(HALL, archM, x - 1.3, x - 0.95, 0, 6.5, -9.5, -9.0); box(HALL, archM, x + 0.95, x + 1.3, 0, 6.5, -9.5, -9.0);
    const a = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.17, 8, 24, Math.PI), archM); a.position.set(x, 6.5, -9.25); HALL.add(a);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 6.5), basic(col('#16213a'), { transparent: true, opacity: 0.85 })); win.position.set(x, 3.25, -9.4); HALL.add(win);
  }
  box(HALL, archM, HX - 12, HX + 12, 7.6, 8.2, -10, 3);                                                         // vigas del techo
  for (let k = 0; k < 5; k++) box(HALL, stepM, HX - 12, HX + 12, 7.2, 7.6, -8 + k * 2.4, -7.7 + k * 2.4);
  const chainM = stdM('#3a4256', { metalness: 0.7, roughness: 0.35 });
  for (const [x, z, L] of [[-2.6, -1.0, 3.4], [2.7, -1.6, 2.9], [-3.1, -5.5, 4.2], [3.3, -6.0, 3.8], [0.9, -6.8, 4.6]])
    for (let i = 0; i < L / 0.16; i++) { const lk = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 6, 12), chainM); lk.position.set(HX + x, 7.6 - i * 0.16, z); lk.rotation.y = i % 2 ? Math.PI / 2 : 0; HALL.add(lk); }
  for (const x of [-2.9, 2.9]) {                                                                                 // braseros apagados delante
    cyl(HALL, metalM, HX + x, 0, 0.9, 0.2, 0.06, 0.06, 10); const bowl = cyl(HALL, metalM, HX + x, 0.9, 1.15, 0.2, 0.2, 0.32, 16);
    box(HALL, stdM('#0c0c10'), HX + x - 0.2, HX + x + 0.2, 1.08, 1.12, 0.0, 0.4);
  }
  // fragmentos de piedra caídos y polvo del suelo (primer plano)
  const r = mulberry32(23), rk = stdM('#2a3244', { roughness: 0.9 });
  for (let i = 0; i < 24; i++) { const s = 0.05 + r() * 0.16, m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rk); const x = HX + (r() - 0.5) * 7.5, z = -1.4 + r() * 4.2; if (Math.abs(x - HX) < 0.9 && z > 0.2) continue; m.position.set(x, s * 0.6, z); m.rotation.set(r() * 3, r() * 3, r() * 3); HALL.add(m); }
  fogPlane(HALL, HX, 0.9, -5.5, 22, 3.2, '#7a96d0', 0.35); fogPlane(HALL, HX, 0.6, -1.0, 16, 2.2, '#6a86c0', 0.18);
}
const HALL_SPOT = new THREE.SpotLight(col('#b8ccff'), 0, 16, 0.34, 0.6, 1.2); HALL_SPOT.position.set(HX + 0.3, 7.2, 2.4); HALL.add(HALL_SPOT); HALL.add(HALL_SPOT.target);

// ------------------------------------------------------------------ 2. cementerio azul frío entre la niebla: lápidas con estrellas apagadas
const CEM = new THREE.Group(); scene.add(CEM);
const EPITAPHS = [['TALENTO', 'DESPERDICIADO'], ['BRILLANTE', 'NUNCA EMPEZÓ'], ['TALENTO', 'DESPERDICIADO'], ['TENÍA EL DON', 'NUNCA LO USÓ'], ['GENIO', 'SIN OBRA'], ['TALENTO', 'DESPERDICIADO'], ['PROMETÍA', 'MUCHO']];
function tombTex(lines, seed) {
  const [c, g] = canvas(256, 358), r = mulberry32(seed);
  const gr = g.createLinearGradient(0, 0, 0, 358); gr.addColorStop(0, '#6a7690'); gr.addColorStop(1, '#3a4258'); g.fillStyle = gr; g.fillRect(0, 0, 256, 358);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.55 ? '10,14,24' : '200,215,240'},${r() * 0.1})`; g.fillRect(r() * 256, r() * 358, 1 + r() * 4, 1 + r() * 4); }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(40,70,60,${0.1 + r() * 0.2})`; g.beginPath(); g.arc(r() * 256, 300 + r() * 58, 6 + r() * 14, 0, 7); g.fill(); }    // musgo
  // estrella apagada (contorno gris con una grieta)
  g.save(); g.translate(128, 112); g.beginPath();
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 17 : 40; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  g.closePath(); g.fillStyle = 'rgba(20,26,40,0.55)'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(16,20,30,0.95)'; g.stroke();
  g.beginPath(); g.moveTo(-6, -30); g.lineTo(4, -8); g.lineTo(-4, 6); g.lineTo(8, 28); g.strokeStyle = 'rgba(150,165,190,0.7)'; g.lineWidth = 2; g.stroke(); g.restore();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((t, i) => {
    g.font = `900 ${t.length > 10 ? 25 : 30}px "DejaVu Sans", sans-serif`; g.letterSpacing = '2px';
    g.fillStyle = 'rgba(210,225,245,0.35)'; g.fillText(t, 129, 200 + i * 42); g.fillStyle = 'rgba(12,16,26,0.92)'; g.fillText(t, 128, 199 + i * 42);
  });
  g.strokeStyle = 'rgba(14,18,28,0.7)'; g.lineWidth = 3; g.strokeRect(22, 160, 212, 120);
  return cvTex(c);
}
const TOMB_T = EPITAPHS.map((l, i) => tombTex(l, 31 + i * 7));
const tombSide = stdM('#3e465c', { roughness: 0.92 });
function tomb(grp, x, z, h, seed, kind, rot = 0) {
  const r = mulberry32(seed), w = h * 0.68, d = 0.16, g = new THREE.Group();
  const front = new THREE.Shape(); front.moveTo(-w / 2, 0); front.lineTo(w / 2, 0);
  if (kind === 1) { front.lineTo(w / 2, h); front.lineTo(-w / 2, h); }
  else { front.lineTo(w / 2, h - w / 2); front.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); }
  front.closePath();
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(front, { depth: d, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }), tombSide); body.position.z = -d / 2; g.add(body);
  const tex = TOMB_T[Math.floor(r() * TOMB_T.length)].clone(); tex.needsUpdate = true; tex.repeat.set(1 / w, 1 / (w * 1.4)); tex.offset.set(0.5, 0);
  const deco = new THREE.Mesh(new THREE.ShapeGeometry(front, 12), stdM('#ffffff', { map: tex, roughness: 0.85 })); deco.position.z = d / 2 + 0.013; deco.scale.set(0.97, 0.97, 1); g.add(deco);
  box(g, tombSide, -w / 2 - 0.05, w / 2 + 0.05, -0.05, 0.06, -d / 2 - 0.08, d / 2 + 0.08);
  g.position.set(x, 0, z); g.rotation.set((r() - 0.5) * 0.08, rot + (r() - 0.5) * 0.25, (r() - 0.5) * 0.1); grp.add(g); return g;
}
function crossStone(grp, x, z, h, seed) {
  const r = mulberry32(seed), g = new THREE.Group();
  box(g, tombSide, -0.06, 0.06, 0, h, -0.06, 0.06); box(g, tombSide, -0.26, 0.26, h * 0.62, h * 0.74, -0.06, 0.06); box(g, tombSide, -0.2, 0.2, 0, 0.1, -0.16, 0.16);
  g.position.set(x, 0, z); g.rotation.set(0, (r() - 0.5) * 0.4, (r() - 0.5) * 0.14); grp.add(g);
}
function deadTree(grp, x, z, h, seed) {
  const r = mulberry32(seed), m = stdM('#1a1e28', { roughness: 1 });
  const branch = (a, dir, len, rad, depth) => {
    const b = a.clone().add(dir.clone().multiplyScalar(len)); rod(grp, m, a, b, rad, 6);
    if (depth > 0) for (let k = 0; k < 2 + (r() < 0.4 ? 1 : 0); k++) { const d2 = dir.clone().add(V3((r() - 0.5) * 1.3, 0.2 + r() * 0.5, (r() - 0.5) * 0.8)).normalize(); branch(b, d2, len * (0.55 + r() * 0.2), rad * 0.62, depth - 1); }
  };
  branch(V3(x, 0, z), V3(0, 1, 0), h * 0.45, 0.11, 4);
}
// layout: camino de grava en z = 0 por el que camina; hileras de lápidas detrás y algunas delante (primer plano)
const CEM_STONES = [];
{
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 40), stdM('#ffffff', { map: tiled(T_ROCK, 16, 10), color: col('#3a4a5a'), roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.set(GX, 0, -8); CEM.add(ground);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(40, 1.1), stdM('#ffffff', { map: tiled(T_STONE, 30, 1), color: col('#6a7488'), roughness: 0.95 })); path.rotation.x = -Math.PI / 2; path.position.set(GX, 0.004, 0); CEM.add(path);
  const r = mulberry32(77);
  const rows = [[-1.35, 1.3], [-2.6, 1.25], [-3.9, 1.35], [-5.3, 1.45], [-6.9, 1.5], [-8.6, 1.6], [1.55, 1.7], [2.9, 1.9]];
  rows.forEach(([z, sp], ri) => {
    for (let x = GX - 14 + r() * sp; x < GX + 16; x += sp * (0.8 + 0.45 * r())) {
      if (z > 0 && x > GX - 4.5 && x < GX + 2.5) continue;                                 // deja libre el primer plano donde camina
      const h = 0.75 + r() * 0.55, kind = r(), zz = z + (r() - 0.5) * 0.3, s = Math.floor(r() * 1000);
      if (kind < 0.16) crossStone(CEM, x, zz, h + 0.3, s); else CEM_STONES.push(tomb(CEM, x, zz, h, s, kind < 0.4 ? 1 : 0));
      if (r() < 0.5) grassTuft(CEM, x + (r() - 0.5) * 0.5, zz + 0.25, 0.2, '#2a3a40', s + 1);
    }
  });
  // la lápida del primer plano que se lee en "gente brillante"
  CEM_STONES.push(tomb(CEM, GX + 6.4, 1.0, 1.15, 5, 0, -0.18));
  // mausoleo con columnas y frontón; verja de hierro con puntas; árboles secos; farolas frías
  const mz = -10.5, mx = GX + 4.0, mM = stdM('#ffffff', { map: tiled(T_STONE, 3, 2), color: col('#56607a'), roughness: 0.9 });
  box(CEM, mM, mx - 2.2, mx + 2.2, 0, 0.35, mz - 1.6, mz + 1.6); box(CEM, mM, mx - 1.8, mx + 1.8, 0.35, 3.4, mz - 1.4, mz + 0.4);
  for (let k = 0; k < 4; k++) cyl(CEM, mM, mx - 1.5 + k * 1.0, 0.35, 3.4, mz + 1.15, 0.14, 0.12, 14);
  box(CEM, mM, mx - 2.0, mx + 2.0, 3.4, 3.7, mz - 1.5, mz + 1.5);
  const ped = new THREE.Shape(); ped.moveTo(-2.0, 0); ped.lineTo(2.0, 0); ped.lineTo(0, 0.9); ped.closePath();
  const pm = new THREE.Mesh(new THREE.ExtrudeGeometry(ped, { depth: 3.0, bevelEnabled: false }), mM); pm.position.set(mx, 3.7, mz - 1.5); CEM.add(pm);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.0), basic(col('#05070c'))); door.position.set(mx, 1.35, mz + 0.42); CEM.add(door);
  const ironM = stdM('#151922', { metalness: 0.7, roughness: 0.4 });
  for (let x = GX - 16; x < GX + 18; x += 0.22) { cyl(CEM, ironM, x, 0, 1.6, -12.4, 0.018, 0.018, 5); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 4), ironM); tip.position.set(x, 1.66, -12.4); CEM.add(tip); }
  box(CEM, ironM, GX - 16, GX + 18, 1.35, 1.39, -12.42, -12.38); box(CEM, ironM, GX - 16, GX + 18, 0.25, 0.29, -12.42, -12.38);
  for (const [x, z, h, s] of [[-7.5, -4.6, 4.8, 3], [9.5, -3.2, 5.6, 4], [-2.5, -9.6, 5.2, 5], [13, -7.5, 4.4, 6], [-11, -8.5, 5.0, 7]]) deadTree(CEM, GX + x, z, h, s);
  const lampM = stdM('#1a1e28', { metalness: 0.6, roughness: 0.4 });
  for (const lx of [-5.5, 1.8, 8.5]) {
    cyl(CEM, lampM, GX + lx, 0, 2.6, -0.85, 0.045, 0.045, 8);
    const g = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.2), basic(col('#a8c8ff'))); g.position.set(GX + lx, 2.72, -0.85); CEM.add(g);
    glowSprite(CEM, GX + lx, 2.72, -0.8, 1.6, '#7aa8ff', 0.5); plight(CEM, '#8ab0ff', 2.2, 6, GX + lx, 2.6, -0.6);
  }
  for (const [z, o, y] of [[-2.2, 0.32, 0.5], [-5.0, 0.4, 0.8], [-8.0, 0.45, 1.2], [-11.5, 0.5, 1.6], [2.0, 0.22, 0.3]]) fogPlane(CEM, GX, y, z, 40, 2.6 + y, '#8aa6d8', o);
}
// gotas de oro que deja al caminar (charquitos que se quedan encendidos)
const DROPS = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.09, 20), new THREE.MeshBasicMaterial({ map: SOFT, color: col('#ffbe58'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 4; CEM.add(m); return m; });

// ------------------------------------------------------------------ 3a. EGO: un teatrito vacío; la silueta azul en su podio espera aplausos de cuatro siluetas sentadas
const EGO_G = new THREE.Group(); scene.add(EGO_G);
const STAGE_Y = 0.55, POD_X = EX - 2.35, POD_Y = STAGE_Y + 0.32;
const AUD = [[EX + 0.05, 0.35], [EX + 0.85, -0.3], [EX + 1.65, 0.35], [EX + 2.45, -0.3]];       // butacas de las cuatro siluetas (x, z)
const SEAT_Y = 0.46;
function chair(grp, x, z, face = -1, c = '#2a3044') {
  // butaca de teatro: asiento, respaldo en el lado contrario a donde mira, patas y brazos
  const m = stdM(c, { roughness: 0.7 }), mm = metalM, bx = x - face * 0.23;
  box(grp, m, x - 0.24, x + 0.24, SEAT_Y - 0.06, SEAT_Y, z - 0.22, z + 0.22);
  box(grp, m, bx - 0.04, bx + 0.04, SEAT_Y, SEAT_Y + 0.55, z - 0.22, z + 0.22);
  for (const [lx, lz] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]]) box(grp, mm, x + lx - 0.02, x + lx + 0.02, 0, SEAT_Y - 0.06, z + lz - 0.02, z + lz + 0.02);
}
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), stdM('#ffffff', { map: tiled(T_WOOD, 8, 6), color: col('#4a4a5a'), roughness: 0.6 })); floor.rotation.x = -Math.PI / 2; floor.position.set(EX, 0, -2); EGO_G.add(floor);
  // escenario con tablas, candilejas y telón
  box(EGO_G, stdM('#ffffff', { map: tiled(T_WOOD, 3, 1), color: col('#5a4a44') }), EX - 6, EX - 1.15, 0, STAGE_Y, -4, 1.6);
  box(EGO_G, stdM('#1a1820'), EX - 1.2, EX - 1.12, 0, STAGE_Y, -4, 1.6);
  for (let z = -3.6; z < 1.6; z += 0.5) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), basic(col('#9ab8ff'))); b.position.set(EX - 1.2, STAGE_Y + 0.04, z); EGO_G.add(b); }
  const curM = stdM('#1c2440', { roughness: 0.9 });
  for (let k = 0; k < 22; k++) { const z = -3.9 + k * 0.26; cyl(EGO_G, curM, EX - 5.4 + 0.08 * Math.sin(k * 1.7), STAGE_Y, 5.2, z, 0.16, 0.16, 8); }
  for (const zz of [-3.9, 1.4]) for (let k = 0; k < 6; k++) cyl(EGO_G, curM, EX - 4.9 + k * 0.32, STAGE_Y, 5.2, zz, 0.15, 0.15, 8);
  box(EGO_G, stdM('#141a2c'), EX - 6, EX - 0.9, 5.2, 5.9, -4, 1.6);                                                 // bambalina
  // podio con la palabra EGO
  const pm = new THREE.MeshStandardMaterial({ map: labelTex([{ t: 'EGO', size: 150, y: 128, c: '#cfe0ff', sp: 10 }], 512, 256, { bg: '#20304e' }), emissive: col('#4a78d0'), emissiveIntensity: 0.25, roughness: 0.5 });
  const pod = box(EGO_G, stdM('#20304e'), POD_X - 0.42, POD_X + 0.42, STAGE_Y, POD_Y, -0.5, 0.5); pod.material = [stdM('#20304e'), pm, stdM('#2a3a5a'), stdM('#20304e'), stdM('#20304e'), stdM('#20304e')];
  // butacas: las cuatro ocupadas y filas vacías detrás
  for (const [x, z] of AUD) chair(EGO_G, x, z);
  for (let rI = 0; rI < 4; rI++) for (let k = 0; k < 5; k++) chair(EGO_G, EX + 3.6 + rI * 0.95, -2.6 + k * 0.78, -1, '#232838');
  // paredes, puerta de salida, cerchas con focos, cuerdas
  box(EGO_G, stdM('#ffffff', { map: tiled(T_WALL, 6, 2), color: col('#5a6070') }), EX - 7, EX + 9, 0, 6.5, -5.2, -4.9);
  const exit = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.32), basic(labelTex([{ t: 'SALIDA', size: 60, y: 64, c: '#9affb0' }], 256, 128, { bg: '#0a2a14' }))); exit.position.set(EX + 6.2, 2.9, -4.85); EGO_G.add(exit);
  box(EGO_G, stdM('#0a0c12'), EX + 5.7, EX + 6.7, 0, 2.4, -4.9, -4.85);
  const truss = stdM('#2a2e38', { metalness: 0.7, roughness: 0.4 });
  for (const z of [-0.4, 0.4]) rod(EGO_G, truss, V3(EX - 6, 5.6, z), V3(EX + 6, 5.6, z), 0.03);
  for (let x = EX - 5.5; x < EX + 6; x += 0.5) rod(EGO_G, truss, V3(x, 5.6, -0.4), V3(x + 0.25, 5.6, 0.4), 0.015);
  for (const fx of [-3.5, -2.0, 1.5]) { const f = cyl(EGO_G, metalM, EX + fx, 5.2, 5.55, 0, 0.12, 0.09, 12); f.rotation.z = 0.5; }
  fogPlane(EGO_G, EX, 1.4, -3.5, 16, 3, '#6a80c0', 0.25);
}
// cono del foco sobre el podio
const EGO_BEAM = new THREE.Mesh(new THREE.ConeGeometry(0.85, 4.6, 32, 1, true), new THREE.MeshBasicMaterial({ color: col('#9ab8ff'), transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
EGO_BEAM.position.set(POD_X + 0.1, POD_Y + 2.3, 0); EGO_BEAM.renderOrder = 4; EGO_G.add(EGO_BEAM);
const EGO_SPOT = new THREE.SpotLight(col('#a8c4ff'), 18, 9, 0.3, 0.5, 1.2); EGO_SPOT.position.set(POD_X + 0.4, 5.3, 0.3); EGO_SPOT.target.position.set(POD_X, POD_Y, 0); EGO_G.add(EGO_SPOT); EGO_G.add(EGO_SPOT.target);
const egoFill = plight(EGO_G, '#6a8ad0', 2.4, 8, EX + 1.2, 2.2, 1.6);

// ------------------------------------------------------------------ 3b. la mesa solitaria bajo un haz ámbar: trabaja concentrado, de espaldas al teatro
const DESK_G = new THREE.Group(); scene.add(DESK_G);
const STOOL_X = DX - 0.02, STOOL_Y = 0.52, DESK_X0 = DX + 0.5, DESK_X1 = DX + 1.75, DESK_TOP = 0.78;
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 16), stdM('#ffffff', { map: tiled(T_WOOD, 6, 4), color: col('#5a4a3e'), roughness: 0.65 })); floor.rotation.x = -Math.PI / 2; floor.position.set(DX, 0, -2); DESK_G.add(floor);
  // mesa: tablero, faldón trasero y patas en las cuatro esquinas (las de delante, fuera de sus rodillas)
  box(DESK_G, woodM, DESK_X0, DESK_X1, DESK_TOP - 0.05, DESK_TOP, -0.45, 0.42);
  box(DESK_G, darkWood, DESK_X0 + 0.05, DESK_X1 - 0.05, DESK_TOP - 0.2, DESK_TOP - 0.05, -0.43, -0.39);
  for (const [lx, lz] of [[DESK_X0 + 0.05, -0.4], [DESK_X1 - 0.05, -0.4], [DESK_X0 + 0.05, 0.37], [DESK_X1 - 0.05, 0.37]]) box(DESK_G, darkWood, lx - 0.03, lx + 0.03, 0, DESK_TOP - 0.05, lz - 0.03, lz + 0.03);
  // taburete
  cyl(DESK_G, darkWood, STOOL_X, STOOL_Y - 0.05, STOOL_Y, 0, 0.2, 0.2, 20);
  for (const a of [0.6, 2.7, 4.8]) rod(DESK_G, darkWood, V3(STOOL_X + 0.13 * Math.cos(a), STOOL_Y - 0.05, 0.13 * Math.sin(a)), V3(STOOL_X + 0.2 * Math.cos(a), 0, 0.2 * Math.sin(a)), 0.02, 6);
  // sobre la mesa: planos, cuaderno, libros apilados, taza, lápices, maqueta a medio hacer
  const paper = stdM('#e8dcc0', { roughness: 0.9 });
  box(DESK_G, paper, DESK_X0 + 0.12, DESK_X0 + 0.62, DESK_TOP, DESK_TOP + 0.004, -0.15, 0.22);
  box(DESK_G, stdM('#d8cba8'), DESK_X0 + 0.5, DESK_X0 + 0.9, DESK_TOP, DESK_TOP + 0.006, -0.32, 0.0).rotation.y = 0.2;
  const bc = ['#6a2a24', '#24405a', '#3a5a2a', '#5a4a24'];
  for (let k = 0; k < 4; k++) box(DESK_G, stdM(bc[k]), DESK_X1 - 0.45, DESK_X1 - 0.12, DESK_TOP + k * 0.06, DESK_TOP + (k + 1) * 0.06 - 0.005, -0.38, -0.12).rotation.y = (k - 1.5) * 0.08;
  cyl(DESK_G, stdM('#e8e4dc'), DESK_X1 - 0.3, DESK_TOP, DESK_TOP + 0.11, 0.2, 0.045, 0.045, 14);
  for (let k = 0; k < 3; k++) { const p = cyl(DESK_G, stdM(['#d8a030', '#3a6aa0', '#a03a2a'][k]), DESK_X0 + 0.8 + k * 0.05, DESK_TOP + 0.01, DESK_TOP + 0.016, 0.28, 0.006, 0.006, 6); p.rotation.x = Math.PI / 2; p.scale.y = 30; }
  const mq = stdM('#c8a46a', { roughness: 0.6 });
  for (let k = 0; k < 5; k++) box(DESK_G, mq, DESK_X0 + 0.95 + (k % 2) * 0.08, DESK_X0 + 1.07 + (k % 2) * 0.08, DESK_TOP + k * 0.05, DESK_TOP + (k + 1) * 0.05 - 0.004, -0.05, 0.07);
  // flexo y haz ámbar desde arriba
  const lampM = stdM('#1a1a1e', { metalness: 0.6, roughness: 0.4 });
  cyl(DESK_G, lampM, DESK_X1 - 0.15, DESK_TOP, DESK_TOP + 0.03, 0.3, 0.09, 0.09, 16);
  rod(DESK_G, lampM, V3(DESK_X1 - 0.15, DESK_TOP + 0.03, 0.3), V3(DESK_X1 - 0.3, DESK_TOP + 0.5, 0.25), 0.012);
  rod(DESK_G, lampM, V3(DESK_X1 - 0.3, DESK_TOP + 0.5, 0.25), V3(DESK_X0 + 0.75, DESK_TOP + 0.62, 0.12), 0.012);
  const sh = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 16, 1, true), stdM('#1a1a1e', { side: THREE.DoubleSide })); sh.position.set(DESK_X0 + 0.72, DESK_TOP + 0.56, 0.12); sh.rotation.z = -0.5; DESK_G.add(sh);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), basic(col('#ffe0a0'))); bulb.position.set(DESK_X0 + 0.7, DESK_TOP + 0.5, 0.12); DESK_G.add(bulb);
  // pared con corcho de bocetos, estantería y ventana de noche (detrás de la mesa)
  box(DESK_G, stdM('#ffffff', { map: tiled(T_WALL, 4, 2), color: col('#6a5a50') }), DX - 6, DX + 6, 0, 4.5, -2.4, -2.2);
  box(DESK_G, stdM('#8a6a44', { roughness: 0.9 }), DX + 0.3, DX + 2.0, 1.25, 2.25, -2.2, -2.16);
  const r = mulberry32(8);
  for (let k = 0; k < 9; k++) { const sk = box(DESK_G, stdM(r() < 0.5 ? '#ece0c4' : '#d4c6a0'), 0, 0.3, 0, 0.22, 0, 0.004); sk.position.set(DX + 0.5 + r() * 1.3, 1.4 + r() * 0.75, -2.15); sk.rotation.z = (r() - 0.5) * 0.2; }
  for (let s = 0; s < 3; s++) { box(DESK_G, darkWood, DX + 2.4, DX + 3.9, 0.6 + s * 0.6, 0.64 + s * 0.6, -2.2, -1.9); for (let k = 0; k < 9; k++) box(DESK_G, stdM(bc[k % 4]), DX + 2.45 + k * 0.15, DX + 2.57 + k * 0.15, 0.64 + s * 0.6, 0.64 + s * 0.6 + 0.24 + r() * 0.1, -2.18, -1.95); }
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), basic(col('#16203a'))); win.position.set(DX - 1.6, 2.0, -2.18); DESK_G.add(win);
  box(DESK_G, darkWood, DX - 2.25, DX - 0.95, 1.2, 1.25, -2.2, -2.05); box(DESK_G, darkWood, DX - 1.63, DX - 1.57, 1.25, 2.75, -2.19, -2.16); box(DESK_G, darkWood, DX - 2.2, DX - 1.0, 1.97, 2.03, -2.19, -2.16);
  // a su espalda, lejos: la puerta azul del teatro con las siluetas (él no mira atrás)
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), basic(col('#4a6ab8'), { transparent: true, opacity: 0.85 })); door.position.set(DX - 4.6, 1.2, -2.15); DESK_G.add(door);
  box(DESK_G, darkWood, DX - 5.35, DX - 3.85, 2.4, 2.5, -2.2, -2.1);
  fogPlane(DESK_G, DX, 1.2, -1.6, 12, 2.6, '#7a6a5a', 0.15);
}
const DESK_BEAM = new THREE.Mesh(new THREE.ConeGeometry(1.0, 4.2, 32, 1, true), new THREE.MeshBasicMaterial({ color: col('#ffb860'), transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
DESK_BEAM.position.set(DX + 0.55, 2.3, 0); DESK_BEAM.renderOrder = 4; DESK_G.add(DESK_BEAM);
const DESK_SPOT = new THREE.SpotLight(col('#ffbe70'), 26, 9, 0.38, 0.5, 1.3); DESK_SPOT.position.set(DX + 0.5, 4.4, 0.4); DESK_SPOT.target.position.set(DX + 0.6, 0.6, 0); DESK_G.add(DESK_SPOT); DESK_G.add(DESK_SPOT.target);
const deskLamp = plight(DESK_G, '#ffc070', 2.0, 3, DESK_X0 + 0.7, DESK_TOP + 0.45, 0.15);
const deskBlue = plight(DESK_G, '#5a7ad0', 2.0, 6, DX - 4.4, 1.4, -1.4);

// ------------------------------------------------------------------ 4. ORGULLO: un muro de piedra altísimo; un mentor iluminado le tiende una escalera de cuerda
const WALL_G = new THREE.Group(); scene.add(WALL_G);
const WALL_X = WX + 0.6, WALL_TOP = 4.6, LAD_X = WALL_X - 0.07, RUNG = 0.3;
const CAP = new THREE.Group(); WALL_G.add(CAP);                         // el último bloque, que cae con estruendo
{
  const sM = stdM('#ffffff', { map: tiled(T_STONE, 2, 3), color: col('#7a8296'), roughness: 0.95 });
  box(WALL_G, sM, WALL_X, WALL_X + 2.2, 0, WALL_TOP - 0.6, -3.4, 0.6);
  const cM = stdM('#ffffff', { map: tiled(T_STONE, 2, 1), color: col('#8a92a6'), roughness: 0.95 });
  box(CAP, cM, WALL_X, WALL_X + 2.2, WALL_TOP - 0.6, WALL_TOP, -3.4, 0.6);
  box(CAP, cM, WALL_X + 1.6, WALL_X + 2.2, WALL_TOP, WALL_TOP + 0.45, -3.4, 0.6);                                   // parapeto (el mentor queda delante)
  // grietas y musgo en la cara del muro (pegados, sin atravesar)
  const r = mulberry32(12), moss = stdM('#2a4a3a', { roughness: 1 });
  for (let i = 0; i < 26; i++) { const s = 0.06 + r() * 0.16, m = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 6), moss); m.scale.set(0.35, 1, 1); m.position.set(WALL_X - 0.02, r() * 1.2, -3.2 + r() * 3.6); WALL_G.add(m); }
  for (let i = 0; i < 18; i++) { const s = 0.06 + r() * 0.14, m = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 6), moss); m.scale.set(1, 0.7, 0.35); m.position.set(WALL_X + 0.1 + r() * 2.0, r() * 1.0, 0.62); WALL_G.add(m); }
  // suelo de tierra con piedras sueltas y hierba seca; el muro continúa a lo lejos
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), stdM('#ffffff', { map: tiled(T_ROCK, 12, 9), color: col('#4a5260'), roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.set(WX, 0, -6); WALL_G.add(gr);
  const rk = stdM('#3a4250', { roughness: 0.95 });
  for (let i = 0; i < 40; i++) { const s = 0.06 + r() * 0.22, x = WX - 7 + r() * 9, z = -5 + r() * 7; if (Math.abs(z) < 0.7 && x > WX - 4 && x < WALL_X) continue; if (z > -1.4 && z < -0.4 && Math.abs(x - (WX - 0.35)) < 0.5) continue; const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rk); m.position.set(x, s * 0.55, z); m.rotation.set(r() * 3, r() * 3, r() * 3); WALL_G.add(m); }
  for (let i = 0; i < 22; i++) { const x = WX - 7 + r() * 9, z = -4 + r() * 6; if (Math.abs(z) < 0.6 && x > WX - 4) continue; grassTuft(WALL_G, x, z, 0.3, '#4a4a3a', i + 400); }
  box(WALL_G, sM, WALL_X + 0.3, WALL_X + 2.4, 0, 6.5, -14, -6);                                                     // el muro sigue, enorme, al fondo
  box(WALL_G, sM, WX - 14, WX - 6, 0, 5.2, -12, -11);
  // antorcha en el muro y farol del mentor arriba
  const tM = stdM('#2a2018'); rod(WALL_G, tM, V3(WALL_X - 0.02, 2.2, -1.6), V3(WALL_X - 0.3, 2.6, -1.6), 0.03);
  glowSprite(WALL_G, WALL_X - 0.32, 2.72, -1.6, 0.7, '#ffa040', 0.75);
  fogPlane(WALL_G, WX - 2, 0.8, -6, 26, 3, '#7a90c8', 0.4); fogPlane(WALL_G, WX - 2, 2.5, -10, 30, 4, '#6a80b8', 0.45);
}
// escalera de cuerda que el mentor deja caer por la cara del muro (dos cuerdas + peldaños de madera)
const LADDER = new THREE.Group(); WALL_G.add(LADDER);
const RUNGS = [];
{
  const ropeM = stdM('#a88a5a', { roughness: 0.9 }), rungM = stdM('#6a4a2a', { roughness: 0.8 });
  for (const z of [-0.24, 0.24]) { const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, WALL_TOP, 6), ropeM); rp.position.set(0, -WALL_TOP / 2, z); LADDER.add(rp); }
  for (let y = RUNG * 0.5; y < WALL_TOP - 0.1; y += RUNG) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 8), rungM); m.rotation.x = Math.PI / 2; m.position.set(0, -WALL_TOP + y, 0); LADDER.add(m); RUNGS.push(y); }
  LADDER.position.set(LAD_X, WALL_TOP, 0);
  // ganchos sobre el borde
  for (const z of [-0.24, 0.24]) rod(LADDER, metalM, V3(0, 0, z), V3(0.18, 0.05, z), 0.015);
}
const LANTERN = new THREE.Group(); WALL_G.add(LANTERN);
{ const m = stdM('#2a2018', { metalness: 0.5 }); box(LANTERN, m, -0.08, 0.08, 0, 0.02, -0.08, 0.08); box(LANTERN, m, -0.08, 0.08, 0.24, 0.26, -0.08, 0.08); const gl = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.22, 0.13), basic(col('#ffd890'))); gl.position.y = 0.13; LANTERN.add(gl); glowSprite(LANTERN, 0, 0.13, 0.1, 1.6, '#ffb860', 0.7); }
const wallMentorL = plight(WALL_G, '#ffc070', 0, 7, WALL_X + 0.9, WALL_TOP + 1.3, 0.8);
const wallMoon = plight(WALL_G, '#8ab0ff', 3.0, 14, WX - 4, 5, 4);
const ORG_X = WX - 0.45, ORG_Z = -0.95;                                  // ORGULLO, brazos cruzados, mirando el muro
const ORG_TAG = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.32), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'ORGULLO', size: 84, y: 64, c: '#bcd4ff', sp: 8, shadow: 'rgba(90,150,255,0.9)', blur: 24 }], 512, 128), transparent: true, depthWrite: false, toneMapped: false }));
ORG_TAG.position.set(ORG_X, 2.25, ORG_Z); ORG_TAG.renderOrder = 6; WALL_G.add(ORG_TAG);

// ------------------------------------------------------------------ 5a. calle de noche: pasa de largo la MOTIVACIÓN apagada, el PLAN PERFECTO, los que dicen "pierdes el tiempo" y la ventana azul de la fiesta
function facadeTex(seed, cols, floors, base) {
  const W0 = 512, H0 = 128 * floors + 160, r = mulberry32(seed);
  const [c, g] = canvas(W0, H0), [ce, ge] = canvas(W0, H0);
  g.fillStyle = base; g.fillRect(0, 0, W0, H0); ge.fillStyle = '#000'; ge.fillRect(0, 0, W0, H0);
  for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.05})`; g.fillRect(r() * W0, r() * H0, 2 + r() * 6, 2 + r() * 6); }
  const cw = W0 / cols;
  for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
    const x = k * cw + cw * 0.22, y = 26 + f * 128, w = cw * 0.56, h = 84, lit = r() < 0.2;
    g.fillStyle = '#12161e'; g.fillRect(x - 5, y - 5, w + 10, h + 10);
    g.fillStyle = lit ? '#e8c890' : '#1e2638'; g.fillRect(x, y, w, h);
    if (lit) { ge.fillStyle = '#c89a60'; ge.fillRect(x, y, w, h); }
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillRect(x, y + h * 0.45, w, 4);
  }
  const yS = H0 - 160;
  g.fillStyle = '#181c24'; g.fillRect(0, yS, W0, 160);
  g.fillStyle = '#3a404a'; g.fillRect(24, yS + 20, W0 - 48, 140);
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 3; for (let y = yS + 28; y < H0; y += 12) { g.beginPath(); g.moveTo(24, y); g.lineTo(W0 - 24, y); g.stroke(); }
  return [cvTex(c), cvTex(ce), H0 / W0];
}
const CITY = new THREE.Group(); scene.add(CITY);
const FAC_Z = -2.2;                                                       // fachadas
const SIGN_MOT = UX - 2.6, SIGN_PLAN = UX - 0.2, CROWD_X = UX + 2.0, PARTY_X = UX + 4.6;
{
  const r = mulberry32(29), cols = ['#3a3e4a', '#34404e', '#40404a', '#363a46', '#3e3a48'];
  let x = UX - 16, i = 0;
  while (x < UX + 18) {
    const w = 3.0 + r() * 2.0, fl = 3 + Math.floor(r() * 3);
    const [map, em, asp] = facadeTex(90 + i, Math.round(w / 1.2), fl, cols[i % cols.length]);
    const h = w * asp, M = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: col('#ffffff'), emissiveIntensity: 0.9, roughness: 0.8 });
    const b = box(CITY, M, x, x + w, 0, h, -9, FAC_Z); b.material = [stdM(cols[i % cols.length]), stdM(cols[i % cols.length]), stdM('#22242c'), stdM('#22242c'), M, M];
    box(CITY, stdM('#22262e'), x - 0.05, x + w + 0.05, h, h + 0.16, FAC_Z - 0.15, FAC_Z + 0.15);
    x += w + 0.04; i++;
  }
  // acera, bordillo, calzada mojada, farolas, cables, alcantarillas y charcos
  const side = new THREE.Mesh(new THREE.PlaneGeometry(36, 3.1), stdM('#ffffff', { map: tiled(T_STONE, 30, 3), color: col('#50586a'), roughness: 0.35, metalness: 0.35 })); side.rotation.x = -Math.PI / 2; side.position.set(UX, 0.001, -0.65); CITY.add(side);
  box(CITY, stdM('#3a3e48'), UX - 18, UX + 18, 0, 0.12, 0.9, 1.05);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(36, 8), stdM('#1a1e26', { roughness: 0.25, metalness: 0.5 })); road.rotation.x = -Math.PI / 2; road.position.set(UX, -0.02, 5); CITY.add(road);
  for (let k = -16; k < 18; k += 3) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.12), basic(col('#8a8a7a'))); ln.rotation.x = -Math.PI / 2; ln.position.set(UX + k, -0.01, 4.2); CITY.add(ln); }
  const lampM = stdM('#1a1e26', { metalness: 0.6, roughness: 0.4 });
  for (const lx of [-7.5, -1.4, 4.0, 10]) { cyl(CITY, lampM, UX + lx, 0, 4.2, 0.75, 0.05, 0.06, 10); rod(CITY, lampM, V3(UX + lx, 4.2, 0.75), V3(UX + lx, 4.4, 0.2), 0.03); const l = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), basic(col('#c8d8ff'))); l.position.set(UX + lx, 4.3, 0.15); CITY.add(l); glowSprite(CITY, UX + lx, 4.3, 0.2, 1.8, '#9ab8ff', 0.4); }
  for (const z of [0.8, -1.0]) { const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 36, 4), metalM); cb.rotation.z = Math.PI / 2; cb.position.set(UX, 5.8 + z * 0.2, z - 1.2); CITY.add(cb); }
  for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(0.25 + r() * 0.35, 20), stdM('#2a3448', { roughness: 0.05, metalness: 0.8 })); p.rotation.x = -Math.PI / 2; p.scale.y = 0.5; p.position.set(UX - 10 + r() * 20, 0.004, -1.6 + r() * 2.2); CITY.add(p); }
  // escaparate del gimnasio con su neón MOTIVACIÓN (que se apaga)
  box(CITY, stdM('#10141c'), SIGN_MOT - 1.3, SIGN_MOT + 1.3, 0, 2.3, FAC_Z, FAC_Z + 0.05);
  const gymWin = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.6), basic(col('#202a40'))); gymWin.position.set(SIGN_MOT, 1.0, FAC_Z + 0.06); CITY.add(gymWin);
  for (let k = 0; k < 3; k++) { const bar = cyl(CITY, metalM, SIGN_MOT - 0.7 + k * 0.7, 0.7, 0.72, FAC_Z - 0.3, 0.02, 0.02, 6); bar.rotation.x = Math.PI / 2; bar.scale.y = 25; }
  // cartel del PLAN PERFECTO (plano azul con cuadrícula, impecable, sin estrenar)
  const planTex = (() => { const [c, g] = canvas(512, 640); g.fillStyle = '#1e3a6a'; g.fillRect(0, 0, 512, 640); g.strokeStyle = 'rgba(200,220,255,0.18)'; g.lineWidth = 2; for (let k = 0; k < 512; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 640); g.stroke(); } for (let k = 0; k < 640; k += 32) { g.beginPath(); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
    g.strokeStyle = 'rgba(230,240,255,0.85)'; g.lineWidth = 4; g.strokeRect(90, 230, 330, 250); g.beginPath(); g.moveTo(90, 230); g.lineTo(255, 140); g.lineTo(420, 230); g.stroke(); g.strokeRect(220, 380, 70, 100); g.strokeRect(130, 280, 60, 50); g.strokeRect(330, 280, 60, 50);
    g.font = '900 56px "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.fillStyle = '#eaf2ff'; g.fillText('PLAN', 256, 560); g.fillText('PERFECTO', 256, 615); g.font = '700 24px "DejaVu Sans", sans-serif'; g.fillText('PASO 1 DE 347', 256, 70); return cvTex(c); })();
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.56), stdM('#ffffff', { map: planTex, emissive: col('#2a4a8a'), emissiveIntensity: 0.35 })); pl.position.set(SIGN_PLAN, 1.75, FAC_Z + 0.05); CITY.add(pl);
  box(CITY, stdM('#2a2e38'), SIGN_PLAN - 0.68, SIGN_PLAN + 0.68, 0.94, 2.56, FAC_Z, FAC_Z + 0.04);
  // portal donde los que se burlan señalan su reloj
  box(CITY, stdM('#0c0e14'), CROWD_X - 1.1, CROWD_X + 1.1, 0, 2.5, FAC_Z, FAC_Z + 0.04);
  box(CITY, stdM('#2a2e38'), CROWD_X - 1.3, CROWD_X + 1.3, 2.5, 2.7, FAC_Z - 0.1, FAC_Z + 0.35);
  // la fiesta: ventanal azul con siluetas bailando (detrás del cristal) y su música que no escucha
  box(CITY, stdM('#141822'), PARTY_X - 1.6, PARTY_X + 1.6, 0.3, 2.6, FAC_Z, FAC_Z + 0.04);
  box(CITY, stdM('#2a2e38'), PARTY_X - 1.65, PARTY_X + 1.65, 0.25, 0.35, FAC_Z, FAC_Z + 0.25);
  fogPlane(CITY, UX, 1.0, -1.7, 30, 2.4, '#6a7aa8', 0.16);
}
const NEON = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.5), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'MOTIVACIÓN', size: 92, y: 64, c: '#ffffff', sp: 4, shadow: 'rgba(120,200,255,1)', blur: 22 }], 1024, 128), color: col('#8ad0ff'), transparent: true, depthWrite: false, toneMapped: false }));
NEON.position.set(SIGN_MOT, 2.62, FAC_Z + 0.08); NEON.renderOrder = 5; CITY.add(NEON);
const NEON_L = plight(CITY, '#7ac0ff', 3.0, 5, SIGN_MOT, 2.4, -1.2);
const PARTY_WIN = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.0), new THREE.MeshBasicMaterial({ color: col('#3a6aff'), transparent: true, opacity: 0.9, toneMapped: false })); PARTY_WIN.position.set(PARTY_X, 1.45, FAC_Z + 0.06); CITY.add(PARTY_WIN);
const PARTY_L = plight(CITY, '#4a7aff', 5, 7, PARTY_X, 1.6, -1.0);
const PARTY_FRAME = []; for (const dx of [-1.0, 0, 1.0]) PARTY_FRAME.push(box(CITY, stdM('#141822'), PARTY_X + dx - 0.03, PARTY_X + dx + 0.03, 0.45, 2.45, FAC_Z + 0.06, FAC_Z + 0.1));
const cityLamps = [-7.5, -1.4, 4.0, 10].map((lx) => plight(CITY, '#a8c0ff', 2.6, 7, UX + lx, 4.0, 0.3));

// ------------------------------------------------------------------ 5b. taller a las 03:00 bajo la lluvia: trabaja sin parar; en "Y siguen" prende la fragua
const SHOP = new THREE.Group(); scene.add(SHOP);
const BENCH_X0 = OX + 0.55, BENCH_X1 = OX + 2.4, BENCH_TOP = 0.92, ANVIL_X = OX + 0.95, FORGE_X = OX - 1.55;
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(20, 14), stdM('#ffffff', { map: tiled(T_STONE, 8, 6), color: col('#3e4048'), roughness: 0.7, metalness: 0.15 })); fl.rotation.x = -Math.PI / 2; fl.position.set(OX, 0, -2); SHOP.add(fl);
  const wM = stdM('#ffffff', { map: tiled(T_WALL, 4, 2), color: col('#5a5048') });
  box(SHOP, wM, OX - 6, OX + 6, 0, 4.2, -2.6, -2.4);
  // banco de trabajo con tornillo, piezas, herramientas colgadas en un panel
  box(SHOP, woodM, BENCH_X0, BENCH_X1, BENCH_TOP - 0.07, BENCH_TOP, -0.5, 0.45);
  for (const [lx, lz] of [[BENCH_X0 + 0.06, -0.44], [BENCH_X1 - 0.06, -0.44], [BENCH_X0 + 0.06, 0.39], [BENCH_X1 - 0.06, 0.39]]) box(SHOP, darkWood, lx - 0.04, lx + 0.04, 0, BENCH_TOP - 0.07, lz - 0.04, lz + 0.04);
  box(SHOP, darkWood, BENCH_X0 + 0.1, BENCH_X1 - 0.1, 0.18, 0.22, -0.44, 0.4);
  box(SHOP, metalM, ANVIL_X - 0.2, ANVIL_X + 0.22, BENCH_TOP, BENCH_TOP + 0.05, -0.12, 0.12); box(SHOP, metalM, ANVIL_X - 0.08, ANVIL_X + 0.1, BENCH_TOP + 0.05, BENCH_TOP + 0.13, -0.08, 0.08); box(SHOP, metalM, ANVIL_X - 0.28, ANVIL_X + 0.3, BENCH_TOP + 0.13, BENCH_TOP + 0.2, -0.1, 0.1);
  const r = mulberry32(51);
  for (let i = 0; i < 7; i++) box(SHOP, stdM(r() < 0.5 ? '#8a6a44' : '#5a6070'), BENCH_X0 + 0.7 + r() * 1.0, BENCH_X0 + 0.8 + r() * 1.0, BENCH_TOP, BENCH_TOP + 0.04 + r() * 0.08, -0.4 + r() * 0.3, -0.3 + r() * 0.3);
  box(SHOP, stdM('#6a5a44'), OX - 0.4, OX + 3.0, 1.25, 2.6, -2.4, -2.36);
  for (let i = 0; i < 10; i++) { const tx = OX - 0.2 + i * 0.3; rod(SHOP, metalM, V3(tx, 2.45, -2.33), V3(tx + (r() - 0.5) * 0.06, 1.75 + r() * 0.4, -2.33), 0.018, 6); }
  // reloj de pared 03:00
  const clk = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.48), basic(ledTex([['03:00', 512, 192, 280]], 1024, 384, '255,90,70'))); clk.position.set(OX + 1.5, 3.25, -2.36); SHOP.add(clk);
  box(SHOP, stdM('#1a1a1e'), OX + 0.85, OX + 2.15, 2.97, 3.53, -2.4, -2.37);
  // portón abierto a la lluvia (derecha), con el callejón mojado y una farola
  box(SHOP, wM, OX + 3.2, OX + 3.4, 0, 4.2, -2.4, 2.0); box(SHOP, wM, OX + 3.2, OX + 6, 3.2, 4.2, -2.4, -2.2);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), basic(col('#16203a'))); outside.position.set(OX + 6.2, 1.8, -4.5); SHOP.add(outside);
  const ally = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), stdM('#1a2030', { roughness: 0.15, metalness: 0.6 })); ally.rotation.x = -Math.PI / 2; ally.position.set(OX + 7.5, 0.002, -2); SHOP.add(ally);
  cyl(SHOP, metalM, OX + 6.5, 0, 3.6, -3.2, 0.05, 0.05, 8); glowSprite(SHOP, OX + 6.5, 3.65, -3.1, 1.4, '#9ab8ff', 0.5);
  // fragua / brasero de hierro (izquierda), apagado hasta "Y siguen"
  cyl(SHOP, stdM('#2a2622', { metalness: 0.5, roughness: 0.6 }), FORGE_X, 0, 0.8, -0.6, 0.55, 0.45, 18);
  cyl(SHOP, stdM('#1a1614'), FORGE_X, 0.8, 0.84, -0.6, 0.5, 0.5, 18);
  const coalM = stdM('#2a1a12', { emissive: col('#ff5a10'), emissiveIntensity: 0 }); SHOP.userData.coal = coalM;
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.07 + r() * 0.05, 0), coalM); m.position.set(FORGE_X + (r() - 0.5) * 0.7, 0.86, -0.6 + (r() - 0.5) * 0.7); SHOP.add(m); }
  cyl(SHOP, metalM, FORGE_X, 2.6, 4.2, -0.6, 0.2, 0.25, 12); const hood = cyl(SHOP, metalM, FORGE_X, 2.1, 2.6, -0.6, 0.75, 0.22, 16);
  // goteras: cubo bajo una gotera y charco
  cyl(SHOP, stdM('#4a5a6a', { metalness: 0.6 }), OX - 3.2, 0, 0.35, 0.4, 0.16, 0.19, 14);
  fogPlane(SHOP, OX, 1.2, -1.9, 14, 2.6, '#8a7a6a', 0.12);
}
const FIRE = new THREE.Group(); SHOP.add(FIRE);
const FLAMES = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.12 + (i % 3) * 0.04, 0.6, 10, 1, true), new THREE.MeshBasicMaterial({ color: col(i % 2 ? '#ffb040' : '#ff7a20'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.renderOrder = 6; FIRE.add(m); return m; });
const FIRE_GLOW = glowSprite(SHOP, FORGE_X, 1.2, -0.4, 3.2, '#ff8a30', 0);
const fireL = plight(SHOP, '#ff9040', 0, 9, FORGE_X, 1.4, 0.0);
const shopBench = plight(SHOP, '#ffc070', 1.8, 5, BENCH_X0 + 0.7, 2.2, 0.6);
const shopRain = plight(SHOP, '#7a9ad0', 2.6, 9, OX + 4.2, 2.5, 0.5);

// ------------------------------------------------------------------ 6. la pendiente DIFÍCIL bajo la tormenta: los demás se detienen y bajan; él enciende su fuego y sigue
const SLOPE_G = new THREE.Group(); scene.add(SLOPE_G);
{
  const rkM = stdM('#ffffff', { map: tiled(T_ROCK, 6, 3), color: col('#5a6478'), roughness: 0.95 });
  profileSolid(SLOPE_G, SLP, -3, -3.2, 1.7, rkM);
  // camino marcado sobre la ladera (franja más clara por donde se sube)
  for (let i = 1; i < SLP.length; i++) {
    const [x0, y0] = SLP[i - 1], [x1, y1] = SLP[i], L = Math.hypot(x1 - x0, y1 - y0);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 1.3), stdM('#ffffff', { map: tiled(T_STONE, Math.ceil(L), 1), color: col('#6e7488'), roughness: 0.9 }));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2 + 0.006, 0.05); m.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), Math.atan2(y1 - y0, x1 - x0)));
    SLOPE_G.add(m);
  }
  // rocas y arbustos secos fuera de la línea de subida (z = 0)
  const r = mulberry32(61), bM = stdM('#46506a', { roughness: 0.95 });
  for (let i = 0; i < 46; i++) {
    const x = LX - 7 + r() * 18, z = r() < 0.5 ? -2.9 + r() * 1.9 : 0.85 + r() * 0.8, s = 0.12 + r() * 0.42;
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), bM); m.position.set(x, SLP_Y(x) + s * 0.4, z); m.rotation.set(r() * 3, r() * 3, r() * 3); m.scale.y = 0.7; SLOPE_G.add(m);
  }
  for (let i = 0; i < 26; i++) { const x = LX - 7 + r() * 17, z = r() < 0.5 ? -2.6 + r() * 1.6 : 0.8 + r() * 0.7; grassTuft(SLOPE_G, x, z, 0.32, '#4a4a40', i + 700, SLP_Y(x)); }
  // postes de ruta con banderines rasgados (a un lado del camino)
  const poleM = stdM('#3a2e22');
  for (const px of [-1.0, 2.2, 5.4, 8.6]) { const x = LX + px, y = SLP_Y(x); cyl(SLOPE_G, poleM, x, y, y + 1.5, -0.95, 0.03, 0.03, 6); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.2), stdM('#a03a2a', { side: THREE.DoubleSide })); f.position.set(x + 0.22, y + 1.36, -0.95); f.userData.base = f.position.clone(); SLOPE_G.add(f); SLOPE_G.userData.flags = (SLOPE_G.userData.flags || []).concat([f]); }
  // acantilados lejanos, otra ladera detrás, niebla
  const far = stdM('#2a3248', { roughness: 1 });
  profileSolid(SLOPE_G, [[LX - 20, 0], [LX - 8, 3], [LX + 2, 8], [LX + 9, 11.5], [LX + 22, 13]], -2, -16, -9, far);
  profileSolid(SLOPE_G, [[LX - 26, 1], [LX - 12, 7], [LX - 4, 5.5], [LX + 6, 12], [LX + 25, 16]], -2, -30, -24, stdM('#222840', { roughness: 1 }));
  fogPlane(SLOPE_G, LX + 2, 2.0, -6, 34, 5, '#7a88b0', 0.4); fogPlane(SLOPE_G, LX + 2, 5.0, -18, 44, 8, '#6a78a0', 0.5);
}
// letrero de madera DIFÍCIL al pie de la pendiente
const SIGN_X = LX - 3.9;
{
  const wM = stdM('#4a3424', { roughness: 0.85 });
  cyl(SLOPE_G, wM, SIGN_X, 0, 1.9, -0.95, 0.05, 0.05, 8);
  const plank = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.42, 0.06), [wM, wM, wM, wM, stdM('#ffffff', { map: labelTex([{ t: 'DIFÍCIL', size: 120, y: 96, c: '#f2e6d0', sp: 10, stroke: '#2a1a0e', lw: 10 }], 640, 192, { bg: '#5a3e28' }), roughness: 0.8 }), wM]);
  plank.position.set(SIGN_X + 0.05, 1.6, -0.9); plank.rotation.z = -0.05; SLOPE_G.add(plank);
}
const slopeFlash = plight(SLOPE_G, '#c8d8ff', 0, 60, LX + 2, 14, 6, 0.6);
const slopeMoon = plight(SLOPE_G, '#8aa4e0', 2.6, 18, LX - 4, 7, 5, 1.2);
const slopeFire = plight(SLOPE_G, '#ff9a40', 0, 6, LX, 1, 0.6);
// rayo: un trazo quebrado entre las nubes que aparece en los golpes de tormenta
const BOLT = (() => {
  const r = mulberry32(5), P = []; let x = 0, y = 0;
  for (let i = 0; i < 14; i++) { const nx = x + (r() - 0.5) * 1.6, ny = y - 1.0 - r() * 0.6; P.push(x, y, 0, nx, ny, 0); x = nx; y = ny; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: col('#e8f0ff'), transparent: true, opacity: 0, toneMapped: false, fog: false })); m.position.set(LX + 7, 20, -20); m.renderOrder = -2; SLOPE_G.add(m); return m;
})();

// ------------------------------------------------------------------ 7. la campana de Gauss luminosa (PROMEDIO) llena de siluetas grises; él, en su pico dorado, más alto
const GAUSS_G = new THREE.Group(); scene.add(GAUSS_G);
const BELL_X = NX - 9, BELL_Z = -26, BELL_A = 6.5, BELL_S = 4.6;
const bellY = (x) => BELL_A * Math.exp(-((x - BELL_X) ** 2) / (2 * BELL_S * BELL_S));
const PEAK = new THREE.Group(); GAUSS_G.add(PEAK);                       // su pico dorado (sube con los pulsos)
{
  // suelo: llanura gris con una rejilla fina; eje y marcas de la gráfica
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(140, 90), stdM('#4a4650', { roughness: 0.95 })); gr.rotation.x = -Math.PI / 2; gr.position.set(NX - 6, -1.2, -30); GAUSS_G.add(gr);
  const grid = new THREE.GridHelper(120, 60, col('#8a8090'), col('#5a5462')); grid.position.set(NX - 6, -1.19, -30); grid.material.transparent = true; grid.material.opacity = 0.25; GAUSS_G.add(grid);
  // la curva: tubo luminoso + relleno translúcido + línea del promedio y rótulo
  const pts = []; for (let x = BELL_X - 17; x <= BELL_X + 17; x += 0.25) pts.push(V3(x, -1.2 + bellY(x), BELL_Z));
  const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, 0.09, 8), basic(col('#c8d4f0'))); GAUSS_G.add(tube);
  glowSprite(GAUSS_G, BELL_X, -1.2 + BELL_A, BELL_Z + 0.2, 9, '#a8b8e0', 0.35);
  const sh = new THREE.Shape(); sh.moveTo(BELL_X - 17, 0); for (const p of pts) sh.lineTo(p.x, p.y + 1.2); sh.lineTo(BELL_X + 17, 0); sh.closePath();
  const fill = new THREE.Mesh(new THREE.ShapeGeometry(sh, 64), new THREE.MeshBasicMaterial({ color: col('#7a88aa'), transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  fill.position.set(0, -1.2, BELL_Z - 0.05); fill.renderOrder = 2; GAUSS_G.add(fill);
  for (let k = -3; k <= 3; k++) { const x = BELL_X + k * BELL_S, h = bellY(x); const ln = new THREE.Mesh(new THREE.PlaneGeometry(0.05, h), basic(col(k === 0 ? '#e0e6f6' : '#8a94b0'), { transparent: true, opacity: k === 0 ? 0.7 : 0.35 })); ln.position.set(x, -1.2 + h / 2, BELL_Z + 0.02); GAUSS_G.add(ln); }
  const axis = new THREE.Mesh(new THREE.PlaneGeometry(38, 0.08), basic(col('#c8d0e8'))); axis.position.set(BELL_X, -1.15, BELL_Z + 0.05); GAUSS_G.add(axis);
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.3), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'PROMEDIO', size: 120, y: 96, c: '#dfe6f6', sp: 14, shadow: 'rgba(150,170,220,0.9)', blur: 26 }], 1024, 192), transparent: true, depthWrite: false, toneMapped: false }));
  tag.position.set(BELL_X, -1.2 + BELL_A + 1.3, BELL_Z + 0.1); tag.renderOrder = 3; GAUSS_G.add(tag);
  // pico dorado: roca con vetas de oro y sendero brillante; baja muy por debajo del suelo para poder subir sin despegarse
  const gM = new THREE.MeshStandardMaterial({ map: tiled(T_GOLD, 3, 2), color: col('#c89048'), emissive: col('#7a4410'), emissiveIntensity: 0.35, roughness: 0.45, metalness: 0.55 });
  profileSolid(PEAK, PKP.map(([x, y]) => [x, y]), -9, -1.6, 1.2, gM);
  for (let i = 1; i < PKP.length; i++) {
    const [x0, y0] = PKP[i - 1], [x1, y1] = PKP[i], L = Math.hypot(x1 - x0, y1 - y0);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.7), new THREE.MeshBasicMaterial({ map: SOFT, color: col('#ffd070'), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2 + 0.01, 0.0);
    m.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), Math.atan2(y1 - y0, x1 - x0)));
    m.renderOrder = 3; PEAK.add(m);
  }
  const r = mulberry32(91), cr = new THREE.MeshStandardMaterial({ color: col('#ffd890'), emissive: col('#ffb040'), emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.4 });
  for (let i = 0; i < 18; i++) { const x = NX - 4 + r() * 7, z = r() < 0.5 ? -1.5 + r() * 0.8 : 0.5 + r() * 0.6, s = 0.08 + r() * 0.18; if (Math.abs(z) < 0.45) continue; const m = new THREE.Mesh(new THREE.OctahedronGeometry(s, 0), cr); m.position.set(x, PK_Y(x) + s * 0.3, z); m.rotation.set(r(), r(), r()); PEAK.add(m); }
  // otras colinas grises bajas (lo normal) y mar de nubes ámbar al fondo
  const hM = stdM('#5a5260', { roughness: 1 });
  profileSolid(GAUSS_G, [[NX - 40, -1.2], [NX - 30, 0.8], [NX - 22, -0.2], [NX - 14, 1.0], [NX - 6, -0.4], [NX + 4, 0.6], [NX + 14, -0.6], [NX + 30, 0.4]], -3, -48, -40, hM);
  fogPlane(GAUSS_G, NX - 6, 0.6, -18, 70, 4, '#e8b088', 0.45); fogPlane(GAUSS_G, NX - 6, 1.2, -36, 90, 6, '#f0c090', 0.55);
}
const RINGS = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 64), new THREE.MeshBasicMaterial({ color: col('#ffd080'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.renderOrder = 5; GAUSS_G.add(m); return m; });
const gKey = new THREE.DirectionalLight(col('#ffc890'), 0); gKey.position.set(NX + 12, 6, -14); gKey.target.position.set(NX, 0, 0); GAUSS_G.add(gKey); GAUSS_G.add(gKey.target);
const gHero = plight(GAUSS_G, '#ffb860', 0, 6, NX, 2, 1);
const gBell = plight(GAUSS_G, '#a8b8e0', 0, 30, BELL_X, 4, BELL_Z + 6);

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
const PL = [actorPlane(9, 1536, 3.4), actorPlane(8, 1536, 3.4), actorPlane(8, 1536, 3.4), actorPlane(7, 2048, 9), actorPlane(6, 2048, 26)];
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
const T = { END: 81.2, CEM: 11.4, EGO: 22.6, DESK: 26.7, WALL: 29.8, CITY: 40.25, SHOP: 54.2, SLOPE: 57.0, GAUSS: 67.3 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['hall', 0], ['cem', 'CEM'], ['ego', 'EGO'], ['desk', 'DESK'], ['wall', 'WALL'], ['city', 'CITY'], ['shop', 'SHOP'], ['slope', 'SLOPE'], ['gauss', 'GAUSS']];
function setAt(t) { let s = 'hall'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
const CUTS = () => SETS.slice(1).map(([, k]) => T[k]);

// ------------------------------------------------------------------ poses (0 = abajo, 180 = arriba; + hacia donde mira)
const PS = {
  stand: { lean: 3, head: 2, ua_l: 10, fa_l: 14, ua_r: -6, fa_r: 16, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  tall: { lean: -2, head: -10, ua_l: 8, fa_l: 12, ua_r: -4, fa_r: 14, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  lookUp: { lean: -5, head: -32, ua_l: 6, fa_l: 10, ua_r: -4, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  flinch: { lean: 10, head: 18, ua_l: 26, fa_l: 60, ua_r: 20, fa_r: 70, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  chest: { lean: -2, head: -10, ua_l: 10, fa_l: 14, ua_r: 26, fa_r: 112, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  power: { lean: -6, head: -18, ua_l: -34, fa_l: 14, ua_r: 40, fa_r: 12, th_l: -8, sh_l: 0, th_r: 8, sh_r: 0 },
  walkT: { lean: 5, head: -4, ua_l: 0, fa_l: 18, ua_r: 0, fa_r: 18, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  walkD: { lean: 9, head: 4, ua_l: 0, fa_l: 18, ua_r: 0, fa_r: 18, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  climb: { lean: 16, head: -10, ua_l: 0, fa_l: 30, ua_r: 0, fa_r: 30, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  sitWrite: { lean: 20, head: 24, ua_l: 34, fa_l: 64, ua_r: 30, fa_r: 62, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  hammer: { lean: 12, head: 20, ua_l: 30, fa_l: 60, ua_r: 30, fa_r: 60, th_l: -8, sh_l: 0, th_r: 8, sh_r: 0 },
  ladder: { lean: 8, head: -22, ua_l: 120, fa_l: 20, ua_r: 120, fa_r: 20, th_l: 40, sh_l: -40, th_r: 40, sh_r: -40 },
  crouch: { lean: 34, head: 10, ua_l: 40, fa_l: 40, ua_r: 70, fa_r: 10, th_l: 70, sh_l: -120, th_r: 20, sh_r: -100 },
  fist: { lean: -4, head: -14, ua_l: 10, fa_l: 12, ua_r: 158, fa_r: 18, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  breathIn: { lean: -7, head: -16, ua_l: -16, fa_l: 8, ua_r: -18, fa_r: 10, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  // siluetas
  crossed: { lean: -6, head: -8, ua_l: 34, fa_l: 128, ua_r: 30, fa_r: 136, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  waitApplause: { lean: -8, head: -14, ua_l: -40, fa_l: 30, ua_r: 52, fa_r: 40, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  anxious: { lean: 14, head: 6, ua_l: 20, fa_l: 110, ua_r: 26, fa_r: 118, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  slump: { lean: 16, head: 34, ua_l: 4, fa_l: 8, ua_r: 2, fa_r: 10, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
  sitStill: { lean: -2, head: -4, ua_l: 22, fa_l: 72, ua_r: 26, fa_r: 70, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitClap: { lean: 0, head: -4, ua_l: 40, fa_l: 110, ua_r: 44, fa_r: 104, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  point: { lean: 0, head: -6, ua_l: 12, fa_l: 20, ua_r: 96, fa_r: 6, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  watch: { lean: 2, head: 14, ua_l: 34, fa_l: 120, ua_r: 30, fa_r: 100, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  shake: { lean: 4, head: 6, ua_l: 6, fa_l: 10, ua_r: 4, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  mentorKneel: { lean: 40, head: 30, ua_l: 30, fa_l: 30, ua_r: 60, fa_r: 20, th_l: 80, sh_l: -100, th_r: 30, sh_r: -110 },
  holdLamp: { lean: 2, head: 10, ua_l: 30, fa_l: 70, ua_r: 50, fa_r: 20, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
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

// ------------------------------------------------------------------ planes de marcha
let W_CEM, W_WALL, W_CITY, W_SLOPE, W_PEAK;
const flat = () => 0;
const HERO_HALL = V3(HX - 0.55, 0, 1.45);
function buildPlans() {
  const st = EV.steps;
  W_CEM = walkPlan(st.cem, GX - 3.4, 0.37, flat);
  W_WALL = walkPlan(st.wall, WX - 3.05, 0.4, flat);
  W_CITY = walkPlan(st.street, UX - 4.6, 0.38, flat);
  W_SLOPE = walkPlan(st.slope, LX - 2.65, 0.36, SLP_Y);
  W_PEAK = walkPlan(st.peak, NX - 2.1, 0.37, PK_Y);
}
// ------------------------------------------------------------------ subida por la escalera de cuerda: manos y pies de peldaño en peldaño
const CLIMB0 = 36.75, CLIMB1 = 39.25, MANTLE1 = 39.95;
const CL_X = LAD_X - 0.3, CL_H0 = 0.9, CL_H1 = 3.85;
const climbHip = (t) => lerp(CL_H0, CL_H1, prog(t, CLIMB0, CLIMB1));
function rungLimb(t, off, ph, isHand) {
  const v = (CL_H1 - CL_H0) / (CLIMB1 - CLIMB0), h = climbHip(t) + off;
  const q = h / RUNG + ph, k = Math.floor(q), since = (q - k) * RUNG / v;
  const ry = (kk) => Math.max(isHand ? 0 : 0, RUNG * 0.5 + RUNG * kk);
  const y1 = isHand ? ry(k) : Math.max(0, ry(k)), y0 = isHand ? ry(k - 1) : Math.max(0, ry(k - 1));
  const u = smooth(prog(since, 0, 0.14)), x = LAD_X - (isHand ? 0.04 : 0.1) - 0.1 * Math.sin(Math.PI * u);
  return V3(x, lerp(y0, y1, u), 0);
}

// ------------------------------------------------------------------ protagonista
function heroAt(t, set) {
  const r = { fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0.6, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, hammer: 0 };
  let p, x, y = null, z = 0, Wp = null;
  const feet = (Hh) => r.legW.push({ side: 'r', amt: 1, w: V3(Hh.r.x, Hh.r.y, z) }, { side: 'l', amt: 1, w: V3(Hh.l.x, Hh.l.y, z) });
  if (set === 'hall') {
    // de pie frente a los tres monolitos: cada golpe le sacude; en "obsesión" estalla la chispa dorada en su pecho
    x = HERO_HALL.x; z = HERO_HALL.z; p = breathe(PS.lookUp, t, 0.8);
    for (const h of EV.hits) p = mix(p, PS.flinch, 0.55 * pulse(t, h, 0.35) * smooth(prog(t, h - 0.02, h + 0.06)));
    p.head += 6 * Math.sin(t * 0.7);
    p = mix(p, breathe(PS.chest, t, 0.6), win(t, EV.necesitas - 0.25, EV.obsesion + 0.25, 0.3));
    p = mix(p, breathe(PS.power, t, 0.6), smooth(prog(t, EV.obsesion + 0.1, EV.obsesion + 0.5)));
    r.spark = smooth(prog(t, EV.obsesion - 0.05, EV.obsesion + 0.2)) * (1 + 0.6 * pulse(t, EV.obsesion, 0.5));
    r.cracks = 0.25 + 1.3 * smooth(prog(t, EV.obsesion, EV.obsesion + 0.8));
    r.mood = t < EV.hits[0] ? 'calm' : t < EV.necesitas - 0.2 ? 'unsure' : t < EV.obsesion ? 'focus' : 'fierce';
    z = HERO_HALL.z;
  } else if (set === 'cem') {
    // entra caminando de perfil entre las lápidas; desde "la obsesión exprime", deja un rastro de gotas de oro
    Wp = W_CEM; const Hh = hipOf(Wp, t); x = Hh.x; y = Hh.y; feet(Hh);
    p = breathe(PS.walkT, t, 0.5); const wk = walking(Wp, t); p = mix(p, armSwing(PS.walkT, Wp, t, 1, 18), wk);
    const on = smooth(prog(t, EV.exprime - 0.8, EV.exprime));
    r.cracks = 0.6 + 1.2 * on; r.spark = 0.5 + 0.5 * on; r.mood = on > 0.5 ? 'fierce' : 'focus';
  } else if (set === 'ego') {
    x = EX; y = 0.9; r.alpha = 0; p = PS.stand;                                   // no sale: es el plano del EGO
  } else if (set === 'desk') {
    // sentado en su mesa solitaria, escribe y dibuja planos sin levantar la vista
    x = STOOL_X + 0.03; y = STOOL_Y + 0.06; r.pull = 0.55;
    p = breathe(PS.sitWrite, t, 0.5);
    const pen = V3(DESK_X0 + 0.34 + 0.06 * Math.sin(t * 5.3) + 0.03 * Math.sin(t * 13), DESK_TOP + 0.012 + 0.008 * Math.abs(Math.sin(t * 9)), 0.05);
    r.ikW.push({ side: 'r', amt: 1, w: pen }, { side: 'l', amt: 1, w: V3(DESK_X0 + 0.16, DESK_TOP + 0.01, -0.05) });
    r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.36, 0, 0) }, { side: 'l', amt: 1, w: V3(x + 0.28, 0, 0) });
    p.head += 3 * Math.sin(t * 2.1); r.cracks = 0.9; r.spark = 0.6; r.mood = 'focus'; r.pen = true;
  } else if (set === 'wall') {
    r.mood = 'focus'; r.cracks = 0.8; r.spark = 0.55;
    if (t < CLIMB0) {
      // llega caminando de perfil hasta la escalera que le han tendido
      Wp = W_WALL; const Hh = hipOf(Wp, t); x = Hh.x; y = Hh.y; feet(Hh);
      p = breathe(PS.walkT, t, 0.5); const wk = walking(Wp, t); p = mix(p, armSwing(PS.walkT, Wp, t, 1, 18), wk);
      p = mix(p, breathe(PS.lookUp, t, 0.5), win(t, EV.ayuda + 0.3, EV.cero + 0.6, 0.4) * (1 - wk));
      const g = smooth(prog(t, CLIMB0 - 0.35, CLIMB0));
      if (g > 0) { r.ikW.push({ side: 'r', amt: g, w: rungLimb(CLIMB0, 0.62, 0, true) }, { side: 'l', amt: g, w: rungLimb(CLIMB0, 0.62, 0.5, true) }); p = mix(p, PS.ladder, g * 0.6); }
    } else if (t < CLIMB1) {
      // escala ágil: manos y pies de peldaño en peldaño
      x = CL_X; y = climbHip(t); p = breathe(PS.ladder, t, 0.4);
      r.ikW.push({ side: 'r', amt: 1, w: rungLimb(t, 0.62, 0, true) }, { side: 'l', amt: 1, w: rungLimb(t, 0.62, 0.5, true) });
      const fr = rungLimb(t, -0.55, 0.25, false), fl = rungLimb(t, -0.55, 0.75, false);
      r.legW.push({ side: 'r', amt: 1, w: fr }, { side: 'l', amt: 1, w: fl });
      r.mood = 'fierce'; r.shadow = 0;
    } else {
      // arriba: el mentor le agarra la mano y él se encarama al borde
      const u = smooth(prog(t, CLIMB1, MANTLE1));
      x = lerp(CL_X, WALL_X + 0.62, u); y = lerp(CL_H1, WALL_TOP + 0.72, easeOut(u)) + 0.15 * Math.sin(Math.PI * u);
      p = mix(PS.ladder, PS.crouch, smooth(prog(u, 0, 0.5))); p = mix(p, breathe(PS.tall, t, 0.6), smooth(prog(u, 0.6, 1)));
      const top = (dx) => V3(WALL_X + dx, WALL_TOP, 0);
      r.legW.push({ side: 'r', amt: smooth(prog(u, 0.45, 0.8)), w: top(0.7) }, { side: 'l', amt: smooth(prog(u, 0.55, 0.9)), w: top(0.5) });
      r.ikW.push({ side: 'l', amt: 1 - smooth(prog(u, 0.3, 0.6)), w: top(0.12) });
      r.ikW.push({ side: 'r', amt: 1 - smooth(prog(u, 0.55, 0.9)), w: MENTOR_HAND(t) });
      r.mood = u > 0.7 ? 'proud' : 'fierce'; r.shadow = u > 0.8 ? 1 : 0;
    }
  } else if (set === 'city') {
    // camina decidido de perfil por la calle de noche, sin desviarse; ni la fiesta lo detiene
    Wp = W_CITY; const Hh = hipOf(Wp, t); x = Hh.x; y = Hh.y; feet(Hh);
    p = breathe(PS.walkT, t, 0.5); const wk = walking(Wp, t); p = mix(p, armSwing(PS.walkT, Wp, t, 1, 20), wk);
    p.lean += 3; r.mood = 'focus'; r.cracks = 0.8 + 0.5 * smooth(prog(t, EV.fiestas - 0.3, T.SHOP)); r.spark = 0.5;
  } else if (set === 'shop') {
    // las 03:00: martillea en el yunque bajo la lluvia; las grietas brillan cada vez más; en "Y siguen" prende la fragua
    x = OX + 0.3; p = breathe(PS.hammer, t, 0.4);
    const per = 0.5, ph = ((t - T.SHOP) % per) / per, up = ph < 0.62 ? easeOut(ph / 0.62) : 1 - easeIn((ph - 0.62) / 0.38);
    const anv = V3(ANVIL_X - 0.02, BENCH_TOP + 0.22, 0.02);
    r.ikW.push({ side: 'r', amt: 1, w: V3(anv.x - 0.16 - 0.12 * up, anv.y + 0.08 + 0.5 * up, 0.05) }, { side: 'l', amt: 1, w: V3(anv.x - 0.12, anv.y + 0.015, -0.05) });
    r.hammer = 1; r.mood = 'fierce';
    r.cracks = 1.0 + 1.6 * smooth(prog(t, EV.horas, EV.siguen + 0.6)); r.spark = 0.6 + 0.4 * smooth(prog(t, EV.fire, EV.fire + 0.6));
  } else if (set === 'slope') {
    // sube la pendiente; los demás se rinden; en "ese fuego" se le enciende el pecho y sigue solo
    Wp = W_SLOPE; const Hh = hipOf(Wp, t); x = Hh.x; y = Hh.y; feet(Hh);
    p = breathe(PS.lookUp, t, 0.6); const wk = walking(Wp, t); p = mix(p, armSwing(PS.climb, Wp, t, 1, 22), wk);
    const ch = win(t, EV.fuego - 0.35, EV.fuego + 0.9, 0.3);
    p.ua_r = lerp(p.ua_r, 26, ch); p.fa_r = lerp(p.fa_r, 112, ch);
    r.fire = smooth(prog(t, EV.fuego - 0.1, EV.fuego + 0.5));
    r.cracks = 0.9 + 1.4 * r.fire; r.spark = 0.5 + 0.8 * r.fire; r.mood = r.fire > 0.5 ? 'fierce' : 'focus';
  } else {
    // sube a su pico dorado de perfil; arriba, el pico se eleva con cada pulso por encima del promedio
    Wp = W_PEAK; const Hh = hipOf(Wp, t); const L = peakLift(t);
    x = Hh.x; y = Hh.y + L; r.legW.push({ side: 'r', amt: 1, w: V3(Hh.r.x, Hh.r.y + L, z) }, { side: 'l', amt: 1, w: V3(Hh.l.x, Hh.l.y + L, z) });
    p = breathe(PS.tall, t, 0.7); const wk = walking(Wp, t); p = mix(p, armSwing(PS.climb, Wp, t, 1, 20), wk);
    p = mix(p, breathe(PS.chest, t, 0.6), win(t, EV.enfocate - 0.2, EV.obsesionate + 0.1, 0.3));
    p = mix(p, breathe(PS.fist, t, 0.6), win(t, EV.obsesionate, EV.sigueme + 0.9, 0.3));
    p = mix(p, breathe(PS.breathIn, t, 0.8), smooth(prog(t, EV.sigueme + 0.7, EV.sigueme + 1.4)));
    r.gold = smooth(prog(t, EV.pulse[0] - 0.4, EV.pulse[0] + 2.5)); r.cracks = 1.2 + 0.8 * r.gold; r.spark = 0.6 + 0.4 * r.gold;
    r.mood = t < EV.pulse[0] ? 'focus' : t < EV.sigueme + 1.2 ? 'proud' : 'serene';
  }
  r.pose = p; r.plan = Wp;
  if (y === null) y = supportDepth(p) + 0.022;
  r.hip = V3(x, y, z);
  return r;
}
// el pico dorado sube 0.32 m en cada pulso grave (72-80 s)
function peakLift(t) { const [a, b] = EV.pulse; let L = 0; for (let k = 0; a + k < b - 0.3; k++) L += 0.3 * smooth(prog(t, a + k, a + k + 0.4)); return L; }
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
      if (act.spark > 0.01) spark2D(Jp, ppm, act.spark);
      if (act.fire > 0.01) fire2D(Jp, ppm, act.fire, t);
      if (act.hammer) hammer2D(Jp, ppm);
      if (act.pen) pencil2D(Jp, ppm);
    },
    rim: style.rim, glow: style.glow, color: style.color, back: style.back, ink: style.ink,
  });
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
      post: face({ ink: f.st.ink, ...(f.face || {}) }), pre: (Jp) => contactShadow(Jp, (f.shadow ?? 0.4) * f.alpha) }));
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
// martillo en la mano derecha (sigue el antebrazo)
function hammer2D(J, ppm) {
  const h = J.ha_r, e = J.el_r, dx = h[0] - e[0], dy = h[1] - e[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const tip = [h[0] + ux * ppm * 0.3, h[1] + uy * ppm * 0.3];
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = '#3a2614'; ctx.lineWidth = ppm * 0.03; ctx.beginPath(); ctx.moveTo(h[0] - ux * ppm * 0.04, h[1] - uy * ppm * 0.04); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
  ctx.strokeStyle = '#4a4e58'; ctx.lineWidth = ppm * 0.07; ctx.beginPath(); ctx.moveTo(tip[0] - uy * ppm * 0.07, tip[1] + ux * ppm * 0.07); ctx.lineTo(tip[0] + uy * ppm * 0.05, tip[1] - ux * ppm * 0.05); ctx.stroke();
  ctx.restore();
}
function pencil2D(J, ppm) {
  const h = J.ha_r; ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#d8a030'; ctx.lineWidth = ppm * 0.014;
  ctx.beginPath(); ctx.moveTo(h[0] - J.f * ppm * 0.02, h[1] - ppm * 0.09); ctx.lineTo(h[0] + J.f * ppm * 0.02, h[1] + ppm * 0.02); ctx.stroke(); ctx.restore();
}
const ST_HERO = { color: '#f1e6d1', back: '#c2b49c', ink: '#120904' }, ST_GF = { color: '#ffd98a', back: '#e2a44a', ink: '#3a1e06' };
const COLD_SETS = { hall: 1, cem: 1, wall: 1, city: 1, slope: 1 };
function heroStyle(set, A, t) {
  const g = A.gold || 0, cold = COLD_SETS[set] && !(set === 'hall' && t > EV.obsesion) && !(set === 'slope' && A.fire > 0.5);
  return {
    color: lerpC(ST_HERO.color, ST_GF.color, g), back: lerpC(ST_HERO.back, ST_GF.back, g), ink: lerpC(ST_HERO.ink, ST_GF.ink, g), seed: 3,
    glow: g > 0.01 ? `rgba(255,190,90,${0.4 + 0.5 * g})` : cold ? 'rgba(150,190,255,0.34)' : 'rgba(255,190,100,0.45)',
    rim: cold ? coldRim(1) : goldRim(1),
    face: face({ ink: lerpC(ST_HERO.ink, ST_GF.ink, g), ...(MOOD[A.mood] || {}) }),
  };
}

// ------------------------------------------------------------------ EGO: la silueta en su podio espera; el público no aplaude (solo unas palmadas huecas)
function egoActors(t, fr) {
  const wait = breathe(PS.waitApplause, t, 0.8);
  let p = mix(wait, breathe(PS.anxious, t, 1.2), win(t, EV.quieran - 0.2, EV.aplaudan + 0.8, 0.4));
  p = mix(p, breathe(PS.slump, t, 0.8), smooth(prog(t, EV.aplaudan + 0.6, EV.aplaudan + 1.3)));
  p.head += 8 * Math.sin(t * 2.6) * win(t, EV.ego2 + 0.6, EV.aplaudan + 0.5, 0.3);                // mira a un lado y a otro, ansioso
  const ego = { hip: V3(POD_X, POD_Y + supportDepth(p) + 0.022, 0), pose: p, fs: 1, alpha: 1, st: ST_COLD, seed: 61, shadow: 0.5, face: t > EV.aplaudan + 0.6 ? { smile: -0.55, brow: 1 } : { smile: 0.35, brow: -0.4, wide: true } };
  drawGroup(PL[1], [ego], V3(POD_X, POD_Y + 0.9, 0.1), fr);
  const aud = AUD.map(([ax, az], i) => {
    let q = breathe(PS.sitStill, t, 0.5, i * 1.3);
    if (i === 2) { const c = win(t, EV.applause - 0.05, EV.applause + 1.45, 0.08); const k = Math.abs(Math.sin((t - EV.applause) * Math.PI / 0.31)); q = mix(q, PS.sitClap, c); q.ua_l += 10 * c * k; q.ua_r -= 10 * c * k; }
    q.head += (i % 2 ? 4 : -3) * Math.sin(t * 0.8 + i);
    const hip = V3(ax + 0.02, SEAT_Y + 0.06, az);
    return { hip, pose: q, fs: -1, alpha: 0.95, st: ST_COLD, seed: 71 + i * 5, shadow: 0, face: { smile: -0.2 }, s: 0.96,
      legW: [{ side: 'r', amt: 1, w: V3(hip.x - 0.36, 0, az) }, { side: 'l', amt: 1, w: V3(hip.x - 0.3, 0, az) }] };
  });
  PL[3].m.renderOrder = 8;
  drawGroup(PL[3], aud, V3(EX + 1.25, 0.9, 0.45), fr);
}
// ------------------------------------------------------------------ ORGULLO (brazos cruzados frente al muro) y el mentor iluminado arriba
const MENTOR_HAND = (t) => { const u = smooth(prog(t, CLIMB1 - 0.25, MANTLE1 - 0.2)); return V3(lerp(WALL_X + 0.02, WALL_X + 0.42, u), lerp(WALL_TOP + 0.08, WALL_TOP + 0.85, u), 0.02); };
function wallActors(t, fr, A) {
  // ORGULLO
  let p = breathe(PS.crossed, t, 0.6);
  p.head += 14 * Math.sin((t - EV.ayuda - 0.5) * 9) * win(t, EV.ayuda + 0.5, EV.ayuda + 1.6, 0.2);     // niega con la cabeza
  p.head += 10 * win(t, EV.hace - 0.2, MANTLE1 + 0.3, 0.6);                                              // baja la mirada
  const org = { hip: V3(ORG_X, supportDepth(p) + 0.022, ORG_Z), pose: p, fs: 1, alpha: 1, st: ST_COLD, seed: 81, shadow: 0.5, face: { smile: -0.3, brow: 1 } };
  PL[1].m.renderOrder = 7;
  drawGroup(PL[1], [org], V3(ORG_X, 1.0, ORG_Z + 0.05), fr);
  ORG_TAG.material.opacity = 0.9 * smooth(prog(t, T.WALL + 0.3, T.WALL + 1.0));
  // el mentor aparece arriba con su farol, deja caer la escalera, y al final se arrodilla y le da la mano
  const ap = smooth(prog(t, EV.stone + 1.2, EV.stone + 2.2));
  let mp = breathe(PS.holdLamp, t, 0.6), mx = WALL_X + 0.95, my;
  const kn = win(t, CLIMB1 - 0.6, MANTLE1 + 0.15, 0.45);
  mp = mix(mp, PS.mentorKneel, kn); mx = lerp(mx, WALL_X + 0.5, kn);
  mx = lerp(mx, WALL_X + 1.18, smooth(prog(t, MANTLE1 - 0.1, MANTLE1 + 0.4)));
  my = WALL_TOP + supportDepth(mp) + 0.022;
  const ik = kn > 0.01 ? [{ side: 'r', amt: smooth(prog(t, CLIMB1 - 0.35, CLIMB1 - 0.1)) * (1 - smooth(prog(t, MANTLE1 - 0.2, MANTLE1 + 0.1))), w: MENTOR_HAND(t) }] : [];
  const men = { hip: V3(mx, my, -0.05), pose: mp, fs: -1, alpha: ap, st: ST_MENTOR, seed: 91, shadow: 0.6, face: { smile: 0.55, glint: 0.6 }, ikW: ik };
  PL[2].m.renderOrder = 8;
  const Js = drawGroup(PL[2], [men], V3(mx, my + 0.3, 0.0), fr);
  LANTERN.visible = ap > 0.01;
  if (Js.length) { const h = plWorld(PL[2], Js[0].ha_l, -0.05); LANTERN.position.set(h.x, h.y - 0.26, 0.02); }
  wallMentorL.intensity = 4.5 * ap; wallMentorL.position.set(mx, WALL_TOP + 1.0, 0.8);
  // el último bloque cae con estruendo; la escalera se desenrolla en "ayuda"
  const fall = prog(t, EV.stone - 0.5, EV.stone);
  CAP.position.y = 3.0 * (1 - easeIn(fall)) + 0.03 * Math.sin(t * 60) * pulse(t, EV.stone, 0.1);
  const un = easeOut(prog(t, EV.ayuda + 0.1, EV.ayuda + 0.8));
  LADDER.visible = un > 0.01; LADDER.scale.y = Math.max(0.01, un);
}
// ------------------------------------------------------------------ calle: los que dicen "pierdes el tiempo" (portal) y la fiesta tras el cristal
function cityActors(t, fr) {
  const P = [
    { x: CROWD_X - 0.55, z: -1.55, base: PS.point, i: 0 }, { x: CROWD_X + 0.1, z: -1.7, base: PS.watch, i: 1 }, { x: CROWD_X + 0.7, z: -1.55, base: PS.shake, i: 2 },
  ];
  const figs = P.map((o) => {
    let p = breathe(PS.stand, t, 0.6, o.i);
    const on = win(t, EV.nadie - 0.4, EV.perdiendo + 1.4, 0.5);
    p = mix(p, breathe(o.base, t, 0.5, o.i), on);
    if (o.i === 2) p.head += 14 * Math.sin(t * 8) * on;
    if (o.i === 1) p.fa_r += 14 * Math.abs(Math.sin(t * 6)) * on;
    return { hip: V3(o.x, supportDepth(p) + 0.022, o.z), pose: p, fs: -1, alpha: 0.95, st: ST_COLD, seed: 101 + o.i * 7, shadow: 0.45, face: { smile: o.i === 0 ? 0.3 : -0.2, brow: -0.4 } };
  });
  PL[3].m.renderOrder = 7;
  drawGroup(PL[3], figs, V3(CROWD_X, 1.0, -1.5), fr);
  drawParty(t);
}
const PARTY_CV = canvas(512, 340), PARTY_TEX = cvTex(PARTY_CV[0]);
PARTY_WIN.material.map = PARTY_TEX; PARTY_WIN.material.color.set('#ffffff');
function drawParty(t) {
  const g = PARTY_CV[1]; const gr = g.createLinearGradient(0, 0, 0, 340);
  const beat = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 2.0);
  gr.addColorStop(0, lerpC('#2a50e0', '#5a3ae0', beat)); gr.addColorStop(1, '#0a1a6a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 340);
  for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(${k % 2 ? '255,90,220' : '90,220,255'},${0.25 + 0.2 * Math.sin(t * 5 + k)})`; g.beginPath(); g.arc(40 + k * 72, 40 + 20 * Math.sin(t * 3 + k), 18, 0, 7); g.fill(); }
  g.strokeStyle = '#050818'; g.fillStyle = '#050818'; g.lineCap = 'round';
  for (let k = 0; k < 6; k++) {
    const x = 50 + k * 82, ph = t * 2 * Math.PI * 2.0 + k * 1.3, bob = 8 * Math.abs(Math.sin(ph)), y = 300 - bob, s = 0.9 + 0.15 * (k % 3);
    g.lineWidth = 14 * s; g.beginPath(); g.arc(x, y - 150 * s, 20 * s, 0, 7); g.fill();
    g.beginPath(); g.moveTo(x, y - 128 * s); g.lineTo(x + 6 * Math.sin(ph), y - 60 * s); g.stroke();
    g.beginPath(); g.moveTo(x + 6 * Math.sin(ph), y - 60 * s); g.lineTo(x - 22 * s, y); g.moveTo(x + 6 * Math.sin(ph), y - 60 * s); g.lineTo(x + 22 * s, y); g.stroke();
    const a1 = -2.2 + 0.8 * Math.sin(ph), a2 = -0.9 - 0.8 * Math.sin(ph + 1);
    g.beginPath(); g.moveTo(x, y - 115 * s); g.lineTo(x + Math.cos(a1) * 70 * s, y - 115 * s + Math.sin(a1) * 70 * s); g.moveTo(x, y - 115 * s); g.lineTo(x + Math.cos(a2) * 70 * s, y - 115 * s + Math.sin(a2) * 70 * s); g.stroke();
  }
  PARTY_TEX.needsUpdate = true;
}
// ------------------------------------------------------------------ pendiente: tres siluetas suben, se detienen con la tormenta y bajan (se rinden)
const QUIT = [{ x0: LX - 0.9, z: -0.8, pl: 3, d: 0.0, n: 9 }, { x0: LX + 0.4, z: 0.75, pl: 2, d: 0.35, n: 11 }, { x0: LX + 1.5, z: -0.8, pl: 3, d: 0.7, n: 13 }];
let Q_UP = null, Q_DN = null;
function slopePlans() {
  Q_UP = QUIT.map((o) => walkPlan([T.SLOPE + 0.1 + o.d * 0.3, 0.7, 3], o.x0, 0.3, SLP_Y));
  Q_DN = QUIT.map((o, i) => walkPlan([EV.golpe + 0.7 + o.d, 0.62, o.n], o.x0 + 0.9 - 0.02, -0.34, SLP_Y));
}
function slopeActors(t, fr) {
  if (!Q_UP) slopePlans();
  const back = [], front = [];
  QUIT.forEach((o, i) => {
    const down = t > EV.golpe + 0.5 + o.d, Wp = down ? Q_DN[i] : Q_UP[i], Hh = hipOf(Wp, t);
    let p = down ? breathe(PS.walkD, t, 0.5, i) : breathe(PS.climb, t, 0.6, i);
    const wk = walking(Wp, t); p = mix(p, armSwing(down ? { ...PS.walkD, head: 22, lean: 12 } : PS.climb, Wp, t, 1, 16), wk);
    if (!down) p = mix(p, breathe(PS.lookUp, t, 0.8, i), smooth(prog(t, EV.doleria - 0.2 + o.d * 0.4, EV.doleria + 0.4 + o.d * 0.4)));
    const a = 0.92 * (1 - smooth(prog(t, EV.dia - 0.5 + o.d, EV.dia + 0.5 + o.d)));
    const f = { hip: V3(Hh.x, Hh.y, o.z), pose: p, fs: down ? -1 : 1, alpha: a, st: ST_COLD, seed: 121 + i * 9, shadow: 0.4, face: down ? { smile: -0.5, brow: 1 } : { smile: -0.1 },
      legW: [{ side: 'r', amt: 1, w: V3(Hh.r.x, Hh.r.y, o.z) }, { side: 'l', amt: 1, w: V3(Hh.l.x, Hh.l.y, o.z) }] };
    (o.pl === 3 ? back : front).push(f);
  });
  PL[3].m.renderOrder = 7; PL[2].m.renderOrder = 11;
  const c = (arr, z) => { const xs = arr.map((f) => f.hip.x), ys = arr.map((f) => f.hip.y); return V3(xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : LX, ys.length ? (Math.min(...ys) + Math.max(...ys)) / 2 + 0.3 : 1, z); };
  drawGroup(PL[3], back, c(back, -0.75), fr);
  drawGroup(PL[2], front, c(front, 0.8), fr);
}
// ------------------------------------------------------------------ la multitud gris dentro de la campana: quietos, mirando el promedio (al final, algunos lo miran a él)
const CROWD = (() => { const r = mulberry32(13), a = []; for (let i = 0; i < 46; i++) { const u = (r() + r() + r()) / 3; a.push({ x: BELL_X + (u - 0.5) * 2 * 2.6 * BELL_S * 0.9, z: BELL_Z + 0.6 + r() * 2.4, s: 0.95 + 0.12 * r(), ph: r() * 6, k: r() }); } return a; })();
function gaussCrowd(t, fr) {
  const figs = CROWD.map((c, i) => {
    let p = breathe(c.k < 0.3 ? PS.lookUp : PS.stand, t, 0.4, c.ph);
    const look = c.k > 0.55 ? smooth(prog(t, EV.promedio + c.k * 2, EV.promedio + 1 + c.k * 2)) : 0;
    p.head = lerp(p.head, -20, look);
    return { hip: V3(c.x, -1.2 + supportDepth(p) * c.s + 0.022, c.z), pose: p, fs: c.x < NX - 9 ? 1 : (look > 0.5 ? 1 : -1), alpha: 0.9, st: ST_GRAY, seed: 141 + i * 3, s: c.s, shadow: 0.3, face: { smile: -0.15 } };
  });
  PL[4].m.renderOrder = 6;
  drawGroup(PL[4], figs, V3(BELL_X, 0.2, BELL_Z + 1.6), fr);
}

// ------------------------------------------------------------------ actualizadores de cada decorado
function updateHall(t) {
  MONO.forEach((M, i) => {
    const h = EV.hits[i], s = prog(t, h - 0.12, h + 0.08), dead = smooth(prog(t, h, h + 0.7));
    M.slash.scale.x = Math.max(0.001, easeOut(s) * 1.25); M.slash.position.x = M.x - 0.62 * (1 - easeOut(s)) * 0.5;
    M.slash.material.opacity = s > 0 ? 1 : 0; M.slash.material.color.set(lerpC('#fff2d0', '#2a2e3a', smooth(prog(t, h + 0.1, h + 0.9))));
    M.face.emissiveIntensity = lerp(1.6 + 0.2 * Math.sin(t * 3 + i), 0.05, dead) + 2.5 * pulse(t, h, 0.08);
    M.glow.material.opacity = lerp(0.35, 0.0, dead) + 0.5 * pulse(t, h, 0.1);
    M.L.intensity = lerp(6, 0.15, dead) + 14 * pulse(t, h, 0.08);
  });
}
function updateCem(t, A) {
  const ev = W_CEM.FE.filter((e) => e.t >= EV.exprime - 0.3 && e.t <= t);
  DROPS.forEach((m, i) => {
    const e = ev[i]; if (!e) { m.visible = false; return; }
    m.visible = true; const ag = t - e.t; m.position.set(e.x + 0.05, 0.008, 0.02 + (i % 2 ? 0.05 : -0.05)); const s = 0.6 + 1.0 * easeOut(prog(ag, 0, 0.5)); m.scale.set(s * 1.4, s, 1);
    m.material.opacity = 0.95 * (0.75 + 0.25 * Math.sin(t * 3 + i)) * smooth(prog(ag, 0, 0.15));
  });
}
function updateEgo(t) {
  EGO_BEAM.material.opacity = 0.1 + 0.02 * Math.sin(t * 2) - 0.04 * smooth(prog(t, EV.aplaudan + 0.6, EV.aplaudan + 1.4));
  EGO_SPOT.intensity = 18 - 8 * smooth(prog(t, EV.aplaudan + 0.6, EV.aplaudan + 1.4));
}
function updateCity(t) {
  // el neón MOTIVACIÓN parpadea y se apaga en "motivados"; él ni lo mira
  const fl = t < EV.motivados - 0.4 ? 1 : t < EV.motivados + 0.5 ? (Math.sin(t * 47) > 0.1 ? 0.9 : 0.15) : 0.08;
  NEON.material.opacity = fl; NEON_L.intensity = 3.0 * fl;
  PARTY_L.intensity = 4 + 2 * Math.sin(t * 2 * Math.PI * 2.0);
}
function updateShop(t) {
  const f = smooth(prog(t, EV.fire, EV.fire + 0.5));
  SHOP.userData.coal.emissiveIntensity = 0.2 + 2.2 * f;
  FLAMES.forEach((m, i) => {
    const a = (i / FLAMES.length) * Math.PI * 2, ph = t * 9 + i * 1.7;
    m.position.set(FORGE_X + Math.cos(a) * 0.22, 0.86 + 0.3 * (1 + 0.25 * Math.sin(ph)) * f, -0.6 + Math.sin(a) * 0.22);
    m.scale.set(1, (0.6 + 0.5 * Math.abs(Math.sin(ph))) * f + 0.001, 1); m.material.opacity = 0.75 * f;
  });
  FIRE_GLOW.material.opacity = 0.75 * f; fireL.intensity = 9 * f * (0.85 + 0.15 * Math.sin(t * 23));
}
function updateSlope(t, A) {
  const fl = SLOPE_G.userData.flags || []; fl.forEach((f, i) => { f.rotation.y = 0.5 * Math.sin(t * 9 + i); f.position.y = f.userData.base.y + 0.02 * Math.sin(t * 13 + i); });
  slopeFire.intensity = 5 * A.fire * (0.85 + 0.15 * Math.sin(t * 21)); slopeFire.position.set(A.hip.x + 0.2, A.hip.y + 0.5, 0.6);
}
function updateGauss(t, A) {
  PEAK.position.y = peakLift(t);
  const [a, b] = EV.pulse;
  RINGS.forEach((m, i) => {
    let best = -1; for (let k = 0; a + k < b - 0.3; k++) { const ag = t - (a + k); if (ag >= 0 && ag < 1.6 && k % RINGS.length === i) best = ag; }
    if (best < 0) { m.visible = false; return; }
    m.visible = true; const s = 0.4 + 5.5 * easeOut(best / 1.6); m.scale.set(s, s, s); m.position.set(NX + 0.6, PEAK_TOP + PEAK.position.y + 0.02, 0); m.material.opacity = 0.75 * (1 - best / 1.6);
  });
}
// ------------------------------------------------------------------ cielo
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
const SKYS = {
  hall: { st: [[0, '#020308'], [0.5, '#070a14'], [1, '#020306']] },
  cem: { st: [[0, '#03050c'], [0.36, '#0a1226'], [0.48, '#1a2848'], [0.55, '#121a30'], [1, '#04060c']], sun: V3(-0.45, 0.32, -1), sunC: '#dce8ff', sunS: 26, mount: ['#101830', '#141e38', '#1a2442'], stars: 1, clouds: '#1c2640' },
  ego: { st: [[0, '#020306'], [1, '#040508']] },
  desk: { st: [[0, '#030304'], [1, '#050404']] },
  wall: { st: [[0, '#04060f'], [0.36, '#0e1630'], [0.48, '#24325a'], [0.55, '#141c34'], [1, '#05070e']], sun: V3(0.5, 0.42, -1), sunC: '#d8e4ff', sunS: 20, mount: ['#141c32', '#1a2440', '#222c4c'], stars: 0.9 },
  city: { st: [[0, '#04060e'], [0.4, '#0e1428'], [0.5, '#1a2038'], [1, '#05070c']], clouds: '#1a2038' },
  shop: { st: [[0, '#030406'], [1, '#06070a']] },
  slope: { st: [[0, '#05060c'], [0.32, '#141a2c'], [0.46, '#2a3048'], [0.55, '#1a1e30'], [1, '#06070c']], mount: ['#161c2e', '#1c2236', '#222840'], clouds: '#2a3048' },
  gauss: { st: [[0, '#3a2a48'], [0.3, '#8a5a6a'], [0.44, '#f2a066'], [0.5, '#ffe6b0'], [0.56, '#f0a060'], [1, '#4a3024']], sun: V3(0.42, 0.04, -1), sunC: '#ffe8c0', sunS: 260, mount: ['#8a5a5a', '#9a6a60', '#b47c62'], clouds: 'warm' },
};
{ const r = mulberry32(5); for (let i = 0; i < STAR_N; i++) { const a = r() * Math.PI * 2, e = 0.05 + r() * 1.2; starPts.set(i, Math.cos(a) * Math.cos(e) * 200, Math.sin(e) * 200, Math.sin(a) * Math.cos(e) * 200, [0.8 + 0.2 * r(), 0.85 + 0.15 * r(), 1], 0.4 + 0.6 * r(), 0.25 + r() * 0.5); } starPts.done(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512), S0 = SKYS[set];
  for (const [o, c] of S0.st) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  if (set === 'slope') { const fl = flash(t); if (fl > 0.01) { g.fillStyle = `rgba(200,215,255,${0.55 * fl})`; g.fillRect(0, 0, 64, 300); } }
  SKY.t.needsUpdate = true;
  SUN.visible = !!S0.sun;
  if (S0.sun) { SUN.position.copy(camera.position).add(S0.sun.clone().normalize().multiplyScalar(240)); SUN.scale.set(S0.sunS, S0.sunS, 1); SUN.material.color.set(S0.sunC); SUN.lookAt(camera.position); }
  MOUNT.forEach((m, i) => { m.visible = !!S0.mount; if (!m.visible) return; m.material.color.set(S0.mount[i]); m.position.x = camera.position.x + 20 - i * 10; m.position.y = -18 + m.geometry.parameters.height / 2 - i * 6 - (set === 'gauss' ? 24 : 16); });
  CLOUDS.forEach((m, i) => {
    const s = CLS[i]; m.visible = !!S0.clouds; if (!m.visible) return;
    m.position.set(camera.position.x + (s.a - 0.5) * 260 + t * (set === 'slope' ? 3 : 0.4) * (s.c - 0.5), (set === 'gauss' ? 8 : 18) + s.b * 40, -120 - s.c * 70); m.lookAt(camera.position); const sc = 40 + 30 * s.d; m.scale.set(sc, sc, 1);
    m.material.color.set(S0.clouds === 'warm' ? (s.a > 0.4 ? lerpC('#ffb27a', '#ffe0b0', s.e) : '#a8708a') : S0.clouds); m.material.opacity = set === 'slope' ? 0.9 : 0.5;
  });
  starPts.visible = !!S0.stars; starPts.position.copy(camera.position); starPts.material.uniforms.scale.value = 2000 * (S0.stars || 0);
}
// relámpagos de la tormenta (en la pendiente): golpes en "dolería", "golpe" y "mayoría"
function flash(t) { let f = 0; for (const [t0, a] of [[EV.doleria - 0.1, 1], [EV.golpe - 0.05, 1.3], [EV.mayoria - 0.3, 0.7], [EV.apaga, 0.6]]) { f = Math.max(f, a * (pulse(t, t0, 0.09) + 0.6 * pulse(t, t0 + 0.16, 0.07))); } return f; }

// ------------------------------------------------------------------ cámaras
function camKeys(t, set, A) {
  const L = (a, b, u) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], u); return o; };
  const seq = (k) => { let i = 0; while (i < k.length - 2 && t >= k[i + 1][0]) i++; return L(k[i][1], k[i + 1][1], smooth(prog(t, k[i][0], k[i + 1][0]))); };
  const hx = A.hip.x, hy = A.hip.y;
  if (set === 'hall') return seq([[0, { tx: HX + 0.05, ty: 1.12, tz: -1.4, d: 10.4, yaw: 0.05, el: 0.05 }], [EV.necesitas - 0.4, { tx: HX - 0.05, ty: 1.0, tz: -0.9, d: 9.2, yaw: 0.0, el: 0.04 }],
    [EV.obsesion + 0.6, { tx: HERO_HALL.x + 0.25, ty: 0.78, tz: 0.4, d: 6.0, yaw: -0.08, el: 0.03 }], [T.CEM, { tx: HERO_HALL.x + 0.25, ty: 0.75, tz: 0.6, d: 5.3, yaw: -0.1, el: 0.03 }]]);
  if (set === 'cem') {
    const a = seq([[T.CEM, { tx: GX + 5.0, ty: 2.0, tz: -3.5, d: 12.0, yaw: 0.25, el: 0.16 }], [EV.brillante, { tx: GX + 6.3, ty: 0.85, tz: 0.6, d: 3.9, yaw: 0.12, el: 0.02 }],
      [EV.confia - 0.2, { tx: GX + 3.0, ty: 1.0, tz: -0.4, d: 6.2, yaw: 0.06, el: 0.04 }], [EV.exprime - 0.4, { tx: GX - 1.0, ty: 1.0, tz: 0, d: 5.6, yaw: 0.12, el: 0.05 }]]);
    const fol = { tx: hx + 0.5, ty: 0.95, tz: 0, d: 5.6, yaw: 0.14, el: 0.05 };
    return L(a, fol, smooth(prog(t, EV.exprime - 0.6, EV.exprime + 0.4)));
  }
  if (set === 'ego') return seq([[T.EGO, { tx: EX - 0.75, ty: 1.15, tz: 0, d: 8.6, yaw: 0.02, el: 0.04 }], [EV.aplaudan, { tx: EX - 1.1, ty: 1.55, tz: 0, d: 6.6, yaw: -0.02, el: 0.04 }], [T.DESK, { tx: EX - 1.5, ty: 1.55, tz: 0, d: 5.6, yaw: -0.05, el: 0.04 }]]);
  if (set === 'desk') return seq([[T.DESK, { tx: DX + 0.3, ty: 0.64, tz: 0, d: 3.6, yaw: 0.14, el: 0.05 }], [T.WALL, { tx: DX + 0.25, ty: 0.58, tz: 0, d: 3.1, yaw: 0.2, el: 0.06 }]]);
  if (set === 'wall') {
    const a = seq([[T.WALL, { tx: WX + 0.2, ty: 2.5, tz: -0.6, d: 10.6, yaw: -0.36, el: 0.06 }], [EV.ayuda, { tx: WX + 0.0, ty: 2.3, tz: -0.4, d: 10.0, yaw: -0.42, el: 0.06 }],
      [CLIMB0, { tx: WX - 0.1, ty: 2.4, tz: -0.3, d: 9.4, yaw: -0.46, el: 0.06 }], [MANTLE1, { tx: WX + 0.3, ty: 3.4, tz: -0.3, d: 9.6, yaw: -0.48, el: 0.08 }], [T.CITY, { tx: WX + 0.4, ty: 3.6, tz: -0.3, d: 9.4, yaw: -0.48, el: 0.08 }]]);
    return a;
  }
  if (set === 'city') return { tx: hx + 0.45, ty: 1.15, tz: -0.3, d: 5.8, yaw: 0.16 + 0.04 * Math.sin(t * 0.3), el: 0.05 };
  if (set === 'shop') return seq([[T.SHOP, { tx: OX + 0.5, ty: 0.82, tz: -0.2, d: 4.6, yaw: 0.22, el: 0.05 }], [EV.fire, { tx: OX + 0.0, ty: 0.9, tz: -0.2, d: 5.0, yaw: 0.12, el: 0.05 }], [T.SLOPE, { tx: OX - 0.2, ty: 0.96, tz: -0.2, d: 5.4, yaw: 0.06, el: 0.05 }]]);
  if (set === 'slope') {
    const st = { tx: LX - 2.2, ty: 1.6, tz: -0.3, d: 9.2, yaw: 0.18, el: 0.04 };
    const fol = { tx: hx + 0.9, ty: hy + 0.55, tz: -0.1, d: 7.4, yaw: 0.2, el: 0.05 };
    return L(st, fol, smooth(prog(t, T.SLOPE + 0.6, EV.doleria + 0.5)));
  }
  // la campana: de cerca mientras sube a su pico; luego dolly-out continuo hasta el final
  const u = easeInOut(prog(t, EV.atras - 0.6, T.END));
  return { tx: lerp(hx + 0.4, NX - 3.2, u), ty: lerp(hy + 0.4, 3.2, u), tz: lerp(0, -9, u), d: lerp(4.6, 25, u), yaw: lerp(0.14, 0.22, u), el: lerp(0.03, 0.04, u) };
}
function applyCam(t, set, A) {
  camera = CAMS.F; VIEW.x0 = 0; VIEW.w = W;
  const c = camKeys(t, set, A);
  const tgt = V3(c.tx + 0.012 * Math.sin(t * 0.7), c.ty + 0.01 * Math.sin(t * 0.9), c.tz);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  let sh = 0;
  if (set === 'hall') for (const h of EV.hits) sh += 0.03 * pulse(t, h, 0.12);
  if (set === 'wall') sh += 0.05 * pulse(t, EV.stone, 0.18);
  if (set === 'slope') sh += 0.015 * flash(t);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  camera.near = 0.05; camera.far = 600; camera.updateProjectionMatrix(); camera.lookAt(tgt); camera.updateMatrixWorld();
  const sc = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  for (const p of [mistPts, goldPts, dustPts]) p.material.uniforms.scale.value = sc;
  skyMesh.position.copy(camera.position);
}

// ------------------------------------------------------------------ luces y ambiente
const GROUPS = { hall: [HALL], cem: [CEM], ego: [EGO_G], desk: [DESK_G], wall: [WALL_G], city: [CITY], shop: [SHOP], slope: [SLOPE_G], gauss: [GAUSS_G] };
function setLights(t, set, A) {
  for (const k in GROUPS) for (const g of GROUPS[k]) g.visible = false;
  for (const g of GROUPS[set]) g.visible = true;
  heroL.intensity = 0; heroL.color.set('#ffb060'); keyL.color.set('#b4c4e4'); moonL.color.set('#a8c4ff'); hemi.color.set('#6a80b8'); hemi.groundColor.set('#0a0c14');
  const chest = A.hip.clone().add(V3(0, 0.5, 0));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  if (set === 'hall') {
    hemi.intensity = 0.55; moonL.intensity = 0.3; keyL.intensity = 0.5; keyL.position.set(HX + 3, 6, 9);
    HALL_SPOT.intensity = 10 + 20 * smooth(prog(t, EV.obsesion, EV.obsesion + 0.6)); HALL_SPOT.color.set(lerpC('#b8ccff', '#ffd090', smooth(prog(t, EV.obsesion, EV.obsesion + 0.8)))); HALL_SPOT.target.position.copy(A.hip); HALL_SPOT.target.updateMatrixWorld();
    heroL.intensity = 0.4 + 3.5 * smooth(prog(t, EV.obsesion - 0.05, EV.obsesion + 0.3)) + 4 * pulse(t, EV.obsesion, 0.4); heroL.position.copy(chest).add(V3(0.25, 0, 0.45));
    F('#0a1020', 0.035); renderer.toneMappingExposure = 1.2;
  } else if (set === 'cem') {
    hemi.intensity = 1.0; hemi.color.set('#6a84c8'); moonL.intensity = 1.6; moonL.position.set(GX - 8, 9, -4); keyL.intensity = 0.55; keyL.position.set(GX + 4, 5, 10);
    const on = smooth(prog(t, EV.exprime - 0.6, EV.exprime + 0.3));
    heroL.intensity = 0.6 + 2.4 * on; heroL.position.copy(chest).add(V3(0.25, 0, 0.45));
    F('#1a2440', 0.03); renderer.toneMappingExposure = 1.25;
  } else if (set === 'ego') {
    hemi.intensity = 0.45; hemi.color.set('#5a6aa0'); moonL.intensity = 0.2; keyL.intensity = 0.35; keyL.position.set(EX + 3, 6, 8);
    F('#0a0e1c', 0.03); renderer.toneMappingExposure = 1.2;
  } else if (set === 'desk') {
    hemi.intensity = 0.4; hemi.color.set('#6a5a50'); hemi.groundColor.set('#100a06'); moonL.intensity = 0.15; keyL.intensity = 0.35; keyL.color.set('#ffd0a0'); keyL.position.set(DX + 3, 5, 8);
    heroL.intensity = 1.0; heroL.position.copy(chest).add(V3(0.4, 0.3, 0.4));
    F('#100c0a', 0.03); renderer.toneMappingExposure = 1.15;
  } else if (set === 'wall') {
    hemi.intensity = 1.0; hemi.color.set('#6a82c8'); hemi.groundColor.set('#0a0e1a'); moonL.intensity = 1.5; moonL.position.set(WX - 8, 9, 6); keyL.intensity = 0.6; keyL.position.set(WX - 4, 5, 10);
    heroL.intensity = 0.9; heroL.position.copy(chest).add(V3(-0.3, 0.2, 0.5));
    F('#141c34', 0.025); renderer.toneMappingExposure = 1.25;
  } else if (set === 'city') {
    const rain = smooth(prog(t, EV.rain[0], EV.rain[0] + 0.6));
    hemi.intensity = 0.8; hemi.color.set('#6a7ab8'); moonL.intensity = 0.4; keyL.intensity = 0.5; keyL.position.set(UX + 3, 6, 9);
    cityLamps.forEach((L) => { L.intensity = 2.6; });
    heroL.intensity = 0.8; heroL.position.copy(chest).add(V3(0.3, 0.2, 0.5));
    F(lerpC('#141a2c', '#1a2236', rain), 0.03 + 0.012 * rain); renderer.toneMappingExposure = 1.22;
  } else if (set === 'shop') {
    hemi.intensity = 0.55; hemi.color.set('#7a7090'); hemi.groundColor.set('#120c08'); moonL.intensity = 0.2; keyL.intensity = 0.4; keyL.color.set('#ffd8b0'); keyL.position.set(OX + 3, 5, 8);
    heroL.intensity = 1.2 + 1.8 * smooth(prog(t, EV.horas, EV.siguen + 0.6)); heroL.position.copy(chest).add(V3(0.3, 0.2, 0.5));
    F('#141016', 0.03); renderer.toneMappingExposure = 1.18;
  } else if (set === 'slope') {
    const fl = flash(t);
    hemi.intensity = 0.95 + 2.2 * fl; hemi.color.set('#6a7ab8'); moonL.intensity = 0.6 + 4 * fl; moonL.position.set(LX - 3, 12, 6); keyL.intensity = 0.5; keyL.position.set(LX + 3, 6, 10);
    slopeFlash.intensity = 120 * fl;
    heroL.intensity = 0.7 + 3.0 * A.fire; heroL.position.copy(chest).add(V3(0.3, 0.2, 0.5));
    F('#1c2238', 0.03); renderer.toneMappingExposure = 1.25;
  } else {
    hemi.intensity = 1.0; hemi.color.set('#e8c0a0'); hemi.groundColor.set('#3a2418'); moonL.intensity = 0.15; keyL.intensity = 0.7; keyL.color.set('#ffe6c8'); keyL.position.set(NX + 8, 6, 10);
    gKey.intensity = 3.2; gHero.intensity = 2.0 + 2.5 * (A.gold || 0); gHero.position.copy(chest).add(V3(0.5, 0.5, 0.8)); gBell.intensity = 6;
    heroL.intensity = 1.2 + 1.5 * (A.gold || 0); heroL.position.copy(chest).add(V3(-0.3, 0.6, 0.8));
    F('#d8a080', 0.008); renderer.toneMappingExposure = 1.05;
  }
}

// ------------------------------------------------------------------ partículas
function particles(t, set, A, J) {
  const cx = camera.position.x;
  // lluvia: intensa en la calle (desde 52.6 s), en el taller (fuera y por las goteras) y en la tormenta
  const rainOn = set === 'city' ? smooth(prog(t, EV.rain[0], EV.rain[0] + 0.4)) : set === 'shop' ? 1 : set === 'slope' ? smooth(prog(t, EV.doleria - 0.6, EV.doleria)) : 0;
  const P = rainGeo.attributes.position.array, nOn = Math.floor(RAIN_N * rainOn);
  for (let i = 0; i < RAIN_N; i++) {
    const s = RNS[i];
    if (i >= nOn) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; continue; }
    const sp = 9 + 4 * s.d, ph = ((t * sp / 9 + s.a) % 1), slant = set === 'slope' ? 2.2 : 1.0;
    let x = cx - 7 + s.b * 14 - ph * slant, y = 9 - ph * 9.4, z = -6 + s.c * 10;
    if (set === 'shop' && !(x > OX + 3.4 || i % 9 === 0)) { y = -500; }
    P[i * 6] = x; P[i * 6 + 1] = y; P[i * 6 + 2] = z; P[i * 6 + 3] = x - 0.06 * slant; P[i * 6 + 4] = y - 0.36 - 0.18 * s.e; P[i * 6 + 5] = z;
  }
  rainGeo.attributes.position.needsUpdate = true; RAINL.visible = rainOn > 0;
  // niebla baja
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i];
    if (set === 'cem') mistPts.set(i, GX - 12 + s.a * 28 + 0.12 * t * (s.d - 0.3), 0.1 + s.b * 1.0, -9 + s.c * 10, [0.5, 0.6, 0.85], 0.2 * (0.5 + 0.5 * s.e), 1.8 + 2.4 * s.e);
    else if (set === 'hall') mistPts.set(i, HX - 7 + s.a * 14 + 0.1 * t * (s.d - 0.3), 0.05 + s.b * 0.6, -6 + s.c * 8, [0.4, 0.5, 0.75], 0.14 * (0.5 + 0.5 * s.e), 1.6 + 2 * s.e);
    else if (set === 'wall') mistPts.set(i, WX - 10 + s.a * 18 + 0.1 * t * (s.d - 0.3), 0.1 + s.b * 0.8, -8 + s.c * 9, [0.45, 0.55, 0.8], 0.16 * (0.5 + 0.5 * s.e), 2 + 2 * s.e);
    else if (set === 'slope') mistPts.set(i, LX - 8 + s.a * 22 + 0.3 * t * (s.d - 0.3), SLP_Y(LX - 8 + s.a * 22) + 0.2 + s.b * 1.4, -6 + s.c * 4, [0.5, 0.56, 0.75], 0.2 * (0.5 + 0.5 * s.e), 2 + 2.5 * s.e);
    else if (set === 'gauss') mistPts.set(i, NX - 30 + s.a * 50 + 0.2 * t * (s.d - 0.3), -1.0 + s.b * 1.4, -8 - s.c * 30, [1, 0.82, 0.66], 0.22 * (0.5 + 0.5 * s.e), 4 + 5 * s.e);
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  // motas en el aire
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'hall') o = [HX - 4 + s.a * 8, 0.2 + s.b * 5, -4 + s.c * 6, [0.7, 0.8, 1.0], 0.3];
    else if (set === 'ego') o = [POD_X - 0.8 + s.a * 1.8, POD_Y + s.b * 4, -0.8 + s.c * 1.6, [0.7, 0.8, 1.0], 0.4];
    else if (set === 'desk') o = [DX - 0.2 + s.a * 1.6, 0.6 + s.b * 3.4, -0.8 + s.c * 1.6, [1, 0.85, 0.6], 0.4];
    else if (set === 'shop') o = [OX - 3 + s.a * 6, 0.3 + s.b * 3, -2 + s.c * 3, [1, 0.8, 0.6], 0.25];
    else if (set === 'gauss') o = [NX - 6 + s.a * 12, -0.5 + s.b * 6, -5 + s.c * 7, [1, 0.86, 0.6], 0.3];
    if (!o) { dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); continue; }
    dustPts.set(i, o[0] + 0.05 * Math.sin(t * 0.5 + s.d * 6), o[1] + 0.06 * Math.sin(t * 0.6 + s.c * 6), o[2], o[3], o[4] * (0.4 + 0.6 * s.e), 0.008 + 0.012 * s.e);
  }
  dustPts.done();
  // oro: el estallido de la chispa, las gotas que exprime, las chispas del yunque y del fuego, los pulsos de la cima
  const hx = A.hip.x, hy = A.hip.y;
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (set === 'hall') {
      const ag = t - EV.obsesion - s.e * 0.15;
      if (ag > 0 && ag < 1.8 && i < 300) { const a2 = s.a * Math.PI * 2, sp = 0.5 + 1.6 * s.b; o = [hx + 0.05 + Math.cos(a2) * sp * ag, hy + 0.5 + Math.sin(a2) * sp * ag * 0.8 + 0.3 * ag, HERO_HALL.z + (s.c - 0.5) * 0.6, [1, 0.82, 0.45], 1.0 * (1 - ag / 1.8), 0.012 + 0.02 * s.d]; }
      else if (i >= 300 && t > EV.obsesion) { const ph = (t * 0.5 + s.a) % 1; o = [hx - 0.3 + s.b * 0.6, hy + ph * 1.6, HERO_HALL.z + (s.c - 0.5) * 0.4, [1, 0.82, 0.5], 0.6 * Math.sin(Math.PI * ph), 0.01 + 0.012 * s.e]; }
    } else if (set === 'cem' && t > EV.exprime - 0.4) {
      // gotas de oro que caen de su cuerpo al caminar
      const per = 0.9 + 0.6 * s.d, ph = ((t - EV.exprime) / per + s.a) % 1, t0 = t - ph * per, x0 = hipOf(W_CEM, t0).x + (s.b - 0.5) * 0.3, y0 = 0.6 + s.c * 0.7;
      const y = y0 - 4.9 * (ph * per) ** 2;
      if (y > 0.01 && i < 160) o = [x0, y, (s.e - 0.5) * 0.12, [1, 0.8, 0.42], 0.95, 0.014 + 0.01 * s.d];
    } else if (set === 'shop') {
      const per = 0.5, k = Math.floor((t - T.SHOP) / per), hitT = T.SHOP + k * per, ag = t - hitT;
      if (k >= 1 && ag < 0.7 && i < 120) { const a2 = -0.3 + s.a * 3.6, sp = 1.2 + 2.2 * s.b; o = [ANVIL_X + Math.cos(a2) * sp * ag, BENCH_TOP + 0.22 + Math.sin(a2) * sp * ag - 4 * ag * ag, (s.c - 0.5) * 0.4, [1, 0.75, 0.35], 1.0 * (1 - ag / 0.7), 0.01 + 0.012 * s.d]; }
      else if (i >= 120 && t > EV.fire) { const ph = (t * 0.7 + s.a) % 1; o = [FORGE_X + (s.b - 0.5) * 0.6, 1.0 + ph * 2.2, -0.6 + (s.c - 0.5) * 0.5, [1, 0.6, 0.25], 0.8 * Math.sin(Math.PI * ph) * smooth(prog(t, EV.fire, EV.fire + 0.4)), 0.012 + 0.014 * s.e]; }
    } else if (set === 'slope' && A.fire > 0.01) {
      const ph = (t * 0.9 + s.a) % 1; if (i < 200) o = [hx + 0.08 + (s.b - 0.5) * 0.35, hy + 0.35 + ph * 1.1, (s.c - 0.5) * 0.3, [1, 0.62, 0.25], 0.85 * Math.sin(Math.PI * ph) * A.fire, 0.012 + 0.014 * s.e];
    } else if (set === 'gauss') {
      const ph = (t * (0.08 + 0.06 * s.e) + s.a) % 1; o = [NX - 6 + s.b * 12, -0.6 + ph * 7, -5 + s.c * 7.5, [1, 0.84, 0.5], 0.6 * Math.sin(Math.PI * ph) * (0.6 + 0.4 * s.d), 0.012 + 0.024 * s.e];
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
const GRADE = { hall: '#c0ccee', cem: '#b8c8ee', ego: '#c8d0f0', desk: '#fff0e0', wall: '#c4d0f0', city: '#c8d0ee', shop: '#ffeede', slope: '#c4ccec', gauss: '#ffe6c4' };
const SP = (v) => { const p = S(v); return p; };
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
  if (set === 'hall') updateHall(t);
  if (set === 'cem') updateCem(t, A);
  if (set === 'ego') { updateEgo(t); egoActors(tq, fr); }
  if (set === 'wall') wallActors(tq, fr, A);
  if (set === 'city') { updateCity(t); cityActors(tq, fr); }
  if (set === 'shop') updateShop(t);
  if (set === 'slope') { updateSlope(t, A); slopeActors(tq, fr); }
  if (set === 'gauss') { updateGauss(tq, A); gaussCrowd(tq, fr); }
  const J = drawActor(PL[0], A, tq, fr, heroStyle(set, A, t));
  particles(t, set, A, J);
  renderer.setViewport(0, 0, W, H);
  renderer.render(scene, camera);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  const chest = S(J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2]));
  const heroOn = A.alpha > 0.05;
  const hl = [];
  if (set === 'hall') {
    MONO.forEach((M, i) => { const p = S(V3(M.x, M.glowY ?? 2.6, M.z + 0.3)); const dead = smooth(prog(t, EV.hits[i], EV.hits[i] + 0.7)); hl.push([p[0], p[1], 300, '110,160,255', 0.26 * (1 - dead) + 0.5 * pulse(t, EV.hits[i], 0.12)]); });
    hl.push([chest[0], chest[1], 260, '255,190,100', 0.55 * smooth(prog(t, EV.obsesion - 0.05, EV.obsesion + 0.25)) + 0.8 * pulse(t, EV.obsesion, 0.4)]);
  }
  if (set === 'cem') { const sp = S(SUN.position.clone()); if (sp[2] < 1) hl.push([sp[0], sp[1], 200, '190,210,255', 0.32]); hl.push([chest[0], chest[1], 190, '255,190,100', 0.12 + 0.35 * smooth(prog(t, EV.exprime - 0.6, EV.exprime + 0.3))]); }
  if (set === 'ego') { const p = S(V3(POD_X, POD_Y + 1.7, 0)); hl.push([p[0], p[1], 360, '140,170,255', 0.22]); }
  if (set === 'desk') { const p = S(V3(DESK_X0 + 0.6, DESK_TOP + 0.45, 0.1)); hl.push([p[0], p[1], 280, '255,190,110', 0.42]); hl.push([chest[0], chest[1], 160, '255,190,100', 0.2]); }
  if (set === 'wall') { const sp = S(SUN.position.clone()); if (sp[2] < 1) hl.push([sp[0], sp[1], 200, '190,210,255', 0.3]); if (LANTERN.visible) { const lp = S(LANTERN.getWorldPosition(V3(0, 0, 0))); hl.push([lp[0], lp[1], 260, '255,190,110', 0.5]); } hl.push([chest[0], chest[1], 170, '255,190,100', 0.12 + 0.3 * smooth(prog(t, CLIMB0, MANTLE1))]); }
  if (set === 'city') { const p = S(V3(PARTY_X, 1.5, FAC_Z + 0.1)); hl.push([p[0], p[1], 420, '90,130,255', 0.28]); hl.push([chest[0], chest[1], 150, '255,190,100', 0.18]); }
  if (set === 'shop') { const f = smooth(prog(t, EV.fire, EV.fire + 0.5)); const p = S(V3(FORGE_X, 1.1, -0.6)); hl.push([p[0], p[1], 500, '255,140,60', 0.5 * f + 0.6 * pulse(t, EV.fire, 0.3)]); hl.push([chest[0], chest[1], 200, '255,190,100', 0.15 + 0.35 * smooth(prog(t, EV.horas, EV.siguen + 0.6))]); }
  if (set === 'slope') hl.push([chest[0], chest[1], 320, '255,150,60', 0.7 * (A.fire || 0) + 0.5 * pulse(t, EV.fuego, 0.4)]);
  if (set === 'gauss') { const sp = S(SUN.position.clone()); if (sp[2] < 1) hl.push([sp[0], sp[1], 950, '255,190,110', 0.65, 'rays']); hl.push([chest[0], chest[1], 300, '255,190,100', 0.25 + 0.4 * (A.gold || 0)]); }
  for (const h of hl) { if (!heroOn && h[0] === chest[0]) continue; halo(h[0], h[1], h[2], h[3], h[4]); if (h[5] === 'rays') sunRays(h[0], h[1], 1, t, Math.PI * 0.62); }
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set]; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  // destellos: la chispa, la piedra, la fragua, el fuego del pecho y los pulsos de la cima
  let gold = 0.45 * pulse(t, EV.obsesion, 0.25) + 0.3 * pulse(t, EV.fire, 0.3) + 0.3 * pulse(t, EV.fuego, 0.3);
  if (set === 'gauss') { const [a, b] = EV.pulse; for (let k = 0; a + k < b - 0.3; k++) gold += 0.1 * pulse(t, a + k, 0.2); }
  if (gold > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,140,${Math.min(0.6, gold)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  const cold = set === 'slope' ? 0.35 * flash(t) : 0;
  if (cold > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(190,205,255,${Math.min(0.45, cold)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  vignette(set === 'gauss' ? 0.35 : set === 'desk' || set === 'shop' ? 0.55 : 0.62);
  // fundidos suaves a negro entre capítulos (el escritorio entra por corte seco desde el teatro)
  let bk = 0; for (const c of CUTS()) if (c !== T.DESK && c !== T.SHOP) bk = Math.max(bk, 1 - smooth(prog(Math.abs(t - c), 0.0, 0.3)));
  bk = Math.max(bk, 1 - smooth(prog(t, 0, 0.6)), smooth(prog(t, T.END - 0.5, T.END)));
  if (bk > 0.01) { ctx.fillStyle = `rgba(2,2,4,${bk})`; ctx.fillRect(0, 0, W, H); }
  if (set === 'shop') titleCard('03:00', SAFE.top + 120, 96, win(t, T.SHOP + 0.15, T.SLOPE - 0.15, 0.35), T.SHOP + 0.15, t);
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
