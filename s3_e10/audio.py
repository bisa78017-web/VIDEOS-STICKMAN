"""S3 E10 (ES) - "EL ÚLTIMO VAGÓN" (soltar el miedo para no perder tu momento) - audio. Final de la temporada 3.

Pista: `beats edit/01 - Mockingbird (Slowed Edit) [Ref 1].mp3`, cortada EXACTAMENTE de 141.50 s a 163.50 s (22 s).
  0.00 - 7.40  intro nostálgica contenida: lowpass 750 Hz + recorte calculado (~-21 dB, ningún segundo pasa de -18 dB) +
               ambiente de estación nocturna (zumbido de la nave, farolas, murmullo lejano), tictac del reloj cada segundo,
               golpe del minutero, silbato lejano, cadena tensa en cada tirón y aviso mecánico de puertas cerrándose (5.5 s).
  7.50 - 7.95  bajón natural del MP3 (149.25 s): THUD seco de la cadena y los baúles al soltarlos (7.65 s).
  8.00         DROP EMOCIONAL (149.50 s del MP3): el filtro se abre al 100 %; carrera de perfil, salto al vagón, golpe de la
               puerta al cerrarse, el tren arranca y el traqueteo de los rieles acompaña hasta el viaducto al amanecer.
"""

import json
import os
import subprocess

import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BUILD = os.path.join(HERE, 'build')
MUSIC = os.path.join(ROOT, 'beats edit', '01 - Mockingbird (Slowed Edit) [Ref 1].mp3')

SR = 48000
SRC_START, SRC_END = 141.5, 163.5
DUR = SRC_END - SRC_START
INTRO = (0.0, 7.4)
DIP = (7.75, 8.0)
INTRO_G = -21.5

# guion (la imagen usa exactamente estos tiempos)
EV = dict(pulls=[0.9, 2.3, 3.7],                         # tirones de la cadena: los baúles apenas se mueven
          minute=[1.35, 2.7, 4.05, 5.4],                 # el minutero salta: 23:56 ... 23:59
          whistle=2.0, doors=[5.5, 9.35], warn=5.5, look=[4.4, 5.3], close=6.5,
          release=7.65, grab=7.72, drop=8.0, leap=8.86, inside=9.12, door_shut=9.35,
          sit=[9.7, 10.4], depart=10.5, cut=14.5)

rng = np.random.default_rng(31)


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

def tick(high=True):
    n = int(0.06 * SR); t = t_axis(n)
    f = 3200 if high else 2600
    return (np.sin(2 * np.pi * f * t) * 0.5 + noise_band(n, 2500, 8000) * 0.5) * np.exp(-t / 0.006)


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


def load_slice():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(SRC_START), '-t', str(DUR), '-i', MUSIC,
                          '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    n = int(round(DUR * SR))
    return np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]



def wind(dur):
    n = int(dur * SR); t = t_axis(n)
    x = signal.sosfilt(sos('low', 420), rng.standard_normal(n))
    gust = 0.55 + 0.45 * np.sin(2 * np.pi * 0.23 * t + 1) * np.sin(2 * np.pi * 0.11 * t)
    hi = noise_band(n, 600, 1600) * 0.12 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.31 * t))
    return (x * 1.2 + hi) * gust * np.clip(t / 0.5, 0, 1)


def bell(f0=1760, dur=1.5, a=1.0):
    n = int(dur * SR); t = t_axis(n)
    tone = sum(g * np.sin(2 * np.pi * f0 * r * t) * np.exp(-t / (dur * d)) for r, g, d in [(1, 0.5, 0.35), (2.0, 0.2, 0.2), (3.01, 0.1, 0.12), (4.2, 0.05, 0.08)])
    return room(tone * np.clip(t / 0.004, 0, 1) * a, 0.45, 0.6)


def warm_swell(dur):
    n = int(dur * SR); t = t_axis(n)
    pad = sum(np.sin(2 * np.pi * f * t + i) * g for i, (f, g) in enumerate([(110, 0.35), (165, 0.25), (220, 0.22), (277, 0.12), (330, 0.12)]))
    return pad * np.clip(t / 0.25, 0, 1) * np.exp(-t / (dur * 0.6)) * 0.6


def cold_pulse():
    n = int(0.4 * SR); t = t_axis(n)
    f = 1500 * np.exp(-t / 0.25) + 400
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.09) * 0.5 + np.sin(2 * np.pi * 2400 * t) * np.exp(-t / 0.02) * 0.15


def glass_crack():
    n = int(0.6 * SR); t = t_axis(n)
    tk = np.zeros(n)
    for k in range(18):
        i = int(rng.uniform(0, 0.08) * SR); m = 600
        f = rng.uniform(3000, 9000)
        tk[i:i + m] += np.sin(2 * np.pi * f * np.arange(m) / SR) * np.exp(-np.arange(m) / rng.uniform(60, 200)) * rng.uniform(0.3, 1)
    thud = np.sin(2 * np.pi * (90 + 80 * np.exp(-t / 0.01)) * t) * np.exp(-t / 0.05)
    return room(tk * 0.8 + thud * 0.8 + np.pad(crack(1.0), (0, max(0, n - int(0.5 * SR))))[:n] * 0.6, 0.35, 0.4)


def shatter():
    n = int(2.2 * SR); t = t_axis(n)
    out = noise_band(n, 2000, 12000) * np.exp(-t / 0.18) * 0.6
    for k in range(70):
        i = int(abs(rng.normal(0, 0.25)) * SR); m = int(0.25 * SR)
        if i + m >= n: continue
        f = rng.uniform(2500, 11000)
        out[i:i + m] += np.sin(2 * np.pi * f * np.arange(m) / SR) * np.exp(-np.arange(m) / rng.uniform(300, 2500)) * rng.uniform(0.1, 0.5)
    return room(out, 0.5, 0.6)


