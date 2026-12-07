// S3 E05 (ES) - "EL TECHO QUE NO VISTE" (gratitud hacia quien te sostuvo en silencio) - temporada 3, 100% original
// Corte transversal 3D en 2 niveles unidos por una escalera metálica: abajo, un refugio tibio bajo tierra donde un joven
// construye tranquilo en su escritorio; arriba, en la superficie bajo una tormenta azul, un protector con grietas kintsugi
// sostiene con una viga un montón de rocas gigantes. Cae una roca, un hilo de polvo dorado cae sobre el escritorio, el joven
// sube por la escalera y en el silencio lo VE. DROP 10.0 s: hombro con hombro, empujan en los bombos y las rocas se quiebran
// en lluvia dorada. 17.0 s: amanecer ámbar, manos en los hombros, abrazo y los dos miran el horizonte de perfil.
// Three.js (corte de tierra y roca, sala, escalera, viga, rocas, cielo, lluvia; 30 fps) + stickman 2D de tinta (12 fps).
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
scene.fog = new THREE.FogExp2(col('#07060a'), 0.03);
const PANEL_H = H;
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 900);
const PANEL_Y0 = 0;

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
const cvTex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.anisotropy = 4; return t; };
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
const stdM = (c, o = {}) => new THREE.MeshStandardMaterial({ color: col(c), roughness: 0.8, metalness: 0.1, ...o });
function box(grp, mat, x0, x1, y0, y1, z0, z1) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); grp.add(m); return m; }
function cyl(grp, mat, x, y0, y1, z, r0, r1 = r0, seg = 20) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg), mat); m.position.set(x, (y0 + y1) / 2, z); grp.add(m); return m; }
function rod(grp, mat, a, b, r, seg = 10) {
  const d = b.clone().sub(a), L = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg), mat);
  m.position.copy(a.clone().add(b).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); grp.add(m); return m;
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

// tierra cortada: estratos, piedras, raíces y franja de hierba arriba (la textura cubre 6 m de alto)
function soilTex(seed, grass = true) {
  const [c, g] = canvas(1024, 1024), r = mulberry32(seed);
  const strata = [['#6a4e36', 0], ['#7a5a3e', 0.18], ['#6c5038', 0.36], ['#8a6c4c', 0.5], ['#6a523c', 0.66], ['#584638', 0.82]];
  strata.forEach(([cc, y0], i) => { g.fillStyle = cc; g.beginPath(); g.moveTo(0, y0 * 1024 + 10 * Math.sin(i)); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y0 * 1024 + 14 * Math.sin(x / 90 + i * 2) + 6 * r()); g.lineTo(1024, 1024); g.lineTo(0, 1024); g.fill(); });
  for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '210,180,140'},${0.05 + 0.08 * r()})`; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 2, 2); }
  for (let i = 0; i < 160; i++) {                                   // piedras incrustadas
    const x = r() * 1024, y = 60 + r() * 960, rr = 5 + r() ** 2 * 34, v = 70 + r() * 60;
    g.fillStyle = `rgb(${v},${v * 0.92},${v * 0.85})`; g.beginPath(); g.ellipse(x, y, rr, rr * (0.55 + 0.35 * r()), r() * 3, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,240,220,0.18)'; g.beginPath(); g.ellipse(x - rr * 0.25, y - rr * 0.25, rr * 0.45, rr * 0.25, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, rr, rr * 0.7, 0, 0, 7); g.stroke();
  }
  g.strokeStyle = 'rgba(30,20,12,0.7)';
  for (let i = 0; i < 26; i++) { let x = r() * 1024, y = 10 + r() * 90; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (r() - 0.5) * 40; y += 12 + r() * 26; g.lineTo(x, y); } g.stroke(); }
  if (grass) { g.fillStyle = '#26301c'; g.fillRect(0, 0, 1024, 14); for (let x = 0; x < 1024; x += 3) { g.strokeStyle = `rgba(${50 + 40 * r()},${70 + 50 * r()},40,0.9)`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 16); g.lineTo(x + (r() - 0.5) * 6, -2 - r() * 6); g.stroke(); } }
  return c;
}
function concreteTex(seed, cracks = 0) {
  const [c, g] = canvas(1024, 256), r = mulberry32(seed);
  g.fillStyle = '#6e6c68'; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 14000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.04 + 0.06 * r()})`; g.fillRect(r() * 1024, r() * 256, 2, 2); }
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3; for (let x = 0; x < 1024; x += 256) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, 1024, 10); g.fillRect(0, 246, 1024, 10);
  for (let k = 0; k < cracks; k++) {                                // grietas de peso en la losa
    let x = 180 + r() * 660, y = 0; g.strokeStyle = 'rgba(10,8,6,0.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y);
    while (y < 256) { x += (r() - 0.5) * 50; y += 18 + r() * 30; g.lineTo(x, y); if (r() < 0.25) { g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 80, y + 30); g.moveTo(x, y); } }
    g.stroke();
  }
  return c;
}
function wallpaperTex() {
  const [c, g] = canvas(1024, 512), r = mulberry32(41);
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#6a4a32'); gr.addColorStop(1, '#4a3222'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let x = 0; x < 1024; x += 64) { g.fillStyle = 'rgba(255,220,170,0.06)'; g.fillRect(x, 0, 24, 512); }
  for (let y = 20; y < 512; y += 64) for (let x = (y / 64 % 2) * 32 + 16; x < 1024; x += 64) { g.fillStyle = 'rgba(255,214,150,0.12)'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${0.04 * r()})`; g.fillRect(r() * 1024, r() * 512, 2, 2); }
  g.fillStyle = '#3a2416'; g.fillRect(0, 440, 1024, 72);                // zócalo de madera
  g.fillStyle = 'rgba(255,200,140,0.15)'; g.fillRect(0, 440, 1024, 4);
  return c;
}
function woodTex(seed, base = '#7a5434') {
  const [c, g] = canvas(512, 128), r = mulberry32(seed);
  g.fillStyle = base; g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '40,24,12' : '160,120,80'},${0.15 + 0.2 * r()})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = r() * 128; g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 60 + i) * 4); g.stroke(); }
  return c;
}
function rockTex(seed) {
  const [c, g] = canvas(512, 512), r = mulberry32(seed);
  g.fillStyle = '#4e525c'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2200; i++) { const v = 45 + r() * 70; g.fillStyle = `rgba(${v},${v + 2},${v + 8},${0.5 * r()})`; g.beginPath(); g.arc(r() * 512, r() * 512, 2 + r() * 10, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(0,0,0,0.6)'; for (let i = 0; i < 30; i++) { g.lineWidth = 1 + r() * 2; g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
  return c;
}

const world = new THREE.Group(); scene.add(world);
// ------------------------------------------------------------------ medidas del corte
const ZF = 1.0;                                   // plano del corte (cara frontal)
const RX = 2.45, RY = 2.8, SL = 3.15;             // sala: x[-RX,RX], y[0,RY]; superficie / azotea en y = SL
const RZ0 = -1.8;                                 // pared del fondo de la sala
const HATCH = { x0: 1.3, x1: 2.4, z0: -0.55 };    // trampilla (abierta hasta el corte para verla de frente)
const LAD = { b: V3(1.62, 0, 0), t: V3(2.12, SL, 0), top: SL + 0.95, zr: 0.22 };
const ladX = (y) => LAD.b.x + (LAD.t.x - LAD.b.x) * (y / SL);
const RUNG_Y = Array.from({ length: 10 }, (_, i) => 0.3 + i * 0.3);
const BEAM = { x0: -1.75, x1: 1.75, y0: SL + 1.85, h: 0.22, z: 0, d: 0.3 };
const DESK = { x0: -1.75, x1: -0.75, y: 0.76, z0: -0.75, z1: 0.25 };
const STOOL = { x: -0.25, y: 0.46 };

// ---- tierra y cortes
const soilMat = stdM('#ffffff', { map: cvTex(soilTex(5), [1, 1]), roughness: 0.95 });
const soilMatB = stdM('#ffffff', { map: cvTex(soilTex(6, false), [1, 1]), roughness: 0.95 });
const cutDark = stdM('#2a2420', { roughness: 1 });
const concMat = stdM('#ffffff', { map: cvTex(concreteTex(7, 0), [1, 1]), roughness: 0.9 });
const slabMat = stdM('#ffffff', { map: cvTex(concreteTex(8, 6), [1, 1]), roughness: 0.9 });
{
  // bloques de tierra a los lados y debajo (la cara frontal es el corte)
  const L = box(world, soilMat, -9, -RX - 0.18, -2.8, SL, -7, ZF);
  const R = box(world, soilMat, RX + 0.18, 9, -2.8, SL, -7, ZF);
  const B = box(world, soilMatB, -RX - 0.18, RX + 0.18, -2.8, -0.3, -7, ZF);
  for (const m of [L, R, B]) { const w = m.geometry.parameters.width, h = m.geometry.parameters.height; m.material = m.material.clone(); m.material.map = m.material.map.clone(); m.material.map.repeat.set(w / 6, h / 6); m.material.map.needsUpdate = true; }
  // muros de hormigón de la sala (grosor visible en el corte)
  box(world, concMat, -RX - 0.18, -RX, -0.3, SL, RZ0 - 0.2, ZF);
  box(world, concMat, RX, RX + 0.18, -0.3, SL, RZ0 - 0.2, ZF);
  box(world, concMat, -RX, RX, -0.3, 0, RZ0 - 0.2, ZF);                                   // suelo
  // losa del techo con trampilla abierta hasta el corte
  box(world, slabMat, -RX - 0.18, HATCH.x0, RY, SL, RZ0 - 0.2, ZF);
  box(world, slabMat, HATCH.x1, RX + 0.18, RY, SL, RZ0 - 0.2, ZF);
  box(world, slabMat, HATCH.x0, HATCH.x1, RY, SL, RZ0 - 0.2, HATCH.z0);
}
// ---- superficie (barro, hierba) hasta el horizonte
function groundTex() {
  const [c, g] = canvas(1024, 1024), r = mulberry32(12);
  g.fillStyle = '#2a2e26'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 30000; i++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(70,90,50,${0.2 * r()})` : `rgba(20,18,14,${0.25 * r()})`; g.fillRect(r() * 1024, r() * 1024, 3, 2); }
  return c;
}
const groundMat = stdM('#ffffff', { map: cvTex(groundTex(), [60, 60]), roughness: 0.85 });
box(world, groundMat, -200, -RX - 0.18, SL - 0.05, SL, -300, ZF - 0.001);
box(world, groundMat, RX + 0.18, 200, SL - 0.05, SL, -300, ZF - 0.001);
box(world, groundMat, -RX - 0.18, RX + 0.18, SL - 0.05, SL, -300, RZ0 - 0.2);
// azotea de hormigón sobre la sala + bordillo de la trampilla
const terrMat = stdM('#ffffff', { map: cvTex(concreteTex(9, 0), [4, 2]), roughness: 0.55, metalness: 0.2 });
box(world, terrMat, -RX - 0.18, HATCH.x0, SL, SL + 0.03, RZ0 - 0.2, ZF);
box(world, terrMat, HATCH.x1, RX + 0.18, SL, SL + 0.03, RZ0 - 0.2, ZF);
box(world, terrMat, HATCH.x0, HATCH.x1, SL, SL + 0.03, RZ0 - 0.2, HATCH.z0);
const curbMat = stdM('#5a5e66', { roughness: 0.6, metalness: 0.6 });
box(world, curbMat, HATCH.x0 - 0.06, HATCH.x0, SL, SL + 0.12, RZ0 - 0.2, ZF - 0.02);
box(world, curbMat, HATCH.x1, HATCH.x1 + 0.06, SL, SL + 0.12, RZ0 - 0.2, ZF - 0.02);
box(world, curbMat, HATCH.x0 - 0.06, HATCH.x1 + 0.06, SL, SL + 0.12, HATCH.z0 - 0.06, HATCH.z0);
// charcos (reflejan el cielo)
const puddleMat = new THREE.MeshStandardMaterial({ color: col('#6a7898'), roughness: 0.15, metalness: 0.6 });
for (const [x, z, s] of [[-4.6, -3.5, 0.9], [5.2, -6, 1.2], [-7, -9, 1.6]]) { const p = new THREE.Mesh(new THREE.CircleGeometry(s, 24), puddleMat); p.rotation.x = -Math.PI / 2; p.scale.set(1.4, 1, 1); p.position.set(x, SL + 0.035, z); world.add(p); }

