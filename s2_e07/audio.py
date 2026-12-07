"""S2 E07 (ES) - "LA BATERÍA AL 1%" (ENTORNO QUE VACÍA vs ENERGÍA PROPIA) - audio.

Pista: `beats edit/09 - ECLIPSER (Super Slowed) - PINKY SMASH.mp3`, cortada EXACTAMENTE de 12.0 s a 35.0 s (23 s).
  0.00 - 8.50  intro: lowpass 650 Hz + recorte calculado (ningún segundo pasa de -18 dB) + drenaje electrónico:
               cada pulso de energía que los cables le roban suena como un blip que baja de tono; desde 6.0 s el
               pitido débil de batería al 1 %.
  8.50 - 8.95  respiro nativo del track (20.75 s del MP3): SNAP-CLACK seco de los cables arrancados en 8.75 s.
  9.00         DROP real (21.00 s del MP3): filtro al 100 % + golpe cálido de recarga; un blip dorado ascendente en
               cada bombo mientras la batería sube 15 -> 45 -> 78 -> 100 %, campanada de carga completa, olas del
               paseo marítimo al amanecer y brillo en cada texto final.
"""
import json
import os
import subprocess

import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BUILD = os.path.join(HERE, 'build')
MUSIC = os.path.join(ROOT, 'beats edit', '09 - ECLIPSER (Super Slowed) - PINKY SMASH.mp3')

SR = 48000
SRC_START, SRC_END = 12.0, 35.0
DUR = SRC_END - SRC_START
TARGET_LUFS = -8.0    # tope de seguridad; manda la regla 6 (RMS por segundo)
INTRO_END = 8.5

# guion (la imagen usa exactamente estos tiempos)
EV = dict(drain=[0.3, 6.0], crit=6.0, look=[7.2, 8.5], grab=8.45, snap=8.75, walk=10.0, full=16.5, mate=16.5)

rng = np.random.default_rng(27)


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



def blip_down(f0=1400, dur=0.28):
    """Pulso de energía succionado: tono que cae + zumbido eléctrico."""
    n = int(dur * SR); t = t_axis(n)
    f = f0 * np.exp(-t / (dur * 0.45)) + 180
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * 0.6 + signal.sawtooth(ph * 0.5) * 0.12) * np.exp(-t / (dur * 0.35)) * np.clip(t / 0.004, 0, 1)


def drain_hum(dur):
    """Zumbido grave de drenaje que va bajando de tono y de brillo."""
    n = int(dur * SR); t = t_axis(n); u = t / dur
    f = 92 - 38 * u
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sin(ph) * 0.5 + np.sin(2 * ph) * 0.25 * (1 - u) + signal.sawtooth(3 * ph) * 0.06 * (1 - u)
    return tone * (0.6 + 0.4 * np.sin(2 * np.pi * 1.7 * t)) * np.clip(t / 0.4, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)


def low_batt():
    """Pitido débil de batería baja (doble)."""
    n = int(0.45 * SR); t = t_axis(n)
    g = ((t < 0.08) | ((t > 0.16) & (t < 0.24))).astype(float)
    return (np.sin(2 * np.pi * 2093 * t) * 0.6 + np.sin(2 * np.pi * 1046 * t) * 0.2) * g * np.clip((0.45 - t) / 0.05, 0, 1)


def snap_clack():
    """SNAP-CLACK: chasquido seco de cables arrancados + clac plástico de conectores + chispa corta."""
    n = int(0.7 * SR); t = t_axis(n)
    snap = noise_band(n, 1800, 12000) * np.exp(-t / 0.004) * 1.4
    whip = np.sin(2 * np.pi * (2400 * np.exp(-t / 0.01) + 300) * t) * np.exp(-t / 0.012) * 0.6
    out = snap + whip
    for d, f in [(0.045, 1900), (0.07, 2600), (0.09, 1500)]:
        m = int(0.08 * SR); tt = t_axis(m)
        put(out, (np.sin(2 * np.pi * f * tt) * 0.5 + noise_band(m, 1500, 7000) * 0.6) * np.exp(-tt / 0.006), d, 0.8)
    zap = signal.square(2 * np.pi * 140 * t) * np.exp(-t / 0.05) * 0.25 * (t > 0.02)
    return room(out + signal.sosfilt(sos('band', [300, 4000], 2), zap) * 1.5, 0.15, 0.2)


