import { describe, expect, test } from 'vitest';
import { parseMap } from './grid';

const tiny = { min: 1, max: 11 };
const has = (ps: { x: number; y: number }[], x: number, y: number) => ps.some((p) => p.x === x && p.y === y);

describe('parseMap', () => {
  test('void tile is impassable; reachable skips void', () => {
    const g = parseMap(['#..', '...', '.#.'], tiny);
    expect(g.passable({ x: 0, y: 0 })).toBe(false);
    expect(g.passable({ x: 1, y: 0 })).toBe(true);
    const r = g.reachable({ x: 0, y: 1 }, 1, []);
    expect(has(r, 0, 0)).toBe(false);
    expect(has(r, 1, 1)).toBe(true);
  });

  test('rejects size outside 7-16 and ragged rows', () => {
    expect(() => parseMap(['...', '...', '...'])).toThrow();
    expect(() => parseMap(Array(17).fill('.'.repeat(17)))).toThrow();
    expect(() => parseMap(['..', '.'], tiny)).toThrow();
  });

  test('inBounds and unknown glyph', () => {
    const g = parseMap(['...', '...'], tiny);
    expect(g.inBounds({ x: 2, y: 1 })).toBe(true);
    expect(g.inBounds({ x: 3, y: 0 })).toBe(false);
    expect(g.inBounds({ x: 0, y: -1 })).toBe(false);
    expect(g.passable({ x: 9, y: 9 })).toBe(false);
    expect(() => parseMap(['.?.'], tiny)).toThrow();
  });

  test('reachable respects distance, blocked tiles and walls', () => {
    const g = parseMap(['.#.', '.#.', '...'], tiny);
    const r = g.reachable({ x: 0, y: 0 }, 2, [{ x: 0, y: 1 }]);
    expect(r).toEqual([]); // blocked tile and void wall seal the start in
    const r2 = g.reachable({ x: 0, y: 0 }, 2, []);
    expect(has(r2, 0, 2)).toBe(true);
    expect(has(r2, 2, 0)).toBe(false);
  });

  test('rejects a map where an enemy has no path to the party', () => {
    expect(() => parseMap(['P.#.E', '..#..'], tiny)).toThrow(/path/i);
    expect(() => parseMap(['P...E', '.....'], tiny)).not.toThrow();
  });

  test('collects spawns', () => {
    const g = parseMap(['P..E'], tiny);
    expect(g.spawns.party).toEqual([{ x: 0, y: 0 }]);
    expect(g.spawns.enemy).toEqual([{ x: 3, y: 0 }]);
  });
});

describe('heights', () => {
  test('default to 0', () => {
    expect(parseMap(['..'], tiny).heightAt({ x: 1, y: 0 })).toBe(0);
  });

  test('walking climbs 1 and drops 2, no more', () => {
    const g = parseMap(['.....'], tiny, ['01310']);
    expect(g.reachable({ x: 0, y: 0 }, 5, []).map((p) => p.x)).toEqual([1]);
    expect(g.reachable({ x: 2, y: 0 }, 5, []).map((p) => p.x).sort()).toEqual([0, 1, 3, 4]);
  });

  test('rejects bad height rows and spawns cut off by height', () => {
    expect(() => parseMap(['..'], tiny, ['0'])).toThrow(/height/i);
    expect(() => parseMap(['..'], tiny, ['0a'])).toThrow(/height/i);
    expect(() => parseMap(['..', '..'], tiny, ['00'])).toThrow(/height/i);
    expect(() => parseMap(['P.E'], tiny, ['020'])).toThrow(/path/i);
  });

  test('distancesTo walks around a step that is too high', () => {
    const g = parseMap(['...', '...', '...'], tiny, ['020', '010', '000']);
    expect(g.distancesTo({ x: 2, y: 0 }).get('0,0')).toBe(4);
  });
});

describe('walking path', () => {
  const g = (rows: string[], h?: string[]) => parseMap(rows, { min: 1, max: 11 }, h);
  test('lists each step from the start to the goal, around blocked tiles and walls', () => {
    const path = g(['...', '...']).path({ x: 0, y: 0 }, { x: 2, y: 0 }, [{ x: 1, y: 0 }]);
    expect(path).toEqual([{ x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 2, y: 0 }]);
    expect(g(['...', '...'], ['030', '000']).path({ x: 0, y: 0 }, { x: 2, y: 0 }, [])).toHaveLength(4);
  });
  test('is empty when there is no way', () => {
    expect(g(['.#.']).path({ x: 0, y: 0 }, { x: 2, y: 0 }, [])).toEqual([]);
  });
});
