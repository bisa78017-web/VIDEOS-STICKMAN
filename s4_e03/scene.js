// S4 E03 (ES) - "EL PRECIO DEL PROMEDIO" - temporada 4, formato narrado cinematográfico, 100% original
// Oficina gris-azul en bucle: reloj de 9 a 5, panel L M X J V tachándose, filas de siluetas tecleando igual. En "Espera"
// un freno seco congela el bucle y él se levanta hacia la luz. Visiones doradas flotantes (libertad, un reloj sin cadenas,
// un abrazo), luego el contraste frío: tirado en el sofá con el celular mientras las visiones se alejan. Pasillo monumental
// de 10 puertas: la #1 se le cierra en la cara (primera grieta), la #2 se rompe y los demás se rinden ahí; con las grietas
// ya doradas abre la #10 y estalla la luz ámbar. Final: la multitud abajo mira una estrella sin moverse; él sube de perfil
// la gran escalera dorada hacia el amanecer, sin nadie que aplauda.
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
const OX = 0, LX = 40, CX = 80, SX = 120;
const woodM = stdM('#ffffff', { map: tiled(T_WOOD, 3, 3), roughness: 0.55, metalness: 0.05 });
const trimM = stdM('#1a2230', { roughness: 0.6, metalness: 0.2 });
const darkWood = stdM('#3a2618', { roughness: 0.6 });
// oficina: dos filas de puestos de perfil (todos miran hacia +x)
const DESK_TOP = 0.74, SEAT_Y = 0.45;
const ROWS = [0.0, -1.85];
const ST_FRONT = [-2.75, -0.35, 2.05], ST_BACK = [-3.95, -1.55, 0.85, 3.25];
const HERO_SX = -0.35;                                                  // su silla (x del asiento)
const KBD = (sx) => sx + 0.6;                                          // teclado
const OFF_BZ = -3.4;                                                   // pared del fondo
// salón oscuro (visiones) y sofá
const SOFA = { x0: LX - 2.4, x1: LX - 1.2, z0: -1.1, z1: -0.2, seat: 0.44 };
const VP = { x: LX - 0.6, z: 0.1 };                                    // donde está de pie frente a las visiones
// pasillo monumental: 10 puertas transversales (se cruzan de perfil)
const GATE = (k) => CX + (k - 1) * 2.4;                                // k = 1..10
const DOOR_Z0 = -1.05, DOOR_Z1 = 0.65, DOOR_H = 3.0, LANE_Z = -0.2;
// escalera dorada final
const STEP_RUN = 0.36, STEP_RISE = 0.18, STEP_N = 22;
const stepTop = (k) => (k + 1) * STEP_RISE;                            // k = 0..N-1
const stepCx = (k) => SX + (k + 0.5) * STEP_RUN;
const TOPX = SX + STEP_N * STEP_RUN, TOPY = STEP_N * STEP_RISE;
const CROWD_Z = -4.2, LOW_Y = -2.4, EDGE_Z = -1.7;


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


