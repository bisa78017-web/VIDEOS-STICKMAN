// S3 E04 (ES) - "LA TUBERÍA DEL TIEMPO" (de bombear el sistema ajeno a construir el tuyo) - temporada 3, 100% original
// Nave industrial 3D en azul-gris frío. Nuestro stickman kintsugi bombea una gran palanca (TU TIEMPO): con cada bombeo
// esferas de energía dorada suben por una tubería de cristal, cruzan la nave y caen en una bóveda gigante ajena que crece
// como una montaña fría; a él solo le cae una monedita. Se detiene, sigue la tubería con la mirada, ve su pequeño motor
// apagado (TU SISTEMA), se le encienden las grietas, camina de perfil hasta la válvula de desvío y la gira (KRANK-CLACK!
// 7.75 s). DROP 8.00 s: la energía cambia de dirección, su motor arranca, los engranajes dorados giran al ritmo del bombo
// y el circuito sigue solo aunque él suelte la palanca. Cierre: la tubería vieja gris y apagada, él camina libre.
// Three.js (nave, tuberías de cristal, esferas por dentro del tubo, engranajes, vapor; 30 fps) + stickman 2D (12 fps).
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
const stdM = (c, o = {}) => new THREE.MeshStandardMaterial({ color: col(c), roughness: 0.6, metalness: 0.5, ...o });
function box(grp, mat, x0, x1, y0, y1, z0, z1) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); grp.add(m); return m; }
function cyl(grp, mat, x, y0, y1, z, r0, r1 = r0, seg = 20) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg), mat); m.position.set(x, (y0 + y1) / 2, z); grp.add(m); return m; }
// tubo recto entre dos puntos
function tube(grp, mat, a, b, r, seg = 16) {
  const d = b.clone().sub(a), L = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg, 1, true), mat);
  m.position.copy(a.clone().add(b).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); grp.add(m); return m;
}
function flange(grp, mat, p, dir, r) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.28, 8, 20), mat); m.position.copy(p); m.quaternion.setFromUnitVectors(V3(0, 0, 1), dir.clone().normalize()); grp.add(m); return m; }
function plateTex(seed) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = mulberry32(seed);
  g.fillStyle = '#3a3e46'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 16) for (let x = (y / 16 % 2) * 8; x < 512; x += 16) { g.save(); g.translate(x, y); g.rotate(((x + y) / 16 % 2 ? 1 : -1) * 0.7); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(-5, -1.5, 10, 3); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-5, 1.5, 10, 1); g.restore(); }
  g.fillStyle = 'rgba(0,0,0,0.6)'; for (let k = 0; k <= 512; k += 256) { g.fillRect(k - 2, 0, 4, 512); g.fillRect(0, k - 2, 512, 4); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '200,210,230'},${0.04 + 0.06 * r()})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
  return c;
}
function windowWallTex(seed) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), r = mulberry32(seed);
  g.fillStyle = '#1a1e26'; g.fillRect(0, 0, 1024, 512);
  for (let w = 0; w < 5; w++) {
    const x0 = 40 + w * 200, y0 = 60, ww = 150, hh = 400;
    const gr = g.createLinearGradient(0, y0, 0, y0 + hh); gr.addColorStop(0, '#c8d4e8'); gr.addColorStop(0.6, '#8a9ab8'); gr.addColorStop(1, '#5a6880');
    g.fillStyle = gr; g.fillRect(x0, y0, ww, hh);
    g.beginPath(); g.moveTo(x0, y0); g.arc(x0 + ww / 2, y0, ww / 2, Math.PI, 0); g.fill();
    for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(0,0,0,${0.1 * r()})`; g.fillRect(x0 + r() * ww, y0 + r() * hh, 12, 16); }
    g.fillStyle = '#22262e'; for (let i = 1; i < 4; i++) g.fillRect(x0 + i * ww / 4 - 2, y0 - ww / 2, 4, hh + ww / 2); for (let j = 1; j < 8; j++) g.fillRect(x0, y0 + j * hh / 8 - 2, ww, 4);
    g.fillRect(x0 - 6, y0 + hh, ww + 12, 10);
  }
  return c;
}
function gaugeTex() { const c = document.createElement('canvas'); c.width = c.height = 128; return c; }
function drawGauge(c, v, warm) {
  const g = c.getContext('2d'); g.clearRect(0, 0, 128, 128);
  g.fillStyle = '#d8d2c4'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = '#2a2a2e'; g.stroke();
  for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.75 + 1.5 * i / 10); g.strokeStyle = i > 7 ? '#b83a2a' : '#222'; g.lineWidth = 3; g.beginPath(); g.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44); g.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54); g.stroke(); }
  const a = Math.PI * (0.75 + 1.5 * clamp(v)); g.strokeStyle = warm ? '#c86a10' : '#a02020'; g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); g.stroke();
  g.fillStyle = '#222'; g.beginPath(); g.arc(64, 64, 6, 0, 7); g.fill();
}
const world = new THREE.Group(); scene.add(world);
scene.background = col('#0a0d14');

// ------------------------------------------------------------------ nave
const ZA = 1.82;                                          // profundidad del actor
const steel = stdM('#4a5260', { roughness: 0.45, metalness: 0.75 }), dark = stdM('#22262e', { roughness: 0.5, metalness: 0.6 });
const rust = stdM('#6a4434', { roughness: 0.8, metalness: 0.3 }), yellow = stdM('#b08a24', { roughness: 0.6, metalness: 0.3 }), red = stdM('#8a2a22', { roughness: 0.5, metalness: 0.4 });
const floorMat = new THREE.MeshStandardMaterial({ map: cvTex(plateTex(3), [8, 10]), color: col('#9aa2b0'), roughness: 0.62, metalness: 0.5 });
box(world, floorMat, -14, 14, -0.2, 0, -26, 12);
box(world, yellow, -14, 14, 0.001, 0.006, 3.0, 3.12); box(world, yellow, -14, 14, 0.001, 0.006, -3.6, -3.48);
const winTexC = cvTex(windowWallTex(5));
const winMat = new THREE.MeshStandardMaterial({ map: winTexC, emissiveMap: winTexC, emissive: col('#8ea4cc'), emissiveIntensity: 0.9, roughness: 0.9, metalness: 0 });
box(world, winMat, -14, 14, 0, 13, -26.2, -26);
{ const sideTex = cvTex(windowWallTex(6)); const sm = new THREE.MeshStandardMaterial({ map: sideTex, emissiveMap: sideTex, emissive: col('#8ea4cc'), emissiveIntensity: 0.7, roughness: 0.9, metalness: 0 });
  var SIDEWIN = sm;
  const L = new THREE.Mesh(new THREE.PlaneGeometry(38, 13), sm); L.rotation.y = Math.PI / 2; L.position.set(-14, 6.5, -7); world.add(L);
  const Rw = new THREE.Mesh(new THREE.PlaneGeometry(38, 13), sm); Rw.rotation.y = -Math.PI / 2; Rw.position.set(14, 6.5, -7); world.add(Rw); }
box(world, dark, -14, 14, 13, 13.4, -26, 12);
// pilares (vigas en I) y cerchas del techo
for (const x of [-11, -5.5, 5.5, 11]) for (const z of [4, -2, -8, -14, -20]) {
  box(world, steel, x - 0.2, x + 0.2, 0, 12.6, z - 0.03, z + 0.03); box(world, steel, x - 0.2, x + 0.2, 0, 12.6, z - 0.2, z - 0.17); box(world, steel, x - 0.2, x + 0.2, 0, 12.6, z + 0.17, z + 0.2);
  box(world, dark, x - 0.3, x + 0.3, 0, 0.12, z - 0.3, z + 0.3);
}
for (const z of [4, -2, -8, -14, -20]) {
  box(world, steel, -14, 14, 12.4, 12.6, z - 0.1, z + 0.1); box(world, steel, -14, 14, 10.4, 10.55, z - 0.08, z + 0.08);
  for (let x = -13; x < 13; x += 2) { const a = V3(x, 10.5, z), b = V3(x + 2, 12.5, z); tube(world, steel, a, b, 0.05, 6); tube(world, steel, V3(x + 2, 10.5, z), V3(x + 2, 12.5, z), 0.04, 6); }
}
// pasarela lateral con barandilla
box(world, dark, -11, -7, 4.2, 4.3, -24, 6); for (let z = -24; z <= 6; z += 1.5) cyl(world, steel, -7.05, 4.3, 5.2, z, 0.03);
box(world, steel, -7.1, -7.0, 5.15, 5.22, -24, 6); box(world, steel, -7.1, -7.0, 4.7, 4.74, -24, 6);
// lámparas industriales colgantes
const LAMPS = [];
for (const [x, z] of [[-3.5, 0], [3.5, 0], [-3.5, -7], [3.5, -7], [0, -13], [-3.5, -18], [3.5, -18]]) {
  cyl(world, dark, x, 7.2, 12.5, z, 0.012, 0.012, 5);
  const sh = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.4, 24, 1, true), stdM('#2a3a34', { side: THREE.DoubleSide, roughness: 0.5 })); sh.position.set(x, 7.0, z); world.add(sh);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), basic(col('#d8e4ff'))); b.position.set(x, 6.82, z); world.add(b); LAMPS.push(b);
}
// tuberías industriales de fondo (acero) con bridas, válvulas rojas y manómetros
const GAUGES = [];
function steelRun(pts, r, mat = steel) { for (let i = 0; i < pts.length - 1; i++) { tube(world, mat, pts[i], pts[i + 1], r, 14); flange(world, dark, pts[i + 1], pts[i + 1].clone().sub(pts[i]), r * 1.15); } }
steelRun([V3(-13.8, 2.2, -12), V3(-8, 2.2, -12), V3(-8, 8.5, -12), V3(4, 8.5, -12), V3(4, 8.5, -24)], 0.22, rust);
steelRun([V3(-13.8, 1.2, -4.5), V3(-4.2, 1.2, -4.5), V3(-4.2, 3.4, -4.5), V3(-4.2, 3.4, -22)], 0.16);
steelRun([V3(13.8, 3.0, -5), V3(7.5, 3.0, -5), V3(7.5, 0.0, -5)], 0.2, rust);
steelRun([V3(13.8, 6.0, -9), V3(6.5, 6.0, -9), V3(6.5, 6.0, -24)], 0.14);
for (const [x, y, z] of [[-8, 4.5, -11.75], [-4.2, 2.3, -4.25], [7.5, 1.6, -4.75]]) {
  const w = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 24), red); w.position.set(x, y, z + 0.12); world.add(w);
  for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.03, 0.03), red); s.position.copy(w.position); s.rotation.z = k * Math.PI / 3; world.add(s); }
}
// máquinas y tanques de fondo, cajas y bidones
const tank = (x, z, r, h, m) => { cyl(world, m, x, 0, h, z, r, r, 32); for (let y = 0.6; y < h; y += 1.6) { const b = new THREE.Mesh(new THREE.TorusGeometry(r + 0.02, 0.04, 6, 32), dark); b.rotation.x = Math.PI / 2; b.position.set(x, y, z); world.add(b); } const top = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), m); top.position.set(x, h, z); world.add(top); };
tank(-9.5, -16, 1.6, 5.5, steel); tank(-6.4, -19, 1.1, 4.2, rust); tank(9.6, -15.5, 1.4, 6, steel);
box(world, dark, 6.2, 9.4, 0, 2.4, -8.5, -6.4); box(world, steel, 6.3, 9.3, 2.4, 2.6, -8.4, -6.5);
for (const [x, z, h] of [[2.55, 3.9, 0.7], [3.3, 4.1, 0.55], [2.75, 4.7, 1.0], [-3.2, 4.4, 0.6]]) box(world, stdM('#6a5238', { roughness: 0.9, metalness: 0 }), x - 0.32, x + 0.32, 0, h, z - 0.3, z + 0.3);
for (const [x, z] of [[2.0, 4.6], [-2.6, 5.0], [-6.5, -1.5], [6.8, -2.0]]) { cyl(world, x > 0 ? red : stdM('#2a4a6a', { roughness: 0.5 }), x, 0, 0.88, z, 0.29, 0.29, 24); const b = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.02, 6, 24), dark); b.rotation.x = Math.PI / 2; b.position.set(x, 0.6, z); world.add(b); }
// primer plano: tubo vertical grueso con manómetro (izquierda) y cadena colgante (derecha)
cyl(world, rust, -2.75, 0, 13, 4.2, 0.24, 0.24, 24); flange(world, dark, V3(-2.75, 1.6, 4.2), V3(0, 1, 0), 0.27); flange(world, dark, V3(-2.75, 3.4, 4.2), V3(0, 1, 0), 0.27);
{ const gc = gaugeTex(); const gt = cvTex(gc); const gm = new THREE.Mesh(new THREE.CircleGeometry(0.18, 32), basic(col('#ffffff'), { map: gt })); gm.position.set(-2.55, 2.3, 4.42); gm.rotation.y = 0.5; world.add(gm);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 32), dark); rim.position.copy(gm.position); rim.rotation.y = 0.5; world.add(rim); GAUGES.push({ c: gc, t: gt }); }
for (let i = 0; i < 22; i++) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 12), dark); l.position.set(2.35, 13 - i * 0.11 - 4.0, 3.6); l.rotation.y = i % 2 ? Math.PI / 2 : 0; l.scale.y = 1.6; world.add(l); }

// ------------------------------------------------------------------ BÓVEDA AJENA (fondo)
const VAULT = { x: 0.6, z: -15, r: 3.4, h: 8.5 };
const vaultMat = stdM('#5a6476', { roughness: 0.35, metalness: 0.85 });
{ cyl(world, vaultMat, VAULT.x, 0, VAULT.h, VAULT.z, VAULT.r, VAULT.r, 48);
  for (let y = 0.8; y < VAULT.h; y += 1.4) { const b = new THREE.Mesh(new THREE.TorusGeometry(VAULT.r + 0.03, 0.07, 6, 48), dark); b.rotation.x = Math.PI / 2; b.position.set(VAULT.x, y, VAULT.z); world.add(b); }
  const top = new THREE.Mesh(new THREE.SphereGeometry(VAULT.r, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), vaultMat); top.scale.y = 0.45; top.position.set(VAULT.x, VAULT.h, VAULT.z); world.add(top);
  // ventanal frontal (se ve la montaña de esferas)
  box(world, dark, VAULT.x - 1.9, VAULT.x + 1.9, 0.6, 6.4, VAULT.z + VAULT.r - 0.3, VAULT.z + VAULT.r + 0.25);
}
const vaultIn = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.4), basic(col('#0b1220')));
vaultIn.position.set(VAULT.x, 3.5, VAULT.z + VAULT.r + 0.26); world.add(vaultIn);
const vaultGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.4), new THREE.MeshStandardMaterial({ color: col('#8aa4c8'), transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.3, depthWrite: false }));
vaultGlass.position.set(VAULT.x, 3.5, VAULT.z + VAULT.r + 0.32); vaultGlass.renderOrder = 8; world.add(vaultGlass);
// montaña fría de esferas dentro de la bóveda (crece)
function heapTex() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = mulberry32(19); g.fillStyle = '#2a3a58'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { const x = r() * 256, y = r() * 256, rr = 3 + r() * 5, gr = g.createRadialGradient(x - 1, y - 1, 0, x, y, rr); gr.addColorStop(0, `rgba(${200 + 40 * r()},${210 + 30 * r()},255,0.9)`); gr.addColorStop(1, 'rgba(60,80,130,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); } return cvTex(c, [3, 2]); }
const heapMat = new THREE.MeshStandardMaterial({ map: heapTex(), emissive: col('#4a6aa8'), emissiveIntensity: 0.35, roughness: 0.4, metalness: 0.3 });
const heap = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1, 40, 1, true), heapMat); heap.position.set(VAULT.x, 0.5, VAULT.z + VAULT.r - 0.9); world.add(heap);
// placa de la bóveda
{ const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#1a2230'; g.fillRect(0, 0, 256, 64); g.strokeStyle = '#8aa4c8'; g.lineWidth = 4; g.strokeRect(4, 4, 248, 56); g.fillStyle = '#c8d8f0'; g.font = '800 34px sans-serif'; g.textAlign = 'center'; g.fillText('N.º 00001', 128, 44);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), basic(col('#ffffff'), { map: cvTex(c) })); m.position.set(VAULT.x, 7.0, VAULT.z + VAULT.r + 0.02); world.add(m); }

// ------------------------------------------------------------------ BOMBA CON PALANCA (TU TIEMPO)
const PUMP = { x0: -0.58, x1: -0.06, z0: 1.05, z1: 1.55, h: 0.95 };
const PIV = V3(-0.5, 1.1, 1.64), LEVER_L = 0.74;
box(world, steel, PUMP.x0, PUMP.x1, 0, PUMP.h, PUMP.z0, PUMP.z1);
box(world, dark, PUMP.x0 - 0.05, PUMP.x1 + 0.05, 0, 0.08, PUMP.z0 - 0.05, PUMP.z1 + 0.05);
cyl(world, dark, -0.3, PUMP.h, PUMP.h + 0.08, 1.3, 0.16, 0.12);
for (const [x, y] of [[-0.53, 0.12], [-0.11, 0.12], [-0.53, 0.83], [-0.11, 0.83]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), dark); b.position.set(x, y, PUMP.z1 + 0.005); world.add(b); }
box(world, dark, PIV.x - 0.04, PIV.x + 0.04, PUMP.h - 0.05, PIV.y + 0.05, PUMP.z1, PIV.z - 0.02);
const leverG = new THREE.Group(); leverG.position.copy(PIV); world.add(leverG);
box(leverG, yellow, -LEVER_L, 0.06, -0.025, 0.025, -0.02, 0.02);
cyl(leverG, dark, 0, -0.04, 0.04, 0, 0.035).rotation.x = Math.PI / 2;
{ const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.16, 12), stdM('#1a1a1e', { roughness: 0.9, metalness: 0 })); grip.rotation.x = Math.PI / 2; grip.position.set(-LEVER_L, 0, 0.07); leverG.add(grip); }
// manómetro de la bomba
const pumpGaugeC = gaugeTex(); { const gt = cvTex(pumpGaugeC); const gm = new THREE.Mesh(new THREE.CircleGeometry(0.1, 28), basic(col('#ffffff'), { map: gt })); gm.position.set(-0.3, 0.55, PUMP.z1 + 0.012); world.add(gm); GAUGES.push({ c: pumpGaugeC, t: gt, pump: true }); }
// boquilla de las moneditas
cyl(world, dark, -0.62, 0.42, 0.5, 1.45, 0.035, 0.05).rotation.z = 0.9;

// ------------------------------------------------------------------ TUBERÍAS DE CRISTAL
const glassMat = () => new THREE.MeshPhysicalMaterial({ color: col('#b8d0f0'), transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.0, depthWrite: false, side: THREE.DoubleSide, emissive: col('#6a88c0'), emissiveIntensity: 0.25 });
const GLASS_OLD = glassMat(), GLASS_NEW = glassMat();
const TR = 0.085;
const J = V3(-0.3, 1.65, 1.3);
const P_OLD = [V3(-0.3, PUMP.h + 0.08, 1.3), J, V3(-0.3, 4.75, 1.3), V3(-0.3, 5.0, 1.05), V3(-0.3, 5.0, VAULT.z + VAULT.r + 0.3)];
const CORE = V3(0.98, 1.65, 1.3);
const P_NEW = [V3(-0.3, PUMP.h + 0.08, 1.3), J, CORE, V3(0.98, 0.75, 1.3), V3(0.62, 0.12, 1.3), V3(-0.06, 0.12, 1.3), V3(-0.3, 0.3, 1.3), V3(-0.3, PUMP.h + 0.08, 1.3)];
const NEW_VISIBLE = [[0, 1], [1, 2], [4, 5]];                  // tramos de cristal (el resto va por dentro del motor/bomba)
const metalJoint = stdM('#6a7280', { roughness: 0.3, metalness: 0.9 });
function glassRun(pts, segs, mat, r, list) {
  for (const [i, j] of segs) { const m = tube(world, mat, pts[i], pts[j], r, 20); m.renderOrder = 5; list.push(m); flange(world, metalJoint, pts[j], pts[j].clone().sub(pts[i]), r * 1.18); flange(world, metalJoint, pts[i], pts[j].clone().sub(pts[i]), r * 1.18); }
}
const OLD_T = [], NEW_T = [];
glassRun(P_OLD, [[1, 2], [3, 4]], GLASS_OLD, TR, OLD_T);
{ const c = new THREE.QuadraticBezierCurve3(P_OLD[2], V3(-0.3, 5.0, 1.3), P_OLD[3]); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 12, TR, 16, false), GLASS_OLD); m.renderOrder = 5; world.add(m); OLD_T.push(m); }
glassRun(P_NEW, [[0, 1], [1, 2], [4, 5]], GLASS_NEW, TR, NEW_T);
// soportes de la tubería larga (colgados de las cerchas)
for (let z = -1; z > VAULT.z + VAULT.r; z -= 3) { cyl(world, dark, -0.3, 5.1, 10.5, z, 0.015, 0.015, 5); const c = new THREE.Mesh(new THREE.TorusGeometry(TR + 0.03, 0.015, 6, 16), dark); c.position.set(-0.3, 5.0, z); world.add(c); }
// unión con válvula de desvío
box(world, metalJoint, -0.44, -0.16, 1.5, 1.8, 1.16, 1.44);
const valveG = new THREE.Group(); valveG.position.set(-0.3, 1.65, 1.5); world.add(valveG);
{ const w = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.024, 10, 36), red); valveG.add(w);
  for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.024, 0.024), red); s.rotation.z = k * Math.PI / 3; valveG.add(s); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12), dark); hub.rotation.x = Math.PI / 2; valveG.add(hub); }
cyl(world, dark, -0.3, 1.65, 1.65, 1.44, 0.03).rotation.x = Math.PI / 2;
{ const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 10), dark); st.rotation.x = Math.PI / 2; st.position.set(-0.3, 1.65, 1.45); world.add(st); }

// ------------------------------------------------------------------ MOTOR PROPIO (TU SISTEMA) con engranajes
const MOTOR = { x0: 0.5, x1: 1.5, z0: 0.95, z1: 1.5, h: 0.62 };
const motorMat = stdM('#3a3e48', { roughness: 0.4, metalness: 0.8 });
box(world, motorMat, MOTOR.x0, MOTOR.x1, 0, MOTOR.h, MOTOR.z0, MOTOR.z1);
box(world, dark, MOTOR.x0 - 0.05, MOTOR.x1 + 0.05, 0, 0.07, MOTOR.z0 - 0.05, MOTOR.z1 + 0.05);
box(world, motorMat, MOTOR.x0 + 0.02, MOTOR.x1 - 0.02, MOTOR.h, 1.48, 1.3, 1.36);
const coreMat = new THREE.MeshStandardMaterial({ color: col('#3a3020'), emissive: col('#ffb040'), emissiveIntensity: 0, roughness: 0.2, metalness: 0.3, transparent: true, opacity: 0.9 });
const core = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), coreMat); core.position.copy(CORE); world.add(core);
function gearGeo(r, teeth, depth) {
  const s = new THREE.Shape(), n = teeth * 4;
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = i % 4, rr = k === 1 || k === 2 ? r + 0.045 : r - 0.01; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  const h = new THREE.Path(); h.absarc(0, 0, r * 0.22, 0, Math.PI * 2, true); s.holes.push(h);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, hp = new THREE.Path(); hp.absarc(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.16, 0, Math.PI * 2, true); s.holes.push(hp); }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }); g.translate(0, 0, -depth / 2); return g;
}
const gearMat = new THREE.MeshStandardMaterial({ color: col('#5a5850'), emissive: col('#ff9a30'), emissiveIntensity: 0, roughness: 0.3, metalness: 0.9 });
const GEARS = [{ r: 0.3, t: 14, c: [0.78, 1.0] }, { r: 0.2, t: 10, c: [1.27, 1.13] }, { r: 0.13, t: 7, c: [1.36, 0.82] }].map((q) => {
  const m = new THREE.Mesh(gearGeo(q.r, q.t, 0.05), gearMat); m.position.set(q.c[0], q.c[1], 1.42); world.add(m); return { ...q, m };
});
for (const g of GEARS) { const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 12), dark); ax.rotation.x = Math.PI / 2; ax.position.set(g.c[0], g.c[1], 1.42); world.add(ax); }
const motorPlateC = document.createElement('canvas'); motorPlateC.width = 256; motorPlateC.height = 64;
const ringMat = new THREE.MeshStandardMaterial({ color: col('#2a2a30'), emissive: col('#ffb040'), emissiveIntensity: 0, roughness: 0.4, metalness: 0.6 });
for (const [x, y] of [[0.62, 0.3], [0.8, 0.3], [0.98, 0.3]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), ringMat); m.position.set(x, y, MOTOR.z1 + 0.006); world.add(m); }

// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#9aaccc'), col('#1a1c22'), 1.1); scene.add(hemi);
const backL = new THREE.DirectionalLight(col('#b0c8ff'), 1.6); backL.position.set(-3, 9, -14); scene.add(backL);   // contraluz azul hielo (bordes)
const keyL = new THREE.DirectionalLight(col('#c8d4ec'), 0.7); keyL.position.set(4, 6, 10); scene.add(keyL);
const warmHemi = new THREE.HemisphereLight(col('#ffc890'), col('#4a3020'), 0); scene.add(warmHemi);
const PLT = (c, d, dec, x, y, z) => { const l = new THREE.PointLight(col(c), 0, d, dec); l.position.set(x, y, z); scene.add(l); return l; };
const LG = {
  lampA: PLT('#c8d8ff', 10, 1.3, -3.5, 6.6, 0), lampB: PLT('#c8d8ff', 10, 1.3, 3.5, 6.6, 0), lampC: PLT('#c8d8ff', 12, 1.3, 0, 6.6, -13),
  motor: PLT('#ffb050', 6, 1.4, 0.98, 1.4, 2.0), pipe: PLT('#ffb050', 5, 1.4, -0.3, 2.2, 1.8), floor: PLT('#ffa040', 8, 1.3, 0.3, 0.6, 2.4),
  hall: PLT('#ffb060', 30, 1.0, 0, 8, -6), vault: PLT('#7a9ae0', 10, 1.2, 0.6, 4, -10.5),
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
const ORB_N = 260, DUST_N = 900, STEAM_N = 500;
const orbPts = points(ORB_N, 0.11, DOT, 7), orbGlow = points(ORB_N, 0.16, SOFT, 6);
const dustPts = points(DUST_N, 0.03, DOT, 6), steamPts = points(STEAM_N, 0.6, SOFT, 6, THREE.NormalBlending);
steamPts.material.opacity = 0.35;
const DUS = seeds(DUST_N, 71), STS = seeds(STEAM_N, 75);
// moneditas (3D, caen junto a sus pies)
const coinMat = stdM('#d8a840', { roughness: 0.25, metalness: 1.0, emissive: col('#ffb040'), emissiveIntensity: 0.3 });
const COINS = [];
for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 16), coinMat); m.visible = false; world.add(m); COINS.push(m); }

// ------------------------------------------------------------------ plano del personaje
function actorPlane(order, CW = 2048, SZ = 3.6) {
  const c = document.createElement('canvas'); c.width = c.height = CW;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = order; scene.add(m);
  return { c, g: c.getContext('2d'), tex, m, center: V3(0, 0, 0), CW, SZ, PXM: CW / SZ };
}
const PL = [actorPlane(9)];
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

// ------------------------------------------------------------------ guion
let EV = null, SH = null, KICKS = [];
const T = { DROP: 8.0, END: 22 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.14) : 0);
const mix = mixP;
const PS = {
  stand: { lean: 2, head: -4, ua_l: 10, fa_l: 14, ua_r: -6, fa_r: 18, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  walk: { lean: 5, head: -2, ua_l: 14, fa_l: 22, ua_r: -12, fa_r: 22, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  pumpUp: { lean: 8, head: 4, ua_l: 60, fa_l: 40, ua_r: 64, fa_r: 36, th_l: -16, sh_l: 20, th_r: 16, sh_r: -12 },
  pumpDown: { lean: 30, head: 18, ua_l: 50, fa_l: 30, ua_r: 54, fa_r: 26, th_l: -26, sh_l: 40, th_r: 26, sh_r: -30 },
  tired: { lean: 18, head: 26, ua_l: 6, fa_l: 8, ua_r: -2, fa_r: 10, th_l: -8, sh_l: 8, th_r: 8, sh_r: -4 },
  lookUp: { lean: -6, head: -36, ua_l: 6, fa_l: 10, ua_r: -2, fa_r: 12, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  valve: { lean: 12, head: -8, ua_l: 70, fa_l: 30, ua_r: 74, fa_r: 26, th_l: -18, sh_l: 12, th_r: 20, sh_r: -8 },
  calm: { lean: -1, head: -8, ua_l: 6, fa_l: 10, ua_r: -4, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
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
const STRIDE = 0.32, walkPh = (d) => d / STRIDE * Math.PI;
const X_LEVER = -1.84, X_VALVE = -0.93, X_BACK = -2.05, ZA2 = 1.92;

// ---- palanca
const TH_UP = 24, TH_DN = -18;
function strokeAmt(t, p0, slow = 1) {                            // 0 arriba .. 1 abajo
  const dn = easeIn(prog(t, p0, p0 + 0.32 * slow)), up = easeOut(prog(t, p0 + 0.42 * slow, p0 + 0.86 * slow));
  return t < p0 || t > p0 + 0.86 * slow ? 0 : dn * (1 - up);
}
function leverAmt(t) {
  let a = 0;
  EV.pumps.forEach((p, i) => { a = Math.max(a, strokeAmt(t, p, 1 + 0.06 * i)); });
  EV.pumps2.forEach((p) => { a = Math.max(a, strokeAmt(t, p, 0.9)); });
  return a;
}
const leverTheta = (t) => lerp(TH_UP, TH_DN, leverAmt(t));
const handle = (t) => { const a = THREE.MathUtils.degToRad(leverTheta(t)); return PIV.clone().add(V3(-LEVER_L * Math.cos(a), LEVER_L * Math.sin(a), 0.07)); };
// ---- válvula
const valveRot = (t) => -Math.PI / 2 * easeInOut(prog(t, EV.turn[0], EV.turn[1])) - 0.08 * Math.exp(-Math.max(0, t - EV.turn[1]) / 0.1) * (t > EV.turn[1] ? 1 : 0);
const rimPt = (t, a0) => { const a = THREE.MathUtils.degToRad(a0) + valveRot(t); return V3(-0.3 + Math.cos(a) * 0.2, 1.65 + Math.sin(a) * 0.2, 1.53); };

// ---- posición del personaje
function heroX(t) {
  if (t < EV.walk[0]) return X_LEVER;
  if (t < EV.walk[1]) return lerp(X_LEVER, X_VALVE, easeInOut(prog(t, EV.walk[0], EV.walk[1])));
  if (t < EV.back[0]) return X_VALVE;
  if (t < EV.back[1]) return lerp(X_VALVE, X_LEVER, easeInOut(prog(t, EV.back[0], EV.back[1])));
  if (t < EV.step[0]) return X_LEVER;
  if (t < EV.step[1]) return lerp(X_LEVER, X_BACK, easeInOut(prog(t, EV.step[0], EV.step[1])));
  if (t < EV.free + 0.1) return X_BACK;
  return X_BACK + 0.45 * Math.max(0, t - EV.free - 0.1 - 0.25 * (1 - Math.exp(-(t - EV.free - 0.1) / 0.25)));
}
function heroAt(t) {
  const x = heroX(t), r = { anchor: V3(x, 0, ZA2), fs: 1, ik: [] };
  let p;
  if (t < EV.stop) {                                              // bombea, cada vez más agotado
    const a = leverAmt(t), tired = prog(t, 0, EV.stop);
    p = mix(PS.pumpUp, PS.pumpDown, a); p.lean += 6 * tired; p.head += 8 * tired;
    const h = handle(t);
    r.ik.push({ side: 'r', target: h, amt: 1 }, { side: 'l', target: h.clone().add(V3(0.03, -0.01, 0)), amt: 1 });
  } else if (t < EV.walk[0]) {                                    // se detiene, sigue la tubería con la mirada y ve su motor
    const u = easeInOut(prog(t, EV.stop, EV.look)), v = easeInOut(prog(t, EV.look, EV.see)), w = easeInOut(prog(t, EV.see, EV.see + 0.3));
    p = mix(mix(mix(PS.pumpUp, PS.tired, u), PS.lookUp, v), { ...PS.calm, head: 16, lean: 4 }, w);
    const rel = 1 - smooth(prog(t, EV.stop, EV.stop + 0.2)), h = handle(t);
    if (rel > 0) r.ik.push({ side: 'r', target: h, amt: rel }, { side: 'l', target: h.clone().add(V3(0.03, -0.01, 0)), amt: rel });
  } else if (t < EV.walk[1]) {                                    // camina de perfil hacia la válvula
    const d = Math.abs(x - X_LEVER);
    p = walk({ ...PS.walk, lean: 8, head: -2 }, walkPh(d), 22 * Math.sin(Math.PI * prog(t, EV.walk[0], EV.walk[1])) ** 0.5, 1.25, 0.8);
  } else if (t < T.DROP + 0.2) {                                  // agarra la válvula y la gira con fuerza
    const g = smooth(prog(t, EV.walk[1], EV.grab + 0.08)), turn = easeInOut(prog(t, EV.turn[0], EV.turn[1]));
    p = mix(PS.stand, PS.valve, g); p.lean += 10 * Math.sin(Math.PI * turn) - 4 * turn; p.head += 6 * Math.sin(Math.PI * turn);
    const rel = 1 - smooth(prog(t, T.DROP + 0.05, T.DROP + 0.2));
    r.ik.push({ side: 'r', target: rimPt(t, 150), amt: g * rel }, { side: 'l', target: rimPt(t, 205), amt: g * rel });
  } else if (t < EV.back[0]) {                                    // mira cómo su motor arranca
    p = mix(PS.valve, { ...PS.calm, head: 10, lean: 2 }, easeInOut(prog(t, T.DROP + 0.05, T.DROP + 0.5)));
  } else if (t < EV.back[1] + 0.12) {                             // vuelve a la palanca (de perfil, hacia la izquierda)
    r.fs = t < EV.back[1] ? -1 : 1;
    const d = Math.abs(x - X_VALVE);
    p = t < EV.back[1] ? walk(PS.walk, walkPh(d), 22 * Math.sin(Math.PI * prog(t, EV.back[0], EV.back[1])) ** 0.5, 1.25, 0.8) : { ...PS.stand };
  } else if (t < EV.step[0]) {                                    // bombea firme, erguido
    const a = leverAmt(t), g = smooth(prog(t, EV.back[1] + 0.1, EV.pumps2[0])), rel = 1 - smooth(prog(t, EV.release, EV.release + 0.12));
    p = mix(PS.stand, mix({ ...PS.pumpUp, lean: 10, head: -2 }, { ...PS.pumpDown, lean: 28, head: 8 }, a), g * rel + (1 - rel) * 0);
    if (t > EV.release) p = mix(p, PS.calm, smooth(prog(t, EV.release, EV.step[0])));
    const h = handle(t);
    r.ik.push({ side: 'r', target: h, amt: g * rel }, { side: 'l', target: h.clone().add(V3(0.03, -0.01, 0)), amt: g * rel });
  } else if (t < EV.step[1]) {                                    // suelta y da un paso atrás, libre
    const d = Math.abs(x - X_LEVER);
    p = walk({ ...PS.calm, lean: -3 }, -walkPh(d), 14 * Math.sin(Math.PI * prog(t, EV.step[0], EV.step[1])), 1.1, 0.4);
  } else if (t < EV.free + 0.1) {
    p = { ...PS.calm, head: -10 + 4 * Math.sin(t * 0.7) };
  } else {                                                        // camina libre de perfil, observando su creación
    const d = x - X_BACK;
    p = walk({ ...PS.walk, lean: 1, head: -6 }, walkPh(d), 18 * smooth(prog(t, EV.free + 0.1, EV.free + 0.5)), 1.2, 0.7);
  }
  r.pose = breathe(p, t, t < EV.stop ? 1.6 : 0.8, 0.3);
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
function contactShadow(J) {
  const k = J.k0, y = Math.max(J.ft_l[1], J.ft_r[1]) + 4 * k, x = (J.ft_l[0] + J.ft_r[0]) / 2, rx = 46 * k + Math.abs(J.ft_l[0] - J.ft_r[0]) / 2;
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.16);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
}
function drawActor(pl, act, fr, seed, style) {
  const c0 = act.anchor.clone().add(V3(0, 0.9, 0)), dir = camera.position.clone().sub(c0).normalize();
  placePlane(pl, c0.add(dir.multiplyScalar(act.pull ?? 0.45)));
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  const dA = camera.position.distanceTo(act.anchor), dP = camera.position.distanceTo(pl.center);
  const kk = pl.PXM * MPU * (dP / Math.max(0.01, dA));
  const ik = (act.ik || []).filter((q) => q.amt > 0.001).map((q) => ({ side: q.side, amt: q.amt, target: toPl(pl, q.target) }));
  ctx.save();
  const J = drawStick(toPl(pl, act.anchor.clone().add(V3(0, 0.012, 0))), kk, act.pose, { seed: seed + fr * 7, facing: act.fs, ik, cracks: act.g || 0, dark: act.dark || 0, pre: contactShadow, ...style });
  ctx.restore();
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  return J;
}
const face = (o) => (J, k, f) => {
  const hr = SEG.head * k, hx = J.head[0], hy = J.head[1];
  ctx.save(); ctx.lineCap = 'round';
  ctx.fillStyle = o.ink || '#120904'; ctx.beginPath(); ctx.ellipse(hx + f * hr * 0.42, hy - hr * 0.12, hr * 0.085, hr * (o.closed ? 0.03 : 0.12), 0, 0, Math.PI * 2); ctx.fill();
  const sm = o.smile ?? 0; ctx.strokeStyle = o.ink || '#120904'; ctx.lineWidth = hr * 0.09;
  const mx = hx + f * hr * 0.5, my = hy + hr * 0.36, w = hr * 0.22, bend = hr * 0.16 * sm;
  ctx.beginPath(); ctx.moveTo(mx - f * w, my - bend * 0.2); ctx.quadraticCurveTo(mx, my + bend, mx + f * w, my - bend * 0.9); ctx.stroke();
  if (o.sweat > 0.01) { ctx.globalAlpha = o.sweat; ctx.fillStyle = 'rgba(190,215,255,0.9)'; const ph = (o.t * 1.7) % 1; ctx.beginPath(); ctx.ellipse(hx - f * hr * 0.6, hy - hr * 0.2 + ph * hr * 1.2, hr * 0.07, hr * 0.12, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
};

// ------------------------------------------------------------------ esferas de energía (por dentro del tubo)
function makePath(pts, bendAt) {
  const cp = new THREE.CurvePath();
  for (let i = 0; i < pts.length - 1; i++) {
    if (bendAt === i) cp.add(new THREE.QuadraticBezierCurve3(pts[i], V3(pts[i].x, pts[i + 1].y, pts[i].z), pts[i + 1]));
    else cp.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  }
  cp.L = cp.getLength(); cp.cum = cp.getCurveLengths(); return cp;
}
const PATH_OLD = makePath(P_OLD, 2), PATH_NEW = makePath(P_NEW, -1);
const segOf = (cp, s) => { let i = 0; while (i < cp.cum.length - 1 && cp.cum[i] < s) i++; return i; };
const VIS_NEW = new Set(NEW_VISIBLE.map(([i]) => i));
const ORB_V = 8.5, PER_PUMP = 7, FALL = 0.55, DROPPT = V3(-0.3, 5.0, VAULT.z + VAULT.r + 0.3);
let ARRIVED = 0;
const GOLD = [1.0, 0.74, 0.34], ICE = [0.62, 0.78, 1.0];
function orbsAt(t, kp) {
  const pa = orbPts.geometry.attributes.position, ca = orbPts.geometry.attributes.color, pg = orbGlow.geometry.attributes.position, cg = orbGlow.geometry.attributes.color;
  let n = 0, arrived = 0; const lead = [];
  const put = (p, c, g = 1) => { if (n >= ORB_N) return; pa.setXYZ(n, p.x, p.y, p.z); pg.setXYZ(n, p.x, p.y, p.z); ca.setXYZ(n, c[0], c[1], c[2]); cg.setXYZ(n, c[0] * 0.5 * g, c[1] * 0.5 * g, c[2] * 0.5 * g); n++; };
  // bombeos antes del drop: viajan por la tubería vieja hasta la bóveda
  for (const p0 of EV.pumps) for (let i = 0; i < PER_PUMP; i++) {
    const s = (t - p0 - 0.3) * ORB_V - i * 0.2;
    if (s < 0) continue;
    if (s > PATH_OLD.L) {                                          // cae del caño sobre la montaña ajena
      const tf = (s - PATH_OLD.L) / ORB_V;
      if (tf > FALL) { arrived++; continue; }
      const top = 0.7 + 0.07 * ARRIVED, y = DROPPT.y - 0.5 * 9.8 * tf * tf * ((DROPPT.y - top) / (0.5 * 9.8 * FALL * FALL));
      put(V3(DROPPT.x + (i - 3) * 0.04 * tf, y, DROPPT.z + 0.4 * tf / FALL), ICE.map((v) => v * 0.7)); continue;
    }
    const u = s / PATH_OLD.L, cool = smooth((u - 0.55) / 0.45), c = GOLD.map((v, k) => lerp(v, ICE[k], cool * 0.85));
    put(PATH_OLD.getPointAt(u), c.map((v) => v * (0.9 - 0.25 * cool))); if (i === 0) lead.push(PATH_OLD.getPointAt(u));
  }
  // después del drop: circuito cerrado propio que se llena y se multiplica
  if (t >= T.DROP) {
    const age = t - T.DROP, L = PATH_NEW.L, v = 2.4 + 0.5 * smooth(prog(t, 9, 12)), m = Math.round(lerp(10, 44, smooth(prog(t, T.DROP + 0.3, 14))));
    const front = 4.5 * age;                                       // el frente del chorro avanza desde la bomba
    for (let i = 0; i < m; i++) {
      const s0 = (i / m) * L * 3, s = (age * v + s0) % L;
      const travelled = age * v + s0 - (i / m) * L * 3;
      if (front < L && s > front) continue;
      void travelled;
      const seg = segOf(PATH_NEW, s); if (!VIS_NEW.has(seg)) continue;
      const pulse = 1 + 0.8 * kp;
      put(PATH_NEW.getPointAt(s / L), GOLD.map((q) => q * pulse));
    }
  }
  for (let i = n; i < ORB_N; i++) { pa.setXYZ(i, 0, -999, 0); pg.setXYZ(i, 0, -999, 0); }
  pa.needsUpdate = ca.needsUpdate = pg.needsUpdate = cg.needsUpdate = true;
  ARRIVED = arrived;
  return lead;
}

// ------------------------------------------------------------------ cámaras (de lado, nunca desde atrás)
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
function camKey(t) {
  const est = (u) => ({ pos: V3(lerp(-0.7, -0.62, u), lerp(1.7, 1.8, u), lerp(8.4, 7.8, u)), tgt: V3(lerp(-0.55, -0.5, u), lerp(2.75, 2.6, u), -2) });
  if (t < EV.stop) { const c = est(smooth(prog(t, 0, EV.stop))); return { ...c, fov: 54 }; }
  const A = est(1), up = { pos: A.pos, tgt: V3(-0.3, 5.0, -8) };
  if (t < EV.look + 0.35) { const u = easeInOut(prog(t, EV.stop + 0.1, EV.look + 0.35)); return { pos: A.pos, tgt: A.tgt.clone().lerp(up.tgt, u), fov: 54 }; }
  const see = { pos: V3(-0.3, 1.8, 8.3), tgt: V3(-0.3, 1.55, 1.0) };
  if (t < EV.walk[0]) { const u = easeInOut(prog(t, EV.look + 0.35, EV.see + 0.15)); return { pos: up.pos.clone().lerp(see.pos, u), tgt: up.tgt.clone().lerp(see.tgt, u), fov: 54 }; }
  const trk = (tt) => { const x = lerp(-0.3, heroX(tt) + 0.55, smooth(prog(tt, EV.walk[0], EV.walk[0] + 0.5))), push = smooth(prog(tt, EV.walk[0], EV.clack)); return { pos: V3(x, lerp(1.8, 1.65, push), lerp(8.3, 5.9, push)), tgt: V3(x, lerp(1.55, 1.38, push), 1.2) }; };
  if (t < T.DROP) { const c = trk(t); return { ...c, fov: 54 }; }
  const C = trk(T.DROP - 1e-4);
  const wide = { pos: V3(-0.45, 2.0, 9.7), tgt: V3(-0.45, 1.85, 0.8) };
  if (t < EV.free) { const u = easeOut(prog(t, T.DROP, T.DROP + 0.8)), dr = smooth(prog(t, 9, EV.free)); const w2 = { pos: wide.pos.clone().add(V3(0.15 * dr, 0.1 * dr, -0.4 * dr)), tgt: wide.tgt.clone().add(V3(0.15 * dr, 0.05 * dr, 0)) }; return { pos: C.pos.clone().lerp(w2.pos, u), tgt: C.tgt.clone().lerp(w2.tgt, u), fov: 54 }; }
  const D = { pos: wide.pos.clone().add(V3(0.15, 0.1, -0.4)), tgt: wide.tgt.clone().add(V3(0.15, 0.05, 0)) }, u = easeInOut(prog(t, EV.free, T.END)), hx = heroX(t);
  return { pos: V3(lerp(D.pos.x, 0.1 + 0.3 * hx, u), lerp(D.pos.y, 3.4, u), lerp(D.pos.z, 11.2, u)), tgt: V3(lerp(D.tgt.x, 0.05 + 0.25 * hx, u), lerp(D.tgt.y, 3.0, u), lerp(D.tgt.z, -1.5, u)), fov: 54 };
}
function applyCam(c, t) {
  camera.position.copy(c.pos); camera.position.x += n1(t) * 0.04; camera.position.y += n2(t) * 0.03;
  const sh = 0.06 * (t >= EV.clack ? Math.exp(-(t - EV.clack) / 0.1) : 0) + 0.09 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.18) : 0);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  const punch = 0.008 * beatPulse(t) + (t >= T.DROP ? 0.035 * Math.exp(-(t - T.DROP) / 0.25) : 0);
  camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld();
}

// ------------------------------------------------------------------ mundo animado
const WARM = (t) => (t < T.DROP ? 0 : 0.55 * smooth(prog(t, T.DROP, 12)) + 0.45 * smooth(prog(t, 14, 19)));
let gearAng = 0, lastT = 0;
function updateWorld(t, kp) {
  const post = t >= T.DROP, w = WARM(t);
  leverG.rotation.z = -THREE.MathUtils.degToRad(leverTheta(t));
  valveG.rotation.z = valveRot(t);
  // engranajes: quietos y grises antes; giran dorados al ritmo después
  const om = post ? 1.6 * smooth(prog(t, 8.4, 10)) + 0.6 * kp : 0;
  gearAng = 0; { const tt = Math.max(0, t - 8.4); gearAng = 1.6 * (tt - 0.8 * (1 - Math.exp(-tt / 0.8))) + 0.12 * KICKS.filter((k) => k < t && k > 8.4).length; }
  if (!post) gearAng = 0;
  void om;
  GEARS[0].m.rotation.z = gearAng; GEARS[1].m.rotation.z = -gearAng * GEARS[0].r / GEARS[1].r + 0.2; GEARS[2].m.rotation.z = gearAng * GEARS[0].r / GEARS[2].r;
  gearMat.color.set(post ? col('#5a5850').lerp(col('#d8a040'), smooth(prog(t, 8.3, 9.5))) : col('#4a4a4e'));
  gearMat.emissiveIntensity = post ? (0.06 + 0.16 * kp) * smooth(prog(t, 8.3, 9.5)) : 0;
  coreMat.emissiveIntensity = post ? 1.0 + 0.9 * kp : 0.04 + (t > EV.ignite ? 0.06 : 0);
  ringMat.emissiveIntensity = post ? 1.0 + kp : 0;
  // tuberías: la nueva se enciende, la vieja se apaga y queda gris
  GLASS_NEW.emissive.set(post ? '#ffb040' : '#6a88c0'); GLASS_NEW.emissiveIntensity = post ? 0.35 + 0.35 * kp : 0.15; GLASS_NEW.color.set(post ? '#ffd8a0' : '#b8d0f0');
  const oldDim = post ? smooth(prog(t, T.DROP + 0.5, 11)) : 0;
  GLASS_OLD.color.set(col('#b8d0f0').lerp(col('#4a4e56'), oldDim)); GLASS_OLD.emissiveIntensity = 0.25 * (1 - oldDim); GLASS_OLD.opacity = lerp(0.28, 0.36, oldDim);
  // bóveda: crece la montaña fría
  const hh = 0.7 + 0.07 * ARRIVED, hs = 0.7 + 0.02 * ARRIVED; heap.scale.set(hs, hh, hs * 0.75); heap.position.set(DROPPT.x, hh / 2, VAULT.z + VAULT.r + 0.6);
  heapMat.emissiveIntensity = 0.35 * (1 - 0.7 * oldDim);
  // ventanales: frío -> amanecer ámbar
  const wc = col('#8ea4cc').lerp(col('#ffb070'), w); winMat.emissive.copy(wc); SIDEWIN.emissive.copy(wc); winMat.emissiveIntensity = 0.9 + 0.4 * w;
  for (const b of LAMPS) b.material.color.copy(col('#d8e4ff').lerp(col('#ffd090'), w));
  // manómetros
  for (const g of GAUGES) { drawGauge(g.c, g.pump ? 0.15 + 0.6 * leverAmt(t) + (post ? 0.45 + 0.05 * kp : 0) : 0.3 + 0.05 * Math.sin(t * 3) + (post ? 0.35 : 0), post); g.t.needsUpdate = true; }
  // moneditas
  EV.pumps.forEach((p0, i) => {
    const c = COINS[i], t0 = p0 + 0.95;
    if (t < t0) { c.visible = false; return; }
    c.visible = true; const u = prog(t, t0, t0 + 0.45), xL = -1.05 - 0.05 * i, zL = 1.62 + 0.04 * (i % 2);
    const x = lerp(-0.68, xL, u), y = u < 1 ? lerp(0.4, 0.004, u) + 0.25 * Math.sin(Math.PI * Math.min(1, u * 1.3)) * (1 - u) : 0.004 + 0.03 * Math.abs(Math.sin(Math.min(1, (t - t0 - 0.45) / 0.25) * Math.PI)) * Math.exp(-(t - t0 - 0.45) / 0.1);
    c.position.set(x, Math.max(0.004, y), lerp(1.45, zL, u)); c.rotation.set(u < 1 ? t * 20 : 0, 0, u < 1 ? t * 13 : 0);
  });
  // luces
  LG.lampA.intensity = LG.lampB.intensity = 9 * (1 - 0.3 * w); LG.lampC.intensity = 10;
  LG.motor.intensity = post ? (4 + 4 * kp) * smooth(prog(t, T.DROP, 8.8)) : 0; LG.pipe.intensity = post ? 5 + 3 * kp : 0; LG.floor.intensity = post ? 2 * smooth(prog(t, 8.5, 10)) : 0;
  LG.hall.intensity = 26 * w; LG.vault.intensity = 6 * (1 - oldDim);
  hemi.intensity = lerp(1.1, 0.7, w); backL.intensity = lerp(1.6, 1.0, w); backL.color.set(col('#b0c8ff').lerp(col('#ffc890'), w * 0.6)); keyL.intensity = 0.7; warmHemi.intensity = 0.9 * w;
  scene.fog = new THREE.FogExp2(col('#1a2030').lerp(col('#3a2a1c'), w), 0.03);
  renderer.toneMappingExposure = 1.05 + 0.1 * w;
  lastT = t;
}
function steamAt(t) {
  const a = steamPts.geometry.attributes.position, c = steamPts.geometry.attributes.color, w = WARM(t);
  const src = [V3(-0.45, 1.05, 1.35), V3(6.5, 2.7, -7.5), V3(-6.4, 4.3, -19), V3(9.6, 6.2, -15.5), V3(-9.5, 5.7, -16)];
  for (let i = 0; i < STEAM_N; i++) {
    const s = STS[i], k = i % src.length, o = src[k];
    let life, ph, amp = 1;
    if (k === 0) {                                                 // soplido de la bomba en cada bombeo
      const ps = [...EV.pumps, ...EV.pumps2]; const p0 = ps[Math.floor(s.a * ps.length)] + 0.3; ph = (t - p0) / 1.4; amp = ph >= 0 && ph < 1 ? 1 : 0;
    } else { life = 3 + 2 * s.a; ph = ((t / life) + s.b) % 1; }
    if (amp <= 0) { a.setXYZ(i, 0, -999, 0); continue; }
    a.setXYZ(i, o.x + (s.c - 0.5) * 0.3 + (s.d - 0.5) * ph * (k ? 1.4 : 0.6), o.y + ph * (k ? 2.6 : 0.9), o.z + (s.e - 0.5) * 0.3);
    const v = 0.22 * Math.sin(Math.PI * ph) * (k ? 0.8 : 1.2);
    c.setXYZ(i, v * lerp(0.75, 1.0, w), v * lerp(0.82, 0.85, w), v * lerp(1.0, 0.7, w));
  }
  a.needsUpdate = c.needsUpdate = true;
}
function dustAt(t, kp) {
  const a = dustPts.geometry.attributes.position, c = dustPts.geometry.attributes.color, w = WARM(t);
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i], x = -7 + s.a * 14, z = -12 + s.b * 17, y = 0.1 + ((s.c * 7 + t * (0.05 + 0.08 * s.d)) % 7);
    a.setXYZ(i, x + Math.sin(t * 0.4 + s.e * 9) * 0.15, y, z);
    const v = (0.12 + 0.18 * s.e) * (1 + 0.6 * kp * w);
    c.setXYZ(i, v * lerp(0.62, 1.0, w), v * lerp(0.74, 0.74, w), v * lerp(1.0, 0.36, w));
  }
  a.needsUpdate = c.needsUpdate = true;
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
function grade(rgb) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(${rgb.map(Math.round).join(',')})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
function winRays(t, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const r = mulberry32(77);
  for (let i = 0; i < 5; i++) {
    const s = S(V3(-11 + i * 5.5, 9, -26)); if (s[2] > 1) continue;
    const e = S(V3(-9 + i * 5.5 + 2, 0, -2)), wd = 60 + 50 * r(), op = (0.05 + 0.04 * r()) * (0.8 + 0.2 * Math.sin(t * 0.6 + i));
    const g = ctx.createLinearGradient(s[0], s[1], e[0], e[1]); g.addColorStop(0, `rgba(255,196,120,${op * a})`); g.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(s[0] - 30, s[1]); ctx.lineTo(s[0] + 30, s[1]); ctx.lineTo(e[0] + wd * 3, e[1]); ctx.lineTo(e[0] - wd * 3, e[1]); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LABEL_BOXES = [];
function label(txt, x, y, a, rgb, size = 40, align = 'center') {
  if (a <= 0.01 || x < 40 || x > W - 40 || y < 40 || y > H - 40) return;
  ctx.save(); ctx.font = `800 ${size}px ${FONT}`; ctx.letterSpacing = '3px';
  const tw = ctx.measureText(txt).width, pw = tw + 44, ph = size + 26;
  const px = align === 'left' ? x + pw / 2 : align === 'right' ? x - pw / 2 : x;
  const cx = clamp(px, SAFE.left + pw / 2, W - SAFE.right - pw / 2), cy = clamp(y, SAFE.top + ph / 2, H - SAFE.bottom - ph / 2);
  LABEL_BOXES.push({ txt, x0: cx - pw / 2, x1: cx + pw / 2, y0: cy - ph / 2, y1: cy + ph / 2 });
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(6,6,10,0.8)'; rrect(ctx, cx - pw / 2, cy - ph / 2, pw, ph, ph / 2); ctx.fill();
  ctx.strokeStyle = `rgba(${rgb},0.9)`; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = `rgba(${rgb},0.8)`; ctx.shadowBlur = 14;
  ctx.fillStyle = `rgb(${rgb})`; ctx.fillText(txt, cx, cy + 2);
  ctx.restore();
}

// ------------------------------------------------------------------ render
const coldRim = { col: 'rgba(165,212,255,0.95)', dx: -1.5, dy: -1.6, wid: 1.8, blur: 4, a: 1 };
const goldRim = (dx) => ({ col: 'rgba(255,208,130,0.95)', dx, dy: -1.4, wid: 2.0, blur: 7, a: 1 });
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t), post = t >= T.DROP, w = WARM(t);
  LABEL_BOXES.length = 0;
  applyCam(camKey(t), t);
  const lead = orbsAt(t, kp);
  updateWorld(t, kp); steamAt(t); dustAt(t, kp);
  const A = heroAt(tq);
  const ign = smooth(prog(t, EV.ignite, EV.ignite + 0.5));
  const g = t < EV.ignite ? 0 : 1.6 * ign - 0.3 * smooth(prog(t, EV.ignite + 0.6, EV.ignite + 1.2)) + (post ? 0.35 * kp : 0);
  drawActor(PL[0], { ...A, g, dark: 0.75 * (1 - ign) }, fr, 1,
    { rim: post || ign > 0.5 ? goldRim(1.6) : coldRim, glow: post ? 'rgba(255,190,100,0.45)' : ign > 0.3 ? 'rgba(255,190,100,0.4)' : 'rgba(140,180,255,0.35)',
      post: face({ smile: post ? 0.7 : t > EV.see ? 0.15 : -0.5, sweat: t < EV.stop + 0.6 ? 1 : 0, t }) });
  renderer.render(scene, camera);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  for (const b of LAMPS) { const s = S(b.position); if (s[2] < 1) { halo(s[0], s[1], 140, w > 0.5 ? '255,200,130' : '190,210,255', 0.3); halo(s[0], s[1], 30, '240,246,255', 0.7); } }
  for (const p of lead) { const s = S(p); if (s[2] < 1) halo(s[0], s[1], 46, '255,200,120', 0.45); }
  if (post) {
    const c = S(CORE), m = S(V3(0.98, 1.0, 1.45)), fl = S(V3(0.3, 0.02, 1.6));
    halo(c[0], c[1], 110 + 60 * kp, '255,190,100', 0.45 + 0.3 * kp); halo(m[0], m[1], 300, '255,170,80', 0.12 + 0.1 * kp);
  }
  const vg = S(V3(VAULT.x, 3, VAULT.z + VAULT.r)); if (vg[2] < 1) halo(vg[0], vg[1], 260, '120,150,230', 0.14 * (1 - 0.7 * smooth(prog(t, 8.5, 11))));
  if (ign > 0.01 && !post) { const c = S(V3(heroX(t), 1.15, ZA2)); halo(c[0], c[1], 170, '255,190,100', 0.35 * ign); }
  winRays(t, w);
  // moneditas: destello al caer
  EV.pumps.forEach((p0, i) => { const t1 = p0 + 1.4; if (t > t1 && t < t1 + 0.4) { const s = S(COINS[i].position); halo(s[0], s[1], 26, '255,220,150', 0.8 * (1 - (t - t1) / 0.4)); } });
  grade([lerp(186, 255, w), lerp(198, 222, w), lerp(232, 190, w)]);
  const df = post ? Math.exp(-(t - T.DROP) / 0.3) : 0;
  if (df > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,206,130,${0.5 * df})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  const cf = t >= EV.clack && t < EV.clack + 0.3 ? Math.exp(-(t - EV.clack) / 0.06) : 0;
  if (cf > 0.01) { const c = S(V3(-0.3, 1.65, 1.5)); halo(c[0], c[1], 260, '255,230,190', 0.9 * cf); }
  if (t >= EV.gap[0] && !post) { ctx.fillStyle = `rgba(0,0,0,${0.3 * smooth(prog(t, EV.gap[0], EV.gap[0] + 0.1))})`; ctx.fillRect(0, 0, W, H); }
  vignette(post ? 0.5 : 0.62);
  // ---- etiquetas
  const pmp = S(V3(-0.9, 1.75, 1.6)), mot = S(V3(0.98, 1.95, 1.4));
  label('TU TIEMPO', pmp[0], pmp[1], smooth(prog(t, 0.5, 0.8)) * (1 - smooth(prog(t, EV.stop, EV.stop + 0.3))), '200,214,240', 32);
  label('TU SISTEMA', mot[0], mot[1], smooth(prog(t, EV.see, EV.see + 0.25)) * (1 - smooth(prog(t, 10.8, 11.2))), post ? '255,206,120' : '170,176,188', 32);
  // ---- textos (degradado oscuro detrás: regla 2)
  const band = (y0, y1, a) => { if (a <= 0) return; const g2 = ctx.createLinearGradient(0, y0, 0, y1); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(0.2, `rgba(5,3,3,${0.7 * a})`); g2.addColorStop(0.8, `rgba(5,3,3,${0.7 * a})`); g2.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g2; ctx.fillRect(0, y0, W, y1 - y0); };
  const aI = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 4.75, 5.0)));
  band(200, 430, aI);
  caption('SI NO CONSTRUYES', 296, aI, '#e6eefb', 62);
  caption('TU PROPIO SISTEMA...', 370, aI, '#ffcf73', 62);
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.14)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.14));
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  band(220, 600, Math.max(a1, a2));
  caption('PASARÁS LA VIDA', 300, a1, '#fff1d6', 60, pop(SH.txt1));
  caption('LLENANDO EL DE OTRO.', 370, a1, '#fff1d6', 60, pop(SH.txt1));
  caption('CONSTRUYE TU', 470, a2, '#ffcf73', 66, pop(SH.txt2));
  caption('PROPIA TUBERÍA.', 546, a2, '#ffcf73', 66, pop(SH.txt2));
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
  KICKS = SH.kicks.map((k) => k.t);
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  return { SH: { drop: SH.drop } };
};
window.__ready = true;
