// PILOTO 12 (ES) - "EL RELOJ DE ARENA" - primer video 100% original
// Un reloj de arena gigante de cristal se vacía cada vez que él desliza el dedo en una pantalla azul flotante.
// Despierta, sus grietas kintsugi se encienden y rompe la pantalla en el drop. No intenta detener la arena:
// la atrapa en el beat y cada puñado se solidifica en bloques, arcos y líneas de oro que construyen un puente.
// Three.js (reloj de cristal, arena, sala oscura, luz volumétrica, partículas, 30 fps) + stickman 2D de tinta (12 fps).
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
// grietas kintsugi para el suelo (tileable aproximado)
function veinCanvas(seed, size = 1024) {
  const e = document.createElement('canvas'); e.width = e.height = size;
  const g = e.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, size, size);
  const r = mulberry32(seed); g.lineJoin = 'round'; g.lineCap = 'round';
  const walk = (x, y, ang, len, w, depth) => {
    g.lineWidth = w; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < len; s++) {
      ang += (r() - 0.5) * 0.9; x += Math.cos(ang) * size * 0.035; y += Math.sin(ang) * size * 0.035; g.lineTo(x, y);
      if (depth < 2 && r() < 0.18) { g.stroke(); walk(x, y, ang + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.6), 4 + r() * 6, w * 0.6, depth + 1); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); }
    }
    g.stroke();
  };
  for (const [a, w] of [[8, 0.75], [1, 1]]) {
    g.strokeStyle = `rgba(255,255,255,${w})`;
    for (let k = 0; k < 14; k++) walk(r() * size, r() * size, r() * 6.28, 12 + r() * 14, a * (0.6 + r() * 0.8) * (size / 512), 0);
  }
  const t = new THREE.CanvasTexture(e); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function grainCanvas(seed, base, size = 256) {
  const r = mulberry32(seed), c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, size, size);
  for (let i = 0; i < size * size / 6; i++) { const v = (r() - 0.5) * 70; g.fillStyle = `rgba(${base[0] + v},${base[1] + v * 0.8},${base[2] + v * 0.5},0.6)`; g.fillRect(r() * size, r() * size, 1.5, 1.5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ------------------------------------------------------------------ cielo (amanecer al final)
const skyMat = new THREE.ShaderMaterial({
  uniforms: { uTop: { value: col('#030305') }, uHor: { value: col('#07070b') }, uSun: { value: V3(0.12, 0.05, -1).normalize() }, uSunAmt: { value: 0 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSun; uniform float uSunAmt; varying vec3 vD;
    void main(){
      vec3 d = normalize(vD); float h = d.y;
      float hz = pow(1.0 - clamp(h, 0.0, 1.0), 5.0);
      vec3 c = mix(uTop, uHor, hz);
      float s = max(dot(d, uSun), 0.0);
      float disc = smoothstep(0.99500, 0.99590, s);
      c += uSunAmt * (vec3(1.0, 0.5, 0.12) * disc * 1.6 + vec3(1.0, 0.45, 0.12) * pow(s, 40.0) * 1.0 + vec3(1.0, 0.42, 0.14) * pow(s, 4.0) * 0.4);
      if (h < 0.0) c *= 0.5;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 64, 32), skyMat);
sky.renderOrder = -10; scene.add(sky);

// ------------------------------------------------------------------ suelo oscuro + venas de oro que se revelan
const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: grainCanvas(3, [30, 28, 34]), color: col('#3a3640'), roughness: 0.28, metalness: 0.55 }));
floor.material.map.repeat.set(160, 160);
floor.rotation.x = -Math.PI / 2; scene.add(floor);
const VEIN = veinCanvas(21);
const veinMat = new THREE.ShaderMaterial({
  uniforms: { uTex: { value: VEIN }, uC: { value: new THREE.Vector2(0, 0) }, uR: { value: 0 }, uOp: { value: 0 }, uCol: { value: col('#ffb44a') }, uRep: { value: 0.16 }, uT: { value: 0 } },
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform sampler2D uTex; uniform vec2 uC; uniform float uR; uniform float uOp; uniform vec3 uCol; uniform float uRep; uniform float uT; varying vec3 vW;
    void main(){
      vec2 p = vW.xz; float d = length(p - uC);
      float v = texture2D(uTex, p * uRep).r;
      float v2 = texture2D(uTex, p * uRep * 0.37 + vec2(0.31, 0.77)).r;
      float m = smoothstep(uR, uR - 1.2, d);
      float front = exp(-pow((d - uR + 0.4) / 0.5, 2.0)) * step(0.01, uR);
      float a = (max(v, v2 * 0.8) * (m + front * 1.5) + front * 0.08) * uOp * (0.85 + 0.15 * sin(uT * 3.0 + d));
      gl_FragColor = vec4(uCol * a, a);
    }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
});
const veins = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), veinMat); veins.rotation.x = -Math.PI / 2; veins.position.y = 0.004; veins.renderOrder = 1; scene.add(veins);

