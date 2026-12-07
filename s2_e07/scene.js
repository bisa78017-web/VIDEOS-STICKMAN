// S2 E07 (ES) - "LA BATERÍA AL 1%" (ENTORNO QUE VACÍA vs ENERGÍA PROPIA) - temporada 2, 100% original
// Plaza nocturna azul-gris: el stickman kintsugi en el centro de 4 siluetas azules pegadas a sus móviles; cables de luz
// fría salen de ellas y se clavan en su pecho, succionando pulsos dorados. Su batería cae 90 -> 1 %, se encorva y casi cae.
// En 8.75 s arranca todos los cables (SNAP); en el drop (9.0 s) caen apagados al suelo, él se aleja de perfil hacia el
// paseo marítimo al amanecer y su batería se recarga sola en cada bombo hasta el 100 %. Al final otra silueta cálida
// camina a su lado sin ningún cable entre ellos.
// Three.js (plaza, paseo, mar, cielo, cables 3D, partículas, 30 fps) + stickmen 2D de tinta (12 fps) en planos 3D.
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
function box(grp, mat, x0, x1, y0, y1, z0, z1) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); grp.add(m); return m; }
function scaleUV(geo, su, sv) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; }
scene.background = col('#020307');

// ------------------------------------------------------------------ trazado: la plaza fría (x < 6) se abre al paseo marítimo (x > 6)
// él empieza en el centro de la plaza (0,0,0) mirando a +x; el mar y el amanecer quedan al fondo (-z) y hacia +x
const PLAZA_X1 = 6.0;
const SEA_Z = -4.2;                                      // borde del malecón
const world = new THREE.Group(); scene.add(world);

function tileTex(seed, base, line, n = 8) {
  const r = mulberry32(seed), c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'); g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, 512, 512);
  const s = 512 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = (r() - 0.5) * 22; g.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v})`; g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); }
  for (let i = 0; i < 9000; i++) { const v = (r() - 0.5) * 40; g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.5)`; g.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
  g.strokeStyle = `rgb(${line.join(',')})`; g.lineWidth = 3;
  for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// suelo mojado de la plaza (baldosas) y tablones del paseo
const floorMat = new THREE.MeshStandardMaterial({ map: tileTex(4, [70, 76, 90], [28, 30, 38], 8), color: col('#b8c0d4'), roughness: 0.32, metalness: 0.35 });
floorMat.map.repeat.set(8, 4);
box(world, floorMat, -30, PLAZA_X1 + 0.4, -0.2, 0, SEA_Z - 14, 9);
box(world, new THREE.MeshStandardMaterial({ color: col('#0c0f16'), roughness: 0.9 }), -220, PLAZA_X1 - 2, -0.3, -0.01, -220, SEA_Z - 13.9);
function plankTex(seed) {
  const r = mulberry32(seed), c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  for (let y = 0; y < 512; y += 32) { const v = 120 + r() * 40; g.fillStyle = `rgb(${v},${v * 0.78},${v * 0.58})`; g.fillRect(0, y, 256, 30); g.fillStyle = '#2a1c12'; g.fillRect(0, y + 30, 256, 2); }
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(40,26,14,${r() * 0.25})`; g.fillRect(r() * 256, r() * 512, 6 + r() * 30, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const deckMat = new THREE.MeshStandardMaterial({ map: plankTex(9), color: col('#c9b8a6'), roughness: 0.55, metalness: 0.05 });
deckMat.map.repeat.set(30, 1.2); deckMat.map.rotation = Math.PI / 2;
box(world, deckMat, PLAZA_X1, 90, -0.2, 0, SEA_Z, 6);
box(world, new THREE.MeshStandardMaterial({ color: col('#3b3a40'), roughness: 0.8 }), PLAZA_X1, 90, -3.2, -0.2, SEA_Z - 0.3, SEA_Z + 0.1);   // muro del malecón

// ---- la plaza: edificios de fondo con ventanas, pantallas publicitarias azules, farolas frías, bancos, bolardos, tendido de cables
function windowTex(seed, warm = 0.2) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'), r = mulberry32(seed);
  g.fillStyle = '#0b0d14'; g.fillRect(0, 0, 128, 256);
  for (let y = 4; y < 256; y += 16) for (let x = 4; x < 128; x += 16) {
    const v = r(); if (v < 0.45) continue;
    g.fillStyle = v < 1 - warm ? `rgba(${110 + r() * 60},${160 + r() * 50},255,${0.45 + r() * 0.5})` : `rgba(255,${190 + r() * 40},${110 + r() * 50},${0.5 + r() * 0.5})`;
    g.fillRect(x, y, 9, 10);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const cityMats = [0, 1, 2, 3].map((k) => new THREE.MeshStandardMaterial({ color: col('#1a2030'), roughness: 0.7, metalness: 0.3, emissive: col('#ffffff'), emissiveMap: windowTex(50 + k, 0.15), emissiveIntensity: 1.0 }));
{
  const r = mulberry32(61);
  // fila cercana detrás de la plaza (z -9..-13) y masas lejanas; nada al otro lado del malecón (x > 6)
  for (let x = -34; x < 1.5; ) {
    const w = Math.min(4.5 + r() * 4, 1.5 - x), h = 9 + r() * 16, d = 5 + r() * 4, z = -9.5 - r() * 2 - d / 2;
    if (w < 1.5) break;
    const geo = scaleUV(new THREE.BoxGeometry(w, h, d), w / 3.2, h / 6);
    const m = new THREE.Mesh(geo, cityMats[Math.floor(r() * 4)]); m.position.set(x + w / 2, h / 2, z); world.add(m);
    box(world, new THREE.MeshStandardMaterial({ color: col('#262c3a'), roughness: 0.6 }), x + 0.3, x + w - 0.3, h, h + 0.5, z - d / 2 + 0.3, z + d / 2 - 0.3);
    x += w + 0.2;
  }
  for (let i = 0; i < 70; i++) {
    const x = -90 + r() * 90, z = -26 - r() * 60, w = 6 + r() * 10, h = 18 + r() * 50, d = 6 + r() * 10;
    if (x + w / 2 > -4) continue;
    const geo = scaleUV(new THREE.BoxGeometry(w, h, d), w / 5, h / 9);
    const m = new THREE.Mesh(geo, cityMats[i % 4]); m.position.set(x, h / 2, z); world.add(m);
    if (r() < 0.3) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 4), basic(col('#ff4040'))); b.position.set(x, h + 0.4, z); world.add(b); }
  }
}
// pantallas publicitarias frías (iconos de notificación abstractos, sin texto)
function screenTex(seed) {
  const r = mulberry32(seed), c = document.createElement('canvas'); c.width = 512; c.height = 288; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 512, 288); gr.addColorStop(0, '#0c2a6a'); gr.addColorStop(1, '#2a6ad8'); g.fillStyle = gr; g.fillRect(0, 0, 512, 288);
  for (let i = 0; i < 9; i++) { const x = 30 + r() * 420, y = 30 + r() * 200, s = 26 + r() * 40;
    g.fillStyle = `rgba(${150 + r() * 100},${200 + r() * 55},255,0.85)`; g.beginPath(); g.arc(x, y, s / 2, 0, 7); g.fill();
    g.fillStyle = '#0c2a6a'; g.font = `900 ${s * 0.6}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(['♥', '★', '●', '▶'][i % 4], x, y + 1); }
  for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(200,230,255,0.5)'; g.fillRect(40 + r() * 300, 40 + r() * 200, 80 + r() * 120, 8); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const screens = [];
