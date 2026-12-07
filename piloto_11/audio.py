"""Piloto 11 (ES) - "EL MAR NUNCA SE CALMÓ" - bote de madera contra la ola gigante - audio.

Pista: `beats edit/02 - Dark Discipline Beat - Stargeeks [Ref 2].mp3`, cortada EXACTAMENTE de 0.0 s a 21.0 s,
con fade-out suave de 20.5 a 21.0 s.
  Se conserva intacta la dinámica real (salto de ~+16 dB en el drop): una sola ganancia lineal, sin compresión.
  0.0 - 8.9   lluvia fuerte, olas que rompen, madera que cruje; la ola golpea (5.0 s); el remo se parte (6.5 s);
              cae sobre la madera; las grietas se encienden y suelda el remo en oro (siseo dorado).
  ~9.4        DROP real del MP3: el bote rompe la cresta; desde ahí cada remada cae en el beat (ondas doradas).
  16.5-16.85  micro-respiro natural del track -> golpe (~16.9 s): plano general del cierre.
Saturación suave solo en el bus de SFX.
"""
import json
import os
import subprocess

import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BUILD = os.path.join(HERE, 'build')
MUSIC = os.path.join(ROOT, 'beats edit', '02 - Dark Discipline Beat - Stargeeks [Ref 2].mp3')

SR = 48000
SRC_START, SRC_END = 0.0, 21.0
DUR = SRC_END - SRC_START
TARGET_LUFS = -12.5

# guion (la imagen usa exactamente estos tiempos)
EV = dict(
    strokes=[0.5, 1.7, 2.9, 4.1], wave_hit=5.0, tilt=(5.0, 6.8), snap=6.5, fall=7.0, close=7.0,
    ignite=7.5, join=(7.9, 8.25), weld=(8.25, 8.75), plunge=8.85,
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



def ignite(dur):
    """Las grietas se encienden: brillo que sube."""
    n = int(dur * SR); t = t_axis(n); u = t / dur
    tone = sum(g * np.sin(2 * np.pi * f * (1 + 0.04 * u) * t) for f, g in [(660, 0.3), (990, 0.22), (1320, 0.16), (1980, 0.08)])
    fizz = noise_band(n, 3000, 9000) * 0.08 * (0.6 + 0.4 * np.sin(2 * np.pi * 13 * t))
    return (tone + fizz) * u ** 2 * np.clip((dur - t) / 0.05, 0, 1)



def waves(dur, heavy=1.0):
    """Mar picado: rugido grave + rompientes."""
    n = int(dur * SR); t = t_axis(n)
    roar = signal.sosfilt(sos('low', 500), rng.standard_normal(n)) * (0.8 + 0.6 * np.sin(2 * np.pi * 0.21 * t + 1) ** 2) * heavy
    out = roar
    for c in np.arange(0.4, dur, 1.7) + rng.uniform(-0.3, 0.3, len(np.arange(0.4, dur, 1.7))):
        m = int(1.6 * SR); i = int(c * SR)
        if i + m < n:
            tt = t_axis(m)
            out[i:i + m] += noise_band(m, 300, 5000) * np.sin(np.pi * np.clip(tt / 1.6, 0, 1)) ** 2 * 0.5 * heavy
    return out


def wave_impact():
    n = int(2.4 * SR); t = t_axis(n)
    boom_ = np.sin(2 * np.pi * (38 + 40 * np.exp(-t / 0.08)) * t) * np.exp(-t / 0.5)
    crash = noise_band(n, 200, 6000) * np.exp(-t / 0.6) * np.clip(t / 0.03, 0, 1) * 1.1
    return room(boom_ * 1.3 + crash, 0.4, 0.7)


def wood_snap():
    n = int(1.2 * SR); t = t_axis(n)
    pops = np.zeros(n)
    for k in range(14):
        i = int(rng.uniform(0, 0.09) * SR)
        pops[i:i + 300] += rng.uniform(0.4, 1) * np.exp(-np.arange(300) / 40) * rng.choice([-1, 1])
    body = np.sin(2 * np.pi * (180 + 160 * np.exp(-t / 0.01)) * t) * np.exp(-t / 0.05) * 0.8
    splinter = noise_band(n, 1500, 8000) * np.exp(-t / 0.12) * 0.4
    return room(signal.sosfilt(sos('band', [400, 7000], 2), pops) * 1.6 + body + splinter, 0.3, 0.4)


def splash(a=1.0, big=False):
    n = int((0.9 if big else 0.5) * SR); t = t_axis(n)
    plop = np.sin(2 * np.pi * (240 + 300 * np.exp(-t / 0.01)) * t) * np.exp(-t / 0.03) * 0.4
    wash = noise_band(n, 600, 7000) * np.exp(-t / (0.25 if big else 0.1)) * np.clip(t / 0.01, 0, 1) * 0.7
    return room((plop + wash) * a, 0.3, 0.3)


def sizzle(dur):
    n = int(dur * SR); t = t_axis(n)
    fz = noise_band(n, 3000, 11000) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t)) * 0.4
    tone = sum(np.sin(2 * np.pi * f * t) * g for f, g in [(880, 0.2), (1320, 0.15), (1760, 0.1)])
    return (fz + tone) * np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.08, 0, 1)


