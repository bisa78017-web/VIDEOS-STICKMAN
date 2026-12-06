// PILOTO 04 (ES) - "EL PLAN PERFECTO"
// 3 carriles bajo 3 focos, suelo espejado (Three.js, cámara a 30 fps) + stickmen 2D de tinta (Canvas 2D, animados a 12 fps).
// render.cjs llama window.setup(timeline) y luego window.renderFrame(i) por cada cuadro.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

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
const R = mulberry32(20261215);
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
const camera = new THREE.PerspectiveCamera(38, W / H, 0.05, 400);
scene.background = col('#040405');
scene.fog = new THREE.FogExp2(col('#050506'), 0.022);

function dotTexture(hard = 0.25) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(hard, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const DOT = dotTexture(0.2), SOFT = dotTexture(0.02);

// ------------------------------------------------------------------ escenario: 3 carriles
const LX = [-1.95, 0, 1.95];                       // PERFECCIÓN, MAÑANA, ACCIÓN
const BASE_Y = 0.08;
const TX = LX[2] + 0.38;                          // torre (carril 3)
const LANE_COL = ['#7fb4ff', '#9aa8bd', '#ffb060'];
{
  const mirror = new Reflector(new THREE.PlaneGeometry(80, 80), { color: 0x6a6a6a, textureWidth: 540, textureHeight: 960, clipBias: 0.003 });
  mirror.rotation.x = -Math.PI / 2; scene.add(mirror);
  const dim = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshBasicMaterial({ color: col('#020203'), transparent: true, opacity: 0.55, depthWrite: false }));
  dim.rotation.x = -Math.PI / 2; dim.position.y = 0.003; scene.add(dim);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.MeshStandardMaterial({ color: col('#0b0b0d'), roughness: 0.95 }));
  wall.position.set(0, 30, -7); scene.add(wall);
}
// bases (losas) de cada carril
const baseMeshes = LX.map((x, i) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, BASE_Y, 0.62), new THREE.MeshStandardMaterial({ color: col('#17171b'), roughness: 0.6, metalness: 0.2 }));
  m.position.set(i === 2 ? TX : x + 0.5, BASE_Y / 2, 0); scene.add(m); return m;
});
// caja donde se sienta MAÑANA
{
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.45), new THREE.MeshStandardMaterial({ color: col('#1b1d22'), roughness: 0.7 }));
  b.position.set(LX[1] - 0.25, 0.21, 0); scene.add(b);
}
// focos: luz real + cono volumétrico + charco de luz en el piso
const coneMat = (c) => new THREE.ShaderMaterial({
  uniforms: { uCol: { value: col(c) }, uOp: { value: 0.3 }, uH: { value: 9.5 } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uCol; uniform float uOp; uniform float uH; varying vec3 vP;
    void main(){ float y = clamp(vP.y / uH + 0.5, 0.0, 1.0); float a = uOp * pow(1.0 - y, 1.4) * (0.35 + 0.65 * y * 1.6);
      gl_FragColor = vec4(uCol * a, a); }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
});
const spots = LX.map((x, i) => {
  const cx = i === 2 ? x + 0.15 : x;
  const sp = new THREE.SpotLight(col(LANE_COL[i]), i === 2 ? 25 : 32, 0, 0.27, 0.6, 0);
  sp.position.set(cx, 9.5, 0.6); sp.target.position.set(cx, 0, 0.1); scene.add(sp); scene.add(sp.target);
  const cm = coneMat(LANE_COL[i]);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.25, 9.5, 48, 1, true), cm);
  cone.position.set(cx, 9.5 / 2, 0.1); scene.add(cone);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.3, 48), new THREE.MeshBasicMaterial({ map: SOFT, color: col(LANE_COL[i]), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(cx, 0.01, 0.1); scene.add(pool);
  return { sp, cm, pool };
});
const hemi = new THREE.HemisphereLight(col('#8899bb'), col('#050505'), 0.25); scene.add(hemi);
const towerLight = new THREE.PointLight(col('#ffae55'), 0, 40, 1.1); scene.add(towerLight);
const towerLight2 = new THREE.PointLight(col('#ff9a40'), 0, 18, 1.3); towerLight2.position.set(TX, 1.5, 2.5); scene.add(towerLight2);

