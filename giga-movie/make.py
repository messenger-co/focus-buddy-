"""The Giga Movie - remade 100% with code.

Every frame is drawn with Pillow, all audio is synthesized with numpy,
and ffmpeg muxes the result into an mp4.

Run:  python3 giga-movie/make.py   ->  giga-movie/giga_movie.mp4
"""
import math
import os
import random
import subprocess
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H, FPS = 720, 900, 24
OUT_DIR = os.path.dirname(os.path.abspath(__file__))
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
_fonts = {}


def font(size):
    if size not in _fonts:
        _fonts[size] = ImageFont.truetype(FONT, size)
    return _fonts[size]


# ---------------------------------------------------------------- colors
SKIN = (214, 160, 120)
SKIN_D = (170, 115, 82)
HAIR = (35, 28, 24)
PANTS = (30, 32, 40)
SHOE = (240, 240, 240)
INK = (20, 20, 20)


def lerp(a, b, k):
    return a + (b - a) * k


def mix(c1, c2, k):
    k = max(0.0, min(1.0, k))
    return tuple(int(lerp(a, b, k)) for a, b in zip(c1, c2))


def ease(k):
    k = max(0.0, min(1.0, k))
    return k * k * (3 - 2 * k)


# ---------------------------------------------------------------- helpers
def vgrad(img, top, bottom, y0=0, y1=None):
    d = ImageDraw.Draw(img)
    y1 = H if y1 is None else y1
    for y in range(y0, y1):
        d.line([(0, y), (W, y)], fill=mix(top, bottom, (y - y0) / max(1, y1 - y0)))


def text_c(d, xy, s, size, fill=(255, 255, 255), stroke=0, sfill=(0, 0, 0)):
    f = font(size)
    l, t, r, b = d.textbbox((0, 0), s, font=f, stroke_width=stroke)
    d.text((xy[0] - (r - l) / 2, xy[1] - (b - t) / 2), s, font=f, fill=fill,
           stroke_width=stroke, stroke_fill=sfill)


def caption(img, s):
    d = ImageDraw.Draw(img)
    text_c(d, (W / 2, H - 70), s, 34, stroke=4)


def gray(img):
    return img.convert("L").convert("RGB")


def shake(img, amt, t):
    if amt <= 0:
        return img
    dx = int(math.sin(t * 91) * amt)
    dy = int(math.cos(t * 77) * amt)
    out = Image.new("RGB", (W, H), (0, 0, 0))
    out.paste(img, (dx, dy))
    return out


def fade(img, k):
    """k=0 black, k=1 full image."""
    if k >= 1:
        return img
    return Image.blend(Image.new("RGB", (W, H)), img, max(0.0, k))


def ik(sx, sy, tx, ty, l1, l2, side):
    """Two-bone IK. Elbow bends outward (side=-1 left, +1 right)."""
    dx, dy = tx - sx, ty - sy
    dist = max(1e-3, min(math.hypot(dx, dy), l1 + l2 - 1e-3))
    a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist)
    h = math.sqrt(max(0.0, l1 * l1 - a * a))
    ux, uy = dx / dist, dy / dist
    mx, my = sx + ux * a, sy + uy * a
    e1 = (mx - uy * h, my + ux * h)
    e2 = (mx + uy * h, my - ux * h)
    elbow = e1 if side * e1[0] > side * e2[0] else e2
    hand = (sx + ux * dist, sy + uy * dist)
    return elbow, hand


def limb(d, pts, width, fill):
    d.line(pts, fill=fill, width=int(width), joint="curve")
    for p in pts:
        r = width / 2
        d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=fill)


# ---------------------------------------------------------------- characters
def draw_book(d, cx, cy, u, title=True):
    w, h = 150 * u, 110 * u
    d.rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], fill=(25, 25, 30))
    d.rectangle([cx - w / 2, cy - h / 2, cx - w / 2 + 8 * u, cy + h / 2], fill=(60, 60, 70))
    if title and u > 0.5:
        sz = max(8, int(15 * u))
        for i, line in enumerate(["THINGS", "NOBODY", "CARES ABOUT"]):
            d.text((cx - w / 2 + 16 * u, cy - h / 2 + 12 * u + i * sz * 1.25), line,
                   font=font(sz), fill=(235, 235, 235))


