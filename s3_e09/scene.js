// S3 E09 (ES) - "LA MOCHILA AJENA" (COMPLACER vs. LÍMITES + medidor de CARGA en vivo) - temporada 3, 100% original
// Puente antiguo de piedra sobre un cañón con agujas de roca, neblina azul en capas, faroles ámbar y montañas.
// El stickman kintsugi camina de perfil con su mochila pequeña (CARGA 10 KG); 3 siluetas azul frío lo alcanzan y le meten
// bloques (SUS PROBLEMAS 1.8 s, SU CULPA 3.5 s, SUS EXCUSAS 5.0 s): 45 -> 85 -> 120 KG, la espalda se curva hasta caer de rodilla.
// Suelta las correas (7.0 s) y en el DROP (7.25 s) lanza los 3 bloques al abismo: 120 -> 10 KG, amanecer ámbar y sigue ligero.
// Three.js (puente; 30 fps) + stickmen 2D de tinta (12 fps).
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

// ------------------------------------------------------------------ puente: medidas
const DECK = { x0: -42, x1: 18.2, y: 0, z0: -1.15, z1: 1.15, th: 0.62 };
const CURB = { z0: 0.97, z1: 1.15, h: 0.11 };                          // bordillo bajo del lado de cámara (sin barandilla: borde abierto)
const PARA = { z0: -1.15, z1: -0.93, base: 0.2, rail0: 0.84, rail1: 0.98 };   // barandilla de balaustres del lado lejano
const ZP = 0.28, ZG = -0.42;                                            // carril del protagonista / carril de las siluetas
const PIERS = [-36, -27, -18, -9, 0, 9];                               // pilas del puente (cada 9 m) hasta el fondo del cañón
const LANT_X = [-10, -5, 0, 5, 10, 15];

