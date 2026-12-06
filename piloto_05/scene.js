// PILOTO 05 (ES) - "LO QUE COSTÓ"
// Presente (puerta) -> flashback azul frío (roca, ladera, pozo) -> DROP ámbar (reconstrucción kintsugi) -> misma puerta con luz nueva.
// Three.js (cámara a 30 fps) + stickmen 2D de tinta (Canvas 2D, animados a 12 fps).
// render.cjs llama window.setup(timeline) y luego window.renderFrame(i) por cada cuadro.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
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
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.localClippingEnabled = true;
const glCanvas = renderer.domElement;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 400);
const BG = col('#040405');
scene.background = BG;
scene.fog = new THREE.FogExp2(col('#050506'), 0.022);
const FRONT = 1;                                   // capa que se pinta DESPUÉS del personaje 2D (roca encima, chispas)
camera.layers.enable(0);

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

// ------------------------------------------------------------------ cielo (domo): azul frío <-> amanecer ámbar con sol gigante
const SUN_DIR = V3(0.62, 0.1, -1).normalize();
const skyMat = new THREE.ShaderMaterial({
  uniforms: { uWarm: { value: 0 }, uSun: { value: SUN_DIR }, uBright: { value: 1 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform float uWarm; uniform vec3 uSun; uniform float uBright; varying vec3 vD;
    void main(){
      vec3 d = normalize(vD); float h = d.y;
      float hz = pow(1.0 - clamp(h, 0.0, 1.0), 5.0);
      vec3 cold = mix(vec3(0.010, 0.016, 0.028), vec3(0.045, 0.065, 0.095), hz);
      vec3 warm = mix(vec3(0.09, 0.045, 0.035), vec3(1.25, 0.56, 0.2), hz);
      vec3 c = mix(cold, warm, uWarm);
      float s = max(dot(d, uSun), 0.0);
      float disc = smoothstep(0.99560, 0.99640, s);
      c += uWarm * (vec3(1.0, 0.46, 0.1) * disc * 1.5 + vec3(1.0, 0.42, 0.1) * pow(s, 40.0) * 1.1 + vec3(1.0, 0.4, 0.12) * pow(s, 5.0) * 0.4);
      if (h < 0.0) c *= mix(0.35, 0.6, uWarm);
      gl_FragColor = vec4(c * uBright, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 64, 32), skyMat);
sky.renderOrder = -10; scene.add(sky);

// ------------------------------------------------------------------ PRESENTE: la puerta (umbral) en un escenario espejado
const gP = new THREE.Group(); scene.add(gP);
const DX = 0.45, DZ = -1.2, DOOR_W = 1.4, DOOR_H = 3.4;
const doorFill = new THREE.MeshBasicMaterial({ color: col('#dfe6ee'), toneMapped: false });
const doorGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: col('#dfe6ee'), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
const spillMat = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const gx = g.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.25, 'rgba(0,0,0,0)'); gx.addColorStop(0.75, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c);
  return new THREE.MeshBasicMaterial({ map: t, color: col('#dfe6ee'), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
})();
const doorLight = new THREE.PointLight(col('#dfe6ee'), 6, 14, 1.2);
const keyP = new THREE.SpotLight(col('#c9d2dc'), 40, 0, 0.5, 0.7, 0);
const hemiP = new THREE.HemisphereLight(col('#8a93a3'), col('#060606'), 0.3);
const wallBeams = [];
let clockHands;
{
  const mirror = new Reflector(new THREE.PlaneGeometry(40, 40), { color: 0x6a6a6a, textureWidth: 540, textureHeight: 960, clipBias: 0.003 });
  mirror.rotation.x = -Math.PI / 2; gP.add(mirror);
  const dim = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: col('#020203'), transparent: true, opacity: 0.5, depthWrite: false }));
  dim.rotation.x = -Math.PI / 2; dim.position.y = 0.003; gP.add(dim);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshStandardMaterial({ color: col('#0c0c0e'), roughness: 0.95 }));
  wall.position.set(0, 20, -6); gP.add(wall);
  // columnas de luz tenue en el fondo (profundidad)
  const bc = document.createElement('canvas'); bc.width = 32; bc.height = 256;
  const bg = bc.getContext('2d'); const gr = bg.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  bg.fillStyle = gr; bg.fillRect(0, 0, 32, 256);
  const gx = bg.createLinearGradient(0, 0, 32, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)');
  bg.globalCompositeOperation = 'destination-out'; bg.fillStyle = gx; bg.fillRect(0, 0, 32, 256);
  const bt = new THREE.CanvasTexture(bc);
  for (const [x, w] of [[-3.6, 1.4], [-1.6, 1.0], [2.9, 1.2], [4.8, 1.6]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 14), new THREE.MeshBasicMaterial({ map: bt, color: col('#8f9bab'), transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.set(x, 7, -5.9); gP.add(m); wallBeams.push(m);
  }
  // marco de piedra oscura
  const stoneM = new THREE.MeshStandardMaterial({ color: col('#1b1b20'), map: rockCanvas(3, [40, 40, 46]), roughness: 0.55, metalness: 0.25 });
  const pw = 0.38, pd = 0.6;
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(pw, DOOR_H + 0.4, pd), stoneM); p.position.set(DX + s * (DOOR_W / 2 + pw / 2), (DOOR_H + 0.4) / 2, DZ); gP.add(p); }
  const lin = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W + pw * 2 + 0.3, 0.42, pd + 0.1), stoneM); lin.position.set(DX, DOOR_H + 0.4 + 0.21, DZ); gP.add(lin);
  const step = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W + pw * 2 + 0.4, 0.08, pd + 0.5), stoneM); step.position.set(DX, 0.04, DZ + 0.1); gP.add(step);
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W, DOOR_H + 0.4), doorFill); fill.position.set(DX, (DOOR_H + 0.4) / 2, DZ - 0.05); gP.add(fill);
  doorGlow.position.set(DX, 1.9, DZ + 0.2); doorGlow.scale.set(5.5, 7.5, 1); gP.add(doorGlow);
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 6), spillMat); spill.rotation.x = -Math.PI / 2; spill.position.set(DX, 0.012, DZ + 3.2); gP.add(spill);
  doorLight.position.set(DX, 1.8, DZ + 0.7); gP.add(doorLight);
  keyP.position.set(-2.5, 7, 6); keyP.target.position.set(0.2, 0.8, 0); gP.add(keyP); gP.add(keyP.target);
  gP.add(hemiP);
  // reloj de estación en el pilar derecho
  const cc = document.createElement('canvas'); cc.width = cc.height = 256;
  const g = cc.getContext('2d');
  g.fillStyle = '#e9e6df'; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#16130f';
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, L = i % 5 ? 10 : 26, w = i % 5 ? 3 : 8; g.save(); g.translate(128, 128); g.rotate(a); g.fillRect(-w / 2, -118, w, L); g.restore(); }
  const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace;
  const clock = new THREE.Group(); clock.position.set(DX + DOOR_W / 2 + pw / 2, 2.95, DZ + pd / 2 + 0.06); gP.add(clock);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.1, 48), new THREE.MeshStandardMaterial({ color: col('#121214'), metalness: 0.6, roughness: 0.4 }));
  rim.rotation.x = Math.PI / 2; clock.add(rim);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), new THREE.MeshBasicMaterial({ map: ct, color: col('#b9bcc0') }));
  face.position.z = 0.052; clock.add(face);
  const handM = new THREE.MeshBasicMaterial({ color: col('#0e0b08') });
  const mk = (len, w) => { const g0 = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.01), handM); m.position.y = len / 2 - 0.04; g0.add(m); g0.position.z = 0.06; clock.add(g0); return g0; };
  clockHands = { h: mk(0.24, 0.045), m: mk(0.36, 0.03), face };
  const red = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), new THREE.MeshBasicMaterial({ color: col('#0e0b08') })); red.position.z = 0.072; clock.add(red);
}
const CLOCK = V3(DX + DOOR_W / 2 + 0.19, 2.95, DZ + 0.36);

