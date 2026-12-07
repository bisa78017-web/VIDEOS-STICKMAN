// S2 E02 (ES) - "LA JAULA DE ORO" (ESTATUS vs LIBERTAD) - temporada 2, 100% original
// Salón monumental en penumbra azul fría. ESTATUS corre escaleras arriba tras un trofeo flotante; LIBERTAD (kintsugi)
// camina sereno por un pasillo lateral con una chispa dorada en la mano. ESTATUS abraza el trofeo y en el drop
// (CLANG) cae una jaula de oro frío que lo encierra. LIBERTAD gira su mano en una puerta sencilla que se abre a un
// amanecer ámbar infinito. Cierre: la jaula brillante sola vs. él caminando libre hacia el horizonte.
// Three.js (salón, escalinata, trofeo, jaula, puerta, exterior, partículas, 30 fps) + stickmen 2D de tinta (12 fps) en planos 3D.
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
// mármol frío (vetas)
function marbleCanvas(seed, base, vein, size = 512) {
  const r = mulberry32(seed), c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, size, size);
  g.strokeStyle = vein; g.lineCap = 'round';
  for (let k = 0; k < 18; k++) {
    let x = r() * size, y = r() * size, a = r() * 6; g.lineWidth = 0.6 + r() * 1.8; g.globalAlpha = 0.25 + r() * 0.4; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 40; s++) { a += (r() - 0.5) * 0.6; x += Math.cos(a) * 12; y += Math.sin(a) * 12; g.lineTo(x, y); }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ------------------------------------------------------------------ geografía
const END_Z = -11;                                         // muro del fondo
const DOOR = { x: 1.95, w: 2.1, h: 3.0 };                 // puerta doble del pasillo derecho
const PED = V3(-2.0, 1.6, -8.2);                           // centro de la plataforma del trofeo (y = altura del piso)
const CAGE_R = 1.15, CAGE_H = 3.1;
const LANE_L = -1.55, LANE_R = 1.95;
scene.background = col('#020307');

// suelo de mármol oscuro (salón) y del pasillo
const floorMat = new THREE.MeshStandardMaterial({ map: marbleCanvas(3, '#2c3648', '#8fa2c4'), color: col('#8c97ad'), roughness: 0.22, metalness: 0.55 });
floorMat.map.repeat.set(6, 6);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 24), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 1); scene.add(floor);
const stoneMat = new THREE.MeshStandardMaterial({ map: grainCanvas(4, [92, 98, 116]), color: col('#8a93a8'), roughness: 0.8, metalness: 0.1 });
stoneMat.map.repeat.set(4, 4);
// pasillo derecho: piso de piedra sencilla, ligeramente elevado, y muro bajo que separa los carriles
const lane = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 12.5), new THREE.MeshStandardMaterial({ map: grainCanvas(6, [44, 40, 38]), color: col('#8a8078'), roughness: 0.9 }));
lane.position.set(LANE_R, 0.03, -4.75); scene.add(lane);
const divider = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.0, 11.2), stoneMat); divider.position.set(0.5, 0.5, -5.4); scene.add(divider);
// muros
function wallBox(x0, x1, y0, y1, z, d = 0.6, mat = stoneMat) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, d), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z - d / 2); scene.add(m); return m; }
const WALL_TOP = 11;
wallBox(-5.2, DOOR.x - DOOR.w / 2, 0, WALL_TOP, END_Z);
wallBox(DOOR.x + DOOR.w / 2, 5.2, 0, WALL_TOP, END_Z);
wallBox(DOOR.x - DOOR.w / 2, DOOR.x + DOOR.w / 2, DOOR.h, WALL_TOP, END_Z);
for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, WALL_TOP, 24), stoneMat); m.position.set(sx * 5.5, WALL_TOP / 2, 1); scene.add(m); }
// columnas monumentales
const colMat = new THREE.MeshStandardMaterial({ map: marbleCanvas(9, '#242b3a', '#8fa0c0'), color: col('#9aa6c0'), roughness: 0.3, metalness: 0.4 });
for (const sx of [-4.4, 4.4]) for (let z = 3; z > END_Z; z -= 2.6) {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, WALL_TOP, 24), colMat); c.position.set(sx, WALL_TOP / 2, z); scene.add(c);
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, 1.0), colMat); b.position.set(sx, 0.15, z); scene.add(b);
}
// escalinata fría + plataforma + pedestal lujoso
const stepMat = new THREE.MeshStandardMaterial({ map: marbleCanvas(12, '#2a3242', '#b8c6e0'), color: col('#a8b4cc'), roughness: 0.2, metalness: 0.45 });
const STEPS = 8, STEP_D = 0.3, STEP_H = PED.y / STEPS, STAIR_Z0 = -5.0;
for (let i = 0; i < STEPS; i++) {
  const s = new THREE.Mesh(new THREE.BoxGeometry(2.8, STEP_H * (i + 1), STEP_D), stepMat);
  s.position.set(PED.x, STEP_H * (i + 1) / 2, STAIR_Z0 - STEP_D * (i + 0.5)); scene.add(s);
}
const PLAT_Z0 = STAIR_Z0 - STEP_D * STEPS;                  // borde frontal de la plataforma
const plat = new THREE.Mesh(new THREE.BoxGeometry(2.8, PED.y, 2.4), stepMat); plat.position.set(PED.x, PED.y / 2, PLAT_Z0 - 1.2); scene.add(plat);
const goldTrim = new THREE.MeshStandardMaterial({ color: col('#d9ae5a'), emissive: col('#6a4a12'), emissiveIntensity: 0.4, roughness: 0.25, metalness: 0.95 });
const pedestal = new THREE.Group(); pedestal.position.set(PED.x, PED.y, PED.z); scene.add(pedestal);
{
  const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.85, 32), stepMat); p1.position.y = 0.425; pedestal.add(p1);
  for (const y of [0.04, 0.83]) { const r = new THREE.Mesh(new THREE.TorusGeometry(y < 0.5 ? 0.43 : 0.36, 0.03, 8, 48), goldTrim); r.rotation.x = Math.PI / 2; r.position.y = y; pedestal.add(r); }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.08, 32), goldTrim); cap.position.y = 0.89; pedestal.add(cap);
}
// alfombra azul en la escalinata (lujo frío)
const carpet = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1), new THREE.MeshStandardMaterial({ color: col('#1a3d8a'), roughness: 0.8 }));
carpet.visible = false;

