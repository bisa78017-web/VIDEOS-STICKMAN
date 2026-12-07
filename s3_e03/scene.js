// S3 E03 (ES) - "EL QUE SIEMPRE ESCUCHA" - temporada 3, 100% original
// Pantalla completa. Un HUD arriba lleva la cuenta de toda la vida del protagonista: AYUDÓ x14 -> x31 -> x52 frente a
// ¿ESTÁS BIEN? x0. Montaje: en una calle nocturna con farolas levanta a un amigo caído (se va sonriendo); bajo la
// lluvia, en la parada del bus, regala su paraguas y se queda mojándose; en un café escucha a un amigo desahogarse y se
// queda solo. Cada ayuda le abre una grieta oscura. En su dormitorio azul se sienta al borde de la cama, encorvado.
// TOC, TOC. En el drop la puerta del fondo se abre con un haz ámbar: entra alguien dorado, cruza de perfil, se sienta a
// su lado y le pone la mano en el hombro; sus grietas se encienden en oro kintsugi y el cuarto se vuelve cálido.
// Three.js (calle, café y dormitorio reales con capas de profundidad, 30 fps) + stickmen 2D de tinta (12 fps).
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
scene.fog = new THREE.FogExp2(col('#07060a'), 0.03);
const PANEL_H = H;
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 900);
const PANEL_Y0 = 0;

// ------------------------------------------------------------------ materiales y texturas
function dotTexture(hard = 0.25) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(hard, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const DOT = dotTexture(0.2);
const cvTex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.anisotropy = 4; return t; };
function grainCanvas(seed, base, size = 256, amt = 50) {
  const r = mulberry32(seed), c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, size, size);
  for (let i = 0; i < size * size / 6; i++) { const v = (r() - 0.5) * amt; g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.55)`; g.fillRect(r() * size, r() * size, 1.5, 1.5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
const stdM = (c, o = {}) => new THREE.MeshStandardMaterial({ color: col(c), roughness: 0.8, ...o });
function box(grp, mat, x0, x1, y0, y1, z0, z1) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); grp.add(m); return m; }
function cyl(grp, mat, x, y0, y1, z, r0, r1 = r0, seg = 16) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg), mat); m.position.set(x, (y0 + y1) / 2, z); grp.add(m); return m; }
function plane(grp, mat, x, y, z, w, h, ry = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; grp.add(m); return m; }
const world = new THREE.Group(); scene.add(world);
const OXS = 0, OXC = 100, OXR = 200;                         // calle / café / dormitorio
const SIDE_Y = 0.12;                                          // altura de la acera

// ---- fachada: color + mapa emisivo (ventanas encendidas, rótulos)
function facade(seed, wm, hm, base, shop) {
  const s = 48, cw = Math.round(wm * s), ch = Math.round(hm * s), r = mulberry32(seed);
  const c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d');
  const e = document.createElement('canvas'); e.width = cw; e.height = ch; const q = e.getContext('2d');
  q.fillStyle = '#000'; q.fillRect(0, 0, cw, ch);
  g.fillStyle = base; g.fillRect(0, 0, cw, ch);
  for (let i = 0; i < cw * ch / 9; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},0.06)`; g.fillRect(r() * cw, r() * ch, 2, 2); }
  const Y = (m) => ch - m * s;
  // cornisas
  for (let f = 1; f * 3.1 < hm; f++) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, Y(f * 3.1) - 3, cw, 6); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, Y(f * 3.1) - 6, cw, 3); }
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, 0, cw, 10);
  // pisos de ventanas
  const nw = Math.max(1, Math.floor(wm / 1.7));
  for (let f = 1; f * 3.1 + 2.2 < hm; f++) for (let i = 0; i < nw; i++) {
    const x = ((i + 0.5) / nw) * cw - 0.5 * s, y = Y(f * 3.1 + 2.3), w = 1.0 * s, h = 1.45 * s, lit = r();
    g.fillStyle = '#0a0d16'; g.fillRect(x, y, w, h);
    if (lit < 0.42) {
      const warm = lit < 0.32, gr = q.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, warm ? '#ffc070' : '#8fb4ff'); gr.addColorStop(1, warm ? '#c8742c' : '#4a6aa8');
      q.fillStyle = gr; q.globalAlpha = 0.5 + 0.5 * r(); q.fillRect(x, y, w, h); q.globalAlpha = 1;
      if (r() < 0.5) { q.fillStyle = 'rgba(0,0,0,0.55)'; q.fillRect(x + w * (0.2 + 0.4 * r()), y + h * 0.35, w * 0.18, h * 0.65); }   // silueta
      g.fillStyle = warm ? '#ffcf8a' : '#a8c4ff'; g.fillRect(x, y, w, h);
    } else { g.fillStyle = 'rgba(120,150,210,0.12)'; g.fillRect(x + 4, y + 4, w * 0.3, h - 8); }
    g.fillStyle = '#c8c0b4'; g.fillRect(x - 4, y + h, w + 8, 6); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x + w / 2 - 1, y, 2, h); g.fillRect(x, y + h * 0.4, w, 2);
  }
  // planta baja: tienda iluminada o persiana
  const gy = Y(3.1);
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, gy, cw, ch - gy);
  if (shop) for (const [a, b, kind, txt] of shop) {
    const x0 = a * s, x1 = b * s, y0 = Y(2.75), y1 = ch;
    if (kind === 'shop') {
      const gr = q.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#ffd090'); gr.addColorStop(1, '#a85a20');
      q.fillStyle = gr; q.fillRect(x0, Y(2.3), x1 - x0, y1 - Y(2.3) - s * 0.35);
      q.fillStyle = 'rgba(0,0,0,0.6)'; for (let k = 0; k < 5; k++) q.fillRect(x0 + (x1 - x0) * (0.1 + 0.18 * k), Y(1.5 + 0.4 * (k % 2)), (x1 - x0) * 0.1, s * (1.1 + 0.4 * (k % 2)));
      q.fillStyle = 'rgba(0,0,0,0.5)'; q.fillRect(x0, Y(1.25), x1 - x0, 4);
      g.fillStyle = '#e8b070'; g.fillRect(x0, Y(2.3), x1 - x0, y1 - Y(2.3) - s * 0.35);
      g.fillStyle = '#20160e'; g.fillRect(x0 - 5, Y(2.35), x1 - x0 + 10, 8); g.fillRect(x0 - 5, y1 - s * 0.35, x1 - x0 + 10, s * 0.35);
      // toldo a rayas
      for (let k = 0; k < (x1 - x0) / 20; k++) { g.fillStyle = k % 2 ? '#6a2a24' : '#d8c8a8'; g.fillRect(x0 + k * 20, Y(2.75), 20, s * 0.35); }
      if (txt) { q.font = `800 ${s * 0.32}px sans-serif`; q.textAlign = 'center'; q.fillStyle = '#ffdca0'; q.shadowColor = '#ffa040'; q.shadowBlur = 14; q.fillText(txt, (x0 + x1) / 2, Y(2.88)); q.shadowBlur = 0; }
    } else if (kind === 'door') {
      g.fillStyle = '#1a1410'; g.fillRect(x0, Y(2.2), x1 - x0, y1 - Y(2.2)); g.fillStyle = '#3a2a1e'; g.fillRect(x0 + 6, Y(2.1), x1 - x0 - 12, y1 - Y(2.1));
      q.fillStyle = 'rgba(255,190,110,0.6)'; q.fillRect(x0 + 12, Y(2.05), x1 - x0 - 24, s * 0.35);
      g.fillStyle = '#c89a50'; g.fillRect(x1 - 20, Y(1.05), 8, 8);
    } else if (kind === 'shutter') {
      g.fillStyle = '#4a4e56'; g.fillRect(x0, Y(2.5), x1 - x0, y1 - Y(2.5));
      for (let y = Y(2.5); y < y1; y += 7) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x0, y, x1 - x0, 2); }
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.font = `700 ${s * 0.5}px sans-serif`; g.fillText('~*', x0 + 20, Y(1.2));
    } else if (kind === 'pharma') {
      q.fillStyle = '#30ff90'; q.shadowColor = '#30ff90'; q.shadowBlur = 16;
      const cx = (x0 + x1) / 2, cy = Y(2.6), u = s * 0.16; q.fillRect(cx - u, cy - 3 * u, 2 * u, 6 * u); q.fillRect(cx - 3 * u, cy - u, 6 * u, 2 * u); q.shadowBlur = 0;
      const gr = q.createLinearGradient(0, Y(2.1), 0, y1); gr.addColorStop(0, '#d8fff0'); gr.addColorStop(1, '#4a9a80'); q.fillStyle = gr; q.globalAlpha = 0.55; q.fillRect(x0, Y(2.1), x1 - x0, y1 - Y(2.1) - s * 0.3); q.globalAlpha = 1;
      g.fillStyle = '#b8e8d8'; g.fillRect(x0, Y(2.1), x1 - x0, y1 - Y(2.1) - s * 0.3);
    }
  }
  return { map: cvTex(c), em: cvTex(e) };
}
function facadeBox(grp, seed, x0, x1, hm, z, base, shop) {
  const f = facade(seed, x1 - x0, hm, base, shop);
  const m = new THREE.MeshStandardMaterial({ map: f.map, emissiveMap: f.em, emissive: col('#ffffff'), emissiveIntensity: 1.0, roughness: 0.85 });
  const side = stdM('#2a2a32', { roughness: 0.9 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, hm, 1.0), [side, side, side, side, m, side]);
  b.position.set((x0 + x1) / 2, hm / 2, z - 0.5); grp.add(b);
  box(grp, stdM('#1c1c22'), x0, x1, hm, hm + 0.25, z - 1.0, z + 0.12);          // cornisa del tejado
  return b;
}
function skylineTex(seed) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 700; const g = c.getContext('2d'), r = mulberry32(seed);
  const gr = g.createLinearGradient(0, 0, 0, 700); gr.addColorStop(0, '#04060e'); gr.addColorStop(0.55, '#0e1430'); gr.addColorStop(0.85, '#2a2440'); gr.addColorStop(1, '#3a2a3a');
  g.fillStyle = gr; g.fillRect(0, 0, 2048, 700);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + 0.5 * r()})`; g.fillRect(r() * 2048, r() * 300, 1.5, 1.5); }
  for (let L = 0; L < 2; L++) for (let x = 0; x < 2048;) {
    const w = 40 + r() * 110, h = (L ? 160 : 100) + r() * (L ? 300 : 200); g.fillStyle = L ? '#06070e' : '#141428'; g.fillRect(x, 700 - h, w, h);
    for (let k = 0; k < w * h / 160; k++) if (r() < 0.3) { g.fillStyle = r() < 0.75 ? 'rgba(255,200,130,0.8)' : 'rgba(160,200,255,0.7)'; g.fillRect(x + 3 + r() * (w - 6), 700 - h + 4 + r() * (h - 8), 2, 3); }
    x += w + (L ? 6 : 14) * r();
  }
  return cvTex(c);
}
function tileTex(seed, base, tile = 64, line = 'rgba(0,0,0,0.45)', size = 512) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), r = mulberry32(seed);
  for (let y = 0; y < size; y += tile) for (let x = 0; x < size; x += tile) { const v = (r() - 0.5) * 18; g.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v})`; g.fillRect(x, y, tile, tile); }
  g.fillStyle = line; for (let k = 0; k <= size; k += tile) { g.fillRect(k - 1, 0, 2, size); g.fillRect(0, k - 1, size, 2); }
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},0.06)`; g.fillRect(r() * size, r() * size, 1.5, 1.5); }
  return c;
}

// ================================================================== CALLE (montaje 1 y 2)
const gS = new THREE.Group(); world.add(gS);
const LAMPS_S = [-1.15, 5.0, 12.75, 18.5];
{
  const asphalt = document.createElement('canvas'); asphalt.width = asphalt.height = 512; { const g = asphalt.getContext('2d'), r = mulberry32(41); g.fillStyle = '#16171c'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 30000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '200,200,220'},${0.05 + 0.1 * r()})`; g.fillRect(r() * 512, r() * 512, 1.5, 1.5); } }
  const road = new THREE.Mesh(new THREE.PlaneGeometry(60, 14), new THREE.MeshStandardMaterial({ map: cvTex(asphalt, [12, 3]), color: col('#a8b0c0'), roughness: 0.32, metalness: 0.25 }));
  road.rotation.x = -Math.PI / 2; road.position.set(OXS + 8, 0, 8.1); gS.add(road);
  for (let x = -20; x < 36; x += 3) box(gS, basic(col('#8a8470')), OXS + x, OXS + x + 1.5, 0.002, 0.006, 4.4, 4.52);
  box(gS, stdM('#7a7a80', { roughness: 0.6 }), OXS - 22, OXS + 38, 0, SIDE_Y, 0.98, 1.16);                     // bordillo
  const side = new THREE.MeshStandardMaterial({ map: cvTex(tileTex(42, [74, 72, 76], 64), [30, 1.6]), color: col('#b0aab0'), roughness: 0.4, metalness: 0.25 });
  box(gS, side, OXS - 22, OXS + 38, 0, SIDE_Y, -2.0, 0.98);
  // fachadas (planta baja con tiendas) y capa lejana
  const F = [[-9, -4.6, 11, -1.6, '#4a3a3a', [[1.0, 3.4, 'shutter']]], [-4.6, -0.4, 8.5, -1.75, '#5a4a40', [[0.6, 1.5, 'door'], [2.2, 4.0, 'pharma']]],
    [-0.4, 3.6, 12.5, -1.6, '#3e4252', [[0.25, 0.95, 'door'], [1.25, 3.8, 'shop', 'PANADERÍA']]], [3.6, 7.2, 9.5, -1.8, '#4e3e36', [[0.3, 3.3, 'shutter']]],
    [7.2, 11.4, 14, -1.6, '#3a3e48', [[0.4, 1.1, 'door'], [1.5, 4.0, 'shop', 'LIBROS']]], [11.4, 15.4, 10.5, -1.75, '#44383a', [[0.3, 1.0, 'door'], [1.4, 3.8, 'shutter']]],
    [15.4, 19.6, 13, -1.6, '#3a4448', [[0.4, 3.9, 'shop', '24 H']]], [19.6, 24, 9, -1.7, '#4a4038', [[1.0, 3.0, 'door']]]];
  F.forEach(([a, b, h, z, c, shop], i) => facadeBox(gS, 300 + i, OXS + a, OXS + b, h, z, c, shop));
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(160, 55), basic(col('#ffffff'), { map: skylineTex(51), fog: false }));
  sky.position.set(OXS + 8, 14, -45); gS.add(sky);
  // farolas (poste, brazo, cabeza con bombilla)
  const lampMat = stdM('#22242a', { roughness: 0.4, metalness: 0.8 });
  for (const x of LAMPS_S) {
    cyl(gS, lampMat, OXS + x, SIDE_Y, 0.5, 0.82, 0.1, 0.08); cyl(gS, lampMat, OXS + x, 0.5, 3.9, 0.82, 0.055, 0.045);
    box(gS, lampMat, OXS + x - 0.03, OXS + x + 0.03, 3.86, 3.92, 0.82, 1.5);
    box(gS, lampMat, OXS + x - 0.16, OXS + x + 0.16, 3.78, 3.9, 1.28, 1.72);
    box(gS, basic(col('#ffe2b0')), OXS + x - 0.12, OXS + x + 0.12, 3.765, 3.78, 1.32, 1.68);
  }
  // mobiliario urbano: banco, papelera, hidrante, bolardos, macetas, bicicleta
  const wood = stdM('#6a4a34', { roughness: 0.7 }), iron = stdM('#2a2c30', { roughness: 0.5, metalness: 0.7 });
  const bench = (x, z) => { box(gS, wood, OXS + x - 0.7, OXS + x + 0.7, 0.55, 0.59, z - 0.2, z + 0.2); box(gS, wood, OXS + x - 0.7, OXS + x + 0.7, 0.68, 0.98, z - 0.24, z - 0.2);
    for (const dx of [-0.6, 0.6]) box(gS, iron, OXS + x + dx - 0.03, OXS + x + dx + 0.03, SIDE_Y, 0.55, z - 0.18, z + 0.18); };
  bench(-0.55, -1.15);
  cyl(gS, stdM('#3a4a3a', { roughness: 0.6, metalness: 0.4 }), OXS - 1.7, SIDE_Y, 0.95, -1.2, 0.24, 0.27);
  cyl(gS, stdM('#8a2a22', { roughness: 0.5 }), OXS + 0.98, SIDE_Y, 0.62, 0.72, 0.1, 0.09); cyl(gS, stdM('#8a2a22', { roughness: 0.5 }), OXS + 0.98, 0.62, 0.7, 0.72, 0.12, 0.06);
  for (const x of [2.4, 3.6, 9.0, 10.2]) cyl(gS, iron, OXS + x, SIDE_Y, 0.85, 0.82, 0.06, 0.06);
  const pot = stdM('#5a4a3e'), leaf = stdM('#2a5a34', { roughness: 0.8, side: THREE.DoubleSide });
  for (const [x, z] of [[0.9, -1.25], [3.4, -1.3], [8.2, -1.3]]) { cyl(gS, pot, OXS + x, SIDE_Y, 0.6, z, 0.2, 0.26); const r = mulberry32(x * 10); for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.42), leaf); l.position.set(OXS + x + (r() - 0.5) * 0.2, 0.8 + r() * 0.15, z + (r() - 0.5) * 0.2); l.rotation.set((r() - 0.5) * 1.2, r() * 6, (r() - 0.5) * 1.2); gS.add(l); } }
  // parada del bus (escena de la lluvia)
  const glass = new THREE.MeshStandardMaterial({ color: col('#9ab0c8'), roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.22, depthWrite: false });
  box(gS, glass, OXS + 12.7, OXS + 15.1, 0.2, 2.4, -1.12, -1.08);
  box(gS, glass, OXS + 15.08, OXS + 15.12, 0.2, 2.4, -1.1, -0.15);
  for (const x of [12.7, 15.1]) box(gS, iron, OXS + x - 0.04, OXS + x + 0.04, SIDE_Y, 2.5, -1.14, -1.06);
  box(gS, iron, OXS + 12.6, OXS + 15.2, 2.46, 2.56, -1.3, -0.05);
  box(gS, wood, OXS + 13.1, OXS + 14.5, 0.5, 0.54, -1.05, -0.8);
  const ad = document.createElement('canvas'); ad.width = 256; ad.height = 400; { const g = ad.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 400); gr.addColorStop(0, '#2a4a7a'); gr.addColorStop(1, '#e8a060'); g.fillStyle = gr; g.fillRect(0, 0, 256, 400); g.fillStyle = '#fff4dc'; g.beginPath(); g.arc(128, 150, 60, 0, 7); g.fill(); g.font = '800 34px sans-serif'; g.textAlign = 'center'; g.fillText('VERANO', 128, 300); g.font = '600 22px sans-serif'; g.fillText('todo el año', 128, 336); }
  plane(gS, basic(col('#ffffff'), { map: cvTex(ad) }), OXS + 15.05, 1.35, -0.62, 0.8, 1.25, -Math.PI / 2);
  box(gS, iron, OXS + 15.0, OXS + 15.04, 0.65, 2.05, -1.05, -0.2);
  { const sg = document.createElement('canvas'); sg.width = 256; sg.height = 96; const g = sg.getContext('2d'); g.fillStyle = '#1a3a6a'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#ffffff'; g.font = '800 46px sans-serif'; g.textAlign = 'center'; g.fillText('BUS 24', 128, 64);
    plane(gS, basic(col('#ffffff'), { map: cvTex(sg) }), OXS + 13.0, 2.75, -1.1, 0.6, 0.22); cyl(gS, iron, OXS + 13.0, 2.56, 2.64, -1.1, 0.02, 0.02); }
}

