"""Escenas de prueba: una por cada estilo de los videos de referencia."""
from __future__ import annotations

import math
import random

import skia

from engine import (GOLD, H, POSES, RED, W, WHITE, Camera, Style, blurred, box3d, clipped, ease,
                    ease_out, fill, glow_spot, hexc, lerp, mix, prog, rain, rgba, rowing, speech_box,
                    spotlight, stickman, stroke, text, typewriter, vgradient, vignette, walk, watermark)

# ============================================================ 1. AULA (drleonkessel 01)


def grade_paper(c, x, y, letter, s=1.0, tilt=0.0, label=None):
    c.save()
    c.translate(x, y)
    c.rotate(tilt)
    c.drawRect(skia.Rect.MakeXYWH(-26 * s, -34 * s, 52 * s, 68 * s), fill(rgba(238, 238, 238)))
    for i in range(4):
        c.drawLine(-16 * s, (6 + i * 7) * s, 16 * s, (6 + i * 7) * s, stroke(rgba(150, 150, 150), 2 * s))
    c.drawCircle(0, -14 * s, 13 * s, stroke(RED, 3 * s))
    text(c, letter, 0, -6 * s, 20 * s, RED, 0.0)
    c.restore()
    if label:
        text(c, label, x, y + 58 * s, 16 * s, rgba(220, 220, 220), 0.15)


def scene_aula(c, t, f):
    cam = Camera(c)
    vgradient(c, skia.Rect(0, 0, W, H), hexc('#1b1b20'), hexc('#0c0c0f'))
    c.save()
    cam(zoom=lerp(1.0, 1.1, ease(t / 5)), cy=H * 0.52)
    # pared: ventana + reloj (desenfocados)
    with blurred(c, 6):
        c.drawRect(skia.Rect.MakeXYWH(40, 520, 150, 220), fill(hexc('#1c2a44')))
        c.drawLine(115, 520, 115, 740, stroke(hexc('#0f0f14'), 8))
        c.drawLine(40, 630, 190, 630, stroke(hexc('#0f0f14'), 8))
        c.drawCircle(820, 560, 34, fill(hexc('#3a3a40')))
        c.drawCircle(820, 560, 26, fill(hexc('#1d1d22')))
        ang = t * 40
        c.drawLine(820, 560, 820 + 18 * math.sin(math.radians(ang)), 560 - 18 * math.cos(math.radians(ang)),
                   stroke(RED, 3))
    # fila de atrás (vista frontal, desenfocada)
    front_sit = dict(lean=0, head=0, ua_l=-22, fa_l=42, ua_r=22, fa_r=-42, th_l=-5, sh_l=0, th_r=5, sh_r=0)
    with blurred(c, 5):
        for x in (150, 410, 670, 930):
            stickman(c, x, 960, front_sit, 0.62, Style(color=rgba(140, 140, 146)), anchor='hip')
            box3d(c, x - 85, 935, 170, 120, 22, 0.1, hexc('#26262b'), hexc('#3a3a40'))
    # fila del frente: DISCIPLINE, EGO, TALENT
    desk_y = 1320
    for x, name, grade, kind in [(200, 'DISCIPLINE', 'A', 'write'), (540, 'EGO', 'C', 'relax'),
                                 (880, 'TALENT', 'A-', 'sleep')]:
        st = Style(glow=0.35)
        if kind == 'write':
            p = dict(front_sit, head=10 + 3 * math.sin(t * 3))
            p['fa_r'] = -42 + 14 * math.sin(t * 14)
            J = stickman(c, x, desk_y - 40, p, 1.5, st, anchor='hip')
        elif kind == 'relax':
            p = dict(front_sit, lean=-4, head=-8, ua_l=-150, fa_l=-100, ua_r=150, fa_r=100)
            J = stickman(c, x, desk_y - 40 + 4 * math.sin(t * 2), p, 1.5, st, anchor='hip')
        else:
            J = {'head_r': 31 * 1.5}
        box3d(c, x - 140, desk_y, 280, 330, 50, 0.12, hexc('#2a2a2f'), hexc('#47474e'))
        c.drawRect(skia.Rect.MakeXYWH(x - 45, desk_y - 30, 90, 14), fill(rgba(235, 235, 235)))
        if kind == 'sleep':  # brazos cruzados sobre el escritorio, cabeza apoyada
            yb = desk_y - 18 + 3 * math.sin(t * 2)
            c.drawLine(x - 80, yb, x + 80, yb, stroke(rgba(245, 245, 245, 90), 46, blur=14))
            c.drawLine(x - 80, yb, x + 80, yb, stroke(WHITE, 24))
            c.drawCircle(x, yb - J['head_r'] * 0.9, J['head_r'], fill(WHITE))
            head_top = yb - J['head_r'] * 1.9
        else:
            head_top = J['head'][1] - J['head_r']
        bob = 6 * math.sin(t * 2 + x)
        grade_paper(c, x, head_top - 110 + bob, grade, 1.2, -6 if kind == 'sleep' else 0, name)
        if kind == 'sleep':
            for k in range(3):
                ph = (t * 0.7 + k / 3) % 1
                text(c, 'z' if k % 2 else 'Z', x + 70 + ph * 40, head_top - ph * 90, 26 + k * 4,
                     rgba(230, 230, 230, 255 * (1 - ph)), 0)
    c.restore()
    text(c, typewriter('SAME CLASS. SAME TEST.', t, 0.3, 16), W / 2, 300, 40, WHITE, 0.2)
    vignette(c, 210)
    watermark(c, y=H * 0.92)


