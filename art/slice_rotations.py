"""Slice a 2-column Gemini turnaround sheet into 64x64 4-direction rotation PNGs.

Usage, from repo root:
  python art/slice_rotations.py <raw_sheet.jpg> <who> [--left-facing south-west|south-east] [--right-facing north-east|north-west] [--max-h 60]
"""
import argparse
from pathlib import Path
from PIL import Image
from icon_samples import key_and_despill

ROOT = Path(__file__).resolve().parent.parent
SIZE = 64


def _trim(img: Image.Image) -> Image.Image:
    bbox = img.getbbox()
    return img.crop(bbox) if bbox else Image.new("RGBA", (1, 1), (0, 0, 0, 0))


def _place(pose: Image.Image, scale: float) -> Image.Image:
    pw, ph = pose.size
    sw = max(1, int(round(pw * scale)))
    sh = max(1, int(round(ph * scale)))
    resized = pose.resize((sw, sh), Image.Resampling.NEAREST)
    canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    x = (SIZE - sw) // 2
    y = max(0, SIZE - sh)
    canvas.paste(resized, (x, y), resized)
    return canvas


def slice_rotations(
    raw_path: Path,
    who: str,
    left_facing: str = "south-east",
    right_facing: str = "north-east",
    max_h: int = 60,
) -> list[Path]:
    sheet = Image.open(raw_path).convert("RGBA")
    w, h = sheet.size
    half = w // 2
    left = _trim(key_and_despill(sheet.crop((0, 0, half, h))))
    right = _trim(key_and_despill(sheet.crop((half, 0, w, h))))

    max_w = max(left.size[0], right.size[0], 1)
    max_h_raw = max(left.size[1], right.size[1], 1)
    scale = min(62.0 / max_w, float(max_h) / max_h_raw)

    left_img = _place(left, scale)
    right_img = _place(right, scale)

    opp_south = "south-west" if left_facing == "south-east" else "south-east"
    opp_north = "north-west" if right_facing == "north-east" else "north-east"

    out_dir = ROOT / "assets" / "sprites" / who / "rotations"
    out_dir.mkdir(parents=True, exist_ok=True)
    outputs = {
        left_facing: left_img,
        opp_south: left_img.transpose(Image.Transpose.FLIP_LEFT_RIGHT),
        right_facing: right_img,
        opp_north: right_img.transpose(Image.Transpose.FLIP_LEFT_RIGHT),
    }
    written: list[Path] = []
    for name, img in outputs.items():
        dest = out_dir / f"{name}.png"
        img.save(dest)
        written.append(dest)
    return written


def main() -> None:
    ap = argparse.ArgumentParser(description="Slice a 2-column turnaround sheet into 64x64 4-direction PNGs.")
    ap.add_argument("raw_sheet", type=Path, help="Path to 2-column turnaround sheet")
    ap.add_argument("who", help="Character/enemy folder under assets/sprites/")
    ap.add_argument("--left-facing", default="south-east", choices=["south-east", "south-west"])
    ap.add_argument("--right-facing", default="north-east", choices=["north-east", "north-west"])
    ap.add_argument("--max-h", type=int, default=60, help="Max sprite height in 64x64 frame (default 60)")
    args = ap.parse_args()
    written = slice_rotations(args.raw_sheet, args.who, args.left_facing, args.right_facing, args.max_h)
    print(f"Wrote {len(written)} rotation sprites for {args.who}")


if __name__ == "__main__":
    main()
