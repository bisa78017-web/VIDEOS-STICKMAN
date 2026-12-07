"""Piloto 10 (ES) - "TU YO DEL FUTURO" - escaleras monolíticas bajo la lluvia - audio.

Pista: `beats edit/08 - Apathetic - Lxzt.mp3`, cortada EXACTAMENTE de 0.0 s a 23.0 s.
  0.0 - 5.0   música desde el segundo 0 con un lowpass muy leve (~1100 Hz) que se abre hacia 5 s; lluvia sobre piedra,
              pasos mojados.
  5.2 - 7.8   la tormenta crece (viento, lluvia más densa, trueno lejano); resbala y cae de rodillas (7.2 - 7.6 s).
  ~7.9 - 9.6  bajón emocional natural del track: lluvia suave y latido calmo; el rayo ámbar y la mano dorada (8.5 s).
  drop        el golpe real del MP3 (~9.6 s): todo abierto, mezcla cálida; destellos suaves de lluvia dorada en el beat.
Normalización lineal a -12.5 LUFS (true peak <= -1 dBTP). Saturación suave solo en el bus de SFX.
"""
import json
import os
import subprocess

import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BUILD = os.path.join(HERE, 'build')
MUSIC = os.path.join(ROOT, 'beats edit', '08 - Apathetic - Lxzt.mp3')

SR = 48000
SRC_START, SRC_END = 0.0, 23.0
DUR = SRC_END - SRC_START
LP_FC = 1100.0
TARGET_LUFS = -12.5

# guion (la imagen usa exactamente estos tiempos)
STEPS_A = [round(1.6 + 0.55 * i, 3) for i in range(6)]          # sube los primeros escalones (llega a cada uno en t + 0.55)
STEPS_B = [5.25, 5.9, 6.55]                                     # ya muy alto, en la tormenta
EV = dict(
    walk_out=[0.35, 0.75, 1.15], steps_a=STEPS_A, cut=5.2, steps_b=STEPS_B,
    slip=7.2, knees=7.45, look_back=(7.8, 8.45), beam=8.5, hand=8.8,
    pull=(9.6, 10.6), reveal=(11.0, 14.0), climb=14.0, top=16.5, shoulder=17.5, dissolve=(18.3, 19.7),
)

rng = np.random.default_rng(8)


def t_axis(n):
    return np.arange(n) / SR


def sos(kind, f, order=4):
    return signal.butter(order, f, kind, fs=SR, output='sos')


def put(buf, clip, t0, gain=1.0):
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
        put(out, stone(0.4 + 0.6 * rng.random(), rng.random()), i * dur / k * rng.uniform(0.5, 1.0))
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


def beat_grid(mono, lo, hi, pmin=0.49, pmax=0.53):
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
    for per in np.arange(pmin, pmax, 0.0005):
        for ph in np.arange(0, per, 0.005):
            ts = np.arange(lo + ph, hi, per)
            sc = sum(flux[int(t / 0.005)] for t in ts)
            if best is None or sc > best[0]:
                best = (sc, per, ph)
    _, per, ph = best
    t0 = lo + ph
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



def mixl(*parts):
    n = max(len(p) for p in parts)
    out = np.zeros(n)
    for p in parts:
        out[:len(p)] += p
    return out


def load_slice():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(SRC_START), '-t', str(DUR), '-i', MUSIC,
                          '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    n = int(round(DUR * SR))
    return np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]




# ------------------------------------------------------------------ SFX de lluvia
def rain(dur, dens=1.0, heavy=0.0):
    """Lluvia sobre piedra: siseo + gotas individuales."""
    n = int(dur * SR); t = t_axis(n)
    hiss = signal.sosfilt(sos('band', [1200, 9000], 2), rng.standard_normal(n)) * (0.35 + 0.25 * heavy)
    hiss *= 0.85 + 0.15 * np.sin(2 * np.pi * 0.37 * t + 1.3)
    drops = np.zeros(n)
    for c in rng.uniform(0, dur, int(220 * dur * dens)):
        i = int(c * SR); m = int(0.006 * SR)
        if i + m < n:
            f = rng.uniform(2500, 7000)
            drops[i:i + m] += np.sin(2 * np.pi * f * np.arange(m) / SR) * np.exp(-np.arange(m) / (m / 5)) * rng.uniform(0.1, 0.6)
    low = signal.sosfilt(sos('band', [150, 900], 2), rng.standard_normal(n)) * 0.25 * heavy
    return hiss + drops + low


def wind(dur):
    n = int(dur * SR); t = t_axis(n)
    x = signal.sosfilt(sos('low', 420), rng.standard_normal(n))
    gust = 0.55 + 0.45 * np.sin(2 * np.pi * 0.23 * t + 1) * np.sin(2 * np.pi * 0.11 * t)
    hi = noise_band(n, 600, 1600) * 0.12 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.31 * t))
    return (x * 1.2 + hi) * gust * np.clip(t / 0.5, 0, 1)


