"""Draw ingredient icons and cooking bowls into assets/ingredients/.

A port of ICON, SOUP and bowl() in docs/concept/ui/recipe-book-cook.html,
drawn pixel by pixel with no anti-aliasing, then given a 1 px outline
(4 directions). Fractional shape coordinates are kept as they are, and
line endpoints round half up, as JavaScript Math.round does.

Usage, from repo root:
  python art/ingredient_icons.py
"""
import math
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "ingredients"

ICON_SIZE = 24
BOWL_W, BOWL_H = 96, 56
OUTLINE = "#2d170d"

SOUP = {"meat": "#a8582f", "fish": "#d9a860", "veg": "#86a848", "spice": "#cf5f2c", "odd": "#7f7a94"}


def rgba(hex_: str) -> tuple:
    h = hex_.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


def rnd(v: float) -> int:
    """JavaScript Math.round: halves go up, so -0.5 -> 0."""
    return math.floor(v + 0.5)


class Canvas:
    """Collects coloured pixels inside a w x h box, like the mockup's art() helper."""

    def __init__(self, w: int, h: int) -> None:
        self.w, self.h = w, h
        self.px: dict = {}

    def set(self, x: int, y: int, col) -> None:
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[(x, y)] = rgba(col) if isinstance(col, str) else col

    def ell(self, cx, cy, rx, ry, col) -> None:
        for y in range(self.h):
            for x in range(self.w):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                    self.set(x, y, col)

    def rect(self, x0, y0, rw, rh, col) -> None:
        for y in range(y0, y0 + rh):
            for x in range(x0, x0 + rw):
                self.set(x, y, col)

    def line(self, x0, y0, x1, y1, t, col) -> None:
        n = max(abs(x1 - x0), abs(y1 - y0))
        if n == 0:
            return
        for i in range(n + 1):
            self.rect(rnd(x0 + (x1 - x0) * i / n), rnd(y0 + (y1 - y0) * i / n), t, t, col)


def art(w: int, h: int, draw) -> dict:
    """Run draw on a canvas, then add the outline. Returns every pixel, outline included."""
    c = Canvas(w, h)
    draw(c)
    out = dict(c.px)
    for x, y in c.px:
        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + a, y + b
            if 0 <= nx < w and 0 <= ny < h and (nx, ny) not in c.px:
                out[(nx, ny)] = rgba(OUTLINE)
    return out


def to_image(px: dict, w: int, h: int) -> Image.Image:
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for (x, y), col in px.items():
        img.putpixel((x, y), col)
    return img


def _game_meat(p: Canvas) -> None:
    p.line(8, 14, 4, 18, 2, "#f3e6c8"); p.ell(3.5, 18, 1.8, 1.8, "#f3e6c8"); p.ell(6, 20, 1.8, 1.8, "#f3e6c8")
    p.ell(14, 9, 7.3, 6.3, "#8e3a22"); p.ell(13.5, 8.2, 6.2, 5, "#b9562f"); p.ell(12, 6.5, 3, 1.8, "#e39258")


def _harbor_fish(p: Canvas) -> None:
    for i in range(6):
        p.rect(16 + i, 12 - i, 1, 1 + i * 2, "#3f6f93")
    p.ell(10.5, 12, 8, 5, "#5b94b9"); p.ell(10, 14.4, 6, 2.4, "#d5e6e6"); p.ell(11, 9, 4, 1.2, "#8fc0d8")
    p.rect(5, 11, 2, 2, "#1d1410"); p.line(9, 11, 9, 14, 1, "#3f6f93")


def _wild_greens(p: Canvas) -> None:
    p.ell(6.5, 9, 3.4, 6, "#3f7a35"); p.ell(17, 9, 3.4, 6, "#3f7a35"); p.ell(11.8, 7.5, 4, 6.5, "#69a845")
    p.line(11, 3, 11, 13, 1, "#a9d16f"); p.line(6, 6, 9, 15, 1, "#8dbb59"); p.line(17, 6, 14, 15, 1, "#8dbb59")
    p.rect(9, 14, 6, 7, "#b9d58a"); p.rect(8, 16, 8, 2, "#b23a2e")


