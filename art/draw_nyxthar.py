"""Draws the story pictures with Nyxthar (180x200) in assets/illustrations: story_intro.png, over the kingdom;
ending_eaten.png, with its mouth full; ending_feast.png, fed, with the sun back in the sky.
Run: python art/draw_nyxthar.py"""
import math
import random
from pathlib import Path
from PIL import Image

W, H = 90, 100  # drawn at half size: chunky pixels like the rest of the book
ASSETS = Path(__file__).parent.parent / 'assets'
OUT = ASSETS / 'illustrations'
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


def scene(sky, fade, curve, stars, low, mx, my, r, craters, base, slope):
    """The sky with its stars and the moon head, which every picture starts from."""
    for y in range(H):
        for x in range(W):
            px[x, y] = shade(sky, (y / fade) ** curve, x, y)

    rnd = random.Random(7)
    for _ in range(stars):
        x, y = rnd.randrange(W), rnd.randrange(low)
        px[x, y] = rgb('#f3e4bf') if rnd.random() < 0.4 else rgb('#8d7aa8')

    # the head: a dark moon, lit from below
    for y in range(H):
        for x in range(W):
            d = math.hypot(x + 0.5 - mx, y + 0.5 - my)
            if d > r:
                continue
            t = base + slope * (y - my) / r + 0.12 * (d / r)
            for cx, cy, cr in craters:
                c = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
                if c < cr:
                    t -= 0.2 if y < cy + 1 else 0.08
            px[x, y] = SKIN[0] if d > r - 1.3 else shade(SKIN, t, x, y)


# --- the opening
CX, CY = 45, 40
scene(SKY, 82, 2.2, 34, 46, CX, CY, 33, [(27, 23, 4), (63, 20, 5), (50, 14, 2), (70, 38, 3), (19, 40, 3)], 0.38, 0.42)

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

im.resize((180, 200), Image.NEAREST).save(OUT / 'story_intro.png', optimize=True)

# --- eaten: a bigger head, closer by, against the open night sky
scene(SKY, 190, 1.3, 60, 100, 45, 50, 42, [(24, 24, 5), (65, 20, 6), (47, 13, 3), (80, 42, 3), (11, 44, 3), (30, 85, 3), (62, 83, 4)], 0.5, 0.3)


def dot(x, y, c):
    if 0 <= x < W and 0 <= y < H:
        px[x, y] = c


def happy_eyes(xs, ey):
    """Closed eyes: thick arcs with a light edge."""
    for ex in xs:
        for x in range(ex - 8, ex + 9):
            y = round(ey - 5 * math.sqrt(1 - ((x - ex) / 8.5) ** 2))
            dot(x, y - 1, SKIN[4])
            dot(x, y, DARK)
            dot(x, y + 1, DARK)


def cheeks(xs, cy):
    """Round and rosy, with a fold under each."""
    for cx in xs:
        for y in range(cy - 11, cy + 11):
            for x in range(cx - 10, cx + 11):
                d = ((x + 0.5 - cx) / 10) ** 2 + ((y + 0.5 - cy) / 9) ** 2
                if d <= 1:
                    px[x, y] = shade([SKIN[3], SKIN[4], rgb('#8a5a70'), rgb('#a86a76')], 1.05 - d, x, y)
                if 0.84 < d <= 1 and y > cy:
                    px[x, y] = SKIN[1]


def shape(rows, x0, y0, colors):
    for j, row in enumerate(rows):
        for i, c in enumerate(row):
            if c != '.':
                dot(x0 + i, y0 + j, rgb(colors[c]))


happy_eyes((28, 62), 37)
cheeks((15, 75), 55)
# the shut mouth: one wide smiling line, a lip under it
for x in range(18, 73):
    y = round(66 - 8 * ((x - 45) / 27) ** 2)
    dot(x, y, DARK)
    dot(x, y + 1, DARK)
    if 26 < x < 64:
        dot(x, y + 2, SKIN[4])
for x, y in ((17, 56), (17, 57), (16, 55), (73, 56), (73, 57), (74, 55)):
    dot(x, y, DARK)