def solidify(f0=880):
    n = int(1.0 * SR); t = t_axis(n)
    thump = np.sin(2 * np.pi * (70 + 60 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.12) * 0.7
    return thump + bell(f0, 1.0, 0.6)[:n] + noise_band(n, 4000, 10000) * np.exp(-t / 0.05) * 0.2





def step(a=1.0, hard=False):
    n = int(0.14 * SR); t = t_axis(n)
    tone = np.sin(2 * np.pi * (140 if hard else 180) * t) * (0.5 if hard else 0.3)
    return room((noise_band(n, 1500, 6500) * 0.5 + tone) * np.exp(-t / (0.016 if hard else 0.012)) * a, 0.25)


def breath(dur, kind):
    n = int(dur * SR); t = t_axis(n)
    u = t / dur
    env = np.sin(np.pi * np.clip(u, 0, 1)) ** (0.8 if kind == 'out' else 1.4)
    x = rng.standard_normal(n)
    form = sum(a * signal.sosfilt(sos('band', [f * 0.8, f * 1.25], 2), x) for f, a in [(650, 1.0), (1250, 0.7), (2600, 0.45), (4500, 0.2)])
    return form * env * 0.5


def trophy_shine(dur=1.2, f0=2637):
    """Brillo metálico de trofeo: campanitas agudas + destello."""
    return shimmer(dur, f0, 1.0) + bell(f0 * 1.5, dur, 0.4)[:int(dur * SR)]


def clang():
    """Barrotes pesados que caen y cierran: golpe metálico inarmónico + sub + cola de resonancia."""
    n = int(2.2 * SR); t = t_axis(n)
    parts = [(117, 1.0, 0.9), (283, 0.7, 0.7), (431, 0.6, 0.5), (697, 0.45, 0.35), (1043, 0.3, 0.25), (1577, 0.2, 0.18)]
    metal = sum(g * np.sin(2 * np.pi * f * t + rng.random() * 6) * np.exp(-t / d) for f, g, d in parts)
    hit = noise_band(n, 800, 7000) * np.exp(-t / 0.02) * 1.2
    sub = np.sin(2 * np.pi * (45 + 40 * np.exp(-t / 0.03)) * t) * np.exp(-t / 0.35) * 1.3
    return room(metal * 0.6 + hit + sub, 0.35, 0.6)


def rattle():
    """Sacudir barrotes: varios golpes metálicos cortos."""
    out = np.zeros(int(0.6 * SR))
    for k in range(4):
        m = int(0.4 * SR); tt = t_axis(m)
        f = rng.uniform(300, 900)
        c = (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 2.76 * tt)) * np.exp(-tt / 0.06) + noise_band(m, 1500, 6000) * np.exp(-tt / 0.01)
        put(out, c, k * 0.06 + rng.uniform(0, 0.02), rng.uniform(0.4, 1.0))
    return room(out, 0.3, 0.3)


def key_turn():
    n = int(0.5 * SR); t = t_axis(n)
    c1 = noise_band(n, 2000, 8000) * np.exp(-t / 0.006)
    c2 = np.roll(noise_band(n, 1200, 5000) * np.exp(-t / 0.01), int(0.12 * SR))
    return room(c1 * 0.6 + c2 * 0.8, 0.2) + bell(1760, 0.5, 0.3)[:n]


def door_open(dur=1.6):
    """Puerta pesada que se abre: crujido grave + golpe del marco + aire exterior que entra."""
    n = int(dur * SR); t = t_axis(n)
    f = 70 + 40 * np.sin(2 * np.pi * 1.3 * t)
    tone = signal.sawtooth(np.cumsum(2 * np.pi * f / SR)) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 7 * t)))
    creak = signal.sosfilt(sos('band', [120, 1200], 2), tone) * np.clip(t / 0.1, 0, 1) * np.exp(-t / 0.7) * 0.5
    air = whoosh(dur, True) * 0.6
    return creak + air


def kicks(mono, lo, hi, pct=93):
    """Bombos reales del MP3: picos del flujo de energía en 35-110 Hz."""
    y = signal.sosfilt(sos('band', [35, 110], 4), mono)
    hop = int(0.005 * SR); n = len(y) // hop
    le = np.log(np.sqrt((y[:n * hop].reshape(n, hop) ** 2).mean(1)) + 1e-6)
    f = np.convolve(np.maximum(0, np.diff(le, prepend=le[0])), np.ones(3) / 3, 'same')
    pk, pr = signal.find_peaks(f, height=np.percentile(f, pct), distance=int(0.2 / 0.005))
    out = []
    mx = pr['peak_heights'][(pk * 0.005 > lo)].max()
    for p, h in zip(pk, pr['peak_heights']):
        if lo <= p * 0.005 <= hi:
            out.append(dict(t=round(p * 0.005, 3), s=round(float(min(1.0, h / mx * 1.3)), 3)))
    return out


def ignite(dur):
    n = int(dur * SR); t = t_axis(n); u = t / dur
    tone = sum(g * np.sin(2 * np.pi * f * (1 + 0.04 * u) * t) for f, g in [(660, 0.3), (990, 0.22), (1320, 0.16), (1980, 0.08)])
    fizz = noise_band(n, 3000, 9000) * 0.08 * (0.6 + 0.4 * np.sin(2 * np.pi * 13 * t))
    return (tone + fizz) * u ** 2 * np.clip((dur - t) / 0.05, 0, 1)


def level_ride(x, mono, lo, hi, target, keep, max_up=8.0, max_dn=-5.0):
    """Nivelación lenta: ventana RMS de 0.5 s -> ganancia suave hacia target, sin tocar `keep` (micro-respiro)."""
    tt = t_axis(len(mono))
    hop = int(0.05 * SR); n = len(mono) // hop
    e = np.sqrt(np.convolve((mono[:n * hop].reshape(n, hop) ** 2).mean(1), np.ones(10) / 10, 'same')) + 1e-9
    g = np.clip(target - 20 * np.log10(e), max_dn, max_up)
    tc = (np.arange(n) + 0.5) * hop / SR
    g = np.where((tc >= lo) & (tc <= hi), g, 0.0)
    g = np.where((tc >= keep[0]) & (tc <= keep[1]), 0.0, g)
    g = np.convolve(g, np.ones(8) / 8, 'same')
    gs = np.interp(tt, tc, g)
    return x * (10 ** (gs / 20))[:, None]


def alarm(dur):
    """Alarma digital suave de las 06:00 que se va apagando."""
    n = int(dur * SR); t = t_axis(n)
    gate = ((t % 0.5) < 0.09) | (((t % 0.5) > 0.14) & ((t % 0.5) < 0.23))
    tone = np.sin(2 * np.pi * 1568 * t) * 0.6 + np.sin(2 * np.pi * 3136 * t) * 0.15
    return tone * gate * np.exp(-t / (dur * 0.45)) * np.clip(t / 0.02, 0, 1)


