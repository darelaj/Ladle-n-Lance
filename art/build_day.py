"""Daylight versions of the pictures around the board, made from the night ones: python art/build_day.py
Needs Pillow and Node. Writes assets/scenery/<place>/backdrop-day.webp and assets/scenery/docks/sea_day.png."""
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SCENERY = ROOT / 'assets' / 'scenery'
SEA_DARK, SEA_LIGHT = (52, 122, 142), (150, 214, 214)

with tempfile.TemporaryDirectory() as tmp:
    nights = sorted(SCENERY.glob('*/backdrop.webp'))
    for path in nights:
        image = Image.open(path).convert('RGB')
        (Path(tmp) / f'{path.parent.name}.rgb').write_bytes(image.tobytes())
    subprocess.run(['node', str(ROOT / 'art' / 'day.mjs'), tmp, *map(str, image.size)], check=True)
    for path in nights:
        raw = (Path(tmp) / f'{path.parent.name}-day.rgb').read_bytes()
        Image.frombytes('RGB', image.size, raw).save(path.with_name('backdrop-day.webp'), quality=88, method=6)

# the sea keeps its waves: its own light and dark, spread between two daytime blues
sea = Image.open(SCENERY / 'docks' / 'sea.png').convert('L')
low, high = sea.getextrema()
ramp = [[round(a + (b - a) * min(1, max(0, (v - low) / (high - low)))) for v in range(256)] for a, b in zip(SEA_DARK, SEA_LIGHT)]
Image.merge('RGB', [sea.point(r) for r in ramp]).save(SCENERY / 'docks' / 'sea_day.png', optimize=True)