def _rock_spice(p: Canvas) -> None:
    p.rect(6, 8, 12, 13, "#e6d8b4"); p.rect(7, 12, 10, 8, "#c6532a"); p.rect(7, 12, 10, 1, "#ea8a4a")
    p.rect(9, 15, 2, 1, "#f3b36b"); p.rect(13, 17, 2, 1, "#f3b36b"); p.rect(7, 4, 10, 4, "#8a5a2c"); p.rect(7, 4, 10, 1, "#c08b4a")


def _odd_scrap(p: Canvas) -> None:
    for x, y in [(10, 2), (10, 18), (2, 10), (18, 10), (4, 4), (16, 4), (4, 16), (16, 16)]:
        p.rect(x, y, 4, 4, "#7d838c")
    p.ell(11.5, 11.5, 7.5, 7.5, "#9aa1aa"); p.ell(10.5, 10, 5, 4.5, "#c3c9cf"); p.ell(11.5, 11.5, 2.8, 2.8, "#4a3426")


def _golden_stock(p: Canvas) -> None:
    p.ell(11.5, 14, 8, 7, "#b5761b"); p.ell(10.5, 13, 6.4, 5.4, "#e5a935"); p.ell(8.5, 11, 2, 2, "#ffe08a")
    p.rect(7, 4, 10, 4, "#f3e6c8"); p.rect(7, 7, 10, 1, "#a8322a")


def _deep_pearl(p: Canvas) -> None:
    p.ell(11.5, 15, 9, 5.5, "#6a5a86"); p.ell(11.5, 13.6, 7, 3, "#b7a4cf"); p.ell(11.5, 9.5, 5, 5, "#dfeaf0")
    p.ell(10, 8, 1.8, 1.8, "#ffffff")


def _ember_pepper(p: Canvas) -> None:
    p.line(6, 6, 8, 12, 5, "#b32a1c"); p.line(8, 12, 16, 18, 4, "#b32a1c"); p.line(16, 18, 20, 18, 2, "#e5682c")
    p.line(7, 8, 10, 13, 1, "#f39a52"); p.rect(6, 3, 5, 3, "#4c7a33"); p.rect(8, 1, 2, 2, "#4c7a33")


ICON = {
    "game_meat": _game_meat,
    "harbor_fish": _harbor_fish,
    "wild_greens": _wild_greens,
    "rock_spice": _rock_spice,
    "odd_scrap": _odd_scrap,
    "golden_stock": _golden_stock,
    "deep_pearl": _deep_pearl,
    "ember_pepper": _ember_pepper,
}


def bowl_draw(soup: str | None):
    """The mockup's bowl() with no ingredients. soup None is the empty bowl (plate, no strip)."""

    def draw(p: Canvas) -> None:
        if soup is None:
            p.ell(48, 34, 30, 6.5, rgba("#c9a873")); p.ell(48, 33, 26, 5, rgba("#b08a55"))
        for y in range(30, 52):
            r = 32 * math.sqrt(max(0, 1 - ((y - 30) / 23) ** 2))
            for x in range(math.ceil(48 - r), math.floor(48 + r) + 1):
                if x < 48 - r * 0.45:
                    col = "#e9c58a"
                elif x > 48 + r * 0.5:
                    col = "#9a6332"
                else:
                    col = "#c58a4c"
                p.rect(x, y, 1, 1, rgba(col))
        for x in range(17, 80, 8):
            p.rect(x, 36, 4, 2, rgba("#a8322a"))
        p.rect(16, 29, 65, 3, rgba("#f0d6a0"))
        if soup is not None:
            p.rect(19, 28, 59, 2, rgba(soup))
        p.rect(38, 52, 21, 3, rgba("#9a6332"))

    return draw


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, draw in ICON.items():
        to_image(art(ICON_SIZE, ICON_SIZE, draw), ICON_SIZE, ICON_SIZE).save(OUT / f"{name}.png")
    for cat, soup in {"empty": None, **SOUP}.items():
        to_image(art(BOWL_W, BOWL_H, bowl_draw(soup)), BOWL_W, BOWL_H).save(OUT / f"bowl-{cat}.png")


if __name__ == "__main__":
    main()
