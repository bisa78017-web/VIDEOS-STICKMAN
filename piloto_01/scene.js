// THE EMPTY CROWD - estadio 3D (Three.js, cámara a 30 fps) + stickman 2D de tinta (Canvas 2D, animado a 12 fps).
// Lo controla render.cjs: window.setup(timeline) y luego window.renderFrame(i) por cada cuadro.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const W = 1080, H = 1920;
let TL = null;        // timeline.json (latidos, paso, corte, drop)
let FPS = 30, AFPS = 12;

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
const R = mulberry32(20261206);
const col = (h) => new THREE.Color(h);

// ------------------------------------------------------------------ renderer
const out = document.getElementById('out');
const ctx = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const glCanvas = renderer.domElement;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 400);

// paleta "Noir Ámbar"
const FOG_DARK = col('#0b0705'), FOG_LIT = col('#3a2818');
scene.fog = new THREE.FogExp2(FOG_DARK.clone(), 0.034);
scene.background = FOG_DARK.clone();

// ------------------------------------------------------------------ geometría del estadio
const NR = 16, R0 = 13.0, DR = 1.25, Y0 = 1.35, DH = 0.95;   // filas de gradas (anillo completo)
const rowR = (i) => R0 + i * DR, rowY = (i) => Y0 + i * DH;

// gradas escalonadas (un solo LatheGeometry)
{
  const pts = [new THREE.Vector2(R0 - 0.02, 0), new THREE.Vector2(R0, Y0)];
  for (let i = 0; i < NR; i++) {
    pts.push(new THREE.Vector2(rowR(i) + DR, rowY(i)));
    pts.push(new THREE.Vector2(rowR(i) + DR, rowY(i) + DH));
  }
  const top = rowY(NR - 1) + DH;
  pts.push(new THREE.Vector2(rowR(NR) + 1.5, top + 2.6), new THREE.Vector2(rowR(NR) + 3, top + 2.6),
    new THREE.Vector2(rowR(NR) + 3, 0));
  const g = new THREE.LatheGeometry(pts, 160);
  const m = new THREE.MeshLambertMaterial({ color: col('#2e251d'), emissive: col('#2a160a') });
  scene.add(new THREE.Mesh(g, m));
  scene.userData.tierMat = m;
  // barandilla frontal (línea fina)
  const rail = new THREE.Mesh(new THREE.TorusGeometry(R0 - 0.05, 0.035, 6, 200),
    new THREE.MeshLambertMaterial({ color: col('#5a4632') }));
  rail.rotation.x = Math.PI / 2; rail.position.y = Y0 + 0.9; scene.add(rail);
}

// piso + escenario
const floor = new THREE.Mesh(new THREE.CircleGeometry(80, 64), new THREE.MeshLambertMaterial({ color: col('#15100c') }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);
const STAGE_TOP = 1.2;
{
  const st = new THREE.Mesh(new THREE.BoxGeometry(20, STAGE_TOP, 4.6), new THREE.MeshLambertMaterial({ color: col('#2c231c') }));
  st.position.set(0, STAGE_TOP / 2, 0); scene.add(st);
  const edgeMat = new THREE.MeshBasicMaterial({ color: col('#ffb45a') });
  const edge = new THREE.Mesh(new THREE.BoxGeometry(20, 0.03, 0.03), edgeMat);
  edge.position.set(0, STAGE_TOP + 0.01, 2.31); scene.add(edge);
  scene.userData.edgeMat = edgeMat;
}

// asientos (InstancedMesh)
const seats = [];   // {pos: Vector3, rot, row, ang}
{
  for (let i = 0; i < NR; i++) {
    const r = rowR(i) + 0.5, n = Math.floor((2 * Math.PI * r) / 0.72);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const seg = Math.PI * 2 / 20, m = ((a % seg) + seg) % seg;
      if (m * r < 1.1) continue;                          // pasillos radiales
      seats.push({ pos: new THREE.Vector3(r * Math.sin(a), rowY(i), r * Math.cos(a)), rot: a + Math.PI, row: i, ang: a });
    }
  }
  const seatG = new THREE.BoxGeometry(0.52, 0.1, 0.46); seatG.translate(0, 0.42, 0);
  const backG = new THREE.BoxGeometry(0.52, 0.5, 0.08); backG.translate(0, 0.68, 0.22);
  const legG = new THREE.BoxGeometry(0.08, 0.4, 0.3); legG.translate(0, 0.2, 0.05);
  const geo = mergeGeometries([seatG, backG, legG]);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: col('#8a5b2e') }), seats.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  seats.forEach((s, i) => { q.setFromAxisAngle(up, s.rot); m4.compose(s.pos, q, s1); mesh.setMatrixAt(i, m4); });
  scene.add(mesh);
}