// ------------------------------------------------------------------ el trofeo (oro frío, flota)
const trophyMat = new THREE.MeshStandardMaterial({ color: col('#e8bd62'), emissive: col('#8a6a2a'), emissiveIntensity: 0.55, roughness: 0.18, metalness: 1.0 });
const trophy = new THREE.Group(); scene.add(trophy);
{
  const prof = [[0.0, 0], [0.2, 0], [0.2, 0.06], [0.08, 0.1], [0.06, 0.28], [0.1, 0.32], [0.3, 0.5], [0.36, 0.78], [0.38, 0.86], [0.34, 0.86], [0.31, 0.78]].map(([x, y]) => new THREE.Vector2(x, y));
  const cup = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), trophyMat); cup.position.y = -0.43; trophy.add(cup);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 10, 32, Math.PI * 1.2), trophyMat); h.position.set(s * 0.36, 0.13, 0); h.rotation.z = s > 0 ? -Math.PI * 0.6 : Math.PI * 1.6; trophy.add(h); }
  // corona sobre la copa
  const crown = new THREE.Group(); crown.position.y = 0.48; trophy.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 32, 1, true), trophyMat); crown.add(band);
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, sp = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 8), trophyMat); sp.position.set(Math.cos(a) * 0.2, 0.11, Math.sin(a) * 0.2); crown.add(sp);
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshBasicMaterial({ color: col('#7fc4ff'), toneMapped: false })); gem.position.set(Math.cos(a) * 0.205, 0.0, Math.sin(a) * 0.205); crown.add(gem); }
}
const trophyGlow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: SOFT, color: col('#ffcf7a'), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
scene.add(trophyGlow);

// ------------------------------------------------------------------ la jaula de oro (frío)
const cageMat = new THREE.MeshStandardMaterial({ color: col('#e0b25a'), emissive: col('#5a3e10'), emissiveIntensity: 0.5, roughness: 0.22, metalness: 1.0 });
const cage = new THREE.Group(); scene.add(cage);
{
  const NB = 22;
  for (let i = 0; i < NB; i++) {
    const a = i / NB * Math.PI * 2, b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, CAGE_H, 10), cageMat);
    b.position.set(Math.cos(a) * CAGE_R, CAGE_H / 2, Math.sin(a) * CAGE_R); cage.add(b);
  }
  for (const y of [0.04, 1.0, CAGE_H]) { const r = new THREE.Mesh(new THREE.TorusGeometry(CAGE_R, y < 0.1 ? 0.07 : 0.045, 10, 72), cageMat); r.rotation.x = Math.PI / 2; r.position.y = y; cage.add(r); }
  for (let i = 0; i < 8; i++) {                                  // cúpula de arcos
    const a = i / 8 * Math.PI, pts = [];
    for (let k = 0; k <= 24; k++) { const u = k / 24 * Math.PI; pts.push(V3(Math.cos(u) * CAGE_R * Math.cos(a), CAGE_H + Math.sin(u) * 0.95, Math.cos(u) * CAGE_R * Math.sin(a))); }
    cage.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.04, 8, false), cageMat));
  }
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), cageMat); top.position.y = CAGE_H + 0.95; cage.add(top);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 24), cageMat); hook.position.y = CAGE_H + 1.15; cage.add(hook);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 12, 6), cageMat); chain.position.y = CAGE_H + 7.2; cage.add(chain);
}
cage.position.set(PED.x, PED.y + 14, PED.z);

// ------------------------------------------------------------------ puerta doble sencilla (madera oscura + hierro)
const woodMat = new THREE.MeshStandardMaterial({ map: grainCanvas(14, [52, 36, 26], 256, 40), color: col('#8a6a52'), roughness: 0.85 });
const ironMat = new THREE.MeshStandardMaterial({ color: col('#2a2c30'), roughness: 0.5, metalness: 0.8 });
const leaves = [];
for (const s of [-1, 1]) {
  const pivot = new THREE.Group(); pivot.position.set(DOOR.x + s * DOOR.w / 2, 0, END_Z - 0.12); scene.add(pivot);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(DOOR.w / 2 - 0.02, DOOR.h - 0.02, 0.12), woodMat); leaf.position.set(-s * (DOOR.w / 4), DOOR.h / 2, 0); pivot.add(leaf);
  for (const y of [0.5, 2.4]) { const b = new THREE.Mesh(new THREE.BoxGeometry(DOOR.w / 2 - 0.1, 0.08, 0.14), ironMat); b.position.set(-s * (DOOR.w / 4), y, 0); pivot.add(b); }
  leaves.push({ pivot, s });
}
const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), new THREE.MeshStandardMaterial({ color: col('#b88a3c'), roughness: 0.3, metalness: 0.9 }));
lock.rotation.x = Math.PI / 2; lock.position.set(DOOR.x, 1.2, END_Z + 0.0); scene.add(lock);
const frameMat = new THREE.MeshStandardMaterial({ color: col('#3a332e'), roughness: 0.8 });
for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.16, DOOR.h + 0.16, 0.7), frameMat); f.position.set(DOOR.x + s * (DOOR.w / 2 + 0.08), DOOR.h / 2, END_Z - 0.3); scene.add(f); }
{ const f = new THREE.Mesh(new THREE.BoxGeometry(DOOR.w + 0.32, 0.16, 0.7), frameMat); f.position.set(DOOR.x, DOOR.h + 0.08, END_Z - 0.3); scene.add(f); }

