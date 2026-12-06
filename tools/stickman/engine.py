"""Motor 2D para videos verticales estilo "stickman motivación".

Dibuja con skia (vectorial, antialias, blur, gradientes) y codifica con ffmpeg.
Coordenadas: lienzo 1080x1920, origen arriba-izquierda.
"""
from __future__ import annotations

import math
import random
import subprocess
from dataclasses import dataclass, field

import numpy as np
import skia

W, H = 1080, 1920

# ---------------------------------------------------------------- utilidades


def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def lerp(a, b, t):
    return a + (b - a) * t


def ease(t):
    """ease-in-out (suave al inicio y al final)."""
    t = clamp(t)
    return t * t * (3 - 2 * t)


def ease_out(t):
    t = clamp(t)
    return 1 - (1 - t) ** 3


def prog(t, start, end):
    """0..1 según t entre start y end."""
    return clamp((t - start) / (end - start)) if end > start else float(t >= start)


def rgba(r, g, b, a=255):
    return skia.Color(int(r), int(g), int(b), int(clamp(a, 0, 255)))


def hexc(h, a=255):
    h = h.lstrip('#')
    return rgba(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


WHITE = rgba(245, 245, 245)
RED = hexc('#e0333a')
GOLD = hexc('#f2c14e')
DARK = hexc('#0e0e11')

# ---------------------------------------------------------------- texto

_TF = {}


def typeface(bold=True):
    key = bold
    if key not in _TF:
        style = skia.FontStyle.Bold() if bold else skia.FontStyle.Normal()
        tf = skia.Typeface('JetBrains Mono', style)
        if tf.getFamilyName() != 'JetBrains Mono':
            tf = skia.Typeface('DejaVu Sans Mono', style)
        _TF[key] = tf
    return _TF[key]


def text(c, s, x, y, size=38, color=WHITE, spacing=0.18, align='center', bold=True,
         glow=0, alpha=1.0):
    """Texto monoespaciado con espaciado entre letras (estilo de las referencias)."""
    if not s:
        return
    font = skia.Font(typeface(bold), size)
    adv = font.measureText('M') + size * spacing
    total = adv * len(s) - size * spacing
    x0 = x - total / 2 if align == 'center' else (x - total if align == 'right' else x)
    paints = []
    if glow:
        paints.append(skia.Paint(Color=color, AntiAlias=True,
                                 MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, glow)))
    paints.append(skia.Paint(Color=color, AntiAlias=True))
    for p in paints:
        p.setAlphaf(p.getAlphaf() * alpha)
        for i, ch in enumerate(s):
            c.drawString(ch, x0 + i * adv, y, font, p)


def typewriter(s, t, start=0.0, cps=18):
    """Parte visible del texto que se va escribiendo."""
    n = int(max(0.0, t - start) * cps)
    return s[:n]


def speech_box(c, s, x, y, size=26, alpha=1.0):
    """Caja negra con texto blanco (diálogos de rise.of.within)."""
    if not s:
        return
    lines = s.split('\n')
    font = skia.Font(typeface(True), size)
    adv = font.measureText('M') + size * 0.12
    w = max(len(l) for l in lines) * adv + 28
    h = len(lines) * size * 1.3 + 18
    c.drawRect(skia.Rect.MakeXYWH(x - w / 2, y - h / 2, w, h),
               skia.Paint(Color=rgba(8, 8, 10, 235 * alpha)))
    for i, l in enumerate(lines):
        text(c, l, x, y - h / 2 + 12 + size * (i + 1) * 1.15, size, WHITE, 0.12, alpha=alpha)


# ---------------------------------------------------------------- efectos


def fill(color, blur=0, shader=None):
    p = skia.Paint(Color=color, AntiAlias=True)
    if blur:
        p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    if shader is not None:
        p.setShader(shader)
    return p


