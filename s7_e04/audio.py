"""S7 E04 (ES) - "¿«FIN DE SEMANA LIBRE»? ¡TIRAS 100 DÍAS AL AÑO!" - audio. Temporada 7, modo PUNK (tipografía póster + 3D multicolor).

Locución: `voces_t7/s7_e04_voz.mp3` (74.28 s) desde 0.00 s; video de 75.5 s.
Música: `beats edit/53 - Lovely Bastards (Instrumental) - ZWE1HVNDER [T7 Top].mp3` (phonk oscuro) en tres tramos:
  tramo A desde el inicio del archivo (la entrada pesada del archivo, 11.6 s, cae bajo «Lunes, disciplinado»);
  tramo B cosido dentro del silencio seco: la entrada tras el corte del archivo (99.20 s) cae exacto en el DROP (36.25 s, «¿Cómo diablos…?»);
  tramo C cosido en la pausa de la voz: el tartamudeo del archivo (76.40 s) y su golpe (76.85 s) caen en el segundo drop (41.46 s, «¡Deja de borrar…!»).
  - voz: highpass 80 Hz + compresión 3:1 + normalizada a -14.0 LUFS, pico <= -0.8 dBFS;
  - ducking: ~-24 dB bajo la voz (siempre >= 7.5 dB por debajo), -17 dB en las pausas, HARD SILENCE a -40 dB en 35.50-36.22 s
    (entre «…tirados a la basura» y «¿Cómo diablos…?» de la voz real);
  - SFX punk (-16 a -19.5 dB): las zancadas en la pista circular y el cartel AÑO 1-2-3, el proyector de la película repetida, los pasos subiendo
    los bloques (9-15 s) y su campanita verde, el reloj de las 18:00, el suspiro del viernes, el DERRUMBE (20.3 s), la basura, el DÍA 0,
    el lápiz de la cuenta, los fines de semana que se encienden, el contador de 100, la basura, el silbato y el golpe seco del DROP (36.25 s),
    el marcador, el segundo DROP (41.46 s), el borrador que frota, el agarre kintsugi, los sellos CUEVA/ROBOT, el empujón, el flip crema,
    los checks, la cruz del descontrol, la subida dorada de los 7 días, la cima y el golpe final.
Los subtítulos (bloques póster de 2-4 palabras: *rojo*, ^naranja^, _verde neón_, ~serif cursiva~ para la burla) van a build/timeline.json.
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
MUSIC = os.path.join(ROOT, 'beats edit', '53 - Lovely Bastards (Instrumental) - ZWE1HVNDER [T7 Top].mp3')
MUSIC_SS = 0.0                            # tramo A: desde el inicio del archivo
MUSIC_SS_B = 99.20 - 36.25                # tramo B: la entrada tras el corte (archivo 99.20 s) cae en el DROP
MUSIC_SS_C = 76.85 - 41.46                # tramo C: el golpe tras el tartamudeo (archivo 76.85 s) cae en el segundo drop
CUT_C = 41.01                             # el corte al tramo C (dentro de la pausa de la voz, con el tartamudeo antes del golpe)
VOICE = os.path.join(ROOT, 'voces_t7', 's7_e04_voz.mp3')
WORDS = os.path.join(HERE, 'voz_palabras.json')

SR = 48000
DUR = 75.5
VOICE_LUFS = -14.0
M_UNDER, M_PAUSE, M_DROP, M_DPAUSE, M_SIL, M_END = -24.0, -17.0, -20.0, -16.0, -40.0, -12.0
DROP, SIL0, SIL1 = 36.25, 35.50, 36.22
DROP2 = 41.46

SUBS = [
    '¿EL FIN', 'DE SEMANA', '~se vale todo?', 'POR ESO', 'LLEVAS ^TRES AÑOS^', 'DANDO VUELTAS', 'EN EL MISMO', '*CÍRCULO*,', '~campeón.',
    'MIRA TU', 'PELÍCULA', '*REPETIDA*', 'CADA SEMANA.', '_LUNES_,', 'DISCIPLINADO.', '_MARTES_,', 'ENFOCADO.', '_MIÉRCOLES_,', 'IMPARABLE.', '_JUEVES_', 'TE SIENTES', 'UN ^DIOS^.',
    'VIERNES', 'A LAS ^6^', 'DE LA TARDE,', '~me lo merezco.', 'Y EL DOMINGO', 'EN LA NOCHE', 'ESTÁS', '*SIN DINERO*,', '*SIN SUEÑO*,', 'HINCHADO', 'DE *BASURA*', 'Y EMPEZANDO', 'DE ^CERO^', '*OTRA VEZ*.',
    'SACA', 'LA CUENTA,', '~genio.', 'SÁBADO', 'Y DOMINGO', 'SON CASI', 'EL ^30 %^', 'DE TU AÑO.', 'SON ^100 DÍAS^', 'ENTEROS', 'AL AÑO', 'TIRADOS', 'A LA *BASURA*.',
    '¿CÓMO DIABLOS', 'PRETENDES', 'GANAR', 'UN PARTIDO', 'SI JUEGAS', 'EN TU *CONTRA*', 'UN ^TERCIO^', 'DE LA TEMPORADA?',
    '¡DEJA DE *BORRAR*', 'EN ^DOS DÍAS^', 'LO QUE', 'TE COSTÓ', 'CONSTRUIR', 'EN ^CINCO^!', 'NO NECESITAS', 'ENCERRARTE', 'EN UNA CUEVA', 'NI SER', 'UN ROBOT', 'SIN VIDA.',
    'PERO', 'UNA COSA', 'ES _CELEBRAR_', 'Y OTRA ES', '*AUTODESTRUIRTE*', 'CADA VIERNES.',
    'REGLA', 'INTELIGENTE', 'PARA ESTE', 'FIN DE SEMANA:', 'DISFRUTA', '_UNA_ COMIDA', 'O _UNA_ SALIDA,', 'NO ^48 HORAS^', 'DE *DESCONTROL*', 'TOTAL.',
    'MANTÉN', 'TU HORA', 'DE _SUEÑO_,', 'TU _AGUA_', 'Y AL MENOS', 'UN _HÁBITO_', '_SAGRADO_', 'EL SÁBADO', 'Y EL DOMINGO.',
    '¡EL LUNES', 'NO ES PARA', '*RECONSTRUIR*', 'LO QUE', 'ROMPISTE', 'EL SÁBADO!', 'GUARDA ESTO,', 'SÍGUEME', 'Y PROTEGE', 'TU ^PROGRESO^.',
]
INSERT = []

FINAL_HIT = 73.84
STEPS = dict(loop=(-0.6, 0.16, 46))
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
ALIAS = {'3': 'tres', '40': 'cuarenta', 'zombie': 'zombi', 'monstruos': 'otros', 'conviertate': 'conviertete', '5': 'cinco', '10': 'diez', 'apague': 'apaga', '2': 'dos', 'espere': 'esperes', 'quiere': 'quieres', '6': 'seis', 'aparecer': 'parecer', 'querias': 'queria', '60': 'sesenta', 'ser': 'hacer'}      # cifras y una vocal mal oída por la transcripción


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


def laughs(dur):
    """Murmullo de sala underground y risas burlonas (ráfagas de «ja ja» con formantes)."""
    n = int(dur * SR); t = t_axis(n); out = murmur(dur) * 0.6
    for c in np.arange(0.2, dur - 0.6, 0.9):
        k = int(0.6 * SR); tk = t_axis(k); f = rng.uniform(4.5, 6.5); f0 = rng.uniform(500, 900)
        burst = signal.sosfilt(sos('band', [f0, f0 * 2.4], 2), rng.standard_normal(k)) * np.clip(np.sin(2 * np.pi * f * tk), 0, 1) ** 2 * np.exp(-tk / 0.35)
        put(out, burst * rng.uniform(0.5, 1.0), c + rng.uniform(0, 0.3))
    return room(out, 0.4, 0.5) * np.clip(t / 0.2, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)


def ignition():
    """¡ÚSALO COMO GASOLINA!: chorro de gasolina y llamarada que se enciende."""
    out = np.zeros(int(2.0 * SR))
    put(out, whoosh(0.5, True) * 0.6, 0.0); put(out, ignite(1.8) * 1.0, 0.05); put(out, boom() * 0.9, 0.05); put(out, sub_drop(1.4) * 0.5, 0.05)
    return out


def flare(big=1.0):
    """¡AL FUEGO!: algo cae a la caldera y la llamarada sube."""
    out = np.zeros(int(1.8 * SR))
    put(out, whoosh(0.3, True) * 0.5, 0.0); put(out, boom() * 0.8 * big, 0.2); put(out, ignite(1.5) * 0.9, 0.2)
    return out


def machine(dur):
    """La máquina ruge: motor acelerando, trinquete y chispas."""
    out = engine_rev(dur, 1.0) * 0.8
    put(out, ratchet(min(1.4, dur)) * 0.6, 0.0)
    for c in np.arange(0.4, dur - 0.2, 0.33):
        k = int(0.05 * SR); tk = t_axis(k)
        put(out, noise_band(k, 3000, 9000) * np.exp(-tk / 0.01) * 0.4, c)
    return out


def x_slash():
    """La X roja seca que tacha la caja de comentarios."""
    out = np.zeros(int(0.9 * SR)); put(out, slash(), 0.0); put(out, slash() * 0.9, 0.16); put(out, boom() * 0.4, 0.16)
    return out


def shhh(dur=0.9):
    n = int(dur * SR); t = t_axis(n)
    return noise_band(n, 2500, 9000) * np.clip(t / 0.08, 0, 1) * np.exp(-np.clip(t - 0.4, 0, None) / 0.15)


def build_blocks(times, dur):
    """Construye frenético: bloques luminosos que encajan."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        put(out, boom() * (0.5 + 0.1 * (i % 3)), c); put(out, clic() * 0.5, c + 0.02)
    return out


def flip_whoosh():
    out = whoosh(0.45, True)
    n = int(0.25 * SR); t = t_axis(n)
    put(out, (noise_band(n, 400, 3000) * np.exp(-t / 0.02) + np.sin(2 * np.pi * 90 * t) * np.exp(-t / 0.05)) * 0.8, 0.36)
    return out