// las 2 personas reales (dibujadas en 2D más tarde): elegimos sus asientos
function seatNear(deg, row) {
  const a = THREE.MathUtils.degToRad(deg);
  let best = null, bd = 1e9;
  seats.forEach((s, i) => { if (s.row !== row) return; const d = Math.abs(Math.atan2(Math.sin(s.ang - a), Math.cos(s.ang - a))); if (d < bd) { bd = d; best = i; } });
  return best;
}
const PHONE_PEOPLE = [
  { seat: seatNear(150, 6), seed: 11 },
  { seat: seatNear(212, 1), seed: 23 },
];
const reserved = new Set(PHONE_PEOPLE.map((p) => p.seat));

// multitud fantasma: siluetas sentadas (solo existen en la oscuridad)
const ghosts = [];
let ghostMesh, eyePoints, eyeBase;
{
  const head = new THREE.SphereGeometry(0.16, 12, 9); head.translate(0, 1.2, 0);
  const torso = new THREE.CapsuleGeometry(0.21, 0.36, 4, 8); torso.scale(1.45, 1, 0.75); torso.translate(0, 0.72, 0);
  const g = mergeGeometries([head.toNonIndexed(), torso.toNonIndexed()]);
  // borde ámbar en la parte alta (contraluz), el resto casi negro
  const pos = g.attributes.position, colors = new Float32Array(pos.count * 3);
  const dark = col('#060403'), rim = col('#6a3c17'), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), z = pos.getZ(i);
    const k = smooth((y - 1.27) / 0.08) * 0.75 + smooth((y - 0.95) / 0.06) * (1 - smooth((y - 1.02) / 0.05)) * 0.22;
    c.copy(dark).lerp(rim, clamp(k)); colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  seats.forEach((s, i) => { if (!reserved.has(i) && R() < 0.9) ghosts.push({ seat: i, vanish: 0, eye: R() < 0.6, sz: 0.9 + R() * 0.22 }); });
  ghostMesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true }), ghosts.length);
  ghostMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(ghostMesh);
  // ojos / destellos: 2 puntos por silueta elegida
  const eyes = ghosts.filter((gh) => gh.eye);
  const ep = new Float32Array(eyes.length * 6);
  eyes.forEach((gh, k) => {
    const s = seats[gh.seat];
    const fwd = new THREE.Vector3(-Math.sin(s.ang), 0, -Math.cos(s.ang));
    const side = new THREE.Vector3(Math.cos(s.ang), 0, -Math.sin(s.ang));
    for (let e = 0; e < 2; e++) {
      const p = s.pos.clone().add(new THREE.Vector3(0, 1.21 * gh.sz, 0)).addScaledVector(fwd, 0.17 * gh.sz).addScaledVector(side, e ? 0.055 : -0.055);
      ep.set([p.x, p.y, p.z], (k * 2 + e) * 3);
    }
  });
  const eg = new THREE.BufferGeometry();
  eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
  eg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(eyes.length * 6), 3));
  eyePoints = new THREE.Points(eg, new THREE.PointsMaterial({
    size: 0.11, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, map: dotTexture(), fog: false,
  }));
  eyeBase = eyes.map(() => ({ ph: R() * 100, rate: 0.3 + R() * 1.4 }));
  eyes.forEach((gh, k) => { gh.eyeIndex = k; });
  scene.add(eyePoints);
}

function dotTexture(hard = 0.25) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(hard, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// destellos tipo flash de cámara entre la multitud
const flashes = [];
{
  const tex = dotTexture(0.08);
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: col('#ffe3b5'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    sp.scale.set(1.2, 1.2, 1); sp.material.opacity = 0; scene.add(sp); flashes.push(sp);
  }
}

// luces del estadio (torres en el borde) + guirnaldas de focos en las filas
const LAMPS = [];
{
  const tex = dotTexture(0.05);
  const n = 12, r = rowR(NR) + 2.2, h = rowY(NR - 1) + 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.26;
    const p = new THREE.Vector3(r * Math.sin(a), h, r * Math.cos(a));
    const mat = new THREE.MeshBasicMaterial({ color: col('#1b120a') });
    const panel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.6, 0.3), mat);
    panel.position.copy(p); panel.lookAt(0, 2, 0); scene.add(panel);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 9, 6), new THREE.MeshLambertMaterial({ color: col('#241a12') }));
    pole.position.set(p.x * 1.02, h - 4.6, p.z * 1.02); scene.add(pole);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: col('#ffc77a'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    glow.position.copy(p); glow.scale.set(10, 10, 1); glow.material.opacity = 0; scene.add(glow);
    LAMPS.push({ mat, glow, order: i });
  }
}
let bulbPoints, bulbInfo = [];
{
  const ps = [];
  for (const row of [0, 4, 8, 12]) {
    const r = rowR(row) + 0.05, n = Math.floor((2 * Math.PI * r) / 0.9);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      ps.push(r * Math.sin(a), rowY(row) - 0.08, r * Math.cos(a));
      bulbInfo.push({ a, row });
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ps), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ps.length), 3));
  bulbPoints = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.34, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: dotTexture(0.12), fog: false }));
  scene.add(bulbPoints);
}