// ------------------------------------------------------------------ piedras (textura tosca + vetas de oro kintsugi)
function stoneTextures(label, seed) {
  const r = mulberry32(seed);
  const a = document.createElement('canvas'), e = document.createElement('canvas');
  a.width = a.height = e.width = e.height = 256;
  const ga = a.getContext('2d'), ge = e.getContext('2d');
  ga.fillStyle = '#5a4d40'; ga.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) { const v = 50 + r() * 70; ga.fillStyle = `rgba(${v + 12},${v + 4},${v - 8},0.35)`; ga.fillRect(r() * 256, r() * 256, 2 + r() * 7, 2 + r() * 7); }
  ga.strokeStyle = 'rgba(20,14,8,0.6)'; ga.lineWidth = 6; ga.strokeRect(3, 3, 250, 250);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, 256, 256);
  const lines = [];
  for (let k = 0; k < 4; k++) {
    let x = r() * 256, y = r() < 0.5 ? 0 : 256; const pts = [[x, y]]; const dy = y ? -1 : 1;
    for (let s = 0; s < 6; s++) { x += (r() - 0.5) * 80; y += dy * (25 + r() * 30); pts.push([x, y]); }
    lines.push(pts);
  }
  ge.strokeStyle = '#fff'; ge.lineWidth = 6; ge.lineJoin = 'round';
  for (const L of lines) { ge.beginPath(); L.forEach(([x, y], i) => (i ? ge.lineTo(x, y) : ge.moveTo(x, y))); ge.stroke(); }
  ge.strokeStyle = '#999'; ge.lineWidth = 8; ge.strokeRect(4, 4, 248, 248);
  if (label) {
    ga.font = '900 110px "Inter", "DejaVu Sans", sans-serif'; ga.textAlign = 'center'; ga.textBaseline = 'middle';
    ga.fillStyle = 'rgba(240,228,205,0.92)'; ga.fillText(label, 128, 136);
  }
  const ta = new THREE.CanvasTexture(a); ta.colorSpace = THREE.SRGBColorSpace;
  return [ta, new THREE.CanvasTexture(e)];
}
const STONE_GEO = new THREE.BoxGeometry(0.66, 0.3, 0.52);
const plainStone = (seed, label) => { const [m] = stoneTextures(label, seed); return new THREE.MeshStandardMaterial({ map: m, roughness: 0.9 }); };
// pila inicial del carril 3: 2 piedras + el bloque #1 (que se pone chueco)
const S0 = new THREE.Mesh(STONE_GEO, plainStone(11)), S1 = new THREE.Mesh(STONE_GEO, plainStone(12)), B1 = new THREE.Mesh(STONE_GEO, plainStone(13, '#1'));
const B2mat = (() => { const [m, e] = stoneTextures('#2', 14); return new THREE.MeshStandardMaterial({ map: m, emissive: col('#ffa040'), emissiveMap: e, emissiveIntensity: 0, roughness: 0.85 }); })();
const B2 = new THREE.Mesh(STONE_GEO, B2mat);
[S0, S1, B1, B2].forEach((m) => scene.add(m));
// grieta del bloque #2 (calcomanía en la cara frontal): oscura al agrietarse, oro vivo al soldarse
let crackDecal;
{
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineJoin = 'round'; g.lineCap = 'round';
  g.beginPath(); g.moveTo(40, 0); g.lineTo(70, 35); g.lineTo(58, 60); g.lineTo(96, 88); g.lineTo(88, 128); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(58, 60); g.lineTo(20, 80); g.stroke();
  g.beginPath(); g.moveTo(70, 35); g.lineTo(120, 28); g.lineTo(150, 50); g.stroke();
  const tx = new THREE.CanvasTexture(c);
  crackDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.28), new THREE.MeshBasicMaterial({ map: tx, transparent: true, color: col('#1a0f08'), opacity: 0, depthWrite: false, toneMapped: false }));
  crackDecal.position.set(0.02, 0, 0.262); B2.add(crackDecal);
}
// torre: bloques imperfectos unidos con vetas de oro
const MAX_T = 220, BH = 0.3;
let towerMesh, seamMesh;
const towerJit = [];
{
  const [m, e] = stoneTextures(null, 21);
  const mat = new THREE.MeshStandardMaterial({ map: m, emissive: col('#ff9c3a'), emissiveMap: e, emissiveIntensity: 1.2, roughness: 0.85 });
  towerMesh = new THREE.InstancedMesh(STONE_GEO, mat, MAX_T);
  seamMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.035, 0.56), new THREE.MeshBasicMaterial({ color: col('#ffc463'), toneMapped: false }), MAX_T);
  const r = mulberry32(5);
  for (let i = 0; i < MAX_T; i++) towerJit.push({ x: (r() - 0.5) * 0.12, z: (r() - 0.5) * 0.08, ry: (r() - 0.5) * 0.3, rz: (r() - 0.5) * 0.06, sx: 0.88 + r() * 0.24 });
  towerMesh.count = 0; seamMesh.count = 0;
  towerMesh.frustumCulled = false; seamMesh.frustumCulled = false;
  scene.add(towerMesh); scene.add(seamMesh);
}
const towerTopGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: col('#ffb45a'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
towerTopGlow.scale.set(6, 6, 1); scene.add(towerTopGlow);
const towerBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: col('#ffb050'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
scene.add(towerBeam);

// chispas doradas (en cada bombo) y polvo del derrumbe
const SPARK_N = 3000, sparks = [];
let sparkPts;
{
  const r = mulberry32(77);
  for (let i = 0; i < SPARK_N; i++) { const a = r() * Math.PI * 2, s = 0.8 + r() * 2.6; sparks.push({ k: Math.floor(i / 60), vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 0.5 + r() * 3, life: 0.6 + r() * 0.9, sz: 0.5 + r() }); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARK_N * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SPARK_N * 3), 3));
  sparkPts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.09, map: DOT, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  sparkPts.frustumCulled = false; scene.add(sparkPts);
}
const DUST_N = 500, dustP = [];
let dustPts;
{
  const r = mulberry32(31);
  for (let i = 0; i < DUST_N; i++) { const a = r() * Math.PI * 2, s = 0.3 + r() * 1.3; dustP.push({ vx: Math.cos(a) * s, vz: Math.sin(a) * s * 0.5, vy: 0.2 + r() * 0.9, ph: r() * 6, sz: r() }); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST_N * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(DUST_N * 3), 3));
  dustPts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.16, map: SOFT, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  dustPts.frustumCulled = false; scene.add(dustPts);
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
  if (opt.headShift) J.head = [J.head[0] + opt.headShift * k, J.head[1]];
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


// ------------------------------------------------------------------ guion
// A: los 3 carriles (derrumbe) | B: zoom al carril 3 (bloque #2, soldadura) | C: DROP, torre en contrapicado | D: plano abierto final
const SH = { B: 5.5, HIT: 8.255, D: 16.67, TXT1: 17.19, TXT2: 18.73 };
let EV = null, BURSTS = [], MAIN_K = [];
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b.t; if (d >= 0 && d < 0.6) p = Math.max(p, (b.s ?? 1) * Math.exp(-d / tau)); } return p; }
const kickPulse = (t) => (t >= SH.HIT ? pulseFrom(MAIN_K, t, 0.09) : 0);

// cuenta de la torre (bloques sobre el #2) y altura de la cima
function towerCount(t) {
  let c = 0;
  for (const b of BURSTS) { if (t < b.t) break; c += b.n * easeOut(prog(t, b.t, b.t + 0.14)); }
  return c;
}
const topY = (t) => BASE_Y + BH * (1 + (t >= SH.HIT ? towerCount(t) : 0));
const towerNumber = (t) => 1 + Math.floor(towerCount(t) + 1e-6);      // #2 cuenta como el primero