def flips_track(times, dur):
    out = np.zeros(int(dur * SR))
    for c in times:
        put(out, flip_whoosh(), c - 0.38)
    return out


def hit(big=1.0):
    n = int(1.0 * SR); out = np.zeros(n)
    put(out, boom() * big, 0.0); put(out, crack(1.0) * 0.5, 0.0)
    return out


def flash_hit():
    """¡BIEN!: whoosh corto y golpe seco del flash crema."""
    out = flip_whoosh()
    put(out, hit(0.8), 0.36)
    return out


def heartbeats(times, dur):
    """Planos detalle: latido grave doble (lub-dub)."""
    out = np.zeros(int(dur * SR)); n = int(0.25 * SR); t = t_axis(n)
    lub = np.sin(2 * np.pi * 55 * t) * np.exp(-t / 0.06)
    for c in times:
        put(out, lub, c); put(out, lub * 0.6, c + 0.22)
    return out


def stamp():
    """Sello de la excusa: golpe de goma sobre papel."""
    n = int(0.5 * SR); t = t_axis(n)
    return room((np.sin(2 * np.pi * 110 * t) * np.exp(-t / 0.03) + noise_band(n, 300, 2000) * np.exp(-t / 0.02) * 0.6), 0.2, 0.2)


def anvil():
    """¡QUE DUELA!: yunque, chispas y subgrave."""
    n = int(2.2 * SR); out = np.zeros(n)
    put(out, clang() * 1.0, 0.0); put(out, boom() * 0.8, 0.0); put(out, sub_drop(1.6) * 0.6, 0.0)
    put(out, shimmer(1.0, 2637, 0.4), 0.05)
    return out


def meteors(times, dur):
    """La forja: impactos incandescentes que lo golpean."""
    out = np.zeros(int(dur * SR))
    for k, c in enumerate(times):
        put(out, whoosh(0.3, True) * 0.4, c - 0.3); put(out, stone(0.9, 1.0) * 0.8, c); put(out, clang() * 0.25, c)
    return out


def slash():
    """Tachón rojo sobre la tarjeta FÁCIL."""
    n = int(0.6 * SR); t = t_axis(n)
    return (noise_band(n, 1200, 6000) * np.exp(-t / 0.12) * np.clip(t / 0.01, 0, 1) + whoosh(0.6, False) * 0.4)


def card_break():
    n = int(1.0 * SR); out = np.zeros(n)
    put(out, crack(1.4), 0.0); put(out, boom() * 0.5, 0.0)
    return out


def bubbles(dur):
    """Las voces de la mente: susurros graves y burbujas que vibran."""
    n = int(dur * SR); t = t_axis(n)
    out = signal.sosfilt(sos('band', [200, 900], 2), rng.standard_normal(n)) * (0.5 + 0.5 * np.sin(2 * np.pi * 3.1 * t)) * 0.5
    for c in np.arange(0.3, dur - 0.2, 0.7):
        k = int(0.12 * SR); tk = t_axis(k)
        put(out, np.sin(2 * np.pi * (300 + 900 * tk) * tk) * np.exp(-tk / 0.04) * 0.4, c)
    return out * np.clip(t / 0.3, 0, 1) * np.clip((dur - t) / 0.1, 0, 1)


def shockwave():
    """¡GRÍTALE!: onda expansiva que revienta todas las burbujas."""
    n = int(2.0 * SR); out = np.zeros(n)
    put(out, whoosh(0.4, True) * 0.7, 0.0); put(out, boom() * 1.0, 0.38); put(out, sub_drop(1.4) * 0.6, 0.38)
    for c in rng.uniform(0.45, 0.9, 8):
        k = int(0.05 * SR); tk = t_axis(k)
        put(out, noise_band(k, 2000, 8000) * np.exp(-tk / 0.008) * 0.5, c)
    return out


def rise_hit():
    """¡LEVÁNTATE!: whoosh del póster y golpe del remate."""
    out = np.zeros(int(1.4 * SR))
    put(out, flip_whoosh(), 0.0); put(out, hit(1.0), 0.38); put(out, heavy_step() * 0.6, 0.45)
    return out


def dust():
    """Se sacude el polvo: barrido y destellos de oro."""
    out = np.zeros(int(1.3 * SR))
    put(out, whoosh(0.5, False) * 0.8, 0.0); put(out, shimmer(1.0, 1760, 0.5), 0.1)
    return out


def wall_burst():
    """¡DALE UN GOLPE MÁS!: puñetazo contra el muro de acero, que revienta."""
    n = int(2.4 * SR); out = np.zeros(n)
    put(out, boom() * 1.0, 0.0); put(out, clang() * 0.7, 0.0); put(out, stone(1.4, 1.0) * 0.9, 0.03)
    put(out, shatter() * 0.6, 0.06); put(out, sub_drop(1.6) * 0.6, 0.0)
    return out


def final_hit():
    n = int(1.3 * SR); t = t_axis(n); out = np.zeros(n)
    put(out, boom() * 1.0, 0.0)
    out += noise_band(n, 3000, 12000) * np.exp(-t / 0.45) * 0.35
    put(out, sub_drop(1.2) * 0.6, 0.0)
    return out * np.clip((1.3 - t) / 0.3, 0, 1)


def fast_clock(dur, per=0.11):
    """El reloj que gira a lo loco: tic-tac metálico muy rápido."""
    out = np.zeros(int(dur * SR)); c = 0.0; k = 0
    while c < dur - 0.08:
        put(out, tick(k % 2 == 0) * 0.8, c); c += per; k += 1
    t = t_axis(len(out))
    return room(out, 0.15, 0.15) * np.clip((dur - t) / 0.15, 0, 1)


def staccato(times, dur):
    """LIBRO / CELULAR: un golpe seco por cada corte."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        put(out, boom() * 0.8, c); put(out, clic() * (0.7 if i % 2 else 0.4), c)
    return out


def marker_squeak(dur):
    """Resaltador frenético: chirridos de punta de fieltro ida y vuelta."""
    n = int(dur * SR); t = t_axis(n); out = np.zeros(n)
    c = 0.0
    while c < dur - 0.2:
        L = rng.uniform(0.12, 0.22); k = int(L * SR); tk = t_axis(k)
        f0 = rng.uniform(1400, 2400)
        sq = signal.sosfilt(sos('band', [f0, f0 * 1.8], 2), rng.standard_normal(k)) * np.sin(np.pi * tk / L) ** 0.6
        put(out, sq, c); c += L + rng.uniform(0.0, 0.05)
    return out * np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.08, 0, 1)


def letter_pops(times, dur):
    """[C][O][L][O][R][E][A][R]: bloques que saltan con un pop."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        k = int(0.09 * SR); tk = t_axis(k)
        put(out, np.sin(2 * np.pi * (500 + 90 * i + 900 * tk) * tk) * np.exp(-tk / 0.03), c); put(out, clic() * 0.4, c)
    return out


def tictoc(dur, per=0.25):
    """¡RÁPIDO!: tic-tac nervioso de cuenta atrás."""
    out = np.zeros(int(dur * SR)); c = 0.05; k = 0
    while c < dur - 0.05:
        put(out, tick(k % 2 == 0), c); c += per; k += 1
    return room(out, 0.2, 0.2)


def paper_flutter(dur=1.2):
    """Hojas en blanco que flotan."""
    n = int(dur * SR); t = t_axis(n)
    return noise_band(n, 600, 4000) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 7 * t))) * np.clip(t / 0.15, 0, 1) * np.clip((dur - t) / 0.4, 0, 1)


def exam_fall():
    """El examen cae y barre el escritorio bonito."""
    out = np.zeros(int(2.2 * SR))
    put(out, whoosh(0.5, True) * 0.7, 0.0); put(out, boom() * 1.0, 0.46); put(out, shatter() * 0.6, 0.5)
    put(out, stone(0.8, 1.0) * 0.6, 0.55); put(out, sub_drop(1.2) * 0.5, 0.46)
    return out


def gears(dur, accel_at):
    """El cerebro trabaja: engranajes que giran y se aceleran."""
    out = np.zeros(int(dur * SR)); c = 0.05
    while c < dur - 0.1:
        per = 0.25 if c < accel_at else 0.125
        put(out, clic() * 0.6, c); put(out, tick(False) * 0.3, c + 0.02); c += per
    put(out, ratchet(1.2) * 0.5, accel_at)
    put(out, whoosh(0.6, True) * 0.4, max(0.0, accel_at - 0.6))
    return room(out, 0.2, 0.2)


def pencil(dur):
    """Escribe todo lo que recuerda: lápiz sobre papel."""
    n = int(dur * SR); t = t_axis(n)
    g = (np.sin(2 * np.pi * 3.3 * t) > -0.2).astype(float)
    g = signal.sosfiltfilt(sos('low', 40, 2), g)
    return noise_band(n, 2500, 7000) * np.clip(g, 0, 1) * np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.1, 0, 1)


def timer_ding():
    out = np.zeros(int(1.2 * SR)); put(out, clock_clunk(), 0.0); put(out, bell(1760, 1.0, 0.6), 0.02)
    return out


def baby_cry(dur=1.4):
    """Nacieron llorando: llanto de bebé (vocal «uaa» con formantes que suben y bajan)."""
    n = int(dur * SR); t = t_axis(n); out = np.zeros(n)
    for c0, L in [(0.0, 0.55), (0.7, 0.6)]:
        k = int(L * SR); tk = t_axis(k); f0 = 420 + 120 * np.sin(np.pi * tk / L) + 15 * np.sin(2 * np.pi * 7 * tk)
        ph = np.cumsum(2 * np.pi * f0 / SR); src = signal.sawtooth(ph) * 0.6
        v = signal.sosfilt(sos('band', [900, 1600], 2), src) + 0.5 * signal.sosfilt(sos('band', [2400, 3200], 2), src)
        put(out, v * np.sin(np.pi * tk / L) ** 0.5, c0)
    return room(out, 0.25, 0.25)


def crown_kick():
    """La patada de perfil que revienta la corona de «talento»."""
    out = np.zeros(int(2.2 * SR))
    put(out, whoosh(0.35, True) * 0.7, 0.0); put(out, boom() * 1.0, 0.35); put(out, smash() * 0.8, 0.35); put(out, shimmer(1.2, 2093, 0.6), 0.4)
    return out


