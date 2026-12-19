import { describe, expect, test } from 'vitest';
import { parseMap } from '../core/grid';
import { blockFrame, structureHides, facingOf, isBridgeTile, isCovered, isTileCovered, isoCenter, isoOrigin, pickTile, hpBarWidth, openZoom, sinkWater, waterMask } from './iso';

const o = { x: 0, y: 0 };
const g = (rows: string[], h?: string[]) => parseMap(rows, { min: 1, max: 11 }, h);

describe('isometric projection', () => {
  test('projects tiles and heights', () => {
    expect(isoCenter({ x: 1, y: 0 }, 0, o)).toEqual({ x: 32, y: 16 });
    expect(isoCenter({ x: 0, y: 1 }, 2, o)).toEqual({ x: -32, y: -12 });
  });
  test('picks the tile under the pointer', () => {
    expect(pickTile(g(['..', '..']), { x: 0, y: 32 }, o)).toEqual({ x: 1, y: 1 });
    expect(pickTile(g(['..', '..']), { x: 300, y: 0 }, o)).toBeNull();
  });
  test('a tall block in front hides the tile behind it', () => {
    expect(pickTile(g(['..', '..'], ['00', '03']), { x: 0, y: 0 }, o)).toEqual({ x: 1, y: 1 });
  });
  test('clicking a standing figure picks its tile, not the one behind', () => {
    const grid = g(['...', '...', '...']);
    expect(pickTile(grid, { x: 0, y: 10 }, o)).toEqual({ x: 0, y: 0 });
    expect(pickTile(grid, { x: 0, y: 10 }, o, [{ x: 1, y: 1 }])).toEqual({ x: 1, y: 1 });
    expect(pickTile(grid, { x: 0, y: 0 }, o, [{ x: 1, y: 1 }])).toEqual({ x: 0, y: 0 });
  });
  test('knows when a unit is hidden behind terrain or a figure in front', () => {
    const flat = g(['...', '...', '...']);
    const wall = g(['...', '...', '...'], ['000', '030', '000']);
    const step = g(['...', '...', '...'], ['000', '010', '000']);
    const back = { x: 0, y: 0 };
    expect(isCovered(flat, back, o, [back, { x: 1, y: 1 }])).toBe(false);
    expect(isCovered(wall, back, o, [back])).toBe(true);
    expect(isCovered(step, back, o, [back, { x: 1, y: 1 }])).toBe(true);
  });
  test('a hidden unit can still be clicked through the block in front', () => {
    const wall = g(['..', '..'], ['00', '03']);
    expect(pickTile(wall, { x: 0, y: -10 }, o, [{ x: 0, y: 0 }])).toEqual({ x: 0, y: 0 });
  });
  test('sunken water is drawn and picked one level down, leaving the real map alone', () => {
    const real = g(['.~', '..']);
    const drawn = sinkWater(real);
    expect(drawn.heightAt({ x: 1, y: 0 })).toBe(-1);
    expect(drawn.heightAt({ x: 0, y: 0 })).toBe(0);
    expect(real.heightAt({ x: 1, y: 0 })).toBe(0);
    // the strip its top has left is no longer it
    expect(pickTile(real, { x: 32, y: 5 }, o)).toEqual({ x: 1, y: 0 });
    expect(pickTile(drawn, { x: 32, y: 5 }, o)).not.toEqual({ x: 1, y: 0 });
  });
  test('void tiles cannot be picked', () => {
    expect(pickTile(g(['#.', '..']), { x: 0, y: 0 }, o)).toBeNull();
  });
  test('the largest map fits the play area, even with a raised back corner', () => {
    const grid = g(Array(11).fill('.'.repeat(11)), ['3' + '0'.repeat(10), ...Array(10).fill('0'.repeat(11))]);
    const origin = isoOrigin(grid, { w: 720, h: 540 });
    for (const p of [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 10 }, { x: 10, y: 10 }]) {
      const c = isoCenter(p, grid.heightAt(p), origin);
      expect(c.x).toBeGreaterThanOrEqual(32);
      expect(c.x).toBeLessThanOrEqual(688);
      expect(c.y).toBeGreaterThanOrEqual(16);
      expect(c.y).toBeLessThanOrEqual(514);
    }
  });
});

