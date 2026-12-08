"""S4 E07 (ES) - "ACTÚA COMO QUIERES SER" - audio. Temporada 4: formato narrado cinematográfico.

Locución: `voces_t4/s4_e07_voz.mp3` (73.48 s) desde 0.00 s; video de 74.5 s.
Música: `beats edit/28 - Resonance (Slowed Reverb) - HOME [T4 Narrado].mp3`, tramo 0.0 -> 74.5 s con fade-out suave
73.2-74.5 s.
  - voz: highpass 80 Hz + compresión suave 3:1 + normalizada a -14.5 LUFS;
  - ducking: synthwave a ~-26 dB RMS bajo la voz (siempre al menos 8 dB por debajo de ella en cada frase) que sube
    a ~-20 dB en las pausas clave (tras "eres", "quejarse", "cuenta", "mal" y "confianza") y, desde "Porque aquí
    está el secreto" (51.2 s), más cálida bajo la voz hasta el cierre (~-16 dB al terminar la voz);
  - SFX (-18 a -21 dB): alarma digital 06:00 apagada de un toque (18.1 s), celular que se bloquea en seco boca
    abajo, teclado/lápiz trabajando en silencio (28.9 s), pasos firmes en mármol (41.3 s), la caja que cae (47 s) y
    resonancia dorada al fundirse con su holograma (66.3 s).
Los tiempos de cada palabra salen de `voz_palabras.json` (transcripción con marcas de tiempo por palabra, cuadrada
luego frase a frase con el arranque real de la voz) y los subtítulos (frases cortas, palabra clave entre
*asteriscos*) se escriben en build/timeline.json.
"""

import json
import os
import subprocess
import unicodedata

import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BUILD = os.path.join(HERE, 'build')
MUSIC = os.path.join(ROOT, 'beats edit', '28 - Resonance (Slowed Reverb) - HOME [T4 Narrado].mp3')
MUSIC_SS = 0.0
VOICE = os.path.join(ROOT, 'voces_t4', 's4_e07_voz.mp3')
WORDS = os.path.join(HERE, 'voz_palabras.json')

SR = 48000
DUR = 74.5
VOICE_LUFS = -14.5
M_UNDER, M_PAUSE, M_EMO, M_END = -25.6, -22.5, -20.0, -13.0
M_LATE = -23.6                          # bajo la voz desde "Porque aquí está el secreto": más cálida hacia el cierre

# bloques de subtítulos (en orden; cada bloque consume tantas palabras de la voz como tiene)
SUBS = [
    'NADIE SE DESPIERTA UNA MAÑANA', 'SINTIÉNDOSE *LISTO*', 'PARA LA VIDA QUE *SUEÑA*.',
    'PRIMERO *ACTÚAS*', 'COMO ESA PERSONA', 'Y UN DÍA TE DAS CUENTA', 'DE QUE *YA LO ERES*.',
    '*PIÉNSALO* BIEN.', 'ESA *VERSIÓN TUYA*', 'QUE YA LOGRÓ TODO', 'LO QUE HOY VES *LEJANO*,',
    '¿A QUÉ HORA', 'SE *LEVANTARÍA* MAÑANA?', 'A LAS *SEIS*,', 'SIN *NEGOCIAR*', 'CON LA *ALARMA*.',
    '¿CÓMO CUIDARÍA SU *CUERPO*?', '¿QUÉ DEJARÍA DE *CONSUMIR*', 'EN SU *CELULAR*?',
    '¿CON *QUIÉN* ELEGIRÍA', 'PASAR SU *TIEMPO*?',
    '¿CUÁNTAS *HORAS* TRABAJARÍA', 'EN *SILENCIO*,', 'SIN *QUEJARSE*?',
    'PUES EMPIEZA A SER', '*EXACTAMENTE* ESO.', '*HOY*,', 'AUNQUE TODAVÍA NO VEAS', 'NI UN SOLO *RESULTADO*', 'EN TU CUENTA.',
    'SIENTE CÓMO *CAMINARÍA*', 'ESA VERSIÓN DE TI,', 'CÓMO *HABLARÍA*', 'CUANDO ENTRA', 'EN UNA *HABITACIÓN*,',
    'CÓMO *RESPONDERÍA*', 'CUANDO ALGO SALE *MAL*.',
    'PORQUE AQUÍ ESTÁ EL *SECRETO*', 'QUE CASI NADIE ENTIENDE.', 'NO NECESITAS *CONFIANZA*', 'PARA EMPEZAR A ACTUAR.',
    'NECESITAS EMPEZAR A *ACTUAR*', 'PARA *GANARTE*', 'TU PROPIA *CONFIANZA*.',
    '*PRACTICA* HOY A LA PERSONA', 'QUE QUIERES SER *MAÑANA*', 'HASTA QUE DEJE DE SER', 'UN *ENSAYO*', 'Y SE VUELVA TU *REALIDAD*.',
    '*SÍGUEME* SI HOY EMPIEZAS', 'A *ACTUAR* COMO', 'TU *MEJOR VERSIÓN*.',
]
INSERT = []