def lone_claps():
    """Nadie aplaudió: dos palmadas solitarias que retumban en el estadio vacío."""
    out = np.zeros(int(2.2 * SR))
    for c in (0.0, 0.62):
        k = int(0.08 * SR); tk = t_axis(k); put(out, noise_band(k, 900, 5000) * np.exp(-tk / 0.012), c)
    return room(out, 0.7, 1.4)


def hollow(dur=1.6):
    """Gimnasio vacío: golpe metálico de la barra y eco largo."""
    out = np.zeros(int(dur * SR)); put(out, clang() * 0.7, 0.0); put(out, boom() * 0.4, 0.0)
    return room(out, 0.7, 1.2)


def strides(dur, per=0.19):
    """Zancadas veloces sobre la pista."""
    out = np.zeros(int(dur * SR)); c = 0.05; k = 0
    while c < dur - 0.1:
        put(out, step(0.8 + 0.2 * (k % 2), True), c); c += per; k += 1
    return out


def box_clicks(n_, dur):
    """Las 100 casillas: un clic por casilla, cada vez más rápido."""
    out = np.zeros(int((dur + 0.1) * SR))
    for k in range(n_):
        put(out, clic() * (0.5 + 0.5 * (k % 10 == 9)), dur * (k / (n_ - 1)) ** 0.8)
    return out


def drop_hit():
    out = np.zeros(int(2.0 * SR)); put(out, boom() * 1.0, 0.0); put(out, sub_drop(1.6) * 0.7, 0.0); put(out, clang() * 0.4, 0.0)
    return out


def stamps(times, dur):
    """[ SIN GANAS ]: un sello por cada día del calendario."""
    out = np.zeros(int(dur * SR))
    for c in times:
        put(out, stamp(), c)
    return out


def swipes(times, dur):
    """Siguiente video: barridos rápidos del dedo sobre el cristal."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        k = int(0.16 * SR); tk = t_axis(k)
        put(out, noise_band(k, 1800 + 300 * (i % 3), 7000) * np.sin(np.pi * tk / 0.16) ** 2 * 0.9, c); put(out, clic() * 0.25, c + 0.14)
    return out


def notis(times, dur):
    """Guardados: notificaciones que se acumulan (pop + campanita)."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        k = int(0.08 * SR); tk = t_axis(k)
        put(out, np.sin(2 * np.pi * (900 + 60 * (i % 5) + 700 * tk) * tk) * np.exp(-tk / 0.03) * 0.6, c); put(out, bell(1568 + 220 * (i % 3), 0.35, 0.35), c + 0.03)
    return out


def buzzer(dur=0.7):
    """APLICADOS: 0 — chicharra de error."""
    n = int(dur * SR); t = t_axis(n)
    x = signal.square(2 * np.pi * 110 * t) * 0.5 + signal.square(2 * np.pi * 116 * t) * 0.5
    return signal.sosfilt(sos('low', 2500, 2), x) * np.clip(t / 0.01, 0, 1) * np.clip((dur - t) / 0.08, 0, 1)


def ecg(dur, flat_at):
    """Monitor: pitidos del pulso que suben y, en «dedo», la línea plana."""
    n = int(dur * SR); out = np.zeros(n); c = 0.2
    while c < flat_at - 0.1:
        k = int(0.09 * SR); tk = t_axis(k); put(out, np.sin(2 * np.pi * 1000 * tk) * np.clip((0.09 - tk) / 0.02, 0, 1) * 0.7, c); c += 0.42
    k = int(1.6 * SR); tk = t_axis(k); put(out, np.sin(2 * np.pi * 1000 * tk) * np.clip(tk / 0.01, 0, 1) * np.clip((1.6 - tk) / 0.3, 0, 1) * 0.55, flat_at)
    return out


def rain(dur):
    """Lluvia fría del amanecer."""
    n = int(dur * SR); t = t_axis(n)
    x = noise_band(n, 1200, 9000) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.4 * t))
    for c in rng.uniform(0, dur - 0.05, int(dur * 30)):
        k = int(0.012 * SR); tk = t_axis(k); put(x, noise_band(k, 3000, 10000) * np.exp(-tk / 0.003) * rng.uniform(0.3, 1.2), c)
    return x * np.clip(t / 0.4, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)


def kin_steps(times, dur):
    """Cuesta arriba: pisada húmeda y la grieta kintsugi que se enciende."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        put(out, step(0.9, False), c); put(out, shimmer(0.5, 1760 + 220 * (i % 3), 0.25), c + 0.02)
    return out


def squats(times, dur):
    """Cinco minutos haciéndolo horrible: resoplidos y golpes torpes en el suelo."""
    out = np.zeros(int(dur * SR))
    for c in times:
        k = int(0.3 * SR); tk = t_axis(k); put(out, noise_band(k, 300, 1800) * np.sin(np.pi * tk / 0.3) * 0.5, c); put(out, heavy_step(0.6), c + 0.25)
    return out


def boom3(big=1.0):
    """3 · 2 · 1: golpe seco con cola grave."""
    out = np.zeros(int(0.6 * SR)); put(out, boom() * big, 0.0); put(out, clic() * 0.6, 0.0)
    return out


def ring_bell():
    """La campana del ring: tres golpes de campana de boxeo."""
    out = np.zeros(int(2.0 * SR))
    for c in (0.0, 0.32, 0.64):
        put(out, bell(1320, 1.2, 1.0) + 0.5 * bell(1980, 1.2, 0.6), c)
    return out


def taps(times, dur):
    """Toques del dedo sobre la pantalla: clic de cristal y blip de interfaz."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        k = int(0.07 * SR); tk = t_axis(k)
        put(out, clic() * 0.8, c); put(out, np.sin(2 * np.pi * (1200 + 200 * (i % 3)) * tk) * np.exp(-tk / 0.02) * 0.4, c + 0.01)
    return out


def alarm():
    """4 HORAS AL DÍA: alarma pesada y golpe del drop."""
    out = np.zeros(int(2.0 * SR))
    put(out, drop_hit(), 0.0); put(out, buzzer(1.0) * 0.45, 0.05)
    return out


def glass_burst():
    """Las tres pantallas revientan en mil cristales."""
    out = np.zeros(int(2.0 * SR))
    put(out, boom() * 0.8, 0.0); put(out, shatter() * 1.0, 0.0); put(out, shatter() * 0.7, 0.12); put(out, glass_crack() * 0.6, 0.05)
    return out


def vibrate(dur):
    """El celular vibrando contra la almohada: zumbido grave a pulsos."""
    n = int(dur * SR); t = t_axis(n)
    x = signal.square(2 * np.pi * 165 * t) * 0.4 + np.sin(2 * np.pi * 82 * t) * 0.6
    gate = (np.sin(2 * np.pi * 2.2 * t) > -0.2).astype(float)
    gate = signal.sosfiltfilt(sos('low', 40, 2), gate)
    return signal.sosfilt(sos('low', 1200, 2), x) * gate * np.clip(t / 0.02, 0, 1) * np.clip((dur - t) / 0.1, 0, 1)


def casino():
    """Tragamonedas: arpegio de campanitas, monedas que caen y el jackpot."""
    out = np.zeros(int(2.2 * SR))
    for i in range(8):
        put(out, green_ding(i) * 0.5, 0.07 * i)
    for k in range(9):
        put(out, coin(0.6) * 0.5, 0.55 + 0.09 * k + 0.02 * rng.uniform())
    put(out, shimmer(1.2, 1760, 0.5), 0.5)
    return out


def alarms5(gaps, dur):
    """Cinco despertadores que estallan en cadena."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(gaps):
        k = int(0.9 * SR); tk = t_axis(k); f = 2100 + 160 * i
        ring = np.sin(2 * np.pi * f * tk) * (np.sin(2 * np.pi * 22 * tk) > 0) * np.clip((0.9 - tk) / 0.1, 0, 1)
        put(out, ring * 0.5, c); put(out, clic() * 0.5, c)
    return out


def battery_low():
    """Batería al 30 %: tres pitidos que bajan."""
    out = np.zeros(int(1.0 * SR))
    for i, f in enumerate([1320, 1100, 880]):
        put(out, ecg_beep(f, 0.12, 0.9), 0.16 * i)
    return out


def zap():
    """Cortocircuito: chisporroteo eléctrico con zumbido."""
    n = int(1.4 * SR); t = t_axis(n)
    crackle = rng.standard_normal(n) * (rng.uniform(size=n) > 0.985) * 3.0
    buzz = signal.square(2 * np.pi * 120 * t) * 0.25 * np.exp(-t / 0.6)
    x = signal.sosfilt(sos('band', [900, 7000], 2), crackle) + buzz
    out = x * np.exp(-t / 0.7); put(out, crack(0.8) * 0.8, 0.0)
    return out


def plug_in():
    """El cargador entra en el enchufe lejos de la cama: clic y ding suave."""
    out = np.zeros(int(1.2 * SR)); put(out, clic() * 1.0, 0.0); put(out, click() * 0.6, 0.04); put(out, bell(1568, 0.9, 0.45), 0.1)
    return out


def airplane():
    """MODO AVIÓN: interruptor y barrido descendente que se apaga."""
    n = int(1.0 * SR); t = t_axis(n)
    sw = np.sin(2 * np.pi * (1600 - 900 * t) * t) * np.exp(-t / 0.3) * 0.5
    out = sw.copy(); put(out, clic() * 0.9, 0.0)
    return out


def nights7(times, dur):
    """Siete noches: una palomita dorada por noche, cada una más aguda."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        put(out, green_ding(i) * 0.8, c); put(out, click() * 0.4, c)
    return out


def dice():
    """El dado gigante: rueda, rebota y cae seco en 1."""
    out = np.zeros(int(1.2 * SR))
    for k, c in enumerate([0.0, 0.16, 0.3, 0.42, 0.52]):
        put(out, stone(0.5 + 0.12 * k, 0.6) * 0.5, c); put(out, clic() * 0.6, c)
    put(out, boom() * 0.7, 0.6); put(out, stone(1.0, 1.0) * 0.8, 0.6)
    return out


