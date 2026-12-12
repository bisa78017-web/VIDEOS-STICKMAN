"""QC del S8 E05 sobre el MP4 final: ffprobe, voz a -14 LUFS, música por debajo de la voz (ducking), SFX y hoja de
contacto de 12 fotogramas. Los stems (voz / música / SFX) los deja audio.py en build/."""
import json
import os
import subprocess

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BUILD = os.path.join(HERE, 'build')
MP4 = os.path.join(ROOT, 'output', 's8_e09_nadie_piensa_en_ti_es.mp4')
SHEET = os.path.join(ROOT, 'output', 'preview_s8_e09_es.jpg')
TIMES = [1.5, 5.0, 7.0, 10.5, 15.5, 21.5, 26.0, 30.0, 36.9, 40.5, 45.0, 51.0, 53.6, 54.4, 62.0, 72.8, 75.8, 76.6, 80.0, 83.2]
SR = 48000


def probe():
    r = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', MP4], capture_output=True, text=True).stdout)
    v = next(s for s in r['streams'] if s['codec_type'] == 'video')
    a = next(s for s in r['streams'] if s['codec_type'] == 'audio')
    dur = float(r['format']['duration'])
    print(f"video {v['codec_name']} {v['width']}x{v['height']} {v['pix_fmt']} {v['r_frame_rate']} fps | audio {a['codec_name']} {int(a['bit_rate']) // 1000} kbps {a['sample_rate']} Hz | duración {dur:.3f} s")
    assert v['codec_name'] == 'h264' and v['pix_fmt'] == 'yuv420p' and (v['width'], v['height']) == (1080, 1920)
    assert a['codec_name'] == 'aac' and abs(dur - 83.5) < 0.05


def lufs(path):
    s = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    s = s[s.rindex('Summary:'):]
    return float(s.split('I:')[1].split('LUFS')[0]), float(s.split('Peak:')[1].split('dBFS')[0])


def mono(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64).mean(axis=1)


def mix_check():
    tl = json.load(open(os.path.join(BUILD, 'timeline.json')))
    mix_l, mix_p = lufs(MP4)
    voz_l, _ = lufs(os.path.join(BUILD, 'stem_voz.wav'))
    v, m = mono(os.path.join(BUILD, 'stem_voz.wav')), mono(os.path.join(BUILD, 'stem_musica.wav'))
    R = lambda x, a, b: 20 * np.log10(np.sqrt(np.mean(x[int(a * SR):int(b * SR)] ** 2)) + 1e-12)
    rows = [(a, R(v, a, b), R(m, a, b)) for a, b in tl['spans'] if b - a > 0.45]
    gap = [vv - mm for _, vv, mm in rows]
    print(f'MP4: {mix_l} LUFS integrados, pico {mix_p} dBFS | voz (stem): {voz_l} LUFS')
    print('voz / música por frase (dB):', '  '.join(f'{a:.1f}s {vv:.1f}/{mm:.1f}' for a, vv, mm in rows))
    print(f'la voz queda {min(gap):.1f}..{max(gap):.1f} dB por encima de la música | música bajo la voz {min(r[2] for r in rows):.1f}..{max(r[2] for r in rows):.1f} dB '
          f'| pausas {tl["music_pauses"]} | último segundo {tl["music_end"]} dB')
    print('SFX:', ' | '.join(f"{k} {d['t']} s {d['db']} dB" for k, d in tl['sfx'].items()))
    sfx = mono(os.path.join(BUILD, 'stem_sfx.wav'))
    hits = []
    KEYS = ('noacu', 'drop', 'puerta', 'final')  # golpe seco de NO TE ACUERDAS., el DROP, la puerta metálica que se abre, golpe final
    for k in KEYS:
        t0 = tl['ev'][k]; seg = np.abs(sfx[int((t0 - 0.6) * SR):int((t0 + 0.6) * SR)])
        hits.append(t0 - 0.6 + int(np.argmax(seg)) / SR)
    print('SFX clave (pico):', ' / '.join(f'{k} {h:.2f} s' for k, h in zip(KEYS, hits)), '| eventos:', ' / '.join(str(tl['ev'][k]) for k in KEYS))
    assert abs(voz_l + 14.0) <= 0.5 and min(gap) >= 7.5 and mix_p <= -0.8
    assert all(abs(h - tl['ev'][k]) < 0.6 for h, k in zip(hits, KEYS))
    print('mezcla narrada sobre el MP4: OK')


def sheet():
    tiles = os.path.join(BUILD, 'qc_tiles')
    os.makedirs(tiles, exist_ok=True)
    for i, t in enumerate(TIMES):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', MP4, '-frames:v', '1', '-vf',
                        f"scale=360:640,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='{t:.1f}s':x=8:y=8:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6",
                        os.path.join(tiles, f'{i:02d}.png')], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(tiles, '%02d.png'), '-vf', 'tile=6x2:padding=4', '-frames:v', '1', '-q:v', '3', SHEET], check=True)
    print('hoja de contacto ->', os.path.relpath(SHEET, ROOT))


if __name__ == '__main__':
    probe()
    mix_check()
    sheet()