def clic():
    n = int(0.25 * SR); t = t_axis(n)
    tk = (np.sin(2 * np.pi * 4200 * t) * 0.6 + noise_band(n, 3500, 11000) * 0.6) * np.exp(-t / 0.0025)
    ring = np.sin(2 * np.pi * 2900 * t) * np.exp(-t / 0.05) * 0.18
    return room(tk + ring, 0.35, 0.4)


def domino_hit(size):
    """size 0..1: tic (pequeño, agudo) -> clac -> THUM -> BOOM (grave, largo)."""
    n = int((0.25 + 1.8 * size) * SR); t = t_axis(n)
    f = 2600 * (1 - size) ** 2 + 45 + 60 * (1 - size)
    body = np.sin(2 * np.pi * (f + f * 0.8 * np.exp(-t / 0.02)) * t) * np.exp(-t / (0.02 + 0.5 * size))
    click = noise_band(n, 800 + 3000 * (1 - size), 9000) * np.exp(-t / (0.004 + 0.02 * size)) * (1 - 0.6 * size)
    sub = np.sin(2 * np.pi * (38 + 20 * np.exp(-t / 0.1)) * t) * np.exp(-t / (0.2 + 0.8 * size)) * size
    return room(body + click + sub * 1.2, 0.2 + 0.4 * size, 0.2 + 0.8 * size)


def crumble(dur):
    n = int(dur * SR); out = rumble(dur) * 0.8
    for c in rng.uniform(0, dur * 0.8, 70):
        put(out, stone(rng.uniform(0.4, 1.0), rng.uniform(0.5, 1.2)), c, rng.uniform(0.2, 0.6))
    return out




def porcelain_creak(dur):
    """Piedra y porcelana crujiendo bajo el peso: roce grave + chasquidos finos."""
    n = int(dur * SR); t = t_axis(n)
    grind = signal.sosfilt(sos('band', [60, 600], 2), rng.standard_normal(n)) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.7 * t) ** 2)
    out = grind * 0.8
    for c in rng.uniform(0, dur - 0.1, int(dur * 5)):
        m = int(0.06 * SR); tt = t_axis(m); f = rng.uniform(2500, 6000)
        put(out, np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.008) * rng.uniform(0.2, 0.6), c)
    return out * np.clip(t / 0.3, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)


def heavy_step(a=1.0):
    n = int(0.5 * SR); t = t_axis(n)
    thud = np.sin(2 * np.pi * (55 + 40 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.12)
    return room((thud + noise_band(n, 200, 1500) * np.exp(-t / 0.03) * 0.4) * a, 0.35, 0.4)


def pant(dur):
    """Respiración agitada (inspiración/espiración rápidas)."""
    out = np.zeros(int(dur * SR)); s = 0.0; k = 0
    while s < dur - 0.3:
        d = 0.28 if k % 2 == 0 else 0.34
        put(out, breath(d, 'in' if k % 2 == 0 else 'out'), s, 0.7 if k % 2 else 0.55); s += d + 0.04; k += 1
    return out


def release_hands():
    """Manos que se abren y sueltan la losa: roce de tela + piedra que se despega."""
    n = int(0.4 * SR); t = t_axis(n)
    return (noise_band(n, 800, 5000) * np.exp(-t / 0.08) * 0.5 + np.sin(2 * np.pi * 90 * t) * np.exp(-t / 0.06) * 0.4)


def smash():
    """Estallido seco de porcelana/piedra contra el suelo."""
    out = np.zeros(int(2.0 * SR))
    put(out, stone(1.4, 0.8), 0.0, 1.0)
    put(out, shatter(), 0.0, 0.9)
    put(out, glass_crack(), 0.005, 0.6)
    for c in np.abs(rng.normal(0.25, 0.18, 26)):
        m = int(0.08 * SR); tt = t_axis(m); f = rng.uniform(1800, 7000)
        put(out, (np.sin(2 * np.pi * f * tt) + noise_band(m, 2000, 9000) * 0.6) * np.exp(-tt / 0.01) * rng.uniform(0.1, 0.4), 0.15 + c)
    return out


def light_step(i):
    """Paso ligero en el bombo, con un brillo dorado sutil."""
    out = step(0.6) * 1.2
    put(out, bell(1320 * 2 ** ((i % 6) / 12), 0.6, 0.12)[:len(out)], 0.0)
    return out


def ecg_beep(f=1000, dur=0.08, a=1.0):
    n = int(dur * SR); t = t_axis(n)
    return np.sin(2 * np.pi * f * t) * np.clip(t / 0.003, 0, 1) * np.clip((dur - t) / 0.01, 0, 1) * a


def anxious_ecg(dur):
    """Monitor de ansiedad: pitidos rápidos e irregulares (~2.6/s)."""
    out = np.zeros(int(dur * SR)); s_ = 0.05
    while s_ < dur - 0.1:
        put(out, ecg_beep(1250, 0.06, 0.8), s_); s_ += 0.36 + rng.uniform(-0.06, 0.06)
    return out


def calm_beep():
    """BEEP limpio y largo de ECG que se calma."""
    n = int(0.42 * SR); t = t_axis(n)
    return room(np.sin(2 * np.pi * 988 * t) * np.clip(t / 0.005, 0, 1) * np.exp(-t / 0.25) * 0.9, 0.3, 0.5)


def click():
    n = int(0.2 * SR); t = t_axis(n)
    tk = (np.sin(2 * np.pi * 3200 * t) * 0.6 + noise_band(n, 2500, 9000) * 0.7) * np.exp(-t / 0.004)
    thump = np.sin(2 * np.pi * (120 + 60 * np.exp(-t / 0.01)) * t) * np.exp(-t / 0.03) * 0.6
    return room(tk + thump, 0.25, 0.3)


def tense_breath(dur):
    out = np.zeros(int(dur * SR)); s_ = 0.0; k = 0
    while s_ < dur - 0.4:
        d = 0.38 if k % 2 == 0 else 0.46
        put(out, breath(d, 'in' if k % 2 == 0 else 'out'), s_, 0.5 if k % 2 else 0.45); s_ += d + 0.12; k += 1
    return out


def cup_clink():
    n = int(0.8 * SR); t = t_axis(n)
    tone = sum(g * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, g, d in [(2900, 0.5, 0.18), (4400, 0.3, 0.1), (6100, 0.15, 0.06)])
    return room(tone * np.clip(t / 0.002, 0, 1), 0.3, 0.3)


def dawn_air(dur):
    n = int(dur * SR); t = t_axis(n)
    out = wind(dur) * 0.5
    for c in rng.uniform(0.5, dur - 0.5, int(dur * 0.8)):
        m = int(0.18 * SR); tt = t_axis(m); f0 = rng.uniform(2800, 4200)
        chirp = np.sin(2 * np.pi * np.cumsum(f0 + 900 * np.sin(2 * np.pi * 14 * tt)) / SR) * np.sin(np.pi * tt / 0.18) ** 2
        put(out, chirp * 0.1, c)
    return out * np.clip(t / 1.0, 0, 1)


def soft_step(a=1.0):
    n = int(0.25 * SR); t = t_axis(n)
    return room((np.sin(2 * np.pi * (90 + 40 * np.exp(-t / 0.01)) * t) * 0.5 + noise_band(n, 300, 2500) * 0.3) * np.exp(-t / 0.04) * a, 0.3, 0.3)



def clock_ticks(dur):
    """Tictac nocturno de reloj digital: un tic seco y suave cada medio segundo."""
    out = np.zeros(int(dur * SR)); s_ = 0.1; k = 0
    while s_ < dur - 0.1:
        n = int(0.04 * SR); t = t_axis(n)
        f = 2400 if k % 2 == 0 else 1900
        put(out, room(np.sin(2 * np.pi * f * t) * np.exp(-t / 0.006) * 0.6 + noise_band(n, 3000, 8000) * np.exp(-t / 0.002) * 0.3, 0.15, 0.2), s_)
        s_ += 0.5; k += 1
    return out


def grow_thud(size):
    """Golpe grave que crece con la sombra."""
    n = int((0.6 + 0.8 * size) * SR); t = t_axis(n)
    f = 52 + 30 * (1 - size)
    body = np.sin(2 * np.pi * (f + 40 * np.exp(-t / 0.03)) * t) * np.exp(-t / (0.12 + 0.3 * size))
    return room(body * (0.5 + 0.5 * size) + rumble(n / SR) * 0.25 * size * np.exp(-t / 0.4), 0.3, 0.4)


def monster_burst():
    n = int(1.2 * SR); t = t_axis(n)
    sub = np.sin(2 * np.pi * (34 + 50 * np.exp(-t / 0.06)) * t) * np.exp(-t / 0.35)
    growl = signal.sosfilt(sos('band', [70, 420], 2), rng.standard_normal(n)) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t)) * np.exp(-t / 0.25)
    return room(sub + growl * 2.5, 0.35, 0.5)


