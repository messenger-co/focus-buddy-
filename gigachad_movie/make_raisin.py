"""Giga eating random raisin, remade with code (15 s, vertical).

Run:  python3 make_raisin.py [out.mp4] [--preview]
"""
import math
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw

from make_movie import circ, ease, font, lerp, rnd, text

W, H, FPS = 540, 960, 30
DUR = 15.14
SR = 22050

SKIN = (175, 175, 175)
SHADE = (120, 120, 120)
HAIR = (35, 35, 35)
BEARD = (45, 45, 45)

# (start, expression, mouth, hand) keyframes, taken from the original clip
#   eyes: open, wide, shut, squint, down, up
#   mouth: bite, chew, puff, open, smile, scream, closed
#   hand: none, food, egg, thumb, glass, pick
KEYS = [
    (0.0, "shut", "bite", "food", 0),
    (1.2, "squint", "chew", "none", 0),
    (1.9, "wide", "puff", "none", 0),
    (2.5, "open", "open", "egg", 0),
    (3.2, "squint", "bite", "egg", 0),
    (3.8, "wide", "puff", "none", 0),
    (4.4, "wide", "smile", "thumb", 0),
    (5.0, "down", "closed", "none", 0),
    (5.7, "down", "open", "glass", 0),
    (6.3, "shut", "puff", "glass", 0),
    (7.0, "shut", "chew", "none", -0.25),
    (8.2, "wide", "closed", "none", 0),
    (8.8, "wide", "scream", "none", 0),
    (10.7, "down", "closed", "pick", 0),
    (11.4, "shut", "bite", "food", 0),
    (12.0, "shut", "chew", "none", 0),
    (12.6, "squint", "smile", "none", 0),
    (13.9, "squint", "smile", "thumb", 0),
]
BITES = [0.3, 1.5, 3.3, 6.4, 7.4, 11.5, 12.1, 12.5]


def state(t):
    cur = KEYS[0]
    for k in KEYS:
        if t >= k[0]:
            cur = k
    return cur


_bg = None


def foliage():
    global _bg
    if _bg is None:
        im = Image.new("RGB", (W, H), (60, 60, 60))
        d = ImageDraw.Draw(im)
        for i in range(900):
            x, y = rnd(i) * W, rnd(i + 0.5) * H
            g = int(70 + rnd(i * 3.1) * 150)
            r = 8 + rnd(i * 7.7) * 18
            a = rnd(i * 2.3) * math.pi
            dx, dy = math.cos(a) * r, math.sin(a) * r
            d.polygon([(x - dx, y - dy), (x - dy * 0.4, y + dx * 0.4), (x + dx, y + dy), (x + dy * 0.4, y - dx * 0.4)],
                      fill=(g, g, g))
        d.polygon([(0, 0), (120, 0), (40, 160)], fill=(30, 30, 30))
        _bg = im
    return _bg.copy()


