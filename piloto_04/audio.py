"""Piloto 04 (ES) - "EL PLAN PERFECTO" - audio tipo EDIT.

Pista: discipline - HELLBLADE, cortada EXACTAMENTE de 41.0 s a 63.0 s (22 s).
  0.0 - 6.5   build-up natural (41-47.5 s) con lowpass que arranca en ~700 Hz y se abre poco a poco
  6.5 - 8.0   build-up sin filtro
  8.0 - 8.25  respiro seco natural del track (~-16 dB) + bloque apoyado con firmeza (soldadura kintsugi)
  8.25 - 22.0 DROP real (49.25 s del MP3), sin filtro
SFX: lápiz/regla/goma (carril 1), piedras apiladas, tambaleo y derrumbe (carril 3), polvo, bloque #2,
grieta, soldadura; golpes de bloque sutiles en cada bombo del drop.
Mezcla normalizada a -12.5 LUFS con ganancia lineal (sin limitador), true peak <= -1 dBTP.

Salidas: build/audio_final.wav y build/timeline.json (golpe, bombos, eventos de SFX que la imagen sigue).
"""
import json
import os
import subprocess

import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BUILD = os.path.join(HERE, 'build')
MUSIC = os.path.join(ROOT, 'beats edit', '12 - discipline - HELLBLADE.mp3')

SR = 48000
SRC_START, SRC_END = 41.0, 63.0
DUR = SRC_END - SRC_START          # 22.0
LP_START, LP_OPEN_T = 700.0, 6.5
TARGET_LUFS = -12.5

# eventos (la imagen se anima con estos mismos tiempos)
EV = dict(
    pick1=0.35, place1=1.35, wobble0=1.7, topple=3.45, land=3.82,
    ruler1=0.95, pencil1=(1.1, 1.65), erase=(1.9, 2.5), ruler2=2.75, pencil2=(2.9, 3.3),
    dust=[5.72, 5.88, 6.04], pick2=6.25, place2=6.9, tremble=(7.0, 7.95), crack=7.5, weld=8.0,
)

rng = np.random.default_rng(4)


def t_axis(n):
    return np.arange(n) / SR


def sos(kind, f, order=4):
    return signal.butter(order, f, kind, fs=SR, output='sos')


def place(buf, clip, t0, gain=1.0):
    i = int(round(t0 * SR))
    j = min(len(buf), i + len(clip))
    if 0 <= i < len(buf):
        buf[i:j] += clip[:j - i] * gain


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(np.square(x))) + 1e-12)


def room(x, mix=0.25, decay=0.2):
    n = int(0.9 * SR)
    t = t_axis(n)
    ir = signal.sosfilt(sos('low', 5000), rng.standard_normal(n)) * np.exp(-t / decay)
    ir /= np.sqrt(np.sum(ir ** 2))
    return x + signal.fftconvolve(x, ir)[:len(x)] * mix


def noise_band(n, lo, hi):
    return signal.sosfilt(sos('band', [lo, hi], 2), rng.standard_normal(n))


# ------------------------------------------------------------------ SFX
def pencil(dur):
    """Lápiz rasgando papel: ruido agudo con micro-trazos."""
    n = int(dur * SR)
    t = t_axis(n)
    strokes = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 7.5 * t + rng.random() * 6))
    env = strokes * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t) ** 2) * np.clip(t / 0.02, 0, 1) * np.clip((dur - t) / 0.03, 0, 1)
    return noise_band(n, 2500, 7500) * env * 0.5


def eraser(dur):
    n = int(dur * SR)
    t = t_axis(n)
    env = np.abs(np.sin(2 * np.pi * 6.0 * t)) * np.clip((dur - t) / 0.04, 0, 1)
    return noise_band(n, 600, 2600) * env * 0.45


def ruler_tap():
    n = int(0.12 * SR)
    t = t_axis(n)
    return (np.sin(2 * np.pi * 1700 * t) * 0.5 + noise_band(n, 1500, 5000)) * np.exp(-t / 0.012) * 0.5


def stone(strength=1.0, low=1.0):
    """Piedra contra piedra/piso: golpe grave + arenilla."""
    n = int(0.9 * SR)
    t = t_axis(n)
    f0 = 52 + 30 * low
    thud = np.sin(2 * np.pi * (f0 + 60 * np.exp(-t / 0.015)) * t) * np.exp(-t / 0.08)
    grit = noise_band(n, 300, 3500) * np.exp(-t / 0.025) * 0.6
    chips = noise_band(n, 3000, 8000) * np.exp(-t / 0.05) * 0.15
    return room((thud + grit + chips) * strength, 0.3, 0.25)