// ================================================================== CAFÉ
const gC = new THREE.Group(); world.add(gC);
const TBL = { x: 0, z: 0, top: 0.74, hx: 0.42, hz: 0.38 };
const CHAIR_SEAT = 0.405;
function rainWindowTex(seed) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 384; const g = c.getContext('2d'), r = mulberry32(seed);
  const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#0a0e1e'); gr.addColorStop(1, '#1e2238'); g.fillStyle = gr; g.fillRect(0, 0, 768, 384);
  for (let i = 0; i < 16; i++) { const x = r() * 768, w = 40 + r() * 90, h = 120 + r() * 220; g.fillStyle = '#05060c'; g.fillRect(x, 384 - h, w, h); for (let k = 0; k < w * h / 120; k++) if (r() < 0.35) { g.fillStyle = 'rgba(255,200,130,0.7)'; g.fillRect(x + 3 + r() * (w - 6), 384 - h + 4 + r() * (h - 8), 3, 4); } }
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) { const x = r() * 768, y = 200 + r() * 184, rr = 8 + r() * 26, cc = r() < 0.6 ? '255,170,80' : r() < 0.5 ? '255,80,60' : '140,180,255'; const b = g.createRadialGradient(x, y, 0, x, y, rr); b.addColorStop(0, `rgba(${cc},0.5)`); b.addColorStop(0.7, `rgba(${cc},0.25)`); b.addColorStop(1, `rgba(${cc},0)`); g.fillStyle = b; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 180; i++) { const x = r() * 768, y = r() * 384, l = 6 + r() * 26; g.strokeStyle = `rgba(200,220,255,${0.15 + 0.3 * r()})`; g.lineWidth = 1.5 + r() * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y + l); g.stroke(); g.fillStyle = 'rgba(220,235,255,0.35)'; g.beginPath(); g.arc(x, y + l, 2 + r() * 2, 0, 7); g.fill(); }
  return cvTex(c);
}
function brickTex(seed) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = mulberry32(seed);
  g.fillStyle = '#2a1a14'; g.fillRect(0, 0, 512, 512);
  for (let y = 0, row = 0; y < 512; y += 32, row++) for (let x = (row % 2) * -32; x < 512; x += 64) { const v = r() * 30; g.fillStyle = `rgb(${110 + v},${62 + v * 0.6},${48 + v * 0.4})`; g.fillRect(x + 2, y + 2, 60, 28); }
  for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(0,0,0,${0.1 * r()})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
  return c;
}
{
  const floor = new THREE.MeshStandardMaterial({ map: cvTex(tileTex(61, [70, 52, 40], 64, 'rgba(0,0,0,0.5)'), [5, 5]), roughness: 0.35, metalness: 0.15 });
  box(gC, floor, OXC - 4, OXC + 4, -0.1, 0, -1.7, 4.8);
  const brick = new THREE.MeshStandardMaterial({ map: cvTex(brickTex(62), [3, 1.4]), roughness: 0.9 });
  box(gC, brick, OXC - 4, OXC - 1.75, 0, 3.2, -1.8, -1.6); box(gC, brick, OXC + 1.75, OXC + 4, 0, 3.2, -1.8, -1.6);
  box(gC, brick, OXC - 1.75, OXC + 1.75, 0, 0.8, -1.8, -1.6); box(gC, brick, OXC - 1.75, OXC + 1.75, 2.45, 3.2, -1.8, -1.6);
  box(gC, brick, OXC - 4.1, OXC - 3.9, 0, 3.2, -1.7, 4.8); box(gC, brick, OXC + 3.9, OXC + 4.1, 0, 3.2, -1.7, 4.8);
  box(gC, stdM('#1a1410'), OXC - 4, OXC + 4, 3.2, 3.3, -1.8, 4.8);
  // ventanal con la calle lluviosa
  plane(gC, basic(col('#ffffff'), { map: rainWindowTex(63) }), OXC, 1.625, -1.75, 3.5, 1.65);
  const frame = stdM('#1a120c', { roughness: 0.5 });
  for (const [x0, x1, y0, y1] of [[-1.78, 1.78, 0.78, 0.86], [-1.78, 1.78, 2.42, 2.48], [-1.78, -1.7, 0.8, 2.48], [1.7, 1.78, 0.8, 2.48], [-0.04, 0.04, 0.8, 2.48]]) box(gC, frame, OXC + x0, OXC + x1, y0, y1, -1.66, -1.58);
  box(gC, stdM('#3a2a1e'), OXC - 1.8, OXC + 1.8, 0.8, 0.84, -1.6, -1.42);
  { const sg = document.createElement('canvas'); sg.width = 512; sg.height = 128; const g = sg.getContext('2d'); g.font = '800 64px sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,220,170,0.55)'; g.save(); g.scale(-1, 1); g.fillText('CAFÉ  LUNA', -256, 84); g.restore();
    plane(gC, basic(col('#ffffff'), { map: cvTex(sg), transparent: true, depthWrite: false }), OXC + 0.85, 2.2, -1.57, 1.3, 0.32); }
  for (const x of [-1.3, -0.95, 1.0, 1.35]) { cyl(gC, stdM('#8a5a3a'), OXC + x, 0.84, 0.96, -1.5, 0.06, 0.07); const r = mulberry32(x * 100 + 7), lm = stdM('#3a6a40', { side: THREE.DoubleSide }); for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.16), lm); l.position.set(OXC + x + (r() - 0.5) * 0.06, 1.04, -1.5 + (r() - 0.5) * 0.06); l.rotation.set((r() - 0.5) * 1.3, r() * 6, (r() - 0.5) * 1.3); gC.add(l); } }
  // pizarra con el menú, estantes con tarros, barra con cafetera
  const ch = document.createElement('canvas'); ch.width = 256; ch.height = 360; { const g = ch.getContext('2d'); g.fillStyle = '#16201a'; g.fillRect(0, 0, 256, 360); g.strokeStyle = '#8a6a44'; g.lineWidth = 14; g.strokeRect(0, 0, 256, 360); g.fillStyle = 'rgba(240,235,220,0.85)'; g.font = '700 30px sans-serif'; g.textAlign = 'center'; g.fillText('MENÚ', 128, 52); g.font = '500 20px sans-serif'; ['café ......... 1,5', 'cortado ...... 1,8', 'té ........... 1,6', 'chocolate .... 2,2', 'tarta ........ 3,0'].forEach((s, i) => g.fillText(s, 128, 100 + i * 46)); }
  plane(gC, new THREE.MeshStandardMaterial({ map: cvTex(ch), roughness: 0.9 }), OXC + 2.35, 1.6, -1.58, 0.7, 0.98);
  const wood = stdM('#5a3a26', { roughness: 0.6 });
  for (const y of [1.3, 1.75, 2.2]) { box(gC, wood, OXC - 3.2, OXC - 2.0, y, y + 0.04, -1.6, -1.35); const r = mulberry32(y * 100); for (let i = 0; i < 6; i++) { const x = -3.1 + i * 0.19; cyl(gC, stdM(['#c8a070', '#8a5030', '#e8d8b8', '#6a8a5a'][i % 4], { roughness: 0.3, metalness: 0.1 }), OXC + x, y + 0.04, y + 0.18 + 0.08 * r(), -1.47, 0.06, 0.055); } }
  box(gC, wood, OXC - 4, OXC - 2.1, 0, 1.05, -1.0, -0.45); box(gC, stdM('#2a1c14', { roughness: 0.3 }), OXC - 4, OXC - 2.05, 1.05, 1.1, -1.05, -0.4);
  box(gC, stdM('#8a8a90', { roughness: 0.25, metalness: 0.9 }), OXC - 3.0, OXC - 2.5, 1.1, 1.5, -0.95, -0.6);
  // mesa principal (pedestal) y sillas
  box(gC, wood, OXC + TBL.x - TBL.hx, OXC + TBL.x + TBL.hx, TBL.top - 0.04, TBL.top, TBL.z - TBL.hz, TBL.z + TBL.hz);
  cyl(gC, stdM('#1a1a1e', { metalness: 0.7, roughness: 0.4 }), OXC + TBL.x, 0.03, TBL.top - 0.04, TBL.z, 0.045, 0.045);
  cyl(gC, stdM('#1a1a1e', { metalness: 0.7, roughness: 0.4 }), OXC + TBL.x, 0, 0.03, TBL.z, 0.17, 0.17, 24);
  const chairMat = stdM('#3a2618', { roughness: 0.6 });
  const chair = (grp, ox, x, z, dir) => {                       // dir: hacia dónde mira quien se sienta (+1 / -1)
    box(grp, chairMat, ox + x - 0.2, ox + x + 0.2, CHAIR_SEAT - 0.04, CHAIR_SEAT, z - 0.2, z + 0.2);
    for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) box(grp, chairMat, ox + x + dx - 0.018, ox + x + dx + 0.018, 0, CHAIR_SEAT - 0.04, z + dz - 0.018, z + dz + 0.018);
    const bx = x - dir * 0.19; box(grp, chairMat, ox + bx - 0.02, ox + bx + 0.02, CHAIR_SEAT, CHAIR_SEAT + 0.48, z - 0.19, z + 0.19);
  };
  chair(gC, OXC, -0.66, TBL.z - 0.03, 1); chair(gC, OXC, 0.66, TBL.z - 0.03, -1);
  // mesa de fondo con sillas vacías
  box(gC, wood, OXC + 2.0, OXC + 2.7, 0.7, 0.74, -1.25, -0.75); cyl(gC, stdM('#1a1a1e'), OXC + 2.35, 0, 0.7, -1.0, 0.04, 0.04);
  chair(gC, OXC, 1.75, -1.0, 1); chair(gC, OXC, 2.95, -1.0, -1);
  box(gC, wood, OXC - 1.9, OXC - 1.2, 0.7, 0.74, -1.3, -0.8); cyl(gC, stdM('#1a1a1e'), OXC - 1.55, 0, 0.7, -1.05, 0.04, 0.04);
  // lámparas colgantes
  for (const x of [-0.15, 2.35, -1.55]) { cyl(gC, stdM('#111'), OXC + x, 2.0, 3.2, x === -0.15 ? 0 : -1.0, 0.006, 0.006, 6); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.2, 20, 1, true), stdM('#1e1a14', { side: THREE.DoubleSide, metalness: 0.6, roughness: 0.4 })); sh.position.set(OXC + x, 1.92, x === -0.15 ? 0 : -1.0); gC.add(sh); const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), basic(col('#ffd8a0'))); b.position.set(OXC + x, 1.83, x === -0.15 ? 0 : -1.0); gC.add(b); }
  // perchero con abrigo
  cyl(gC, stdM('#2a1c14'), OXC + 3.3, 0, 1.8, 0.6, 0.03, 0.03); box(gC, stdM('#4a3a5a', { roughness: 1 }), OXC + 3.18, OXC + 3.42, 0.95, 1.65, 0.5, 0.7);
}
// tazas (se pueden mover)
const cupMat = stdM('#e8e0d0', { roughness: 0.35 }), coffeeMat = basic(col('#2a1608'));
function makeCup(x, z) {
  const g = new THREE.Group(); gC.add(g); g.position.set(OXC + x, TBL.top, z);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.012, 24), cupMat); s.position.y = 0.006; g.add(s);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.075, 20, 1, true), cupMat); c.position.y = 0.05; g.add(c);
  const cf = new THREE.Mesh(new THREE.CircleGeometry(0.043, 20), coffeeMat); cf.rotation.x = -Math.PI / 2; cf.position.y = 0.08; g.add(cf);
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 12, Math.PI), cupMat); h.position.set(0.05, 0.05, 0); h.rotation.z = -Math.PI / 2; g.add(h);
  return g;
}
const CUPS = [makeCup(-0.2, 0.02), makeCup(0.21, 0.04)];

