"""Slice a 4x2 Gemini character animation sheet into 80x80 RGBA strips/frames.

Layout (4 cols x 2 rows):
  Row 0: idle_1..idle_4  -> assets/sprites/<who>/idle/<facing>.png (320x80)
  Row 1: attack_1, attack_2 -> assets/sprites/<who>/attack/<facing>.png (160x80)
         hit                -> assets/sprites/<who>/hit/<facing>.png (80x80)
         down               -> assets/sprites/<who>/down/<facing>.png (80x80)

Usage, from repo root:
  python art/slice_anim.py <raw_sheet.jpg> <who> <facing>
"""
import argparse
from pathlib import Path
from PIL import Image
from icon_samples import key_and_despill

ROOT = Path(__file__).resolve().parent.parent
FRAME = 80
FOOT_Y = 69
DOWN_Y = 71


def _crop_pose(cell: Image.Image) -> Image.Image:
    bbox = cell.getbbox()
    return cell.crop(bbox) if bbox else Image.new("RGBA", (1, 1), (0, 0, 0, 0))


def _place_frame(pose: Image.Image, scale: float, foot_y: int) -> Image.Image:
    pw, ph = pose.size
    sw = max(1, int(round(pw * scale)))
    sh = max(1, int(round(ph * scale)))
    if sw > FRAME or sh > 76:
        clamp = min(FRAME / sw, 76 / sh)
        sw = max(1, int(round(sw * clamp)))
        sh = max(1, int(round(sh * clamp)))
    resized = pose.resize((sw, sh), Image.Resampling.NEAREST)
    frame = Image.new("RGBA", (FRAME, FRAME), (0, 0, 0, 0))
    x = (FRAME - sw) // 2
    y = max(0, foot_y - sh)
    frame.paste(resized, (x, y), resized)
    return frame


def slice_anim_sheet(raw_path: Path, who: str, facing: str) -> list[Path]:
    sprites_dir = ROOT / "assets" / "sprites" / who
    ref_path = sprites_dir / "rotations" / f"{facing}.png"
    if not ref_path.exists():
        ref_path = sprites_dir / "rotations" / "south-east.png"
    ref_img = Image.open(ref_path).convert("RGBA")
    ref_bbox = ref_img.getbbox()
    ref_h = (ref_bbox[3] - ref_bbox[1]) if ref_bbox else 60

    sheet = Image.open(raw_path).convert("RGBA")
    sw, sh = sheet.size
    cw, ch = sw / 4.0, sh / 2.0

    poses: list[Image.Image] = []
    for idx in range(8):
        col, row = idx % 4, idx // 4
        box = (int(round(col * cw)), int(round(row * ch)), int(round((col + 1) * cw)), int(round((row + 1) * ch)))
        poses.append(_crop_pose(key_and_despill(sheet.crop(box))))

    raw_h = max(1, poses[0].size[1])
    scale = ref_h / raw_h

    frames = [_place_frame(p, scale, DOWN_Y if i == 7 else FOOT_Y) for i, p in enumerate(poses)]

    written: list[Path] = []
    strips = [
        ("idle", frames[0:4]),
        ("attack", frames[4:6]),
        ("hit", frames[6:7]),
        ("down", frames[7:8]),
    ]
    for kind, group in strips:
        out_dir = sprites_dir / kind
        out_dir.mkdir(parents=True, exist_ok=True)
        strip = Image.new("RGBA", (FRAME * len(group), FRAME), (0, 0, 0, 0))
        for i, fr in enumerate(group):
            strip.paste(fr, (i * FRAME, 0), fr)
        dest = out_dir / f"{facing}.png"
        strip.save(dest)
        written.append(dest)
    return written


def slice_strip(raw_path: Path, who: str, kind: str, facing: str, cols: int, rows: int = 1) -> Path:
    """Slice an arbitrary cols x rows magenta-keyed strip (e.g. 6-frame walk/attack or 8-frame idle)."""
    sprites_dir = ROOT / "assets" / "sprites" / who
    ref_path = sprites_dir / "rotations" / f"{facing}.png"
    if not ref_path.exists():
        ref_path = sprites_dir / "rotations" / "south-east.png"
    ref_img = Image.open(ref_path).convert("RGBA")
    ref_bbox = ref_img.getbbox()
    ref_h = (ref_bbox[3] - ref_bbox[1]) if ref_bbox else 60

    sheet = Image.open(raw_path).convert("RGBA")
    sw, sh = sheet.size
    cw, ch = sw / float(cols), sh / float(rows)
    poses: list[Image.Image] = []
    for row in range(rows):
        for col in range(cols):
            box = (int(round(col * cw)), int(round(row * ch)), int(round((col + 1) * cw)), int(round((row + 1) * ch)))
            poses.append(_crop_pose(key_and_despill(sheet.crop(box))))
    scale = ref_h / max(1, poses[0].size[1])
    frames = [_place_frame(p, scale, DOWN_Y if kind == "down" else FOOT_Y) for p in poses]
    out_dir = sprites_dir / kind
    out_dir.mkdir(parents=True, exist_ok=True)
    strip = Image.new("RGBA", (FRAME * len(frames), FRAME), (0, 0, 0, 0))
    for i, fr in enumerate(frames):
        strip.paste(fr, (i * FRAME, 0), fr)
    dest = out_dir / f"{facing}.png"
    strip.save(dest)
    return dest


def main() -> None:
    ap = argparse.ArgumentParser(description="Slice a Gemini character animation sheet into 80x80 strips.")
    ap.add_argument("raw_sheet", type=Path, help="Path to the sheet image")
    ap.add_argument("who", help="Character/enemy folder under assets/sprites/")
    ap.add_argument("facing", help="Direction filename (e.g. south-east or north-east)")
    ap.add_argument("--strip", choices=["idle", "walk", "attack", "hit", "down"], help="Slice a dedicated multi-frame strip")
    ap.add_argument("--cols", type=int, default=6, help="Columns when using --strip (default 6)")
    ap.add_argument("--rows", type=int, default=1, help="Rows when using --strip (default 1)")
    args = ap.parse_args()
    if args.strip:
        dest = slice_strip(args.raw_sheet, args.who, args.strip, args.facing, args.cols, args.rows)
        print(f"Wrote {args.cols * args.rows}-frame strip: {dest}")
    else:
        written = slice_anim_sheet(args.raw_sheet, args.who, args.facing)
        print(f"Wrote {len(written)} animation assets for {args.who}/{args.facing}")


if __name__ == "__main__":
    main()
