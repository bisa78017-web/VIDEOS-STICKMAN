// S4 E08 (ES) - "NADIE VIENE A SALVARTE" - temporada 4, formato narrado cinematográfico, 100% original
// Noche de lluvia fría en una parada de autobús vacía: sentado en el banco mira una carretera donde nadie llega.
// Tres espejismos azules (la suerte, una persona mágica, un LUNES PERFECTO) se deshacen como humo. Encorvado, el gran
// reloj de la estación gira sin piedad. "Pero": la lluvia amaina, las grietas kintsugi de su pecho se encienden, se
// levanta, mira sus propias manos doradas, recoge una linterna del suelo y la enciende: la luz ámbar inunda la estación,
// seca la lluvia y él camina de perfil por un camino de piedra hacia el alba.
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
const SX = 0;                                    // la parada de autobús nocturna (el camino del alba sigue hacia +x)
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
// ------------------------------------------------------------------ la parada de autobús de madrugada bajo la lluvia y el camino de piedra hacia el alba
const ST_G = new THREE.Group(); scene.add(ST_G);
const SH_X0 = SX - 2.1, SH_X1 = SX + 1.25, SH_BZ = -1.32, SH_FZ = 0.45, ROOF_Y = 2.45;  // marquesina
const BEN_X0 = SX - 1.45, BEN_X1 = SX + 0.35, BEN_Z0 = -1.0, BEN_Z1 = -0.56, BEN_Y = 0.47;  // banco de madera
const CURB_Z = -3.0, ROAD_Z0 = -3.45, ROAD_Z1 = -8.6, ROAD_Y = -0.12;                 // bordillo y carretera vacía
const PATH_X = SX + 3.3;                                                                // aquí termina la acera y empieza el camino de piedra
const CLK = V3(SX + 0.6, 1.98, SH_BZ + 0.05), CLK_R = 0.42;                             // el gran reloj de la estación
const LANT = V3(SX + 0.62, 0, -0.3);                                                    // la linterna, apagada en el suelo
const MIR_Z = -2.35;                                                                     // los espejismos flotan sobre la carretera
function puddleTex(seed) {
  const [c, g] = canvas(256, 256), r = mulberry32(seed);
  const gr = g.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.75, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, rr = 100 + r() * 26; g.lineTo(128 + Math.cos(a) * rr, 128 + Math.sin(a) * rr); } g.fill();
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 14; i++) { const x = r() * 256, y = r() * 256, w = 6 + r() * 30; const h = g.createLinearGradient(x, y - 60, x, y + 60); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(120,120,120,0.5)'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(x, y - 60, w, 120); }
  return cvTex(c);
}
function clockTex() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#f2efe6'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  const rg = g.createRadialGradient(256, 256, 120, 256, 256, 250); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(60,70,90,0.35)'); g.fillStyle = rg; g.fill();
  g.strokeStyle = '#141820'; g.lineCap = 'butt';
  for (let k = 0; k < 60; k++) { const a = k / 60 * Math.PI * 2, L = k % 5 ? 14 : 38; g.lineWidth = k % 5 ? 5 : 13; g.beginPath(); g.moveTo(256 + Math.sin(a) * 236, 256 - Math.cos(a) * 236); g.lineTo(256 + Math.sin(a) * (236 - L), 256 - Math.cos(a) * (236 - L)); g.stroke(); }
  g.font = '700 54px "DejaVu Sans", sans-serif'; g.fillStyle = '#141820'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [n, a] of [['12', 0], ['3', 90], ['6', 180], ['9', 270]]) { const r = a * Math.PI / 180; g.fillText(n, 256 + Math.sin(r) * 158, 256 - Math.cos(r) * 158); }
  return cvTex(c);
}
{
  const r = mulberry32(81);
  // acera de losas mojadas (brillante) y el bordillo
  const wetM = stdM('#ffffff', { map: tiled(T_STONE, 10, 4), color: col('#6a7080'), roughness: 0.28, metalness: 0.35 });
  box(ST_G, wetM, SX - 16, PATH_X, -0.3, 0, CURB_Z, 3.5);
  box(ST_G, stdM('#8a8c94', { roughness: 0.35, metalness: 0.2 }), SX - 16, SX + 22, ROAD_Y - 0.2, 0, ROAD_Z0, CURB_Z);
  // carretera vacía de asfalto mojado con la línea discontinua
  box(ST_G, stdM('#15171d', { roughness: 0.22, metalness: 0.45 }), SX - 16, SX + 40, ROAD_Y - 0.3, ROAD_Y, ROAD_Z1, ROAD_Z0);
  const lineM = stdM('#d8d0b0', { roughness: 0.4, emissive: col('#4a4636'), emissiveIntensity: 0.4 });
  for (let x = SX - 15; x < SX + 40; x += 3) box(ST_G, lineM, x, x + 1.6, ROAD_Y, ROAD_Y + 0.006, -6.05, -5.93);
  box(ST_G, lineM, SX - 16, SX + 40, ROAD_Y, ROAD_Y + 0.006, ROAD_Z0 - 0.25, ROAD_Z0 - 0.17);
  // al otro lado: acera lejana, valla y edificios oscuros con pocas ventanas encendidas (se acaban hacia la derecha: el horizonte se abre)
  box(ST_G, stdM('#3a3e48', { roughness: 0.5 }), SX - 16, SX + 40, -0.3, 0, -11.5, ROAD_Z1);
  const fenceM = stdM('#20242c', { roughness: 0.6, metalness: 0.5 });
  box(ST_G, fenceM, SX - 16, SX + 5, 0.95, 1.0, -10.4, -10.35);
  for (let x = SX - 16; x < SX + 5; x += 0.35) box(ST_G, fenceM, x, x + 0.03, 0, 1.0, -10.4, -10.36);
  let x = SX - 18, i = 0;
  while (x < SX + 4) {
    const w = 3.2 + r() * 2.4, fl = 3 + Math.floor(r() * 4);
    const [map, em, asp] = facadeTex(140 + i, Math.round(w / 1.2), fl, ['#262a34', '#22262e', '#2a2a32'][i % 3]);
    const h = w * asp, M = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: col('#ffffff'), emissiveIntensity: 0.55, roughness: 0.8, color: col('#8a94a8') });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M); m.position.set(x + w / 2, h / 2, -12.5 - r() * 2.5); ST_G.add(m);
    x += w + 0.4 + r() * 0.8; i++;
  }
  // charcos que reflejan las farolas (se tiñen de ámbar con la linterna)
  ST_G.userData.puddles = [];
  for (const [px, pz, s] of [[-1.0, 0.9, 1.5], [0.9, 1.4, 1.1], [-3.2, -0.2, 1.3], [2.4, -1.9, 1.0], [-0.5, -2.3, 1.2], [1.6, -5.0, 2.0], [-2.6, -6.6, 2.4], [5.0, -4.6, 1.8], [-5.2, 1.5, 1.6]]) {
    const y = pz < CURB_Z ? ROAD_Y + 0.008 : 0.008;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 0.55), new THREE.MeshBasicMaterial({ map: puddleTex(90 + Math.round(px * 7 + pz * 13)), color: col('#5a78b8'), transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(SX + px, y, pz); m.renderOrder = 1; ST_G.add(m); ST_G.userData.puddles.push(m);
  }
  // la marquesina: postes traseros, techo de chapa, cristal trasero con marco, panel lateral con horario apagado
  const steel = stdM('#3a4250', { roughness: 0.35, metalness: 0.75 });
  for (const px of [SH_X0, SX - 0.42, SH_X1]) box(ST_G, steel, px - 0.05, px + 0.05, 0, ROOF_Y, SH_BZ - 0.1, SH_BZ);
  const roof = box(ST_G, stdM('#4a5260', { roughness: 0.4, metalness: 0.7 }), SH_X0 - 0.15, SH_X1 + 0.15, ROOF_Y, ROOF_Y + 0.07, SH_BZ - 0.15, SH_FZ);
  roof.rotation.x = -0.05;
  for (let z = SH_BZ - 0.1; z < SH_FZ; z += 0.22) box(ST_G, stdM('#363c48', { roughness: 0.4, metalness: 0.7 }), SH_X0 - 0.15, SH_X1 + 0.15, ROOF_Y + 0.07, ROOF_Y + 0.1, z, z + 0.05);
  box(ST_G, steel, SH_X0 - 0.15, SH_X1 + 0.15, ROOF_Y - 0.2, ROOF_Y, SH_FZ - 0.06, SH_FZ);           // canto frontal
  const glass = new THREE.MeshStandardMaterial({ color: col('#8ab0e0'), transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.3, depthWrite: false });
  box(ST_G, glass, SH_X0, SH_X1, 0.12, ROOF_Y - 0.08, SH_BZ - 0.06, SH_BZ - 0.04);
  for (const y of [0.12, 1.2, ROOF_Y - 0.1]) box(ST_G, steel, SH_X0, SH_X1, y - 0.03, y + 0.03, SH_BZ - 0.08, SH_BZ - 0.02);
  box(ST_G, glass, SH_X0 - 0.03, SH_X0 + 0.0, 0.12, ROOF_Y - 0.08, SH_BZ, SH_FZ - 0.4);
  const sched = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'LÍNEA 0', size: 74, y: 120, c: '#cfe0ff' }, { t: 'SIN SERVICIO', size: 58, y: 260, c: '#7a90b8' }, { t: '--:--', size: 120, y: 470, c: '#3a4a68' }], 512, 700, { bg: '#0a1426' }), toneMapped: false }));
  sched.rotation.y = Math.PI / 2; sched.position.set(SH_X0 + 0.02, 1.25, SH_BZ + 0.75); ST_G.add(sched);
  // letrero de próxima llegada en el canto del techo: nada llega
  ST_G.userData.led = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.28), new THREE.MeshBasicMaterial({ map: ledTex([['PRÓXIMO  --:--', 512, 192, 170]], 1024, 384, '120,170,255'), toneMapped: false }));
  ST_G.userData.led.position.set(SX - 0.4, ROOF_Y - 0.1, SH_FZ + 0.005); ST_G.add(ST_G.userData.led);
  // el fluorescente bajo el techo (parpadea con el golpe)
  ST_G.userData.tube = box(ST_G, basic(col('#e8f0ff')), SX - 1.3, SX + 0.4, ROOF_Y - 0.06, ROOF_Y - 0.02, -0.55, -0.48);
  ST_G.userData.tubeGlow = glowSprite(ST_G, SX - 0.45, ROOF_Y - 0.1, -0.5, 2.4, '#b8d0ff', 0.35);
  // el banco de madera: tablones, respaldo y patas de acero
  const benchW = stdM('#ffffff', { map: tiled(T_WOOD, 2, 1), color: col('#8a6a4a'), roughness: 0.45 });
  for (let k = 0; k < 3; k++) { const z0 = BEN_Z0 + k * 0.15; box(ST_G, benchW, BEN_X0, BEN_X1, BEN_Y - 0.04, BEN_Y, z0, z0 + 0.13); }
  for (const y of [0.62, 0.8]) box(ST_G, benchW, BEN_X0, BEN_X1, y, y + 0.12, BEN_Z0 - 0.08, BEN_Z0 - 0.03);
  for (const lx of [BEN_X0 + 0.1, BEN_X1 - 0.1]) { box(ST_G, steel, lx - 0.03, lx + 0.03, 0, BEN_Y - 0.04, BEN_Z0 + 0.02, BEN_Z1 - 0.04); box(ST_G, steel, lx - 0.03, lx + 0.03, BEN_Y - 0.04, 0.95, BEN_Z0 - 0.08, BEN_Z0 - 0.03); }
  // el gran reloj de la estación (en el cristal trasero) con su caja de acero
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(CLK_R + 0.05, CLK_R + 0.05, 0.1, 40), steel); ring.rotation.x = Math.PI / 2; ring.position.copy(CLK).add(V3(0, 0, 0.0)); ST_G.add(ring);
  const fc = new THREE.Mesh(new THREE.CircleGeometry(CLK_R, 48), new THREE.MeshBasicMaterial({ map: clockTex(), toneMapped: false, color: col('#c8d4ec') })); fc.position.copy(CLK).add(V3(0, 0, 0.052)); ST_G.add(fc); ST_G.userData.clockFace = fc;
  const hand = (L, w, c) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w, L, 0.012), basic(col(c))); m.position.y = L * 0.4; g.add(m); g.position.copy(CLK).add(V3(0, 0, 0.065)); ST_G.add(g); return g; };
  ST_G.userData.hH = hand(CLK_R * 0.6, 0.04, '#141820'); ST_G.userData.hM = hand(CLK_R * 0.88, 0.026, '#141820'); ST_G.userData.hS = hand(CLK_R * 0.9, 0.01, '#c83a2a');
  const cap = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), basic(col('#c83a2a'))); cap.position.copy(CLK).add(V3(0, 0, 0.08)); ST_G.add(cap);
  // poste de parada, papelera y farolas frías a lo largo de la carretera
  cyl(ST_G, steel, SX - 2.55, 0, 2.6, -1.75, 0.035);
  const sign = new THREE.Mesh(new THREE.CircleGeometry(0.28, 32), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'BUS', size: 120, y: 128, c: '#fff' }], 256, 256, { bg: '#1a4a8a' }), toneMapped: false, color: col('#9ab0d8') })); sign.position.set(SX - 2.55, 2.35, -1.71); ST_G.add(sign);
  cyl(ST_G, stdM('#2a3038', { roughness: 0.5, metalness: 0.5 }), SX - 2.75, 0, 0.75, -0.7, 0.2, 0.23, 18);
  ST_G.userData.lamps = [];
  for (const lx of [-9, -3.4, 2.6, 8.4]) {
    cyl(ST_G, steel, SX + lx, 0, 4.2, CURB_Z + 0.15, 0.05, 0.07);
    rod(ST_G, steel, V3(SX + lx, 4.2, CURB_Z + 0.15), V3(SX + lx, 4.35, CURB_Z - 0.75), 0.04);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.22), basic(col('#dce8ff'))); h.position.set(SX + lx, 4.3, CURB_Z - 0.8); ST_G.add(h);
    ST_G.userData.lamps.push([glowSprite(ST_G, SX + lx, 4.22, CURB_Z - 0.8, 2.2, '#9ab8ff', 0.4), plight(ST_G, '#a8c0ff', 3.0, 9, SX + lx, 4.0, CURB_Z - 0.8)]);
  }
  // el camino de piedra hacia el alba: tierra, losas irregulares, rocas y hierba a los lados (nada en la franja por la que camina)
  box(ST_G, stdM('#ffffff', { map: tiled(T_ROCK, 12, 4), color: col('#7a6a5a'), roughness: 0.85 }), PATH_X, SX + 40, -0.3, 0, CURB_Z, 6);
  const slabM = stdM('#ffffff', { map: tiled(T_STONE, 1, 1), color: col('#9a8a78'), roughness: 0.7 });
  for (let px = PATH_X + 0.2; px < SX + 30; px += 0.55 + r() * 0.2) { const s = box(ST_G, slabM, px, px + 0.42 + r() * 0.1, 0, 0.012, -0.75 + r() * 0.1, -0.05 + r() * 0.1); s.rotation.y = (r() - 0.5) * 0.2; }
  const rockM = [stdM('#5a5048', { roughness: 0.9 }), stdM('#4a4440', { roughness: 0.9 }), stdM('#6a5e52', { roughness: 0.9 })];
  for (let k = 0; k < 70; k++) {
    const px = PATH_X + 0.3 + r() * 26, side = r() < 0.5 ? -1 : 1, pz = side < 0 ? -1.15 - r() * 1.6 : 0.6 + r() * 2.4, s = 0.12 + r() * (side < 0 ? 0.45 : 0.3);
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockM[k % 3]); m.scale.y = 0.55 + r() * 0.4; m.position.set(px, s * 0.25, pz); m.rotation.set(r() * 3, r() * 3, r() * 3); ST_G.add(m);
  }
  for (let k = 0; k < 60; k++) { const px = PATH_X + r() * 26, pz = r() < 0.5 ? -1.0 - r() * 1.8 : 0.45 + r() * 2.5; grassTuft(ST_G, px, pz, 0.25 + r() * 0.3, r() < 0.5 ? '#4a5a3a' : '#5a6a42', 300 + k); }
  // colinas oscuras en el horizonte que se abre a la derecha
  for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(160, 30), new THREE.MeshBasicMaterial({ map: MOUNT[k].material.map, transparent: true, toneMapped: false, fog: false, color: col('#1a1e2a') })); m.position.set(SX + 50, -4 + k * 1.5, -70 + k * 18); ST_G.add(m); ST_G.userData['hill' + k] = m; }
}
// la linterna: apagada en el suelo hasta que la recoge (luego se dibuja en su mano)
const LANT_G = new THREE.Group(); ST_G.add(LANT_G);
{
  const brass = stdM('#8a6a3a', { roughness: 0.35, metalness: 0.8 });
  box(LANT_G, brass, -0.08, 0.08, 0, 0.035, -0.08, 0.08);
  const gl = cyl(LANT_G, new THREE.MeshStandardMaterial({ color: col('#c8b890'), transparent: true, opacity: 0.45, roughness: 0.1 }), 0, 0.035, 0.22, 0, 0.06, 0.06, 18);
  for (const a of [0.8, 2.4, 3.9, 5.5]) rod(LANT_G, brass, V3(Math.cos(a) * 0.065, 0.035, Math.sin(a) * 0.065), V3(Math.cos(a) * 0.065, 0.22, Math.sin(a) * 0.065), 0.006, 6);
  cyl(LANT_G, brass, 0, 0.22, 0.27, 0, 0.08, 0.03, 16);
  const hd = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.007, 6, 20, Math.PI), brass); hd.position.set(0, 0.27, 0); LANT_G.add(hd);
  LANT_G.position.copy(LANT);
}
const tubeL = plight(ST_G, '#c8dcff', 4.0, 6, SX - 0.45, ROOF_Y - 0.25, -0.4);
const lanternL = new THREE.PointLight(col('#ffb060'), 0, 14, 1.3); scene.add(lanternL);
const dawnSun = new THREE.DirectionalLight(col('#ffc078'), 0); dawnSun.position.set(SX + 40, 6, -30); dawnSun.target.position.set(SX + 3, 0, 0); ST_G.add(dawnSun); ST_G.add(dawnSun.target);