// ------------------------------------------------------------------ FLASHBACK: ladera, camino limpio, pozo
const gF = new THREE.Group(); scene.add(gF);
const FX = 60, ANG = 0.3, TANA = Math.tan(ANG);
const XB = FX + 1.6, ZB = 0.3, PR = 2.0, YB = -9;          // pozo
const ys = (x) => (x - FX) * TANA;                            // altura de la ladera
const slopeFrame = new THREE.Group(); slopeFrame.position.set(FX, 0, 0); slopeFrame.rotation.z = ANG; gF.add(slopeFrame);
const uB = (XB - FX) / Math.cos(ANG), RU = PR / Math.cos(ANG);
const slopeMat = new THREE.MeshStandardMaterial({ map: rockCanvas(8, [86, 90, 98]), roughness: 0.95, side: THREE.DoubleSide });
slopeMat.map.repeat.set(0.22, 0.22);
{
  const sh = new THREE.Shape(); sh.moveTo(-40, -8); sh.lineTo(40, -8); sh.lineTo(40, 70); sh.lineTo(-40, 70); sh.lineTo(-40, -8);
  const hole = new THREE.Path(); hole.absellipse(uB, -ZB, RU, PR, 0, Math.PI * 2, false, 0); sh.holes.push(hole);
  const geo = new THREE.ShapeGeometry(sh, 64); geo.rotateX(-Math.PI / 2);
  slopeFrame.add(new THREE.Mesh(geo, slopeMat));
}
// tapa del pozo: 7 trozos que se rompen bajo el peso
const coverMat = new THREE.MeshStandardMaterial({ map: slopeMat.map, roughness: 0.95, side: THREE.DoubleSide });
const chunks = [];
{
  const r = mulberry32(41), N = 7;
  const angs = []; for (let i = 0; i < N; i++) angs.push((i + (r() - 0.5) * 0.5) / N * Math.PI * 2);
  for (let i = 0; i < N; i++) {
    const a0 = angs[i], a1 = i + 1 < N ? angs[i + 1] : angs[0] + Math.PI * 2;
    const pts = [[0, 0]]; for (let k = 0; k <= 6; k++) { const a = lerp(a0, a1, k / 6); pts.push([Math.cos(a) * RU * 1.02, Math.sin(a) * PR * 1.02]); }
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const s = new THREE.Shape(); pts.forEach(([x, y], k) => (k ? s.lineTo(x - cx, y - cy) : s.moveTo(x - cx, y - cy)));
    const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, coverMat); slopeFrame.add(m);
    chunks.push({ m, base: V3(uB + cx, 0.005, ZB + cy), delay: r() * 0.12, rx: (r() - 0.5) * 6, rz: (r() - 0.5) * 6, vx: (r() - 0.5) * 1.2 });
  }
}
// piedras sueltas en la ladera
{
  const r = mulberry32(9), N = 90;
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: col('#5d626b'), roughness: 1, flatShading: true }), N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) {
    let x, z; do { x = FX - 14 + r() * 28; z = -10 + r() * 12; } while (Math.hypot(x - XB, z - ZB) < PR + 0.6 || (Math.abs(z - ZB) < 0.9 && x < XB + 4));
    const s = 0.06 + r() ** 3 * 0.5;
    e.set(r() * 3, r() * 3, r() * 3); q.setFromEuler(e);
    m.compose(V3(x, ys(x) + s * 0.3, z), q, V3(s, s * 0.6, s)); im.setMatrixAt(i, m);
  }
  gF.add(im);
}
// camino de arriba: plano, liso y limpio (por donde pasa el "intacto")
const WALK_Y = 5.4, WALK_Z = -7.5;
const walkway = new THREE.Group(); gF.add(walkway);
{
  const slab = new THREE.Mesh(new THREE.BoxGeometry(60, 0.18, 1.4), new THREE.MeshStandardMaterial({ color: col('#9aa6b4'), roughness: 0.25, metalness: 0.2 }));
  slab.position.set(FX + 2, WALK_Y - 0.09, WALK_Z); walkway.add(slab);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(60, 0.025, 0.025), new THREE.MeshBasicMaterial({ color: col('#cfe3ff'), toneMapped: false }));
  edge.position.set(FX + 2, WALK_Y + 0.005, WALK_Z + 0.71); walkway.add(edge);
}
// pozo: paredes (cortadas por la ladera) y fondo
const slopeClip = new THREE.Plane().setFromNormalAndCoplanarPoint(V3(Math.sin(ANG), -Math.cos(ANG), 0), V3(FX, -0.02, 0));
const pitTex = rockCanvas(17, [70, 72, 78], true); pitTex.repeat.set(5, 3);
const pitMat = new THREE.MeshStandardMaterial({ map: pitTex, roughness: 1, side: THREE.BackSide, clippingPlanes: [slopeClip] });
{
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, 1.6 - YB, 64, 12, true), pitMat);
  // pared irregular
  const pa = wall.geometry.attributes.position, r = mulberry32(5);
  for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), y = pa.getY(i); const n = 1 + 0.06 * Math.sin(y * 3.1 + Math.atan2(z, x) * 5) + 0.04 * Math.sin(y * 7 + Math.atan2(z, x) * 11); pa.setXYZ(i, x * n, y, z * n); }
  wall.geometry.computeVertexNormals();
  wall.position.set(XB, (1.6 + YB) / 2, ZB); gF.add(wall);
  const bt = rockCanvas(23, [64, 64, 70]); bt.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.MeshStandardMaterial({ map: bt, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(XB, YB, ZB); gF.add(floor);
  const N = 40, geo = new THREE.IcosahedronGeometry(1, 0);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: col('#4c4f56'), roughness: 1, flatShading: true }), N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) {
    const a = r() * Math.PI * 2, d = 0.9 + r() * 1.0, s = 0.06 + r() ** 2 * 0.3;
    const x = XB + Math.cos(a) * d, z = ZB + Math.sin(a) * d * 0.8;
    if (Math.abs(z - ZB) < 0.5 && Math.abs(x - XB) < 1.2) continue;
    e.set(r() * 3, r() * 3, r() * 3); q.setFromEuler(e); m.compose(V3(x, YB + s * 0.3, z), q, V3(s, s * 0.7, s)); im.setMatrixAt(i, m);
  }
  gF.add(im);
}
// luz del pozo: foco desde la boca + cono volumétrico (frío -> ámbar)
const shaftSpot = new THREE.SpotLight(col('#7f9cc8'), 30, 0, 0.42, 0.8, 0);
shaftSpot.position.set(XB, 2.5, ZB); shaftSpot.target.position.set(XB, YB, ZB); gF.add(shaftSpot); gF.add(shaftSpot.target);
const shaftCone = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.6 - YB, 48, 1, true), new THREE.ShaderMaterial({
  uniforms: { uCol: { value: col('#7f9cc8') }, uOp: { value: 0.12 }, uH: { value: 1.6 - YB } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uCol; uniform float uOp; uniform float uH; varying vec3 vP;
    void main(){ float y = clamp(vP.y / uH + 0.5, 0.0, 1.0); float a = uOp * (0.25 + 0.75 * y);
      gl_FragColor = vec4(uCol * a, a); }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
}));
shaftCone.position.set(XB, (1.6 + YB) / 2, ZB); gF.add(shaftCone);
const moon = new THREE.DirectionalLight(col('#90a8cc'), 1.1); moon.position.set(FX - 8, 14, 10); moon.target.position.set(FX, 0, 0); gF.add(moon); gF.add(moon.target);
const sunL = new THREE.DirectionalLight(col('#ffb060'), 0); sunL.position.copy(SUN_DIR).multiplyScalar(40).add(V3(XB, 0, 0)); sunL.target.position.set(XB + 2, 0, 0); gF.add(sunL); gF.add(sunL.target);
const rimL = new THREE.PointLight(col('#ffb060'), 0, 14, 1.2); gF.add(rimL);
// relleno suave que acompaña a la cámara (sin él las caras sin luz cenital quedan negras)
const fillL = new THREE.PointLight(col('#8fa6c8'), 0, 14, 1.4); scene.add(fillL);
const hemiF = new THREE.HemisphereLight(col('#6d7f99'), col('#07080a'), 0.35); gF.add(hemiF);

// la roca enorme (con vetas que se encienden en oro antes de estallar)
const ROCK_R = 0.78;
const rockMat = (() => {
  const map = rockCanvas(31, [96, 94, 92]);
  const e = document.createElement('canvas'); e.width = e.height = 512;
  const g = e.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
  const r = mulberry32(12); g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.lineCap = 'round';
  for (let k = 0; k < 9; k++) {
    let x = r() * 512, y = r() * 512; g.lineWidth = 3 + r() * 5; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 8; s++) { x += (r() - 0.5) * 120; y += (r() - 0.5) * 120; g.lineTo(x, y); }
    g.stroke();
  }
  const em = new THREE.CanvasTexture(e);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.95, emissive: col('#ffa040'), emissiveMap: em, emissiveIntensity: 0 });
})();
const rock = new THREE.Mesh((() => {
  let g = new THREE.IcosahedronGeometry(ROCK_R, 5);
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g);
  const pa = g.attributes.position, uv = new Float32Array(pa.count * 2);
  for (let i = 0; i < pa.count; i++) {
    const d = V3(pa.getX(i), pa.getY(i), pa.getZ(i)).normalize();
    const n = 1 + 0.12 * Math.sin(d.x * 5 + d.y * 3) + 0.08 * Math.sin(d.z * 7 - d.x * 4) + 0.05 * Math.sin(d.y * 11 + d.z * 6) + 0.02 * Math.sin(d.x * 23 + d.z * 19);
    const v = d.clone().multiplyScalar(ROCK_R * n); v.y *= 0.85; pa.setXYZ(i, v.x, v.y, v.z);
    uv[i * 2] = 0.5 + Math.atan2(d.z, d.x) / (2 * Math.PI) * 2; uv[i * 2 + 1] = 0.5 + Math.asin(clamp(d.y, -1, 1)) / Math.PI * 2;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
})(), rockMat);
gF.add(rock);
// fragmentos (mitad detrás, mitad delante del personaje)
const FRAG_N = 26;
const fragGeo = new THREE.IcosahedronGeometry(0.2, 0);
const fragMat = new THREE.MeshStandardMaterial({ map: rockMat.map, roughness: 0.95, emissive: col('#ffa040'), emissiveIntensity: 0.0, flatShading: true });
const fragsBack = new THREE.InstancedMesh(fragGeo, fragMat, FRAG_N), fragsFront = new THREE.InstancedMesh(fragGeo, fragMat, FRAG_N);
fragsFront.layers.set(FRONT);
[fragsBack, fragsFront].forEach((m) => { m.frustumCulled = false; m.count = 0; gF.add(m); });
const FRAGS = [];
{
  const r = mulberry32(64);
  for (let i = 0; i < FRAG_N * 2; i++) {
    const d = V3(r() - 0.5, r() - 0.3, r() - 0.5).normalize();
    FRAGS.push({ d, sp: 2.2 + r() * 3.4, up: 2 + r() * 3.5, s: 0.5 + r() * 1.2, rx: (r() - 0.5) * 14, ry: (r() - 0.5) * 14, front: i >= FRAG_N });
  }
}