// ------------------------------------------------------------------ oficina cubicular gris-azul (bucle de 9 a 5)
function carpetTex() {
  const [c, g] = canvas(512, 512), r = mulberry32(5);
  g.fillStyle = '#3a4252'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 128) for (let x = 0; x < 512; x += 128) { g.fillStyle = ((x + y) / 128) % 2 ? '#3e4656' : '#363e4e'; g.fillRect(x, y, 128, 128); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '160,175,200'},${r() * 0.08})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
  return cvTex(c);
}
function fabricTex(base, seed) {
  const [c, g] = canvas(256, 256), r = mulberry32(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '200,210,230'},${r() * 0.07})`; g.fillRect(r() * 256, r() * 256, 1, 1 + r() * 3); }
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 6; g.strokeRect(0, 0, 256, 256);
  return cvTex(c);
}
function screenTex(seed) {
  const [c, g] = canvas(512, 320), r = mulberry32(seed);
  g.fillStyle = '#9fb4d8'; g.fillRect(0, 0, 512, 320);
  g.fillStyle = '#4a6494'; g.fillRect(0, 0, 512, 34);
  g.strokeStyle = 'rgba(40,60,100,0.45)'; g.lineWidth = 1.5;
  for (let y = 54; y < 320; y += 22) { g.beginPath(); g.moveTo(14, y); g.lineTo(498, y); g.stroke(); }
  for (let x = 14; x < 500; x += 96) { g.beginPath(); g.moveTo(x, 44); g.lineTo(x, 310); g.stroke(); }
  for (let y = 58; y < 300; y += 22) for (let x = 20; x < 480; x += 96) if (r() < 0.8) { g.fillStyle = 'rgba(30,45,80,0.55)'; g.fillRect(x, y, 30 + r() * 50, 8); }
  return cvTex(c);
}
function windowTex() {
  const [c, g] = canvas(1024, 512), r = mulberry32(9);
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#8a96a8'); gr.addColorStop(0.6, '#a4aebc'); gr.addColorStop(1, '#6a7484');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 26; i++) { const x = i * 40 + r() * 20, w = 30 + r() * 46, h = 120 + r() * 240; g.fillStyle = `rgba(70,80,98,${0.55 + r() * 0.3})`; g.fillRect(x, 512 - h, w, h); for (let y = 512 - h + 10; y < 500; y += 18) for (let xx = x + 5; xx < x + w - 6; xx += 10) if (r() < 0.25) { g.fillStyle = 'rgba(200,210,225,0.25)'; g.fillRect(xx, y, 5, 8); } }
  g.strokeStyle = 'rgba(220,228,240,0.18)'; g.lineWidth = 1.2;
  for (let i = 0; i < 160; i++) { const x = r() * 1024, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + 18 + r() * 20); g.stroke(); }
  return cvTex(c);
}
const OFFICE = new THREE.Group(); scene.add(OFFICE);
const offWall = stdM('#ffffff', { map: tiled(fabricTex('#4c5668', 3), 6, 2), roughness: 0.95, metalness: 0 });
const partM = stdM('#ffffff', { map: tiled(fabricTex('#56627a', 7), 2, 1), roughness: 0.95, metalness: 0 });
const deskM = stdM('#b8bcc4', { roughness: 0.55, metalness: 0.1 });
const metalM = stdM('#2a3040', { roughness: 0.4, metalness: 0.6 });
const CHAIRS = [];
const MONS = [];
{
  const g = OFFICE;
  box(g, stdM('#ffffff', { map: tiled(carpetTex(), 8, 6), roughness: 0.95, metalness: 0 }), -8, 8, -0.06, 0, OFF_BZ, 8);
  // pared del fondo con un ventanal gris de lluvia y una ventana alta a la izquierda (por donde entra la luz)
  const WY = [1.0, 2.75], WIN = [-1.6, 3.6];
  box(g, offWall, -8, WIN[0], 0, 3.4, OFF_BZ - 0.15, OFF_BZ); box(g, offWall, WIN[1], 8, 0, 3.4, OFF_BZ - 0.15, OFF_BZ);
  box(g, offWall, WIN[0], WIN[1], 0, WY[0], OFF_BZ - 0.15, OFF_BZ); box(g, offWall, WIN[0], WIN[1], WY[1], 3.4, OFF_BZ - 0.15, OFF_BZ);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(WIN[1] - WIN[0], WY[1] - WY[0]), basic(col('#ffffff'), { map: windowTex(), fog: false }));
  glass.position.set((WIN[0] + WIN[1]) / 2, (WY[0] + WY[1]) / 2, OFF_BZ - 0.12); g.add(glass);
  for (let x = WIN[0]; x <= WIN[1] + 0.01; x += (WIN[1] - WIN[0]) / 4) box(g, trimM, x - 0.03, x + 0.03, WY[0], WY[1], OFF_BZ - 0.1, OFF_BZ + 0.02);
  box(g, trimM, WIN[0] - 0.05, WIN[1] + 0.05, WY[0] - 0.06, WY[0], OFF_BZ - 0.1, OFF_BZ + 0.08); box(g, trimM, WIN[0] - 0.05, WIN[1] + 0.05, WY[1], WY[1] + 0.05, OFF_BZ - 0.1, OFF_BZ + 0.03);
  box(g, offWall, -8.15, -8, 0, 3.4, OFF_BZ, 8); box(g, offWall, 8, 8.15, 0, 3.4, OFF_BZ, 8);
  box(g, stdM('#d0d4dc', { roughness: 0.9 }), -8, 8, 3.4, 3.45, OFF_BZ, 8);
  box(g, trimM, -8, 8, 0, 0.1, OFF_BZ, OFF_BZ + 0.03);
  // paneles fluorescentes del techo
  for (let i = -2; i <= 2; i++) for (const z of [-2.4, -0.8, 0.8]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.03, 0.5), basic(col('#dfe8ff'))); p.position.set(i * 2.6, 3.38, z); g.add(p); }
  // archivadores y un dispensador de agua al fondo
  for (const x of [-6.8, -6.2, 5.6]) { box(g, stdM('#6a7284', { metalness: 0.5, roughness: 0.4 }), x - 0.28, x + 0.28, 0, 1.3, OFF_BZ + 0.05, OFF_BZ + 0.65); for (let k = 0; k < 3; k++) box(g, metalM, x - 0.1, x + 0.1, 0.3 + k * 0.4, 0.33 + k * 0.4, OFF_BZ + 0.65, OFF_BZ + 0.67); }
  cyl(g, stdM('#d8dce4', { roughness: 0.5 }), 6.6, 0, 1.0, OFF_BZ + 0.4, 0.18, 0.18, 16);
  cyl(g, stdM('#8ab0e0', { transparent: true, opacity: 0.55, roughness: 0.1 }), 6.6, 1.0, 1.45, OFF_BZ + 0.4, 0.15, 0.15, 16);
  // puestos: mesa, monitor (girado hacia la cámara), teclado, taza, mampara y silla de oficina
  const station = (sx, rz, k, hero) => {
    box(g, deskM, sx + 0.42, sx + 1.22, DESK_TOP - 0.04, DESK_TOP, rz - 0.55, rz + 0.55);
    for (const z of [rz - 0.5, rz + 0.5]) box(g, metalM, sx + 1.12, sx + 1.17, 0, DESK_TOP - 0.04, z - 0.025, z + 0.025);
    box(g, metalM, sx + 1.12, sx + 1.17, 0.1, 0.16, rz - 0.5, rz + 0.5);
    const mg = new THREE.Group(); mg.position.set(sx + 1.0, DESK_TOP, rz - 0.05); mg.rotation.y = -Math.PI / 2 + 0.75; g.add(mg);
    box(mg, metalM, -0.04, 0.04, 0, 0.22, -0.03, 0.03); box(mg, metalM, -0.12, 0.12, 0, 0.015, -0.09, 0.09);
    box(mg, stdM('#14171e', { metalness: 0.5, roughness: 0.4 }), -0.3, 0.3, 0.2, 0.56, -0.035, 0.0);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.33), basic(col('#ffffff'), { map: screenTex(11 + k) })); scr.position.set(0, 0.38, 0.003); mg.add(scr);
    MONS.push(scr);
    box(g, stdM('#22262e', { roughness: 0.6 }), KBD(sx) - 0.08, KBD(sx) + 0.08, DESK_TOP, DESK_TOP + 0.02, rz - 0.22, rz + 0.22);
    cyl(g, stdM(hero ? '#c8a070' : '#9aa4b8', { roughness: 0.5 }), sx + 0.95, DESK_TOP, DESK_TOP + 0.1, rz + 0.36, 0.04, 0.04, 14);
    for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.29), stdM('#d0d6e2', { roughness: 0.9 })); p.rotation.set(-Math.PI / 2, 0, 0.1 * i - 0.1); p.position.set(sx + 0.82, DESK_TOP + 0.002 + i * 0.002, rz - 0.38 + i * 0.03); g.add(p); }
    box(g, partM, sx - 0.75, sx + 1.34, 0, 1.0, rz - 0.8, rz - 0.74); box(g, trimM, sx - 0.75, sx + 1.34, 1.0, 1.03, rz - 0.81, rz - 0.73);
    box(g, partM, sx + 1.28, sx + 1.34, 0, 1.22, rz - 0.74, rz + 0.45); box(g, trimM, sx + 1.27, sx + 1.35, 1.22, 1.25, rz - 0.74, rz + 0.45);
    // silla (el asiento lo ocupa la cadera del personaje; el respaldo queda detrás de su espalda)
    const c = new THREE.Group(); c.position.set(sx, 0, rz); g.add(c);
    const cm = stdM('#1c2232', { roughness: 0.7, metalness: 0.2 });
    box(c, cm, -0.2, 0.2, SEAT_Y - 0.07, SEAT_Y, -0.22, 0.22);
    box(c, cm, -0.3, -0.25, SEAT_Y + 0.04, 0.92, -0.2, 0.2);
    box(c, metalM, -0.26, -0.2, SEAT_Y - 0.03, SEAT_Y + 0.12, -0.03, 0.03);
    cyl(c, metalM, 0, 0.06, SEAT_Y - 0.07, 0, 0.025, 0.025, 8);
    for (let a = 0; a < 5; a++) { const an = a * Math.PI * 2 / 5; rod(c, metalM, V3(0, 0.06, 0), V3(Math.cos(an) * 0.26, 0.03, Math.sin(an) * 0.26), 0.018, 6); }
    CHAIRS.push({ g: c, sx, rz, hero });
  };
  ST_BACK.forEach((sx, k) => station(sx, ROWS[1], k + 3, false));
  ST_FRONT.forEach((sx, k) => station(sx, ROWS[0], k, sx === HERO_SX));
  // plantas de plástico
  for (const [x, z] of [[-7.2, -2.6], [7.2, -2.6]]) { cyl(g, stdM('#2a3040'), x, 0, 0.5, z, 0.22, 0.26, 14); const r = mulberry32(3); for (let k = 0; k < 8; k++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.18 + r() * 0.1, 8, 6), stdM('#3a5048', { roughness: 1 })); lf.position.set(x + (r() - 0.5) * 0.4, 0.7 + r() * 0.8, z + (r() - 0.5) * 0.3); g.add(lf); } }
}
const HERO_CHAIR = CHAIRS.find((c) => c.hero);
// reloj de pared (9 a 5 en bucle) y panel L M X J V
const WCLOCK = (() => {
  const gr = new THREE.Group(); gr.position.set(-2.45, 2.55, OFF_BZ + 0.04); OFFICE.add(gr);
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#e8ecf2'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  g.strokeStyle = '#1a1e28'; g.lineWidth = 18; g.beginPath(); g.arc(256, 256, 242, 0, 7); g.stroke();
  g.fillStyle = '#1a1e28'; g.font = '700 64px "Inter", "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let h = 1; h <= 12; h++) { const a = h / 12 * Math.PI * 2; g.fillText(String(h), 256 + Math.sin(a) * 180, 256 - Math.cos(a) * 180); }
  for (let m = 0; m < 60; m++) { const a = m / 60 * Math.PI * 2, r0 = m % 5 ? 222 : 210; g.lineWidth = m % 5 ? 3 : 7; g.beginPath(); g.moveTo(256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0); g.lineTo(256 + Math.sin(a) * 236, 256 - Math.cos(a) * 236); g.stroke(); }
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), new THREE.MeshStandardMaterial({ map: cvTex(c), roughness: 0.5, emissive: col('#ffffff'), emissiveMap: cvTex(c), emissiveIntensity: 0.12 })); gr.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.03, 10, 48), metalM); gr.add(rim);
  const mk = (L, w) => { const p = new THREE.Group(); p.position.z = 0.02; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, L), basic(col('#10141c'))); m.position.y = L / 2 - 0.03; p.add(m); gr.add(p); return p; };
  const hh = mk(0.22, 0.035), mh = mk(0.33, 0.022);
  const sh = mk(0.36, 0.008); sh.children[0].material.color.set('#c03030');
  return { gr, hh, mh, sh };
})();
const CAL = (() => {
  const [c, g] = canvas(1024, 320);
  const tex = cvTex(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.6), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, emissive: col('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.35 }));
  m.position.set(-4.5, 2.3, OFF_BZ + 0.03); OFFICE.add(m);
  box(OFFICE, trimM, -5.48, -3.52, 1.97, 2.0, OFF_BZ, OFF_BZ + 0.08);
  return { c, g, tex, m };
})();
// luz fría de fluorescentes y la luz cálida que entra por el ventanal cuando todo se congela
const OFF_LIGHTS = [-3.4, 0, 3.4].map((x) => { const L = new THREE.PointLight(col('#c8d8ff'), 3.0, 9, 1.1); L.position.set(x, 3.1, -0.6); OFFICE.add(L); return L; });
const offRim = new THREE.PointLight(col('#9ec4ff'), 2.4, 7, 1.2); offRim.position.set(-2.2, 1.8, 1.8); OFFICE.add(offRim);
const BEAM = (() => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.6, 6.5, 32, 1, true), new THREE.MeshBasicMaterial({ color: col('#ffc878'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
  const top = V3(-1.25, 2.6, OFF_BZ + 0.1), bot = V3(HERO_SX + 0.1, 0, 0.35), d = top.clone().sub(bot);
  m.geometry = new THREE.CylinderGeometry(0.35, 1.25, d.length(), 32, 1, true);
  m.position.copy(top.clone().add(bot).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); m.renderOrder = 6; OFFICE.add(m);
  const L = new THREE.SpotLight(col('#ffbe70'), 0, 12, 0.55, 0.6, 1.0); L.position.set(-1.25, 2.6, OFF_BZ + 0.3); L.target.position.set(HERO_SX + 0.1, 0, 0.35); OFFICE.add(L); OFFICE.add(L.target);
  return { m, L };
})();


// ------------------------------------------------------------------ salón oscuro: visiones doradas y el sofá del celular
function paperTex(seed) {
  const [c, g] = canvas(512, 512), r = mulberry32(seed);
  g.fillStyle = '#2a3346'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < 512; x += 64) { g.fillStyle = 'rgba(160,180,220,0.07)'; g.beginPath(); g.moveTo(x, y + 10); g.lineTo(x + 14, y + 32); g.lineTo(x, y + 54); g.lineTo(x - 14, y + 32); g.closePath(); g.fill(); }
  for (let i = 0; i < 26; i++) { const x = r() * 512, y = r() * 512, R = 20 + r() * 70; const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, 'rgba(70,60,40,0.18)'); gr.addColorStop(1, 'rgba(70,60,40,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
  return cvTex(c);
}
function dustyTex(base, seed) {
  const [c, g] = canvas(512, 512), r = mulberry32(seed);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(200,205,215,${r() * 0.16})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3); }
  for (let i = 0; i < 30; i++) { const x = r() * 512, y = r() * 512, R = 30 + r() * 80; const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, 'rgba(190,195,205,0.14)'); gr.addColorStop(1, 'rgba(190,195,205,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
  return cvTex(c);
}
const LIV = new THREE.Group(); LIV.visible = false; scene.add(LIV);
const TV = (() => {
  const g = new THREE.Group(); g.position.set(LX + 0.35, 0, -1.95); g.rotation.y = -0.55; LIV.add(g);
  box(g, stdM('#2a2018', { roughness: 0.7 }), -0.55, 0.55, 0, 0.45, -0.22, 0.22);
  box(g, stdM('#0c0e12', { roughness: 0.4, metalness: 0.4 }), -0.5, 0.5, 0.5, 1.1, -0.06, 0.02);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.54), basic(col('#4a6aa0'))); scr.position.set(0, 0.8, 0.025); g.add(scr);
  box(g, stdM('#0c0e12'), -0.06, 0.06, 0.45, 0.5, -0.05, 0.05);
  const L = new THREE.PointLight(col('#7aa0ff'), 1.8, 4, 1.3); L.position.set(0, 0.85, 0.6); g.add(L);
  return { g, scr, L };
})();
{
  const g = LIV;
  box(g, stdM('#ffffff', { map: tiled(T_WOOD, 3, 3), roughness: 0.7, color: col('#7a7a86') }), LX - 4.8, LX + 4.8, -0.06, 0, -2.6, 7);
  const wp = stdM('#ffffff', { map: tiled(paperTex(62), 5, 2), roughness: 0.95 });
  box(g, wp, LX - 4.8, LX + 4.8, 0, 3.1, -2.75, -2.6);
  box(g, wp, LX - 4.95, LX - 4.8, 0, 3.1, -2.6, 7); box(g, wp, LX + 4.8, LX + 4.95, 0, 3.1, -2.6, 7);
  box(g, stdM('#14161c', { roughness: 1 }), LX - 4.8, LX + 4.8, 3.1, 3.15, -2.6, 7);
  box(g, stdM('#2a2220', { roughness: 0.8 }), LX - 4.8, LX + 4.8, 0, 0.1, -2.6, -2.57);
  // persiana cerrada con rendijas de luz fría
  const WX0 = LX + 1.5, WX1 = LX + 3.1;
  box(g, trimM, WX0 - 0.05, WX1 + 0.05, 0.95, 2.45, -2.6, -2.55);
  for (let k = 0; k < 14; k++) { const yy = 1.0 + k * 0.1; box(g, stdM('#8a92a6', { roughness: 0.7, emissive: col('#3a4a6a'), emissiveIntensity: 0.25 }), WX0, WX1, yy, yy + 0.075, -2.55, -2.53); }
  // sofá azul cubierto de polvo (respaldo hacia -x)
  const fab = stdM('#ffffff', { map: dustyTex('#3c4660', 71), roughness: 1 }), fabD = stdM('#ffffff', { map: dustyTex('#2c3448', 73), roughness: 1 });
  box(g, fabD, SOFA.x0, SOFA.x1, 0, SOFA.seat - 0.12, SOFA.z0, SOFA.z1);
  box(g, fab, SOFA.x0 + 0.18, SOFA.x1, SOFA.seat - 0.12, SOFA.seat, SOFA.z0 + 0.14, SOFA.z1 - 0.14);
  box(g, fab, SOFA.x0, SOFA.x0 + 0.2, SOFA.seat - 0.12, 1.02, SOFA.z0, SOFA.z1);
  box(g, fab, SOFA.x0, SOFA.x1, SOFA.seat - 0.12, 0.66, SOFA.z0, SOFA.z0 + 0.14);
  box(g, fab, SOFA.x0, SOFA.x1, SOFA.seat - 0.12, 0.66, SOFA.z1 - 0.14, SOFA.z1);
  for (const [x, z] of [[SOFA.x0 + 0.05, SOFA.z0 + 0.05], [SOFA.x1 - 0.05, SOFA.z0 + 0.05], [SOFA.x0 + 0.05, SOFA.z1 - 0.05], [SOFA.x1 - 0.05, SOFA.z1 - 0.05]]) cyl(g, darkWood, x, -0.0, 0.06, z, 0.03, 0.03, 8);
  const cush = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.4), fab); cush.position.set(SOFA.x0 + 0.3, 0.68, SOFA.z0 + 0.38); cush.rotation.z = -0.2; g.add(cush);
  // lámpara de pie con telaraña, periódicos viejos, alfombra gastada, reloj parado, calendario de hace años
  cyl(g, stdM('#3a3a40', { metalness: 0.5, roughness: 0.5 }), LX - 3.2, 0, 1.55, -1.95, 0.03, 0.02, 8);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.3, 20, 1, true), stdM('#ffffff', { map: dustyTex('#8a8070', 75), side: THREE.DoubleSide, emissive: col('#4a4030'), emissiveIntensity: 0.6 })); shade.position.set(LX - 3.2, 1.62, -1.95); g.add(shade);
  cyl(g, stdM('#3a3a40'), LX - 3.2, 0, 0.03, -1.95, 0.2, 0.2, 16);
  const web = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints((() => { const p = [], c = V3(LX - 3.2, 1.75, -1.95), e = [V3(LX - 4.78, 2.4, -2.58), V3(LX - 3.6, 3.08, -2.58), V3(LX - 4.78, 1.4, -2.2)]; for (const q of e) { p.push(c, q); } for (let k = 1; k < 6; k++) for (let i = 0; i < 3; i++) { p.push(c.clone().lerp(e[i], k / 6), c.clone().lerp(e[(i + 1) % 3], k / 6)); } return p; })()), new THREE.LineBasicMaterial({ color: col('#c8ccd8'), transparent: true, opacity: 0.4 }));
  g.add(web);
  const r = mulberry32(81);
  for (let k = 0; k < 7; k++) box(g, stdM(['#b8b4a8', '#a8a498', '#c8c4b8'][k % 3], { roughness: 1 }), SOFA.x1 + 0.15, SOFA.x1 + 0.6, 0.0 + k * 0.035, 0.03 + k * 0.035, -0.25 + (r() - 0.5) * 0.06, 0.1 + (r() - 0.5) * 0.06);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), stdM('#ffffff', { map: dustyTex('#3a2e38', 77), roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(LX - 0.6, 0.004, -0.4); g.add(rug);
  const cg = new THREE.Group(); cg.position.set(LX + 0.95, 2.15, -2.59); g.add(cg);
  const cf = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), stdM('#c8c8c0', { roughness: 0.8 })); cf.position.z = 0.02; cg.add(cf);
  const hand = (a, L, w) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(w, L), basic(col('#1a1a1a'))); h.position.set(Math.sin(a) * L / 2, Math.cos(a) * L / 2, 0.025); h.rotation.z = -a; cg.add(h); };
  hand(0.3, 0.11, 0.018); hand(2.1, 0.16, 0.012);
  const ct = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.02, 8, 32), stdM('#3a3026')); ct.position.z = 0.02; cg.add(ct);
  // mesita con mando y plato
  box(g, darkWood, SOFA.x1 + 0.05, SOFA.x1 + 0.55, 0, 0.4, -1.05, -0.65);
  box(g, stdM('#0c0c10'), SOFA.x1 + 0.2, SOFA.x1 + 0.36, 0.4, 0.42, -0.9, -0.84);
}
const livL = new THREE.PointLight(col('#a8b8d8'), 3.2, 9, 1.1); livL.position.set(LX - 0.5, 2.8, 0.4); LIV.add(livL);
const sofaL = new THREE.PointLight(col('#b8c8f0'), 2.6, 4.5, 1.3); sofaL.position.set(SOFA.x1 + 0.6, 1.7, 0.9); LIV.add(sofaL);
const livRim = new THREE.PointLight(col('#9ec4ff'), 2.2, 7, 1.2); livRim.position.set(LX + 2.6, 1.8, 1.4); LIV.add(livRim);
// visiones doradas flotantes: horizonte abierto, reloj sin cadenas, dos siluetas abrazándose
function visionTex(kind) {
  const [c, g] = canvas(512, 384), r = mulberry32(90 + kind);
  if (kind === 0) {
    const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#3a2a58'); gr.addColorStop(0.45, '#f0a060'); gr.addColorStop(0.6, '#ffe0a0'); gr.addColorStop(1, '#4a3a5a');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
    const sg = g.createRadialGradient(256, 230, 0, 256, 230, 120); sg.addColorStop(0, 'rgba(255,250,220,1)'); sg.addColorStop(0.3, 'rgba(255,220,150,0.8)'); sg.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = sg; g.fillRect(0, 0, 512, 384);
    g.fillStyle = '#2a1e34'; g.beginPath(); g.moveTo(0, 384); for (let x = 0; x <= 512; x += 16) g.lineTo(x, 250 + 30 * Math.sin(x * 0.013) + 14 * Math.sin(x * 0.05) + (x < 200 ? (200 - x) * 0.25 : 0)); g.lineTo(512, 384); g.fill();
    g.fillStyle = 'rgba(255,220,160,0.35)'; for (let y = 300; y < 384; y += 9) g.fillRect(256 - (y - 290) * 0.6, y, (y - 290) * 1.2, 3);
  } else if (kind === 1) {
    const gr = g.createRadialGradient(256, 192, 10, 256, 192, 300); gr.addColorStop(0, '#ffe8b0'); gr.addColorStop(1, '#a86a30');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
    g.fillStyle = '#fff6e0'; g.beginPath(); g.arc(256, 192, 120, 0, 7); g.fill(); g.strokeStyle = '#5a3a18'; g.lineWidth = 10; g.stroke();
    g.lineWidth = 5; for (let h = 0; h < 12; h++) { const a = h / 12 * 6.283; g.beginPath(); g.moveTo(256 + Math.sin(a) * 96, 192 - Math.cos(a) * 96); g.lineTo(256 + Math.sin(a) * 110, 192 - Math.cos(a) * 110); g.stroke(); }
    g.lineWidth = 9; g.beginPath(); g.moveTo(256, 192); g.lineTo(256 + 60, 192 - 30); g.moveTo(256, 192); g.lineTo(256 - 10, 192 - 85); g.stroke();
    // cadenas rotas a los lados
    const link = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = '#5a3a18'; g.lineWidth = 7; g.beginPath(); g.ellipse(0, 0, 18, 10, 0, 0, 7); g.stroke(); g.restore(); };
    for (let k = 0; k < 4; k++) { link(40 + k * 30, 120 + k * 14, 0.4); link(472 - k * 30, 270 - k * 14, 0.4); }
    g.strokeStyle = '#fff2c8'; g.lineWidth = 4; for (const [x, y] of [[166, 172], [346, 214]]) { for (let k = 0; k < 5; k++) { const a = k * 1.25 + 0.3; g.beginPath(); g.moveTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); g.stroke(); } }
  } else {
    const gr = g.createRadialGradient(256, 170, 10, 256, 200, 300); gr.addColorStop(0, '#fff0c8'); gr.addColorStop(0.5, '#f0a050'); gr.addColorStop(1, '#5a2e20');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
    g.fillStyle = '#3a1c10'; g.fillRect(0, 330, 512, 54);
    // dos figuras abrazadas (tinta)
    g.strokeStyle = '#2a140a'; g.fillStyle = '#2a140a'; g.lineCap = 'round'; g.lineWidth = 16;
    const fig = (x, s) => { g.beginPath(); g.arc(x, 128, 26, 0, 7); g.fill(); g.beginPath(); g.moveTo(x, 156); g.lineTo(x + s * 4, 250); g.lineTo(x - s * 14, 330); g.moveTo(x + s * 4, 250); g.lineTo(x + s * 22, 330); g.stroke(); };
    fig(226, -1); fig(290, 1);
    g.beginPath(); g.moveTo(226, 180); g.quadraticCurveTo(262, 200, 296, 176); g.moveTo(290, 186); g.quadraticCurveTo(256, 214, 220, 190); g.stroke();
  }
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(255,240,200,${r() * 0.07})`; g.fillRect(r() * 512, r() * 384, 1 + r() * 2, 1 + r() * 2); }
  return cvTex(c);
}
const VISIONS = [0, 1, 2].map((k) => {
  const gr = new THREE.Group(); gr.visible = false; LIV.add(gr);
  const t = visionTex(k);
  const img = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.54), basic(col('#ffffff'), { map: t, transparent: true, opacity: 1 })); img.renderOrder = 4; gr.add(img);
  const fm = new THREE.MeshStandardMaterial({ map: T_GOLD, color: col('#ffffff'), roughness: 0.3, metalness: 0.8, emissive: col('#ffb050'), emissiveMap: T_GOLD, emissiveIntensity: 0.9, transparent: true });
  for (const [x0, x1, y0, y1] of [[-0.41, 0.41, 0.27, 0.33], [-0.41, 0.41, -0.33, -0.27], [-0.41, -0.36, -0.27, 0.27], [0.36, 0.41, -0.27, 0.27]]) box(gr, fm, x0, x1, y0, y1, -0.02, 0.02);
  const L = new THREE.PointLight(col('#ffc070'), 0, 3.2, 1.3); L.position.z = 0.35; gr.add(L);
  return { gr, img, fm, L };
});

