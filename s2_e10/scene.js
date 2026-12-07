// S2 E10 (ES) - "LA SILLA QUE DEJASTE ATRÁS" (despedirte con gratitud de quien eras) - final de temporada 2, 100% original
// Cuarto pequeño y nostálgico en azul-gris. En una silla vieja está sentada la versión antigua, gris y encorvada, del
// protagonista (TU YO DE ANTES). El stickman kintsugi (HOY) camina hacia una puerta entreabierta de luz ámbar, pero
// la versión antigua le sostiene la mano; él se detiene y mira atrás. Vuelve un paso, se arrodilla a su altura, le pone
// la mano en el hombro e inclina la cabeza (gracias). En el drop (9.61 s) la versión antigua levanta la cabeza en paz y
// se disuelve en partículas doradas que entran en su pecho y encienden sus grietas; la silla queda vacía y en paz.
// Él se levanta, mira la silla una última vez y cruza la puerta hacia un amanecer ámbar inmenso.
// Three.js (cuarto, puerta, exterior, partículas, 30 fps) + stickmen 2D de tinta (12 fps) en planos 3D.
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
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 800);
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

// ------------------------------------------------------------------ el cuarto: x -3.2..3.6, z -2.5..8.8, techo 3.4 (la cámara está dentro)
const RX0 = -3.2, RX1 = 3.6, RZ0 = -2.5, RZ1 = 8.8, CEIL = 3.4;
const CHX = -0.2, CHZ = -0.2, HZ = 0.35;                         // silla (cadera de la versión antigua) / carril del héroe
const DOOR = { z0: -0.35, z1: 0.95, h: 2.45 };
function planksTex() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), r = mulberry32(3);
  for (let i = 0; i < 8; i++) { const b = 70 + r() * 30; g.fillStyle = `rgb(${b},${b * 0.78},${b * 0.6})`; g.fillRect(0, i * 128, 1024, 128);
    for (let k = 0; k < 60; k++) { g.strokeStyle = `rgba(30,20,12,${0.1 + r() * 0.15})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = i * 128 + r() * 128; g.moveTo(0, y); g.bezierCurveTo(300, y + (r() - 0.5) * 20, 700, y + (r() - 0.5) * 20, 1024, y + (r() - 0.5) * 10); g.stroke(); }
    g.fillStyle = 'rgba(15,10,6,0.9)'; g.fillRect(0, i * 128, 1024, 4); const s = r() * 1024; g.fillRect(s, i * 128, 4, 128); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const floorMat = new THREE.MeshStandardMaterial({ map: planksTex(), color: col('#b8b0a8'), roughness: 0.62, metalness: 0.05 });
floorMat.map.repeat.set(3, 5); floorMat.map.rotation = Math.PI / 2;
box(world, floorMat, RX0, RX1, -0.2, 0, RZ0, RZ1);
function wallpaperTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = mulberry32(4);
  g.fillStyle = '#5a6478'; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = 'rgba(120,132,156,0.35)'; g.fillRect(x, 0, 22, 512); g.fillStyle = 'rgba(40,46,60,0.25)'; g.fillRect(x + 40, 0, 4, 512); }
  for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(150,160,180,0.18)'; const x = (i % 8) * 64 + 32, y = Math.floor(i / 8) * 64 + 20; g.beginPath(); g.ellipse(x, y, 6, 10, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '20,20,30' : '200,200,210'},0.05)`; g.fillRect(r() * 512, r() * 512, 2, 2); }
  for (let i = 0; i < 8; i++) { const x = r() * 512, gr = g.createLinearGradient(x, 0, x, 512); gr.addColorStop(0, 'rgba(60,50,40,0.18)'); gr.addColorStop(1, 'rgba(60,50,40,0)'); g.fillStyle = gr; g.fillRect(x, 0, 18 + r() * 30, 512); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const wallMat = new THREE.MeshStandardMaterial({ map: wallpaperTex(), color: col('#c8d0e0'), roughness: 0.9 });
wallMat.map.repeat.set(4, 1.6);
const wainMat = new THREE.MeshStandardMaterial({ map: grainCanvas(6, [60, 52, 46], 256, 30), color: col('#8a8090'), roughness: 0.7 });
const trimMat = new THREE.MeshStandardMaterial({ color: col('#3a342e'), roughness: 0.6 });
box(world, wallMat, RX0, RX1, 0, CEIL, RZ0 - 0.2, RZ0);                                     // fondo
box(world, wallMat, RX0 - 0.2, RX0, 0, CEIL, RZ0, RZ1);                                     // izquierda
box(world, wallMat, RX0, RX1, 0, CEIL, RZ1, RZ1 + 0.2);                                     // frente (detrás de la cámara)
// derecha con el hueco de la puerta
box(world, wallMat, RX1, RX1 + 0.2, 0, CEIL, RZ0, DOOR.z0);
box(world, wallMat, RX1, RX1 + 0.2, 0, CEIL, DOOR.z1, RZ1);
box(world, wallMat, RX1, RX1 + 0.2, DOOR.h, CEIL, DOOR.z0, DOOR.z1);
// zócalo de madera (friso) y molduras
box(world, wainMat, RX0, RX1, 0, 0.95, RZ0, RZ0 + 0.03); box(world, trimMat, RX0, RX1, 0.95, 1.0, RZ0, RZ0 + 0.05);
box(world, wainMat, RX0, RX0 + 0.03, 0, 0.95, RZ0, RZ1); box(world, trimMat, RX0, RX0 + 0.05, 0.95, 1.0, RZ0, RZ1);
box(world, wainMat, RX1 - 0.03, RX1, 0, 0.95, RZ0, DOOR.z0 - 0.12); box(world, wainMat, RX1 - 0.03, RX1, 0, 0.95, DOOR.z1 + 0.12, RZ1);
box(world, trimMat, RX1 - 0.05, RX1, 0.95, 1.0, RZ0, DOOR.z0 - 0.12); box(world, trimMat, RX1 - 0.05, RX1, 0.95, 1.0, DOOR.z1 + 0.12, RZ1);
// marco de la puerta
box(world, trimMat, RX1 - 0.06, RX1 + 0.2, 0, DOOR.h + 0.12, DOOR.z0 - 0.12, DOOR.z0);
box(world, trimMat, RX1 - 0.06, RX1 + 0.2, 0, DOOR.h + 0.12, DOOR.z1, DOOR.z1 + 0.12);
box(world, trimMat, RX1 - 0.06, RX1 + 0.2, DOOR.h, DOOR.h + 0.12, DOOR.z0 - 0.12, DOOR.z1 + 0.12);
// hoja de la puerta (bisagra en z0, se abre hacia dentro)
const doorMat = new THREE.MeshStandardMaterial({ map: grainCanvas(7, [84, 62, 44], 256, 40), color: col('#a08a74'), roughness: 0.7 });
const doorPivot = new THREE.Group(); doorPivot.position.set(RX1 - 0.02, 0, DOOR.z0); world.add(doorPivot);
{ const L = DOOR.z1 - DOOR.z0;
  box(doorPivot, doorMat, -0.05, 0, 0.01, DOOR.h - 0.02, 0, L);
  for (const [y0, y1] of [[0.25, 1.05], [1.3, 2.2]]) box(doorPivot, trimMat, -0.07, -0.05, y0, y1, 0.15, L - 0.15);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), new THREE.MeshStandardMaterial({ color: col('#c8a050'), metalness: 0.9, roughness: 0.3 })); knob.position.set(-0.09, 1.0, L - 0.12); doorPivot.add(knob); }
