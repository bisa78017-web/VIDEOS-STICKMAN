// S2 E01 (ES) - "EL GLOBO DE LOS LIKES" (VALIDACIÓN vs RAÍCES) - temporada 2, 100% original
// Izquierda: VALIDACIÓN sube sin esfuerzo atado a un globo azul que se infla con cada like de pantallas frías.
// Derecha: RAÍCES (stickman kintsugi) cava y planta en silencio. Viento frío, el globo se raja y revienta (POP en el
// silencio nativo), VALIDACIÓN cae; la cámara baja a un corte transversal del suelo: una red inmensa de raíces de oro
// que pulsan en cada bombo y hacen brotar un pilar que eleva a RAÍCES hacia el amanecer.
// Three.js (suelo en corte, raíces, globo, pantallas, partículas, 30 fps) + stickmen 2D de tinta (12 fps) en planos 3D.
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
function grainCanvas(seed, base, size = 256) {
  const r = mulberry32(seed), c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, size, size);
  for (let i = 0; i < size * size / 6; i++) { const v = (r() - 0.5) * 60; g.fillStyle = `rgba(${base[0] + v},${base[1] + v * 0.9},${base[2] + v * 0.8},0.6)`; g.fillRect(r() * size, r() * size, 1.5, 1.5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ------------------------------------------------------------------ geografía de la escena
// suelo: y = 0. Corte transversal (cara frontal del bloque de tierra) en z = 0; los personajes pisan en z = ZA.
const ZA = -0.8;
const SEED = V3(0.55, 0, ZA);                   // donde RAÍCES planta (y donde brota el pilar)
const VX0 = -0.95, RX0 = 0.98;                  // posiciones iniciales de VALIDACIÓN y RAÍCES
const SOIL = { X: 32, Y: 10.5, Z: 4.6 };

// ------------------------------------------------------------------ cielo (crepúsculo frío -> amanecer ámbar)
const skyMat = new THREE.ShaderMaterial({
  uniforms: { uTop: { value: col('#04060c') }, uHor: { value: col('#1b2a44') }, uSun: { value: V3(0.25, 0.02, -1).normalize() }, uSunAmt: { value: 0 }, uCold: { value: 1 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSun; uniform float uSunAmt; uniform float uCold; varying vec3 vD;
    void main(){
      vec3 d = normalize(vD); float h = d.y;
      float hz = pow(1.0 - clamp(h, 0.0, 1.0), 4.0);
      vec3 c = mix(uTop, uHor, hz);
      float s = max(dot(d, uSun), 0.0);
      float disc = smoothstep(0.9965, 0.9975, s);
      c += uSunAmt * (vec3(1.0, 0.62, 0.25) * disc * 1.4 + vec3(1.0, 0.5, 0.16) * pow(s, 30.0) * 0.9 + vec3(1.0, 0.45, 0.16) * pow(s, 4.0) * 0.35);
      c += uCold * vec3(0.10, 0.16, 0.28) * pow(1.0 - abs(h), 12.0) * 0.6;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 64, 32), skyMat);
sky.renderOrder = -10; scene.add(sky);
const starPts = (() => {
  const n = 500, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3), r = mulberry32(4);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, e = 0.06 + Math.pow(r(), 0.7) * 1.3;
    p.set([Math.cos(a) * Math.cos(e) * 300, Math.sin(e) * 300, Math.sin(a) * Math.cos(e) * 300 - 40], i * 3);
    const v = 0.3 + r() * 0.7; c.set([v * 0.8, v * 0.9, v], i * 3);
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, map: DOT, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, sizeAttenuation: false }));
  m.renderOrder = -9; scene.add(m); return m;
})();
// colinas lejanas (silueta)
const hills = (() => {
  const pos = [], r = mulberry32(8), N = 160;
  for (let i = 0; i <= N; i++) {
    const x = -260 + 520 * i / N, h = 4 + 6 * Math.abs(Math.sin(i * 0.11 + 1.3)) + 4 * Math.sin(i * 0.37) ** 2 + r() * 1.5;
    pos.push(x, 0, -120, x, h, -120);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const idx = []; for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col('#0b1220'), fog: true, side: THREE.DoubleSide }));
  scene.add(m); return m;
})();

// ------------------------------------------------------------------ superficie del suelo (detrás del corte)
const topMat = new THREE.MeshStandardMaterial({ map: grainCanvas(3, [44, 38, 36]), color: col('#6a6470'), roughness: 0.85, metalness: 0.1 });
topMat.map.repeat.set(90, 90);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 300), topMat);
ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -150); scene.add(ground);

// ------------------------------------------------------------------ el bloque de tierra en corte (estratos)
const strataFrag = `uniform float uOp; uniform float uDark; uniform vec3 uTint; uniform float uGlow; uniform vec3 uSeed; varying vec3 vW;
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * n2(p); p *= 2.03; a *= 0.5; } return s; }
  void main(){
    vec2 p = vW.xy;
    float warp = fbm(vec2(p.x * 0.25, p.y * 0.6)) * 1.6;
    float y = p.y + warp;
    float band = 0.5 + 0.5 * sin(y * 2.1) * sin(y * 0.73 + 1.0);
    vec3 a = vec3(0.045, 0.028, 0.017), b = vec3(0.095, 0.058, 0.034), c3 = vec3(0.022, 0.015, 0.011);
    vec3 c = mix(mix(c3, a, smoothstep(0.2, 0.6, band)), b, smoothstep(0.65, 0.95, band));
    float pebble = smoothstep(0.80, 0.86, n2(p * 3.3 + 7.0)) * 0.6 + smoothstep(0.87, 0.9, n2(p * 9.0)) * 0.4;
    c = mix(c, vec3(0.075, 0.062, 0.055), pebble * 0.6);
    c *= 0.75 + 0.5 * fbm(p * 1.7);
    float top = exp(p.y * 1.6);                      // la capa de arriba (humus) más oscura
    c = mix(c, vec3(0.012, 0.009, 0.007), top * 0.5);
    c *= uTint * (1.0 - uDark);
    float d = length(p - uSeed.xy);
    c += vec3(0.30, 0.15, 0.04) * uGlow * exp(-d * 0.3) * 0.5;
    gl_FragColor = vec4(c, uOp);
    #include <colorspace_fragment>
  }`;
const strataMat = (op, dark) => new THREE.ShaderMaterial({
  uniforms: { uOp: { value: op }, uDark: { value: dark }, uTint: { value: col('#ffffff') }, uGlow: { value: 0 }, uSeed: { value: SEED.clone() } },
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: strataFrag, transparent: op < 1, depthWrite: op >= 1, fog: false,
});
const frontMat = strataMat(0.999, 0.0);
const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(SOIL.X * 2, SOIL.Y), frontMat);
frontFace.position.set(0, -SOIL.Y / 2, 0); frontFace.renderOrder = 3; scene.add(frontFace);
const backMat = strataMat(1, 0.45);
const backWall = new THREE.Mesh(new THREE.PlaneGeometry(SOIL.X * 2, SOIL.Y), backMat);
backWall.position.set(0, -SOIL.Y / 2, -SOIL.Z); scene.add(backWall);
// borde del corte: línea de suelo nítida (hielo en el frío, oro al final)
const edgeMat = new THREE.MeshBasicMaterial({ color: col('#9cc8ff'), toneMapped: false, transparent: true });
const edge = new THREE.Mesh(new THREE.BoxGeometry(SOIL.X * 2, 0.022, 0.022), edgeMat); edge.position.set(0, -0.011, 0.005); edge.renderOrder = 5; scene.add(edge);
const edgeGlow = new THREE.Mesh(new THREE.PlaneGeometry(SOIL.X * 2, 0.5), new THREE.ShaderMaterial({
  uniforms: { uCol: { value: col('#6fa8ff') }, uOp: { value: 0.35 } },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 uCol; uniform float uOp; varying vec2 vU; void main(){ float a = exp(-pow((vU.y - 0.5) / 0.12, 2.0)) * uOp; gl_FragColor = vec4(uCol * a, a); }',
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false,
}));
edgeGlow.position.set(0, 0, 0.02); edgeGlow.renderOrder = 6; scene.add(edgeGlow);

