// S3 E02 (ES) - "EL MONSTRUO DE LAS 3 AM" (POSPONER vs RESOLVER) - temporada 3, 100% original
// Pantalla partida: el mismo dormitorio nocturno arriba y abajo, con un reloj digital luminoso en vivo (23:00 -> 04:00)
// en la franja central. En la esquina aparece la misma sombra diminuta con dos ojitos fríos.
// Arriba (POSPONER, azul frío) apaga la lámpara y se tapa hasta la cabeza: la sombra crece hora a hora hasta ser un
// monstruo colosal de brazos y ojos que llena el cuarto. Abajo (RESOLVER, kintsugi) enciende su lámpara ámbar, se
// levanta de perfil, toca la sombra con sus manos doradas y la deshace en chispas; luego duerme en paz al amanecer.
// Three.js (dos dormitorios, sábana deformable, partículas, 30 fps; dos pasadas con viewport) + stickmen 2D (12 fps).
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

// ------------------------------------------------------------------ dormitorio (coordenadas locales; dos copias)
const OX = [0, 100];                           // arriba POSPONER / abajo RESOLVER
const RX0 = -3.2, RX1 = 3.2, RZ0 = -2.2, RZ1 = 4.4, CEIL = 2.8;
const BED = { x0: -1.95, x1: 0.1, z0: -2.15, z1: -0.75, MT: 0.38 };    // MT: altura del colchón
const ZC = -1.45;                                                       // eje del cuerpo en la cama
const BLOB = { x: 2.35, z: -1.85 };
const LAMP = { x: -2.24, z: -1.86 };
function plankTex(seed) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = mulberry32(seed);
  for (let y = 0; y < 512; y += 64) { const b = 60 + r() * 25; g.fillStyle = `rgb(${b * 1.1},${b * 0.78},${b * 0.55})`; g.fillRect(0, y, 512, 62); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, y + 62, 512, 2);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,220,180'},0.07)`; g.fillRect(r() * 512, y + r() * 60, 40 + r() * 120, 1.5); }
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(r() * 512, y, 2, 62); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function wallTex(seed) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = mulberry32(seed);
  g.fillStyle = '#4a5468'; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) { g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x, 0, 12, 256); g.fillStyle = 'rgba(255,230,190,0.05)'; for (let y = 8; y < 256; y += 24) { g.beginPath(); g.arc(x + 22, y, 2.2, 0, 7); g.fill(); } }
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},0.05)`; g.fillRect(r() * 256, r() * 256, 1.5, 1.5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function windowTex(seed, dawn) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 400; const g = c.getContext('2d'), r = mulberry32(seed);
  const gr = g.createLinearGradient(0, 0, 0, 400);
  if (dawn) { gr.addColorStop(0, '#3a3a6a'); gr.addColorStop(0.55, '#d08060'); gr.addColorStop(1, '#ffc070'); } else { gr.addColorStop(0, '#060a1e'); gr.addColorStop(1, '#1c2a52'); }
  g.fillStyle = gr; g.fillRect(0, 0, 512, 400);
  if (!dawn) { for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + 0.6 * r()})`; g.fillRect(r() * 512, r() * 220, 1.5, 1.5); }
    const mg = g.createRadialGradient(380, 90, 0, 380, 90, 90); mg.addColorStop(0, 'rgba(220,235,255,0.9)'); mg.addColorStop(0.35, 'rgba(180,210,255,0.35)'); mg.addColorStop(1, 'rgba(160,190,255,0)'); g.fillStyle = mg; g.fillRect(280, 0, 220, 200);
    g.fillStyle = '#eef4ff'; g.beginPath(); g.arc(380, 90, 34, 0, 7); g.fill(); g.fillStyle = 'rgba(120,140,170,0.35)'; g.beginPath(); g.arc(370, 82, 8, 0, 7); g.arc(392, 100, 6, 0, 7); g.fill(); }
  else { const sg = g.createRadialGradient(150, 330, 0, 150, 330, 200); sg.addColorStop(0, 'rgba(255,240,200,1)'); sg.addColorStop(0.2, 'rgba(255,200,120,0.7)'); sg.addColorStop(1, 'rgba(255,160,80,0)'); g.fillStyle = sg; g.fillRect(0, 130, 400, 270); }
  for (let i = 0; i < 24; i++) { const x = r() * 512, w = 20 + r() * 44, h = 60 + r() * 200; g.fillStyle = dawn ? '#3a2430' : '#03050e'; g.fillRect(x, 400 - h, w, h);
    for (let k = 0; k < h * w / 70; k++) if (r() < 0.4) { g.fillStyle = dawn ? 'rgba(255,200,140,0.5)' : 'rgba(255,210,140,0.85)'; g.fillRect(x + 3 + r() * (w - 6), 400 - h + 4 + r() * (h - 8), 2, 3); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function artTex(seed) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 192; const g = c.getContext('2d'), r = mulberry32(seed);
  g.fillStyle = '#1a2030'; g.fillRect(0, 0, 256, 192);
  const sg = g.createRadialGradient(170, 70, 0, 170, 70, 60); sg.addColorStop(0, '#ffd090'); sg.addColorStop(1, 'rgba(255,160,80,0)'); g.fillStyle = sg; g.fillRect(0, 0, 256, 192);
  for (let i = 0; i < 4; i++) { g.fillStyle = ['#2a3a5a', '#3a4a6a', '#24304a', '#1a2438'][i]; g.beginPath(); g.moveTo(0, 192); for (let x = 0; x <= 256; x += 16) g.lineTo(x, 110 + i * 20 + Math.sin(x * 0.03 + i * 2) * 18 + r() * 6); g.lineTo(256, 192); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const floorMat = new THREE.MeshStandardMaterial({ map: plankTex(3), color: col('#c8b4a0'), roughness: 0.55, metalness: 0.05 }); floorMat.map.repeat.set(2.2, 2.2);
const wallMat = new THREE.MeshStandardMaterial({ map: wallTex(4), color: col('#c8ccd8'), roughness: 0.9 }); wallMat.map.repeat.set(3, 1.4);
const darkMat = new THREE.MeshStandardMaterial({ color: col('#22202a'), roughness: 0.6, metalness: 0.3 });
const woodMat = new THREE.MeshStandardMaterial({ map: grainCanvas(5, [92, 64, 44], 128, 40), color: col('#b09278'), roughness: 0.6 });
const trimMat = new THREE.MeshStandardMaterial({ color: col('#d8d4cc'), roughness: 0.7 });
const metalMat = new THREE.MeshStandardMaterial({ color: col('#3a3e48'), roughness: 0.3, metalness: 0.9 });
const linenMat = new THREE.MeshStandardMaterial({ map: grainCanvas(6, [220, 216, 208], 128, 20), color: col('#e8e4dc'), roughness: 0.85 });
const R = [];
// ---- sábana deformable (rejilla con caída lateral y a los pies)
const DNX = 56, DNZ = 20;
function makeDuvet(g, color) {
  const geo = new THREE.BufferGeometry(), n = (DNX + 1) * (DNZ + 1);
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const uv = new Float32Array(n * 2), idx = [];
  for (let j = 0; j <= DNZ; j++) for (let i = 0; i <= DNX; i++) { const q = j * (DNX + 1) + i; uv[q * 2] = i / DNX * 3; uv[q * 2 + 1] = j / DNZ * 2; if (i < DNX && j < DNZ) { const a = q, b = q + 1, c = q + DNX + 1, d = c + 1; idx.push(a, c, b, b, c, d); } }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const mat = new THREE.MeshStandardMaterial({ map: grainCanvas(7, [200, 200, 200], 128, 60), color: col(color), roughness: 0.9, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat); g.add(m);
  return { m, geo, p: { x0: -1.45, x1: 0.13, cover: 0, fold: 0, jit: 0, br: 0, hx: -1.73, t: 0 } };
}
function duvetTop(p, x, z) {
  const edge = smooth((x - p.x0) / 0.16);
  const body = 0.17 * Math.exp(-(((z - ZC) / 0.4) ** 2)) * smooth((x + 1.62) / 0.25) * smooth((0.05 - x) / 0.35);
  const head = p.cover * 0.4 * Math.exp(-(((x - p.hx) / 0.27) ** 2)) * Math.exp(-(((z - ZC) / 0.36) ** 2));
  const fold = p.fold * 0.14 * Math.exp(-(((x - p.x1 + 0.22) / 0.28) ** 2));
  const jit = p.jit * 0.018 * Math.sin(x * 13 + p.t * 41) * Math.sin(z * 11 + p.t * 33) * Math.exp(-(((z - ZC) / 0.45) ** 2));
  const br = p.br * Math.exp(-(((x + 1.2) / 0.32) ** 2)) * Math.exp(-(((z - ZC) / 0.3) ** 2));
  return BED.MT + (0.05 + body + head + fold + jit + br) * edge;
}
function updateDuvet(d) {
  const a = d.geo.attributes.position, p = d.p, zB = BED.z0 + 0.02, zF = BED.z1 + 0.03;
  for (let j = 0; j <= DNZ; j++) for (let i = 0; i <= DNX; i++) {
    const u = i / DNX, v = j / DNZ;
    const x = u < 0.9 ? p.x0 + (p.x1 - p.x0) * u / 0.9 : p.x1 + 0.03;
    const z = v < 0.88 ? zB + (zF - zB) * v / 0.88 : zF;
    let y = duvetTop(p, Math.min(x, p.x1), Math.min(z, zF - 0.01));
    if (u >= 0.9) y = lerp(y, 0.27, (u - 0.9) / 0.1);
    if (v >= 0.88) y = lerp(y, 0.27, (v - 0.88) / 0.12);
    a.setXYZ(j * (DNX + 1) + i, x, y, z);
  }
  a.needsUpdate = true; d.geo.computeVertexNormals(); d.geo.computeBoundingSphere();
}
function buildRoom(ox, k) {
  const g = new THREE.Group(); g.position.x = ox; world.add(g);
  box(g, floorMat, RX0, RX1, -0.2, 0, RZ0, RZ1);
  box(g, wallMat, RX0, RX1, 0, CEIL, RZ0 - 0.2, RZ0);
  box(g, wallMat, RX0 - 0.2, RX0, 0, CEIL, RZ0, RZ1);
  box(g, wallMat, RX1, RX1 + 0.2, 0, CEIL, RZ0, RZ1);
  box(g, wallMat, RX0, RX1, 0, CEIL, RZ1, RZ1 + 0.2);
  box(g, new THREE.MeshStandardMaterial({ color: col('#3a3e4a'), roughness: 0.9 }), RX0 - 0.2, RX1 + 0.2, CEIL, CEIL + 0.15, RZ0 - 0.2, RZ1 + 0.2);
  box(g, trimMat, RX0, RX1, CEIL - 0.08, CEIL, RZ0, RZ0 + 0.06); box(g, trimMat, RX0, RX0 + 0.06, CEIL - 0.08, CEIL, RZ0, RZ1); box(g, trimMat, RX1 - 0.06, RX1, CEIL - 0.08, CEIL, RZ0, RZ1);
  box(g, trimMat, RX0, RX1, 0, 0.1, RZ0, RZ0 + 0.03); box(g, trimMat, RX0, RX0 + 0.03, 0, 0.1, RZ0, RZ1); box(g, trimMat, RX1 - 0.03, RX1, 0, 0.1, RZ0, RZ1);
  // cama: patas, somier, colchón, cabecera acolchada, almohada
  for (const [x, z] of [[BED.x0 + 0.05, BED.z0 + 0.05], [BED.x1 - 0.05, BED.z0 + 0.05], [BED.x0 + 0.05, BED.z1 - 0.05], [BED.x1 - 0.05, BED.z1 - 0.05]]) box(g, woodMat, x - 0.035, x + 0.035, 0, 0.1, z - 0.035, z + 0.035);
  box(g, woodMat, BED.x0, BED.x1, 0.1, 0.26, BED.z0, BED.z1);
  box(g, linenMat, BED.x0 + 0.03, BED.x1 - 0.01, 0.26, BED.MT, BED.z0 + 0.02, BED.z1 - 0.02);
  box(g, woodMat, BED.x0 - 0.08, BED.x0, 0, 1.15, BED.z0, BED.z1);
  { const cm = new THREE.MeshStandardMaterial({ color: col(k ? '#6a4a3a' : '#3a4660'), roughness: 0.95 });
    for (let i = 0; i < 4; i++) { const zz = BED.z0 + 0.06 + i * 0.33; const pad = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.3), cm); pad.position.set(BED.x0 + 0.02, 0.8, zz + 0.15); g.add(pad); } }
  { const pil = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), linenMat); pil.scale.set(0.2, 0.07, 0.36); pil.position.set(-1.72, BED.MT + 0.05, ZC); g.add(pil); }
  const duvet = makeDuvet(g, k ? '#c8a47e' : '#6f7fa4');
  // mesita de noche con lámpara y reloj digital luminoso
  box(g, woodMat, -2.5, -2.02, 0, 0.55, -2.15, -1.62); box(g, darkMat, -2.46, -2.06, 0.3, 0.32, -1.62, -1.61); box(g, metalMat, -2.29, -2.23, 0.4, 0.42, -1.61, -1.59);
  box(g, metalMat, LAMP.x - 0.07, LAMP.x + 0.07, 0.55, 0.57, LAMP.z - 0.07, LAMP.z + 0.07); box(g, metalMat, LAMP.x - 0.012, LAMP.x + 0.012, 0.57, 0.86, LAMP.z - 0.012, LAMP.z + 0.012);
  const shadeMat = new THREE.MeshStandardMaterial({ color: col('#e8d8b8'), roughness: 0.8, side: THREE.DoubleSide, emissive: col('#ffb060'), emissiveIntensity: 0 });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.2, 24, 1, true), shadeMat); shade.position.set(LAMP.x, 0.92, LAMP.z); g.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), basic(col('#ffe0b0'))); bulb.position.set(LAMP.x, 0.88, LAMP.z); g.add(bulb);
  const ck = document.createElement('canvas'); ck.width = 256; ck.height = 96; const ckTex = new THREE.CanvasTexture(ck); ckTex.colorSpace = THREE.SRGBColorSpace;
  box(g, darkMat, -2.42, -2.1, 0.55, 0.66, -1.75, -1.66);
  const clock = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.09), basic(col('#ffffff'), { map: ckTex })); clock.position.set(-2.26, 0.605, -1.655); g.add(clock);
  // estante con libros y planta sobre la mesita
  box(g, woodMat, -2.7, -2.0, 1.45, 1.48, RZ0, RZ0 + 0.22);
  for (let i = 0; i < 8; i++) box(g, new THREE.MeshStandardMaterial({ color: col(['#7a3a32', '#3a4a7a', '#5a6a3a', '#8a7a5a'][i % 4]), roughness: 0.8 }), -2.68 + i * 0.05, -2.64 + i * 0.05, 1.48, 1.66 + (i % 3) * 0.03, RZ0 + 0.03, RZ0 + 0.18);
  { const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.12, 12), new THREE.MeshStandardMaterial({ color: col('#8a5a3a'), roughness: 0.8 })); pot.position.set(-2.15, 1.54, RZ0 + 0.11); g.add(pot);
    const lm = new THREE.MeshStandardMaterial({ color: col('#3a6a40'), roughness: 0.8, side: THREE.DoubleSide }), r = mulberry32(9 + k);
    for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.22), lm); l.position.set(-2.15 + (r() - 0.5) * 0.08, 1.68 + r() * 0.06, RZ0 + 0.11 + (r() - 0.5) * 0.08); l.rotation.set((r() - 0.5) * 1.2, r() * 6, (r() - 0.5) * 1.2); g.add(l); } }
  // cuadro sobre la cama
  box(g, woodMat, -1.45, -0.45, 1.35, 2.05, RZ0, RZ0 + 0.04); { const art = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshStandardMaterial({ map: artTex(12 + k), roughness: 0.6 })); art.position.set(-0.95, 1.7, RZ0 + 0.045); g.add(art); }
  // ventana con luna y ciudad, marco, alféizar y cortinas
  const winMat = basic(col('#ffffff'), { map: windowTex(8 + k, false) });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.0), winMat); win.position.set(1.25, 1.55, RZ0 + 0.01); g.add(win);
  for (const [x0, x1, y0, y1] of [[0.55, 1.95, 1.0, 1.06], [0.55, 1.95, 2.04, 2.1], [0.55, 0.61, 1.0, 2.1], [1.89, 1.95, 1.0, 2.1], [1.22, 1.28, 1.0, 2.1], [0.6, 1.9, 1.52, 1.56]]) box(g, trimMat, x0, x1, y0, y1, RZ0, RZ0 + 0.06);
  box(g, trimMat, 0.5, 2.0, 0.96, 1.0, RZ0, RZ0 + 0.14);
  { const cm = new THREE.MeshStandardMaterial({ color: col(k ? '#7a4a3a' : '#2a3450'), roughness: 0.95, side: THREE.DoubleSide });
    for (const cx of [0.38, 2.12]) { const geo = new THREE.PlaneGeometry(0.36, 1.9, 16, 1), pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 40) * 0.03); geo.computeVertexNormals(); const cu = new THREE.Mesh(geo, cm); cu.position.set(cx, 1.3, RZ0 + 0.1); g.add(cu); }
    box(g, metalMat, 0.15, 2.35, 2.24, 2.26, RZ0 + 0.08, RZ0 + 0.12); }
  // armario, alfombra, pantuflas, cesta, lámpara de techo
  box(g, woodMat, 2.6, RX1, 0, 2.1, 0.4, 1.8); box(g, darkMat, 2.58, 2.6, 0.1, 2.0, 1.09, 1.11); box(g, metalMat, 2.55, 2.58, 1.0, 1.2, 0.95, 0.98); box(g, metalMat, 2.55, 2.58, 1.0, 1.2, 1.22, 1.25);
  { const rug = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ map: grainCanvas(13 + k, k ? [120, 80, 60] : [60, 70, 100], 128, 40), roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.scale.set(1.4, 0.8, 1); rug.position.set(0.9, 0.004, -0.2); g.add(rug); }
  box(g, new THREE.MeshStandardMaterial({ color: col('#8a6a5a'), roughness: 0.9 }), 0.35, 0.6, 0, 0.06, -0.55, -0.45); box(g, new THREE.MeshStandardMaterial({ color: col('#8a6a5a'), roughness: 0.9 }), 0.4, 0.65, 0, 0.06, -0.4, -0.3);
  { const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.4, 14, 1, true), new THREE.MeshStandardMaterial({ color: col('#9a8a6a'), roughness: 0.9, side: THREE.DoubleSide })); bk.position.set(-2.7, 0.2, 0.5); g.add(bk); }
  box(g, darkMat, -0.02, 0.02, CEIL - 0.3, CEIL, 0.98, 1.02);
  const ceilLamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: col('#d8d0c0'), roughness: 0.5, side: THREE.DoubleSide })); ceilLamp.rotation.x = Math.PI; ceilLamp.position.set(0, CEIL - 0.3, 1.0); g.add(ceilLamp);
  R.push({ g, duvet, shade, bulb, win, ck, ckTex, lastClock: '' });
}
buildRoom(OX[0], 0); buildRoom(OX[1], 1);
const WIN_DAWN = windowTex(9, true);