def hour_hit():
    """Salto de hora: golpe grave + doble pitido de reloj digital."""
    out = grow_thud(1.0) * 0.8
    for d in (0.0, 0.14):
        put(out, ecg_beep(1568, 0.07, 0.6), d)
    return out


def rain(dur):
    """Lluvia: siseo ancho + gotas sueltas sobre charcos."""
    n = int(dur * SR); t = t_axis(n)
    out = noise_band(n, 1200, 9000) * 0.35 + noise_band(n, 300, 1200) * 0.15
    for c in rng.uniform(0.05, dur - 0.1, int(dur * 26)):
        m = int(0.03 * SR); tt = t_axis(m)
        put(out, np.sin(2 * np.pi * rng.uniform(1800, 4200) * tt) * np.exp(-tt / 0.004) * rng.uniform(0.1, 0.35), c)
    return out * np.clip(t / 0.25, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)


def lamp_hum(dur):
    n = int(dur * SR); t = t_axis(n)
    hum = sum(g * np.sin(2 * np.pi * f * t) for f, g in [(100, 0.3), (200, 0.12), (300, 0.05)])
    return (hum + noise_band(n, 200, 900) * 0.2) * np.clip(t / 0.3, 0, 1) * np.clip((dur - t) / 0.2, 0, 1)


def murmur(dur):
    """Murmullo de café: voces lejanas = ruido formántico que fluctúa."""
    n = int(dur * SR); t = t_axis(n)
    x = rng.standard_normal(n)
    form = sum(a * signal.sosfilt(sos('band', [f * 0.8, f * 1.25], 2), x) for f, a in [(400, 1.0), (900, 0.6), (2200, 0.25)])
    mod = 0.55 + 0.45 * np.abs(np.sin(2 * np.pi * 2.7 * t) * np.sin(2 * np.pi * 1.1 * t + 1))
    return form * mod * 0.4 * np.clip(t / 0.3, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)


def count_roll(steps, dur):
    """Contador que sube: tics suaves y rápidos, el último un poco más brillante."""
    out = np.zeros(int((dur + 0.1) * SR))
    for k in range(steps):
        a = 0.35 + 0.65 * (k == steps - 1)
        put(out, tick(k == steps - 1) * a, dur * (k / max(1, steps - 1)) ** 0.7)
    return out


def knock(a=1.0):
    """TOC suave de nudillos en una puerta de madera."""
    n = int(0.35 * SR); t = t_axis(n)
    body = np.sin(2 * np.pi * (165 + 60 * np.exp(-t / 0.006)) * t) * np.exp(-t / 0.045)
    wood = noise_band(n, 350, 2200) * np.exp(-t / 0.012) * 0.7
    return room((body + wood) * a, 0.35, 0.35)


def warm_door(dur=2.0):
    """Puerta que se abre despacio: crujido cálido + aire tibio que entra."""
    n = int(dur * SR); t = t_axis(n)
    f = 95 + 35 * np.sin(2 * np.pi * 0.9 * t)
    tone = signal.sawtooth(np.cumsum(2 * np.pi * f / SR)) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 5 * t)))
    creak = signal.sosfilt(sos('band', [150, 1400], 2), tone) * np.clip(t / 0.1, 0, 1) * np.exp(-t / 0.6) * 0.35
    return creak + whoosh(dur, True) * 0.4 * np.exp(-t / (dur * 0.7))


