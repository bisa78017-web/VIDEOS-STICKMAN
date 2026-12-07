// PILOTO 07 (ES) - "EL ENEMIGO EN LA CUERDA"
// Trepa por una cuerda; una silueta encapuchada se la corta; se impulsa en oro hasta la cima,
// le arranca la capucha... y es él mismo, hecho de sombra fría. Le tiende la mano y la sombra se funde en su pecho.
// Three.js (escenario vertical, 30 fps) + stickman 2D de tinta (Canvas 2D, animado a 12 fps).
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


// ------------------------------------------------------------------ el acantilado
// Pared vertical en x=0 mirando a -x (el abismo está en x<0). Cima (meseta) en y=Y_TOP para x>0.
// La cuerda cuelga desde una estaca en el borde; repisa pequeña donde se aferra tras la caída.
const Y_TOP = 9.0, LEDGE = V3(-0.12, 3.72, 0.3), ANCHOR = V3(0.42, Y_TOP + 0.12, 0.3), EDGE = V3(0.0, Y_TOP + 0.02, 0.3);
function relief(y, z) {
  return 0.16 * Math.sin(y * 1.7 + z * 0.6) * Math.sin(z * 1.3 - y * 0.4) + 0.08 * Math.sin(y * 4.1 + 1.3) * Math.cos(z * 3.7) + 0.035 * Math.sin(y * 11 + z * 9);
}
const wallTex = rockCanvas(21, [62, 58, 56], true, 1024); wallTex.repeat.set(5, 9);
const topTex = rockCanvas(22, [50, 46, 44], false, 512); topTex.repeat.set(30, 30);
const mWall = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95, vertexColors: true });
{
  // cara del acantilado: plano (z, y) desplazado en x por el relieve
  const g = new THREE.PlaneGeometry(40, 70, 160, 280);
  const pa = g.attributes.position, colr = new Float32Array(pa.count * 3);
  for (let i = 0; i < pa.count; i++) {
    const z = pa.getX(i), y = pa.getY(i) + (Y_TOP - 35);
    const near = Math.exp(-((z - 0.3) ** 2) / 0.8) * 0.75;           // más liso donde va la cuerda
    let x = -relief(y, z) * (1 - near) - 0.06;
    const lip = smooth(prog(y, Y_TOP - 0.25, Y_TOP)) * 0.1;            // el borde se redondea
    x += lip;
    pa.setXYZ(i, x, Math.min(y, Y_TOP), z);
    const sh = clamp((y + 6) / (Y_TOP + 6)) ** 1.4;                    // más oscuro hacia el fondo del abismo
    colr[i * 3] = colr[i * 3 + 1] = colr[i * 3 + 2] = 0.3 + 0.7 * sh;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  g.computeVertexNormals();
  // normales hacia -x
  const nn = g.attributes.normal; let flip = 0; for (let i = 0; i < nn.count; i += 97) flip += nn.getX(i);
  if (flip > 0) { g.setIndex(Array.from(g.index.array).reverse()); g.computeVertexNormals(); }
  scene.add(new THREE.Mesh(g, mWall));
}
// meseta de la cima: suelo oscuro que se pierde hacia el horizonte
const plateau = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ map: topTex, color: col('#8a8078'), roughness: 1 }));
plateau.rotation.x = -Math.PI / 2; plateau.position.set(150 - 0.05, Y_TOP, -140); scene.add(plateau);
// piedras sueltas en la cima
{
  const r = mulberry32(31), N = 60;
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: col('#3d3734'), roughness: 1, flatShading: true }), N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) {
    const x = 0.3 + r() * 9, z = 2.2 - r() * 14, s = 0.04 + r() ** 3 * 0.35;
    if (Math.abs(z - 0.0) < 0.9 && x < 3.2) continue;
    e.set(r() * 3, r() * 3, r() * 3); q.setFromEuler(e); m.compose(V3(x, Y_TOP + s * 0.3, z), q, V3(s, s * 0.6, s)); im.setMatrixAt(i, m);
  }
  scene.add(im);
}
// acantilado lejano al otro lado del abismo (profundidad)
{
  const g = new THREE.PlaneGeometry(120, 60, 60, 30), pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i); pa.setZ(i, 2.5 * Math.sin(x * 0.3 + y * 0.2) + 1.2 * Math.sin(x * 0.9)); if (y > 20) pa.setY(i, 20 + 2 * Math.sin(x * 0.4) + 1.5 * Math.sin(x * 1.3)); }
  g.computeVertexNormals();
  const far = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: col('#1a1715'), roughness: 1 }));
  far.rotation.y = Math.PI / 2; far.position.set(-34, Y_TOP - 22, -10); scene.add(far);
}
// repisa donde se aferra
const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.7), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95 }));
ledge.position.copy(LEDGE).add(V3(-0.02, -0.08, 0)); ledge.rotation.z = 0.08; scene.add(ledge);
// estaca de la cuerda
const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.42, 10), new THREE.MeshStandardMaterial({ color: col('#4a3a2c'), roughness: 0.8 }));
stake.position.copy(ANCHOR).add(V3(0, 0.08, 0)); scene.add(stake);

// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#8a7666'), col('#0a0808'), 0.5); scene.add(hemi);
const glow = new THREE.DirectionalLight(col('#ffb070'), 1.2);                   // resplandor ámbar que baja desde la cima
glow.position.set(-22, 26, 6); glow.target.position.set(0, 4, 0); scene.add(glow); scene.add(glow.target);
const rim = new THREE.DirectionalLight(col('#ffa050'), 0);                      // contraluz del amanecer (final)
rim.position.set(0, 4, -40); rim.target.position.set(1.5, 9, 0); scene.add(rim); scene.add(rim.target);
const coldL = new THREE.PointLight(col('#6d93d8'), 6, 8, 1.6); scene.add(coldL);    // luz fría alrededor de la sombra encapuchada
const heroL = new THREE.PointLight(col('#ffb45e'), 0, 7, 1.6); scene.add(heroL);    // el oro del héroe ilumina la piedra
const fill = new THREE.PointLight(col('#c8b8a8'), 8, 30, 1.4); scene.add(fill);     // relleno desde la cámara

