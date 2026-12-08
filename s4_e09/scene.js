// S4 E09 (ES) - "EL PRECIO DEL SILENCIO" - temporada 4, formato narrado cinematográfico, 100% original
// En una mesa azul fría cuenta su gran plan a cuatro siluetas: con cada frase se le escapan chispas doradas del pecho que
// se vuelven aplausos azules y se apagan; su medidor FUEGO cae de 100% a 15%. Esa noche, ante la hoja en blanco, está al 5%.
// Dos de la mesa le sonríen con máscaras, pero sus sombras se ríen cuando se da la vuelta. Se levanta, cierra la puerta de
// su taller (CLACK), voltea el celular y guarda la luz en el pecho. Seis meses en silencio (MES 1 -> MES 6) esculpiendo una
// obra dorada; abre las puertas de par en par y los de la mesa miran en silencio. Él, sereno, de perfil.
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
const TX = 0, DX = 40, WX = 80;                  // salón de la mesa social, escritorio nocturno, taller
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

// ------------------------------------------------------------------ 1. el salón de la mesa social, azul-gris frío: cuenta su plan a cuatro siluetas
const SAL_G = new THREE.Group(); scene.add(SAL_G);
const TBL_X0 = TX - 0.1, TBL_X1 = TX + 2.55, TBL_Z0 = -0.45, TBL_Z1 = 0.35, TBL_Y = 0.76;     // la mesa
const SAL_BZ = -2.3;                                                                          // pared del fondo
const GUEST_X = [TX + 0.3, TX + 0.9, TX + 1.5, TX + 2.1], GUEST_Z = -0.8, CHAIR_Y = 0.47;     // las cuatro siluetas
const HSEAT = V3(TX - 0.62, 0.48 + 0.06, 0.0);                                                // su taburete, en la cabecera
function wallpaperTex() {
  const [c, g] = canvas(512, 512), r = mulberry32(12);
  g.fillStyle = '#3a4458'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(160,180,220,0.13)'; g.lineWidth = 3;
  for (let x = 0; x < 512; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  for (let y = 32; y < 512; y += 64) for (let x = 32; x < 512; x += 64) { g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x + 9, y); g.lineTo(x, y + 12); g.lineTo(x - 9, y); g.closePath(); g.stroke(); }
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.06})`; g.fillRect(r() * 512, r() * 512, 3, 3); }
  return cvTex(c);
}
{
  const r = mulberry32(5);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 16), stdM('#ffffff', { map: tiled(T_WOOD, 7, 4), color: col('#6a6260'), roughness: 0.5 })); floor.rotation.x = -Math.PI / 2; floor.position.set(TX + 1, 0, -2); SAL_G.add(floor);
  // alfombra bajo la mesa
  box(SAL_G, stdM('#2a3448', { roughness: 1 }), TX - 1.2, TX + 3.6, 0, 0.01, -1.6, 1.0);
  // pared con papel pintado, zócalo, molduras, cuadros y ventanas de noche
  box(SAL_G, stdM('#ffffff', { map: tiled(wallpaperTex(), 6, 2), color: col('#8a94a8') }), TX - 7, TX + 9, 0, 4.2, SAL_BZ - 0.2, SAL_BZ);
  box(SAL_G, stdM('#20242e'), TX - 7, TX + 9, 0, 0.18, SAL_BZ, SAL_BZ + 0.04);
  box(SAL_G, stdM('#20242e'), TX - 7, TX + 9, 3.2, 3.26, SAL_BZ, SAL_BZ + 0.04);
  for (const [wx, ww] of [[TX - 3.4, 1.3], [TX + 4.6, 1.3]]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(ww, 1.8), basic(col('#101a32'))); win.position.set(wx, 1.9, SAL_BZ + 0.02); SAL_G.add(win);
    const fr = stdM('#1a1e26'); box(SAL_G, fr, wx - ww / 2 - 0.05, wx + ww / 2 + 0.05, 0.95, 1.0, SAL_BZ, SAL_BZ + 0.08); box(SAL_G, fr, wx - ww / 2 - 0.05, wx + ww / 2 + 0.05, 2.8, 2.85, SAL_BZ, SAL_BZ + 0.08); box(SAL_G, fr, wx - 0.025, wx + 0.025, 1.0, 2.8, SAL_BZ, SAL_BZ + 0.06);
    for (let k = 0; k < 8; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.08), basic(col(r() < 0.5 ? '#8aa0d0' : '#e0c890'))); l.position.set(wx - ww / 2 + 0.1 + r() * (ww - 0.2), 1.1 + r() * 1.5, SAL_BZ + 0.025); SAL_G.add(l); }
    const cur = stdM('#2a3248', { roughness: 1 }); box(SAL_G, cur, wx - ww / 2 - 0.35, wx - ww / 2 - 0.05, 0.2, 3.1, SAL_BZ + 0.05, SAL_BZ + 0.15); box(SAL_G, cur, wx + ww / 2 + 0.05, wx + ww / 2 + 0.35, 0.2, 3.1, SAL_BZ + 0.05, SAL_BZ + 0.15);
  }
  for (const [px, py, w, h] of [[TX - 1.6, 1.9, 0.7, 0.5], [TX + 3.2, 2.0, 0.6, 0.8]]) { box(SAL_G, stdM('#1a1c22'), px - w / 2, px + w / 2, py - h / 2, py + h / 2, SAL_BZ, SAL_BZ + 0.04); const p = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.1), stdM('#4a5a7a', { roughness: 0.8 })); p.position.set(px, py, SAL_BZ + 0.045); SAL_G.add(p); }
  // aparador con jarrón y una planta alta
  box(SAL_G, darkWood, TX + 5.2, TX + 6.8, 0, 0.85, SAL_BZ + 0.05, SAL_BZ + 0.5);
  cyl(SAL_G, stdM('#8a9ab8', { roughness: 0.3 }), TX + 5.6, 0.85, 1.2, SAL_BZ + 0.28, 0.08, 0.05, 14);
  cyl(SAL_G, stdM('#3a3230'), TX - 2.4, 0, 0.45, SAL_BZ + 0.5, 0.2, 0.25, 14);
  for (let k = 0; k < 9; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), stdM(k % 2 ? '#3a5040' : '#2e4434', { roughness: 0.9 })); s.position.set(TX - 2.4 + Math.cos(k * 2.1) * 0.2, 0.7 + k * 0.12, SAL_BZ + 0.5 + Math.sin(k * 2.1) * 0.15); SAL_G.add(s); }
  // la mesa: tablero, faldón y patas en las esquinas; encima platos, copas y una vela
  box(SAL_G, woodM, TBL_X0, TBL_X1, TBL_Y - 0.05, TBL_Y, TBL_Z0, TBL_Z1);
  box(SAL_G, darkWood, TBL_X0 + 0.05, TBL_X1 - 0.05, TBL_Y - 0.17, TBL_Y - 0.05, TBL_Z1 - 0.05, TBL_Z1 - 0.02);
  for (const [lx, lz] of [[TBL_X0 + 0.06, TBL_Z0 + 0.06], [TBL_X1 - 0.06, TBL_Z0 + 0.06], [TBL_X0 + 0.06, TBL_Z1 - 0.06], [TBL_X1 - 0.06, TBL_Z1 - 0.06]]) box(SAL_G, darkWood, lx - 0.03, lx + 0.03, 0, TBL_Y - 0.05, lz - 0.03, lz + 0.03);
  const plate = stdM('#d8dce4', { roughness: 0.3 }), glass = new THREE.MeshStandardMaterial({ color: col('#c8d8f0'), transparent: true, opacity: 0.45, roughness: 0.05 });
  for (const gx of GUEST_X) { cyl(SAL_G, plate, gx - 0.05, TBL_Y, TBL_Y + 0.015, -0.22, 0.12, 0.12, 20); cyl(SAL_G, glass, gx + 0.15, TBL_Y, TBL_Y + 0.16, -0.12, 0.03, 0.04, 12); }
  cyl(SAL_G, plate, TX + 0.12, TBL_Y, TBL_Y + 0.015, 0.05, 0.12, 0.12, 20);
  cyl(SAL_G, stdM('#e8e0d0'), TX + 1.2, TBL_Y, TBL_Y + 0.2, 0.0, 0.025, 0.025, 10);
  cyl(SAL_G, stdM('#c8ccd8', { roughness: 0.3, metalness: 0.6 }), TX + 1.85, TBL_Y, TBL_Y + 0.25, 0.05, 0.06, 0.04, 12);
  // las sillas de las siluetas (respaldo detrás de ellas) y su taburete sin respaldo
  for (const gx of GUEST_X) {
    box(SAL_G, darkWood, gx - 0.2, gx + 0.2, CHAIR_Y - 0.04, CHAIR_Y, GUEST_Z - 0.2, GUEST_Z + 0.2);
    box(SAL_G, darkWood, gx - 0.2, gx + 0.2, CHAIR_Y, CHAIR_Y + 0.5, GUEST_Z - 0.22, GUEST_Z - 0.18);
    for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) box(SAL_G, darkWood, gx + dx - 0.02, gx + dx + 0.02, 0, CHAIR_Y - 0.04, GUEST_Z + dz - 0.02, GUEST_Z + dz + 0.02);
  }
  cyl(SAL_G, darkWood, HSEAT.x, 0.44, 0.48, HSEAT.z, 0.19, 0.19, 18);
  for (const a of [0.6, 2.7, 4.8]) rod(SAL_G, darkWood, V3(HSEAT.x + 0.12 * Math.cos(a), 0.44, HSEAT.z + 0.12 * Math.sin(a)), V3(HSEAT.x + 0.19 * Math.cos(a), 0, HSEAT.z + 0.19 * Math.sin(a)), 0.02, 6);
  // lámpara colgante fría sobre la mesa
  rod(SAL_G, stdM('#1a1a1e'), V3(TX + 1.2, 4.2, -0.05), V3(TX + 1.2, 2.25, -0.05), 0.01);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.26, 24, 1, true), stdM('#2a3040', { side: THREE.DoubleSide, metalness: 0.4 })); shade.position.set(TX + 1.2, 2.15, -0.05); SAL_G.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), basic(col('#dfe8ff'))); bulb.position.set(TX + 1.2, 2.05, -0.05); SAL_G.add(bulb);
  glowSprite(SAL_G, TX + 1.2, 2.02, -0.05, 1.0, '#b8ccff', 0.4);
  fogPlane(SAL_G, TX + 1, 1.4, -1.9, 14, 2.6, '#5a6a8a', 0.12);
}
const salLamp = plight(SAL_G, '#c8d8ff', 6.0, 6, TX + 1.2, 1.95, -0.05);
const salFill = plight(SAL_G, '#5a70b0', 2.0, 9, TX - 2, 2.2, 2.5);

// ------------------------------------------------------------------ 2. el escritorio nocturno, apagado y frío: la hoja en blanco y ya no tiene hambre
function calTex(m) {
  const [c, g] = canvas(384, 512);
  g.fillStyle = '#ece6d8'; g.fillRect(0, 0, 384, 512);
  g.fillStyle = '#a02a22'; g.fillRect(0, 0, 384, 120);
  g.font = '900 78px "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('MES ' + m, 192, 62);
  g.strokeStyle = 'rgba(40,30,20,0.45)'; g.lineWidth = 2;
  for (let y = 150; y <= 490; y += 68) { g.beginPath(); g.moveTo(16, y); g.lineTo(368, y); g.stroke(); }
  for (let x = 16; x <= 368; x += 50.3) { g.beginPath(); g.moveTo(x, 150); g.lineTo(x, 490); g.stroke(); }
  g.fillStyle = 'rgba(160,40,30,0.8)'; g.font = '700 26px "DejaVu Sans", sans-serif';
  for (let k = 0; k < Math.min(35, 6 * m); k++) { const x = 16 + (k % 7) * 50.3 + 25, y = 150 + Math.floor(k / 7) * 68 + 34; if (m > 1) g.fillText('✕', x, y); }
  for (const x of [90, 294]) { g.fillStyle = '#333'; g.beginPath(); g.arc(x, 12, 9, 0, 7); g.fill(); }
  return cvTex(c);
}
const CAL_T = [1, 2, 3, 4, 5, 6].map(calTex);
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
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), basic(col('#3a3a40'))); bulb.position.set(DESK_X0 + 0.7, DESK_TOP + 0.5, 0.12); DESK_G.add(bulb);
  // pared con corcho de bocetos, estantería y ventana de noche (detrás de la mesa)
  box(DESK_G, stdM('#ffffff', { map: tiled(T_WALL, 4, 2), color: col('#6a5a50') }), DX - 6, DX + 6, 0, 4.5, -2.4, -2.2);
  box(DESK_G, stdM('#8a6a44', { roughness: 0.9 }), DX + 0.3, DX + 2.0, 1.25, 2.25, -2.2, -2.16);
  const r = mulberry32(8);
  for (let k = 0; k < 9; k++) { const sk = box(DESK_G, stdM(r() < 0.5 ? '#ece0c4' : '#d4c6a0'), 0, 0.3, 0, 0.22, 0, 0.004); sk.position.set(DX + 0.5 + r() * 1.3, 1.4 + r() * 0.75, -2.15); sk.rotation.z = (r() - 0.5) * 0.2; }
  for (let s = 0; s < 3; s++) { box(DESK_G, darkWood, DX + 2.4, DX + 3.9, 0.6 + s * 0.6, 0.64 + s * 0.6, -2.2, -1.9); for (let k = 0; k < 9; k++) box(DESK_G, stdM(bc[k % 4]), DX + 2.45 + k * 0.15, DX + 2.57 + k * 0.15, 0.64 + s * 0.6, 0.64 + s * 0.6 + 0.24 + r() * 0.1, -2.18, -1.95); }
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), basic(col('#2a3a68'))); win.position.set(DX - 1.6, 2.0, -2.18); DESK_G.add(win);
  box(DESK_G, darkWood, DX - 2.25, DX - 0.95, 1.2, 1.25, -2.2, -2.05); box(DESK_G, darkWood, DX - 1.63, DX - 1.57, 1.25, 2.75, -2.19, -2.16); box(DESK_G, darkWood, DX - 2.2, DX - 1.0, 1.97, 2.03, -2.19, -2.16);
  // calendario en la pared (MES 1) y la cama deshecha al fondo a la izquierda
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), stdM('#ffffff', { map: CAL_T[0], roughness: 0.9 })); cal.position.set(DX - 0.35, 1.75, -2.15); DESK_G.add(cal);
  box(DESK_G, stdM('#2a3040'), DX - 4.6, DX - 2.6, 0, 0.42, -2.2, -0.4); box(DESK_G, stdM('#3a4a6a', { roughness: 1 }), DX - 4.55, DX - 2.65, 0.42, 0.55, -2.15, -0.45);
  fogPlane(DESK_G, DX, 1.2, -1.6, 12, 2.6, '#3a4a6a', 0.12);
}
const moonBeam = new THREE.SpotLight(col('#9ab4ff'), 14, 9, 0.5, 0.6, 1.3); moonBeam.position.set(DX - 1.6, 2.6, -2.0); moonBeam.target.position.set(DX + 0.7, 0.6, 0.2); DESK_G.add(moonBeam); DESK_G.add(moonBeam.target);
const deskLamp = plight(DESK_G, '#ffc070', 0.0, 3, DESK_X0 + 0.7, DESK_TOP + 0.45, 0.15);
const deskBlue = plight(DESK_G, '#5a7ad0', 2.0, 6, DX - 4.4, 1.4, -1.4);

// ------------------------------------------------------------------ 3. el taller: cierra la puerta, trabaja seis meses en silencio y revela su obra dorada
const SHOP_G = new THREE.Group(); scene.add(SHOP_G);
const SH_BZ = -3.2, DOOR_X0 = WX + 0.8, DOOR_X1 = WX + 4.0, DOOR_H = 3.0, DOOR_Z = SH_BZ + 0.12;   // muro trasero y el gran vano con dos hojas correderas
const SEAM = (DOOR_X0 + DOOR_X1) / 2, LEAF_W = (DOOR_X1 - DOOR_X0) / 2;
const WB_X0 = WX - 1.7, WB_X1 = WX - 0.2, WB_Z0 = -2.95, WB_Z1 = -2.45, WB_Y = 0.9;          // banco de trabajo contra la pared
const PH_X = WX - 0.5, PH_Z = -2.6;                                                          // el celular sobre el banco
const SCU = V3(WX + 0.35, 0, -1.25);                                                         // la obra dorada
const WALK_Z = -2.2;                                                                         // franja por la que camina dentro del taller
const OUT_Z = -4.9, OUT_X = [WX + 1.35, WX + 2.05, WX + 2.85, WX + 3.55];                   // los de la mesa, fuera, mirando
function brickTex() {
  const [c, g] = canvas(512, 512), r = mulberry32(19);
  g.fillStyle = '#3a2a22'; g.fillRect(0, 0, 512, 512);
  for (let y = 0, row = 0; y < 512; y += 32, row++) for (let x = -(row % 2) * 32; x < 512; x += 64) {
    const v = 0.75 + r() * 0.35; g.fillStyle = `rgb(${Math.round(120 * v)},${Math.round(62 * v)},${Math.round(44 * v)})`; g.fillRect(x + 2, y + 2, 60, 28);
  }
  for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.1})`; g.fillRect(r() * 512, r() * 512, 3, 3); }
  return cvTex(c);
}
const SHOP = {};
{
  const r = mulberry32(23);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), stdM('#ffffff', { map: tiled(T_WOOD, 8, 5), color: col('#6a5442'), roughness: 0.6 })); floor.rotation.x = -Math.PI / 2; floor.position.set(WX + 1, 0, -2); SHOP_G.add(floor);
  const brick = stdM('#ffffff', { map: tiled(brickTex(), 4, 2), color: col('#b09080'), roughness: 0.9 });
  // muro trasero con el vano de la puerta
  box(SHOP_G, brick, WX - 6, DOOR_X0, 0, 4.6, SH_BZ - 0.25, SH_BZ);
  box(SHOP_G, brick, DOOR_X1, WX + 9, 0, 4.6, SH_BZ - 0.25, SH_BZ);
  box(SHOP_G, brick, DOOR_X0, DOOR_X1, DOOR_H, 4.6, SH_BZ - 0.25, SH_BZ);
  const steel = stdM('#2a2c30', { metalness: 0.7, roughness: 0.4 });
  box(SHOP_G, steel, DOOR_X0 - 2, DOOR_X1 + 2, DOOR_H + 0.02, DOOR_H + 0.1, DOOR_Z - 0.02, DOOR_Z + 0.05);           // riel de las hojas
  // las dos hojas correderas de madera con travesaños en Z
  const leafM = stdM('#ffffff', { map: tiled(T_WOOD, 1, 2), color: col('#7a5a3e'), roughness: 0.7 });
  SHOP.leaves = [0, 1].map((k) => {
    const g = new THREE.Group();
    box(g, leafM, -LEAF_W / 2, LEAF_W / 2, 0, DOOR_H, -0.04, 0.04);
    for (const y of [0.3, 1.5, 2.7]) box(g, darkWood, -LEAF_W / 2 + 0.05, LEAF_W / 2 - 0.05, y - 0.06, y + 0.06, 0.04, 0.07);
    const d = rod(g, darkWood, V3(-LEAF_W / 2 + 0.1, 0.36, 0.055), V3(LEAF_W / 2 - 0.1, 1.44, 0.055), 0.04);
    const hx = k === 0 ? LEAF_W / 2 - 0.15 : -LEAF_W / 2 + 0.15;
    box(g, steel, hx - 0.03, hx + 0.03, 1.0, 1.4, 0.07, 0.11);
    g.position.set(0, 0, DOOR_Z); SHOP_G.add(g); return g;
  });
  // fuera, tras la puerta: el salón azul donde esperan los de la mesa
  const outF = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), stdM('#ffffff', { map: tiled(T_WOOD, 4, 2), color: col('#4a5060'), roughness: 0.5 })); outF.rotation.x = -Math.PI / 2; outF.position.set(SEAM, 0.002, -7); SHOP_G.add(outF);
  box(SHOP_G, stdM('#ffffff', { map: tiled(wallpaperTex(), 4, 2), color: col('#6a7488') }), SEAM - 7, SEAM + 7, 0, 4.2, -9.0, -8.8);
  const ow = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.7), basic(col('#16223e'))); ow.position.set(SEAM + 0.9, 1.9, -8.78); SHOP_G.add(ow);
  // banco de trabajo con herramientas, tablones y estanterías de botes
  box(SHOP_G, woodM, WB_X0, WB_X1, WB_Y - 0.06, WB_Y, WB_Z0, WB_Z1);
  for (const [lx, lz] of [[WB_X0 + 0.05, WB_Z0 + 0.05], [WB_X1 - 0.05, WB_Z0 + 0.05], [WB_X0 + 0.05, WB_Z1 - 0.05], [WB_X1 - 0.05, WB_Z1 - 0.05]]) box(SHOP_G, darkWood, lx - 0.03, lx + 0.03, 0, WB_Y - 0.06, lz - 0.03, lz + 0.03);
  box(SHOP_G, darkWood, WB_X0 + 0.05, WB_X1 - 0.05, 0.25, 0.29, WB_Z0 + 0.05, WB_Z1 - 0.05);
  box(SHOP_G, stdM('#3a2a1e'), WB_X0 + 0.1, WB_X0 + 0.5, WB_Y, WB_Y + 0.12, WB_Z0 + 0.1, WB_Z0 + 0.3);
  for (let k = 0; k < 4; k++) cyl(SHOP_G, stdM(['#8a6a3a', '#5a6a7a', '#7a3a2a', '#6a6a3a'][k], { metalness: 0.4 }), WB_X0 + 0.65 + k * 0.12, WB_Y, WB_Y + 0.14 + 0.03 * k, WB_Z0 + 0.15, 0.04, 0.04, 10);
  // tablero de herramientas sobre el banco
  box(SHOP_G, stdM('#8a6a44', { roughness: 0.9 }), WB_X0, WB_X1, 1.2, 2.2, SH_BZ, SH_BZ + 0.04);
  for (let k = 0; k < 9; k++) { const tx = WB_X0 + 0.12 + k * 0.16; rod(SHOP_G, steel, V3(tx, 1.35 + r() * 0.3, SH_BZ + 0.06), V3(tx + (r() - 0.5) * 0.06, 1.75 + r() * 0.35, SH_BZ + 0.06), 0.012 + r() * 0.012, 6); }
  // estantería a la derecha del vano y tablones apoyados
  for (let s = 0; s < 4; s++) { box(SHOP_G, darkWood, DOOR_X1 + 0.6, DOOR_X1 + 2.2, 0.4 + s * 0.6, 0.44 + s * 0.6, SH_BZ, SH_BZ + 0.35); for (let k = 0; k < 6; k++) cyl(SHOP_G, stdM(['#6a5a4a', '#8a7a5a', '#4a5a6a'][k % 3]), DOOR_X1 + 0.75 + k * 0.24, 0.44 + s * 0.6, 0.6 + s * 0.6 + r() * 0.1, SH_BZ + 0.18, 0.07, 0.07, 10); }
  for (let k = 0; k < 4; k++) { const p = box(SHOP_G, stdM('#9a7a54'), -0.08, 0.08, 0, 2.6, -0.02, 0.02); p.position.set(WX - 3.2 + k * 0.22, 1.25, SH_BZ + 0.3); p.rotation.z = 0.12 + k * 0.02; }
  // caballetes y bloques de piedra a la izquierda
  for (const sx of [WX - 4.0, WX - 3.0]) { rod(SHOP_G, darkWood, V3(sx - 0.2, 0, -1.6), V3(sx, 0.7, -1.6), 0.03); rod(SHOP_G, darkWood, V3(sx + 0.2, 0, -1.6), V3(sx, 0.7, -1.6), 0.03); }
  box(SHOP_G, darkWood, WX - 4.2, WX - 2.8, 0.7, 0.76, -1.75, -1.45);
  for (let k = 0; k < 3; k++) box(SHOP_G, stoneM(T_STONE, 1, 1, '#8a8478'), WX - 5 + k * 0.5, WX - 4.6 + k * 0.5, 0, 0.35 + 0.1 * k, -2.6, -2.2);
  // bombillas colgantes y el pedestal de la obra
  SHOP.bulbs = [];
  for (const bx of [WX - 2.2, WX - 0.4, WX + 1.6, WX + 3.4]) { rod(SHOP_G, steel, V3(bx, 4.6, -1.4), V3(bx, 3.1, -1.4), 0.006); const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), basic(col('#ffd090'))); b.position.set(bx, 3.05, -1.4); SHOP_G.add(b); SHOP.bulbs.push([b, glowSprite(SHOP_G, bx, 3.05, -1.4, 0.8, '#ffc070', 0.35)]); }
  box(SHOP_G, stoneM(T_STONE, 1, 1, '#9a9080'), SCU.x - 0.45, SCU.x + 0.45, 0, 0.3, SCU.z - 0.45, SCU.z + 0.45);
  // calendario de pared (MES 1 -> MES 6) y la hoja que se levanta al pasar
  SHOP.cal = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.8), stdM('#ffffff', { map: CAL_T[0], roughness: 0.9 })); SHOP.cal.position.set(WX - 0.95, 2.45, SH_BZ + 0.02); SHOP_G.add(SHOP.cal);
  SHOP.flip = new THREE.Group(); SHOP.flip.position.set(WX - 0.95, 2.85, SH_BZ + 0.03); SHOP_G.add(SHOP.flip);
  SHOP.flipPage = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.8), stdM('#ffffff', { map: CAL_T[0], roughness: 0.9, side: THREE.DoubleSide })); SHOP.flipPage.position.set(0, -0.4, 0); SHOP.flip.add(SHOP.flipPage);
  fogPlane(SHOP_G, WX, 1.2, -2.6, 14, 2.6, '#7a5a3a', 0.12);
}
// la obra dorada: una llama facetada que crece pieza a pieza durante los seis meses
const GOLD_M = new THREE.MeshStandardMaterial({ map: T_GOLD, color: col('#ffd890'), metalness: 0.85, roughness: 0.25, emissive: col('#ff9a30'), emissiveIntensity: 0.35 });
const SCU_PIECES = [];
{
  const r = mulberry32(61), N = 11;
  for (let k = 0; k < N; k++) {
    const u = k / (N - 1), h = 0.3 + 0.22 + k * 0.2, s = 0.42 * (1 - 0.62 * u) + 0.05;
    const geo = k % 3 === 0 ? new THREE.OctahedronGeometry(s, 0) : k % 3 === 1 ? new THREE.DodecahedronGeometry(s * 0.85, 0) : new THREE.TetrahedronGeometry(s * 1.1, 0);
    const m = new THREE.Mesh(geo, GOLD_M); m.position.set(SCU.x + 0.12 * Math.sin(k * 1.3), h, SCU.z + 0.08 * Math.cos(k * 1.7)); m.rotation.set(r() * 3, r() * 3, r() * 3); m.scale.y = 1.25;
    SHOP_G.add(m); SCU_PIECES.push({ m, base: m.position.clone(), rot: m.rotation.clone() });
  }
  for (const [a, y] of [[0.7, 1.2], [-0.8, 1.45], [0.5, 1.9], [-0.55, 2.1]]) {       // alas/llamas laterales
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.9, 5), GOLD_M); m.position.set(SCU.x + Math.sign(a) * 0.28, y, SCU.z); m.rotation.z = -a; SHOP_G.add(m); SCU_PIECES.push({ m, base: m.position.clone(), rot: m.rotation.clone() });
  }
}
const SCU_GLOW = glowSprite(SHOP_G, SCU.x, 1.6, SCU.z + 0.3, 3.2, '#ffb860', 0.0);
const scuL = plight(SHOP_G, '#ffb060', 0, 9, SCU.x, 1.6, SCU.z + 0.6);
const shopWarm = plight(SHOP_G, '#ffc080', 2.0, 9, WX - 0.5, 2.8, 0.5);
const revealSpot = new THREE.SpotLight(col('#ffb460'), 0, 16, 0.55, 0.5, 1.1); revealSpot.position.set(SCU.x + 0.3, 2.6, SCU.z + 0.5); revealSpot.target.position.set(SEAM, 0.4, OUT_Z); SHOP_G.add(revealSpot); SHOP_G.add(revealSpot.target);
const outBlue = plight(SHOP_G, '#6a84c8', 2.4, 8, SEAM, 2.4, -6.5);
const DOOR_BEAM = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.5), new THREE.MeshBasicMaterial({ map: mistTex, color: col('#ffb860'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
DOOR_BEAM.rotation.x = -Math.PI / 2 + 0.25; DOOR_BEAM.position.set(SEAM, 0.05, -5.2); DOOR_BEAM.renderOrder = 4; SHOP_G.add(DOOR_BEAM);
// el celular del banco
const PHONE = new THREE.Group(); SHOP_G.add(PHONE);
const PH_SCREEN = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.15), basic(col('#6aa0ff'))); PH_SCREEN.rotation.x = -Math.PI / 2; PH_SCREEN.position.y = 0.006; PHONE.add(PH_SCREEN);
box(PHONE, stdM('#111216', { metalness: 0.5, roughness: 0.3 }), -0.042, 0.042, -0.005, 0.005, -0.082, 0.082);
const PH_GLOW = glowSprite(SHOP_G, PH_X, WB_Y + 0.1, PH_Z, 0.5, '#5a90ff', 0.5);
const phoneL = plight(SHOP_G, '#5a8aff', 1.2, 2.5, PH_X, WB_Y + 0.25, PH_Z + 0.2);
const doorFill = plight(SHOP_G, '#ffcf9a', 0, 8, SEAM - 0.7, 2.6, -1.4);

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
const T = { END: 79.6, DESK: 23.65, MASKS: 33.2, QUIT: 44.35, DOOR: 46.7, LAPSE: 58.45, REVEAL: 66.55 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['table', 0], ['desk', 'DESK'], ['masks', 'MASKS'], ['quit', 'QUIT'], ['door', 'DOOR'], ['lapse', 'LAPSE'], ['reveal', 'REVEAL']];
function setAt(t) { let s = 'table'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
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
  // E07
  sitSleep: { lean: 30, head: 46, ua_l: 14, fa_l: 40, ua_r: 10, fa_r: 44, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitAlert: { lean: -2, head: -6, ua_l: 20, fa_l: 60, ua_r: 24, fa_r: 64, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  pressDown: { lean: -2, head: -6, ua_l: 52, fa_l: 160, ua_r: 56, fa_r: 164, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  pressUp: { lean: -3, head: -10, ua_l: 166, fa_l: 174, ua_r: 170, fa_r: 176, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  carry: { lean: 2, head: 6, ua_l: 40, fa_l: 86, ua_r: 44, fa_r: 90, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  nod: { lean: 0, head: 18, ua_l: 34, fa_l: 128, ua_r: 30, fa_r: 136, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  // E08
  sitLook: { lean: 4, head: -2, ua_l: 22, fa_l: 64, ua_r: 26, fa_r: 68, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitHope: { lean: -2, head: -12, ua_l: 18, fa_l: 56, ua_r: 22, fa_r: 60, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitHunch: { lean: 34, head: 40, ua_l: 40, fa_l: 100, ua_r: 36, fa_r: 106, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitLow: { lean: 40, head: 56, ua_l: 36, fa_l: 86, ua_r: 32, fa_r: 92, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  handsUp: { lean: -2, head: -12, ua_l: 70, fa_l: 74, ua_r: 80, fa_r: 72, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  lampWalk: { lean: 4, head: -6, ua_l: 0, fa_l: 18, ua_r: 34, fa_r: 40, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  offer: { lean: 2, head: -4, ua_l: 8, fa_l: 14, ua_r: 74, fa_r: 92, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  // E09
  sitTalk: { lean: -2, head: -8, ua_l: 26, fa_l: 70, ua_r: 64, fa_r: 50, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitDesk: { lean: 14, head: 16, ua_l: 34, fa_l: 60, ua_r: 30, fa_r: 62, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  deskRest: { lean: 60, head: 22, ua_l: 60, fa_l: 70, ua_r: 56, fa_r: 74, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  laugh: { lean: -16, head: -34, ua_l: 30, fa_l: 110, ua_r: 120, fa_r: 30, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  spread: { lean: 2, head: -4, ua_l: -72, fa_l: 8, ua_r: 74, fa_r: 8, th_l: -10, sh_l: 0, th_r: 10, sh_r: 0 },
  carve: { lean: 6, head: -10, ua_l: 60, fa_l: 40, ua_r: 70, fa_r: 50, th_l: -8, sh_l: 0, th_r: 8, sh_r: 0 },
  phoneLook: { lean: 12, head: 34, ua_l: 30, fa_l: 120, ua_r: 26, fa_r: 112, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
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
// ------------------------------------------------------------------ el medidor FUEGO: cada vez que cuenta el plan se le escapa; en silencio vuelve a llenarse
const FUEL_LV = [80, 62, 45, 15];
function fuelAt(t) {
  let f = 100;
  EV.bursts.forEach((b, k) => { f = lerp(f, FUEL_LV[k], smooth(prog(t, b - 0.55, b - 0.1))); });
  f = lerp(f, 5, smooth(prog(t, EV.fuel, EV.fuel + 1.3)));
  f = lerp(f, 12, smooth(prog(t, EV.desapareciste - 3.5, T.LAPSE)));
  f = lerp(f, 100, smooth(prog(t, EV.guarda + 0.2, EV.dias + 0.4)));
  return f;
}

// ------------------------------------------------------------------ puertas correderas del taller, celular y obra
function doorsAt(t) {
  const cl = [SEAM - LEAF_W / 2, SEAM + LEAF_W / 2], op = [DOOR_X0 - LEAF_W / 2 + 0.1, DOOR_X1 + LEAF_W / 2 - 0.1];
  if (t < EV.door - 0.05) { const u = easeIn(prog(t, T.DOOR, EV.door - 0.05)); return [cl[0] - 0.75 * (1 - u), cl[1]]; }
  if (t < EV.reveal) return cl;
  const u = easeInOut(prog(t, EV.reveal, EV.reveal + 1.2));
  return [lerp(cl[0], op[0], u), lerp(cl[1], op[1], u)];
}
const leftHandle = (t) => V3(doorsAt(t)[0] + LEAF_W / 2 - 0.15, 1.2, DOOR_Z + 0.09);
const rightHandle = (t) => V3(doorsAt(t)[1] - LEAF_W / 2 + 0.15, 1.2, DOOR_Z + 0.09);
const FLIP = () => EV.anuncies + 0.25;
function phoneAt(t) {
  const f0 = FLIP() - 0.32, f1 = FLIP(), u = smooth(prog(t, f0, f1));
  const lift = Math.sin(Math.PI * u) * 0.07;
  const c = V3(PH_X, WB_Y + 0.006 + lift, PH_Z);
  return { c, rot: Math.PI * u, hand: V3(PH_X + 0.03, WB_Y + 0.03 + lift + 0.02 * (1 - u), PH_Z + 0.03), down: u > 0.5 };
}
const SCU_N = () => SCU_PIECES.length;
const pieceT = (k) => EV.pages[0] + 0.3 + k * (EV.pages[1] - EV.pages[0] - 0.6) / (SCU_N() - 1);     // instante en que aparece cada pieza
const monthAt = (t) => 1 + Math.min(5, Math.floor(prog(t, EV.pages[0], EV.pages[1]) * 6));
// punto de la obra donde trabaja ahora (sube con la obra)
function carvePt(t) { const k = clamp(Math.floor((t - EV.pages[0]) / ((EV.pages[1] - EV.pages[0]) / SCU_N())), 0, SCU_N() - 1); const p = SCU_PIECES[Math.min(k, 10)].base; return V3(SCU.x - 0.2, clamp(p.y, 0.7, 1.75), SCU.z + 0.25); }

// ------------------------------------------------------------------ planes de marcha
let W_DOOR, W_BENCH, W_ASIDE;
const flat = () => 0;
const DSTART = () => SEAM - 0.75 - 0.15 - 0.42;
function buildPlans() {
  W_DOOR = walkPlan(EV.steps.door, DSTART(), 0.36, flat);
  W_BENCH = walkPlan(EV.steps.bench, SEAM - 0.55, -0.36, flat);
  W_ASIDE = walkPlan(EV.steps.aside, SEAM, -0.4, flat);
}

// ------------------------------------------------------------------ protagonista
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0.6, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, db: 0, pen: 0 });
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = 0, Wp = null;
  const standY = supportDepth(PS.stand) + 0.022, F = fuelAt(t) / 100;
  r.fire = F > 0.07 ? 0.2 + 0.85 * F : 0.1 + 0.08 * Math.abs(Math.sin(t * 9)); r.cracks = 0.5;
  const seated = (sx, sy, sz, pull = 0.5) => { x = sx; y = sy; z = sz; r.pull = pull; r.legW.push({ side: 'r', amt: 1, w: V3(sx + 0.4, 0, sz + 0.22) }, { side: 'l', amt: 1, w: V3(sx + 0.31, 0, sz + 0.16) }); };
  if (set === 'table') {
    // cuenta su gran plan con entusiasmo; cada frase le cuesta fuego y la energía se le va
    seated(HSEAT.x, HSEAT.y, HSEAT.z);
    const e = 0.4 + 0.6 * F, q = { ...PS.sitTalk };
    q.ua_r += 28 * e * Math.sin(t * 4.1); q.fa_r += 30 * e * Math.sin(t * 5.3 + 1); q.ua_l += 14 * e * Math.sin(t * 3.3 + 2); q.fa_l += 20 * e * Math.sin(t * 4.7);
    q.head += 6 * e * Math.sin(t * 3.7); q.lean += 3 * Math.sin(t * 2.3);
    p = mix(breathe(q, t, 0.6), breathe(PS.sitLook, t, 0.5), 0.6 * (1 - F));
    for (const b of EV.bursts) { p.lean -= 8 * win(t, b - 0.6, b - 0.1, 0.12); p.head -= 6 * win(t, b - 0.6, b - 0.1, 0.12); }
    r.mood = F > 0.7 ? 'excited' : F > 0.35 ? 'smug' : 'unsure';
  } else if (set === 'desk') {
    // la hoja en blanco: se sienta, la mira, y sin hambre apoya la cabeza sobre la mesa
    x = STOOL_X + 0.03; y = STOOL_Y + 0.06; r.pull = 0.55;
    r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.36, 0, 0) }, { side: 'l', amt: 1, w: V3(x + 0.28, 0, 0) });
    const down = smooth(prog(t, EV.hambre - 0.4, EV.hambre + 0.9));
    p = mix(breathe(PS.sitDesk, t, 0.5), breathe(PS.deskRest, t, 0.3), down);
    const hd = 1 - down * 0.0;
    r.ikW.push({ side: 'r', amt: hd, w: V3(DESK_X0 + lerp(0.34, 0.3, down), DESK_TOP + 0.02, 0.04) }, { side: 'l', amt: hd, w: V3(DESK_X0 + lerp(0.18, 0.2, down), DESK_TOP + 0.02, -0.04) });
    r.mood = t < EV.hambre ? 'unsure' : 'tired';
  } else if (set === 'masks' || set === 'quit') {
    // escucha; cuando se da la vuelta, las sombras de detrás se ríen. Luego se levanta: se acabó contar
    const turn = EV.celebran - 0.1;
    r.fs = t < turn ? 1 : -1;
    if (t < EV.haz + 0.2) { seated(HSEAT.x, HSEAT.y, HSEAT.z); if (r.fs < 0) r.legW.forEach((q) => { q.w.x = HSEAT.x - (q.w.x - HSEAT.x); }); p = breathe(t < turn ? PS.sitLook : PS.sitHunch, t, 0.5); r.mood = t < EV.sonrien ? 'calm' : t < turn ? 'unsure' : 'hurt'; }
    else {
      const u = smooth(prog(t, EV.haz + 0.2, EV.haz + 1.0)), fxs = HSEAT.x - 0.4;
      r.pull = lerp(0.5, 0.08, u); z = HSEAT.z;
      p = mix(breathe(PS.sitHunch, t, 0.5), breathe(PS.tall, t, 0.6), smooth(prog(u, 0.25, 1))); p = mix(p, PS.crouch, 0.3 * Math.sin(Math.PI * u));
      x = lerp(HSEAT.x, HSEAT.x - 0.22, u); y = lerp(HSEAT.y, standY, easeOut(u));
      r.legW.push({ side: 'r', amt: 1, w: V3(lerp(fxs, x - 0.11, u), 0, z + 0.2) }, { side: 'l', amt: 1, w: V3(lerp(fxs + 0.09, x + 0.1, u), 0, z + 0.15) });
      r.mood = 'focus';
    }
  } else if (set === 'door') {
    z = WALK_Z;
    if (t < EV.door + 0.25) {
      // cierra la hoja corredera en silencio, de perfil
      Wp = W_DOOR; const o = walkActor(r, Wp, t, PS.tall, z); x = o.x; y = o.y; p = o.p;
      r.ikW.push({ side: 'r', amt: 1 - smooth(prog(t, EV.door + 0.05, EV.door + 0.25)), w: leftHandle(t) });
      r.mood = 'focus';
    } else if (t < EV.anuncies + 1.6) {
      // se gira y va al banco: voltea el celular boca abajo
      Wp = W_BENCH; r.fs = -1; const o = walkActor(r, Wp, t, PS.tall, z); x = o.x; y = o.y; p = o.p;
      const reach = win(t, FLIP() - 0.55, FLIP() + 0.45, 0.2);
      if (reach > 0) r.ikW.push({ side: 'r', amt: reach, w: phoneAt(t).hand });
      r.mood = 'focus';
    } else {
      // guarda toda la luz dentro del pecho
      const Hh = hipOf(W_BENCH, t); x = Hh.x; y = standY; r.fs = 1;
      r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.1, 0, z) }, { side: 'l', amt: 1, w: V3(x - 0.1, 0, z) });
      p = mix(breathe(PS.tall, t, 0.6), breathe(PS.chest, t, 0.5), smooth(prog(t, EV.anuncies + 2.2, EV.anuncies + 3.2)));
      p = mix(p, breathe(PS.breathIn, t, 0.6), 0.5 * smooth(prog(t, EV.expliques, T.LAPSE)));
      r.cracks = 0.6 + 0.6 * smooth(prog(t, EV.publiques, T.LAPSE)); r.spark = 0.3 + 0.5 * smooth(prog(t, EV.publiques, T.LAPSE));
      r.mood = 'serene';
    }
  } else if (set === 'lapse') {
    // seis meses en silencio: esculpe la obra golpe a golpe mientras arden sus grietas
    x = WX - 0.62; z = -1.0;
    const P = carvePt(t), hit = (t * 2.2) % 1, sw = Math.sin(Math.PI * clamp(hit / 0.7)) * (hit < 0.7 ? 1 : 0);
    const reachY = P.y;
    y = Math.min(standY, standY - 0.25 * clamp((1.0 - reachY) / 0.3));
    p = breathe(PS.carve, t, 0.4);
    r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.14, 0, z) }, { side: 'l', amt: 1, w: V3(x - 0.12, 0, z) });
    r.ikW.push({ side: 'l', amt: 1, w: P.clone().add(V3(-0.02, 0, 0)) }, { side: 'r', amt: 1, w: P.clone().add(V3(-0.2 - 0.12 * sw, 0.16 + 0.22 * sw, 0)) });
    r.hammer = true; r.cracks = 1.1 + 0.7 * prog(t, T.LAPSE, T.REVEAL); r.spark = 0.6; r.mood = 'focus';
  } else {
    // abre las puertas de par en par; se aparta y queda sereno de perfil junto a su obra, sin decir nada
    z = WALK_Z;
    if (t < EV.steps.aside[0] - 0.45) {
      x = SEAM - 0.02; y = standY;
      r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.14, 0, z) }, { side: 'l', amt: 1, w: V3(x - 0.14, 0, z) });
      p = mix(breathe(PS.tall, t, 0.6), PS.spread, smooth(prog(t, T.REVEAL, EV.reveal + 0.2)));
      const hold = 1 - smooth(prog(t, EV.reveal + 0.35, EV.reveal + 0.75));
      r.ikW.push({ side: 'r', amt: hold, w: rightHandle(t) }, { side: 'l', amt: hold, w: leftHandle(t) });
      r.mood = 'calm';
    } else {
      Wp = W_ASIDE; const turned = t > W_ASIDE.FE[W_ASIDE.FE.length - 1].t + 0.25; r.fs = turned ? 1 : -1;
      const o = walkActor(r, Wp, t, PS.tall, z); x = o.x; y = o.y; p = o.p; r.mood = 'serene';
    }
    r.gold = 0.5 * smooth(prog(t, EV.reveal, EV.reveal + 1.5)); r.cracks = 1.4; r.spark = 0.8;
  }
  if (set === 'lapse' || set === 'reveal') r.fire = 0.2 + 0.9 * F;
  r.pose = p; r.plan = Wp;
  if (y === null) y = supportDepth(p) + 0.022;
  r.hip = V3(x, y, z);
  return r;
}

// ------------------------------------------------------------------ las cuatro siluetas de la mesa, sus sombras y los que miran la obra
function guestFigs(t, set) {
  return GUEST_X.map((gx, k) => {
    let p = breathe(PS.sitStill, t, 0.5, k * 1.3);
    let clap = 0; for (const b of EV.bursts) clap = Math.max(clap, win(t, b - 0.2, b + 0.75, 0.12));
    if (clap > 0) { const q = { ...PS.sitClap }; q.fa_l += 18 * Math.sin(t * 22 + k); q.fa_r -= 18 * Math.sin(t * 22 + k); p = mix(p, q, clap); }
    p.head += 4 * Math.sin(t * 0.9 + k);
    const mask = set === 'masks' && k < 2;
    return { hip: V3(gx, CHAIR_Y + 0.06, GUEST_Z), pose: p, fs: -1, alpha: 1, st: ST_COLD, seed: 61 + k * 7, shadow: 0.3, face: mask ? null : { smile: 0.25 + 0.5 * clap }, mask, legW: [{ side: 'r', amt: 1, w: V3(gx - 0.38, 0, GUEST_Z + 0.2) }, { side: 'l', amt: 1, w: V3(gx - 0.3, 0, GUEST_Z + 0.15) }] };
  });
}
function shadowFigs(t) {
  const turn = EV.celebran - 0.1, L = smooth(prog(t, turn, turn + 0.35));
  return [0, 1].map((k) => {
    let p = breathe(PS.sitStill, t, 0.5, k);
    const q = { ...PS.laugh }; q.lean += 6 * Math.sin(t * 14 + k); q.head += 8 * Math.sin(t * 14 + k); q.ua_r += 12 * Math.sin(t * 9 + k);
    p = mix(p, q, L);
    return { hip: V3(GUEST_X[k] + 0.32, 1.0, SAL_BZ + 0.06), pose: p, fs: k ? 1 : -1, alpha: 0.35 + 0.45 * L, s: 1.45, st: ST_SHADOW, seed: 91 + k, shadow: 0, face: L > 0.3 ? { open: 0.9, wide: true, ink: '#9ab8ff' } : { smile: 0.2, ink: '#9ab8ff' } };
  });
}
function outsideFigs(t) {
  const a = smooth(prog(t, EV.reveal + 0.3, EV.reveal + 1.2)), w = smooth(prog(t, EV.reveal + 0.5, EV.reveal + 2.5));
  return OUT_X.map((ox, k) => {
    const p = breathe(k % 2 ? PS.stand : PS.crossed, t, 0.3, k);
    p.head += -6 + 3 * k;
    return { hip: V3(ox, supportDepth(p) + 0.022, OUT_Z - 0.25 * (k % 2)), pose: p, fs: -1, alpha: a, st: w > 0.5 ? ST_LIT : ST_COLD, seed: 61 + k * 7, shadow: 0.5, face: { smile: 0, wide: true } };
  });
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
      if (act.spark > 0.01) spark2D(Jp, ppm, act.spark);
      if (act.fire > 0.01) fire2D(Jp, ppm, act.fire, t);
      if (act.hammer) hammer2D(Jp, ppm);
      if (act.pen) pencil2D(Jp, ppm);
      if (act.db) dumbbell2D(Jp, ppm);
    },
    rim: style.rim, glow: style.glow, color: style.color, back: style.back, ink: style.ink,
  });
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
      post: f.mask ? maskFace : face({ ink: f.st.ink, ...(f.face || {}) }), pre: (Jp) => contactShadow(Jp, (f.shadow ?? 0.4) * f.alpha) }));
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