def wet_step(a=1.0):
    n = int(0.45 * SR); t = t_axis(n)
    thud = np.sin(2 * np.pi * (70 + 40 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.05) * 0.7
    splash = noise_band(n, 1500, 8000) * np.exp(-np.maximum(0, t - 0.01) / 0.06) * (t > 0.01) * 0.5
    return room((thud + splash) * a, 0.3, 0.3)


def thunder(dur=3.5):
    n = int(dur * SR); t = t_axis(n)
    x = signal.sosfilt(sos('low', 180), rng.standard_normal(n)) * 3.0
    env = (np.clip(t / 0.15, 0, 1) * np.exp(-t / (dur * 0.35))) * (0.7 + 0.3 * np.sin(2 * np.pi * 1.7 * t) ** 2)
    crack_ = noise_band(n, 400, 3000) * np.exp(-t / 0.2) * 0.25
    return room(x * env + crack_, 0.4, 0.8)


def knee_thud():
    n = int(0.7 * SR); t = t_axis(n)
    thud = np.sin(2 * np.pi * (55 + 45 * np.exp(-t / 0.015)) * t) * np.exp(-t / 0.1)
    splash = noise_band(n, 1000, 7000) * np.exp(-t / 0.08) * 0.45
    return room(thud + splash, 0.35, 0.4)


def scuff():
    n = int(0.35 * SR); t = t_axis(n)
    return noise_band(n, 900, 6000) * np.clip(t / 0.02, 0, 1) * np.exp(-t / 0.09) * 0.7


def bell(f0=1760, dur=1.5, a=1.0):
    n = int(dur * SR); t = t_axis(n)
    tone = sum(g * np.sin(2 * np.pi * f0 * r * t) * np.exp(-t / (dur * d)) for r, g, d in [(1, 0.5, 0.35), (2.0, 0.2, 0.2), (3.01, 0.1, 0.12), (4.2, 0.05, 0.08)])
    return room(tone * np.clip(t / 0.004, 0, 1) * a, 0.45, 0.6)


def warm_swell(dur):
    n = int(dur * SR); t = t_axis(n)
    pad = sum(np.sin(2 * np.pi * f * t + i) * g for i, (f, g) in enumerate([(110, 0.35), (165, 0.25), (220, 0.22), (277, 0.12), (330, 0.12)]))
    return pad * np.clip(t / 0.25, 0, 1) * np.exp(-t / (dur * 0.6)) * 0.6


def main():
    os.makedirs(BUILD, exist_ok=True)
    music = load_slice()
    mono = music.mean(axis=1)
    n = len(music)
    e = env_db(mono, 0.01, 7.6, 9.55)
    dip = 7.6 + int(np.argmin(e)) * 0.01
    drop = find_rise(mono, 9.3, 9.8)
    beats, period = beat_grid(mono, drop - 0.02, DUR - 0.1, 0.59, 0.61)
    grid = [b['t'] for b in beats]
    if abs(grid[0] - drop) > 0.05:
        grid = [round(drop, 3)] + [g for g in grid if g > drop + 0.2]
    beats = [dict(t=g, s=1.0) for g in grid]

    # música: lowpass muy leve (~1100 Hz) solo los primeros 5 s, abriéndose de 4.2 a 5.0 s
    lp = signal.sosfilt(sos('low', LP_FC, 2), music, axis=0)
    tt = t_axis(n)
    wlp = np.clip((5.0 - tt) / 0.8, 0, 1)[:, None]
    mus = lp * wlp + music * (1 - wlp)
    mus *= np.clip((DUR - tt) / 0.2, 0, 1)[:, None]

    near = lambda x: min(grid, key=lambda b: abs(b - x))
    SH = dict(dip=round(dip, 3), drop=round(drop, 3), grid=grid, period=round(period, 4),
              txt1=near(19.2), txt2=near(20.4))

    pre = np.zeros(n); amb = np.zeros(n); lull = np.zeros(n); drp = np.zeros(n)
    # lluvia: fría y normal -> tormenta -> suave en el bajón -> lluvia dorada (más fina) tras el drop
    r1 = rain(5.4, 1.0, 0.0); r2 = rain(2.8, 1.8, 1.0); r3 = rain(1.9, 0.6, 0.0); r4 = rain(DUR - drop + 0.1, 0.35, 0.0)
    fade = lambda x, a, b: x * np.clip(t_axis(len(x)) / a, 0, 1)[:] * np.clip((len(x) / SR - t_axis(len(x))) / b, 0, 1)
    put(amb, fade(r1, 0.3, 0.3), 0.0, 1.0)
    put(amb, fade(r2, 0.3, 0.4), 5.1, 1.6)
    put(amb, fade(r3, 0.3, 0.15), 7.75, 0.7)
    put(amb, fade(r4, 0.4, 0.5), drop - 0.05, 0.45)
    put(amb, wind(2.9) * np.clip((2.9 - t_axis(int(2.9 * SR))) / 0.5, 0, 1), 5.0, 1.0)
    put(pre, thunder(3.0), 5.45, 1.0)
    for s in EV['walk_out']:
        put(pre, wet_step(0.6), s)
    for s in EV['steps_a']:
        put(pre, wet_step(0.9), s + 0.45)
    for s in EV['steps_b']:
        put(pre, wet_step(1.0), s + 0.55)
    put(pre, scuff(), EV['slip'], 1.2)
    put(pre, knee_thud(), EV['knees'], 1.3)
    put(pre, breath(0.7, 'out'), EV['knees'] + 0.1, 0.4)
    for hb in [7.95, 8.75, 9.4]:
        put(lull, heartbeat(), hb, 1.0); put(lull, heartbeat(), hb + 0.18, 0.6)
    put(lull, swell(1.2), EV['beam'], 0.8)
    put(lull, shimmer(1.4, 1320, 0.6), EV['hand'], 0.7)
    put(drp, warm_swell(3.0), drop, 1.0)
    put(drp, shimmer(2.0, 1175, 0.8), drop, 0.9)
    for i, b in enumerate(grid[1:]):
        put(drp, bell(1568 if i % 2 else 2093, 1.0, 1.0), b, 0.35)
    for s in np.arange(EV['climb'], EV['top'], 0.42):
        put(drp, step_light(), s + 0.3, 0.5); put(drp, step_light(), s + 0.36, 0.35)
    put(drp, wind(DUR - EV['top']) * 0.6, EV['top'], 0.6)
    put(drp, shimmer(2.2, 988, 0.9), EV['dissolve'][0], 0.9)
    put(drp, warm_swell(3.0), EV['dissolve'][0] + 0.2, 0.7)

    lv = lambda x, a, b: rms_db(x[int(a * SR):int(b * SR)])
    pk = lambda x: 20 * np.log10(np.max(np.abs(x)) + 1e-12)
    sat = lambda x: np.tanh(x / (np.max(np.abs(x)) + 1e-9) * 1.8) / np.tanh(1.8)
    mm = mus.mean(axis=1)
    bus = np.zeros(n)
    for x, a, b, rel, ceil in [(pre, 0.3, 7.7, -8.0, -6.0), (amb, 0.0, 7.7, -12.0, -12.0), (lull, 7.9, 9.5, -6.0, -10.0), (drp, drop, 22.5, -15.0, -8.0)]:
        y = sat(x)
        g = min(lv(mm, a, b) + rel - lv(y, a, b), ceil - pk(y))
        bus += y * 10 ** (g / 20)
    mix = mus + bus[:, None]
    raw = os.path.join(BUILD, 'audio_mix_raw.wav')
    write_wav(raw, mix)
    i0_, p0 = measure(raw)
    gain = min(TARGET_LUFS - i0_, -1.0 - p0)
    final = os.path.join(BUILD, 'audio_final.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'volume={gain:.2f}dB', '-c:a', 'pcm_s24le', final], check=True)
    i1_, p1 = measure(final)
    raw_f = subprocess.run(['ffmpeg', '-v', 'error', '-i', final, '-ac', '2', '-f', 'f32le', '-'], capture_output=True).stdout
    fm = np.frombuffer(raw_f, np.float32).reshape(-1, 2).astype(np.float64).mean(axis=1)
    L = lambda a, b: round(rms_db(fm[int(a * SR):int(b * SR)]), 1)
    tl = dict(duration=DUR, fps=30, anim_fps=12, src=[SRC_START, SRC_END], period=period, beats=beats, sh=SH, ev=EV,
              gain_db=round(gain, 2), lufs=i1_, true_peak=p1, pre_db=L(0.5, 7.5), lull_db=L(8.0, 9.25), drop_db=L(drop, drop + 3))
    with open(os.path.join(BUILD, 'timeline.json'), 'w') as fh:
        json.dump(tl, fh, indent=1)
    print(f'bajón mín {dip:.2f}s | drop {drop:.3f}s | periodo {period:.4f}s | beats {grid}')
    print(f'textos {SH["txt1"]} / {SH["txt2"]}')
    print(f'ganancia {gain:+.2f} dB | pre {tl["pre_db"]} | bajón {tl["lull_db"]} | drop {tl["drop_db"]} dB')
    print(f'loudness final {i1_} LUFS | pico {p1} dBFS')


if __name__ == '__main__':
    main()