// ------------------------------------------------------------------ piedras del carril 3
const HX3 = LX[2] - 0.45;                                           // héroe
const PIV = V3(TX - 0.33, BASE_Y, 0);
const STACK0 = [
  { m: S0, p: V3(TX, BASE_Y + 0.15, 0), r: 0, end: V3(TX - 0.62, 0.15, 0.32), er: 0.38, land: 3.9 },
  { m: S1, p: V3(TX + 0.04, BASE_Y + 0.45, 0), r: -0.04, end: V3(1.3, 0.15, -0.18), er: -0.62, land: 3.82 },
];
const B1_TOP = { p: V3(TX - 0.06, BASE_Y + 0.79, 0.02), r: 0.21, end: V3(HX3 - 0.05, 0.37, 0.24), er: 1.12, land: 3.86 };
function rotAbout(p, r, phi) {
  const d = p.clone().sub(PIV), c = Math.cos(phi), s = Math.sin(phi);
  return { p: V3(PIV.x + d.x * c - d.y * s, PIV.y + d.x * s + d.y * c, p.z), r: r + phi };
}
function stackPhi(t) {
  if (t < EV.wobble0) return 0;
  if (t < EV.topple) { const u = prog(t, EV.wobble0, EV.topple); return (0.015 + 0.09 * u * u) * Math.sin(2 * Math.PI * 2.4 * (t - EV.wobble0)) + 0.05 * u * u; }
  const p0 = (0.015 + 0.09) * Math.sin(2 * Math.PI * 2.4 * (EV.topple - EV.wobble0)) + 0.05;
  return lerp(p0, 0.9, easeIn(prog(t, EV.topple, EV.topple + 0.25)));
}
function setStone(m, p, r) { m.position.copy(p); m.rotation.set(0, 0, r); }
function stonesAt(t) {
  const phi = stackPhi(t);
  const fall = (s) => {
    const a = rotAbout(s.p, s.r, phi);
    if (t < EV.topple + 0.25) return a;
    const u = prog(t, EV.topple + 0.25, s.land);
    const e = easeIn(u);
    const bounce = u >= 1 ? Math.max(0, Math.sin(Math.PI * prog(t, s.land, s.land + 0.16))) * 0.05 : 0;
    return { p: V3(lerp(a.p.x, s.end.x, e), lerp(a.p.y, s.end.y, e) + bounce, lerp(a.p.z, s.end.z, e)), r: lerp(a.r, s.er, e) };
  };
  for (const s of STACK0) { const st = fall(s); setStone(s.m, st.p, st.r); }
  // bloque #1: en el piso -> en las manos -> chueco arriba -> cae sobre él
  if (t < EV.pick1) setStone(B1, V3(1.2, 0.15, 0.36), 0);
  else if (t < EV.pick1 + 0.55) { const u = easeInOut(prog(t, EV.pick1, EV.pick1 + 0.55)); setStone(B1, V3(lerp(1.2, 1.5, u), lerp(0.15, 1.18, u), lerp(0.36, 0.26, u)), 0); }
  else if (t < EV.place1) { const u = easeInOut(prog(t, EV.pick1 + 0.55, EV.place1)); setStone(B1, V3(lerp(1.5, B1_TOP.p.x, u), lerp(1.18, B1_TOP.p.y, u) + Math.sin(Math.PI * u) * 0.25, lerp(0.26, B1_TOP.p.z, u)), lerp(0, B1_TOP.r, u)); }
  else { const st = fall(B1_TOP); setStone(B1, st.p, st.r); }
  // bloque #2
  const pk = EV.pick2, pl = EV.place2;
  if (t < pk) setStone(B2, V3(1.08, 0.15, 0.4), 0.05);
  else if (t < pk + 0.3) { const u = easeInOut(prog(t, pk, pk + 0.3)); setStone(B2, V3(lerp(1.08, 1.45, u), lerp(0.15, 1.05, u), lerp(0.4, 0.25, u)), 0.05 * (1 - u)); }
  else if (t < pl) { const u = easeInOut(prog(t, pk + 0.3, pl)); setStone(B2, V3(lerp(1.45, TX, u), lerp(1.05, BASE_Y + 0.15, u) + Math.sin(Math.PI * u) * 0.2, lerp(0.25, 0, u)), lerp(0, 0.07, u)); }
  else {
    const tr = t < EV.weld ? smooth(prog(t, EV.tremble[0], EV.tremble[0] + 0.3)) * (0.5 + 0.5 * prog(t, EV.tremble[0], EV.weld)) : 0;
    const settle = smooth(prog(t, EV.weld, EV.weld + 0.12));
    setStone(B2, V3(TX + Math.sin(t * 53) * 0.012 * tr, BASE_Y + 0.15 + Math.abs(Math.sin(t * 41)) * 0.01 * tr, 0), lerp(0.07, 0.035, settle) + Math.sin(t * 47) * 0.04 * tr);
  }
  // grieta: oscura en 7.5 s, oro vivo en la soldadura (8.0 s)
  const cr = smooth(prog(t, EV.crack, EV.crack + 0.08)), wd = smooth(prog(t, EV.weld, EV.weld + 0.1));
  crackDecal.material.opacity = cr;
  crackDecal.material.color.set('#1a0f08').lerp(col('#ffd27a'), wd);
  B2mat.emissiveIntensity = 1.6 * wd + 0.6 * kickPulse(t);
}
function towerAt(t) {
  if (t < SH.HIT) { towerMesh.count = 0; seamMesh.count = 0; return; }
  const c = towerCount(t), n = Math.min(MAX_T, Math.ceil(c));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let j = 0; j < n; j++) {
    const jt = towerJit[j], frac = clamp(c - j);
    const y = BASE_Y + BH * (j + 1.5) + (1 - frac) * 0.7;
    e.set(0, jt.ry, jt.rz); q.setFromEuler(e);
    m.compose(V3(TX + jt.x, y, jt.z), q, V3(jt.sx * (0.6 + 0.4 * frac), 1, 1));
    towerMesh.setMatrixAt(j, m);
    e.set(0, jt.ry * 0.5, 0); q.setFromEuler(e);
    m.compose(V3(TX + jt.x * 0.5, y - BH / 2, jt.z * 0.5), q, V3(jt.sx * frac, 1, frac));
    seamMesh.setMatrixAt(j, m);
  }
  towerMesh.count = n; seamMesh.count = n;
  towerMesh.instanceMatrix.needsUpdate = true; seamMesh.instanceMatrix.needsUpdate = true;
}

