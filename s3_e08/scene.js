// S3 E08 (ES) - "QUIÉN SUELTA PRIMERO" (reto de barra + cronómetro) - temporada 3, 100% original
// Arena vertical monumental sobre un abismo brumoso: 2 torres metálicas, barra pesada con remaches, focos volumétricos,
// lluvia y viento frío. 4 stickmen colgados (EXCUSAS, ÁNIMO, ORGULLO, CONSTANCIA) con cronómetro RESISTENCIA 00:00 -> 03:00.
// Caen EXCUSAS (2.0 s), ÁNIMO (3.8 s) y ORGULLO (7.2 s) al piso de abajo; en el DROP (8.0 s) CONSTANCIA hace la dominada,
// se sube encima de la barra y queda de pie al amanecer ámbar.
// Three.js (arena; 30 fps) + stickmen 2D de tinta (12 fps).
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
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 400);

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

// ------------------------------------------------------------------ arena: medidas
const BAR = { x0: -2.5, x1: 2.5, y: 3.0, r: 0.042 };
const FLOOR = { x0: -2.9, x1: 2.9, z0: -1.3, z1: 1.5, y: 0 };
const TOWER_X = [-2.78, 2.78], TOWER_W = 0.56, TOWER_TOP = 6.2, TOWER_BOT = -14;
const XS = [-1.05, -0.35, 0.35, 1.05];                                   // EXCUSAS, ÁNIMO, ORGULLO, CONSTANCIA

// ------------------------------------------------------------------ texturas
function gratingTex() {
  const [c, g] = canvas(512, 512), r = mulberry32(5);
  g.fillStyle = '#2a2e36'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '160,170,190'},${r() * 0.06})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 8, 1 + r() * 3); }
  g.strokeStyle = 'rgba(8,10,14,0.85)'; g.lineWidth = 5;
  for (let i = 0; i <= 512; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
  g.strokeStyle = 'rgba(140,150,170,0.18)'; g.lineWidth = 1.5;
  for (let i = 2; i <= 512; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); }
  for (let i = 0; i < 512; i += 128) for (let j = 0; j < 512; j += 128) { g.fillStyle = '#6a7080'; g.beginPath(); g.arc(i + 6, j + 6, 3.5, 0, 7); g.fill(); }
  return cvTex(c, [5, 2.6]);
}
function hazardTex() {
  const [c, g] = canvas(512, 64);
  g.fillStyle = '#16140c'; g.fillRect(0, 0, 512, 64);
  g.fillStyle = '#c89a2a'; for (let i = -64; i < 576; i += 64) { g.beginPath(); g.moveTo(i, 64); g.lineTo(i + 32, 64); g.lineTo(i + 64, 0); g.lineTo(i + 32, 0); g.closePath(); g.fill(); }
  g.fillStyle = 'rgba(0,0,0,0.25)'; const r = mulberry32(9); for (let i = 0; i < 300; i++) g.fillRect(r() * 512, r() * 64, 3, 2);
  return cvTex(c, [6, 1]);
}
function metalTex(base = '#3a404c') {
  const [c, g] = canvas(256, 256), r = mulberry32(13);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(${r() < 0.6 ? '20,14,10' : '200,210,230'},${r() * 0.08})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 30, 1); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(110,60,30,${r() * 0.18})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 3 + r() * 10, 2 + r() * 6, 0, 0, 7); g.fill(); }
  return cvTex(c, [1, 4]);
}
function ridgeTex(seed, rough, peaks) {
  const [c, g] = canvas(2048, 512), r = mulberry32(seed);
  // relieve suave: suma de octavas de ruido de valor interpolado + algunos picos redondeados
  const oct = [[6, 0.5], [13, 0.25], [29, 0.12], [61, 0.06]].map(([n, a]) => ({ n, a: a * rough * 2.2, v: Array.from({ length: n + 2 }, () => r()) }));
  const val = (x) => oct.reduce((s, o) => { const f = x * o.n, i = Math.floor(f), u = f - i, e = u * u * (3 - 2 * u); return s + o.a * lerp(o.v[i], o.v[i + 1], e); }, 0);
  const pk = Array.from({ length: peaks }, () => [r(), 0.15 + 0.35 * r(), 0.05 + 0.07 * r()]);
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 512);
  for (let i = 0; i <= 512; i++) { const x = i / 512; let y = 0.22 + val(x) * 0.6; for (const [px, ph, pw] of pk) { const d = Math.abs(x - px) / pw; if (d < 1) y += ph * (1 - d * d) * (1 - d * 0.3); } g.lineTo(x * 2048, 512 - clamp(y, 0.05, 0.98) * 480); }
  g.lineTo(2048, 512); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TEX = { grate: gratingTex(), hazard: hazardTex(), metal: metalTex(), metal2: metalTex('#2e333d') };

// ------------------------------------------------------------------ cielo (gradiente redibujado por cuadro) y sol
function skyCanvas() { const [c, g] = canvas(64, 512); const t = cvTex(c); return { c, g, t }; }
const SKY = skyCanvas();
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.MeshBasicMaterial({ map: SKY.t, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false }));
skyMesh.renderOrder = -10; scene.add(skyMesh);
const SUN = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dotTexture(0.12), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, color: col('#ffd8a0') }));
SUN.renderOrder = -5; scene.add(SUN);

// montañas lejanas en capas
const MOUNT = [[-60, 90, 11, 0.38, 7], [-95, 140, 23, 0.32, 5], [-150, 230, 37, 0.3, 4]].map(([z, w, seed, rough, pk], i) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.25), new THREE.MeshBasicMaterial({ map: ridgeTex(seed, rough, pk), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  m.position.set(10 - i * 8, -6 + w * 0.25 / 2 - 2 - i * 4, z); m.renderOrder = -4 + i * 0; scene.add(m); return m;
});
// nubes blandas que se abren en el drop
const CLOUD_N = 26, CLS = seeds(CLOUD_N, 61);
const cloudTex = (() => { const [c, g] = canvas(256, 128); const r = mulberry32(3); for (let i = 0; i < 26; i++) { const x = 30 + r() * 196, y = 40 + r() * 50, rr = 18 + r() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); } return new THREE.CanvasTexture(c); })();
const CLOUDS = CLS.map((s, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.renderOrder = -3; scene.add(m); return m; });

