"""Build the three story pictures. Nyxthar is one far-off, mountain-sized toad shape in all of them, never a portrait.

Run from the project root: python art/build_nyxthar.py [out folder]
"""
import sys
from PIL import Image, ImageDraw

SRC = 'assets/source/nyxthar/'
OUT = sys.argv[1] if len(sys.argv) > 1 else 'assets/illustrations'


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


BODY = {rgb(h) for h in (
    '523d4d 794a59 3d2b40 231723 3a293e 120d12 65394a 804451 2c1f2f 0b090e 542a3c 2f1827 4a2537 '
    '180f19 030509 8e3947 010100 181020 6b2f41 411c2e 534557 403442').split()}
# Top to bottom: the shape sinks into the evening haze.
HAZE = [(18, rgb('2c1f2f')), (44, rgb('33243a')), (66, rgb('3d2b40')), (84, rgb('47334a')), (98, rgb('523d4d'))]
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
EYES = (68, 112)

# --- story_intro ---
im = Image.open(SRC + 'intro.png').convert('RGB')
px = im.load()

# Above the clouds the creature is everything between its two outlines; lower down, only its own colours.
mask = set()
for y in range(18, 76):
    xs = [x for x in range(20, 160) if sum(px[x, y]) < 130]
    mask |= {(x, y) for x in range(min(xs), max(xs) + 1)}
todo = [(90, 80), (30, 82), (150, 95), (25, 100), (155, 100)]
while todo:
    x, y = todo.pop()
    if (x, y) in mask or not (0 <= x < 180 and 76 <= y < 112) or px[x, y] not in BODY:
        continue
    mask.add((x, y))
    todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]

# A toad's outline instead of a cap: an eye bump on each side and a dip between them.
for y in range(18, 40):
    for x in range(54, 128):
        bump = min(((x - ex) / 13) ** 2 + ((y - 34) / 13) ** 2 for ex in EYES) <= 1
        brow = y >= 27 + ((x - 90) / 22) ** 2 * -2 and EYES[0] <= x <= EYES[1]
        if bump or brow:
            mask.add((x, y))
        elif (x, y) in mask and y < 34:
            mask.discard((x, y))
            px[x, y] = px[48 + x % 4, y]


def haze(x, y, bands=HAZE):
    for (y0, a), (y1, b) in zip(bands, bands[1:]):
        if y < y1:
            # Flat bands, with a short dithered step into the next one.
            t = (y - (y1 - 5)) / 5
            return b if t * 16 > BAYER[y % 4][x % 4] else a
    return bands[-1][1]


for x, y in mask:
    px[x, y] = haze(x, y)

# The mouth: corners turned down, the last half of the sun inside, its light on the lips.
CX, HALF = 90, 37
for x in range(CX - HALF, CX + HALF + 1):
    d = abs(x - CX) / HALF
    top = round(56 + 8 * d * d)
    low = max(top, round(top + 10 * (1 - d ** 1.7) - 0.4))
    for y in range(top, low + 1):
        r = ((x - CX) ** 2 + ((y - 67) * 1.15) ** 2) ** 0.5
        px[x, y] = rgb('fbd780' if r < 9 else 'f2b75a' if r < 11 else 'e07e3c' if r < 14 else 'a53e47' if r < 18 else '542a3c' if r < 23 else '180f19')
    if d < 0.5:
        px[x, top - 1] = rgb('804451' if d < 0.27 else '65394a')
        px[x, low + 1] = rgb('b94944' if d < 0.27 else '65394a')
        if d < 0.4:
            for y in range(low + 2, low + 6):
                if (x + y) % 2 == 0 and abs(x - CX) < 14 - 3 * (y - low - 2):
                    px[x, y] = rgb('65394a')

# Two far lights for eyes.
for ex in EYES:
    for dx in (-1, 0):
        for dy in (0, 1):
            px[ex + dx + (ex > CX), 33 + dy] = rgb('fbd780')

im.save(OUT + '/story_intro.png')

# The same outline for the other two pictures: half its width on each row, widening on below the clouds.
WIDTH = {y: max(abs(x - CX) for x, yy in mask if yy == y) for y in range(21, 76)}
INNER = {y: min(abs(x - CX) for x, yy in mask if yy == y) for y in range(21, 76)}


def open_sky(px, colours, low=200):
    """The sky pixels joined to the top corners. Drawing only there keeps hills, trees and smoke in front."""
    todo, seen = [(0, 0), (179, 0)], set()
    while todo:
        x, y = todo.pop()
        if (x, y) in seen or not (0 <= x < 180 and 0 <= y < low) or px[x, y] not in colours:
            continue
        seen.add((x, y))
        todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    return seen


def toad(px, sky, cx, top, sx, sy, bands):
    for x, y in open_sky(px, sky):
        row = 21 + int((y - top) / sy)
        if row < 21:
            continue
        d = abs(x + 0.5 - cx) / sx
        wide = WIDTH[row] if row < 76 else WIDTH[75] + (row - 75) * 0.5
        if INNER.get(row, 0) <= d <= wide:
            px[x, y] = haze(x, y, bands)


# --- ending_eaten: the camp is empty, the fire is out, and it sits right behind the mountains ---
im = Image.open(SRC + 'eaten.png').convert('RGB')
px = im.load()
FLAME = [(x, y) for y in range(136, 169) for x in range(74, 100)
         if px[x, y][0] > 190 and px[x, y][2] < 120 and not (y > 163 and x < 78)]