# ============================================================ 2. PODIO (drleonkessel 03)


def crowd(c, t, y0, y1, color, seed=1, wave=True):
    rnd = random.Random(seed)
    row, sp = 0, 96
    y = y0
    while y < y1:
        off = (row % 2) * sp / 2
        x = -40 + off
        c.drawRect(skia.Rect(0, y + 8, W, y + 22), fill(hexc('#14161c')))
        while x < W + 40:
            ph = rnd.uniform(0, 6.28)
            up = 0.5 + 0.5 * math.sin(t * 7 + ph) if wave else 0
            p = mix(POSES['stand'], POSES['arms_up'], up if rnd.random() < 0.7 else 0.1)
            stickman(c, x + rnd.uniform(-8, 8), y, p, 0.5, Style(color=color, width=14, back_shade=0.85))
            x += sp
        y += 88
        row += 1


def trophy(c, x, y, s=1.0):
    p = skia.Path()
    p.moveTo(x - 26 * s, y - 34 * s)
    p.lineTo(x + 26 * s, y - 34 * s)
    p.quadTo(x + 24 * s, y + 4 * s, x, y + 8 * s)
    p.quadTo(x - 24 * s, y + 4 * s, x - 26 * s, y - 34 * s)
    glow_spot(c, x, y - 10 * s, 80 * s, GOLD, 90)
    c.drawPath(p, fill(GOLD))
    c.drawRect(skia.Rect.MakeXYWH(x - 5 * s, y + 6 * s, 10 * s, 14 * s), fill(GOLD))
    c.drawRect(skia.Rect.MakeXYWH(x - 16 * s, y + 18 * s, 32 * s, 8 * s), fill(GOLD))


def scene_podio(c, t, f):
    vgradient(c, skia.Rect(0, 0, W, H), hexc('#1a1e28'), hexc('#0b0c10'))
    with blurred(c, 3.5):
        crowd(c, t, 160, 1750, hexc('#3c4252'))
    # BRO en la multitud
    stickman(c, 300, 690, mix(POSES['stand'], POSES['arms_up'], 0.5 + 0.5 * math.sin(t * 5)), 0.5,
             Style(glow=0.6), label='BRO', label_size=18)
    rnd = random.Random(int(t * 6))
    for _ in range(2):  # flashes de cámara
        x, y = rnd.uniform(60, 1020), rnd.uniform(150, 1100)
        glow_spot(c, x, y, 50, WHITE, 160)
    # podio + ganador
    box3d(c, 600, 1520, 480, 420, 50, 0.05, hexc('#25262c'), hexc('#3d3e46'))
    text(c, '1', 840, 1700, 110, rgba(90, 92, 100), 0)
    k = ease_out(prog(t, 0.6, 1.8))
    J = stickman(c, 850, 1520, mix(POSES['stand'], POSES['trophy'], k), 1.75, Style(glow=0.5))
    trophy(c, *J['hand_r'], 1.0)
    text(c, typewriter('THE CONGRATULATIONS', t, 0.2, 20), W / 2, 210, 34, WHITE, 0.2)
    vignette(c, 190)
    watermark(c)


