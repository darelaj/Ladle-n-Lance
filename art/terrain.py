"""Cut a theme's Gemini terrain sheets (painted over assets/source/terrain/template.png) into one atlas.

Usage, from the repo root: python art/terrain.py alley

Takes every sheet of the theme in assets/source/terrain/, any number of them:
  <theme>.webp                      the base: floor x3, floor with a detail, water, slick, dirty, well
  <theme>-2.webp, <theme>-3.webp    more sheets laid out like the base
  <theme>-floor.webp (-floor-2 ...) 4 plain floors, then 4 floors with a detail
  <theme>-detail.webp (-detail-2 ...) 8 floors with a detail
  <theme>-water.webp, -slick, -dirty, -well (-dirty-2 ...)   8 variants of that kind
Side walls always come from the base's first block, so only top faces differ between sheets.

Writes assets/tiles/<theme>.webp and <theme>.json (number of variants of each kind). Frames are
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
SKIRT = 38 * S                  # the docks: lip, painted beams and boards, then the shadow under the pier
KINDS = ["floor", "detail", "water", "slick", "dirty", "well", "stone"]
MIXED = ["floor", "floor", "floor", "detail", "water", "slick", "dirty", "well"]
MIXED_16 = ["floor"] * 7 + ["detail"] * 5 + ["water", "slick", "dirty", "well"]
FLOORS = ["floor"] * 4 + ["detail"] * 4
FLOORS_16 = ["floor"] * 8 + ["detail"] * 8
SOURCE = Path("assets/source/terrain")
# painted blocks (counted from 0) that would mislead the player
SKIP = {"rooftops-detail": {1}}  # a skylight that reads as a hole in the floor

theme = sys.argv[1]
if theme == "docks":
    H = TOP + 3 * STEP + SKIRT  # as TALL in src/scenes/tiles.ts
base = SOURCE / f"{theme}.webp"
if not base.exists():
    sys.exit(f"No base sheet for '{theme}': save it as {base.as_posix()}")


def layout(path, count=8):
    """The kind of each of a sheet's 8 (4x2) or 16 (4x4) blocks, from its file name."""
    suffix = path.stem[len(theme):]
    if re.fullmatch(r"(-\d+)?", suffix):
        return MIXED_16 if count == 16 else MIXED
    named = re.fullmatch(r"-(floor|detail|water|slick|dirty|well)(-\d+)?", suffix)
    if not named:
        sys.exit(f"Do not know what {path.name} holds; see the names at the top of art/terrain.py")
    if named[1] == "floor":
        return FLOORS_16 if count == 16 else FLOORS
    return [named[1]] * count


def top_edge(x):
    """First row of the top diamond in column x; the last row is TOP - 1 minus this."""
    return TOP // 2 - 1 - x // 2 if x < W // 2 else (x - W // 2) // 2


def is_key(p):
    # magenta, or a blend of it with the outline
    return p[0] > p[1] + 45 and p[2] > p[1] + 45


def block(sheet, n, max_down=9):
    """One painted block, full height."""
    H = TOP + 3 * STEP + BASE  # what is painted
    x0, y0 = 168 + 336 * (n % 4) - W * K // 2, 24 + 372 * (n // 4)
    out = Image.new("RGB", (W, H))
    for x in range(W):
        for y in range(top_edge(x), H - top_edge(x)):
            # at the silhouette the cell is mostly background, so look a little way inwards
            for dy in sorted(range(-8, max_down), key=abs):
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
    # Repeat outermost pixels along the 2:1 isometric slope so horizontal brick/cornice lines never kink at tile seams.
    for y in range(H):
        for i in range(SIDE):
            dy = (SIDE - i) // 2
            sy = min(H - 1, y + dy)
            out.putpixel((i, y), out.getpixel((SIDE, sy)))
            out.putpixel((W - 1 - i, y), out.getpixel((W - 1 - SIDE, sy)))
    return out


found = {kind: [] for kind in KINDS}
night = None
if theme == "docks":
    import docks
    night = docks.night
others = sorted(q for q in SOURCE.glob(f"{theme}-*") if q.suffix in (".webp", ".png") and q.stem != f"{theme}-water-open")
sheets = [(path, None) for path in [base, *others]]
if theme == "docks":
    # Task 10: the pier sheet gives the floors, the slick tile and the walls under all blocks;
    # water comes from the sea art (art/docks.py), dirty and the well from the old base
    old = [None if k in ("floor", "detail", "water", "slick") else k for k in MIXED]
    # blocks 5 and 6 (grate in stone, coil of rope) stay out: one painting repeated all over reads as a pattern
    new = ["stone", "stone", "floor", "floor", "stone", None, None, "slick"]
    sheets = [(Path("assets/source/docks/floor.jpg"), new), (base, old)]
for path, kinds in sheets:
    sheet = Image.open(path).convert("RGB")
    if sheet.size == (1344, 756):
        count = 8
    elif sheet.size == (1344, 1500):
        count = 16
    else:
        sys.exit(f"{path.name} is {sheet.size}, expected 1344x756 (4x2) or 1344x1500 (4x4)")
    kinds = kinds if kinds is not None else layout(path, count)
    is_water_autotile = path.stem == f"{theme}-water"
    if is_water_autotile:
        found["water"].clear()
    for n, kind in enumerate(kinds):
        if kind and n not in SKIP.get(path.stem, ()):
            blk = block(sheet, n, max_down=32 if is_water_autotile else 9)
            if theme == "rooftops" and kind == "detail" and len(found["detail"]) == 0:
                blk.info["own_sides"] = True
                blk.info["thin_bridge"] = True
            if is_water_autotile:
                blk.info["own_sides"] = True
                blk.info["seamless_water"] = True
                # Despill any dark-purple anti-aliased magenta fringe along the silhouette
                blk.putdata([(32, 46, 44) if min(r, b) - g > 16 else (r, g, b) for r, g, b in blk.get_flattened_data()])
            found[kind].append(blk)
