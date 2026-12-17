"""Slice & chroma-key the two 4x2 Gemini icon sheets into 24x24 PNGs (Task P1).

Usage, from repo root: python art/icon_samples.py
Inputs:
  docs/concept/icons/raw_style_a.jpg  (Style A: Warm Cozy Cutout)
  docs/concept/icons/raw_style_b.jpg  (Style B: Framed Tactical Medallion)
Outputs:
  docs/concept/icons/style_a/<id>.png  (24x24 RGBA)
  docs/concept/icons/style_b/<id>.png  (24x24 RGBA)
  docs/concept/icons/compare-sheet.png (24px, 32px, 48px + 72px zoom over game panels)
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ICONS_DIR = ROOT / "docs" / "concept" / "icons"
RAW_A = ICONS_DIR / "raw_style_a.jpg"
RAW_B = ICONS_DIR / "raw_style_b.jpg"
OUT_A = ICONS_DIR / "style_a"
OUT_B = ICONS_DIR / "style_b"
SHEET = ICONS_DIR / "compare-sheet.png"

MOTIFS = ["punch", "shove", "kick", "grab", "throw", "heal", "poison", "grit"]


def key_and_despill(cell: Image.Image) -> Image.Image:
    """Remove #FF00FF magenta background and neutralize JPEG pink fringe on outer edges."""
    rgba = cell.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    # Pass 1: chroma-key magenta
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if min(r, b) - g > 45:
                px[x, y] = (0, 0, 0, 0)

    # Pass 2: despill boundary pixels adjacent to transparency
    opaque_neighbors = [[False] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if nx < 0 or ny < 0 or nx >= w or ny >= h or px[nx, ny][3] == 0:
                    opaque_neighbors[y][x] = True
                    break

    for y in range(h):
        for x in range(w):
            if not opaque_neighbors[y][x]:
                continue
            r, g, b, a = px[x, y]
            if min(r, b) - g > 12:
                # Neutralize residual magenta JPEG compression fringe to dark ink/brown
                px[x, y] = (min(r, g + 16), g, min(b, g + 16), a)

    return rgba


def trim_and_fit(im: Image.Image, target: int = 24, pad: int = 0) -> Image.Image:
    """Trim transparent margins, center in a square canvas, and downsample cleanly to target x target."""
    bbox = im.getbbox()
    if not bbox:
        return Image.new("RGBA", (target, target), (0, 0, 0, 0))
    cropped = im.crop(bbox)
    cw, ch = cropped.size
    side = max(cw, ch)
    sq = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    sq.paste(cropped, ((side - cw) // 2, (side - ch) // 2), cropped)

    inner = target - 2 * pad
    resized = sq.resize((inner, inner), Image.Resampling.BOX)
    # Harden alpha so 24px icons have crisp binary edges with zero semi-transparent halo
    rpx = resized.load()
    for y in range(inner):
        for x in range(inner):
            r, g, b, a = rpx[x, y]
            if a < 128:
                rpx[x, y] = (0, 0, 0, 0)
            else:
                # Despill once more after BOX downsampling
                if min(r, b) - g > 20:
                    r = min(r, g + 18)
                    b = min(b, g + 18)
                rpx[x, y] = (r, g, b, 255)

    if pad == 0:
        return resized
    out = Image.new("RGBA", (target, target), (0, 0, 0, 0))
    out.paste(resized, (pad, pad), resized)
    return out


def slice_sheet(path: Path, out_dir: Path, pad: int) -> list[Image.Image]:
    out_dir.mkdir(parents=True, exist_ok=True)
    sheet = Image.open(path).convert("RGBA")
    sw, sh = sheet.size
    cw, ch = sw / 4.0, sh / 2.0
    results: list[Image.Image] = []
    for idx, name in enumerate(MOTIFS):
        col, row = idx % 4, idx // 4
        box = (int(round(col * cw)), int(round(row * ch)), int(round((col + 1) * cw)), int(round((row + 1) * ch)))
        cell = key_and_despill(sheet.crop(box))
        icon = trim_and_fit(cell, target=24, pad=pad)
        icon.save(out_dir / f"{name}.png")
        results.append(icon)
    return results


def build_all() -> None:
    a_imgs = slice_sheet(RAW_A, OUT_A, pad=1)
    b_imgs = slice_sheet(RAW_B, OUT_B, pad=0)

    W, H = 980, 560
    sheet = Image.new("RGBA", (W, H), (22, 18, 16, 255))
    d = ImageDraw.Draw(sheet)

    configs = [
        ("STYLE A - Warm Cozy Cutout (24x24)", "Transparent bg, warm outline, Stardew/Sally feel", a_imgs),
        ("STYLE B - Framed Tactical Crest (24x24)", "Dark wood & brass medallion, Fire Emblem feel", b_imgs),
    ]
    for idx, (title, sub, imgs) in enumerate(configs):
        y0 = 14 + idx * 272
        d.rectangle([14, y0, W - 14, y0 + 258], fill=(35, 26, 21, 255), outline=(124, 81, 32, 255), width=2)
        d.text((28, y0 + 10), f"{title}  ({sub})", fill=(245, 200, 105, 255))
        for col, (name, im) in enumerate(zip(MOTIFS, imgs)):
            cx = 34 + col * 116
            d.text((cx + 12, y0 + 30), name.capitalize(), fill=(245, 235, 214, 255))
            for size, sy in [(24, y0 + 48), (32, y0 + 80), (48, y0 + 120)]:
                d.rectangle([cx - 3, sy - 3, cx + size + 2, sy + size + 2], fill=(26, 20, 16, 255), outline=(92, 65, 42, 255))
                scaled = im.resize((size, size), Image.Resampling.NEAREST)
                sheet.paste(scaled, (cx, sy), scaled)
                d.text((cx + size + 7, sy + size // 2 - 5), f"{size}", fill=(184, 166, 144, 255))
            z = im.resize((72, 72), Image.Resampling.NEAREST)
            d.rectangle([cx - 2, y0 + 176, cx + 73, y0 + 251], fill=(20, 15, 12, 255), outline=(74, 55, 42, 255))
            sheet.paste(z, (cx, y0 + 178), z)

    sheet.save(SHEET)
    print(f"Sliced 8x2 24x24 icons and saved {SHEET}")


if __name__ == "__main__":
    build_all()