describe('sprites on the board', () => {
  test('faces the way it steps or aims', () => {
    const at = { x: 3, y: 3 };
    expect(facingOf(at, { x: 4, y: 3 })).toBe('south-east');
    expect(facingOf(at, { x: 3, y: 4 })).toBe('south-west');
    expect(facingOf(at, { x: 2, y: 3 })).toBe('north-west');
    expect(facingOf(at, { x: 3, y: 1 })).toBe('north-east');
  });
  test('a tall figure can be clicked on its head', () => {
    const grid = g(['...', '...', '...']);
    const head = { x: 0, y: -10 };
    expect(pickTile(grid, head, o, [{ x: 1, y: 1 }])).not.toEqual({ x: 1, y: 1 });
    expect(pickTile(grid, head, o, [{ x: 1, y: 1, tall: true }])).toEqual({ x: 1, y: 1 });
  });
});

describe('block art atlas', () => {
  // columns in this order, as many of each as the theme's sheets give; one row per height
  const counts = { floor: 6, detail: 3, water: 2, slick: 1, dirty: 9, well: 1 };
  const total = 22;
  const places = Array.from({ length: 400 }, (_, i) => ({ x: i % 20, y: Math.floor(i / 20) }));
  const used = (kind: 'floor' | 'water' | 'slick' | 'dirty' | 'well') => [...new Set(places.map((p) => blockFrame(kind, p, 0, counts)!))].sort((a, b) => a - b);
  const range = (from: number, n: number) => Array.from({ length: n }, (_, i) => from + i);

  test('every variant of a kind turns up, and only its own', () => {
    expect(used('floor')).toEqual(range(0, 9)); // plain and detailed floors
    expect(used('water')).toEqual(range(9, 2));
    expect(used('slick')).toEqual([11]);
    expect(used('dirty')).toEqual(range(12, 9));
    expect(used('well')).toEqual([21]);
  });
  test('height picks the row, and there is no art above height 3', () => {
    expect(blockFrame('well', { x: 0, y: 0 }, 2, counts)).toBe(2 * total + 21);
    expect(blockFrame('well', { x: 0, y: 0 }, 9, counts)).toBe(3 * total + 21);
  });
  test('void has no block', () => {
    expect(blockFrame('void', { x: 0, y: 0 }, 0, counts)).toBeNull();
  });
  test('a place keeps its variant, and detailed floors are the minority', () => {
    const detailed = places.filter((p) => blockFrame('floor', p, 0, counts)! >= 6).length;
    expect(detailed).toBeGreaterThan(0);
    expect(detailed).toBeLessThan(places.length / 4);
    expect(blockFrame('floor', { x: 4, y: 7 }, 0, counts)).toBe(blockFrame('floor', { x: 4, y: 7 }, 0, counts));
  });
  test('a theme without detailed floors uses the plain ones', () => {
    expect(places.every((p) => blockFrame('floor', p, 0, { ...counts, detail: 0 })! < 6)).toBe(true);
  });
});

describe('HP bar', () => {
  test('fills in proportion to the HP left', () => {
    expect(hpBarWidth(10, 10, 26)).toBe(26);
    expect(hpBarWidth(5, 10, 26)).toBe(13);
    expect(hpBarWidth(0, 10, 26)).toBe(0);
  });
  test('a sliver stays while the unit stands, and never overflows', () => {
    expect(hpBarWidth(1, 70, 26)).toBe(1);
    expect(hpBarWidth(12, 10, 26)).toBe(26);
    expect(hpBarWidth(-3, 10, 26)).toBe(0);
  });
});

describe('openZoom', () => {
  test('opens close enough to show the paint, about ten tiles across', () => {
    expect(openZoom(1920, 2, 4)).toBe(3);
    expect(openZoom(1344, 1, 4)).toBe(2);
    expect(openZoom(3840, 4, 4)).toBe(4);
  });
  test('never farther than what fits the whole map, even on a tiny window', () => {
    expect(openZoom(1000, 2, 4)).toBe(2);
    expect(openZoom(400, 0.5, 4)).toBe(0.5);
  });
});


