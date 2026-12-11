import { describe, expect, test } from 'vitest';
import { parseMap } from '../core/grid';
import { blockFrame, facingOf, isCovered, isoCenter, isoOrigin, pickTile } from './iso';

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
  // 8 columns (floor x4, water, slick, dirty, well), one row per height
  test('a kind and height pick a frame', () => {
    expect(blockFrame('water', { x: 0, y: 0 }, 0)).toBe(4);
    expect(blockFrame('well', { x: 0, y: 0 }, 2)).toBe(23);
    expect(blockFrame('dirty', { x: 5, y: 3 }, 9)).toBe(30); // no art above height 3
  });
  test('void has no block', () => {
    expect(blockFrame('void', { x: 0, y: 0 }, 0)).toBeNull();
  });
  test('floor tiles vary by place, the same every time, with the detailed one rare', () => {
    const frames = Array.from({ length: 144 }, (_, i) => blockFrame('floor', { x: i % 12, y: Math.floor(i / 12) }, 0)!);
    const count = (f: number) => frames.filter((n) => n === f).length;
    expect(frames.every((f) => f >= 0 && f <= 3)).toBe(true);
    expect([0, 1, 2, 3].every((f) => count(f) > 0)).toBe(true);
    expect(count(3)).toBeLessThan(count(0));
    expect(blockFrame('floor', { x: 4, y: 7 }, 0)).toBe(blockFrame('floor', { x: 4, y: 7 }, 0));
  });
});