// ------------------------------------------------------------------ texturas de piedra
function ashlarTex(seed, base, rows, cols, w = 512, h = 512, rep = null, moss = 0.1) {
  const [c, g] = canvas(w, h), r = mulberry32(seed);
  g.fillStyle = '#1b1c20'; g.fillRect(0, 0, w, h);
  const rh = h / rows;
  for (let j = 0; j < rows; j++) {
    let x = -r() * (w / cols);
    while (x < w) {
      const bw = (w / cols) * (0.7 + r() * 0.6), cc = col(base).offsetHSL((r() - 0.5) * 0.03, (r() - 0.5) * 0.05, (r() - 0.5) * 0.12);
      g.fillStyle = '#' + cc.getHexString(); g.fillRect(x + 2, j * rh + 2, bw - 4, rh - 4);
      for (let k = 0; k < 18; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.07})`; g.fillRect(x + r() * bw, j * rh + r() * rh, 2 + r() * 16, 1 + r() * 4); }
      const lg = g.createLinearGradient(0, j * rh, 0, (j + 1) * rh); lg.addColorStop(0, 'rgba(255,255,255,0.08)'); lg.addColorStop(1, 'rgba(0,0,0,0.18)');
      g.fillStyle = lg; g.fillRect(x + 2, j * rh + 2, bw - 4, rh - 4);
      x += bw;
    }
  }
  for (let i = 0; i < 60 * moss * 10; i++) { g.fillStyle = `rgba(${40 + r() * 30},${60 + r() * 30},${50 + r() * 20},${0.1 + r() * 0.15})`; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 18, 2 + r() * 6, 0, 0, 7); g.fill(); }
  return cvTex(c, rep);
}
function paverTex() {
  const [c, g] = canvas(1024, 256), r = mulberry32(21);
  g.fillStyle = '#16171b'; g.fillRect(0, 0, 1024, 256);
  for (let j = 0; j < 4; j++) { let x = -r() * 80; while (x < 1024) { const bw = 70 + r() * 60, cc = col('#7a7c84').offsetHSL(0, 0, (r() - 0.5) * 0.14); g.fillStyle = '#' + cc.getHexString(); rrect(g, x + 3, j * 64 + 3, bw - 6, 58, 8); g.fill(); for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(x + r() * bw, j * 64 + r() * 60, 3 + r() * 14, 2); } x += bw; } }
  return cvTex(c, [1, 1]);
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const T_WALL = ashlarTex(5, '#5c5f68', 8, 5, 512, 512, null, 0.15);
const T_PIER = ashlarTex(7, '#565962', 10, 4, 512, 512, null, 0.2);
const T_PARA = ashlarTex(9, '#6a6d76', 3, 4, 512, 256, null, 0.08);
const T_DECK = paverTex();
const tiled = (tex, rx, ry) => { const t = tex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
const stoneM = (tex, rx, ry, c = '#9a9ca6') => stdM(c, { map: tiled(tex, rx, ry), roughness: 0.92, metalness: 0.02 });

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

// ------------------------------------------------------------------ niebla en capas (hojas blandas) y nubes
const mistTex = (() => {
  const [c, g] = canvas(512, 256), r = mulberry32(17);
  for (let i = 0; i < 90; i++) { const x = r() * 512, y = 70 + r() * 120, rr = 30 + r() * 70; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(255,255,255,${0.16 + r() * 0.16})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256); }
  const fade = g.createLinearGradient(0, 0, 0, 256); fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.25, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(0, 0, 512, 256);
  const fx = g.createLinearGradient(0, 0, 512, 0); fx.addColorStop(0, 'rgba(0,0,0,1)'); fx.addColorStop(0.12, 'rgba(0,0,0,0)'); fx.addColorStop(0.88, 'rgba(0,0,0,0)'); fx.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = fx; g.fillRect(0, 0, 512, 256);
  return new THREE.CanvasTexture(c);
})();
// [x, y, z, ancho, alto, deriva]: debajo del puente, entre las agujas de roca y al fondo
const MIST_SHEETS = [[2, -4.0, 3.0, 26, 7, 0.25], [-3, -6.0, 4.6, 24, 7, -0.2], [-6, -6.2, -3, 34, 10, -0.18], [10, -5.4, -9, 40, 11, 0.2], [-4, -4.4, -20, 60, 14, -0.12],
  [18, -2.8, -38, 80, 16, 0.1], [-20, -1.6, -60, 120, 22, -0.08], [10, -0.6, -95, 180, 30, 0.06], [-14, -9.5, 6.5, 22, 8, -0.3]].map(([x, y, z, w, h, d], i) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, depthWrite: false, toneMapped: false, fog: false, color: col('#9fb4d6'), opacity: 0.55 }));
  m.position.set(x, y, z); m.renderOrder = 2; scene.add(m); m.userData = { x, y, d, i }; return m;
});
const CLOUD_N = 22, CLS = seeds(CLOUD_N, 61);
const cloudTex = (() => { const [c, g] = canvas(256, 128); const r = mulberry32(3); for (let i = 0; i < 26; i++) { const x = 30 + r() * 196, y = 40 + r() * 50, rr = 18 + r() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); } return new THREE.CanvasTexture(c); })();
const CLOUDS = CLS.map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.renderOrder = -3; scene.add(m); return m; });

// ------------------------------------------------------------------ agujas de roca del cañón (capas de profundidad)
function spire(seed, x, z, h, r0) {
  const r = mulberry32(seed), geo = new THREE.CylinderGeometry(r0 * 0.55, r0, h, 14, 18, false);
  const P = geo.attributes.position, v = V3(0, 0, 0);
  const ph = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); const a = Math.atan2(v.z, v.x), u = (v.y + h / 2) / h;
    const k = 1 + 0.18 * Math.sin(a * 3 + ph[0] + u * 5) + 0.1 * Math.sin(a * 7 + ph[1] + u * 13) + 0.08 * Math.sin(u * 23 + ph[2]) - (u > 0.92 ? (u - 0.92) * 4 : 0);
    v.x *= k; v.z *= k; P.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, stdM('#3e4250', { map: tiled(T_PIER, 3, h / 6), roughness: 0.95, metalness: 0 }));
  m.position.set(x, -40 + h / 2, z); scene.add(m);
  // pinos oscuros en la cima
  const top = -40 + h;
  for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.5 + r() * 0.6, 2 + r() * 2.5, 6), stdM('#141a1c', { roughness: 1 })); t.position.set(x + (r() - 0.5) * r0 * 0.8, top + 0.8 + r(), z + (r() - 0.5) * r0 * 0.8); scene.add(t); }
  return m;
}
const SPIRES = [[1, -14, -16, 44, 3.2], [2, 12, -22, 48, 4], [3, 26, -34, 58, 5], [4, -30, -40, 52, 5.5], [5, 2, -55, 62, 6], [6, -52, -70, 70, 8], [7, 40, -75, 66, 7],
  [8, -12, -100, 80, 9], [9, 60, -110, 72, 9], [10, 22, -125, 86, 10], [11, -70, -125, 78, 10]].map((a) => spire(...a));

// ------------------------------------------------------------------ el puente
const BRIDGE = new THREE.Group(); scene.add(BRIDGE);
const M_WALL = stoneM(T_WALL, 1 / 4, 1 / 4), M_PIER = stoneM(T_PIER, 1 / 5, 1 / 6, '#8e909a'), M_PARA = stoneM(T_PARA, 1, 1, '#a8aab2');
{
  const L = DECK.x1 - DECK.x0;
  // tablero: pavimento arriba, sillares en los costados
  const top = stoneM(T_DECK, L / 3.2, 1, '#a4a6ae');
  box(BRIDGE, [M_WALL, M_WALL, top, M_WALL, M_WALL, M_WALL], DECK.x0, DECK.x1, -DECK.th, DECK.y, DECK.z0, DECK.z1);
  // cornisa saliente bajo el borde
  const cor = stoneM(T_PARA, L / 2, 1, '#8a8c94');
  box(BRIDGE, cor, DECK.x0, DECK.x1, -DECK.th - 0.16, -DECK.th, DECK.z0 - 0.08, DECK.z1 + 0.08);
  // tímpanos con arcos entre pilas (extruidos)
  const ARC_DROP = 0.55, SPAN = 9, PW = 1.4, AR = (SPAN - PW) / 2, SY = -DECK.th - 0.16;
  for (let i = 0; i < PIERS.length; i++) {
    const xa = PIERS[i] + PW / 2, xb = (i + 1 < PIERS.length ? PIERS[i + 1] : PIERS[i] + SPAN) - PW / 2, cx = (xa + xb) / 2;
    const sh = new THREE.Shape();
    sh.moveTo(xa - PW / 2, SY); sh.lineTo(xb + PW / 2, SY); sh.lineTo(xb + PW / 2, SY - AR - ARC_DROP); sh.lineTo(xb, SY - AR - ARC_DROP);
    sh.absarc(cx, SY - AR - ARC_DROP + 0.0, AR, 0, Math.PI, false); sh.lineTo(xa - PW / 2, SY - AR - ARC_DROP); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: DECK.z1 - DECK.z0, bevelEnabled: false, curveSegments: 28 });
    geo.translate(0, 0, DECK.z0);
    const m = new THREE.Mesh(geo, M_WALL); BRIDGE.add(m);
    // dovelas del arco (anillo de piedra más claro)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(AR + 0.18, 0.2, 6, 30, Math.PI), stoneM(T_PARA, 6, 1, '#b0b2ba'));
    ring.position.set(cx, SY - AR - ARC_DROP, DECK.z1 + 0.02); ring.scale.z = 0.35; BRIDGE.add(ring);
  }
  // pilas hasta el fondo del cañón, con tajamares
  for (const x of PIERS) {
    box(BRIDGE, M_PIER, x - 0.7, x + 0.7, -70, SY - AR - ARC_DROP + 0.01, DECK.z0 - 0.1, DECK.z1 + 0.1);
    const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 60, 4, 1), M_PIER); cw.rotation.y = Math.PI / 4; cw.scale.set(1, 1, 0.6); cw.position.set(x, -40 - 3.4, DECK.z1 + 0.1); BRIDGE.add(cw);
  }
  // bordillo bajo (lado de cámara) con piezas rotas
  box(BRIDGE, M_PARA, DECK.x0, DECK.x1, 0, CURB.h, CURB.z0, CURB.z1);
  // barandilla lejana: zócalo, balaustres (instanciados), pasamanos y pilares con faroles
  box(BRIDGE, M_PARA, DECK.x0, DECK.x1, 0, PARA.base, PARA.z0, PARA.z1);
  box(BRIDGE, M_PARA, DECK.x0, DECK.x1, PARA.rail0, PARA.rail1, PARA.z0 - 0.02, PARA.z1 + 0.02);
  const balG = new THREE.LatheGeometry([[0.0, 0], [0.065, 0], [0.065, 0.05], [0.045, 0.09], [0.075, 0.28], [0.05, 0.5], [0.035, 0.55], [0.055, 0.6], [0.055, PARA.rail0 - PARA.base], [0, PARA.rail0 - PARA.base]].map(([r, y]) => new THREE.Vector2(r, y)), 10);
  const xs = []; for (let x = DECK.x0 + 0.2; x < DECK.x1 - 0.1; x += 0.24) if (!LANT_X.concat(PIERS).some((q) => Math.abs(q - x) < 0.3)) xs.push(x);
  const bal = new THREE.InstancedMesh(balG, stdM('#a2a4ac', { roughness: 0.9, map: tiled(T_PARA, 0.3, 0.6) }), xs.length);
  const mm = new THREE.Matrix4(); xs.forEach((x, i) => { mm.makeTranslation(x, PARA.base, (PARA.z0 + PARA.z1) / 2); bal.setMatrixAt(i, mm); });
  BRIDGE.add(bal);
  for (const x of PIERS.concat(LANT_X)) box(BRIDGE, M_PARA, x - 0.2, x + 0.2, 0, 1.12, PARA.z0 - 0.04, PARA.z1 + 0.04);
}
// faroles de hierro sobre los pilares (luz ámbar; contraste cálido en la noche azul)
const LANTERNS = LANT_X.map((x) => {
  const g = new THREE.Group(); g.position.set(x, 1.12, (PARA.z0 + PARA.z1) / 2); BRIDGE.add(g);
  const iron = stdM('#16171a', { roughness: 0.5, metalness: 0.7 });
  box(g, iron, -0.13, 0.13, 0, 0.04, -0.13, 0.13);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, iron, a * 0.1 - 0.012, a * 0.1 + 0.012, 0.04, 0.4, b * 0.1 - 0.012, b * 0.1 + 0.012);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.14, 4), iron); cap.rotation.y = Math.PI / 4; cap.position.y = 0.47; g.add(cap);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.32, 0.17), basic(col('#ff9a3a')));
  glass.position.y = 0.22; g.add(glass);
  const light = new THREE.PointLight(col('#ffae5a'), 2.2, 6.5, 1.6); light.position.y = 0.24; g.add(light);
  return { g, glass, light, x };
});
// portal de piedra al final del puente y roca del otro lado
const GATE = new THREE.Group(); scene.add(GATE);
{
  const gx = DECK.x1 - 0.7;
  for (const z of [DECK.z0 + 0.1, DECK.z1 - 0.1]) box(GATE, M_PIER, gx - 0.45, gx + 0.45, 0, 3.1, z - 0.32, z + 0.32);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.26, 8, 24, Math.PI), M_PARA); arch.rotation.y = Math.PI / 2; arch.position.set(gx, 3.0, 0); GATE.add(arch);
  box(GATE, M_PARA, gx - 0.5, gx + 0.5, 4.2, 4.5, -1.5, 1.5);
  // acantilado del otro lado
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(14, 2), stdM('#40434e', { map: tiled(T_PIER, 4, 4), roughness: 1 }));
  { const P = rock.geometry.attributes.position, v = V3(0, 0, 0), r = mulberry32(4); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); v.multiplyScalar(1 + 0.08 * Math.sin(v.x * 0.7 + v.y * 0.5) + 0.05 * Math.sin(v.z * 1.3)); P.setXYZ(i, v.x, v.y, v.z); } rock.geometry.computeVertexNormals(); }
  rock.scale.set(1, 1.6, 1.2); rock.position.set(DECK.x1 + 12.5, -18, -4); GATE.add(rock);
  for (let i = 0; i < 9; i++) { const r = mulberry32(80 + i); const t = new THREE.Mesh(new THREE.ConeGeometry(0.6 + r() * 0.5, 3 + r() * 2.5, 6), stdM('#12181a', { roughness: 1 })); t.position.set(DECK.x1 + 2 + i * 1.3 + r(), 3.2 + r() * 2.5 + i * 0.5, -3.5 + r() * 2.6 - i * 0.3); GATE.add(t); }
}
// piedras sueltas sobre el tablero (apoyadas exactamente: el vértice más bajo toca el pavimento)
const LOOSE = [];
{
  const r = mulberry32(33);
  for (let i = 0; i < 46; i++) {
    const x = -12 + r() * 28, nearSide = r() < 0.5;
    const z = nearSide ? CURB.z0 - 0.06 - r() * 0.16 : PARA.z1 + 0.05 + r() * 0.2;
    if (nearSide && Math.abs(z - ZP) < 0.3) continue;
    const s = 0.025 + r() * 0.06 * (r() < 0.2 ? 2 : 1);
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), stdM('#6e7079', { roughness: 0.95, flatShading: true }));
    m.scale.set(1 + r() * 0.5, 0.55 + r() * 0.35, 1 + r() * 0.4); m.rotation.y = r() * 6;
    m.position.set(x, 0, z); m.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(m); m.position.y = -bb.min.y + 0.001; BRIDGE.add(m); LOOSE.push(m);
  }
}

// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#8aa0c8'), col('#0a0c12'), 0.8); scene.add(hemi);
const rimL = new THREE.DirectionalLight(col('#b8d4ff'), 1.6); rimL.position.set(-4, 6, -10); scene.add(rimL);
const keyL = new THREE.DirectionalLight(col('#c8d4f0'), 0.7); keyL.position.set(3, 6, 9); scene.add(keyL);
const fillL = new THREE.DirectionalLight(col('#9ab4e0'), 1.5); fillL.position.set(1, 0.5, 10); scene.add(fillL);
const sunL = new THREE.DirectionalLight(col('#ffb870'), 0); sunL.position.set(10, 4, -20); scene.add(sunL);

// ------------------------------------------------------------------ bloques de carga (azul frío, con su rótulo)
const BLOCK = { w: 0.46, h: 0.3, d: 0.4 };                              // w: a lo largo de la marcha, h: alto, d: hacia la cámara
const BLOCK_NAMES = ['SUS PROBLEMAS', 'SU CULPA', 'SUS EXCUSAS'];
function blockFace(txt, seed) {
  const [c, g] = canvas(460, 300), r = mulberry32(seed);
  const gr = g.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, '#5f86b8'); gr.addColorStop(1, '#2c4468');
  g.fillStyle = gr; g.fillRect(0, 0, 460, 300);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '10,20,40' : '200,225,255'},${r() * 0.12})`; g.fillRect(r() * 460, r() * 300, 3 + r() * 30, 2 + r() * 5); }
  g.strokeStyle = 'rgba(12,20,36,0.8)'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); let x = r() * 460, y = r() * 300; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 70; y += (r() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = 'rgba(190,225,255,0.9)'; g.lineWidth = 8; g.strokeRect(4, 4, 452, 292);
  g.fillStyle = 'rgba(8,14,28,0.72)'; rrect(g, 22, 98, 416, 104, 18); g.fill();
  g.font = `900 ${txt.length > 10 ? 54 : 66}px "Inter", "DejaVu Sans", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#e6f2ff'; g.shadowColor = 'rgba(140,200,255,0.9)'; g.shadowBlur = 10; g.fillText(txt, 230, 152);
  return c;
}
const BLOCK_FACES = [];
const BLOCKS = BLOCK_NAMES.map((n, i) => {
  const face = blockFace(n, 50 + i); BLOCK_FACES.push(face);
  const ft = cvTex(face);
  const [sc, sg] = canvas(64, 64); const sgr = sg.createLinearGradient(0, 0, 0, 64); sgr.addColorStop(0, '#5a80b0'); sgr.addColorStop(1, '#2a4064'); sg.fillStyle = sgr; sg.fillRect(0, 0, 64, 64);
  const st = cvTex(sc);
  const side = stdM('#ffffff', { map: st, roughness: 0.6, emissive: col('#2a4c80'), emissiveIntensity: 0.35 });
  const front = stdM('#ffffff', { map: ft, roughness: 0.6, emissive: col('#ffffff'), emissiveMap: ft, emissiveIntensity: 0.35 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(BLOCK.w, BLOCK.h, BLOCK.d), [side, side, side, side, front, front]);
  m.visible = false; m.renderOrder = 12; scene.add(m); return m;
});

// ------------------------------------------------------------------ partículas
const MIST_N = 120, mistPts = softPoints(MIST_N, SOFT, 3, THREE.NormalBlending), MIS = seeds(MIST_N, 71);
const GOLD_N = 240, goldPts = softPoints(GOLD_N, DOT, 13, THREE.AdditiveBlending), GOS = seeds(GOLD_N, 47);
const DUST_N = 160, dustPts = softPoints(DUST_N, SOFT, 13, THREE.NormalBlending), DUS = seeds(DUST_N, 43);
const PUFF_N = 90, puffPts = softPoints(PUFF_N, SOFT, 13, THREE.NormalBlending), PUS = seeds(PUFF_N, 29);

// planos de los personajes: protagonista (delante) + 3 siluetas (carril de atrás)
const PL = [actorPlane(11, 1536, 3.4), actorPlane(9, 1536, 3.4), actorPlane(9, 1536, 3.4), actorPlane(9, 1536, 3.4)];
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
let EV = null, SH = null, KICKS = [], STEPS = [];
const T = { DROP: 7.25, END: 22 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.14) : 0);
const mix = mixP;

// ------------------------------------------------------------------ poses (y hacia abajo; 0 = hacia abajo, 180 = hacia arriba)
const PS = {
  walk: { lean: 4, head: -4, ua_l: 12, fa_l: 22, ua_r: -10, fa_r: 24, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
  load1: { lean: 16, head: 4, ua_l: 16, fa_l: 26, ua_r: -2, fa_r: 28, th_l: 8, sh_l: -14, th_r: 14, sh_r: -16 },
  load2: { lean: 30, head: 14, ua_l: 22, fa_l: 22, ua_r: 8, fa_r: 24, th_l: 18, sh_l: -30, th_r: 24, sh_r: -32 },
  load3: { lean: 48, head: 22, ua_l: 30, fa_l: 12, ua_r: 20, fa_r: 14, th_l: 34, sh_l: -56, th_r: 40, sh_r: -58 },
  kneel: { lean: 40, head: 18, ua_l: 34, fa_l: 30, ua_r: 30, fa_r: 40, th_l: 76, sh_l: -34, th_r: 2, sh_r: -92 },
  buckle: { lean: 30, head: 30, ua_l: 40, fa_l: 110, ua_r: 36, fa_r: 116, th_l: 76, sh_l: -34, th_r: 2, sh_r: -92 },
  tall: { lean: -3, head: -10, ua_l: 14, fa_l: 18, ua_r: -10, fa_r: 22, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  free: { lean: 3, head: -6, ua_l: 12, fa_l: 30, ua_r: -8, fa_r: 32, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
  carry: { lean: -2, head: -6, ua_l: 30, fa_l: 60, ua_r: 26, fa_r: 64, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
  laugh: { lean: -10, head: -26, ua_l: 34, fa_l: 96, ua_r: 30, fa_r: 100, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
};
function breathe(p, t, amt = 1, ph = 0) {
  const b = Math.sin(t * 2 * Math.PI / 3.4 + ph), q = { ...p };
  q.lean += 1.2 * b * amt; q.head += 1.8 * Math.sin(t * 1.3 + ph) * amt;
  q.ua_l += 2.5 * b * amt; q.ua_r -= 2.5 * b * amt; q.fa_l += 3 * Math.sin(t * 1.9 + ph) * amt; q.fa_r += 3 * Math.sin(t * 1.7 + ph + 1) * amt;
  return q;
}
function walk(base, ph, amp, knee = 1.3, arms = 0.9) {
  const p = { ...base }, s = Math.sin(ph), c = Math.cos(ph);
  p.th_l = base.th_l + amp * s; p.th_r = base.th_r - amp * s;
  p.sh_l = base.sh_l - amp * knee * Math.max(0, c); p.sh_r = base.sh_r - amp * knee * Math.max(0, -c);
  p.ua_l = base.ua_l - amp * arms * s; p.ua_r = base.ua_r + amp * arms * s;
  return p;
}
const LEG = (SEG.thigh + SEG.shin) * MPU;
const ampFor = (L) => Math.asin(clamp(L / (2 * LEG), 0, 0.6)) * 180 / Math.PI * 1.15;
// profundidad del apoyo bajo la cadera (m): pies, y la rodilla si está arrodillado
function supportDepth(p, knee = false) { const J = joints(p, 1); let m = Math.max(J.ft_l[1], J.ft_r[1]); if (knee) m = Math.max(m, J.kn_l[1], J.kn_r[1]); return m * MPU; }

// ------------------------------------------------------------------ protagonista: recorrido marcado por las pisadas del audio
const X0 = -3.3;
let STEP_X = [];
function buildSteps() { let x = X0; STEP_X = STEPS.map(([t, L]) => { x += L; return x; }); }
function stepIndex(t) { let i = -1; while (i + 1 < STEPS.length && STEPS[i + 1][0] <= t) i++; return i; }
// x de la cadera y fase de la marcha (talón en el suelo cuando fase = pi/2 + k pi)
function protoX(t) {
  const i = stepIndex(t);
  if (i < 0) { const [t1, L1] = STEPS[0], dt = 0.4; return { x: X0 - L1 * clamp((t1 - t) / dt, 0, 3), ph: Math.PI / 2 - Math.PI * (t1 - t) / dt, L: L1, moving: true }; }
  const [ti, Li] = STEPS[i], nx = STEPS[i + 1];
  const xi = STEP_X[i];
  if (nx && nx[0] - ti < 1.2) { const u = (t - ti) / (nx[0] - ti); return { x: xi + nx[1] * u, ph: Math.PI / 2 + Math.PI * (i + u), L: nx[1], moving: true }; }
  // se detuvo (o última pisada): termina el paso sin avanzar
  return { x: xi, ph: Math.PI / 2 + Math.PI * i, L: Li, moving: false, since: t - ti };
}

// ------------------------------------------------------------------ carga (kg) y estado de cada bloque
const PUT = () => EV.put;
function loadAt(t) {
  const L = EV.load; let v = L[0];
  for (let i = 0; i < 3; i++) v += (L[i + 1] - L[i]) * easeOut(prog(t, EV.put[i], EV.put[i] + 0.3));
  // al soltar: cada bloque resta su peso en el pulso; termina en 10 KG justo en 8.25 s
  const order = [2, 1, 0];
  order.forEach((b, j) => { const t0 = EV.toss[j], t1 = j === 2 ? EV.hud_end : t0 + 0.17; v -= (L[b + 1] - L[b]) * easeOut(prog(t, t0, t1)); });
  return v;
}
const load01 = (t) => clamp((loadAt(t) - 10) / 110);
// orden de lanzamiento: arriba primero (SUS EXCUSAS, SU CULPA, SUS PROBLEMAS)
const tossOf = (b) => EV.toss[2 - b];
function blockStage(b, t) {
  const P = EV.put[b];
  if (t < P - 0.38) return 'giver';
  if (t < P) return 'transfer';
  if (t < tossOf(b) - 0.16) return 'pack';
  if (t < tossOf(b)) return 'grab';
  return 'fly';
}

// ------------------------------------------------------------------ pose del protagonista
function protoAt(t) {
  const r = { fs: 1, ik: [], i: 0 }, w = protoX(t);
  const L = load01(t), pre = t < T.DROP;
  let x = w.x, p;
  const tr = 1.5 * Math.sin(t * 43) * smooth(prog(t, EV.put[2], EV.put[2] + 0.3)) * (pre ? 1 : 0);   // temblor con 120 KG
  if (t < EV.kneel) {
    // postura según la carga: erguido -> espalda curvada -> casi aplastado
    const k1 = smooth(prog(t, EV.put[0], EV.put[0] + 0.35)), k2 = smooth(prog(t, EV.put[1], EV.put[1] + 0.35)), k3 = smooth(prog(t, EV.put[2], EV.put[2] + 0.35));
    let base = mix(mix(mix(PS.walk, PS.load1, k1), PS.load2, k2), PS.load3, k3);
    // golpe del bloque: la espalda se hunde un instante
    for (const P of EV.put) { const d = t - P; if (d >= 0 && d < 0.35) { const s = Math.sin(Math.PI * d / 0.35); base = { ...base, lean: base.lean + 7 * s, th_l: base.th_l + 6 * s, sh_l: base.sh_l - 10 * s, th_r: base.th_r + 6 * s, sh_r: base.sh_r - 10 * s }; } }
    const amp = w.moving ? ampFor(w.L) : ampFor(w.L) * (1 - smooth(clamp(w.since / 0.3)));
    p = walk(base, w.ph, amp, 1.2, lerp(0.9, 0.25, k2));
    p.lean += tr * 0.6; p.head += tr;
    r.hipDy = -0.012 * Math.abs(Math.cos(w.ph)) * (1 - k2);
    r.knee = false;
    // de 5.0 a 5.8: se le doblan las rodillas
    if (t > EV.kneel - 0.35) { const u = smooth(prog(t, EV.kneel - 0.35, EV.kneel)); p = mix(p, { ...PS.load3, th_l: 50, sh_l: -80, th_r: 30, sh_r: -96 }, u); }
  } else if (t < T.DROP) {
    // de rodilla, temblando, una mano en la rodilla; mira la mochila; manos a las hebillas; SNAP
    const k = smooth(prog(t, EV.kneel, EV.kneel + 0.3));
    const from = { ...PS.load3, th_l: 50, sh_l: -80, th_r: 30, sh_r: -96 };
    p = mix(from, PS.kneel, k);
    const bk = smooth(prog(t, 6.75, 6.95)) * (1 - smooth(prog(t, 7.08, 7.25)));
    p = mix(p, PS.buckle, bk);
    p.lean += 2.2 * Math.sin(t * 41); p.th_l += 1.2 * Math.sin(t * 37 + 1); p.head += 2 * Math.sin(t * 29);
    r.knee = k > 0.5;
    const look = smooth(prog(t, EV.look, EV.look + 0.15)) * (1 - smooth(prog(t, 6.72, 6.85)));
    r.lookBack = look; p.head = lerp(p.head, -6, look);
    // mano cercana apoyada en la rodilla levantada
    const onKnee = k * (1 - bk);
    if (onKnee > 0.01) r.ik.push({ side: 'r', amt: onKnee, target: (J) => [J.kn_l[0] + 6 * J.k0, J.kn_l[1] - 12 * J.k0] });
    r.cracks = lerp(0.35, 1.0, smooth(prog(t, 6.55, 7.0)));
  } else {
    // DROP: se levanta de golpe; lanza cada bloque en su pulso; queda erguido; luego camina ligero
    const up = easeOut(prog(t, T.DROP, T.DROP + 0.55));
    p = mix(PS.kneel, PS.tall, up);
    r.knee = up < 0.5;
    if (t >= EV.walk) {
      const amp = ampFor(w.L) * smooth(prog(t, EV.walk - 0.1, EV.walk + 0.5));
      p = walk(mix(PS.tall, PS.free, smooth(prog(t, EV.walk, EV.walk + 1))), w.ph, amp, 1.3, 0.85);
      r.hipDy = -0.016 * Math.abs(Math.cos(w.ph));
    } else p = breathe(p, t, 0.6 * up);
    // brazo cercano: alcanza el bloque y lo lanza por encima del hombro hacia el borde
    for (let j = 0; j < 3; j++) {
      const b = 2 - j, t0 = EV.toss[j], reach = smooth(prog(t, t0 - 0.16, t0 - 0.04)), thr = prog(t, t0, t0 + 0.3);
      if (t > t0 - 0.16 && t < t0) r.ik.push({ side: 'r', amt: reach, target: (J) => r.grabAt ? r.grabAt(J, b) : null });
      if (thr > 0 && thr < 1) { const s = Math.sin(Math.PI * thr); p.ua_r = lerp(p.ua_r, 150 - 80 * thr, s); p.fa_r = lerp(p.fa_r, 20, s); p.lean -= 4 * s; }
    }
    r.cracks = (1.25 + 0.4 * beatPulse(t)) * smooth(prog(t, T.DROP - 0.05, T.DROP + 0.2)) + 1.0 * (1 - smooth(prog(t, T.DROP - 0.05, T.DROP + 0.2)));
  }
  if (t < 6.55) r.cracks = 0.35 + 0.1 * Math.sin(t * 2 * Math.PI / 3.4);
  r.pose = p;
  const dep = supportDepth(p, true);
  r.hip = V3(x, DECK.y + dep + 0.022 + (r.hipDy || 0), ZP);
  r.shadow = 1; r.load = L;
  return r;
}

// ------------------------------------------------------------------ siluetas azul frío (carril de atrás)
const GV = [{ app: 1.75, dep: 1.45 }, { app: 1.6, dep: 1.35 }, { app: 1.5, dep: 1.3 }];
let GIVER_PUTX = [0, 0, 0];
// x de cada silueta: alcanza al protagonista por detrás, camina a su lado mientras le mete el bloque y se adelanta ligera
function giverX(i, t) {
  const P = EV.put[i], g = GV[i], a = P - 0.5, b = P + 0.22;
  const xa = GIVER_PUTX[i], xb = xa + (protoX(b).x - protoX(a).x);
  if (t < a) return xa - g.app * (a - t);
  if (t < b) return xa + (protoX(t).x - protoX(a).x);
  let x = xb + g.dep * (t - b) + 0.25 * (t - b) ** 2;
  // las dos últimas se paran delante a reírse mientras él se dobla; luego siguen
  if (i >= 1) {
    const stopX = protoX(EV.kneel).x + (i === 2 ? 1.25 : 2.0), t0 = b + Math.max(0, (stopX - xb)) / g.dep;
    if (x > stopX) { const go = i === 2 ? 6.55 : 6.35; x = t < go ? stopX : stopX + g.dep * (t - go) + 0.3 * (t - go) ** 2; }
  }
  return x;
}
function carryWorld(b, t) { const lift = smooth(prog(t, EV.put[b] - 0.6, EV.put[b] - 0.38)); return giverAt(b, t).hip.clone().add(V3(0.3, 0.16 + 0.3 * lift, 0)); }
function giverAt(i, t) {
  const r = { fs: 1, ik: [], i: i + 1 }, x = giverX(i, t), x2 = giverX(i, t + 1 / 24);
  const moving = Math.abs(x2 - x) > 0.002;
  const stride = 0.56, ph = Math.PI / 2 + (x - GIVER_PUTX[i]) / stride * Math.PI;
  const P = EV.put[i];
  let p;
  const laughing = !moving && t > EV.put[i] + 0.3;
  if (laughing) {
    p = breathe(PS.laugh, t, 1, i); const lb = Math.abs(Math.sin(t * 14 + i));
    p.lean -= 4 * lb; p.head -= 6 * lb; r.laugh = 0.5 + 0.5 * lb; r.fs = 1; r.lookBack = 1;
  } else {
    const carry = t < P - 0.38 ? 1 : 0;
    p = walk(carry ? PS.carry : PS.free, ph, 17, 1.35, carry ? 0.15 : 0.9);
    r.bob = 0.02 * Math.abs(Math.cos(ph));
  }
  r.pose = p;
  r.hip = V3(x, DECK.y + supportDepth(p) + 0.022 + (r.bob || 0), ZG);
  r.shadow = 1;
  return r;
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
// píxeles del plano por metro, a la profundidad de w
const pxPerM = (pl, w) => { const a = toPl(pl, w), b = toPl(pl, w.clone().add(V3(0, 1, 0))); return Math.abs(b[1] - a[1]); };
function contactShadow(J, a) {
  if (a <= 0.01) return;
  const k = J.k0, y = Math.max(J.ft_l[1], J.ft_r[1]) + 3 * k, x = (J.ft_l[0] + J.ft_r[0]) / 2, rx = 46 * k + Math.abs(J.ft_l[0] - J.ft_r[0]) / 2;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(1, 0.18);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
}
function beginActor(pl, act, pull) {
  const c0 = act.hip.clone().add(V3(0, 0.2, 0)), dir = camera.position.clone().sub(c0).normalize();
  placePlane(pl, c0.add(dir.multiplyScalar(pull)));
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  const hip = toPl(pl, act.hip), p2 = toPl(pl, act.hip.clone().add(V3(0, 1, 0)));
  return { hip, kk: Math.abs(p2[1] - hip[1]) * MPU };
}
function endActor(pl) { pl.tex.needsUpdate = true; ctx = out.getContext('2d'); }

// ------------------------------------------------------------------ bloque 2D (misma cara que el bloque 3D) y mochila
function drawBlock2D(c, ang, wpx, hpx, b, a = 1) {
  const dpx = wpx * 0.2;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(c[0], c[1]); ctx.rotate(ang);
  // cara superior en falsa perspectiva (la cámara mira un poco desde arriba)
  ctx.fillStyle = '#7ea4d2'; ctx.beginPath(); ctx.moveTo(-wpx / 2, -hpx / 2); ctx.lineTo(wpx / 2, -hpx / 2); ctx.lineTo(wpx / 2 - dpx * 0.4, -hpx / 2 - dpx * 0.5); ctx.lineTo(-wpx / 2 - dpx * 0.4, -hpx / 2 - dpx * 0.5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0a0e18'; ctx.lineWidth = Math.max(2, wpx * 0.025); ctx.stroke();
  ctx.shadowColor = 'rgba(120,180,255,0.55)'; ctx.shadowBlur = wpx * 0.12;
  ctx.drawImage(BLOCK_FACES[b], -wpx / 2, -hpx / 2, wpx, hpx);
  ctx.shadowBlur = 0; ctx.strokeRect(-wpx / 2, -hpx / 2, wpx, hpx);
  ctx.restore();
}
// geometría de la mochila y de la pila en el canvas del protagonista
function packFrame(J, f, L) {
  const H_ = J.hip, N = J.neck, Lt = Math.hypot(N[0] - H_[0], N[1] - H_[1]) || 1;
  const d = [(N[0] - H_[0]) / Lt, (N[1] - H_[1]) / Lt], n = [d[1] * f, -d[0] * f];
  const ppm = J.k0 / MPU, Jw = 15 * J.k0, wT = Jw * 1.32, hr = SEG.head * J.k0;
  const pd = (0.24 + 0.1 * L) * ppm, pl = 0.6 * Lt * (1 + 0.08 * L);
  const off = wT / 2 + pd / 2 - 1;
  const c = [H_[0] + d[0] * 0.56 * Lt + n[0] * off, H_[1] + d[1] * 0.56 * Lt + n[1] * off];
  const top = [c[0] + d[0] * pl / 2, c[1] + d[1] * pl / 2];
  const bw = BLOCK.w * ppm, bh = BLOCK.h * ppm;
  const extra = Math.max(0, (hr * 1.25 + bw / 2) - off);
  const slot = (i) => { const s = bh * (i + 0.5) - 0.42 * bh; return [top[0] + d[0] * s + n[0] * extra, top[1] + d[1] * s + n[1] * extra]; };
  const ang = Math.atan2(d[0], -d[1]);
  return { d, n, c, top, pd, pl, bw, bh, slot, ang, ppm };
}
function drawPack(F, L, t) {
  ctx.save(); ctx.translate(F.c[0], F.c[1]); ctx.rotate(F.ang);
  const w = F.pd, h = F.pl, bulge = 1 + 0.12 * L;
  ctx.fillStyle = '#120904'; rrect(ctx, -w / 2 * bulge - 4, -h / 2 - 4, w * bulge + 8, h + 8, w * 0.32); ctx.fill();
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, '#5a3e26'); g.addColorStop(1, '#3a2716');
  ctx.fillStyle = g; rrect(ctx, -w / 2 * bulge, -h / 2, w * bulge, h, w * 0.3); ctx.fill();
  // bolsillo, costuras y solapa
  ctx.strokeStyle = 'rgba(255,214,150,0.55)'; ctx.lineWidth = Math.max(1.5, w * 0.03); ctx.setLineDash([w * 0.08, w * 0.06]);
  rrect(ctx, -w * 0.32 * bulge, h * 0.02, w * 0.64 * bulge, h * 0.36, w * 0.12); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#2a1a0e'; rrect(ctx, -w / 2 * bulge, -h / 2, w * bulge, h * 0.22, w * 0.25); ctx.fill();
  // costuras que revientan con la carga
  if (L > 0.6) { ctx.strokeStyle = `rgba(16,8,4,${(L - 0.6) * 2.2})`; ctx.lineWidth = Math.max(2, w * 0.05); ctx.beginPath(); ctx.moveTo(-w * 0.45, -h * 0.1); ctx.lineTo(-w * 0.3, h * 0.05); ctx.lineTo(-w * 0.42, h * 0.2); ctx.moveTo(w * 0.44, h * 0.1); ctx.lineTo(w * 0.3, h * 0.25); ctx.stroke(); }
  ctx.restore();
}
// correas laterales que amarran la pila (saltan con el SNAP)
function drawTieStraps(F, nb, t) {
  if (nb <= 0) return;
  const snap = t >= EV.snap ? prog(t, EV.snap, EV.snap + 0.35) : 0;
  if (snap >= 1) return;
  const top = F.slot(nb - 1), hgt = F.bh * (nb - 0.5) + F.pl * 0.12;
  ctx.save(); ctx.translate(top[0], top[1]); ctx.rotate(F.ang); ctx.globalAlpha = 1 - snap;
  for (const s of [-0.3, 0.3]) {
    const fly = snap * F.bw * 0.9;
    ctx.strokeStyle = '#120904'; ctx.lineWidth = F.bw * 0.06; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s * F.bw - s * fly * 0.6, -F.bh / 2 - 2 - fly * 0.4); ctx.lineTo(s * F.bw, hgt - fly * 0.2); ctx.stroke();
    ctx.strokeStyle = '#9a6e3a'; ctx.lineWidth = F.bw * 0.032;
    ctx.beginPath(); ctx.moveTo(s * F.bw - s * fly * 0.6, -F.bh / 2 - 2 - fly * 0.4); ctx.lineTo(s * F.bw, hgt - fly * 0.2); ctx.stroke();
  }
  ctx.beginPath(); ctx.strokeStyle = '#120904'; ctx.lineWidth = F.bw * 0.06; ctx.moveTo(-0.3 * F.bw, -F.bh / 2 - 2); ctx.lineTo(0.3 * F.bw, -F.bh / 2 - 2); if (snap <= 0) ctx.stroke();
  ctx.restore();
}
// correa de hombro y hebilla del pecho (delante del torso)
function drawShoulderStrap(J, F, t) {
  const Jw = 15 * J.k0;
  const sh = J.sh, chest = [J.hip[0] + (J.neck[0] - J.hip[0]) * 0.62 - F.n[0] * Jw * 0.75, J.hip[1] + (J.neck[1] - J.hip[1]) * 0.62 - F.n[1] * Jw * 0.75];
  const back = [F.c[0] + F.d[0] * F.pl * 0.3 - F.n[0] * F.pd * 0.3, F.c[1] + F.d[1] * F.pl * 0.3 - F.n[1] * F.pd * 0.3];
  ctx.save(); ctx.lineCap = 'round';
  for (const [wd, c] of [[Jw * 0.62, '#120904'], [Jw * 0.36, '#6a4a2a']]) { ctx.strokeStyle = c; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(back[0], back[1]); ctx.quadraticCurveTo(sh[0] + F.d[0] * Jw * 0.8, sh[1] + F.d[1] * Jw * 0.8, chest[0], chest[1]); ctx.stroke(); }
  const open = t >= EV.snap ? 1 : 0;
  ctx.fillStyle = '#c9ced8'; ctx.strokeStyle = '#120904'; ctx.lineWidth = 2;
  const bw = Jw * 0.55; ctx.fillRect(chest[0] - bw / 2 - open * bw * 0.3, chest[1] - bw / 2, bw, bw); ctx.strokeRect(chest[0] - bw / 2 - open * bw * 0.3, chest[1] - bw / 2, bw, bw);
  ctx.restore();
  return chest;
}

// ------------------------------------------------------------------ dibujo del protagonista (mochila + pila + correas + figura)
const BLK = [{}, {}, {}];                                              // estado por cuadro de cada bloque (canvas y mundo)
function drawProto(pl, act, t, fr, style) {
  const { hip, kk } = beginActor(pl, act, 0.05);
  const L = act.load, f = act.fs;
  const transfers = [];
  act.grabAt = (J, b) => { const F = packFrame(J, f, L); const s = F.slot(b); return [s[0] - F.n[0] * F.bw * 0.1, s[1] - F.n[1] * F.bw * 0.1]; };
  const pre = (J) => {
    contactShadow(J, act.shadow);
    const F = packFrame(J, f, L); J.F = F;
    // bloques en la pila (detrás de la mochila: la parte baja queda dentro)
    for (let b = 0; b < 3; b++) {
      const st = blockStage(b, t);
      if (st === 'pack' || st === 'grab') {
        let c = F.slot(b), ang = F.ang;
        const d = t - EV.put[b]; if (d < 0.25) { const s = Math.sin(Math.PI * d / 0.25) * 0.06 * F.bh; c = [c[0] - F.d[0] * s, c[1] - F.d[1] * s]; }
        if (st === 'grab') { const u = smooth(prog(t, tossOf(b) - 0.16, tossOf(b))); c = [c[0] + F.d[0] * F.bh * 0.5 * u - F.n[0] * F.bw * 0.15 * u, c[1] + F.d[1] * F.bh * 0.5 * u - F.n[1] * F.bw * 0.15 * u]; ang += 0.25 * u * f; }
        ang += (b - 1) * 0.04 * f;
        drawBlock2D(c, ang, F.bw, F.bh, b);
        BLK[b] = { canvas: c, ang, pl, z: act.hip.z, wpx: F.bw };
      } else if (st === 'transfer') {
        // del regazo de la silueta (carril de atrás) a su ranura en la pila: arco con elevación
        const P = EV.put[b], u = easeInOut(prog(t, P - 0.38, P));
        const gw = carryWorld(b, P - 0.38);
        const a0 = toPl(pl, gw), a1 = F.slot(b), lift = Math.sin(Math.PI * u) * 0.32 * F.ppm;
        const s0 = pxPerM(pl, gw) * BLOCK.w, s1 = F.bw;
        const c = [lerp(a0[0], a1[0], u), lerp(a0[1], a1[1], u) - lift], wpx = lerp(s0, s1, u);
        drawBlock2D(c, lerp(0, F.ang, u), wpx, wpx * BLOCK.h / BLOCK.w, b);
        BLK[b] = { canvas: c, pl, z: lerp(ZG, act.hip.z, u), wpx, transfer: true };
      }
    }
    drawPack(F, L, t);
    const nb = [0, 1, 2].filter((b) => ['pack', 'grab'].includes(blockStage(b, t))).length;
    drawTieStraps(F, nb, t);
  };
  const post = (J, k, ff) => {
    J.chest = drawShoulderStrap(J, J.F, t);
    style.face(J, k, act.lookBack ? -ff : ff);
  };
  ctx.save();
  const ik = (act.ik || []).filter((q) => q.amt > 0.001).map((q) => ({ side: q.side, amt: q.amt, target: q.target }));
  const J = drawStick(hip, kk, act.pose, { seed: 3 + fr * 7, facing: f, ik, anchorHip: true, cracks: act.cracks || 0, pre, post, rim: style.rim, glow: style.glow, color: style.color, back: style.back, ink: style.ink });
  ctx.restore();
  endActor(pl);
  J.world = (q) => plWorld(pl, q, act.hip.z);
  return J;
}
function drawGiver(i, pl, act, t, fr, style) {
  const { hip, kk } = beginActor(pl, act, 0.05);
  const b = i, st = blockStage(b, t), f = act.fs;
  const ppm = kk / MPU;
  const ik = [];
  let carryC = null;
  if (st === 'giver') {
    // lleva el bloque delante, a la altura del pecho, sin esfuerzo
    const cw = carryWorld(b, t);
    BLK[b] = { giverWorld: cw };
    carryC = toPl(pl, cw);
    ik.push({ side: 'l', amt: 1, target: [carryC[0] - BLOCK.w * ppm * 0.42 * f, carryC[1] + BLOCK.h * ppm * 0.05] }, { side: 'r', amt: 1, target: [carryC[0] + BLOCK.w * ppm * 0.1 * f, carryC[1] + BLOCK.h * ppm * 0.25] });
  } else if (st === 'transfer' && BLK[b].transfer) {
    // las manos acompañan el bloque hasta la mochila (quedan detrás: él está más cerca de la cámara)
    const w = plWorld(BLK[b].pl, BLK[b].canvas, BLK[b].z), q = toPl(pl, w), u = prog(t, EV.put[b] - 0.38, EV.put[b]);
    ik.push({ side: 'l', amt: 1, target: [q[0] - BLOCK.w * ppm * 0.4, q[1]] }, { side: 'r', amt: 1, target: [q[0], q[1] + BLOCK.h * ppm * 0.3] });
  } else if (t < EV.put[b] + 0.25) {
    const u = 1 - smooth(prog(t, EV.put[b], EV.put[b] + 0.25));
    const q = toPl(pl, BLK[b].world || act.hip.clone().add(V3(0.5, 1.4, 0)));
    ik.push({ side: 'l', amt: u, target: [q[0] - 20, q[1]] }, { side: 'r', amt: u, target: [q[0], q[1] + 10] });
  }
  const post = (J, k, ff) => {
    style.face(J, k, act.lookBack ? -ff : ff);
    if (carryC) { drawBlock2D(carryC, 0, BLOCK.w * ppm, BLOCK.h * ppm, b); ctx.fillStyle = style.ink; ctx.beginPath(); ctx.arc(J.ha_r[0], J.ha_r[1], 15 * J.k0 * 0.55, 0, 7); ctx.fill(); ctx.fillStyle = style.color; ctx.beginPath(); ctx.arc(J.ha_r[0], J.ha_r[1], 15 * J.k0 * 0.32, 0, 7); ctx.fill(); }
  };
  ctx.save();
  const J = drawStick(hip, kk, act.pose, { seed: 11 + i * 13 + fr * 7, facing: f, ik, anchorHip: true, pre: (J) => contactShadow(J, act.shadow), post, rim: style.rim, glow: style.glow, color: style.color, back: style.back, ink: style.ink });
  ctx.restore();
  endActor(pl);
  J.world = (q) => plWorld(pl, q, act.hip.z);
  return J;
}
const face = (o) => (J, k, f) => {
  const hr = SEG.head * k, hx = J.head[0], hy = J.head[1], ink = o.ink || '#120904';
  ctx.save(); ctx.lineCap = 'round';
  ctx.fillStyle = ink;
  if (o.happyEyes) { ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.09; ctx.beginPath(); ctx.arc(hx + f * hr * 0.42, hy - hr * 0.1, hr * 0.1, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  else { ctx.beginPath(); ctx.ellipse(hx + f * hr * 0.42, hy - hr * 0.12, hr * 0.085, hr * (o.closed ? 0.03 : o.wide ? 0.16 : 0.12), 0, 0, Math.PI * 2); ctx.fill(); }
  if (o.brow) { ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.08; ctx.beginPath(); ctx.moveTo(hx + f * hr * 0.22, hy - hr * 0.44 - o.brow * hr * 0.04); ctx.lineTo(hx + f * hr * 0.62, hy - hr * 0.3 + o.brow * hr * 0.06); ctx.stroke(); }
  ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.09;
  const mx = hx + f * hr * 0.5, my = hy + hr * 0.36;
  if (o.teeth) {
    const w = hr * 0.26, h = hr * 0.14;
    ctx.fillStyle = '#f4ecdc'; ctx.fillRect(mx - w / 2, my - h / 2, w, h); ctx.lineWidth = hr * 0.06; ctx.strokeRect(mx - w / 2, my - h / 2, w, h);
    ctx.beginPath(); for (let i = 1; i < 4; i++) { ctx.moveTo(mx - w / 2 + w * i / 4, my - h / 2); ctx.lineTo(mx - w / 2 + w * i / 4, my + h / 2); } ctx.moveTo(mx - w / 2, my); ctx.lineTo(mx + w / 2, my); ctx.stroke();
  } else if (o.grin) {                                                // sonrisa falsa: muy ancha, con dientes
    const w = hr * 0.34; ctx.fillStyle = '#f4f8ff'; ctx.beginPath(); ctx.moveTo(mx - f * w, my - hr * 0.06); ctx.quadraticCurveTo(mx, my + hr * (0.3 + 0.12 * (o.laugh || 0)), mx + f * w * 0.9, my - hr * 0.12); ctx.closePath(); ctx.fill(); ctx.lineWidth = hr * 0.07; ctx.stroke();
  } else if (o.open) { ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(mx, my, hr * 0.08, hr * 0.12 * o.open, 0, 0, Math.PI * 2); ctx.fill(); }
  else { const sm = o.smile ?? 0, w = hr * 0.22, bend = hr * 0.16 * sm; ctx.beginPath(); ctx.moveTo(mx - f * w, my - bend * 0.2); ctx.quadraticCurveTo(mx, my + bend, mx + f * w, my - bend * 0.9); ctx.stroke(); }
  ctx.restore();
};

// ------------------------------------------------------------------ bloques 3D en vuelo hacia el abismo
const FLY = { vx: [0.35, 0.15, 0.45], vy: [2.2, 2.1, 2.3], vz: [2.85, 2.75, 2.6], tau: 0.5, spin: [[2.4, 1.1, -3.2], [-1.8, 1.6, 2.6], [2.9, -1.2, -2.2]] };
const FLY0 = [null, null, null];
function flyState(b, t) {
  const t0 = Math.ceil(tossOf(b) * AFPS - 1e-6) / AFPS, s = FLY0[b];
  if (!s || t < t0) return null;
  const d = t - t0, F = FLY;
  const p = V3(s.p.x + F.vx[b] * d, s.p.y + F.vy[b] * d - 0.5 * G * d * d, s.p.z + F.vz[b] * F.tau * (1 - Math.exp(-d / F.tau)));
  const e = new THREE.Euler(s.rx + F.spin[b][0] * d, F.spin[b][1] * d, s.rz + F.spin[b][2] * d);
  return { p, e, d };
}
function updateBlocks3D(t) {
  for (let b = 0; b < 3; b++) {
    const m = BLOCKS[b], fs = flyState(b, t);
    if (!fs || fs.p.y < -9) { m.visible = false; continue; }
    m.visible = true; m.position.copy(fs.p); m.rotation.copy(fs.e);
    // se van velando en la neblina
    const veil = smooth(prog(fs.p.y, -2.5, -8.5));
    for (const mt of m.material) { mt.opacity = 1; }
    m.scale.setScalar(1);
    m.userData.veil = veil;
  }
}

// ------------------------------------------------------------------ cielo, nubes, montañas, sol
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
const WARM = (t) => smooth(prog(t, EV.dawn, 12.5));
function drawSky(t) {
  const w = WARM(t), g = SKY.g;
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, lerpC('#04070e', '#1c2440', w));
  gr.addColorStop(0.32, lerpC('#0c1424', '#4a3a58', w));
  gr.addColorStop(0.47, lerpC('#233048', '#e08a50', w));
  gr.addColorStop(0.5, lerpC('#2e3a54', '#ffc884', w));
  gr.addColorStop(0.56, lerpC('#1a2232', '#8a5a48', w));
  gr.addColorStop(1, lerpC('#080c14', '#2a2028', w));
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  SKY.t.needsUpdate = true;
  const sd = V3(-0.3, lerp(-0.08, 0.1, smooth(prog(t, EV.dawn, 15))), -1).normalize().multiplyScalar(240);
  SUN.position.copy(sd); SUN.lookAt(V3(0, 0, 0)); const sz = 70 + 22 * w; SUN.scale.set(sz, sz, 1);
  SUN.material.opacity = w; SUN.visible = w > 0.01;
  MOUNT.forEach((m, i) => m.material.color.set(lerpC(['#111722', '#18202e', '#212a3a'][i], ['#3a2228', '#6a3a34', '#a8644a'][i], w)));
  const open = smooth(prog(t, EV.dawn, 12));
  CLOUDS.forEach((m, i) => {
    const s = CLS[i], side = s.a < 0.5 ? -1 : 1;
    const x = (s.a - 0.5) * 160 + side * 50 * open + t * 0.5 * (s.c - 0.5), y = 14 + s.b * 34 + 6 * open * s.d, z = -90 - s.c * 70;
    m.position.set(x, y, z); m.lookAt(camera.position); const sc = 34 + 30 * s.d; m.scale.set(sc, sc, 1);
    m.material.color.set(lerpC('#34405a', '#ffb27a', w * (0.4 + 0.6 * s.e))); m.material.opacity = lerp(0.8, 0.45, open);
  });
  // neblina: azul fría que se abre y se vuelve ámbar
  MIST_SHEETS.forEach((m) => {
    const u = m.userData; m.position.x = u.x + u.d * t + (u.i % 2 ? -1 : 1) * 6 * open * (u.i < 4 ? 0.4 : 1);
    m.position.y = u.y - 1.2 * open * (u.i < 3 ? 1 : 0.5);
    m.material.color.set(lerpC('#9fb4d6', '#ffc89a', w)); m.material.opacity = lerp(0.6, 0.42, open);
    m.lookAt(V3(camera.position.x, m.position.y, camera.position.z));
  });
  return w;
}

// ------------------------------------------------------------------ cámara (sigue al protagonista; siempre de perfil o 3/4 por delante)
const camKeys = [
  [0.0, { dx: 0.4, ty: 0.72, d: 6.3, yaw: 0.2, el: 0.07, fov: 50 }],
  [4.9, { dx: 0.5, ty: 0.78, d: 5.9, yaw: 0.17, el: 0.07, fov: 50 }],
  [6.0, { dx: 0.58, ty: 0.86, d: 3.5, yaw: 0.1, el: 0.05, fov: 50 }],
  [7.22, { dx: 0.55, ty: 0.86, d: 3.2, yaw: 0.1, el: 0.05, fov: 50 }],
  [7.95, { dx: 0.7, ty: -0.25, d: 7.6, yaw: 0.24, el: 0.17, fov: 50 }],
  [9.6, { dx: 0.6, ty: -0.05, d: 7.2, yaw: 0.26, el: 0.13, fov: 50 }],
  [11.6, { dx: 0.55, ty: 0.8, d: 5.6, yaw: 0.3, el: 0.05, fov: 50 }],
  [15.0, { dx: 0.7, ty: 0.85, d: 5.4, yaw: 0.36, el: 0.05, fov: 50 }],
  [22.0, { dx: 1.1, ty: 1.0, d: 8.2, yaw: 0.2, el: 0.07, fov: 50 }],
];
function camAt(t) {
  let i = 0; while (i < camKeys.length - 2 && t >= camKeys[i + 1][0]) i++;
  const [ta, A] = camKeys[i], [tb, B] = camKeys[i + 1];
  const u = i === camKeys.length - 2 ? easeInOut(prog(t, ta, tb)) : smooth(prog(t, ta, tb));
  const o = {}; for (const k in A) o[k] = lerp(A[k], B[k], u);
  return o;
}
// la x del protagonista suavizada (la cámara no salta con cada pisada)
function camX(t) { let s = 0, n = 0; for (let k = -6; k <= 6; k++) { const w = Math.exp(-(k * k) / 18); s += protoX(t + k * 0.06).x * w; n += w; } return s / n; }
function applyCam(t, kp) {
  const c = camAt(t);
  const tgt = V3(camX(t) + c.dx + 0.03 * Math.sin(t * 0.7), c.ty + 0.02 * Math.sin(t * 0.9), ZP);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  const sh = 0.07 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.22) : 0) + 0.012 * pulseFrom(EV.put, t, 0.12) + 0.01 * (t >= EV.snap ? Math.exp(-(t - EV.snap) / 0.1) : 0);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  camera.fov = c.fov * (1 - 0.012 * kp); camera.updateProjectionMatrix(); camera.lookAt(tgt); camera.updateMatrixWorld();
  const sc = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  for (const p of [mistPts, goldPts, dustPts, puffPts]) p.material.uniforms.scale.value = sc;
  skyMesh.position.copy(camera.position);
}

// ------------------------------------------------------------------ luces
function setLights(t, kp) {
  const w = WARM(t);
  hemi.intensity = lerp(0.85, 0.95, w); hemi.color.set(lerpC('#8aa0c8', '#ffcf9a', w)); hemi.groundColor.set(lerpC('#0a0c14', '#3a2418', w));
  rimL.intensity = lerp(1.8, 0.5, w); keyL.intensity = lerp(0.75, 0.45, w); keyL.color.set(lerpC('#c8d4f0', '#ffe0c0', w));
  sunL.intensity = 3.0 * w + 0.8 * kp * w; sunL.position.set(-8, 4, -20);
  LANTERNS.forEach((L, i) => { const fl = 0.85 + 0.15 * Math.sin(t * 17 + i * 2) * Math.sin(t * 5 + i); L.light.intensity = lerp(2.4, 1.2, w) * fl; L.glass.material.color.set(lerpC('#ff9a3a', '#ffd290', w)); });
  scene.fog.color.set(lerpC('#1a2232', '#5a3a32', w)); scene.fog.density = lerp(0.02, 0.012, w);
  renderer.toneMappingExposure = 1.0 + 0.12 * w;
}

// ------------------------------------------------------------------ partículas
function mistAt(t, w) {
  const cx = camera.position.x;
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i], x = cx - 9 + ((s.a * 18 + 0.3 * t * (s.d - 0.3)) % 18 + 18) % 18, y = -6 + s.b * 6.5, z = -6 + s.c * 8.5;
    mistPts.set(i, x, y, z, w > 0.5 ? [1, 0.84, 0.68] : [0.62, 0.72, 0.9], 0.2 * (0.5 + 0.5 * s.e) * (1 - 0.4 * w), 2.4 + 2.6 * s.e);
  }
  mistPts.done();
}
function dustAt(t, w) {                                                 // polvo flotante alrededor del puente
  const cx = camera.position.x;
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i], x = cx - 4 + ((s.a * 8 + t * 0.12 * (s.d - 0.4)) % 8 + 8) % 8, y = 0.1 + s.b * 2.6 + 0.08 * Math.sin(t * 0.7 + s.c * 6), z = -1.2 + s.c * 3.2;
    dustPts.set(i, x, y, z, w > 0.3 ? [1, 0.86, 0.6] : [0.7, 0.78, 0.92], (0.18 + 0.25 * w) * (0.4 + 0.6 * s.e), 0.012 + 0.014 * s.e);
  }
  dustPts.done();
}
function puffAt(t) {                                                    // polvo de piedra en cada golpe y bocanada de niebla cuando entran al abismo
  for (let i = 0; i < PUFF_N; i++) {
    const s = PUS[i], k = i % 3, kind = i < 45 ? 'put' : 'mist';
    if (kind === 'put') {
      const age = t - EV.put[k]; const c = BLK[k].world;
      if (age < 0 || age > 0.9 || !c) { puffPts.set(i, 0, -80, 0, [0, 0, 0], 0, 0); continue; }
      const a = s.a * 6.28, r = (0.08 + 0.25 * s.b) * (1 - Math.exp(-age * 5));
      puffPts.set(i, c.x + Math.cos(a) * r, c.y + 0.1 * s.c * age + Math.sin(a) * r * 0.5, c.z + 0.2, [0.62, 0.72, 0.9], 0.45 * (1 - age / 0.9), 0.05 + 0.05 * s.d);
    } else {
      const fs = flyState(k, tossOf(k) + 1.45), t0 = tossOf(k) + 1.45, age = t - t0;
      if (!fs || age < 0 || age > 1.6) { puffPts.set(i, 0, -80, 0, [0, 0, 0], 0, 0); continue; }
      const a = s.a * 6.28, r = (0.3 + 0.9 * s.b) * (1 - Math.exp(-age * 2.5));
      puffPts.set(i, fs.p.x + Math.cos(a) * r, fs.p.y + 0.4 * age * s.c, fs.p.z + Math.sin(a) * r * 0.4, [0.8, 0.86, 0.98], 0.35 * (1 - age / 1.6), 0.4 + 0.5 * s.d);
    }
  }
  puffPts.done();
}
function goldAt(t, w, chest) {
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i];
    if (i < 110) {                                                     // estallido dorado del drop desde el pecho
      const age = t - T.DROP; if (age < 0 || age > 2.2 || !chest) { goldPts.set(i, 0, -80, 0, [0, 0, 0], 0, 0); continue; }
      const a = s.a * 6.28, sp = 0.6 + 1.5 * s.b;
      goldPts.set(i, chest.x + Math.cos(a) * sp * age, chest.y + Math.sin(a) * sp * age * 0.7 + 0.3 * age - 0.3 * age * age, chest.z + 0.25 * (s.c - 0.5), [1, 0.8, 0.42], 1.3 * (1 - age / 2.2), 0.025 + 0.03 * s.d);
    } else {                                                           // polvo dorado del amanecer sobre el puente
      const cx = camera.position.x, a = t * 0.15 + s.a * 6.28;
      goldPts.set(i, cx - 4 + s.b * 8 + 0.15 * Math.sin(a), 0.1 + s.c * 3 + 0.1 * Math.cos(a * 1.3), -1.4 + s.d * 3.4, [1, 0.78, 0.4], w * (0.3 + 0.45 * beatPulse(t)) * (0.4 + 0.6 * s.e), 0.012 + 0.018 * s.e);
    }
  }
  goldPts.done();
}

// ------------------------------------------------------------------ 2D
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
    const th = Math.PI * 0.35 + i * 0.1 + (r() - 0.5) * 0.05, wd = 0.02 + r() * 0.03, op = (0.04 + r() * 0.05) * (0.8 + 0.2 * Math.sin(t * 0.8 + i)), Lr = 1800;
    const g = ctx.createRadialGradient(x, y, 0, x, y, Lr);
    g.addColorStop(0, `rgba(255,200,120,${op * a})`); g.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(th - wd) * Lr, y + Math.sin(th - wd) * Lr); ctx.lineTo(x + Math.cos(th + wd) * Lr, y + Math.sin(th + wd) * Lr); ctx.closePath(); ctx.fill();
  }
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
  ctx.fillStyle = 'rgba(6,8,14,0.84)'; rrect(ctx, -pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
  ctx.strokeStyle = `rgba(${rgb},0.9)`; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = `rgba(${rgb},0.8)`; ctx.shadowBlur = 12;
  ctx.fillStyle = `rgb(${rgb})`; ctx.fillText(txt, 0, 2);
  ctx.restore();
  LABEL_BOXES.push(box); return box;
}
// medidor CARGA: número + barra; sube en rojo/azul frío, cae limpio a oro
function cargaHud(t, kp) {
  const kg = loadAt(t), L = clamp((kg - 10) / 110), post = t >= T.DROP, done = t >= EV.hud_end;
  const pop = Math.max(...EV.put.map((p) => (t >= p ? Math.exp(-(t - p) / 0.15) : 0)), done ? Math.exp(-(t - EV.hud_end) / 0.18) : 0);
  const w = 420, h = 150, x = TEXT_X - w / 2, y = SAFE.top + 4;
  ctx.save();
  const bg = ctx.createLinearGradient(0, y - 30, 0, y + h + 50); bg.addColorStop(0, 'rgba(0,0,0,0)'); bg.addColorStop(0.2, 'rgba(3,4,8,0.55)'); bg.addColorStop(0.8, 'rgba(3,4,8,0.55)'); bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg; ctx.fillRect(0, y - 30, W, h + 80);
  ctx.fillStyle = 'rgba(5,6,10,0.86)'; rrect(ctx, x, y, w, h, 26); ctx.fill();
  const hot = post ? 0 : L, gold = done ? 1 : post ? 0.5 : 0;
  ctx.strokeStyle = gold > 0.6 ? 'rgba(255,206,120,0.95)' : `rgba(${Math.round(lerp(150, 255, hot))},${Math.round(lerp(195, 110, hot))},${Math.round(lerp(255, 110, hot))},0.9)`; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 24px ${FONT}`; ctx.letterSpacing = '6px'; ctx.fillStyle = 'rgba(220,228,245,0.85)'; ctx.fillText('CARGA', x + w / 2 + 3, y + 30);
  ctx.save(); ctx.translate(x + w / 2, y + 86); ctx.scale(1 + 0.18 * pop, 1 + 0.18 * pop);
  ctx.font = `900 68px ${FONT}`; ctx.letterSpacing = '3px';
  const numCol = done ? '#ffd27a' : post ? lerpC('#ff6a5a', '#ffd27a', 1 - L) : lerpC('#f2ead8', '#ff5a4a', Math.min(1, L * 1.3));
  ctx.shadowColor = done || post ? 'rgba(255,190,90,0.95)' : `rgba(${Math.round(lerp(160, 255, L))},${Math.round(lerp(200, 80, L))},${Math.round(lerp(255, 80, L))},0.7)`; ctx.shadowBlur = 14 + 24 * pop;
  ctx.fillStyle = numCol; ctx.fillText(`${Math.round(kg)} KG`, 0, 0);
  ctx.restore();
  // barra
  const bx = x + 34, by = y + h - 26, bwid = w - 68;
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; rrect(ctx, bx, by, bwid, 10, 5); ctx.fill();
  const fillW = bwid * clamp(kg / 130);
  const gr = ctx.createLinearGradient(bx, 0, bx + bwid, 0);
  if (post) { gr.addColorStop(0, '#ffc860'); gr.addColorStop(1, '#ffe2a0'); } else { gr.addColorStop(0, '#9cc4ff'); gr.addColorStop(0.55, '#7a8cff'); gr.addColorStop(1, '#ff4a3a'); }
  ctx.fillStyle = gr; rrect(ctx, bx, by, Math.max(10, fillW), 10, 5); ctx.fill();
  ctx.restore();
  LABEL_BOXES.push({ txt: 'HUD', x0: x, x1: x + w, y0: y, y1: y + h });
}
const coldRim = { col: 'rgba(185,220,255,0.95)', dx: -1.6, dy: -1.6, wid: 1.9, blur: 5, a: 1 };
const goldRim = (a) => ({ col: 'rgba(255,208,130,0.95)', dx: 1.6, dy: -1.4, wid: 2.1, blur: 7, a });
const GSTY = { color: '#a9c4ea', back: '#7790b8', ink: '#081020', glow: 'rgba(120,170,255,0.4)', rgb: '150,200,255' };