# coreografía (la imagen usa exactamente estos tiempos; se completan en main() con las palabras reales)
EMO_AFTER = ['eres', 'quejarse', ('cuenta', 2), 'mal', ('confianza', 2)]      # pausas clave: la música respira
T_DESK, T_BLOCKS = 28.75, 33.5                # cortes de escena (iguales en la imagen)
BOX = 47.0                                    # la caja toca el suelo delante de él
BLOCK0, BLOCK_PER, BLOCK_N, BLOCK_SET = 34.0, 1.3, 5, 0.95   # cada ciclo: se agacha, levanta el bloque y lo asienta
# pasos (instante de la primera pisada, periodo, número de pisadas); la imagen apoya los pies en estos mismos tiempos
STEPS = dict(street=[26.35, 0.5, 4], door=[41.3, 0.55, 10], gallery=[51.45, 0.6, 16], view=[62.75, 0.62, 15])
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




# ------------------------------------------------------------------ T4: voz, palabras y subtítulos
ALIAS = {'5': 'cinco', '10': 'diez', 'apague': 'apaga', '2': 'dos', 'espere': 'esperes', 'quiere': 'quieres', '6': 'seis'}      # cifras y una vocal mal oída por la transcripción


def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if c.isalnum() and unicodedata.category(c) != 'Mn')
    return ALIAS.get(s, s)


def load_words():
    segs = json.load(open(WORDS))
    return [dict(w=x['w'].strip(), s=x['s'], e=x['e']) for s in segs for x in s['words']]


def speech_islands(v, thr=-42.0):
    """Tramos con voz real (energía en cuadros de 10 ms; huecos de menos de 0.25 s se unen)."""
    hop = int(0.01 * SR)
    e = np.array([20 * np.log10(np.sqrt(np.mean(v[i:i + hop] ** 2)) + 1e-9) for i in range(0, len(v) - hop, hop)])
    act, isl, i = e > thr, [], 0
    while i < len(act):
        if act[i]:
            j = i
            while j < len(act) and (act[j] or act[j:j + 25].any()):
                j += 1
            if (j - i) * 0.01 > 0.12:
                isl.append([i * 0.01, j * 0.01])
            i = j
        else:
            i += 1
    return isl


def refine_words(words, v):
    """Las marcas de Whisper pueden llegar hasta 0.4 s tarde: cada frase se cuadra con el arranque real de la voz."""
    isl = speech_islands(v)
    out, k, prev_end, log = [dict(x) for x in words], 0, 0.0, []
    for a, b in speech_spans(words):
        idx = [i for i, x in enumerate(words) if x['s'] >= a - 1e-6 and x['e'] <= b + 1e-6]
        near = min(isl, key=lambda s_: abs(s_[0] - a))
        d = near[0] - a
        if abs(d) <= 0.45 and abs(d) >= 0.04:
            d = max(d, prev_end + 0.05 - a)
            for i in idx:
                out[i]['s'] = round(out[i]['s'] + d, 3); out[i]['e'] = round(out[i]['e'] + d, 3)
            log.append((round(a, 2), round(d, 2)))
        prev_end = out[idx[-1]]['e'] if idx else prev_end
    return out, log


def build_subs(words):
    out, k = [], 0
    for line in SUBS:
        toks = line.replace('*', '').split()
        ws = words[k:k + len(toks)]
        assert [norm(t) for t in toks] == [norm(x['w']) for x in ws], (line, [x['w'] for x in ws])
        out.append(dict(text=line, s=ws[0]['s'], e=ws[-1]['e'], words=[[x['s'], x['e']] for x in ws]))
        k += len(toks)
    assert k == len(words), f'{len(words) - k} palabras sin subtítulo'
    for i, b in enumerate(out):                                   # visible desde 60 ms antes hasta el siguiente bloque
        nxt = out[i + 1]['s'] if i + 1 < len(out) else DUR
        b['t0'] = round(max(0.0, b['s'] - 0.06), 3)
        b['t1'] = round(min(nxt - 0.06, b['e'] + 0.55) if nxt - b['e'] < 1.2 else b['e'] + 0.55, 3)
    return out


