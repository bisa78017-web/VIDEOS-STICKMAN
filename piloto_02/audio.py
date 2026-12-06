"""Piloto 02 (ES) - audio tipo EDIT.

Pista: LOST ASTRONAUT, cortada EXACTAMENTE de 100.0 s a 122.0 s (22 s).
  0.0 - 6.0   intro "sumergida": lowpass suave 650 Hz + latido sutil
  6.0 - 7.9   bajón natural de la canción (aún filtrado) + paso firme (6.6 s) + mano agarrando el micrófono (7.3 s)
  ~7.9        corte limpio (silencio total) hasta el golpe
  8.0 - 22.0  DROP sin filtro. El golpe real del MP3 está en 107.95 s (+31 dB) y el bajo entra en 108.49 s.
Mezcla: la intro queda 20 dB por debajo del drop; total normalizado a -13 LUFS con ganancia lineal (sin limitar),
true peak <= -1 dBTP.

Salidas: build/audio_final.wav y build/timeline.json (golpes de bombo para el beat-sync de la imagen).
"""
import json
import os
import subprocess

import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BUILD = os.path.join(HERE, 'build')
MUSIC = os.path.join(ROOT, 'beats edit', '07 - LOST ASTRONAUT (Slowed) - PINKY SMASH.mp3')

SR = 48000
SRC_START, SRC_END = 100.0, 122.0
DUR = SRC_END - SRC_START          # 22.0
LP_HZ = 650
STEP_T = 6.6
GRAB_T = 7.3
CUT_T = 7.86                       # inicio del silencio limpio
TARGET_LUFS = -13.0
JUMP_DB = 21.5

rng = np.random.default_rng(11)


def t_axis(n):
    return np.arange(n) / SR


def sos(kind, f, order=4):
    return signal.butter(order, f, kind, fs=SR, output='sos')


def place(buf, clip, t0, gain=1.0):
    i = int(round(t0 * SR))
    j = min(len(buf), i + len(clip))
    if i < len(buf):
        buf[i:j] += clip[:j - i] * gain


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(np.square(x))) + 1e-12)


# ------------------------------------------------------------------ SFX

def heart_thump(strength=1.0, dur=0.3):
    n = int(dur * SR)
    t = t_axis(n)
    f = 40 + 30 * np.exp(-t / 0.03)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 - np.exp(-t / 0.004)) * np.exp(-t / 0.07)
    thud = signal.sosfilt(sos('low', 160), rng.standard_normal(n)) * np.exp(-t / 0.02) * 0.5
    return np.tanh((body + thud) * 1.6) / np.tanh(1.6) * strength


def room(x, mix=0.25, decay=0.18):
    n = int(0.7 * SR)
    t = t_axis(n)
    ir = signal.sosfilt(sos('low', 4500), rng.standard_normal(n)) * np.exp(-t / decay)
    ir /= np.sqrt(np.sum(ir ** 2))
    return x + signal.fftconvolve(x, ir)[:len(x)] * mix


def footstep():
    """Paso firme sobre escenario: golpe de talón + suela, seco y claro."""
    n = int(0.45 * SR)
    t = t_axis(n)
    heel = np.sin(2 * np.pi * (55 + 70 * np.exp(-t / 0.018)) * t) * np.exp(-t / 0.05)
    scuff = signal.sosfilt(sos('band', [400, 3500]), rng.standard_normal(n)) * np.exp(-t / 0.025)
    grit = signal.sosfilt(sos('high', 4500), rng.standard_normal(n)) * np.exp(-t / 0.01)
    return room(heel + 0.7 * scuff + 0.2 * grit, 0.3)


def mic_grab():
    """Mano agarrando el micrófono: golpe grave de manipulación (proximidad) + clic plástico + roce."""
    n = int(0.5 * SR)
    t = t_axis(n)
    handling = np.sin(2 * np.pi * (90 + 50 * np.exp(-t / 0.015)) * t) * np.exp(-t / 0.06)
    handling += signal.sosfilt(sos('low', 300), rng.standard_normal(n)) * np.exp(-t / 0.03) * 0.8
    click = signal.sosfilt(sos('band', [1800, 6000]), rng.standard_normal(n)) * np.exp(-t / 0.004) * 0.6
    rub = np.zeros(n)
    k = int(0.05 * SR)
    rub[k:] = signal.sosfilt(sos('band', [700, 2500]), rng.standard_normal(n - k)) * np.exp(-t[:n - k] / 0.06) * 0.25
    return room(handling + click + rub, 0.12)


# ------------------------------------------------------------------ análisis

def load_slice():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(SRC_START), '-t', str(DUR), '-i', MUSIC,
                          '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    n = int(DUR * SR)
    return np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]


def find_hit(mono, lo, hi):
    """Ataque más fuerte (subida de energía) entre lo y hi segundos."""
    hop = int(0.002 * SR)
    seg = mono[int(lo * SR):int(hi * SR)]
    e = np.convolve(seg ** 2, np.ones(hop * 4) / (hop * 4), 'same')[::hop]
    d = np.diff(10 * np.log10(e + 1e-12))
    return lo + (np.argmax(d) + 1) * hop / SR


def detect_kicks(mono, lo, hi):
    """Golpes de bombo: flujo de energía en graves (<120 Hz) con detección de picos."""
    bass = signal.sosfilt(sos('low', 120), mono)
    hop = int(0.01 * SR)
    env = np.sqrt(np.convolve(bass ** 2, np.ones(hop * 3) / (hop * 3), 'same')[::hop])
    flux = np.maximum(0, np.diff(env, prepend=env[0]))
    flux = np.convolve(flux, np.ones(3) / 3, 'same')
    t = np.arange(len(flux)) * hop / SR
    m = (t >= lo) & (t < hi)
    thr = np.percentile(flux[m], 92)
    peaks, props = signal.find_peaks(np.where(m, flux, 0), height=thr, distance=int(0.22 / 0.01))
    if len(peaks) == 0:
        return []
    strength = props['peak_heights'] / props['peak_heights'].max()
    return [dict(t=round(float(t[p]) - 0.01, 3), s=round(float(s), 3)) for p, s in zip(peaks, strength)]