// ------------------------------------------------------------------ render
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t), post = t >= T.DROP;
  LABEL_BOXES.length = 0;
  for (let b = 0; b < 3; b++) BLK[b] = {};
  applyCam(t, kp);
  const w = drawSky(t);
  setLights(t, kp);
  mistAt(t, w); dustAt(t, w);
  // protagonista primero (fija dónde están los bloques), luego las siluetas
  const A = protoAt(tq);
  const gold = post;
  const J = drawProto(PL[0], A, tq, fr, {
    color: '#f1e6d1', back: '#c2b49c', ink: '#120904', glow: gold ? 'rgba(255,190,100,0.55)' : 'rgba(255,180,90,0.3)', rim: gold ? goldRim(1) : coldRim,
    face: face({ ink: '#120904', smile: post ? lerp(0, 0.9, smooth(prog(tq, 8.3, 9.2))) : tq < EV.put[0] ? 0.35 : -0.3 - 0.4 * load01(tq), teeth: !post && tq > EV.put[2] - 0.05 && !A.lookBack, brow: !post && tq > EV.put[1] ? 1 : 0, wide: !!A.lookBack, closed: false }),
  });
  for (let b = 0; b < 3; b++) if (BLK[b].canvas && !BLK[b].transfer) BLK[b].world = plWorld(PL[0], BLK[b].canvas, A.hip.z);
  // bloques: al lanzarse pasan a 3D en el mismo punto de la pantalla, delante del plano del personaje
  updateBlocks3D(t);
  const GA = [0, 1, 2].map((i) => giverAt(i, tq));
  const GJ = GA.map((g, i) => drawGiver(i, PL[i + 1], g, tq, fr, { ...GSTY, rim: coldRim, face: face({ ink: GSTY.ink, grin: true, laugh: g.laugh || 0, happyEyes: !!g.laugh }) }));
  const chestW = J.chest ? J.world(J.chest) : null;
  goldAt(t, w, chestW); puffAt(t);
  renderer.render(scene, camera);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  const sunS = S(SUN.position.clone().add(camera.position));
  if (w > 0.01 && sunS[2] < 1) { halo(sunS[0], sunS[1], 560, '255,190,110', 0.55 * w); sunRays(sunS[0], sunS[1], w, t); }
  LANTERNS.forEach((L) => { const p = S(L.glass.getWorldPosition(V3(0, 0, 0))); if (p[2] < 1) halo(p[0], p[1], 150, '255,176,90', lerp(0.55, 0.25, w)); });
  if (post && chestW) { const hs = S(chestW); halo(hs[0], hs[1], 300 + 60 * kp, '255,196,110', 0.25 + 0.25 * kp); }
  if (!post && tq > 6.55) { const hs = S(chestW); halo(hs[0], hs[1], 220, '255,180,90', 0.35 * smooth(prog(tq, 6.55, 7.0))); }
  // gradación
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = `rgb(${[lerp(200, 255, w), lerp(212, 228, w), lerp(240, 200, w)].map(Math.round).join(',')})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const fl = post ? Math.exp(-(t - T.DROP) / 0.14) : 0;
  if (fl > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,140,${0.45 * fl})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  vignette(lerp(0.6, 0.42, w));
  cargaHud(t, kp);
  // etiqueta del bloque que traen (aparece encima del bloque mientras se lo meten)
  for (let b = 0; b < 3; b++) {
    const P = EV.put[b], a = smooth(prog(tq, P - 1.3, P - 1.05)) * (1 - smooth(prog(tq, P + 0.55, P + 0.8)));
    if (a <= 0.01) continue;
    const wpt = blockStage(b, tq) === 'giver' ? BLK[b].giverWorld : BLK[b].world || (BLK[b].canvas && plWorld(BLK[b].pl, BLK[b].canvas, BLK[b].z));
    if (!wpt) continue;
    const s = S(wpt.clone().add(V3(0, BLOCK.h / 2 + 0.12, 0)));
    const aIn = 1 - smooth(prog(t, 4.55, 4.8));                     // mientras está el texto de intro, la etiqueta va debajo de él
    label(BLOCK_NAMES[b], s[0], Math.max(SAFE.top + lerp(200, 368, aIn), s[1] - 30), a, '170,210,255', 30, P <= tq ? Math.exp(-(tq - P) / 0.15) : 0);
  }
  // textos (degradado oscuro detrás)
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.2, `rgba(4,4,6,${0.78 * a})`); g.addColorStop(0.8, `rgba(4,4,6,${0.78 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const TY = SAFE.top + 185;
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 4.55, 4.8)));
  band(TY - 20, TY + 150, aIntro);
  caption('DECIR “SÍ” A TODOS', TY + 52, aIntro, '#e6eefb', 56);
  caption('TIENE UN PRECIO.', TY + 120, aIntro, '#ffb4a0', 56);
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.14)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.14));
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  band(TY - 20, TY + (a2 > 0 ? 270 : 130), Math.max(a1, a2));
  caption('NO TE ROMPAS LA ESPALDA', TY + 56, a1, '#fff1d6', 58, pop(SH.txt1));
  caption('CARGANDO MOCHILAS', TY + 140, a2, '#ffcf73', 58, pop(SH.txt2));
  caption('QUE NO SON TUYAS.', TY + 210, a2, '#ffcf73', 58, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__labels = LABEL_BOXES.slice();
  window.__state = { J, A, GA, fly: [0, 1, 2].map((b) => flyState(b, t)) };
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop;
  KICKS = SH.kicks.map((k) => k.t); STEPS = EV.steps; buildSteps();
  // dónde se pone cada silueta al meter el bloque: su cadera ~0.4 m detrás de la ranura, vista desde la cámara de ese instante
  for (let i = 0; i < 3; i++) {
    const P = EV.put[i] - 0.5; applyCam(P, 0);
    const slot = V3(protoX(P).x - 0.32, 1.45, ZP), d = slot.clone().sub(camera.position), s = (ZG - camera.position.z) / d.z;
    GIVER_PUTX[i] = camera.position.x + d.x * s - 0.42;
  }
  // punto exacto (determinista) donde cada bloque pasa de la pila 2D al vuelo 3D: el de su último cuadro en la mano
  for (let b = 0; b < 3; b++) {
    const tg = Math.ceil(tossOf(b) * AFPS - 1e-6) / AFPS - 1 / AFPS;
    for (let k = 0; k < 3; k++) BLK[k] = {};
    applyCam(tg, 0); const A = protoAt(tg);
    drawProto(PL[0], A, tg, 0, { face: () => {}, color: '#fff', back: '#fff', ink: '#000', glow: 'none', rim: null });
    const c = BLK[b].canvas;
    FLY0[b] = { p: plWorld(PL[0], c, A.hip.z + 0.05 + BLOCK.d / 2 + 0.06), rx: 0, rz: -(BLK[b].ang || 0), tg };
  }
  for (let k = 0; k < 3; k++) BLK[k] = {};
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  return { SH: { drop: SH.drop, putX: GIVER_PUTX.map((v) => +v.toFixed(2)) } };
};
window.__flycheck = () => {
  const out = [];
  for (let b = 0; b < 3; b++) {
    let worst = 9, at = 0;
    const t0 = Math.ceil(tossOf(b) * AFPS - 1e-6) / AFPS;
    for (let t = t0; t < t0 + 2.4; t += 1 / 120) {
      const fs = flyState(b, t); if (!fs) continue;
      const m = BLOCKS[b]; m.position.copy(fs.p); m.rotation.copy(fs.e); m.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(m);
      // tablero+bordillo: z < 1.15 y y < 0.11 ; costado del puente (cornisa/arcos/pilas): z < 1.27 y y < 0.11
      const clearZ = bb.min.z - 1.27, clearY = bb.min.y - CURB.h;
      const c = Math.max(clearZ, clearY);
      if (c < worst) { worst = c; at = t; }
    }
    out.push([+worst.toFixed(3), +at.toFixed(2)]);
  }
  return out;
};
window.__dbg = () => ({ STEP_X, GIVER_PUTX, FLY0: FLY0.map((f) => f && [f.p.x, f.p.y, f.p.z, f.tg]) });
window.__ready = true;
