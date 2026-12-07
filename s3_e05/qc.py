"""QC del S3 E05 sobre el MP4 final: ffprobe, curva RMS por segundo (regla 6) y hoja de contacto de 12 fotogramas."""
import json
import os
import subprocess

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
MP4 = os.path.join(ROOT, 'output', 's3_e05_techo_que_no_viste_es.mp4')
SHEET = os.path.join(ROOT, 'output', 'preview_s3_e05_es.jpg')
TIMES = [0.6, 3.5, 6.1, 7.2, 8.4, 9.6, 10.5, 12.5, 15.2, 17.8, 19.4, 23.0]
SR = 48000


def probe():
    r = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', MP4], capture_output=True, text=True).stdout)
    v = next(s for s in r['streams'] if s['codec_type'] == 'video')
    a = next(s for s in r['streams'] if s['codec_type'] == 'audio')
    print(f"video {v['codec_name']} {v['width']}x{v['height']} {v['pix_fmt']} {v['r_frame_rate']} fps | audio {a['codec_name']} {int(a['bit_rate']) // 1000} kbps {a['sample_rate']} Hz | duración {float(r['format']['duration']):.3f} s")
    assert v['codec_name'] == 'h264' and v['pix_fmt'] == 'yuv420p' and (v['width'], v['height']) == (1080, 1920)
    assert a['codec_name'] == 'aac' and abs(float(r['format']['duration']) - 23.9) < 0.05


def rms_curve():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', MP4, '-vn', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64).mean(axis=1)    # mono = (L+R)/2, igual que audio.py
    db = lambda a, b: 20 * np.log10(np.sqrt(np.mean(x[int(a * SR):int(b * SR)] ** 2)) + 1e-12)
    tl = json.load(open(os.path.join(HERE, 'build', 'timeline.json')))
    drop = tl['sh']['drop']
    curve = [round(db(s, min(23.9, s + 1)), 1) for s in range(24)]
    print('RMS por segundo (dB):', '  '.join(f'{s}s:{v}' for s, v in enumerate(curve)))
    intro = db(0, 8.0)
    intro_max = max(curve[:8])
    gap = db(8.5, 9.8)
    jump = db(drop, drop + 1) - gap
    jump_i = db(drop, drop + 1) - intro
    breath = db(17.2, 17.5)
    post = [curve[s] for s in range(11, 24) if s != 17]
    print(f'intro 0-8 s: {intro:.1f} dB (max por segundo {intro_max}) | silencio 8.5-9.8 s: {gap:.1f} dB | drop {drop} s: '
          f'salto +{jump:.1f} dB desde el silencio (+{jump_i:.1f} desde la intro) | micro-respiro 17.2-17.5 s: {breath:.1f} dB | '
          f'post-drop 11-24 s (sin el 17): {min(post)} .. {max(post)} dB')
    assert intro <= -18 and intro_max <= -18 and jump >= 15 and jump_i >= 10 and all(-12.5 <= v <= -10.8 for v in post)
    assert gap <= -24 and breath <= -20, 'silencio o micro-respiro no conservados'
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
