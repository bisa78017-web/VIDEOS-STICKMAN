// PILOTO 10 (ES) - "TU YO DEL FUTURO"
// Sale de la multitud y sube solo unas escaleras monolíticas bajo la lluvia fría. Cae de rodillas en la tormenta;
// una mano dorada baja desde arriba: es él mismo, en el futuro. La lluvia se vuelve oro y llegan juntos a un amanecer abierto.
// Three.js (escaleras 3D con bordes luminosos, lluvia y reflejos, 30 fps) + stickmen 2D de tinta (Canvas 2D, 12 fps).
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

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


// ------------------------------------------------------------------ materiales
const coneMat = (c, h) => new THREE.ShaderMaterial({
  uniforms: { uCol: { value: col(c) }, uOp: { value: 0.2 }, uH: { value: h } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uCol; uniform float uOp; uniform float uH; varying vec3 vP;
    void main(){ float y = clamp(vP.y / uH + 0.5, 0.0, 1.0); float a = uOp * pow(1.0 - y, 0.7) * (0.3 + 0.7 * smoothstep(0.0, 0.3, y));
      gl_FragColor = vec4(uCol * a, a); }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
});
// degradado aditivo (luz que se derrama desde el borde): vUv.y = 1 junto al borde
const spillMat = () => new THREE.ShaderMaterial({
  uniforms: { uCol: { value: col('#ffffff') }, uOp: { value: 0.0 } },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uCol; uniform float uOp; varying vec2 vU;
    void main(){ float e = min(vU.x, 1.0 - vU.x); float a = uOp * pow(vU.y, 3.0) * smoothstep(0.0, 0.08, e); gl_FragColor = vec4(uCol * a, a); }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
});

// ------------------------------------------------------------------ escaleras monolíticas
// Escalón i (1..NS): bloque en x ∈ [(i-1)D, iD], cara superior en y = iR. El escalón NS es la cima (plataforma larga).
const R = 0.5, D = 0.9, NS = 20, WZ = 2.4;
const stepX = (i) => (i - 0.5) * D;                 // centro de la huella del escalón i
const TOP_Y = NS * R, TOP_X0 = (NS - 1) * D;
const STAIR = { edges: [], spills: [], refl: [] };
{
  const tex = rockCanvas(31, [92, 96, 104], true, 512); tex.repeat.set(1.2, 1.2);
  const mStep = new THREE.MeshStandardMaterial({ map: tex, color: col('#b0b4bc'), roughness: 0.42, metalness: 0.18 });
  for (let i = 1; i <= NS; i++) {
    const len = i === NS ? 40 : D, wz = i === NS ? 30 : WZ;
    const b = new THREE.Mesh(new THREE.BoxGeometry(len, i * R + 30, wz), mStep);
    b.position.set((i - 1) * D + len / 2, i * R - (i * R + 30) / 2, i === NS ? -wz / 2 + WZ / 2 : 0); scene.add(b);
    // borde luminoso (frente-arriba del escalón)
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, WZ), new THREE.MeshBasicMaterial({ color: col('#ffffff'), toneMapped: false }));
    e.position.set((i - 1) * D + 0.02, i * R - 0.02, 0); scene.add(e); STAIR.edges.push(e);
    // luz derramada por la contrahuella (hacia abajo)
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(WZ, R), spillMat());
    sp.rotation.y = -Math.PI / 2; sp.position.set((i - 1) * D - 0.004, i * R - R / 2, 0); scene.add(sp); STAIR.spills.push(sp);
    // reflejo/brillo sobre la huella mojada de abajo
    const rg = new THREE.PlaneGeometry(WZ, 0.6); rg.applyMatrix4(new THREE.Matrix4().makeBasis(V3(0, 0, 1), V3(1, 0, 0), V3(0, 1, 0)));
    const rf = new THREE.Mesh(rg, spillMat());
    rf.position.set((i - 1) * D - 0.3, (i - 1) * R + 0.004, 0); scene.add(rf); STAIR.refl.push(rf);
  }
  // suelo mojado (abajo, la multitud)
  const gt = rockCanvas(7, [40, 44, 52], false, 512); gt.repeat.set(30, 30);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: gt, color: col('#6c7482'), roughness: 0.22, metalness: 0.45 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(-20, 0, 0); scene.add(ground);
  // monolitos lejanos (profundidad)
  const mono = std0('#2a2e36');
  const r = mulberry32(5);
  for (let k = 0; k < 18; k++) { const h = 4 + r() * 14, w = 1 + r() * 3; const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mono); m.position.set(-34 + r() * 44, h / 2 - 2, -14 - r() * 30); scene.add(m); }
}
function std0(c) { return new THREE.MeshStandardMaterial({ color: col(c), roughness: 0.6, metalness: 0.2 }); }

