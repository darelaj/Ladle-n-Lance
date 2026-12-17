"""Slice a 4x2 Gemini Style B icon sheet into 24x24 RGBA PNGs.

Usage, from repo root:
  python art/slice_icons.py <raw_sheet.jpg> id1 id2 id3 id4 id5 id6 id7 id8 [--out assets/icons]
Use '-' for any unused slot in the 4x2 grid.
"""
import argparse
from pathlib import Path
from PIL import Image
from icon_samples import key_and_despill, trim_and_fit

ROOT = Path(__file__).resolve().parent.parent


def slice_sheet(raw_path: Path, ids: list[str], out_dir: Path, size: int = 24, pad: int = 0) -> list[Path]:
    if len(ids) > 8:
        raise ValueError(f"Expected at most 8 IDs for a 4x2 grid, got {len(ids)}")
    out_dir.mkdir(parents=True, exist_ok=True)
    sheet = Image.open(raw_path).convert("RGBA")
    sw, sh = sheet.size
    cw, ch = sw / 4.0, sh / 2.0
    written: list[Path] = []
    for idx, icon_id in enumerate(ids):
        if not icon_id or icon_id == "-":
            continue
        col, row = idx % 4, idx // 4
        box = (int(round(col * cw)), int(round(row * ch)), int(round((col + 1) * cw)), int(round((row + 1) * ch)))
        cell = key_and_despill(sheet.crop(box))
        icon = trim_and_fit(cell, target=size, pad=pad)
        dest = out_dir / f"{icon_id}.png"
        icon.save(dest)
        written.append(dest)
    return written


def main() -> None:
    ap = argparse.ArgumentParser(description="Slice a 4x2 Gemini Style B icon sheet into 24x24 PNGs.")
    ap.add_argument("raw_sheet", type=Path, help="Path to the 4x2 Gemini sheet image")
    ap.add_argument("ids", nargs="+", help="Up to 8 icon IDs in row-major order ('-' to skip)")
    ap.add_argument("--out", type=Path, default=ROOT / "assets" / "icons", help="Output directory")
    ap.add_argument("--size", type=int, default=24, help="Target square icon size (default 24)")
    ap.add_argument("--pad", type=int, default=0, help="Outer transparent padding in px (default 0)")
    args = ap.parse_args()
    written = slice_sheet(args.raw_sheet, args.ids, args.out, args.size, args.pad)
    print(f"Wrote {len(written)} icons to {args.out}")


if __name__ == "__main__":
    main()
