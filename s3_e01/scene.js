// S3 E01 (ES) - "EL PRECIO DE DUDAR" (SOBREPENSAR vs ACTUAR) - temporada 3, 100% original
// Pantalla partida: arriba y abajo, el mismo cuarto (escritorio, lámpara, taza humeante, ventana con ciudad, pared de
// vidrio con una puerta iluminada y un botón EMPEZAR). En la franja central, dos gráficas ECG de ESTRÉS en vivo.
// Arriba (SOBREPENSAR, azul frío) estira la mano y la retira una y otra vez, da vueltas y se queda paralizado: su ECG
// no deja de disparar picos. Abajo (ACTUAR, kintsugi) respira, presiona EMPEZAR a los 2.5 s (un solo pico) y cruza de
// perfil a la terraza; en el drop (7.0 s) ya está sentado con su café al amanecer y su ECG es una línea dorada serena.
// Three.js (dos cuartos, terraza, ciudad, partículas, 30 fps; dos pasadas con viewport) + stickmen 2D (12 fps).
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
scene.background = col('#030304');
scene.fog = new THREE.FogExp2(col('#07060a'), 0.035);
const PANEL_H = 860, STRIP = [860, 1060];
const camT = new THREE.PerspectiveCamera(50, W / PANEL_H, 0.05, 800), camB = new THREE.PerspectiveCamera(50, W / PANEL_H, 0.05, 800);
let camera = camT, PANEL_Y0 = 0;
function dotTexture(hard = 0.25) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(hard, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const DOT = dotTexture(0.2), SOFT = dotTexture(0.02);
function grainCanvas(seed, base, size = 256, amt = 50) {
  const r = mulberry32(seed), c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, size, size);
  for (let i = 0; i < size * size / 6; i++) { const v = (r() - 0.5) * amt; g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.55)`; g.fillRect(r() * size, r() * size, 1.5, 1.5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
function box(grp, mat, x0, x1, y0, y1, z0, z1) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); grp.add(m); return m; }
scene.background = col('#020307');
const world = new THREE.Group(); scene.add(world);

// ------------------------------------------------------------------ geometría compartida
// cuarto local: x -3.2..2.4 (en x = 2.4 pared de vidrio con la puerta), z -2.2..6, techo 3.0; terraza x 2.4..7
const OX = [0, 100];                           // cuarto de arriba (SOBREPENSAR) / cuarto de abajo (ACTUAR)
const GX = 2.4, RZ0 = -2.2, RZ1 = 6.5, CEIL = 3.0, DOORZ = [-0.6, 0.6], DOOR_H = 2.3;
const BTN = { x: GX - 0.03, y: 1.15, z: 0.8 };
function brickTex(seed) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = mulberry32(seed);
  g.fillStyle = '#2a2a30'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < 512; x += 64) { const b = 70 + r() * 30; g.fillStyle = `rgb(${b},${b * 0.72},${b * 0.62})`; g.fillRect(x + 2, y + 2, 60, 28); }
  for (let i = 0; i < 8000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},0.06)`; g.fillRect(r() * 512, r() * 512, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function cityTex(seed, night) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), r = mulberry32(seed);
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, night ? '#0a1230' : '#3a3050'); gr.addColorStop(1, night ? '#24345e' : '#ffa060'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 26; i++) { const x = r() * 512, w = 18 + r() * 40, h = 50 + r() * 160; g.fillStyle = night ? '#060a18' : '#2a2030'; g.fillRect(x, 256 - h, w, h);
    for (let k = 0; k < h * w / 60; k++) if (r() < 0.45) { g.fillStyle = night ? 'rgba(255,210,140,0.85)' : 'rgba(255,200,130,0.6)'; g.fillRect(x + 3 + r() * (w - 6), 256 - h + 4 + r() * (h - 8), 2, 3); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function signTex(txt) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#120a04'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#ffb04a'; g.lineWidth = 6; g.strokeRect(6, 6, 500, 116);
  g.font = '900 70px "Inter","DejaVu Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff9a30'; g.shadowBlur = 18; g.fillStyle = '#ffd08a'; g.fillText(txt, 256, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const floorMat = new THREE.MeshStandardMaterial({ map: grainCanvas(3, [70, 58, 48], 256, 30), color: col('#b0a090'), roughness: 0.55, metalness: 0.1 }); floorMat.map.repeat.set(6, 6);
const wallMat = new THREE.MeshStandardMaterial({ map: brickTex(4), color: col('#c0b4b0'), roughness: 0.9 }); wallMat.map.repeat.set(3, 1.5);
const darkMat = new THREE.MeshStandardMaterial({ color: col('#24222a'), roughness: 0.6, metalness: 0.4 });
const woodMat = new THREE.MeshStandardMaterial({ map: grainCanvas(5, [90, 64, 44], 128, 40), color: col('#b09278'), roughness: 0.6 });
const metalMat = new THREE.MeshStandardMaterial({ color: col('#3a3e48'), roughness: 0.3, metalness: 0.9 });
const glassMat = new THREE.MeshStandardMaterial({ color: col('#9cc0e8'), transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.2, depthWrite: false });
const ledMat = basic(col('#ffb050'));
const btnMat = basic(col('#ffc070'));
const R = [];                                   // piezas animadas de cada cuarto
function buildRoom(ox, k) {
  const g = new THREE.Group(); g.position.x = ox; world.add(g);
  box(g, floorMat, -3.4, GX, -0.2, 0, RZ0, RZ1);
  box(g, wallMat, -3.4, GX, 0, CEIL, RZ0 - 0.2, RZ0);
  box(g, wallMat, -3.6, -3.4, 0, CEIL, RZ0, RZ1);
  box(g, wallMat, -3.4, GX, 0, CEIL, RZ1, RZ1 + 0.2);
  box(g, darkMat, -3.6, GX + 0.1, CEIL, CEIL + 0.2, RZ0 - 0.2, RZ1 + 0.2);
  for (let x = -2.8; x < GX; x += 1.1) box(g, darkMat, x - 0.06, x + 0.06, CEIL - 0.18, CEIL, RZ0, RZ1);
  // pared de vidrio con montantes y la puerta iluminada
  for (const [z0, z1] of [[RZ0, DORZ0()], [DOORZ[1] + 0.06, RZ1]]) { const m = box(g, glassMat, GX - 0.02, GX + 0.02, 0, CEIL, z0, z1); m.renderOrder = 1; }
  box(g, glassMat, GX - 0.02, GX + 0.02, DOOR_H + 0.06, CEIL, DOORZ[0] - 0.06, DOORZ[1] + 0.06).renderOrder = 1;
  for (const z of [-1.6, 2.2, 5.3]) box(g, metalMat, GX - 0.04, GX + 0.04, 0, CEIL, z - 0.03, z + 0.03);
  box(g, metalMat, GX - 0.05, GX + 0.05, 0, CEIL, DOORZ[0] - 0.1, DOORZ[0] - 0.04); box(g, metalMat, GX - 0.05, GX + 0.05, 0, CEIL, DOORZ[1] + 0.04, DOORZ[1] + 0.1);
  box(g, metalMat, GX - 0.05, GX + 0.05, DOOR_H, DOOR_H + 0.06, DOORZ[0] - 0.1, DOORZ[1] + 0.1);
  box(g, ledMat, GX - 0.07, GX - 0.05, 0, DOOR_H, DOORZ[0] - 0.08, DOORZ[0] - 0.06); box(g, ledMat, GX - 0.07, GX - 0.05, 0, DOOR_H, DOORZ[1] + 0.06, DOORZ[1] + 0.08);
  box(g, ledMat, GX - 0.07, GX - 0.05, DOOR_H - 0.02, DOOR_H, DOORZ[0] - 0.08, DOORZ[1] + 0.08);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.25), basic(col('#ffffff'), { map: signTex('EMPEZAR') })); sign.rotation.y = -Math.PI / 2; sign.position.set(GX - 0.08, DOOR_H + 0.3, 0); g.add(sign);
  const pivot = new THREE.Group(); pivot.position.set(GX, 0, DOORZ[0]); g.add(pivot);
  const leaf = box(pivot, glassMat, -0.02, 0.02, 0.02, DOOR_H - 0.02, 0, DOORZ[1] - DOORZ[0]); leaf.renderOrder = 1;
  box(pivot, metalMat, -0.04, 0.04, 0.02, DOOR_H - 0.02, 0, 0.05); box(pivot, metalMat, -0.04, 0.04, 0.02, DOOR_H - 0.02, DOORZ[1] - DOORZ[0] - 0.05, DOORZ[1] - DOORZ[0]);
  box(pivot, metalMat, -0.04, 0.04, 0.0, 0.08, 0, DOORZ[1] - DOORZ[0]); box(pivot, metalMat, -0.04, 0.04, DOOR_H - 0.08, DOOR_H, 0, DOORZ[1] - DOORZ[0]);
  box(pivot, metalMat, -0.12, -0.04, 1.0, 1.04, 0.95, 1.12);
  // botón EMPEZAR en el montante, a la altura de la mano
  box(g, metalMat, GX - 0.05, GX, BTN.y - 0.14, BTN.y + 0.14, BTN.z - 0.1, BTN.z + 0.1);
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 20), new THREE.MeshBasicMaterial({ color: col('#ffb050'), toneMapped: false })); btn.rotation.z = Math.PI / 2; btn.position.set(GX - 0.06, BTN.y, BTN.z); g.add(btn);
  // escritorio con lámpara, monitor, taza humeante y cables
  box(g, woodMat, -2.9, -1.3, 0.74, 0.78, -1.9, -1.1);
  for (const [x, z] of [[-2.85, -1.85], [-1.35, -1.85], [-2.85, -1.15], [-1.35, -1.15]]) box(g, metalMat, x - 0.025, x + 0.025, 0, 0.74, z - 0.025, z + 0.025);
  box(g, darkMat, -2.4, -1.8, 0.95, 1.32, -1.86, -1.82); const scr = box(g, basic(col('#2a4a8a')), -2.37, -1.83, 0.98, 1.29, -1.82, -1.815); box(g, metalMat, -2.12, -2.08, 0.78, 0.96, -1.86, -1.83);
  box(g, metalMat, -1.62, -1.58, 0.78, 1.2, -1.6, -1.56); const shade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.16, 16, 1, true), new THREE.MeshStandardMaterial({ color: col('#3a3a40'), side: THREE.DoubleSide, metalness: 0.6, roughness: 0.4 })); shade.position.set(-1.6, 1.22, -1.52); shade.rotation.x = 0.4; g.add(shade);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 16), new THREE.MeshStandardMaterial({ color: col('#e8e0d4'), roughness: 0.4 })); mug.position.set(-1.9, 0.83, -1.3); g.add(mug);
  for (let i = 0; i < 4; i++) { const pts = []; for (let s = 0; s <= 12; s++) { const u = s / 12; pts.push(V3(-2.1 + i * 0.08 + u * 0.5, 0.74 - Math.sin(u * Math.PI) * 0.6 * (0.6 + i * 0.1), -1.88 - u * 0.25)); }
    const cb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.008, 6), darkMat); g.add(cb); }
  box(g, woodMat, -2.4, -1.9, 0, 0.45, -1.0, -0.6); box(g, woodMat, -2.4, -2.36, 0.45, 0.95, -1.0, -0.6);    // silla del escritorio
  // ventana con ciudad nocturna en el muro de fondo
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), basic(col('#ffffff'), { map: cityTex(8 + k, true) })); win.position.set(0.0, 1.7, RZ0 + 0.01); g.add(win);
  for (const [x0, x1, y0, y1] of [[-0.85, 0.85, 1.06, 1.1], [-0.85, 0.85, 2.3, 2.34], [-0.85, -0.81, 1.08, 2.32], [0.81, 0.85, 1.08, 2.32], [-0.02, 0.02, 1.08, 2.32]]) box(g, metalMat, x0, x1, y0, y1, RZ0, RZ0 + 0.06);
  // estante, planta, póster, alfombra
  box(g, woodMat, -3.4, -2.6, 1.6, 1.64, 0.4, 1.6); for (let i = 0; i < 9; i++) box(g, new THREE.MeshStandardMaterial({ color: col(['#7a3a32', '#3a4a7a', '#5a6a3a'][i % 3]), roughness: 0.8 }), -3.35, -3.1, 1.64, 1.84 + (i % 3) * 0.04, 0.45 + i * 0.12, 0.54 + i * 0.12);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.32, 14), new THREE.MeshStandardMaterial({ color: col('#8a5a3a'), roughness: 0.8 })); pot.position.set(1.9, 0.16, -1.8); g.add(pot);
  { const lm = new THREE.MeshStandardMaterial({ color: col('#2e5a36'), roughness: 0.8, side: THREE.DoubleSide }), r = mulberry32(9 + k);
    for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.5), lm); l.position.set(1.9 + (r() - 0.5) * 0.2, 0.55 + r() * 0.3, -1.8 + (r() - 0.5) * 0.2); l.rotation.set((r() - 0.5) * 0.8, r() * 6, (r() - 0.5) * 0.8); g.add(l); } }
  const poster = box(g, new THREE.MeshStandardMaterial({ map: grainCanvas(11 + k, [120, 70, 50], 64, 80), roughness: 0.8 }), 1.0, 1.7, 1.3, 2.2, RZ0, RZ0 + 0.02);
  { const rug = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ map: grainCanvas(12 + k, [60, 70, 100], 128, 40), roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.scale.set(1.5, 1.0, 1); rug.position.set(0.6, 0.004, 0.4); g.add(rug); }
  // lámpara colgante
  box(g, darkMat, 0.49, 0.51, 2.45, CEIL, 0.49, 0.51);
  const pend = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.25, 20, 1, true), new THREE.MeshStandardMaterial({ color: col('#2a2a30'), side: THREE.DoubleSide, metalness: 0.7, roughness: 0.3 })); pend.position.set(0.5, 2.35, 0.5); g.add(pend);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), basic(col('#ffe0b0'))); bulb.position.set(0.5, 2.25, 0.5); g.add(bulb);
  // terraza al otro lado del vidrio: tarima, barandilla de vidrio, macetas, mesa y silla
  box(g, woodMat, GX, 7.5, -0.2, 0.0, RZ0 - 1, RZ1);
  for (let x = GX + 0.3; x < 7.5; x += 0.2) box(g, darkMat, x, x + 0.015, 0.0, 0.004, RZ0 - 1, RZ1);
  box(g, glassMat, 7.2, 7.24, 0, 1.05, RZ0 - 1, RZ1).renderOrder = 1; box(g, metalMat, 7.18, 7.26, 1.05, 1.1, RZ0 - 1, RZ1);
  for (const z of [-2.4, 2.8]) { const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.5, 14), new THREE.MeshStandardMaterial({ color: col('#6a6a70'), roughness: 0.7 })); p2.position.set(6.6, 0.25, z); g.add(p2);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), new THREE.MeshStandardMaterial({ color: col('#3a5a34'), roughness: 0.9 })); bush.position.set(6.6, 0.82, z); g.add(bush); }
  const city = []; { const r = mulberry32(20 + k);
    for (let i = 0; i < 70; i++) { const x = 16 + r() * 70, z = -40 + r() * 60, w = 3 + r() * 6, h = 6 + r() * 30;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshStandardMaterial({ map: cityWin(30 + i), color: col('#8890a8'), roughness: 0.6, emissive: col('#ffc880'), emissiveMap: cityWin(30 + i, true), emissiveIntensity: 0.9 })); m.position.set(x, h / 2 - 6, z); g.add(m); city.push(m); } }
  const ck = document.createElement('canvas'); ck.width = 512; ck.height = 160; const ckTex = new THREE.CanvasTexture(ck); ckTex.colorSpace = THREE.SRGBColorSpace;
  box(g, darkMat, 1.0, 1.82, 2.3, 2.62, RZ0, RZ0 + 0.05);
  const clock = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.26), basic(col('#ffffff'), { map: ckTex })); clock.position.set(1.41, 2.46, RZ0 + 0.052); g.add(clock);
  R.push({ g, pivot, btn, scr, bulb, city, win, ck, ckTex, lastClock: '' });
}
function DORZ0() { return DOORZ[0] - 0.06; }
const WIN_CACHE = {};
function cityWin(seed, emis = false) {
  const key = seed + (emis ? 'e' : ''); if (WIN_CACHE[key]) return WIN_CACHE[key];
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), r = mulberry32(seed);
  g.fillStyle = emis ? '#000' : '#3a3e50'; g.fillRect(0, 0, 64, 128);
  for (let y = 4; y < 124; y += 8) for (let x = 4; x < 60; x += 8) if (r() < 0.4) { g.fillStyle = emis ? '#ffcf88' : '#c8b890'; g.fillRect(x, y, 4, 5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; WIN_CACHE[key] = t; return t;
}
buildRoom(OX[0], 0); buildRoom(OX[1], 1);
// silla y mesita de la terraza (solo la de abajo la usa; la de arriba queda vacía en la oscuridad)
const SEAT_Y = 0.37, TCH = { x: OX[1] + 5.0, z: -1.3 }, TBL = { x: TCH.x + 0.5, z: TCH.z - 0.45, y: 0.56 };
const tChair = new THREE.Group(); world.add(tChair);
box(tChair, woodMat, TCH.x - 0.25, TCH.x + 0.22, SEAT_Y - 0.045, SEAT_Y, TCH.z - 0.24, TCH.z + 0.24);
for (const [dx, dz] of [[-0.22, -0.2], [0.19, -0.2], [-0.22, 0.2], [0.19, 0.2]]) box(tChair, metalMat, TCH.x + dx - 0.02, TCH.x + dx + 0.02, 0, SEAT_Y - 0.045, TCH.z + dz - 0.02, TCH.z + dz + 0.02);
for (const dz of [-0.2, 0.2]) box(tChair, metalMat, TCH.x - 0.27, TCH.x - 0.23, SEAT_Y, 0.95, TCH.z + dz - 0.02, TCH.z + dz + 0.02);
for (const y of [0.62, 0.8]) box(tChair, woodMat, TCH.x - 0.27, TCH.x - 0.24, y, y + 0.08, TCH.z - 0.21, TCH.z + 0.21);
{ const top = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 24), woodMat); top.position.set(TBL.x, TBL.y - 0.015, TBL.z); tChair.add(top);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, TBL.y - 0.03, 8), metalMat); leg.position.set(TBL.x, (TBL.y - 0.03) / 2, TBL.z); tChair.add(leg);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.025, 20), metalMat); foot.position.set(TBL.x, 0.012, TBL.z); tChair.add(foot);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.01, 20), new THREE.MeshStandardMaterial({ color: col('#e8e4dc'), roughness: 0.4 })); plate.position.set(TBL.x + 0.02, TBL.y + 0.005, TBL.z + 0.08); tChair.add(plate);
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.14), new THREE.MeshStandardMaterial({ color: col('#6a3a2a'), roughness: 0.7 })); book.position.set(TBL.x - 0.08, TBL.y + 0.015, TBL.z - 0.1); book.rotation.y = 0.4; tChair.add(book); }
const heroMug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.12, 18), new THREE.MeshStandardMaterial({ color: col('#1f4a6e'), roughness: 0.3, metalness: 0.1 })); tChair.add(heroMug);
{ const h = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 6, 12, Math.PI), heroMug.material); h.rotation.z = -Math.PI / 2; h.position.set(0.055, 0, 0); heroMug.add(h);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.053, 0.005, 6, 20), new THREE.MeshStandardMaterial({ color: col('#d8a050'), metalness: 0.8, roughness: 0.3 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.06; heroMug.add(rim);
  const cof = new THREE.Mesh(new THREE.CircleGeometry(0.048, 18), new THREE.MeshStandardMaterial({ color: col('#2a1408'), roughness: 0.2 })); cof.rotation.x = -Math.PI / 2; cof.position.y = 0.05; heroMug.add(cof); }

// ------------------------------------------------------------------ cielo (noche / amanecer por pasada)
const sunDir = V3(0.75, 0.06, -0.66).normalize();
const skyMat = new THREE.ShaderMaterial({
  uniforms: { uSun: { value: sunDir }, uDawn: { value: 0 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uSun; uniform float uDawn; varying vec3 vD;
    void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0);
      vec3 night = mix(vec3(0.10, 0.13, 0.26), vec3(0.02, 0.03, 0.08), pow(h, 0.5));
      vec3 warm = mix(vec3(1.0, 0.6, 0.3), vec3(0.36, 0.3, 0.48), pow(h, 0.5));
      vec3 c = mix(night, warm, uDawn);
      float s = max(dot(d, uSun), 0.0);
      c += vec3(1.0, 0.72, 0.38) * (smoothstep(0.9975, 0.9988, s) * 1.8 + pow(s, 50.0) * 0.9 + pow(s, 7.0) * 0.35) * uDawn;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(450, 48, 24), skyMat); sky.renderOrder = -5; scene.add(sky);
// ------------------------------------------------------------------ luces (se ajustan en cada pasada)
const hemi = new THREE.HemisphereLight(col('#8ea6dc'), col('#1e1c24'), 1.4); scene.add(hemi);
const moonL = new THREE.DirectionalLight(col('#a8c6ff'), 0.8); moonL.position.set(30, 20, 20); scene.add(moonL);
const sunL = new THREE.DirectionalLight(col('#ffb070'), 0); sunL.position.set(60, 6, -50); scene.add(sunL);
const warmHemi = new THREE.HemisphereLight(col('#ffc890'), col('#4a3020'), 0); scene.add(warmHemi);
const L = OX.map((ox) => ({
  pend: (() => { const l = new THREE.PointLight(col('#ffd8a8'), 9, 7, 1.4); l.position.set(ox + 0.5, 2.1, 0.5); scene.add(l); return l; })(),
  desk: (() => { const l = new THREE.PointLight(col('#ffc070'), 3, 3, 1.5); l.position.set(ox - 1.6, 1.05, -1.4); scene.add(l); return l; })(),
  door: (() => { const l = new THREE.PointLight(col('#ffb050'), 6, 4.5, 1.4); l.position.set(ox + GX - 0.3, 1.5, 0); scene.add(l); return l; })(),
  ice: (() => { const l = new THREE.PointLight(col('#8ab0ff'), 6, 9, 1.3); l.position.set(ox - 1.0, 2.2, 3.5); scene.add(l); return l; })(),
  alarm: (() => { const l = new THREE.PointLight(col('#ff3a3a'), 0, 8, 1.3); l.position.set(ox + 0.5, 2.5, 1.5); scene.add(l); return l; })(),
}));

// ------------------------------------------------------------------ partículas
function points(n, size, map, order = 6) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  p.frustumCulled = false; p.renderOrder = order; scene.add(p); return p;
}
function seeds(n, s) { const r = mulberry32(s), a = []; for (let i = 0; i < n; i++) a.push({ a: r(), b: r(), c: r(), d: r(), e: r() }); return a; }
const DUST_N = 900, STEAM_N = 160, GOLD_N = 900, SPARK_N = 600;
const dustPts = [points(DUST_N, 0.025, DOT), points(DUST_N, 0.025, DOT)];
const steamPts = [points(STEAM_N, 0.09, SOFT), points(STEAM_N, 0.09, SOFT), points(STEAM_N, 0.07, SOFT)];
const goldPts = points(GOLD_N, 0.05, DOT), sparkPts = points(SPARK_N, 0.04, DOT);
const DUS = seeds(DUST_N, 71), STS = seeds(STEAM_N, 72), GDS = seeds(GOLD_N, 73);

// ------------------------------------------------------------------ planos de los personajes
function actorPlane(order, CW = 2048, SZ = 3.6) {
  const c = document.createElement('canvas'); c.width = c.height = CW;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = order; scene.add(m);
  return { c, g: c.getContext('2d'), tex, m, center: V3(0, 0, 0), CW, SZ, PXM: CW / SZ };
}
const PL = [actorPlane(4), actorPlane(4)];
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
// ------------------------------------------------------------------ proyección (por panel)
function project(v) { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, PANEL_Y0 + (1 - p.y) / 2 * PANEL_H, p.z]; }
const S = (v) => project(v);
const MPU = 1.8 / RIG_H;
function usePanel(k) { camera = k ? camB : camT; PANEL_Y0 = k ? STRIP[1] : 0; }

// ------------------------------------------------------------------ guion
let EV = null, SH = null, KICKS = [], ECG_TOP = [];
const T = { DROP: 7.0, END: 22, PRESS: 2.5, GAP: 6.55, SIP: 8.6, F1: 16.5 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.14) : 0);
const mix = mixP;
const PS = {
  stand: { lean: 1, head: -4, ua_l: 10, fa_l: 14, ua_r: -6, fa_r: 18, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  tense: { lean: 3, head: 8, ua_l: 4, fa_l: 34, ua_r: -2, fa_r: 26, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
  recoil: { lean: -10, head: -10, ua_l: -4, fa_l: 50, ua_r: -10, fa_r: 60, th_l: -9, sh_l: -5, th_r: 7, sh_r: 0 },
  inhale: { lean: -4, head: -14, ua_l: 16, fa_l: 16, ua_r: -10, fa_r: 16, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  exhale: { lean: 5, head: 6, ua_l: 8, fa_l: 12, ua_r: -4, fa_r: 14, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  walk: { lean: 4, head: -4, ua_l: 14, fa_l: 22, ua_r: -12, fa_r: 22, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  walkTense: { lean: 7, head: 14, ua_l: 6, fa_l: 40, ua_r: -4, fa_r: 36, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  sit: { lean: 5, head: -6, ua_l: 26, fa_l: 46, ua_r: 30, fa_r: 50, th_l: 84, sh_l: -84, th_r: 84, sh_r: -88 },
  sitPeace: { lean: -2, head: -12, ua_l: 26, fa_l: 46, ua_r: 30, fa_r: 50, th_l: 84, sh_l: -84, th_r: 84, sh_r: -88 },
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
const shiver = (p, t, a, ph) => { const q = { ...p }; const s = Math.sin(t * 41 + ph) * a + Math.sin(t * 59 + ph * 2) * a * 0.6; q.lean += s * 0.5; q.head += s * 0.6; q.fa_l += s * 1.2; q.fa_r += s * 1.4; return q; };

// ------------------------------------------------------------------ posiciones
const X0 = 1.8, XP = 0.8, STRIDE = 0.3, VB = 0.9;
const walkPh = (d) => d / STRIDE * Math.PI;
const BTNW = (k) => V3(OX[k] + BTN.x - 0.05, BTN.y, BTN.z);
// SOBREPENSAR: estira la mano y la retira; pasea de perfil; vuelve a la misma puerta
const REACH = [[0.3, 0.85], [1.35, 0.9], [2.45, 0.85], [9.3, 0.5], [13.2, 0.45], [18.6, 0.35]];
const RETRACT = REACH.map(([c]) => c + 0.62);
function reachTop(t) {
  let a = 0;
  for (const [c, m] of REACH) { const d = t - c; if (d < 0 || d > 0.85) continue; a = Math.max(a, d < 0.5 ? m * easeInOut(d / 0.5) : d < 0.62 ? m : m * (1 - easeOut((d - 0.62) / 0.2))); }
  return a;
}
const recoilTop = (t) => { let r = 0; for (const c of RETRACT) { const d = t - c; if (d >= 0 && d < 1.2) r = Math.max(r, Math.exp(-d / 0.35) * smooth(d / 0.06)); } return r; };
function topX(t) {
  if (t < 4.2) return X0;
  if (t < 5.45) return lerp(X0, XP, easeInOut(prog(t, 4.2, 5.45)));
  if (t < 5.7) return XP;
  if (t < 6.95) return lerp(XP, X0, easeInOut(prog(t, 5.7, 6.95)));
  return X0;
}
function topAt(t) {
  const x = topX(t), f = (t >= 4.1 && t < 5.58) ? -1 : 1;
  const r = { anchor: V3(OX[0] + x, 0, 0), facing: f, scale: 1, ik: [] };
  let p;
  const fear = t < 3.5 ? 0.5 + 0.5 * smooth(prog(t, 0.3, 3.4)) : 1;
  if (t < 3.5 || t >= 6.95) {
    p = mix(PS.stand, PS.tense, t < 3.5 ? 0.4 + 0.6 * fear : 1);
    p = mix(p, PS.recoil, recoilTop(t));
    const cl = t >= 6.95 ? smooth(prog(t, 10.4, 10.9)) * (1 - smooth(prog(t, 12.1, 12.6))) : 0;       // se agarra la cabeza
    p.lean += 6 * cl; p.head += 14 * cl;
    r.ik.push({ side: 'r', target: BTNW(0), amt: reachTop(t) });
    if (cl > 0.01) {
      r.ik.push({ side: 'l', target: (J) => [J.head[0] - J.k * 14 * f, J.head[1] - J.k * 22], amt: cl });
      r.ik.push({ side: 'r', target: (J) => [J.head[0] + J.k * 16 * f, J.head[1] - J.k * 10], amt: cl });
    }
    if (t >= 16.5) { p.head += 10 * smooth(prog(t, 16.5, 17.5)); p.lean += 3 * smooth(prog(t, 16.5, 17.5)); }
  } else if (t < 4.2) {
    // mira su mano temblar
    p = mix(PS.tense, { ...PS.tense, head: 30, lean: 8 }, smooth(prog(t, 3.5, 3.75)));
    const a = smooth(prog(t, 3.5, 3.8)) * (1 - smooth(prog(t, 4.0, 4.2))), tr = Math.sin(t * 47) * 3 + Math.sin(t * 61) * 2;
    r.ik.push({ side: 'r', target: (J) => [J.head[0] + J.k * (62 + tr) * f, J.head[1] + J.k * (46 + tr)], amt: a });
  } else {
    const moving = (t < 5.45) ? prog(t, 4.2, 5.45) : prog(t, 5.7, 6.95);
    const amp = (t < 5.45 || t >= 5.7) ? 20 * Math.sin(Math.PI * moving) : 0;
    p = walk(PS.walkTense, walkPh(Math.abs(x - X0)), amp, 1.25, 0.5);
    if (t >= 5.45 && t < 5.7) p = mix(PS.walkTense, PS.tense, 0.5);
  }
  p = shiver(p, t, (t < 3.5 ? 0.6 + 0.8 * fear : t < 7 ? 1.6 : 1.8 + 0.5 * smooth(prog(t, 16.5, 19))), 0.3);
  r.pose = breathe(p, t, 1.4, 0.2);
  return r;
}
// ACTUAR: respira hondo, presiona EMPEZAR a los 2.5 s, cruza de perfil y se sienta en la terraza
const pressAmt = (t) => smooth(prog(t, 2.18, 2.48)) * (1 - smooth(prog(t, 2.8, 3.15)));
function botX(t) { if (t < 3.5) return X0; const d = t - 3.5; return X0 + VB * (d - 0.25 * (1 - Math.exp(-d / 0.25))); }
const SIT = () => V3(TCH.x - 0.1, 0, TCH.z);
function botAt(t) {
  const r = { anchor: null, facing: 1, scale: 1, ik: [] };
  let p;
  if (t < T.DROP) {
    r.anchor = V3(OX[1] + botX(t), 0, 0);
    if (t < 3.5) {
      const br = Math.sin(Math.PI * 2 * prog(t, 0.2, 2.15) - Math.PI / 2) * 0.5 + 0.5;   // una inhalación profunda y su exhalación
      p = mix(PS.exhale, PS.inhale, t < 2.15 ? br : 0);
      p = mix(p, { ...PS.stand, lean: 7, head: -6 }, smooth(prog(t, 2.1, 2.4)) * (1 - smooth(prog(t, 2.9, 3.4))));
      r.ik.push({ side: 'r', target: BTNW(1), amt: pressAmt(t) });
      p = breathe(p, t, 0.8, 1.0);
    } else {
      const d = botX(t) - X0;
      p = walk(PS.walk, walkPh(d), 22 * smooth(prog(t, 3.5, 3.85)), 1.25, 0.85);
      p.head -= 4 * smooth(prog(t, 4.6, 5.2));
      p = breathe(p, t, 0.5, 1.0);
    }
  } else {
    r.anchor = SIT();
    p = mix(PS.sit, PS.sitPeace, smooth(prog(t, 10.0, 12.0)));
    p.head += 8 * smooth(prog(t, 8.3, 8.65)) * (1 - smooth(prog(t, 9.4, 9.9)));        // sorbo: inclina la cabeza
    p.head -= 6 * smooth(prog(t, 16.5, 19));
    p = breathe(p, t, 0.8, 1.0);
  }
  r.pose = p;
  return r;
}
function worldJoints(act) {
  const k = MPU * (act.scale || 1), J0 = joints(act.pose, k), fy = Math.max(J0.ft_l[1], J0.ft_r[1]), f = act.facing || 1, o = {};
  for (const key in J0) o[key] = V3(act.anchor.x + J0[key][0] * f, act.anchor.y + fy - J0[key][1], act.anchor.z);
  return o;
}
// taza del protagonista (abajo): plato -> mano -> sorbo -> mano -> plato
const MUG_TABLE = () => V3(TBL.x + 0.02, TBL.y + 0.065, TBL.z + 0.08);
function mugAt(t, JB) {
  const hold = JB.hip.clone().add(V3(0.3, 0.36, 0)), sip = JB.head.clone().add(V3(0.13, -0.08, 0)), tab = MUG_TABLE();
  let m = tab, tilt = 0;
  if (t < 7.65) m = tab;
  else if (t < 8.3) m = tab.clone().lerp(hold, easeInOut(prog(t, 7.65, 8.3))).add(V3(0, 0.06 * Math.sin(Math.PI * prog(t, 7.65, 8.3)), 0));
  else if (t < 9.6) { m = hold.clone().lerp(sip, easeInOut(prog(t, 8.3, 8.7)) * (1 - easeInOut(prog(t, 9.2, 9.6)))); tilt = 0.5 * smooth(prog(t, 8.55, 8.75)) * (1 - smooth(prog(t, 9.1, 9.3))); }
  else if (t < 13.3) m = hold;
  else m = hold.clone().lerp(tab, easeInOut(prog(t, 13.3, 13.8))).add(V3(0, 0.07 * Math.sin(Math.PI * prog(t, 13.3, 13.8)), 0));
  const handAmt = t < 13.8 ? 1 : 1 - smooth(prog(t, 13.85, 14.35));
  return { m, tilt, handAmt };
}

// ------------------------------------------------------------------ planos de los actores
const _fwd = V3(0, 0, 0), _ray = new THREE.Ray(), _pln = new THREE.Plane(), _hit = V3(0, 0, 0), _inv = new THREE.Matrix4();
function placePlane(pl, center) { pl.center = center.clone(); pl.m.position.copy(center); pl.m.quaternion.copy(camera.quaternion); pl.m.updateMatrixWorld(true); }
function toPl(pl, w) {
  _ray.origin.copy(camera.position); _ray.direction.copy(w).sub(camera.position).normalize();
  _pln.setFromNormalAndCoplanarPoint(camera.getWorldDirection(_fwd).clone().negate(), pl.center);
  if (!_ray.intersectPlane(_pln, _hit)) _hit.copy(w);
  const l = _hit.clone().applyMatrix4(_inv.copy(pl.m.matrixWorld).invert());
  return [(l.x / pl.SZ + 0.5) * pl.CW, (0.5 - l.y / pl.SZ) * pl.CW];
}
function drawOnPlane(pl, act, fr, seed, style, center) {
  placePlane(pl, center || act.anchor.clone().add(V3(0, 0.95, 0)));
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  const dA = camera.position.distanceTo(act.anchor), dP = camera.position.distanceTo(pl.center);
  const k = pl.PXM * MPU * (act.scale || 1) * (dP / Math.max(0.01, dA));
  const ik = (act.ik || []).filter((q) => (q.amt ?? 1) > 0.001).map((q) => ({ side: q.side, amt: q.amt ?? 1, target: typeof q.target === 'function' ? q.target : toPl(pl, q.target) }));
  const sx = S(act.anchor), sx2 = S(act.anchor.clone().add(V3(act.facing, 0, 0)));
  const fac = Math.abs(sx2[0] - sx[0]) < 8 ? act.facing : Math.sign(sx2[0] - sx[0]);
  const J = drawStick(toPl(pl, act.anchor.clone().add(V3(0, 0.012, 0))), k, act.pose, { seed: seed + fr * 7, anchorHip: false, facing: fac, ik, cracks: act.g || 0, ...style });
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  return J;
}

// ------------------------------------------------------------------ cámaras (siempre de perfil o 3/4: 45-90°, nunca desde atrás)
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
const VOFF = [-115, 110];                                          // desplaza el encuadre: arriba deja aire para el texto, abajo esquiva la UI
const CAM0 = { pos: V3(-0.3, 1.45, 4.4), tgt: V3(1.45, 1.0, -0.2), fov: 50 };
function camTop(t) {
  let pos, tgt, fov;
  if (t < T.DROP) { const u = smooth(prog(t, 0, 7)); pos = V3(lerp(-0.3, 0.0, u), 1.45, lerp(4.4, 4.2, u)); tgt = V3(lerp(1.45, 1.4, u), 1.0, -0.2); fov = 50; }
  else if (t < T.F1) { const u = easeInOut(prog(t, T.DROP, T.F1)); pos = V3(lerp(0.0, 0.5, u), lerp(1.45, 1.38, u), lerp(4.2, 3.45, u)); tgt = V3(lerp(1.4, 1.6, u), lerp(1.0, 1.05, u), lerp(-0.2, -0.1, u)); fov = lerp(50, 47, u); }
  else { const u = prog(t, T.F1, T.END); pos = V3(lerp(0.5, 0.95, u), lerp(1.38, 1.3, u), lerp(3.45, 2.95, u)); tgt = V3(lerp(1.6, 1.72, u), lerp(1.05, 1.1, u), lerp(-0.1, 0, u)); fov = 47; }
  pos.x += OX[0]; tgt.x += OX[0];
  return { pos, tgt, fov };
}
function camBot(t) {
  let pos, tgt, fov;
  if (t < 3.4) { const u = smooth(prog(t, 0, 7)); pos = V3(OX[1] + lerp(-0.3, 0.0, u), 1.45, lerp(4.4, 4.2, u)); tgt = V3(OX[1] + lerp(1.45, 1.4, u), 1.0, -0.2); fov = 50; }
  else if (t < T.DROP) {
    const u = easeInOut(prog(t, 3.4, 6.95)), c0 = camBot(3.399), hx = OX[1] + botX(t);
    pos = c0.pos.clone().lerp(V3(OX[1] + 2.0, 1.4, 4.0), u); tgt = c0.tgt.clone().lerp(V3(hx + 0.1, 1.0, -0.3), smooth(prog(t, 3.4, 4.6))); fov = lerp(50, 48, u);
  } else {
    const u = prog(t, T.DROP, T.END), v = easeInOut(prog(t, T.F1, T.END));
    pos = V3(TCH.x - lerp(1.55, 1.4, u) + 0.3 * v, lerp(1.08, 1.04, u), TCH.z + lerp(3.7, 3.5, u) - 0.5 * v);
    tgt = V3(TCH.x + 0.55 + 0.15 * v, 0.74, TCH.z - 0.5); fov = 48;
  }
  return { pos, tgt, fov };
}
function applyCam(cam, c, t, k, voff) {
  const sc = Math.max(1, c.pos.distanceTo(c.tgt) / 6);
  cam.position.copy(c.pos); cam.position.x += n1(t + k * 3) * 0.05 * sc; cam.position.y += n2(t + k * 3) * 0.04 * sc;
  const punch = 0.008 * beatPulse(t) + (k === 1 ? 0.03 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.3) : 0) : 0);
  cam.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  cam.setViewOffset(W, PANEL_H, 0, voff, W, PANEL_H);
  cam.updateProjectionMatrix(); cam.lookAt(c.tgt); cam.updateMatrixWorld();
}

// ------------------------------------------------------------------ ECG
const gs = (x, s) => Math.exp(-0.5 * (x / s) * (x / s));
const pqrst = (d, a) => a * (0.1 * gs(d + 0.12, 0.022) - 0.14 * gs(d + 0.014, 0.006) + gs(d, 0.0075) - 0.32 * gs(d - 0.016, 0.007) + 0.22 * gs(d - 0.17, 0.04));
let BT = [], BB = [];
function buildBeats() {
  const r = mulberry32(404);
  BT = [];
  for (const b of ECG_TOP) if (b < T.GAP) BT.push({ t: b, a: 0.62 + 0.25 * r() + 0.25 * smooth(prog(b, 0, 6)) });
  for (const c of RETRACT) BT.push({ t: c + 0.04, a: 1.25 });
  BT.push({ t: 6.72, a: 0.9 });
  for (let i = 0; i < KICKS.length; i++) {
    BT.push({ t: KICKS[i], a: 1.05 + 0.3 * r() });
    const nx = KICKS[i + 1] ?? T.END + 0.3;
    if (nx - KICKS[i] > 0.3) BT.push({ t: (KICKS[i] + nx) / 2 + (r() - 0.5) * 0.04, a: 0.7 + 0.35 * r() });
  }
  BB = [{ t: 0.3, a: 0.5 }, { t: 1.12, a: 0.55 }, { t: 1.94, a: 0.55 }, { t: T.PRESS + 0.02, a: 1.9 }];
  [[3.35, 0.5], [4.3, 0.36], [5.25, 0.26], [6.2, 0.18], [6.57, 0.42]].forEach(([t, a]) => BB.push({ t, a }));
  KICKS.forEach((k, i) => { if (i % 3 === 0) BB.push({ t: k, a: 0.16 }); });
}
function sumBeats(list, tx) { let v = 0; for (const b of list) { const d = tx - b.t; if (d > -0.2 && d < 0.4) v += pqrst(d, b.a); } return v; }
function ecgTop(tx) {
  const post = tx >= T.DROP ? 1 : 0;
  return sumBeats(BT, tx) + 0.04 * Math.sin(tx * 37) + 0.03 * Math.sin(tx * 71 + 1) + (0.05 + 0.06 * post) * Math.sin(tx * 53 + Math.sin(tx * 7) * 3) + 0.08 * Math.sin(tx * 2.1) * post;
}
function ecgBot(tx) {
  const calm = smooth(prog(tx, 3.0, 6.5));
  return sumBeats(BB, tx) + (0.03 * (1 - calm)) * Math.sin(tx * 41) + 0.06 * calm * Math.sin(tx * 2 * Math.PI * 0.32);
}
function bpmTop(t) { const j = Math.sin(t * 7) * 2 + Math.sin(t * 13) * 2; return Math.round((t < 3.5 ? lerp(96, 128, t / 3.5) : t < 7 ? lerp(128, 152, prog(t, 3.5, 7)) : lerp(165, 189, prog(t, 7, 22))) + j); }
function bpmBot(t) { if (t < 2.5) return Math.round(74 + Math.sin(t * 3)); if (t < 3.2) return Math.round(lerp(74, 118, prog(t, 2.5, 2.62))); return Math.round(lerp(118, 62, smooth(prog(t, 3.2, 6.6))) - (t > 7 ? 2 : 0) + Math.sin(t * 1.3)); }
const WIN = 3.2, GAPX = 38;
function ecgLane(fn, t, yc, amp, base, hot, glowA, hotTh) {
  const headX = ((t % WIN) / WIN) * W;
  const pts = [];
  for (let x = 0; x <= W; x += 1.5) {
    if (x > headX && x < headX + GAPX) { pts.push(null); continue; }
    const tx = x <= headX ? t - (headX - x) / W * WIN : t - WIN + (x - headX) / W * WIN;
    if (tx < 0) { pts.push(null); continue; }
    const age = (t - tx) / WIN;
    pts.push([x, yc - clamp(fn(tx), -1.25, 1.25) * amp, age, fn(tx)]);
  }
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const stroke = (color, wdt, blur, filter) => {
    ctx.strokeStyle = color; ctx.lineWidth = wdt; ctx.shadowColor = color; ctx.shadowBlur = blur;
    for (let pass = 0; pass < 4; pass++) {
      ctx.globalAlpha = [1, 0.75, 0.5, 0.3][pass];
      ctx.beginPath(); let pen = false;
      for (const p of pts) {
        if (!p || Math.min(3, Math.floor(p[2] * 4)) !== pass || (filter && !filter(p))) { pen = false; continue; }
        if (!pen) { ctx.moveTo(p[0], p[1]); pen = true; } else ctx.lineTo(p[0], p[1]);
      }
      ctx.stroke();
    }
  };
  stroke(base, 4, 14 * glowA, null);
  if (hot) stroke(hot, 4.5, 18 * glowA, (p) => Math.abs(p[3]) > hotTh);
  // cabezal de escritura
  const hp = pts[Math.floor(headX / 1.5)] || pts[Math.max(0, Math.floor(headX / 1.5) - 1)];
  if (hp) { ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.shadowColor = hot || base; ctx.shadowBlur = 26; ctx.beginPath(); ctx.arc(hp[0], hp[1], 6, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
let TAG_A = 1;
function drawStrip(t, kp) {
  const [y0, y1] = STRIP, post = t >= T.DROP;
  ctx.save();
  const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#07080e'); g.addColorStop(0.5, '#0b0c14'); g.addColorStop(1, '#07080e');
  ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0);
  ctx.strokeStyle = 'rgba(255,190,110,0.06)'; ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 36) { ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); }
  for (let y = y0 + 10; y <= y1; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,190,110,0.18)'; ctx.fillRect(0, (y0 + y1) / 2 - 1, W, 2);
  // bordes kintsugi
  ctx.shadowColor = 'rgba(255,190,100,0.9)'; ctx.shadowBlur = 10 + 14 * kp;
  ctx.fillStyle = `rgba(255,${196 + 30 * kp},${120 + 60 * kp},0.95)`; ctx.fillRect(0, y0, W, 3); ctx.fillRect(0, y1 - 3, W, 3);
  ctx.restore();
  // carriles
  const red = smooth(prog(t, 6.9, 7.6));
  ctx.save(); ctx.beginPath(); ctx.rect(0, y0 + 4, W, 94); ctx.clip();
  ecgLane(ecgTop, t, y0 + 58, 36, red > 0.5 ? '#ff5a6a' : '#5cb8ff', red > 0.5 ? '#ffd0d4' : '#ff3048', 1 + 0.5 * kp, 0.42);
  ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(0, y0 + 102, W, 94); ctx.clip();
  ecgLane(ecgBot, t, y0 + 160, 34, '#ffc25a', null, 0.9 + 0.6 * kp, 9);
  ctx.restore();
  // rótulos (dentro de la zona segura)
  ctx.save(); ctx.globalAlpha = TAG_A; ctx.font = `800 22px ${FONT}`; ctx.letterSpacing = '3px'; ctx.textBaseline = 'middle';
  const tag = (txt, x, y, color, align) => { ctx.textAlign = align; const w = ctx.measureText(txt).width; const bx = align === 'left' ? x - 8 : x - w - 8; ctx.fillStyle = 'rgba(6,6,10,0.8)'; rrect(ctx, bx, y - 16, w + 16, 32, 8); ctx.fill(); ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 8; ctx.fillText(txt, x, y + 1); ctx.shadowBlur = 0; };
  const blink = post ? (Math.floor(t * 4) % 2 ? 1 : 0.55) : 1;
  tag('ESTRÉS', SAFE.left + 8, y0 + 22, red > 0.5 ? `rgba(255,110,120,${blink})` : '#8cc8ff', 'left');
  tag(`${bpmTop(t)} LPM`, W - SAFE.right - 8, y0 + 22, red > 0.5 ? '#ff7a86' : '#8cc8ff', 'right');
  tag('ESTRÉS', SAFE.left + 8, y1 - 22, '#ffcf80', 'left');
  tag(`${bpmBot(t)} LPM`, W - SAFE.right - 8, y1 - 22, '#ffcf80', 'right');
  ctx.restore();
}

// ------------------------------------------------------------------ partículas
let SPB = [], SPK = [];
function buildSparks() {
  const r = mulberry32(2031); SPK = [];
  for (const b of SPB) for (let i = 0; i < b.n && SPK.length < SPARK_N; i++) {
    const a = r() * Math.PI * 2, el = (r() - 0.2) * Math.PI * 0.8, sp = b.sp * (0.35 + r() * 0.9);
    SPK.push({ b, vx: -Math.abs(Math.cos(a)) * Math.cos(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp * 0.6, vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
}
function steamAt(pts, src, t, on, v0 = 0.05) {
  const a = pts.geometry.attributes.position, c = pts.geometry.attributes.color;
  for (let i = 0; i < STEAM_N; i++) {
    const s = STS[i], life = 1.6 + s.a, u = ((t * 0.55 + s.b * life) % life) / life;
    if (!on || !src) { a.setXYZ(i, 0, -999, 0); c.setXYZ(i, 0, 0, 0); continue; }
    a.setXYZ(i, src.x + Math.sin(u * 7 + s.c * 6) * 0.03 * (0.3 + u), src.y + 0.05 + u * 0.38, src.z + Math.cos(u * 5 + s.d * 6) * 0.02);
    const v = v0 * Math.sin(Math.PI * u) * (0.6 + 0.4 * s.e);
    c.setXYZ(i, v, v, v * 1.05);
  }
  a.needsUpdate = true; c.needsUpdate = true;
}
function dustAt(k, t, kp, warm) {
  const pts = dustPts[k], a = pts.geometry.attributes.position, c = pts.geometry.attributes.color;
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i], x = OX[k] - 3.2 + s.a * 5.5, z = RZ0 + 0.2 + s.b * 6.0, y = 0.1 + ((s.c * 2.8 + t * (0.03 + 0.05 * s.d) * (k === 0 ? 1 + 1.2 * smooth(prog(t, 7, 9)) : 1)) % 2.8);
    a.setXYZ(i, x + Math.sin(t * 0.4 + s.e * 9) * 0.1, y, z);
    const inBeam = Math.exp(-Math.pow(z / 0.9, 2)) * smooth(prog(x - OX[k], 0.5, 2.4));
    const v = (0.12 + 0.16 * s.e) * (1 + 1.4 * inBeam);
    c.setXYZ(i, v * lerp(0.62, 1.0, warm), v * 0.74, v * lerp(1.0, 0.36, warm));
  }
  a.needsUpdate = true; c.needsUpdate = true;
}
function goldAt(t, kp) {
  const a = goldPts.geometry.attributes.position, c = goldPts.geometry.attributes.color, on = t >= T.DROP;
  for (let i = 0; i < GOLD_N; i++) {
    const s = GDS[i], x = TCH.x - 2.4 + s.a * 6 + Math.sin(t * 0.5 + s.e * 7) * 0.15, y = 0.05 + ((s.b * 3 + t * (0.06 + 0.1 * s.c)) % 3), z = TCH.z - 2.5 + s.d * 4.2;
    a.setXYZ(i, x, y, z);
    const v = on ? (0.18 + 0.3 * s.e) * (0.7 + 0.3 * Math.sin(t * 2 + s.a * 20)) * (1 + 0.6 * kp) : 0;
    c.setXYZ(i, v, v * 0.7, v * 0.32);
  }
  a.needsUpdate = true; c.needsUpdate = true;
}
function sparksAt(t) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt = s ? t - s.b.t : -1;
    if (!s || !(dt >= 0 && dt < s.life)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    pa.setXYZ(i, s.b.pos.x + s.vx * dt, s.b.pos.y + s.vy * dt - 0.5 * dt * dt, s.b.pos.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * 1.3;
    ca.setXYZ(i, v, v * 0.72, v * 0.32);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
}

// ------------------------------------------------------------------ 2D
function halo(x, y, r, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${Math.min(1, a)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function vignetteP(y0, h, a, rgb = '2,2,3') {
  const rg = ctx.createRadialGradient(W / 2, y0 + h / 2, h * 0.35, W / 2, y0 + h / 2, h * 0.95);
  rg.addColorStop(0, `rgba(${rgb},0)`); rg.addColorStop(1, `rgba(${rgb},${a})`);
  ctx.fillStyle = rg; ctx.fillRect(0, y0, W, h);
}
function godRays(x, y, a, t, y0, h) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const r = mulberry32(77), L = 1600;
  for (let i = 0; i < 22; i++) {
    const th = i / 22 * Math.PI * 2 + (r() - 0.5) * 0.2 + t * 0.012, wd = 0.03 + r() * 0.07, op = (0.04 + r() * 0.08) * (0.75 + 0.25 * Math.sin(t * 0.8 + i));
    const g = ctx.createRadialGradient(x, y, 0, x, y, L);
    g.addColorStop(0, `rgba(255,196,120,${op * a})`); g.addColorStop(0.5, `rgba(255,170,90,${op * a * 0.35})`); g.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(th - wd) * L, y + Math.sin(th - wd) * L); ctx.lineTo(x + Math.cos(th + wd) * L, y + Math.sin(th + wd) * L); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LABEL_BOXES = [];
function label(txt, x, y, a, rgb, size = 40, align = 'center') {
  if (a <= 0.01) return;
  ctx.save(); ctx.font = `800 ${size}px ${FONT}`; ctx.letterSpacing = '3px';
  const tw = ctx.measureText(txt).width, pw = tw + 44, ph = size + 26;
  const px = align === 'left' ? x + pw / 2 : align === 'right' ? x - pw / 2 : x;
  const cx = clamp(px, SAFE.left + pw / 2, W - SAFE.right - pw / 2), cy = clamp(y, SAFE.top + ph / 2, H - SAFE.bottom - ph / 2);
  LABEL_BOXES.push({ txt, x0: cx - pw / 2, x1: cx + pw / 2, y0: cy - ph / 2, y1: cy + ph / 2 });
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(6,6,10,0.78)'; rrect(ctx, cx - pw / 2, cy - ph / 2, pw, ph, ph / 2); ctx.fill();
  ctx.strokeStyle = `rgba(${rgb},0.9)`; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = `rgba(${rgb},0.8)`; ctx.shadowBlur = 14;
  ctx.fillStyle = `rgb(${rgb})`; ctx.fillText(txt, cx, cy + 2);
  ctx.restore();
}
const pad2 = (n) => String(Math.floor(n)).padStart(2, '0');
const fmtClock = (s) => `${pad2(s / 60)}:${pad2(s % 60)}`;
function clockTop(t) {
  if (t < 3.5) return lerp(0, 8, t / 3.5);
  if (t < 6.95) return lerp(8, 14, prog(t, 3.5, 6.95));
  if (t < T.DROP) return 14;
  if (t < 11.75) return lerp(60, 180, prog(t, T.DROP, 11.75));
  if (t < T.F1) return lerp(180, 360, prog(t, 11.75, T.F1));
  return lerp(360, 600, prog(t, T.F1, T.END));
}
const clockBot = (t) => Math.min(22, t);
function drawClock(r, str, color) {
  const key = str + color; if (r.lastClock === key) return;
  const g = r.ck.getContext('2d'); g.fillStyle = '#050506'; g.fillRect(0, 0, 512, 160);
  g.font = '700 118px "DejaVu Sans Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillText('88:88', 256, 86);
  g.shadowColor = color; g.shadowBlur = 24; g.fillStyle = color; g.fillText(str, 256, 86);
  r.ckTex.needsUpdate = true; r.lastClock = key;
}
function hudClock(str, x, y, rgb, a = 1) {
  ctx.save(); ctx.font = `700 40px "DejaVu Sans Mono", monospace`;
  const tw = ctx.measureText(str).width, pw = tw + 74, ph = 62;
  const cx = clamp(x - pw / 2, SAFE.left + pw / 2, W - SAFE.right - pw / 2), cy = clamp(y, SAFE.top + ph / 2, H - SAFE.bottom - ph / 2);
  LABEL_BOXES.push({ txt: str, x0: cx - pw / 2, x1: cx + pw / 2, y0: cy - ph / 2, y1: cy + ph / 2 });
  ctx.globalAlpha = a; ctx.fillStyle = 'rgba(6,6,10,0.8)'; rrect(ctx, cx - pw / 2, cy - ph / 2, pw, ph, 12); ctx.fill();
  ctx.strokeStyle = `rgba(${rgb},0.7)`; ctx.lineWidth = 2; ctx.stroke();
  // icono de reloj
  const ix = cx - pw / 2 + 28; ctx.strokeStyle = `rgb(${rgb})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ix, cy, 12, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ix, cy); ctx.lineTo(ix, cy - 8); ctx.moveTo(ix, cy); ctx.lineTo(ix + 6, cy + 3); ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.shadowColor = `rgba(${rgb},0.9)`; ctx.shadowBlur = 12; ctx.fillStyle = `rgb(${rgb})`; ctx.fillText(str, ix + 22, cy + 2);
  ctx.restore();
}
function sweat(t, headS, hr, f) {
  if (t < 3.55) return;
  const r = mulberry32(55);
  for (let i = 0; i < 70; i++) {
    const t0 = 3.55 + i * 0.27 + r() * 0.12, side = r() < 0.6 ? 1 : -1, ox = (0.55 + 0.45 * r()) * side, life = 0.75;
    const dt = t - t0; if (dt < 0 || dt > life) continue;
    const x = headS[0] + ox * hr * f, y = headS[1] - hr * (0.1 + 0.4 * r()) + 900 * dt * dt + hr * 0.6 * dt, a = smooth(dt / 0.08) * (1 - smooth(prog(dt, life * 0.6, life))), s = hr * 0.16;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(190,225,255,0.95)'; ctx.shadowColor = 'rgba(140,200,255,0.9)'; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.moveTo(x, y - s * 1.8); ctx.quadraticCurveTo(x + s, y, x, y + s); ctx.quadraticCurveTo(x - s, y, x, y - s * 1.8); ctx.fill(); ctx.restore();
  }
}

// ------------------------------------------------------------------ pasadas
const coldRim = { col: 'rgba(165,212,255,0.95)', dx: -1.5, dy: -1.6, wid: 1.8, blur: 4, a: 1 };
const goldRim = (dx) => ({ col: 'rgba(255,208,130,0.95)', dx, dy: -1.4, wid: 2.0, blur: 7, a: 1 });
function setLights(k, t, kp) {
  const post = t >= T.DROP, open = smooth(prog(t, 2.55, 3.4));
  for (let i = 0; i < 2; i++) for (const n in L[i]) L[i][n].intensity = 0;
  const l = L[k];
  if (k === 0) {
    const day = post ? 0.5 - 0.5 * Math.cos(2 * Math.PI * (t - T.DROP) / 2.6) : 0;
    l.pend.intensity = post ? 6 * (0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 7)) : 7; l.desk.intensity = 3; l.door.intensity = 6; l.ice.intensity = 6;
    l.alarm.intensity = post ? 3 + 9 * kp : 0;
    hemi.intensity = 1.1 + 0.5 * day; moonL.intensity = 0.7; sunL.intensity = 0.6 * day; warmHemi.intensity = 0.25 * day;
    skyMat.uniforms.uDawn.value = 0.75 * day;
    R[0].win.material.color.setScalar(0.8 + 1.2 * day);
    scene.fog = new THREE.FogExp2(col('#0e1424'), 0.03);
    renderer.toneMappingExposure = 1.05;
  } else if (!post) {
    l.pend.intensity = 7; l.desk.intensity = 3; l.door.intensity = 6 + 8 * open; l.ice.intensity = 6 * (1 - 0.5 * open);
    hemi.intensity = 1.1 - 0.3 * open; moonL.intensity = 0.7 * (1 - open); sunL.intensity = 0.4 + 1.8 * open; warmHemi.intensity = 0.15 + 0.7 * open;
    skyMat.uniforms.uDawn.value = 0.45 + 0.35 * open;
    R[1].win.material.color.setScalar(1);
    scene.fog = new THREE.FogExp2(col('#141a28').lerp(col('#3a2a20'), open), lerp(0.03, 0.02, open));
    renderer.toneMappingExposure = 1.05 + 0.1 * open;
  } else {
    hemi.intensity = 0.45; moonL.intensity = 0; sunL.intensity = 2.1 * (1 + 0.12 * kp); warmHemi.intensity = 1.0;
    skyMat.uniforms.uDawn.value = 0.82;
    scene.fog = new THREE.FogExp2(col('#c08a60'), 0.011);
    renderer.toneMappingExposure = 0.92 + 0.3 * Math.exp(-(t - T.DROP) / 0.35);
  }
}
function setVis(k, post) {
  R.forEach((r, i) => { r.g.visible = i === k; });
  tChair.visible = k === 1; PL[0].m.visible = k === 0; PL[1].m.visible = k === 1;
  dustPts[0].visible = k === 0; dustPts[1].visible = k === 1 && !post;
  steamPts[0].visible = k === 0; steamPts[1].visible = k === 1 && !post; steamPts[2].visible = k === 1 && post;
  goldPts.visible = k === 1 && post; sparkPts.visible = k === 1;
}
function glPass(k) {
  const y = k === 0 ? H - PANEL_H : 0;                // viewport de WebGL: origen abajo
  renderer.setScissorTest(true); renderer.setViewport(0, y, W, PANEL_H); renderer.setScissor(0, y, W, PANEL_H);
  renderer.render(scene, k === 0 ? camT : camB);
}

// ------------------------------------------------------------------ render
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t), post = t >= T.DROP;
  LABEL_BOXES.length = 0;
  // ---- utilería animada
  drawClock(R[0], fmtClock(clockTop(t)), post ? '#ff4a4a' : '#7ab8ff');
  drawClock(R[1], fmtClock(clockBot(t)), '#ffb24a');
  R[1].pivot.rotation.y = post ? 0 : THREE.MathUtils.degToRad(100) * easeInOut(prog(t, 2.55, 3.4));
  R[1].btn.position.x = GX - 0.06 + 0.018 * smooth(prog(t, 2.44, 2.5)) * (1 - smooth(prog(t, 2.75, 2.9)));
  R[0].btn.material.color.setRGB(1, 0.69, 0.31).multiplyScalar(0.7 + 0.3 * Math.sin(t * 3));
  R[1].btn.material.color.setRGB(1, 0.69, 0.31).multiplyScalar(1 + 1.5 * Math.exp(-Math.max(0, t - 2.5) / 0.3) * (t >= 2.45 ? 1 : 0));
  R[0].scr.material.color.set(post ? '#4a1a2a' : '#2a4a8a');
  // ================= panel de arriba: SOBREPENSAR
  usePanel(0); setVis(0, post); setLights(0, t, kp);
  applyCam(camT, camTop(t), t, 0, VOFF[0]);
  const A = topAt(tq), JA = worldJoints(A);
  drawOnPlane(PL[0], A, fr, 3, { color: '#d4dcec', back: '#9aa4b8', ink: '#0b0e16', glow: 'rgba(120,170,255,0.45)', rim: coldRim }, A.anchor.clone().add(V3(0, 0.95, 0.05)));
  dustAt(0, t, kp, 0); steamAt(steamPts[0], V3(OX[0] - 1.9, 0.88, -1.3), t, true);
  glPass(0);
  const topS = { door: S(V3(OX[0] + GX, 1.2, 0)), head: S(JA.head), hr: Math.abs(S(JA.head.clone().add(V3(0, 0.09, 0)))[1] - S(JA.head)[1]), f: S(JA.head.clone().add(V3(A.facing, 0, 0)))[0] > S(JA.head)[0] ? 1 : -1 };
  // ================= panel de abajo: ACTUAR
  usePanel(1); setVis(1, post); setLights(1, t, kp);
  applyCam(camB, camBot(t), t, 1, VOFF[1]);
  const B = botAt(tq), JB = worldJoints(B);
  const open = smooth(prog(t, 2.55, 3.4));
  B.g = post ? 1.35 + 0.35 * kp : t < 2.5 ? 0.35 + 1.25 * smooth(prog(t, 0.2, 2.3)) : 1.6 - 0.3 * smooth(prog(t, 3, 6));
  let bCenter = B.anchor.clone().add(V3(0, 0.95, 0.05));
  if (post) {
    const mg = mugAt(tq, JB);
    heroMug.position.copy(mg.m); heroMug.rotation.set(0, Math.PI, -mg.tilt);
    const held = mg.handAmt > 0.5;                                     // en la mano: delante del brazo; en la mesa (detrás de él): oclusión normal
    heroMug.traverse((o) => { if (o.material) { o.material.transparent = held; o.material.needsUpdate = true; } o.renderOrder = held ? 5 : 0; });
    B.ik.push({ side: 'r', target: mg.m.clone().add(V3(-0.07, -0.005, 0)), amt: mg.handAmt });
    const toCam = camB.position.clone().sub(B.anchor).setY(0).normalize();
    bCenter = B.anchor.clone().add(V3(0, 0.62, 0)).add(toCam.multiplyScalar(0.62));       // pull hacia cámara: la silla nunca corta al personaje
  } else heroMug.position.set(0, -50, 0);
  const smile = smooth(prog(t, 9.9, 10.8));
  const sunS = S(V3(0, 0, 0).add(sunDir.clone().multiplyScalar(400)).add(camB.position));
  const rimDx = post ? (sunS[0] > S(B.anchor)[0] ? 1.6 : -1.6) : 1.6;
  drawOnPlane(PL[1], B, fr, 1, {
    rim: post || open > 0.3 ? goldRim(rimDx) : coldRim, glow: post ? 'rgba(255,190,100,0.55)' : 'rgba(255,180,90,0.32)',
    post: smile > 0.01 ? (J, k, f) => { J = { ...J, hr: SEG.head * k }; ctx.save(); ctx.globalAlpha = smile; ctx.strokeStyle = '#3a1e08'; ctx.lineWidth = J.hr * 0.13; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(J.head[0] + f * J.hr * 0.42, J.head[1] + J.hr * 0.12, J.hr * 0.32, f > 0 ? 0.35 : Math.PI - 1.45, f > 0 ? 1.45 : Math.PI - 0.35); ctx.stroke(); ctx.restore(); } : null,
  }, bCenter);
  dustAt(1, t, kp, open); steamAt(steamPts[1], V3(OX[1] - 1.9, 0.88, -1.3), t, !post); steamAt(steamPts[2], post ? heroMug.position.clone().add(V3(0, 0.02, 0)) : null, t, post, 0.06);
  goldAt(t, kp); sparksAt(t);
  glPass(1);
  const botS = { door: S(V3(OX[1] + GX, 1.2, 0)), btn: S(BTNW(1)), sun: sunS, chest: S(JB.sh.clone().lerp(JB.hip, 0.35)) };
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  // ---- panel de arriba
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, PANEL_H); ctx.clip();
  if (topS.door[2] < 1) halo(topS.door[0], topS.door[1], 380, '255,180,100', 0.28);
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = post ? 'rgb(200,196,232)' : 'rgb(186,204,240)'; ctx.fillRect(0, 0, W, PANEL_H);
  ctx.globalCompositeOperation = 'source-over';
  sweat(t, topS.head, topS.hr, topS.f);
  vignetteP(0, PANEL_H, 0.6);
  if (post) vignetteP(0, PANEL_H, (0.22 + 0.3 * kp) * smooth(prog(t, 7, 8)), '150,10,20');
  ctx.restore();
  // ---- panel de abajo
  ctx.save(); ctx.beginPath(); ctx.rect(0, STRIP[1], W, PANEL_H); ctx.clip();
  if (!post) {
    if (botS.door[2] < 1) halo(botS.door[0], botS.door[1], 380 + 200 * open, '255,180,100', 0.28 + 0.2 * open);
    const pf = t >= 2.48 ? Math.exp(-(t - 2.48) / 0.25) : 0;
    if (pf > 0.01) halo(botS.btn[0], botS.btn[1], 260, '255,200,120', 0.9 * pf);
    if (open > 0.3 && sunS[2] < 1) halo(sunS[0], sunS[1], 520, '255,170,90', 0.3 * open);
  } else {
    if (sunS[2] < 1) { godRays(sunS[0], sunS[1], 0.9, t); halo(sunS[0], sunS[1], 620, '255,190,110', 0.45); }
    halo(botS.chest[0], botS.chest[1], 130 + 40 * kp, '255,180,80', 0.22);
  }
  ctx.globalCompositeOperation = 'multiply';
  const wg = post ? 1 : 0.6 * open;
  ctx.fillStyle = `rgb(${[lerp(186, 255, wg), lerp(204, 228, wg), lerp(240, 198, wg)].map(Math.round).join(',')})`; ctx.fillRect(0, STRIP[1], W, PANEL_H);
  ctx.globalCompositeOperation = 'source-over';
  const df = post ? Math.exp(-(t - T.DROP) / 0.35) : 0;
  if (df > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,206,130,${0.75 * df})`; ctx.fillRect(0, STRIP[1], W, PANEL_H); ctx.restore(); }
  if (t >= 6.93 && t < T.DROP) { ctx.fillStyle = 'rgba(255,214,150,0.85)'; ctx.fillRect(0, STRIP[1], W, PANEL_H); }
  vignetteP(STRIP[1], PANEL_H, post ? 0.38 : 0.55);
  ctx.restore();
  // ---- franja ECG
  TAG_A = 1 - 0.85 * smooth(prog(t, SH.txt1 - 0.1, SH.txt1 + 0.2));
  drawStrip(t, kp);
  // ---- pills y relojes (clamp T2)
  label('SOBREPENSAR', SAFE.left, STRIP[0] - 46, 1, post ? '255,120,130' : '140,190,255', 32, 'left');
  hudClock(fmtClock(clockTop(t)), W - SAFE.right, STRIP[0] - 46, post ? '255,90,90' : '140,190,255');
  label('ACTUAR', SAFE.left, STRIP[1] + 46, 1, '255,206,120', 32, 'left');
  hudClock(fmtClock(clockBot(t)), W - SAFE.right, STRIP[1] + 46, '255,190,100');
  // ---- textos (degradado oscuro detrás: regla 2)
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.22, `rgba(5,3,3,${0.72 * a})`); g.addColorStop(0.78, `rgba(5,3,3,${0.72 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 4.25, 4.5)));
  band(215, 350, aIntro);
  caption('LA MISMA DECISIÓN.', 300, aIntro, '#e6eefb', 64);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.14)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.14));
  band(STRIP[0] - 30, STRIP[1] + 30, Math.max(a1, a2) * 0.55);
  caption('ACTUAR DUELE UN SEGUNDO.', 946, a1, '#fff1d6', 54, pop(SH.txt1));
  caption('DUDAR TE CONSUME TODA LA VIDA.', 1030, a2, '#ffcf73', 54, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__labels = LABEL_BOXES.slice();
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop; T.PRESS = EV.press; T.SIP = EV.sip; T.GAP = EV.gap[0];
  KICKS = SH.kicks.map((k) => k.t); ECG_TOP = EV.ecg_top;
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  for (const m of steamPts) { m.material.blending = THREE.NormalBlending; m.material.opacity = 0.0; }
  for (const m of steamPts) { m.material.blending = THREE.AdditiveBlending; m.material.opacity = 1; }
  buildBeats();
  SPB = [{ t: T.PRESS, pos: BTNW(1), n: 120, sp: 1.1, up: 0.5, life: 0.9 }];
  buildSparks();
  return { SH: { drop: SH.drop }, cross_door: +(3.5 + (GX - X0) / VB + 0.25).toFixed(2) };
};
window.__ready = true;