def grind(dur, rate=9.0):
    """Piedras rozando/tambaleándose."""
    n = int(dur * SR)
    t = t_axis(n)
    env = (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * rate * t * (1 + t / dur)))) * np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.08, 0, 1)
    return noise_band(n, 150, 1400) * env * (0.3 + 0.7 * t / dur) * 0.45


def rubble(dur=0.9):
    out = np.zeros(int(dur * SR) + int(0.9 * SR))
    for k in range(9):
        place(out, stone(0.5 + 0.5 * rng.random(), rng.random()), k * dur / 9 * rng.uniform(0.6, 1.0))
    n = len(out)
    t = t_axis(n)
    out += noise_band(n, 200, 2500) * np.exp(-t / 0.35) * 0.35        # nube de polvo
    return out


def pat():
    n = int(0.1 * SR)
    t = t_axis(n)
    return noise_band(n, 400, 3000) * np.exp(-t / 0.02) * 0.5


def crack():
    n = int(0.35 * SR)
    t = t_axis(n)
    pops = np.zeros(n)
    for k in range(7):
        i = int(rng.uniform(0, 0.12) * SR)
        pops[i:i + 200] += rng.uniform(0.5, 1) * np.exp(-np.arange(200) / 30) * rng.choice([-1, 1])
    return room(signal.sosfilt(sos('high', 1500), pops) + noise_band(n, 2000, 7000) * np.exp(-t / 0.04) * 0.3, 0.2)


def weld():
    """Soldadura kintsugi: apoyo firme + brillo metálico corto y cálido (sin tapar el respiro)."""
    n = int(1.0 * SR)
    t = t_axis(n)
    ring = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, a, d in [(880, 0.25, 0.35), (1320, 0.15, 0.25), (2640, 0.08, 0.15)])
    sizzle = noise_band(n, 4000, 9000) * np.exp(-t / 0.08) * 0.12
    out = room(ring + sizzle, 0.3)
    st = stone(1.0, 0.2)
    out[:len(st)] += st
    return out


# ------------------------------------------------------------------ análisis
def load_slice():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(SRC_START), '-t', str(DUR), '-i', MUSIC,
                          '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    n = int(DUR * SR)
    return np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]


def find_hit(mono, lo, hi):
    """Inicio del ataque del drop: primera ventana de 5 ms que queda a menos de 9 dB del nivel del drop."""
    hop = int(0.005 * SR)
    seg = mono[int(lo * SR):int((hi + 0.3) * SR)]
    e = 10 * np.log10(np.array([np.mean(seg[i:i + hop] ** 2) for i in range(0, len(seg) - hop, hop)]) + 1e-12)
    ref = np.max(e)
    i = int(np.argmax(e > ref - 9))
    return lo + i * hop / SR


def detect_kicks(mono, lo, hi):
    bass = signal.sosfilt(sos('low', 120), mono)
    hop = int(0.01 * SR)
    env = np.sqrt(np.convolve(bass ** 2, np.ones(hop * 3) / (hop * 3), 'same')[::hop])
    flux = np.maximum(0, np.diff(env, prepend=env[0]))
    flux = np.convolve(flux, np.ones(3) / 3, 'same')
    t = np.arange(len(flux)) * hop / SR
    m = (t >= lo) & (t < hi)
    thr = np.percentile(flux[m], 90)
    peaks, props = signal.find_peaks(np.where(m, flux, 0), height=thr, distance=int(0.2 / 0.01))
    strength = props['peak_heights'] / props['peak_heights'].max()
    return [dict(t=round(float(t[p]) - 0.01, 3), s=round(float(s), 3)) for p, s in zip(peaks, strength)]