// techo con vigas y una bombilla fría colgando
const ceilMat = new THREE.MeshStandardMaterial({ map: grainCanvas(8, [50, 44, 40], 256, 30), color: col('#9a948e'), roughness: 0.9 });
box(world, ceilMat, RX0 - 0.2, RX1 + 0.2, CEIL, CEIL + 0.2, RZ0 - 0.2, RZ1 + 0.2);
for (let x = RX0 + 0.6; x < RX1; x += 1.3) box(world, trimMat, x - 0.09, x + 0.09, CEIL - 0.22, CEIL, RZ0, RZ1);
const bulbMat = basic(col('#cfe0ff'));
{ box(world, trimMat, 0.98, 1.0, 2.55, CEIL, 2.0, 2.02); const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 12), bulbMat); b.position.set(0.99, 2.5, 2.01); world.add(b); }
// ventana del fondo: noche azul con lluvia y cortinas
function nightTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 384; const g = c.getContext('2d'), r = mulberry32(9);
  const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#1c2c54'); gr.addColorStop(1, '#3a5488'); g.fillStyle = gr; g.fillRect(0, 0, 256, 384);
  g.fillStyle = '#0c1428'; for (let i = 0; i < 8; i++) { const x = i * 34 + r() * 10, h = 60 + r() * 120; g.fillRect(x, 384 - h, 26, h); }
  g.fillStyle = 'rgba(255,220,150,0.7)'; for (let i = 0; i < 18; i++) g.fillRect(r() * 256, 250 + r() * 120, 3, 4);
  g.strokeStyle = 'rgba(200,220,255,0.25)'; for (let i = 0; i < 40; i++) { const x = r() * 256, y = r() * 384; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y + 18 + r() * 20); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
{ const wx = -1.7; const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.4), basic(col('#ffffff'), { map: nightTex() })); win.position.set(wx, 1.85, RZ0 + 0.01); world.add(win);
  box(world, trimMat, wx - 0.6, wx + 0.6, 1.1, 1.16, RZ0, RZ0 + 0.12); box(world, trimMat, wx - 0.6, wx + 0.6, 2.55, 2.61, RZ0, RZ0 + 0.06);
  box(world, trimMat, wx - 0.6, wx - 0.55, 1.15, 2.56, RZ0, RZ0 + 0.06); box(world, trimMat, wx + 0.55, wx + 0.6, 1.15, 2.56, RZ0, RZ0 + 0.06);
  box(world, trimMat, wx - 0.02, wx + 0.02, 1.15, 2.56, RZ0, RZ0 + 0.05); box(world, trimMat, wx - 0.56, wx + 0.56, 1.83, 1.87, RZ0, RZ0 + 0.05);
  const curt = new THREE.MeshStandardMaterial({ map: grainCanvas(10, [70, 80, 110], 128, 30), color: col('#8a9ac0'), roughness: 0.95, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(0.42, 1.75, 12, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 22) * 0.035); g.computeVertexNormals();
    const m = new THREE.Mesh(g, curt); m.position.set(wx + s * 0.72, 1.8, RZ0 + 0.1); world.add(m); }
  box(world, trimMat, wx - 1.0, wx + 1.0, 2.72, 2.75, RZ0, RZ0 + 0.14); }
// estantería con libros, cuadros y reloj en el muro de fondo
{ const r = mulberry32(11); const sx = 1.0;
  for (const y of [1.25, 1.75, 2.25]) box(world, trimMat, sx - 0.8, sx + 0.8, y, y + 0.04, RZ0, RZ0 + 0.28);
  for (const y of [1.29, 1.79]) { let x = sx - 0.76; while (x < sx + 0.7) { const w = 0.04 + r() * 0.05, h = 0.22 + r() * 0.2, c = ['#6a3a32', '#3a4a6a', '#5a5a3a', '#7a6a5a', '#2a3a3a'][Math.floor(r() * 5)];
      const b = box(world, new THREE.MeshStandardMaterial({ color: col(c), roughness: 0.8 }), x, x + w, y, y + h, RZ0 + 0.04, RZ0 + 0.24); if (r() < 0.12) b.rotation.z = 0.25; x += w + 0.005; } }
  const frame = new THREE.MeshStandardMaterial({ color: col('#6a5030'), roughness: 0.4, metalness: 0.5 });
  for (const [x, y, w, h] of [[-0.35, 2.1, 0.5, 0.6], [2.45, 2.0, 0.6, 0.45], [2.45, 1.45, 0.4, 0.32]]) { box(world, frame, x - w / 2, x + w / 2, y - h / 2, y + h / 2, RZ0, RZ0 + 0.04); box(world, new THREE.MeshStandardMaterial({ map: grainCanvas(12 + x * 10 | 0, [110, 100, 90], 64, 60), roughness: 0.8 }), x - w / 2 + 0.05, x + w / 2 - 0.05, y - h / 2 + 0.05, y + h / 2 - 0.05, RZ0 + 0.04, RZ0 + 0.045); } }
