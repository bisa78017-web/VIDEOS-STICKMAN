"""Piloto 08 (ES) - "LA LÁMPARA EN LA OSCURIDAD" - mesa fría -> cuarto oscuro -> clic -> time-lapse ámbar - audio.

Pista: `beats edit/05 - BEHEMOTH (Slowed & Reverbed) - CHIEF DORO.mp3`, cortada EXACTAMENTE de 13.0 s a 35.0 s (22 s).
  0.0 - 5.5   música desde el segundo 0 con lowpass ligero (~750 Hz); murmullos y risas lejanas, papel sobre la mesa
              y papel que se arruga, pasos que se alejan.
  5.75 - 6.3  SILENCIO NATIVO del track (~-44 dB en 18.75-19.3 s del MP3): se respeta. Solo un CLIC seco de interruptor en 6.05 s.
  6.3         DROP (el golpe real del MP3 está en ~19.31 s): filtro 100 % abierto; la lámpara estalla en luz; time-lapse en el beat.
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
MUSIC = os.path.join(ROOT, 'beats edit', '05 - BEHEMOTH (Slowed & Reverbed) - CHIEF DORO.mp3')

SR = 48000
SRC_START, SRC_END = 13.0, 35.0
DUR = SRC_END - SRC_START
LP_FC = 750.0
SIL = (5.75, 6.30)            # silencio nativo (aprox.); el drop real se mide
CLICK = 6.05
TARGET_LUFS = -12.5

# eventos de la primera parte (la imagen usa exactamente estos tiempos)
EV = dict(
    walk_in=[0.45, 0.8, 1.15], place=1.3, look=1.5, laugh=(1.85, 2.75), shake=(2.6, 3.15), phones=3.2,
    pick=3.45, crumple=(3.55, 4.05), walk_out=[3.9, 4.2, 4.5],
    room=4.5, sit=4.6, close=5.5, reach=5.6, click=CLICK,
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


def _unused_load_slice():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(SRC_START), '-t', str(DUR), '-i', MUSIC,
                          '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    n = int(round(DUR * SR))
    return np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]




# ------------------------------------------------------------------ SFX propios
def babble(dur, voices=5):
    """Murmullo lejano: varias 'voces' de ruido formante con sílabas irregulares."""
    n = int(dur * SR); t = t_axis(n); out = np.zeros(n)
    for v in range(voices):
        x = rng.standard_normal(n)
        f1, f2 = rng.uniform(450, 800), rng.uniform(1100, 1900)
        form = signal.sosfilt(sos('band', [f1 * 0.8, f1 * 1.2], 2), x) + 0.6 * signal.sosfilt(sos('band', [f2 * 0.85, f2 * 1.15], 2), x)
        rate = rng.uniform(3.5, 6.0)
        syl = np.clip(np.sin(2 * np.pi * rate * t + rng.uniform(0, 6)) + 0.4 * np.sin(2 * np.pi * rate * 0.37 * t), 0, None) ** 1.5
        out += form * syl * rng.uniform(0.5, 1.0)
    return signal.sosfilt(sos('low', 2500), out) * 0.3


def laugh(dur, rate=5.2, f0=520):
    """Risa: ráfagas 'ja-ja' de ruido formante, cayendo en tono."""
    n = int(dur * SR); t = t_axis(n)
    x = rng.standard_normal(n)
    f = f0 * (1 - 0.25 * t / dur)
    out = np.zeros(n); blk = 480; zi = None
    for i in range(0, n, blk):
        s = sos('band', [f[i] * 0.75, f[i] * 1.35], 2)
        if zi is None:
            zi = signal.sosfilt_zi(s) * 0
        out[i:i + blk], zi = signal.sosfilt(s, x[i:i + blk], zi=zi)
    ha = np.clip(np.sin(2 * np.pi * rate * t), 0, None) ** 2.5
    env = np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)
    return room(out * ha * env, 0.3, 0.3)


def paper_place():
    n = int(0.4 * SR); t = t_axis(n)
    slide = noise_band(n, 1500, 7000) * np.exp(-t / 0.08) * np.clip(t / 0.02, 0, 1) * 0.5
    tapp = noise_band(n, 300, 2000) * np.exp(-np.maximum(0, t - 0.12) / 0.01) * (t > 0.12) * 0.6
    return room(slide + tapp, 0.15)


def crumple(dur):
    n = int(dur * SR); t = t_axis(n)
    out = np.zeros(n)
    for c in rng.uniform(0, dur, int(90 * dur)):
        i = int(c * SR); m = int(rng.uniform(0.004, 0.02) * SR)
        if i + m < n:
            out[i:i + m] += rng.standard_normal(m) * np.exp(-np.arange(m) / (m / 4)) * rng.uniform(0.2, 1)
    out = signal.sosfilt(sos('band', [1200, 9000], 2), out) + noise_band(n, 600, 4000) * 0.08
    return out * np.sin(np.pi * t / dur) ** 0.6


def switch_click():
    """Interruptor de lámpara: dos transitorios mecánicos muy secos (sin reverb)."""
    n = int(0.08 * SR); t = t_axis(n)
    a = (noise_band(n, 2500, 11000) * 1.0 + np.sin(2 * np.pi * 3100 * t) * 0.6) * np.exp(-t / 0.0018)
    b = np.zeros(n); j = int(0.009 * SR)
    b[j:] = (noise_band(n - j, 1200, 6000) * 0.6 + np.sin(2 * np.pi * 1700 * t[:n - j]) * 0.4) * np.exp(-t[:n - j] / 0.003)
    body = np.sin(2 * np.pi * 420 * t) * np.exp(-t / 0.006) * 0.3
    return a + b + body


def flare():
    """La bombilla se enciende de golpe: zumbido cálido + brillo."""
    n = int(2.2 * SR); t = t_axis(n)
    hum = (np.sin(2 * np.pi * 100 * t) + 0.4 * np.sin(2 * np.pi * 200 * t)) * np.exp(-t / 0.6) * 0.25
    sub = np.sin(2 * np.pi * (40 + 50 * np.exp(-t / 0.04)) * t) * np.exp(-t / 0.4)
    return mixl(sub * 1.1 + hum, shimmer(2.0, 1175, 0.8), whoosh(0.5, rise=False) * 0.4)


def scribble(dur):
    """Lápiz sobre papel."""
    n = int(dur * SR); t = t_axis(n)
    strokes = np.clip(np.sin(2 * np.pi * 7 * t + np.sin(2 * np.pi * 1.3 * t) * 2), 0, None) ** 2
    return noise_band(n, 2500, 9000) * strokes * 0.3


def load_slice():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(SRC_START), '-t', str(DUR), '-i', MUSIC,
                          '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    n = int(round(DUR * SR))
    return np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]


def find_kicks(mono, lo, hi):
    """Bombos fuertes del drop: subidas bruscas de energía (banda completa) que llegan a >= -8 dB."""
    hop = int(0.005 * SR)
    n = len(mono) // hop
    le = 20 * np.log10(np.sqrt((mono[:n * hop].reshape(n, hop) ** 2).mean(1)) + 1e-9)
    le = np.convolve(le, np.ones(3) / 3, 'same')
    f = np.maximum(0, le - np.concatenate([np.full(4, le[0]), le[:-4]]))
    pk, _ = signal.find_peaks(f, height=7, distance=int(0.33 / 0.005))
    out = []
    for p in pk:
        t = p * 0.005
        if lo <= t <= hi and le[min(n - 1, p + 4)] >= -9:
            out.append(round(t - 0.01, 3))
    return out


def main():
    os.makedirs(BUILD, exist_ok=True)
    music = load_slice()
    mono = music.mean(axis=1)
    n = len(music)
    e = env_db(mono, 0.005, 5.6, 6.6)
    quiet = np.where(e < -35)[0]
    sil0 = 5.6 + quiet[0] * 0.005
    drop = 5.6 + (quiet[-1] + 1) * 0.005                  # el golpe real llega justo al terminar el silencio
    kicks = find_kicks(mono, drop - 0.02, DUR - 0.2)
    if not kicks or abs(kicks[0] - drop) > 0.06:
        kicks = [round(drop, 3)] + kicks
    kicks[0] = round(drop, 3)
    beats = [dict(t=k, s=1.0) for k in kicks]

    # música: lowpass ~750 Hz hasta el silencio; 100 % abierta desde el drop
    lp = signal.sosfilt(sos('low', LP_FC, 2), music, axis=0)
    i0, i1 = int(SIL[0] * SR), int(drop * SR)
    mus = music.copy()
    mus[:i1] = lp[:i1]
    xf = int(0.005 * SR)
    w = np.linspace(0, 1, xf)[:, None]
    mus[i1 - xf:i1] = lp[i1 - xf:i1] * (1 - w) + music[i1 - xf:i1] * w
    mus *= np.clip((DUR - t_axis(n)) / 0.15, 0, 1)[:, None]

    near = lambda x: min(kicks, key=lambda b: abs(b - x))
    tl_beats = [k for k in kicks if drop <= k < 16.0]
    SH = dict(drop=round(drop, 3), sil=[round(sil0, 3), round(drop, 3)], kicks=kicks, lapse=tl_beats,
              back=16.0, txt1=near(17.4), txt2=near(19.4), door=21.0)

    intro = np.zeros(n); drp = np.zeros(n); amb = np.zeros(n)
    put(amb, babble(4.6), 0.0, 1.0)
    for s in EV['walk_in']:
        put(intro, step_light(), s, 0.7)
    put(intro, paper_place(), EV['place'], 1.2)
    put(intro, laugh(EV['laugh'][1] - EV['laugh'][0] + 0.3, 5.4, 560), EV['laugh'][0], 1.0)
    put(intro, laugh(EV['laugh'][1] - EV['laugh'][0], 4.6, 430), EV['laugh'][0] + 0.12, 0.9)
    put(intro, laugh(EV['laugh'][1] - EV['laugh'][0] - 0.2, 6.1, 650), EV['laugh'][0] + 0.05, 0.7)
    put(intro, crumple(EV['crumple'][1] - EV['crumple'][0]), EV['crumple'][0], 1.3)
    for s in EV['walk_out']:
        put(intro, step_light(), s, 0.5)
    put(intro, step_heavy(0.1), EV['sit'] + 0.1, 0.5)
    put(intro, scribble(0.01) * 0, 0, 0)
    # el silencio es sagrado: nada del bus de intro/ambiente entre el inicio del silencio y el drop
    for buf in (intro, amb):
        a = int((sil0 - 0.12) * SR)
        buf[a:] *= np.concatenate([np.linspace(1, 0, int(0.12 * SR)), np.zeros(n - a - int(0.12 * SR))])
    click = np.zeros(n)
    put(click, switch_click(), CLICK, 1.0)
    put(drp, flare(), drop, 1.3)
    for k in tl_beats[1:]:
        put(drp, tick(True), k, 0.5)
        put(drp, paper_place(), k + 0.02, 0.6)
    put(drp, scribble(3.0), 9.5, 0.6)
    put(drp, shimmer(1.6, 988, 0.7), near(14.8), 0.8)
    for s in [16.4, 16.9, 17.4, 17.9, 18.4, 18.9, 19.4, 19.9, 20.4]:
        put(drp, step_light(), s, 0.6)
    put(drp, swell(1.6), 20.2, 0.7)

    lv = lambda x, a, b: rms_db(x[int(a * SR):int(b * SR)])
    pk = lambda x: 20 * np.log10(np.max(np.abs(x)) + 1e-12)
    sat = lambda x: np.tanh(x / (np.max(np.abs(x)) + 1e-9) * 1.8) / np.tanh(1.8)
    mm = mus.mean(axis=1)
    bus = np.zeros(n)
    for x, a, b, rel, ceil in [(intro, 0.3, 5.0, -6.0, -6.0), (amb, 0.0, 4.6, -16.0, -18.0), (drp, drop, 21.5, -15.0, -5.0)]:
        y = sat(x)
        g = min(lv(mm, a, b) + rel - lv(y, a, b), ceil - pk(y))
        bus += y * 10 ** (g / 20)
    bus += click * 10 ** (-8 / 20) / (np.max(np.abs(click)) + 1e-9)          # clic nítido, sin saturar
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
    tl = dict(duration=DUR, fps=30, anim_fps=12, src=[SRC_START, SRC_END], period=0.0, beats=beats, sh=SH, ev=EV,
              gain_db=round(gain, 2), lufs=i1_, true_peak=p1, intro_db=L(0.5, 5.0), sil_db=L(5.85, 6.0), drop_db=L(drop, drop + 3))
    with open(os.path.join(BUILD, 'timeline.json'), 'w') as fh:
        json.dump(tl, fh, indent=1)
    print(f'silencio {sil0:.3f}-{drop:.3f}s | drop {drop:.3f}s (MP3 {SRC_START + drop:.3f}s) | bombos {kicks}')
    print(f'cortes {SH}')
    print(f'ganancia {gain:+.2f} dB | intro {tl["intro_db"]} | silencio {tl["sil_db"]} | drop {tl["drop_db"]} dB')
    print(f'loudness final {i1_} LUFS | pico {p1} dBFS')


if __name__ == '__main__':
    main()