// ------------------------------------------------------------------ los espejismos azules sobre la carretera: la suerte, la persona mágica, el lunes perfecto
const MIR_G = new THREE.Group(); ST_G.add(MIR_G);
const mirM = (map, o = 0.8) => new THREE.MeshBasicMaterial({ map, color: col('#9ac0ff'), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
function dieTex(n) {
  const [c, g] = canvas(256, 256);
  g.fillStyle = 'rgba(80,130,255,0.35)'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(190,220,255,1)'; g.lineWidth = 12; g.strokeRect(8, 8, 240, 240);
  const P = { 1: [[128, 128]], 2: [[70, 70], [186, 186]], 3: [[64, 64], [128, 128], [192, 192]], 4: [[70, 70], [186, 70], [70, 186], [186, 186]], 5: [[64, 64], [192, 64], [128, 128], [64, 192], [192, 192]], 6: [[70, 60], [186, 60], [70, 128], [186, 128], [70, 196], [186, 196]] }[n];
  g.fillStyle = '#e8f2ff'; for (const [x, y] of P) { g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); }
  return cvTex(c);
}
const MIR_DIE = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), [1, 6, 2, 5, 3, 4].map((n) => mirM(dieTex(n))));
MIR_DIE.position.set(SX + 2.15, 1.3, MIR_Z); MIR_G.add(MIR_DIE);
const MIR_BILL = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.32), mirM(labelTex([{ t: '$ 1000', size: 110, y: 128, c: '#e8f2ff' }], 512, 256, { bg: 'rgba(60,110,240,0.45)' })));
MIR_BILL.position.set(SX + 2.6, 1.75, MIR_Z - 0.3); MIR_G.add(MIR_BILL);
const MIR_BILL2 = MIR_BILL.clone(); MIR_BILL2.material = MIR_BILL.material.clone(); MIR_BILL2.position.set(SX + 1.75, 1.95, MIR_Z - 0.5); MIR_G.add(MIR_BILL2);
const MIR_SIGN = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.66), mirM(ledTex([['LUNES', 512, 120, 150], ['PERFECTO', 512, 270, 150]], 1024, 384, '150,195,255'), 0.95));
MIR_SIGN.position.set(SX + 2.2, 1.85, MIR_Z - 0.2); MIR_SIGN.rotation.y = 0; MIR_G.add(MIR_SIGN);
const MIR_SIGN_POST = cyl(MIR_G, mirM(null, 0.5), SX + 2.2, 0, 1.52, MIR_Z - 0.2, 0.03);
const mirL = plight(MIR_G, '#7aa0ff', 0, 7, SX + 2.2, 1.6, MIR_Z + 0.8);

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
const T = { END: 78.8, MIRAGE: 7.6, CLOCK: 21.72, CLOSE: 40.92, RISE: 47.2, HANDS: 57.98, LIGHT: 67.12 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
const SETS = [['stop', 0], ['mirage', 'MIRAGE'], ['clock', 'CLOCK'], ['close', 'CLOSE'], ['rise', 'RISE'], ['hands', 'HANDS'], ['light', 'LIGHT']];
function setAt(t) { let s = 'stop'; for (const [n, k] of SETS) if (k === 0 || t >= T[k]) s = n; return s; }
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
// ------------------------------------------------------------------ plan de marcha final y tiempos de la linterna
let W_PATH;
const flat = () => 0;
const SEAT = V3(SX - 0.45, BEN_Y + 0.06, -0.78), STANDX = SX + 0.05, STAND_Z = -0.32;
const GRAB0 = () => EV.deja + 0.55, GRAB1 = () => EV.deja + 1.25, UP1 = () => EV.deja + 2.1;   // se agacha, toma el asa y se yergue
function buildPlans() { W_PATH = walkPlan(EV.steps.path, STANDX, 0.43, flat); }
const lampOn = (t) => smooth(prog(t, EV.light, EV.light + 0.35));
const lampHeld = (t) => t >= GRAB1() - 0.2;

// ------------------------------------------------------------------ protagonista
const ACT0 = () => ({ fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0.6, dark: 0, alpha: 1, shadow: 1, mood: 'calm', spark: 0, gold: 0, fire: 0, db: 0, pen: 0 });
// las grietas kintsugi: apagadas en la noche; desde "Pero" se encienden en el pecho; en las manos brillan; la linterna las llena
const glowAt = (t) => 0.25 + 0.6 * smooth(prog(t, EV.pero, EV.significa + 1)) + 0.7 * smooth(prog(t, T.HANDS, EV.manos)) + 0.4 * lampOn(t);
function heroAt(t, set) {
  const r = ACT0();
  let p, x, y = null, z = STAND_Z, Wp = null;
  const standY = supportDepth(PS.stand) + 0.022;
  const g = glowAt(t);
  r.cracks = g; r.spark = Math.max(0, g - 0.35) * 0.8;
  if (t < EV.stand) {
    // sentado en el banco: mira la carretera vacía; con los espejismos levanta la cabeza y se le cae al deshacerse
    x = SEAT.x; y = SEAT.y; z = SEAT.z; r.pull = 0.5;
    p = breathe(PS.sitLook, t, 0.6);
    const hope = win(t, EV.suerte - 0.4, EV.suerte + 1.9, 0.4) + win(t, EV.persona - 0.3, EV.persona + 3.0, 0.4) + win(t, EV.lunes - 0.3, EV.lunes + 2.1, 0.4);
    p = mix(p, breathe(PS.sitHope, t, 0.6), 0.85 * clamp(hope));
    p.head += 10 * pulse(t, EV.hit, 0.35) - 5 * pulse(t, EV.hit, 0.12);
    p = mix(p, breathe(PS.sitHunch, t, 0.5), smooth(prog(t, T.CLOCK - 0.6, T.CLOCK + 2.2)));
    p = mix(p, breathe(PS.sitLow, t, 0.4), smooth(prog(t, T.CLOSE - 0.3, EV.pesa)));
    // "Pero": levanta la cabeza poco a poco, se endereza en el banco
    p = mix(p, breathe(PS.sitLook, t, 0.5), smooth(prog(t, EV.pero, EV.significa - 0.3)));
    p.head -= 6 * smooth(prog(t, EV.pero + 1.0, EV.significa));
    r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.4, 0, z + 0.25) }, { side: 'l', amt: 1, w: V3(x + 0.31, 0, z + 0.18) });
    r.mood = t < T.MIRAGE ? 'unsure' : t < T.CLOCK ? (clamp(hope) > 0.5 ? 'calm' : 'unsure') : t < EV.pero ? 'hurt' : 'focus';
  } else if (t < EV.deja) {
    // se levanta, se sacude el agua fría y queda erguido; luego levanta sus propias manos abiertas frente a la cara
    const u = smooth(prog(t, EV.stand, EV.stand + 0.85));
    r.pull = lerp(0.5, 0.08, u); z = lerp(SEAT.z, STAND_Z, u);
    p = mix(breathe(PS.sitLook, t, 0.5), breathe(PS.tall, t, 0.6), smooth(prog(u, 0.25, 1)));
    p = mix(p, PS.crouch, 0.35 * Math.sin(Math.PI * u));
    x = lerp(SEAT.x, STANDX, u); y = lerp(SEAT.y, standY, easeOut(u));
    const fx = SEAT.x + 0.4;
    r.legW.push({ side: 'r', amt: 1 - u, w: V3(fx, 0, z + 0.2) }, { side: 'l', amt: 1 - u, w: V3(fx - 0.09, 0, z + 0.15) });
    r.legW.push({ side: 'r', amt: u, w: V3(STANDX + 0.11, 0, STAND_Z) }, { side: 'l', amt: u, w: V3(STANDX - 0.1, 0, STAND_Z) });
    const sh = win(t, EV.stand + 0.9, EV.stand + 2.1, 0.2);
    if (sh > 0) { const q = { ...p }; const o = Math.sin(t * 38); q.ua_l += 14 * o; q.ua_r -= 14 * o; q.fa_l += 20 * o; q.fa_r -= 20 * o; q.head += 6 * Math.sin(t * 31); p = mix(p, q, sh); }
    p = mix(p, breathe(PS.handsUp, t, 0.4), smooth(prog(t, T.HANDS - 0.1, T.HANDS + 1.3)) * (1 - smooth(prog(t, EV.decision + 0.6, EV.deja - 0.05))));
    r.mood = t < T.HANDS ? 'focus' : t < EV.manos ? 'calm' : 'serene';
  } else if (t < W_PATH.FE[0].t - 0.45) {
    // se agacha a la linterna, la toma del asa, se yergue con ella y la enciende
    x = STANDX;
    const cr = win(t, GRAB0() - 0.35, UP1(), 0.5);
    y = lerp(standY, 0.62, cr);
    p = mix(breathe(PS.tall, t, 0.6), PS.crouch, cr);
    p = mix(p, breathe(PS.holdLamp, t, 0.5), smooth(prog(t, GRAB1(), UP1())));
    const reach = smooth(prog(t, GRAB0() - 0.2, GRAB0() + 0.3)) * (1 - smooth(prog(t, GRAB1(), GRAB1() + 0.2)));
    if (reach > 0.01) r.ikW.push({ side: 'r', amt: reach, w: LANT.clone().add(V3(0, 0.33, 0)) });
    p.head -= 10 * smooth(prog(t, EV.light, EV.light + 0.4));
    r.legW.push({ side: 'r', amt: 1, w: V3(STANDX + 0.12, 0, STAND_Z) }, { side: 'l', amt: 1, w: V3(STANDX - 0.12, 0, STAND_Z) });
    r.mood = t < EV.light ? 'focus' : 'proud';
  } else {
    Wp = W_PATH; const o = walkActor(r, Wp, t, PS.lampWalk, STAND_Z); x = o.x; y = o.y; p = o.p;
    p.ua_r = lerp(p.ua_r, PS.lampWalk.ua_r, 0.85); p.fa_r = lerp(p.fa_r, PS.lampWalk.fa_r, 0.85);
    r.legW.forEach((q) => { q.w.z = STAND_Z; });
    r.mood = 'proud';
  }
  r.gold = 0.6 * lampOn(t); r.lampOn = lampOn(t);
  r.handGlow = 1.2 * smooth(prog(t, T.HANDS + 0.4, T.HANDS + 1.8)) * (1 - smooth(prog(t, EV.decision + 0.6, EV.deja)));
  r.lamp = lampHeld(t) && t >= EV.deja ? 1 : 0;
  r.pose = p; r.plan = Wp;
  if (y === null) y = supportDepth(p) + 0.022;
  r.hip = V3(x, y, z);
  return r;
}

