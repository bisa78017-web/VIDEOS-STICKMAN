"""Piloto 05 (ES) - "LO QUE COSTÓ" - audio.

Música: el audio completo de `videos virales/drleonkessel/02 - 5.0M - Ne laisse pas les autres choisir ton chemin.mp4`
(extraído con ffmpeg -vn), 0.0-23.9 s, SIN compresor: una sola ganancia lineal uniforme (+4..+5 dB) para conservar
el contraste natural de la pista:
  0.0 - 8.0   intro melancólico (~-30 dB)
  8.0 - 9.9   caída casi a silencio (~-38 -> -35 dB): respiración + mano apoyándose en la piedra (9.2 s)
  10.0        DROP natural de +18 dB (la energía sube en 9.99 s, el golpe de bombo cae en ~10.11 s)
  17.0        micro-respiro natural (el bajo se corta en ~17.15 s y vuelve en ~17.62 s)
SFX sutiles por secciones (pasos, reloj, roca, grietas, caída, respiración, chispa kintsugi, roca que estalla,
agarres al escalar, pasos firmes del regreso). La imagen se anima con los mismos tiempos (build/timeline.json).
"""
import json
import os
import subprocess

import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BUILD = os.path.join(HERE, 'build')
SRC = os.path.join(ROOT, 'videos virales', 'drleonkessel', '02 - 5.0M - Ne laisse pas les autres choisir ton chemin.mp4')

SR = 48000
DUR = 23.9
GAIN_RANGE = (4.0, 5.0)          # dB, ganancia uniforme pedida
TARGET_LUFS = -12.5

# eventos (la imagen usa exactamente estos tiempos)
EV = dict(
    smooth_steps=[0.12, 0.52, 0.92, 1.32],          # el "intacto" camina ligero y cruza (1.45 - 2.1)
    hero_steps=[0.95, 1.5, 2.05, 2.6, 3.05],         # llega tarde, arrastrando los pies
    taps=[2.0, 2.2, 2.4],                            # el observador se toca la muñeca
    point=2.6, chin=3.3, push_in=3.62,
    heart=[4.0, 4.19],
    rock_steps=[4.2, 4.72, 5.24, 5.76, 6.18],
    crack1=6.22, crack2=6.4, brk=6.56, land=7.42, rock_land=7.62,
    breaths=[(8.08, 0.55, 'out'), (8.72, 0.38, 'in'), (9.3, 0.42, 'in')],
    press=9.2, spark=9.25,
)

rng = np.random.default_rng(5)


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


def room(x, mix=0.25, decay=0.2):
    n = int(0.9 * SR)
    t = t_axis(n)
    ir = signal.sosfilt(sos('low', 5000), rng.standard_normal(n)) * np.exp(-t / decay)
    ir /= np.sqrt(np.sum(ir ** 2))
    return x + signal.fftconvolve(x, ir)[:len(x)] * mix


def noise_band(n, lo, hi):
    return signal.sosfilt(sos('band', [lo, hi], 2), rng.standard_normal(n))


# ------------------------------------------------------------------ SFX
def step_light():
    n = int(0.12 * SR); t = t_axis(n)
    return room((noise_band(n, 1800, 6500) * 0.5 + np.sin(2 * np.pi * 180 * t) * 0.3) * np.exp(-t / 0.012), 0.2)


