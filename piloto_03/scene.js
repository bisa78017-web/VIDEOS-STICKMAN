// PILOTO 03 (ES) - "EL CAMINO PROPIO"
// Autopista en anillo (Three.js, cámara fluida a 30 fps) + stickman 2D de tinta (Canvas 2D, animado a 12 fps).
// render.cjs llama window.setup(timeline) y luego window.renderFrame(i) por cada cuadro.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const W = 1080, H = 1920;
let TL = null, FPS = 30, AFPS = 12;

// ------------------------------------------------------------------ utilidades
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const easeInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const R = mulberry32(20261212);
const col = (h) => new THREE.Color(h);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------ renderer
const out = document.getElementById('out');
const ctx = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
const glCanvas = renderer.domElement;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 600);
scene.background = col('#040508');
scene.fog = new THREE.FogExp2(col('#05060a'), 0.03);

function dotTexture(hard = 0.25) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(hard, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const DOT = dotTexture(0.2), SOFT = dotTexture(0.02);
const glowSprite = (color, opacity, sx, sy = sx) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: col(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.set(sx, sy, 1); scene.add(s); return s;
};

// ------------------------------------------------------------------ autopista en anillo (bucle cerrado)
// ángulo th: th=0 es el punto de salida (-r, 0, 0); la multitud avanza hacia th creciente (en th=0 va hacia -z)
const RIN = 7.0, ROUT = 11.0, ROAD_T = 0.35, R_HERO = 9.0;
const LANES = [7.65, 8.55, 9.45, 10.35];
const ringPos = (th, r) => V3(-r * Math.cos(th), 0, -r * Math.sin(th));
const ringDir = (th) => V3(Math.sin(th), 0, -Math.cos(th));
const walkDir = (th) => ringDir(th).negate();          // la multitud avanza hacia th decreciente (en th=0 va hacia +z)
{
  const top = new THREE.Mesh(new THREE.RingGeometry(RIN, ROUT, 200, 1), new THREE.MeshStandardMaterial({ color: col('#11141b'), roughness: 0.8, metalness: 0.15 }));
  top.rotation.x = -Math.PI / 2; scene.add(top);
  const bot = new THREE.Mesh(new THREE.RingGeometry(RIN, ROUT, 200, 1), new THREE.MeshLambertMaterial({ color: col('#050608') }));
  bot.rotation.x = Math.PI / 2; bot.position.y = -ROAD_T; scene.add(bot);
  for (const r of [RIN, ROUT]) {
    const side = new THREE.Mesh(new THREE.CylinderGeometry(r, r, ROAD_T, 200, 1, true), new THREE.MeshLambertMaterial({ color: col('#090b10'), side: THREE.DoubleSide }));
    side.position.y = -ROAD_T / 2; scene.add(side);
  }
  // líneas de carril tenues
  for (const r of [8.1, 9.0, 9.9]) {
    const l = new THREE.Mesh(new THREE.RingGeometry(r - 0.015, r + 0.015, 240, 1), new THREE.MeshBasicMaterial({ color: col('#1d2c48'), transparent: true, opacity: 0.6 }));
    l.rotation.x = -Math.PI / 2; l.position.y = 0.005; scene.add(l);
  }
  // pilares que se pierden en el abismo
  const pm = new THREE.MeshLambertMaterial({ color: col('#0b0d12') });
  for (let i = 0; i < 10; i++) {
    const a = (i + 0.5) / 10 * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 80, 12), pm);
    p.position.copy(ringPos(a, R_HERO)).add(V3(0, -40 - ROAD_T, 0)); scene.add(p);
  }
}
// bordes de luz azul fría
const edgeMats = [];
for (const r of [RIN, ROUT]) {
  const core = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 6, 320), new THREE.MeshBasicMaterial({ color: col('#7cc0ff'), toneMapped: false }));
  core.rotation.x = Math.PI / 2; core.position.y = 0.02; scene.add(core);
  const gm = new THREE.MeshBasicMaterial({ color: col('#2f7bff'), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
  const glow = new THREE.Mesh(new THREE.TorusGeometry(r, 0.2, 8, 320), gm);
  glow.rotation.x = Math.PI / 2; glow.position.y = 0.02; scene.add(glow); edgeMats.push(gm);
  const lowG = new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 4, 320), new THREE.MeshBasicMaterial({ color: col('#3a78d8'), toneMapped: false }));
  lowG.rotation.x = Math.PI / 2; lowG.position.y = -ROAD_T; scene.add(lowG);
}
// flechas en el asfalto: todos en la misma dirección, sin fin
let chevrons;
{
  const sh = new THREE.Shape();
  sh.moveTo(-0.32, -0.18); sh.lineTo(0, 0.14); sh.lineTo(0.32, -0.18); sh.lineTo(0.32, -0.02); sh.lineTo(0, 0.3); sh.lineTo(-0.32, -0.02); sh.closePath();
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2);          // punta hacia -z local... corregimos con yaw
  const N = 30;
  chevrons = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: col('#3f8cff'), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), N * 2);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  let k = 0;
  for (const r of [8.1, 9.9]) for (let i = 0; i < N; i++) {
    const th = (i + (r > 9 ? 0.5 : 0)) / N * Math.PI * 2;
    const d = walkDir(th);
    q.setFromAxisAngle(V3(0, 1, 0), Math.atan2(-d.x, -d.z));
    m.compose(ringPos(th, r).add(V3(0, 0.012, 0)), q, V3(1, 1, 1)); chevrons.setMatrixAt(k++, m);
  }
  chevrons.frustumCulled = false; scene.add(chevrons);
}