// ================================================================== DORMITORIO
const gR = new THREE.Group(); world.add(gR);
const RX0 = -3.2, RX1 = 4.5, RZ0 = -2.2, RZ1 = 4.4, CEIL = 2.8;
const BEDR = { x0: -2.05, x1: -0.55, z0: -2.15, z1: -0.05, MT: 0.4 };        // cama con el lado largo hacia +x
const DOOR = { x0: 1.14, x1: 2.04, h: 2.08 };                                // puerta en la pared del fondo
const HERO_HIP = { x: -0.72, z: -1.08 }, VIS_HIP = { x: -0.72, z: -0.3 };
function plankTex(seed) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = mulberry32(seed);
  for (let y = 0; y < 512; y += 64) { const b = 60 + r() * 25; g.fillStyle = `rgb(${b * 1.1},${b * 0.78},${b * 0.55})`; g.fillRect(0, y, 512, 62); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, y + 62, 512, 2);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,220,180'},0.07)`; g.fillRect(r() * 512, y + r() * 60, 40 + r() * 120, 1.5); }
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(r() * 512, y, 2, 62); }
  return cvTex(c, [2.4, 2.4]);
}
function wallTex(seed) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = mulberry32(seed);
  g.fillStyle = '#4a5468'; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) { g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x, 0, 12, 256); g.fillStyle = 'rgba(255,230,190,0.05)'; for (let y = 8; y < 256; y += 24) { g.beginPath(); g.arc(x + 22, y, 2.2, 0, 7); g.fill(); } }
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},0.05)`; g.fillRect(r() * 256, r() * 256, 1.5, 1.5); }
  return cvTex(c, [3.6, 1.4]);
}
function nightWinTex(seed) {
  const c = document.createElement('canvas'); c.width = 400; c.height = 512; const g = c.getContext('2d'), r = mulberry32(seed);
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#060a1e'); gr.addColorStop(1, '#1c2a52'); g.fillStyle = gr; g.fillRect(0, 0, 400, 512);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + 0.6 * r()})`; g.fillRect(r() * 400, r() * 260, 1.5, 1.5); }
  const mg = g.createRadialGradient(270, 110, 0, 270, 110, 90); mg.addColorStop(0, 'rgba(220,235,255,0.9)'); mg.addColorStop(0.35, 'rgba(180,210,255,0.35)'); mg.addColorStop(1, 'rgba(160,190,255,0)'); g.fillStyle = mg; g.fillRect(170, 10, 200, 200);
  g.fillStyle = '#eef4ff'; g.beginPath(); g.arc(270, 110, 32, 0, 7); g.fill();
  for (let i = 0; i < 18; i++) { const x = r() * 400, w = 22 + r() * 44, h = 80 + r() * 220; g.fillStyle = '#03050e'; g.fillRect(x, 512 - h, w, h); for (let k = 0; k < h * w / 70; k++) if (r() < 0.4) { g.fillStyle = 'rgba(255,210,140,0.85)'; g.fillRect(x + 3 + r() * (w - 6), 512 - h + 4 + r() * (h - 8), 2, 3); } }
  return cvTex(c);
}
function posterTex(seed, kind) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 340; const g = c.getContext('2d'), r = mulberry32(seed);
  if (kind === 0) { const gr = g.createLinearGradient(0, 0, 0, 340); gr.addColorStop(0, '#1a2a4a'); gr.addColorStop(1, '#4a2a3a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 340); g.fillStyle = '#ffcf80'; g.beginPath(); g.arc(128, 130, 54, 0, 7); g.fill(); for (let i = 0; i < 3; i++) { g.fillStyle = ['#0e1426', '#141c34', '#1c2440'][i]; g.beginPath(); g.moveTo(0, 340); for (let x = 0; x <= 256; x += 16) g.lineTo(x, 200 + i * 40 + Math.sin(x * 0.04 + i) * 20); g.lineTo(256, 340); g.fill(); } }
  else { g.fillStyle = '#d8c8a8'; g.fillRect(0, 0, 256, 340); g.fillStyle = '#2a2a3a'; g.font = '800 40px sans-serif'; g.textAlign = 'center'; g.fillText('LA', 128, 90); g.fillText('BANDA', 128, 140); for (let i = 0; i < 5; i++) { g.fillStyle = ['#c84a3a', '#3a5a8a', '#e8a040', '#2a2a3a', '#6a8a5a'][i]; g.fillRect(30 + i * 42, 180 + r() * 40, 30, 100); } }
  return cvTex(c);
}
{
  box(gR, new THREE.MeshStandardMaterial({ map: plankTex(3), color: col('#c8b4a0'), roughness: 0.55, metalness: 0.05 }), OXR + RX0, OXR + RX1, -0.2, 0, RZ0, RZ1);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex(4), color: col('#c8ccd8'), roughness: 0.9 });
  box(gR, wallMat, OXR + RX0, OXR + DOOR.x0, 0, CEIL, RZ0 - 0.2, RZ0); box(gR, wallMat, OXR + DOOR.x1, OXR + RX1, 0, CEIL, RZ0 - 0.2, RZ0);
  box(gR, wallMat, OXR + DOOR.x0, OXR + DOOR.x1, DOOR.h, CEIL, RZ0 - 0.2, RZ0);
  box(gR, wallMat, OXR + RX0 - 0.2, OXR + RX0, 0, CEIL, RZ0, RZ1); box(gR, wallMat, OXR + RX1, OXR + RX1 + 0.2, 0, CEIL, RZ0, RZ1); box(gR, wallMat, OXR + RX0, OXR + RX1, 0, CEIL, RZ1, RZ1 + 0.2);
  box(gR, stdM('#3a3e4a', { roughness: 0.9 }), OXR + RX0 - 0.2, OXR + RX1 + 0.2, CEIL, CEIL + 0.15, RZ0 - 0.2, RZ1 + 0.2);
  const trim = stdM('#d8d4cc', { roughness: 0.7 });
  box(gR, trim, OXR + RX0, OXR + DOOR.x0, 0, 0.1, RZ0, RZ0 + 0.03); box(gR, trim, OXR + DOOR.x1, OXR + RX1, 0, 0.1, RZ0, RZ0 + 0.03); box(gR, trim, OXR + RX0, OXR + RX0 + 0.03, 0, 0.1, RZ0, RZ1); box(gR, trim, OXR + RX1 - 0.03, OXR + RX1, 0, 0.1, RZ0, RZ1);
  box(gR, trim, OXR + RX0, OXR + RX1, CEIL - 0.08, CEIL, RZ0, RZ0 + 0.06);
  // marco de la puerta
  for (const [x0, x1, y0, y1] of [[DOOR.x0 - 0.08, DOOR.x0, 0, DOOR.h + 0.08], [DOOR.x1, DOOR.x1 + 0.08, 0, DOOR.h + 0.08], [DOOR.x0 - 0.08, DOOR.x1 + 0.08, DOOR.h, DOOR.h + 0.08]]) box(gR, trim, OXR + x0, OXR + x1, y0, y1, RZ0 - 0.02, RZ0 + 0.05);
  // pasillo cálido detrás de la puerta
  box(gR, stdM('#6a5040', { roughness: 0.9 }), OXR + DOOR.x0 - 1.2, OXR + DOOR.x1 + 1.2, 0, 2.6, RZ0 - 2.4, RZ0 - 2.2);
  box(gR, stdM('#5a4030', { roughness: 0.9 }), OXR + DOOR.x0 - 1.2, OXR + DOOR.x1 + 1.2, -0.02, 0, RZ0 - 2.4, RZ0 - 0.2);
  box(gR, stdM('#6a5040'), OXR + DOOR.x0 - 1.2, OXR + DOOR.x0 - 1.0, 0, 2.6, RZ0 - 2.4, RZ0 - 0.2); box(gR, stdM('#6a5040'), OXR + DOOR.x1 + 1.0, OXR + DOOR.x1 + 1.2, 0, 2.6, RZ0 - 2.4, RZ0 - 0.2);
  box(gR, stdM('#5a4030'), OXR + DOOR.x0 - 1.2, OXR + DOOR.x1 + 1.2, 2.6, 2.7, RZ0 - 2.4, RZ0 - 0.2);
  // cama (lado largo hacia +x): patas, somier, colchón, manta, cabecera, almohadas
  const woodMat = new THREE.MeshStandardMaterial({ map: grainCanvas(5, [92, 64, 44], 128, 40), color: col('#b09278'), roughness: 0.6 });
  const linen = new THREE.MeshStandardMaterial({ map: grainCanvas(6, [220, 216, 208], 128, 20), color: col('#e8e4dc'), roughness: 0.85 });
  for (const [x, z] of [[BEDR.x0 + 0.05, BEDR.z0 + 0.05], [BEDR.x1 - 0.05, BEDR.z0 + 0.05], [BEDR.x0 + 0.05, BEDR.z1 - 0.05], [BEDR.x1 - 0.05, BEDR.z1 - 0.05]]) box(gR, woodMat, OXR + x - 0.035, OXR + x + 0.035, 0, 0.1, z - 0.035, z + 0.035);
  box(gR, woodMat, OXR + BEDR.x0, OXR + BEDR.x1, 0.1, 0.27, BEDR.z0, BEDR.z1);
  box(gR, linen, OXR + BEDR.x0 + 0.02, OXR + BEDR.x1 - 0.02, 0.27, BEDR.MT, BEDR.z0 + 0.02, BEDR.z1 - 0.02);
  box(gR, woodMat, OXR + BEDR.x0, OXR + BEDR.x1, 0, 1.1, BEDR.z0 - 0.06, BEDR.z0);
  { const cm = stdM('#3a4660', { roughness: 0.95 }); for (let i = 0; i < 4; i++) box(gR, cm, OXR + BEDR.x0 + 0.06 + i * 0.36, OXR + BEDR.x0 + 0.38 + i * 0.36, 0.55, 1.02, BEDR.z0, BEDR.z0 + 0.05); }
  for (const x of [-1.62, -0.98]) { const p = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), linen); p.scale.set(0.27, 0.08, 0.17); p.position.set(OXR + x, BEDR.MT + 0.07, BEDR.z0 + 0.25); gR.add(p); }
  const blanket = new THREE.MeshStandardMaterial({ map: grainCanvas(7, [200, 200, 200], 128, 60), color: col('#6f7fa4'), roughness: 0.92 });
  box(gR, blanket, OXR + BEDR.x0 + 0.02, OXR + BEDR.x1 + 0.03, BEDR.MT, BEDR.MT + 0.035, BEDR.z0 + 0.5, BEDR.z1 + 0.03);
  box(gR, blanket, OXR + BEDR.x1, OXR + BEDR.x1 + 0.03, 0.24, BEDR.MT + 0.035, BEDR.z0 + 0.5, BEDR.z1 + 0.03);
  box(gR, blanket, OXR + BEDR.x0 + 0.02, OXR + BEDR.x1 + 0.03, 0.24, BEDR.MT + 0.035, BEDR.z1, BEDR.z1 + 0.03);
  // mesita, lámpara, despertador, libros
  box(gR, woodMat, OXR - 2.6, OXR - 2.12, 0, 0.55, -2.15, -1.7); box(gR, stdM('#22202a'), OXR - 2.56, OXR - 2.16, 0.3, 0.32, -1.7, -1.69);
  const metal = stdM('#3a3e48', { roughness: 0.3, metalness: 0.9 });
  cyl(gR, metal, OXR - 2.36, 0.55, 0.57, -1.95, 0.07, 0.07); cyl(gR, metal, OXR - 2.36, 0.57, 0.86, -1.95, 0.012, 0.012);
  const shadeMat = new THREE.MeshStandardMaterial({ color: col('#e8d8b8'), roughness: 0.8, side: THREE.DoubleSide, emissive: col('#ffb060'), emissiveIntensity: 0 });
  var RSHADE = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.2, 24, 1, true), shadeMat); RSHADE.position.set(OXR - 2.36, 0.92, -1.95); gR.add(RSHADE);
  box(gR, stdM('#7a3a32'), OXR - 2.55, OXR - 2.3, 0.55, 0.6, -1.85, -1.72); box(gR, stdM('#3a4a7a'), OXR - 2.53, OXR - 2.32, 0.6, 0.64, -1.84, -1.74);
  // ventana con luna (pared del fondo, izquierda), marco, cortinas
  var RWIN = plane(gR, basic(col('#ffffff'), { map: nightWinTex(8) }), OXR + 0.25, 1.62, RZ0 + 0.01, 0.95, 1.2);
  for (const [x0, x1, y0, y1] of [[-0.27, 0.77, 0.98, 1.04], [-0.27, 0.77, 2.2, 2.26], [-0.27, -0.21, 0.98, 2.26], [0.71, 0.77, 0.98, 2.26], [0.22, 0.28, 0.98, 2.26]]) box(gR, trim, OXR + x0, OXR + x1, y0, y1, RZ0, RZ0 + 0.06);
  box(gR, trim, OXR - 0.32, OXR + 0.82, 0.94, 0.98, RZ0, RZ0 + 0.14);
  { const cm = new THREE.MeshStandardMaterial({ color: col('#2a3450'), roughness: 0.95, side: THREE.DoubleSide });
    for (const cx of [-0.45, 0.95]) { const geo = new THREE.PlaneGeometry(0.3, 1.9, 16, 1), pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 40) * 0.03); geo.computeVertexNormals(); const cu = new THREE.Mesh(geo, cm); cu.position.set(OXR + cx, 1.38, RZ0 + 0.1); gR.add(cu); }
    box(gR, metal, OXR - 0.65, OXR + 1.15, 2.34, 2.36, RZ0 + 0.08, RZ0 + 0.12); }
  // guirnalda de luces sobre la cabecera (se enciende cálida al final)
  // pósters, estante con libros y planta, escritorio con silla, guitarra, ropa, alfombra
  plane(gR, new THREE.MeshStandardMaterial({ map: posterTex(21, 0), roughness: 0.7 }), OXR - 1.3, 1.7, RZ0 + 0.012, 0.5, 0.66);
  plane(gR, new THREE.MeshStandardMaterial({ map: posterTex(22, 1), roughness: 0.7 }), OXR + RX0 + 0.012, 1.6, -0.6, 0.5, 0.66, Math.PI / 2);
  box(gR, woodMat, OXR + 2.5, OXR + 3.6, 1.5, 1.53, RZ0, RZ0 + 0.22);
  for (let i = 0; i < 9; i++) box(gR, stdM(['#7a3a32', '#3a4a7a', '#5a6a3a', '#8a7a5a'][i % 4]), OXR + 2.55 + i * 0.07, OXR + 2.6 + i * 0.07, 1.53, 1.72 + (i % 3) * 0.03, RZ0 + 0.03, RZ0 + 0.18);
  { const pot = cyl(gR, stdM('#8a5a3a'), OXR + 3.35, 1.53, 1.65, RZ0 + 0.11, 0.06, 0.07); const lm = stdM('#3a6a40', { side: THREE.DoubleSide }), r = mulberry32(9);
    for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.24), lm); l.position.set(OXR + 3.35 + (r() - 0.5) * 0.08, 1.62 - r() * 0.12, RZ0 + 0.13 + (r() - 0.5) * 0.08); l.rotation.set((r() - 0.5) * 1.6 + 0.8, r() * 6, (r() - 0.5) * 1.2); gR.add(l); } }
  box(gR, woodMat, OXR + 2.5, OXR + 3.7, 0.72, 0.76, RZ0 + 0.02, RZ0 + 0.62);
  for (const x of [2.55, 3.65]) box(gR, woodMat, OXR + x - 0.03, OXR + x + 0.03, 0, 0.72, RZ0 + 0.05, RZ0 + 0.6);
  box(gR, stdM('#2a2c34', { metalness: 0.5, roughness: 0.4 }), OXR + 2.85, OXR + 3.3, 0.76, 0.78, RZ0 + 0.2, RZ0 + 0.5);
  box(gR, stdM('#14161c'), OXR + 2.85, OXR + 3.3, 0.78, 1.05, RZ0 + 0.18, RZ0 + 0.2);
  box(gR, stdM('#2a3a5a'), OXR + 2.9, OXR + 3.4, 0.42, 0.46, RZ0 + 0.7, RZ0 + 1.15); box(gR, stdM('#2a3a5a'), OXR + 2.9, OXR + 3.4, 0.46, 0.95, RZ0 + 1.12, RZ0 + 1.16);
  for (const [dx, dz] of [[2.93, 0.73], [3.37, 0.73], [2.93, 1.12], [3.37, 1.12]]) box(gR, metal, OXR + dx - 0.015, OXR + dx + 0.015, 0, 0.42, RZ0 + dz - 0.015, RZ0 + dz + 0.015);
  { const gu = new THREE.Group(); gu.position.set(OXR + 4.35, 0, 0.6); gu.rotation.z = 0.12; gR.add(gu);
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), stdM('#8a4a24', { roughness: 0.4 })); body.scale.set(0.05, 0.2, 0.17); body.position.y = 0.25; gu.add(body);
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), stdM('#8a4a24', { roughness: 0.4 })); b2.scale.set(0.05, 0.15, 0.13); b2.position.y = 0.5; gu.add(b2);
    box(gu, stdM('#2a1a10'), -0.02, 0.02, 0.6, 1.15, -0.025, 0.025); box(gu, stdM('#1a1a1a'), -0.03, 0.03, 1.12, 1.25, -0.04, 0.04); }
  { const rug = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ map: grainCanvas(13, [60, 70, 100], 128, 40), roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.scale.set(1.1, 0.8, 1); rug.position.set(OXR + 0.55, 0.004, -0.6); gR.add(rug); }
  box(gR, stdM('#4a5a7a', { roughness: 1 }), OXR + 1.5, OXR + 1.9, 0, 0.06, 0.7, 0.95); box(gR, stdM('#6a3a3a', { roughness: 1 }), OXR + 1.6, OXR + 1.85, 0.06, 0.1, 0.75, 0.9);
  box(gR, stdM('#22202a'), OXR - 0.02, OXR + 0.02, CEIL - 0.3, CEIL, 0.48, 0.52);
  const cl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), stdM('#d8d0c0', { roughness: 0.5, side: THREE.DoubleSide })); cl.rotation.x = Math.PI; cl.position.set(OXR, CEIL - 0.3, 0.5); gR.add(cl);
}
// hoja de la puerta (bisagra en DOOR.x1, abre hacia dentro)
const doorPivot = new THREE.Group(); doorPivot.position.set(OXR + DOOR.x1, 0, RZ0 + 0.0); gR.add(doorPivot);
{ const dm = stdM('#5a4a3e', { roughness: 0.7 }); box(doorPivot, dm, -(DOOR.x1 - DOOR.x0) + 0.01, -0.01, 0.01, DOOR.h - 0.01, 0, 0.045);
  box(doorPivot, stdM('#c8a050', { metalness: 0.8, roughness: 0.3 }), -(DOOR.x1 - DOOR.x0) + 0.08, -(DOOR.x1 - DOOR.x0) + 0.12, 1.0, 1.06, 0.045, 0.08); }