// ------------------------------------------------------------------ cámaras
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
function shotA(t) { const u = easeInOut(prog(t, 0, SH.B)); return { pos: V3(0.22 + n1(t) * 0.25, 2.0 + n2(t) * 0.2, lerp(15.4, 14.4, u)), tgt: V3(0.22, 1.3, 0), fov: 38 }; }
function shotB(t) { const u = easeInOut(prog(t, SH.B, SH.HIT)); return { pos: V3(lerp(2.55, 2.35, u) + n1(t) * 0.15, lerp(1.5, 1.35, u) + n2(t) * 0.1, lerp(6.4, 5.1, u)), tgt: V3(2.1, 0.95, 0), fov: 40 }; }
let camTop = 0.4;
function shotC(t) {
  const H = topY(t);
  return { pos: V3(TX + 3.1 + n1(t) * 0.4, 0.5 + Math.max(0, H - 1.0) * 0.62 + n2(t) * 0.3, 5.4 + 0.16 * H), tgt: V3(TX - 0.15, H + 0.8, 0), fov: 44 };
}
function shotD(t) { const u = easeOut(prog(t, SH.D, 22)); return { pos: V3(0.2 + n1(t) * 0.25, 1.4 + n2(t) * 0.2, lerp(14.6, 16.2, u)), tgt: V3(0.2, lerp(2.7, 3.1, u), 0), fov: 40 }; }
function cameraAt(t) {
  let c = t < SH.B ? shotA(t) : t < SH.HIT ? shotB(t) : t < SH.D ? shotC(t) : shotD(t);
  const sh = t >= SH.HIT ? Math.exp(-(t - SH.HIT) / 0.13) : 0;
  const sd = t >= SH.D ? Math.exp(-(t - SH.D) / 0.1) : 0;
  if (sh + sd > 0.01) { c.pos = c.pos.clone(); c.pos.x += Math.sin(t * 97) * 0.07 * (sh + sd); c.pos.y += Math.cos(t * 83) * 0.09 * (sh + sd); }
  const punch = 0.018 * kickPulse(t) + 0.04 * sh;
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}

