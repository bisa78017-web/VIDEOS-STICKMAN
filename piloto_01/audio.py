"""THE EMPTY CROWD - diseño de audio.

0.00 - 14.45 s  silencio musical: zumbido de reflector + latido que se acelera + paso en cemento (13.5 s)
14.45 s         corte seco
14.50 - 24.0 s  drop de LOST ASTRONAUT (detectado automáticamente en el MP3)
Final: normalizado a -14 LUFS (loudnorm de 2 pasadas), true peak -1 dBTP.

Genera:  build/audio_final.wav   y   build/timeline.json (lo usa el render para sincronizar la imagen)
"""
import json
import os
import subprocess

import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BUILD = os.path.join(HERE, 'build')
MUSIC = os.path.join(ROOT, 'beats edit', '07 - LOST ASTRONAUT (Slowed) - PINKY SMASH.mp3')

SR = 48000
DUR = 24.0
STEP_T = 13.5      # paso firme
CUT_T = 14.45      # corte seco
DROP_T = 14.5      # entra el drop
LUFS = -14.0

rng = np.random.default_rng(7)


def t_axis(n):
    return np.arange(n) / SR


def place(buf, clip, t0, gain=1.0):
    i = int(round(t0 * SR))
    if i >= len(buf):
        return
    j = min(len(buf), i + len(clip))
    buf[i:j] += clip[:j - i] * gain


def lowpass(x, fc, order=4):
    sos = signal.butter(order, fc, 'low', fs=SR, output='sos')
    return signal.sosfilt(sos, x)


def bandpass(x, lo, hi, order=4):
    sos = signal.butter(order, [lo, hi], 'band', fs=SR, output='sos')
    return signal.sosfilt(sos, x)


def highpass(x, fc, order=4):
    sos = signal.butter(order, fc, 'high', fs=SR, output='sos')
    return signal.sosfilt(sos, x)


# ------------------------------------------------------------------ SFX


def heart_thump(strength=1.0, dur=0.32):
    """Un golpe de latido: seno grave con caída de tono + ruido grave filtrado."""
    n = int(dur * SR)
    t = t_axis(n)
    f = 38 + 34 * np.exp(-t / 0.035)               # 72 Hz -> 38 Hz
    ph = 2 * np.pi * np.cumsum(f) / SR
    env = (1 - np.exp(-t / 0.004)) * np.exp(-t / 0.075)
    body = np.sin(ph) * env
    thud = lowpass(rng.standard_normal(n), 180) * np.exp(-t / 0.025) * 0.6
    x = body + thud
    x = np.tanh(x * 1.8 * strength) / np.tanh(1.8)  # saturación cálida
    return x * strength


def heartbeat_times():
    """Pulsos 'lub' desde 0.7 s; el ritmo sube de 56 a 138 BPM hasta el corte."""
    times, t = [], 0.7
    while t < CUT_T - 0.25:
        times.append(round(t, 4))
        u = min(1.0, t / 13.6)
        bpm = 56 + (138 - 56) * u ** 1.7
        t += 60.0 / bpm
    return times


def reflector_hum(n):
    """Zumbido eléctrico del foco: armónicos de 50 Hz + siseo, con ligero parpadeo."""
    t = t_axis(n)
    flutter = 1 + 0.08 * np.sin(2 * np.pi * 0.31 * t) + 0.04 * np.sin(2 * np.pi * 1.7 * t)
    x = (0.55 * np.sin(2 * np.pi * 100 * t) + 0.25 * np.sin(2 * np.pi * 200 * t + 0.4)
         + 0.12 * np.sin(2 * np.pi * 300 * t + 1.1) + 0.07 * np.sin(2 * np.pi * 50 * t))
    buzz = np.sign(np.sin(2 * np.pi * 100 * t)) * 0.03          # zumbido de balastro
    hiss = bandpass(rng.standard_normal(n), 3000, 9000) * 0.035
    return (x + lowpass(buzz, 2500) + hiss) * flutter