// ------------------------------------------------------------------ multitud en piloto automático
const crowd = [];
for (const r of LANES) {
  const n = Math.floor(2 * Math.PI * r / 1.0);
  for (let i = 0; i < n; i++) {
    crowd.push({ r: r + (R() - 0.5) * 0.18, th0: (i + (R() - 0.5) * 0.35) / n * Math.PI * 2, ph: (R() < 0.5 ? 0 : Math.PI) + (R() - 0.5) * 0.5, h: 0.92 + R() * 0.16, sway: R() * 6 });
  }
}
const CROWD_V = 0.95;
let bodyMesh, legMesh, phoneMesh, phoneGlow;
{
  const body = new THREE.CapsuleGeometry(0.16, 0.5, 4, 10); body.rotateX(0.32); body.translate(0, 1.13, 0.05);
  const head = new THREE.SphereGeometry(0.13, 14, 10); head.translate(0, 1.55, 0.21);
  const armA = new THREE.CapsuleGeometry(0.045, 0.3, 3, 6); armA.rotateX(1.15); armA.translate(0.12, 1.22, 0.24);
  const armB = armA.clone(); armB.translate(-0.24, 0, 0);
  const fig = mergeGeometries([body, head, armA, armB]);
  const mat = new THREE.MeshLambertMaterial({ color: col('#3a4862') });
  bodyMesh = new THREE.InstancedMesh(fig, mat, crowd.length);
  const leg = new THREE.CapsuleGeometry(0.06, 0.62, 3, 6); leg.translate(0, -0.37, 0);
  legMesh = new THREE.InstancedMesh(leg, mat, crowd.length * 2);
  const ph = new THREE.BoxGeometry(0.08, 0.14, 0.012); ph.rotateX(-1.05); ph.translate(0, 1.18, 0.37);
  phoneMesh = new THREE.InstancedMesh(ph, new THREE.MeshBasicMaterial({ color: col('#9fd6ff'), toneMapped: false }), crowd.length);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(crowd.length * 3), 3));
  phoneGlow = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.75, map: SOFT, color: col('#4aa2ff'), transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
  for (const o of [bodyMesh, legMesh, phoneMesh, phoneGlow]) { o.frustumCulled = false; scene.add(o); }
}

// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#6d8fc8'), col('#05060a'), 0.9); scene.add(hemi);
const coldKey = new THREE.DirectionalLight(col('#a8c8ff'), 1.5); coldKey.position.set(12, 20, 14); scene.add(coldKey);
const warmRim = new THREE.DirectionalLight(col('#ff9a4a'), 0.35); warmRim.position.set(-40, 5, 0); scene.add(warmRim);
const blockLight = new THREE.PointLight(col('#ffb050'), 0, 7, 1.4); scene.add(blockLight);

// horizonte ámbar muy lejos, en la línea del puente
const HZ = V3(-150, -14, 0);
const hzBand = glowSprite('#ff7a28', 0.22, 420, 70);
const hzGlow = glowSprite('#ff8f35', 0.5, 150);
const hzCore = glowSprite('#ffd08a', 0.7, 38);
[hzBand, hzGlow, hzCore].forEach((s) => s.position.copy(HZ));

// polvo flotando sobre el abismo
const DUST_N = 1800, dust = [];
let dustPoints;
{
  for (let i = 0; i < DUST_N; i++) dust.push({ x: -48 + R() * 58, y: -22 + R() * 29, z: -26 + R() * 52, vx: (R() - 0.5) * 0.08, vy: 0.03 + R() * 0.08, ph: R() * 6, b: 0.3 + R() * 0.7 });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST_N * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(DUST_N * 3), 3));
  dustPoints = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.09, map: DOT, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  dustPoints.frustumCulled = false; scene.add(dustPoints);
}

