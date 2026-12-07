// S2 E06 (ES) - "EL ASCENSOR ROTO" (ATAJO vs PROCESO) - temporada 2, 100% original
// Corte arquitectónico de una torre de 60 pisos de noche. Izquierda: ascensor de cristal azul neón lleno de siluetas que
// sube rapidísimo (PISO 1 -> 25). Derecha: escalera de piedra de peldaños volados; el stickman kintsugi sube paso a paso.
// En el PISO 30 la cabina tiembla, frena y se apaga (CLANK 7.75 s). En el drop él pasa junto al ascensor varado,
// cada peldaño se enciende en oro en el bombo y la luz asciende como un faro hasta la azotea al amanecer.
// Three.js (torre, ciudad, cielo, partículas, 30 fps) + stickmen 2D de tinta (12 fps) en planos 3D.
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
function scaleUV(geo, su, sv) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; }
scene.background = col('#020307');

// ------------------------------------------------------------------ medidas de la torre (corte arquitectónico, frente abierto)
const FH = 3.2, NF = 60, ROOF = NF * FH;                 // 60 pisos, azotea a 192 m
const HF = FH / 2, NS = 9, RISE = HF / NS, RUN = 0.3;     // 2 tramos por piso, 9 contrahuellas por tramo (8 peldaños + descanso)
const SX0 = 1.25, SX1 = SX0 + 8 * RUN;                    // tramos entre x 1.25 y 3.65; descansos a los lados
const LANE = 0.6;                                         // carril delantero (z +0.6, sube a la derecha) y trasero (z -0.6, sube a la izquierda)
const CAB = { x0: -4.6, x1: -1.4, z0: -1.15, z1: 1.15, h: 2.8 };

const stoneMat = new THREE.MeshStandardMaterial({ map: grainCanvas(3, [58, 60, 70], 256, 46), color: col('#b4bacb'), roughness: 0.85, metalness: 0.1 });
stoneMat.map.repeat.set(2, 8);
const darkStone = new THREE.MeshStandardMaterial({ map: grainCanvas(5, [34, 36, 44], 256, 40), color: col('#a4aabd'), roughness: 0.9, metalness: 0.05 });
darkStone.map.repeat.set(4, 60);
const steelMat = new THREE.MeshStandardMaterial({ color: col('#2a3040'), roughness: 0.35, metalness: 0.8 });
const treadMat = new THREE.MeshStandardMaterial({ map: grainCanvas(7, [64, 62, 66], 128, 50), color: col('#cdc8d2'), roughness: 0.7, metalness: 0.1, emissive: col('#ffb050'), emissiveIntensity: 0 });
const neonBlue = basic(col('#4aa8ff').multiplyScalar(1.6));
const tower = new THREE.Group(); scene.add(tower);

// muros: fondo de cada hueco, muro espina entre ascensor y escalera, laterales
box(tower, darkStone, -5.6, 5.3, 0, ROOF, -2.2, -1.6);                          // fondo
box(tower, stoneMat, -0.8, 0.0, 0, ROOF, -1.6, 1.4);                           // espina
box(tower, stoneMat, -6.0, -5.2, 0, ROOF, -2.2, 1.6);                          // lateral izquierdo
box(tower, stoneMat, 4.9, 5.7, 0, ROOF, -2.2, 1.6);                            // lateral derecho
// franjas de piso (cornisas) y ventanas-rendija con luz de ciudad en el fondo de la escalera
const bandMat = new THREE.MeshStandardMaterial({ color: col('#4a4e5c'), roughness: 0.6, metalness: 0.3 });
const winMat = basic(col('#ffcf8a'), { transparent: true, opacity: 0.55 });
const winCold = basic(col('#5f8fd8'), { transparent: true, opacity: 0.45 });
const WINS = [];
for (let f = 0; f <= NF; f++) {
  const y = f * FH;
  box(tower, bandMat, -6.05, -5.15, y - 0.12, y + 0.12, -2.2, 1.65);
  box(tower, bandMat, 4.85, 5.75, y - 0.12, y + 0.12, -2.2, 1.65);
  box(tower, bandMat, -0.85, 0.05, y - 0.12, y + 0.12, -1.6, 1.45);
  if (f < NF) for (const [x0, x1, m] of [[2.1, 2.5, winMat], [-3.4, -2.6, winCold]]) { const w = box(tower, m, x0, x1, y + 0.9, y + 2.5, -1.59, -1.585); WINS.push(w); }
}
// apliques de pared en cada descanso (luz fría tenue) y un rótulo de salida verde por piso
const sconceMat = basic(col('#bcd4ff')), exitMat = basic(col('#3dff8a'));
for (let k = 0; k < NF * 2; k++) { const x = k % 2 === 0 ? SX0 + 8 * RUN + 0.55 : SX0 - 0.55, yk = (k + 1) * HF; box(tower, sconceMat, x - 0.18, x + 0.18, yk + 2.0, yk + 2.08, -1.59, -1.55); if (k % 2) box(tower, exitMat, x - 0.25, x + 0.25, yk + 2.35, yk + 2.55, -1.59, -1.57); }
// placas de piso en la espina (cara frontal): PISO n
function plateTex(n) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d');
  g.fillStyle = '#10141c'; g.fillRect(0, 0, 256, 96); g.strokeStyle = '#8fb8ff'; g.lineWidth = 4; g.strokeRect(4, 4, 248, 88);
  g.font = '900 54px "Inter", "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#cfe0ff'; g.fillText(String(n), 128, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
for (let f = 0; f < NF; f++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.225), basic(0xffffff, { map: plateTex(f + 1) })); p.position.set(-0.4, f * FH + 2.3, 1.405); tower.add(p); }