def lamp_clunk():
    """'Clack' del reflector al encenderse (t=0)."""
    n = int(0.6 * SR)
    t = t_axis(n)
    click = highpass(rng.standard_normal(n), 1500) * np.exp(-t / 0.006)
    thud = np.sin(2 * np.pi * 70 * t) * np.exp(-t / 0.09)
    ring = np.sin(2 * np.pi * 1730 * t) * np.exp(-t / 0.12) * 0.08
    return click * 0.6 + thud * 0.7 + ring


def room_ir(dur=0.9, decay=0.22):
    n = int(dur * SR)
    t = t_axis(n)
    ir = rng.standard_normal(n) * np.exp(-t / decay)
    ir = lowpass(ir, 5000)
    ir[0] = 0
    return ir / np.sqrt(np.sum(ir ** 2))


def footstep_concrete():
    """Paso firme sobre cemento: talón (golpe grave) + suela (ruido medio) + arenilla, con sala."""
    n = int(0.5 * SR)
    t = t_axis(n)
    heel = np.sin(2 * np.pi * (60 + 60 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.045)
    scuff = bandpass(rng.standard_normal(n), 350, 3200) * np.exp(-t / 0.028)
    grit = highpass(rng.standard_normal(n), 4000) * np.exp(-t / 0.012) * (rng.random(n) > 0.6)
    sole = np.zeros(n)
    k = int(0.035 * SR)                                          # segundo contacto (planta)
    sole[k:] = bandpass(rng.standard_normal(n - k), 500, 2500) * np.exp(-t[:n - k] / 0.02) * 0.5
    dry = heel * 0.9 + scuff * 0.8 + grit * 0.25 + sole
    wet = signal.fftconvolve(dry, room_ir(), mode='full')[:n] * 0.35
    return dry + wet


# ------------------------------------------------------------------ música


def load_music():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', MUSIC, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)


def detect_drop(stereo):
    """Busca el drop: el instante donde la energía (con énfasis en graves) salta más fuerte
    respecto a lo anterior y se mantiene alta después. Luego lo ajusta al golpe exacto."""
    mono = stereo.mean(axis=1)
    hop = int(0.05 * SR)
    bass = lowpass(mono, 150)

    def env(x):
        e = np.add.reduceat(x ** 2, np.arange(0, len(x) - hop, hop)) / hop
        return 10 * np.log10(e + 1e-10)

    full, low = env(mono), env(bass)
    e = 0.5 * full + 0.5 * low
    fps = 20  # ventanas de 50 ms
    best, best_i = -1e9, None
    loud = np.percentile(e, 90)
    for i in range(4 * fps, len(e) - 10 * fps):
        before = e[i - 4 * fps:i - fps // 4].mean()
        after = e[i:i + 2 * fps].mean()
        sustain = e[i:i + 9 * fps].mean()
        if sustain < loud - 4:          # tiene que mantenerse fuerte ~9.5 s (lo que dura el clip)
            continue
        score = (after - before) + 0.3 * (sustain - loud)
        if score > best:
            best, best_i = score, i
    coarse = best_i / fps
    # ajuste fino: mayor subida instantánea de graves en +-0.4 s (el golpe/kick del drop)
    hop2 = int(0.005 * SR)
    a, b = int((coarse - 0.4) * SR), int((coarse + 0.4) * SR)
    seg = bass[a:b] ** 2
    fine = np.convolve(seg, np.ones(hop2) / hop2, 'same')
    d = np.diff(10 * np.log10(fine + 1e-10)[::hop2])
    onset = a / SR + (np.argmax(d) + 1) * hop2 / SR - 0.008   # unos ms antes del ataque
    return onset, coarse, best


# ------------------------------------------------------------------ mezcla


def loudnorm(src, dst):
    common = f'loudnorm=I={LUFS}:TP=-1.0:LRA=11'
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', src, '-af', common + ':print_format=json', '-f', 'null', '-'],
                       capture_output=True, text=True)
    js = r.stderr[r.stderr.rindex('{'):r.stderr.rindex('}') + 1]
    m = json.loads(js)
    af = (f"{common}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
          f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample={SR}")
    tmp = dst + '.tmp.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-af', af, '-c:a', 'pcm_s24le', tmp], check=True)
    # corrección fina medida con EBU R128 (loudnorm y ebur128 difieren unas décimas)
    gain = LUFS - measure_lufs(tmp)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', f'volume={gain:.2f}dB', '-c:a', 'pcm_s24le', dst],
                   check=True)
    os.remove(tmp)
    m['final_i'] = measure_lufs(dst)
    return m


