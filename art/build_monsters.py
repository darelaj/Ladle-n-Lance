"""Make the sprite files of the ingredient monsters from their PixelLab pictures.

Usage, from the repo root: python art/build_monsters.py

Reads assets/source/monsters/<id>/: south-east.png and north-east.png (64x64, standing) and
attack-south-east.png and attack-north-east.png (320x80, four frames, feet at row 69).
Writes assets/sprites/<id>/. A monster whose back view or attacks are not there yet is skipped.
Only mirrors and moves whole pixels: nothing is scaled or smoothed.
"""
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "assets" / "source" / "monsters"
SIZE, FRAME, FOOT_Y, DOWN_Y = 64, 80, 69, 71
# These fall over from the end of their attack: the crab's raised claw would prop its body up.
FALLS_FROM_ATTACK = {"crab"}
# These sit upright seen from behind, so upside down they would stand on their head: use the front view.
FALLS_FROM_FRONT = {"chili_lizard"}


def on_ground(img: Image.Image, size: int, ground: int) -> Image.Image:
    """The body centred on a square canvas, its lowest pixel just above row `ground`."""
    body = img.crop(img.getbbox())
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(body, ((size - body.width) // 2, ground - body.height))
    return out


def save(img: Image.Image, who: str, kind: str, facing: str) -> None:
    path = ROOT / "assets" / "sprites" / who / kind / f"{facing}.png"
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path)


def build(who: str) -> bool:
    folder = SOURCE / who
    names = [f"{pose}{side}" for pose in ("", "attack-") for side in ("south-east", "north-east")]
    if not all((folder / f"{n}.png").exists() for n in names):
        return False
    for side in ("south-east", "north-east"):
        standing = Image.open(folder / f"{side}.png").convert("RGBA")
        attack = Image.open(folder / f"attack-{side}.png").convert("RGBA")
        view = on_ground(standing, SIZE, SIZE)
        save(view, who, "rotations", side)
        save(ImageOps.mirror(view), who, "rotations", side.replace("east", "west"))
        save(attack, who, "attack", side)
        save(on_ground(standing, FRAME, FOOT_Y), who, "hit", side)
        fallen = attack.crop((attack.width - FRAME, 0, attack.width, FRAME)) if who in FALLS_FROM_ATTACK else standing
        if who in FALLS_FROM_FRONT:
            fallen = Image.open(folder / "south-east.png").convert("RGBA")
        save(on_ground(ImageOps.flip(fallen), FRAME, DOWN_Y), who, "down", side)
    return True


if __name__ == "__main__":
    for d in sorted(SOURCE.iterdir()):
        print(d.name, "built" if build(d.name) else "skipped: pictures missing")
