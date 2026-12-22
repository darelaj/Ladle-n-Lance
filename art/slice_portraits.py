"""Crew portraits: assets/source/portraits/<who>.jpg (64x64 art pixels on magenta) -> assets/portraits/<who>.png.

Each art pixel is read from the middle of its block, locked to the palette of the crew member's own sprite,
then near-equal colours are merged and lone specks removed. Run: python art/slice_portraits.py [who ...]
"""
import sys
from collections import Counter
from pathlib import Path
from statistics import median

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'assets/source/portraits'
OUT = ROOT / 'assets/portraits'
SIZE = 64
CLEAR = (0, 0, 0, 0)
# Colours the sprite is too small to show: without Jack's mid grey his wrench turns olive.
EXTRA = {
    'jack': {(106, 107, 108)},
    'daisy': {(238, 189, 132), (177, 114, 73), (190, 180, 153), (205, 176, 136)},  # skin shade, strap, broom
}
# Small fixes by hand: (x, y) -> (x, y) of the pixel whose colour it takes.
TOUCH_UPS = {
    'daisy': {(49, 6): (48, 6), (28, 41): (27, 40), (18, 37): (19, 37)},  # white dots on the outline
    'sally': {(27, 27): (40, 30), (28, 27): (40, 30), (28, 28): (40, 30), (27, 28): (40, 30)},  # eyelashes
}
# Blush painted over with the colour at the given pixel: (x0, y0, x1, y1), (x, y).
BLUSH = {'sally': ((26, 30, 46, 36), (40, 30))}


def sprite_palette(who):
    sprite = Image.open(ROOT / f'assets/sprites/{who}/rotations/south-east.png').convert('RGBA')
    return sorted({p[:3] for p in sprite.get_flattened_data() if p[3]} | EXTRA.get(who, set()))


def distance(a, b):
    """Redmean: close to how different two colours look."""
    red = (a[0] + b[0]) / 2
    r, g, bl = (a[i] - b[i] for i in range(3))
    return (2 + red / 256) * r * r + 4 * g * g + (2 + (255 - red) / 256) * bl * bl


def cut(who):
    sheet = Image.open(SOURCE / f'{who}.jpg').convert('RGB')
    block = sheet.width // SIZE
    edge = block // 4
    palette = sprite_palette(who)
    px = sheet.load()
    out = Image.new('RGBA', (SIZE, SIZE), CLEAR)
    for y in range(SIZE):
        for x in range(SIZE):
            cells = [px[x * block + i, y * block + j] for i in range(edge, block - edge) for j in range(edge, block - edge)]
            c = tuple(int(median(v[i] for v in cells)) for i in range(3))
            if min(c[0], c[2]) - c[1] <= 70:  # not magenta
                out.putpixel((x, y), (*min(palette, key=lambda p: distance(c, p)), 255))
    return out


def merge_colours(im, tolerance=19):
    keep, to = [], {CLEAR: CLEAR}
    for colour, _ in Counter(p for p in im.get_flattened_data() if p[3]).most_common():
        near = next((k for k in keep if sum((colour[i] - k[i]) ** 2 for i in range(3)) ** 0.5 < tolerance), None)
        if near is None:
            keep.append(colour)
        to[colour] = near or colour
    im.putdata([to[p] for p in im.get_flattened_data()])


def remove_specks(im):
    """A lone pixel takes the colour around it, unless it stands out on purpose (an eye, a glint)."""
    for _ in range(2):
        before = im.copy()
        for y in range(1, SIZE - 1):
            for x in range(1, SIZE - 1):
                p = before.getpixel((x, y))
                around = [before.getpixel((x + i, y + j)) for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j]
                if not p[3] or p in around:
                    continue
                colour, count = Counter(around).most_common(1)[0]
                if count >= 5 and colour[3] and sum(abs(p[i] - colour[i]) for i in range(3)) < 150:
                    im.putpixel((x, y), colour)


def touch_up(im, who):
    for to, source in TOUCH_UPS.get(who, {}).items():
        im.putpixel(to, im.getpixel(source))
    if who in BLUSH:
        (x0, y0, x1, y1), source = BLUSH[who]
        skin = im.getpixel(source)
        for y in range(y0, y1):
            for x in range(x0, x1):
                p = im.getpixel((x, y))
                if p[3] and sum(abs(p[i] - skin[i]) for i in range(3)) < 70:
                    im.putpixel((x, y), skin)


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    for who in sys.argv[1:] or sorted(p.stem for p in SOURCE.glob('*.jpg')):
        portrait = cut(who)
        merge_colours(portrait)
        remove_specks(portrait)
        touch_up(portrait, who)
        portrait.save(OUT / f'{who}.png')
        print(who, portrait.getbbox(), len(portrait.getcolors()) - 1, 'colours')
