"""Cut a theme's Gemini terrain sheets (painted over assets/source/terrain/template.png) into one atlas.

Usage, from the repo root: python art/terrain.py alley

Takes every sheet of the theme in assets/source/terrain/, any number of them:
  <theme>.webp                      the base: floor x3, floor with a detail, water, slick, dirty, well
  <theme>-2.webp, <theme>-3.webp    more sheets laid out like the base
  <theme>-floor.webp (-floor-2 ...) 4 plain floors, then 4 floors with a detail
  <theme>-detail.webp (-detail-2 ...) 8 floors with a detail
  <theme>-water.webp, -slick, -dirty, -well (-dirty-2 ...)   8 variants of that kind
Side walls always come from the base's first block, so only top faces differ between sheets.

Writes assets/tiles/<theme>.png and <theme>.json (number of variants of each kind). Frames are
256x336, the size they are painted at (four pixels per board unit), so nothing is scaled down; the
top face is centred at (128, 64). Frames run left to right in rows of 16: all variants at height 0, then height 1, 2, 3.
"""
import json
import re
import sys
from pathlib import Path
from PIL import Image

S = 4                           # atlas pixels per board unit, as in the template
K = 4 // S                      # sheet pixels per atlas pixel
RIM, SIDE = 6, 8                # painted pixels at the silhouette that still carry magenta
STEP, BASE, LEVELS = 14 * S, 10 * S, 4  # as ISO in src/scenes/iso.ts
TOP = 32 * S                    # height of the top face
W, H = 64 * S, TOP + 3 * STEP + BASE
ACROSS = 16                     # frames per atlas row
LIP = 28                        # docks sides: pixels of painted slab or deck lip below the top face
POOL = 2                        # a pool wall covers the side from just under the top face, post caps included
SKIRT = 52 * S                  # the docks show each block's whole painted pier: lip, rope, posts and legs
KINDS = ["floor", "detail", "water", "slick", "dirty", "well", "stone"]
MIXED = ["floor", "floor", "floor", "detail", "water", "slick", "dirty", "well"]
FLOORS = ["floor"] * 4 + ["detail"] * 4
SOURCE = Path("assets/source/terrain")
# painted blocks (counted from 0) that would mislead the player
SKIP = {"rooftops-detail": {1}}  # a skylight that reads as a hole in the floor

theme = sys.argv[1]
if theme == "docks":
    H = TOP + 3 * STEP + SKIRT  # as TALL in src/scenes/tiles.ts
base = SOURCE / f"{theme}.webp"
if not base.exists():
    sys.exit(f"No base sheet for '{theme}': save it as {base.as_posix()}")


def layout(path):
    """The kind of each of a sheet's 8 blocks, from its file name."""
    suffix = path.stem[len(theme):]
    if re.fullmatch(r"(-\d+)?", suffix):
        return MIXED
    named = re.fullmatch(r"-(floor|detail|water|slick|dirty|well)(-\d+)?", suffix)
    if not named:
        sys.exit(f"Do not know what {path.name} holds; see the names at the top of art/terrain.py")
    return FLOORS if named[1] == "floor" else [named[1]] * 8


def top_edge(x):
    """First row of the top diamond in column x; the last row is TOP - 1 minus this."""
    return TOP // 2 - 1 - x // 2 if x < W // 2 else (x - W // 2) // 2


def is_key(p):
    # magenta, or a blend of it with the outline
    return p[0] > p[1] + 45 and p[2] > p[1] + 45