// ------------------------------------------------------------------ el exterior (amanecer ámbar infinito, solo se ve por la puerta)
const outGround = new THREE.Mesh(new THREE.PlaneGeometry(300, 200), new THREE.MeshStandardMaterial({ map: grainCanvas(15, [120, 84, 52]), color: col('#d29a62'), roughness: 0.9, fog: false }));
outGround.material.map.repeat.set(80, 60);
outGround.rotation.x = -Math.PI / 2; outGround.position.set(0, -0.005, END_Z - 100.4); scene.add(outGround);
const dawnMat = new THREE.ShaderMaterial({
  uniforms: { uSun: { value: V3(0.0, 0.03, -1).normalize() }, uAmt: { value: 1 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uSun; uniform float uAmt; varying vec3 vD;
    void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0);
      vec3 c = mix(vec3(1.0, 0.56, 0.22), vec3(0.20, 0.14, 0.24), pow(h, 0.45));
      float s = max(dot(d, uSun), 0.0);
      c += vec3(1.0, 0.66, 0.3) * (smoothstep(0.9975, 0.9985, s) * 1.3 + pow(s, 40.0) * 0.7 + pow(s, 6.0) * 0.18);
      gl_FragColor = vec4(c * uAmt, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const dawn = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), dawnMat);
dawn.position.set(DOOR.x, 0, END_Z - 2); dawn.renderOrder = -5; scene.add(dawn);
const hillsOut = (() => {
  const pos = [], N = 120;
  for (let i = 0; i <= N; i++) { const x = -150 + 300 * i / N, h = 3 + 4 * Math.abs(Math.sin(i * 0.13 + 0.4)) + 2 * Math.sin(i * 0.41) ** 2; pos.push(x, 0, END_Z - 90, x, h, END_Z - 90); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const idx = []; for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col('#7a4a32'), side: THREE.DoubleSide, fog: false })); scene.add(m); return m;
})();
// haz de luz cálida que entra por la puerta
const beamMat = new THREE.ShaderMaterial({
  uniforms: { uOp: { value: 0 } },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform float uOp; varying vec2 vU; void main(){ float a = uOp * pow(1.0 - vU.y, 1.2) * smoothstep(0.0, 0.25, vU.x) * smoothstep(1.0, 0.75, vU.x); gl_FragColor = vec4(vec3(1.0, 0.66, 0.3) * a, a); }',
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
});
const beam = new THREE.Mesh(new THREE.PlaneGeometry(DOOR.w * 1.1, 7.5), beamMat);
beam.rotation.x = -Math.PI / 2; beam.position.set(DOOR.x, 0.07, END_Z + 3.7); beam.renderOrder = 3; scene.add(beam);
beam.geometry.rotateZ(Math.PI); beam.geometry.attributes.uv.needsUpdate = true;

// ------------------------------------------------------------------ haces de luna desde ventanas altas
const shaftMat = (op) => new THREE.ShaderMaterial({
  uniforms: { uOp: { value: op }, uCol: { value: col('#6f9ad8') } },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform float uOp; uniform vec3 uCol; varying vec2 vU; void main(){ float a = uOp * pow(vU.y, 0.8) * (0.25 + 0.75 * vU.y) * smoothstep(0.0, 0.3, vU.x) * smoothstep(1.0, 0.7, vU.x); gl_FragColor = vec4(uCol * a, a); }',
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
});
const SHAFTS = [];
for (const [x, z] of [[-3.2, -1.5], [-3.0, -6.5], [3.4, -3.5]]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 13), shaftMat(0.16)); m.position.set(x, 6.0, z); m.rotation.set(0, 0.5, x < 0 ? 0.35 : -0.35); scene.add(m); SHAFTS.push(m);
}

// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#6a80b0'), col('#0a0c14'), 1.1); scene.add(hemi);
const moon = new THREE.DirectionalLight(col('#9cc0ff'), 2.0); moon.position.set(-5, 10, 4); scene.add(moon);
const trophyL = new THREE.SpotLight(col('#ffe0a8'), 40, 14, 0.42, 0.6, 1.2); trophyL.position.set(PED.x, 9, PED.z + 1.5); trophyL.target.position.set(PED.x, PED.y + 1.0, PED.z); scene.add(trophyL); scene.add(trophyL.target);
const cageL = new THREE.PointLight(col('#ffc66a'), 0, 6, 1.5); cageL.position.set(PED.x, PED.y + 1.8, PED.z + 0.6); scene.add(cageL);
const coldL = new THREE.PointLight(col('#5a8cff'), 6, 9, 1.5); coldL.position.set(PED.x + 0.6, PED.y + 3.5, PED.z + 2.5); scene.add(coldL);
const sparkL = new THREE.PointLight(col('#ffb44a'), 2, 2.2, 1.6); scene.add(sparkL);
const doorLamp = new THREE.PointLight(col('#7aa8ff'), 9, 6, 1.4); doorLamp.position.set(DOOR.x - 0.6, 3.6, END_Z + 1.4); scene.add(doorLamp);
const doorL = new THREE.PointLight(col('#ffa24a'), 0, 12, 1.3); doorL.position.set(DOOR.x, 2.0, END_Z + 0.8); scene.add(doorL);
const outSun = new THREE.DirectionalLight(col('#ffb070'), 2.0); outSun.position.set(DOOR.x, 3, END_Z - 40); outSun.target.position.set(DOOR.x, 0, END_Z - 3); scene.add(outSun); scene.add(outSun.target);