def step_heavy(drag=0.25):
    """Pie cansado: golpe sordo + arrastre."""
    n = int(0.6 * SR); t = t_axis(n)
    thud = np.sin(2 * np.pi * (70 + 40 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.06)
    scrape = noise_band(n, 400, 2500) * np.clip(t / 0.03, 0, 1) * np.exp(-t / max(drag, 0.05) * 1.5) * 0.35
    return room(thud * 0.8 + scrape, 0.25)


def gravel_step():
    n = int(0.5 * SR); t = t_axis(n)
    thud = np.sin(2 * np.pi * (55 + 40 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.08)
    grit = sum(noise_band(n, 800, 5000) * np.exp(-np.maximum(0, t - d) / 0.01) * (t >= d) for d in rng.uniform(0, 0.08, 6)) * 0.12
    return room(thud + grit, 0.3)


def tick(high=True):
    n = int(0.06 * SR); t = t_axis(n)
    f = 3200 if high else 2600
    return (np.sin(2 * np.pi * f * t) * 0.5 + noise_band(n, 2500, 8000) * 0.5) * np.exp(-t / 0.006)


def tap():
    n = int(0.08 * SR); t = t_axis(n)
    return (noise_band(n, 900, 4000) * 0.6 + np.sin(2 * np.pi * 900 * t) * 0.3) * np.exp(-t / 0.01)


def whoosh(dur, rise=True):
    n = int(dur * SR); t = t_axis(n)
    u = t / dur
    env = (u if rise else 1 - u) ** 1.6 * np.clip((dur - t) / 0.03, 0, 1)
    out = np.zeros(n); blk = 1200; zi = None
    x = rng.standard_normal(n)
    for i in range(0, n, blk):
        fc = 300 + 3500 * ((i / n) if rise else 1 - i / n) ** 1.5
        s = sos('band', [fc * 0.6, fc * 1.6], 2)
        if zi is None:
            zi = signal.sosfilt_zi(s) * 0
        out[i:i + blk], zi = signal.sosfilt(s, x[i:i + blk], zi=zi)
    return out * env


def heartbeat():
    n = int(0.35 * SR); t = t_axis(n)
    return np.sin(2 * np.pi * (48 + 25 * np.exp(-t / 0.03)) * t) * np.exp(-t / 0.07)


def creak(dur):
    n = int(dur * SR); t = t_axis(n)
    f = 95 + 25 * np.sin(2 * np.pi * 0.7 * t)
    ph = np.cumsum(2 * np.pi * f / SR)
    tone = signal.sawtooth(ph) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 9 * t)))
    return signal.sosfilt(sos('band', [120, 900], 2), tone) * np.clip(t / 0.2, 0, 1) * np.clip((dur - t) / 0.2, 0, 1) * 0.6