describe('docks floor', () => {
  const counts = { floor: 2, detail: 3, water: 1, slick: 1, dirty: 1, well: 1, stone: 3 };
  const stone = (x: number, y: number) => blockFrame('floor', { x, y }, 0, counts)! >= 9;

  test('stone slabs come in 3x3 patches among the planks', () => {
    const patches = Array.from({ length: 36 }, (_, i) => ({ x: (i % 6) * 3, y: Math.floor(i / 6) * 3 }));
    for (const p of patches) {
      const inside = [0, 1, 2].flatMap((dx) => [0, 1, 2].map((dy) => stone(p.x + dx, p.y + dy)));
      expect(new Set(inside).size).toBe(1);
    }
    expect(new Set(patches.map((p) => stone(p.x, p.y))).size).toBe(2);
  });

  test('two-variant and 16-variant auto-tile water map bank masks cleanly', () => {
    const twoCounts = { floor: 7, detail: 5, water: 2, slick: 1, dirty: 1, well: 1 };
    expect(blockFrame('water', { x: 3, y: 4 }, 0, twoCounts, false)).toBe(12);
    expect(blockFrame('water', { x: 3, y: 4 }, 0, twoCounts, true)).toBe(13);

    const grid = g(['.....', '.~~~.', '.~~~.', '.~~~.', '.....']);
    expect(waterMask(grid, { x: 2, y: 2 })).toBe(0);   // middle: open all 4 sides
    expect(waterMask(grid, { x: 1, y: 1 })).toBe(3);   // NW + NE top corner
    expect(waterMask(grid, { x: 3, y: 3 })).toBe(12);  // SE + SW bottom corner
    const autoCounts = { floor: 7, detail: 5, water: 16, slick: 1, dirty: 1, well: 1 };
    expect(blockFrame('water', { x: 2, y: 2 }, 0, autoCounts, 0)).toBe(12 + 0);   // open all 4
    expect(blockFrame('water', { x: 1, y: 1 }, 0, autoCounts, 3)).toBe(12 + 5);   // top corner slot 5
    expect(blockFrame('water', { x: 3, y: 3 }, 0, autoCounts, 12)).toBe(12 + 7);  // bottom corner slot 7
    expect(blockFrame('water', { x: 0, y: 0 }, 0, autoCounts, 15)).toBe(12 + 15); // enclosed basin
  });

  test('rooftops bridge tiles always use detail[0] while normal roof tiles skip detail[0]', () => {
    const grid = g(['..#..', '.....', '..#..']);
    expect(isBridgeTile(grid, { x: 2, y: 1 })).toBe(true);
    expect(isBridgeTile(grid, { x: 1, y: 1 })).toBe(false);
    const roofCounts = { floor: 7, detail: 5, water: 1, slick: 1, dirty: 1, well: 1 };
    expect(blockFrame('floor', { x: 2, y: 1 }, 0, roofCounts, undefined, true)).toBe(7); // detail[0]
    for (let x = 0; x < 16; x++) {
      for (let y = 0; y < 16; y++) {
        expect(blockFrame('floor', { x, y }, 0, roofCounts, undefined, false)).not.toBe(7);
      }
    }
  });
});

describe('tall structures', () => {
  const grid = g(['.....', '.....', '.....', '.....', '.....']);
  const tower = { x: 2, y: 2 };

  test('cover only units standing behind them', () => {
    expect(structureHides(grid, tower, 80, [{ x: 1, y: 1 }], o)).toBe(true);
    expect(structureHides(grid, tower, 80, [{ x: 3, y: 3 }], o)).toBe(false);
    expect(structureHides(grid, tower, 80, [{ x: 3, y: 0 }], o)).toBe(false);
    expect(structureHides(grid, tower, 20, [{ x: 0, y: 0 }], o)).toBe(false);
  });
});

describe('tile highlight occlusion', () => {
  test('detects when a raised block in front covers a tile face', () => {
    const flat = g(['...', '...', '...']);
    expect(isTileCovered(flat, { x: 0, y: 0 }, o)).toBe(false);
    expect(isTileCovered(flat, { x: 1, y: 1 }, o)).toBe(false);

    const stepped = g(['...', '...', '...'], ['020', '000', '000']);
    expect(isTileCovered(stepped, { x: 0, y: 0 }, o)).toBe(true);
    expect(isTileCovered(stepped, { x: 1, y: 0 }, o)).toBe(false);

    const frontDiag = g(['...', '...', '...'], ['000', '020', '000']);
    expect(isTileCovered(frontDiag, { x: 0, y: 0 }, o)).toBe(true);
  });
});