// cama pequeña en la esquina izquierda, mesita con lámpara, cajas, alfombra, perchero
const fabric = new THREE.MeshStandardMaterial({ map: grainCanvas(13, [80, 90, 120], 128, 30), color: col('#9aa4c4'), roughness: 0.95 });
box(world, trimMat, RX0, RX0 + 1.0, 0, 0.42, RZ0, RZ0 + 2.0); box(world, fabric, RX0 + 0.02, RX0 + 0.98, 0.42, 0.56, RZ0 + 0.02, RZ0 + 1.98); box(world, trimMat, RX0, RX0 + 1.0, 0, 0.95, RZ0, RZ0 + 0.08);
box(world, new THREE.MeshStandardMaterial({ color: col('#dad6d0'), roughness: 0.9 }), RX0 + 0.15, RX0 + 0.85, 0.56, 0.68, RZ0 + 0.12, RZ0 + 0.5);
box(world, trimMat, -1.55, -1.05, 0, 0.58, -1.7, -1.2);
const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.2, 16, 1, true), new THREE.MeshStandardMaterial({ color: col('#d8c8a8'), side: THREE.DoubleSide, roughness: 0.8, emissive: col('#ffc070'), emissiveIntensity: 0 }));
lampShade.position.set(-1.3, 0.92, -1.45); world.add(lampShade); box(world, trimMat, -1.31, -1.29, 0.58, 0.84, -1.46, -1.44);
const boxMat = new THREE.MeshStandardMaterial({ map: grainCanvas(14, [120, 96, 70], 128, 40), color: col('#c0a888'), roughness: 0.9 });
box(world, boxMat, 2.4, 3.2, 0, 0.5, -2.3, -1.6); box(world, boxMat, 2.5, 3.1, 0.5, 0.9, -2.2, -1.7); box(world, boxMat, 1.9, 2.4, 0, 0.35, -2.4, -1.9);
{ const rug = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ map: grainCanvas(15, [110, 60, 56], 128, 40), color: col('#b08a90'), roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.scale.set(1.7, 1.1, 1); rug.position.set(0.6, 0.004, 0.2); world.add(rug); }
{ box(world, trimMat, 3.22, 3.26, 0, 1.75, -1.42, -1.38); box(world, trimMat, 3.05, 3.43, 0.0, 0.03, -1.6, -1.2);
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 0.9, 10), new THREE.MeshStandardMaterial({ color: col('#4a4a5a'), roughness: 0.9 })); coat.position.set(3.24, 1.2, -1.3); world.add(coat); }
// primer plano: baúl viejo y pila de libros
box(world, boxMat, -2.6, -1.8, 0, 0.5, 3.4, 3.9); box(world, trimMat, -2.62, -1.78, 0.5, 0.54, 3.38, 3.92);
{ const r = mulberry32(16); let y = 0; for (let i = 0; i < 5; i++) { const h = 0.05 + r() * 0.04; const b = box(world, new THREE.MeshStandardMaterial({ color: col(['#6a3a32', '#3a4a6a', '#5a5a3a'][i % 3]), roughness: 0.8 }), 2.3, 2.62, y, y + h, 3.0, 3.24); b.rotation.y = (r() - 0.5) * 0.4; y += h; } }

// ------------------------------------------------------------------ la silla vieja (asiento a la altura exacta de su cadera)
const SEAT_Y = 0.36;
const chairMat = new THREE.MeshStandardMaterial({ map: grainCanvas(17, [90, 66, 46], 128, 40), color: col('#a8927a'), roughness: 0.6 });
const chair = new THREE.Group(); world.add(chair);
box(chair, chairMat, CHX - 0.25, CHX + 0.22, SEAT_Y - 0.045, SEAT_Y, CHZ - 0.22, CHZ + 0.22);
for (const [x, z] of [[CHX - 0.22, CHZ - 0.19], [CHX + 0.19, CHZ - 0.19], [CHX - 0.22, CHZ + 0.19], [CHX + 0.19, CHZ + 0.19]]) box(chair, chairMat, x - 0.025, x + 0.025, 0, SEAT_Y - 0.045, z - 0.025, z + 0.025);
for (const z of [CHZ - 0.19, CHZ + 0.19]) box(chair, chairMat, CHX - 0.26, CHX - 0.21, SEAT_Y, 0.98, z - 0.025, z + 0.025);
for (const y of [0.6, 0.75, 0.9]) box(chair, chairMat, CHX - 0.255, CHX - 0.225, y, y + 0.06, CHZ - 0.18, CHZ + 0.18);
box(chair, chairMat, CHX - 0.2, CHX + 0.17, 0.12, 0.15, CHZ - 0.19, CHZ - 0.17); box(chair, chairMat, CHX - 0.2, CHX + 0.17, 0.12, 0.15, CHZ + 0.17, CHZ + 0.19);

// ------------------------------------------------------------------ exterior: prado al amanecer (más allá de la puerta)
const grassTex = grainCanvas(18, [96, 92, 52], 256, 50); grassTex.repeat.set(60, 60);
const outMat = new THREE.MeshStandardMaterial({ map: grassTex, color: col('#c8b888'), roughness: 0.95 });
{ const m = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), outMat); m.rotation.x = -Math.PI / 2; m.position.y = -0.02; world.add(m); }
// fachada exterior: muro enlucido, alero y sendero
const plaster = new THREE.MeshStandardMaterial({ map: grainCanvas(19, [170, 156, 140], 256, 30), color: col('#e0d4c4'), roughness: 0.9 });
box(world, plaster, RX1 + 0.2, RX1 + 0.24, -0.02, CEIL + 0.4, RZ0 - 0.3, DOOR.z0 - 0.12);
box(world, plaster, RX1 + 0.2, RX1 + 0.24, -0.02, CEIL + 0.4, DOOR.z1 + 0.12, RZ1 + 0.3);
box(world, plaster, RX1 + 0.2, RX1 + 0.24, DOOR.h + 0.12, CEIL + 0.4, DOOR.z0 - 0.12, DOOR.z1 + 0.12);
box(world, trimMat, RX1 + 0.1, RX1 + 0.9, CEIL + 0.4, CEIL + 0.5, RZ0 - 0.4, RZ1 + 0.4);
box(world, new THREE.MeshStandardMaterial({ color: col('#8a7a68'), roughness: 0.9 }), RX1 + 0.24, RX1 + 1.0, -0.02, 0.12, DOOR.z0 - 0.1, DOOR.z1 + 0.1);   // escalón
{ const path = new THREE.Mesh(new THREE.PlaneGeometry(30, 1.2), new THREE.MeshStandardMaterial({ map: grainCanvas(20, [150, 120, 90], 128, 40), color: col('#e0c8a8'), roughness: 1 })); path.rotation.x = -Math.PI / 2; path.position.set(RX1 + 16, -0.01, HZ); world.add(path); }
const hillMat = [0, 1, 2].map((k) => new THREE.MeshStandardMaterial({ color: col(['#6a4a3a', '#7e5a46', '#946a50'][k]), roughness: 1 }));
{ const r = mulberry32(21); for (let i = 0; i < 40; i++) { const k = i % 3, R = 50 + k * 60 + r() * 40, a = -1.2 + r() * 2.0, h = 6 + r() * 16 + k * 6;
    const m = new THREE.Mesh(new THREE.ConeGeometry(14 + r() * 24, h, 7), hillMat[k]); m.position.set(RX1 + 20 + Math.cos(a) * R, h / 2 - 3, Math.sin(a) * R - 20); m.scale.z = 0.6; world.add(m); } }