// ------------------------------------------------------------------ luces (se ajustan en cada pasada)
const hemi = new THREE.HemisphereLight(col('#8ea6dc'), col('#1e1c24'), 1.2); scene.add(hemi);
const moonL = new THREE.DirectionalLight(col('#a8c6ff'), 0.8); moonL.position.set(10, 12, -20); scene.add(moonL);
const warmHemi = new THREE.HemisphereLight(col('#ffc890'), col('#4a3020'), 0); scene.add(warmHemi);
const L = OX.map((ox) => ({
  lamp: (() => { const l = new THREE.PointLight(col('#ffb868'), 0, 6, 1.5); l.position.set(ox + LAMP.x, 0.95, LAMP.z + 0.1); scene.add(l); return l; })(),
  moon: (() => { const l = new THREE.PointLight(col('#9ab8ff'), 6, 7, 1.4); l.position.set(ox + 1.25, 1.6, RZ0 + 0.5); scene.add(l); return l; })(),
  ice: (() => { const l = new THREE.PointLight(col('#8ab0ff'), 5, 9, 1.3); l.position.set(ox - 0.5, 2.2, 2.6); scene.add(l); return l; })(),
  blob: (() => { const l = new THREE.PointLight(col('#5a7aff'), 0, 4, 1.5); l.position.set(ox + BLOB.x - 0.3, 0.4, BLOB.z + 0.3); scene.add(l); return l; })(),
  gold: (() => { const l = new THREE.PointLight(col('#ffb050'), 0, 4, 1.5); l.position.set(ox + BLOB.x - 0.4, 0.5, BLOB.z + 0.4); scene.add(l); return l; })(),
  sun: (() => { const l = new THREE.PointLight(col('#ffb070'), 0, 9, 1.2); l.position.set(ox + 1.25, 1.4, RZ0 + 0.4); scene.add(l); return l; })(),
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
const DUST_N = 800, GOLD_N = 700, SPARK_N = 700;
const dustPts = [points(DUST_N, 0.025, DOT), points(DUST_N, 0.025, DOT)];
const goldPts = points(GOLD_N, 0.04, DOT), sparkPts = points(SPARK_N, 0.035, DOT, 7);
const DUS = seeds(DUST_N, 71), GDS = seeds(GOLD_N, 73);

// ------------------------------------------------------------------ planos (personajes y sombras)
function actorPlane(order, CW = 2048, SZ = 3.6) {
  const c = document.createElement('canvas'); c.width = c.height = CW;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = order; scene.add(m);
  return { c, g: c.getContext('2d'), tex, m, center: V3(0, 0, 0), CW, SZ, PXM: CW / SZ };
}
const PL = [actorPlane(4), actorPlane(4)];
const MP = [actorPlane(3, 2048, 14), actorPlane(3, 1024, 2.4)];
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
const LW = (k, x, y, z) => V3(OX[k] + x, y, z);

// ------------------------------------------------------------------ guion
let EV = null, SH = null, KICKS = [], HOURS = [8.0, 10.34, 12.365, 15.59];
const T = { DROP: 8.0, END: 22, F1: 16.5 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.14) : 0);
const hourPulse = (t) => pulseFrom(HOURS, t, 0.22);
const hourIdx = (t) => HOURS.filter((h) => t >= h).length;              // 0 antes del drop, 1..4 = 01:00..04:00
const mix = mixP;
const PS = {
  lie: { lean: 6, head: 22, ua_l: 6, fa_l: 8, ua_r: 8, fa_r: 12, th_l: 0, sh_l: 0, th_r: 2, sh_r: 0 },
  sit: { lean: 6, head: -2, ua_l: 22, fa_l: 40, ua_r: 26, fa_r: 44, th_l: 84, sh_l: -84, th_r: 84, sh_r: -88 },
  stand: { lean: 2, head: -4, ua_l: 10, fa_l: 14, ua_r: -6, fa_r: 18, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  walk: { lean: 5, head: -2, ua_l: 14, fa_l: 22, ua_r: -12, fa_r: 22, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  kneel: { lean: 30, head: 18, ua_l: 30, fa_l: 20, ua_r: 36, fa_r: 24, th_l: 4, sh_l: -94, th_r: -2, sh_r: -88 },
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
const HIP_LIE = { x: -0.9, y: 0.41 }, HIP_SIT = { x: -0.05, y: 0.4186 }, X_STAND = 0.33, X_KNEEL = 1.9, X_BACK = 0.55, STRIDE = 0.3, V = 1.05;
const walkPh = (d) => d / STRIDE * Math.PI;
const LAMP_SW = (k) => LW(k, LAMP.x + 0.12, 0.62, LAMP.z + 0.05);
const lampReach = (t, a, b) => smooth(prog(t, a, a + 0.3)) * (1 - smooth(prog(t, b, b + 0.35)));
// ---- POSPONER (arriba): siempre en la cama
function topAt(t) {
  const r = { rot: -90, hip: LW(0, HIP_LIE.x, HIP_LIE.y, ZC), facing: 1, scale: 1, ik: [] };
  let p = { ...PS.lie };
  p.head += 14 * smooth(prog(t, 0.15, 0.45)) * (1 - smooth(prog(t, 0.7, 1.0)));        // levanta la cabeza: mira la sombra con fastidio
  r.ik.push({ side: 'r', target: LAMP_SW(0), amt: lampReach(t, 0.65, 1.05) });
  const pull = smooth(prog(t, 1.35, 1.6)) * (1 - smooth(prog(t, 2.05, 2.25)));
  if (pull > 0.01) r.ik.push({ side: 'l', target: LW(0, -1.55 - 0.3 * smooth(prog(t, 1.5, 2.1)), 0.62 + 0.12 * Math.sin(Math.PI * prog(t, 1.5, 2.1)), ZC + 0.1), amt: pull });
  if (t > 1.2) p = shiver(p, t, 1.2 + 0.8 * smooth(prog(t, 3.5, 8)), 0.3);
  r.pose = breathe(p, t, 1.2, 0.2);
  return r;
}
// ---- RESOLVER (abajo)
function botX(t) {
  if (t < 2.3) return X_STAND;
  if (t < 4.1) { const d = t - 2.3; return Math.min(X_KNEEL, X_STAND + V * (d - 0.25 * (1 - Math.exp(-d / 0.25)))); }
  if (t < 6.85) return X_KNEEL;
  const d = t - 6.85; return Math.max(X_BACK, X_KNEEL - V * (d - 0.25 * (1 - Math.exp(-d / 0.25))));
}
const touchAmt = (t) => smooth(prog(t, 4.25, 4.5)) * (1 - smooth(prog(t, 6.3, 6.55)));
function botAt(t) {
  const r = { facing: 1, scale: 1, ik: [] };
  if (t >= T.DROP) {                                                   // duerme en paz
    r.rot = -90; r.hip = LW(1, HIP_LIE.x, HIP_LIE.y, ZC);
    const p = { ...PS.lie, head: 16, ua_r: 4, fa_r: 6 };
    p.lean += 1.5 * Math.sin(t * 2 * Math.PI / 4.2);
    r.pose = p; return r;
  }
  if (t < 1.0) {                                                       // acostado: mira la sombra y enciende la lámpara
    r.rot = -90; r.hip = LW(1, HIP_LIE.x, HIP_LIE.y, ZC);
    const p = { ...PS.lie }; p.head += 16 * smooth(prog(t, 0.1, 0.35));
    r.ik.push({ side: 'r', target: LAMP_SW(1), amt: lampReach(t, 0.42, 0.8) });
    r.pose = breathe(p, t, 1, 1); return r;
  }
  if (t < 2.1) {                                                       // se incorpora, se desliza al borde de los pies y baja las piernas
    const u = easeInOut(prog(t, 1.0, 1.45)), s = easeInOut(prog(t, 1.4, 1.95));
    const hx = lerp(HIP_LIE.x, HIP_SIT.x, s), bend = smooth((hx + 0.38 - BED.x1 + 0.02) / 0.3);
    r.rot = -90 * (1 - u); r.hip = LW(1, hx, lerp(HIP_LIE.y, HIP_SIT.y, u), ZC);
    const p = mix(PS.lie, PS.sit, u);
    p.th_l = p.th_r = 90 * u - 6 * bend; p.sh_l = -84 * bend; p.sh_r = -88 * bend; p.lean = lerp(6, 6, u) + 8 * Math.sin(Math.PI * u);
    r.pose = p; return r;
  }
  let p;
  r.anchor = LW(1, botX(t), 0, ZC);
  if (t < 2.45) {                                                      // se pone de pie
    const u = easeInOut(prog(t, 2.1, 2.45));
    r.anchor.x = OX[1] + lerp(HIP_SIT.x, X_STAND, u);
    p = mix(PS.sit, PS.stand, u); p.lean += 22 * Math.sin(Math.PI * u);
  } else if (t < 4.1) {
    p = walk(PS.walk, walkPh(botX(t) - X_STAND), 22 * Math.sin(Math.PI * clamp(prog(t, 2.3, 4.15) * 1.0)) ** 0.4, 1.25, 0.8);
    p.head += 8 * smooth(prog(t, 3.6, 4.0));
  } else if (t < 6.85) {
    const u = easeInOut(prog(t, 4.05, 4.4)), v = easeInOut(prog(t, 6.35, 6.8));
    p = mix(mix(PS.stand, PS.kneel, u), PS.stand, v);
    const ta = touchAmt(t);
    r.ik.push({ side: 'r', target: LW(1, BLOB.x - 0.08, 0.3, BLOB.z + 0.05), amt: ta });
    r.ik.push({ side: 'l', target: LW(1, BLOB.x - 0.16, 0.26, BLOB.z - 0.05), amt: ta * 0.9 });
  } else {
    r.facing = -1;
    p = walk(PS.walk, walkPh(X_KNEEL - botX(t)), 20 * smooth(prog(t, 6.85, 7.1)), 1.25, 0.8);
  }
  r.pose = breathe(p, t, 0.8, 1.0);
  return r;
}
function worldJoints(act) {
  const k = MPU * (act.scale || 1), J0 = joints(act.pose, k), fy = Math.max(J0.ft_l[1], J0.ft_r[1]), f = act.facing || 1, o = {};
  for (const key in J0) o[key] = V3(act.anchor.x + J0[key][0] * f, act.anchor.y + fy - J0[key][1], act.anchor.z);
  return o;
}

// ------------------------------------------------------------------ sábanas
function duvetParams(k, t) {
  const p = R[k].duvet.p; p.t = t; p.hx = -1.73;
  if (k === 0) {
    const c = easeInOut(prog(t, 1.5, 2.2)), peek = smooth(prog(t, 11.4, 11.8)) * (1 - smooth(prog(t, 12.9, 13.3)));
    p.x0 = lerp(-1.45, -2.02, c) + 0.3 * peek; p.x1 = 0.13; p.fold = 0;
    p.cover = c * (1 - 0.9 * peek);
    p.jit = t < 1.5 ? 0.1 : (0.6 + 0.8 * smooth(prog(t, 3.5, 8)) + 0.6 * hourPulse(t)) * (1 - 0.5 * peek);
    p.br = 0;
  } else {
    const fo = t < T.DROP ? easeInOut(prog(t, 0.95, 1.35)) : 0;
    p.x0 = -1.45; p.x1 = lerp(0.13, -1.15, fo); p.fold = fo; p.cover = 0; p.jit = 0;
    p.br = t >= T.DROP ? 0.02 * (0.5 + 0.5 * Math.sin(t * 2 * Math.PI / 4.2)) : 0;
  }
  updateDuvet(R[k].duvet);
}
// silueta de la sábana en el plano del personaje: el cuerpo de debajo no se dibuja (sin atravesar el colchón)
function duvetClip(pl, k) {
  const p = R[k].duvet.p, pts = [];
  for (let i = 0; i <= 30; i++) {
    const x = p.x0 + (p.x1 + 0.03 - p.x0) * i / 30;
    let best = null;
    for (let j = 0; j <= 8; j++) { const z = lerp(BED.z0 + 0.05, BED.z1 + 0.02, j / 8); const q = toPl(pl, LW(k, x, duvetTop(p, Math.min(x, p.x1), z) + 0.05 * smooth((x - p.x0) / 0.25), z)); if (!best || q[1] < best[1]) best = q; }
    pts.push(best);
  }
  const CW = pl.CW;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(CW, 0); ctx.lineTo(CW, CW); ctx.lineTo(pts[pts.length - 1][0], CW);
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.lineTo(pts[0][0], CW); ctx.lineTo(0, CW); ctx.closePath(); ctx.clip();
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
function drawActor(pl, act, fr, seed, style, center, k, alpha = 1) {
  placePlane(pl, center);
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  if (alpha <= 0.01) { pl.tex.needsUpdate = true; ctx = out.getContext('2d'); return null; }
  const ref = act.hip || act.anchor;
  const dA = camera.position.distanceTo(ref), dP = camera.position.distanceTo(pl.center);
  const kk = pl.PXM * MPU * (act.scale || 1) * (dP / Math.max(0.01, dA));
  ctx.save();
  duvetClip(pl, k);
  let J;
  if (act.rot !== undefined) {
    const hp = toPl(pl, act.hip), a = act.rot * Math.PI / 180, ca = Math.cos(-a), sa = Math.sin(-a);
    const inv = (q) => [hp[0] + (q[0] - hp[0]) * ca - (q[1] - hp[1]) * sa, hp[1] + (q[0] - hp[0]) * sa + (q[1] - hp[1]) * ca];
    const ik = (act.ik || []).filter((q) => (q.amt ?? 1) > 0.001).map((q) => ({ side: q.side, amt: q.amt ?? 1, target: inv(toPl(pl, q.target)) }));
    ctx.translate(hp[0], hp[1]); ctx.rotate(a); ctx.translate(-hp[0], -hp[1]);
    J = drawStick(hp, kk, act.pose, { seed: seed + fr * 7, anchorHip: true, facing: 1, ik, cracks: act.g || 0, alpha, ...style });
  } else {
    const ik = (act.ik || []).filter((q) => (q.amt ?? 1) > 0.001).map((q) => ({ side: q.side, amt: q.amt ?? 1, target: typeof q.target === 'function' ? q.target : toPl(pl, q.target) }));
    const sx = S(act.anchor), sx2 = S(act.anchor.clone().add(V3(act.facing, 0, 0)));
    const fac = Math.abs(sx2[0] - sx[0]) < 8 ? act.facing : Math.sign(sx2[0] - sx[0]);
    J = drawStick(toPl(pl, act.anchor.clone().add(V3(0, 0.012, 0))), kk, act.pose, { seed: seed + fr * 7, anchorHip: false, facing: fac, ik, cracks: act.g || 0, alpha, ...style });
  }
  ctx.restore();
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  return J;
}

// ------------------------------------------------------------------ sombra / monstruo (2D sobre un plano 3D)
function drawBlob(g, cx, cy, R, t, o) {
  if (R < 1 || o.alpha <= 0.01) return;
  const r = mulberry32(o.seed || 5);
  g.save(); g.globalAlpha = o.alpha;
  const arms = [];
  for (let i = 0; i < (o.arms || 0); i++) {
    const side = i % 2 ? 1 : -1, base = -Math.PI / 2 + side * (0.35 + (o.spread || 1.25) * (Math.floor(i / 2) + r()) / Math.max(1, Math.ceil(o.arms / 2)));
    arms.push({ a: base, len: R * (0.9 + 0.5 * r()) * (o.reach || 1), w: R * (0.16 + 0.08 * r()), ph: r() * 6.28, sp: 0.8 + r() * 0.8 });
  }
  const path = (grow) => {
    g.beginPath();
    for (let i = 0; i <= 72; i++) {
      const a = i / 72 * Math.PI * 2;
      let rr = R * (1 + 0.07 * Math.sin(5 * a + t * 2.6) + 0.05 * Math.sin(9 * a - t * 3.4) + 0.03 * Math.sin(17 * a + t * 6)) + grow;
      let x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.92;
      if (o.floor !== undefined) y = Math.min(y, o.floor);
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath();
  };
  const arm = (A, grow) => {
    const w0 = A.w + grow, n = 22;
    let px = cx + Math.cos(A.a) * R * 0.7, py = cy + Math.sin(A.a) * R * 0.7, ang = A.a;
    const L = [], Rr = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n; ang = A.a + 0.6 * Math.sin(t * A.sp + A.ph + u * 3) * u + 0.5 * u * Math.sign(Math.cos(A.a));
      if (i) { px += Math.cos(ang) * A.len / n; py += Math.sin(ang) * A.len / n; }
      const w = w0 * (1 - u * 0.92), nx = -Math.sin(ang), ny = Math.cos(ang);
      L.push([px + nx * w, py + ny * w]); Rr.push([px - nx * w, py - ny * w]);
    }
    g.beginPath(); L.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); for (let i = Rr.length - 1; i >= 0; i--) g.lineTo(Rr[i][0], Rr[i][1]); g.closePath();
  };
  // borde frío (regla 4) y cuerpo de tinta
  g.shadowColor = o.rim || 'rgba(110,150,255,0.9)'; g.shadowBlur = Math.max(6, R * 0.12);
  g.fillStyle = 'rgba(90,130,255,0.55)';
  for (const A of arms) { arm(A, R * 0.02 + 2); g.fill(); }
  path(R * 0.03 + 2); g.fill();
  g.shadowBlur = 0; g.fillStyle = 'rgba(3,4,9,0.97)';
  for (const A of arms) { arm(A, 0); g.fill(); }
  path(0); g.fill();
  // ojos
  const ne = o.eyes || 2;
  for (let i = 0; i < ne; i++) {
    const pair = Math.floor(i / 2), side = i % 2 ? 1 : -1;
    const ex = cx + side * R * (0.2 + 0.08 * pair) + (pair ? (r() - 0.5) * R * 0.5 : 0), ey = cy - R * (0.25 - 0.18 * pair) + (pair ? (r() - 0.5) * R * 0.3 : 0);
    const es = R * (pair ? 0.07 : 0.1) * (o.eyeScale || 1), blink = Math.abs(Math.sin(t * 0.7 + pair * 1.7)) > 0.985 ? 0.15 : 1;
    const gl = g.createRadialGradient(ex, ey, 0, ex, ey, es * 4); gl.addColorStop(0, `rgba(170,210,255,${0.6 * o.alpha})`); gl.addColorStop(1, 'rgba(120,170,255,0)');
    g.fillStyle = gl; g.fillRect(ex - es * 4, ey - es * 4, es * 8, es * 8);
    g.fillStyle = '#e8f4ff'; g.beginPath(); g.ellipse(ex, ey, es * 1.3, es * blink, side * 0.25, 0, Math.PI * 2); g.fill();
    if (o.red) { g.fillStyle = `rgba(255,40,50,${o.red})`; g.beginPath(); g.ellipse(ex + side * es * 0.2, ey, es * 0.45, es * 0.6 * blink, 0, 0, Math.PI * 2); g.fill(); }
  }
  g.restore();
}
function drawMonsterPlane(mp, k, world, Rm, t, o) {
  placePlane(mp, world);
  const g = mp.g; g.clearRect(0, 0, mp.CW, mp.CW);
  const c = toPl(mp, world), Rpx = Rm * mp.PXM;
  const fl = o.floorY !== undefined ? toPl(mp, V3(world.x, o.floorY, world.z))[1] : undefined;
  drawBlob(g, c[0], c[1], Rpx, t, { ...o, floor: fl });
  mp.tex.needsUpdate = true;
}
// tamaño y posición de la sombra de arriba (se alimenta de la que se ignoró)
const GROW = [0.35, 3.6, 5.3, 6.9];
function topBlob(t) {
  let R = 0.16;
  GROW.forEach((g0, i) => { R += [0, 0.06, 0.07, 0.08][i] * easeOut(prog(t, g0, g0 + 0.5)); });
  R += 0.12 * Math.exp(-Math.max(0, t - 7.8) / 0.15) * (t >= 7.8 ? 1 : 0);                 // estallido 7.8
  const near = smooth(prog(t, 3.5, 7.9));
  let x = lerp(BLOB.x, 1.15, near), y = R * 0.85, z = BLOB.z;
  let arms = Math.round(2 * smooth(prog(t, 5.0, 7.5))), eyes = 2, red = 0.25 * smooth(prog(t, 5, 7.9)), reach = 0.9;
  if (t >= T.DROP) {
    const hi = hourIdx(t), hp = (i) => (i < HOURS.length ? easeOut(prog(t, HOURS[i], HOURS[i] + 0.35)) : 0);
    R = 1.0 + 0.45 * hp(1) + 0.55 * hp(2) + 0.7 * hp(3) + 0.1 * Math.sin(t * 1.7);
    R *= 1 + 0.05 * hourPulse(t) + 0.02 * beatPulse(t);
    const up = smooth(prog(t, T.DROP, T.DROP + 0.4));
    x = lerp(1.15, 0.4, up); y = lerp(0.45, 1.25 + 0.25 * (hi - 1), up); z = -2.05;
    arms = 4 + 2 * hi; eyes = 2 + 2 * hi; red = 0.7; reach = 1.15 + 0.1 * hi;
    if (t >= T.F1) { x += 0.1 * Math.sin(t * 0.6); }
  }
  return { R, pos: V3(OX[0] + x, y, z), arms, eyes, red, reach };
}
const vanish = (t) => smooth(prog(t, 4.5, 6.3));
function botBlob(t) { const v = vanish(t); return { R: 0.16 * (1 - v) * (1 + 0.15 * Math.sin(t * 30) * v), pos: LW(1, BLOB.x, 0.16 * (1 - v) * 0.85, BLOB.z) }; }
// brazos del monstruo por delante, colgando del techo sobre la cama (2D en el panel)
function frontArms(t, bedS, a, n) {
  if (a <= 0.01) return;
  const r = mulberry32(31);
  ctx.save(); ctx.globalAlpha = a;
  for (let i = 0; i < n; i++) {
    const x0 = 60 + i * (960 / Math.max(1, n - 1)) + (r() - 0.5) * 80, y0 = -60;
    const tx = bedS.x0 + (bedS.x1 - bedS.x0) * (0.1 + 0.8 * r()), ty = bedS.y + 30 * r();
    const ph = r() * 6.28, sw = 30 + 30 * r(), w0 = 14 + 12 * r();
    const pts = [];
    for (let s = 0; s <= 24; s++) { const u = s / 24; const ex = lerp(x0, tx, u) + Math.sin(u * 5 + t * 1.4 + ph) * sw * u, ey = lerp(y0, ty, Math.pow(u, 0.85)) + Math.cos(u * 4 + t * 1.1 + ph) * 12 * u; pts.push([ex, ey]); }
    const side = (grow) => { const Lp = [], Rp = []; for (let s = 0; s < pts.length; s++) { const p0 = pts[Math.max(0, s - 1)], p1 = pts[Math.min(pts.length - 1, s + 1)], dx = p1[0] - p0[0], dy = p1[1] - p0[1], l = Math.hypot(dx, dy) || 1, w = (w0 * (1 - s / pts.length * 0.9)) + grow; Lp.push([pts[s][0] - dy / l * w, pts[s][1] + dx / l * w]); Rp.push([pts[s][0] + dy / l * w, pts[s][1] - dx / l * w]); }
      ctx.beginPath(); Lp.forEach((q, j) => (j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); for (let j = Rp.length - 1; j >= 0; j--) ctx.lineTo(Rp[j][0], Rp[j][1]); ctx.closePath(); };
    ctx.shadowColor = 'rgba(110,150,255,0.8)'; ctx.shadowBlur = 10; ctx.fillStyle = 'rgba(90,130,255,0.35)'; side(2); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(3,4,9,0.96)'; side(0); ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ cámaras (perfil / 3/4, nunca desde atrás)
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
const VOFF = [-95, 100];
function camTop(t) {
  let pos, tgt, fov;
  if (t < T.DROP) { const u = smooth(prog(t, 0, 8)); pos = V3(lerp(0.15, 0.25, u), lerp(1.5, 1.45, u), lerp(2.75, 2.4, u)); tgt = V3(lerp(0.15, 0.2, u), 0.55, -1.5); fov = 56; }
  else if (t < T.F1) { const u = easeInOut(prog(t, T.DROP, T.DROP + 1.2)), v = prog(t, T.DROP + 1.2, T.F1); pos = V3(lerp(0.25, 0.35, u) + 0.1 * v, lerp(1.45, 1.15, u), lerp(2.4, 3.2, u) - 0.15 * v); tgt = V3(lerp(0.25, 0.3, u), lerp(0.55, 1.25, u), lerp(-1.5, -1.7, u)); fov = lerp(54, 60, u); }
  else { const u = prog(t, T.F1, T.END); pos = V3(lerp(0.45, 0.75, u), lerp(1.15, 1.05, u), lerp(3.05, 2.7, u)); tgt = V3(lerp(0.3, 0.4, u), lerp(1.3, 1.5, u), -1.7); fov = 60; }
  pos.x += OX[0]; tgt.x += OX[0];
  return { pos, tgt, fov };
}
function camBot(t) {
  let pos, tgt, fov;
  if (t < 2.2) { const u = smooth(prog(t, 0, 8)); pos = V3(OX[1] + lerp(0.15, 0.25, u), lerp(1.5, 1.45, u), lerp(2.75, 2.4, u)); tgt = V3(OX[1] + lerp(0.15, 0.2, u), 0.55, -1.5); fov = 56; }
  else if (t < T.DROP) {
    const c0 = camBot(2.199), hx = botX(t), u = easeInOut(prog(t, 2.2, 4.3)), w = easeInOut(prog(t, 6.8, 7.95));
    const a = V3(lerp(c0.pos.x - OX[1], 1.35, u), lerp(c0.pos.y, 1.3, u), lerp(c0.pos.z, 2.5, u));
    pos = a.lerp(V3(0.55, 1.4, 2.2), w); tgt = V3(lerp(c0.tgt.x - OX[1], hx + 0.25, smooth(prog(t, 2.2, 3.0))), lerp(0.72, 0.62, u), -1.55); fov = 54;
    pos.x += OX[1]; tgt.x += OX[1];
  } else {
    const u = prog(t, T.DROP, T.END), v = easeInOut(prog(t, T.F1, T.END));
    pos = V3(OX[1] + lerp(0.1, -0.05, u) - 0.2 * v, lerp(1.35, 1.28, u), lerp(1.95, 1.75, u) - 0.3 * v); tgt = V3(OX[1] - 0.5 + 0.1 * v, 0.6, -1.55); fov = 52;
  }
  return { pos, tgt, fov };
}
function applyCam(cam, c, t, k, voff) {
  const sc = Math.max(1, c.pos.distanceTo(c.tgt) / 6);
  cam.position.copy(c.pos); cam.position.x += n1(t + k * 3) * 0.05 * sc; cam.position.y += n2(t + k * 3) * 0.04 * sc;
  if (k === 0) {                                                       // sacudida arriba: estallido 7.8, drop y cada hora
    const sh = 0.05 * (t >= 7.8 ? Math.exp(-(t - 7.8) / 0.12) : 0) + 0.07 * hourPulse(t);
    cam.position.x += sh * Math.sin(t * 91); cam.position.y += sh * Math.cos(t * 77);
  }
  const punch = 0.008 * beatPulse(t) + (k === 0 ? 0.025 * hourPulse(t) : 0);
  cam.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  cam.setViewOffset(W, PANEL_H, 0, voff, W, PANEL_H);
  cam.updateProjectionMatrix(); cam.lookAt(c.tgt); cam.updateMatrixWorld();
}

// ------------------------------------------------------------------ reloj compartido
function clockMin(t) {
  if (t < 3.5) return lerp(0, 3, t / 3.5);
  if (t < 4.3) return lerp(5, 10, prog(t, 3.5, 4.3));
  if (t < 6.0) return lerp(10, 30, prog(t, 4.3, 6.0));
  if (t < 7.5) return lerp(30, 90, prog(t, 6.0, 7.5));
  if (t < T.DROP) return 90;
  const hi = hourIdx(t);
  if (hi < 4) return 60 + 60 * hi;
  return 300 + 5 * prog(t, HOURS[3], T.END);
}
const fmtClock = (m) => { const tot = (23 * 60 + Math.floor(m)) % 1440; return `${String(Math.floor(tot / 60)).padStart(2, '0')}:${String(tot % 60).padStart(2, '0')}`; };
function drawClock(r, str, color) {
  const key = str + color; if (r.lastClock === key) return;
  const g = r.ck.getContext('2d'); g.fillStyle = '#050506'; g.fillRect(0, 0, 256, 96);
  g.font = '700 70px "DejaVu Sans Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillText('88:88', 128, 52);
  g.shadowColor = color; g.shadowBlur = 16; g.fillStyle = color; g.fillText(str, 128, 52);
  r.ckTex.needsUpdate = true; r.lastClock = key;
}
function drawStrip(t, kp, hp) {
  const [y0, y1] = STRIP;
  ctx.save();
  const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#06070c'); g.addColorStop(0.5, '#0b0c14'); g.addColorStop(1, '#06070c');
  ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0);
  ctx.shadowColor = 'rgba(255,190,100,0.9)'; ctx.shadowBlur = 10 + 14 * Math.max(kp, hp);
  ctx.fillStyle = `rgba(255,${196 + 30 * hp},${120 + 80 * hp},0.95)`; ctx.fillRect(0, y0, W, 3); ctx.fillRect(0, y1 - 3, W, 3);
  ctx.restore();
  // reloj digital grande
  const str = fmtClock(clockMin(t)), cy = y0 + 84, pop = 1 + 0.12 * hp;
  ctx.save(); ctx.translate(W / 2 - 30, cy); ctx.scale(pop, pop);
  ctx.font = '700 122px "DejaVu Sans Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,190,110,0.07)'; ctx.fillText('88:88', 0, 4);
  const colon = Math.floor(t * 2) % 2 ? 0.35 : 1;
  ctx.shadowColor = `rgba(255,${170 + 60 * hp},${80 + 120 * hp},0.95)`; ctx.shadowBlur = 26 + 30 * hp;
  ctx.fillStyle = hp > 0.3 ? '#fff4dc' : '#ffbe58';
  const [hh, mm] = str.split(':'); const cw = ctx.measureText('8').width;
  ctx.fillText(hh, -cw * 1.5, 4); ctx.fillText(mm, cw * 1.5, 4); ctx.globalAlpha = colon; ctx.fillText(':', 0, 0);
  ctx.restore();
  // AM/PM y barra de la noche 23:00 -> 04:00
  ctx.save(); ctx.font = `800 26px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffcf80'; ctx.shadowColor = '#ffb050'; ctx.shadowBlur = 8;
  const m = clockMin(t), ampm = (23 * 60 + m) % 1440 >= 720 ? 'PM' : 'AM';
  ctx.fillText(ampm, W / 2 + 160 + 10 * hp, cy + 26);
  const bx0 = SAFE.left + 20, bx1 = W - SAFE.right - 20, by = y1 - 30, frac = clamp(m / 300);
  ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,190,110,0.16)'; ctx.fillRect(bx0, by - 3, bx1 - bx0, 6);
  ctx.fillStyle = '#ffb24a'; ctx.shadowColor = '#ffb24a'; ctx.shadowBlur = 10; ctx.fillRect(bx0, by - 3, (bx1 - bx0) * frac, 6);
  ctx.font = `700 17px ${FONT}`; ctx.textAlign = 'center'; ctx.shadowBlur = 0;
  ['23', '00', '01', '02', '03', '04'].forEach((h, i) => { const x = lerp(bx0, bx1, i / 5); const on = frac >= i / 5 - 1e-6; ctx.fillStyle = on ? '#ffd08a' : 'rgba(255,208,138,0.35)'; ctx.fillRect(x - 1.5, by - 9, 3, 18); ctx.fillText(h + ':00', clamp(x, bx0 + 22, bx1 - 22), by - 20); });
  ctx.restore();
}

// ------------------------------------------------------------------ partículas
let SPK = [];
function buildSparks() {
  const r = mulberry32(2031); SPK = [];
  for (let i = 0; i < SPARK_N; i++) {
    const t0 = 4.5 + 1.8 * Math.pow(r(), 1.3), a = r() * Math.PI * 2, el = 0.2 + r() * 1.2, sp = 0.4 + r() * 1.1;
    SPK.push({ t0, vx: Math.cos(a) * Math.cos(el) * sp * 0.6, vz: Math.sin(a) * Math.cos(el) * sp * 0.4, vy: Math.sin(el) * sp, life: 0.7 + r() * 0.9, sz: 0.5 + r(), off: V3((r() - 0.5) * 0.25, r() * 0.25, (r() - 0.5) * 0.2) });
  }
  SPK.sort((a, b) => a.t0 - b.t0);
}
function sparksAt(t) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color, c = LW(1, BLOB.x, 0, BLOB.z);
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt = t - s.t0;
    if (!(dt >= 0 && dt < s.life) || t >= T.DROP) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    pa.setXYZ(i, c.x + s.off.x + s.vx * dt, 0.05 + s.off.y * (1 - vanish(s.t0)) + s.vy * dt - 0.35 * dt * dt, c.z + s.off.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * 1.2;
    ca.setXYZ(i, v, v * 0.72, v * 0.32);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
}
function dustAt(k, t, warm, cold) {
  const pts = dustPts[k], a = pts.geometry.attributes.position, c = pts.geometry.attributes.color;
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i], x = OX[k] - 3.0 + s.a * 6.0, z = RZ0 + 0.2 + s.b * 5.5, y = 0.1 + ((s.c * 2.6 + t * (0.03 + 0.05 * s.d)) % 2.6);
    a.setXYZ(i, x + Math.sin(t * 0.4 + s.e * 9) * 0.1, y, z);
    const v = (0.1 + 0.14 * s.e) * cold;
    c.setXYZ(i, v * lerp(0.62, 1.0, warm), v * 0.74, v * lerp(1.0, 0.36, warm));
  }
  a.needsUpdate = true; c.needsUpdate = true;
}
function goldAt(t, kp) {
  const a = goldPts.geometry.attributes.position, c = goldPts.geometry.attributes.color, on = t >= T.DROP;
  for (let i = 0; i < GOLD_N; i++) {
    const s = GDS[i], x = OX[1] - 2.8 + s.a * 5.2 + Math.sin(t * 0.5 + s.e * 7) * 0.15, y = 0.1 + ((s.b * 2.5 + t * (0.04 + 0.06 * s.c)) % 2.5), z = RZ0 + 0.3 + s.d * 3.5;
    a.setXYZ(i, x, y, z);
    const v = on ? (0.14 + 0.24 * s.e) * (0.7 + 0.3 * Math.sin(t * 2 + s.a * 20)) * (1 + 0.5 * kp) : 0;
    c.setXYZ(i, v, v * 0.7, v * 0.32);
  }
  a.needsUpdate = true; c.needsUpdate = true;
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
function winRays(x, y, a, t) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const r = mulberry32(77);
  for (let i = 0; i < 9; i++) {
    const th = 2.2 + i * 0.09 + (r() - 0.5) * 0.05, wd = 0.02 + r() * 0.03, op = (0.05 + r() * 0.06) * (0.8 + 0.2 * Math.sin(t * 0.8 + i)), Lr = 900;
    const g = ctx.createRadialGradient(x, y, 0, x, y, Lr);
    g.addColorStop(0, `rgba(255,196,120,${op * a})`); g.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(th - wd) * Lr, y + Math.sin(th - wd) * Lr); ctx.lineTo(x + Math.cos(th + wd) * Lr, y + Math.sin(th + wd) * Lr); ctx.closePath(); ctx.fill();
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
// cara: ojos asustados (arriba, al asomarse) / ojos cerrados y sonrisa (abajo, dormido)
const faceScared = (a) => (J, k, f) => { if (a <= 0.01) return; const hr = SEG.head * k; ctx.save(); ctx.globalAlpha = a; for (const dx of [0.15, 0.55]) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(J.head[0] + f * hr * dx, J.head[1] - hr * 0.15, hr * 0.17, hr * 0.24, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#0b0e16'; ctx.beginPath(); ctx.arc(J.head[0] + f * hr * (dx + 0.06), J.head[1] - hr * 0.12, hr * 0.08, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); };
const faceSleep = (a) => (J, k, f) => { if (a <= 0.01) return; const hr = SEG.head * k; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#3a1e08'; ctx.lineWidth = hr * 0.1; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(J.head[0] + f * hr * 0.42, J.head[1] - hr * 0.18, hr * 0.14, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.beginPath(); ctx.arc(J.head[0] + f * hr * 0.45, J.head[1] + hr * 0.12, hr * 0.28, f > 0 ? 0.35 : Math.PI - 1.45, f > 0 ? 1.45 : Math.PI - 0.35); ctx.stroke(); ctx.restore(); };

// ------------------------------------------------------------------ pasadas
const coldRim = { col: 'rgba(165,212,255,0.95)', dx: -1.5, dy: -1.6, wid: 1.8, blur: 4, a: 1 };
const goldRim = (dx) => ({ col: 'rgba(255,208,130,0.95)', dx, dy: -1.4, wid: 2.0, blur: 7, a: 1 });
const lampOnB = (t) => (t < 0.75 ? 0 : t < EV.dim ? 1 : t < T.DROP ? 0.22 : 0);
const lampOnT = (t) => (t < 1.05 ? 0.75 : 0);
function setLights(k, t, kp, hp) {
  const post = t >= T.DROP;
  for (let i = 0; i < 2; i++) for (const n in L[i]) L[i][n].intensity = 0;
  const l = L[k], r = R[k];
  if (k === 0) {
    const lo = lampOnT(t), grow = smooth(prog(t, 3.5, 7.9));
    l.lamp.intensity = 7 * lo; l.moon.intensity = 6; l.ice.intensity = post ? 4 : 5;
    l.blob.position.set(OX[0] + lerp(BLOB.x - 0.3, 0.5, smooth(prog(t, 3.5, 8.5))), post ? 1.4 : 0.4, BLOB.z + 0.4);
    l.blob.intensity = post ? 6 + 6 * hp : 1.5 + 4 * grow; l.blob.distance = post ? 7 : 4;
    hemi.intensity = post ? 0.85 : 1.0; moonL.intensity = 0.7; warmHemi.intensity = 0.25 * lo;
    r.shade.material.emissiveIntensity = 0.9 * lo; r.bulb.visible = lo > 0;
    r.win.material.map = r.winNight || (r.winNight = r.win.material.map);
    scene.fog = new THREE.FogExp2(col('#0c1222'), 0.025);
    renderer.toneMappingExposure = 1.05;
  } else {
    const lo = lampOnB(t), dawn = post ? smooth(prog(t, T.DROP, 15)) : 0;
    l.lamp.intensity = 9 * lo + (post ? 1.2 : 0); l.moon.intensity = post ? 6 * (1 - dawn) : 6; l.ice.intensity = post ? 3 : 5;
    l.blob.intensity = t < 6.3 ? 1.5 * (1 - vanish(t)) : 0; l.blob.position.set(OX[1] + BLOB.x - 0.3, 0.4, BLOB.z + 0.4);
    l.gold.intensity = t < T.DROP ? 5 * Math.sin(Math.PI * prog(t, 4.45, 6.6)) : 0;
    l.sun.intensity = post ? 4 + 10 * dawn : 0;
    hemi.intensity = post ? lerp(0.9, 0.6, dawn) : 1.0; moonL.intensity = post ? 0.7 * (1 - dawn) : 0.7; warmHemi.intensity = 0.15 + 0.6 * lo + (post ? 0.3 + 0.8 * dawn : 0);
    r.shade.material.emissiveIntensity = 0.9 * lo + (post ? 0.15 : 0); r.bulb.visible = lo > 0.1;
    if (!r.winNight) r.winNight = r.win.material.map;
    r.win.material.map = post ? WIN_DAWN : r.winNight; r.win.material.color.setScalar(post ? 0.6 + 0.6 * dawn : 1);
    scene.fog = new THREE.FogExp2(col('#141a28').lerp(col('#3a2a20'), post ? dawn : 0.3 * lo), 0.025);
    renderer.toneMappingExposure = 1.05 + 0.1 * dawn;
  }
}
function setVis(k) {
  R.forEach((r, i) => { r.g.visible = i === k; });
  PL[0].m.visible = k === 0; PL[1].m.visible = k === 1; MP[0].m.visible = k === 0; MP[1].m.visible = k === 1;
  dustPts[0].visible = k === 0; dustPts[1].visible = k === 1; goldPts.visible = k === 1; sparkPts.visible = k === 1;
}
function glPass(k) {
  const y = k === 0 ? H - PANEL_H : 0;
  renderer.setScissorTest(true); renderer.setViewport(0, y, W, PANEL_H); renderer.setScissor(0, y, W, PANEL_H);
  renderer.render(scene, k === 0 ? camT : camB);
}
function bedScreen(k) {
  const a = S(LW(k, BED.x0 + 0.3, 0.7, ZC)), b = S(LW(k, BED.x1, 0.6, ZC));
  return { x0: a[0], x1: b[0], y: (a[1] + b[1]) / 2 };
}

// ------------------------------------------------------------------ render
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t), hp = hourPulse(t), post = t >= T.DROP;
  LABEL_BOXES.length = 0;
  const clk = fmtClock(clockMin(t));
  drawClock(R[0], clk, '#ff5a4a'); drawClock(R[1], clk, '#ffb24a');
  // ================= panel de arriba: POSPONER
  usePanel(0); setVis(0); setLights(0, t, kp, hp);
  applyCam(camT, camTop(t), t, 0, VOFF[0]);
  duvetParams(0, t);
  const A = topAt(tq);
  const covered = smooth(prog(t, 2.05, 2.25)), peek = smooth(prog(t, 11.5, 11.9)) * (1 - smooth(prog(t, 12.8, 13.2)));
  const aTop = Math.max(1 - covered, peek);
  drawActor(PL[0], A, fr, 3, { color: '#d4dcec', back: '#9aa4b8', ink: '#0b0e16', glow: 'rgba(120,170,255,0.45)', rim: coldRim, post: faceScared(peek) }, A.hip.clone().add(V3(-0.5, 0.25, 0.05)), 0, aTop);
  const tb = topBlob(t);
  drawMonsterPlane(MP[0], 0, tb.pos, tb.R, t, { alpha: post ? 0 : 1, arms: tb.arms, eyes: tb.eyes, red: tb.red, reach: tb.reach, seed: 7, floorY: post ? undefined : 0.004, eyeScale: post ? 0.9 : 1.2 });
  dustAt(0, t, 0, 1);
  glPass(0);
  const blob8 = topBlob(7.99), b8 = S(blob8.pos), b8r = Math.abs(S(blob8.pos.clone().add(V3(0, blob8.R, 0)))[1] - b8[1]);
  const topS = { bed: bedScreen(0), lamp: S(LW(0, LAMP.x, 0.92, LAMP.z)), blob: S(tb.pos), win: S(LW(0, 1.25, 1.55, RZ0)), b8, b8r };
  // ================= panel de abajo: RESOLVER
  usePanel(1); setVis(1); setLights(1, t, kp, hp);
  applyCam(camB, camBot(t), t, 1, VOFF[1]);
  duvetParams(1, t);
  const B = botAt(tq);
  B.g = post ? 0.9 + 0.3 * kp : 0.3 + 0.5 * smooth(prog(t, 0.75, 2.2)) + 1.3 * Math.sin(Math.PI * prog(t, 4.4, 6.9));
  const bc = B.hip ? B.hip.clone().add(V3(-0.3, 0.3, 0.05)) : B.anchor.clone().add(V3(0, 0.95, 0.05));
  const lampSide = S(LW(1, LAMP.x, 1, LAMP.z))[0] < S(B.hip || B.anchor)[0] ? -1.6 : 1.6;
  drawActor(PL[1], B, fr, 1, { rim: post || lampOnB(t) > 0.5 ? goldRim(post ? 1.6 : lampSide) : coldRim, glow: post ? 'rgba(255,190,100,0.45)' : 'rgba(255,180,90,0.32)', post: post ? faceSleep(1) : null }, bc, 1);
  const bb = botBlob(t);
  drawMonsterPlane(MP[1], 1, bb.pos, Math.max(0, bb.R), t, { alpha: t < 6.35 ? 1 : 0, arms: 0, eyes: 2, red: 0, seed: 7, floorY: 0.004, eyeScale: 1.2, rim: 'rgba(255,190,110,0.9)' });
  dustAt(1, t, post ? 1 : 0.5 * lampOnB(t), post ? 0.6 : 1); goldAt(t, kp); sparksAt(t);
  glPass(1);
  const botS = { lamp: S(LW(1, LAMP.x, 0.92, LAMP.z)), blob: S(LW(1, BLOB.x, 0.12, BLOB.z)), win: S(LW(1, 1.25, 1.55, RZ0)) };
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  // ---- arriba
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, PANEL_H); ctx.clip();
  if (lampOnT(t) > 0) halo(topS.lamp[0], topS.lamp[1], 180, '255,180,100', 0.35);
  if (topS.win[2] < 1) halo(topS.win[0], topS.win[1], 260, '150,190,255', 0.12);
  halo(topS.blob[0], topS.blob[1], (post ? 520 : 90 + 140 * smooth(prog(t, 3.5, 7.9))), '80,120,255', post ? 0.18 + 0.15 * hp : 0.15);
  if (post) {
    const hpx = (i) => (i < HOURS.length ? easeOut(prog(t, HOURS[i], HOURS[i] + 0.35)) : 0), up = easeOut(prog(t, T.DROP, T.DROP + 0.45)), hi = hourIdx(t);
    const Rh = (150 + 60 * hpx(1) + 60 * hpx(2) + 70 * hpx(3)) * (1 + 0.06 * hp + 0.02 * kp) + 6 * Math.sin(t * 1.7);
    const cx = lerp(topS.b8[0], 600 + 30 * Math.sin(t * 0.5), up), cy = lerp(topS.b8[1], Math.min(topS.bed.y - 40 - Rh * 0.9, 330), up);
    drawBlob(ctx, cx, cy, lerp(topS.b8r, Rh, up), t, { alpha: 1, arms: 6 + 2 * hi, eyes: 2 + 2 * hi, red: 0.75, reach: 1.6, spread: 2.3, seed: 7, eyeScale: 0.9 });
  }
  if (post) frontArms(t, topS.bed, 0.9 * smooth(prog(t, HOURS[1] - 0.2, HOURS[1] + 0.4)), 1 + hourIdx(t));
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(186,204,240)'; ctx.fillRect(0, 0, W, PANEL_H);
  ctx.globalCompositeOperation = 'source-over';
  const fl = Math.max(t >= 7.8 && t < T.DROP ? Math.exp(-(t - 7.8) / 0.1) * 0.5 : 0, 0.45 * hp);
  if (fl > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(90,130,255,${fl * 0.5})`; ctx.fillRect(0, 0, W, PANEL_H); ctx.restore(); }
  vignetteP(0, PANEL_H, post ? 0.72 : 0.6);
  ctx.restore();
  // ---- abajo
  ctx.save(); ctx.beginPath(); ctx.rect(0, STRIP[1], W, PANEL_H); ctx.clip();
  const lo = lampOnB(t);
  if (lo > 0) halo(botS.lamp[0], botS.lamp[1], 160 + 200 * lo, '255,180,100', 0.2 + 0.3 * lo);
  if (t >= 4.45 && t < T.DROP) { const g = Math.sin(Math.PI * prog(t, 4.45, 6.6)); halo(botS.blob[0], botS.blob[1], 120 + 160 * g, '255,200,120', 0.6 * g); if (t > 6.2 && t < 6.6) halo(botS.blob[0], botS.blob[1], 70, '255,240,200', 1.2 * Math.sin(Math.PI * prog(t, 6.2, 6.6))); }
  const dawn = post ? smooth(prog(t, T.DROP, 15)) : 0;
  if (post && botS.win[2] < 1) { halo(botS.win[0], botS.win[1] + 40, 380, '255,180,100', 0.25 + 0.35 * dawn); winRays(botS.win[0], botS.win[1] + 40, 0.5 + 0.7 * dawn, t); }
  ctx.globalCompositeOperation = 'multiply';
  const wg = post ? 0.55 + 0.45 * dawn : 0.55 * lo;
  ctx.fillStyle = `rgb(${[lerp(186, 255, wg), lerp(204, 228, wg), lerp(240, 198, wg)].map(Math.round).join(',')})`; ctx.fillRect(0, STRIP[1], W, PANEL_H);
  ctx.globalCompositeOperation = 'source-over';
  const df = post ? Math.exp(-(t - T.DROP) / 0.4) : 0;
  if (df > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,206,130,${0.35 * df})`; ctx.fillRect(0, STRIP[1], W, PANEL_H); ctx.restore(); }
  if (t >= 7.93 && t < T.DROP) { ctx.fillStyle = 'rgba(0,0,0,0.9)'; ctx.fillRect(0, STRIP[1], W, PANEL_H); }
  vignetteP(STRIP[1], PANEL_H, post ? 0.42 : 0.55);
  ctx.restore();
  // ---- franja con el reloj
  drawStrip(t, kp, hp);
  // ---- pastillas (clamp T2)
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.14)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.14));
  const aPill = 1 - smooth(prog(t, SH.txt1 - 0.25, SH.txt1));
  label('POSPONER', SAFE.left, STRIP[0] - 46, aPill, '140,190,255', 32, 'left');
  label('RESOLVER', SAFE.left, STRIP[1] + 46, aPill, '255,206,120', 32, 'left');
  // ---- textos (degradado oscuro detrás: regla 2)
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.22, `rgba(5,3,3,${0.72 * a})`); g.addColorStop(0.78, `rgba(5,3,3,${0.72 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 4.25, 4.5)));
  band(205, 420, aIntro);
  caption('EL MISMO PROBLEMA', 288, aIntro, '#e6eefb', 62);
  caption('A LAS 11 PM.', 364, aIntro, '#ffcf73', 62);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  band(STRIP[0] - 120, STRIP[0] + 4, a1);
  caption('LO QUE IGNORAS DE DÍA', STRIP[0] - 40, a1, '#fff1d6', 60, pop(SH.txt1));
  band(STRIP[1] - 4, STRIP[1] + 120, a2);
  caption('SE VUELVE UN MONSTRUO A LAS 3 AM.', STRIP[1] + 72, a2, '#ffcf73', 60, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__labels = LABEL_BOXES.slice();
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop; HOURS = SH.hours;
  KICKS = SH.kicks.map((k) => k.t);
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  buildSparks();
  return { SH: { drop: SH.drop, hours: HOURS } };
};
window.__ready = true;