def clank_hiss(a=1.0):
    """Bombeo de palanca: golpe metálico inarmónico + siseo de vapor."""
    n = int(0.9 * SR); t = t_axis(n)
    metal = sum(g * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, g, d in [(310, 0.5, 0.12), (523, 0.35, 0.09), (871, 0.25, 0.07), (1460, 0.15, 0.05), (2310, 0.08, 0.03)])
    thud = np.sin(2 * np.pi * (70 + 60 * np.exp(-t / 0.01)) * t) * np.exp(-t / 0.06) * 0.6
    hiss = noise_band(n, 2500, 9000) * np.clip((t - 0.05) / 0.04, 0, 1) * np.exp(-np.maximum(0, t - 0.05) / 0.25) * 0.35
    return room((metal + thud) * np.clip(t / 0.001, 0, 1) + hiss, 0.35, 0.35) * a


def coin(a=1.0):
    out = np.zeros(int(0.6 * SR))
    for k, (d, g) in enumerate([(0.0, 1.0), (0.11, 0.5), (0.19, 0.25), (0.24, 0.12)]):
        n = int(0.15 * SR); t = t_axis(n)
        put(out, sum(gg * np.sin(2 * np.pi * f * t) * np.exp(-t / 0.05) for f, gg in [(3950, 0.5), (5870, 0.3), (8100, 0.12)]) * g, d)
    return room(out, 0.4, 0.3) * a


def steam(dur):
    n = int(dur * SR); t = t_axis(n)
    x = noise_band(n, 400, 6000) * 0.25 + signal.sosfilt(sos('low', 300), rng.standard_normal(n)) * 0.6
    puff = 0.6 + 0.4 * np.sin(2 * np.pi * 0.37 * t) ** 2
    return x * puff * np.clip(t / 0.5, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)


def hall_hum(dur):
    n = int(dur * SR); t = t_axis(n)
    return (sum(g * np.sin(2 * np.pi * f * t + i) for i, (f, g) in enumerate([(50, 0.4), (100, 0.2), (150, 0.1)])) + noise_band(n, 60, 300) * 0.3) * np.clip(t / 0.4, 0, 1)


def metal_step(a=1.0):
    n = int(0.2 * SR); t = t_axis(n)
    tone = sum(g * np.sin(2 * np.pi * f * t) for f, g in [(420, 0.4), (1130, 0.2), (2450, 0.1)])
    return room((tone + noise_band(n, 1500, 6000) * 0.5) * np.exp(-t / 0.025) * a, 0.3, 0.25)


def ratchet(dur):
    out = np.zeros(int((dur + 0.1) * SR)); k = 0; s_ = 0.0
    while s_ < dur:
        n = int(0.02 * SR); t = t_axis(n)
        put(out, (noise_band(n, 1800, 7000) * 0.7 + np.sin(2 * np.pi * 900 * t) * 0.4) * np.exp(-t / 0.004) * (0.5 + 0.5 * s_ / dur), s_)
        s_ += 0.035 * (1 - 0.4 * s_ / dur); k += 1
    return out


def krank_clack():
    """Válvula que encaja: golpe metálico grave y seco + chasquido + reverb de nave."""
    n = int(1.4 * SR); t = t_axis(n)
    sub = np.sin(2 * np.pi * (48 + 90 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.18)
    metal = sum(g * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, g, d in [(180, 0.6, 0.25), (397, 0.45, 0.18), (733, 0.3, 0.12), (1190, 0.2, 0.08), (2010, 0.12, 0.05)])
    click = noise_band(n, 2000, 9000) * np.exp(-t / 0.006) * 1.2
    return room(sub + metal + click, 0.45, 0.6)


def motor_start(dur):
    """Motor propio que arranca: zumbido cálido que sube de tono y se queda girando."""
    n = int(dur * SR); t = t_axis(n)
    f = 42 + 38 * (1 - np.exp(-t / 0.7))
    ph = np.cumsum(2 * np.pi * f / SR)
    body = signal.sosfilt(sos('low', 900), signal.sawtooth(ph) * 0.5 + np.sin(ph * 2) * 0.3) * (0.7 + 0.3 * np.sin(2 * np.pi * 6 * t))
    return body * np.clip(t / 0.15, 0, 1) * np.clip((dur - t) / 0.6, 0, 1)


def engine_rev(dur, a=1.0):
    """Acelerón brusco: motor pequeño que sube de vueltas."""
    n = int(dur * SR); t = t_axis(n); u = t / dur
    f = 55 + 170 * u ** 0.7
    ph = np.cumsum(2 * np.pi * f / SR)
    body = signal.sawtooth(ph) * 0.5 + np.sin(ph * 2) * 0.3 + noise_band(n, 300, 2000) * 0.15
    return signal.sosfilt(sos('low', 2500), body) * np.clip(t / 0.03, 0, 1) * np.clip((dur - t) / 0.08, 0, 1) * a


def screech(dur=0.6):
    """SKRRR!: chirrido de neumático."""
    n = int(dur * SR); t = t_axis(n)
    f = 2300 + 300 * np.sin(2 * np.pi * 9 * t) - 600 * t / dur
    tone = np.sin(np.cumsum(2 * np.pi * f / SR)) * 0.5 + np.sin(np.cumsum(2 * np.pi * f * 1.5 / SR)) * 0.2
    return room((tone + noise_band(n, 1500, 7000) * 0.6) * np.clip(t / 0.02, 0, 1) * np.clip((dur - t) / 0.12, 0, 1), 0.25, 0.3)


def clinks(k, dur=1.2):
    """Esferas doradas que rebotan en el asfalto."""
    out = np.zeros(int(dur * SR))
    for i in range(k):
        t0 = 0.15 + rng.uniform(0, 0.35)
        for b in range(3):
            m = int(0.12 * SR); tt = t_axis(m); f = rng.uniform(2600, 4200)
            put(out, sum(g * np.sin(2 * np.pi * f * r * tt) for r, g in [(1, 0.5), (2.7, 0.2)]) * np.exp(-tt / 0.03) * 0.6 ** b, t0 + 0.18 * b * (1 - 0.3 * b))
    return room(out, 0.3, 0.3)


def sputter(dur):
    """Motor que se ahoga: explosiones irregulares que se espacian y mueren."""
    out = np.zeros(int(dur * SR)); s_ = 0.0; gap = 0.05
    while s_ < dur - 0.1:
        m = int(0.08 * SR); tt = t_axis(m)
        put(out, (np.sin(2 * np.pi * (60 + 40 * rng.random()) * tt) + noise_band(m, 200, 1500) * 0.6) * np.exp(-tt / 0.03) * (1 - s_ / dur), s_)
        s_ += gap; gap *= 1.35 + rng.uniform(0, 0.2)
    return out


def hiss(dur):
    n = int(dur * SR); t = t_axis(n)
    return noise_band(n, 1500, 8000) * np.exp(-t / (dur * 0.5)) * np.clip(t / 0.05, 0, 1) * 0.6


def idle_hum(dur):
    n = int(dur * SR); t = t_axis(n)
    return (np.sin(2 * np.pi * 70 * t) * 0.4 + np.sin(2 * np.pi * 140 * t) * 0.15 + noise_band(n, 100, 400) * 0.2) * np.clip(t / 0.3, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)


def green_ding(i):
    return bell(1047 * 2 ** ([0, 4, 7, 12, 16, 19][i % 6] / 12), 1.0, 0.7)


def plate_set(w):
    """Plato o caja que se apoya en la pila: clac de cerámica + golpe sordo cada vez más pesado."""
    n = int(0.45 * SR); t = t_axis(n)
    clac = sum(g * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, g, d in [(1900 - 300 * w, 0.4, 0.05), (3100, 0.25, 0.03), (4700, 0.12, 0.02)])
    thud = np.sin(2 * np.pi * (70 + 30 * np.exp(-t / 0.02)) * t) * np.exp(-t / (0.06 + 0.06 * w)) * (0.3 + 0.7 * w)
    return room((clac * (1 - 0.4 * w) + thud + noise_band(n, 300, 3000) * np.exp(-t / 0.02) * 0.3) * np.clip(t / 0.001, 0, 1), 0.3, 0.3)


def notif():
    """Notificación fría del celular (dos tonos)."""
    out = np.zeros(int(0.5 * SR))
    for t0, f in [(0.0, 1568), (0.11, 2093)]:
        m = int(0.25 * SR); tt = t_axis(m)
        put(out, (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt)) * np.exp(-tt / 0.07) * 0.5, t0)
    return out


