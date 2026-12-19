"""Slice 2x2 magenta-keyed throwable barrel/bucket sheets into 32x32 RGBA PNGs in assets/props/.

Usage:
  python art/slice_throwables.py <raw_sheet.jpg> <tl_name> <tr_name> <bl_name> <br_name>
"""
import sys
from pathlib import Path
from PIL import Image
from icon_samples import key_and_despill

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "props"
SIZE = 32
FOOT_Y = 30


def slice_4(raw_path: Path, names: list[str]):
    OUT.mkdir(parents=True, exist_ok=True)
    sheet = Image.open(raw_path).convert("RGBA")
    sw, sh = sheet.size
    cw, ch = sw / 2.0, sh / 2.0
    for idx, name in enumerate(names):
        col, row = idx % 2, idx // 2
        box = (int(round(col * cw)), int(round(row * ch)), int(round((col + 1) * cw)), int(round((row + 1) * ch)))
        keyed = key_and_despill(sheet.crop(box))
        bbox = keyed.getbbox()
        if not bbox:
            continue
        crop = keyed.crop(bbox)
        pw, ph = crop.size
        scale = min((SIZE - 2) / pw, (SIZE - 2) / ph)
        nw, nh = max(1, int(round(pw * scale))), max(1, int(round(ph * scale)))
        resized = crop.resize((nw, nh), Image.Resampling.NEAREST)
        canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
        canvas.paste(resized, ((SIZE - nw) // 2, max(0, FOOT_Y - nh)), resized)
        canvas.save(OUT / f"{name}.png")
        print(f"wrote assets/props/{name}.png")


if __name__ == "__main__":
    slice_4(Path(sys.argv[1]), sys.argv[2:6])