def measure_lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'ebur128', '-f', 'null', '-'],
                       capture_output=True, text=True)
    summary = r.stderr[r.stderr.rindex('Summary:'):]
    return float(summary.split('I:')[1].split('LUFS')[0])


def main():
    os.makedirs(BUILD, exist_ok=True)
    n = int(DUR * SR)
    sfx = np.zeros(n)

    # zumbido de reflector (sube con un clack al inicio)
    hum = reflector_hum(int(CUT_T * SR))
    hum *= np.clip(t_axis(len(hum)) / 0.15, 0, 1)
    place(sfx, hum, 0.0, 0.05)
    place(sfx, lamp_clunk(), 0.0, 0.35)

    # latido: 'lub' + 'dub', cada vez más rápido y más fuerte
    beats = heartbeat_times()
    for k, bt in enumerate(beats):
        u = bt / CUT_T
        s = 0.45 + 0.55 * u
        period = beats[k + 1] - bt if k + 1 < len(beats) else 0.45
        place(sfx, heart_thump(s), bt, 0.9)
        place(sfx, heart_thump(s * 0.7, 0.25), bt + min(0.26, period * 0.34), 0.7)

    # paso firme en cemento
    place(sfx, footstep_concrete(), STEP_T, 0.9)

    # corte seco: todo a cero en 3 ms (sin clic)
    ci = int(CUT_T * SR)
    fade = int(0.003 * SR)
    sfx[ci:ci + fade] *= np.linspace(1, 0, fade)
    sfx[ci + fade:] = 0

    sfx_st = np.stack([sfx, sfx], axis=1)
    # leve ensanche estéreo del zumbido/siseo
    sfx_st[:, 1] = np.roll(sfx_st[:, 1], int(0.0004 * SR))

    # drop
    music = load_music()
    onset, coarse, score = detect_drop(music)
    clip_len = DUR - DROP_T
    m = music[int(onset * SR):int((onset + clip_len) * SR)].copy()
    t = t_axis(len(m))[:, None]
    m *= np.clip(t / 0.004, 0, 1)                                   # ataque inmediato
    m *= np.clip((clip_len - t) / 1.4, 0, 1) ** 1.5                 # salida en 1.4 s
    mix = sfx_st * 1.0
    place_i = int(DROP_T * SR)
    mix[place_i:place_i + len(m)] += m * 0.9

    peak = np.max(np.abs(mix))
    if peak > 0.98:
        mix *= 0.98 / peak
    raw = os.path.join(BUILD, 'audio_mix_raw.wav')
    pcm = (np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', raw],
                   input=pcm, check=True)
    final = os.path.join(BUILD, 'audio_final.wav')
    meas = loudnorm(raw, final)

    tl = dict(duration=DUR, fps=30, anim_fps=12, heartbeats=beats, step=STEP_T, cut=CUT_T, drop=DROP_T,
              music_file=os.path.basename(MUSIC), music_drop_at=round(onset, 3), music_drop_coarse=round(coarse, 2),
              loudnorm_input_i=meas['input_i'])
    with open(os.path.join(BUILD, 'timeline.json'), 'w') as fh:
        json.dump(tl, fh, indent=1)
    print(f'drop detectado en el MP3: {onset:.3f}s (ventana {coarse:.2f}s, score {score:.1f})')
    print(f'latidos: {len(beats)}  | loudness entrada {meas["input_i"]} LUFS -> final {meas["final_i"]} LUFS')


if __name__ == '__main__':
    main()