def stroke(color, width, blur=0, cap=True):
    p = skia.Paint(Color=color, AntiAlias=True, StrokeWidth=width, Style=skia.Paint.kStroke_Style,
                   StrokeCap=skia.Paint.kRound_Cap if cap else skia.Paint.kButt_Cap,
                   StrokeJoin=skia.Paint.kRound_Join)
    if blur:
        p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    return p


class blurred:
    """with blurred(c, 8): ...  -> todo lo dibujado dentro sale desenfocado (profundidad de campo)."""

    def __init__(self, c, sigma, alpha=1.0):
        self.c, self.sigma, self.alpha = c, sigma, alpha

    def __enter__(self):
        p = skia.Paint()
        if self.sigma > 0.05:
            p.setImageFilter(skia.ImageFilters.Blur(self.sigma, self.sigma))
        p.setAlphaf(self.alpha)
        self.c.saveLayer(None, p)
        return self.c

    def __exit__(self, *a):
        self.c.restore()


class clipped:
    def __init__(self, c, rect):
        self.c, self.rect = c, rect

    def __enter__(self):
        self.c.save()
        self.c.clipRect(self.rect, doAntiAlias=True)
        return self.c

    def __exit__(self, *a):
        self.c.restore()


def spotlight(c, top_x, bottom_x, y0, y1, top_w, bottom_w, color, alpha=90, blur=35):
    """Cono de luz que baja desde arriba y se desvanece."""
    shader = skia.GradientShader.MakeLinear(
        [(top_x, y0), (bottom_x, y1)],
        [skia.Color4f(*_c4(color, alpha)).toColor(), skia.Color4f(*_c4(color, 0)).toColor()])
    path = skia.Path()
    path.moveTo(top_x - top_w / 2, y0)
    path.lineTo(top_x + top_w / 2, y0)
    path.lineTo(bottom_x + bottom_w / 2, y1)
    path.lineTo(bottom_x - bottom_w / 2, y1)
    path.close()
    c.drawPath(path, fill(WHITE, blur, shader))


def _c4(color, alpha):
    return (skia.ColorGetR(color) / 255, skia.ColorGetG(color) / 255,
            skia.ColorGetB(color) / 255, alpha / 255)


def glow_spot(c, x, y, r, color, alpha=120):
    shader = skia.GradientShader.MakeRadial(
        (x, y), r, [skia.Color4f(*_c4(color, alpha)).toColor(), skia.Color4f(*_c4(color, 0)).toColor()])
    c.drawCircle(x, y, r, fill(WHITE, 0, shader))


def vgradient(c, rect, top, bottom):
    shader = skia.GradientShader.MakeLinear([(0, rect.top()), (0, rect.bottom())], [top, bottom])
    c.drawRect(rect, fill(WHITE, 0, shader))


def vignette(c, strength=200):
    shader = skia.GradientShader.MakeRadial(
        (W / 2, H / 2), H * 0.72, [rgba(0, 0, 0, 0), rgba(0, 0, 0, 0), rgba(0, 0, 0, strength)],
        [0.0, 0.55, 1.0])
    c.drawRect(skia.Rect(0, 0, W, H), fill(WHITE, 0, shader))


def rain(c, t, rect, n=140, seed=3, color=rgba(210, 215, 230, 70), speed=2400, angle=0.18, length=70):
    rnd = random.Random(seed)
    p = stroke(color, 2.2)
    w, h = rect.width(), rect.height()
    for _ in range(n):
        x0, y0, v = rnd.uniform(0, w + 200), rnd.uniform(0, h), rnd.uniform(0.8, 1.3)
        y = (y0 + t * speed * v) % (h + length) - length
        x = (x0 - y * angle) % (w + 200) - 100
        c.drawLine(rect.left() + x, rect.top() + y,
                   rect.left() + x - length * angle, rect.top() + y + length, p)