// ------------------------------------------------------------------ luces
const moon = new THREE.DirectionalLight(col('#8ea6d6'), 0.9); moon.position.set(-6, 12, 8); scene.add(moon);
const hemi = new THREE.HemisphereLight(col('#6c7a96'), col('#050608'), 0.4); scene.add(hemi);
const fill = new THREE.PointLight(col('#9fb0cc'), 3, 14, 1.4); scene.add(fill);
const sunL = new THREE.DirectionalLight(col('#ffb066'), 0); sunL.position.set(8, 13, -18); scene.add(sunL);
const heroL = new THREE.PointLight(col('#ffb45e'), 0, 3.5, 1.6); scene.add(heroL);
const futL = new THREE.PointLight(col('#ffc070'), 0, 6, 1.4); scene.add(futL);
// rayo ámbar que baja desde arriba (donde aparece la mano)
const BEAM_P = V3(stepX(14) + 0.1, 14 * R, 0);
const beamSpot = new THREE.SpotLight(col('#ffb45e'), 0, 14, 0.36, 0.7, 1.2);
beamSpot.position.copy(BEAM_P).add(V3(0.6, 8, 0.4)); beamSpot.target.position.copy(BEAM_P); scene.add(beamSpot); scene.add(beamSpot.target);
const BEAM_H = 9;
const beamCone = new THREE.Mesh(new THREE.ConeGeometry(Math.tan(0.36) * BEAM_H, BEAM_H, 48, 1, true), coneMat('#ffb45e', BEAM_H));
beamCone.position.copy(BEAM_P).add(V3(0.3, BEAM_H / 2 - 0.3, 0.2)); beamCone.rotation.z = Math.atan2(0.6, 8); scene.add(beamCone);

// ------------------------------------------------------------------ lluvia (segmentos en espacio de mundo, reciclados alrededor de la cámara)
const RAIN_N = 2600, RB = V3(12, 13, 11);
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAIN_N * 6), 3));
rainGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(RAIN_N * 6), 3));
const rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
rainLines.frustumCulled = false; scene.add(rainLines);
const DROPS = [];
{ const r = mulberry32(404); for (let i = 0; i < RAIN_N; i++) DROPS.push({ u: r(), v: r(), w: r(), b: 0.4 + r() * 0.6, k: r() }); }

// ------------------------------------------------------------------ partículas
function points(n, size, map) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  p.frustumCulled = false; scene.add(p); return p;
}
const SPARK_N = 1200, MOTE_N = 900, GOLD_N = 700;
const sparkPts = points(SPARK_N, 0.05, DOT), motePts = points(MOTE_N, 0.04, DOT), goldPts = points(GOLD_N, 0.06, DOT);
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

// ------------------------------------------------------------------ proyección
function project(v) { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; }
function scaleAt(world, height = 1.8) {
  const a = project(world), b = project(world.clone().add(V3(0, height, 0)));
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(height);
  const c = project(world.clone().add(right));
  return { p: a, k: Math.max(Math.abs(a[1] - b[1]), 0.8 * Math.hypot(c[0] - a[0], c[1] - a[1])) / RIG_H };
}
const S = (v) => project(v);

