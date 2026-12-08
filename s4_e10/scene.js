// S4 E10 (ES) - "EL DÍA QUE DECIDISTE NO RENDIRTE" - gran final de la temporada 4, formato narrado cinematográfico, 100% original
// Un puente de piedra monumental sobre un mar de nubes al crepúsculo: el stickman Kintsugi camina de perfil y mira atrás.
// Tres recuerdos en azul frío (el escritorio bajo la lluvia, tres puertas que se cierran, la cama mirando el techo); de vuelta
// en el puente bajo la tormenta cae de rodillas, se rompe por dentro y vuelve a levantarse. En primer plano cada grieta se
// llena de oro líquido y derrite el azul; cruza un corredor de brasas sin quemarse y llega al mirador de un amanecer cósmico.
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
const DX = 200, HX = 240, BX = 280;            // recuerdos: escritorio bajo la lluvia, pasillo de puertas, dormitorio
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

// ------------------------------------------------------------------ 1. el gran puente de piedra sobre el mar de nubes (crepúsculo, lluvia, corredor de brasas y mirador del amanecer)
const BRG_G = new THREE.Group(); scene.add(BRG_G);
const BR_X0 = -16, BR_X1 = 46, BR_Z = 1.35, TER_X0 = 44, TER_X1 = 54, TER_Z0 = -3.2, TER_Z1 = 2.4;
const PIERS = [-14, -5, 4, 13, 22, 31, 40];
const ARCH_X = [19.6, 21.9, 24.2, 26.5];                       // arcos de brasas del corredor de fuego
const BR_CLOUDS = [], EMBER_ARCHES = [], BRAZIERS = [], BR_LAMPS = [];
let FIRE_G = null, TER_G = null;
const bridgeStone = stoneM(T_STONE, 1, 1, '#8a8a96');
{
  const deckM = stdM('#ffffff', { map: tiled(T_STONE, 30, 1.3), color: col('#9a96a0'), roughness: 0.55 });
  box(BRG_G, deckM, BR_X0, BR_X1, -0.6, 0, -BR_Z, BR_Z);
  // camino central de losas más claras y juntas
  const run = new THREE.Mesh(new THREE.PlaneGeometry(BR_X1 - BR_X0, 1.1), stdM('#ffffff', { map: tiled(T_STONE, 31, 0.55), color: col('#b0a89c'), roughness: 0.4 }));
  run.rotation.x = -Math.PI / 2; run.position.set((BR_X0 + BR_X1) / 2, 0.002, 0); BRG_G.add(run);
  // tímpanos con arcos rebajados entre pilas y las pilas que se hunden en las nubes
  const spanM = stoneM(T_STONE, 0.4, 0.4, '#7a7884');
  for (let i = 0; i < PIERS.length - 1; i++) {
    const xa = PIERS[i] + 0.8, xb = PIERS[i + 1] - 0.8, cx = (xa + xb) / 2, R = (xb - xa) / 2, yS = -4.4, Rv = 2.9;
    const sh = new THREE.Shape(); sh.moveTo(xa, -0.6); sh.lineTo(xb, -0.6); sh.lineTo(xb, yS);
    for (let k = 0; k <= 24; k++) { const th = Math.PI * k / 24; sh.lineTo(cx + R * Math.cos(th), yS + Rv * Math.sin(th)); }
    sh.lineTo(xa, -0.6);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 2.5, bevelEnabled: false }); g.translate(0, 0, -1.25);
    BRG_G.add(new THREE.Mesh(g, spanM));
    // dovelas del arco (anillo un poco saliente)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 6, 40, Math.PI), stdM('#5a5866', { roughness: 0.9 })); ring.scale.set(R, Rv, 1); ring.position.set(cx, yS, 1.3); BRG_G.add(ring);
  }
  for (const px of PIERS) {
    box(BRG_G, spanM, px - 0.8, px + 0.8, -42, -0.6, -1.5, 1.5);
    box(BRG_G, stdM('#6a6874'), px - 1.0, px + 1.0, -1.0, -0.6, -1.6, 1.6);                // imposta
    const cw = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 38, 3), spanM); cw.rotation.y = Math.PI / 6; cw.position.set(px, -23, 1.5); cw.scale.z = 0.7; BRG_G.add(cw);   // tajamar
  }
  // pretil trasero: muro con paneles, albardilla y farolas cada 4 m; delante solo un bordillo bajo y farolas espaciadas
  const parM = stdM('#ffffff', { map: tiled(T_STONE, 20, 0.6), color: col('#a8a2a8'), roughness: 0.6 });
  box(BRG_G, parM, BR_X0, BR_X1, 0, 0.95, -BR_Z - 0.22, -BR_Z);
  box(BRG_G, stdM('#c8c0b8', { roughness: 0.5 }), BR_X0, BR_X1, 0.95, 1.05, -BR_Z - 0.28, -BR_Z + 0.06);
  for (let x = BR_X0 + 1; x < BR_X1 - 0.5; x += 2) box(BRG_G, stdM('#6a6670'), x + 0.15, x + 1.75, 0.22, 0.78, -BR_Z + 0.005, -BR_Z + 0.02);
  box(BRG_G, parM, BR_X0, BR_X1, 0, 0.2, BR_Z, BR_Z + 0.18);
  const lampHead = (x, z, h) => {
    cyl(BRG_G, metalM, x, 0, h, z, 0.05, 0.035, 8); cyl(BRG_G, metalM, x, 0, 0.14, z, 0.13, 0.13, 10);
    const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.26, 6, 1, true), stdM('#1a1a1e', { metalness: 0.6, side: THREE.DoubleSide, wireframe: true })); cage.position.set(x, h + 0.13, z); BRG_G.add(cage);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), basic(col('#ffd8a0'))); b.position.set(x, h + 0.13, z); BRG_G.add(b);
    const gs = glowSprite(BRG_G, x, h + 0.13, z, 1.0, '#ffc070', 0.5);
    cyl(BRG_G, metalM, x, h + 0.26, h + 0.34, z, 0.13, 0.02, 6);
    BR_LAMPS.push([b, gs]);
  };
  for (let x = BR_X0 + 2; x < BR_X1; x += 4) { box(BRG_G, parM, x - 0.22, x + 0.22, 0, 1.25, -BR_Z - 0.32, -BR_Z + 0.1); lampHead(x, -BR_Z - 0.11, 2.3); }
  for (const x of [-11, -7.2, 6.4, 16.6, 29.4, 37.6]) { box(BRG_G, parM, x - 0.14, x + 0.14, 0, 0.38, BR_Z - 0.02, BR_Z + 0.22); lampHead(x, BR_Z + 0.1, 2.0); }
  // dos torres-puerta monumentales (solo la pila trasera; el arco cruza muy alto y no tapa nunca al caminante)
  for (const gx of [-8.5, 33.5]) {
    box(BRG_G, parM, gx - 0.9, gx + 0.9, 0, 8.5, -BR_Z - 1.4, -BR_Z - 0.3);
    box(BRG_G, stdM('#c8c0b8'), gx - 1.05, gx + 1.05, 8.5, 8.8, -BR_Z - 1.55, -BR_Z - 0.15);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.2, 4), stdM('#5a5662', { roughness: 0.7 })); cap.rotation.y = Math.PI / 4; cap.position.set(gx, 9.9, -BR_Z - 0.85); BRG_G.add(cap);
    for (const y of [2.2, 4.6, 6.8]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.1), basic(col('#ffb860'))); w.position.set(gx, y, -BR_Z - 0.29); BRG_G.add(w); glowSprite(BRG_G, gx, y, -BR_Z - 0.2, 1.4, '#ffb060', 0.25); }
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.6, 8, 1), stdM('#6a1e1a', { side: THREE.DoubleSide, roughness: 1 })); flag.position.set(gx + 1.05, 6.0, -BR_Z - 0.85); flag.rotation.y = Math.PI / 2; BRG_G.add(flag);
  }
  // estatuas guardianas sobre pedestales del pretil trasero (siluetas de piedra con lanza)
  for (const sx of [-12.4, 2.0, 15.0, 40.0]) {
    box(BRG_G, parM, sx - 0.35, sx + 0.35, 0, 1.4, -BR_Z - 0.55, -BR_Z + 0.05);
    const sm = stdM('#8a8690', { roughness: 0.8 });
    cyl(BRG_G, sm, sx, 1.4, 2.5, -BR_Z - 0.25, 0.22, 0.16, 8); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), sm); hd.position.set(sx, 2.68, -BR_Z - 0.25); BRG_G.add(hd);
    rod(BRG_G, sm, V3(sx + 0.25, 1.4, -BR_Z - 0.2), V3(sx + 0.25, 3.1, -BR_Z - 0.2), 0.025);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 6), sm); tip.position.set(sx + 0.25, 3.2, -BR_Z - 0.2); BRG_G.add(tip);
  }
  // mar de nubes alrededor y por debajo (capas a distintas alturas; tonos que cambian con la luz)
  const r = mulberry32(23);
  for (let i = 0; i < 64; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false, toneMapped: false, color: col('#8a94c0'), opacity: 0.8, fog: false }));
    const far = i < 40, s = far ? 18 + r() * 26 : 5 + r() * 8;
    m.scale.set(s, s * 0.5, 1);
    m.position.set(-40 + r() * 120, far ? -6 - r() * 5 : -2.2 - r() * 2.5, far ? -14 - r() * 80 : (r() < 0.5 ? -3 - r() * 6 : 2.5 + r() * 4));
    m.renderOrder = far ? -2 : 2; BRG_G.add(m); BR_CLOUDS.push(m); m.userData.bx = m.position.x; m.userData.sp = 0.05 + r() * 0.12;
  }
  const floorCloud = new THREE.Mesh(new THREE.PlaneGeometry(600, 400), new THREE.MeshBasicMaterial({ map: cloudTex, color: col('#6a74a0'), transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, fog: false }));
  floorCloud.rotation.x = -Math.PI / 2; floorCloud.position.set(20, -9, -100); floorCloud.renderOrder = -3; BRG_G.add(floorCloud); BR_CLOUDS.push(floorCloud);
  fogPlane(BRG_G, 15, -1.6, -4.5, 90, 3.4, '#8a94c0', 0.28);

  // ---- el corredor de fuego: arcos de brasas, braseros y ascuas (solo en su tramo)
  FIRE_G = new THREE.Group(); BRG_G.add(FIRE_G);
  const emberM = new THREE.MeshStandardMaterial({ color: col('#2a1408'), emissive: col('#e85a10'), emissiveIntensity: 0.8, roughness: 0.8 });
  for (const ax of ARCH_X) {
    const a = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.06, 8, 48, Math.PI), emberM); a.rotation.y = Math.PI / 2; a.position.set(ax, 0.5, 0); a.scale.y = 1.3; FIRE_G.add(a);
    for (const s of [-1, 1]) cyl(FIRE_G, metalM, ax, 0, 0.5, s * 1.5, 0.08, 0.08, 8);
    for (let k = 0; k <= 10; k++) { const th = Math.PI * k / 10; glowSprite(FIRE_G, ax, 0.5 + 1.3 * 1.5 * Math.sin(th), 1.5 * Math.cos(th), 0.55, '#ff8a30', 0.4); }
    EMBER_ARCHES.push(a);
  }
  for (let i = 0; i < 6; i++) {
    const bx = 19 + i * 1.6, bz = -BR_Z + 0.25;
    cyl(FIRE_G, metalM, bx, 0, 0.75, bz, 0.04, 0.06, 6);
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), stdM('#2a1c14', { metalness: 0.6, side: THREE.DoubleSide })); bowl.position.set(bx, 0.92, bz); FIRE_G.add(bowl);
    const fl = glowSprite(FIRE_G, bx, 1.0, bz, 0.8, '#ffa040', 0.85); BRAZIERS.push(fl);
  }
  const coalM = new THREE.MeshBasicMaterial({ color: col('#ff8a30'), toneMapped: false });
  for (let i = 0; i < 90; i++) { const c = new THREE.Mesh(new THREE.DodecahedronGeometry(0.02 + r() * 0.03, 0), coalM); c.position.set(19 + r() * 9, 0.01, (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.55)); FIRE_G.add(c); }

  // ---- el mirador final: terraza redonda en el extremo del puente, abierta al amanecer
  TER_G = new THREE.Group(); BRG_G.add(TER_G);
  const terM = stdM('#ffffff', { map: tiled(T_STONE, 6, 4), color: col('#b8a898'), roughness: 0.45 });
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 4.6, 0.6, 48), terM); disk.position.set(49, -0.3, -0.4); TER_G.add(disk);
  const under = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 1.2, 30, 24), spanM); under.position.set(49, -15.6, -0.4); TER_G.add(under);
  const rail = stdM('#d8c8b4', { roughness: 0.5 });
  // balaustrada solo en el arco del fondo (detrás de él) para no tapar nunca sus pies
  for (let k = 0; k <= 26; k++) {
    const th = -Math.PI * 0.95 + Math.PI * 0.9 * k / 26, x = 49 + 5.0 * Math.cos(th), z = -0.4 + 5.0 * Math.sin(th);
    if (x < 45) continue;
    cyl(TER_G, rail, x, 0, 0.9, z, 0.06, 0.06, 8);
  }
  const top = new THREE.Mesh(new THREE.TorusGeometry(5.0, 0.07, 6, 80, Math.PI * 0.82), rail); top.rotation.x = -Math.PI / 2; top.rotation.z = Math.PI * 0.065; top.position.set(49, 0.95, -0.4); TER_G.add(top);
  for (const k of [0.15, 0.5, 0.85]) { const th = -Math.PI * 0.95 + Math.PI * 0.9 * k, x = 49 + 5.0 * Math.cos(th), z = -0.4 + 5.0 * Math.sin(th); box(TER_G, rail, x - 0.18, x + 0.18, 0, 1.2, z - 0.18, z + 0.18); const lm = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), basic(col('#ffe0b0'))); lm.position.set(x, 1.35, z); TER_G.add(lm); glowSprite(TER_G, x, 1.35, z, 0.9, '#ffc890', 0.4); }
  // rosa de los vientos dorada incrustada en el suelo
  const rose = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.2, 48), basic(col('#e8b860'))); rose.rotation.x = -Math.PI / 2; rose.position.set(49, 0.004, -0.4); TER_G.add(rose);
  for (let k = 0; k < 8; k++) { const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.06, k % 2 ? 0.8 : 1.15), basic(col('#e8b860'))); sp.rotation.x = -Math.PI / 2; sp.rotation.z = k * Math.PI / 4; sp.position.set(49, 0.005, -0.4); sp.geometry.translate(0, (k % 2 ? 0.4 : 0.575), 0); TER_G.add(sp); }
}
const brKey = new THREE.DirectionalLight(col('#ffc890'), 0); brKey.position.set(60, 8, -40); brKey.target.position.set(20, 0, 0); BRG_G.add(brKey); BRG_G.add(brKey.target);
const brFill = plight(BRG_G, '#8a9ad0', 2.0, 12, 0, 3, 3);
const fireL = plight(BRG_G, '#ff9040', 0, 9, 23, 2.2, 0.6, 1.3);
const fireL2 = plight(BRG_G, '#ffb060', 0, 7, 23, 1.0, -0.9, 1.3);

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
// gotas y regueros de lluvia que corren por el cristal (la textura se desplaza en cada fotograma)
const rainStreakTex = (() => { const [c, g] = canvas(256, 512), r = mulberry32(19);
  for (let i = 0; i < 70; i++) { const x = r() * 256, y = r() * 512, L = 20 + r() * 90; const gr = g.createLinearGradient(0, y, 0, y + L); gr.addColorStop(0, 'rgba(200,220,255,0)'); gr.addColorStop(1, `rgba(220,235,255,${0.35 + r() * 0.4})`); g.strokeStyle = gr; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y + L); g.stroke(); g.fillStyle = 'rgba(230,240,255,0.6)'; g.beginPath(); g.arc(x, y + L, 1.5 + r() * 1.5, 0, 7); g.fill(); }
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(220,235,255,${0.2 + r() * 0.35})`; g.beginPath(); g.arc(r() * 256, r() * 512, 0.8 + r() * 1.8, 0, 7); g.fill(); }
  const t = cvTex(c, [1, 1]); return t; })();
const RAIN_WIN = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), new THREE.MeshBasicMaterial({ map: rainStreakTex, transparent: true, depthWrite: false, toneMapped: false, color: col('#c8d8ff') }));
RAIN_WIN.position.set(DX - 1.6, 2.0, -2.17); DESK_G.add(RAIN_WIN);
{ const city = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.0), new THREE.MeshBasicMaterial({ map: T_CITY, toneMapped: false, color: col('#8a9ac8') })); city.position.set(DX - 1.6, 1.85, -2.175); DESK_G.add(city); }

// ------------------------------------------------------------------ 3. recuerdo: el pasillo de las tres puertas que se cierran sin explicación (azul frío)
const DOOR_G = new THREE.Group(); scene.add(DOOR_G);
const DW_Z = -1.6, DOOR_W = 0.86, DOOR_H = 2.15, DOORS_X = [HX + 0.65, HX + 1.75, HX + 2.85];
const DOOR_LEAVES = [], DOOR_SPILL = [], DOOR_LIGHTS = [];
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), stdM('#ffffff', { map: tiled(T_STONE, 8, 4), color: col('#4a5468'), roughness: 0.25, metalness: 0.3 })); floor.rotation.x = -Math.PI / 2; floor.position.set(HX + 1, 0, -0.5); DOOR_G.add(floor);
  const wallM = stdM('#ffffff', { map: tiled(T_WALL, 4, 2), color: col('#4a5670'), roughness: 0.85 });
  // pared con tres huecos reales; detrás de cada uno, la habitación iluminada que se apaga al cerrar
  const xs = [HX - 5, ...DOORS_X.flatMap((x) => [x - DOOR_W / 2, x + DOOR_W / 2]), HX + 8];
  for (let i = 0; i < xs.length; i += 2) box(DOOR_G, wallM, xs[i], xs[i + 1], 0, 3.4, DW_Z - 0.18, DW_Z);
  for (const x of DOORS_X) box(DOOR_G, wallM, x - DOOR_W / 2, x + DOOR_W / 2, DOOR_H, 3.4, DW_Z - 0.18, DW_Z);
  box(DOOR_G, stdM('#1a1e28'), HX - 5, HX + 8, 0, 0.12, DW_Z, DW_Z + 0.02);
  const frM = stdM('#2a2e3a', { roughness: 0.5, metalness: 0.3 });
  DOORS_X.forEach((x, k) => {
    box(DOOR_G, frM, x - DOOR_W / 2 - 0.07, x - DOOR_W / 2, 0, DOOR_H + 0.07, DW_Z - 0.2, DW_Z + 0.05);
    box(DOOR_G, frM, x + DOOR_W / 2, x + DOOR_W / 2 + 0.07, 0, DOOR_H + 0.07, DW_Z - 0.2, DW_Z + 0.05);
    box(DOOR_G, frM, x - DOOR_W / 2 - 0.07, x + DOOR_W / 2 + 0.07, DOOR_H, DOOR_H + 0.07, DW_Z - 0.2, DW_Z + 0.05);
    // la habitación de detrás: luz cálida que se ve por el hueco
    const back = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W + 0.6, DOOR_H + 0.4), basic(col('#ffcf90'))); back.position.set(x, DOOR_H / 2, DW_Z - 1.2); DOOR_G.add(back);
    box(DOOR_G, stdM('#3a3020'), x - DOOR_W / 2 - 0.3, x + DOOR_W / 2 + 0.3, 0, 0.01, DW_Z - 1.2, DW_Z - 0.18);
    box(DOOR_G, stdM('#2a2418'), x - DOOR_W / 2 - 0.3, x - DOOR_W / 2 - 0.28, 0, DOOR_H + 0.4, DW_Z - 1.2, DW_Z - 0.18);
    box(DOOR_G, stdM('#2a2418'), x + DOOR_W / 2 + 0.28, x + DOOR_W / 2 + 0.3, 0, DOOR_H + 0.4, DW_Z - 1.2, DW_Z - 0.18);
    // la hoja: bisagra a la izquierda, abre hacia dentro de la habitación
    const pv = new THREE.Group(); pv.position.set(x - DOOR_W / 2 + 0.01, 0, DW_Z - 0.09); DOOR_G.add(pv);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W - 0.02, DOOR_H - 0.01, 0.05), stdM('#3a4462', { roughness: 0.45, metalness: 0.2 })); leaf.position.set((DOOR_W - 0.02) / 2, DOOR_H / 2, 0); pv.add(leaf);
    for (const [y0, y1] of [[0.25, 0.95], [1.15, 1.95]]) { const pn = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W - 0.24, y1 - y0, 0.02), stdM('#252c40', { roughness: 0.4 })); pn.position.set((DOOR_W - 0.02) / 2, (y0 + y1) / 2, 0.03); pv.add(pn); }
    const kn = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), stdM('#8a8a90', { metalness: 0.9, roughness: 0.2 })); kn.position.set(DOOR_W - 0.12, 1.0, 0.05); pv.add(kn);
    DOOR_LEAVES.push(pv);
    // el abanico de luz que la puerta abierta derrama en el suelo del pasillo
    const spill = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W, 1.8), new THREE.MeshBasicMaterial({ color: col('#ffc890'), transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    spill.rotation.x = -Math.PI / 2; spill.position.set(x + 0.15, 0.004, DW_Z + 0.9); DOOR_G.add(spill); DOOR_SPILL.push(spill);
    DOOR_LIGHTS.push(plight(DOOR_G, '#ffc080', 3.5, 4.5, x, 1.4, DW_Z - 0.6, 1.4));
    // número de puerta y placa
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.12), new THREE.MeshBasicMaterial({ map: labelTex([{ t: String(301 + k * 2), size: 70, y: 45, c: '#d8c8a0' }], 192, 90, { bg: '#1a1a1e' }) })); plate.position.set(x, DOOR_H + 0.25, DW_Z + 0.01); DOOR_G.add(plate);
  });
  // techo bajo con fluorescentes fríos, tuberías, extintor, banco de espera, cartel de salida y un pasillo que se pierde al fondo
  box(DOOR_G, stdM('#2a3040'), HX - 5, HX + 8, 3.4, 3.5, DW_Z - 0.2, 3);
  for (const x of [HX - 1.5, HX + 1.3, HX + 4.1]) { box(DOOR_G, stdM('#3a4050'), x - 0.6, x + 0.6, 3.32, 3.4, -0.4, -0.2); const tube = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.03, 0.1), basic(col('#d8e8ff'))); tube.position.set(x, 3.31, -0.3); DOOR_G.add(tube); glowSprite(DOOR_G, x, 3.25, -0.3, 1.6, '#a8c8ff', 0.25); }
  rod(DOOR_G, metalM, V3(HX - 5, 3.15, DW_Z + 0.12), V3(HX + 8, 3.15, DW_Z + 0.12), 0.05);
  rod(DOOR_G, stdM('#5a3a2a', { metalness: 0.5 }), V3(HX - 5, 3.0, DW_Z + 0.1), V3(HX + 8, 3.0, DW_Z + 0.1), 0.03);
  cyl(DOOR_G, stdM('#a02a22', { metalness: 0.3, roughness: 0.4 }), HX + 4.6, 0.3, 0.85, DW_Z + 0.12, 0.08, 0.08, 14);
  box(DOOR_G, darkWood, HX - 2.6, HX - 1.2, 0.44, 0.5, DW_Z + 0.05, DW_Z + 0.45); for (const lx of [-2.55, -1.25]) box(DOOR_G, metalM, HX + lx - 0.03, HX + lx + 0.03, 0, 0.44, DW_Z + 0.1, DW_Z + 0.4);
  const exitS = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.18), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'SALIDA', size: 60, y: 45, c: '#8aff9a' }], 256, 90, { bg: '#0a2a14' }), toneMapped: false })); exitS.position.set(HX - 2.0, 2.75, DW_Z + 0.01); DOOR_G.add(exitS); glowSprite(DOOR_G, HX - 2.0, 2.75, DW_Z + 0.1, 0.8, '#6aff8a', 0.25);
  for (const [x, c] of [[HX - 3.6, '#6a7a9a'], [HX + 5.6, '#7a6a5a']]) { box(DOOR_G, stdM('#14161c'), x - 0.32, x + 0.32, 1.2, 1.95, DW_Z, DW_Z + 0.02); box(DOOR_G, stdM(c, { roughness: 0.7 }), x - 0.28, x + 0.28, 1.24, 1.91, DW_Z + 0.02, DW_Z + 0.025); }
  // ventana lateral con lluvia al fondo del pasillo
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.5), basic(col('#2a3a6a'))); win.position.set(HX + 6.6, 1.8, DW_Z + 0.005); DOOR_G.add(win);
  fogPlane(DOOR_G, HX + 1, 1.3, DW_Z + 0.4, 14, 2.6, '#5a6a9a', 0.12);
}
const doorHall = plight(DOOR_G, '#8aa4e0', 5.0, 12, HX + 1, 3.0, 1.8);

// ------------------------------------------------------------------ 1-2. el dormitorio: de noche (azul frío, frente a su holograma) y al alba (06:00)
const BED_G = new THREE.Group(); scene.add(BED_G);
const BED_X0 = BX - 2.3, BED_X1 = BX - 0.2, BED_Z0 = -1.75, BED_Z1 = -0.1, MAT_Y = 0.58;
const NS_X0 = BX + 0.02, NS_X1 = BX + 0.4, NS_TOP = 0.56, NS_Z = -1.97;                  // mesita de noche con el despertador
const CLOCK_X = BX + 0.21, CLOCK_Y = NS_TOP + 0.07, CLOCK_Z = NS_Z;
const WIN_X0 = BX + 1.4, WIN_X1 = BX + 2.9, WIN_Y0 = 0.85, WIN_Y1 = 2.55, BACK_Z = -2.6;
let CLOCK_FACE = null, CLOCK_GLOW = null, BED_LAMP = null;
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), stdM('#ffffff', { map: tiled(T_WOOD, 5, 4), color: col('#8a7462'), roughness: 0.5 })); floor.rotation.x = -Math.PI / 2; floor.position.set(BX, 0, -0.5); BED_G.add(floor);
  // pared del fondo con el ventanal (hueco real) y zócalo
  const wallM = stdM('#ffffff', { map: tiled(T_WALL, 3, 2), color: col('#5a6478'), roughness: 0.9 });
  box(BED_G, wallM, BX - 6, WIN_X0, 0, 3.2, BACK_Z - 0.12, BACK_Z); box(BED_G, wallM, WIN_X1, BX + 6, 0, 3.2, BACK_Z - 0.12, BACK_Z);
  box(BED_G, wallM, WIN_X0, WIN_X1, 0, WIN_Y0, BACK_Z - 0.12, BACK_Z); box(BED_G, wallM, WIN_X0, WIN_X1, WIN_Y1, 3.2, BACK_Z - 0.12, BACK_Z);
  box(BED_G, stdM('#2a2622'), BX - 6, BX + 6, 0, 0.1, BACK_Z, BACK_Z + 0.02);
  // marco y cruz del ventanal, alféizar y cortinas
  const fr = stdM('#e8e4dc', { roughness: 0.5 });
  box(BED_G, fr, WIN_X0 - 0.06, WIN_X1 + 0.06, WIN_Y0 - 0.06, WIN_Y0, BACK_Z - 0.1, BACK_Z + 0.12);
  box(BED_G, fr, WIN_X0 - 0.06, WIN_X1 + 0.06, WIN_Y1, WIN_Y1 + 0.06, BACK_Z - 0.1, BACK_Z + 0.04);
  box(BED_G, fr, WIN_X0 - 0.06, WIN_X0, WIN_Y0, WIN_Y1, BACK_Z - 0.1, BACK_Z + 0.04); box(BED_G, fr, WIN_X1, WIN_X1 + 0.06, WIN_Y0, WIN_Y1, BACK_Z - 0.1, BACK_Z + 0.04);
  box(BED_G, fr, (WIN_X0 + WIN_X1) / 2 - 0.025, (WIN_X0 + WIN_X1) / 2 + 0.025, WIN_Y0, WIN_Y1, BACK_Z - 0.08, BACK_Z - 0.04);
  box(BED_G, fr, WIN_X0, WIN_X1, 1.7, 1.74, BACK_Z - 0.08, BACK_Z - 0.04);
  const curt = stdM('#3a4a6a', { roughness: 1, side: THREE.DoubleSide });
  for (const [x0, x1] of [[WIN_X0 - 0.55, WIN_X0 - 0.05], [WIN_X1 + 0.05, WIN_X1 + 0.5]]) {
    const g = new THREE.PlaneGeometry(x1 - x0, 2.9, 16, 1); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.sin(p.getX(i) * 28));
    const m = new THREE.Mesh(g, curt); m.position.set((x0 + x1) / 2, 1.55, BACK_Z + 0.12); BED_G.add(m);
  }
  rod(BED_G, metalM, V3(WIN_X0 - 0.7, 3.02, BACK_Z + 0.14), V3(WIN_X1 + 0.7, 3.02, BACK_Z + 0.14), 0.015);
  // la ciudad tras el cristal (edificios recortados, ventanas encendidas)
  const city = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), new THREE.MeshBasicMaterial({ map: T_CITY, transparent: true, toneMapped: false, color: col('#9aa8c8'), fog: false }));
  city.position.set(BX + 2.2, 2.0, -26); BED_G.add(city);
  // la cama (cabecero, somier, colchón, sábana, manta doblada y almohadas)
  box(BED_G, darkWood, BED_X0 - 0.08, BED_X0, 0, 1.15, BED_Z0, BED_Z1);
  box(BED_G, darkWood, BED_X0, BED_X1, 0.12, 0.4, BED_Z0, BED_Z1);
  for (const [lx, lz] of [[BED_X0 + 0.05, BED_Z0 + 0.05], [BED_X1 - 0.05, BED_Z0 + 0.05], [BED_X0 + 0.05, BED_Z1 - 0.05], [BED_X1 - 0.05, BED_Z1 - 0.05]]) box(BED_G, darkWood, lx - 0.04, lx + 0.04, 0, 0.12, lz - 0.04, lz + 0.04);
  box(BED_G, stdM('#dcd8d0', { roughness: 0.9 }), BED_X0 + 0.02, BED_X1 - 0.02, 0.4, MAT_Y - 0.02, BED_Z0 + 0.02, BED_Z1 - 0.02);
  box(BED_G, stdM('#3a5a8a', { roughness: 1 }), BED_X0 + 0.7, BED_X1 - 0.35, MAT_Y - 0.02, MAT_Y + 0.03, BED_Z0, BED_Z1 + 0.02);
  box(BED_G, stdM('#2e4a78', { roughness: 1 }), BED_X0 + 0.7, BED_X1 - 0.35, 0.2, MAT_Y + 0.03, BED_Z1, BED_Z1 + 0.03);
  for (const z of [-1.4, -0.75]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10), stdM('#eeeae2', { roughness: 1 })); p.scale.set(0.5, 0.28, 0.85); p.position.set(BED_X0 + 0.3, MAT_Y + 0.06, z); BED_G.add(p); }
  // mesita con el despertador digital 06:00, lámpara y un libro
  box(BED_G, darkWood, NS_X0, NS_X1, 0, NS_TOP, NS_Z - 0.2, NS_Z + 0.2);
  box(BED_G, stdM('#2a1c12'), NS_X0 + 0.03, NS_X1 - 0.03, 0.26, 0.29, NS_Z + 0.2, NS_Z + 0.21);
  box(BED_G, stdM('#1a1c22', { roughness: 0.4 }), CLOCK_X - 0.12, CLOCK_X + 0.12, NS_TOP, NS_TOP + 0.13, CLOCK_Z - 0.05, CLOCK_Z + 0.05);
  CLOCK_FACE = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.1), new THREE.MeshBasicMaterial({ map: ledTex([['03:14', 512, 200, 300]], 1024, 400, '255,90,60'), toneMapped: false }));
  CLOCK_FACE.position.set(CLOCK_X, NS_TOP + 0.066, CLOCK_Z + 0.052); BED_G.add(CLOCK_FACE);
  CLOCK_GLOW = glowSprite(BED_G, CLOCK_X, NS_TOP + 0.07, CLOCK_Z + 0.1, 0.5, '#ff6a40', 0.35);
  box(BED_G, stdM('#7a3a2a'), NS_X0 + 0.04, NS_X0 + 0.14, NS_TOP, NS_TOP + 0.03, NS_Z - 0.14, NS_Z + 0.02);
  // armario, estantería con libros, cuadros, escritorio con silla, planta, alfombra y una lámpara de pie
  box(BED_G, darkWood, BX - 5.2, BX - 3.4, 0, 2.3, BACK_Z, BACK_Z + 0.6);
  box(BED_G, stdM('#1a120c'), BX - 4.31, BX - 4.29, 0.1, 2.2, BACK_Z + 0.6, BACK_Z + 0.61);
  const bc = ['#7a3a2a', '#2a4a6a', '#c8a050', '#3a5a3a', '#6a4a7a'], r = mulberry32(61);
  for (let s = 0; s < 2; s++) { box(BED_G, darkWood, BX - 2.1, BX - 0.6, 1.55 + s * 0.42, 1.58 + s * 0.42, BACK_Z, BACK_Z + 0.25); for (let k = 0; k < 8; k++) box(BED_G, stdM(bc[k % 5]), BX - 2.05 + k * 0.15, BX - 1.94 + k * 0.15, 1.58 + s * 0.42, 1.58 + s * 0.42 + 0.22 + r() * 0.1, BACK_Z + 0.02, BACK_Z + 0.22); }
  for (const [x, w, h] of [[BX + 0.4, 0.55, 0.75], [BX + 3.6, 0.7, 0.5]]) { box(BED_G, stdM('#1a1410'), x - w / 2, x + w / 2, 1.7 - h / 2, 1.7 + h / 2, BACK_Z, BACK_Z + 0.03); box(BED_G, stdM(r() < 0.5 ? '#c89060' : '#6a8ab0', { roughness: 0.6 }), x - w / 2 + 0.05, x + w / 2 - 0.05, 1.75 - h / 2, 1.65 + h / 2, BACK_Z + 0.03, BACK_Z + 0.035); }
  box(BED_G, woodM, BX + 3.3, BX + 4.6, 0.74, 0.78, BACK_Z + 0.05, BACK_Z + 0.7);
  for (const lx of [BX + 3.35, BX + 4.55]) box(BED_G, darkWood, lx - 0.03, lx + 0.03, 0, 0.74, BACK_Z + 0.1, BACK_Z + 0.65);
  box(BED_G, stdM('#2a2a30'), BX + 3.7, BX + 4.1, 0.78, 1.05, BACK_Z + 0.25, BACK_Z + 0.28);
  cyl(BED_G, stdM('#6a4a2a'), BX + 3.0, 0, 0.32, BACK_Z + 0.4, 0.16, 0.2, 14);
  for (let k = 0; k < 9; k++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), stdM(k % 2 ? '#2e5a3a' : '#3e6a46', { roughness: 0.9 })); lf.scale.set(0.5, 1.4, 0.4); lf.position.set(BX + 3.0 + Math.cos(k * 0.7) * 0.15, 0.55 + (k % 3) * 0.12, BACK_Z + 0.4 + Math.sin(k * 0.7) * 0.12); lf.rotation.z = Math.cos(k * 0.7) * 0.6; BED_G.add(lf); }
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.3, 40), stdM('#6a3a34', { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.scale.set(1.4, 0.8, 1); rug.position.set(BX + 1.3, 0.004, -0.5); BED_G.add(rug);
  const rug2 = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.08, 40), stdM('#c8a060', { roughness: 1 })); rug2.rotation.x = -Math.PI / 2; rug2.scale.set(1.4, 0.8, 1); rug2.position.set(BX + 1.3, 0.006, -0.5); BED_G.add(rug2);
  cyl(BED_G, metalM, BX - 3.0, 0, 1.6, BACK_Z + 0.4, 0.015, 0.015, 8); cyl(BED_G, metalM, BX - 3.0, 0, 0.03, BACK_Z + 0.4, 0.16, 0.16, 16);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.28, 18, 1, true), stdM('#e8dcc4', { side: THREE.DoubleSide, emissive: col('#ffb870'), emissiveIntensity: 0.4 })); shade.position.set(BX - 3.0, 1.66, BACK_Z + 0.4); BED_G.add(shade);
  // primer plano: el borde de una silla con ropa y unas zapatillas en el suelo
  box(BED_G, darkWood, BX + 4.2, BX + 4.7, 0.45, 0.5, 0.6, 1.1); for (const [lx, lz] of [[4.25, 0.65], [4.65, 0.65], [4.25, 1.05], [4.65, 1.05]]) box(BED_G, darkWood, BX + lx - 0.02, BX + lx + 0.02, 0, 0.45, lz - 0.02, lz + 0.02);
  box(BED_G, stdM('#3a4a5a', { roughness: 1 }), BX + 4.15, BX + 4.75, 0.5, 0.56, 0.62, 1.08);
  for (const dz of [0, 0.16]) { const sh = box(BED_G, stdM('#d8d4cc'), BX + 0.75, BX + 1.03, 0, 0.08, -1.0 + dz, -0.9 + dz); sh.rotation.y = 0.3; }
  fogPlane(BED_G, BX, 1.4, -2.2, 14, 2.6, '#6a7aa8', 0.08);
}
// luz de la ventana (luna de noche, alba cálida al amanecer), lámpara de pie y el resplandor rojo del reloj
const winLight = new THREE.SpotLight(col('#9ab4ff'), 14, 14, 0.7, 0.6, 1.2); winLight.position.set(BX + 2.2, 2.4, -4.5); winLight.target.position.set(BX + 0.6, 0, -0.4); BED_G.add(winLight); BED_G.add(winLight.target);
const bedFill = plight(BED_G, '#6a80c0', 2.2, 9, BX + 0.8, 2.4, 2.4);
BED_LAMP = plight(BED_G, '#ffb870', 0.0, 5, BX - 3.0, 1.6, BACK_Z + 0.6);
const clockL = plight(BED_G, '#ff6a40', 0.5, 1.6, CLOCK_X, NS_TOP + 0.2, CLOCK_Z + 0.3);
const holoL = plight(BED_G, '#ffc070', 0.0, 4, BX + 1.9, 1.1, -0.3);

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
const T = { END: 81.3, DESK: 11.75, DOORS: 16.2, BED: 19.95, RAIN: 25.95, CLOSE: 37.72, FIRE: 51.17, VIEW: 61.32 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['bridge', 0], ['desk', 'DESK'], ['doors', 'DOORS'], ['bed', 'BED'], ['rain', 'RAIN'], ['close', 'CLOSE'], ['fire', 'FIRE'], ['view', 'VIEW']];
function setAt(t) { let s = 'bridge'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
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
  // E10
  lookBack: { lean: -2, head: -6, ua_l: 8, fa_l: 14, ua_r: -2, fa_r: 18, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  lie: { lean: 0, head: -8, ua_l: 6, fa_l: 8, ua_r: 10, fa_r: 14, th_l: 2, sh_l: -4, th_r: -2, sh_r: -2 },
  heavy: { lean: 14, head: 22, ua_l: 4, fa_l: 8, ua_r: 2, fa_r: 10, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  kneel: { lean: 18, head: 32, ua_l: 8, fa_l: 10, ua_r: 6, fa_r: 12, th_l: 6, sh_l: -92, th_r: -2, sh_r: -90 },
  kneelHand: { lean: 40, head: 14, ua_l: 14, fa_l: 20, ua_r: 56, fa_r: 10, th_l: 70, sh_l: -96, th_r: -4, sh_r: -88 },
  lookArms: { lean: 6, head: 30, ua_l: 20, fa_l: 30, ua_r: 46, fa_r: 84, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  proudTall: { lean: -4, head: -14, ua_l: 12, fa_l: 14, ua_r: -8, fa_r: 16, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  horizon: { lean: -3, head: -12, ua_l: 6, fa_l: 12, ua_r: -6, fa_r: 14, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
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
let W_BRIDGE, W_RAIN, W_FIRE, W_VIEW;
const flat = () => 0;
const RAIN_X = 10.0, VIEW_X = 51.7, FIRE_X0 = 18.4, FIRE_STRIDE = 0.5;
function buildPlans() {
  W_BRIDGE = walkPlan(EV.steps.bridge, -4.0, 0.45, flat);
  W_RAIN = walkPlan([26.35, 0.78, 3], RAIN_X - 0.9, 0.3, flat);
  W_FIRE = walkPlan(EV.steps.fire, FIRE_X0, FIRE_STRIDE, flat);
  W_VIEW = walkPlan(EV.steps.view, VIEW_X - 1.0, 0.45, flat);
}
// grietas: oscuras (heridas) en los recuerdos y la lluvia; se llenan de oro entre gold[0] y gold[1]
const goldFill = (t) => smooth(prog(t, EV.gold[0], EV.gold[1]));

// ------------------------------------------------------------------ protagonista
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, rot: 0 });
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = 0, Wp = null;
  const standY = supportDepth(PS.stand) + 0.022;
  const stand2 = (xx, zz) => { r.legW.push({ side: 'r', amt: 1, w: V3(xx + 0.12, 0, zz) }, { side: 'l', amt: 1, w: V3(xx - 0.12, 0, zz) }); };
  if (set === 'bridge') {
    // camina despacio de perfil por el puente; se detiene y mira atrás por encima del hombro, sereno
    Wp = W_BRIDGE; const o = walkActor(r, Wp, t, PS.walkT, z); x = o.x; y = o.y; p = o.p;
    const back = win(t, EV.noche - 0.2, EV.soltarlo + 0.9, 0.35);
    if (back > 0.5) r.fs = -1;
    p = mix(p, breathe(PS.lookBack, t, 0.6), back);
    r.mood = back > 0.5 ? 'serene' : 'calm'; r.cracks = 0.55; r.spark = 0.25;
  } else if (set === 'desk') {
    // recuerdo 1: el escritorio de noche bajo la lluvia, agotado; apoya la cabeza con el pecho apretado
    x = STOOL_X + 0.03; y = STOOL_Y + 0.06; r.pull = 0.55;
    r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.36, 0, 0) }, { side: 'l', amt: 1, w: V3(x + 0.28, 0, 0) });
    const down = smooth(prog(t, EV.pecho - 0.3, EV.pecho + 1.0));
    p = mix(breathe(PS.sitDesk, t, 0.5), breathe(PS.deskRest, t, 0.3), down);
    r.ikW.push({ side: 'r', amt: 1, w: V3(DESK_X0 + lerp(0.34, 0.3, down), DESK_TOP + 0.02, 0.04) }, { side: 'l', amt: 1, w: V3(DESK_X0 + lerp(0.18, 0.2, down), DESK_TOP + 0.02, -0.04) });
    r.mood = down > 0.5 ? 'tired' : 'unsure'; r.dark = 0.5;
  } else if (set === 'doors') {
    // recuerdo 2: frente a las tres puertas; cada una se cierra delante de él y se encoge un poco más
    x = HX - 0.3; z = -0.25; y = standY; stand2(x, z);
    let fl = 0; for (const d of EV.doors) fl = Math.max(fl, pulse(t, d, 0.35));
    const lost = smooth(prog(t, EV.doors[0], EV.doors[2] + 0.6));
    p = mix(breathe(PS.stand, t, 0.6), breathe(PS.heavy, t, 0.5), lost);
    p = mix(p, PS.flinch, 0.6 * fl);
    p.head -= 10 * (1 - lost);
    r.mood = lost > 0.5 ? 'hurt' : 'unsure'; r.dark = 0.6;
  } else if (set === 'bed') {
    // recuerdo 3: acostado, mirando el techo en silencio bajo la luz de la luna
    x = BED_X0 + 1.08; y = MAT_Y + 0.11; z = -0.92; r.rot = -Math.PI / 2; r.pull = 0.35; r.shadow = 0;
    p = breathe(PS.lie, t, 0.5); p.head += 4 * Math.sin(t * 0.4);
    r.mood = t > EV.techo + 2.2 ? 'unsure' : 'calm'; r.dark = 0.6;
  } else if (set === 'rain') {
    // de vuelta en el puente bajo la lluvia: pasos pesados, cae de rodillas, se rompe... y vuelve a levantarse
    z = 0;
    const k0 = EV.knee - 0.45, h0 = EV.volviste, r0 = EV.rise, r1 = EV.rise + 1.3;
    if (t < k0) { Wp = W_RAIN; const o = walkActor(r, Wp, t, PS.walkD, z); x = o.x; y = o.y; p = mix(o.p, breathe(PS.heavy, t, 0.5), smooth(prog(t, 28.6, k0))); }
    else {
      x = hipOf(W_RAIN, k0).x;
      const fall = smooth(prog(t, k0, EV.knee)), lean = smooth(prog(t, h0, r0)), up = smooth(prog(t, r0, r1));
      p = mix(breathe(PS.heavy, t, 0.4), breathe(PS.kneel, t, 0.7), fall);
      p = mix(p, PS.kneelHand, lean);
      p = mix(p, mix(PS.crouch, breathe(PS.tall, t, 0.6), smooth(prog(up, 0.45, 1))), up);
      y = supportDepth(p) + 0.022;
      if (lean > 0.01 && up < 1) r.ikW.push({ side: 'r', amt: lean * (1 - smooth(prog(up, 0.3, 0.7))), w: V3(x + 0.42, 0.015, z + 0.05) });
      if (up > 0.6) stand2(x, z);
    }
    const crack = smooth(prog(t, EV.rompiste - 0.3, EV.rompiste + 1.2));
    r.dark = 0.35 + 0.75 * crack;
    r.mood = t < EV.knee ? 'unsure' : t < h0 ? 'hurt' : 'focus';
  } else if (set === 'close') {
    // el clímax Kintsugi: cada grieta se llena de oro líquido; mira sus brazos y se yergue con orgullo tranquilo
    x = hipOf(W_RAIN, EV.knee - 0.45).x; z = 0; y = standY; stand2(x, z);
    const g = goldFill(t), look = win(t, EV.grieta + 0.3, EV.moldeo + 0.6, 0.6), proud = smooth(prog(t, EV.fuerte - 0.3, EV.fuerte + 0.8));
    p = mix(breathe(PS.tall, t, 0.7), breathe(PS.lookArms, t, 0.5), look);
    p = mix(p, breathe(PS.proudTall, t, 0.8), proud * (1 - look));
    r.dark = 1.1 * (1 - smooth(prog(t, EV.gold[0] + 1.5, EV.gold[1]))) + 0.1;
    r.cracks = 1.85 * g; r.spark = 0.2 + 0.9 * g; r.gold = 0.28 * g;
    r.mood = t < EV.gold[0] ? 'focus' : look > 0.5 ? 'calm' : proud > 0.5 ? 'serene' : 'proud';
  } else if (set === 'fire') {
    // atraviesa el corredor de brasas de perfil, paso majestuoso: el fuego no lo quema, lo ilumina
    Wp = W_FIRE; const o = walkActor(r, Wp, t, PS.walkT, z); x = o.x; y = o.y; p = o.p; p.lean -= 3; p.head -= 6;
    r.cracks = 1.75; r.spark = 0.9; r.gold = 0.3 + 0.12 * Math.sin(t * 3); r.mood = 'proud';
  } else {
    // el mirador del amanecer: respira hondo, mira el camino recorrido y gira de perfil hacia el horizonte
    Wp = W_VIEW; const o = walkActor(r, Wp, t, PS.walkT, z); x = o.x; y = o.y; p = o.p;
    const br = win(t, EV.breath + 0.05, EV.breath + 2.9, 0.6), back = win(t, EV.mira - 0.1, EV.llegaste - 0.2, 0.4), hz = smooth(prog(t, EV.llegaste - 0.2, EV.llegaste + 0.8));
    p = mix(p, breathe(PS.breathIn, t, 0.5), br);
    if (back > 0.5) r.fs = -1;
    p = mix(p, breathe(PS.lookBack, t, 0.6), back);
    p = mix(p, breathe(PS.horizon, t, 0.7), hz * (1 - back));
    r.cracks = 1.8; r.spark = 1.0; r.gold = 0.38; r.mood = br > 0.5 ? 'serene' : back > 0.5 ? 'proud' : 'serene';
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

// ------------------------------------------------------------------ actualizaciones de decorado
function updateWorld(t, set) {
  // lluvia que corre por el cristal del escritorio
  rainStreakTex.offset.y = (t * 0.35) % 1;
  // las tres puertas: abiertas con luz cálida detrás; cada una se cierra en su instante (rebote corto) y su luz muere
  DOOR_LEAVES.forEach((pv, k) => {
    const d = EV.doors[k], u = prog(t, d - 0.42, d);
    let a = 1.25 * (1 - easeIn(u));
    if (t > d) a = -0.035 * Math.sin(Math.PI * prog(t, d, d + 0.18)) * (t < d + 0.18 ? 1 : 0);
    pv.rotation.y = Math.max(-0.04, a);
    const open = clamp(a / 1.25);
    DOOR_SPILL[k].material.opacity = 0.32 * open; DOOR_LIGHTS[k].intensity = 3.5 * open + 0.15;
  });
  // brasas: los arcos y los braseros titilan
  const fl = (k) => 0.75 + 0.25 * Math.sin(t * 13 + k * 2.1) * Math.sin(t * 7.3 + k);
  EMBER_ARCHES.forEach((a, k) => { a.material.emissiveIntensity = 0.7 + 0.3 * fl(k); });
  BRAZIERS.forEach((b, k) => { const f = fl(k + 3); b.scale.set(0.7 + 0.25 * f, 0.9 + 0.35 * f, 1); b.material.opacity = 0.7 + 0.25 * f; });
  // el mar de nubes deriva despacio
  for (const m of BR_CLOUDS) if (m.userData.bx !== undefined) m.position.x = m.userData.bx + m.userData.sp * t;
  FIRE_G.visible = set === 'fire' || set === 'view';
  TER_G.visible = set === 'view' || set === 'fire';
}
const ST_HERO = { color: '#f1e6d1', back: '#c2b49c', ink: '#120904' }, ST_GF = { color: '#ffd98a', back: '#e2a44a', ink: '#3a1e06' };
const COLD_SETS = { desk: 1, doors: 1, bed: 1, rain: 1 };
MOOD.tired = { closed: true, smile: -0.25 };
function heroStyle(set, A, t) {
  const g = A.gold || 0, cold = !!COLD_SETS[set] || (set === 'close' && goldFill(t) < 0.35);
  return {
    color: lerpC(ST_HERO.color, ST_GF.color, g), back: lerpC(ST_HERO.back, ST_GF.back, g), ink: lerpC(ST_HERO.ink, ST_GF.ink, g), seed: 3,
    glow: g > 0.01 ? `rgba(255,190,90,${0.4 + 0.5 * g})` : cold ? 'rgba(150,190,255,0.34)' : 'rgba(255,190,100,0.45)',
    rim: cold ? coldRim(1) : goldRim(1),
    face: face({ ink: lerpC(ST_HERO.ink, ST_GF.ink, g), ...(MOOD[A.mood] || {}) }),
  };
}
// ------------------------------------------------------------------ cielo por escena: crepúsculo azul-ámbar, tormenta, oro que derrite el azul, amanecer cósmico
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
const SKY_DUSK = [[0, '#0a1430'], [0.36, '#1e2c58'], [0.47, '#6a5a78'], [0.5, '#e0905a'], [0.53, '#7a6a88'], [1, '#1a2040']];
const SKY_STORM = [[0, '#05080f'], [0.4, '#121a2c'], [0.5, '#2a3448'], [0.53, '#1e2638'], [1, '#080a12']];
const SKY_GOLD = [[0, '#2a1a30'], [0.38, '#7a4a48'], [0.47, '#e8905a'], [0.5, '#ffd08a'], [0.53, '#c88a6a'], [1, '#3a2430']];
const SKY_DAWN = [[0, '#140c28'], [0.3, '#4a2a48'], [0.42, '#c86a48'], [0.48, '#ffb060'], [0.5, '#fff0c0'], [0.53, '#ffc070'], [1, '#5a3028']];
function skyMix(A, B, u) { return A.map(([o, c], i) => [o, lerpC(c, B[Math.min(i, B.length - 1)][1], u)]); }
const CLOUD_DUSK = '#8a90b8', CLOUD_STORM = '#3a4258', CLOUD_GOLD = '#e8a878', CLOUD_DAWN = '#ffc890';
function drawSky(t, set) {
  let stops = null, sun = null, cl = CLOUD_DUSK, stars = 0;
  const outside = set === 'bridge' || set === 'rain' || set === 'close' || set === 'fire' || set === 'view';
  if (set === 'bridge') { stops = SKY_DUSK; sun = { p: V3(-70, 3, -210), s: 26, c: '#ffb070', o: 0.7 }; stars = 0.5; }
  else if (set === 'rain') { stops = SKY_STORM; cl = CLOUD_STORM; }
  else if (set === 'close') { const g = goldFill(t); stops = skyMix(SKY_STORM, SKY_GOLD, g); cl = lerpC(CLOUD_STORM, CLOUD_GOLD, g); sun = { p: V3(60, 4, -220), s: 40 * g, c: '#ffc080', o: 0.8 * g }; }
  else if (set === 'fire') { stops = SKY_GOLD; cl = CLOUD_GOLD; sun = { p: V3(90, 6, -220), s: 46, c: '#ffc080', o: 0.85 }; stars = 0.2; }
  else if (set === 'view') { const u = smooth(prog(t, T.VIEW, T.VIEW + 6)); stops = skyMix(SKY_GOLD, SKY_DAWN, u); cl = lerpC(CLOUD_GOLD, CLOUD_DAWN, u); sun = { p: V3(70, 9 + 4 * prog(t, T.VIEW, T.END), -230), s: 95, c: '#ffd890', o: 1 }; stars = 0.35; }
  else stops = [[0, '#02040a'], [0.45, '#0a1226'], [0.52, '#121c34'], [1, '#03050c']];
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = !!sun && sun.o > 0.01;
  if (SUN.visible) { SUN.position.copy(sun.p).add(V3(camera.position.x, 0, 0)); SUN.scale.set(sun.s, sun.s, 1); SUN.material.color.set(sun.c); SUN.material.opacity = sun.o; SUN.lookAt(camera.position); }
  MOUNT.forEach((m, i) => { m.visible = outside; m.position.x = camera.position.x + 8 - i * 10; m.scale.y = 0.6; m.position.y = -38 + m.geometry.parameters.height * 0.3; m.material.color.set(set === 'rain' ? '#1a2234' : set === 'bridge' ? ['#3a4468', '#4a4a70', '#5a5478'][i] : set === 'close' ? lerpC('#1a2234', ['#7a4a50', '#8a5a58', '#9a6a60'][i], goldFill(t)) : ['#7a4a50', '#8a5a58', '#a86a60'][i]); });
  for (const m of BR_CLOUDS) m.material.color.set(cl);
  CLOUDS.forEach((m, i) => { const s = CLS[i]; m.visible = outside && set !== 'rain'; m.position.set(camera.position.x - 120 + s.a * 240 + t * 0.3, 18 + s.b * 40, -150 - s.c * 80); m.scale.set(40 + 50 * s.d, 18 + 20 * s.d, 1); m.material.color.set(cl); m.material.opacity = 0.5; m.lookAt(camera.position); });
  starPts.visible = stars > 0;
  if (stars > 0) { for (let i = 0; i < STAR_N; i++) { const s = STS[i]; const a2 = s.a * Math.PI - Math.PI / 2; starPts.set(i, camera.position.x + Math.sin(a2) * 260, 60 + s.b * 160, camera.position.z - Math.cos(a2) * 260, [1, 0.95, 0.85], stars * (0.3 + 0.7 * s.c) * (0.7 + 0.3 * Math.sin(t * 2 + s.d * 9)), 0.8 + 1.4 * s.e); } starPts.done(); }
}
// ------------------------------------------------------------------ cámaras (FOV 50; perfil o 3/4, nunca desde atrás)
function camKeys(t, set, A) {
  const L = (a, b, u) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], u); return o; };
  const seq = (k) => { let i = 0; while (i < k.length - 2 && t >= k[i + 1][0]) i++; return L(k[i][1], k[i + 1][1], smooth(prog(t, k[i][0], k[i + 1][0]))); };
  const hx = A.hip.x;
  if (set === 'bridge') return { tx: hx + 0.35, ty: 1.25, tz: -0.2, d: lerp(7.4, 6.2, prog(t, 0, T.DESK)), yaw: lerp(0.22, 0.12, prog(t, 0, T.DESK)), el: 0.07 };
  if (set === 'desk') return seq([[T.DESK, { tx: DX + 0.6, ty: 0.75, tz: 0, d: 4.0, yaw: 0.14, el: 0.05 }], [T.DOORS, { tx: DX + 0.62, ty: 0.7, tz: 0, d: 3.4, yaw: 0.2, el: 0.06 }]]);
  if (set === 'doors') return seq([[T.DOORS, { tx: HX + 1.05, ty: 1.3, tz: -0.6, d: 7.4, yaw: -0.08, el: 0.05 }], [T.BED, { tx: HX + 1.0, ty: 1.25, tz: -0.6, d: 6.8, yaw: -0.02, el: 0.05 }]]);
  if (set === 'bed') return seq([[T.BED, { tx: BED_X0 + 1.1, ty: 1.15, tz: -0.9, d: 5.0, yaw: 0.12, el: 0.22 }], [T.RAIN, { tx: BED_X0 + 1.05, ty: 1.05, tz: -0.9, d: 4.3, yaw: 0.18, el: 0.26 }]]);
  if (set === 'rain') return seq([[T.RAIN, { tx: RAIN_X - 0.3, ty: 1.05, tz: -0.2, d: 5.6, yaw: 0.2, el: 0.06 }], [EV.knee, { tx: RAIN_X + 0.1, ty: 0.88, tz: -0.1, d: 4.4, yaw: 0.14, el: 0.06 }], [EV.rise + 1.5, { tx: RAIN_X + 0.05, ty: 1.0, tz: -0.1, d: 4.0, yaw: 0.1, el: 0.05 }]]);
  if (set === 'close') return seq([[T.CLOSE, { tx: hx + 0.08, ty: 1.22, tz: 0, d: 3.0, yaw: 0.16, el: 0.04 }], [EV.gold[0], { tx: hx + 0.06, ty: 1.22, tz: 0, d: 2.5, yaw: 0.12, el: 0.04 }], [EV.fuerte, { tx: hx + 0.06, ty: 1.2, tz: 0, d: 2.7, yaw: 0.08, el: 0.04 }], [T.FIRE, { tx: hx + 0.2, ty: 1.25, tz: -0.2, d: 4.2, yaw: 0.04, el: 0.05 }]]);
  if (set === 'fire') return { tx: hx + 0.6, ty: 1.45, tz: -0.2, d: lerp(7.6, 8.2, prog(t, T.FIRE, T.VIEW)), yaw: lerp(0.42, 0.3, prog(t, T.FIRE, T.VIEW)), el: 0.06 };
  // el mirador: dolly-out majestuoso y continuo hasta el final
  const u = easeInOut(prog(t, T.VIEW + 0.5, T.END));
  return { tx: lerp(VIEW_X + 0.3, VIEW_X + 0.6, u), ty: lerp(1.25, 2.6, u), tz: lerp(-0.2, -0.6, u), d: lerp(5.0, 14.5, u), yaw: lerp(-0.06, -0.16, u), el: lerp(0.06, 0.1, u) };
}
function applyCam(t, set, A) {
  camera = CAMS.F; VIEW.x0 = 0; VIEW.w = W;
  const c = camKeys(t, set, A);
  const tgt = V3(c.tx + 0.012 * Math.sin(t * 0.7), c.ty + 0.01 * Math.sin(t * 0.9), c.tz);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  const sh = 0.02 * pulse(t, EV.knee, 0.15) * (set === 'rain' ? 1 : 0) + 0.008 * EV.doors.reduce((s, d) => s + pulse(t, d, 0.12), 0) * (set === 'doors' ? 1 : 0);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  camera.near = 0.05; camera.far = 900; camera.updateProjectionMatrix(); camera.lookAt(tgt); camera.updateMatrixWorld();
  const sc = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  for (const p of [mistPts, goldPts, dustPts, starPts]) p.material.uniforms.scale.value = sc;
  skyMesh.position.copy(camera.position);
}

// ------------------------------------------------------------------ luces y ambiente
const GROUPS = { bridge: [BRG_G], rain: [BRG_G], close: [BRG_G], fire: [BRG_G], view: [BRG_G], desk: [DESK_G], doors: [DOOR_G], bed: [BED_G] };
const ALLG = [BRG_G, DESK_G, DOOR_G, BED_G];
function setLights(t, set, A) {
  for (const g of ALLG) g.visible = false;
  for (const g of GROUPS[set]) g.visible = true;
  heroL.intensity = 0; heroL.color.set('#ffb060'); keyL.color.set('#b4c4e4'); moonL.color.set('#a8c4ff'); hemi.color.set('#6a80b8'); hemi.groundColor.set('#0a0c14');
  const chest = A.hip.clone().add(V3(0, 0.5, 0)); heroL.position.copy(chest).add(V3(0.3, 0.2, 0.5));
  const F = (c, d) => { scene.fog.color.set(c); scene.fog.density = d; };
  brKey.intensity = 0; fireL.intensity = 0; fireL2.intensity = 0; brFill.position.set(A.hip.x, 3, 3); brFill.color.set('#8a9ad0');
  const lamps = (a) => BR_LAMPS.forEach(([b, s]) => { s.material.opacity = a; });
  if (set === 'bridge') { hemi.intensity = 1.0; hemi.color.set('#8a90c0'); hemi.groundColor.set('#2a2028'); moonL.intensity = 0.5; moonL.position.set(-4, 5, -8); keyL.intensity = 1.1; keyL.color.set('#c8c0e0'); keyL.position.set(A.hip.x - 8, 6, 12); brFill.intensity = 2.6; heroL.intensity = 0.6; F('#3a4060', 0.012); renderer.toneMappingExposure = 1.22; lamps(0.5); }
  else if (set === 'desk') { hemi.intensity = 0.95; hemi.color.set('#6a7ab0'); moonL.intensity = 0.8; moonL.position.set(DX - 3, 5, -6); keyL.intensity = 0.8; keyL.color.set('#8aa0d8'); keyL.position.set(DX + 3, 5, 8); F('#0c1020', 0.03); renderer.toneMappingExposure = 1.3; }
  else if (set === 'doors') { hemi.intensity = 1.25; hemi.color.set('#8a9ac8'); moonL.intensity = 0.3; keyL.intensity = 1.2; keyL.color.set('#a8bce8'); keyL.position.set(HX - 2, 5, 8); F('#0e1424', 0.02); renderer.toneMappingExposure = 1.4; }
  else if (set === 'bed') { hemi.intensity = 1.2; hemi.color.set('#6a7ab0'); moonL.intensity = 0.4; keyL.intensity = 1.0; keyL.color.set('#8aa0d8'); keyL.position.set(BX + 2, 5, 6); winLight.color.set('#9ab4ff'); winLight.intensity = 24; bedFill.intensity = 3.4; BED_LAMP.intensity = 0; holoL.intensity = 0; F('#0c1020', 0.025); renderer.toneMappingExposure = 1.45; }
  else if (set === 'rain') { hemi.intensity = 0.95; hemi.color.set('#6a7aa8'); hemi.groundColor.set('#10141c'); moonL.intensity = 0.7; moonL.position.set(RAIN_X - 4, 6, -6); keyL.intensity = 0.8; keyL.color.set('#a8c0f0'); keyL.position.set(RAIN_X + 3, 5, 8); brFill.intensity = 2.0; brFill.color.set('#8aa4e0'); heroL.intensity = 0.2; F('#1a2232', 0.03); renderer.toneMappingExposure = 1.25; lamps(0.4); }
  else if (set === 'close') { const g = goldFill(t); hemi.intensity = 0.95 + 0.3 * g; hemi.color.set(lerpC('#6a7aa8', '#e8b890', g)); hemi.groundColor.set(lerpC('#10141c', '#2a1a14', g)); moonL.intensity = 0.7 * (1 - g); keyL.intensity = 0.8; keyL.color.set(lerpC('#a8c0f0', '#ffd8b0', g)); keyL.position.set(A.hip.x + 3, 5, 8); brFill.intensity = 2.0; brFill.color.set(lerpC('#8aa4e0', '#ffc890', g)); heroL.intensity = 0.3 + 3.2 * g; brKey.intensity = 1.6 * g; F(lerpC('#1a2232', '#5a3a30', g), 0.03 - 0.015 * g); renderer.toneMappingExposure = 1.25 - 0.08 * g; lamps(0.4 + 0.2 * g); }
  else if (set === 'fire') { const f = 0.8 + 0.2 * Math.sin(t * 11) * Math.sin(t * 6.3); hemi.intensity = 0.9; hemi.color.set('#e8a880'); hemi.groundColor.set('#2a1410'); moonL.intensity = 0; keyL.intensity = 0.6; keyL.color.set('#ffc890'); keyL.position.set(A.hip.x + 3, 5, 8); brFill.intensity = 1.6; brFill.color.set('#ffb880'); brKey.intensity = 1.4; fireL.intensity = 9 * f; fireL2.intensity = 6 * f; fireL.position.set(A.hip.x + 0.8, 2.2, 0.6); fireL2.position.set(A.hip.x - 0.6, 1.0, -0.9); heroL.intensity = 2.2; F('#4a2a1e', 0.02); renderer.toneMappingExposure = 1.1; lamps(0.6); }
  else { const u = smooth(prog(t, T.VIEW, T.VIEW + 6)); hemi.intensity = 1.05 + 0.2 * u; hemi.color.set('#f0c8a0'); hemi.groundColor.set('#3a2418'); moonL.intensity = 0; keyL.intensity = 0.7; keyL.color.set('#ffe0c0'); keyL.position.set(VIEW_X - 4, 5, 8); brFill.intensity = 2.2; brFill.color.set('#ffc890'); brKey.intensity = 2.4; brKey.position.set(VIEW_X + 60, 9, -200); brKey.target.position.set(VIEW_X, 0, 0); heroL.intensity = 2.0; F(lerpC('#4a3028', '#7a5038', u), 0.012); renderer.toneMappingExposure = 1.08; lamps(0.5); }
}

// ------------------------------------------------------------------ partículas: lluvia, ascuas, polvo de oro, bruma
const rainAt = (t, set) => set === 'rain' ? 1 : set === 'close' ? 1 - smooth(prog(t, EV.gold[0] + 2.2, EV.gold[0] + 5.0)) : 0;
function particles(t, set, A, J) {
  const cx = camera.position.x, rainOn = rainAt(t, set);
  const P = rainGeo.attributes.position.array, nOn = Math.floor(RAIN_N * rainOn);
  for (let i = 0; i < RAIN_N; i++) {
    const s = RNS[i];
    if (i >= nOn) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; continue; }
    const sp = 9 + 4 * s.d, ph = ((t * sp / 9 + s.a) % 1);
    const x = cx - 6 + s.b * 12 - ph * 0.8, y = 6 - ph * 6.4, z = -5 + s.c * 8.5;
    P[i * 6] = x; P[i * 6 + 1] = y; P[i * 6 + 2] = z; P[i * 6 + 3] = x - 0.05; P[i * 6 + 4] = y - 0.3 - 0.14 * s.e; P[i * 6 + 5] = z;
  }
  rainGeo.attributes.position.needsUpdate = true; RAINL.visible = rainOn > 0.01;
  RAINL.material.opacity = set === 'close' ? 0.3 : 0.42;
  for (let i = 0; i < MIST_N; i++) mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  mistPts.done();
  const chest = J && !A.rot ? J.world([(J.neck[0] + J.hip[0]) * 0.5 + J.f * J.ppm * 0.05, lerp(J.neck[1], J.hip[1], 0.35)]) : A.hip.clone().add(V3(0, 0.5, 0));
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'rain' || (set === 'close' && rainOn > 0.01)) {
      // salpicaduras de lluvia sobre la piedra
      const ph = (t * 1.7 + s.a * 7) % 1; if (ph < 0.25 && i < 160) o = [cx - 4 + s.b * 8, 0.02 + ph * 0.15, -1.2 + s.c * 2.4, [0.75, 0.85, 1.0], 0.6 * (1 - ph / 0.25) * rainOn, 0.012];
    } else if (set === 'desk' || set === 'doors' || set === 'bed') o = [cx - 2.5 + s.a * 5, 0.2 + s.b * 3.0, -2 + s.c * 2.4, [0.7, 0.8, 1.0], 0.28];
    else if (set === 'bridge') o = [cx - 4 + s.a * 8, 0.1 + s.b * 3.2, -2.5 + s.c * 3.5, [0.95, 0.85, 0.8], 0.22];
    if (!o) { dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); continue; }
    if (o.length === 5) dustPts.set(i, o[0] + 0.05 * Math.sin(t * 0.5 + s.d * 6), o[1] + 0.06 * Math.sin(t * 0.6 + s.c * 6), o[2], o[3], o[4] * (0.4 + 0.6 * s.e), 0.008 + 0.012 * s.e);
    else dustPts.set(i, ...o);
  }
  dustPts.done();
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (set === 'close') {
      // el oro: motas que brotan de las grietas y suben; el calor seca la lluvia
      const g = goldFill(t), ph = (t * (0.25 + 0.2 * s.e) + s.a) % 1;
      if (g > 0.02 && i < 300) { const a2 = s.b * Math.PI * 2, R = 0.15 + 0.9 * ph; o = [chest.x + Math.cos(a2) * R * 0.7, chest.y - 0.4 + ph * 1.4, chest.z + 0.15 + Math.sin(a2) * 0.3, [1, 0.82, 0.45], g * Math.sin(Math.PI * ph), 0.006 + 0.01 * s.d]; }
    } else if (set === 'fire') {
      // ascuas doradas que ascienden por todo el corredor
      const ph = (t * (0.18 + 0.2 * s.e) + s.a) % 1;
      o = [18.5 + s.b * 9.5, ph * 4.2, -1.5 + s.c * 3.0, [1, 0.6 + 0.3 * s.d, 0.25], 0.95 * Math.sin(Math.PI * ph), 0.01 + 0.016 * s.d];
    } else if (set === 'view') {
      // polvo de oro suspendido en la luz del amanecer
      const ph = (t * (0.05 + 0.05 * s.e) + s.a) % 1;
      o = [cx - 7 + s.b * 14 + ph * 2, -0.5 + s.c * 5, -6 + s.d * 7, [1, 0.86, 0.55], 0.6 * Math.sin(Math.PI * ph), 0.012 + 0.02 * s.e];
    } else if (set === 'bridge' && i < 120) {
      const ph = (t * 0.08 + s.a) % 1; o = [cx - 5 + s.b * 10, 0.2 + s.c * 3, -2 + s.d * 3, [1, 0.8, 0.5], 0.35 * Math.sin(Math.PI * ph), 0.008 + 0.01 * s.e];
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
const GRADE = { bridge: '#e4e0f0', desk: '#b8c4e8', doors: '#b8c4e8', bed: '#b4c0e8', rain: '#c0cce8', close: '#d8dcf0', fire: '#fff0dc', view: '#fff2e0' };
const FINAL_T = () => EV.bajarte + 0.15;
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
  updateWorld(t, set);
  const J = drawActor(PL[0], A, tq, fr, heroStyle(set, A, t));
  particles(t, set, A, J);
  renderer.setViewport(0, 0, W, H);
  renderer.render(scene, camera);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  const chest = A.rot ? S(A.hip.clone().add(V3(-0.3, 0.05, 0))) : S(J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2]));
  const hl = [];
  const g = set === 'close' ? goldFill(t) : set === 'fire' || set === 'view' ? 1 : set === 'bridge' ? 0.3 : 0;
  hl.push([chest[0], chest[1], 140 + 260 * g, '255,180,90', 0.08 + 0.4 * g]);
  if (COLD_SETS[set]) hl.push([chest[0], chest[1] - 40, 300, '150,185,255', 0.14]);
  if (set === 'desk') { const w = S(V3(DX - 1.6, 2.0, -2.18)); hl.push([w[0], w[1], 420, '120,150,255', 0.25]); }
  if (set === 'doors') EV.doors.forEach((d, k) => { const p = S(V3(DOORS_X[k], 1.1, DW_Z - 0.4)); hl.push([p[0], p[1], 260, '255,190,120', 0.35 * clamp(DOOR_LEAVES[k].rotation.y / 1.25)]); });
  if (set === 'bed') { const w = S(V3((WIN_X0 + WIN_X1) / 2, 1.7, BACK_Z)); hl.push([w[0], w[1], 520, '140,170,255', 0.3]); }
  if (SUN.visible) { const s = S(SUN.position); if (s[2] < 1) { const big = set === 'view' ? 1 : set === 'fire' ? 0.6 : set === 'close' ? 0.5 * goldFill(t) : 0.3; hl.push([s[0], s[1], 900 * big + 200, '255,190,110', 0.5 * big]); sunRays(s[0], s[1], (set === 'view' ? 1 : set === 'fire' ? 0.6 : set === 'close' ? 0.7 * goldFill(t) : 0.25), t, Math.PI * 0.35); } }
  if (set === 'fire') { const p = S(V3(A.hip.x + 0.6, 1.6, 0)); hl.push([p[0], p[1], 700, '255,140,60', 0.25 + 0.05 * Math.sin(t * 9)]); }
  for (const h of hl) halo(h[0], h[1], h[2], h[3], h[4]);
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = set === 'close' ? lerpC('#c0cce8', '#fff0dc', goldFill(t)) : GRADE[set]; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  // destello dorado cuando el oro empieza a correr por las grietas
  const flash = 0.3 * pulse(t, EV.gold[0], 0.6) * (t > EV.gold[0] ? 1 : 0) + 0.25 * pulse(t, EV.gold[1], 0.8) * (t > EV.gold[1] && set === 'close' ? 1 : 0);
  if (flash > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,140,${Math.min(0.6, flash)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  vignette(set === 'view' ? 0.38 : set === 'fire' ? 0.5 : 0.6);
  let bk = 0; for (const c of CUTS()) bk = Math.max(bk, 1 - smooth(prog(Math.abs(t - c), 0.0, 0.28)));
  bk = Math.max(bk, 1 - smooth(prog(t, 0, 0.6)), smooth(prog(t, T.END - 0.5, T.END)));
  if (bk > 0.01) { ctx.fillStyle = `rgba(2,2,4,${bk})`; ctx.fillRect(0, 0, W, H); }
  // cierre editorial
  const ft = FINAL_T(), fa = smooth(prog(t, ft, ft + 0.7)) * (1 - smooth(prog(t, T.END - 0.7, T.END - 0.2)));
  titleCard('EL MEJOR CAPÍTULO', SAFE.top + 150, 70, fa, ft, t);
  titleCard('EMPIEZA HOY.', SAFE.top + 260, 82, smooth(prog(t, ft + 0.35, ft + 1.0)) * (1 - smooth(prog(t, T.END - 0.7, T.END - 0.2))), ft + 0.35, t);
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
