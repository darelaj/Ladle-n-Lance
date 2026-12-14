"""Cut the Flooded Docks scenery and wall sheets into assets/scenery/docks/ (run by `python art/terrain.py docks`)."""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageEnhance

SOURCE = Path("assets/source/docks")
OUT = Path("assets/scenery/docks")

# cells of surround.jpg (4 x 3); the first two are the sea itself
PROPS = [None, None, "boat", "ship", "mooring", "net", "lantern", "basket", "banner", "piling", "planks", "gull"]
# cells of props.jpg (4 x 2): the two throwables, then the ordinary walls, with their widths in board units
THROWABLES = {"prop_barrel": (0, 27), "prop_bucket": (1, 22)}
WALLS = {"wall_crates": (4, 52), "wall_stones": (5, 50), "wall_barrels": (6, 54), "wall_nets": (7, 52)}
# landmarks.jpg holds one per core in data/cores.ts, side by side, parted at these columns
LANDMARKS = ["fish_bridge", "tide_market", "crane_quay", "lighthouse_steps"]
LANDMARK_GAPS = (655, 1375, 2180)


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


def pixel(image, width, colours=24):
    """A sprite on the characters' pixel grid: one art pixel per board unit, few colours, hard edge, dark outline."""
    image = image.crop(solid(image))
    small = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
    alpha = small.getchannel("A").point(lambda a: 255 if a > 120 else 0)
    rgb = small.convert("RGB").quantize(colours, method=Image.MEDIANCUT, dither=Image.NONE).convert("RGB")
    rgb = ImageEnhance.Color(rgb).enhance(1.15)
    out = Image.new("RGBA", (width + 2, small.height + 2))
    ring = Image.new("L", out.size)
    for offset in ((0, 1), (2, 1), (1, 0), (1, 2)):
        ring.paste(255, offset, alpha)
    out.paste((28, 18, 16, 255), (0, 0), ring)
    out.paste(rgb, (1, 1), alpha)
    return out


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
    # slick is the same planks gone wet: cooler and glossy, with no painted puddle
    wet = found["floor"][0].copy()
    r, g, b = wet.split()
    wet = Image.merge("RGB", (r.point(lambda v: round(v * 0.72)), g.point(lambda v: round(v * 0.92)), b.point(lambda v: min(255, round(v * 1.25) + 14))))
    shine = ImageDraw.Draw(wet)
    for x, y, long in ((92, 40, 34), (132, 62, 46), (70, 70, 22), (150, 88, 26)):
        shine.line((x, y + long // 2, x + long, y), fill=(170, 200, 214), width=3)
    found["slick"] = [wet]
    # untinted, so lighter than the open water around the pier
    sheet = Image.open(SOURCE / "surround.jpg").convert("RGB")
    found["water"] = []
    for x in (0, 336):
        block = Image.new("RGB", (256, 336))
        block.paste(sheet.crop((x + 45, 62, x + 289, 184)).resize((256, 128), Image.LANCZOS), (0, 0))
        found["water"].append(block)


def quay(masonry):
    """The alley's grey brick wall in the warm stone of the deck slabs."""
    r, g, b = masonry.split()
    return Image.merge("RGB", (r.point(lambda v: min(255, round(v * 0.98))), g.point(lambda v: min(255, round(v * 0.9))), b.point(lambda v: round(v * 0.8))))


def cut():
    OUT.mkdir(parents=True, exist_ok=True)
    surround = Image.open(SOURCE / "surround.jpg").convert("RGB")
    for n, name in enumerate(PROPS):
        if name:
            x, y = 336 * (n % 4), (0, 255, 510)[n // 4]
            cell = keyed(surround.crop((x, y, x + 336, (255, 510, 756)[n // 4])))
            cell.crop(solid(cell)).save(OUT / f"{name}.png")
    props = Image.open(SOURCE / "props.jpg").convert("RGB")
    for name, (n, width) in {**THROWABLES, **WALLS}.items():
        x, y = 336 * (n % 4), 378 * (n // 4)
        pixel(keyed(props.crop((x, y, x + 336, y + 378))), width).save(OUT / f"{name}.png")
    # no plank slab under them; the four stand unevenly spaced, so cut in the gaps between
    landmarks = Image.open(SOURCE / "landmarks.jpg").convert("RGB")
    for name, left, right in zip(LANDMARKS, (0,) + LANDMARK_GAPS, LANDMARK_GAPS + (landmarks.width,)):
        pixel(keyed(landmarks.crop((left, 0, right, landmarks.height))), 54, 32).save(OUT / f"wall_{name}.png")
    # the plain length of a painted pier post, below its rope: one pile under the deck
    post = keyed(Image.open(SOURCE / "floor.jpg").convert("RGB").crop((147, 256, 189, 360)))
    post.resize((40, 99), Image.LANCZOS).save(OUT / "pile.png")
    sea(surround).save(OUT / "sea.png")