// ------------------------------------------------------------------ red de raíces de oro (tubos cónicos con distancia a la semilla)
const ROOT = (() => {
  const r = mulberry32(2026), branches = [];
  const grow = (p, dir, len, r0, d0, depth) => {
    const pts = [p.clone()], rad = [r0], dist = [d0];
    const step = 0.14; let q = p.clone(), dv = dir.clone(), d = d0;
    const n = Math.max(3, Math.round(len / step));
    for (let i = 1; i <= n; i++) {
      dv.add(V3((r() - 0.5) * 0.35, (r() - 0.62) * 0.22, (r() - 0.5) * 0.18)).normalize();
      if (q.z > -0.35) dv.z -= 0.15; if (q.z < -SOIL.Z + 0.5) dv.z += 0.15;
      if (q.y > -0.25) dv.y -= 0.3;
      q = q.clone().addScaledVector(dv, step); d += step;
      pts.push(q); rad.push(r0 * Math.pow(1 - i / n, 0.8) + 0.008); dist.push(d);
      if (depth < 3 && i > 2 && i < n - 2 && r() < (depth === 0 ? 0.2 : 0.13)) {
        const s = r() < 0.5 ? -1 : 1;
        const nd = dv.clone().applyAxisAngle(V3(0, 0, 1), s * (0.6 + r() * 0.7)).add(V3(0, 0, (r() - 0.5) * 0.4)).normalize();
        grow(q, nd, len * (0.35 + r() * 0.35) * (1 - i / n * 0.5), rad[i] * 0.65, d, depth + 1);
      }
    }
    branches.push({ pts, rad, dist, depth });
  };
  const S0 = SEED.clone().add(V3(0, -0.04, 0));
  grow(S0, V3(0, -1, 0), 7.6, 0.13, 0, 0);                                   // raíz pivotante
  const lat = [[-1, 0.45, 9.0], [1, 0.6, 8.5], [-1, 1.4, 7.0], [1, 1.7, 7.5], [-1, 2.6, 6.0], [1, 3.0, 6.0], [-1, 4.0, 4.5], [1, 4.4, 4.5], [-1, 0.2, 5.0], [1, 0.25, 5.0]];
  for (const [s, y, L] of lat) {
    const st = S0.clone().add(V3(0, -y, (r() - 0.5) * 0.4));
    grow(st, V3(s, -0.45 - r() * 0.3, (r() - 0.5) * 0.3).normalize(), L, 0.08 * (1 - y / 6) + 0.03, y, 1);
  }
  // malla
  const P = [], N = [], D = [], R = [], I = [];
  let maxD = 0;
  const SEGS = 6;
  for (const b of branches) {
    const base = P.length / 3, n = b.pts.length;
    for (let i = 0; i < n; i++) {
      const a = b.pts[Math.max(0, i - 1)], c = b.pts[Math.min(n - 1, i + 1)];
      const t = c.clone().sub(a).normalize();
      const u = Math.abs(t.z) < 0.9 ? V3(0, 0, 1) : V3(1, 0, 0);
      const nx = u.clone().cross(t).normalize(), ny = t.clone().cross(nx).normalize();
      for (let k = 0; k < SEGS; k++) {
        const ang = k / SEGS * Math.PI * 2, nn = nx.clone().multiplyScalar(Math.cos(ang)).addScaledVector(ny, Math.sin(ang));
        const p = b.pts[i].clone().addScaledVector(nn, b.rad[i]);
        P.push(p.x, p.y, p.z); N.push(nn.x, nn.y, nn.z); D.push(b.dist[i]); R.push(b.rad[i]);
      }
      maxD = Math.max(maxD, b.dist[i]);
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < SEGS; k++) {
      const a = base + i * SEGS + k, b2 = base + i * SEGS + (k + 1) % SEGS, c = a + SEGS, d = b2 + SEGS;
      I.push(a, c, b2, b2, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 1)); g.setAttribute('aR', new THREE.Float32BufferAttribute(R, 1));
  g.setIndex(I);
  return { g, maxD, branches };
})();
const NPULSE = 10;
const rootUniforms = { uReveal: { value: 0 }, uMaxD: { value: ROOT.maxD }, uP: { value: new Array(NPULSE).fill(-99) }, uPA: { value: new Array(NPULSE).fill(0) }, uBright: { value: 1 }, uT: { value: 0 } };
const rootVert = (inflate) => `attribute float aD; attribute float aR; varying float vD; varying vec3 vN; varying vec3 vV; varying float vR;
  void main(){ vD = aD; vR = aR; vec3 p = position + normal * aR * ${inflate.toFixed(2)};
    vec4 mv = modelViewMatrix * vec4(p, 1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }`;
const rootPulse = `uniform float uReveal; uniform float uMaxD; uniform float uP[${NPULSE}]; uniform float uPA[${NPULSE}]; uniform float uBright; uniform float uT; varying float vD;
  float pulses(){ float s = 0.0; for (int i = 0; i < ${NPULSE}; i++){ float x = (vD - uP[i]) / 0.55; s += uPA[i] * exp(-x * x); } return s; }`;
const rootMat = new THREE.ShaderMaterial({ transparent: true,
  uniforms: rootUniforms,
  vertexShader: rootVert(0),
  fragmentShader: `${rootPulse} varying vec3 vN; varying vec3 vV; varying float vR;
    void main(){
      if (vD > uReveal) discard;
      vec3 n = normalize(vN), v = normalize(vV); float f = 1.0 - abs(dot(n, v));
      float front = exp(-pow((uReveal - vD) / 0.35, 2.0)) * step(uReveal, uMaxD + 0.5);
      float seam = 0.5 + 0.5 * sin(vD * 9.0 + sin(vD * 2.3) * 3.0);
      vec3 gold = mix(vec3(0.55, 0.30, 0.08), vec3(1.0, 0.70, 0.28), 0.35 + 0.65 * f);
      vec3 c = gold * (0.55 + 0.25 * seam) * uBright + vec3(1.0, 0.86, 0.55) * pow(f, 3.0) * 0.6 * uBright;
      c += vec3(1.0, 0.74, 0.36) * (min(pulses(), 1.2) * 0.85 + front * 0.8);
      gl_FragColor = vec4(c, 1.0);
    }`,
  toneMapped: false, fog: false,
});
const rootGlowMat = new THREE.ShaderMaterial({
  uniforms: rootUniforms,
  vertexShader: rootVert(2.4),
  fragmentShader: `${rootPulse} varying vec3 vN; varying vec3 vV; varying float vR;
    void main(){
      if (vD > uReveal) discard;
      vec3 n = normalize(vN), v = normalize(vV); float f = abs(dot(n, v));
      float a = pow(f, 2.0) * (0.16 * uBright + 0.35 * min(pulses(), 1.2));
      gl_FragColor = vec4(vec3(1.0, 0.62, 0.2) * a, a);
    }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false,
});
const roots = new THREE.Mesh(ROOT.g, rootMat); roots.renderOrder = 4; roots.frustumCulled = false; scene.add(roots);
const rootGlow = new THREE.Mesh(ROOT.g, rootGlowMat); rootGlow.renderOrder = 4; rootGlow.frustumCulled = false; scene.add(rootGlow);

// ------------------------------------------------------------------ pilar geométrico de oro (brota en el beat)
const PIL = { R: 0.34, SEG: 0.32, N: 34 };
const pillar = new THREE.Group(); pillar.position.copy(SEED); scene.add(pillar);
const pilMat = new THREE.MeshStandardMaterial({ color: col('#e0a24c'), emissive: col('#ff9a2a'), emissiveIntensity: 0.6, roughness: 0.32, metalness: 0.75 });
const pilEdge = new THREE.LineBasicMaterial({ color: col('#fff0c8'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
for (let i = 0; i < PIL.N; i++) {
  const gq = new THREE.CylinderGeometry(PIL.R * (1 - 0.004 * i), PIL.R * (1 - 0.004 * i) * 1.04, PIL.SEG * 0.96, 6);
  const m = new THREE.Mesh(gq, pilMat); m.userData.y = -PIL.SEG * (i + 0.5); m.position.y = -PIL.SEG * (i + 0.5); m.rotation.y = i * 0.13; pillar.add(m);
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(gq), pilEdge); e.position.copy(m.position); e.rotation.copy(m.rotation); pillar.add(e);
}
const pilTop = new THREE.Mesh(new THREE.CylinderGeometry(PIL.R * 1.25, PIL.R * 1.1, 0.07, 6), pilMat); pilTop.position.y = 0.035; pillar.add(pilTop);
pillar.visible = false;

// ------------------------------------------------------------------ globo azul luminoso
const BAL_Y = 1.12;
const balGeo = (() => {
  const g = new THREE.SphereGeometry(1, 64, 40), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const pinch = y < 0 ? 1 - 0.38 * Math.pow(-y, 2.2) : 1;
    p.setXYZ(i, x * pinch, y * BAL_Y, z * pinch);
  }
  g.computeVertexNormals(); return g;
})();
const crackCanvas = (() => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; return c;
})();
const crackTex = new THREE.CanvasTexture(crackCanvas);
function drawBalloonCracks(n) {                    // n grietas (0..4), cada una más larga
  const g = crackCanvas.getContext('2d'); g.clearRect(0, 0, 1024, 512);
  g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let k = 0; k < n; k++) {
    const r = mulberry32(300 + k);
    const walk = (x, y, a, len, w, depth) => {
      g.lineWidth = w; g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < len; s++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 18; y += Math.sin(a) * 12; g.lineTo(x, y); if (depth < 2 && r() < 0.2) { g.stroke(); walk(x, y, a + (r() - 0.5) * 2, len * 0.5, w * 0.6, depth + 1); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); } }
      g.stroke();
    };
    walk(380 + k * 90, 150 + r() * 200, r() * 6, 10 + k * 3, 4.5, 0);
  }
  crackTex.needsUpdate = true;
}
const balMat = new THREE.ShaderMaterial({
  uniforms: { uCrack: { value: crackTex }, uCA: { value: 0 }, uFlash: { value: 0 }, uOn: { value: 1 }, uOp: { value: 1 } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }',
  fragmentShader: `uniform sampler2D uCrack; uniform float uCA; uniform float uFlash; uniform float uOn; uniform float uOp; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
    void main(){
      vec3 n = normalize(vN), v = normalize(vV); float ndv = abs(dot(n, v)); float f = pow(1.0 - ndv, 2.2);
      vec3 body = mix(vec3(0.05, 0.22, 0.75), vec3(0.18, 0.50, 1.0), ndv) * (0.55 + 0.45 * uOn);
      vec3 rim = vec3(0.55, 0.85, 1.0) * f * 1.6;
      vec3 l = normalize(vec3(-0.45, 0.6, 0.65)); vec3 h = normalize(l + v);
      float spec = pow(max(dot(n, h), 0.0), 60.0) * 1.4 + pow(max(dot(n, h), 0.0), 8.0) * 0.15;
      float cr = texture2D(uCrack, vUv).r * uCA;
      vec3 c = body + rim + vec3(1.0) * spec + vec3(0.85, 0.95, 1.0) * cr * (1.6 + 2.0 * uFlash) + vec3(0.6, 0.8, 1.0) * uFlash * 0.5;
      gl_FragColor = vec4(c * uOp, uOp * (0.88 + 0.12 * f));
    }`,
  transparent: true, toneMapped: false, fog: false,
});
const balloon = new THREE.Group(); scene.add(balloon);
const balMesh = new THREE.Mesh(balGeo, balMat); balMesh.renderOrder = 2; balloon.add(balMesh);
const knot = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 12), new THREE.MeshBasicMaterial({ color: col('#3f7fe0'), toneMapped: false }));
knot.rotation.x = Math.PI; balloon.add(knot);
const balGlow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: SOFT, color: col('#2f78ff'), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
balGlow.renderOrder = 1; scene.add(balGlow);
// fragmentos fríos del POP + fragmentos del cuerpo de VALIDACIÓN al caer
function shardSet(n, seed, c1, c2, s0, s1) {
  const r = mulberry32(seed), out = [];
  for (let i = 0; i < n; i++) {
    const s = s0 + r() * (s1 - s0), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, s, 0, -s * (0.5 + r()), -s * 0.6, s * 0.2, s * (0.5 + r()), -s * (0.4 + r() * 0.5), -s * 0.2], 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col(r() < 0.7 ? c1 : c2), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, fog: false }));
    const a = r() * Math.PI * 2, e = (r() - 0.3) * Math.PI;
    m.userData = { dir: V3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), sp: 1.5 + r() * 3.0, w: V3(r() * 12, r() * 12, r() * 12), life: 0.7 + r() * 0.8 };
    m.visible = false; m.renderOrder = 5; scene.add(m); out.push(m);
  }
  return out;
}
const POPSH = shardSet(70, 61, '#5aa8ff', '#d6ecff', 0.05, 0.16);
const BODYSH = shardSet(60, 62, '#9cc8ff', '#e8f3ff', 0.03, 0.09);
// el globo desinflado (piel arrugada) que queda tirado a la izquierda
const skin = (() => {
  const g = new THREE.SphereGeometry(1, 32, 20), p = g.attributes.position, r = mulberry32(17);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 + 0.25 * Math.sin(x * 7 + z * 5) * Math.cos(z * 6 + y * 3);
    p.setXYZ(i, x * 0.42 * w, y * 0.07 * (1 + 0.6 * Math.sin(x * 9)), z * 0.26 * w);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: col('#3a74d8'), emissive: col('#1d4ea8'), emissiveIntensity: 0.7, roughness: 0.4, metalness: 0.1 }));
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 8), m.material); tail.rotation.z = Math.PI / 2; tail.position.set(0.36, 0, 0); m.add(tail);
  m.visible = false; scene.add(m); return m;
})();

// ------------------------------------------------------------------ pantallas pequeñas que lanzan likes
const SCR = { Wm: 0.36, Hm: 0.62, CW: 256, CH: 440 };
const scrCanvas = document.createElement('canvas'); scrCanvas.width = SCR.CW; scrCanvas.height = SCR.CH;
const scrTex = new THREE.CanvasTexture(scrCanvas); scrTex.colorSpace = THREE.SRGBColorSpace;
const SCREENS = [[-1.05, 0.55, 0.55], [0.75, 1.15, 0.35], [-0.85, 1.75, -0.35], [0.95, 0.15, 0.7], [-1.35, 1.2, 0.1]].map(([x, y, z], i) => {
  const g = new THREE.Group();
  const fr = new THREE.Mesh(new THREE.BoxGeometry(SCR.Wm + 0.04, SCR.Hm + 0.04, 0.025), new THREE.MeshStandardMaterial({ color: col('#0b0f18'), roughness: 0.4, metalness: 0.6 }));
  fr.position.z = -0.016; g.add(fr);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(SCR.Wm, SCR.Hm), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false, transparent: true }));
  g.add(s);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.8), new THREE.MeshBasicMaterial({ map: SOFT, color: col('#2f7dff'), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  gl.position.z = -0.05; g.add(gl);
  g.userData = { off: V3(x, y, z), s, gl, ph: i * 1.7 };
  scene.add(g); return g;
});

// ------------------------------------------------------------------ hoyo y montón de tierra
const hole = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: col('#050403'), transparent: true, opacity: 0.95, depthWrite: false }));
hole.rotation.x = -Math.PI / 2; hole.position.set(SEED.x, 0.004, SEED.z); hole.renderOrder = 1; scene.add(hole);
const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: grainCanvas(5, [70, 56, 44]), color: col('#8a7a6a'), roughness: 0.95 }));
mound.position.set(SEED.x - 0.55, 0, SEED.z - 0.25); scene.add(mound);

// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#5a7099'), col('#0a0a10'), 0.6); scene.add(hemi);
const moon = new THREE.DirectionalLight(col('#9cc0ff'), 1.4); moon.position.set(-6, 8, 6); scene.add(moon);
const blueL = new THREE.PointLight(col('#4a9cff'), 8, 7, 1.5); scene.add(blueL);
const goldL = new THREE.PointLight(col('#ffab4a'), 0, 8, 1.4); scene.add(goldL);
const sunL = new THREE.DirectionalLight(col('#ffb066'), 0); sunL.position.set(8, 3, -20); scene.add(sunL);
const fillL = new THREE.DirectionalLight(col('#ffcf96'), 0); fillL.position.set(-2, 4, 10); scene.add(fillL);

// ------------------------------------------------------------------ partículas
function points(n, size, map, blending = THREE.AdditiveBlending) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending, depthWrite: false, toneMapped: false, fog: false }));
  p.frustumCulled = false; p.renderOrder = 6; scene.add(p); return p;
}
const SPARK_N = 2600, MOTE_N = 900, DIRT_N = 500;
const sparkPts = points(SPARK_N, 0.055, DOT), motePts = points(MOTE_N, 0.04, DOT), dirtPts = points(DIRT_N, 0.05, DOT, THREE.NormalBlending);
const motes = [];
{ const r = mulberry32(99); for (let i = 0; i < MOTE_N; i++) motes.push({ x: r(), y: r(), z: r(), ph: r() * 6.28, sp: 0.3 + r(), sz: r() }); }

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
const PL_V = actorPlane(2), PL_R = actorPlane(2);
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
const T = { DROP: 8.105, POP: 7.75, LAND: 8.785, OFF: 5.2, END: 22, CUT_E: 15.5 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.13) : 0);
function keys(K, t) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], smooth((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])));
  return K[K.length - 1][1];
}
const easeOutBack = (x) => { x = clamp(x); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
// viento lateral (izquierda -> derecha): ráfaga fría 5.2-7.45, corte seco (silencio), brisa cálida al final
function windAt(t) {
  const gust = smooth(prog(t, EV.wind[0], EV.wind[0] + 0.7)) * (1 - smooth(prog(t, EV.wind[1] - 0.05, EV.wind[1] + 0.05)));
  const after = 0.28 * smooth(prog(t, 11.5, 13.0));
  return Math.max(gust, after);
}

const mix = mixP;
const P2 = {
  akimbo: { lean: -7, head: 20, ua_l: -62, fa_l: 128, ua_r: 58, fa_r: -122, th_l: -4, sh_l: 0, th_r: 5, sh_r: 0 },
  dangle: { lean: -7, head: 24, ua_l: -62, fa_l: 128, ua_r: 58, fa_r: -122, th_l: -10, sh_l: 14, th_r: 12, sh_r: 18 },
  grab: { lean: 4, head: -26, ua_l: 160, fa_l: 10, ua_r: 170, fa_r: -6, th_l: -14, sh_l: 24, th_r: 16, sh_r: 30 },
  hang: { lean: 2, head: 30, ua_l: 160, fa_l: 14, ua_r: 172, fa_r: -10, th_l: -24, sh_l: 34, th_r: 22, sh_r: 40 },
  fall: { lean: -10, head: -14, ua_l: 150, fa_l: -30, ua_r: -150, fa_r: 30, th_l: 40, sh_l: -60, th_r: -30, sh_r: 50 },
  ready: { lean: 10, head: 18, ua_l: 40, fa_l: 50, ua_r: 30, fa_r: 60, th_l: -8, sh_l: 4, th_r: 8, sh_r: 0 },
  thrust: { lean: 26, head: 26, ua_l: 40, fa_l: 50, ua_r: 30, fa_r: 60, th_l: 18, sh_l: -26, th_r: -6, sh_r: 8 },
  toss: { lean: 14, head: 8, ua_l: 40, fa_l: 50, ua_r: 30, fa_r: 60, th_l: -10, sh_l: 6, th_r: 12, sh_r: -4 },
  kneel: { lean: 30, head: 34, ua_l: 26, fa_l: 40, ua_r: 50, fa_r: 14, th_l: 84, sh_l: -84, th_r: -4, sh_r: -86 },
  firm: { lean: 7, head: 6, ua_l: 18, fa_l: 34, ua_r: -14, fa_r: 30, th_l: -11, sh_l: 4, th_r: 12, sh_r: -2 },
  lookDown: { lean: 9, head: 30, ua_l: 16, fa_l: 30, ua_r: -12, fa_r: 26, th_l: -10, sh_l: 3, th_r: 11, sh_r: -2 },
  tall: { lean: -2, head: -12, ua_l: 22, fa_l: 22, ua_r: -18, fa_r: 22, th_l: -7, sh_l: 2, th_r: 7, sh_r: -2 },
  serene: { lean: -1, head: -14, ua_l: 16, fa_l: 26, ua_r: -12, fa_r: 24, th_l: -6, sh_l: 2, th_r: 6, sh_r: -2 },
};
// micro-actuación (regla 5): respiración en hombros, codos vivos, cabeza que se gira apenas hacia la luz
function breathe(p, t, amt = 1, ph = 0) {
  const b = Math.sin(t * 2 * Math.PI / 3.4 + ph), q = { ...p };
  q.lean += 1.2 * b * amt; q.head += 1.8 * Math.sin(t * 1.3 + ph) * amt;
  q.ua_l += 2.5 * b * amt; q.ua_r -= 2.5 * b * amt; q.fa_l += 3 * Math.sin(t * 1.9 + ph) * amt; q.fa_r += 3 * Math.sin(t * 1.7 + ph + 1) * amt;
  return q;
}
function walk(base, ph, amp, knee = 1.3) {
  const p = { ...base }, s = Math.sin(ph), c = Math.cos(ph);
  p.th_l = base.th_l + amp * s; p.th_r = base.th_r - amp * s;
  p.sh_l = base.sh_l - amp * knee * Math.max(0, c); p.sh_r = base.sh_r - amp * knee * Math.max(0, -c);
  return p;
}

// ------------------------------------------------------------------ VALIDACIÓN y su globo
function balR(t) {
  let r = 0.3;
  for (const l of EV.likes) if (t >= l) { const u = t - l; r += 0.052 * (1 + 0.45 * Math.exp(-u / 0.09) * Math.cos(u * 38)); }
  return r;
}
function vFeetY(t) {
  if (t >= T.DROP) { const g = 2 * vFeetY(T.DROP - 1e-4) / Math.pow(T.LAND - T.DROP, 2); return Math.max(0, vFeetY(T.DROP - 1e-4) - 0.5 * g * Math.pow(t - T.DROP, 2)); }
  const u = prog(t, 0.7, 5.0);
  let y = 1.3 * u * u;
  if (t > 5.0) y = 1.3 + 0.605 * (Math.min(t, T.POP) - 5.0) - 0.05 * Math.pow(Math.min(t, T.POP) - 5.0, 2);
  return y;
}
function vAt(t) {
  const w = windAt(t);
  const r = { anchor: V3(VX0 - 0.12 * prog(t, 0.7, 5), vFeetY(t), ZA), facing: 1, pose: { ...P2.akimbo }, ik: [], alpha: 1 };
  const sway = t < T.POP ? w * (0.32 + 0.12 * Math.sin(t * 7.3)) : 0.32 * 0.9;
  r.anchor.x += t < T.DROP ? sway : 0.36;
  if (t < 0.9) r.pose = breathe(P2.akimbo, t, 0.8);
  else if (t < EV.off) {
    r.pose = mix(P2.akimbo, P2.dangle, smooth(prog(t, 0.9, 1.6)));
    let nod = 0; for (const l of EV.likes) if (t >= l && t < l + 0.4) nod = Math.max(nod, Math.sin(Math.PI * (t - l) / 0.4));
    r.pose.head -= 10 * nod; r.pose.lean -= 3 * nod;                 // cada like: barbilla arriba, pecho afuera
    r.pose.th_l += 6 * Math.sin(t * 2.1); r.pose.th_r -= 6 * Math.sin(t * 2.1 + 0.6);
    r.pose = breathe(r.pose, t, 0.7);
  } else if (t < T.POP) {
    const u = smooth(prog(t, EV.off + 0.15, EV.off + 0.6));
    r.pose = mix(P2.dangle, walk(P2.grab, t * 13, 18, 1.1), u);
    r.pose.lean += 6 * Math.sin(t * 9) * w;
  } else if (t < T.DROP) {
    r.pose = walk(P2.hang, t * 18, 16, 1.0);
  } else {
    const u = smooth(prog(t, T.DROP, T.DROP + 0.18));
    r.pose = mix(P2.hang, P2.fall, u);
    r.pose.ua_l += 30 * Math.sin(t * 31); r.pose.ua_r += 30 * Math.sin(t * 29 + 1);
  }
  return r;
}
const hipW = (a) => a.anchor.clone().add(V3(0, 0.78, 0));
function balCenter(t) {
  const v = vAt(Math.min(t, T.POP)), w = windAt(t), h = hipW(v), R = balR(t);
  const dx = w * (0.55 + 0.18 * Math.sin(t * 10.7)) + 0.05 * Math.sin(t * 1.3);
  return h.add(V3(dx, 1.38 + R * BAL_Y, 0.08));
}

// ------------------------------------------------------------------ RAÍCES
const fw = (feet, facing, f, y) => V3(feet.x + f * facing, feet.y + y, feet.z);
function shovelAt(t) {                       // punta y mango en coordenadas (adelante, arriba) desde los pies
  let tip = [0.42, 0.05], top = [0.18, 1.08], dirt = 0;
  for (const d of EV.digs) {
    if (t < d - 0.55 || t > d + 0.6) continue;
    const K = [[d - 0.55, [0.42, 0.05, 0.18, 1.08]], [d - 0.15, [0.5, 0.42, 0.26, 1.42]], [d, [0.43, -0.24, 0.18, 0.86]], [d + 0.12, [0.45, -0.18, 0.08, 0.92]],
      [d + 0.32, [0.62, 0.5, 0.05, 1.05]], [d + 0.42, [0.86, 0.34, 0.2, 1.1]], [d + 0.6, [0.42, 0.05, 0.18, 1.08]]];
    const v = [0, 1, 2, 3].map((i) => keys(K.map(([tt, a]) => [tt, a[i]]), t));
    tip = [v[0], v[1]]; top = [v[2], v[3]];
    dirt = t > d + 0.08 && t < d + 0.42 ? 1 : 0;
  }
  return { tip, top, dirt };
}
function rTop(t) {                            // altura del pilar (sube en cada bombo 12-15.5)
  let h = 0;
  for (const k of SH.grow) h += 0.3 * easeOutBack(prog(t, k - 0.02, k + 0.16));
  return h;
}
function rAt(t) {
  const r = { anchor: V3(RX0, 0, ZA), facing: -1, pose: { ...P2.ready }, ik: [], shovel: null, g: 0.35, dark: 0.8 };
  const plantT = EV.plant;
  if (t < 3.85) {
    const sv = shovelAt(t); r.shovel = sv;
    let ph = null;
    for (const d of EV.digs) if (t >= d - 0.55 && t <= d + 0.6) ph = d;
    if (ph !== null) {
      const d = ph;
      r.pose = mix(P2.ready, P2.thrust, smooth(prog(t, d - 0.15, d)));
      r.pose = mix(r.pose, P2.toss, smooth(prog(t, d + 0.12, d + 0.4)));
      r.pose = mix(r.pose, P2.ready, smooth(prog(t, d + 0.42, d + 0.6)));
    } else r.pose = breathe(P2.ready, t, 1.2);
    const A = fw(r.anchor, -1, sv.top[0], sv.top[1]), B = fw(r.anchor, -1, sv.tip[0], sv.tip[1]);
    r.ik.push({ side: 'r', target: A.clone().lerp(B, 0.06), amt: 1 }, { side: 'l', target: A.clone().lerp(B, 0.42), amt: 1 });
  } else if (t < 5.0) {
    r.pose = mix(P2.ready, P2.kneel, smooth(prog(t, 3.85, 4.2)));
    r.pose = mix(r.pose, P2.ready, smooth(prog(t, 4.75, 5.0)) * 0.6);
    const hand = fw(r.anchor, -1, 0.43, lerp(0.25, -0.02, smooth(prog(t, plantT - 0.3, plantT))) + 0.12 * smooth(prog(t, plantT + 0.15, plantT + 0.5)));
    r.ik.push({ side: 'r', target: hand, amt: smooth(prog(t, 4.0, 4.25)) * (1 - smooth(prog(t, 4.7, 4.95))) });
    r.shovel = { lying: true };
  } else {
    const st = smooth(prog(t, 5.0, 5.55));
    r.pose = mix(mix(P2.kneel, P2.ready, 0.6), P2.firm, st);
    const wu = prog(t, 5.55, 6.15);
    if (wu > 0 && wu < 1) r.pose = walk(r.pose, Math.PI * (t - 5.55) / 0.15, 16, 1.2);
    r.anchor.x = lerp(RX0, SEED.x, smooth(wu));
    r.shovel = { lying: true };
    const w = windAt(t);
    r.pose = breathe(r.pose, t, 1 - 0.5 * w, 0.5);
    r.pose.lean += 5 * w + 1.2 * Math.sin(t * 8) * w * 0.3;          // se apoya contra el viento, sin tambalearse
    if (t > T.DROP) r.pose = breathe(mix(P2.firm, P2.lookDown, smooth(prog(t, T.DROP + 0.2, 9.0)) * (1 - smooth(prog(t, 11.6, 12.3)))), t, 1, 0.5);
    if (t > 12.0) r.pose = breathe(mix(r.pose, P2.tall, smooth(prog(t, 12.0, 13.0))), t, 1, 0.5);
    if (t >= T.CUT_E) { r.facing = 1; r.pose = breathe(P2.serene, t, 1.2, 0.5); r.pose.head -= 4 * smooth(prog(t, 16, 19)); }
    r.anchor.y = t >= SH.grow[0] - 0.05 ? rTop(t) + 0.07 : 0;
    r.g = lerp(0.35, 1.9, smooth(prog(t, 8.6, 11.0))) + 0.6 * beatPulse(t);
    r.dark = 0.8 * (1 - smooth(prog(t, 8.6, 10)));
  }
  if (t < 5.0) r.g = 0.35 + (t > plantT ? 0.6 * Math.exp(-(t - plantT) / 0.4) : 0);
  return r;
}

// ------------------------------------------------------------------ planos de los actores
const _fwd = V3(0, 0, 0), _ray = new THREE.Ray(), _pln = new THREE.Plane(), _hit = V3(0, 0, 0), _inv = new THREE.Matrix4();
function placePlane(pl, center) {
  pl.center = center.clone(); pl.m.position.copy(center); pl.m.quaternion.copy(camera.quaternion); pl.m.updateMatrixWorld(true);
  camera.getWorldDirection(_fwd); _pln.setFromNormalAndCoplanarPoint(_fwd.clone().negate(), center);
  _inv.copy(pl.m.matrixWorld).invert();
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
function drawShovel(pl, r) {
  ctx = pl.g;
  let A, B;
  if (r.shovel.lying) { A = fw(V3(RX0, 0, ZA), -1, -0.2, 0.03); B = fw(V3(RX0, 0, ZA), -1, -0.2 + (-0.95), 0.05); A = V3(RX0 + 0.25, 0.04, ZA - 0.1); B = V3(RX0 + 1.15, 0.05, ZA - 0.1); }
  else { A = fw(r.anchor, -1, r.shovel.top[0], r.shovel.top[1]); B = fw(r.anchor, -1, r.shovel.tip[0], r.shovel.tip[1]); }
  const a = toPl(pl, A), b = toPl(pl, B), k = PXM * MPU;
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  const bl = 0.26 / 1.06 * L, m = [b[0] - ux * bl, b[1] - uy * bl];
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = '#120904'; ctx.lineWidth = 11 * k; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(m[0], m[1]); ctx.stroke();
  ctx.strokeStyle = '#8a6a48'; ctx.lineWidth = 6 * k; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(m[0], m[1]); ctx.stroke();
  const nx = -uy, ny = ux, bw = 0.09 / 1.06 * L;
  ctx.beginPath(); ctx.moveTo(m[0] + nx * bw, m[1] + ny * bw); ctx.lineTo(b[0] + nx * bw * 0.6, b[1] + ny * bw * 0.6); ctx.lineTo(b[0] + ux * bw * 0.5, b[1] + uy * bw * 0.5);
  ctx.lineTo(b[0] - nx * bw * 0.6, b[1] - ny * bw * 0.6); ctx.lineTo(m[0] - nx * bw, m[1] - ny * bw); ctx.closePath();
  ctx.fillStyle = '#9aa6b8'; ctx.strokeStyle = '#120904'; ctx.lineWidth = 4 * k; ctx.fill(); ctx.stroke();
  ctx.restore(); pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
}

// ------------------------------------------------------------------ pantallas (UI de likes)
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function heart(g, x, y, s) { g.beginPath(); g.moveTo(x, y + s * 0.35); g.bezierCurveTo(x - s * 1.1, y - s * 0.4, x - s * 0.45, y - s * 1.0, x, y - s * 0.4); g.bezierCurveTo(x + s * 0.45, y - s * 1.0, x + s * 1.1, y - s * 0.4, x, y + s * 0.35); g.closePath(); }
function star(g, x, y, s) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.45 : s; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); }
function drawScreens(t) {
  const g = scrCtx(), Wc = SCR.CW, Hc = SCR.CH;
  if (t < EV.off) {
    const bg = g.createLinearGradient(0, 0, 0, Hc); bg.addColorStop(0, '#0d3478'); bg.addColorStop(1, '#061a44');
    g.fillStyle = bg; g.fillRect(0, 0, Wc, Hc);
    let n = 0, beat = 0; for (const l of EV.likes) if (t >= l - 0.33) { n++; beat = Math.max(beat, Math.exp(-(t - l + 0.33) / 0.15)); }
    g.save(); g.shadowColor = '#7cc0ff'; g.shadowBlur = 30; g.fillStyle = '#8fcaff'; heart(g, Wc / 2, Hc * 0.42, 62 * (1 + 0.25 * beat)); g.fill(); g.restore();
    g.fillStyle = 'rgba(190,225,255,0.9)'; g.font = `800 46px ${FONT}`; g.textAlign = 'center';
    g.fillText(`+${(n * 1.3 + 2.4).toFixed(1)}K`, Wc / 2, Hc * 0.72);
    g.fillStyle = 'rgba(150,200,255,0.35)'; for (let i = 0; i < 3; i++) g.fillRect(40, Hc * 0.8 + i * 22, Wc - 80 - i * 40, 10);
  } else {
    g.fillStyle = '#020306'; g.fillRect(0, 0, Wc, Hc);
    const u = prog(t, EV.off, EV.off + 0.16);
    if (u < 1) { const h = Hc * (1 - u) * 0.5; g.fillStyle = `rgba(200,230,255,${1 - u})`; g.fillRect(0, Hc / 2 - h, Wc, h * 2); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(Wc * u * 0.4, Hc / 2 - 3, Wc * (1 - u * 0.8), 6); }
  }
  scrTex.needsUpdate = true;
}
const scrCtx = () => scrCanvas.getContext('2d');
function screenPos(i, t) {
  const s = SCREENS[i], v = vAt(Math.min(t, EV.off)), h = hipW(v), o = s.userData.off;
  const p = h.add(V3(o.x, o.y - 0.1, o.z)).add(V3(0.06 * Math.sin(t * 1.3 + s.userData.ph), 0.07 * Math.sin(t * 1.7 + s.userData.ph), 0));
  if (t > EV.off + 0.2) { const d = t - EV.off - 0.2; p.y -= 1.6 * d * d; p.x += (o.x > 0 ? 0.6 : -0.6) * d; p.z -= 1.2 * d; }
  return p;
}

// ------------------------------------------------------------------ cámara
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
function shotA(t) { const u = smooth(prog(t, 0, EV.off)); return { pos: V3(lerp(0.0, -0.15, u), lerp(1.25, 2.3, u), lerp(7.6, 10.8, u)), tgt: V3(lerp(0.0, -0.15, u), lerp(1.15, 2.25, u), ZA), fov: 50 }; }
function shotB(t) {
  const u = prog(t, EV.off, T.POP), v = vAt(Math.min(t, T.DROP)), h = hipW(v);
  const pos = V3(lerp(0.05, -0.05, u), lerp(1.15, 1.4, u), lerp(8.6, 7.5, easeInOut(u)));
  const tgt = V3(pos.x, h.y + 0.25, ZA);
  if (t > T.DROP) { const f = smooth(prog(t, T.DROP, T.LAND + 0.1)); tgt.y = lerp(tgt.y, 1.0, f); }
  return { pos, tgt, fov: 52 };
}
const CPOS = V3(0.35, -3.25, 10.2), CTGT = V3(0.35, -3.45, -1.6);
function shotC(t) {
  const b = shotB(T.LAND + 0.1), u = easeInOut(prog(t, T.LAND - 0.05, 11.3));
  const c = blendShot(b, { pos: CPOS.clone(), tgt: CTGT.clone(), fov: 50 }, u);
  c.pos.x += 0.25 * smooth(prog(t, 10.5, 12.2)); return c;
}
function shotD(t) {
  const u = easeInOut(prog(t, 11.9, 13.9)), top = rTop(t);
  const tgt = V3(0.45 + 0.25 * (1 - u), lerp(-3.45, -0.35 + 0.75 * top, u), lerp(-1.6, ZA, u));
  const pos = V3(0.6, tgt.y + lerp(0.2, 0.45, u), lerp(10.2, 9.0, u) - 0.25 * prog(t, 13.9, 15.5));
  return { pos, tgt, fov: 50 };
}
function shotE(t) { const u = prog(t, T.CUT_E, T.END), e = 0.65 * u + 0.35 * smooth(u); return { pos: V3(lerp(-0.05, 0.2, e), lerp(1.7, 1.95, e), lerp(12.6, 15.4, e)), tgt: V3(lerp(0.05, 0.15, e), lerp(1.75, 1.95, e), ZA), fov: 50 }; }
function blendShot(a, b, u) { return { pos: a.pos.clone().lerp(b.pos, u), tgt: a.tgt.clone().lerp(b.tgt, u), fov: lerp(a.fov, b.fov, u) }; }
function camAt(t) {
  let c;
  if (t < EV.off) c = shotA(t);
  else if (t < T.LAND - 0.05) c = shotB(t);
  else if (t < 11.9) c = shotC(t);
  else if (t < T.CUT_E) c = shotD(t);
  else c = shotE(t);
  c = { pos: c.pos.clone(), tgt: c.tgt.clone(), fov: c.fov };
  c.pos.x += n1(t) * 0.07; c.pos.y += n2(t) * 0.05;
  for (const [t0, a] of [[T.POP, 0.05], [T.DROP, 0.16], [T.LAND, 0.07]]) if (t >= t0 && t < t0 + 0.6) { const s = Math.exp(-(t - t0) / 0.13) * a; c.pos.x += Math.sin(t * 91) * s; c.pos.y += Math.cos(t * 77) * s; }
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
    SPK.push({ b, off, vx: Math.cos(a) * Math.cos(el) * sp + (b.vx || 0), vz: Math.sin(a) * Math.cos(el) * sp * 0.7, vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
}
function particlesAt(t, C, kp) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt = s ? t - s.b.t : -1;
    if (!s || !(dt >= 0 && dt < s.life)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    const pos = typeof s.b.pos === 'function' ? s.b.pos() : s.b.pos;
    pa.setXYZ(i, pos.x + s.off.x + s.vx * dt, pos.y + s.off.y + s.vy * dt - (s.b.grav ?? 2.5) * dt * dt, pos.z + s.off.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * (s.b.g ?? 1.6), cc = s.b.col;
    ca.setXYZ(i, v * cc[0], v * cc[1], v * cc[2]);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  // tierra que vuela de la pala al montón
  const da = dirtPts.geometry.attributes.position, dc = dirtPts.geometry.attributes.color, r = mulberry32(5);
  let j = 0;
  for (const d of EV.digs) for (let q = 0; q < 110 && j < DIRT_N; q++, j++) {
    const t0 = d + 0.3 + r() * 0.1, u = (t - t0) / 0.55;
    const sx = r(), sy = r(), sz = r(), dx = r();
    if (u < 0 || u > 1) { da.setXYZ(j, 0, -999, 0); continue; }
    const p0 = fw(V3(RX0, 0, ZA), -1, 0.7, 0.45), p1 = mound.position.clone().add(V3((sx - 0.5) * 0.5, 0.05, (sz - 0.5) * 0.4));
    const p = p0.clone().lerp(p1, u); p.y += Math.sin(Math.PI * u) * (0.3 + 0.3 * sy); p.x += (dx - 0.5) * 0.15 * u;
    da.setXYZ(j, p.x, p.y, p.z); const v = 0.25 + 0.15 * sy; dc.setXYZ(j, v * 1.1, v * 0.9, v * 0.75);
  }
  for (; j < DIRT_N; j++) da.setXYZ(j, 0, -999, 0);
  da.needsUpdate = true; dc.needsUpdate = true;
  // motas: neblina fría que el viento arrastra -> polvo dorado al amanecer
  const ma = motePts.geometry.attributes.position, mc = motePts.geometry.attributes.color, warm = smooth(prog(t, 12, 16));
  const wind = windAt(t);
  for (let i = 0; i < MOTE_N; i++) {
    const m = motes[i];
    const drift = (t * (0.15 + 2.6 * wind) * m.sp + m.x * 14) % 14;
    ma.setXYZ(i, C.x - 7 + drift + Math.sin(t * 0.3 * m.sp + m.ph) * 0.2, C.y - 4 + m.y * 9, C.z - 3 + m.z * 6);
    const v = (0.15 + 0.85 * m.sz) * (0.5 + 0.5 * Math.sin(t * 2 * m.sp + m.ph)) * (1 + 0.6 * kp) * (0.35 + 0.35 * wind + 0.3 * warm);
    mc.setXYZ(i, v * lerp(0.55, 1, warm), v * lerp(0.7, 0.72, warm), v * lerp(1.0, 0.35, warm));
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
  const rg = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.3, W / 2, H * 0.5, H * 0.8);
  rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, `rgba(2,2,3,${a})`);
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
}
const STREAKS = (() => { const r = mulberry32(31), a = []; for (let i = 0; i < 46; i++) a.push({ y: 260 + r() * 1400, sp: 2000 + r() * 1500, len: 180 + r() * 340, ph: r() * 3000, amp: 6 + r() * 14, f: 0.006 + r() * 0.006, w: 1.5 + r() * 2.5 }); return a; })();
function windLines(t, a, warm) {
  if (a <= 0.01) return;
  ctx.save(); ctx.lineCap = 'round';
  for (const s of STREAKS) {
    const x0 = ((s.ph + t * s.sp) % (W + 900)) - 450;
    const g = ctx.createLinearGradient(x0, 0, x0 + s.len, 0);
    const c = warm > 0.5 ? '255,214,150' : '205,228,255';
    g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(0.7, `rgba(${c},${0.55 * a})`); g.addColorStop(1, `rgba(${c},0)`);
    ctx.strokeStyle = g; ctx.lineWidth = s.w; ctx.beginPath();
    for (let k = 0; k <= 12; k++) { const x = x0 + s.len * k / 12, y = s.y + s.amp * Math.sin(x * s.f + t * 3 + s.ph); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
  }
  ctx.restore();
}
// etiquetas con clamp estricto a las zonas seguras (regla 1)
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
  sky.position.copy(camera.position); starPts.position.copy(camera.position);
  const gold = smooth(prog(t, T.DROP, T.DROP + 1.0)), dawn = smooth(prog(t, 12.0, 16.5));
  const df = t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.25) : 0, pf = t >= T.POP ? Math.exp(-(t - T.POP) / 0.07) : 0;
  const wind = windAt(t);
  // ---- cielo, niebla y luz
  skyMat.uniforms.uTop.value.copy(col('#04060c').lerp(col('#0a0810'), gold).lerp(col('#1c1626'), dawn));
  skyMat.uniforms.uHor.value.copy(col('#1d2c48').lerp(col('#2a1c18'), gold).lerp(col('#ff8f3c'), dawn));
  skyMat.uniforms.uSunAmt.value = 0.85 * dawn; skyMat.uniforms.uCold.value = 1 - gold;
  starPts.material.opacity = 1 - dawn;
  scene.fog = new THREE.FogExp2(col('#0e1626').lerp(col('#1a120c'), gold).lerp(col('#7a4524'), dawn), lerp(0.012, 0.009, dawn));
  hemi.color.copy(col('#5a7099').lerp(col('#a07a50'), gold)); hemi.intensity = 0.65 + 0.2 * gold + 0.35 * dawn;
  moon.intensity = 1.4 * (1 - gold) + 0.3;
  sunL.intensity = 2.6 * dawn; fillL.intensity = 0.8 * dawn;
  renderer.toneMappingExposure = 1.05 + 0.45 * df + 0.25 * pf;
  // ---- VALIDACIÓN, globo, pantallas
  const v = vAt(tq), R = balR(t), vOn = t < T.LAND;
  const bc = balCenter(t);
  balloon.visible = t < T.POP;
  if (balloon.visible) {
    const sq = 1 + 0.07 * wind * Math.sin(t * 23), sk = 1 / Math.sqrt(sq);
    balloon.position.copy(bc); balMesh.scale.set(R * sq, R * sk, R * sk); knot.position.set(0, -R * BAL_Y - 0.03, 0);
    balloon.rotation.z = -0.35 * wind * (0.8 + 0.2 * Math.sin(t * 9));
    let nc = 0, cf = 0; for (const cT of EV.cracks) if (t >= cT) { nc++; cf = Math.max(cf, Math.exp(-(t - cT) / 0.08)); }
    if (balMat.userData.nc !== nc) { drawBalloonCracks(nc); balMat.userData.nc = nc; }
    balMat.uniforms.uCA.value = nc ? 1 : 0; balMat.uniforms.uFlash.value = cf + 0.8 * Math.exp(-Math.abs(t - T.POP) / 0.03) * (t > T.POP - 0.06 ? 1 : 0);
    balMat.uniforms.uOn.value = t < EV.off ? 1 : 0.5;
    balGlow.visible = true; balGlow.position.copy(bc).add(V3(0, 0, -0.3)); balGlow.quaternion.copy(camera.quaternion); balGlow.scale.setScalar(R * 4.2);
    balGlow.material.opacity = (t < EV.off ? 0.55 : 0.35) + 0.3 * cf;
  } else balGlow.visible = false;
  blueL.position.copy(bc); blueL.intensity = balloon.visible ? (t < EV.off ? 9 : 5) + 6 * balMat.uniforms.uFlash.value : 14 * pf;
  drawScreens(t);
  SCREENS.forEach((s, i) => {
    const p = screenPos(i, t), u = s.userData; s.position.copy(p);
    const look = camera.position.clone().lerp(hipW(v).add(V3(0, 0.6, 0)), 0.35); s.lookAt(look);
    if (t > EV.off + 0.2) { const d = t - EV.off - 0.2; s.rotation.z += d * (i % 2 ? 2 : -2); s.rotation.x += d * 1.5; }
    const fade = 1 - smooth(prog(t, EV.off + 0.25, EV.off + 0.85));
    s.visible = fade > 0.01; u.s.material.opacity = fade; u.gl.material.opacity = t < EV.off ? 0.45 + 0.15 * Math.sin(t * 3 + i) : 0.6 * (1 - prog(t, EV.off, EV.off + 0.2));
  });
  // fragmentos del POP y del cuerpo
  const shards = (list, t0, origin, spMul, gold2) => list.forEach((s) => {
    const u = s.userData, dt = t - t0;
    if (dt < 0 || dt > u.life) { s.visible = false; return; }
    s.visible = true;
    s.position.copy(origin).addScaledVector(u.dir, u.sp * spMul * dt * (1 - 0.3 * dt)); s.position.y -= 1.6 * dt * dt; s.position.x += 0.8 * dt * (gold2 ? -0.8 : 0.4);
    s.rotation.set(u.w.x * dt, u.w.y * dt, u.w.z * dt); s.material.opacity = Math.pow(1 - dt / u.life, 1.2);
  });
  const popC = balCenter(T.POP - 1e-3);
  shards(POPSH, T.POP, popC, 0.8, false);
  shards(BODYSH, T.LAND, V3(vAt(T.LAND).anchor.x, 0.5, ZA), 0.55, true);
  // piel del globo desinflado: cae aleteando y queda tirada a la izquierda
  skin.visible = t >= T.POP;
  if (skin.visible) {
    const u = prog(t, T.POP, 9.62), e = 1 - Math.pow(1 - u, 1.6), end = V3(-1.75, 0.045, ZA + 0.2);
    skin.position.copy(popC.clone().lerp(end, e)); skin.position.x += 0.3 * Math.sin((t - T.POP) * 6.5) * (1 - u);
    skin.rotation.set(0.9 * Math.sin((t - T.POP) * 5) * (1 - u), 0.6 + (t - T.POP) * 1.2 * (1 - u), 0.7 * Math.cos((t - T.POP) * 4) * (1 - u));
    const s = lerp(1.5, 1, u); skin.scale.set(s, s, s);
  }
  // ---- tierra: hoyo, montón, corte transversal, raíces, pilar
  let dug = 0; for (const d of EV.digs) dug += smooth(prog(t, d, d + 0.2));
  const filled = smooth(prog(t, EV.plant + 0.1, EV.plant + 0.5));
  hole.scale.setScalar(Math.max(0.001, 0.05 * dug * (1 - filled))); hole.visible = dug > 0 && filled < 1;
  mound.scale.set(0.12 + 0.07 * dug, 0.03 + 0.03 * dug + 0.03 * filled, 0.12 + 0.06 * dug);
  const reveal = smooth(prog(t, 8.55, 9.2));
  frontMat.uniforms.uOp.value = lerp(0.999, 0.4, reveal); frontMat.transparent = true;
  frontMat.uniforms.uGlow.value = reveal * (0.6 + 0.6 * kp);
  backMat.uniforms.uGlow.value = reveal * 0.5;
  rootUniforms.uReveal.value = (ROOT.maxD + 0.8) * easeInOut(prog(t, 8.6, 11.6));
  rootUniforms.uBright.value = 0.85 + 0.35 * dawn + 0.25 * kp; rootUniforms.uT.value = t;
  const vp = 16;
  const active = [];
  for (const k of KICKS) { const front = (k - t) * vp; if (front > -2.5 && front < ROOT.maxD + 1 && k > 8.4) active.push([front, (SH.grow.includes(k) ? 1.5 : 0.75) * (front < 0 ? Math.exp(front / 0.8) : 1)]); }
  for (let i = 0; i < NPULSE; i++) { const a = active[i]; rootUniforms.uP.value[i] = a ? a[0] : -99; rootUniforms.uPA.value[i] = a ? a[1] * smooth(prog(t, 8.6, 9.6)) : 0; }
  edgeMat.color.copy(col('#9cc8ff').lerp(col('#ffc66a'), gold)); edgeGlow.material.uniforms.uCol.value.copy(col('#6fa8ff').lerp(col('#ffae45'), gold));
  edgeGlow.material.uniforms.uOp.value = 0.35 + 0.35 * gold + 0.3 * kp;
  const top = rTop(t);
  pillar.visible = t > 8.6; pillar.position.y = top;
  for (const ch of pillar.children) if (ch.userData.y !== undefined || ch.type === 'LineSegments') ch.visible = top + ch.position.y > -0.22;
  pilMat.emissiveIntensity = 0.45 + 0.9 * pulseFrom(SH.grow, t, 0.18) + 0.35 * kp + 0.25 * dawn;
  pilEdge.opacity = 0.5 + 0.5 * kp;
  goldL.position.copy(SEED).add(V3(0, top + 0.8, 0.9)); goldL.intensity = (t > 8.6 ? 6 + 6 * kp + 6 * dawn : 0) + (t > EV.plant ? 3 * Math.exp(-(t - EV.plant) / 0.4) : 0);
  // ---- héroe RAÍCES
  const r = rAt(tq);
  particlesAt(t, c.tgt, kp);
  // ---- personajes en sus planos 3D (oclusión real con el suelo)
  const coldRim = { col: 'rgba(165,212,255,0.95)', dx: -1.5, dy: -1.6, wid: 1.4, blur: 4, a: 1 };
  if (vOn) {
    const Jv = drawOnPlane(PL_V, v, fr, 11, { color: '#e2ecff', back: '#a9bbdc', ink: '#08101e', glow: 'rgba(90,160,255,0.45)', rim: { ...coldRim, dy: -2.0, a: 1 } });
    PL_V.m.visible = true;
    PL_V.J = Jv;
  } else PL_V.m.visible = false;
  const warmRim = t >= T.CUT_E ? { col: 'rgba(255,196,110,0.95)', dx: 1.9, dy: -0.8, wid: 1.5, blur: 6, a: 1 } : { col: 'rgba(255,190,90,0.9)', dx: 0.6, dy: 1.6, wid: 1.3, blur: 6, a: gold };
  const rim = t < T.DROP ? { ...coldRim, a: 0.85 } : warmRim;
  const Jr = drawOnPlane(PL_R, r, fr, 1, { color: t < 8.6 ? '#ddd3c3' : '#f3e8d4', rim, glow: t < T.DROP ? 'rgba(140,180,255,0.25)' : 'rgba(255,180,90,0.3)' });
  if (r.shovel) drawShovel(PL_R, r);
  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  // ---- cuerda del globo (2D, del ombligo al nudo)
  if (balloon.visible && vOn) {
    const h = S(hipW(v).add(V3(0.02, 0.02, 0))), kn = S(bc.clone().add(V3(0, -R * BAL_Y - 0.06, 0)));
    const mx = (h[0] + kn[0]) / 2 + 18 * Math.sin(t * 6) * (0.3 + wind), my = (h[1] + kn[1]) / 2;
    ctx.save(); ctx.strokeStyle = 'rgba(8,14,28,0.95)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(h[0], h[1]); ctx.quadraticCurveTo(mx, my, kn[0], kn[1]); ctx.stroke();
    ctx.strokeStyle = 'rgba(190,225,255,0.95)'; ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore();
  }
  // ---- corazones/aplausos que vuelan de las pantallas al globo
  if (t < EV.off + 0.1) {
    EV.likes.forEach((l, i) => {
      const u = (t - (l - 0.33)) / 0.33; if (u < 0 || u > 1.15) return;
      const a = S(screenPos(i % 5, l - 0.33)), b = S(bc), e = easeIn(Math.min(1, u));
      const x = lerp(a[0], b[0], e) + Math.sin(u * 7 + i) * 18, y = lerp(a[1], b[1], e) - Math.sin(Math.PI * Math.min(1, u)) * 60;
      ctx.save(); ctx.globalAlpha = u > 1 ? 1 - (u - 1) / 0.15 : 1; ctx.shadowColor = 'rgba(80,160,255,1)'; ctx.shadowBlur = 20; ctx.fillStyle = '#86c6ff';
      heart(ctx, x, y, 24 * (1 - 0.3 * e)); ctx.fill(); ctx.restore();
      if (u >= 1) halo(b[0], b[1] + 30, 140, '120,190,255', 0.5 * (1 - (u - 1) / 0.15));
    });
    for (const cT of EV.claps) {
      const u = (t - cT) / 0.6; if (u < 0 || u > 1) continue;
      for (const i of [0, 1, 3]) {
        const p = S(screenPos(i, t)), r2 = mulberry32(i * 7 + Math.round(cT * 10));
        for (let q = 0; q < 7; q++) {
          const a = r2() * Math.PI * 2, d = 40 + 120 * easeOut(u) * (0.6 + r2() * 0.6);
          ctx.save(); ctx.globalAlpha = 1 - u; ctx.fillStyle = q % 2 ? '#bfe0ff' : '#6fb4ff'; ctx.shadowColor = '#5aa8ff'; ctx.shadowBlur = 12;
          star(ctx, p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d, 11 * (1 - 0.5 * u)); ctx.fill(); ctx.restore();
        }
      }
    }
  }
  // ---- luces 2D
  if (balloon.visible) { const b = S(bc); halo(b[0], b[1], 520 * R * (camera.fov / 50), '60,130,255', 0.22 + 0.25 * balMat.uniforms.uFlash.value); }
  if (t >= T.POP && t < T.POP + 0.5) {
    const p = S(popC), u = (t - T.POP) / 0.5;
    halo(p[0], p[1], 560, '170,215,255', 0.95 * Math.exp(-(t - T.POP) / 0.07));
    ctx.save(); ctx.globalAlpha = 1 - u; ctx.strokeStyle = 'rgba(210,235,255,0.95)'; ctx.lineWidth = 10 * (1 - u) + 2; ctx.shadowColor = '#8cc4ff'; ctx.shadowBlur = 24;
    ctx.beginPath(); ctx.arc(p[0], p[1], 60 + 520 * easeOut(u), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  if (t >= T.LAND && t < T.LAND + 0.5) { const p = S(V3(vAt(T.LAND).anchor.x, 0.4, ZA)); halo(p[0], p[1], 380, '150,200,255', 0.9 * Math.exp(-(t - T.LAND) / 0.1)); }
  if (t >= EV.plant && t < EV.plant + 1.2) { const p = S(SEED); halo(p[0], p[1], 120, '255,190,90', 0.9 * Math.exp(-(t - EV.plant) / 0.35)); }
  if (Jr) {
    const ch = S(plToW(PL_R, [lerp(Jr.sh[0], Jr.hip[0], 0.3), lerp(Jr.sh[1], Jr.hip[1], 0.3)]));
    if (t > 8.6) halo(ch[0], ch[1], 160, '255,175,70', Math.min(0.5, 0.08 * r.g));
  }
  if (t > 8.6) { const p = S(SEED.clone().add(V3(0, top, 0))); halo(p[0], p[1], 300, '255,190,90', 0.35 * pulseFrom(KICKS, t, 0.15) + 0.6 * pulseFrom(SH.grow, t, 0.14)); }

  // ---- viento visible
  windLines(t, t < T.DROP ? wind : wind * 0.8, dawn);

  // ---- grading
  ctx.globalCompositeOperation = 'multiply';
  const gc = [lerp(196, 255, gold), lerp(214, 236, gold), lerp(246, 208, gold)].map(Math.round);
  ctx.fillStyle = `rgb(${gc.join(',')})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  if (df > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,185,95,${0.55 * df})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (Math.abs(t - EV.off) < 0.04 || Math.abs(t - T.CUT_E) < 0.04) { const tc = Math.abs(t - EV.off) < 0.04 ? EV.off : T.CUT_E; ctx.fillStyle = `rgba(0,0,0,${0.85 * (1 - Math.abs(t - tc) / 0.04)})`; ctx.fillRect(0, 0, W, H); }
  vignette(lerp(0.55, 0.42, gold));

  // ---- etiquetas (clamp a márgenes T2)
  const aV = smooth(prog(t, 0.3, 0.6)) * (1 - smooth(prog(t, T.LAND - 0.1, T.LAND + 0.1)));
  if (vOn && PL_V.J) { const f = S(v.anchor.clone().add(V3(0, -0.32, 0))); label('VALIDACIÓN', f[0], f[1], aV, '150,200,255'); }
  const aR = smooth(prog(t, 0.3, 0.6)) * (1 - smooth(prog(t, 8.5, 8.8)));
  { const hd = S(r.anchor.clone().add(V3(0, 2.25, 0))); label('RAÍCES', hd[0], hd[1], aR, '255,204,120'); }

  // ---- textos (degradado oscuro detrás: regla 2)
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.22, `rgba(5,3,3,${0.62 * a})`); g.addColorStop(0.78, `rgba(5,3,3,${0.62 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 4.75, 5.0)));
  band(220, 350, aIntro);
  caption('LO QUE SUBE CON APLAUSOS...', 302, aIntro, '#e6eefb', 56);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.12)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.12));
  band(222, a2 > 0 ? 560 : 400, Math.max(a1, a2));
  caption('CAE CUANDO SE APAGA EL RUIDO.', 318, a1, '#f4e7cf', 52, pop(SH.txt1));
  caption('CONSTRUYE RAÍCES,', 420, a2, '#ffcf73', 64, pop(SH.txt2));
  caption('NO APLAUSOS.', 498, a2, '#ffcf73', 64, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__labels = LABEL_BOXES.slice();
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop; T.POP = SH.pop; T.LAND = SH.land;
  KICKS = SH.kicks.map((k) => k.t);
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  const GOLD = [1.0, 0.68, 0.3], ICE = [0.55, 0.8, 1.0];
  SPB = [];
  SPB.push({ t: T.POP, pos: balCenter(T.POP - 1e-3), n: 420, sp: 3.2, up: 0.3, life: 0.9, g: 1.6, col: ICE, grav: 1.2, rad: 0.6, hy: 0.6 });
  SPB.push({ t: T.LAND, pos: V3(vAt(T.LAND).anchor.x, 0.5, ZA), n: 380, sp: 1.6, up: 0.6, life: 1.2, g: 1.4, col: ICE, grav: 0.4, rad: 0.3, hy: 1.0, vx: -0.6 });
  SPB.push({ t: EV.plant, pos: SEED.clone().add(V3(0, 0.03, 0)), n: 60, sp: 0.5, up: 0.4, life: 0.7, g: 1.6, col: GOLD, grav: 1.5 });
  SPB.push({ t: T.DROP, pos: SEED.clone().add(V3(0, 0.05, 0)), n: 300, sp: 2.0, up: 1.0, life: 1.2, g: 1.6, col: GOLD, grav: 1.0, rad: 1.5 });
  for (const k of SH.grow) SPB.push({ t: k, pos: SEED.clone().add(V3(0, 0, 0)), n: 140, sp: 1.6, up: 0.9, life: 0.9, g: 1.8, col: GOLD, grav: 1.6, rad: 0.45 });
  SPB.push({ t: SH.txt1, pos: SEED.clone().add(V3(0, 2.3, 0)), n: 220, sp: 1.4, up: 0.6, life: 1.8, g: 1.2, col: GOLD, grav: 0.3, rad: 0.5 });
  buildSparks();
  return { SH, kicks: KICKS.length, maxD: ROOT.maxD };
};
window.__ready = true;