def block(sheet, n):
    """One painted block, full height."""
    H = TOP + 3 * STEP + BASE  # what is painted
    x0, y0 = 168 + 336 * (n % 4) - W * K // 2, 24 + 372 * (n // 4)
    out = Image.new("RGB", (W, H))
    for x in range(W):
        for y in range(top_edge(x), H - top_edge(x)):
            # at the silhouette the cell is mostly background, so look a little way inwards
            for dy in sorted(range(-8, 9), key=abs):
                left, top = x0 + x * K, y0 + (y + dy) * K
                px = [p for p in sheet.crop((left, top, left + K, top + K)).get_flattened_data() if not is_key(p)]
                if len(px) > K * K // 2:
                    break
            px = px or [(40, 40, 44)]  # a corner the painting fell short of
            out.putpixel((x, y), tuple(sum(c[i] for c in px) // len(px) for i in range(3)))
    if theme == "docks":
        # nothing painted here is purple; below the deck, the background shows between the legs
        out.putdata([(28, 20, 16) if min(r, b) - g > 18 else (r, g, b) for r, g, b in out.get_flattened_data()])
        out.info["holes"] = {(x, y) for x in range(W) for y in range(TOP - top_edge(x) + 8, H - top_edge(x))
                             if is_key(sheet.getpixel((x0 + x * K, y0 + y * K)))}
    # the outermost pixels still carry magenta, so repeat the ones just inside (the rim is lit later anyway)
    for x in range(W):
        t, bottom = top_edge(x), H - 1 - top_edge(x)
        for i in range(RIM):
            out.putpixel((x, t + i), out.getpixel((x, t + RIM)))
            out.putpixel((x, bottom - i), out.getpixel((x, bottom - RIM)))
    for y in range(H):
        for i in range(SIDE):
            out.putpixel((i, y), out.getpixel((SIDE, y)))
            out.putpixel((W - 1 - i, y), out.getpixel((W - 1 - SIDE, y)))
    return out


found = {kind: [] for kind in KINDS}
night = None
if theme == "docks":
    import docks
    night = docks.night
others = sorted(q for q in SOURCE.glob(f"{theme}-*") if q.suffix in (".webp", ".png"))
sheets = [(path, layout(path)) for path in [base, *others]]
if theme == "docks":
    # Task 10: the pier sheet gives the floors, the slick tile and the walls under all blocks;
    # water comes from the sea art (art/docks.py), dirty and the well from the old base
    old = [None if k in ("floor", "detail", "water", "slick") else k for k in MIXED]
    # block 5, a grate set in stone, stays out: a detail lands alone among the planks
    new = ["stone", "stone", "floor", "floor", "stone", None, "detail", "slick"]
    sheets = [(Path("assets/source/docks/floor.jpg"), new), (base, old)]
for path, kinds in sheets:
    sheet = Image.open(path).convert("RGB")
    if sheet.size != (1344, 756):
        sys.exit(f"{path.name} is {sheet.size}, the template is 1344x756")
    for n, kind in enumerate(kinds):
        if kind and n not in SKIP.get(path.stem, ()):
            found[kind].append(block(sheet, n))
if night:
    night(found)

# one wall for the whole theme: put each top face on the base's first block
wall = found["floor"][0]
blocks = []
for kind in KINDS:
    for painted in found[kind]:
        # the docks' own decks keep the pier painted under them: stone on a stone lip, planks on timber
        b = (painted if night and kind in ("floor", "detail", "stone") else wall).copy()
        for x in range(W):
            for y in range(top_edge(x), TOP - top_edge(x)):
                b.putpixel((x, y), painted.getpixel((x, y)))
        blocks.append(b)

def one_post(x):
    """The column of the painting that column x of a docks side shows. Each face is painted with a post at both
    ends, which pile up in pairs where tiles meet: the one at the block's near corner gives way to a mirror
    of the planks and rope next to the outer one, so there is one post a tile and the rope swags on to it."""
    if 86 <= x < W // 2:
        return 171 - x
    if W // 2 <= x < 170:
        return 340 - x
    return x


total = len(blocks)
# at the docks water is the sea itself: a bare surface, no timber under it and no seam around it
open_water = [night is not None and kind == "water" for kind in KINDS for _ in found[kind]]
assert total <= 48, f"{total} variants make the atlas taller than 4096"
frames = total * LEVELS
atlas = Image.new("RGBA", (W * ACROSS, H * ((frames + ACROSS - 1) // ACROSS)))
for h in range(LEVELS):
    for n in range(total):
        depth = h * STEP + (SKIRT if night else BASE)
        frame = h * total + n
        ox, oy = W * (frame % ACROSS), H * (frame // ACROSS)
        for x in range(W):
            t, b = top_edge(x), TOP - 1 - top_edge(x)
            for y in range(t, (b if open_water[n] else b + depth) + 1):
                src = y
                if night and y - b > 32:  # a raised deck repeats one band of its timber
                    d = y - b
                    src = b + (32 + (d - 32) % STEP if d < 32 + h * STEP else d - h * STEP)
                col = x
                if night and y > b:  # below the deck: take the depth under column x, found under column col
                    col = one_post(x)
                    src += (TOP - 1 - top_edge(col)) - b
                if (col, src) in blocks[n].info.get("holes", ()):
                    continue
                r, g, bl = blocks[n].getpixel((col, min(src, TOP + 3 * STEP + BASE - 1 - top_edge(col))))
                f = 1.0
                if open_water[n]:
                    pass
                elif y < t + 2 or b - 2 < y <= b:
                    f = 0.65  # a thin dark outline, as painted, so neighbouring tiles read as separate
                    if night:  # the night deck wants only a faint seam, one row deep
                        f = 0.62 if y < t + 2 or y >= b - 1 else 1.0
                elif y > b and (y - b) % STEP < S and 0 < (y - b) // STEP <= h:
                    f = 0.6  # one line per level, so heights can be counted
                atlas.putpixel((ox + x, oy + y), (min(255, int(r * f)), min(255, int(g * f)), min(255, int(bl * f)), 255))
atlas.save(f"assets/tiles/{theme}.png")
counts = {kind: len(found[kind]) for kind in KINDS}
Path(f"assets/tiles/{theme}.json").write_text(json.dumps(counts) + "\n")
print(theme, counts)
if night:
    docks.cut()
    # pool walls: a run of the planks without a post, laid over the painted side just above sunken water
    stone = block(Image.open("assets/source/docks/floor.jpg").convert("RGB"), 0)
    for name, wall_of, first, plain in (("poolwall_l", wall, 0, 43), ("poolwall_r", wall, W // 2, 171),
                                        ("poolwall_stone_l", stone, 0, 43), ("poolwall_stone_r", stone, W // 2, 171)):
        strip = Image.new("RGBA", (W // 2, 112))
        for i in range(W // 2):
            x, col = first + i, plain + i % 42
            for d in range(46):
                px = wall_of.getpixel((col, TOP - 1 - top_edge(col) + POOL + d))
                # the left face's edge runs down to the right, the right face's up
                strip.putpixel((i, (i // 2 if first == 0 else 63 - i // 2) + d), (*px, 255))
        strip.save(docks.OUT / f"{name}.png")