// ------------------------------------------------------------------ partículas: chispas (ráfagas), polvo, motas flotantes
const SPARK_N = 2600, sparkP = [];
let sparkPts;
{
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARK_N * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SPARK_N * 3), 3));
  sparkPts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.06, map: DOT, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  sparkPts.frustumCulled = false; sparkPts.layers.set(FRONT); scene.add(sparkPts);
}
const DUST_N = 1000;
let dustPts;
{
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST_N * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(DUST_N * 3), 3));
  dustPts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.22, map: SOFT, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  dustPts.frustumCulled = false; scene.add(dustPts);
}
const MOTE_N = 650, motes = [];
let motePts;
{
  const r = mulberry32(99);
  for (let i = 0; i < MOTE_N; i++) motes.push({ x: r(), y: r(), z: r(), ph: r() * 6.28, sp: 0.3 + r(), sz: r() });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTE_N * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MOTE_N * 3), 3));
  motePts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.035, map: DOT, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  motePts.frustumCulled = false; motePts.layers.set(FRONT); scene.add(motePts);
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

// ------------------------------------------------------------------ guion
// P0 presente (puerta) | F1 roca a cuestas | F2 la ladera se quiebra y cae al pozo | F3 fondo del pozo (silencio)
// D1 DROP: rompe la roca | D2 escala con el oro llenando las heridas | D3 amanecer ámbar | R misma puerta, luz nueva
const T = { F1: 4.0, F2: 6.0, F3: 8.0, DROP: 10.0, D2: 12.45, D3: 14.795, R: 17.0, END: 23.9 };
let EV = null, SH = null, BEATS = [], GRIPS = [], RSTEPS = [], SPB = [], DUSTB = [];
const shot = (t) => (t < T.F1 ? 'P0' : t < T.F2 ? 'F1' : t < T.F3 ? 'F2' : t < T.DROP ? 'F3' : t < T.D2 ? 'D1' : t < T.D3 ? 'D2' : t < T.R ? 'D3' : 'R');
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b.t; if (d >= 0 && d < 0.6) p = Math.max(p, (b.s ?? 1) * Math.exp(-d / tau)); } return p; }
const kickPulse = (t) => (t >= T.DROP ? pulseFrom(BEATS, t, 0.09) : 0);
const MPU = 1.8 / RIG_H;                                    // metros por unidad del rig

