"""Gigachad movie, remade with code.

Every frame is drawn with Pillow and piped to ffmpeg.
Villains are goofy robots. Hits make them faint (stars, no blood).

Run:  python3 make_movie.py [out.mp4] [--preview]
"""
import math
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H, FPS = 640, 736, 25
DUR = 289.0
SR = 22050
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

SKIN = (178, 178, 178)
HAIR = (40, 40, 40)
JEANS = (30, 30, 38)
ROBO = (120, 140, 170)

_fonts = {}
_grads = {}


# ---------- helpers ----------
def font(sz):
    if sz not in _fonts:
        _fonts[sz] = ImageFont.truetype(FONT, sz)
    return _fonts[sz]


def rnd(i):
    return (math.sin(i * 12.9898) * 43758.5453) % 1


def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def lerp(a, b, k):
    return a + (b - a) * k


def ease(k):
    k = clamp(k)
    return k * k * (3 - 2 * k)


def mix(c1, c2, k):
    return tuple(int(lerp(a, b, k)) for a, b in zip(c1, c2))


def grad(top, bot):
    key = (top, bot)
    if key not in _grads:
        a = np.linspace(0, 1, H)[:, None, None]
        g = (np.array(top) * (1 - a) + np.array(bot) * a)
        _grads[key] = Image.fromarray(np.repeat(g, W, 1).astype(np.uint8))
    return _grads[key].copy()


def text(d, x, y, s, sz, fill=(255, 255, 255), stroke=0, sf=(0, 0, 0)):
    d.text((x, y), s, font=font(sz), fill=fill, anchor="mm",
           stroke_width=stroke, stroke_fill=sf)


def circ(d, x, y, r, fill):
    d.ellipse([x - r, y - r, x + r, y + r], fill=fill)


def star(d, x, y, r, fill=(255, 220, 40)):
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    d.polygon(pts, fill=fill)


def dizzy(d, x, y, s, t):
    """Fainting stars circling a head."""
    for i in range(3):
        a = t * 4 + i * 2.09
        star(d, x + math.cos(a) * 20 * s, y + math.sin(a) * 6 * s, 6 * s)


def boom(d, x, y, r, k):
    """Explosion: k goes 0..1."""
    for i, col in enumerate([(255, 90, 20), (255, 160, 30), (255, 230, 120)]):
        rr = r * (1 - i * 0.28) * (0.4 + 0.6 * k)
        circ(d, x, y, rr, col)


def fire(d, x0, w, ybase, h, t, n=40, sz=26, seed=0):
    for i in range(n):
        ph = (t * 1.3 + rnd(i + seed)) % 1
        px = x0 + rnd(i * 3 + seed) * w + math.sin(t * 3 + i) * 6
        py = ybase - ph * h
        r = (1 - ph) * sz + 3
        circ(d, px, py, r, mix((255, 230, 90), (200, 40, 10), ph))


def smoke(d, x, y, r, t, seed=0, col=(90, 90, 95)):
    for i in range(7):
        a = rnd(i + seed) * 6.28
        rr = r * (0.5 + rnd(i * 5 + seed) * 0.5)
        circ(d, x + math.cos(a) * r * 0.7 + math.sin(t + i) * 5,
             y + math.sin(a) * r * 0.4 - t * 4 % 20, rr, col)


def skyline(d, base, t, seed, col=(25, 30, 55), lit=(255, 210, 120), n=9, hmax=380):
    for i in range(n):
        bw = 50 + rnd(i + seed) * 50
        bx = i * (W / n) - 10
        bh = 120 + rnd(i * 7 + seed) * hmax
        d.rectangle([bx, base - bh, bx + bw, base], fill=col)
        for wy in range(int(base - bh + 12), int(base - 10), 22):
            for wx in range(int(bx + 8), int(bx + bw - 8), 16):
                if rnd(wx * 0.37 + wy * 1.1 + seed) > 0.45:
                    d.rectangle([wx, wy, wx + 6, wy + 9], fill=lit)


# ---------- characters ----------
def chad(d, x, y, s, f=1, walk=0.0, la=(10, 10), ra=(-10, 10), pants=JEANS,
         skin=SKIN, hair=HAIR, beard=True, bald=False, mood=0, look=0.0,
         shirt=None, back=False, legs=True):
    """Draw a person. Feet at (x, y). Returns (back hand, front hand).

    la / ra: (shoulder angle from down in degrees, elbow bend). Positive = forward.
    mood: 0 calm, 1 scream, 2 smile, 3 shocked.
    """
    def P(px, py):
        return (x + px * s * f, y + py * s)

    def E(cx, cy, rx, ry, fill):
        a = P(cx, cy)
        d.ellipse([a[0] - rx * s, a[1] - ry * s, a[0] + rx * s, a[1] + ry * s], fill=fill)

    def wd(v):
        return max(1, int(v * s))

    dark = mix(skin, (0, 0, 0), 0.35)
    if legs:
        for side, ph in ((-1, 0), (1, math.pi)):
            sx = side * 11
            kx = sx + math.sin(walk + ph) * 9
            fx = sx + math.sin(walk + ph) * 16
            d.line([P(sx, -82), P(kx, -42), P(fx, -5)], fill=pants, width=wd(18), joint="curve")
            E(fx + 4, -4, 11, 5, (20, 20, 20))
    body = shirt or skin
    d.polygon([P(-33, -150), P(33, -150), P(23, -80), P(-23, -80)], fill=body)
    if shirt is None and not back:
        d.line([P(-26, -126), P(-3, -122)], fill=dark, width=wd(2))
        d.line([P(26, -126), P(3, -122)], fill=dark, width=wd(2))
        d.line([P(0, -120), P(0, -84)], fill=dark, width=wd(2))
        for yy in (-112, -102, -92):
            d.line([P(-12, yy), P(12, yy)], fill=dark, width=wd(1.5))
    if shirt is not None:
        d.rectangle([min(P(-24, -84)[0], P(24, -84)[0]), P(0, -84)[1],
                     max(P(-24, -84)[0], P(24, -84)[0]), P(0, -78)[1]], fill=pants)
    else:
        d.polygon([P(-23, -84), P(23, -84), P(23, -78), P(-23, -78)], fill=(15, 15, 15))
    hands = []
    for sx, (a, b) in ((-30, la), (30, ra)):
        a1 = math.radians(a)
        a2 = math.radians(a + b)
        sh = (sx, -144)
        el = (sh[0] + math.sin(a1) * 34, sh[1] + math.cos(a1) * 34)
        hd = (el[0] + math.sin(a2) * 32, el[1] + math.cos(a2) * 32)
        col = body if shirt else skin
        d.line([P(*sh), P(*el)], fill=col, width=wd(15), joint="curve")
        d.line([P(*el), P(*hd)], fill=skin, width=wd(12), joint="curve")
        E(hd[0], hd[1], 7, 7, skin)
        hands.append(P(*hd))
    d.polygon([P(-9, -162), P(9, -162), P(10, -148), P(-10, -148)], fill=skin)
    E(0, -174, 16, 19, skin)
    if back:
        if not bald:
            E(0, -178, 16, 17, hair)
        return hands
    if not bald:
        E(0, -189, 16, 8, hair)
        d.polygon([P(-16, -189), P(-17, -172), P(-13, -180)], fill=hair)
        d.polygon([P(16, -189), P(17, -172), P(13, -180)], fill=hair)
    if beard:
        d.polygon([P(-16, -174), P(-12, -162), P(0, -153), P(12, -162), P(16, -174),
                   P(10, -166), P(-10, -166)], fill=mix(hair, skin, 0.3))
    for ex in (-6, 6):
        d.line([P(ex - 3 + look, -180), P(ex + 3 + look, -180)], fill=(20, 20, 20), width=wd(2.5))
        d.line([P(ex - 4, -185), P(ex + 4, -186 if ex > 0 else -184)], fill=hair, width=wd(2))
    if mood == 1:
        E(0, -163, 5, 5, (30, 10, 10))
    elif mood == 2:
        d.line([P(-6, -165), P(0, -162), P(6, -165)], fill=(30, 30, 30), width=wd(2))
    elif mood == 3:
        E(0, -164, 3, 4, (30, 10, 10))
    else:
        d.line([P(-5, -164), P(5, -164)], fill=(30, 30, 30), width=wd(2))
    return hands