for (const [x, y, z, w, h, s] of [[-7.5, 7.5, -9.2, 7.2, 4.0, 3], [-1.5, 10.5, -9.6, 5.6, 3.15, 5], [-15, 6.2, -9.4, 6, 3.4, 8]]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic(col('#ffffff'), { map: screenTex(s) })); m.position.set(x, y, z); world.add(m); screens.push(m);
  box(world, new THREE.MeshStandardMaterial({ color: col('#11141c'), roughness: 0.5, metalness: 0.6 }), x - w / 2 - 0.15, x + w / 2 + 0.15, y - h / 2 - 0.15, y + h / 2 + 0.15, z - 0.25, z - 0.02);
}
const steelMat = new THREE.MeshStandardMaterial({ color: col('#2c3242'), roughness: 0.35, metalness: 0.8 });
const lampHeadCold = basic(col('#cfe4ff'), { transparent: true, opacity: 1 });
const lampHeadWarm = basic(col('#ffd49a'), { transparent: true, opacity: 1 });
const LAMPS = [];
function lamp(x, z, warm) {
  box(world, steelMat, x - 0.06, x + 0.06, 0, 4.2, z - 0.06, z + 0.06);
  box(world, steelMat, x - 0.06, x + 0.7, 4.15, 4.25, z - 0.05, z + 0.05);
  const head = box(world, warm ? lampHeadWarm : lampHeadCold, x + 0.4, x + 0.8, 4.0, 4.12, z - 0.12, z + 0.12);
  const L = new THREE.PointLight(col(warm ? '#ffc078' : '#9cc8ff'), warm ? 10 : 14, 11, 1.5); L.position.set(x + 0.6, 3.9, z); scene.add(L);
  LAMPS.push({ L, warm, pos: V3(x + 0.6, 4.0, z) });
}
lamp(-5.8, -3.2, false); lamp(2.6, -4.4, false); lamp(-12, -2.6, false);
for (let x = 10; x < 90; x += 9) lamp(x, SEA_Z + 0.35, true);
const benchMat = new THREE.MeshStandardMaterial({ color: col('#3e4658'), roughness: 0.6, metalness: 0.4 });
function bench(x, z, mat = benchMat) {
  box(world, mat, x - 0.9, x + 0.9, 0.42, 0.48, z - 0.22, z + 0.22); box(world, mat, x - 0.9, x + 0.9, 0.5, 0.9, z - 0.26, z - 0.2);
  for (const dx of [-0.75, 0.75]) box(world, steelMat, x + dx - 0.04, x + dx + 0.04, 0, 0.42, z - 0.2, z + 0.2);
}
bench(-8.5, -5.6); bench(-3.6, -6.8); bench(4.2, -6.4);
for (const [x, z] of [[-10, 2.2], [-7.5, 2.4], [5.2, -2.6], [5.2, -1.7], [-4.5, 3.0]]) { box(world, steelMat, x - 0.1, x + 0.1, 0, 0.8, z - 0.1, z + 0.1); box(world, basic(col('#7ab8ff')), x - 0.11, x + 0.11, 0.66, 0.7, z - 0.11, z + 0.11); }
// tendido eléctrico entre fachadas (eco de los cables que le vacían)
{
  const mat = new THREE.LineBasicMaterial({ color: 0x0a0c12 });
  const r = mulberry32(13);
  for (let i = 0; i < 9; i++) {
    const x0 = -26 + r() * 10, x1 = -2 + r() * 7, y0 = 7 + r() * 6, y1 = 7 + r() * 6, z0 = -8 - r() * 2, z1 = -8.5 - r() * 3, sag = 0.8 + r() * 1.5;
    const pts = []; for (let k = 0; k <= 24; k++) { const u = k / 24; pts.push(V3(lerp(x0, x1, u), lerp(y0, y1, u) - sag * 4 * u * (1 - u), lerp(z0, z1, u))); }
    world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
  }
}
// ---- el paseo: barandilla, bancos de madera, palmeras, faroles cálidos
const railMat = new THREE.MeshStandardMaterial({ color: col('#4a4f5c'), roughness: 0.35, metalness: 0.8 });
box(world, railMat, PLAZA_X1, 90, 1.0, 1.06, SEA_Z + 0.12, SEA_Z + 0.2);
box(world, railMat, PLAZA_X1, 90, 0.55, 0.58, SEA_Z + 0.13, SEA_Z + 0.19);
for (let x = PLAZA_X1 + 0.5; x < 90; x += 1.6) box(world, railMat, x - 0.03, x + 0.03, 0, 1.06, SEA_Z + 0.13, SEA_Z + 0.19);
const woodMat = new THREE.MeshStandardMaterial({ map: plankTex(21), color: col('#b8946e'), roughness: 0.6 });
for (const x of [15.5, 33, 51]) bench(x, SEA_Z + 0.9, woodMat);
const palmMat = new THREE.MeshStandardMaterial({ color: col('#4a3a2c'), roughness: 0.9 }), frondMat = new THREE.MeshStandardMaterial({ color: col('#26301c'), roughness: 0.9, side: THREE.DoubleSide });
function palm(x, z, h, s) {
  const r = mulberry32(s), pts = [];
  for (let i = 0; i <= 8; i++) pts.push(V3(x + Math.sin(i / 8 * 1.4) * 0.6, i / 8 * h, z));
  world.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.16, 6), palmMat));
  const top = pts[8];
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2 + r(), L = 2.2 + r() * 0.8, fp = [];
    for (let i = 0; i <= 6; i++) { const u = i / 6; fp.push(V3(top.x + Math.cos(a) * L * u, top.y + 0.6 * Math.sin(u * 2.2) - 1.4 * u * u, top.z + Math.sin(a) * L * u)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fp), 10, 0.12, 3), frondMat); m.scale.set(1, 1, 1); world.add(m);
  }
}
palm(12.5, -3.3, 6.5, 1); palm(23.5, -3.3, 7.2, 2); palm(41.5, -3.3, 6.8, 3); palm(-14, -7.2, 7, 4);       // detrás del camino: nunca tapan la cámara lateral