def box3d(c, x, y, w, h, depth=40, slant=0.0, front=hexc('#2c2c31'), top=hexc('#45454c'),
          side=None, side_dir=0):
    """Caja con cara frontal + tapa en perspectiva (escritorios, podio, escalones).
    slant: cuánto se estrecha la tapa hacia el fondo (0..0.3)."""
    c.drawRect(skia.Rect.MakeXYWH(x, y, w, h), fill(front))
    p = skia.Path()
    inset = w * slant
    p.moveTo(x, y)
    p.lineTo(x + w, y)
    p.lineTo(x + w - inset + side_dir * depth, y - depth)
    p.lineTo(x + inset + side_dir * depth, y - depth)
    p.close()
    c.drawPath(p, fill(top))
    if side is not None and side_dir:
        s = skia.Path()
        ex = x + w if side_dir > 0 else x
        s.moveTo(ex, y)
        s.lineTo(ex + side_dir * depth, y - depth)
        s.lineTo(ex + side_dir * depth, y + h - depth)
        s.lineTo(ex, y + h)
        s.close()
        c.drawPath(s, fill(side))


def watermark(c, handle='@STICKMAN.MINDSET', y=H * 0.79):
    text(c, handle.upper(), W / 2, y, 20, rgba(255, 255, 255, 40), 0.3)