// ------------------------------------------------------------------ pasillo monumental de las 10 puertas
function plaqueTex(label, gold) {
  const [c, g] = canvas(256, 128);
  g.fillStyle = gold ? '#5a3a14' : '#141a26'; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = gold ? '#ffd27a' : '#8aa6d8'; g.lineWidth = 8; g.strokeRect(6, 6, 244, 116);
  g.font = '900 84px "Inter", "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = gold ? '#ffe2a0' : '#cfe0ff'; g.shadowColor = gold ? '#ffb040' : '#6a9aff'; g.shadowBlur = 14; g.fillText(label, 128, 70);
  return cvTex(c);
}
function doorTex(seed, gold) {
  const [c, g] = canvas(256, 512), r = mulberry32(seed);
  g.fillStyle = gold ? '#8a5a24' : '#3a4660'; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '200,210,230'},${r() * 0.06})`; g.fillRect(r() * 256, r() * 512, 1 + r() * 3, 1 + r() * 3); }
  g.strokeStyle = gold ? 'rgba(255,220,150,0.8)' : 'rgba(120,150,200,0.45)'; g.lineWidth = 6;
  for (const [x, y, w, h] of [[28, 30, 200, 200], [28, 270, 200, 210]]) { g.strokeRect(x, y, w, h); g.strokeRect(x + 16, y + 16, w - 32, h - 32); }
  g.fillStyle = gold ? '#ffd27a' : '#6a7a9a'; g.beginPath(); g.arc(220, 260, 10, 0, 7); g.fill();
  return cvTex(c);
}
const CORR = new THREE.Group(); CORR.visible = false; scene.add(CORR);
const corrStone = stdM('#ffffff', { map: tiled(T_STONE, 5, 2), roughness: 0.75, metalness: 0.05, color: col('#6a7488') });
const corrDark = stdM('#ffffff', { map: tiled(T_STONE, 2, 3), roughness: 0.8, metalness: 0.05, color: col('#4a5266') });
const DOORS = [];
{
  const g = CORR;
  box(g, stdM('#ffffff', { map: tiled(T_STONE, 24, 5), roughness: 0.28, metalness: 0.35, color: col('#3c4456') }), CX - 10, CX + 32, -0.08, 0, -2.4, 6);
  box(g, corrStone, CX - 10, CX + 32, 0, 6.6, -2.6, -2.4);
  box(g, stdM('#0c0f16', { roughness: 1 }), CX - 10, CX + 32, 6.6, 6.7, -2.6, 2.0);
  // alfombra central fría a lo largo del pasillo
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(42, 0.9), stdM('#2a3450', { roughness: 0.95 })); rug.rotation.x = -Math.PI / 2; rug.position.set(CX + 11, 0.003, LANE_Z); g.add(rug);
  for (let k = 1; k <= 10; k++) {
    const x = GATE(k), gold = k === 10, pm = gold ? stdM('#ffffff', { map: T_GOLD, roughness: 0.35, metalness: 0.75, emissive: col('#ffb050'), emissiveMap: T_GOLD, emissiveIntensity: 0.25 }) : corrDark;
    // pilares, dintel y muro hasta la pared del fondo
    box(g, pm, x - 0.24, x + 0.24, 0, DOOR_H, DOOR_Z0 - 0.45, DOOR_Z0);
    box(g, pm, x - 0.24, x + 0.24, 0, DOOR_H, DOOR_Z1, DOOR_Z1 + 0.45);
    box(g, corrDark, x - 0.3, x + 0.3, DOOR_H, DOOR_H + 0.62, DOOR_Z0 - 0.5, DOOR_Z1 + 0.5);
    box(g, corrDark, x - 0.2, x + 0.2, 0, 6.6, -2.4, DOOR_Z0 - 0.45);
    box(g, corrDark, x - 0.2, x + 0.2, DOOR_H + 0.62, 6.6, DOOR_Z0 - 0.5, DOOR_Z1 + 0.5);
    for (const z of [DOOR_Z0 - 0.47, DOOR_Z1 + 0.47]) box(g, gold ? pm : trimM, x - 0.28, x + 0.28, 0, 0.12, z - 0.02, z + 0.02);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.35), new THREE.MeshStandardMaterial({ map: plaqueTex('#' + k, gold), emissive: col('#ffffff'), emissiveMap: plaqueTex('#' + k, gold), emissiveIntensity: gold ? 0.9 : 0.55, roughness: 0.5 }));
    pl.rotation.y = -Math.PI / 2; pl.position.set(x - 0.31, DOOR_H + 0.31, (DOOR_Z0 + DOOR_Z1) / 2); g.add(pl);
    // hojas de la puerta (pivote en la bisagra; abren hacia +x)
    const dm = stdM('#ffffff', { map: doorTex(20 + k, gold), roughness: 0.5, metalness: gold ? 0.6 : 0.3, emissive: col(gold ? '#ff9a40' : '#000000'), emissiveIntensity: gold ? 0.3 : 0 });
    const leaves = [];
    const W = DOOR_Z1 - DOOR_Z0;
    if (gold) {
      for (const [z, s] of [[DOOR_Z0, 1], [DOOR_Z1, -1]]) { const pv = new THREE.Group(); pv.position.set(x, 0, z); g.add(pv); box(pv, dm, -0.05, 0.05, 0.01, DOOR_H - 0.01, s > 0 ? 0 : -W / 2, s > 0 ? W / 2 : 0); leaves.push({ pv, s }); }
    } else if (k !== 2) {
      const pv = new THREE.Group(); pv.position.set(x, 0, DOOR_Z0); g.add(pv); box(pv, dm, -0.05, 0.05, 0.01, DOOR_H - 0.01, 0, W); leaves.push({ pv, s: 1 });
    }
    DOORS[k] = { x, leaves, dm };
  }
  // apliques fríos en la pared del fondo
  for (let k = 0; k < 11; k++) {
    const x = GATE(1) - 1.2 + k * 2.4;
    box(g, metalM, x - 0.08, x + 0.08, 2.3, 2.8, -2.4, -2.32);
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.08), basic(col('#cfe0ff'))); s.position.set(x, 2.62, -2.3); g.add(s);
  }
}
// la #2 está hecha de piezas: se agrieta y se rompe
const D2 = (() => {
  const x = GATE(2), W = DOOR_Z1 - DOOR_Z0, nz = 3, ny = 5, r = mulberry32(202);
  const [c, g] = canvas(256, 512); const tex = cvTex(c);
  const drawCracks = (u) => {
    g.fillStyle = '#3a4660'; g.fillRect(0, 0, 256, 512);
    const rr = mulberry32(5); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rr() < 0.5 ? '0,0,0' : '200,210,230'},${rr() * 0.06})`; g.fillRect(rr() * 256, rr() * 512, 1 + rr() * 3, 1 + rr() * 3); }
    g.strokeStyle = 'rgba(120,150,200,0.45)'; g.lineWidth = 6; g.strokeRect(28, 30, 200, 200); g.strokeRect(28, 270, 200, 210);
    if (u <= 0) return;
    const r2 = mulberry32(8); g.strokeStyle = `rgba(170,215,255,${0.5 + 0.5 * u})`; g.shadowColor = '#7ab8ff'; g.shadowBlur = 12; g.lineWidth = 3 + 2 * u;
    for (let k = 0; k < 7; k++) { let px = 128, py = 256; g.beginPath(); g.moveTo(px, py); const a = k / 7 * 6.28 + r2(); const L = (120 + 160 * r2()) * u; for (let s = 0; s < 6; s++) { px += Math.cos(a + (r2() - 0.5)) * L / 6; py += Math.sin(a + (r2() - 0.5)) * L / 6; g.lineTo(px, py); } g.stroke(); }
    g.shadowBlur = 0; tex.needsUpdate = true;
  };
  drawCracks(0);
  const mat = stdM('#ffffff', { map: tex, roughness: 0.5, metalness: 0.3, emissive: col('#ffffff'), emissiveMap: tex, emissiveIntensity: 0 });
  const parts = [];
  for (let i = 0; i < nz; i++) for (let j = 0; j < ny; j++) {
    const geo = new THREE.BoxGeometry(0.1, DOOR_H / ny - 0.004, W / nz - 0.004);
    const uv = geo.attributes.uv;                                         // cada pieza muestra su trozo de la textura
    for (let q = 0; q < uv.count; q++) uv.setXY(q, (i + uv.getX(q)) / nz, (j + uv.getY(q)) / ny);
    const m = new THREE.Mesh(geo, mat); CORR.add(m);
    const home = V3(x, (j + 0.5) * DOOR_H / ny, DOOR_Z0 + (i + 0.5) * W / nz);
    parts.push({ m, home, v: V3(0.6 + 1.4 * r(), 0.4 + 1.6 * r(), (r() - 0.5) * 1.2), w: V3((r() - 0.5) * 6, (r() - 0.5) * 4, (r() - 0.5) * 6), floorY: 0.05 + 0.04 * r() });
    m.position.copy(home);
  }
  return { parts, mat, drawCracks, lastU: -1 };
})();
// detrás de la #10: el estallido de luz ámbar
const GLOW10 = (() => {
  const x = GATE(10);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: dotTexture(0.05), color: col('#ffc870'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  m.rotation.y = -Math.PI / 2; m.position.set(x + 2.2, 1.6, LANE_Z); m.renderOrder = 2; CORR.add(m);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), basic(col('#ffd690'))); back.rotation.y = -Math.PI / 2; back.position.set(x + 3.0, 2.0, LANE_Z); CORR.add(back);
  const L = new THREE.PointLight(col('#ffb860'), 0, 16, 1.0); L.position.set(x + 0.9, 1.7, LANE_Z); CORR.add(L);
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(7, DOOR_Z1 - DOOR_Z0 + 0.4), new THREE.MeshBasicMaterial({ map: dotTexture(0.05), color: col('#ffc878'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  shaft.rotation.x = -Math.PI / 2; shaft.position.set(x - 2.6, 0.01, LANE_Z); shaft.renderOrder = 3; CORR.add(shaft);
  return { m, back, L, shaft };
})();
const corrL = [0, 1, 2].map(() => { const L = new THREE.PointLight(col('#a8c4ff'), 3.0, 8, 1.2); CORR.add(L); return L; });
const corrRim = new THREE.PointLight(col('#9ec4ff'), 2.6, 7, 1.2); CORR.add(corrRim);

// ------------------------------------------------------------------ gran escalera dorada sobre la multitud
function crowdTex(seed, n, cold) {
  const [c, g] = canvas(2048, 512), r = mulberry32(seed);
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = 20 + r() * 2008, s = 0.55 + r() * 0.5, y = 500 - r() * 40, h = 150 * s;
    g.strokeStyle = g.fillStyle = cold ? `rgba(${60 + r() * 30},${76 + r() * 30},${110 + r() * 40},1)` : '#2a2228';
    g.lineWidth = 9 * s;
    const hx = x - 6 * s, hy = y - h * 0.92;
    g.beginPath(); g.moveTo(x, y - h * 0.42); g.lineTo(x - 2 * s, y - h * 0.8); g.stroke();
    g.beginPath(); g.arc(hx, hy, 13 * s, 0, 7); g.fill();
    g.beginPath(); g.moveTo(x, y - h * 0.42); g.lineTo(x - 8 * s, y); g.moveTo(x, y - h * 0.42); g.lineTo(x + 8 * s, y); g.stroke();
    g.beginPath(); g.moveTo(x - 2 * s, y - h * 0.74); g.lineTo(x - 6 * s, y - h * 0.45); g.moveTo(x - 2 * s, y - h * 0.74); g.lineTo(x + 5 * s, y - h * 0.46); g.stroke();
  }
  const t = cvTex(c); return t;
}
const STAIR = new THREE.Group(); STAIR.visible = false; scene.add(STAIR);
const STEPS3D = [];
{
  const g = STAIR;
  const pz = stdM('#ffffff', { map: tiled(T_STONE, 30, 22), roughness: 0.6, metalness: 0.1, color: col('#5a6274') });
  box(g, pz, SX - 34, SX + 30, LOW_Y - 0.08, LOW_Y, -30, EDGE_Z);                 // plaza baja (la multitud)
  box(g, pz, SX - 34, SX + 30, LOW_Y, 0, EDGE_Z, 8);                              // terraza alta (la base de la escalera)
  box(g, stdM('#ffffff', { map: tiled(T_STONE, 20, 1), roughness: 0.7, color: col('#4a5266') }), SX - 34, SX + 30, 0, 0.42, EDGE_Z, EDGE_Z + 0.16);   // pretil
  box(g, stdM('#8a6a3a', { metalness: 0.6, roughness: 0.4, emissive: col('#ff9a40'), emissiveIntensity: 0.15 }), SX - 34, SX + 30, 0.42, 0.45, EDGE_Z - 0.01, EDGE_Z + 0.17);
  const st = stdM('#ffffff', { map: tiled(T_STONE, 1, 1), roughness: 0.55, metalness: 0.1, color: col('#a8988a') });
  const nose = new THREE.MeshStandardMaterial({ map: T_GOLD, color: col('#ffffff'), roughness: 0.3, metalness: 0.8, emissive: col('#ffb050'), emissiveMap: T_GOLD, emissiveIntensity: 0.6 });
  for (let k = 0; k < STEP_N; k++) {
    const x0 = SX + k * STEP_RUN, x1 = x0 + STEP_RUN, y1 = stepTop(k);
    box(g, st, x0, x1, 0, y1, -0.95, 0.95);
    const n = box(g, nose, x0, x0 + 0.035, y1 - 0.035, y1 + 0.004, -0.95, 0.95);
    STEPS3D.push(n);
  }
  // rellano superior y su borde dorado
  box(g, st, TOPX, TOPX + 4.2, 0, TOPY, -1.3, 1.3);
  box(g, nose, TOPX, TOPX + 4.2, TOPY - 0.05, TOPY + 0.004, 1.3, 1.34);
  box(g, nose, TOPX, TOPX + 0.04, TOPY - 0.04, TOPY + 0.004, -1.3, 1.3);
  // zanca dorada en el lateral (inclinada) y faroles dorados en el lado del fondo
  const L = Math.hypot(STEP_N * STEP_RUN, TOPY);
  const s = new THREE.Mesh(new THREE.BoxGeometry(L, 0.06, 0.03), nose); s.position.set(SX + STEP_N * STEP_RUN / 2, TOPY / 2 - 0.06, 0.965); s.rotation.z = Math.atan2(TOPY, STEP_N * STEP_RUN); g.add(s);
  for (let k = 2; k < STEP_N; k += 5) {
    const x = stepCx(k), y = stepTop(k);
    cyl(g, metalM, x, y, y + 0.9, -0.85, 0.025, 0.025, 8);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), basic(col('#ffd690'))); lamp.position.set(x, y + 0.95, -0.85); g.add(lamp);
  }
  // multitud lejana (tinta fría) en varias filas
  for (const [z, w, n, sd, y] of [[-9, 26, 120, 11, 0], [-14, 34, 170, 12, 0], [-21, 46, 220, 13, 0]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: crowdTex(sd, n, true), transparent: true, depthWrite: false, toneMapped: false, color: col('#c8d4f0') }));
    m.position.set(SX - 8, LOW_Y + w / 8 - 0.05 * w / 4, z); m.renderOrder = 1; g.add(m);
  }
  // pedestal con la estrella dorada lejana (a la izquierda)
}
const STAR = (() => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dotTexture(0.08), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, color: col('#ffd890') }));
  m.renderOrder = -4; STAIR.add(m); return m;
})();
const stairGold = new THREE.PointLight(col('#ffb060'), 4, 8, 1.2); STAIR.add(stairGold);
const crowdCold = new THREE.PointLight(col('#8ab0ff'), 3, 14, 1.0); crowdCold.position.set(SX - 6, LOW_Y + 3, -2.2); STAIR.add(crowdCold);