// ---- mar, islas lejanas, nubes
const seaMat = new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uDawn: { value: 0 }, uSun: { value: V3(0, 0, -1) } },
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float uT; uniform float uDawn; uniform vec3 uSun; varying vec3 vW;
    void main(){
      float d = length(vW.xz - cameraPosition.xz);
      float w = sin(vW.x * 0.9 + uT * 1.3) * 0.5 + sin(vW.z * 1.7 - uT * 1.1 + vW.x * 0.3) * 0.5 + sin((vW.x + vW.z) * 3.1 + uT * 2.0) * 0.25;
      vec3 cold = mix(vec3(0.03, 0.06, 0.12), vec3(0.06, 0.09, 0.16), smoothstep(10.0, 220.0, d));
      vec3 warm = mix(vec3(0.16, 0.10, 0.10), vec3(0.75, 0.45, 0.25), smoothstep(10.0, 260.0, d));
      vec3 c = mix(cold, warm, uDawn) + w * 0.025;
      vec3 V = normalize(vW - cameraPosition); vec3 R = reflect(V, vec3(0.0, 1.0, 0.0));
      float s = max(dot(R, uSun), 0.0);
      float glit = pow(s, 90.0) * (0.6 + 0.4 * sin(vW.x * 7.0 + uT * 5.0) * sin(vW.z * 9.0 - uT * 4.0));
      c += vec3(1.0, 0.72, 0.38) * (glit * 2.2 + pow(s, 12.0) * 0.25) * uDawn;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  fog: false,
});
const sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), seaMat); sea.rotation.x = -Math.PI / 2; sea.position.set(300, -1.1, -650); world.add(sea);
const islandMat = new THREE.MeshStandardMaterial({ color: col('#3a2e38'), roughness: 1, fog: true });
{ const r = mulberry32(44); for (let i = 0; i < 26; i++) { const a = -0.25 + r() * 1.3, R = 230 + r() * 160, h = 8 + r() * 26;
    const m = new THREE.Mesh(new THREE.ConeGeometry(18 + r() * 40, h, 7), islandMat); m.position.set(Math.sin(a) * R + 60, h / 2 - 1.2, -Math.cos(a) * R); m.scale.z = 0.5; world.add(m); } }
const cloudMat = new THREE.MeshBasicMaterial({ map: SOFT, color: col('#6070a0'), transparent: true, opacity: 0.35, depthWrite: false, fog: false });
const CLOUDS = [];
{ const r = mulberry32(71); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(60 + r() * 90, 8 + r() * 10), cloudMat);
    m.position.set(-120 + r() * 420, 24 + r() * 60, -300 - r() * 120); world.add(m); CLOUDS.push(m); } }

// ------------------------------------------------------------------ cielo: noche azul-gris -> amanecer ámbar (el sol sale al frente, hacia +x)
const sunDir = V3(0.2, 0.06, -0.98).normalize();
const skyMat = new THREE.ShaderMaterial({
  uniforms: { uSun: { value: sunDir }, uDawn: { value: 0 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uSun; uniform float uDawn; varying vec3 vD;
    float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
    void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0);
      vec3 cold = mix(vec3(0.10, 0.13, 0.22), vec3(0.02, 0.025, 0.05), pow(h, 0.45));
      vec3 warm = mix(vec3(1.0, 0.58, 0.26), vec3(0.26, 0.17, 0.28), pow(h, 0.5));
      vec3 c = mix(cold, warm, uDawn);
      vec3 q = floor(d * 420.0); float st = step(0.9975, hash(q)) * smoothstep(0.05, 0.3, h);
      c += vec3(0.8, 0.85, 1.0) * st * (1.0 - uDawn) * 0.9;
      float s = max(dot(d, uSun), 0.0);
      c += vec3(1.0, 0.7, 0.34) * (smoothstep(0.9975, 0.9988, s) * 1.8 + pow(s, 60.0) * 0.8 + pow(s, 8.0) * 0.35) * uDawn;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 48, 24), skyMat); sky.renderOrder = -5; scene.add(sky);
const SUN_FAR = () => camera.position.clone().add(sunDir.clone().multiplyScalar(690));

// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#7c96d0'), col('#1a1e2c'), 1.8); scene.add(hemi);
const moon = new THREE.DirectionalLight(col('#a8c6ff'), 1.4); moon.position.set(-30, 60, 40); scene.add(moon);
const iceL = new THREE.DirectionalLight(col('#9cc4ff'), 0.9); iceL.position.set(30, 20, 50); scene.add(iceL);
const sunL = new THREE.DirectionalLight(col('#ffb070'), 0); sunL.position.copy(sunDir.clone().multiplyScalar(300)); scene.add(sunL);
const warmHemi = new THREE.HemisphereLight(col('#ffc890'), col('#3a2010'), 0); scene.add(warmHemi);
const fillL = new THREE.DirectionalLight(col('#ffcf9a'), 0); fillL.position.set(10, 30, 60); scene.add(fillL);
const heroL = new THREE.PointLight(col('#ffb04a'), 0, 7, 1.4); scene.add(heroL);
const mateL = new THREE.PointLight(col('#ffb04a'), 0, 6, 1.4); scene.add(mateL);
const SIL_L = [0, 1, 2, 3].map(() => { const L = new THREE.PointLight(col('#4a9cff'), 0, 4.5, 1.6); scene.add(L); return L; });

// ------------------------------------------------------------------ cables (tubos 3D reales: oclusión con los cuerpos y el suelo)
const cableCore = basic(col('#8fd0ff').multiplyScalar(1.4));
const cableGlow = new THREE.MeshBasicMaterial({ color: col('#3a90ff'), toneMapped: false, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
const CABLES = [0, 1, 2, 3].map(() => {
  const core = new THREE.Mesh(new THREE.BufferGeometry(), cableCore), glow = new THREE.Mesh(new THREE.BufferGeometry(), cableGlow);
  glow.renderOrder = 4; world.add(core); world.add(glow); return { core, glow };
});

// ------------------------------------------------------------------ partículas
function points(n, size, map, blending = THREE.AdditiveBlending) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending, depthWrite: false, toneMapped: false, fog: false }));
  p.frustumCulled = false; p.renderOrder = 6; scene.add(p); return p;
}
const SPARK_N = 2600, DUST_N = 1200, PULSE_N = 160, MIST_N = 900;
const sparkPts = points(SPARK_N, 0.06, DOT), dustPts = points(DUST_N, 0.09, DOT), pulsePts = points(PULSE_N, 0.16, DOT), mistPts = points(MIST_N, 0.05, DOT);
const dusts = [], mists = [];
{ const r = mulberry32(98); for (let i = 0; i < DUST_N; i++) dusts.push({ x: r(), y: r(), z: r(), ph: r() * 6.28, sp: 0.3 + r(), sz: r() }); }
{ const r = mulberry32(99); for (let i = 0; i < MIST_N; i++) mists.push({ x: r(), y: r(), z: r(), ph: r() * 6.28, sp: 0.3 + r() }); }

