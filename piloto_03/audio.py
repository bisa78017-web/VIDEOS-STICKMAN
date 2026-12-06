"""Piloto 03 (ES) - "EL CAMINO PROPIO" - audio tipo EDIT.

Pista: MESMERIZED (Mega Slowed), cortada EXACTAMENTE de 80.0 s a 102.0 s (22 s).
  0.0 - 6.8   música con lowpass suave ~750 Hz (incluye el breakdown natural 83-86.8 s)
              + multitud marchando a ritmo monótono (un paso por pulso) + viento del abismo
  6.8 - golpe silencio casi seco + respiración + pie levantándose sobre el vacío
  golpe-22.0  DROP sin filtro. El golpe real del MP3 está en ~86.98 s (+17 dB natural).
              Piedra/metal sutil cada vez que aparece un bloque bajo su pie.
Mezcla normalizada a -13 LUFS con ganancia lineal (sin limitador), true peak <= -1 dBTP.

Salidas: build/audio_final.wav y build/timeline.json (bombos, pasos/bloques, rejilla de la marcha).
"""
import json
import os
import subprocess

import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BUILD = os.path.join(HERE, 'build')
MUSIC = os.path.join(ROOT, 'beats edit', '04 - MESMERIZED (Mega Slowed) - AKINATA.mp3')

SR = 48000
SRC_START, SRC_END = 80.0, 102.0
DUR = SRC_END - SRC_START          # 22.0
LP_HZ = 750
CUT_T = 6.8                        # silencio casi seco hasta el golpe
TARGET_LUFS = -13.0
INTRO_DB = -19.0                   # nivel del breakdown filtrado respecto al drop

rng = np.random.default_rng(3)


def t_axis(n):
    return np.arange(n) / SR


def sos(kind, f, order=4):
    return signal.butter(order, f, kind, fs=SR, output='sos')


def place(buf, clip, t0, gain=1.0):
    i = int(round(t0 * SR))
    if i < 0:
        clip, i = clip[-i:], 0
    j = min(len(buf), i + len(clip))
    if i < len(buf):
        buf[i:j] += clip[:j - i] * gain


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(np.square(x))) + 1e-12)


def room(x, mix=0.25, decay=0.18):
    n = int(0.8 * SR)
    t = t_axis(n)
    ir = signal.sosfilt(sos('low', 4500), rng.standard_normal(n)) * np.exp(-t / decay)
    ir /= np.sqrt(np.sum(ir ** 2))
    return x + signal.fftconvolve(x, ir)[:len(x)] * mix


# ------------------------------------------------------------------ SFX

def shoe():
    """Un paso de la multitud: golpe sordo + suela."""
    n = int(0.18 * SR)
    t = t_axis(n)
    thud = np.sin(2 * np.pi * (70 + 40 * np.exp(-t / 0.01)) * t) * np.exp(-t / 0.03)
    sole = signal.sosfilt(sos('band', [300, 2500]), rng.standard_normal(n)) * np.exp(-t / 0.018)
    return thud * 0.8 + sole * 0.6


def crowd_march(beats, n):
    """Decenas de pasos casi a la vez en cada pulso: marcha monótona, sorda, de fondo."""
    out = np.zeros(n)
    for b in beats:
        for _ in range(26):
            place(out, shoe(), b + rng.normal(0, 0.022), 0.25 + 0.2 * rng.random())
    out = signal.sosfilt(sos('low', 1800, 2), out)
    return room(out, 0.5, 0.3)


def wind(n, t0, t1, t_peak):
    """Viento del abismo: ruido filtrado con barrido lento; crece al asomarse al borde."""
    t = t_axis(n)
    x = rng.standard_normal(n)
    a = signal.sosfilt(sos('band', [180, 900], 2), x)
    b = signal.sosfilt(sos('band', [900, 2600], 2), rng.standard_normal(n)) * 0.35
    mod = 0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * t + 1.0) * np.sin(2 * np.pi * 0.11 * t)
    env = np.clip((t - t0) / (t_peak - t0), 0, 1) ** 1.5
    env *= np.clip((t1 - t) / 0.25, 0, 1)
    return (a + b) * mod * env


def breath():
    """Inhalación corta y decidida."""
    n = int(0.32 * SR)
    t = t_axis(n)
    env = np.sin(np.pi * np.clip(t / 0.3, 0, 1)) ** 1.5
    x = signal.sosfilt(sos('band', [500, 3200]), rng.standard_normal(n)) * env
    return room(x, 0.15)