def draw_burger(d, cx, cy, u):
    d.chord([cx - 34 * u, cy - 30 * u, cx + 34 * u, cy + 6 * u], 180, 360, fill=(222, 150, 60))
    d.rectangle([cx - 36 * u, cy - 12 * u, cx + 36 * u, cy - 4 * u], fill=(90, 190, 70))
    d.rectangle([cx - 34 * u, cy - 4 * u, cx + 34 * u, cy + 8 * u], fill=(110, 60, 35))
    d.rectangle([cx - 36 * u, cy + 8 * u, cx + 36 * u, cy + 13 * u], fill=(250, 200, 40))
    d.rounded_rectangle([cx - 34 * u, cy + 13 * u, cx + 34 * u, cy + 26 * u], 6 * u, fill=(222, 150, 60))


def draw_chad(d, x, y, u, t, pose="idle", walk=0.0, look=0.0, smile=0.0,
              skin=SKIN, skin_d=SKIN_D):
    """Original buff cartoon hero. (x, y) = point between feet, u = scale."""
    hip_y = y - 190 * u
    sh_y = y - 330 * u
    ph = t * 9 * walk

    # legs
    for side in (-1, 1):
        sw = math.sin(ph + (0 if side < 0 else math.pi)) * walk
        hx = x + side * 24 * u
        knee = (hx + sw * 35 * u, y - 95 * u - abs(sw) * 10 * u)
        foot = (hx + sw * 60 * u, y - max(0, -sw) * 18 * u)
        limb(d, [(hx, hip_y), knee, foot], 40 * u, PANTS)
        d.rounded_rectangle([foot[0] - 22 * u, foot[1] - 10 * u, foot[0] + 26 * u, foot[1] + 12 * u],
                            8 * u, fill=SHOE)

    # pants top / belt
    d.polygon([(x - 52 * u, hip_y - 20 * u), (x + 52 * u, hip_y - 20 * u),
               (x + 56 * u, hip_y + 30 * u), (x - 56 * u, hip_y + 30 * u)], fill=PANTS)
    # torso (V shape)
    d.polygon([(x - 95 * u, sh_y), (x + 95 * u, sh_y), (x + 50 * u, hip_y - 15 * u),
               (x - 50 * u, hip_y - 15 * u)], fill=skin)
    # pecs + abs
    for side in (-1, 1):
        d.arc([x + (side * 70 - 42) * u, sh_y - 5 * u, x + (side * 70 + 42) * u, sh_y + 70 * u],
              20 if side < 0 else 70, 110 if side < 0 else 160, fill=skin_d, width=max(2, int(5 * u)))
    d.line([(x, sh_y + 10 * u), (x, hip_y - 25 * u)], fill=skin_d, width=max(1, int(3 * u)))
    for r in range(3):
        for side in (-1, 1):
            cx = x + side * 18 * u
            cy = sh_y + 85 * u + r * 30 * u
            d.rounded_rectangle([cx - 13 * u, cy - 11 * u, cx + 13 * u, cy + 11 * u], 6 * u,
                                outline=skin_d, width=max(1, int(3 * u)))

    # hand targets by pose
    swing = math.sin(ph)
    if pose == "read":
        targets = [(x - 70 * u, sh_y + 45 * u), (x + 70 * u, sh_y + 45 * u)]
    elif pose == "run":
        targets = [(x - 85 * u, y - 230 * u + swing * 55 * u), (x + 85 * u, y - 230 * u - swing * 55 * u)]
    elif pose == "flex":
        targets = [(x - 165 * u, sh_y - 85 * u), (x + 165 * u, sh_y - 85 * u)]
    elif pose == "offer":
        targets = [(x - 105 * u, y - 175 * u), (x + 170 * u, sh_y + 30 * u)]
    elif pose == "swat":
        k = (math.sin(t * 6) + 1) / 2
        targets = [(x - 105 * u, y - 175 * u), (x + lerp(110, 190, k) * u, lerp(sh_y - 150 * u, sh_y + 20 * u, k))]
    elif pose == "drive":
        targets = [(x - 60 * u, sh_y + 60 * u), (x + 60 * u, sh_y + 60 * u)]
    else:
        targets = [(x - 110 * u, y - 175 * u + swing * 6 * u), (x + 110 * u, y - 175 * u)]

    hands = []
    for side, tgt in zip((-1, 1), targets):
        sx, sy = x + side * 88 * u, sh_y + 14 * u
        elbow, hand = ik(sx, sy, tgt[0], tgt[1], 95 * u, 90 * u, side)
        limb(d, [(sx, sy), elbow], 40 * u, skin)
        limb(d, [elbow, hand], 32 * u, skin)
        if pose == "flex":  # bicep bump
            bx, by = (sx + elbow[0]) / 2, (sy + elbow[1]) / 2 - 18 * u
            d.ellipse([bx - 28 * u, by - 24 * u, bx + 28 * u, by + 20 * u], fill=skin)
        d.ellipse([hand[0] - 19 * u, hand[1] - 19 * u, hand[0] + 19 * u, hand[1] + 19 * u], fill=skin)
        hands.append(hand)
    # shoulders
    for side in (-1, 1):
        cx = x + side * 88 * u
        d.ellipse([cx - 36 * u, sh_y - 22 * u, cx + 36 * u, sh_y + 42 * u], fill=skin)

    # neck + head
    d.rectangle([x - 26 * u, sh_y - 45 * u, x + 26 * u, sh_y + 5 * u], fill=skin)
    hy = sh_y - 95 * u  # head center
    d.ellipse([x - 44 * u, hy - 62 * u, x + 44 * u, hy + 40 * u], fill=skin)
    d.polygon([(x - 44 * u, hy - 5 * u), (x + 44 * u, hy - 5 * u), (x + 36 * u, hy + 58 * u),
               (x - 36 * u, hy + 58 * u)], fill=skin)
    # beard (square jaw)
    d.polygon([(x - 44 * u, hy + 2 * u), (x - 34 * u, hy + 30 * u), (x + 34 * u, hy + 30 * u),
               (x + 44 * u, hy + 2 * u), (x + 38 * u, hy + 62 * u), (x - 38 * u, hy + 62 * u)], fill=HAIR)
    # mouth (smirk / smile)
    mw = 16 + 8 * smile
    d.arc([x - mw * u, hy + 22 * u - 10 * smile * u, x + mw * u, hy + 40 * u],
          10, 170, fill=(150, 80, 70), width=max(2, int(4 * u)))
    # hair (slick back)
    d.chord([x - 47 * u, hy - 72 * u, x + 47 * u, hy - 5 * u], 180, 360, fill=HAIR)
    d.rectangle([x - 47 * u, hy - 40 * u, x - 38 * u, hy - 5 * u], fill=HAIR)
    d.rectangle([x + 38 * u, hy - 40 * u, x + 47 * u, hy - 5 * u], fill=HAIR)
    # brows + eyes
    for side in (-1, 1):
        ex = x + side * 18 * u
        d.line([(ex - 13 * u, hy - 20 * u), (ex + 13 * u, hy - 16 * u - side * 2 * u)], fill=HAIR,
               width=max(2, int(6 * u)))
        d.ellipse([ex - 10 * u, hy - 12 * u, ex + 10 * u, hy - 2 * u], fill=(250, 250, 250))
        px = ex + look * 5 * u
        d.ellipse([px - 4 * u, hy - 11 * u, px + 4 * u, hy - 3 * u], fill=INK)
    # nose
    d.line([(x + 2 * u, hy - 8 * u), (x + 6 * u, hy + 12 * u), (x - 3 * u, hy + 14 * u)],
           fill=skin_d, width=max(1, int(3 * u)))
    return hands