def wash(dur=0.5):
    n = int(dur * SR); t = t_axis(n)
    return noise_band(n, 1500, 7000) * np.sin(np.pi * t / dur) ** 2 * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t)) * 0.4


def steam_soft(dur):
    n = int(dur * SR); t = t_axis(n)
    return noise_band(n, 3000, 9000) * 0.12 * np.clip(t / 0.8, 0, 1) * np.clip((dur - t) / 0.8, 0, 1)


def grunt_breath(dur, a=1.0):
    """Respiración intensa de esfuerzo (sin voz): ráfagas de aire filtrado."""
    out = np.zeros(int((dur + 0.4) * SR)); s_ = 0.0; i = 0
    while s_ < dur:
        m = int(0.32 * SR); tt = t_axis(m)
        put(out, noise_band(m, 500 + 300 * (i % 2), 3200) * np.sin(np.pi * tt / 0.32) ** 1.5 * (0.6 + 0.4 * (i % 2)) * a, s_)
        s_ += 0.36 - 0.1 * s_ / max(dur, 0.1); i += 1
    return out


def bar_creak(dur, a=1.0):
    """La barra de acero cruje bajo el peso: chirrido grave que se tuerce."""
    n = int(dur * SR); t = t_axis(n)
    f = 140 + 40 * np.sin(2 * np.pi * 0.9 * t) + 25 * rng.standard_normal(n).cumsum() / np.sqrt(np.arange(1, n + 1)) * 0.1
    tone = np.sin(np.cumsum(2 * np.pi * f / SR)) * 0.5 + np.sin(np.cumsum(2 * np.pi * f * 2.73 / SR)) * 0.25
    return room(tone * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 3.1 * t))) * np.clip(t / 0.1, 0, 1) * np.clip((dur - t) / 0.2, 0, 1) * a, 0.4, 0.4)


def land_thud(a=1.0):
    """Golpe sordo al caer en el piso de abajo + polvo."""
    n = int(0.9 * SR); t = t_axis(n)
    sub = np.sin(2 * np.pi * (45 + 60 * np.exp(-t / 0.03)) * t) * np.exp(-t / 0.16)
    return room((sub + noise_band(n, 200, 2500) * np.exp(-t / 0.05) * 0.5) * a, 0.35, 0.5)


def bar_clang(a=1.0):
    """Pie que se apoya en la barra de acero: clang con remaches."""
    n = int(1.2 * SR); t = t_axis(n)
    metal = sum(g * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, g, d in [(310, 0.5, 0.35), (742, 0.35, 0.25), (1365, 0.2, 0.15), (2210, 0.12, 0.08)])
    return room((metal + noise_band(n, 2000, 8000) * np.exp(-t / 0.005) * 0.8) * a, 0.4, 0.6)


def buckle_snap():
    n = int(0.25 * SR); t = t_axis(n)
    cl = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / d) * g for f, d, g in [(3100, 0.012, 0.6), (5200, 0.006, 0.4), (1800, 0.02, 0.3)])
    tr = noise_band(n, 2500, 9000) * np.exp(-t / 0.004)
    cl2 = np.zeros(n); i = int(0.045 * SR); cl2[i:] = cl[:n - i] * 0.6
    return room(cl + tr + cl2, 0.25, 0.15)


def far_impact(a=1.0):
    n = int(2.2 * SR); t = t_axis(n)
    body = noise_band(n, 25, 160) * np.exp(-t / 0.5) * np.clip(t / 0.03, 0, 1)
    sub = np.sin(2 * np.pi * (32 + 20 * np.exp(-t / 0.1)) * t) * np.exp(-t / 0.6) * 0.8
    return room((body + sub) * a, 0.6, 0.9)


def knee_creak():
    n = int(0.45 * SR); t = t_axis(n)
    pops = np.zeros(n)
    for k in range(7):
        i = int(rng.uniform(0.02, 0.3) * SR)
        pops[i:i + 300] += rng.uniform(0.4, 1) * np.exp(-np.arange(300) / 50)
    return signal.sosfilt(sos('band', [400, 2600], 2), pops) * 0.9 + noise_band(n, 200, 900) * np.exp(-((t - 0.18) / 0.12) ** 2) * 0.2