// ---- sala de abajo (refugio tibio)
const wallMat = stdM('#ffffff', { map: cvTex(wallpaperTex(), [2, 1]), roughness: 0.9 });
box(world, wallMat, -RX, RX, 0, RY, RZ0 - 0.05, RZ0);
const floorWood = stdM('#ffffff', { map: cvTex(woodTex(3, '#5a3a24'), [6, 10]), roughness: 0.7 });
box(world, floorWood, -RX, RX, 0, 0.012, RZ0, ZF - 0.01);
// alfombra
const rugC = (() => { const [c, g] = canvas(512, 256); g.fillStyle = '#6a2a22'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#d8a050'; g.lineWidth = 8; g.strokeRect(18, 18, 476, 220); g.strokeStyle = 'rgba(216,160,80,0.5)'; g.lineWidth = 3; g.strokeRect(40, 40, 432, 176); for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(256, 128, 20 + i * 14, 0, 7); g.stroke(); } return c; })();
box(world, stdM('#ffffff', { map: cvTex(rugC) }), -1.6, 0.9, 0.012, 0.02, -1.0, 0.7);
// escritorio
const deskMat = stdM('#ffffff', { map: cvTex(woodTex(4, '#8a5e38'), [1, 1]), roughness: 0.6 });
box(world, deskMat, DESK.x0, DESK.x1, DESK.y - 0.05, DESK.y, DESK.z0, DESK.z1);
for (const [x, z] of [[DESK.x0 + 0.05, DESK.z0 + 0.05], [DESK.x1 - 0.05, DESK.z0 + 0.05], [DESK.x0 + 0.05, DESK.z1 - 0.05], [DESK.x1 - 0.05, DESK.z1 - 0.05]]) box(world, deskMat, x - 0.03, x + 0.03, 0, DESK.y - 0.05, z - 0.03, z + 0.03);
box(world, deskMat, DESK.x0 + 0.05, DESK.x0 + 0.4, 0.35, DESK.y - 0.05, DESK.z0 + 0.05, DESK.z1 - 0.05);   // cajonera
// lámpara de escritorio (articulada)
const lampMat = stdM('#c89030', { roughness: 0.3, metalness: 0.8 });
cyl(world, lampMat, -1.6, DESK.y, DESK.y + 0.03, -0.45, 0.08);
rod(world, lampMat, V3(-1.6, DESK.y + 0.03, -0.45), V3(-1.5, DESK.y + 0.42, -0.35), 0.012);
rod(world, lampMat, V3(-1.5, DESK.y + 0.42, -0.35), V3(-1.25, DESK.y + 0.48, -0.15), 0.012);
const shade = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.14, 20, 1, true), stdM('#c89030', { side: THREE.DoubleSide, roughness: 0.3, metalness: 0.7 }));
shade.position.set(-1.2, DESK.y + 0.42, -0.12); shade.rotation.z = 0.5; world.add(shade);
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), basic(col('#fff0c8'))); bulb.position.set(-1.18, DESK.y + 0.38, -0.1); world.add(bulb);
// maqueta que construye: casita de bloques + bloques sueltos, papeles, taza
const blockC = ['#d8b070', '#c06a40', '#6a8aa8', '#e8d8b0'];
const MODEL = V3(-1.05, DESK.y, -0.15);
[[0, 0, 0, 0], [0.09, 0, 0, 1], [-0.09, 0, 0, 2], [0, 0.07, 0, 3], [0.09, 0.07, 0, 0], [-0.09, 0.07, 0, 1], [0.045, 0.14, 0, 2], [-0.045, 0.14, 0, 3]].forEach(([x, y, z, c]) => box(world, stdM(blockC[c], { roughness: 0.5 }), MODEL.x + x - 0.04, MODEL.x + x + 0.04, MODEL.y + y, MODEL.y + y + 0.065, MODEL.z - 0.04, MODEL.z + 0.04));
{ const roof = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.1, 4), stdM('#c06a40')); roof.position.set(MODEL.x, MODEL.y + 0.26, MODEL.z); roof.rotation.y = Math.PI / 4; world.add(roof); }
box(world, stdM('#e8e0cc'), -1.45, -1.2, DESK.y, DESK.y + 0.006, 0.0, 0.18).rotation.y = 0.2;
box(world, stdM('#d8d0bc'), -0.98, -0.8, DESK.y, DESK.y + 0.006, 0.02, 0.2).rotation.y = -0.15;
cyl(world, stdM('#e85a3a'), -0.88, DESK.y, DESK.y + 0.1, -0.4, 0.04);
// taburete
const stoolMat = stdM('#5a3a24', { roughness: 0.6 });
cyl(world, stoolMat, STOOL.x, STOOL.y - 0.04, STOOL.y, -0.1, 0.17);
for (const a of [0.5, 2.6, 4.6]) rod(world, stoolMat, V3(STOOL.x + Math.cos(a) * 0.12, STOOL.y - 0.04, -0.1 + Math.sin(a) * 0.12), V3(STOOL.x + Math.cos(a) * 0.17, 0, -0.1 + Math.sin(a) * 0.17), 0.018);
// estantes con libros y plantas, tablero de corcho con bocetos, cuadros, guirnalda
const shelfMat = stdM('#6a4428', { roughness: 0.7 });
const BOOKS = ['#a83a2a', '#2a5a8a', '#d8a040', '#3a7a4a', '#7a3a7a', '#c8c0a8', '#2a2a2a'];
for (const [sx, sy, w] of [[-2.3, 1.75, 1.1], [-2.3, 2.25, 1.1], [0.15, 1.95, 1.0]]) {
  box(world, shelfMat, sx, sx + w, sy, sy + 0.03, RZ0, RZ0 + 0.25);
  const r = mulberry32(Math.round(sx * 100 + sy * 10)); let x = sx + 0.05;
  while (x < sx + w - 0.3) { const bw = 0.03 + 0.03 * r(), bh = 0.18 + 0.1 * r(); box(world, stdM(BOOKS[Math.floor(r() * BOOKS.length)], { roughness: 0.7 }), x, x + bw, sy + 0.03, sy + 0.03 + bh, RZ0 + 0.03, RZ0 + 0.2); x += bw + 0.005; }
  const pot = cyl(world, stdM('#b86a40'), sx + w - 0.15, sy + 0.03, sy + 0.15, RZ0 + 0.12, 0.05, 0.07);
  for (let k = 0; k < 6; k++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), stdM('#3a7a3a')); lf.scale.set(0.5, 1.4, 0.5); lf.position.set(sx + w - 0.15 + 0.06 * Math.cos(k), sy + 0.22 + 0.03 * k % 3, RZ0 + 0.12 + 0.04 * Math.sin(k)); lf.rotation.z = Math.cos(k * 2) * 0.6; world.add(lf); void pot; }
}
const corkC = (() => { const [c, g] = canvas(512, 384), r = mulberry32(55); g.fillStyle = '#b08050'; g.fillRect(0, 0, 512, 384); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(80,50,20,${0.2 * r()})`; g.fillRect(r() * 512, r() * 384, 3, 3); } g.strokeStyle = '#5a3a20'; g.lineWidth = 16; g.strokeRect(0, 0, 512, 384);
  for (let i = 0; i < 6; i++) { const x = 40 + (i % 3) * 150, y = 40 + Math.floor(i / 3) * 170; g.save(); g.translate(x + 60, y + 70); g.rotate((r() - 0.5) * 0.2); g.fillStyle = '#f0e8d8'; g.fillRect(-60, -70, 120, 140); g.strokeStyle = '#3a5a8a'; g.lineWidth = 3; g.strokeRect(-40, -20, 80, 60); g.beginPath(); g.moveTo(-48, -20); g.lineTo(0, -55); g.lineTo(48, -20); g.stroke(); g.fillStyle = '#d84a3a'; g.beginPath(); g.arc(0, -64, 6, 0, 7); g.fill(); g.restore(); }
  return c; })();
box(world, stdM('#ffffff', { map: cvTex(corkC), roughness: 0.9 }), -1.6, -0.6, 1.05, 1.6, RZ0, RZ0 + 0.03);
for (const [x, y, c2] of [[-0.3, 1.2, '#d8a060'], [0.35, 1.3, '#6a8aa8']]) { box(world, stdM('#2a1a10'), x - 0.2, x + 0.2, y - 0.25, y + 0.25, RZ0, RZ0 + 0.03); box(world, stdM(c2, { emissive: col(c2), emissiveIntensity: 0.15 }), x - 0.16, x + 0.16, y - 0.21, y + 0.21, RZ0 + 0.03, RZ0 + 0.04); }
const garland = [];
for (let i = 0; i < 22; i++) { const x = -2.3 + i * 0.2, y = RY - 0.12 - 0.08 * Math.sin(Math.PI * ((i % 6) / 5)); const b = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), basic(col('#ffc070'))); b.position.set(x, y, RZ0 + 0.06); world.add(b); garland.push(b); }
// caja, radiador, cojín
box(world, stdM('#8a6a48'), 0.75, 1.15, 0, 0.32, -1.5, -1.1);
box(world, stdM('#8a6a48'), 0.82, 1.08, 0.32, 0.52, -1.45, -1.15);
for (let k = 0; k < 8; k++) box(world, stdM('#c8c0b0', { metalness: 0.5, roughness: 0.4 }), -0.25 + k * 0.08, -0.2 + k * 0.08, 0.15, 0.6, RZ0, RZ0 + 0.08);

// ---- escalera metálica (rieles + peldaños reales)
const ladMat = stdM('#8a9098', { roughness: 0.35, metalness: 0.85 });
for (const zz of [-LAD.zr, LAD.zr]) {
  const a = V3(LAD.b.x, 0, zz), b = V3(ladX(LAD.top), LAD.top, zz);
  rod(world, ladMat, a, b, 0.025);
}
const RUNGS3D = RUNG_Y.map((y) => rod(world, ladMat, V3(ladX(y), y, -LAD.zr), V3(ladX(y), y, LAD.zr), 0.018));
const ladTopY = (y) => ladX(y);

// ---- viga y rocas (arriba)
const beamMat = stdM('#ffffff', { map: cvTex(woodTex(9, '#4a3020'), [3, 1]), roughness: 0.75 });
const beamG = new THREE.Group(); world.add(beamG);
box(beamG, beamMat, BEAM.x0, BEAM.x1, 0, BEAM.h, -BEAM.d / 2, BEAM.d / 2);
for (const x of [BEAM.x0 + 0.15, -0.6, 0.6, BEAM.x1 - 0.15]) box(beamG, stdM('#3a3c42', { metalness: 0.8, roughness: 0.4 }), x - 0.04, x + 0.04, -0.01, BEAM.h + 0.01, -BEAM.d / 2 - 0.01, BEAM.d / 2 + 0.01);
beamG.position.set(0, BEAM.y0, BEAM.z);
const rockMat = stdM('#ffffff', { map: cvTex(rockTex(13), [1, 1]), roughness: 0.75, metalness: 0.05, color: col('#c0c8d8') });
function rockGeo(r, seed) {
  const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position, rr = mulberry32(seed);
  const ph = [rr() * 6, rr() * 6, rr() * 6];
  for (let i = 0; i < p.count; i++) { const v = V3(p.getX(i), p.getY(i), p.getZ(i)).normalize(); const n = 0.9 + 0.05 * Math.sin(v.x * 3 + ph[0]) + 0.05 * Math.sin(v.y * 4 + ph[1]) * Math.cos(v.z * 3 + ph[2]); p.setXYZ(i, v.x * r * Math.min(1, n), v.y * r * Math.min(1, n), v.z * r * Math.min(1, n) * 0.9); }
  g.computeVertexNormals(); return g;
}
// pila de rocas: círculos que se tocan (sin atravesarse), sobre la viga
const ROCKS = [];
{
  const top = BEAM.h, add = (x, y, r) => { ROCKS.push({ x, y, r }); };
  const r1 = 0.32, r2 = 0.34, r3 = 0.36, r4 = 0.38;
  const L1 = [-1.02, -0.34, 0.34, 1.02]; L1.forEach((x) => add(x, top + r1, r1));
  const dy2 = Math.sqrt((r1 + r2) ** 2 - 0.34 ** 2); [-0.68, 0, 0.68].forEach((x) => add(x, top + r1 + dy2, r2));
  const dy3 = Math.sqrt((r2 + r3) ** 2 - 0.34 ** 2); [-0.34, 0.34].forEach((x) => add(x, top + r1 + dy2 + dy3, r3));
  const dy4 = Math.sqrt((r3 + r4) ** 2 - 0.34 ** 2); add(0, top + r1 + dy2 + dy3 + dy4, r4);
  // la que cae a los 6.0 s: se apoya en la viga y en la roca derecha de abajo
  const rf = 0.27, d = r1 + rf, dyf = (top + rf) - (top + r1); add(1.02 + Math.sqrt(d * d - dyf * dyf), top + rf, rf);
}
ROCKS.forEach((k, i) => { k.m = new THREE.Mesh(rockGeo(k.r, 100 + i), rockMat); k.m.position.set(k.x, k.y, 0); k.m.rotation.set(i * 1.3, i * 0.7, i * 2.1); beamG.add(k.m); });
const FALL_ROCK = ROCKS.length - 1;
const BREAK_ORDER = [9, 7, 8, FALL_ROCK, 4, 6, 5, 0, 3, 1, 2];

// ---- superficie: farola, depósito, valla, árboles, colinas, ciudad lejana
const ironMat = stdM('#2a2c30', { roughness: 0.5, metalness: 0.7 });
cyl(world, ironMat, -2.15, SL, SL + 2.9, -0.9, 0.05, 0.04);
rod(world, ironMat, V3(-2.15, SL + 2.85, -0.9), V3(-1.75, SL + 2.95, -0.9), 0.025);
const lampHead = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.16, 12, 1, true), stdM('#2a2c30', { side: THREE.DoubleSide })); lampHead.position.set(-1.72, SL + 2.88, -0.9); world.add(lampHead);
const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), basic(col('#b8d0ff'))); lampBulb.position.set(-1.72, SL + 2.82, -0.9); world.add(lampBulb);
cyl(world, stdM('#4a5058', { metalness: 0.6, roughness: 0.5 }), 4.2, SL, SL + 1.6, -3.4, 0.9);
for (let k = 0; k < 4; k++) cyl(world, ironMat, 3.6 + k * 0.4, SL, SL + 1.0, -2.6 + (k % 2) * 0.3, 0.03);
for (let x = -9; x <= 9; x += 0.9) { if (Math.abs(x) < 2.8) continue; box(world, stdM('#3a3026'), x - 0.04, x + 0.04, SL, SL + 1.0, -5.0, -4.94); }
box(world, stdM('#3a3026'), -9, -2.8, SL + 0.75, SL + 0.82, -5.0, -4.95); box(world, stdM('#3a3026'), 2.8, 9, SL + 0.75, SL + 0.82, -5.0, -4.95);
const treeMat = stdM('#1c2a20', { roughness: 0.9 }), trunkMat = stdM('#2a2018');
const TREES = [];
{ const r = mulberry32(88);
  for (let i = 0; i < 36; i++) { const x = (r() - 0.5) * 60, z = -8 - r() * 50; if (Math.abs(x) < 3 && z > -12) continue; const s = 1 + r() * 1.6; cyl(world, trunkMat, x, SL, SL + 0.8 * s, z, 0.08 * s); const t = new THREE.Mesh(new THREE.ConeGeometry(0.9 * s, 2.6 * s, 9), treeMat); t.position.set(x, SL + 0.8 * s + 1.2 * s, z); world.add(t); TREES.push(t); } }
function hills(z, h, colr, seed, amp) {
  const pts = [], r = mulberry32(seed); const shp = new THREE.Shape(); shp.moveTo(-260, 0);
  for (let x = -260; x <= 260; x += 8) shp.lineTo(x, h * (0.5 + 0.5 * Math.sin(x / 37 + seed) * Math.sin(x / 13 + seed * 2)) + amp * r());
  shp.lineTo(260, 0); shp.lineTo(-260, 0); void pts;
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shp), new THREE.MeshStandardMaterial({ color: col(colr), roughness: 1 })); m.position.set(0, SL - 0.1, z); world.add(m); return m;
}
const HILLS = [hills(-90, 9, '#1a2230', 3, 2), hills(-160, 22, '#161c28', 7, 4), hills(-240, 38, '#121620', 11, 6)];
// ciudad lejana con ventanitas
const cityC = (() => { const [c, g] = canvas(2048, 256), r = mulberry32(21); g.clearRect(0, 0, 2048, 256); let x = 0; while (x < 2048) { const w = 30 + r() * 70, h = 40 + r() * 200; g.fillStyle = '#0e1220'; g.fillRect(x, 256 - h, w, h); for (let yy = 256 - h + 8; yy < 250; yy += 12) for (let xx = x + 5; xx < x + w - 6; xx += 10) if (r() < 0.25) { g.fillStyle = `rgba(255,${190 + 40 * r()},120,${0.5 + 0.5 * r()})`; g.fillRect(xx, yy, 4, 6); } x += w + 4; } return c; })();
const cityMat = new THREE.MeshBasicMaterial({ map: cvTex(cityC), transparent: true, toneMapped: false, fog: false, color: col('#8890a0') });
const city = new THREE.Mesh(new THREE.PlaneGeometry(260, 32), cityMat); city.position.set(40, SL + 12, -200); world.add(city);

// ---- cielo: tormenta (cúpula) + amanecer (cúpula interior que aparece) + sol + nubes
function skyTex(stops) { const [c, g] = canvas(16, 512); const gr = g.createLinearGradient(0, 0, 0, 512); stops.forEach(([o, cc]) => gr.addColorStop(o, cc)); g.fillStyle = gr; g.fillRect(0, 0, 16, 512); return cvTex(c); }
const skyStorm = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex([[0, '#0a0e18'], [0.35, '#1a2438'], [0.5, '#34425c'], [0.56, '#1a2030'], [1, '#0a0c10']]), side: THREE.BackSide, fog: false, toneMapped: false }));
world.add(skyStorm);
const skyDawn = new THREE.Mesh(new THREE.SphereGeometry(390, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex([[0, '#2a3a6a'], [0.25, '#6a6a9a'], [0.4, '#e89a6a'], [0.48, '#ffc880'], [0.52, '#ffe0a8'], [0.56, '#4a3a30'], [1, '#100c0a']]), side: THREE.BackSide, fog: false, toneMapped: false, transparent: true, opacity: 0, depthWrite: false }));
world.add(skyDawn);
const SUN_POS = V3(-150, SL + 14, -330);
const sun = new THREE.Mesh(new THREE.CircleGeometry(16, 48), basic(col('#fff2c8'), { fog: false, transparent: true, opacity: 0 })); sun.position.copy(SUN_POS); sun.lookAt(0, SL, 0); world.add(sun);
function cloudTex(seed, dark) {
  const [c, g] = canvas(512, 256), r = mulberry32(seed);
  for (let i = 0; i < 46; i++) { const x = 60 + r() * 392, y = 90 + r() * 110 - (Math.abs(x - 256) < 120 ? 30 * r() : 0), rr = 30 + r() * 60; const gr = g.createRadialGradient(x, y - rr * 0.3, 0, x, y, rr);
    gr.addColorStop(0, dark ? 'rgba(120,135,165,0.9)' : 'rgba(255,230,200,0.9)'); gr.addColorStop(0.6, dark ? 'rgba(40,48,66,0.8)' : 'rgba(240,170,120,0.6)'); gr.addColorStop(1, 'rgba(20,24,34,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
  return cvTex(c);
}
const CLOUDS = [];
{ const r = mulberry32(61), texs = [cloudTex(1, true), cloudTex(2, true), cloudTex(3, true)];
  for (let i = 0; i < 28; i++) {
    const near = i < 10, m = new THREE.SpriteMaterial({ map: texs[i % 3], transparent: true, depthWrite: false, fog: false, opacity: 0.8, color: col('#b8c4dc') });
    const s = new THREE.Sprite(m); const x = (r() - 0.5) * (near ? 30 : 160), y = near ? SL + 9 + r() * 7 : SL + 18 + r() * 40, z = near ? -14 - r() * 16 : -60 - r() * 120;
    const sc = near ? 10 + r() * 8 : 40 + r() * 50; s.scale.set(sc, sc * 0.5, 1); s.position.set(x, y, z); s.userData = { x, y, z, v: 0.2 + r() * 0.5, dir: x < 0 ? -1 : 1 }; s.renderOrder = 1; world.add(s); CLOUDS.push(s);
  } }

// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#8a9cc4'), col('#1a1a22'), 0.9); scene.add(hemi);
const backL = new THREE.DirectionalLight(col('#b8d0ff'), 2.2); backL.position.set(-4, 14, -12); scene.add(backL);      // contraluz azul hielo
const keyL = new THREE.DirectionalLight(col('#a8b8d8'), 0.55); keyL.position.set(3, 9, 12); scene.add(keyL);
const fillL = new THREE.DirectionalLight(col('#9aa8c8'), 1.3); fillL.position.set(-1, 2, 14); scene.add(fillL);           // luz de corte (cara frontal de tierra)
const rockRim = new THREE.DirectionalLight(col('#c8dcff'), 1.6); rockRim.position.set(6, 12, 3); scene.add(rockRim);         // borde azul hielo arriba
const sunL = new THREE.DirectionalLight(col('#ffb070'), 0); sunL.position.set(-14, 5, -10); scene.add(sunL);
const warmHemi = new THREE.HemisphereLight(col('#ffc890'), col('#4a3020'), 0); scene.add(warmHemi);
const PLT = (c, i, d, dec, x, y, z) => { const l = new THREE.PointLight(col(c), i, d, dec); l.position.set(x, y, z); scene.add(l); return l; };
const LG = {
  desk: PLT('#ffb060', 7, 5, 1.4, -1.2, DESK.y + 0.35, -0.05), room: PLT('#ff9a50', 5, 7, 1.2, 0.2, RY - 0.3, -0.6), roomB: PLT('#ffb070', 2.5, 6, 1.2, 1.8, 1.2, 0.4),
  bolt: PLT('#c8dcff', 0, 40, 1.0, 2, SL + 8, -6), gold: PLT('#ffb040', 0, 8, 1.3, 0.3, SL + 2.2, 0.8), dust: PLT('#ffc060', 0, 3, 1.5, -1.1, DESK.y + 0.5, 0),
  streetL: PLT('#9ab8ff', 3, 6, 1.4, -1.72, SL + 2.7, -0.7),
};

// ------------------------------------------------------------------ partículas
function points(n, size, map, order = 6, blend = THREE.AdditiveBlending) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending: blend, depthWrite: false, toneMapped: false, fog: false }));
  p.frustumCulled = false; p.renderOrder = order; scene.add(p); return p;
}
function seeds(n, s) { const r = mulberry32(s), a = []; for (let i = 0; i < n; i++) a.push({ a: r(), b: r(), c: r(), d: r(), e: r() }); return a; }
const RAIN_N = 1400, GOLD_N = 1600, DUST_N = 500, TRICK_N = 160;
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAIN_N * 6), 3));
const rainMat = new THREE.LineBasicMaterial({ color: col('#a8c0e8'), transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false, fog: false });
const rain = new THREE.LineSegments(rainGeo, rainMat); rain.frustumCulled = false; rain.renderOrder = 7; scene.add(rain);
const RAS = seeds(RAIN_N, 31);
const goldPts = points(GOLD_N, 0.05, DOT, 8), goldGlow = points(GOLD_N, 0.2, SOFT, 7);
const GOS = seeds(GOLD_N, 37);
const dustPts = points(DUST_N, 0.025, DOT, 6), DUS = seeds(DUST_N, 41);
const trickPts = points(TRICK_N, 0.03, DOT, 8), TRS = seeds(TRICK_N, 43);

// ------------------------------------------------------------------ planos de personaje
function actorPlane(order, CW = 2048, SZ = 3.6) {
  const c = document.createElement('canvas'); c.width = c.height = CW;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = order; scene.add(m);
  return { c, g: c.getContext('2d'), tex, m, center: V3(0, 0, 0), CW, SZ, PXM: CW / SZ };
}
const PL = [actorPlane(9), actorPlane(10)];          // 0: protector, 1: joven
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
const TOP = SL + 0.03;                                   // superficie de la azotea

// ------------------------------------------------------------------ guion
let EV = null, SH = null, KICKS = [], PUSHES = [];
const T = { DROP: 10.0, END: 23.9 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.14) : 0);
const mix = mixP;
const PS = {
  sitWork: { lean: 22, head: 14, ua_l: 40, fa_l: 50, ua_r: 46, fa_r: 44, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  sitLook: { lean: -4, head: -34, ua_l: 22, fa_l: 40, ua_r: 26, fa_r: 40, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  stand: { lean: 2, head: -4, ua_l: 10, fa_l: 14, ua_r: -6, fa_r: 18, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  run: { lean: 14, head: -4, ua_l: 30, fa_l: 60, ua_r: -30, fa_r: 60, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  climb: { lean: 10, head: -14, ua_l: 120, fa_l: 20, ua_r: 120, fa_r: 20, th_l: 40, sh_l: -60, th_r: 20, sh_r: -30 },
  peek: { lean: 4, head: -10, ua_l: 110, fa_l: 30, ua_r: 120, fa_r: 20, th_l: 30, sh_l: -50, th_r: 10, sh_r: -20 },
  calm: { lean: -1, head: -6, ua_l: 6, fa_l: 10, ua_r: -4, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  horizon: { lean: -2, head: -10, ua_l: 4, fa_l: 8, ua_r: -2, fa_r: 10, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
};
// sostener la viga: bend 0 (erguido, brazos rectos) .. 1 (rodillas casi dobladas)
function holdPose(bend) {
  return { lean: 6 + 6 * bend, head: 26 + 12 * bend, ua_l: 150, fa_l: 10, ua_r: 150, fa_r: 10,
    th_l: -18 + 16 * bend, sh_l: 8 - 40 * bend, th_r: 16 + 34 * bend, sh_r: -10 - 62 * bend };
}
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
const STRIDE = 0.34, walkPh = (d) => d / STRIDE * Math.PI;

// ---- geometría del cuerpo (unidades del rig -> metros)
function bodyGeo(pose) {
  const J = joints(pose, 1), fy = Math.max(J.ft_l[1], J.ft_r[1]);
  return { sh: [J.sh[0] * MPU, (fy - J.sh[1]) * MPU], hip: (fy - J.hip[1]) * MPU, J };
}
const REACH = 0.97 * (SEG.uarm + SEG.farm) * MPU, HX = [0.16, 0.28];     // manos delante del hombro
const P_X = -0.32, Y_X = 0.8;                                           // protector y joven bajo la viga

// ---- carga: flexión del protector en el tiempo
function strainBend(t) {
  if (t < EV.fall) return 0.42 + 0.05 * Math.sin(t * 2.1) + 0.02 * Math.sin(t * 17);
  if (t < EV.grip) { const b = 0.42 + 0.4 * easeOut(prog(t, EV.fall, EV.fall + 0.25)) - 0.08 * smooth(prog(t, EV.fall + 0.3, EV.buckle[1])); return b + 0.025 * Math.sin(t * 23) + 0.02 * Math.sin(t * 2.7); }
  const help = smooth(prog(t, EV.grip, EV.push[0])), base = lerp(0.74, 0.62, help) - 0.4 * smooth(prog(t, EV.push[0], EV.push[1]));
  let ext = 0; for (const k of PUSHES) { const d = t - k; if (d > -0.06 && d < 0.5) ext = Math.max(ext, d < 0 ? 1 + d / 0.06 : Math.exp(-d / 0.16)); }
  return clamp(base - 0.22 * ext, 0, 1);
}
function beamY(t) {
  if (t >= EV.clear) return null;
  const g = bodyGeo(holdPose(strainBend(t)));
  return TOP + g.sh[1] + Math.sqrt(REACH * REACH - (HX[1] + 0.0) ** 2) - 0.01;
}

// ---- escalera
const climbHip = (t) => {                         // altura de la cadera del joven en la escalera
  if (t < EV.climb[0]) return 0.77;
  if (t < EV.peek) return lerp(0.77, 2.45, prog(t, EV.climb[0], EV.peek));
  if (t < EV.top[0]) return lerp(2.45, 2.78, prog(t, EV.peek, EV.top[0]));
  if (t < T.DROP) return 2.78 + 0.03 * Math.sin(t * 6);
  return lerp(2.78, TOP + 0.77, easeInOut(prog(t, T.DROP, T.DROP + 0.32)));
};
const hipLadX = (y) => ladX(y) - 0.4;
const X_OUT = HATCH.x0 - 0.2;                     // donde pisa la azotea al salir (fuera del hueco)
function railPt(y) { return V3(ladX(y), y, 0); }
// agarre alternado: cada mano/pie se queda en su peldaño y salta al siguiente con un arco
function grip(level, off, maxY) {
  const u = (level - 0.3 - off) / 0.6, k = Math.floor(u), f = u - k;
  const y0 = Math.min(0.3 + off + 0.6 * k, maxY), y1 = Math.min(0.3 + off + 0.6 * (k + 1), maxY);
  const m = smooth(prog(f, 0.72, 1.0));
  const y = lerp(Math.max(0.3, y0), Math.max(0.3, y1), m);
  return { y, lift: Math.sin(Math.PI * m) * 0.08 };
}

// ---- posición y pose del joven
function youngAt(t) {
  const r = { fs: -1, ik: [], leg: [], hipMode: false };
  let p;
  if (t < EV.stand[0]) {                                           // sentado construyendo
    r.anchor = V3(STOOL.x, STOOL.y + 0.012, -0.1); r.hipMode = true;
    const w = Math.sin(t * 2.3), look = smooth(prog(t, EV.look, EV.look + 0.2));
    p = mix(mix(PS.sitWork, { ...PS.sitWork, lean: 26, head: 18 }, 0.5 + 0.5 * w), PS.sitLook, look);
    const hand = V3(MODEL.x + 0.12 + 0.05 * Math.sin(t * 3.1), MODEL.y + 0.1 + 0.04 * Math.max(0, Math.sin(t * 3.1)), MODEL.z), hand2 = V3(MODEL.x + 0.22, MODEL.y + 0.02, MODEL.z + 0.1);
    r.ik.push({ side: 'l', target: hand, amt: 1 - look * 0.6 }, { side: 'r', target: hand2, amt: 1 - look * 0.8 });
  } else if (t < EV.run[0]) {                                      // se levanta y gira hacia la escalera
    const u = easeInOut(prog(t, EV.stand[0], EV.run[0]));
    r.anchor = V3(STOOL.x + 0.12 * u, 0.012, 0.15); r.fs = u < 0.55 ? -1 : 1;
    p = mix({ ...PS.sitLook, th_l: 40, sh_l: -40, th_r: 36, sh_r: -36 }, { ...PS.stand, head: -24 }, u);
  } else if (t < EV.climb[0]) {                                    // corre de perfil hasta la escalera
    const x0 = STOOL.x + 0.12, x1 = hipLadX(0.77), u = prog(t, EV.run[0], EV.climb[0]);
    const x = lerp(x0, x1, easeInOut(u)); r.anchor = V3(x, 0.012, 0.15 - 0.15 * u); r.fs = 1;
    p = walk({ ...PS.run, head: -18 }, walkPh(x - x0), 30 * Math.sin(Math.PI * u) ** 0.4, 1.4, 1.0);
  } else if (t < T.DROP + 0.32) {                                  // sube la escalera (manos y pies en los peldaños)
    const hy = climbHip(t), oo = easeOut(prog(t, T.DROP, T.DROP + 0.3)), hx = lerp(hipLadX(Math.min(hy, 2.81)), X_OUT, oo); r.anchor = V3(hx, hy, 0.0); r.hipMode = true; r.fs = 1;
    const peek = smooth(prog(t, EV.peek, EV.top[0])), out = smooth(prog(t, T.DROP, T.DROP + 0.32));
    p = mix(PS.climb, PS.peek, peek);
    if (out > 0) p = mix(p, PS.stand, out);
    const shY = hy + 0.53;
    for (const [side, off] of [['r', 0], ['l', 0.3]]) {
      const g = grip(shY + 0.25, off, 3.0), hand = V3(ladX(g.y) - 0.02, g.y + g.lift + 0.02, 0);
      // al asomarse: mano izquierda en el bordillo de la trampilla, derecha en el riel
      const top = side === 'l' ? V3(HATCH.x0 - 0.04, SL + 0.13, 0) : railPt(Math.min(LAD.top - 0.05, shY + 0.32));
      const k = smooth(prog(shY + 0.3, 3.0, 3.3));
      r.ik.push({ side, target: hand.lerp(top, k), amt: 1 - out });
      const fg = grip(hy - 0.48, off, 3.0), foot = V3(ladX(fg.y) - 0.03, fg.y + fg.lift + 0.02, 0);
      r.leg.push({ side, target: foot, amt: (1 - out) * (1 - smooth(prog(hy - 0.48, 2.9, 3.1))) });
    }
    if (t >= T.DROP) {                                              // sale: pie izq. a la azotea, pie der. en el último peldaño
      const q = prog(t, T.DROP, T.DROP + 0.32);
      r.leg = [{ side: 'l', target: V3(X_OUT + 0.05, TOP, 0), amt: 1 - smooth(prog(q, 0.75, 1)) }, { side: 'r', target: V3(ladX(3.0) - 0.03, 3.02, 0), amt: 1 - smooth(prog(q, 0.2, 0.6)) }];
    }
  } else if (t < EV.grip) {                                        // sale y corre de perfil hacia el protector
    const u = prog(t, T.DROP + 0.32, EV.rush[1]), x0 = X_OUT, x = lerp(x0, Y_X, easeInOut(u));
    r.anchor = V3(x, TOP, 0); r.fs = -1;
    p = t < EV.rush[1] ? walk(PS.run, walkPh(x0 - x), 32 * Math.sin(Math.PI * u) ** 0.4, 1.4, 1.0) : mix(PS.run, holdPose(strainBend(t)), smooth(prog(t, EV.rush[1], EV.grip)));
    if (t >= EV.rush[1]) { const by = beamY(t), g = bodyGeo(holdPose(strainBend(t))), a = smooth(prog(t, EV.rush[1], EV.grip));
      r.ik.push({ side: 'r', target: V3(Y_X - g.sh[0] - HX[0], by, 0), amt: a }, { side: 'l', target: V3(Y_X - g.sh[0] - HX[1], by, 0), amt: a }); }
  } else if (t < EV.dawn) {                                        // hombro con hombro bajo la viga
    r.anchor = V3(Y_X, TOP, 0); r.fs = -1;
    const by = beamY(t);
    if (by !== null) {
      const b = strainBend(t), g = bodyGeo(holdPose(b)); p = holdPose(b);
      r.ik.push({ side: 'r', target: V3(Y_X - g.sh[0] - HX[0], by, 0), amt: 1 }, { side: 'l', target: V3(Y_X - g.sh[0] - HX[1], by, 0), amt: 1 });
    } else {
      const u = smooth(prog(t, EV.clear, EV.clear + 0.25)), d = smooth(prog(t, EV.clear + 0.3, EV.dawn));
      p = mix(mix(holdPose(0), { ...holdPose(0), ua_l: 165, ua_r: 160, head: -20, lean: -4 }, u), PS.calm, d);
    }
  } else {                                                         // amanecer: manos en los hombros, luego miran juntos el horizonte
    const step = easeInOut(prog(t, EV.turn[0], EV.turn[1])), hold = smooth(prog(t, EV.hands[0], EV.hands[1])), sep = easeInOut(prog(t, EV.side[0], EV.side[1]));
    const x = lerp(lerp(Y_X, P_X + 0.74, step), P_X + 0.52, sep);
    r.anchor = V3(x, TOP, 0.0); r.fs = -1;
    p = mix(PS.calm, { ...PS.calm, lean: 5, head: 8 }, step);
    if (sep > 0) p = mix(p, { ...PS.horizon, head: -12 }, sep);
    const shL = window.__pSh;
    if (shL) {
      const a = hold * (1 - smooth(prog(t, EV.side[0], EV.side[0] + 0.3)));
      if (a > 0) r.ik.push({ side: 'r', target: V3(shL.x + 0.04, shL.y - 0.01, 0), amt: a }, { side: 'l', target: V3(shL.x + 0.07, shL.y - 0.2, 0), amt: a });
      const b = smooth(prog(t, EV.side[1] - 0.2, EV.side[1] + 0.4));          // mano en su hombro mirando el amanecer
      if (b > 0) r.ik.push({ side: 'r', target: V3(shL.x + 0.03, shL.y - 0.02, 0), amt: b });
    }
  }
  r.pose = breathe(p, t, 0.8, 1.1);
  return r;
}
function protectorAt(t) {
  const r = { anchor: V3(P_X, TOP, 0), fs: 1, ik: [] };
  let p;
  const by = beamY(t);
  if (by !== null) {
    const b = strainBend(t), g = bodyGeo(holdPose(b)); p = holdPose(b);
    const tremble = t < EV.grip ? 0.006 * Math.sin(t * 41) : 0;
    r.ik.push({ side: 'r', target: V3(P_X + g.sh[0] + HX[1], by + tremble, 0), amt: 1 }, { side: 'l', target: V3(P_X + g.sh[0] + HX[0], by, 0), amt: 1 });
    r.pose = breathe(p, t, t < EV.grip ? 0.4 : 0.6, 0.2);
    return r;
  }
  const u = smooth(prog(t, EV.clear, EV.clear + 0.25)), d = smooth(prog(t, EV.clear + 0.3, EV.dawn));
  p = mix(mix(holdPose(0), { ...holdPose(0), ua_l: 160, ua_r: 165, head: -20, lean: -4 }, u), PS.calm, d);
  if (t >= EV.dawn) {
    const hold = smooth(prog(t, EV.hands[0], EV.hands[1])), sep = easeInOut(prog(t, EV.side[0], EV.side[1]));
    p = mix(PS.calm, { ...PS.calm, lean: 6 + 4 * hold, head: 6 + 18 * hold }, hold * (1 - sep));   // asiente, agradecido
    if (sep > 0) p = mix(p, { ...PS.horizon }, sep);
    r.fs = sep > 0.5 ? -1 : 1;
  }
  r.pose = breathe(p, t, 0.9, 0.2);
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
// lienzo -> mundo (sobre el plano del actor, y luego llevado a z=0 por el rayo de cámara)
function plWorld(pl, q, zTarget = 0) {
  const l = V3((q[0] / pl.CW - 0.5) * pl.SZ, (0.5 - q[1] / pl.CW) * pl.SZ, 0).applyMatrix4(pl.m.matrixWorld);
  const d = l.clone().sub(camera.position); const s = (zTarget - camera.position.z) / d.z;
  return camera.position.clone().add(d.multiplyScalar(s));
}
function solveLeg(J, side, target, amt, k, f) {
  if (!target || amt <= 0) return;
  const a = SEG.thigh * k, b = SEG.shin * k, hp = J.hip;
  const dx = target[0] - hp[0], dy = target[1] - hp[1], d = Math.hypot(dx, dy);
  const dd = clamp(d, Math.abs(a - b) + 1, a + b - 0.5), ux = dx / (d || 1), uy = dy / (d || 1);
  const tx = hp[0] + ux * dd, ty = hp[1] + uy * dd, ang = Math.acos(clamp((a * a + dd * dd - b * b) / (2 * a * dd), -1, 1));
  const cand = [ang, -ang].map((g) => [hp[0] + a * (ux * Math.cos(g) - uy * Math.sin(g)), hp[1] + a * (ux * Math.sin(g) + uy * Math.cos(g))]);
  const [kx, ky] = (cand[0][0] - hp[0]) * f >= (cand[1][0] - hp[0]) * f ? cand[0] : cand[1];   // rodilla hacia delante
  J['kn_' + side] = [lerp(J['kn_' + side][0], kx, amt), lerp(J['kn_' + side][1], ky, amt)];
  J['ft_' + side] = [lerp(J['ft_' + side][0], tx, amt), lerp(J['ft_' + side][1], ty, amt)];
}
function contactShadow(J) {
  const k = J.k0, y = Math.max(J.ft_l[1], J.ft_r[1]) + 4 * k, x = (J.ft_l[0] + J.ft_r[0]) / 2, rx = 46 * k + Math.abs(J.ft_l[0] - J.ft_r[0]) / 2;
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.16);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
}
function drawActor(pl, act, fr, seed, style) {
  const c0 = act.anchor.clone().add(V3(0, act.hipMode ? 0.25 : 0.9, 0)), dir = camera.position.clone().sub(c0).normalize();
  placePlane(pl, c0.add(dir.multiplyScalar(act.pull ?? 0.45)));
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  const dA = camera.position.distanceTo(act.anchor), dP = camera.position.distanceTo(pl.center);
  const kk = pl.PXM * MPU * (dP / Math.max(0.01, dA));
  const ik = (act.ik || []).filter((q) => q.amt > 0.001).map((q) => ({ side: q.side, amt: q.amt, target: toPl(pl, q.target) }));
  const legs = (act.leg || []).filter((q) => q.amt > 0.001).map((q) => ({ side: q.side, amt: q.amt, target: toPl(pl, q.target) }));
  const pre = (J) => { for (const q of legs) solveLeg(J, q.side, q.target, q.amt, kk, act.fs); if (!act.hipMode || act.shadow) contactShadow(J); };
  ctx.save();
  const J = drawStick(toPl(pl, act.anchor.clone().add(V3(0, act.hipMode ? 0 : 0.012, 0))), kk, act.pose, { seed: seed + fr * 7, facing: act.fs, ik, anchorHip: !!act.hipMode, cracks: act.g || 0, dark: act.dark || 0, pre, ...style });
  ctx.restore();
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  J.world = (q) => plWorld(pl, q, 0);
  return J;
}
const face = (o) => (J, k, f) => {
  const hr = SEG.head * k, hx = J.head[0], hy = J.head[1], ink = o.ink || '#120904';
  ctx.save(); ctx.lineCap = 'round';
  ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(hx + f * hr * 0.42, hy - hr * 0.12, hr * 0.085, hr * (o.closed ? 0.03 : o.wide ? 0.16 : 0.12), 0, 0, Math.PI * 2); ctx.fill();
  if (o.brow) { ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.08; ctx.beginPath(); ctx.moveTo(hx + f * hr * 0.25, hy - hr * 0.42 + o.brow * hr * 0.1); ctx.lineTo(hx + f * hr * 0.6, hy - hr * 0.3 - o.brow * hr * 0.05); ctx.stroke(); }
  ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.09;
  const mx = hx + f * hr * 0.5, my = hy + hr * 0.36;
  if (o.open) { ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(mx, my, hr * 0.08, hr * 0.12 * o.open, 0, 0, Math.PI * 2); ctx.fill(); }
  else if (o.grit) { ctx.beginPath(); ctx.moveTo(mx - f * hr * 0.2, my); ctx.lineTo(mx + f * hr * 0.2, my); ctx.stroke(); ctx.lineWidth = hr * 0.04; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(mx + f * i * hr * 0.08, my - hr * 0.05); ctx.lineTo(mx + f * i * hr * 0.08, my + hr * 0.05); ctx.stroke(); } }
  else { const sm = o.smile ?? 0, w = hr * 0.22, bend = hr * 0.16 * sm; ctx.beginPath(); ctx.moveTo(mx - f * w, my - bend * 0.2); ctx.quadraticCurveTo(mx, my + bend, mx + f * w, my - bend * 0.9); ctx.stroke(); }
  if (o.sweat > 0.01) { ctx.globalAlpha = o.sweat; ctx.fillStyle = 'rgba(190,215,255,0.9)'; const ph = (o.t * 1.3) % 1; ctx.beginPath(); ctx.ellipse(hx - f * hr * 0.6, hy - hr * 0.2 + ph * hr * 1.2, hr * 0.07, hr * 0.12, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  if (o.cb) o.cb(J);
};

// ------------------------------------------------------------------ rocas, viga, partículas doradas
function breakTime(i) { const j = BREAK_ORDER.indexOf(i); return j >= 0 && j < PUSHES.length ? PUSHES[j] : EV.clear; }
function updateRocks(t) {
  const by = beamY(t);
  beamG.visible = by !== null;
  if (by !== null) beamG.position.y = by;
  ROCKS.forEach((k, i) => {
    const tb = breakTime(i);
    k.m.visible = t < tb;
    if (i === FALL_ROCK) {
      if (t < EV.fall - 0.5) { k.m.visible = false; return; }
      const u = prog(t, EV.fall - 0.5, EV.fall), y = k.y + 6 * (1 - u * u);
      k.m.position.set(k.x, y + (t > EV.fall ? 0.04 * Math.exp(-(t - EV.fall) / 0.08) * Math.abs(Math.sin((t - EV.fall) * 40)) : 0), 0);
      k.m.rotation.z = -u * 2.2;
    }
    // temblor antes de romperse
    if (t > tb - 0.12 && t < tb) k.m.position.x = k.x + 0.015 * Math.sin(t * 120);
    else if (i !== FALL_ROCK) k.m.position.x = k.x;
  });
}
// cada roca rota: 110 chispas doradas que salen y caen como lluvia de oro
const BURST = 80;
function goldAt(t, kp) {
  const pa = goldPts.geometry.attributes.position, ca = goldPts.geometry.attributes.color, pg = goldGlow.geometry.attributes.position, cg = goldGlow.geometry.attributes.color;
  let n = 0;
  const by = beamY(t) ?? beamG.position.y;
  const src = ROCKS.map((k, i) => ({ t0: breakTime(i), p: V3(k.x, k.y + beamG.position.y, 0), r: k.r }));
  for (let j = 0; j < 3; j++) src.push({ t0: EV.clear, p: V3(-1.2 + j * 1.2, beamG.position.y + 0.11, 0), r: 0.5 });
  void by;
  src.forEach((s, si) => {
    for (let i = 0; i < BURST && n < GOLD_N; i++) {
      const sd = GOS[(si * BURST + i) % GOLD_N], dt = t - s.t0;
      if (dt < 0 || dt > 3.2) continue;
      const th = sd.a * Math.PI * 2, ph = (sd.b - 0.5) * Math.PI, v = 0.8 + 1.7 * sd.c;
      const vx = Math.cos(th) * Math.cos(ph) * v, vy = Math.sin(ph) * v * 0.8 + 1.4, vz = Math.sin(th) * Math.cos(ph) * v * 0.6;
      const drag = (1 - Math.exp(-dt * 2.2)) / 2.2;
      const x = s.p.x + (sd.d - 0.5) * s.r + vx * drag + 0.2 * Math.sin(dt * 2 + sd.e * 9) * dt;
      const y = s.p.y + (sd.e - 0.5) * s.r + vy * drag - 0.6 * dt * dt * (0.4 + 0.6 * sd.d);
      const z = s.p.z + vz * drag;
      const life = 1 - smooth(prog(dt, 1.6 + 1.4 * sd.c, 3.2)), fl = (0.6 + 0.4 * Math.sin(dt * 20 + sd.a * 40)) * (1 + 0.6 * kp);
      pa.setXYZ(n, x, y, z); pg.setXYZ(n, x, y, z);
      ca.setXYZ(n, 0.85 * life * fl, 0.55 * life * fl, 0.2 * life * fl); cg.setXYZ(n, life * 0.16, life * 0.09, life * 0.03);
      n++;
    }
  });
  for (let i = n; i < GOLD_N; i++) { pa.setXYZ(i, 0, -999, 0); pg.setXYZ(i, 0, -999, 0); }
  pa.needsUpdate = ca.needsUpdate = pg.needsUpdate = cg.needsUpdate = true;
}
function rainAt(t) {
  const a = rainGeo.attributes.position, stop = 1 - smooth(prog(t, 16.6, 17.2));
  for (let i = 0; i < RAIN_N; i++) {
    const s = RAS[i], x = -7 + s.a * 14, z = -9 + s.b * 11, sp = 9 + 4 * s.c, y = SL + ((s.d * 12 - t * sp) % 12 + 12) % 12;
    if (stop <= 0.01 || s.e > stop) { a.setXYZ(i * 2, 0, -999, 0); a.setXYZ(i * 2 + 1, 0, -999, 0); continue; }
    a.setXYZ(i * 2, x, y, z); a.setXYZ(i * 2 + 1, x - 0.03, y + 0.28, z);
  }
  a.needsUpdate = true; rainMat.opacity = 0.42 * stop;
}
function dustAt(t, w) {
  const a = dustPts.geometry.attributes.position, c = dustPts.geometry.attributes.color;
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i], x = -RX + s.a * RX * 2, z = RZ0 + s.b * 2.6, y = 0.1 + ((s.c * 2.6 + t * (0.03 + 0.05 * s.d)) % 2.6);
    a.setXYZ(i, x + Math.sin(t * 0.4 + s.e * 9) * 0.1, y, z);
    const v = 0.1 + 0.16 * s.e; c.setXYZ(i, v, v * 0.72, v * 0.4);
  }
  a.needsUpdate = c.needsUpdate = true; void w;
}
const CRACK_P = V3(-1.08, RY, -0.05);
function trickleAt(t) {
  const a = trickPts.geometry.attributes.position, c = trickPts.geometry.attributes.color;
  for (let i = 0; i < TRICK_N; i++) {
    const s = TRS[i], t0 = EV.dust + s.a * 1.1, dt = t - t0, fallT = Math.sqrt(2 * (RY - DESK.y) / 9.8) * 1.6;
    if (dt < 0 || dt > fallT + 0.6) { a.setXYZ(i, 0, -999, 0); continue; }
    const u = Math.min(1, dt / fallT), y = RY - (RY - DESK.y) * u * u;
    a.setXYZ(i, CRACK_P.x + (s.b - 0.5) * 0.05 + (u >= 1 ? (s.c - 0.5) * 0.12 * Math.min(1, (dt - fallT) * 4) : 0), u >= 1 ? DESK.y + 0.01 : y, CRACK_P.z + (s.d - 0.5) * 0.05);
    const v = (u >= 1 ? 1 - (dt - fallT) / 0.6 : 1) * (0.7 + 0.3 * s.e); c.setXYZ(i, v, v * 0.75, v * 0.35);
  }
  a.needsUpdate = c.needsUpdate = true;
}

// ------------------------------------------------------------------ cámaras (frontal al corte; caminatas en x = perfil)
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
const K_EST = (u) => ({ pos: V3(0.0, 4.6, lerp(12.0, 11.3, u)), tgt: V3(0.0, 4.5, 0) });
function camKey(t) {
  if (t < EV.look) { const c = K_EST(smooth(prog(t, 0, EV.look))); return { ...c, fov: 50 }; }
  const A = K_EST(1);
  const low = (tt) => ({ pos: V3(0.35, 1.55, 6.4), tgt: V3(0.35, 1.35, 0) });
  if (t < EV.climb[0]) { const u = easeInOut(prog(t, EV.look, EV.run[0] + 0.1)), B = low(t); return { pos: A.pos.clone().lerp(B.pos, u), tgt: A.tgt.clone().lerp(B.tgt, u), fov: 50 }; }
  const fol = (tt) => { const hy = Math.min(climbHip(tt), 2.8); return { pos: V3(0.95, hy + 0.55, 6.1), tgt: V3(1.15, hy + 0.45, 0) }; };
  if (t < EV.peek - 0.2) { const u = smooth(prog(t, EV.climb[0], EV.climb[0] + 0.5)), B = low(t), C = fol(t); return { pos: B.pos.clone().lerp(C.pos, u), tgt: B.tgt.clone().lerp(C.tgt, u), fov: 50 }; }
  const rev = { pos: V3(0.6, SL + 1.45, 7.6), tgt: V3(0.55, SL + 1.3, 0) };
  if (t < T.DROP) { const u = easeInOut(prog(t, EV.peek - 0.2, EV.see + 0.2)), C = fol(t); return { pos: C.pos.clone().lerp(rev.pos, u), tgt: C.tgt.clone().lerp(rev.tgt, u), fov: 50 }; }
  const up = (tt) => { const d = smooth(prog(tt, T.DROP, EV.dawn)); return { pos: V3(lerp(0.6, 0.25, d), SL + lerp(1.45, 1.75, d), lerp(7.6, 7.0, d)), tgt: V3(lerp(0.55, 0.25, d), SL + lerp(1.3, 1.6, d), 0) }; };
  if (t < EV.dawn) { const c = up(t); return { ...c, fov: 50 }; }
  const D = up(EV.dawn), u = easeInOut(prog(t, EV.dawn, T.END)) * 0.75 + 0.25 * prog(t, EV.dawn, T.END);
  return { pos: V3(lerp(D.pos.x, -0.3, u), lerp(D.pos.y, SL + 1.9, u), lerp(D.pos.z, 12.5, u)), tgt: V3(lerp(D.tgt.x, -0.5, u), lerp(D.tgt.y, SL + 1.6, u), lerp(0, -2, u)), fov: 50 };
}
function applyCam(c, t) {
  camera.position.copy(c.pos); camera.position.x += n1(t) * 0.05; camera.position.y += n2(t) * 0.04;
  const sh = 0.07 * (t >= EV.fall ? Math.exp(-(t - EV.fall) / 0.15) : 0) + 0.1 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.2) : 0) + 0.06 * (t >= EV.clear ? Math.exp(-(t - EV.clear) / 0.2) : 0);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  const punch = 0.012 * beatPulse(t) * (t < EV.dawn ? 1 : 0.5) + (t >= T.DROP ? 0.035 * Math.exp(-(t - T.DROP) / 0.25) : 0);
  camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld();
}

// ------------------------------------------------------------------ mundo animado
const DAWN = (t) => smooth(prog(t, EV.dawn - 0.25, EV.dawn + 0.55));
const BOLTS = [];
function flashAt(t) { let f = 0; for (const b of [...EV.thunder, EV.fall - 0.05]) { const d = t - b; if (d >= 0 && d < 0.5) f = Math.max(f, Math.exp(-d / 0.06) + 0.5 * Math.exp(-Math.abs(d - 0.13) / 0.03)); } return Math.min(1.2, f); }
function updateWorld(t, kp) {
  const w = DAWN(t), post = t >= T.DROP, fl = flashAt(t) * (1 - w);
  updateRocks(t);
  skyDawn.material.opacity = w; sun.material.opacity = w;
  for (const c of CLOUDS) {
    const u = c.userData, go = smooth(prog(t, EV.clear - 0.2, EV.dawn + 1.2));
    c.position.set(u.x + t * u.v * 0.4 + u.dir * go * 60, u.y + go * 6, u.z);
    c.material.opacity = 0.8 * (1 - go * 0.85); c.material.color.copy(col('#b8c4dc').lerp(col('#ffd0a0'), w)).multiplyScalar(1 + 1.2 * fl);
  }
  // luces
  hemi.intensity = lerp(0.9, 0.5, w) + 1.6 * fl; hemi.color.copy(col('#8a9cc4').lerp(col('#c8b0a0'), w));
  backL.intensity = lerp(2.2, 0.6, w) + 3 * fl; keyL.intensity = lerp(0.55, 0.3, w); fillL.intensity = lerp(1.3, 0.6, w) + 1.2 * fl; rockRim.intensity = lerp(1.6, 0.4, w) + 2 * fl;
  sunL.intensity = 3.2 * w; warmHemi.intensity = 1.1 * w;
  LG.bolt.intensity = 60 * fl;
  LG.gold.intensity = post && t < EV.dawn ? (6 + 6 * kp) * smooth(prog(t, EV.grip - 0.1, EV.grip + 0.3)) : 2.5 * w;
  LG.dust.intensity = 3 * smooth(prog(t, EV.dust, EV.dust + 0.3)) * (1 - smooth(prog(t, EV.dust + 1.3, EV.dust + 1.8)));
  LG.streetL.intensity = t < EV.dawn ? 3 * (0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7)) : 3 * (1 - w);
  lampBulb.material.color.copy(col('#b8d0ff').multiplyScalar(t < EV.dawn ? 1 : 1 - w * 0.7));
  for (const [i, b] of garland.entries()) b.material.color.copy(col('#ffc070').multiplyScalar(0.75 + 0.25 * Math.sin(t * 2 + i)));
  scene.fog.color.copy(col('#0a0e16').lerp(col('#3a2a22'), w)); scene.fog.density = lerp(0.022, 0.006, w);
  renderer.toneMappingExposure = 1.05 + 0.1 * w;
}

// ------------------------------------------------------------------ 2D
function halo(x, y, r, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${Math.min(1, a)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function vignette(a) { const rg = ctx.createRadialGradient(W / 2, H * 0.52, H * 0.3, W / 2, H * 0.52, H * 0.78); rg.addColorStop(0, 'rgba(2,2,3,0)'); rg.addColorStop(1, `rgba(2,2,3,${a})`); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H); }
function bolt(t, t0, seed) {
  const d = t - t0; if (d < 0 || d > 0.22) return;
  const r = mulberry32(seed), s0 = S(V3(-3 + 7 * r(), SL + 14, -18)); if (s0[2] > 1) return;
  let x = s0[0], y = Math.max(0, s0[1]); const pts = [[x, y]];
  while (y < s0[1] + 700) { x += (r() - 0.5) * 70; y += 30 + r() * 40; pts.push([x, y]); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (d < 0.08 ? 1 : 0.4) * (1 - d / 0.22);
  for (const [lw, c] of [[14, 'rgba(120,160,255,0.35)'], [5, 'rgba(200,220,255,0.8)'], [2, '#ffffff']]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); }
  ctx.restore();
}

// ------------------------------------------------------------------ render
const coldRim = { col: 'rgba(175,215,255,0.95)', dx: -1.5, dy: -1.6, wid: 1.9, blur: 5, a: 1 };
const goldRim = (dx) => ({ col: 'rgba(255,208,130,0.95)', dx, dy: -1.4, wid: 2.0, blur: 7, a: 1 });
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t), post = t >= T.DROP, w = DAWN(t);
  applyCam(camKey(t), t);
  updateWorld(t, kp); goldAt(t, kp); rainAt(t); dustAt(t, w); trickleAt(t);
  // ---- personajes (el protector primero: su hombro real guía las manos del joven)
  const touch = smooth(prog(t, EV.grip - 0.05, EV.grip + 0.35));
  const gP = touch * (1.6 + 0.35 * kp) - 0.3 * touch * smooth(prog(t, EV.grip + 0.4, EV.grip + 1.0));
  const Pa = protectorAt(tq);
  const JP = drawActor(PL[0], { ...Pa, g: gP, dark: 1 - touch, pull: 0.35 }, fr, 3,
    { rim: post ? goldRim(1.6) : coldRim, glow: post ? 'rgba(255,190,100,0.45)' : 'rgba(150,190,255,0.35)',
      post: face({ closed: t < EV.grip && t > 0, grit: t < EV.clear, smile: t > EV.clear ? 0.7 : 0, brow: t < EV.grip ? 1 : 0, sweat: t < EV.grip ? 1 : 0, t }) });
  window.__pSh = JP.world(JP.sh);
  const Ya = youngAt(tq);
  const gY = touch * (1.5 + 0.35 * kp) - 0.3 * touch * smooth(prog(t, EV.grip + 0.4, EV.grip + 1.0));
  const JY = drawActor(PL[1], { ...Ya, g: gY, dark: 0.5 * (1 - touch), pull: Ya.hipMode && t > EV.climb[0] ? 0.3 : 0.5 }, fr, 1,
    { rim: post ? goldRim(-1.6) : t > EV.climb[0] ? coldRim : goldRim(-1.2), glow: post || t < EV.climb[0] ? 'rgba(255,190,100,0.4)' : 'rgba(150,190,255,0.3)',
      post: face({ wide: t > EV.see - 0.1 && t < T.DROP + 0.3, open: t > EV.see - 0.1 && t < T.DROP ? 1 : 0, smile: t > EV.clear ? 0.8 : t < EV.look ? 0.2 : 0, t }) });
  window.__ySh = JY.world(JY.sh);
  renderer.render(scene, camera);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  const fl = flashAt(t) * (1 - w);
  for (const [i, b] of [...EV.thunder, EV.fall - 0.05].entries()) bolt(t, b, 7 + i * 13);
  if (fl > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(150,180,255,${0.16 * fl})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  // luz cálida de la lámpara del escritorio y de la guirnalda (refugio)
  { const b = S(bulb.position); if (b[2] < 1) { halo(b[0], b[1], 210, '255,190,110', 0.5); halo(b[0], b[1], 40, '255,240,210', 0.8); } }
  { const s = S(lampBulb.position); if (s[2] < 1 && t < EV.dawn + 0.5) { halo(s[0], s[1], 120, '170,200,255', 0.35 * (1 - w)); } }
  // grieta del techo: hilo de polvo dorado
  { const c = S(CRACK_P), a = smooth(prog(t, EV.dust - 0.2, EV.dust)) * (1 - smooth(prog(t, EV.dust + 1.4, EV.dust + 2.0))); halo(c[0], c[1], 60, '255,200,110', 0.6 * a); }
  // contacto: oro en la viga al tocarla
  if (post && t < EV.dawn) { const by = beamY(t); if (by !== null) { const c = S(V3(0.24, by, 0.2)); halo(c[0], c[1], 260 + 80 * kp, '255,190,100', (0.25 + 0.25 * kp) * touch); } }
  if (t >= EV.clear && t < EV.clear + 1.0) { const c = S(V3(0.2, SL + 2.4, 0)); halo(c[0], c[1], 700, '255,200,120', 0.6 * Math.exp(-(t - EV.clear) / 0.3)); }
  // sol del amanecer
  if (w > 0.01) { const s = S(SUN_POS); if (s[2] < 1) { halo(s[0], s[1], 520, '255,180,100', 0.55 * w); halo(s[0], s[1], 160, '255,236,200', 0.7 * w); } }
  // grade frío arriba / cálido abajo antes del drop; dorado después
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = `rgb(${Math.round(lerp(196, 255, w))},${Math.round(lerp(206, 228, w))},${Math.round(lerp(236, 196, w))})`; ctx.fillRect(0, 0, W, H); ctx.restore();
  const df = post ? Math.exp(-(t - T.DROP) / 0.3) : 0;
  if (df > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,206,130,${0.55 * df})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (t > 8.4 && !post) { ctx.fillStyle = `rgba(0,0,0,${0.22 * smooth(prog(t, 8.4, 8.8))})`; ctx.fillRect(0, 0, W, H); }
  vignette(post ? 0.45 : 0.6);
  // ---- textos (degradado oscuro detrás: regla 2)
  const band = (y0, y1, a) => { if (a <= 0) return; const g2 = ctx.createLinearGradient(0, y0, 0, y1); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(0.2, `rgba(5,3,3,${0.7 * a})`); g2.addColorStop(0.8, `rgba(5,3,3,${0.7 * a})`); g2.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g2; ctx.fillRect(0, y0, W, y1 - y0); };
  const aI = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 5.5, 5.8)));
  band(200, 430, aI);
  caption('NUNCA VISTE LO QUE', 296, aI, '#e6eefb', 62);
  caption('DETUVIERON POR TI.', 370, aI, '#ffcf73', 62);
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.14)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.14));
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  band(220, 600, Math.max(a1, a2));
  caption('CUANDO LLEGUES ARRIBA,', 300, a1, '#fff1d6', 60, pop(SH.txt1));
  caption('NO OLVIDES QUIÉN', 410, a2, '#ffcf73', 66, pop(SH.txt2));
  caption('SOSTUVO EL TECHO.', 490, a2, '#ffcf73', 66, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop;
  KICKS = SH.kicks.map((k) => k.t); PUSHES = SH.pushes;
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  return { SH: { drop: SH.drop } };
};
window.__ready = true;