// ------------------------------------------------------------------ plataforma inferior (donde caen) sobre el abismo
const ARENA = new THREE.Group(); scene.add(ARENA);
const steel = stdM('#4a505c', { map: TEX.metal, roughness: 0.45, metalness: 0.75 });
const steelDark = stdM('#2a2e36', { map: TEX.metal2, roughness: 0.5, metalness: 0.7 });
{
  const g = ARENA;
  const top = box(g, [steelDark, steelDark, stdM('#8a92a4', { map: TEX.grate, roughness: 0.6, metalness: 0.5 }), steelDark, steelDark, steelDark], FLOOR.x0, FLOOR.x1, -0.32, FLOOR.y, FLOOR.z0, FLOOR.z1);
  // bordes con franjas de peligro y remaches
  const hz = stdM('#ffffff', { map: TEX.hazard, roughness: 0.6, metalness: 0.2 });
  box(g, hz, FLOOR.x0, FLOOR.x1, -0.12, 0.012, FLOOR.z1 - 0.005, FLOOR.z1 + 0.01);
  box(g, stdM('#6a7080', { roughness: 0.4, metalness: 0.8 }), FLOOR.x0, FLOOR.x1, 0.0, 0.03, FLOOR.z1 - 0.14, FLOOR.z1 - 0.1);
  for (let x = FLOOR.x0 + 0.2; x < FLOOR.x1; x += 0.4) cyl(g, stdM('#9aa2b2', { roughness: 0.3, metalness: 0.9 }), x, -0.08, -0.05, FLOOR.z1 + 0.012, 0.014, 0.014, 8).rotation.x = Math.PI / 2;
  // vigas por debajo hacia el abismo
  for (const x of [-2.4, -1.2, 0, 1.2, 2.4]) { box(g, steelDark, x - 0.08, x + 0.08, -1.6, -0.32, -0.4, -0.24); rod(g, steelDark, V3(x, -0.32, FLOOR.z1 - 0.2), V3(x * 0.7, -9, -0.6), 0.06); }
  // barandilla trasera baja con postes
  for (let x = FLOOR.x0 + 0.15; x < FLOOR.x1; x += 0.55) cyl(g, steel, x, 0, 0.95, FLOOR.z0 + 0.08, 0.025);
  rod(g, steel, V3(FLOOR.x0 + 0.1, 0.95, FLOOR.z0 + 0.08), V3(FLOOR.x1 - 0.1, 0.95, FLOOR.z0 + 0.08), 0.03);
  rod(g, steel, V3(FLOOR.x0 + 0.1, 0.5, FLOOR.z0 + 0.08), V3(FLOOR.x1 - 0.1, 0.5, FLOOR.z0 + 0.08), 0.02);
  // cajas y bobinas de cable en el piso (atrezzo, lejos de donde caen)
  box(g, stdM('#3a3226', { roughness: 0.8 }), -2.6, -2.15, 0, 0.42, -1.15, -0.75);
  box(g, stdM('#2e2a22', { roughness: 0.8 }), -2.55, -2.25, 0.42, 0.66, -1.05, -0.8);
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 10, 24), stdM('#1c1e22', { roughness: 0.5 })); coil.rotation.x = Math.PI / 2; coil.position.set(2.25, 0.07, -0.9); g.add(coil);
  const coil2 = coil.clone(); coil2.position.y = 0.21; g.add(coil2);
}

// ------------------------------------------------------------------ torres de celosía, barra y focos
const TOWERS = [];
for (const tx of TOWER_X) {
  const g = new THREE.Group(); g.position.x = tx; ARENA.add(g); TOWERS.push(g);
  const h = TOWER_W / 2;
  for (const [cx, cz] of [[-h, -h], [h, -h], [-h, h], [h, h]]) box(g, steel, cx - 0.05, cx + 0.05, TOWER_BOT, TOWER_TOP, cz - 0.05, cz + 0.05);
  for (let y = TOWER_BOT + 0.6; y < TOWER_TOP; y += 0.7) {
    for (const [a, b] of [[[-h, -h], [h, -h]], [[-h, h], [h, h]], [[-h, -h], [-h, h]], [[h, -h], [h, h]]]) {
      rod(g, steelDark, V3(a[0], y, a[1]), V3(b[0], y, b[1]), 0.022, 6);
      rod(g, steelDark, V3(a[0], y, a[1]), V3(b[0], y + 0.7, b[1]), 0.014, 6);
    }
  }
  // remate superior y foco
  box(g, steel, -h - 0.12, h + 0.12, TOWER_TOP, TOWER_TOP + 0.14, -h - 0.12, h + 0.12);
  const head = new THREE.Group(); head.position.set(-Math.sign(tx) * 0.1, TOWER_TOP + 0.38, h); g.add(head);
  box(head, stdM('#15171c', { roughness: 0.4, metalness: 0.6 }), -0.2, 0.2, -0.16, 0.16, -0.22, 0.12);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), new THREE.MeshBasicMaterial({ color: col('#dfeaff'), toneMapped: false }));
  lens.position.z = 0.125; head.add(lens); g.updateMatrixWorld(true); head.lookAt(V3(tx * 0.25, BAR.y - 0.6, 0));
  g.userData = { lens, head };
  // escalera de mantenimiento
  for (let y = 0.2; y < TOWER_TOP; y += 0.32) rod(g, steelDark, V3(-h + 0.06, y, h + 0.12), V3(h - 0.06, y, h + 0.12), 0.012, 5);
  for (const x of [-h + 0.06, h - 0.06]) box(g, steelDark, x - 0.012, x + 0.012, 0, TOWER_TOP, h + 0.1, h + 0.14);
}
// barra pesada con remaches y collarines (se dibuja DESPUÉS del plano de los personajes: las manos quedan agarradas detrás)
const BARG = new THREE.Group(); ARENA.add(BARG);
const barM = stdM('#9aa4b8', { roughness: 0.28, metalness: 0.9, transparent: true });
const bar = new THREE.Mesh(new THREE.CylinderGeometry(BAR.r, BAR.r, BAR.x1 - BAR.x0 + 0.5, 28), barM);
bar.rotation.z = Math.PI / 2; bar.position.set(0, BAR.y, 0); BARG.add(bar);
const rivetM = stdM('#c8ccd6', { roughness: 0.25, metalness: 0.95, transparent: true });
for (let x = -2.25; x <= 2.26; x += 0.5) {
  if (XS.some((q) => Math.abs(q - x) < 0.22)) continue;                    // los collarines no caen donde se agarran
  const c = new THREE.Mesh(new THREE.CylinderGeometry(BAR.r + 0.012, BAR.r + 0.012, 0.05, 24), barM); c.rotation.z = Math.PI / 2; c.position.set(x, BAR.y, 0); BARG.add(c);
  for (let a = 0; a < 6; a++) { const rv = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), rivetM); rv.position.set(x, BAR.y + Math.cos(a) * (BAR.r + 0.012), Math.sin(a) * (BAR.r + 0.012)); BARG.add(rv); }
}
// placas de anclaje en las torres
for (const s of [-1, 1]) {
  const px = s * (2.78 - TOWER_W / 2 - 0.02);
  const pl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.4, 0.4), stdM('#5a606c', { roughness: 0.35, metalness: 0.85, transparent: true })); pl.position.set(px, BAR.y, 0); BARG.add(pl);
  for (const [dy, dz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) { const rv = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), rivetM); rv.position.set(px - s * 0.022, BAR.y + dy, dz); BARG.add(rv); }
}
BARG.traverse((m) => { if (m.isMesh) m.renderOrder = 10; });

// cables desde lo alto de las torres hacia el fondo
for (const s of [-1, 1]) for (const [ex, ey, ez] of [[s * 16, -8, -30], [s * 9, -14, -18], [s * 22, 2, -45]]) {
  const a = V3(s * 2.78, TOWER_TOP, 0), b = V3(ex, ey, ez), pts = [];
  for (let i = 0; i <= 20; i++) { const u = i / 20, p = a.clone().lerp(b, u); p.y -= Math.sin(Math.PI * u) * 1.6; pts.push(p); }
  const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.02, 5), steelDark); ARENA.add(tube);
}

// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#8aa0c8'), col('#0a0c12'), 0.7); scene.add(hemi);
const rimL = new THREE.DirectionalLight(col('#b8d4ff'), 1.6); rimL.position.set(-2, 6, -8); scene.add(rimL);
const keyL = new THREE.DirectionalLight(col('#c8d4f0'), 0.6); keyL.position.set(3, 5, 8); scene.add(keyL);
const sunL = new THREE.DirectionalLight(col('#ffb870'), 0); sunL.position.set(6, 3, -20); scene.add(sunL);
const SPOTS = TOWER_X.map((tx) => { const s = new THREE.SpotLight(col('#dfe8ff'), 40, 14, 0.42, 0.55, 1.4); s.position.set(tx - Math.sign(tx) * 0.1, TOWER_TOP + 0.38, 0.3); s.target.position.set(tx * 0.25, BAR.y - 0.6, 0); scene.add(s); scene.add(s.target); return s; });
// conos volumétricos de los focos
const coneMat = new THREE.ShaderMaterial({
  uniforms: { col: { value: new THREE.Color('#bcd2ff') }, a: { value: 0.16 } },
  vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform vec3 col; uniform float a; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float rim = pow(abs(dot(vN, vV)), 1.5); gl_FragColor = vec4(col, a * vY * vY * rim); }',
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
const CONES = SPOTS.map((s) => { const L = s.position.distanceTo(s.target.position) + 1.5; const g = new THREE.ConeGeometry(L * Math.tan(0.4), L, 32, 1, true); g.translate(0, -L / 2, 0); const m = new THREE.Mesh(g, coneMat); m.position.copy(s.position); m.quaternion.setFromUnitVectors(V3(0, -1, 0), s.target.position.clone().sub(s.position).normalize()); m.renderOrder = 8; scene.add(m); return m; });

// ------------------------------------------------------------------ partículas
const RAIN_N = 1400;
const RAIN = (() => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAIN_N * 6), 3)); const m = new THREE.LineBasicMaterial({ color: col('#b4c8ee'), transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, fog: false }); const l = new THREE.LineSegments(geo, m); l.frustumCulled = false; l.renderOrder = 7; scene.add(l); return l; })();
const RAS = seeds(RAIN_N, 31);
const MIST_N = 90, mistPts = softPoints(MIST_N, SOFT, -2, THREE.NormalBlending), MIS = seeds(MIST_N, 71);
const GOLD_N = 260, goldPts = softPoints(GOLD_N, DOT, 8, THREE.AdditiveBlending), GOS = seeds(GOLD_N, 47);
const DUST_N = 60, dustPts = softPoints(DUST_N, SOFT, 8, THREE.NormalBlending), DUS = seeds(DUST_N, 43);

// planos de los 4 personajes (canvas 2D de tinta sobre billboard)
const PL = XS.map(() => actorPlane(9, 1536, 3.4));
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
const SAFE = { left: 90, right: 150, top: 190, bottom: 280 };          // márgenes T2 (regla 1)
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
function project(v) { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; }
const S = (v) => project(v);
const MPU = 1.8 / RIG_H;
const G = 9.8;