const treeMat = new THREE.MeshStandardMaterial({ color: col('#4a4a2a'), roughness: 0.9 });
{ const r = mulberry32(22); for (let i = 0; i < 18; i++) { const x = RX1 + 6 + r() * 30, z = -12 + r() * 9; const h = 2 + r() * 3;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, h * 0.5, 6), trimMat); tr.position.set(x, h * 0.25, z); world.add(tr);
    const cr = new THREE.Mesh(new THREE.SphereGeometry(h * 0.35, 10, 8), treeMat); cr.position.set(x, h * 0.65, z); cr.scale.y = 0.85; world.add(cr); }
  const flower = basic(col('#ffd27a')); for (let i = 0; i < 260; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), flower); m.position.set(RX1 + 1.4 + r() * 16, 0.03, -6 + r() * 12); if (Math.abs(m.position.z - HZ) < 0.8) continue; world.add(m); } }

// ------------------------------------------------------------------ cielo del amanecer
const sunDir = V3(0.3, 0.09, -1).normalize();
const skyMat = new THREE.ShaderMaterial({
  uniforms: { uSun: { value: sunDir }, uDawn: { value: 0.6 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uSun; uniform float uDawn; varying vec3 vD;
    void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0);
      vec3 warm = mix(vec3(1.0, 0.62, 0.3), vec3(0.42, 0.36, 0.52), pow(h, 0.5));
      vec3 c = warm * (0.55 + 0.45 * uDawn);
      float s = max(dot(d, uSun), 0.0);
      c += vec3(1.0, 0.75, 0.4) * (smoothstep(0.9975, 0.9988, s) * 1.8 + pow(s, 60.0) * 0.9 + pow(s, 7.0) * 0.4) * (0.5 + 0.5 * uDawn);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), skyMat); sky.renderOrder = -5; scene.add(sky);
const SUN_FAR = () => camera.position.clone().add(sunDir.clone().multiplyScalar(490));
// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#8ea6dc'), col('#1e1c24'), 1.5); scene.add(hemi);
const moonL = new THREE.DirectionalLight(col('#a8c6ff'), 1.0); moonL.position.set(-4, 6, 8); scene.add(moonL);
const winL = new THREE.PointLight(col('#7fa4ff'), 6, 8, 1.4); winL.position.set(-1.7, 1.9, RZ0 + 0.8); scene.add(winL);
const coldL = new THREE.PointLight(col('#a8c8ff'), 4, 6, 1.4); coldL.position.set(0.99, 2.4, 2.0); scene.add(coldL);
const doorSpot = new THREE.SpotLight(col('#ffb060'), 60, 14, 0.42, 0.7, 1.3); doorSpot.position.set(RX1 + 3.2, 2.0, HZ); doorSpot.target.position.set(0.2, 0, HZ); scene.add(doorSpot); scene.add(doorSpot.target);
const chairL = new THREE.PointLight(col('#ffc890'), 0, 4, 1.4); chairL.position.set(CHX + 0.3, 1.6, CHZ + 0.6); scene.add(chairL);
const heroL = new THREE.PointLight(col('#ffb04a'), 0, 6, 1.3); scene.add(heroL);
const sunL = new THREE.DirectionalLight(col('#ffb070'), 0); sunL.position.set(60, 8, -20); scene.add(sunL);
const warmHemi = new THREE.HemisphereLight(col('#ffc890'), col('#4a3020'), 0); scene.add(warmHemi);
// haces de luz (volumen falso): puerta cálida y ventana fría
function beam(colr, op) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), basic(col(colr), { transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, map: SOFT })); m.renderOrder = 5; world.add(m); return m; }
const doorBeam = beam('#ffb060', 0.18); doorBeam.scale.set(3.4, 2.4, 1); doorBeam.rotation.set(-Math.PI / 2, 0, 0); doorBeam.position.set(RX1 - 1.6, 0.01, HZ + 0.1);
const doorGlow = beam('#ffc070', 0.5); doorGlow.scale.set(1.9, 3.2, 1); doorGlow.rotation.y = Math.PI / 2; doorGlow.position.set(RX1 - 0.04, DOOR.h / 2, (DOOR.z0 + DOOR.z1) / 2);
const winBeam = beam('#7fa4ff', 0.1); winBeam.scale.set(1.4, 2.6, 1); winBeam.rotation.set(-Math.PI / 2, 0, 0); winBeam.position.set(-1.5, 0.012, RZ0 + 1.4);

// ------------------------------------------------------------------ partículas
function points(n, size, map, order = 6) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  p.frustumCulled = false; p.renderOrder = order; scene.add(p); return p;
}
function seeds(n, s) { const r = mulberry32(s), a = []; for (let i = 0; i < n; i++) a.push({ a: r(), b: r(), c: r(), d: r(), e: r() }); return a; }
const MOTE_N = 1400, DIS_N = 1800, GOLD_N = 1600, SPARK_N = 1200;
const motePts = points(MOTE_N, 0.03, DOT), disPts = points(DIS_N, 0.04, DOT, 7), goldPts = points(GOLD_N, 0.06, DOT), sparkPts = points(SPARK_N, 0.05, DOT);
const MOS = seeds(MOTE_N, 61), DIS = seeds(DIS_N, 62), GDS = seeds(GOLD_N, 63);

// ------------------------------------------------------------------ planos-lienzo de los personajes
function actorPlane(order, CW = 2048, SZ = 3.6) {
  const c = document.createElement('canvas'); c.width = c.height = CW;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = order; scene.add(m);
  return { c, g: c.getContext('2d'), tex, m, center: V3(0, 0, 0), CW, SZ, PXM: CW / SZ };
}
const PL_A = actorPlane(4);
const PL_O = actorPlane(3);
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