def speech_spans(words, join=0.45):
    sp = []
    for x in words:
        if sp and x['s'] - sp[-1][1] < join:
            sp[-1][1] = x['e']
        else:
            sp.append([x['s'], x['e']])
    return sp


def load_mono(path, dur):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(np.float64)
    n = int(round(dur * SR))
    return np.pad(x, (0, max(0, n - len(x))))[:n]


def load_stereo(path, dur, ss=0.0):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(ss), '-t', str(dur), '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    n = int(round(dur * SR))
    return np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]


def smooth_env(x2, sec):
    k = max(1, int(sec * SR))
    return signal.fftconvolve(x2, np.ones(k) / k, mode='same')


def compress(v, thr=-26.0, ratio=3.0, att=0.008, rel=0.15):
    """Compresor suave 3:1 (detector RMS con ataque/relajación)."""
    lvl = 10 * np.log10(smooth_env(v * v, 0.01) + 1e-12)
    over = np.maximum(0, lvl - thr)
    g = -over * (1 - 1 / ratio)
    a_, r_ = np.exp(-1 / (att * SR)), np.exp(-1 / (rel * SR))
    out = np.empty_like(g); s_ = 0.0
    for i in range(0, len(g), 48):                                  # control cada 1 ms
        tgt = g[i]
        s_ = a_ ** 48 * s_ + (1 - a_ ** 48) * tgt if tgt < s_ else r_ ** 48 * s_ + (1 - r_ ** 48) * tgt
        out[i:i + 48] = s_
    return v * 10 ** (out / 20)


def limit(x, lim=0.79):
    """Limitador de picos de la voz (alimiter de ffmpeg, ataque 2 ms) para normalizar sin saturar."""
    a, b = os.path.join(BUILD, '_lim_in.wav'), os.path.join(BUILD, '_lim_out.wav')
    write_wav(a, np.stack([x, x], 1))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a, '-af', f'alimiter=limit={lim}:attack=2:release=40:level=false', '-c:a', 'pcm_f32le', b], check=True)
    y = load_stereo(b, len(x) / SR).mean(axis=1)
    return y[:len(x)]


def lufs_of(x):
    p = os.path.join(BUILD, '_tmp_meas.wav')
    st = np.stack([x, x], 1) if x.ndim == 1 else x
    write_wav(p, st)
    return measure(p)


def active_rms_db(x, frac=20):
    """RMS de los tramos activos de un SFX (cuadros de 50 ms a menos de `frac` dB de su máximo)."""
    m = x if x.ndim == 1 else x.mean(axis=1)
    hop = int(0.05 * SR); fr = [np.mean(m[i:i + hop] ** 2) for i in range(0, len(m) - hop, hop)]
    fr = np.array(fr) + 1e-15; db = 10 * np.log10(fr)
    sel = fr[db > db.max() - frac]
    return 10 * np.log10(np.mean(sel))


def at_level(x, target):
    return x * 10 ** ((target - active_rms_db(x)) / 20)


def mirror_hum(dur):
    n = int(dur * SR); t = t_axis(n)
    hum = sum(g * np.sin(2 * np.pi * f * t + 0.7 * np.sin(2 * np.pi * 0.35 * t * (i + 1))) for i, (f, g) in enumerate([(55, 0.5), (110, 0.3), (165, 0.12), (880, 0.03), (1320, 0.02)]))
    air = noise_band(n, 2000, 7000) * 0.04 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.5 * t))
    return (hum + air) * np.clip(t / 0.6, 0, 1) * np.clip((dur - t) / 1.2, 0, 1)


def sofa_flop():
    n = int(0.7 * SR); t = t_axis(n)
    cushion = noise_band(n, 120, 900) * np.exp(-t / 0.09) * 0.8
    springs = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / 0.18) * 0.06 for f in (310, 470, 620))
    return room(cushion + springs + np.sin(2 * np.pi * (70 + 30 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.08) * 0.5, 0.2, 0.25)


def sub_drop(dur=1.6):
    n = int(dur * SR); t = t_axis(n)
    f = 30 + 34 * np.exp(-t / 0.35)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.7) * np.clip(t / 0.01, 0, 1)