// ------------------------------------------------------------------ guion
let EV = null, SH = null, KICKS = [], CLOCK = [];
const T = { DROP: 8.0, END: 22, FREE: 16.5 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.14) : 0);
const mix = mixP;
function clockAt(t) {
  if (t >= CLOCK[CLOCK.length - 1][0]) return CLOCK[CLOCK.length - 1][1];
  for (let i = 1; i < CLOCK.length; i++) if (t < CLOCK[i][0]) { const [a, x] = CLOCK[i - 1], [b, y] = CLOCK[i]; return lerp(x, y, (t - a) / (b - a)); }
  return 0;
}
const fmtClock = (s) => { s = Math.floor(s + 1e-6); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

// ------------------------------------------------------------------ poses (y hacia abajo; 0 = hacia abajo, 180 = hacia arriba)
const PS = {
  hang: { lean: 0, head: 4, ua_l: 160, fa_l: 0, ua_r: 160, fa_r: 0, th_l: -8, sh_l: -8, th_r: 9, sh_r: -14 },
  tuck: { lean: 6, head: -4, ua_l: 160, fa_l: 0, ua_r: 160, fa_r: 0, th_l: 70, sh_l: -100, th_r: 60, sh_r: -92 },
  crouch: { lean: 26, head: 8, ua_l: 60, fa_l: 40, ua_r: 50, fa_r: 50, th_l: 36, sh_l: -66, th_r: 28, sh_r: -58 },
  stand: { lean: 2, head: -4, ua_l: 10, fa_l: 14, ua_r: -8, fa_r: 18, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  lookUp: { lean: -4, head: -34, ua_l: 8, fa_l: 10, ua_r: -6, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  floorSit: { lean: 14, head: 26, ua_l: 30, fa_l: 80, ua_r: 36, fa_r: 76, th_l: 112, sh_l: -66, th_r: 104, sh_r: -58 },
  hug: { lean: 30, head: 20, ua_l: 60, fa_l: 70, ua_r: 66, fa_r: 64, th_l: 140, sh_l: -110, th_r: 134, sh_r: -104 },
  handsKnees: { lean: 44, head: 10, ua_l: 34, fa_l: 4, ua_r: 30, fa_r: 8, th_l: 52, sh_l: -84, th_r: 44, sh_r: -78 },
  mantle: { lean: 28, head: -6, ua_l: 4, fa_l: 0, ua_r: 0, fa_r: 0, th_l: 20, sh_l: -40, th_r: 6, sh_r: -20 },
  squat: { lean: 34, head: -8, ua_l: 20, fa_l: 10, ua_r: 14, fa_r: 12, th_l: 104, sh_l: -122, th_r: 96, sh_r: -114 },
  top: { lean: -1, head: -10, ua_l: 14, fa_l: 18, ua_r: -10, fa_r: 22, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
};
function breathe(p, t, amt = 1, ph = 0) {
  const b = Math.sin(t * 2 * Math.PI / 3.4 + ph), q = { ...p };
  q.lean += 1.2 * b * amt; q.head += 1.8 * Math.sin(t * 1.3 + ph) * amt;
  q.ua_l += 2.5 * b * amt; q.ua_r -= 2.5 * b * amt; q.fa_l += 3 * Math.sin(t * 1.9 + ph) * amt; q.fa_r += 3 * Math.sin(t * 1.7 + ph + 1) * amt;
  return q;
}
// profundidad de los pies bajo la cadera (m): para apoyar EXACTAMENTE en el piso o en la barra
function footDepth(p) { const J = joints(p, 1); return Math.max(J.ft_l[1], J.ft_r[1]) * MPU; }
const GRIP_DX = 0.19;                                                // agarre al ancho de hombros: brazos en V (vista frontal)
const HANG_Y = BAR.y - 0.9 * SEG.torso * MPU - Math.sqrt(((SEG.uarm + SEG.farm) * 0.965 * MPU) ** 2 - GRIP_DX ** 2);   // cadera colgando con brazos casi rectos
const LAND_POSE = PS.crouch;
const LAND_DY = HANG_Y - footDepth(LAND_POSE);
const FALL_T = Math.sqrt(2 * LAND_DY / G);

// ------------------------------------------------------------------ actores
const NAMES = ['EXCUSAS', 'ÁNIMO', 'ORGULLO', 'CONSTANCIA'];
const ZG = [0.0, 0.0, 0.0, 0.0];
const grip = (x, fs, side) => V3(x + (side === 'l' ? -GRIP_DX : GRIP_DX), BAR.y, 0);
function hangIK(r, x, fs, amtL = 1, amtR = 1) {
  r.ik.push({ side: 'l', target: grip(x, fs, 'l'), amt: amtL }, { side: 'r', target: grip(x, fs, 'r'), amt: amtR });
  r.grips = [amtL > 0.5 ? grip(x, fs, 'l') : null, amtR > 0.5 ? grip(x, fs, 'r') : null];
}
// caída libre desde la barra hasta que los pies tocan el piso; devuelve null si aún no suelta
function fallState(t, tr) {
  if (t < tr) return null;
  const d = t - tr;
  if (d < FALL_T) return { air: true, y: HANG_Y - 0.5 * G * d * d, u: d / FALL_T };
  return { air: false, since: d - FALL_T };
}
function grounded(r, x, p) { r.pose = p; r.hip = V3(x, FLOOR.y + footDepth(p), ZG[0]); r.shadow = 1; }
function actorAt(i, t) {
  const fs = 1, r = { ik: [], fs, grips: [null, null], i };
  let x = XS[i];
  const rel = i < 3 ? EV.release[i] : 99;
  const F = fallState(t, rel);
  // --------------------------------------------------------- colgando (antes de soltar)
  if (!F && i < 3) {
    let p = breathe(PS.hang, t, 0.6, i * 1.7), dy = 0.012 * Math.sin(t * 1.7 + i), dxh = 0;
    let aL = 1, aR = 1;
    if (i === 0) {                                                   // EXCUSAS: suelta una mano y se mira la palma
      const u = smooth(prog(t, EV.onehand, EV.onehand + 0.2));
      aR = 1 - u; p.ua_r = lerp(p.ua_r, 40, u); p.fa_r = lerp(p.fa_r, 120, u); p.head = lerp(p.head, 26, u);
      p.lean += 4 * u; dy -= 0.06 * u; dxh = -0.12 * u;
    }
    if (i === 1) {                                                   // ÁNIMO: la ráfaga fría lo hace temblar
      const sh = smooth(prog(t, EV.gust, EV.gust + 0.3));
      dy += 0.012 * sh * Math.sin(t * 41); p.th_l += 10 * sh * Math.sin(t * 9); p.th_r -= 10 * sh * Math.sin(t * 9 + 1);
      p.head += 10 * sh; r.brow = sh;
      if (t > rel - 0.2) aR = 1 - smooth(prog(t, rel - 0.2, rel - 0.05));
    }
    if (i === 2) {                                                   // ORGULLO: tirones violentos y desordenados
      for (const j of EV.jerks) { const d = t - j; if (d > 0 && d < 0.4) { const k = Math.sin(Math.PI * d / 0.4); dy += 0.18 * k; p.th_l += 40 * k; p.sh_l -= 50 * k; p.th_r += 20 * k; p.lean -= 6 * k; } }
      const tired = smooth(prog(t, 6.6, 7.1));
      dy += 0.01 * tired * Math.sin(t * 47); p.head += 10 * tired; r.teeth = t > 4.6 ? 1 : 0;
      r.fingersOpen = smooth(prog(t, 7.0, 7.2));
    }
    r.hip = V3(x + dxh, HANG_Y + dy, ZG[i]);
    hangIK(r, x, fs, aL, aR);
    if (r.fingersOpen) r.grips = r.grips.map((g) => (g ? g : null));
    r.pose = p; r.state = 'hang'; return r;
  }
  if (i < 3) {
    if (i === 0) x -= 0.12;
    // --------------------------------------------------------- en el aire
    if (F.air) {
      const p = mix(PS.hang, { ...PS.hang, th_l: 20, sh_l: -30, th_r: 14, sh_r: -24, ua_l: 160, ua_r: 150 }, F.u);
      r.pose = p; r.hip = V3(x, F.y, ZG[i]); r.state = 'air'; r.shadow = 1 - 0.6 * (1 - F.u); return r;
    }
    // --------------------------------------------------------- en el piso de abajo
    const s = F.since, rec = smooth(prog(s, 0.12, 0.5));
    const land = mix(PS.crouch, PS.stand, rec * 0.6);
    let p;
    if (i === 0) {                                                   // EXCUSAS: se sienta cómodo con el celular
      const sit = smooth(prog(s, 0.45, 0.85));
      p = mix(land, PS.floorSit, sit); r.phone = smooth(prog(s, 0.8, 1.0));
      const look = smooth(prog(t, 16.2, 17.0)); p.head = lerp(p.head, -22, look); p.lean = lerp(p.lean, 4, look);
      if (sit > 0.5) { r.pose = breathe(p, t, 0.6); r.hip = V3(x, FLOOR.y + lerp(footDepth(land), 0.07, sit), ZG[i]); r.shadow = 1; r.state = 'floor'; return r; }
    } else if (i === 1) {                                            // ÁNIMO: se sienta abrazando las rodillas, tiritando
      const sit = smooth(prog(s, 0.4, 0.8));
      p = mix(land, PS.hug, sit); r.brow = 1;
      p.lean += 1.5 * Math.sin(t * 37) * sit;
      const look = smooth(prog(t, 16.0, 16.8)); p.head = lerp(p.head, -26, look); p.lean = lerp(p.lean, 14, look);
      if (sit > 0.5) { r.pose = breathe(p, t, 0.6); r.hip = V3(x, FLOOR.y + lerp(footDepth(land), 0.07, sit), ZG[i]); r.shadow = 1; r.state = 'floor'; return r; }
    } else {                                                          // ORGULLO: aterriza duro, manos en las rodillas jadeando; luego se incorpora y mira arriba
      const hk = smooth(prog(s, 0.25, 0.6)) * (1 - smooth(prog(t, 15.6, 16.4)));
      p = mix(land, PS.handsKnees, hk);
      p.lean += 3 * Math.sin(t * 9) * hk;
      const up = smooth(prog(t, 15.6, 16.4)); p = mix(p, PS.lookUp, up); r.teeth = up < 0.5 ? 1 : 0;
    }
    r.state = 'floor'; grounded(r, x, breathe(p, t, 0.8, i));
    return r;
  }
  // --------------------------------------------------------- CONSTANCIA (kintsugi)
  r.calm = 1;
  if (t < EV.pull) {
    const p = breathe(PS.hang, t, 1.0, 0.4);
    r.hip = V3(x, HANG_Y + 0.01 * Math.sin(t * 2 * Math.PI / 3.4), ZG[3]);
    hangIK(r, x, fs); r.pose = p; r.state = 'hang'; return r;
  }
  const hand = (dx, dy) => [V3(x - 0.17 + dx, BAR.y + dy, 0), V3(x + 0.17 + dx, BAR.y + dy, 0)];
  if (t < EV.mantle) {                                               // dominada potente: el pecho sube hasta la barra
    const u = easeInOut(prog(t, EV.pull, EV.mantle - 0.05));
    const p = mix(PS.hang, PS.tuck, smooth(prog(t, EV.pull, EV.pull + 0.4)));
    p.head = lerp(6, -14, u);
    r.hip = V3(x - 0.04 * u, HANG_Y + 0.7 * u, ZG[3]);
    hangIK(r, x, fs); r.pose = p; r.state = 'pull'; r.front = 1; return r;
  }
  if (t < EV.onbar - 0.25) {                                         // muscle-up: pasa el pecho por encima y empuja con brazos rectos
    const u = easeInOut(prog(t, EV.mantle, EV.onbar - 0.25));
    const p = mix(PS.tuck, PS.mantle, u);
    const hipY = lerp(HANG_Y + 0.7, BAR.y + 0.03, u);
    r.hip = V3(x - 0.04 - 0.04 * u, hipY, ZG[3]);
    const [hl, hr] = hand(0.02 * u, lerp(0, BAR.r, u));
    r.ik.push({ side: 'l', target: hl, amt: 1 }, { side: 'r', target: hr, amt: 1 });
    r.grips = u < 0.35 ? [grip(x, fs, 'l'), grip(x, fs, 'r')] : [null, null];
    r.pose = p; r.state = 'mantle'; r.front = 1; return r;
  }
  if (t < EV.stand) {                                                // sube los pies a la barra (cuclillas) y se pone de pie
    const u1 = easeInOut(prog(t, EV.onbar - 0.25, EV.onbar)), u2 = easeInOut(prog(t, EV.onbar + 0.1, EV.stand));
    let p = mix(mix(PS.mantle, PS.squat, u1), PS.top, u2);
    const dSquat = footDepth(p);
    const hipStand = BAR.y + BAR.r + 0.022 + dSquat;
    const hipY = lerp(BAR.y + 0.03, hipStand, u1);
    r.hip = V3(x - 0.08 + 0.1 * u1, u1 < 1 ? hipY : hipStand, ZG[3]);
    if (u2 < 0.6) { const [hl, hr] = hand(0.06, BAR.r); const a = 1 - smooth(prog(u2, 0.1, 0.6)); r.ik.push({ side: 'l', target: hl, amt: a }, { side: 'r', target: hr, amt: a }); }
    r.pose = p; r.state = 'climb'; r.front = 1; r.onBar = u1 > 0.98; return r;
  }
  // de pie encima de la barra: postura relajada, respiración viva, mira al amanecer
  let p = breathe(PS.top, t, 1.3, 0.4);
  p.head -= 4 * beatPulse(t);
  const swayX = 0.006 * Math.sin(t * 1.3);
  if (t > 12.0) { const ra = smooth(prog(t, 12.0, 12.5)) * (1 - smooth(prog(t, 14.6, 15.3))); p.ua_r = lerp(p.ua_r, 150, ra); p.fa_r = lerp(p.fa_r, 20, ra); }   // puño al sol
  r.hip = V3(x + 0.02 + swayX, BAR.y + BAR.r + 0.022 + footDepth(p), ZG[3]);
  r.pose = p; r.state = 'top'; r.front = 1; r.onBar = true; return r;
}

// ------------------------------------------------------------------ plano del personaje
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
  const k = J.k0, y = Math.max(J.ft_l[1], J.ft_r[1]) + 3 * k, x = (J.ft_l[0] + J.ft_r[0]) / 2, rx = 44 * k + Math.abs(J.ft_l[0] - J.ft_r[0]) / 2;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(1, 0.18);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
}
function drawActor(pl, act, fr, seed, style) {
  const c0 = act.hip.clone().add(V3(0, 0.2, 0)), dir = camera.position.clone().sub(c0).normalize();
  placePlane(pl, c0.add(dir.multiplyScalar(0.35)));
  pl.m.renderOrder = act.front ? 11 : 9;
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  const ik = (act.ik || []).filter((q) => q.amt > 0.001).map((q) => ({ side: q.side, amt: q.amt, target: toPl(pl, q.target) }));
  const hip = toPl(pl, act.hip);
  // escala: unidades del rig -> píxeles del plano, a la profundidad real del personaje
  const p2 = toPl(pl, act.hip.clone().add(V3(0, 1, 0)));
  const kk = Math.abs(p2[1] - hip[1]) * MPU;
  const pre = (J) => { if (act.shadow) contactShadow(J, act.shadow); };
  ctx.save();
  const J = drawStick(hip, kk, act.pose, { seed: seed + fr * 7, facing: act.fs, ik, anchorHip: true, cracks: act.g || 0, dark: act.dark || 0, pre, ...style });
  ctx.restore();
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  J.world = (q) => plWorld(pl, q, act.hip.z);
  J.pl = pl;
  return J;
}
const face = (o) => (J, k, f) => {
  const hr = SEG.head * k, hx = J.head[0], hy = J.head[1], ink = o.ink || '#120904';
  ctx.save(); ctx.lineCap = 'round';
  ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(hx + f * hr * 0.42, hy - hr * 0.12, hr * 0.085, hr * (o.closed ? 0.03 : o.wide ? 0.16 : 0.12), 0, 0, Math.PI * 2); ctx.fill();
  if (o.brow) { ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.08; ctx.beginPath(); ctx.moveTo(hx + f * hr * 0.22, hy - hr * 0.44 - o.brow * hr * 0.04); ctx.lineTo(hx + f * hr * 0.62, hy - hr * 0.3 + o.brow * hr * 0.06); ctx.stroke(); }
  ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.09;
  const mx = hx + f * hr * 0.5, my = hy + hr * 0.36;
  if (o.teeth) {                                                     // dientes apretados
    const w = hr * 0.26, h = hr * 0.14;
    ctx.fillStyle = '#f4ecdc'; ctx.fillRect(mx - w / 2, my - h / 2, w, h); ctx.lineWidth = hr * 0.06; ctx.strokeRect(mx - w / 2, my - h / 2, w, h);
    ctx.beginPath(); for (let i = 1; i < 4; i++) { ctx.moveTo(mx - w / 2 + w * i / 4, my - h / 2); ctx.lineTo(mx - w / 2 + w * i / 4, my + h / 2); } ctx.moveTo(mx - w / 2, my); ctx.lineTo(mx + w / 2, my); ctx.stroke();
  } else if (o.open) { ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(mx, my, hr * 0.08, hr * 0.12 * o.open, 0, 0, Math.PI * 2); ctx.fill(); }
  else { const sm = o.smile ?? 0, w = hr * 0.22, bend = hr * 0.16 * sm; ctx.beginPath(); ctx.moveTo(mx - f * w, my - bend * 0.2); ctx.quadraticCurveTo(mx, my + bend, mx + f * w, my - bend * 0.9); ctx.stroke(); }
  ctx.restore();
  if (o.phone > 0.01) {                                             // celular azul brillante entre las manos
    const px = (J.ha_l[0] + J.ha_r[0]) / 2, py = (J.ha_l[1] + J.ha_r[1]) / 2 - hr * 0.2, w = hr * 0.5, h = hr * 0.85;
    ctx.save(); ctx.globalAlpha = o.phone; ctx.translate(px, py); ctx.rotate(f * 0.35);
    ctx.shadowColor = 'rgba(90,170,255,0.95)'; ctx.shadowBlur = hr * 1.2; ctx.fillStyle = '#0b1220'; rrect(ctx, -w / 2, -h / 2, w, h, w * 0.18); ctx.fill();
    ctx.shadowBlur = hr * 0.6; ctx.fillStyle = '#8ad0ff'; rrect(ctx, -w / 2 + w * 0.1, -h / 2 + h * 0.08, w * 0.8, h * 0.84, w * 0.1); ctx.fill();
    ctx.restore();
  }
};

// ------------------------------------------------------------------ cielo, nubes, montañas, sol
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
const WARM = (t) => smooth(prog(t, T.DROP, 12.5));
function drawSky(t) {
  const w = WARM(t), g = SKY.g;
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, lerpC('#05080f', '#1c2440', w));
  gr.addColorStop(0.32, lerpC('#0e1626', '#4a3a58', w));
  gr.addColorStop(0.47, lerpC('#26324a', '#e08a50', w));
  gr.addColorStop(0.5, lerpC('#34405a', '#ffc884', w));
  gr.addColorStop(0.56, lerpC('#1e2636', '#8a5a48', w));
  gr.addColorStop(1, lerpC('#0a0e16', '#2a2028', w));
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  SKY.t.needsUpdate = true;
  // sol que sube detrás de las montañas
  const sd = V3(0.38, lerp(-0.06, 0.07, smooth(prog(t, T.DROP, 15))), -1).normalize().multiplyScalar(240);
  SUN.position.copy(sd); SUN.lookAt(V3(0, 0, 0)); const sz = 80 + 20 * w; SUN.scale.set(sz, sz, 1);
  SUN.material.opacity = w; SUN.visible = w > 0.01;
  MOUNT.forEach((m, i) => m.material.color.set(lerpC(['#141a26', '#1c2433', '#262f40'][i], ['#3a2228', '#6a3a34', '#a8644a'][i], w)));
  // nubes bajas de tormenta que se abren hacia los lados
  const open = smooth(prog(t, T.DROP, 12));
  CLOUDS.forEach((m, i) => {
    const s = CLS[i], side = s.a < 0.5 ? -1 : 1;
    const x = (s.a - 0.5) * 140 + side * 60 * open + t * 0.6 * (s.c - 0.5), y = 8 + s.b * 30 + 6 * open * s.d, z = -70 - s.c * 70;
    m.position.set(x, y, z); m.lookAt(camera.position); const sc = 30 + 30 * s.d; m.scale.set(sc, sc, 1);
    m.material.color.set(lerpC('#3a4660', '#ffb27a', w * (0.4 + 0.6 * s.e))); m.material.opacity = lerp(0.85, 0.5, open);
  });
  return w;
}

// ------------------------------------------------------------------ cámara
const camKeys = [
  [0.0, { tx: 0.05, ty: 2.05, d: 6.3, yaw: 0.3, el: 0.03, fov: 50 }],
  [4.6, { tx: 0.15, ty: 2.1, d: 6.0, yaw: 0.28, el: 0.03, fov: 50 }],
  [5.6, { tx: 0.42, ty: 2.25, d: 5.2, yaw: 0.34, el: 0.03, fov: 50 }],
  [7.95, { tx: 0.5, ty: 2.3, d: 4.9, yaw: 0.36, el: 0.03, fov: 50 }],
  [8.4, { tx: 0.95, ty: 3.1, d: 4.6, yaw: 0.4, el: -0.02, fov: 50 }],
  [9.8, { tx: 0.95, ty: 3.5, d: 4.6, yaw: 0.38, el: -0.02, fov: 50 }],
  [11.4, { tx: 0.9, ty: 3.78, d: 4.7, yaw: 0.34, el: -0.03, fov: 50 }],
  [16.5, { tx: 0.8, ty: 3.72, d: 5.3, yaw: 0.22, el: -0.03, fov: 50 }],
  [22.0, { tx: 0.4, ty: 3.5, d: 11.0, yaw: 0.16, el: 0.04, fov: 50 }],
];
function camAt(t) {
  let i = 0; while (i < camKeys.length - 2 && t >= camKeys[i + 1][0]) i++;
  const [ta, A] = camKeys[i], [tb, B] = camKeys[i + 1];
  const u = i === camKeys.length - 2 ? easeInOut(prog(t, ta, tb)) : smooth(prog(t, ta, tb));
  const o = {}; for (const k in A) o[k] = lerp(A[k], B[k], u);
  return o;
}
function applyCam(t, kp) {
  const c = camAt(t);
  const tgt = V3(c.tx + 0.03 * Math.sin(t * 0.7), c.ty + 0.02 * Math.sin(t * 0.9), 0);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), c.d * Math.cos(c.yaw) * Math.cos(c.el));
  const sh = 0.06 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.2) : 0) + 0.015 * pulseFrom(EV.land, t, 0.12);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  camera.fov = c.fov * (1 - 0.012 * kp); camera.updateProjectionMatrix(); camera.lookAt(tgt); camera.updateMatrixWorld();
  const sc = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  for (const p of [mistPts, goldPts, dustPts]) p.material.uniforms.scale.value = sc;
  skyMesh.position.copy(camera.position);
}

