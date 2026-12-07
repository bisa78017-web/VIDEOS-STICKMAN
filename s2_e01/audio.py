"""S2 E01 (ES) - "EL GLOBO DE LOS LIKES" (VALIDACIÓN vs RAÍCES) - audio.

Pista: `beats edit/06 - SUPREME (Super Slowed) - HZXK.mp3`, cortada EXACTAMENTE de 32.25 s a 54.25 s (22 s).
  0.00 - 7.50  intro contenido: lowpass 650 Hz + -6 dB (más un recorte extra calculado para cumplir la regla 6:
               el intro de esta pista suena nativamente tan fuerte como el drop) + globos, likes fríos, pala.
  5.20 - 7.45  se apagan las pantallas, ráfaga de viento frío, el globo cruje en cada bombo del intro.
  7.68 - 8.09  silencio nativo real del track (medido; el prompt decía 7.55-7.95); 7.75 POP seco del globo.
  ~8.10        DROP real del MP3 (medido): filtro 100% abierto, impacto, caída, raíces que pulsan en cada bombo.
Fade-out muy corto en los últimos 60 ms (sin clic).
"""
import json
import os
import subprocess

import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BUILD = os.path.join(HERE, 'build')
MUSIC = os.path.join(ROOT, 'beats edit', '06 - SUPREME (Super Slowed) - HZXK.mp3')

SR = 48000
SRC_START, SRC_END = 32.25, 54.25
DUR = SRC_END - SRC_START
TARGET_LUFS = -11.5
POP = 7.75

# guion (la imagen usa exactamente estos tiempos)
EV = dict(likes=[0.5, 1.0, 1.45, 1.9, 2.3, 2.7, 3.05, 3.4, 3.75, 4.1, 4.45, 4.8, 5.1], claps=[1.25, 2.55, 3.9],
          digs=[0.77, 1.79, 2.44, 3.37], plant=4.51, off=5.2, wind=[5.2, 7.45], cracks=[6.07, 6.54, 6.84, 7.18], pop=POP)

rng = np.random.default_rng(21)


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




# ------------------------------------------------------------------ SFX propios del episodio
def inflate():
    """Un like que entra al globo: soplido corto + estiramiento de goma (chirrido que sube)."""
    n = int(0.32 * SR); t = t_axis(n); u = t / 0.32
    air = noise_band(n, 700, 3200) * np.sin(np.pi * u) ** 1.5 * 0.35
    f = 300 + 500 * u ** 1.4
    squeak = signal.sawtooth(np.cumsum(2 * np.pi * f / SR), 0.3) * np.sin(np.pi * u) ** 2 * 0.12
    return air + signal.sosfilt(sos('band', [400, 2600], 2), squeak)


def notif(f0=2093):
    """Notificación digital fría: dos tonos puros y secos."""
    n = int(0.22 * SR); t = t_axis(n)
    a = np.sin(2 * np.pi * f0 * t) * np.exp(-t / 0.03) * (t < 0.09)
    b = np.sin(2 * np.pi * f0 * 1.5 * t) * np.exp(-np.maximum(0, t - 0.07) / 0.05) * (t >= 0.07)
    return (a + b) * 0.5


def digital_clap(k=7):
    """Aplausos digitales: ráfaga de palmas de ruido recortado (bitcrush), fría."""
    out = np.zeros(int(0.7 * SR))
    for i in range(k):
        m = int(0.05 * SR); tt = t_axis(m)
        c = noise_band(m, 900, 5000) * np.exp(-tt / 0.012)
        c = np.round(c * 6) / 6
        put(out, c, rng.uniform(0, 0.45), rng.uniform(0.4, 1.0))
    return out