// ------------------------------------------------------------------ espejismos: aparecen en azul frío y se deshacen como humo
const MIR = () => ({
  luck: [EV.suerte - 0.6, EV.suerte + 1.6],          // el dado y los billetes flotando
  person: [EV.persona - 0.35, EV.faltan + 0.35],     // la silueta borrosa que tiende la mano
  monday: [EV.lunes - 0.4, EV.facil + 0.4],          // el letrero LUNES PERFECTO, que se apaga
});
const mirA = (t, [a, b]) => smooth(prog(t, a, a + 0.6)) * (1 - smooth(prog(t, b - 0.7, b)));
function mirageActor(t) {
  const [a, b] = MIR().person, al = mirA(t, [a, b]);
  if (al <= 0.01) return null;
  const r = ACT0(); r.shadow = 0; r.cracks = 0; r.spark = 0; r.mood = 'calm'; r.fs = -1;
  let p = breathe(PS.offer, t, 0.6, 2); p.ua_r += 6 * Math.sin(t * 1.3);
  r.pose = p; r.alpha = 0.8 * al; r.solid = 0.1;
  r.hip = V3(SX + 2.25, supportDepth(p) + 0.022 + 0.06 * Math.sin(t * 1.1), MIR_Z);
  r.dissolve = smooth(prog(t, b - 0.9, b));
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
      if (act.spark > 0.01) spark2D(Jp, ppm, act.spark);
      if (act.fire > 0.01) fire2D(Jp, ppm, act.fire, t);
      if (act.hammer) hammer2D(Jp, ppm);
      if (act.pen) pencil2D(Jp, ppm);
      if (act.db) dumbbell2D(Jp, ppm);
      if (act.lamp) lantern2D(Jp, ppm, act.lampOn || 0, t);
      if (act.handGlow) handGlow2D(Jp, ppm, act.handGlow, t);
    },
    rim: style.rim, glow: style.glow, color: style.color, back: style.back, ink: style.ink,
  });
  if (style.holo) holoMask(pl, ppm, act.solid || 0, t);
  if (act.dissolve > 0.01) smokeMask(pl, ppm, act.dissolve, t);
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