// ------------------------------------------------------------------ luces globales
const hemi = new THREE.HemisphereLight(col('#6a80b8'), col('#0a0c14'), 0.8); scene.add(hemi);
const moonL = new THREE.DirectionalLight(col('#a8c4ff'), 1.3); moonL.position.set(-2, 5, -8); scene.add(moonL);
const keyL = new THREE.DirectionalLight(col('#b4c4e4'), 0.6); keyL.position.set(3, 5, 8); scene.add(keyL);
const sunL = new THREE.DirectionalLight(col('#ffb870'), 0); sunL.position.set(40, 6, -30); scene.add(sunL);
const heroL = new THREE.PointLight(col('#ffb060'), 0, 4, 1.4); scene.add(heroL);

// ------------------------------------------------------------------ partículas y planos
const MIST_N = 90, mistPts = softPoints(MIST_N, SOFT, 3, THREE.NormalBlending), MIS = seeds(MIST_N, 71);
const GOLD_N = 360, goldPts = softPoints(GOLD_N, DOT, 13, THREE.AdditiveBlending), GOS = seeds(GOLD_N, 47);
const DUST_N = 160, dustPts = softPoints(DUST_N, SOFT, 13, THREE.NormalBlending), DUS = seeds(DUST_N, 43);
const SPARK_N = 140, sparkPts = softPoints(SPARK_N, DOT, 12, THREE.AdditiveBlending), SPK = seeds(SPARK_N, 29);
// planos: 0 protagonista, 1-2 secundarios, 3-4 grupos (filas de siluetas / multitud)
const PL = [actorPlane(9, 1536, 3.4), actorPlane(8, 1024, 3.0), actorPlane(8, 1024, 3.0), actorPlane(7, 2560, 7.0), actorPlane(7, 2560, 7.0)];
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

