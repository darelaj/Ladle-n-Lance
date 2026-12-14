import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { THEMES } from '../data/themes';
import { parseMap } from './grid';
import type { Grid, TileKind } from './grid';
import { generateMap } from './mapgen';
import { makeRng } from './rng';

type Id = keyof typeof THEMES;
const SIZES = [12, 14, 16] as const;
const build = (id: Id, size: 12 | 14 | 16, seed: number, boss = false) => {
  const m = generateMap(THEMES[id], size, makeRng(seed), boss);
  return { m, g: parseMap(m.rows, undefined, m.heights) };
};
const count = (g: Grid, kind: TileKind) => g.tiles.flat().filter((t) => t.kind === kind).length;
/** Walk from the enemy spawn to the party spawn that are closest to each other, around props. */
const spawnWalk = (g: Grid, props: { x: number; y: number }[]) =>
  Math.min(...g.spawns.party.flatMap((p) => {
    const d = g.distancesTo(p, props);
    return g.spawns.enemy.map((e) => d.get(`${e.x},${e.y}`) ?? Infinity);
  }));
const expectGap = (g: Grid, props: { x: number; y: number }[]) => {
  const walk = spawnWalk(g, props);
  expect(walk).toBeGreaterThanOrEqual(balance.spawnGap.min);
  expect(walk).toBeLessThanOrEqual(balance.spawnGap.max);
};
const hasCliff = (g: Grid) =>
  g.tiles.some((row, y) =>
    row.some((t, x) => [g.tiles[y][x + 1], g.tiles[y + 1]?.[x]].some((n) => n && n.kind !== 'void' && t.kind !== 'void' && Math.abs(n.height - t.height) >= 2)),
  );

describe('generateMap', () => {
  test.each(Object.keys(THEMES) as Id[])('%s: every seed is playable', (id) => {
    for (const size of SIZES) {
      for (let seed = 1; seed <= 200; seed++) {
        const { m, g } = build(id, size, seed);
        expect([g.width, g.height]).toEqual([size, size]);
        expect(m.rows.join('')).toContain('#'); // not the flat fallback
        expect(g.spawns.party).toHaveLength(4);
        expect(g.spawns.enemy.length).toBeGreaterThanOrEqual(5);
        // every walkable tile can be reached from the party and walked back from
        const props = m.props.map((p) => ({ x: p.x, y: p.y }));
        const open = g.tiles.flat().filter((t) => t.kind !== 'void' && t.kind !== 'wall').length - props.length;
        expect(g.reachable(g.spawns.party[0], 999, props)).toHaveLength(open - 1);
        expect(g.distancesTo(g.spawns.party[0], props).size).toBeGreaterThanOrEqual(open - 1);
        const taken = [...g.spawns.party, ...g.spawns.enemy, ...props];
        expect(new Set(taken.map((p) => `${p.x},${p.y}`)).size).toBe(taken.length);
        expect(props.every((p) => g.passable(p))).toBe(true);
        expectGap(g, props);
      }
    }
  });

  test('same seed same map, different seeds different maps', () => {
    expect(build('alley', 12, 7).m).toEqual(build('alley', 12, 7).m);
    const all = new Set(Array.from({ length: 50 }, (_, s) => JSON.stringify(build('alley', 12, s + 1).m)));
    expect(all.size).toBeGreaterThanOrEqual(45);
  });

  test('themes play differently', () => {
    const sum = (id: Id, f: (g: Grid) => number) => Array.from({ length: 50 }, (_, s) => f(build(id, 12, s + 1).g)).reduce((a, b) => a + b, 0);
    expect(sum('docks', (g) => count(g, 'water'))).toBeGreaterThan(2 * sum('alley', (g) => count(g, 'water')));
    expect(sum('kitchen', (g) => count(g, 'slick'))).toBeGreaterThan(2 * sum('alley', (g) => count(g, 'slick')));
    expect(sum('rooftops', (g) => (hasCliff(g) ? 1 : 0))).toBeGreaterThanOrEqual(40);
    expect(sum('swamp' as Id, (g) => count(g, 'water'))).toBeGreaterThan(2 * sum('alley', (g) => count(g, 'water')));
    expect(sum('swamp' as Id, (g) => count(g, 'dirty'))).toBeGreaterThan(sum('alley', (g) => count(g, 'dirty')));
    expect(sum('magical_forest' as Id, (g) => count(g, 'slick'))).toBeGreaterThan(2 * sum('alley', (g) => count(g, 'slick')));
  });

  test('the boss arena puts the first enemy spawn on a dais, the usual walk away', () => {
    for (const id of Object.keys(THEMES) as Id[]) {
      for (const size of SIZES) {
        for (let seed = 1; seed <= 50; seed++) {
          const { m, g } = build(id, size, seed, true);
          expect(g.heightAt(g.spawns.enemy[0])).toBe(2);
          expect(m.rows.join('')).toContain('#'); // not the flat fallback
          expectGap(g, m.props);
        }
      }
    }
  });

  test('terrain features form connected patches and themes generate cliffs/buildings', () => {
    const clusteredShare = (id: Id, kind: TileKind) => {
      let total = 0;
      let linked = 0;
      for (let s = 1; s <= 30; s++) {
        const { g } = build(id, 14, s);
        for (let y = 0; y < g.height; y++) {
          for (let x = 0; x < g.width; x++) {
            if (g.tiles[y][x].kind !== kind) continue;
            total++;
            const adj = [g.tiles[y][x + 1], g.tiles[y][x - 1], g.tiles[y + 1]?.[x], g.tiles[y - 1]?.[x]];
            if (adj.some((n) => n?.kind === kind)) linked++;
          }
        }
      }
      return total ? linked / total : 0;
    };

    expect(clusteredShare('kitchen', 'slick')).toBeGreaterThan(0.75);
    expect(clusteredShare('docks', 'water')).toBeGreaterThan(0.85);
    expect(clusteredShare('alley', 'dirty')).toBeGreaterThan(0.6);

    const cliffs = (id: Id) => Array.from({ length: 50 }, (_, s): number => (hasCliff(build(id, 14, s + 1).g) ? 1 : 0)).reduce((a, b) => a + b, 0);
    expect(cliffs('alley')).toBeGreaterThanOrEqual(35);
    expect(cliffs('rooftops')).toBeGreaterThanOrEqual(45);
    expect(cliffs('docks')).toBeGreaterThanOrEqual(25);
  });
});
