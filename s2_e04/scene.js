// S2 E04 (ES) - "LA PUERTA DEL ABURRIMIENTO" (DOPAMINA vs SILENCIO) - temporada 2, 100% original
// Pasillo con dos puertas: DOPAMINA (neón azul, íconos, una estampida de siluetas) y ABURRIMIENTO (gris, vacía).
// El stickman kintsugi niega con la cabeza y cruza solo la gris. Cuarto vacío con una silla: aguanta sin estímulos,
// 3 tics de reloj, nace una chispa. En el drop los muros se abren y se disuelven en un universo dorado de creatividad
// (engranajes, planos, constelaciones que brotan en cada bombo). Corte al cubículo azul claustrofóbico y regreso.
// Three.js (escenarios, estructuras, partículas, 30 fps) + stickmen 2D de tinta (12 fps) en planos 3D.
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
function marbleCanvas(seed, base, vein, size = 512) {
  const r = mulberry32(seed), c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, size, size);
  g.strokeStyle = vein; g.lineCap = 'round';
  for (let k = 0; k < 18; k++) {
    let x = r() * size, y = r() * size, a = r() * 6; g.lineWidth = 0.6 + r() * 1.8; g.globalAlpha = 0.25 + r() * 0.4; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 40; s++) { a += (r() - 0.5) * 0.6; x += Math.cos(a) * 12; y += Math.sin(a) * 12; g.lineTo(x, y); }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
scene.background = col('#020307');

// ================================================================== SET 1: el pasillo de las dos puertas
const DZ = -6.0;                                         // muro de las puertas
const DL = { x: -1.75, w: 2.6, h: 4.7 }, DR = { x: 1.9, w: 1.25, h: 2.55 };
const hall = new THREE.Group(); scene.add(hall);
const hallFloor = new THREE.MeshStandardMaterial({ map: marbleCanvas(3, '#1e2430', '#5f7090'), color: col('#9aa4b8'), roughness: 0.25, metalness: 0.55 });
hallFloor.map.repeat.set(4, 6);
{ const f = new THREE.Mesh(new THREE.PlaneGeometry(10, 20), hallFloor); f.rotation.x = -Math.PI / 2; f.position.set(0, 0, 3.5); hall.add(f); }
const hallStone = new THREE.MeshStandardMaterial({ map: grainCanvas(4, [64, 70, 84]), color: col('#8a93a8'), roughness: 0.85 });
hallStone.map.repeat.set(4, 4);
function box(grp, mat, x0, x1, y0, y1, z0, z1) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); grp.add(m); return m; }
const HW = 4.6, HH = 9;
box(hall, hallStone, -HW - 0.5, DL.x - DL.w / 2, 0, HH, DZ - 0.6, DZ);
box(hall, hallStone, DL.x + DL.w / 2, DR.x - DR.w / 2, 0, HH, DZ - 0.6, DZ);
box(hall, hallStone, DR.x + DR.w / 2, HW + 0.5, 0, HH, DZ - 0.6, DZ);
box(hall, hallStone, DL.x - DL.w / 2, DL.x + DL.w / 2, DL.h, HH, DZ - 0.6, DZ);
box(hall, hallStone, DR.x - DR.w / 2, DR.x + DR.w / 2, DR.h, HH, DZ - 0.6, DZ);
for (const sx of [-1, 1]) box(hall, hallStone, sx * HW - 0.25, sx * HW + 0.25, 0, HH, DZ, 13);
for (const sx of [-3.6, 3.6]) for (let z = DZ + 2.5; z < 10; z += 3.2) box(hall, hallStone, sx - 0.25, sx + 0.25, 0, HH, z - 0.3, z + 0.3);
// puerta DOPAMINA: portal de neón con luz azul intensa dentro
const neon = basic(col('#57b4ff').multiplyScalar(1.6));
const neon2 = basic(col('#c46bff').multiplyScalar(1.4));
for (const [x, y, w, h, m] of [[DL.x - DL.w / 2 - 0.08, DL.h / 2, 0.09, DL.h + 0.2, neon], [DL.x + DL.w / 2 + 0.08, DL.h / 2, 0.09, DL.h + 0.2, neon], [DL.x, DL.h + 0.1, DL.w + 0.25, 0.09, neon],
  [DL.x - DL.w / 2 - 0.3, DL.h / 2 + 0.3, 0.06, DL.h + 0.6, neon2], [DL.x + DL.w / 2 + 0.3, DL.h / 2 + 0.3, 0.06, DL.h + 0.6, neon2], [DL.x, DL.h + 0.6, DL.w + 0.7, 0.06, neon2]]) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), m); b.position.set(x, y, DZ + 0.08); hall.add(b);
}
const portalC = document.createElement('canvas'); portalC.width = 256; portalC.height = 512;
{ const g = portalC.getContext('2d'), gr = g.createRadialGradient(128, 300, 10, 128, 300, 340); gr.addColorStop(0, '#f0f8ff'); gr.addColorStop(0.3, '#6cc0ff'); gr.addColorStop(1, '#0a2a80'); g.fillStyle = gr; g.fillRect(0, 0, 256, 512); }
const portalTex = new THREE.CanvasTexture(portalC); portalTex.colorSpace = THREE.SRGBColorSpace;
const portal = new THREE.Mesh(new THREE.PlaneGeometry(DL.w, DL.h), basic(0xffffff, { map: portalTex })); portal.position.set(DL.x, DL.h / 2, DZ - 0.3); hall.add(portal);
// puerta ABURRIMIENTO: sencilla, gris carbón, filo hielo (regla 4)
const charcoal = new THREE.MeshStandardMaterial({ map: grainCanvas(14, [150, 154, 162], 256, 30), color: col('#c4c8d0'), roughness: 0.75 });
const grayPivot = new THREE.Group(); grayPivot.position.set(DR.x - DR.w / 2, 0, DZ - 0.1); hall.add(grayPivot);
{ const s = new THREE.Mesh(new THREE.BoxGeometry(DR.w - 0.02, DR.h - 0.02, 0.08), charcoal); s.position.set(DR.w / 2, DR.h / 2, 0); grayPivot.add(s);
  const k = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshStandardMaterial({ color: col('#8a8d94'), metalness: 0.9, roughness: 0.3 })); k.position.set(DR.w - 0.15, 1.05, 0.07); grayPivot.add(k); }