// martillo en la mano derecha (sigue el antebrazo)
function hammer2D(J, ppm) {
  const h = J.ha_r, e = J.el_r, dx = h[0] - e[0], dy = h[1] - e[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const tip = [h[0] + ux * ppm * 0.3, h[1] + uy * ppm * 0.3];
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = '#3a2614'; ctx.lineWidth = ppm * 0.03; ctx.beginPath(); ctx.moveTo(h[0] - ux * ppm * 0.04, h[1] - uy * ppm * 0.04); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
  ctx.strokeStyle = '#4a4e58'; ctx.lineWidth = ppm * 0.07; ctx.beginPath(); ctx.moveTo(tip[0] - uy * ppm * 0.07, tip[1] + ux * ppm * 0.07); ctx.lineTo(tip[0] + uy * ppm * 0.05, tip[1] - ux * ppm * 0.05); ctx.stroke();
  ctx.restore();
}
const ST_SHADOW = { color: '#141c34', back: '#0e1428', ink: '#04060e', glow: 'rgba(70,110,220,0.55)', rim: { col: 'rgba(120,160,255,0.8)', dx: -1.6, dy: -1.6, wid: 1.6, blur: 8, a: 0.8 } };
const ST_LIT = { color: '#b8b4c8', back: '#9a94a8', ink: '#141220', glow: 'rgba(255,190,110,0.4)', rim: goldRim(0.9) };
MOOD.tired = { closed: true, smile: -0.25 };
// máscara amable: óvalo blanco con ojos rasgados y una gran sonrisa pintada
function maskFace(J, k, f) {
  const hr = SEG.head * k, hx = J.head[0] + f * hr * 0.15, hy = J.head[1];
  ctx.save(); ctx.fillStyle = 'rgba(244,240,232,0.97)'; ctx.strokeStyle = '#1a1c28'; ctx.lineWidth = hr * 0.07;
  ctx.beginPath(); ctx.ellipse(hx, hy, hr * 0.78, hr * 0.95, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.lineWidth = hr * 0.1; ctx.lineCap = 'round';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + s * hr * 0.3, hy - hr * 0.18, hr * 0.15, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(hx, hy + hr * 0.1, hr * 0.45, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  ctx.fillStyle = 'rgba(230,120,120,0.35)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + s * hr * 0.5, hy + hr * 0.2, hr * 0.12, 0, 7); ctx.fill(); }
  ctx.restore();
}
// el medidor FUEGO (zona segura superior): barra con llama; parpadea en rojo cuando está casi vacío
function fuelMeter(v, a, t) {
  if (a <= 0.01) return;
  const w = 560, h = 96, x = TEXT_X - w / 2, y = SAFE.top + 20;
  const low = v <= 8, blink = low ? (Math.floor(t * 3) % 2 ? 0.45 : 1) : 1;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(10,8,6,0.72)'; rrect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = low ? `rgba(255,110,80,${0.9 * blink})` : 'rgba(255,200,110,0.9)'; ctx.stroke();
  ctx.font = `900 40px ${FONT}`; ctx.letterSpacing = '3px'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(255,170,70,0.9)'; ctx.shadowBlur = 14; ctx.fillStyle = low ? `rgba(255,130,100,${blink})` : '#ffd27a';
  ctx.fillText(`FUEGO: ${Math.round(v)}%`, x + 26, y + 34); ctx.shadowBlur = 0;
  const bx = x + 26, by = y + 62, bw = w - 52, bh = 18;
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; rrect(ctx, bx, by, bw, bh, 9); ctx.fill();
  const g = ctx.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, '#ff6a2a'); g.addColorStop(0.6, '#ffb84a'); g.addColorStop(1, '#ffe8a0');
  ctx.fillStyle = low ? `rgba(255,90,60,${blink})` : g; rrect(ctx, bx, by, Math.max(bh, bw * v / 100), bh, 9); ctx.fill();
  ctx.restore();
}
// ------------------------------------------------------------------ actualizaciones de decorado
function updateShop(t, set) {
  const [l, rr] = doorsAt(t); SHOP.leaves[0].position.x = l; SHOP.leaves[1].position.x = rr;
  const ph = phoneAt(t); PHONE.position.copy(ph.c); PHONE.rotation.x = ph.rot;
  PH_SCREEN.visible = !ph.down; PH_GLOW.material.opacity = ph.down ? 0 : 0.5; phoneL.intensity = ph.down ? 0 : 1.2;
  // calendario: MES 1 -> MES 6; la hoja anterior se levanta al pasar
  const m = set === 'lapse' || set === 'reveal' ? monthAt(t) : 1;
  SHOP.cal.material.map = CAL_T[m - 1]; SHOP.cal.material.needsUpdate = true;
  const seg = (EV.pages[1] - EV.pages[0]) / 6, k = Math.floor((t - EV.pages[0]) / seg), u = (t - EV.pages[0]) - k * seg;
  const flipping = set === 'lapse' && k >= 1 && k <= 5 && u < 0.35;
  SHOP.flip.visible = flipping;
  if (flipping) { SHOP.flipPage.material.map = CAL_T[k - 1]; SHOP.flipPage.material.needsUpdate = true; SHOP.flip.rotation.x = -Math.PI * 0.95 * easeOut(u / 0.35); }
  // la obra: cada pieza aparece con un pequeño destello; antes del taller no existe
  SCU_PIECES.forEach((P, i) => {
    const tk = pieceT(Math.min(i, SCU_N() - 1)), s = set === 'lapse' ? easeOut(prog(t, tk, tk + 0.3)) : set === 'reveal' ? 1 : 0;
    P.m.visible = s > 0.01; P.m.scale.setScalar(Math.max(0.01, s)); P.m.scale.y *= 1.25;
    P.m.rotation.y = P.rot.y + 0.15 * t;
  });
  const grown = set === 'reveal' ? 1 : set === 'lapse' ? prog(t, EV.pages[0], EV.pages[1]) : 0;
  GOLD_M.emissiveIntensity = 0.25 + 0.5 * grown + (set === 'reveal' ? 0.4 * smooth(prog(t, EV.reveal, EV.reveal + 1.5)) : 0);
  SCU_GLOW.material.opacity = 0.45 * grown; scuL.intensity = 4 * grown + (set === 'reveal' ? 6 * smooth(prog(t, EV.reveal, EV.reveal + 1.5)) : 0);
  const open = set === 'reveal' ? smooth(prog(t, EV.reveal, EV.reveal + 1.4)) : 0;
  revealSpot.intensity = 60 * open; DOOR_BEAM.material.opacity = 0.35 * open;
}
const ST_HERO = { color: '#f1e6d1', back: '#c2b49c', ink: '#120904' }, ST_GF = { color: '#ffd98a', back: '#e2a44a', ink: '#3a1e06' };
const COLD_SETS = { table: 1, desk: 1, masks: 1, quit: 1 };
function heroStyle(set, A, t) {
  const g = A.gold || 0, cold = !!COLD_SETS[set];
  return {
    color: lerpC(ST_HERO.color, ST_GF.color, g), back: lerpC(ST_HERO.back, ST_GF.back, g), ink: lerpC(ST_HERO.ink, ST_GF.ink, g), seed: 3,
    glow: g > 0.01 ? `rgba(255,190,90,${0.4 + 0.5 * g})` : cold ? 'rgba(150,190,255,0.34)' : 'rgba(255,190,100,0.45)',
    rim: cold ? coldRim(1) : goldRim(1),
    face: face({ ink: lerpC(ST_HERO.ink, ST_GF.ink, g), ...(MOOD[A.mood] || {}) }),
  };
}
// ------------------------------------------------------------------ cielo (solo se ve por las ventanas): noche azul
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  for (const [o, c] of [[0, '#02040a'], [0.45, '#0a1226'], [0.52, '#121c34'], [1, '#03050c']]) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = false; MOUNT.forEach((m) => { m.visible = false; }); CLOUDS.forEach((m) => { m.visible = false; });
  starPts.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50: el suelo queda a ~0.3 del borde inferior)
function camKeys(t, set, A) {
  const L = (a, b, u) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], u); return o; };
  const seq = (k) => { let i = 0; while (i < k.length - 2 && t >= k[i + 1][0]) i++; return L(k[i][1], k[i + 1][1], smooth(prog(t, k[i][0], k[i + 1][0]))); };
  const hx = A.hip.x;
  if (set === 'table') return seq([[0, { tx: TX + 0.5, ty: 1.3, tz: -0.4, d: 7.0, yaw: 0.06, el: 0.06 }], [EV.dices, { tx: TX + 0.48, ty: 1.22, tz: -0.4, d: 6.6, yaw: 0.1, el: 0.06 }], [T.DESK, { tx: TX + 0.45, ty: 1.18, tz: -0.4, d: 6.3, yaw: 0.14, el: 0.06 }]]);
  if (set === 'desk') return seq([[T.DESK, { tx: DX + 0.6, ty: 0.72, tz: 0, d: 4.0, yaw: 0.14, el: 0.05 }], [T.MASKS, { tx: DX + 0.62, ty: 0.66, tz: 0, d: 3.5, yaw: 0.22, el: 0.06 }]]);
  if (set === 'masks') return seq([[T.MASKS, { tx: TX - 0.42, ty: 1.3, tz: -0.7, d: 5.2, yaw: 0.04, el: 0.05 }], [EV.celebran, { tx: TX - 0.45, ty: 1.3, tz: -0.8, d: 4.9, yaw: 0.06, el: 0.05 }], [T.QUIT, { tx: TX - 0.45, ty: 1.3, tz: -0.8, d: 4.4, yaw: 0.08, el: 0.05 }]]);
  if (set === 'quit') return seq([[T.QUIT, { tx: HSEAT.x + 0.2, ty: 0.98, tz: -0.2, d: 4.8, yaw: 0.16, el: 0.05 }], [T.DOOR, { tx: HSEAT.x + 0.15, ty: 1.0, tz: -0.2, d: 4.5, yaw: 0.2, el: 0.05 }]]);
  if (set === 'door') {
    const a = { tx: hx + 0.2, ty: 1.15, tz: -2.6, d: 5.2, yaw: 0.14, el: 0.05 };
    const b = { tx: PH_X + 0.35, ty: 1.12, tz: -2.4, d: 4.0, yaw: 0.2, el: 0.05 };
    return L(a, b, smooth(prog(t, EV.steps.bench[0] + 0.6, FLIP() - 0.4)));
  }
  if (set === 'lapse') return seq([[T.LAPSE, { tx: WX + 0.02, ty: 1.35, tz: -1.6, d: 6.0, yaw: 0.1, el: 0.05 }], [T.REVEAL, { tx: WX + 0.05, ty: 1.4, tz: -1.6, d: 5.3, yaw: 0.16, el: 0.05 }]]);
  // la revelación: plano de las puertas; dolly-out continuo hasta el final
  const u = easeInOut(prog(t, EV.reveal + 0.4, T.END));
  return { tx: lerp(SEAM - 0.3, SEAM - 0.9, u), ty: lerp(1.45, 2.0, u), tz: lerp(-2.6, -2.4, u), d: lerp(6.6, 10.5, u), yaw: lerp(0.08, 0.16, u), el: 0.05 };
}
function applyCam(t, set, A) {
  camera = CAMS.F; VIEW.x0 = 0; VIEW.w = W;
  const c = camKeys(t, set, A);
  const tgt = V3(c.tx + 0.012 * Math.sin(t * 0.7), c.ty + 0.01 * Math.sin(t * 0.9), c.tz);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  const sh = 0.02 * pulse(t, EV.door, 0.15) * (set === 'door' ? 1 : 0) + 0.012 * pulse(t, EV.reveal, 0.3) * (set === 'reveal' ? 1 : 0);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  camera.near = 0.05; camera.far = 600; camera.updateProjectionMatrix(); camera.lookAt(tgt); camera.updateMatrixWorld();
  const sc = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  for (const p of [mistPts, goldPts, dustPts]) p.material.uniforms.scale.value = sc;
  skyMesh.position.copy(camera.position);
}