def face(d, cx, cy, s, eyes, mouth, t, tilt=0.0):
    """Big close-up face. (cx, cy) = face center."""
    cy += tilt * 120
    # hair + head
    d.ellipse([cx - 95 * s, cy - 150 * s, cx + 95 * s, cy + 120 * s], fill=SKIN)
    d.chord([cx - 95 * s, cy - 165 * s, cx + 95 * s, cy - 30 * s], 180, 360, fill=HAIR)
    d.polygon([(cx - 95 * s, cy - 95 * s), (cx - 100 * s, cy - 20 * s), (cx - 80 * s, cy - 70 * s)], fill=HAIR)
    d.polygon([(cx + 95 * s, cy - 95 * s), (cx + 100 * s, cy - 20 * s), (cx + 80 * s, cy - 70 * s)], fill=HAIR)
    # beard
    puff = 14 * s if mouth == "puff" else 0
    d.polygon([(cx - 95 * s - puff, cy), (cx - 85 * s - puff, cy + 90 * s), (cx - 40 * s, cy + 150 * s),
               (cx, cy + 165 * s), (cx + 40 * s, cy + 150 * s), (cx + 85 * s + puff, cy + 90 * s),
               (cx + 95 * s + puff, cy), (cx + 55 * s, cy + 40 * s), (cx - 55 * s, cy + 40 * s)], fill=BEARD)
    # nose
    d.polygon([(cx, cy - 40 * s), (cx - 16 * s, cy + 18 * s), (cx + 16 * s, cy + 18 * s)], fill=SHADE)
    # eyes
    for side in (-1, 1):
        ex, ey = cx + side * 42 * s, cy - 50 * s
        if eyes in ("shut", "squint"):
            h = 1 if eyes == "shut" else 5
            d.line([ex - 18 * s, ey, ex + 18 * s, ey - h * s], fill=(20, 20, 20), width=int(4 * s))
            d.line([ex - 22 * s, ey - 20 * s, ex + 20 * s, ey - 14 * s], fill=HAIR, width=int(6 * s))
        else:
            r = 15 if eyes == "wide" else 10
            d.ellipse([ex - 18 * s, ey - r * s, ex + 18 * s, ey + r * s], fill=(240, 240, 240))
            py = {"down": 5, "up": -5}.get(eyes, 0)
            circ(d, ex, ey + py * s, 6 * s, (20, 20, 20))
            by = ey - (r + 14) * s
            d.line([ex - 22 * s, by, ex + 20 * s, by - (6 if eyes == "wide" else 2) * s], fill=HAIR, width=int(7 * s))
    # mouth
    my = cy + 62 * s
    chew = abs(math.sin(t * 12))
    if mouth == "bite":
        d.ellipse([cx - 28 * s, my - 18 * s, cx + 28 * s, my + 18 * s], fill=(50, 20, 20))
        d.rectangle([cx - 22 * s, my - 18 * s, cx + 22 * s, my - 8 * s], fill=(235, 235, 235))
    elif mouth == "chew":
        h = 4 + chew * 10
        d.ellipse([cx - 22 * s, my - h * s, cx + 22 * s, my + h * s], fill=(60, 25, 25))
    elif mouth == "puff":
        d.ellipse([cx - 12 * s, my - 10 * s, cx + 12 * s, my + 10 * s], fill=(90, 50, 50))
        for side in (-1, 1):
            circ(d, cx + side * 62 * s, my - 10 * s, 22 * s, (190, 190, 190))
    elif mouth == "open":
        d.ellipse([cx - 26 * s, my - 22 * s, cx + 26 * s, my + 22 * s], fill=(50, 20, 20))
    elif mouth == "scream":
        d.ellipse([cx - 40 * s, my - 30 * s, cx + 40 * s, my + 55 * s], fill=(30, 10, 10))
        d.rectangle([cx - 32 * s, my - 26 * s, cx + 32 * s, my - 16 * s], fill=(235, 235, 235))
    elif mouth == "smile":
        d.chord([cx - 34 * s, my - 22 * s, cx + 34 * s, my + 18 * s], 0, 180, fill=(235, 235, 235))
    else:
        d.line([cx - 22 * s, my, cx + 22 * s, my], fill=(25, 25, 25), width=int(4 * s))


def body(d, cx, top, s):
    d.rectangle([cx - 30 * s, top - 40 * s, cx + 30 * s, top + 20 * s], fill=SKIN)
    d.polygon([(cx - 260 * s, top + 60 * s), (cx - 130 * s, top), (cx + 130 * s, top),
               (cx + 260 * s, top + 60 * s), (cx + 270 * s, H), (cx - 270 * s, H)], fill=SKIN)
    for side in (-1, 1):
        d.arc([cx + (side * 120 - 110) * s, top + 90 * s, cx + (side * 120 + 110) * s, top + 260 * s],
              0, 180, fill=SHADE, width=int(5 * s))
    d.line([cx, top + 110 * s, cx, H], fill=SHADE, width=int(4 * s))
    for i in range(3):
        yy = top + (300 + i * 70) * s
        d.line([cx - 50 * s, yy, cx + 50 * s, yy], fill=SHADE, width=int(3 * s))