# ============================================================ 3. TRES FOCOS (drleonkessel 06)


def stack(c, x, floor, n, w=60, h=16, gap=6, alpha=255):
    for i in range(int(n)):
        c.drawRect(skia.Rect.MakeXYWH(x, floor - (i + 1) * (h + gap), w, h), fill(rgba(225, 225, 230, alpha)))


def flame(c, x, y, t, k=1.0):
    if k <= 0.02:
        return
    for i, (col, r) in enumerate(((hexc('#ff4a1c'), 26), (hexc('#ffb02e'), 15))):
        fl = r * k * (1 + 0.18 * math.sin(t * 22 + i * 2))
        p = skia.Path()
        p.moveTo(x - fl * 0.7, y)
        p.quadTo(x - fl * 0.6, y - fl * 1.6, x + 3 * math.sin(t * 15), y - fl * 2.4)
        p.quadTo(x + fl * 0.6, y - fl * 1.6, x + fl * 0.7, y)
        p.close()
        glow_spot(c, x, y - fl, fl * 3, col, 100 * k)
        c.drawPath(p, fill(col))


def scene_focos(c, t, f):
    floor = 1180
    vgradient(c, skia.Rect(0, 0, W, H), hexc('#141416'), hexc('#09090b'))
    xs = (220, 540, 860)
    beam = ease(prog(t, 2.5, 4.5))
    for i, x in enumerate(xs):
        a = 70 if i < 2 else 70 + 110 * beam
        spotlight(c, x, x, 0, floor + 40, 90, 300, rgba(235, 235, 240), a)
    if beam > 0:
        spotlight(c, 860, 860, 0, floor, 22, 60, WHITE, 200 * beam, 10)
    c.drawRect(skia.Rect(0, floor, W, H), fill(hexc('#121214')))

    def actors(cc):
        # TALENT: parado, cada vez más quieto
        stickman(cc, xs[0] + 30, floor, mix(POSES['stand'], POSES['sad'], ease(prog(t, 2, 4))), 1.0, Style(glow=0.4))
        stack(cc, xs[0] - 90, floor, 4, alpha=200)
        # MOTIVATION: salta con llama, se apaga y se sienta
        k = 1 - ease(prog(t, 1.8, 3.2))
        jump = abs(math.sin(t * 6)) * 40 * k
        p = mix(POSES['kneel'], POSES['arms_up'], k)
        J = stickman(cc, xs[1] + 30, floor - jump, p, 1.0, Style(glow=0.4))
        flame(cc, J['head'][0], J['head'][1] - J['head_r'], t, k)
        stack(cc, xs[1] - 90, floor, 3 + 2 * k, alpha=200)
        # DISCIPLINE: apila bloques todo el tiempo
        n = 3 + int(t / 0.45)
        cyc = (t / 0.45) % 1
        p = mix(POSES['carry'], POSES['lift'], ease(cyc))
        stickman(cc, xs[2] - 10, floor, p, 1.0, Style(glow=0.5 + 0.4 * beam))
        stack(cc, xs[2] + 40, floor, n, 60)

    actors(c)
    # reflejo en el piso
    c.save()
    c.translate(0, floor * 2)
    c.scale(1, -1)
    with blurred(c, 4, 0.22):
        actors(c)
    c.restore()
    vgradient(c, skia.Rect(0, floor, W, floor + 260), rgba(0, 0, 0, 0), rgba(9, 9, 11, 255))
    for x, name in zip(xs, ('TALENT', 'MOTIVATION', 'DISCIPLINE')):
        col = WHITE if name == 'DISCIPLINE' else rgba(200, 200, 205)
        text(c, name, x, floor + 50, 24, col, 0.15)
    vignette(c, 170)
    watermark(c)