// ------------------------------------------------------------------ guion
let EV = null, SH = null, KICKS = [];
const T = { DROP: 9.61, END: 23, WALK0: 0.7, GRAB: 1.7, LOOK: 2.2, BACK: 5.5, CROUCH: 7.5, HAND: 8.35, BOW: 8.7, RISE: 16.5, DOOR: 18.4, WALK1: 17.7, CUT: 20.2 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.14) : 0);
const mix = mixP;
const P10 = {
  stand: { lean: 1, head: -6, ua_l: 10, fa_l: 12, ua_r: -8, fa_r: 16, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  walk: { lean: 4, head: -4, ua_l: 14, fa_l: 22, ua_r: -12, fa_r: 22, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  pulled: { lean: 10, head: -2, ua_l: 10, fa_l: 12, ua_r: -8, fa_r: 16, th_l: -10, sh_l: -4, th_r: 12, sh_r: -6 },
  guilt: { lean: 6, head: 24, ua_l: 8, fa_l: 14, ua_r: -6, fa_r: 18, th_l: -3, sh_l: 0, th_r: 4, sh_r: 0 },
  kneel: { lean: 12, head: 6, ua_l: 18, fa_l: 22, ua_r: 26, fa_r: 30, th_l: 4, sh_l: -94, th_r: -2, sh_r: -88 },
  bow: { lean: 14, head: 16, ua_l: 18, fa_l: 22, ua_r: 26, fa_r: 30, th_l: 4, sh_l: -94, th_r: -2, sh_r: -88 },
  watch: { lean: -2, head: -6, ua_l: 18, fa_l: 22, ua_r: 26, fa_r: 30, th_l: 4, sh_l: -94, th_r: -2, sh_r: -88 },
  oldSit: { lean: 26, head: 38, ua_l: 34, fa_l: 66, ua_r: 44, fa_r: 60, th_l: 84, sh_l: -84, th_r: 86, sh_r: -86 },
  oldLook: { lean: 14, head: -4, ua_l: 34, fa_l: 66, ua_r: 44, fa_r: 60, th_l: 84, sh_l: -84, th_r: 86, sh_r: -86 },
  oldPeace: { lean: 8, head: -14, ua_l: 34, fa_l: 66, ua_r: 30, fa_r: 70, th_l: 84, sh_l: -84, th_r: 86, sh_r: -86 },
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
const shiver = (p, t, a, ph) => { const q = { ...p }; const s = Math.sin(t * 41 + ph) * a + Math.sin(t * 59 + ph * 2) * a * 0.6; q.lean += s * 0.5; q.head += s * 0.6; return q; };

// ------------------------------------------------------------------ posiciones
const X_START = 0.75, X_HELD = 1.2, X_KNEEL = 0.95, WALK_V = 0.95, STRIDE = 0.3;
const walkPh = (d) => d / STRIDE * Math.PI;
function heroX(t) {
  if (t < T.WALK0) return X_START;
  if (t < T.BACK) return lerp(X_START, X_HELD, smooth(prog(t, T.WALK0, T.GRAB)));
  if (t < T.WALK1) return lerp(X_HELD, X_KNEEL, smooth(prog(t, T.BACK, T.BACK + 0.8)));
  const d = t - T.WALK1;
  return X_KNEEL + WALK_V * (d - 0.25 * (1 - Math.exp(-d / 0.25)));
}
function heroFacing(t) { return (t >= T.LOOK && t < T.WALK1 - 0.1) ? -1 : 1; }
function heroAt(t) {
  const r = { anchor: V3(heroX(t), 0, HZ), pose: null, facing: heroFacing(t), scale: 1, g: 0.35, ik: [] };
  let p;
  if (t < T.WALK0) p = breathe(P10.stand, t, 1, 0.2);
  else if (t < T.GRAB) p = walk(P10.walk, walkPh(heroX(t) - X_START), 20 * Math.sin(Math.PI * prog(t, T.WALK0, T.GRAB)), 1.25, 0.8);
  else if (t < T.LOOK) p = mix(P10.walk, P10.pulled, easeOut(prog(t, T.GRAB, T.GRAB + 0.2)));
  else if (t < T.BACK) p = breathe(mix(P10.guilt, P10.stand, 0.25 * Math.sin(Math.PI * prog(t, 3.2, 4.6))), t, 1, 0.2);
  else if (t < T.CROUCH) {
    const d = heroX(t) - X_HELD;
    p = mix(P10.guilt, P10.stand, smooth(prog(t, T.BACK, 6.3)));
    if (t < T.BACK + 0.8) p = walk(P10.walk, walkPh(-d), 18 * Math.sin(Math.PI * prog(t, T.BACK, T.BACK + 0.8)), 1.2, 0.6);
    p = breathe(p, t, 1, 0.2);
  } else if (t < T.RISE) {
    p = mix(P10.stand, P10.kneel, easeInOut(prog(t, T.CROUCH, T.HAND)));
    p = mix(p, P10.bow, smooth(prog(t, T.BOW, T.BOW + 0.6)) * (1 - smooth(prog(t, T.DROP, T.DROP + 0.7))));
    p = mix(p, P10.watch, smooth(prog(t, T.DROP, T.DROP + 0.7)));
    p = breathe(p, t, 1, 0.2);
  } else {
    const u = easeInOut(prog(t, T.RISE, T.RISE + 0.8));
    p = mix(P10.watch, P10.stand, u); p.lean += 9 * Math.sin(Math.PI * u);
    p.head += 12 * Math.sin(Math.PI * prog(t, 17.15, 17.55));                    // último gesto hacia la silla
    if (t >= T.WALK1 - 0.1) { const d = heroX(t) - X_KNEEL; p = walk(P10.walk, walkPh(d), 22 * smooth(prog(t, T.WALK1 - 0.1, T.WALK1 + 0.3)), 1.25, 0.8); p.head -= 4; }
    p = breathe(p, t, 0.8, 0.2);
  }
  r.pose = p;
  return r;
}
function oldAt(t) {
  const r = { anchor: V3(CHX, 0, CHZ), pose: null, facing: 1, scale: 0.95, ik: [] };
  let p = mix(P10.oldSit, P10.oldLook, smooth(prog(t, 1.4, 2.0)));
  p.head += 10 * smooth(prog(t, T.BOW, T.BOW + 0.5)) * (1 - smooth(prog(t, T.DROP, T.DROP + 0.5)));
  p = mix(p, P10.oldPeace, smooth(prog(t, T.DROP, T.DROP + 0.6)));
  if (t < T.DROP) p = shiver(p, t, 0.8 * smooth(prog(t, 1.7, 2.4)) * (1 - smooth(prog(t, T.HAND, T.HAND + 0.6))), 0.9);
  r.pose = breathe(p, t, 0.7, 1.4);
  return r;
}
function worldJoints(act) {
  const k = MPU * (act.scale || 1), J0 = joints(act.pose, k), fy = Math.max(J0.ft_l[1], J0.ft_r[1]), f = act.facing || 1, o = {};
  for (const key in J0) o[key] = V3(act.anchor.x + J0[key][0] * f, act.anchor.y + fy - J0[key][1], act.anchor.z);
  return o;
}
const heldAmt = (t) => smooth(prog(t, T.GRAB - 0.25, T.GRAB)) * (1 - smooth(prog(t, T.DROP + 0.1, T.DROP + 0.5)));
const shoulderAmt = (t) => smooth(prog(t, 7.95, T.HAND)) * (1 - smooth(prog(t, 10.5, 10.9)));
const chestAmt = (t) => smooth(prog(t, 10.6, 11.3)) * (1 - smooth(prog(t, T.RISE, T.RISE + 0.5)));
let DIS_D = [], DIS_SRC = null;
const dissolveFrac = (t) => smooth(prog(t, 9.9, 11.7));
const arrivedFrac = (t) => { if (!DIS_D.length) return 0; let n = 0; for (const d of DIS_D) if (t >= d.t1) n++; return n / DIS_D.length; };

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

// ------------------------------------------------------------------ cámara
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
const MX = (CHX + X_KNEEL) / 2;
function orbitAt(cx, cz, R, aDeg, h, tgt) { const a = THREE.MathUtils.degToRad(aDeg); return { pos: V3(cx + R * Math.cos(a), h, cz + R * Math.sin(a)), tgt }; }
function shotA(t) {                                               // el cuarto entero: silla a la izquierda, puerta de luz a la derecha
  const u = smooth(prog(t, 0, 5.2));
  return { pos: V3(lerp(0.85, 0.7, u), 1.4, lerp(6.6, 6.0, u)), tgt: V3(lerp(1.6, 1.45, u), lerp(1.15, 1.05, u), -0.3), fov: 66 };
}
function shotB(t) {                                               // plano medio cercano: vuelve, se arrodilla, mano en el hombro
  const u = easeInOut(prog(t, 5.2, T.DROP));
  return { ...orbitAt(MX, HZ - 0.15, lerp(5.4, 4.3, u), lerp(84, 95, u), lerp(1.3, 0.95, u), V3(MX, lerp(0.9, 0.7, u), 0)), fov: 46 };
}
function shotC(t) {                                               // disolución: órbita lenta, de un lado a otro, nunca por detrás
  const v = easeInOut(prog(t, T.DROP, T.RISE));
  return { ...orbitAt(MX, HZ - 0.15, lerp(4.3, 5.0, v), lerp(95, 78, v), lerp(0.95, 1.35, v), V3(lerp(MX, MX - 0.05, v), lerp(0.7, 0.95, v), 0)), fov: 48 };
}
function shotFollow(t) {
  const hx = heroX(t);
  return { pos: V3(Math.min(hx + 0.9, 3.15), 1.45, HZ + 4.6), tgt: V3(Math.min(hx + 0.55, 3.6), 1.1, HZ - 0.2), fov: 54 };
}
function shotD(t) {                                               // se levanta y camina hacia la puerta: dolly lateral de perfil
  const u = easeInOut(prog(t, T.RISE, 17.9)), c = shotC(T.RISE), f = shotFollow(t);
  return { pos: c.pos.clone().lerp(f.pos, u), tgt: c.tgt.clone().lerp(f.tgt, u), fov: lerp(48, 54, u) };
}
function shotE(t) {                                               // exterior: cruza la puerta hacia el amanecer
  const u = easeInOut(prog(t, T.CUT, T.END)), hx = heroX(t);
  return { pos: V3(hx + lerp(2.6, 2.0, u), lerp(1.25, 1.45, u), HZ + lerp(4.3, 5.0, u)), tgt: V3(hx + lerp(0.3, 0.6, u), lerp(1.3, 1.6, u), HZ - 0.4), fov: 56 };
}
function camAt(t) {
  let c;
  if (t < 5.2) c = shotA(t);
  else if (t < T.DROP) c = shotB(t);
  else if (t < T.RISE) c = shotC(t);
  else if (t < T.CUT) c = shotD(t);
  else c = shotE(t);
  c = { pos: c.pos.clone(), tgt: c.tgt.clone(), fov: c.fov };
  const sc = Math.max(1, c.pos.distanceTo(c.tgt) / 6);
  c.pos.x += n1(t) * 0.05 * sc; c.pos.y += n2(t) * 0.04 * sc;
  const punch = 0.008 * beatPulse(t) + 0.03 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.3) : 0);
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}

// ------------------------------------------------------------------ partículas
function buildDissolve() {
  const r = mulberry32(909), J = worldJoints(oldAt(9.95)), segs = [[J.hip, J.neck, 3], [J.sh, J.el_r, 1], [J.el_r, J.ha_r, 1], [J.sh, J.el_l, 1], [J.el_l, J.ha_l, 1], [J.hip, J.kn_r, 1.2], [J.kn_r, J.ft_r, 1.2], [J.hip, J.kn_l, 1.2], [J.kn_l, J.ft_l, 1.2]];
  const tot = segs.reduce((a, s) => a + s[2], 0) + 2.2;
  DIS_D = DIS.map((s, i) => {
    let p;
    const pick = s.a * tot;
    if (pick > tot - 2.2) { const a = s.b * 6.28, rr = 0.1 * Math.sqrt(s.c); p = J.head.clone().add(V3(Math.cos(a) * rr, Math.sin(a) * rr, 0)); }
    else { let acc = 0, sg = segs[0]; for (const q of segs) { acc += q[2]; if (pick <= acc) { sg = q; break; } } p = sg[0].clone().lerp(sg[1], s.b).add(V3((s.c - 0.5) * 0.05, (s.d - 0.5) * 0.05, 0)); }
    p.z = CHZ + (s.e - 0.5) * 0.12;
    const t0 = 9.9 + 1.7 * (0.6 * (1 - clamp(p.y / 1.3)) + 0.4 * r()), dur = 1.0 + 0.8 * r();
    return { p0: p, t0, t1: t0 + dur, up: 0.35 + 0.5 * r(), side: (r() - 0.5) * 0.6, tw: r() * 6.28 };
  });
}
function bez(a, b, c, d, u) { const v = 1 - u; return a.clone().multiplyScalar(v * v * v).add(b.clone().multiplyScalar(3 * v * v * u)).add(c.clone().multiplyScalar(3 * v * u * u)).add(d.clone().multiplyScalar(u * u * u)); }
let SPB = [], SPK = [];
function buildSparks() {
  const r = mulberry32(2031); SPK = [];
  for (const b of SPB) for (let i = 0; i < b.n && SPK.length < SPARK_N; i++) {
    const a = r() * Math.PI * 2, el = (r() - 0.2) * Math.PI * 0.8, sp = b.sp * (0.35 + r() * 0.9);
    SPK.push({ b, off: V3(Math.cos(a) * b.rad * r(), 0, Math.sin(a) * b.rad * r()), vx: Math.cos(a) * Math.cos(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp * 0.5, vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
}
function particlesAt(t, kp, chest, ext) {
  // disolución: del cuerpo de la versión antigua al pecho del protagonista
  const da = disPts.geometry.attributes.position, dc = disPts.geometry.attributes.color;
  for (let i = 0; i < DIS_N; i++) {
    const d = DIS_D[i];
    if (!d || t < d.t0 || t > d.t1 + 0.15 || ext) { da.setXYZ(i, 0, -999, 0); dc.setXYZ(i, 0, 0, 0); continue; }
    const u = clamp((t - d.t0) / (d.t1 - d.t0)), e = easeInOut(u);
    const p = bez(d.p0, d.p0.clone().add(V3(0.1, d.up, d.side)), chest.clone().add(V3(-0.3, d.up * 0.8, -d.side * 0.5)), chest, e);
    p.x += Math.sin(t * 5 + d.tw) * 0.03 * Math.sin(Math.PI * u); p.y += Math.cos(t * 4 + d.tw) * 0.03 * Math.sin(Math.PI * u);
    da.setXYZ(i, p.x, p.y, p.z);
    const v = (u >= 1 ? 2.2 * (1 - (t - d.t1) / 0.15) : 1.1 + 0.6 * Math.sin(t * 9 + d.tw)) * smooth(u / 0.08);
    dc.setXYZ(i, v, v * 0.74, v * 0.34);
  }
  da.needsUpdate = true; dc.needsUpdate = true;
  // polvo del cuarto: frío antes del drop, dorado después (más vivo en el haz de la puerta)
  const ma = motePts.geometry.attributes.position, mc = motePts.geometry.attributes.color, warm = smooth(prog(t, T.DROP, T.DROP + 2));
  for (let i = 0; i < MOTE_N; i++) {
    const s = MOS[i], x = RX0 + 0.2 + s.a * (RX1 - RX0 - 0.4), z = RZ0 + 0.2 + s.b * 6.5, y = 0.1 + ((s.c * 3.1 + t * (0.03 + 0.05 * s.d) * (1 + 2 * warm)) % 3.1);
    ma.setXYZ(i, x + Math.sin(t * 0.4 + s.e * 9) * 0.1, y, z);
    const inBeam = Math.exp(-Math.pow((z - HZ) / 0.7, 2)) * smooth(prog(x, 0.5, 3.4));
    const v = ext ? 0 : (0.16 + 0.2 * s.e) * (1 + 1.6 * inBeam) * (1 + 0.8 * kp * warm);
    mc.setXYZ(i, v * lerp(0.62, 1.0, warm), v * lerp(0.74, 0.74, warm), v * lerp(1.0, 0.36, warm));
  }
  ma.needsUpdate = true; mc.needsUpdate = true;
  // polvo dorado del amanecer (exterior)
  const ga = goldPts.geometry.attributes.position, gc = goldPts.geometry.attributes.color;
  for (let i = 0; i < GOLD_N; i++) {
    const s = GDS[i], x = RX1 + 0.6 + s.a * 12 + Math.sin(t * 0.5 + s.e * 7) * 0.2, y = 0.05 + ((s.b * 4.5 + t * (0.08 + 0.12 * s.c)) % 4.5), z = -4 + s.d * 9;
    ga.setXYZ(i, x, y, z);
    const v = ext ? (0.35 + 0.5 * s.e) * (0.7 + 0.3 * Math.sin(t * 2 + s.a * 20)) * (1 + 0.6 * kp) : 0;
    gc.setXYZ(i, v, v * 0.7, v * 0.32);
  }
  ga.needsUpdate = true; gc.needsUpdate = true;
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt = s ? t - s.b.t : -1;
    if (!s || !(dt >= 0 && dt < s.life) || ext) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    pa.setXYZ(i, s.b.pos.x + s.off.x + s.vx * dt, s.b.pos.y + s.vy * dt - (s.b.grav ?? 0.2) * dt * dt, s.b.pos.z + s.off.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * 1.4;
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
function vignette(a) {
  const rg = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.3, W / 2, H * 0.5, H * 0.8);
  rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, `rgba(2,2,3,${a})`);
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
}
function godRays(x, y, a, t) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const r = mulberry32(77), L = 2300;
  for (let i = 0; i < 22; i++) {
    const th = i / 22 * Math.PI * 2 + (r() - 0.5) * 0.2 + t * 0.012, wd = 0.03 + r() * 0.07, op = (0.05 + r() * 0.1) * (0.75 + 0.25 * Math.sin(t * 0.8 + i));
    const g = ctx.createRadialGradient(x, y, 0, x, y, L);
    g.addColorStop(0, `rgba(255,196,120,${op * a})`); g.addColorStop(0.5, `rgba(255,170,90,${op * a * 0.35})`); g.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(th - wd) * L, y + Math.sin(th - wd) * L); ctx.lineTo(x + Math.cos(th + wd) * L, y + Math.sin(th + wd) * L); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LABEL_BOXES = [];
function label(txt, x, y, a, rgb, size = 40) {
  if (a <= 0.01) return;
  ctx.save(); ctx.font = `800 ${size}px ${FONT}`; ctx.letterSpacing = '3px';
  const tw = ctx.measureText(txt).width, pw = tw + 44, ph = size + 26;
  const cx = clamp(x, SAFE.left + pw / 2, W - SAFE.right - pw / 2), cy = clamp(y, SAFE.top + ph / 2, H - SAFE.bottom - ph / 2);
  LABEL_BOXES.push({ txt, x0: cx - pw / 2, x1: cx + pw / 2, y0: cy - ph / 2, y1: cy + ph / 2 });
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(6,6,10,0.75)'; rrect(ctx, cx - pw / 2, cy - ph / 2, pw, ph, ph / 2); ctx.fill();
  ctx.strokeStyle = `rgba(${rgb},0.9)`; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = `rgba(${rgb},0.8)`; ctx.shadowBlur = 14;
  ctx.fillStyle = `rgb(${rgb})`; ctx.fillText(txt, cx, cy + 2);
  ctx.restore();
}

// ------------------------------------------------------------------ render
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t), ext = t >= T.CUT;
  LABEL_BOXES.length = 0;
  const c = camAt(t);
  camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld();
  const df = t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.35) : 0;
  const post = t >= T.DROP, warm = smooth(prog(t, T.DROP, T.DROP + 2.5));
  const coldRim = { col: 'rgba(165,212,255,0.95)', dx: -1.5, dy: -1.6, wid: 1.8, blur: 4, a: 1 };
  const goldRim = (dx) => ({ col: 'rgba(255,208,130,0.95)', dx, dy: -1.4, wid: 2.0, blur: 7, a: 1 });
  // ---- puerta
  const th = lerp(35, 84, easeInOut(prog(t, 17.6, 18.8)));
  doorPivot.rotation.y = -THREE.MathUtils.degToRad(th);
  // ---- versión antigua y protagonista (12 fps)
  const O = oldAt(tq), A = heroAt(tq);
  const JO = worldJoints(O), JA = worldJoints(A);
  const M = JO.sh.clone().lerp(JA.sh, 0.5).add(V3(0, -0.22, 0)); M.z = HZ;
  const hAmt = heldAmt(tq);
  O.ik = [{ side: 'r', target: M.clone().setZ(CHZ), amt: hAmt }];
  const chest = JA.sh.clone().lerp(JA.hip, 0.35).add(V3(-0.04 * A.facing, 0, 0));
  A.ik = [{ side: 'l', target: M, amt: smooth(prog(tq, T.GRAB - 0.1, T.GRAB + 0.05)) * (1 - smooth(prog(tq, T.DROP + 0.1, T.DROP + 0.5))) },
          { side: 'r', target: chestAmt(tq) > 0.01 ? chest.clone().add(V3(0.12 * A.facing, -0.02, 0)) : JO.sh.clone().add(V3(0.05, -0.07, 0)).setZ(HZ), amt: Math.max(shoulderAmt(tq), chestAmt(tq)) }];
  const arr = arrivedFrac(t);
  A.g = (post ? 0.4 + 1.7 * arr : 0.35 + 0.25 * smooth(prog(t, T.HAND, T.DROP))) + 0.35 * kp * warm;
  const oa = 1 - dissolveFrac(t);
  if (oa > 0.01 && !ext) {
    drawOnPlane(PL_O, O, fr, 11, { color: '#a4aab8', back: '#7c8290', ink: '#0e1016', glow: 'rgba(140,180,255,0.35)', rim: post ? goldRim(1.6) : coldRim, alpha: oa }, O.anchor.clone().add(V3(0, 0.7, 0.55)));
    PL_O.m.visible = true;
  } else PL_O.m.visible = false;
  drawOnPlane(PL_A, A, fr, 1, { rim: post ? goldRim(1.6 * (S(V3(RX1 + 5, 1, HZ))[0] > S(A.anchor)[0] ? 1 : -1)) : coldRim, glow: post ? 'rgba(255,190,100,0.55)' : 'rgba(255,180,90,0.3)' }, A.anchor.clone().add(V3(0, 0.95, 0.02)));
  // ---- luces
  const hx = heroX(t);
  heroL.position.set(hx, 1.1, HZ + 0.6); heroL.intensity = post ? (2 + 5 * arr) * (1 + 0.3 * kp) : 0.4;
  chairL.intensity = 3.2 * smooth(prog(t, 10.8, 13));
  doorSpot.intensity = lerp(45, 80, warm) * (ext ? 0 : 1);
  hemi.intensity = ext ? 0.7 : lerp(1.5, 1.2, warm); moonL.intensity = ext ? 0 : lerp(1.0, 0.6, warm);
  winL.intensity = ext ? 0 : lerp(6, 3, warm); coldL.intensity = ext ? 0 : lerp(4, 2, warm);
  warmHemi.intensity = ext ? 1.4 : 0.6 * warm; sunL.intensity = ext ? 2.6 : 0;
  lampShade.material.emissiveIntensity = 0.8 * warm;
  doorGlow.visible = !ext; doorGlow.material.opacity = lerp(0.42, 0.6, warm) * (1 - 0.6 * smooth(prog(t, 19.4, 20.1)));
  doorBeam.material.opacity = lerp(0.16, 0.3, warm); winBeam.material.opacity = lerp(0.1, 0.04, warm);
  scene.fog = ext ? new THREE.FogExp2(col('#c08a60'), 0.012) : new THREE.FogExp2(col('#141a28').lerp(col('#3a2a20'), warm * 0.6), 0.04);
  skyMat.uniforms.uDawn.value = ext ? 1 : 0.7;
  renderer.toneMappingExposure = 1.05 + 0.3 * df;
  particlesAt(t, kp, chest, ext);
  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  // ---- luces 2D
  if (ext) { const sp = S(SUN_FAR()); if (sp[2] < 1) { godRays(sp[0], sp[1], 1, t); halo(sp[0], sp[1], 760, '255,190,110', 0.5); } }
  else { const dp = S(V3(RX1, 1.2, (DOOR.z0 + DOOR.z1) / 2)); if (dp[2] < 1) halo(dp[0], dp[1], 420, '255,180,100', lerp(0.25, 0.4, warm)); }
  { const p = S(chest); halo(p[0], p[1], post ? 140 + 80 * arr + 40 * kp : 60, '255,180,80', post ? 0.25 + 0.35 * arr : 0.12); }
  if (!ext && t > 10.8) { const p = S(V3(CHX, 0.6, CHZ)); halo(p[0], p[1], 300, '255,200,140', 0.16 * smooth(prog(t, 10.8, 13))); }
  // ---- grading
  ctx.globalCompositeOperation = 'multiply';
  const wg = ext ? 1 : warm * 0.7;
  const gc = [lerp(186, 255, wg), lerp(204, 228, wg), lerp(240, 198, wg)].map(Math.round);
  ctx.fillStyle = `rgb(${gc.join(',')})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const flw = 0.35 * df;
  if (flw > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,150,${flw})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  for (const tc of [5.2, T.CUT]) if (Math.abs(t - tc) < 0.04) { ctx.fillStyle = `rgba(0,0,0,${0.85 * (1 - Math.abs(t - tc) / 0.04)})`; ctx.fillRect(0, 0, W, H); }
  vignette(ext ? 0.35 : lerp(0.55, 0.45, warm));
  // ---- pills (clamp T2)
  const aPill = smooth(prog(t, 0.4, 0.7)) * (1 - smooth(prog(t, 4.8, 5.1)));
  { const p = S(V3(CHX + 0.05, 0, CHZ + 0.3)); label('TU YO DE ANTES', p[0], p[1] + 70, aPill, '175,195,230', 36); }
  { const p = S(JA.head.clone().add(V3(0.1, 0.42, 0))); label('HOY', p[0], p[1], aPill, '255,206,120', 40); }
  // ---- textos (degradado oscuro detrás: regla 2)
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.22, `rgba(5,3,3,${0.7 * a})`); g.addColorStop(0.78, `rgba(5,3,3,${0.7 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 4.75, 5.0)));
  band(222, 430, aIntro);
  caption('CRECER TAMBIÉN ES', 300, aIntro, '#e6eefb', 58);
  caption('DESPEDIRTE DE QUIEN ERAS.', 376, aIntro, '#e6eefb', 58);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.14)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.14));
  band(222, a2 > 0 ? 620 : 470, Math.max(a1, a2));
  caption('GRACIAS POR TRAERME', 318, a1, '#fff1d6', 60, pop(SH.txt1));
  caption('HASTA AQUÍ.', 394, a1, '#fff1d6', 60, pop(SH.txt1));
  caption('AHORA SIGO YO.', 540, a2, '#ffcf73', 74, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__labels = LABEL_BOXES.slice();
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop;
  T.WALK0 = EV.walk0; T.GRAB = EV.grab; T.LOOK = EV.look; T.BACK = EV.back; T.CROUCH = EV.crouch; T.HAND = EV.hand; T.BOW = EV.bow; T.RISE = EV.rise; T.DOOR = EV.door;
  KICKS = SH.kicks.map((k) => k.t);
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  buildDissolve();
  SPB = [];
  for (const k of KICKS) if (k >= 12.4 && k <= 16.4) { const J = worldJoints(heroAt(k)); SPB.push({ t: k, pos: J.sh.clone().lerp(J.hip, 0.35), n: 36, sp: 0.6, up: 0.7, life: 1.4, rad: 0.15, grav: -0.1 }); }
  buildSparks();
  return { SH: { drop: SH.drop }, door_arrive: +(T.WALK1 + (RX1 - X_KNEEL) / WALK_V).toFixed(2) };
};
window.__ready = true;
