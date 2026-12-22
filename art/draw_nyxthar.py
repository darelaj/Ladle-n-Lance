"""Draws assets/illustrations/nyxthar.png (180x200): the picture of a story page that has none of its own.
Run: python art/draw_nyxthar.py"""
import math
import random
from pathlib import Path
from PIL import Image

W, H = 90, 100  # drawn at half size: chunky pixels like the rest of the book
OUT = Path(__file__).parent.parent / 'assets/illustrations/nyxthar.png'
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


SKY = [rgb(c) for c in ('#1d1838', '#2b1f4a', '#472a5c', '#713a63', '#a84d58', '#dd7a47', '#f4b35c')]
SKIN = [rgb(c) for c in ('#1a1626', '#2a2438', '#3b344c', '#514962', '#6b627a')]
DARK = rgb('#120d1a')
EMBER = [rgb(c) for c in ('#7c2320', '#c2442c', '#ee8a3a', '#ffcf6b', '#fff3c4')]
im = Image.new('RGB', (W, H))
px = im.load()


def shade(ramp, t, x, y):
    """Pick from a ramp by t in 0..1, dithering between neighbours."""
    v = max(0, min(0.999, t)) * (len(ramp) - 1)
    i = int(v)
    return ramp[min(len(ramp) - 1, i + (v - i > (BAYER[y % 4][x % 4] + 0.5) / 16))]


for y in range(H):
    for x in range(W):
        px[x, y] = shade(SKY, (y / 82) ** 2.2, x, y)

rnd = random.Random(7)
for _ in range(34):
    x, y = rnd.randrange(W), rnd.randrange(46)
    px[x, y] = rgb('#f3e4bf') if rnd.random() < 0.4 else rgb('#8d7aa8')

# the head: a dark moon, lit from the ember below
CX, CY, R = 45, 40, 33
craters = [(27, 23, 4), (63, 20, 5), (50, 14, 2), (70, 38, 3), (19, 40, 3)]
for y in range(H):
    for x in range(W):
        d = math.hypot(x + 0.5 - CX, y + 0.5 - CY)
        if d > R:
            continue
        t = 0.38 + 0.42 * (y - CY) / R + 0.12 * (d / R)
        for cx, cy, cr in craters:
            c = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
            if c < cr:
                t -= 0.2 if y < cy + 1 else 0.08
        px[x, y] = SKIN[0] if d > R - 1.3 else shade(SKIN, t, x, y)

# sleepy eyes: a heavy lid over a glowing slit
for ex in (31, 59):
    for y in range(29, 39):
        for x in range(ex - 7, ex + 8):
            e = ((x - ex) / 7) ** 2 + ((y - 34) / 4.6) ** 2
            if e <= 1:
                px[x, y] = DARK if y in (33, 34) or e > 0.72 else SKIN[2] if y < 33 else EMBER[3]
    for y in range(35, 38):
        px[ex, y] = DARK
        px[ex + 1, y] = DARK

# the wide mouth, with the swallowed sun inside
for y in range(42, 68):
    for x in range(W):
        u = (x + 0.5 - CX) / 25
        if abs(u) >= 1:
            continue
        top = 50 - 5 * u * u
        low = 50 + 15 * math.sqrt(1 - u * u) - 5 * u * u
        if not top <= y <= low:
            continue
        d = math.hypot(x + 0.5 - CX, (y + 0.5 - 60) * 1.1)
        glow = 1 - d / 17
        px[x, y] = shade([DARK] + EMBER, glow * 1.25, x, y) if glow > 0 else DARK
        if y - top < 1 or low - y < 1:
            px[x, y] = SKIN[0]
for i, x0 in enumerate(range(24, 66, 6)):
    u = (x0 + 2.5 - CX) / 25
    top = round(50 - 5 * u * u) + 1
    for k in range(3 + i % 2):
        for x in range(x0 + k // 2, x0 + 5 - k // 2):
            px[x, top + k] = rgb('#e9d9b4') if k < 2 else rgb('#b99f7d')

# hills and the little kingdom
for x in range(W):
    far = 86 + 2.5 * math.sin(x / 9)
    near = 92 + 2 * math.sin(x / 6 + 2)
    for y in range(H):
        if y >= near:
            px[x, y] = rgb('#171126')
        elif y >= far:
            px[x, y] = rgb('#2e1c3a')


def tower(x, w, top, roof):
    for y in range(top, 96):
        for i in range(w):
            px[x + i, y] = rgb('#171126')
    for k in range(roof):
        for i in range(x - 1 + k * (w + 2) // (2 * roof), x + w + 1 - k * (w + 2) // (2 * roof)):
            px[i, top - 1 - k] = rgb('#3a1a2c')


for args in ((38, 5, 81, 5), (44, 7, 84, 4), (52, 4, 79, 6), (30, 6, 88, 3), (59, 6, 89, 3), (12, 5, 90, 3), (73, 6, 89, 3)):
    tower(*args)
for x, y in ((40, 84), (46, 88), (49, 88), (53, 83), (32, 91), (61, 92), (14, 93), (75, 92), (40, 90), (53, 90)):
    px[x, y] = EMBER[3]
    px[x, y + 1] = EMBER[2]

im.resize((180, 200), Image.NEAREST).save(OUT, optimize=True)