open_water = SOURCE / f"{theme}-water-open.png"
if open_water.exists():
    ow = Image.open(open_water).convert("RGB").resize((W, TOP + 3 * STEP + BASE), Image.Resampling.LANCZOS)
    ow.info["own_sides"] = True
    found["water"].append(ow)
if night:
    night(found)

# one wall for the whole theme: put each top face on the base's first block
wall = found["floor"][0]
blocks = []
block_kinds = []
for kind in KINDS:
    for painted in found[kind]:
        # the docks' own decks keep the pier painted under them: stone on a stone lip, planks on timber
        own = painted.info.get("own_sides") or (night and kind in ("floor", "detail", "stone"))
        b = (painted if own else wall).copy()
        for x in range(W):
            for y in range(top_edge(x), TOP - top_edge(x)):
                b.putpixel((x, y), painted.getpixel((x, y)))
        blocks.append(b)
        block_kinds.append(kind)

def pier_side(own, plain, is_stone, x, d, h):
    """The docks' side under column x, d pixels below the top face: (r, g, b, a).

    Stone tiles keep their painted stone slab lip (d <= 32), wooden tiles keep their painted wooden deck
    fascia (d <= 24), and both sit on the same painted wharf girder beam and recessed vertical boards from
    floor.jpg (covering interior height steps and canal walls cleanly). Outer open-sea runs are overlaid by
    the full composed pier-side structure (bays, braces, rope swags, full-thickness posts and open legs) in
    scenery.ts, so the per-tile skirt stops at h * STEP + 76 and never blocks the open water under the pier."""
    def bottom(col):
        return TOP - 1 - top_edge(col)
    fx = x if x < W // 2 else x - W // 2
    if is_stone and d <= 32:
        col = (14 + fx * 106 // 127) if x < W // 2 else (136 + fx * 106 // 127)
        return (*own.getpixel((col, bottom(col) + d)), 255)
    u = fx / 64.0 if fx < 64 else (127 - fx) / 64.0
    col = 154 + round(u * 54)
    light = 1.12 if x < W // 2 else 0.84
    if not is_stone and d <= 24:
        r, g, bl = plain.getpixel((col, bottom(col) + d))
        return (min(255, round(r * light)), min(255, round(g * light)), min(255, round(bl * light)), 255)
    lip = 32 if is_stone else 24
    # Painted upper girder beam + recessed vertical boards from floor.jpg, repeating per STEP for raised decks
    rel = d - lip - 1
    src_d = 34 + (rel % STEP)
    # Soft deck overhang shadow right under the stone or timber lip
    overhang = 0.62 + 0.38 * (rel / 7.0) if rel < 7 else 1.0
    r, g, bl = plain.getpixel((col, bottom(col) + src_d))
    m = light * overhang
    return (min(255, round(r * m)), min(255, round(g * m)), min(255, round(bl * m)), 255)


total = len(blocks)
# at the docks water is the sea itself: a bare surface, no timber under it and no seam around it
open_water = [night is not None and kind == "water" for kind in KINDS for _ in found[kind]]
assert total <= 48, f"{total} variants make the atlas taller than 4096"
frames = total * LEVELS
atlas = Image.new("RGBA", (W * ACROSS, H * ((frames + ACROSS - 1) // ACROSS)))
for h in range(LEVELS):
    for n in range(total):
        kind_n = block_kinds[n]
        depth = h * STEP + 76 if night else min(3 * STEP + BASE, h * STEP + (STEP + 2 * S if theme == "swamp" and kind_n != "water" else BASE))
        frame = h * total + n
        ox, oy = W * (frame % ACROSS), H * (frame // ACROSS)
        thin = blocks[n].info.get("thin_bridge")
        for x in range(W):
            t, b = top_edge(x), TOP - 1 - top_edge(x)
            end_y = b if open_water[n] else (b + 16 if thin else b + depth)
            for y in range(t, end_y + 1):
                if night and y > b and not open_water[n]:
                    atlas.putpixel((ox + x, oy + y), pier_side(blocks[n], wall, kind_n == "stone", x, y - b, h))
                    continue
                r, g, bl = blocks[n].getpixel((x, y))
                f = 1.0
                if open_water[n] or blocks[n].info.get("seamless_water"):
                    pass
                elif night:
                    if y < t + 2:
                        f = 0.86  # soft hairline grid groove so the deck reads as one continuous surface
                    elif y == b:
                        f = 0.90  # gentle front-edge bevel without a heavy box outline
                elif y < t + 2 or b - 2 < y <= b:
                    f = 0.65  # a thin dark outline, as painted, so neighbouring tiles read as separate
                elif y > b and (y - b) % STEP < S and 0 < (y - b) // STEP <= h:
                    f = 0.6  # one line per level, so heights can be counted
                atlas.putpixel((ox + x, oy + y), (min(255, int(r * f)), min(255, int(g * f)), min(255, int(bl * f)), 255))
atlas.save(f"assets/tiles/{theme}.webp", format="WEBP", quality=88, method=6)
counts = {kind: len(found[kind]) for kind in KINDS}
Path(f"assets/tiles/{theme}.json").write_text(json.dumps(counts) + "\n")
print(theme, counts)
if night:
    docks.cut()