def dig():
    """Pala que entra en la tierra: raspado + golpe sordo + tierra que cae."""
    n = int(0.75 * SR); t = t_axis(n)
    scrape = noise_band(n, 500, 3500) * np.clip(t / 0.02, 0, 1) * np.exp(-t / 0.07) * 0.5
    thud = np.sin(2 * np.pi * (75 + 40 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.06) * 0.8
    dirt = np.zeros(n)
    for c in rng.uniform(0.32, 0.6, 40):
        i = int(c * SR); m = 300
        dirt[i:i + m] += noise_band(m, 1200, 6000) * np.exp(-np.arange(m) / 50) * rng.uniform(0.1, 0.4)
    return room(scrape + thud + dirt, 0.2)


def plant():
    n = int(1.2 * SR); t = t_axis(n)
    thump = np.sin(2 * np.pi * (60 + 30 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.08) * 0.6
    return thump + bell(1568, 1.2, 0.35)[:n]


def screen_off():
    """Pantallas que se apagan: zumbido que cae + clic."""
    n = int(0.6 * SR); t = t_axis(n)
    f = 900 * np.exp(-t / 0.12) + 60
    hum = np.sin(np.cumsum(2 * np.pi * f / SR)) * np.exp(-t / 0.2) * 0.4
    click = noise_band(n, 2000, 8000) * np.exp(-t / 0.004) * 0.6
    return hum + click


def gust(dur):
    """Ráfaga de viento frío lateral que crece y se corta en seco."""
    n = int(dur * SR); t = t_axis(n); u = t / dur
    out = np.zeros(n); blk = 1200; zi = None; x = rng.standard_normal(n)
    for i in range(0, n, blk):
        fc = 350 + 1700 * (i / n) ** 1.3
        s = sos('band', [fc * 0.55, fc * 1.7], 2)
        if zi is None:
            zi = signal.sosfilt_zi(s) * 0
        out[i:i + blk], zi = signal.sosfilt(s, x[i:i + blk], zi=zi)
    flutter = 0.75 + 0.25 * np.sin(2 * np.pi * 5.5 * t) * np.sin(2 * np.pi * 0.9 * t)
    return (out + wind(dur) * 0.4) * u ** 1.2 * flutter * np.clip((dur - t) / 0.04, 0, 1)


def rubber_strain():
    """El globo se tensa y cruje (goma que chirría)."""
    n = int(0.35 * SR); t = t_axis(n)
    f = 180 + 120 * np.sin(2 * np.pi * 7 * t)
    tone = signal.sawtooth(np.cumsum(2 * np.pi * f / SR)) * np.sin(np.pi * t / 0.35) ** 2
    return signal.sosfilt(sos('band', [250, 1800], 2), tone) * 0.4 + np.pad(crack(0.5), (0, n))[:n] * 0.5


def balloon_pop():
    """POP seco y contundente: transitorio de banda ancha + golpe grave corto, sin cola de sala."""
    n = int(0.25 * SR); t = t_axis(n)
    snap = rng.standard_normal(n) * np.exp(-t / 0.006)
    snap = signal.sosfilt(sos('high', 400), snap)
    body = np.sin(2 * np.pi * (120 + 200 * np.exp(-t / 0.004)) * t) * np.exp(-t / 0.025) * 0.9
    return snap * 1.2 + body


def fall_whoosh(dur):
    return whoosh(dur, True) * 0.8 + wind(dur) * 0.3 * np.linspace(0.2, 1, int(dur * SR))


def ice_burst():
    """El cuerpo de likes se rompe en fragmentos fríos."""
    n = int(1.2 * SR); t = t_axis(n)
    out = noise_band(n, 2500, 11000) * np.exp(-t / 0.1) * 0.4
    for k in range(40):
        i = int(abs(rng.normal(0, 0.15)) * SR); m = int(0.2 * SR)
        if i + m < n:
            out[i:i + m] += np.sin(2 * np.pi * rng.uniform(3000, 9000) * np.arange(m) / SR) * np.exp(-np.arange(m) / rng.uniform(200, 1500)) * rng.uniform(0.1, 0.4)
    thud = np.sin(2 * np.pi * (60 + 50 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.08) * 0.6
    return room(out + thud, 0.35, 0.4)


def flop():
    n = int(0.4 * SR); t = t_axis(n)
    return (noise_band(n, 200, 1500) * np.exp(-t / 0.05) * 0.6 + np.sin(2 * np.pi * 90 * t) * np.exp(-t / 0.05) * 0.4)


def root_pulse(f0=110):
    """Pulso de energía dorada que sube por las raíces: latido grave + brillo."""
    n = int(0.6 * SR); t = t_axis(n)
    thr = np.sin(2 * np.pi * (f0 * (1 + 0.5 * t)) * t) * np.exp(-t / 0.12) * 0.6
    return thr + shimmer(0.6, f0 * 12, 0.4)[:n]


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


def main():
    os.makedirs(BUILD, exist_ok=True)
    music = load_slice()
    mono = music.mean(axis=1)
    n = len(music)
    tt = t_axis(n)
    drop = find_rise(mono, 7.95, 8.2)                       # drop real (el prompt dice 8.00)
    K = kicks(mono, drop - 0.03, DUR - 0.2)
    kt = [k['t'] for k in K]
    sil = [round(rms_db(mono[int(a * SR):int((a + 0.05) * SR)]), 1) for a in np.arange(7.40, 8.15, 0.05)]

    # ---- música: intro filtrado (650 Hz) y bajado; el filtro se abre del todo en el drop
    lp = np.stack([signal.sosfiltfilt(sos('low', 650, 4), music[:, c]) for c in range(2)], 1)
    lp_db = rms_db(lp[:int(7.5 * SR)].mean(1))
    intro_g = min(-6.0, -22.5 - lp_db)                        # -6 dB pedidos + recorte extra si hace falta (regla 6)
    xf = np.clip((tt - (drop - 0.12)) / 0.1, 0, 1)[:, None]  # crossfade dentro del silencio nativo
    mus = lp * 10 ** (intro_g / 20) * (1 - xf) + music * xf
    mus *= np.clip((DUR - tt) / 0.06, 0, 1)[:, None]

    # ---- guion de efectos
    pre = np.zeros(n); amb = np.zeros(n); drp = np.zeros(n)
    tones = [1976, 2093, 2349, 2637]
    for i, l in enumerate(EV['likes']):
        put(pre, notif(tones[i % 4]), l - 0.33, 0.55)
        put(pre, inflate(), l - 0.05, 0.8 + 0.04 * i)
    for c in EV['claps']:
        put(pre, digital_clap(), c, 0.55)
    for d in EV['digs']:
        put(pre, dig(), d - 0.03, 0.9)
    put(pre, plant(), EV['plant'], 0.7)
    put(pre, screen_off(), EV['off'], 0.9)
    w0, w1 = EV['wind']
    put(amb, gust(w1 - w0), w0, 1.0)
    for c in EV['cracks']:
        put(pre, rubber_strain(), c - 0.02, 0.8)
    put(drp, balloon_pop(), POP, 1.0)                           # en el bus del drop (pico propio)
    put(drp, boom(), drop, 1.0)
    put(drp, shimmer(2.2, 1175, 1.0), drop, 0.7)
    put(drp, fall_whoosh(0.65), drop + 0.02, 0.8)
    land = round(drop + 0.68, 3)
    put(drp, ice_burst(), land, 0.9)
    put(drp, flop(), 9.62, 0.5)
    put(drp, swell(3.6) * 0.8, 8.5, 0.6)
    put(drp, rumble(1.5), 8.5, 0.5)
    grow = [k for k in kt if 12.0 <= k <= 15.5]
    for k in kt:
        if 8.4 < k < 21.8:
            put(drp, root_pulse(110 if k not in grow else 82), k, 0.35 if k not in grow else 0.6)
    notes = [880, 988, 1109, 1175, 1319, 1480, 1568]
    for i, g in enumerate(grow):
        put(drp, stone(0.9, 0.3), g, 0.55); put(drp, solidify(notes[i % 7]), g, 0.6)
    after = [k for k in kt if k > 15.5]
    txt1 = after[0]
    txt2 = min(after, key=lambda k: abs(k - 18.3))
    put(drp, warm_swell(6.0), 15.6, 0.9)
    put(drp, wind(6.4) * 0.5, 15.5, 0.6)
    put(drp, shimmer(2.0, 1568, 0.8), txt1, 0.5); put(drp, shimmer(2.0, 1760, 0.8), txt2, 0.5)

    # ---- mezcla: cada bus relativo a la música, techo de pico, una ganancia lineal final
    lv = lambda x, a, b: rms_db(x[int(a * SR):int(b * SR)])
    pk = lambda x: 20 * np.log10(np.max(np.abs(x)) + 1e-12)
    sat = lambda x: np.tanh(x / (np.max(np.abs(x)) + 1e-9) * 1.8) / np.tanh(1.8)
    mm = mus.mean(axis=1)
    bus = np.zeros(n)
    for x, a, b, rel, ceil in [(pre, 0.3, 5.2, -6.0, -22.0), (amb, 5.4, 7.4, -3.0, -18.0), (drp, drop, 21.5, -13.0, -10.0)]:
        y = sat(x)
        g = min(lv(mm, a, b) + rel - lv(y, a, b), ceil - pk(y))
        bus += y * 10 ** (g / 20)
        if x is drp:
            bus_drp = y * 10 ** (g / 20)
    gate = np.clip((7.67 - tt) / 0.02, 0, 1)                    # silencio nativo real 7.68-8.09: solo el POP
    mix = mus + ((bus - bus_drp) * gate + bus_drp)[:, None]
    # ganancia: post-drop por segundo dentro de -10..-12.5 dB RMS, LUFS cerca de -11.5, pico <= -1 dBFS
    sec = lambda x: [rms_db(x[int(s * SR):int((s + 1) * SR)].mean(1)) for s in range(9, 22)]
    raw = os.path.join(BUILD, 'audio_mix_raw.wav')
    write_wav(raw, mix)
    i0_, p0 = measure(raw)
    gain = min(TARGET_LUFS - i0_, -1.0 - p0, -10.15 - max(sec(mix)))
    final = os.path.join(BUILD, 'audio_final.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'volume={gain:.2f}dB', '-c:a', 'pcm_s24le', final], check=True)
    i1_, p1 = measure(final)
    post_wav = os.path.join(BUILD, 'audio_post_drop.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', final, '-ss', f'{drop:.3f}', '-c:a', 'pcm_s24le', post_wav], check=True)
    i_post, _ = measure(post_wav)
    os.remove(post_wav)
    raw_f = subprocess.run(['ffmpeg', '-v', 'error', '-i', final, '-ac', '2', '-f', 'f32le', '-'], capture_output=True).stdout
    fm = np.frombuffer(raw_f, np.float32).reshape(-1, 2).astype(np.float64).mean(axis=1)
    L = lambda a, b: round(rms_db(fm[int(a * SR):int(b * SR)]), 1)

    # ---- regla 6: validación automática
    curve = [L(s, s + 1) for s in range(22)]
    intro = L(0, 7.5)
    post = [L(s, s + 1) for s in range(9, 22)]
    jump = round(L(drop, drop + 1.0) - intro, 1)
    sil_pre, sil_post = L(7.69, POP - 0.005), L(POP + 0.09, drop - 0.02)
    print('RMS por segundo (dB):', ' '.join(f'{i}:{v}' for i, v in enumerate(curve)))
    print(f'intro 0-7.5 s = {intro} dB (max por segundo {max(curve[:7])}) | silencio {sil_pre} / {sil_post} dB alrededor del POP')
    print(f'salto en el drop ({drop:.3f}s) = +{jump} dB | post-drop 9-22 s: {min(post)} .. {max(post)} dB')
    ok = intro <= -18 and max(curve[:7]) <= -18 and jump >= 10 and all(-12.5 <= v <= -10 for v in post) and sil_pre < -25 and sil_post < -25
    assert ok, 'REGLA 6 NO CUMPLIDA'
    print('REGLA 6: OK')

    SH = dict(drop=round(drop, 3), pop=POP, land=land, kicks=K, grow=grow, txt1=txt1, txt2=txt2)
    tl = dict(duration=DUR, fps=30, anim_fps=12, src=[SRC_START, SRC_END], beats=K, sh=SH, ev=EV,
              gain_db=round(gain, 2), intro_gain_db=round(intro_g, 2), lufs=i1_, true_peak=p1, rms_curve=curve,
              intro_db=intro, jump_db=jump, lufs_post_drop=i_post, silence_native=sil)
    with open(os.path.join(BUILD, 'timeline.json'), 'w') as fh:
        json.dump(tl, fh, indent=1)
    print(f'drop {drop:.3f}s | bombos {kt}')
    print(f'pilar crece en {grow} | textos {txt1} / {txt2}')
    print(f'intro: lowpass 650 Hz + {intro_g:+.1f} dB | ganancia final {gain:+.2f} dB | loudness total {i1_} LUFS | post-drop {i_post} LUFS | pico {p1} dBFS')


if __name__ == '__main__':
    main()
