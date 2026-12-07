"""Piloto 09 (ES) - "SOLTAR EL PESO" - barras sobre el abismo, 3 cadenas (PASADO / CULPA / MIEDO) - audio.

Pista: `beats edit/03 - DOOMTEKK (Slowed) - Vincce.mp3`, cortada EXACTAMENTE de 2.25 s a 24.25 s (22 s).
  0.0 - 7.9   música desde el segundo 0 con lowpass ligero (~750 Hz); cadenas pesadas que se tensan, eslabones,
              manos sobre el metal, viento grave del abismo; resbalón en 4.0 s; las grietas se encienden.
  ~7.9        respiro natural del track (bajón antes del primer golpe): agarra el primer eslabón.
  golpe 1-3   los 3 golpes fuertes del beat (se miden en el MP3): 3 roturas metálicas secas de cadena.
  golpe 4     ~10.0 s: el pico máximo; la luz pasa a ámbar y cruza las barras en el beat.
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
MUSIC = os.path.join(ROOT, 'beats edit', '03 - DOOMTEKK (Slowed) - Vincce.mp3')

SR = 48000
SRC_START, SRC_END = 2.25, 24.25
DUR = SRC_END - SRC_START
LP_FC = 750.0
TARGET_LUFS = -12.5

# eventos de la primera parte (la imagen usa exactamente estos tiempos)
EV = dict(
    grabs=[1.55, 3.05, 3.85], moves=[(0.25, 1.55), (1.75, 3.05), (3.3, 3.85)], slip=4.0,
    close=5.2, ignite=(6.0, 7.75), knee=7.2, chain_grab=7.75,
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



# ------------------------------------------------------------------ SFX de metal
def metal(f0=1800, dur=0.35, n_part=5, damp=0.08, a=1.0, seed=None):
    """Golpe metálico: parciales inarmónicos con caída rápida."""
    r = np.random.default_rng(seed) if seed is not None else rng
    n = int(dur * SR); t = t_axis(n)
    out = np.zeros(n)
    for k, ratio in enumerate([1.0, 1.47, 2.09, 2.76, 3.53, 4.41][:n_part]):
        f = f0 * ratio * r.uniform(0.97, 1.03)
        out += np.sin(2 * np.pi * f * t + r.random() * 6) * np.exp(-t / (damp / (1 + 0.35 * k))) / (1 + 0.5 * k)
    hit = noise_band(n, 2000, 9000) * np.exp(-t / 0.004) * 0.6
    return (out + hit) * a


def clink(k=3, spread=0.06, f0=2300, a=1.0):
    """Eslabones que chocan."""
    out = np.zeros(int((spread + 0.4) * SR))
    for i in range(k):
        put(out, metal(f0 * rng.uniform(0.8, 1.3), 0.3, 4, rng.uniform(0.03, 0.08)), rng.uniform(0, spread), rng.uniform(0.4, 1.0) * a)
    return out


def chain_drag(dur, dens=10, f0=1900):
    """Cadena pesada que se balancea / tensa: clinks irregulares + roce."""
    n = int(dur * SR); out = np.zeros(n + SR)
    for c in np.sort(rng.uniform(0, dur, int(dens * dur))):
        put(out, clink(rng.integers(1, 4), 0.04, f0, rng.uniform(0.3, 0.9)), c)
    t = t_axis(len(out))
    out += noise_band(len(out), 900, 4000) * 0.04 * (t < dur)
    return out


def tension(dur, f=140):
    """Metal que cruje bajo tensión."""
    n = int(dur * SR); t = t_axis(n)
    ph = np.cumsum(2 * np.pi * (f + 18 * np.sin(2 * np.pi * 0.9 * t)) / SR)
    tone = signal.sawtooth(ph) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 6.5 * t)) ** 3)
    y = signal.sosfilt(sos('band', [f * 1.5, f * 9], 2), tone)
    return y * np.clip(t / 0.25, 0, 1) * np.clip((dur - t) / 0.25, 0, 1) * 0.5


def wind(dur):
    n = int(dur * SR); t = t_axis(n)
    x = signal.sosfilt(sos('low', 420), rng.standard_normal(n))
    gust = 0.55 + 0.45 * np.sin(2 * np.pi * 0.23 * t + 1) * np.sin(2 * np.pi * 0.11 * t)
    hi = noise_band(n, 600, 1600) * 0.12 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.31 * t))
    return (x * 1.2 + hi) * gust * np.clip(t / 0.5, 0, 1)


def grip():
    """Mano que se cierra sobre la barra: golpe sordo + resonancia del tubo."""
    n = int(0.6 * SR); t = t_axis(n)
    slap = noise_band(n, 500, 3500) * np.exp(-t / 0.008) * 0.7
    ring = metal(610, 0.6, 4, 0.25, 0.35)
    thud = np.sin(2 * np.pi * (95 + 40 * np.exp(-t / 0.01)) * t) * np.exp(-t / 0.05) * 0.6
    return room(slap + ring + thud, 0.25, 0.3)


def slip():
    """Los dedos resbalan del metal + tirón de cadenas."""
    n = int(0.9 * SR); t = t_axis(n)
    sc = noise_band(n, 1800, 7000) * np.exp(-t / 0.08) * np.clip(t / 0.01, 0, 1) * 0.5
    jolt = np.sin(2 * np.pi * (55 + 50 * np.exp(-t / 0.02)) * np.maximum(0, t - 0.12)) * np.exp(-np.maximum(0, t - 0.12) / 0.12) * (t > 0.12)
    return room(mixl(sc + jolt, np.pad(clink(6, 0.12, 1700, 1.2), (int(0.12 * SR), 0))), 0.3, 0.4)


def snap(big=1.0):
    """Cadena que revienta: chasquido seco + chispazo + resonancia brillante."""
    n = int(1.4 * SR); t = t_axis(n)
    crackk = noise_band(n, 1500, 11000) * np.exp(-t / 0.006) * 1.4
    body = np.sin(2 * np.pi * (48 + 90 * np.exp(-t / 0.015)) * t) * np.exp(-t / 0.18) * 1.1 * big
    ring = metal(2600, 1.4, 6, 0.35, 0.8) + metal(1310, 1.4, 5, 0.5, 0.5)
    sparks = noise_band(n, 4000, 12000) * np.exp(-t / 0.25) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 37 * t))) * 0.15
    return room(crackk + body + ring + sparks, 0.35, 0.45)


def fall_rattle(dur=1.6):
    """La cadena y el bloque caen al vacío: eslabones que se alejan (cada vez más graves y apagados)."""
    n = int(dur * SR); out = np.zeros(n + SR)
    for c in np.sort(rng.uniform(0, dur, int(16 * dur))):
        u = c / dur
        put(out, clink(2, 0.03, 2000 * (1 - 0.45 * u), (1 - u) ** 2), c)
    out = room(out, 0.5, 0.8)
    t = t_axis(len(out))
    lp = signal.sosfilt(sos('low', 1500), out)
    w = np.clip(t / dur, 0, 1)
    return out * (1 - w) + lp * w


def ignite(dur):
    """Las grietas se encienden: brillo que sube."""
    n = int(dur * SR); t = t_axis(n); u = t / dur
    tone = sum(g * np.sin(2 * np.pi * f * (1 + 0.04 * u) * t) for f, g in [(660, 0.3), (990, 0.22), (1320, 0.16), (1980, 0.08)])
    fizz = noise_band(n, 3000, 9000) * 0.08 * (0.6 + 0.4 * np.sin(2 * np.pi * 13 * t))
    return (tone + fizz) * u ** 2 * np.clip((dur - t) / 0.05, 0, 1)


def land():
    n = int(1.0 * SR); t = t_axis(n)
    thud = np.sin(2 * np.pi * (50 + 70 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.14)
    grit = noise_band(n, 400, 4000) * np.exp(-t / 0.03) * 0.5
    return room(thud * 1.2 + grit, 0.35, 0.4)


# ------------------------------------------------------------------ análisis de golpes
def find_claps(mono, lo, hi):
    """Golpes fuertes (palmada/caja en la banda alta) del beat: picos de flujo > 2 kHz."""
    y = signal.sosfilt(sos('high', 2000), mono)
    hop = int(0.005 * SR); n = len(y) // hop
    e = 20 * np.log10(np.sqrt((y[:n * hop].reshape(n, hop) ** 2).mean(1)) + 1e-9)
    f = np.convolve(np.maximum(np.diff(e, prepend=e[0]), 0), np.ones(4), 'same')
    pk, _ = signal.find_peaks(f, height=35, distance=int(0.45 / 0.005))
    return [round(p * 0.005, 3) for p in pk if lo <= p * 0.005 <= hi]


def main():
    os.makedirs(BUILD, exist_ok=True)
    music = load_slice()
    mono = music.mean(axis=1)
    n = len(music)
    # respiro natural (mínimo de energía antes del primer golpe)
    e = env_db(mono, 0.01, 7.4, 8.1)
    dip = 7.4 + int(np.argmin(e)) * 0.01
    claps = find_claps(mono, 8.0, DUR - 0.2)
    period = float(np.median(np.diff(claps)))
    # rejilla = golpes medidos; si falta uno (hueco de ~2 periodos) se rellena en medio
    grid = [float(claps[0])]
    for c in claps[1:]:
        while c - grid[-1] > 1.5 * period:
            grid.append(round(grid[-1] + (c - grid[-1]) / round((c - grid[-1]) / period), 3))
        grid.append(float(c))
    hits = [float(h) for h in grid[:4]]
    onset = find_rise(mono, dip, hits[0] + 0.05)                        # donde el filtro se abre (ataque real del 1er golpe)
    beats = [dict(t=b, s=1.0) for b in grid]

    # música: lowpass ~750 Hz hasta el ataque del primer golpe; 100 % abierta desde ahí
    lp = signal.sosfilt(sos('low', LP_FC, 2), music, axis=0)
    i1 = int(onset * SR)
    mus = music.copy()
    mus[:i1] = lp[:i1]
    xf = int(0.006 * SR)
    w = np.linspace(0, 1, xf)[:, None]
    mus[i1 - xf:i1] = lp[i1 - xf:i1] * (1 - w) + music[i1 - xf:i1] * w
    mus *= np.clip((DUR - t_axis(n)) / 0.15, 0, 1)[:, None]

    near = lambda x: min(grid, key=lambda b: abs(b - x))
    cross = [b for b in grid if hits[3] <= b <= 17.3]                  # agarres en el beat
    land_t = near(17.75)
    SH = dict(dip=round(dip, 3), onset=round(onset, 3), hits=hits, grid=grid, period=round(period, 4), cross=cross,
              amber=hits[3], land=land_t, look=round(land_t + 0.6, 3), walk=near(19.6), txt1=near(19.0), txt2=near(20.3))

    pre = np.zeros(n); amb = np.zeros(n); drp = np.zeros(n); brk = np.zeros(n)
    put(amb, wind(DUR), 0.0, 1.0)
    # avanzando con dificultad: cada agarre, cadenas tensas
    put(pre, chain_drag(3.9, 9), 0.1, 0.8)
    for g in EV['grabs']:
        put(pre, grip(), g, 1.0)
    for a, b in EV['moves']:
        put(pre, tension(b - a + 0.4, 120 + 30 * rng.random()), a, 0.9)
    put(pre, slip(), EV['slip'], 1.4)
    put(pre, tension(3.2, 105), 4.35, 1.0)                                  # cuelga de un brazo: todo cruje
    put(pre, chain_drag(3.0, 5, 1600), 4.4, 0.6)
    put(pre, breath(0.9, 'in'), 4.6, 0.35); put(pre, breath(1.0, 'out'), 5.6, 0.3); put(pre, breath(0.8, 'in'), 6.8, 0.35)
    put(pre, ignite(EV['ignite'][1] - EV['ignite'][0]), EV['ignite'][0], 0.8)
    put(pre, clink(4, 0.08, 2100, 1.0), EV['knee'], 0.8)
    put(pre, clink(3, 0.03, 2400, 1.3), EV['chain_grab'], 1.0)
    # los tres golpes: roturas
    for i, h in enumerate(hits[:3]):
        put(brk, snap(1.0 + 0.3 * (i == 2)), h - 0.01, 1.0 + 0.2 * (i == 2))
        put(drp, fall_rattle(1.8), h + 0.12, 0.8)
    put(drp, shimmer(2.2, 1175, 1.0), hits[2], 0.9)
    put(drp, boom(), hits[3], 0.9)
    put(drp, whoosh(0.6, rise=False), hits[3], 0.7)
    for b in cross[1:]:
        put(drp, grip(), b, 0.55)
        put(drp, whoosh(0.4, rise=True), b - 0.4, 0.25)
    put(drp, whoosh(0.55, rise=True), land_t - 0.6, 0.6)
    put(drp, land(), land_t, 1.2)
    for s in np.arange(SH['walk'], DUR - 0.3, 0.5):
        put(drp, gravel_step(), s, 0.45)
    put(drp, swell(2.0), 19.8, 0.5)

    lv = lambda x, a, b: rms_db(x[int(a * SR):int(b * SR)])
    pk = lambda x: 20 * np.log10(np.max(np.abs(x)) + 1e-12)
    sat = lambda x: np.tanh(x / (np.max(np.abs(x)) + 1e-9) * 1.8) / np.tanh(1.8)
    mm = mus.mean(axis=1)
    bus = np.zeros(n)
    for x, a, b, rel, ceil, s in [(pre, 0.3, 7.8, -5.0, -4.0, True), (amb, 0.0, 7.8, -11.0, -14.0, True),
                                  (drp, hits[0], 21.5, -14.0, -6.0, True), (brk, hits[0] - 0.05, hits[2] + 1.2, -8.0, -2.0, False)]:
        y = sat(x) if s else x / (np.max(np.abs(x)) + 1e-9)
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
              gain_db=round(gain, 2), lufs=i1_, true_peak=p1, pre_db=L(0.5, 7.0), dip_db=L(dip - 0.03, dip + 0.03),
              hit_db=[L(h - 0.01, h + 0.05) for h in hits])
    with open(os.path.join(BUILD, 'timeline.json'), 'w') as fh:
        json.dump(tl, fh, indent=1)
    print(f'respiro {dip:.3f}s | ataque 1er golpe {onset:.3f}s | golpes {hits} | periodo {period:.4f}s')
    print(f'rejilla {grid}')
    print(f'cortes {SH}')
    print(f'ganancia {gain:+.2f} dB | pre {tl["pre_db"]} | respiro {tl["dip_db"]} | golpes {tl["hit_db"]} dB')
    print(f'loudness final {i1_} LUFS | pico {p1} dBFS')


if __name__ == '__main__':
    main()
