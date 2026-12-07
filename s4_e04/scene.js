// S4 E04 (ES) - "EL TORPE TE PASA ENCIMA" - temporada 4, formato narrado cinematográfico, 100% original
// Aula azul fría: el primero de la clase escribe impecable mientras él cuenta su idea frente a la pizarra y tres se ríen.
// Split-screen vertical 3D: a la izquierda el PERFECCIONISTA (biblioteca perfecta, planos holográficos, 10 libros
// apilados y un botón EMPEZAR con el cursor cargando sin hacer clic); a la derecha el VALIENTE (taller vivo: 10 proyectos,
// los tres primeros se derrumban y le abren grietas kintsugi; cada intento nuevo sale más firme y más dorado).
// El hueco: él salta y aterriza en oro; el otro mide el vacío con una regla. +5 AÑOS: obra dorada gigante vs. el mismo
// botón cubierto de telarañas. Cierre ámbar: tres sellos (MOVERSE / INTENTAR / ATREVERSE) mientras camina de perfil.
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
const OX = 0, LX = 40, WX = 80, GXL = 120, GXR = 160, BX = 200, FX = 240;
const woodM = stdM('#ffffff', { map: tiled(T_WOOD, 3, 3), roughness: 0.55, metalness: 0.05 });
const trimM = stdM('#1a2230', { roughness: 0.6, metalness: 0.2 });
const darkWood = stdM('#3a2618', { roughness: 0.6 });
const metalM = stdM('#2a3040', { roughness: 0.4, metalness: 0.6 });
// aula: pupitres de perfil (todos miran hacia +x, a la pizarra); él presenta su idea delante de la pizarra
const DESK_TOP = 0.74, SEAT_Y = 0.45, CL_BZ = -3.4;
const PERF_SX = -0.55, PERF_Z = 0.55;                                  // asiento del estudiante impecable (primer plano)
const MOCK = [{ sx: -0.25, z: -1.0 }, { sx: 0.6, z: -1.7 }, { sx: -1.25, z: -1.75 }];  // los tres que se burlan (sentados)
const EMPTY_DESKS = [{ sx: -1.65, z: -2.75 }, { sx: -0.35, z: -2.6 }, { sx: 1.05, z: -2.6 }, { sx: -3.0, z: -1.7 }, { sx: -2.2, z: 0.4 }];
const PRES = { x: 1.55, z: -0.55 };                                     // donde él cuenta su idea (mirando a la clase)
// biblioteca del perfeccionista
const LIB_DESK = { x0: LX + 0.02, x1: LX + 0.82, z0: -0.45, z1: 0.25, top: 0.78 };
const STACK = { x: LX + 0.42, z: -0.12 };                              // los 10 libros
const BTN = { x: LX + 0.85, z: -0.85, top: 1.02 };                     // pedestal del botón EMPEZAR
const PERF_LIB = { x: LX - 0.3, z: 0.05 };
// taller del valiente
const SITE = { x: WX + 0.25, z: -0.05, top: 0.14 };                    // palé donde levanta cada intento
const BLK = { w: 0.46, h: 0.2, d: 0.34 };
const CRATE = { x: WX - 0.8, z: -0.32, top: 0.78, hx: 0.16, hz: 0.22 };  // caja alta de bloques a su izquierda
const HERO_SHOP = WX - 0.42;
// el hueco (dos precipicios: frío a la izquierda, amanecer a la derecha)
const GAP_W = 2.0;
// la gran obra dorada (+5 años) y el camino final
const BIG = { x: BX + 2.2, z: -5.5 };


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


// ------------------------------------------------------------------ aula azul fría: el primero de la clase y el que habla de su idea
function boardTex() {
  const [c, g] = canvas(1536, 768), r = mulberry32(21);
  g.fillStyle = '#1e2a26'; g.fillRect(0, 0, 1536, 768);
  for (let i = 0; i < 40; i++) { const x = r() * 1536, y = r() * 768, R = 60 + r() * 160; const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, 'rgba(200,220,210,0.06)'); gr.addColorStop(1, 'rgba(200,220,210,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
  g.strokeStyle = 'rgba(235,240,235,0.75)'; g.fillStyle = 'rgba(235,240,235,0.8)'; g.lineWidth = 5; g.lineCap = 'round';
  g.font = '600 58px "DejaVu Sans", sans-serif'; g.textBaseline = 'middle';
  g.fillText('f(x) = ax² + bx + c', 70, 110); g.fillText('Δ = b² − 4ac', 70, 200);
  g.font = '600 44px "DejaVu Sans", sans-serif'; g.fillText('x = (−b ± √Δ) / 2a', 70, 285);
  g.beginPath(); g.moveTo(70, 560); g.lineTo(560, 560); g.moveTo(90, 700); g.lineTo(90, 380); g.stroke();
  g.beginPath(); for (let i = 0; i <= 40; i++) { const x = 100 + i * 11, y = 650 - 0.0022 * (x - 330) ** 2 * 1.3 - 40; i ? g.lineTo(x, 700 - (700 - y)) : g.moveTo(x, y); } g.stroke();
  // su idea: un boceto con tiza dorada (una bombilla, una flecha y un edificio)
  g.strokeStyle = 'rgba(255,200,110,0.95)'; g.fillStyle = 'rgba(255,200,110,0.95)'; g.lineWidth = 7;
  const bx = 1060, by = 250;
  g.beginPath(); g.arc(bx, by, 70, Math.PI * 0.8, Math.PI * 2.2); g.lineTo(bx + 36, by + 110); g.lineTo(bx - 36, by + 110); g.closePath(); g.stroke();
  for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(bx - 32, by + 126 + k * 16); g.lineTo(bx + 32, by + 126 + k * 16); g.stroke(); }
  for (let k = 0; k < 7; k++) { const a = -Math.PI * 0.95 + k * Math.PI * 0.32; g.beginPath(); g.moveTo(bx + Math.cos(a) * 92, by + Math.sin(a) * 92); g.lineTo(bx + Math.cos(a) * 125, by + Math.sin(a) * 125); g.stroke(); }
  g.beginPath(); g.moveTo(bx + 110, by + 300); g.quadraticCurveTo(bx + 200, by + 260, bx + 260, by + 330); g.stroke();
  g.beginPath(); g.moveTo(bx + 238, by + 300); g.lineTo(bx + 262, by + 332); g.lineTo(bx + 226, by + 342); g.stroke();
  g.strokeRect(bx + 280, by + 210, 110, 250); g.strokeRect(bx + 390, by + 290, 80, 170);
  for (let y = by + 240; y < by + 440; y += 45) for (const x of [bx + 300, bx + 345]) g.strokeRect(x, y, 24, 26);
  g.font = '700 64px "DejaVu Sans", sans-serif'; g.fillText('MI IDEA', bx - 150, by + 340);
  return cvTex(c);
}
function posterTex(kind) {
  const [c, g] = canvas(256, 360);
  g.fillStyle = kind ? '#2a3a5a' : '#3a2a3a'; g.fillRect(0, 0, 256, 360);
  g.strokeStyle = 'rgba(220,230,255,0.6)'; g.lineWidth = 6; g.strokeRect(12, 12, 232, 336);
  g.fillStyle = 'rgba(220,230,255,0.8)';
  if (kind) { for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(128, 150, 20 + i * 9, 0, 7); g.globalAlpha = 0.12; g.fill(); } g.globalAlpha = 1; g.beginPath(); g.arc(128, 150, 26, 0, 7); g.fill(); }
  else { for (let i = 0; i < 6; i++) g.fillRect(40, 60 + i * 44, 60 + (i * 37) % 120, 18); }
  return cvTex(c);
}
const CLASS = new THREE.Group(); scene.add(CLASS);
const clWall = stdM('#ffffff', { map: tiled(wallTex(), 4, 2), roughness: 0.95, metalness: 0 });
const tableM = stdM('#c8ccd4', { roughness: 0.5, metalness: 0.1 });
const lamM = stdM('#8a6a4a', { map: tiled(T_WOOD, 1, 1), roughness: 0.6 });
{
  const g = CLASS;
  box(g, stdM('#ffffff', { map: tiled(T_WOOD, 6, 6), roughness: 0.75, color: col('#6a7080') }), -8, 8, -0.06, 0, CL_BZ, 8);
  // pared del fondo: ventanal con la ciudad de noche a la izquierda y la pizarra a la derecha
  const WIN = [-5.2, -1.3], WY = [0.95, 2.75];
  box(g, clWall, -8, WIN[0], 0, 3.4, CL_BZ - 0.15, CL_BZ); box(g, clWall, WIN[1], 8, 0, 3.4, CL_BZ - 0.15, CL_BZ);
  box(g, clWall, WIN[0], WIN[1], 0, WY[0], CL_BZ - 0.15, CL_BZ); box(g, clWall, WIN[0], WIN[1], WY[1], 3.4, CL_BZ - 0.15, CL_BZ);
  const city = new THREE.Mesh(new THREE.PlaneGeometry(WIN[1] - WIN[0], WY[1] - WY[0]), basic(col('#ffffff'), { map: T_CITY, fog: false }));
  city.position.set((WIN[0] + WIN[1]) / 2, (WY[0] + WY[1]) / 2, CL_BZ - 0.12); g.add(city);
  for (let x = WIN[0]; x <= WIN[1] + 0.01; x += (WIN[1] - WIN[0]) / 3) box(g, trimM, x - 0.035, x + 0.035, WY[0], WY[1], CL_BZ - 0.1, CL_BZ + 0.03);
  box(g, trimM, WIN[0] - 0.06, WIN[1] + 0.06, WY[0] - 0.07, WY[0], CL_BZ - 0.1, CL_BZ + 0.1); box(g, trimM, WIN[0] - 0.06, WIN[1] + 0.06, WY[1], WY[1] + 0.06, CL_BZ - 0.1, CL_BZ + 0.04);
  box(g, trimM, (WIN[0] + WIN[1]) / 2 - 2.0, (WIN[0] + WIN[1]) / 2 + 2.0, (WY[0] + WY[1]) / 2 - 0.02, (WY[0] + WY[1]) / 2 + 0.02, CL_BZ - 0.1, CL_BZ + 0.02);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8), new THREE.MeshStandardMaterial({ map: boardTex(), roughness: 0.85, emissive: col('#ffffff'), emissiveMap: boardTex(), emissiveIntensity: 0.18 }));
  board.position.set(1.9, 1.75, CL_BZ + 0.03); g.add(board);
  box(g, lamM, 0.05, 3.75, 0.8, 0.86, CL_BZ, CL_BZ + 0.12); box(g, lamM, 0.05, 3.75, 2.65, 2.7, CL_BZ, CL_BZ + 0.06);
  box(g, lamM, 0.0, 0.08, 0.8, 2.7, CL_BZ, CL_BZ + 0.06); box(g, lamM, 3.72, 3.8, 0.8, 2.7, CL_BZ, CL_BZ + 0.06);
  for (let i = 0; i < 5; i++) box(g, stdM('#e8e8e0'), 0.5 + i * 0.12, 0.58 + i * 0.12, 0.86, 0.885, CL_BZ + 0.04, CL_BZ + 0.07);
  box(g, clWall, -8.15, -8, 0, 3.4, CL_BZ, 8); box(g, clWall, 8, 8.15, 0, 3.4, CL_BZ, 8);
  box(g, stdM('#c8ccd8', { roughness: 0.9 }), -8, 8, 3.4, 3.45, CL_BZ, 8);
  box(g, trimM, -8, 8, 0, 0.12, CL_BZ, CL_BZ + 0.03);
  // reloj, carteles y estantería de la clase
  const ck = new THREE.Mesh(new THREE.CircleGeometry(0.28, 40), stdM('#e8ecf2', { emissive: col('#ffffff'), emissiveIntensity: 0.15 })); ck.position.set(-0.6, 2.85, CL_BZ + 0.03); g.add(ck);
  const ckR = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.025, 8, 40), metalM); ckR.position.copy(ck.position); g.add(ckR);
  for (const [a, L] of [[0.9, 0.16], [2.6, 0.22]]) { const h = new THREE.Mesh(new THREE.PlaneGeometry(0.025, L), basic(col('#12161e'))); h.position.set(-0.6 + Math.sin(a) * L / 2, 2.85 + Math.cos(a) * L / 2, CL_BZ + 0.04); h.rotation.z = -a; g.add(h); }
  [[-6.3, 1.9, 1], [-5.7, 1.9, 0], [4.6, 1.9, 1], [5.3, 1.9, 0]].forEach(([x, y, k]) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.7), stdM('#ffffff', { map: posterTex(k), roughness: 0.8 })); p.position.set(x, y, CL_BZ + 0.02); g.add(p); });
  const shelf = (x0, z0) => {
    box(g, darkWood, x0, x0 + 1.4, 0, 2.2, z0, z0 + 0.35);
    const r = mulberry32(Math.round(x0 * 10) + 99);
    for (let s = 0; s < 4; s++) {
      const y = 0.15 + s * 0.52; box(g, stdM('#2a1c12'), x0 + 0.04, x0 + 1.36, y - 0.03, y, z0 + 0.02, z0 + 0.36);
      let x = x0 + 0.08; while (x < x0 + 1.28) { const w = 0.04 + r() * 0.05, h = 0.26 + r() * 0.16; box(g, stdM(['#3a4a6a', '#5a3a3a', '#3a5a4a', '#6a6050', '#2a3450'][Math.floor(r() * 5)], { roughness: 0.8 }), x, x + w, y, y + h, z0 + 0.06, z0 + 0.32); x += w + 0.008; }
    }
  };
  shelf(-7.6, CL_BZ); shelf(5.6, CL_BZ);
  // mesa del profesor con un globo terráqueo
  box(g, darkWood, 3.0, 4.2, 0.72, 0.78, -2.4, -1.5); box(g, darkWood, 3.05, 4.15, 0, 0.72, -2.38, -2.3);
  for (const [x, z] of [[3.05, -1.55], [4.15, -1.55]]) box(g, darkWood, x - 0.03, x + 0.03, 0, 0.72, z - 0.03, z + 0.03);
  cyl(g, metalM, 3.5, 0.78, 0.84, -1.95, 0.08, 0.1, 12); const gl = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), stdM('#3a6a9a', { roughness: 0.5 })); gl.position.set(3.5, 1.04, -1.95); g.add(gl);
  // lámparas colgantes
  for (const x of [-3, -0.6, 1.8]) { cyl(g, metalM, x, 3.0, 3.4, -0.8, 0.008, 0.008, 6); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 20, 1, true), stdM('#2a3040', { side: THREE.DoubleSide, metalness: 0.5 })); sh.position.set(x, 2.95, -0.8); g.add(sh); const bl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), basic(col('#e8f0ff'))); bl.position.set(x, 2.88, -0.8); g.add(bl); }
}
// pupitre de perfil (mira hacia +x): mesa delante, silla con respaldo detrás de la espalda
const CL_CHAIRS = [];
function schoolDesk(sx, z, tidy) {
  const g = CLASS;
  box(g, tableM, sx + 0.38, sx + 1.02, DESK_TOP - 0.035, DESK_TOP, z - 0.42, z + 0.42);
  box(g, lamM, sx + 0.38, sx + 1.02, DESK_TOP - 0.05, DESK_TOP - 0.035, z - 0.42, z + 0.42);
  for (const [x, zz] of [[sx + 0.42, z - 0.38], [sx + 0.98, z - 0.38], [sx + 0.42, z + 0.38], [sx + 0.98, z + 0.38]]) box(g, metalM, x - 0.02, x + 0.02, 0, DESK_TOP - 0.05, zz - 0.02, zz + 0.02);
  box(g, metalM, sx + 0.7, sx + 1.0, 0.32, 0.34, z - 0.38, z + 0.38);
  const c = new THREE.Group(); c.position.set(sx, 0, z); g.add(c);
  const cm = stdM('#3a4a6a', { roughness: 0.6 });
  box(c, lamM, -0.19, 0.19, SEAT_Y - 0.05, SEAT_Y, -0.2, 0.2);
  box(c, lamM, -0.27, -0.23, SEAT_Y + 0.08, 0.88, -0.19, 0.19);
  for (const [x, zz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) box(c, cm, x - 0.018, x + 0.018, 0, SEAT_Y - 0.05, zz - 0.018, zz + 0.018);
  box(c, cm, -0.27, -0.23, SEAT_Y - 0.05, SEAT_Y + 0.08, -0.17, -0.13); box(c, cm, -0.27, -0.23, SEAT_Y - 0.05, SEAT_Y + 0.08, 0.13, 0.17);
  CL_CHAIRS.push(c);
  const t = DESK_TOP;
  if (tidy) {
    // escritorio impecable: libros alineados, cuaderno abierto, regla y lápices paralelos
    const cols = ['#2a3a6a', '#3a4a7a', '#24305a'];
    cols.forEach((cc, i) => box(g, stdM(cc, { roughness: 0.6 }), sx + 0.82, sx + 1.0, t + i * 0.045, t + (i + 1) * 0.045 - 0.002, z - 0.38, z - 0.12));
    const nb = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.22), stdM('#ffffff', { map: (() => { const [cc, gg] = canvas(256, 192); gg.fillStyle = '#eef2f8'; gg.fillRect(0, 0, 256, 192); gg.strokeStyle = '#8aa0c8'; gg.lineWidth = 2; for (let y = 20; y < 192; y += 14) { gg.beginPath(); gg.moveTo(8, y); gg.lineTo(248, y); gg.stroke(); } gg.fillStyle = '#2a3a6a'; for (let y = 22; y < 150; y += 14) gg.fillRect(14, y - 8, 60 + (y * 7) % 150, 4); gg.strokeStyle = '#90a0b8'; gg.beginPath(); gg.moveTo(128, 0); gg.lineTo(128, 192); gg.stroke(); return cvTex(cc); })(), roughness: 0.9 }));
    nb.rotation.set(-Math.PI / 2, 0, 0); nb.position.set(sx + 0.62, t + 0.003, z + 0.02); g.add(nb);
    box(g, stdM('#c8d4e8', { metalness: 0.3 }), sx + 0.45, sx + 0.95, t, t + 0.004, z + 0.24, z + 0.27);
    for (let i = 0; i < 3; i++) box(g, stdM(['#d8b040', '#3a5aa0', '#b03030'][i], { roughness: 0.5 }), sx + 0.5, sx + 0.66, t, t + 0.012, z + 0.31 + i * 0.025, z + 0.322 + i * 0.025);
    const lmp = new THREE.Group(); lmp.position.set(sx + 0.95, t, z + 0.3); g.add(lmp);
    cyl(lmp, metalM, 0, 0, 0.02, 0, 0.06, 0.06, 14); rod(lmp, metalM, V3(0, 0.02, 0), V3(-0.04, 0.3, 0), 0.008, 6);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.09, 14, 1, true), stdM('#2a3a5a', { side: THREE.DoubleSide })); hd.position.set(-0.07, 0.3, 0); hd.rotation.z = 0.6; lmp.add(hd);
  } else {
    const r = mulberry32(Math.round((sx + 5) * 31 + z * 7));
    box(g, stdM(['#5a4a3a', '#3a4a5a', '#4a3a4a'][Math.floor(r() * 3)], { roughness: 0.7 }), sx + 0.6 + r() * 0.1, sx + 0.85 + r() * 0.1, t, t + 0.04, z - 0.25 + r() * 0.1, z + 0.05 + r() * 0.1);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.29), stdM('#c8d0dc', { roughness: 0.9 })); p.rotation.set(-Math.PI / 2, 0, (r() - 0.5) * 0.8); p.position.set(sx + 0.55 + r() * 0.2, t + 0.002, z + 0.15); g.add(p);
  }
}
schoolDesk(PERF_SX, PERF_Z, true);
MOCK.forEach((m) => schoolDesk(m.sx, m.z, false));
EMPTY_DESKS.forEach((m) => schoolDesk(m.sx, m.z, false));
const CL_LIGHTS = [-3, -0.6, 1.8].map((x) => { const L = new THREE.PointLight(col('#c4d4ff'), 2.6, 8, 1.1); L.position.set(x, 2.8, -0.8); CLASS.add(L); return L; });
const clRim = new THREE.PointLight(col('#9ec4ff'), 2.2, 7, 1.2); clRim.position.set(-1.8, 1.8, 2.0); CLASS.add(clRim);
const clBoardL = new THREE.PointLight(col('#ffc070'), 0, 4, 1.4); clBoardL.position.set(2.0, 1.8, -2.2); CLASS.add(clBoardL);