// ------------------------------------------------------------------ escalera de piedra: peldaños volados (huella abierta), descansos y zancas finas
const TREADS = [];                     // {n, x, y, z} centro de la cara superior; n = número de paso global
const NFL = NF * 2;
function treadAt(n) {                  // posición del pie al pisar el paso n (entero)
  const k = Math.floor(n / NS), i = n - k * NS, Y = k * HF, even = k % 2 === 0;
  if (i < 8) { const x = even ? SX0 + (i + 0.5) * RUN : SX1 - (i + 0.5) * RUN; return V3(x, Y + (i + 1) * RISE, even ? LANE : -LANE); }
  return V3(even ? SX1 + 0.55 : SX0 - 0.55, Y + HF, 0);       // descanso (cambia de carril)
}
const treadGeo = new THREE.BoxGeometry(RUN + 0.03, 0.07, 1.1), landGeo = new THREE.BoxGeometry(1.1, 0.16, 2.3);
const treadIM = new THREE.InstancedMesh(treadGeo, treadMat, NFL * 8), landIM = new THREE.InstancedMesh(landGeo, treadMat, NFL);
const glowIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), NFL * 9);
{
  const mm = new THREE.Matrix4(); let ti = 0, li = 0, gi = 0;
  for (let k = 0; k < NFL; k++) for (let i = 0; i < NS; i++) {
    const n = k * NS + i, p = treadAt(n), even = k % 2 === 0;
    if (i < 8) {
      mm.makeTranslation(p.x, p.y - 0.035, p.z); treadIM.setMatrixAt(ti++, mm);
      const nx = even ? p.x - RUN / 2 : p.x + RUN / 2;                         // filo (nariz) del peldaño
      mm.compose(V3(nx, p.y + 0.004, p.z), new THREE.Quaternion(), V3(0.025, 0.02, 1.08)); glowIM.setMatrixAt(gi, mm);
    } else {
      mm.makeTranslation(p.x, p.y - 0.08, 0); landIM.setMatrixAt(li++, mm);
      mm.compose(V3(even ? p.x - 0.55 : p.x + 0.55, p.y + 0.004, 0), new THREE.Quaternion(), V3(0.025, 0.02, 2.28)); glowIM.setMatrixAt(gi, mm);
    }
    TREADS.push({ n, p, gi }); gi++;
  }
  // descanso de salida (planta baja) y descanso final bajo la azotea
  box(tower, treadMat, SX0 - 1.1, SX0, -0.1, 0.0, -1.15, 1.15);
  const zg = new THREE.BoxGeometry(1, 1, 1);
  for (let k = 0; k < NFL; k++) {                                                // zancas de acero (bajo los peldaños, borde exterior del carril)
    const even = k % 2 === 0, Y = k * HF, z = even ? 1.12 : -1.12;
    const a = V3(even ? SX0 : SX1, Y + 0.0, z), b = V3(even ? SX1 : SX0, Y + HF - 0.1, z), mid = a.clone().add(b).multiplyScalar(0.5);
    const len = a.distanceTo(b), m = new THREE.Mesh(zg, steelMat);
    m.position.copy(mid).add(V3(0, -0.12, 0)); m.scale.set(len, 0.12, 0.05); m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); tower.add(m);
  }
}
treadIM.instanceMatrix.needsUpdate = landIM.instanceMatrix.needsUpdate = glowIM.instanceMatrix.needsUpdate = true;
tower.add(treadIM); tower.add(landIM); tower.add(glowIM); glowIM.renderOrder = 4;
const GLOW_COL = new THREE.Color();
for (let i = 0; i < NFL * 9; i++) glowIM.setColorAt(i, GLOW_COL.setRGB(0.2, 0.42, 0.85));

// ------------------------------------------------------------------ hueco del ascensor: columnas, vigas, rieles, cables con filos neón
for (const x of [-5.15, -0.85]) for (const z of [-1.45, 1.45]) { box(tower, steelMat, x - 0.08, x + 0.08, 0, ROOF, z - 0.08, z + 0.08); box(tower, neonBlue, x - 0.012, x + 0.012, 0, ROOF, z + (z > 0 ? 0.085 : -0.09), z + (z > 0 ? 0.09 : -0.085)); }
for (let f = 0; f <= NF; f++) { box(tower, steelMat, -5.15, -0.85, f * FH - 0.07, f * FH + 0.07, 1.38, 1.52); }
for (const x of [CAB.x0 - 0.12, CAB.x1 + 0.12]) box(tower, steelMat, x - 0.04, x + 0.04, 0, ROOF, -0.06, 0.06);   // rieles guía
const cab = new THREE.Group(); scene.add(cab);
const cabFloor = new THREE.MeshStandardMaterial({ color: col('#1a2236'), roughness: 0.4, metalness: 0.6 });
box(cab, cabFloor, CAB.x0, CAB.x1, -0.12, 0, CAB.z0, CAB.z1);
box(cab, cabFloor, CAB.x0, CAB.x1, CAB.h, CAB.h + 0.14, CAB.z0, CAB.z1);
const cabLightMat = basic(col('#bfe0ff'));
box(cab, cabLightMat, CAB.x0 + 0.3, CAB.x1 - 0.3, CAB.h - 0.02, CAB.h, CAB.z0 + 0.3, CAB.z1 - 0.3);
const glassMat = (o) => new THREE.MeshStandardMaterial({ color: col('#6fa8ff'), transparent: true, opacity: o, roughness: 0.05, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide });
const glassBack = box(cab, glassMat(0.22), CAB.x0, CAB.x1, 0, CAB.h, CAB.z0, CAB.z0 + 0.02); glassBack.renderOrder = 1;
const glassL = box(cab, glassMat(0.16), CAB.x0, CAB.x0 + 0.02, 0, CAB.h, CAB.z0, CAB.z1); glassL.renderOrder = 1;
const glassR = box(cab, glassMat(0.16), CAB.x1 - 0.02, CAB.x1, 0, CAB.h, CAB.z0, CAB.z1); glassR.renderOrder = 1;
const glassF = box(cab, glassMat(0.13), CAB.x0, CAB.x1, 0, CAB.h, CAB.z1 - 0.02, CAB.z1); glassF.renderOrder = 3;
const cabEdgeMat = new THREE.LineBasicMaterial({ color: col('#5ab4ff'), toneMapped: false, transparent: true });
{ const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(CAB.x1 - CAB.x0, CAB.h, CAB.z1 - CAB.z0)), cabEdgeMat); e.position.set((CAB.x0 + CAB.x1) / 2, CAB.h / 2, 0); cab.add(e); }
const cableMat = new THREE.LineBasicMaterial({ color: col('#4a5570') });
const cables = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([V3(-3.3, 0, 0), V3(-3.3, 200, 0), V3(-2.7, 0, 0), V3(-2.7, 200, 0)]), cableMat); scene.add(cables);
const cabL = new THREE.PointLight(col('#6ab4ff'), 0, 9, 1.4); scene.add(cabL);
const emerL = new THREE.PointLight(col('#ff2a2a'), 0, 7, 1.4); scene.add(emerL);
const emerBulb = box(cab, basic(col('#ff3030')), -3.1, -2.9, CAB.h - 0.12, CAB.h - 0.02, CAB.z1 - 0.3, CAB.z1 - 0.1);

