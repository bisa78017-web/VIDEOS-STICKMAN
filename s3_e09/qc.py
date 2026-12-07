"""QC del S3 E09 sobre el MP4 final: ffprobe, curva RMS por segundo (regla 6) y hoja de contacto de 12 fotogramas."""
import json
import os
import subprocess

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
MP4 = os.path.join(ROOT, 'output', 's3_e09_mochila_ajena_es.mp4')
SHEET = os.path.join(ROOT, 'output', 'preview_s3_e09_es.jpg')
TIMES = [0.5, 1.9, 3.6, 5.2, 6.4, 7.1, 7.4, 7.9, 8.6, 11.5, 16.5, 21.0]
SR = 48000


def probe():
    r = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', MP4], capture_output=True, text=True).stdout)
    v = next(s for s in r['streams'] if s['codec_type'] == 'video')
    a = next(s for s in r['streams'] if s['codec_type'] == 'audio')
    print(f"video {v['codec_name']} {v['width']}x{v['height']} {v['pix_fmt']} {v['r_frame_rate']} fps | audio {a['codec_name']} {int(a['bit_rate']) // 1000} kbps {a['sample_rate']} Hz | duración {float(r['format']['duration']):.3f} s")
    assert v['codec_name'] == 'h264' and v['pix_fmt'] == 'yuv420p' and (v['width'], v['height']) == (1080, 1920)
    assert a['codec_name'] == 'aac' and abs(float(r['format']['duration']) - 22.0) < 0.05


def rms_curve():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', MP4, '-vn', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64).mean(axis=1)    # mono = (L+R)/2, igual que audio.py
    db = lambda a, b: 20 * np.log10(np.sqrt(np.mean(x[int(a * SR):int(b * SR)] ** 2)) + 1e-12)
    tl = json.load(open(os.path.join(HERE, 'build', 'timeline.json')))
    drop = tl['sh']['drop']
    curve = [round(db(s, s + 1), 1) for s in range(22)]
    print('RMS por segundo (dB):', '  '.join(f'{s}s:{v}' for s, v in enumerate(curve)))
    intro = db(0, 6.2)
    intro_max = max(curve[:6] + [round(db(6, 6.2), 1)])
    dip = db(6.2, 6.45)
    jump = db(drop, drop + 1) - intro
    jump25 = db(drop, drop + 0.25) - intro
    post = curve[9:21]
    print(f'intro 0-6.2 s: {intro:.1f} dB (max por segundo {intro_max}) | caída 6.2-6.45 s: {dip:.1f} dB | '
          f'drop {drop} s: salto +{jump:.1f} dB en {drop:.2f}-{drop + 1:.2f} s (primeros 0.25 s: +{jump25:.1f}) | post-drop 9-21 s: {min(post)} .. {max(post)} dB')
    assert intro <= -18 and intro_max <= -18 and jump >= 10 and jump25 >= 10 and all(-12.5 <= v <= -10 for v in post)
    assert dip <= -20.3 and dip <= intro - 0.8, 'no hay caída en 6.25 s antes de abrir el filtro'
    print('regla 6 sobre el MP4: OK')


def sheet():
    tiles = os.path.join(HERE, 'build', 'qc_tiles')
    os.makedirs(tiles, exist_ok=True)
    for i, t in enumerate(TIMES):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', MP4, '-frames:v', '1', '-vf',
                        f"scale=360:640,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='{t:.1f}s':x=8:y=8:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6",
                        os.path.join(tiles, f'{i:02d}.png')], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(tiles, '%02d.png'), '-vf', 'tile=6x2:padding=4', '-frames:v', '1', '-q:v', '3', SHEET], check=True)
    print('hoja de contacto ->', os.path.relpath(SHEET, ROOT))


if __name__ == '__main__':
    probe()
    rms_curve()
    sheet()