// ------------------------------------------------------------------ puente dorado: un bloque por paso
const BLOCK_L = 0.9, BLOCK0 = 11.5, MAX_BLOCKS = 16;
function blockTextures() {
  const r = mulberry32(4242);
  const a = document.createElement('canvas'), e = document.createElement('canvas');
  a.width = a.height = e.width = e.height = 256;
  const ga = a.getContext('2d'), ge = e.getContext('2d');
  ga.fillStyle = '#2e2014'; ga.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { const v = 30 + r() * 40; ga.fillStyle = `rgba(${v + 20},${v},${v * 0.6},0.35)`; ga.fillRect(r() * 256, r() * 256, 2 + r() * 5, 2 + r() * 5); }
  ge.fillStyle = '#000'; ge.fillRect(0, 0, 256, 256);
  // marco de oro (bordes del bloque)
  for (const [g, c, w] of [[ga, '#e8a94a', 10], [ge, '#b0b0b0', 10]]) { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(w / 2, w / 2, 256 - w, 256 - w); }
  // grietas kintsugi
  const lines = [];
  for (let k = 0; k < 6; k++) {
    let x = r() * 256, y = r() < 0.5 ? 0 : 256; const pts = [[x, y]];
    const dy = y ? -1 : 1;
    for (let s = 0; s < 7; s++) { x += (r() - 0.5) * 70; y += dy * (18 + r() * 28); pts.push([x, y]); }
    lines.push(pts);
  }
  for (const [g, c, w] of [[ga, '#ffcf70', 3], [ge, '#e0e0e0', 4]]) {
    g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round';
    for (const L of lines) { g.beginPath(); L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  }
  const ta = new THREE.CanvasTexture(a); ta.colorSpace = THREE.SRGBColorSpace;
  const te = new THREE.CanvasTexture(e);
  return [ta, te];
}
const [BT_MAP, BT_EM] = blockTextures();
const blocks = [];
{
  const g = new THREE.BoxGeometry(BLOCK_L * 1.0, 0.34, 2.0); g.translate(0, -0.17, 0);
  for (let i = 0; i < MAX_BLOCKS; i++) {
    const mat = new THREE.MeshLambertMaterial({ map: BT_MAP, emissive: col('#ff9a30'), emissiveMap: BT_EM, emissiveIntensity: 1 });
    const m = new THREE.Mesh(g, mat); m.position.set(-(BLOCK0 + i * BLOCK_L), 0.012, 0); m.visible = false; scene.add(m);
    const under = glowSprite('#ff9a3c', 0, 3.2, 2.2); under.position.set(m.position.x, -0.7, 0);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 64), new THREE.MeshBasicMaterial({ color: col('#ffd27a'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(m.position.x + 0.2, 0.04, 0); scene.add(ring);
    blocks.push({ mesh: m, mat, under, ring, t: Infinity });
  }
}
// chispas doradas al aparecer cada bloque (caen al abismo)
const SPARK_PER = 80;
const sparks = [];
let sparkPoints;
{
  const r = mulberry32(99);
  for (let i = 0; i < MAX_BLOCKS * SPARK_PER; i++) {
    const a = r() * Math.PI * 2, sp = 0.4 + r() * 1.6;
    sparks.push({ b: Math.floor(i / SPARK_PER), ox: (r() - 0.5) * 0.9, oz: (r() - 0.5) * 1.5, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 1.2 + r() * 2.6, life: 1.4 + r() * 1.4, s: 0.6 + r() * 0.8 });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sparks.length * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sparks.length * 3), 3));
  sparkPoints = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.1, map: DOT, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  sparkPoints.frustumCulled = false; scene.add(sparkPoints);
}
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

function drawCrackSet(lines, map, w, g, rnd, delay = 0) {
  const gg = clamp(g - delay);
  if (gg <= 0.01) return;
  for (const L of lines) {
    const pts = L.pts.map((p) => map(p));
    const path = () => { ctx.beginPath(); pts.forEach((q, i) => { const j = (rnd() - 0.5) * w * 0.015; i ? ctx.lineTo(q[0] + j, q[1] + j) : ctx.moveTo(q[0], q[1]); }); };
    const lw = Math.max(1.3, w * (L.depth ? 0.07 : 0.11));
    // costura oscura (le da nitidez), luego oro, luego núcleo caliente
    ctx.shadowBlur = 0; path(); ctx.strokeStyle = 'rgba(30,16,6,0.9)'; ctx.lineWidth = lw * 2.0; ctx.stroke();
    const c = [lerp(96, 255, gg), lerp(70, 196, gg), lerp(38, 92, gg)].map(Math.round);
    ctx.shadowColor = `rgba(255,170,60,${0.85 * gg})`; ctx.shadowBlur = w * 0.35 * gg * Math.min(1.6, g);
    path(); ctx.strokeStyle = `rgb(${c[0]},${c[1]},${c[2]})`; ctx.lineWidth = lw; ctx.stroke();
    if (gg > 0.5) { ctx.shadowBlur = 0; path(); ctx.strokeStyle = `rgba(255,248,220,${(gg - 0.5) * 1.6})`; ctx.lineWidth = lw * 0.4; ctx.stroke(); }
  }
}
function drawCracks(J, w, wT, g, rnd) {
  if (g <= 0.01) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const n = J.neck, h = J.hip, tx = h[0] - n[0], ty = h[1] - n[1], tl = Math.hypot(tx, ty) || 1, px = -ty / tl, py = tx / tl;
  drawCrackSet(CRACKS.torso, ([u, v]) => [n[0] + tx * u + px * v * wT * 0.5, n[1] + ty * u + py * v * wT * 0.5], wT, g, rnd, 0);
  // brazos: hombro->codo->mano (se encienden un poco después del pecho)
  for (const s of ['r', 'l']) {
    const A = J.sh, B = J['el_' + s], C = J['ha_' + s];
    const map = ([u, v]) => {
      const seg = u < 0.5 ? [A, B, u / 0.5] : [B, C, (u - 0.5) / 0.5];
      const [p, q, f] = seg, dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
      return [p[0] + dx * f - dy / l * v * w * 0.5, p[1] + dy * f + dx / l * v * w * 0.5];
    };
    drawCrackSet(CRACKS.limbs, map, w, g, rnd, s === 'r' ? 0.25 : 0.4);
  }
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
  if (opt.ik) for (const ik of opt.ik) solveArm(J, ik.side, typeof ik.target === 'function' ? ik.target(J) : ik.target, ik.amt, k, ik.bend ?? f);
  const ivory = opt.color || '#f1e6d1', ink = opt.ink || '#120904', back = opt.back || '#c2b49c';
  const bones = (s) => [[J.sh, J['el_' + s]], [J['el_' + s], J['ha_' + s]], [J.hip, J['kn_' + s]], [J['kn_' + s], J['ft_' + s]]];
  const pass = (outline) => {
    const r2 = mulberry32(opt.seed);
    const ex = outline ? Math.max(3, w * 0.42) : 0;
    for (const [a, b] of bones('l')) inkStroke(a, b, w + ex, r2, outline ? ink : back);
    inkStroke(J.hip, J.neck, wT + ex, r2, outline ? ink : ivory);
    for (const [a, b] of bones('r')) inkStroke(a, b, w + ex, r2, outline ? ink : ivory);
    inkHead(J.head, hr + ex / 2, r2, outline ? ink : ivory);
  };
  ctx.save();
  if (opt.alpha !== undefined) ctx.globalAlpha = opt.alpha;
  ctx.shadowColor = opt.glow || 'rgba(255,180,90,0.22)'; ctx.shadowBlur = Math.max(4, 7 * k);
  pass(true);
  ctx.shadowBlur = 0;
  pass(false);
  if (opt.cracks) drawCracks(J, w, wT, opt.cracks, mulberry32(opt.seed + 9));
  ctx.restore();
  J.hr = hr; J.w = w; J.k = k;
  return J;
}

function project(v) { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; }
function scaleAt(world, height = 1.8) {
  const a = project(world), b = project(world.clone().add(V3(0, height, 0)));
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(height);
  const c = project(world.clone().add(right));
  return { p: a, k: Math.max(Math.abs(a[1] - b[1]), 0.8 * Math.hypot(c[0] - a[0], c[1] - a[1])) / RIG_H };
}

// ------------------------------------------------------------------ texto (zonas seguras TikTok)
const SAFE = { left: 60, right: 140, top: 210, bottom: 430 };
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
function label(txt, x, y, alpha) {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.font = `800 42px ${FONT}`; ctx.letterSpacing = '3px';
  const w = ctx.measureText(txt).width;
  x = clamp(x, SAFE.left + w / 2 + 10, W - SAFE.right - w / 2 - 10);
  ctx.globalAlpha = alpha; ctx.textAlign = 'center';
  ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(8,4,2,0.9)'; ctx.strokeText(txt, x, y);
  ctx.fillStyle = '#ffd27a'; ctx.shadowColor = 'rgba(255,170,70,0.5)'; ctx.shadowBlur = 10; ctx.fillText(txt, x, y);
  ctx.restore();
  return x;
}


// ------------------------------------------------------------------ guion (se ajusta a la música en setup)
// A: plano elevado de la autopista | B: sale de la fila hacia el borde | C1: pie en el borde | C2: grietas se encienden
// D: golpe del drop, primer bloque (lateral) | E: puente paso a paso (3/4 trasero) | F: grúa aérea final
const SH = { STOP: 2.4, TURN: 2.97, B: 4.12, C1: 5.26, C2: 6.1, HIT: 6.982, E: 9.88, F: 14.46, TXT1: 16.76, TXT2: 18.47, FOLLOW: 14.6 };
let STEPS = [];
const STEP_PRE = (i) => (i === 0 || STEPS[i] >= 15 ? 0.3 : 0.5);
const STEP_POST = (i) => (STEPS[i] >= 15 ? 0.3 : 0.4);
const restR = (i) => 11.4 + BLOCK_L * i;       // dónde queda la cadera tras el paso i

function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b.t; if (d >= 0 && d < 0.6) p = Math.max(p, (b.s ?? 1) * Math.exp(-d / tau)); } return p; }
const kickPulse = (t) => (t >= SH.HIT ? pulseFrom(TL.kicks, t, 0.09) : 0);
const marchPhase = (t) => Math.PI * (t - SH.HIT) / TL.period + Math.PI / 2;     // pisada en cada pulso

