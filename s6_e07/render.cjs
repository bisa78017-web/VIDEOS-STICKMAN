// Render cuadro a cuadro: Chromium headless (Playwright) -> JPEG -> FFmpeg (H.264 + AAC).
//   node render.cjs                       video completo -> ../output/s6_e07_muy_viejo_envejeces_igual_es.mp4
//   node render.cjs --stills 1,8,13.5     PNGs sueltos en build/stills/ (para revisar rápido)
//   node render.cjs --safe ...            dibuja la guía de zonas seguras de TikTok
//   node render.cjs --workers 3           cuántos Chromium en paralelo (por defecto 3)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const { chromium } = require('playwright');

const HERE = __dirname;
const ROOT = path.dirname(HERE);
const BUILD = path.join(HERE, 'build');
const OUT_DIR = path.join(ROOT, 'output');
const OUT = path.join(OUT_DIR, 's6_e07_muy_viejo_envejeces_igual_es.mp4');

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i < 0 ? def : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      const p = path.join(HERE, decodeURIComponent(req.url.split('?')[0]));
      if (!p.startsWith(HERE) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}

async function openPage(browser, port, tl) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('console', (m) => { if (m.type() === 'error') console.error('[page]', m.text()); });
  page.on('pageerror', (e) => console.error('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${port}/scene.html`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  const info = await page.evaluate(([t, s]) => window.setup(t, { safe: s }), [tl, !!opt('safe', false)]);
  return { page, info };
}

async function grab(page, frame, type = 'jpeg') {
  await page.evaluate((f) => window.renderFrame(f), frame);
  return page.screenshot({ type, quality: type === 'jpeg' ? 95 : undefined, clip: { x: 0, y: 0, width: 1080, height: 1920 } });
}

async function main() {
  const tlPath = path.join(BUILD, 'timeline.json');
  if (!fs.existsSync(tlPath)) execFileSync('python3', [path.join(HERE, 'audio.py')], { stdio: 'inherit' });
  const tl = JSON.parse(fs.readFileSync(tlPath, 'utf8'));
  const srv = await serve();
  const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

  try {
    const stills = opt('stills', null);
    if (stills) {
      const dir = path.join(BUILD, 'stills'); fs.mkdirSync(dir, { recursive: true });
      const { page, info } = await openPage(browser, port, tl);
      console.log('escena:', info);
      for (const s of String(stills).split(',')) {
        const t0 = Date.now();
        const buf = await grab(page, Math.round(parseFloat(s) * tl.fps), 'png');
        fs.writeFileSync(path.join(dir, `t${parseFloat(s).toFixed(1).padStart(4, '0')}.png`), buf);
        console.log(`still ${s}s (${Date.now() - t0} ms)`);
      }
      return;
    }

    const total = Math.round(tl.duration * tl.fps);
    const workers = parseInt(opt('workers', 3), 10);
    const segDir = path.join(BUILD, 'segments'); fs.mkdirSync(segDir, { recursive: true });
    const per = Math.ceil(total / workers);
    const t0 = Date.now();
    let done = 0;
    const segs = [];
    await Promise.all(Array.from({ length: workers }, async (_, w) => {
      const a = w * per, b = Math.min(total, a + per);
      if (a >= b) return;
      const seg = path.join(segDir, `seg_${w}.mkv`); segs[w] = seg;
      const { page } = await openPage(browser, port, tl);
      // intermedio casi sin pérdida; el grano fílmico se aplica al final
      const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(tl.fps), '-c:v', 'mjpeg', '-i', '-',
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '10', '-pix_fmt', 'yuv444p', seg], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let f = a; f < b; f++) {
        const buf = await grab(page, f);
        if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
        done++;
        if (done % 30 === 0) {
          const el = (Date.now() - t0) / 1000;
          process.stdout.write(`\r${done}/${total} cuadros  ${el.toFixed(0)}s  (~${(el / done * (total - done)).toFixed(0)}s restantes)   `);
        }
      }
      ff.stdin.end();
      await new Promise((r) => ff.on('close', r));
      await page.close();
    }));
    console.log(`\nrender: ${((Date.now() - t0) / 1000).toFixed(0)}s`);

    // unir segmentos + grano fílmico + audio
    const list = path.join(segDir, 'list.txt');
    fs.writeFileSync(list, segs.filter(Boolean).map((s) => `file '${s}'`).join('\n'));
    fs.mkdirSync(OUT_DIR, { recursive: true });
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-i', path.join(BUILD, 'audio_final.wav'),
      '-map', '0:v', '-map', '1:a',
      '-vf', 'noise=c0s=7:c0f=t+u,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-maxrate', '10.5M', '-bufsize', '21M', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', String(tl.fps),
      '-c:a', 'aac', '-aac_coder', 'twoloop', '-b:a', '192k', '-ar', '48000', '-t', String(tl.duration), '-movflags', '+faststart', OUT], { stdio: 'inherit' });
    console.log('->', OUT);
  } finally {
    await browser.close();
    srv.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