def draw_fly(d, x, y, u, t, big=False):
    flap = abs(math.sin(t * 70))
    wing = (210, 225, 240) if not big else (170, 230, 255)
    for side in (-1, 1):
        wx = x + side * 22 * u
        d.ellipse([wx - 26 * u, y - 34 * u - flap * 14 * u, wx + 26 * u, y - 4 * u],
                  outline=(120, 140, 160), fill=wing, width=max(1, int(2 * u)))
    body = (30, 30, 35) if not big else (30, 120, 110)
    d.ellipse([x - 16 * u, y - 14 * u, x + 16 * u, y + 30 * u], fill=body)
    for i in range(3):
        yy = y + 2 * u + i * 9 * u
        d.line([(x - 13 * u, yy), (x + 13 * u, yy)], fill=(70, 70, 80), width=max(1, int(2 * u)))
    d.ellipse([x - 14 * u, y - 26 * u, x + 14 * u, y - 4 * u], fill=body)
    for side in (-1, 1):
        ex = x + side * 9 * u
        d.ellipse([ex - 8 * u, y - 28 * u, ex + 8 * u, y - 12 * u], fill=(200, 30, 30))


def fly_path(t, cx, cy, rx, ry, speed=2.2):
    return (cx + math.cos(t * speed) * rx + math.sin(t * 7.3) * 8,
            cy + math.sin(t * speed * 1.3) * ry + math.cos(t * 5.1) * 8)