sky = {px[x, y] for x in range(60, 66) for y in range(81)} | {px[x, y] for x in range(40, 47) for y in range(78, 90)}
sky |= {px[x, y] for x in range(100, 170) for y in range(66)}
toad(px, sky, 90, 14, 1.12, 1.15, [(14, rgb('120b16')), (50, rgb('190f1c')), (72, rgb('22131f')), (95, rgb('2b1622'))])
for y in range(30, 92):  # the smoke took the red of the sky it no longer covers
    for x in range(80, 100):
        r, g, b = px[x, y]
        if r > g + 12 and g > 55:
            m = 50 + (y - 30) * 2 // 3
            px[x, y] = (m, m - 6, m + 2)
        elif r > g + 25:
            px[x, y] = px[78, y]
for x, y in FLAME:
    px[x, y] = px[72 - (x + y) % 3, y] if y < 157 else rgb('3a3038' if (x + 2 * y) % 11 == 0 else '1a151b')
for y in range(105, 200):  # no firelight left on the tent, stones, boots and pot
    for x in range(180):
        r, g, b = px[x, y]
        if r > g + 25 and r > 90:
            m = (r + g + b) // 3
            px[x, y] = ((r + 2 * m) * 7 // 30, (g + 2 * m) * 7 // 30, (b + 2 * m) * 8 // 30)
for x, y in [(88, 141), (88, 142), (87, 143), (87, 144), (86, 145), (86, 146), (86, 147), (87, 148), (87, 149), (88, 150), (88, 152), (87, 154)]:
    px[x, y] = rgb('6b5f69')
for x in range(CX - 40, CX + 41):  # the mouth is shut
    y = round(61 + 7 * ((x - CX) / 40) ** 2)
    if px[x, y] in {rgb('120b16'), rgb('190f1c'), rgb('22131f')}:
        px[x, y] = rgb('07040a')
for ex in (65, 113):
    for dx in range(3):
        for dy in range(2):
            px[ex + dx, 28 + dy] = rgb('fbd780')
im.save(OUT + '/ending_eaten.png')

# --- ending_feast: daylight again. At first glance one more mountain in the haze, then you see it sleeping ---
im = Image.open(SRC + 'feast.png').convert('RGB')
px = im.load()
sky = {px[x, y] for x in range(180) for y in range(94)} | {px[x, y] for x in range(66, 90) for y in range(94, 106)}
free = open_sky(px, sky, 118)
RAMP = [rgb(h) for h in ('7480b6', '818dc1', '8f9dcc', '9daed6', 'abbfe0', 'b7cee9')]
FAINT, SHAPE = (list(zip((0, 66, 81, 92, 109), RAMP[k:])) for k in (0, 1))  # its lines are one step darker than its body


def curve(pts):
    """A smooth line through the points."""
    p = [pts[0], *pts, pts[-1]]
    return [tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
                  for a, b, c, d in zip(*four))
            for four in zip(p, p[1:], p[2:], p[3:]) for t in (0, .25, .5, .75)] + [pts[-1]]


shape, faint = Image.new('1', im.size), Image.new('1', im.size)
draw = ImageDraw.Draw(shape)
draw.polygon(curve([(6, 122), (8, 108), (13, 96), (22, 84), (33, 73), (46, 63), (58, 55), (70, 50.5), (82, 51.5), (93, 57),
                    (103, 67), (110, 82), (112, 102), (108, 122)]), fill=1)  # the back
draw.polygon(curve([(88, 118), (86, 90), (98, 67.5), (106, 61), (115, 59), (123, 62), (128.5, 69), (136, 71.5), (143, 75),
                    (148.5, 81), (151, 88), (149.5, 95), (145, 102), (139, 109), (134, 118), (112, 118)]), fill=1)  # the head
draw.ellipse((128, 63, 145, 83), fill=1)  # the far eye
for x, size in ((43, 3), (46, 5), (50, 4), (61, 3), (69, 4), (72, 5), (77, 3), (84, 5), (87, 4), (93, 3)):
    foot = next(y for y in range(200) if shape.getpixel((x, y))) + 1  # pines on the ridge, tiny beside it
    for k, w in enumerate((0, 0, 1, 1, 2)[:size]):
        draw.line((x - w, foot - size + k, x + w, foot - size + k), fill=1)
draw = ImageDraw.Draw(faint)
draw.line(curve([(107, 70), (110, 73), (115, 74.5), (120, 73), (123, 70)]), fill=1)  # both lids, shut
draw.line(curve([(133, 69), (135, 70), (139, 70), (141, 68)]), fill=1)
draw.line(curve([(87, 105), (90, 102), (97, 100), (121, 100), (133, 99.5), (143, 96.5), (150, 91)]), fill=1)  # the mouth
for x, y in free:
    if shape.getpixel((x, y)):
        px[x, y] = haze(x, y, FAINT if faint.getpixel((x, y)) else SHAPE)
for y, x0, x1, puffs in ((93, 0, 52, ((9, 4), (17, 6), (25, 3))), (104, 118, 180, ((148, 3), (156, 5), (164, 3)))):
    for x in range(x0, x1):  # thin clouds in front of it, as in the intro
        h = 1 if min(x - x0, x1 - 1 - x) < 9 else 2
        h = max([h] + [2 + round((r * r - (x - cx) ** 2) ** .5 * .75) for cx, r in puffs if abs(x - cx) <= r])
        for k in range(h):
            if (x, y - k) in free:
                px[x, y - k] = rgb('f9fbfb' if k == h - 1 and h > 2 else 'bde4fc')
im.save(OUT + '/ending_feast.png')