def charge_up(dur=1.6):
    """Recarga cálida: barrido ascendente con armónicos dorados."""
    n = int(dur * SR); t = t_axis(n); u = t / dur
    f = 110 * 2 ** (2.2 * u ** 0.6)
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sin(ph) * 0.5 + np.sin(2 * ph) * 0.25 + np.sin(3 * ph) * 0.1
    return room(tone * np.clip(t / 0.02, 0, 1) * np.exp(-t / (dur * 0.7)), 0.4, 0.5)


def blip_up(i):
    """Pulso dorado de carga en el bombo: tono que sube, cada vez más agudo."""
    f0 = 523 * 2 ** (i / 12)
    n = int(0.5 * SR); t = t_axis(n)
    f = f0 * (1 + 0.5 * (1 - np.exp(-t / 0.05)))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return room((np.sin(ph) * 0.5 + np.sin(2 * ph) * 0.15) * np.exp(-t / 0.12) * np.clip(t / 0.003, 0, 1), 0.35, 0.4) + bell(f0 * 2, 0.5, 0.15)[:n]


def waves(dur):
    """Olas suaves del paseo marítimo."""
    n = int(dur * SR); t = t_axis(n)
    x = signal.sosfilt(sos('band', [150, 2500], 2), rng.standard_normal(n))
    env = 0.35 + 0.65 * np.sin(np.pi * ((t / 3.1) % 1)) ** 3
    return x * env * np.clip(t / 0.8, 0, 1)


