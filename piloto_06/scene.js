// PILOTO 06 (ES) - "EL MISMO GOLPE" - pantalla dividida 50/50
// ARRIBA (ESCAPAR): huye de la roca y queda encerrado bajo la lluvia fría.
// ABAJO (ENFRENTAR): frena la roca, la parte en bloques kintsugi y con ellos construye una escalera hacia el amanecer.
// Three.js (dos cámaras, una por panel, a 30 fps) + stickmen 2D de tinta (Canvas 2D, animados a 12 fps).
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const W = 1080, H = 1920, PH = 960;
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

// ------------------------------------------------------------------ renderer (un lienzo, dos paneles)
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
scene.fog = new THREE.FogExp2(col('#050608'), 0.03);
const camTop = new THREE.PerspectiveCamera(40, W / PH, 0.05, 600);
const camBot = new THREE.PerspectiveCamera(40, W / PH, 0.05, 600);

function dotTexture(hard = 0.25) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(hard, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const DOT = dotTexture(0.2), SOFT = dotTexture(0.02);
function rockCanvas(seed, base = [92, 96, 104], strata = false, size = 512) {
  const r = mulberry32(seed);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, size, size);
  for (let i = 0; i < size * 6; i++) {
    const v = r() * 60 - 30;
    g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.35)`;
    const s = 2 + r() * (size / 40);
    g.fillRect(r() * size, r() * size, s, s * (strata ? 0.35 : 1));
  }
  g.strokeStyle = 'rgba(10,10,12,0.45)'; g.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    let x = r() * size, y = r() * size; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (r() - 0.5) * size * 0.12; y += (strata ? 0.3 : 1) * (r() - 0.5) * size * 0.12; g.lineTo(x, y); }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function crackCanvas(seed, lines = 9, size = 512) {
  const e = document.createElement('canvas'); e.width = e.height = size;
  const g = e.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, size, size);
  const r = mulberry32(seed); g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.lineCap = 'round';
  for (let k = 0; k < lines; k++) {
    let x = r() * size, y = r() * size; g.lineWidth = 3 + r() * 5; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 8; s++) { x += (r() - 0.5) * size * 0.25; y += (r() - 0.5) * size * 0.25; g.lineTo(x, y); }
    g.stroke();
  }
  return new THREE.CanvasTexture(e);
}

// ------------------------------------------------------------------ cielo (domo por panel)
const skyMat = new THREE.ShaderMaterial({
  uniforms: { uTop: { value: col('#04070c') }, uHor: { value: col('#0d1520') }, uSun: { value: V3(-0.2, 0.06, -1).normalize() }, uSunAmt: { value: 0 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSun; uniform float uSunAmt; varying vec3 vD;
    void main(){
      vec3 d = normalize(vD); float h = d.y;
      float hz = pow(1.0 - clamp(h, 0.0, 1.0), 5.0);
      vec3 c = mix(uTop, uHor, hz);
      float s = max(dot(d, uSun), 0.0);
      float disc = smoothstep(0.99500, 0.99590, s);
      c += uSunAmt * (vec3(1.0, 0.46, 0.1) * disc * 1.6 + vec3(1.0, 0.42, 0.1) * pow(s, 40.0) * 1.0 + vec3(1.0, 0.4, 0.12) * pow(s, 5.0) * 0.35);
      if (h < 0.0) c *= 0.5;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 64, 32), skyMat);
sky.renderOrder = -10; scene.add(sky);

// ------------------------------------------------------------------ el barranco (se construye dos veces: arriba y abajo)
// suelo y=0 entre el acantilado (x=-3.3) y el pie de la pendiente (x=1.6); pendiente a la derecha; muro de fondo.
const ANG = 0.42, TANA = Math.tan(ANG), X_FOOT = 1.6, CLIFF_X = -3.3, CLIFF_H = 4.2, RR = 1.3;
const ys = (x) => Math.max(0, (x - X_FOOT) * TANA);
const coneMat = (c) => new THREE.ShaderMaterial({
  uniforms: { uCol: { value: col(c) }, uOp: { value: 0.2 }, uH: { value: 11 } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uCol; uniform float uOp; uniform float uH; varying vec3 vP;
    void main(){ float y = clamp(vP.y / uH + 0.5, 0.0, 1.0); float a = uOp * pow(1.0 - y, 1.3) * (0.3 + 0.7 * y * 1.6);
      gl_FragColor = vec4(uCol * a, a); }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
});
function makeRock(seed) {
  let g = new THREE.IcosahedronGeometry(RR, 5);
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g);
  const pa = g.attributes.position, uv = new Float32Array(pa.count * 2), r = mulberry32(seed), ph = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < pa.count; i++) {
    const d = V3(pa.getX(i), pa.getY(i), pa.getZ(i)).normalize();
    const n = 1 + 0.07 * Math.sin(d.x * 5 + d.y * 3 + ph[0]) + 0.05 * Math.sin(d.z * 7 - d.x * 4 + ph[1]) + 0.03 * Math.sin(d.y * 11 + d.z * 6 + ph[2]) + 0.015 * Math.sin(d.x * 23 + d.z * 19);
    const v = d.clone().multiplyScalar(RR * n); pa.setXYZ(i, v.x, v.y, v.z);
    uv[i * 2] = 0.5 + Math.atan2(d.z, d.x) / (2 * Math.PI) * 2; uv[i * 2 + 1] = 0.5 + Math.asin(clamp(d.y, -1, 1)) / Math.PI * 2;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map: rockCanvas(seed, [104, 100, 96]), roughness: 0.95, emissive: col('#ffa040'), emissiveMap: crackCanvas(seed + 1, 12), emissiveIntensity: 0 });
  return new THREE.Mesh(g, mat);
}
function buildRavine(X0, tint) {
  const g = new THREE.Group(); g.position.set(X0, 0, 0); scene.add(g);
  const groundTex = rockCanvas(3, tint.ground); groundTex.repeat.set(3, 3);
  const cliffTex = rockCanvas(7, tint.cliff, true); cliffTex.repeat.set(2.5, 1.6);
  const mGround = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 });
  const mCliff = new THREE.MeshStandardMaterial({ map: cliffTex, roughness: 1 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(CLIFF_X * -1 + X_FOOT + 0.4, 1, 18), mGround);
  floor.position.set((CLIFF_X + X_FOOT) / 2, -0.5, 4); g.add(floor);
  const slope = new THREE.Mesh(new THREE.BoxGeometry(16, 1, 18), mGround);
  slope.rotation.z = ANG; slope.position.set(X_FOOT + Math.cos(ANG) * 8 + Math.sin(ANG) * 0.5, Math.sin(ANG) * 8 - Math.cos(ANG) * 0.5, 4); g.add(slope);
  const cliff = new THREE.Mesh(new THREE.BoxGeometry(30, CLIFF_H, 18), mCliff);
  cliff.position.set(CLIFF_X - 15, CLIFF_H / 2, 4); g.add(cliff);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(30, 0.08, 18), new THREE.MeshStandardMaterial({ color: col(tint.lip), roughness: 0.8 }));
  lip.position.set(CLIFF_X - 15, CLIFF_H + 0.04, 4); g.add(lip);
  const back = new THREE.Mesh(new THREE.BoxGeometry(60, CLIFF_H, 4), mCliff);
  back.position.set(0, CLIFF_H / 2, -6.5); g.add(back);
  const plateau = new THREE.Mesh(new THREE.PlaneGeometry(800, 400), new THREE.MeshStandardMaterial({ color: col(tint.plateau), roughness: 1 }));
  plateau.rotation.x = -Math.PI / 2; plateau.position.set(-100, CLIFF_H, -205); g.add(plateau);
  // piedras sueltas
  const r = mulberry32(tint.seed), N = 50;
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: col(tint.pebble), roughness: 1, flatShading: true }), N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) {
    const x = CLIFF_X + 0.2 + r() * 11, z = -4 + r() * 2.8, s = 0.05 + r() ** 3 * 0.35;
    e.set(r() * 3, r() * 3, r() * 3); q.setFromEuler(e); m.compose(V3(x, ys(x) + s * 0.3, z), q, V3(s, s * 0.6, s)); im.setMatrixAt(i, m);
  }
  g.add(im);
  // foco cenital con cono volumétrico (como un escenario)
  const spot = new THREE.SpotLight(col(tint.spot), 60, 0, 0.68, 0.85, 0);
  spot.position.set(0.4, 11, 2.5); spot.target.position.set(0.2, 0, 0); g.add(spot); g.add(spot.target);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(4.2, 11, 48, 1, true), coneMat(tint.spot));
  cone.position.set(0.4, 5.5, 0.2); g.add(cone);
  const hemi = new THREE.HemisphereLight(col(tint.hemi), col('#050505'), 0.35); g.add(hemi);
  const fill = new THREE.PointLight(col(tint.spot), 12, 30, 1.4); g.add(fill);
  const sun = new THREE.DirectionalLight(col('#ffb060'), 0); sun.position.set(-20, 12, -40); sun.target.position.set(-2, 2, 0); g.add(sun); g.add(sun.target);
  const rock = makeRock(tint.seed + 30); g.add(rock);
  return { g, spot, cone, hemi, fill, sun, rock, X0 };
}
const TOP = buildRavine(0, { ground: [58, 64, 74], cliff: [52, 58, 68], lip: '#2a3038', plateau: '#0c0f14', pebble: '#3e4552', spot: '#7d9cc8', hemi: '#6d7f99', seed: 11 });
const BOT = buildRavine(200, { ground: [70, 66, 62], cliff: [62, 58, 54], lip: '#3a332c', plateau: '#14100c', pebble: '#4c4640', spot: '#a89a8a', hemi: '#8a8178', seed: 11 });

// bloques de la roca partida (solo abajo): piedra con vetas de oro kintsugi
const NB = 9, BW = 0.86, BHh = 0.47, BD = 0.78;
const blockMat = new THREE.MeshStandardMaterial({ map: BOT.rock.material.map, roughness: 0.92, emissive: col('#ffa040'), emissiveMap: crackCanvas(77, 7, 256), emissiveIntensity: 1.2 });
const blocks = [], seams = [];
{
  const r = mulberry32(17);
  for (let i = 0; i < NB; i++) {
    const geo = new THREE.BoxGeometry(BW * (0.94 + r() * 0.12), BHh, BD * (0.9 + r() * 0.2), 2, 2, 2);
    const pa = geo.attributes.position;
    for (let k = 0; k < pa.count; k++) pa.setXYZ(k, pa.getX(k) * (1 + (r() - 0.5) * 0.06), pa.getY(k) * (1 + (r() - 0.5) * 0.08), pa.getZ(k) * (1 + (r() - 0.5) * 0.06));
    geo.computeVertexNormals();
    const b = new THREE.Mesh(geo, blockMat); b.visible = false; BOT.g.add(b); blocks.push(b);
    const s = new THREE.Mesh(new THREE.BoxGeometry(BW * 0.96, 0.03, BD * 0.92), new THREE.MeshBasicMaterial({ color: col('#ffc463'), toneMapped: false })); s.visible = false; BOT.g.add(s); seams.push(s);
  }
}

// ------------------------------------------------------------------ partículas (solo panel inferior): chispas, polvo, motas doradas
function points(n, size, map, front = true) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  p.frustumCulled = false; scene.add(p); return p;
}
const SPARK_N = 1800, DUST_N = 900, MOTE_N = 500;
const sparkPts = points(SPARK_N, 0.06, DOT), dustPts = points(DUST_N, 0.26, SOFT), motePts = points(MOTE_N, 0.04, DOT);
dustPts.material.toneMapped = true;
const motes = [];
{ const r = mulberry32(99); for (let i = 0; i < MOTE_N; i++) motes.push({ x: r(), y: r(), z: r(), ph: r() * 6.28, sp: 0.3 + r(), sz: r() }); }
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
  const pass = (outline) => {
    const r2 = opt.clean ? () => 0.5 : mulberry32(opt.seed);
    const ex = outline ? Math.max(3, w * 0.42) : 0;
    for (const [a, b] of bones('l')) inkStroke(a, b, w + ex, r2, outline ? ink : back);
    inkStroke(J.hip, J.neck, wT + ex, r2, outline ? ink : ivory);
    for (const [a, b] of bones('r')) inkStroke(a, b, w + ex, r2, outline ? ink : ivory);
    inkHead(J.head, hr + ex / 2, r2, outline ? ink : ivory);
  };
  ctx.save();
  if (opt.alpha !== undefined) ctx.globalAlpha = opt.alpha;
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

// ------------------------------------------------------------------ proyección por panel
let CAM = camTop, PY = 0, curX0 = 0;
function project(v) { const p = v.clone().project(CAM); return [(p.x + 1) / 2 * W, PY + (1 - p.y) / 2 * PH, p.z]; }
function scaleAt(world, height = 1.8) {
  const a = project(world), b = project(world.clone().add(V3(0, height, 0)));
  const right = new THREE.Vector3().setFromMatrixColumn(CAM.matrixWorld, 0).multiplyScalar(height);
  const c = project(world.clone().add(right));
  return { p: a, k: Math.max(Math.abs(a[1] - b[1]), 0.8 * Math.hypot(c[0] - a[0], c[1] - a[1])) / RIG_H };
}
const S = (v) => project(v.clone().add(V3(curX0, 0, 0)));

// ------------------------------------------------------------------ guion
let EV = null, SH = null, BEATS = [], PLACE = [];
const T = { HIT: 9.0, END: 23.0 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b.t; if (d >= 0 && d < 0.6) p = Math.max(p, (b.s ?? 1) * Math.exp(-d / tau)); } return p; }
const kickPulse = (t) => (t >= T.HIT ? pulseFrom(BEATS, t, 0.09) : 0);
const MPU = 1.8 / RIG_H;
const STAND_HIP = (64 + 64) * MPU;
const mix = mixP;
function stepIdx(t, steps) {
  const d0 = steps.length > 1 ? steps[1] - steps[0] : 0.5;
  const s = [steps[0] - d0, ...steps];
  if (t <= s[0]) return 0;
  for (let i = 0; i < s.length - 1; i++) if (t < s[i + 1]) return i + (t - s[i]) / (s[i + 1] - s[i]);
  return s.length - 1;
}
function walk(base, ph, amp, knee = 1.3) {
  const p = { ...base }, s = Math.sin(ph), c = Math.cos(ph);
  p.th_l = base.th_l + amp * s; p.th_r = base.th_r - amp * s;
  p.sh_l = base.sh_l - amp * knee * Math.max(0, c); p.sh_r = base.sh_r - amp * knee * Math.max(0, -c);
  p.ua_l = base.ua_l - amp * 0.9 * s; p.ua_r = base.ua_r + amp * 0.9 * s;
  return p;
}
const shake = (t, a, b, amp = 10) => (t > a && t < b ? amp * Math.sin((t - a) * Math.PI * 2 * 3.5) * Math.sin(Math.PI * prog(t, a, b)) : 0);
const P6 = {
  stand: { lean: 1, head: -4, ua_l: 8, fa_l: 10, ua_r: -6, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  alert: { lean: -4, head: -16, ua_l: 20, fa_l: 30, ua_r: 15, fa_r: 35, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  startle: { lean: -10, head: -18, ua_l: 150, fa_l: 25, ua_r: 140, fa_r: 35, th_l: -8, sh_l: 0, th_r: 10, sh_r: -6 },
  run: { lean: 20, head: -2, ua_l: 0, fa_l: 70, ua_r: 0, fa_r: 70, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  backed: { lean: -6, head: -10, ua_l: 120, fa_l: 40, ua_r: 110, fa_r: 50, th_l: -6, sh_l: 0, th_r: 8, sh_r: 0 },
  cower: { lean: 34, head: 34, ua_l: 160, fa_l: 70, ua_r: 165, fa_r: 65, th_l: 62, sh_l: -125, th_r: 54, sh_r: -115 },
  crouchLook: { lean: 14, head: -22, ua_l: 55, fa_l: 75, ua_r: 60, fa_r: 70, th_l: 72, sh_l: -150, th_r: 62, sh_r: -142 },
  sitDefeat: { lean: 32, head: 46, ua_l: 72, fa_l: 38, ua_r: 66, fa_r: 44, th_l: 112, sh_l: -100, th_r: 104, sh_r: -96 },
  brace: { lean: 22, head: -6, ua_l: 100, fa_l: 20, ua_r: 95, fa_r: 25, th_l: -24, sh_l: 0, th_r: 26, sh_r: -26 },
  pushHard: { lean: 42, head: 8, ua_l: 90, fa_l: 10, ua_r: 90, fa_r: 10, th_l: -38, sh_l: 0, th_r: 30, sh_r: -42 },
  pushKneel: { lean: 50, head: 14, ua_l: 90, fa_l: 10, ua_r: 90, fa_r: 10, th_l: -52, sh_l: -18, th_r: 78, sh_r: -118 },
  windup: { lean: 24, head: -8, ua_l: 90, fa_l: 10, ua_r: -140, fa_r: -50, th_l: -42, sh_l: 0, th_r: 48, sh_r: -62 },
  punch: { lean: 36, head: 0, ua_l: -40, fa_l: 50, ua_r: 92, fa_r: 0, th_l: -46, sh_l: 0, th_r: 40, sh_r: -30 },
  pull: { lean: 4, head: -26, ua_l: -18, fa_l: 22, ua_r: 150, fa_r: 12, th_l: -6, sh_l: 0, th_r: 8, sh_r: 0 },
  slam: { lean: 18, head: 14, ua_l: 60, fa_l: 40, ua_r: 70, fa_r: 30, th_l: -6, sh_l: 0, th_r: 20, sh_r: -30 },
  stepUp: { lean: 12, head: -10, ua_l: 20, fa_l: 30, ua_r: -20, fa_r: 30, th_l: -6, sh_l: 0, th_r: 72, sh_r: -88 },
  tall: { lean: -2, head: -8, ua_l: 14, fa_l: 8, ua_r: -12, fa_r: 8, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  power: { lean: -4, head: -16, ua_l: -44, fa_l: -12, ua_r: 46, fa_r: 12, th_l: -13, sh_l: 0, th_r: 13, sh_r: 0 },
};

// ------------------------------------------------------------------ posiciones
const MAN0 = -0.3, PLANT_X = 0.35, PUSHED_X = -0.45, TRAP_X = -2.62;
const ROCK_X0 = 7.4, ROCK_TOP_END = 1.0, ROCK_BOT_END = PLANT_X + 1.72, ROCK_BOT_PUSHED = PUSHED_X + 1.66;
const rockY = (x) => Math.max(RR, (x - X_FOOT) * TANA + RR / Math.cos(ANG));
function rockTopAt(t) {
  const s = prog(t, EV.roll0, EV.impact) ** 1.7;
  let x = lerp(ROCK_X0, ROCK_TOP_END, s), y = rockY(x);
  if (t >= EV.impact) y -= 0.16 * smooth(prog(t, EV.impact, EV.impact + 0.12));         // se clava en el suelo
  const bounce = t >= EV.impact ? 0.12 * Math.max(0, Math.sin(Math.PI * prog(t, EV.impact, EV.impact + 0.2))) : 0;
  return { p: V3(x, y + bounce, 0), rot: (ROCK_X0 - x) / RR + (t >= EV.impact ? 0.08 * Math.sin(Math.PI * prog(t, EV.impact, EV.impact + 0.3)) : 0) };
}
function rockBotAt(t) {
  if (t < EV.impact) { const s = prog(t, EV.roll0, EV.impact) ** 1.7; const x = lerp(ROCK_X0, ROCK_BOT_END, s); return { p: V3(x, rockY(x), 0), rot: (ROCK_X0 - x) / RR }; }
  const u = easeInOut(prog(t, EV.impact + 0.15, EV.fist));
  const x = lerp(ROCK_BOT_END, ROCK_BOT_PUSHED, u) + Math.sin(t * 47) * 0.012 * prog(t, 6.5, 9);
  return { p: V3(x, rockY(x), 0), rot: (ROCK_X0 - x) / RR };
}
// escalera: bloque i sube hacia el acantilado
const stairPos = (i) => V3(-0.78 - 0.27 * i, BHh * (i + 0.5), 0.05 + (i % 2 ? 0.04 : -0.04));
const stairTop = (i) => stairPos(i).y + BHh / 2;
const pilePos = (() => { const r = mulberry32(5); return Array.from({ length: NB }, (_, i) => V3(0.15 + (i % 3) * 0.62 + (r() - 0.5) * 0.15, BHh / 2, -0.9 + Math.floor(i / 3) * 0.75 + (r() - 0.5) * 0.15)); })();
const pileRot = (() => { const r = mulberry32(6); return Array.from({ length: NB }, () => [(r() - 0.5) * 0.3, (r() - 0.5) * 1.2, (r() - 0.5) * 0.2]); })();
function blocksAt(t) {
  for (let i = 0; i < NB; i++) {
    const b = blocks[i], s = seams[i];
    if (t < T.HIT) { b.visible = false; s.visible = false; continue; }
    b.visible = true;
    const rc = rockBotAt(T.HIT - 0.001).p;
    const startOff = V3(((i % 3) - 1) * 0.55, (Math.floor(i / 3) - 1) * 0.45, ((i * 7) % 3 - 1) * 0.3);
    const p0 = rc.clone().add(startOff), p1 = pilePos[i], pl = PLACE[i];
    let pos, rot;
    if (t < T.HIT + 0.45) {                                   // se parte: los bloques saltan al suelo
      const u = prog(t, T.HIT, T.HIT + 0.45);
      pos = p0.clone().lerp(p1, easeOut(u)); pos.y += Math.sin(Math.PI * u) * (0.7 + 0.3 * (i % 3)) + (1 - u) * 0.0;
      rot = pileRot[i].map((a) => a * u + (1 - u) * 0.6 * Math.sin(i));
    } else if (t < pl - 0.3) { pos = p1.clone(); rot = pileRot[i]; }
    else if (t < pl) {                                        // vuela a su escalón (él lo jala con el brazo)
      const u = prog(t, pl - 0.3, pl), e = easeInOut(u);
      pos = p1.clone().lerp(stairPos(i), e); pos.y += Math.sin(Math.PI * u) * 1.1;
      rot = pileRot[i].map((a) => a * (1 - e));
    } else { pos = stairPos(i); rot = [0, (i % 2 ? 0.05 : -0.05), (i % 3 - 1) * 0.02]; }
    b.position.copy(pos); b.rotation.set(rot[0], rot[1], rot[2]);
    s.visible = t >= pl; if (s.visible) { s.position.copy(stairPos(i)).add(V3(0, -BHh / 2, 0)); s.scale.set(1, 1, 1); }
  }
}

// ------------------------------------------------------------------ actuación: ARRIBA (ESCAPAR)
function topAct(t) {
  const r = { anchor: V3(MAN0, 0, 0.35), hip: false, facing: 1, pose: { ...P6.stand }, ik: [], dark: 0, g: 0, color: '#dfe5ee', back: '#b9c2cf', ink: '#0b0e13', glow: 'rgba(120,150,200,0.2)' };
  const n = EV.notice;
  if (t < n) return r;
  if (t < 2.05) {
    const u = smooth(prog(t, n, n + 0.25));
    r.pose = mix(P6.alert, P6.startle, smooth(prog(t, 1.45, 1.6)));
    if (t < 1.45) r.pose = mix(P6.stand, P6.alert, u);
    r.headShift = shake(t, 1.6, 2.05, 9);
    return r;
  }
  const st = EV.flee_steps, idx = stepIdx(t, st);
  if (t < st[st.length - 1] + 0.15) {                         // da la vuelta y huye
    r.facing = -1;
    r.anchor = V3(lerp(MAN0, TRAP_X, idx / st.length), 0, 0.35);
    r.pose = walk(P6.run, Math.PI * idx * 1.0 + Math.PI / 2, 34, 1.6);
    if (t < 2.2) r.pose = mix(P6.startle, r.pose, smooth(prog(t, 2.05, 2.2)));
    return r;
  }
  r.anchor = V3(TRAP_X, 0, 0.35);
  if (t < EV.impact) {                                        // acorralado contra la pared, mira la roca
    r.pose = mix(walk(P6.run, Math.PI * st.length + Math.PI / 2, 34, 1.6), P6.backed, smooth(prog(t, st[st.length - 1] + 0.15, 4.1)));
    r.facing = t < 3.95 ? -1 : 1;
    return r;
  }
  if (t < 5.5) { r.pose = mix(P6.backed, P6.cower, smooth(prog(t, EV.impact - 0.05, EV.impact + 0.12))); r.headShift = shake(t, 5.0, 5.4, 4); return r; }
  if (t < T.HIT + 0.5) { r.pose = mix(P6.cower, P6.crouchLook, smooth(prog(t, 5.5, 6.1))); return r; }
  // derrotado: se sienta en la lluvia y no avanza ni un centímetro
  const u = smooth(prog(t, T.HIT + 0.5, T.HIT + 1.3));
  if (u < 1) { r.pose = mix(P6.crouchLook, P6.sitDefeat, u); r.hip = false; return r; }
  r.hip = true; r.anchor = V3(TRAP_X, 0.2, 0.35);
  r.pose = { ...P6.sitDefeat };
  const look = smooth(prog(t, 13.2, 13.6)) * (1 - smooth(prog(t, 14.4, 14.9)));     // levanta la vista a la roca... y la baja
  r.pose.head = lerp(46, -10, look); r.pose.lean = lerp(32, 18, look) + Math.sin(t * 1.3) * 1.5;
  return r;
}
// el anclaje del sentado: lo calculamos para que no salte al pasar de pies a cadera
function topActFixed(t) {
  const r = topAct(t);
  if (r.hip === false && t >= T.HIT + 0.5 && t < T.HIT + 1.3) { /* transición en pies */ }
  return r;
}

// ------------------------------------------------------------------ actuación: ABAJO (ENFRENTAR)
function botAct(t) {
  const r = { anchor: V3(MAN0, 0, 0.35), hip: false, facing: 1, pose: { ...P6.stand }, ik: [], dark: 0, g: 0 };
  const n = EV.notice, kp = kickPulse(t);
  if (t < n) return r;
  const st = EV.plant_steps;
  if (t < EV.impact) {                                        // se planta firme frente a la pendiente
    const idx = stepIdx(t, st);
    r.anchor = V3(lerp(MAN0, PLANT_X, idx / st.length), 0, 0.35);
    if (t < st[0] - 0.45) r.pose = mix(P6.stand, P6.alert, smooth(prog(t, n, n + 0.25)));
    else if (t < st[st.length - 1]) r.pose = walk(mix(P6.alert, P6.brace, 0.5), Math.PI * idx + Math.PI / 2, 18);
    else r.pose = mix(P6.brace, P6.pushHard, smooth(prog(t, EV.impact - 0.25, EV.impact)) * 0.3);
    r.pose = t >= st[st.length - 1] ? mix(r.pose, P6.brace, smooth(prog(t, st[st.length - 1], st[st.length - 1] + 0.3))) : r.pose;
    if (t > 4.4) { const rc = rockBotAt(t).p; const amt = smooth(prog(t, 4.6, EV.impact)); r.ik = [{ side: 'r', target: S(rc.clone().add(V3(-RR * 0.95, 0.25, 0.3))), amt }, { side: 'l', target: S(rc.clone().add(V3(-RR * 0.98, -0.1, 0.3))), amt }]; }
    return r;
  }
  if (t < T.HIT) {                                            // lo empuja hacia atrás; grietas por el esfuerzo
    const rc = rockBotAt(t).p;
    const u = easeInOut(prog(t, EV.impact + 0.15, EV.fist));
    r.anchor = V3(lerp(PLANT_X, PUSHED_X, u), 0, 0.35);
    r.pose = mix(P6.pushHard, P6.pushKneel, smooth(prog(t, 5.3, 8.2)));
    r.headShift = shake(t, 5.0, 5.3, 4) + Math.sin(t * 40) * 1.5 * prog(t, 6, 8.5);
    r.dark = smooth(prog(t, 5.6, 6.6));
    r.g = 0.55 * smooth(prog(t, 6.8, 8.3)) + 1.3 * smooth(prog(t, EV.fist, EV.fist + 0.18));
    let ikR = 1;
    if (t >= EV.fist) {                                       // 8.5 s: el puño de oro se alza
      const w = smooth(prog(t, EV.fist, EV.fist + 0.2));
      r.pose = mix(r.pose, P6.windup, w); ikR = 1 - w;
      r.fist = w;
      if (t >= T.HIT - 0.06) { r.pose = mix(P6.windup, P6.punch, smooth(prog(t, T.HIT - 0.06, T.HIT))); }
    }
    r.ik = [{ side: 'r', target: S(rc.clone().add(V3(-RR * 0.95, 0.35, 0.3))), amt: ikR }, { side: 'l', target: S(rc.clone().add(V3(-RR * 0.99, -0.05, 0.3))), amt: 1 }];
    return r;
  }
  r.dark = 1;
  r.g = 1.25 + 0.8 * Math.exp(-(t - T.HIT) / 0.3) + 0.5 * kp;
  if (t < PLACE[0] - 0.3) {                                   // golpe y remate
    r.anchor = V3(PUSHED_X, 0, 0.35);
    r.pose = mix(P6.punch, P6.stand, smooth(prog(t, T.HIT + 0.15, T.HIT + 0.4)));
    r.fist = 1 - smooth(prog(t, T.HIT + 0.1, T.HIT + 0.4));
    if (t > T.HIT + 0.3) { r.facing = -1; r.pose = mix(r.pose, P6.tall, 0.6); }
    return r;
  }
  // construye la escalera: jala cada bloque en el beat y sube a él
  r.facing = -1;
  let i = -1; for (let k = 0; k < NB; k++) if (t >= PLACE[k] - 0.3) i = k;
  const pl = PLACE[i];
  const standOn = (k) => (k < 0 ? V3(PUSHED_X, 0, 0.35) : V3(stairPos(k).x + 0.02, stairTop(k), 0.35));
  const from = standOn(i - 1), to = standOn(i);
  const up = smooth(prog(t, pl + 0.06, pl + 0.42));
  r.anchor = from.clone().lerp(to, up);
  r.anchor.y = lerp(from.y, to.y, up) + Math.sin(Math.PI * up) * 0.18;
  r.g = 1.2 + 0.55 * (i / (NB - 1)) + 0.5 * kp;
  if (t < pl) {                                               // jala el bloque (brazo de oro hacia el escalón)
    r.pose = mix(P6.tall, P6.pull, smooth(prog(t, pl - 0.3, pl - 0.18)));
    const tgtW = stairPos(i);
    r.ik = [{ side: 'r', target: S(tgtW.clone().add(V3(0, 0.25, 0.3))), amt: 0.85 * smooth(prog(t, pl - 0.3, pl - 0.15)) }];
  } else if (up < 1) {
    r.pose = mix(P6.slam, P6.stepUp, smooth(prog(t, pl + 0.06, pl + 0.25)));
    r.pose = mix(r.pose, P6.tall, smooth(prog(t, pl + 0.3, pl + 0.42)));
  } else r.pose = { ...P6.tall };
  if (t >= SH.top) {                                          // en la cima: erguido frente al amanecer
    r.anchor = standOn(NB - 1);
    r.pose = mix(P6.tall, P6.power, smooth(prog(t, SH.top + 0.2, SH.top + 0.8)));
    r.g = 1.9 + 0.5 * kp;
  }
  return r;
}

// ------------------------------------------------------------------ cámaras (encuadre gemelo hasta el drop)
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
const BASE = { x: 0.55, y: 1.9, z: 10.5, ty: 0.47, fov: 40 };
function camShot(t, X0, z, ty = BASE.ty) { return { pos: V3(X0 + BASE.x + n1(t) * 0.2, BASE.y + n2(t) * 0.12 + (ty - BASE.ty), z), tgt: V3(X0 + BASE.x, ty, 0), fov: BASE.fov }; }
function topCam(t) { return camShot(t, TOP.X0, lerp(10.5, 9.4, easeInOut(prog(t, 0, T.END)))); }
let FINAL_CAM = null;
function botCam(t) {
  let c = camShot(t, BOT.X0, lerp(10.5, 10.1, easeInOut(prog(t, 0, T.HIT))), -0.25);
  if (t >= PLACE[0] - 0.6) {                                  // sube con la escalera (contrapicado suave)
    const m = botAct(Math.min(t, SH.top)).anchor;
    const u = smooth(prog(t, PLACE[0] - 0.6, PLACE[0] + 0.6));
    const climb = { pos: V3(BOT.X0 + m.x + 1.3 + n1(t) * 0.2, m.y + 1.6 + n2(t) * 0.1, 9.6), tgt: V3(BOT.X0 + m.x + 0.6, m.y + 0.65, 0), fov: 42 };
    c.pos.lerp(climb.pos, u); c.tgt.lerp(climb.tgt, u); c.fov = lerp(c.fov, climb.fov, u);
    if (t >= SH.top - 0.4) {
      const w = easeInOut(prog(t, SH.top - 0.4, SH.top + 1.6));
      c.pos.lerp(FINAL_CAM.pos.clone().add(V3(n1(t) * 0.15, n2(t) * 0.08, -0.6 * prog(t, SH.top, T.END))), w); c.tgt.lerp(FINAL_CAM.tgt, w); c.fov = lerp(c.fov, FINAL_CAM.fov, w);
    }
  }
  // impactos y pulsos en el beat (solo abajo)
  let sh = 0;
  for (const [t0, a, tau] of [[EV.impact, 0.9, 0.12], [T.HIT, 1.2, 0.14]]) if (t >= t0) sh += a * Math.exp(-(t - t0) / tau);
  for (const p of PLACE) if (t >= p) sh += 0.25 * Math.exp(-(t - p) / 0.08);
  if (sh > 0.01) { c.pos = c.pos.clone(); c.pos.x += Math.sin(t * 97) * 0.07 * sh; c.pos.y += Math.cos(t * 83) * 0.09 * sh; }
  const punch = 0.025 * kickPulse(t) + 0.04 * (t >= T.HIT ? Math.exp(-(t - T.HIT) / 0.15) : 0);
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}
function topCamShake(t, c) {
  if (t >= EV.impact) { const sh = 0.8 * Math.exp(-(t - EV.impact) / 0.12); c.pos.x += Math.sin(t * 97) * 0.06 * sh; c.pos.y += Math.cos(t * 83) * 0.08 * sh; }
  return c;
}

// ------------------------------------------------------------------ partículas
let SPB = [], DSB = [], SPK = [], DST = [];
function buildParticles() {
  const r = mulberry32(2026);
  SPK = [];
  for (const b of SPB) for (let i = 0; i < b.n && SPK.length < SPARK_N; i++) {
    const a = r() * Math.PI * 2, el = (r() - 0.3) * Math.PI * 0.9, sp = b.sp * (0.35 + r() * 0.9);
    SPK.push({ b, vx: Math.cos(a) * Math.cos(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp * 0.6, vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
  DST = [];
  for (const b of DSB) for (let i = 0; i < b.n && DST.length < DUST_N; i++) {
    const a = r() * Math.PI * 2, s = (0.3 + r() * 1.2) * b.sp;
    DST.push({ b, ox: (r() - 0.5) * 1.4, oz: (r() - 0.5) * 0.8, vx: Math.cos(a) * s, vz: Math.sin(a) * s * 0.5, vy: (0.15 + r() * 0.8) * b.sp, ph: r() * 6, sz: r() });
  }
}
function particlesAt(t, panel, camTgt) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt = s ? t - s.b.t : -1;
    if (!s || s.b.panel !== panel || !(dt >= 0 && dt < s.life)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    pa.setXYZ(i, s.b.pos.x + s.vx * dt, s.b.pos.y + s.vy * dt - 3.2 * dt * dt, s.b.pos.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * (s.b.g ?? 1.6);
    ca.setXYZ(i, v, v * 0.7, v * 0.28);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  const da = dustPts.geometry.attributes.position, dc = dustPts.geometry.attributes.color;
  for (let i = 0; i < DUST_N; i++) {
    const d = DST[i], dt = d ? t - d.b.t : -1;
    if (!d || d.b.panel !== panel || !(dt >= 0 && dt < 2.6)) { da.setXYZ(i, 0, -999, 0); dc.setXYZ(i, 0, 0, 0); continue; }
    const e = 1 - Math.exp(-dt * 2.2);
    da.setXYZ(i, d.b.pos.x + d.ox + d.vx * e, d.b.pos.y + d.vy * e + 0.05 * Math.sin(t + d.ph), d.b.pos.z + d.oz + d.vz * e);
    const v = (1 - dt / 2.6) * 0.09 * (0.5 + d.sz), c = d.b.col;
    dc.setXYZ(i, v * c[0], v * c[1], v * c[2]);
  }
  da.needsUpdate = true; dc.needsUpdate = true;
  const ma = motePts.geometry.attributes.position, mc = motePts.geometry.attributes.color;
  const kp = kickPulse(t);
  const warm = panel === 'bot' ? smooth(prog(t, T.HIT, T.HIT + 2)) : 0;
  const bright = panel === 'bot' ? lerp(0.12, 0.9, warm) * (1 + 0.8 * kp) : 0.1;
  const colr = panel === 'bot' ? [1.0, lerp(0.85, 0.7, warm), lerp(0.7, 0.32, warm)] : [0.55, 0.65, 0.8];
  for (let i = 0; i < MOTE_N; i++) {
    const m = motes[i];
    ma.setXYZ(i, camTgt.x + (m.x - 0.5) * 9 + Math.sin(t * 0.3 * m.sp + m.ph) * 0.25, camTgt.y + (m.y - 0.5) * 8 + ((t * 0.1 * m.sp) % 1) * 0.6, (m.z - 0.5) * 5 + 1.0);
    const tw = 0.5 + 0.5 * Math.sin(t * 2.0 * m.sp + m.ph), v = bright * (0.3 + 0.7 * m.sz) * tw;
    mc.setXYZ(i, v * colr[0], v * colr[1], v * colr[2]);
  }
  ma.needsUpdate = true; mc.needsUpdate = true;
}

// ------------------------------------------------------------------ 2D
function halo(x, y, r, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function drawActor(act, fr, seed) {
  const { p, k } = scaleAt(act.anchor);
  if (p[2] > 1 || p[2] < -1) return null;
  return drawStick(p, k, act.pose, { seed: seed + fr * 7, anchorHip: act.hip, facing: act.facing, ik: act.ik, cracks: act.g, dark: act.dark, headShift: act.headShift,
    color: act.color, back: act.back, ink: act.ink, glow: act.glow, weight: 1.05 });
}
// lluvia fría (solo arriba): trazos inclinados + salpicaduras en el piso
function rain(t, y0) {
  const r = mulberry32(3);
  ctx.save(); ctx.beginPath(); ctx.rect(0, y0, W, PH); ctx.clip();
  ctx.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const x0 = r() * (W + 300), sp = 1500 + r() * 700, len = 28 + r() * 40, ph = r();
    const y = y0 + ((t * sp / PH + ph) % 1) * (PH + 120) - 60;
    const x = x0 - (y - y0) * 0.18 - 100;
    ctx.strokeStyle = `rgba(170,190,220,${0.1 + r() * 0.18})`; ctx.lineWidth = 1 + r() * 1.3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - len * 0.18, y + len); ctx.stroke();
  }
  for (let i = 0; i < 26; i++) {                     // salpicaduras
    const xw = CLIFF_X + 0.2 + r() * 4.6, ph = r(), u = (t * 2.2 + ph) % 1;
    const q = S(V3(TOP.X0 + xw, 0.01, 0.2 + r() * 0.8));
    ctx.strokeStyle = `rgba(180,200,230,${0.35 * (1 - u)})`; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(q[0], q[1], 4 + 14 * u, 1.5 + 4 * u, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
function floorCrack(t, y0) {
  const a = smooth(prog(t, EV.impact, EV.impact + 0.15));
  if (a <= 0) return;
  const r = mulberry32(12);
  ctx.save(); ctx.beginPath(); ctx.rect(0, y0, W, PH); ctx.clip(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let k = 0; k < 6; k++) {
    let x = ROCK_TOP_END - 0.4 + (r() - 0.5) * 1.6, z = 0.3 + r() * 0.6; ctx.beginPath();
    const q0 = S(V3(TOP.X0 + x, 0.01, z)); ctx.moveTo(q0[0], q0[1]);
    for (let s = 0; s < 4; s++) { x += (r() - 0.6) * 0.5; z += (r() - 0.3) * 0.25; const q = S(V3(TOP.X0 + x, 0.01, z)); ctx.lineTo(q[0], q[1]); }
    ctx.strokeStyle = `rgba(2,3,5,${0.9 * a})`; ctx.lineWidth = 4; ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ render de un panel
function setupPanel(panel, t) {
  const top = panel === 'top';
  TOP.g.visible = top; BOT.g.visible = !top;
  const kp = top ? 0 : kickPulse(t);
  if (top) {
    scene.fog.color.set('#070a10'); scene.fog.density = 0.035;
    skyMat.uniforms.uTop.value.set('#03050a'); skyMat.uniforms.uHor.value.set('#0c1420'); skyMat.uniforms.uSunAmt.value = 0;
    TOP.spot.intensity = 55; TOP.cone.material.uniforms.uOp.value = 0.16; TOP.hemi.intensity = 0.3;
    TOP.fill.intensity = 10;
    renderer.toneMappingExposure = 1.0;
  } else {
    const warm = smooth(prog(t, T.HIT, T.HIT + 3.0)), sunA = smooth(prog(t, 10.5, 15.5));
    const ign = t >= EV.fist && t < T.HIT ? smooth(prog(t, EV.fist, T.HIT)) : 0;
    scene.fog.color.set('#0a0908').lerp(col('#3a1e0c'), warm); scene.fog.density = lerp(0.03, 0.012, warm);
    skyMat.uniforms.uTop.value.set('#050505').lerp(col('#1a0c06'), warm); skyMat.uniforms.uHor.value.set('#141210').lerp(col('#ff8a3a'), warm);
    skyMat.uniforms.uSunAmt.value = sunA;
    BOT.spot.color.set('#a89a8a').lerp(col('#ffb060'), warm); BOT.spot.intensity = lerp(50, 110, warm) + 30 * kp + 50 * ign;
    BOT.cone.material.uniforms.uCol.value.set('#a89a8a').lerp(col('#ffb060'), warm); BOT.cone.material.uniforms.uOp.value = lerp(0.14, 0.26, warm) + 0.08 * kp;
    BOT.hemi.color.set('#8a8178').lerp(col('#ffb070'), warm); BOT.hemi.intensity = lerp(0.3, 0.55, warm);
    BOT.fill.color.set('#a89a8a').lerp(col('#ffbf80'), warm); BOT.fill.intensity = lerp(16, 20, warm);
    BOT.sun.intensity = 2.2 * sunA;
    blockMat.emissiveIntensity = 1.0 + 0.9 * kp + 1.5 * (t >= T.HIT ? Math.exp(-(t - T.HIT) / 0.4) : 0);
    let ex = lerp(1.0, 1.12, warm) + 0.12 * kp;
    if (t >= T.HIT) ex += 0.7 * Math.exp(-(t - T.HIT) / 0.1);
    renderer.toneMappingExposure = ex;
  }
}
function renderPanel(panel, t, tq, fr) {
  const top = panel === 'top';
  CAM = top ? camTop : camBot; PY = top ? 0 : PH;
  const c = top ? topCamShake(t, topCam(t)) : botCam(t);
  CAM.position.copy(c.pos); CAM.fov = c.fov; CAM.updateProjectionMatrix(); CAM.lookAt(c.tgt); CAM.updateMatrixWorld();
  sky.position.copy(CAM.position);
  setupPanel(panel, t);
  const W3 = top ? TOP : BOT;
  W3.fill.position.copy(c.pos).sub(V3(W3.X0, 0, 0)).add(V3(0, 1.5, 0));
  // roca
  if (top) { const r = rockTopAt(tq); TOP.rock.position.copy(r.p); TOP.rock.rotation.set(0.2, 0.3, r.rot); TOP.rock.visible = true; }
  else {
    const r = rockBotAt(tq); BOT.rock.position.copy(r.p); BOT.rock.rotation.set(0.2, 0.3, r.rot);
    BOT.rock.visible = t < T.HIT;
    BOT.rock.material.emissiveIntensity = t >= EV.crack - 0.25 ? 0.3 + 3.2 * easeIn(prog(t, EV.crack - 0.25, T.HIT)) : 0;
    blocksAt(tq);
  }
  // partículas en coordenadas de mundo de este panel
  const off = V3(W3.X0, 0, 0);
  particlesAt(t, panel, c.tgt);
  sparkPts.position.copy(off); dustPts.position.copy(off); motePts.position.set(0, 0, 0);
  // 3D en su mitad del lienzo
  renderer.setScissorTest(true);
  renderer.setViewport(0, top ? PH : 0, W, PH); renderer.setScissor(0, top ? PH : 0, W, PH);
  renderer.render(scene, CAM);
  renderer.setScissorTest(false);
}
// las coordenadas del actor son locales al barranco: el panel las desplaza
function inPanel(act, X0) { act.anchor = act.anchor.clone().add(V3(X0, 0, 0)); if (act.ik) act.ik = act.ik; return act; }
function localS(X0) { return (v) => S(v.clone().add(V3(X0, 0, 0))); }

let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = kickPulse(t);

  renderPanel('top', t, tq, fr);
  renderPanel('bot', t, tq, fr);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);

  // ---- ARRIBA: ESCAPAR
  CAM = camTop; PY = 0;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, PH); ctx.clip();
  floorCrack(t, 0);
  withOffset(TOP.X0, () => { const a = topAct(tq); drawActor(inPanel(a, TOP.X0), fr, 300); });
  rain(t, 0);
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(160,180,215)'; ctx.fillRect(0, 0, W, PH);
  ctx.globalCompositeOperation = 'source-over';
  vignette(0, 0.65);
  ctx.restore();

  // ---- ABAJO: ENFRENTAR
  CAM = camBot; PY = PH;
  ctx.save(); ctx.beginPath(); ctx.rect(0, PH, W, PH); ctx.clip();
  let J = null;
  withOffset(BOT.X0, () => { const a = botAct(tq); J = drawActor(inPanel(a, BOT.X0), fr, 1); if (J) heroFx(t, J, a); });
  const warm = smooth(prog(t, T.HIT, T.HIT + 3));
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(${Math.round(lerp(215, 255, warm))},${Math.round(lerp(210, 228, warm))},${Math.round(lerp(205, 192, warm))})`; ctx.fillRect(0, PH, W, PH);
  ctx.globalCompositeOperation = 'source-over';
  if (t >= T.HIT && t < T.HIT + 0.8) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,190,90,${0.8 * Math.exp(-(t - T.HIT) / 0.12)})`; ctx.fillRect(0, PH, W, PH); ctx.restore(); }
  vignette(PH, 0.55);
  ctx.restore();

  // ---- línea divisoria, etiquetas y textos
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.9)'; ctx.fillRect(0, PH - 3, W, 6);
  ctx.fillStyle = 'rgba(236,226,206,0.55)'; ctx.fillRect(0, PH - 1, W, 2);
  ctx.restore();
  const lab = 1 - 0.7 * smooth(prog(t, SH.txt1 - 0.2, SH.txt1 + 0.2));
  panelLabel('ESCAPAR', 262, '#a9bdd6', lab);
  panelLabel('ENFRENTAR', PH + 128, '#ffcf7a', lab);
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, `rgba(4,3,3,${0.5 * a})`); g.addColorStop(0.75, `rgba(4,3,3,${0.5 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.2, 0.6)), 1 - smooth(prog(t, 4.2, 4.5)));
  band(900, 1020, aIntro);
  caption('EL MISMO PROBLEMA.', PH + 18, aIntro, '#f4e7cf', 48);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  band(866, 1060, smooth(prog(t, SH.txt1 - 0.1, SH.txt1 + 0.1)));
  caption('LO QUE TE APLASTA', PH - 22, smooth(prog(t, SH.txt1, SH.txt1 + 0.12)), '#f4e7cf', 56, pop(SH.txt1));
  caption('ES EL MATERIAL PARA SUBIR.', PH + 52, smooth(prog(t, SH.txt2, SH.txt2 + 0.12)), '#ffcf73', 56, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  return true;
};
// mientras se dibuja un panel, S() recibe coordenadas locales del barranco
function withOffset(X0, fn) { const prev = curX0; curX0 = X0; try { fn(); } finally { curX0 = prev; } }
function panelLabel(txt, y, color, a) {
  ctx.save(); ctx.globalAlpha = 0.85 * a; ctx.font = `800 30px ${FONT}`; ctx.letterSpacing = '7px'; ctx.textAlign = 'left';
  ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(4,4,6,0.85)'; ctx.strokeText(txt, SAFE.left + 12, y);
  ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 8; ctx.fillText(txt, SAFE.left + 12, y);
  ctx.fillStyle = color; ctx.globalAlpha = 0.6 * a; ctx.fillRect(SAFE.left + 12, y + 10, 46, 3);
  ctx.restore();
}
function vignette(y0, a) {
  const rg = ctx.createRadialGradient(W / 2, y0 + PH * 0.5, PH * 0.32, W / 2, y0 + PH * 0.5, PH * 0.85);
  rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, `rgba(2,2,3,${a})`);
  ctx.fillStyle = rg; ctx.fillRect(0, y0, W, PH);
}
function heroFx(t, J, act) {
  const k = J.k;
  if (act.fist > 0.01) {                                      // puño de oro
    const h = J.ha_r;
    halo(h[0], h[1], 120 * k, '255,190,90', 0.8 * act.fist);
    ctx.save(); ctx.fillStyle = '#ffe3a0'; ctx.shadowColor = 'rgba(255,170,60,1)'; ctx.shadowBlur = 24 * k; ctx.globalAlpha = act.fist;
    ctx.beginPath(); ctx.arc(h[0], h[1], 13 * k, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  const chest = [lerp(J.neck[0], J.hip[0], 0.3), lerp(J.neck[1], J.hip[1], 0.3)];
  if (act.g > 0.3) halo(chest[0], chest[1], 150 * k, '255,175,70', Math.min(0.45, 0.12 + 0.12 * act.g) + 0.15 * kickPulse(t));
}

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.HIT = SH.hit;
  BEATS = TL.beats.map((b) => ({ t: b.t, s: Math.max(0.35, b.s) }));
  PLACE = SH.place;
  // cámara final: él sobre la escalera, el sol gigante detrás
  const top = V3(stairPos(NB - 1).x, stairTop(NB - 1), 0.35);
  FINAL_CAM = { pos: V3(BOT.X0 + top.x + 1.7, top.y + 1.45, 9.0), tgt: V3(BOT.X0 + top.x + 0.5, top.y + 0.35, 0), fov: 42 };
  { const f = FINAL_CAM.tgt.clone().add(V3(-0.5, 1.4, 0)).sub(FINAL_CAM.pos).normalize(); skyMat.uniforms.uSun.value.copy(f); BOT.sun.position.copy(f).multiplyScalar(40).add(V3(-2, 0, 0)); }
  const cold = [0.55, 0.62, 0.75], warmC = [1.0, 0.72, 0.42], grey = [0.62, 0.6, 0.57];
  const rcB = rockBotAt(T.HIT - 0.001).p;
  SPB = [
    { panel: 'bot', t: EV.fist, pos: V3(PUSHED_X + 0.2, 1.5, 0.4), n: 40, sp: 0.8, up: 0.5, life: 0.6, g: 1.6 },
    { panel: 'bot', t: T.HIT, pos: rcB, n: 420, sp: 3.6, up: 1.6, life: 1.3, g: 3.0 },
  ];
  PLACE.forEach((p, i) => SPB.push({ panel: 'bot', t: p, pos: stairPos(i).clone().add(V3(0, BHh / 2, 0.3)), n: 70, sp: 1.8, up: 0.8, life: 0.8, g: 2.2 }));
  SPB.push({ panel: 'bot', t: SH.top + 0.3, pos: V3(stairPos(NB - 1).x, stairTop(NB - 1) + 1.2, 0.4), n: 160, sp: 1.6, up: 1.4, life: 1.6, g: 1.6 });
  DSB = [
    { panel: 'top', t: EV.impact, pos: V3(ROCK_TOP_END, 0.1, 0.2), n: 260, sp: 1.2, col: cold },
    { panel: 'bot', t: EV.impact, pos: V3(ROCK_BOT_END - 0.8, 0.1, 0.3), n: 160, sp: 0.9, col: grey },
    { panel: 'bot', t: T.HIT, pos: rcB, n: 300, sp: 1.6, col: warmC },
  ];
  buildParticles();
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  return { SH, place: PLACE, beats: BEATS.length };
};
window.__ready = true;