def main():
    os.makedirs(BUILD, exist_ok=True)
    music = load_slice()
    mono = music.mean(axis=1)
    n = len(music)
    tt = t_axis(n)
    drop = find_rise(mono, 9.0, 9.6)
    e = env_db(mono, 0.01, 16.2, 17.2)
    q = np.where(e < np.median(e) - 5)[0]
    breath0 = 16.2 + q[0] * 0.01; hit = 16.2 + (q[-1] + 1) * 0.01
    beats, period = beat_grid(mono, drop - 0.03, DUR - 0.6, 0.455, 0.485)
    grid = [b['t'] for b in beats]
    if abs(grid[0] - drop) > 0.05:
        grid = [round(drop, 3)] + [g for g in grid if g > drop + 0.2]
    pre = env_db(mono, 0.01, 8.3, 8.9)
    near = lambda x: min(grid, key=lambda b: abs(b - x))
    strokes = [g for g in grid if drop + 0.4 < g < breath0 - 0.1][::2]           # remadas en el beat (cada 2 pulsos)
    SH = dict(drop=round(drop, 3), breath=[round(breath0, 3), round(hit, 3)], grid=grid, period=round(period, 4),
              strokes=strokes, txt1=round(hit, 3), txt2=near(18.8))
    beats = [dict(t=g, s=1.0) for g in grid]

    mus = music * np.clip((DUR - tt) / 0.5, 0, 1)[:, None]                         # fade-out 20.5 - 21.0 s

    amb = np.zeros(n); pre_ = np.zeros(n); drp = np.zeros(n)
    rn = rain(9.6, 1.6, 1.0); rn *= np.clip((9.6 - t_axis(len(rn))) / 0.5, 0, 1)
    put(amb, rn, 0.0, 1.0)
    put(amb, rain(5.0, 0.4, 0.0) * np.clip((5.0 - t_axis(int(5.0 * SR))) / 3.0, 0, 1), drop - 0.1, 0.5)
    put(amb, waves(9.6) * np.clip((9.6 - t_axis(int(9.6 * SR))) / 0.4, 0, 1), 0.0, 1.0)
    put(amb, wind(9.4), 0.0, 0.6)
    for s in EV['strokes']:
        put(pre_, splash(0.9), s + 0.35); put(pre_, creak(0.6) * 0.8, s)
    put(pre_, creak(1.8), EV['tilt'][0] + 0.2, 1.2)
    put(pre_, wave_impact(), EV['wave_hit'], 1.5)
    put(pre_, wood_snap(), EV['snap'], 1.6)
    put(pre_, stone(0.9, 0.2), EV['fall'], 1.0)
    put(pre_, breath(0.8, 'out'), EV['fall'] + 0.15, 0.4)
    put(pre_, ignite(EV['join'][0] - EV['ignite'] + 0.2), EV['ignite'], 0.9)
    put(pre_, sizzle(EV['weld'][1] - EV['weld'][0]), EV['weld'][0], 1.0)
    put(pre_, shimmer(1.0, 1568, 0.8), EV['weld'][1] - 0.1, 0.7)
    put(pre_, splash(1.2, True), EV['plunge'], 1.0)
    put(drp, wave_impact() * 0.6, drop, 1.0)
    put(drp, splash(1.4, True), drop + 0.05, 1.0)
    put(drp, shimmer(2.0, 1175, 1.0), drop, 0.9)
    for s in strokes:
        put(drp, splash(0.8), s, 0.8); put(drp, bell(1760, 1.2, 1.0), s + 0.02, 0.35)
    put(drp, waves(DUR - drop, 0.35) * np.clip((DUR - drop - t_axis(int((DUR - drop) * SR))) / 0.6, 0, 1), drop, 0.5)
    put(drp, warm_swell(3.5), hit, 0.9)
    for s in [hit + 0.5, hit + 1.4, hit + 2.3]:
        put(drp, splash(0.4), s, 0.5)

    lv = lambda x, a, b: rms_db(x[int(a * SR):int(b * SR)])
    pk = lambda x: 20 * np.log10(np.max(np.abs(x)) + 1e-12)
    sat = lambda x: np.tanh(x / (np.max(np.abs(x)) + 1e-9) * 1.8) / np.tanh(1.8)
    mm = mus.mean(axis=1)
    bus = np.zeros(n)
    for x, a, b, rel, ceil in [(pre_, 0.3, 8.9, -5.0, -10.0), (amb, 0.0, 8.9, -7.0, -16.0), (drp, drop, 20.4, -15.0, -9.0)]:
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
              gain_db=round(gain, 2), lufs=i1_, true_peak=p1, pre_db=L(0.5, 8.4), drop_db=L(drop + 0.1, drop + 3),
              breath_db=L(breath0 + 0.05, hit - 0.05))
    with open(os.path.join(BUILD, 'timeline.json'), 'w') as fh:
        json.dump(tl, fh, indent=1)
    print(f'drop {drop:.3f}s | respiro {breath0:.2f}-{hit:.2f}s | periodo {period:.4f}s')
    print(f'rejilla {grid}')
    print(f'remadas {strokes} | textos {SH["txt1"]} / {SH["txt2"]}')
    print(f'ganancia {gain:+.2f} dB | pre {tl["pre_db"]} | drop {tl["drop_db"]} | respiro {tl["breath_db"]} dB')
    print(f'loudness final {i1_} LUFS | pico {p1} dBFS')


if __name__ == '__main__':
    main()