// ------------------------------------------------------------------ guion (tiempos de la voz en build/timeline.json)
let EV = null, SUBS = [];
const T = { END: 79.8, STOP: 17.0, VIS0: 23.6, SOFA0: 33.2, C1: 44.3, C2: 47.3, C3: 49.55, C4: 53.6, STAIR0: 57.6 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
function setAt(t) {
  if (t < T.VIS0) return 'office';
  if (t < T.SOFA0) return 'vis';
  if (t < T.C1) return 'sofa';
  if (t < T.STAIR0) return 'corr';
  return 'stair';
}
function shotAt(t) { return t < T.C2 ? 1 : t < T.C3 ? 2 : t < T.C4 ? 3 : 4; }
const frozen = (t) => t >= T.STOP;
const tLoop = (t) => Math.min(t, T.STOP);                                 // el bucle de la oficina se congela en el freno

// ------------------------------------------------------------------ poses (y hacia abajo; 0 = abajo, 180 = arriba; + hacia donde mira)
const PS = {
  stand: { lean: 3, head: 2, ua_l: 10, fa_l: 14, ua_r: -6, fa_r: 16, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  tired: { lean: 9, head: 14, ua_l: 6, fa_l: 18, ua_r: 2, fa_r: 22, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
  lookUp: { lean: -3, head: -26, ua_l: 6, fa_l: 10, ua_r: -4, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  open: { lean: -2, head: -18, ua_l: -28, fa_l: 12, ua_r: 34, fa_r: 10, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  reach: { lean: 4, head: -14, ua_l: 8, fa_l: 14, ua_r: 96, fa_r: 8, th_l: -5, sh_l: 0, th_r: 6, sh_r: 0 },
  walkB: { lean: 6, head: 2, ua_l: 0, fa_l: 22, ua_r: 0, fa_r: 22, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  walkT: { lean: 4, head: -6, ua_l: 0, fa_l: 18, ua_r: 0, fa_r: 18, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  sitType: { lean: 14, head: 18, ua_l: 30, fa_l: 60, ua_r: 34, fa_r: 56, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitAlert: { lean: -2, head: -8, ua_l: 14, fa_l: 40, ua_r: 18, fa_r: 36, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sofaPhone: { lean: -18, head: 30, ua_l: 30, fa_l: 100, ua_r: 36, fa_r: 92, th_l: 80, sh_l: -66, th_r: 74, sh_r: -70 },
  push: { lean: 12, head: 2, ua_l: 84, fa_l: 4, ua_r: 90, fa_r: 0, th_l: -16, sh_l: -4, th_r: 18, sh_r: -6 },
  recoil: { lean: -12, head: -16, ua_l: 60, fa_l: 70, ua_r: 50, fa_r: 80, th_l: -14, sh_l: -6, th_r: 8, sh_r: -4 },
  chest: { lean: 14, head: 24, ua_l: 10, fa_l: 20, ua_r: 30, fa_r: 110, th_l: -6, sh_l: -2, th_r: 8, sh_r: -2 },
  kneel: { lean: 24, head: 20, ua_l: 30, fa_l: 40, ua_r: 60, fa_r: 20, th_l: 78, sh_l: -88, th_r: -8, sh_r: -100 },
  strong: { lean: -2, head: -6, ua_l: 10, fa_l: 14, ua_r: 4, fa_r: 20, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  tall: { lean: -2, head: -10, ua_l: 8, fa_l: 12, ua_r: -4, fa_r: 14, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  slump: { lean: 16, head: 34, ua_l: 4, fa_l: 8, ua_r: 2, fa_r: 10, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
};
function breathe(p, t, amt = 1, ph = 0) {
  const b = Math.sin(t * 2 * Math.PI / 3.6 + ph), q = { ...p };
  q.lean += 1.2 * b * amt; q.head += 1.6 * Math.sin(t * 1.3 + ph) * amt;
  q.ua_l += 2.2 * b * amt; q.ua_r -= 2.2 * b * amt; q.fa_l += 2.5 * Math.sin(t * 1.9 + ph) * amt; q.fa_r += 2.5 * Math.sin(t * 1.7 + ph + 1) * amt;
  return q;
}
function walk(base, ph, amp, knee = 1.3, arms = 0.9) {
  const p = { ...base }, s = Math.sin(ph), c = Math.cos(ph);
  p.th_l = base.th_l + amp * s; p.th_r = base.th_r - amp * s;
  p.sh_l = base.sh_l - amp * knee * Math.max(0, c); p.sh_r = base.sh_r - amp * knee * Math.max(0, -c);
  p.ua_l = base.ua_l - amp * arms * s; p.ua_r = base.ua_r + amp * arms * s;
  return p;
}
function supportDepth(p) { const J = joints(p, 1); return Math.max(J.ft_l[1], J.ft_r[1], J.kn_l[1], J.kn_r[1]) * MPU; }
function stepPhase(t, t0, per) { return Math.PI / 2 + Math.PI * (t - t0) / per; }
function walkDist(t, a, v, ramp = 0.45) { if (t <= a) return 0; const u = t - a; return v * (u < ramp ? u * u / (2 * ramp) : u - ramp / 2); }
function lookSeq(t, seq, f0) { let f = f0; for (const [a, ff] of seq) if (t >= a) f = ff; return f; }
// caminar de perfil hasta detenerse en x1 (arranque suave y frenada en la última pisada)
function walkTo(t, x0, x1, a, v, ramp = 0.45) { const d = walkDist(t, a, v, ramp), L = Math.abs(x1 - x0); return { x: x0 + Math.sign(x1 - x0) * Math.min(d, L), moving: d < L && t > a, done: d >= L }; }

// ------------------------------------------------------------------ escalera: pisadas reales sobre cada peldaño (IK de piernas)
const LEG_MAX = 0.735;
let FE = null;                                                           // eventos de pie: {t, side, x, y}
function buildFootEvents() {
  const b = EV.steps.base, c = EV.steps.climb, l = EV.steps.land;
  FE = [{ t: b[0], side: 'r', x: SX - 0.62, y: 0 }, { t: b[0] + b[2] / 2 * b[1], side: 'l', x: SX - 0.24, y: 0 }];
  for (let i = 0; i < STEP_N; i++) FE.push({ t: c[0] + i * c[1], side: i % 2 ? 'l' : 'r', x: stepCx(i) + 0.02, y: stepTop(i) });
  FE.push({ t: l[0], side: 'r', x: TOPX + 0.28, y: TOPY }, { t: l[0] + l[1], side: 'l', x: TOPX + 0.62, y: TOPY });
}
const FOOT0 = { r: { x: SX - 0.92, y: 0 }, l: { x: SX - 0.74, y: 0 } };
function footAt(side, t) {
  let prev = { ...FOOT0[side], t: -1e9 }, next = null;
  for (const e of FE) { if (e.side !== side) continue; if (e.t <= t) prev = e; else { next = e; break; } }
  if (!next) return { x: prev.x, y: prev.y, planted: true };
  // despega cuando el otro pie ya apoyó (doble apoyo corto) y aterriza en su evento
  let lift = -1e9; for (const e of FE) { if (e.t < next.t && e.side !== side) lift = e.t; }
  lift = Math.max(lift + 0.06, prev.t + 0.05, next.t - 0.42);
  if (t <= lift) return { x: prev.x, y: prev.y, planted: true };
  const u = smooth(prog(t, lift, next.t)), arc = Math.sin(Math.PI * u) * 0.13;
  return { x: lerp(prev.x, next.x, u), y: lerp(prev.y, next.y, easeOut(u)) + arc, planted: false };
}
function stairHip(t) {
  const r = footAt('r', t), l = footAt('l', t);
  const x = (r.x + l.x) / 2 + 0.05;
  const lim = (f) => f.y + Math.sqrt(Math.max(0.01, LEG_MAX * LEG_MAX - (x - f.x) ** 2));
  const y = Math.min(lim(r), lim(l), Math.max(r.y, l.y) + 0.76);
  return { x, y, r, l };
}

// ------------------------------------------------------------------ protagonista
const SIT_HIP = () => V3(HERO_SX + 0.02, SEAT_Y + 0.06, ROWS[0]);
const RISE0 = 18.65, RISE1 = 19.45;
const C1_X0 = GATE(1) - 1.6, C1_STOP = GATE(1) - 0.68, C2_X0 = GATE(2) - 1.5, C2_STOP = GATE(2) - 0.68, C3_X0 = GATE(9) + 0.55, C3_STOP = GATE(10) - 0.68;
function protoAt(t) {
  const r = { fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'tired' };
  let p, x, y = null, z = 0;
  const set = setAt(t);
  if (set === 'office') {
    const tl = tLoop(t), hipS = SIT_HIP();
    const kb = KBD(HERO_SX), jit = (ph) => 0.014 * Math.abs(Math.sin(tl * 17 + ph));
    if (t < RISE0) {
      // tecleando en bucle; en el freno se congela, en "Espera" levanta la cabeza alerta
      x = hipS.x; y = hipS.y; z = hipS.z; r.pull = 0.3;
      p = breathe(PS.sitType, tl, 0.7);
      p.head += 6 * win(tl, 4.1, 4.9, 0.2) * Math.sin((tl - 4.1) * 8);
      const alert = smooth(prog(t, EV.espera - 0.05, EV.espera + 0.3));
      p = mix(p, PS.sitAlert, alert);
      const typ = 1 - smooth(prog(t, EV.espera, EV.espera + 0.35));
      r.ikW.push({ side: 'r', amt: typ, w: V3(kb + 0.03, DESK_TOP + 0.035 + jit(0), z + 0.08) }, { side: 'l', amt: typ, w: V3(kb - 0.03, DESK_TOP + 0.035 + jit(1.6), z - 0.08) });
      r.legW.push({ side: 'r', amt: 1, w: V3(hipS.x + 0.33, 0, z) }, { side: 'l', amt: 1, w: V3(hipS.x + 0.27, 0, z) });
      r.mood = t < T.STOP ? 'tired' : t < EV.espera ? 'tired' : 'alert';
    } else {
      // se levanta (la silla rueda hacia atrás) y mira la luz que entra por el ventanal
      const u = smooth(prog(t, RISE0, RISE1));
      const fx = hipS.x + 0.3;
      x = lerp(hipS.x, fx - 0.02, u); y = lerp(hipS.y, 0.745, u); z = hipS.z; r.pull = lerp(0.3, 0.1, u);
      p = mix(PS.sitAlert, breathe(PS.stand, t, 0.8), u);
      r.legW.push({ side: 'r', amt: 1, w: V3(fx + 0.03, 0, z) }, { side: 'l', amt: 1, w: V3(fx - 0.03, 0, z) });
      r.fs = lookSeq(t, [[19.6, -1], [21.85, 1], [22.75, -1]], 1);
      const look = smooth(prog(t, 19.6, 20.2)) * (1 - win(t, 21.85, 22.75, 0.2));
      p = mix(p, breathe(PS.lookUp, t, 0.7), look);
      p = mix(p, { ...PS.stand, head: 18, lean: 6 }, win(t, 21.85, 22.75, 0.2));
      p = mix(p, breathe(PS.open, t, 0.6), 0.5 * smooth(prog(t, 22.75, 23.4)));
      r.mood = t < 21.85 ? 'wide' : t < 22.75 ? 'hurt' : 'focus';
    }
  } else if (set === 'vis') {
    // las visiones doradas aparecen frente a él
    x = VP.x; z = VP.z; r.fs = 1;
    p = breathe(PS.lookUp, t, 0.9);
    p = mix(p, breathe(PS.open, t, 0.8), smooth(prog(t, EV.libertad - 0.2, EV.libertad + 0.6)) * (1 - smooth(prog(t, EV.ayudar - 0.4, EV.ayudar))));
    p = mix(p, PS.reach, win(t, EV.ayudar - 0.2, EV.orgullo - 0.2, 0.5));
    p = mix(p, breathe(PS.tall, t, 0.8), smooth(prog(t, EV.orgullo - 0.3, EV.orgullo + 0.5)));
    r.mood = t < EV.libertad ? 'wide' : t < EV.orgullo - 0.3 ? 'awe' : 'proud';
  } else if (set === 'sofa') {
    // tirado en el sofá con el celular; las visiones se van arriba, inalcanzables
    x = SOFA.x0 + 0.6; y = SOFA.seat + 0.06; z = (SOFA.z0 + SOFA.z1) / 2 + 0.05; r.pull = 0.85; r.shadow = 0; r.fs = 1;
    p = breathe(PS.sofaPhone, t, 0.5);
    const glance = win(t, 37.1, 38.4, 0.3);
    p.head = lerp(p.head, -16, glance); p.lean = lerp(p.lean, -12, glance);
    const drop = smooth(prog(t, EV.ordinario - 0.1, EV.ordinario + 0.6));
    p.head += 14 * drop; p.ua_r = lerp(p.ua_r, 10, drop); p.fa_r = lerp(p.fa_r, 40, drop);
    r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.66, 0, z) }, { side: 'l', amt: 1, w: V3(x + 0.58, 0, z) });
    r.phone = true; r.phoneOn = true;
    r.mood = glance > 0.4 ? 'sad' : 'down';
  } else if (set === 'corr') {
    const sh = shotAt(t);
    z = LANE_Z; r.fs = 1;
    if (sh === 1) {
      const w1 = walkTo(t, C1_X0, C1_STOP, T.C1 + 0.05, 1.15);
      x = w1.x;
      p = w1.moving || !w1.done ? walk(PS.walkB, stepPhase(t, EV.steps.cor1[0], EV.steps.cor1[1]), 22 * smooth(prog(t, T.C1, T.C1 + 0.3)), 1.3, 0.8) : breathe(PS.stand, t, 0.8);
      const stopT = EV.steps.cor1[0] + EV.steps.cor1[1] * (EV.steps.cor1[2] - 0.4);
      if (t > stopT) p = mix(p, breathe(PS.stand, t, 0.8), smooth(prog(t, stopT, stopT + 0.2)));
      // empuja la #1: se entreabre, chispas, se le cierra en la cara y retrocede
      const push = smooth(prog(t, EV.push1 - 0.1, EV.push1 + 0.25)) * (1 - smooth(prog(t, EV.slam1, EV.slam1 + 0.08)));
      p = mix(p, PS.push, push);
      x += 0.16 * smooth(prog(t, EV.push1 + 0.1, EV.slam1)) * (1 - smooth(prog(t, EV.slam1, EV.slam1 + 0.1)));
      if (push > 0.01) { const dx = DOORS[1].x - 0.07 - 0.0; r.ikW.push({ side: 'r', amt: push, w: V3(dx + doorPushX(t), 1.2, z + 0.05) }, { side: 'l', amt: push, w: V3(dx + doorPushX(t), 1.05, z - 0.05) }); }
      const rec = smooth(prog(t, EV.slam1, EV.slam1 + 0.22));
      x -= 0.38 * rec;
      p = mix(p, PS.recoil, win(t, EV.slam1, EV.slam1 + 0.75, 0.12));
      p = mix(p, breathe(PS.chest, t, 0.8), win(t, EV.slam1 + 0.55, T.C2 - 0.2, 0.25));
      p = mix(p, breathe(PS.strong, t, 0.8), smooth(prog(t, T.C2 - 0.5, T.C2)));
      r.dark = smooth(prog(t, EV.slam1, EV.slam1 + 0.2)) * 0.9;
      r.mood = t < EV.slam1 ? 'focus' : t < T.C2 - 0.5 ? 'hurt' : 'focus';
    } else if (sh === 2) {
      const w2 = walkTo(t, C2_X0, C2_STOP, T.C2 - 0.4, 1.25, 0.1);
      x = w2.x;
      p = !w2.done ? walk(PS.walkB, stepPhase(t, EV.steps.cor2[0], EV.steps.cor2[1]), 22, 1.3, 0.8) : breathe(PS.stand, t, 0.8);
      const push = smooth(prog(t, EV.push2 - 0.1, EV.push2 + 0.15)) * (1 - smooth(prog(t, EV.break2, EV.break2 + 0.05)));
      p = mix(p, PS.push, push);
      if (push > 0.01) r.ikW.push({ side: 'r', amt: push, w: V3(DOORS[2].x - 0.07, 1.25, z + 0.05) }, { side: 'l', amt: push, w: V3(DOORS[2].x - 0.07, 1.08, z - 0.05) });
      // se rompe: tropieza, cae sobre una rodilla y se vuelve a levantar
      const fall = smooth(prog(t, EV.break2, EV.break2 + 0.3)) * (1 - smooth(prog(t, 48.95, 49.45)));
      x += 0.18 * smooth(prog(t, EV.break2, EV.break2 + 0.3));
      p = mix(p, PS.kneel, fall);
      p = mix(p, breathe(PS.strong, t, 0.8), smooth(prog(t, 49.2, 49.5)));
      if (fall > 0.01) r.kneelU = fall;
      r.dark = 0.9 + 0.1 * smooth(prog(t, EV.break2, EV.break2 + 0.2));
      r.mood = t < EV.break2 ? 'focus' : t < 49.2 ? 'hurt' : 'fierce';
    } else if (sh === 3) {
      // con las grietas ya doradas llega a la #10 y la abre de par en par
      const w3 = walkTo(t, C3_X0, C3_STOP, T.C3 - 0.25, 1.1, 0.2);
      x = w3.x;
      p = !w3.done ? walk(PS.walkT, stepPhase(t, EV.steps.cor3[0], EV.steps.cor3[1]), 22, 1.3, 0.75) : breathe(PS.tall, t, 0.8);
      const push = smooth(prog(t, EV.door10 - 0.15, EV.door10 + 0.15)) * (1 - smooth(prog(t, EV.door10 + 0.55, EV.door10 + 0.95)));
      p = mix(p, PS.push, push);
      if (push > 0.01) { const dx = DOORS[10].x - 0.07 + door10Push(t); r.ikW.push({ side: 'r', amt: push, w: V3(dx, 1.25, z + 0.05) }, { side: 'l', amt: push, w: V3(dx, 1.1, z - 0.05) }); }
      p = mix(p, breathe(PS.open, t, 0.6), win(t, EV.door10 + 0.7, EV.steps.thru[0] - 0.2, 0.3));
      const th = EV.steps.thru;
      if (t >= th[0] - 0.3) { x = C3_STOP + walkDist(t, th[0] - 0.3, 0.95); p = walk(PS.walkT, stepPhase(t, th[0], th[1]), 22 * smooth(prog(t, th[0] - 0.3, th[0])), 1.3, 0.75); }
      r.alpha = 1 - smooth(prog(t, 53.0, T.C4));
      r.cracks = 1.3 + 0.3 * pulse(t, EV.door10, 0.6);
      r.mood = t < EV.door10 + 0.6 ? 'fierce' : 'proud';
    } else { x = GATE(10) + 2; p = PS.stand; r.alpha = 0; }
  } else {
    // ESCALERA: la multitud mira la estrella; él sube de perfil, peldaño a peldaño
    r.fs = 1; z = 0;
    const H = stairHip(t);
    x = H.x; y = H.y;
    const c = EV.steps.climb, climbing = t >= EV.steps.base[0] - 0.5;
    const ph = Math.PI * (t - c[0]) / c[1];
    p = breathe(PS.tall, t, 0.8);
    if (!climbing) p = mix(p, breathe(PS.lookUp, t, 0.8), smooth(prog(t, T.STAIR0 + 0.6, T.STAIR0 + 1.6)) * (1 - smooth(prog(t, EV.todos - 0.3, EV.todos + 0.5))) + 0.6 * smooth(prog(t, EV.todos + 0.5, EV.diferencia)));
    const swing = smooth(prog(t, EV.steps.base[0] - 0.4, EV.steps.base[0])) * (1 - smooth(prog(t, EV.steps.land[0] + EV.steps.land[1], EV.steps.land[0] + EV.steps.land[1] + 0.4)));
    if (swing > 0) { const q = { ...PS.walkT, lean: 9 }; q.ua_l = -20 * Math.sin(ph); q.ua_r = 20 * Math.sin(ph); q.fa_l = 24; q.fa_r = 24; p = mix(p, q, swing); }
    p = mix(p, breathe(PS.tall, t, 0.8), smooth(prog(t, 76.2, 76.8)));
    r.legW.push({ side: 'r', amt: 1, w: V3(H.r.x, H.r.y, z) }, { side: 'l', amt: 1, w: V3(H.l.x, H.l.y, z) });
    r.cracks = 1.35 + 0.25 * Math.sin(t * 2.2);
    r.mood = t < EV.diferencia ? 'focus' : 'proud';
    r.pull = 0.04;
  }
  r.pose = p;
  if (y === null) y = supportDepth(p) + 0.022;
  if (r.kneelU) y = lerp(y, supportDepth(PS.kneel) + 0.022, r.kneelU);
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
  ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(hx + f * hr * 0.42, hy - hr * 0.12, hr * 0.085, hr * (o.closed ? 0.03 : o.wide ? 0.17 : 0.12), 0, 0, Math.PI * 2); ctx.fill();
  if (o.glint) { ctx.fillStyle = `rgba(255,220,150,${o.glint})`; ctx.beginPath(); ctx.arc(hx + f * hr * 0.45, hy - hr * 0.17, hr * 0.045, 0, 7); ctx.fill(); }
  if (o.brow) { ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.08; ctx.beginPath(); ctx.moveTo(hx + f * hr * 0.22, hy - hr * 0.44 - o.brow * hr * 0.04); ctx.lineTo(hx + f * hr * 0.62, hy - hr * 0.3 + o.brow * hr * 0.06); ctx.stroke(); }
  ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.09;
  const mx = hx + f * hr * 0.5, my = hy + hr * 0.36;
  if (o.teeth) {
    const w = hr * 0.26, h = hr * 0.14;
    ctx.fillStyle = '#f4ecdc'; ctx.fillRect(mx - w / 2, my - h / 2, w, h); ctx.lineWidth = hr * 0.06; ctx.strokeRect(mx - w / 2, my - h / 2, w, h);
    ctx.beginPath(); for (let i = 1; i < 4; i++) { ctx.moveTo(mx - w / 2 + w * i / 4, my - h / 2); ctx.lineTo(mx - w / 2 + w * i / 4, my + h / 2); } ctx.moveTo(mx - w / 2, my); ctx.lineTo(mx + w / 2, my); ctx.stroke();
  } else if (o.oh) {
    ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(mx, my, hr * 0.07, hr * 0.09, 0, 0, 7); ctx.fill();
  } else { const sm = o.smile ?? 0, w = hr * 0.22, bend = hr * 0.16 * sm; ctx.beginPath(); ctx.moveTo(mx - f * w, my - bend * 0.2); ctx.quadraticCurveTo(mx, my + bend, mx + f * w, my - bend * 0.9); ctx.stroke(); }
  ctx.restore();
};
const MOOD = {
  tired: { smile: -0.35, brow: -0.3 }, sad: { smile: -0.4 }, hurt: { smile: -0.55, brow: 1 }, down: { smile: -0.5, closed: true },
  alert: { wide: true, oh: true, brow: -0.6 }, wide: { wide: true, smile: 0, brow: -0.6 }, awe: { wide: true, smile: 0.35, glint: 0.9 },
  fierce: { teeth: true, brow: 1.2 }, focus: { smile: 0.05, brow: 0.6 }, proud: { smile: 0.7, glint: 0.6 },
};
function phone2D(J, ppm, on) {
  const hx = (J.ha_l[0] + J.ha_r[0]) / 2, hy = (J.ha_l[1] + J.ha_r[1]) / 2, w = 0.075 * ppm, h = 0.14 * ppm;
  ctx.save(); ctx.translate(hx, hy - h * 0.25); ctx.rotate(-0.35 * J.f);
  ctx.fillStyle = '#05070c'; rrect(ctx, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 6); ctx.fill();
  ctx.fillStyle = on ? '#7ab0ff' : '#0c0f16'; rrect(ctx, -w / 2, -h / 2, w, h, 4); ctx.fill();
  if (on) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 3; i++) { rrect(ctx, -w * 0.36, -h * 0.38 + i * h * 0.22, w * 0.72, h * 0.14, 3); ctx.fill(); } }
  ctx.restore();
  return [hx, hy - h * 0.25];
}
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
    post: (Jp, k, ff) => { Jp.f = ff; style.face(Jp, k, ff); if (act.phone) act.phoneQ = phone2D(Jp, ppm, act.phoneOn); },
    rim: style.rim, glow: style.glow, color: style.color, back: style.back, ink: style.ink,
  });
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  J.world = (q) => plWorld(pl, q, act.hip.z);
  J.ppm = ppm;
  return J;
}
// varios personajes en un mismo plano (filas de siluetas, multitud)
function drawGroup(pl, figs, center, fr) {
  const vis = figs.filter((f) => f.alpha > 0.01);
  if (!vis.length) { pl.m.visible = false; return; }
  placePlane(pl, center); pl.m.visible = true;
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  for (const f of vis) {
    const hip = toPl(pl, f.hip), p2 = toPl(pl, f.hip.clone().add(V3(0, 1, 0))), kk = Math.abs(p2[1] - hip[1]) * MPU * (f.s || 1);
    drawStick(hip, kk, f.pose, { seed: f.seed + fr * 3, facing: f.fs, anchorHip: true, alpha: f.alpha, color: f.st.color, back: f.st.back, ink: f.st.ink, glow: f.st.glow, rim: f.st.rim, cracks: f.cracks || 0,
      ik: toIk(pl, f.ikW), legIk: toIk(pl, f.legW),
      post: face({ ink: f.st.ink, ...(f.face || {}) }), pre: (Jp) => contactShadow(Jp, (f.shadow ?? 0.4) * f.alpha) });
  }
  pl.tex.needsUpdate = true; ctx = out.getContext('2d');
}
const coldRim = (a = 1) => ({ col: 'rgba(185,220,255,0.95)', dx: -1.6, dy: -1.6, wid: 1.9, blur: 5, a });
const goldRim = (a) => ({ col: 'rgba(255,208,130,0.95)', dx: 1.6, dy: -1.4, wid: 2.1, blur: 7, a });
const ST_COLD = { color: '#8ea6d4', back: '#6a80ac', ink: '#0a1020', glow: 'rgba(150,190,255,0.35)', rim: coldRim(0.8) };
const ST_GRAY = { color: '#8a94a8', back: '#687286', ink: '#0c1018', glow: 'rgba(150,170,210,0.25)', rim: coldRim(0.6) };

// ------------------------------------------------------------------ siluetas de la oficina (todas teclean igual) y las del pasillo
function officeRows(t, fr) {
  const set = setAt(t);
  if (set !== 'office') return false;
  PL[3].m.renderOrder = 7;
  const tl = tLoop(t), rows = [[], []];
  const mk = (sx, rz, i) => {
    const p = breathe(PS.sitType, tl, 0.5, 0);                            // misma fase: el mismo gesto en toda la oficina
    p.head += 3 * Math.sin(tl * 2.2);
    const kb = KBD(sx), jit = (ph) => 0.014 * Math.abs(Math.sin(tl * 17 + ph));
    const hip = V3(sx + 0.02, SEAT_Y + 0.06, rz);
    return { hip, pose: p, fs: 1, alpha: 0.9, st: ST_GRAY, seed: 11 + i * 5, shadow: 0, face: { smile: -0.3, brow: -0.3 },
      ikW: [{ side: 'r', amt: 1, w: V3(kb + 0.03, DESK_TOP + 0.035 + jit(0), rz + 0.08) }, { side: 'l', amt: 1, w: V3(kb - 0.03, DESK_TOP + 0.035 + jit(1.6), rz - 0.08) }],
      legW: [{ side: 'r', amt: 1, w: V3(hip.x + 0.33, 0, rz) }, { side: 'l', amt: 1, w: V3(hip.x + 0.27, 0, rz) }] };
  };
  ST_FRONT.forEach((sx, i) => { if (sx !== HERO_SX) rows[0].push(mk(sx, ROWS[0], i)); });
  ST_BACK.forEach((sx, i) => rows[1].push(mk(sx, ROWS[1], i + 3)));
  drawGroup(PL[3], rows[0], V3(-0.35, 1.0, ROWS[0] + 0.3), fr);
  drawGroup(PL[4], rows[1], V3(-0.35, 1.0, ROWS[1] + 0.3), fr);
  return true;
}
// los que se rinden en la #2: tres siluetas grises que también empujaban; tras romperse se dan la vuelta y se van
const QUIT = [{ x: GATE(2) - 0.95, z: 0.4, d: 0.0, pl: 3, m: 0.6 }, { x: GATE(2) - 1.35, z: -0.85, d: 0.25, pl: 4, m: 0.4 }, { x: GATE(2) - 1.9, z: 0.15, d: 0.45, pl: 3, m: 0.0 }];
function quitters(t, fr) {
  const sh = shotAt(t);
  if (setAt(t) !== 'corr' || (sh !== 2 && sh !== 4)) return false;
  const front = [], back = [];
  QUIT.forEach((o, i) => {
    const L = EV.break2 + 0.45 + o.d;
    let x = o.x, fs = 1, p = breathe(PS.stand, t, 1, i);
    p.head += 6 * win(t, EV.break2, EV.break2 + 0.6, 0.1);
    if (t > L) {
      fs = -1;
      const d = Math.min(walkDist(t, L, 0.6, 0.3), o.m), moving = o.m > 0 && walkDist(t, L, 0.6, 0.3) < o.m;
      x = o.x - d;
      p = moving ? walk({ ...PS.walkB, head: 24, lean: 12 }, stepPhase(t, L + 0.3, 0.6), 18 * smooth(prog(t, L, L + 0.4)), 1.2, 0.5) : breathe(PS.slump, t, 0.7, i);
      if (!moving) { const back2 = win(t, EV.jamas + 0.3 * i, EV.jamas + 1.6 + 0.3 * i, 0.3); p.head = lerp(p.head, -6, back2); if (back2 > 0.5) fs = 1; }
    }
    const f = { hip: V3(x, supportDepth(p) + 0.022, o.z), pose: p, fs, alpha: 0.85, st: ST_GRAY, seed: 41 + i * 7, shadow: 0.45, face: { smile: -0.45, brow: -0.4 } };
    (o.pl === 3 ? front : back).push(f);
  });
  PL[3].m.renderOrder = 10;                                            // van delante de su carril: se dibujan encima de él
  drawGroup(PL[3], front, V3(GATE(2) - 2.0, 1.0, 0.45), fr);
  drawGroup(PL[4], back, V3(GATE(2) - 2.0, 1.0, -0.75), fr);
  return true;
}
// la multitud de la escalera: inmóvil, mirando la estrella lejana (a la izquierda, arriba)
function crowdRows(t, fr) {
  if (setAt(t) !== 'stair') return false;
  PL[3].m.renderOrder = 7;
  const r = mulberry32(7), A = [], B = [];
  for (let i = 0; i < 10; i++) {
    const base = i % 4 === 1 ? { ...PS.lookUp, ua_l: 34, fa_l: 104, ua_r: 30, fa_r: 110 } : PS.lookUp, p = breathe(base, t, 0.5, i);
    A.push({ hip: V3(SX - 7.8 + i * 0.68 + (r() - 0.5) * 0.18, LOW_Y + supportDepth(p) + 0.022, -2.7 + (r() - 0.5) * 0.3), pose: p, fs: -1, alpha: 0.88, st: ST_COLD, seed: 51 + i * 3, s: 0.92 + 0.12 * r(), shadow: 0.35, face: { smile: -0.15 } });
  }
  for (let i = 0; i < 12; i++) {
    const p = breathe(PS.lookUp, t, 0.5, i + 3);
    B.push({ hip: V3(SX - 8.4 + i * 0.58 + (r() - 0.5) * 0.18, LOW_Y + supportDepth(p) + 0.022, -4.6 + (r() - 0.5) * 0.4), pose: p, fs: -1, alpha: 0.75, st: ST_COLD, seed: 81 + i * 3, s: 0.9 + 0.12 * r(), shadow: 0.3, face: { smile: -0.15 } });
  }
  drawGroup(PL[3], A, V3(SX - 4.6, LOW_Y + 1.2, -2.7), fr);
  drawGroup(PL[4], B, V3(SX - 5.0, LOW_Y + 1.2, -4.6), fr);
  return true;
}

// ------------------------------------------------------------------ puertas
function door1Angle(t) {
  if (t < EV.push1) return 0;
  const open = 0.32 * smooth(prog(t, EV.push1 + 0.05, EV.slam1 - 0.1));
  return open * (1 - smooth(prog(t, EV.slam1, EV.slam1 + 0.07)));     // portazo en la cara
}
const doorPushX = (t) => 0.85 * Math.sin(door1Angle(t));
function door10Angle(t) { return 1.45 * easeOut(prog(t, EV.door10, EV.door10 + 0.75)); }
const door10Push = (t) => 0.85 * Math.sin(Math.min(door10Angle(t), 0.5));
function updateDoors(t) {
  const sh = setAt(t) === 'corr' ? shotAt(t) : 0;
  for (let k = 1; k <= 10; k++) {
    const D = DOORS[k];
    let a = 0;
    if (k === 1) a = door1Angle(t);
    else if (k >= 3 && k <= 9) a = sh === 3 && k === 9 ? 1.35 : 0;
    else if (k === 10) a = door10Angle(t);
    D.leaves.forEach((L) => { L.pv.rotation.y = a * L.s; });
  }
  // la #2: se agrieta con luz fría y se rompe en piezas que caen hacia delante
  const u = smooth(prog(t, EV.push2 + 0.05, EV.break2));
  const q = Math.round(u * 12) / 12;
  if (q !== D2.lastU) { D2.drawCracks(q); D2.lastU = q; }
  D2.mat.emissiveIntensity = 0.9 * u;
  D2.parts.forEach((P) => {
    const ag = t - EV.break2;
    if (ag <= 0) { P.m.position.copy(P.home); P.m.rotation.set(0, 0, 0); return; }
    const tl = (P.v.y + Math.sqrt(P.v.y * P.v.y + 19.6 * (P.home.y - P.floorY))) / 9.8;
    const tt = Math.min(ag, tl), y = Math.max(P.floorY, P.home.y + P.v.y * tt - 4.9 * tt * tt);
    const slide = Math.max(0, Math.min(ag, tl + 0.25) - tl);
    P.m.position.set(P.home.x + 0.03 + P.v.x * (tt + slide * 0.5), y, P.home.z + P.v.z * (tt + slide * 0.3));
    const f = smooth(tt / tl);
    P.m.rotation.set(P.w.x * 0.12 * tt, P.w.y * 0.25 * tt, -Math.PI / 2 * f);
  });
}

// ------------------------------------------------------------------ objetos animados
const WEEK = 3.0;                                                       // una semana entera cada 3 s: el bucle
function updateOffice(t) {
  const tl = tLoop(t), u = (tl % WEEK) / WEEK;
  // reloj: de las 9 a las 5 en cada vuelta del bucle; se congela en el freno
  const hours = 9 + 8 * u, mins = (hours % 1) * 60;
  WCLOCK.hh.rotation.z = -(hours % 12) / 12 * Math.PI * 2;
  WCLOCK.mh.rotation.z = -mins / 60 * Math.PI * 2;
  WCLOCK.sh.rotation.z = -(tl * 6 % 60) / 60 * Math.PI * 2 * 4;
  // panel L M X J V: cada día se tacha y la semana vuelve a empezar
  const day = Math.floor(u * 5.6), q = Math.round(tl * 12) / 12;
  if (CAL.q !== q) {
    CAL.q = q; const g = CAL.g;
    g.fillStyle = '#d8dee8'; g.fillRect(0, 0, 1024, 320);
    g.fillStyle = '#3a4a6a'; g.fillRect(0, 0, 1024, 62);
    g.font = '800 40px "Inter", "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e8eef8'; g.fillText('SEMANA', 512, 33);
    ['L', 'M', 'X', 'J', 'V'].forEach((d, i) => {
      const x = 112 + i * 200;
      g.strokeStyle = '#8a96ac'; g.lineWidth = 4; g.strokeRect(x - 86, 84, 172, 214);
      g.font = '900 150px "Inter", "DejaVu Sans", sans-serif'; g.fillStyle = '#24304a'; g.fillText(d, x, 196);
      if (i < day) { g.strokeStyle = '#c0302a'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 64, 112); g.lineTo(x + 64, 276); g.moveTo(x + 64, 112); g.lineTo(x - 64, 276); g.stroke(); }
    });
    CAL.tex.needsUpdate = true;
  }
  const roll = smooth(prog(t, RISE0 + 0.05, RISE1 + 0.1));
  HERO_CHAIR.g.position.x = HERO_CHAIR.sx - 0.42 * roll; HERO_CHAIR.g.rotation.y = 0.25 * roll;
  MONS.forEach((m, i) => { m.material.color.setScalar(frozen(t) ? 0.55 : 0.9 + 0.1 * Math.sin(t * 7 + i)); });
}
const VIS_POS = [V3(LX + 0.15, 2.15, -0.3), V3(LX + 0.88, 1.6, -0.2), V3(LX + 0.3, 1.0, 0.2)];
const VIS_HIGH = [V3(LX - 2.2, 2.45, -1.6), V3(LX - 1.35, 2.62, -2.0), V3(LX - 0.55, 2.4, -1.75)];
function updateVisions(t, set) {
  const T0 = [EV.libertad, EV.elegir, EV.ayudar];
  VISIONS.forEach((V, i) => {
    let on = false, pos, sc = 1, op = 1, li = 0;
    if (set === 'vis' && t >= T0[i] - 0.35) {
      on = true;
      const u = easeOut(prog(t, T0[i] - 0.35, T0[i] + 0.35));
      pos = VIS_POS[i].clone().add(V3(0, 0.05 * Math.sin(t * 1.3 + i * 2), 0)).lerp(V3(VP.x + 0.3, 1.2, VP.z + 0.3), 1 - u);
      sc = 0.3 + 0.7 * u; op = u; li = 2.6 * u * (0.85 + 0.15 * Math.sin(t * 3 + i)) * (1 + 0.6 * pulse(t, EV.orgullo, 0.8));
    } else if (set === 'sofa') {
      on = true;
      const u = smooth(prog(t, 35.4, 43.6));
      pos = VIS_HIGH[i].clone().add(V3(0, 0.25 * u + 0.04 * Math.sin(t * 0.9 + i), -0.9 * u));
      sc = 0.62 - 0.2 * u; op = 0.95 - 0.4 * u; li = 0.9 * (1 - 0.6 * u);
    }
    V.gr.visible = on;
    if (!on) { V.L.intensity = 0; return; }
    V.gr.position.copy(pos); V.gr.scale.setScalar(sc);
    V.gr.lookAt(camera.position.x, pos.y, camera.position.z);
    V.img.material.opacity = op; V.fm.opacity = op; V.fm.emissiveIntensity = 0.6 + 0.6 * op;
    V.L.intensity = li;
  });
}

// ------------------------------------------------------------------ cielo
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
const SUN_DIR = V3(0.62, 0.1, -1).normalize(), STAR_DIR = V3(-0.62, 0.42, -1).normalize();
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512);
  const st = set === 'stair' ? [[0, '#141c38'], [0.3, '#3a3a64'], [0.44, '#c27a6a'], [0.5, '#ffc890'], [0.56, '#7a5a6a'], [1, '#1a1a2a']] : [[0, '#05070c'], [1, '#0a0e16']];
  for (const [o, c] of st) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  const out = set === 'stair';
  SUN.visible = out;
  if (out) { SUN.position.copy(camera.position).add(SUN_DIR.clone().multiplyScalar(240)); SUN.scale.set(150, 150, 1); SUN.material.color.set('#ffd0a0'); SUN.lookAt(camera.position); }
  STAR.visible = out;
  if (out) { STAR.position.set(SX - 6, 9, -40); const s = 2.2 * (1 + 0.15 * Math.sin(t * 3)); STAR.scale.set(s, s, 1); STAR.lookAt(camera.position); }
  MOUNT.forEach((m, i) => { m.visible = out && i === 2; m.material.color.set(['#2a2a44', '#3a3450', '#6a4a5a'][i]); m.position.x = camera.position.x + 30 - i * 10; m.position.y = -18 + m.geometry.parameters.height / 2 - i * 6 - 30; });
  CLOUDS.forEach((m, i) => {
    const s = CLS[i]; m.visible = out;
    m.position.set(camera.position.x + (s.a - 0.5) * 260 + 40 + t * 0.4 * (s.c - 0.5), 18 + s.b * 40, -120 - s.c * 70); m.lookAt(camera.position); const sc = 40 + 30 * s.d; m.scale.set(sc, sc, 1);
    m.material.color.set(s.a > 0.45 ? lerpC('#ffb27a', '#ffe0b0', s.e) : '#4a5478'); m.material.opacity = 0.5;
  });
}

// ------------------------------------------------------------------ cámara
function camKeys(t, A) {
  const L = (a, b, u) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], u); return o; };
  const seq = (k) => { let i = 0; while (i < k.length - 2 && t >= k[i + 1][0]) i++; return L(k[i][1], k[i + 1][1], smooth(prog(t, k[i][0], k[i + 1][0]))); };
  const set = setAt(t);
  if (set === 'office') {
    if (t < T.STOP) return seq([[0, { tx: -0.25, ty: 1.55, tz: -1.0, d: 6.4, yaw: -0.06, el: 0.16 }], [5.2, { tx: -1.2, ty: 1.7, tz: -1.4, d: 6.0, yaw: -0.08, el: 0.14 }],
      [7.6, { tx: -3.95, ty: 1.95, tz: -2.2, d: 5.4, yaw: -0.08, el: 0.11 }], [11.4, { tx: -3.95, ty: 2.0, tz: -2.3, d: 5.0, yaw: -0.07, el: 0.1 }],
      [13.2, { tx: -0.05, ty: 1.3, tz: -0.6, d: 5.0, yaw: -0.12, el: 0.14 }], [T.STOP, { tx: 0.0, ty: 1.18, tz: -0.25, d: 4.1, yaw: -0.12, el: 0.12 }]]);
    const a = { tx: 0.0, ty: 1.18, tz: -0.25, d: 4.1, yaw: -0.12, el: 0.12 }, zoom = { tx: 0.08, ty: 1.08, tz: -0.05, d: 2.3, yaw: -0.12, el: 0.07 };
    const up = { tx: -0.25, ty: 1.42, tz: -0.3, d: 3.2, yaw: -0.2, el: 0.05 }, end = { tx: -0.35, ty: 1.5, tz: -0.4, d: 3.6, yaw: -0.24, el: 0.05 };
    return L(L(L(a, zoom, easeOut(prog(t, T.STOP + 0.02, T.STOP + 0.4))), up, smooth(prog(t, RISE0 - 0.1, RISE1 + 0.3))), end, smooth(prog(t, 20.5, T.VIS0)));
  }
  if (set === 'vis') return seq([[T.VIS0, { tx: LX - 0.1, ty: 1.45, tz: -0.1, d: 4.6, yaw: -0.16, el: 0.04 }], [28.5, { tx: LX + 0.12, ty: 1.55, tz: -0.15, d: 4.9, yaw: -0.12, el: 0.03 }], [T.SOFA0, { tx: LX + 0.05, ty: 1.5, tz: -0.15, d: 4.3, yaw: -0.16, el: 0.04 }]]);
  if (set === 'sofa') return seq([[T.SOFA0, { tx: LX - 1.55, ty: 1.2, tz: -0.55, d: 3.9, yaw: 0.1, el: 0.07 }], [35.4, { tx: LX - 1.45, ty: 1.55, tz: -0.8, d: 4.8, yaw: 0.08, el: 0.06 }],
    [39.6, { tx: LX - 1.4, ty: 1.75, tz: -0.9, d: 5.6, yaw: 0.06, el: 0.04 }], [T.C1, { tx: LX - 1.6, ty: 1.2, tz: -0.6, d: 3.5, yaw: 0.1, el: 0.06 }]]);
  if (set === 'corr') {
    const sh = shotAt(t), hx = A.hip.x;
    if (sh === 1) return seq([[T.C1, { tx: GATE(1) - 0.75, ty: 1.45, tz: -0.35, d: 4.9, yaw: -0.42, el: 0.08 }], [EV.slam1, { tx: GATE(1) - 0.5, ty: 1.35, tz: -0.35, d: 4.2, yaw: -0.42, el: 0.07 }], [T.C2, { tx: GATE(1) - 0.6, ty: 1.3, tz: -0.35, d: 3.9, yaw: -0.4, el: 0.07 }]]);
    if (sh === 2) return seq([[T.C2, { tx: GATE(2) - 0.9, ty: 1.4, tz: -0.2, d: 5.2, yaw: -0.4, el: 0.08 }], [EV.break2, { tx: GATE(2) - 0.6, ty: 1.3, tz: -0.2, d: 4.7, yaw: -0.36, el: 0.08 }], [T.C3, { tx: GATE(2) - 1.1, ty: 1.35, tz: -0.2, d: 5.6, yaw: -0.3, el: 0.09 }]]);
    if (sh === 3) return seq([[T.C3, { tx: GATE(10) - 1.2, ty: 1.5, tz: -0.3, d: 5.0, yaw: -0.46, el: 0.07 }], [EV.door10, { tx: GATE(10) - 0.6, ty: 1.55, tz: -0.3, d: 4.8, yaw: -0.42, el: 0.07 }], [T.C4, { tx: GATE(10) - 0.2, ty: 1.6, tz: -0.3, d: 6.0, yaw: -0.38, el: 0.07 }]]);
    return seq([[T.C4, { tx: GATE(2) - 1.25, ty: 1.45, tz: -0.2, d: 5.8, yaw: -0.3, el: 0.1 }], [T.STAIR0, { tx: GATE(2) - 1.2, ty: 1.4, tz: -0.2, d: 4.9, yaw: -0.28, el: 0.09 }]]);
  }
  // escalera: plano amplio, travelling de perfil 3/4 subiendo con él y dolly ascendente hasta el final
  const hx = A.hip.x, hy = A.hip.y;
  const wide = { tx: SX - 0.4, ty: 1.0, tz: -1.8, d: 12.5, yaw: -0.16, el: 0.27 }, wide2 = { tx: SX - 0.6, ty: 0.9, tz: -1.5, d: 10.6, yaw: -0.18, el: 0.25 };
  const track = { tx: hx + 0.35, ty: hy + 0.4, tz: -0.3, d: 5.6, yaw: -0.3, el: 0.22 };
  const u = prog(t, 75.0, T.END);
  const fin = { tx: hx + lerp(0.35, 0.9, u), ty: hy + lerp(0.45, -0.6, easeInOut(u)), tz: lerp(-0.25, -1.4, u), d: lerp(5.4, 13.5, easeInOut(u)), yaw: lerp(-0.3, -0.18, u), el: lerp(0.22, 0.42, easeInOut(u)) };
  return L(L(L(wide, wide2, smooth(prog(t, T.STAIR0, 62.0))), track, smooth(prog(t, 61.9, 63.6))), fin, smooth(prog(t, 75.0, 76.2)));
}
function applyCam(t, A) {
  const c = camKeys(t, A);
  const tgt = V3(c.tx + 0.015 * Math.sin(t * 0.7), c.ty + 0.012 * Math.sin(t * 0.9), c.tz);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  const sh = 0.025 * pulse(t, EV.stop, 0.12) + 0.03 * pulse(t, EV.slam1, 0.15) + 0.035 * pulse(t, EV.break2, 0.2) + 0.02 * pulse(t, EV.door10 + 0.2, 0.3);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  camera.fov = 50; camera.near = 0.05; camera.far = 600; camera.updateProjectionMatrix(); camera.lookAt(tgt); camera.updateMatrixWorld();
  const sc = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  for (const p of [mistPts, goldPts, dustPts, sparkPts]) p.material.uniforms.scale.value = sc;
  skyMesh.position.copy(camera.position);
}