def chain_clank(a=1.0, n_links=6):
    out = np.zeros(int(0.7 * SR))
    for k in range(n_links):
        m = int(0.12 * SR); tt = t_axis(m); f = rng.uniform(1800, 4200)
        c = sum(np.sin(2 * np.pi * f * r * tt) * g for r, g in [(1, 0.5), (1.47, 0.3), (2.3, 0.2)]) * np.exp(-tt / rng.uniform(0.02, 0.05))
        put(out, c * rng.uniform(0.4, 1.0), rng.uniform(0, 0.35))
    return room(out * a, 0.3, 0.3)


def chain_strain(dur=0.8):
    n = int(dur * SR); t = t_axis(n)
    creak = signal.sosfilt(sos('band', [300, 1600], 2), rng.standard_normal(n)) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * t)) * np.sin(np.pi * t / dur)
    scrape = noise_band(n, 80, 600) * np.sin(np.pi * t / dur) ** 2 * 0.6
    out = creak * 0.5 + scrape
    put(out, chain_clank(0.6, 3) * 0.5, 0.0)
    return out


def door_chime():
    out = np.zeros(int(1.6 * SR))
    for i, f in enumerate([988, 784, 988, 784]):
        m = int(0.3 * SR); tt = t_axis(m)
        put(out, np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.18) * 0.5 + np.sin(2 * np.pi * f * 2 * tt) * np.exp(-tt / 0.08) * 0.15, i * 0.32)
    return room(out, 0.35, 0.4)


def door_slide(dur):
    n = int(dur * SR); t = t_axis(n)
    motor = np.sin(2 * np.pi * (180 + 20 * np.sin(2 * np.pi * 3 * t)) * t) * 0.15 + noise_band(n, 200, 1200) * 0.35
    return motor * np.clip(t / 0.1, 0, 1) * np.clip((dur - t) / 0.1, 0, 1)


def door_shut():
    n = int(0.9 * SR); t = t_axis(n)
    thump = np.sin(2 * np.pi * (70 + 60 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.12)
    rub = noise_band(n, 800, 5000) * np.exp(-t / 0.03) * 0.4
    return room(thump + rub + np.sin(2 * np.pi * 1400 * t) * np.exp(-t / 0.05) * 0.1, 0.4, 0.4)


def whistle(dur=1.6, f0=1250):
    n = int(dur * SR); t = t_axis(n)
    env = np.clip(t / 0.12, 0, 1) * np.clip((dur - t) / 0.4, 0, 1)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.5 * t)
    tone = sum(g * np.sin(2 * np.pi * np.cumsum(f0 * r * vib) / SR) for r, g in [(1, 0.5), (1.26, 0.35), (1.5, 0.25), (2, 0.1)])
    return room((tone + noise_band(n, 1500, 5000) * 0.15) * env, 0.6, 1.2)


def clock_clunk():
    n = int(0.4 * SR); t = t_axis(n)
    return room(np.sin(2 * np.pi * (300 + 200 * np.exp(-t / 0.01)) * t) * np.exp(-t / 0.05) * 0.6 + noise_band(n, 1000, 6000) * np.exp(-t / 0.01) * 0.4, 0.5, 0.6)


def rails(dur, t0_speed=0.0, beats=None):
    """Traqueteo de rieles: pares de golpes (clac-clac) que se aceleran con el tren."""
    n = int(dur * SR); out = np.zeros(n)
    for b in beats or []:
        if b < dur:
            for dt, a in [(0.0, 1.0), (0.11, 0.7)]:
                m = int(0.12 * SR); tt = t_axis(m)
                c = (np.sin(2 * np.pi * (140 + 80 * np.exp(-tt / 0.01)) * tt) * 0.6 + noise_band(m, 1500, 6000) * 0.4) * np.exp(-tt / 0.025)
                put(out, c * a, b + dt)
    rumble_ = signal.sosfilt(sos('low', 180), rng.standard_normal(n)) * 0.5
    return room(out, 0.25, 0.25) + rumble_ * np.clip(t_axis(n) / 1.5, 0, 1)