def gold_dust(dur):
    n = int(dur * SR); out = np.zeros(n)
    for c in rng.uniform(0.0, dur - 0.4, int(dur * 18)):
        m = int(0.35 * SR); tt = t_axis(m); f = rng.uniform(2200, 6200)
        put(out, np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.08) * rng.uniform(0.2, 0.6), c)
    return room(out, 0.5, 0.6) * np.sin(np.pi * t_axis(n) / dur) ** 0.5


def dry_hit():
    """Golpe grave y seco al tachar un monolito: bombo profundo, chasquido de piedra y una cola corta y oscura."""
    n = int(1.2 * SR); t = t_axis(n)
    sub = np.sin(2 * np.pi * (48 + 70 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.22)
    snap = noise_band(n, 900, 5000) * np.exp(-t / 0.012) * 0.45
    body = noise_band(n, 120, 700) * np.exp(-t / 0.06) * 0.35
    return room(sub + snap + body, 0.25, 0.5)


def cold_wind(dur):
    """Viento frío de cementerio: soplo grave con silbido hueco que sube y baja, filtrado para quedar detrás de la voz."""
    x = wind(dur)
    n = len(x); t = t_axis(n)
    howl = np.sin(2 * np.pi * np.cumsum(420 + 90 * np.sin(2 * np.pi * 0.17 * t) + 40 * np.sin(2 * np.pi * 0.41 * t)) / SR)
    howl = howl * (0.5 + 0.5 * np.sin(2 * np.pi * 0.13 * t + 2)) ** 2 * 0.12
    x = x + signal.sosfilt(sos('band', [300, 900], 2), howl + noise_band(n, 300, 900) * 0.05)
    return room(x, 0.35, 0.8) * np.clip(t / 1.5, 0, 1) * np.clip((dur - t) / 1.5, 0, 1)


def hollow_applause(dur=2.6):
    """Aplausos huecos con eco: unas pocas palmadas sueltas en una sala vacía, sin ganas."""
    out = np.zeros(int(dur * SR))
    for c in (0.0, 0.31, 0.58, 0.92, 1.33):
        m = int(0.09 * SR); tt = t_axis(m)
        clap = noise_band(m, 700, 4200) * np.exp(-tt / 0.011) + noise_band(m, 250, 900) * np.exp(-tt / 0.02) * 0.4
        put(out, clap * (1.0 - 0.13 * c), c)
    y = out.copy()
    for d, g in ((0.21, 0.45), (0.43, 0.28), (0.66, 0.16), (0.9, 0.09)):       # eco de sala vacía
        put(y, signal.sosfilt(sos('low', 2600, 2), out) * g, d)
    return room(y, 0.45, 1.0)


def heavy_stone():
    """Piedra pesada: un bloque enorme que asienta contra el muro, crujido y polvo."""
    out = np.zeros(int(1.8 * SR))
    put(out, stone(1.4, 0.4), 0.0)
    n = int(0.9 * SR); t = t_axis(n)
    put(out, noise_band(n, 150, 1400) * np.exp(-t / 0.25) * 0.35, 0.02)
    put(out, crumble(1.2) * 0.35, 0.15)
    return room(out, 0.35, 0.7)


def heavy_rain(dur):
    """Lluvia intensa de madrugada sobre chapa y asfalto."""
    x = rain(dur) * 1.0 + noise_band(int(dur * SR), 400, 3000) * 0.25
    for c in rng.uniform(0.1, dur - 0.1, int(dur * 9)):
        m = int(0.03 * SR); tt = t_axis(m)
        put(x, np.sin(2 * np.pi * rng.uniform(1800, 3200) * tt) * np.exp(-tt / 0.004) * 0.3, c)
    n = len(x); t = t_axis(n)
    return room(x, 0.25, 0.4) * np.clip(t / 0.6, 0, 1) * np.clip((dur - t) / 0.8, 0, 1)


def fire_up():
    """Fuego que se enciende: chasquido de chispa, soplo que prende y crepitar cálido."""
    n = int(2.4 * SR); t = t_axis(n); out = np.zeros(n)
    m = int(0.06 * SR); tt = t_axis(m)
    put(out, noise_band(m, 2000, 8000) * np.exp(-tt / 0.008) * 0.7, 0.0)
    put(out, whoosh(0.8, True) * 0.9, 0.04)
    roar = signal.sosfilt(sos('low', 900, 2), rng.standard_normal(n)) * np.clip((t - 0.25) / 0.4, 0, 1) * np.exp(-np.maximum(0, t - 1.0) / 1.2) * 0.6
    out += roar
    for c in rng.uniform(0.35, 2.3, 26):
        k = int(0.015 * SR); tk = t_axis(k)
        put(out, noise_band(k, 1500, 7000) * np.exp(-tk / 0.003) * rng.uniform(0.2, 0.55), c)
    return room(out, 0.25, 0.4)


def sub_pulse(dur, period=1.0):
    """Pulso sub-bass lento al elevarse sobre la curva: latidos graves y una nota sostenida que crece."""
    n = int(dur * SR); t = t_axis(n); out = np.zeros(n)
    k = 0
    while k * period < dur - 0.3:
        m = int(0.8 * SR); tt = t_axis(m)
        put(out, np.sin(2 * np.pi * (42 + 22 * np.exp(-tt / 0.04)) * tt) * np.exp(-tt / 0.3), k * period)
        k += 1
    drone = np.sin(2 * np.pi * 55 * t) * 0.18 * np.clip(t / dur, 0, 1)
    return (out + drone) * np.clip(t / 0.3, 0, 1) * np.clip((dur - t) / 0.6, 0, 1)


def anvil_tink():
    """Martillazo en el yunque: golpe metálico agudo y corto."""
    n = int(0.5 * SR); t = t_axis(n)
    metal = sum(g * np.sin(2 * np.pi * f * t + rng.random() * 6) * np.exp(-t / d) for f, g, d in [(1180, 1.0, 0.09), (2730, 0.6, 0.06), (4120, 0.35, 0.04), (620, 0.4, 0.05)])
    return room(metal + noise_band(n, 2000, 8000) * np.exp(-t / 0.006) * 0.5, 0.2, 0.3)


def alarm_tap(ring=0.55):
    """Alarma digital de las 06:00: dos pitidos cortos y un toque seco que la apaga."""
    n = int((ring + 0.6) * SR); out = np.zeros(n)
    put(out, alarm(ring) * 0.9, 0.0)
    put(out, click() * 0.8, ring)
    return room(out, 0.2, 0.3)


def phone_lock():
    """Celular boca abajo: golpe sordo contra la mesa y el clic seco del bloqueo."""
    n = int(0.9 * SR); t = t_axis(n); out = np.zeros(n)
    thud = np.sin(2 * np.pi * (95 + 80 * np.exp(-t / 0.01)) * t) * np.exp(-t / 0.05) + noise_band(n, 300, 2500) * np.exp(-t / 0.02) * 0.5
    put(out, thud, 0.0)
    put(out, clic() * 0.7, 0.07)
    return room(out, 0.2, 0.3)


def typing(dur):
    """Teclado y lápiz trabajando en silencio: teclas suaves e irregulares con rasgueos de grafito."""
    n = int(dur * SR); out = np.zeros(n); t = t_axis(n)
    c = 0.05
    while c < dur - 0.1:
        m = int(0.05 * SR); tm = t_axis(m)
        k = noise_band(m, 1800, 6500) * np.exp(-tm / 0.004) * rng.uniform(0.4, 0.9) + np.sin(2 * np.pi * rng.uniform(380, 520) * tm) * np.exp(-tm / 0.01) * 0.25
        put(out, k, c)
        c += rng.choice([0.09, 0.12, 0.15, 0.21, 0.42], p=[0.3, 0.3, 0.2, 0.12, 0.08])
    scr = noise_band(n, 2500, 7000) * (0.5 + 0.5 * np.sin(2 * np.pi * 5.3 * t)) ** 2 * 0.12 * (np.sin(2 * np.pi * 0.31 * t) > 0.3)
    return room(out + scr, 0.18, 0.25) * np.clip(t / 0.3, 0, 1) * np.clip((dur - t) / 0.4, 0, 1)


def marble_steps(times):
    """Pasos firmes en suelo de mármol: tacón seco y una cola de sala grande."""
    t0 = times[0]; n = int((times[-1] - t0 + 1.2) * SR); out = np.zeros(n)
    for k, p in enumerate(times):
        m = int(0.3 * SR); tm = t_axis(m)
        hit = noise_band(m, 1200, 7000) * np.exp(-tm / 0.009) * 0.8 + np.sin(2 * np.pi * (160 + 60 * np.exp(-tm / 0.005)) * tm) * np.exp(-tm / 0.025) * 0.6
        put(out, hit * (0.9 + 0.1 * (k % 2)), p - t0)
    y = out.copy()
    for d, g in ((0.11, 0.3), (0.23, 0.18), (0.37, 0.09)):
        put(y, signal.sosfilt(sos('low', 3500, 2), out) * g, d)
    return room(y, 0.35, 0.6)


def box_fall():
    """Una caja de cartón pesada que cae de lo alto y golpea el mármol."""
    n = int(1.4 * SR); t = t_axis(n); out = np.zeros(n)
    put(out, whoosh(0.35, True) * 0.25, 0.0)
    m = int(0.8 * SR); tm = t_axis(m)
    hit = np.sin(2 * np.pi * (70 + 90 * np.exp(-tm / 0.015)) * tm) * np.exp(-tm / 0.09) + noise_band(m, 200, 1800) * np.exp(-tm / 0.04) * 0.7
    put(out, hit, 0.33)
    put(out, hit * 0.25, 0.52)
    return room(out, 0.35, 0.6)


def gold_resonance():
    """Resonancia dorada al fundirse con su holograma: golpe grave, campana cálida y un brillo que se abre."""
    n = int(3.2 * SR); t = t_axis(n); out = np.zeros(n)
    put(out, solidify(660) * 0.9, 0.0)
    put(out, bell(990, 2.6, 0.5), 0.02)
    put(out, bell(1320, 2.4, 0.3), 0.05)
    put(out, shimmer(2.6, 1760, 0.5), 0.1)
    out += np.sin(2 * np.pi * 110 * t) * np.exp(-t / 1.4) * 0.25 * np.clip(t / 0.05, 0, 1)
    return room(out, 0.4, 1.0)


def block_set():
    """Un bloque dorado que se asienta sobre otro: toque sordo de piedra pulida."""
    n = int(0.5 * SR); t = t_axis(n)
    return room(np.sin(2 * np.pi * (180 + 60 * np.exp(-t / 0.01)) * t) * np.exp(-t / 0.05) + noise_band(n, 800, 4000) * np.exp(-t / 0.01) * 0.4, 0.25, 0.3)


def foot_times(name):
    t0, per, cnt = STEPS[name]
    return [t0 + per * k for k in range(cnt)]


def main():
    os.makedirs(BUILD, exist_ok=True)
    n = int(round(DUR * SR)); tt = t_axis(n)
    raw = load_words()
    words, shifts = refine_words(raw, load_mono(VOICE, DUR))
    subs = build_subs(words)
    spans = speech_spans(words)
    print('frases ajustadas al arranque real de la voz (s, Δ):', shifts)

    def w(text, nth=1, end=False):                                  # inicio (o fin) de la n-ésima palabra `text`
        k = 0
        for x in words:
            if norm(x['w']) == norm(text):
                k += 1
                if k == nth:
                    return round(x['e'] if end else x['s'], 3)
        raise KeyError(text)

    # ---- voz: highpass 80 Hz + 3:1 + -14.5 LUFS
    v = load_mono(VOICE, DUR)
    v = signal.sosfilt(sos('high', 80, 4), v)
    v = compress(v)
    for _ in range(3):
        li, _p = lufs_of(v)
        v = limit(v * 10 ** ((VOICE_LUFS - li) / 20))
    v_lufs, v_peak = lufs_of(v)
    assert np.max(np.abs(v)) < 0.98, 'la voz satura'

    # ---- synthwave con ducking por objetivo de nivel
    m = load_stereo(MUSIC, DUR, MUSIC_SS)
    mm = m.mean(axis=1)
    LATE = w('porque')
    tgt = np.where(tt >= LATE, M_LATE, M_UNDER).astype(float)
    tgt = tgt + (M_LATE - M_UNDER) * 0                            # (rampa suave abajo)
    rampL = np.clip((tt - LATE + 0.5) / 1.0, 0, 1)
    tgt = M_UNDER + (M_LATE - M_UNDER) * rampL
    for a0, a1 in spans:                                            # la voz siempre >= 8 dB sobre la música en cada frase
        j0, j1 = int(a0 * SR), int(a1 * SR)
        vr = 10 * np.log10(np.mean(v[j0:j1] ** 2) + 1e-12)
        i = (tt >= a0 - 0.15) & (tt < a1 + 0.06)
        tgt[i] = np.minimum(tgt[i], vr - 8.2)
    emo_end = [w(*x, end=True) if isinstance(x, tuple) else w(x, end=True) for x in EMO_AFTER]
    pauses = []
    for (a0, a1), (b0, b1) in zip(spans[:-1], spans[1:]):
        if b0 - a1 >= 0.5:
            pauses.append([a1, b0])
    emo = []
    for a1, b0 in pauses:
        is_emo = any(abs(a1 - e) < 0.3 for e in emo_end)
        gp = b0 - a1
        up0, up1, dn0, dn1 = a1 + 0.04, a1 + min(0.3, 0.3 * gp), b0 - min(0.22, 0.25 * gp), b0 - 0.04
        i = (tt >= up0) & (tt < dn1)
        ramp = np.minimum(np.clip((tt - up0) / (up1 - up0), 0, 1), np.clip((dn1 - tt) / (dn1 - dn0), 0, 1))
        lv = M_EMO if is_emo else M_PAUSE
        tgt[i] = np.maximum(tgt[i], tgt[i] + (lv - tgt[i]) * ramp[i])
        if is_emo:
            emo.append([a1, b0])
    vend = spans[-1][1]
    i = tt >= vend + 0.05
    tgt[i] = tgt[i] + (M_END - tgt[i]) * np.clip((tt[i] - vend - 0.05) / 0.3, 0, 1)
    fade = np.clip((DUR - tt) / 1.3, 0, 1) ** 1.3                     # fade-out suave 73.2-74.5 s
    env = 10 * np.log10(smooth_env(mm * mm, 0.5) + 1e-10)
    g_db = np.clip(tgt - env, -40, 22)
    g_db = signal.sosfiltfilt(sos('low', 9, 2), g_db)
    gm = 10 ** (g_db / 20) * fade
    m = m * gm[:, None]

    # ---- SFX
    fx = np.zeros(n)
    LV = {}

    def add(name, clip, t0, level, g=1.0):
        c = at_level(clip, level) * g
        put(fx, c, t0)
        LV[name] = dict(t=round(t0, 2), db=round(active_rms_db(c), 1), dur=round(len(c) / SR, 2))

    TAP = w('a', 2)                                                   # "A las seis": el toque apaga la alarma
    RING = 0.55
    add('alarma_0600', alarm_tap(RING), TAP - RING, -19.0)
    PHONE = round(w('consumir') - 0.1, 3)                              # el celular cae boca abajo y se bloquea
    add('celular_bloqueo', phone_lock(), PHONE, -19.5)
    TYPE0, TYPE1 = T_DESK + 0.25, T_BLOCKS - 0.3
    add('teclado_lapiz', typing(TYPE1 - TYPE0), TYPE0, -21.0)
    DOOR_STEPS = foot_times('door')
    add('pasos_marmol', marble_steps(DOOR_STEPS), DOOR_STEPS[0], -20.0)
    add('caja_cae', box_fall(), BOX - 0.33, -19.0)
    FUSION = round(w('deje') - 0.12, 3)
    add('resonancia_dorada', gold_resonance(), FUSION, -18.5)
    for k in range(BLOCK_N):                                          # cada bloque dorado que se asienta
        put(fx, at_level(block_set(), -25.0), BLOCK0 + BLOCK_PER * k + BLOCK_SET)
    for p in foot_times('street'):
        put(fx, at_level(soft_step(0.8), -28.0), p)
    for p in foot_times('gallery'):
        put(fx, at_level(soft_step(0.8), -27.0), p)
    for p in foot_times('view'):
        put(fx, at_level(soft_step(0.8), -28.0), p)

    # ---- mezcla final
    stt = m + np.stack([v, v], 1) + np.stack([fx, fx], 1)
    write_wav(os.path.join(BUILD, 'audio_mix_raw.wav'), stt)
    write_wav(os.path.join(BUILD, 'stem_voz.wav'), np.stack([v, v], 1))
    write_wav(os.path.join(BUILD, 'stem_musica.wav'), m)
    write_wav(os.path.join(BUILD, 'stem_sfx.wav'), np.stack([fx, fx], 1))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(BUILD, 'audio_mix_raw.wav'), '-af',
                    'alimiter=limit=0.70:attack=2:release=60:level=false', '-c:a', 'pcm_s16le', os.path.join(BUILD, 'audio_final.wav')], check=True)
    mix_lufs, mix_peak = measure(os.path.join(BUILD, 'audio_final.wav'))

    # ---- validación
    mono_m = m.mean(axis=1)
    R = lambda x, a, b: round(20 * np.log10(np.sqrt(np.mean(x[int(a * SR):int(b * SR)] ** 2)) + 1e-12), 1)
    under = [(round(a, 2), R(mono_m, a + 0.1, b - 0.05)) for a, b in spans if b - a > 0.45 and a >= 1.0]
    pz = [(round(a, 2), R(mono_m, a + 0.35 * (b - a), b - 0.3 * (b - a))) for a, b in emo]
    end_db = R(mono_m, vend + 0.15, vend + 0.6)                          # el segundo final, ya con la música arriba
    print(f'voz: {v_lufs} LUFS, pico {v_peak} dBFS (objetivo {VOICE_LUFS})')
    print('música bajo la voz (dB):', ' '.join(f'{a}:{d}' for a, d in under))
    print('música en las pausas clave (dB):', ' '.join(f'{a}:{d}' for a, d in pz), f'| tras la voz: {end_db} dB')
    print('SFX:', ' | '.join(f"{k} {d['t']} s {d['db']} dB" for k, d in LV.items()))
    print(f'mezcla final: {mix_lufs} LUFS integrados, pico {mix_peak} dBFS')
    u_db = [d for a, d in under if a < LATE]
    assert abs(v_lufs - VOICE_LUFS) <= 0.5
    assert -27.5 <= np.median(u_db) <= -24.5 and max(u_db) <= -24.0, 'la música tapa la voz'
    assert len(pz) == 5 and all(-22.5 <= d <= -18.0 for _, d in pz), ('las pausas clave no suben a ~-20 dB', pz)
    assert -19 <= end_db <= -14, end_db
    for k in LV:
        assert -22.0 <= LV[k]['db'] <= -17.5, k
    print('MEZCLA T4: OK')

    EV = dict(tap=TAP, ring=RING, phone=PHONE, type=[TYPE0, TYPE1], box=BOX, fusion=FUSION, block=[BLOCK0, BLOCK_PER, BLOCK_N, BLOCK_SET],
              nadie=w('nadie'), sueña=w('suena'), primero=w('primero'), actuas=w('actuas'), dia=w('dia'), eres=w('eres'), eres_end=w('eres', end=True),
              pienselo=w('piensalo'), esa=w('esa', 2), version=w('version'), logro=w('logro'), lejano=w('lejano'), hora=w('hora'), levantaria=w('levantaria'),
              seis=w('seis'), negociar=w('negociar'), alarma=w('alarma'), como=w('como', 2), cuerpo=w('cuerpo'), que_dejaria=w('dejaria'), consumir=w('consumir'),
              celular=w('celular'), con=w('con', 2), quien=w('quien'), tiempo=w('tiempo'), cuantas=w('cuantas'), horas=w('horas'), silencio=w('silencio'),
              quejarse=w('quejarse'), pues=w('pues'), exactamente=w('exactamente'), hoy=w('hoy', 2), resultado=w('resultado'), cuenta2=w('cuenta', 2),
              siente=w('siente'), caminaria=w('caminaria'), hablaria=w('hablaria'), habitacion=w('habitacion'), respondera=w('responderia'), mal=w('mal'),
              porque=w('porque'), secreto=w('secreto'), no_necesitas=w('no', 2), confianza=w('confianza'), necesitas2=w('necesitas', 2), actuar2=w('actuar', 2),
              ganarte=w('ganarte'), confianza2=w('confianza', 2), practica=w('practica'), manana2=w('manana', 3), deje=w('deje'), ensayo=w('ensayo'),
              realidad=w('realidad'), sigueme=w('sigueme'), mejor=w('mejor'), version_end=w('version', 3),
              steps=STEPS, voice_end=round(vend, 3))
    tl = dict(duration=DUR, fps=30, anim_fps=12, ev=EV, subs=subs, spans=[[round(a, 3), round(b, 3)] for a, b in spans], sfx=LV,
              voice_lufs=v_lufs, mix_lufs=mix_lufs, mix_peak=mix_peak, music_under=u_db, music_pauses=[d for _, d in pz], music_end=end_db)
    with open(os.path.join(BUILD, 'timeline.json'), 'w') as fh:
        json.dump(tl, fh, indent=1, ensure_ascii=False)
    print('eventos:', EV)


if __name__ == '__main__':
    main()