# ---------------------------------------------------------------- set pieces
def city_skyline(d, t, scroll, base_y, night=True, seed=1):
    rng = random.Random(seed)
    x = -(scroll % 2000)
    while x < W + 200:
        bw = rng.randint(70, 140)
        bh = rng.randint(180, 480)
        col = (28, 30, 45) if night else (120, 125, 140)
        d.rectangle([x, base_y - bh, x + bw, base_y], fill=col)
        for wy in range(int(base_y - bh + 15), int(base_y - 10), 26):
            for wx in range(int(x + 10), int(x + bw - 12), 22):
                if rng.random() < 0.55:
                    d.rectangle([wx, wy, wx + 10, wy + 14], fill=(250, 200, 90) if night else (180, 200, 220))
        x += bw + rng.randint(4, 20)


def explosion(d, cx, cy, age, size=1.0):
    if age < 0 or age > 1.6:
        return
    r = (40 + age * 220) * size
    k = age / 1.6
    for i, col in enumerate([(255, 90, 20), (255, 160, 40), (255, 235, 150)]):
        rr = r * (1 - i * 0.28)
        d.ellipse([cx - rr, cy - rr * 0.8, cx + rr, cy + rr * 0.8], fill=mix(col, (60, 50, 50), k))


def fire(d, x0, x1, base_y, t, seed, n=60):
    rng = random.Random(seed + int(t * FPS))
    for _ in range(n):
        x = rng.uniform(x0, x1)
        h = rng.uniform(20, 120)
        w = rng.uniform(10, 30)
        d.polygon([(x - w, base_y), (x + w, base_y), (x + rng.uniform(-8, 8), base_y - h)],
                  fill=rng.choice([(255, 120, 20), (255, 170, 40), (255, 220, 90)]))


# ---------------------------------------------------------------- scenes
EXPLOSIONS = [0.6, 2.0, 3.4, 4.6, 6.0, 7.0]  # seconds inside chase scene


def s_title(t, dur):
    img = Image.new("RGB", (W, H), (0, 0, 0))
    d = ImageDraw.Draw(img)
    k = ease(t / 1.5)
    text_c(d, (W / 2, H / 2 - 30), "THE GIGA", int(lerp(40, 78, k)), fill=mix((0, 0, 0), (240, 240, 240), k))
    text_c(d, (W / 2, H / 2 + 50), "MOVIE", int(lerp(40, 96, k)), fill=mix((0, 0, 0), (255, 200, 60), k))
    k2 = ease((t - 1.8) / 1.0)
    text_c(d, (W / 2, H / 2 + 150), "a film drawn entirely with code", 24, fill=mix((0, 0, 0), (160, 160, 160), k2))
    return fade(img, min(1, (dur - t) / 0.5))


def s_read(t, dur):
    img = Image.new("RGB", (W, H))
    vgrad(img, (150, 150, 150), (70, 70, 70))
    d = ImageDraw.Draw(img)
    zoom = lerp(1.9, 1.7, t / dur)
    x, y = W / 2, H + 210 * zoom
    fx, fy = fly_path(t, W / 2, 210, 250, 90)
    look = max(-1, min(1, (fx - x) / 150)) if t > 3.5 else 0
    hands = draw_chad(d, x, y, zoom, t, "read", look=look, smile=0.3)
    draw_book(d, (hands[0][0] + hands[1][0]) / 2, hands[0][1] - 10 * zoom, zoom)
    draw_fly(d, fx, fy, 1.4, t)
    img = gray(img)
    caption(img, "Chad was reading." if t < 3.5 else "Then came... the fly.")
    return fade(img, min(1, t / 0.5))