// luz cálida del pasillo (plano emisivo detrás de la puerta)
const hallGlow = plane(gR, basic(col('#ffb060')), OXR + (DOOR.x0 + DOOR.x1) / 2, 1.2, RZ0 - 2.18, 3.2, 2.4);
// guirnalda: bombillas
const STRING = [];
{ const n = 16; for (let i = 0; i < n; i++) { const u = i / (n - 1), x = lerp(BEDR.x0 + 0.05, BEDR.x1 + 0.3, u), y = 1.45 - 0.16 * Math.sin(Math.PI * ((u * 3) % 1)); const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), basic(col('#3a3028'))); b.position.set(OXR + x, y, RZ0 + 0.04); gR.add(b); STRING.push(b); } }

// ------------------------------------------------------------------ luces (constantes; se ajustan por plano)
const hemi = new THREE.HemisphereLight(col('#8ea6dc'), col('#1e1c24'), 1.0); scene.add(hemi);
const moonL = new THREE.DirectionalLight(col('#a8c6ff'), 0.6); moonL.position.set(10, 12, 20); scene.add(moonL);
const warmHemi = new THREE.HemisphereLight(col('#ffc890'), col('#4a3020'), 0); scene.add(warmHemi);
const PLT = (c, d, dec, x, y, z) => { const l = new THREE.PointLight(col(c), 0, d, dec); l.position.set(x, y, z); scene.add(l); return l; };
const LG = {
  s0: PLT('#ffb868', 9, 1.4, OXS + LAMPS_S[0], 3.6, 1.45), s1: PLT('#ffb868', 9, 1.4, OXS + LAMPS_S[1], 3.6, 1.45), s2: PLT('#ffb868', 9, 1.4, OXS + LAMPS_S[2], 3.6, 1.45),
  shop: PLT('#ffb060', 5, 1.5, OXS + 1.6, 1.4, -1.0), stop: PLT('#ffd0a0', 4, 1.5, OXS + 14.6, 1.4, -0.4),
  pend: PLT('#ffbe78', 4.5, 1.4, OXC - 0.15, 1.75, 0.0), back: PLT('#ffaa60', 4, 1.5, OXC + 2.35, 1.75, -1.0), win: PLT('#7a9ae0', 6, 1.3, OXC, 1.6, -1.2),
  moon: PLT('#9ab8ff', 7, 1.4, OXR + 0.25, 1.6, RZ0 + 0.5), ice: PLT('#8ab0ff', 9, 1.3, OXR + 0.8, 2.2, 2.6),
  door: PLT('#ffb060', 9, 1.2, OXR + (DOOR.x0 + DOOR.x1) / 2, 1.3, RZ0 + 0.3), str: PLT('#ffb870', 6, 1.3, OXR - 1.2, 1.4, RZ0 + 0.5),
  hall: PLT('#ffb060', 4, 1.3, OXR + (DOOR.x0 + DOOR.x1) / 2, 1.5, RZ0 - 1.2),
};

// ------------------------------------------------------------------ partículas
function points(n, size, map, order = 6) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  p.frustumCulled = false; p.renderOrder = order; scene.add(p); return p;
}
function seeds(n, s) { const r = mulberry32(s), a = []; for (let i = 0; i < n; i++) a.push({ a: r(), b: r(), c: r(), d: r(), e: r() }); return a; }
const DUST_N = 900, GOLD_N = 900;
const dustPts = points(DUST_N, 0.022, DOT), goldPts = points(GOLD_N, 0.035, DOT, 7);
const DUS = seeds(DUST_N, 71), GDS = seeds(GOLD_N, 73);