def grumbles(dur):
    """La mesa de quejas: murmullo grave con quejidos sueltos."""
    n = int(dur * SR); out = murmur(dur) * 0.9
    for c in np.arange(0.15, dur - 0.4, 0.45):
        k = int(0.35 * SR); tk = t_axis(k); f0 = rng.uniform(140, 220)
        put(out, signal.sosfilt(sos('band', [f0, f0 * 3], 2), rng.standard_normal(k)) * np.sin(np.pi * tk / 0.35) * 0.6, c)
    return out


def printer(dur):
    """La factura: impresora térmica que escupe el ticket línea por línea."""
    n = int(dur * SR); t = t_axis(n)
    buzz = noise_band(n, 1500, 6000) * (0.5 + 0.5 * (np.sin(2 * np.pi * 18 * t) > 0)) * 0.35
    out = buzz * np.clip(t / 0.03, 0, 1) * np.clip((dur - t) / 0.05, 0, 1)
    for c in np.arange(0.0, dur - 0.1, 0.22):
        put(out, clic() * 0.5, c)
    put(out, slash() * 0.4, dur - 0.1)
    return out


def slam(a=1.0):
    """Portazo metálico rojo: golpe grave, chapa y cerrojo."""
    out = np.zeros(int(1.2 * SR))
    put(out, door_shut() * 1.0 * a, 0.0); put(out, clang() * 0.35 * a, 0.01); put(out, boom() * 0.45 * a, 0.0)
    return out


def knocks_slams(times, dur):
    """Nudillos en la puerta metálica (3 golpes) y el portazo en la cara."""
    out = np.zeros(int(dur * SR))
    for c in times:
        for j in range(3):
            put(out, knock(0.9) * 0.9, c + 0.11 * j)
        put(out, slam(0.8), c + 0.5)
    return out


def fist():
    """Primerísimo plano del puño: golpe pesado con venas de oro."""
    out = np.zeros(int(1.6 * SR))
    put(out, knock(1.0) * 1.2, 0.0); put(out, boom() * 0.8, 0.0); put(out, shimmer(1.1, 1760, 0.5), 0.03)
    return out


def door_burst():
    """La puerta #100 estalla en luz verde y oro."""
    out = np.zeros(int(2.4 * SR))
    put(out, whoosh(0.45, True) * 0.6, 0.0); put(out, boom() * 1.0, 0.42); put(out, sub_drop(1.5) * 0.6, 0.42)
    put(out, shimmer(1.8, 2093, 0.7), 0.45); put(out, gold_dust(1.6) * 0.5, 0.5)
    return out


def checks(times, dur):
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        put(out, green_ding(i) * 0.8, c); put(out, clic() * 0.6, c)
    return out


def ticket_rip():
    """El boleto de lotería rasgado en el aire."""
    n = int(0.8 * SR); t = t_axis(n)
    tear = noise_band(n, 1800, 7000) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 37 * t))) * np.exp(-t / 0.18) * np.clip(t / 0.01, 0, 1)
    out = np.zeros(int(1.4 * SR)); put(out, tear, 0.0); put(out, paper_flutter(0.9) * 0.5, 0.25)
    return out


def needle_scratch():
    """La aguja que raya el disco: arrastre de ruido con el tono que sube y baja."""
    n = int(0.75 * SR); t = t_axis(n); out = np.zeros(n)
    for k, (c, d) in enumerate([(0.0, 0.18), (0.22, 0.14), (0.4, 0.3)]):
        m_ = int(d * SR); tk = t_axis(m_); f = 900 + 1400 * np.sin(np.pi * tk / d) * (1 if k % 2 else -0.5)
        put(out, (noise_band(m_, 700, 5000) * 0.8 + np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.3) * np.sin(np.pi * tk / d), c)
    put(out, clic() * 0.6, 0.0)
    return out


def crackle(dur):
    """El vinilo gira: crujido de polvo y un zumbido grave."""
    n = int(dur * SR); t = t_axis(n); rng = np.random.default_rng(7)
    out = np.zeros(n); idx = rng.integers(0, n - 200, int(dur * 40))
    for j in idx:
        k = 60; out[j:j + k] += rng.normal(0, 1, k) * np.exp(-np.arange(k) / 12) * rng.uniform(0.2, 1)
    out = signal.sosfilt(sos('high', 1200, 2), out) + np.sin(2 * np.pi * 55 * t) * 0.08
    return out * np.clip(t / 0.1, 0, 1) * np.clip((dur - t) / 0.2, 0, 1)


def punches(times, dur):
    """Puñetazos que revientan nubes: golpe seco + soplo."""
    out = np.zeros(int(dur * SR))
    for c in times:
        put(out, whoosh(0.18, True) * 0.4, max(0.0, c - 0.18)); put(out, boom() * 0.7, c); put(out, noise_band(int(0.3 * SR), 300, 3000) * np.exp(-t_axis(int(0.3 * SR)) / 0.08) * 0.6, c)
    return out


def flashes(times, dur):
    """Paparazzi: obturador seco, zumbido de carga y el flash que dispara."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        k = int(0.12 * SR); tk = t_axis(k)
        put(out, clic() * 0.7, c); put(out, noise_band(k, 3000, 9000) * np.exp(-tk / 0.015) * 0.6, c + 0.01)
        k2 = int(0.18 * SR); t2 = t_axis(k2)
        put(out, np.sin(2 * np.pi * (2400 + 5200 * t2) * t2) * np.exp(-t2 / 0.06) * 0.18, max(0.0, c - 0.12))
    return out


def pop_burst():
    """¡Bájate de la nube!: pinchazo y la nube que revienta como un globo."""
    out = np.zeros(int(1.4 * SR)); k = int(0.05 * SR); tk = t_axis(k)
    put(out, np.sin(2 * np.pi * 2600 * tk) * np.exp(-tk / 0.01) * 0.3, 0.0)
    put(out, noise_band(int(0.25 * SR), 200, 6000) * np.exp(-t_axis(int(0.25 * SR)) / 0.04) * 1.0, 0.06); put(out, boom() * 0.6, 0.06); put(out, whoosh(0.6, False) * 0.4, 0.12)
    return out


def cardboard_fall(times, dur):
    """El estadio era de cartón: paneles que se doblan y caen planos contra el suelo."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        k = int(0.5 * SR); tk = t_axis(k)
        put(out, noise_band(k, 500, 3000) * np.clip(tk / 0.35, 0, 1) * np.exp(-np.clip(tk - 0.35, 0, None) / 0.05) * 0.3, c)
        k2 = int(0.3 * SR); t2 = t_axis(k2)
        put(out, (np.sin(2 * np.pi * 70 * t2) * np.exp(-t2 / 0.06) + noise_band(k2, 150, 1200) * np.exp(-t2 / 0.03) * 0.8) * (0.8 + 0.2 * (i % 2)), c + 0.4)
    return out


def rocket():
    """Lanzas tu proyecto: ignición y el cohetito que sube silbando."""
    out = np.zeros(int(1.6 * SR)); put(out, ignite(1.2) * 0.7, 0.0); put(out, whoosh(1.2, True) * 0.8, 0.05)
    n = int(1.2 * SR); t = t_axis(n); put(out, np.sin(2 * np.pi * (700 + 1400 * t) * t) * np.exp(-t / 0.6) * 0.15, 0.1)
    return out


def slip():
    """Haces el ridículo: chirrido del resbalón y el sentón contra la pantalla."""
    out = np.zeros(int(1.2 * SR)); n = int(0.3 * SR); t = t_axis(n)
    put(out, np.sin(2 * np.pi * (1800 - 2600 * t) * t) * np.exp(-t / 0.15) * 0.35, 0.0); put(out, whoosh(0.35, False) * 0.5, 0.05); put(out, land_thud(1.0), 0.38)
    return out


def scale_drops(times, dur, big):
    """La balanza: cada peso cae en su plato con un golpe de bronce."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        put(out, boom() * (0.5 + 0.4 * big[i]), c); put(out, clang() * (0.2 + 0.25 * big[i]), c); put(out, clic() * 0.3, c)
    return out


def hammers(times, dur):
    """Arriba construyen: martillazos secos y metal."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        k = int(0.12 * SR); tk = t_axis(k)
        put(out, (np.sin(2 * np.pi * 420 * tk) * np.exp(-tk / 0.02) + noise_band(k, 1500, 6000) * np.exp(-tk / 0.012)) * (0.6 + 0.2 * (i % 2)), c)
    return out


def stair_steps(times, dur):
    """Sube la escalera: pisadas firmes sobre metal."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        put(out, metal_step(0.8 + 0.2 * (i % 2)), c)
    return out


def button_blast():
    """¡PUBLICAR!: el clic gigante del botón, el golpe del drop y la onda expansiva."""
    out = np.zeros(int(2.6 * SR))
    put(out, clic() * 1.0, 0.0); put(out, boom() * 1.0, 0.0); put(out, sub_drop(1.6) * 0.7, 0.0); put(out, shockwave() * 0.8, 0.02)
    return out


def confetti_burst():
    """El cronómetro de 15 s estalla en confeti dorado."""
    out = np.zeros(int(2.0 * SR)); put(out, glass_burst() * 0.7, 0.0); put(out, shimmer(1.4, 2093, 0.8), 0.05)
    for c in rng.uniform(0.1, 1.2, 14):
        k = int(0.04 * SR); tk = t_axis(k); put(out, noise_band(k, 4000, 10000) * np.exp(-tk / 0.008) * 0.3, c)
    return out


def pockets():
    """Bolsillos vacíos: dos tirones de tela y una polilla que sale volando."""
    out = np.zeros(int(1.2 * SR))
    for c in (0.0, 0.22):
        k = int(0.14 * SR); tk = t_axis(k); put(out, noise_band(k, 300, 2400) * np.sin(np.pi * tk / 0.14) ** 2 * 0.8, c)
    k = int(0.5 * SR); tk = t_axis(k); put(out, noise_band(k, 2500, 6000) * (0.5 + 0.5 * np.sin(2 * np.pi * 26 * tk)) * np.exp(-tk / 0.2) * 0.25, 0.45)
    return out


def cash_register():
    """Cargo aprobado: teclas, el cajón que se abre y la campanita."""
    out = np.zeros(int(0.9 * SR))
    for c in (0.0, 0.05, 0.1):
        put(out, clic() * 0.6, c)
    k = int(0.18 * SR); tk = t_axis(k); put(out, noise_band(k, 200, 1800) * np.exp(-tk / 0.06) * 0.7, 0.16)
    put(out, bell(2637, 0.6, 0.7), 0.17); put(out, bell(3520, 0.5, 0.35), 0.19)
    return out


def registers(times, dur):
    out = np.zeros(int(dur * SR))
    for c in times:
        put(out, cash_register(), c)
    return out


def coins(dur, n_=26):
    """Monedas que caen y rebotan."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(np.sort(rng.uniform(0.0, dur * 0.7, n_))):
        f = rng.uniform(3200, 5200); k = int(0.12 * SR); tk = t_axis(k)
        put(out, (np.sin(2 * np.pi * f * tk) + 0.5 * np.sin(2 * np.pi * f * 1.48 * tk)) * np.exp(-tk / 0.03) * 0.3, c)
    return out


