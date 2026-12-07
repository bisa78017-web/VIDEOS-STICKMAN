// S2 E05 (ES) - "EL PRIMER DOMINÓ" (efecto compuesto) - temporada 2, 100% original
// Corredor monumental en penumbra azul a las 06:00. Fila de dominós 3D que crecen 1.5x cada uno (de 12 cm a 15 m)
// hasta un muro colosal de 20 m que tapa el amanecer. Un espectador gris se burla. El stickman kintsugi empuja la ficha
// diminuta DÍA 1 en el silencio nativo; en el drop las vetas doradas recorren la fila y la cascada cae en los bombos
// (DÍA 7, DÍA 30, DÍA 100, AÑO 1) hasta derrumbar el muro: amanecer ámbar y camino dorado hacia el horizonte.
// Three.js (dominós, muro por bloques, cielo, partículas, 30 fps) + stickmen 2D de tinta (12 fps) en planos 3D.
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
scene.background = col('#020307');

// ------------------------------------------------------------------ suelo
const floorMat = new THREE.MeshStandardMaterial({ map: grainCanvas(3, [70, 74, 86], 512, 40), color: col('#8e96aa'), roughness: 0.55, metalness: 0.35, emissive: col('#ffa040'), emissiveIntensity: 0 });
floorMat.map.repeat.set(30, 60);
{ const f = new THREE.Mesh(new THREE.PlaneGeometry(160, 400), floorMat); f.rotation.x = -Math.PI / 2; f.position.set(0, 0, -100); scene.add(f); }