// ------------------------------------------------------------------ biblioteca perfecta del perfeccionista (azul frío)
function spinesTex(seed, dusty) {
  const [c, g] = canvas(1024, 256), r = mulberry32(seed);
  g.fillStyle = '#120e0c'; g.fillRect(0, 0, 1024, 256);
  let x = 0;
  while (x < 1024) {
    const w = 18 + r() * 30, h = 150 + r() * 100, cc = ['#2a3a6a', '#3a2a2a', '#2a4a3a', '#5a4a30', '#3a3a52', '#1e2a44', '#4a2e3a'][Math.floor(r() * 7)];
    g.fillStyle = cc; g.fillRect(x, 256 - h, w - 2, h);
    g.fillStyle = 'rgba(255,230,170,0.35)'; g.fillRect(x + 2, 256 - h + 14, w - 6, 3); g.fillRect(x + 2, 256 - 22, w - 6, 3);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + w - 6, 256 - h, 4, h);
    x += w;
  }
  if (dusty) { g.fillStyle = 'rgba(200,205,215,0.25)'; g.fillRect(0, 0, 1024, 256); }
  return cvTex(c);
}
function holoTex(kind) {
  const [c, g] = canvas(512, 384), r = mulberry32(kind * 13 + 5);
  g.fillStyle = 'rgba(40,120,220,0.18)'; g.fillRect(0, 0, 512, 384);
  g.strokeStyle = 'rgba(140,210,255,0.35)'; g.lineWidth = 1;
  for (let x = 0; x <= 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 384); g.stroke(); }
  for (let y = 0; y <= 384; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.strokeStyle = 'rgba(190,235,255,0.95)'; g.lineWidth = 6; g.strokeRect(6, 6, 500, 372);
  g.lineWidth = 3; g.fillStyle = 'rgba(210,240,255,0.95)'; g.font = '800 56px "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (kind === 0) {                                                       // plano técnico
    g.strokeRect(80, 90, 220, 200); g.strokeRect(300, 170, 130, 120); g.beginPath(); g.moveTo(80, 90); g.lineTo(190, 30); g.lineTo(300, 90); g.stroke();
    g.setLineDash([8, 8]); g.beginPath(); g.moveTo(60, 320); g.lineTo(450, 320); g.stroke(); g.setLineDash([]);
    g.font = '700 26px "DejaVu Sans", sans-serif'; g.fillText('4.20 m', 255, 345); g.fillText('ÁNGULO 32°', 380, 60);
  } else if (kind === 1 || kind === 2) {
    g.fillText(kind === 1 ? 'PLAN A' : 'PLAN B', 256, 70);
    g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.strokeRect(60, 130 + i * 44, 24, 24); g.fillRect(100, 136 + i * 44, 120 + r() * 230, 12); if (i < 3) { g.beginPath(); g.moveTo(64, 142 + i * 44); g.lineTo(72, 150 + i * 44); g.lineTo(82, 132 + i * 44); g.stroke(); } }
  } else if (kind === 3) {
    g.font = '800 44px "DejaVu Sans", sans-serif'; g.fillText('MOMENTO', 256, 60); g.fillText('PERFECTO', 256, 112);
    g.lineWidth = 6; g.beginPath(); g.arc(256, 250, 90, 0, 7); g.stroke(); g.beginPath(); g.moveTo(256, 250); g.lineTo(256, 185); g.moveTo(256, 250); g.lineTo(306, 268); g.stroke();
    g.font = '700 30px "DejaVu Sans", sans-serif'; g.fillText('???', 256, 362);
  } else {                                                                // gráfico de análisis
    g.beginPath(); g.moveTo(50, 320); g.lineTo(470, 320); g.moveTo(50, 320); g.lineTo(50, 50); g.stroke();
    g.beginPath(); for (let i = 0; i <= 20; i++) { const x = 50 + i * 21, y = 300 - 40 * Math.sin(i * 0.9) - i * 6 - r() * 20; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    for (let i = 0; i < 6; i++) g.fillRect(300 + (i % 3) * 50, 60 + Math.floor(i / 3) * 30, 36, 12);
  }
  return cvTex(c);
}
function webTex(seed) {
  const [c, g] = canvas(512, 512), r = mulberry32(seed);
  g.strokeStyle = 'rgba(230,236,245,0.75)'; g.lineWidth = 1.6;
  const cx = 30, cy = 30, sp = 11;
  const ang = Array.from({ length: sp }, (_, i) => (i / (sp - 1)) * Math.PI / 2 + (r() - 0.5) * 0.06);
  for (const a of ang) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 700, cy + Math.sin(a) * 700); g.stroke(); }
  for (let R = 40; R < 520; R += 26 + r() * 10) { g.beginPath(); ang.forEach((a, i) => { const rr = R * (1 + (r() - 0.5) * 0.08), x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; i ? g.quadraticCurveTo(cx + Math.cos(a - 0.08) * rr * 0.97, cy + Math.sin(a - 0.08) * rr * 0.97, x, y) : g.moveTo(x, y); }); g.globalAlpha = 0.55 + r() * 0.4; g.stroke(); g.globalAlpha = 1; }
  for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(220,225,235,0.5)'; g.fillRect(r() * 400, r() * 400, 2, 2); }
  return cvTex(c);
}
const LIB = new THREE.Group(); LIB.visible = false; scene.add(LIB);
const BOOKS = [], WEBS = [], HOLO = [];
let BTN_CAP = null, BTN_PLATE = null, CURSOR = null, SPIN = null, LIB_LAMP = null;
{
  const g = LIB;
  box(g, stdM('#ffffff', { map: tiled(T_WOOD, 6, 6), roughness: 0.5, metalness: 0.1, color: col('#6a6e7e') }), LX - 6, LX + 6, -0.06, 0, -2.6, 6);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), stdM('#ffffff', { map: (() => { const [cc, gg] = canvas(512, 352); gg.fillStyle = '#1c2640'; gg.fillRect(0, 0, 512, 352); gg.strokeStyle = '#5a6a9a'; gg.lineWidth = 10; gg.strokeRect(20, 20, 472, 312); gg.lineWidth = 3; gg.strokeRect(46, 46, 420, 260); for (let i = 0; i < 8; i++) { gg.beginPath(); gg.arc(256, 176, 30 + i * 14, 0, 7); gg.stroke(); } return cvTex(cc); })(), roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(LX + 0.3, 0.004, -0.2); g.add(rug);
  // estanterías del suelo al techo y un ventanal alto con luna en el centro
  const BZ = -2.4, shelfM = stdM('#2a1c14', { roughness: 0.6 });
  const shelves = (x0, x1, dusty) => {
    box(g, shelfM, x0, x1, 0, 5.2, BZ - 0.1, BZ);
    for (let s = 0; s < 8; s++) {
      const y = 0.12 + s * 0.62;
      box(g, shelfM, x0, x1, y - 0.04, y, BZ, BZ + 0.36);
      const row = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 0.08, 0.42), stdM('#ffffff', { map: spinesTex(70 + s * 3 + Math.round(x0), dusty), roughness: 0.8 }));
      row.position.set((x0 + x1) / 2, y + 0.21, BZ + 0.3); g.add(row);
    }
    for (const x of [x0, x1 - 0.06]) box(g, shelfM, x, x + 0.06, 0, 5.2, BZ, BZ + 0.38);
  };
  shelves(LX - 4.5, LX - 0.25, false); shelves(LX + 1.35, LX + 5.5, false);
  // ventanal alto (cielo nocturno y luna)
  const sky = (() => { const [cc, gg] = canvas(512, 1024), r = mulberry32(3); const gr = gg.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, '#060a18'); gr.addColorStop(1, '#1a2a4a'); gg.fillStyle = gr; gg.fillRect(0, 0, 512, 1024); for (let i = 0; i < 160; i++) { gg.fillStyle = `rgba(220,230,255,${r() * 0.8})`; gg.fillRect(r() * 512, r() * 900, 2, 2); } const mg = gg.createRadialGradient(330, 260, 0, 330, 260, 160); mg.addColorStop(0, 'rgba(230,240,255,1)'); mg.addColorStop(0.35, 'rgba(210,225,255,0.9)'); mg.addColorStop(0.4, 'rgba(160,190,255,0.3)'); mg.addColorStop(1, 'rgba(120,150,255,0)'); gg.fillStyle = mg; gg.fillRect(0, 0, 512, 600); return cvTex(cc); })();
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.6), basic(col('#ffffff'), { map: sky, fog: false })); win.position.set(LX + 0.55, 3.0, BZ - 0.08); g.add(win);
  box(g, stdM('#1c1a20'), LX - 0.25, LX + 1.35, 0, 1.2, BZ - 0.1, BZ); box(g, stdM('#1c1a20'), LX - 0.25, LX + 1.35, 4.8, 5.2, BZ - 0.1, BZ);
  for (const x of [LX - 0.25, LX + 0.55, LX + 1.35]) box(g, trimM, x - 0.04, x + 0.04, 1.2, 4.8, BZ - 0.08, BZ + 0.02);
  for (const y of [1.2, 2.4, 3.6, 4.8]) box(g, trimM, LX - 0.25, LX + 1.35, y - 0.03, y + 0.03, BZ - 0.08, BZ + 0.02);
  box(g, stdM('#2a2430'), LX - 0.3, LX + 1.4, 1.14, 1.2, BZ, BZ + 0.22);
  // escalera de biblioteca y globo
  for (const z of [BZ + 0.45, BZ + 0.85]) rod(g, darkWood, V3(LX - 1.3, 0, z), V3(LX - 1.0, 3.6, z - 0.0), 0.025, 6);
  for (let k = 1; k < 10; k++) { const y = k * 0.36, x = LX - 1.3 + 0.3 * y / 3.6; box(g, darkWood, x - 0.02, x + 0.02, y - 0.015, y + 0.015, BZ + 0.45, BZ + 0.85); }
  // mesa de lectura perfecta
  const D = LIB_DESK;
  box(g, darkWood, D.x0, D.x1, D.top - 0.05, D.top, D.z0, D.z1);
  box(g, stdM('#24304a', { roughness: 0.9 }), D.x0 + 0.06, D.x1 - 0.06, D.top, D.top + 0.003, D.z0 + 0.06, D.z1 - 0.06);
  for (const [x, z] of [[D.x0 + 0.05, D.z0 + 0.05], [D.x1 - 0.05, D.z0 + 0.05], [D.x0 + 0.05, D.z1 - 0.05], [D.x1 - 0.05, D.z1 - 0.05]]) box(g, darkWood, x - 0.03, x + 0.03, 0, D.top - 0.05, z - 0.03, z + 0.03);
  // flexo frío
  LIB_LAMP = new THREE.Group(); LIB_LAMP.position.set(D.x1 - 0.08, D.top, D.z0 + 0.1); g.add(LIB_LAMP);
  cyl(LIB_LAMP, metalM, 0, 0, 0.025, 0, 0.07, 0.07, 16); rod(LIB_LAMP, metalM, V3(0, 0.02, 0), V3(-0.05, 0.42, 0), 0.01, 6); rod(LIB_LAMP, metalM, V3(-0.05, 0.42, 0), V3(-0.22, 0.48, 0), 0.01, 6);
  const hd = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 16, 1, true), stdM('#3a4a6a', { side: THREE.DoubleSide, metalness: 0.5 })); hd.position.set(-0.24, 0.44, 0); hd.rotation.z = 0.5; LIB_LAMP.add(hd);
  // los 10 libros (se apilan uno a uno, alineados al milímetro)
  const BC = ['#2a3a6a', '#3a4c7c', '#24305a', '#4a5a8a', '#2c3c5c', '#36466e', '#1e2a4e', '#405080', '#2a3660', '#3c4a74'];
  let y = D.top + 0.003;
  for (let k = 0; k < 10; k++) {
    const h = 0.055 + (k % 3) * 0.006, w = 0.34 - (k % 2) * 0.02, d = 0.25 - (k % 3) * 0.01;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [stdM('#e8e2d0'), stdM('#e8e2d0'), stdM(BC[k]), stdM(BC[k]), stdM('#e8e2d0'), stdM(BC[k])].map((mm) => { mm.roughness = 0.7; return mm; }));
    m.position.set(STACK.x, y + h / 2, STACK.z); g.add(m);
    const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.002, h * 0.22, d + 0.002), stdM('#c8a860', { metalness: 0.5, roughness: 0.4 })); band.position.copy(m.position); g.add(band);
    BOOKS.push({ m, band, y: y + h / 2, h, top: y + h, base: m.material.map((mm) => mm.color.clone()) });
    y += h;
  }
  // pedestal con el gran botón EMPEZAR (frontal a la cámara) y el cursor que se queda cargando
  const P = BTN;
  box(g, stdM('#1a2232', { metalness: 0.5, roughness: 0.4 }), P.x - 0.2, P.x + 0.2, 0, 0.08, P.z - 0.2, P.z + 0.2);
  box(g, stdM('#222c40', { metalness: 0.5, roughness: 0.4 }), P.x - 0.14, P.x + 0.14, 0.08, P.top, P.z - 0.14, P.z + 0.14);
  box(g, stdM('#1a2232', { metalness: 0.5, roughness: 0.35 }), P.x - 0.2, P.x + 0.2, P.top, P.top + 0.05, P.z - 0.2, P.z + 0.2);
  BTN_CAP = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.06, 32), new THREE.MeshStandardMaterial({ color: col('#7adcff'), emissive: col('#5ac8ff'), emissiveIntensity: 1.2, roughness: 0.3 }));
  BTN_CAP.position.set(P.x, P.top + 0.08, P.z); g.add(BTN_CAP);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 8, 40), metalM); ring.rotation.x = Math.PI / 2; ring.position.set(P.x, P.top + 0.055, P.z); g.add(ring);
  const plate = (() => { const [cc, gg] = canvas(512, 128); gg.fillStyle = '#0c1424'; gg.fillRect(0, 0, 512, 128); gg.strokeStyle = '#7adcff'; gg.lineWidth = 6; gg.strokeRect(6, 6, 500, 116); gg.font = '900 74px "Inter", "DejaVu Sans", sans-serif'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.shadowColor = '#5ac8ff'; gg.shadowBlur = 16; gg.fillStyle = '#c8f0ff'; gg.fillText('EMPEZAR', 256, 68); return cvTex(cc); })();
  BTN_PLATE = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.075), new THREE.MeshStandardMaterial({ map: plate, emissive: col('#ffffff'), emissiveMap: plate, emissiveIntensity: 0.9, roughness: 0.4 }));
  BTN_PLATE.position.set(P.x, P.top - 0.12, P.z + 0.142); g.add(BTN_PLATE);
  const cur = (() => { const [cc, gg] = canvas(256, 256); gg.translate(60, 30); gg.beginPath(); gg.moveTo(0, 0); gg.lineTo(0, 150); gg.lineTo(38, 116); gg.lineTo(64, 176); gg.lineTo(88, 164); gg.lineTo(62, 106); gg.lineTo(110, 106); gg.closePath(); gg.fillStyle = '#f4f8ff'; gg.fill(); gg.lineWidth = 9; gg.strokeStyle = '#0a1220'; gg.stroke(); return cvTex(cc); })();
  CURSOR = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ map: cur, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  CURSOR.position.set(P.x + 0.1, P.top + 0.42, P.z + 0.05); CURSOR.renderOrder = 6; g.add(CURSOR);
  const sp = (() => { const [cc, gg] = canvas(256, 256); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; gg.fillStyle = `rgba(160,225,255,${0.15 + 0.85 * i / 11})`; gg.beginPath(); gg.arc(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92, 16, 0, 7); gg.fill(); } return cvTex(cc); })();
  SPIN = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ map: sp, transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: THREE.AdditiveBlending }));
  SPIN.position.set(P.x + 0.27, P.top + 0.36, P.z + 0.05); SPIN.renderOrder = 6; g.add(SPIN);
  // hologramas de planos
  for (let k = 0; k < 5; k++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.465), new THREE.MeshBasicMaterial({ map: holoTex(k), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    m.renderOrder = 5; g.add(m); HOLO.push(m);
  }
  // telarañas (+5 años): en el botón, en el cursor, en los libros y en las esquinas de las estanterías
  const web = (x, y, z, s, rz, seed, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: webTex(seed), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(0, ry, rz); m.renderOrder = 6; g.add(m); WEBS.push(m); return m; };
  web(P.x - 0.03, P.top + 0.26, P.z + 0.21, 0.42, -Math.PI / 2, 5);                      // del canto del pedestal al cursor
  web(P.x + 0.2, P.top + 0.03, P.z + 0.205, 0.3, Math.PI, 7);                            // sobre la placa EMPEZAR
  web(P.x - 0.2, 0.08, P.z + 0.205, 0.5, 0, 9);                                          // pie del pedestal
  web(STACK.x + 0.18, D.top + 0.36, STACK.z + 0.14, 0.42, -Math.PI / 2, 11);              // libros -> flexo
  web(LX - 0.29, 4.25, BZ + 0.4, 0.7, -Math.PI / 2, 13);
  web(LX + 1.39, 4.25, BZ + 0.4, 0.7, Math.PI, 15);
  web(D.x0 + 0.03, D.top - 0.07, D.z1 + 0.005, 0.32, -Math.PI / 2, 17);
}
const libLamp = new THREE.PointLight(col('#a8c8ff'), 1.6, 3.2, 1.4); libLamp.position.set(LIB_DESK.x1 - 0.32, LIB_DESK.top + 0.38, LIB_DESK.z0 + 0.1); LIB.add(libLamp);
const libMoon = new THREE.SpotLight(col('#9ab8ff'), 10, 12, 0.5, 0.7, 1.0); libMoon.position.set(LX + 0.6, 4.2, -2.6); libMoon.target.position.set(LX + 0.2, 0, 0.3); LIB.add(libMoon); LIB.add(libMoon.target);
const libRim = new THREE.PointLight(col('#a8d0ff'), 2.4, 6, 1.2); libRim.position.set(LX - 1.6, 1.8, 1.4); LIB.add(libRim);
const btnL = new THREE.PointLight(col('#6ad0ff'), 1.4, 2.5, 1.5); btnL.position.set(BTN.x, BTN.top + 0.4, BTN.z + 0.3); LIB.add(btnL);