# ============================================================ 4. EL VACÍO (drleonkessel 05)


def scene_vacio(c, t, f):
    bar_y = 560
    vgradient(c, skia.Rect(0, 0, W, H), hexc('#16161a'), hexc('#0a0a0c'))
    with blurred(c, 5):  # estructura de fondo (truss)
        for x in range(60, W, 240):
            c.drawLine(x, 0, x, H, stroke(rgba(60, 60, 66), 6))
            for y in range(0, H, 160):
                c.drawLine(x, y, x + 240, y + 160, stroke(rgba(45, 45, 50), 3))
        spotlight(c, 300, 260, 0, 1500, 50, 320, rgba(230, 230, 235), 60)
        spotlight(c, 820, 860, 0, 1500, 50, 300, rgba(230, 230, 235), 45)
    c.drawLine(-20, bar_y - 80, W + 20, bar_y - 80, stroke(rgba(110, 110, 118), 5))
    c.drawLine(-20, bar_y, W + 20, bar_y, stroke(rgba(170, 170, 178), 7))
    for x in range(20, W, 70):
        glow_spot(c, x + 10, bar_y + 14, 14, WHITE, 150)
        c.drawCircle(x + 10, bar_y + 14, 4.5, fill(WHITE))
    # OBSESSION: avanza mano a mano
    ox = 110 + t * 70
    ph = t * 5
    p = dict(POSES['hang'])
    p['ua_l'] = 172 + 18 * math.sin(ph)
    p['ua_r'] = -172 + 18 * math.sin(ph)
    p['th_l'] = 10 + 20 * math.sin(ph)
    p['th_r'] = -6 - 20 * math.sin(ph)
    stickman(c, ox, bar_y + 6, p, 1.0, Style(glow=0.45, scarf=RED), anchor='hands', rot=8 * math.sin(ph),
             label=None)
    text(c, 'OBSESSION', ox, bar_y - 22, 18, WHITE, 0.15)
    # MOTIVATION: colgado, oscila
    mx = 700
    stickman(c, mx, bar_y + 6, POSES['hang'], 0.9, Style(color=rgba(190, 190, 195), blur=1.5),
             anchor='hands', rot=10 * math.sin(t * 2.4))
    text(c, 'MOTIVATION', mx, bar_y - 22, 16, rgba(190, 190, 195), 0.15)
    # TALENT: se suelta y cae
    tx = 940
    fall = prog(t, 1.6, 4.0)
    if fall <= 0:
        stickman(c, tx, bar_y + 6, POSES['hang'], 0.9, Style(color=rgba(190, 190, 195)), anchor='hands',
                 rot=6 * math.sin(t * 3))
        text(c, 'TALENT', tx, bar_y - 22, 16, rgba(190, 190, 195), 0.15)
    else:
        y = bar_y + 6 + 1500 * fall ** 2
        stickman(c, tx + 60 * fall, y, mix(POSES['hang'], POSES['arms_up'], fall), 0.9,
                 Style(color=rgba(190, 190, 195), blur=2 + 10 * fall, alpha=1 - 0.6 * fall), anchor='hands',
                 rot=200 * fall)
    text(c, typewriter('CROSS THE VOID', t, 0.2, 16), W / 2, 230, 40, WHITE, 0.2)
    text(c, typewriter("DON'T LET GO.", t, 2.2, 14), W / 2, 290, 40, RED, 0.2)
    vignette(c, 200)
    watermark(c)


# ============================================================ 5. ESCALERAS + LLUVIA (rise.of.within 01)

TOON = dict(outline=hexc('#15161c'), width=22, head=1.35, back_shade=0.88)


def stairs_geo(i):
    """Escalón i: esquina frontal-izquierda (x, y), ancho y alto."""
    return 500 + i * 105, 1560 - i * 140, 700, 140