// posición del héroe: ángulo en el anillo + radio (en th=0 el radio es -x)
function heroTh(t) { return t < SH.STOP ? (SH.STOP - t) * CROWD_V / R_HERO : 0; }
function heroR(t) {
  if (t < SH.B) return R_HERO;
  if (t < SH.C1) return lerp(R_HERO, 10.75, easeInOut(prog(t, SH.B, SH.C1 - 0.05)));
  let r = lerp(10.75, 10.6, easeInOut(prog(t, 6.1, 6.45)));          // medio paso atrás
  for (let i = 0; i < STEPS.length; i++) {
    const a = STEPS[i] - STEP_PRE(i), b = STEPS[i] + STEP_POST(i);
    if (t >= a) r = lerp(i === 0 ? 10.6 : restR(i - 1), restR(i), easeInOut(prog(t, a, b)));
  }
  return r;
}
const heroG = (t) => ringPos(heroTh(t), heroR(t));
// seguidor: sale del círculo y camina 2 bloques detrás de él
function followerR(t) {
  if (t < SH.FOLLOW + 0.6) return LANES[2];
  const free = lerp(LANES[2], 11.0, easeInOut(prog(t, SH.FOLLOW + 0.6, SH.FOLLOW + 1.7))) + Math.max(0, t - (SH.FOLLOW + 1.7)) * 1.45;
  return Math.min(free, heroR(t) - 2 * BLOCK_L);
}
const followerTh = (t) => (t < SH.FOLLOW + 0.6 ? (SH.FOLLOW + 0.6 - t) * CROWD_V / LANES[2] : 0);
const followerG = (t) => ringPos(followerTh(t), followerR(t));