def s_walk(t, dur):
    img = Image.new("RGB", (W, H))
    vgrad(img, (190, 200, 215), (150, 160, 175), 0, 420)
    d = ImageDraw.Draw(img)
    scroll = t * 160
    rng = random.Random(3)
    hx = -(scroll % 900)
    for i in range(6):  # houses
        bx = hx + i * 300 + rng.randint(0, 40)
        d.rectangle([bx, 280, bx + 200, 420], fill=(200, 195, 185))
        d.polygon([(bx - 15, 280), (bx + 100, 200), (bx + 215, 280)], fill=(90, 80, 75))
        d.rectangle([bx + 85, 345, bx + 120, 420], fill=(80, 60, 50))
        d.rectangle([bx + 25, 310, bx + 65, 345], fill=(170, 200, 220))
        d.rectangle([bx + 140, 310, bx + 180, 345], fill=(170, 200, 220))
        tx = bx + 255
        d.rectangle([tx - 6, 330, tx + 6, 420], fill=(90, 70, 50))
        d.ellipse([tx - 45, 250, tx + 45, 350], fill=(90, 120, 80))
    d.rectangle([0, 420, W, H], fill=(120, 150, 100))
    d.polygon([(250, 420), (470, 420), (W + 150, H), (-150, H)], fill=(200, 200, 195))
    for i in range(12):  # sidewalk joints scroll toward camera
        k = ((i / 12) + t * 0.35) % 1
        yy = 420 + (H - 420) * k * k
        half = lerp(110, 510, k * k)
        d.line([(W / 2 - half, yy), (W / 2 + half, yy)], fill=(160, 160, 155), width=2)
    lunge = ease((t - 4.5) / 0.6)
    x = W / 2 + lunge * 80
    y = H - 60
    u = 1.15
    pose = "read" if t < 4.5 else "swat"
    fx, fy = fly_path(t, W / 2 + 120, 330, 160, 70, 2.8)
    hands = draw_chad(d, x, y, u, t, pose, walk=1.0 if t < 4.5 else 0.3, look=1 if t > 3 else 0)
    if pose == "read":
        draw_book(d, (hands[0][0] + hands[1][0]) / 2, hands[0][1] - 10 * u, u)
    draw_fly(d, fx, fy, 1.2, t)
    img = gray(img)
    if t > 4.5:
        caption(img, "BZZZZZZ.")
    return img


def s_chase(t, dur):
    img = Image.new("RGB", (W, H))
    vgrad(img, (20, 15, 40), (120, 50, 30))
    d = ImageDraw.Draw(img)
    city_skyline(d, t, t * 60, 640, seed=7)
    for i, et in enumerate(EXPLOSIONS):
        explosion(d, 120 + (i * 211) % 480, 420 + (i * 97) % 160, t - et, 1.2)
    d.rectangle([0, 640, W, H], fill=(50, 40, 45))
    for i in range(10):
        lx = (i * 140 - t * 600) % (W + 140) - 70
        d.rectangle([lx, 760, lx + 70, 770], fill=(230, 200, 80))
    fire(d, 0, W, 645, t, 11, 40)
    x = W * 0.42 + math.sin(t * 1.3) * 30
    draw_chad(d, x, H - 40, 1.05, t, "run", walk=2.0, look=1)
    fx, fy = fly_path(t, W * 0.78, 330, 60, 50, 4)
    draw_fly(d, fx, fy, 1.5, t)
    amt = 0
    for et in EXPLOSIONS:
        if 0 <= t - et < 0.5:
            amt = max(amt, 14 * (1 - (t - et) / 0.5))
    img = shake(img, amt, t)
    caption(img, "The chase was ON.")
    return img


def s_giant(t, dur):
    img = Image.new("RGB", (W, H))
    vgrad(img, (60, 70, 100), (180, 140, 120))
    d = ImageDraw.Draw(img)
    grow = ease(t / 2.0)
    u = lerp(0.6, 1.55, grow)
    base = H - 40
    city_skyline(d, 0, 300, 560, night=False, seed=4)
    draw_chad(d, W / 2, base + 60 * grow, u, t, "flex" if t < 3.5 else "swat",
              look=math.sin(t * 2), smile=0.5)
    # tiny buildings in front to sell the scale
    rng = random.Random(9)
    x = -20
    while x < W:
        bw, bh = rng.randint(50, 90), rng.randint(60, 160)
        d.rectangle([x, base - bh + 40, x + bw, H], fill=(70, 75, 90))
        for wy in range(int(base - bh + 50), H, 18):
            for wx in range(x + 6, x + bw - 8, 14):
                d.rectangle([wx, wy, wx + 6, wy + 9], fill=(200, 210, 230))
        x += bw + 6
    fx, fy = fly_path(t, W / 2, 230, 280, 80, 3)
    draw_fly(d, fx, fy, 1.6, t)
    img = shake(img, 6 * abs(math.sin(t * 3)) if t > 2 else 0, t)
    caption(img, "So Chad became GIGA." if t < 3.5 else "Still missed the fly.")
    return img