// ------------------------------------------------------------------ luces y ambiente
function setLights(t, set, A) {
  OFFICE.visible = set === 'office'; LIV.visible = set === 'vis' || set === 'sofa'; CORR.visible = set === 'corr'; STAIR.visible = set === 'stair';
  heroL.intensity = 0; sunL.intensity = 0; keyL.color.set('#b4c4e4'); moonL.color.set('#a8c4ff');
  if (set === 'office') {
    const fz = smooth(prog(t, T.STOP, T.STOP + 0.25)), beam = smooth(prog(t, EV.espera + 0.2, RISE1 + 0.4));
    OFF_LIGHTS.forEach((L) => { L.intensity = 3.0 * (1 - 0.62 * fz); });
    offRim.intensity = 2.4;
    BEAM.L.intensity = 16 * beam; BEAM.m.material.opacity = 0.14 * beam * (0.9 + 0.1 * Math.sin(t * 2));
    hemi.intensity = lerp(0.95, 0.5, fz); hemi.color.set('#7a8cb8'); hemi.groundColor.set('#0c0e16');
    moonL.intensity = lerp(0.7, 0.3, fz); keyL.intensity = lerp(0.6, 0.25, fz);
    heroL.intensity = 2.5 * beam; heroL.color.set('#ffb060'); heroL.position.copy(A.hip).add(V3(-0.6, 1.2, 0.5));
    scene.fog.color.set('#1a2230'); scene.fog.density = 0.02; renderer.toneMappingExposure = lerp(1.15, 1.02, fz);
  } else if (set === 'vis') {
    hemi.intensity = 0.32; hemi.color.set('#5a6890'); hemi.groundColor.set('#0a0a10'); moonL.intensity = 0.25; keyL.intensity = 0.2;
    livL.intensity = 0.5; sofaL.intensity = 0.3; livRim.intensity = 1.2; TV.L.intensity = 0.15; TV.scr.material.color.set('#101622');
    heroL.intensity = 2.8 * smooth(prog(t, EV.libertad - 0.3, EV.libertad + 0.5)) * (1 + 0.6 * pulse(t, EV.orgullo, 0.9)); heroL.color.set('#ffb860'); heroL.position.copy(A.hip).add(V3(0.7, 1.1, 0.6));
    scene.fog.color.set('#0c0e16'); scene.fog.density = 0.03; renderer.toneMappingExposure = 1.15;
  } else if (set === 'sofa') {
    hemi.intensity = 0.85; hemi.color.set('#6a80b8'); hemi.groundColor.set('#0c0e16'); moonL.intensity = 0.6; keyL.intensity = 0.5;
    livL.intensity = 2.6; sofaL.intensity = 2.6; livRim.intensity = 2.2;
    TV.L.intensity = 1.6 + 0.6 * Math.sin(t * 13) * Math.sin(t * 5.3); TV.scr.material.color.set(lerpC('#3a5a90', '#8aa8e0', 0.5 + 0.5 * Math.sin(t * 9)));
    scene.fog.color.set('#141a28'); scene.fog.density = 0.028; renderer.toneMappingExposure = 1.12;
  } else if (set === 'corr') {
    const sh = shotAt(t), hx = sh === 4 ? GATE(2) - 2 : A.hip.x;
    hemi.intensity = 1.0; hemi.color.set('#7a90c8'); hemi.groundColor.set('#0e1018'); moonL.intensity = 0.8; keyL.intensity = 0.6;
    corrL.forEach((L, i) => { L.position.set(hx - 2.0 + i * 1.6, 3.0, 0.9); L.intensity = 4.2; });
    corrRim.position.set(hx - 1.2, 1.7, 1.8); corrRim.intensity = 2.6;
    const op = sh >= 3 ? smooth(prog(t, EV.door10 + 0.05, EV.door10 + 0.6)) : 0;
    const far = sh === 4 ? 0.35 : 0;
    GLOW10.L.intensity = 26 * op * (1 + 0.5 * pulse(t, EV.door10 + 0.3, 0.6)); GLOW10.m.material.opacity = 0.95 * op; GLOW10.shaft.material.opacity = 0.55 * op;
    GLOW10.back.visible = op > 0.01;
    if (sh === 3) { heroL.intensity = 4 * op + 1.5; heroL.color.set('#ffb060'); heroL.position.copy(A.hip).add(V3(0.6, 0.9, 0.5)); }
    if (sh === 4) { heroL.intensity = 3 * far; heroL.color.set('#ffb060'); heroL.position.set(GATE(2) + 1.8, 1.4, -0.2); }
    scene.fog.color.set('#121a2a'); scene.fog.density = 0.026; renderer.toneMappingExposure = 1.12;
  } else {
    hemi.intensity = 1.0; hemi.color.set('#8a9ed0'); hemi.groundColor.set('#1a1620'); moonL.intensity = 0.7; moonL.color.set('#9ab4ff'); keyL.intensity = 0.4; keyL.color.set('#ffe0c0');
    sunL.intensity = 2.6; sunL.position.copy(V3(SX, 0, 0).add(SUN_DIR.clone().multiplyScalar(60)));
    stairGold.position.copy(A.hip).add(V3(0.5, 0.6, 0.9)); stairGold.intensity = 3.2;
    heroL.intensity = 2.2; heroL.color.set('#ffb060'); heroL.position.copy(A.hip).add(V3(0.3, 1.0, 0.8));
    scene.fog.color.set('#5a6488'); scene.fog.density = 0.013; renderer.toneMappingExposure = 1.06;
  }
}

