"""Renderiza la prueba de estilos.

  python3 showcase.py                 # 7 clips + showcase.mp4 con beat en output/
  python3 showcase.py --stills 3.0    # solo un cuadro PNG por escena (rápido, para revisar)
  python3 showcase.py --only 03_focos
  python3 showcase.py --reuse         # solo vuelve a unir los clips existentes
"""
import argparse
import os
import subprocess
import sys
import time

import skia

sys.path.insert(0, os.path.dirname(__file__))
from engine import DARK, H, W, render  # noqa: E402
from scenes import SCENES  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'output', 'prueba_estilos')
BEAT = os.path.join(ROOT, 'beats edit', '12 - discipline - HELLBLADE.mp3')


def still(fn, t, path):
    info = skia.ImageInfo.Make(W, H, skia.kRGBA_8888_ColorType, skia.kPremul_AlphaType)
    surf = skia.Surface.MakeRaster(info)
    c = surf.getCanvas()
    c.clear(DARK)
    fn(c, t, int(t * 30))
    surf.makeImageSnapshot().save(path, skia.kPNG)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stills', type=float)
    ap.add_argument('--only')
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--reuse', action='store_true', help='no re-renderiza clips que ya existen')
    a = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    scenes = [s for s in SCENES if not a.only or s[0] == a.only]
    if a.stills is not None:
        for name, _, fn, _ in scenes:
            still(fn, a.stills, os.path.join(OUT, f'{name}.png'))
            print('still', name)
        return
    clips = []
    for name, _, fn, dur in scenes:
        t0 = time.time()
        path = os.path.join(OUT, f'{name}.mp4')
        if not (a.reuse and os.path.exists(path)):
            render(fn, dur, path, fps=a.fps)
        clips.append(path)
        print(f'{name}: {dur}s en {time.time() - t0:.1f}s')
    if a.only:
        return
    lst = os.path.join(OUT, 'clips.txt')
    with open(lst, 'w') as fh:
        fh.writelines(f"file '{p}'\n" for p in clips)
    total = sum(s[3] for s in scenes)
    out = os.path.join(OUT, 'showcase.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-ss', '20', '-i', BEAT,
                    '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', str(total),
                    '-af', f'afade=t=in:d=0.3,afade=t=out:st={total - 1}:d=1', '-movflags', '+faststart', out],
                   check=True)
    print('->', out)


if __name__ == '__main__':
    main()
