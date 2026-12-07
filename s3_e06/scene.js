// S3 E06 (ES) - "EL SEMÁFORO EN ROJO" (APURO vs RITMO) - temporada 3, 100% original
// Pantalla partida 50/50: la misma avenida nocturna lluviosa en dos carriles paralelos, vista lateral 3/4 avanzando
// hacia la derecha, con un medidor ENERGÍA en cada panel. Arriba (APURO, azul frío) acelera a fondo y clava los frenos
// en cada rojo: con cada frenazo salen despedidas esferas doradas de su depósito (100 -> 68 -> 34 -> 8 %), y se ahoga
// echando humo frente al 3.er rojo. Abajo (RITMO, kintsugi) va constante y llega a cada semáforo justo en verde.
// DROP 9.50 s: ola verde en cascada dorada al ritmo del beat y amanecer ámbar abajo; arriba se apaga (0 %).
// Three.js (dos avenidas, karts, semáforos, lluvia, esferas; 30 fps; dos pasadas con viewport) + stickmen 2D (12 fps).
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
scene.fog = new THREE.FogExp2(col("#0a0e18"), 0.02);
const PANEL_H = 860, STRIP = [860, 1060];
const camT = new THREE.PerspectiveCamera(50, W / PANEL_H, 0.05, 800), camB = new THREE.PerspectiveCamera(50, W / PANEL_H, 0.05, 800);
let camera = camT, PANEL_Y0 = 0;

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

// ---- texturas compartidas
function asphaltTex() {
  const [c, g] = canvas(1024, 512), r = mulberry32(3);
  g.fillStyle = '#26282e'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 40000; i++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(0,0,0,${0.25 * r()})` : `rgba(180,190,210,${0.08 * r()})`; g.fillRect(r() * 1024, r() * 512, 2, 2); }
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(10,12,16,${0.25 + 0.2 * r()})`; g.beginPath(); g.ellipse(r() * 1024, r() * 512, 30 + 80 * r(), 10 + 20 * r(), 0, 0, 7); g.fill(); }   // manchas mojadas
  return c;
}
function windowsTex(seed, lit) {
  const [c, g] = canvas(256, 512), r = mulberry32(seed);
  g.fillStyle = ['#2a2c34', '#34302c', '#2c3036', '#3a342e'][seed % 4]; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${0.12 * r()})`; g.fillRect(r() * 256, r() * 512, 3, 3); }
  for (let y = 18; y < 500; y += 44) for (let x = 14; x < 240; x += 40) {
    const on = r() < lit, warm = r() < 0.7;
    g.fillStyle = on ? (warm ? `rgb(255,${190 + 40 * r()},${110 + 60 * r()})` : `rgb(${170 + 40 * r()},${200 + 30 * r()},255)`) : '#14161c';
    g.fillRect(x, y, 24, 28);
    if (on && r() < 0.4) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x + 4 + 10 * r(), y + 8, 6, 20); }       // silueta
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x - 2, y + 28, 28, 3);
  }
  return c;
}
function signTex(txt, bg, fg, w = 512, h = 128) {
  const [c, g] = canvas(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
  g.font = `800 ${Math.round(h * 0.55)}px "DejaVu Sans", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const s = Math.min(1, (w - 40) / g.measureText(txt).width); g.save(); g.translate(w / 2, h / 2 + 4); g.scale(s, 1);
  g.shadowColor = fg; g.shadowBlur = 16; g.fillStyle = fg; g.fillText(txt, 0, 0); g.restore();
  return c;
}
function skyTex(stops) { const [c, g] = canvas(16, 512); const gr = g.createLinearGradient(0, 0, 0, 512); stops.forEach(([o, cc]) => gr.addColorStop(o, cc)); g.fillStyle = gr; g.fillRect(0, 0, 16, 512); return cvTex(c); }
const ASPH = asphaltTex();
const WIN = [0, 1, 2, 3, 4, 5].map((i) => cvTex(windowsTex(i + 1, 0.45)));
const SIGNS = [['FARMACIA', '#0e2a18', '#5aff8a'], ['CAFÉ 24 H', '#2a1408', '#ffb24a'], ['HOTEL', '#10142a', '#8ab0ff'], ['TALLER', '#2a0e0e', '#ff6a5a'], ['PANADERÍA', '#2a1a08', '#ffd27a'], ['CINE', '#1a0a24', '#e07aff']].map(([t, b, f]) => cvTex(signTex(t, b, f)));