// ------------------------------------------------------------------ taller del valiente (cálido, vivo, desordenado)
function brickTex() {
  const [c, g] = canvas(512, 512), r = mulberry32(19);
  g.fillStyle = '#2a1a14'; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) for (let k = -1; k < 5; k++) {
    const x = k * 128 + (row % 2) * 64, y = row * 32;
    const cc = col('#7a4632').offsetHSL((r() - 0.5) * 0.03, (r() - 0.5) * 0.1, (r() - 0.5) * 0.12);
    g.fillStyle = '#' + cc.getHexString(); g.fillRect(x + 3, y + 3, 122, 26);
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,220,190'},${r() * 0.1})`; g.fillRect(x + 3 + r() * 120, y + 3 + r() * 24, 2 + r() * 6, 2 + r() * 4); }
  }
  return cvTex(c);
}
function concreteTex() {
  const [c, g] = canvas(512, 512), r = mulberry32(23);
  g.fillStyle = '#5a5450'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,240,220'},${r() * 0.07})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 4, 1 + r() * 4); }
  for (let i = 0; i < 18; i++) { const x = r() * 512, y = r() * 512, R = 20 + r() * 60; const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, 'rgba(210,170,110,0.18)'); gr.addColorStop(1, 'rgba(210,170,110,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 3; g.strokeRect(0, 0, 512, 512);
  return cvTex(c);
}
function yardTex() {
  const [c, g] = canvas(1024, 1024), r = mulberry32(27);
  const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, '#3a3a64'); gr.addColorStop(0.45, '#c27a6a'); gr.addColorStop(0.62, '#ffc890'); gr.addColorStop(0.7, '#e0a070'); gr.addColorStop(1, '#5a4038');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  const sg = g.createRadialGradient(700, 640, 0, 700, 640, 240); sg.addColorStop(0, 'rgba(255,240,200,1)'); sg.addColorStop(0.2, 'rgba(255,210,140,0.8)'); sg.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = sg; g.fillRect(0, 300, 1024, 700);
  let x = 0; while (x < 1024) { const w = 40 + r() * 90, h = 120 + r() * 260; g.fillStyle = `rgba(${60 + r() * 20},${40 + r() * 15},${50 + r() * 20},0.92)`; g.fillRect(x, 720 - h, w, h + 304); for (let yy = 720 - h + 12; yy < 700; yy += 22) for (let xx = x + 6; xx < x + w - 8; xx += 14) if (r() < 0.25) { g.fillStyle = 'rgba(255,200,120,0.75)'; g.fillRect(xx, yy, 6, 9); } x += w + r() * 20; }
  g.strokeStyle = '#2a1e22'; g.lineWidth = 7; g.beginPath(); g.moveTo(180, 720); g.lineTo(180, 230); g.lineTo(560, 230); g.moveTo(180, 300); g.lineTo(240, 230); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.moveTo(520, 230); g.lineTo(520, 380); g.stroke(); g.fillStyle = '#2a1e22'; g.fillRect(505, 380, 30, 26);
  g.fillStyle = '#4a3a38'; g.fillRect(0, 720, 1024, 304);
  return cvTex(c);
}
const BLK_MATS_PRE = stdM('#a87a4a', { map: T_WOOD, roughness: 0.7 });
const SHOP = new THREE.Group(); SHOP.visible = false; scene.add(SHOP);
const SHOP_BZ = -2.3;
const brickM = stdM('#ffffff', { map: tiled(brickTex(), 3, 3), roughness: 0.9, metalness: 0 });
{
  const g = SHOP;
  box(g, stdM('#ffffff', { map: tiled(concreteTex(), 6, 6), roughness: 0.85, metalness: 0.05 }), WX - 6, WX + 6, -0.06, 0, SHOP_BZ, 6);
  // muro de ladrillo con el gran portón abierto al patio del amanecer
  const D0 = WX - 0.15, D1 = WX + 1.55, DH = 3.1;
  box(g, brickM, WX - 6, D0, 0, 5.4, SHOP_BZ - 0.2, SHOP_BZ); box(g, brickM, D1, WX + 6, 0, 5.4, SHOP_BZ - 0.2, SHOP_BZ); box(g, brickM, D0, D1, DH, 5.4, SHOP_BZ - 0.2, SHOP_BZ);
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), basic(col('#ffffff'), { map: yardTex(), fog: false })); yard.position.set((D0 + D1) / 2, 1.6, SHOP_BZ - 1.6); g.add(yard);
  box(g, stdM('#3a3c44', { metalness: 0.6, roughness: 0.4 }), D0 - 0.08, D1 + 0.08, DH, DH + 0.35, SHOP_BZ - 0.05, SHOP_BZ + 0.25);   // portón enrollado
  for (const x of [D0, D1]) box(g, stdM('#2a2c34', { metalness: 0.6 }), x - 0.06, x + 0.06, 0, DH, SHOP_BZ - 0.2, SHOP_BZ + 0.08);
  box(g, stdM('#4a3a30', { roughness: 0.9 }), D0, D1, -0.06, 0.0, SHOP_BZ - 3.5, SHOP_BZ);
  // vigas y polipasto
  for (const z of [-1.6, 0.2, 2.0]) box(g, stdM('#3a3a40', { metalness: 0.7, roughness: 0.4 }), WX - 6, WX + 6, 4.6, 4.8, z - 0.08, z + 0.08);
  box(g, stdM('#3a3a40', { metalness: 0.7, roughness: 0.4 }), WX - 0.1, WX + 0.1, 4.4, 4.6, -2.2, 3.0);
  for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 6, 10), metalM); m.position.set(WX + 1.1, 4.55 - k * 0.07, -1.0); m.rotation.y = k % 2 ? Math.PI / 2 : 0; g.add(m); }
  // panel de herramientas y banco de trabajo (a la izquierda)
  box(g, stdM('#6a5038', { roughness: 0.9 }), WX - 2.6, WX - 0.45, 1.1, 2.4, SHOP_BZ, SHOP_BZ + 0.03);
  const tool = (x, y, L, w, c2) => box(g, stdM(c2, { metalness: 0.5, roughness: 0.4 }), x - w / 2, x + w / 2, y - L / 2, y + L / 2, SHOP_BZ + 0.03, SHOP_BZ + 0.06);
  tool(WX - 2.3, 1.75, 0.5, 0.05, '#8a8a90'); tool(WX - 2.3, 2.02, 0.06, 0.2, '#3a3a40');
  tool(WX - 1.95, 1.7, 0.6, 0.12, '#a0a4ac'); tool(WX - 1.6, 1.8, 0.45, 0.04, '#c03a2a'); tool(WX - 1.3, 1.75, 0.38, 0.06, '#8a8a90'); tool(WX - 0.95, 1.85, 0.3, 0.3, '#5a5a60'); tool(WX - 0.7, 1.7, 0.5, 0.04, '#d0a040');
  box(g, woodM, WX - 2.7, WX - 0.6, 0.86, 0.92, SHOP_BZ + 0.05, SHOP_BZ + 0.75);
  for (const x of [WX - 2.62, WX - 0.68]) for (const z of [SHOP_BZ + 0.1, SHOP_BZ + 0.7]) box(g, darkWood, x - 0.04, x + 0.04, 0, 0.86, z - 0.04, z + 0.04);
  box(g, stdM('#3a3a40', { metalness: 0.6 }), WX - 1.1, WX - 0.85, 0.92, 1.08, SHOP_BZ + 0.2, SHOP_BZ + 0.4);
  for (let i = 0; i < 4; i++) box(g, woodM, WX - 2.5 + i * 0.12, WX - 2.42 + i * 0.12, 0, 1.9 - i * 0.12, SHOP_BZ + 0.8 + i * 0.05, SHOP_BZ + 0.86 + i * 0.05).rotation.z = 0.12;
  // estantería alta con botes y cajas (a la derecha)
  box(g, darkWood, WX + 1.75, WX + 3.2, 0, 3.6, SHOP_BZ, SHOP_BZ + 0.45);
  for (let s = 0; s < 5; s++) {
    const y = 0.3 + s * 0.7; box(g, stdM('#2a1c12'), WX + 1.78, WX + 3.17, y - 0.03, y, SHOP_BZ + 0.02, SHOP_BZ + 0.47);
    const r = mulberry32(40 + s); let x = WX + 1.85;
    while (x < WX + 3.05) { if (r() < 0.5) { cyl(g, stdM(['#c03a2a', '#d0a040', '#3a6a9a', '#e8e0d0'][Math.floor(r() * 4)], { roughness: 0.4, metalness: 0.3 }), x + 0.08, y, y + 0.2 + r() * 0.08, SHOP_BZ + 0.24, 0.07, 0.07, 14); x += 0.2; } else { box(g, stdM('#8a6a44', { roughness: 0.9 }), x, x + 0.3, y, y + 0.22, SHOP_BZ + 0.08, SHOP_BZ + 0.4); x += 0.36; } }
  }
  // escalera de tijera y cables por el suelo
  rod(g, stdM('#c8a040', { metalness: 0.4 }), V3(WX + 2.6, 0, 0.7), V3(WX + 2.75, 2.1, 0.45), 0.025); rod(g, stdM('#c8a040', { metalness: 0.4 }), V3(WX + 2.9, 0, 0.2), V3(WX + 2.75, 2.1, 0.45), 0.025);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(WX - 2.6, 0.012, -1.2), V3(WX - 1.8, 0.012, -0.6), V3(WX - 1.4, 0.012, 0.9), V3(WX - 0.4, 0.012, 1.6), V3(WX + 1.5, 0.012, 1.8)]), 40, 0.012, 6), stdM('#141414', { roughness: 0.6 }));
  g.add(cable);
  // palé de obra y la caja de bloques
  box(g, woodM, SITE.x - 0.45, SITE.x + 0.45, 0.0, 0.03, SITE.z - 0.38, SITE.z + 0.38);
  for (const x of [-0.4, 0, 0.4]) box(g, darkWood, SITE.x + x - 0.05, SITE.x + x + 0.05, 0.03, 0.11, SITE.z - 0.38, SITE.z + 0.38);
  for (let k = 0; k < 5; k++) box(g, woodM, SITE.x - 0.45, SITE.x + 0.45, 0.11, SITE.top, SITE.z - 0.38 + k * 0.17, SITE.z - 0.27 + k * 0.17);
  const C = CRATE;
  box(g, woodM, C.x - C.hx, C.x + C.hx, 0, 0.04, C.z - C.hz, C.z + C.hz);
  for (const [x0, x1, z0, z1] of [[-C.hx, C.hx, -C.hz, -C.hz + 0.03], [-C.hx, C.hx, C.hz - 0.03, C.hz], [-C.hx, -C.hx + 0.03, -C.hz, C.hz], [C.hx - 0.03, C.hx, -C.hz, C.hz]]) box(g, woodM, C.x + x0, C.x + x1, 0.04, C.top, C.z + z0, C.z + z1);
  for (let k = 0; k < 3; k++) box(g, darkWood, C.x - C.hx - 0.005, C.x + C.hx + 0.005, 0.15 + k * 0.25, 0.19 + k * 0.25, C.z + C.hz, C.z + C.hz + 0.01);
  for (let k = 0; k < 2; k++) { const b = box(g, BLK_MATS_PRE, C.x - 0.11, C.x + 0.11, C.top - 0.12 + k * 0.08, C.top - 0.03 + k * 0.08, C.z - 0.19 + k * 0.2, C.z - 0.05 + k * 0.2); b.rotation.y = 0.12 * k; }
}
// bloques: madera al principio; cada intento nuevo sale más firme y con más vetas de oro
function blockMats() {
  const out = [];
  for (let k = 0; k < 10; k++) {
    const u = clamp((k - 2) / 7), [c, g] = canvas(256, 256), r = mulberry32(60 + k);
    const base = col('#9a6a40').lerp(col('#d8a050'), u);
    g.fillStyle = '#' + base.getHexString(); g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(60,30,10,${0.08 + r() * 0.1})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = r() * 256; g.moveTo(0, y); g.bezierCurveTo(80, y + (r() - 0.5) * 20, 170, y + (r() - 0.5) * 20, 256, y + (r() - 0.5) * 10); g.stroke(); }
    const veins = k < 3 ? 0 : 1 + Math.round(u * 4);
    for (let v = 0; v < veins; v++) { let x = r() * 256, y = 0; g.beginPath(); g.moveTo(x, y); while (y < 256) { x += (r() - 0.5) * 60; y += 20 + r() * 30; g.lineTo(x, y); } g.strokeStyle = '#3a2410'; g.lineWidth = 9; g.stroke(); g.strokeStyle = '#ffc860'; g.lineWidth = 4.5; g.stroke(); g.strokeStyle = '#fff4cc'; g.lineWidth = 1.4; g.stroke(); }
    g.strokeStyle = 'rgba(40,20,8,0.55)'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 248);
    const t = cvTex(c);
    out.push(new THREE.MeshStandardMaterial({ map: t, roughness: lerp(0.7, 0.35, u), metalness: lerp(0.05, 0.55, u), emissive: col('#ff9a40'), emissiveMap: t, emissiveIntensity: 0.05 + 0.4 * u * u }));
  }
  return out;
}
const BLK_MATS = blockMats();
const BLOCKS = Array.from({ length: 30 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(BLK.w, BLK.h, BLK.d), BLK_MATS[0]); m.visible = false; SHOP.add(m); return m; });
const shopBulbs = [WX - 1.6, WX + 0.4, WX + 2.2].map((x, i) => {
  cyl(SHOP, metalM, x, 3.0, 4.6, -0.6 + i * 0.3, 0.006, 0.006, 6);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), basic(col('#ffd49a'))); b.position.set(x, 2.95, -0.6 + i * 0.3); SHOP.add(b);
  const L = new THREE.PointLight(col('#ffb060'), 2.6, 7, 1.2); L.position.set(x, 2.85, -0.6 + i * 0.3); SHOP.add(L); return L;
});
const shopSun = new THREE.SpotLight(col('#ffb070'), 14, 14, 0.6, 0.7, 1.0); shopSun.position.set(WX + 0.7, 2.2, -4.2); shopSun.target.position.set(WX + 0.2, 0.4, 0.5); SHOP.add(shopSun); SHOP.add(shopSun.target);
const shopRim = new THREE.PointLight(col('#ffc080'), 2.2, 6, 1.2); shopRim.position.set(WX + 1.6, 1.8, 1.5); SHOP.add(shopRim);