// ------------------------------------------------------------------ dominós: cada uno 1.5x el anterior
const DN = 13, RATIO = 1.5, H0 = 0.12;
const DOM = [];
const LABELS = { 0: 'DÍA 1', 4: 'DÍA 7', 7: 'DÍA 30', 10: 'DÍA 100', 12: 'AÑO 1' };
function faceCanvas(i, label) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'), r = mulberry32(40 + i);
  g.fillStyle = '#16181e'; g.fillRect(0, 0, 256, 512);
  g.strokeStyle = 'rgba(200,214,240,0.55)'; g.lineWidth = 6; g.strokeRect(10, 10, 236, 492);
  g.beginPath(); g.moveTo(30, 256); g.lineTo(226, 256); g.stroke();
  const pip = (x, y) => { g.fillStyle = 'rgba(225,232,245,0.85)'; g.beginPath(); g.arc(x, y, 17, 0, Math.PI * 2); g.fill(); };
  const n1 = 1 + Math.floor(r() * 6), n2 = 1 + Math.floor(r() * 6);
  const layout = { 1: [[128, 128]], 2: [[80, 80], [176, 176]], 3: [[70, 70], [128, 128], [186, 186]], 4: [[80, 80], [176, 80], [80, 176], [176, 176]], 5: [[75, 75], [181, 75], [128, 128], [75, 181], [181, 181]], 6: [[80, 64], [176, 64], [80, 128], [176, 128], [80, 192], [176, 192]] };
  if (!label) { for (const [x, y] of layout[n1]) pip(x, y); for (const [x, y] of layout[n2]) pip(x, y + 256); }
  else { for (const [x, y] of layout[n2]) pip(x, y + 256); }
  const em = document.createElement('canvas'); em.width = 256; em.height = 512; const e = em.getContext('2d');
  e.fillStyle = '#000'; e.fillRect(0, 0, 256, 512);
  e.strokeStyle = '#ffc060'; e.lineCap = 'round'; e.lineJoin = 'round';
  for (let k = 0; k < 4; k++) {                                // vetas kintsugi
    let x = 30 + r() * 196, y = r() < 0.5 ? 4 : 508, a = y < 100 ? Math.PI / 2 : -Math.PI / 2; e.lineWidth = 3 + r() * 3; e.beginPath(); e.moveTo(x, y);
    for (let s = 0; s < 14; s++) { a += (r() - 0.5) * 1.1; x = clamp(x + Math.cos(a) * 30, 6, 250); y = clamp(y + Math.sin(a) * 30, 6, 506); e.lineTo(x, y); }
    e.stroke();
  }
  if (label) {
    for (const gg of [g, e]) { gg.font = '900 62px "Inter", "DejaVu Sans", sans-serif'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; }
    g.fillStyle = '#e8eefb'; g.fillText(label, 128, 128); e.fillStyle = '#ffd080'; e.fillText(label, 128, 128);
  }
  const t1 = new THREE.CanvasTexture(c), t2 = new THREE.CanvasTexture(em); t1.colorSpace = t2.colorSpace = THREE.SRGBColorSpace; t1.anisotropy = t2.anisotropy = 8;
  return [t1, t2];
}
{
  let z = 0;
  for (let i = 0; i < DN; i++) {
    const h = H0 * Math.pow(RATIO, i), th = 0.17 * h, w = 0.5 * h;
    if (i > 0) z -= DOM[i - 1].th / 2 + 0.55 * DOM[i - 1].h + th / 2;
    const [map, emap] = faceCanvas(i, LABELS[i]);
    const side = new THREE.MeshStandardMaterial({ color: col('#1a1c22'), roughness: 0.45, metalness: 0.3, emissive: col('#ffb050'), emissiveIntensity: 0 });
    const face = new THREE.MeshStandardMaterial({ map, emissiveMap: emap, emissive: col('#ffffff'), emissiveIntensity: 0, roughness: 0.4, metalness: 0.25 });
    const mats = [side, side, side, side, face, face];
    const pivot = new THREE.Group(); pivot.position.set(0, 0, z - th / 2); scene.add(pivot);    // arista frontal inferior
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, th), mats); m.position.set(0, h / 2, th / 2); pivot.add(m);
    const edgeMat = new THREE.LineBasicMaterial({ color: col('#a8d0ff'), toneMapped: false, transparent: true });
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w * 1.002, h * 1.002, th * 1.002)), edgeMat); edges.position.copy(m.position); pivot.add(edges);
    DOM.push({ i, h, th, w, z, pivot, m, side, face, edgeMat });
  }
}
const ZLAST = DOM[DN - 1].z;
// ------------------------------------------------------------------ paisaje lejano (montañas en anillo, se funden con la niebla)
{
  const r = mulberry32(77), mm = new THREE.MeshStandardMaterial({ color: col('#5a4448'), roughness: 0.95, flatShading: true, fog: false });
  for (let k = 0; k < 46; k++) {
    const ang = (k / 46) * Math.PI * 2 + r() * 0.1, R = 115 + r() * 70, hgt = 10 + r() * 22;
    const m = new THREE.Mesh(new THREE.ConeGeometry(hgt * (1.4 + r() * 1.2), hgt, 5 + Math.floor(r() * 3)), mm);
    m.position.set(Math.cos(ang) * R, hgt / 2 - 1, -30 + Math.sin(ang) * R); m.rotation.y = r() * 6; scene.add(m);
  }
}
// ------------------------------------------------------------------ el muro colosal (bloques)
const WALL = { z: ZLAST - DOM[DN - 1].th / 2 - 0.55 * DOM[DN - 1].h - 1.0, h: 20, w: 44, d: 2.2, cols: 11, rows: 8 };
const wallMat = new THREE.MeshStandardMaterial({ map: grainCanvas(9, [40, 44, 54], 256, 40), color: col('#7c8496'), roughness: 0.9, emissive: col('#ffa040'), emissiveIntensity: 0 });
const BLOCKS = [];
{
  const r = mulberry32(12), bw = WALL.w / WALL.cols, bh = WALL.h / WALL.rows;
  for (let y = 0; y < WALL.rows; y++) for (let x = 0; x < WALL.cols; x++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.985, bh * 0.985, WALL.d), wallMat);
    const p = V3(-WALL.w / 2 + (x + 0.5) * bw + (y % 2 ? bw * 0.25 : 0), (y + 0.5) * bh, WALL.z - WALL.d / 2);
    m.position.copy(p); scene.add(m);
    const dx = p.x / (WALL.w / 2), dist = Math.hypot(p.x, p.y - 6);
    BLOCKS.push({ m, p, v: V3(dx * (3 + r() * 5), 2 + r() * 6 - y * 0.2, -(6 + r() * 14) * Math.exp(-dist / 18)), w: V3((r() - 0.5) * 3, (r() - 0.5) * 3, (r() - 0.5) * 3), delay: dist * 0.012 + r() * 0.05 });
  }
}
// ------------------------------------------------------------------ cielo: pre-amanecer frío -> amanecer ámbar cegador
const sunDir = V3(0.0, 0.06, -1).normalize();
const skyMat = new THREE.ShaderMaterial({
  uniforms: { uSun: { value: sunDir }, uDawn: { value: 0 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uSun; uniform float uDawn; varying vec3 vD;
    void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0);
      vec3 cold = mix(vec3(0.10, 0.14, 0.26), vec3(0.02, 0.03, 0.07), pow(h, 0.5));
      vec3 warm = mix(vec3(1.0, 0.58, 0.24), vec3(0.32, 0.17, 0.16), pow(h, 0.42));
      vec3 c = mix(cold, warm, uDawn);
      float s = max(dot(d, uSun), 0.0);
      c += vec3(1.0, 0.7, 0.34) * (smoothstep(0.9975, 0.9988, s) * 1.6 + pow(s, 60.0) * 0.8 + pow(s, 8.0) * 0.3) * uDawn;
      c += vec3(0.9, 0.5, 0.25) * pow(s, 10.0) * 0.12 * (1.0 - uDawn);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), skyMat);
sky.position.set(0, 0, WALL.z); sky.renderOrder = -5; scene.add(sky);
const SUN_W = V3(0, 0, WALL.z).add(sunDir.clone().multiplyScalar(298));

// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#7088b8'), col('#0a0c14'), 1.3); scene.add(hemi);
const moon = new THREE.DirectionalLight(col('#a8c6ff'), 1.8); moon.position.set(6, 12, 8); scene.add(moon);
const iceL = new THREE.PointLight(col('#9cc4ff'), 4, 3, 1.5); iceL.position.set(0.5, 0.6, 0.8); scene.add(iceL);
const sunL = new THREE.DirectionalLight(col('#ffb070'), 0); sunL.position.copy(SUN_W); sunL.target.position.set(0, 0, 0); scene.add(sunL); scene.add(sunL.target);
const warmHemi = new THREE.HemisphereLight(col('#ffc890'), col('#3a2010'), 0); scene.add(warmHemi);
const waveL = new THREE.PointLight(col('#ffb04a'), 0, 10, 1.2); scene.add(waveL);
const fingerL = new THREE.PointLight(col('#ffb44a'), 0, 1.5, 1.5); scene.add(fingerL);

// ------------------------------------------------------------------ partículas
function points(n, size, map, blending = THREE.AdditiveBlending) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending, depthWrite: false, toneMapped: false, fog: false }));
  p.frustumCulled = false; p.renderOrder = 6; scene.add(p); return p;
}
const SPARK_N = 3000, DUST_N = 1600;
const sparkPts = points(SPARK_N, 0.06, DOT), dustPts = points(DUST_N, 0.12, DOT);
sparkPts.material.sizeAttenuation = true;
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
const PL_A = actorPlane(2), PL_S = actorPlane(2);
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
let EV = null, SH = null, KICKS = [], FALL = [];
const T = { DROP: 6.325, END: 22, CUT_B: 4.5, WALL: 14.44, CUT_E: 15.6, PUSH: 6.05 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.13) : 0);
const mix = mixP;
const P5 = {
  stand: { lean: 1, head: -8, ua_l: 12, fa_l: 22, ua_r: -10, fa_r: 24, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  crouch: { lean: 52, head: 22, ua_l: 30, fa_l: 50, ua_r: 70, fa_r: 20, th_l: 112, sh_l: -150, th_r: 88, sh_r: -140 },
  watch: { lean: 22, head: -10, ua_l: 34, fa_l: 50, ua_r: 30, fa_r: 40, th_l: 90, sh_l: -126, th_r: 66, sh_r: -114 },
  walk: { lean: 3, head: -8, ua_l: 14, fa_l: 26, ua_r: -12, fa_r: 26, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  mock: { lean: -4, head: -6, ua_l: 70, fa_l: 10, ua_r: -20, fa_r: 60, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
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

// ------------------------------------------------------------------ física de la cascada
// Cada ficha tiene un ángulo "libre" (guion en el beat) y se limita para no atravesar a la siguiente:
// se calcula de la última a la primera con SAT 2D sobre su sección (z, y). Resultado: cadena apoyada, cero clipping.
function domRect(i, a) {
  const d = DOM[i], zp = d.pivot.position.z, c = Math.cos(a), s = Math.sin(a);
  return [[0, 0], [d.th, 0], [d.th, d.h], [0, d.h]].map(([lz, ly]) => [zp - ly * s + lz * c, ly * c + lz * s]);
}
function satHit(A, B, m) {                                            // true si se solapan más de m
  for (const P of [A, B]) for (let k = 0; k < 4; k++) {
    const p = P[k], q = P[(k + 1) % 4], nx = q[1] - p[1], ny = p[0] - q[0], L = Math.hypot(nx, ny);
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const v of A) { const d = (v[0] * nx + v[1] * ny) / L; a0 = Math.min(a0, d); a1 = Math.max(a1, d); }
    for (const v of B) { const d = (v[0] * nx + v[1] * ny) / L; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
    if (a1 < b0 + m || b1 < a0 + m) return false;
  }
  return true;
}
const WALL_RECT = () => [[WALL.z, 0], [WALL.z - WALL.d, 0], [WALL.z - WALL.d, WALL.h], [WALL.z, WALL.h]];
function freeAngle(i, t) {
  const s0 = FALL[i], s1 = i < DN - 1 ? FALL[i + 1] : T.WALL, d = DOM[i];
  if (t <= s0) return 0;
  const gap = i < DN - 1 ? 0.55 * d.h : d.pivot.position.z - WALL.z;
  const thc = Math.asin(clamp(gap / d.h)) + 0.02;
  if (t <= s1) { const u = (t - s0) / (s1 - s0); return thc * u * u; }
  return thc + (Math.PI / 2 - thc) * easeIn(prog(t, s1, s1 + Math.max(0.5, 1.2 * (s1 - s0))));
}
let _angT = -1, _ang = [];
function solveAngles(t) {
  if (t === _angT) return _ang;
  const out = new Array(DN);
  for (let i = DN - 1; i >= 0; i--) {
    let a = freeAngle(i, t);
    const other = i < DN - 1 ? domRect(i + 1, out[i + 1]) : (t < T.WALL + 0.05 ? WALL_RECT() : null);
    const m = 0.004 * DOM[i].h;
    if (other && satHit(domRect(i, a), other, -m)) {               // busca el mayor ángulo sin contacto
      let lo = 0, hi = a;
      for (let k = 0; k < 26; k++) { const mid = (lo + hi) / 2; if (satHit(domRect(i, mid), other, -m)) hi = mid; else lo = mid; }
      a = lo;
    }
    out[i] = a;
  }
  _angT = t; _ang = out; return out;
}
function domAngle(i, t) { return solveAngles(t)[i]; }
function topPoint(i, t) { const d = DOM[i], a = domAngle(i, t); return V3(0, d.h * Math.cos(a), d.pivot.position.z - d.h * Math.sin(a)); }
function frontAt(t) {                                                // dónde va la ola (índice fraccional)
  if (t < FALL[0]) return 0;
  for (let i = 0; i < DN - 1; i++) if (t < FALL[i + 1]) return i + (t - FALL[i]) / (FALL[i + 1] - FALL[i]);
  return DN - 1 + clamp((t - FALL[DN - 1]) / (T.WALL - FALL[DN - 1]));
}
const lerpIdx = (f, key) => { const i = Math.min(DN - 1, Math.floor(f)), j = Math.min(DN - 1, i + 1), u = f - i; return key === 'h' ? DOM[i].h * Math.pow(RATIO, u) : lerp(DOM[i].z, DOM[j].z, u); };

// ------------------------------------------------------------------ el protagonista y el espectador
const A0 = V3(0.42, 0, 0.32), WALK0 = 8.9;
function groundY(z, t) {                                             // camina sobre la envolvente superior de las fichas caídas
  let y = 0;
  for (const d of DOM) {
    const R = domRect(d.i, domAngle(d.i, t));
    for (let k = 0; k < 4; k++) {
      const p = R[k], q = R[(k + 1) % 4];
      if ((z - p[0]) * (z - q[0]) <= 0 && Math.abs(q[0] - p[0]) > 1e-6) y = Math.max(y, p[1] + (q[1] - p[1]) * (z - p[0]) / (q[0] - p[0]));
    }
  }
  return y;
}
function aAt(t) {
  const r = { anchor: A0.clone(), pose: { ...P5.stand }, g: 0.25, ik: [], head: 0, dir: null };
  const dom0 = DOM[0];
  if (t < T.CUT_B) {                                                // mira el muro, respira; mira de reojo al que se burla
    r.pose = breathe(P5.stand, t, 1.3); r.pose.head = -12 + 6 * smooth(prog(t, 2.0, 2.6)) * (1 - smooth(prog(t, 3.4, 3.9)));
    r.dir = V3(0, 1.5, -30);
  } else if (t < 7.2) {                                             // se agacha, el oro llega a la punta del dedo, empuja
    const c = smooth(prog(t, 4.55, 5.3));
    r.pose = breathe(mix(P5.stand, P5.crouch, c), t, 0.8);
    const top = V3(0, dom0.h * 0.96, dom0.z + dom0.th / 2 + 0.01), push = smooth(prog(t, 5.85, T.PUSH)) - 0.6 * smooth(prog(t, T.PUSH + 0.15, T.PUSH + 0.5));
    const tg = top.clone().add(V3(0.02, 0.06 * (1 - smooth(prog(t, 5.3, 5.85))), -0.025 * push));
    r.ik = [{ side: 'r', target: tg, amt: smooth(prog(t, 4.9, 5.45)) * (1 - smooth(prog(t, 6.4, 6.9))) }];
    if (t > 6.3) r.pose = mix(r.pose, P5.watch, smooth(prog(t, 6.3, 6.7)));
    if (t > 6.7) r.pose = mix(r.pose, P5.stand, smooth(prog(t, 6.7, 7.2)));
    r.g = 0.25 + 1.4 * smooth(prog(t, EV.ignite[0], EV.ignite[1]));
    r.dir = V3(0, 0.1, -3);
  } else {
    let p = breathe({ ...P5.stand, head: -16 }, t, 1.0);
    if (t > WALK0) {
      const d = t - WALK0;
      r.anchor.z = A0.z - 0.85 * d; r.anchor.x = lerp(A0.x, 0.0, smooth(prog(t, WALK0, WALK0 + 3)));
      r.anchor.y = (groundY(r.anchor.z + 0.12, t) + groundY(r.anchor.z, t) + groundY(r.anchor.z - 0.12, t)) / 3;
      p = mix(p, breathe(walk(P5.walk, d * Math.PI / 0.55, 17, 1.2, 0.6), t, 0.8), smooth(prog(t, WALK0, WALK0 + 0.3)));
    }
    r.pose = p; r.g = 1.6 + 0.4 * beatPulse(t);
    r.dir = r.anchor.clone().add(V3(0, 0, -5));
  }
  if (t >= T.DROP) r.g = Math.max(r.g, 1.6 + 0.4 * beatPulse(t));
  return r;
}
const SP0 = V3(-1.25, 0, -1.0);
function sAt(t) {                                                   // espectador gris: señala la ficha diminuta y niega
  const r = { anchor: SP0.clone(), pose: breathe(P5.mock, t, 1.2, 2), ik: [], head: 0, g: 0, dir: DOM[0].pivot.position.clone() };
  const pt = smooth(prog(t, 0.9, 1.4)) * (1 - smooth(prog(t, 3.9, 4.3)));
  r.ik = [{ side: 'l', target: V3(0, 0.25, DOM[0].z + 0.1), amt: 0.9 * pt }];
  r.head = 6 * Math.sin(Math.PI * 2 * 2.0 * t) * smooth(prog(t, 1.6, 1.8)) * (1 - smooth(prog(t, 3.2, 3.5)));
  r.pose.lean += 4 * Math.sin(t * 9) * smooth(prog(t, 2.0, 2.2)) * (1 - smooth(prog(t, 3.0, 3.3)));   // se ríe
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
function drawOnPlane(pl, act, fr, seed, style) {
  placePlane(pl, act.anchor.clone().add(V3(0, 0.95, 0)));
  ctx = pl.g; ctx.clearRect(0, 0, PL.CW, PL.CW);
  const k = PXM * MPU;
  const ik = act.ik.map((q) => ({ side: q.side, amt: q.amt ?? 1, target: typeof q.target === 'function' ? q.target : toPl(pl, q.target) }));
  const J = drawStick(toPl(pl, act.anchor.clone().add(V3(0, 0.015, 0))), k, act.pose, { seed: seed + fr * 7, anchorHip: false, facing: act.facing, ik, cracks: act.g, headShift: act.head, ...style });
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  return J;
}
const faceTo = (from, to, def = -1) => { const a = S(from), b = S(to); return Math.abs(b[0] - a[0]) < 20 ? def : Math.sign(b[0] - a[0]); };

// ------------------------------------------------------------------ cámara
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
function shotA(t) { const u = smooth(prog(t, 0, T.CUT_B)); return { pos: V3(lerp(-0.85, -0.7, u), lerp(1.15, 1.05, u), lerp(5.9, 5.2, u)), tgt: V3(2.2, lerp(4.6, 4.3, u), -22), fov: 62 }; }
function shotB(t) { const u = smooth(prog(t, T.CUT_B, T.DROP)); return { pos: V3(lerp(-2.5, -2.1, u), lerp(0.75, 0.6, u), lerp(2.0, 1.65, u)), tgt: V3(0.15, lerp(0.55, 0.42, u), -0.15), fov: 52 }; }
let HS = 0;                                                          // escala suavizada de la ola
function waveShot(t) {
  const f = frontAt(t), h = lerpIdx(f, 'h'), z = lerpIdx(f, 'z');
  return { pos: V3(0.5 + 1.25 * h, 0.25 + 0.55 * h, z + 0.6 + 1.6 * h), tgt: V3(-0.1 * h, 0.5 * h, z - 0.9 * h), fov: 54 };
}
function shotC(t) {
  const lead = 0.55;                                                 // la cámara mira un poco por delante de la ola
  const a = waveShot(Math.max(T.DROP, t - 0.25)), b = waveShot(t + lead);
  const c = { pos: a.pos.clone().lerp(b.pos, 0.5), tgt: a.tgt.clone().lerp(b.tgt, 0.5), fov: 54 };
  if (t < T.DROP + 0.6) { const s = shotB(T.DROP), u = easeInOut(prog(t, T.DROP, T.DROP + 0.6)); c.pos = s.pos.clone().lerp(c.pos, u); c.tgt = s.tgt.clone().lerp(c.tgt, u); }
  return c;
}
function wallShot(t) {
  const u = smooth(prog(t, T.WALL - 1.3, T.CUT_E));
  const end = { pos: V3(22, 9, WALL.z + 30), tgt: V3(-2, 9, WALL.z - 4), fov: 56 };
  const c = shotC(Math.min(t, T.WALL - 1.3));
  return { pos: c.pos.clone().lerp(end.pos, u), tgt: c.tgt.clone().lerp(end.tgt, u), fov: lerp(c.fov, end.fov, u) };
}
function shotE(t) {                                                  // plano lateral: lo vemos caminar de perfil, la cámara orbita despacio
  const a = aAt(t).anchor, u = smooth(prog(t, T.CUT_E, T.END));
  let y = 0; for (let k = -4; k <= 4; k++) y += aAt(clamp(t + k * 0.12, 0, T.END)).anchor.y / 9;   // altura suavizada
  const phi = lerp(78, 46, u) * Math.PI / 180, R = lerp(6.6, 5.4, u);
  return { pos: V3(a.x + R * Math.sin(phi), y + lerp(1.7, 1.4, u), a.z + R * Math.cos(phi)), tgt: V3(a.x, y + 1.35, a.z - lerp(0.5, 0.9, u)), fov: 56 };
}
function camAt(t) {
  let c;
  if (t < T.CUT_B) c = shotA(t);
  else if (t < T.DROP) c = shotB(t);
  else if (t < T.WALL - 1.3) c = shotC(t);
  else if (t < T.CUT_E) c = wallShot(t);
  else c = shotE(t);
  c = { pos: c.pos.clone(), tgt: c.tgt.clone(), fov: c.fov };
  const sc = Math.max(1, c.pos.distanceTo(c.tgt) / 6);
  c.pos.x += n1(t) * 0.06 * sc; c.pos.y += n2(t) * 0.05 * sc;
  for (const [t0, a] of [[T.DROP, 0.05], [FALL[7], 0.08], [FALL[10], 0.25], [FALL[12], 0.5], [T.WALL, 1.6]]) if (t >= t0 && t < t0 + 0.8) { const s = Math.exp(-(t - t0) / 0.15) * a * (t0 === T.DROP ? 1 : 1); c.pos.x += Math.sin(t * 91) * s; c.pos.y += Math.cos(t * 77) * s; }
  const punch = 0.014 * beatPulse(t) + 0.05 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.2) : 0) + 0.06 * pulseFrom([T.WALL], t, 0.25);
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
    SPK.push({ b, off, vx: Math.cos(a) * Math.cos(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp * 0.7 + (b.vz || 0), vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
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
  const da = dustPts.geometry.attributes.position, dc = dustPts.geometry.attributes.color;      // polvo dorado del amanecer
  for (let i = 0; i < DUST_N; i++) {
    const m = dusts[i], z = lerp(WALL.z - 10, 6, m.z);
    da.setXYZ(i, (m.x - 0.5) * 40 + Math.sin(t * 0.4 * m.sp + m.ph) * 0.5, 0.2 + m.y * 16 + Math.sin(t * 0.6 * m.sp + m.ph) * 0.3, z);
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
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t);
  LABEL_BOXES.length = 0;
  const c = camAt(t);
  camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld();
  const df = t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.22) : 0, wf = t >= T.WALL ? Math.exp(-(t - T.WALL) / 0.35) : 0;
  const dawn = smooth(prog(t, T.WALL, T.WALL + 1.2));
  // ---- dominós: ángulo, vetas doradas (ola en el drop + brillo al caer), filo hielo -> oro
  for (const d of DOM) {
    d.pivot.rotation.x = -domAngle(d.i, t);
    const wave = smooth(prog(t, T.DROP + 0.05 * d.i, T.DROP + 0.05 * d.i + 0.3)), fallG = smooth(prog(t, FALL[d.i], FALL[d.i] + 0.25));
    d.face.emissiveIntensity = (0.55 * wave + 0.75 * fallG) * (1 + 0.3 * kp) + (d.i === 0 ? 0.25 * smooth(prog(t, 5.0, 5.95)) : 0);
    d.side.emissiveIntensity = 0.12 * fallG + 0.05 * wave;
    const gold = Math.max(wave, fallG);
    d.edgeMat.color.setRGB(lerp(0.66, 1.6, gold), lerp(0.82, 1.05, gold), lerp(1.0, 0.45, gold));
  }
  // ---- muro
  const BH = WALL.h / WALL.rows * 0.985;
  for (const b of BLOCKS) {
    const dt = t - T.WALL - b.delay;
    if (dt <= 0) { b.m.position.copy(b.p); b.m.rotation.set(0, 0, 0); b.m.scale.setScalar(1); b.m.visible = true; continue; }
    // vuelo balístico y aterrizaje sobre el suelo (quedan como escombros, nunca atraviesan el piso)
    const g = 4.9 * 0.6, y0 = b.p.y - BH / 2, tl = (b.v.y + Math.sqrt(b.v.y * b.v.y + 4 * g * y0)) / (2 * g), dd = Math.min(dt, tl);
    const p = b.p.clone().add(b.v.clone().multiplyScalar(dd)); p.y -= g * dd * dd;
    const land = smooth(prog(dt, tl, tl + 0.25));
    if (dt >= tl) p.y = BH / 2;
    const sc = 1 - smooth(prog(dt, tl + 0.05, tl + 0.8));                // al tocar el suelo se deshace en polvo dorado
    b.m.visible = sc > 0.01; b.m.scale.setScalar(Math.max(sc, 0.01)); if (dt >= tl) p.y = BH / 2 * sc;
    b.m.position.copy(p); b.m.rotation.set(b.w.x * dd * (1 - land), b.w.y * dd, b.w.z * dd * (1 - land));
  }
  wallMat.emissiveIntensity = t >= T.WALL ? 0.9 * Math.exp(-(t - T.WALL) / 1.5) + 0.25 : 0;
  // ---- luz y niebla
  scene.fog = new THREE.FogExp2(col('#0b1222').lerp(col('#a8683a'), dawn), lerp(0.016, 0.009, dawn));
  skyMat.uniforms.uDawn.value = dawn;
  hemi.intensity = lerp(1.3, 0.4, dawn); moon.intensity = lerp(1.8, 0.3, dawn);
  sunL.intensity = 3.5 * dawn; warmHemi.intensity = 1.4 * dawn;
  iceL.intensity = t < T.DROP ? 4 : 0;
  floorMat.emissiveIntensity = 0.06 * smooth(prog(t, T.DROP, T.DROP + 0.8)) + 0.16 * smooth(prog(t, FALL[10], FALL[10] + 0.8)) + 0.05 * kp;
  const fI = frontAt(t), fz = lerpIdx(fI, 'z'), fh = lerpIdx(fI, 'h');
  waveL.position.set(0, fh * 0.6, fz + 0.3 * fh); waveL.distance = 6 + 4 * fh; waveL.intensity = t >= T.DROP && t < T.WALL + 0.5 ? (20 + 20 * fh) * (1 + 0.4 * kp) : 0;
  renderer.toneMappingExposure = 1.05 + 0.5 * df + 0.8 * wf;
  particlesAt(t, kp, dawn);
  // ---- personajes
  const A = aAt(tq), Sx = sAt(tq);
  A.facing = A.dir ? faceTo(A.anchor.clone().add(V3(0, 1.2, 0)), A.dir) : -1;
  Sx.facing = faceTo(Sx.anchor.clone().add(V3(0, 1.2, 0)), Sx.dir);
  const coldRim = { col: 'rgba(165,212,255,0.95)', dx: -1.5, dy: -1.6, wid: 1.4, blur: 4, a: 1 };
  const goldRim = { col: 'rgba(255,204,120,0.95)', dx: 0.4, dy: -1.6, wid: 2.0, blur: 7, a: 1 };
  PL_S.m.visible = t < T.CUT_B;
  if (PL_S.m.visible) drawOnPlane(PL_S, Sx, fr, 31, { color: '#9aa0aa', back: '#7a808a', ink: '#0b0e13', glow: 'none', rim: { ...coldRim, a: 0.8 } });
  PL_A.m.visible = !(t >= T.WALL - 1.3 && t < T.CUT_E);
  let Ja = null;
  if (PL_A.m.visible) Ja = drawOnPlane(PL_A, A, fr, 1, { rim: t >= T.DROP ? goldRim : coldRim, glow: t >= T.DROP ? 'rgba(255,190,100,0.55)' : 'rgba(255,180,90,0.25)' });
  if (Ja) { const f = plToW(PL_A, Ja.ha_r); fingerL.position.copy(f); fingerL.intensity = t > 5.0 && t < 6.6 ? 3 * smooth(prog(t, 5.0, 5.95)) : 0; }
  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  // ---- luces 2D
  if (dawn > 0) { const sp = S(SUN_W); if (sp[2] < 1) { godRays(sp[0], sp[1], dawn, t); halo(sp[0], sp[1], 800, '255,190,110', 0.5 * dawn); } }
  if (Ja && t > 5.0 && t < 6.8) { const p = S(plToW(PL_A, Ja.ha_r)); halo(p[0], p[1], 70 + 140 * pulseFrom([T.PUSH], t, 0.2), '255,190,90', 0.5 * smooth(prog(t, 5.0, 5.95)) + 0.6 * pulseFrom([T.PUSH], t, 0.2)); }
  if (t >= T.DROP && t < T.WALL + 0.4) { const p = S(V3(0, fh * 0.5, fz)); halo(p[0], p[1], 260 + 60 * fh, '255,180,80', 0.25 + 0.2 * kp); }
  if (wf > 0.01) { const p = S(V3(0, 10, WALL.z)); halo(p[0], p[1], 1400, '255,225,170', 0.95 * wf); }
  // ---- grading
  ctx.globalCompositeOperation = 'multiply';
  const warm = Math.max(dawn, 0.35 * smooth(prog(t, T.DROP, T.DROP + 0.6)));
  const gc = [lerp(188, 255, warm), lerp(204, 228, warm), lerp(240, 198, warm)].map(Math.round);
  ctx.fillStyle = `rgb(${gc.join(',')})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const fl = Math.max(0.55 * df, 0.8 * wf);
  if (fl > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,150,${fl})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  for (const tc of [T.CUT_B, T.CUT_E]) if (Math.abs(t - tc) < 0.04) { ctx.fillStyle = `rgba(0,0,0,${0.85 * (1 - Math.abs(t - tc) / 0.04)})`; ctx.fillRect(0, 0, W, H); }
  vignette(lerp(0.55, 0.4, dawn));
  // ---- etiquetas de los hitos (clamp a márgenes T2)
  const MIL = [[0, 'DÍA 1', 0.3, T.DROP + 0.3], [4, 'DÍA 7', FALL[4], FALL[4] + 0.9], [7, 'DÍA 30', FALL[7], FALL[7] + 0.9], [10, 'DÍA 100', FALL[10], FALL[10] + 1.0], [12, 'AÑO 1', FALL[12], T.WALL - 0.1]];
  for (const [i, txt, a0, a1] of MIL) {
    const a = smooth(prog(t, a0, a0 + 0.15)) * (1 - smooth(prog(t, a1 - 0.2, a1)));
    if (a > 0.01) { const p = S(topPoint(i, t).add(V3(0, DOM[i].h * 0.25 + (i === 0 ? 0.08 : 0), 0))); label(txt, p[0], p[1] - 40, a, i === 0 && t < T.DROP ? '200,225,255' : '255,206,120', i === 0 ? 40 : 46); }
  }
  // ---- textos (degradado oscuro detrás: regla 2)
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.22, `rgba(5,3,3,${0.68 * a})`); g.addColorStop(0.78, `rgba(5,3,3,${0.68 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 4.05, 4.3)));
  band(220, 420, aIntro);
  caption('UN PASO PEQUEÑO', 300, aIntro, '#e6eefb', 60);
  caption('PARECE INÚTIL.', 376, aIntro, '#e6eefb', 62);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.12)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.12));
  band(222, a2 > 0 ? 610 : 430, Math.max(a1, a2));
  caption('NO SUBESTIMES', 300, a1, '#fff1d6', 60, pop(SH.txt1));
  caption('EL PRIMER DOMINÓ.', 376, a1, '#fff1d6', 62, pop(SH.txt1));
  caption('UN DÍA DERROTA', 478, a2, '#ffcf73', 62, pop(SH.txt2));
  caption('AL MURO ENTERO.', 554, a2, '#ffcf73', 66, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__labels = LABEL_BOXES.slice();
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop; T.WALL = SH.wall; T.PUSH = EV.push;
  KICKS = SH.kicks.map((k) => k.t);
  FALL = [T.PUSH].concat(SH.hits);                                   // la ficha i empieza a caer cuando la golpea la anterior
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  const GOLD = [1.0, 0.72, 0.36];
  SPB = [];
  for (let i = 1; i < DN; i++) { const d = DOM[i]; SPB.push({ t: FALL[i], pos: V3(0, d.h * 0.85, d.z + d.th / 2), n: Math.round(30 + 12 * i), sp: 0.6 + 0.35 * d.h, up: 0.2, life: 0.9, g: 1.6, col: GOLD, grav: 1.5 + 0.3 * d.h, rad: d.w * 0.4, hy: d.h * 0.1 }); }
  SPB.push({ t: FALL[10] + 0.6, pos: V3(0, 0.1, DOM[10].z - DOM[10].h * 0.5), n: 260, sp: 3.5, up: 0.4, life: 1.2, g: 1.4, col: GOLD, grav: 1.0, rad: 3.0 });
  SPB.push({ t: T.WALL, pos: V3(0, 8, WALL.z), n: 1100, sp: 9, up: 1.0, life: 2.4, g: 1.6, col: GOLD, grav: 2.0, box: [WALL.w, WALL.h, 2] });
  buildSparks();
  return { SH, kicks: KICKS.length, wallZ: WALL.z, last: DOM[DN - 1].z };
};
window.__ready = true;
