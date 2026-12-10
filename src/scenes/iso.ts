// Screen math for the isometric board. No Phaser here, so it can be tested.
import type { Grid, Pos } from '../core/grid';

export type Point = { x: number; y: number };
export const ISO = { tileW: 64, tileH: 32, step: 14, base: 10 };
const HW = ISO.tileW / 2;
const HH = ISO.tileH / 2;

/** Screen position of the centre of a tile's top face. */
export const isoCenter = (p: Pos, height: number, origin: Point): Point => ({
  x: origin.x + (p.x - p.y) * HW,
  y: origin.y + (p.x + p.y) * HH - height * ISO.step,
});

/** Draw order: tiles nearer the viewer are on top. Layers: 0 block, 1 highlight, 2 unit or prop. */
export const depthOf = (p: Pos, layer: number) => (p.x + p.y) * 10 + layer;

/** The origin that centres the whole map, heights included, in an area. */
export function isoOrigin(grid: Grid, area: { w: number; h: number }): Point {
  const o = { x: 0, y: 0 };
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
  grid.tiles.forEach((row, y) =>
    row.forEach((t, x) => {
      const c = isoCenter({ x, y }, t.height, o);
      left = Math.min(left, c.x - HW);
      right = Math.max(right, c.x + HW);
      top = Math.min(top, c.y - HH);
      bottom = Math.max(bottom, c.y + HH + t.height * ISO.step + ISO.base);
    }),
  );
  return { x: Math.round((area.w - left - right) / 2), y: Math.round((area.h - top - bottom) / 2) };
}

/** Size of a standing unit or prop above its tile's centre, for clicks. */
const FIGURE = { half: 12, up: 26, down: 4 };

/** The tile drawn at a screen point (its block, or a figure in `occupied` standing on it), or null. */
export function pickTile(grid: Grid, point: Point, origin: Point, occupied: Pos[] = []): Pos | null {
  const frontFirst = grid.tiles
    .flatMap((row, y) => row.map((t, x) => ({ x, y, t })))
    .filter(({ t }) => t.kind !== 'void')
    .sort((a, b) => b.x + b.y - (a.x + a.y));
  for (const { x, y, t } of frontFirst) {
    const c = isoCenter({ x, y }, t.height, origin);
    const dx = Math.abs(point.x - c.x);
    const dy = point.y - c.y;
    if (dx <= FIGURE.half && dy >= -FIGURE.up && dy <= FIGURE.down && occupied.some((p) => p.x === x && p.y === y)) return { x, y };
    if (dx > HW) continue;
    const slope = HH * (1 - dx / HW);
    if (dy >= -slope && dy <= slope + t.height * ISO.step + ISO.base) return { x, y };
  }
  return null;
}