// ------------------------------------------------------------------ partículas
function points(n, size, map, blending = THREE.AdditiveBlending) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending, depthWrite: false, toneMapped: false, fog: false }));
  p.frustumCulled = false; p.renderOrder = 6; scene.add(p); return p;
}
const SPARK_N = 2200, MOTE_N = 900, DUST_N = 900;
const sparkPts = points(SPARK_N, 0.05, DOT), motePts = points(MOTE_N, 0.035, DOT), dustPts = points(DUST_N, 0.05, DOT);
const motes = [], dusts = [];
{ const r = mulberry32(99); for (let i = 0; i < MOTE_N; i++) motes.push({ x: r(), y: r(), z: r(), ph: r() * 6.28, sp: 0.3 + r(), sz: r() }); }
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
const PL_E = actorPlane(2), PL_L = actorPlane(2);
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
let EV = null, SH = null, KICKS = [];
const T = { DROP: 6.985, END: 22, CUT_B: 5.2, CUT_D: 11.5, CUT_E: 14.5 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.13) : 0);
function keys(K, t) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], smooth((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])));
  return K[K.length - 1][1];
}
const mix = mixP;
const P2 = {
  run: { lean: 20, head: -6, ua_l: 34, fa_l: 70, ua_r: -30, fa_r: 70, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  climb: { lean: 26, head: -14, ua_l: 30, fa_l: 60, ua_r: -24, fa_r: 60, th_l: 30, sh_l: -40, th_r: -6, sh_r: 6 },
  pant: { lean: 38, head: 10, ua_l: 18, fa_l: 22, ua_r: 26, fa_r: 18, th_l: 10, sh_l: -18, th_r: 16, sh_r: -24 },
  reachUp: { lean: -6, head: -34, ua_l: 160, fa_l: 8, ua_r: 168, fa_r: -6, th_l: -14, sh_l: 24, th_r: 12, sh_r: 30 },
  hug: { lean: -8, head: -18, ua_l: 60, fa_l: 80, ua_r: 50, fa_r: 90, th_l: -6, sh_l: 0, th_r: 8, sh_r: 0 },
  shock: { lean: -10, head: -28, ua_l: 60, fa_l: 80, ua_r: -60, fa_r: 40, th_l: -12, sh_l: 14, th_r: 14, sh_r: -16 },
  grip: { lean: 10, head: 4, ua_l: 60, fa_l: 80, ua_r: 80, fa_r: 20, th_l: -10, sh_l: 4, th_r: 12, sh_r: -4 },
  sitHug: { lean: 22, head: 30, ua_l: 44, fa_l: 74, ua_r: 50, fa_r: 70, th_l: 84, sh_l: -84, th_r: 80, sh_r: -82 },
  walk: { lean: 4, head: -4, ua_l: 12, fa_l: 24, ua_r: 28, fa_r: 62, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  key: { lean: 4, head: 2, ua_l: 12, fa_l: 22, ua_r: 74, fa_r: 18, th_l: -6, sh_l: 2, th_r: 7, sh_r: -2 },
  light: { lean: -2, head: -18, ua_l: 18, fa_l: 26, ua_r: 22, fa_r: 30, th_l: -6, sh_l: 2, th_r: 6, sh_r: -2 },
  freeWalk: { lean: 3, head: -10, ua_l: 14, fa_l: 26, ua_r: -12, fa_r: 26, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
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

// ------------------------------------------------------------------ ESTATUS
const PLAT_FRONT = PLAT_Z0 - 0.45;                          // donde se para en la plataforma (dentro de la jaula)
const E_STAND = V3(PED.x + 0.05, PED.y, PED.z + 0.62);
const TROPHY_HOME = V3(PED.x, PED.y + 1.45, PED.z);
function eAt(t) {
  const r = { anchor: V3(LANE_L, 0, 1.0), facing: -1, pose: { ...P2.run }, ik: [], alpha: 1, hold: 0 };
  if (t < 4.3) {                                               // corre por el salón hacia la escalinata
    const u = prog(t, 0.0, 4.3);
    r.anchor.set(lerp(LANE_L, PED.x + 0.05, smooth(u)), 0, lerp(1.0, STAIR_Z0 + 0.15, u));
    r.pose = walk(P2.run, t * Math.PI / 0.19, 34, 1.6);
    r.anchor.y = 0.04 * Math.abs(Math.sin(t * Math.PI / 0.19));
  } else if (t < 5.6) {                                        // sube los escalones a saltos
    const u = prog(t, 4.3, 5.6);
    r.anchor.set(PED.x + 0.05, 0, lerp(STAIR_Z0 + 0.15, E_STAND.z, u));
    const zi = clamp((STAIR_Z0 - r.anchor.z) / STEP_D, 0, STEPS); r.anchor.y = Math.min(PED.y, Math.ceil(zi) * STEP_H);
    r.pose = walk(P2.climb, t * Math.PI / 0.17, 30, 1.8);
  } else if (t < EV.jump) {                                    // jadea
    r.anchor.copy(E_STAND);
    r.pose = mix(P2.climb, P2.pant, smooth(prog(t, 5.6, 5.75)));
    r.pose.lean += 5 * Math.sin(t * 2 * Math.PI / 0.42); r.pose.head += 4 * Math.sin(t * 2 * Math.PI / 0.42);
  } else if (t < EV.hug) {                                     // salta hacia el trofeo
    const u = prog(t, EV.jump, EV.hug + 0.25);
    r.anchor.copy(E_STAND); r.anchor.y += 0.42 * Math.sin(Math.PI * u);
    r.pose = mix(P2.pant, P2.reachUp, smooth(prog(t, EV.jump - 0.05, EV.jump + 0.12)));
  } else if (t < T.DROP) {                                     // lo abraza, triunfal; mira arriba cuando cae la sombra
    const u = prog(t, EV.jump, EV.hug + 0.25);
    r.anchor.copy(E_STAND); r.anchor.y += 0.42 * Math.sin(Math.PI * clamp(u));
    r.pose = mix(P2.reachUp, P2.hug, smooth(prog(t, EV.hug, EV.hug + 0.12)));
    r.pose.head = lerp(r.pose.head, -36, smooth(prog(t, EV.shadow + 0.1, T.DROP)));
    r.hold = 1;
  } else if (t < EV.shake[0]) {                                // CLANG: se encoge, mira alrededor
    r.anchor.copy(E_STAND);
    r.pose = mix(P2.hug, P2.shock, easeOut(prog(t, T.DROP, T.DROP + 0.15)));
    r.pose.head += 14 * Math.sin((t - T.DROP) * 5.5); r.facing = Math.sin((t - T.DROP) * 2.2) > 0.3 ? 1 : -1;
    r.hold = 2;
  } else if (t < T.CUT_E) {                                    // sacude los barrotes con el trofeo en la otra mano
    r.anchor.copy(E_STAND); r.anchor.z = E_STAND.z + 0.25;
    r.pose = { ...P2.grip };
    const k = pulseFrom(SH.shake, t, 0.12);
    r.pose.lean += 12 * k * Math.sin(t * 40); r.pose.ua_r += 10 * k;
    r.ik.push({ side: 'r', target: barPt(t, 1.25), amt: 1 });
    r.hold = 2;
    if (t > 11.2) r.pose = mix(r.pose, P2.sitHug, smooth(prog(t, 11.2, 12.2)));
  } else {                                                     // solo, sentado, abrazando el trofeo frío
    r.anchor.copy(E_STAND); r.anchor.z = E_STAND.z - 0.1;
    r.pose = breathe(P2.sitHug, t, 1.4, 1); r.hold = 3;
  }
  if (t < 5.6) r.pose = breathe(r.pose, t, 0.4);
  return r;
}
function barPt(t, y) {                                         // un barrote frontal (lado cámara) de la jaula
  const a = Math.PI / 2 + 0.25, c = cagePos(t);
  return V3(c.x + Math.cos(a) * CAGE_R, c.y + y, c.z + Math.sin(a) * CAGE_R);
}
function cagePos(t) {
  const fall = prog(t, EV.shadow, T.DROP), y = PED.y + 14 * (1 - fall * fall);
  const p = V3(PED.x, t >= T.DROP ? PED.y : y, PED.z);
  if (t >= T.DROP) { const b = Math.exp(-(t - T.DROP) / 0.08) * 0.08; p.y += Math.abs(Math.sin((t - T.DROP) * 60)) * b; }
  const k = pulseFrom(SH.shake, t, 0.1); p.x += 0.025 * k * Math.sin(t * 70);
  return p;
}

// ------------------------------------------------------------------ LIBERTAD
const L_DOOR = V3(DOOR.x - 0.15, 0.06, END_Z + 0.75);
function lAt(t) {
  const r = { anchor: V3(LANE_R, 0.06, 1.0), facing: -1, pose: { ...P2.walk }, ik: [], g: 0.75, spark: 1 };
  if (t < T.CUT_D) {
    const z = 1.4 - 0.62 * t - (t > 5.2 ? 0.55 * (t - 5.2) : 0);
    r.anchor.z = Math.max(z, L_DOOR.z + 0.2);
    r.anchor.x = lerp(LANE_R, L_DOOR.x, prog(t, 7, 11));
    r.pose = breathe(walk(P2.walk, t * Math.PI / 0.42, 17, 1.2, 0.5), t, 0.8);
    r.pose.ua_r = 28 + 4 * Math.sin(t * 1.6); r.pose.fa_r = 62;          // lleva la chispa cerca del pecho
  } else if (t < SH.open) {                                    // llega, alza la mano luminosa y la gira en la cerradura
    const u = prog(t, T.CUT_D, T.CUT_D + 0.35);
    r.anchor.copy(L_DOOR); r.anchor.z = lerp(L_DOOR.z + 0.2, L_DOOR.z, smooth(u));
    r.pose = breathe(mix(P2.walk, P2.key, smooth(prog(t, T.CUT_D + 0.1, SH.key - 0.05))), t, 0.7);
    r.ik.push({ side: 'r', target: lock.position.clone().add(V3(0, 0, 0.12)), amt: smooth(prog(t, T.CUT_D + 0.15, SH.key - 0.05)) });
    r.facing = 1;
  } else if (t < 13.0) {                                       // la puerta se abre: baja la mano, cabeza hacia la luz
    r.anchor.copy(L_DOOR); r.facing = 1;
    r.pose = breathe(mix(P2.key, P2.light, smooth(prog(t, SH.open, SH.open + 0.4))), t, 1.2);
  } else {                                                     // camina libre, cruza el marco y sigue hacia el horizonte
    const d = t - 13.0, z = L_DOOR.z - 0.95 * d + 0.12 * Math.max(0, d - 1.5);
    r.anchor.set(L_DOOR.x + 0.15 * Math.sin(d * 0.4), 0.06, z); if (z < END_Z - 0.2) r.anchor.y = 0;
    r.pose = breathe(walk(P2.freeWalk, d * Math.PI / 0.4, 20, 1.3, 0.75), t, 0.8);
    r.facing = 1;
  }
  r.g = 0.75 + 0.5 * smooth(prog(t, SH.key, SH.open + 0.5)) + 0.5 * beatPulse(t);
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
  const ik = act.ik.map((q) => ({ side: q.side, amt: q.amt ?? 1, target: toPl(pl, q.target) }));
  const J = drawStick(toPl(pl, act.anchor.clone().add(V3(0, 0.015, 0))), k, act.pose, { seed: seed + fr * 7, anchorHip: false, facing: act.facing, ik, cracks: act.g, dark: act.dark, alpha: act.alpha, ...style });
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  return J;
}

// ------------------------------------------------------------------ cámara
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
function blendShot(a, b, u) { return { pos: a.pos.clone().lerp(b.pos, u), tgt: a.tgt.clone().lerp(b.tgt, u), fov: lerp(a.fov, b.fov, u) }; }
function shotA(t) { const u = smooth(prog(t, 0, T.CUT_B)); return { pos: V3(0.25, lerp(3.4, 3.6, u), lerp(9.2, 7.6, u)), tgt: V3(0.0, lerp(1.2, 1.7, u), -6.5), fov: 50 }; }
function shotB(t) {
  const u = prog(t, T.CUT_B, T.DROP);
  return { pos: V3(lerp(-0.1, -0.45, u), lerp(2.8, 2.95, u), lerp(-2.4, -3.1, easeInOut(u))), tgt: V3(PED.x + 0.15, PED.y + 1.35, E_STAND.z), fov: 50 };
}
function shotC(t) {
  const b = shotB(T.DROP), u = easeInOut(prog(t, EV.shake[0] - 0.3, T.CUT_D));
  const far = { pos: V3(0.9, 3.6, 0.6), tgt: V3(PED.x + 0.3, PED.y + 1.4, PED.z), fov: 50 };
  return blendShot(b, far, u);
}
function shotD(t) {
  const u = prog(t, T.CUT_D, T.CUT_E);
  return { pos: V3(lerp(2.55, 2.25, u), lerp(2.05, 1.9, u), lerp(-4.6, -5.8, easeInOut(u))), tgt: V3(DOOR.x - 0.1, lerp(1.35, 1.45, u), END_Z - 2), fov: 50 };
}
function shotE(t) { const u = prog(t, T.CUT_E, T.END), e = 0.65 * u + 0.35 * smooth(u); return { pos: V3(lerp(0.15, 0.2, e), lerp(3.3, 3.1, e), lerp(5.6, 3.4, e)), tgt: V3(lerp(0.0, 0.05, e), lerp(3.05, 2.95, e), -9.0), fov: 50 }; }
function camAt(t) {
  let c;
  if (t < T.CUT_B) c = shotA(t);
  else if (t < T.DROP) c = shotB(t);
  else if (t < T.CUT_D) c = shotC(t);
  else if (t < T.CUT_E) c = shotD(t);
  else c = shotE(t);
  c = { pos: c.pos.clone(), tgt: c.tgt.clone(), fov: c.fov };
  c.pos.x += n1(t) * 0.06; c.pos.y += n2(t) * 0.05;
  for (const [t0, a] of [[T.DROP, 0.18]].concat(SH.shake.map((k) => [k, 0.035]))) if (t >= t0 && t < t0 + 0.6) { const s = Math.exp(-(t - t0) / 0.13) * a; c.pos.x += Math.sin(t * 91) * s; c.pos.y += Math.cos(t * 77) * s; }
  const punch = 0.016 * beatPulse(t) + 0.05 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.2) : 0);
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
    SPK.push({ b, off, vx: Math.cos(a) * Math.cos(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp * 0.7, vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
}
function particlesAt(t, C, kp, openA) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt = s ? t - s.b.t : -1;
    if (!s || !(dt >= 0 && dt < s.life)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    pa.setXYZ(i, s.b.pos.x + s.off.x + s.vx * dt, s.b.pos.y + s.off.y + s.vy * dt - (s.b.grav ?? 2.5) * dt * dt, s.b.pos.z + s.off.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * (s.b.g ?? 1.6), cc = s.b.col;
    ca.setXYZ(i, v * cc[0], v * cc[1], v * cc[2]);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  // polvo frío del salón
  const ma = motePts.geometry.attributes.position, mc = motePts.geometry.attributes.color;
  for (let i = 0; i < MOTE_N; i++) {
    const m = motes[i];
    ma.setXYZ(i, -4.5 + m.x * 9 + Math.sin(t * 0.3 * m.sp + m.ph) * 0.2, 0.1 + m.y * 6 + ((t * 0.04 * m.sp) % 1) * 0.3, END_Z + 0.5 + m.z * 14);
    const v = (0.15 + 0.85 * m.sz) * (0.5 + 0.5 * Math.sin(t * 2 * m.sp + m.ph)) * 0.35;
    mc.setXYZ(i, v * 0.55, v * 0.7, v * 1.0);
  }
  ma.needsUpdate = true; mc.needsUpdate = true;
  // polvo dorado del amanecer: afuera y entrando por la puerta
  const da = dustPts.geometry.attributes.position, dc = dustPts.geometry.attributes.color;
  for (let i = 0; i < DUST_N; i++) {
    const m = dusts[i], out_ = i < DUST_N * 0.55;
    const x = DOOR.x + (m.x - 0.5) * (out_ ? 14 : DOOR.w * 1.3), z = out_ ? END_Z - 0.5 - m.z * 18 : END_Z + 0.3 + m.z * 5 * openA;
    da.setXYZ(i, x + Math.sin(t * 0.4 * m.sp + m.ph) * 0.25 + t * 0.05, 0.1 + m.y * (out_ ? 5 : 3) + Math.sin(t * 0.6 * m.sp + m.ph) * 0.15, z);
    const v = openA * (0.25 + 0.75 * m.sz) * (0.5 + 0.5 * Math.sin(t * 2 * m.sp + m.ph)) * (1 + 0.5 * kp) * 1.1;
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
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LABEL_BOXES = [];
function label(txt, x, y, a, rgb, size = 40) {
  if (a <= 0.01) return;
  ctx.save(); ctx.font = `800 ${size}px ${FONT}`; ctx.letterSpacing = '3px';
  const tw = ctx.measureText(txt).width, pw = tw + 44, ph = size + 26;
  const cx = clamp(x, SAFE.left + pw / 2, W - SAFE.right - pw / 2), cy = clamp(y, SAFE.top + ph / 2, H - SAFE.bottom - ph / 2);
  LABEL_BOXES.push({ txt, x0: cx - pw / 2, x1: cx + pw / 2, y0: cy - ph / 2, y1: cy + ph / 2 });
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(6,6,10,0.72)'; rrect(ctx, cx - pw / 2, cy - ph / 2, pw, ph, ph / 2); ctx.fill();
  ctx.strokeStyle = `rgba(${rgb},0.85)`; ctx.lineWidth = 3; ctx.stroke();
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
  const df = t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.22) : 0;
  const openA = easeOut(prog(t, SH.open, SH.open + 0.9)), warm = smooth(prog(t, SH.open, SH.open + 1.5));
  const shadow = smooth(prog(t, EV.shadow, T.DROP)) * (t < T.DROP ? 1 : 0);
  // ---- luz y niebla
  scene.fog = new THREE.FogExp2(col('#070b16').lerp(col('#0d0d14'), warm * 0.4), 0.045);
  hemi.intensity = 0.6 - 0.25 * shadow + 0.15 * warm;
  moon.intensity = 1.3 - 0.7 * shadow;
  trophyL.intensity = (40 + 30 * Math.sin(t * 1.5) * 0.1) * (1 - 0.75 * shadow) * (t >= T.DROP ? 0.75 : 1);
  cageL.intensity = t >= T.DROP ? 10 + 8 * df + 4 * kp : 0;
  doorL.intensity = 40 * openA;
  for (const s of SHAFTS) s.material.uniforms.uOp.value = 0.16 * (1 - 0.6 * shadow);
  renderer.toneMappingExposure = 1.1 + 0.4 * df;
  // ---- jaula, trofeo, puerta
  const cp = cagePos(t); cage.position.copy(cp); cage.visible = cp.y < PED.y + 13;
  const L = lAt(tq), E = eAt(tq);
  for (const lf of leaves) lf.pivot.rotation.y = lf.s * 1.75 * openA;
  beamMat.uniforms.uOp.value = 0.55 * openA;
  dawnMat.uniforms.uAmt.value = 1.0;
  sparkL.position.copy(L.anchor).add(V3(0.0, 1.0, 0.15)); sparkL.intensity = 2 + 3 * pulseFrom([SH.key], t, 0.2);
  particlesAt(t, c.tgt, kp, openA);
  // ---- personajes en sus planos 3D
  const coldRim = { col: 'rgba(165,212,255,0.95)', dx: -1.5, dy: -1.6, wid: 1.4, blur: 4, a: 1 };
  const goldRim = { col: 'rgba(255,196,110,0.95)', dx: 1.2, dy: -1.4, wid: 1.4, blur: 6, a: 1 };
  const Je = drawOnPlane(PL_E, E, fr, 11, { color: '#dfe8f8', back: '#a6b4cc', ink: '#0a1020', glow: 'rgba(120,170,255,0.4)', rim: t >= T.DROP ? { ...goldRim, col: 'rgba(255,214,140,0.9)' } : coldRim });
  const Jl = drawOnPlane(PL_L, L, fr, 1, { rim: t > SH.open ? { ...goldRim, dx: 0.2, dy: -1.9 } : { ...coldRim, a: 0.9 }, glow: 'rgba(255,180,90,0.3)' });
  // trofeo: flota sobre el pedestal; luego en sus brazos
  let tp = TROPHY_HOME.clone().add(V3(0, 0.06 * Math.sin(t * 1.8), 0)), trot = t * 0.6;
  if (E.hold) {
    const hands = plToW(PL_E, [lerp(Je.ha_l[0], Je.ha_r[0], 0.5), lerp(Je.ha_l[1], Je.ha_r[1], 0.5)]);
    const chest = plToW(PL_E, [lerp(Je.sh[0], Je.hip[0], 0.35), lerp(Je.sh[1], Je.hip[1], 0.35)]);
    const toCam = camera.position.clone().sub(chest).normalize().multiplyScalar(0.22);
    const target = E.hold === 2 ? plToW(PL_E, Je.ha_l).add(toCam) : (E.hold === 3 ? chest.clone().lerp(hands, 0.5).add(toCam).add(V3(0, -0.05, 0)) : chest.clone().lerp(hands, 0.3).add(toCam));
    const u = E.hold === 1 ? smooth(prog(t, EV.hug - 0.05, EV.hug + 0.12)) : 1;
    tp = tp.lerp(target, u); trot = EV.hug * 0.6;
  }
  trophy.position.copy(tp); trophy.rotation.y = trot; trophy.scale.setScalar(E.hold === 3 ? 0.75 : 1);
  trophyMat.emissiveIntensity = 0.55 + 0.4 * pulseFrom([0.6, 2.4, 4.2, EV.hug], t, 0.25) - 0.25 * (t >= T.DROP ? 1 : 0);
  trophyGlow.position.copy(tp).add(V3(0, 0, -0.3)); trophyGlow.quaternion.copy(camera.quaternion); trophyGlow.scale.setScalar(2.2);
  trophyGlow.material.opacity = t < T.DROP ? 0.45 : 0.18;
  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  // ---- luces 2D
  { const p = S(tp); halo(p[0], p[1], 260, '255,205,130', t < T.DROP ? 0.35 + 0.25 * pulseFrom([0.6, 2.4, 4.2, EV.hug], t, 0.25) : 0.12); }
  { const hand = plToW(PL_L, Jl.ha_r), p = S(hand); halo(p[0], p[1], 90 * (1 + 0.6 * pulseFrom([SH.key], t, 0.2)), '255,190,90', 0.75 + 0.9 * pulseFrom([SH.key], t, 0.2)); }
  if (t >= T.DROP && t < T.DROP + 0.5) { const p = S(cp.clone().add(V3(0, 0.1, 0.6))); halo(p[0], p[1], 600, '255,225,170', 0.9 * Math.exp(-(t - T.DROP) / 0.1)); }
  if (openA > 0) { const p = S(V3(DOOR.x, 1.6, END_Z - 0.4)); halo(p[0], p[1], 700, '255,170,80', 0.35 * openA + 0.25 * pulseFrom([SH.open], t, 0.3)); }
  // sombra que cae desde arriba antes del CLANG
  if (shadow > 0.01) { const g = ctx.createLinearGradient(0, 0, 0, H * 0.8); g.addColorStop(0, `rgba(0,0,2,${0.85 * shadow})`); g.addColorStop(1, 'rgba(0,0,2,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.8); }
  // ---- grading
  ctx.globalCompositeOperation = 'multiply';
  const gc = [lerp(190, 255, warm * 0.5), lerp(206, 232, warm * 0.5), lerp(240, 214, warm * 0.5)].map(Math.round);
  ctx.fillStyle = `rgb(${gc.join(',')})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  if (df > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,150,${0.5 * df})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  for (const tc of [T.CUT_B, T.CUT_D, T.CUT_E]) if (Math.abs(t - tc) < 0.04) { ctx.fillStyle = `rgba(0,0,0,${0.85 * (1 - Math.abs(t - tc) / 0.04)})`; ctx.fillRect(0, 0, W, H); }
  vignette(0.5);
  // ---- etiquetas (clamp a márgenes T2)
  const aLab = smooth(prog(t, 0.3, 0.6)) * (1 - smooth(prog(t, 5.0, 5.2))) + smooth(prog(t, T.CUT_E + 0.3, T.CUT_E + 0.7));
  if (aLab > 0.01) {
    const pe = t > T.CUT_E ? S(V3(PED.x, PED.y - 0.3, PLAT_Z0 + 0.1)) : S(E.anchor.clone().add(V3(0, 2.15, 0))), pl = t > T.CUT_E ? S(V3(DOOR.x, -0.3, END_Z + 0.3)) : S(L.anchor.clone().add(V3(0, 2.2, 0)));
    label('ESTATUS', pe[0], pe[1], aLab, '170,205,250');
    label('LIBERTAD', pl[0], pl[1], aLab, '255,204,120');
  }
  // ---- textos (degradado oscuro detrás: regla 2)
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.22, `rgba(5,3,3,${0.62 * a})`); g.addColorStop(0.78, `rgba(5,3,3,${0.62 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 4.75, 5.0)));
  band(220, 420, aIntro);
  caption('NO TODO LO QUE BRILLA', 300, aIntro, '#e6eefb', 58);
  caption('ES VICTORIA.', 374, aIntro, '#e6eefb', 58);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.12)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.12));
  band(222, a2 > 0 ? 560 : 400, Math.max(a1, a2));
  caption('ALGUNOS PERSIGUEN EL TROFEO.', 318, a1, '#f4e7cf', 52, pop(SH.txt1));
  caption('Y TERMINAN EN UNA', 420, a2, '#ffcf73', 62, pop(SH.txt2));
  caption('JAULA DE ORO.', 496, a2, '#ffcf73', 64, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__labels = LABEL_BOXES.slice();
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop;
  KICKS = SH.kicks.map((k) => k.t);
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  const GOLD = [1.0, 0.72, 0.36], ICE = [0.6, 0.8, 1.0];
  SPB = [];
  SPB.push({ t: T.DROP, pos: V3(PED.x, PED.y + 0.05, PED.z), n: 520, sp: 2.6, up: 0.6, life: 0.9, g: 1.6, col: GOLD, grav: 3, rad: CAGE_R, hy: 0.05 });
  for (const k of SH.shake) SPB.push({ t: k, pos: barPt(k, 1.25), n: 40, sp: 1.0, up: 0.3, life: 0.5, g: 1.2, col: ICE, grav: 2 });
  SPB.push({ t: SH.key, pos: lock.position.clone().add(V3(0, 0, 0.1)), n: 120, sp: 1.2, up: 0.4, life: 0.8, g: 1.8, col: GOLD, grav: 1.2 });
  SPB.push({ t: SH.open, pos: V3(DOOR.x, 1.5, END_Z), n: 300, sp: 1.8, up: 0.5, life: 1.6, g: 1.3, col: GOLD, grav: 0.3, rad: 1.0, hy: 2.0 });
  buildSparks();
  return { SH, kicks: KICKS.length };
};
window.__ready = true;