def foot_lift():
    """El pie se levanta sobre el vacío: roce de suela + tela."""
    n = int(0.22 * SR)
    t = t_axis(n)
    scrape = signal.sosfilt(sos('band', [1200, 5000]), rng.standard_normal(n)) * np.exp(-t / 0.04) * 0.6
    cloth = signal.sosfilt(sos('band', [300, 1200]), rng.standard_normal(n)) * np.sin(np.pi * t / 0.22) * 0.25
    return scrape + cloth


def block_sfx(strength=1.0):
    """Bloque que se materializa: golpe de piedra + timbre metálico inarmónico sutil."""
    n = int(1.4 * SR)
    t = t_axis(n)
    stone = np.sin(2 * np.pi * (58 + 45 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.09)
    grit = signal.sosfilt(sos('band', [200, 1800]), rng.standard_normal(n)) * np.exp(-t / 0.03) * 0.5
    ring = sum(a * np.sin(2 * np.pi * f * t + rng.random() * 6) * np.exp(-t / d)
               for f, a, d in [(1180, 0.20, 0.5), (2870, 0.12, 0.35), (4630, 0.07, 0.25), (6110, 0.04, 0.18)])
    shimmer = signal.sosfilt(sos('high', 6000), rng.standard_normal(n)) * np.exp(-t / 0.12) * 0.05
    return room((stone + grit) * 0.9 + (ring + shimmer) * strength, 0.25, 0.35)


# ------------------------------------------------------------------ análisis

def load_slice():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(SRC_START), '-t', str(DUR), '-i', MUSIC,
                          '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    n = int(DUR * SR)
    return np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]


def find_hit(mono, lo, hi):
    hop = int(0.002 * SR)
    seg = mono[int(lo * SR):int(hi * SR)]
    e = np.convolve(seg ** 2, np.ones(hop * 4) / (hop * 4), 'same')[::hop]
    d = np.diff(10 * np.log10(e + 1e-12))
    return lo + (np.argmax(d) + 1) * hop / SR


def detect_kicks(mono, lo, hi):
    bass = signal.sosfilt(sos('low', 120), mono)
    hop = int(0.01 * SR)
    env = np.sqrt(np.convolve(bass ** 2, np.ones(hop * 3) / (hop * 3), 'same')[::hop])
    flux = np.maximum(0, np.diff(env, prepend=env[0]))
    flux = np.convolve(flux, np.ones(3) / 3, 'same')
    t = np.arange(len(flux)) * hop / SR
    m = (t >= lo) & (t < hi)
    thr = np.percentile(flux[m], 92)
    peaks, props = signal.find_peaks(np.where(m, flux, 0), height=thr, distance=int(0.22 / 0.01))
    strength = props['peak_heights'] / props['peak_heights'].max()
    return [dict(t=round(float(t[p]) - 0.01, 3), s=round(float(s), 3)) for p, s in zip(peaks, strength)]