def crack(size=1.0):
    n = int(0.5 * SR); t = t_axis(n)
    pops = np.zeros(n)
    for k in range(int(6 + 8 * size)):
        i = int(rng.uniform(0, 0.12 * size) * SR)
        pops[i:i + 240] += rng.uniform(0.5, 1) * np.exp(-np.arange(240) / 35) * rng.choice([-1, 1])
    body = np.sin(2 * np.pi * (60 + 50 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.09) * 0.5 * size
    return room(signal.sosfilt(sos('high', 900), pops) + body + noise_band(n, 1500, 6000) * np.exp(-t / 0.05) * 0.25, 0.3, 0.3)


def rumble(dur):
    n = int(dur * SR); t = t_axis(n)
    return noise_band(n, 30, 220) * np.exp(-t / (dur * 0.5)) * np.clip(t / 0.02, 0, 1) * 1.4


def stone(strength=1.0, low=1.0):
    n = int(0.9 * SR); t = t_axis(n)
    f0 = 45 + 30 * low
    thud = np.sin(2 * np.pi * (f0 + 60 * np.exp(-t / 0.015)) * t) * np.exp(-t / 0.09)
    grit = noise_band(n, 300, 3500) * np.exp(-t / 0.025) * 0.6
    chips = noise_band(n, 3000, 8000) * np.exp(-t / 0.05) * 0.15
    return room((thud + grit + chips) * strength, 0.35, 0.3)


def rubble(dur=0.9, k=9):
    out = np.zeros(int(dur * SR) + int(0.9 * SR))
    for i in range(k):
        place(out, stone(0.4 + 0.6 * rng.random(), rng.random()), i * dur / k * rng.uniform(0.5, 1.0))
    n = len(out); t = t_axis(n)
    out += noise_band(n, 200, 2500) * np.exp(-t / 0.35) * 0.35
    return out


def breath(dur, kind):
    """Respiración sintética (ruido formante), agotada."""
    n = int(dur * SR); t = t_axis(n)
    u = t / dur
    env = np.sin(np.pi * np.clip(u, 0, 1)) ** (0.8 if kind == 'out' else 1.4)
    if kind == 'in':
        env *= (0.5 + 0.5 * u)
    x = rng.standard_normal(n)
    form = sum(a * signal.sosfilt(sos('band', [f * 0.8, f * 1.25], 2), x) for f, a in [(650, 1.0), (1250, 0.7), (2600, 0.45), (4500, 0.2)])
    if kind == 'out':
        form += signal.sosfilt(sos('band', [180, 400], 2), x) * 0.6
    return form * env * 0.5


def press():
    """Mano que se apoya con firmeza en la piedra: golpe grave corto + arenilla que cruje."""
    n = int(0.5 * SR); t = t_axis(n)
    thud = np.sin(2 * np.pi * (60 + 35 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.07)
    grit = noise_band(n, 700, 4500) * np.exp(-t / 0.12) * (0.5 + 0.5 * np.sin(2 * np.pi * 31 * t) ** 2) * 0.22
    return room(thud * 0.9 + grit, 0.3)


def shimmer(dur=1.2, f0=1320, a=1.0):
    n = int(dur * SR); t = t_axis(n)
    tone = sum(g * np.sin(2 * np.pi * f * t + rng.random() * 6) * np.exp(-t / d) for f, g, d in
               [(f0, 0.3, dur * 0.5), (f0 * 1.5, 0.2, dur * 0.35), (f0 * 2.01, 0.14, dur * 0.25), (f0 * 3.0, 0.07, dur * 0.18)])
    return room(tone * np.clip(t / 0.01, 0, 1) * a, 0.4, 0.5)


def boom():
    n = int(1.6 * SR); t = t_axis(n)
    sub = np.sin(2 * np.pi * (38 + 40 * np.exp(-t / 0.05)) * t) * np.exp(-t / 0.45)
    return sub + shimmer(1.6, 880, 0.6)[:n]


def swell(dur):
    n = int(dur * SR); t = t_axis(n)
    pad = sum(np.sin(2 * np.pi * f * t) * g for f, g in [(220, 0.3), (330, 0.22), (440, 0.15), (660, 0.08)])
    return pad * np.sin(np.pi * t / dur) ** 2 * 0.5


# ------------------------------------------------------------------ análisis
def load_music():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', SRC, '-vn', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    n = int(round(DUR * SR))
    return np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]


def env_db(mono, hop_s, lo, hi, band=None):
    y = signal.sosfilt(sos('low', band), mono) if band else mono
    hop = int(hop_s * SR)
    seg = y[int(lo * SR):int(hi * SR)]
    e = np.array([np.mean(seg[i:i + hop] ** 2) for i in range(0, len(seg) - hop + 1, hop)])
    return 10 * np.log10(e + 1e-12)


def find_rise(mono, lo, hi):
    """Primer instante (ventanas de 5 ms) a menos de 9 dB del nivel del drop: donde la energía 'explota'."""
    e = env_db(mono, 0.005, lo, hi + 0.4)
    return lo + int(np.argmax(e > np.max(e) - 9)) * 0.005


def find_dip(mono, lo, hi):
    """Inicio del micro-respiro: el bajo (<150 Hz) cae >12 dB respecto a su nivel previo."""
    e = env_db(mono, 0.01, lo - 0.5, hi, band=150)
    ref = np.median(e[:50])
    i = int(np.argmax(e[50:] < ref - 12)) + 50
    j = i + int(np.argmax(e[i:] > ref - 4))
    return lo - 0.5 + i * 0.01, lo - 0.5 + j * 0.01


def beat_grid(mono, lo, hi):
    """Rejilla de pulsos del drop: periodo y fase que maximizan el flujo espectral en los pulsos."""
    hop = int(0.005 * SR)
    fl = []
    for band in [(30, 120), (1500, 6000)]:
        y = signal.sosfilt(sos('band', band, 4), mono)
        n = len(y) // hop
        le = np.log(np.sqrt((y[:n * hop].reshape(n, hop) ** 2).mean(1)) + 1e-6)
        f = np.maximum(0, np.diff(le, prepend=le[0]))
        fl.append(f / (np.percentile(f, 99) + 1e-9))
    flux = np.convolve(fl[0] + fl[1], np.ones(3) / 3, 'same')
    best = None
    for per in np.arange(0.455, 0.485, 0.0005):
        for ph in np.arange(0, per, 0.005):
            ts = np.arange(lo + ph, hi, per)
            sc = sum(flux[int(t / 0.005)] for t in ts)
            if best is None or sc > best[0]:
                best = (sc, per, ph)
    _, per, ph = best
    t0 = lo + ph
    while t0 - per > 9.9:
        t0 -= per
    beats = []
    for t in np.arange(t0, DUR - 0.05, per):
        i = int(t / 0.005)
        s = float(flux[max(0, i - 4):i + 5].max())
        beats.append(dict(t=round(float(t), 3), s=s))
    mx = max(b['s'] for b in beats)
    for b in beats:
        b['s'] = round(min(1.0, b['s'] / mx * 1.4), 3)
    return beats, per


def measure(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    s = r[r.rindex('Summary:'):]
    return float(s.split('I:')[1].split('LUFS')[0]), float(s.split('Peak:')[1].split('dBFS')[0])


def write_wav(path, x, fmt='pcm_f32le'):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', fmt, path],
                   input=x.astype('<f4').tobytes(), check=True)


def main():
    os.makedirs(BUILD, exist_ok=True)
    mus = load_music()
    mono = mus.mean(axis=1)
    n = len(mus)

    rise = find_rise(mono, 9.8, 10.3)
    dip0, dip1 = find_dip(mono, 16.9, 18.0)
    beats, period = beat_grid(mono, 10.05, 23.5)
    downbeat = beats[0]['t']
    near = lambda x: min((b['t'] for b in beats), key=lambda b: abs(b - x))
    SH = dict(drop=10.0, shatter=near(11.05), d2=near(12.45), d3=near(14.8), ret=17.0,
              step=near(17.62), txt1=near(18.08), txt2=near(20.42))
    grips = [b['t'] for b in beats if SH['d2'] + 0.1 < b['t'] < SH['d3'] - 0.1]
    ret_steps = [b['t'] for b in beats if SH['step'] - 0.01 < b['t'] < 21.2][::2]      # pasos erguidos cada 2 pulsos

    # ---------------- SFX por secciones
    intro = np.zeros(n); quiet = np.zeros(n); drop = np.zeros(n)
    for s in EV['smooth_steps']:
        place(intro, step_light(), s, 0.55)
    for s in EV['hero_steps']:
        place(intro, step_heavy(0.35), s, 0.9)
    for k in range(9):                                   # reloj (solo en el presente)
        place(intro, tick(k % 2 == 0), 0.25 + k * 0.42, 0.45)
    for s in EV['taps']:
        place(intro, tap(), s, 0.7)
    place(intro, whoosh(0.4, True), EV['push_in'], 0.7)
    for h in EV['heart']:
        place(intro, heartbeat(), h, 1.4)
    for s in EV['rock_steps']:
        place(intro, gravel_step(), s, 1.0)
    place(intro, creak(2.1), 4.05, 0.45)
    place(intro, crack(0.5), EV['crack1'], 0.6)
    place(intro, crack(0.8), EV['crack2'], 0.8)
    place(intro, crack(1.3), EV['brk'], 1.1)
    place(intro, rumble(1.0), EV['brk'], 0.7)
    place(intro, whoosh(EV['land'] - EV['brk'] - 0.05, True), EV['brk'] + 0.05, 0.9)
    place(intro, rubble(0.5, 7), EV['land'] - 0.02, 1.3)
    place(intro, stone(1.2, 0.1), EV['rock_land'], 1.2)
    intro[int(8.0 * SR):] = 0

    for (t0, d, kind) in EV['breaths']:
        place(quiet, breath(d, kind), t0, 1.0)
    place(quiet, press(), EV['press'], 1.6)
    place(quiet, shimmer(0.7, 1760, 0.35), EV['spark'], 0.6)
    quiet[int(9.99 * SR):] *= np.linspace(1, 0, n - int(9.99 * SR)) ** 50

    place(drop, boom(), SH['drop'], 1.2)
    place(drop, creak(0.9), SH['drop'] + 0.1, 0.5)
    place(drop, rubble(0.7, 10), SH['shatter'], 1.4)
    place(drop, crack(1.4), SH['shatter'] - 0.01, 1.0)
    place(drop, shimmer(1.4, 1175), SH['shatter'], 0.8)
    for g in grips:
        place(drop, stone(0.45, 0.6), g, 0.8)
        place(drop, shimmer(0.5, 1568, 0.4), g, 0.5)
    place(drop, whoosh(0.5, True), SH['d3'] - 0.25, 0.6)
    place(drop, stone(0.7, 0.4), SH['d3'] + 0.5, 0.8)
    place(drop, swell(1.0), SH['ret'], 0.7)
    for s in ret_steps:
        place(drop, step_heavy(0.08), s, 0.7)
    place(drop, shimmer(2.0, 1320, 0.6), 21.0, 0.8)

    # niveles relativos a la música de cada sección (la música manda; los SFX acompañan).
    # Saturación suave SOLO en el bus de SFX y después cada sección se ajusta por RMS y con techo de pico.
    lv = lambda x, a, b: rms_db(x[int(a * SR):int(b * SR)])
    pk = lambda x, a, b: 20 * np.log10(np.max(np.abs(x[int(a * SR):int(b * SR)])) + 1e-12)
    sat = lambda x: np.tanh(x / (np.max(np.abs(x)) + 1e-9) * 1.8) / np.tanh(1.8)
    SECT = [(intro, 0.5, 7.95, -5.0, -14.0), (quiet, 8.0, 9.95, 0.0, -24.0), (drop, 10.2, 23.5, -14.0, -11.0)]
    bus = np.zeros(n)
    for x, a, b, rel, ceil in SECT:
        y = sat(x)
        g = min(lv(mono, a, b) + rel - lv(y, a, b), ceil - pk(y, 0, DUR))
        bus += y * 10 ** (g / 20)

    mix = mus + bus[:, None]
    mix *= np.clip((DUR - t_axis(n)) / 0.12, 0, 1)[:, None]      # micro-fundido final (sin clic)
    raw = os.path.join(BUILD, 'audio_mix_raw.wav')
    write_wav(raw, mix)
    i0, p0 = measure(raw)
    gain = float(np.clip(TARGET_LUFS - i0, *GAIN_RANGE))
    gain = min(gain, -1.0 - p0)
    final = os.path.join(BUILD, 'audio_final.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'volume={gain:.2f}dB', '-c:a', 'pcm_s24le', final], check=True)
    i1, p1 = measure(final)
    mi, _ = measure_section(final, 10.0, 17.0)

    raw_f = subprocess.run(['ffmpeg', '-v', 'error', '-i', final, '-ac', '2', '-f', 'f32le', '-'], capture_output=True).stdout
    fm = np.frombuffer(raw_f, np.float32).reshape(-1, 2).astype(np.float64).mean(axis=1)
    L = lambda a, b: round(rms_db(fm[int(a * SR):int(b * SR)]), 1)
    tl = dict(duration=DUR, fps=30, anim_fps=12, rise=round(rise, 3), downbeat=downbeat, dip=[round(dip0, 3), round(dip1, 3)],
              period=round(period, 4), beats=beats, sh=SH, grips=grips, ret_steps=ret_steps, ev=EV, gain_db=round(gain, 2),
              lufs=i1, true_peak=p1, drop_lufs=mi,
              intro_db=L(0.5, 7.9), quiet_db=L(8.0, 9.9), drop_db=L(10.2, 16.9), breath17_db=L(17.15, 17.6), tail_db=L(18, 23.5))
    with open(os.path.join(BUILD, 'timeline.json'), 'w') as fh:
        json.dump(tl, fh, indent=1)
    print(f'energía sube en {rise:.3f}s | 1er bombo del drop {downbeat:.3f}s | pulso {period:.4f}s ({60 / period:.1f} BPM) | respiro {dip0:.2f}-{dip1:.2f}s')
    print(f'cortes {SH}')
    print(f'ganancia uniforme {gain:+.2f} dB | intro {tl["intro_db"]} dB | silencio {tl["quiet_db"]} | drop {tl["drop_db"]} | respiro17 {tl["breath17_db"]} | cola {tl["tail_db"]}')
    print(f'loudness final {i1} LUFS (drop 10-17 s: {mi} LUFS) | pico {p1} dBFS')


def measure_section(path, a, b):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', f'atrim={a}:{b},ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    s = r[r.rindex('Summary:'):]
    return float(s.split('I:')[1].split('LUFS')[0]), float(s.split('Peak:')[1].split('dBFS')[0])


if __name__ == '__main__':
    main()