def s_burger(t, dur):
    img = Image.new("RGB", (W, H))
    vgrad(img, (150, 40, 35), (90, 25, 20), 0, 560)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 560, W, H], fill=(70, 55, 50))
    for i in range(0, W, 60):
        d.line([(i, 560), (i - 120, H)], fill=(60, 47, 42), width=2)
    d.rounded_rectangle([90, 60, W - 90, 170], 18, fill=(255, 200, 40))
    text_c(d, (W / 2, 115), "BURGER BARN", 56, fill=(150, 30, 20))
    for i in range(3):  # menu boards
        bx = 110 + i * 175
        d.rectangle([bx, 210, bx + 150, 320], fill=(30, 30, 30))
        draw_burger(d, bx + 75, 255, 0.9)
        d.text((bx + 50, 290), "$%d" % (3 + i * 2), font=font(20), fill=(255, 255, 255))
    d.rectangle([0, 470, W, 520], fill=(200, 160, 110))  # counter
    x = W * 0.4
    hands = draw_chad(d, x, H - 30, 1.1, t, "offer", look=1, smile=ease((t - 5) / 1))
    bx, by = hands[1]
    draw_burger(d, bx + 15, by - 30, 1.0)
    # fly grows, then shrinks into a happy buddy
    big = ease((t - 2.2) / 1.0) * (1 - ease((t - 5.0) / 0.8))
    land = ease((t - 5.6) / 1.2)
    fx0, fy0 = fly_path(t, W * 0.72, 330, 50, 40, 3)
    fx = lerp(fx0, bx + 15, land)
    fy = lerp(fy0, by - 70, land)
    draw_fly(d, fx, fy, lerp(1.3, 5.0, big), t, big=big > 0.3)
    if land > 0.95:
        for i in range(3):
            hy = by - 120 - ((t * 60 + i * 30) % 90)
            hx = bx + 15 + (i - 1) * 30
            d.polygon([(hx, hy + 12), (hx - 12, hy), (hx - 6, hy - 8), (hx, hy - 3),
                       (hx + 6, hy - 8), (hx + 12, hy)], fill=(255, 90, 120))
    if t < 2.2:
        cap = "Chad offered a peace burger."
    elif t < 5.0:
        cap = "The fly... got BIGGER?!"
    else:
        cap = "Friends now."
    caption(img, cap)
    return img