// ------------------------------------------------------------------ azotea: losa en voladizo, caseta de la escalera con puerta, tanque, antena, máquinas
const roof = new THREE.Group(); scene.add(roof);
const roofMat = new THREE.MeshStandardMaterial({ map: grainCanvas(11, [60, 58, 62], 256, 36), color: col('#8a8790'), roughness: 0.8, metalness: 0.1, emissive: col('#ffa040'), emissiveIntensity: 0 });
roofMat.map.repeat.set(6, 3);
box(roof, roofMat, -6.0, 12.5, ROOF - 0.35, ROOF, -2.2, 1.9);
const roofEdge = box(roof, basic(col('#ffc070'), { transparent: true, opacity: 0 }), -6.0, 12.5, ROOF - 0.02, ROOF + 0.015, 1.88, 1.92);
box(roof, stoneMat, -6.0, 12.5, ROOF, ROOF + 0.9, -2.2, -1.95);                 // pretil trasero
box(roof, stoneMat, 12.25, 12.5, ROOF, ROOF + 0.9, -2.2, 1.9);                  // pretil derecho
box(roof, stoneMat, -6.0, -5.75, ROOF, ROOF + 0.9, -2.2, 1.9);                  // pretil izquierdo
// caseta (frente abierto como el resto del corte) con la puerta en su cara derecha
box(roof, stoneMat, -0.05, 4.9, ROOF + 3.2, ROOF + 3.45, -1.6, 1.4);
box(roof, stoneMat, 4.65, 4.9, ROOF, ROOF + 3.2, -1.6, -0.35);
box(roof, stoneMat, 4.65, 4.9, ROOF, ROOF + 3.2, 0.95, 1.4);
box(roof, stoneMat, 4.65, 4.9, ROOF + 2.3, ROOF + 3.2, -0.35, 0.95);
const doorPivot = new THREE.Group(); doorPivot.position.set(4.9, ROOF, -0.33); roof.add(doorPivot);          // bisagra atrás: abre hacia fuera y hacia atrás, nunca delante de él
box(doorPivot, new THREE.MeshStandardMaterial({ color: col('#39404e'), roughness: 0.5, metalness: 0.6 }), 0, 0.06, 0, 2.28, 0.02, 1.26);
const doorLightMat = basic(col('#ffcf80'), { transparent: true, opacity: 0 });
box(roof, doorLightMat, 4.64, 4.66, ROOF + 0.02, ROOF + 2.28, -0.33, 0.93);
const tankMat = new THREE.MeshStandardMaterial({ color: col('#3a3e4a'), roughness: 0.6, metalness: 0.5 });
{ const tk = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 20), tankMat); tk.position.set(-3.2, ROOF + 2.6, -0.8); roof.add(tk);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.6, 20), tankMat); cone.position.set(-3.2, ROOF + 4.0, -0.8); roof.add(cone);
  for (const [dx, dz] of [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]]) box(roof, steelMat, -3.2 + dx - 0.05, -3.2 + dx + 0.05, ROOF, ROOF + 1.5, -0.8 + dz - 0.05, -0.8 + dz + 0.05); }
box(roof, steelMat, -5.0, -4.85, ROOF, ROOF + 14, -1.5, -1.35);
const mastBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), basic(col('#ff3a3a'))); mastBulb.position.set(-4.93, ROOF + 14.1, -1.43); roof.add(mastBulb);
// guirnalda de bombillas cálidas sobre el pretil trasero, antena parabólica y aplique sobre la puerta
const bulbMat = basic(col('#ffd890'), { transparent: true, opacity: 0.25 });
{ const pts = [];
  for (const px of [-5.6, -1.0, 5.4, 12.1]) box(roof, steelMat, px - 0.04, px + 0.04, ROOF, ROOF + 2.6, -2.12, -2.04);
  const segs = [[-5.6, -1.0], [-1.0, 5.4], [5.4, 12.1]];
  for (const [a, b] of segs) for (let i = 0; i <= 14; i++) { const u = i / 14, x = lerp(a, b, u), y = ROOF + 2.55 - 0.55 * 4 * u * (1 - u);
    pts.push(V3(x, y, -2.08));
    if (i % 2 === 1) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), bulbMat); m.position.set(x, y - 0.1, -2.08); roof.add(m); } }
  const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x1a1410 })); roof.add(wire); }
{ const dish = new THREE.Mesh(new THREE.SphereGeometry(0.7, 18, 10, 0, Math.PI * 2, 0, 1.0), new THREE.MeshStandardMaterial({ color: col('#9aa0ac'), roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide }));
  dish.position.set(1.4, ROOF + 4.1, -0.9); dish.rotation.set(-0.9, 0.4, 0); roof.add(dish);
  box(roof, steelMat, 1.36, 1.44, ROOF + 3.45, ROOF + 4.0, -0.94, -0.86); }
const lampMat = basic(col('#ffe0a0'), { transparent: true, opacity: 0.3 });
box(roof, lampMat, 4.9, 5.02, ROOF + 2.45, ROOF + 2.62, 1.02, 1.22);
for (const [x, w] of [[7.2, 1.4], [9.4, 1.1]]) { box(roof, tankMat, x, x + w, ROOF, ROOF + 0.9, -1.8, -0.9); box(roof, steelMat, x + 0.2, x + w - 0.2, ROOF + 0.9, ROOF + 0.95, -1.7, -1.0); }

// ------------------------------------------------------------------ ciudad nocturna (capas: cerca, media, lejos) con ventanas encendidas
function windowTex(seed) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'), r = mulberry32(seed);
  g.fillStyle = '#0b0d14'; g.fillRect(0, 0, 128, 256);
  for (let y = 4; y < 256; y += 16) for (let x = 4; x < 128; x += 16) {
    const v = r(); if (v < 0.42) continue;
    g.fillStyle = v < 0.8 ? `rgba(255,${190 + r() * 40},${110 + r() * 50},${0.5 + r() * 0.5})` : `rgba(${120 + r() * 60},${170 + r() * 40},255,${0.5 + r() * 0.4})`;
    g.fillRect(x, y, 9, 10);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const cityMats = [0, 1, 2, 3].map((k) => new THREE.MeshStandardMaterial({ color: col('#151a26'), roughness: 0.8, metalness: 0.3, emissive: col('#ffffff'), emissiveMap: windowTex(50 + k), emissiveIntensity: 1.0 }));
const CITY = [];
{
  const r = mulberry32(61);
  for (let i = 0; i < 260; i++) {
    let x, z; do { x = (r() - 0.5) * 360; z = -20 - r() * 320 + (r() < 0.25 ? r() * 90 : 0); } while ((Math.abs(x) < 16 && z > -26) || (z > -26 && Math.abs(x) < 45));
    const far = Math.hypot(x, z), h = 12 + r() * (far < 80 ? 70 : 140), w = 8 + r() * 14, d = 8 + r() * 14;
    const geo = scaleUV(new THREE.BoxGeometry(w, h, d), w / 12, h / 24);
    const m = new THREE.Mesh(geo, cityMats[i % 4]); m.position.set(x, h / 2, z); scene.add(m); CITY.push(m);
    if (r() < 0.25) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 4), basic(col('#ff4040'))); b.position.set(x, h + 0.5, z); scene.add(b); }
  }
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: col('#0c0f16'), roughness: 0.9, metalness: 0.1 }));
ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.01, -150); scene.add(ground);
const lobby = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ map: grainCanvas(13, [50, 52, 60], 256, 30), color: col('#8890a0'), roughness: 0.3, metalness: 0.4 }));
lobby.rotation.x = -Math.PI / 2; lobby.position.set(-0.2, 0.001, 0.2); scene.add(lobby);