// ------------------------------------------------------------------ planos-lienzo de los personajes (oclusión 3D real)
function actorPlane(order, CW = 2048, SZ = 3.6) {
  const c = document.createElement('canvas'); c.width = c.height = CW;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = order; scene.add(m);
  return { c, g: c.getContext('2d'), tex, m, center: V3(0, 0, 0), CW, SZ, PXM: CW / SZ };
}
const PL_A = actorPlane(3), PL_M = actorPlane(2, 1536);
const PL_S = [0, 1, 2, 3].map(() => actorPlane(1, 1024));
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
let EV = null, SH = null, KICKS = [], CHARGE = [], MILES = [];
const T = { DROP: 9.0, END: 23, CRIT: 6.0, LOOK0: 7.2, LOOK1: 8.5, GRAB: 8.45, SNAP: 8.75, WALK: 9.55, MATE: 16.5, FULL: 16.2 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.13) : 0);
const mix = mixP;
const P7 = {
  stand: { lean: 2, head: -4, ua_l: 12, fa_l: 22, ua_r: -10, fa_r: 24, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  tired: { lean: 22, head: 26, ua_l: 6, fa_l: 8, ua_r: 2, fa_r: 10, th_l: 38, sh_l: -58, th_r: -14, sh_r: -26 },
  crit: { lean: 34, head: 30, ua_l: 6, fa_l: 8, ua_r: 26, fa_r: -6, th_l: 55, sh_l: -85, th_r: -30, sh_r: -25 },
  look: { lean: 18, head: -6, ua_l: 10, fa_l: 14, ua_r: 30, fa_r: 20, th_l: 55, sh_l: -85, th_r: -30, sh_r: -25 },
  rip: { lean: -10, head: -8, ua_l: 115, fa_l: 15, ua_r: 95, fa_r: 25, th_l: 38, sh_l: -58, th_r: -14, sh_r: -26 },
  walk: { lean: 5, head: -4, ua_l: 14, fa_l: 26, ua_r: -12, fa_r: 26, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  walkTired: { lean: 12, head: 14, ua_l: 8, fa_l: 14, ua_r: -6, fa_r: 14, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  phone: { lean: 6, head: 30, ua_l: 22, fa_l: 118, ua_r: 30, fa_r: 112, th_l: -3, sh_l: 0, th_r: 4, sh_r: 0 },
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

// ------------------------------------------------------------------ la batería
const DRAIN = [[0, 90], [1.1, 80], [2.4, 62], [3.3, 45], [4.5, 15], [5.5, 3], [6.1, 1]];
let CHG = [];                                                     // [t, nivel tras ese bombo]
function battAt(t) {
  if (t < T.DROP) {
    for (let i = 1; i < DRAIN.length; i++) if (t < DRAIN[i][0]) { const [a, la] = DRAIN[i - 1], [b, lb] = DRAIN[i]; return lerp(la, lb, smooth((t - a) / (b - a))); }
    return 1;
  }
  let l = 1;
  for (const [k, lv] of CHG) { if (t < k) break; l = lerp(l, lv, smooth((t - k) / 0.12)); }
  return l;
}
function buildCharge() {
  CHG = []; let prev = SH.drop, lv0 = 1;
  [15, 45, 78, 100].forEach((target, i) => {
    const ks = CHARGE.filter((k) => k > prev - 1e-6 && k <= MILES[i] + 1e-6);
    ks.forEach((k, j) => CHG.push([k, lerp(lv0, target, (j + 1) / ks.length)]));
    prev = MILES[i] + 1e-3; lv0 = target;
  });
}

// ------------------------------------------------------------------ el protagonista
const VW = 1.15;
function heroX(t) { if (t < T.WALK) return 0; const a = 0.6, d = t - T.WALK; return d < a ? VW * d * d / (2 * a) : VW * (a / 2 + d - a); }
function aAt(t) {
  const r = { anchor: V3(heroX(t), 0, 0), pose: null, g: 0.25, ik: [], head: 0, facing: 1, scale: 1 };
  const lvl = battAt(t);
  if (t < T.CRIT) {
    r.pose = breathe(mix(P7.stand, P7.tired, smooth(1 - lvl / 90) * 0.85), t, 1.2);
  } else if (t < T.GRAB) {
    r.pose = breathe(mix(mix(P7.tired, P7.crit, smooth(prog(t, T.CRIT, 6.9))), P7.look, smooth(prog(t, T.LOOK0, T.LOOK0 + 0.35))), t, 1.4);
    if (t >= T.LOOK0) r.facing = -1;                                // se gira a mirar los cables y a quién están conectados
  } else if (t < T.SNAP) {
    r.facing = -1;
    r.pose = mix(P7.look, P7.tired, smooth(prog(t, T.GRAB, T.SNAP)));
    r.pose.lean = lerp(18, 4, smooth(prog(t, 8.55, T.SNAP)));
    r.grab = smooth(prog(t, T.GRAB, T.GRAB + 0.12));
    r.pull = smooth(prog(t, 8.58, T.SNAP));
  } else if (t < T.DROP) {
    r.facing = -1;
    r.pose = mix(P7.tired, P7.rip, easeOut(prog(t, T.SNAP, T.SNAP + 0.12)));
  } else if (t < T.WALK) {
    r.pose = breathe(mix(P7.rip, P7.stand, smooth(prog(t, T.DROP, T.DROP + 0.35))), t, 1);
  } else {
    const up = smooth(lvl / 100), amp = lerp(17, 24, up);
    const base = mix(P7.walkTired, P7.walk, up);
    r.pose = walk(base, heroX(t) / 0.575 * Math.PI, amp * smooth(prog(t, T.WALK, T.WALK + 0.4)), 1.3, 0.85);
    r.pose.lean += 1.2 * Math.sin(heroX(t) / 0.575 * Math.PI * 2);
    if (t > T.FULL) { const f = smooth(prog(t, T.FULL, T.FULL + 0.8)); r.pose.head -= 6 * f; r.pose.lean -= 2 * f; }
  }
  // grietas: apagadas mientras le vacían; último destello antes de arrancar los cables; después crecen con la batería
  const flash = Math.exp(-Math.abs(t - 8.62) / 0.12) * (t < T.SNAP + 0.3 ? 1 : 0);
  r.g = t < T.DROP ? 0.12 + 0.45 * lvl / 90 + 2.2 * flash : 0.4 + 1.6 * lvl / 100 + 0.5 * beatPulse(t);
  return r;
}

// ------------------------------------------------------------------ las 4 siluetas del entorno (pegadas al móvil, indiferentes)
const SIL = [
  { p: V3(-2.25, 0, 1.0), f: -1, s: 1.0, ph: 0.3 },
  { p: V3(-2.95, 0, -0.85), f: 1, s: 1.04, ph: 1.7 },
  { p: V3(-1.55, 0, -2.3), f: -1, s: 0.97, ph: 2.9 },
  { p: V3(0.95, 0, -2.3), f: 1, s: 1.02, ph: 4.1 },
];
function silAct(i, t) {
  const d = SIL[i];
  const p = breathe(P7.phone, t, 1.0, d.ph);
  p.head += 3 * Math.sin(t * 0.7 + d.ph);
  return { anchor: d.p.clone(), pose: p, g: 0, ik: [], head: 0, facing: d.f, scale: d.s };
}

// ------------------------------------------------------------------ la compañera cálida (16.5 s): llega por detrás y camina a su lado
function mateAt(t) {
  const hx = heroX(t), catchUp = smooth(prog(t, T.MATE, 18.6));
  const x = hx + 0.6 - 4.6 * (1 - catchUp);
  const vx = VW + 4.6 * (smooth(prog(t + 0.02, T.MATE, 18.6)) - smooth(prog(t - 0.02, T.MATE, 18.6))) / 0.04;
  const ph = (x + 3) / 0.56 * Math.PI;
  const p = walk(P7.walk, ph, lerp(22, 26, clamp((vx - VW) / 2)), 1.3, 0.85);
  p.head -= 4;
  return { anchor: V3(x, 0, -0.9), pose: p, g: 1.3 + 0.4 * beatPulse(t), ik: [], head: 0, facing: 1, scale: 0.96 };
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
  return [(l.x / pl.SZ + 0.5) * pl.CW, (0.5 - l.y / pl.SZ) * pl.CW];
}
function plToW(pl, px) { return V3((px[0] / pl.CW - 0.5) * pl.SZ, (0.5 - px[1] / pl.CW) * pl.SZ, 0).applyMatrix4(pl.m.matrixWorld); }
function drawOnPlane(pl, act, fr, seed, style, center) {
  placePlane(pl, center || act.anchor.clone().add(V3(0, 0.95, 0)));
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  const k = pl.PXM * MPU * (act.scale || 1);
  const ik = act.ik.map((q) => ({ side: q.side, amt: q.amt ?? 1, target: typeof q.target === 'function' ? q.target : toPl(pl, q.target) }));
  const J = drawStick(toPl(pl, act.anchor.clone().add(V3(0, 0.015, 0))), k, act.pose, { seed: seed + fr * 7, anchorHip: false, facing: act.facing, ik, cracks: act.g, headShift: act.head, ...style });
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  return J;
}
const lerpPx = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];

// ------------------------------------------------------------------ cables
const CAB_N = 30;
const _curves = [[], [], [], []];
let FREE = [];                                                   // extremos libres tras el SNAP (balística + suelo)
function freeEnd(i, t) {
  const f = FREE[i], dt = Math.max(0, t - T.SNAP);
  const tl = (f.v.y + Math.sqrt(f.v.y * f.v.y + 2 * 9.8 * (f.p.y - 0.04))) / 9.8;     // instante en que toca el suelo
  const d = Math.min(dt, tl), slide = Math.max(0, dt - tl);
  const q = V3(f.p.x + f.v.x * d + f.v.x * 0.25 * (1 - Math.exp(-slide / 0.12)), Math.max(0.04, f.p.y + f.v.y * d - 4.9 * d * d), f.p.z + f.v.z * d);
  return q;
}
function cablePoints(i, P, Q, t, sag) {
  const pts = _curves[i]; pts.length = 0;
  for (let k = 0; k <= CAB_N; k++) {
    const u = k / CAB_N, b = 4 * u * (1 - u);
    const p = P.clone().lerp(Q, u);
    p.y -= sag * b; p.z += 0.05 * Math.sin(t * 1.9 + i * 1.3 + u * 3) * b; p.x += 0.03 * Math.sin(t * 1.3 + i) * b;
    p.y = Math.max(p.y, 0.03);                                    // nunca atraviesa el suelo
    pts.push(p);
  }
  return pts;
}
function setTube(m, pts, r) {
  m.geometry.dispose();
  m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), CAB_N * 2, r, 6, false);
}
function alongPts(pts, u) { const f = clamp(u) * (pts.length - 1), a = Math.floor(f), b = Math.min(pts.length - 1, a + 1); return pts[a].clone().lerp(pts[b], f - a); }

// ------------------------------------------------------------------ cámara
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
function shotA(t) {                                               // plaza fría: él en el centro, las 4 siluetas y los cables que le vacían
  const u = smooth(prog(t, 0, T.CRIT));
  return { pos: V3(lerp(0.4, 0.0, u), lerp(2.2, 1.9, u), lerp(7.0, 6.2, u)), tgt: V3(lerp(-0.95, -0.85, u), lerp(1.85, 1.65, u), -0.6), fov: 62 };
}
function shotB(t) {                                               // al 1 %: plano cercano, casi de rodillas; mira los cables y los arranca
  const u = smooth(prog(t, T.CRIT, T.DROP));
  return { pos: V3(lerp(1.5, 1.1, u), lerp(1.35, 1.2, u), lerp(5.4, 4.7, u)), tgt: V3(lerp(-0.7, -0.85, u), lerp(1.0, 0.92, u), -0.35), fov: 50 };
}
function orbit(ax, R, phi, h, tgtY, tx = 0.5) {                  // phi: ángulo entre la marcha (+x) y la cámara (90 = perfil puro)
  const a = THREE.MathUtils.degToRad(phi);
  return { pos: V3(ax + R * Math.cos(a), h, R * Math.sin(a)), tgt: V3(ax + tx, tgtY, -0.4) };
}
function shotC(t) {                                               // drop: cámara de lado, orbita despacio de perfil a 3/4 mientras camina
  const u = easeInOut(prog(t, T.DROP, T.MATE)), ax = heroX(t);
  const o = orbit(ax, lerp(5.4, 6.4, u), lerp(84, 64, u), lerp(1.45, 1.75, u), lerp(1.0, 1.15, u), lerp(0.3, 0.9, u));
  return { ...o, fov: 50 };
}
function shotD(t) {                                               // los dos caminan juntos, sin cables: dolly lateral continuo hasta el final
  const u = easeInOut(prog(t, T.MATE, T.END)), ax = heroX(t);
  const c0 = shotC(T.MATE - 1e-3);
  const o = orbit(ax, lerp(6.4, 11.5, u), lerp(64, 74, u), lerp(1.75, 2.9, u), lerp(1.15, 1.5, u), lerp(0.9, 1.6, u));
  o.pos.y += 0; return { ...o, fov: lerp(50, 54, u) };
}
function camAt(t) {
  let c;
  if (t < T.CRIT) c = shotA(t);
  else if (t < T.DROP) c = shotB(t);
  else if (t < T.MATE) c = shotC(t);
  else c = shotD(t);
  c = { pos: c.pos.clone(), tgt: c.tgt.clone(), fov: c.fov };
  const sc = Math.max(1, c.pos.distanceTo(c.tgt) / 6);
  c.pos.x += n1(t) * 0.06 * sc; c.pos.y += n2(t) * 0.05 * sc;
  const sh = (t >= T.SNAP && t < T.SNAP + 0.25 ? 0.05 * Math.exp(-(t - T.SNAP) / 0.06) : 0) + (t >= T.DROP ? 0.12 * Math.exp(-(t - T.DROP) / 0.18) : 0);
  if (sh > 0.001) { c.pos.x += Math.sin(t * 91) * sh; c.pos.y += Math.cos(t * 77) * sh; }
  const punch = 0.012 * beatPulse(t) + 0.05 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.2) : 0);
  c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  return c;
}