// ------------------------------------------------------------------ luces
function setLights(t, kp) {
  const w = WARM(t);
  hemi.intensity = lerp(0.75, 0.9, w); hemi.color.set(lerpC('#8aa0c8', '#ffcf9a', w)); hemi.groundColor.set(lerpC('#0a0c14', '#3a2418', w));
  rimL.intensity = lerp(1.7, 0.5, w); keyL.intensity = lerp(0.6, 0.45, w); keyL.color.set(lerpC('#c8d4f0', '#ffe0c0', w));
  sunL.intensity = 3.2 * w + 0.8 * kp * w; sunL.position.set(6, 3, -20);
  const fl = 0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 7);
  SPOTS.forEach((s) => { s.intensity = lerp(42, 14, w) * fl; s.color.set(lerpC('#dfe8ff', '#ffe6c8', w)); });
  coneMat.uniforms.a.value = lerp(0.16, 0.05, w) * fl; coneMat.uniforms.col.value.set(lerpC('#bcd2ff', '#ffd8a8', w));
  TOWERS.forEach((g) => g.userData.lens.material.color.set(lerpC('#e8f0ff', '#fff0d8', w)));
  scene.fog.color.set(lerpC('#1a2232', '#5a3a32', w)); scene.fog.density = lerp(0.024, 0.016, w);
  renderer.toneMappingExposure = 1.0 + 0.1 * w;
}