def measure(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    s = r[r.rindex('Summary:'):]
    i = float(s.split('I:')[1].split('LUFS')[0])
    peak = float(s.split('Peak:')[1].split('dBFS')[0])
    return i, peak


def main():
    os.makedirs(BUILD, exist_ok=True)
    music = load_slice()
    mono = music.mean(axis=1)
    n = len(music)

    hit = find_hit(mono, 7.85, 8.1)          # golpe real cerca de 8.0 s (107.95 s del MP3)
    bass_in = find_hit(signal.sosfilt(sos('low', 150), mono), 8.3, 8.7)   # entra el bajo (108.49 s)
    kicks = detect_kicks(mono, 8.0, DUR)

    # intro filtrada (0 -> golpe) y drop limpio (golpe -> final), con un fundido cruzado de 3 ms
    lp = signal.sosfiltfilt(sos('low', LP_HZ, order=2), music, axis=0)   # 12 dB/oct, sin desfase
    hi_i = int(hit * SR)
    xf = int(0.003 * SR)
    w = np.zeros(n)
    w[hi_i:] = 1
    w[hi_i - xf:hi_i] = np.linspace(0, 1, xf)
    intro = lp * (1 - w)[:, None]
    drop = music * w[:, None]
    # salida al final (0.6 s) para que el video cierre limpio
    tail = np.clip((DUR - t_axis(n)) / 0.6, 0, 1)[:, None]
    drop *= tail

    # SFX
    sfx = np.zeros(n)
    beats = []
    tb = 0.35
    while tb < 6.0:
        beats.append(round(tb, 3))
        tb += 60 / (68 + 30 * tb / 6)
    for b in beats:
        place(sfx, heart_thump(0.55 + 0.25 * b / 6), b, 1.0)
        place(sfx, heart_thump(0.4, 0.22), b + 0.27, 1.0)
    place(sfx, footstep(), STEP_T, 1.0)
    place(sfx, mic_grab(), GRAB_T, 1.1)

    # niveles: el drop manda; la intro (música + SFX) queda JUMP_DB por debajo
    drop_rms = rms_db(drop[hi_i:hi_i + int(2.0 * SR)])
    intro_music_rms = rms_db(intro[int(0.0 * SR):int(6.0 * SR)])
    g_music = 10 ** ((drop_rms - JUMP_DB - 2 - intro_music_rms) / 20)   # la música filtrada 2 dB bajo el conjunto
    intro *= g_music
    sfx_rms = rms_db(sfx[:int(6.0 * SR)])
    g_sfx = 10 ** ((drop_rms - JUMP_DB - 5 - sfx_rms) / 20)
    sfx *= g_sfx

    mix = intro + drop + sfx[:, None]
    # corte limpio: silencio total entre CUT_T y el golpe
    ci = int(CUT_T * SR)
    f3 = int(0.004 * SR)
    mix[ci:ci + f3] *= np.linspace(1, 0, f3)[:, None]
    mix[ci + f3:hi_i - xf] = 0

    peak = np.max(np.abs(mix))
    mix *= 0.95 / peak
    raw = os.path.join(BUILD, 'audio_mix_raw.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', raw],
                   input=mix.astype('<f4').tobytes(), check=True)
    # ganancia lineal hacia -13 LUFS, limitada para que el true peak no pase de -1 dBTP
    i0, p0 = measure(raw)
    gain = min(TARGET_LUFS - i0, -1.0 - p0)
    final = os.path.join(BUILD, 'audio_final.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'volume={gain:.2f}dB', '-c:a', 'pcm_s24le', final],
                   check=True)
    i1, p1 = measure(final)

    # salto de energía medido en el archivo final
    raw_f = subprocess.run(['ffmpeg', '-v', 'error', '-i', final, '-ac', '1', '-f', 'f32le', '-'], capture_output=True).stdout
    fm = np.frombuffer(raw_f, np.float32).astype(np.float64)
    pre = rms_db(fm[int(5.0 * SR):int(7.8 * SR)])
    intro_lvl = rms_db(fm[:int(6.0 * SR)])
    post = rms_db(fm[int(8.0 * SR):int(10.0 * SR)])

    tl = dict(duration=DUR, fps=30, anim_fps=12, src=[SRC_START, SRC_END], hit=round(hit, 3), bass_in=round(bass_in, 3),
              step=STEP_T, grab=GRAB_T, cut=CUT_T, heartbeats=beats, kicks=kicks,
              lufs=i1, true_peak=p1, intro_db=round(intro_lvl, 1), pre_drop_db=round(pre, 1), drop_db=round(post, 1))
    with open(os.path.join(BUILD, 'timeline.json'), 'w') as fh:
        json.dump(tl, fh, indent=1)
    print(f'golpe: {hit:.3f}s (MP3 {SRC_START + hit:.3f}s) | bajo: {bass_in:.3f}s | bombos 8-22s: {len(kicks)}')
    print(f'nivel intro {intro_lvl:.1f} dB | antes del drop {pre:.1f} dB | drop {post:.1f} dB '
          f'-> salto {post - intro_lvl:+.1f} dB vs intro')
    print(f'loudness final {i1} LUFS | pico {p1} dBFS')


if __name__ == '__main__':
    main()