// ------------------------------------------------------------------ partículas
function mistAt(t, set) {
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i];
    if (set === 'stair') { const x = SX - 14 + s.a * 26 + 0.15 * t * (s.d - 0.3), y = LOW_Y + 0.05 + s.b * 0.9, z = -16 + s.c * 14; mistPts.set(i, x, y, z, [0.55, 0.62, 0.85], 0.16 * (0.5 + 0.5 * s.e), 1.4 + 2 * s.e); }
    else if (set === 'corr') { const x = (shotAt(t) === 3 ? GATE(10) - 6 : GATE(1) - 5) + s.a * 10 + 0.1 * t * (s.d - 0.3), y = 0.03 + s.b * 0.35, z = -2.2 + s.c * 3.4; mistPts.set(i, x, y, z, [0.5, 0.6, 0.8], 0.12 * (0.5 + 0.5 * s.e), 0.7 + s.e); }
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
}
function dustAt(t, set) {
  const tf = set === 'office' ? (t < T.STOP ? t : t < 18.6 ? T.STOP : T.STOP + (t - 18.6) * 0.4) : t;   // el polvo también se congela
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i];
    let o = null;
    if (set === 'office') { const inBeam = t > EV.espera && i % 3 === 0; o = [-4 + s.a * 8, 0.3 + s.b * 3.0, -3.2 + s.c * 4.2, inBeam ? [1, 0.82, 0.5] : [0.75, 0.82, 1.0], inBeam ? 0.45 : 0.2]; }
    else if (set === 'vis' || set === 'sofa') o = [LX - 4 + s.a * 8, 0.1 + s.b * 2.8, -2.3 + s.c * 3.2, set === 'vis' ? [1, 0.85, 0.6] : [0.8, 0.85, 0.95], set === 'vis' ? 0.3 : 0.25];
    if (!o) { dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); continue; }
    dustPts.set(i, o[0] + 0.05 * Math.sin(tf * 0.5 + s.d * 6), o[1] + 0.06 * Math.sin(tf * 0.6 + s.c * 6), o[2], o[3], o[4] * (0.4 + 0.6 * s.e), 0.008 + 0.01 * s.e);
  }
  dustPts.done();
}
function sparksAt(t, set) {
  const hide = (i) => sparkPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i];
    if (set !== 'corr') { hide(i); continue; }
    const sh = shotAt(t), t0 = sh === 1 ? EV.slam1 : sh === 2 ? EV.break2 : null;
    if (t0 === null) { hide(i); continue; }
    const ag = t - t0 - s.e * 0.12, gx = sh === 1 ? GATE(1) - 0.06 : GATE(2) - 0.02;
    if (ag < 0 || ag > 0.9) { hide(i); continue; }
    const a2 = s.a * Math.PI * 2, sp = 1.0 + 2.4 * s.b;
    const ox = gx, oy = 0.6 + s.c * 2.2, oz = sh === 1 ? DOOR_Z0 + 1.7 * (0.85 + 0.15 * s.d) : DOOR_Z0 + 1.7 * s.d;
    sparkPts.set(i, ox - Math.abs(Math.cos(a2)) * sp * ag * 0.8, oy + Math.sin(a2) * sp * ag * 0.6 - 4.9 * ag * ag, oz + (s.d - 0.5) * sp * ag * 0.5, [0.7, 0.85, 1], 1.2 * (1 - ag / 0.9), 0.012 + 0.018 * s.d);
  }
  sparkPts.done();
}
function goldAt(t, set, chest) {
  const hide = (i) => goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i];
    if (set === 'vis') {                                                  // motas que salen de las visiones
      const k = i % 3, V = VISIONS[k]; if (!V.gr.visible || i >= 150) { hide(i); continue; }
      const ph = (t * 0.25 + s.a) % 1, p = V.gr.position;
      goldPts.set(i, p.x + (s.b - 0.5) * 0.9 - ph * 0.5, p.y + (s.c - 0.5) * 0.7 + ph * 0.3, p.z + (s.d - 0.5) * 0.4 + 0.2, [1, 0.8, 0.45], 0.7 * Math.sin(Math.PI * ph) * V.img.material.opacity, 0.01 + 0.02 * s.e);
    } else if (set === 'corr' && shotAt(t) === 3 && t >= EV.door10) {    // estallido de luz por la puerta #10
      const ag = ((t - EV.door10) * (0.6 + 0.6 * s.e) + s.a * 2) % 2.2;
      goldPts.set(i, GATE(10) + 0.4 - ag * (1.2 + 2 * s.b), 0.2 + s.c * 2.6 + 0.2 * Math.sin(ag * 3 + i), LANE_Z + (s.d - 0.5) * 1.8, [1, 0.8, 0.45], 0.9 * (1 - ag / 2.2) * smooth(prog(t, EV.door10, EV.door10 + 0.4)), 0.012 + 0.03 * s.e);
    } else if (set === 'stair') {                                          // motas doradas del amanecer alrededor de la escalera
      if (i < 120 && chest) {
        const ph = (t * 0.4 + s.a) % 1;
        goldPts.set(i, chest.x + (s.b - 0.5) * 0.8 - ph * 0.4, chest.y + (s.c - 0.6) * 0.9 + ph * 0.6, chest.z + (s.d - 0.5) * 0.5, [1, 0.8, 0.42], 0.6 * Math.sin(Math.PI * ph), 0.008 + 0.014 * s.e);
      } else {
        const cx = camera.position.x, a = t * 0.2 + s.a * 6.28, R = lerp(2, 10, s.e);
        goldPts.set(i, cx - R + s.b * R * 2 + 0.3 * Math.sin(a), 0.2 + s.c * 6 + 0.2 * Math.cos(a * 1.3), camera.position.z - 2 - s.d * R, [1, 0.8, 0.45], 0.4 * (0.4 + 0.6 * s.a), 0.015 + 0.03 * s.e);
      }
    } else hide(i);
  }
  goldPts.done();
}