// ------------------------------------------------------------------ el hueco: precipicio frío (izquierda) y precipicio del amanecer (derecha)
function grassTuft(g, x, z, h, c, seed) {
  const r = mulberry32(seed), m = stdM(c, { roughness: 1 });
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.02 + r() * 0.015, h * (0.6 + r() * 0.5), 4), m); b.position.set(x + (r() - 0.5) * 0.12, h * 0.3, z + (r() - 0.5) * 0.12); b.rotation.set((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5); g.add(b); }
}
const GAPS = {};
function buildGap(x0, warm) {
  const G = new THREE.Group(); G.visible = false; scene.add(G);
  const rock = stoneM(warm ? T_STONE : T_ROCK, 6, 6, warm ? '#b09080' : '#8a96b0');
  const top = stdM('#ffffff', { map: tiled(warm ? T_STONE : T_ROCK, 10, 10), roughness: 0.9, color: col(warm ? '#a08070' : '#6a7890') });
  box(G, top, x0 - 12, x0, -0.12, 0, -26, 8); box(G, rock, x0 - 12, x0, -18, -0.12, -26, 8);
  box(G, top, x0 + GAP_W, x0 + 16, -0.12, 0, -26, 8); box(G, rock, x0 + GAP_W, x0 + 16, -18, -0.12, -26, 8);
  box(G, stoneM(T_ROCK, 6, 2, warm ? '#4a3a40' : '#1a2030'), x0 - 2, x0 + GAP_W + 2, -18.5, -18, -26, 8);
  // labios del precipicio irregulares (por debajo de la superficie: los pies nunca se hunden)
  const r = mulberry32(warm ? 7 : 5);
  for (let i = 0; i < 40; i++) {
    const z = -24 + i * 0.8 + r() * 0.3, s = 0.25 + r() * 0.5;
    const a = box(G, rock, x0 - s * 0.3, x0 + s * 0.25, -0.12 - s, -0.13, z, z + s); a.rotation.set(r() * 0.3, r() * 0.6, r() * 0.3);
    const b = box(G, rock, x0 + GAP_W - s * 0.25, x0 + GAP_W + s * 0.3, -0.12 - s, -0.13, z + 0.4, z + 0.4 + s); b.rotation.set(r() * 0.3, r() * 0.6, r() * 0.3);
    for (const [xx, dir] of [[x0, -1], [x0 + GAP_W, 1]]) { const y = -1.5 - r() * 14, w = 0.4 + r() * 1.0; const c = box(G, rock, xx - dir * 0.05 - (dir < 0 ? 0 : 0.3), xx - dir * 0.05 + (dir < 0 ? 0.3 : 0), y, y + w, z, z + w * 1.3); c.rotation.set(r() * 0.4, r() * 0.4, r() * 0.4); }
  }
  if (warm) {
    // la orilla de llegada es de oro kintsugi
    const gm = new THREE.MeshStandardMaterial({ map: tiled(T_GOLD, 3, 2), color: col('#ffffff'), roughness: 0.3, metalness: 0.8, emissive: col('#ffaa50'), emissiveMap: tiled(T_GOLD, 3, 2), emissiveIntensity: 0.5 });
    box(G, gm, x0 + GAP_W, x0 + GAP_W + 3.4, 0, 0.035, -1.6, 1.4);
    for (const z of [-1.6, 1.4]) box(G, stdM('#8a6a3a', { metalness: 0.7, roughness: 0.3, emissive: col('#ff9a40'), emissiveIntensity: 0.3 }), x0 + GAP_W, x0 + GAP_W + 3.4, 0, 0.05, z - 0.03, z + 0.03);
    for (let i = 0; i < 26; i++) grassTuft(G, x0 - 6 + r() * 5.6, -3 + r() * 2.4, 0.3, '#8a7a40', 300 + i);
    for (let i = 0; i < 20; i++) grassTuft(G, x0 + GAP_W + 3.6 + r() * 6, -3 + r() * 4.4, 0.3, '#9a8440', 400 + i);
    // linternas y una bandera en la orilla dorada
    for (const [x, z] of [[x0 + GAP_W + 0.4, -1.3], [x0 + GAP_W + 3.0, -1.3]]) { cyl(G, metalM, x, 0, 1.4, z, 0.03, 0.03, 8); const l = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), basic(col('#ffd8a0'))); l.position.set(x, 1.45, z); G.add(l); }
    cyl(G, metalM, x0 + GAP_W + 2.4, 0, 3.0, -2.4, 0.035, 0.035, 8);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), stdM('#d89a40', { side: THREE.DoubleSide, emissive: col('#ff9a40'), emissiveIntensity: 0.3 })); fl.position.set(x0 + GAP_W + 2.86, 2.7, -2.4); G.add(fl);
  } else {
    // puente colgante roto: dos postes y las cuerdas cuelgan hacia el vacío
    for (const z of [-1.9, -1.1]) { cyl(G, darkWood, x0 - 0.35, 0, 1.2, z, 0.05, 0.06, 8); cyl(G, darkWood, x0 + GAP_W + 0.35, 0, 1.2, z, 0.05, 0.06, 8); }
    for (const z of [-1.9, -1.1]) {
      const c1 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(x0 - 0.35, 1.1, z), V3(x0 + 0.1, 0.2, z), V3(x0 + 0.2, -1.8, z + 0.1), V3(x0 + 0.15, -3.0, z + 0.2)]), 20, 0.015, 5), stdM('#6a5a40', { roughness: 1 })); G.add(c1);
      const c2 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(x0 + GAP_W + 0.35, 1.1, z), V3(x0 + GAP_W - 0.1, 0.1, z), V3(x0 + GAP_W - 0.2, -2.2, z - 0.1)]), 20, 0.015, 5), stdM('#6a5a40', { roughness: 1 })); G.add(c2);
    }
    for (let k = 0; k < 4; k++) { const p = box(G, woodM, x0 + 0.08, x0 + 0.14, -0.4 - k * 0.55, -0.1 - k * 0.55, -1.95, -1.05); p.rotation.z = 0.15 * (k % 2 ? 1 : -1); }
    // árboles secos y rocas
    const tree = (x, z, h) => { cyl(G, stdM('#1a1e28'), x, 0, h, z, 0.06, 0.1, 8); for (let k = 0; k < 4; k++) rod(G, stdM('#1a1e28'), V3(x, h * (0.5 + k * 0.12), z), V3(x + (k % 2 ? 0.5 : -0.5), h * (0.7 + k * 0.1), z + (k - 1.5) * 0.15), 0.025, 5); };
    tree(x0 - 2.6, -2.6, 2.6); tree(x0 + GAP_W + 2.2, -3.2, 3.0); tree(x0 - 4.5, -4.5, 3.2);
    for (let i = 0; i < 12; i++) { const s = 0.2 + r() * 0.4; const b = box(G, rock, x0 - 6 + r() * 5, x0 - 6 + r() * 5 + s, 0, s * 0.6, -4 + r() * 3, -4 + r() * 3 + s); b.position.x = x0 - 1.2 - r() * 5; }
  }
  return G;
}
GAPS.L = buildGap(GXL, false);
GAPS.R = buildGap(GXR, true);
const gapLampL = new THREE.PointLight(col('#9ab8ff'), 2.0, 6, 1.2); gapLampL.position.set(GXL - 1.4, 1.8, 1.4); GAPS.L.add(gapLampL);
const gapGoldR = new THREE.PointLight(col('#ffb060'), 3.0, 6, 1.2); gapGoldR.position.set(GXR + GAP_W + 1.2, 1.0, 0.8); GAPS.R.add(gapGoldR);
// regla azul con la que el perfeccionista mide el vacío (holograma)
const RULER = (() => {
  const [c, g] = canvas(1024, 64);
  g.fillStyle = 'rgba(80,170,255,0.6)'; g.fillRect(0, 0, 1024, 64);
  g.strokeStyle = 'rgba(200,240,255,0.95)'; g.lineWidth = 4; g.strokeRect(2, 2, 1020, 60);
  for (let i = 0; i <= 100; i++) { const x = 6 + i * 10.1; g.lineWidth = i % 10 ? 2 : 4; g.beginPath(); g.moveTo(x, 4); g.lineTo(x, i % 10 ? 22 : 36); g.stroke(); }
  g.fillStyle = 'rgba(220,245,255,1)'; g.font = '700 20px "DejaVu Sans", sans-serif'; for (let i = 1; i < 10; i++) g.fillText(String(i * 10), 6 + i * 101 - 10, 56);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.13), new THREE.MeshBasicMaterial({ map: cvTex(c), transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  m.renderOrder = 11; GAPS.L.add(m); return m;
})();

// ------------------------------------------------------------------ +5 años: la obra dorada imperfecta, gigante y viva
const BIGS = new THREE.Group(); BIGS.visible = false; scene.add(BIGS);
const BIG_WIN = [];
{
  const g = BIGS;
  box(g, stdM('#ffffff', { map: tiled(T_STONE, 20, 20), roughness: 0.9, color: col('#8a7466') }), BX - 30, BX + 30, -0.1, 0, -40, 10);
  const gm = (k) => BLK_MATS[k];
  const r = mulberry32(91);
  let y = 0, w = 3.6;
  for (let lv = 0; lv < 11; lv++) {
    const h = 1.0 + r() * 0.5, n = lv < 6 ? 3 : 2, cw = w / n;
    for (let i = 0; i < n; i++) {
      const x = BIG.x - w / 2 + cw * (i + 0.5) + (r() - 0.5) * 0.25, z = BIG.z + (r() - 0.5) * 0.4;
      const m = new THREE.Mesh(new THREE.BoxGeometry(cw * (0.92 + r() * 0.12), h, 2.6 - lv * 0.1), gm(3 + Math.floor(r() * 7)));
      m.position.set(x, y + h / 2, z); m.rotation.y = (r() - 0.5) * 0.12; g.add(m);
      for (let k = 0; k < 2; k++) { const wl = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.3), basic(col('#ffd090'))); wl.position.set(x - cw * 0.22 + k * cw * 0.44, y + h * 0.55, z + (2.6 - lv * 0.1) / 2 + 0.01); wl.rotation.y = m.rotation.y; g.add(wl); BIG_WIN.push(wl); }
    }
    y += h; w *= 0.93;
  }
  const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), new THREE.MeshStandardMaterial({ map: T_GOLD, roughness: 0.25, metalness: 0.9, emissive: col('#ffb050'), emissiveMap: T_GOLD, emissiveIntensity: 1.2 }));
  crown.position.set(BIG.x, y + 0.7, BIG.z); g.add(crown);
  // andamios y una grúa: sigue creciendo
  for (let k = 0; k < 9; k++) { const yy = k * 1.4; box(g, metalM, BIG.x + 1.9, BIG.x + 1.95, yy, yy + 1.4, BIG.z + 1.3, BIG.z + 1.35); box(g, metalM, BIG.x + 1.9, BIG.x + 2.7, yy + 1.37, yy + 1.42, BIG.z + 1.3, BIG.z + 1.35); box(g, metalM, BIG.x + 2.65, BIG.x + 2.7, yy, yy + 1.4, BIG.z + 1.3, BIG.z + 1.35); rod(g, metalM, V3(BIG.x + 1.92, yy, BIG.z + 1.33), V3(BIG.x + 2.68, yy + 1.4, BIG.z + 1.33), 0.02, 5); }
  const cm = stdM('#c89040', { metalness: 0.6, roughness: 0.4 });
  for (let k = 0; k < 16; k++) { const yy = k * 1.1; rod(g, cm, V3(BIG.x - 3.4, yy, BIG.z - 1.6), V3(BIG.x - 3.4, yy + 1.1, BIG.z - 1.6), 0.06, 6); rod(g, cm, V3(BIG.x - 3.4, yy, BIG.z - 1.6), V3(BIG.x - 3.0, yy + 1.1, BIG.z - 1.6), 0.025, 5); }
  rod(g, cm, V3(BIG.x - 6.4, 17.6, BIG.z - 1.6), V3(BIG.x + 1.6, 17.6, BIG.z - 1.6), 0.08, 6);
  rod(g, metalM, V3(BIG.x + 0.8, 17.6, BIG.z - 1.6), V3(BIG.x + 0.8, 13.6, BIG.z - 1.6), 0.012, 4);
  box(g, stdM('#8a6a3a'), BIG.x + 0.5, BIG.x + 1.1, 13.2, 13.6, BIG.z - 1.9, BIG.z - 1.3);
  for (const [x, z, h] of [[BIG.x + 3.4, BIG.z + 2.6, 4.5], [BIG.x - 4.6, BIG.z + 1.8, 6]]) { cyl(g, metalM, x, 0, h, z, 0.04, 0.04, 8); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.6), stdM('#e8a848', { side: THREE.DoubleSide, emissive: col('#ff9a40'), emissiveIntensity: 0.35 })); f.position.set(x + 0.52, h - 0.35, z); g.add(f); }
  // patio con bloques sobrantes (bien apoyados en el suelo), farolas y gente pequeña al fondo
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(BLK.w, BLK.h, BLK.d), BLK_MATS[3 + (i % 7)]); m.position.set(BX - 2.2 + (i % 3) * 0.5, BLK.h / 2 + Math.floor(i / 3) * BLK.h, -1.6); g.add(m); }
  for (const x of [BX - 3.5, BX + 0.5, BX + 4.5]) { cyl(g, metalM, x, 0, 2.6, -0.9, 0.035, 0.035, 8); const l = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), basic(col('#ffd8a0'))); l.position.set(x, 2.65, -0.9); g.add(l); }
  for (let i = 0; i < 30; i++) grassTuft(g, BX - 8 + r() * 16, -3 + r() * 4, 0.28, '#8a7a40', 500 + i);
}
const bigSunL = new THREE.PointLight(col('#ffb060'), 3.0, 9, 1.1); bigSunL.position.set(BX - 0.2, 1.6, 1.4); BIGS.add(bigSunL);

// ------------------------------------------------------------------ cierre: camino dorado hacia el horizonte luminoso
const FIN = new THREE.Group(); FIN.visible = false; scene.add(FIN);
const FIN_LAMPS = [];
{
  const g = FIN;
  box(g, stdM('#ffffff', { map: tiled(T_STONE, 40, 20), roughness: 0.95, color: col('#7a6448') }), FX - 30, FX + 70, -0.1, 0, -60, 20);
  const road = new THREE.MeshStandardMaterial({ map: tiled(T_STONE, 60, 2), color: col('#c0a888'), roughness: 0.6, metalness: 0.1 });
  box(g, road, FX - 30, FX + 70, 0, 0.02, -0.75, 0.75);
  const seam = new THREE.MeshStandardMaterial({ color: col('#ffc060'), emissive: col('#ffaa40'), emissiveIntensity: 1.0, roughness: 0.3, metalness: 0.8 });
  const r = mulberry32(77);
  for (let x = FX - 30; x < FX + 70; x += 0.9 + r() * 0.8) { const a = (r() - 0.5) * 0.9; const m = box(g, seam, x - 0.01, x + 0.01, 0.02, 0.024, -0.72, 0.72); m.rotation.y = a * 0.5; }
  box(g, stdM('#8a6a3a', { metalness: 0.6, roughness: 0.4, emissive: col('#ff9a40'), emissiveIntensity: 0.25 }), FX - 30, FX + 70, 0, 0.05, -0.8, -0.75);
  box(g, stdM('#8a6a3a', { metalness: 0.6, roughness: 0.4, emissive: col('#ff9a40'), emissiveIntensity: 0.25 }), FX - 30, FX + 70, 0, 0.05, 0.75, 0.8);
  for (let x = FX - 20; x < FX + 60; x += 3.2) {
    cyl(g, metalM, x, 0, 2.4, -1.2, 0.035, 0.04, 8);
    rod(g, metalM, V3(x, 2.4, -1.2), V3(x + 0.25, 2.5, -1.2), 0.02, 5);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), basic(col('#ffe0b0'))); l.position.set(x + 0.28, 2.42, -1.2); g.add(l); FIN_LAMPS.push(l);
  }
  for (let i = 0; i < 220; i++) { const x = FX - 25 + r() * 90, z = r() < 0.5 ? -1.4 - r() * 9 : 1.2 + r() * 3; grassTuft(g, x, z, 0.3 + r() * 0.25, r() < 0.5 ? '#b09040' : '#8a7038', 700 + i); }
  for (let i = 0; i < 18; i++) { const s = 0.3 + r() * 0.7, x = FX - 20 + r() * 80, z = -3 - r() * 10; const b = box(g, stoneM(T_STONE, 1, 1, '#9a8070'), x, x + s, 0, s * 0.7, z, z + s); b.rotation.y = r(); }
  // la obra dorada lejos, a la espalda (de donde viene)
  for (let lv = 0; lv < 8; lv++) { const m = new THREE.Mesh(new THREE.BoxGeometry(3.4 - lv * 0.25, 1.4, 2.4), BLK_MATS[4 + (lv % 6)]); m.position.set(FX - 26 + (lv % 2) * 0.2, 0.7 + lv * 1.4, -22); g.add(m); }
}
const finKey = new THREE.PointLight(col('#ffb060'), 2.4, 7, 1.2); FIN.add(finKey);

// ------------------------------------------------------------------ luces globales
const hemi = new THREE.HemisphereLight(col('#6a80b8'), col('#0a0c14'), 0.8); scene.add(hemi);
const moonL = new THREE.DirectionalLight(col('#a8c4ff'), 1.3); moonL.position.set(-2, 5, -8); scene.add(moonL);
const keyL = new THREE.DirectionalLight(col('#b4c4e4'), 0.6); keyL.position.set(3, 5, 8); scene.add(keyL);
const sunL = new THREE.DirectionalLight(col('#ffb870'), 0); sunL.position.set(40, 6, -30); scene.add(sunL);
const heroL = new THREE.PointLight(col('#ffb060'), 0, 4, 1.4); scene.add(heroL);

// ------------------------------------------------------------------ partículas y planos
const MIST_N = 90, mistPts = softPoints(MIST_N, SOFT, 3, THREE.NormalBlending), MIS = seeds(MIST_N, 71);
const GOLD_N = 420, goldPts = softPoints(GOLD_N, DOT, 13, THREE.AdditiveBlending), GOS = seeds(GOLD_N, 47);
const DUST_N = 200, dustPts = softPoints(DUST_N, SOFT, 13, THREE.NormalBlending), DUS = seeds(DUST_N, 43);
const SPARK_N = 160, sparkPts = softPoints(SPARK_N, DOT, 12, THREE.AdditiveBlending), SPK = seeds(SPARK_N, 29);
// planos: 0 protagonista, 1 perfeccionista, 2 libre, 3-4 grupos (los que se burlan)
const PL = [actorPlane(9, 1536, 3.4), actorPlane(9, 1536, 3.4), actorPlane(8, 1024, 3.0), actorPlane(7, 2048, 6.0), actorPlane(7, 2048, 6.0)];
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
// ------------------------------------------------------------------ proyección (según la vista: pantalla completa o una mitad)
function project(v) { const p = v.clone().project(camera); return [VIEW.x0 + (p.x + 1) / 2 * VIEW.w, (1 - p.y) / 2 * H, p.z]; }
const S = (v) => project(v);
const MPU = 1.8 / RIG_H;