// ------------------------------------------------------------------ partículas
function rainAt(t) {
  const amt = clamp(1 - smooth(prog(t, T.DROP, 9.5))) * (1 + 0.9 * smooth(prog(t, EV.gust, EV.gust + 0.3)) * (1 - smooth(prog(t, EV.gust + 1.2, EV.gust + 2.2))));
  const P = RAIN.geometry.attributes.position.array, cp = camera.position, wind = 0.12 + 0.35 * smooth(prog(t, EV.gust, EV.gust + 0.3)) * (1 - smooth(prog(t, EV.gust + 1.2, EV.gust + 2.2)));
  RAIN.material.opacity = 0.3 * Math.min(1.6, amt); RAIN.visible = amt > 0.01;
  for (let i = 0; i < RAIN_N; i++) {
    const s = RAS[i], fall = 12 + 5 * s.d, span = 11, y = cp.y + 5 - ((t * fall + s.c * span) % span);
    const x = cp.x - 6 + s.a * 12 - y * wind, z = cp.z - 1.5 - s.b * 10, L = 0.3 + 0.25 * s.e;
    const on = s.e < Math.min(1, amt) ? 1 : 0;
    P[i * 6] = x; P[i * 6 + 1] = y; P[i * 6 + 2] = z; P[i * 6 + 3] = x + L * wind * on; P[i * 6 + 4] = y + L * on; P[i * 6 + 5] = z;
  }
  RAIN.geometry.attributes.position.needsUpdate = true;
}
function mistAt(t, w) {
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i], x = -9 + s.a * 18 + 0.25 * t * (s.d - 0.3), y = -5 + s.b * 4.5, z = -6 + s.c * 6;
    mistPts.set(i, x, y, z, w > 0.5 ? [1, 0.82, 0.66] : [0.62, 0.7, 0.86], 0.22 * (0.5 + 0.5 * s.e), 2.5 + 2.5 * s.e);
  }
  mistPts.done();
}
function goldAt(t, w, top) {
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i];
    if (i < 110) {                                                  // estallido dorado del drop desde las manos
      const age = t - T.DROP; if (age < 0 || age > 2.4) { goldPts.set(i, 0, -80, 0, [0, 0, 0], 0, 0); continue; }
      const a = s.a * 6.28, sp = 0.6 + 1.6 * s.b;
      goldPts.set(i, XS[3] + Math.cos(a) * sp * age, BAR.y + Math.sin(a) * sp * age * 0.7 + 0.3 * age - 0.5 * age * age * 0.6, 0.2 * (s.c - 0.5), [1, 0.8, 0.42], 1.4 * (1 - age / 2.4), 0.03 + 0.03 * s.d);
    } else {                                                        // polvo dorado del amanecer alrededor de CONSTANCIA
      const a = t * 0.15 + s.a * 6.28;
      goldPts.set(i, top.x - 2 + s.b * 4 + 0.15 * Math.sin(a), top.y - 1.5 + s.c * 3.2 + 0.1 * Math.cos(a * 1.3), -1.5 + s.d * 3, [1, 0.78, 0.4], w * (0.35 + 0.45 * beatPulse(t)) * (0.4 + 0.6 * s.e), 0.015 + 0.02 * s.e);
    }
  }
  goldPts.done();
}
function dustAt(t) {                                                // polvo levantado al caer en el piso
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i], k = i % 3, age = t - EV.land[k];
    if (age < 0 || age > 1.4) { dustPts.set(i, 0, -80, 0, [0, 0, 0], 0, 0); continue; }
    const a = s.a * 6.28, r = (0.2 + 0.5 * s.b) * (1 - Math.exp(-age * 3));
    dustPts.set(i, XS[k] + Math.cos(a) * r, 0.03 + 0.15 * s.c * age, Math.sin(a) * r * 0.6, [0.62, 0.66, 0.74], 0.35 * (1 - age / 1.4), 0.12 + 0.12 * s.d);
  }
  dustPts.done();
}