def main():
    os.makedirs(BUILD, exist_ok=True)
    music = load_slice()
    mono = music.mean(axis=1)
    n = len(music)
    tt = t_axis(n)
    drop = find_rise(mono, 8.9, 9.2)                           # drop real (~9.00)
    K = kicks(mono, drop - 0.03, DUR - 0.2, 90)
    kt = [k['t'] for k in K]
    charge = [k for k in kt if k <= EV['full']]                 # la batería sube un escalón en cada bombo hasta el 100 %
    after = [k for k in kt if k > EV['full'] + 0.4]
    txt1 = min(after, key=lambda k: abs(k - 17.4))
    txt2 = min(after, key=lambda k: abs(k - 20.2))
    miles = [min(charge, key=lambda k: abs(k - m)) for m in (10.2, 12.3, 14.3, 16.2)]    # 15 / 45 / 78 / 100 %

    # ---- música: intro filtrado (650 Hz) y contenido; el filtro se abre del todo en el drop; nivelación lenta post-drop
    lp = np.stack([signal.sosfiltfilt(sos('low', 650, 2), music[:, c]) for c in range(2)], 1)
    lp_sec = max(rms_db(lp[int(s * SR):int((s + 1) * SR)].mean(1)) for s in range(9))
    intro_g = min(-3.0, -19.5 - lp_sec)
    xf = np.clip((tt - (drop - 0.01)) / 0.01, 0, 1)[:, None]
    mus = lp * 10 ** (intro_g / 20) * (1 - xf) + music * xf
    mus = level_ride(mus, mono, drop + 0.4, DUR, -5.0, (0, 0), max_up=6.0, max_dn=-3.0)
    mus *= np.clip((DUR - tt) / 0.06, 0, 1)[:, None]

    pre = np.zeros(n); brk = np.zeros(n); drp = np.zeros(n)
    put(pre, drain_hum(EV['drain'][1] - EV['drain'][0] + 2.4), EV['drain'][0], 0.7)
    for j, s in enumerate(np.arange(0.5, 6.0, 0.42)):            # pulsos robados por los cables
        put(pre, blip_down(1500 - 60 * j, 0.28), s, 0.5)
    for s in [6.2, 6.95, 7.7]:
        put(pre, low_batt(), s, 0.45)
    put(pre, whoosh(0.35, True), EV['grab'], 0.25)
    put(brk, snap_clack(), EV['snap'], 1.0)
    put(drp, boom(), drop, 1.0); put(drp, charge_up(1.8), drop, 0.8); put(drp, shimmer(2.5, 1175, 0.8), drop, 0.5)
    for i, k in enumerate(charge):
        put(drp, blip_up(i), k, 0.9 if k in miles else 0.5)
    put(drp, bell(1568, 2.2, 0.9), miles[-1], 0.6); put(drp, shimmer(2.2, 2093, 0.8), miles[-1], 0.5)
    put(drp, waves(DUR - EV['walk']), EV['walk'], 0.5)
    put(drp, warm_swell(6.5), EV['mate'], 0.8)
    for s in np.arange(EV['walk'], DUR - 0.3, 0.5):
        put(drp, step(0.35), s, 0.2)
    put(drp, shimmer(2.0, 1760, 0.8), txt1, 0.45); put(drp, shimmer(2.0, 1319, 0.8), txt2, 0.45)

    lv = lambda x, a, b: rms_db(x[int(a * SR):int(b * SR)])
    pk = lambda x: 20 * np.log10(np.max(np.abs(x)) + 1e-12)
    sat = lambda x: np.tanh(x / (np.max(np.abs(x)) + 1e-9) * 1.8) / np.tanh(1.8)
    mm = mus.mean(axis=1)
    bus = np.zeros(n)
    for x, a, b, rel, ceil in [(pre, 0.3, 8.4, -3.0, -22.0), (drp, drop, 22.5, -12.0, -8.0)]:
        y = sat(x)
        g = min(lv(mm, a, b) + rel - lv(y, a, b), ceil - pk(y))
        bus += y * 10 ** (g / 20)
    y = brk / (np.max(np.abs(brk)) + 1e-9); bus += y * 10 ** (-16 / 20)          # el SNAP: pico en -16 dBFS en el respiro
    mix = mus + bus[:, None]
    sec = lambda x: [rms_db(x[int(s * SR):int((s + 1) * SR)].mean(1)) for s in range(10, 23)]
    raw = os.path.join(BUILD, 'audio_mix_raw.wav')
    write_wav(raw, mix)
    post_raw = os.path.join(BUILD, 'audio_post_raw.wav')
    write_wav(post_raw, mix[int(drop * SR):])
    ip_, _ = measure(post_raw); os.remove(post_raw)
    gain = min(TARGET_LUFS - ip_, -11.0 - max(sec(mix)))
    final = os.path.join(BUILD, 'audio_final.wav')
    for it in range(6):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.87:attack=3:release=60:level=false', '-c:a', 'pcm_s24le', final], check=True)
        rf = subprocess.run(['ffmpeg', '-v', 'error', '-i', final, '-ac', '2', '-f', 'f32le', '-'], capture_output=True).stdout
        fx = np.frombuffer(rf, np.float32).reshape(-1, 2).astype(np.float64)
        err = -11.0 - max(sec(fx))
        if abs(err) < 0.15:
            break
        gain += err
    i1_, p1 = measure(final)
    post_wav = os.path.join(BUILD, 'audio_post_drop.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', final, '-ss', f'{drop:.3f}', '-c:a', 'pcm_s24le', post_wav], check=True)
    i_post, _ = measure(post_wav)
    os.remove(post_wav)
    fm = fx.mean(axis=1)
    L = lambda a, b: round(rms_db(fm[int(a * SR):int(b * SR)]), 1)

    # ---- regla 6: validación automática
    curve = [L(s, s + 1) for s in range(23)]
    intro_db = L(0, INTRO_END)
    intro_max = max(curve[:8] + [L(8, 8.5)])
    post = [L(s, s + 1) for s in range(10, 23)]
    dip = L(8.5, drop - 0.02)
    jump = round(L(drop, drop + 1.0) - intro_db, 1)
    print('RMS por segundo (dB):', ' '.join(f'{i}:{v}' for i, v in enumerate(curve)))
    print(f'intro 0-{INTRO_END} s = {intro_db} dB (max por segundo {intro_max}) | respiro 8.50-{drop - 0.02:.2f} s con el SNAP = {dip} dB '
          f'| salto en el drop ({drop:.3f}s) = +{jump} dB')
    print(f'post-drop 10-23 s: {min(post)} .. {max(post)} dB')
    ok = intro_db <= -18 and intro_max <= -18 and jump >= 10 and all(-12.5 <= v <= -10 for v in post)
    assert ok, 'REGLA 6 NO CUMPLIDA'
    print('REGLA 6: OK')

    SH = dict(drop=round(drop, 3), kicks=K, charge=charge, miles=miles, txt1=txt1, txt2=txt2)
    tl = dict(duration=DUR, fps=30, anim_fps=12, src=[SRC_START, SRC_END], beats=K, sh=SH, ev=EV,
              gain_db=round(gain, 2), intro_trim_db=round(intro_g, 2), lufs=i1_, lufs_post_drop=i_post, true_peak=p1,
              rms_curve=curve, intro_db=intro_db, jump_db=jump, dip_db=dip)
    with open(os.path.join(BUILD, 'timeline.json'), 'w') as fh:
        json.dump(tl, fh, indent=1)
    print(f'drop {drop:.3f}s | carga {charge} | hitos {miles} | textos {txt1} / {txt2} | recorte intro {intro_g:+.1f} dB')
    print(f'ganancia final {gain:+.2f} dB | loudness total {i1_} LUFS | post-drop {i_post} LUFS | pico {p1} dBFS')


if __name__ == '__main__':
    main()