def sweep_lowpass(x, t_open):
    """Lowpass de 2º orden cuyo corte sube de LP_START a ~20 kHz (curva lenta al principio)."""
    out = np.zeros_like(x)
    blk = int(0.005 * SR)
    zi = None
    n_open = int(t_open * SR)
    for i in range(0, min(len(x), n_open), blk):
        u = i / n_open
        fc = LP_START * (20000 / LP_START) ** (u ** 2.2)
        s = sos('low', min(fc, 20000), 2)
        if zi is None:
            zi = np.zeros((s.shape[0], 2, x.shape[1]))
        out[i:i + blk], zi = signal.sosfilt(s, x[i:i + blk], axis=0, zi=zi)
    # cola sin filtro, con fundido corto para evitar salto de fase
    xf = int(0.02 * SR)
    out[n_open:] = x[n_open:]
    w = np.linspace(0, 1, xf)[:, None]
    out[n_open - xf:n_open] = out[n_open - xf:n_open] * (1 - w) + x[n_open - xf:n_open] * w
    return out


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

    hit = find_hit(mono, 8.15, 8.4)                    # drop real (49.25 s del MP3)
    kicks = detect_kicks(mono, hit - 0.02, DUR)
    kicks[0]['t'] = round(hit, 3)
    main_k = [k for k in kicks if k['s'] >= 0.5]
    period = float(np.median(np.diff([k['t'] for k in main_k])))

    mus = sweep_lowpass(music, LP_OPEN_T)
    mus *= np.clip((DUR - t_axis(n)) / 0.4, 0, 1)[:, None]

    sfx = np.zeros(n)
    place(sfx, stone(0.35, 0.8), EV['pick1'])
    place(sfx, stone(0.9, 0.6), EV['place1'])
    place(sfx, grind(EV['topple'] - EV['wobble0'], 7), EV['wobble0'], 0.9)
    place(sfx, rubble(0.5), EV['land'] - 0.12, 1.3)
    place(sfx, ruler_tap(), EV['ruler1'], 0.8)
    place(sfx, pencil(EV['pencil1'][1] - EV['pencil1'][0]), EV['pencil1'][0], 1.0)
    place(sfx, eraser(EV['erase'][1] - EV['erase'][0]), EV['erase'][0], 0.9)
    place(sfx, ruler_tap(), EV['ruler2'], 0.8)
    place(sfx, pencil(EV['pencil2'][1] - EV['pencil2'][0]), EV['pencil2'][0], 1.0)
    for d in EV['dust']:
        place(sfx, pat(), d, 0.8)
    place(sfx, stone(0.35, 0.8), EV['pick2'])
    place(sfx, stone(0.85, 0.5), EV['place2'])
    place(sfx, grind(EV['tremble'][1] - EV['tremble'][0], 12), EV['tremble'][0], 0.8)
    place(sfx, crack(), EV['crack'], 0.9)
    place(sfx, weld(), EV['weld'], 0.55)
    sfx[int((hit - 0.01) * SR):] = 0          # nada de SFX de intro después del golpe (la cola de la soldadura se corta seca)

    blk = np.zeros(n)
    for k in main_k:
        if k['t'] < 16.6:
            place(blk, stone(0.6, 0.3), k['t'], 1.0)

    intro_lvl = rms_db(mus[int(1 * SR):int(6 * SR)])
    drop_lvl = rms_db(mus[int(hit * SR):int((hit + 2) * SR)])
    sfx *= 10 ** ((intro_lvl - 2 - rms_db(sfx[:int(8 * SR)])) / 20)
    blk *= 10 ** ((drop_lvl - 14 - rms_db(stone(0.6, 0.3)[:int(0.3 * SR)])) / 20)

    # SFX con saturación suave (los golpes de piedra tienen picos muy altos)
    sk = np.max(np.abs(sfx + blk)) + 1e-9
    bus = np.tanh((sfx + blk) / sk * 2.2) / np.tanh(2.2) * sk * 0.6
    mix = mus + bus[:, None]
    pk = np.argmax(np.max(np.abs(mix), axis=1)); print(f'pico de la mezcla en {pk / SR:.2f} s')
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
    lv = lambda a, b: round(rms_db(fm[int(a * SR):int(b * SR)]), 1)
    tl = dict(duration=DUR, fps=30, anim_fps=12, src=[SRC_START, SRC_END], hit=round(hit, 3), period=round(period, 4),
              kicks=kicks, ev=EV, lufs=i1, true_peak=p1,
              intro_db=lv(0, 6.5), buildup_db=lv(6.5, 8.0), breath_db=lv(8.0, hit), drop_db=lv(hit, hit + 2))
    with open(os.path.join(BUILD, 'timeline.json'), 'w') as fh:
        json.dump(tl, fh, indent=1)
    print(f'golpe: {hit:.3f}s (MP3 {SRC_START + hit:.3f}s) | pulso {period:.4f}s ({60 / period:.1f} BPM) | bombos {len(kicks)} (fuertes {len(main_k)})')
    print(f'intro {tl["intro_db"]} dB | build-up {tl["buildup_db"]} | respiro {tl["breath_db"]} | drop {tl["drop_db"]} dB')
    print(f'loudness final {i1} LUFS | pico {p1} dBFS')


if __name__ == '__main__':
    main()