class Grain:
    """Grano de película sutil, precalculado."""

    def __init__(self, frames=4, strength=14):
        rng = np.random.default_rng(1)
        self.imgs = []
        for _ in range(frames):
            n = rng.integers(0, 255, (H // 2, W // 2), dtype=np.uint8)
            a = np.full_like(n, strength)
            arr = np.dstack([n, n, n, a])
            self.imgs.append(skia.Image.fromarray(np.ascontiguousarray(arr)))

    def draw(self, c, frame):
        img = self.imgs[frame % len(self.imgs)]
        c.drawImageRect(img, skia.Rect(0, 0, W, H), skia.SamplingOptions())


# ---------------------------------------------------------------- stickman

SEG = dict(torso=100, uarm=56, farm=52, thigh=64, shin=64, head=31, neck=14)


def d(a):
    """vector unitario: 0°=abajo, 90°=derecha, 180°=arriba, -90°=izquierda."""
    r = math.radians(a)
    return math.sin(r), math.cos(r)


POSES = {
    'stand': dict(lean=0, head=0, ua_l=-9, fa_l=2, ua_r=9, fa_r=-2, th_l=-5, sh_l=0, th_r=5, sh_r=0),
    'sit': dict(lean=4, head=6, ua_l=35, fa_l=55, ua_r=30, fa_r=60, th_l=86, sh_l=-86, th_r=80, sh_r=-80),
    'sleep_desk': dict(lean=58, head=25, ua_l=95, fa_l=70, ua_r=85, fa_r=80, th_l=86, sh_l=-86, th_r=80, sh_r=-80),
    'relax': dict(lean=-8, head=-6, ua_l=-150, fa_l=-75, ua_r=150, fa_r=75, th_l=80, sh_l=-80, th_r=88, sh_r=-70),
    'arms_up': dict(lean=0, head=-8, ua_l=-160, fa_l=-12, ua_r=160, fa_r=12, th_l=-8, sh_l=0, th_r=8, sh_r=0),
    'trophy': dict(lean=-4, head=-14, ua_l=-15, fa_l=20, ua_r=168, fa_r=6, th_l=-6, sh_l=0, th_r=6, sh_r=0),
    'push': dict(lean=48, head=-30, ua_l=118, fa_l=-8, ua_r=112, fa_r=-4, th_l=-28, sh_l=6, th_r=30, sh_r=-55),
    'hang': dict(lean=0, head=-12, ua_l=172, fa_l=0, ua_r=-172, fa_r=0, th_l=10, sh_l=-25, th_r=-6, sh_r=-12),
    'kneel': dict(lean=22, head=28, ua_l=20, fa_l=30, ua_r=30, fa_r=40, th_l=88, sh_l=-88, th_r=-8, sh_r=-84),
    'sad': dict(lean=28, head=35, ua_l=10, fa_l=10, ua_r=14, fa_r=10, th_l=-4, sh_l=0, th_r=6, sh_r=0),
    'lift': dict(lean=10, head=-10, ua_l=150, fa_l=10, ua_r=150, fa_r=10, th_l=-12, sh_l=0, th_r=12, sh_r=0),
    'carry': dict(lean=6, head=4, ua_l=70, fa_l=40, ua_r=78, fa_r=36, th_l=-8, sh_l=0, th_r=8, sh_r=0),
    'reach_down': dict(lean=60, head=10, ua_l=40, fa_l=0, ua_r=-10, fa_r=0, th_l=95, sh_l=-95, th_r=-20, sh_r=-80),
    'reach_up': dict(lean=-6, head=-25, ua_l=-20, fa_l=10, ua_r=150, fa_r=10, th_l=-6, sh_l=0, th_r=6, sh_r=0),
    'row': dict(lean=10, head=4, ua_l=70, fa_l=30, ua_r=64, fa_r=34, th_l=70, sh_l=-60, th_r=66, sh_r=-60),
    'think': dict(lean=4, head=12, ua_l=-6, fa_l=0, ua_r=30, fa_r=135, th_l=-5, sh_l=0, th_r=5, sh_r=0),
}


def mix(a, b, t):
    return {k: lerp(a[k], b[k], t) for k in a}


def walk(phase, amp=1.0, run=False):
    s = math.sin(phase)
    k = 1.5 if run else 1.0
    return dict(lean=(12 if run else 3) * amp, head=0,
                ua_l=-28 * s * amp * k, fa_l=25 + 15 * k, ua_r=28 * s * amp * k, fa_r=25 + 15 * k,
                th_l=26 * s * amp * k, sh_l=-(8 + 30 * max(0, -s)) * amp * k,
                th_r=-26 * s * amp * k, sh_r=-(8 + 30 * max(0, s)) * amp * k)


def rowing(phase):
    s = math.sin(phase)
    p = dict(POSES['row'])
    p.update(lean=10 + 14 * s, ua_l=70 - 20 * s, ua_r=64 - 20 * s, fa_l=30 + 25 * s, fa_r=34 + 25 * s)
    return p


@dataclass
class Style:
    color: int = WHITE
    width: float = 17          # grosor del trazo (a escala 1)
    head: float = 1.0          # multiplicador del tamaño de cabeza
    outline: int | None = None  # contorno oscuro (estilo toon de rise.of.within)
    glow: float = 0.0          # 0..1 brillo
    blur: float = 0.0          # desenfoque de profundidad
    alpha: float = 1.0
    back_shade: float = 0.82   # extremidades de atrás un poco más oscuras
    scarf: int | None = None   # bufanda/acento de color en el cuello
    dress: int | None = None   # vestido (personaje femenino)
    pigtails: bool = False
    extra: dict = field(default_factory=dict)


def joints(pose, s=1.0, facing=1):
    f = facing
    P = {k: v * f for k, v in pose.items()}
    hip = (0.0, 0.0)
    tv = d(180 - P['lean'])
    neck = (hip[0] + tv[0] * SEG['torso'] * s, hip[1] + tv[1] * SEG['torso'] * s)
    hv = d(180 - P['lean'] - P['head'])
    head = (neck[0] + hv[0] * (SEG['neck'] + SEG['head']) * s, neck[1] + hv[1] * (SEG['neck'] + SEG['head']) * s)
    sh = (hip[0] + tv[0] * SEG['torso'] * 0.92 * s, hip[1] + tv[1] * SEG['torso'] * 0.92 * s)
    J = dict(hip=hip, neck=neck, head=head, shoulder=sh)
    for side in ('l', 'r'):
        ua, fa = P['ua_' + side], P['fa_' + side]
        e = d(ua)
        elbow = (sh[0] + e[0] * SEG['uarm'] * s, sh[1] + e[1] * SEG['uarm'] * s)
        h = d(ua + fa)
        hand = (elbow[0] + h[0] * SEG['farm'] * s, elbow[1] + h[1] * SEG['farm'] * s)
        th, shn = P['th_' + side], P['sh_' + side]
        k = d(th)
        knee = (hip[0] + k[0] * SEG['thigh'] * s, hip[1] + k[1] * SEG['thigh'] * s)
        fv = d(th + shn)
        foot = (knee[0] + fv[0] * SEG['shin'] * s, knee[1] + fv[1] * SEG['shin'] * s)
        J.update({'elbow_' + side: elbow, 'hand_' + side: hand, 'knee_' + side: knee, 'foot_' + side: foot})
    return J


def stickman(c, x, y, pose, s=1.0, style: Style | None = None, facing=1, anchor='ground', rot=0.0,
             label=None, label_color=None, label_size=None):
    """Dibuja un stickman y devuelve sus articulaciones en coordenadas del lienzo.

    anchor: 'ground' -> (x,y) = punto entre los pies en el suelo
            'hip'    -> (x,y) = cadera
            'hands'  -> (x,y) = punto medio de las manos (colgado de una barra)
    rot: rota todo el cuerpo (grados) alrededor del ancla (caídas, balanceo).
    """
    st = style or Style()
    J = joints(pose, s, facing)
    if anchor == 'ground':
        foot_y = max(J['foot_l'][1], J['foot_r'][1])
        ox, oy = x - J['hip'][0], y - foot_y
    elif anchor == 'hands':
        hx = (J['hand_l'][0] + J['hand_r'][0]) / 2
        hy = (J['hand_l'][1] + J['hand_r'][1]) / 2
        ox, oy = x - hx, y - hy
    else:
        ox, oy = x, y
    if rot:
        cr, sr = math.cos(math.radians(rot)), math.sin(math.radians(rot))
        J = {k: ((v[0] + ox - x) * cr - (v[1] + oy - y) * sr + x,
                 (v[0] + ox - x) * sr + (v[1] + oy - y) * cr + y) for k, v in J.items()}
    else:
        J = {k: (v[0] + ox, v[1] + oy) for k, v in J.items()}

    w = st.width * s
    hr = SEG['head'] * s * st.head
    layer = st.blur > 0.05 or st.alpha < 0.999
    if layer:
        p = skia.Paint()
        if st.blur > 0.05:
            p.setImageFilter(skia.ImageFilters.Blur(st.blur, st.blur))
        p.setAlphaf(st.alpha)
        # capa solo del tamaño de la figura (mucho más rápido que pantalla completa)
        m = hr * 2 + w * 2 + st.blur * 3 + 20
        xs = [v[0] for v in J.values()]
        ys = [v[1] for v in J.values()]
        c.saveLayer(skia.Rect(min(xs) - m, min(ys) - m, max(xs) + m, max(ys) + m), p)

    def segs(side):
        return [(J['shoulder'], J['elbow_' + side]), (J['elbow_' + side], J['hand_' + side]),
                (J['hip'], J['knee_' + side]), (J['knee_' + side], J['foot_' + side])]

    back_col = rgba(skia.ColorGetR(st.color) * st.back_shade, skia.ColorGetG(st.color) * st.back_shade,
                    skia.ColorGetB(st.color) * st.back_shade)
    order = [('l', back_col), ('torso', st.color), ('r', st.color)]

    def draw_body(paint_for, head_paint, extra_w=0.0):
        for part, col in order:
            p = paint_for(col, w + extra_w)
            if part == 'torso':
                c.drawLine(*J['hip'], *J['neck'], p)
                if st.dress is not None:
                    pass
            else:
                for a, b in segs(part):
                    c.drawLine(*a, *b, p)
        c.drawCircle(*J['head'], hr + extra_w / 2, head_paint)

    if st.glow > 0:
        g = rgba(skia.ColorGetR(st.color), skia.ColorGetG(st.color), skia.ColorGetB(st.color), 150 * st.glow)
        draw_body(lambda col, ww: stroke(g, ww * 1.6, blur=14 * s + 4), fill(g, 14 * s + 4), 0)
    if st.outline is not None:
        draw_body(lambda col, ww: stroke(st.outline, ww), fill(st.outline), extra_w=w * 0.55)
    draw_body(lambda col, ww: stroke(col, ww), fill(st.color))

    if st.dress is not None:
        hip, nk = J['hip'], J['neck']
        mx, my = lerp(nk[0], hip[0], 0.25), lerp(nk[1], hip[1], 0.25)
        tvx, tvy = hip[0] - nk[0], hip[1] - nk[1]
        n = math.hypot(tvx, tvy) or 1
        px, py = -tvy / n, tvx / n
        path = skia.Path()
        path.moveTo(mx + px * w * 0.6, my + py * w * 0.6)
        path.lineTo(mx - px * w * 0.6, my - py * w * 0.6)
        path.lineTo(hip[0] + tvx * 0.25 - px * w * 1.9, hip[1] + tvy * 0.25 - py * w * 1.9)
        path.lineTo(hip[0] + tvx * 0.25 + px * w * 1.9, hip[1] + tvy * 0.25 + py * w * 1.9)
        path.close()
        if st.outline is not None:
            c.drawPath(path, stroke(st.outline, w * 0.5))
        c.drawPath(path, fill(st.dress))
    if st.scarf is not None:
        nk, hip = J['neck'], J['hip']
        c.drawLine(*nk, lerp(nk[0], hip[0], 0.3), lerp(nk[1], hip[1], 0.3), stroke(st.scarf, w * 1.25))
    if st.pigtails:
        hx, hy = J['head']
        for sx in (-1, 1):
            c.drawLine(hx + sx * hr * 0.8, hy - hr * 0.3, hx + sx * hr * 1.6, hy + hr * 0.4,
                       stroke(st.outline if st.outline is not None else st.color, w * 0.9))
            c.drawLine(hx + sx * hr * 0.8, hy - hr * 0.3, hx + sx * hr * 1.6, hy + hr * 0.4,
                       stroke(st.color if st.outline is None else hexc('#3a3a42'), w * 0.6))
    if layer:
        c.restore()
    if label:
        hx, hy = J['head']
        text(c, label, hx, hy - hr - 16 * s, label_size or 20 * max(0.8, s), label_color or st.color, 0.2)
    J['head_r'] = hr
    return J


# ---------------------------------------------------------------- render


class Camera:
    def __init__(self, c):
        self.c = c

    def __call__(self, zoom=1.0, cx=W / 2, cy=H / 2, dx=0.0, dy=0.0):
        self.c.translate(W / 2 + dx, H / 2 + dy)
        self.c.scale(zoom, zoom)
        self.c.translate(-cx, -cy)


def render(scene, duration, out, fps=30, audio=None, audio_start=0.0, grain=True, crf=18, preset='medium'):
    """Renderiza scene(c, t, frame) a MP4 vertical 1080x1920."""
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{W}x{H}',
           '-r', str(fps), '-i', '-']
    if audio:
        cmd += ['-ss', str(audio_start), '-i', audio]
    cmd += ['-t', str(duration), '-c:v', 'libx264', '-preset', preset, '-pix_fmt', 'yuv420p', '-crf', str(crf),
            '-movflags', '+faststart']
    if audio:
        cmd += ['-c:a', 'aac', '-b:a', '192k',
                '-af', f'afade=t=in:d=0.3,afade=t=out:st={max(0, duration - 0.8)}:d=0.8', '-shortest']
    cmd += [out]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    info = skia.ImageInfo.Make(W, H, skia.kBGRA_8888_ColorType, skia.kPremul_AlphaType)
    surf = skia.Surface.MakeRaster(info)
    g = Grain() if grain else None
    n = int(round(duration * fps))
    for f in range(n):
        t = f / fps
        c = surf.getCanvas()
        c.save()
        c.clear(DARK)
        scene(c, t, f)
        c.restore()
        if g:
            g.draw(c, f)
        ff.stdin.write(surf.makeImageSnapshot().tobytes())
    ff.stdin.close()
    if ff.wait() != 0:
        raise RuntimeError('ffmpeg falló')