// luces
const hemi = new THREE.HemisphereLight(col('#ffb766'), col('#1c130c'), 0.05); scene.add(hemi);
const sunA = new THREE.DirectionalLight(col('#ffbe73'), 0); sunA.position.set(-20, 30, 15); scene.add(sunA);
const sunB = new THREE.DirectionalLight(col('#ff9a4a'), 0); sunB.position.set(25, 22, -18); scene.add(sunB);
const spot = new THREE.SpotLight(col('#ffb04d'), 60, 0, 0.26, 0.55, 0); scene.add(spot); scene.add(spot.target);
const backHaze = [];   // halos grandes detrás de la multitud: dan el contraluz de las siluetas
{
  const tex = dotTexture(0.0);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i - 3) * 0.34;
    const r = rowR(NR) + 6;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: col('#b8662a'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    sp.position.set(r * Math.sin(a), rowY(NR - 1) + 4 + (i % 2) * 3, r * Math.cos(a));
    sp.scale.set(30, 16, 1); sp.material.opacity = 0.12; scene.add(sp); backHaze.push(sp);
  }
}

// cono volumétrico del foco + charco de luz
const CONE_H = 15.5;
const coneMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uColor: { value: col('#ffad4f') }, uI: { value: 1 }, uT: { value: 0 } },
  vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV; varying vec2 vXZ;
    void main(){ vY = position.y / ${CONE_H.toFixed(1)} + 0.5; vXZ = position.xz;
      vec4 mv = modelViewMatrix * vec4(position,1.0); vV = -mv.xyz; vN = normalMatrix * normal;
      gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 uColor; uniform float uI; uniform float uT; varying float vY; varying vec3 vN; varying vec3 vV; varying vec2 vXZ;
    void main(){ float facing = abs(dot(normalize(vN), normalize(vV)));
      float edge = pow(facing, 1.6);
      float a = atan(vXZ.y, vXZ.x);
      float streak = 0.82 + 0.18 * sin(a * 9.0 + uT * 0.4) * sin(a * 23.0 - uT * 0.2);
      float fall = smoothstep(0.0, 0.12, vY) * (0.35 + 0.65 * pow(vY, 0.7));
      gl_FragColor = vec4(uColor * edge * fall * streak * uI * 0.2, 1.0); }`,
});
const cone = new THREE.Mesh(new THREE.ConeGeometry(2.3, CONE_H, 64, 1, true), coneMat);
scene.add(cone);
const poolMat = new THREE.MeshBasicMaterial({ map: dotTexture(0.15), color: col('#ff9c3d'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 });
const pool = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), poolMat);
pool.rotation.x = -Math.PI / 2; scene.add(pool);

// polvo en el aire
const DUST_N = 2600;
const dust = [];
let dustPoints;
{
  for (let i = 0; i < DUST_N; i++) {
    const inBeam = i < 900;
    dust.push({
      x: inBeam ? (R() - 0.5) * 4.4 : (R() - 0.5) * 30, y: inBeam ? 1.3 + R() * 13 : 1 + R() * 16,
      z: inBeam ? (R() - 0.5) * 4.4 : (R() - 0.5) * 30 - 2,
      vx: (R() - 0.5) * 0.06, vy: (R() - 0.3) * 0.05, ph: R() * 6.28, w: 0.2 + R() * 0.6, b: 0.4 + R() * 0.6, beam: inBeam,
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST_N * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(DUST_N * 3), 3));
  dustPoints = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.035, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: dotTexture(0.2), fog: true }));
  scene.add(dustPoints);
}

// ------------------------------------------------------------------ guion: posición del stickman
const S0 = new THREE.Vector3(-2.6, STAGE_TOP, 1.0);
const WALK_V = 0.95;
function heroX(t) {
  let x = S0.x;
  if (t >= 13.0) x += 0.55 * easeInOut(prog(t, 13.0, 13.5));
  if (t > 14.7) {                                   // arranca a caminar suave y luego a velocidad
    const tt = t - 14.7;
    x += WALK_V * (tt < 0.6 ? tt * tt / 1.2 : tt - 0.3);
  }
  return x;
}
const heroPos = (t) => new THREE.Vector3(heroX(t), STAGE_TOP, S0.z);

// ------------------------------------------------------------------ guion: luz
const lightsOn = (t) => smooth(prog(t, TL.drop, TL.drop + 1.1));
function heartPulse(t) {             // 0..1 en cada latido (decae rápido)
  let p = 0;
  if (t >= TL.cut) return 0;
  for (const b of TL.heartbeats) { const d = t - b; if (d >= 0 && d < 0.5) p = Math.max(p, Math.exp(-d / 0.09)); }
  return p;
}

// ------------------------------------------------------------------ guion: cámara
function cylToVec(c, th, r, h) { return new THREE.Vector3(c.x + r * Math.sin(th), h, c.z + r * Math.cos(th)); }
function cameraAt(t) {
  const hp = heroPos(t);
  let pos, tgt, fov;
  // A + B: dolly-zoom (vértigo) frente a las gradas, el stickman en primer plano
  const camA = (tt) => {
    const u = easeInOut(prog(tt, 0, 11));
    const v = easeInOut(prog(tt, 11, 14.5));
    const d = lerp(lerp(10.5, 6.2, u), 4.9, v);
    const f = lerp(lerp(28, 46, u), 50, v);
    const x = S0.x + lerp(0.55, 0.75, u) + 0.35 * v * 0;
    const y = lerp(lerp(2.25, 2.05, u), 1.85, v);
    const p = new THREE.Vector3(x + 0.45 * v, y, S0.z + d);
    const g = new THREE.Vector3(S0.x + 1.0 + 0.4 * v, lerp(lerp(3.2, 3.9, u), 3.4, v), S0.z - 30);
    return { pos: p, tgt: g, fov: f };
  };
  if (t < TL.drop) {
    ({ pos, tgt, fov } = camA(t));
  } else {
    const a = camA(TL.drop);
    const C = new THREE.Vector3(0, 0, 0);
    const th0 = Math.atan2(a.pos.x - C.x, a.pos.z - C.z), r0 = Math.hypot(a.pos.x - C.x, a.pos.z - C.z);
    // C: giro + zoom-out (grúa) que revela el estadio vacío
    const u = easeOut(prog(t, TL.drop, 19.6));
    const th = lerp(th0, THREE.MathUtils.degToRad(38), u);
    const r = lerp(r0, 21.5, u), h = lerp(a.pos.y, 12.5, Math.pow(u, 0.8));
    const pC = cylToVec(C, th, r, h);
    const gC = new THREE.Vector3(lerp(a.tgt.x, -1.5, u), lerp(a.tgt.y, 3.0, u), lerp(a.tgt.z, -6, u));
    const fC = lerp(a.fov, 54, u);
    // D: baja a un plano de seguimiento lateral mientras camina libre
    const w = easeInOut(prog(t, 19.4, 21.4));
    const pD = new THREE.Vector3(hp.x + 0.7, 2.4, hp.z + 7.2);
    const gD = new THREE.Vector3(hp.x + 0.9, 3.2, hp.z - 20);
    pos = pC.lerp(pD, w); tgt = gC.lerp(gD, w); fov = lerp(fC, 44, w);
  }
  // pulso de latido (punch-in) y temblor del paso
  const hpz = heartPulse(t) * (0.25 + 0.75 * clamp(t / 13.5));
  fov -= hpz * 1.4;
  const sh = Math.exp(-Math.max(0, t - TL.step) / 0.12) * (t >= TL.step ? 1 : 0);
  if (sh > 0.01) { pos = pos.clone(); pos.x += Math.sin(t * 90) * 0.02 * sh; pos.y += Math.cos(t * 77) * 0.03 * sh; }
  return { pos, tgt, fov };
}

// ------------------------------------------------------------------ stickman 2D de tinta
const SEG = { torso: 100, uarm: 56, farm: 52, thigh: 64, shin: 64, head: 31, neck: 14 };
const RIG_H = SEG.thigh + SEG.shin + SEG.torso + SEG.neck + SEG.head * 2;
const dv = (a) => { const r = a * Math.PI / 180; return [Math.sin(r), Math.cos(r)]; };
const P = {
  frozen: { lean: 3, head: 24, ua_l: 16, fa_l: 10, ua_r: -14, fa_r: 16, th_l: -2, sh_l: 0, th_r: 3, sh_r: 0 },
  inhale: { lean: -4, head: -6, ua_l: -6, fa_l: 10, ua_r: -12, fa_r: 14, th_l: -3, sh_l: 0, th_r: 4, sh_r: 0 },
  ready: { lean: 7, head: -2, ua_l: 6, fa_l: 14, ua_r: -10, fa_r: 18, th_l: -4, sh_l: -4, th_r: 6, sh_r: -6 },
  stepped: { lean: 4, head: -6, ua_l: 22, fa_l: 22, ua_r: -22, fa_r: 12, th_l: -20, sh_l: -14, th_r: 26, sh_r: -4 },
  sitPhone: { lean: 20, head: 36, ua_l: 36, fa_l: 78, ua_r: 44, fa_r: 72, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
};
const mixP = (a, b, t) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], t); return o; };
function walkP(ph, conf = 1) {
  const s = Math.sin(ph);
  return {
    lean: 4 * conf, head: -6 * conf, ua_l: -26 * s, fa_l: 24, ua_r: 26 * s, fa_r: 24,
    th_l: 25 * s, sh_l: -(8 + 32 * Math.max(0, -s)), th_r: -25 * s, sh_r: -(8 + 32 * Math.max(0, s)),
  };
}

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

// trazo orgánico de tinta: borde irregular, grosor que respira, puntas redondas
function inkStroke(a, b, w, rnd, color) {
  const n = 9, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const L = [], Rt = [];
  const bend = (rnd() - 0.5) * w * 0.35;
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const off = Math.sin(Math.PI * s) * bend + (rnd() - 0.5) * w * 0.08;
    const ww = w * (0.86 + 0.22 * Math.sin(Math.PI * s) + (rnd() - 0.5) * 0.16) / 2;
    const cx = a[0] + dx * s + nx * off, cy = a[1] + dy * s + ny * off;
    L.push([cx + nx * ww, cy + ny * ww]); Rt.push([cx - nx * ww, cy - ny * ww]);
  }
  ctx.beginPath();
  ctx.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i <= n; i++) ctx.lineTo(L[i][0], L[i][1]);
  for (let i = n; i >= 0; i--) ctx.lineTo(Rt[i][0], Rt[i][1]);
  ctx.closePath();
  ctx.fillStyle = color; ctx.fill();
  for (const [p, r] of [[a, w * 0.47], [b, w * 0.43]]) { ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fill(); }
}
function inkHead(c, r, rnd, color) {
  ctx.beginPath();
  const n = 28, ph = rnd() * 6;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + 0.035 * Math.sin(a * 3 + ph) + (rnd() - 0.5) * 0.03);
    const x = c[0] + Math.cos(a) * rr, y = c[1] + Math.sin(a) * rr;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}

// grietas kintsugi (coordenadas del torso: u 0=cuello..1=cadera, v = ancho relativo)
const CRACKS = (() => {
  const r = mulberry32(77), lines = [];
  const walk = (u, v, du, dv0, steps, depth) => {
    const pts = [[u, v]];
    for (let i = 0; i < steps; i++) {
      u += du * (0.7 + r() * 0.6); v += dv0 + (r() - 0.5) * 0.55;
      v = clamp(v, -0.95, 0.95); u = clamp(u, -0.05, 0.92);
      pts.push([u, v]);
      if (depth < 2 && r() < 0.28) walk(u, v, du * (r() < 0.5 ? 1 : -1), -dv0 + (r() - 0.5) * 0.3, 2 + Math.floor(r() * 3), depth + 1);
    }
    lines.push({ pts, depth });
  };
  walk(0.3, 0, -0.07, -0.08, 5, 0);
  walk(0.3, 0.05, 0.07, 0.1, 6, 0);
  walk(0.32, -0.05, 0.06, -0.12, 5, 0);
  walk(0.28, 0.0, -0.05, 0.15, 4, 1);
  return lines;
})();

function crackGlow(t) {
  let g = 0.1 + 0.18 * heartPulse(t) * prog(t, 0, 11);
  g = Math.max(g, lerp(0.1, 1, smooth(prog(t, 11.0, 13.4))) + 0.25 * heartPulse(t) * prog(t, 11, 13.4));
  if (t >= TL.step) g = Math.max(g, 1 + 0.6 * Math.exp(-(t - TL.step) / 0.35));
  if (t >= TL.drop) g = 1 + 0.12 * Math.sin(t * 3.1);
  return g;
}

function drawCracks(J, wT, g, rnd) {
  if (g <= 0.01) return;
  const n = J.neck, h = J.hip, tx = h[0] - n[0], ty = h[1] - n[1], tl = Math.hypot(tx, ty) || 1;
  const px = -ty / tl, py = tx / tl;
  const map = ([u, v]) => [n[0] + tx * u + px * v * wT * 0.5, n[1] + ty * u + py * v * wT * 0.5];
  const gg = clamp(g);
  const dull = [92, 68, 38], gold = [255, 206, 112];
  const c = dull.map((d, i) => Math.round(lerp(d, gold[i], gg)));
  ctx.save();
  // brillo cálido en el pecho
  if (gg > 0.2) {
    const cp = map([0.3, 0]);
    const rg = ctx.createRadialGradient(cp[0], cp[1], 0, cp[0], cp[1], wT * 2.8);
    rg.addColorStop(0, `rgba(255,190,90,${0.35 * gg * Math.min(g, 1.4)})`); rg.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rg; ctx.fillRect(cp[0] - wT * 3, cp[1] - wT * 3, wT * 6, wT * 6);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = `rgba(255,180,80,${0.9 * gg})`; ctx.shadowBlur = wT * 0.6 * gg;
  for (const L of CRACKS) {
    ctx.beginPath();
    L.pts.forEach((p, i) => { const q = map(p); const j = (rnd() - 0.5) * wT * 0.02; i ? ctx.lineTo(q[0] + j, q[1] + j) : ctx.moveTo(q[0], q[1]); });
    ctx.strokeStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.lineWidth = Math.max(1.2, wT * (L.depth ? 0.045 : 0.07));
    ctx.stroke();
    if (gg > 0.55) { ctx.strokeStyle = `rgba(255,246,214,${(gg - 0.55) * 1.6})`; ctx.lineWidth = Math.max(0.8, wT * 0.025); ctx.stroke(); }
  }
  ctx.restore();
}

function drawStick(screenFoot, k, pose, opt) {
  const J0 = joints(pose, k);
  const footY = Math.max(J0.ft_l[1], J0.ft_r[1]);
  const ox = screenFoot[0] - J0.hip[0], oy = opt.anchorHip ? screenFoot[1] : screenFoot[1] - footY;
  const f = opt.facing || 1;
  const J = {};
  for (const key in J0) J[key] = [ox + J0[key][0] * f, oy + J0[key][1]];
  const w = 15 * k * (opt.weight || 1), wT = w * 1.3, hr = SEG.head * k;
  const rnd = mulberry32(opt.seed);
  const ivory = opt.color || '#f3e9d6', ink = 'rgba(22,14,8,0.85)', back = opt.back || '#cbbfa9';
  const bones = (s) => [[J.sh, J['el_' + s]], [J['el_' + s], J['ha_' + s]], [J.hip, J['kn_' + s]], [J['kn_' + s], J['ft_' + s]]];
  const pass = (outline) => {
    const r2 = mulberry32(opt.seed);           // misma irregularidad en contorno y relleno
    const ex = outline ? w * 0.32 : 0;
    for (const [a, b] of bones('l')) inkStroke(a, b, w + ex, r2, outline ? ink : back);
    inkStroke(J.hip, J.neck, wT + ex, r2, outline ? ink : ivory);
    for (const [a, b] of bones('r')) inkStroke(a, b, w + ex, r2, outline ? ink : ivory);
    inkHead(J.head, hr + ex / 2, r2, outline ? ink : ivory);
  };
  ctx.save();
  if (opt.alpha !== undefined) ctx.globalAlpha = opt.alpha;
  pass(true);
  ctx.shadowColor = opt.glow || 'rgba(255,190,110,0.45)'; ctx.shadowBlur = Math.max(6, 22 * k);
  pass(false);
  ctx.shadowBlur = 0;
  if (opt.cracks) drawCracks(J, wT, opt.cracks, rnd);
  ctx.restore();
  J.hr = hr; J.w = w;
  return J;
}

function project(v) {
  const p = v.clone().project(camera);
  return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z];
}
function screenScale(worldFoot, height = 1.8) {
  const a = project(worldFoot), b = project(worldFoot.clone().add(new THREE.Vector3(0, height, 0)));
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(height);
  const c = project(worldFoot.clone().add(right));
  const px = Math.max(Math.abs(a[1] - b[1]), 0.8 * Math.hypot(c[0] - a[0], c[1] - a[1]));
  return { foot: a, k: px / RIG_H };
}

// ------------------------------------------------------------------ pose del héroe (12 fps)
function heroPose(t) {
  const f = Math.floor(t * AFPS);
  const jr = mulberry32(f * 31 + 5);
  const trem = (amp) => (jr() - 0.5) * amp;
  if (t < 11.0) {
    const p = { ...P.frozen };
    const shake = 0.6 + 2.2 * prog(t, 2, 11);           // tiembla más con el tiempo
    p.lean += Math.sin(t * 1.6) * 0.8 + trem(shake * 0.5);
    p.head += trem(shake * 0.6);
    p.ua_l += trem(shake); p.ua_r += trem(shake); p.fa_l += trem(shake); p.fa_r += trem(shake);
    return p;
  }
  if (t < 12.6) return mixP(P.frozen, P.inhale, easeInOut(prog(t, 11.0, 12.3)));
  if (t < 13.0) return mixP(P.inhale, P.ready, easeInOut(prog(t, 12.6, 13.0)));
  if (t < 13.5) return mixP(P.ready, P.stepped, easeInOut(prog(t, 13.0, 13.5)));
  if (t < 14.7) return mixP(P.stepped, { ...P.stepped, lean: 2, head: -8 }, prog(t, 13.5, 14.5));
  // camina: fase continua desde el paso
  const tt = t - 14.7;
  const dist = WALK_V * (tt < 0.6 ? tt * tt / 1.2 : tt - 0.3);
  const ph = Math.PI / 2 + dist / 0.56 * Math.PI;      // 0.56 m por paso
  const p = walkP(ph, 1);
  const blend = smooth(prog(t, 14.7, 15.1));
  return mixP(P.stepped, p, blend);
}

// ------------------------------------------------------------------ texto (zonas seguras de TikTok)
const SAFE = { left: 60, right: 140, top: 210, bottom: 430 };
const TEXT_X = (SAFE.left + (W - SAFE.right)) / 2;
function caption(txt, y, alpha, color = '#f2e4cc', size = 44) {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `800 ${size}px "JetBrains Mono", "DejaVu Sans Mono", monospace`;
  ctx.letterSpacing = '5px';
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 18;
  ctx.fillStyle = color; ctx.fillText(txt, TEXT_X + 2.5, y);
  ctx.shadowColor = 'rgba(255,170,80,0.35)'; ctx.shadowBlur = 14;
  ctx.fillText(txt, TEXT_X + 2.5, y);
  ctx.restore();
}
const fadeWin = (t, a, b, c, d) => Math.min(smooth(prog(t, a, b)), 1 - smooth(prog(t, c, d)));

// ------------------------------------------------------------------ cuadro
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS) / AFPS;                // tiempo "en dos" (12 fps) para la animación 2D
  const L = lightsOn(t);

  // cámara (fluida, 30 fps)
  const cam = cameraAt(t);
  camera.position.copy(cam.pos); camera.fov = cam.fov; camera.lookAt(cam.tgt);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();

  // luz y atmósfera
  scene.fog.color.copy(FOG_DARK).lerp(FOG_LIT, L); scene.background.copy(scene.fog.color);
  scene.fog.density = lerp(0.03, 0.011, L);
  hemi.intensity = lerp(0.025, 1.25, L);
  sunA.intensity = 1.7 * L; sunB.intensity = 1.1 * L;
  backHaze.forEach((s) => { s.material.opacity = lerp(0.2, 0.06, L); });
  const hero = heroPos(tq);
  const beam = (1 - 0.75 * smooth(prog(t, TL.drop, TL.drop + 1.5))) * (1 + 0.08 * heartPulse(t));
  spot.position.set(hero.x + 0.4, 17, hero.z + 0.6); spot.target.position.set(hero.x, STAGE_TOP, hero.z);
  spot.intensity = 16 * beam;
  const bx = t < TL.drop ? S0.x + (t >= 13 ? 0.55 * easeInOut(prog(t, 13, 13.5)) : 0) : S0.x + 0.55;
  cone.position.set(bx, STAGE_TOP + CONE_H / 2, S0.z); coneMat.uniforms.uI.value = beam; coneMat.uniforms.uT.value = t;
  pool.position.set(bx, STAGE_TOP + 0.012, S0.z); poolMat.opacity = 0.3 * beam;
  scene.userData.edgeMat.color.set(L > 0.5 ? '#ffc37a' : '#7a4a1e');
  scene.userData.tierMat.emissive.set('#2a160a').multiplyScalar(1 - L);

  // torres de luz: se encienden en cadena desde el drop
  LAMPS.forEach((lp) => {
    const on = smooth(prog(t, TL.drop + lp.order * 0.06, TL.drop + lp.order * 0.06 + 0.12));
    lp.mat.color.set('#1b120a').lerp(col('#fff1d6'), on);
    lp.glow.material.opacity = 0.85 * on;
  });
  // guirnaldas: barrido circular
  {
    const c = bulbPoints.geometry.attributes.color;
    bulbInfo.forEach((b, i) => {
      const order = ((b.a / (Math.PI * 2)) + b.row * 0.07) % 1;
      const on = smooth(prog(t, TL.drop + 0.1 + order * 1.0, TL.drop + 0.2 + order * 1.0));
      const fl = 0.85 + 0.15 * Math.sin(i * 12.9 + t * 3);
      c.setXYZ(i, 1.0 * on * fl, 0.72 * on * fl, 0.38 * on * fl);
    });
    c.needsUpdate = true;
  }

  // multitud fantasma: se disuelve en cuanto se encienden las luces
  {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3();
    const ec = eyePoints.geometry.attributes.color;
    const er = mulberry32(Math.floor(t * 12) + 3);
    ghosts.forEach((gh, i) => {
      const s = seats[gh.seat];
      const ang = Math.atan2(s.pos.x, s.pos.z);
      const order = ((ang + Math.PI) / (Math.PI * 2) + (gh.seat % 7) * 0.013) % 1;
      const vt = TL.drop + 0.05 + order * 0.9;
      const k = 1 - smooth(prog(t, vt, vt + 0.22));
      const breathe = 1 + 0.015 * Math.sin(t * 1.7 + gh.seat);
      sc.set(k * gh.sz, k * breathe * gh.sz, k * gh.sz);
      q.setFromAxisAngle(up, s.rot);
      m4.compose(s.pos, q, sc);
      ghostMesh.setMatrixAt(i, m4);
      if (gh.eye) {
        const eb = eyeBase[gh.eyeIndex];
        const blink = (Math.sin(t * eb.rate + eb.ph) > -0.85 ? 1 : 0.1);
        const v = k * blink * (0.7 + 0.5 * (0.5 + 0.5 * Math.sin(eb.ph + t * 0.7))) * (0.75 + 0.5 * er());
        ec.setXYZ(gh.eyeIndex * 2, v, v * 0.82, v * 0.6); ec.setXYZ(gh.eyeIndex * 2 + 1, v, v * 0.82, v * 0.6);
      }
    });
    ghostMesh.instanceMatrix.needsUpdate = true; ec.needsUpdate = true;
    // flashes
    flashes.forEach((sp, j) => {
      const slot = Math.floor(t * 2.3 + j * 0.37);
      const fr = mulberry32(slot * 13 + j * 101);
      const gh = ghosts[Math.floor(fr() * ghosts.length)];
      const local = (t * 2.3 + j * 0.37) - slot;
      const s = seats[gh.seat];
      sp.position.set(s.pos.x, s.pos.y + 1.2, s.pos.z);
      const vis = t < TL.drop ? 1 : 0;
      sp.material.opacity = vis * Math.max(0, 1 - local / 0.12) * (fr() < 0.55 ? 1 : 0);
      sp.scale.setScalar(1.6);
    });
  }

  // polvo (posiciones deterministas por tiempo)
  {
    const pa = dustPoints.geometry.attributes.position, ca = dustPoints.geometry.attributes.color;
    dust.forEach((d, i) => {
      let x = d.x + d.vx * t + 0.12 * Math.sin(t * d.w + d.ph), y = d.y + d.vy * t + 0.1 * Math.sin(t * d.w * 0.7 + d.ph * 2), z = d.z + 0.1 * Math.cos(t * d.w + d.ph);
      if (d.beam) { x += bx; z += S0.z; }
      y = 1.25 + ((y - 1.25) % 15 + 15) % 15;
      pa.setXYZ(i, x, y, z);
      let b;
      if (d.beam) { const rr = Math.hypot(x - bx, z - S0.z), rad = 2.3 * (1 - (y - STAGE_TOP) / CONE_H); b = rr < rad ? 1.2 * beam : 0.15; }
      else b = lerp(0.12, 0.5, L);
      b *= d.b;
      ca.setXYZ(i, b, b * 0.72, b * 0.42);
    });
    pa.needsUpdate = true; ca.needsUpdate = true;
  }

  renderer.render(scene, camera);

  // ------- composición 2D
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(glCanvas, 0, 0);

  // personas reales con el celular (solo cuando hay luz)
  if (L > 0.02) {
    PHONE_PEOPLE.forEach((pp, idx) => {
      const s = seats[pp.seat];
      const seatTop = s.pos.clone().add(new THREE.Vector3(0, 0.48, 0));
      const { foot, k } = screenScale(seatTop, 1.8);
      if (foot[2] > 1 || foot[0] < -100 || foot[0] > W + 100) return;
      const toCenter = project(new THREE.Vector3(0, s.pos.y, 0));
      const facing = toCenter[0] >= foot[0] ? 1 : -1;
      const p = { ...P.sitPhone };
      const fr = Math.floor(t * AFPS);
      p.fa_r += Math.sin(fr * 1.7 + idx) * 4;            // dedo haciendo scroll
      const J = drawStick(foot, k, p, { seed: pp.seed * 1000 + fr, anchorHip: true, facing, color: '#e7dcc8', back: '#bdb19c', glow: 'rgba(255,190,110,0.25)', alpha: L });
      // celular: luz fría que ilumina la cara
      const h = J.ha_r;
      const ph = Math.max(2, 9 * k), pw = Math.max(1.5, 6 * k);
      ctx.save(); ctx.globalAlpha = L;
      const rg = ctx.createRadialGradient(h[0], h[1], 0, h[0], h[1], ph * 5);
      rg.addColorStop(0, 'rgba(170,215,255,0.55)'); rg.addColorStop(1, 'rgba(170,215,255,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rg; ctx.fillRect(h[0] - ph * 5, h[1] - ph * 5, ph * 10, ph * 10);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#dff1ff'; ctx.fillRect(h[0] - pw / 2, h[1] - ph / 2 - 2 * k, pw, ph);
      ctx.restore();
    });
  }

  // héroe (posición y pose a 12 fps, cámara a 30 fps)
  {
    const { foot, k } = screenScale(heroPos(tq), 1.8);
    drawStick(foot, k, heroPose(tq), { seed: Math.floor(t * AFPS) * 7 + 1, cracks: crackGlow(tq), weight: 1.05 });
  }

  // viñeta (late con el corazón)
  {
    const v = 0.62 + 0.18 * heartPulse(t) - 0.25 * L;
    const rg = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.28, W / 2, H * 0.5, H * 0.75);
    rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, `rgba(4,2,1,${v})`);
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  }

  // textos
  caption('EVERYONE IS WATCHING.', 330, fadeWin(t, 0.6, 1.4, 10.4, 11.0));
  caption('NOBODY WAS WATCHING.', 330, smooth(prog(t, 20.2, 20.9)));
  caption('YOU WERE THE WHOLE CROWD.', 404, smooth(prog(t, 21.1, 21.8)), '#ffcf73');

  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps;
  showSafe = !!opts.safe;
  await document.fonts.load('800 44px "JetBrains Mono"');
  return { seats: seats.length, ghosts: ghosts.length, gl: renderer.getContext().getParameter(renderer.getContext().VERSION) };
};
window.__ready = true;