def robot(d, x, y, s, faint=False, t=0.0, col=ROBO, walk=0.0, arm=0.0):
    """Goofy robot villain. faint=True lies down with dizzy stars."""
    dk = mix(col, (0, 0, 0), 0.4)
    if faint:
        d.rectangle([x - 50 * s, y - 24 * s, x + 25 * s, y], fill=col)
        d.rectangle([x + 25 * s, y - 30 * s, x + 58 * s, y], fill=col)
        for ex in (35, 48):
            ox, oy = x + ex * s, y - 18 * s
            d.line([ox - 4 * s, oy - 4 * s, ox + 4 * s, oy + 4 * s], fill=(20, 20, 20), width=max(1, int(2 * s)))
            d.line([ox - 4 * s, oy + 4 * s, ox + 4 * s, oy - 4 * s], fill=(20, 20, 20), width=max(1, int(2 * s)))
        d.line([x + 58 * s, y - 15 * s, x + 75 * s, y - 15 * s], fill=dk, width=max(1, int(3 * s)))
        circ(d, x + 78 * s, y - 15 * s, 4 * s, (230, 60, 60))
        dizzy(d, x + 42 * s, y - 44 * s, s, t)
        return
    for side in (-1, 1):
        lx = x + side * 10 * s + math.sin(walk + side) * 6 * s
        d.rectangle([lx - 6 * s, y - 42 * s, lx + 6 * s, y], fill=dk)
    d.rectangle([x - 24 * s, y - 92 * s, x + 24 * s, y - 40 * s], fill=col)
    d.rectangle([x - 10 * s, y - 78 * s, x + 10 * s, y - 58 * s], fill=dk)
    for side in (-1, 1):
        ax = x + side * 24 * s
        d.line([ax, y - 86 * s, ax + side * 14 * s, y - (60 + arm * 30) * s],
               fill=dk, width=max(1, int(8 * s)))
    d.rectangle([x - 18 * s, y - 126 * s, x + 18 * s, y - 94 * s], fill=col)
    for ex in (-8, 8):
        circ(d, x + ex * s, y - 112 * s, 5 * s, (255, 255, 255))
        circ(d, x + ex * s, y - 112 * s, 2 * s, (20, 20, 20))
    d.line([x - 7 * s, y - 101 * s, x + 7 * s, y - 101 * s], fill=dk, width=max(1, int(2 * s)))
    d.line([x, y - 126 * s, x, y - 140 * s], fill=dk, width=max(1, int(3 * s)))
    circ(d, x, y - 142 * s, 4 * s, (230, 60, 60))


def fly(d, x, y, s, t):
    """Gigafly: buzzing sidekick."""
    flap = abs(math.sin(t * 40))
    wing = (215, 225, 235)
    d.ellipse([x - 22 * s, y - (8 + 14 * flap) * s, x - 2 * s, y + 2 * s], fill=wing, outline=(150, 160, 170))
    d.ellipse([x + 2 * s, y - (8 + 14 * flap) * s, x + 22 * s, y + 2 * s], fill=wing, outline=(150, 160, 170))
    d.ellipse([x - 9 * s, y - 6 * s, x + 9 * s, y + 10 * s], fill=(35, 60, 55))
    circ(d, x, y - 9 * s, 6 * s, (30, 30, 30))
    circ(d, x - 3.5 * s, y - 10 * s, 3 * s, (200, 30, 30))
    circ(d, x + 3.5 * s, y - 10 * s, 3 * s, (200, 30, 30))
    for side in (-1, 1):
        for k in (0, 5):
            d.line([x + side * 6 * s, y + k * s, x + side * 13 * s, y + (k + 6) * s], fill=(20, 20, 20), width=1)


def blaster(d, hx, hy, s, f=1):
    """Toy zapper gun held at a hand."""
    d.rectangle([min(hx, hx + 70 * s * f), hy - 9 * s, max(hx, hx + 70 * s * f), hy + 3 * s], fill=(60, 60, 70))
    d.rectangle([min(hx + 60 * s * f, hx + 92 * s * f), hy - 6 * s,
                 max(hx + 60 * s * f, hx + 92 * s * f), hy], fill=(40, 40, 50))
    d.rectangle([min(hx + 8 * s * f, hx + 18 * s * f), hy, max(hx + 8 * s * f, hx + 18 * s * f), hy + 18 * s], fill=(50, 50, 60))
    circ(d, hx + 92 * s * f, hy - 3 * s, 3 * s, (120, 240, 255))
    return (hx + 94 * s * f, hy - 3 * s)


def mallet(d, hx, hy, ang, s):
    ex, ey = hx + math.cos(ang) * 75 * s, hy + math.sin(ang) * 75 * s
    d.line([hx, hy, ex, ey], fill=(110, 80, 50), width=max(1, int(6 * s)))
    px, py = -math.sin(ang) * 22 * s, math.cos(ang) * 22 * s
    d.line([ex - px, ey - py, ex + px, ey + py], fill=(70, 70, 75), width=max(1, int(24 * s)))
    return ex, ey


def book(d, x, y, w, h, title=True):
    d.rectangle([x, y, x + w, y + h], fill=(15, 15, 15))
    if title:
        sz = max(8, int(w / 6.5))
        for i, line in enumerate(["SH*T", "NOBODY", "CARES", "ABOUT"]):
            text(d, x + w / 2, y + h * 0.25 + i * sz * 1.2, line, sz)


def burger(d, x, y, s, k=1.0):
    """k = how much is left (1 full, 0 gone)."""
    if k <= 0:
        return
    w = 30 * s * k
    d.chord([x - w, y - 22 * s, x + w, y + 4 * s], 180, 360, fill=(200, 140, 60))
    d.rectangle([x - w, y - 9 * s, x + w, y - 5 * s], fill=(80, 170, 60))
    d.rectangle([x - w, y - 5 * s, x + w, y + 1 * s], fill=(90, 50, 30))
    d.rectangle([x - w, y + 1 * s, x + w, y + 7 * s], fill=(200, 140, 60))