def s_drive(t, dur):
    img = Image.new("RGB", (W, H))
    vgrad(img, (110, 150, 200), (220, 200, 170), 0, 600)
    d = ImageDraw.Draw(img)
    city_skyline(d, t, t * 90, 600, night=False, seed=12)
    d.rectangle([0, 600, W, H], fill=(60, 60, 65))
    for i in range(8):
        lx = (i * 160 - t * 500) % (W + 160) - 80
        d.rectangle([lx, 735, lx + 80, 745], fill=(240, 240, 240))
    arrive = ease((t - 3.5) / 1.5)
    if arrive > 0:  # bookstore slides in
        sx = lerp(W + 50, 380, arrive)
        d.rectangle([sx, 300, sx + 330, 600], fill=(230, 220, 200))
        d.rectangle([sx, 300, sx + 330, 360], fill=(40, 90, 160))
        text_c(d, (sx + 165, 330), "BOOKS", 40)
        d.rectangle([sx + 30, 390, sx + 300, 600], fill=(140, 180, 200))
    cx = 230 + math.sin(t * 2) * 6
    cy = 700 + abs(math.sin(t * 14)) * 3
    d.rounded_rectangle([cx - 190, cy - 60, cx + 190, cy + 40], 30, fill=(200, 30, 40))
    d.polygon([(cx - 110, cy - 60), (cx - 70, cy - 140), (cx + 80, cy - 140), (cx + 130, cy - 60)],
              fill=(180, 25, 35))
    d.polygon([(cx - 95, cy - 65), (cx - 62, cy - 128), (cx + 70, cy - 128), (cx + 112, cy - 65)],
              fill=(170, 210, 230))
    # Chad's head in the window
    hx, hy = cx + 5, cy - 95
    d.ellipse([hx - 25, hy - 32, hx + 25, hy + 25], fill=SKIN)
    d.chord([hx - 27, hy - 38, hx + 27, hy - 2], 180, 360, fill=HAIR)
    d.polygon([(hx - 25, hy + 2), (hx + 25, hy + 2), (hx + 20, hy + 30), (hx - 20, hy + 30)], fill=HAIR)
    d.ellipse([hx + 6, hy - 12, hx + 14, hy - 4], fill=INK)
    for wxo in (-110, 110):
        wx, wy = cx + wxo, cy + 40
        d.ellipse([wx - 38, wy - 38, wx + 38, wy + 38], fill=(25, 25, 25))
        d.ellipse([wx - 18, wy - 18, wx + 18, wy + 18], fill=(170, 170, 170))
        a = -t * 20
        d.line([(wx + math.cos(a) * 18, wy + math.sin(a) * 18),
                (wx - math.cos(a) * 18, wy - math.sin(a) * 18)], fill=(80, 80, 80), width=4)
    draw_fly(d, cx - 40 + math.sin(t * 4) * 10, cy - 105, 0.9, t)
    caption(img, "Road trip." if t < 3.5 else "Destination: the bookstore.")
    return img


def s_store(t, dur):
    img = Image.new("RGB", (W, H), (235, 230, 220))
    d = ImageDraw.Draw(img)
    rng = random.Random(21)
    for col in range(3):
        sx = 20 + col * 235
        d.rectangle([sx, 120, sx + 210, 700], fill=(120, 80, 50))
        for row in range(6):
            sy = 140 + row * 92
            bx = sx + 10
            while bx < sx + 198:
                bw = rng.randint(10, 22)
                bh = rng.randint(55, 78)
                d.rectangle([bx, sy + 80 - bh, bx + bw - 2, sy + 80],
                            fill=rng.choice([(180, 40, 40), (40, 80, 150), (60, 130, 70), (220, 180, 60),
                                             (100, 60, 120), (230, 230, 230)]))
                bx += bw
            d.rectangle([sx, sy + 80, sx + 210, sy + 90], fill=(90, 60, 35))
    for i in range(5):
        d.rectangle([60 + i * 140, 30, 140 + i * 140, 45], fill=(255, 255, 250))
    d.rectangle([0, 700, W, H], fill=(170, 150, 130))
    u = lerp(1.25, 1.45, ease(t / dur))
    x, y = W / 2, H + 20
    hands = draw_chad(d, x, y, u, t, "read", smile=1.0)
    draw_book(d, (hands[0][0] + hands[1][0]) / 2, hands[0][1] - 10 * u, u)
    draw_fly(d, x + 105 * u, y - 400 * u + math.sin(t * 3) * 4, 0.9, t)
    gk = ease((t - 3.0) / 1.5)
    if gk > 0:
        img = Image.blend(img, gray(img), gk)
    caption(img, "Found another copy." if t < 3.5 else "THE END.")
    return fade(img, min(1, (dur - t) / 0.6))


def s_credits(t, dur):
    img = Image.new("RGB", (W, H), (0, 0, 0))
    d = ImageDraw.Draw(img)
    lines = [("STARRING", 26, (150, 150, 150)), ("CHAD", 60, (255, 255, 255)), ("", 30, None),
             ("AND", 26, (150, 150, 150)), ("THE FLY", 60, (255, 255, 255)), ("", 60, None),
             ("every pixel & sound", 26, (255, 200, 60)), ("made with code", 26, (255, 200, 60))]
    y = H * 0.55 - t * 90
    for s, sz, col in lines:
        if col:
            text_c(d, (W / 2, y), s, sz, fill=col)
        y += sz + 30
    draw_fly(d, W / 2 + math.sin(t * 2) * 200, 120 + math.cos(t * 3) * 30, 1.2, t)
    return fade(img, min(1, t / 0.5, (dur - t) / 0.8))