def scene_escaleras(c, t, f):
    floor = 1700
    vgradient(c, skia.Rect(0, 0, W, H), hexc('#0b0d14'), hexc('#05060a'))
    glow_spot(c, 420, 140, 420, hexc('#5a2a14'), 60)
    vgradient(c, skia.Rect(0, 1480, W, H), hexc('#0b1020'), hexc('#0e1428'))
    # escalones (de atrás hacia adelante)
    for i in reversed(range(9)):
        x, y, w, h = stairs_geo(i)
        dim = max(0.25, 1 - i * 0.1)
        box3d(c, x, y, w, h, 60, 0.0, rgba(46 * dim, 46 * dim, 52 * dim), rgba(78 * dim, 78 * dim, 86 * dim),
              side=rgba(28 * dim, 28 * dim, 34 * dim), side_dir=-1)
        c.drawLine(x + 6, y + 4, x + w, y + 4, stroke(rgba(255, 225, 180, 120 * dim), 26, blur=14))
        c.drawLine(x + 6, y + 4, x + w, y + 4, stroke(rgba(255, 238, 205, 235 * dim), 5))
    # cola de gente gris (perspectiva)
    for k in reversed(range(16)):
        u = k / 15
        x = lerp(150, -60, u) + 26 * math.sin(k * 1.7)
        y = lerp(floor + 20, 1120, u)
        s = lerp(1.0, 0.4, u)
        stickman(c, x + (t * 22 * s) % 26, y, walk(t * 6 + k, 0.6), s,
                 Style(color=hexc('#4d5466'), **{**TOON, 'outline': hexc('#0c0e14')}, blur=lerp(0.6, 3.5, u)))
    # BRO sube el escalón y luego ayuda a YOU
    st = Style(color=rgba(240, 240, 238), **TOON)
    sx, sy, _, _ = stairs_geo(0)
    top_x, top_y = sx + 110, sy - 28
    up = ease(prog(t, 0.3, 1.7))
    if up < 1:
        bx = lerp(260, top_x + 40, up)
        by = lerp(floor, top_y, up) - math.sin(up * math.pi) * 70
        stickman(c, bx, by, walk(t * 7), 1.1, st, label='BRO', label_color=GOLD, label_size=26)
    else:
        rk = ease(prog(t, 1.9, 2.7))
        stickman(c, top_x + 40 - 10 * rk, top_y, mix(POSES['stand'], POSES['reach_down'], rk), 1.1, st, facing=-1,
                 label='BRO', label_color=GOLD, label_size=26)
    yk = ease(prog(t, 2.3, 3.1))
    stickman(c, 330, floor, mix(POSES['stand'], POSES['reach_up'], yk), 1.1, st, label='YOU',
             label_color=GOLD, label_size=26)
    rain(c, t, skia.Rect(0, 0, W, H), 170, color=rgba(200, 205, 220, 55 + 40 * prog(t, 1, 3)))
    text(c, 'NO ONE BET ON US.', W / 2, 230, 34, WHITE, 0.25)
    vignette(c, 200)
    watermark(c, y=H * 0.93)


# ============================================================ 6-7. PANTALLA DIVIDIDA (rise.of.within 03/04)

PANEL_H = 760
PANELS = ((130, 'EACH ALONE', RED), (1010, 'TOGETHER', GOLD))


def panel(c, top, title, color, t, draw):
    text(c, title, W / 2, top + 10, 30, WHITE, 0.25)
    rect = skia.Rect(0, top + 40, W, top + 40 + PANEL_H)
    with clipped(c, rect):
        c.drawRect(rect, fill(hexc('#0b0b0e')))
        c.save()
        c.translate(0, top + 40)
        spotlight(c, W / 2, W / 2, -40, 600, 120, 1000, color, 110, 30)
        draw(c, t)
        c.restore()


def hill_y(x):
    if x < 380:
        return 560
    if x > 900:
        return 230
    u = (x - 380) / 520
    return 560 - 330 * ease(u)