def main():
    os.makedirs(BUILD, exist_ok=True)
    music = load_slice()
    mono = music.mean(axis=1)
    n = len(music)
    tt = t_axis(n)
    drop = EV['drop']
    K = kicks(mono, drop - 0.03, DUR - 0.2, 80)
    kt = [k['t'] for k in K]
    near = lambda x, lo=0.0: min([k for k in kt if k > lo], key=lambda k: abs(k - x))
    txt1 = near(15.7, 15.0)
    txt2 = near(18.4, txt1 + 1.8)
    glow = [k for k in kt if 14.5 <= k < 22.0]
    EV['run_steps'] = [round(drop + 0.07 + 0.16 * i, 3) for i in range(5)]
    EV['ticks'] = [float(s) for s in range(0, 8)]

    lp = np.stack([signal.sosfiltfilt(sos('low', 750, 2), music[:, c]) for c in range(2)], 1)
    lp_sec = max(rms_db(lp[int(s * SR):int((s + 1) * SR)].mean(1)) for s in range(7))
    intro_g = INTRO_G - lp_sec
    xf = np.clip((tt - (drop - 0.03)) / 0.05, 0, 1)[:, None]          # el filtro se abre al 100 % en el drop
    mus = lp * 10 ** (intro_g / 20) * (1 - xf) + music * xf
    mus = level_ride(mus, mus.mean(1), 0.0, 7.4, INTRO_G, (0, 0), max_up=3.0, max_dn=-5.0)
    mm0 = mus.mean(1); post_ref = np.median([rms_db(mm0[int(s * SR):int((s + 1) * SR)]) for s in range(9, 22)])
    for _ in range(4):
        mus = level_ride(mus, mus.mean(1), drop + 0.05, DUR, post_ref, (0, 0), max_up=8.0, max_dn=-3.0)
    mus *= np.clip((DUR - tt) / 0.06, 0, 1)[:, None]

    pre = np.zeros(n); drp = np.zeros(n)
    put(pre, hall_hum(8.0), 0.0, 0.25)
    put(pre, murmur(8.0), 0.0, 0.18)
    put(pre, wind(8.0), 0.0, 0.2)
    for s_ in EV['ticks']:
        put(pre, tick(s_ % 2 == 0), s_ + 0.02, 0.35)
    for m_ in EV['minute']:
        put(pre, clock_clunk(), m_, 0.5)
    put(pre, whistle(1.8), EV['whistle'], 0.12)
    for p_ in EV['pulls']:
        put(pre, chain_strain(0.9), p_, 0.7)
        put(pre, grunt_breath(0.7, 0.9), p_ + 0.05, 0.3)
    put(pre, door_chime(), EV['warn'], 0.45)
    put(pre, door_slide(EV['doors'][1] - EV['doors'][0]), EV['doors'][0], 0.22)
    put(pre, breath(0.9, 'in'), 6.6, 0.4)
    put(pre, chain_clank(1.0, 8), EV['release'] - 0.03, 0.6)
    put(pre, stone(1.3, 0.5), EV['release'], 0.9)
    put(drp, boom(), drop, 0.85)
    put(drp, ignite(1.4), drop, 0.4)
    put(drp, shimmer(2.0, 1568, 1.0), drop, 0.45)
    for s_ in EV['run_steps']:
        put(drp, step(1.0, hard=True), s_, 0.5)
    put(drp, whoosh(0.5, True), EV['leap'] - 0.2, 0.4)
    put(drp, door_shut(), EV['door_shut'], 0.8)
    put(drp, hiss(1.6), EV['depart'] - 0.4, 0.4)
    put(drp, whistle(1.4, 1400), EV['depart'] - 0.2, 0.25)
    rb = [b for b in kt if b >= EV['depart'] + 0.4]
    put(drp, rails(DUR - EV['depart'], beats=[b - EV['depart'] for b in rb]), EV['depart'], 0.35)
    put(drp, whoosh(0.8, True), EV['cut'] - 0.4, 0.5)
    put(drp, warm_swell(8.0), EV['cut'], 0.35)
    put(drp, dawn_air(7.5), EV['cut'], 0.35)
    for k in glow:
        put(drp, bell(1047, 0.5, 0.25), k, 0.05)
    put(drp, shimmer(2.0, 1760, 0.8), txt1, 0.45); put(drp, shimmer(2.0, 1319, 0.8), txt2, 0.45)

    lv = lambda x, a, b: rms_db(x[int(a * SR):int(b * SR)])
    pk = lambda x: 20 * np.log10(np.max(np.abs(x)) + 1e-12)
    sat = lambda x: np.tanh(x / (np.max(np.abs(x)) + 1e-9) * 1.8) / np.tanh(1.8)
    mm = mus.mean(axis=1)
    bus = np.zeros(n)
    for x, a, b, rel, ceil in [(pre, 0.3, 7.4, -4.0, -15.0), (drp, drop, 21.5, -12.0, -6.0)]:
        y = sat(x)
        g = min(lv(mm, a, b) + rel - lv(y, a, b), ceil - pk(y))
        bus += y * 10 ** (g / 20)
    mix = mus + bus[:, None]
    mm2 = mix.mean(1); cs = np.arange(9, 22) + 0.5
    lv2 = np.array([rms_db(mm2[int((c - 0.5) * SR):int((c + 0.5) * SR)]) for c in cs])
    gp = np.clip(np.median(lv2) - lv2, -3.0, 3.0)
    gcur = np.interp(tt, np.r_[8.6, cs, DUR], np.r_[0.0, gp, gp[-1]]) * (tt >= 8.6)
    mix = mix * (10 ** (gcur / 20))[:, None]
    sec = lambda x: [rms_db(x[int(s * SR):int((s + 1) * SR)].mean(1)) for s in range(9, 22)]
    raw = os.path.join(BUILD, 'audio_mix_raw.wav')
    final = os.path.join(BUILD, 'audio_final.wav')
    gain = -11.0 - max(sec(mix))
    for it in range(6):
        gtrack = np.where(tt < drop - 0.04, 0.0, gain); gtrack = np.convolve(gtrack, np.ones(1200) / 1200, 'same')
        write_wav(raw, mix * (10 ** (gtrack / 20))[:, None])
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', 'alimiter=limit=0.89:attack=3:release=60:level=false', '-c:a', 'pcm_s24le', final], check=True)
        rf = subprocess.run(['ffmpeg', '-v', 'error', '-i', final, '-ac', '2', '-f', 'f32le', '-'], capture_output=True).stdout
        fx = np.frombuffer(rf, np.float32).reshape(-1, 2).astype(np.float64)
        err = -11.0 - max(sec(fx))
        if abs(err) < 0.12:
            break
        gain += err
    i1_, p1 = measure(final)
    fm = fx.mean(axis=1)
    L = lambda a, b: round(rms_db(fm[int(a * SR):int(b * SR)]), 1)

    # ---- regla 6: validación automática
    curve = [L(s, s + 1) for s in range(22)]
    intro_db = L(0, 7.5)
    intro_max = max(curve[:7] + [L(7, 7.5)])
    dip = L(*DIP)
    jump = round(L(drop, drop + 1.0) - intro_db, 1)
    post = [L(s, s + 1) for s in range(9, 22)]
    print('RMS por segundo (dB):', ' '.join(f'{i}:{v}' for i, v in enumerate(curve)))
    print(f'intro 0-7.5 s = {intro_db} dB (max por segundo {intro_max}) | caída {DIP[0]}-{DIP[1]} s = {dip} dB '
          f'| salto en el drop ({drop:.2f}-{drop + 1:.2f} s) = +{jump} dB')
    print(f'post-drop 9-22 s: {min(post)} .. {max(post)} dB')
    ok = (intro_db <= -18 and intro_max <= -18 and jump >= 10 and all(-12.5 <= v <= -10 for v in post) and dip <= -22.5 and dip <= intro_db - 0.8)
    assert ok, 'REGLA 6 NO CUMPLIDA'
    print('REGLA 6: OK')

    SH = dict(drop=round(drop, 3), kicks=K, txt1=txt1, txt2=txt2, glow=glow)
    tl = dict(duration=DUR, fps=30, anim_fps=12, src=[SRC_START, SRC_END], beats=K, sh=SH, ev=EV,
              intro_trim_db=round(intro_g, 2), post_gain_db=round(gain, 2), lufs=i1_, true_peak=p1, rms_curve=curve,
              intro_db=intro_db, jump_db=jump, dip_db=dip)
    with open(os.path.join(BUILD, 'timeline.json'), 'w') as fh:
        json.dump(tl, fh, indent=1)
    print(f'bombos {len(K)}: {kt[:10]} | textos {txt1} / {txt2}')
    print(f'loudness total {i1_} LUFS | pico {p1} dBFS')


if __name__ == '__main__':
    main()