// ------------------------------------------------------------------ 2D
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function halo(x, y, r, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${Math.min(1, a)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function vignette(a, rgb = '2,2,3') {
  const rg = ctx.createRadialGradient(W / 2, H * 0.55, W * 0.45, W / 2, H * 0.55, H * 0.72);
  rg.addColorStop(0, `rgba(${rgb},0)`); rg.addColorStop(1, `rgba(${rgb},${a})`);
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
}
function sunRays(x, y, a, t) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const r = mulberry32(77);
  for (let i = 0; i < 12; i++) {
    const th = Math.PI * 0.62 + i * 0.1 + (r() - 0.5) * 0.05, wd = 0.02 + r() * 0.03, op = (0.04 + r() * 0.05) * (0.8 + 0.2 * Math.sin(t * 0.8 + i)), Lr = 1800;
    const g = ctx.createRadialGradient(x, y, 0, x, y, Lr);
    g.addColorStop(0, `rgba(255,200,120,${op * a})`); g.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(th - wd) * Lr, y + Math.sin(th - wd) * Lr); ctx.lineTo(x + Math.cos(th + wd) * Lr, y + Math.sin(th + wd) * Lr); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
// dedos que rodean la barra por encima (la mano queda detrás de la barra: agarre real)
function fingers(gw, open, col0, ink) {
  const c = S(gw), top = S(gw.clone().add(V3(0, BAR.r, 0))), bot = S(gw.clone().add(V3(0, -BAR.r, 0)));
  const rr = Math.max(4, Math.abs(bot[1] - top[1]) / 2 + 1.5);
  ctx.save(); ctx.lineCap = 'round';
  const a0 = Math.PI * (1.05 + 0.5 * open), a1 = Math.PI * (1.95 - 0.1 * open);
  const draw = (w, colr) => { ctx.strokeStyle = colr; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(c[0], c[1], rr + 1, a0, a1); ctx.stroke(); };
  ctx.globalAlpha = 1 - 0.7 * open;
  draw(rr * 0.9 + 5, ink); draw(rr * 0.9, col0);
  ctx.restore();
}
const LABEL_BOXES = [];
function label(txt, x, y, a, rgb, size = 30, pop = 0) {
  if (a <= 0.01) return null;
  ctx.save(); ctx.font = `800 ${size}px ${FONT}`; ctx.letterSpacing = '2px';
  const tw = ctx.measureText(txt).width, pw = tw + 36, ph = size + 22, s = 1 + 0.15 * pop;
  const cx = clamp(x, SAFE.left + pw / 2, W - SAFE.right - pw / 2), cy = clamp(y, SAFE.top + ph / 2, H - SAFE.bottom - ph / 2);
  const box = { txt, x0: cx - pw / 2, x1: cx + pw / 2, y0: cy - ph / 2, y1: cy + ph / 2 };
  ctx.globalAlpha = a; ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(6,6,10,0.82)'; rrect(ctx, -pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
  ctx.strokeStyle = `rgba(${rgb},0.9)`; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = `rgba(${rgb},0.8)`; ctx.shadowBlur = 12;
  ctx.fillStyle = `rgb(${rgb})`; ctx.fillText(txt, 0, 2);
  ctx.restore();
  LABEL_BOXES.push(box); return box;
}
function measureLabel(txt, size) { ctx.save(); ctx.font = `800 ${size}px ${FONT}`; ctx.letterSpacing = '2px'; const w = ctx.measureText(txt).width + 36; ctx.restore(); return w; }
// coloca las 4 etiquetas sin que se monten: escalonado vertical y separación horizontal mínima
function placeLabels(want, size) {
  const ws = want.map((q) => measureLabel(q.txt, size));
  const xs = want.map((q, i) => clamp(q.x, SAFE.left + ws[i] / 2, W - SAFE.right - ws[i] / 2));
  for (let it = 0; it < 30; it++) for (let i = 0; i < xs.length - 1; i++) {
    const j = i + 1, ph = size + 22, gap = 10;
    if (Math.abs(want[i].y - want[j].y) > ph + 6) continue;
    const need = (ws[i] + ws[j]) / 2 + gap - (xs[j] - xs[i]);
    if (need > 0) { xs[i] -= need / 2; xs[j] += need / 2; xs[i] = clamp(xs[i], SAFE.left + ws[i] / 2, W - SAFE.right - ws[i] / 2); xs[j] = clamp(xs[j], SAFE.left + ws[j] / 2, W - SAFE.right - ws[j] / 2); }
  }
  return xs;
}
function clockHud(t, kp) {
  const s = clockAt(t), done = t >= T.FREE, pop = done ? Math.exp(-(t - T.FREE) / 0.15) : 0, tick = (s % 1);
  const w = 360, h = 132, x = W / 2 - w / 2 + (TEXT_X - W / 2), y = SAFE.top + 6;
  LABEL_BOXES.push({ txt: 'HUD', x0: x, x1: x + w, y0: y, y1: y + h });
  ctx.save();
  ctx.fillStyle = 'rgba(5,6,10,0.85)'; rrect(ctx, x, y, w, h, 26); ctx.fill();
  const warm = WARM(t);
  ctx.strokeStyle = done ? 'rgba(255,206,120,0.95)' : `rgba(${Math.round(lerp(150, 255, warm))},${Math.round(lerp(195, 206, warm))},${Math.round(lerp(255, 120, warm))},0.9)`; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 24px ${FONT}`; ctx.letterSpacing = '6px'; ctx.fillStyle = 'rgba(220,228,245,0.85)'; ctx.fillText('RESISTENCIA', x + w / 2 + 3, y + 30);
  ctx.translate(x + w / 2, y + 84); ctx.scale(1 + 0.2 * pop, 1 + 0.2 * pop);
  ctx.font = `900 66px ${FONT}`; ctx.letterSpacing = '4px';
  ctx.shadowColor = done ? 'rgba(255,190,90,0.95)' : 'rgba(160,200,255,0.6)'; ctx.shadowBlur = 14 + 26 * pop;
  ctx.fillStyle = done ? '#ffd27a' : '#f2f6ff'; ctx.fillText(fmtClock(s), 0, 0);
  ctx.restore();
  // barra de progreso del reto (03:00)
  const pg = clamp(s / 180);
  ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.14)'; rrect(ctx, x + 30, y + h + 12, w - 60, 8, 4); ctx.fill();
  ctx.fillStyle = done ? '#ffc860' : lerpC('#9cc4ff', '#ffc860', warm); rrect(ctx, x + 30, y + h + 12, (w - 60) * pg, 8, 4); ctx.fill(); ctx.restore();
  LABEL_BOXES[LABEL_BOXES.length - 1].y1 = y + h + 22;
}
const coldRim = { col: 'rgba(185,220,255,0.95)', dx: -1.6, dy: -1.6, wid: 1.9, blur: 5, a: 1 };
const goldRim = (a) => ({ col: 'rgba(255,208,130,0.95)', dx: 1.6, dy: -1.4, wid: 2.1, blur: 7, a });
const STY = [
  { color: '#d6deee', back: '#9ea8bc', ink: '#0b0e16', glow: 'rgba(120,170,255,0.35)', rgb: '150,195,255' },
  { color: '#d0dcf0', back: '#98a6be', ink: '#0b0e16', glow: 'rgba(120,170,255,0.35)', rgb: '150,205,255' },
  { color: '#c8ced8', back: '#8e96a6', ink: '#0d0f14', glow: 'rgba(140,160,200,0.35)', rgb: '176,190,214' },
  { color: '#f1e6d1', back: '#c2b49c', ink: '#120904', glow: 'rgba(255,180,90,0.3)', rgb: '255,206,120' },
];

// ------------------------------------------------------------------ render
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t), post = t >= T.DROP;
  LABEL_BOXES.length = 0;
  applyCam(t, kp);
  const w = drawSky(t);
  setLights(t, kp);
  rainAt(t); mistAt(t, w); dustAt(t);
  const A = [0, 1, 2, 3].map((i) => actorAt(i, tq));
  const J = A.map((a, i) => {
    const st = STY[i], gold = i === 3;
    a.g = gold ? (post ? 1.15 + 0.5 * kp : 0.42 + 0.18 * Math.sin(t * 2 * Math.PI / 3.4)) : 0;
    const rim = gold && post ? goldRim(1) : coldRim;
    return drawActor(PL[i], a, fr, 3 + i * 11, { color: st.color, back: st.back, ink: st.ink, glow: gold && post ? 'rgba(255,190,100,0.55)' : st.glow, rim, dark: gold ? 0 : 0,
      post: face({ ink: st.ink, smile: gold ? (post ? 0.9 : 0.35) : i === 0 ? 0.25 : -0.4, closed: gold && !post && Math.sin(t * 1.2) > 0.7, teeth: a.teeth, brow: a.brow || (i === 2 && a.state === 'hang' ? 1 : 0), wide: i === 1 && a.state === 'air', open: i === 2 && a.state === 'air' ? 0.8 : 0, phone: a.phone || 0 }) });
  });
  const top = A[3].hip.clone();
  goldAt(t, w, top);
  renderer.render(scene, camera);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  // agarres: dedos por encima de la barra
  A.forEach((a, i) => (a.grips || []).forEach((g) => { if (g) fingers(g, a.fingersOpen || 0, STY[i].color, STY[i].ink); }));
  // luz
  const sunS = S(SUN.position.clone().add(camera.position));
  if (post && sunS[2] < 1) { halo(sunS[0], sunS[1], 520, '255,190,110', 0.55 * w); sunRays(sunS[0], sunS[1], w, t); }
  TOWERS.forEach((g) => { const p = S(g.userData.lens.getWorldPosition(V3(0, 0, 0))); if (p[2] < 1) halo(p[0], p[1], 160, '200,220,255', lerp(0.55, 0.2, w)); });
  if (post) { const hs = S(top.clone().add(V3(0, 0.4, 0))); halo(hs[0], hs[1], 260 + 60 * kp, '255,196,110', 0.28 + 0.25 * kp); }
  // gradación
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = `rgb(${[lerp(200, 255, w), lerp(212, 228, w), lerp(240, 200, w)].map(Math.round).join(',')})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const fl = post ? Math.exp(-(t - T.DROP) / 0.14) : 0;
  if (fl > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,140,${0.42 * fl})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  vignette(lerp(0.62, 0.45, w));
  // HUD
  clockHud(t, kp);
  // etiquetas de los 4: bajo los pies mientras cuelgan, sobre la cabeza cuando están abajo
  const want = A.map((a, i) => {
    const Jj = J[i], head = S(Jj.world(Jj.head)), feet = S(Jj.world([(Jj.ft_l[0] + Jj.ft_r[0]) / 2, Math.max(Jj.ft_l[1], Jj.ft_r[1])]));
    const below = a.state === 'hang' || a.state === 'pull' || a.state === 'top' ? 1 : a.state === 'air' ? 1 - smooth(clamp((tq - (i < 3 ? EV.release[i] : 0)) / FALL_T)) : 0;
    const yAbove = head[1] - 92, yBelow = feet[1] + 58;
    return { txt: NAMES[i], x: head[0], y: lerp(yAbove, yBelow, below) + (i % 2 ? 0 : 0) };
  });
  // solo se etiqueta a quien está en cuadro; sin solaparse (ordenadas por x y empujadas; si no caben, se apilan)
  const vis = want.map((q, i) => { const Jj = J[i], hd = S(Jj.world(Jj.head)); return hd[1] > SAFE.top + 60 && hd[1] < H - SAFE.bottom - 20 && hd[0] > 20 && hd[0] < W - 20 && hd[2] < 1; });
  const items = want.map((q, i) => ({ ...q, i, w: measureLabel(q.txt, 28), a: vis[i] ? 1 : 0 })).filter((q) => q.a > 0).sort((a, b) => a.x - b.x);
  const PH = 28 + 22;
  for (let it = 0; it < 40; it++) {
    let moved = false;
    for (let m = 0; m < items.length; m++) for (let n = m + 1; n < items.length; n++) {
      const A_ = items[m], B_ = items[n];
      const ox = (A_.w + B_.w) / 2 + 10 - Math.abs(B_.x - A_.x), oy = PH + 6 - Math.abs(B_.y - A_.y);
      if (ox > 0 && oy > 0) {
        const room = (W - SAFE.right - B_.w / 2) - B_.x + (A_.x - (SAFE.left + A_.w / 2));
        if (room >= ox) { A_.x -= ox / 2; B_.x += ox / 2; }
        else B_.y += (B_.y >= A_.y ? 1 : -1) * oy;
        moved = true;
      }
      for (const q of [A_, B_]) q.x = clamp(q.x, SAFE.left + q.w / 2, W - SAFE.right - q.w / 2);
    }
    if (!moved) break;
  }
  items.forEach((q) => { const i = q.i, gold = i === 3 && post; label(NAMES[i], q.x, q.y, 1, gold ? '255,210,130' : STY[i].rgb, 28, gold ? Math.exp(-Math.max(0, t - T.DROP) / 0.15) : 0); });
  // textos (degradado oscuro detrás)
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.2, `rgba(4,4,6,${0.78 * a})`); g.addColorStop(0.8, `rgba(4,4,6,${0.78 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const TY = SAFE.top + 185;
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 4.25, 4.5)));
  band(TY - 20, TY + 90, aIntro);
  caption('AL PRINCIPIO TODOS SE SUBEN.', TY + 52, aIntro, '#e6eefb', 52);
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.14)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.14));
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  band(TY - 20, TY + (a2 > 0 ? 300 : 160), Math.max(a1, a2));
  caption('CUANDO TODOS SE SUELTAN,', TY + 50, a1, '#e8eefa', 50, pop(SH.txt1));
  caption('EMPIEZA LO REAL.', TY + 114, a1, '#fff1d6', 56, pop(SH.txt1));
  caption('NO GANA EL MÁS FUERTE.', TY + 196, a2, '#e8eefa', 50, pop(SH.txt2));
  caption('GANA EL QUE NO SE BAJA.', TY + 262, a2, '#ffcf73', 58, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__labels = LABEL_BOXES.slice();
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; CLOCK = TL.clock; T.END = TL.duration; T.DROP = SH.drop; T.FREE = EV.free;
  KICKS = SH.kicks.map((k) => k.t);
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  return { SH: { drop: SH.drop, fall: +FALL_T.toFixed(3), hangY: +HANG_Y.toFixed(3) } };
};
window.__dbg = () => ({ FALL_T, HANG_Y });
window.__ready = true;