WOOD = {'k': '#2a1410', 'w': '#a8683a', 'l': '#d39a5c', 'd': '#6e3d22', 'g': '#f0c884'}
for i in range(18):  # the ladle's handle, then its bowl
    shape(['kldk'], 33 - i // 3, 66 + i, WOOD)
shape(['..kkkkkkkk..', '.klggllllwk.', 'kddddddddddk', 'klwwwwwwwwdk', 'klwwwwwwwwdk', '.klwwwwwwdk.', '..kwwwwwdk..', '...kkkkkk...'], 21, 83, WOOD)
BOOT = {'k': '#24100e', 'b': '#8a4a2a', 'l': '#b86c3c', 'd': '#5e2e1e', 's': '#3a2018', 'y': '#e9d9b4'}
shape(['kkkkkkkkkk....', 'kllbbybbdk....', '.klbbybbdk....', '.klbybbbdk....', '.klbbybbdk....', '.klbybbbdk....', '.klbbybbdkkk..',
       '.klbbbbbbbbbkk', '.klbbbbbbbbbdk', '.kbbbbbbbbbbdk', '.kssskkssssssk', '.kkkk.kkkkkkk.'], 52, 66, BOOT)
im.resize((180, 200), Image.NEAREST).save(OUT / 'ending_eaten.png', optimize=True)

# --- the feast: morning, a fed Nyxthar and the three great ingredients (their own icons) on a checked cloth
MORNING = [rgb(c) for c in ('#5fa8c8', '#86c2d0', '#b4d8cc', '#f0e2b4', '#f8c98a')]
SUN = [rgb(c) for c in ('#f8c98a', '#f6a83c', '#ffcf6b', '#fff3c4')]
scene(MORNING, 74, 1.1, 0, 1, 38, 41, 32, [(21, 24, 4), (50, 18, 4), (35, 14, 2), (64, 34, 2), (11, 36, 2)], 0.62, -0.3)
for y in range(H):
    for x in range(W):
        d = math.hypot(x + 0.5 - 79, y + 0.5 - 12)
        ray = math.atan2(y + 0.5 - 12, x + 0.5 - 79) * 12 / (2 * math.pi) % 1
        if d < 9:
            px[x, y] = SUN[3] if d < 5.5 else SUN[2]
        elif d < 10:
            px[x, y] = SUN[1]
        elif 11.5 < d < 16 and ray < 0.45:
            px[x, y] = SUN[2]
CLOUD = {'w': '#fbf3dc', 's': '#d8dcc8'}
shape(['....wwww......', '..wwwwwwww.ww.', 'wwwwwwwwwwwwww', '.ssssssssssss.'], 1, 8, CLOUD)
shape(['...www....', '.wwwwwwww.', 'wwwwwwwwww', '.ssssssss.'], 78, 40, CLOUD)
for x in range(W):  # green hills, behind the head
    for y in range(round(66 + 3 * math.sin(x / 8 + 1)), 74):
        if math.hypot(x + 0.5 - 38, y + 0.5 - 41) > 32:
            px[x, y] = rgb('#7f9e4c') if y > 68 + 2 * math.sin(x / 5) else rgb('#a3b860')
happy_eyes((25, 51), 36)
cheeks((19, 57), 48)
for x in range(23, 54):  # a small, full smile
    y = round(55 - 6 * ((x - 38) / 15) ** 2)
    dot(x, y, DARK)
    dot(x, y + 1, DARK)
RED, CREAM, MIX = rgb('#b3382c'), rgb('#f6e8c4'), rgb('#d98a70')
for y in range(74, H):
    for x in range(W):
        if y >= 95 + (x % 10 in (0, 9)) * -1:
            px[x, y] = rgb('#5e2e1e') if y < 97 else rgb('#8a4a2a')
        else:
            stripes = (x // 5 % 2) + ((y - 74) // 5 % 2)
            px[x, y] = (CREAM, MIX, RED)[stripes]
        if y == 74:
            px[x, y] = rgb('#7c2320')
for i, name in enumerate(('golden_stock', 'deep_pearl', 'ember_pepper')):
    icon = Image.open(ASSETS / f'ingredients/{name}.png').convert('RGBA')
    x0, box = 6 + 27 * i, icon.getbbox()
    y0 = 90 - box[3]
    for x in range(x0 + 1, x0 + 23):  # the plate
        for y in range(87, 93):
            d = ((x + 0.5 - x0 - 12) / 11) ** 2 + ((y + 0.5 - 90) / 3) ** 2
            if d <= 1:
                px[x, y] = rgb('#fffaf0') if d < 0.6 else rgb('#8d7aa8')
    im.paste(icon, (x0, y0), icon)
im.resize((180, 200), Image.NEAREST).save(OUT / 'ending_feast.png', optimize=True)