SCENES = [(s_title, 4), (s_read, 7), (s_walk, 7), (s_chase, 8), (s_giant, 7),
          (s_burger, 9), (s_drive, 6), (s_store, 7), (s_credits, 6)]
FLY_SCENES = {"s_read", "s_walk", "s_chase", "s_giant", "s_burger", "s_drive"}
ACTION_SCENES = {"s_chase", "s_giant"}


# ---------------------------------------------------------------- audio
def build_audio(path):
    sr = 44100
    total = sum(dur for _, dur in SCENES)
    n = int(total * sr)
    t = np.arange(n) / sr
    out = np.zeros(n)

    starts, acc = {}, 0.0
    for fn, dur in SCENES:
        starts[fn.__name__] = (acc, acc + dur)
        acc += dur

    def mask(names, fade_s=0.3):
        m = np.zeros(n)
        for nm in names:
            a, b = starts[nm]
            m = np.maximum(m, np.clip(np.minimum((t - a) / fade_s, (b - t) / fade_s), 0, 1))
        return m

    # pad: Am - F - C - G, 2s each
    chords = [(220.0, 261.63, 329.63), (174.61, 220.0, 261.63), (261.63, 329.63, 392.0), (196.0, 246.94, 293.66)]
    idx = (t // 2).astype(int) % 4
    for v in range(3):
        f = np.array([c[v] for c in chords])[idx]
        phase = np.cumsum(2 * np.pi * f / sr)
        out += 0.05 * (np.sin(phase) + 0.3 * np.sin(2 * phase))
    out *= np.clip(np.minimum(t / 2, (total - t) / 3), 0, 1)

    # drums at 120 bpm (after the title)
    beat = 0.5
    act = mask(ACTION_SCENES)
    for bt in np.arange(4.0, total - 6, beat):
        i0 = int(bt * sr)
        ln = int(0.35 * sr)
        tt = np.arange(min(ln, n - i0)) / sr
        kick = np.sin(2 * np.pi * (40 * tt + 80 * (1 - np.exp(-tt * 25)) / 25)) * np.exp(-tt * 12)
        out[i0:i0 + len(tt)] += 0.45 * kick
        beat_no = int(round((bt - 4.0) / beat))
        if beat_no % 2 == 1 and act[i0] > 0.5:
            sn = np.random.default_rng(beat_no).uniform(-1, 1, len(tt)) * np.exp(-tt * 18)
            out[i0:i0 + len(tt)] += 0.25 * sn

    # explosions (low rumbles)
    rng = np.random.default_rng(5)
    a0 = starts["s_chase"][0]
    for et in EXPLOSIONS:
        i0 = int((a0 + et) * sr)
        ln = int(1.2 * sr)
        noise = rng.uniform(-1, 1, ln)
        for _ in range(3):  # cheap low-pass
            noise = np.convolve(noise, np.ones(40) / 40, mode="same")
        noise *= np.exp(-np.arange(ln) / sr * 3)
        out[i0:i0 + ln] += 2.5 * noise[: n - i0]

    # fly buzz: detuned saw with wobble
    fm = 190 + 25 * np.sin(2 * np.pi * 6 * t) + 10 * np.sin(2 * np.pi * 0.7 * t)
    ph = np.cumsum(fm / sr)
    saw = 2 * (ph % 1) - 1
    out += 0.05 * saw * mask(FLY_SCENES) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.9 * t) ** 2)

    out /= max(1e-6, np.abs(out).max()) / 0.9
    pcm = (out * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())


# ---------------------------------------------------------------- render
def main():
    wav = os.path.join(OUT_DIR, "audio.wav")
    mp4 = os.path.join(OUT_DIR, "giga_movie.mp4")
    build_audio(wav)
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
           "-r", str(FPS), "-i", "-", "-i", wav, "-c:v", "libx264", "-pix_fmt", "yuv420p",
           "-crf", "20", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", mp4]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for fn, dur in SCENES:
        for f in range(int(dur * FPS)):
            img = fn(f / FPS, dur)
            proc.stdin.write(img.tobytes())
        print("rendered", fn.__name__)
    proc.stdin.close()
    proc.wait()
    os.remove(wav)
    print("done:", mp4)


if __name__ == "__main__":
    main()