def hill(c, color):
    p = skia.Path()
    p.moveTo(-10, 560)
    for x in range(0, 1100, 20):
        p.lineTo(x, hill_y(x))
    p.lineTo(1100, 900)
    p.lineTo(-10, 900)
    p.close()
    c.drawPath(p, fill(hexc('#121216')))
    line = skia.Path()
    line.moveTo(-10, 560)
    for x in range(0, 1100, 20):
        line.lineTo(x, hill_y(x))
    c.drawPath(line, stroke(color, 3))


def house(c, x, y, color, lit=True):
    c.drawRect(skia.Rect.MakeXYWH(x, y - 90, 130, 90), fill(hexc('#2a2a30')))
    roof = skia.Path()
    roof.moveTo(x - 15, y - 88)
    roof.lineTo(x + 65, y - 140)
    roof.lineTo(x + 145, y - 88)
    roof.close()
    c.drawPath(roof, fill(color))
    for wx in (x + 18, x + 82):
        c.drawRect(skia.Rect.MakeXYWH(wx, y - 70, 30, 26), fill(GOLD if lit else hexc('#444444')))
    c.drawRect(skia.Rect.MakeXYWH(x + 52, y - 46, 26, 46), fill(hexc('#111111')))


def rock(c, x, y, r, color, spin):
    c.drawCircle(x, y, r, fill(color))
    c.save()
    c.translate(x, y)
    c.rotate(spin)
    for a, l in ((20, 0.5), (140, 0.4), (250, 0.55)):
        ra = math.radians(a)
        c.drawLine(r * 0.2 * math.cos(ra), r * 0.2 * math.sin(ra), r * l * math.cos(ra + 0.4),
                   r * l * math.sin(ra + 0.4), stroke(rgba(0, 0, 0, 70), 4))
    text(c, 'LIFE', 0, 10, r * 0.38, rgba(0, 0, 0, 90), 0.1)
    c.restore()


TOON2 = dict(outline=hexc('#17171c'), width=15, head=1.25)


def scene_roca(c, t, f):
    def alone(cc, tt):
        hill(cc, RED)
        house(cc, 40, 560, hexc('#a23a32'))
        stickman(cc, 210, 560, POSES['stand'], 0.8, Style(color=WHITE, dress=RED, pigtails=True, **TOON2))
        # empuja solo: sube un poco y resbala
        u = 0.32 + 0.12 * math.sin(tt * 1.4) - 0.08 * prog(tt, 3, 5)
        rx = lerp(380, 900, u)
        r = 72
        ry = hill_y(rx) - r
        rock(cc, rx, ry, r, hexc('#b86a5e'), -rx * 0.8)
        px = rx - r - 40
        stickman(cc, px, hill_y(px), POSES['push'], 0.8, Style(color=WHITE, **TOON2))
        speech_box(cc, typewriter('HELP ME!', tt, 1.0, 12), 200, 360)

    def together(cc, tt):
        hill(cc, GOLD)
        house(cc, 40, 560, hexc('#8a6a3a'))
        u = 0.15 + 0.6 * ease(tt / 5)
        rx = lerp(380, 900, u)
        r = 72
        ry = hill_y(rx) - r
        rock(cc, rx, ry, r, hexc('#d8c08e'), -rx * 0.8)
        for k, st in enumerate((Style(color=WHITE, **TOON2), Style(color=WHITE, dress=RED, pigtails=True, **TOON2))):
            px = rx - r - 40 - k * 60
            stickman(cc, px, hill_y(px), walk(tt * 4, 0.3) if False else POSES['push'], 0.8, st)
        speech_box(cc, typewriter('I GOT YOU.', tt, 1.6, 12), rx - 160, ry - 120)

    for (top, title, color), fn in zip(PANELS, (alone, together)):
        panel(c, top, title, color, t, fn)
    watermark(c, y=H - 60)