// ------------------------------------------------------------------ cielo: noche estrellada -> amanecer ámbar (el sol sale por la derecha)
const sunDir = V3(0.26, 0.09, -0.96).normalize();
const skyMat = new THREE.ShaderMaterial({
  uniforms: { uSun: { value: sunDir }, uDawn: { value: 0 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uSun; uniform float uDawn; varying vec3 vD;
    float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
    void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0);
      vec3 cold = mix(vec3(0.07, 0.10, 0.20), vec3(0.01, 0.015, 0.04), pow(h, 0.45));
      vec3 warm = mix(vec3(1.0, 0.56, 0.24), vec3(0.24, 0.16, 0.26), pow(h, 0.5));
      vec3 c = mix(cold, warm, uDawn);
      vec3 q = floor(d * 420.0); float st = step(0.9975, hash(q)) * smoothstep(0.05, 0.3, h);
      c += vec3(0.8, 0.85, 1.0) * st * (1.0 - uDawn) * 0.9;
      float s = max(dot(d, uSun), 0.0);
      c += vec3(1.0, 0.7, 0.34) * (smoothstep(0.9975, 0.9988, s) * 1.8 + pow(s, 60.0) * 0.8 + pow(s, 8.0) * 0.35) * uDawn;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), skyMat); sky.renderOrder = -5; scene.add(sky);
const SUN_FAR = () => camera.position.clone().add(sunDir.clone().multiplyScalar(590));

// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#7c96d0'), col('#1a1e2c'), 2.2); scene.add(hemi);
const moon = new THREE.DirectionalLight(col('#a8c6ff'), 1.6); moon.position.set(-30, 80, 60); scene.add(moon);
const iceL = new THREE.DirectionalLight(col('#9cc4ff'), 1.0); iceL.position.set(40, 30, 50); scene.add(iceL);
const sunL = new THREE.DirectionalLight(col('#ffb070'), 0); sunL.position.copy(sunDir.clone().multiplyScalar(300)); scene.add(sunL);
const warmHemi = new THREE.HemisphereLight(col('#ffc890'), col('#3a2010'), 0); scene.add(warmHemi);
const fillL = new THREE.DirectionalLight(col('#ffcf9a'), 0); fillL.position.set(20, 230, 120); fillL.target.position.set(0, 190, 0); scene.add(fillL); scene.add(fillL.target);
const stepL = new THREE.PointLight(col('#ffb04a'), 0, 6, 1.3); scene.add(stepL);
const beaconL = new THREE.PointLight(col('#ffb04a'), 0, 30, 1.2); scene.add(beaconL);

// ------------------------------------------------------------------ partículas
function points(n, size, map, blending = THREE.AdditiveBlending) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending, depthWrite: false, toneMapped: false, fog: false }));
  p.frustumCulled = false; p.renderOrder = 6; scene.add(p); return p;
}
const SPARK_N = 3000, DUST_N = 1400;
const sparkPts = points(SPARK_N, 0.07, DOT), dustPts = points(DUST_N, 0.12, DOT);
const dusts = [];
{ const r = mulberry32(98); for (let i = 0; i < DUST_N; i++) dusts.push({ x: r(), y: r(), z: r(), ph: r() * 6.28, sp: 0.3 + r(), sz: r() }); }