// ------------------------------------------------------------------ cámaras
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
const camHeroX = (t) => -(10.9 + 0.52 * Math.max(0, t - SH.HIT));       // seguimiento suave (el héroe avanza a saltos)
function shotA(t) {
  const u = easeInOut(prog(t, 0, SH.B));
  const g = heroG(Math.min(t, SH.STOP));
  const tgt = g.clone().add(V3(-0.6, 0.6, -1.2));
  return { pos: tgt.clone().add(V3(5.6, 7.4, 7.2).multiplyScalar(lerp(0.9, 0.76, u))).add(V3(n1(t), n2(t), 0)), tgt, fov: 40 };
}
function shotB(t) {
  const u = easeInOut(prog(t, SH.B, SH.C1));
  const g = heroG(t);
  const tgt = V3(lerp(-15.5, -16.5, u), lerp(0.4, 0.1, u), -0.5);
  return { pos: V3(lerp(-4.2, -5.6, u) + n1(t) * 0.4, lerp(2.7, 2.3, u) + n2(t) * 0.3, 0.9), tgt, fov: 40 };
}
function shotC1(t) {
  const u = easeOut(prog(t, SH.C1, SH.C2));
  const h = V3(-10.75, 0, 0);
  return { pos: h.clone().add(V3(0.0 + n1(t) * 0.1, 0.75 + n2(t) * 0.05, lerp(4.1, 3.7, u))), tgt: h.clone().add(V3(-0.5, 0.72, 0)), fov: 40 };
}
function shotC2(t) {
  const u = easeInOut(prog(t, SH.C2, SH.HIT));
  const h = V3(-10.6, 0, 0);
  return { pos: h.clone().add(V3(lerp(-2.6, -2.2, u) + n1(t) * 0.15, lerp(0.9, 0.85, u), lerp(2.9, 2.45, u))), tgt: h.clone().add(V3(0.25, 1.0, 0)), fov: 40 };
}
function shotD(t) {
  const u = easeInOut(prog(t, SH.HIT, SH.E));
  const hx = camHeroX(t);
  return { pos: V3(hx + 0.6 + n1(t) * 0.3, lerp(1.2, 1.6, u) + n2(t) * 0.2, lerp(4.3, 5.6, u)), tgt: V3(hx - 0.6, 0.75, 0), fov: 40 };
}
function shotE(t) {
  const hx = camHeroX(t);
  return { pos: V3(hx + 6.2 + n1(t) * 0.4, 4.6 + n2(t) * 0.3, 4.6), tgt: V3(hx - 1.8, -0.2, -0.4), fov: 40 };
}
const AERIAL_TGT = V3(-8, -1.0, -3);
function aerialAt(u) {      // u: 0..1 (sube y se aleja): anillo completo abajo, puente hacia el horizonte arriba a la izquierda
  const d = V3(1, 0, 0.3).normalize();
  return { pos: AERIAL_TGT.clone().addScaledVector(d, lerp(47, 54, u)).add(V3(0, lerp(40, 46, u), 0)), tgt: AERIAL_TGT.clone(), fov: 46 };
}
function blendShot(a, b, w) { return { pos: a.pos.clone().lerp(b.pos, w), tgt: a.tgt.clone().lerp(b.tgt, w), fov: lerp(a.fov, b.fov, w) }; }
function shotF(t) {
  const w = easeInOut(prog(t, SH.F, SH.F + 3.6));
  const a = shotE(SH.F), b = aerialAt(prog(t, SH.F + 3.6, 22));
  const c = blendShot(a, b, w);
  // la grúa sube primero (arco), luego se aleja
  c.pos.y += Math.sin(Math.PI * w) * 6;
  return c;
}
function cameraAt(t) {
  let c;
  if (t < SH.B) c = shotA(t);
  else if (t < SH.C1) c = shotB(t);
  else if (t < SH.C2) c = shotC1(t);
  else if (t < SH.HIT) c = shotC2(t);
  else if (t < SH.E) c = shotD(t);
  else if (t < SH.F) c = shotE(t);
  else c = shotF(t);
  const sh = t >= SH.HIT ? Math.exp(-(t - SH.HIT) / 0.13) : 0;          // impacto del drop
  if (sh > 0.01) { c.pos = c.pos.clone(); c.pos.x += Math.sin(t * 97) * 0.07 * sh; c.pos.y += Math.cos(t * 83) * 0.09 * sh; }
  const punch = 0.016 * kickPulse(t) + 0.045 * sh;
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}

