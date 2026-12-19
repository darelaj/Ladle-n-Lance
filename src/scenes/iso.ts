// Screen math for the isometric board. No Phaser here, so it can be tested.
import { Grid } from '../core/grid';
import type { Pos, TileKind } from '../core/grid';

export type Point = { x: number; y: number };
export const ISO = { tileW: 64, tileH: 32, step: 14, base: 10 };
const HW = ISO.tileW / 2;
const HH = ISO.tileH / 2;

/** Screen position of the centre of a tile's top face. */
export const isoCenter = (p: Pos, height: number, origin: Point): Point => ({
  x: origin.x + (p.x - p.y) * HW,
  y: origin.y + (p.x + p.y) * HH - height * ISO.step,
});

/** The map as drawn where water lies below the deck: every water tile one level down. Rules keep the real map. */
export const sinkWater = (grid: Grid) =>
  new Grid(grid.tiles.map((row) => row.map((t) => (t.kind === 'water' ? { ...t, height: t.height - 1 } : t))), grid.spawns);

/** Draw order: tiles nearer the viewer are on top. Layers: 0 block, 1 highlight, 2 unit or prop. */
export const depthOf = (p: Pos, layer: number) => (p.x + p.y) * 10 + layer;

/** How many variants a theme's block atlas holds, in column order. `detail` is floor with something on it. */
export type BlockCounts = { floor: number; detail: number; water: number; slick: number; dirty: number; well: number; stone?: number };
const COLUMNS = ['floor', 'detail', 'water', 'slick', 'dirty', 'well', 'stone'] as const;