def chair_fall():
    """La silla de plástico que cae hacia atrás."""
    out = np.zeros(int(0.9 * SR))
    k = int(0.12 * SR); tk = t_axis(k); put(out, noise_band(k, 400, 3000) * np.exp(-tk / 0.04) * 0.6, 0.0)
    put(out, stone(0.6, 0.6) * 0.8, 0.28); put(out, clic() * 0.6, 0.3); put(out, stone(0.4, 0.4) * 0.5, 0.42)
    return out


def power_down(dur=1.0):
    """La oficina de 2005 se apaga: zumbido que cae y el clac del interruptor."""
    n = int(dur * SR); t = t_axis(n); f = 120 * np.exp(-t / (dur * 0.5)) + 30
    out = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (dur * 0.6)) * 0.5 + noise_band(n, 200, 1200) * np.exp(-t / 0.3) * 0.2
    put(out, clic() * 0.8, 0.0)
    return out


def net_spread(times, dur):
    """La red global se despliega: nodos que se encienden en cascada."""
    out = np.zeros(int(dur * SR)); put(out, swell(dur) * 0.4, 0.0)
    for i, c in enumerate(times):
        k = int(0.1 * SR); tk = t_axis(k); put(out, np.sin(2 * np.pi * (1200 + 180 * (i % 6)) * tk) * np.exp(-tk / 0.04) * 0.4, c)
    return out


def drop_forge():
    """¡DROP!: martillazo sobre el yunque, golpe grave y chispas."""
    out = np.zeros(int(1.6 * SR)); put(out, anvil() * 1.0, 0.0); put(out, boom() * 0.9, 0.0)
    for c in rng.uniform(0.02, 0.6, 12):
        k = int(0.03 * SR); tk = t_axis(k); put(out, noise_band(k, 5000, 11000) * np.exp(-tk / 0.006) * 0.35, c)
    return out


def forge_hits(times, dur):
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        put(out, clang() * (0.7 + 0.15 * (i % 2)), c)
    return out


def idea_pops(times, dur):
    """Las ideas bonitas: burbujas pastel que revientan."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        k = int(0.07 * SR); tk = t_axis(k); put(out, np.sin(2 * np.pi * (600 + 500 * tk / 0.07 + 120 * i) * tk) * np.exp(-tk / 0.02) * 0.7, c)
    return out


def lock_open():
    """La llave SOLUCIÓN REAL gira en el candado PROBLEMA REAL."""
    out = np.zeros(int(1.4 * SR)); put(out, key_turn() * 0.9, 0.0); put(out, clang() * 0.6, 0.32); put(out, coins(1.0, 18) * 0.8, 0.36)
    return out


def planes_fire(times, dur):
    """Cincuenta mensajes: avioncitos de luz que salen disparados."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        k = int(0.22 * SR); tk = t_axis(k)
        put(out, noise_band(k, 2500 + 200 * (i % 5), 9000) * np.sin(np.pi * tk / 0.22) ** 2 * 0.45, c); put(out, np.sin(2 * np.pi * (1800 + 1200 * tk) * tk) * np.exp(-tk / 0.05) * 0.18, c)
    return out


def engine_roar(dur=2.4, a=1.0):
    """¡DROP!: motor V12 que ruge: arranque, golpe grave y vueltas que suben."""
    n = int(dur * SR); t = t_axis(n); u = t / dur
    f = 48 + 120 * (1 - np.exp(-t / 0.35)) + 40 * u
    ph = np.cumsum(2 * np.pi * f / SR)
    body = signal.sawtooth(ph) * 0.45 + signal.sawtooth(ph * 1.5) * 0.25 + np.sin(ph * 0.5) * 0.4 + noise_band(n, 200, 1800) * 0.18
    body = signal.sosfilt(sos('low', 2200), body) * (0.75 + 0.25 * np.sin(2 * np.pi * 9 * t))
    out = body * np.clip(t / 0.02, 0, 1) * np.clip((dur - t) / 0.5, 0, 1) * a
    put(out, boom() * 0.9, 0.0); put(out, sub_drop(1.4) * 0.6, 0.0)
    return out


def trash_drop():
    """Las bolsas de basura se sueltan: tijeretazo de cuerda, plástico y golpe sordo con latas."""
    out = np.zeros(int(1.2 * SR))
    put(out, clic() * 0.7, 0.0)
    k = int(0.35 * SR); tk = t_axis(k); put(out, noise_band(k, 800, 6000) * np.sin(np.pi * tk / 0.35) ** 2 * 0.5, 0.05)
    put(out, land_thud(0.7), 0.25); put(out, land_thud(0.5), 0.38)
    for c in (0.3, 0.36, 0.45, 0.52):
        put(out, cup_clink() * 0.35, c)
    return out


def pill_pops(times, dur):
    """Las píldoras mágicas revientan contra él: pops plásticos y polvito."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        k = int(0.09 * SR); tk = t_axis(k)
        put(out, (np.sin(2 * np.pi * (900 - 2500 * tk) * tk) * np.exp(-tk / 0.02) + noise_band(k, 3000, 9000) * np.exp(-tk / 0.01) * 0.6) * 0.7, c)
    return out


def sofa_jump():
    """El salto sobre el sofá: impulso, whoosh por encima y aterrizaje seco en la pista."""
    out = np.zeros(int(1.6 * SR))
    put(out, step(1.0, True), 0.0); put(out, whoosh(0.5) * 0.7, 0.04); put(out, land_thud(1.0) * 0.9, JUMP[1] - JUMP[0]); put(out, step(1.0, True) * 0.8, JUMP[1] - JUMP[0])
    return out


def floods_on(times, dur):
    """Los focos del estadio se encienden en cadena: clac pesado y zumbido."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        put(out, clic() * 0.9, c); put(out, boom() * 0.35, c)
        k = int(0.5 * SR); tk = t_axis(k); put(out, np.sin(2 * np.pi * 120 * tk) * np.exp(-tk / 0.2) * 0.25, c)
    return out


def water_glass():
    """Dos vasos de agua: chorro que llena el vaso y el clinc."""
    n = int(1.3 * SR); t = t_axis(n)
    f = 500 + 700 * t / 1.3
    pour = signal.sosfilt(sos('band', [400, 3500], 2), rng.standard_normal(n)) * (0.5 + 0.3 * np.sin(np.cumsum(2 * np.pi * f / SR))) * np.clip(t / 0.05, 0, 1) * np.clip((0.95 - t) / 0.1, 0, 1)
    out = pour * 0.6; put(out, cup_clink() * 0.8, 0.0); put(out, cup_clink() * 0.6, 1.0)
    return out


def sizzle(dur=0.9):
    """Sudor real: chisporroteo de gotas que caen sobre la pista caliente."""
    n = int(dur * SR); t = t_axis(n)
    return noise_band(n, 3000, 10000) * (rng.uniform(size=n) > 0.7) * np.exp(-t / (dur * 0.5)) * 0.8 + steam_soft(dur) * 2


def charge_up(dur=2.2):
    """La batería sube de 8 % a OVERDRIVE: barrido que sube con clics de celdas y el ding final."""
    n = int(dur * SR); t = t_axis(n); u = t / dur
    f = 180 + 1400 * u ** 1.6
    out = (np.sin(np.cumsum(2 * np.pi * f / SR)) * 0.35 + noise_band(n, 1500, 6000) * 0.1 * u) * np.clip(t / 0.05, 0, 1) * np.clip((dur - 0.15 - t) / 0.05, 0, 1)
    for k in range(10):
        put(out, clic() * 0.5, 0.18 * k)
    put(out, bell(2093, 1.0, 0.7), dur - 0.15); put(out, shimmer(0.9, 2637, 0.5), dur - 0.12)
    return out


def day_cuts(times, dur):
    """El día normal: cada tarjeta entra con un golpe seco distinto."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        put(out, boom() * 0.7, c); put(out, clic() * 0.6, c); put(out, whoosh(0.18) * 0.4, max(0.0, c - 0.12))
    return out


def sugar_crunch():
    """Azúcar: cucharadas que caen y crujen."""
    out = np.zeros(int(0.9 * SR))
    for c in (0.0, 0.25):
        k = int(0.2 * SR); tk = t_axis(k); put(out, noise_band(k, 2500, 9000) * (rng.uniform(size=k) > 0.6) * np.exp(-tk / 0.06) * 0.8, c)
    return out


def keyboard(dur):
    """Ocho horas de oficina: teclado plástico."""
    out = np.zeros(int(dur * SR)); c = 0.02
    while c < dur - 0.05:
        k = int(0.03 * SR); tk = t_axis(k); put(out, noise_band(k, 1500, 6000) * np.exp(-tk / 0.006) * rng.uniform(0.4, 0.8), c); c += rng.uniform(0.06, 0.16)
    return out


def coffees(times, dur):
    """Tres cafés: la taza que se apoya en el escritorio."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        put(out, cup_clink() * 0.8, c); put(out, plate_set(0.3 + 0.2 * i) * 0.6, c)
    return out