def hand(d, x, y, s, thumb=False):
    d.rounded_rectangle([x - 55 * s, y - 40 * s, x + 55 * s, y + 50 * s], radius=int(25 * s), fill=(185, 185, 185))
    for i in range(4):
        d.line([x - 50 * s, y - 25 * s + i * 20 * s, x + 30 * s, y - 25 * s + i * 20 * s], fill=SHADE, width=int(3 * s))
    if thumb:
        d.rounded_rectangle([x - 20 * s, y - 120 * s, x + 18 * s, y - 30 * s], radius=int(18 * s), fill=(185, 185, 185))
    d.line([x, y + 50 * s, x + 40 * s, H], fill=(185, 185, 185), width=int(60 * s))


def raisin(d, x, y, s):
    d.ellipse([x - 14 * s, y - 10 * s, x + 14 * s, y + 10 * s], fill=(40, 30, 35))
    d.arc([x - 8 * s, y - 6 * s, x + 6 * s, y + 4 * s], 200, 340, fill=(90, 80, 85), width=2)


def bowl(d, x, y, s, t, head=True, scream=False):
    """Glass bowl of raisins with a goofy cartoon head popping out."""
    if head:
        hx, hy = x, y - 160 * s
        d.rectangle([hx - 30 * s, hy, hx + 30 * s, y - 40 * s], fill=(235, 235, 235))
        d.ellipse([hx - 70 * s, hy - 110 * s, hx + 70 * s, hy + 60 * s], fill=(245, 245, 245), outline=(20, 20, 20), width=3)
        for side in (-1, 1):
            circ(d, hx + side * 28 * s, hy - 45 * s, 10 * s, (255, 255, 255))
            circ(d, hx + side * 28 * s, hy - 45 * s, 4 * s, (20, 20, 20))
            d.line([hx + side * 12 * s, hy - 62 * s, hx + side * 45 * s, hy - 70 * s], fill=(20, 20, 20), width=3)
        mh = 38 if scream or int(t * 6) % 2 else 28
        d.ellipse([hx - 30 * s, hy - 10 * s, hx + 30 * s, hy + mh * s], fill=(40, 20, 20), outline=(20, 20, 20), width=2)
        d.rectangle([hx - 22 * s, hy - 8 * s, hx + 22 * s, hy], fill=(255, 255, 255))
    d.polygon([(x - 110 * s, y - 60 * s), (x + 110 * s, y - 60 * s), (x + 80 * s, y + 60 * s), (x - 80 * s, y + 60 * s)],
              fill=(150, 155, 160))
    for i in range(14):
        raisin(d, x - 90 * s + rnd(i) * 180 * s, y - 55 * s + rnd(i + 4) * 25 * s, s)
    d.line([x - 90 * s, y - 40 * s, x - 65 * s, y + 40 * s], fill=(230, 230, 235), width=int(6 * s))


