"""Slice a 2x2 magenta-keyed biome prop/wall sheet into 4 crisp RGBA PNGs.

Output:
  assets/scenery/<theme>/wall_0.png .. wall_3.png (64x80 nearest-neighbor, anchored bottom-center)

Usage:
  python art/slice_biome_props.py <raw_sheet.jpg> <theme>
"""
import argparse
from pathlib import Path
from PIL import Image
from icon_samples import key_and_despill

ROOT = Path(__file__).resolve().parent.parent
OUT_W, OUT_H = 64, 80
FOOT_Y = 76


def slice_sheet(raw_path: Path, theme: str) -> list[Path]:
    out_dir = ROOT / "assets" / "scenery" / theme
    out_dir.mkdir(parents=True, exist_ok=True)
    sheet = Image.open(raw_path).convert("RGBA")
    sw, sh = sheet.size
    cw, ch = sw / 2.0, sh / 2.0

    written: list[Path] = []
    for idx in range(4):
        col, row = idx % 2, idx // 2
        box = (
            int(round(col * cw)),
            int(round(row * ch)),
            int(round((col + 1) * cw)),
            int(round((row + 1) * ch)),
        )
        cell = sheet.crop(box)
        keyed = key_and_despill(cell)
        bbox = keyed.getbbox()
        if not bbox:
            continue
        crop = keyed.crop(bbox)
        pw, ph = crop.size
        scale = min((OUT_W - 4) / pw, (OUT_H - 6) / ph)
        nw, nh = max(1, int(round(pw * scale))), max(1, int(round(ph * scale)))
        resized = crop.resize((nw, nh), Image.Resampling.NEAREST)
        canvas = Image.new("RGBA", (OUT_W, OUT_H), (0, 0, 0, 0))
        x = (OUT_W - nw) // 2
        y = max(0, FOOT_Y - nh)
        canvas.paste(resized, (x, y), resized)
        dest = out_dir / f"wall_{idx}.png"
        canvas.save(dest)
        written.append(dest)
    return written


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("raw_sheet")
    p.add_argument("theme")
    args = p.parse_args()
    paths = slice_sheet(Path(args.raw_sheet), args.theme)
    print(f"sliced {len(paths)} props for {args.theme}: {[x.name for x in paths]}")