// ------------------------------------------------------------------ guion
let EV = null, SH = null, BEATS = [];
const T = { CUT: 5.2, DROP: 9.6, TOP: 16.5, END: 23, STEP: 0.55, CLIMB2: 2.5 / 6 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b.t; if (d >= 0 && d < 0.8) p = Math.max(p, (b.s ?? 1) * Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(BEATS, t, 0.14) : 0);
const MPU = 1.8 / RIG_H;
const mix = mixP;
const P10 = {
  stand: { lean: 2, head: -2, ua_l: 12, fa_l: 14, ua_r: -10, fa_r: 16, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  crowd: { lean: 7, head: 12, ua_l: 8, fa_l: 10, ua_r: -6, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  climb: { lean: 10, head: -6, ua_l: 18, fa_l: 30, ua_r: -14, fa_r: 34, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  tired: { lean: 20, head: 22, ua_l: 22, fa_l: 34, ua_r: 30, fa_r: 40, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  kneel: { lean: 30, head: 36, ua_l: 26, fa_l: 14, ua_r: 40, fa_r: 22, th_l: 4, sh_l: -92, th_r: -3, sh_r: -88 },
  kneelBack: { lean: 18, head: 22, ua_l: 22, fa_l: 14, ua_r: 30, fa_r: 20, th_l: 4, sh_l: -92, th_r: -3, sh_r: -88 },
  kneelUp: { lean: 4, head: -32, ua_l: 18, fa_l: 14, ua_r: 30, fa_r: 20, th_l: 4, sh_l: -92, th_r: -3, sh_r: -88 },
  tall: { lean: -3, head: -6, ua_l: 14, fa_l: 8, ua_r: -12, fa_r: 8, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  horizon: { lean: -4, head: -12, ua_l: 10, fa_l: 6, ua_r: -8, fa_r: 6, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  crouchReach: { lean: 42, head: 34, ua_l: 18, fa_l: 20, ua_r: 60, fa_r: 0, th_l: 70, sh_l: -110, th_r: 58, sh_r: -100 },
};
function walk(base, ph, amp, knee = 1.3) {
  const p = { ...base }, s = Math.sin(ph), c = Math.cos(ph);
  p.th_l = base.th_l + amp * s; p.th_r = base.th_r - amp * s;
  p.sh_l = base.sh_l - amp * knee * Math.max(0, c); p.sh_r = base.sh_r - amp * knee * Math.max(0, -c);
  p.ua_l = base.ua_l - amp * 0.9 * s; p.ua_r = base.ua_r + amp * 0.9 * s;
  return p;
}
// sube un escalón: la pierna de delante se levanta alto y empuja
function climbPose(base, u, lead) {
  const p = { ...base }, tr = lead === 'l' ? 'r' : 'l', s = Math.sin(Math.PI * u);
  const lift = Math.sin(Math.PI * clamp(u * 1.25));
  p['th_' + lead] = lerp(base['th_' + lead], 80, lift); p['sh_' + lead] = lerp(base['sh_' + lead], -98, lift);
  p['th_' + tr] = base['th_' + tr] - 20 * s; p['sh_' + tr] = base['sh_' + tr] - 26 * s;
  const sg = lead === 'l' ? 1 : -1;
  p.ua_l = base.ua_l - 26 * sg * s; p.ua_r = base.ua_r + 26 * sg * s;
  p.lean = base.lean + 8 * s;
  return p;
}
function climbAt(i0, u, xo = 0) {
  return V3(lerp(stepX(i0), stepX(i0 + 1), smooth(u)) + xo, lerp(i0 * R, (i0 + 1) * R, smooth(prog(u, 0.3, 0.8))), 0);
}
const STAND = (i, xo = 0, z = 0) => V3(stepX(i) + xo, i * R, z);
// punto de contacto de las manos (sube mientras lo levanta)
function contactAt(t) {
  const a = V3(stepX(13) + 0.4, 13 * R + 1.3, 0), b = V3(stepX(14) - 0.02, 14 * R + 1.2, 0);
  return a.lerp(b, smooth(prog(t, T.DROP + 0.05, T.DROP + 0.95)));
}

// ------------------------------------------------------------------ el héroe
function heroAt(t) {
  const r = { anchor: V3(0, 0, 0), facing: 1, pose: { ...P10.stand }, ik: [], g: 0.3, dark: 1, alpha: 1 };
  const SA = EV.steps_a, SB = EV.steps_b;
  if (t < 0.55) {                                               // camina con la multitud
    r.facing = -1; r.anchor = V3(-2.0 - 0.35 * t, 0, 0.3);
    r.pose = walk(P10.crowd, Math.PI * t / 0.5 + 0.5, 12);
  } else if (t < SA[0]) {                                       // se separa: da media vuelta y va hacia las escaleras
    const u = prog(t, 0.55, SA[0]);
    r.anchor = V3(lerp(-2.19, stepX(0) - 0.05, u), 0, lerp(0.3, 0, u));
    r.pose = walk(mix(P10.crowd, P10.climb, u), Math.PI * (t - 0.55) / 0.36, 16);
    r.facing = t < 0.62 ? -1 : 1;
  } else if (t < T.CUT) {                                       // sube los primeros escalones
    const k = SA.findIndex((s) => t >= s && t < s + T.STEP);
    if (k >= 0) { const u = prog(t, SA[k], SA[k] + T.STEP); r.anchor = climbAt(k, u); r.pose = climbPose(P10.climb, u, k % 2 ? 'l' : 'r'); }
    else { const i = SA.filter((s) => t >= s + T.STEP).length; r.anchor = STAND(i, -0.12); r.pose = mix(P10.climb, { ...P10.stand, head: -14 }, smooth(prog(t, SA[SA.length - 1] + T.STEP, T.CUT))); }
    r.g = 0.3 + 0.1 * prog(t, SA[0], T.CUT);
  } else if (t < EV.slip) {                                     // muy alto, en la tormenta
    const k = SB.findIndex((s) => t >= s && t < s + T.STEP);
    if (k >= 0) { const u = prog(t, SB[k], SB[k] + T.STEP); r.anchor = climbAt(10 + k, u); r.pose = climbPose(P10.tired, u, k % 2 ? 'l' : 'r'); }
    else { const i = 10 + SB.filter((s) => t >= s + T.STEP).length; r.anchor = STAND(i, -0.12); r.pose = { ...P10.tired }; }
    r.pose.head += 3 * Math.sin(t * 9);
    r.g = 0.35;
  } else if (t < T.DROP) {                                      // resbala, cae de rodillas, mira atrás... y arriba
    r.anchor = STAND(13, -0.12 - 0.14 * smooth(prog(t, EV.slip, EV.knees)));
    const fall = smooth(prog(t, EV.slip, EV.knees));
    r.pose = mix(P10.tired, P10.kneel, fall);
    if (t < EV.knees + 0.1) r.pose.lean += 10 * Math.sin(Math.PI * fall);
    const lb = smooth(prog(t, EV.look_back[0], EV.look_back[0] + 0.2)) * (1 - smooth(prog(t, EV.look_back[1] - 0.15, EV.look_back[1])));
    if (lb > 0.5) { r.facing = -1; r.anchor.x -= 0.0; }
    r.pose = mix(r.pose, P10.kneelBack, lb);
    const up = smooth(prog(t, EV.look_back[1], EV.beam + 0.4));
    r.pose = mix(r.pose, P10.kneelUp, up);
    const reach = smooth(prog(t, EV.hand + 0.35, T.DROP));
    if (reach > 0) r.ik.push({ side: 'r', target: contactAt(t).add(V3(-0.04, -0.06 * (1 - reach), 0)), amt: reach });
    r.g = 0.35 + 0.25 * smooth(prog(t, EV.beam, T.DROP));
    r.pose.head += 2 * Math.sin(t * 2.2);
  } else if (t < EV.climb) {                                    // agarra la mano y se levanta
    const u = prog(t, T.DROP, T.DROP + 1.0);
    if (u < 1) {
      const a = STAND(13, -0.26), b = STAND(14, -0.3);
      r.anchor = a.clone().lerp(b, smooth(u)); r.anchor.y = lerp(a.y, b.y, smooth(prog(u, 0.25, 0.85)));
      r.pose = mix(P10.kneelUp, climbPose(P10.climb, clamp(u * 1.1), 'r'), smooth(prog(u, 0, 0.4)));
      if (u > 0.6) r.pose = mix(r.pose, P10.stand, smooth(prog(u, 0.6, 1)));
    } else { r.anchor = STAND(14, -0.3); r.pose = { ...P10.stand, head: -10, lean: 0 }; }
    const hold = 1 - smooth(prog(t, T.DROP + 1.0, T.DROP + 1.5));
    if (hold > 0) r.ik.push({ side: 'r', target: contactAt(t), amt: hold });
    r.g = 0.9 + 1.0 * smooth(prog(t, T.DROP, T.DROP + 1.5)) + 0.4 * beatPulse(t);
  } else if (t < T.TOP) {                                       // suben juntos
    const k = Math.floor((t - EV.climb) / T.CLIMB2), u = ((t - EV.climb) % T.CLIMB2) / T.CLIMB2;
    r.anchor = climbAt(14 + k, u, -0.3); r.anchor.z = 0.3;
    r.pose = climbPose(P10.climb, u, k % 2 ? 'l' : 'r');
    r.g = 1.9 + 0.4 * beatPulse(t);
  } else {                                                      // la cima
    const u = prog(t, T.TOP, T.TOP + 0.9);
    r.anchor = V3(lerp(stepX(NS) - 0.3, TOP_X0 + 1.9, u), TOP_Y, lerp(0.3, 0.1, u));
    r.pose = u < 1 ? walk(P10.tall, Math.PI * (t - T.TOP) / 0.45, 15, 1.1) : mix(P10.tall, P10.horizon, smooth(prog(t, T.TOP + 0.9, EV.shoulder + 0.4)));
    r.g = 2.0 + 0.4 * beatPulse(t) + 1.0 * smooth(prog(t, EV.dissolve[0], EV.dissolve[1]));
  }
  return r;
}
// ------------------------------------------------------------------ el yo del futuro
function futureAt(t, hero) {
  if (t < EV.beam) return null;
  const r = { anchor: STAND(14, 0.18), facing: -1, pose: { ...P10.crouchReach }, ik: [], g: 2.6 + 0.5 * beatPulse(t), dark: 0, alpha: smooth(prog(t, EV.beam, EV.beam + 0.5)) };
  if (t < T.DROP) {
    const reach = smooth(prog(t, EV.hand - 0.1, EV.hand + 0.4));
    r.ik.push({ side: 'r', target: contactAt(t).add(V3(0.06, 0.05 + 0.25 * (1 - reach), 0)), amt: reach });
    return r;
  }
  if (t < EV.climb) {
    const u = prog(t, T.DROP, T.DROP + 1.0);
    r.anchor = STAND(14, lerp(0.18, 0.28, smooth(u)));
    r.pose = mix(P10.crouchReach, P10.tall, smooth(prog(u, 0.15, 1)));
    const hold = 1 - smooth(prog(t, T.DROP + 1.0, T.DROP + 1.5));
    if (hold > 0) r.ik.push({ side: 'r', target: contactAt(t).add(V3(0.04, 0.02, 0)), amt: hold });
    if (t > EV.reveal[0]) r.pose.head = -6 + 6 * Math.sin(Math.PI * prog(t, 12.2, 12.9));   // asiente
    return r;
  }
  if (t < T.TOP) {
    const k = Math.floor((t - EV.climb) / T.CLIMB2), u = ((t - EV.climb) % T.CLIMB2) / T.CLIMB2;
    r.facing = 1; r.anchor = k < 5 ? climbAt(15 + k, u, 0.1) : STAND(NS, 0.1 + 0.6 * u); r.anchor.z = -0.45;
    r.pose = climbPose(P10.tall, u, k % 2 ? 'r' : 'l');
    return r;
  }
  r.facing = 1;
  const u = prog(t, T.TOP, T.TOP + 1.0);
  const x1 = TOP_X0 + 1.9 - 0.5;
  r.anchor = V3(lerp(stepX(NS) + 0.7, x1, smooth(u)), TOP_Y, -0.4);
  r.pose = u < 1 ? walk(P10.tall, Math.PI * (t - T.TOP) / 0.45 + 1, 14, 1.1) : { ...P10.tall, head: -8 };
  if (u >= 1 && hero) {                                         // le apoya la mano en el hombro
    const hand = smooth(prog(t, EV.shoulder, EV.shoulder + 0.4));
    const Jh = jointsWorld(hero);
    r.ik.push({ side: 'r', target: Jh.sh.clone().add(V3(-0.04, 0.03, 0)), amt: hand });
  }
  r.alpha = 1 - smooth(prog(t, EV.dissolve[0] + 0.2, EV.dissolve[1]));
  return r.alpha > 0.01 ? r : null;
}
function jointsWorld(h) {
  const J0 = joints(h.pose, 1), f = h.facing;
  const base = h.anchor.clone().add(V3(0, -Math.max(J0.ft_l[1], J0.ft_r[1]) * MPU, 0));
  const out = {};
  for (const k in J0) out[k] = V3(base.x + J0[k][0] * f * MPU, base.y - J0[k][1] * MPU, h.anchor.z);
  return out;
}

// ------------------------------------------------------------------ la multitud gris (abajo)
const CROWD = [];
{ const r = mulberry32(17); for (let i = 0; i < 30; i++) CROWD.push({ x0: -10.5 + r() * 9.2, z: -3.2 + r() * 6.0, sp: 0.3 + r() * 0.12, ph: r() * 6, s: 0.94 + r() * 0.1 }); }
const PERSON_STYLE = { color: '#5c6370', back: '#434955', ink: '#06080b', glow: 'rgba(90,130,200,0.18)' };
function crowdAt(t) {
  return CROWD.map((c, i) => {
    const lo = -10.8, span = 9.6;
    const x = lo + (((c.x0 - c.sp * t - lo) % span) + span) % span;
    const a = smooth(prog(x, lo, lo + 0.8)) * (1 - smooth(prog(x, lo + span - 0.8, lo + span)));
    if (Math.abs(c.z - 0.3) < 0.35 && x > -2.6 && t < 0.6) return null;
    return { anchor: V3(x, 0, c.z), facing: -1, pose: walk(P10.crowd, (t * c.sp / 0.32) * Math.PI + c.ph, 11), ik: [], alpha: a, seed: 100 + i * 13 };
  }).filter(Boolean);
}

// ------------------------------------------------------------------ cámara
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
function heroC(t) { let s = V3(0, 0, 0); const n = 6; for (let i = 0; i < n; i++) s.add(heroAt(Math.max(0, t - 0.45 * i / n)).anchor); return s.multiplyScalar(1 / n); }
function blendShot(a, b, u) { return { pos: a.pos.clone().lerp(b.pos, u), tgt: a.tgt.clone().lerp(b.tgt, u), fov: lerp(a.fov, b.fov, u) }; }
function camAt(t) {
  const h = heroC(t), hx = h.x, hy = h.y;
  const A = { pos: V3(hx - 2.0, hy + 3.3, 7.4), tgt: V3(hx + 0.4, hy + 0.7, 0), fov: 50 };
  const B = { pos: V3(hx - 2.1, hy + 2.6, 6.2), tgt: V3(hx + 0.5, hy + 0.8, 0), fov: 52 };
  const P = { pos: V3(hx - 0.2, hy + 1.6, 1.0), tgt: V3(-4.5, 0.6, 0.4), fov: 50 };
  const B2 = { pos: V3(hx - 2.4, hy + 3.4, 6.4), tgt: V3(hx - 1.4, hy - 1.4, 0), fov: 54 };
  const C = { pos: V3(hx - 1.3, hy + 1.5, 4.9), tgt: V3(hx + 0.4, hy + 1.05, 0), fov: 54 };
  const Dm = { pos: V3(hx + 0.2, hy + 1.3, 4.5 - 0.3 * prog(t, EV.reveal[0], EV.reveal[1])), tgt: V3(hx + 0.22, hy + 1.05, 0), fov: 48 };
  const E = { pos: V3(hx - 1.9, hy + 2.4, 5.8), tgt: V3(hx + 0.6, hy + 0.9, 0), fov: 50 };
  const F = { pos: V3(hx - 0.7, TOP_Y + 0.7, 5.3 - 0.6 * prog(t, T.TOP + 1, T.END)), tgt: V3(hx + 0.5, TOP_Y + 1.7, 0), fov: 52 };
  let c;
  if (t < T.CUT) c = A;
  else if (t < EV.look_back[0] - 0.2) c = B;
  else if (t < EV.look_back[0] + 0.05) c = B;
  else if (t < EV.look_back[1]) c = { pos: P.pos.clone().add(V3(0, 0, -0.15 * prog(t, EV.look_back[0], EV.look_back[1]))), tgt: P.tgt, fov: P.fov };   // lo que ve: la multitud allá abajo
  else if (t < EV.beam) c = C;
  else if (t < T.DROP + 1.2) c = C;
  else if (t < EV.climb) c = blendShot(C, Dm, easeInOut(prog(t, T.DROP + 1.2, EV.reveal[0] + 0.3)));
  else if (t < T.TOP) c = blendShot(Dm, E, easeInOut(prog(t, EV.climb, EV.climb + 0.8)));
  else c = blendShot(E, F, easeInOut(prog(t, T.TOP, T.TOP + 1.4)));
  c = { pos: c.pos.clone(), tgt: c.tgt.clone(), fov: c.fov };
  const storm = t >= T.CUT && t < EV.look_back[0] ? 1 : 0.4;
  c.pos.x += n1(t) * 0.1 * (1 + storm); c.pos.y += n2(t) * 0.06 * (1 + storm);
  if (t >= EV.knees && t < EV.knees + 0.4) { const s = Math.exp(-(t - EV.knees) / 0.1); c.pos.y += Math.cos(t * 83) * 0.05 * s; }
  const punch = 0.012 * beatPulse(t) + 0.03 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.2) : 0);
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}

// ------------------------------------------------------------------ escalones: bordes que se encienden al pisarlos
function reachT(i) {
  const SA = EV.steps_a, SB = EV.steps_b;
  if (i <= 6) return SA[i - 1] + 0.35;
  if (i <= 10) return T.CUT - 0.5;
  if (i <= 13) return SB[i - 11] + 0.35;
  if (i === 14) return T.DROP + 0.5;
  return EV.climb + (i - 14) * T.CLIMB2 - 0.1;
}
const EDGE_COLD = col('#b6c6e0'), EDGE_AMB = col('#ffa94a'), EDGE_GOLD = col('#ffc266');
function stairsAt(t) {
  const kp = beatPulse(t);
  for (let i = 1; i <= NS; i++) {
    let lit = smooth(prog(t, reachT(i) - 0.15, reachT(i) + 0.35));
    const gold = smooth(prog(t, T.DROP + Math.abs(i - 14) * 0.07, T.DROP + Math.abs(i - 14) * 0.07 + 0.3));
    lit = Math.max(lit, gold);
    const c = EDGE_COLD.clone().multiplyScalar(0.45).lerp(EDGE_AMB.clone().lerp(EDGE_GOLD, gold).multiplyScalar(1.5 + 0.6 * kp * gold), lit);
    STAIR.edges[i - 1].material.color.copy(c);
    const sc = EDGE_COLD.clone().lerp(EDGE_AMB, lit);
    STAIR.spills[i - 1].material.uniforms.uCol.value.copy(sc); STAIR.spills[i - 1].material.uniforms.uOp.value = 0.12 + 0.55 * lit + 0.15 * kp * gold;
    STAIR.refl[i - 1].material.uniforms.uCol.value.copy(sc); STAIR.refl[i - 1].material.uniforms.uOp.value = 0.06 + 0.35 * lit + 0.1 * kp * gold;
  }
}

// ------------------------------------------------------------------ lluvia
const wrapC = (a, c, size) => { const lo = c - size / 2; return lo + (((a - lo) % size) + size) % size; };
const RV = { cold: V3(1.4, -12, 0.3), storm: V3(3.4, -15, 0.6), lull: V3(1.0, -8.5, 0.2), gold: V3(0.3, -2.3, 0.08) };
function rainAt(t, C) {
  const pa = rainGeo.attributes.position, ca = rainGeo.attributes.color, kp = beatPulse(t);
  const ph = [[0, T.CUT, RV.cold], [T.CUT, EV.look_back[0] - 0.05, RV.storm], [EV.look_back[0] - 0.05, T.DROP, RV.lull]];
  const vis0 = t < T.CUT ? 0.65 : t < EV.look_back[0] ? 1.0 : 0.35;
  for (let i = 0; i < RAIN_N; i++) {
    const d = DROPS[i];
    const ts = T.DROP + 0.05 + d.k * 0.55;                         // cada gota cambia a oro en su momento (oleada)
    const off = V3(0, 0, 0);
    for (const [a, b, v] of ph) { const dt = clamp(Math.min(t, ts, b) - a, 0, 99); off.addScaledVector(v, dt); }
    const goldOn = t >= ts;
    if (goldOn) off.addScaledVector(RV.gold, t - ts);
    const v = goldOn ? RV.gold : (t < T.CUT ? RV.cold : t < EV.look_back[0] - 0.05 ? RV.storm : RV.lull);
    const x = wrapC(d.u * RB.x + off.x, C.x, RB.x), y = wrapC(d.v * RB.y + off.y, C.y, RB.y), z = wrapC(d.w * RB.z + off.z, C.z, RB.z);
    const L = goldOn ? 0.065 : 0.042;
    pa.setXYZ(i * 2, x, y, z); pa.setXYZ(i * 2 + 1, x - v.x * L, y - v.y * L, z - v.z * L);
    let r, g, b;
    if (goldOn) { const on = d.k < 0.6 ? 1 : 0, a = on * d.b * (0.75 + 0.7 * kp) * 1.3; r = a; g = a * 0.7; b = a * 0.3; }
    else { const on = d.k < vis0 ? 1 : 0, a = on * d.b * (t >= T.CUT && t < EV.look_back[0] ? 0.62 : 0.45); r = a * 0.62; g = a * 0.72; b = a * 0.95; }
    ca.setXYZ(i * 2, r, g, b); ca.setXYZ(i * 2 + 1, r * 0.15, g * 0.15, b * 0.15);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
}

// ------------------------------------------------------------------ partículas
let SPB = [], SPK = [];
function buildSparks() {
  const r = mulberry32(2030); SPK = [];
  for (const b of SPB) for (let i = 0; i < b.n && SPK.length < SPARK_N; i++) {
    const a = r() * Math.PI * 2, el = (r() - 0.3) * Math.PI * 0.9, sp = b.sp * (0.35 + r() * 0.9);
    SPK.push({ b, vx: Math.cos(a) * Math.cos(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp * 0.6, vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
}
function particlesAt(t, C, hero, fut) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt = s ? t - s.b.t : -1;
    if (!s || !(dt >= 0 && dt < s.life)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    pa.setXYZ(i, s.b.pos.x + s.vx * dt, s.b.pos.y + s.vy * dt - 1.2 * dt * dt, s.b.pos.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * (s.b.g ?? 1.6);
    ca.setXYZ(i, v, v * 0.7, v * 0.32);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  // polvo dorado flotando (tras el drop; más en la cima)
  const on = smooth(prog(t, T.DROP, T.DROP + 1.0)) * (0.55 + 0.45 * smooth(prog(t, T.TOP, T.TOP + 1.5))), kp = beatPulse(t);
  const ma = motePts.geometry.attributes.position, mc = motePts.geometry.attributes.color;
  for (let i = 0; i < MOTE_N; i++) {
    const m = motes[i];
    ma.setXYZ(i, C.x - 5 + m.x * 10 + Math.sin(t * 0.3 * m.sp + m.ph) * 0.15, C.y - 3 + m.y * 7 + ((t * 0.06 * m.sp) % 1) * 0.4, -3 + m.z * 6);
    const v = on * (0.25 + 0.75 * m.sz) * (0.5 + 0.5 * Math.sin(t * 2 * m.sp + m.ph)) * (1 + 0.6 * kp) * 0.9;
    mc.setXYZ(i, v, v * 0.72, v * 0.36);
  }
  ma.needsUpdate = true; mc.needsUpdate = true;
  // el futuro se disuelve en luz que envuelve al héroe
  const ga = goldPts.geometry.attributes.position, gc = goldPts.geometry.attributes.color;
  const r = mulberry32(31);
  const Jh = jointsWorld(hero), chest = Jh.sh.clone().lerp(Jh.hip, 0.35);
  const fbase = V3(TOP_X0 + 1.4, TOP_Y, -0.4);
  for (let i = 0; i < GOLD_N; i++) {
    const t0 = EV.dissolve[0] + 0.1 + r() * 1.3, life = 0.8 + r() * 0.5;
    const src = fbase.clone().add(V3((r() - 0.5) * 0.4, 0.1 + r() * 1.6, (r() - 0.5) * 0.2));
    const ang = r() * 6.28, rad = 0.25 + r() * 0.35;
    const u = (t - t0) / life;
    if (u < 0 || u > 1.6) { ga.setXYZ(i, 0, -999, 0); gc.setXYZ(i, 0, 0, 0); continue; }
    const uu = clamp(u);
    const dst = chest.clone().add(V3(Math.cos(ang + u * 4) * rad * (1 - uu * 0.6), Math.sin(ang * 1.3 + u * 3) * rad * 1.4, Math.sin(ang + u * 4) * rad * 0.5));
    const p = src.clone().lerp(dst, easeInOut(uu)); p.y += 0.35 * Math.sin(Math.PI * uu);
    ga.setXYZ(i, p.x, p.y, p.z);
    const v = (u < 1 ? 1 : 1 - (u - 1) / 0.6) * 1.6;
    gc.setXYZ(i, v, v * 0.74, v * 0.36);
  }
  ga.needsUpdate = true; gc.needsUpdate = true;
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
  const rg = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.28, W / 2, H * 0.5, H * 0.78);
  rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, `rgba(2,2,3,${a})`);
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
}
function drawActor(act, fr, seed, style) {
  const { p, k } = scaleAt(act.anchor);
  if (p[2] > 1 || p[2] < -1 || p[0] < -200 || p[0] > W + 200 || p[1] < -300 || p[1] > H + 300) return null;
  const ik = act.ik.map((q) => ({ side: q.side, amt: q.amt ?? 1, target: S(q.target) }));
  const J = drawStick(p, k, act.pose, { seed: seed + fr * 7, anchorHip: false, facing: act.facing, ik, cracks: act.g, dark: act.dark, alpha: act.alpha, ...style });
  J.k = k; return J;
}
function label(txt, x, y, size, color, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a; ctx.font = `800 ${size}px ${FONT}`; ctx.letterSpacing = '3px'; ctx.textAlign = 'center';
  ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(8,4,2,0.85)'; ctx.strokeText(txt, x, y);
  ctx.shadowColor = 'rgba(255,170,80,0.6)'; ctx.shadowBlur = 14; ctx.fillStyle = color; ctx.fillText(txt, x, y); ctx.restore();
}

// ------------------------------------------------------------------ render
let showSafe = false;
const FUT_STYLE = { color: '#ffe3a6', back: '#f2c46e', ink: '#5a3208', glow: 'rgba(255,190,90,0.9)' };
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t);
  const c = camAt(t);
  camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld();
  sky.position.copy(camera.position);
  const warm = smooth(prog(t, T.DROP, T.DROP + 0.6)), dawn = smooth(prog(t, T.TOP - 0.6, T.TOP + 1.2));
  const storm = t >= T.CUT && t < EV.look_back[0] ? 1 : 0;
  // ---- cielo, niebla y luz
  skyMat.uniforms.uTop.value.copy(col('#04060b').lerp(col('#0d0a0a'), warm).lerp(col('#141428'), dawn));
  skyMat.uniforms.uHor.value.copy(col('#0d1420').lerp(col('#2a1a10'), warm).lerp(col('#ff8a35'), dawn));
  skyMat.uniforms.uSun.value.copy(V3(0.3, 0.05, -1).normalize()); skyMat.uniforms.uSunAmt.value = dawn * 0.6;
  scene.fog = new THREE.FogExp2(col('#0a0f18').lerp(col('#1a120c'), warm).lerp(col('#5a3420'), dawn), lerp(lerp(0.04, 0.03, warm), 0.006, dawn));
  let flashL = 0;
  for (const lt of [5.45, 6.35]) if (t >= lt && t < lt + 0.4) flashL = Math.max(flashL, Math.exp(-(t - lt) / 0.06) + 0.5 * Math.exp(-Math.abs(t - lt - 0.12) / 0.04));
  moon.intensity = lerp(1.7, 0.4, warm) * (1 - dawn) + 3.5 * flashL;
  hemi.color.copy(col('#6c7a96').lerp(col('#9a7a5a'), warm)); hemi.intensity = lerp(0.6, 0.6, warm) + 0.3 * dawn;
  fill.position.copy(c.pos).add(V3(0, 0.5, 0)); fill.color.copy(col('#9fb0cc').lerp(col('#e0b88c'), warm)); fill.intensity = 3.2;
  sunL.intensity = 1.2 * warm + 2.2 * dawn;
  const beam = smooth(prog(t, EV.beam, EV.beam + 0.4)) * (1 - smooth(prog(t, EV.climb - 0.5, EV.climb + 0.5)));
  const df = t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.25) : 0;
  beamSpot.intensity = 60 * beam + 60 * df; beamCone.material.uniforms.uOp.value = 0.22 * beam + 0.15 * df;
  renderer.toneMappingExposure = 1.0 + 0.4 * df + 0.6 * flashL - 0.12 * dawn;
  stairsAt(t);
  // ---- personajes (12 fps)
  const hero = heroAt(tq), fut = futureAt(tq, hero);
  const Jw = jointsWorld(hero);
  heroL.position.copy(Jw.sh.clone().lerp(Jw.hip, 0.3)).add(V3(0, 0, 0.4)); heroL.intensity = 1.0 * hero.g;
  if (fut) { const Jf = jointsWorld(fut); futL.position.copy(Jf.sh.clone().lerp(Jf.hip, 0.4)).add(V3(0, 0.1, 0.5)); futL.intensity = 9 * fut.alpha; } else futL.intensity = 0;
  const C = c.tgt.clone().lerp(c.pos, 0.35);
  rainAt(t, C);
  particlesAt(t, c.tgt, hero, fut);
  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);

  // la multitud (de lejos a cerca)
  if (t < EV.climb) {
    const cr = crowdAt(tq).map((a) => ({ a, d: camera.position.distanceTo(a.anchor) })).sort((p, q) => q.d - p.d);
    for (const { a } of cr) drawActor(a, fr, a.seed, PERSON_STYLE);
  }
  // el futuro detrás si está más lejos
  const futFirst = fut && fut.anchor.z < hero.anchor.z - 0.1;
  let Jf = null;
  const drawFut = () => {
    if (!fut) return;
    const sw = scaleAt(fut.anchor);
    const Jfw = jointsWorld(fut), ch = S(Jfw.sh.clone().lerp(Jfw.hip, 0.4));
    halo(ch[0], ch[1], 260 * sw.k, '255,190,100', 0.55 * fut.alpha);
    Jf = drawActor(fut, fr, 501, FUT_STYLE);
    if (Jf && fut.ik.length && fut.ik[0].amt > 0.05) halo(Jf.ha_r[0], Jf.ha_r[1], 70 * Jf.k, '255,220,150', 0.9 * fut.alpha * fut.ik[0].amt);
  };
  if (futFirst) drawFut();
  const Jh = drawActor(hero, fr, 1, {});
  if (Jh) { const ch = S(Jw.sh.clone().lerp(Jw.hip, 0.3)); halo(ch[0], ch[1], 120 * Jh.k, '255,175,70', Math.min(0.6, 0.05 + 0.13 * hero.g)); }
  if (!futFirst) drawFut();
  // contacto de las manos
  if (t >= T.DROP && t < T.DROP + 0.8) { const p = S(contactAt(t)); halo(p[0], p[1], 300, '255,215,140', 0.9 * Math.exp(-(t - T.DROP) / 0.2)); }
  // etiquetas
  if (Jh) label('HOY', Jh.head[0], Jh.head[1] - Jh.hr - 26, 34, '#ffcf73', Math.min(smooth(prog(t, 0.3, 0.7)), 1 - smooth(prog(t, 4.6, 5.0))) * 0.9);
  if (Jf) label('TU YO DEL FUTURO', Jf.head[0], Jf.head[1] - Jf.hr - 34, 40, '#ffe2a0', Math.min(smooth(prog(t, EV.reveal[0], EV.reveal[0] + 0.4)), 1 - smooth(prog(t, EV.shoulder - 0.3, EV.shoulder))) * fut.alpha);

  // ---- grading
  ctx.globalCompositeOperation = 'multiply';
  const gc = [lerp(162, 255, warm), lerp(178, 236, warm), lerp(214, 208, warm)].map(Math.round);
  ctx.fillStyle = `rgb(${gc.join(',')})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  if (flashL > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(180,200,255,${0.25 * Math.min(1, flashL)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (df > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,200,120,${0.45 * df})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  for (const tc of [EV.look_back[0] + 0.05, EV.look_back[1]]) if (Math.abs(t - tc) < 0.05) { ctx.fillStyle = `rgba(0,0,0,${1 - Math.abs(t - tc) / 0.05})`; ctx.fillRect(0, 0, W, H); }
  if (t >= T.CUT - 0.06 && t < T.CUT + 0.06) { ctx.fillStyle = `rgba(0,0,0,${1 - Math.abs(t - T.CUT) / 0.06})`; ctx.fillRect(0, 0, W, H); }
  vignette(lerp(0.72, 0.45, warm));

  // ---- textos
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, `rgba(4,3,3,${0.45 * a})`); g.addColorStop(0.75, `rgba(4,3,3,${0.45 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.5)), 1 - smooth(prog(t, 4.75, 5.0)));
  band(230, 340, aIntro);
  caption('SUBIR SOLO DUELE AL PRINCIPIO.', 300, aIntro, '#e6eefb', 54);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  band(250, 430, smooth(prog(t, SH.txt1 - 0.1, SH.txt1 + 0.1)));
  caption('NO TE RINDAS EN LA TORMENTA.', 320, smooth(prog(t, SH.txt1, SH.txt1 + 0.12)), '#f4e7cf', 56, pop(SH.txt1));
  caption('TU YO DEL FUTURO TE ESPERA ARRIBA.', 398, smooth(prog(t, SH.txt2, SH.txt2 + 0.12)), '#ffcf73', 56, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop; T.CUT = EV.cut; T.TOP = EV.top;
  T.CLIMB2 = (EV.top - EV.climb) / 6;
  BEATS = TL.beats.map((b) => ({ t: b.t, s: 1 }));
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  SPB = [{ t: T.DROP, pos: V3(stepX(13) + 0.4, 13 * R + 1.3, 0.1), n: 260, sp: 1.1, up: 0.3, life: 1.1, g: 2.2 }];
  buildSparks();
  return { SH, beats: BEATS.length };
};
window.__ready = true;