// ------------------------------------------------------------------ planos-lienzo de los personajes (oclusión 3D real)
const PL = { SZ: 3.6, CW: 2048 };
const PXM = PL.CW / PL.SZ;
function actorPlane(order) {
  const c = document.createElement('canvas'); c.width = c.height = PL.CW;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(PL.SZ, PL.SZ), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = order; scene.add(m);
  return { c, g: c.getContext('2d'), tex, m, center: V3(0, 0, 0) };
}
const PL_A = actorPlane(2);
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
let EV = null, SH = null, KICKS = [], CLIMB = [];
const T = { DROP: 8.07, END: 22, CUT_B: 5.2, CUT_C2: 11.5, CUT_D: 16.0, BRAKE: 7.0, CLANK: 7.75 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.13) : 0);
const mix = mixP;
const P6 = {
  stand: { lean: 1, head: -8, ua_l: 12, fa_l: 22, ua_r: -10, fa_r: 24, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  walk: { lean: 4, head: -6, ua_l: 14, fa_l: 26, ua_r: -12, fa_r: 26, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  climb: { lean: 9, head: -2, ua_l: 18, fa_l: 34, ua_r: -14, fa_r: 34, th_l: 6, sh_l: -4, th_r: 10, sh_r: -6 },
  free: { lean: -5, head: -18, ua_l: 24, fa_l: 12, ua_r: 26, fa_r: 10, th_l: -5, sh_l: 0, th_r: 6, sh_r: 0 },
  crowd: { lean: 2, head: 4, ua_l: 8, fa_l: 14, ua_r: -6, fa_r: 16, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
  bangA: { lean: 6, head: -10, ua_l: 150, fa_l: 20, ua_r: 120, fa_r: 40, th_l: -3, sh_l: 0, th_r: 4, sh_r: 0 },
  bangB: { lean: 9, head: -4, ua_l: 125, fa_l: 45, ua_r: 150, fa_r: 15, th_l: -3, sh_l: 0, th_r: 4, sh_r: 0 },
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

// ------------------------------------------------------------------ el ascensor (ATAJO)
const STOP_Y = 93.6;                                            // cabina detenida en el PISO 30
function cabY(t) {
  if (t < 0.5) return 0;
  if (t < T.CUT_B) return 76.8 * Math.pow((t - 0.5) / (T.CUT_B - 0.5), 1.3);
  const v0 = 76.8 * 1.3 / (T.CUT_B - 0.5), d = T.BRAKE - T.CUT_B;
  if (t < T.BRAKE) {                                           // frena tembloroso (Hermite sin sobrepaso)
    const u = (t - T.CUT_B) / d, h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2;
    return h00 * 76.8 + h10 * d * v0 + h01 * STOP_Y;
  }
  const jolt = t >= T.CLANK ? -0.22 * (1 - Math.exp(-(t - T.CLANK) / 0.05)) + 0.05 * Math.exp(-(t - T.CLANK) / 0.25) * Math.sin((t - T.CLANK) * 40) : 0;
  return STOP_Y + jolt;
}
const piso = (y) => 1 + Math.floor((y + 0.1) / FH);
function shakeAmt(t) { return t < T.CUT_B ? 0 : t < T.CLANK + 0.3 ? 0.02 + 0.05 * smooth(prog(t, T.CUT_B, T.BRAKE)) + 0.08 * pulseFrom([T.BRAKE, T.CLANK], t, 0.12) : 0.006; }

// ------------------------------------------------------------------ el protagonista (PROCESO): paso a paso por la escalera
const S0 = 58 * NS;                                              // al llegar el drop está en el tramo 58 (piso 30)
const S_TOP = NFL * NS - 1;                                       // descanso final bajo la azotea
function stepS(t) {
  if (t < T.CUT_B) { const u = Math.max(0, (t - 0.4) / 0.62); return Math.floor(u) + smooth((u % 1) / 0.55); }
  if (t < T.DROP - 0.1) return S0;
  if (t < T.CUT_C2) { let s = S0 - 1; for (const k of CLIMB) s += smooth((t - k) / 0.24); return Math.max(S0, s); }
  const s1 = S0 + CLIMB.length - 1;
  return s1 + (S_TOP - s1) * Math.pow(smooth(prog(t, T.CUT_C2, 15.8)), 1.35);
}
function pathPos(s) {
  const a = Math.floor(s), u = s - a, p = treadAt(a), q = treadAt(a + 1);
  return p.clone().lerp(q, u);
}
const ROOF_A = V3(5.55, ROOF, 0.3), ROOF_B = V3(9.0, ROOF, 0.3);      // arranca ya fuera del marco: la jamba nunca le corta
function aAt(t) {
  const r = { anchor: null, pose: null, g: 0.25, ik: [], head: 0, dir: null, onRoof: false, s: 0 };
  if (t >= T.CUT_D) {                                            // azotea: sale por la puerta, camina hacia el sol y respira libre
    const u = smooth(prog(t, T.CUT_D + 0.15, 18.4));
    r.anchor = ROOF_A.clone().lerp(ROOF_B, u); r.onRoof = true;
    let p = walk(P6.walk, (t - T.CUT_D) * Math.PI / 0.5, 20 * (1 - smooth(prog(t, 18.0, 18.5))), 1.2, 0.8);
    p = mix(p, breathe(P6.free, t, 1.6), smooth(prog(t, 18.2, 18.9)));
    const deep = Math.max(0, Math.sin((t - 18.6) * 2 * Math.PI / 2.6)) * smooth(prog(t, 18.6, 19.2));
    p.lean -= 4 * deep; p.ua_l += 10 * deep; p.ua_r += 10 * deep; p.head -= 6 * deep;      // respiración profunda en hombros
    r.pose = p; r.g = 1.8 + 0.4 * beatPulse(t); r.dir = r.anchor.clone().add(V3(5, 0.5, 0));
    return r;
  }
  const s = stepS(t); r.s = s;
  r.anchor = pathPos(s);
  r.pose = breathe(walk(P6.climb, s * Math.PI, 24, 1.7, 0.7), t, 0.8);
  if (t >= T.CUT_B && t < T.DROP - 0.1) r.pose = breathe(P6.stand, t, 1);
  r.dir = pathPos(s + 0.8).add(V3(0, 0, 0));
  if (Math.abs(r.dir.x - r.anchor.x) < 0.05) r.dir.x += r.anchor.x < 2.4 ? -0.2 : 0.2;
  // gira la cabeza hacia el ascensor varado (sin burlarse) y sigue subiendo
  const look = smooth(prog(t, 9.5, 9.85)) * (1 - smooth(prog(t, 10.5, 10.9)));
  r.head = 0; r.pose.head += 16 * look; r.look = look;
  r.g = t >= T.DROP ? 1.6 + 0.4 * beatPulse(t) : 0.25 + 0.15 * Math.sin(t * 2);
  return r;
}

// ------------------------------------------------------------------ planos de los actores
const _fwd = V3(0, 0, 0), _ray = new THREE.Ray(), _pln = new THREE.Plane(), _hit = V3(0, 0, 0), _inv = new THREE.Matrix4();
function placePlane(pl, center) {
  pl.center = center.clone(); pl.m.position.copy(center); pl.m.quaternion.copy(camera.quaternion); pl.m.updateMatrixWorld(true);
}
function toPl(pl, w) {
  _ray.origin.copy(camera.position); _ray.direction.copy(w).sub(camera.position).normalize();
  _pln.setFromNormalAndCoplanarPoint(camera.getWorldDirection(_fwd).clone().negate(), pl.center);
  if (!_ray.intersectPlane(_pln, _hit)) _hit.copy(w);
  const l = _hit.clone().applyMatrix4(_inv.copy(pl.m.matrixWorld).invert());
  return [(l.x / PL.SZ + 0.5) * PL.CW, (0.5 - l.y / PL.SZ) * PL.CW];
}
function plToW(pl, px) { return V3((px[0] / PL.CW - 0.5) * PL.SZ, (0.5 - px[1] / PL.CW) * PL.SZ, 0).applyMatrix4(pl.m.matrixWorld); }
function drawOnPlane(pl, act, fr, seed, style, center) {
  placePlane(pl, center || act.anchor.clone().add(V3(0, 0.95, 0)));
  ctx = pl.g; ctx.clearRect(0, 0, PL.CW, PL.CW);
  const k = PXM * MPU;
  const ik = act.ik.map((q) => ({ side: q.side, amt: q.amt ?? 1, target: typeof q.target === 'function' ? q.target : toPl(pl, q.target) }));
  const J = drawStick(toPl(pl, act.anchor.clone().add(V3(0, 0.015, 0))), k, act.pose, { seed: seed + fr * 7, anchorHip: false, facing: act.facing, ik, cracks: act.g, headShift: act.head, ...style });
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  return J;
}
const faceTo = (from, to, def = 1) => { const a = S(from), b = S(to); return Math.abs(b[0] - a[0]) < 6 ? def : Math.sign(b[0] - a[0]); };
function stickTex(pose, style, facing) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  ctx = c.getContext('2d');
  drawStick([128, 246], 220 / RIG_H, pose, { seed: 5, anchorHip: false, facing, clean: true, ...style });
  ctx = out.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// pasajeros apretados dentro de la cabina (sprites hijos de la cabina: suben con ella y nunca cruzan el vidrio)
const CROWD = [], CROWD_MATS = { stand: [], bang: [] };
const CROWD_POS = [[-4.05, -0.5, 1], [-3.5, 0.35, -1], [-2.95, -0.45, 1], [-2.4, 0.3, -1], [-1.9, -0.5, -1], [-3.75, -0.05, 1]];
function buildCrowd() {
  const sty = { color: '#1d2840', back: '#151d30', ink: '#04060c', glow: 'rgba(90,170,255,0.9)', rim: { col: 'rgba(140,205,255,0.95)', dx: 0.6, dy: -1.6, wid: 2.2, blur: 5, a: 1 } };
  for (const f of [1, -1]) {
    CROWD_MATS.stand.push(new THREE.SpriteMaterial({ map: stickTex(P6.crowd, sty, f), transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    for (const pz of [P6.bangA, P6.bangB]) CROWD_MATS.bang.push(new THREE.SpriteMaterial({ map: stickTex(pz, sty, f), transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  }
  const SZ = 1.9;
  for (const [x, z, f] of CROWD_POS) { const s = new THREE.Sprite(CROWD_MATS.stand[0]); s.scale.set(SZ, SZ, 1); s.position.set(x, SZ * (0.5 - 10 / 256), z); s.userData = { f }; s.renderOrder = 2; cab.add(s); CROWD.push(s); }
}

// ------------------------------------------------------------------ cámara
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
function shotA(t) {                                               // corte de la torre: el ascensor se escapa hacia arriba, él sube peldaño a peldaño
  const yc = lerp(6.8, cabY(t) + 1.6, smooth(prog(t, 2.3, 3.7)));
  return { pos: V3(-0.1, yc + 1.4, 17.5), tgt: V3(-0.1, yc, 0), fov: 56 };
}
function shotB(t) {                                               // la cabina tiembla, frena y se apaga
  const y = cabY(t), u = smooth(prog(t, T.CUT_B, T.DROP));
  return { pos: V3(lerp(1.2, 0.6, u), y + lerp(2.3, 1.9, u), lerp(9.5, 7.6, u)), tgt: V3(-2.9, y + 1.35, 0), fov: 52 };
}
let _ys = null;
function smoothP(t) { const v = V3(0, 0, 0); for (let k = -5; k <= 5; k++) v.add(pathPos(stepS(clamp(t + k * 0.1, T.DROP, T.CUT_C2)))); return v.multiplyScalar(1 / 11); }
function shotC(t) {                                               // de frente: lo vemos de perfil subiendo junto al ascensor varado
  const p = smoothP(t), u = smooth(prog(t, T.DROP, T.CUT_C2)), xc = clamp(p.x - 1.4, 0.4, 2.0);
  return { pos: V3(xc + 0.2, p.y + 1.8, lerp(13.2, 12.2, u)), tgt: V3(xc, p.y + 1.05, 0), fov: 54 };
}
function shotC2(t) {                                              // el faro: la luz de sus pasos asciende por la torre
  const c0 = shotC(T.CUT_C2), u = easeInOut(prog(t, T.CUT_C2, 13.2));
  const y = pathPos(stepS(t)).y, yc = lerp(c0.tgt.y, Math.max(y, 100) - 6, u);
  const D = lerp(c0.pos.z, 62, u);
  return { pos: V3(lerp(c0.pos.x, 0.2, u), yc + lerp(c0.pos.y - c0.tgt.y, 4, u), D), tgt: V3(lerp(c0.tgt.x, -0.2, u), yc, 0), fov: 54 };
}
function shotD(t) {                                               // azotea al amanecer: dolly-out continuo hasta ver el ascensor colgado muy abajo
  const u = easeInOut(prog(t, T.CUT_D, T.END)), D = 8.2 * Math.pow(124 / 8.2, u);
  const ax = aAt(Math.min(t, 18.4)).anchor.x;
  const yc = ROOF + 1.05 - 0.45 * (D - 8.2), xc = lerp(ax + 0.9, 1.2, smooth(prog(u, 0.45, 1)));
  return { pos: V3(xc + lerp(0.4, 1.4, u), yc + lerp(0.9, 5, u), D + 0.3), tgt: V3(xc, yc, 0.3), fov: 54 };
}
function camAt(t) {
  let c;
  if (t < T.CUT_B) c = shotA(t);
  else if (t < T.DROP) c = shotB(t);
  else if (t < T.CUT_C2) c = shotC(t);
  else if (t < T.CUT_D) c = shotC2(t);
  else c = shotD(t);
  c = { pos: c.pos.clone(), tgt: c.tgt.clone(), fov: c.fov };
  const sc = Math.max(1, c.pos.distanceTo(c.tgt) / 8);
  c.pos.x += n1(t) * 0.06 * sc; c.pos.y += n2(t) * 0.05 * sc;
  const sh = (t >= T.CUT_B && t < T.DROP ? shakeAmt(t) * 1.6 : 0) + (t >= T.DROP ? 0.12 * Math.exp(-(t - T.DROP) / 0.18) : 0);
  if (sh > 0.001) { c.pos.x += Math.sin(t * 91) * sh; c.pos.y += Math.cos(t * 77) * sh; }
  const punch = 0.012 * beatPulse(t) + 0.05 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.2) : 0);
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}

// ------------------------------------------------------------------ partículas
let SPB = [], SPK = [];
function buildSparks() {
  const r = mulberry32(2030); SPK = [];
  for (const b of SPB) for (let i = 0; i < b.n && SPK.length < SPARK_N; i++) {
    const a = r() * Math.PI * 2, el = (r() - 0.3) * Math.PI * 0.9, sp = b.sp * (0.35 + r() * 0.9);
    const off = b.rad ? V3(Math.cos(a) * b.rad * r(), (r() - 0.5) * (b.hy || 0), Math.sin(a) * b.rad * r() * 0.4) : V3(0, 0, 0);
    SPK.push({ b, off, vx: Math.cos(a) * Math.cos(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp * 0.5, vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
}
function particlesAt(t, kp, dawn) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt = s ? t - s.b.t : -1;
    if (!s || !(dt >= 0 && dt < s.life)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    pa.setXYZ(i, s.b.pos.x + s.off.x + s.vx * dt, s.b.pos.y + s.off.y + s.vy * dt - (s.b.grav ?? 2.5) * dt * dt, s.b.pos.z + s.off.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * (s.b.g ?? 1.6), cc = s.b.col;
    ca.setXYZ(i, v * cc[0], v * cc[1], v * cc[2]);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  const da = dustPts.geometry.attributes.position, dc = dustPts.geometry.attributes.color;      // polvo dorado en el viento de la azotea
  for (let i = 0; i < DUST_N; i++) {
    const m = dusts[i], x = -14 + ((m.x * 44 + t * (1.2 + m.sp)) % 44);
    da.setXYZ(i, x, ROOF - 6 + m.y * 22 + Math.sin(t * 0.6 * m.sp + m.ph) * 0.4, -6 + m.z * 12);
    const v = dawn * (0.25 + 0.75 * m.sz) * (0.5 + 0.5 * Math.sin(t * 2 * m.sp + m.ph)) * (1 + 0.5 * kp);
    dc.setXYZ(i, v, v * 0.7, v * 0.32);
  }
  da.needsUpdate = true; dc.needsUpdate = true;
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
const cablePos = cables.geometry.attributes.position;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t);
  LABEL_BOXES.length = 0;
  const c = camAt(t);
  camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld();
  const df = t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.22) : 0;
  const dawn = smooth(prog(t, 13.4, 16.3));
  const dark = t >= T.CLANK;                                       // apagón de la cabina
  // ---- cabina: altura, temblor, luces
  const y = cabY(t), sa = shakeAmt(t);
  cab.position.set(Math.sin(t * 83) * sa * 0.6, y + Math.sin(t * 71) * sa * 0.5, 0); cab.rotation.z = Math.sin(t * 57) * sa * 0.03;
  cablePos.setY(0, y + CAB.h + 0.14); cablePos.setY(2, y + CAB.h + 0.14); cablePos.needsUpdate = true;
  const blink = dark ? (Math.sin((t - T.CLANK) * 2 * Math.PI * 1.6) > 0 ? 1 : 0.15) : 0;
  const flicker = t >= T.CUT_B && t < T.CLANK ? (Math.sin(t * 61) > 0.55 && t > 6.2 ? 0.35 : 1) : 1;
  cabLightMat.color.setRGB(...(dark ? [0.1, 0.2, 0.55] : [0.75 * flicker, 0.88 * flicker, 1.0 * flicker]));
  cabL.position.set(-3, y + 2.2, 0.4); cabL.intensity = dark ? 2.2 : 9 * flicker;
  emerL.position.set(-3, y + 2.4, 0.9); emerL.intensity = 6 * blink;
  emerBulb.material.color.setRGB(blink * 1.6, 0.1 * blink, 0.1 * blink);
  cabEdgeMat.color.setRGB(...(dark ? [0.25 + 0.6 * blink, 0.06, 0.06] : [0.35 * flicker, 0.7 * flicker, 1.0 * flicker]));
  CROWD.forEach((s, i) => {
    const f = s.userData.f > 0 ? 0 : 1;
    if (dark) { const ph = Math.floor((fr + i * 2) / 2) % 2; s.material = CROWD_MATS.bang[f * 2 + ph]; } else s.material = CROWD_MATS.stand[f];
    s.position.x = CROWD_POS[i][0] + (t > T.CUT_B && !dark ? Math.sin(t * 37 + i) * 0.015 : 0);
  });
  // ---- escalera: cada peldaño pisado queda encendido en oro (faro vertical)
  const A = aAt(tq), sNow = A.onRoof ? S_TOP + 1 : stepS(t);
  for (const tr of TREADS) {
    const lit = t >= T.DROP ? clamp(sNow - tr.n + 1) : (t < T.CUT_B ? clamp(sNow - tr.n + 1) * 0.35 : 0);
    const age = sNow - tr.n, fade = lit > 0 ? 0.65 + 0.35 * Math.exp(-Math.max(0, age) / 3) : 0;
    const g = lit * fade * (1 + 0.35 * kp) * (t >= T.DROP ? 1 : 0.8);
    GLOW_COL.setRGB(lerp(0.2, 1.7, g), lerp(0.42, 1.0, g), lerp(0.85, 0.35, g));
    glowIM.setColorAt(tr.gi, GLOW_COL);
  }
  glowIM.instanceColor.needsUpdate = true;
  treadMat.emissiveIntensity = 0;
  const feet = A.onRoof ? A.anchor : pathPos(stepS(t));
  stepL.position.copy(feet).add(V3(0, 0.4, 0.8)); stepL.intensity = t >= T.DROP && t < T.CUT_D ? 6 + 6 * kp : 0;
  beaconL.position.copy(feet).add(V3(0, 1, 2)); beaconL.intensity = t >= T.CUT_C2 && t < T.CUT_D ? 220 : 0;
  // ---- azotea
  sunDir.set(0.26, lerp(0.09, 0.36, smooth(prog(t, 17.5, 21.5))), -0.96).normalize(); sunL.position.copy(sunDir.clone().multiplyScalar(300));   // el sol sube: no tapa al stickman en el plano final
  const doorOpen = t >= T.CUT_D ? 1 : 0;                         // tras el corte la puerta ya está abierta del todo (queda detrás de él)
  doorPivot.rotation.y = 1.7 * doorOpen; doorLightMat.opacity = 0.8 * doorOpen;
  roofEdge.material.opacity = 0.9 * dawn; bulbMat.opacity = 0.35 + 0.6 * dawn; lampMat.opacity = 0.4 + 0.5 * dawn;
  mastBulb.material.color.setRGB(Math.sin(t * 4) > 0 ? 1.6 : 0.2, 0.1, 0.1);
  roofMat.emissiveIntensity = 0.05 * dawn;
  // ---- cielo, niebla, luces
  scene.fog = new THREE.FogExp2(col('#0a1020').lerp(col('#b07040'), dawn), lerp(0.0045, 0.0032, dawn));
  skyMat.uniforms.uDawn.value = dawn;
  for (const m of cityMats) m.emissiveIntensity = lerp(1.0, 0.35, dawn);
  hemi.intensity = lerp(1.2, 0.5, dawn); moon.intensity = lerp(1.6, 0.3, dawn); iceL.intensity = lerp(1.0, 0.2, dawn);
  sunL.intensity = 3.2 * dawn; warmHemi.intensity = 2.0 * dawn; fillL.intensity = 1.6 * dawn;
  renderer.toneMappingExposure = 1.05 + 0.5 * df;
  particlesAt(t, kp, dawn);
  // ---- protagonista (su plano se adelanta al borde del carril: el peldaño no le corta los pies)
  A.facing = A.dir ? faceTo(A.anchor.clone().add(V3(0, 1.0, 0)), A.dir, 1) : 1;
  const coldRim = { col: 'rgba(165,212,255,0.95)', dx: -1.5, dy: -1.6, wid: 1.6, blur: 4, a: 1 };
  const goldRim = { col: 'rgba(255,204,120,0.95)', dx: 0.4, dy: -1.6, wid: 2.0, blur: 7, a: 1 };
  const pxH = (() => { const a = S(A.anchor), b = S(A.anchor.clone().add(V3(0, 1.75, 0))); return Math.abs(a[1] - b[1]); })();
  const tinyRoof = A.onRoof && pxH < 60;                           // muy pequeño: el plano 3D pierde el trazo; se dibuja en 2D sobre el fotograma
  PL_A.m.visible = pxH > 40 && !tinyRoof && !(t >= T.CUT_B && t < T.DROP);
  let Ja = null;
  if (PL_A.m.visible) {
    const cz = A.onRoof ? A.anchor.z + 0.25 : (A.anchor.z > -0.3 ? 1.22 : A.anchor.z + 0.62);
    const cen = V3(A.anchor.x, A.anchor.y + 0.95, cz);
    Ja = drawOnPlane(PL_A, A, fr, 1, { rim: t >= T.DROP ? goldRim : coldRim, glow: t >= T.DROP ? 'rgba(255,190,100,0.55)' : 'rgba(255,180,90,0.25)' }, cen);
  }
  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  // ---- luces 2D
  if (dawn > 0) { const sp = S(SUN_FAR()); if (sp[2] < 1) { godRays(sp[0], sp[1], dawn, t); halo(sp[0], sp[1], 700, '255,190,110', 0.45 * dawn); } }
  if (!PL_A.m.visible && t >= T.DROP) { const p = S(A.anchor.clone().add(V3(0, 0.9, 0))); halo(p[0], p[1], 46, '255,210,140', 0.95); halo(p[0], p[1], 150, '255,170,80', 0.45 + 0.2 * kp); }
  if (tinyRoof) { const f = S(A.anchor); drawStick([f[0], f[1]], pxH / RIG_H, A.pose, { seed: 1 + fr * 7, anchorHip: false, facing: A.facing, cracks: A.g, ...goldRim && { rim: goldRim }, glow: 'rgba(255,190,100,0.7)' }); }
  if (A.onRoof && pxH < 160) { const p = S(A.anchor.clone().add(V3(0, 0.9, 0))); halo(p[0], p[1], 120, '255,190,100', 0.5 * (1 - pxH / 160)); if (pxH < 70) { const k = 1 - pxH / 70; halo(p[0], p[1], 40, '255,236,190', 0.35 * k); halo(p[0], p[1], 220, '255,170,80', 0.2 * k * (0.8 + 0.4 * kp)); } }
  if (t >= T.DROP && t < T.CUT_D) { const p = S(feet); halo(p[0], p[1], 120 + 40 * kp, '255,180,80', 0.25 + 0.2 * kp); }
  if (dark) { const p = S(V3(-3, y + 1.4, 1.0)), far = t >= T.CUT_D ? 1 : 0; if (p[2] < 1) { halo(p[0], p[1], far ? 120 : 220, '255,40,40', (far ? 0.8 : 0.35) * blink); if (far) halo(p[0], p[1], 85, '90,150,255', 0.65); } }
  // ---- grading
  ctx.globalCompositeOperation = 'multiply';
  const warm = Math.max(dawn, 0.42 * smooth(prog(t, T.DROP, T.DROP + 0.6)));
  const gc = [lerp(186, 255, warm), lerp(204, 226, warm), lerp(242, 196, warm)].map(Math.round);
  ctx.fillStyle = `rgb(${gc.join(',')})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const fl = 0.6 * df;
  if (fl > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,150,${fl})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (t >= T.CLANK && t < T.CLANK + 0.12) { ctx.fillStyle = `rgba(0,0,0,${0.7 * (1 - (t - T.CLANK) / 0.12)})`; ctx.fillRect(0, 0, W, H); }
  for (const tc of [T.CUT_B, T.CUT_D]) if (Math.abs(t - tc) < 0.04) { ctx.fillStyle = `rgba(0,0,0,${0.85 * (1 - Math.abs(t - tc) / 0.04)})`; ctx.fillRect(0, 0, W, H); }
  vignette(lerp(0.55, 0.4, dawn));
  // ---- etiquetas pill (clamp a márgenes T2)
  if (t < T.DROP) {
    const pc = S(V3(-3, y + CAB.h + 0.9, 0)); if (t < 5.0) pc[1] = Math.max(pc[1], 500);
    label('ATAJO', pc[0], pc[1] - 30, smooth(prog(t, 0.3, 0.6)) * (1 - smooth(prog(t, 4.6, 5.0))), '150,205,255', 42);
    label(`PISO ${piso(y)}`, pc[0], pc[1] + 30 + (t >= T.CUT_B ? -10 : 40), t < T.CUT_B ? smooth(prog(t, 0.6, 0.9)) : 1, dark ? '255,110,110' : '200,225,255', 36);
    if (t < T.CUT_B) { const ps = S(A.anchor.clone().add(V3(0, 2.3, 0))), on = ps[1] < H - SAFE.bottom - 40 ? 1 : 0; label('PROCESO', ps[0], Math.max(ps[1], 500), on * smooth(prog(t, 0.5, 0.8)) * (1 - smooth(prog(t, 4.6, 5.0))), '255,206,120', 42); }
  }
  // ---- textos (degradado oscuro detrás: regla 2)
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.22, `rgba(5,3,3,${0.68 * a})`); g.addColorStop(0.78, `rgba(5,3,3,${0.68 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 4.75, 5.0)));
  band(220, 420, aIntro);
  caption('EL ATAJO SIEMPRE', 300, aIntro, '#e6eefb', 60);
  caption('PARECE MÁS RÁPIDO.', 376, aIntro, '#e6eefb', 62);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.12)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.12));
  band(222, a2 > 0 ? 610 : 430, Math.max(a1, a2));
  caption('HASTA QUE SE DETIENE', 300, a1, '#fff1d6', 58, pop(SH.txt1));
  caption('A MITAD DE CAMINO.', 376, a1, '#fff1d6', 60, pop(SH.txt1));
  caption('TUS PIERNAS NUNCA', 478, a2, '#ffcf73', 62, pop(SH.txt2));
  caption('SE QUEDAN SIN LUZ.', 554, a2, '#ffcf73', 64, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__labels = LABEL_BOXES.slice();
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop; T.BRAKE = EV.brake; T.CLANK = EV.clank;
  KICKS = SH.kicks.map((k) => k.t); CLIMB = SH.climb;
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  buildCrowd();
  const GOLD = [1.0, 0.72, 0.36], BLUE = [0.6, 0.8, 1.0], HOT = [1.0, 0.85, 0.55];
  SPB = [];
  for (const tb of [5.3, 5.55, 5.8, 6.05, 6.3, 6.55, 6.8, 7.0, 7.2, 7.4, 7.6, T.CLANK]) for (const x of [CAB.x0 - 0.12, CAB.x1 + 0.12]) {
    SPB.push({ t: tb, pos: V3(x, cabY(tb) + 0.3 + Math.random() * 2, 0.2), n: tb === T.CLANK ? 140 : 35, sp: 3.2, up: 0.3, life: 0.8, g: 1.8, col: HOT, grav: 6, rad: 0.05 });
  }
  CLIMB.forEach((k, i) => { const p = treadAt(S0 + i); SPB.push({ t: Math.max(k, T.DROP), pos: p.clone(), n: 34, sp: 1.3, up: 0.6, life: 0.7, g: 1.6, col: GOLD, grav: 2.2, rad: 0.3 }); });
  for (let tb = T.CUT_C2; tb < 15.8; tb += 0.2) { const p = pathPos(stepS(tb)); SPB.push({ t: tb, pos: p, n: 22, sp: 2.5, up: 0.8, life: 0.9, g: 1.8, col: GOLD, grav: 1.5, rad: 0.4 }); }
  SPB.push({ t: T.DROP, pos: treadAt(S0).add(V3(0, 0.8, 0)), n: 300, sp: 4, up: 0.5, life: 1.2, g: 1.6, col: GOLD, grav: 1.6, rad: 0.5 });
  SPB.push({ t: T.CUT_D + 0.1, pos: V3(4.9, ROOF + 1.2, 0.3), n: 160, sp: 2.2, up: 0.4, life: 1.4, g: 1.4, col: GOLD, grav: 0.4, rad: 0.6 });
  buildSparks();
  return { SH: { drop: SH.drop, climb: CLIMB.length }, s0: S0, top: S_TOP, stopY: STOP_Y };
};
window.__ready = true;
