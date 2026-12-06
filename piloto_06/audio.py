"""Piloto 06 (ES) - "EL MISMO GOLPE" - pantalla dividida (ESCAPAR arriba / ENFRENTAR abajo) - audio.

Pista: `beats edit/09 - ECLIPSER (Super Slowed) - PINKY SMASH.mp3`, cortada EXACTAMENTE de 12.0 s a 35.0 s (23 s).
  0.0 - 8.5   música desde el segundo 0; lowpass ~750 Hz en 0-7.0 s que se abre progresivamente;
              SFX graves: roca rodando cuesta abajo + temblor de suelo, pasos de pánico (arriba) y pasos firmes (abajo),
              golpe de la roca en 5.0 s, piedra que cruje mientras lo empuja.
  8.50 - 8.95 respiro natural del track (~8.75 s) + crujido seco de piedra a punto de romperse.
  9.00        DROP (21.0 s del MP3): filtro 100 % abierto, golpe que parte la piedra; bloques que se colocan en el beat.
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
MUSIC = os.path.join(ROOT, 'beats edit', '09 - ECLIPSER (Super Slowed) - PINKY SMASH.mp3')

SR = 48000
SRC_START, SRC_END = 12.0, 35.0
DUR = SRC_END - SRC_START
LP_START, LP_OPEN_T = 750.0, 7.0
TARGET_LUFS = -12.5

# eventos (la imagen usa exactamente estos tiempos)
EV = dict(
    roll0=0.4, notice=1.15,
    flee_steps=[2.2, 2.48, 2.76, 3.04, 3.32, 3.6],      # ARRIBA: corre hacia atrás
    plant_steps=[1.7, 2.15, 2.6],                        # ABAJO: se planta firme
    impact=5.0, push=(5.0, 8.5), crack=8.72, fist=8.5, hit=9.0,
)

rng = np.random.default_rng(5)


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



def rain(n):
    x = rng.standard_normal(n)
    hiss = signal.sosfilt(sos('band', [2500, 9000], 2), x) * 0.25
    drops = np.zeros(n)
    for i in rng.integers(0, n - 400, int(n / SR * 45)):
        drops[i:i + 300] += rng.uniform(0.2, 1) * np.exp(-np.arange(300) / 40) * rng.choice([-1, 1])
    return hiss + signal.sosfilt(sos('band', [1500, 7000], 2), drops) * 0.5


def roll(dur, t_speed):
    """Roca rodando cuesta abajo: retumbe grave modulado por la rotación, cada vez más rápido y cerca."""
    n = int(dur * SR); t = t_axis(n)
    sp = t_speed(t)                                   # 0..1
    ph = np.cumsum(2 * np.pi * (1.2 + 5 * sp) / SR)
    rum = signal.sosfilt(sos('band', [28, 160], 2), rng.standard_normal(n)) * (0.5 + 0.5 * np.abs(np.sin(ph))) * 2.2
    grit = signal.sosfilt(sos('band', [300, 2500], 2), rng.standard_normal(n)) * (0.2 + 0.8 * np.abs(np.sin(ph * 3.1)) ** 4) * 0.35
    return (rum + grit) * (0.25 + 0.75 * sp) * np.clip(t / 0.3, 0, 1)


def tremor(dur):
    n = int(dur * SR); t = t_axis(n)
    return signal.sosfilt(sos('low', 70), rng.standard_normal(n)) * (t / dur) ** 1.5 * 3.0


def mixl(*parts):
    n = max(len(p) for p in parts)
    out = np.zeros(n)
    for p in parts:
        out[:len(p)] += p
    return out


def slam():
    n = int(2.0 * SR); t = t_axis(n)
    sub = np.sin(2 * np.pi * (34 + 50 * np.exp(-t / 0.04)) * t) * np.exp(-t / 0.35)
    out = mixl(sub * 1.2, rubble(0.6, 8) * 0.8)
    return room(out, 0.3, 0.4)


def grind(dur):
    n = int(dur * SR); t = t_axis(n)
    env = (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 3.3 * t))) * np.clip(t / 0.1, 0, 1) * np.clip((dur - t) / 0.1, 0, 1)
    return (noise_band(n, 120, 1200) * env * 0.5 + creak(dur) * 0.6) * (0.5 + 0.5 * t / dur)


def break_hit():
    n = int(2.2 * SR); t = t_axis(n)
    sub = np.sin(2 * np.pi * (40 + 60 * np.exp(-t / 0.03)) * t) * np.exp(-t / 0.4)
    out = mixl(sub * 1.3, crack(1.6) * 1.2, rubble(0.9, 12), shimmer(2.0, 1175, 0.7))
    return out


def load_slice():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(SRC_START), '-t', str(DUR), '-i', MUSIC,
                          '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    n = int(round(DUR * SR))
    return np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]


def sweep_lowpass(x, t_open):
    out = np.zeros_like(x)
    blk = int(0.005 * SR)
    zi = None
    n_open = int(t_open * SR)
    for i in range(0, min(len(x), n_open), blk):
        u = i / n_open
        fc = LP_START * (20000 / LP_START) ** (u ** 2.2)
        s = sos('low', min(fc, 20000), 2)
        if zi is None:
            zi = np.zeros((s.shape[0], 2, x.shape[1]))
        out[i:i + blk], zi = signal.sosfilt(s, x[i:i + blk], axis=0, zi=zi)
    xf = int(0.02 * SR)
    out[n_open:] = x[n_open:]
    w = np.linspace(0, 1, xf)[:, None]
    out[n_open - xf:n_open] = out[n_open - xf:n_open] * (1 - w) + x[n_open - xf:n_open] * w
    return out


def main():
    os.makedirs(BUILD, exist_ok=True)
    music = load_slice()
    mono = music.mean(axis=1)
    n = len(music)
    rise = find_rise(mono, 8.9, 9.2)
    e = env_db(mono, 0.025, 8.3, 9.0)
    breath_t = 8.3 + int(np.argmin(e)) * 0.025
    beats, period = beat_grid(mono, 9.0, 22.8)
    off = beats[0]['t'] - 9.0                      # el primer tiempo fuerte ES el golpe del drop (9.00 s)
    if 0 < off < 0.12:
        for b in beats:
            b['t'] = round(b['t'] - off, 3)
    mus = sweep_lowpass(music, LP_OPEN_T)
    mus *= np.clip((DUR - t_axis(n)) / 0.15, 0, 1)[:, None]

    # bloques de la escalera: uno cada 2 pulsos desde ~9.5 s (9 bloques)
    bt = [b['t'] for b in beats]
    i0 = int(np.argmin([abs(x - 9.5) for x in bt]))
    place = bt[i0::2][:9]
    near = lambda x: min(bt, key=lambda b: abs(b - x))
    SH = dict(hit=9.0, place=place, top=round(place[-1] + 0.35, 3), txt1=near(17.9), txt2=near(19.3))

    intro = np.zeros(n); drop = np.zeros(n); amb = np.zeros(n)
    speed = lambda tt: np.clip((tt + 0.0) / 4.4, 0, 1) ** 1.4
    put(intro, roll(EV['impact'] - EV['roll0'], speed), EV['roll0'], 1.0)
    put(intro, tremor(EV['impact'] - EV['roll0']), EV['roll0'], 1.0)
    for s in EV['flee_steps']:
        put(intro, step_light(), s, 0.8)
    for s in EV['plant_steps']:
        put(intro, gravel_step(), s, 1.2)
    put(intro, slam(), EV['impact'], 1.6)
    put(intro, grind(EV['push'][1] - EV['push'][0] - 0.1), EV['push'][0] + 0.1, 0.9)
    put(intro, crack(0.9), EV['crack'], 0.9)
    intro[int(8.97 * SR):] *= np.linspace(1, 0, n - int(8.97 * SR)) ** 60
    put(drop, break_hit(), SH['hit'], 1.4)
    for p in place:
        put(drop, stone(0.9, 0.3), p, 1.0)
        put(drop, shimmer(0.6, 1568, 0.45), p, 0.6)
    amb += rain(n)

    lv = lambda x, a, b: rms_db(x[int(a * SR):int(b * SR)])
    pk = lambda x: 20 * np.log10(np.max(np.abs(x)) + 1e-12)
    sat = lambda x: np.tanh(x / (np.max(np.abs(x)) + 1e-9) * 1.8) / np.tanh(1.8)
    mm = mus.mean(axis=1)
    bus = np.zeros(n)
    for x, a, b, rel, ceil in [(intro, 0.3, 8.95, -6.0, -6.0), (drop, 9.0, 22.8, -14.0, -4.0), (amb, 0.0, 9.0, -24.0, -30.0)]:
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
    i1, p1 = measure(final)
    raw_f = subprocess.run(['ffmpeg', '-v', 'error', '-i', final, '-ac', '2', '-f', 'f32le', '-'], capture_output=True).stdout
    fm = np.frombuffer(raw_f, np.float32).reshape(-1, 2).astype(np.float64).mean(axis=1)
    L = lambda a, b: round(rms_db(fm[int(a * SR):int(b * SR)]), 1)
    tl = dict(duration=DUR, fps=30, anim_fps=12, src=[SRC_START, SRC_END], rise=round(rise, 3), breath=round(breath_t, 3),
              period=round(period, 4), beats=beats, sh=SH, ev=EV, gain_db=round(gain, 2), lufs=i1, true_peak=p1,
              intro_db=L(0.5, 7.0), pre_db=L(7.0, 8.5), breath_db=L(8.75, 8.85), drop_db=L(9.0, 11.0))
    with open(os.path.join(BUILD, 'timeline.json'), 'w') as fh:
        json.dump(tl, fh, indent=1)
    print(f'drop {rise:.3f}s (MP3 {SRC_START + rise:.3f}s) | mínimo del respiro {breath_t:.3f}s | pulso {period:.4f}s ({60 / period:.1f} BPM) | bloques {place}')
    print(f'cortes {SH}')
    print(f'ganancia {gain:+.2f} dB | intro {tl["intro_db"]} | pre {tl["pre_db"]} | respiro {tl["breath_db"]} | drop {tl["drop_db"]} dB')
    print(f'loudness final {i1} LUFS | pico {p1} dBFS')


if __name__ == '__main__':
    main()
