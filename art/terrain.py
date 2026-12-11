"""Cut a Gemini terrain sheet (painted over assets/source/terrain/template.png) into a block atlas.

Usage, from the repo root: python art/terrain.py alley
Writes assets/tiles/<theme>.png: 8 columns (floor x4, water, slick, dirty, well) by 4 rows
(height 0-3), each frame 64x84 with the top face's centre at (32, 16).
"""
import sys
from PIL import Image

K = 4                         # sheet pixels per art pixel, as in the template
STEP, BASE, LEVELS = 14, 10, 4  # as ISO in src/scenes/iso.ts
W, H = 64, 32 + 3 * STEP + BASE
KEY = (255, 0, 255)

theme = sys.argv[1]
sheet = Image.open(f"assets/source/terrain/{theme}.webp").convert("RGB")
assert sheet.size == (1344, 756), f"sheet is {sheet.size}, the template is 1344x756"


def top_edge(x):
    """First row of the 64x32 top diamond in column x; the last row is 31 minus this."""
    return 15 - x // 2 if x < 32 else (x - 32) // 2


def is_key(p):
    # magenta, or a blend of it with the outline
    return p[0] > p[1] + 45 and p[2] > p[1] + 45


def block(n):
    """One painted block, full height, back at one pixel per art pixel."""
    x0, y0 = 168 + 336 * (n % 4) - W * K // 2, 24 + 372 * (n // 4)
    out = Image.new("RGB", (W, H))
    for x in range(W):
        for y in range(top_edge(x), 31 - top_edge(x) + H - 32 + 1):
            # at the silhouette the cell is half background, so look one or two rows inwards
            for dy in (0, 1, -1, 2, -2):
                left, top = x0 + x * K, y0 + (y + dy) * K
                px = [p for p in sheet.crop((left, top, left + K, top + K)).get_flattened_data() if not is_key(p)]
                if len(px) > K * K // 2:
                    break
            px = px or [(40, 40, 44)]  # a corner the painting fell short of
            out.putpixel((x, y), tuple(sorted(c[i] for c in px)[len(px) // 2] for i in range(3)))
    # the outermost pixels still carry magenta, so repeat the ones just inside (the rim is lit later anyway)
    for x in range(W):
        t, bottom = top_edge(x), 31 - top_edge(x) + H - 32
        out.putpixel((x, t), out.getpixel((x, t + 2)))
        out.putpixel((x, t + 1), out.getpixel((x, t + 2)))
        out.putpixel((x, bottom), out.getpixel((x, bottom - 1)))
    for y in range(H):
        out.putpixel((0, y), out.getpixel((1, y)))
        out.putpixel((W - 1, y), out.getpixel((W - 2, y)))
    return out


blocks = [block(n) for n in range(8)]
strip = Image.new("RGB", (W * 8, H))
for n, b in enumerate(blocks):
    strip.paste(b, (W * n, 0))
strip = strip.quantize(64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")

atlas = Image.new("RGBA", (W * 8, H * LEVELS))
for n in range(8):
    for h in range(LEVELS):
        depth = h * STEP + BASE
        for x in range(W):
            t, b = top_edge(x), 31 - top_edge(x)
            for y in range(t, b + depth + 1):
                r, g, bl = strip.getpixel((W * n + x, y))
                f = 1.0
                if y == t or y == b:
                    f = 1.25  # rim, so neighbouring tiles read as separate
                elif y > b and (y - b) % STEP == 0 and (y - b) // STEP <= h:
                    f = 0.55  # one line per level, so heights can be counted
                atlas.putpixel((W * n + x, H * h + y), (min(255, int(r * f)), min(255, int(g * f)), min(255, int(bl * f)), 255))
atlas.save(f"assets/tiles/{theme}.png")
