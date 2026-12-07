// PILOTO 11 (ES) - "EL MAR NUNCA SE CALMÓ"
// Océano nocturno en tormenta: un bote de madera bajo un foco volumétrico; una lancha de neón huye de las nubes.
// Una ola gigante parte el remo; él lo suelda con oro (kintsugi), rompe la cresta en el drop y cada remada deja
// ondas doradas sobre el agua negra. Final: la lancha parada en la niebla azul, él navega hacia el amanecer.
// Three.js (mar 3D con shader propio, bote, lancha, lluvia, 30 fps) + stickman 2D de tinta (12 fps) en un plano dentro del bote.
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
function woodCanvas(seed, base = [112, 74, 44], planks = 7, size = 512) {
  const r = mulberry32(seed);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const ph = size / planks;
  for (let p = 0; p < planks; p++) {
    const v = (r() - 0.5) * 30;
    g.fillStyle = `rgb(${base[0] + v},${base[1] + v * 0.7},${base[2] + v * 0.5})`; g.fillRect(0, p * ph, size, ph);
    for (let k = 0; k < 26; k++) {                     // veta
      const y0 = p * ph + r() * ph, a = r() * 0.4;
      g.strokeStyle = `rgba(${r() < 0.5 ? '40,22,10' : '170,120,80'},${0.12 + r() * 0.22})`; g.lineWidth = 0.6 + r() * 1.6;
      g.beginPath(); for (let x = 0; x <= size; x += 16) { const y = y0 + Math.sin(x * 0.02 + k) * 3 * a + Math.sin(x * 0.07 + k * 2) * 1.2; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    }
    g.fillStyle = 'rgba(14,8,4,0.85)'; g.fillRect(0, p * ph, size, 2.5);  // junta entre tablas
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(20,12,6,${0.25 * r()})`; g.beginPath(); g.ellipse(r() * size, r() * size, 3 + r() * 8, 1.5 + r() * 3, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ------------------------------------------------------------------ cielo con nubes de tormenta (se abren hacia el sol)
const NOISE_GLSL = `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }`;
const skyMat = new THREE.ShaderMaterial({
  uniforms: {
    uTop: { value: col('#04070c') }, uHor: { value: col('#0d1520') }, uSun: { value: V3(0.55, 0.07, -0.83).normalize() }, uSunAmt: { value: 0 },
    uCloud: { value: 0.9 }, uOpen: { value: 0 }, uCloudCol: { value: col('#0b0f16') }, uCold: { value: col('#1a2a40') }, uColdAmt: { value: 0 }, uT: { value: 0 },
  },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSun; uniform float uSunAmt; uniform float uCloud; uniform float uOpen;
    uniform vec3 uCloudCol; uniform vec3 uCold; uniform float uColdAmt; uniform float uT; varying vec3 vD;
    ${NOISE_GLSL}
    void main(){
      vec3 d = normalize(vD); float h = d.y;
      float hz = pow(1.0 - clamp(h, 0.0, 1.0), 5.0);
      vec3 c = mix(uTop, uHor, hz);
      float s = max(dot(d, uSun), 0.0);
      float disc = smoothstep(0.99500, 0.99590, s);
      c += uSunAmt * (vec3(1.0, 0.5, 0.12) * disc * 1.8 + vec3(1.0, 0.45, 0.12) * pow(s, 40.0) * 1.1 + vec3(1.0, 0.42, 0.14) * pow(s, 4.0) * 0.45);
      if (h > -0.02) {
        vec2 cp = d.xz / (max(h, 0.0) + 0.1) * 0.9 + vec2(uT * 0.05, uT * 0.01);
        float n = fbm(cp);
        float sunw = smoothstep(0.2, 0.95, s);
        float cover = uCloud * (1.0 - uOpen * (0.25 + 0.75 * sunw));
        float cl = smoothstep(1.0 - cover - 0.12, 1.0 - cover + 0.22, n) * smoothstep(-0.02, 0.1, h);
        vec3 cc = uCloudCol * (0.55 + 0.7 * n) + uSunAmt * vec3(1.0, 0.5, 0.2) * pow(s, 3.0) * 0.9 * (1.1 - n);
        c = mix(c, cc, cl);
      }
      float side = smoothstep(0.15, -0.6, dot(normalize(vec2(d.x, d.z) + 1e-5), normalize(uSun.xz)));
      c = mix(c, uCold, uColdAmt * side * 0.75 * (1.0 - clamp(h * 2.0, 0.0, 0.6)));
      if (h < 0.0) c *= 0.6;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 64, 32), skyMat);
sky.renderOrder = -10; scene.add(sky);

// ------------------------------------------------------------------ el mar (altura analítica compartida JS/GLSL)
const RIP_N = 12;
const WAVE_GLSL = `
uniform float uT; uniform float uXc; uniform float uA; uniform float uStorm; uniform float uCalm;
float hS(vec2 p){ return 0.34 * sin(0.55 * p.x + 0.30 * p.y - 1.7 * uT) + 0.21 * sin(0.93 * p.x - 0.47 * p.y - 2.2 * uT + 1.3)
  + 0.12 * sin(1.71 * p.x + 1.13 * p.y - 3.0 * uT + 0.7) + 0.06 * sin(2.93 * p.x - 1.87 * p.y - 4.1 * uT + 2.1); }
float hC(vec2 p){ return 0.05 * sin(1.3 * p.x + 0.4 * p.y - 1.1 * uT) + 0.03 * sin(-0.7 * p.x + 1.6 * p.y - 1.4 * uT + 2.0); }
float hG(vec2 p){ float d = p.x - uXc; float w = d < 0.0 ? 2.6 : 4.6;
  return uA * exp(-(d * d) / (w * w)) * (1.0 + 0.1 * sin(0.21 * p.y + 0.8)) * exp(-max(abs(p.y) - 30.0, 0.0) / 15.0); }
float Hw(vec2 p){ return uStorm * hS(p) + uCalm * hC(p) + hG(p); }`;
const waterMat = new THREE.ShaderMaterial({
  uniforms: {
    uT: { value: 0 }, uXc: { value: 20 }, uA: { value: 0 }, uStorm: { value: 1 }, uCalm: { value: 0 },
    uTop: { value: col('#04070c') }, uHor: { value: col('#0d1520') }, uSun: { value: V3(0.55, 0.07, -0.83).normalize() }, uSunAmt: { value: 0 },
    uMoon: { value: V3(-0.3, 0.4, -0.85).normalize() }, uMoonCol: { value: col('#8fa6c8') },
    uDeep: { value: col('#03060a') }, uSSS: { value: col('#0c2a33') }, uFoamCol: { value: col('#a9b9c9') },
    uSpotP: { value: V3(0, 7, 0) }, uSpotCol: { value: col('#9fb6d6') }, uSpotR: { value: 2.2 },
    uFogCol: { value: col('#0a0f18') }, uFogD: { value: 0.035 }, uRain: { value: 1 },
    uRip: { value: Array.from({ length: RIP_N }, () => new THREE.Vector4(0, 0, -99, 0)) },
  },
  vertexShader: `${WAVE_GLSL}
    varying vec3 vW;
    void main(){ vec4 w = modelMatrix * vec4(position, 1.0); w.y = Hw(w.xz); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `${WAVE_GLSL}
    uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSun; uniform float uSunAmt; uniform vec3 uMoon; uniform vec3 uMoonCol;
    uniform vec3 uDeep; uniform vec3 uSSS; uniform vec3 uFoamCol; uniform vec3 uSpotP; uniform vec3 uSpotCol; uniform float uSpotR;
    uniform vec3 uFogCol; uniform float uFogD; uniform float uRain; uniform vec4 uRip[${RIP_N}];
    varying vec3 vW;
    ${NOISE_GLSL}
    float hh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.7); }
    vec3 skyC(vec3 d){ float hz = pow(1.0 - clamp(d.y, 0.0, 1.0), 5.0); vec3 c = mix(uTop, uHor, hz);
      float s = max(dot(d, uSun), 0.0); c += uSunAmt * (vec3(1.0, 0.45, 0.12) * pow(s, 40.0) * 1.1 + vec3(1.0, 0.42, 0.14) * pow(s, 4.0) * 0.45); return c; }
    void main(){
      vec2 p = vW.xz; float e = 0.05;
      float h0 = Hw(p);
      vec3 N = normalize(vec3(-(Hw(p + vec2(e, 0.0)) - h0) / e, 1.0, -(Hw(p + vec2(0.0, e)) - h0) / e));
      float ch = uStorm * 0.75 + uCalm * 0.45 + 0.1;
      vec2 q1 = vec2(0.81 * p.x + 0.59 * p.y, -0.59 * p.x + 0.81 * p.y), q2 = vec2(0.31 * p.x - 0.95 * p.y, 0.95 * p.x + 0.31 * p.y);
      float n1 = fbm(q1 * 2.3 + vec2(uT * 0.9, 0.0)), n2 = fbm(q2 * 3.1 - vec2(0.0, uT * 1.1));
      N = normalize(N + ch * vec3(0.05 * sin(7.1 * p.x + 3.3 * p.y - 6.0 * uT) + 0.03 * sin(-5.3 * q1.x + 8.7 * q2.y - 7.3 * uT) + 0.12 * (n1 - 0.5),
                                  0.0, 0.05 * sin(6.3 * q2.x - 2.9 * p.x - 5.1 * uT) + 0.03 * sin(9.1 * q1.y + 4.2 * p.y - 8.0 * uT) + 0.12 * (n2 - 0.5)));
      vec3 V = normalize(cameraPosition - vW);
      float fr = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
      vec3 R = reflect(-V, N); R.y = abs(R.y);
      float crest = uA > 0.05 ? clamp(hG(p) / uA, 0.0, 1.0) : 0.0;
      vec3 c = uDeep * (0.3 + 0.5 * max(N.y, 0.0)) + uSSS * pow(crest, 2.0) * (0.4 + 0.6 * max(dot(-V, N) + 0.6, 0.0));
      c = mix(c, skyC(R), fr * 0.75);
      float rs = max(dot(R, uSun), 0.0);
      c += vec3(1.0, 0.6, 0.25) * uSunAmt * (pow(rs, 220.0) * 5.0 + pow(rs, 28.0) * 0.6);
      c += uMoonCol * pow(max(dot(R, uMoon), 0.0), 160.0) * 0.35;
      vec2 dd = p - uSpotP.xz; float pool = exp(-dot(dd, dd) / (uSpotR * uSpotR));
      vec3 Ls = normalize(uSpotP - vW);
      c += uSpotCol * pool * (0.1 * max(dot(N, Ls), 0.0) + 1.8 * pow(max(dot(reflect(-Ls, N), V), 0.0), 60.0));
      float nz = 0.5 + 0.5 * sin(13.0 * p.x + 7.0 * sin(3.1 * p.y + uT)) * sin(11.0 * p.y + 5.0 * sin(2.3 * p.x) - uT);
      float foam = smoothstep(0.94, 0.997, crest) * smoothstep(0.4, 1.4, uA) * (0.35 + 0.7 * nz * nz);
      foam += smoothstep(0.5, 0.7, hS(p)) * uStorm * 0.3 * nz * nz;
      foam = clamp(foam, 0.0, 1.0);
      c = mix(c, uFoamCol * (0.35 + 0.8 * pool), foam * 0.75);
      float g = 0.0;
      for (int i = 0; i < ${RIP_N}; i++) {
        vec4 r = uRip[i]; float a = uT - r.z;
        if (a < 0.0 || r.w <= 0.0) continue;
        float d = length(p - r.xy); float f = exp(-a / 1.7) * r.w * smoothstep(0.0, 0.08, a);
        for (int k = 0; k < 3; k++) { float rr = a * 1.3 - float(k) * 0.45; if (rr < 0.0) continue; float w = 0.045 + 0.02 * rr;
          g += f * exp(-pow((d - rr) / w, 2.0)) * (1.0 - 0.28 * float(k)); }
      }
      c += vec3(1.0, 0.6, 0.18) * g * 2.6;
      vec2 cell = floor(p * 6.0); vec2 fc = fract(p * 6.0) - 0.5; float tk = floor(uT * 14.0);
      float drop = step(0.96, hh(cell + tk * 1.37)) * smoothstep(0.14, 0.05, length(fc)) * uRain;
      c += uSpotCol * drop * 0.25 * (0.3 + pool) + vec3(0.25, 0.3, 0.38) * drop * 0.05;
      float dist = length(cameraPosition - vW); float ff = 1.0 - exp(-pow(dist * uFogD, 2.0));
      c = mix(c, uFogCol, ff);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  fog: false,
});
// malla polar alrededor de la cámara: densa cerca, hasta el horizonte
const water = (() => {
  const NR = 170, NA = 360, pos = [], idx = [];
  pos.push(0, 0, 0);
  for (let i = 1; i <= NR; i++) { const r = 0.12 * i + 1e-4 * i * i * i; for (let j = 0; j < NA; j++) { const a = j / NA * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
  for (let j = 0; j < NA; j++) idx.push(0, 1 + (j + 1) % NA, 1 + j);
  for (let i = 1; i < NR; i++) for (let j = 0; j < NA; j++) {
    const a = 1 + (i - 1) * NA + j, b = 1 + (i - 1) * NA + (j + 1) % NA, c = a + NA, d = b + NA;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, waterMat); m.frustumCulled = false; scene.add(m); return m;
})();
// misma altura en JS (para el bote y las partículas)
const WS = { t: 0, xc: 20, A: 0, storm: 1, calm: 0 };
const hS = (x, z, t) => 0.34 * Math.sin(0.55 * x + 0.30 * z - 1.7 * t) + 0.21 * Math.sin(0.93 * x - 0.47 * z - 2.2 * t + 1.3)
  + 0.12 * Math.sin(1.71 * x + 1.13 * z - 3.0 * t + 0.7) + 0.06 * Math.sin(2.93 * x - 1.87 * z - 4.1 * t + 2.1);
const hC = (x, z, t) => 0.05 * Math.sin(1.3 * x + 0.4 * z - 1.1 * t) + 0.03 * Math.sin(-0.7 * x + 1.6 * z - 1.4 * t + 2.0);
function hG(x, z, s) { const d = x - s.xc, w = d < 0 ? 2.6 : 4.6; return s.A * Math.exp(-(d * d) / (w * w)) * (1 + 0.1 * Math.sin(0.21 * z + 0.8)) * Math.exp(-Math.max(Math.abs(z) - 30, 0) / 15); }
const Hw = (x, z, s) => s.storm * hS(x, z, s.t) + s.calm * hC(x, z, s.t) + hG(x, z, s);

// ------------------------------------------------------------------ cascos (loft por secciones)
function hullGeo(L, Wd, Hd, sheer, opt = {}) {
  const n = 30, m = 12, pos = [], uv = [], idx = [];
  const half = (s) => Wd / 2 * Math.pow(Math.max(1 - (opt.transom && s < 0 ? (s * 0.35) ** 2 : s * s), 0), 0.55);
  const gun = (s) => Hd + sheer * s * s + (opt.bowRise ? opt.bowRise * Math.max(s, 0) ** 3 : 0);
  for (let i = 0; i <= n; i++) {
    const s = -1 + 2 * i / n, x = s * L / 2, w = half(s), gy = gun(s);
    for (let j = 0; j <= m; j++) {
      const th = -Math.PI / 2 + Math.PI * j / m;
      const vee = opt.vee ? Math.pow(Math.abs(Math.sin(th)), 0.6) : (1 - Math.cos(th));
      pos.push(x, gy * (opt.vee ? (1 - Math.cos(th)) * 0.5 + vee * 0.5 : vee), w * Math.sin(th));
      uv.push(i / n * (L / 1.2), j / m * 2);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return { g, half, gun };
}
// ------------------------------------------------------------------ el bote de madera (x: proa, y: arriba, z: hacia la cámara)
const BOAT = { L: 3.2, Wd: 1.25, Hd: 0.55, FLOOR: 0.15, SEAT: 0.36, DRAFT: 0.2 };
const boat = new THREE.Group(); scene.add(boat);
{
  const wt = woodCanvas(11, [104, 66, 38], 7); wt.repeat.set(1, 1);
  const hull = hullGeo(BOAT.L, BOAT.Wd, BOAT.Hd, 0.14);
  BOAT.half = hull.half; BOAT.gun = hull.gun;
  const mHull = new THREE.MeshStandardMaterial({ map: wt, color: col('#c49a72'), roughness: 0.45, metalness: 0.08, side: THREE.DoubleSide });
  boat.add(new THREE.Mesh(hull.g, mHull));
  // suelo interior (tablas) por encima de la línea de agua
  const th = (s) => Math.acos(clamp(1 - BOAT.FLOOR / hull.gun(s), -1, 1));
  const sh = new THREE.Shape(); const pts = [];
  for (let i = 0; i <= 24; i++) { const s = -0.94 + 1.88 * i / 24; pts.push([s * BOAT.L / 2, hull.half(s) * Math.sin(th(s))]); }
  pts.forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z));
  for (let i = pts.length - 1; i >= 0; i--) sh.lineTo(pts[i][0], -pts[i][1]);
  const fg = new THREE.ShapeGeometry(sh); fg.rotateX(Math.PI / 2);
  const ft = woodCanvas(12, [86, 56, 34], 6); ft.repeat.set(0.6, 0.9);
  const floor = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: ft, color: col('#a27a58'), roughness: 0.3, metalness: 0.15, side: THREE.DoubleSide }));
  floor.position.y = BOAT.FLOOR; boat.add(floor);
  // banco
  const sw = 2 * hull.half(-0.09) * Math.sin(Math.acos(clamp(1 - BOAT.SEAT / hull.gun(-0.09), -1, 1)));
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, sw), mHull); seat.position.set(-0.15, BOAT.SEAT - 0.025, 0); boat.add(seat);
  const seat2 = seat.clone(); seat2.position.x = 1.0; seat2.scale.z = 0.78; boat.add(seat2);
  // regalas (borde superior oscuro)
  const mRail = new THREE.MeshStandardMaterial({ color: col('#3a2414'), roughness: 0.5 });
  for (const sd of [1, -1]) {
    const cp = []; for (let i = 0; i <= 30; i++) { const s = -0.99 + 1.98 * i / 30; cp.push(V3(s * BOAT.L / 2, hull.gun(s), sd * hull.half(s))); }
    boat.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cp), 60, 0.028, 6, false), mRail));
  }
  // cuadernas interiores
  for (const s of [-0.6, -0.3, 0.25, 0.55]) {
    const cp = []; for (let j = 0; j <= 12; j++) { const a = -Math.PI / 2 + Math.PI * j / 12; cp.push(V3(s * BOAT.L / 2, hull.gun(s) * (1 - Math.cos(a)) + 0.01, 0.97 * hull.half(s) * Math.sin(a))); }
    const rb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cp), 24, 0.018, 5, false), mRail); boat.add(rb);
  }
}
// planos con textura de lienzo: el stickman (dentro del bote) y el remo (por fuera, lado cámara)
const PL = { SZ: 3.4, CW: 2048 };
function canvasPlane(cy, z, order) {
  const c = document.createElement('canvas'); c.width = c.height = PL.CW;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(PL.SZ, PL.SZ), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }));
  m.position.set(0, cy, z); m.renderOrder = order; boat.add(m);
  return { c, g: c.getContext('2d'), tex, m, cy, z };
}
const HERO_PL = canvasPlane(1.05, 0.02, 2), OAR_PL = canvasPlane(0.85, 0.78, 3);
const toPx = (pl, x, y) => [(x / PL.SZ + 0.5) * PL.CW, (0.5 - (y - pl.cy) / PL.SZ) * PL.CW];
const PXM = PL.CW / PL.SZ;

// ------------------------------------------------------------------ la lancha de neón
const SPEED = new THREE.Group(); scene.add(SPEED);
const NEON = [];
{
  const hull = hullGeo(6.8, 2.3, 0.95, 0.05, { transom: true, vee: true, bowRise: 0.35 });
  const mW = SPEED.userData.mW = new THREE.MeshStandardMaterial({ color: col('#c9d2dc'), roughness: 0.22, metalness: 0.35, side: THREE.DoubleSide });
  SPEED.add(new THREE.Mesh(hull.g, mW));
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 2.0), new THREE.MeshStandardMaterial({ color: col('#1a1e26'), roughness: 0.4 }));
  deck.position.set(-0.4, 0.86, 0); SPEED.add(deck);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 1.9), new THREE.MeshStandardMaterial({ color: col('#0c1624'), roughness: 0.05, metalness: 0.9, transparent: true, opacity: 0.75 }));
  glass.position.set(1.4, 1.15, 0); glass.rotation.z = -0.5; SPEED.add(glass);
  const mN = new THREE.MeshBasicMaterial({ color: col('#3fb2ff'), toneMapped: false });
  for (const sd of [1, -1]) {
    const cp = []; for (let i = 0; i <= 20; i++) { const s = -0.97 + 1.9 * i / 20; cp.push(V3(s * 3.4, hull.gun(s) * 0.62, sd * (hull.half(s) * 0.93 + 0.02))); }
    const n = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cp), 40, 0.035, 5, false), mN); SPEED.add(n); NEON.push(n);
    const cp2 = cp.map((v) => V3(v.x, hull.gun(v.x / 3.4) * 0.98, sd * (hull.half(v.x / 3.4) * 0.99 + 0.02)));
    const n2 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cp2), 40, 0.025, 5, false), mN); SPEED.add(n2); NEON.push(n2);
  }
  const under = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 3.6), new THREE.MeshBasicMaterial({ map: SOFT, color: col('#2a8cff'), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  under.rotation.x = -Math.PI / 2; under.position.y = 0.08; SPEED.add(under); NEON.push(under);
}
const speedL = new THREE.PointLight(col('#3fa0ff'), 0, 12, 1.5); scene.add(speedL);
// bancos de niebla azul fría (final, alrededor de la lancha parada)
const FOGS = [];
{ const r = mulberry32(8); for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: col('#2e4a70'), transparent: true, opacity: 0, depthWrite: false, fog: false })); s.userData = { ox: (r() - 0.5) * 16, oy: 0.3 + r() * 1.8, oz: (r() - 0.5) * 8, sx: 12 + r() * 12, sy: 3 + r() * 4, a: 0.6 + r() * 0.4 }; s.renderOrder = 5; scene.add(s); FOGS.push(s); } }

// ------------------------------------------------------------------ luces y foco volumétrico
const coneMat = (c, h) => new THREE.ShaderMaterial({
  uniforms: { uCol: { value: col(c) }, uOp: { value: 0.2 }, uH: { value: h } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uCol; uniform float uOp; uniform float uH; varying vec3 vP;
    void main(){ float y = clamp(vP.y / uH + 0.5, 0.0, 1.0); float a = uOp * pow(1.0 - y, 0.6) * (0.25 + 0.75 * smoothstep(0.0, 0.35, y));
      gl_FragColor = vec4(uCol * a, a); }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
});
const moon = new THREE.DirectionalLight(col('#8ea6d6'), 0.8); moon.position.set(-6, 12, 8); scene.add(moon);
const hemi = new THREE.HemisphereLight(col('#6c7a96'), col('#050608'), 0.35); scene.add(hemi);
const sunL = new THREE.DirectionalLight(col('#ffb066'), 0); sunL.position.set(14, 3, -20); scene.add(sunL);
const heroL = new THREE.PointLight(col('#ffb45e'), 0, 3.2, 1.6); scene.add(heroL);
const SPOT_H = 9, SPOT_A = 0.27;
const spot = new THREE.SpotLight(col('#b8c8e0'), 40, 16, SPOT_A + 0.06, 0.6, 1.2); scene.add(spot); scene.add(spot.target);
const spotCone = new THREE.Mesh(new THREE.ConeGeometry(Math.tan(SPOT_A) * SPOT_H, SPOT_H, 48, 1, true), coneMat('#b8c8e0', SPOT_H)); scene.add(spotCone);

// ------------------------------------------------------------------ lluvia
const RAIN_N = 3000, RB = V3(14, 14, 14);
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
const SPARK_N = 2600, MOTE_N = 700;
const sparkPts = points(SPARK_N, 0.07, DOT), motePts = points(MOTE_N, 0.05, DOT);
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
const S = (v) => project(v);
const MPU = 1.8 / RIG_H;
const outCtx = ctx;

// ------------------------------------------------------------------ guion
let EV = null, SH = null, BEATS = [];
const T = { DROP: 9.4, HIT: 16.9, TXT2: 18.78, END: 21, PULL: 0.42 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(BEATS, t, 0.14) : 0);
let PRE = [], POST = [];
// interpolación suave entre claves [t, v]
function keys(K, t) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], smooth((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])));
  return K[K.length - 1][1];
}
let DK = null, AK = null;
const stormAt = (t) => keys([[0, 1], [T.DROP, 1], [11, 0.25], [14, 0.1], [16.5, 0.05]], t);
const calmAt = (t) => keys([[0, 0], [10, 0], [16, 1]], t);
const rainAt_ = (t) => keys([[0, 1], [T.DROP, 1], [11, 0.25], [13.5, 0]], t);
// avance del bote: tabla integrada
let BXT = null; const BX_DT = 1 / 240;
function strokePulse(t, tau = 0.3) { let p = 0; for (const c of POST) if (t >= c && t - c < 1.5) p += Math.exp(-(t - c) / tau); return p; }
function buildBX() {
  BXT = new Float32Array(Math.ceil((T.END + 1) / BX_DT) + 2); let x = 0;
  for (let i = 0; i < BXT.length; i++) {
    const t = i * BX_DT; BXT[i] = x;
    let v;
    if (t < 4.8) v = 0.35; else if (t < 9.15) v = 0.08;
    else if (t < 9.4) v = lerp(0.08, 2.6, smooth(prog(t, 9.15, 9.4)));
    else if (t < 10.3) v = lerp(2.6, 1.3, smooth(prog(t, 9.4, 10.3)));
    else if (t < 16.6) v = 1.2 + 0.9 * strokePulse(t);
    else v = 1.0 + 0.6 * strokePulse(t);
    x += v * BX_DT;
  }
}
const bxAt = (t) => { const f = clamp(t, 0, T.END + 0.9) / BX_DT, i = Math.floor(f); return lerp(BXT[i], BXT[i + 1], f - i); };
function waveState(t, s = WS) {
  const bx = bxAt(t);
  s.t = t; s.xc = bx - keys(DK, t); s.A = keys(AK, t); s.storm = stormAt(t); s.calm = calmAt(t);
  return s;
}
const WS2 = { t: 0, xc: 0, A: 0, storm: 0, calm: 0 };
function boatAt(t) {
  const s = waveState(t, WS2), x = bxAt(t);
  const hb = Hw(x + 1.3, 0, s), hs = Hw(x - 1.3, 0, s), hp = Hw(x, -0.55, s), hd = Hw(x, 0.55, s), hc = Hw(x, 0, s);
  const y = (hb + hs + hp + hd + hc * 2) / 6 - BOAT.DRAFT;
  let pitch = Math.atan2(hb - hs, 2.6), roll = Math.atan2(hd - hp, 1.1) * 0.7;
  const tilt = smooth(prog(t, 5.0, 5.3)) * (1 - smooth(prog(t, 6.6, 7.0)));
  roll += tilt * 0.16 * Math.sin(t * 5.3) ; pitch += tilt * 0.06 * Math.sin(t * 7.1);
  return { x, y, pitch, roll };
}
const TMP = new THREE.Object3D();
function placeBoat(obj, b) { obj.position.set(b.x, b.y, 0); obj.rotation.set(b.roll, 0, b.pitch, 'XYZ'); obj.updateMatrixWorld(true); return obj; }
const boatLocalToWorld = (t, x, y, z) => placeBoat(TMP, boatAt(t)).localToWorld(V3(x, y, z));

// ------------------------------------------------------------------ el remo (coordenadas del bote; a: grados desde la vertical, + = pala hacia proa)
const OAR = { L: 1.5, BRK: 0.7, BL: 0.42 };
const oarDir = (a) => { const r = a * Math.PI / 180; return [Math.sin(r), -Math.cos(r)]; };
const oarPt = (G, a, s) => { const d = oarDir(a); return [G[0] + d[0] * s, G[1] + d[1] * s]; };
function strokeAt(t, list) {
  let c = -1e9, n = 1e9;
  for (const x of list) { if (x <= t) c = x; else { n = x; break; } }
  if (c < -1e8) return { G: [-0.32, 1.15], a: -10, pull: 0, u: 0 };
  if (t - c < T.PULL) { const u = smooth((t - c) / T.PULL); return { G: [lerp(0.38, -0.32, u), 1.15 - 0.03 * Math.sin(Math.PI * u)], a: lerp(16, -10, u), pull: 1, u }; }
  const span = Math.min(n, c + 1.6) - c - T.PULL, u = clamp((t - c - T.PULL) / Math.max(span, 0.2));
  const su = smooth(u), b = Math.pow(Math.sin(Math.PI * su), 0.8);
  return { G: [lerp(-0.32, 0.38, su), 1.15 + 0.2 * b], a: lerp(-10, 16, su) - 50 * b, pull: 0, u };
}
// estado del remo: dónde se dibuja y cómo
function oarAt(t) {
  const o = { plane: 'oar', pieces: [], weld: 0, crack: smooth(prog(t, 5.9, 6.4)) };
  if (t < EV.snap) { const s = strokeAt(t, PRE); o.pieces.push({ G: s.G, a: s.a, s0: 0, s1: OAR.L }); o.st = s; return o; }
  if (t < EV.fall) {                                        // se parte: la mitad de arriba sigue en sus manos, la pala sale volando
    const s = strokeAt(EV.snap, PRE), e = easeOut(prog(t, EV.snap, EV.snap + 0.35)), dt = t - EV.snap;
    const G = [s.G[0] - 0.3 * e, s.G[1] + 0.12 * e], a = s.a - 25 * e;
    o.pieces.push({ G, a, s0: 0, s1: OAR.BRK, jag: 1 });
    const S0 = oarPt(s.G, s.a, OAR.BRK), Sx = S0[0] - 0.7 * dt, Sy = S0[1] + 3.0 * dt - 4.9 * dt * dt, a2 = s.a + 620 * dt;
    const d2 = oarDir(a2);
    o.pieces.push({ G: [Sx - d2[0] * OAR.BRK, Sy - d2[1] * OAR.BRK], a: a2, s0: OAR.BRK, s1: OAR.L, jag: 1 });
    o.hands = { G, a }; return o;
  }
  const HG = [-0.3, 1.2], HA = 118;                         // sostenido en diagonal delante del pecho (punta hacia proa)
  if (t < EV.weld[1] + 0.0) {
    o.plane = 'hero';
    const j = smooth(prog(t, EV.join[0], EV.join[1]));       // 0 = en el suelo, 1 = unidas
    const up0 = { G: [0.22, 0.2], a: 93 }, lo0 = { G: [0.42, 0.22], a: 86 };   // piezas tiradas en las tablas
    const lift = smooth(prog(t, EV.join[0], EV.join[0] + 0.22));
    const gap = 0.2 * (1 - j);
    const up = { G: [lerp(up0.G[0], HG[0] - 0.02, lift), lerp(up0.G[1], HG[1], lift)], a: lerp(up0.a, HA - 6 * (1 - j), lift) };
    const loG = oarPt(HG, HA, gap);
    const lo = { G: [lerp(lo0.G[0], loG[0], lift), lerp(lo0.G[1], loG[1] - 0.04 * (1 - j), lift)], a: lerp(lo0.a, HA + 7 * (1 - j), lift) };
    if (j >= 1) o.pieces.push({ G: HG, a: HA, s0: 0, s1: OAR.L });
    else { o.pieces.push({ G: up.G, a: up.a, s0: 0, s1: OAR.BRK, jag: 1 }); o.pieces.push({ G: lo.G, a: lo.a, s0: OAR.BRK, s1: OAR.L, jag: 1 }); }
    o.weld = smooth(prog(t, EV.weld[0], EV.weld[0] + 0.25));
    o.hold = { up, lo, j };
    return o;
  }
  // de vuelta al banco: hunde el remo (8.85) y rema en el beat
  o.weld = 1;
  let s;
  if (t < EV.plunge) { const u = smooth(prog(t, EV.weld[1], EV.plunge)); s = { G: [lerp(-0.1, 0.38, u), 1.3 - 0.15 * u], a: lerp(70, 16, u), pull: 0, u }; }
  else s = strokeAt(t, POST);
  o.pieces.push({ G: s.G, a: s.a, s0: 0, s1: OAR.L }); o.st = s;
  return o;
}
function drawOar(pl, piece, weld, crack, glow) {
  const g = ctx, { G, a, s0, s1 } = piece, d = oarDir(a), nx = -d[1], ny = d[0];
  const P = (s, w = 0) => toPx(pl, G[0] + d[0] * s + nx * w, G[1] + d[1] * s + ny * w);
  const shaft = (s, e, wd, colr) => {
    if (e <= s) return;
    g.beginPath(); const a1 = P(s, -wd), a2 = P(e, -wd), a3 = P(e, wd), a4 = P(s, wd);
    g.moveTo(...a1); g.lineTo(...a2); g.lineTo(...a3); g.lineTo(...a4); g.closePath(); g.fillStyle = colr; g.fill(); g.stroke();
  };
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = '#120904'; g.lineWidth = 7;
  g.shadowColor = glow ? 'rgba(255,170,70,0.7)' : 'rgba(0,0,0,0)'; g.shadowBlur = glow ? 30 : 0;
  const sEnd = Math.min(s1, 1.08);
  shaft(s0, sEnd, 0.024, '#b98a58');
  if (s0 <= 0.001) { shaft(-0.02, 0.05, 0.075, '#a87a4a'); }
  if (s1 > 1.08) {                                          // pala
    const b0 = Math.max(s0, 1.08);
    g.beginPath();
    const pts = [[b0, -0.03], [b0 + 0.06, -0.085], [1.44, -0.085], [1.5, -0.04], [1.5, 0.04], [1.44, 0.085], [b0 + 0.06, 0.085], [b0, 0.03]];
    pts.forEach(([s, w], i) => { const p = P(s, w); i ? g.lineTo(...p) : g.moveTo(...p); });
    g.closePath(); g.fillStyle = '#8f6038'; g.fill(); g.stroke();
    g.shadowBlur = 0; g.strokeStyle = 'rgba(255,230,190,0.25)'; g.lineWidth = 4; g.beginPath(); g.moveTo(...P(b0 + 0.08, 0.04)); g.lineTo(...P(1.42, 0.04)); g.stroke();
  }
  g.shadowBlur = 0;
  // brillo húmedo a lo largo del astil
  g.strokeStyle = 'rgba(255,236,200,0.3)'; g.lineWidth = 3; g.beginPath(); g.moveTo(...P(s0 + 0.03, 0.01)); g.lineTo(...P(sEnd - 0.03, 0.01)); g.stroke();
  // extremo astillado
  if (piece.jag) {
    const sb = OAR.BRK, at = Math.abs(s0 - sb) < 1e-3 ? 1 : -1;
    g.fillStyle = '#d8b585'; g.strokeStyle = '#120904'; g.lineWidth = 5; g.beginPath();
    const z = [[-0.026, 0], [-0.013, 0.05], [0, 0.015], [0.012, 0.06], [0.026, 0]];
    g.moveTo(...P(sb, -0.026)); z.forEach(([w, s]) => g.lineTo(...P(sb + at * s, w))); g.closePath(); g.fill(); g.stroke();
  }
  // grieta oscura (antes de partirse) y costura de oro (kintsugi)
  const seam = (colr, lw) => { g.beginPath(); [[-0.03, 0.0], [-0.012, 0.025], [0.004, -0.02], [0.018, 0.02], [0.03, 0]].forEach(([w, s], i) => { const p = P(OAR.BRK + s, w); i ? g.lineTo(...p) : g.moveTo(...p); }); g.strokeStyle = colr; g.lineWidth = lw; g.stroke(); };
  if (s0 < OAR.BRK && s1 > OAR.BRK) {
    if (crack > 0.01 && weld < 0.01) seam(`rgba(18,9,4,${crack})`, 7);
    if (weld > 0.01) {
      g.shadowColor = 'rgba(255,170,60,0.95)'; g.shadowBlur = 26 * (0.6 + weld);
      seam(`rgba(255,196,92,${weld})`, 10); g.shadowBlur = 0; seam(`rgba(255,248,220,${0.9 * weld})`, 3.5);
      g.shadowColor = 'rgba(255,170,60,0.8)'; g.shadowBlur = 12;
      for (const [s, w, l] of [[0.6, 0.01, 0.12], [0.78, -0.008, 0.1]]) { g.beginPath(); g.moveTo(...P(s, w)); g.lineTo(...P(s + l * 0.5, -w)); g.lineTo(...P(s + l, w * 0.5)); g.strokeStyle = `rgba(255,190,90,${0.85 * weld})`; g.lineWidth = 4; g.stroke(); }
    }
  }
  g.restore();
}

// ------------------------------------------------------------------ el héroe (en el plano del bote, coordenadas locales)
const P11 = {
  row: { lean: 16, head: -6, ua_l: 160, fa_l: 10, ua_r: 120, fa_r: 20, th_l: 108, sh_l: -100, th_r: 100, sh_r: -96 },
  reel: { lean: -16, head: 18, ua_l: 160, fa_l: 10, ua_r: 120, fa_r: 20, th_l: 118, sh_l: -96, th_r: 110, sh_r: -90 },
  slump: { lean: 62, head: 30, ua_l: 30, fa_l: 10, ua_r: 40, fa_r: 20, th_l: 72, sh_l: -150, th_r: 66, sh_r: -146 },
  kneelUp: { lean: 10, head: 14, ua_l: 60, fa_l: 40, ua_r: 70, fa_r: 40, th_l: 72, sh_l: -150, th_r: 66, sh_r: -146 },
};
const SEAT_HIP = [-0.16, BOAT.SEAT + 0.03], FLOOR_HIP = [0.0, BOAT.FLOOR + 0.2];
function heroAt(t) {
  const r = { hip: [...SEAT_HIP], pose: { ...P11.row }, ik: [], g: 0.3, dark: 1, oar: oarAt(t) };
  const o = r.oar;
  const handsOn = (G, a) => { r.ik.push({ side: 'l', oar: oarPt(G, a, 0.03), amt: 1 }); r.ik.push({ side: 'r', oar: oarPt(G, a, 0.6), amt: 1 }); };
  if (t < EV.snap) {
    const s = o.st;
    r.pose.lean = s.pull ? lerp(28, 4, s.u) : lerp(4, 28, s.u);
    r.pose.head = -6 + (s.pull ? 6 * s.u : 0);
    const tilt = smooth(prog(t, EV.tilt[0], EV.tilt[0] + 0.3));
    r.pose.head = lerp(r.pose.head, -22, tilt); r.pose.lean += 6 * tilt;
    handsOn(o.pieces[0].G, o.pieces[0].a);
  } else if (t < EV.fall) {
    const e = easeOut(prog(t, EV.snap, EV.snap + 0.3));
    r.pose = mixP({ ...P11.row, lean: 8 }, P11.reel, e);
    handsOn(o.hands.G, o.hands.a);
    r.hip = [SEAT_HIP[0] - 0.05 * e, SEAT_HIP[1]];
  } else if (t < EV.weld[1]) {
    const h = o.hold, j = h.j, up = smooth(prog(t, EV.join[0], EV.join[0] + 0.3));
    r.hip = [lerp(FLOOR_HIP[0] + 0.12, FLOOR_HIP[0], up), FLOOR_HIP[1] + 0.03 * up];
    r.pose = mixP(P11.slump, P11.kneelUp, up);
    r.pose.lean += 3 * Math.sin(t * 6) * (1 - up);
    r.pose.head = lerp(lerp(34, 22, smooth(prog(t, EV.fall + 0.3, EV.ignite))), 22, up);
    if (up < 1) {                                           // apoyado en las tablas
      r.ik.push({ side: 'r', hp: [0.62, BOAT.FLOOR + 0.03], amt: 1 - up });
      r.ik.push({ side: 'l', hp: [0.42, BOAT.FLOOR + 0.05], amt: 1 - up });
    }
    if (up > 0) {
      r.ik.push({ side: 'l', hp: oarPt(h.up.G, h.up.a, 0.5), amt: up });
      r.ik.push({ side: 'r', hp: oarPt(h.lo.G, h.lo.a, 0.86), amt: up });
    }
    r.g = 0.3 + 1.3 * smooth(prog(t, EV.ignite, EV.join[0])) + 0.5 * o.weld;
  } else {
    const back = smooth(prog(t, EV.weld[1], EV.plunge));
    const s = o.st;
    const lean = s.pull ? lerp(30, 4, s.u) : lerp(4, 28, s.u);
    r.hip = [lerp(FLOOR_HIP[0], SEAT_HIP[0], back), lerp(FLOOR_HIP[1] + 0.03, SEAT_HIP[1], back)];
    r.pose = mixP(P11.kneelUp, { ...P11.row, lean, head: -8 + (s.pull ? 6 * s.u : 0) }, back);
    handsOn(o.pieces[0].G, o.pieces[0].a);
    r.g = (t < T.DROP ? 1.7 : 2.0) + 0.45 * beatPulse(t);
    if (t >= T.HIT) r.pose.head = -10;
  }
  return r;
}
// rayo cámara -> punto del plano del remo, cortado con el plano del héroe (las manos caen sobre el remo en pantalla)
function oarToHero(p, camL) {
  const zq = OAR_PL.z, zh = HERO_PL.z, s = (zh - camL.z) / (zq - camL.z);
  return toPx(HERO_PL, camL.x + s * (p[0] - camL.x), camL.y + s * (p[1] - camL.y));
}
function pxToLocal(pl, px) { return [px[0] / PXM - PL.SZ / 2, pl.cy + PL.SZ / 2 - px[1] / PXM]; }

// ------------------------------------------------------------------ la lancha
let SPD_FIN = null;
function speedAt(t) {
  if (t < 4.2) {
    const turn = smooth(prog(t, 1.6, 3.8)) * 0.9;
    const x = bxAt(0) + 15 - 5.0 * t, z = -12.5 - 9 * Math.pow(prog(t, 1.6, 4.2), 2);
    return { x, z, yaw: Math.PI - turn, on: 1, vis: 1 - smooth(prog(t, 3.4, 4.2)), moving: 1 };
  }
  if (t >= T.HIT - 0.05 && SPD_FIN) return { ...SPD_FIN, on: 0, vis: 1, moving: 0 };
  return null;
}
const PASS = [[-1.9, 0.45], [-1.3, -0.45], [-0.7, 0.4], [-0.1, -0.4], [0.5, 0.3]];

// ------------------------------------------------------------------ cámara
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
function boatC(t, lag = 0.5) { let x = 0, y = 0; const n = 6; for (let i = 0; i < n; i++) { const b = boatAt(Math.max(0, t - lag * i / n)); x += b.x; y += b.y; } return { x: x / n, y: y / n }; }
function blendShot(a, b, u) { return { pos: a.pos.clone().lerp(b.pos, u), tgt: a.tgt.clone().lerp(b.tgt, u), fov: lerp(a.fov, b.fov, u) }; }
function shotE(t) {
  const b = boatC(t, 0.8), u = easeInOut(prog(t, T.HIT, T.END));
  return { pos: V3(b.x - 5.2 - 0.8 * u, 2.6 + 2.4 * u, 10.5 + 1.2 * u), tgt: V3(b.x + 4.2, 0.6 + 0.3 * u, -7), fov: 54 };
}
function D2(t) { const b = boatC(t, 0.25), u = smooth(prog(t, 9.45, 9.95)); return { pos: V3(b.x - 4.0 + 0.6 * u, b.y * 0.55 + 0.9 + 2.6 * u, 6.4 + 0.6 * u), tgt: V3(b.x + 0.7, b.y * 0.9 + 0.9 - 0.5 * u, 0), fov: 58 }; }
function camAt(t) {
  const b = boatC(t), bx = b.x, by = b.y;
  let c;
  if (t < 4.8) { const u = t / 4.8; c = { pos: V3(bx - 4.4 + 0.5 * u, 2.5 - 0.2 * u, 9.6 - 1.0 * u), tgt: V3(bx + 2.4, 1.3, -1.0), fov: 50 }; }
  else if (t < EV.close) c = { pos: V3(bx - 2.4, by * 0.7 + 1.3, 7.6), tgt: V3(bx + 0.5, by * 0.85 + 1.0, -0.4), fov: 56 };
  else if (t < 8.95) {
    const bb = boatAt(t), m = placeBoat(TMP, { ...bb, pitch: bb.pitch * 0.85, roll: bb.roll * 0.5 });
    const u = prog(t, EV.close, 8.95);
    c = { pos: m.localToWorld(V3(-0.6 + 0.1 * u, 2.3 - 0.1 * u, 4.5 - 0.3 * u)), tgt: m.localToWorld(V3(0.3, 0.75, 0)), fov: 46, up: V3(0, 1, 0).applyQuaternion(m.quaternion) };
  } else if (t < 10.2) c = D2(t);
  else if (t < T.HIT) {
    const u = prog(t, 10.2, T.HIT);
    const D = { pos: V3(bx - 3.6 + 0.8 * u, 3.3 + 0.2 * u, 7.6 - 0.9 * u), tgt: V3(bx + 0.9, 0.1, -0.3), fov: 52 };
    const D0 = D2(t);
    c = blendShot(D0, D, easeInOut(prog(t, 10.2, 11.2)));
  } else c = shotE(t);
  c = { pos: c.pos.clone(), tgt: c.tgt.clone(), fov: c.fov, up: c.up || V3(0, 1, 0) };
  { const wy = Hw(c.pos.x, c.pos.z, waveState(t, { ...WS })) + 1.1; if (c.pos.y < wy) { c.tgt.y += (wy - c.pos.y) * 0.6; c.pos.y = wy; } }
  const storm = stormAt(t);
  c.pos.x += n1(t) * 0.12 * (0.4 + storm); c.pos.y += n2(t) * 0.08 * (0.4 + storm);
  for (const [t0, a] of [[EV.wave_hit, 0.12], [EV.snap, 0.05], [T.DROP, 0.16]]) if (t >= t0 && t < t0 + 0.6) {
    const s = Math.exp(-(t - t0) / 0.14) * a; c.pos.x += Math.sin(t * 91) * s; c.pos.y += Math.cos(t * 77) * s; c.tgt.y += Math.sin(t * 63) * s * 0.5;
  }
  const punch = 0.012 * beatPulse(t) + 0.035 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.2) : 0);
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}

// ------------------------------------------------------------------ lluvia
const wrapC = (a, c, size) => { const lo = c - size / 2; return lo + (((a - lo) % size) + size) % size; };
const RV = V3(3.0, -14, 0.6);
function rainAt(t, C, spotP, sc) {
  const pa = rainGeo.attributes.position, ca = rainGeo.attributes.color, amt = rainAt_(t);
  for (let i = 0; i < RAIN_N; i++) {
    const d = DROPS[i];
    const x = wrapC(d.u * RB.x + RV.x * t, C.x, RB.x), y = wrapC(d.v * RB.y + RV.y * t, C.y, RB.y), z = wrapC(d.w * RB.z + RV.z * t, C.z, RB.z);
    const L = 0.04;
    pa.setXYZ(i * 2, x, y, z); pa.setXYZ(i * 2 + 1, x - RV.x * L, y - RV.y * L, z - RV.z * L);
    const on = d.k < amt ? 1 : 0;
    const rr = Math.hypot(x - spotP.x, z - spotP.z), rad = Math.tan(SPOT_A) * Math.max(0.1, spotP.y - y);
    const inS = y < spotP.y ? Math.exp(-Math.pow(rr / (rad + 0.05), 4)) : 0;
    const a = on * d.b * (0.32 + 1.1 * inS);
    const r = a * lerp(0.62, sc.r * 1.1, inS), g = a * lerp(0.72, sc.g * 1.1, inS), b = a * lerp(0.95, sc.b * 1.1, inS);
    ca.setXYZ(i * 2, r, g, b); ca.setXYZ(i * 2 + 1, r * 0.15, g * 0.15, b * 0.15);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
}

// ------------------------------------------------------------------ partículas
let SPB = [], SPK = [], RIPS = [];
function buildSparks() {
  const r = mulberry32(2030); SPK = [];
  for (const b of SPB) for (let i = 0; i < b.n && SPK.length < SPARK_N; i++) {
    const a = r() * Math.PI * 2, el = (r() - 0.25) * Math.PI * 0.8, sp = b.sp * (0.3 + r() * 0.9);
    SPK.push({ b, vx: Math.cos(a) * Math.cos(el) * sp + (b.vx || 0), vz: Math.sin(a) * Math.cos(el) * sp * 0.7, vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
}
function particlesAt(t, C) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt = s ? t - s.b.t : -1;
    if (!s || !(dt >= 0 && dt < s.life)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    pa.setXYZ(i, s.b.pos.x + s.vx * dt, s.b.pos.y + s.vy * dt - (s.b.grav ?? 4.5) * dt * dt, s.b.pos.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * (s.b.g ?? 1.6), cc = s.b.col;
    ca.setXYZ(i, v * cc[0], v * cc[1], v * cc[2]);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  const on = smooth(prog(t, T.DROP, T.DROP + 1.0)), kp = beatPulse(t);
  const ma = motePts.geometry.attributes.position, mc = motePts.geometry.attributes.color;
  for (let i = 0; i < MOTE_N; i++) {
    const m = motes[i];
    ma.setXYZ(i, C.x - 7 + m.x * 14 + Math.sin(t * 0.3 * m.sp + m.ph) * 0.2, 0.2 + m.y * 4 + ((t * 0.06 * m.sp) % 1) * 0.4, -5 + m.z * 9);
    const v = on * (0.25 + 0.75 * m.sz) * (0.5 + 0.5 * Math.sin(t * 2 * m.sp + m.ph)) * (1 + 0.6 * kp) * 0.7;
    mc.setXYZ(i, v, v * 0.72, v * 0.36);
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
// pasajeros de la lancha: bustos grises mirando el móvil
function bust(base, pm, lit, seed) {
  const r = mulberry32(seed), sx = base[0], sy = base[1];
  const tor = 0.55 * pm, hr = 0.11 * pm, lean = 0.25 + r() * 0.15;
  const nx = sx + Math.sin(lean) * tor * 0.6, ny = sy - tor;
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = '#06080b'; ctx.lineWidth = 0.13 * pm; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(nx, ny); ctx.stroke();
  ctx.strokeStyle = '#4c535e'; ctx.lineWidth = 0.09 * pm; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(nx, ny); ctx.stroke();
  const hx = nx + 0.1 * pm, hy = ny - hr * 0.9;
  ctx.fillStyle = '#06080b'; ctx.beginPath(); ctx.arc(hx, hy, hr + 0.02 * pm, 0, 7); ctx.fill();
  ctx.fillStyle = '#4c535e'; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.fill();
  const px = hx + 0.17 * pm, py = hy + 0.2 * pm;
  ctx.strokeStyle = '#3d434c'; ctx.lineWidth = 0.06 * pm; ctx.beginPath(); ctx.moveTo(nx, ny + 0.08 * pm); ctx.lineTo(px - 0.04 * pm, py + 0.02 * pm); ctx.stroke();
  if (lit > 0.01) {
    ctx.fillStyle = `rgba(200,230,255,${lit})`; ctx.fillRect(px - 0.035 * pm, py - 0.05 * pm, 0.07 * pm, 0.1 * pm);
    ctx.restore(); halo(px, py, 0.35 * pm, '90,170,255', 0.8 * lit); halo(hx + 0.05 * pm, hy, 0.25 * pm, '80,150,255', 0.35 * lit); return;
  }
  ctx.restore();
}
function label(txt, x, y, size, color, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a; ctx.font = `800 ${size}px ${FONT}`; ctx.letterSpacing = '3px'; ctx.textAlign = 'center';
  ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(8,4,2,0.85)'; ctx.strokeText(txt, x, y);
  ctx.shadowColor = 'rgba(255,170,80,0.6)'; ctx.shadowBlur = 14; ctx.fillStyle = color; ctx.fillText(txt, x, y); ctx.restore();
}

// ------------------------------------------------------------------ render
let showSafe = false;
const C_COLD = col('#b8c8e0'), C_AMB = col('#ffb45e');
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t);
  // ---- mar y bote
  waveState(t);
  const bt = boatAt(t);
  placeBoat(boat, bt);
  const c = camAt(t);
  camera.up.copy(c.up); camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld();
  sky.position.copy(camera.position);
  water.position.set(camera.position.x, 0, camera.position.z);
  const warm2 = smooth(prog(t, T.DROP - 0.05, T.DROP + 0.15)), warm = smooth(prog(t, T.DROP, T.DROP + 0.8)), dawn = smooth(prog(t, 10.5, T.HIT)), fin = smooth(prog(t, T.HIT - 0.3, T.HIT + 0.5));
  const df = t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.25) : 0;
  const wf = t >= EV.weld[0] && t < EV.weld[1] + 0.6 ? Math.exp(-(t - EV.weld[0]) / 0.3) : 0;
  // ---- cielo, niebla y luz
  skyMat.uniforms.uT.value = t;
  skyMat.uniforms.uTop.value.copy(col('#05080d').lerp(col('#0c0a0e'), warm).lerp(col('#1a1626'), dawn));
  skyMat.uniforms.uHor.value.copy(col('#1a2738').lerp(col('#26170e'), warm).lerp(col('#e07a32'), dawn));
  skyMat.uniforms.uSunAmt.value = 0.75 * dawn;
  skyMat.uniforms.uCloud.value = lerp(0.95, 0.85, dawn); skyMat.uniforms.uOpen.value = dawn;
  skyMat.uniforms.uCloudCol.value.copy(col('#10151d').lerp(col('#2a1c18'), warm).lerp(col('#4a3026'), dawn));
  skyMat.uniforms.uColdAmt.value = 0.9 * fin;
  const fogC = col('#0b111b').lerp(col('#1a120c'), warm).lerp(col('#4a2c1c'), dawn), fogD = lerp(lerp(0.034, 0.028, warm), 0.012, dawn);
  scene.fog = new THREE.FogExp2(fogC, fogD);
  const U = waterMat.uniforms;
  U.uT.value = t; U.uXc.value = WS.xc; U.uA.value = WS.A; U.uStorm.value = WS.storm; U.uCalm.value = WS.calm;
  U.uTop.value.copy(skyMat.uniforms.uTop.value); U.uHor.value.copy(skyMat.uniforms.uHor.value); U.uSunAmt.value = 0.9 * dawn;
  U.uDeep.value.copy(col('#03070c').lerp(col('#0a0604'), warm));
  U.uSSS.value.copy(col('#0d2c36').lerp(col('#6a3a0c'), warm));
  U.uFoamCol.value.copy(col('#8fa3b8').lerp(col('#ffaa40').multiplyScalar(1.2 + 0.8 * df), warm2));
  const sc = C_COLD.clone().lerp(C_AMB, warm2);
  const spotTop = V3(bt.x + 0.1, bt.y + SPOT_H + 0.3, 0.1);
  U.uSpotP.value.copy(spotTop); U.uSpotCol.value.copy(sc).multiplyScalar((0.8 + 0.6 * df) * (1 - 0.45 * dawn)); U.uSpotR.value = 2.0;
  U.uFogCol.value.copy(fogC); U.uFogD.value = fogD; U.uRain.value = rainAt_(t);
  const rp = RIPS.filter((r) => r.t <= t + 0.001 && t - r.t < 5).slice(-RIP_N);
  for (let i = 0; i < RIP_N; i++) { const r = rp[i]; U.uRip.value[i].set(r ? r.x : 0, r ? r.z : 0, r ? r.t : -99, r ? r.s : 0); }
  moon.intensity = lerp(0.9, 0.3, warm) * (1 - dawn);
  hemi.color.copy(col('#6c7a96').lerp(col('#9a7a5a'), warm)); hemi.intensity = 0.6 + 0.2 * dawn;
  sunL.intensity = 2.6 * dawn;
  spot.position.copy(spotTop); spot.target.position.set(bt.x, bt.y, 0); spot.target.updateMatrixWorld();
  spot.color.copy(sc); spot.intensity = (90 + 80 * df) * (1 - 0.5 * dawn);
  spotCone.position.set(bt.x + 0.1, bt.y + 0.3 + SPOT_H / 2, 0.1);
  spotCone.material.uniforms.uCol.value.copy(sc); spotCone.material.uniforms.uOp.value = (0.36 + 0.3 * df) * (1 - 0.7 * dawn);
  renderer.toneMappingExposure = 1.0 + 0.3 * df + 0.25 * wf;
  // ---- lancha
  const sp = speedAt(t);
  SPEED.visible = !!sp && sp.vis > 0.01;
  if (sp) {
    const s2 = { ...WS }, hy = Hw(sp.x, sp.z, s2) * (sp.moving ? 0.5 : 0.8);
    SPEED.position.set(sp.x, hy - 0.25, sp.z); SPEED.rotation.set(0.03 * Math.sin(t * 1.3), sp.yaw, (sp.moving ? 0.06 : 0) + 0.03 * Math.sin(t * 1.7 + 1)); SPEED.updateMatrixWorld(true);
    for (const n of NEON) { if (n.material.color) n.material.color.copy(col('#3fb2ff').multiplyScalar(sp.on * sp.vis * 1.4 + 0.02)); if (n.material.opacity !== undefined && n.material.blending === THREE.AdditiveBlending) n.material.opacity = 0.6 * sp.on * sp.vis; }
    SPEED.userData.mW.color.copy(col('#c9d2dc').lerp(col('#4a5462'), 1 - sp.on));
    speedL.position.copy(SPEED.position).add(V3(0, 1.2, 0)); speedL.intensity = 18 * sp.on * sp.vis;
  } else speedL.intensity = 0;
  FOGS.forEach((f) => { const u = f.userData; if (SPD_FIN) f.position.set(SPD_FIN.x + u.ox, u.oy, SPD_FIN.z + u.oz); f.scale.set(u.sx, u.sy, 1); f.material.opacity = 0.9 * u.a * fin; });

  // ---- héroe y remo dibujados en sus lienzos (12 fps de pose; la proyección sigue a la cámara)
  const hero = heroAt(tq);
  const camL = boat.worldToLocal(camera.position.clone());
  const kpx = PXM * MPU;
  for (const pl of [HERO_PL, OAR_PL]) pl.g.clearRect(0, 0, PL.CW, PL.CW);
  ctx = HERO_PL.g;
  const ik = hero.ik.map((q) => ({ side: q.side, amt: q.amt, target: q.oar ? oarToHero(q.oar, camL) : toPx(HERO_PL, q.hp[0], q.hp[1]) }));
  if (hero.oar.plane === 'hero') for (const p of hero.oar.pieces) drawOar(HERO_PL, p, hero.oar.weld, 0, hero.oar.weld > 0.01);
  const Jh = drawStick(toPx(HERO_PL, hero.hip[0], hero.hip[1]), kpx, hero.pose, { seed: 1 + fr * 7, anchorHip: true, facing: 1, ik, cracks: hero.g, dark: hero.dark });
  if (hero.oar.plane === 'hero') {                         // las manos por delante del remo que sostiene
    for (const s of ['l', 'r']) { ctx.fillStyle = '#120904'; ctx.beginPath(); ctx.arc(Jh['ha_' + s][0], Jh['ha_' + s][1], Jh.w * 0.62, 0, 7); ctx.fill(); ctx.fillStyle = '#f1e6d1'; ctx.beginPath(); ctx.arc(Jh['ha_' + s][0], Jh['ha_' + s][1], Jh.w * 0.42, 0, 7); ctx.fill(); }
  }
  ctx = OAR_PL.g;
  if (hero.oar.plane === 'oar') for (const p of hero.oar.pieces) drawOar(OAR_PL, p, hero.oar.weld, hero.oar.crack, hero.oar.weld > 0.01);
  ctx = outCtx;
  HERO_PL.tex.needsUpdate = true; OAR_PL.tex.needsUpdate = true;
  const chestL = pxToLocal(HERO_PL, [lerp(Jh.sh[0], Jh.hip[0], 0.3), lerp(Jh.sh[1], Jh.hip[1], 0.3)]);
  const chestW = boat.localToWorld(V3(chestL[0], chestL[1], HERO_PL.z + 0.3));
  heroL.position.copy(chestW); heroL.intensity = 1.2 * hero.g;

  const C = c.tgt.clone().lerp(c.pos, 0.4);
  rainAt(t, C, spotTop, sc);
  particlesAt(t, c.tgt);
  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);

  // pasajeros de la lancha
  if (SPEED.visible) {
    for (let i = 0; i < PASS.length; i++) {
      const w = SPEED.localToWorld(V3(PASS[i][0], 0.9, PASS[i][1])), p = S(w);
      if (p[2] > 1) continue;
      const pm = Math.abs(S(w.clone().add(V3(0, 1, 0)))[1] - p[1]);
      ctx.save(); ctx.globalAlpha = sp.vis * (sp.on ? 1 : 0.55); bust(p, pm, sp.on * 0.9, 40 + i); ctx.restore();
    }
  }
  // brillo del héroe y de la costura dorada
  const pc = S(chestW), pk = S(chestW.clone().add(V3(0, 1, 0))), pmH = Math.abs(pk[1] - pc[1]);
  halo(pc[0], pc[1], 0.75 * pmH, '255,175,70', Math.min(0.65, 0.04 + 0.15 * hero.g));
  if (hero.oar.weld > 0.01) {
    const p0 = hero.oar.pieces[0], sm = oarPt(p0.G, p0.a, OAR.BRK);
    const wz = hero.oar.plane === 'hero' ? HERO_PL.z : OAR_PL.z, ps = S(boat.localToWorld(V3(sm[0], sm[1], wz)));
    halo(ps[0], ps[1], 0.5 * pmH, '255,200,110', 0.45 * hero.oar.weld + 0.9 * wf + 0.25 * kp);
  }

  // ---- grading
  ctx.globalCompositeOperation = 'multiply';
  const gc = [lerp(150, 255, warm), lerp(170, 232, warm), lerp(212, 200, warm)].map(Math.round);
  ctx.fillStyle = `rgb(${gc.join(',')})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  if (df > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,170,80,${0.24 * df})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (wf > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,190,100,${0.12 * wf})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (t >= EV.wave_hit && t < EV.wave_hit + 0.3) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(170,190,220,${0.22 * Math.exp(-(t - EV.wave_hit) / 0.08)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  vignette(lerp(0.72, 0.42, warm));

  // ---- textos
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, `rgba(4,3,3,${0.45 * a})`); g.addColorStop(0.75, `rgba(4,3,3,${0.45 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.5)), 1 - smooth(prog(t, 4.35, 4.6)));
  band(230, 340, aIntro);
  caption('TODOS BUSCAN UN MAR EN CALMA.', 300, aIntro, '#e6eefb', 54);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  band(250, 430, smooth(prog(t, SH.txt1 - 0.1, SH.txt1 + 0.1)));
  caption('EL MAR NUNCA SE CALMÓ.', 320, smooth(prog(t, SH.txt1, SH.txt1 + 0.12)), '#f4e7cf', 58, pop(SH.txt1));
  caption('TÚ APRENDISTE A NAVEGARLO.', 398, smooth(prog(t, SH.txt2, SH.txt2 + 0.12)), '#ffcf73', 58, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop; T.HIT = SH.breath[1]; T.TXT2 = SH.txt2;
  BEATS = SH.grid.slice();
  PRE = [...EV.strokes, 5.25, 6.2];
  POST = [EV.plunge, T.DROP, ...SH.strokes, ...SH.grid.filter((g) => g > T.HIT - 0.02).filter((_, i) => i % 2 === 0)];
  DK = [[0, -16], [3.0, -8.5], [4.8, -3.6], [5.0, -3.2], [5.9, -2.0], [6.8, -2.0], [7.0, -4.2], [8.9, -4.0], [9.4, -0.3], [9.8, 1.8], [10.6, 5.5], [12, 11]];
  AK = [[0, 0.9], [3, 2.4], [4.8, 3.3], [9.6, 3.6], [10.5, 2.6], [12.5, 0.6], [14, 0]];
  buildBX();
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  // ondas doradas: cada remada (desde el remo soldado) + la gran onda del drop
  const tipW = (tt) => { const o = oarAt(tt + 0.06), p = o.pieces[0], q = oarPt(p.G, p.a, 1.35); return boatLocalToWorld(tt, q[0], q[1], OAR_PL.z); };
  RIPS = [];
  for (const cT of POST) { const w = tipW(cT); RIPS.push({ t: cT + 0.05, x: w.x, z: w.z + 0.1, s: cT === T.DROP ? 1.6 : 1.0 }); }
  { const b = boatAt(T.DROP); RIPS.push({ t: T.DROP, x: b.x + 1.4, z: 0, s: 2.4 }); }
  RIPS.sort((a, b) => a.t - b.t);
  // chispas / salpicaduras
  const W_ = [0.75, 0.85, 1.0], GOLD = [1.0, 0.68, 0.3], WOOD = [0.9, 0.7, 0.45];
  SPB = [];
  { const b = boatAt(EV.wave_hit); SPB.push({ t: EV.wave_hit, pos: V3(b.x + 1.6, b.y + 0.8, 0), n: 520, sp: 3.2, up: 2.2, life: 1.3, g: 0.9, col: W_, grav: 6 }); }
  for (const cT of PRE) { const w = tipW(cT); w.y = Hw(w.x, w.z, waveState(cT, { ...WS })) + 0.05; SPB.push({ t: cT + 0.04, pos: w, n: 40, sp: 0.9, up: 1.0, life: 0.6, g: 0.7, col: W_, grav: 6 }); }
  { const o = oarAt(EV.snap - 0.01), p = o.pieces[0], q = oarPt(p.G, p.a, OAR.BRK); SPB.push({ t: EV.snap, pos: boatLocalToWorld(EV.snap, q[0], q[1], OAR_PL.z), n: 110, sp: 1.8, up: 0.8, life: 0.8, g: 1.0, col: WOOD, grav: 5 }); }
  { const o = oarAt(EV.weld[0] + 0.01), p = o.pieces[0], q = oarPt(p.G, p.a, OAR.BRK); SPB.push({ t: EV.weld[0], pos: boatLocalToWorld(EV.weld[0], q[0], q[1], HERO_PL.z + 0.05), n: 140, sp: 0.7, up: 0.6, life: 0.9, g: 1.4, col: GOLD, grav: 1.5 }); }
  { const b = boatAt(T.DROP); SPB.push({ t: T.DROP, pos: V3(b.x + 1.5, b.y + 0.6, 0), n: 1000, sp: 4.2, up: 2.6, life: 1.7, g: 2.0, col: GOLD, grav: 5, vx: 1.0 }); }
  for (const cT of POST.slice(2)) { const w = tipW(cT); w.y = Hw(w.x, w.z, waveState(cT, { ...WS })) + 0.05; SPB.push({ t: cT + 0.04, pos: w, n: 50, sp: 0.8, up: 1.1, life: 0.8, g: 1.5, col: GOLD, grav: 5 }); }
  buildSparks();
  // la lancha parada al final: arriba a la izquierda del plano general, en la niebla
  const e = shotE(19.5);
  const cam2 = camera.clone(); cam2.position.copy(e.pos); cam2.fov = e.fov; cam2.updateProjectionMatrix(); cam2.lookAt(e.tgt); cam2.updateMatrixWorld();
  const dir = V3(-0.62, -0.02, 0.5).unproject(cam2).sub(cam2.position).normalize();
  const fp = cam2.position.clone().addScaledVector(dir, 30);
  SPD_FIN = { x: fp.x, z: fp.z, yaw: Math.PI - 0.5 };
  return { SH, beats: BEATS.length, rips: RIPS.length };
};
window.__ready = true;
