"""Cut the Flooded Docks scenery and wall sheets into assets/scenery/docks/ (run by `python art/terrain.py docks`)."""
from pathlib import Path
from PIL import Image, ImageChops

SOURCE = Path("assets/source/docks")
OUT = Path("assets/scenery/docks")
SLAB = 256  # width of a wall structure's plank base: one tile at four pixels per board unit

# cells of surround.jpg (4 x 3); the first two are the sea itself
PROPS = [None, None, "boat", "ship", "mooring", "net", "lantern", "basket", "banner", "piling", "planks", "gull"]
# cells of walls.jpg (4 x 2): ordinary walls, then the landmark of each core in data/cores.ts
WALLS = ["stones", "crates", "barrels", "shack", "fish_bridge", "tide_market", "crane_quay", "lighthouse_steps"]


def keyed(image):
    """Magenta to transparency, taking its tint out of edges and lantern glow."""
    out = image.convert("RGBA")
    data = []
    for r, g, b, _ in out.get_flattened_data():
        spill = max(0, min(r, b) - g)
        if spill > 150:
            data.append((0, 0, 0, 0))
        elif spill > 30:
            data.append((r - spill, g, b - spill, 255 - spill))
        else:
            data.append((r, g, b, 255))
    out.putdata(data)
    return out


def solid(image):
    return image.getchannel("A").point(lambda a: 255 if a > 128 else 0).getbbox()


def wall(cell):
    """Scaled so the plank base is SLAB wide, padded so its bottom corner is at the bottom middle."""
    left, _, right, bottom = solid(cell)
    # the base's side corners sit just above its bottom corner; lanterns higher up do not count
    low = solid(cell.crop((0, bottom - 100, cell.width, bottom - 50)))
    middle, width = (low[0] + low[2]) / 2, low[2] - low[0]
    half = round(max(middle - left, right - middle))
    top = solid(cell)[1]
    cut = cell.crop((round(middle) - half, top, round(middle) + half, bottom))
    f = SLAB / width
    return cut.resize((round(cut.width * f), round(cut.height * f)), Image.LANCZOS)


def sea(sheet):
    """A rectangle that repeats without seams: the middle of a sea block's top, faded into a half-shifted copy of itself."""
    face = sheet.crop((93, 82, 241, 156)).resize((256, 128), Image.LANCZOS)
    # 0 on the rectangle's edges, where only the shifted copy (continuous there) shows
    weight = Image.new("L", face.size)
    weight.putdata([round(255 * min(1, 2 * (1 - abs(x - 127.5) / 128)) * min(1, 2 * (1 - abs(y - 63.5) / 64)))
                    for y in range(128) for x in range(256)])
    return Image.composite(face, ImageChops.offset(face, 128, 64), weight)


def night(found):
    """Bring the old daytime blocks the deck still uses into the night, and paint water from the sea itself."""
    for kind in ("dirty", "well"):
        found[kind] = [b.point(lambda v: round(v * 0.68)) for b in found[kind]]
    # untinted, so lighter than the open water around the pier
    sheet = Image.open(SOURCE / "surround.jpg").convert("RGB")
    found["water"] = []
    for x in (0, 336):
        block = Image.new("RGB", (256, 336))
        block.paste(sheet.crop((x + 45, 62, x + 289, 184)).resize((256, 128), Image.LANCZOS), (0, 0))
        found["water"].append(block)


def cut():
    OUT.mkdir(parents=True, exist_ok=True)
    surround = Image.open(SOURCE / "surround.jpg").convert("RGB")
    walls = Image.open(SOURCE / "walls.jpg").convert("RGB")
    for n, name in enumerate(PROPS):
        if name:
            x, y = 336 * (n % 4), (0, 255, 510)[n // 4]
            cell = keyed(surround.crop((x, y, x + 336, (255, 510, 756)[n // 4])))
            cell.crop(solid(cell)).save(OUT / f"{name}.png")
    for n, name in enumerate(WALLS):
        x = 336 * (n % 4)
        wall(keyed(walls.crop((x, 0, x + 336, 320) if n < 4 else (x, 320, x + 336, 756)))).save(OUT / f"wall_{name}.png")
    sea(surround).save(OUT / "sea.png")