// ------------------------------------------------------------------ partículas
let SPB = [], SPK = [];
function buildSparks() {
  const r = mulberry32(2030); SPK = [];
  for (const b of SPB) for (let i = 0; i < b.n && SPK.length < SPARK_N; i++) {
    const a = r() * Math.PI * 2, el = (r() - 0.3) * Math.PI * 0.9, sp = b.sp * (0.35 + r() * 0.9);
    const off = b.rad ? V3(Math.cos(a) * b.rad * r(), (r() - 0.5) * (b.hy || 0), Math.sin(a) * b.rad * r() * 0.4) : V3(0, 0, 0);
    SPK.push({ b, off, vx: Math.cos(a) * Math.cos(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp * 0.5, vy: Math.sin(el) * sp + b.up * (0.4 + r()), life: b.life * (0.5 + r() * 0.8), sz: 0.5 + r() });
  }
}
function particlesAt(t, kp, dawn) {
  const pa = sparkPts.geometry.attributes.position, ca = sparkPts.geometry.attributes.color;
  for (let i = 0; i < SPARK_N; i++) {
    const s = SPK[i], dt = s ? t - s.b.t : -1;
    if (!s || !(dt >= 0 && dt < s.life)) { pa.setXYZ(i, 0, -999, 0); ca.setXYZ(i, 0, 0, 0); continue; }
    const pos = typeof s.b.pos === 'function' ? s.b.pos() : s.b.pos;
    pa.setXYZ(i, pos.x + s.off.x + s.vx * dt, Math.max(0.02, pos.y + s.off.y + s.vy * dt - (s.b.grav ?? 2.5) * dt * dt), pos.z + s.off.z + s.vz * dt);
    const v = Math.pow(1 - dt / s.life, 1.3) * s.sz * (s.b.g ?? 1.6), cc = s.b.col;
    ca.setXYZ(i, v * cc[0], v * cc[1], v * cc[2]);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  const ax = heroX(t);
  const da = dustPts.geometry.attributes.position, dc = dustPts.geometry.attributes.color;      // polvo dorado del amanecer
  for (let i = 0; i < DUST_N; i++) {
    const m = dusts[i], x = ax - 8 + ((m.x * 22 + t * (0.4 + 0.3 * m.sp)) % 22);
    da.setXYZ(i, x, 0.2 + m.y * 5 + Math.sin(t * 0.6 * m.sp + m.ph) * 0.25, -4 + m.z * 8);
    const v = dawn * (0.2 + 0.8 * m.sz) * (0.5 + 0.5 * Math.sin(t * 2 * m.sp + m.ph)) * (1 + 0.5 * kp) * 0.8;
    dc.setXYZ(i, v, v * 0.7, v * 0.32);
  }
  da.needsUpdate = true; dc.needsUpdate = true;
  const ma = mistPts.geometry.attributes.position, mc = mistPts.geometry.attributes.color;      // llovizna fría de la plaza
  for (let i = 0; i < MIST_N; i++) {
    const m = mists[i];
    ma.setXYZ(i, -9 + m.x * 14 + Math.sin(t * 0.3 + m.ph) * 0.2, 7 - ((m.y * 7 + t * (1.4 + m.sp)) % 7), -7 + m.z * 11);
    const v = (1 - dawn) * (0.25 + 0.3 * m.sp);
    mc.setXYZ(i, v * 0.6, v * 0.8, v);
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
// ícono de batería: cuerpo redondeado + borne, relleno proporcional y porcentaje grande (clamp a márgenes T2)
function battery(x, y, w, lvl, rgb, a, opts = {}) {
  if (a <= 0.01) return;
  const h = w * 0.5, cap = w * 0.07, tw = w + cap;
  const cx = clamp(x, SAFE.left + tw / 2 + 4, W - SAFE.right - tw / 2 - 4), cy = clamp(y, SAFE.top + h / 2 + 4, H - SAFE.bottom - h / 2 - 4);
  let ccy = cy;
  const av = opts.avoid; if (av && cx + tw / 2 > av.x0 - 10 && cx - tw / 2 < av.x1 + 10 && ccy + h / 2 > av.y0 - 10 && ccy - h / 2 < av.y1 + 10) ccy = av.y0 - h / 2 - 14;   // nunca encima de otra
  const x0 = cx - tw / 2, y0 = ccy - h / 2;
  LABEL_BOXES.push({ txt: opts.txt === false ? 'bat' : `${Math.round(lvl)}%`, x0, x1: x0 + tw, y0, y1: y0 + h });
  ctx.save(); ctx.globalAlpha = a;
  ctx.shadowColor = `rgba(${rgb},0.9)`; ctx.shadowBlur = opts.glow ?? 18;
  ctx.fillStyle = 'rgba(6,6,10,0.78)'; rrect(ctx, x0, y0, w, h, h * 0.22); ctx.fill();
  ctx.lineWidth = Math.max(3, w * 0.035); ctx.strokeStyle = `rgba(${rgb},0.95)`; ctx.stroke();
  ctx.fillStyle = `rgba(${rgb},0.95)`; rrect(ctx, x0 + w + 1, ccy - h * 0.22, cap, h * 0.44, cap * 0.4); ctx.fill();
  const pad = w * 0.06, fw = Math.max(lvl > 0.5 ? 3 : 0, (w - pad * 2) * clamp(lvl / 100));
  ctx.shadowBlur = (opts.glow ?? 18) * 1.4;
  const gr = ctx.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(1, `rgba(${rgb},0.7)`);
  ctx.fillStyle = gr; rrect(ctx, x0 + pad, y0 + pad, fw, h - pad * 2, h * 0.12); ctx.fill();
  if (opts.txt !== false) {
    ctx.shadowBlur = 0; ctx.font = `900 ${Math.round(h * 0.56)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(5, h * 0.12); ctx.strokeStyle = 'rgba(6,4,2,0.95)';
    const s = `${Math.max(1, Math.round(lvl))}%`; ctx.strokeText(s, x0 + w / 2, ccy + 2); ctx.fillStyle = '#fff6e6'; ctx.fillText(s, x0 + w / 2, ccy + 2);
  }
  ctx.restore();
}
const battRGB = (lvl, post) => post ? '255,204,100' : lvl > 50 ? '255,204,100' : lvl > 20 ? '255,150,60' : '255,72,48';

// ------------------------------------------------------------------ render
let showSafe = false;
const GOLD3 = [1.0, 0.72, 0.36];
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t);
  LABEL_BOXES.length = 0;
  const c = camAt(t);
  camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld();
  const df = t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.22) : 0;
  const dawn = smooth(prog(t, T.DROP + 0.2, 13.2));
  const post = t >= T.DROP;
  const lvl = battAt(t), lvlQ = battAt(tq);
  let heroBox = null;
  const drain = smooth(1 - lvl / 90);                              // lo que las siluetas le han robado
  // ---- actores (primero los dibujos: los cables se enganchan a sus articulaciones)
  const A = aAt(tq);
  const coldRim = { col: 'rgba(165,212,255,0.95)', dx: -1.5, dy: -1.6, wid: 1.6, blur: 4, a: 1 };
  const goldRim = { col: 'rgba(255,204,120,0.95)', dx: 0.4, dy: -1.6, wid: 2.0, blur: 7, a: 1 };
  // brazos que agarran los cables y tiran (IK a su pecho, luego hacia las siluetas)
  if (A.grab) {
    const chestW = A.anchor.clone().add(V3(0, 0.98, 0));
    const tgt = chestW.clone().add(V3(-0.5 * A.pull, 0.18 * A.pull, 0));
    A.ik = [{ side: 'r', target: tgt, amt: A.grab }, { side: 'l', target: tgt.clone().add(V3(0.05, -0.06, 0)), amt: A.grab }];
  }
  const Ja = drawOnPlane(PL_A, A, fr, 1, { rim: post ? goldRim : coldRim, glow: post ? 'rgba(255,190,100,0.55)' : 'rgba(150,190,255,0.25)' }, A.anchor.clone().add(V3(0, 0.95, 0)));
  const chestA = plToW(PL_A, lerpPx(Ja.hip, Ja.neck, 0.62));
  const handA = plToW(PL_A, lerpPx(Ja.ha_r, Ja.ha_l, 0.5));
  // siluetas: azules, más brillantes cuanto más le roban; tras el drop quedan en la penumbra fría
  const Js = SIL.map((d, i) => {
    const act = silAct(i, tq), dim = smooth(prog(t, T.DROP, T.DROP + 0.5));
    const br = (0.35 + 0.65 * drain) * (1 - 0.75 * dim);
    const colr = `rgb(${Math.round(lerp(26, 70, br))},${Math.round(lerp(40, 130, br))},${Math.round(lerp(70, 235, br))})`;
    const sty = { color: colr, back: colr, ink: '#04060c', glow: `rgba(90,170,255,${0.3 + 0.6 * br})`, rim: { col: `rgba(150,210,255,${0.5 + 0.5 * br})`, dx: 0.6, dy: -1.6, wid: 2.0, blur: 5, a: 1 },
      ik: [{ side: 'r', target: (J) => [J.sh[0] + J.k0 * 34 * d.f, J.sh[1] + J.k0 * 30], amt: 1 }, { side: 'l', target: (J) => [J.sh[0] + J.k0 * 30 * d.f, J.sh[1] + J.k0 * 36], amt: 1 }] };
    const J = drawOnPlane(PL_S[i], { ...act, ik: [] }, fr, 20 + i * 5, sty, act.anchor.clone().add(V3(0, 0.95, 0)));
    return { J, chest: plToW(PL_S[i], lerpPx(J.hip, J.neck, 0.6)), phone: plToW(PL_S[i], lerpPx(J.ha_r, J.ha_l, 0.5)), br };
  });
  // compañera
  let M = null;
  PL_M.m.visible = t >= T.MATE;
  if (PL_M.m.visible) {
    M = mateAt(tq);
    const sty = { color: '#ffe2b0', back: '#e8b878', ink: '#2a1404', glow: 'rgba(255,190,100,0.6)', rim: goldRim };
    M.J = drawOnPlane(PL_M, M, fr, 40, sty, M.anchor.clone().add(V3(0, 0.95, 0)));
  }
  // ---- cables
  CABLES.forEach((cb, i) => {
    const P = Js[i].chest;
    let Q, sag;
    if (t < T.GRAB) { Q = chestA.clone(); sag = 0.42; }
    else if (t < T.SNAP) { Q = chestA.clone().lerp(handA, A.grab ?? 1); sag = lerp(0.42, 0.18, A.pull ?? 0); }
    else { Q = freeEnd(i, t); sag = lerp(0.3, 1.4, smooth(prog(t, T.SNAP, T.SNAP + 0.5))); }
    const pts = cablePoints(i, P, Q, t, sag);
    setTube(cb.core, pts, 0.016); setTube(cb.glow, pts, 0.05);
  });
  const off = smooth(prog(t, T.SNAP + 0.05, T.DROP + 0.25));           // caen apagados
  cableCore.color.setRGB(lerp(0.75, 0.12, off) * 1.4, lerp(1.0, 0.16, off) * 1.4, lerp(1.25, 0.24, off) * 1.4);
  cableGlow.opacity = 0.35 * (1 - off) * (0.85 + 0.15 * Math.sin(t * 9));
  // pulsos dorados succionados: de su pecho hacia las siluetas
  {
    const pa = pulsePts.geometry.attributes.position, pc = pulsePts.geometry.attributes.color; let n = 0;
    if (t > 0.3 && t < T.SNAP) for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) {
      const s = (t * 0.85 + k / 6 + i * 0.13) % 1, p = alongPts(_curves[i], 1 - s);
      const v = (1 - Math.pow(s, 3)) * (t < T.CRIT ? 1.3 : 0.6) * smooth(prog(t, 0.3, 0.8));
      pa.setXYZ(n, p.x, p.y, p.z); pc.setXYZ(n, v * lerp(1.0, 0.45, s), v * lerp(0.72, 0.75, s), v * lerp(0.35, 1.0, s)); n++;
    }
    for (; n < PULSE_N; n++) { pa.setXYZ(n, 0, -999, 0); pc.setXYZ(n, 0, 0, 0); }
    pa.needsUpdate = true; pc.needsUpdate = true;
  }
  // ---- luces, cielo, mar
  heroL.position.copy(chestA).add(V3(0.3, 0.2, 0.9)); heroL.intensity = post ? 3 + 5 * lvl / 100 + 4 * kp : 0.6 * lvl / 90;
  SIL.forEach((d, i) => { SIL_L[i].position.copy(Js[i].phone).add(V3(0, 0.1, 0.3)); SIL_L[i].intensity = (1.5 + 5 * Js[i].br) * (1 - 0.8 * smooth(prog(t, T.DROP, T.DROP + 1.2))); });
  if (M) { mateL.position.copy(M.anchor).add(V3(0.2, 1.1, 0.8)); mateL.intensity = 5; } else mateL.intensity = 0;
  for (const l of LAMPS) l.L.intensity = l.warm ? lerp(10, 2, dawn) : lerp(14, 4, dawn);
  lampHeadWarm.opacity = lerp(1, 0.4, dawn);
  for (const s of screens) s.material.color.setScalar(lerp(1.0, 0.45, dawn));
  scene.fog = new THREE.FogExp2(col('#0c1424').lerp(col('#c08458'), dawn), lerp(0.016, 0.0042, dawn));
  skyMat.uniforms.uDawn.value = dawn;
  seaMat.uniforms.uT.value = t; seaMat.uniforms.uDawn.value = dawn; seaMat.uniforms.uSun.value.copy(sunDir);
  cloudMat.color.copy(col('#4a5680').lerp(col('#ffb070'), dawn)); cloudMat.opacity = lerp(0.3, 0.55, dawn);
  for (const m of cityMats) m.emissiveIntensity = lerp(1.0, 0.35, dawn);
  islandMat.color.copy(col('#1a2030').lerp(col('#6a4a4a'), dawn));
  hemi.intensity = lerp(1.8, 0.6, dawn); moon.intensity = lerp(1.4, 0.2, dawn); iceL.intensity = lerp(0.9, 0.2, dawn);
  sunL.intensity = 3.0 * dawn; warmHemi.intensity = 1.8 * dawn; fillL.intensity = 1.2 * dawn;
  renderer.toneMappingExposure = 1.05 + 0.5 * df;
  particlesAt(t, kp, dawn);
  renderer.render(scene, camera);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  // ---- luces 2D
  if (dawn > 0) { const sp = S(SUN_FAR()); if (sp[2] < 1) { godRays(sp[0], sp[1], dawn, t); halo(sp[0], sp[1], 700, '255,190,110', 0.45 * dawn); } }
  Js.forEach((s, i) => { const p = S(s.phone); if (p[2] < 1) halo(p[0], p[1], 60 + 50 * s.br, '110,180,255', (0.35 + 0.4 * s.br) * (1 - 0.7 * smooth(prog(t, T.DROP, T.DROP + 1.2)))); });
  { const p = S(chestA); if (post) halo(p[0], p[1], 160 + 120 * lvl / 100 + 40 * kp, '255,180,80', 0.18 + 0.3 * lvl / 100 + 0.2 * kp);
    else halo(p[0], p[1], 90, '255,180,80', 0.25 * lvl / 90 + 0.6 * Math.exp(-Math.abs(t - 8.62) / 0.12)); }
  if (M) { const p = S(M.anchor.clone().add(V3(0, 1.0, 0))); halo(p[0], p[1], 220, '255,180,90', 0.28); }
  // ---- grading
  ctx.globalCompositeOperation = 'multiply';
  const warm = Math.max(dawn, 0.42 * smooth(prog(t, T.DROP, T.DROP + 0.6)));
  const gc = [lerp(186, 255, warm), lerp(204, 226, warm), lerp(242, 196, warm)].map(Math.round);
  ctx.fillStyle = `rgb(${gc.join(',')})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const fl = 0.6 * df;
  if (fl > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,150,${fl})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (t >= T.SNAP && t < T.SNAP + 0.08) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(170,210,255,${0.35 * (1 - (t - T.SNAP) / 0.08)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (Math.abs(t - T.CRIT) < 0.04) { ctx.fillStyle = `rgba(0,0,0,${0.85 * (1 - Math.abs(t - T.CRIT) / 0.04)})`; ctx.fillRect(0, 0, W, H); }
  vignette(lerp(0.55, 0.4, dawn));
  // ---- baterías (íconos 2D sobre cada personaje, siempre dentro de los márgenes)
  const pxH = (act) => { const a = S(act.anchor), b = S(act.anchor.clone().add(V3(0, 1.8, 0))); return Math.abs(a[1] - b[1]); };
  {
    const top = S(A.anchor.clone().add(V3(0, t < T.DROP ? 1.95 - 0.45 * smooth(prog(t, T.CRIT, 6.9)) : 2.05, 0)));
    const w = clamp(pxH(A) * 0.4, 150, 230);
    const crit = !post && lvl < 2;
    const blink = crit ? (Math.sin(t * 2 * Math.PI * 2.4) > -0.2 ? 1 : 0.25) : 1;
    battery(top[0], top[1] - w * 0.3, w * (1 + 0.08 * kp), lvlQ, battRGB(lvl, post), blink, { glow: post ? 22 + 20 * kp : 14 }); heroBox = LABEL_BOXES[LABEL_BOXES.length - 1];
  }
  if (!post || t < T.DROP + 0.6) Js.forEach((s, i) => {                     // las siluetas se llenan de azul mientras él se vacía
    const act = silAct(i, t), top = S(act.anchor.clone().add(V3(0, 2.0, 0)));
    if (top[2] >= 1 || top[0] < -50 || top[0] > W + 50) return;
    const fill = lerp(35 + i * 6, 100, drain), bw = clamp(pxH(act) * 0.22, 70, 110);
    battery(top[0], top[1], clamp(pxH(act) * 0.22, 70, 110), fill, '120,190,255', 0.85 * (1 - smooth(prog(t, T.DROP, T.DROP + 1.0))), { txt: false, glow: 10, avoid: heroBox });
  });
  if (M) { const top = S(M.anchor.clone().add(V3(0, 2.0, 0))), w = clamp(pxH(M) * 0.36, 130, 190);
    const mx = top[0];
    if (heroBox) { top[1] = (heroBox.y0 + heroBox.y1) / 2; top[0] = Math.max(top[0], heroBox.x1 + w * 0.55 + 18); }      // al lado de la suya, nunca encima
    if (mx > 60 && mx < W - 40) battery(top[0], top[1], w, 100, '255,204,100', smooth(prog(t, T.MATE + 0.6, T.MATE + 1.2)), { glow: 20 + 16 * kp }); }
  // ---- textos (degradado oscuro detrás: regla 2)
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.22, `rgba(5,3,3,${0.68 * a})`); g.addColorStop(0.78, `rgba(5,3,3,${0.68 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 5.5, 5.8)));
  band(220, 420, aIntro);
  caption('NO ESTÁS CANSADO', 300, aIntro, '#e6eefb', 62);
  caption('DE VIVIR.', 376, aIntro, '#e6eefb', 64);
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.12)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.12));
  band(222, a2 > 0 ? 610 : 430, Math.max(a1, a2));
  caption('ESTÁS CONECTADO', 300, a1, '#e6eefb', 60, pop(SH.txt1));
  caption('A QUIEN TE VACÍA.', 376, a1, '#e6eefb', 62, pop(SH.txt1));
  caption('CUIDA TU ENTORNO,', 478, a2, '#ffcf73', 60, pop(SH.txt2));
  caption('CUIDA TU ENERGÍA.', 554, a2, '#ffcf73', 62, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__labels = LABEL_BOXES.slice();
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop; T.SNAP = EV.snap; T.GRAB = EV.grab;
  KICKS = SH.kicks.map((k) => k.t); CHARGE = SH.charge; MILES = SH.miles; T.FULL = MILES[3];
  buildCharge();
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  // extremos de los cables al soltarlos: salen despedidos hacia las siluetas y caen al suelo
  FREE = SIL.map((d, i) => ({ p: V3(-0.42, 1.12, 0), v: V3(-1.6 - 0.5 * i, 1.4 + 0.3 * (i % 2), 0.35 * (d.p.z > 0 ? 1 : -1)) }));
  const GOLD = GOLD3, BLUE = [0.6, 0.8, 1.0];
  SPB = [];
  SPB.push({ t: T.SNAP, pos: V3(-0.35, 1.05, 0.05), n: 260, sp: 3.2, up: 0.4, life: 0.7, g: 1.8, col: BLUE, grav: 5, rad: 0.15 });
  SPB.push({ t: T.DROP, pos: V3(0, 1.0, 0.05), n: 420, sp: 4.2, up: 0.5, life: 1.2, g: 1.6, col: GOLD, grav: 1.6, rad: 0.4 });
  for (const k of CHARGE) { const x = heroX(k); SPB.push({ t: k, pos: V3(x, 1.05, 0.05), n: MILES.includes(k) ? 120 : 26, sp: MILES.includes(k) ? 2.6 : 1.4, up: 0.6, life: 0.8, g: 1.6, col: GOLD, grav: 1.2, rad: 0.25 }); }
  SPB.push({ t: MILES[3], pos: V3(heroX(MILES[3]), 1.0, 0.05), n: 360, sp: 3.6, up: 0.8, life: 1.5, g: 1.6, col: [1.0, 0.82, 0.5], grav: 0.8, rad: 0.5 });
  buildSparks();
  return { SH: { drop: SH.drop, charge: CHARGE.length, miles: MILES }, chg: CHG.map((c) => c.map((v) => +v.toFixed(2))) };
};
window.__ready = true;