// ------------------------------------------------------------------ partículas
function points(n, size, map) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  p.frustumCulled = false; scene.add(p); return p;
}
const SPARK_N = 1600, DUST_N = 600, MOTE_N = 600;
const sparkPts = points(SPARK_N, 0.05, DOT), dustPts = points(DUST_N, 0.22, SOFT), motePts = points(MOTE_N, 0.035, DOT);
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
const T = { DROP: 7.25, END: 22 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b.t; if (d >= 0 && d < 0.6) p = Math.max(p, (b.s ?? 1) * Math.exp(-d / tau)); } return p; }
const kickPulse = (t) => (t >= T.DROP ? pulseFrom(BEATS, t, 0.09) : 0);
const MPU = 1.8 / RIG_H;
const SH_H = SEG.torso * 0.9 * MPU;                  // cadera -> hombro (m)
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
function keys(t, ks) {                                   // interpolación suave entre claves [t, valor(V3)]
  if (t <= ks[0][0]) return ks[0][1].clone();
  for (let i = 0; i < ks.length - 1; i++) if (t < ks[i + 1][0]) { const u = smooth(prog(t, ks[i][0], ks[i + 1][0])); return ks[i][1].clone().lerp(ks[i + 1][1], u); }
  return ks[ks.length - 1][1].clone();
}
const P7 = {
  climbA: { lean: -6, head: -12, ua_l: 150, fa_l: 10, ua_r: 150, fa_r: 10, th_l: 74, sh_l: -52, th_r: 46, sh_r: -20 },
  climbB: { lean: -6, head: -12, ua_l: 150, fa_l: 10, ua_r: 150, fa_r: 10, th_l: 46, sh_l: -20, th_r: 74, sh_r: -52 },
  fall: { lean: -22, head: -30, ua_l: 200, fa_l: -20, ua_r: 150, fa_r: 30, th_l: 30, sh_l: -40, th_r: -12, sh_r: -24 },
  fallHit: { lean: 26, head: 22, ua_l: 120, fa_l: 40, ua_r: 100, fa_r: 60, th_l: 42, sh_l: -64, th_r: 18, sh_r: -30 },
  hang: { lean: 4, head: -46, ua_l: 18, fa_l: 14, ua_r: 170, fa_r: 0, th_l: 8, sh_l: -14, th_r: -6, sh_r: -4 },
  wallFeet: { lean: -2, head: -46, ua_l: 150, fa_l: 10, ua_r: 170, fa_r: 0, th_l: 80, sh_l: -46, th_r: 70, sh_r: -36 },
  coil: { lean: 16, head: -50, ua_l: 150, fa_l: 30, ua_r: 165, fa_r: 20, th_l: 104, sh_l: -118, th_r: 96, sh_r: -108 },
  launch: { lean: -8, head: -30, ua_l: 172, fa_l: 0, ua_r: 186, fa_r: 0, th_l: -6, sh_l: 0, th_r: 8, sh_r: -10 },
  tuck: { lean: 12, head: -10, ua_l: 60, fa_l: 40, ua_r: 80, fa_r: 30, th_l: 108, sh_l: -128, th_r: 98, sh_r: -118 },
  landCrouch: { lean: 36, head: -22, ua_l: -30, fa_l: 20, ua_r: 62, fa_r: 18, th_l: 84, sh_l: -112, th_r: 28, sh_r: -122 },
  stand: { lean: 3, head: -6, ua_l: 12, fa_l: 26, ua_r: -10, fa_r: 30, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  tense: { lean: 6, head: -2, ua_l: 16, fa_l: 34, ua_r: -6, fa_r: 40, th_l: -12, sh_l: 0, th_r: 12, sh_r: -4 },
  relaxed: { lean: 1, head: -4, ua_l: 8, fa_l: 8, ua_r: -4, fa_r: 10, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  tall: { lean: -4, head: -16, ua_l: -38, fa_l: -10, ua_r: 40, fa_r: 10, th_l: -12, sh_l: 0, th_r: 12, sh_r: 0 },
  // la sombra encapuchada
  hoodLook: { lean: 10, head: 36, ua_l: 10, fa_l: 10, ua_r: 8, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  kneel: { lean: 42, head: 34, ua_l: 30, fa_l: 40, ua_r: 60, fa_r: 20, th_l: 100, sh_l: -160, th_r: 40, sh_r: -112 },
  backstep: { lean: -10, head: 4, ua_l: 30, fa_l: 30, ua_r: 24, fa_r: 34, th_l: -14, sh_l: 0, th_r: 10, sh_r: -6 },
  hoodStand: { lean: -2, head: 2, ua_l: 10, fa_l: 10, ua_r: 8, fa_r: 12, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
};

// ------------------------------------------------------------------ posiciones clave
const ROPE_X = -0.13, HERO_CLIMB_X = -0.62, HANG = V3(-0.26, LEDGE.y - SH_H - 0.6, 0.3);
const LAND = V3(0.35, Y_TOP, 0.3), HERO_STOP = 1.4, SHADOW_X0 = 0.6, SHADOW_X = 2.2;
const MEET = () => V3((HERO_STOP + SHADOW_X) / 2, Y_TOP + 0.78 + SH_H - 0.08, 0.3);
let FALL = null, FLIGHT = null;
function climbHipY(t) { return 3.0 + 0.4 * smooth(stepIdx(t, EV.grabs) % 1) + 0.4 * Math.floor(stepIdx(t, EV.grabs)); }
function heroHipFall(t) { return keys(t, FALL); }
function flightAt(u) {                                   // bezier cuadrática del salto: pared -> cima
  const [a, c, b] = FLIGHT, v = 1 - u;
  return V3(v * v * a.x + 2 * v * u * c.x + u * u * b.x, v * v * a.y + 2 * v * u * c.y + u * u * b.y, 0.3);
}

// ------------------------------------------------------------------ actuación: EL HÉROE
function heroAct(t) {
  const kp = kickPulse(t);
  const r = { anchor: V3(HERO_CLIMB_X, climbHipY(t), 0.3), hip: true, facing: 1, pose: { ...P7.climbA }, ik: [], g: 0.12, dark: 0.15, fist: 0, open: 0 };
  if (t < EV.cut) {                                       // trepa mano sobre mano
    const si = stepIdx(t, EV.grabs), odd = Math.floor(si) % 2, u = si % 1;
    r.pose = mix(odd ? P7.climbA : P7.climbB, odd ? P7.climbB : P7.climbA, smooth(u));
    const shY = r.anchor.y + SH_H;
    const hi = shY + 0.3 + 0.1 * (1 - smooth(u)), lo = shY - 0.05;
    const reachHi = odd ? 'r' : 'l', reachLo = odd ? 'l' : 'r';
    r.ik = [{ side: reachHi, target: V3(ROPE_X, lerp(lo, hi, smooth(clamp(u * 2.2))), 0.3) }, { side: reachLo, target: V3(ROPE_X, hi - 0.1 * smooth(u) - 0.25, 0.3) }];
    r.pose.head = lerp(-12, -48, smooth(prog(t, EV.kneel - 0.2, EV.kneel + 0.2)));
    r.ropeHand = 'l';
    return r;
  }
  r.dark = 0.15;
  if (t < EV.catch) {                                     // cae golpeándose contra la pared
    r.anchor = heroHipFall(t);
    const h1 = EV.hits[0], h2 = EV.hits[1];
    const hit = Math.max(Math.exp(-Math.abs(t - h1) / 0.07), Math.exp(-Math.abs(t - h2) / 0.07));
    r.pose = mix(P7.fall, P7.fallHit, hit);
    r.pose.ua_l += 30 * Math.sin(t * 31); r.pose.ua_r += 25 * Math.sin(t * 27 + 1);
    r.dark = 0.15 + 0.45 * smooth(prog(t, h1, h1 + 0.1)) + 0.4 * smooth(prog(t, h2, h2 + 0.1));
    r.g = 0.12 + 1.4 * (t >= h1 ? Math.exp(-(t - h1) / 0.12) : 0) + 1.4 * (t >= h2 ? Math.exp(-(t - h2) / 0.12) : 0) + 0.25 * smooth(prog(t, h1, h2));
    r.ropeHand = 'l';
    return r;
  }
  r.dark = 1; r.ropeHand = 'l';
  const ig = smooth(prog(t, EV.ignite[0], EV.ignite[1]));
  r.g = 0.35 + 1.45 * ig ** 1.3 + (t >= EV.catch ? 0.8 * Math.exp(-(t - EV.catch) / 0.15) : 0);
  if (t < T.DROP) {                                       // colgado de una mano de la roca; mira arriba
    const sw = Math.sin((t - EV.catch) * 3.1) * 0.06 * Math.exp(-(t - EV.catch) / 1.2);
    r.anchor = HANG.clone().add(V3(sw, 0.25 * Math.exp(-(t - EV.catch) / 0.08) * 0, 0));
    if (t < EV.catch + 0.12) r.anchor.y += 0.18 * (1 - prog(t, EV.catch, EV.catch + 0.12));
    r.pose = { ...P7.hang };
    r.pose.lean += sw * 60;
    const f1 = smooth(prog(t, EV.feet[0] - 0.12, EV.feet[0])), f2 = smooth(prog(t, EV.feet[1] - 0.12, EV.feet[1]));
    const feetPose = mix(P7.hang, P7.wallFeet, 1);
    r.pose.th_l = lerp(P7.hang.th_l, feetPose.th_l, f1); r.pose.sh_l = lerp(P7.hang.sh_l, feetPose.sh_l, f1);
    r.pose.th_r = lerp(P7.hang.th_r, feetPose.th_r, f2); r.pose.sh_r = lerp(P7.hang.sh_r, feetPose.sh_r, f2);
    r.anchor.x -= 0.22 * f1;
    const pull = (g) => (t >= g ? 0.05 * Math.sin(Math.PI * prog(t, g, g + 0.3)) : 0);
    r.anchor.y += pull(EV.regrip[0]) + pull(EV.regrip[1]);
    const coil = smooth(prog(t, 6.95, T.DROP));
    r.pose = mix(r.pose, P7.coil, coil);
    r.anchor.y += 0.1 * coil; r.anchor.x -= 0.05 * coil;
    r.ik = [{ side: 'r', target: LEDGE.clone().add(V3(0, 0.02, 0)) }];
    const lg = smooth(prog(t, EV.regrip[1] - 0.15, EV.regrip[1]));
    if (lg > 0) r.ik.push({ side: 'l', target: V3(-0.07, LEDGE.y - 0.32, 0.3), amt: lg });
    r.pose.head = lerp(-46, -56, ig) + Math.sin(t * 40) * 1.5 * ig;
    return r;
  }
  r.ropeHand = null;
  r.g = 1.5 + 1.0 * Math.exp(-(t - T.DROP) / 0.25) + 0.5 * kp;
  if (t < SH.land) {                                      // vuela en oro hasta la cima
    const u = prog(t, T.DROP, SH.land), e = 1 - (1 - u) ** 1.6;
    r.anchor = flightAt(e);
    r.pose = u < 0.25 ? mix(P7.coil, P7.launch, smooth(u / 0.12)) : u < 0.8 ? mix(P7.launch, P7.tuck, smooth((u - 0.25) / 0.3)) : mix(P7.tuck, P7.landCrouch, smooth((u - 0.8) / 0.2));
    return r;
  }
  // aterriza firme y se levanta frente a la silueta
  r.hip = false; r.anchor = LAND.clone();
  const st = SH.steps;
  if (t < st[0] - 0.1) {
    r.pose = mix(P7.landCrouch, P7.tense, smooth(prog(t, SH.land + 0.3, SH.land + 0.85)));
    r.fist = smooth(prog(t, SH.land + 0.5, SH.land + 0.8));
    return r;
  }
  r.fist = 1;
  const stepLen = (HERO_STOP - LAND.x) / st.length;
  if (t < st[st.length - 1] + 0.25) {                     // avanza decidido en el beat
    const idx = stepIdx(t, st);
    r.anchor.x = LAND.x + stepLen * Math.min(idx, st.length);
    r.pose = walk(P7.tense, Math.PI * idx + Math.PI / 2, 16, 1.2);
    if (t > st[st.length - 1]) r.pose = mix(r.pose, P7.tense, smooth(prog(t, st[st.length - 1], st[st.length - 1] + 0.25)));
    return r;
  }
  r.anchor.x = HERO_STOP;
  r.pose = { ...P7.tense };
  const un = SH.unhood;
  if (t < un + 0.45) {                                    // le quita la capucha de un solo movimiento
    const head = shadowHeadWorld(t);
    const reach = smooth(prog(t, un - 0.35, un - 0.05));
    const yank = smooth(prog(t, un, un + 0.25));
    const tgt = head.clone().lerp(V3(HERO_STOP - 0.55, head.y + 0.35, 0.3), yank);
    r.ik = [{ side: 'r', target: tgt, amt: reach * (1 - smooth(prog(t, un + 0.25, un + 0.45))) }];
    r.pose.lean = lerp(6, 14, reach) - 16 * yank;
    r.fist = 1 - 0.5 * reach;
    return r;
  }
  // frente a frente: espejo perfecto
  r.pose = mirrorBeat(t, P7.tense);
  r.fist = 1 - smooth(prog(t, SH.relax, SH.relax + 0.35));
  r.open = smooth(prog(t, SH.relax + 0.1, SH.relax + 0.4));
  if (t >= SH.relax) r.pose = mix(r.pose, P7.relaxed, smooth(prog(t, SH.relax, SH.relax + 0.4)));
  if (t >= SH.reach - 0.25) {                             // le tiende la mano abierta
    const amt = smooth(prog(t, SH.reach - 0.25, SH.reach + 0.2));
    const back = smooth(prog(t, SH.touch + 0.8, SH.touch + 1.4));
    const chest = V3(HERO_STOP + 0.12, Y_TOP + 0.78 + SH_H * 0.7, 0.3);
    r.ik = [{ side: 'r', target: MEET().lerp(chest, back), amt }];
    r.pose.lean = lerp(r.pose.lean, 5, amt);
  }
  const fuse = smooth(prog(t, SH.touch + 0.2, SH.fuse));
  r.g = 1.4 + 1.3 * fuse + 0.5 * kp + (t >= SH.fuse ? 1.0 * Math.exp(-(t - SH.fuse) / 0.3) : 0);
  if (t >= SH.fuse - 0.2) {                               // todas las grietas al máximo frente al amanecer
    const u = smooth(prog(t, SH.fuse - 0.2, SH.fuse + 0.5));
    r.pose = mix(r.pose, P7.tall, u); r.ik = r.ik.map((k) => ({ ...k, amt: (k.amt ?? 1) * (1 - u) }));
  }
  return r;
}
// pequeño gesto que la sombra copia al mismo tiempo (para que se lea "es su reflejo")
function mirrorBeat(t, base) {
  const p = { ...base }, m = SH.mirror;
  const a = smooth(prog(t, m - 0.15, m + 0.2)) * (1 - smooth(prog(t, m + 1.2, m + 1.6)));
  p.head = lerp(base.head, 22, a); p.lean = lerp(base.lean, -2, a);
  const b = smooth(prog(t, m + 0.4, m + 0.7)) * (1 - smooth(prog(t, m + 1.5, m + 1.9)));
  p.ua_l = lerp(base.ua_l, 60, b); p.fa_l = lerp(base.fa_l, 70, b);
  p.lean += Math.sin(t * 2.2) * 1.2;
  return p;
}

// ------------------------------------------------------------------ actuación: LA SILUETA (y luego, la sombra)
function shadowX(t) {
  if (t < 2.1) return lerp(SHADOW_X0 + 0.7, SHADOW_X0, smooth(prog(t, EV.hood, 2.1)));
  if (t < T.DROP) return SHADOW_X0;
  return lerp(SHADOW_X0, SHADOW_X, smooth(prog(t, T.DROP + 0.05, T.DROP + 0.6)));
}
function shadowAct(t) {
  const r = { anchor: V3(shadowX(t), Y_TOP, 0.3), hip: false, facing: -1, pose: { ...P7.hoodLook }, ik: [], g: 0, dark: 1, hood: 1, eyes: 1, alpha: 1 };
  r.alpha = smooth(prog(t, EV.hood - 0.15, EV.hood + 0.35));
  if (t < 2.1) { r.pose = walk(P7.hoodStand, Math.PI * (t - EV.hood) * 3.2, 14); r.pose = mix(r.pose, P7.hoodLook, smooth(prog(t, 1.9, 2.3))); return r; }
  if (t < 4.0) {                                          // se agacha junto a la estaca y corta
    const k = smooth(prog(t, EV.kneel, EV.kneel + 0.3)) * (1 - smooth(prog(t, EV.cut + 0.2, 4.0)));
    r.pose = mix(P7.hoodLook, P7.kneel, k);
    const slash = smooth(prog(t, EV.cut - 0.08, EV.cut + 0.04));
    if (k > 0.01) r.ik = [{ side: 'r', target: ANCHOR.clone().add(V3(-0.02, -0.02, 0)).lerp(V3(-0.35, Y_TOP + 0.25, 0.3), slash), amt: k }];
    r.blade = k * (t < EV.cut + 0.3 ? 1 : 0);
    return r;
  }
  if (t < T.DROP) { r.pose = mix(P7.hoodLook, { ...P7.hoodLook, head: 44 }, 0.5 + 0.5 * Math.sin(t * 1.3)); return r; }
  if (t < SH.unhood) {                                    // retrocede ante el salto; luego espera
    const u = prog(t, T.DROP + 0.05, T.DROP + 0.6);
    r.pose = u < 1 ? walk(P7.backstep, -Math.PI * u * 3, 12) : mix(P7.backstep, P7.hoodStand, smooth(prog(t, T.DROP + 0.6, SH.land + 0.6)));
    return r;
  }
  // sin capucha: es él mismo (misma silueta y postura, en espejo), hecha de sombra fría
  const un = SH.unhood;
  r.hood = 0; r.eyes = 1 - smooth(prog(t, un, un + 0.5));
  const hero = heroAct(t);
  r.pose = mix(P7.hoodStand, hero.pose, smooth(prog(t, un + 0.05, un + 0.35)));
  if (t < un + 0.35) r.pose = mix(r.pose, { ...P7.backstep, head: 10 }, (1 - smooth(prog(t, un, un + 0.35))) * 0.6);
  r.ik = [];
  if (t >= SH.reach) {                                    // duda... y apoya su mano en la de él
    r.pose = { ...hero.pose };
    const doubt = smooth(prog(t, SH.reach, SH.reach + 0.3)) * (1 - smooth(prog(t, SH.touch - 0.55, SH.touch - 0.25)));
    r.pose.head = lerp(hero.pose.head, 34, doubt); r.pose.lean = lerp(hero.pose.lean, -6, doubt);
    const amt = smooth(prog(t, SH.touch - 0.5, SH.touch));
    r.ik = [{ side: 'r', target: MEET().add(V3(0.015, 0, 0)), amt }];
  }
  r.fist = hero.fist; r.open = hero.open;
  const diss = smooth(prog(t, SH.touch + 0.25, SH.fuse - 0.2));
  r.alpha = 1 - diss; r.diss = diss;
  return r;
}
function shadowHeadWorld(t) {
  const x = shadowX(t);
  return V3(x - 0.04, Y_TOP + 0.78 + 0.59 + 0.25, 0.3);
}

// ------------------------------------------------------------------ cámara
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
const SHOTS = {
  A: { pos: V3(-3.9, 6.6, 12.8), tgt: V3(-0.35, 7.0, 0), fov: 50 },
  B: { pos: V3(-3.3, 0.9, 9.4), tgt: V3(-0.3, 5.5, 0), fov: 52 },
  C: { pos: V3(-1.7, 10.9, 6.4), tgt: V3(0.95, 9.95, 0), fov: 48 },
  D: { pos: V3(1.86, 10.6, 7.6), tgt: V3(1.8, 9.95, 0), fov: 42 },
  E: { pos: V3(1.84, 10.5, 6.4), tgt: V3(1.8, 10.0, 0), fov: 40 },
  F: { pos: V3(1.84, 10.55, 7.4), tgt: V3(1.8, 10.05, 0), fov: 42 },
};
function blendShot(a, b, u) { return { pos: a.pos.clone().lerp(b.pos, u), tgt: a.tgt.clone().lerp(b.tgt, u), fov: lerp(a.fov, b.fov, u) }; }
function camAt(t) {
  let c;
  if (t < EV.shotB) {
    c = blendShot(SHOTS.A, SHOTS.A, 0); c.pos.z -= 0.6 * prog(t, 0, EV.cut);
    const fall = smooth(prog(t, EV.cut + 0.05, EV.catch + 0.2));
    c.tgt.y -= 0.55 * fall; c.pos.y -= 0.35 * fall;
  } else if (t < T.DROP) {
    c = blendShot(SHOTS.B, SHOTS.B, 0); c.pos.z -= 0.8 * prog(t, EV.shotB, T.DROP); c.pos.y += 0.2 * prog(t, EV.shotB, T.DROP);
  } else if (t < SH.land + 0.15) {                        // sigue el salto: contrapicado que se eleva hasta la cima
    const u = easeInOut(prog(t, T.DROP, SH.land + 0.15));
    c = blendShot(SHOTS.B, SHOTS.C, u);
    const h = flightAt(clamp(1 - (1 - prog(t, T.DROP, SH.land)) ** 1.6));
    c.tgt.lerp(h.clone().add(V3(0.3, 0.4, 0)), 0.55 * Math.sin(Math.PI * u));
  } else if (t < 9.0) c = blendShot(SHOTS.C, SHOTS.C, 0);
  else if (t < 11.5) c = blendShot(SHOTS.C, SHOTS.D, easeInOut(prog(t, 9.0, 11.5)));   // gira a plano medio
  else if (t < 15.5) c = blendShot(SHOTS.D, SHOTS.E, easeInOut(prog(t, 11.5, 12.4)));
  else c = blendShot(SHOTS.E, SHOTS.F, easeInOut(prog(t, 15.5, 19.5)));
  c.pos.x += n1(t) * 0.12; c.pos.y += n2(t) * 0.08;
  let sh = 0;
  for (const [t0, a, tau] of [[EV.cut, 0.5, 0.1], [EV.hits[0], 0.9, 0.1], [EV.hits[1], 0.8, 0.1], [EV.catch, 0.5, 0.1], [T.DROP, 1.4, 0.16], [SH.land, 1.0, 0.12], [SH.fuse, 0.6, 0.2]]) if (t >= t0) sh += a * Math.exp(-(t - t0) / tau);
  if (t >= SH.unhood) sh += 0.35 * Math.exp(-(t - SH.unhood) / 0.1);
  const amp = t < SH.land + 0.2 ? 0.1 : 0.035;
  if (sh > 0.01) { c.pos.x += Math.sin(t * 97) * amp * sh; c.pos.y += Math.cos(t * 83) * amp * 1.2 * sh; }
  const punch = 0.02 * kickPulse(t) + 0.05 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.15) : 0);
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}

// ------------------------------------------------------------------ partículas 3D
let SPB = [], DSB = [], SPK = [], DST = [];
function buildParticles() {
  const r = mulberry32(2027);
  SPK = [];
  for (const b of SPB) for (let i = 0; i < b.n && SPK.length < SPARK_N; i++) {
    const a = r() * Math.PI * 2, el = (r() - 0.3) * Math.PI * 0.9, sp = b.sp * (0.35 + r() * 0.9);
    SPK.push({ b, vx: Math.cos(a) * Math.cos(el) * sp + (b.vx || 0), vz: Math.sin(a) * Math.cos(el) * sp * 0.6, vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
  DST = [];
  for (const b of DSB) for (let i = 0; i < b.n && DST.length < DUST_N; i++) {
    const a = r() * Math.PI * 2, s = (0.3 + r() * 1.2) * b.sp;
    DST.push({ b, ox: (r() - 0.5) * 0.8, oz: (r() - 0.5) * 0.6, vx: Math.cos(a) * s, vz: Math.sin(a) * s * 0.5, vy: (0.15 + r() * 0.8) * b.sp, ph: r() * 6, sz: r() });
  }
}
function particlesAt(t, camTgt) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt = s ? t - s.b.t : -1;
    if (!s || !(dt >= 0 && dt < s.life)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    pa.setXYZ(i, s.b.pos.x + s.vx * dt, s.b.pos.y + s.vy * dt - 3.2 * dt * dt, s.b.pos.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * (s.b.g ?? 1.6), c = s.b.col || [1, 0.7, 0.28];
    ca.setXYZ(i, v * c[0], v * c[1], v * c[2]);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  const da = dustPts.geometry.attributes.position, dc = dustPts.geometry.attributes.color;
  for (let i = 0; i < DUST_N; i++) {
    const d = DST[i], dt = d ? t - d.b.t : -1;
    if (!d || !(dt >= 0 && dt < 2.4)) { da.setXYZ(i, 0, -999, 0); dc.setXYZ(i, 0, 0, 0); continue; }
    const e = 1 - Math.exp(-dt * 2.2);
    da.setXYZ(i, d.b.pos.x + d.ox + d.vx * e, d.b.pos.y + d.vy * e + 0.05 * Math.sin(t + d.ph), d.b.pos.z + d.oz + d.vz * e);
    const v = (1 - dt / 2.4) * 0.1 * (0.5 + d.sz), c = d.b.col;
    dc.setXYZ(i, v * c[0], v * c[1], v * c[2]);
  }
  da.needsUpdate = true; dc.needsUpdate = true;
  const ma = motePts.geometry.attributes.position, mc = motePts.geometry.attributes.color;
  const kp = kickPulse(t), warm = smooth(prog(t, T.DROP, T.DROP + 1.5));
  const bright = lerp(0.18, 0.85, warm) * (1 + 0.8 * kp);
  const colr = [1.0, lerp(0.8, 0.68, warm), lerp(0.62, 0.3, warm)];
  for (let i = 0; i < MOTE_N; i++) {
    const m = motes[i];
    ma.setXYZ(i, camTgt.x + (m.x - 0.5) * 7 + Math.sin(t * 0.3 * m.sp + m.ph) * 0.25, camTgt.y + (m.y - 0.5) * 9 + ((t * 0.12 * m.sp) % 1) * 0.6, (m.z - 0.5) * 5 + 0.8);
    const tw = 0.5 + 0.5 * Math.sin(t * 2.0 * m.sp + m.ph), v = bright * (0.3 + 0.7 * m.sz) * tw;
    mc.setXYZ(i, v * colr[0], v * colr[1], v * colr[2]);
  }
  ma.needsUpdate = true; mc.needsUpdate = true;
}

// ------------------------------------------------------------------ 2D: cuerda, capucha, efectos
function halo(x, y, r, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function ropeLine(pts, k, frayEnd) {
  if (pts.length < 2) return;
  const P = pts.map((p) => (Array.isArray(p) ? p : S(p)));
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const path = () => { ctx.beginPath(); P.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); };
  path(); ctx.strokeStyle = '#0d0805'; ctx.lineWidth = Math.max(4, 7.5 * k); ctx.stroke();
  path(); ctx.strokeStyle = '#a98a62'; ctx.lineWidth = Math.max(2, 3.8 * k); ctx.stroke();
  ctx.setLineDash([3 * k, 6 * k]); path(); ctx.strokeStyle = 'rgba(60,40,22,0.8)'; ctx.lineWidth = Math.max(1, 1.6 * k); ctx.stroke(); ctx.setLineDash([]);
  if (frayEnd) {                                          // extremo deshilachado
    const e = P[P.length - 1], q = P[P.length - 2], dx = e[0] - q[0], dy = e[1] - q[1], l = Math.hypot(dx, dy) || 1;
    for (let i = -2; i <= 2; i++) {
      const a = Math.atan2(dy, dx) + i * 0.35;
      ctx.beginPath(); ctx.moveTo(e[0], e[1]); ctx.lineTo(e[0] + Math.cos(a) * 9 * k, e[1] + Math.sin(a) * 9 * k);
      ctx.strokeStyle = '#a98a62'; ctx.lineWidth = Math.max(1, 1.5 * k); ctx.stroke();
    }
  }
  ctx.restore();
}
function drawRope(t, J, k) {
  const sway = (y) => 0.05 * Math.sin(t * 1.7 + y * 0.6) * (1 - clamp((y + 2) / 11));
  if (t < EV.cut) {
    const low = Math.min(J.ha_l[1], J.ha_r[1]);
    const pts = [ANCHOR, EDGE, V3(ROPE_X, Y_TOP - 0.35, 0.3)];
    const top = S(pts[2]);
    const bottomW = [V3(ROPE_X + sway(-3), -3.5, 0.3)].map(S);
    ropeLine([...pts.map(S), [lerp(top[0], J.ha_l[0], 0.0), top[1]], [J.ha_r[1] < J.ha_l[1] ? J.ha_r[0] : J.ha_l[0], low], J.ha_r[1] < J.ha_l[1] ? J.ha_l : J.ha_r, ...bottomW], k);
    return;
  }
  // tramo cortado que queda colgando de la estaca
  const fl = Math.exp(-(t - EV.cut) / 0.6);
  ropeLine([ANCHOR, EDGE, V3(ROPE_X + 0.08 * Math.sin((t - EV.cut) * 9) * fl, Y_TOP - 0.55, 0.3)].map(S), k, true);
  // el resto cae con él (en su mano izquierda) hasta que salta
  if (!J || t >= T.DROP + 0.8) return;
  const h = J.ha_l, rel = t >= T.DROP ? (t - T.DROP) : 0;
  const whip = Math.exp(-(t - EV.cut) / 0.3);
  const topEnd = [h[0] + 10 * k + 30 * k * whip * Math.sin((t - EV.cut) * 20), h[1] - 55 * k + 25 * k * whip];
  const fallOff = rel * rel * 2200;
  if (t < T.DROP) ropeLine([topEnd, h, [h[0] - 6 * k, h[1] + 160 * k], [h[0] - 14 * k + Math.sin(t * 2) * 6 * k, H + 200]], k, false);
  else ropeLine([[topEnd[0], topEnd[1] + fallOff], [h[0], h[1] + fallOff + 50 * k], [h[0] - 14 * k, H + 400 + fallOff]], k, false);
  if (t < T.DROP) { const e = topEnd; ropeLine([[h[0], h[1]], e], k, true); }
}
function drawHood(J, a, eyes, t, fly) {
  const k = J.k, hr = J.hr, f = J.f || -1;
  ctx.save(); ctx.globalAlpha = a;
  if (fly) { ctx.translate(fly.x, fly.y); ctx.translate(J.head[0], J.head[1]); ctx.rotate(fly.rot); ctx.translate(-J.head[0], -J.head[1]); }
  const hx = J.head[0], hy = J.head[1];
  // manto: de los hombros a las rodillas, más ancho abajo
  const kn = [(J.kn_l[0] + J.kn_r[0]) / 2, Math.max(J.kn_l[1], J.kn_r[1]) + 10 * k];
  const sh = J.neck;
  const wTop = 1.25 * hr, wBot = 2.3 * hr;
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(sh[0] - wTop, sh[1] - 4 * k);
    ctx.quadraticCurveTo(sh[0] - wTop * 1.4, (sh[1] + kn[1]) / 2, kn[0] - wBot, kn[1]);
    for (let i = 0; i <= 6; i++) ctx.lineTo(kn[0] - wBot + (2 * wBot) * i / 6, kn[1] + (i % 2 ? 7 : 0) * k + Math.sin(t * 3 + i) * 3 * k);
    ctx.quadraticCurveTo(sh[0] + wTop * 1.4, (sh[1] + kn[1]) / 2, sh[0] + wTop, sh[1] - 4 * k);
    ctx.closePath();
  };
  // capucha: cabeza ampliada con punta hacia atrás
  const hood = () => {
    ctx.beginPath();
    const R = hr * 1.45;
    ctx.moveTo(hx + f * R * 0.95, hy + R * 0.45);
    ctx.quadraticCurveTo(hx + f * R * 1.05, hy - R * 1.05, hx - f * R * 0.2, hy - R * 1.12);
    ctx.quadraticCurveTo(hx - f * R * 1.25, hy - R * 0.9, hx - f * R * 1.35, hy - R * 0.05);
    ctx.quadraticCurveTo(hx - f * R * 1.2, hy + R * 0.9, hx - f * R * 0.2, hy + R * 1.0);
    ctx.quadraticCurveTo(hx + f * R * 0.5, hy + R * 1.0, hx + f * R * 0.95, hy + R * 0.45);
    ctx.closePath();
  };
  ctx.lineJoin = 'round';
  for (const [shape] of [[body], [hood]]) {
    shape(); ctx.lineWidth = Math.max(4, 7 * k); ctx.strokeStyle = '#04060a'; ctx.stroke();
    ctx.fillStyle = '#121a26'; ctx.fill();
    shape(); ctx.lineWidth = Math.max(1.2, 2 * k); ctx.strokeStyle = 'rgba(110,150,215,0.55)'; ctx.stroke();
  }
  // hueco negro de la cara y ojos azul frío
  ctx.beginPath(); ctx.ellipse(hx + f * hr * 0.55, hy + hr * 0.15, hr * 0.62, hr * 0.78, 0, 0, Math.PI * 2); ctx.fillStyle = '#010203'; ctx.fill();
  ctx.restore();
  if (eyes > 0.01) {
    const flick = 0.85 + 0.15 * Math.sin(t * 7.3) * Math.sin(t * 3.1);
    for (const dx of [0.35, 0.85]) {
      const ex = hx + f * hr * dx + (fly ? fly.x : 0), ey = hy + hr * 0.02 + (fly ? fly.y : 0);
      halo(ex, ey, 22 * k, '120,170,255', 0.7 * eyes * a * flick);
      ctx.save(); ctx.globalAlpha = eyes * a; ctx.fillStyle = '#d8ecff'; ctx.shadowColor = 'rgba(110,170,255,1)'; ctx.shadowBlur = 10 * k;
      ctx.beginPath(); ctx.ellipse(ex, ey, 3.6 * k, 2.4 * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }
}
function drawHands(J, act, gold) {
  const k = J.k;
  for (const s of ['l', 'r']) {
    const h = J['ha_' + s], e = J['el_' + s];
    if (act.fist > 0.02) {
      ctx.save(); ctx.globalAlpha = act.fist * (act.alpha ?? 1);
      ctx.fillStyle = gold ? '#f1e6d1' : '#7f8fa6'; ctx.strokeStyle = gold ? '#120904' : '#06080c'; ctx.lineWidth = 3 * k;
      ctx.beginPath(); ctx.arc(h[0], h[1], 10 * k, 0, Math.PI * 2); ctx.stroke(); ctx.fill(); ctx.restore();
    }
    if (act.open > 0.02 && s === 'r') {                     // mano abierta: dedos
      const a0 = Math.atan2(h[1] - e[1], h[0] - e[0]);
      ctx.save(); ctx.globalAlpha = act.open * (act.alpha ?? 1); ctx.lineCap = 'round';
      for (let i = -1.5; i <= 1.5; i += 1) {
        const a = a0 + i * 0.28;
        ctx.beginPath(); ctx.moveTo(h[0], h[1]); ctx.lineTo(h[0] + Math.cos(a) * 17 * k, h[1] + Math.sin(a) * 17 * k);
        ctx.strokeStyle = gold ? '#120904' : '#06080c'; ctx.lineWidth = 7 * k; ctx.stroke();
        ctx.strokeStyle = gold ? '#f1e6d1' : '#7f8fa6'; ctx.lineWidth = 3.6 * k; ctx.stroke();
      }
      ctx.restore();
    }
  }
}
// corriente de polvo dorado de la sombra al pecho del héroe
function goldStream(t, Js, Jh, diss) {
  if (!Js || !Jh || diss <= 0 || t > SH.fuse + 0.6) return;
  const r = mulberry32(404), chest = [lerp(Jh.neck[0], Jh.hip[0], 0.3), lerp(Jh.neck[1], Jh.hip[1], 0.3)];
  const src = ['head', 'neck', 'hip', 'el_l', 'el_r', 'ha_l', 'ha_r', 'kn_l', 'kn_r', 'ft_l', 'ft_r', 'sh'];
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 420; i++) {
    const j = Js[src[i % src.length]], born = SH.touch + 0.2 + r() * (SH.fuse - SH.touch - 0.4), life = 0.55 + r() * 0.35;
    const u = (t - born) / life;
    if (u < 0 || u > 1) continue;
    const p0 = [j[0] + (r() - 0.5) * 24 * Js.k, j[1] + (r() - 0.5) * 24 * Js.k];
    const c1 = [lerp(p0[0], chest[0], 0.5) + (r() - 0.5) * 120 * Js.k, Math.min(p0[1], chest[1]) - (40 + r() * 90) * Js.k];
    const e = easeInOut(u), v = 1 - e;
    const x = v * v * p0[0] + 2 * v * e * c1[0] + e * e * chest[0], y = v * v * p0[1] + 2 * v * e * c1[1] + e * e * chest[1];
    const a = Math.sin(Math.PI * u) * 0.9, s = (1.5 + r() * 2.5) * Js.k;
    ctx.fillStyle = `rgba(255,${190 + Math.floor(r() * 50)},${90 + Math.floor(r() * 60)},${a})`;
    ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function drawActor(act, fr, seed, style) {
  const { p, k } = scaleAt(act.anchor);
  if (p[2] > 1 || p[2] < -1) return null;
  const ik = act.ik.map((q) => ({ side: q.side, amt: q.amt ?? 1, target: S(q.target) }));
  const J = drawStick(p, k, act.pose, { seed: seed + fr * 7, anchorHip: act.hip, facing: act.facing, ik, cracks: act.g, dark: act.dark, alpha: act.alpha, ...style });
  J.f = act.facing;
  return J;
}

// ------------------------------------------------------------------ render
let showSafe = false;
const SHADOW_STYLE = { color: '#8494ab', back: '#5f6c80', ink: '#05070b', glow: 'rgba(110,150,220,0.3)' };
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = kickPulse(t);
  const c = camAt(t);
  camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld();
  sky.position.copy(camera.position);

  // luz y atmósfera
  const warm = smooth(prog(t, T.DROP, T.DROP + 1.5)), dawn = smooth(prog(t, SH.relax, SH.fuse + 0.8));
  const hero = heroAct(tq), sh = shadowAct(tq);
  skyMat.uniforms.uTop.value.set('#050407').lerp(col('#120a08'), warm).lerp(col('#2a1408'), dawn);
  skyMat.uniforms.uHor.value.set('#5a2e12').lerp(col('#a2521c'), warm).lerp(col('#e2782f'), dawn);
  {
    const el = lerp(-0.06, 0.05, smooth(prog(t, SH.relax, SH.fuse))) + 0.025 * prog(t, SH.fuse, T.END);
    const d = V3(MEET().x - c.pos.x, 0, MEET().z - 40 - c.pos.z).normalize(); d.y = el; d.normalize();
    skyMat.uniforms.uSun.value.copy(d); skyMat.uniforms.uSunAmt.value = smooth(prog(t, SH.relax - 0.5, SH.fuse)) * 0.5;
    rim.intensity = 2.5 * dawn;
  }
  scene.fog.color.set('#07060a').lerp(col('#1c0f08'), warm).lerp(col('#5a2c12'), dawn * 0.6);
  scene.fog.density = lerp(0.035, 0.02, warm) - 0.008 * dawn;
  glow.intensity = lerp(1.1, 1.6, warm) + 0.4 * kp;
  hemi.intensity = lerp(0.5, 0.6, warm);
  coldL.position.set(shadowX(t) - 0.2, Y_TOP + 1.4, 0.9); coldL.intensity = 7 * (1 - smooth(prog(t, SH.touch + 0.2, SH.fuse)));
  const hc = hero.hip ? hero.anchor.clone().add(V3(0.1, 0.3, 0.35)) : hero.anchor.clone().add(V3(0.1, 1.1, 0.35));
  heroL.position.copy(hc); heroL.intensity = 2.2 * Math.max(0, hero.g - 0.3) + 6 * kp * (t > T.DROP ? 1 : 0);
  fill.position.copy(c.pos).add(V3(0, 1.0, 0)); fill.intensity = t < T.DROP ? 16 : 7;
  let ex = 1.0 + 0.1 * warm + 0.1 * kp;
  if (t >= T.DROP) ex += 0.8 * Math.exp(-(t - T.DROP) / 0.12);
  if (t >= SH.fuse) ex += 0.35 * Math.exp(-(t - SH.fuse) / 0.25);
  ex -= 0.25 * dawn;
  renderer.toneMappingExposure = ex;
  particlesAt(t, c.tgt);
  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);

  // abismo: el fondo se hunde en negro
  if (t < SH.land) {
    const g = ctx.createLinearGradient(0, H * 0.55, 0, H);
    g.addColorStop(0, 'rgba(2,2,3,0)'); g.addColorStop(1, 'rgba(2,2,3,0.85)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  // personajes
  let Js = null;
  if (sh.alpha > 0.01) {
    Js = drawActor(sh, fr, sh.hood ? 500 : 1, SHADOW_STYLE);
    if (Js) {
      drawHands(Js, sh, false);
      if (sh.blade > 0.01) {
        const h = Js.ha_r;
        ctx.save(); ctx.globalAlpha = sh.blade; ctx.strokeStyle = '#d8ecff'; ctx.lineWidth = 3 * Js.k; ctx.shadowColor = 'rgba(120,170,255,1)'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(h[0], h[1]); ctx.lineTo(h[0] - 26 * Js.k, h[1] + 14 * Js.k); ctx.stroke(); ctx.restore();
      }
      if (sh.hood) drawHood(Js, sh.alpha, sh.eyes, t, null);
    }
  }
  // capucha arrancada que sale volando en la mano del héroe
  let Jh = drawActor(hero, fr, 1, {});
  if (Jh) {
    drawHands(Jh, hero, true);
    if (t >= SH.unhood && t < SH.unhood + 0.6 && Js) {
      const u = prog(t, SH.unhood, SH.unhood + 0.6);
      const hd = Js.head;
      const pull = [Jh.ha_r[0] - hd[0], Jh.ha_r[1] - hd[1]];
      const fly = { x: pull[0] * Math.min(1, u * 4) - 700 * Js.k * easeIn(u), y: pull[1] * Math.min(1, u * 4) - 260 * Js.k * u + 700 * Js.k * u * u, rot: -2.2 * u };
      drawHood(Js, 1 - smooth(prog(u, 0.2, 0.75)), 0, t, fly);
    }
  }
  if (Js && sh.hood === 0 && Js.k) { /* nada: la sombra ya se ve tal cual */ }
  drawRope(t, Jh, Jh ? Jh.k : 1);
  if (Jh && t >= T.DROP - 0.1) {                          // el oro irradia
    const chest = [lerp(Jh.neck[0], Jh.hip[0], 0.3), lerp(Jh.neck[1], Jh.hip[1], 0.3)];
    halo(chest[0], chest[1], 170 * Jh.k, '255,175,70', Math.min(0.5, 0.1 + 0.12 * hero.g) + 0.15 * kp);
  } else if (Jh && hero.g > 0.5) {
    const chest = [lerp(Jh.neck[0], Jh.hip[0], 0.3), lerp(Jh.neck[1], Jh.hip[1], 0.3)];
    halo(chest[0], chest[1], 140 * Jh.k, '255,175,70', 0.08 * hero.g);
  }
  if (Js && sh.diss > 0) goldStream(t, Js, Jh, sh.diss);
  if (Js && Jh && t >= SH.touch && t < SH.touch + 0.8) {    // las palmas se tocan
    const m = S(MEET()); halo(m[0], m[1], 120 * Jh.k, '255,200,110', 0.9 * Math.exp(-(t - SH.touch) / 0.25));
  }
  if (t >= EV.cut && t < EV.cut + 0.3) { const e = S(EDGE.clone().add(V3(-0.05, -0.3, 0))); halo(e[0], e[1], 140, '140,180,255', 0.9 * Math.exp(-(t - EV.cut) / 0.07)); }

  // grading: frío con resplandor ámbar arriba -> cálido tras el drop
  ctx.globalCompositeOperation = 'multiply';
  const cold = 1 - warm;
  ctx.fillStyle = `rgb(${Math.round(lerp(255, 205, cold * 0.4))},${Math.round(lerp(238, 214, cold * 0.4))},${Math.round(lerp(212, 235, cold * 0.4))})`;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const flash = (t0, a, tau, rgb) => { if (t >= t0 && t < t0 + 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(${rgb},${a * Math.exp(-(t - t0) / tau)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); } };
  flash(T.DROP, 0.85, 0.12, '255,190,90'); flash(SH.land, 0.3, 0.1, '255,190,90'); flash(SH.fuse, 0.55, 0.2, '255,200,110');
  for (const h of EV.hits) flash(h, 0.18, 0.06, '255,190,90');
  const rg = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.3, W / 2, H * 0.5, H * 0.78);
  rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(2,2,3,0.6)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);

  // textos
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, `rgba(4,3,3,${0.4 * a})`); g.addColorStop(0.75, `rgba(4,3,3,${0.4 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.2, 0.6)), 1 - smooth(prog(t, 4.2, 4.5)));
  band(230, 340, aIntro);
  caption('SIEMPRE HAY ALGUIEN FRENÁNDOTE.', 300, aIntro, '#f4e7cf', 50);
  if (Js && t >= SH.unhood + 0.6 && t < SH.reach) {        // TÚ MISMO.
    const a = Math.min(smooth(prog(t, SH.unhood + 0.6, SH.unhood + 0.85)), 1 - smooth(prog(t, SH.relax - 0.3, SH.relax)));
    const pop = Math.exp(-Math.max(0, t - SH.unhood - 0.6) / 0.12);
    tagLabel('TÚ MISMO.', Js, a, pop);
  }
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  band(250, 430, smooth(prog(t, SH.txt1 - 0.1, SH.txt1 + 0.1)));
  caption('EL ENEMIGO NUNCA ESTUVO AFUERA.', 320, smooth(prog(t, SH.txt1, SH.txt1 + 0.12)), '#f4e7cf', 52, pop(SH.txt1));
  caption('PERO TAMPOCO EL HÉROE.', 396, smooth(prog(t, SH.txt2, SH.txt2 + 0.12)), '#ffcf73', 56, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  return true;
};
function tagLabel(txt, Js, a, pop) {
  if (a <= 0.01) return;
  const x = clamp(Js.head[0], SAFE.left + 170, W - SAFE.right - 170), y = Js.head[1] - Js.hr - 70 * Math.max(0.6, Js.k);
  ctx.save(); ctx.globalAlpha = a; ctx.font = `900 66px ${FONT}`; ctx.letterSpacing = '4px'; ctx.textAlign = 'center';
  ctx.translate(x, y); ctx.scale(1 + 0.15 * pop, 1 + 0.15 * pop);
  ctx.lineJoin = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(3,5,9,0.92)'; ctx.strokeText(txt, 0, 0);
  ctx.fillStyle = '#d6e4f7'; ctx.shadowColor = 'rgba(110,160,240,0.7)'; ctx.shadowBlur = 16; ctx.fillText(txt, 0, 0);
  ctx.restore();
  // trazo fino que apunta a la sombra
  ctx.save(); ctx.globalAlpha = a * 0.7; ctx.strokeStyle = '#9fb6d6'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(Js.head[0], y + 18); ctx.lineTo(Js.head[0], Js.head[1] - Js.hr - 14); ctx.stroke(); ctx.restore();
}

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop;
  BEATS = TL.beats.map((b) => ({ t: b.t, s: Math.max(0.35, b.s) }));
  const yTop = 3.0 + 0.4 * EV.grabs.length;
  FALL = [[EV.cut, V3(HERO_CLIMB_X, yTop, 0.3)], [EV.hits[0], V3(-0.3, yTop - 0.9, 0.3)], [(EV.hits[0] + EV.hits[1]) / 2, V3(-0.6, yTop - 1.55, 0.3)],
    [EV.hits[1], V3(-0.32, yTop - 2.25, 0.3)], [EV.catch, HANG.clone().add(V3(0, 0.18, 0))]];
  const start = V3(HANG.x - 0.27, HANG.y + 0.1, 0.3);
  FLIGHT = [start, V3(-1.0, Y_TOP + 3.2, 0.3), V3(LAND.x, Y_TOP + 0.55, 0.3)];
  const gold = [1, 0.7, 0.28], blue = [0.6, 0.75, 1.0];
  SPB = [
    { t: EV.cut, pos: EDGE.clone().add(V3(-0.05, -0.3, 0)), n: 60, sp: 1.2, up: 0.4, life: 0.6, g: 1.6, col: blue },
    { t: EV.hits[0], pos: V3(-0.05, yTop - 0.6, 0.3), n: 90, sp: 1.6, up: 0.6, life: 0.7, g: 2.0, vx: -0.8 },
    { t: EV.hits[1], pos: V3(-0.05, yTop - 1.9, 0.3), n: 90, sp: 1.6, up: 0.6, life: 0.7, g: 2.0, vx: -0.8 },
    { t: EV.catch, pos: LEDGE.clone(), n: 40, sp: 0.9, up: 0.3, life: 0.5, g: 1.4 },
    { t: T.DROP, pos: V3(-0.05, HANG.y, 0.3), n: 420, sp: 3.4, up: 1.2, life: 1.2, g: 3.0, vx: -1.0 },
    { t: SH.land, pos: LAND.clone().add(V3(0, 0.05, 0)), n: 220, sp: 2.2, up: 1.0, life: 1.0, g: 2.4 },
    { t: SH.touch, pos: MEET(), n: 80, sp: 0.9, up: 0.6, life: 0.9, g: 1.8 },
    { t: SH.fuse, pos: V3(HERO_STOP + 0.1, Y_TOP + 1.25, 0.3), n: 360, sp: 2.4, up: 1.4, life: 1.6, g: 2.4 },
  ];
  for (let i = 1; i <= 6; i++) { const tt = T.DROP + (SH.land - T.DROP) * i / 7; SPB.push({ t: tt, pos: flightAt(1 - (1 - i / 7) ** 1.6), n: 40, sp: 0.6, up: -0.3, life: 0.8, g: 2.2 }); }
  DSB = [
    { t: EV.hits[0], pos: V3(-0.05, yTop - 0.6, 0.3), n: 80, sp: 0.6, col: [0.55, 0.5, 0.48] },
    { t: SH.land, pos: LAND.clone(), n: 200, sp: 1.2, col: [1.0, 0.75, 0.5] },
  ];
  buildParticles();
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  return { SH, beats: BEATS.length };
};
window.__ready = true;