// ------------------------------------------------------------------ actuación (12 fps)
const P4 = {
  stand: { lean: 2, head: -4, ua_l: 8, fa_l: 12, ua_r: -6, fa_r: 14, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  read: { lean: 6, head: 18, ua_l: 30, fa_l: 70, ua_r: -6, fa_r: 14, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  crouch: { lean: 38, head: 22, ua_l: 30, fa_l: 40, ua_r: 50, fa_r: 20, th_l: 80, sh_l: -140, th_r: 55, sh_r: -120 },
  sitPhone: { lean: 20, head: 36, ua_l: 34, fa_l: 82, ua_r: 42, fa_r: 74, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  fallen: { lean: -62, head: -12, ua_l: -35, fa_l: 10, ua_r: -25, fa_r: 15, th_l: 86, sh_l: -4, th_r: 80, sh_r: 4 },
  bend: { lean: 50, head: 20, ua_l: 60, fa_l: 20, ua_r: 60, fa_r: 20, th_l: 30, sh_l: -50, th_r: 20, sh_r: -40 },
  carry: { lean: 4, head: 6, ua_l: 60, fa_l: 60, ua_r: 60, fa_r: 60, th_l: -4, sh_l: 0, th_r: 6, sh_r: 0 },
  push: { lean: 14, head: 8, ua_l: 70, fa_l: 20, ua_r: 80, fa_r: 15, th_l: -18, sh_l: 0, th_r: 14, sh_r: -6 },
  slam: { lean: 34, head: 26, ua_l: 55, fa_l: 45, ua_r: 50, fa_r: 50, th_l: 45, sh_l: -80, th_r: 35, sh_r: -70 },
  ready: { lean: 4, head: -8, ua_l: -18, fa_l: 20, ua_r: -14, fa_r: 24, th_l: -8, sh_l: 0, th_r: 8, sh_r: 0 },
  lookUp: { lean: -4, head: -34, ua_l: 30, fa_l: 70, ua_r: -6, fa_r: 14, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
};
const mixP4 = (a, b, t) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k] ?? a[k], t); return o; };
const shake = (t, a, b, amp = 10) => (t > a && t < b ? amp * Math.sin((t - a) * Math.PI * 2 * 3) * Math.sin(Math.PI * prog(t, a, b)) : 0);
function heroCracks(t) {
  let g = 0;
  if (t >= EV.land) g = 1.05 * smooth(prog(t, EV.land + 0.1, EV.land + 0.6)) + 0.5 * Math.exp(-Math.max(0, t - EV.land - 0.4) / 0.4) * smooth(prog(t, EV.land + 0.1, EV.land + 0.4));
  if (t >= EV.weld - 0.05) g = lerp(1.05, 1.8, smooth(prog(t, EV.weld - 0.05, EV.weld + 0.05)));
  if (t >= SH.HIT) g = 1.2 + 0.8 * Math.exp(-(t - SH.HIT) / 0.25) + 0.6 * kickPulse(t);
  return g;
}

// ------------------------------------------------------------------ capa 2D (personaje + reflejo en el piso)
const mainCtx = ctx;
const layer = document.createElement('canvas'); layer.width = W; layer.height = H;
const lctx = layer.getContext('2d');
function withReflection(floorY, draw, reflA = 0.24) {
  lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.clearRect(0, 0, W, H);
  ctx = lctx; draw(); ctx = mainCtx;
  if (reflA > 0) {
    ctx.save(); ctx.translate(0, 2 * floorY); ctx.scale(1, -1); ctx.globalAlpha = reflA; ctx.filter = 'blur(2.5px)';
    ctx.drawImage(layer, 0, 0); ctx.restore();
  }
  ctx.drawImage(layer, 0, 0);
}
const S = (v) => project(v);                     // mundo -> pantalla
function blueprint(c, k, ang, dust = 0) {
  const w = 120 * k, h = 86 * k;
  ctx.save(); ctx.translate(c[0], c[1]); ctx.rotate(ang);
  ctx.shadowColor = 'rgba(90,170,255,0.9)'; ctx.shadowBlur = 22 * k;
  ctx.fillStyle = '#123a7a'; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(150,210,255,0.35)'; ctx.lineWidth = Math.max(1, 1.2 * k);
  for (let i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(-w / 2 + w * i / 8, -h / 2); ctx.lineTo(-w / 2 + w * i / 8, h / 2); ctx.stroke(); }
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + h * i / 6); ctx.lineTo(w / 2, -h / 2 + h * i / 6); ctx.stroke(); }
  // la torre perfecta... dibujada, nunca construida
  ctx.strokeStyle = '#e4f3ff'; ctx.lineWidth = Math.max(1.5, 2.4 * k);
  ctx.strokeRect(-w * 0.12, -h * 0.4, w * 0.24, h * 0.78);
  for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-w * 0.12, -h * 0.4 + h * 0.78 * i / 5); ctx.lineTo(w * 0.12, -h * 0.4 + h * 0.78 * i / 5); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(w * 0.22, -h * 0.4); ctx.lineTo(w * 0.22, h * 0.38); ctx.moveTo(w * 0.19, -h * 0.4); ctx.lineTo(w * 0.25, -h * 0.4); ctx.moveTo(w * 0.19, h * 0.38); ctx.lineTo(w * 0.25, h * 0.38); ctx.stroke();
  ctx.strokeStyle = '#cfe8ff'; ctx.lineWidth = Math.max(2, 3 * k); ctx.strokeRect(-w / 2, -h / 2, w, h);
  if (dust > 0) { ctx.fillStyle = `rgba(120,115,105,${0.45 * dust})`; ctx.fillRect(-w / 2, -h / 2, w, h); }
  ctx.restore();
  return { w, h };
}
function ruler(a, b, k) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(Math.atan2(dy, dx));
  ctx.fillStyle = '#0d0905'; ctx.fillRect(-2, -6 * k - 2, l + 4, 12 * k + 4);
  ctx.fillStyle = '#d9c9a0'; ctx.fillRect(0, -6 * k, l, 12 * k);
  ctx.fillStyle = '#3a2d1d'; for (let i = 1; i < 12; i++) ctx.fillRect(l * i / 12, -6 * k, Math.max(1, 1.2 * k), (i % 3 ? 4 : 7) * k);
  ctx.restore();
}
function phone(h, k, facing) {
  const pw = 16 * k, ph = 28 * k;
  ctx.save();
  const rg = ctx.createRadialGradient(h[0], h[1], 0, h[0], h[1], ph * 2.4);
  rg.addColorStop(0, 'rgba(80,150,255,0.5)'); rg.addColorStop(1, 'rgba(80,150,255,0)');
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rg; ctx.fillRect(h[0] - ph * 2.5, h[1] - ph * 2.5, ph * 5, ph * 5);
  ctx.globalCompositeOperation = 'source-over';
  ctx.translate(h[0], h[1]); ctx.rotate(facing * -0.9);
  ctx.fillStyle = '#0d0703'; ctx.fillRect(-pw / 2 - 2, -ph / 2 - 2, pw + 4, ph + 4);
  ctx.shadowColor = 'rgba(120,190,255,1)'; ctx.shadowBlur = 14 * k; ctx.fillStyle = '#bfe0ff'; ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
  ctx.restore();
}
function cobweb(c, r, k, seed, a = 1) {
  const rr = mulberry32(seed);
  ctx.save(); ctx.globalAlpha = 0.75 * a; ctx.strokeStyle = '#d8d4cc'; ctx.lineWidth = Math.max(0.8, 1.1 * k);
  const n = 7, ang = [];
  for (let i = 0; i < n; i++) ang.push(-Math.PI * 0.95 + (i / (n - 1)) * Math.PI * 0.9 + (rr() - 0.5) * 0.15);
  for (const g of ang) { ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[0] + Math.cos(g) * r, c[1] + Math.sin(g) * r); ctx.stroke(); }
  for (let ring = 1; ring <= 4; ring++) {
    ctx.beginPath();
    ang.forEach((g, i) => { const q = r * ring / 4.4 * (0.9 + rr() * 0.2); const x = c[0] + Math.cos(g) * q, y = c[1] + Math.sin(g) * q; i ? ctx.quadraticCurveTo((x + c[0]) / 2 * 0.02 + x * 0.98, (y + c[1]) / 2 * 0.02 + y * 0.98, x, y) : ctx.moveTo(x, y); });
    ctx.stroke();
  }
  ctx.restore();
}
function strand(a, b, k) { ctx.save(); ctx.globalAlpha = 0.6; ctx.strokeStyle = '#d8d4cc'; ctx.lineWidth = Math.max(0.8, k); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 12 * k, b[0], b[1]); ctx.stroke(); ctx.restore(); }