def lizard(d, x, y, s, t, faint=False, wings=False):
    """Giant city lizard (original design)."""
    body = (90, 110, 120)
    spike = (90, 170, 230)
    if wings:
        flap = math.sin(t * 5) * 40
        d.polygon([(x - 20 * s, y - 150 * s), (x - 170 * s, y - (230 + flap) * s), (x - 120 * s, y - 120 * s)], fill=(70, 70, 80))
        d.polygon([(x + 20 * s, y - 150 * s), (x + 170 * s, y - (230 + flap) * s), (x + 120 * s, y - 120 * s)], fill=(70, 70, 80))
    if faint:
        d.ellipse([x - 120 * s, y - 70 * s, x + 100 * s, y], fill=body)
        for i in range(6):
            sx = x - 90 * s + i * 32 * s
            d.polygon([(sx, y - 60 * s), (sx + 14 * s, y - 95 * s), (sx + 28 * s, y - 60 * s)], fill=spike)
        circ(d, x + 110 * s, y - 35 * s, 34 * s, body)
        dizzy(d, x + 110 * s, y - 90 * s, s * 2, t)
        return
    d.polygon([(x - 40 * s, y - 60 * s), (x - 190 * s, y - 20 * s), (x - 40 * s, y - 20 * s)], fill=body)
    d.ellipse([x - 60 * s, y - 190 * s, x + 60 * s, y - 20 * s], fill=body)
    for i in range(6):
        sy = y - 180 * s + i * 25 * s
        d.polygon([(x - 50 * s, sy), (x - 85 * s, sy + 10 * s), (x - 50 * s, sy + 22 * s)], fill=spike)
    stomp = abs(math.sin(t * 2.5)) * 12 * s
    d.rectangle([x - 40 * s, y - 40 * s - stomp, x - 15 * s, y - stomp], fill=body)
    d.rectangle([x + 15 * s, y - 40 * s, x + 40 * s, y], fill=body)
    d.ellipse([x + 10 * s, y - 250 * s, x + 90 * s, y - 180 * s], fill=body)
    jaw = abs(math.sin(t * 3)) * 15 * s
    d.polygon([(x + 50 * s, y - 210 * s), (x + 120 * s, y - 205 * s), (x + 60 * s, y - 185 * s + jaw)], fill=(60, 75, 85))
    circ(d, x + 62 * s, y - 228 * s, 5 * s, (255, 200, 40))


def car(d, x, y, s, col=(25, 25, 35), driver=True):
    d.polygon([(x - 120 * s, y - 30 * s), (x - 70 * s, y - 80 * s), (x + 50 * s, y - 80 * s),
               (x + 95 * s, y - 40 * s), (x + 125 * s, y - 35 * s), (x + 125 * s, y), (x - 125 * s, y)], fill=col)
    d.polygon([(x - 60 * s, y - 72 * s), (x + 45 * s, y - 72 * s), (x + 80 * s, y - 40 * s), (x - 85 * s, y - 40 * s)],
              fill=(70, 80, 100))
    if driver:
        circ(d, x - 5 * s, y - 55 * s, 13 * s, SKIN)
        d.chord([x - 18 * s, y - 72 * s, x + 8 * s, y - 52 * s], 180, 360, fill=HAIR)
    for wx in (-75, 75):
        circ(d, x + wx * s, y, 24 * s, (15, 15, 15))
        circ(d, x + wx * s, y, 10 * s, (120, 120, 130))
    circ(d, x - 122 * s, y - 20 * s, 5 * s, (255, 40, 40))


