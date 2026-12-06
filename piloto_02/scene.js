// PILOTO 02 (ES) - "NADIE ESTABA MIRANDO"
// Estadio 3D (Three.js, cámara fluida a 30 fps) + personajes 2D de tinta (Canvas 2D, animados a 12 fps).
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
const R = mulberry32(20261207);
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
renderer.toneMappingExposure = 1.05;
const glCanvas = renderer.domElement;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 400);

const FOG_DARK = col('#1a0e07'), FOG_LIT = col('#3a2818');
scene.fog = new THREE.FogExp2(FOG_DARK.clone(), 0.03);
scene.background = FOG_DARK.clone();

function dotTexture(hard = 0.25) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(hard, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ------------------------------------------------------------------ estadio
const NR = 16, R0 = 13.0, DR = 1.25, Y0 = 1.35, DH = 0.95;
const rowR = (i) => R0 + i * DR, rowY = (i) => Y0 + i * DH;
let tierMat;
{
  const pts = [new THREE.Vector2(R0 - 0.02, 0), new THREE.Vector2(R0, Y0)];
  for (let i = 0; i < NR; i++) { pts.push(new THREE.Vector2(rowR(i) + DR, rowY(i))); pts.push(new THREE.Vector2(rowR(i) + DR, rowY(i) + DH)); }
  const top = rowY(NR - 1) + DH;
  pts.push(new THREE.Vector2(rowR(NR) + 1.5, top + 2.6), new THREE.Vector2(rowR(NR) + 3, top + 2.6), new THREE.Vector2(rowR(NR) + 3, 0));
  tierMat = new THREE.MeshLambertMaterial({ color: col('#2e251d'), emissive: col('#3a1d0b') });
  scene.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 160), tierMat));
  const rail = new THREE.Mesh(new THREE.TorusGeometry(R0 - 0.05, 0.035, 6, 200), new THREE.MeshLambertMaterial({ color: col('#5a4632') }));
  rail.rotation.x = Math.PI / 2; rail.position.y = Y0 + 0.9; scene.add(rail);
}
const floor = new THREE.Mesh(new THREE.CircleGeometry(80, 64), new THREE.MeshLambertMaterial({ color: col('#15100c') }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);
const STAGE_TOP = 1.2;
let edgeMat;
{
  const st = new THREE.Mesh(new THREE.BoxGeometry(20, STAGE_TOP, 4.6), new THREE.MeshLambertMaterial({ color: col('#2c231c') }));
  st.position.set(0, STAGE_TOP / 2, 0); scene.add(st);
  edgeMat = new THREE.MeshBasicMaterial({ color: col('#7a4a1e') });
  const edge = new THREE.Mesh(new THREE.BoxGeometry(20, 0.03, 0.03), edgeMat);
  edge.position.set(0, STAGE_TOP + 0.01, 2.31); scene.add(edge);
}

// asientos
const seats = [];
{
  for (let i = 0; i < NR; i++) {
    const r = rowR(i) + 0.5, n = Math.floor((2 * Math.PI * r) / 0.72);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const seg = Math.PI * 2 / 20, m = ((a % seg) + seg) % seg;
      if (m * r < 1.1) continue;
      seats.push({ pos: V3(r * Math.sin(a), rowY(i), r * Math.cos(a)), rot: a + Math.PI, row: i, ang: a, k });
    }
  }
  const seatG = new THREE.BoxGeometry(0.52, 0.1, 0.46); seatG.translate(0, 0.42, 0);
  const backG = new THREE.BoxGeometry(0.52, 0.5, 0.08); backG.translate(0, 0.68, -0.22);
  const legG = new THREE.BoxGeometry(0.08, 0.4, 0.3); legG.translate(0, 0.2, -0.05);
  const mesh = new THREE.InstancedMesh(mergeGeometries([seatG, backG, legG]), new THREE.MeshLambertMaterial({ color: col('#8a5b2e') }), seats.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = V3(1, 1, 1), up = V3(0, 1, 0);
  seats.forEach((s, i) => { q.setFromAxisAngle(up, s.rot); m4.compose(s.pos, q, one); mesh.setMatrixAt(i, m4); });
  scene.add(mesh);
}
function seatNear(deg, row) {
  const a = THREE.MathUtils.degToRad(deg);
  let best = null, bd = 1e9;
  seats.forEach((s, i) => { if (s.row !== row) return; const d = Math.abs(Math.atan2(Math.sin(s.ang - a), Math.cos(s.ang - a))); if (d < bd) { bd = d; best = i; } });
  return best;
}
const toCenter = (s) => V3(-Math.sin(s.ang), 0, -Math.cos(s.ang));
const sideOf = (s) => V3(Math.cos(s.ang), 0, -Math.sin(s.ang));

// personajes del público (2D)
const PH_A = seatNear(146, 2);
let PH_B = seats.findIndex((s) => s.row === 2 && s.k === seats[PH_A].k + 1);
if (PH_B < 0) PH_B = seats.findIndex((s) => s.row === 2 && s.k === seats[PH_A].k - 1);
const SUP = seatNear(205, 3);
const reserved = new Set([PH_A, PH_B, SUP]);

// ------------------------------------------------------------------ multitud fantasma (solo en la oscuridad)
const GS = 1.3;     // siluetas más grandes que una persona
const ghosts = [];
let ghostMesh, armMesh, eyePoints, dustGold;
const S0 = V3(-1.2, STAGE_TOP, 0.8);                       // héroe
const HERO_HEAD = S0.clone().add(V3(0.2, 1.6, 0));
{
  const head = new THREE.SphereGeometry(0.16, 12, 9); head.translate(0, 1.2, 0);
  const torso = new THREE.CapsuleGeometry(0.21, 0.36, 4, 8); torso.scale(1.45, 1, 0.75); torso.translate(0, 0.72, 0);
  const g = mergeGeometries([head.toNonIndexed(), torso.toNonIndexed()]);
  const pos = g.attributes.position, colors = new Float32Array(pos.count * 3);
  const dark = col('#020101'), rim = col('#b0642a'), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const k = smooth((y - 1.28) / 0.07) * 0.8 + smooth((y - 0.95) / 0.06) * (1 - smooth((y - 1.02) / 0.05)) * 0.25;
    c.copy(dark).lerp(rim, clamp(k)); colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  seats.forEach((s, i) => {
    if (reserved.has(i) || R() > 0.9) return;
    const gh = { seat: i, sz: (0.92 + R() * 0.2) * GS, eye: R() < 0.7, point: R() < 0.5, ph: R() * 6.28 };
    // dirección del brazo: hacia el héroe, comprimida en profundidad para que se lea en pantalla
    const sh = s.pos.clone().add(V3(0, 1.0 * gh.sz, 0));
    const d0 = HERO_HEAD.clone().sub(sh);
    const sx = Math.abs(d0.x) < 1.5 ? (R() < 0.5 ? -1 : 1) : Math.sign(d0.x);
    const d = V3(sx * 0.8 + d0.x * 0.04, 0.38 + R() * 0.25, Math.sign(d0.z) * 0.35).normalize();
    gh.armDir = d;
    gh.armSide = -(Math.sign(sideOf(s).dot(V3(sx, 0, 0))) || 1);
    ghosts.push(gh);
  });
  ghostMesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true }), ghosts.length);
  ghostMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(ghostMesh);
  const armG = new THREE.CylinderGeometry(0.055, 0.07, 1, 6); armG.translate(0, 0.5, 0);
  const fing = new THREE.SphereGeometry(0.07, 6, 5); fing.translate(0, 1.0, 0);
  armMesh = new THREE.InstancedMesh(mergeGeometries([armG.toNonIndexed(), fing.toNonIndexed()]), new THREE.MeshBasicMaterial({ color: col('#070504') }), ghosts.filter((g) => g.point).length);
  armMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(armMesh);
  const ne = ghosts.filter((g) => g.eye).length;
  const eg = new THREE.BufferGeometry();
  eg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ne * 6), 3));
  eg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ne * 6), 3));
  eyePoints = new THREE.Points(eg, new THREE.PointsMaterial({ size: 0.26, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: dotTexture(0.35), fog: false }));
  scene.add(eyePoints);
  // polvo dorado de la disolución: 3 partículas por silueta
  const nd = ghosts.length * 3;
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nd * 3), 3));
  dg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nd * 3), 3));
  dustGold = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.34, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: dotTexture(0.2), fog: false }));
  scene.add(dustGold);
  for (const o of [ghostMesh, armMesh, eyePoints, dustGold]) o.frustumCulled = false;
  ghosts.forEach((gh) => { gh.p = [0, 1, 2].map(() => ({ y: 0.3 + R() * 1.0, ox: (R() - 0.5) * 0.5, oz: (R() - 0.5) * 0.5, vy: 0.5 + R() * 1.1, vx: (R() - 0.5) * 0.7, vz: (R() - 0.5) * 0.7 })); });
}