def table_slam():
    """¡RÁPIDO!: palmada en la mesa del interrogatorio y la lámpara que se balancea."""
    out = np.zeros(int(1.4 * SR)); put(out, slam(1.0), 0.0); put(out, chain_clank(0.4, 4), 0.08)
    return out


def buzzers(times, dur):
    """¿Cero? ¿Uno?: zumbador de respuesta equivocada."""
    out = np.zeros(int(dur * SR))
    for c in times:
        put(out, buzzer(0.35) * 0.8, c)
    return out



# ---- T6 E07: el abuelo de 25, el tren, la pizarra, el silencio, la torre, el EGO, los escalones, el DÍA 1
def cane_walk(times, canes, dur):
    """Pasos arrastrados y el bastón que golpea el suelo."""
    out = np.zeros(int(dur * SR))
    for c in times:
        put(out, soft_step(0.8), c)
    for c in canes:
        n = int(0.12 * SR); t = t_axis(n)
        put(out, (np.sin(2 * np.pi * 900 * t) * 0.5 + noise_band(n, 1500, 6000) * 0.5) * np.exp(-t / 0.012) * 0.9, c)
    return out


def cane_kick():
    """Patada al bastón: swish, golpe de madera y el bastón que rebota y repiquetea."""
    out = np.zeros(int(1.6 * SR)); put(out, whoosh(0.25, True) * 0.7, 0.0)
    for k, (dt, a) in enumerate([(0.25, 1.0), (0.62, 0.6), (0.82, 0.45), (0.95, 0.3), (1.04, 0.2)]):
        n = int(0.1 * SR); t = t_axis(n)
        put(out, (np.sin(2 * np.pi * (700 + 90 * k) * t) * 0.6 + noise_band(n, 1200, 5000) * 0.5) * np.exp(-t / 0.015) * a, dt)
    return out


def train_pass(dur=3.2):
    """El tren que pasa: rumor creciente, traqueteo de ruedas y bocina."""
    n = int(dur * SR); t = t_axis(n)
    env = np.exp(-((t - dur * 0.45) / (dur * 0.28)) ** 2)
    body = noise_band(n, 40, 900) * env * 0.9
    clack = np.zeros(n)
    for c in np.arange(0.2, dur - 0.2, 0.17):
        k = int(0.04 * SR); tk = t_axis(k); put(clack, noise_band(k, 300, 3000) * np.exp(-tk / 0.008) * 0.7, c)
    out = body + clack * env
    k = int(0.9 * SR); tk = t_axis(k)
    horn = (signal.sawtooth(2 * np.pi * 311 * tk) + signal.sawtooth(2 * np.pi * 370 * tk)) * 0.18 * np.clip(tk / 0.03, 0, 1) * np.clip((0.9 - tk) / 0.1, 0, 1)
    put(out, signal.sosfilt(sos('low', 2400, 2), horn), 0.25)
    return out


def train_arrive(dur=2.0):
    """El siguiente tren que llega justo detrás: rumor que crece y frena."""
    n = int(dur * SR); t = t_axis(n)
    out = noise_band(n, 50, 700) * np.clip(t / dur, 0, 1) ** 1.5 * 0.8
    k = int(0.6 * SR); tk = t_axis(k)
    put(out, np.sin(2 * np.pi * (3200 - 600 * tk) * tk) * 0.08 * np.clip(tk / 0.05, 0, 1) * np.clip((0.6 - tk) / 0.2, 0, 1), dur - 0.7)
    return out


def chalk(times, dur):
    """Tiza en la pizarra: trazos ásperos y el golpe del punto final."""
    out = np.zeros(int(dur * SR))
    for c, d in times:
        n = int(d * SR); t = t_axis(n)
        put(out, noise_band(n, 2500, 9000) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 11 * t))) * np.clip(t / 0.01, 0, 1) * np.clip((d - t) / 0.02, 0, 1) * 0.6, c)
        put(out, tick(True) * 0.6, c + d - 0.02)
    return out


def dry_hit():
    """Golpe seco tras el silencio: bombo, papel que se estampa y sub."""
    out = np.zeros(int(1.4 * SR)); put(out, boom() * 1.0, 0.0); put(out, stamp() * 0.8, 0.0); put(out, sub_drop(1.0) * 0.5, 0.0)
    return out


def aging(dur):
    """El sofá frío: tic-tac lento y grave que se arrastra."""
    out = np.zeros(int(dur * SR)); c = 0.1; k = 0
    while c < dur - 0.1:
        put(out, tick(k % 2 == 0) * 0.5, c); put(out, soft_step(0.3), c); c += 0.62; k += 1
    return out


def tower_rise(dur=2.4):
    """La torre dorada que sube: bloques que encajan en una escalada luminosa."""
    out = np.zeros(int(dur * SR)); put(out, swell(dur) * 0.4, 0.0)
    for k, c in enumerate(np.arange(0.05, dur - 0.3, 0.22)):
        put(out, heavy_step(0.6), c); put(out, bell(660 * 2 ** (k / 12), 0.5, 0.18), c)
    return out


def dings(times, dur):
    out = np.zeros(int(dur * SR))
    for k, c in enumerate(times):
        put(out, bell([1047, 1319, 1568][k % 3], 1.0, 0.7), c); put(out, stamp() * 0.5, c)
    return out


def sad_horn():
    """«Ay, ya es muy tarde»: trompeta con sordina que baja, triste y cómica."""
    out = np.zeros(int(2.0 * SR))
    for k, (f, d) in enumerate([(392, 0.3), (370, 0.3), (349, 0.3), (330, 0.9)]):
        n = int(d * SR); t = t_axis(n); vib = 1 + (0.012 * np.sin(2 * np.pi * 6 * t) if k == 3 else 0)
        x = signal.sawtooth(2 * np.pi * f * vib * t) * np.clip(t / 0.03, 0, 1) * np.clip((d - t) / 0.06, 0, 1)
        put(out, signal.sosfilt(sos('band', [300, 1800], 2), x) * 0.6, 0.32 * k)
    return out


def ego_drop():
    """La máscara del EGO se levanta (chirrido metálico) y cae al suelo con un estruendo."""
    out = np.zeros(int(2.6 * SR)); n = int(0.4 * SR); t = t_axis(n)
    put(out, np.sin(2 * np.pi * (500 + 900 * t) * t) * np.exp(-t / 0.3) * 0.15, 0.0)
    put(out, whoosh(0.45, True) * 0.5, 0.1); put(out, clang() * 1.0, 0.55); put(out, rumble(0.8) * 0.6, 0.55)
    return out


def badge_glow():
    out = np.zeros(int(1.8 * SR)); put(out, clic() * 0.8, 0.0); put(out, shimmer(1.5, 1568, 1.0), 0.05); put(out, swell(1.2) * 0.25, 0.0)
    return out


def neon_break(times, dur):
    """Los neones VERGÜENZA y PÁNICO revientan al pasar."""
    out = np.zeros(int(dur * SR))
    for c in times:
        put(out, shatter() * 0.8, c); put(out, zap()[:int(0.5 * SR)] * 0.5, c)
    return out


def climb(times, dur):
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        put(out, heavy_step(0.7 + 0.03 * (i % 4)), c)
    return out


def sign_marker(dur=1.8):
    """El marcador firma DÍA 1: trazos de fieltro sobre papel."""
    out = np.zeros(int(dur * SR))
    for c, d in [(0.0, 0.18), (0.24, 0.14), (0.42, 0.2), (0.75, 0.16), (1.0, 0.3)]:
        n = int(d * SR); t = t_axis(n)
        put(out, noise_band(n, 1800, 6500) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t)) * np.clip(t / 0.01, 0, 1) * np.clip((d - t) / 0.02, 0, 1) * 0.5, c)
    return out


def cross_out():
    """AYER tachado: rasgón de rotulador grueso."""
    n = int(0.45 * SR); t = t_axis(n)
    out = np.zeros(int(0.9 * SR)); put(out, noise_band(n, 900, 5000) * np.clip(t / 0.01, 0, 1) * np.exp(-t / 0.2) * 0.8, 0.0); put(out, stamp() * 0.6, 0.38)
    return out


def gold_checks(times, dur):
    """Los checks dorados: golpe seco de rotulador + ding brillante + golpecito grave."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        put(out, clic() * 0.7, c); put(out, green_ding(i + 2) * 0.9, c + 0.01); put(out, hit(0.5) * 0.45, c); put(out, shimmer(0.5, 2637 + 220 * i, 0.4), c + 0.03)
    return out


def victory_bell():
    """La campana de victoria limpia: un golpe de campana con armónicos largos."""
    out = np.zeros(int(3.0 * SR))
    put(out, bell(1568, 2.6, 1.0), 0.0); put(out, 0.45 * bell(2349, 2.2, 0.6), 0.0); put(out, 0.25 * bell(784, 2.8, 0.8), 0.0)
    return out


def clock_fall():
    """El reloj gigante cae: silbido que baja, campanazo y crujido de la cajita."""
    out = np.zeros(int(1.8 * SR))
    put(out, whoosh(0.9, rise=False) * 0.8, 0.0); put(out, hour_hit() * 1.0, 0.95); put(out, crumble(0.6) * 0.6, 1.0)
    return out


def guilt_smoke(dur):
    return steam_soft(dur) * 0.8 + 0.3 * swell(dur)


def drawer_shut():
    out = np.zeros(int(0.6 * SR)); put(out, door_slide(0.25) * 0.6, 0.0); put(out, slam(0.6) * 0.7, 0.22); return out


def siren(dur):
    """La alarma que prende en la cara: sirena corta que sube y baja."""
    n = int(dur * SR); t = t_axis(n)
    f = 950 + 380 * np.sin(2 * np.pi * 1.6 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sign(np.sin(ph)) * 0.35 + np.sin(ph) * 0.65) * np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.25, 0, 1)
    return room(signal.sosfilt(sos('low', 4200, 2), x), 0.3, 0.3)


def mud(dur):
    """El barro: borboteo grave y viscoso con burbujas que revientan."""
    n = int(dur * SR); t = t_axis(n)
    out = signal.sosfilt(sos('low', 260, 2), rng.standard_normal(n)) * 0.5 * (0.6 + 0.4 * np.sin(2 * np.pi * 1.3 * t))
    for c in np.arange(0.1, dur - 0.3, 0.33):
        k = int(0.18 * SR); tk = t_axis(k); f0 = rng.uniform(120, 260)
        put(out, np.sin(2 * np.pi * (f0 + 900 * tk) * tk) * np.exp(-tk / 0.05) * 0.6, c + rng.uniform(0, 0.15))
    return out * np.clip(t / 0.15, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)


def wings(times, dur):
    """El pájaro dorado sale de la jaula: aleteos rápidos."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        k = int(0.12 * SR); tk = t_axis(k)
        put(out, noise_band(k, 400, 2600) * np.sin(np.pi * tk / 0.12) ** 2 * (0.9 - 0.05 * i), c)
    return out