// el espejismo de la persona mágica: azul frío punteado
const ST_MIR = { color: '#b8d4ff', back: '#88aaf0', ink: '#1c3a70', glow: 'rgba(120,170,255,0.9)', rim: coldRim(1), seed: 53 };
const mirStyle = () => ({ ...ST_MIR, holo: 1, face: face({ ink: ST_MIR.ink, smile: 0.45 }) });
// se deshace como humo: agujeros que crecen y la figura sube y se difumina
function smokeMask(pl, ppm, d, t) {
  const g = pl.g, r = mulberry32(7);
  g.save(); g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 90; i++) {
    const x = pl.CW * (0.3 + 0.4 * r()), y = pl.CW * (0.15 + 0.6 * r()), R = ppm * (0.02 + 0.16 * r()) * d * 2.2;
    const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(0,0,0,${Math.min(1, d * 1.6)})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2);
  }
  g.restore();
  g.save(); g.globalAlpha = 1 - 0.85 * d; g.filter = `blur(${Math.round(ppm * 0.03 * d)}px)`; g.drawImage(pl.c, 0, -ppm * 0.15 * d); g.restore();
}
// la linterna en la mano: asa, cuerpo de latón y cristal; encendida, un núcleo ámbar y un halo grande
function lantern2D(J, ppm, on, t) {
  const h = J.ha_r, s = ppm, x = h[0], y = h[1];
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const top = y + s * 0.045, bw = s * 0.12, bh = s * 0.19;
  ctx.strokeStyle = '#3a2610'; ctx.lineWidth = s * 0.012; ctx.beginPath(); ctx.arc(x, top, s * 0.05, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#6a4a22'; ctx.beginPath(); ctx.moveTo(x - bw * 0.25, top); ctx.lineTo(x + bw * 0.25, top); ctx.lineTo(x + bw * 0.6, top + s * 0.04); ctx.lineTo(x - bw * 0.6, top + s * 0.04); ctx.closePath(); ctx.fill();
  const gy = top + s * 0.04;
  const gl = ctx.createLinearGradient(0, gy, 0, gy + bh);
  if (on > 0.01) { gl.addColorStop(0, `rgba(255,236,180,${0.6 + 0.4 * on})`); gl.addColorStop(1, `rgba(255,170,70,${0.6 + 0.4 * on})`); } else { gl.addColorStop(0, 'rgba(120,130,150,0.55)'); gl.addColorStop(1, 'rgba(60,66,80,0.55)'); }
  ctx.fillStyle = gl; ctx.fillRect(x - bw / 2, gy, bw, bh);
  ctx.strokeStyle = '#3a2610'; ctx.lineWidth = s * 0.012; ctx.strokeRect(x - bw / 2, gy, bw, bh);
  ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy + bh); ctx.stroke();
  ctx.fillStyle = '#5a3c18'; ctx.fillRect(x - bw * 0.62, gy + bh, bw * 1.24, s * 0.03);
  if (on > 0.01) {
    ctx.globalCompositeOperation = 'lighter';
    const fl = 1 + 0.06 * Math.sin(t * 17) + 0.04 * Math.sin(t * 29);
    const R = s * 0.75 * on * fl, cy = gy + bh * 0.55, rg = ctx.createRadialGradient(x, cy, 0, x, cy, R);
    rg.addColorStop(0, `rgba(255,240,200,${0.95 * on})`); rg.addColorStop(0.12, `rgba(255,200,110,${0.6 * on})`); rg.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = rg; ctx.fillRect(x - R, cy - R, R * 2, R * 2);
    ctx.fillStyle = `rgba(255,252,230,${on})`; ctx.beginPath(); ctx.ellipse(x, cy, s * 0.018, s * 0.04 * fl, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}
// venas doradas que brillan en las manos abiertas
function handGlow2D(J, ppm, a, t) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const s of ['l', 'r']) {
    const [x, y] = J['ha_' + s], R = ppm * (0.12 + 0.03 * Math.sin(t * 3 + (s === 'l' ? 0 : 1.5))) * Math.min(1.4, a);
    const g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(255,230,160,${Math.min(1, 0.85 * a)})`); g.addColorStop(0.4, `rgba(255,180,80,${Math.min(1, 0.4 * a)})`); g.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2);
    // venas kintsugi en la palma y el antebrazo
    const e = J['el_' + s]; ctx.strokeStyle = `rgba(255,214,130,${Math.min(1, a)})`; ctx.lineWidth = ppm * 0.008;
    ctx.beginPath(); ctx.moveTo(e[0], e[1]); const r = mulberry32(s === 'l' ? 3 : 5);
    for (let k = 1; k <= 5; k++) { const u = k / 5; ctx.lineTo(lerp(e[0], x, u) + (r() - 0.5) * ppm * 0.03, lerp(e[1], y, u) + (r() - 0.5) * ppm * 0.03); } ctx.stroke();
  }
  ctx.restore();
}
// ------------------------------------------------------------------ la estación: reloj, fluorescente, espejismos, linterna y amanecer
const clockSpin = (t) => {                                        // vueltas del minutero (acelera entre TICK0 y TICK1, luego frena)
  const [a, b] = EV.tick, base = 0.004 * t;
  if (t < a) return base;
  const dt = Math.min(t, b) - a, D = b - a, s1 = 0.05 * dt + 1.35 * dt * dt * dt / (3 * D * D);
  if (t <= b) return base + s1;
  return base + s1 + 1.4 * 0.6 * (1 - Math.exp(-(t - b) / 0.6));
};
function tubeFlick(t) {                                          // el fluorescente parpadea con el golpe sub
  const d = t - EV.hit;
  if (d < 0 || d > 1.1) return 1;
  const pat = [0, 0.05, 0.12, 0.2, 0.3, 0.42, 0.6, 0.75];
  let k = 0; while (k < pat.length && d > pat[k]) k++;
  return k % 2 ? 0.08 : 0.9 + 0.1 * Math.sin(t * 97);
}
function updateStation(t, A) {
  const U = ST_G.userData, on = lampOn(t);
  const s = clockSpin(t) + 0.37;
  U.hM.rotation.z = -2 * Math.PI * s; U.hH.rotation.z = -2 * Math.PI * (s / 12 + 0.36); U.hS.rotation.z = -2 * Math.PI * (Math.floor(t * 1) / 60 + s * 3);
  const fl = tubeFlick(t);
  U.tube.material.color.setScalar(0.25 + 0.75 * fl); U.tubeGlow.material.opacity = 0.35 * fl * (1 - 0.6 * on); tubeL.intensity = 4.0 * fl * (1 - 0.5 * on);
  LANT_G.visible = !(A.lamp > 0);
  for (const [gs, L] of U.lamps) { gs.material.opacity = 0.4 * (1 - 0.7 * on); L.intensity = 3.0 * (1 - 0.6 * on); }
  for (const p of U.puddles) { p.material.color.set(lerpC('#5a78b8', '#ffb070', on)); p.material.opacity = 0.55 + 0.2 * on; }
  for (let k = 0; k < 3; k++) U['hill' + k].material.color.set(lerpC('#1a1e2a', ['#c88a6a', '#a8705a', '#7a5048'][k], dawnAt(t)));
  // espejismos
  const M = MIR(), la = mirA(t, M.luck), ma = mirA(t, M.monday);
  MIR_DIE.visible = MIR_BILL.visible = MIR_BILL2.visible = la > 0.01;
  MIR_DIE.material.forEach((m) => { m.opacity = 0.8 * la; }); MIR_DIE.rotation.set(t * 0.9, t * 1.3, t * 0.4); MIR_DIE.position.y = 1.35 + 0.08 * Math.sin(t * 1.7) + 0.4 * (1 - la) * (t > M.luck[1] - 1 ? 1 : 0);
  MIR_BILL.material.opacity = 0.7 * la; MIR_BILL.rotation.set(0.3 * Math.sin(t * 1.1), t * 0.8, 0.2); MIR_BILL.position.y = 1.75 + 0.1 * Math.sin(t * 1.3);
  MIR_BILL2.material.opacity = 0.6 * la; MIR_BILL2.rotation.set(0.2, -t * 0.7, -0.3 * Math.sin(t)); MIR_BILL2.position.y = 1.95 + 0.1 * Math.sin(t * 1.5 + 1);
  const blink = t > M.monday[1] - 1.1 ? (Math.floor(t * 14) % 3 ? 1 : 0.15) : 1;
  MIR_SIGN.visible = MIR_SIGN_POST.visible = ma > 0.01; MIR_SIGN.material.opacity = 0.95 * ma * blink; MIR_SIGN_POST.material.opacity = 0.4 * ma;
  const pa = mirA(t, M.person);
  mirL.intensity = 2.5 * Math.max(la, ma * blink, pa);
}
const ST_HERO = { color: '#f1e6d1', back: '#c2b49c', ink: '#120904' }, ST_GF = { color: '#ffd98a', back: '#e2a44a', ink: '#3a1e06' };
function heroStyle(set, A, t) {
  const g = A.gold || 0, cold = 1 - smooth(prog(t, EV.pero, T.HANDS));
  return {
    color: lerpC(ST_HERO.color, ST_GF.color, g), back: lerpC(ST_HERO.back, ST_GF.back, g), ink: lerpC(ST_HERO.ink, ST_GF.ink, g), seed: 3,
    glow: g > 0.01 ? `rgba(255,190,90,${0.4 + 0.5 * g})` : cold > 0.5 ? 'rgba(150,190,255,0.34)' : 'rgba(255,190,100,0.45)',
    rim: cold > 0.5 ? coldRim(1) : goldRim(1),
    face: face({ ink: lerpC(ST_HERO.ink, ST_GF.ink, g), ...(MOOD[A.mood] || {}) }),
  };
}
// ------------------------------------------------------------------ cielo: noche de lluvia -> el alba se abre al encender la linterna
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
const SKY_N = [[0, '#02040a'], [0.42, '#0a1224'], [0.5, '#141e36'], [0.56, '#0c1426'], [1, '#03050c']];
const SKY_D = [[0, '#3a2a48'], [0.42, '#c07a6a'], [0.5, '#ffd8a0'], [0.56, '#f0a060'], [1, '#4a3024']];
const dawnAt = (t) => 0.12 * smooth(prog(t, EV.pero, EV.significa + 2)) + 0.88 * smooth(prog(t, EV.light, EV.light + 3.0));
const rainAt = (t) => (t < EV.pero ? 1 : lerp(1, 0.35, smooth(prog(t, EV.pero, EV.levantarte)))) * (1 - smooth(prog(t, EV.light, EV.light + 0.8)));
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512), D = dawnAt(t);
  SKY_N.forEach(([o, c], i) => gr.addColorStop(o, lerpC(c, SKY_D[i][1], D)));
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  SUN.visible = D > 0.2;
  if (SUN.visible) { SUN.position.copy(camera.position).add(V3(0.42, 0.035 + 0.02 * D, -1).normalize().multiplyScalar(240)); const s = 60 + 160 * D; SUN.scale.set(s, s, 1); SUN.material.color.set(lerpC('#000000', '#ffe8c0', D)); SUN.lookAt(camera.position); }
  MOUNT.forEach((m) => { m.visible = false; });
  CLOUDS.forEach((m, i) => {
    const s = CLS[i]; m.visible = true;
    m.position.set(camera.position.x + (s.a - 0.5) * 260 + t * 0.4 * (s.c - 0.5), 14 + s.b * 40, -120 - s.c * 70); m.lookAt(camera.position); const sc = 50 + 30 * s.d; m.scale.set(sc, sc, 1);
    m.material.color.set(lerpC('#1a2030', s.a > 0.4 ? lerpC('#ffb27a', '#ffe0b0', s.e) : '#a8708a', D)); m.material.opacity = lerp(0.7, 0.5, D);
  });
  starPts.visible = false;
}
// ------------------------------------------------------------------ cámaras (FOV 50: el suelo queda a ~0.3 del borde inferior para que los pies no caigan bajo los subtítulos)
function camKeys(t, set, A) {
  const L = (a, b, u) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], u); return o; };
  const seq = (k) => { let i = 0; while (i < k.length - 2 && t >= k[i + 1][0]) i++; return L(k[i][1], k[i + 1][1], smooth(prog(t, k[i][0], k[i + 1][0]))); };
  const hx = A.hip.x;
  if (set === 'stop') return seq([[0, { tx: SX - 0.1, ty: 1.3, tz: -0.9, d: 7.0, yaw: 0.16, el: 0.05 }], [T.MIRAGE, { tx: SX - 0.2, ty: 1.15, tz: -0.9, d: 6.2, yaw: 0.1, el: 0.05 }]]);
  if (set === 'mirage') return seq([[T.MIRAGE, { tx: SX + 0.85, ty: 1.42, tz: -1.3, d: 7.6, yaw: 0.04, el: 0.05 }], [T.CLOCK, { tx: SX + 0.85, ty: 1.38, tz: -1.3, d: 7.3, yaw: 0.08, el: 0.05 }]]);
  if (set === 'clock') return seq([[T.CLOCK, { tx: SX - 0.05, ty: 0.72, tz: -0.95, d: 4.6, yaw: 0.22, el: 0.05 }], [T.CLOSE, { tx: SX - 0.0, ty: 0.68, tz: -1.0, d: 4.2, yaw: 0.14, el: 0.05 }]]);
  if (set === 'close') return seq([[T.CLOSE, { tx: SEAT.x + 0.3, ty: 0.92, tz: SEAT.z, d: 3.2, yaw: 0.26, el: 0.04 }], [T.RISE, { tx: SEAT.x + 0.3, ty: 0.9, tz: SEAT.z, d: 2.8, yaw: 0.3, el: 0.04 }]]);
  if (set === 'rise') return seq([[T.RISE, { tx: SX - 0.1, ty: 0.98, tz: -0.6, d: 5.2, yaw: 0.1, el: 0.05 }], [EV.stand, { tx: SX - 0.05, ty: 0.98, tz: -0.6, d: 4.9, yaw: 0.16, el: 0.05 }], [T.HANDS, { tx: SX + 0.0, ty: 1.0, tz: -0.5, d: 4.7, yaw: 0.2, el: 0.05 }]]);
  if (set === 'hands') return seq([[T.HANDS, { tx: STANDX + 0.35, ty: 1.42, tz: STAND_Z, d: 2.9, yaw: 0.4, el: 0.02 }], [T.LIGHT, { tx: STANDX + 0.35, ty: 1.45, tz: STAND_Z, d: 2.4, yaw: 0.48, el: 0.02 }]]);
  // la linterna y la salida: plano medio; al echar a andar, dolly-out continuo hacia el horizonte abierto del alba
  const a = seq([[T.LIGHT, { tx: STANDX + 0.45, ty: 0.92, tz: -0.4, d: 4.8, yaw: 0.18, el: 0.05 }], [EV.light, { tx: STANDX + 0.45, ty: 0.9, tz: -0.4, d: 4.5, yaw: 0.2, el: 0.05 }], [EV.steps.path[0], { tx: STANDX + 0.6, ty: 0.92, tz: -0.4, d: 4.7, yaw: 0.22, el: 0.05 }]]);
  const u = easeInOut(prog(t, EV.steps.path[0], T.END));
  if (u <= 0) return a;
  return { tx: lerp(a.tx, hx + 1.6, u), ty: lerp(a.ty, 2.05, u), tz: lerp(a.tz, -0.7, u), d: lerp(a.d, 9.5, u), yaw: lerp(a.yaw, 0.3, u), el: lerp(a.el, 0.06, u) };
}
function applyCam(t, set, A) {
  camera = CAMS.F; VIEW.x0 = 0; VIEW.w = W;
  const c = camKeys(t, set, A);
  const tgt = V3(c.tx + 0.012 * Math.sin(t * 0.7), c.ty + 0.01 * Math.sin(t * 0.9), c.tz);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  const sh = 0.025 * pulse(t, EV.hit, 0.18) + 0.015 * pulse(t, EV.light, 0.3);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  camera.near = 0.05; camera.far = 600; camera.updateProjectionMatrix(); camera.lookAt(tgt); camera.updateMatrixWorld();
  const sc = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  for (const p of [mistPts, goldPts, dustPts]) p.material.uniforms.scale.value = sc;
  skyMesh.position.copy(camera.position);
}

// ------------------------------------------------------------------ luces: frío de madrugada -> la linterna inunda la estación de ámbar
function setLights(t, set, A, J) {
  const on = lampOn(t), D = dawnAt(t), g = glowAt(t);
  const chest = A.hip.clone().add(V3(0, 0.5, 0));
  hemi.intensity = lerp(0.55, 1.0, D); hemi.color.set(lerpC('#5a70a8', '#e8c0a0', D)); hemi.groundColor.set(lerpC('#080a12', '#3a2418', D));
  moonL.intensity = 0.7 * (1 - D); moonL.color.set('#a8c4ff'); moonL.position.set(SX - 4, 6, -8);
  keyL.intensity = lerp(0.35, 0.7, D); keyL.color.set(lerpC('#9ab0d8', '#ffe0c0', D)); keyL.position.set(SX + 3, 5, 8);
  heroL.color.set('#ffb060'); heroL.position.copy(chest).add(V3(0.3, 0.2, 0.5)); heroL.intensity = 0.15 + 0.9 * Math.max(0, g - 0.3);
  dawnSun.intensity = 2.4 * smooth(prog(t, EV.light + 0.5, EV.light + 3));
  // la luz de la linterna sigue a la mano
  lanternL.intensity = 9 * on + 14 * pulse(t, EV.light, 0.35) * (t >= EV.light ? 1 : 0);
  if (J && A.lamp) lanternL.position.copy(J.world([J.ha_r[0], J.ha_r[1] + J.ppm * 0.15])).add(V3(0, 0, 0.15));
  scene.fog.color.set(lerpC('#0e1626', '#c89078', D)); scene.fog.density = lerp(0.032, 0.01, D);
  renderer.toneMappingExposure = lerp(1.25, 1.08, D);
}

// ------------------------------------------------------------------ partículas: lluvia, humo de los espejismos, polvo dorado del alba
function particles(t, set, A, J, MA) {
  const cx = camera.position.x, rainOn = rainAt(t);
  const P = rainGeo.attributes.position.array, nOn = Math.floor(RAIN_N * rainOn);
  for (let i = 0; i < RAIN_N; i++) {
    const s = RNS[i];
    if (i >= nOn) { P.fill(0, i * 6, i * 6 + 6); P[i * 6 + 1] = P[i * 6 + 4] = -500; continue; }
    const sp = 9 + 4 * s.d, ph = ((t * sp / 9 + s.a) % 1);
    let x = cx - 7 + s.b * 14 - ph * 0.8, y = 7 - ph * 7.4, z = -7 + s.c * 11;
    if (x > SH_X0 - 0.2 && x < SH_X1 + 0.2 && z > SH_BZ - 0.2 && z < SH_FZ && y < ROOF_Y + 0.3) y = -500;      // bajo la marquesina no llueve
    P[i * 6] = x; P[i * 6 + 1] = y; P[i * 6 + 2] = z; P[i * 6 + 3] = x - 0.05; P[i * 6 + 4] = y - 0.34 - 0.16 * s.e; P[i * 6 + 5] = z;
  }
  rainGeo.attributes.position.needsUpdate = true; RAINL.visible = rainOn > 0.01;
  RAINL.material.opacity = set === 'close' || set === 'hands' ? 0.32 : 0.42;
  // salpicaduras en los charcos y bruma baja de lluvia
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i];
    mistPts.set(i, SX - 14 + s.a * 30 + 0.15 * t * (s.d - 0.3), 0.05 + s.b * 0.9, -9 + s.c * 9, [lerp(0.5, 1, dawnAt(t)), lerp(0.6, 0.8, dawnAt(t)), lerp(0.85, 0.6, dawnAt(t))], 0.16 * (0.5 + 0.5 * s.e), 1.6 + 2.2 * s.e);
  }
  mistPts.done();
  // humo azul: cada espejismo se deshace y sube
  const M = MIR(), smokeOf = [[M.luck, V3(SX + 2.15, 1.5, MIR_Z)], [M.person, V3(SX + 2.25, 1.0, MIR_Z)], [M.monday, V3(SX + 2.2, 1.85, MIR_Z - 0.2)]];
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i], k = i % 3, [[, b], c] = smokeOf[k], ag = t - (b - 1.0) - s.e * 0.3;
    if (ag > 0 && ag < 2.2) {
      const sp = 0.2 + 0.5 * s.b, a2 = s.a * Math.PI * 2;
      dustPts.set(i, c.x + Math.cos(a2) * sp * ag * (k === 2 ? 1.6 : 1), c.y + (k === 1 ? (s.c - 0.5) * 1.6 : 0) + 0.35 * ag + Math.sin(a2) * 0.2 * ag, c.z + (s.d - 0.5) * 0.5, [0.6, 0.75, 1.0], 0.45 * Math.sin(Math.PI * ag / 2.2), 0.06 + 0.1 * s.d * ag);
    } else dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  dustPts.done();
  // oro: brasas que suben del pecho desde "Pero", chispas de las manos, el estallido de la linterna y el polvo del alba
  const hx = A.hip.x, hy = A.hip.y, hz = A.hip.z, g = glowAt(t), on = lampOn(t);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (i < 120 && g > 0.5) { const ph = (t * 0.35 + s.a) % 1; o = [hx - 0.25 + s.b * 0.5, hy + 0.2 + ph * 1.6, hz + (s.c - 0.5) * 0.4, [1, 0.84, 0.5], 0.6 * Math.sin(Math.PI * ph) * Math.min(1, g - 0.5), 0.006 + 0.008 * s.e]; }
    else if (i >= 120 && i < 320) {
      const ag = t - EV.light - s.e * 0.08;
      if (ag > 0 && ag < 2.4 && J) { const c = J.world(J.ha_r), a2 = s.a * Math.PI * 2, sp = 0.6 + 2.6 * s.b; o = [c.x + Math.cos(a2) * sp * ag, c.y + 0.1 + Math.sin(a2) * sp * ag * 0.7 + 0.25 * ag, c.z + (s.c - 0.5) * 1.2, [1, 0.82, 0.45], 1.0 * (1 - ag / 2.4), 0.012 + 0.02 * s.d]; }
    } else if (i >= 320 && on > 0.01) { const ph = (t * (0.08 + 0.06 * s.e) + s.a) % 1; o = [cx - 6 + s.b * 12, -0.3 + ph * 4, -5 + s.c * 6, [1, 0.84, 0.5], 0.5 * Math.sin(Math.PI * ph) * on, 0.012 + 0.02 * s.e]; }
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
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const set = setAt(t);
  const A = heroAt(tq, set);
  applyCam(t, set, A);
  drawSky(t, set);
  PL.forEach((p) => { p.m.visible = false; });
  updateStation(t, A);
  const MA = (set === 'mirage') ? mirageActor(tq) : null;
  let JM = null;
  if (MA) JM = drawActor(PL[1], MA, tq, fr, mirStyle());
  const J = drawActor(PL[0], A, tq, fr, heroStyle(set, A, t));
  setLights(t, set, A, J);
  particles(t, set, A, J, MA);
  renderer.setViewport(0, 0, W, H);
  renderer.render(scene, camera);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  const on = lampOn(t), D = dawnAt(t), g = glowAt(t);
  const chest = S(J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2]));
  const hl = [];
  const fl = tubeFlick(t);
  { const p = S(V3(SX - 0.45, ROOF_Y - 0.1, -0.5)); if (p[2] < 1) hl.push([p[0], p[1], 360, '170,200,255', 0.22 * fl * (1 - on)]); }
  for (const lx of [-9, -3.4, 2.6, 8.4]) { const p = S(V3(SX + lx, 4.25, CURB_Z - 0.8)); if (p[2] < 1) hl.push([p[0], p[1], 220, '150,180,255', 0.25 * (1 - 0.7 * on)]); }
  if (set === 'mirage') { const M = MIR(), a = Math.max(mirA(t, M.luck), mirA(t, M.person), mirA(t, M.monday)); const p = S(V3(SX + 2.2, 1.6, MIR_Z)); hl.push([p[0], p[1], 420, '90,140,255', 0.3 * a]); }
  if (g > 0.4) hl.push([chest[0], chest[1], 200, '255,190,100', 0.35 * (g - 0.4)]);
  if (A.lamp && on > 0.01) { const p = S(J.world([J.ha_r[0], J.ha_r[1] + J.ppm * 0.15])); hl.push([p[0], p[1], 700, '255,180,90', 0.55 * on + 0.6 * pulse(t, EV.light, 0.4)]); }
  if (D > 0.3) { const sp = S(SUN.position.clone()); if (sp[2] < 1) hl.push([sp[0], sp[1], 900, '255,190,110', 0.6 * D, 'rays']); }
  for (const h of hl) { halo(h[0], h[1], h[2], h[3], h[4]); if (h[5] === 'rays') sunRays(h[0], h[1], D, t, Math.PI * 0.72); }
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = lerpC('#b8c8ee', '#ffe6c4', Math.max(D, 0.25 * smooth(prog(t, EV.pero, T.HANDS)))); ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  // el golpe: el fluorescente oscurece un instante; la linterna: destello ámbar que inunda la estación
  if (fl < 0.5 && t < 8) { ctx.fillStyle = 'rgba(2,3,8,0.35)'; ctx.fillRect(0, 0, W, H); }
  const flash = 0.75 * pulse(t, EV.light, 0.4) * (t >= EV.light ? 1 : 0);
  if (flash > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,200,120,${Math.min(0.8, flash)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  vignette(lerp(0.62, 0.36, D));
  let bk = 0; for (const c of CUTS()) bk = Math.max(bk, 1 - smooth(prog(Math.abs(t - c), 0.0, 0.28)));
  bk = Math.max(bk, 1 - smooth(prog(t, 0, 0.6)), smooth(prog(t, T.END - 0.5, T.END)));
  if (bk > 0.01) { ctx.fillStyle = `rgba(2,2,4,${bk})`; ctx.fillRect(0, 0, W, H); }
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