// ------------------------------------------------------------------ luces y ambiente
const GROUPS = { table: [SAL_G], masks: [SAL_G], quit: [SAL_G], desk: [DESK_G], door: [SHOP_G], lapse: [SHOP_G], reveal: [SHOP_G] };
const ALLG = [SAL_G, DESK_G, SHOP_G];
function setLights(t, set, A) {
  for (const g of ALLG) g.visible = false;
  for (const g of GROUPS[set]) g.visible = true;
  heroL.intensity = 0; heroL.color.set('#ffb060'); keyL.color.set('#b4c4e4'); moonL.color.set('#a8c4ff'); hemi.color.set('#6a80b8'); hemi.groundColor.set('#0a0c14');
  const chest = A.hip.clone().add(V3(0, 0.5, 0)); heroL.position.copy(chest).add(V3(0.3, 0.2, 0.5));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; }, fu = fuelAt(t) / 100;
  doorFill.intensity = set === 'door' ? 5 : set === 'lapse' ? 2 : set === 'reveal' ? 3 : 0;
  if (set === 'table' || set === 'masks' || set === 'quit') { hemi.intensity = 0.75; hemi.color.set('#7a8ab0'); moonL.intensity = 0.3; keyL.intensity = 0.55; keyL.position.set(TX + 3, 5, 8); heroL.intensity = 0.3 + 1.4 * fu; F('#141a28', 0.03); renderer.toneMappingExposure = 1.2; salLamp.intensity = 6.0; }
  else if (set === 'desk') { hemi.intensity = 0.95; hemi.color.set('#6a7ab0'); moonL.intensity = 0.8; moonL.position.set(DX - 3, 5, -6); keyL.intensity = 0.75; keyL.color.set('#8aa0d8'); keyL.position.set(DX + 3, 5, 8); heroL.intensity = 0.2; F('#0c1020', 0.03); renderer.toneMappingExposure = 1.25; }
  else if (set === 'door') { const g = smooth(prog(t, EV.publiques, T.LAPSE)); hemi.intensity = 1.0; hemi.color.set('#9a8a80'); moonL.intensity = 0.2; keyL.intensity = 0.9; keyL.color.set('#ffd8b0'); keyL.position.set(WX + 3, 5, 8); heroL.intensity = 0.3 + 1.2 * g; F('#1a1410', 0.03); renderer.toneMappingExposure = 1.18; shopWarm.intensity = 3.5; SHOP.bulbs.forEach(([b, s]) => { s.material.opacity = 0.25; }); }
  else if (set === 'lapse') { const u = prog(t, T.LAPSE, T.REVEAL); hemi.intensity = 0.7 + 0.4 * u; hemi.color.set('#e0b890'); hemi.groundColor.set('#2a1a10'); moonL.intensity = 0; keyL.intensity = 0.6; keyL.color.set('#ffd8b0'); keyL.position.set(WX + 3, 5, 8); heroL.intensity = 0.8 + 1.2 * u; F('#2a1c12', 0.025); renderer.toneMappingExposure = 1.1 + 0.05 * u; shopWarm.intensity = 2.0 + 2.5 * u; SHOP.bulbs.forEach(([b, s]) => { s.material.opacity = 0.35 + 0.2 * u; }); }
  else { const o = smooth(prog(t, EV.reveal, EV.reveal + 1.5)); hemi.intensity = 1.0; hemi.color.set('#e8c0a0'); hemi.groundColor.set('#2a1a10'); moonL.intensity = 0; keyL.intensity = 0.7; keyL.color.set('#ffe0c0'); keyL.position.set(WX + 4, 5, 8); heroL.intensity = 1.2; F(lerpC('#2a1c12', '#3a2818', o), 0.02); renderer.toneMappingExposure = 1.1; shopWarm.intensity = 4.5; outBlue.intensity = lerp(2.4, 0.8, o); }
}