function stepIdx(t, steps) {
  const d0 = steps.length > 1 ? steps[1] - steps[0] : 0.5;
  const s = [steps[0] - d0, ...steps];
  if (t <= s[0]) return 0;
  for (let i = 0; i < s.length - 1; i++) if (t < s[i + 1]) return i + (t - s[i]) / (s[i + 1] - s[i]);
  return s.length - 1;
}
function walk(base, ph, amp) {
  const p = { ...base }, s = Math.sin(ph), c = Math.cos(ph);
  p.th_l = base.th_l + amp * s; p.th_r = base.th_r - amp * s;
  p.sh_l = base.sh_l - amp * 1.3 * Math.max(0, c); p.sh_r = base.sh_r - amp * 1.3 * Math.max(0, -c);
  p.ua_l = base.ua_l - amp * 0.7 * s; p.ua_r = base.ua_r + amp * 0.7 * s;
  return p;
}
const P5 = {
  stand: { lean: 1, head: -4, ua_l: 8, fa_l: 10, ua_r: -6, fa_r: 12, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  tired: { lean: 24, head: 32, ua_l: 4, fa_l: 6, ua_r: -2, fa_r: 8, th_l: -2, sh_l: 0, th_r: 2, sh_r: 0 },
  chinUp: { lean: 14, head: -14, ua_l: 4, fa_l: 6, ua_r: -2, fa_r: 8, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  tall: { lean: -2, head: -8, ua_l: 14, fa_l: 8, ua_r: -12, fa_r: 8, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  easy: { lean: -1, head: -8, ua_l: 6, fa_l: 14, ua_r: -6, fa_r: 14, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  carry: { lean: 34, head: 6, ua_l: 160, fa_l: 20, ua_r: 160, fa_r: 20, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  fall: { lean: -30, head: -25, ua_l: -150, fa_l: -30, ua_r: 165, fa_r: 25, th_l: 55, sh_l: -75, th_r: -15, sh_r: -55 },
  lie: { lean: -86, head: -4, ua_l: 95, fa_l: 0, ua_r: 80, fa_r: 5, th_l: 88, sh_l: 0, th_r: 84, sh_r: 4 },
  propped: { lean: -58, head: 34, ua_l: 40, fa_l: 40, ua_r: 60, fa_r: 40, th_l: 88, sh_l: 0, th_r: 84, sh_r: 4 },
  rise: { lean: -36, head: -26, ua_l: 40, fa_l: 20, ua_r: 60, fa_r: 40, th_l: 88, sh_l: 0, th_r: 84, sh_r: 4 },
  sitPush: { lean: 18, head: -10, ua_l: 100, fa_l: -10, ua_r: 110, fa_r: -10, th_l: 88, sh_l: 0, th_r: 84, sh_r: 4 },
  kneelPush: { lean: 8, head: -24, ua_l: 160, fa_l: 0, ua_r: 165, fa_r: 0, th_l: 75, sh_l: -115, th_r: 12, sh_r: -10 },
  standPush: { lean: 2, head: -30, ua_l: 172, fa_l: 0, ua_r: 176, fa_r: 0, th_l: -8, sh_l: 0, th_r: 10, sh_r: 0 },
  power: { lean: -4, head: -14, ua_l: -42, fa_l: -12, ua_r: 44, fa_r: 12, th_l: -13, sh_l: 0, th_r: 13, sh_r: 0 },
  lookUp: { lean: -6, head: -38, ua_l: -16, fa_l: 8, ua_r: 18, fa_r: 8, th_l: -8, sh_l: 0, th_r: 8, sh_r: 0 },
  climbA: { lean: 6, head: -26, ua_l: 160, fa_l: 10, ua_r: 120, fa_r: 40, th_l: 12, sh_l: -18, th_r: 62, sh_r: -105 },
  climbB: { lean: 6, head: -26, ua_l: 120, fa_l: 40, ua_r: 160, fa_r: 10, th_l: 62, sh_l: -105, th_r: 12, sh_r: -18 },
  emerge: { lean: 36, head: -16, ua_l: 80, fa_l: 30, ua_r: 90, fa_r: 20, th_l: 0, sh_l: -10, th_r: 10, sh_r: -20 },
  kneel: { lean: 16, head: -14, ua_l: 30, fa_l: 40, ua_r: 50, fa_r: 30, th_l: 78, sh_l: -112, th_r: 6, sh_r: -6 },
  cross: { lean: -2, head: -2, ua_l: 40, fa_l: 100, ua_r: 34, fa_r: 106, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  judge: { lean: -5, head: -14, ua_l: 40, fa_l: 100, ua_r: 34, fa_r: 106, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  watch: { lean: -2, head: 18, ua_l: 30, fa_l: 80, ua_r: 20, fa_r: 70, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
};
const mix = mixP;

// punto del rig (coords del rig, cadera en 0,0) -> mundo
function rigWorld(act, pt) {
  const J0 = joints(act.pose, 1);
  const footY = act.hip ? 0 : Math.max(J0.ft_l[1], J0.ft_r[1]);
  return V3(act.anchor.x + pt[0] * act.facing * MPU, act.anchor.y - (pt[1] - footY) * MPU, act.anchor.z);
}
function rockOnBack(act) {
  const J0 = joints(act.pose, 1);
  const td = dv(180 - act.pose.lean), pp = [td[1], -td[0]], R0 = ROCK_R * 0.9 / MPU;
  return rigWorld(act, [J0.sh[0] + pp[0] * R0 + td[0] * R0 * 0.15, J0.sh[1] + pp[1] * R0 + td[1] * R0 * 0.15]).add(V3(0, 0, -0.12));
}

// ------------------------------------------------------------------ posiciones clave
const HERO_IN = V3(-2.75, 0, 0.5), HERO_STOP = V3(-0.45, 0, 0.35);
const DOOR_FRONT = V3(DX - 0.05, 0, DZ + 0.75), DOOR_IN = V3(DX, 0, DZ - 0.12);
const OBS = V3(2.08, 0, -0.25);
const LIE_HIP = V3(XB - 0.4, YB + 0.13, ZB);
const ROCK_PIN = V3(XB + 0.5, YB + 0.6, ZB + 0.12), ROCK_UP = V3(XB - 0.28, YB + 2.15, ZB + 0.05);
const RIM_X = XB + PR, CLIMB_X = XB + PR - 0.34;
const STAND_HIP = (64 + 64) * MPU;
const hipFall = (t) => { const u = prog(t, EV.brk, EV.land); return lerp(ys(XB) + 0.95, LIE_HIP.y, u * u); };
function climbHip(t) {
  let y = YB + 1.05;
  for (const g of GRIPS) y += 0.62 * easeInOut(prog(t, g + 0.02, g + 0.3));
  return y;
}

// ------------------------------------------------------------------ actuación del protagonista
function heroAct(t) {
  const r = { anchor: null, hip: false, pose: { ...P5.stand }, ik: [], facing: 1, g: 0, dark: 0, spark: 0, color: null, ink: null, rockFront: false };
  const s = shot(t);
  const kp = kickPulse(t);
  if (s === 'P0') {
    const st = EV.hero_steps, n = st.length, idx = stepIdx(t, st);
    r.anchor = HERO_IN.clone().lerp(HERO_STOP, idx / n);
    const wk = walk(P5.tired, Math.PI * idx + Math.PI / 2, 15);
    r.pose = t < st[n - 1] ? wk : mix(mix(wk, P5.tired, smooth(prog(t, st[n - 1], st[n - 1] + 0.2))), P5.chinUp, smooth(prog(t, EV.chin, EV.chin + 0.35)));
    r.dark = 0.5;                                          // grietas apagadas: en esta luz nadie las ve
    return r;
  }
  if (s === 'F1' || (s === 'F2' && t < EV.brk)) {
    const st = EV.rock_steps, idx = stepIdx(t, st);
    const x = lerp(FX - 0.95, XB - 0.12, idx / st.length);
    r.anchor = V3(x, ys(x), ZB);
    r.pose = walk(P5.carry, Math.PI * idx + Math.PI / 2, 13);
    if (t > EV.crack1) { r.pose = mix(r.pose, { ...P5.carry, head: 42, th_l: -6, th_r: 8, sh_l: -8, sh_r: 0 }, smooth(prog(t, EV.crack1, EV.crack1 + 0.15))); }
    const rc = rockOnBack(r);
    r.ik = [{ side: 'r', target: S(rc.clone().add(V3(0.5, -0.32, 0.12))), amt: 1 }, { side: 'l', target: S(rc.clone().add(V3(0.08, -0.66, 0.12))), amt: 1 }];
    r.rock = rc;
    return r;
  }
  if (s === 'F2' && t < EV.land) {                           // cae al pozo
    const u = prog(t, EV.brk, EV.land);
    r.hip = true; r.anchor = V3(XB - 0.12 - 0.28 * u, hipFall(t), ZB);
    r.pose = mix(P5.carry, P5.fall, smooth(prog(t, EV.brk, EV.brk + 0.22)));
    r.pose.lean += 30 * u;
    r.dark = smooth(prog(t, EV.brk + 0.15, EV.land));
    return r;
  }
  if (s === 'F2' || s === 'F3') {                            // tirado en el fondo
    r.hip = true; r.anchor = LIE_HIP.clone(); r.dark = 1; r.rockFront = true;
    r.anchor.y += 0.14 * Math.max(0, Math.sin(Math.PI * prog(t, EV.land, EV.land + 0.16)));
    if (t >= EV.rock_land) r.anchor.y -= 0.03 * Math.max(0, Math.sin(Math.PI * prog(t, EV.rock_land, EV.rock_land + 0.12)));
    r.pose = { ...P5.lie };
    const up = smooth(prog(t, 8.35, 8.75));
    if (t < EV.press) {
      r.pose = mix(P5.lie, P5.propped, up);
      // mira sus manos (la derecha delante de la cara), apoyado en el codo izquierdo
      r.ik = [{ side: 'r', target: (J) => [J.head[0] + 64 * J.k0, J.head[1] - 4 * J.k0 + Math.sin(t * 2.2) * 2 * J.k0], amt: smooth(prog(t, 8.5, 8.85)), bend: -1 },
              { side: 'l', target: (J) => [J.hip[0] - 34 * J.k0, J.hip[1] + 8 * J.k0], amt: up, bend: -1 }];
    } else {
      // 9.2 s: apoya la mano firme contra la piedra y levanta la mirada
      const pr = smooth(prog(t, EV.press, EV.press + 0.12));
      r.pose = mix(P5.propped, P5.rise, pr);
      r.ik = [{ side: 'l', target: (J) => [J.sh[0] + 6 * J.k0, J.hip[1] + 10 * J.k0], amt: 1, bend: -1 },
              { side: 'r', target: (J) => [J.head[0] + 50 * J.k0, J.head[1] + 30 * J.k0], amt: 1 - pr, bend: -1 }];
      r.spark = smooth(prog(t, EV.spark, EV.spark + 0.08)) * (0.75 + 0.25 * Math.sin((t - EV.spark) * 9));
    }
    return r;
  }
  if (s === 'D1') {
    r.hip = true; r.dark = 1;
    r.g = lerp(0.55, 1.05, smooth(prog(t, T.DROP, T.D2))) + 0.5 * Math.exp(-(t - T.DROP) / 0.25) + 0.4 * kp;
    const rc = rockAt(t);
    const a1 = SH.shatter - 0.7, a2 = SH.shatter - 0.3;     // sentarse -> rodilla -> de pie, empujando
    if (t < a1) {
      const u = smooth(prog(t, T.DROP, T.DROP + 0.3));
      r.anchor = LIE_HIP.clone(); r.pose = mix(P5.rise, P5.sitPush, u); r.rockFront = t < T.DROP + 0.25;
      r.ik = [{ side: 'r', target: S(rc.clone().add(V3(-0.6, 0.12, 0.12))), amt: u }, { side: 'l', target: S(rc.clone().add(V3(-0.62, -0.18, 0.12))), amt: u }];
    } else if (t < SH.shatter) {
      const u = smooth(prog(t, a1, a2)), v = smooth(prog(t, a2, SH.shatter - 0.04));
      r.anchor = V3(lerp(LIE_HIP.x, XB - 0.4, u), lerp(LIE_HIP.y, YB + lerp(0.5, STAND_HIP, v), u), ZB);
      r.pose = v > 0 ? mix(P5.kneelPush, P5.standPush, v) : mix(P5.sitPush, P5.kneelPush, u);
      r.ik = [{ side: 'r', target: S(rc.clone().add(V3(0.12, -0.6, 0.12))), amt: 1 }, { side: 'l', target: S(rc.clone().add(V3(-0.3, -0.55, 0.12))), amt: 1 }];
    } else {
      r.anchor = V3(XB - 0.4, YB + STAND_HIP * 0.985, ZB);
      const u = smooth(prog(t, SH.shatter, SH.shatter + 0.12)), w = smooth(prog(t, 11.75, 12.15));
      r.pose = mix(mix(P5.standPush, P5.power, u), P5.lookUp, w);
    }
    return r;
  }
  if (s === 'D2') {                                         // escala la pared del pozo
    r.hip = true; r.dark = 1;
    r.g = lerp(1.0, 1.75, smooth(prog(t, T.D2, T.D3 - 0.3))) + 0.45 * kp;
    const y = climbHip(t);
    r.anchor = V3(CLIMB_X, y, ZB);
    let n = 0; for (const g of GRIPS) if (t >= g) n++;
    const sw = smooth(prog(t - (GRIPS[n - 1] ?? T.D2 - 1), 0, 0.22));
    const A = n % 2 ? P5.climbB : P5.climbA, B = n % 2 ? P5.climbA : P5.climbB;
    r.pose = mix(B, A, n ? sw : 1);
    const wall = (dy) => S(V3(RIM_X - 0.03, y + dy, ZB));
    const hiR = n % 2 === 0, reach = 1.05, low = 0.5;
    r.ik = [{ side: 'r', target: wall(hiR ? reach : low), amt: 1, bend: -1 }, { side: 'l', target: wall(hiR ? low : reach), amt: 1, bend: -1 }];
    return r;
  }
  if (s === 'D3') {                                         // sale a la superficie, al amanecer
    r.dark = 1; r.g = 1.75 + 0.5 * kp;
    const rimY = ys(RIM_X);
    const e1 = T.D3 + 0.55, e2 = T.D3 + 1.1;
    if (t < e1) {
      const u = easeOut(prog(t, T.D3, e1));
      r.hip = true; r.anchor = V3(RIM_X - 0.25 + 0.2 * u, rimY - 0.85 + 0.6 * u, ZB);
      r.pose = { ...P5.emerge };
      r.ik = [{ side: 'r', target: S(V3(RIM_X + 0.35, rimY + 0.06, ZB)), amt: 1 }, { side: 'l', target: S(V3(RIM_X + 0.1, rimY + 0.04, ZB)), amt: 1 }];
    } else if (t < e2) {
      const u = smooth(prog(t, e1, e2));
      const x = lerp(RIM_X - 0.05, RIM_X + 0.4, u);
      r.hip = true; r.anchor = V3(x, lerp(rimY - 0.25, ys(x) + STAND_HIP * 0.98, u), ZB);
      r.pose = mix(P5.kneel, P5.tall, u);
    } else {
      const x = RIM_X + 0.4;
      r.anchor = V3(x, ys(x), ZB);
      const u = smooth(prog(t, e2, e2 + 0.5));
      r.pose = mix(P5.tall, { ...P5.power, head: -20 }, u);
    }
    return r;
  }
  // R: regreso al presente con otra mirada
  r.g = 1.7 + 0.45 * kp; r.dark = 1;
  const st = RSTEPS, n = st.length;
  const idx = stepIdx(t, st);
  const route = (d) => { const a = HERO_STOP.distanceTo(DOOR_FRONT); return d < a ? HERO_STOP.clone().lerp(DOOR_FRONT, d / a) : DOOR_FRONT.clone().lerp(DOOR_IN, clamp((d - a) / DOOR_FRONT.distanceTo(DOOR_IN))); };
  const stride = (HERO_STOP.distanceTo(DOOR_FRONT) + DOOR_FRONT.distanceTo(DOOR_IN)) / (n + 0.6);
  const moving = t >= st[0] - 0.47;
  const d = moving ? stride * Math.min(idx, n + 0.6) + (t > st[n - 1] ? stride * 0.6 * prog(t, st[n - 1], st[n - 1] + 0.94) : 0) : 0;
  r.anchor = route(d);
  r.pose = moving ? walk(P5.tall, Math.PI * idx + Math.PI / 2, 15) : { ...P5.tall };
  if (t > st[n - 1] + 0.5) r.pose = mix(r.pose, P5.tall, smooth(prog(t, st[n - 1] + 0.5, st[n - 1] + 0.9)));
  const sil = 0.85 * smooth(prog(r.anchor.x, -0.3, 0.15)) + 0.15 * smooth(prog(t, st[n - 1], st[n - 1] + 0.7));   // delante de la luz: contraluz, solo brilla el oro
  r.weight = 1.12;
  r.color = sil > 0 ? mixHex('#f1e6d1', '#2a1a0f', sil) : null;
  r.back = sil > 0 ? mixHex('#c2b49c', '#1e130b', sil) : null;
  return r;
}
function mixHex(a, b, t) {
  const A = col(a), B = col(b); A.lerp(B, t);
  return '#' + A.getHexString();
}

// la roca: en la espalda -> cae -> lo aplasta -> la levanta -> estalla
function rockAt(t) {
  const s = shot(t);
  if (s === 'F1' || (s === 'F2' && t < EV.brk)) return heroAct(t).rock;
  if (t < EV.rock_land) {
    const a0 = rockOnBack(heroAct(EV.brk - 0.001));
    const u = prog(t, EV.brk, EV.rock_land);
    return V3(lerp(a0.x, ROCK_PIN.x, u), lerp(a0.y, ROCK_PIN.y, u * u), lerp(a0.z, ROCK_PIN.z, u));
  }
  if (t < SH.shatter - 0.7) {
    const tr = t >= T.DROP ? Math.sin(t * 61) * 0.02 * smooth(prog(t, T.DROP, T.DROP + 0.2)) : 0;
    return ROCK_PIN.clone().add(V3(tr, 0, 0));
  }
  const u = easeInOut(prog(t, SH.shatter - 0.7, SH.shatter - 0.05));
  const shk = Math.sin(t * 70) * 0.03 * prog(t, SH.shatter - 0.5, SH.shatter);
  return ROCK_PIN.clone().lerp(ROCK_UP, u).add(V3(shk, 0, 0));
}

// ------------------------------------------------------------------ el "intacto" y el observador
function smoothAct(t) {
  const s = shot(t);
  const base = { hip: false, facing: 1, clean: true, color: '#eef0f3', back: '#cdd2d8', ink: '#2a2e35', glow: 'none', alpha: 1 };
  if (s === 'P0') {
    if (t > 2.2) return null;
    const A = V3(-2.35, 0, 0.55);
    const p = t < 1.45 ? A.clone().lerp(DOOR_FRONT, t / 1.45) : DOOR_FRONT.clone().lerp(DOOR_IN, prog(t, 1.45, 2.15));
    return { ...base, anchor: p, pose: walk(P5.easy, Math.PI * (t / 0.4) + Math.PI / 2, 24), alpha: 1 - smooth(prog(t, 1.8, 2.15)) };
  }
  if (s === 'F1') {
    const x = lerp(FX - 1.7, FX + 2.4, prog(t, T.F1, T.F2));
    return { ...base, anchor: V3(x, WALK_Y, WALK_Z), pose: walk(P5.easy, Math.PI * ((t - T.F1) / 0.36) + Math.PI / 2, 26) };
  }
  if (s === 'R') return { ...base, anchor: V3(-1.32, 0, -0.75), pose: { ...P5.stand, head: 4, ua_l: 4, ua_r: -4 }, color: '#a3a6ab', back: '#8d9095', ink: '#41444a', alpha: 0.92 };
  return null;
}
function obsAct(t) {
  const s = shot(t);
  if (s !== 'P0' && s !== 'R') return null;
  const r = { anchor: OBS.clone(), hip: false, facing: -1, pose: { ...P5.cross }, ik: [], color: '#d9d3c8', back: '#b3ada3', ink: '#110d09', glow: 'rgba(200,200,210,0.15)' };
  const pointAt = (J) => [S(CLOCK)[0], S(CLOCK)[1]];
  if (s === 'P0') {
    const tp = EV.taps[0] - 0.12;
    if (t < tp) { r.pose = mix(P5.cross, { ...P5.cross, head: 6 }, smooth(prog(t, 0.6, 1.4))); return r; }
    if (t < EV.point) {
      // se toca la muñeca: "llegaste tarde"
      r.pose = mix(P5.cross, P5.watch, smooth(prog(t, tp, tp + 0.15)));
      let lift = 0; for (const k of EV.taps) { const d = t - k; if (d > -0.09 && d < 0.05) lift = Math.max(lift, 1 - Math.abs(d + 0.02) / 0.07); }
      const wr = (J) => [J.sh[0] - 40 * J.k0, J.sh[1] + 34 * J.k0];
      r.ik = [{ side: 'l', target: wr, amt: 1 }, { side: 'r', target: (J) => { const w = wr(J); return [w[0] + 6 * J.k0, w[1] - (4 + 12 * (1 - lift)) * J.k0]; }, amt: 1 }];
      return r;
    }
    const u = smooth(prog(t, EV.point, EV.point + 0.18));
    r.pose = mix(P5.watch, P5.judge, u);
    r.ik = [{ side: 'r', target: pointAt, amt: u, bend: 1 }, { side: 'l', target: (J) => [J.hip[0] + 4 * J.k0, J.hip[1] - 6 * J.k0], amt: u * 0.8 }];
    return r;
  }
  // R: sigue señalando el reloj... y en silencio baja la mano
  const low = smooth(prog(t, 18.35, 19.0)), down = smooth(prog(t, 19.0, 19.6));
  r.pose = mix(mix(P5.judge, P5.stand, low), { ...P5.stand, head: 22, lean: 3 }, down);
  r.ik = [{ side: 'r', target: pointAt, amt: 1 - low, bend: 1 }, { side: 'l', target: (J) => [J.hip[0] + 4 * J.k0, J.hip[1] - 6 * J.k0], amt: 0.8 * (1 - low) }];
  return r;
}

// ------------------------------------------------------------------ cámaras
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
function camP(t, z0, z1, u) { return { pos: V3(0.5 + n1(t) * 0.2, 1.65 + n2(t) * 0.12, lerp(z0, z1, u)), tgt: V3(0.5, 1.6, -0.5), fov: 40 }; }
function cameraAt(t) {
  const s = shot(t);
  let c;
  if (s === 'P0') {
    c = camP(t, 10.6, 10.15, easeInOut(prog(t, 0, EV.push_in)));
    if (t >= EV.push_in) {                                    // zoom hacia el pecho del protagonista
      const u = easeIn(prog(t, EV.push_in, T.F1));
      const chest = HERO_STOP.clone().add(V3(0.1, 1.22, 0));
      c.pos.lerp(chest.clone().add(V3(0, 0.02, 0.28)), u); c.tgt.lerp(chest, u); c.fov = lerp(40, 28, u);
    }
  } else if (s === 'F1') {
    const u = easeInOut(prog(t, T.F1, T.F2));
    c = { pos: V3(FX + 0.5 + n1(t) * 0.2, 1.6 + n2(t) * 0.1, lerp(9.0, 8.3, u)), tgt: V3(FX + 0.5, 2.25, -2.0), fov: 46 };
  } else if (s === 'F2') {
    if (t < EV.brk) { const u = easeInOut(prog(t, T.F2, EV.brk)); c = { pos: V3(XB - 0.3 + n1(t) * 0.1, ys(XB) + 1.5, lerp(5.6, 5.1, u)), tgt: V3(XB - 0.1, ys(XB) + 0.85, ZB), fov: 42 }; }
    else if (t < EV.land) { const y = hipFall(Math.max(EV.brk, t - 0.07)); c = { pos: V3(XB + 0.15, y + 1.0, ZB + 5.3), tgt: V3(XB - 0.1, y + 0.05, ZB), fov: 44 }; }
    else { const u = easeOut(prog(t, EV.land, T.F3)); c = { pos: V3(XB - 0.5, lerp(YB + 2.7, YB + 2.1, u), ZB + 4.8), tgt: V3(XB - 0.62, YB + 0.35, ZB), fov: 44 }; }
  } else if (s === 'F3') {
    const u = easeInOut(prog(t, T.F3, T.DROP));
    c = { pos: V3(lerp(XB - 0.45, XB - 0.6, u) + n1(t) * 0.05, YB + 1.15, lerp(ZB + 5.4, ZB + 4.6, u)), tgt: V3(XB - 0.68, YB + 0.45 + 0.3 * smooth(prog(t, EV.press, EV.press + 0.5)), ZB), fov: 42 };
  } else if (s === 'D1') {
    const u = easeOut(prog(t, T.DROP, T.D2));
    c = { pos: V3(XB + 0.45 + n1(t) * 0.1, YB + 0.5, lerp(ZB + 4.6, ZB + 4.0, u)), tgt: V3(XB - 0.2, YB + lerp(1.15, 1.35, u), ZB), fov: 46 };
  } else if (s === 'D2') {
    const y = climbHip(t);
    c = { pos: V3(XB + 0.3 + n1(t) * 0.1, y + 0.15, ZB + 4.4), tgt: V3(XB + 1.4, y + 0.8, ZB), fov: 44 };
  } else if (s === 'D3') {
    const u = easeOut(prog(t, T.D3, T.R));
    const x0 = XB + 0.7;
    c = { pos: V3(x0 + n1(t) * 0.1, ys(x0) + 0.45 + 0.35 * u, lerp(ZB + 4.6, ZB + 4.1, u)), tgt: V3(RIM_X + 1.6, ys(RIM_X + 1.6) + 1.3 + 0.2 * u, ZB - 3.0), fov: 46 };
  } else {
    c = camP(t, 10.6, 9.3, easeInOut(prog(t, T.R, T.END)));        // EXACTAMENTE el encuadre del segundo 0
  }
  // impactos: quiebre, caída, mano en la piedra, DROP, estallido
  let sh = 0;
  for (const [t0, a, tau] of [[EV.brk, 0.6, 0.12], [EV.land, 1.0, 0.1], [EV.rock_land, 0.5, 0.08], [EV.press, 0.25, 0.07], [T.DROP, 1.0, 0.13], [SH.shatter, 0.8, 0.12]]) if (t >= t0) sh += a * Math.exp(-(t - t0) / tau);
  if (sh > 0.01) { c.pos = c.pos.clone(); c.pos.x += Math.sin(t * 97) * 0.06 * sh; c.pos.y += Math.cos(t * 83) * 0.075 * sh; }
  const punch = 0.022 * kickPulse(t) + 0.035 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.15) : 0);
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}

// ------------------------------------------------------------------ entorno por plano (luz y color)
function envAt(t) {
  const s = shot(t), kp = kickPulse(t);
  const present = s === 'P0' || s === 'R';
  gP.visible = present; gF.visible = !present;
  walkway.visible = s === 'F1';
  sky.visible = !present;
  let exposure = 1.0;
  if (present) {
    const w = s === 'R' ? smooth(prog(t, T.R, T.R + 0.35)) : 0;            // luz ámbar inunda la escena
    const swell = s === 'R' ? 0.25 * smooth(prog(t, 20.6, 22.0)) : 0;
    scene.fog.color.set('#050506').lerp(col('#130a05'), w); scene.fog.density = 0.022;
    doorFill.color.set('#cfd6de').lerp(col('#ffbe6e'), w).multiplyScalar(lerp(1.0, 1.6 + swell * 2 + 0.25 * kp, w));
    doorGlow.material.color.set('#c9d2dc').lerp(col('#ffaa50'), w); doorGlow.material.opacity = lerp(0.35, 0.75 + swell, w) + 0.12 * kp;
    spillMat.color.set('#c9d2dc').lerp(col('#ffae5a'), w); spillMat.opacity = lerp(0.28, 0.6, w) + 0.1 * kp;
    doorLight.color.set('#dfe6ee').lerp(col('#ffb060'), w); doorLight.intensity = lerp(5, 16, w) + 6 * kp;
    keyP.color.set('#c3ccd8').lerp(col('#ffb070'), w); keyP.intensity = lerp(38, 70, w);
    hemiP.color.set('#8a93a3').lerp(col('#ffb070'), w); hemiP.intensity = lerp(0.3, 0.5, w);
    wallBeams.forEach((b) => { b.material.color.set('#8f9bab').lerp(col('#ffae60'), w); b.material.opacity = lerp(0.07, 0.13, w); });
    clockHands.face.material.color.set('#b9bcc0').lerp(col('#e8c9a0'), w);
    exposure = lerp(1.0, 1.08, w) + 0.06 * kp;
    // reloj: en el presente el minutero salta con cada tic (se le acaba el tiempo)
    const ticks = Math.max(0, Math.floor((Math.min(t, 3.7) - 0.25) / 0.42) + 1);
    const mins = 52 + (s === 'R' ? 9 : ticks);
    clockHands.m.rotation.z = -mins / 60 * Math.PI * 2; clockHands.h.rotation.z = -((11 + mins / 60) / 12) * Math.PI * 2;
  } else {
    const warm = s === 'D1' ? smooth(prog(t, T.DROP, T.DROP + 0.5)) : (s === 'D2' || s === 'D3') ? 1 : 0;
    const pit = s === 'F3' || s === 'D1' || s === 'D2' || (s === 'F2' && t >= EV.brk);
    skyMat.uniforms.uWarm.value = s === 'D3' ? 1 : 0;
    skyMat.uniforms.uBright.value = s === 'D3' ? 1 + 0.15 * kp : 1;
    if (s === 'D3') { scene.fog.color.set('#8a4a22'); scene.fog.density = 0.022; }
    else if (warm > 0) { scene.fog.color.set('#0b121a').lerp(col('#1a0e06'), warm); scene.fog.density = 0.04; }
    else { scene.fog.color.set('#0b121a'); scene.fog.density = pit ? 0.04 : 0.045; }
    moon.intensity = s === 'D3' ? 0 : pit ? 0.12 : 1.1;
    hemiF.color.set('#6d7f99').lerp(col('#ffb070'), warm); hemiF.intensity = s === 'D3' ? 0.7 : pit ? lerp(0.12, 0.35, warm) : 0.35;
    shaftSpot.color.set('#7f9cc8').lerp(col('#ffb25c'), warm);
    shaftSpot.intensity = pit ? lerp(s === 'F3' ? 26 : 34, 150, warm) + 40 * kp : 0;
    shaftCone.visible = pit;
    shaftCone.material.uniforms.uCol.value.set('#7f9cc8').lerp(col('#ffb25c'), warm);
    shaftCone.material.uniforms.uOp.value = lerp(0.09, 0.3, warm) + 0.08 * kp;
    sunL.intensity = s === 'D3' ? 2.4 + 0.5 * kp : 0;
    rimL.intensity = warm * (s === 'D3' ? 10 : 6) + 6 * kp;
    exposure = lerp(s === 'F3' ? 1.05 : 1.0, 1.15, warm) + 0.1 * kp;
  }
  if (t >= T.DROP) exposure += 0.6 * Math.exp(-(t - T.DROP) / 0.1);
  if (t >= SH.shatter) exposure += 0.35 * Math.exp(-(t - SH.shatter) / 0.1);
  // relleno junto a la cámara
  fillL.position.copy(camera.position).add(V3(0, 0.6, 0));
  if (present) fillL.intensity = 0;
  else { const warm = s === 'D1' || s === 'D2' || s === 'D3' ? 1 : 0; fillL.color.set(warm ? '#ffbf80' : '#8fa6c8'); fillL.intensity = warm ? 30 : s === 'F3' ? 16 : 20; }
  renderer.toneMappingExposure = exposure;
}

// ------------------------------------------------------------------ física simple: tapa del pozo, fragmentos, partículas
function chunksAt(t) {
  for (const c of chunks) {
    const dt = t - EV.brk - c.delay;
    if (dt <= 0) { c.m.position.copy(c.base); c.m.rotation.set(0, 0, 0); c.m.visible = true; continue; }
    c.m.visible = dt < 1.4;
    c.m.position.set(c.base.x + c.vx * dt, c.base.y - 5.5 * dt * dt - 0.6 * dt, c.base.z);
    c.m.rotation.set(c.rx * dt, 0, c.rz * dt);
  }
}
function fragsAt(t) {
  const dt = t - SH.shatter;
  if (dt < 0 || shot(t) !== 'D1') { fragsBack.count = 0; fragsFront.count = 0; return; }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let nb = 0, nf = 0;
  const c0 = ROCK_UP;
  for (const f of FRAGS) {
    const tt = Math.min(dt, 1.6);
    let x = c0.x + f.d.x * f.sp * tt * 0.8, z = c0.z + f.d.z * f.sp * tt * 0.22;
    let y = c0.y + (f.d.y * f.sp * 0.5 + f.up) * tt - 4.9 * tt * tt;
    const yMin = YB + 0.08 * f.s;
    if (y < yMin) y = yMin;
    const rr = Math.hypot(x - XB, z - ZB); if (rr > PR - 0.15) { const k = (PR - 0.15) / rr; x = XB + (x - XB) * k; z = ZB + (z - ZB) * k; }
    e.set(f.rx * tt, f.ry * tt, 0); q.setFromEuler(e);
    m.compose(V3(x, y, z), q, V3(f.s * 0.6, f.s * 0.5, f.s * 0.6));
    if (f.front) fragsFront.setMatrixAt(nf++, m); else fragsBack.setMatrixAt(nb++, m);
  }
  fragsBack.count = nb; fragsFront.count = nf;
  fragsBack.instanceMatrix.needsUpdate = true; fragsFront.instanceMatrix.needsUpdate = true;
  fragMat.emissiveIntensity = 2.6 * Math.exp(-dt / 0.45) + 0.25;
}
let SPK = [], DST = [];
function buildParticles() {
  const r = mulberry32(2024);
  SPK = [];
  for (const b of SPB) for (let i = 0; i < b.n && SPK.length < SPARK_N; i++) {
    const a = r() * Math.PI * 2, el = (r() - 0.3) * Math.PI * 0.9, sp = b.sp * (0.35 + r() * 0.9);
    SPK.push({ b, vx: Math.cos(a) * Math.cos(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp * 0.6, vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
  DST = [];
  for (const b of DUSTB) for (let i = 0; i < b.n && DST.length < DUST_N; i++) {
    const a = r() * Math.PI * 2, s = (0.3 + r() * 1.2) * b.sp;
    DST.push({ b, vx: Math.cos(a) * s, vz: Math.sin(a) * s * 0.5, vy: (0.15 + r() * 0.8) * b.sp, ph: r() * 6, sz: r() });
  }
}
function particlesAt(t, camTgt, warmth) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i];
    const dt = s ? t - s.b.t : -1;
    if (!s || !(dt >= 0 && dt < s.life) || shot(t) !== shot(s.b.t)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    pa.setXYZ(i, s.b.pos.x + s.vx * dt, s.b.pos.y + s.vy * dt - (s.b.grav ?? 3.2) * dt * dt, s.b.pos.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * (s.b.g ?? 1.6);
    ca.setXYZ(i, v, v * 0.7, v * 0.28);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  const da = dustPts.geometry.attributes.position, dc = dustPts.geometry.attributes.color;
  for (let i = 0; i < DUST_N; i++) {
    const d = DST[i];
    const dt = d ? t - d.b.t : -1;
    if (!d || !(dt >= 0 && dt < 2.6) || shot(t) !== shot(d.b.t)) { da.setXYZ(i, 0, -999, 0); dc.setXYZ(i, 0, 0, 0); continue; }
    const e = 1 - Math.exp(-dt * 2.2);
    da.setXYZ(i, d.b.pos.x + d.vx * e, d.b.pos.y + d.vy * e + 0.05 * Math.sin(t + d.ph), d.b.pos.z + d.vz * e);
    const v = (1 - dt / 2.6) * 0.3 * (0.5 + d.sz), c = d.b.col;
    dc.setXYZ(i, v * c[0], v * c[1], v * c[2]);
  }
  da.needsUpdate = true; dc.needsUpdate = true;
  // motas flotantes alrededor del plano (frías en el flashback, oro en el amanecer y en el regreso)
  const ma = motePts.geometry.attributes.position, mc = motePts.geometry.attributes.color;
  const kp = kickPulse(t), s = shot(t);
  const colr = s === 'D3' || s === 'R' ? [1.0, 0.72, 0.35] : s === 'D1' || s === 'D2' ? [1.0, 0.68, 0.3] : s === 'P0' ? [0.6, 0.62, 0.66] : [0.45, 0.55, 0.7];
  const bright = (s === 'D3' || s === 'R' ? 0.9 : s === 'D1' || s === 'D2' ? 0.6 : s === 'P0' ? 0.18 : 0.22) * (1 + 0.8 * kp) * warmth;
  for (let i = 0; i < MOTE_N; i++) {
    const m = motes[i];
    const x = camTgt.x + (m.x - 0.5) * 7 + Math.sin(t * 0.3 * m.sp + m.ph) * 0.25;
    const y = camTgt.y + (m.y - 0.5) * 7 + ((t * 0.08 * m.sp) % 1) * 0.6;
    const z = camTgt.z + (m.z - 0.5) * 6 + 1.5;
    ma.setXYZ(i, x, y, z);
    const tw = 0.5 + 0.5 * Math.sin(t * 2.0 * m.sp + m.ph);
    const v = bright * (0.3 + 0.7 * m.sz) * tw;
    mc.setXYZ(i, v * colr[0], v * colr[1], v * colr[2]);
  }
  ma.needsUpdate = true; mc.needsUpdate = true;
}

// ------------------------------------------------------------------ capa 2D
const mainCtx = ctx;
const layer = document.createElement('canvas'); layer.width = W; layer.height = H;
const lctx = layer.getContext('2d');
function withReflection(floorY, draw, reflA = 0.24) {
  lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.clearRect(0, 0, W, H);
  ctx = lctx; const res = draw(); ctx = mainCtx;
  if (reflA > 0) {
    ctx.save(); ctx.translate(0, 2 * floorY); ctx.scale(1, -1); ctx.globalAlpha = reflA; ctx.filter = 'blur(2.5px)';
    ctx.drawImage(layer, 0, 0); ctx.restore();
  }
  ctx.drawImage(layer, 0, 0);
  return res;
}
const S = (v) => project(v);
function halo(x, y, r, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function star(x, y, r, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  ctx.fillStyle = '#fff3d0'; ctx.shadowColor = 'rgba(255,190,80,1)'; ctx.shadowBlur = r * 0.8;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const ang = i * Math.PI / 4, rr = i % 2 ? r * 0.16 : r; ctx.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function drawActor(act, fr, seed, reflect, region) {
  if (!act) return null;
  const { p, k } = scaleAt(act.anchor);
  if (p[2] > 1 || p[2] < -1) return null;
  const opt = { seed: seed + fr * 7, anchorHip: act.hip, facing: act.facing, ik: act.ik, cracks: act.g, dark: act.dark, clean: act.clean, alpha: act.alpha,
    color: act.color || undefined, back: act.back || undefined, ink: act.ink || undefined, glow: act.glow || undefined, weight: act.weight || 1 };
  const draw = () => drawStick(p, k, act.pose, opt);
  if (reflect) {
    const floorY = S(V3(act.anchor.x, 0, act.anchor.z))[1];
    return withReflection(floorY, draw, 0.24 * (act.alpha ?? 1));
  }
  return draw();
}

// ------------------------------------------------------------------ cuadro
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const s = shot(t), kp = kickPulse(t);

  const cam = cameraAt(t);
  camera.position.copy(cam.pos); camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(cam.tgt); camera.updateMatrixWorld();
  sky.position.copy(camera.position);
  envAt(t);

  // roca, tapa, fragmentos
  const hero = heroAct(tq);
  const rockVisible = (s !== 'P0' && s !== 'R' && s !== 'D2' && s !== 'D3') && t < SH.shatter;
  rock.visible = rockVisible;
  if (rockVisible) {
    rock.position.copy(rockAt(tq));
    const lift = prog(tq, SH.shatter - 0.7, SH.shatter);
    rock.rotation.set(0.3, 0.6 + tq * (s === 'F2' && tq > EV.brk && tq < EV.rock_land ? 3 : 0.0), 0.2 + 0.5 * lift);
    rock.layers.set(hero.rockFront ? FRONT : 0);
    rockMat.emissiveIntensity = t >= T.DROP ? 0.4 + 3.2 * easeIn(prog(t, T.DROP + 0.15, SH.shatter)) + 0.6 * kp : 0;
  }
  chunksAt(t); fragsAt(t);
  rimL.position.copy(hero.anchor).add(V3(0.9, 1.6, -0.8));
  particlesAt(t, cam.tgt, 1);

  // pasada 1: escena 3D
  camera.layers.set(0);
  renderer.setClearColor(0x000000, 1);
  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);

  // grietas del suelo antes del quiebre (2D proyectado sobre la ladera)
  if (s === 'F2' && t < EV.brk + 0.05) groundCracks(t);

  // personajes 2D (12 fps)
  const present = s === 'P0' || s === 'R';
  const actors = [];
  const sm = smoothAct(tq); if (sm) actors.push([sm, 300, 'smooth']);
  const ob = obsAct(tq); if (ob) actors.push([ob, 500, 'obs']);
  actors.push([hero, 1, 'hero']);
  actors.sort((a, b) => S(a[0].anchor)[2] < S(b[0].anchor)[2] ? 1 : -1);
  let JH = null;
  for (const [a, seed, who] of actors) {
    const J = drawActor(a, fr, seed, present, s);
    if (who === 'hero') JH = J;
  }
  if (JH) heroFx(t, tq, JH, hero);

  // pasada 2: lo que va DELANTE del personaje (roca que lo aplasta, fragmentos, chispas, motas)
  camera.layers.set(FRONT);
  const bg = scene.background; scene.background = null;
  const skyVis = sky.visible; sky.visible = false;
  renderer.setClearColor(0x000000, 0);
  renderer.render(scene, camera);
  scene.background = bg; sky.visible = skyVis;
  renderer.setClearColor(0x000000, 1);
  ctx.drawImage(glCanvas, 0, 0);
  camera.layers.set(0);

  grade(t, s, kp);
  captions(t);
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  return true;
};

function groundCracks(t) {
  const g1 = smooth(prog(t, EV.crack1, EV.crack1 + 0.12)), g2 = smooth(prog(t, EV.crack2, EV.crack2 + 0.12)), g3 = smooth(prog(t, EV.brk - 0.06, EV.brk));
  const r = mulberry32(8);
  const lines = [];
  for (let k = 0; k < 9; k++) {
    const a = r() * Math.PI * 2, len = 0.6 + r() * 1.3, pts = [[0, 0]];
    let x = 0, z = 0;
    for (let i = 0; i < 5; i++) { x += Math.cos(a + (r() - 0.5) * 0.9) * len / 5; z += Math.sin(a + (r() - 0.5) * 0.9) * len / 5 * 0.7; pts.push([x, z]); }
    lines.push({ pts, g: k < 3 ? g1 : k < 6 ? g2 : g3 });
  }
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const L of lines) {
    if (L.g <= 0.01) continue;
    const n = Math.max(2, Math.ceil(L.pts.length * L.g));
    ctx.beginPath();
    L.pts.slice(0, n).forEach(([x, z], i) => { const wx = XB - 0.1 + x; const q = S(V3(wx, ys(wx) + 0.01, ZB + z)); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
    ctx.strokeStyle = 'rgba(190,210,240,0.55)'; ctx.lineWidth = 11; ctx.stroke();
    ctx.strokeStyle = 'rgba(3,4,7,1)'; ctx.lineWidth = 6; ctx.stroke();
  }
  ctx.restore();
}

// efectos sobre el protagonista: chispa en el pecho, halo dorado, contraluz
function heroFx(t, tq, J, act) {
  const k = J.k, chest = [lerp(J.neck[0], J.hip[0], 0.3), lerp(J.neck[1], J.hip[1], 0.3)];
  if (act.spark > 0) {
    halo(chest[0], chest[1], 200 * k, '255,180,80', 0.75 * act.spark);
    halo(chest[0], chest[1], 60 * k, '255,230,160', 0.9 * act.spark);
    star(chest[0], chest[1], 46 * k * (0.8 + 0.3 * act.spark), act.spark);
  }
  const s = shot(t);
  if (s === 'D1' && t < T.DROP + 0.6) halo(chest[0], chest[1], 260 * k, '255,190,90', 0.7 * Math.exp(-(t - T.DROP) / 0.2));
  if (s === 'D1' || s === 'D2' || s === 'D3') halo(chest[0], chest[1], 150 * k, '255,170,70', 0.18 + 0.2 * kickPulse(t));
  if (s === 'R') {
    halo(chest[0], chest[1], 260 * k, '255,180,80', 0.32 + 0.2 * kickPulse(t));
    // cuando un paso firme cae en el beat, un pulso dorado en sus grietas
    for (const st of RSTEPS) { const d = t - st; if (d >= 0 && d < 0.35) { const fp = [J.ft_l[1] > J.ft_r[1] ? J.ft_l[0] : J.ft_r[0], Math.max(J.ft_l[1], J.ft_r[1])]; halo(fp[0], fp[1], 90 * k, '255,190,100', 0.4 * (1 - d / 0.35)); } }
  }
}

// gradación: azul frío en el flashback, oro en el drop, ámbar en el regreso
function grade(t, s, kp) {
  ctx.save();
  if (s === 'F1' || s === 'F2' || s === 'F3') {
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = s === 'F3' ? 'rgb(120,140,178)' : 'rgb(150,172,210)'; ctx.fillRect(0, 0, W, H);
  }
  if (s === 'D1' || s === 'D2' || s === 'D3') {
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(255,226,190)'; ctx.fillRect(0, 0, W, H);
  }
  if (s === 'R') {
    const w = smooth(prog(t, T.R, T.R + 0.35));
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(255,${Math.round(lerp(255, 228, w))},${Math.round(lerp(255, 196, w))})`; ctx.fillRect(0, 0, W, H);
    const d = S(V3(DX, 1.7, DZ));
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(d[0], d[1], 0, d[0], d[1], 900);
    g.addColorStop(0, `rgba(255,170,80,${0.22 * w + 0.06 * kp})`); g.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
  // destellos: entrada al pecho (frío), DROP (oro), estallido
  const flash = (t0, a, tau, rgb) => { if (t >= t0 && t < t0 + 0.8) { const v = a * Math.exp(-(t - t0) / tau); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(${rgb},${v})`; ctx.fillRect(0, 0, W, H); ctx.restore(); } };
  if (t > 3.8 && t < T.F1) { const v = smooth(prog(t, 3.8, T.F1)); ctx.save(); ctx.fillStyle = `rgba(220,232,250,${0.85 * v})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  flash(T.F1, 0.6, 0.12, '200,220,255');
  flash(T.DROP, 0.75, 0.13, '255,190,90');
  flash(SH.shatter, 0.35, 0.1, '255,200,110');
  flash(T.R, 0.3, 0.12, '255,190,110');
  // viñeta
  const rg = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.3, W / 2, H * 0.5, H * 0.78);
  rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, `rgba(2,2,3,${s === 'F3' ? 0.75 : 0.6})`);
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
}

function captions(t) {
  caption('TE JUZGAN POR CUÁNTO TARDASTE.', 330, Math.min(smooth(prog(t, 0.3, 0.75)), 1 - smooth(prog(t, 3.5, 3.75))), '#f4e7cf', 52);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  const a = smooth(prog(t, SH.txt1 - 0.1, SH.txt1 + 0.1));
  if (a > 0) { const g = ctx.createLinearGradient(0, 240, 0, 480); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, `rgba(3,2,2,${0.5 * a})`); g.addColorStop(0.75, `rgba(3,2,2,${0.5 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 240, W, 240); }
  caption('NO SABEN DESDE DÓNDE EMPEZASTE.', 330, smooth(prog(t, SH.txt1, SH.txt1 + 0.12)), '#f4e7cf', 54, pop(SH.txt1));
  caption('NI LO QUE TE COSTÓ LLEGAR.', 412, smooth(prog(t, SH.txt2, SH.txt2 + 0.12)), '#ffcf73', 58, pop(SH.txt2));
}

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh;
  T.D2 = SH.d2; T.D3 = SH.d3; T.END = TL.duration;
  BEATS = TL.beats.map((b) => ({ t: b.t, s: Math.max(0.35, b.s) }));
  GRIPS = TL.grips; RSTEPS = TL.ret_steps;
  scene.traverse((o) => { if (o.isLight) o.layers.enable(FRONT); });
  // ráfagas de chispas doradas y nubes de polvo
  const chestPit = V3(LIE_HIP.x + 0.05, LIE_HIP.y + 0.35, ZB + 0.1);
  SPB = [
    { t: EV.spark, pos: chestPit, n: 16, sp: 0.35, up: 0.25, life: 0.9, g: 0.9, grav: 0.4 },
    { t: T.DROP, pos: chestPit.clone().add(V3(0.1, 0.25, 0)), n: 90, sp: 1.8, up: 1.0, life: 0.8, g: 2.2 },
    { t: SH.shatter, pos: ROCK_UP, n: 360, sp: 3.4, up: 1.6, life: 1.3, g: 3.2 },
  ];
  for (const b of BEATS) {
    if (b.t > T.DROP + 0.2 && b.t < SH.shatter - 0.05) SPB.push({ t: b.t, pos: rockAt(b.t).clone().add(V3(-0.5, 0, 0.3)), n: 40, sp: 1.2, up: 0.6, life: 0.6, g: 1.8 });
    if (b.t > SH.shatter + 0.1 && b.t < T.D2) SPB.push({ t: b.t, pos: V3(XB - 0.4, YB + 1.3, ZB + 0.2), n: 30, sp: 1.0, up: 0.8, life: 0.7, g: 1.4 });
    if (b.t > T.D3 + 0.1 && b.t < T.R) SPB.push({ t: b.t, pos: V3(RIM_X + 0.4, ys(RIM_X + 0.4) + 1.2, ZB + 0.2), n: 26, sp: 1.0, up: 0.8, life: 0.8, g: 1.3 });
  }
  for (const g of GRIPS) SPB.push({ t: g, pos: V3(RIM_X - 0.08, climbHip(g) + 1.02, ZB + 0.15), n: 55, sp: 1.4, up: 0.5, life: 0.7, g: 2.0 });
  SPB.push({ t: RSTEPS[RSTEPS.length - 1] + 0.3, pos: V3(DX, 1.3, DZ + 0.3), n: 140, sp: 1.6, up: 1.2, life: 1.4, g: 1.6, grav: 0.6 });
  const cold = [0.55, 0.62, 0.75], warm = [1.0, 0.72, 0.42];
  DUSTB = [
    { t: EV.brk, pos: V3(XB, ys(XB) + 0.05, ZB), n: 260, sp: 1.0, col: cold },
    { t: EV.land, pos: V3(LIE_HIP.x + 0.2, YB + 0.1, ZB), n: 240, sp: 1.0, col: cold },
    { t: EV.rock_land, pos: V3(ROCK_PIN.x, YB + 0.1, ZB), n: 120, sp: 0.8, col: cold },
    { t: SH.shatter, pos: ROCK_UP, n: 220, sp: 1.4, col: warm },
    { t: T.D3 + 0.1, pos: V3(RIM_X, ys(RIM_X) + 0.05, ZB), n: 110, sp: 0.7, col: warm },
  ];
  buildParticles();
  { const c = cameraAt(16.2); const f = c.tgt.clone().sub(c.pos).normalize(); const right = V3(-f.z, 0, f.x).normalize();
    SUN_DIR.copy(f).addScaledVector(right, 0.13).add(V3(0, 0.02, 0)).normalize(); sunL.position.copy(SUN_DIR).multiplyScalar(40).add(V3(XB, 0, 0)); }
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  return { T, SH, beats: BEATS.length, grips: GRIPS, steps: RSTEPS };
};
window.__ready = true;