// ------------------------------------------------------------------ 2D: halos, subtítulos, cierre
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
function sunRays(x, y, a, t) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const r = mulberry32(77);
  for (let i = 0; i < 16; i++) {
    const th = Math.PI * 0.45 + i * 0.13 + (r() - 0.5) * 0.05, wd = 0.02 + r() * 0.03, op = (0.04 + r() * 0.05) * (0.8 + 0.2 * Math.sin(t * 0.8 + i)), Lr = 2000;
    const g = ctx.createRadialGradient(x, y, 0, x, y, Lr);
    g.addColorStop(0, `rgba(255,200,120,${op * a})`); g.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(th - wd) * Lr, y + Math.sin(th - wd) * Lr); ctx.lineTo(x + Math.cos(th + wd) * Lr, y + Math.sin(th + wd) * Lr); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function starFlare(x, y, a, t) {
  if (a <= 0.01) return;
  halo(x, y, 140, '255,214,140', 0.55 * a);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.rotate(0.1 * Math.sin(t * 0.5));
  for (const [ang, L] of [[0, 120], [Math.PI / 2, 120], [Math.PI / 4, 55], [-Math.PI / 4, 55]]) {
    ctx.save(); ctx.rotate(ang); const g = ctx.createLinearGradient(-L, 0, L, 0); g.addColorStop(0, 'rgba(255,220,150,0)'); g.addColorStop(0.5, `rgba(255,236,190,${0.8 * a})`); g.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = g; ctx.fillRect(-L, -2.5, 2 * L, 5); ctx.restore();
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
function drawClosing(t) {
  const a1 = smooth(prog(t, EV.negociar - 0.05, EV.negociar + 0.35)), a2 = smooth(prog(t, EV.voice_end + 0.05, EV.voice_end + 0.35));
  if (a1 <= 0) return;
  const y = SAFE.top + 160;
  const g = ctx.createLinearGradient(0, y - 160, 0, y + 190); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, `rgba(4,4,8,${0.55 * a1})`); g.addColorStop(0.75, `rgba(4,4,8,${0.55 * a1})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, y - 160, W, 350);
  ctx.save(); ctx.font = `900 116px ${FONT}`; ctx.letterSpacing = '5px'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const maxW = W - SAFE.left - SAFE.right - 20, mw = ctx.measureText('SIN NEGOCIAR').width;
  const s = Math.min(1, maxW / mw) * (0.9 + 0.1 * easeOut(prog(t, EV.negociar, EV.negociar + 0.4)));
  ctx.translate(TEXT_X, y + 30); ctx.scale(s, s); ctx.globalAlpha = a1;
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(8,4,2,0.9)'; ctx.strokeText('SIN NEGOCIAR', 0, 0);
  ctx.shadowColor = 'rgba(255,180,80,0.8)'; ctx.shadowBlur = 30; ctx.fillStyle = '#ffc44f'; ctx.fillText('SIN NEGOCIAR', 0, 0);
  ctx.restore();
  caption('CON TUS METAS.', y + 115, a2, '#fff1d6', 54);
}

// ------------------------------------------------------------------ render
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const set = setAt(t);
  const A = protoAt(set === 'office' && frozen(t) && t < EV.espera ? T.STOP : tq);
  applyCam(t, A);
  setLights(t, set, A);
  drawSky(t, set);
  if (set === 'office') updateOffice(t);
  updateVisions(t, set);
  updateDoors(t);
  // protagonista: frío en la rutina, dorado frente a las visiones, en la #10 y en la escalera
  const sh = set === 'corr' ? shotAt(t) : 0;
  const warm = set === 'vis' || set === 'stair' || sh === 3;
  const style = { color: '#f1e6d1', back: '#c2b49c', ink: '#120904', glow: warm ? 'rgba(255,190,100,0.5)' : 'rgba(150,190,255,0.25)', rim: warm ? goldRim(1) : coldRim(1), seed: 3, face: face({ ink: '#120904', ...(MOOD[A.mood] || {}) }) };
  const J = drawActor(PL[0], A, tq, fr, style);
  PL[1].m.visible = false; PL[2].m.visible = false;
  if (!officeRows(tq, fr) && !quitters(tq, fr) && !crowdRows(tq, fr)) { PL[3].m.visible = false; PL[4].m.visible = false; }
  const chestW = J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2]);
  goldAt(t, set, chestW); mistAt(t, set); dustAt(t, set); sparksAt(t, set);
  renderer.render(scene, camera);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  if (set === 'office') {
    const b = smooth(prog(t, EV.espera + 0.2, RISE1 + 0.4));
    const wp = S(V3(-1.25, 2.6, OFF_BZ + 0.1)); halo(wp[0], wp[1], 520, '255,190,110', 0.55 * b);
    if (b > 0) { const hs = S(chestW); halo(hs[0], hs[1], 220, '255,190,110', 0.22 * b); }
  } else if (set === 'vis') {
    VISIONS.forEach((V) => { if (V.gr.visible) { const p = S(V.gr.position); halo(p[0], p[1], 330 * V.gr.scale.x, '255,196,110', 0.45 * V.img.material.opacity); } });
    const hd = S(J.world(J.head)); halo(hd[0], hd[1], 160, '255,200,120', 0.25 * smooth(prog(t, EV.libertad, EV.libertad + 0.6)));
  } else if (set === 'sofa') {
    if (A.phoneQ) { const pp = S(J.world(A.phoneQ)); halo(pp[0], pp[1], 260, '110,160,255', 0.5); }
    const tp = S(TV.scr.getWorldPosition(V3(0, 0, 0))); if (tp[2] < 1) halo(tp[0], tp[1], 380, '120,160,255', 0.22 + 0.08 * Math.sin(t * 13));
    VISIONS.forEach((V) => { const p = S(V.gr.position); halo(p[0], p[1], 200 * V.gr.scale.x, '255,196,110', 0.3 * V.img.material.opacity); });
  } else if (set === 'corr') {
    if (sh === 1 || sh === 2) { const k = sh, ag = t - (k === 1 ? EV.slam1 : EV.break2); const p = S(V3(GATE(k) - 0.06, 1.5, LANE_Z)); halo(p[0], p[1], 300, '150,200,255', 0.6 * pulse(ag + 1e-3, 0, 0.25) * (ag >= 0 ? 1 : 0)); }
    if (sh === 1 && door1Angle(t) > 0.02) { const p = S(V3(GATE(1) + 0.2, 1.4, DOOR_Z1 - 0.1)); halo(p[0], p[1], 180, '170,210,255', 0.35); }
    if (sh === 3) {
      const op = smooth(prog(t, EV.door10, EV.door10 + 0.5)), p = S(V3(GATE(10) + 0.4, 1.6, LANE_Z));
      halo(p[0], p[1], 900, '255,200,120', 0.9 * op); halo(p[0], p[1], 420, '255,236,200', 0.8 * op * (0.8 + 0.2 * Math.sin(t * 3)));
      const pl = S(V3(GATE(10) - 0.31, DOOR_H + 0.31, -0.2)); halo(pl[0], pl[1], 160, '255,200,110', 0.45);
      if (t < EV.door10) { const hs = S(chestW); halo(hs[0], hs[1], 200, '255,190,100', 0.3); }
    }
    if (sh === 4) { const p = S(V3(GATE(10), 1.6, LANE_Z)); if (p[2] < 1) halo(p[0], p[1], 500, '255,190,110', 0.35); }
  } else {
    const sunS = S(SUN.position.clone()); if (sunS[2] < 1) { halo(sunS[0], sunS[1], 760, '255,190,110', 0.6); sunRays(sunS[0], sunS[1], 1, t); }
    const st = S(STAR.position.clone()); if (st[2] < 1) starFlare(st[0], st[1], 1, t);
    const hs = S(chestW); halo(hs[0], hs[1], 240, '255,190,100', 0.28);
  }
  // gradación: frío en la rutina; en la escalera frío a la izquierda (multitud) y ámbar a la derecha (amanecer)
  ctx.globalCompositeOperation = 'multiply';
  if (set === 'stair') { const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#b8c8ee'); g.addColorStop(0.55, '#e8e0e0'); g.addColorStop(1, '#ffe6c8'); ctx.fillStyle = g; }
  else ctx.fillStyle = set === 'vis' || sh === 3 ? '#ffe9cf' : set === 'office' && frozen(t) ? '#c4d0ea' : '#ced8f2';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  // destellos: cortes, el freno seco (frío) y la puerta #10 (oro)
  const cuts = [T.VIS0, T.SOFA0, T.C1, T.C2, T.C3, T.C4, T.STAIR0];
  let fl = 0; for (const c of cuts) fl = Math.max(fl, 0.35 * pulse(t, c, 0.09));
  fl = Math.max(fl, 0.5 * pulse(t, T.STOP, 0.08));
  const gold = 0.85 * win(t, EV.door10 + 0.1, EV.door10 + 0.7, 0.15);
  if (fl > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(200,220,255,${fl})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (gold > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,140,${0.55 * gold})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  vignette(set === 'stair' ? 0.42 : set === 'office' && frozen(t) ? 0.72 : 0.6);
  drawSub(t);
  drawClosing(t);
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__state = { A, J };
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SUBS = TL.subs; T.END = TL.duration;
  SUBS[SUBS.length - 1].t1 = Math.min(SUBS[SUBS.length - 1].t1, EV.voice_end + 0.08);
  buildFootEvents();
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  return { ok: 1 };
};
window.__dbg = () => ({ PL, camera, protoAt, scene, THREE, V3, OFFICE, LIV, CORR, STAIR, EV, SUBS, stairHip, footAt, DOORS });
window.__ready = true;