// ------------------------------------------------------------------ guion (tiempos de la voz en build/timeline.json)
let EV = null, SUBS = [];
const T = { END: 78.5, SPLIT: 11.75, GAP0: 38.6, FIVE: 49.45, FIN0: 58.25 };
const mix = mixP;
const pulse = (t, t0, tau) => (t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
const win = (t, a, b, f = 0.15) => smooth(prog(t, a, a + f)) * (1 - smooth(prog(t, b - f, b)));
// qué se ve: una vista a pantalla completa o dos mitades (izquierda: tú / derecha: él)
function viewsAt(t) {
  if (t < T.SPLIT) return [{ cam: 'F', set: 'class' }];
  if (t < T.GAP0) return [{ cam: 'L', set: 'lib' }, { cam: 'R', set: 'shop' }];
  if (t < T.FIVE) return [{ cam: 'L', set: 'gapL' }, { cam: 'R', set: 'gapR' }];
  if (t < T.FIN0) return [{ cam: 'L', set: 'lib5' }, { cam: 'R', set: 'big' }];
  return [{ cam: 'F', set: 'fin' }];
}

// ------------------------------------------------------------------ poses (y hacia abajo; 0 = abajo, 180 = arriba; + hacia donde mira)
const PS = {
  stand: { lean: 3, head: 2, ua_l: 10, fa_l: 14, ua_r: -6, fa_r: 16, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  tall: { lean: -2, head: -10, ua_l: 8, fa_l: 12, ua_r: -4, fa_r: 14, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  lookUp: { lean: -4, head: -30, ua_l: 6, fa_l: 10, ua_r: -4, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  lookDown: { lean: 10, head: 30, ua_l: 8, fa_l: 16, ua_r: 0, fa_r: 20, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  // aula
  pitchA: { lean: -4, head: -8, ua_l: 130, fa_l: 20, ua_r: 60, fa_r: 50, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  pitchB: { lean: 6, head: 4, ua_l: 70, fa_l: 60, ua_r: 120, fa_r: 10, th_l: -7, sh_l: 0, th_r: 7, sh_r: 0 },
  pitchC: { lean: -6, head: -14, ua_l: 150, fa_l: 10, ua_r: 150, fa_r: 14, th_l: -8, sh_l: 0, th_r: 8, sh_r: 0 },
  sitWrite: { lean: 18, head: 22, ua_l: 34, fa_l: 64, ua_r: 30, fa_r: 62, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitLaugh: { lean: -14, head: -16, ua_l: 40, fa_l: 110, ua_r: 30, fa_r: 100, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitPoint: { lean: -4, head: -6, ua_l: 34, fa_l: 100, ua_r: 85, fa_r: 4, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitSmirk: { lean: 6, head: 6, ua_l: 26, fa_l: 60, ua_r: 24, fa_r: 58, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  // biblioteca
  think: { lean: 4, head: 8, ua_l: 14, fa_l: 120, ua_r: 30, fa_r: 140, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  read: { lean: 8, head: 26, ua_l: 34, fa_l: 96, ua_r: 30, fa_r: 100, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  point: { lean: 0, head: -6, ua_l: 12, fa_l: 20, ua_r: 96, fa_r: 6, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  hover: { lean: 6, head: 2, ua_l: 14, fa_l: 30, ua_r: 80, fa_r: 22, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  crouch: { lean: 34, head: 24, ua_l: 40, fa_l: 40, ua_r: 70, fa_r: 10, th_l: 70, sh_l: -120, th_r: 20, sh_r: -100 },
  hesitate: { lean: -8, head: 16, ua_l: 20, fa_l: 30, ua_r: -10, fa_r: 40, th_l: -6, sh_l: 0, th_r: 34, sh_r: -24 },
  // taller
  carry: { lean: 6, head: -4, ua_l: 40, fa_l: 50, ua_r: 44, fa_r: 46, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  lift: { lean: -6, head: -20, ua_l: 160, fa_l: 10, ua_r: 165, fa_r: 8, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  pick: { lean: 14, head: 14, ua_l: 20, fa_l: 30, ua_r: -30, fa_r: 20, th_l: -6, sh_l: -4, th_r: 6, sh_r: -4 },
  throwW: { lean: -10, head: -6, ua_l: 40, fa_l: 30, ua_r: -40, fa_r: 30, th_l: -10, sh_l: -6, th_r: 10, sh_r: 0 },
  throwR: { lean: 12, head: -12, ua_l: -20, fa_l: 20, ua_r: 130, fa_r: 10, th_l: -14, sh_l: 0, th_r: 16, sh_r: -8 },
  recoil: { lean: -16, head: -18, ua_l: 60, fa_l: 70, ua_r: 50, fa_r: 80, th_l: -14, sh_l: -6, th_r: 8, sh_r: -4 },
  shake: { lean: 8, head: 10, ua_l: 30, fa_l: 50, ua_r: 20, fa_r: 60, th_l: -8, sh_l: 0, th_r: 8, sh_r: 0 },
  push: { lean: 14, head: 2, ua_l: 20, fa_l: 20, ua_r: 80, fa_r: 0, th_l: -16, sh_l: -4, th_r: 18, sh_r: -6 },
  cheer: { lean: -6, head: -16, ua_l: 150, fa_l: 20, ua_r: 160, fa_r: 14, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  wipe: { lean: 4, head: 4, ua_l: 10, fa_l: 14, ua_r: 60, fa_r: 130, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  // salto
  runB: { lean: 16, head: -2, ua_l: 0, fa_l: 70, ua_r: 0, fa_r: 70, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  leap: { lean: 18, head: -10, ua_l: 150, fa_l: 10, ua_r: -40, fa_r: 30, th_l: 70, sh_l: -60, th_r: -30, sh_r: -40 },
  land: { lean: 26, head: 6, ua_l: 60, fa_l: 30, ua_r: 30, fa_r: 40, th_l: 50, sh_l: -100, th_r: 20, sh_r: -60 },
  wave: { lean: -2, head: -4, ua_l: 10, fa_l: 12, ua_r: 150, fa_r: 30, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  chest: { lean: -2, head: -8, ua_l: 10, fa_l: 14, ua_r: 30, fa_r: 110, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  walkT: { lean: 5, head: -6, ua_l: 0, fa_l: 18, ua_r: 0, fa_r: 18, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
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
const seqPose = (t, keys) => { let p = keys[0][1]; for (let i = 1; i < keys.length; i++) { const [a, q, f] = keys[i]; p = mix(p, q, smooth(prog(t, a, a + (f ?? 0.3)))); } return p; };

// ------------------------------------------------------------------ taller: plan de intentos (cada bloque aterriza en su tiempo)
let ATT = null, PLAN = null;
const TOSS_FLY = 0.32;
function buildPlan() {
  const f = EV.fails;
  ATT = [
    { lands: [15.35, 18.9, 21.55, f[0] - 0.55], fail: f[0] },
    { lands: [23.15, 23.55, 23.95, f[1] - 0.4], fail: f[1] },
    { lands: [25.3, 25.7, 26.1, 26.5, f[2] - 0.45], fail: f[2] },
    { lands: [27.95, 28.4, 29.3] }, { lands: [29.95, 30.45] }, { lands: [31.5, 32.1] },
    { lands: [EV.weld, EV.weld + 0.42] }, { lands: [EV.weld + 0.8, EV.weld + 1.15] }, { lands: [EV.weld + 1.5] }, { lands: [EV.adivina - 0.02], crown: true },
  ];
  PLAN = []; let good = 0; const r = mulberry32(5);
  ATT.forEach((A, a) => {
    A.t0 = A.lands[0] - 0.6; A.idx = a;
    A.lands.forEach((L, i) => {
      const b = { att: a, i, land: L, fail: A.fail, mat: Math.min(9, a), crown: A.crown && i === A.lands.length - 1 };
      if (A.fail) {
        const tilt = (i + 1) / A.lands.length;
        b.slot = { x: SITE.x + 0.02 * i + 0.05 * tilt * i, y: SITE.top + BLK.h * (i + 0.5), z: SITE.z + (r() - 0.5) * 0.04, ry: (r() - 0.5) * 0.3 };
      } else {
        b.slot = { x: SITE.x + (r() - 0.5) * 0.06 * (a < 6 ? 1 : 0.5), y: SITE.top + BLK.h * (good + 0.5), z: SITE.z + (r() - 0.5) * 0.04, ry: (r() - 0.5) * (a < 6 ? 0.16 : 0.08) };
        good++;
      }
      PLAN.push(b);
    });
    if (A.fail) {
      // escombros: reposan en el suelo, a la derecha del palé, sin tocarse entre sí (distancia >= 0.62 entre centros)
      const pts = [];
      for (const b of PLAN.filter((q) => q.att === a)) {
        let p = null;
        for (let k = 0; k < 200 && !p; k++) {
          const c = { x: SITE.x + 0.85 + r() * 1.6, z: SITE.z - 0.55 + r() * 1.35 };
          if (pts.every((q) => Math.hypot(q.x - c.x, q.z - c.z) >= 0.62)) p = c;
        }
        if (!p) throw new Error('escombros sin sitio'); pts.push(p); b.rest = { x: p.x, y: BLK.h / 2, z: p.z, ry: r() * 3, flip: r() < 0.5 ? Math.PI : 0 };
      }
    }
  });
  // el 4º bloque del intento #4 aterriza torcido y él lo corrige con la mano (en "corregir")
  const fix = PLAN.find((b) => b.att === 3 && b.i === 1); fix.fix = { dx: 0.16, ry: 0.45, t: EV.corregir };
}
const attemptAt = (t) => { let a = -1; if (!ATT) return a; ATT.forEach((A, i) => { if (t >= A.lands[0] - 0.05) a = i; }); return a; };
function tossAt(t) {
  // la lanzada en curso: [cogida en la caja, suelta, aterrizaje]
  let prev = 12.6;
  for (const b of PLAN) {
    if (b.land === 15.35) { prev = b.land; continue; }
    const pick = Math.max(prev - TOSS_FLY + 0.05, b.land - 0.62), rel = b.land - TOSS_FLY;
    if (t >= pick - 0.15 && t < b.land + 0.12) return { b, pick, rel };
    prev = b.land;
  }
  return null;
}

// ------------------------------------------------------------------ protagonista (él)
const HERO_X0 = WX - 1.15;
function heroAt(t, set) {
  const r = { fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'focus' };
  let p, x, y = null, z = 0;
  if (set === 'class') {
    // delante de la pizarra contando su idea, emocionado, aunque se rían
    x = PRES.x; z = PRES.z; r.fs = -1;
    const c = (t * 0.55) % 3, ph = t * 1.4;
    p = breathe(PS.pitchA, t, 1.2);
    p = mix(p, PS.pitchB, smooth(prog(c, 0.8, 1.2)) * (1 - smooth(prog(c, 1.9, 2.3))));
    p = mix(p, PS.pitchC, win(c, 2.3, 3.0, 0.2));
    p.head += 4 * Math.sin(ph * 2.3); p.lean += 2 * Math.sin(ph * 1.7);
    if (t > EV.reian - 0.3) p = mix(p, breathe(PS.pitchC, t, 1.4), 0.35 * win(t, EV.reian - 0.3, EV.idea + 0.8, 0.3));
    r.sketch = true; r.mood = 'excited'; r.pull = 0.12;
  } else if (set === 'shop') {
    const W0 = 13.0, W1 = 14.5, DROP = 15.0;
    if (t < W0) {
      // agarra la primera pieza de la caja y la levanta sin dudar
      x = HERO_X0; p = breathe(PS.stand, t, 0.8);
      const reach = win(t, 11.9, 12.75, 0.25);
      p = mix(p, PS.pick, reach);
      if (reach > 0.01) r.ikW.push({ side: 'r', amt: reach, w: V3(CRATE.x - 0.02, CRATE.top + 0.06, 0.02) }, { side: 'l', amt: reach, w: V3(CRATE.x - 0.08, CRATE.top + 0.04, -0.02) });
      p = mix(p, PS.lift, win(t, 12.6, W0 + 0.1, 0.25));
      r.carry = t >= 12.45 ? (t < 12.6 ? 'hand' : 'lift') : null;
      r.mood = t < 12.6 ? 'focus' : 'excited';
    } else if (t < DROP + 0.4) {
      // da el paso: camina de perfil hasta el palé con el bloque y lo suelta encima
      const u = smooth(prog(t, W0 - 0.1, W1 + 0.1));
      x = lerp(HERO_X0, HERO_SHOP, u);
      p = t < W1 ? walk(PS.carry, stepPhase(t, EV.steps.shop[0], EV.steps.shop[1]), 20 * win(t, W0 - 0.1, W1 + 0.1, 0.2), 1.3, 0.1) : breathe(PS.carry, t, 0.8);
      r.ikW.push({ side: 'r', amt: 1, w: V3(x + 0.34, 1.05, 0.05) }, { side: 'l', amt: 1, w: V3(x + 0.3, 1.0, -0.05) });
      const drop = smooth(prog(t, W1 + 0.1, DROP - 0.05));
      if (drop > 0) { r.ikW[0].w = V3(lerp(x + 0.34, SITE.x - 0.1, drop), lerp(1.05, 0.95, drop), 0.05); r.ikW[1].w = V3(lerp(x + 0.3, SITE.x - 0.16, drop), lerp(1.0, 0.9, drop), -0.05); p = mix(p, PS.push, 0.6 * drop); }
      if (t > DROP) { const a2 = 1 - smooth(prog(t, DROP, DROP + 0.35)); r.ikW.forEach((q) => { q.amt = a2; }); }
      r.carry = t < DROP ? 'hand' : null; r.mood = 'excited';
    } else {
      x = HERO_SHOP; p = breathe(PS.stand, t, 1);
      p = mix(p, PS.cheer, win(t, 15.4, 16.6, 0.25));
      p = mix(p, breathe(PS.tall, t, 0.8), win(t, 16.6, 18.4, 0.3));
      const ts = tossAt(t);
      if (ts) {
        // lanzada: coge un bloque de la caja (atrás, a su izquierda) y lo lanza a la torre
        const { pick, rel } = ts;
        const uw = smooth(prog(t, pick - 0.15, pick + 0.05)), ur = smooth(prog(t, pick + 0.05, rel)), back = smooth(prog(t, rel + 0.05, rel + 0.3));
        p = mix(p, PS.throwW, uw * (1 - ur)); p = mix(p, PS.throwR, ur * (1 - back)); p = mix(p, breathe(PS.stand, t, 1), back);
        const crateP = V3(CRATE.x + CRATE.hx - 0.06, CRATE.top + 0.05, 0.0), relP = V3(x + 0.32, 1.62, 0.04);
        const hand = crateP.clone().lerp(relP, easeIn(ur));
        r.ikW.push({ side: 'r', amt: uw * (1 - back), w: hand });
        r.carry = t >= pick && t < rel ? 'hand' : null; r.toss = ts;
      }
      // cada derrumbe: retrocede, la grieta se abre; se sacude el polvo y sigue
      for (const A of ATT) if (A.fail) {
        p = mix(p, PS.recoil, win(t, A.fail, A.fail + 0.55, 0.1));
        p = mix(p, breathe(PS.shake, t, 1), win(t, A.fail + 0.45, A.fail + 0.9, 0.12));
        x -= 0.12 * win(t, A.fail, A.fail + 0.7, 0.15);
      }
      const fix = PLAN.find((b) => b.fix);
      const fu = win(t, fix.fix.t - 0.35, fix.fix.t + 0.35, 0.15);
      if (fu > 0.01) { p = mix(p, PS.push, fu); r.ikW.push({ side: 'r', amt: fu, w: V3(SITE.x - BLK.w / 2 + 0.02 + fix.fix.dx * (1 - smooth(prog(t, fix.fix.t - 0.1, fix.fix.t + 0.1))), SITE.top + BLK.h * 1.5, 0.05) }); }
      p = mix(p, PS.wipe, win(t, 30.6, 31.3, 0.2));
      p = mix(p, breathe(PS.cheer, t, 1), win(t, EV.adivina + 0.15, EV.aprendio + 1.0, 0.25));
      p = mix(p, breathe(PS.tall, t, 0.8), smooth(prog(t, EV.aprendio + 0.9, EV.aprendio + 1.4)));
      const a = attemptAt(t), last = ATT.filter((A) => A.fail && t >= A.fail);
      r.mood = last.length && t < last[last.length - 1].fail + 0.6 ? 'hurt' : t > EV.adivina ? 'proud' : 'excited';
    }
    // kintsugi: grietas oscuras en cada derrumbe; desde el intento #4 se vuelven oro
    const fails = ATT.filter((A) => A.fail && t >= A.fail).length;
    r.dark = Math.min(1, fails * 0.38);
    r.cracks = t < ATT[3].lands[0] ? 0 : lerp(0.35, 1.5, smooth(prog(t, ATT[3].lands[0], EV.aprendio)));
    r.cracks += 0.5 * pulse(t, EV.aprendio, 0.6);
  } else if (set === 'gapR') {
    // ve el hueco, corre de perfil y salta sin frenarse; aterriza firme sobre el oro
    const XS = GXR - 4.05, RUN0 = EV.take - 1.95;
    const tk = EV.take, ld = EV.land;
    if (t < RUN0) { x = XS; p = breathe(PS.tall, t, 0.9); p = mix(p, PS.lookDown, 0.6 * win(t, T.GAP0 + 0.2, RUN0 - 0.1, 0.3)); r.mood = 'focus'; }
    else if (t < tk) {
      x = XS + walkDist(t, RUN0, 2.3, 0.5);
      p = walk(PS.runB, stepPhase(t, EV.steps.run[0], EV.steps.run[1]), 38 * smooth(prog(t, RUN0, RUN0 + 0.3)), 1.5, 0.6);
      r.mood = 'fierce';
    } else if (t < ld) {
      const u = prog(t, tk, ld);
      x = lerp(GXR - 0.15, GXR + GAP_W + 0.45, u); y = lerp(0.9, 0.62, u) + 0.85 * Math.sin(Math.PI * u);
      p = mix(PS.leap, PS.land, smooth(prog(u, 0.6, 1)));
      r.mood = 'fierce';
    } else {
      x = GXR + GAP_W + 0.45;
      p = mix(PS.land, breathe(PS.tall, t, 0.9), smooth(prog(t, ld + 0.25, ld + 0.8)));
      p = mix(p, breathe(PS.chest, t, 0.8), win(t, EV.terco - 0.2, EV.terco + 1.4, 0.3));
      const back = win(t, EV.tu_y - 0.4, EV.paso + 0.3, 0.3);
      r.fs = back > 0.5 ? -1 : 1;
      p = mix(p, breathe(PS.wave, t, 1.2), back);
      if (back > 0.5) p.ua_r += 18 * Math.sin(t * 9);
      r.mood = back > 0.5 ? 'proud' : t < ld + 0.4 ? 'fierce' : 'proud';
    }
    r.cracks = 1.4 + 0.5 * pulse(t, ld, 0.5);
  } else if (set === 'big') {
    // +5 años: erguido frente a su obra dorada, imperfecta pero real
    x = BX - 0.3; z = 0.6;
    p = breathe(PS.lookUp, t, 0.9);
    p = mix(p, breathe(PS.chest, t, 0.8), win(t, EV.reales - 0.2, EV.reales + 1.8, 0.4));
    p = mix(p, breathe(PS.tall, t, 0.8), smooth(prog(t, EV.reales + 1.6, EV.reales + 2.2)));
    r.cracks = 1.5 + 0.4 * pulse(t, EV.reales, 0.8); r.mood = 'proud';
  } else if (set === 'fin') {
    // cierre: camina decidido de perfil hacia el horizonte luminoso
    const s = EV.steps.fin, W0 = s[0] - 0.4;
    x = FX + walkDist(t, W0, 1.12, 0.6);
    p = walk(PS.walkT, stepPhase(t, s[0], s[1]), 22 * smooth(prog(t, W0, W0 + 0.5)), 1.3, 0.8);
    r.cracks = 1.35 + 0.25 * Math.sin(t * 2.2) + 0.6 * (pulse(t, EV.hit1, 0.5) + pulse(t, EV.hit2, 0.5) + pulse(t, EV.hit3, 0.5));
    r.mood = 'proud'; r.pull = 0.04;
  } else { x = 0; p = PS.stand; r.alpha = 0; }
  r.pose = p;
  if (y === null) y = supportDepth(p) + 0.022;
  r.hip = V3(x, y, z);
  return r;
}

// ------------------------------------------------------------------ el perfeccionista (tú)
let BOOK_T = null;
function perfAt(t, set) {
  const r = { fs: 1, ik: [], ikW: [], legW: [], pull: 0.05, cracks: 0, dark: 0, alpha: 1, shadow: 1, mood: 'calm' };
  let p, x, y = null, z = 0;
  if (set === 'class') {
    // sentado, impecable, escribiendo sin levantar la vista
    x = PERF_SX + 0.02; y = SEAT_Y + 0.06; z = PERF_Z; r.pull = 0.35;
    p = breathe(PS.sitWrite, t, 0.5);
    const glasses = win(t, EV.primero - 0.1, EV.primero + 0.9, 0.2);
    const jit = 0.012 * Math.sin(t * 13), jz = 0.02 * Math.sin(t * 2.1);
    r.ikW.push({ side: 'r', amt: 1 - glasses, w: V3(x + 0.62 + jit, DESK_TOP + 0.03, z + 0.04 + jz) }, { side: 'l', amt: 1, w: V3(x + 0.5, DESK_TOP + 0.02, z - 0.12) });
    if (glasses > 0.01) r.ikW.push({ side: 'r', amt: glasses, w: V3(x + 0.12, y + 0.82, z) });
    r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.33, 0, z) }, { side: 'l', amt: 1, w: V3(x + 0.27, 0, z) });
    r.pen = true; r.mood = 'calm';
  } else if (set === 'lib' || set === 'lib5') {
    x = PERF_LIB.x; z = PERF_LIB.z; r.fs = 1;
    if (set === 'lib5') {
      // +5 años: exactamente igual, frente a los mismos libros; pasa una página despacio
      p = breathe(PS.read, t, 0.6); r.book = 'open'; r.bookFlip = win(t, EV.seguiras + 0.2, EV.seguiras + 1.4, 0.3);
      p = mix(p, breathe(PS.hover, t, 0.5), 0.5 * win(t, 55.9, 57.9, 0.4));
      r.mood = 'calm'; r.dusty = true;
    } else if (t < 25.0) {
      // analiza planos holográficos sin moverse; en "plan A / plan B / momento perfecto" los señala
      p = breathe(PS.think, t, 0.7);
      p.head += 6 * Math.sin(t * 0.9);
      const pt = Math.max(win(t, EV.planA - 0.1, EV.planA + 0.9, 0.2), win(t, EV.planB - 0.1, EV.planB + 0.9, 0.2), win(t, EV.perfecto - 0.1, EV.perfecto + 1.0, 0.2));
      p = mix(p, breathe(PS.point, t, 0.5), pt);
      r.mood = t < EV.perfeccionistas ? 'calm' : 'smug';
    } else {
      // lee y apila los 10 libros, perfectamente alineados
      p = breathe(PS.read, t, 0.6); r.book = 'open';
      let k = BOOK_T.findIndex((bt) => t < bt + 0.25);
      if (k >= 0) {
        const bt = BOOK_T[k], u = win(t, bt - 0.32, bt + 0.22, 0.14);
        if (u > 0.01) {
          const top = BOOKS[Math.max(0, k - 1)].top * (k > 0 ? 1 : 0) + (k > 0 ? 0 : LIB_DESK.top);
          r.ikW.push({ side: 'r', amt: u, w: V3(STACK.x - 0.05, top + 0.06, STACK.z + 0.08) }, { side: 'l', amt: u, w: V3(STACK.x - 0.12, top + 0.05, STACK.z - 0.05) });
          if (t > bt) r.book = null; else r.book = 'closed';
          p = mix(p, PS.stand, u * 0.5);
        }
      }
      if (t > BOOK_T[9] + 0.25) r.book = null;
      r.flip = win(t, EV.pages, EV.pages + 1.6, 0.2);
      const hv = smooth(prog(t, EV.adivina - 0.1, EV.adivina + 0.6));
      if (t > BOOK_T[9] + 0.25) { p = mix(breathe(PS.stand, t, 0.6), breathe(PS.hover, t, 0.5), hv); }
      r.mood = t > EV.adivina ? 'unsure' : 'calm';
    }
  } else if (set === 'gapL') {
    // mide el vacío con su regla azul, en cuclillas en el borde; amaga el primer paso y se echa atrás
    x = GXL - 0.34; z = 0;
    p = breathe(PS.lookDown, t, 0.7);
    const cr = win(t, 40.1, EV.tu_y - 0.2, 0.45);
    p = mix(p, PS.crouch, cr);
    if (cr > 0.4) y = lerp(supportDepth(PS.lookDown) + 0.022, supportDepth(PS.crouch) + 0.022, smooth(prog(cr, 0.4, 1)));
    r.ruler = smooth(prog(t, 39.3, 40.0)) * (1 - smooth(prog(t, EV.tu_y + 0.2, EV.tu_y + 0.7)));
    const hes = win(t, EV.inteligente - 0.1, EV.paso + 0.5, 0.35);
    p = mix(p, breathe(PS.hesitate, t, 0.5), hes);
    x -= 0.1 * smooth(prog(t, EV.paso, EV.paso + 0.5));
    r.legW.push({ side: 'l', amt: 1, w: V3(x - 0.04, 0, z) });
    if (hes < 0.05) r.legW.push({ side: 'r', amt: 1, w: V3(x + 0.04, 0, z) });
    else r.legW.push({ side: 'r', amt: 1, w: V3(lerp(x + 0.04, GXL + 0.12, hes * (1 - smooth(prog(t, EV.paso - 0.2, EV.paso + 0.3)))), 0.12 * hes, z) });
    r.mood = t < EV.tu_y ? 'calm' : 'unsure';
  } else { x = 0; p = PS.stand; r.alpha = 0; }
  r.pose = p;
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
  excited: { open: 0.8, wide: true, glint: 0.4 }, fierce: { teeth: true, brow: 1.2 }, focus: { smile: 0.05, brow: 0.6 }, proud: { smile: 0.7, glint: 0.6 },
};
// accesorios 2D en las manos
function sketch2D(J, ppm) {
  const hx = J.ha_l[0], hy = J.ha_l[1], w = 0.3 * ppm, h = 0.22 * ppm;
  ctx.save(); ctx.translate(hx, hy - h * 0.45); ctx.rotate(0.12 * J.f);
  ctx.fillStyle = '#f2ead8'; ctx.strokeStyle = '#120904'; ctx.lineWidth = Math.max(2, ppm * 0.008);
  ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = '#c87a20'; ctx.lineWidth = Math.max(2, ppm * 0.007); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-w * 0.2, -h * 0.08, h * 0.2, Math.PI * 0.8, Math.PI * 2.2); ctx.lineTo(-w * 0.12, h * 0.22); ctx.lineTo(-w * 0.28, h * 0.22); ctx.closePath(); ctx.stroke();
  ctx.strokeRect(w * 0.06, -h * 0.15, w * 0.14, h * 0.45); ctx.strokeRect(w * 0.2, -h * 0.02, w * 0.12, h * 0.32);
  ctx.beginPath(); ctx.moveTo(-w * 0.02, 0); ctx.lineTo(w * 0.04, 0); ctx.stroke();
  ctx.restore();
}
function pen2D(J, ppm) { const h = J.ha_r; ctx.save(); ctx.strokeStyle = '#d8b040'; ctx.lineWidth = Math.max(2, ppm * 0.012); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(h[0] - J.f * ppm * 0.02, h[1] - ppm * 0.07); ctx.lineTo(h[0] + J.f * ppm * 0.01, h[1] + ppm * 0.02); ctx.stroke(); ctx.restore(); }
function book2D(J, ppm, mode, flip, dusty) {
  const hx = (J.ha_l[0] + J.ha_r[0]) / 2, hy = (J.ha_l[1] + J.ha_r[1]) / 2, w = 0.28 * ppm, h = 0.2 * ppm;
  ctx.save(); ctx.translate(hx + J.f * w * 0.05, hy - h * 0.25); ctx.rotate(-0.15 * J.f);
  const cov = dusty ? '#4a5470' : '#2a3a6a';
  if (mode === 'closed') { ctx.fillStyle = cov; ctx.fillRect(-w * 0.3, -h / 2, w * 0.6, h); ctx.strokeStyle = '#0a1020'; ctx.lineWidth = 3; ctx.strokeRect(-w * 0.3, -h / 2, w * 0.6, h); ctx.restore(); return; }
  ctx.fillStyle = cov; ctx.fillRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8);
  ctx.fillStyle = dusty ? '#c8c4b8' : '#f2ecdc'; ctx.fillRect(-w / 2, -h / 2, w / 2 - 2, h); ctx.fillRect(2, -h / 2, w / 2 - 2, h);
  ctx.strokeStyle = 'rgba(40,50,80,0.5)'; ctx.lineWidth = 2; for (let i = 1; i < 7; i++) { const y = -h / 2 + i * h / 7.5; ctx.beginPath(); ctx.moveTo(-w * 0.44, y); ctx.lineTo(-w * 0.08, y); ctx.moveTo(w * 0.08, y); ctx.lineTo(w * 0.44, y); ctx.stroke(); }
  if (flip > 0.01) {
    // páginas pasando rápido
    for (let k = 0; k < 3; k++) { const u = ((flip * 5 + k / 3) % 1), sx = Math.cos(Math.PI * u); ctx.fillStyle = `rgba(250,246,236,${0.9 * flip})`; ctx.beginPath(); ctx.moveTo(0, -h / 2); ctx.lineTo(sx * w * 0.48, -h / 2 - Math.sin(Math.PI * u) * h * 0.18); ctx.lineTo(sx * w * 0.48, h / 2 - Math.sin(Math.PI * u) * h * 0.18); ctx.lineTo(0, h / 2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(40,50,80,0.4)'; ctx.stroke(); }
  }
  ctx.restore();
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
    post: (Jp, k, ff) => {
      Jp.f = ff; style.face(Jp, k, ff);
      if (act.sketch) sketch2D(Jp, ppm);
      if (act.pen) pen2D(Jp, ppm);
      if (act.book) book2D(Jp, ppm, act.book, Math.max(act.flip || 0, act.bookFlip || 0), act.dusty);
    },
    rim: style.rim, glow: style.glow, color: style.color, back: style.back, ink: style.ink,
  });
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  J.world = (q) => plWorld(pl, q, act.hip.z);
  J.ppm = ppm;
  return J;
}
// personaje secundario en su propio plano (los que se burlan)
function drawFig(pl, f, fr) {
  const c0 = f.hip.clone().add(V3(0, 0.2, 0)), dir = camera.position.clone().sub(c0).normalize();
  placePlane(pl, c0.add(dir.multiplyScalar(f.pull ?? 0.35))); pl.m.visible = true;
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  const hip = toPl(pl, f.hip), p2 = toPl(pl, f.hip.clone().add(V3(0, 1, 0))), kk = Math.abs(p2[1] - hip[1]) * MPU;
  drawStick(hip, kk, f.pose, { seed: f.seed + fr * 3, facing: f.fs, anchorHip: true, alpha: f.alpha, color: f.st.color, back: f.st.back, ink: f.st.ink, glow: f.st.glow, rim: f.st.rim,
    ik: toIk(pl, f.ikW), legIk: toIk(pl, f.legW), post: face({ ink: f.st.ink, ...(f.face || {}) }), pre: (Jp) => contactShadow(Jp, (f.shadow ?? 0.4) * f.alpha) });
  pl.tex.needsUpdate = true; ctx = out.getContext('2d');
}
const coldRim = (a = 1) => ({ col: 'rgba(185,220,255,0.95)', dx: -1.6, dy: -1.6, wid: 1.9, blur: 5, a });
const goldRim = (a) => ({ col: 'rgba(255,208,130,0.95)', dx: 1.6, dy: -1.4, wid: 2.1, blur: 7, a });
const ST_GRAY = { color: '#8a94a8', back: '#687286', ink: '#0c1018', glow: 'rgba(150,170,210,0.25)', rim: coldRim(0.7) };
const ST_PERF = { color: '#c4d2ec', back: '#94a6c8', ink: '#0a1224', glow: 'rgba(150,190,255,0.35)', rim: coldRim(1), seed: 21 };

// ------------------------------------------------------------------ los tres que se burlan (sentados, giran hacia él y se ríen)
function mockers(t, fr) {
  const hx = PRES.x;
  MOCK.forEach((m, i) => {
    const hip = V3(m.sx + 0.02, SEAT_Y + 0.06, m.z);
    let p = breathe(PS.sitSmirk, t, 0.6, i);
    const L = EV.laugh + 0.15 * i;
    const laugh = smooth(prog(t, L, L + 0.3));
    const bob = Math.abs(Math.sin((t - L) * (7 + i)));
    const lp = { ...PS.sitLaugh, lean: PS.sitLaugh.lean + 10 * bob, head: PS.sitLaugh.head + 8 * bob };
    p = mix(p, i === 0 ? PS.sitPoint : lp, laugh);
    if (i === 0) { p.lean += 6 * bob * laugh; p.head -= 4 * bob * laugh; }
    const whisper = win(t, 3.0 + i * 0.6, 5.6 + i * 0.4, 0.4) * (1 - laugh);
    p.lean += 10 * whisper; p.head += 10 * whisper;
    const ikW = [];
    if (i === 0 && laugh > 0.01) ikW.push({ side: 'r', amt: laugh, w: V3(hx - 0.45, 1.5, (m.z + PRES.z) / 2) });
    if (i !== 0 && laugh > 0.01) ikW.push({ side: 'l', amt: laugh, w: V3(hip.x + 0.1, hip.y + 0.3, m.z) }, { side: 'r', amt: laugh * 0.8, w: V3(hip.x + 0.14, hip.y + 0.36, m.z) });
    if (laugh < 0.99) ikW.push({ side: 'l', amt: 1 - laugh, w: V3(m.sx + 0.55, DESK_TOP + 0.02, m.z - 0.1) });
    const f = { hip, pose: p, fs: 1, alpha: 0.9, st: ST_GRAY, seed: 41 + i * 7, shadow: 0, pull: 0.32,
      face: laugh > 0.3 ? { laugh: true, open: 0.6 + 0.4 * bob } : { smile: 0.45, brow: -0.2 },
      ikW, legW: [{ side: 'r', amt: 1, w: V3(hip.x + 0.33, 0, m.z) }, { side: 'l', amt: 1, w: V3(hip.x + 0.27, 0, m.z) }] };
    drawFig(PL[2 + i], f, fr);
  });
}

// ------------------------------------------------------------------ bloques del taller
const RELP = () => V3(HERO_SHOP + 0.32, 1.62, 0.04);
function blockPose(b, t, J) {
  const A = ATT[b.att], s = b.slot;
  // aparece en la mano: el primero desde la caja (12.45 s), el resto en cada cogida
  if (b.land === 15.35) {
    if (t < 12.45) return null;
    if (t < 15.0) { const h = J ? J.world([(J.ha_l[0] + J.ha_r[0]) / 2, (J.ha_l[1] + J.ha_r[1]) / 2]) : RELP(); return { x: h.x + 0.04, y: h.y + (t < 13.0 ? 0.08 : 0.02), z: 0.0, ry: 0.1, rz: 0 }; }
    if (t < b.land) { const u = prog(t, 15.0, b.land); return { x: lerp(SITE.x - 0.1, s.x, u), y: lerp(0.86, s.y, u * u), z: s.z, ry: s.ry * u, rz: 0.2 * (1 - u) }; }
  } else {
    const ts = PLAN.indexOf(b), prevL = ts > 0 ? PLAN[ts - 1].land : 12.6;
    const pick = Math.max(prevL - TOSS_FLY + 0.05, b.land - 0.62), rel = b.land - TOSS_FLY;
    if (t < pick) return null;
    if (t < rel) { const h = J ? J.world(J.ha_r) : RELP(); return { x: h.x + 0.06, y: h.y + 0.04, z: 0.04, ry: 0.2, rz: 0.3 }; }
    if (t < b.land) {
      const u = prog(t, rel, b.land), a = RELP(), apex = Math.max(a.y, s.y) + 0.45;
      const yy = (1 - u) * (1 - u) * a.y + 2 * u * (1 - u) * apex + u * u * s.y;
      return { x: lerp(a.x, s.x + (b.fix ? b.fix.dx : 0), u), y: yy, z: lerp(a.z, s.z, u), ry: lerp(0.2, s.ry + (b.fix ? b.fix.ry : 0), u), rz: 3.0 * (1 - u) };
    }
  }
  // sobre la torre
  let x = s.x, ry = s.ry;
  if (b.fix) { const u = smooth(prog(t, b.fix.t - 0.1, b.fix.t + 0.12)); x += b.fix.dx * (1 - u); ry += b.fix.ry * (1 - u); }
  if (!A.fail || t < A.fail) {
    const wob = A.fail ? 0.012 * (b.i + 1) * Math.sin(t * 14) * smooth(prog(t, A.fail - 0.5, A.fail)) : 0;
    return { x: x + wob * (b.y || 1), y: s.y, z: s.z, ry, rz: -wob };
  }
  // derrumbe: la torre se inclina sobre el canto derecho del palé y cada bloque cae a su sitio en el suelo
  const tilt = 0.4 * easeIn(prog(t, A.fail, A.fail + 0.18));
  const pv = { x: SITE.x + 0.45, y: SITE.top };
  const dx = s.x - pv.x, dy = s.y - pv.y, ca = Math.cos(-tilt), sa = Math.sin(-tilt);
  const tx = pv.x + dx * ca - dy * sa, ty = pv.y + dx * sa + dy * ca;
  const t1 = A.fail + 0.18, tf = 0.32 + 0.06 * b.i;
  if (t < t1) return { x: tx, y: ty, z: s.z, ry: s.ry, rz: -tilt };
  const u = prog(t, t1, t1 + tf), R = b.rest;
  const apex = Math.max(ty, R.y) + 0.15;
  const yy = (1 - u) * (1 - u) * ty + 2 * u * (1 - u) * apex + u * u * R.y;
  return { x: lerp(tx, R.x, u), y: Math.max(R.y, yy), z: lerp(s.z, R.z, u), ry: lerp(s.ry, R.ry, u), rz: lerp(-tilt, -tilt - 1.2, u) * (1 - u) + 0, rx: lerp(0, R.flip, smooth(u)), fade: 1 - smooth(prog(t, t1 + tf + 0.25, t1 + tf + 0.55)) };
}
function updateBlocks(t, J, on) {
  PLAN.forEach((b, i) => {
    const m = BLOCKS[i];
    const q = on ? blockPose(b, t, J) : null;
    if (!q || (q.fade !== undefined && q.fade <= 0.01)) { m.visible = false; return; }
    m.visible = true; m.position.set(q.x, q.y, q.z); m.rotation.set(q.rx || 0, q.ry || 0, q.rz || 0);
    const M = m.material; M.opacity = q.fade ?? 1; M.transparent = (q.fade ?? 1) < 0.999; M.depthWrite = !M.transparent;
    const ag = t - b.land;
    M.emissiveIntensity = b.base + (b.att >= 3 ? 1.2 * pulse(ag + 1e-3, 0, 0.25) * (ag >= 0 ? 1 : 0) : 0) + (b.crown ? 0.6 + 0.8 * pulse(t, EV.aprendio, 0.6) : 0);
  });
}

// ------------------------------------------------------------------ biblioteca: libros, hologramas, cursor, telarañas
const HOLO_POS = [V3(LX + 0.42, 1.95, -0.7), V3(LX + 0.78, 2.55, -1.0), V3(LX + 0.3, 1.55, -0.35), V3(LX + 0.62, 2.05, -0.55), V3(LX + 0.55, 2.6, -0.75)];
const HOLO_KIND = [0, 4, 1, 2, 3];
function updateLib(t, set) {
  const five = set === 'lib5';
  BOOKS.forEach((B, k) => {
    const bt = BOOK_T[k], on = five || t >= bt;
    B.m.visible = B.band.visible = on;
    if (!on) return;
    const dy = five ? 0 : 0.06 * (1 - smooth(prog(t, bt, bt + 0.12)));
    B.m.position.y = B.y + dy; B.band.position.y = B.y + dy;
    B.m.material.forEach((mm, i) => mm.color.copy(B.base[i]).lerp(col('#9a9aa0'), five ? 0.45 : 0));
  });
  HOLO.forEach((m, i) => {
    const kind = HOLO_KIND[i];
    let a = 0;
    if (!five) {
      if (kind === 0 || kind === 4) a = smooth(prog(t, T.SPLIT + 0.2 + i * 0.4, T.SPLIT + 0.8 + i * 0.4)) * (1 - smooth(prog(t, 24.6, 25.4)));
      else { const t0 = kind === 1 ? EV.planA : kind === 2 ? EV.planB : EV.perfecto; a = smooth(prog(t, t0 - 0.15, t0 + 0.2)) * (1 - smooth(prog(t, 28.8, 29.8))); }
    }
    m.visible = a > 0.01; if (!m.visible) return;
    m.material.opacity = 0.9 * a * (0.85 + 0.15 * Math.sin(t * 7 + i));
    m.position.copy(HOLO_POS[i]).add(V3(0, 0.03 * Math.sin(t * 1.1 + i), 0));
    m.lookAt(camera.position.x, m.position.y, camera.position.z);
    m.scale.setScalar(0.7 + 0.3 * a);
  });
  const cur = five || t >= 21.0;
  CURSOR.visible = SPIN.visible = cur;
  SPIN.rotation.z = -t * 5; SPIN.lookAt(camera.position); SPIN.rotateZ(-t * 5);
  CURSOR.lookAt(camera.position);
  BTN_CAP.material.emissiveIntensity = five ? 0.35 : 1.0 + 0.35 * Math.sin(t * 3);
  BTN_PLATE.material.emissiveIntensity = five ? 0.35 : 0.9;
  WEBS.forEach((m) => { m.material.opacity = five ? 0.8 : 0; m.visible = five; });
}
// ------------------------------------------------------------------ cielo (cada vista dibuja el suyo antes de renderizar)
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
const SKYS = {
  gapL: { st: [[0, '#04060e'], [0.35, '#0c1428'], [0.5, '#1a2a4a'], [0.56, '#26365a'], [1, '#0a0e18']], sun: V3(-0.45, 0.32, -1), sunC: '#d8e4ff', sunS: 26, mount: ['#141c30', '#1c2640', '#26304e'] },
  gapR: { st: [[0, '#1c2448'], [0.32, '#4a3a64'], [0.45, '#c27a6a'], [0.5, '#ffc890'], [0.56, '#a8705a'], [1, '#2a1e22']], sun: V3(0.55, 0.06, -1), sunC: '#ffd0a0', sunS: 150, mount: ['#3a2a44', '#5a3a50', '#7a4a52'] },
  big: { st: [[0, '#2a2a54'], [0.3, '#6a4a70'], [0.44, '#e08a6a'], [0.5, '#ffd090'], [0.56, '#b07a5a'], [1, '#2a1e22']], sun: V3(0.6, 0.12, -1), sunC: '#ffd8a8', sunS: 170, mount: ['#4a3448', '#6a4450', '#8a5a5a'] },
  fin: { st: [[0, '#3a2c50'], [0.3, '#a86a5a'], [0.44, '#ffb070'], [0.5, '#ffe6b0'], [0.55, '#e0a060'], [1, '#3a2418']], sun: V3(0.5, 0.05, -1), sunC: '#ffe8c0', sunS: 190, mount: ['#6a4048', '#8a5a50', '#b07a5a'] },
};
function drawSky(t, set) {
  const g = SKY.g, gr = g.createLinearGradient(0, 0, 0, 512), S0 = SKYS[set];
  const st = S0 ? S0.st : [[0, '#05070c'], [1, '#0a0e16']];
  for (const [o, c] of st) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  const out = !!S0;
  SUN.visible = out;
  if (out) { SUN.position.copy(camera.position).add(S0.sun.clone().normalize().multiplyScalar(240)); SUN.scale.set(S0.sunS, S0.sunS, 1); SUN.material.color.set(S0.sunC); SUN.lookAt(camera.position); }
  MOUNT.forEach((m, i) => { m.visible = out; if (!out) return; m.material.color.set(S0.mount[i]); m.position.x = camera.position.x + 20 - i * 10; m.position.y = -18 + m.geometry.parameters.height / 2 - i * 6 - (set === 'fin' ? 24 : 16); });
  CLOUDS.forEach((m, i) => {
    const s = CLS[i]; m.visible = out && set !== 'gapL';
    if (!m.visible) return;
    m.position.set(camera.position.x + (s.a - 0.5) * 260 + t * 0.4 * (s.c - 0.5), 18 + s.b * 40, -120 - s.c * 70); m.lookAt(camera.position); const sc = 40 + 30 * s.d; m.scale.set(sc, sc, 1);
    m.material.color.set(s.a > 0.4 ? lerpC('#ffb27a', '#ffe0b0', s.e) : '#5a5478'); m.material.opacity = 0.5;
  });
}

// ------------------------------------------------------------------ cámaras (una por vista)
let TOWER_TOP = 0.3;
function camKeys(t, set, A) {
  const L = (a, b, u) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], u); return o; };
  const seq = (k) => { let i = 0; while (i < k.length - 2 && t >= k[i + 1][0]) i++; return L(k[i][1], k[i + 1][1], smooth(prog(t, k[i][0], k[i + 1][0]))); };
  if (set === 'class') return seq([[0, { tx: 0.55, ty: 1.3, tz: -0.6, d: 7.0, yaw: -0.03, el: 0.12 }], [4.6, { tx: 0.35, ty: 1.2, tz: -0.3, d: 6.2, yaw: 0.0, el: 0.12 }],
    [6.4, { tx: PERF_SX + 0.3, ty: 1.08, tz: PERF_Z, d: 3.9, yaw: 0.1, el: 0.09 }], [7.7, { tx: PERF_SX + 0.4, ty: 1.1, tz: PERF_Z, d: 4.1, yaw: 0.06, el: 0.09 }],
    [9.0, { tx: 0.55, ty: 1.3, tz: -0.9, d: 6.0, yaw: -0.1, el: 0.12 }], [T.SPLIT, { tx: 0.75, ty: 1.35, tz: -0.9, d: 5.4, yaw: -0.14, el: 0.11 }]]);
  if (set === 'lib') return seq([[T.SPLIT, { tx: LX + 0.22, ty: 1.6, tz: -0.3, d: 6.2, yaw: -0.08, el: 0.07 }], [20.8, { tx: LX + 0.25, ty: 1.55, tz: -0.3, d: 5.9, yaw: -0.1, el: 0.06 }],
    [29.8, { tx: LX + 0.2, ty: 1.45, tz: -0.25, d: 5.6, yaw: -0.08, el: 0.07 }], [33.0, { tx: LX + 0.22, ty: 1.4, tz: -0.25, d: 5.4, yaw: -0.1, el: 0.07 }], [T.GAP0, { tx: LX + 0.3, ty: 1.35, tz: -0.3, d: 5.2, yaw: -0.12, el: 0.06 }]]);
  if (set === 'lib5') return seq([[T.FIVE, { tx: LX + 0.25, ty: 1.5, tz: -0.3, d: 6.0, yaw: -0.1, el: 0.06 }], [EV.seguiras - 0.2, { tx: LX + 0.25, ty: 1.4, tz: -0.3, d: 5.4, yaw: -0.1, el: 0.07 }], [T.FIN0, { tx: LX + 0.22, ty: 1.3, tz: -0.35, d: 4.9, yaw: -0.08, el: 0.05 }]]);
  if (set === 'shop') {
    const hx = A.hip.x, top = Math.max(1.4, TOWER_TOP);
    const follow = { tx: lerp(hx + 0.3, WX - 0.08, smooth(prog(t, 14.2, 15.6))), ty: lerp(1.35, 0.45 + top * 0.55, smooth(prog(t, 20.0, 22.0))), tz: -0.1, d: 5.4 + Math.max(0, top - 1.5) * 1.35, yaw: 0.04, el: 0.06 };
    return follow;
  }
  if (set === 'gapL') return seq([[T.GAP0, { tx: GXL + 0.3, ty: 0.55, tz: -0.2, d: 6.4, yaw: -0.05, el: 0.16 }], [44.6, { tx: GXL + 0.2, ty: 0.5, tz: -0.2, d: 5.4, yaw: -0.08, el: 0.14 }], [T.FIVE, { tx: GXL - 0.05, ty: 0.55, tz: -0.2, d: 5.0, yaw: -0.08, el: 0.13 }]]);
  if (set === 'gapR') { const hx = A.hip.x; return { tx: clamp(hx + 0.55, GXR - 3.6, GXR + GAP_W + 0.8), ty: lerp(0.65, 0.75, smooth(prog(t, EV.land, EV.land + 1))), tz: -0.2, d: 6.8 - 0.8 * smooth(prog(t, EV.land + 0.5, T.FIVE)), yaw: 0.02, el: 0.09 }; }
  if (set === 'big') return seq([[T.FIVE, { tx: BX - 0.45, ty: 1.4, tz: 0.4, d: 4.6, yaw: -0.06, el: -0.04 }], [EV.resultados, { tx: BX + 0.3, ty: 3.0, tz: -1.2, d: 9.0, yaw: -0.04, el: -0.02 }], [EV.reales + 0.6, { tx: BX + 0.75, ty: 5.0, tz: -3.4, d: 15.0, yaw: -0.02, el: 0.0 }], [T.FIN0, { tx: BX + 0.85, ty: 5.4, tz: -3.8, d: 16.2, yaw: -0.02, el: 0.02 }]]);
  // cierre: travelling lateral continuo (cámara a su lado, 60-75 grados respecto a la marcha)
  const hx = A.hip.x, u = prog(t, T.FIN0, T.END);
  return { tx: hx + lerp(0.5, 0.9, u), ty: lerp(1.2, 1.55, u), tz: lerp(0, -0.5, u), d: lerp(5.4, 7.6, easeInOut(u)), yaw: lerp(-0.42, -0.28, u), el: lerp(0.08, 0.17, easeInOut(u)) };
}
function applyCam(t, set, A, camKey) {
  camera = CAMS[camKey];
  VIEW.x0 = camKey === 'R' ? W / 2 : 0; VIEW.w = camKey === 'F' ? W : W / 2;
  const c = camKeys(t, set, A);
  const tgt = V3(c.tx + 0.012 * Math.sin(t * 0.7), c.ty + 0.01 * Math.sin(t * 0.9), c.tz);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  let sh = 0;
  if (set === 'shop') for (const f of EV.fails) sh += 0.025 * pulse(t, f, 0.15);
  if (set === 'gapR') sh += 0.03 * pulse(t, EV.land, 0.18);
  if (set === 'fin') sh += 0.012 * (pulse(t, EV.hit1, 0.12) + pulse(t, EV.hit2, 0.12) + pulse(t, EV.hit3, 0.12));
  sh += 0.03 * pulse(t, T.FIVE, 0.2);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  camera.near = 0.05; camera.far = 600; camera.updateProjectionMatrix(); camera.lookAt(tgt); camera.updateMatrixWorld();
  const sc = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  for (const p of [mistPts, goldPts, dustPts, sparkPts]) p.material.uniforms.scale.value = sc;
  skyMesh.position.copy(camera.position);
}

// ------------------------------------------------------------------ luces y ambiente por vista
const GROUPS = { class: CLASS, lib: LIB, lib5: LIB, shop: SHOP, gapL: GAPS.L, gapR: GAPS.R, big: BIGS, fin: FIN };
function setLights(t, set, A) {
  for (const k in GROUPS) GROUPS[k].visible = false;
  GROUPS[set].visible = true;
  heroL.intensity = 0; sunL.intensity = 0; keyL.color.set('#b4c4e4'); moonL.color.set('#a8c4ff'); hemi.color.set('#6a80b8'); hemi.groundColor.set('#0a0c14');
  if (set === 'class') {
    hemi.intensity = 0.9; moonL.intensity = 0.6; keyL.intensity = 0.55;
    CL_LIGHTS.forEach((L) => { L.intensity = 2.6; }); clRim.intensity = 2.2; clBoardL.intensity = 1.6;
    heroL.intensity = 1.6; heroL.color.set('#ffb060'); heroL.position.copy(A.hip).add(V3(-0.4, 1.2, 0.8));
    scene.fog.color.set('#141c2c'); scene.fog.density = 0.02; renderer.toneMappingExposure = 1.12;
  } else if (set === 'lib' || set === 'lib5') {
    const five = set === 'lib5';
    hemi.intensity = five ? 0.55 : 0.7; hemi.color.set('#5a70a8'); moonL.intensity = 0.5; keyL.intensity = 0.45;
    libLamp.intensity = five ? 0.9 : 1.6; libMoon.intensity = five ? 7 : 10; libRim.intensity = 2.6; btnL.intensity = five ? 0.5 : 1.4 + 0.3 * Math.sin(t * 3);
    scene.fog.color.set('#101828'); scene.fog.density = five ? 0.05 : 0.03; renderer.toneMappingExposure = five ? 1.08 : 1.15;
  } else if (set === 'shop') {
    hemi.intensity = 0.85; hemi.color.set('#c8a080'); hemi.groundColor.set('#1a1410'); moonL.intensity = 0.2; keyL.intensity = 0.55; keyL.color.set('#ffe0c0');
    shopBulbs.forEach((L, i) => { L.intensity = 2.6 + 0.2 * Math.sin(t * 5 + i); }); shopSun.intensity = 14; shopRim.intensity = 2.2;
    heroL.intensity = 1.8; heroL.color.set('#ffb060'); heroL.position.copy(A.hip).add(V3(0.5, 1.1, 0.8));
    scene.fog.color.set('#3a2a24'); scene.fog.density = 0.02; renderer.toneMappingExposure = 1.08;
  } else if (set === 'gapL') {
    hemi.intensity = 0.7; hemi.color.set('#5a70b0'); hemi.groundColor.set('#06080e'); moonL.intensity = 1.2; moonL.position.set(-3, 5, -6); keyL.intensity = 0.3;
    gapLampL.intensity = 2.0;
    scene.fog.color.set('#121a2e'); scene.fog.density = 0.035; renderer.toneMappingExposure = 1.12;
  } else if (set === 'gapR') {
    hemi.intensity = 0.95; hemi.color.set('#d0a890'); hemi.groundColor.set('#2a1a1a'); moonL.intensity = 0.2; keyL.intensity = 0.5; keyL.color.set('#ffe0c0');
    sunL.intensity = 2.4; sunL.position.set(GXR + 40, 8, -60); gapGoldR.intensity = 3.0 + 3 * pulse(t, EV.land, 0.5);
    heroL.intensity = 1.8; heroL.color.set('#ffb060'); heroL.position.copy(A.hip).add(V3(0.3, 1.0, 0.8));
    scene.fog.color.set('#8a6a6a'); scene.fog.density = 0.022; renderer.toneMappingExposure = 1.05;
  } else if (set === 'big') {
    hemi.intensity = 1.0; hemi.color.set('#d8b098'); hemi.groundColor.set('#2a1a1a'); moonL.intensity = 0.2; keyL.intensity = 0.6; keyL.color.set('#ffe0c0');
    sunL.intensity = 3.0; sunL.position.set(BX + 40, 10, -40); bigSunL.intensity = 3.0;
    heroL.intensity = 1.8; heroL.color.set('#ffb060'); heroL.position.copy(A.hip).add(V3(0.4, 1.1, 0.8));
    scene.fog.color.set('#9a7a70'); scene.fog.density = 0.012; renderer.toneMappingExposure = 1.04;
  } else {
    hemi.intensity = 1.05; hemi.color.set('#e8c0a0'); hemi.groundColor.set('#3a2418'); moonL.intensity = 0.2; keyL.intensity = 0.7; keyL.color.set('#ffe6c8');
    sunL.intensity = 3.2; sunL.position.copy(A.hip).add(V3(14, 3, -50));
    finKey.position.copy(A.hip).add(V3(0.6, 1.0, 0.9)); finKey.intensity = 2.4 + 2 * (pulse(t, EV.hit1, 0.4) + pulse(t, EV.hit2, 0.4) + pulse(t, EV.hit3, 0.4));
    heroL.intensity = 1.4; heroL.color.set('#ffb060'); heroL.position.copy(A.hip).add(V3(-0.3, 1.2, 0.8));
    scene.fog.color.set('#c89a78'); scene.fog.density = 0.014; renderer.toneMappingExposure = 1.04;
  }
}

// ------------------------------------------------------------------ partículas (por vista)
function particles(t, set, A, J) {
  const hideAll = (P, n) => { for (let i = 0; i < n; i++) P.set(i, 0, -500, 0, [0, 0, 0], 0, 0); };
  // niebla: dentro del abismo
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i];
    if (set === 'gapL' || set === 'gapR') { const x0 = set === 'gapL' ? GXL : GXR; mistPts.set(i, x0 - 3 + s.a * (GAP_W + 6) + 0.1 * t * (s.d - 0.3), -2.2 - s.b * 6, -8 + s.c * 9, set === 'gapL' ? [0.5, 0.6, 0.85] : [1, 0.8, 0.7], 0.22 * (0.5 + 0.5 * s.e), 2 + 2.5 * s.e); }
    else if (set === 'fin') { mistPts.set(i, A.hip.x - 10 + s.a * 30, 0.05 + s.b * 0.5, -14 + s.c * 12, [1, 0.85, 0.65], 0.1 * (0.5 + 0.5 * s.e), 1.2 + s.e); }
    else mistPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  mistPts.done();
  // polvo: frío en el aula y la biblioteca (espeso a los 5 años), cálido (serrín) en el taller
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i]; let o = null;
    if (set === 'class') o = [-3 + s.a * 6, 0.3 + s.b * 2.8, -3 + s.c * 4, [0.75, 0.82, 1.0], 0.2];
    else if (set === 'lib' || set === 'lib5') o = [LX - 1 + s.a * 2.4, 0.2 + s.b * 4.2, -2 + s.c * 2.6, set === 'lib5' ? [0.85, 0.86, 0.9] : [0.7, 0.8, 1.0], set === 'lib5' ? 0.45 : 0.22];
    else if (set === 'shop') o = [WX - 1.2 + s.a * 2.8, 0.1 + s.b * 3.2, -2 + s.c * 2.6, [1, 0.82, 0.55], 0.3];
    if (!o) { dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); continue; }
    const sp = set === 'lib5' ? 0.15 : 0.5;
    dustPts.set(i, o[0] + 0.05 * Math.sin(t * sp + s.d * 6), o[1] + 0.06 * Math.sin(t * sp * 1.2 + s.c * 6) - (set === 'lib5' ? ((t * 0.05 + s.e) % 1) * 0.3 : 0), o[2], o[3], o[4] * (0.4 + 0.6 * s.e), 0.008 + 0.01 * s.e);
  }
  dustPts.done();
  // chispas: cada derrumbe del taller
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i]; let done = false;
    if (set === 'shop') for (const f of EV.fails) {
      const ag = t - f - s.e * 0.1;
      if (ag < 0 || ag > 0.9) continue;
      const a2 = s.a * Math.PI * 2, sp = 1.0 + 2.2 * s.b;
      sparkPts.set(i, SITE.x + 0.3 + Math.cos(a2) * sp * ag * 0.6, SITE.top + 0.2 + s.c * 0.6 + Math.abs(Math.sin(a2)) * sp * ag * 0.7 - 4.9 * ag * ag, SITE.z + (s.d - 0.5) * sp * ag * 0.5, [1, 0.7, 0.35], 1.2 * (1 - ag / 0.9), 0.012 + 0.016 * s.d);
      done = true; break;
    }
    if (!done) sparkPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  sparkPts.done();
  // oro: soldaduras de la torre, aterrizaje en oro, motas del amanecer y lluvia de chispas del cierre
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i]; let o = null;
    if (set === 'shop' && PLAN) {
      const b = PLAN[i % PLAN.length];
      if (b.att >= 3) { const ag = t - b.land - s.e * 0.05; if (ag > 0 && ag < 0.8 && i < 300) { const a2 = s.a * Math.PI * 2, sp = 0.6 + 1.6 * s.b; o = [b.slot.x + Math.cos(a2) * sp * ag * 0.5, b.slot.y - BLK.h / 2 + Math.abs(Math.sin(a2)) * sp * ag * 0.5 - 2.5 * ag * ag, b.slot.z + (s.d - 0.5) * 0.4, [1, 0.8, 0.42], 1.1 * (1 - ag / 0.8), 0.01 + 0.015 * s.c]; } }
      if (!o && t > EV.adivina && i >= 300) { const ph = (t * 0.3 + s.a) % 1; o = [SITE.x + (s.b - 0.5) * 1.2, SITE.top + TOWER_TOP * s.c + ph * 0.6, SITE.z + (s.d - 0.5) * 0.8, [1, 0.8, 0.45], 0.6 * Math.sin(Math.PI * ph), 0.01 + 0.02 * s.e]; }
    } else if (set === 'gapR') {
      const ag = t - EV.land - s.e * 0.08;
      if (ag > 0 && ag < 1.4) { const a2 = s.a * Math.PI, sp = 0.8 + 2.4 * s.b; o = [GXR + GAP_W + 0.45 + Math.cos(a2) * sp * ag * 0.6, 0.05 + Math.sin(a2) * sp * ag * 0.7 - 3 * ag * ag, (s.d - 0.5) * 1.2, [1, 0.8, 0.42], 1.0 * (1 - ag / 1.4), 0.012 + 0.02 * s.c]; if (o[1] < 0.04) o = null; }
      else if (i < 200) { const ph = (t * 0.2 + s.a) % 1; o = [GXR - 4 + s.b * 8, 0.3 + s.c * 4 + ph, -3 + s.d * 3, [1, 0.8, 0.5], 0.4 * Math.sin(Math.PI * ph), 0.012 + 0.02 * s.e]; }
    } else if (set === 'big') {
      const ph = (t * 0.25 + s.a) % 1; o = [BX - 3 + s.b * 9, 0.3 + s.c * 14 + ph * 0.8, -6 + s.d * 7, [1, 0.8, 0.45], 0.55 * Math.sin(Math.PI * ph), 0.02 + 0.04 * s.e];
    } else if (set === 'fin') {
      // lluvia de chispas doradas kintsugi (más densa en cada sello)
      const ph = (t * (0.18 + 0.12 * s.e) + s.a) % 1, cx = camera.position.x;
      o = [cx - 4 + s.b * 12, 6 - ph * 6.2, -4 + s.c * 5.5, [1, 0.82, 0.45], 0.7 * Math.sin(Math.PI * ph) * (0.6 + 0.4 * s.d), 0.012 + 0.024 * s.e];
      if (o[1] < 0.05) o = null;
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
// rótulo dentro de una mitad (centrado en su zona segura)
function halfLabel(txt, side, y, size, fill, glow, a, weight = 900) {
  if (a <= 0.01) return;
  const x0 = side === 'L' ? SAFE.left : W / 2 + 22, x1 = side === 'L' ? W / 2 - 22 : W - SAFE.right;
  ctx.save(); ctx.font = `${weight} ${size}px ${FONT}`; ctx.letterSpacing = '3px'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const mw = ctx.measureText(txt).width, s = Math.min(1, (x1 - x0 - 10) / mw);
  ctx.translate((x0 + x1) / 2, y); ctx.scale(s, s); ctx.globalAlpha = a;
  ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(4,4,8,0.9)'; ctx.strokeText(txt, 0, 0);
  ctx.shadowColor = glow; ctx.shadowBlur = 18; ctx.fillStyle = fill; ctx.fillText(txt, 0, 0);
  ctx.restore();
}
// momentos en que la voz habla de "tú" (izquierda) o de "él" (derecha): la otra mitad se apaga un poco
const FOCUS = [['L', 12.0, 14.6], ['R', 14.7, 16.3], ['L', 16.5, 18.5], ['R', 18.6, 20.7], ['L', 21.2, 25.3], ['R', 25.5, 30.2], ['L', 30.6, 33.3], ['R', 33.6, 36.1], ['R', 36.3, 38.6],
  ['R', 39.0, 44.7], ['L', 44.85, 48.9], ['R', 49.5, 54.3], ['L', 54.4, 58.2]];
function focusDim(t, side) { let d = 0; for (const [s, a, b] of FOCUS) if (s !== side) d = Math.max(d, win(t, a, b, 0.3)); return d; }
function seam(t, a) {
  if (a <= 0.01) return;
  const grow = easeOut(prog(t, T.SPLIT, T.SPLIT + 0.4)), h = H * grow, y0 = H / 2 - h / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(4,4,8,0.95)'; ctx.fillRect(W / 2 - 5, y0, 10, h);
  const g = ctx.createLinearGradient(W / 2 - 3, 0, W / 2 + 3, 0); g.addColorStop(0, 'rgba(150,200,255,0.9)'); g.addColorStop(1, 'rgba(255,196,110,0.95)');
  ctx.fillStyle = g; ctx.shadowColor = 'rgba(255,190,110,0.8)'; ctx.shadowBlur = 16; ctx.fillRect(W / 2 - 2, y0, 4, h);
  ctx.restore();
}
function checkMark(x, y, s, color, lw) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - s * 0.5, y); ctx.lineTo(x - s * 0.12, y + s * 0.38); ctx.lineTo(x + s * 0.55, y - s * 0.42); ctx.stroke(); ctx.restore(); }
// sello dorado que cae al ritmo de la voz: MOVERSE / INTENTAR / ATREVERSE
function seal(txt, t0, y, t) {
  if (t < t0 - 0.02) return;
  const u = prog(t, t0 - 0.02, t0 + 0.22), s = u < 1 ? lerp(1.9, 1, easeOut(u)) * (1 + 0.06 * Math.sin(u * Math.PI)) : 1 + 0.03 * pulse(t, t0 + 0.22, 0.3);
  const a = smooth(prog(t, t0 - 0.02, t0 + 0.1)), Wd = 520, Ht = 104, x = TEXT_X;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.04 * (1 - easeOut(u)) - 0.012); ctx.scale(s, s); ctx.globalAlpha = a;
  ctx.shadowColor = 'rgba(255,170,60,0.8)'; ctx.shadowBlur = 30;
  const g = ctx.createLinearGradient(0, -Ht / 2, 0, Ht / 2); g.addColorStop(0, '#ffe2a0'); g.addColorStop(0.5, '#e8a848'); g.addColorStop(1, '#a86a24');
  ctx.fillStyle = g; rrect(ctx, -Wd / 2, -Ht / 2, Wd, Ht, 22); ctx.fill(); ctx.shadowBlur = 0;
  ctx.lineWidth = 6; ctx.strokeStyle = '#5a3410'; rrect(ctx, -Wd / 2, -Ht / 2, Wd, Ht, 22); ctx.stroke();
  ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,248,220,0.85)'; rrect(ctx, -Wd / 2 + 9, -Ht / 2 + 9, Wd - 18, Ht - 18, 15); ctx.stroke();
  // grieta kintsugi que cruza el sello
  ctx.strokeStyle = 'rgba(255,250,225,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(Wd * 0.18, -Ht / 2 + 4); ctx.lineTo(Wd * 0.22, -10); ctx.lineTo(Wd * 0.16, 8); ctx.lineTo(Wd * 0.21, Ht / 2 - 4); ctx.stroke();
  ctx.fillStyle = '#2a1606'; ctx.beginPath(); ctx.arc(-Wd / 2 + 62, 0, 36, 0, 7); ctx.fill();
  checkMark(-Wd / 2 + 62, 2, 38, '#ffd27a', 9);
  ctx.font = `900 58px ${FONT}`; ctx.letterSpacing = '4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2a1606'; ctx.fillText(txt, 40, 4);
  ctx.restore();
  // onda y chispas del golpe
  const ag = t - t0;
  if (ag >= 0 && ag < 0.6) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(255,214,140,${0.8 * (1 - ag / 0.6)})`; ctx.lineWidth = 6 * (1 - ag / 0.6);
    rrect(ctx, x - (Wd / 2 + 160 * ag), y - (Ht / 2 + 90 * ag), Wd + 320 * ag, Ht + 180 * ag, 30); ctx.stroke();
    const r = mulberry32(Math.round(t0 * 100));
    for (let i = 0; i < 28; i++) { const an = r() * Math.PI * 2, sp = 300 + r() * 700, px = x + Math.cos(an) * (Wd / 2.4 + sp * ag), py = y + Math.sin(an) * (Ht / 1.8 + sp * ag * 0.6) + 600 * ag * ag; ctx.fillStyle = `rgba(255,${200 + r() * 40},${110 + r() * 60},${1 - ag / 0.6})`; ctx.beginPath(); ctx.arc(px, py, 3 + r() * 4, 0, 7); ctx.fill(); }
    ctx.restore();
  }
}
// salto temporal: reloj que gira y "+5 AÑOS"
function fiveYears(t) {
  const a = smooth(prog(t, T.FIVE - 0.05, T.FIVE + 0.12)) * (1 - smooth(prog(t, T.FIVE + 1.15, T.FIVE + 1.55)));
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a;
  const rg = ctx.createRadialGradient(W / 2, 900, 80, W / 2, 900, 900); rg.addColorStop(0, 'rgba(20,14,6,0.55)'); rg.addColorStop(1, 'rgba(4,4,8,0.85)'); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  const cx = TEXT_X, cy = 800, R = 170, u = prog(t, T.FIVE, T.FIVE + 1.2), turns = 5 * (1 - Math.pow(1 - u, 3));
  halo(cx, cy, 420, '255,190,100', 0.5);
  ctx.lineWidth = 12; ctx.strokeStyle = '#ffd27a'; ctx.fillStyle = 'rgba(20,12,4,0.85)'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2; ctx.lineWidth = i % 3 ? 4 : 8; ctx.beginPath(); ctx.moveTo(cx + Math.sin(an) * R * 0.78, cy - Math.cos(an) * R * 0.78); ctx.lineTo(cx + Math.sin(an) * R * 0.9, cy - Math.cos(an) * R * 0.9); ctx.stroke(); }
  const hand = (ang, L, w) => { ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(ang) * L, cy - Math.cos(ang) * L); ctx.stroke(); };
  hand(turns * Math.PI * 2, R * 0.72, 8); hand(turns * Math.PI * 2 / 12 + 1.2, R * 0.48, 12);
  ctx.restore();
  const s = 0.85 + 0.15 * easeOut(prog(t, T.FIVE + 0.05, T.FIVE + 0.35));
  ctx.save(); ctx.globalAlpha = a; ctx.font = `900 150px ${FONT}`; ctx.letterSpacing = '6px'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.translate(TEXT_X, 1130); ctx.scale(s, s);
  ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(8,4,2,0.92)'; ctx.strokeText('+5 AÑOS', 0, 0);
  ctx.shadowColor = 'rgba(255,180,80,0.9)'; ctx.shadowBlur = 34; ctx.fillStyle = '#ffc44f'; ctx.fillText('+5 AÑOS', 0, 0);
  ctx.restore();
}

// ------------------------------------------------------------------ render
let showSafe = false;
const GRADE = { class: '#c8d4f0', lib: '#c4d0ee', lib5: '#b8c0d2', shop: '#ffe6c8', gapL: '#b8c8ee', gapR: '#ffe2c4', big: '#ffe4c4', fin: '#ffe4bc' };
function towerTop(t) {
  let top = 0.3;
  for (const b of PLAN) { if (t < b.land) continue; const A = ATT[b.att]; if (A.fail && t > A.fail) continue; top = Math.max(top, b.slot.y + BLK.h / 2); }
  return top;
}
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const views = viewsAt(t);
  const overlays = [];
  TOWER_TOP = lerp(TOWER_TOP, towerTop(t), 1);
  renderer.setScissorTest(views.length > 1);
  for (const v of views) {
    const set = v.set, heroSide = v.cam === 'R' || v.cam === 'F', perfSide = v.cam === 'L' || set === 'class';
    const Ah = heroSide ? heroAt(tq, set) : null, Ap = perfSide ? perfAt(tq, set) : null;
    const A = v.cam === 'L' ? Ap : Ah;
    applyCam(t, set, A, v.cam);
    setLights(t, set, A);
    drawSky(t, set);
    PL.forEach((p) => { p.m.visible = false; });
    let J = null, Jp = null;
    const warm = set !== 'class';
    if (Ah) J = drawActor(PL[0], Ah, tq, fr, { color: '#f1e6d1', back: '#c2b49c', ink: '#120904', glow: warm ? 'rgba(255,190,100,0.5)' : 'rgba(150,190,255,0.25)', rim: warm ? goldRim(1) : coldRim(1), seed: 3, face: face({ ink: '#120904', ...(MOOD[Ah.mood] || {}) }) });
    if (Ap) Jp = drawActor(PL[1], Ap, tq, fr, { ...ST_PERF, face: face({ ink: '#0a1224', glasses: true, ...(MOOD[Ap.mood] || {}) }) });
    if (set === 'class') mockers(tq, fr);
    updateBlocks(tq, J, set === 'shop');
    if (set === 'lib' || set === 'lib5') updateLib(t, set);
    RULER.visible = set === 'gapL' && Ap && Ap.ruler > 0.01;
    if (RULER.visible) { const h = Jp.world(Jp.ha_r); RULER.position.set(h.x + 0.74 * Ap.ruler, h.y + 0.02, Ap.hip.z + 0.12); RULER.scale.set(Ap.ruler, 1, 1); RULER.rotation.z = -0.04 + 0.02 * Math.sin(t * 2); RULER.material.opacity = 0.9 * Ap.ruler; }
    particles(t, set, A, J || Jp);
    if (v.cam === 'F') renderer.setViewport(0, 0, W, H);
    else { const x0 = v.cam === 'L' ? 0 : W / 2; renderer.setScissor(x0, 0, W / 2, H); renderer.setViewport(x0, 0, W / 2, H); }
    renderer.render(scene, camera);
    // halos en coordenadas de pantalla (se pintan después, recortados a su mitad)
    const hl = [];
    const chest = (JJ) => JJ.world([(JJ.neck[0] + JJ.hip[0]) / 2, (JJ.neck[1] + JJ.hip[1]) / 2]);
    if (set === 'class') { const p = S(V3(2.6, 1.95, CL_BZ + 0.1)); hl.push([p[0], p[1], 300, '255,190,110', 0.22]); const hs = S(chest(J)); hl.push([hs[0], hs[1], 180, '255,190,110', 0.15]); }
    if (set === 'lib' || set === 'lib5') { const p = S(V3(BTN.x, BTN.top + 0.1, BTN.z)); hl.push([p[0], p[1], 160, '110,200,255', set === 'lib5' ? 0.12 : 0.35]); const lp = S(libLamp.position.clone()); hl.push([lp[0], lp[1], 140, '160,200,255', 0.25]); HOLO.forEach((m) => { if (m.visible) { const q = S(m.position); hl.push([q[0], q[1], 170, '110,190,255', 0.3 * m.material.opacity]); } }); }
    if (set === 'shop') { const tp = S(V3(SITE.x, SITE.top + TOWER_TOP * 0.6, SITE.z)); hl.push([tp[0], tp[1], 260, '255,190,100', 0.12 + 0.3 * smooth(prog(t, ATT[3].lands[0], EV.aprendio)) + 0.5 * pulse(t, EV.aprendio, 0.6)]); const hs = S(chest(J)); hl.push([hs[0], hs[1], 160, '255,190,100', 0.18]); }
    if (set === 'gapL') { const sp = S(SUN.position.clone()); if (sp[2] < 1) hl.push([sp[0], sp[1], 300, '180,210,255', 0.35]); }
    if (set === 'gapR' || set === 'big' || set === 'fin') { const sp = S(SUN.position.clone()); if (sp[2] < 1) hl.push([sp[0], sp[1], set === 'fin' ? 820 : 620, '255,190,110', 0.6, 'rays']); const hs = S(chest(J)); hl.push([hs[0], hs[1], 220, '255,190,100', 0.25]); }
    if (set === 'gapR') { const lp = S(V3(GXR + GAP_W + 0.45, 0.1, 0)); hl.push([lp[0], lp[1], 360, '255,200,110', 0.8 * pulse(t, EV.land, 0.4) * (t >= EV.land ? 1 : 0)]); }
    if (set === 'big') { const cp = S(V3(BIG.x, 14.5, BIG.z)); hl.push([cp[0], cp[1], 320, '255,200,110', 0.5]); }
    overlays.push({ v, set, hl, x0: VIEW.x0, w: VIEW.w });
  }
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  for (const o of overlays) {
    ctx.save(); ctx.beginPath(); ctx.rect(o.x0, 0, o.w, H); ctx.clip();
    for (const h of o.hl) { halo(h[0], h[1], h[2], h[3], h[4]); if (h[5] === 'rays') sunRays(h[0], h[1], 1, t, o.set === 'fin' ? Math.PI * 0.55 : Math.PI * 0.45); }
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[o.set]; ctx.fillRect(o.x0, 0, o.w, H);
    ctx.globalCompositeOperation = 'source-over';
    if (o.v.cam !== 'F') { const d = focusDim(t, o.v.cam); if (d > 0.01) { ctx.fillStyle = `rgba(4,6,12,${0.34 * d})`; ctx.fillRect(o.x0, 0, o.w, H); } }
    ctx.restore();
  }
  // destellos: cortes, salto temporal (oro) y cada sello
  const cuts = [T.SPLIT, T.GAP0, T.FIN0];
  let fl = 0; for (const c of cuts) fl = Math.max(fl, 0.4 * pulse(t, c, 0.09));
  const gold = 0.8 * pulse(t, T.FIVE, 0.12) + 0.35 * (pulse(t, EV.hit1, 0.1) + pulse(t, EV.hit2, 0.1) + pulse(t, EV.hit3, 0.1));
  if (fl > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(220,230,255,${fl})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (gold > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,140,${Math.min(0.8, gold)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  vignette(views[0].set === 'fin' ? 0.4 : 0.6);
  // split-screen: costura central y rótulos
  const split = views.length > 1;
  if (split) {
    seam(t, 1);
    const la = smooth(prog(t, T.SPLIT + 0.2, T.SPLIT + 0.6));
    const yL = SAFE.top + 70;
    halfLabel('PERFECCIONISTA', 'L', yL, 50, '#d6e8ff', 'rgba(120,180,255,0.8)', la * (1 - 0.35 * focusDim(t, 'L')));
    halfLabel('VALIENTE', 'R', yL, 50, '#ffc44f', 'rgba(255,170,60,0.85)', la * (1 - 0.35 * focusDim(t, 'R')));
    if (t < T.GAP0) {
      const nb = BOOK_T.filter((bt) => t >= bt).length;
      if (t >= BOOK_T[0] - 0.4) halfLabel(`LIBROS: ${nb}/10`, 'L', yL + 66, 38, '#b8d4ff', 'rgba(120,180,255,0.6)', smooth(prog(t, BOOK_T[0] - 0.4, BOOK_T[0])), 800);
      const a = attemptAt(t);
      if (a >= 0) halfLabel(`PROYECTO #${a + 1}`, 'R', yL + 66, 38, a < 3 ? '#f4e2c8' : '#ffd27a', 'rgba(255,170,60,0.6)', 1, 800);
    }
    if (t >= T.FIVE) {
      halfLabel('MISMO SITIO', 'L', yL + 66, 36, '#b8c4d8', 'rgba(120,160,220,0.5)', smooth(prog(t, T.FIVE + 1.2, T.FIVE + 1.6)), 800);
      halfLabel('OBRA REAL', 'R', yL + 66, 36, '#ffd27a', 'rgba(255,170,60,0.6)', smooth(prog(t, T.FIVE + 1.2, T.FIVE + 1.6)), 800);
    }
  }
  fiveYears(t);
  // cierre: tres sellos dorados al ritmo exacto de la voz
  if (views[0].set === 'fin') {
    const dim = 1 - 0.15 * smooth(prog(t, EV.deja - 0.3, EV.deja + 0.3));
    ctx.save(); ctx.globalAlpha = dim;
    seal('MOVERSE', EV.hit1, SAFE.top + 150, t); seal('INTENTAR', EV.hit2, SAFE.top + 290, t); seal('ATREVERSE', EV.hit3, SAFE.top + 430, t);
    ctx.restore();
  }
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
  SUBS[SUBS.length - 1].t1 = Math.min(SUBS[SUBS.length - 1].t1, EV.voice_end + 0.3);
  buildPlan();
  PLAN.forEach((b, i) => { const m = BLOCKS[i]; m.material = (b.crown ? BLK_MATS[9] : BLK_MATS[b.mat]).clone(); b.base = b.crown ? 0.9 : m.material.emissiveIntensity; });
  BOOK_T = [25.4, 26.6, 27.8, 29.0, 30.9, 31.25, 31.6, 31.95, 32.3, 32.65];
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  return { ok: 1 };
};
window.__dbg = () => ({ PL, camera, CAMS, heroAt, perfAt, scene, THREE, V3, EV, SUBS, PLAN, ATT, BOOKS });
window.__ready = true;