// ------------------------------------------------------------------ partículas: chispas que se le escapan, estrellas azules que mueren, polvo de taller y luz que guarda
function particles(t, set, A, J) {
  RAINL.visible = false;
  for (let i = 0; i < MIST_N; i++) mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  mistPts.done();
  const cx = camera.position.x;
  const chest = J ? J.world([(J.neck[0] + J.hip[0]) * 0.5 + J.f * J.ppm * 0.05, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'table' && i < 120) {
      // estrellas/aplausos azules en la mesa: nacen al llegar las chispas y se apagan en ~1 s
      const k = i % 4, b = EV.bursts[k], ag = t - b - s.e * 0.15;
      if (ag > 0 && ag < 1.0) { const gx = GUEST_X[Math.floor(s.a * 4)], a2 = s.b * Math.PI * 2, sp = 0.25 + 0.5 * s.c; o = [gx - 0.2 + Math.cos(a2) * sp * ag, 1.25 + Math.sin(a2) * sp * ag * 0.6 + 0.25 * ag, GUEST_Z + 0.35 + (s.d - 0.5) * 0.3, [0.55, 0.75, 1.0], 0.9 * (1 - ag), 0.02 + 0.03 * s.d]; }
    } else if (set === 'lapse' || set === 'reveal' || set === 'door') o = [cx - 3 + s.a * 6, 0.2 + s.b * 3.2, -3 + s.c * 3, [1, 0.85, 0.62], 0.35];
    else if (set !== 'table') o = [cx - 2.5 + s.a * 5, 0.2 + s.b * 3.2, -2 + s.c * 2.6, [0.7, 0.8, 1.0], 0.3];
    if (!o) { dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); continue; }
    if (o.length === 5) dustPts.set(i, o[0] + 0.05 * Math.sin(t * 0.5 + s.d * 6), o[1] + 0.06 * Math.sin(t * 0.6 + s.c * 6), o[2], o[3], o[4] * (0.4 + 0.6 * s.e), 0.008 + 0.012 * s.e);
    else dustPts.set(i, ...o);
  }
  dustPts.done();
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (set === 'table') {
      // chispas doradas que salen del pecho hacia la mesa con cada frase
      const k = i % 4, b = EV.bursts[k], ag = (t - (b - 0.6) - s.e * 0.12) / 0.6;
      if (i < 240 && ag > 0 && ag < 1) {
        const gx = GUEST_X[Math.floor(s.a * 4)], P1 = V3(gx - 0.2, 1.25, GUEST_Z + 0.35), u = easeInOut(ag);
        o = [lerp(chest.x, P1.x, u), lerp(chest.y, P1.y, u) + Math.sin(Math.PI * u) * (0.35 + 0.3 * s.b), lerp(chest.z + 0.1, P1.z, u) + (s.c - 0.5) * 0.15, [1, 0.8, 0.4], 1.0, 0.012 + 0.012 * s.d];
      }
    } else if (set === 'door' && i < 200) {
      // la luz que guarda: motas doradas que entran en su pecho
      const g = smooth(prog(t, EV.publiques, T.LAPSE)), ph = (t * 0.5 + s.a) % 1;
      if (g > 0.01) { const a2 = s.b * Math.PI * 2, R = 1.4 * (1 - ph); o = [chest.x + Math.cos(a2) * R, chest.y + Math.sin(a2) * R * 0.8, chest.z + (s.c - 0.5) * 0.3, [1, 0.84, 0.5], g * Math.sin(Math.PI * ph), 0.01 + 0.012 * s.d]; }
    } else if (set === 'lapse') {
      // chispas del cincel y destello de cada pieza que aparece
      if (i < 160) { const ph = ((t * 2.2) % 1), ag = ph + s.e * 0.1; if (ag < 0.5) { const P = carvePt(t), a2 = s.a * Math.PI * 2, sp = 0.4 + 1.0 * s.b; o = [P.x + Math.cos(a2) * sp * ag, P.y + Math.sin(a2) * sp * ag, P.z + 0.1, [1, 0.85, 0.5], 0.9 * (1 - ag / 0.5), 0.006 + 0.008 * s.d]; } }
      else if (i < 360) { const k = (i - 160) % SCU_N(), tk = pieceT(k), ag = t - tk; if (ag > 0 && ag < 0.8) { const P = SCU_PIECES[k].base, a2 = s.a * Math.PI * 2, sp = 0.3 + 0.8 * s.b; o = [P.x + Math.cos(a2) * sp * ag, P.y + Math.sin(a2) * sp * ag, P.z + (s.c - 0.5) * 0.4, [1, 0.84, 0.45], 1 - ag / 0.8, 0.01 + 0.012 * s.d]; } }
    } else if (set === 'reveal') {
      const ph = (t * (0.08 + 0.06 * s.e) + s.a) % 1, o2 = smooth(prog(t, EV.reveal, EV.reveal + 1.5));
      o = [SEAM - 4 + s.b * 8, -0.2 + ph * 4, -6 + s.c * 6, [1, 0.84, 0.5], 0.55 * Math.sin(Math.PI * ph) * o2, 0.012 + 0.02 * s.e];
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
const GRADE = { table: '#c0cce8', masks: '#b8c6e8', quit: '#c0cce8', desk: '#b8c4e8', door: '#f0e0d0', lapse: '#fff0dc', reveal: '#ffeacc' };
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
  updateShop(t, set);
  if (set === 'table' || set === 'masks' || set === 'quit') drawGroup(PL[3], guestFigs(tq, set), V3(TX + 1.2, 0.9, GUEST_Z), fr);
  if (set === 'masks') drawGroup(PL[4], shadowFigs(tq), V3(TX + 0.9, 1.6, SAL_BZ + 0.06), fr);
  if (set === 'reveal') drawGroup(PL[3], outsideFigs(tq), V3(SEAM + 0.2, 0.9, OUT_Z - 0.1), fr);
  const J = drawActor(PL[0], A, tq, fr, heroStyle(set, A, t));
  particles(t, set, A, J);
  renderer.setViewport(0, 0, W, H);
  renderer.render(scene, camera);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  const chest = S(J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2])), fu = fuelAt(t) / 100;
  const hl = [];
  hl.push([chest[0], chest[1], 120 + 160 * fu, '255,170,80', 0.1 + 0.35 * fu]);
  if (set === 'table' || set === 'masks' || set === 'quit') { const p = S(V3(TX + 1.2, 2.0, -0.05)); hl.push([p[0], p[1], 380, '180,200,255', 0.22]); }
  if (set === 'desk') { const w = S(V3(DX - 1.6, 2.0, -2.18)); hl.push([w[0], w[1], 420, '120,150,255', 0.25]); }
  if (set === 'door') { const ph = phoneAt(t); if (!ph.down) { const p = S(ph.c.clone().add(V3(0, 0.03, 0))); hl.push([p[0], p[1], 170, '80,140,255', 0.45]); } }
  if (set === 'lapse' || set === 'reveal') { const p = S(V3(SCU.x, 1.6, SCU.z)); const g = set === 'reveal' ? 1 : prog(t, EV.pages[0], EV.pages[1]); hl.push([p[0], p[1], 520, '255,190,100', 0.15 + 0.35 * g + (set === 'reveal' ? 0.25 * smooth(prog(t, EV.reveal, EV.reveal + 1.5)) : 0)]); }
  if (set === 'reveal') { const p = S(V3(SEAM, 1.2, OUT_Z)); hl.push([p[0], p[1], 600, '255,190,110', 0.4 * smooth(prog(t, EV.reveal, EV.reveal + 1.5))]); }
  for (const h of hl) halo(h[0], h[1], h[2], h[3], h[4]);
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[set]; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  const flash = 0.15 * pulse(t, EV.door, 0.12) * (set === 'door' ? 1 : 0) + 0.55 * pulse(t, EV.reveal + 0.3, 0.5) * (t > EV.reveal + 0.3 ? 1 : 0);
  if (flash > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,140,${Math.min(0.7, flash)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  vignette(set === 'reveal' ? 0.4 : 0.58);
  let bk = 0; for (const c of CUTS()) bk = Math.max(bk, 1 - smooth(prog(Math.abs(t - c), 0.0, 0.28)));
  bk = Math.max(bk, 1 - smooth(prog(t, 0, 0.6)), smooth(prog(t, T.END - 0.5, T.END)));
  if (bk > 0.01) { ctx.fillStyle = `rgba(2,2,4,${bk})`; ctx.fillRect(0, 0, W, H); }
  fuelMeter(fuelAt(t), (1 - smooth(prog(t, EV.vuelvan, EV.vuelvan + 1.0))) * (1 - bk * 0.9) * smooth(prog(t, 0.3, 0.9)), t);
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
