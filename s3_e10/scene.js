// S3 E10 (ES) - "EL ÚLTIMO VAGÓN" (soltar el miedo para no perder tu momento) - final de la temporada 3, 100% original
// Estación de tren nocturna azul fría: andén de piedra húmeda, columnas de hierro con farolas, reloj grande (23:55 -> 23:59),
// banco de madera y un tren elegante con el último vagón iluminado en ámbar (PRÓXIMA PARADA: TU FUTURO).
// El stickman kintsugi tira de una cadena atada a 3 baúles enormes (PASADO, QUÉ DIRÁN, MIEDO): no se mueven. Las puertas se
// cierran; suelta la cadena (7.65 s), toma su maleta pequeña y en el DROP (8.0 s) corre de perfil y sube al vagón. El tren
// deja los baúles bajo las farolas frías y cruza un viaducto al amanecer: él va sentado junto a la ventanilla, en paz.
// Three.js (estación / viaducto; 30 fps) + stickman 2D de tinta (12 fps).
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
scene.background = col('#05070c');
scene.fog = new THREE.FogExp2(col('#1a2232'), 0.022);
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 400);

// ------------------------------------------------------------------ materiales y texturas
function dotTexture(hard = 0.25) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(hard, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const DOT = dotTexture(0.35), SOFT = dotTexture(0.02);
const cvTex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.anisotropy = 8; return t; };
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
const stdM = (c, o = {}) => new THREE.MeshStandardMaterial({ color: col(c), roughness: 0.7, metalness: 0.2, ...o });
function box(grp, mat, x0, x1, y0, y1, z0, z1) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); grp.add(m); return m; }
function cyl(grp, mat, x, y0, y1, z, r0, r1 = r0, seg = 20) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg), mat); m.position.set(x, (y0 + y1) / 2, z); grp.add(m); return m; }
function rod(grp, mat, a, b, r, seg = 10) {
  const d = b.clone().sub(a), L = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg), mat);
  m.position.copy(a.clone().add(b).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); grp.add(m); return m;
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function seeds(n, s) { const r = mulberry32(s), a = []; for (let i = 0; i < n; i++) a.push({ a: r(), b: r(), c: r(), d: r(), e: r() }); return a; }
function softPoints(n, map, order, blend) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('pcol', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('palpha', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('psize', new THREE.BufferAttribute(new Float32Array(n), 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, scale: { value: 900 } },
    vertexShader: 'attribute vec3 pcol; attribute float palpha; attribute float psize; varying vec3 vC; varying float vA; uniform float scale;\n' +
      'void main(){ vC = pcol; vA = palpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = psize * scale / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D map; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC, t.a * vA); }',
    transparent: true, depthWrite: false, blending: blend,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = order; scene.add(p);
  p.set = (i, x, y, z, c, a, s) => { const P = g.attributes.position.array, C = g.attributes.pcol.array; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; C[i * 3] = c[0]; C[i * 3 + 1] = c[1]; C[i * 3 + 2] = c[2]; g.attributes.palpha.array[i] = a; g.attributes.psize.array[i] = s; };
  p.done = () => { for (const k of ['position', 'pcol', 'palpha', 'psize']) g.attributes[k].needsUpdate = true; };
  return p;
}
function actorPlane(order, CW = 2048, SZ = 3.2) {
  const c = document.createElement('canvas'); c.width = c.height = CW;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = order; scene.add(m);
  return { c, g: c.getContext('2d'), tex, m, center: V3(0, 0, 0), CW, SZ, PXM: CW / SZ };
}

// ------------------------------------------------------------------ texturas y cielo (base del S3E09)
function ashlarTex(seed, base, rows, cols, w = 512, h = 512, rep = null, moss = 0.1) {
  const [c, g] = canvas(w, h), r = mulberry32(seed);
  g.fillStyle = '#1b1c20'; g.fillRect(0, 0, w, h);
  const rh = h / rows;
  for (let j = 0; j < rows; j++) {
    let x = -r() * (w / cols);
    while (x < w) {
      const bw = (w / cols) * (0.7 + r() * 0.6), cc = col(base).offsetHSL((r() - 0.5) * 0.03, (r() - 0.5) * 0.05, (r() - 0.5) * 0.12);
      g.fillStyle = '#' + cc.getHexString(); g.fillRect(x + 2, j * rh + 2, bw - 4, rh - 4);
      for (let k = 0; k < 18; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.07})`; g.fillRect(x + r() * bw, j * rh + r() * rh, 2 + r() * 16, 1 + r() * 4); }
      const lg = g.createLinearGradient(0, j * rh, 0, (j + 1) * rh); lg.addColorStop(0, 'rgba(255,255,255,0.08)'); lg.addColorStop(1, 'rgba(0,0,0,0.18)');
      g.fillStyle = lg; g.fillRect(x + 2, j * rh + 2, bw - 4, rh - 4);
      x += bw;
    }
  }
  for (let i = 0; i < 60 * moss * 10; i++) { g.fillStyle = `rgba(${40 + r() * 30},${60 + r() * 30},${50 + r() * 20},${0.1 + r() * 0.15})`; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 18, 2 + r() * 6, 0, 0, 7); g.fill(); }
  return cvTex(c, rep);
}
function paverTex() {
  const [c, g] = canvas(1024, 256), r = mulberry32(21);
  g.fillStyle = '#16171b'; g.fillRect(0, 0, 1024, 256);
  for (let j = 0; j < 4; j++) { let x = -r() * 80; while (x < 1024) { const bw = 70 + r() * 60, cc = col('#7a7c84').offsetHSL(0, 0, (r() - 0.5) * 0.14); g.fillStyle = '#' + cc.getHexString(); rrect(g, x + 3, j * 64 + 3, bw - 6, 58, 8); g.fill(); for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(x + r() * bw, j * 64 + r() * 60, 3 + r() * 14, 2); } x += bw; } }
  return cvTex(c, [1, 1]);
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

const tiled = (tex, rx, ry) => { const t = tex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
const stoneM = (tex, rx, ry, c = '#9a9ca6') => stdM(c, { map: tiled(tex, rx, ry), roughness: 0.92, metalness: 0.02 });


// ------------------------------------------------------------------ cielo y sol
function skyCanvas() { const [c, g] = canvas(64, 512); const t = cvTex(c); return { c, g, t }; }
const SKY = skyCanvas();
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.MeshBasicMaterial({ map: SKY.t, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false }));
skyMesh.renderOrder = -10; scene.add(skyMesh);
const SUN = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dotTexture(0.12), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, color: col('#ffd8a0') }));
SUN.renderOrder = -5; scene.add(SUN);
function ridgeTex(seed, rough, peaks) {
  const [c, g] = canvas(2048, 512), r = mulberry32(seed);
  const oct = [[6, 0.5], [13, 0.25], [29, 0.12], [61, 0.06]].map(([n, a]) => ({ n, a: a * rough * 2.2, v: Array.from({ length: n + 2 }, () => r()) }));
  const val = (x) => oct.reduce((s, o) => { const f = x * o.n, i = Math.floor(f), u = f - i, e = u * u * (3 - 2 * u); return s + o.a * lerp(o.v[i], o.v[i + 1], e); }, 0);
  const pk = Array.from({ length: peaks }, () => [r(), 0.15 + 0.35 * r(), 0.05 + 0.07 * r()]);
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 512);
  for (let i = 0; i <= 512; i++) { const x = i / 512; let y = 0.22 + val(x) * 0.6; for (const [px, ph, pw] of pk) { const d = Math.abs(x - px) / pw; if (d < 1) y += ph * (1 - d * d) * (1 - d * 0.3); } g.lineTo(x * 2048, 512 - clamp(y, 0.05, 0.98) * 480); }
  g.lineTo(2048, 512); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const MOUNT = [[-110, 220, 11, 0.42, 7], [-160, 320, 23, 0.34, 5], [-230, 480, 37, 0.3, 4]].map(([z, w, seed, rough, pk], i) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.25), new THREE.MeshBasicMaterial({ map: ridgeTex(seed, rough, pk), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  m.position.set(8 - i * 10, -18 + w * 0.25 / 2 - i * 6, z); m.renderOrder = -4; scene.add(m); return m;
});


const mistTex = (() => {
  const [c, g] = canvas(512, 256), r = mulberry32(17);
  for (let i = 0; i < 90; i++) { const x = r() * 512, y = 70 + r() * 120, rr = 30 + r() * 70; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(255,255,255,${0.16 + r() * 0.16})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256); }
  const fade = g.createLinearGradient(0, 0, 0, 256); fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.25, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(0, 0, 512, 256);
  const fx = g.createLinearGradient(0, 0, 512, 0); fx.addColorStop(0, 'rgba(0,0,0,1)'); fx.addColorStop(0.12, 'rgba(0,0,0,0)'); fx.addColorStop(0.88, 'rgba(0,0,0,0)'); fx.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = fx; g.fillRect(0, 0, 512, 256);
  return new THREE.CanvasTexture(c);
})();

const CLOUD_N = 22, CLS = seeds(CLOUD_N, 61);
const cloudTex = (() => { const [c, g] = canvas(256, 128); const r = mulberry32(3); for (let i = 0; i < 26; i++) { const x = 30 + r() * 196, y = 40 + r() * 50, rr = 18 + r() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); } return new THREE.CanvasTexture(c); })();
const CLOUDS = CLS.map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.renderOrder = -3; scene.add(m); return m; });


function spire(grp, seed, x, z, h, r0) {
  const r = mulberry32(seed), geo = new THREE.CylinderGeometry(r0 * 0.55, r0, h, 14, 18, false);
  const P = geo.attributes.position, v = V3(0, 0, 0);
  const ph = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); const a = Math.atan2(v.z, v.x), u = (v.y + h / 2) / h;
    const k = 1 + 0.18 * Math.sin(a * 3 + ph[0] + u * 5) + 0.1 * Math.sin(a * 7 + ph[1] + u * 13) + 0.08 * Math.sin(u * 23 + ph[2]) - (u > 0.92 ? (u - 0.92) * 4 : 0);
    v.x *= k; v.z *= k; P.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, stdM('#3e4250', { map: tiled(T_PIER, 3, h / 6), roughness: 0.95, metalness: 0 }));
  m.position.set(x, -60 + h / 2, z); grp.add(m);
  // pinos oscuros en la cima
  const top = -60 + h;
  for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.5 + r() * 0.6, 2 + r() * 2.5, 6), stdM('#141a1c', { roughness: 1 })); t.position.set(x + (r() - 0.5) * r0 * 0.8, top + 0.8 + r(), z + (r() - 0.5) * r0 * 0.8); grp.add(t); }
  return m;
}

// ------------------------------------------------------------------ medidas
const ZP = 0.15;                                                        // carril del protagonista en el andén
const PLAT = { x0: -20, x1: 26, z0: -1.0, z1: 5.0, y: 0 };
const CAR = { len: 14, gap: 0.45, zn: -0.95, zf: -3.85, y0: -0.62, y1: 2.55, door: -0.6, doorW: 1.1, doorH: 2.12, win: [-2.15, 0.95, 2.5, 4.05, 5.6, 7.15, 8.7, 10.25], winW: 1.08, winY: [0.95, 1.85] };
const XR = -3.0;                                                        // trasera del último vagón (coordenadas del tren)
const TR = { x: -4.25 };                                                // centro de la pila de baúles
const TRUNKS = [{ name: 'PASADO', w: 1.16, h: 0.78, d: 0.74 }, { name: 'QUÉ DIRÁN', w: 1.0, h: 0.68, d: 0.68 }, { name: 'MIEDO', w: 0.84, h: 0.58, d: 0.6 }];
const SEAT = { x: 0.78, y: 0.48, z: -1.42 };                            // asiento junto a la ventanilla (coord. del tren)
const T_PIER = ashlarTex(7, '#8a7a6a', 10, 4, 512, 512, null, 0.1);
const T_WALL = ashlarTex(5, '#6a5f58', 8, 5, 512, 512, null, 0.05);
const T_BRICK = ashlarTex(12, '#4a3a36', 16, 8, 512, 512, null, 0.02);

// ------------------------------------------------------------------ texturas de la estación
function wetTileTex() {
  const [c, g] = canvas(1024, 512), r = mulberry32(41);
  g.fillStyle = '#121418'; g.fillRect(0, 0, 1024, 512);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) { const cc = col('#3e434c').offsetHSL(0, 0, (r() - 0.5) * 0.08); g.fillStyle = '#' + cc.getHexString(); g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
  for (let i = 0; i < 40; i++) { const x = r() * 1024, y = r() * 512, rr = 20 + r() * 80; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(10,12,18,0.55)'); gr.addColorStop(1, 'rgba(10,12,18,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  return cvTex(c);
}
function trunkFace(txt, w, h, seed) {
  const W_ = 512, H_ = Math.round(512 * h / w), [c, g] = canvas(W_, H_), r = mulberry32(seed);
  const gr = g.createLinearGradient(0, 0, 0, H_); gr.addColorStop(0, '#4a3826'); gr.addColorStop(1, '#2a1e14'); g.fillStyle = gr; g.fillRect(0, 0, W_, H_);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,220,180'},${r() * 0.06})`; g.fillRect(r() * W_, r() * H_, 2 + r() * 40, 1 + r() * 3); }
  // bandas de hierro, esquineros y remaches
  g.fillStyle = '#20242c'; for (const x of [W_ * 0.2, W_ * 0.8]) g.fillRect(x - 14, 0, 28, H_);
  g.fillRect(0, 0, W_, 18); g.fillRect(0, H_ - 18, W_, 18);
  g.fillStyle = '#7a8496'; for (const x of [W_ * 0.2, W_ * 0.8]) for (let y = 30; y < H_; y += 40) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  for (const [x, y] of [[0, 0], [W_, 0], [0, H_], [W_, H_]]) { g.fillStyle = '#5a6272'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (x ? -46 : 46), y); g.lineTo(x, y + (y ? -46 : 46)); g.closePath(); g.fill(); }
  // rótulo pintado
  g.fillStyle = 'rgba(8,8,12,0.55)'; rrect(g, W_ * 0.24, H_ * 0.3, W_ * 0.52, H_ * 0.4, 12); g.fill();
  const fs = Math.min(H_ * 0.26, (W_ * 0.5) / (txt.length * 0.62));
  g.font = `900 ${fs}px "Inter", "DejaVu Sans", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#e8eef8'; g.shadowColor = 'rgba(150,200,255,0.8)'; g.shadowBlur = 8; g.fillText(txt, W_ / 2, H_ / 2 + 2);
  return cvTex(c);
}
function signTex(txt, sub) {
  const [c, g] = canvas(1024, 96);
  g.fillStyle = '#0c0a08'; g.fillRect(0, 0, 1024, 96);
  g.strokeStyle = '#c89a4a'; g.lineWidth = 4; g.strokeRect(4, 4, 1016, 88);
  g.font = '800 44px "Inter", "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '3px';
  g.fillStyle = '#ffcf7a'; g.shadowColor = 'rgba(255,170,60,0.9)'; g.shadowBlur = 12; g.fillText(txt, 512, 50);
  return cvTex(c);
}

// ------------------------------------------------------------------ estación (noche azul fría)
const STATION = new THREE.Group(); scene.add(STATION);
const iron = stdM('#2a3140', { roughness: 0.45, metalness: 0.75 });
const ironHi = stdM('#4a5466', { roughness: 0.35, metalness: 0.8 });
{
  const g = STATION;
  // andén de piedra húmeda (poco rugoso: brillos de farolas y del tren)
  const wet = stdM('#8a92a4', { map: tiled(wetTileTex(), (PLAT.x1 - PLAT.x0) / 8, (PLAT.z1 - PLAT.z0) / 4), roughness: 0.22, metalness: 0.35 });
  box(g, [iron, iron, wet, iron, stoneM(T_WALL, 8, 1, '#5a5650'), iron], PLAT.x0, PLAT.x1, -1.15, PLAT.y, PLAT.z0, PLAT.z1);
  box(g, stdM('#c8a03a', { roughness: 0.6 }), PLAT.x0, PLAT.x1, 0.0, 0.004, PLAT.z0 + 0.12, PLAT.z0 + 0.24);     // línea de seguridad
  box(g, stoneM(T_WALL, 10, 1, '#7a7470'), PLAT.x0, PLAT.x1, -0.06, 0.006, PLAT.z0, PLAT.z0 + 0.1);              // bordillo de piedra
  // vía: balasto, traviesas y rieles
  box(g, stdM('#1a1c20', { roughness: 1 }), PLAT.x0, PLAT.x1, -1.6, -1.18, -5.0, PLAT.z0);
  for (let x = PLAT.x0; x < PLAT.x1; x += 0.6) box(g, stdM('#2a2420', { roughness: 0.9 }), x, x + 0.22, -1.18, -1.1, -3.5, -1.3);
  for (const z of [-3.12, -1.68]) box(g, ironHi, PLAT.x0, PLAT.x1, -1.1, -0.98, z - 0.035, z + 0.035);
  // andén lejano y muro de ladrillo con arcos
  box(g, stoneM(T_WALL, 10, 1, '#5a5650'), PLAT.x0, PLAT.x1, -1.15, 0, -9.5, -6.2);
  const brick = stoneM(T_BRICK, 1 / 3, 1 / 3, '#7a6a64');
  for (let x = PLAT.x0; x < PLAT.x1; x += 4) {
    const sh = new THREE.Shape(); sh.moveTo(x, 0); sh.lineTo(x + 4, 0); sh.lineTo(x + 4, 8); sh.lineTo(x, 8); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(x + 0.7, 0.6); hole.lineTo(x + 3.3, 0.6); hole.lineTo(x + 3.3, 4.2); hole.absarc(x + 2, 4.2, 1.3, 0, Math.PI, false); hole.lineTo(x + 0.7, 0.6); sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false, curveSegments: 16 }); geo.translate(0, 0, -11);
    g.add(new THREE.Mesh(geo, brick));
    // ventanales con luz tenue fría detrás de los arcos
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.9), basic(col('#2a3a58'), { transparent: true, opacity: 0.9 })); win.position.set(x + 2, 3.0, -11.2); g.add(win);
    for (let i = 0; i < 4; i++) box(g, iron, x + 0.7 + i * 0.86, x + 0.74 + i * 0.86, 0.6, 5.4, -11.12, -11.08);
  }
  // cubierta: cerchas de hierro en arco y lucernario oscuro
  for (let x = PLAT.x0 + 1; x < PLAT.x1; x += 6) {
    const pts = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; pts.push(V3(x, 4.6 + Math.sin(a) * 3.4, -3 + Math.cos(a) * 8.5)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.07, 6), iron));
    const pts2 = pts.map((p) => p.clone().add(V3(0, -0.45, 0)).multiply(V3(1, 1, 0.94)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 48, 0.04, 6), iron));
    for (let i = 0; i <= 24; i += 2) rod(g, iron, pts[i], pts2[i], 0.025, 5);
  }
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, PLAT.x1 - PLAT.x0, 40, 1, true, -Math.PI / 2, Math.PI), stdM('#0c1220', { roughness: 0.3, metalness: 0.5, side: THREE.BackSide }));
  roof.rotation.z = Math.PI / 2; roof.scale.set(0.4, 1, 1); roof.position.set((PLAT.x0 + PLAT.x1) / 2, 4.6, -3); g.add(roof);
}
// columnas de hierro fundido con farolas de globo (luz fría)
const LAMPS = [];
function column(g, x, z, lampDir = 1) {
  cyl(g, ironHi, x, 0, 0.28, z, 0.2, 0.17, 16);
  cyl(g, iron, x, 0.28, 4.4, z, 0.1, 0.08, 16);
  for (let y = 0.6; y < 4.2; y += 0.9) cyl(g, ironHi, x, y, y + 0.06, z, 0.115, 0.115, 16);
  cyl(g, ironHi, x, 4.2, 4.5, z, 0.12, 0.26, 16);
  const a = V3(x, 3.15, z), b = V3(x + 0.55 * lampDir, 3.15, z); rod(g, iron, a, b, 0.025, 6);
  rod(g, iron, V3(x, 2.85, z), V3(x + 0.4 * lampDir, 3.15, z), 0.018, 6);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), basic(col('#e4eeff')));
  globe.position.set(x + 0.55 * lampDir, 2.95, z); g.add(globe);
  cyl(g, iron, x + 0.55 * lampDir, 3.08, 3.16, z, 0.08, 0.04, 10);
  const L = new THREE.PointLight(col('#cfe0ff'), 5.5, 9, 1.4); L.position.copy(globe.position).add(V3(0, -0.1, 0)); g.add(L);
  LAMPS.push({ globe, L });
}
for (const [x, z, d] of [[-7.6, 2.0, 1], [2.9, 2.0, -1], [9.5, 2.0, 1], [-14, 2.0, 1], [16, 2.0, 1], [-10, -7.4, 1], [-2, -7.4, 1], [6, -7.4, 1], [14, -7.4, 1]]) column(STATION, x, z, d);
// lámpara colgante sobre los baúles (se quedarán bajo esta luz fría)
const PEND = (() => {
  const g = new THREE.Group(); g.position.set(TR.x + 0.2, 0, 0.35); STATION.add(g);
  rod(g, iron, V3(0, 3.25, 0), V3(0, 7.5, 0), 0.012, 5);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.2, 20, 1, true), stdM('#1a2030', { side: THREE.DoubleSide, metalness: 0.7, roughness: 0.4 })); shade.position.y = 3.2; g.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), basic(col('#eef4ff'))); bulb.position.y = 3.1; g.add(bulb);
  const L = new THREE.PointLight(col('#d4e4ff'), 7, 7, 1.3); L.position.y = 3.0; g.add(L);
  LAMPS.push({ globe: bulb, L });
  return g;
})();
// reloj grande de estación (24 h, sin reflejo: la esfera mira a la cámara)
const CLOCK = (() => {
  const g = new THREE.Group(); g.position.set(-2.35, 2.62, 0.55); STATION.add(g);
  rod(g, iron, V3(0, 0.5, 0), V3(0, 5.2, 0), 0.03, 6);
  const [c, cg] = canvas(512, 512); const tex = cvTex(c);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), basic(col('#ffffff'), { map: tex })); face.position.z = 0.051; g.add(face);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.1, 48), ironHi); rim.rotation.x = Math.PI / 2; g.add(rim);
  const L = new THREE.PointLight(col('#e8f0ff'), 1.2, 2.5, 1.5); L.position.set(0, 0, 0.5); g.add(L);
  return { g, c, cg, tex };
})();
// banco de madera y letrero del andén
{
  const g = STATION, wood = stdM('#5a3c24', { roughness: 0.7 });
  const bx = -7.0, bz = 1.1;
  for (const dx of [-0.8, 0.8]) { box(g, iron, bx + dx - 0.04, bx + dx + 0.04, 0, 0.45, bz - 0.22, bz + 0.22); box(g, iron, bx + dx - 0.04, bx + dx + 0.04, 0.45, 0.95, bz - 0.24, bz - 0.18); }
  for (let i = 0; i < 4; i++) box(g, wood, bx - 1.0, bx + 1.0, 0.45, 0.49, bz - 0.2 + i * 0.11, bz - 0.12 + i * 0.11);
  for (let i = 0; i < 3; i++) box(g, wood, bx - 1.0, bx + 1.0, 0.58 + i * 0.13, 0.67 + i * 0.13, bz - 0.24, bz - 0.2);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), basic(col('#ffffff'), { map: (() => { const [c, q] = canvas(512, 128); q.fillStyle = '#10203a'; q.fillRect(0, 0, 512, 128); q.strokeStyle = '#dfe8f8'; q.lineWidth = 6; q.strokeRect(6, 6, 500, 116); q.font = '800 64px "Inter", "DejaVu Sans", sans-serif'; q.fillStyle = '#eef4ff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('ANDÉN 1', 256, 68); return cvTex(c); })() }));
  sg.position.set(-9.4, 3.6, 0.6); g.add(sg); rod(g, iron, V3(-10, 3.8, 0.6), V3(-10, 6, 0.6), 0.015, 4); rod(g, iron, V3(-8.8, 3.8, 0.6), V3(-8.8, 6, 0.6), 0.015, 4);
}
// baúles enormes apilados (contacto exacto: cada uno apoya sobre el de abajo)
const TRUNK_MESH = [];
{
  let y = 0;
  TRUNKS.forEach((T, i) => {
    const face = trunkFace(T.name, T.w, T.h, 70 + i);
    const side = stdM('#3a2a1c', { roughness: 0.75 }), top = stdM('#4a3624', { roughness: 0.7 });
    const front = stdM('#ffffff', { map: face, roughness: 0.6, emissive: col('#ffffff'), emissiveMap: face, emissiveIntensity: 0.12 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(T.w, T.h, T.d), [side, side, top, side, front, side]);
    const dx = [0, 0.04, -0.03][i];
    m.position.set(TR.x + dx, y + T.h / 2, ZP - 0.08); STATION.add(m); TRUNK_MESH.push(m);
    // asa lateral de hierro (hacia el tren / la puerta)
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 6, 16, Math.PI), ironHi); h.rotation.set(0, Math.PI / 2, Math.PI); h.position.set(TR.x + dx + T.w / 2 + 0.012, y + T.h * 0.62, ZP - 0.08); STATION.add(h);
    y += T.h;
  });
}
const HANDLE = V3(TR.x + TRUNKS[0].w / 2 + 0.03, TRUNKS[0].h * 0.55, ZP - 0.02);     // donde engancha la cadena
// cadena: tubo que se rehace cada cuadro desde las manos hasta el asa
const chainMat = stdM('#8a92a4', { roughness: 0.3, metalness: 0.9 });
const CHAIN = new THREE.Mesh(new THREE.BufferGeometry(), chainMat); STATION.add(CHAIN);
// reflejos húmedos en el andén (vetas que bajan de cada luz)
const reflTex = (() => { const [c, g] = canvas(64, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); const gx = g.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, 64, 256); return new THREE.CanvasTexture(c); })();
const REFL = [];
function reflStreak(x, z, w, L, colr, op) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, L), basic(col(colr), { map: reflTex, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.006, z + L / 2); STATION.add(m); REFL.push(m); return m;
}

// ------------------------------------------------------------------ el tren (último vagón con interior ámbar + vagones y locomotora)
const TRAIN = new THREE.Group(); scene.add(TRAIN);
const paint = stdM('#1c2a3a', { roughness: 0.4, metalness: 0.5 }), paintDk = stdM('#121a24', { roughness: 0.5, metalness: 0.4 });
const gold = stdM('#c8a04a', { roughness: 0.3, metalness: 0.9, emissive: col('#4a3410'), emissiveIntensity: 0.4 });
const warm = (c = '#ffb860') => basic(col(c));
const WIN_GLASS = [];
function carBody(x0, last) {
  const g = new THREE.Group(); g.position.x = x0; TRAIN.add(g);
  const L = CAR.len, sh = new THREE.Shape();
  sh.moveTo(0, CAR.y0); sh.lineTo(L, CAR.y0); sh.lineTo(L, CAR.y1); sh.lineTo(0, CAR.y1); sh.closePath();
  const holes = [];
  const wins = last ? CAR.win : [1.4, 2.95, 4.5, 6.05, 7.6, 9.15, 10.7, 12.25];
  for (const wx of wins) { const cx = wx - (last ? XR : 0); holes.push([cx - CAR.winW / 2, CAR.winY[0], cx + CAR.winW / 2, CAR.winY[1], 0.1]); }
  if (last) holes.push([CAR.door - XR - CAR.doorW / 2, 0.02, CAR.door - XR + CAR.doorW / 2, CAR.doorH, 0.04]);
  for (const [a, b, c2, d, r] of holes) { const p = new THREE.Path(); p.moveTo(a + r, b); p.lineTo(c2 - r, b); p.quadraticCurveTo(c2, b, c2, b + r); p.lineTo(c2, d - r); p.quadraticCurveTo(c2, d, c2 - r, d); p.lineTo(a + r, d); p.quadraticCurveTo(a, d, a, d - r); p.lineTo(a, b + r); p.quadraticCurveTo(a, b, a + r, b); sh.holes.push(p); }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false, curveSegments: 6 }); geo.translate(0, 0, CAR.zn - 0.08);
  g.add(new THREE.Mesh(geo, paint));
  // muro lejano, testeros, falda inferior, techo
  box(g, paint, 0, L, CAR.y0, CAR.y1, CAR.zf, CAR.zf + 0.08);
  box(g, paint, -0.06, 0.02, CAR.y0, CAR.y1, CAR.zf, CAR.zn); box(g, paint, L - 0.02, L + 0.06, CAR.y0, CAR.y1, CAR.zf, CAR.zn);
  box(g, paintDk, 0.2, L - 0.2, CAR.y0 - 0.25, CAR.y0, CAR.zf + 0.2, CAR.zn - 0.2);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, L + 0.1, 28, 1, false, -Math.PI / 2, Math.PI), stdM('#262c34', { roughness: 0.6, metalness: 0.4 }));
  roof.rotation.z = Math.PI / 2; roof.scale.set(0.32, 1, 1); roof.position.set(L / 2, CAR.y1, (CAR.zn + CAR.zf) / 2); g.add(roof);
  // filetes dorados y bogies
  box(g, gold, 0.05, L - 0.05, 0.78, 0.81, CAR.zn + 0.001, CAR.zn + 0.012); box(g, gold, 0.05, L - 0.05, 2.0, 2.03, CAR.zn + 0.001, CAR.zn + 0.012);
  for (const bx of [2.2, L - 2.2]) { box(g, paintDk, bx - 1.2, bx + 1.2, -1.0, CAR.y0 - 0.25, CAR.zf + 0.4, CAR.zn - 0.4); for (const wx of [-0.75, 0.75]) for (const z of [-3.12, -1.68]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 20), ironHi); wh.rotation.x = Math.PI / 2; wh.position.set(bx + wx, -0.68, z); g.add(wh); } }
  // interior ámbar (visible por ventanillas y puerta)
  const inner = (c) => new THREE.MeshBasicMaterial({ color: col(c), toneMapped: false });
  box(g, inner('#5a3418'), 0.05, L - 0.05, -0.02, 0.0, CAR.zf + 0.08, CAR.zn - 0.08);
  box(g, inner('#e8a860'), 0.05, L - 0.05, 0.0, CAR.y1, CAR.zf + 0.08, CAR.zf + 0.1);
  box(g, inner('#ffd08a'), 0.05, L - 0.05, CAR.y1 - 0.02, CAR.y1, CAR.zf + 0.08, CAR.zn - 0.08);
  // ventanillas del muro lejano (cielo exterior) y lámparas del techo
  for (const wx of wins) { const cx = wx - (last ? XR : 0); const w = new THREE.Mesh(new THREE.PlaneGeometry(CAR.winW, CAR.winY[1] - CAR.winY[0]), inner('#2a2a3a')); w.position.set(cx, (CAR.winY[0] + CAR.winY[1]) / 2, CAR.zf + 0.105); g.add(w); WIN_GLASS.push({ far: w }); }
  for (let x = 1.2; x < L; x += 2.4) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), inner('#fff2d0')); l.position.set(x, CAR.y1 - 0.12, (CAR.zn + CAR.zf) / 2); g.add(l); }
  // asientos de terciopelo hacia delante, junto a cada ventanilla
  const velvet = new THREE.MeshBasicMaterial({ color: col('#6a2420'), toneMapped: false }), velvetDk = new THREE.MeshBasicMaterial({ color: col('#4a1814'), toneMapped: false });
  for (const wx of wins) { const cx = wx - (last ? XR : 0) - 0.25; for (const [z0, z1] of [[CAR.zn - 0.95, CAR.zn - 0.12], [CAR.zf + 0.12, CAR.zf + 0.95]]) { box(g, velvetDk, cx - 0.28, cx + 0.3, 0, SEAT.y - 0.06, z0, z1); box(g, velvet, cx - 0.28, cx + 0.3, SEAT.y - 0.06, SEAT.y, z0, z1); box(g, velvet, cx - 0.36, cx - 0.26, SEAT.y, 1.25, z0, z1); } }
  // cristales (por delante del personaje sentado: renderOrder alto, casi transparentes)
  for (const [a, b, c2, d] of holes) {
    if (d - b > 2) continue;
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(c2 - a, d - b), new THREE.MeshBasicMaterial({ color: col('#ffe0b0'), transparent: true, opacity: 0.1, depthWrite: false, toneMapped: false }));
    gl.position.set((a + c2) / 2, (b + d) / 2, CAR.zn - 0.03); gl.renderOrder = 12; g.add(gl); WIN_GLASS.push({ near: gl });
  }
  const Li = new THREE.PointLight(col('#ffb460'), last ? 6 : 3, 7, 1.5); Li.position.set(L / 2 - 3, 1.6, CAR.zn + 0.6); g.add(Li);
  const Li2 = new THREE.PointLight(col('#ffb460'), last ? 6 : 3, 7, 1.5); Li2.position.set(L / 2 + 3, 1.6, CAR.zn + 0.6); g.add(Li2);
  return g;
}
const CAR_LAST = carBody(XR, true);
for (let i = 1; i <= 3; i++) carBody(XR + i * (CAR.len + CAR.gap), false);
// locomotora (cabeza del tren)
{
  const x0 = XR + 4 * (CAR.len + CAR.gap), g = new THREE.Group(); g.position.x = x0; TRAIN.add(g);
  box(g, paint, 0, 9, CAR.y0, 1.6, CAR.zf + 0.2, CAR.zn - 0.2);
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 7, 24), stdM('#141a22', { roughness: 0.35, metalness: 0.7 })); boiler.rotation.z = Math.PI / 2; boiler.position.set(5.5, 1.9, (CAR.zn + CAR.zf) / 2); g.add(boiler);
  cyl(g, ironHi, 8.0, 2.6, 3.8, (CAR.zn + CAR.zf) / 2, 0.32, 0.42, 16);
  box(g, paint, 0, 2.6, 1.6, 3.4, CAR.zf + 0.1, CAR.zn - 0.1);
}
// puerta corrediza del último vagón (dos hojas dentro del grosor del muro) y piloto de aviso
const DOOR = (() => {
  const g = CAR_LAST, cx = CAR.door - XR, hw = CAR.doorW / 2;
  const m = stdM('#22303e', { roughness: 0.4, metalness: 0.6 });
  const mk = () => { const p = new THREE.Group(); box(p, m, -hw / 2, hw / 2, 0.02, CAR.doorH, -0.015, 0.015); const gl = new THREE.Mesh(new THREE.PlaneGeometry(hw * 0.6, 0.7), warm('#ffc070')); gl.position.set(0, 1.45, 0.017); p.add(gl); p.position.z = CAR.zn - 0.04; g.add(p); return p; };
  const L = mk(), R = mk();
  const warnL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), basic(col('#ff6a3a'))); warnL.position.set(cx, CAR.doorH + 0.14, CAR.zn + 0.03); g.add(warnL);
  // placa de destino encima de las ventanillas
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.5), basic(col('#ffffff'), { map: signTex('PRÓXIMA PARADA: TU FUTURO') }));
  sign.position.set(CAR.win[3] - XR + 0.8, 2.3, CAR.zn + 0.004); g.add(sign);
  // pilotos rojos de cola
  for (const z of [CAR.zn - 0.35, CAR.zf + 0.35]) { const t = new THREE.Mesh(new THREE.CircleGeometry(0.08, 16), basic(col('#ff2a20'))); t.position.set(-0.07, 0.3, z); t.rotation.y = -Math.PI / 2; g.add(t); }
  const tl = new THREE.PointLight(col('#ff3020'), 0.5, 1.4, 2); tl.position.set(-0.4, 0.3, CAR.zn - 0.35); g.add(tl);
  return { L, R, cx, hw, warnL };
})();
function doorOpen(t) {                                                  // ancho libre de la puerta (m)
  if (t < EV.doors[0]) return CAR.doorW;
  if (t < 7.4) return lerp(CAR.doorW, 0.78, smooth(prog(t, EV.doors[0], 7.4)));
  if (t < 9.05) return lerp(0.78, 0.64, prog(t, 7.4, 9.05));
  return lerp(0.64, 0, easeIn(prog(t, 9.05, EV.doors[1])));
}

// ------------------------------------------------------------------ viaducto al amanecer (segunda mitad)
const VIADUCT = new THREE.Group(); scene.add(VIADUCT); VIADUCT.visible = false;
{
  const g = VIADUCT, stone = stoneM(T_PIER, 1 / 4, 1 / 4, '#c8b8a4');
  box(g, stone, -60, 260, -1.9, -1.18, -4.6, -0.5);
  box(g, stdM('#2a2420', { roughness: 0.9 }), -60, 260, -1.18, -1.1, -3.5, -1.3);
  for (const z of [-3.12, -1.68]) box(g, ironHi, -60, 260, -1.1, -0.98, z - 0.035, z + 0.035);
  box(g, stone, -60, 260, -1.9, -0.95, -0.62, -0.42);                   // pretil bajo del lado de cámara
  box(g, stone, -60, 260, -1.9, -0.95, -4.7, -4.5);
  const SP = 18, PW = 2.2;
  for (let x = -54; x < 260; x += SP) {
    const sh = new THREE.Shape(); sh.moveTo(x, -1.9); sh.lineTo(x + SP, -1.9); sh.lineTo(x + SP, -16); sh.lineTo(x + SP - PW / 2, -16); sh.absarc(x + SP / 2, -16, SP / 2 - PW / 2, 0, Math.PI, false); sh.lineTo(x, -16); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 4.0, bevelEnabled: false, curveSegments: 24 }); geo.translate(0, 0, -4.5);
    g.add(new THREE.Mesh(geo, stone));
    box(g, stone, x - PW / 2, x + PW / 2, -90, -15.9, -4.9, -0.1);
  }
  [[1, -30, -60, 64, 6], [2, 40, -80, 70, 7], [3, 110, -70, 66, 6], [4, 0, -120, 84, 10], [5, 160, -130, 80, 10], [6, 80, -150, 92, 12]].forEach((a) => spire(g, ...a));
}
const VSHEETS = [[40, -30, -20, 160, 26, 0.3], [70, -22, -45, 220, 30, -0.2], [20, -16, -90, 320, 40, 0.15], [100, -38, 6, 140, 24, -0.25]].map(([x, y, z, w, h, d], i) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, depthWrite: false, toneMapped: false, fog: false, color: col('#ffd0a0'), opacity: 0.55 }));
  m.position.set(x, y, z); m.renderOrder = 2; VIADUCT.add(m); m.userData = { x, y, d, i }; return m;
});
MOUNT.forEach((m) => { m.removeFromParent(); VIADUCT.add(m); });
CLOUDS.forEach((m) => { m.removeFromParent(); VIADUCT.add(m); });

// ------------------------------------------------------------------ luces
const hemi = new THREE.HemisphereLight(col('#7a90c0'), col('#0a0c12'), 0.7); scene.add(hemi);
const rimL = new THREE.DirectionalLight(col('#b8d4ff'), 1.4); rimL.position.set(-4, 6, -10); scene.add(rimL);
const keyL = new THREE.DirectionalLight(col('#b4c4e4'), 0.6); keyL.position.set(3, 6, 9); scene.add(keyL);
const sunL = new THREE.DirectionalLight(col('#ffb870'), 0); sunL.position.set(-10, 4, -20); scene.add(sunL);

// ------------------------------------------------------------------ partículas y planos
const MIST_N = 90, mistPts = softPoints(MIST_N, SOFT, 3, THREE.NormalBlending), MIS = seeds(MIST_N, 71);
const GOLD_N = 240, goldPts = softPoints(GOLD_N, DOT, 13, THREE.AdditiveBlending), GOS = seeds(GOLD_N, 47);
const DUST_N = 140, dustPts = softPoints(DUST_N, SOFT, 13, THREE.NormalBlending), DUS = seeds(DUST_N, 43);
const STEAM_N = 70, steamPts = softPoints(STEAM_N, SOFT, 10, THREE.NormalBlending), STS = seeds(STEAM_N, 29);
const PL = [actorPlane(9, 1536, 3.4)];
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
  if (opt.post) opt.post(J, k, f);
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
const T = { DROP: 8.0, END: 22, CUT: 14.5 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.14) : 0);
const mix = mixP;
const viaduct = (t) => t >= T.CUT;

// ------------------------------------------------------------------ poses (y hacia abajo; 0 = abajo, 180 = arriba; + hacia donde mira)
const PS = {
  hold: { lean: 10, head: 4, ua_l: 62, fa_l: 14, ua_r: 58, fa_r: 18, th_l: 14, sh_l: -10, th_r: -10, sh_r: -6 },
  pull: { lean: -20, head: 10, ua_l: 78, fa_l: 4, ua_r: 74, fa_r: 6, th_l: 34, sh_l: -4, th_r: -26, sh_r: -34 },
  slump: { lean: 16, head: 22, ua_l: 40, fa_l: 20, ua_r: 36, fa_r: 24, th_l: 12, sh_l: -8, th_r: -8, sh_r: -4 },
  grab: { lean: 48, head: 4, ua_l: 18, fa_l: 10, ua_r: 30, fa_r: 8, th_l: 82, sh_l: -104, th_r: 46, sh_r: -92 },
  run: { lean: 20, head: -6, ua_l: 30, fa_l: 80, ua_r: 10, fa_r: 40, th_l: 0, sh_l: 0, th_r: 0, sh_r: 0 },
  tuck: { lean: 12, head: -10, ua_l: 40, fa_l: 110, ua_r: 30, fa_r: 100, th_l: 76, sh_l: -112, th_r: 62, sh_r: -100 },
  stand: { lean: 2, head: -4, ua_l: 12, fa_l: 16, ua_r: -6, fa_r: 18, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  sit: { lean: -3, head: -8, ua_l: 24, fa_l: 60, ua_r: 30, fa_r: 72, th_l: 88, sh_l: -84, th_r: 84, sh_r: -82 },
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
function supportDepth(p) { const J = joints(p, 1); return Math.max(J.ft_l[1], J.ft_r[1], J.kn_l[1], J.kn_r[1]) * MPU; }

// ------------------------------------------------------------------ protagonista
const XH = -2.85;                                                       // donde se planta tirando de la cadena
const pullAmt = (t) => { let v = 0; for (const p of EV.pulls) v = Math.max(v, Math.sin(Math.PI * clamp((t - p) / 0.85)) ** 0.7); return v; };
// los baúles solo se mueven 1 cm por tirón
const trunkShift = (t) => EV.pulls.reduce((s, p) => s + 0.01 * smooth(prog(t, p + 0.2, p + 0.6)), 0);
// x de la carrera (pisadas del audio) y del salto al vagón
const RUN_X1 = CAR.door - 0.42;
function runState(t) {
  const st = EV.run_steps, t0 = T.DROP, t1 = EV.leap;
  const u = prog(t, t0, t1), x = lerp(XH + 0.25, RUN_X1, easeIn(u) * 0.35 + u * 0.65);
  // fase: talón en el suelo en cada pisada (pi/2 + k pi)
  let ph = Math.PI / 2 - Math.PI * (st[0] - t) / 0.16;
  for (let i = 0; i < st.length; i++) if (t >= st[i]) ph = Math.PI / 2 + Math.PI * (i + (t - st[i]) / 0.16);
  return { x, ph };
}
function protoAt(t) {
  const r = { fs: -1, ik: [], i: 0, pull: 0, z: ZP, inTrain: false };
  let p, x = XH, y = null;
  if (t < EV.release) {
    // tira de la cadena: los baúles no se mueven; mira la puerta, duda; el miedo crece
    const pa = pullAmt(t);
    p = mix(breathe(PS.hold, t, 1), PS.pull, pa);
    p.lean += 1.6 * Math.sin(t * 37) * pa; p.th_r += 1.5 * Math.sin(t * 41) * pa;
    x = XH + 0.06 * pa;
    r.pull = pa;
    // indecisión: mira la puerta (atrás) y vuelve a mirar los baúles
    const lookDoor = smooth(prog(t, 0.35, 0.55)) * (1 - smooth(prog(t, 0.8, 0.95))) + smooth(prog(t, EV.look[0], EV.look[0] + 0.15)) * (1 - smooth(prog(t, EV.look[0] + 0.45, EV.look[0] + 0.6)))
      + smooth(prog(t, 5.5, 5.65)) * (1 - smooth(prog(t, 6.6, 6.75))) + smooth(prog(t, 7.0, 7.12)) * (1 - smooth(prog(t, 7.3, 7.4)));
    r.lookBack = lookDoor > 0.5;
    const sl = smooth(prog(t, EV.look[0], EV.look[0] + 0.4)) * (1 - smooth(prog(t, 5.5, 5.8)));
    p = mix(p, PS.slump, sl * 0.6);
    // último tirón frenético cuando las puertas se cierran
    if (t > 5.75 && t < 6.5) { const k = Math.abs(Math.sin((t - 5.75) * 12)); p = mix(p, PS.pull, 0.6 * k); r.pull = Math.max(r.pull, 0.6 * k); }
    r.cracks = 0.35 + 0.1 * Math.sin(t * 2 * Math.PI / 3.4) + 1.1 * smooth(prog(t, 6.9, 7.6));
    r.chain = 'held';
  } else if (t < T.DROP) {
    // abre las manos: la cadena cae; se gira y agarra la maleta pequeña
    const turn = t >= EV.grab;
    r.fs = turn ? 1 : -1;
    const u = smooth(prog(t, EV.grab, 7.95));
    p = turn ? mix(PS.stand, PS.grab, u) : mix(PS.hold, { ...PS.stand, ua_l: 40, fa_l: 40, ua_r: 36, fa_r: 44 }, smooth(prog(t, EV.release, EV.grab)));
    if (turn) r.ik.push({ side: 'r', amt: u, target: (J) => r.caseHandle });
    r.cracks = 1.5;
    r.chain = 'dropped';
  } else if (t < EV.leap) {
    // DROP: carrera de perfil con la maleta en la mano
    const rs = runState(t); x = rs.x; r.fs = 1;
    const go = smooth(prog(t, T.DROP, T.DROP + 0.12));
    p = walk(mix(PS.grab, PS.run, go), rs.ph, 38 * go, 1.5, 0.9);
    p.ua_r = 14 + 10 * Math.sin(rs.ph); p.fa_r = 18;                  // brazo de la maleta más quieto
    r.cracks = 1.5 + 0.4 * beatPulse(t); r.chain = 'dropped'; r.case = 'hand';
    r.bob = 0.03 * Math.abs(Math.cos(rs.ph));
  } else if (t < EV.inside + 0.2) {
    // salto compacto por la puerta (cabe en el hueco) y aterriza dentro
    r.fs = 1;
    const u = prog(t, EV.leap, EV.inside);
    p = mix(PS.run, PS.tuck, smooth(prog(t, EV.leap, EV.leap + 0.08)));
    if (u >= 1) p = mix(PS.tuck, PS.stand, smooth(prog(t, EV.inside, EV.inside + 0.25)));
    x = lerp(RUN_X1, CAR.door + 0.12, smooth(u)) + (u >= 1 ? 0.35 * smooth(prog(t, EV.inside, EV.inside + 0.2)) : 0);
    r.z = lerp(ZP, -1.6, smooth(u));
    r.air = Math.sin(Math.PI * clamp(u)) * 0.16;
    r.cracks = 1.4; r.chain = 'dropped'; r.case = 'chest'; r.inTrain = u > 0.55; r.leap = true;
  } else {
    // dentro: camina hasta el asiento, se sienta junto a la ventanilla y mira el horizonte
    r.fs = 1; r.inTrain = true; r.chain = 'dropped'; r.case = 'seat';
    const xs0 = CAR.door + 0.47, u = smooth(prog(t, EV.inside + 0.2, EV.sit[0] + 0.1));
    const sitU = smooth(prog(t, EV.sit[0], EV.sit[1]));
    x = lerp(xs0, SEAT.x, u);
    r.z = lerp(-1.6, -1.3, u);
    p = mix(walk(PS.stand, u * 5, 14 * Math.sin(Math.PI * u), 1.2, 0.5), PS.sit, sitU);
    r.sit = sitU;
    if (sitU > 0.6) { p = breathe(PS.sit, t, 0.8); r.ik.push({ side: 'r', amt: smooth(prog(t, EV.sit[1], EV.sit[1] + 0.4)), target: (J) => r.sill }); }
    r.cracks = 1.0 + 0.25 * Math.sin(t * 2 * Math.PI / 3.4) + 0.3 * beatPulse(t);
    r.calm = 1;
  }
  r.pose = p;
  const dep = supportDepth(p);
  if (r.sit !== undefined && r.sit > 0) {
    const J0 = joints(p, 1), seatDepth = Math.max(J0.ft_l[1], J0.ft_r[1]) * MPU;
    y = lerp(dep, SEAT.y + 0.06, r.sit);                               // sentado: la cadera queda sobre el cojín
    if (r.sit > 0.99) y = SEAT.y + 0.06;
  }
  r.hip = V3(x, (y ?? dep) + 0.022 + (r.air || 0) + (r.bob || 0), r.z);
  r.shadow = r.air ? 0.6 : 1;
  return r;
}

// ------------------------------------------------------------------ plano del personaje
const _fwd = V3(0, 0, 0), _ray = new THREE.Ray(), _pln = new THREE.Plane(), _hit = V3(0, 0, 0), _inv = new THREE.Matrix4();
function placePlane(pl, center) { pl.center = center.clone(); pl.m.position.copy(center); pl.m.quaternion.copy(camera.quaternion); pl.m.updateMatrixWorld(true); }
function toPl(pl, w) {
  _ray.origin.copy(camera.position); _ray.direction.copy(w).sub(camera.position).normalize();
  _pln.setFromNormalAndCoplanarPoint(camera.getWorldDirection(_fwd).clone().negate(), pl.center);
  if (!_ray.intersectPlane(_pln, _hit)) _hit.copy(w);
  const l = _hit.clone().applyMatrix4(_inv.copy(pl.m.matrixWorld).invert());
  return [(l.x / pl.SZ + 0.5) * pl.CW, (0.5 - l.y / pl.SZ) * pl.CW];
}
function plWorld(pl, q, zTarget) {
  const l = V3((q[0] / pl.CW - 0.5) * pl.SZ, (0.5 - q[1] / pl.CW) * pl.SZ, 0).applyMatrix4(pl.m.matrixWorld);
  const d = l.clone().sub(camera.position); const s = (zTarget - camera.position.z) / d.z;
  return camera.position.clone().add(d.multiplyScalar(s));
}
function contactShadow(J, a) {
  if (a <= 0.01) return;
  const k = J.k0, y = Math.max(J.ft_l[1], J.ft_r[1]) + 3 * k, x = (J.ft_l[0] + J.ft_r[0]) / 2, rx = 46 * k + Math.abs(J.ft_l[0] - J.ft_r[0]) / 2;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(1, 0.18);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
}
// maleta pequeña y limpia (cuero claro con veta dorada)
function drawCase(c, s, ang = 0) {
  const w = 0.46 * s, h = 0.32 * s;
  ctx.save(); ctx.translate(c[0], c[1]); ctx.rotate(ang);
  ctx.fillStyle = '#120904'; rrect(ctx, -w / 2 - 4, -h / 2 - 4, w + 8, h + 8, h * 0.18); ctx.fill();
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#c89a62'); g.addColorStop(1, '#8a6238');
  ctx.fillStyle = g; rrect(ctx, -w / 2, -h / 2, w, h, h * 0.16); ctx.fill();
  ctx.strokeStyle = '#ffcf7a'; ctx.lineWidth = Math.max(2, s * 0.012); ctx.beginPath(); ctx.moveTo(-w * 0.3, -h / 2); ctx.lineTo(-w * 0.1, -h * 0.05); ctx.lineTo(-w * 0.18, h / 2); ctx.stroke();
  ctx.fillStyle = '#3a2a1a'; ctx.fillRect(-w / 2, -h * 0.05, w, h * 0.08);
  // asa
  ctx.strokeStyle = '#120904'; ctx.lineWidth = Math.max(4, s * 0.03); ctx.beginPath(); ctx.moveTo(-w * 0.16, -h / 2); ctx.quadraticCurveTo(0, -h / 2 - h * 0.45, w * 0.16, -h / 2); ctx.stroke();
  ctx.restore();
  return [c[0] + Math.sin(ang) * (h / 2 + h * 0.3), c[1] - Math.cos(ang) * (h / 2 + h * 0.3)];
}
const CASE_GROUND = () => V3(XH + 0.62, 0.16, ZP);
function drawProto(pl, act, t, fr, style) {
  const pull = act.inTrain ? 0.0 : 0.05;
  const c0 = act.hip.clone().add(V3(0, 0.2, 0)), dir = camera.position.clone().sub(c0).normalize();
  placePlane(pl, c0.add(dir.multiplyScalar(pull)));
  // al cruzar el umbral de la puerta, sin prueba de profundidad (la pose compacta cabe en el hueco)
  pl.m.material.depthTest = !(act.leap && act.z < -0.55 && act.z > -1.35);
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW);
  const hip = toPl(pl, act.hip), p2 = toPl(pl, act.hip.clone().add(V3(0, 1, 0)));
  const kk = Math.abs(p2[1] - hip[1]) * MPU, ppm = kk / MPU;
  // la maleta en el suelo: su asa es el objetivo de la mano
  if (!act.case) { const cg = toPl(pl, CASE_GROUND()); act.caseHandle = [cg[0], cg[1] - 0.16 * ppm - 0.1 * ppm]; }
  if (act.sill === undefined) act.sill = null;
  if (act.inTrain && act.sit > 0.5) { const sw = V3(act.hip.x + 0.3, CAR.winY[0] + 0.04, act.hip.z); act.sill = toPl(pl, sw); }
  const pre = (J) => {
    if (!act.inTrain) contactShadow(J, act.shadow);
    if (!act.case) drawCase(toPl(pl, CASE_GROUND()), ppm);
  };
  const post = (J, k, ff) => {
    style.face(J, k, act.lookBack ? -ff : ff);
    if (act.case === 'hand') drawCase([J.ha_r[0], J.ha_r[1] + 0.21 * ppm], ppm, 0);
    if (act.case === 'chest') drawCase([(J.ha_l[0] + J.ha_r[0]) / 2, (J.ha_l[1] + J.ha_r[1]) / 2 + 0.06 * ppm], ppm, 0);
  };
  ctx.save();
  const ik = (act.ik || []).filter((q) => q.amt > 0.001);
  if (act.chain === 'held') {
    // las dos manos en la cadena, a la altura del pecho, hacia los baúles
    const grip = (dx) => (J) => { const g = toPl(pl, V3(act.hip.x - 0.52 - dx - 0.12 * act.pull, act.hip.y + 0.18 + 0.05 * act.pull, act.hip.z)); return g; };
    ik.push({ side: 'l', amt: 1, target: grip(0.0) }, { side: 'r', amt: 1, target: grip(0.1) });
  }
  const J = drawStick(hip, kk, act.pose, { seed: 3 + fr * 7, facing: act.fs, ik, anchorHip: true, cracks: act.cracks || 0, pre, post, rim: style.rim, glow: style.glow, color: style.color, back: style.back, ink: style.ink });
  ctx.restore();
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  J.world = (q) => plWorld(pl, q, act.hip.z);
  return J;
}
const face = (o) => (J, k, f) => {
  const hr = SEG.head * k, hx = J.head[0], hy = J.head[1], ink = o.ink || '#120904';
  ctx.save(); ctx.lineCap = 'round';
  ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(hx + f * hr * 0.42, hy - hr * 0.12, hr * 0.085, hr * (o.closed ? 0.03 : o.wide ? 0.16 : 0.12), 0, 0, Math.PI * 2); ctx.fill();
  if (o.brow) { ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.08; ctx.beginPath(); ctx.moveTo(hx + f * hr * 0.22, hy - hr * 0.44 - o.brow * hr * 0.04); ctx.lineTo(hx + f * hr * 0.62, hy - hr * 0.3 + o.brow * hr * 0.06); ctx.stroke(); }
  ctx.strokeStyle = ink; ctx.lineWidth = hr * 0.09;
  const mx = hx + f * hr * 0.5, my = hy + hr * 0.36;
  if (o.teeth) {
    const w = hr * 0.26, h = hr * 0.14;
    ctx.fillStyle = '#f4ecdc'; ctx.fillRect(mx - w / 2, my - h / 2, w, h); ctx.lineWidth = hr * 0.06; ctx.strokeRect(mx - w / 2, my - h / 2, w, h);
    ctx.beginPath(); for (let i = 1; i < 4; i++) { ctx.moveTo(mx - w / 2 + w * i / 4, my - h / 2); ctx.lineTo(mx - w / 2 + w * i / 4, my + h / 2); } ctx.moveTo(mx - w / 2, my); ctx.lineTo(mx + w / 2, my); ctx.stroke();
  } else { const sm = o.smile ?? 0, w = hr * 0.22, bend = hr * 0.16 * sm; ctx.beginPath(); ctx.moveTo(mx - f * w, my - bend * 0.2); ctx.quadraticCurveTo(mx, my + bend, mx + f * w, my - bend * 0.9); ctx.stroke(); }
  ctx.restore();
};

// ------------------------------------------------------------------ cadena (tubo 3D desde las manos hasta el asa del baúl)
let chainEnd = null;
function updateChain(t, J, act) {
  if (viaduct(t)) { CHAIN.visible = false; return; }
  CHAIN.visible = true;
  const h = HANDLE.clone().add(V3(trunkShift(t), 0, 0));
  let pts;
  if (act.chain === 'held') {
    const a = J.world(J.ha_l), b = J.world(J.ha_r);
    const front = a.x < b.x ? a : b, back = a.x < b.x ? b : a;
    chainEnd = back;
    const tension = 0.35 + 0.65 * act.pull, sag = lerp(0.16, 0.015, tension);
    pts = [];
    for (let i = 0; i <= 10; i++) { const u = i / 10, p = h.clone().lerp(front, u); p.y -= Math.sin(Math.PI * u) * sag; pts.push(p); }
    pts.push(back.clone(), back.clone().add(V3(0.03, -0.22, 0)));
  } else {
    // suelta: el extremo cae al andén y la cadena queda tendida (sin atravesar el baúl ni el suelo)
    const t0 = EV.release, u = easeIn(prog(t, t0, t0 + 0.22));
    const e0 = chainEnd || V3(XH - 0.5, 1.0, ZP);
    const fall = V3(e0.x + 0.08, lerp(e0.y, 0.025, u), ZP);
    const mid = V3(lerp((h.x + e0.x) / 2, h.x + 0.28, u), lerp((h.y + e0.y) / 2 - 0.1, 0.025, u), ZP - 0.01);
    pts = [h.clone(), V3(h.x + 0.06, h.y - 0.08, h.z), mid, fall, fall.clone().add(V3(0.22 * u, 0, 0.02))];
  }
  CHAIN.geometry.dispose();
  CHAIN.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.016, 6);
}

// ------------------------------------------------------------------ tren y puertas
function trainX(t) {
  if (viaduct(t)) return 9.0 * (t - T.CUT) + 6;
  return t < EV.depart ? 0 : 0.5 * 1.25 * (t - EV.depart) ** 2;
}
function updateTrain(t) {
  TRAIN.position.x = trainX(t);
  TRAIN.position.y = viaduct(t) ? 0 : 0;
  const w = doorOpen(t), hw = DOOR.hw;
  // cada hoja cubre (ancho - libre)/2 desde su lado; replegadas quedan dentro del muro
  const cover = (CAR.doorW - w) / 2;
  DOOR.L.position.x = DOOR.cx - hw - hw / 2 + cover; DOOR.R.position.x = DOOR.cx + hw + hw / 2 - cover;
  const warnOn = t >= 5.4 && t < EV.door_shut + 0.4 ? (Math.floor(t * 4) % 2 === 0 ? 1 : 0.15) : 0.1;
  const fc = viaduct(t) ? '#ffc88e' : '#1a2234'; WIN_GLASS.forEach((w) => { if (w.far) w.far.material.color.set(fc); });
  DOOR.warnL.material.color.set(lerpC('#3a1a10', '#ff6a3a', warnOn));
}

// ------------------------------------------------------------------ reloj (24 h limpio)
const CLOCK_MAP = () => [[0, 23 * 60 + 55], [EV.minute[0], 23 * 60 + 56], [EV.minute[1], 23 * 60 + 57], [EV.minute[2], 23 * 60 + 58], [EV.minute[3], 23 * 60 + 59], [EV.depart, 24 * 60]];
function clockMin(t) { let m = 23 * 60 + 55; for (const [a, v] of CLOCK_MAP()) if (t >= a) m = v; return m % (24 * 60); }
function drawClock(t) {
  const g = CLOCK.cg, m = clockMin(t), hh = Math.floor(m / 60), mm = m % 60, sec = (t * 1 + 12) % 60;
  g.clearRect(0, 0, 512, 512);
  g.fillStyle = '#f4efe2'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  g.strokeStyle = '#1a1a20'; g.lineWidth = 10; g.stroke();
  g.fillStyle = '#1a1a20';
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r0 = i % 5 ? 222 : 200; g.save(); g.translate(256, 256); g.rotate(a); g.fillRect(-(i % 5 ? 2 : 5), -236, i % 5 ? 4 : 10, 236 - r0); g.restore(); }
  g.font = '700 40px "Inter", "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; g.fillText(String(i), 256 + Math.sin(a) * 168, 256 - Math.cos(a) * 168); }
  // ventanilla digital 24 h
  g.fillStyle = '#10141c'; rrect(g, 176, 300, 160, 62, 10); g.fill();
  g.font = '800 46px "DejaVu Sans Mono", monospace'; g.fillStyle = mm === 59 || m === 0 ? '#ff7a5a' : '#ffd27a';
  g.fillText(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, 256, 333);
  const hand = (ang, len, w, c) => { g.save(); g.translate(256, 256); g.rotate(ang); g.fillStyle = c; g.fillRect(-w / 2, -len, w, len + 24); g.restore(); };
  hand(((hh % 12) + mm / 60) / 12 * Math.PI * 2, 120, 16, '#14141a');
  hand(mm / 60 * Math.PI * 2, 190, 11, '#14141a');
  hand(Math.floor(sec) / 60 * Math.PI * 2, 200, 4, '#c8281e');
  g.fillStyle = '#c8281e'; g.beginPath(); g.arc(256, 256, 10, 0, 7); g.fill();
  CLOCK.tex.needsUpdate = true;
}

// ------------------------------------------------------------------ cielo
function lerpC(a, b, u) { return '#' + col(a).lerp(col(b), clamp(u)).getHexString(); }
function drawSky(t) {
  const v = viaduct(t), w = v ? 1 : 0, g = SKY.g;
  const gr = g.createLinearGradient(0, 0, 0, 512);
  if (!v) { gr.addColorStop(0, '#020409'); gr.addColorStop(0.5, '#0a1222'); gr.addColorStop(1, '#04060a'); }
  else { gr.addColorStop(0, '#2a3458'); gr.addColorStop(0.3, '#6a4a64'); gr.addColorStop(0.45, '#f09a5a'); gr.addColorStop(0.5, '#ffd090'); gr.addColorStop(0.56, '#c07a5a'); gr.addColorStop(1, '#3a2a2a'); }
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512); SKY.t.needsUpdate = true;
  const sd = V3(-0.12, lerp(0.02, 0.09, smooth(prog(t, T.CUT, 22))), -1).normalize().multiplyScalar(240);
  SUN.position.copy(sd); SUN.lookAt(V3(0, 0, 0)); SUN.scale.set(110, 110, 1); SUN.material.opacity = w; SUN.visible = v;
  MOUNT.forEach((m, i) => m.material.color.set(['#5a3a40', '#8a5048', '#c07a58'][i]));
  CLOUDS.forEach((m, i) => {
    const s = CLS[i], x = (s.a - 0.5) * 260 + 60 + t * 0.4 * (s.c - 0.5), y = 18 + s.b * 40, z = -120 - s.c * 70;
    m.position.set(x, y, z); m.lookAt(camera.position); const sc = 40 + 30 * s.d; m.scale.set(sc, sc, 1);
    m.material.color.set(lerpC('#ffb27a', '#ffe0b0', s.e)); m.material.opacity = 0.5;
  });
  VSHEETS.forEach((m) => { const u = m.userData; m.position.x = u.x + u.d * t + trainX(t) * 0.0; m.lookAt(V3(camera.position.x, m.position.y, camera.position.z)); });
  return w;
}

// ------------------------------------------------------------------ cámara
// [t, {tx, ty, tz, d, yaw, el}] ; en el viaducto tx es relativo al tren
const CAM_ST = [
  [0.0, { tx: -3.3, ty: 1.4, tz: 0.1, d: 6.6, yaw: 0.2, el: 0.05 }],
  [4.6, { tx: -3.2, ty: 1.4, tz: 0.1, d: 6.0, yaw: 0.2, el: 0.05 }],
  [5.6, { tx: -2.1, ty: 1.45, tz: 0.0, d: 8.6, yaw: 0.16, el: 0.06 }],
  [6.45, { tx: -2.2, ty: 1.45, tz: 0.0, d: 8.3, yaw: 0.16, el: 0.06 }],
  [6.75, { tx: -3.0, ty: 1.15, tz: 0.15, d: 2.9, yaw: 0.26, el: 0.04 }],
  [7.45, { tx: -2.95, ty: 1.1, tz: 0.15, d: 2.7, yaw: 0.26, el: 0.04 }],
  [7.9, { tx: -2.55, ty: 1.0, tz: 0.15, d: 3.6, yaw: 0.22, el: 0.05 }],
  [8.25, { tx: -2.0, ty: 1.15, tz: 0.0, d: 4.8, yaw: 0.14, el: 0.05 }],
  [9.0, { tx: -0.6, ty: 1.2, tz: -0.4, d: 4.8, yaw: 0.12, el: 0.05 }],
  [9.6, { tx: 0.55, ty: 1.3, tz: -0.9, d: 3.9, yaw: 0.1, el: 0.04 }],
  [11.2, { tx: 0.7, ty: 1.3, tz: -0.9, d: 4.1, yaw: 0.1, el: 0.04 }],
  [12.7, { tx: -4.0, ty: 1.3, tz: 0.0, d: 6.4, yaw: 0.3, el: 0.07 }],
  [14.5, { tx: -4.1, ty: 1.3, tz: 0.0, d: 5.9, yaw: 0.3, el: 0.07 }],
];
const CAM_VI = [
  [14.5, { tx: SEAT.x + 0.2, ty: 1.3, tz: -1.2, d: 3.0, yaw: 0.04, el: 0.02 }],
  [17.0, { tx: SEAT.x + 0.3, ty: 1.4, tz: -1.4, d: 6.5, yaw: 0.08, el: 0.05 }],
  [22.0, { tx: 12.0, ty: 3.0, tz: -3.0, d: 46.0, yaw: 0.2, el: 0.12 }],
];
function camAt(keys, t) {
  let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
  const [ta, A] = keys[i], [tb, B] = keys[i + 1];
  const u = smooth(prog(t, ta, tb)), o = {}; for (const k in A) o[k] = lerp(A[k], B[k], u);
  return o;
}
function applyCam(t, kp) {
  const v = viaduct(t), c = v ? camAt(CAM_VI, t) : camAt(CAM_ST, t);
  if (v) { const e = easeInOut(prog(t, T.CUT, 22)); Object.assign(c, camAt(CAM_VI, t)); c.d = lerp(3.0, 42, e ** 2.0); c.ty = lerp(1.3, 2.6, e * e); c.tx = lerp(SEAT.x + 0.15, 6, e * e); c.el = lerp(0.02, 0.12, e); c.yaw = lerp(0.04, 0.2, e); }
  // durante la carrera la cámara acompaña lateralmente
  if (!v && t >= T.DROP && t < 9.0) c.tx = lerp(c.tx, runState(Math.min(t, EV.leap)).x + 0.5, 0.6);
  const ox = v ? trainX(t) : 0;
  const tgt = V3(c.tx + ox + 0.02 * Math.sin(t * 0.7), c.ty + 0.015 * Math.sin(t * 0.9), c.tz);
  camera.position.set(tgt.x + c.d * Math.sin(c.yaw) * Math.cos(c.el), tgt.y + c.d * Math.sin(c.el), tgt.z + c.d * Math.cos(c.yaw) * Math.cos(c.el));
  const sh = 0.05 * (t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.22) : 0) + 0.02 * (t >= EV.release ? Math.exp(-(t - EV.release) / 0.12) : 0) + 0.015 * (t >= EV.door_shut ? Math.exp(-(t - EV.door_shut) / 0.1) : 0) + (v ? 0.004 * Math.sin(t * 31) : 0);
  camera.position.x += sh * Math.sin(t * 91); camera.position.y += sh * Math.cos(t * 77);
  camera.fov = 50 * (1 - 0.01 * kp); camera.near = v ? 0.1 : 0.05; camera.far = v ? 800 : 400; camera.updateProjectionMatrix(); camera.lookAt(tgt); camera.updateMatrixWorld();
  const sc = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  for (const p of [mistPts, goldPts, dustPts, steamPts]) p.material.uniforms.scale.value = sc;
  skyMesh.position.copy(camera.position);
}

// ------------------------------------------------------------------ luces y ambiente por tramo
function setLights(t, kp) {
  const v = viaduct(t);
  STATION.visible = !v; VIADUCT.visible = v;
  if (!v) {
    hemi.intensity = 0.75; hemi.color.set('#7a90c0'); hemi.groundColor.set('#0a0c14');
    rimL.intensity = 1.5; rimL.color.set('#b8d4ff'); keyL.intensity = 0.55; keyL.color.set('#b4c4e4'); sunL.intensity = 0;
    scene.fog.color.set('#141c2c'); scene.fog.density = 0.028; renderer.toneMappingExposure = 1.0;
    LAMPS.forEach((L, i) => { const fl = 0.92 + 0.08 * Math.sin(t * 23 + i * 3) * Math.sin(t * 7 + i); L.L.intensity = (i === LAMPS.length - 1 ? 7 : 5.5) * fl; });
  } else {
    hemi.intensity = 0.95; hemi.color.set('#ffcf9a'); hemi.groundColor.set('#3a2418');
    rimL.intensity = 0.4; keyL.intensity = 0.5; keyL.color.set('#ffe0c0'); sunL.intensity = 3.2 + 0.6 * kp; sunL.position.set(-12, 5, -20);
    scene.fog.color.set('#c08a6a'); scene.fog.density = 0.0045; renderer.toneMappingExposure = 1.1;
  }
}

// ------------------------------------------------------------------ partículas
function mistAt(t) {
  const v = viaduct(t), cx = camera.position.x;
  for (let i = 0; i < MIST_N; i++) {
    const s = MIS[i];
    if (!v) { const x = -12 + s.a * 24 + 0.2 * t * (s.d - 0.3), y = 0.1 + s.b * 3.5, z = -10 + s.c * 9; mistPts.set(i, x, y, z, [0.55, 0.64, 0.8], 0.1 * (0.5 + 0.5 * s.e), 1.6 + 2 * s.e); }
    else { const x = cx - 60 + s.a * 120, y = -40 + s.b * 30, z = -30 - s.c * 60; mistPts.set(i, x, y, z, [1, 0.82, 0.62], 0.2 * (0.5 + 0.5 * s.e), 10 + 14 * s.e); }
  }
  mistPts.done();
}
function dustAt(t) {
  const v = viaduct(t), cx = camera.position.x;
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i];
    if (!v) { const x = -6 + s.a * 9 + 0.05 * Math.sin(t * 0.5 + s.d * 6), y = 0.2 + s.b * 3.6 + 0.05 * Math.sin(t * 0.7 + s.c * 6), z = -0.8 + s.c * 2.6; dustPts.set(i, x, y, z, [0.75, 0.82, 0.95], 0.2 * (0.4 + 0.6 * s.e), 0.01 + 0.012 * s.e); }
    else dustPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  dustPts.done();
}
function steamAt(t) {                                                   // vapor bajo el vagón (frío en el andén)
  const v = viaduct(t), ox = trainX(t);
  for (let i = 0; i < STEAM_N; i++) {
    const s = STS[i];
    if (v) { steamPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); continue; }
    const age = ((t * 0.35 + s.a) % 1), x = XR + ox + 0.5 + s.b * 12 - (t > EV.depart ? 0.6 * age : 0), y = -0.7 + age * 1.6, z = -1.05 + s.c * 0.5;
    steamPts.set(i, x, y, z, [0.75, 0.82, 0.95], 0.16 * Math.sin(Math.PI * age) * (0.5 + 0.5 * s.d) * (t > EV.depart ? 1.4 : 1), 0.25 + 0.4 * age);
  }
  steamPts.done();
}
function goldAt(t, chest) {
  const v = viaduct(t), cx = camera.position.x;
  for (let i = 0; i < GOLD_N; i++) {
    const s = GOS[i];
    if (i < 90 && !v) {                                                // estallido dorado del drop desde el pecho
      const age = t - T.DROP; if (age < 0 || age > 1.8 || !chest) { goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0); continue; }
      const a = s.a * 6.28, sp = 0.5 + 1.4 * s.b;
      goldPts.set(i, chest.x + Math.cos(a) * sp * age, chest.y + Math.sin(a) * sp * age * 0.7 + 0.3 * age - 0.3 * age * age, chest.z + 0.25 * (s.c - 0.5), [1, 0.8, 0.42], 1.3 * (1 - age / 1.8), 0.025 + 0.03 * s.d);
    } else if (v) {                                                     // polvo dorado del amanecer flotando en 3D
      const a = t * 0.2 + s.a * 6.28, R = lerp(3, 26, s.e);
      goldPts.set(i, cx - R * 1.4 + s.b * R * 2.8 + 0.3 * Math.sin(a), -1 + s.c * 6 + 0.2 * Math.cos(a * 1.3) + (s.e > 0.6 ? -8 * s.d : 0), camera.position.z - 2 - s.d * R * 1.6, [1, 0.8, 0.45], (0.35 + 0.4 * beatPulse(t)) * (0.4 + 0.6 * s.a), 0.02 + 0.06 * s.e);
    } else goldPts.set(i, 0, -500, 0, [0, 0, 0], 0, 0);
  }
  goldPts.done();
}

// ------------------------------------------------------------------ 2D
function halo(x, y, r, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${Math.min(1, a)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function vignette(a, rgb = '2,2,3') {
  const rg = ctx.createRadialGradient(W / 2, H * 0.55, W * 0.45, W / 2, H * 0.55, H * 0.72);
  rg.addColorStop(0, `rgba(${rgb},0)`); rg.addColorStop(1, `rgba(${rgb},${a})`);
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
}
function sunRays(x, y, a, t) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const r = mulberry32(77);
  for (let i = 0; i < 14; i++) {
    const th = Math.PI * 0.25 + i * 0.12 + (r() - 0.5) * 0.05, wd = 0.02 + r() * 0.03, op = (0.04 + r() * 0.05) * (0.8 + 0.2 * Math.sin(t * 0.8 + i)), Lr = 1900;
    const g = ctx.createRadialGradient(x, y, 0, x, y, Lr);
    g.addColorStop(0, `rgba(255,200,120,${op * a})`); g.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(th - wd) * Lr, y + Math.sin(th - wd) * Lr); ctx.lineTo(x + Math.cos(th + wd) * Lr, y + Math.sin(th + wd) * Lr); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
const coldRim = { col: 'rgba(185,220,255,0.95)', dx: -1.6, dy: -1.6, wid: 1.9, blur: 5, a: 1 };
const goldRim = (a) => ({ col: 'rgba(255,208,130,0.95)', dx: 1.6, dy: -1.4, wid: 2.1, blur: 7, a });

// ------------------------------------------------------------------ render
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t), post = t >= T.DROP, v = viaduct(t);
  applyCam(t, kp);
  setLights(t, kp);
  drawSky(t);
  updateTrain(t);
  drawClock(tq);
  TRUNK_MESH.forEach((m, i) => { m.position.x = TR.x + [0, 0.04, -0.03][i] + trunkShift(t); });
  mistAt(t); dustAt(t); steamAt(t);
  // protagonista (en el vagón viaja con el tren)
  const A = protoAt(tq);
  if (A.inTrain && t >= EV.depart) A.hip.x += trainX(t);
  const warmIn = A.inTrain || post;
  const J = drawProto(PL[0], A, tq, fr, {
    color: '#f1e6d1', back: '#c2b49c', ink: '#120904', glow: warmIn ? 'rgba(255,190,100,0.5)' : 'rgba(255,180,90,0.3)', rim: warmIn ? goldRim(1) : coldRim,
    face: face({ ink: '#120904', smile: A.calm ? 0.75 : post ? 0.3 : -0.35 - 0.3 * smooth(prog(tq, 5.5, 6.5)), teeth: !post && A.pull > 0.5, brow: !post && tq > 5.5 ? 1 : 0, wide: !post && tq > 5.5 && tq < 7.0 && A.lookBack, closed: A.calm && Math.sin(t * 0.9) > 0.93 }),
  });
  PL[0].m.visible = !(v && false);
  updateChain(t, J, A);
  const chestW = J.world([(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2]);
  goldAt(t, chestW);
  renderer.render(scene, camera);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  if (!v) {
    LAMPS.forEach((L) => { const p = S(L.globe.getWorldPosition(V3(0, 0, 0))); if (p[2] < 1) halo(p[0], p[1], 170, '200,220,255', 0.45); });
    const wl = S(DOOR.warnL.getWorldPosition(V3(0, 0, 0))); const on = t >= 5.4 && t < EV.door_shut + 0.4 && Math.floor(t * 4) % 2 === 0;
    if (on && wl[2] < 1) halo(wl[0], wl[1], 120, '255,120,60', 0.7);
    if (post && t < 10) { const hs = S(chestW); halo(hs[0], hs[1], 280 + 50 * kp, '255,196,110', 0.25 + 0.2 * kp); }
    if (!post && tq > 6.9) { const hs = S(chestW); halo(hs[0], hs[1], 220, '255,180,90', 0.4 * smooth(prog(tq, 6.9, 7.6))); }
  } else {
    const sunS = S(SUN.position.clone().add(camera.position));
    if (sunS[2] < 1) { halo(sunS[0], sunS[1], 620, '255,190,110', 0.6); sunRays(sunS[0], sunS[1], 1, t); }
  }
  // gradación
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = v ? 'rgb(255,232,206)' : 'rgb(206,216,242)'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const fl = Math.max(post && !v ? Math.exp(-(t - T.DROP) / 0.14) : 0, v ? Math.exp(-(t - T.CUT) / 0.2) * 0.9 : 0);
  if (fl > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,140,${0.45 * fl})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  vignette(v ? 0.4 : 0.6);
  // textos (degradado oscuro detrás)
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.2, `rgba(4,4,6,${0.78 * a})`); g.addColorStop(0.8, `rgba(4,4,6,${0.78 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const TY = SAFE.top + 30;
  const aIntro = Math.min(smooth(prog(t, 0.15, 0.45)), 1 - smooth(prog(t, 4.75, 5.0)));
  band(TY - 20, TY + 150, aIntro);
  caption('NO PUEDES SUBIR CON', TY + 52, aIntro, '#e6eefb', 56);
  caption('TODO EL PASADO ENCIMA.', TY + 120, aIntro, '#a8ccff', 56);
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.14)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.14));
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  band(TY - 20, TY + (a2 > 0 ? 300 : 150), Math.max(a1, a2));
  caption('EL TREN NO ESPERA A QUE', TY + 52, a1, '#fff1d6', 54, pop(SH.txt1));
  caption('DEJES DE TENER MIEDO.', TY + 118, a1, '#fff1d6', 54, pop(SH.txt1));
  caption('SUELTA EL EQUIPAJE.', TY + 204, a2, '#ffcf73', 56, pop(SH.txt2));
  caption('AÚN LLEGAS A TIEMPO.', TY + 270, a2, '#ffcf73', 56, pop(SH.txt2));
  if (showSafe) {
    ctx.save(); ctx.strokeStyle = 'rgba(0,255,120,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.strokeRect(SAFE.left, SAFE.top, W - SAFE.left - SAFE.right, H - SAFE.top - SAFE.bottom); ctx.restore();
  }
  window.__state = { A, J };
  return true;
};

