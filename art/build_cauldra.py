"""Builds the camp on Cauldra's back from assets/source/cauldra: the base picture, one see-through layer per building
(all 480x270, in place) in assets/illustrations, and every crew member as a tiny figure in assets/illustrations/crew.
On her back a pine is 22 pixels tall, so a hut is 26 and a person 13. Run: python art/build_cauldra.py"""
from pathlib import Path
from PIL import Image

ASSETS = Path(__file__).parent.parent / 'assets'
SOURCE = ASSETS / 'source' / 'cauldra'
OUT = ASSETS / 'illustrations'
W, H = 480, 270
INK = (26, 20, 30, 255)
CREW = ['android', 'big_mech_suit', 'bob', 'bram', 'clover', 'daisy', 'hector', 'jack', 'mech', 'mia', 'pippa', 'rita', 'sally', 'tom']
FIGURE = 16  # every figure stands at the bottom centre of a square this big

COLOURS = {
    '#': '#1a141e', 'w': '#8a5a34', 'W': '#b98149', 's': '#4a2f22', 'S': '#5f3d29',
    'g': '#6fae3c', 'G': '#a4d256', 'r': '#d8402f', 'o': '#ee8a2c', 'O': '#ffbe4d',
    'b': '#8c3a26', 'B': '#b9543a', 'd': '#6a2a20', 'y': '#ffe07a', 'c': '#d08a4e', 'C': '#f0b878', 'm': '#c9c1c4',
}
GARDEN = """
...#w#..#w#..#w#..#w#...
..#wWwwwwWwwwwWwwwwWw#..
..#sssssssssssssssss#...
.#wSgGSSoGSSgGSSrgSw#...
.#sGggSSOoSSGggSrrSs#...
.#wSSSSSSSSSSSSSSSSw#...
#wSogSSgGSSrgSSoGSSw#...
#sSOoSSGggSrrSSOoSs#....
#wSSSSSSSSSSSSSSSSw#....
#wWwwwwWwwwwWwwwwWw#....
#w#..#w#..#w#..#w#......
"""
STOVE = """
..........mm..
.........mm...
........mm....
.......#BB#...
.......#bB#...
..####.#Bb#...
.#cCCc##bB#...
.#dccd##Bb#...
##########b##.
#BBbBBBbBBBb#.
#b######bBBB#.
#B#oOOo#BbBB#.
#b#OyyO#BBBb#.
#B#oyyo#bBBB#.
#############.
"""


def outlined(im):
    """The picture with a one-pixel dark line around it."""
    out = Image.new('RGBA', (im.width + 2, im.height + 2))
    line = Image.new('RGBA', im.size, INK)
    for at in ((0, 1), (2, 1), (1, 0), (1, 2)):
        out.paste(line, at, im)
    out.paste(im, (1, 1), im)
    return out


def tiny(path, height, colours):
    im = Image.open(path).convert('RGBA')
    im = im.crop(im.getbbox())
    small = im.convert('RGBa').resize((max(1, round(im.width * height / im.height)), height), Image.BOX).convert('RGBA')
    solid = small.getchannel('A').point(lambda a: 255 if a >= 120 else 0)
    # shrinking greys everything a little
    flat = small.convert('RGB').point(lambda v: min(255, round(v * 1.18))).quantize(colours, dither=0).convert('RGBA')
    flat.putalpha(solid)
    return outlined(flat)


def drawn(rows):
    rows = rows.strip('\n').split('\n')
    im = Image.new('RGBA', (max(map(len, rows)), len(rows)))
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c != '.':
                im.putpixel((x, y), tuple(int(COLOURS[c][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    return im


def stand(im, size, x, y):
    """`im` with its feet at (x, y) on an empty picture."""
    out = Image.new('RGBA', size)
    out.paste(im, (x - im.width // 2, y - im.height), im)
    return out


if __name__ == '__main__':
    base = Image.open(SOURCE / 'cauldra.png').convert('RGB')
    base.crop((0, 1, W, 1 + H)).save(OUT / 'cauldra.png', optimize=True)
    for name, im, x, y in [
        ('tent', tiny(SOURCE / 'tent.png', 20, 16), 149, 82),
        ('pantry', tiny(SOURCE / 'pantry.png', 26, 20), 240, 80),
        ('garden', drawn(GARDEN), 137, 102),
        ('stove', drawn(STOVE), 254, 103),
    ]:
        stand(im, (W, H), x, y).save(OUT / f'cauldra_{name}.png', optimize=True)
    (OUT / 'crew').mkdir(exist_ok=True)
    for who in CREW:
        im = tiny(ASSETS / 'sprites' / who / 'rotations' / 'south-east.png', 13, 10)
        stand(im, (max(FIGURE, im.width), FIGURE), max(FIGURE, im.width) // 2, FIGURE).save(OUT / 'crew' / f'{who}.png', optimize=True)
        print(who, im.size)