def measure(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    s = r[r.rindex('Summary:'):]
    return float(s.split('I:')[1].split('LUFS')[0]), float(s.split('Peak:')[1].split('dBFS')[0])


def main():
    os.makedirs(BUILD, exist_ok=True)
    music = load_slice()
    mono = music.mean(axis=1)
    n = len(music)

    hit = find_hit(mono, 6.85, 7.1)                    # drop real (~86.98 s del MP3)
    kicks = detect_kicks(mono, hit - 0.02, DUR)
    kicks[0]['t'] = round(hit, 3)
    period = (kicks[-1]['t'] - kicks[0]['t']) / (len(kicks) - 1)
    # rejilla de la marcha (un paso por pulso), hacia atrás desde el golpe
    march = sorted(round(hit - i * period, 3) for i in range(1, 40) if hit - i * period > 0.05)
    # pasos del héroe sobre el vacío -> un bloque nuevo por paso:
    #   golpe-14.5 s cada 3 bombos (pasos lentos, decididos); desde 15 s cada 2 bombos (ya camina con confianza)
    late = [k['t'] for k in kicks if k['t'] >= 15.0]
    steps = [k['t'] for i, k in enumerate(kicks) if i % 3 == 0 and k['t'] < 14.0] + late[::2]

    lp = signal.sosfiltfilt(sos('low', LP_HZ, order=2), music, axis=0)
    hi_i = int(hit * SR)
    xf = int(0.003 * SR)
    w = np.zeros(n)
    w[hi_i:] = 1
    w[hi_i - xf:hi_i] = np.linspace(0, 1, xf)
    intro = lp * (1 - w)[:, None]
    drop = music * w[:, None]
    drop *= np.clip((DUR - t_axis(n)) / 0.5, 0, 1)[:, None]

    drop_rms = rms_db(drop[hi_i:hi_i + int(2.0 * SR)])
    brk = rms_db(intro[int(3.5 * SR):int(6.5 * SR)])                 # breakdown filtrado
    intro *= 10 ** ((drop_rms + INTRO_DB - brk) / 20)
    # el arranque (80-82.5 s, aún con la sección anterior) no debe tapar el breakdown: rampa suave
    t = t_axis(n)
    intro *= (0.55 + 0.45 * np.clip((t - 2.3) / 1.2, 0, 1))[:, None] * np.clip(t / 0.05, 0, 1)[:, None]

    sfx = np.zeros(n)
    march_in = [b for b in march if b < CUT_T]
    m = crowd_march(march_in, n)
    m *= np.clip(1 - (t - 4.1) / 2.4, 0.35, 1)                         # se aleja de la fila
    sfx += m / (np.max(np.abs(m)) + 1e-9) * 0.30
    wd = wind(n, 2.6, CUT_T, 6.2)
    sfx += wd / (np.max(np.abs(wd)) + 1e-9) * 0.22
    place(sfx, breath(), 6.62, 0.55)
    place(sfx, foot_lift(), 6.80, 0.45)
    sfx[int(CUT_T * SR) + int(0.25 * SR):] = 0                         # nada de intro después
    # bloques (después del golpe ya no se toca nada de la intro)
    blk = np.zeros(n)
    for i, s in enumerate(steps):
        place(blk, block_sfx(1.0 if i == 0 else 0.8), s, 1.0 if i == 0 else (0.55 if s < 14.5 else 0.35))

    sfx_lvl = rms_db(sfx[:int(6.5 * SR)])
    sfx *= 10 ** ((drop_rms + INTRO_DB - 3 - sfx_lvl) / 20)
    blk *= 10 ** ((drop_rms - 11 - rms_db(block_sfx()[:int(0.3 * SR)])) / 20)

    mix = intro + drop + (sfx + blk)[:, None]
    # silencio casi seco: la música se corta en 6.8 s (solo quedan respiración y pie)
    ci = int(CUT_T * SR)
    f3 = int(0.012 * SR)
    mus = intro.copy()
    mus[ci:ci + f3] *= np.linspace(1, 0, f3)[:, None]
    mus[ci + f3:hi_i] = 0
    mix = mus + drop + (sfx + blk)[:, None]

    mix *= 0.95 / np.max(np.abs(mix))
    raw = os.path.join(BUILD, 'audio_mix_raw.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', raw],
                   input=mix.astype('<f4').tobytes(), check=True)
    i0, p0 = measure(raw)
    gain = min(TARGET_LUFS - i0, -1.0 - p0)
    final = os.path.join(BUILD, 'audio_final.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'volume={gain:.2f}dB', '-c:a', 'pcm_s24le', final], check=True)
    i1, p1 = measure(final)

    raw_f = subprocess.run(['ffmpeg', '-v', 'error', '-i', final, '-ac', '1', '-f', 'f32le', '-'], capture_output=True).stdout
    fm = np.frombuffer(raw_f, np.float32).astype(np.float64)
    pre = rms_db(fm[int(4.0 * SR):int(6.8 * SR)])
    intro_lvl = rms_db(fm[:int(6.8 * SR)])
    post = rms_db(fm[int(7.0 * SR):int(9.0 * SR)])

    tl = dict(duration=DUR, fps=30, anim_fps=12, src=[SRC_START, SRC_END], hit=round(hit, 3), period=round(period, 4),
              cut=CUT_T, march=march_in, steps=steps, kicks=kicks,
              lufs=i1, true_peak=p1, intro_db=round(intro_lvl, 1), pre_drop_db=round(pre, 1), drop_db=round(post, 1))
    with open(os.path.join(BUILD, 'timeline.json'), 'w') as fh:
        json.dump(tl, fh, indent=1)
    print(f'golpe: {hit:.3f}s (MP3 {SRC_START + hit:.3f}s) | pulso {period:.4f}s ({60 / period:.1f} BPM) | bombos: {len(kicks)}')
    print('pasos/bloques:', steps)
    print(f'nivel intro {intro_lvl:.1f} dB | breakdown (4-6.8 s) {pre:.1f} dB | drop {post:.1f} dB '
          f'-> salto {post - pre:+.1f} dB vs breakdown')
    print(f'loudness final {i1} LUFS | pico {p1} dBFS')


if __name__ == '__main__':
    main()