// ------------------------------------------------------------------ actuación (12 fps)
const P3 = {
  hunch: { lean: 13, head: 32, ua_l: 14, fa_l: 40, ua_r: 18, fa_r: 36, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  stand: { lean: 2, head: -6, ua_l: 8, fa_l: 12, ua_r: -6, fa_r: 14, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
  look: { lean: 7, head: 22, ua_l: 14, fa_l: 16, ua_r: -2, fa_r: 18, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
  firm: { lean: -3, head: -12, ua_l: -16, fa_l: 10, ua_r: -18, fa_r: 12, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
  walkOn: { lean: 3, head: -8, ua_l: -6, fa_l: 14, ua_r: -8, fa_r: 16, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
};
const mixP3 = (a, b, t) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k] ?? a[k], t); return o; };
function walkLegs(p, phase, amp = 24) {
  const s = Math.sin(phase), c = Math.cos(phase);
  p.th_r += amp * s; p.th_l -= amp * s;
  p.sh_r -= 1.6 * amp * Math.max(0, c); p.sh_l -= 1.6 * amp * Math.max(0, -c);
  p.ua_r -= 0.6 * amp * s; p.ua_l += 0.6 * amp * s;
  return p;
}
function crackGlow(t) {
  let g = 0.16;
  if (t >= SH.C2) g = lerp(0.16, 1.35, smooth(prog(t, SH.C2, SH.C2 + 0.5)));
  if (t >= SH.HIT) g = 1.1 + 0.9 * Math.exp(-(t - SH.HIT) / 0.25) + 0.5 * kickPulse(t);
  return g;
}
const OUT = V3(-1, 0, 0);
function heroAct(t) {
  const f = Math.floor(t * AFPS), jr = mulberry32(f * 31 + 5), trem = (a) => (jr() - 0.5) * a;
  if (t < SH.STOP) return { pose: walkLegs({ ...P3.hunch }, marchPhase(t)), fwd: walkDir(heroTh(t)) };
  if (t < SH.TURN) {
    const p = walkLegs(mixP3(P3.hunch, P3.stand, smooth(prog(t, SH.STOP, SH.STOP + 0.45))), marchPhase(SH.STOP), 24 * (1 - smooth(prog(t, SH.STOP, SH.STOP + 0.25))));
    p.head = lerp(32, -10, smooth(prog(t, SH.STOP + 0.05, SH.TURN - 0.05)));
    return { pose: p, fwd: walkDir(0) };
  }
  if (t < SH.B) {
    const p = mixP3(P3.stand, P3.look, 0.35 * smooth(prog(t, SH.TURN + 0.3, SH.B)));
    p.head += Math.sin(t * 2.2) * 2;
    return { pose: p, fwd: OUT };
  }
  if (t < SH.C1) {
    const amp = 22 * (1 - smooth(prog(t, SH.C1 - 0.2, SH.C1)));
    return { pose: walkLegs({ ...P3.stand, lean: 5, head: 4 }, marchPhase(t), amp), fwd: OUT };
  }
  if (t < SH.HIT - STEP_PRE(0)) {
    // en el borde: el pie sale sobre el vacío, duda, retrocede medio paso; luego firme
    let p = mixP3(P3.stand, P3.look, smooth(prog(t, SH.C1, SH.C1 + 0.3)));
    const out1 = easeInOut(prog(t, 5.42, 5.85)) * (1 - easeInOut(prog(t, 6.1, 6.42)));
    const back = easeInOut(prog(t, 6.1, 6.42));
    p.th_r = lerp(lerp(3, 30, out1), -12, back * (1 - out1)); p.sh_r = -38 * out1;
    p.th_l = -3 + 6 * back;
    p.lean += 4 * out1 - 3 * back;
    if (out1 > 0.3) { p.th_r += trem(5); p.sh_r += trem(6); p.ua_l += trem(6); }
    p = mixP3(p, { ...P3.firm, th_r: -6, th_l: 2 }, smooth(prog(t, 6.42, 6.62)));
    p.lean -= 3 * Math.sin(Math.PI * prog(t, 6.6, 6.85));          // respiración
    return { pose: p, fwd: OUT };
  }
  // pasos sobre el vacío: uno por bloque
  let p = { ...P3.walkOn };
  for (let i = 0; i < STEPS.length; i++) {
    const a = STEPS[i] - STEP_PRE(i), b = STEPS[i] + STEP_POST(i);
    if (t < a || t > b + 0.01) continue;
    const lead = i % 2 === 0 ? 'r' : 'l', oth = lead === 'r' ? 'l' : 'r';
    const base = i === 0 ? { ...P3.firm, th_r: -6, th_l: 2 } : P3.walkOn;
    p = { ...base };
    if (t < STEPS[i]) {
      const u = prog(t, a, STEPS[i]);
      p['th_' + lead] = lerp(base['th_' + lead], 27, easeInOut(u)); p['sh_' + lead] = -46 * Math.sin(Math.PI * u);
      p['th_' + oth] = lerp(base['th_' + oth], -12, u);
      p['ua_' + oth] += 18 * u; p['ua_' + lead] -= 18 * u;
    } else {
      const v = prog(t, STEPS[i], b);
      p['th_' + lead] = lerp(27, 0, easeInOut(v)); p['th_' + oth] = lerp(-12, 0, easeInOut(v)); p['sh_' + oth] = -44 * Math.sin(Math.PI * v);
      p['ua_' + oth] += 18 * (1 - v); p['ua_' + lead] -= 18 * (1 - v);
      p.lean += 3 * Math.sin(Math.PI * v);
    }
    break;
  }
  return { pose: p, fwd: OUT };
}
let lastFacing = 1;
function screenFacing(g, fwd) {
  const a = project(g), b = project(g.clone().addScaledVector(fwd, 0.6));
  if (Math.abs(b[0] - a[0]) > 3) lastFacing = b[0] > a[0] ? 1 : -1;
  return lastFacing;
}
function halo(x, y, r, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}

// ------------------------------------------------------------------ cuadro
let showSafe = false;
const m4 = new THREE.Matrix4(), mHip = new THREE.Matrix4(), qY = new THREE.Quaternion(), sc = new THREE.Vector3(), UP = V3(0, 1, 0);
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const kp = kickPulse(t);

  const cam = cameraAt(t);
  camera.position.copy(cam.pos); camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(cam.tgt);
  camera.updateMatrixWorld();
  scene.fog.density = lerp(0.032, 0.009, smooth(prog(t, SH.F, SH.F + 3.5)));
  renderer.toneMappingExposure = 1.0 + 0.1 * kp + 0.5 * (t >= SH.HIT ? Math.exp(-(t - SH.HIT) / 0.1) : 0);

  // multitud: todos a la misma velocidad, en bucle
  {
    const G = heroG(t), F = t >= SH.FOLLOW ? followerG(t) : null;
    const pg = phoneGlow.geometry.attributes.position;
    const tmp = V3(0, 0, 0);
    crowd.forEach((p, i) => {
      const th = p.th0 - CROWD_V * t / p.r;
      const pos = ringPos(th, p.r);
      for (const o of [G, F]) {
        if (!o) continue;
        tmp.subVectors(pos, o); tmp.y = 0; const d = tmp.length();
        if (d < 0.62) { if (d < 1e-3) tmp.set(-Math.cos(th), 0, -Math.sin(th)); tmp.normalize(); pos.addScaledVector(tmp, 0.62 - d); }
      }
      const ph = marchPhase(t) + p.ph;
      pos.y = 0.03 * (1 - Math.abs(Math.sin(ph)));
      const hide = pos.distanceTo(cam.pos) < 1.7;
      const dir = walkDir(th);
      qY.setFromAxisAngle(UP, Math.atan2(dir.x, dir.z) + Math.sin(t * 1.3 + p.sway) * 0.05);
      const s = hide ? 0.0001 : p.h;
      sc.set(s, s, s);
      m4.compose(pos, qY, sc);
      bodyMesh.setMatrixAt(i, m4); phoneMesh.setMatrixAt(i, m4);
      const sw = 0.42 * Math.sin(ph);
      for (let l = 0; l < 2; l++) {
        mHip.makeRotationX(l ? sw : -sw); mHip.setPosition(l ? 0.09 : -0.09, 0.84, 0);
        legMesh.setMatrixAt(i * 2 + l, m4.clone().multiply(mHip));
      }
      const gp = V3(0, 1.2, 0.42).applyMatrix4(m4);
      pg.setXYZ(i, hide ? 0 : gp.x, hide ? -999 : gp.y, gp.z);
    });
    bodyMesh.instanceMatrix.needsUpdate = true; phoneMesh.instanceMatrix.needsUpdate = true; legMesh.instanceMatrix.needsUpdate = true; pg.needsUpdate = true;
  }
  // puente dorado
  {
    let newest = null;
    const airB = smooth(prog(t, SH.F + 1, SH.F + 4));
    blocks.forEach((b, i) => {
      const dt = t - b.t;
      b.mesh.visible = dt >= -1 / 60;
      if (!b.mesh.visible) { b.under.material.opacity = 0; b.ring.material.opacity = 0; return; }
      const sy = Math.max(0.02, easeOut(prog(dt, 0, 0.14)));
      const sxz = lerp(0.55, 1, easeOut(prog(dt, 0, 0.2))) + 0.07 * Math.sin(Math.PI * prog(dt, 0.08, 0.3));
      b.mesh.scale.set(sxz, sy, sxz);
      b.mat.emissiveIntensity = 0.75 + 1.4 * airB + 2.2 * Math.exp(-Math.max(0, dt) / 0.35) + 0.6 * kp;
      b.under.material.opacity = 0.32 + 0.35 * airB + 0.5 * Math.exp(-Math.max(0, dt) / 0.5) + 0.12 * kp;
      const rr = prog(dt, 0, 0.5);
      b.ring.scale.setScalar(lerp(0.3, 2.6, easeOut(rr))); b.ring.material.opacity = dt < 0.5 ? 0.9 * (1 - rr) : 0;
      newest = b;
    });
    if (newest) {
      const dt = t - newest.t;
      blockLight.position.copy(newest.mesh.position).add(V3(0, 0.9, 0));
      blockLight.intensity = 4 + 16 * Math.exp(-dt / 0.3) + 2 * kp;
    } else blockLight.intensity = 0;
    const sp = sparkPoints.geometry.attributes.position, scc = sparkPoints.geometry.attributes.color;
    sparks.forEach((s, i) => {
      const b = blocks[s.b], dt = t - b.t;
      if (!(dt >= 0 && dt < s.life)) { sp.setXYZ(i, 0, -999, 0); scc.setXYZ(i, 0, 0, 0); return; }
      const o = b.mesh.position;
      sp.setXYZ(i, o.x + s.ox + s.vx * dt, 0.05 + s.vy * dt - 2.4 * dt * dt, o.z + s.oz + s.vz * dt);
      const v = Math.pow(1 - dt / s.life, 1.2) * Math.min(1, dt / 0.06) * s.s * 1.5;
      scc.setXYZ(i, v, v * 0.72, v * 0.32);
    });
    sp.needsUpdate = true; scc.needsUpdate = true;
  }
  // horizonte, bordes, polvo
  {
    const warm = smooth(prog(t, SH.HIT, SH.HIT + 3)), air = smooth(prog(t, SH.F, SH.F + 4));
    hzGlow.material.opacity = lerp(0.32, 0.6, warm) + 0.15 * air + 0.08 * kp;
    hzCore.material.opacity = lerp(0.45, 0.85, warm) + 0.1 * kp;
    hzBand.material.opacity = lerp(0.08, 0.14, warm) + 0.12 * air;
    warmRim.intensity = lerp(0.3, 0.8, warm);
    // en el plano aéreo el horizonte se acerca (mismo tamaño aparente) para quedar en cuadro, en la línea del puente
    const hzP = HZ.clone().lerp(V3(-62, -24, 0), air), hzS = lerp(1, 0.45, air);
    [hzBand, hzGlow, hzCore].forEach((sp) => sp.position.copy(hzP));
    hzBand.scale.set(420 * hzS, 70 * hzS, 1); hzGlow.scale.setScalar(150 * hzS); hzCore.scale.setScalar(38 * hzS);
    edgeMats.forEach((m) => { m.opacity = 0.22 + 0.04 * Math.sin(t * 3); });
    const pa = dustPoints.geometry.attributes.position, ca = dustPoints.geometry.attributes.color;
    dust.forEach((d, i) => {
      const x = d.x + d.vx * t + 0.15 * Math.sin(t * 0.7 + d.ph);
      let y = d.y + d.vy * t + 0.1 * Math.sin(t * 0.5 + d.ph * 2); y = -22 + ((y + 22) % 29 + 29) % 29;
      pa.setXYZ(i, x, y, d.z + 0.12 * Math.cos(t * 0.6 + d.ph));
      const b = d.b * (0.35 + 0.15 * warm);
      ca.setXYZ(i, b, b * 0.68, b * 0.4);
    });
    pa.needsUpdate = true; ca.needsUpdate = true;
  }

  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(glCanvas, 0, 0);
  const fr = Math.floor(t * AFPS);

  // seguidor: el primero que se atreve a salir del círculo
  if (t >= SH.FOLLOW) {
    const g = followerG(tq), { p, k } = scaleAt(g);
    if (p[2] < 1) {
      const onBridge = smooth(prog(followerR(tq), 10.8, 11.6));
      const fwd = tq < SH.FOLLOW + 0.6 ? walkDir(followerTh(tq)) : OUT;
      const pose = walkLegs(mixP3(P3.hunch, P3.walkOn, smooth(prog(tq, SH.FOLLOW + 0.5, SH.FOLLOW + 1.6))), marchPhase(tq) + 0.8, 22);
      halo(p[0], p[1] - RIG_H * k * 0.55, Math.max(40, RIG_H * k * 0.75), '255,170,80', 0.35 * onBridge);
      drawStick(p, k, pose, { seed: 300 + fr * 3, facing: screenFacing(g, fwd), color: '#93a3c2', back: '#7a89a6', ink: '#090c12', glow: `rgba(255,170,80,${0.15 + 0.5 * onBridge})`, weight: 0.95 });
    }
  }
  // héroe
  {
    const g = heroG(tq), { p, k } = scaleAt(g);
    if (p[2] < 1) {
      const act = heroAct(tq);
      if (t >= SH.HIT) halo(p[0], p[1] - RIG_H * k * 0.55, Math.max(46, RIG_H * k * 0.75), '255,180,90', 0.22 + 0.25 * kp);
      drawStick(p, k, act.pose, { seed: fr * 7 + 1, cracks: crackGlow(tq), facing: screenFacing(g, act.fwd), weight: 1.05 });
    }
  }

  // destello dorado del golpe
  if (t >= SH.HIT && t < SH.HIT + 0.5) {
    const a = 0.5 * Math.exp(-(t - SH.HIT) / 0.1);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,190,90,${a})`; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  // viñeta
  {
    const rg = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.3, W / 2, H * 0.5, H * 0.78);
    rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(2,2,4,0.62)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  }
  // textos
  caption('EL CAMINO FÁCIL YA ESTÁ HECHO.', 330, Math.min(smooth(prog(t, 0.3, 0.8)), 1 - smooth(prog(t, 3.75, 4.05))));
  const pop = (t0) => Math.exp(-Math.max(0, t - t0) / 0.12) * (t >= t0 ? 1 : 0);
  caption('EL TUYO NO EXISTE.', 330, smooth(prog(t, SH.TXT1, SH.TXT1 + 0.12)), '#f4e7cf', 56, pop(SH.TXT1));
  caption('SE CONSTRUYE AL CAMINAR.', 412, smooth(prog(t, SH.TXT2, SH.TXT2 + 0.12)), '#ffcf73', 56, pop(SH.TXT2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  const near = (list, x) => list.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
  const kt = TL.kicks.map((k) => k.t);
  SH.HIT = TL.hit;
  SH.STOP = near(TL.march, 2.4); SH.TURN = near(TL.march, 2.95); SH.B = near(TL.march, 4.05); SH.C1 = near(TL.march, 5.25);
  SH.E = near(kt, 9.9); SH.F = near(kt, 14.5); SH.TXT1 = near(kt, 16.8); SH.TXT2 = near(kt, 18.5);
  STEPS = TL.steps.slice(0, MAX_BLOCKS);
  blocks.forEach((b, i) => { b.t = i < STEPS.length ? STEPS[i] : Infinity; });
  await document.fonts.load(`800 50px ${FONT}`);
  return { crowd: crowd.length, cuts: SH, steps: STEPS };
};
window.__ready = true;