// ---- carril 1: PERFECCIÓN
function drawPerfection(t, fr) {
  const g = V3(LX[0] - 0.08, 0, 0.05), { p, k } = scaleAt(g);
  if (p[2] > 1) return;
  const final = t >= SH.D;
  const crouch = !final ? smooth(prog(t, 0.8, 0.98)) * (1 - smooth(prog(t, 1.62, 1.8))) + smooth(prog(t, 2.6, 2.78)) * (1 - smooth(prog(t, 3.2, 3.38))) : 0;
  let pose = mixP4(P4.read, P4.crouch, crouch);
  if (final) pose = { ...P4.lookUp };
  let hs = 0;
  if (!final) { hs = shake(t, 3.45, 3.95, 9) + shake(t, 4.35, 5.25, 11); if (t > 3.95 && t < 5.3) pose.head = lerp(pose.head, -2, smooth(prog(t, 3.95, 4.15)) * (1 - smooth(prog(t, 5.1, 5.3)))); }
  const bpPos = (J) => [J.sh[0] + 62 * J.k0, J.sh[1] + (final ? -8 : 18) * J.k0];
  const ik = [{ side: 'l', target: (J) => { const b = bpPos(J); return [b[0] - 40 * J.k0, b[1] + 18 * J.k0]; }, amt: crouch > 0.5 ? 0 : 1 }];
  const floorY = p[1];
  let rul = null;
  if (crouch > 0.5) {
    const f0 = [p[0] + 20 * k, floorY - 3 * k], f1 = [p[0] + 120 * k, floorY - 3 * k];
    rul = [f0, f1];
    const scr = (t > EV.pencil1[0] && t < EV.pencil1[1]) || (t > EV.pencil2[0] && t < EV.pencil2[1]) ? Math.sin(t * 60) * 10 * k : 0;
    ik.push({ side: 'r', target: [lerp(f0[0], f1[0], 0.6) + scr, floorY - 10 * k], amt: 1 });
  } else if (!final && t > EV.erase[0] && t < EV.erase[1]) {
    ik.push({ side: 'r', target: (J) => { const b = bpPos(J); return [b[0] + Math.sin(t * 38) * 22 * J.k0, b[1] + Math.cos(t * 38) * 6 * J.k0]; }, amt: 1 });
  }
  withReflection(floorY, () => {
    const J = drawStick(p, k, pose, { seed: 100 + fr * 3, facing: 1, color: final ? '#c9cdd3' : '#e3e9f2', back: final ? '#a9adb3' : '#c2c9d4', ink: '#0c0e12', glow: 'rgba(120,170,255,0.25)', ik, headShift: hs });
    if (crouch <= 0.5) {
      const b = bpPos(J); const bp = blueprint(b, k, final ? -0.12 : -0.05, final ? 1 : 0);
      if (!rul) ruler([J.ha_r[0] - 4 * k, J.ha_r[1] - 2 * k], [J.ha_r[0] + 8 * k, J.ha_r[1] + 72 * k], k);
      if (final) {   // telarañas: plano y cabeza, nunca se movió
        cobweb([b[0] - bp.w / 2, b[1] - bp.h / 2], 70 * k, k, 7, smooth(prog(t, SH.D, SH.D + 0.3)));
        cobweb([b[0] + bp.w / 2, b[1] + bp.h / 2], 55 * k, k, 9, smooth(prog(t, SH.D, SH.D + 0.3)));
        strand([J.head[0], J.head[1] - J.hr], [b[0] - bp.w / 2, b[1] - bp.h / 2], k);
        strand(J.ha_r, [p[0] - 30 * k, floorY], k);
        cobweb([J.neck[0], J.neck[1]], 40 * k, k, 13, 0.8);
      }
    } else {
      blueprint([p[0] + 150 * k, floorY - 12 * k], k * 0.8, -1.35);
      ruler(rul[0], rul[1], k);
    }
  });
}
// ---- carril 2: MAÑANA
function drawTomorrow(t, fr) {
  const hip = V3(LX[1] - 0.25, 0.44, 0.02), { p, k } = scaleAt(hip);
  if (p[2] > 1) return;
  const floorY = S(V3(LX[1] - 0.25, 0, 0.02))[1];
  const pose = { ...P4.sitPhone };
  const look = smooth(prog(t, 4.2, 4.4)) * (1 - smooth(prog(t, 5.25, 5.45)));
  pose.head = lerp(pose.head, -4, look);
  const hs = shake(t, 4.5, 5.2, 8);
  const phPt = (J) => [J.neck[0] + 52 * J.k0, J.neck[1] + 24 * J.k0];
  withReflection(floorY, () => {
    const J = drawStick(p, k, pose, {
      seed: 200 + fr, anchorHip: true, facing: 1, color: '#d6dbe3', back: '#b2b8c2', ink: '#0c0e12', glow: 'rgba(120,150,200,0.2)', headShift: hs,
      ik: [{ side: 'r', target: (J) => { const q = phPt(J); return [q[0] + 4 * J.k0, q[1] + 10 * J.k0]; }, amt: 1 }, { side: 'l', target: (J) => { const q = phPt(J); return [q[0] - 6 * J.k0, q[1] + 12 * J.k0]; }, amt: 1 }],
    });
    phone(phPt(J), k, 1);
    ctx.save(); ctx.fillStyle = 'rgba(95,150,235,0.3)'; ctx.beginPath(); ctx.arc(J.head[0], J.head[1], J.hr * 0.92, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  });
}
// ---- carril 3: ACCIÓN
function heroAct(t) {
  const hand = (v) => S(v);
  const res = { anchor: V3(HX3, 0, 0.05), hip: false, pose: { ...P4.stand }, ik: [], facing: 1 };
  if (t >= SH.HIT) {                                     // en la cima de la torre
    res.anchor = V3(TX - 0.04, topY(t), 0.05);
    let last = null; for (const b of BURSTS) if (b.t <= t) last = b;
    const d = last ? t - last.t : 9;
    res.pose = d < 0.1 ? { ...P4.slam } : mixP4(P4.slam, P4.ready, smooth(prog(d, 0.1, 0.3)));
    if (t < SH.HIT + 0.2) res.pose = mixP4(P4.push, P4.slam, smooth(prog(t, SH.HIT, SH.HIT + 0.1)));
    return res;
  }
  const b1 = B1.position, b2 = B2.position;
  const grip = (v, side) => hand(v.clone().add(V3(side * 0.3, 0.02, 0.1)));
  if (t < EV.pick1 + 0.05) { res.pose = mixP4(P4.stand, P4.bend, smooth(prog(t, 0.05, EV.pick1))); res.ik = [{ side: 'r', target: grip(b1, 1), amt: smooth(prog(t, 0.15, EV.pick1)) }, { side: 'l', target: grip(b1, -1), amt: smooth(prog(t, 0.15, EV.pick1)) }]; return res; }
  if (t < EV.place1 + 0.15) { res.pose = mixP4(P4.bend, P4.carry, smooth(prog(t, EV.pick1, EV.pick1 + 0.4))); res.ik = [{ side: 'r', target: grip(b1, 1), amt: 1 }, { side: 'l', target: grip(b1, -1), amt: 1 }]; return res; }
  if (t < EV.topple + 0.2) {                              // intenta sostener la pila que se tambalea
    res.pose = mixP4(P4.carry, P4.push, smooth(prog(t, EV.place1 + 0.15, EV.place1 + 0.5)));
    const top = S1.position;
    res.ik = [{ side: 'r', target: hand(top.clone().add(V3(-0.33, 0.05, 0.1))), amt: smooth(prog(t, 2.0, 2.3)) }, { side: 'l', target: hand(B1.position.clone().add(V3(-0.3, 0, 0.1))), amt: smooth(prog(t, 2.2, 2.5)) }];
    return res;
  }
  if (t < SH.B + 0.05) {                                  // se le cae encima
    const f = smooth(prog(t, EV.topple + 0.2, EV.land - 0.05));
    res.hip = true; res.anchor = V3(lerp(HX3, HX3 - 0.2, f), lerp(0.98, 0.14, f), 0.05);
    res.pose = mixP4(P4.push, P4.fallen, f);
    return res;
  }
  if (t < EV.pick2) {                                     // se levanta y se sacude el polvo
    const up = smooth(prog(t, SH.B + 0.05, 5.72));
    res.hip = true; res.anchor = V3(lerp(HX3 - 0.2, HX3, up), lerp(0.14, 0.98, up), 0.05);
    res.pose = mixP4(P4.fallen, P4.stand, up);
    if (t > 5.7) { const pt = Math.sin((t - 5.7) * Math.PI * 6); res.pose.ua_r = 40 + 25 * pt; res.pose.fa_r = 80; res.pose.ua_l = 30 - 20 * pt; res.pose.fa_l = 70; res.pose.head = 14; }
    return res;
  }
  if (t < EV.place2 + 0.1) {
    res.pose = t < EV.pick2 + 0.3 ? mixP4(P4.stand, P4.bend, smooth(prog(t, EV.pick2 - 0.15, EV.pick2))) : mixP4(P4.bend, P4.carry, smooth(prog(t, EV.pick2 + 0.3, EV.place2 - 0.2)));
    res.ik = [{ side: 'r', target: grip(b2, 1), amt: 1 }, { side: 'l', target: grip(b2, -1), amt: 1 }];
    return res;
  }
  // lo sostiene mientras tiembla, y lo aprieta con firmeza -> soldadura
  res.pose = mixP4(P4.push, { ...P4.push, lean: 24, head: 16 }, smooth(prog(t, 7.6, EV.weld)));
  res.ik = [{ side: 'r', target: hand(b2.clone().add(V3(-0.05, 0.16, 0.1))), amt: 1 }, { side: 'l', target: hand(b2.clone().add(V3(-0.3, 0.0, 0.1))), amt: 1 }];
  return res;
}
function drawAction(t, fr) {
  const act = heroAct(t);
  const { p, k } = scaleAt(act.anchor);
  if (p[2] > 1) return;
  const floorY = S(V3(act.anchor.x, 0, 0.05))[1];
  withReflection(floorY, () => {
    drawStick(p, k, act.pose, { seed: fr * 7 + 1, anchorHip: act.hip, facing: act.facing, cracks: heroCracks(t), ik: act.ik, weight: 1.05 });
  }, t >= SH.HIT ? 0 : 0.24);
  if (t >= EV.land + 0.1 && t < EV.land + 1.2) halo(p[0], p[1] - 40 * k, 140 * k, '255,190,90', 0.35 * Math.sin(Math.PI * prog(t, EV.land + 0.1, EV.land + 1.2)));
  // soldadura: chispa en la mano
  if (t >= EV.weld && t < EV.weld + 0.4) {
    const q = S(B2.position.clone().add(V3(-0.05, 0.16, 0.1)));
    halo(q[0], q[1], 80 * k, '255,200,110', 0.8 * (1 - prog(t, EV.weld, EV.weld + 0.4)));
  }
}
function halo(x, y, r, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
// etiquetas y contadores de los carriles
function laneLabels(t, alpha) {
  if (alpha <= 0.01) return;
  const names = ['PERFECCIÓN', 'MAÑANA', 'ACCIÓN'], cols = ['#9fcaff', '#bcc6d4', '#ffcf7a'];
  const n3 = t < EV.place1 ? 0 : t < EV.land ? 1 : t < EV.place2 ? 0 : t < SH.HIT ? 1 : towerNumber(t);
  const counts = [0, 0, n3];
  for (let i = 0; i < 3; i++) {
    const q = S(V3(LX[i] + (i === 2 ? 0.15 : 0), 0, 1.15));
    const size = clamp(30 * (q[1] > 0 ? 1 : 1), 24, 34);
    ctx.save(); ctx.globalAlpha = alpha; ctx.font = `800 ${size}px ${FONT}`; ctx.letterSpacing = '3px'; ctx.textAlign = 'center';
    const w = ctx.measureText(names[i]).width;
    const x = clamp(q[0], SAFE.left + w / 2 + 4, W - SAFE.right - w / 2 - 4);
    ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(4,4,6,0.9)'; ctx.strokeText(names[i], x, q[1] + 40);
    ctx.fillStyle = cols[i]; ctx.shadowColor = cols[i]; ctx.shadowBlur = 8; ctx.fillText(names[i], x, q[1] + 40);
    // contador de bloques
    const txt = i === 2 && counts[2] > 0 ? '#' + counts[2] : String(counts[i]);
    ctx.font = `900 ${size + 10}px ${FONT}`; ctx.shadowBlur = 0;
    ctx.lineWidth = 8; ctx.strokeText(txt, x, q[1] + 90);
    ctx.fillStyle = i === 2 && counts[2] > 0 ? '#ffd27a' : '#8a93a3'; ctx.fillText(txt, x, q[1] + 90);
    ctx.restore();
  }
}
function towerCounter(t) {
  const n = towerNumber(t);
  const q = S(V3(TX + 0.75, topY(t) - 0.6, 0.3));
  let pop = 0; for (const b of BURSTS) { const d = t - b.t; if (d >= 0 && d < 0.3) pop = Math.max(pop, 1 - d / 0.3); }
  ctx.save(); ctx.font = `900 ${Math.round(54 * (1 + 0.2 * pop))}px ${FONT}`; ctx.textAlign = 'left'; ctx.letterSpacing = '2px';
  const x = clamp(q[0], SAFE.left, W - SAFE.right - 190);
  ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(8,4,2,0.9)'; ctx.strokeText('#' + n, x, q[1]);
  ctx.fillStyle = '#ffd27a'; ctx.shadowColor = 'rgba(255,170,60,0.8)'; ctx.shadowBlur = 14; ctx.fillText('#' + n, x, q[1]);
  ctx.restore();
}

// ------------------------------------------------------------------ cuadro
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const kp = kickPulse(t);
  const fr = Math.floor(t * AFPS);

  const cam = cameraAt(t);
  camera.position.copy(cam.pos); camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(cam.tgt); camera.updateMatrixWorld();

  stonesAt(t); towerAt(t);
  // luz: la torre ilumina todo en ámbar; carriles 1 y 2 quedan en penumbra azul
  const build = t >= SH.HIT ? smooth(prog(t, SH.HIT, SH.HIT + 1.5)) : 0;
  const H3 = topY(t);
  spots[0].cm.uniforms.uOp.value = t >= SH.D ? 0.2 : 0.3; spots[1].cm.uniforms.uOp.value = t >= SH.D ? 0.18 : 0.28;
  spots[2].cm.uniforms.uOp.value = lerp(0.2, 0.55, build) + 0.1 * kp;
  spots[2].sp.intensity = lerp(22, 60, build) + 20 * kp;
  spots[2].pool.material.opacity = lerp(0.3, 0.6, build);
  towerLight.position.set(TX + 0.6, H3 + 1.2, 1.6);
  towerLight.intensity = build * (60 + 40 * kp);
  towerLight2.intensity = build * (8 + 6 * kp) + (t >= EV.weld && t < SH.HIT ? 6 * (1 - prog(t, EV.weld, SH.HIT + 0.2)) : 0);
  hemi.color.set('#8899bb').lerp(col('#ffb070'), build * 0.7); hemi.intensity = 0.25 + 0.35 * build;
  towerMesh.material.emissiveIntensity = 1.1 + 0.8 * kp;
  towerTopGlow.position.set(TX, H3 + 0.6, 0.2); towerTopGlow.material.opacity = build * (0.55 + 0.3 * kp);
  towerBeam.position.set(TX, H3 + 40, 0); towerBeam.scale.set(1, 80, 1); towerBeam.material.opacity = build * 0.12;
  renderer.toneMappingExposure = 1.0 + 0.12 * kp + (t >= SH.HIT ? 0.5 * Math.exp(-(t - SH.HIT) / 0.1) : 0);
  // chispas en la cima (cada bombo) y polvo del derrumbe
  {
    const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
    sparks.forEach((s, i) => {
      const b = BURSTS[s.k]; const dt = b ? t - b.t : -1;
      if (!(dt >= 0 && dt < s.life)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); return; }
      const y0 = BASE_Y + BH * (1 + b.c0 + b.n);
      pa.setXYZ(i, TX + s.vx * dt, y0 + s.vy * dt - 3.2 * dt * dt, s.vz * dt);
      const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * 1.6; ca.setXYZ(i, v, v * 0.72, v * 0.3);
    });
    pa.needsUpdate = true; ca.needsUpdate = true;
    const da = dustPts.geometry.attributes.position, dc = dustPts.geometry.attributes.color;
    dustP.forEach((d, i) => {
      const dt = t - EV.land + 0.05;
      if (!(dt >= 0 && dt < 2.4)) { da.setXYZ(i, 0, -999, 0); dc.setXYZ(i, 0, 0, 0); return; }
      const e = 1 - Math.exp(-dt * 2.2);
      da.setXYZ(i, HX3 + 0.2 + d.vx * e * 0.9, 0.1 + d.vy * e * 0.9 + 0.05 * Math.sin(t + d.ph), 0.1 + d.vz * e);
      const v = (1 - dt / 2.4) * 0.25 * (0.5 + d.sz); dc.setXYZ(i, v, v * 0.85, v * 0.7);
    });
    da.needsUpdate = true; dc.needsUpdate = true;
  }

  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(glCanvas, 0, 0);

  if (t < SH.B || t >= SH.D) { drawPerfection(tq, fr); drawTomorrow(tq, fr); }
  if (t < SH.D) drawAction(tq, fr);
  if (t < SH.B || t >= SH.D) laneLabels(t, 1);
  if (t >= SH.B && t < SH.HIT) laneLabels(t, 0);
  if (t >= SH.HIT && t < SH.D) towerCounter(t);

  if (t >= SH.HIT && t < SH.HIT + 0.5) {
    const a = 0.35 * Math.exp(-(t - SH.HIT) / 0.1);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,190,90,${a})`; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  {
    const rg = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.3, W / 2, H * 0.5, H * 0.78);
    rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(2,2,3,0.6)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  }
  caption('EL PLAN PERFECTO NO CONSTRUYE NADA.', 330, Math.min(smooth(prog(t, 0.3, 0.8)), 1 - smooth(prog(t, 5.15, 5.45))));
  const pop = (t0) => Math.exp(-Math.max(0, t - t0) / 0.12) * (t >= t0 ? 1 : 0);
  { const a = smooth(prog(t, SH.TXT1 - 0.1, SH.TXT1 + 0.1)); if (a > 0) { const g = ctx.createLinearGradient(0, 250, 0, 470); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, `rgba(3,2,2,${0.6 * a})`); g.addColorStop(0.75, `rgba(3,2,2,${0.6 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 250, W, 220); } }
  caption('MEJOR UN INTENTO HORRIBLE HOY', 330, smooth(prog(t, SH.TXT1, SH.TXT1 + 0.12)), '#f4e7cf', 56, pop(SH.TXT1));
  caption('QUE UN PLAN PERFECTO NUNCA.', 412, smooth(prog(t, SH.TXT2, SH.TXT2 + 0.12)), '#ffcf73', 56, pop(SH.TXT2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH.HIT = TL.hit;
  MAIN_K = TL.kicks.filter((k) => k.s >= 0.5);
  const kt = MAIN_K.map((k) => k.t);
  const near = (x) => kt.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
  SH.D = near(16.6); SH.TXT1 = near(17.2); SH.TXT2 = near(18.75);
  // ráfagas de bloques: crecen con cada bombo; la cuenta llega a #100 justo antes del plano final
  const before = MAIN_K.filter((k) => k.t < SH.D);
  const raw = before.map((_, i) => 1 + 0.066 * i * i);
  const sum = raw.reduce((a, b) => a + b, 0);
  let c0 = 0;
  BURSTS = before.map((k, i) => { const n = Math.max(1, Math.round(raw[i] * 98 / sum)); const b = { t: k.t, n, c0 }; c0 += n; return b; });
  BURSTS[BURSTS.length - 1].n += 99 - c0; c0 = 99;
  for (const k of MAIN_K.filter((k) => k.t >= SH.D)) { BURSTS.push({ t: k.t, n: 8, c0 }); c0 += 8; }
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  return { cuts: SH, bursts: BURSTS.map((b) => [b.t, b.n]), final: c0 + 1 };
};
window.__ready = true;