// luces del estadio
const LAMPS = [];
{
  const tex = dotTexture(0.05);
  const n = 12, r = rowR(NR) + 2.2, h = rowY(NR - 1) + 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.26;
    const p = V3(r * Math.sin(a), h, r * Math.cos(a));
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
let bulbPoints; const bulbInfo = [];
{
  const ps = [];
  for (const row of [0, 4, 8, 12]) {
    const r = rowR(row) + 0.05, n = Math.floor((2 * Math.PI * r) / 0.9);
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; ps.push(r * Math.sin(a), rowY(row) - 0.08, r * Math.cos(a)); bulbInfo.push({ a, row }); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ps), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ps.length), 3));
  bulbPoints = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.34, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: dotTexture(0.12), fog: false }));
  scene.add(bulbPoints);
}
const hemi = new THREE.HemisphereLight(col('#ffb766'), col('#1c130c'), 0.03); scene.add(hemi);
const sunA = new THREE.DirectionalLight(col('#ffbe73'), 0); sunA.position.set(-20, 30, 15); scene.add(sunA);
const sunB = new THREE.DirectionalLight(col('#ff9a4a'), 0); sunB.position.set(25, 22, -18); scene.add(sunB);
const spot = new THREE.SpotLight(col('#ffb04d'), 16, 0, 0.26, 0.55, 0); scene.add(spot); scene.add(spot.target);
const supLight = new THREE.PointLight(col('#ffb45c'), 0, 7, 1.2); scene.add(supLight);
const backHaze = [];
{
  const tex = dotTexture(0.0);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i - 3) * 0.34, r = rowR(NR) + 6;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: col('#b8662a'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    sp.position.set(r * Math.sin(a), rowY(NR - 1) + 4 + (i % 2) * 3, r * Math.cos(a)); sp.scale.set(30, 16, 1); scene.add(sp); backHaze.push(sp);
  }
}
const CONE_H = 15.5;
const coneMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uColor: { value: col('#ffad4f') }, uI: { value: 1 }, uT: { value: 0 } },
  vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV; varying vec2 vXZ;
    void main(){ vY = position.y / ${CONE_H.toFixed(1)} + 0.5; vXZ = position.xz;
      vec4 mv = modelViewMatrix * vec4(position,1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 uColor; uniform float uI; uniform float uT; varying float vY; varying vec3 vN; varying vec3 vV; varying vec2 vXZ;
    void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float a = atan(vXZ.y, vXZ.x);
      float streak = 0.82 + 0.18 * sin(a * 9.0 + uT * 0.4) * sin(a * 23.0 - uT * 0.2);
      float fall = smoothstep(0.0, 0.12, vY) * (0.35 + 0.65 * pow(vY, 0.7));
      gl_FragColor = vec4(uColor * edge * fall * streak * uI * 0.2, 1.0); }`,
});
const cone = new THREE.Mesh(new THREE.ConeGeometry(2.3, CONE_H, 64, 1, true), coneMat); scene.add(cone);
const poolMat = new THREE.MeshBasicMaterial({ map: dotTexture(0.15), color: col('#ff9c3d'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.3 });
const pool = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), poolMat); pool.rotation.x = -Math.PI / 2; scene.add(pool);

const DUST_N = 2200, dust = [];
let dustPoints;
{
  for (let i = 0; i < DUST_N; i++) {
    const inBeam = i < 800;
    dust.push({ x: inBeam ? (R() - 0.5) * 4.4 : (R() - 0.5) * 40, y: inBeam ? 1.3 + R() * 13 : 1 + R() * 16, z: inBeam ? (R() - 0.5) * 4.4 : (R() - 0.5) * 40,
      vx: (R() - 0.5) * 0.06, vy: (R() - 0.3) * 0.05, ph: R() * 6.28, w: 0.2 + R() * 0.6, b: 0.4 + R() * 0.6, beam: inBeam });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST_N * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(DUST_N * 3), 3));
  dustPoints = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.035, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: dotTexture(0.2), fog: true }));
  scene.add(dustPoints);
}

// ------------------------------------------------------------------ guion
// cortes (se ajustan a bombos reales en setup)
const SH = { B: 6.0, HIT: 7.968, D: 11.5, E: 14.0, F: 18.0, TXT1: 18.4, TXT2: 20.0 };
const STEP_DX = 0.4;
const X1 = S0.x + STEP_DX;          // donde queda tras el paso
const MIC = V3(X1 + 0.5, STAGE_TOP, S0.z);
const MIC_H = 1.42;                  // altura de la cápsula sobre el escenario
const micHead = () => MIC.clone().add(V3(-0.07, MIC_H, 0));

function heroX(t) {
  if (t < 6.45) return S0.x;
  if (t < SH.F) return lerp(S0.x, X1, easeInOut(prog(t, 6.45, 6.65)));
  // plano final: un poco atrás del micro, luego avanza decidido
  return lerp(X1 - 0.38, X1, easeInOut(prog(t, 20.55, 21.05)));
}
const heroPos = (t) => V3(heroX(t), STAGE_TOP, S0.z);
const lightsOn = (t) => smooth(prog(t, SH.HIT, SH.HIT + 0.55));
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b.t; if (d >= 0 && d < 0.6) p = Math.max(p, (b.s ?? 1) * Math.exp(-d / tau)); } return p; }
const heartPulse = (t) => (t < 6 ? pulseFrom(TL.heartbeats.map((x) => ({ t: x, s: 1 })), t, 0.09) : 0);
const kickPulse = (t) => (t >= SH.HIT ? pulseFrom(TL.mainKicks, t, 0.085) : 0);

// ------------------------------------------------------------------ cámaras
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;   // cámara en mano suave
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
function shotA(t) {
  const u = easeInOut(prog(t, 0, 6));
  return { pos: V3(S0.x + 0.95 + n1(t), 2.15 + n2(t), S0.z + lerp(8.6, 7.4, u)), tgt: V3(S0.x + 0.95, 3.75, S0.z - 30), fov: 32 };
}
function shotB(t) {
  const u = easeInOut(prog(t, SH.B, SH.HIT));
  return { pos: V3(S0.x + 0.65 + n1(t) * 0.6, 1.95 + n2(t) * 0.5, S0.z + lerp(5.7, 5.0, u)), tgt: V3(S0.x + 0.65, 3.0, S0.z - 30), fov: 33 };
}
function shotC(t) {
  const b = shotB(SH.HIT);
  const u = easeOut(prog(t, SH.HIT, SH.HIT + 2.7));
  const pos = b.pos.clone().lerp(V3(X1 + 3.6, 6.8, S0.z + 14.5), u);
  pos.x += n1(t) * 0.5;
  const tgt = b.tgt.clone().lerp(V3(X1 - 0.6, 3.2, -14), u);
  return { pos, tgt, fov: lerp(33, 46, u) };
}
function seatFrame(si, dist, yaw, hgt, look) {
  const s = seats[si];
  const tc = toCenter(s).applyAxisAngle(V3(0, 1, 0), THREE.MathUtils.degToRad(yaw));
  return { pos: s.pos.clone().addScaledVector(tc, dist).add(V3(0, hgt, 0)), tgt: s.pos.clone().add(V3(0, look, 0)) };
}
function shotD(t) {
  const a = seats[PH_A], b = seats[PH_B];
  const u = easeOut(prog(t, SH.D, SH.E));
  const mid = a.pos.clone().lerp(b.pos, 0.5);
  const tc = toCenter(a).applyAxisAngle(V3(0, 1, 0), THREE.MathUtils.degToRad(32));
  const pos = mid.clone().addScaledVector(tc, lerp(5.6, 5.0, u)).add(V3(n1(t) * 0.2, 1.05 + n2(t) * 0.15, 0));
  const tgt = mid.clone().add(V3(0, 0.62, 0));
  const right = tgt.clone().sub(pos).cross(V3(0, 1, 0)).normalize().multiplyScalar(-0.25);   // travelling lateral: los dos quedan centrados
  return { pos: pos.add(right), tgt: tgt.add(right), fov: 36 };
}
function shotE(t) {
  const f = seatFrame(SUP, lerp(5.6, 5.0, easeInOut(prog(t, SH.E + 0.6, SH.F))), 34, 0.55, 1.35);
  f.pos.x += n1(t) * 0.3; f.pos.y += n2(t) * 0.2;
  return { ...f, fov: 38 };
}
function shotF(t) {
  const hp = heroPos(t);
  const u = easeInOut(prog(t, SH.F, 22));
  return { pos: V3(X1 + 0.35 + n1(t) * 0.4, 2.0 + n2(t) * 0.3, S0.z + lerp(6.4, 6.0, u)), tgt: V3(X1 - 1.9, 3.0, S0.z - 12), fov: 40, hp };
}
function blendShot(a, b, w) { return { pos: a.pos.clone().lerp(b.pos, w), tgt: a.tgt.clone().lerp(b.tgt, w), fov: lerp(a.fov, b.fov, w) }; }
function cameraAt(t) {
  let c;
  if (t < SH.B) c = shotA(t);
  else if (t < SH.HIT) c = shotB(t);
  else if (t < SH.D) c = shotC(t);
  else if (t < SH.E) c = shotD(t);
  else if (t < SH.F) {                              // la cámara se desplaza por la grada hasta el que cree
    const w = easeInOut(prog(t, SH.E, SH.E + 0.75));
    c = w < 1 ? blendShot(shotD(SH.E), shotE(t), w) : shotE(t);
  } else c = shotF(t);
  // golpe del drop: micro-shake
  const sh = t >= SH.HIT ? Math.exp(-(t - SH.HIT) / 0.12) : 0;
  if (sh > 0.01) { c.pos = c.pos.clone(); c.pos.x += Math.sin(t * 97) * 0.05 * sh; c.pos.y += Math.cos(t * 83) * 0.06 * sh; }
  // zoom punch en latidos (intro) y bombos (drop): 1.5-2 %
  const punch = 0.018 * kickPulse(t) + 0.008 * heartPulse(t);
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}

// ------------------------------------------------------------------ personajes 2D de tinta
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

// ---- primer plano: siluetas enormes que lo señalan (0 s -> golpe), se deshacen en polvo dorado
const FORE = [
  { x: -20, y: 1400, r: 92, side: 1, d: 0.0 },
  { x: 190, y: 1740, r: 108, side: 1, d: 0.5 },
  { x: 500, y: 1820, r: 116, side: -1, d: 1.1 },
  { x: 800, y: 1720, r: 104, side: -1, d: 0.3 },
  { x: 1100, y: 1420, r: 96, side: -1, d: 0.8 },
];
const FORE_DUST = FORE.map((f, i) => { const r = mulberry32(900 + i); return Array.from({ length: 70 }, () => ({ a: r() * Math.PI * 2, rr: Math.sqrt(r()), vy: 90 + r() * 260, vx: (r() - 0.5) * 120, sz: 2 + r() * 5, ph: r() * 6 })); });
function foreBody(f, ox, oy, s, target, point) {
  const r = f.r * s, cx = f.x + ox, cy = f.y + oy;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.moveTo(cx - r * 2.2, cy + r * 4); ctx.quadraticCurveTo(cx - r * 2.0, cy + r * 1.05, cx - r * 0.55, cy + r * 0.8);
  ctx.lineTo(cx + r * 0.55, cy + r * 0.8); ctx.quadraticCurveTo(cx + r * 2.0, cy + r * 1.05, cx + r * 2.2, cy + r * 4); ctx.closePath();
  ctx.fill();
  if (point > 0.01) {        // brazo señalando: hombro -> mano -> dedo índice
    const sh = [cx + f.side * r * 1.25, cy + r * 1.35];
    let dx = target[0] - sh[0], dy = target[1] - sh[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const rest = [f.side * 0.2, 1];                            // brazo caído (antes de señalar)
    const ux = lerp(rest[0], dx, point), uy = lerp(rest[1], dy, point), ul = Math.hypot(ux, uy); const vx = ux / ul, vy = uy / ul;
    const L1 = r * 2.4, hand = [sh[0] + vx * L1, sh[1] + vy * L1], tip = [hand[0] + vx * r * 0.75, hand[1] + vy * r * 0.75];
    const nx = -vy, ny = vx, w0 = r * 0.34, w1 = r * 0.2, w2 = r * 0.075;
    ctx.beginPath();
    ctx.moveTo(sh[0] + nx * w0, sh[1] + ny * w0); ctx.lineTo(hand[0] + nx * w1, hand[1] + ny * w1);
    ctx.lineTo(hand[0] + nx * w2, hand[1] + ny * w2); ctx.lineTo(tip[0] + nx * w2 * 0.6, tip[1] + ny * w2 * 0.6);
    ctx.arc(tip[0], tip[1], w2 * 0.8, Math.atan2(ny, nx), Math.atan2(-ny, -nx));
    ctx.lineTo(hand[0] - nx * w2, hand[1] - ny * w2); ctx.lineTo(hand[0] - nx * w1 * 1.3, hand[1] - ny * w1 * 1.3);
    ctx.lineTo(sh[0] - nx * w0, sh[1] - ny * w0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(hand[0], hand[1], w1 * 1.25, 0, Math.PI * 2); ctx.fill();
  }
}
function drawForeCrowd(t, tq, target) {
  if (t >= SH.HIT + 2.2) return;
  const gone = smooth(prog(t, SH.HIT, SH.HIT + 0.3));
  const near = t >= SH.B ? 1.08 : 1;
  const lean = 40 * prog(t, 0, 6) + 22 * (smooth(prog(t, 2.6, 3.0)) * (1 - smooth(prog(t, 3.6, 4.2))) + smooth(prog(t, 4.6, 4.9)));
  FORE.forEach((f, i) => {
    const sw = Math.sin(tq * 1.7 + i * 2.1) * 6;
    const ox = sw + (target[0] - f.x) * 0.05 * lean / 40, oy = -lean * (f.y > 1500 ? 1 : 0.5);
    const point = smooth(prog(tq, 0.5 + f.d, 1.3 + f.d));
    if (gone < 1) {
      ctx.save(); ctx.globalAlpha = 1 - gone;
      ctx.fillStyle = 'rgba(214,120,48,0.85)'; foreBody(f, ox, oy - 5, near, target, point);    // luz de contorno
      ctx.fillStyle = '#060302'; foreBody(f, ox, oy, near, target, point);
      // ojos: miran al héroe, parpadean
      const r = f.r * near, cx = f.x + ox, cy = f.y + oy;
      const lx = clamp((target[0] - cx) / 600, -1, 1) * r * 0.12, ly = -r * 0.1;
      const blink = Math.sin(tq * 0.9 + i * 4) > -0.95 ? 1 : 0.15;
      ctx.shadowColor = 'rgba(255,160,50,1)'; ctx.shadowBlur = r * 0.45; ctx.fillStyle = '#ffe6a8';
      for (const e of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + e * r * 0.34 + lx, cy + ly, r * 0.15, r * 0.085 * blink, e * -0.22, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    // polvo dorado
    const dt = t - SH.HIT - i * 0.04;
    if (dt > 0 && dt < 2.0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const r = f.r * near;
      FORE_DUST[i].forEach((d) => {
        const x = f.x + ox + Math.cos(d.a) * d.rr * r * 1.6 + d.vx * dt + Math.sin(dt * 3 + d.ph) * 10;
        const y = f.y + oy + Math.sin(d.a) * d.rr * r * 1.2 + r * 0.5 - d.vy * dt;
        const b = smooth(dt / 0.1) * (1 - smooth((dt - 0.4) / 1.6));
        ctx.fillStyle = `rgba(255,${Math.round(170 + 60 * d.rr)},90,${0.9 * b})`;
        ctx.beginPath(); ctx.arc(x, y, d.sz * (1 - 0.4 * dt / 2), 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
    }
  });
}

function project(v) { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; }
function scaleAt(world, height = 1.8) {
  const a = project(world), b = project(world.clone().add(V3(0, height, 0)));
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(height);
  const c = project(world.clone().add(right));
  return { p: a, k: Math.max(Math.abs(a[1] - b[1]), 0.8 * Math.hypot(c[0] - a[0], c[1] - a[1])) / RIG_H };
}

// micrófono de pie (tinta, gris metal para que se distinga del personaje)
function drawMic(t) {
  const base = project(MIC), top = project(MIC.clone().add(V3(0, MIC_H - 0.1, 0))), head = project(micHead());
  const k = scaleAt(MIC).k;
  const w = Math.max(3, 7 * k);
  ctx.save(); ctx.lineCap = 'round';
  const line = (a, b, ww, c) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = c; ctx.lineWidth = ww; ctx.stroke(); };
  for (const dx of [-1, 0, 1]) line(base, [base[0] + dx * 34 * k, base[1] + 4 * k], w * 1.6, '#120904');
  for (const dx of [-1, 0, 1]) line(base, [base[0] + dx * 34 * k, base[1] + 4 * k], w * 0.8, '#8d877c');
  line(base, top, w * 1.9, '#120904'); line(base, top, w, '#a9a397');
  line(top, head, w * 1.7, '#120904'); line(top, head, w * 0.9, '#a9a397');
  // cápsula
  const r = 15 * k;
  ctx.shadowColor = 'rgba(255,190,110,0.35)'; ctx.shadowBlur = 8 * k;
  ctx.beginPath(); ctx.ellipse(head[0], head[1] - r * 0.4, r * 0.95, r * 1.25, -0.35, 0, Math.PI * 2);
  ctx.fillStyle = '#120904'; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath(); ctx.ellipse(head[0], head[1] - r * 0.4, r * 0.75, r * 1.05, -0.35, 0, Math.PI * 2);
  ctx.fillStyle = '#d9d3c7'; ctx.fill();
  ctx.strokeStyle = 'rgba(40,30,20,0.55)'; ctx.lineWidth = Math.max(1, 1.6 * k);
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(head[0] - r * 0.6, head[1] - r * 0.4 + i * r * 0.32); ctx.lineTo(head[0] + r * 0.6, head[1] - r * 0.4 + i * r * 0.32 - r * 0.2); ctx.stroke(); }
  ctx.restore();
  return { head: [head[0], head[1] - r * 0.1], k };
}

// ------------------------------------------------------------------ actuación del héroe (12 fps)
function crackGlow(t) {
  let g = 0.06 + 0.1 * heartPulse(t);
  if (t >= 6.05) g = lerp(0.06, 1.0, smooth(prog(t, 6.05, 6.7)));
  if (t >= SH.HIT) g = 1.0 + 0.9 * Math.exp(-(t - SH.HIT) / 0.25) + 0.55 * kickPulse(t);
  return g;
}
function heroAct(t, mic, supDir = -1) {
  const f = Math.floor(t * AFPS), jr = mulberry32(f * 31 + 5), trem = (a) => (jr() - 0.5) * a;
  const micTarget = mic.head;
  const res = { pose: null, ik: [], facing: 1 };
  if (t < SH.B) {
    const p = { ...P.frozen };
    const sh = 1.6 + 2.2 * prog(t, 0, 6);
    p.lean += trem(sh * 0.5); p.head += trem(sh * 0.6); p.ua_l += trem(sh); p.fa_l += trem(sh);
    // intento 1 y 2 de alcanzar el micrófono, y los retira temblando
    const r1 = smooth(prog(t, 1.2, 2.2)) * (1 - smooth(prog(t, 2.75, 3.25)));
    const r2 = smooth(prog(t, 3.9, 4.6)) * (1 - smooth(prog(t, 4.75, 5.15)));
    const amt = 0.92 * r1 + 0.7 * r2;
    p.head -= 14 * (r1 + r2 * 0.7);
    const tgt = [micTarget[0] + trem(10 * mic.k), micTarget[1] + trem(10 * mic.k)];
    res.ik.push({ side: 'r', target: tgt, amt });
    res.pose = p;
    return res;
  }
  if (t < SH.HIT + 0.01) {
    let p = mixP(P.frozen, P.lift, easeInOut(prog(t, 6.0, 6.35)));
    if (t >= 6.4) p = mixP(p, P.stepped, easeInOut(prog(t, 6.4, 6.65)));
    res.pose = p;
    res.ik.push({ side: 'r', target: micTarget, amt: easeInOut(prog(t, 6.75, 7.3)) });
    return res;
  }
  if (t < SH.F) {
    const p = mixP(P.stepped, P.open, smooth(prog(t, SH.HIT, SH.HIT + 0.5)));
    res.pose = p; res.ik.push({ side: 'r', target: micTarget, amt: 1 });
    return res;
  }
  // final: mira al que creyó, mano al pecho, reverencia, vuelve al micro
  const toSup = supDir;
  if (t < 20.45) {
    res.facing = toSup;
    let p = mixP(P.stand, P.lookUp, smooth(prog(t, SH.F, SH.F + 0.4)));
    p = mixP(p, P.bow, easeInOut(prog(t, 19.0, 19.6)) * (1 - easeInOut(prog(t, 19.95, 20.35))));
    res.pose = p;
    const chest = (J) => [lerp(J.neck[0], J.hip[0], 0.28) + toSup * 16 * J.k0, lerp(J.neck[1], J.hip[1], 0.28)];
    res.ik.push({ side: 'r', target: chest, amt: easeInOut(prog(t, 18.45, 18.9)) * (1 - easeInOut(prog(t, 20.1, 20.4))), bend: -toSup });
    res.facing = toSup;
    return res;
  }
  let p = mixP(P.stand, { ...P.stepped, head: -10 }, easeInOut(prog(t, 20.55, 21.05)));
  p = mixP(p, { ...P.open, head: -12 }, smooth(prog(t, 21.1, 21.5)));
  res.pose = p;
  res.ik.push({ side: 'r', target: micTarget, amt: easeInOut(prog(t, 21.0, 21.45)) });
  return res;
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

// ------------------------------------------------------------------ cuadro
let showSafe = false;
const m4 = new THREE.Matrix4(), qY = new THREE.Quaternion(), qX = new THREE.Quaternion(), qq = new THREE.Quaternion(), sc = new THREE.Vector3(), UP = V3(0, 1, 0), XA = V3(1, 0, 0);
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS) / AFPS;
  const L = lightsOn(t);
  const cam = cameraAt(t);
  camera.position.copy(cam.pos); camera.fov = cam.fov; camera.lookAt(cam.tgt);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();

  // atmósfera
  scene.fog.color.copy(FOG_DARK).lerp(FOG_LIT, L); scene.background.copy(scene.fog.color);
  scene.fog.density = lerp(0.022, 0.011, L);
  hemi.intensity = lerp(0.03, 1.25, L) * (1 + 0.08 * kickPulse(t));
  sunA.intensity = 1.7 * L; sunB.intensity = 1.1 * L;
  tierMat.emissive.set('#6a3412').multiplyScalar(1 - L);
  backHaze.forEach((s) => { s.material.opacity = lerp(0.26, 0.05, L); });
  edgeMat.color.set(L > 0.5 ? '#ffc37a' : '#7a4a1e');
  const hx = heroX(tq);
  const beam = (1 - 0.7 * smooth(prog(t, SH.HIT, SH.HIT + 1.2))) * (1 + 0.08 * heartPulse(t));
  spot.position.set(hx + 0.4, 17, S0.z + 0.6); spot.target.position.set(hx, STAGE_TOP, S0.z); spot.intensity = 16 * beam;
  cone.position.set(hx, STAGE_TOP + CONE_H / 2, S0.z); coneMat.uniforms.uI.value = beam; coneMat.uniforms.uT.value = t;
  pool.position.set(hx, STAGE_TOP + 0.012, S0.z); poolMat.opacity = 0.3 * beam;
  const sp = seats[SUP].pos;
  supLight.position.set(sp.x, sp.y + 2.2, sp.z).addScaledVector(toCenter(seats[SUP]), 0.8);
  supLight.intensity = 6 * smooth(prog(t, SH.E, SH.E + 1.2));
  LAMPS.forEach((lp) => {
    const on = smooth(prog(t, SH.HIT + lp.order * 0.035, SH.HIT + lp.order * 0.035 + 0.1));
    lp.mat.color.set('#1b120a').lerp(col('#fff1d6'), on); lp.glow.material.opacity = 0.85 * on;
  });
  {
    const c = bulbPoints.geometry.attributes.color;
    bulbInfo.forEach((b, i) => {
      const order = ((b.a / (Math.PI * 2)) + b.row * 0.07) % 1;
      const on = smooth(prog(t, SH.HIT + 0.05 + order * 0.6, SH.HIT + 0.12 + order * 0.6)) * (1 + 0.25 * kickPulse(t));
      const fl = 0.85 + 0.15 * Math.sin(i * 12.9 + t * 3);
      c.setXYZ(i, on * fl, 0.72 * on * fl, 0.38 * on * fl);
    });
    c.needsUpdate = true;
  }

  // siluetas: se inclinan hacia él (más cuando intenta alcanzar el micro) y se disuelven en polvo dorado en el golpe
  {
    const lean0 = 0.1 + 0.16 * prog(t, 0, 6) + 0.16 * (smooth(prog(t, 2.6, 3.0)) * (1 - smooth(prog(t, 3.6, 4.2))) + smooth(prog(t, 4.6, 4.9)));
    const ec = eyePoints.geometry.attributes.color, ep = eyePoints.geometry.attributes.position;
    const dp = dustGold.geometry.attributes.position, dc = dustGold.geometry.attributes.color;
    let ai = 0, ei = 0;
    ghosts.forEach((gh, i) => {
      const s = seats[gh.seat];
      const order = ((s.ang / (Math.PI * 2)) + 0.5 + (gh.seat % 9) * 0.011) % 1;
      const vt = SH.HIT + 0.02 + order * 1.1;
      const k = 1 - smooth(prog(t, vt, vt + 0.3));
      const lean = (lean0 + 0.05 * Math.sin(t * 2 + gh.ph)) * k;
      qY.setFromAxisAngle(UP, s.rot); qX.setFromAxisAngle(XA, lean); qq.copy(qY).multiply(qX);
      sc.set(gh.sz * k, gh.sz * k, gh.sz * k);
      m4.compose(s.pos, qq, sc); ghostMesh.setMatrixAt(i, m4);
      if (gh.point) {
        const shoulder = V3(0.3 * gh.armSide, 1.0, 0).applyQuaternion(qq).multiplyScalar(gh.sz).add(s.pos);
        const wob = 0.06 * Math.sin(t * 3 + gh.ph);
        const dir = gh.armDir.clone(); dir.x += wob; dir.normalize();
        qq.setFromUnitVectors(UP, dir);
        sc.set(k, 0.95 * gh.sz * k, k);
        m4.compose(shoulder, qq, sc); armMesh.setMatrixAt(ai++, m4);
      }
      if (gh.eye) {
        const fwd = V3(0, 0, 1).applyQuaternion(qY.clone().multiply(qX));
        const side = V3(1, 0, 0).applyQuaternion(qY);
        const hd = V3(0, 1.21, 0).applyQuaternion(qY.clone().multiply(qX)).multiplyScalar(gh.sz).add(s.pos).addScaledVector(fwd, 0.17 * gh.sz);
        const blink = Math.sin(t * 0.8 + gh.ph * 3) > -0.92 ? 1 : 0.05;
        const v = k * blink * (0.9 + 0.3 * Math.sin(gh.ph + t * 1.3));
        for (let e = 0; e < 2; e++) {
          const p = hd.clone().addScaledVector(side, (e ? 0.06 : -0.06) * gh.sz);
          ep.setXYZ(ei * 2 + e, p.x, p.y, p.z); ec.setXYZ(ei * 2 + e, v, v * 0.86, v * 0.62);
        }
        ei++;
      }
      // polvo dorado
      gh.p.forEach((pp, j) => {
        const dt = t - vt;
        const idx = i * 3 + j;
        if (dt < 0 || dt > 2.6) { dp.setXYZ(idx, 0, -50, 0); dc.setXYZ(idx, 0, 0, 0); return; }
        const sw = Math.sin(dt * 2 + gh.ph + j) * 0.25;
        dp.setXYZ(idx, s.pos.x + pp.ox + (pp.vx + sw) * dt, s.pos.y + pp.y * gh.sz + pp.vy * dt + 0.15 * dt * dt, s.pos.z + pp.oz + pp.vz * dt);
        const b = smooth(dt / 0.15) * (1 - smooth((dt - 0.6) / 2.0)) * 1.1;
        dc.setXYZ(idx, b, b * 0.72, b * 0.3);
      });
    });
    ghostMesh.instanceMatrix.needsUpdate = true; armMesh.instanceMatrix.needsUpdate = true;
    ec.needsUpdate = true; ep.needsUpdate = true; dp.needsUpdate = true; dc.needsUpdate = true;
  }
  // polvo ambiente
  {
    const pa = dustPoints.geometry.attributes.position, ca = dustPoints.geometry.attributes.color;
    dust.forEach((d, i) => {
      let x = d.x + d.vx * t + 0.12 * Math.sin(t * d.w + d.ph), y = d.y + d.vy * t + 0.1 * Math.sin(t * d.w * 0.7 + d.ph * 2), z = d.z + 0.1 * Math.cos(t * d.w + d.ph);
      if (d.beam) { x += hx; z += S0.z; }
      y = 1.25 + ((y - 1.25) % 15 + 15) % 15;
      pa.setXYZ(i, x, y, z);
      let b;
      if (d.beam) { const rr = Math.hypot(x - hx, z - S0.z), rad = 2.3 * (1 - (y - STAGE_TOP) / CONE_H); b = rr < rad ? 1.2 * beam : 0.15; }
      else b = lerp(0.12, 0.5, L);
      b *= d.b; ca.setXYZ(i, b, b * 0.72, b * 0.42);
    });
    pa.needsUpdate = true; ca.needsUpdate = true;
  }

  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(glCanvas, 0, 0);
  const fr = Math.floor(t * AFPS);

  // ---- público real (2D, solo con luz)
  if (L > 0.02) {
    // 2 personas con el celular
    [[PH_A, 11], [PH_B, 23]].forEach(([si, seed], idx) => {
      const s = seats[si];
      const hip = s.pos.clone().add(V3(0, 0.5, 0));
      const { p, k } = scaleAt(hip);
      if (p[2] > 1 || p[0] < -200 || p[0] > W + 200) return;
      const ahead = project(hip.clone().addScaledVector(toCenter(s), 1));
      const facing = ahead[0] >= p[0] ? 1 : -1;
      const pose = { ...P.sitPhone, head: 30, lean: 14 };
      const scroll = Math.sin(fr * 1.3 + idx * 2) * 3;           // pulgar deslizando
      const phPt = (J) => [J.neck[0] + facing * 50 * J.k0, J.neck[1] + (26 + scroll) * J.k0];
      const J = drawStick(p, k, pose, {
        seed: seed * 1000 + fr, anchorHip: true, facing, color: '#e6dac5', back: '#b9ad97', alpha: L, glow: 'rgba(0,0,0,0)',
        ik: [
          { side: 'r', target: (J) => { const q = phPt(J); return [q[0] + facing * 4 * J.k0, q[1] + 12 * J.k0]; }, amt: 1 },
          { side: 'l', target: (J) => { const q = phPt(J); return [q[0] - facing * 6 * J.k0, q[1] + 14 * J.k0]; }, amt: 1 },
        ],
      });
      const h = phPt(J), pw = Math.max(4, 19 * k), ph = Math.max(7, 32 * k);
      ctx.save(); ctx.globalAlpha = L;
      // luz fría del celular: cono hacia la cara + cara teñida de azul
      ctx.globalCompositeOperation = 'screen';
      const lg = ctx.createLinearGradient(h[0], h[1], J.head[0], J.head[1]);
      lg.addColorStop(0, 'rgba(90,160,255,0.42)'); lg.addColorStop(1, 'rgba(90,160,255,0.05)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(h[0] - pw * 0.6, h[1]); ctx.lineTo(h[0] + pw * 0.6, h[1]);
      ctx.lineTo(J.head[0] + J.hr * 1.1, J.head[1]); ctx.lineTo(J.head[0] - J.hr * 1.1, J.head[1]); ctx.closePath(); ctx.fill();
      const rg = ctx.createRadialGradient(h[0], h[1], 0, h[0], h[1], ph * 2.2);
      rg.addColorStop(0, 'rgba(80,150,255,0.45)'); rg.addColorStop(1, 'rgba(80,150,255,0)');
      ctx.fillStyle = rg; ctx.fillRect(h[0] - ph * 2.5, h[1] - ph * 2.5, ph * 5, ph * 5);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(95,150,235,0.38)'; ctx.beginPath(); ctx.arc(J.head[0], J.head[1], J.hr * 0.92, 0, Math.PI * 2); ctx.fill();
      // el celular
      ctx.translate(h[0], h[1]); ctx.rotate(facing * -0.95);
      const rr = (x, y, w2, h2, r) => { ctx.beginPath(); ctx.roundRect(x, y, w2, h2, r); ctx.fill(); };
      ctx.fillStyle = '#0d0703'; rr(-pw / 2 - 3, -ph / 2 - 3, pw + 6, ph + 6, 5 * k);
      ctx.shadowColor = 'rgba(120,190,255,0.9)'; ctx.shadowBlur = 14 * k;
      ctx.fillStyle = '#bfe0ff'; rr(-pw / 2, -ph / 2, pw, ph, 3 * k);
      ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(40,100,190,0.85)';
      for (let i = 0; i < 4; i++) ctx.fillRect(-pw * 0.36, -ph * 0.38 + ((i * ph * 0.22 + scroll * 6 * k) % (ph * 0.8) + ph * 0.8) % (ph * 0.8), pw * 0.72, ph * 0.09);
      ctx.restore();
    });
    // el único que creyó: se levanta, aplaude, asiente
    {
      const s = seats[SUP];
      const up = easeInOut(prog(tq, SH.E + 0.55, SH.E + 1.25));
      const front = s.pos.clone().addScaledVector(toCenter(s), 0.32 * up);
      const hipW = front.clone().add(V3(0, lerp(0.5, 0.78, up), 0));
      const { p, k } = scaleAt(hipW);
      if (p[2] < 1 && p[0] > -200 && p[0] < W + 200) {
        const ahead = project(hipW.clone().addScaledVector(toCenter(s), 1));
        const facing = ahead[0] >= p[0] ? 1 : -1;
        const glowA = smooth(prog(t, SH.E, SH.E + 1.0));
        // halo ámbar cálido detrás
        const hr = Math.max(SEG.head * k, 11);
        const hc = [p[0], p[1] - (SEG.torso + 50) * k];
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const rg = ctx.createRadialGradient(hc[0], hc[1], 0, hc[0], hc[1], hr * 9);
        rg.addColorStop(0, `rgba(255,190,100,${0.55 * glowA})`); rg.addColorStop(0.4, `rgba(255,150,60,${0.22 * glowA})`); rg.addColorStop(1, 'rgba(255,140,50,0)');
        ctx.fillStyle = rg; ctx.fillRect(hc[0] - hr * 9, hc[1] - hr * 9, hr * 18, hr * 18);
        ctx.restore();
        // aplauso en los bombos
        let clap = 0;
        if (tq > SH.E + 1.35) for (const b of TL.kicks) { const d = tq - b.t; if (d >= -0.05 && d < 0.3) clap = Math.max(clap, 1 - Math.abs(d - 0.02) / 0.25); }
        const nod = tq > SH.E + 1.35 ? 10 * Math.max(0, Math.sin((tq - SH.E) * Math.PI * 1.9)) : 0;
        const pose = mixP(P.sit, { ...P.standTall, head: -6 + nod }, up);
        const front2 = (J) => [J.sh[0] + facing * 62 * J.k0, J.sh[1] + 8 * J.k0];
        const sep = (1 - clap) * 26;
        const J = drawStick(p, k, pose, {
          seed: 500 + fr * 3, anchorHip: true, facing, color: '#f7ead3', glow: `rgba(255,190,100,${0.5 * glowA})`,
          ik: up > 0.6 ? [
            { side: 'r', target: (J) => { const f = front2(J); return [f[0] + facing * sep * 0.4 * J.k0, f[1] - sep * J.k0]; }, amt: 1, bend: facing },
            { side: 'l', target: (J) => { const f = front2(J); return [f[0] - facing * sep * 0.4 * J.k0, f[1] + sep * J.k0]; }, amt: 1, bend: facing },
          ] : null,
          kk: k,
        });
        if (clap > 0.85) {      // chispa del aplauso
          const hcl = J.ha_r;
          ctx.save(); ctx.strokeStyle = '#ffe0a0'; ctx.lineWidth = Math.max(2, 3 * k); ctx.lineCap = 'round';
          for (let i = 0; i < 3; i++) { const a = -0.9 + i * 0.9; ctx.beginPath(); ctx.moveTo(hcl[0] + Math.cos(a) * 12 * k * facing, hcl[1] - Math.sin(a) * 12 * k - 10 * k); ctx.lineTo(hcl[0] + Math.cos(a) * 26 * k * facing, hcl[1] - Math.sin(a) * 26 * k - 14 * k); ctx.stroke(); }
          ctx.restore();
        }
        if (t >= SH.E && t < SH.F) {
          const ly = Math.max(SAFE.top + 60, J.head[1] - J.hr - 70);
          const a = smooth(prog(t, SH.E + 1.2, SH.E + 1.6));
          const lx = label('EL ÚNICO QUE CREYÓ.', p[0], ly, a);
          if (a > 0.01) { ctx.save(); ctx.globalAlpha = a * 0.8; ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(lx, ly + 14); ctx.lineTo(J.head[0], J.head[1] - J.hr - 12); ctx.stroke(); ctx.restore(); }
        }
        window.__supScreen = p;
      }
    }
  }

  // ---- héroe + micrófono (pose 12 fps, cámara 30 fps)
  const micInView = t < SH.D || t >= SH.F;
  if (micInView) {
    const mic = drawMic(t);
    const hp = heroPos(tq);
    const { p, k } = scaleAt(hp);
    const sp2 = project(seats[SUP].pos.clone().add(V3(0, 1.4, 0)));
    const supDir = sp2[0] < p[0] ? -1 : 1;
    const act = heroAct(tq, mic, supDir);
    drawStick(p, k, act.pose, { seed: fr * 7 + 1, cracks: crackGlow(tq), facing: act.facing, ik: act.ik, weight: 1.05 });
  }
  if (t < SH.HIT + 2.2) {
    const hp = heroPos(tq), { p, k } = scaleAt(hp);
    drawForeCrowd(t, tq, [p[0], p[1] - (SEG.thigh + SEG.shin + SEG.torso * 0.75) * k]);
  }

  // destello dorado en el golpe
  if (t >= SH.HIT && t < SH.HIT + 0.5) {
    const a = 0.42 * Math.exp(-(t - SH.HIT) / 0.1);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,190,90,${a})`; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  // viñeta
  {
    const v = 0.6 + 0.2 * heartPulse(t) - 0.22 * L;
    const rg = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.28, W / 2, H * 0.5, H * 0.75);
    rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, `rgba(4,2,1,${v})`);
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  }
  // textos
  caption('TODOS TE ESTÁN MIRANDO.', 330, Math.min(smooth(prog(t, 0.35, 0.9)), 1 - smooth(prog(t, 5.6, 5.95))));
  const pop = (t0) => Math.exp(-Math.max(0, t - t0) / 0.12) * (t >= t0 ? 1 : 0);
  caption('NADIE ESTABA MIRANDO.', 330, smooth(prog(t, SH.TXT1, SH.TXT1 + 0.12)), '#f4e7cf', 52, pop(SH.TXT1));
  caption('EXCEPTO QUIEN SÍ IMPORTABA.', 408, smooth(prog(t, SH.TXT2, SH.TXT2 + 0.12)), '#ffcf73', 52, pop(SH.TXT2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  // bombos principales (los más fuertes) para punch de cámara y destellos
  TL.mainKicks = TL.kicks.filter((k) => k.s >= 0.6);
  const snap = (x, win = 0.3) => { let best = x, bd = win; for (const k of TL.kicks) { const d = Math.abs(k.t - x); if (d < bd) { bd = d; best = k.t; } } return best; };
  SH.HIT = TL.hit;
  SH.D = snap(11.5); SH.E = snap(14.0); SH.F = snap(18.0); SH.TXT1 = snap(18.4); SH.TXT2 = snap(20.0);
  await document.fonts.load(`800 50px ${FONT}`);
  return { seats: seats.length, ghosts: ghosts.length, cuts: SH, mainKicks: TL.mainKicks.length };
};
window.__ready = true;