# ---------- scenes (each: draw(d, lt, k, T) -> image) ----------
def bg_concrete(d, base=(70, 70, 72)):
    for i in range(0, W, 80):
        for j in range(0, H, 40):
            c = int(rnd(i * 0.13 + j * 0.7) * 10)
            d.rectangle([i + (40 if (j // 40) % 2 else 0) - 40, j, i + 38, j + 38],
                        fill=tuple(v + c for v in base))


def s_book_close(lt, k, T):
    im = grad((90, 90, 90), (40, 40, 40)); d = ImageDraw.Draw(im)
    chad(d, 380, H + 190, 3.4, mood=0, look=-1 + math.sin(lt))
    fly(d, 470 + math.sin(lt * 3) * 40, 430 + math.cos(lt * 4) * 30, 1.4, T)
    book(d, 30, 330, 230, 320)
    circ(d, 255, 500, 26, SKIN)
    return im


def s_walk(lt, k, T):
    im = grad((150, 170, 200), (220, 220, 220)); d = ImageDraw.Draw(im)
    d.rectangle([0, 420, W, H], fill=(120, 150, 100))
    for i, hx in enumerate((20, 430)):
        d.rectangle([hx, 340, hx + 190, 420], fill=(210, 205, 195))
        d.polygon([(hx - 10, 340), (hx + 95, 290), (hx + 200, 340)], fill=(110, 80, 70))
        d.rectangle([hx + 80, 375, hx + 110, 420], fill=(90, 60, 40))
    for tx in (220, 540, 90):
        d.rectangle([tx - 6, 330, tx + 6, 425], fill=(80, 60, 40))
        circ(d, tx, 320, 45, (50, 100, 50))
    d.polygon([(0, 470), (W, 470), (W, 520), (0, 520)], fill=(90, 90, 95))
    d.polygon([(250, H), (420, H), (340, 470), (300, 470)], fill=(200, 200, 200))
    s = lerp(1.2, 2.0, k)
    y = lerp(560, 740, k)
    hs = chad(d, 320, y, s, walk=lt * 6, ra=(150, 20), la=(15, 10), look=0)
    book(d, hs[1][0] - 25 * s, hs[1][1] - 30 * s, 34 * s, 46 * s, title=False)
    return im


def s_manhole(lt, k, T):
    im = Image.new("RGB", (W, H), (150, 150, 150)); d = ImageDraw.Draw(im)
    for i in range(0, W, 120):
        d.line([i, 0, i, H], fill=(120, 120, 120), width=3)
    circ(d, 320, 420, 150, (10, 10, 10))
    s = lerp(1.0, 0.2, ease(k))
    d.ellipse([320 - 80 * s, 300 - 40 * s + k * 120, 320 + 80 * s, 300 + 40 * s + k * 120], fill=(30, 30, 30))
    text(d, 320, 120, "WHOOPS", 40, stroke=3)
    return im


def s_basement(lt, k, T):
    im = Image.new("RGB", (W, H), (60, 60, 62)); d = ImageDraw.Draw(im)
    bg_concrete(d)
    d.rectangle([0, 520, W, H], fill=(35, 35, 40))
    for i in range(6):
        r = (lt * 60 + i * 40) % 240
        d.ellipse([320 - r, 600 - r * 0.25, 320 + r, 600 + r * 0.25], outline=(170, 170, 180), width=2)
    chad(d, 320, lerp(820, 700, ease(k)), 1.9, la=(140, 30), ra=(140, 30), mood=3)
    d.rectangle([0, 640, W, H], fill=(45, 45, 52))
    return im


def s_look(lt, k, T):
    im = Image.new("RGB", (W, H), (60, 60, 62)); d = ImageDraw.Draw(im)
    bg_concrete(d)
    d.rectangle([0, 40, W, 60], fill=(40, 40, 40))
    d.rectangle([0, 620, W, H], fill=(40, 40, 44))
    chad(d, 320, 760, 2.4, look=math.sin(lt * 1.5) * 4, mood=3 if lt < 2 else 0)
    return im


def s_door(lt, k, T):
    im = Image.new("RGB", (W, H), (60, 60, 62)); d = ImageDraw.Draw(im)
    bg_concrete(d)
    op = ease((k - 0.6) / 0.4)
    d.rectangle([120, 220, 320, 640], fill=(10, 10, 10))
    d.polygon([(120, 220), (120 + 200 * (1 - op), 220 + 20 * op), (120 + 200 * (1 - op), 640 - 20 * op), (120, 640)],
              fill=(80, 85, 90))
    d.rectangle([150, 280, 240, 320], fill=(30, 30, 30))
    text(d, 195, 300, "ROOM 1", 14)
    d.rectangle([0, 640, W, H], fill=(40, 40, 44))
    chad(d, lerp(520, 400, k), 780, 2.2, f=-1, walk=lt * 3 if k < 0.6 else 0,
         ra=(lerp(0, 80, op), 0), look=-3)
    return im


def room(d):
    d.rectangle([0, 0, W, 560], fill=(55, 55, 60))
    d.rectangle([0, 560, W, H], fill=(35, 35, 40))
    d.polygon([(300, 60), (340, 60), (560, 560), (80, 560)], fill=(68, 68, 72))
    d.line([320, 0, 320, 60], fill=(20, 20, 20), width=2)
    circ(d, 320, 66, 12, (240, 240, 220))


def table(d):
    d.polygon([(250, 520), (560, 520), (600, 570), (220, 570)], fill=(170, 170, 175))
    for lx in (235, 585):
        d.rectangle([lx - 5, 570, lx + 5, 660], fill=(90, 90, 90))


def s_interro(lt, k, T):
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    room(d)
    d.rectangle([140, 470, 200, 640], fill=(30, 30, 30))
    chad(d, 210, 640, 1.7, la=(60, 40), ra=(60, 40), look=2)
    table(d)
    fly(d, 330 + math.sin(lt * 2) * 80, 260 + math.sin(lt * 5) * 30, 1.0, T)
    if lt > 4:
        robot(d, lerp(720, 500, ease((lt - 4) / 2)), 650, 1.6, walk=lt * 6)
    return im


def s_slam(lt, k, T):
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    room(d)
    dip = ease(lt / 1.2) * 60
    robot(d, 470, 650 + dip * 0.4, 1.6, arm=1)
    chad(d, 330, 680, 1.8, la=(110, 0), ra=(120, -30), mood=1)
    table(d)
    if lt > 1.2:
        text(d, 470, 380, "BONK!", 64, fill=(255, 230, 60), stroke=4)
    return im


def s_wallbreak(lt, k, T):
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    room(d)
    table(d)
    robot(d, 300, 680, 1.4, faint=True, t=T)
    x = lerp(320, 600, ease((lt - 2) / 3))
    chad(d, x, 640, 1.7, walk=lt * 6, la=(100, 0), ra=(100, 0), mood=1 if lt > 3 else 0)
    if lt > 4.5:
        for i in range(8):
            a = i * 0.8
            d.line([620, 330, 620 + math.cos(a) * 90, 330 + math.sin(a) * 90], fill=(15, 15, 15), width=4)
        text(d, 470, 200, "CRASH!", 60, fill=(255, 230, 60), stroke=4)
    return im


def tunnel(d, lt):
    d.rectangle([0, 0, W, H], fill=(20, 20, 22))
    for i in range(12):
        r = ((i * 40 + lt * 30) % 480) + 20
        g = int(40 + r / 480 * 80)
        d.ellipse([320 - r, 360 - r * 0.9, 320 + r, 360 + r * 0.9], outline=(g, g, g), width=6)
    d.rectangle([520, 120, 560, 132], fill=(240, 240, 220))


def s_breakin(lt, k, T):
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    tunnel(d, lt)
    for i in range(14):
        px = 320 + (rnd(i) - 0.5) * 600 * ease(k)
        py = 300 + (rnd(i + 9) - 0.3) * 500 * ease(k)
        d.rectangle([px, py, px + 40, py + 20], fill=(110, 110, 110))
    chad(d, 320, lerp(420, 720, k), lerp(0.4, 2.0, k), la=(150, 10), ra=(150, 10))
    return im


def s_crawl(lt, k, T):
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    tunnel(d, lt)
    s = lerp(1.1, 1.8, k)
    for x, pants, bald in ((220, (180, 30, 30), True), (420, JEANS, False)):
        cy = 560 + math.sin(lt * 4 + x) * 8
        chad(d, x, cy + 120 * s, s, la=(160, 40), ra=(160, 40), pants=pants, bald=bald,
             beard=not bald, legs=False, mood=3)
    return im


def agartha(d, T):
    d.rectangle([0, 520, W, H], fill=(40, 30, 20))
    for i in range(7):
        bx = 30 + i * 90
        bh = 200 + rnd(i) * 200
        d.rectangle([bx, 520 - bh, bx + 50, 520], fill=(120, 90, 40))
        d.polygon([(bx, 520 - bh), (bx + 25, 470 - bh), (bx + 50, 520 - bh)], fill=(200, 160, 60))
        for wy in range(int(540 - bh), 510, 26):
            d.rectangle([bx + 18, wy, bx + 32, wy + 12], fill=(255, 220, 120))
    for i in range(40):
        circ(d, rnd(i * 3) * W, rnd(i * 5) * 300, 1.5, (255, 250, 200))


def s_agartha(lt, k, T):
    im = grad((10, 10, 40), (60, 40, 50)); d = ImageDraw.Draw(im)
    agartha(d, T)
    d.rectangle([190, 120, 450, 210], fill=(40, 60, 160), outline=(255, 255, 255), width=4)
    text(d, 320, 150, "WELCOME TO", 22)
    text(d, 320, 186, "AGARTHA", 34)
    px = lerp(-150, 760, k)
    d.polygon([(px - 80, 90), (px + 80, 80), (px + 100, 95), (px - 80, 105)], fill=(220, 220, 230))
    d.polygon([(px - 10, 90), (px + 20, 40), (px + 35, 90)], fill=(200, 200, 210))
    chad(d, 210, 820, 2.2, back=True, bald=True, pants=(180, 30, 30),
         la=(170 if lt > 3 else 10, 20), ra=(-170 if lt > 3 else -10, -20))
    chad(d, 460, 840, 2.4, back=True)
    return im


def s_shock(lt, k, T):
    im = grad((10, 10, 40), (60, 40, 50)); d = ImageDraw.Draw(im)
    agartha(d, T)
    if lt > 1:
        boom(d, 330, 160, 160, ease((lt - 1) / 1.5))
    chad(d, 320, H + 230, 3.0, la=(165, 140), ra=(165, 140), mood=1)
    return im


def street_fire(d, t, seed=0):
    d.polygon([(0, 0), (170, 120), (170, 560), (0, H)], fill=(60, 35, 30))
    d.polygon([(W, 0), (470, 120), (470, 560), (W, H)], fill=(60, 35, 30))
    for i in range(5):
        y = 150 + i * 80
        d.rectangle([40, y, 90, y + 40], fill=(255, 180, 80))
        d.rectangle([550, y, 600, y + 40], fill=(255, 180, 80))
    d.polygon([(170, 560), (470, 560), (W, H), (0, H)], fill=(70, 60, 60))
    fire(d, 170, 300, 560, 160, t, n=30, sz=30, seed=seed)


def s_burning(lt, k, T):
    im = grad((20, 10, 25), (120, 50, 30)); d = ImageDraw.Draw(im)
    street_fire(d, T)
    if lt < 4:
        boom(d, 320, 400, 180, ease(lt / 1.5))
    s = lerp(1.6, 2.4, k)
    hs = chad(d, 210, 760, s, walk=lt * 8, bald=True, pants=(180, 30, 30), mood=1,
              la=(30, 40), ra=(lerp(-30, 90, ease((lt - 6) / 2)), 40) if lt > 6 else (-30, 40))
    chad(d, 440, 780, s, walk=lt * 8 + 1, mood=1, la=(30, 40), ra=(-30, 40))
    if lt < 6:
        fly(d, lerp(700, 330, ease(lt / 5)), 300 + math.sin(lt * 4) * 30, 2.0, T)
    else:
        fly(d, hs[1][0], hs[1][1] - 15, 2.0, T)
    return im


def s_storefront(lt, k, T):
    im = grad((40, 40, 60), (70, 70, 80)); d = ImageDraw.Draw(im)
    d.rectangle([0, 120, W, 600], fill=(80, 60, 50))
    d.rectangle([160, 200, 560, 560], fill=(150, 170, 180))
    for i in range(6):
        d.rectangle([200 + i * 55, 260, 240 + i * 55, 272], fill=(50, 50, 60))
    d.rectangle([140, 140, 580, 190], fill=(20, 20, 30))
    text(d, 360, 165, "TOY BLASTERS", 30, fill=(120, 240, 255))
    d.rectangle([0, 600, W, H], fill=(90, 90, 95))
    fire(d, 0, 120, 600, 120, T, n=15, sz=20)
    chad(d, lerp(60, 380, k), 690, 2.0, walk=lt * 8, back=True, la=(40, 30), ra=(-40, 30))
    return im


def gunwall(d):
    d.rectangle([0, 0, W, H], fill=(70, 75, 80))
    for row in range(5):
        for col in range(4):
            blaster(d, 40 + col * 150, 80 + row * 90, 1.0)


def s_grab(lt, k, T):
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    gunwall(d)
    hs = chad(d, 300, H + 260, 3.0, la=(lerp(10, 80, ease(k)), 10), ra=(lerp(10, 90, ease(k)), 0), mood=1)
    if k > 0.4:
        blaster(d, hs[1][0], hs[1][1], 2.4)
    return im


def s_shootout(lt, k, T):
    im = Image.new("RGB", (W, H), (85, 85, 90)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 470], fill=(100, 100, 108))
    d.rectangle([0, 470, W, H], fill=(120, 115, 110))
    for i in range(4):
        d.rectangle([60 + i * 150, 120, 150 + i * 150, 300], fill=(170, 200, 215))
    hs = chad(d, 150, 690, 1.7, la=(85, 10), ra=(90, 0), mood=1)
    tip = blaster(d, hs[1][0], hs[1][1], 1.4)
    for i in range(6):
        t0 = i * 2.5
        if lt < t0:
            continue
        hit = t0 + 1.6
        x = 620 - min(lt, hit) - t0 * 0 - (min(lt, hit) - t0) * 90 + (i % 2) * 40
        y = 640 + (i % 3) * 25
        if lt < hit:
            robot(d, x, y, 1.3, walk=lt * 6)
        else:
            if lt < hit + 0.3:
                d.line([tip, (x, y - 80)], fill=(120, 240, 255), width=6)
                text(d, x, y - 170, "ZAP!", 40, fill=(120, 240, 255), stroke=3)
            robot(d, x - 30, y, 1.3, faint=True, t=T + i)
    fly(d, 330 + math.sin(lt * 2) * 120, 200 + math.cos(lt * 3) * 40, 1.2, T)
    return im


def s_walkfire(lt, k, T):
    im = grad((90, 30, 10), (250, 140, 40)); d = ImageDraw.Draw(im)
    fire(d, 0, W, H, 500, T, n=60, sz=50)
    hs = chad(d, 320, H + 120, 2.6, walk=lt * 4, ra=(20, 10), mood=0)
    book(d, hs[1][0] - 30, hs[1][1] - 40, 60, 80, title=False)
    return im


def s_car(lt, k, T):
    im = grad((5, 5, 20), (30, 30, 60)); d = ImageDraw.Draw(im)
    skyline(d, 560, T, 3)
    d.rectangle([0, 560, W, H], fill=(30, 30, 35))
    x = 320 + ease((lt - 2.5) / 2.5) * 600
    car(d, x, 610, 1.8)
    return im


def s_flyhand(lt, k, T):
    im = grad((40, 60, 140), (240, 120, 60)); d = ImageDraw.Draw(im)
    skyline(d, 600, T, 8, col=(30, 40, 80), lit=(120, 220, 255))
    fire(d, 380, 260, H, 300, T, n=25, sz=40)
    chad(d, 150, H + 330, 3.4, look=4)
    d.line([250, 620, 520, 560], fill=SKIN, width=40)
    circ(d, 530, 555, 30, SKIN)
    fly(d, lerp(700, 535, ease(k * 1.5)), lerp(300, 520, ease(k * 1.5)), 1.8, T)
    return im


def neon_city(d, T, seed=5):
    skyline(d, 560, T, seed, col=(20, 30, 70), lit=(120, 220, 255), hmax=450)
    for i in range(3):
        d.rectangle([60 + i * 220, 220, 75 + i * 220, 420], fill=(80, 255, 220))
    d.rectangle([0, 560, W, H], fill=(30, 35, 55))
    for i in range(6):
        d.rectangle([i * 120, 640, i * 120 + 60, 650], fill=(220, 220, 220))


def s_bigrobots(lt, k, T):
    im = grad((40, 70, 170), (90, 120, 200)); d = ImageDraw.Draw(im)
    neon_city(d, T)
    for i, x in enumerate((130, 520)):
        if lt < 4 + i * 2:
            robot(d, x, 660, 2.6, col=(60, 60, 80), arm=abs(math.sin(lt * 3)))
        else:
            robot(d, x - 60, 660, 2.0, faint=True, t=T + i, col=(60, 60, 80))
            if lt < 4.4 + i * 2:
                text(d, x, 300, "POW!", 56, fill=(255, 230, 60), stroke=4)
    side = 1 if lt < 4 else -1
    chad(d, 330, 690, 2.0, f=side, la=(30, 60), ra=(95 if (lt * 3) % 2 < 1 else 40, 0), mood=1)
    fly(d, 330 + math.sin(lt * 3) * 60, 260, 1.4, T)
    return im


def s_club(lt, k, T):
    im = grad((30, 30, 50), (60, 50, 60)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 600], fill=(130, 100, 80))
    d.rectangle([180, 160, 560, 220], fill=(40, 20, 40))
    text(d, 370, 190, "THE CLUB", 42, fill=(255, 100, 200), stroke=2, sf=(120, 0, 80))
    d.rectangle([260, 260, 480, 600], fill=(40, 30, 25))
    d.rectangle([0, 600, W, H], fill=(110, 105, 100))
    hs = chad(d, lerp(120, 370, k), 720, 2.1, walk=lt * 6, back=True, ra=(-30, 0))
    mallet(d, hs[1][0], hs[1][1], -2.2, 1.6)
    return im


def s_clubfight(lt, k, T):
    im = Image.new("RGB", (W, H), (50, 40, 45)); d = ImageDraw.Draw(im)
    d.rectangle([0, 520, W, H], fill=(70, 55, 50))
    for i in range(4):
        circ(d, 80 + i * 160, 60, 10, (255, 220, 160))
    text(d, 540, 200, "THE CLUB", 26, fill=(255, 100, 200))
    ang = lt * 4.2
    spots = [(90, 640), (200, 700), (460, 700), (560, 640), (130, 560), (520, 560)]
    for i, (x, y) in enumerate(spots):
        hit = 1.2 + i * 1.2
        if lt < hit:
            robot(d, x, y, 1.1, arm=1)
        else:
            robot(d, x - 25, y, 1.1, faint=True, t=T + i)
            if lt < hit + 0.4:
                text(d, x, y - 160, "BONK!", 36, fill=(255, 230, 60), stroke=3)
    if lt > 1:
        r = 190
        d.arc([320 - r, 560 - r, 320 + r, 560 + r], 0, 360, fill=(235, 235, 235), width=6)
        d.arc([320 - r + 14, 560 - r + 14, 320 + r - 14, 560 + r - 14], 0, 360, fill=(180, 60, 60), width=3)
    hs = chad(d, 320, 700, 1.8, la=(90, 20), ra=(90, 20), mood=1)
    mallet(d, hs[1][0], hs[1][1], ang, 1.6)
    return im


def s_streetbrawl(lt, k, T):
    im = grad((60, 40, 50), (210, 120, 70)); d = ImageDraw.Draw(im)
    skyline(d, 520, T, 11, col=(60, 50, 60))
    d.rectangle([0, 520, W, H], fill=(90, 85, 85))
    fire(d, 300, 340, 540, 160, T, n=25, sz=30, seed=4)
    if lt < 2:
        boom(d, 160, 300, 150, ease(lt / 1.2))
    for i in range(5):
        x = 80 + i * 120
        if lt < 1.5 + i * 1.6:
            robot(d, x, 650 + (i % 2) * 30, 1.0, walk=lt * 6)
        else:
            robot(d, x - 25, 650 + (i % 2) * 30, 1.0, faint=True, t=T + i)
    hs = chad(d, lerp(80, 560, k), 700, 1.6, walk=lt * 6, la=(150, 10), ra=(150, 10), mood=1)
    mallet(d, hs[1][0], hs[1][1], -1.6 + math.sin(lt * 6) * 1.2, 1.4)
    fly(d, lerp(100, 520, k) + 80, 380 + math.sin(lt * 4) * 20, 1.6, T)
    return im


def s_jump(lt, k, T):
    im = grad((140, 140, 150), (200, 180, 170)); d = ImageDraw.Draw(im)
    skyline(d, H, T, 13, col=(100, 100, 110), lit=(255, 200, 120))
    d.polygon([(0, 520), (420, 520), (420, H), (0, H)], fill=(150, 150, 150))
    robot(d, 150, 560, 1.1, faint=True, t=T)
    x = lerp(60, 600, k)
    y = 560 if k < 0.6 else 560 - math.sin((k - 0.6) / 0.4 * math.pi) * 120
    chad(d, x, y, 1.6, walk=lt * 8, la=(150, 10), ra=(150, 10), mood=1)
    fly(d, x + 90, y - 300, 1.6, T)
    return im


def s_flying(lt, k, T):
    im = grad((150, 155, 165), (220, 200, 180)); d = ImageDraw.Draw(im)
    skyline(d, H, T, 17, col=(110, 110, 120), lit=(255, 200, 120), hmax=200)
    x = lerp(120, 460, k)
    y = 380 + math.sin(lt * 2) * 15
    # flying pose: body horizontal
    d.line([(x - 120, y + 10), (x - 30, y)], fill=JEANS, width=30)
    d.polygon([(x - 40, y - 22), (x + 60, y - 26), (x + 60, y + 24), (x - 40, y + 20)], fill=SKIN)
    d.line([(x + 60, y - 10), (x + 150, y - 20)], fill=SKIN, width=16)
    circ(d, x + 85, y - 35, 20, SKIN)
    d.chord([x + 65, y - 58, x + 105, y - 30], 180, 360, fill=HAIR)
    for i in range(4):
        d.line([(x - 200 - i * 40, y - 20 + i * 12), (x - 140 - i * 40, y - 20 + i * 12)], fill=(255, 255, 255), width=3)
    fly(d, x + 220, y - 40, 2.0, T)
    return im


def s_land(lt, k, T):
    im = Image.new("RGB", (W, H), (110, 110, 115)); d = ImageDraw.Draw(im)
    for i in range(0, W, 160):
        d.rectangle([i, 0, i + 40, H], fill=(70, 70, 75))
    d.rectangle([160, 220, 500, 600], fill=(190, 185, 180))
    smoke(d, 520, 100, 90, T, col=(80, 80, 85))
    boom(d, 520, 100, 60, 1)
    if lt > 1.5:
        f = ease((lt - 1.5) / 0.6)
        circ(d, 330, 380, 120 * f, (255, 255, 220))
        for i in range(10):
            a = i * 0.63
            d.line([330, 400, 330 + math.cos(a) * 160 * f, 400 + math.sin(a) * 110 * f], fill=(60, 60, 60), width=3)
    else:
        chad(d, 330, lerp(-50, 400, lt / 1.5), 0.6, la=(170, 0), ra=(170, 0))
    return im


def s_rooftop(lt, k, T):
    im = grad((130, 130, 140), (170, 160, 150)); d = ImageDraw.Draw(im)
    skyline(d, 560, T, 21, col=(90, 90, 100), lit=(230, 200, 140), n=12, hmax=200)
    smoke(d, 520, 200, 80, T, col=(70, 70, 75))
    boom(d, 520, 220, 40, 1)
    d.rectangle([0, 560, W, H], fill=(170, 170, 170))
    for i in range(12):
        a = i * 0.52
        d.line([320, 650, 320 + math.cos(a) * 300, 650 + math.sin(a) * 80], fill=(60, 60, 60), width=3)
    chad(d, 300, 700, 2.4, la=(30, 60), ra=(-30, 60), skin=(140, 140, 145), look=3 if lt > 5 else 0)
    fly(d, 480 + math.sin(lt * 2) * 30, 330 + math.sin(lt * 5) * 15, 2.2, T)
    return im


def s_burger(lt, k, T):
    im = Image.new("RGB", (W, H), (110, 50, 35)); d = ImageDraw.Draw(im)
    d.rectangle([30, 60, 610, 170], fill=(170, 25, 25))
    text(d, 320, 115, "BURGERS", 64, fill=(255, 205, 40))
    d.rectangle([0, 560, W, H], fill=(90, 60, 40))
    red = (190, 30, 30)
    chad(d, 110, 700, 1.7, bald=True, beard=False, shirt=red, pants=(20, 20, 20), la=(10, 10),
         ra=(lerp(10, 80, ease(lt / 3)) if lt < 9 else 10, 10), mood=2)
    chad(d, 250, 690, 1.6, bald=True, beard=False, shirt=red, pants=(20, 20, 20), mood=0)
    if lt > 20:
        chad(d, lerp(-60, 200, ease((lt - 20) / 3)), 720, 1.6, beard=False, hair=(240, 210, 60),
             shirt=(150, 150, 155), walk=lt * 5 if lt < 23 else 0, mood=3)
    chad(d, 530, 760, 2.2, f=-1, skin=(90, 95, 100), la=(30, 20), ra=(70, 30) if lt < 9 else (10, 10))
    left = 1 - clamp((lt - 12) / 14)
    burger(d, 400, 520, 1.6, left)
    fly(d, 400, 470 if lt > 9 else 400 + math.sin(lt * 3) * 20, 2.6, T)
    if 12 < lt < 26 and int(lt * 2) % 2 == 0:
        text(d, 470, 420, "NOM", 30, fill=(255, 255, 255), stroke=3)
    return im


def s_gym(lt, k, T):
    im = Image.new("RGB", (W, H), (200, 200, 205)); d = ImageDraw.Draw(im)
    for i in range(6):
        circ(d, 60 + i * 110, 40, 12, (255, 255, 240))
    for bx in (60, 230):
        d.rectangle([bx, 500, bx + 120, 520], fill=(190, 40, 40))
        d.rectangle([bx + 55, 520, bx + 65, 600], fill=(60, 60, 60))
    d.rectangle([0, 600, W, H], fill=(120, 120, 125))
    up = abs(math.sin(lt * 2.5))
    hs = chad(d, 470, 720, 2.2, skin=(100, 105, 110), la=(lerp(20, 150, up), 30), ra=(lerp(20, 150, up), 30))
    for hx, hy in hs:
        d.rectangle([hx - 22, hy - 6, hx + 22, hy + 6], fill=(40, 40, 40))
        d.rectangle([hx - 30, hy - 18, hx - 20, hy + 18], fill=(20, 20, 20))
        d.rectangle([hx + 20, hy - 18, hx + 30, hy + 18], fill=(20, 20, 20))
    return im


def plaza(d, T):
    skyline(d, 560, T, 31, col=(70, 70, 85), lit=(200, 200, 220))
    for i, x in enumerate((20, 250, 480)):
        d.rectangle([x, 160, x + 140, 330], fill=(40, 120, 220))
        text(d, x + 70, 245, ["NEWS", "SALE", "LIVE"][i], 30)
    d.rectangle([0, 560, W, H], fill=(85, 85, 90))
    for i in range(6):
        d.rectangle([i * 120 + 20, 650, i * 120 + 80, 690], fill=(230, 230, 230))


def cop(d, x, y, s, t, run=True):
    chad(d, x, y, s, walk=t * 8 if run else 0, shirt=(30, 40, 80), pants=(25, 30, 60),
         beard=False, la=(90, 10), ra=(90, 0))


def s_plaza(lt, k, T):
    im = grad((150, 170, 200), (200, 200, 210)); d = ImageDraw.Draw(im)
    plaza(d, T)
    for i in range(4):
        cop(d, 380 + i * 60, 600 + (i % 2) * 20, 0.8, T + i)
    chad(d, lerp(120, 300, k), 720, 1.8, walk=lt * 8, back=True, bald=False, pants=(30, 30, 40))
    chad(d, lerp(260, 420, k), 710, 1.7, walk=lt * 8 + 2, back=True, hair=(240, 210, 60),
         shirt=(150, 150, 155), pants=(40, 40, 50))
    return im


def s_lizard(lt, k, T, wings=False):
    im = grad((150, 170, 200), (200, 200, 210)); d = ImageDraw.Draw(im)
    plaza(d, T)
    smoke(d, 450, 150, 110, T, col=(80, 80, 85))
    boom(d, 160, 330, 60, abs(math.sin(lt * 2)))
    lizard(d, 330, 600, 1.4, T, wings=wings)
    for i in range(3):
        cop(d, 90 + i * 70, 700, 1.0, T + i, run=False)
        if int(lt * 6 + i) % 3 == 0:
            d.line([110 + i * 70, 600, 300, 400], fill=(255, 240, 120), width=2)
    return im


def s_aim(lt, k, T):
    im = grad((150, 170, 200), (200, 200, 210)); d = ImageDraw.Draw(im)
    plaza(d, T)
    lizard(d, 500, 560, 1.0, T)
    hs = chad(d, 180, H + 140, 2.8, skin=(110, 115, 120), la=(85, 10), ra=(90, 0), mood=1)
    tip = blaster(d, hs[1][0], hs[1][1], 2.0)
    if int(lt * 5) % 2 == 0:
        d.line([tip, (560, 360)], fill=(120, 240, 255), width=8)
        text(d, 560, 330, "ZAP!", 44, fill=(120, 240, 255), stroke=3)
    return im


def s_run(lt, k, T):
    im = grad((150, 170, 200), (200, 200, 210)); d = ImageDraw.Draw(im)
    plaza(d, T)
    lizard(d, 330, 640, 1.2, T, faint=True)
    smoke(d, 450, 200, 110, T, col=(80, 80, 85))
    for i in range(5):
        px = 100 + rnd(i) * 440
        py = (lt * 300 + rnd(i + 3) * 500) % 600
        d.rectangle([px, py, px + 22, py + 18], fill=(70, 70, 70))
    chad(d, 320, H + 60, 2.6, walk=lt * 8, skin=(110, 115, 120), la=(30, 60), ra=(-30, 60), mood=1)
    return im


def s_drive(lt, k, T):
    im = Image.new("RGB", (W, H), (20, 20, 25)); d = ImageDraw.Draw(im)
    d.rectangle([60, 120, 600, 420], fill=(160, 180, 200))
    for i in range(6):
        bx = (i * 160 - lt * 220) % 900 - 150
        d.rectangle([bx, 160 + rnd(i) * 80, bx + 110, 420], fill=(90 + i * 10, 90, 110))
    d.rectangle([0, 420, W, H], fill=(25, 25, 30))
    chad(d, 300, H + 240, 3.0, skin=(110, 115, 120), la=(80, 30), ra=(80, 30), look=4)
    d.ellipse([340, 520, 560, 700], outline=(10, 10, 10), width=18)
    return im


def bookstore_front(d):
    d.rectangle([0, 0, W, 620], fill=(190, 190, 195))
    d.rectangle([60, 60, 580, 130], fill=(200, 30, 30))
    text(d, 320, 95, "BOOKS", 50)
    d.rectangle([100, 170, 540, 620], fill=(170, 160, 140))
    for i in range(5):
        for j in range(6):
            d.rectangle([110 + j * 72, 190 + i * 80, 170 + j * 72, 250 + i * 80],
                        fill=mix((120, 60, 40), (40, 80, 140), rnd(i * 6 + j)))
    d.rectangle([0, 620, W, H], fill=(110, 110, 115))


def s_arrive(lt, k, T):
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    bookstore_front(d)
    if lt < 1.5:
        car(d, 320, 700, 2.2, driver=True)
    else:
        car(d, 120, 700, 2.2, driver=False)
        chad(d, lerp(260, 330, k), lerp(720, 640, k), lerp(2.2, 1.6, k), walk=lt * 6, back=True,
             skin=(110, 115, 120))
    return im


def shelves(d):
    d.rectangle([0, 0, W, H], fill=(225, 222, 215))
    for i in range(6):
        circ(d, 80 + i * 100, 40, 14, (255, 255, 245))
    for x0 in (0, 450):
        d.rectangle([x0, 120, x0 + 190, 600], fill=(110, 70, 40))
        for row in range(6):
            for j in range(12):
                d.rectangle([x0 + 8 + j * 15, 130 + row * 78, x0 + 20 + j * 15, 190 + row * 78],
                            fill=mix((150, 40, 40), (40, 90, 150), rnd(x0 + row * 12 + j)))
    d.rectangle([0, 600, W, H], fill=(170, 150, 120))


def s_aisle(lt, k, T):
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    shelves(d)
    chad(d, 320, lerp(720, 560, k), lerp(1.8, 0.9, k), walk=lt * 6, back=True, skin=(110, 115, 120))
    return im


def s_friendbook(lt, k, T):
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    shelves(d)
    hs = chad(d, 280, H + 160, 2.8, bald=True, beard=False, pants=(180, 30, 30), la=(10, 10), ra=(100, -20), mood=2)
    book(d, hs[1][0], hs[1][1] - 70, 90, 120, title=False)
    return im


def s_finalbook(lt, k, T):
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    shelves(d)
    hs = chad(d, 260, H + 230, 3.0, la=(10, 10), ra=(110, -40), mood=2)
    book(d, hs[1][0] - 10, hs[1][1] - 150, 150, 200)
    return im


def s_closeup(lt, k, T):
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    shelves(d)
    chad(d, 320, H + 640, lerp(5.0, 5.6, k), mood=2, look=-3)
    book(d, 60, 520, 260, 300)
    return im.convert("L").convert("RGB")


def s_credits(lt, k, T):
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    if lt < 6:
        text(d, 320, 368, "Gigachad", 44)
    elif lt < 11:
        text(d, 320, 368, "Gigafly", 44)
        fly(d, 320, 270, 3.0, T)
    else:
        text(d, 320, 368, "THE END", 44)
    return im


SCENES = [
    (0, 5.3, s_book_close), (5.3, 11.2, s_walk), (11.2, 12.3, s_manhole), (12.3, 16, s_basement),
    (16, 22, s_look), (22, 27, s_door), (27, 35, s_interro), (35, 38, s_slam), (38, 44, s_wallbreak),
    (44, 50, s_breakin), (50, 60, s_crawl), (60, 68, s_agartha), (68, 72, s_shock),
    (72, 84, s_burning), (84, 87, s_storefront), (87, 92, s_grab), (92, 108, s_shootout),
    (108, 110, s_walkfire), (110, 115, s_car), (115, 120, s_flyhand), (120, 128, s_bigrobots),
    (128, 131, s_club), (131, 140, s_clubfight), (140, 150, s_streetbrawl), (150, 155, s_jump),
    (155, 160, s_flying), (160, 165, s_land), (165, 175, s_rooftop), (175, 205, s_burger),
    (205, 208, s_gym), (208, 213, s_plaza), (213, 218, s_lizard), (218, 224, s_aim),
    (224, 228, lambda lt, k, T: s_lizard(lt, k, T, wings=True)), (228, 232, s_run),
    (232, 245, s_drive), (245, 250, s_arrive), (250, 258, s_aisle), (258, 262, s_friendbook),
    (262, 268, s_finalbook), (268, 272, s_closeup), (272, DUR, s_credits),
]
GRAY_UNTIL = 60.0  # first act is black & white, like the original


def frame(T):
    for a, b, fn in SCENES:
        if a <= T < b:
            lt = T - a
            im = fn(lt, lt / (b - a), T)
            if T < GRAY_UNTIL:
                im = im.convert("L").convert("RGB")
            return im
    return Image.new("RGB", (W, H))


# ---------- music ----------
HITS = [36.2, 48, 69.5, 72.5, 94, 96.5, 99, 101.5, 104, 124, 126, 132.4, 140.5, 161.5, 218, 220, 222]


def music(path):
    n = int(DUR * SR)
    t = np.arange(n) / SR
    beat = 60 / 96
    roots = [110.0, 87.31, 130.81, 98.0]  # A F C G
    out = np.zeros(n)
    bar = (t / (beat * 4)).astype(int) % 4
    f0 = np.array(roots)[bar]
    ph = (t % beat) / beat
    out += 0.25 * np.sin(2 * np.pi * f0 * t) * np.exp(-ph * 3)
    out += 0.08 * np.sin(2 * np.pi * f0 * 2 * t) + 0.05 * np.sin(2 * np.pi * f0 * 3 * t)
    kick = np.sin(2 * np.pi * (55 + 90 * np.exp(-ph * 30)) * (t % beat)) * np.exp(-ph * 12)
    out += 0.45 * kick
    for h in HITS:
        i0 = int(h * SR)
        seg = np.arange(int(0.6 * SR)) / SR
        i1 = min(n, i0 + len(seg))
        out[i0:i1] += 0.6 * np.sin(2 * np.pi * (60 + 200 * np.exp(-seg * 20)) * seg)[: i1 - i0] * np.exp(-seg[: i1 - i0] * 6)
    fade = np.clip((DUR - t) / 3, 0, 1)
    out *= fade / max(1e-6, np.abs(out).max())
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((out * 30000).astype(np.int16).tobytes())


def main():
    out = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else "gigachad_movie.mp4"
    if "--preview" in sys.argv:
        times = [a + (b - a) * 0.6 for a, b, _ in SCENES]
        thumbs = [frame(T).resize((160, 184)) for T in times]
        cols = 7
        sheet = Image.new("RGB", (160 * cols, 184 * math.ceil(len(thumbs) / cols)))
        for i, th in enumerate(thumbs):
            sheet.paste(th, ((i % cols) * 160, (i // cols) * 184))
        sheet.save(out)
        return
    wav = out + ".wav"
    music(wav)
    p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                          "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", wav,
                          "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "22", "-preset", "veryfast",
                          "-c:a", "aac", "-shortest", out], stdin=subprocess.PIPE)
    for i in range(int(DUR * FPS)):
        p.stdin.write(frame(i / FPS).tobytes())
    p.stdin.close()
    p.wait()


if __name__ == "__main__":
    main()