const iceLine = basic(col('#a8d0ff'));
for (const [x, y, w, h] of [[DR.x - DR.w / 2 - 0.03, DR.h / 2, 0.035, DR.h], [DR.x + DR.w / 2 + 0.03, DR.h / 2, 0.035, DR.h], [DR.x, DR.h + 0.03, DR.w + 0.1, 0.035]]) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), iceLine); b.position.set(x, y, DZ + 0.02); hall.add(b);
}
const grayInside = new THREE.Mesh(new THREE.PlaneGeometry(DR.w, DR.h), basic(col('#08090c'))); grayInside.position.set(DR.x, DR.h / 2, DZ - 0.5); hall.add(grayInside);
// íconos flotantes (corazones, play, campanas, burbujas, 99+)
function iconTex(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.shadowColor = kind === 'heart' ? '#ff4d7a' : '#58b8ff'; g.shadowBlur = 18; g.fillStyle = kind === 'heart' ? '#ff5a86' : (kind === 'badge' ? '#ff3b4f' : '#7cc8ff');
  g.beginPath();
  if (kind === 'heart') { g.moveTo(64, 100); g.bezierCurveTo(10, 60, 24, 18, 64, 42); g.bezierCurveTo(104, 18, 118, 60, 64, 100); }
  else if (kind === 'play') { g.roundRect(18, 30, 92, 68, 16); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(54, 46); g.lineTo(82, 64); g.lineTo(54, 82); }
  else if (kind === 'bell') { g.moveTo(64, 22); g.bezierCurveTo(30, 26, 38, 70, 24, 88); g.lineTo(104, 88); g.bezierCurveTo(90, 70, 98, 26, 64, 22); g.moveTo(74, 96); g.arc(64, 96, 10, 0, Math.PI); }
  else if (kind === 'chat') { g.roundRect(16, 24, 96, 62, 20); g.moveTo(40, 84); g.lineTo(30, 106); g.lineTo(60, 86); }
  else { g.arc(64, 64, 44, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ffffff'; g.font = '900 40px "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('99+', 64, 66); }
  g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const ICON_KINDS = ['heart', 'play', 'bell', 'chat', 'badge'];
const ICON_MATS = ICON_KINDS.map((k) => new THREE.SpriteMaterial({ map: iconTex(k), transparent: true, depthWrite: false, toneMapped: false, fog: false }));
const ICONS = [];
{ const r = mulberry32(61); for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(ICON_MATS[i % 5]); s.userData = { x: DL.x + (r() - 0.5) * 4.2, y: 0.9 + r() * 4.6, z: DZ + 0.4 + r() * 2.5, ph: r() * 6.28, sp: 0.5 + r(), sc: 0.4 + r() * 0.35 }; hall.add(s); ICONS.push(s); } }
// estampida de siluetas (sprites con ciclo de carrera dibujado con el mismo motor de tinta)
const RUN_MATS = [], RUNNERS = [];
const RUN_N = 170;

// ================================================================== SET 2: el cuarto vacío + el universo dorado
const RC = V3(0, 0, -40);
const ROOM = { hw: 2.4, h: 3.2 };
const room = new THREE.Group(); room.position.copy(RC); scene.add(room);
const concrete = new THREE.MeshStandardMaterial({ map: grainCanvas(21, [118, 120, 126], 256, 26), color: col('#a4a8b2'), roughness: 0.92, transparent: true });
concrete.map.repeat.set(2, 2);
const roomFloor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.hw * 2, ROOM.hw * 2), new THREE.MeshStandardMaterial({ map: grainCanvas(22, [84, 86, 92], 256, 20), color: col('#9da2ac'), roughness: 0.8, transparent: true }));
roomFloor.rotation.x = -Math.PI / 2; room.add(roomFloor);
const WALLS = [];
for (let i = 0; i < 4; i++) {                                  // pivote en la base de cada muro, giran hacia afuera
  const a = i * Math.PI / 2, pv = new THREE.Group(); pv.rotation.y = a; room.add(pv);
  const hinge = new THREE.Group(); hinge.position.set(0, 0, -ROOM.hw); pv.add(hinge);
  const m = new THREE.Mesh(new THREE.BoxGeometry(ROOM.hw * 2, ROOM.h, 0.12), concrete); m.position.set(0, ROOM.h / 2, -0.06); hinge.add(m);
  for (const [x, y, w, h] of [[-ROOM.hw + 0.02, ROOM.h / 2, 0.03, ROOM.h], [ROOM.hw - 0.02, ROOM.h / 2, 0.03, ROOM.h], [0, ROOM.h - 0.02, ROOM.hw * 2, 0.03], [0, 0.02, ROOM.hw * 2, 0.03]]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), iceLine); e.position.set(x, y, 0.01); hinge.add(e);   // filo hielo (regla 4)
  }
  WALLS.push({ hinge, m });
}
const ceil = new THREE.Mesh(new THREE.BoxGeometry(ROOM.hw * 2, 0.1, ROOM.hw * 2), concrete); ceil.position.y = ROOM.h; room.add(ceil);
// la silla
const chairMat = new THREE.MeshStandardMaterial({ color: col('#2c2a2a'), roughness: 0.6, metalness: 0.3 });
const CHAIR = V3(-0.15, 0, -0.5);
const chairG = new THREE.Group(); chairG.position.copy(CHAIR); room.add(chairG);
box(chairG, chairMat, -0.24, 0.24, 0.44, 0.48, -0.22, 0.22);
for (const [x, z] of [[-0.21, -0.19], [0.21, -0.19], [-0.21, 0.19], [0.21, 0.19]]) box(chairG, chairMat, x - 0.02, x + 0.02, 0, 0.44, z - 0.02, z + 0.02);
box(chairG, chairMat, -0.24, 0.24, 0.48, 0.95, -0.24, -0.2);
// el reloj de pared
const clockC = document.createElement('canvas'); clockC.width = clockC.height = 256;
const clockTex = new THREE.CanvasTexture(clockC); clockTex.colorSpace = THREE.SRGBColorSpace;
const clock = new THREE.Mesh(new THREE.CircleGeometry(0.32, 48), new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.5 }));
WALLS[0].hinge.add(clock); clock.position.set(0.9, 2.3, 0.02);
function drawClock(sec) {
  const g = clockC.getContext('2d'); g.clearRect(0, 0, 256, 256);
  g.fillStyle = '#d9dbe0'; g.beginPath(); g.arc(128, 128, 126, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#1a1c22'; g.lineWidth = 8; g.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.lineWidth = i % 3 ? 3 : 7; g.beginPath(); g.moveTo(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); g.lineTo(128 + Math.sin(a) * 116, 128 - Math.cos(a) * 116); g.stroke(); }
  const hand = (a, l, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke(); };
  hand(Math.PI * 2 * 0.29, 60, 9, '#1a1c22'); hand(Math.PI * 2 * 0.62, 88, 6, '#1a1c22'); hand(sec / 60 * Math.PI * 2, 100, 3, '#c0392b');
  clockTex.needsUpdate = true;
}
// universo dorado
const uni = new THREE.Group(); uni.position.copy(RC); scene.add(uni);
const nebMat = new THREE.ShaderMaterial({
  uniforms: { uAmt: { value: 1 }, uT: { value: 0 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform float uAmt; uniform float uT; varying vec3 vD;
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
    float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
    void main(){ vec3 d = normalize(vD); float y = d.y;
      float n = n3(d*3.0 + vec3(0.0, 0.0, uT*0.02)) * 0.6 + n3(d*7.0) * 0.4;
      vec3 c = mix(vec3(0.16,0.07,0.03), vec3(0.03,0.02,0.04), clamp(y*1.4, 0.0, 1.0));
      c += vec3(0.95,0.55,0.2) * pow(n, 3.0) * 0.55 * (1.0 - abs(y));
      c += vec3(1.0,0.62,0.28) * exp(-abs(y)*9.0) * 0.35;
      float st = step(0.996, h(floor(d*420.0)));
      c += vec3(1.0,0.85,0.6) * st * 0.9;
      gl_FragColor = vec4(c * uAmt, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const neb = new THREE.Mesh(new THREE.SphereGeometry(120, 48, 32), nebMat); neb.renderOrder = -5; uni.add(neb);
const gridMat = new THREE.ShaderMaterial({
  uniforms: { uA: { value: 1 }, uP: { value: 0 } },
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float uA; uniform float uP; varying vec3 vW;
    void main(){ vec2 p = vW.xz; vec2 g = abs(fract(p * 0.5) - 0.5) / fwidth(p * 0.5); float l = 1.0 - min(min(g.x, g.y), 1.0);
      float d = length(vW.xz - vec2(${RC.x.toFixed(1)}, ${RC.z.toFixed(1)}));
      float a = l * exp(-d * 0.06) * uA * (0.7 + 0.3 * uP);
      float ring = exp(-pow(d - uP * 0.0 - 0.0, 2.0) * 0.0);
      gl_FragColor = vec4(vec3(1.0, 0.68, 0.3) * a + vec3(0.12, 0.06, 0.02) * uA * exp(-d * 0.08), 1.0);
    }`,
  depthWrite: true, fog: false,
});
const grid = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), gridMat); grid.rotation.x = -Math.PI / 2; grid.position.y = -0.005; uni.add(grid);
const goldMetal = new THREE.MeshStandardMaterial({ color: col('#e6b45e'), emissive: col('#a86a1c'), emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.9 });
const goldLine = new THREE.LineBasicMaterial({ color: col('#ffc46a').multiplyScalar(1.6), toneMapped: false, transparent: true });
const goldGlow = basic(col('#ffbf60').multiplyScalar(1.5), { transparent: true });
function gearGeo(rOut, teeth, depth) {
  const s = new THREE.Shape(), N = teeth * 4;
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = (i % 4 < 2) ? rOut : rOut * 0.82; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  const hole = new THREE.Path(); hole.absarc(0, 0, rOut * 0.3, 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.center(); return g;
}
const STRUCTS = [];
const NET = new THREE.LineSegments(new THREE.BufferGeometry(), goldLine); NET.frustumCulled = false; scene.add(NET);

// ================================================================== SET 3: el cubículo de DOPAMINA
const CB = V3(40, 0, 0);
const cub = new THREE.Group(); cub.position.copy(CB); scene.add(cub);
const feedC = document.createElement('canvas'); feedC.width = 256; feedC.height = 512;
const feedTex = new THREE.CanvasTexture(feedC); feedTex.colorSpace = THREE.SRGBColorSpace; feedTex.wrapS = feedTex.wrapT = THREE.RepeatWrapping;
{ const g = feedC.getContext('2d'), r = mulberry32(8); g.fillStyle = '#04102a'; g.fillRect(0, 0, 256, 512);
  for (let y = 6; y < 512; y += 64) { g.fillStyle = `hsl(${205 + r() * 30},90%,${45 + r() * 25}%)`; g.fillRect(12, y, 232, 40); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(20, y + 46, 120 + r() * 90, 6); if (r() < 0.4) { g.fillStyle = '#ff4d7a'; g.beginPath(); g.arc(226, y + 49, 6, 0, 7); g.fill(); } } }
const feedMat = basic(0xffffff, { map: feedTex });
const cubWallMat = new THREE.MeshStandardMaterial({ color: col('#10172a'), roughness: 0.6, metalness: 0.2 });
// puestos: cada silueta encorvada, de perfil, sentada en su taburete frente a una mesa con pantalla pegada a la pared.
// Mesa, pantalla y taburete son hijos del muro (se cierran con él) y quedan detrás del plano de la silueta: nada flota ni atraviesa.
const HPOS = [[-1, -2.4], [1, -3.0], [-1, -3.6], [1, -4.2], [-1, -4.8], [1, -5.4]], HUNCH_S = 2.0, HUNCH_Y = 2.0 * (0.5 - 10 / 256);
const cubScreens = [], deskMat = new THREE.MeshStandardMaterial({ color: col('#1a2440'), roughness: 0.5, metalness: 0.4 });
const stoolMat = new THREE.MeshStandardMaterial({ color: col('#121a30'), roughness: 0.5, metalness: 0.5 });
const CUBW = [];
for (const sx of [-1, 1]) {
  const w = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.0, 12), cubWallMat); cub.add(w); CUBW.push({ m: w, sx });
  for (const [hs, z] of HPOS) {
    if (hs !== sx) continue;
    const X = (d) => -sx * (0.06 + d), Y = (y) => y - 1.5;             // coordenadas locales del muro
    const bx = (d0, d1, y0, y1, z0, z1, m = deskMat) => box(w, m, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), Y(y0), Y(y1), z0, z1);
    bx(0, 0.34, 0.70, 0.74, z - 0.62, z - 0.06);                                   // mesa (detrás del plano de la silueta)
    bx(0.29, 0.32, 0, 0.70, z - 0.58, z - 0.55); bx(0.29, 0.32, 0, 0.70, z - 0.13, z - 0.10);
    bx(0.07, 0.1, 0.74, 0.78, z - 0.36, z - 0.32);                                 // pie de la pantalla
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.26), feedMat); sc.position.set(X(0.11), Y(0.92), z - 0.34); sc.rotation.y = -sx * Math.PI / 2; w.add(sc); cubScreens.push(sc);
    bx(0.76, 1.06, 0.33, 0.37, z - 0.46, z - 0.08, stoolMat);                      // taburete
    bx(0.89, 0.93, 0, 0.33, z - 0.29, z - 0.25, stoolMat);
  }
  for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.4), feedMat); p.userData = { k }; w.add(p); p.position.set(-sx * 0.07, 0.1, -4.5 + k * 2.2); p.rotation.y = -sx * Math.PI / 2; }
}
{ const f = new THREE.Mesh(new THREE.PlaneGeometry(6, 14), new THREE.MeshStandardMaterial({ color: col('#0c1220'), roughness: 0.4, metalness: 0.5 })); f.rotation.x = -Math.PI / 2; f.position.z = 0; cub.add(f); }
const cubCeil = new THREE.Mesh(new THREE.BoxGeometry(6, 0.1, 14), cubWallMat); cub.add(cubCeil);
const cubEnd = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 0.1), cubWallMat); cubEnd.position.set(0, 1.5, -6); cub.add(cubEnd);
const HUNCH_MATS = [], HUNCHED = [];

// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#7088b8'), col('#0a0c14'), 1.2); scene.add(hemi);
const coldKey = new THREE.DirectionalLight(col('#a8c6ff'), 1.6); coldKey.position.set(3, 9, 6); scene.add(coldKey);
const neonL = new THREE.PointLight(col('#4aa8ff'), 40, 14, 1.3); neonL.position.set(DL.x, 2.4, DZ + 1.6); scene.add(neonL);
const roomL = new THREE.PointLight(col('#cfe0ff'), 6, 8, 1.5); roomL.position.copy(RC).add(V3(0.4, 2.9, 0.6)); scene.add(roomL);
const chestL = new THREE.PointLight(col('#ffb44a'), 0, 4, 1.5); scene.add(chestL);
const uniL = new THREE.PointLight(col('#ffb060'), 0, 24, 1.2); uniL.position.copy(RC).add(V3(0, 4, 2)); scene.add(uniL);
const uniHemi = new THREE.HemisphereLight(col('#ffc890'), col('#2a1408'), 0); scene.add(uniHemi);
const cubL = new THREE.PointLight(col('#3a8cff'), 0, 10, 1.4); cubL.position.copy(CB).add(V3(0, 1.4, -4.5)); scene.add(cubL);

// ------------------------------------------------------------------ partículas
function points(n, size, map, blending = THREE.AdditiveBlending) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending, depthWrite: false, toneMapped: false, fog: false }));
  p.frustumCulled = false; p.renderOrder = 6; scene.add(p); return p;
}
const SPARK_N = 2400, DUST_N = 1400;
const sparkPts = points(SPARK_N, 0.05, DOT), dustPts = points(DUST_N, 0.06, DOT);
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
const PL_A = actorPlane(0);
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
let EV = null, SH = null, KICKS = [], BEATS = [];
const T = { DROP: 7.98, END: 22, CUT_B: 4.5, CUT_D: 16.0, CUT_E: 18.5 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.13) : 0);
function keys(K, t) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], smooth((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])));
  return K[K.length - 1][1];
}
const mix = mixP;
const easeOutBack = (u) => { u = clamp(u); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const P4 = {
  stand: { lean: 2, head: -2, ua_l: 12, fa_l: 20, ua_r: -10, fa_r: 22, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  walk: { lean: 4, head: -4, ua_l: 14, fa_l: 26, ua_r: -12, fa_r: 26, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  sit: { lean: 6, head: 6, ua_l: 22, fa_l: 54, ua_r: 28, fa_r: 50, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  fidget: { lean: 14, head: -14, ua_l: 34, fa_l: 70, ua_r: 10, fa_r: 40, th_l: 84, sh_l: -84, th_r: 80, sh_r: -70 },
  calm: { lean: 3, head: 4, ua_l: 30, fa_l: 40, ua_r: 34, fa_r: 36, th_l: 86, sh_l: -86, th_r: 84, sh_r: -84 },
  awe: { lean: -4, head: -20, ua_l: 40, fa_l: 40, ua_r: 50, fa_r: 36, th_l: -6, sh_l: 2, th_r: 6, sh_r: -2 },
  create: { lean: -2, head: -14, ua_l: 30, fa_l: 40, ua_r: 120, fa_r: 20, th_l: -8, sh_l: 2, th_r: 8, sh_r: -2 },
  run: { lean: 20, head: -6, ua_l: 34, fa_l: 70, ua_r: -30, fa_r: 70, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  hunch: { lean: 36, head: 44, ua_l: 70, fa_l: 60, ua_r: 76, fa_r: 54, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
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

// ------------------------------------------------------------------ el protagonista
const A0 = V3(0.95, 0, 1.4), DOOR_IN = V3(DR.x, 0, DZ - 0.9);
const SEAT = RC.clone().add(CHAIR).add(V3(0.18, 0, 0.05));
function uniPos(t) {                                              // paseo maravillado por el universo
  const u = Math.max(0, t - 8.7);
  return SEAT.clone().add(V3(0.6 * Math.sin(u * 0.35), 0, -0.48 * u));
}
function aAt(t) {
  const r = { anchor: A0.clone(), pose: { ...P4.stand }, g: 0.25, ik: [], head: 0, vis: true, dir: null };
  if (t < T.CUT_B) {
    if (t < 1.9) {                                               // observa la puerta azul y niega suavemente
      r.pose = breathe(P4.stand, t, 1.2); r.pose.head = -6 + 4 * Math.sin(t * 1.4);
      r.head = 5 * Math.sin(Math.PI * 2 * 2.2 * (t - 1.05)) * smooth(prog(t, 1.0, 1.15)) * (1 - smooth(prog(t, 1.65, 1.85)));
      r.dir = V3(DL.x, 1.6, DZ);
    } else {                                                     // camina solo hacia la puerta gris y entra
      const u = prog(t, 1.9, 4.25);
      r.anchor = A0.clone().lerp(V3(DR.x, 0, DZ + 0.35), smooth(prog(t, 1.9, 3.85)));
      if (t > 3.85) r.anchor.lerp(DOOR_IN, smooth(prog(t, 3.85, 4.3)));
      r.pose = breathe(walk(P4.walk, (t - 1.9) * Math.PI / 0.5, 18, 1.2, 0.7), t, 0.7);
      r.dir = V3(DR.x, 1, DZ - 2);
      r.vis = u < 1;
    }
  } else if (t < T.DROP + 0.45) {                                 // el cuarto vacío
    r.anchor = SEAT.clone();
    let p = mix(P4.walk, P4.sit, smooth(prog(t, 4.5, 4.85)));
    const imp = smooth(prog(t, 4.8, 5.0)) * (1 - smooth(prog(t, 6.35, 6.6)));
    p = mix(p, P4.fidget, imp * 0.8);
    p.sh_r += 16 * imp * Math.sin(t * 2 * Math.PI / 0.42);             // pie impaciente
    p.head += imp * 14 * Math.sin(t * 1.7);                            // busca estímulo con la mirada
    p = mix(p, P4.calm, smooth(prog(t, 6.45, 6.95)));
    r.pose = breathe(p, t, 1.1);
    const calm = smooth(prog(t, 6.5, 6.95));
    if (calm > 0) r.ik = [{ side: 'l', target: (J) => [lerp(J.hip[0], J.kn_l[0], 0.88), J.kn_l[1] - J.w * 0.6], amt: calm }, { side: 'r', target: (J) => [lerp(J.hip[0], J.kn_r[0], 0.92), J.kn_r[1] - J.w * 0.6], amt: calm }];
    r.head = imp * 6 * Math.sin(t * 1.3);
    r.g = 0.25 + 0.9 * smooth(prog(t, EV.spark - 0.1, T.DROP));
    if (t >= T.DROP) {                                          // se pone de pie, maravillado
      const up = smooth(prog(t, T.DROP + 0.05, T.DROP + 0.45));
      r.pose = mix(r.pose, P4.awe, up); r.ik = r.ik.map((q) => ({ ...q, amt: q.amt * (1 - up) }));
      r.g = 1.6 + 0.4 * beatPulse(t);
    }
    r.dir = V3(RC.x + 2, 1, RC.z - 1);
  } else {                                                        // camina por su universo creando estructuras
    r.anchor = uniPos(t);
    const wk = smooth(prog(t, 8.6, 8.9));
    let p = mix(P4.awe, walk(P4.walk, (t - 8.7) * Math.PI / 0.62, 15, 1.1, 0.4), wk);
    p.head = lerp(p.head, -16, 0.6);
    // gesto de "crear" hacia la estructura del último bombo (codo flexionado, mano que dibuja en el aire)
    const bi = BEATS.findIndex((b) => b > t) - 1, last = bi >= 0 ? bi : (t > BEATS[BEATS.length - 1] ? BEATS.length - 1 : -1);
    if (last >= 0 && t < T.CUT_D + 0.1) {
      const tb = BEATS[last], g = Math.exp(-Math.max(0, t - tb) / 0.35) * smooth(prog(t, tb - 0.08, tb));
      const side = last % 2 ? 'l' : 'r';
      r.ik = [{ side, target: STRUCT_POS[last], amt: 0.85 * g }];
    }
    if (t >= T.CUT_E) { p = walk(P4.walk, (t - 8.7) * Math.PI / 0.62, 17, 1.2, 0.6); p.head = -12; p.ua_l += 10; p.ua_r += 24; p.fa_r += 10; }
    r.pose = breathe(p, t, 0.9);
    r.g = 1.6 + 0.45 * beatPulse(t);
    r.dir = r.anchor.clone().add(V3(0.4 * Math.cos((t - 8.7) * 0.35), 0, -1));
  }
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
function drawOnPlane(pl, act, fr, seed, style, pull = 0) {
  // pull: adelanta el plano hacia la cámara (sin cambiar el dibujo en pantalla) para que muebles en los que está sentado no le corten las piernas
  const cen = act.anchor.clone().add(V3(0, 0.95, 0));
  if (pull > 0) cen.add(camera.position.clone().sub(cen).normalize().multiplyScalar(pull));
  placePlane(pl, cen);
  ctx = pl.g; ctx.clearRect(0, 0, PL.CW, PL.CW);
  const k = PXM * MPU;
  const ik = act.ik.map((q) => ({ side: q.side, amt: q.amt ?? 1, target: typeof q.target === 'function' ? q.target : toPl(pl, q.target) }));
  const J = drawStick(toPl(pl, act.anchor.clone().add(V3(0, 0.015, 0))), k, act.pose, { seed: seed + fr * 7, anchorHip: false, facing: act.facing, ik, cracks: act.g, headShift: act.head, ...style });
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  return J;
}
const faceTo = (from, to, def = -1) => { const a = S(from), b = S(to); return Math.abs(b[0] - a[0]) < 20 ? def : Math.sign(b[0] - a[0]); };

// ------------------------------------------------------------------ sprites dibujados con el motor de tinta (multitud y cubículo)
function stickTex(pose, style, facing) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  ctx = c.getContext('2d');
  drawStick([128, 246], 220 / RIG_H, pose, { seed: 5, anchorHip: false, facing, clean: true, ...style });
  ctx = out.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildSprites() {
  const crowd = { color: '#1d2840', back: '#151d30', ink: '#04060c', glow: 'rgba(90,170,255,0.9)', rim: { col: 'rgba(130,200,255,0.95)', dx: 0.6, dy: -1.6, wid: 2.2, blur: 5, a: 1 } };
  for (let f = 0; f < 4; f++) RUN_MATS.push(new THREE.SpriteMaterial({ map: stickTex(walk(P4.run, f * Math.PI / 2, 34, 1.6), crowd, -1), transparent: true, depthWrite: false, toneMapped: false, fog: true }));
  const r = mulberry32(71);
  for (let i = 0; i < RUN_N; i++) {
    const s = new THREE.Sprite(RUN_MATS[0]); s.scale.set(1.75, 1.75, 1);
    const st = V3(-4.0 + r() * 4.2, 0, 0.5 + r() * 9), en = V3(DL.x + (r() - 0.5) * 1.8, 0, DZ - 0.5);
    s.userData = { st, en, len: st.distanceTo(en), v: 2.6 + r() * 1.4, ph: r(), fo: Math.floor(r() * 4), sc: 0.88 + r() * 0.2 };
    hall.add(s); RUNNERS.push(s);
  }
  const hun = { color: '#24304a', back: '#1a2236', ink: '#04060c', glow: 'rgba(70,150,255,0.95)', rim: { col: 'rgba(110,180,255,0.95)', dx: 0, dy: -1.6, wid: 2.2, blur: 6, a: 1 } };
  for (const fc of [1, -1]) for (let f = 0; f < 2; f++) HUNCH_MATS.push(new THREE.SpriteMaterial({ map: stickTex({ ...P4.hunch, head: P4.hunch.head + f * 6, fa_r: P4.hunch.fa_r + f * 8 }, hun, fc), transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  for (let i = 0; i < HPOS.length; i++) { const s = new THREE.Sprite(HUNCH_MATS[0]); s.scale.set(HUNCH_S, HUNCH_S, 1); cub.add(s); HUNCHED.push(s); }
}
function crowdAt(t, fr) {
  for (const s of RUNNERS) {
    const d = s.userData, f = ((t * d.v / d.len + d.ph) % 1 + 1) % 1;
    const p = d.st.clone().lerp(d.en, f);
    s.visible = f < 0.985 && p.z < 3.6;
    s.position.set(p.x, 0.86 * d.sc, p.z); s.scale.set(1.75 * d.sc, 1.75 * d.sc, 1);
    s.material = RUN_MATS[(fr + d.fo) % 4];
  }
  for (const s of ICONS) { const d = s.userData; s.position.set(d.x + 0.15 * Math.sin(t * d.sp + d.ph), d.y + 0.2 * Math.sin(t * 1.3 * d.sp + d.ph), d.z); s.scale.setScalar(d.sc * (1 + 0.15 * Math.sin(t * 4 + d.ph))); }
}

// ------------------------------------------------------------------ estructuras doradas (una por bombo 8.4-16)
const STRUCT_POS = [];
let ACT_C = null;
function bpTex(seed) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = mulberry32(seed);
  g.strokeStyle = 'rgba(255,200,110,0.95)'; g.lineWidth = 3; g.shadowColor = 'rgba(255,170,60,1)'; g.shadowBlur = 8;
  g.strokeRect(10, 10, 236, 236);
  for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(40 + r() * 176, 40 + r() * 176, 14 + r() * 50, 0, Math.PI * 2); g.stroke(); }
  for (let k = 0; k < 7; k++) { g.beginPath(); const x = 20 + r() * 216, y = 20 + r() * 216; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 180, y + (r() - 0.5) * 180); g.stroke(); }
  g.lineWidth = 1; g.globalAlpha = 0.4; for (let x = 10; x < 246; x += 24) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x, 246); g.moveTo(10, x); g.lineTo(246, x); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildStructs() {
  const r = mulberry32(303);
  BEATS.forEach((tb, i) => {
    const a = i * 2.39996 + 0.6, rad = 1.5 + 0.13 * i + r() * 0.5, base = uniPos(tb);
    const pos = base.clone().add(V3(Math.cos(a) * rad, 0.5 + (i % 4) * 0.85 + r() * 0.4, Math.sin(a) * rad * 0.8 - 0.6));
    // regla 9: ninguna estructura queda sobre el camino que él recorrerá después (separación horizontal >= 1.6 m)
    for (let it = 0; it < 6; it++) {
      let best = null, bd = 1e9;
      for (let tau = tb; tau <= T.END; tau += 0.1) { const q = uniPos(tau), d = Math.hypot(pos.x - q.x, pos.z - q.z); if (d < bd) { bd = d; best = q; } }
      if (bd >= 1.6) break;
      const dx = pos.x - best.x, dz = pos.z - best.z, L = Math.hypot(dx, dz) || 1;
      pos.x = best.x + dx / L * 1.65; pos.z = best.z + dz / L * 1.65;
    }
    STRUCT_POS.push(pos.clone());
    const g = new THREE.Group(); g.position.copy(pos); scene.add(g);
    const type = i % 5; let spin = V3(0, 0, 0);
    if (type === 0) { const m = new THREE.Mesh(gearGeo(0.38 + r() * 0.35, 10 + Math.floor(r() * 6), 0.08), goldMetal); m.rotation.y = r() * 3; g.add(m); spin = V3(0, 0, 0.8 * (r() < 0.5 ? -1 : 1)); g.userData.rot = m; }
    else if (type === 1) {
      const s = 0.6 + r() * 0.6, e = new THREE.LineSegments(new THREE.EdgesGeometry(r() < 0.5 ? new THREE.BoxGeometry(s, s * 1.4, s) : new THREE.IcosahedronGeometry(s * 0.7, 0)), goldLine);
      g.add(e); g.userData.rot = e; spin = V3(0.2, 0.5, 0);
      const pts = []; for (let k = 0; k <= 24; k++) { const u = k / 24 * Math.PI; pts.push(V3(Math.cos(u) * s * 0.9, Math.sin(u) * s * 1.2 - s * 0.7, 0)); }
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), goldLine));
    } else if (type === 2) {
      const pts = []; for (let k = 0; k < 7; k++) pts.push(V3((r() - 0.5) * 1.6, (r() - 0.5) * 1.1, (r() - 0.5) * 0.6));
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), goldLine));
      for (const p of pts) { const st = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), goldGlow); st.position.copy(p); g.add(st); }
      const hl = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: col('#ffb860'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); hl.scale.setScalar(1.8); g.add(hl);
    } else if (type === 3) {
      for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.6 + r() * 1.6, 0.035), goldGlow); m.rotation.set((r() - 0.5) * 1.4, r() * 3, (r() - 0.5) * 1.6); g.add(m); }
      spin = V3(0, 0.4, 0); g.userData.rot = g;
    } else {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: bpTex(900 + i), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      m.lookAt(base.clone().add(V3(0, 1, 0)).sub(pos).add(pos)); g.add(m);
    }
    g.userData.tb = tb; g.userData.spin = spin; g.scale.setScalar(0.001);
    STRUCTS.push(g);
  });
}
function structsAt(t, show) {
  STRUCTS.forEach((g) => {
    const d = g.userData, u = prog(t, d.tb, d.tb + 0.45);
    g.visible = show && t >= d.tb;
    if (!g.visible) return;
    const dc = g.position.distanceTo(camera.position);
    let occ = 1;
    if (ACT_C && dc < ACT_C.distanceTo(camera.position)) { const p = S(g.position), q = S(ACT_C); occ = smooth((Math.hypot(p[0] - q[0], (p[1] - q[1]) * 0.6) - 190) / 170); }
    g.scale.setScalar(Math.max(0.001, easeOutBack(u) * 1.25 * smooth((dc - 0.9) / 1.6) * occ) * (1 + 0.06 * beatPulse(t)));
    if (d.rot) { d.rot.rotation.x += 0; const dt = t - d.tb; d.rot.rotation.set(d.spin.x * dt, d.spin.y * dt + (d.rot.userData.r0 || 0), d.spin.z * dt); }
  });
  const seg = [];                                                  // red de luz que une cada estructura con la anterior
  if (show) for (let i = 1; i < STRUCTS.length; i++) {
    const tb = STRUCTS[i].userData.tb; if (t < tb) break;
    const a = STRUCT_POS[i - 1], b = STRUCT_POS[i], u = easeOut(prog(t, tb, tb + 0.35)), m = a.clone().lerp(b, u);
    seg.push(a.x, a.y, a.z, m.x, m.y, m.z);
    if (i >= 3 && i % 3 === 0) { const c = STRUCT_POS[i - 3], m2 = c.clone().lerp(b, u); seg.push(c.x, c.y, c.z, m2.x, m2.y, m2.z); }
  }
  NET.geometry.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3)); NET.visible = seg.length > 0;
  goldMetal.emissiveIntensity = 0.9 + 0.8 * beatPulse(t);
  goldLine.opacity = 0.85 + 0.15 * beatPulse(t);
}

// ------------------------------------------------------------------ cámara
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
function shotA(t) { const u = smooth(prog(t, 0, T.CUT_B)); return { pos: V3(lerp(0.15, 0.55, u), lerp(2.2, 2.0, u), lerp(7.4, 6.0, u)), tgt: V3(lerp(-0.15, 0.45, u), 2.5, DZ), fov: 52 }; }
function shotB(t) { const u = smooth(prog(t, T.CUT_B, T.DROP)); return { pos: RC.clone().add(V3(lerp(1.75, 1.45, u), lerp(1.45, 1.3, u), lerp(2.05, 1.65, u))), tgt: RC.clone().add(V3(-0.2, 0.85, -0.55)), fov: 52 }; }
function shotC(t) {
  const a = uniPos(t).add(V3(0, 1.1, 0)), u = smooth(prog(t, T.DROP, 12.5));
  const th = 0.75 + 0.11 * (t - T.DROP), R = lerp(2.3, 4.6, u), h = lerp(0.45, 1.3, u);
  return { pos: a.clone().add(V3(Math.sin(th) * R, h, Math.cos(th) * R)), tgt: a.clone().add(V3(0, lerp(0.1, 0.7, u), 0)), fov: lerp(52, 58, u) };
}
function shotD(t) { const u = prog(t, T.CUT_D, T.CUT_E); return { pos: CB.clone().add(V3(0.05, lerp(1.75, 1.55, u), lerp(6.0, 2.9, easeInOut(u)))), tgt: CB.clone().add(V3(0, 1.0, -5.5)), fov: 52 }; }
function shotE(t) {
  // regla 8: lo vemos caminar de lado (perfil / 3/4), la cámara orbita despacio sin ponerse detrás
  const a = uniPos(t), u = smooth(prog(t, T.CUT_E, T.END)), phi = lerp(80, 56, u) * Math.PI / 180, R = lerp(5.4, 7.2, u);
  return { pos: a.clone().add(V3(R * Math.sin(phi), lerp(1.9, 2.5, u), R * Math.cos(phi))), tgt: a.clone().add(V3(-0.3, lerp(1.45, 1.8, u), -0.9)), fov: 58 };
}
function camAt(t) {
  let c;
  if (t < T.CUT_B) c = shotA(t);
  else if (t < T.DROP) c = shotB(t);
  else if (t < T.CUT_D) c = shotC(t);
  else if (t < T.CUT_E) c = shotD(t);
  else c = shotE(t);
  c = { pos: c.pos.clone(), tgt: c.tgt.clone(), fov: c.fov };
  c.pos.x += n1(t) * 0.06; c.pos.y += n2(t) * 0.05;
  if (t >= T.DROP && t < T.DROP + 0.6) { const s = Math.exp(-(t - T.DROP) / 0.13) * 0.2; c.pos.x += Math.sin(t * 91) * s; c.pos.y += Math.cos(t * 77) * s; }
  const punch = 0.016 * beatPulse(t) + 0.05 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.2) : 0);
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}

// ------------------------------------------------------------------ partículas
let SPB = [], SPK = [];
function buildSparks() {
  const r = mulberry32(2030); SPK = [];
  for (const b of SPB) for (let i = 0; i < b.n && SPK.length < SPARK_N; i++) {
    const a = r() * Math.PI * 2, el = (r() - 0.3) * Math.PI * 0.9, sp = b.sp * (0.35 + r() * 0.9);
    const off = b.rad ? V3(Math.cos(a) * b.rad * r(), (r() - 0.5) * (b.hy || 0), Math.sin(a) * b.rad * r()) : V3(0, 0, 0);
    if (b.box) off.set((r() - 0.5) * b.box[0], r() * b.box[1], (r() - 0.5) * b.box[2]);
    SPK.push({ b, off, vx: Math.cos(a) * Math.cos(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp * 0.7, vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
}
function particlesAt(t, kp, warm) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt = s ? t - s.b.t : -1;
    if (!s || !(dt >= 0 && dt < s.life) || (s.b.uni && t >= T.CUT_D && t < T.CUT_E)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    pa.setXYZ(i, s.b.pos.x + s.off.x + s.vx * dt, s.b.pos.y + s.off.y + s.vy * dt - (s.b.grav ?? 2.5) * dt * dt, s.b.pos.z + s.off.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * (s.b.g ?? 1.6), cc = s.b.col;
    ca.setXYZ(i, v * cc[0], v * cc[1], v * cc[2]);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  const da = dustPts.geometry.attributes.position, dc = dustPts.geometry.attributes.color;      // polvo dorado del universo
  const show = warm > 0 && !(t >= T.CUT_D && t < T.CUT_E), c0 = uniPos(t);
  for (let i = 0; i < DUST_N; i++) {
    const m = dusts[i];
    da.setXYZ(i, c0.x + (m.x - 0.5) * 16 + Math.sin(t * 0.4 * m.sp + m.ph) * 0.25, 0.1 + m.y * 7 + Math.sin(t * 0.6 * m.sp + m.ph) * 0.15, c0.z + 4 - m.z * 16);
    const v = show ? warm * (0.25 + 0.75 * m.sz) * (0.5 + 0.5 * Math.sin(t * 2 * m.sp + m.ph)) * (1 + 0.5 * kp) : 0;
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
  const kp = beatPulse(t);
  LABEL_BOXES.length = 0;
  const c = camAt(t);
  camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld();
  const df = t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.22) : 0;
  const inHall = t < T.CUT_B, inRoom = t >= T.CUT_B && t < T.DROP + 1.3, inCub = t >= T.CUT_D && t < T.CUT_E, inUni = t >= T.DROP && !inCub;
  const open = easeIn(prog(t, T.DROP, T.DROP + 0.9)), warm = smooth(prog(t, T.DROP, T.DROP + 1.0));
  hall.visible = inHall; room.visible = inRoom && !inCub; uni.visible = inUni; cub.visible = inCub;
  // ---- luz y niebla
  scene.fog = inHall ? new THREE.FogExp2(col('#0a1226'), 0.03) : (inCub ? new THREE.FogExp2(col('#020818'), 0.06) : null);
  hemi.intensity = inHall ? 1.5 : (inRoom && t < T.DROP ? 1.6 : (inCub ? 0.3 : 0.15));
  coldKey.intensity = inHall ? 1.6 : (t < T.DROP ? 1.2 : 0.2);
  neonL.intensity = inHall ? 40 * (1 + 0.15 * Math.sin(t * 23) * Math.sin(t * 7)) : 0;
  roomL.intensity = inRoom ? 11 * (1 - open) : 0;
  uniL.intensity = inUni ? 30 * warm * (1 + 0.3 * kp) : 0; uniHemi.intensity = inUni ? 1.3 * warm : 0;
  cubL.intensity = inCub ? 24 * (1 + 0.2 * Math.sin(t * 17)) : 0;
  renderer.toneMappingExposure = 1.05 + 0.5 * df;
  nebMat.uniforms.uAmt.value = 0.3 + 0.75 * warm; nebMat.uniforms.uT.value = t; gridMat.uniforms.uA.value = warm; gridMat.uniforms.uP.value = kp;
  // ---- el pasillo
  if (inHall) {
    crowdAt(t, fr);
    grayPivot.rotation.y = 1.35 * smooth(prog(t, 3.55, 3.95)) * (1 - smooth(prog(t, 4.12, 4.3)));
  }
  // ---- el cuarto: muros que se abren hacia afuera y se disuelven
  if (inRoom) {
    for (const w of WALLS) w.hinge.rotation.x = -1.45 * open;
    ceil.position.y = ROOM.h + 6 * open;
    concrete.opacity = 1 - smooth(prog(t, T.DROP + 0.25, T.DROP + 1.1)); roomFloor.material.opacity = concrete.opacity;
    let sec = 18; for (const k of EV.ticks) if (t >= k) sec++;
    drawClock(sec);
  }
  // ---- universo y cubículo
  ACT_C = inUni ? uniPos(t).add(V3(0, 1.0, 0)) : null;
  structsAt(t, inUni);
  if (inCub) {
    const nw = lerp(1.9, 1.2, smooth(prog(t, T.CUT_D, T.CUT_E - 0.3)));
    for (const w of CUBW) w.m.position.set(w.sx * nw, 1.5, 0);
    cubCeil.position.y = lerp(3.0, 2.2, smooth(prog(t, T.CUT_D, T.CUT_E - 0.3)));
    feedTex.offset.y = (t * 0.9) % 1;
    HUNCHED.forEach((s, i) => { const [sx, z] = HPOS[i]; s.position.set(sx * (nw - 0.06 - 0.91), HUNCH_Y, z); s.material = HUNCH_MATS[(sx > 0 ? 0 : 2) + (fr + i) % 2]; });   // el centro del sprite es la cadera: sobre el taburete
  }
  particlesAt(t, kp, inUni ? warm : 0);
  // ---- personaje
  const A = aAt(tq);
  A.facing = A.dir ? faceTo(A.anchor.clone().add(V3(0, 1.2, 0)), A.dir) : 1;
  const coldRim = { col: 'rgba(165,212,255,0.95)', dx: -1.5, dy: -1.6, wid: 1.4, blur: 4, a: 1 };
  const goldRim = { col: 'rgba(255,204,120,0.95)', dx: 0.6, dy: -1.6, wid: 2.0, blur: 7, a: 1 };
  PL_A.m.visible = A.vis && !inCub;
  let Ja = null;
  if (PL_A.m.visible) Ja = drawOnPlane(PL_A, A, fr, 1, { rim: t >= T.DROP ? goldRim : coldRim, glow: t >= T.DROP ? 'rgba(255,190,100,0.55)' : 'rgba(255,180,90,0.25)' }, inRoom ? 0.55 : 0);
  let chest = null;
  if (Ja) { chest = plToW(PL_A, [lerp(Ja.sh[0], Ja.hip[0], 0.25), lerp(Ja.sh[1], Ja.hip[1], 0.25)]); chestL.position.copy(chest).add(V3(0, 0, 0.3)); }
  chestL.intensity = inRoom || inUni ? 5 * clamp(A.g - 0.25) : 0;
  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  // ---- luces 2D
  if (inHall) { const p = S(V3(DL.x, DL.h * 0.5, DZ)); halo(p[0], p[1], 620, '80,160,255', 0.38 + 0.06 * Math.sin(t * 13)); }
  if (chest && t >= EV.spark - 0.1 && !inCub) { const p = S(chest); halo(p[0], p[1], t < T.DROP ? 70 + 120 * prog(t, EV.spark, T.DROP) : 160, '255,190,90', (t < T.DROP ? 0.35 + 0.5 * prog(t, EV.spark, T.DROP) : 0.4) + 0.3 * kp); }
  if (inCub) { const p = S(CB.clone().add(V3(0, 1, -4.3))); halo(p[0], p[1], 500, '60,140,255', 0.3 + 0.05 * Math.sin(t * 19)); }
  if (df > 0.01 && chest) { const p = S(chest); halo(p[0], p[1], 900, '255,225,170', 0.9 * df); }
  // ---- grading
  ctx.globalCompositeOperation = 'multiply';
  let gc = inHall ? [186, 204, 242] : (t < T.DROP ? [200, 208, 228] : [255, 228, 196]);
  if (inCub) gc = [160, 196, 255];
  ctx.fillStyle = `rgb(${gc.join(',')})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  if (df > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,150,${0.55 * df})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  for (const tc of [T.CUT_B, T.CUT_D, T.CUT_E]) if (Math.abs(t - tc) < 0.04) { ctx.fillStyle = `rgba(0,0,0,${0.85 * (1 - Math.abs(t - tc) / 0.04)})`; ctx.fillRect(0, 0, W, H); }
  vignette(inCub ? 0.7 : 0.5);
  // ---- etiquetas (clamp a márgenes T2)
  const aLab = smooth(prog(t, 0.3, 0.6)) * (1 - smooth(prog(t, 4.1, 4.4)));
  if (aLab > 0.01) {
    const pl = S(V3(DL.x, DL.h + 1.1, DZ)), pr = S(V3(DR.x, DR.h + 0.55, DZ));
    label('DOPAMINA', pl[0], pl[1], aLab, '120,195,255');
    label('ABURRIMIENTO', pr[0], pr[1], aLab, '205,214,232');
  }
  if (inCub) label('DOPAMINA', W / 2 - 30, 330, smooth(prog(t, T.CUT_D + 0.15, T.CUT_D + 0.4)) * (1 - smooth(prog(t, T.CUT_E - 0.25, T.CUT_E))), '120,195,255', 44);
  // ---- textos (degradado oscuro detrás: regla 2)
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.22, `rgba(5,3,3,${0.66 * a})`); g.addColorStop(0.78, `rgba(5,3,3,${0.66 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 4.05, 4.3)));
  band(225, 385, aIntro);
  caption('TODOS HUYEN DEL SILENCIO.', 322, aIntro, '#e6eefb', 60);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.12)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.12));
  band(222, a2 > 0 ? 520 : 410, Math.max(a1, a2));
  caption('DETRÁS DEL ABURRIMIENTO', 330, a1, '#fff1d6', 62, pop(SH.txt1));
  caption('VIVE TU MEJOR IDEA.', 430, a2, '#ffcf73', 72, pop(SH.txt2));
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
  KICKS = SH.kicks.map((k) => k.t); BEATS = SH.beats.slice();
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  buildSprites(); buildStructs();
  const GOLD = [1.0, 0.72, 0.36];
  SPB = [];
  SPB.push({ t: EV.spark, pos: SEAT.clone().add(V3(0, 1.25, 0.1)), n: 60, sp: 0.35, up: 0.2, life: 1.0, g: 1.4, col: GOLD, grav: 0.1 });
  SPB.push({ t: T.DROP, pos: RC.clone(), n: 900, sp: 1.6, up: 0.5, life: 1.6, g: 1.5, col: GOLD, grav: 0.4, box: [ROOM.hw * 2.4, ROOM.h, ROOM.hw * 2.4], uni: true });
  BEATS.forEach((tb, i) => SPB.push({ t: tb, pos: STRUCT_POS[i], n: 45, sp: 1.0, up: 0.2, life: 0.8, g: 1.6, col: GOLD, grav: 0.6, uni: true }));
  buildSparks();
  return { SH, kicks: KICKS.length, beats: BEATS.length };
};
window.__ready = true;