// ------------------------------------------------------------------ avenida (una por carril/panel)
const OX = [0, 1000];                            // desplazamiento en x de cada carril (no se ven entre sí)
const ZL = 1.2;                                  // carril del kart
const LIGHTS_X = [13.6, 25.8, 38.0, 50.2, 62.4, 74.6, 86.8, 99.0, 111.2];
const ROAD = { x0: -40, x1: 420, z0: -4.2, z1: 3.2 };
const LANES = [];
function buildLane(k) {
  const g = new THREE.Group(); g.position.x = OX[k]; scene.add(g);
  const L = { g, lights: [], lamps: [], bulbs: [], winMats: [] };
  // asfalto mojado (reflectante)
  const aTex = cvTex(ASPH, [ (ROAD.x1 - ROAD.x0) / 8, 1 ]);
  const asph = new THREE.MeshStandardMaterial({ map: aTex, color: col('#b8bcc8'), roughness: 0.3, metalness: 0.12 });
  box(g, asph, ROAD.x0, ROAD.x1, -0.05, 0, ROAD.z0, ROAD.z1);
  const paint = stdM('#b4b4ae', { roughness: 0.45, metalness: 0.05 });
  for (let x = ROAD.x0; x < ROAD.x1; x += 4) box(g, paint, x, x + 2, 0, 0.004, -0.55, -0.45);           // línea discontinua
  box(g, stdM('#b89040', { roughness: 0.45 }), ROAD.x0, ROAD.x1, 0, 0.004, ROAD.z1 - 0.25, ROAD.z1 - 0.15);
  for (const lx of LIGHTS_X) { box(g, paint, lx - 1.5, lx - 1.1, 0, 0.005, -0.4, ROAD.z1 - 0.3); for (let z = -3.8; z < -0.7; z += 0.6) box(g, paint, lx + 1.0, lx + 2.6, 0, 0.005, z, z + 0.35); }   // línea de pare + paso de cebra
  // aceras con bordillo
  const walk = stdM('#5a5c62', { roughness: 0.5, metalness: 0.2 }), curb = stdM('#8a8c90', { roughness: 0.6 });
  box(g, walk, ROAD.x0, ROAD.x1, 0, 0.15, ROAD.z1, ROAD.z1 + 9);
  for (let x = ROAD.x0; x < ROAD.x1; x += 1.5) box(g, stdM('#4a4c52', { roughness: 0.55 }), x, x + 0.02, 0.15, 0.152, ROAD.z1 + 0.2, ROAD.z1 + 9);   // juntas de baldosa
  const bol = stdM('#1a1b20', { roughness: 0.4, metalness: 0.7 }), bolRing = stdM('#c89a48', { roughness: 0.3, metalness: 0.9 });
  for (let x = ROAD.x0 + 1; x < ROAD.x1; x += 3.2) { cyl(g, bol, x, 0.15, 0.62, ROAD.z1 + 0.55, 0.07, 0.06, 12); cyl(g, bolRing, x, 0.5, 0.54, ROAD.z1 + 0.55, 0.075, 0.075, 12); } box(g, curb, ROAD.x0, ROAD.x1, 0, 0.16, ROAD.z1, ROAD.z1 + 0.12);
  box(g, walk, ROAD.x0, ROAD.x1, 0, 0.15, -7.5, ROAD.z0); box(g, curb, ROAD.x0, ROAD.x1, 0, 0.16, ROAD.z0 - 0.12, ROAD.z0);
  // edificios con ventanas encendidas y letreros (se leen de izquierda a derecha: caras hacia +z)
  const r = mulberry32(50 + k);
  let x = ROAD.x0;
  while (x < ROAD.x1) {
    const w = 6 + r() * 8, h = 5 + r() * 10, d = 6 + r() * 4, ti = Math.floor(r() * WIN.length);
    const m = new THREE.MeshStandardMaterial({ map: WIN[ti].clone(), roughness: 0.8, metalness: 0.1, emissive: col('#ffffff'), emissiveMap: WIN[ti], emissiveIntensity: 0.9 });
    m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.repeat.set(w / 6, h / 12); m.map.needsUpdate = true;
    m.emissiveMap = m.map; L.winMats.push(m);
    box(g, m, x, x + w - 0.3, 0.15, h, -7.6 - d, -7.6);
    box(g, stdM('#16181e'), x - 0.1, x + w - 0.2, h, h + 0.4, -7.7 - d, -7.5);                               // cornisa
    if (r() < 0.55) { const s = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), basic(col('#ffffff'), { map: SIGNS[Math.floor(r() * SIGNS.length)] })); s.position.set(x + w / 2, 3.2 + r() * 1.2, -7.5); g.add(s); }
    // toldo
    if (r() < 0.4) { const aw = box(g, stdM(['#6a1e1e', '#1e3a5a', '#5a4a1e'][Math.floor(r() * 3)]), x + 0.5, x + w - 0.8, 2.4, 2.5, -7.5, -6.6); aw.rotation.x = -0.25; }
    x += w + (r() < 0.3 ? 2.5 : 0);                                                              // callejones
  }
  // segunda fila de torres más altas al fondo
  for (let xx = ROAD.x0; xx < ROAD.x1; xx += 12 + r() * 10) { const h = 14 + r() * 22; const m = new THREE.MeshStandardMaterial({ map: WIN[Math.floor(r() * 6)], emissiveMap: WIN[Math.floor(r() * 6)], emissive: col('#ffffff'), emissiveIntensity: 0.6, roughness: 0.9 }); L.winMats.push(m); box(g, m, xx, xx + 8, 0, h, -46, -38); }
  // farolas (lado lejano) con brazo sobre la calzada
  const iron = stdM('#2a2c32', { roughness: 0.4, metalness: 0.8 });
  for (let lx = ROAD.x0 + 5; lx < ROAD.x1; lx += 11) {
    cyl(g, iron, lx, 0.15, 6.0, -4.7, 0.08, 0.06);
    rod(g, iron, V3(lx, 5.9, -4.7), V3(lx, 6.1, -2.6), 0.04);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), basic(col('#ffe2b0'))); b.position.set(lx, 5.95, -2.6); g.add(b); L.lamps.push(b);
  }
  // señales viales
  for (const [sx, txt, bg, fg] of [[6, '50', '#ffffff', '#c02020'], [44, 'CEDA', '#ffffff', '#c02020'], [80, '50', '#ffffff', '#c02020']]) {
    cyl(g, iron, sx, 0.15, 2.6, ROAD.z1 + 1.2, 0.035);
    const c = canvas(256, 256)[0], q = c.getContext('2d'); q.fillStyle = bg; q.beginPath(); q.arc(128, 128, 120, 0, 7); q.fill(); q.lineWidth = 26; q.strokeStyle = fg; q.stroke();
    q.fillStyle = '#111'; q.font = `800 ${txt.length > 2 ? 56 : 110}px "DejaVu Sans", sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, 128, 134);
    const s = new THREE.Mesh(new THREE.CircleGeometry(0.32, 32), basic(col('#ffffff'), { map: cvTex(c), toneMapped: true })); s.position.set(sx, 2.75, ROAD.z1 + 1.24); g.add(s);
  }
  // semáforos 3D: poste en la acera lejana, brazo sobre la calzada, cabezal (3/4 hacia la cámara) + cabezal lateral
  const headMat = stdM('#16171a', { roughness: 0.5, metalness: 0.5 });
  LIGHTS_X.forEach((lx) => {
    const poleX = lx + 0.4;
    cyl(g, iron, poleX, 0.15, 4.75, -4.5, 0.11, 0.09);
    rod(g, iron, V3(poleX, 4.6, -4.5), V3(poleX, 4.6, 0.6), 0.06);
    rod(g, iron, V3(poleX, 4.6, 0.3), V3(poleX, 4.15, 0.3), 0.03);
    const mk = (pos, ry, s) => {
      const hg = new THREE.Group(); hg.position.copy(pos); hg.rotation.y = ry; hg.scale.setScalar(s); g.add(hg);
      box(hg, headMat, -0.18, 0.18, -0.55, 0.55, -0.14, 0.14);
      const lens = ['#ff2a1a', '#ffb020', '#3aff7a'].map((cc, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), new THREE.MeshStandardMaterial({ color: col('#101010'), emissive: col(cc), emissiveIntensity: 0, roughness: 0.3, toneMapped: false })); m.position.set(0, 0.34 - i * 0.34, 0.145); hg.add(m);
        const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 16, 1, true, 0, Math.PI), headMat); visor.rotation.x = Math.PI / 2; visor.rotation.y = Math.PI; visor.position.set(0, 0.36 - i * 0.34, 0.2); hg.add(visor); return m; });
      return lens;
    };
    const A = mk(V3(poleX, 3.6, 0.3), -0.85, 1.0), B = mk(V3(poleX - 0.05, 2.75, -4.32), -0.3, 1.35);
    L.lights.push({ x: lx, lens: [A, B], top: V3(OX[k] + poleX, 3.6, 0.3), side: V3(OX[k] + poleX - 0.05, 2.75, -4.32) });   // en coordenadas de mundo
  });
  // cielo (noche / amanecer), horizonte al fondo de la avenida (+x)
  const night = new THREE.Mesh(new THREE.PlaneGeometry(1400, 300), new THREE.MeshBasicMaterial({ map: skyTex([[0, '#05070e'], [0.6, '#121a2c'], [1, '#2a344a']]), fog: false, toneMapped: false })); night.position.set(200, 60, -120); g.add(night);
  const dawn = new THREE.Mesh(new THREE.PlaneGeometry(1400, 300), new THREE.MeshBasicMaterial({ map: skyTex([[0, '#2a2a4a'], [0.45, '#a8607a'], [0.75, '#ffb070'], [1, '#ffe2a8']]), fog: false, toneMapped: false, transparent: true, opacity: 0, depthWrite: false })); dawn.position.set(200, 60, -119); g.add(dawn);
  L.dawn = dawn;
  LANES.push(L);
  return L;
}
buildLane(0); buildLane(1);

// ------------------------------------------------------------------ kart (vehículo ligero) con depósito de energía
const SPH_N = 24, SPH_R = 0.062, SPH_GEO = new THREE.SphereGeometry(SPH_R, 14, 10);
function buildKart(k) {
  const g = new THREE.Group(); scene.add(g);
  const paint = k === 0 ? stdM('#3a5a8a', { roughness: 0.3, metalness: 0.7 }) : stdM('#2a221c', { roughness: 0.35, metalness: 0.6 });
  const dark = stdM('#121316', { roughness: 0.6, metalness: 0.4 }), trim = k === 0 ? stdM('#9ab4d8', { metalness: 0.9, roughness: 0.2 }) : stdM('#d8a040', { metalness: 1, roughness: 0.25, emissive: col('#ffb040'), emissiveIntensity: 0.25 });
  const body = new THREE.Group(); g.add(body);
  box(body, dark, -0.95, 0.95, 0.14, 0.2, -0.45, 0.45);                       // piso
  for (const s of [-1, 1]) box(body, paint, -0.95, 0.75, 0.2, 0.55, s * 0.48 - 0.03, s * 0.48 + 0.03);   // laterales
  box(body, paint, -0.95, -0.9, 0.2, 0.55, -0.48, 0.48);                    // trasera
  const nose = box(body, paint, 0.55, 0.98, 0.2, 0.42, -0.45, 0.45); nose.rotation.z = -0.12;
  box(body, trim, -0.95, 0.75, 0.55, 0.58, 0.47, 0.51);                     // moldura superior (oro abajo, plata arriba)
  box(body, trim, 0.0, 0.7, 0.3, 0.33, 0.51, 0.52);
  box(body, dark, -0.42, -0.32, 0.2, 0.95, -0.2, 0.2);                       // respaldo
  box(body, dark, -0.42, 0.05, 0.2, 0.42, -0.2, 0.2);                       // asiento
  rod(body, dark, V3(0.66, 0.42, 0), V3(0.44, 0.84, 0), 0.025);             // columna de dirección
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.026, 8, 24), trim); wheel.position.set(0.44, 0.85, 0); body.add(wheel);
  wheel.quaternion.setFromUnitVectors(V3(0, 0, 1), V3(-0.48, 0.88, 0).normalize());
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), basic(col('#fff4d8'))); head.position.set(0.97, 0.36, 0.3); body.add(head);
  const head2 = head.clone(); head2.position.z = -0.3; body.add(head2);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.06, 0.16), basic(col('#ff3020'))); tail.position.set(-0.96, 0.45, 0.3); body.add(tail);
  // depósito de cristal con esferas doradas
  const tankX = -0.62;
  cyl(body, dark, tankX, 0.2, 0.26, 0, 0.21);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.74, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: col(k === 0 ? '#b8d0f0' : '#ffe0b0'), transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  glass.position.set(tankX, 0.63, 0); glass.renderOrder = 5; body.add(glass);
  const lid = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.02, 8, 28), trim); lid.rotation.x = Math.PI / 2; lid.position.set(tankX, 1.0, 0); body.add(lid);
  const sph = [];
  for (let i = 0; i < SPH_N; i++) { const m = new THREE.Mesh(SPH_GEO, stdM('#ffc040', { roughness: 0.25, metalness: 0.6, emissive: col('#ffa020'), emissiveIntensity: 0.9 })); scene.add(m); sph.push(m); }
  const sphMat = sph[0].material;
  const slot = (i) => { const layer = Math.floor(i / 4), a = (i % 4) * Math.PI / 2 + layer * Math.PI / 4; return V3(tankX + Math.cos(a) * 0.1, 0.33 + layer * 0.105, Math.sin(a) * 0.1); };
  const wheels = [];
  for (const [wx, wz] of [[-0.65, -0.55], [-0.65, 0.55], [0.65, -0.55], [0.65, 0.55]]) {
    const w = new THREE.Group(); w.position.set(wx, 0.24, wz); g.add(w);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 24), dark); tire.rotation.x = Math.PI / 2; w.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.17, 6), trim); hub.rotation.x = Math.PI / 2; w.add(hub);
    for (let s = 0; s < 3; s++) { const sp = box(w, trim, -0.02, 0.02, -0.2, 0.2, wz > 0 ? 0.085 : -0.09, wz > 0 ? 0.09 : -0.085); sp.rotation.z = s * Math.PI / 3; }
    wheels.push(w);
  }
  // lado cercano (z+), morro y ruedas cercanas: se dibujan DESPUÉS del plano del piloto -> tapan sus piernas como un kart real
  const late = (m) => { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 1; m.renderOrder = 10; };
  body.children.forEach((m) => { if (m.isMesh && (m.position.z > 0.4 || m === nose)) late(m); });
  wheels.forEach((w) => { if (w.position.z > 0) w.children.forEach(late); });
  const light = new THREE.PointLight(col(k === 0 ? '#b8d0ff' : '#ffd090'), 4, 7, 1.4); light.position.set(1.6, 0.4, 0); g.add(light);
  return { g, body, wheels, sph, sphMat, slot, tankX, head, head2, tail, light, wheel, glass };
}
const KART = [buildKart(0), buildKart(1)];

// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#8a9cc4'), col('#141418'), 0.8); scene.add(hemi);
const backL = new THREE.DirectionalLight(col('#b8d0ff'), 1.6); backL.position.set(-6, 10, -12); scene.add(backL);   // contraluz azul hielo
const keyL = new THREE.DirectionalLight(col('#a8b8d8'), 0.7); keyL.position.set(2, 8, 12); scene.add(keyL);
const sunL = new THREE.DirectionalLight(col('#ffb070'), 0); sunL.position.set(40, 6, -10); scene.add(sunL);
const warmHemi = new THREE.HemisphereLight(col('#ffc890'), col('#4a3020'), 0); scene.add(warmHemi);
// luz de los semáforos sobre el asfalto mojado (una por panel, en el semáforo más cercano)
const SIG = [new THREE.PointLight(col('#ff3020'), 0, 14, 1.3), new THREE.PointLight(col('#ff3020'), 0, 14, 1.3)]; SIG.forEach((l) => scene.add(l));
const LAMPL = [0, 1].map(() => [0, 1, 2].map(() => { const l = new THREE.PointLight(col('#ffd8a0'), 6, 12, 1.5); scene.add(l); return l; }));

// ------------------------------------------------------------------ partículas
function points(n, size, map, order = 6, blend = THREE.AdditiveBlending) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending: blend, depthWrite: false, toneMapped: false, fog: false }));
  p.frustumCulled = false; p.renderOrder = order; scene.add(p); return p;
}
function seeds(n, s) { const r = mulberry32(s), a = []; for (let i = 0; i < n; i++) a.push({ a: r(), b: r(), c: r(), d: r(), e: r() }); return a; }
const RAIN_N = 1300;
const RAIN = [0, 1].map(() => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAIN_N * 6), 3)); const m = new THREE.LineBasicMaterial({ color: col('#a8c0e8'), transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, fog: false }); const l = new THREE.LineSegments(geo, m); l.frustumCulled = false; l.renderOrder = 7; scene.add(l); return l; });
const RAS = seeds(RAIN_N, 31);
// puntos con alfa y tamaño por vértice (humo / chispas doradas)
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
const SMOKE_N = 320, smokePts = softPoints(SMOKE_N, SOFT, 8, THREE.NormalBlending), SMS = seeds(SMOKE_N, 33);
const GOLD_N = 520, goldPts = softPoints(GOLD_N, DOT, 8, THREE.AdditiveBlending), GOS = seeds(GOLD_N, 37);
// reflejos de luces sobre el asfalto mojado: tiras planas alargadas hacia la cámara (ocluidas en profundidad)
const REFL_TEX = (() => { const [c, g] = canvas(64, 256); const r = mulberry32(9);
  for (let y = 0; y < 256; y++) { const v = Math.sin(Math.PI * y / 256) ** 0.7 * (0.65 + 0.35 * r()); const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${v})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, y, 64, 1); }
  return cvTex(c); })();
const REFL_GEO = new THREE.PlaneGeometry(1, 1); REFL_GEO.rotateX(-Math.PI / 2);
function reflStrip() { const m = new THREE.Mesh(REFL_GEO, new THREE.MeshBasicMaterial({ map: REFL_TEX, color: col('#ffffff'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); m.renderOrder = 3; scene.add(m); return m; }
const REFL = [0, 1].map(() => Array.from({ length: 16 }, reflStrip));
// estela kintsugi del carril de abajo
const trailC = (() => { const [c, g] = canvas(1024, 64); const gr = g.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, 'rgba(255,170,60,0)'); gr.addColorStop(0.7, 'rgba(255,180,80,0.35)'); gr.addColorStop(1, 'rgba(255,220,150,0.9)'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 64);
  const r = mulberry32(5); g.strokeStyle = 'rgba(255,240,200,0.8)'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); let x = 0, y = 32; g.moveTo(x, y); while (x < 1024) { x += 30 + 40 * r(); y = 32 + (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
  const vg = g.createLinearGradient(0, 0, 0, 64); return c; })();
const trail = new THREE.Mesh(new THREE.PlaneGeometry(14, 0.7), new THREE.MeshBasicMaterial({ map: cvTex(trailC), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
trail.rotation.x = -Math.PI / 2; trail.renderOrder = 4; scene.add(trail);

// ------------------------------------------------------------------ planos de personaje
function actorPlane(order, CW = 2048, SZ = 3.2) {
  const c = document.createElement('canvas'); c.width = c.height = CW;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = order; scene.add(m);
  return { c, g: c.getContext('2d'), tex, m, center: V3(0, 0, 0), CW, SZ, PXM: CW / SZ };
}
const PL = [actorPlane(9), actorPlane(9)];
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
let EV = null, SH = null, KICKS = [], CASC = [];
const T = { DROP: 9.5, END: 22, FREE: 16.5 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP - 0.03 ? pulseFrom(KICKS, t, 0.14) : 0);
const mix = mixP;
const X0 = 0.6, NOSE = 0.98, STOPL = 1.3;                         // la nariz se detiene justo antes de la línea de pare (lx - 1.3)
const STOPX = [LIGHTS_X[0] - STOPL - NOSE - 0.32, LIGHTS_X[1] - STOPL - NOSE - 0.32, LIGHTS_X[2] - STOPL - NOSE - 0.32];
let SEGS = [], VB = 3.7, GREEN = [[], []];
function buildMotion() {
  let x0 = X0; SEGS = [];
  EV.acc.forEach((a0, i) => {
    const b = EV.brake[i], st = i < 2 ? b + 0.4 : EV.stop3, Ta = b - a0, Tb = st - b, q = 0.7, D = STOPX[i] - x0;
    const vb = D / (Ta / (q + 1) + Tb / 2);
    SEGS.push({ a0, b, st, Ta, Tb, q, vb, x0, x1: STOPX[i] });
    x0 = STOPX[i];
  });
  // abajo: velocidad constante; la nariz cruza la línea de pare del semáforo 3 justo en el drop
  VB = (LIGHTS_X[2] - STOPL - NOSE - X0) / T.DROP;
  const cross = (i) => (LIGHTS_X[i] - STOPL - NOSE - X0) / VB;
  GREEN[0] = [EV.green[0], EV.green[1], 1e9, 1e9, 1e9, 1e9, 1e9, 1e9, 1e9];
  GREEN[1] = [cross(0) - 0.35, cross(1) - 0.3, T.DROP];
  for (let i = 3; i < LIGHTS_X.length; i++) GREEN[1].push(CASC[i - 2] ?? (CASC[CASC.length - 1] + 0.33 * (i - 1 - CASC.length)));
}
function topX(t) {
  let x = X0;
  for (const s of SEGS) {
    if (t < s.a0) return x;
    const accD = s.vb * s.Ta / (s.q + 1);
    if (t < s.b) { const u = (t - s.a0) / s.Ta; return s.x0 + accD * Math.pow(u, s.q + 1); }
    if (t < s.st) { const d = t - s.b; return s.x0 + accD + s.vb * d - 0.5 * (s.vb / s.Tb) * d * d; }
    x = s.x1;
  }
  const r = EV.restart;                                              // intento de arranque: tirón y se ahoga
  x += 0.16 * Math.sin(Math.PI * prog(t, r[0], r[0] + 0.32)) + 0.05 * Math.sin(Math.PI * prog(t, r[0] + 0.4, r[0] + 0.6));
  return x;
}
const botX = (t) => X0 + VB * t;
const velX = (f, t) => (f(t + 0.01) - f(t - 0.01)) / 0.02;
// tirones: frenazo = cabeceo hacia delante; acelerón = hacia atrás (oscilación amortiguada)
function brakeJolt(t) {
  let j = 0;
  for (const s of SEGS) {
    if (t >= s.b && t < s.st) j += smooth(prog(t, s.b, s.b + 0.12)) * 0.8;
    else if (t >= s.st) { const d = t - s.st; j += Math.exp(-d / 0.22) * Math.cos(d * 16) * 1.0 * (d < 1.2 ? 1 : 0); }
  }
  const r = EV.restart; if (t >= r[0] + 0.28) { const d = t - r[0] - 0.28; j += 0.7 * Math.exp(-d / 0.2) * Math.cos(d * 15) * (d < 1 ? 1 : 0); }
  return j;
}
function accelJolt(t) {
  let j = 0;
  for (const s of SEGS) if (t >= s.a0 && t < s.b) { const d = t - s.a0; j += Math.exp(-d / 0.25) * 0.9 + 0.25 * prog(t, s.a0, s.b); }
  const r = EV.restart; if (t >= r[0] && t < r[0] + 0.5) j += Math.exp(-(t - r[0]) / 0.15);
  return j;
}
const zigzag = (t) => { let z = 0; for (const s of SEGS) if (t >= s.a0 && t < s.b) z += 0.28 * Math.sin(Math.PI * 2 * (t - s.a0) / 0.9) * Math.sin(Math.PI * prog(t, s.a0, s.b)); return z; };
// estado del kart (posición, guiñada, cabeceo)
function kartState(k, t) {
  if (k === 0) {
    const x = topX(t), z = ZL + zigzag(t), dz = (zigzag(t + 0.01) - zigzag(t - 0.01)) / 0.02, vx = Math.max(0.5, velX(topX, t));
    const dead = t >= EV.dead, idle = !dead && t > 0.05;
    const shake = (t >= EV.stop3 && t < EV.dead + 0.3 ? 0.012 : 0) + (idle ? 0.004 : 0);
    return { x, z, yaw: clamp(-Math.atan2(dz, Math.max(vx, 4)) * 0.8, -0.16, 0.16), pitch: -0.07 * brakeJolt(t) + 0.035 * accelJolt(t), bob: shake * Math.sin(t * 63), dist: x };
  }
  const x = botX(t); return { x, z: ZL, yaw: 0, pitch: 0.004 * Math.sin(t * 5.3), bob: 0.004 * Math.sin(t * 7.1) * (t < T.DROP ? 1 : 0.5), dist: x };
}
function placeKart(k, t) {
  const K = KART[k], s = kartState(k, t);
  K.g.position.set(OX[k] + s.x, 0, s.z); K.g.rotation.y = s.yaw;
  K.body.rotation.z = s.pitch; K.body.position.y = s.bob + (s.pitch < 0 ? s.pitch * 0.6 : 0);
  for (const w of K.wheels) w.rotation.z = -s.dist / 0.24;
  K.g.updateMatrixWorld(true);
  return s;
}
// ------------------------------------------------------------------ esferas de energía
const EJECT = [8, 8, 6];
let SIMS = [];                                                     // trayectorias precalculadas (arriba)
const SIM_DT = 1 / 240;
function buildSpheres() {
  SIMS = [];
  const rest = [];
  const r = mulberry32(404);
  let idx = SPH_N - 1;
  EJECT.forEach((n, j) => {
    for (let m = 0; m < n; m++, idx--) {
      const te = EV.brake[j] + 0.03 + m * 0.035, t1 = te + 0.1;
      placeKart(0, t1);
      const exit = KART[0].body.localToWorld(V3(KART[0].tankX, 1.06, 0));
      const vcar = velX(topX, t1);
      let best = null;
      for (let tries = 0; tries < 400 && !best; tries++) {
        const side = (m + tries) % 2 ? 1 : -1;
        const v = V3(vcar * (0.55 + 0.25 * r()) + 0.4 + 1.6 * r(), 1.6 + 1.6 * r(), side * (side > 0 ? 1.4 + 1.6 * r() : 2.2 + 3.2 * r()));
        const p = exit.clone(), path = [];
        let ok = true, resting = false;
        for (let s = 0; s < 4.0 / SIM_DT; s++) {
          path.push(p.clone());
          const ts = t1 + s * SIM_DT;
          if (!resting) {
            v.y -= 9.8 * SIM_DT; p.addScaledVector(v, SIM_DT);
            if (p.y < SPH_R) { p.y = SPH_R; if (Math.abs(v.y) < 0.6) { v.y = 0; resting = true; } else { v.y = -v.y * 0.42; v.x *= 0.7; v.z *= 0.7; } }
          } else {
            const sp = Math.hypot(v.x, v.z); if (sp < 0.03) { v.set(0, 0, 0); } else { const f = Math.max(0, sp - 2.2 * SIM_DT) / sp; v.x *= f; v.z *= f; }
            p.x += v.x * SIM_DT; p.z += v.z * SIM_DT;
          }
          // sin atravesar el kart ni al piloto (en coordenadas del kart en ese instante)
          const ks = kartState(0, ts), lx = p.x - OX[0] - ks.x, lz = p.z - ks.z;
          if (s > 6 && lx > -1.05 && lx < 1.05 && Math.abs(lz) < 0.68 && p.y < 0.66) { ok = false; break; }
          if (lx > -0.45 && lx < 0.25 && Math.abs(lz) < 0.2 && p.y < 1.65 && p.y > 0.4 && s > 6) { ok = false; break; }
          if (p.z > 2.95 || p.z < -3.6) { ok = false; break; }
          if (resting && v.lengthSq() === 0) break;
        }
        if (!ok || !resting || v.lengthSq() > 0) continue;
        const fz = p.z;
        if (fz > ZL - 0.95 && fz < ZL + 0.95) continue;                    // fuera de la trayectoria del kart
        if (rest.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < SPH_R * 2.6)) continue;
        best = { idx, te, t1, path, rest: p.clone() };
      }
      if (!best) { const p = V3(OX[0] + STOPX[j] + 1.4 + 0.12 * m, SPH_R, ZL + 1.25 + 0.02 * m); best = { idx, te, t1, path: [p], rest: p }; }
      rest.push(best.rest); SIMS[idx] = best;
    }
  });
}
function slotWorld(K, i, t, sim) {
  return K.body.localToWorld(K.slot(i));
}
function updateSpheres(k, t, kp) {
  const K = KART[k];
  for (let i = 0; i < SPH_N; i++) {
    const m = K.sph[i], sim = k === 0 ? SIMS[i] : null, mat = m.material;
    if (sim && t >= sim.te) {
      if (t < sim.t1) {                                              // sube y sale por la boca del depósito
        const u = smooth(prog(t, sim.te, sim.t1)), a = K.body.localToWorld(K.slot(i)), b = K.body.localToWorld(V3(K.tankX, 1.06, 0));
        m.position.copy(a.lerp(b, u));
      } else {
        const s = Math.min(sim.path.length - 1, Math.floor((t - sim.t1) / SIM_DT));
        m.position.copy(sim.path[s]);
      }
      const land = sim.t1 + sim.path.length * SIM_DT;
      const cool = smooth(prog(t, land - 0.5, land + 2.5));
      mat.emissiveIntensity = lerp(1.2, 0.55, cool); mat.color.setRGB(lerp(1, 0.75, cool), lerp(0.75, 0.6, cool), lerp(0.25, 0.3, cool));
    } else {
      m.position.copy(K.body.localToWorld(K.slot(i)));
      if (k === 0) {
        const off = smooth(prog(t, EV.dead - 0.1, EV.dead + 0.5));
        mat.emissiveIntensity = lerp(0.9 + 0.3 * Math.sin(t * 9 + i), 0.05, off); mat.color.setRGB(lerp(1, 0.32, off), lerp(0.75, 0.32, off), lerp(0.25, 0.34, off));
      } else { mat.emissiveIntensity = 0.95 + 0.9 * kp + 0.15 * Math.sin(t * 3 + i * 0.7); mat.color.setRGB(1, 0.75, 0.25); }
    }
  }
}
function energy(t) {
  let e = 100;
  for (const [t0, v] of EV.energy) if (t >= t0) { const prev = e; e = lerp(prev, v, easeOut(prog(t, t0, t0 + 0.35))); }
  return e;
}

// ------------------------------------------------------------------ semáforos
function lightState(k, i, t) {
  const g = GREEN[k][i] ?? 1e9, s = smooth(prog(t, g, g + 0.06));
  return { r: 1 - s, a: 0, g: s, gold: k === 1 && i >= 2 ? 1 : 0, t0: g };
}
const RED = col('#ff2a1a'), GRN = col('#3aff7a'), GGOLD = col('#b8ff5a'), AMB = col('#ffb020');
function updateLights(k, t, kp) {
  const L = LANES[k];
  L.lights.forEach((Lt, i) => {
    const st = lightState(k, i, t), pop = t >= st.t0 && t < st.t0 + 0.6 ? Math.exp(-(t - st.t0) / 0.18) : 0;
    for (const lens of Lt.lens) {
      lens[0].material.emissiveIntensity = 0.08 + 1.6 * st.r;
      lens[1].material.emissiveIntensity = 0.08;
      lens[2].material.emissive.copy(st.gold ? GGOLD : GRN);
      lens[2].material.emissiveIntensity = 0.08 + (1.5 + 1 * pop) * st.g;
    }
  });
  const dead = k === 0 && t >= EV.dead ? smooth(prog(t, EV.dead, EV.dead + 0.25)) : 0;
  const flick = k === 0 && t >= EV.restart[0] && t < EV.dead ? 0.5 + 0.5 * Math.sin(t * 70) : 1;
  KART[k].head.material.color.setScalar(1).multiplyScalar(lerp(1, 0.08, dead) * flick);
  KART[k].head2.material.color.copy(KART[k].head.material.color);
  KART[k].tail.material.color.set('#ff3020').multiplyScalar(lerp(1, 0.1, dead));
  KART[k].light.intensity = 4 * (1 - dead) * flick;
}
// reflejos en el asfalto: semáforos (cabezal sobre la calzada), farolas cercanas y faros
function updateRefl(k, t, camPos) {
  const pool = REFL[k]; let n = 0;
  const strip = (lx, ly, lz, c, a, wid) => {
    if (n >= pool.length || a <= 0.01) return;
    const hc = Math.max(0.3, camPos.y), f = hc / (hc + ly), gx = camPos.x + (lx - camPos.x) * f, gz = camPos.z + (lz - camPos.z) * f;
    if (gz > ROAD.z1 - 0.1 || gz < ROAD.z0 + 0.1) return;
    const m = pool[n++], dx = lx - camPos.x, dz = lz - camPos.z, d = Math.hypot(dx, dz) * (1 - f);
    m.visible = true; m.position.set(gx, 0.012, gz); m.rotation.set(0, Math.atan2(dx, dz), 0);
    m.scale.set(wid, 1, Math.min(9, 0.8 + d * 0.9)); m.material.color.copy(c); m.material.opacity = a;
  };
  const L = LANES[k];
  L.lights.forEach((Lt, i) => {
    const st = lightState(k, i, t), p = Lt.top;
    if (Math.abs(p.x - camPos.x) > 60) return;
    strip(p.x, p.y, p.z, RED, 0.55 * st.r, 0.5);
    strip(p.x, p.y - 0.34, p.z, st.gold ? col('#ffd060') : GRN, 0.6 * st.g, 0.5);
  });
  const lamps = L.lamps.filter((b) => Math.abs(b.getWorldPosition(V3(0, 0, 0)).x - camPos.x - 8) < 22);
  for (const b of lamps.slice(0, 5)) { const p = b.getWorldPosition(V3(0, 0, 0)); strip(p.x, p.y, p.z, col('#ffcf90'), 0.28, 0.9); }
  const K = KART[k], h = K.head.getWorldPosition(V3(0, 0, 0)), on = K.light.intensity / 4;
  strip(h.x + 1.2, 0.36, h.z - 0.3, col('#ffe2b0'), 0.22 * on, 0.6);
  for (; n < pool.length; n++) pool[n].visible = false;
}

// ------------------------------------------------------------------ personajes
const PS = {
  drive: { lean: 12, head: -4, ua_l: 40, fa_l: 50, ua_r: 40, fa_r: 50, th_l: 80, sh_l: -100, th_r: 78, sh_r: -96 },
};
const HIP = V3(-0.15, 0.49, 0), GRIP = [V3(0.45, 0.88, 0.13), V3(0.45, 0.88, -0.13)], PEDAL = [V3(0.38, 0.28, 0.12), V3(0.36, 0.3, -0.12)], ASC = 0.8;
function topActor(t, tq) {
  const r = { fs: 1, hipMode: true, ik: [], leg: [], scale: ASC }, K = KART[0];
  const bj = brakeJolt(tq), aj = accelJolt(tq), dead = smooth(prog(tq, EV.dead, EV.dead + 0.6));
  let p = { ...PS.drive };
  p.lean = 22 + 34 * bj - 14 * aj; p.head = 8 + 30 * bj - 18 * aj;
  const waiting = SEGS.some((s, i) => tq >= s.st && tq < (EV.acc[i + 1] ?? 0)) || (tq >= EV.stop3 && tq < EV.restart[0]);
  if (waiting) { p.lean += 3 * Math.sin(tq * 24); p.head += 5 * Math.sin(tq * 24 + 1); }             // impaciente: tiembla en el sitio
  const slump = smooth(prog(tq, EV.stop3 + 0.5, 9.0)) * (1 - 0.6 * smooth(prog(tq, EV.restart[0] - 0.2, EV.restart[0]))) ;
  p.lean += 10 * slump; p.head += 18 * slump;
  p.lean += 16 * dead; p.head += 34 * dead;
  r.pose = p; r.anchor = K.body.localToWorld(HIP.clone());
  r.ik.push({ side: 'r', target: K.body.localToWorld(GRIP[0].clone()), amt: 1 - 0.85 * dead });
  r.ik.push({ side: 'l', target: K.body.localToWorld(GRIP[1].clone()), amt: 1 - 0.85 * dead });
  if (dead > 0) { p.ua_l = lerp(p.ua_l, 18, dead); p.fa_l = lerp(p.fa_l, 40, dead); p.ua_r = lerp(p.ua_r, 22, dead); p.fa_r = lerp(p.fa_r, 46, dead); }
  r.leg.push({ side: 'r', target: K.body.localToWorld(PEDAL[0].clone()), amt: 1 }, { side: 'l', target: K.body.localToWorld(PEDAL[1].clone()), amt: 1 });
  r.dark = 0.9; r.g = 0;
  return r;
}
function botActor(t, tq, kp) {
  const r = { fs: 1, hipMode: true, ik: [], leg: [], scale: ASC }, K = KART[1], post = tq >= T.DROP;
  const p = { ...PS.drive };
  p.lean = -4 + 1.5 * Math.sin(tq * 2 * Math.PI / 3.2); p.head = -4 + (post ? 9 * kp : 3 * Math.sin(tq * 2 * Math.PI / 0.95)) - (post ? 6 : 0);
  r.pose = p; r.anchor = K.body.localToWorld(HIP.clone());
  r.ik.push({ side: 'r', target: K.body.localToWorld(GRIP[0].clone()), amt: 1 });
  r.ik.push({ side: 'l', target: K.body.localToWorld(V3(0.08, 0.6, 0.0)), amt: 1 });               // mano relajada en el borde
  r.leg.push({ side: 'r', target: K.body.localToWorld(PEDAL[0].clone()), amt: 1 }, { side: 'l', target: K.body.localToWorld(PEDAL[1].clone()), amt: 1 });
  r.g = post ? 1.0 + 0.5 * kp : 0.7 + 0.15 * Math.sin(tq * 3);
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
function solveLeg(J, side, target, amt, k, f) {
  if (!target || amt <= 0) return;
  const a = SEG.thigh * k, b = SEG.shin * k, hp = J.hip;
  const dx = target[0] - hp[0], dy = target[1] - hp[1], d = Math.hypot(dx, dy);
  const dd = clamp(d, Math.abs(a - b) + 1, a + b - 0.5), ux = dx / (d || 1), uy = dy / (d || 1);
  const tx = hp[0] + ux * dd, ty = hp[1] + uy * dd, ang = Math.acos(clamp((a * a + dd * dd - b * b) / (2 * a * dd), -1, 1));
  const cand = [ang, -ang].map((g) => [hp[0] + a * (ux * Math.cos(g) - uy * Math.sin(g)), hp[1] + a * (ux * Math.sin(g) + uy * Math.cos(g))]);
  const [kx, ky] = cand[0][1] <= cand[1][1] ? cand[0] : cand[1];   // rodilla hacia arriba (sentado al volante)
  J['kn_' + side] = [lerp(J['kn_' + side][0], kx, amt), lerp(J['kn_' + side][1], ky, amt)];
  J['ft_' + side] = [lerp(J['ft_' + side][0], tx, amt), lerp(J['ft_' + side][1], ty, amt)];
}
function drawActor(pl, act, fr, seed, style) {
  const c0 = act.anchor.clone().add(V3(0, 0.45, 0)), dir = camera.position.clone().sub(c0).normalize();
  placePlane(pl, c0.add(dir.multiplyScalar(act.pull ?? 0.3)));
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  const dA = camera.position.distanceTo(act.anchor), dP = camera.position.distanceTo(pl.center);
  const kk = pl.PXM * MPU * (act.scale || 1) * (dP / Math.max(0.01, dA));
  const ik = (act.ik || []).filter((q) => q.amt > 0.001).map((q) => ({ side: q.side, amt: q.amt, target: toPl(pl, q.target) }));
  const legs = (act.leg || []).filter((q) => q.amt > 0.001).map((q) => ({ side: q.side, amt: q.amt, target: toPl(pl, q.target) }));
  const pre = (J) => { for (const q of legs) solveLeg(J, q.side, q.target, q.amt, kk, act.fs); };
  ctx.save();
  const J = drawStick(toPl(pl, act.anchor), kk, act.pose, { seed: seed + fr * 7, facing: act.fs, ik, anchorHip: true, cracks: act.g || 0, dark: act.dark || 0, pre, ...style });
  ctx.restore();
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  return J;
}
const face = (o) => (J, k, f) => {
  const hr = SEG.head * k, hx = J.head[0], hy = J.head[1], ink = o.ink || '#120904';
  ctx.save(); ctx.lineCap = 'round';
  ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(hx + f * hr * 0.42, hy - hr * 0.12, hr * 0.085, hr * (o.closed ? 0.03 : o.wide ? 0.16 : 0.12), 0, 0, Math.PI * 2); ctx.fill();
  if (o.brow) { ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.08; ctx.beginPath(); ctx.moveTo(hx + f * hr * 0.22, hy - hr * 0.44 + o.brow * hr * 0.02); ctx.lineTo(hx + f * hr * 0.62, hy - hr * 0.28 + o.brow * hr * 0.06); ctx.stroke(); }
  ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.09;
  const mx = hx + f * hr * 0.5, my = hy + hr * 0.36;
  if (o.grit) { ctx.beginPath(); ctx.moveTo(mx - f * hr * 0.2, my); ctx.lineTo(mx + f * hr * 0.2, my); ctx.stroke(); ctx.lineWidth = hr * 0.04; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(mx + f * i * hr * 0.08, my - hr * 0.05); ctx.lineTo(mx + f * i * hr * 0.08, my + hr * 0.05); ctx.stroke(); } }
  else { const sm = o.smile ?? 0, w = hr * 0.22, bend = hr * 0.16 * sm; ctx.beginPath(); ctx.moveTo(mx - f * w, my - bend * 0.2); ctx.quadraticCurveTo(mx, my + bend, mx + f * w, my - bend * 0.9); ctx.stroke(); }
  ctx.restore();
};

// ------------------------------------------------------------------ partículas: lluvia, humo, oro
function rainAt(k, t, camPos, amt) {
  const ln = RAIN[k], P = ln.geometry.attributes.position.array;
  ln.material.opacity = 0.38 * amt; ln.visible = amt > 0.01;
  for (let i = 0; i < RAIN_N; i++) {
    const s = RAS[i], fall = 11 + 4 * s.d, y = 9 - ((t * fall + s.c * 9) % 9);
    const x = camPos.x - 4 + s.a * 22 - y * 0.12, z = camPos.z - 1.2 - s.b * 11;
    const L = 0.28 + 0.2 * s.e;
    P[i * 6] = x; P[i * 6 + 1] = y; P[i * 6 + 2] = z; P[i * 6 + 3] = x + L * 0.12; P[i * 6 + 4] = y + L; P[i * 6 + 5] = z;
  }
  ln.geometry.attributes.position.needsUpdate = true;
}
const SMOKE_WIN = () => [[EV.brake[2] + 0.1, EV.stop3 + 0.45, 1.0], [EV.stop3 + 0.45, T.DROP + 0.6, 0.35], [EV.restart[0] + 0.15, EV.dead + 0.6, 1.0], [EV.dead + 0.6, T.END, 0.16]];
function smokeAt(t) {
  const life = 1.8, W0 = SMOKE_WIN();
  const K = KART[0], ex = K.body.localToWorld(V3(-1.0, 0.36, 0.3)), eng = K.body.localToWorld(V3(-0.62, 0.95, 0));
  for (let i = 0; i < SMOKE_N; i++) {
    const s = SMS[i], off = s.a * life, tb = Math.floor((t - off) / life) * life + off, age = t - tb;
    let w = 0; for (const [a, b, d] of W0) if (tb >= a && tb < b) w = d;
    if (w <= 0 || s.e > w) { smokePts.set(i, 0, -50, 0, [0, 0, 0], 0, 0); continue; }
    const src = s.d < 0.45 ? eng : ex, u = age / life;
    const x = src.x - 0.5 * u - 0.6 * u * s.b + 0.15 * Math.sin(age * 2 + s.c * 6), y = src.y + 0.9 * u + 0.4 * u * s.c, z = src.z + (s.c - 0.5) * 0.6 * u;
    const gcol = 0.32 + 0.18 * s.b;
    smokePts.set(i, x, y, z, [gcol, gcol * 1.03, gcol * 1.1], 0.42 * Math.sin(Math.PI * Math.min(1, u * 1.3)) * (1 - u), 0.18 + 0.5 * u);
  }
  smokePts.done();
}
function goldAt(t, kp, ctr) {
  const post = t >= T.DROP, K = KART[1], bx = K.g.position.x;
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i];
    if (i < 260) {                                                  // brasas que suben de la estela
      const life = 1.4, off = s.a * life, tb = Math.floor((t - off) / life) * life + off, age = t - tb, u = age / life;
      const x0 = OX[1] + botX(tb) - 1.0 - s.b * 2.5;
      smokePts && goldPts.set(i, x0 - 0.2 * u, 0.03 + (0.5 + 0.8 * s.c) * u, ZL + (s.d - 0.5) * 0.6, [1, 0.72 + 0.2 * s.e, 0.35], (0.55 + (post ? 0.4 : 0)) * Math.sin(Math.PI * u), 0.035 + 0.03 * s.e);
    } else {                                                        // ráfagas en cada semáforo que se abre en cascada
      const j = (i - 260) % 6, li = 2 + j, t0 = GREEN[1][li];
      const lt = LANES[1].lights[li], age = t - t0;
      if (!post || age < 0 || age > 1.6) { goldPts.set(i, 0, -50, 0, [0, 0, 0], 0, 0); continue; }
      const a = s.a * Math.PI * 2, el = (s.b - 0.3) * 1.6, sp = 1.2 + 2.2 * s.c, u = age / 1.6;
      const p = lt.top;
      goldPts.set(i, p.x + Math.cos(a) * Math.cos(el) * sp * age, p.y - 0.34 + Math.sin(el) * sp * age - 1.2 * age * age, p.z + Math.sin(a) * Math.cos(el) * sp * age, [1, 0.8, 0.4], 1.1 * (1 - u) ** 1.5, 0.05 + 0.04 * s.d);
    }
  }
  goldPts.done();
}

// ------------------------------------------------------------------ cámaras (lateral 3/4, nunca por detrás)
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
function followX(t) { let s = 0; for (let i = 0; i < 10; i++) s += topX(t - 0.2 * i / 9); return s / 10; }
const CAMS = [
  { A: { dx: -2.2, y: 1.25, z: 6.2, tx: 3.2, ty: 1.9, tz: -2.0, fov: 44, voff: -40 }, F: { dx: -1.9, y: 1.2, z: 6.4, tx: 3.4, ty: 1.85, tz: -1.8, fov: 44, voff: -40 } },
  { A: { dx: -2.4, y: 1.3, z: 6.7, tx: 3.4, ty: 1.95, tz: -2.0, fov: 46, voff: 150 }, F: { dx: -2.3, y: 1.25, z: 6.9, tx: 3.9, ty: 1.9, tz: -1.6, fov: 46, voff: 150 } },
];
function camAt(k, t) {
  const f = easeInOut(prog(t, T.FREE - 0.6, T.FREE + 1.2)), c = {}, C = CAMS[k];
  for (const key in C.A) c[key] = lerp(C.A[key], C.F[key], f);
  let x;
  if (k === 0) { x = followX(t); x += 0.16 * Math.max(0, t - T.FREE); }
  else x = botX(t);
  return { pos: V3(OX[k] + x + c.dx, c.y, c.z), tgt: V3(OX[k] + x + c.tx, c.ty, c.tz), fov: c.fov, voff: c.voff };
}
function applyCam(cam, c, t, k) {
  cam.position.copy(c.pos); cam.position.x += n1(t + k * 3) * 0.05; cam.position.y += n2(t + k * 3) * 0.04;
  if (k === 0) { let sh = 0; for (const s of SEGS) if (t >= s.st && t < s.st + 0.4) sh += 0.035 * Math.exp(-(t - s.st) / 0.1); cam.position.y += sh * Math.sin(t * 91); cam.position.x += sh * Math.cos(t * 77); }
  const punch = 0.008 * beatPulse(t) * (k === 1 ? 1 : 0.3);
  cam.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  cam.setViewOffset(W, PANEL_H, 0, c.voff, W, PANEL_H);
  cam.updateProjectionMatrix(); cam.lookAt(c.tgt); cam.updateMatrixWorld();
  const sc = PANEL_H / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
  smokePts.material.uniforms.scale.value = sc; goldPts.material.uniforms.scale.value = sc;
}

// ------------------------------------------------------------------ luces por panel
const DAWN = (t) => smooth(prog(t, T.DROP, T.DROP + 3.5));
function setLights(k, t, kp, camPos) {
  const d = k === 1 ? DAWN(t) : 0, gloom = k === 0 ? smooth(prog(t, EV.dead, EV.dead + 1.5)) : 0;
  hemi.intensity = lerp(0.75, 0.45, d) * (1 - 0.35 * gloom); hemi.color.set(k === 0 ? '#7f95c8' : '#8a9cc4');
  backL.intensity = lerp(1.7, 0.9, d); backL.color.set(k === 0 ? '#a8c8ff' : (d > 0.5 ? '#ffd6a0' : '#b8d0ff'));
  keyL.intensity = 0.6 * (1 - 0.3 * gloom);
  sunL.intensity = 2.4 * d; sunL.position.set(camPos.x + 40, 6, -10); sunL.target.position.set(camPos.x, 0, 0); sunL.target.updateMatrixWorld();
  warmHemi.intensity = 0.7 * d + (k === 1 ? 0.12 * kp : 0);
  scene.fog.color.set(k === 0 ? '#0a0e18' : '#0a0e18').lerp(col('#4a3428'), d);
  // luz de semáforo más cercano delante de la cámara
  const L = LANES[k]; let best = null;
  L.lights.forEach((Lt, i) => { const dx = Lt.top.x - camPos.x; if (dx > 0 && (best === null || dx < L.lights[best].top.x - camPos.x)) best = i; });
  if (best !== null) { const st = lightState(k, best, t), p = L.lights[best].top; SIG[k].position.set(p.x - 0.3, p.y - 0.5, p.z + 0.4); SIG[k].color.copy(st.g > 0.5 ? (st.gold ? col('#d8ff70') : GRN) : RED); SIG[k].intensity = 4.5; }
  SIG[1 - k].intensity = 0;
  // farolas
  const lamps = L.lamps.map((b) => b.getWorldPosition(V3(0, 0, 0))).filter((p) => p.x > camPos.x - 6).slice(0, 3);
  LAMPL[k].forEach((l, i) => { const p = lamps[i]; if (p) { l.position.set(p.x, p.y - 0.25, p.z); l.intensity = 7 * (1 - 0.5 * d); } });
  LAMPL[1 - k].forEach((l) => { l.intensity = 0; });
}
function setVis(k) {
  LANES.forEach((L, i) => { L.g.visible = i === k; });
  KART.forEach((K, i) => { K.g.visible = i === k; K.sph.forEach((m) => { m.visible = i === k; }); });
  PL[0].m.visible = k === 0; PL[1].m.visible = k === 1;
  RAIN[0].visible = RAIN[0].visible && k === 0; RAIN[1].visible = RAIN[1].visible && k === 1;
  smokePts.visible = k === 0; goldPts.visible = k === 1; trail.visible = k === 1;
  REFL[0].forEach((m) => { m.visible = m.visible && k === 0; }); REFL[1].forEach((m) => { m.visible = m.visible && k === 1; });
}
function glPass(k) {
  const y = k === 0 ? H - PANEL_H : 0;
  renderer.setScissorTest(true); renderer.setViewport(0, y, W, PANEL_H); renderer.setScissor(0, y, W, PANEL_H);
  renderer.render(scene, k === 0 ? camT : camB);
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
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LABEL_BOXES = [];
// medidor ENERGÍA: 24 esferas (las mismas del depósito) + porcentaje
function hud(name, x, y, e, spheres, rgb, a, t, drop) {
  if (a <= 0.01) return;
  const w = 440, h = 104;
  const cx = clamp(x, SAFE.left, W - SAFE.right - w), cy = clamp(y, SAFE.top, H - SAFE.bottom - h);
  LABEL_BOXES.push({ txt: name, x0: cx, x1: cx + w, y0: cy, y1: cy + h });
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(5,6,10,0.78)'; rrect(ctx, cx, cy, w, h, 20); ctx.fill();
  ctx.strokeStyle = `rgba(${rgb},0.85)`; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = `800 30px ${FONT}`; ctx.letterSpacing = '3px'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.shadowColor = `rgba(${rgb},0.8)`; ctx.shadowBlur = 12; ctx.fillStyle = `rgb(${rgb})`; ctx.fillText(name, cx + 22, cy + 30);
  ctx.font = `700 22px ${FONT}`; ctx.letterSpacing = '2px'; ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(235,235,240,0.82)';
  const nw = ctx.measureText(name).width; ctx.font = `800 30px ${FONT}`; const nw2 = ctx.measureText(name).width;
  ctx.font = `700 22px ${FONT}`; ctx.fillText('ENERGÍA', cx + 22 + nw2 + 18, cy + 31);
  const pct = Math.round(e), low = e < 40;
  ctx.font = `900 36px ${FONT}`; ctx.textAlign = 'right'; ctx.letterSpacing = '1px';
  ctx.fillStyle = low ? (e < 10 ? '#ff4a3a' : '#ff9a4a') : '#ffd27a'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10 + 14 * drop;
  ctx.fillText(`${pct}%`, cx + w - 20, cy + 32);
  ctx.shadowBlur = 0;
  for (let i = 0; i < SPH_N; i++) {
    const sx = cx + 30 + i * 16.5, sy = cy + 74, on = spheres[i];
    ctx.beginPath(); ctx.arc(sx, sy, 6.2, 0, Math.PI * 2);
    if (on > 0.01) { ctx.fillStyle = `rgba(255,${190 + 30 * on},${80 + 40 * on},${0.25 + 0.75 * on})`; ctx.shadowColor = 'rgba(255,180,60,0.9)'; ctx.shadowBlur = 8 * on; ctx.fill(); ctx.shadowBlur = 0; }
    else { ctx.strokeStyle = 'rgba(140,150,170,0.45)'; ctx.lineWidth = 2; ctx.stroke(); }
  }
  ctx.restore();
}
// mini mapa de la avenida en la franja: dos carriles, semáforos y quién va delante
function drawStrip(t, kp, aMap) {
  const [y0, y1] = STRIP;
  ctx.save();
  const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#05070c'); g.addColorStop(0.5, '#0b0c12'); g.addColorStop(1, '#070604');
  ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0);
  ctx.shadowBlur = 10; ctx.shadowColor = 'rgba(140,190,255,0.9)'; ctx.fillStyle = 'rgba(150,195,255,0.95)'; ctx.fillRect(0, y0, W, 3);
  ctx.shadowColor = 'rgba(255,190,100,0.9)'; ctx.shadowBlur = 10 + 14 * kp; ctx.fillStyle = 'rgba(255,200,120,0.95)'; ctx.fillRect(0, y1 - 3, W, 3);
  ctx.restore();
  if (aMap <= 0.01) return;
  ctx.save(); ctx.globalAlpha = aMap;
  const xa = SAFE.left + 40, xb = W - SAFE.right - 40, M = 90, px = (m) => lerp(xa, xb, clamp(m / M));
  const rows = [[y0 + 66, 0, '150,195,255'], [y0 + 134, 1, '255,206,120']];
  for (const [y, k, rgb] of rows) {
    ctx.strokeStyle = `rgba(${rgb},0.35)`; ctx.lineWidth = 4; ctx.setLineDash([14, 10]); ctx.beginPath(); ctx.moveTo(xa, y); ctx.lineTo(xb, y); ctx.stroke(); ctx.setLineDash([]);
    LIGHTS_X.forEach((lx, i) => { if (lx > M) return; const st = lightState(k, i, t), x = px(lx - STOPL);
      ctx.fillStyle = st.g > 0.5 ? (st.gold ? '#d8ff70' : '#3aff7a') : '#ff3a2a'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
      ctx.fillRect(x - 3, y - 18, 6, 36); });
    ctx.shadowBlur = 0;
    // trazo recorrido
    const xc = k === 0 ? topX(t) + NOSE : botX(t) + NOSE;
    if (k === 1) { const gr = ctx.createLinearGradient(xa, 0, px(xc), 0); gr.addColorStop(0, 'rgba(255,190,90,0.05)'); gr.addColorStop(1, 'rgba(255,200,110,0.9)'); ctx.strokeStyle = gr; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(xa, y); ctx.lineTo(px(xc), y); ctx.stroke(); }
    else { ctx.strokeStyle = 'rgba(150,195,255,0.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(xa, y); ctx.lineTo(px(xc), y); ctx.stroke(); }
    const dead = k === 0 && t >= EV.dead;
    ctx.fillStyle = dead ? '#5a6478' : `rgb(${rgb})`; ctx.shadowColor = `rgba(${rgb},1)`; ctx.shadowBlur = dead ? 0 : 16 + (k ? 12 * kp : 0);
    ctx.beginPath(); ctx.arc(px(xc), y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}
const coldRim = { col: 'rgba(170,212,255,0.95)', dx: -1.5, dy: -1.6, wid: 1.9, blur: 5, a: 1 };
const goldRim = (dx) => ({ col: 'rgba(255,208,130,0.95)', dx, dy: -1.4, wid: 2.0, blur: 7, a: 1 });

// ------------------------------------------------------------------ render
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t), post = t >= T.DROP;
  LABEL_BOXES.length = 0;
  const scr = [{}, {}];
  // ================= arriba: APURO
  for (const k of [0, 1]) {
    usePanel(k);
    const sK = placeKart(k, t);
    const c = camAt(k, t);
    applyCam(k ? camB : camT, c, t, k);
    setLights(k, t, kp, c.pos.clone());
    updateLights(k, t, kp); updateSpheres(k, t, kp);
    updateRefl(k, t, camera.position);
    rainAt(k, t, camera.position, k === 0 ? 1 : 1 - DAWN(t) * 0.92);
    LANES[k].dawn.material.opacity = k === 1 ? DAWN(t) : 0;
    LANES[k].winMats.forEach((m) => { m.emissiveIntensity = k === 0 ? 0.8 : lerp(0.85, 0.4, DAWN(t)); });
    if (k === 0) smokeAt(t);
    else { goldAt(t, kp); const bx = KART[1].g.position.x; trail.position.set(bx - 7.9, 0.014, ZL); trail.material.opacity = 0.75 + 0.25 * kp; }
    setVis(k);
    if (k === 0) {
      const A = topActor(t, tq), dead = t >= EV.dead, brow = 1 + 1.5 * brakeJolt(tq);
      drawActor(PL[0], A, fr, 3, { color: '#d4dcec', back: '#9aa4b8', ink: '#0b0e16', glow: 'rgba(120,170,255,0.45)', rim: coldRim, post: face({ ink: '#0b0e16', grit: !dead && tq < 9.6, brow: dead ? -1 : brow, closed: dead, smile: dead ? -0.8 : -0.4 }) });
    } else {
      const B = botActor(t, tq, beatPulse(tq));
      drawActor(PL[1], B, fr, 1, { rim: post ? goldRim(1.6) : goldRim(-1.2), glow: post ? 'rgba(255,190,100,0.5)' : 'rgba(255,180,90,0.32)', post: face({ smile: post ? 1 : 0.6 }) });
    }
    glPass(k);
    // posiciones de pantalla para halos 2D
    const L = LANES[k];
    scr[k].lights = L.lights.map((Lt, i) => { const st = lightState(k, i, t); return { st, a: S(Lt.top.clone().add(V3(0, 0.34, 0.05))), b: S(Lt.side.clone().add(V3(0, 0.3, 0.05))), ag: S(Lt.top.clone().add(V3(0, -0.34, 0.05))), bg: S(Lt.side.clone().add(V3(0, -0.27, 0.05))), i }; });
    scr[k].lamps = L.lamps.map((b) => S(b.getWorldPosition(V3(0, 0, 0))));
    scr[k].head = S(KART[k].head.getWorldPosition(V3(0, 0, 0)));
    scr[k].tail = S(KART[k].tail.getWorldPosition(V3(0, 0, 0)));
    scr[k].tank = S(KART[k].body.localToWorld(V3(KART[k].tankX, 0.6, 0)));
    scr[k].sun = S(LW(k, c.pos.x - OX[k] + 160, 9, -100));
    scr[k].kart = S(KART[k].g.position.clone().add(V3(0, 0.8, 0))); scr[k].cam = camera.position.toArray().map((v) => +v.toFixed(2)); scr[k].kx = KART[k].g.position.toArray();
  window.__scr = scr;
  }
  renderer.setScissorTest(false);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  const lightHalos = (k) => {
    for (const q of scr[k].lights) {
      for (const [p, pg, s] of [[q.a, q.ag, 1], [q.b, q.bg, 0.8]]) {
        if (p[2] > 1 || p[2] < -1) continue;
        const pop = q.st.t0 <= t && t < q.st.t0 + 0.7 ? Math.exp(-(t - q.st.t0) / 0.2) : 0;
        halo(p[0], p[1], 75 * s, '255,60,40', 0.6 * q.st.r); halo(p[0], p[1], 22 * s, '255,200,180', 0.6 * q.st.r);
        halo(pg[0], pg[1], (50 + 120 * pop) * s, q.st.gold ? '255,210,100' : '80,255,140', (0.5 + 0.6 * pop) * q.st.g);
      }
    }
  };
  // ---- arriba
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, PANEL_H); ctx.clip();
  for (const p of scr[0].lamps) if (p[2] < 1 && p[1] > -50 && p[1] < PANEL_H) halo(p[0], p[1], 70, '255,214,150', 0.35);
  lightHalos(0);
  if (t < EV.dead) { halo(scr[0].head[0], scr[0].head[1], 60, '220,235,255', 0.35); }
  const e0 = energy(t);
  halo(scr[0].tank[0], scr[0].tank[1], 60, '255,180,70', 0.25 * e0 / 100);
  const gloom = smooth(prog(t, EV.dead, EV.dead + 1.5));
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(${[lerp(184, 150, gloom), lerp(202, 170, gloom), lerp(240, 225, gloom)].map(Math.round).join(',')})`; ctx.fillRect(0, 0, W, PANEL_H);
  ctx.globalCompositeOperation = 'source-over';
  vignetteP(0, PANEL_H, 0.55 + 0.2 * gloom, '2,3,8');
  ctx.restore();
  // ---- abajo
  ctx.save(); ctx.beginPath(); ctx.rect(0, STRIP[1], W, PANEL_H); ctx.clip();
  const dw = DAWN(t);
  if (dw > 0) { halo(scr[1].sun[0], scr[1].sun[1], 700, '255,170,90', 0.45 * dw); halo(scr[1].sun[0], scr[1].sun[1], 220, '255,230,170', 0.5 * dw); }
  for (const p of scr[1].lamps) if (p[2] < 1) halo(p[0], p[1], 70, '255,214,150', 0.35 * (1 - 0.5 * dw));
  lightHalos(1);
  halo(scr[1].head[0], scr[1].head[1], 60, '255,235,200', 0.35);
  halo(scr[1].tank[0], scr[1].tank[1], 70 + 30 * kp, '255,180,70', 0.3 + 0.3 * kp);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = `rgb(${[lerp(222, 255, dw), lerp(214, 226, dw), lerp(214, 186, dw)].map(Math.round).join(',')})`; ctx.fillRect(0, STRIP[1], W, PANEL_H);
  ctx.globalCompositeOperation = 'source-over';
  const df = post ? Math.exp(-(t - T.DROP) / 0.35) : 0;
  if (df > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,206,130,${0.45 * df})`; ctx.fillRect(0, STRIP[1], W, PANEL_H); ctx.restore(); }
  vignetteP(STRIP[1], PANEL_H, post ? 0.4 : 0.55);
  ctx.restore();
  // ---- franja + mapa
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.14)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.14));
  drawStrip(t, kp, 1 - smooth(prog(t, SH.txt1 - 0.3, SH.txt1)));
  // ---- medidores de energía (uno por panel)
  const sphT = Array.from({ length: SPH_N }, (_, i) => { const s = SIMS[i]; if (s && t >= s.te) return 0; return t >= EV.dead ? 1 - smooth(prog(t, EV.dead - 0.1, EV.dead + 0.5)) : 1; });
  const drop0 = EV.energy.reduce((m, [t0]) => Math.max(m, t >= t0 && t < t0 + 0.5 ? Math.exp(-(t - t0) / 0.15) : 0), 0);
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 4.55, 4.8)));
  hud('APURO', SAFE.left, SAFE.top + 6, e0, sphT, '150,195,255', 1, t, drop0);
  hud('RITMO', SAFE.left, STRIP[1] + 26, 100, Array(SPH_N).fill(1), '255,206,120', 1 - 0.0 * a1, t, kp);
  // pérdida flotante
  EV.energy.slice(1).forEach(([t0, v], i) => {
    const prev = EV.energy[i][1], u = prog(t, t0, t0 + 1.1);
    if (u <= 0 || u >= 1) return;
    ctx.save(); ctx.globalAlpha = Math.sin(Math.PI * u); ctx.font = `900 40px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#ff6a4a'; ctx.shadowColor = '#ff3a2a'; ctx.shadowBlur = 14;
    ctx.fillText(`−${prev - v}%`, SAFE.left + 452, SAFE.top + 60 - 30 * u); ctx.restore();
  });
  // ---- textos (degradado oscuro detrás)
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.2, `rgba(4,4,6,${0.8 * a})`); g.addColorStop(0.8, `rgba(4,4,6,${0.8 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  band(300, 520, aIntro);
  caption('ACELERAR NO CAMBIA', 392, aIntro, '#e6eefb', 62);
  caption('LA LUZ ROJA.', 470, aIntro, '#ff6a52', 66);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  const aT1 = a1 * (1 - a2);
  band(STRIP[0] - 70, STRIP[1] + 70, Math.max(a1, a2));
  caption('LAS PRISAS TE VACÍAN', STRIP[0] + 84, aT1, '#e6eefb', 56, pop(SH.txt1));
  caption('EN CADA FRENO.', STRIP[0] + 154, aT1, '#9cc4ff', 56, pop(SH.txt1));
  caption('EL RITMO CONSTANTE', STRIP[0] + 84, a2, '#fff1d6', 56, pop(SH.txt2));
  caption('SIEMPRE LLEGA PRIMERO.', STRIP[0] + 154, a2, '#ffcf73', 56, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__labels = LABEL_BOXES.slice();
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop; T.FREE = EV.free;
  KICKS = SH.kicks.map((k) => k.t); CASC = SH.cascade;
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  buildMotion(); buildSpheres();
  return { SH: { drop: SH.drop, cascade: CASC } };
};
window.__ready = true;