// ------------------------------------------------------------------ el reloj de arena gigante
const HG = V3(2.25, 0, -3.5);
const HGD = { Y0: 0.28, NECK_Y: 2.2, Y1: 4.12, R: 1.05, NECK: 0.055 };
function hgR(y) {
  const p = y < HGD.NECK_Y ? (HGD.NECK_Y - y) / (HGD.NECK_Y - HGD.Y0) : (y - HGD.NECK_Y) / (HGD.Y1 - HGD.NECK_Y);
  const q = clamp(p);
  return HGD.NECK + (HGD.R - HGD.NECK) * Math.pow(Math.sin(Math.PI / 2 * Math.min(1, q * 1.7)), 0.9) * (1 - 0.3 * Math.pow(Math.max(0, (q - 0.7) / 0.3), 2));
}
const hourglass = new THREE.Group(); hourglass.position.copy(HG); scene.add(hourglass);
const glassMat = (c) => new THREE.ShaderMaterial({
  uniforms: { uCol: { value: col(c) }, uOp: { value: 1 }, uWarm: { value: col('#ffb45e') }, uW: { value: 0 } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }',
  fragmentShader: `uniform vec3 uCol; uniform float uOp; uniform vec3 uWarm; uniform float uW; varying vec3 vN; varying vec3 vV;
    void main(){ vec3 n = normalize(vN), v = normalize(vV); float f = pow(1.0 - abs(dot(n, v)), 2.6);
      float streak = smoothstep(0.86, 0.95, n.x) * 0.9 + smoothstep(0.9, 0.97, -n.x) * 0.35;
      vec3 c = mix(uCol, uWarm, uW) * (f * 1.1 + streak * 0.6 + 0.04);
      gl_FragColor = vec4(c * uOp, 1.0); }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
});
const HGP = { top: null, bot: null };
{
  const pts = (y0, y1) => { const a = []; for (let i = 0; i <= 50; i++) { const y = lerp(y0, y1, i / 50); a.push(new THREE.Vector2(hgR(y), y)); } return a; };
  HGP.top = new THREE.Mesh(new THREE.LatheGeometry(pts(HGD.NECK_Y, HGD.Y1), 72), glassMat('#a9c4ec')); hourglass.add(HGP.top);
  HGP.bot = new THREE.Mesh(new THREE.LatheGeometry(pts(HGD.Y0, HGD.NECK_Y), 72), glassMat('#a9c4ec')); hourglass.add(HGP.bot);
  const mB = new THREE.MeshStandardMaterial({ color: col('#4a3220'), roughness: 0.32, metalness: 0.85 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.08, HGD.Y0, 64), mB); base.position.y = HGD.Y0 / 2; hourglass.add(base);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.0, 0.28, 64), mB); top.position.y = HGD.Y1 + 0.14; hourglass.add(top);
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + 0.5; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, HGD.Y1 - HGD.Y0, 12), mB); p.position.set(Math.cos(a) * 1.0, (HGD.Y0 + HGD.Y1) / 2, Math.sin(a) * 1.0); hourglass.add(p); }
  // aros dorados en las tapas
  const mR = new THREE.MeshBasicMaterial({ color: col('#c08a3a'), toneMapped: false });
  for (const y of [HGD.Y0, HGD.Y1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.018, 8, 96), mR); ring.rotation.x = Math.PI / 2; ring.position.y = y; hourglass.add(ring); HGP.rings = (HGP.rings || []).concat(ring); }
}
const SANDTEX = grainCanvas(9, [222, 166, 74]);
const sandMat = new THREE.MeshStandardMaterial({ map: SANDTEX, color: col('#ffffff'), emissive: col('#ff9a30'), emissiveIntensity: 0.55, roughness: 0.9, metalness: 0.0 });
const topSand = new THREE.Mesh(new THREE.BufferGeometry(), sandMat); hourglass.add(topSand);
const pile = new THREE.Mesh(new THREE.BufferGeometry(), sandMat); hourglass.add(pile);
let _lastLv = -1, _lastPile = -1;
function setTopSand(level) {                                   // nivel de arena arriba (altura y)
  if (Math.abs(level - _lastLv) < 0.002) return; _lastLv = level;
  topSand.geometry.dispose();
  if (level <= HGD.NECK_Y + 0.02) { topSand.geometry = new THREE.BufferGeometry(); return; }
  const a = [new THREE.Vector2(0.0005, HGD.NECK_Y - 0.01)];
  for (let i = 0; i <= 30; i++) { const y = lerp(HGD.NECK_Y, level, i / 30); a.push(new THREE.Vector2(hgR(y) * 0.965, y)); }
  const rT = hgR(level) * 0.965; a.push(new THREE.Vector2(rT * 0.5, level - 0.04 * rT)); a.push(new THREE.Vector2(0.0005, level - 0.12 * rT));
  topSand.geometry = new THREE.LatheGeometry(a, 64);
}
function setPile(hp) {                                         // montón cónico sobre la base
  if (Math.abs(hp - _lastPile) < 0.002) return; _lastPile = hp;
  pile.geometry.dispose();
  const rb = Math.min(0.97, 0.25 + hp * 1.1), a = [];
  for (let i = 0; i <= 16; i++) { const u = i / 16; a.push(new THREE.Vector2(rb * (1 - u) + 0.0005, HGD.Y0 + hp * Math.pow(Math.sin(Math.PI / 2 * u), 0.8))); }
  pile.geometry = new THREE.LatheGeometry(a.reverse(), 64);
}
const stream = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12, 1, true), new THREE.MeshBasicMaterial({ color: col('#ffc35c'), toneMapped: false, transparent: true }));
hourglass.add(stream);

// ------------------------------------------------------------------ la pantalla azul flotante
const SCR = { Wm: 0.62, Hm: 1.1, CW: 512, CH: 908 };
const scrCanvas = document.createElement('canvas'); scrCanvas.width = SCR.CW; scrCanvas.height = SCR.CH;
const scrCtx = scrCanvas.getContext('2d');
const scrTex = new THREE.CanvasTexture(scrCanvas); scrTex.colorSpace = THREE.SRGBColorSpace;
const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCR.Wm, SCR.Hm), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false, transparent: true, side: THREE.DoubleSide }));
screen.position.set(0.8, 1.5, 0.05); screen.rotation.y = -0.55; scene.add(screen);
const scrGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.0), new THREE.MeshBasicMaterial({ map: SOFT, color: col('#2f7dff'), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
scrGlow.position.copy(screen.position).add(V3(0.05, 0, -0.08)); scrGlow.rotation.y = -0.55; scene.add(scrGlow);
// fragmentos (triángulos) para el estallido
const SHARDS = [];
{
  const r = mulberry32(55);
  for (let i = 0; i < 90; i++) {
    const s = 0.04 + r() * 0.09, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, s, 0, -s * (0.5 + r()), -s * 0.6, 0, s * (0.5 + r()), -s * (0.4 + r() * 0.5), 0], 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col(r() < 0.7 ? '#5aa8ff' : '#cfe6ff'), transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.userData = { lx: (r() - 0.5) * SCR.Wm, ly: (r() - 0.5) * SCR.Hm, v: V3((r() - 0.2) * 2.6, (r() - 0.35) * 2.4, (r() - 0.5) * 2.6), w: V3(r() * 9, r() * 9, r() * 9), life: 0.6 + r() * 0.7, gold: r() };
    m.visible = false; scene.add(m); SHARDS.push(m);
  }
}

// ------------------------------------------------------------------ la obra de oro (6 piezas, una por puñado)
const goldMat = () => new THREE.MeshStandardMaterial({ color: col('#ffc76a'), emissive: col('#ff9a2a'), emissiveIntensity: 1.2, roughness: 0.3, metalness: 0.6 });
const edgeMat = () => new THREE.LineBasicMaterial({ color: col('#fff0c8'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const BUILD = [];
function addBlock(c, s) {
  const g = new THREE.Group(); g.position.copy(c);
  const m = new THREE.Mesh(new THREE.BoxGeometry(s.x, s.y, s.z), goldMat()); g.add(m);
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(s.x, s.y, s.z)), edgeMat()); g.add(e);
  scene.add(g); BUILD.push({ kind: 'block', g, m, e, c: c.clone() }); g.visible = false;
}
function addTubes(curves, r, center) {
  const g = new THREE.Group(), parts = [];
  for (const [cv, rr] of curves) {
    const geo = new THREE.TubeGeometry(cv, 90, rr ?? r, 10, false);
    const m = new THREE.Mesh(geo, goldMat()); g.add(m); parts.push(m);
  }
  scene.add(g); BUILD.push({ kind: 'tube', g, parts, c: center.clone() }); g.visible = false;
}
const Q = (a, b, c) => new THREE.QuadraticBezierCurve3(a, b, c);
const L = (a, b) => new THREE.LineCurve3(a, b);
{
  const hx = HG.x, hz = HG.z;
  addBlock(V3(hx + 1.05, 0.2, hz + 0.25), V3(0.7, 0.4, 0.7));
  addBlock(V3(hx + 1.55, 0.6, hz - 0.45), V3(0.7, 0.4, 0.7));
  addBlock(V3(hx + 2.05, 1.0, hz - 1.15), V3(0.7, 0.4, 0.7));
  // arco principal del puente (se aleja hacia el fondo)
  const A0 = V3(hx + 2.25, 1.2, hz - 1.3), A1 = V3(hx + 3.2, 3.2, hz - 1.9), A2 = V3(hx + 4.2, 0.0, hz - 2.5), o = V3(-0.12, 0, -0.5);
  addTubes([[Q(A0, A1, A2), 0.11], [Q(A0.clone().add(o), A1.clone().add(o), A2.clone().add(o)), 0.08]], 0.1, V3(hx + 3.2, 1.8, hz - 1.9));
  // tablero + tirantes (líneas de luz)
  const deck = [], D0 = V3(hx + 2.4, 1.2, hz - 1.45), D1 = V3(hx + 4.1, 0.4, hz - 2.45);
  deck.push([L(D0, D1), 0.05]); deck.push([L(D0.clone().add(o), D1.clone().add(o)), 0.05]);
  const arc = Q(A0, A1, A2);
  for (let k = 1; k < 8; k++) { const u = k / 8, p = arc.getPoint(u), d = D0.clone().lerp(D1, u); if (p.y > d.y + 0.05) deck.push([L(p, d), 0.022]); }
  addTubes(deck, 0.03, V3(hx + 3.2, 1.0, hz - 1.9));
  // gran arco-portal detrás del reloj
  addTubes([[Q(V3(hx - 2.35, 0, hz - 1.4), V3(hx, 7.6, hz - 1.8), V3(hx + 2.35, 0, hz - 2.2)), 0.13], [Q(V3(hx - 1.95, 0, hz - 1.5), V3(hx, 6.6, hz - 1.85), V3(hx + 1.95, 0, hz - 2.2)), 0.06]], 0.1, V3(hx, 3.6, hz - 1.8));
}

// ------------------------------------------------------------------ luces y foco volumétrico
const coneMat = (c, h) => new THREE.ShaderMaterial({
  uniforms: { uCol: { value: col(c) }, uOp: { value: 0.2 }, uH: { value: h } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uCol; uniform float uOp; uniform float uH; varying vec3 vP;
    void main(){ float y = clamp(vP.y / uH + 0.5, 0.0, 1.0); float a = uOp * pow(1.0 - y, 0.6) * (0.25 + 0.75 * smoothstep(0.0, 0.35, y));
      gl_FragColor = vec4(uCol * a, a); }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
});
const hemi = new THREE.HemisphereLight(col('#4a5670'), col('#050507'), 0.35); scene.add(hemi);
const scrL = new THREE.PointLight(col('#4a9cff'), 6, 6, 1.4); scrL.position.copy(screen.position).add(V3(-0.25, 0, 0.3)); scene.add(scrL);
const sandL = new THREE.PointLight(col('#ffab4a'), 4, 7, 1.4); sandL.position.copy(HG).add(V3(0, 2.6, 0.4)); scene.add(sandL);
const amberL = new THREE.PointLight(col('#ffa24a'), 0, 18, 1.2); amberL.position.set(1.0, 4.5, 2.0); scene.add(amberL);
const heroL = new THREE.PointLight(col('#ffb45e'), 0, 3.2, 1.6); scene.add(heroL);
const sunL = new THREE.DirectionalLight(col('#ffb066'), 0); sunL.position.set(3, 6, -20); scene.add(sunL);
const SPOT_H = 10, SPOT_A = 0.2;
const spot = new THREE.SpotLight(col('#ffe2b0'), 60, 16, SPOT_A + 0.08, 0.6, 1.2);
spot.position.copy(HG).add(V3(0, SPOT_H + 0.4, 0)); spot.target.position.copy(HG).add(V3(0, 1.5, 0)); scene.add(spot); scene.add(spot.target);
const spotCone = new THREE.Mesh(new THREE.ConeGeometry(Math.tan(SPOT_A) * SPOT_H, SPOT_H, 48, 1, true), coneMat('#ffd9a0', SPOT_H));
spotCone.position.copy(HG).add(V3(0, SPOT_H / 2 + 0.4, 0)); scene.add(spotCone);

// ------------------------------------------------------------------ partículas
function points(n, size, map) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  p.frustumCulled = false; scene.add(p); return p;
}
const SPARK_N = 2400, MOTE_N = 800, GRAIN_N = 1600;
const sparkPts = points(SPARK_N, 0.05, DOT), motePts = points(MOTE_N, 0.035, DOT), grainPts = points(GRAIN_N, 0.035, DOT);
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
const MPU = 1.8 / RIG_H;

// ------------------------------------------------------------------ guion
let EV = null, SH = null, BEATS = [];
const T = { PUNCH: 7.7, DROP: 7.985, HIT: 14.14, BR: 13.81, END: 22, LAST: 14.5 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(BEATS, t, 0.14) : 0);
function keys(K, t) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], smooth((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])));
  return K[K.length - 1][1];
}
let FK = null;
const topFrac = (t) => keys(FK, t);
const levelAt = (t) => HGD.NECK_Y + 0.04 + (HGD.Y1 - HGD.NECK_Y - 0.3) * Math.pow(topFrac(t), 0.75);
function flowAt(t) {
  if (t >= T.LAST) return 0;
  let f = t < EV.look ? 0.013 : 0.006;
  for (const s of EV.swipes) if (t >= s) f += 0.04 * Math.exp(-(t - s) / 0.45);
  if (t >= T.DROP) f = 0.018 + 0.006 * beatPulse(t);
  if (t > T.LAST - 0.4) f *= clamp((T.LAST - t) / 0.4);
  return f;
}
const pileAt = (t) => { const d = 1 - topFrac(Math.min(t, T.DROP)); return (0.12 + 0.75 * Math.pow(d, 0.7)) * (1 - smooth(prog(t, T.DROP + 0.5, T.BR))) + 0.0; };

const mix = mixP;
const P12 = {
  hunch: { lean: 24, head: 16, ua_l: 12, fa_l: 10, ua_r: 60, fa_r: 40, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  lookUp: { lean: 4, head: -32, ua_l: 10, fa_l: 8, ua_r: 20, fa_r: 20, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  glare: { lean: 12, head: 6, ua_l: 14, fa_l: 30, ua_r: 20, fa_r: 30, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  fist: { lean: 16, head: 4, ua_l: 22, fa_l: 60, ua_r: -42, fa_r: 118, th_l: -10, sh_l: 0, th_r: 10, sh_r: -6 },
  open: { lean: -6, head: -12, ua_l: -30, fa_l: 10, ua_r: 40, fa_r: 10, th_l: -8, sh_l: 0, th_r: 8, sh_r: 0 },
  run: { lean: 18, head: -4, ua_l: 20, fa_l: 60, ua_r: -20, fa_r: 60, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  reach: { lean: 6, head: -16, ua_l: 60, fa_l: 30, ua_r: 70, fa_r: 20, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
  throwP: { lean: -2, head: -10, ua_l: 20, fa_l: 30, ua_r: 120, fa_r: 0, th_l: -10, sh_l: 0, th_r: 10, sh_r: 0 },
  tall: { lean: -2, head: -6, ua_l: 14, fa_l: 8, ua_r: -10, fa_r: 8, th_l: -5, sh_l: 0, th_r: 5, sh_r: 0 },
  peace: { lean: -3, head: -10, ua_l: 22, fa_l: 6, ua_r: -18, fa_r: 6, th_l: -6, sh_l: 0, th_r: 6, sh_r: 0 },
};
function walk(base, ph, amp, knee = 1.3) {
  const p = { ...base }, s = Math.sin(ph), c = Math.cos(ph);
  p.th_l = base.th_l + amp * s; p.th_r = base.th_r - amp * s;
  p.sh_l = base.sh_l - amp * knee * Math.max(0, c); p.sh_r = base.sh_r - amp * knee * Math.max(0, -c);
  p.ua_l = base.ua_l - amp * 0.9 * s; p.ua_r = base.ua_r + amp * 0.9 * s;
  return p;
}
const P0 = V3(-0.08, 0, 0.0);
const PB = V3(HG.x - 0.55, HGD.Y0, HG.z + 0.35);
const STREAM_PT = (y = 1.42) => V3(HG.x, y, HG.z);
const scrPt = (lx, ly) => screen.localToWorld(V3(lx, ly, 0.02));
function swipeY(t) {
  let y = -0.28;
  for (const s of EV.swipes) { const u = prog(t, s - 0.12, s + 0.18), back = prog(t, s + 0.2, s + 0.55); if (u > 0 && back < 1) y = lerp(-0.28, 0.3, easeInOut(u)) * (1 - smooth(back)) + -0.28 * smooth(back); }
  return y;
}
// ------------------------------------------------------------------ el héroe
function heroAt(t) {
  const r = { anchor: P0.clone(), facing: 1, pose: { ...P12.hunch }, ik: [], g: 0.3, dark: 1, alpha: 1 };
  if (t < EV.look) {
    r.pose.head = 16 + 2 * Math.sin(t * 1.7);
    r.ik.push({ side: 'r', target: scrPt(-0.2, swipeY(t)), amt: 1 });
  } else if (t < EV.close) {
    const u = smooth(prog(t, EV.look, EV.look + 0.45));
    r.pose = mix(P12.hunch, P12.lookUp, u);
    r.ik.push({ side: 'r', target: scrPt(-0.2, -0.28), amt: 1 - u });
  } else if (t < T.DROP) {
    const back = smooth(prog(t, EV.close, EV.close + 0.35));
    r.pose = mix(P12.lookUp, P12.glare, back);
    const fist = smooth(prog(t, EV.fist, EV.fist + 0.35));
    r.pose = mix(r.pose, P12.fist, fist);
    r.pose.lean += 1.5 * Math.sin(t * 9) * fist;
    const pu = easeIn(prog(t, T.PUNCH - 0.12, T.PUNCH));
    if (pu > 0) { r.pose.lean = lerp(r.pose.lean, 26, pu); r.ik.push({ side: 'r', target: scrPt(0.0, 0.04), amt: pu }); }
    r.g = 0.3 + 1.6 * smooth(prog(t, EV.ignite, EV.fist + 0.3));
  } else if (t < EV.run[0]) {
    const u = easeOut(prog(t, T.DROP, T.DROP + 0.12));
    r.pose = mix(P12.fist, P12.open, u);
    r.g = 2.4;
  } else if (t < EV.run[1]) {                                  // corre hacia el reloj y sube a la base
    const u = prog(t, EV.run[0], EV.run[1]);
    r.anchor = P0.clone().lerp(PB, easeInOut(u)); r.anchor.y = HGD.Y0 * smooth(prog(u, 0.75, 0.95)) + 0.25 * Math.sin(Math.PI * clamp((u - 0.7) / 0.3));
    r.pose = walk(P12.run, Math.PI * (t - EV.run[0]) / 0.17, 32, 1.6);
    if (u > 0.85) r.pose = mix(r.pose, P12.reach, smooth(prog(u, 0.85, 1)));
    r.g = 2.0;
  } else {
    r.anchor = PB.clone();
    const C = SH.catches, B = SH.builds;
    let k = -1; for (let i = 0; i < C.length; i++) if (t >= C[i] - 0.34) k = i;
    r.pose = { ...P12.reach };
    if (k >= 0 && t < B[B.length - 1] + 0.5) {
      const c = C[k], b = B[k];
      const reach = smooth(prog(t, c - 0.34, c - 0.05)), thr = smooth(prog(t, c + 0.1, b)), rel = smooth(prog(t, b + 0.05, b + 0.3));
      const sp = STREAM_PT(1.42 + 0.03 * Math.sin(t * 5));
      const E = BUILD[k].c, hand = sp.clone().lerp(E, 0.22); hand.y = Math.max(hand.y, 1.55);
      r.pose = mix(P12.reach, P12.throwP, thr);
      r.pose = mix(r.pose, P12.reach, rel * 0.6);
      r.ik.push({ side: 'l', target: sp.clone().add(V3(-0.04, -0.03, 0)), amt: reach * (1 - thr) });
      r.ik.push({ side: 'r', target: thr < 1 ? sp.clone().lerp(hand, thr) : hand, amt: Math.max(reach * (1 - rel), 0.0) });
    } else if (k < 0) {
      r.ik.push({ side: 'l', target: STREAM_PT(), amt: 0.5 }); r.ik.push({ side: 'r', target: STREAM_PT(), amt: 0.5 });
    }
    if (t > B[B.length - 1] + 0.3) {                          // termina: erguido y en paz, mirando lo que construyó
      const u = smooth(prog(t, B[B.length - 1] + 0.3, T.HIT + 0.5));
      r.pose = mix(r.pose, P12.peace, u);
    }
    r.g = 2.0 + 0.5 * beatPulse(t) + 0.4 * smooth(prog(t, T.HIT, T.HIT + 1));
  }
  return r;
}
function jointsWorld(h) {
  const J0 = joints(h.pose, 1), f = h.facing;
  const base = h.anchor.clone().add(V3(0, -Math.max(J0.ft_l[1], J0.ft_r[1]) * MPU, 0));
  const out = {};
  for (const k in J0) out[k] = V3(base.x + J0[k][0] * f * MPU, base.y - J0[k][1] * MPU, h.anchor.z);
  return out;
}

// ------------------------------------------------------------------ pantalla (UI de feed infinito)
function scrollOff(t) { let o = t * 18; for (const s of EV.swipes) o += 330 * smooth(prog(t, s - 0.08, s + 0.32)); return o; }
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function heart(g, x, y, s) { g.beginPath(); g.moveTo(x, y + s * 0.35); g.bezierCurveTo(x - s * 1.1, y - s * 0.4, x - s * 0.45, y - s * 1.0, x, y - s * 0.4); g.bezierCurveTo(x + s * 0.45, y - s * 1.0, x + s * 1.1, y - s * 0.4, x, y + s * 0.35); g.closePath(); }
function star(g, x, y, s) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.45 : s; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); }
function drawScreen(t) {
  const g = scrCtx, Wc = SCR.CW, Hc = SCR.CH;
  const bg = g.createLinearGradient(0, 0, 0, Hc); bg.addColorStop(0, '#0a2a5e'); bg.addColorStop(1, '#06163a');
  g.fillStyle = bg; g.fillRect(0, 0, Wc, Hc);
  const off = scrollOff(t), CH = 330;
  for (let i = -1; i < 5; i++) {
    const idx = Math.floor(off / CH) + i, y = i * CH - (off % CH) + 30;
    const r = mulberry32(idx * 31 + 7);
    g.fillStyle = 'rgba(120,180,255,0.10)'; rrect(g, 26, y, Wc - 52, CH - 30, 26); g.fill();
    g.fillStyle = `rgba(${120 + r() * 80},${170 + r() * 60},255,0.55)`; rrect(g, 46, y + 70, Wc - 92, 170, 18); g.fill();
    g.fillStyle = 'rgba(190,220,255,0.75)'; g.beginPath(); g.arc(70, y + 38, 18, 0, 7); g.fill();
    g.fillStyle = 'rgba(190,220,255,0.45)'; g.fillRect(100, y + 28, 140 + r() * 120, 12); g.fillRect(100, y + 46, 80 + r() * 80, 9);
    g.fillStyle = 'rgba(150,200,255,0.8)'; heart(g, 70, y + 268, 16); g.fill(); star(g, 130, y + 266, 15); g.fill();
    g.fillStyle = 'rgba(190,220,255,0.5)'; g.fillRect(160, y + 260, 60, 10);
  }
  g.fillStyle = 'rgba(160,210,255,0.08)'; g.fillRect(0, 0, Wc, Hc);
  // grietas del puñetazo
  if (t >= T.PUNCH) {
    const cx = Wc * 0.5, cy = Hc * 0.47, u = smooth(prog(t, T.PUNCH, T.PUNCH + 0.1)), r = mulberry32(5);
    g.save(); g.strokeStyle = 'rgba(235,245,255,0.95)'; g.lineCap = 'round'; g.shadowColor = 'rgba(160,210,255,1)'; g.shadowBlur = 12;
    for (let k = 0; k < 16; k++) {
      let a = k / 16 * Math.PI * 2 + r() * 0.3, x = cx, y = cy; g.lineWidth = 3 + r() * 3; g.beginPath(); g.moveTo(x, y);
      const n = Math.ceil(7 * u);
      for (let s = 0; s < n; s++) { a += (r() - 0.5) * 0.5; const L = 22 + r() * 40; x += Math.cos(a) * L; y += Math.sin(a) * L; g.lineTo(x, y); }
      g.stroke();
    }
    for (let rr = 40; rr < 200; rr += 55) { g.lineWidth = 2; g.beginPath(); for (let k = 0; k <= 20; k++) { const a = k / 20 * Math.PI * 2, j = rr * (0.85 + 0.3 * r()) * u; k ? g.lineTo(cx + Math.cos(a) * j, cy + Math.sin(a) * j) : g.moveTo(cx + Math.cos(a) * j, cy + Math.sin(a) * j); } g.stroke(); }
    g.restore();
    g.fillStyle = `rgba(255,255,255,${0.5 * Math.exp(-(t - T.PUNCH) / 0.06)})`; g.fillRect(0, 0, Wc, Hc);
  }
  scrTex.needsUpdate = true;
}
// íconos azules que salen del feed y se apagan en 0.5 s
const ICONS = [];
function buildIcons() {
  const r = mulberry32(12);
  for (const s of EV.swipes) for (let k = 0; k < 6; k++) ICONS.push({ t0: s + 0.02 + k * 0.035, lx: (r() - 0.5) * 0.4, ly: -0.1 + r() * 0.45, kind: r() < 0.6 ? 'h' : 's', dx: (r() - 0.5) * 0.25, sz: 0.05 + r() * 0.04 });
}
function drawIcons(t) {
  for (const ic of ICONS) {
    const u = (t - ic.t0) / 0.5; if (u < 0 || u > 1) continue;
    const p0 = screen.localToWorld(V3(ic.lx + ic.dx * u, ic.ly + 0.32 * easeOut(u), 0.06 + 0.25 * u)), p = S(p0);
    const pm = Math.abs(S(p0.clone().add(V3(0, 1, 0)))[1] - p[1]);
    const a = u < 0.15 ? u / 0.15 : Math.pow(1 - (u - 0.15) / 0.85, 1.4), s = ic.sz * pm * (0.8 + 0.5 * easeOut(u));
    ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = 'rgba(80,160,255,1)'; ctx.shadowBlur = 18;
    ctx.fillStyle = u < 0.55 ? '#7cc0ff' : `rgb(${lerp(124, 40, (u - 0.55) / 0.45)},${lerp(192, 70, (u - 0.55) / 0.45)},${lerp(255, 120, (u - 0.55) / 0.45)})`;
    ic.kind === 'h' ? heart(ctx, p[0], p[1], s) : star(ctx, p[0], p[1], s); ctx.fill(); ctx.restore();
  }
}

// ------------------------------------------------------------------ cámara
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
function blendShot(a, b, u) { return { pos: a.pos.clone().lerp(b.pos, u), tgt: a.tgt.clone().lerp(b.tgt, u), fov: lerp(a.fov, b.fov, u) }; }
function heroC(t) { const s = V3(0, 0, 0), n = 6; for (let i = 0; i < n; i++) s.add(heroAt(Math.max(0, t - 0.4 * i / n)).anchor); return s.multiplyScalar(1 / n); }
function shotE(t) { const u = prog(t, EV.run[1] - 0.3, T.BR); return { pos: V3(HG.x - 1.4 + 0.5 * u, 2.3 + 0.3 * u, HG.z + 7.0 - 0.5 * u), tgt: V3(HG.x + 1.15, 1.6, HG.z - 1.0), fov: 56 }; }
function shotG(t) { const u = easeInOut(prog(t, T.HIT, T.END)); return { pos: V3(HG.x - 0.9 - 1.4 * u, 2.4 + 4.0 * u, HG.z + 7.4 + 7.0 * u), tgt: V3(HG.x + 1.0, 1.8 + 0.6 * u, HG.z - 2.0), fov: 52 + 4 * u }; }
function camAt(t) {
  let c;
  if (t < EV.look) { const u = t / EV.look; c = { pos: V3(0.35 + 0.1 * u, 1.75, 6.0 - 0.7 * u), tgt: V3(1.2, 2.05, -1.4), fov: 50 }; }
  else if (t < EV.close) { const u = prog(t, EV.look, EV.close); c = { pos: V3(-1.5, 1.0, 3.3 + 0.2 * u), tgt: V3(HG.x - 0.3, 2.75 + 0.1 * u, HG.z), fov: 46 }; }
  else if (t < T.DROP) { const u = prog(t, EV.close, T.DROP); c = { pos: V3(0.3, 1.55, 3.1 - 0.35 * u), tgt: V3(0.4, 1.42, 0), fov: 44 }; }
  else if (t < EV.run[1] - 0.3) { const h = heroC(t); c = { pos: V3(h.x - 0.2, 1.95, h.z + 5.8), tgt: V3(h.x + 1.0, 1.7, h.z - 1.6), fov: 54 }; }
  else if (t < T.HIT) { c = shotE(t); if (t > T.BR) { const u = prog(t, T.BR, T.HIT); c.pos.addScaledVector(c.tgt.clone().sub(c.pos).normalize(), 0.25 * easeIn(u)); } }
  else c = shotG(t);
  c = { pos: c.pos.clone(), tgt: c.tgt.clone(), fov: c.fov };
  c.pos.x += n1(t) * 0.06; c.pos.y += n2(t) * 0.05;
  for (const [t0, a] of [[T.PUNCH, 0.05], [T.DROP, 0.12]]) if (t >= t0 && t < t0 + 0.6) { const s = Math.exp(-(t - t0) / 0.13) * a; c.pos.x += Math.sin(t * 91) * s; c.pos.y += Math.cos(t * 77) * s; }
  const punch = 0.012 * beatPulse(t) + 0.04 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.2) : 0);
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}

// ------------------------------------------------------------------ partículas
let SPB = [], SPK = [], FLY = [];
function buildSparks() {
  const r = mulberry32(2030); SPK = [];
  for (const b of SPB) for (let i = 0; i < b.n && SPK.length < SPARK_N; i++) {
    const a = r() * Math.PI * 2, el = (r() - 0.3) * Math.PI * 0.9, sp = b.sp * (0.35 + r() * 0.9);
    const off = b.rad ? V3(Math.cos(a) * b.rad * r(), (r() - 0.5) * (b.hy || 0), Math.sin(a) * b.rad * r()) : V3(0, 0, 0);
    SPK.push({ b, off, vx: Math.cos(a) * Math.cos(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp * 0.7, vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
}
function particlesAt(t, C, kp) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt = s ? t - s.b.t : -1;
    if (!s || !(dt >= 0 && dt < s.life)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    pa.setXYZ(i, s.b.pos.x + s.off.x + s.vx * dt, s.b.pos.y + s.off.y + s.vy * dt - (s.b.grav ?? 2.5) * dt * dt, s.b.pos.z + s.off.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * (s.b.g ?? 1.6), cc = s.b.col;
    ca.setXYZ(i, v * cc[0], v * cc[1], v * cc[2]);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  // granos: chorro + puñados que vuelan hacia la obra
  const ga = grainPts.geometry.attributes.position, gc = grainPts.geometry.attributes.color;
  const f = flowAt(t), lvlTop = HGD.NECK_Y, bottom = HGD.Y0 + pileAt(t), r = mulberry32(77);
  let j = 0;
  for (; j < 500; j++) {
    const ph = r(), sp = 2.6 + r() * 1.2, len = lvlTop - bottom, y = lvlTop - ((t * sp + ph * 7) % 1) * len;
    const on = f > 0.002 && r() < clamp(f / 0.02) ? 1 : 0;
    ga.setXYZ(j, HG.x + (r() - 0.5) * f * 2.4, y, HG.z + (r() - 0.5) * f * 2.4);
    const v = on * (0.5 + r() * 0.6) * 1.3; gc.setXYZ(j, v, v * 0.7, v * 0.3);
  }
  for (const F of FLY) for (let q = 0; q < F.n && j < GRAIN_N; q++, j++) {
    const jt = r() * 0.12, u = prog(t, F.t0 + jt, F.t1 + jt * 0.5);
    if (u <= 0 || u >= 1) { ga.setXYZ(j, 0, -999, 0); gc.setXYZ(j, 0, 0, 0); r(); r(); r(); continue; }
    const e = easeInOut(u), m = F.src.clone().lerp(F.dst, 0.5).add(V3(0, F.arc, 0));
    const p = F.src.clone().multiplyScalar((1 - e) ** 2).add(m.multiplyScalar(2 * e * (1 - e))).add(F.dst.clone().multiplyScalar(e * e));
    const sprd = 0.25 * Math.sin(Math.PI * e) + 0.05;
    p.add(V3((r() - 0.5) * sprd, (r() - 0.5) * sprd, (r() - 0.5) * sprd));
    ga.setXYZ(j, p.x, p.y, p.z); const v = 1.4 * (0.6 + 0.6 * Math.sin(Math.PI * u)); gc.setXYZ(j, v, v * 0.72, v * 0.32);
  }
  for (; j < GRAIN_N; j++) { ga.setXYZ(j, 0, -999, 0); gc.setXYZ(j, 0, 0, 0); }
  ga.needsUpdate = true; gc.needsUpdate = true;
  const on = 0.35 + 0.65 * smooth(prog(t, T.DROP, T.DROP + 1.0));
  const ma = motePts.geometry.attributes.position, mc = motePts.geometry.attributes.color, warm = smooth(prog(t, T.DROP, T.DROP + 0.5));
  for (let i = 0; i < MOTE_N; i++) {
    const m = motes[i];
    ma.setXYZ(i, C.x - 5 + m.x * 10 + Math.sin(t * 0.3 * m.sp + m.ph) * 0.2, 0.1 + m.y * 5 + ((t * 0.05 * m.sp) % 1) * 0.4, C.z - 4 + m.z * 7);
    const v = on * (0.2 + 0.8 * m.sz) * (0.5 + 0.5 * Math.sin(t * 2 * m.sp + m.ph)) * (1 + 0.6 * kp) * 0.6;
    mc.setXYZ(i, v * lerp(0.5, 1, warm), v * lerp(0.6, 0.72, warm), v * lerp(0.9, 0.36, warm));
  }
  ma.needsUpdate = true; mc.needsUpdate = true;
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
  if (p[2] > 1 || p[2] < -1) return null;
  const ik = act.ik.map((q) => ({ side: q.side, amt: q.amt ?? 1, target: S(q.target) }));
  const J = drawStick(p, k, act.pose, { seed: seed + fr * 7, anchorHip: false, facing: act.facing, ik, cracks: act.g, dark: act.dark, alpha: act.alpha, ...style });
  J.k = k; return J;
}

// ------------------------------------------------------------------ render
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t);
  const c = camAt(t);
  camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld();
  sky.position.copy(camera.position);
  const warm = smooth(prog(t, T.DROP, T.DROP + 0.6)), dawn = smooth(prog(t, T.HIT - 0.2, T.HIT + 3.0));
  const df = t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.25) : 0;
  // ---- cielo, niebla y luz
  skyMat.uniforms.uTop.value.copy(col('#030305').lerp(col('#0b0807'), warm).lerp(col('#1a1424'), dawn));
  skyMat.uniforms.uHor.value.copy(col('#07080c').lerp(col('#1e130a'), warm).lerp(col('#ff8a35'), dawn));
  skyMat.uniforms.uSunAmt.value = 0.7 * dawn;
  scene.fog = new THREE.FogExp2(col('#06070b').lerp(col('#160e08'), warm).lerp(col('#4a2c1a'), dawn), lerp(lerp(0.07, 0.05, warm), 0.014, dawn));
  hemi.color.copy(col('#4a5670').lerp(col('#a07a50'), warm)); hemi.intensity = 0.35 + 0.25 * warm + 0.3 * dawn;
  const scrOn = t < T.DROP ? 1 : 0;
  scrL.intensity = scrOn * (5 + 1.5 * Math.sin(t * 2.0) + (t >= T.PUNCH ? 8 * Math.exp(-(t - T.PUNCH) / 0.08) : 0)) + 14 * df * 0.3;
  scrL.color.copy(col('#4a9cff'));
  sandL.intensity = 3 + 2 * warm + 2 * kp;
  amberL.intensity = 30 * warm + 60 * df + 20 * dawn;
  sunL.intensity = 2.2 * dawn;
  spot.color.copy(col('#cfe0ff').lerp(col('#ffd39a'), warm)); spot.intensity = (50 + 40 * warm + 80 * df) * (1 - 0.6 * dawn);
  spotCone.material.uniforms.uCol.value.copy(col('#aac4f0').lerp(col('#ffc57a'), warm)); spotCone.material.uniforms.uOp.value = (0.16 + 0.12 * warm + 0.2 * df) * (1 - 0.85 * dawn);
  renderer.toneMappingExposure = 1.0 + 0.45 * df;
  // ---- reloj de arena
  setTopSand(levelAt(t)); setPile(Math.max(0.0, pileAt(t)));
  const f = flowAt(t), py = HGD.Y0 + pileAt(t);
  stream.visible = f > 0.0015; stream.scale.set(f, HGD.NECK_Y - py, f); stream.position.y = (HGD.NECK_Y + py) / 2;
  stream.material.color.copy(col('#ffc35c').multiplyScalar(1.1 + 0.6 * kp));
  sandMat.emissiveIntensity = 0.5 + 0.5 * warm + 0.5 * dawn;
  for (const m of [HGP.top, HGP.bot]) m.material.uniforms.uW.value = warm;
  HGP.top.material.uniforms.uOp.value = 1 + 0.3 * dawn;
  HGP.bot.material.uniforms.uOp.value = 1 - smooth(prog(t, T.DROP, T.DROP + 0.35));
  HGP.bot.visible = HGP.bot.material.uniforms.uOp.value > 0.01;
  // ---- pantalla y fragmentos
  screen.visible = scrGlow.visible = t < T.DROP;
  if (screen.visible) { drawScreen(t); scrGlow.material.opacity = 0.45 + 0.1 * Math.sin(t * 2) + (t >= T.PUNCH ? 0.5 * Math.exp(-(t - T.PUNCH) / 0.1) : 0); }
  for (const s of SHARDS) {
    const u = s.userData, dt = t - T.DROP;
    if (dt < 0 || dt > u.life) { s.visible = false; continue; }
    s.visible = true;
    const p = screen.localToWorld(V3(u.lx, u.ly, 0)); p.addScaledVector(u.v, dt * (1 - 0.35 * dt)); p.y -= 1.2 * dt * dt;
    s.position.copy(p); s.rotation.set(u.w.x * dt, u.w.y * dt, u.w.z * dt);
    s.material.opacity = Math.pow(1 - dt / u.life, 1.2);
    s.material.color.copy(col('#5aa8ff').lerp(col('#ffc66a'), smooth(prog(dt, 0.1, 0.5)) * (u.gold > 0.4 ? 1 : 0.3)));
  }
  // ---- la obra de oro
  BUILD.forEach((b, i) => {
    const bt = SH.builds[i], e = prog(t, bt - 0.04, bt + 0.3);
    b.g.visible = e > 0;
    if (!b.g.visible) return;
    const glow = 1.1 + 3.0 * Math.exp(-Math.max(0, t - bt) / 0.18) + 0.6 * kp + 0.5 * dawn;
    if (b.kind === 'block') {
      const s = e < 1 ? Math.max(0.001, 1 + 2.7 * Math.pow(e - 1, 3) + 1.7 * Math.pow(e - 1, 2)) : 1;
      b.g.scale.set(s, s, s); b.m.material.emissiveIntensity = glow; b.e.material.opacity = 0.5 + 0.5 * Math.min(1, glow - 1);
    } else {
      for (const m of b.parts) { const n = m.geometry.index.count; m.geometry.setDrawRange(0, Math.floor(n * easeOut(e) / 6) * 6); m.material.emissiveIntensity = glow; }
    }
  });
  // ---- venas de oro en el suelo
  const veinR = t < T.DROP ? 0 : lerp(0, 2.2, easeOut(prog(t, T.DROP, T.DROP + 0.8))) + 0.75 * SH.builds.filter((b) => t >= b).length + 34 * easeIn(prog(t, T.HIT, T.HIT + 4.5));
  veinMat.uniforms.uR.value = veinR; veinMat.uniforms.uOp.value = smooth(prog(t, T.DROP, T.DROP + 0.2)) * (0.9 + 0.5 * kp + 0.6 * dawn); veinMat.uniforms.uT.value = t;
  veinMat.uniforms.uC.value.set(lerp(P0.x, HG.x, smooth(prog(t, T.DROP, EV.run[1]))), lerp(P0.z, HG.z, smooth(prog(t, T.DROP, EV.run[1]))));
  // ---- héroe
  const hero = heroAt(tq);
  const Jw = jointsWorld(hero);
  heroL.position.copy(Jw.sh.clone().lerp(Jw.hip, 0.3)).add(V3(0, 0, 0.4)); heroL.intensity = 1.0 * hero.g;
  particlesAt(t, c.tgt, kp);
  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  if (t < T.DROP) drawIcons(t);
  const Jh = drawActor(hero, fr, 1, {});
  if (Jh) {
    const ch = S(Jw.sh.clone().lerp(Jw.hip, 0.3));
    halo(ch[0], ch[1], 120 * Jh.k, '255,175,70', Math.min(0.6, 0.05 + 0.13 * hero.g));
    if (t < T.DROP) halo(Jh.head[0] + 40 * Jh.k, Jh.head[1], 150 * Jh.k, '70,140,255', 0.35 * scrOn);   // luz azul en la cara
  }
  if (t >= T.PUNCH && t < T.DROP + 0.4) { const p = S(scrPt(0, 0.04)); halo(p[0], p[1], 420, t < T.DROP ? '170,210,255' : '255,210,140', 0.9 * Math.exp(-(t - (t < T.DROP ? T.PUNCH : T.DROP)) / 0.12)); }
  // destello en cada pieza que se solidifica
  BUILD.forEach((b, i) => { const bt = SH.builds[i]; if (t >= bt && t < bt + 0.5) { const p = S(b.c); halo(p[0], p[1], 260, '255,205,120', 0.8 * Math.exp(-(t - bt) / 0.12)); } });

  // ---- grading
  ctx.globalCompositeOperation = 'multiply';
  const gc = [lerp(150, 255, warm), lerp(172, 234, warm), lerp(214, 204, warm)].map(Math.round);
  ctx.fillStyle = `rgb(${gc.join(',')})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  if (df > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,185,95,${0.5 * df})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  for (const tc of [EV.look, EV.close]) if (Math.abs(t - tc) < 0.04) { ctx.fillStyle = `rgba(0,0,0,${0.85 * (1 - Math.abs(t - tc) / 0.04)})`; ctx.fillRect(0, 0, W, H); }
  vignette(lerp(0.75, 0.45, warm));

  // ---- textos
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, `rgba(4,3,3,${0.45 * a})`); g.addColorStop(0.75, `rgba(4,3,3,${0.45 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.5)), 1 - smooth(prog(t, 4.55, 4.8)));
  band(230, 340, aIntro);
  caption('NO ESTÁS PERDIENDO DINERO.', 300, aIntro, '#e6eefb', 56);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  band(250, 430, smooth(prog(t, SH.txt1 - 0.1, SH.txt1 + 0.1)));
  caption('NO PUEDES DETENER EL TIEMPO.', 318, smooth(prog(t, SH.txt1, SH.txt1 + 0.12)), '#f4e7cf', 58, pop(SH.txt1));
  band(420, 530, smooth(prog(t, SH.txt2 - 0.1, SH.txt2 + 0.1)));
  caption('PERO SÍ ELEGIR', 402, smooth(prog(t, SH.txt2, SH.txt2 + 0.12)), '#ffcf73', 60, pop(SH.txt2));
  caption('EN QUÉ SE CONVIERTE.', 474, smooth(prog(t, SH.txt2, SH.txt2 + 0.12)), '#ffcf73', 60, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop; T.PUNCH = SH.pre; T.HIT = SH.breath[1]; T.BR = SH.breath[0]; T.LAST = SH.last_grain;
  BEATS = SH.grid.slice();
  FK = [[0, 0.96], [1.4, 0.92], [1.95, 0.7], [2.7, 0.67], [3.25, 0.44], [3.9, 0.41], [4.5, 0.18], [5.0, 0.12], [7.0, 0.07], [T.DROP, 0.065], [T.BR, 0.025], [T.HIT, 0.012], [T.LAST, 0]];
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  buildIcons();
  const GOLD = [1.0, 0.68, 0.3], BLUE = [0.4, 0.65, 1.0];
  SPB = [];
  SPB.push({ t: T.PUNCH, pos: screen.position.clone(), n: 160, sp: 1.6, up: 0.4, life: 0.6, g: 1.4, col: BLUE, grav: 1 });
  SPB.push({ t: T.DROP, pos: screen.position.clone(), n: 420, sp: 3.0, up: 0.6, life: 1.2, g: 1.8, col: GOLD, grav: 1.5 });
  SPB.push({ t: T.DROP, pos: HG.clone().add(V3(0, 1.25, 0)), n: 500, sp: 0.6, up: 0.4, life: 1.4, g: 1.6, col: GOLD, grav: 0.8, rad: 0.95, hy: 1.6 });
  FLY = [];
  SH.catches.forEach((cT, i) => {
    const b = SH.builds[i], h = heroAt(cT + 0.08); const Jh = jointsWorld(h);
    const src = STREAM_PT(1.45), dst = BUILD[i].c.clone();
    FLY.push({ t0: cT + 0.02, t1: b, src, dst, arc: 0.6 + 0.25 * i, n: 110 });
    SPB.push({ t: b, pos: dst, n: 130, sp: 1.4, up: 0.6, life: 0.9, g: 1.8, col: GOLD, grav: 1.2 });
  });
  SPB.push({ t: T.HIT, pos: HG.clone().add(V3(0, 0.5, 0)), n: 300, sp: 2.2, up: 1.4, life: 2.0, g: 1.2, col: GOLD, grav: 0.4 });
  buildSparks();
  return { SH, beats: BEATS.length };
};
window.__ready = true;