def boat(c, x, y, color, people, tt, row_her):
    p = skia.Path()
    p.moveTo(x - 190, y - 40)
    p.lineTo(x + 190, y - 40)
    p.quadTo(x + 160, y + 20, x + 110, y + 26)
    p.lineTo(x - 120, y + 26)
    p.quadTo(x - 170, y + 20, x - 190, y - 40)
    p.close()
    # gente sentada (antes del casco para que el casco tape las piernas)
    her = Style(color=WHITE, dress=RED, pigtails=True, **TOON2)
    him = Style(color=WHITE, **TOON2)
    Jh = stickman(c, x + 40, y - 20, rowing(tt * 3), 0.7, him, anchor='ground')
    Js = stickman(c, x - 70, y - 20, rowing(tt * 3 + 0.3) if row_her else POSES['sit'], 0.7, her)
    c.drawPath(p, fill(color))
    c.drawLine(x - 185, y - 38, x + 185, y - 38, stroke(rgba(255, 255, 255, 60), 4))
    for J, active in ((Jh, True), (Js, row_her)):
        if not active:
            continue
        hx, hy = J['hand_r']
        a = math.radians(30 * math.sin(tt * 3))
        c.drawLine(hx, hy, hx - 170 * math.cos(a), hy + 90 + 40 * math.sin(a), stroke(hexc('#c98a52'), 7))


def sign(c, x, y, s):
    c.drawLine(x, y, x, y - 120, stroke(hexc('#555555'), 5))
    font_w = len(s) * 15 + 30
    c.drawRect(skia.Rect.MakeXYWH(x - font_w / 2, y - 160, font_w, 40), fill(hexc('#2a2622')))
    text(c, s, x, y - 132, 20, GOLD, 0.15)
    glow_spot(c, x, y - 168, 26, GOLD, 180)


def water(c, t, color, rough=1.0):
    p = skia.Path()
    p.moveTo(-10, 560)
    for x in range(0, 1100, 15):
        p.lineTo(x, 560 + rough * 8 * math.sin(x / 60 + t * 2))
    p.lineTo(1100, 900)
    p.lineTo(-10, 900)
    p.close()
    c.drawPath(p, fill(hexc('#121318')))
    line = skia.Path()
    line.moveTo(-10, 560)
    for x in range(0, 1100, 15):
        line.lineTo(x, 560 + rough * 8 * math.sin(x / 60 + t * 2))
    c.drawPath(line, stroke(color, 3))


def scene_bote(c, t, f):
    def rode(cc, tt):
        water(cc, tt, RED, 2.2)
        for i, s in enumerate(('FIRST JOB', 'DEBT FREE', 'OWN HOUSE')):
            sign(cc, 1100 + i * 600 - tt * 90, 560, s)
        boat(cc, 460, 560 + 10 * math.sin(tt * 2.6), hexc('#8a4a36'), 2, tt, False)
        rain(cc, tt, skia.Rect(0, 0, W, PANEL_H), 90, color=rgba(220, 200, 200, 50), length=40, speed=1800)
        speech_box(cc, typewriter('THEN ROW FASTER.', tt, 1.0, 14), 640, 300)

    def rowed(cc, tt):
        water(cc, tt, GOLD, 0.8)
        for i, s in enumerate(('FIRST JOB', 'DEBT FREE', 'OWN HOUSE')):
            sign(cc, 900 + i * 520 - tt * 200, 560, s)
        boat(cc, 460, 560 + 6 * math.sin(tt * 2.6), hexc('#a8784a'), 2, tt, True)
        speech_box(cc, typewriter('YOU CAN\nCOUNT ON ME.', tt, 1.4, 14), 640, 300)

    panel(c, 130, 'SHE RODE ALONG', RED, t, rode)
    panel(c, 1010, 'SHE ROWED ALONG', GOLD, t, rowed)
    watermark(c, y=H - 60)


SCENES = [
    ('01_aula', 'Aula · drleonkessel', scene_aula, 5.0),
    ('02_podio', 'Podio + multitud · drleonkessel', scene_podio, 5.0),
    ('03_focos', 'Tres focos · drleonkessel', scene_focos, 5.0),
    ('04_vacio', 'El vacío · drleonkessel', scene_vacio, 5.0),
    ('05_escaleras', 'Escaleras + lluvia · rise.of.within', scene_escaleras, 5.0),
    ('06_roca', 'Pantalla dividida (roca) · rise.of.within', scene_roca, 5.0),
    ('07_bote', 'Pantalla dividida (bote) · rise.of.within', scene_bote, 5.0),
]
