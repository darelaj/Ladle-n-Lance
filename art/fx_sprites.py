"""Generate crisp 128x32 (4x 32x32) pixel-art attack FX spritesheets into assets/fx/.

Usage, from repo root:
  python art/fx_sprites.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "fx"
SIZE = 32
FRAMES = 4

TRANSP = (0, 0, 0, 0)
OUTLINE = (24, 18, 22, 255)


def new_sheet() -> list[Image.Image]:
    return [Image.new("RGBA", (SIZE, SIZE), TRANSP) for _ in range(FRAMES)]


def add_outline(img: Image.Image) -> Image.Image:
    w, h = img.size
    src = img.load()
    out = img.copy()
    dst = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] > 0:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] > 0:
                    dst[x, y] = OUTLINE
                    break
    return out


def save_sheet(name: str, frames: list[Image.Image]) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    strip = Image.new("RGBA", (SIZE * FRAMES, SIZE), TRANSP)
    for i, fr in enumerate(frames):
        strip.paste(add_outline(fr), (i * SIZE, 0))
    strip.save(OUT / f"{name}.png")


def make_slash() -> list[Image.Image]:
    frames = new_sheet()
    colors = [
        (255, 255, 255, 255),
        (255, 240, 175, 255),
        (210, 225, 245, 255),
        (165, 190, 220, 180),
    ]
    # Sweeping crescent arc across 4 frames
    arcs = [
        [(6, 8), (11, 6), (17, 7), (22, 11)],
        [(5, 10), (10, 7), (16, 8), (22, 13), (25, 19), (26, 24)],
        [(9, 9), (15, 10), (21, 15), (25, 21), (24, 26)],
        [(18, 17), (22, 22), (24, 26)],
    ]
    for i, pts in enumerate(arcs):
        d = ImageDraw.Draw(frames[i])
        width = 4 if i == 1 else (3 if i == 2 else 2)
        for j in range(len(pts) - 1):
            d.line([pts[j], pts[j + 1]], fill=colors[1 if j < 1 else 2], width=width)
        for j in range(len(pts) - 1):
            d.line([pts[j], pts[j + 1]], fill=colors[0], width=max(1, width - 2))
        if i in (1, 2):
            sx, sy = pts[-1]
            d.rectangle([sx - 1, sy - 1, sx + 1, sy + 1], fill=colors[0])
    return frames


def make_impact() -> list[Image.Image]:
    frames = new_sheet()
    cx, cy = 16, 16
    radii = [(4, 7), (7, 13), (9, 14), (11, 15)]
    for i, (r_in, r_out) in enumerate(radii):
        d = ImageDraw.Draw(frames[i])
        if i < 2:
            d.ellipse([cx - r_in, cy - r_in, cx + r_in, cy + r_in], fill=(255, 225, 110, 255))
            d.ellipse([cx - max(2, r_in - 2), cy - max(2, r_in - 2), cx + max(2, r_in - 2), cy + max(2, r_in - 2)], fill=(255, 255, 255, 255))
        # 8 chunky starburst spikes
        import math
        for k in range(8):
            a = k * math.pi / 4 + (0.2 if i % 2 else 0)
            s = r_in if i < 2 else r_in + 1
            e = r_out if i < 3 else r_out
            x1, y1 = int(round(cx + math.cos(a) * s)), int(round(cy + math.sin(a) * s))
            x2, y2 = int(round(cx + math.cos(a) * e)), int(round(cy + math.sin(a) * e))
            col = (255, 155, 55, 255) if i >= 2 else (255, 240, 150, 255)
            d.line([(x1, y1), (x2, y2)], fill=col, width=2 if i < 2 else 1)
        if i == 3:
            for k in range(4):
                a = k * math.pi / 2 + 0.4
                px, py = int(round(cx + math.cos(a) * 12)), int(round(cy + math.sin(a) * 12))
                d.rectangle([px - 1, py - 1, px, py], fill=(255, 200, 90, 220))
    return frames


def make_hook() -> list[Image.Image]:
    frames = new_sheet()
    steel = (195, 210, 225, 255)
    dark = (105, 120, 140, 255)
    cyan = (115, 220, 255, 255)
    offsets = [(-6, 4), (0, 0), (5, -4), (9, -7)]
    for i, (ox, oy) in enumerate(offsets):
        d = ImageDraw.Draw(frames[i])
        # Chain streak
        if i < 3:
            d.line([(4 + max(0, ox), 26 + min(0, oy)), (17 + ox, 14 + oy)], fill=cyan, width=1)
            for t in range(3):
                cx = 7 + t * 4 + ox // 2
                cy = 23 - t * 4 + oy // 2
                d.rectangle([cx - 1, cy - 1, cx + 1, cy + 1], fill=dark)
                d.point((cx, cy), fill=steel)
        # Hook claw
        hx, hy = 18 + ox, 12 + oy
        if 2 <= hx < SIZE - 4 and 2 <= hy < SIZE - 4:
            d.arc([hx - 5, hy - 5, hx + 5, hy + 5], start=210, end=70, fill=steel, width=2)
            d.point((hx + 3, hy + 3), fill=(255, 255, 255, 255))
            d.point((hx - 4, hy + 1), fill=cyan)
    return frames


def make_fire() -> list[Image.Image]:
    frames = new_sheet()
    outer = (210, 60, 30, 255)
    mid = (255, 140, 35, 255)
    core = (255, 238, 120, 255)
    white = (255, 255, 230, 255)
    specs = [
        (16, 20, 6, 8),
        (16, 17, 9, 12),
        (16, 15, 10, 14),
        (16, 12, 7, 10),
    ]
    for i, (cx, cy, rx, ry) in enumerate(specs):
        d = ImageDraw.Draw(frames[i])
        d.ellipse([cx - rx, cy - ry + 2, cx + rx, cy + ry], fill=outer)
        d.ellipse([cx - rx + 2, cy - ry + 5, cx + rx - 2, cy + ry - 1], fill=mid)
        if i < 3:
            d.ellipse([cx - max(2, rx - 4), cy - max(2, ry - 7), cx + max(2, rx - 4), cy + ry - 3], fill=core)
        if i == 1:
            d.ellipse([cx - 2, cy + 1, cx + 2, cy + 5], fill=white)
        # Rising tongues/sparks
        for dx, dy in ((-rx + 1, -ry), (0, -ry - 2), (rx - 1, -ry + 1)):
            sx, sy = cx + dx, cy + dy + (i % 2)
            if 1 <= sx < SIZE - 2 and 1 <= sy < SIZE - 2:
                d.rectangle([sx, sy, sx + 1, sy + 2], fill=mid if i >= 2 else core)
    return frames


def make_poison() -> list[Image.Image]:
    frames = new_sheet()
    dark = (45, 130, 65, 255)
    mid = (95, 210, 95, 255)
    hi = (195, 255, 165, 255)
    bubbles = [
        [(16, 22, 3), (12, 24, 2), (20, 23, 2)],
        [(15, 18, 4), (10, 21, 3), (21, 19, 3), (17, 12, 2)],
        [(14, 13, 4), (20, 14, 3), (11, 16, 2), (18, 9, 2)],
        [(13, 9, 3), (21, 10, 2), (16, 6, 2)],
    ]
    for i, group in enumerate(bubbles):
        d = ImageDraw.Draw(frames[i])
        for bx, by, r in group:
            d.ellipse([bx - r, by - r, bx + r, by + r], fill=dark)
            if r >= 2:
                d.ellipse([bx - r + 1, by - r + 1, bx + r - 1, by + r - 1], fill=mid)
            d.point((bx - r // 2, by - r // 2), fill=hi)
    return frames


def make_heal() -> list[Image.Image]:
    frames = new_sheet()
    green = (95, 225, 130, 255)
    mint = (195, 255, 205, 255)
    gold = (255, 240, 150, 255)
    stars = [
        [(16, 22, 3, green), (10, 24, 2, gold)],
        [(16, 17, 4, green), (9, 19, 2, gold), (23, 20, 2, mint)],
        [(16, 13, 4, mint), (11, 11, 2, gold), (22, 14, 3, green)],
        [(15, 8, 2, mint), (21, 9, 2, gold), (10, 12, 2, green)],
    ]
    for i, group in enumerate(stars):
        d = ImageDraw.Draw(frames[i])
        for sx, sy, r, col in group:
            d.rectangle([sx - r, sy, sx + r, sy], fill=col)
            d.rectangle([sx, sy - r, sx, sy + r], fill=col)
            d.point((sx, sy), fill=(255, 255, 255, 255))
    return frames


def main() -> None:
    save_sheet("slash", make_slash())
    save_sheet("impact", make_impact())
    save_sheet("hook", make_hook())
    save_sheet("fire", make_fire())
    save_sheet("poison", make_poison())
    save_sheet("heal", make_heal())
    print(f"Wrote 6 FX spritesheets to {OUT}")


if __name__ == "__main__":
    main()