// ------------------------------------------------------------------ planos (personajes)
function actorPlane(order, CW = 2048, SZ = 3.6) {
  const c = document.createElement('canvas'); c.width = c.height = CW;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = order; scene.add(m);
  return { c, g: c.getContext('2d'), tex, m, center: V3(0, 0, 0), CW, SZ, PXM: CW / SZ };
}
const PL = [actorPlane(4), actorPlane(5)];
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
const T = { DROP: 9.0, END: 22 };
function pulseFrom(list, t, tau) { let p = 0; for (const b of list) { const d = t - b; if (d >= 0 && d < 0.8) p = Math.max(p, Math.exp(-d / tau)); } return p; }
const beatPulse = (t) => (t >= T.DROP ? pulseFrom(KICKS, t, 0.14) : 0);
const mix = mixP;
const PS = {
  stand: { lean: 2, head: -4, ua_l: 10, fa_l: 14, ua_r: -6, fa_r: 18, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  walk: { lean: 5, head: -2, ua_l: 14, fa_l: 22, ua_r: -12, fa_r: 22, th_l: -4, sh_l: 0, th_r: 4, sh_r: 0 },
  kneel: { lean: 10, head: -6, ua_l: 30, fa_l: 20, ua_r: 36, fa_r: 24, th_l: 4, sh_l: -94, th_r: -2, sh_r: -88 },
  bend: { lean: 30, head: 16, ua_l: 14, fa_l: 20, ua_r: 50, fa_r: 10, th_l: -12, sh_l: 16, th_r: 14, sh_r: -14 },
  pull: { lean: -6, head: 4, ua_l: 10, fa_l: 20, ua_r: 60, fa_r: 10, th_l: -8, sh_l: 8, th_r: 10, sh_r: -6 },
  droop: { lean: 9, head: 24, ua_l: 4, fa_l: 6, ua_r: -2, fa_r: 8, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
  hug: { lean: 10, head: 16, ua_l: 18, fa_l: 115, ua_r: 24, fa_r: 110, th_l: -3, sh_l: 0, th_r: 3, sh_r: 0 },
  sit: { lean: 6, head: -2, ua_l: 22, fa_l: 40, ua_r: 26, fa_r: 44, th_l: 84, sh_l: -84, th_r: 84, sh_r: -88 },
  sitHunch: { lean: 30, head: 34, ua_l: 26, fa_l: 62, ua_r: 30, fa_r: 58, th_l: 84, sh_l: -84, th_r: 84, sh_r: -88 },
  sitTalk: { lean: 16, head: 2, ua_l: 30, fa_l: 70, ua_r: 40, fa_r: 60, th_l: 84, sh_l: -84, th_r: 84, sh_r: -88 },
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
const shiver = (p, t, a, ph) => { const q = { ...p }; const s = Math.sin(t * 41 + ph) * a + Math.sin(t * 59 + ph * 2) * a * 0.6; q.lean += s * 0.5; q.head += s * 0.6; q.ua_l += s; q.ua_r -= s; return q; };
const STRIDE = 0.32;
const walkPh = (d) => d / STRIDE * Math.PI;
const walkDist = (t, t0, v, tau = 0.22) => { const d = Math.max(0, t - t0); return v * (d - tau * (1 - Math.exp(-d / tau))); };
const shotOf = (t) => (t < 2.0 ? 0 : t < 4.0 ? 1 : t < 6.0 ? 2 : 3);

// grietas oscuras acumuladas (una por cada ayuda) y oro tras el drop
const crackDark = (t) => 0.12 + 0.3 * smooth(prog(t, EV.crack1, EV.crack1 + 0.25)) + 0.3 * smooth(prog(t, EV.crack2, EV.crack2 + 0.25)) + 0.33 * smooth(prog(t, EV.crack3, EV.crack3 + 0.25));
const crackFlash = (t) => Math.max(...[EV.crack1, EV.crack2, EV.crack3].map((c) => (t >= c && t < c + 0.5 ? Math.exp(-(t - c) / 0.12) : 0)));
const goldAmt = (t) => (t < EV.gold ? 0 : 1.6 * easeOut(prog(t, EV.gold, EV.gold + 1.1)) - 0.5 * smooth(prog(t, EV.gold + 1.4, EV.gold + 2.6)));

// ---------------- plano 1: calle, levanta al amigo caído
const S1 = { hero: -0.5, fr: 0.56, z: 0.2 };
function meet1(t) {                                               // punto donde se agarran las manos
  const u = easeInOut(prog(t, 0.5, 0.92));
  return V3(OXS + 0.02 - 0.03 * u, lerp(0.66, 1.02, u) + SIDE_Y, S1.z);
}
function street1(t) {
  const hero = { anchor: V3(OXS + S1.hero, SIDE_Y, S1.z), fs: 1, ik: [] }, fr = { anchor: V3(OXS + S1.fr, SIDE_Y, S1.z), fs: -1, ik: [] };
  const grab = smooth(prog(t, EV.reach, EV.reach + 0.25)) * (1 - smooth(prog(t, 0.95, 1.12)));
  let p;
  if (t < 0.5) p = mix(PS.droop, PS.bend, easeInOut(prog(t, 0.05, 0.42)));
  else if (t < 0.95) p = mix(PS.bend, PS.pull, easeInOut(prog(t, 0.5, 0.9)));
  else p = mix(PS.pull, { ...PS.stand, head: 4, ua_r: -2 }, easeInOut(prog(t, 0.95, 1.3)));
  if (t > 1.3) { p = mix(p, PS.droop, smooth(prog(t, 1.45, 1.95))); }
  hero.ik.push({ side: 'r', target: meet1(t), amt: grab });
  hero.pose = breathe(p, t, 0.7, 0.3);
  // amigo: de rodillas -> de pie -> se va sonriendo (de perfil)
  let q;
  if (t < 0.5) q = { ...PS.kneel };
  else if (t < 0.95) q = mix(PS.kneel, PS.stand, easeInOut(prog(t, 0.5, 0.92)));
  else q = { ...PS.stand, head: -8 + 6 * Math.sin(Math.PI * prog(t, 0.98, 1.16)) };
  fr.ik.push({ side: 'r', target: meet1(t), amt: grab });
  if (t >= 1.16) {
    fr.fs = 1; const d = walkDist(t, 1.18, 1.15);
    fr.anchor.x += d; q = walk(PS.walk, walkPh(d), 22 * smooth(prog(t, 1.18, 1.4)), 1.25, 0.8);
  }
  fr.pose = breathe(q, t, 0.6, 1.4);
  fr.smile = smooth(prog(t, 0.85, 1.05));
  return [hero, fr];
}
// ---------------- plano 2: lluvia en la parada del bus, regala su paraguas
const S2 = { hero: 13.18, fr: 13.88, z: 0.25 };
const meet2 = () => V3(OXS + 13.53, 1.2 + SIDE_Y, S2.z);
function rain2(t) {
  const hero = { anchor: V3(OXS + S2.hero, SIDE_Y, S2.z), fs: 1, ik: [] }, fr = { anchor: V3(OXS + S2.fr, SIDE_Y, S2.z), fs: -1, ik: [] };
  const give = easeInOut(prog(t, EV.give - 0.15, EV.give + 0.15)), hold = t < 2.66;
  const own = V3(OXS + S2.hero + 0.16, 1.18 + SIDE_Y, S2.z);
  const ht = own.clone().lerp(meet2(), give);
  const relH = 1 - smooth(prog(t, 2.66, 2.9));
  hero.ik.push({ side: 'r', target: ht, amt: hold ? 1 : relH });
  let p = { ...PS.stand, head: 6, ua_r: 30, fa_r: 60 };
  if (t > 2.7) p = mix(p, PS.droop, smooth(prog(t, 2.75, 3.4)));
  if (t > 3.0) p = shiver(p, t, 0.9 * smooth(prog(t, 3.0, 3.4)), 0.4);
  hero.pose = breathe(p, t, 0.7, 0.3);
  hero.umbrella = hold;
  hero.wet = smooth(prog(t, 2.7, 3.3));
  // amigo empapado: se abraza tiritando, toma el paraguas y se va con él
  const take = smooth(prog(t, EV.give - 0.05, EV.give + 0.2));
  let q = shiver({ ...PS.hug }, t, 1.4 * (1 - take), 1.1);
  if (t < EV.leave2) {
    q = mix(q, { ...PS.stand, head: -6 }, take);
    fr.ik.push({ side: 'r', target: t < 2.66 ? meet2() : meet2().lerp(V3(OXS + S2.fr - 0.14, 1.2 + SIDE_Y, S2.z), smooth(prog(t, 2.66, 2.95))), amt: take });
    fr.umbrella = !hold;
  } else {
    fr.fs = 1; const d = walkDist(t, EV.leave2 + 0.05, 1.1);
    fr.anchor.x += d; q = walk(PS.walk, walkPh(d), 20 * smooth(prog(t, EV.leave2, EV.leave2 + 0.25)), 1.25, 0.8);
    fr.ik.push({ side: 'r', target: V3(fr.anchor.x + 0.14, 1.2 + SIDE_Y + 0.02 * Math.sin(walkPh(d)), S2.z), amt: 1 });
    fr.umbrella = true;
  }
  fr.pose = breathe(q, t, 0.6, 1.4);
  fr.smile = smooth(prog(t, 2.6, 2.85));
  fr.wet = 1 - smooth(prog(t, 2.6, 3.2));
  return [hero, fr];
}
// ---------------- plano 3: café, escucha y se queda solo
const CH = { hero: -0.61, fr: 0.61 };
function cafe3(t) {
  const hero = { hip: V3(OXC + CH.hero, 0.4186, TBL.z), fs: 1, ik: [], pull: 0.55 };
  const nod = Math.max(0, Math.sin((t - 4.2) * 5.5)) * (t > 4.2 && t < 5.2 ? 1 : 0);
  let p = { ...PS.sit, lean: 12, head: 8 + 6 * nod, ua_l: 34, fa_l: 64 };
  if (t > EV.leave3) p = mix(p, { ...PS.sitHunch, head: 30, lean: 22 }, smooth(prog(t, EV.leave3 + 0.2, 5.9)));
  hero.ik.push({ side: 'r', target: V3(OXC - 0.16, TBL.top + 0.05, TBL.z + 0.02), amt: 1 });
  hero.ik.push({ side: 'l', target: V3(OXC - 0.3, TBL.top + 0.02, TBL.z), amt: 0.9 });
  hero.pose = breathe(p, t, 0.6, 0.3);
  const fr = { hip: V3(OXC + CH.fr, 0.4186, TBL.z), fs: -1, ik: [], pull: 0.55 };
  if (t < EV.leave3) {                                             // se desahoga: gesticula
    const a = Math.sin(t * 6.3), b = Math.sin(t * 4.1 + 1), c = Math.sin(t * 2.7);
    const q = { ...PS.sitTalk, lean: 18 + 6 * c, head: 4 + 8 * b };
    fr.ik.push({ side: 'r', target: V3(OXC + 0.3 - 0.06 * a, 1.05 + 0.12 * b, TBL.z), amt: 1 });
    fr.ik.push({ side: 'l', target: V3(OXC + 0.36 + 0.05 * c, 0.98 + 0.1 * a, TBL.z), amt: 0.9 });
    fr.pose = breathe(q, t, 0.8, 2);
  } else {                                                         // se levanta, rodea la silla por delante y se va
    const footX = OXC + CH.fr - 0.377;
    if (t < 5.42) {
      const u = easeInOut(prog(t, EV.leave3, 5.42));
      delete fr.hip; fr.anchor = V3(lerp(footX, OXC + CH.fr + 0.2, u), 0, TBL.z); fr.pose = mix({ ...PS.sit, lean: 2, head: 0 }, PS.stand, u); fr.pose.lean += 6 * Math.sin(Math.PI * u);
    } else {
      fr.fs = 1; delete fr.hip;
      const side = easeInOut(prog(t, 5.42, 5.65)), d = walkDist(t, 5.5, 1.2);
      fr.anchor = V3(OXC + CH.fr + 0.2 + d, 0, TBL.z + 0.5 * side);
      fr.pose = walk(PS.walk, walkPh(d + 0.3 * side), 20 * smooth(prog(t, 5.42, 5.6)), 1.25, 0.8);
    }
    fr.pull = 0.2;
  }
  return [hero, fr];
}
// ---------------- plano 4: dormitorio
const HERO_FOOT = V3(OXR + HERO_HIP.x + 0.377, 0, HERO_HIP.z), VIS_FOOT = V3(OXR + VIS_HIP.x + 0.377, 0, VIS_HIP.z);
const VP0 = V3(OXR + 2.0, 0, RZ0 - 0.3), VP1 = V3(OXR - 0.3, 0, VIS_HIP.z + 0.32);
const T_ARRIVE = 11.72, T_TURN = 11.82;
function visPos(t) { const L = VP1.clone().sub(VP0).length(), d = Math.min(L, walkDist(t, EV.enter, 1.62)); return { p: VP0.clone().lerp(VP1, d / L), d }; }
function heroRoom(t) {
  const hero = { anchor: HERO_FOOT.clone(), fs: 1, ik: [], pull: 0.75 };
  let p = { ...PS.sitHunch };
  const lift = easeInOut(prog(t, EV.lift, 9.05));
  p = mix(p, { ...PS.sitHunch, lean: 16, head: -4, ua_r: 24, fa_r: 56 }, lift);
  if (t > T_ARRIVE) p = mix(p, { ...PS.sit, lean: 12, head: 8, ua_l: 26, fa_l: 56, ua_r: 30, fa_r: 50 }, smooth(prog(t, T_ARRIVE, 12.3)));
  if (t > EV.gold) p = mix(p, { ...PS.sit, lean: 6, head: -6, ua_l: 24, fa_l: 50, ua_r: 28, fa_r: 46 }, smooth(prog(t, EV.gold, EV.gold + 1.2)));
  if (t < 9.0) p = shiver(p, t, 0.25, 0.2);
  hero.pose = breathe(p, t, t < 9 ? 0.7 : 0.9, 0.3);
  return hero;
}
function visRoom(t) {
  const v = { fs: -1, ik: [], pull: 0.75 };
  if (t < T_ARRIVE) {
    const { p, d } = visPos(t);
    v.anchor = p; v.pull = 0.04 + 0.71 * smooth((p.z - RZ0 - 0.25) / 0.5); v.pose = walk(PS.walk, d / 0.42 * Math.PI, 25 * smooth(prog(t, EV.enter, EV.enter + 0.25)) * (1 - smooth(prog(t, T_ARRIVE - 0.2, T_ARRIVE))), 1.25, 0.8);
    v.pose.head = -4;
    if (t < EV.enter) v.pose = { ...PS.stand, head: -6 };
    v.alpha = smooth(prog(t, T.DROP, T.DROP + 0.3));
  } else if (t < T_TURN) {
    v.anchor = VP1.clone(); v.pose = { ...PS.stand, head: 4 };
  } else {
    v.fs = 1;
    const u = easeInOut(prog(t, T_TURN, EV.sit + 0.15));
    v.anchor = VP1.clone().lerp(VIS_FOOT, u);
    const q = mix(PS.stand, { ...PS.sit, lean: 10, head: 4 }, u); q.lean += 20 * Math.sin(Math.PI * u);
    v.pose = breathe(q, t, 0.8, 2.2);
  }
  return v;
}
const handAmt = (t) => smooth(prog(t, EV.hand - 0.2, EV.hand + 0.15));

// ------------------------------------------------------------------ planos de los actores
const _fwd = V3(0, 0, 0), _ray = new THREE.Ray(), _pln = new THREE.Plane(), _hit = V3(0, 0, 0), _inv = new THREE.Matrix4();
function placePlane(pl, center) { pl.center = center.clone(); pl.m.position.copy(center); pl.m.quaternion.copy(camera.quaternion); pl.m.updateMatrixWorld(true); }
function toPl(pl, w) {
  _ray.origin.copy(camera.position); _ray.direction.copy(w).sub(camera.position).normalize();
  _pln.setFromNormalAndCoplanarPoint(camera.getWorldDirection(_fwd).clone().negate(), pl.center);
  if (!_ray.intersectPlane(_pln, _hit)) _hit.copy(w);
  const l = _hit.clone().applyMatrix4(_inv.copy(pl.m.matrixWorld).invert());
  return [(l.x / pl.SZ + 0.5) * pl.CW, (0.5 - l.y / pl.SZ) * pl.CW];
}
const plWorld = (pl, q) => V3((q[0] / pl.CW - 0.5) * pl.SZ, (0.5 - q[1] / pl.CW) * pl.SZ, 0).applyMatrix4(pl.m.matrixWorld);
let CUR = null, UMB = null;
function drawActor(pl, act, fr, seed, style) {
  const ref = act.hip || act.anchor, alpha = act.alpha ?? 1;
  const c0 = ref.clone().add(V3(0, act.hip ? 0.35 : 0.9, 0)), dir = camera.position.clone().sub(c0).normalize();
  placePlane(pl, c0.add(dir.multiplyScalar(act.pull ?? 0.3)));
  ctx = pl.g; ctx.clearRect(0, 0, pl.CW, pl.CW); CUR = pl;
  if (alpha <= 0.01) { pl.tex.needsUpdate = true; ctx = out.getContext('2d'); return null; }
  const dA = camera.position.distanceTo(ref), dP = camera.position.distanceTo(pl.center);
  const kk = pl.PXM * MPU * (act.scale || 1) * (dP / Math.max(0.01, dA));
  const ik = (act.ik || []).filter((q) => (q.amt ?? 1) > 0.001).map((q) => ({ side: q.side, amt: q.amt ?? 1, target: q.target.isVector3 ? toPl(pl, q.target) : q.target }));
  const at = act.hip ? toPl(pl, act.hip) : toPl(pl, act.anchor.clone().add(V3(0, 0.012, 0)));
  ctx.save();
  const J = drawStick(at, kk, act.pose, { seed: seed + fr * 7, anchorHip: !!act.hip, facing: act.fs, ik, cracks: act.g || 0, dark: act.dark || 0, alpha, pre: contactShadow, ...style });
  ctx.restore();
  pl.tex.needsUpdate = true;
  ctx = out.getContext('2d');
  return J;
}
function contactShadow(J) {
  const k = J.k0, y = Math.max(J.ft_l[1], J.ft_r[1]) + 4 * k, x = (J.ft_l[0] + J.ft_r[0]) / 2, rx = 46 * k + Math.abs(J.ft_l[0] - J.ft_r[0]) / 2;
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.16);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
}
// ---- accesorios y caras (se dibujan en el lienzo del personaje)
function drawUmbrella(J, k, f) {
  const h = J.ha_r, top = [h[0] + f * 4 * k, h[1] - 160 * k], R = 118 * k;
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = '#0b0e16'; ctx.lineWidth = 7 * k; ctx.beginPath(); ctx.moveTo(h[0], h[1] + 10 * k); ctx.lineTo(top[0], top[1] - 4 * k); ctx.stroke();
  ctx.beginPath(); ctx.arc(h[0] - f * 7 * k, h[1] + 10 * k, 7 * k, 0, Math.PI); ctx.stroke();
  const dome = () => { ctx.beginPath(); ctx.moveTo(top[0] - R, top[1] + 8 * k); ctx.quadraticCurveTo(top[0] - R * 0.95, top[1] - R * 0.75, top[0], top[1] - R * 0.78); ctx.quadraticCurveTo(top[0] + R * 0.95, top[1] - R * 0.75, top[0] + R, top[1] + 8 * k);
    for (let i = 4; i >= 1; i--) { const x0 = top[0] - R + (i) * R / 2, x1 = x0 - R / 2; ctx.quadraticCurveTo((x0 + x1) / 2, top[1] - 6 * k, x1, top[1] + 8 * k); } ctx.closePath(); };
  ctx.shadowColor = 'rgba(140,180,255,0.6)'; ctx.shadowBlur = 8 * k; dome(); ctx.fillStyle = '#0b0e16'; ctx.fill();
  ctx.shadowBlur = 0; ctx.save(); ctx.translate(top[0], top[1]); ctx.scale(0.92, 0.9); ctx.translate(-top[0], -top[1]); dome(); ctx.fillStyle = '#25345a'; ctx.fill(); ctx.restore();
  ctx.strokeStyle = 'rgba(150,180,230,0.55)'; ctx.lineWidth = 2.2 * k;
  for (const dx of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(top[0], top[1] - R * 0.74); ctx.quadraticCurveTo(top[0] + dx * R * 0.6, top[1] - R * 0.5, top[0] + dx * R, top[1] + 4 * k); ctx.stroke(); }
  ctx.restore();
  // zona seca bajo el paraguas (para la lluvia de la pantalla)
  const a = S(plWorld(CUR, [top[0] - R, top[1] - R * 0.7])), b = S(plWorld(CUR, [top[0] + R, top[1]]));
  UMB = { x0: a[0], x1: b[0], y0: a[1], y1: b[1] };
}
function drawDrips(J, k, f, a, t) {
  if (a <= 0.01) return;
  const r = mulberry32(Math.floor(t * 12) + 5);
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(190,215,255,0.85)';
  for (let i = 0; i < 9; i++) {
    const s = r() < 0.5 ? J.head : J.sh, x = s[0] + (r() - 0.5) * 50 * k, y = s[1] + (r() * 0.8) * 60 * k;
    ctx.beginPath(); ctx.ellipse(x, y, 2.2 * k, 5 * k, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(190,215,255,0.5)'; ctx.lineWidth = 2 * k;
  ctx.beginPath(); ctx.arc(J.head[0], J.head[1], SEG.head * k * 1.04, -2.6, -0.5); ctx.stroke();
  ctx.restore();
}
const face = (o) => (J, k, f) => {
  const hr = SEG.head * k, hx = J.head[0], hy = J.head[1];
  ctx.save(); ctx.lineCap = 'round';
  const ex = hx + f * hr * 0.42, ey = hy - hr * 0.12;
  if (o.eye > 0.01) { ctx.globalAlpha = o.eye; ctx.fillStyle = o.ink || '#120904'; ctx.beginPath(); ctx.ellipse(ex, ey, hr * 0.085, hr * (o.closed ? 0.03 : 0.12), 0, 0, Math.PI * 2); ctx.fill(); }
  const sm = o.smile ?? 0;
  ctx.globalAlpha = 1; ctx.strokeStyle = o.ink || '#120904'; ctx.lineWidth = hr * 0.09;
  ctx.beginPath();
  const mx = hx + f * hr * 0.5, my = hy + hr * 0.36, w = hr * 0.22, bend = hr * 0.16 * sm;
  ctx.moveTo(mx - f * w, my - bend * 0.2); ctx.quadraticCurveTo(mx, my + bend, mx + f * w, my - bend * 0.9); ctx.stroke();
  if (o.post) o.post(J, k, f);
  ctx.restore();
};

// ------------------------------------------------------------------ cámaras (perfil / 3/4, nunca desde atrás)
const n1 = (t) => Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02;
const n2 = (t) => Math.cos(t * 1.1) * 0.035 + Math.sin(t * 2.9) * 0.015;
const orbit = (tgt, phi, D, up) => { const a = THREE.MathUtils.degToRad(phi); return tgt.clone().add(V3(Math.cos(a) * D, up, Math.sin(a) * D)); };
const PAIR = V3(OXR - 0.52, 0.72, (HERO_HIP.z + VIS_HIP.z) / 2), HERO_CHEST = V3(OXR - 0.52, 0.75, HERO_HIP.z), DOOR_C = V3(OXR + (DOOR.x0 + DOOR.x1) / 2, 1.0, RZ0);
function camAt(t) {
  const sh = shotOf(t);
  if (sh === 0) { const u = prog(t, 0, 2); return { pos: V3(OXS + 0.08 + 0.12 * u, 1.5, 6.3 - 0.35 * u), tgt: V3(OXS + 0.08 + 0.08 * u, 1.18, 0), fov: 46 }; }
  if (sh === 1) { const u = prog(t, 2, 4); return { pos: V3(OXS + 13.38 + 0.15 * u, 1.3, 5.7 - 0.35 * u), tgt: V3(OXS + 13.5, 1.32, 0), fov: 48 }; }
  if (sh === 2) { const u = prog(t, 4, 6); return { pos: V3(OXC + 0.02 * u, 1.22, 4.4 - 0.3 * u), tgt: V3(OXC, 0.95, -0.2), fov: 50 }; }
  // dormitorio
  const pre = (tt) => { const u = smooth(prog(tt, 6, 8.6)); return { tgt: HERO_CHEST.clone().add(V3(0.3, 0.12, 0)), phi: lerp(56, 50, u), D: lerp(3.6, 3.15, u), up: 0.5 }; };
  if (t < 8.55) { const c = pre(t); return { pos: orbit(c.tgt, c.phi, c.D, c.up), tgt: c.tgt, fov: 50 }; }
  const c0 = pre(8.55), pos0 = orbit(c0.tgt, c0.phi, c0.D, c0.up);
  if (t < EV.enter + 0.05) {                                         // el chico gira la cabeza: la cámara mira a la puerta
    const u = easeInOut(prog(t, 8.62, 9.3));
    return { pos: pos0.clone().lerp(V3(OXR + 2.9, 1.42, 1.3), u), tgt: c0.tgt.clone().lerp(DOOR_C, u), fov: lerp(50, 52, u) };
  }
  const trk = (tt) => { const vp = visPos(Math.min(tt, T_ARRIVE)).p, tg = vp.clone().add(V3(0, 0.95, 0)); const u = easeInOut(prog(tt, EV.enter, T_ARRIVE)); return { pos: V3(OXR + lerp(2.9, 1.85, u), lerp(1.42, 1.38, u), lerp(1.3, 1.5, u)), tgt: tg }; };
  const pan1 = { pos: V3(OXR + 2.9, 1.42, 1.3), tgt: DOOR_C.clone() };
  if (t < T_ARRIVE) { const u = easeInOut(prog(t, EV.enter + 0.05, EV.enter + 0.6)), c = trk(t); return { pos: pan1.pos.clone().lerp(c.pos, u), tgt: pan1.tgt.clone().lerp(c.tgt, u), fov: 52 }; }
  const cA = trk(T_ARRIVE);
  const set = (tt) => { const u = easeInOut(prog(tt, T_ARRIVE, 12.3)), o = smooth(prog(tt, 12.5, 16.5)), w = easeInOut(prog(tt, EV.warm - 1.6, T.END));
    const phi = lerp(44, 36, o) + 4 * w, D = lerp(3.2, 2.95, o) + 1.5 * w, up = 0.4 + 0.45 * w;
    const p = orbit(PAIR, phi, D, up), tg = PAIR.clone().add(V3(0.05, 0.12 + 0.42 * w, 0));
    return { pos: cA.pos.clone().lerp(p, u), tgt: cA.tgt.clone().lerp(tg, u) }; };
  const c = set(t); return { pos: c.pos, tgt: c.tgt, fov: 52 };
}
function applyCam(c, t) {
  camera.position.copy(c.pos); camera.position.x += n1(t) * 0.04; camera.position.y += n2(t) * 0.03;
  const punch = 0.007 * beatPulse(t) + (t >= T.DROP ? 0.03 * Math.exp(-(t - T.DROP) / 0.25) : 0);
  camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (1 - punch)));
  camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld();
}

// ------------------------------------------------------------------ luces y visibilidad por plano
const WARM = (t) => (t < T.DROP ? 0 : smooth(prog(t, EV.warm - 1.5, EV.warm + 2.5)));
function setShot(sh, t) {
  gS.visible = sh <= 1; gC.visible = sh === 2; gR.visible = sh === 3;
  for (const n in LG) LG[n].intensity = 0;
  warmHemi.intensity = 0;
  if (sh === 0) {
    LG.s0.intensity = 16; LG.s1.intensity = 6; LG.shop.intensity = 7;
    hemi.color.set('#8ea6dc'); hemi.intensity = 0.55; moonL.intensity = 0.35; warmHemi.intensity = 0.12;
    scene.fog = new THREE.FogExp2(col('#0c1020'), 0.016); renderer.toneMappingExposure = 1.05;
  } else if (sh === 1) {
    LG.s2.intensity = 18; LG.stop.intensity = 7; LG.s1.intensity = 3;
    hemi.color.set('#7e96cc'); hemi.intensity = 0.45; moonL.intensity = 0.25; warmHemi.intensity = 0.06;
    scene.fog = new THREE.FogExp2(col('#141a2a'), 0.03); renderer.toneMappingExposure = 1.05;
  } else if (sh === 2) {
    LG.pend.intensity = 8; LG.back.intensity = 4; LG.win.intensity = 4;
    hemi.color.set('#8a9ac0'); hemi.intensity = 0.32; moonL.intensity = 0.1; warmHemi.intensity = 0.22;
    scene.fog = new THREE.FogExp2(col('#1a1410'), 0.02); renderer.toneMappingExposure = 1.0;
  } else {
    const post = t >= T.DROP, w = WARM(t), knock = smooth(prog(t, EV.knock[0] - 0.05, EV.knock[0] + 0.1));
    const open = post ? easeOut(prog(t, T.DROP, T.DROP + 0.6)) : 0;
    LG.moon.intensity = 7 * (1 - 0.6 * w); LG.ice.intensity = post ? 3 * (1 - w) : 4.5;
    LG.hall.intensity = 2 * knock + 8 * open; LG.door.intensity = 1.2 * knock + 16 * open * (1 - 0.35 * smooth(prog(t, 11, 14))) + 6 * Math.exp(-Math.max(0, t - T.DROP) / 0.3) * (post ? 1 : 0);
    LG.str.intensity = 7 * w;
    hemi.color.set('#8ea6dc'); hemi.intensity = lerp(0.85, 0.5, w); moonL.intensity = 0.5 * (1 - w); warmHemi.intensity = 0.12 * open + 0.75 * w;
    RSHADE.material.emissiveIntensity = 0.9 * w;
    const hg = Math.max(0.03, 0.25 * knock + open);
    hallGlow.material.color.setRGB(0.78 * hg, 0.5 * hg, 0.25 * hg);
    doorPivot.rotation.y = post ? lerp(0.2, 2.0, easeOut(prog(t, T.DROP, T.DROP + 0.4))) : 0.2;
    const sb = w; for (const b of STRING) b.material.color.setRGB(lerp(0.23, 1.0, sb), lerp(0.19, 0.78, sb), lerp(0.16, 0.45, sb));
    scene.fog = new THREE.FogExp2(col('#141a28').lerp(col('#3a2a20'), w), 0.024);
    renderer.toneMappingExposure = 1.05 + 0.1 * w;
  }
  PL[0].m.visible = PL[1].m.visible = true;
  dustPts.visible = sh >= 2; goldPts.visible = sh === 3 && t >= T.DROP;
}

// ------------------------------------------------------------------ partículas
function dustAt(t, sh) {
  const a = dustPts.geometry.attributes.position, c = dustPts.geometry.attributes.color;
  const ox = sh === 2 ? OXC : OXR, w = WARM(t);
  for (let i = 0; i < DUST_N; i++) {
    const s = DUS[i], x = ox - 3.0 + s.a * 6.5, z = -2.0 + s.b * 5.0, y = 0.1 + ((s.c * 2.6 + t * (0.03 + 0.05 * s.d)) % 2.6);
    a.setXYZ(i, x + Math.sin(t * 0.4 + s.e * 9) * 0.1, y, z);
    const v = (0.08 + 0.12 * s.e) * (sh === 2 ? 0.8 : 1);
    const warm = sh === 2 ? 0.8 : w;
    c.setXYZ(i, v * lerp(0.62, 1.0, warm), v * 0.74, v * lerp(1.0, 0.36, warm));
  }
  a.needsUpdate = true; c.needsUpdate = true;
}
function goldAt(t, kp) {
  const a = goldPts.geometry.attributes.position, c = goldPts.geometry.attributes.color;
  const dc = V3(OXR + (DOOR.x0 + DOOR.x1) / 2, 0, RZ0), age = t - T.DROP;
  for (let i = 0; i < GOLD_N; i++) {
    const s = GDS[i];
    let x, y, z, v;
    if (i < GOLD_N * 0.45) {                                       // chorro que entra por la puerta
      const life = 2.2, ph = (s.a * life + age) % life, u = ph / life;
      x = dc.x + (s.b - 0.5) * 0.9 + (s.c - 0.6) * 1.6 * u; z = dc.z + 0.05 + 3.2 * u * (0.5 + 0.5 * s.d); y = 0.15 + s.e * 1.9 + 0.2 * Math.sin(t + s.a * 9);
      v = (0.2 + 0.35 * s.e) * Math.sin(Math.PI * u) * (age < 0.5 ? smooth(age / 0.5) : 1) * (1 - 0.6 * smooth(prog(t, 13, 16)));
    } else {                                                        // polvo dorado que flota por el cuarto
      x = OXR - 2.6 + s.a * 5.0 + Math.sin(t * 0.5 + s.e * 7) * 0.15; y = 0.1 + ((s.b * 2.5 + t * (0.04 + 0.06 * s.c)) % 2.5); z = -2.0 + s.d * 3.8;
      v = (0.1 + 0.22 * s.e) * (0.7 + 0.3 * Math.sin(t * 2 + s.a * 20)) * (0.25 + 0.75 * smooth(prog(t, EV.gold - 0.5, EV.gold + 2))) * (1 + 0.5 * kp);
    }
    a.setXYZ(i, x, y, z); c.setXYZ(i, v, v * 0.72, v * 0.34);
  }
  a.needsUpdate = true; c.needsUpdate = true;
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
  const rg = ctx.createRadialGradient(W / 2, H * 0.52, H * 0.3, W / 2, H * 0.52, H * 0.78);
  rg.addColorStop(0, `rgba(${rgb},0)`); rg.addColorStop(1, `rgba(${rgb},${a})`);
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
}
function grade(rgb) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(${rgb.map(Math.round).join(',')})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
function lampCone(x, yTop, yBot, wTop, wBot, a, rgb = '255,190,110') {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, yTop, 0, yBot); g.addColorStop(0, `rgba(${rgb},${0.22 * a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - wTop, yTop); ctx.lineTo(x + wTop, yTop); ctx.lineTo(x + wBot, yBot); ctx.lineTo(x - wBot, yBot); ctx.closePath(); ctx.fill(); ctx.restore();
}
function reflStreak(x, y, len, w, a, rgb) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, y, 0, y + len); g.addColorStop(0, `rgba(${rgb},${0.35 * a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; for (let i = 0; i < 4; i++) ctx.fillRect(x - w / 2 + Math.sin(i * 7.3) * w * 0.2, y + i * 6, w * (1 - i * 0.18), len * (1 - i * 0.15)); ctx.restore();
}
function rainLayer(t, amt, near = 1) {
  if (amt <= 0.01) return;
  ctx.save();
  const layers = [[420, 1.0, 26, 1.4, 0.32, 2900], [170, 1.6, 48, 2.4, 0.45, 2300], [26 * near, 2.6, 110, 5, 0.32, 1700]];
  layers.forEach(([n, spd, len, lw, al, vy], li) => {
    const r = mulberry32(900 + li);
    ctx.strokeStyle = `rgba(190,210,245,${al * amt})`; ctx.lineWidth = lw; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x0 = r() * (W + 200) - 100, ph = r(), y = ((ph * (H + 300) + t * vy) % (H + 300)) - 150, x = x0 + (y / H) * 60;
      if (li < 2 && UMB && x > UMB.x0 && x < UMB.x1 && y > UMB.y0 && y < UMB.y1 + 700) continue;
      ctx.moveTo(x, y); ctx.lineTo(x + len * 0.12, y + len);
    }
    ctx.stroke();
  });
  ctx.restore();
}
function splashes(t, pts, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.strokeStyle = `rgba(200,220,255,${0.5 * a})`; ctx.lineWidth = 1.6;
  pts.forEach((p, i) => {
    const ph = ((t * 2.2 + i * 0.37) % 1), r = 4 + 26 * ph;
    ctx.globalAlpha = (1 - ph) * a; ctx.beginPath(); ctx.ellipse(p[0], p[1], r, r * 0.25, 0, 0, Math.PI * 2); ctx.stroke();
  });
  ctx.restore();
}
function steam(x, y, t, a, s = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = `rgba(255,236,210,${0.12 * a})`; ctx.lineWidth = 7 * s; ctx.beginPath();
    for (let k = 0; k <= 12; k++) { const u = k / 12, yy = y - u * 90 * s, xx = x + (i - 1) * 9 * s + Math.sin(u * 5 + t * 2.2 + i * 2) * 10 * s * u; k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
    ctx.stroke();
  }
  ctx.restore();
}
function doorBeam(t, a) {
  if (a <= 0.01) return;
  const d0 = OXR + DOOR.x0, d1 = OXR + DOOR.x1;
  const q = [S(V3(d0, 0.01, RZ0)), S(V3(d1, 0.01, RZ0)), S(V3(d1 + 0.7, 0.01, RZ0 + 3.4)), S(V3(d0 - 1.3, 0.01, RZ0 + 3.4))];
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(q[0][0], q[0][1], (q[2][0] + q[3][0]) / 2, (q[2][1] + q[3][1]) / 2);
  g.addColorStop(0, `rgba(255,196,110,${0.42 * a})`); g.addColorStop(1, 'rgba(255,160,70,0)');
  ctx.fillStyle = g; ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill();
  // rayos volumétricos desde el marco
  const top = S(V3((d0 + d1) / 2, DOOR.h * 0.85, RZ0 - 0.4)), r = mulberry32(55);
  for (let i = 0; i < 10; i++) {
    const tx = lerp(q[3][0], q[2][0], r()), ty = lerp(q[3][1], q[2][1], 0.5) + (r() - 0.5) * 200, wd = 30 + 60 * r(), op = (0.06 + 0.06 * r()) * (0.8 + 0.2 * Math.sin(t * 0.9 + i));
    const gg = ctx.createLinearGradient(top[0], top[1], tx, ty); gg.addColorStop(0, `rgba(255,206,130,${op * a})`); gg.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(top[0] - 20, top[1]); ctx.lineTo(top[0] + 20, top[1]); ctx.lineTo(tx + wd, ty); ctx.lineTo(tx - wd, ty); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LABEL_BOXES = [];
// ---- HUD: dos contadores arriba, toda la pieza
function countAt(t) {
  const c = EV.counts; let v = c[0];
  EV.ticks.forEach((tk, i) => { if (t >= tk) v = Math.round(lerp(c[i], c[i + 1], easeOut(prog(t, tk, tk + 0.35)))); });
  return v;
}
function hudPill(txt, x, y, align, rgb, a, pop, flash, scaleY = 1, check = 0) {
  ctx.save(); ctx.font = `800 34px ${FONT}`; ctx.letterSpacing = '2px';
  const tw = ctx.measureText(txt).width, pw = tw + 48 + (check > 0 ? 0 : 0), ph = 62;
  const cx = align === 'left' ? Math.max(SAFE.left + pw / 2, x + pw / 2) : Math.min(W - SAFE.right - pw / 2, x - pw / 2), cy = y;
  LABEL_BOXES.push({ txt, x0: cx - pw / 2, x1: cx + pw / 2, y0: cy - ph / 2, y1: cy + ph / 2 });
  ctx.translate(cx, cy); ctx.scale(1 + 0.08 * pop, (1 + 0.08 * pop) * scaleY);
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(6,6,10,0.8)'; rrect(ctx, -pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
  ctx.shadowColor = `rgba(${rgb},${0.6 + 0.4 * flash})`; ctx.shadowBlur = 8 + 26 * flash;
  ctx.strokeStyle = `rgba(${rgb},${0.75 + 0.25 * flash})`; ctx.lineWidth = 3 + 2 * flash; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowBlur = 10 + 16 * flash;
  ctx.fillStyle = `rgb(${rgb})`; ctx.fillText(txt, 0, 2);
  if (flash > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * flash * 0.5; ctx.fillStyle = `rgb(${rgb})`; rrect(ctx, -pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill(); }
  ctx.restore();
  if (check > 0.01) {                                              // marca de verificación que salta en cada incremento
    ctx.save(); ctx.globalAlpha = a * Math.min(1, check * 1.4); ctx.font = `900 34px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.shadowColor = `rgba(${rgb},0.9)`; ctx.shadowBlur = 12; ctx.fillStyle = `rgb(${rgb})`;
    ctx.fillText('✓', cx + pw / 2 + 10, cy - 8 * (1 - check)); ctx.restore();
  }
}
function drawHUD(t) {
  const y = SAFE.top + 40;
  const tk = EV.ticks.map((x) => (t >= x && t < x + 0.9 ? Math.exp(-(t - x) / 0.18) : 0)), pop = Math.max(...tk);
  const chk = Math.max(...EV.ticks.map((x) => (t >= x && t < x + 0.9 ? Math.sin(Math.PI * prog(t, x, x + 0.9)) : 0)));
  hudPill(`AYUDÓ: x${countAt(t)}`, SAFE.left, y, 'left', '214,166,96', 1, pop, pop * 0.7, 1, chk);
  const flipU = prog(t, T.DROP, T.DROP + 0.26), sy = t >= T.DROP && flipU < 1 ? Math.abs(Math.cos(Math.PI * flipU)) : 1;
  const on = t >= T.DROP + 0.13;
  const fl = t >= T.DROP ? Math.exp(-(t - T.DROP) / 0.35) : 0;
  hudPill(`¿ESTÁS BIEN?: x${on ? 1 : 0}`, W - SAFE.right, y, 'right', on ? '255,206,120' : '150,166,188', 1, fl, on ? 0.35 + fl : 0, Math.max(0.06, sy));
}
// onomatopeya de los golpes en la puerta
function knockText(t) {
  EV.knock.forEach((k, i) => {
    if (t < k || t > k + 0.9 || t >= T.DROP) return;
    const u = prog(t, k, k + 0.9), a = Math.min(1, (t - k) / 0.05) * (1 - smooth(prog(t, k + 0.45, k + 0.9)));
    ctx.save(); ctx.translate(W - SAFE.right - 110 - 60 * i, 560 + 100 * i - 30 * u); ctx.rotate(-0.08 + 0.06 * i); ctx.scale(1 + 0.25 * Math.exp(-(t - k) / 0.08), 1 + 0.25 * Math.exp(-(t - k) / 0.08));
    ctx.globalAlpha = a; ctx.font = `900 64px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(8,4,2,0.9)'; ctx.strokeText(i ? 'TOC.' : 'TOC,', 0, 0);
    ctx.shadowColor = 'rgba(255,180,90,0.8)'; ctx.shadowBlur = 16; ctx.fillStyle = '#ffd9a0'; ctx.fillText(i ? 'TOC.' : 'TOC,', 0, 0);
    ctx.restore();
  });
}

// ------------------------------------------------------------------ pasadas
const coldRim = { col: 'rgba(165,212,255,0.95)', dx: -1.5, dy: -1.6, wid: 1.8, blur: 4, a: 1 };
const goldRim = (dx) => ({ col: 'rgba(255,208,130,0.95)', dx, dy: -1.4, wid: 2.0, blur: 7, a: 1 });
const lampRim = (dx) => ({ col: 'rgba(255,196,120,0.9)', dx, dy: -1.6, wid: 1.8, blur: 5, a: 1 });
const HERO = { color: '#f1e6d1', back: '#c2b49c', ink: '#120904' };
const FRIEND = [{ color: '#d6d0c6', back: '#9e968a', ink: '#100c0a' }, { color: '#cfd6dc', back: '#98a2ac', ink: '#0c0e12' }, { color: '#dcd2c8', back: '#a49a90', ink: '#120c08' }];
const VIS = { color: '#ffe2a6', back: '#d8a860', ink: '#3a1e06', glow: 'rgba(255,190,90,0.95)', weight: 1.0 };
let showSafe = false;
window.renderFrame = function (frame) {
  const t = frame / FPS;
  const tq = Math.floor(t * AFPS + 1e-6) / AFPS;
  const fr = Math.floor(t * AFPS);
  const kp = beatPulse(t), post = t >= T.DROP, sh = shotOf(t);
  LABEL_BOXES.length = 0; UMB = null;
  setShot(sh, t);
  applyCam(camAt(t), t);
  const dark = crackDark(t), cf = crackFlash(t);
  const heroG = goldAmt(t) * (1 + 0.25 * kp);
  // ---- personajes
  let A, B, JA = null, JB = null;
  if (sh === 0) {
    [A, B] = street1(tq);
    const lampSide = S(V3(OXS + LAMPS_S[0], 3.6, 1.45))[0] < S(A.anchor)[0] ? -1.6 : 1.6;
    JA = drawActor(PL[0], { ...A, dark }, fr, 1, { ...HERO, rim: lampRim(lampSide), glow: 'rgba(255,180,90,0.3)', post: face({ eye: 1, smile: -0.4 }) });
    JB = drawActor(PL[1], B, fr, 11, { ...FRIEND[0], rim: lampRim(lampSide), glow: 'rgba(255,180,90,0.25)', post: face({ eye: 1, smile: B.smile, ink: FRIEND[0].ink }) });
  } else if (sh === 1) {
    [A, B] = rain2(tq);
    const umb = (on) => (on ? (J, k, f) => drawUmbrella(J, k, f) : null);
    const pA = face({ eye: 1, smile: -0.5, post: (J, k, f) => { if (A.umbrella) drawUmbrella(J, k, f); drawDrips(J, k, f, A.wet, t); } });
    const pB = face({ eye: 1, smile: B.smile, ink: FRIEND[1].ink, post: (J, k, f) => { if (B.umbrella) drawUmbrella(J, k, f); drawDrips(J, k, f, B.wet, t); } });
    JA = drawActor(PL[0], { ...A, dark }, fr, 1, { ...HERO, color: A.wet > 0.5 ? '#dfe2e6' : HERO.color, rim: coldRim, glow: 'rgba(140,180,255,0.35)', post: pA });
    JB = drawActor(PL[1], B, fr, 21, { ...FRIEND[1], rim: coldRim, glow: 'rgba(140,180,255,0.3)', post: pB });
    void umb;
  } else if (sh === 2) {
    [A, B] = cafe3(tq);
    JA = drawActor(PL[0], { ...A, dark }, fr, 1, { ...HERO, rim: lampRim(1.4), glow: 'rgba(255,180,90,0.3)', post: face({ eye: 1, smile: tq > EV.leave3 ? -0.6 : 0.1 }) });
    JB = drawActor(PL[1], B, fr, 31, { ...FRIEND[2], rim: lampRim(-1.4), glow: 'rgba(255,180,90,0.25)', post: face({ eye: 1, smile: tq < EV.leave3 ? -0.3 + 0.5 * Math.sin(tq * 6) : 0.2, ink: FRIEND[2].ink }) });
    CUPS[0].position.set(OXC - 0.2, TBL.top, 0.02); CUPS[1].position.set(OXC + 0.21, TBL.top, 0.04);
  } else {
    A = heroRoom(tq); B = visRoom(tq);
    const doorSide = 1.6, smileH = smooth(prog(t, EV.gold + 0.4, EV.gold + 1.4));
    JA = drawActor(PL[0], { ...A, dark: dark * (1 - smooth(prog(t, EV.gold, EV.gold + 1))) + 0.0, g: heroG }, fr, 1,
      { ...HERO, rim: post ? goldRim(doorSide) : coldRim, glow: post ? 'rgba(255,190,100,0.45)' : 'rgba(140,180,255,0.3)', post: face({ eye: 1, smile: lerp(-0.6, 0.85, smileH) }) });
    // mano en el hombro: objetivo = hombro del chico (de su lienzo al mundo)
    if (JA && t >= EV.sit - 0.3) {
      const hr = SEG.head * JA.k0, sp = plWorld(PL[0], [JA.sh[0] - 0.35 * hr, JA.sh[1] - 0.15 * hr]);
      B.ik.push({ side: 'r', target: sp, amt: handAmt(tq) });
    }
    if (B.alpha === undefined || B.alpha > 0.01) JB = drawActor(PL[1], { ...B, g: 0 }, fr, 41, { ...VIS, rim: goldRim(-1.4), post: face({ eye: 1, smile: 0.7, ink: VIS.ink }) });
    else drawActor(PL[1], { ...B, alpha: 0 }, fr, 41, VIS);
  }
  if (sh >= 2) dustAt(t, sh);
  if (sh === 3 && post) goldAt(t, kp);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
  renderer.render(scene, camera);
  // ================= composición 2D
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glCanvas, 0, 0);
  if (sh <= 1) {
    const rainA = sh === 1 ? 1 : 0;
    for (const lx of LAMPS_S) {
      const b = S(V3(OXS + lx, 3.77, 1.5)); if (b[2] > 1 || b[0] < -300 || b[0] > W + 300) continue;
      const g0 = S(V3(OXS + lx, SIDE_Y, 1.3));
      halo(b[0], b[1], 120, '255,200,130', 0.55); halo(b[0], b[1], 40, '255,240,210', 0.8);
      lampCone(b[0], b[1] + 8, g0[1], 26, 240, 0.6 + 1.2 * rainA);
      reflStreak(b[0], g0[1] + 10, 260 + 160 * rainA, 40, 0.6 + 0.8 * rainA, '255,190,120');
    }
    if (sh === 0) { const s = S(V3(OXS + 2.1, 1.4, -1.6)); halo(s[0], s[1], 380, '255,180,100', 0.16); }
    else {
      const s = S(V3(OXS + 15.05, 1.35, -0.62)); halo(s[0], s[1], 300, '255,190,140', 0.2);
      const r = mulberry32(5), pts = []; for (let i = 0; i < 18; i++) pts.push(S(V3(OXS + 12.2 + r() * 2.8, SIDE_Y + 0.003, -0.6 + r() * 1.5)));
      for (let i = 0; i < 10; i++) pts.push(S(V3(OXS + 12.2 + r() * 2.8, 0.003, 1.3 + r() * 1.2)));
      splashes(t, pts.map((p) => [p[0], p[1]]), 0.9);
    }
    const refl = sh === 0 ? [[2.1, 1.3, -1.6, '255,190,110', 150], [-1.5, 2.6, -1.75, '80,255,150', 60], [0.2, 1.9, -1.6, '255,190,110', 50]] : [[15.05, 1.35, -0.62, '255,190,140', 70], [13.9, 2.0, -1.1, '150,180,230', 120]];
    for (const [x, y, z, rgb, w0] of refl) { const c = S(V3(OXS + x, 0, 1.2)), m = S(V3(OXS + x, -y, z)); if (c[2] < 1) reflStreak(m[0], c[1] + 4, Math.max(120, m[1] - c[1]) * 1.3, w0, 0.9, rgb); }
    { const r = mulberry32(sh + 3); ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) { const x = (r() * W + t * (40 + 60 * r()) * (r() < 0.5 ? 1 : -1) + W) % W, y = H - 120 - r() * 300, rr = 50 + 90 * r(), cc = r() < 0.6 ? '255,170,90' : '255,70,60';
        const g = ctx.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, `rgba(${cc},0.12)`); g.addColorStop(0.75, `rgba(${cc},0.08)`); g.addColorStop(1, `rgba(${cc},0)`); ctx.fillStyle = g; ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
      ctx.restore(); }
    grade(sh === 0 ? [196, 208, 238] : [176, 194, 232]);
    if (sh === 1) rainLayer(t, smooth(prog(t, 1.95, 2.15)), 1);
  } else if (sh === 2) {
    const pd = S(V3(OXC - 0.15, 1.83, 0)); halo(pd[0], pd[1], 260, '255,190,120', 0.35); halo(pd[0], pd[1], 60, '255,236,200', 0.7);
    const pb = S(V3(OXC + 2.35, 1.83, -1.0)); halo(pb[0], pb[1], 160, '255,180,110', 0.25);
    const wn = S(V3(OXC, 1.6, -1.75)); halo(wn[0], wn[1], 500, '120,150,220', 0.1);
    for (const [i, cp] of CUPS.entries()) { const s = S(cp.position.clone().add(V3(0, 0.09, 0))); if (!(i === 1 && t > 5.3)) steam(s[0], s[1], t, 0.9 - 0.6 * (i === 0 ? smooth(prog(t, 5.3, 6)) : 0), 1); }
    grade([226, 208, 192]);
  } else {
    const wn = S(V3(OXR + 0.25, 1.62, RZ0)); if (wn[2] < 1) halo(wn[0], wn[1], 300, '150,190,255', 0.14 * (1 - 0.6 * WARM(t)));
    const knock = smooth(prog(t, EV.knock[0] - 0.05, EV.knock[0] + 0.1)), open = post ? easeOut(prog(t, T.DROP, T.DROP + 0.6)) : 0;
    const dl = S(V3(OXR + (DOOR.x0 + DOOR.x1) / 2, 0.02, RZ0 + 0.02));
    if (!post && knock > 0.01 && dl[2] < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, dl[1] - 10, 0, dl[1] + 40); g.addColorStop(0, `rgba(255,196,110,${0.55 * knock})`); g.addColorStop(1, 'rgba(255,160,80,0)'); ctx.fillStyle = g; ctx.fillRect(dl[0] - 160, dl[1] - 6, 320, 46); ctx.restore(); }
    doorBeam(t, open * (1 - 0.3 * smooth(prog(t, 13, 16))));
    const dc = S(DOOR_C.clone().add(V3(0, 0.1, -0.3))); if (post && dc[2] < 1) halo(dc[0], dc[1], 420, '255,190,110', 0.35 * open);
    if (JB && B.anchor) { const c = S(B.anchor.clone().add(V3(0, 0.9, 0))); halo(c[0], c[1], 300, '255,196,110', 0.28 * (B.alpha ?? 1)); }
    if (heroG > 0.05) { const c = S(HERO_CHEST); halo(c[0], c[1], 150 + 100 * heroG, '255,190,100', 0.22 * heroG); }
    const w = WARM(t);
    for (const b of STRING) { const s = S(b.position); if (w > 0.02 && s[2] < 1) halo(s[0], s[1], 40, '255,200,120', 0.5 * w); }
    const ls = S(V3(OXR - 2.36, 0.92, -1.95)); if (w > 0.02 && ls[2] < 1) halo(ls[0], ls[1], 260, '255,180,100', 0.35 * w);
    const g0 = post ? 0.25 * open + 0.75 * w : 0;
    grade([lerp(170, 255, g0), lerp(190, 226, g0), lerp(240, 194, g0)]);
    const df = post ? Math.exp(-(t - T.DROP) / 0.35) : 0;
    if (df > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,200,120,${0.3 * df})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    if (t >= EV.gap[0] && !post) { const a = 0.35 * smooth(prog(t, EV.gap[0], EV.gap[0] + 0.1)); ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(0, 0, W, H); }
  }
  // destello de la grieta nueva en el pecho
  if (cf > 0.01 && JA) { const c = S(sh === 2 ? A.hip.clone().add(V3(0, 0.4, 0)) : (A.anchor || A.hip).clone().add(V3(0, 1.15, 0))); halo(c[0], c[1], 90, '200,220,255', 0.5 * cf); }
  vignette(sh === 3 && post ? 0.45 : 0.62);
  // corte de montaje: parpadeo de tinta
  for (const tb of [2.0, 4.0, 6.0]) { const d = Math.abs(t - tb); if (d < 0.07) { ctx.fillStyle = `rgba(0,0,0,${0.85 * (1 - d / 0.07)})`; ctx.fillRect(0, 0, W, H); } }
  knockText(t);
  // ---- HUD y textos finales (degradado oscuro detrás: regla 2)
  drawHUD(t);
  const band = (y0, y1, a) => { if (a <= 0) return; const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.2, `rgba(5,3,3,${0.7 * a})`); g.addColorStop(0.8, `rgba(5,3,3,${0.7 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
  const a1 = smooth(prog(t, SH.txt1, SH.txt1 + 0.14)), a2 = smooth(prog(t, SH.txt2, SH.txt2 + 0.14));
  const pop = (t0) => (t >= t0 ? Math.exp(-(t - t0) / 0.12) : 0);
  band(300, 640, Math.max(a1, a2));
  caption('NO NECESITAS QUE', 378, a1, '#fff1d6', 60, pop(SH.txt1));
  caption('TODOS PREGUNTEN.', 448, a1, '#fff1d6', 60, pop(SH.txt1));
  caption('BASTA CON UNO', 530, a2, '#ffcf73', 64, pop(SH.txt2));
  caption('QUE SÍ SE QUEDE.', 604, a2, '#ffcf73', 64, pop(SH.txt2));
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
  return { SH: { drop: SH.drop } };
};
window.__ready = true;