def chair_slide():
    """La silla que se desliza hacia atrás, sin prisa: raspado de madera sobre piso."""
    n = int(0.75 * SR); t = t_axis(n)
    scr = noise_band(n, 250, 1800) * (0.7 + 0.3 * np.sin(2 * np.pi * 31 * t)) * np.clip(t / 0.05, 0, 1) * np.clip((0.75 - t) / 0.15, 0, 1)
    out = np.zeros(int(1.1 * SR)); put(out, scr * 0.8, 0.0); put(out, knock(0.5) * 0.5, 0.74)
    return out


def cage_open():
    out = np.zeros(int(1.4 * SR)); put(out, clang() * 0.7, 0.0); put(out, chain_clank(0.6, 3) * 0.5, 0.05); put(out, whoosh(0.8, rise=True) * 0.6, 0.15)
    return out


def sheet_slaps(times, dur):
    """Las 4 hojas de calendario que caen sobre el papel: silbido corto + palmada de papel + golpecito."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        n = int(0.09 * SR); tk = t_axis(n)
        put(out, whoosh(0.22, rise=False) * 0.35, max(0.0, c - 0.2)); put(out, noise_band(n, 700, 6000) * np.exp(-tk / 0.025) * 0.9, c); put(out, hit(0.4) * 0.5, c)
    return out


def deflate(dur=1.6):
    """La capa se desinfla: silbido de globo que baja y se apaga en un soplido de humo."""
    n = int(dur * SR); t = t_axis(n)
    f = 900 * np.exp(-t / 0.5) + 120
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t)) * np.clip(t / 0.03, 0, 1) * np.clip((dur * 0.75 - t) / 0.2, 0, 1)
    out = signal.sosfilt(sos('band', [150, 2400], 2), x) * 0.6
    put(out, steam_soft(dur * 0.6) * 0.6, dur * 0.4)
    return out


def burns(times, dur, each=1.1):
    """Hojas que se queman: chisporroteo + soplo de llama."""
    out = np.zeros(int(dur * SR))
    for c in times:
        put(out, crackle(each) * 0.8, c); put(out, whoosh(0.5, rise=True) * 0.45, c); put(out, sizzle(each * 0.8) * 0.4, c + 0.1)
    return out


def chain_break():
    """LA GRAN CADENA: tensión metálica, chasquido seco que revienta, eslabones que caen y rebotan, chispas."""
    out = np.zeros(int(2.6 * SR))
    put(out, clang() * 1.0, 0.0); put(out, hit(1.0) * 0.9, 0.0); put(out, shatter() * 0.5, 0.01); put(out, boom3(0.9) * 0.6, 0.0)
    for k, c in enumerate([0.32, 0.47, 0.66, 0.8, 0.98, 1.2, 1.38]):
        put(out, chain_clank(0.3, 2) * (0.6 - 0.05 * k), c)
    put(out, sizzle(0.9) * 0.35, 0.05)
    return out


def foot_times(name):
    t0, per, cnt = STEPS[name]
    return [t0 + per * k for k in range(cnt)]


def unfollow_clicks(times, dur):
    """DEJAR DE SEGUIR: clic seco de botón + pequeño «pop» que se apaga, uno por cuenta."""
    out = np.zeros(int(dur * SR))
    for i, c in enumerate(times):
        put(out, clic() * 0.9, c); k = int(0.07 * SR); tk = t_axis(k); put(out, np.sin(2 * np.pi * (700 - 2200 * tk) * tk) * np.exp(-tk / 0.025) * 0.45, c + 0.01)
    return out


def clapper():
    """¡CLARO!: la claqueta de cine que se cierra: madera seca + chasquido."""
    out = np.zeros(int(0.5 * SR)); put(out, knock(1.2), 0.0); put(out, clic() * 0.9, 0.0); return out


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
    mA = load_stereo(MUSIC, DUR, MUSIC_SS)                           # tramo A: adrenalina desde el primer cuadro
    mB = load_stereo(MUSIC, DUR - SIL1, SIL1 + MUSIC_SS_B)            # tramo B: la entrada brutal cae en el DROP
    mC = load_stereo(MUSIC, DUR - CUT_C, CUT_C + MUSIC_SS_C)          # tramo C: el tartamudeo y el golpe del segundo drop
    m = mA.copy(); jB = int(round(SIL1 * SR)); m[jB:] = mB[:n - jB]   # el corte queda escondido dentro del silencio seco
    jC = int(round(CUT_C * SR)); xf = int(0.012 * SR); r_ = np.linspace(0, 1, xf)[:, None]
    m[jC:jC + xf] = m[jC:jC + xf] * (1 - r_) + mC[:xf] * r_; m[jC + xf:] = mC[xf:n - jC]
    mm = m.mean(axis=1)
    tgt = np.where(tt < DROP, M_UNDER, M_DROP).astype(float)
    for a0, a1 in spans:                                            # la voz siempre >= 7.5 dB sobre la música en cada frase
        j0, j1 = int(a0 * SR), int(a1 * SR)
        vr = 10 * np.log10(np.mean(v[j0:j1] ** 2) + 1e-12)
        i = (tt >= a0 - 0.12) & (tt < a1 + 0.05)
        tgt[i] = np.minimum(tgt[i], vr - (8.2 if a0 >= DROP else 8.5 if a1 - a0 < 1.5 else 8.1))
    pauses = []
    for (a0, a1), (b0, b1) in zip(spans[:-1], spans[1:]):
        if b0 - a1 >= 0.5:
            pauses.append([a1, b0])
    for a1, b0 in pauses:
        gp = b0 - a1
        up0, up1, dn0, dn1 = a1 + 0.04, a1 + min(0.18, 0.3 * gp), b0 - min(0.15, 0.25 * gp), b0 - 0.04
        i = (tt >= up0) & (tt < dn1)
        ramp = np.minimum(np.clip((tt - up0) / (up1 - up0), 0, 1), np.clip((dn1 - tt) / (dn1 - dn0), 0, 1))
        lv = M_DPAUSE if a1 >= DROP else M_PAUSE
        tgt[i] = np.maximum(tgt[i], tgt[i] + (lv - tgt[i]) * ramp[i])
    vend = spans[-1][1]
    i = tt >= vend + 0.03
    tgt[i] = tgt[i] + (M_END - tgt[i]) * np.clip((tt[i] - vend - 0.03) / 0.12, 0, 1)
    env = 10 * np.log10(smooth_env(mm * mm, 0.25) + 1e-10)
    for _ in range(3):                                              # corrige cada pausa hacia su objetivo (la música no es pareja)
        g0 = signal.sosfiltfilt(sos('low', 14, 2), np.clip(tgt - env, -40, 22))
        mt = mm * 10 ** (g0 / 20)
        for a1, b0 in pauses:
            if b0 - a1 < 0.6:
                continue
            q0, q1 = a1 + 0.35 * (b0 - a1), b0 - 0.3 * (b0 - a1)
            j0, j1 = int(q0 * SR), int(q1 * SR)
            lvl = 20 * np.log10(np.sqrt(np.mean(mt[j0:j1] ** 2)) + 1e-12)
            want = M_DPAUSE if a1 >= DROP else M_PAUSE
            i = (tt >= a1 + 0.15) & (tt < b0 - 0.12)
            tgt[i] += np.clip(want - lvl, -4, 4)
    g_db = np.clip(tgt - env, -40, 22)
    g_db = signal.sosfiltfilt(sos('low', 14, 2), g_db)
    sil = (tt >= SIL0) & (tt < SIL1)                                 # HARD CUT: silencio seco antes del drop
    g_db[sil] = np.minimum(g_db[sil], (M_SIL - env)[sil])
    edge = np.clip((tt - SIL0) / 0.03, 0, 1) * np.clip((SIL1 - tt) / 0.03, 0, 1)
    g_db = np.where((tt >= SIL0 - 0.03) & (tt < SIL1 + 0.03), g_db * (1 - edge) + np.minimum(g_db, M_SIL - env) * edge, g_db)
    fade = np.clip((DUR - tt) / 0.35, 0, 1) * np.clip(tt / 0.02, 0, 1)
    gm = 10 ** (g_db / 20) * fade
    m = m * gm[:, None]

    # ---- SFX
    fx = np.zeros(n)
    LV = {}

    def add(name, clip, t0, level, g=1.0):
        c = at_level(clip, level) * g
        put(fx, c, t0)
        LV[name] = dict(t=round(t0, 2), db=round(active_rms_db(c), 1), dur=round(len(c) / SR, 2))

    E = dict(semana=w('semana'), vale=w('vale'), tres=w('tres'), anos=w('anos'), vueltas=w('vueltas'), circulo=w('circulo'), campeon=w('campeon'), campeon_e=w('campeon', end=True),
             mira=w('mira'), pelicula=w('pelicula'), repetida=w('repetida'), cada=w('cada'), semana2=w('semana', 2),
             lunes=w('lunes'), disciplinado=w('disciplinado'), martes=w('martes'), enfocado=w('enfocado'), miercoles=w('miercoles'), imparable=w('imparable'), jueves=w('jueves'), dios=w('dios'),
             viernes=w('viernes'), seis=w('6'), tarde=w('tarde'), merezco=w('merezco'), me=w('me'), merezco_e=w('merezco', end=True),
             domingo=w('domingo'), noche=w('noche'), sin=w('sin'), dinero=w('dinero'), sueno=w('sueno'), hinchado=w('hinchado'), basura=w('basura'), empezando=w('empezando'), cero=w('cero'), otra=w('otra'), vez=w('vez'), vez_e=w('vez', end=True),
             saca=w('saca'), cuenta=w('cuenta'), genio=w('genio'), sabado=w('sabado'), domingo2=w('domingo', 2), casi=w('casi'), treinta=w('30'), ano=w('ano'),
             son2=w('son', 2), cien=w('100'), dias=w('dias'), enteros=w('enteros'), tirados=w('tirados'), basura2=w('basura', 2), basura2_e=w('basura', 2, end=True),
             como=w('como'), diablos=w('diablos'), ganar=w('ganar'), partido=w('partido'), juegas=w('juegas'), contra=w('contra'), tercio=w('tercio'), temporada=w('temporada'),
             deja=w('deja'), borrar=w('borrar'), dos=w('dos'), costo=w('costo'), construir=w('construir'), cinco=w('cinco'),
             necesitas=w('necesitas'), encerrarte=w('encerrarte'), cueva=w('cueva'), robot=w('robot'), vida=w('vida'),
             pero=w('pero'), celebrar=w('celebrar'), otra2=w('otra', 2), autodestruirte=w('autodestruirte'), viernes2=w('viernes', 2), viernes2_e=w('viernes', 2, end=True),
             regla=w('regla'), inteligente=w('inteligente'), fin2=w('fin', 2), disfruta=w('disfruta'), comida=w('comida'), salida=w('salida'), no48=w('48'), horas=w('horas'), descontrol=w('descontrol'), total=w('total'),
             manten=w('manten'), sueno2=w('sueno', 2), agua=w('agua'), al=w('al', 2), habito=w('habito'), sagrado=w('sagrado'), sabado2=w('sabado', 2), domingo3=w('domingo', 3),
             lunes2=w('lunes', 2), reconstruir=w('reconstruir'), rompiste=w('rompiste'), sabado3=w('sabado', 3), guarda=w('guarda'), sigueme=w('sigueme'), protege=w('protege'), progreso=w('progreso'), progreso_e=w('progreso', end=True))
    # las pisadas: la subida LUN -> JUE (dos pasos por bloque; el pie de adelante pisa cada bloque en su palabra) y la subida dorada de 7 días (un paso por bloque)
    L = [E['lunes'], E['martes'], E['miercoles'], E['jueves']]
    CLIMB1 = [round(x, 3) for x in L]
    CLIMB2 = [round(x, 3) for x in [E['manten'] + 0.24, E['sueno2'], E['agua'], E['al'], E['habito'], E['sabado2'], E['domingo3'], E['lunes2']]]
    ST1 = sorted([x for q in CLIMB1 for x in (q, q + 0.32)]); ST2 = sorted([x for q in CLIMB2 for x in (q, q + 0.28)])
    BLOCKS = []
    add('zancadas', strides(6.5, 0.16), 0.05, -19.5)
    for k, q in enumerate([0.9, 3.27, 5.64]):
        add(f'ano{k + 1}', bell(1320 + 220 * k, 0.9, 1.0), q, -18.5)
    add('proyector', fast_clock(2.0, 0.07), E['mira'], -19.5)
    add('subida', climb([x - ST1[0] for x in ST1], ST1[-1] - ST1[0] + 0.6), ST1[0], -18.5)
    add('checks', gold_checks([x - L[0] for x in L], L[-1] - L[0] + 0.8), L[0] + 0.03, -18.5)
    add('dios', rise_hit(), E['dios'], -17.0)
    add('flip_viernes', flip_whoosh(), E['viernes'] - 0.3, -18.5)
    add('reloj', clock_clunk(), E['seis'], -17.5)
    add('suspiro', deflate(1.2), E['me'] - 0.05, -19.0)
    add('derrumbe', crumble(2.2), E['domingo'], -16.5)
    add('caida', land_thud(1.0), E['domingo'] + 0.55, -17.0)
    add('basura', trash_drop(), E['basura'], -18.5)
    add('dia0', buzzer(0.7), E['cero'], -18.0)
    add('otra_vez', stamp(), E['otra'], -16.5)
    add('flip_cuenta', flip_whoosh(), E['saca'] - 0.3, -18.5)
    add('lapiz', pencil(1.0), E['cuenta'], -19.5)
    add('fines', stamps([0.0, 0.2, 0.4, 0.6], 1.0), E['sabado'], -18.5)
    add('treinta', stamp(), E['treinta'], -17.0)
    add('conteo', count_roll(14, 1.2), E['cien'] - 0.1, -19.0)
    add('a_la_basura', trash_drop(), E['tirados'] + 0.3, -18.0)
    add('silbato', whistle(0.7, 1900), DROP - 0.02, -17.0)
    add('drop', drop_hit(), DROP, -16.0)
    add('marcador', buzzer(0.6), E['contra'], -18.5)
    add('tercio', stamp(), E['tercio'], -17.0)
    add('drop2', slam(1.0), DROP2, -16.0)
    add('borrador', marker_squeak(2.0), E['borrar'], -18.5)
    add('agarre', ignite(1.0), E['cinco'], -16.5)
    add('forcejeo', grunt_breath(1.6, 1.0), E['cinco'] + 0.9, -19.5)
    add('cueva', cross_out(), E['cueva'], -18.0)
    add('robot', cross_out(), E['robot'], -18.0)
    add('celebrar', confetti_burst(), E['celebrar'], -18.5)
    add('empujon', punches([0.0], 0.6), E['viernes2'], -16.5)
    add('reparar', gold_dust(1.2), E['viernes2'] + 0.35, -19.0)
    add('flip_regla', flip_whoosh(), E['regla'] - 0.3, -18.0)
    add('una', checks([E['comida'] - E['comida'], E['salida'] - E['comida']], E['salida'] - E['comida'] + 0.5), E['comida'], -18.0)
    add('cruz', x_slash(), E['total'], -16.5)
    add('subida_oro', kin_steps([x - ST2[0] for x in ST2], ST2[-1] - ST2[0] + 0.6), ST2[0], -18.5)
    add('cima', victory_bell(), E['lunes2'] + 0.05, -17.5)
    add('poster_final', flip_whoosh(), E['sigueme'] - 0.3, -18.5)
    add('golpe_final', final_hit(), FINAL_HIT, -16.0)

    # ---- mezcla final
    stt = m + np.stack([v, v], 1) + np.stack([fx, fx], 1)
    write_wav(os.path.join(BUILD, 'audio_mix_raw.wav'), stt)
    write_wav(os.path.join(BUILD, 'stem_voz.wav'), np.stack([v, v], 1))
    write_wav(os.path.join(BUILD, 'stem_musica.wav'), m)
    write_wav(os.path.join(BUILD, 'stem_sfx.wav'), np.stack([fx, fx], 1))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(BUILD, 'audio_mix_raw.wav'), '-af',
                    'aresample=192000,alimiter=limit=0.62:attack=1:release=60:level=false,aresample=48000', '-c:a', 'pcm_s16le', os.path.join(BUILD, 'audio_final.wav')], check=True)
    mix_lufs, mix_peak = measure(os.path.join(BUILD, 'audio_final.wav'))

    # ---- validación
    mono_m = m.mean(axis=1)
    R = lambda x, a, b: round(20 * np.log10(np.sqrt(np.mean(x[int(a * SR):int(b * SR)] ** 2)) + 1e-12), 1)
    under = [(round(a, 2), R(mono_m, a + 0.1, b - 0.05)) for a, b in spans if b - a > 0.45 and a >= 0.5]
    gap = [round(R(v, a + 0.1, b - 0.05) - d, 1) for (a, b), (_, d) in zip([s for s in spans if s[1] - s[0] > 0.45 and s[0] >= 0.5], under)]
    pz = [(round(a, 2), R(mono_m, a + 0.35 * (b - a), b - 0.3 * (b - a))) for a, b in pauses if b - a >= 0.6 and not (a < SIL1 and b > SIL0)]
    sil_db = R(mono_m, SIL0 + 0.05, SIL1 - 0.05)
    end_db = R(mono_m, vend + 0.2, vend + 0.9)
    print(f'voz: {v_lufs} LUFS, pico {v_peak} dBFS (objetivo {VOICE_LUFS})')
    print('música bajo la voz (dB):', ' '.join(f'{a}:{d}' for a, d in under))
    print('voz sobre la música (dB):', gap)
    print('música en las pausas (dB):', ' '.join(f'{a}:{d}' for a, d in pz), f'| silencio seco: {sil_db} dB | cierre: {end_db} dB')
    print('SFX:', ' | '.join(f"{k} {d['t']} s {d['db']} dB" for k, d in LV.items()))
    print(f'mezcla final: {mix_lufs} LUFS integrados, pico {mix_peak} dBFS')
    pre = [d for a, d in under if a < DROP]
    assert abs(v_lufs - VOICE_LUFS) <= 0.5
    assert -26.0 <= np.median(pre) <= -22.5, ('música bajo la voz', np.median(pre))
    assert min(gap) >= 7.5, 'la música tapa la voz'
    assert all(-19.5 <= d <= -14.5 for _, d in pz), ('pausas', pz)
    assert sil_db <= -38.0, sil_db
    assert -16 <= end_db <= -8, end_db
    assert mix_peak <= -0.8, mix_peak
    for k in LV:
        assert -19.6 <= LV[k]['db'] <= -15.9, k
    print('MEZCLA T7 PUNK: OK')

    EV = dict(drop=DROP, drop2=DROP2, sil=[SIL0, SIL1], final=FINAL_HIT, steps=STEPS, climb1=CLIMB1, climb2=CLIMB2, ano_pass=[0.9, 3.27, 5.64], voice_end=round(vend, 3), **E)
    tl = dict(duration=DUR, fps=30, anim_fps=12, ev=EV, subs=subs, spans=[[round(a, 3), round(b, 3)] for a, b in spans], sfx=LV,
              voice_lufs=v_lufs, mix_lufs=mix_lufs, mix_peak=mix_peak, music_under=pre, music_pauses=[d for _, d in pz], music_silence=sil_db, music_end=end_db)
    with open(os.path.join(BUILD, 'timeline.json'), 'w') as fh:
        json.dump(tl, fh, indent=1, ensure_ascii=False)
    print('eventos:', EV)


if __name__ == '__main__':
    main()