/** A well scattered number for a place, always the same. */
export function placeHash({ x, y }: Pos) {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Whether floor at `p` is laid with stone slabs, in a theme that has them. */
export const inStonePatch = (p: Pos) => placeHash({ x: Math.floor(p.x / 3), y: Math.floor(p.y / 3) }) % 3 === 0;

/** Bitmask (NW=1, NE=2, SE=4, SW=8) -> slot index in a 16-block 4x4 water auto-tile sheet. */
const WATER_SLOT = [0, 1, 2, 5, 3, 9, 6, 11, 4, 8, 10, 12, 7, 13, 14, 15];

/** 4-bit bank wall mask for a water tile: NW=1 (x-1,y), NE=2 (x,y-1), SE=4 (x+1,y), SW=8 (x,y+1). */
export function waterMask(grid: Grid, { x, y }: Pos): number {
  const bank = (nx: number, ny: number) => {
    const t = grid.tiles[ny]?.[nx];
    return !!t && t.kind !== 'void' && t.kind !== 'water';
  };
  return (bank(x - 1, y) ? 1 : 0) | (bank(x, y - 1) ? 2 : 0) | (bank(x + 1, y) ? 4 : 0) | (bank(x, y + 1) ? 8 : 0);
}

/** Whether a floor tile spans a chasm gap (e.g. rooftop plank bridge with void on two opposite sides). */
export function isBridgeTile(grid: Grid, { x, y }: Pos): boolean {
  const t = grid.tiles[y]?.[x];
  if (!t || t.kind !== 'floor') return false;
  const isVoid = (nx: number, ny: number) => grid.tiles[ny]?.[nx]?.kind === 'void';
  const isSolid = (nx: number, ny: number) => {
    const n = grid.tiles[ny]?.[nx];
    return !!n && n.kind !== 'void';
  };
  return (isVoid(x, y - 1) && isVoid(x, y + 1) && isSolid(x - 1, y) && isSolid(x + 1, y))
    || (isVoid(x - 1, y) && isVoid(x + 1, y) && isSolid(x, y - 1) && isSolid(x, y + 1));
}

/** Frame in a theme's block atlas (one row per height 0-3), or null for void. */
export function blockFrame(
  kind: TileKind,
  p: Pos,
  height: number,
  counts: BlockCounts,
  waterMode?: boolean | number,
  bridge?: boolean,
): number | null {
  if (kind === 'void') return null;
  const h = placeHash(p);
  // about one floor in eight carries a detail; wall borrows floor's side walls
  const base = kind === 'wall' ? 'floor' : kind;
  // stone slabs lie in patches, never one stray slab among the planks
  const stone = base === 'floor' && counts.stone && inStonePatch(p);
  const useBridge = bridge === true && base === 'floor' && counts.detail > 0;
  const group = useBridge ? 'detail' : stone ? 'stone' : base === 'floor' && counts.detail && h % 8 === 0 ? 'detail' : base;
  const first = COLUMNS.slice(0, COLUMNS.indexOf(group)).reduce((n, k) => n + (counts[k] ?? 0), 0);
  const total = COLUMNS.reduce((n, k) => n + (counts[k] ?? 0), 0);
  let variant = (h >>> 3) % counts[group]!;
  if (useBridge) variant = 0;
  else if (bridge === false && group === 'detail' && counts.detail > 1) variant = 1 + ((h >>> 3) % (counts.detail - 1));
  if (group === 'water' && counts.water === 16 && typeof waterMode === 'number') variant = WATER_SLOT[waterMode & 15];
  else if (group === 'water' && counts.water === 2 && typeof waterMode === 'boolean') variant = waterMode ? 1 : 0;
  return Math.min(height, 3) * total + first + variant;
}

/** The box the map covers, heights included, when drawn from origin (0, 0). */
export function isoBounds(grid: Grid) {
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
  return { left, right, top, bottom };
}

/** The origin that centres the whole map in an area. */
export function isoOrigin(grid: Grid, area: { w: number; h: number }): Point {
  const { left, right, top, bottom } = isoBounds(grid);
  return { x: Math.round((area.w - left - right) / 2), y: Math.round((area.h - top - bottom) / 2) };
}

export type Facing = 'south-east' | 'south-west' | 'north-west' | 'north-east';

/** The way a unit on `from` looks when it steps or aims at `to`. On screen, +x runs down to the right. */
export function facingOf(from: Pos, to: Pos): Facing {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'south-east' : 'north-west';
  return dy > 0 ? 'south-west' : 'north-east';
}

/** Something standing on a tile; `tall` for a character sprite. */
export type Standing = Pos & { tall?: boolean };

/** Size of a standing unit or prop above its tile's centre, for clicks and hiding. */
const FIGURE = { half: 12, up: 26, tallUp: 48, down: 4 };

const inFigure = (point: Point, c: Point, tall?: boolean) =>
  Math.abs(point.x - c.x) <= FIGURE.half && point.y - c.y >= -(tall ? FIGURE.tallUp : FIGURE.up) && point.y - c.y <= FIGURE.down;

/** Inside a block's silhouette: top face or sides. */
function inBlock(point: Point, c: Point, height: number) {
  const dx = Math.abs(point.x - c.x);
  if (dx > HW) return false;
  const slope = HH * (1 - dx / HW);
  const dy = point.y - c.y;
  return dy >= -slope && dy <= slope + height * ISO.step + ISO.base;
}

const solid = (grid: Grid) =>
  grid.tiles
    .flatMap((row, y) => row.map((t, x) => ({ x, y, t })))
    .filter(({ t }) => t.kind !== 'void')
    .sort((a, b) => b.x + b.y - (a.x + a.y));
const standing = (list: Standing[], x: number, y: number) => list.find((p) => p.x === x && p.y === y);

/**
 * The tile at a screen point, or null. Figures in `occupied` win over blocks, so a unit
 * standing behind a tall block can still be clicked (it is drawn through it).
 */
export function pickTile(grid: Grid, point: Point, origin: Point, occupied: Standing[] = []): Pos | null {
  const tiles = solid(grid);
  const center = ({ x, y, t }: (typeof tiles)[number]) => isoCenter({ x, y }, t.height, origin);
  const onFigure = (s: (typeof tiles)[number]) => {
    const who = standing(occupied, s.x, s.y);
    return !!who && inFigure(point, center(s), who.tall);
  };
  const hit = tiles.find(onFigure) ?? tiles.find((s) => inBlock(point, center(s), s.t.height));
  return hit ? { x: hit.x, y: hit.y } : null;
}

/** Whether a good part of the figure on `p` is behind blocks or figures nearer the viewer. */
export function isCovered(grid: Grid, p: Pos, origin: Point, occupied: Standing[]): boolean {
  const c = isoCenter(p, grid.heightAt(p), origin);
  const front = solid(grid).filter((s) => s.x + s.y > p.x + p.y);
  const samples = [-6, 0, 6].flatMap((dx) => [-22, -14, -6].map((dy) => ({ x: c.x + dx, y: c.y + dy })));
  const covered = samples.filter((point) =>
    front.some((s) => {
      const at = isoCenter(s, s.t.height, origin);
      const who = standing(occupied, s.x, s.y);
      return inBlock(point, at, s.t.height) || (!!who && inFigure(point, at, who.tall));
    }),
  );
  return covered.length >= 3;
}

/** Whether a tile's top face is partly hidden behind a higher block nearer the viewer. */
export function isTileCovered(grid: Grid, p: Pos, origin: Point): boolean {
  const c = isoCenter(p, grid.heightAt(p), origin);
  const front = solid(grid).filter((s) => s.x + s.y > p.x + p.y);
  if (!front.length) return false;
  const samples: Point[] = [
    c,
    { x: c.x, y: c.y - HH + 3 },
    { x: c.x + HW - 6, y: c.y },
    { x: c.x, y: c.y + HH - 3 },
    { x: c.x - HW + 6, y: c.y },
  ];
  return samples.some((pt) =>
    front.some((s) => inBlock(pt, isoCenter(s, s.t.height, origin), s.t.height)),
  );
}

/** Whether a structure reaching `up` above the tile `on` is drawn over someone standing behind it. */
export function structureHides(grid: Grid, on: Pos, up: number, units: Pos[], origin: Point): boolean {
  const c = isoCenter(on, grid.heightAt(on), origin);
  return units.some((u) => {
    if (u.x + u.y >= on.x + on.y) return false;
    const at = isoCenter(u, grid.heightAt(u), origin);
    return Math.abs(at.x - c.x) < HW && at.y > c.y - up && at.y - FIGURE.tallUp < c.y;
  });
}

/** Filled part of an HP bar `width` units long; at least 1 while any HP is left. */
export function hpBarWidth(hp: number, maxHp: number, width: number) {
  if (hp <= 0) return 0;
  return Math.max(1, Math.min(width, Math.round((width * hp) / maxHp)));
}

/** Zoom to open a fight at: close enough to show the painted tiles, unless the whole map fits even closer. */
export const openZoom = (viewWidth: number, fit: number, max: number) => Math.max(fit, Math.min(max, Math.floor(viewWidth / (10 * 64))));