def frame(t):
    st, eyes, mouth, hnd, tilt = state(t)
    im = foliage()
    d = ImageDraw.Draw(im)
    s = 1.35
    zoom = 1.0 + 0.15 * ease((t - 8.8) / 0.3) if 8.8 <= t < 10.7 else 1.0
    if t >= 12.6:
        s = lerp(1.35, 1.0, ease((t - 12.6) / 1.0))
    s *= zoom
    cx = W / 2 + math.sin(t * 1.7) * 6
    cy = 330 + (1 - s / 1.35) * 140
    body(d, cx, cy + 170 * s, s)
    face(d, cx, cy, s, eyes, mouth, t, tilt)
    show_bowl = 4.4 <= t < 11.4
    if show_bowl:
        bx = lerp(620, 430, ease((t - 4.4) / 0.6))
        bowl(d, bx, 870, 1.0, t, scream=t >= 8.8)
    if t >= 12.6:
        bowl(d, 470, 880, 0.9, t, head=False)
    my = cy + 62 * s + tilt * 120
    if hnd == "food":
        hand(d, cx - 20 * s, my + 40 * s, s)
        raisin(d, cx, my, s * 1.4)
    elif hnd == "egg":
        hand(d, cx - 40 * s, my + 70 * s, s)
        d.ellipse([cx - 10 * s, my - 5 * s, cx + 26 * s, my + 40 * s], fill=(245, 245, 240))
    elif hnd == "thumb":
        hand(d, 110, 820, 1.0, thumb=True)
    elif hnd == "glass":
        hand(d, cx + 120 * s, my + 160 * s, s)
        d.rectangle([cx + 40 * s, my - 10 * s, cx + 150 * s, my + 200 * s], outline=(230, 230, 235), width=6)
    elif hnd == "pick":
        hand(d, 330, 780, 1.0)
        raisin(d, 330, 745, 1.4)
    for b in BITES:
        if b <= t < b + 0.35 and t < 7.0 and 6.3 <= b:
            for i in range(25):
                a = rnd(i) * math.pi - math.pi
                r = (t - b) * 900 * rnd(i + 2)
                circ(d, cx + math.cos(a) * r, my + math.sin(a) * r * 0.5, 4, (230, 230, 240))
    if 8.8 <= t < 10.7:
        k = 0.55 if not (9.5 <= t < 10.1) else 0.0
        dark = Image.new("RGB", (W, H), (0, 0, 0))
        im = Image.blend(im, dark, k)
        if 9.5 <= t < 10.1:
            red = Image.new("RGB", (W, H), (200, 0, 0))
            im = Image.blend(im.convert("L").convert("RGB"), red, 0.55)
            return im
    return im.convert("L").convert("RGB")


def audio(path):
    n = int(DUR * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    rng = np.random.default_rng(1)
    # "mmm" hums while chewing
    for a, b in [(1.2, 2.4), (3.8, 4.8), (7.0, 8.2), (12.0, 13.6)]:
        m = (t >= a) & (t < b)
        env = np.sin(np.pi * (t[m] - a) / (b - a))
        out[m] += 0.35 * env * np.sin(2 * np.pi * (130 + 20 * np.sin(t[m] * 6)) * t[m])
    # crunches
    for b in BITES:
        i0 = int(b * SR)
        seg = int(0.15 * SR)
        out[i0:i0 + seg] += rng.uniform(-1, 1, seg) * np.exp(-np.arange(seg) / SR * 30) * 0.6
    # scream
    m = (t >= 8.8) & (t < 10.7)
    out[m] += 0.5 * np.sign(np.sin(2 * np.pi * (220 + 60 * np.sin(t[m] * 30)) * t[m])) * np.exp(-(t[m] - 8.8) * 0.6)
    out[m] += 0.2 * rng.uniform(-1, 1, m.sum())
    # thumbs-up ding
    for a in (4.4, 13.9):
        m = (t >= a) & (t < a + 0.8)
        out[m] += 0.3 * np.sin(2 * np.pi * 880 * t[m]) * np.exp(-(t[m] - a) * 5)
    out /= max(1e-6, np.abs(out).max())
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((out * 30000).astype(np.int16).tobytes())


def main():
    out = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else "giga_raisin.mp4"
    if "--preview" in sys.argv:
        times = [k[0] + 0.3 for k in KEYS] + [9.7]
        sheet = Image.new("RGB", (135 * 10, 240 * 2))
        for i, T in enumerate(times):
            sheet.paste(frame(T).resize((135, 240)), ((i % 10) * 135, (i // 10) * 240))
        sheet.save(out)
        return
    wav = out + ".wav"
    audio(wav)
    p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                          "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", wav,
                          "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "veryfast",
                          "-c:a", "aac", "-shortest", out], stdin=subprocess.PIPE)
    for i in range(int(DUR * FPS)):
        p.stdin.write(frame(i / FPS).tobytes())
    p.stdin.close()
    p.wait()


if __name__ == "__main__":
    main()
