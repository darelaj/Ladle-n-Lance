"""Crew and boss sprites drawn on a strict pixel grid: assets/source/<who> -> assets/sprites/<who>.

south-east.png is the finished 64x64 standing art and sets the palette. north-east.jpg is the same person from behind,
64x64 art pixels on magenta. poses-<facing>.jpg holds 2 x 2 cells of 64 art pixels: wind-up, strike, hit, down.
A missing pose sheet leaves those files as they are. Run: python art/build_crew_sprites.py [who ...]
"""
import sys
from pathlib import Path
from statistics import median

from PIL import Image, ImageOps

from slice_portraits import distance

ROOT = Path(__file__).resolve().parent.parent
CREW = ['android', 'bram', 'hector', 'pippa', 'clover', 'mech', 'big_mech_suit', 'boss2', 'boss3', 'boss4']
CLEAR = (0, 0, 0, 0)
FRAME, FOOT_Y, DOWN_Y = 80, 69, 71
WAIST = 41  # rows above this one rise by a pixel when the figure breathes in


def cut(path, size, palette):
    """Reads each art pixel from the middle of its block and gives it the nearest palette colour."""
    im = Image.open(path).convert('RGB')
    block = im.width // size
    edge = max(1, block // 4)
    px = im.load()
    nearest = {}
    out = Image.new('RGBA', (size, size), CLEAR)
    for y in range(size):
        for x in range(size):
            cells = [px[x * block + i, y * block + j] for i in range(edge, block - edge) for j in range(edge, block - edge)]
            c = tuple(int(median(v[i] for v in cells)) for i in range(3))
            if min(c[0], c[2]) - c[1] > 60:  # magenta
                continue
            if c not in nearest:
                nearest[c] = min(palette, key=lambda p: distance(c, p))
            out.putpixel((x, y), (*nearest[c], 255))
    return out


def framed(pose, foot):
    """The pose in the middle of an 80x80 frame, its lowest pixel on the foot line."""
    figure = pose.crop(pose.getbbox())
    out = Image.new('RGBA', (FRAME, FRAME), CLEAR)
    out.paste(figure, ((FRAME - figure.width) // 2, foot - figure.height))
    return out


def breathe_in(frame):
    out = frame.copy()
    out.paste(frame.crop((0, 1, FRAME, WAIST)), (0, 0))
    return out


def save(frames, who, kind, facing):
    strip = Image.new('RGBA', (sum(f.width for f in frames), frames[0].height), CLEAR)
    for i, frame in enumerate(frames):
        strip.paste(frame, (i * frame.width, 0))
    path = ROOT / 'assets/sprites' / who / kind / f'{facing}.png'
    path.parent.mkdir(parents=True, exist_ok=True)
    strip.save(path)


def build(who):
    source = ROOT / 'assets/source' / who
    front = Image.open(source / 'south-east.png').convert('RGBA')
    palette = sorted({p[:3] for p in front.get_flattened_data() if p[3]})
    for facing, art in (('south-east', front), ('north-east', cut(source / 'north-east.jpg', 64, palette))):
        stand = Image.new('RGBA', (64, 64), CLEAR)
        stand.paste(art, (0, 64 - art.getbbox()[3]))
        save([stand], who, 'rotations', facing)
        save([ImageOps.mirror(stand)], who, 'rotations', facing.replace('east', 'west'))
        idle = framed(stand, FOOT_Y)
        save([idle, idle, breathe_in(idle), idle], who, 'idle', facing)
        sheet = source / f'poses-{facing}.jpg'
        if sheet.exists():
            poses = cut(sheet, 128, palette)
            cells = [poses.crop((x, y, x + 64, y + 64)) for y in (0, 64) for x in (0, 64)]
            save([framed(c, FOOT_Y) for c in cells[:2]], who, 'attack', facing)
            save([framed(cells[2], FOOT_Y)], who, 'hit', facing)
            save([framed(cells[3], DOWN_Y)], who, 'down', facing)


if __name__ == '__main__':
    for name in sys.argv[1:] or CREW:
        build(name)