window.setup = async function (timeline, opts = {}) {
  TL = timeline; FPS = timeline.fps; AFPS = timeline.anim_fps; showSafe = !!opts.safe;
  EV = TL.ev; SH = TL.sh; T.END = TL.duration; T.DROP = SH.drop; T.CUT = EV.cut;
  KICKS = SH.kicks.map((k) => k.t);
  // reflejos húmedos: farolas frías y ventanillas ámbar sobre el andén
  LAMPS.forEach((L) => { const p = L.globe.getWorldPosition(V3(0, 0, 0)); if (p.z > -2) reflStreak(p.x, Math.max(-0.9, p.z - 0.2), 0.35, 1.4, '#9ab8ff', 0.35); });
  for (const wx of CAR.win) reflStreak(wx, -0.98, 0.7, 1.3, '#ffb060', 0.3);
  reflStreak(CAR.door, -0.98, 0.9, 1.8, '#ffb060', 0.4);
  await document.fonts.load(`800 50px ${FONT}`); await document.fonts.load(`900 50px ${FONT}`);
  return { SH: { drop: SH.drop } };
};
window.__dbg = () => ({ PL, camera, TRAIN, protoAt, CAR, SEAT, scene, THREE, V3, STATION, VIADUCT, DOOR, CLOCK });
window.__ready = true;
