import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { CORES } from '../data/cores';
import type { Core } from '../data/cores';
import { THEMES } from '../data/themes';
import { parseMap } from './grid';
import type { Grid, TileKind } from './grid';
import { generateMap } from './mapgen';
import type { GeneratedMap } from './mapgen';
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
  }, 60_000);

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

  test('indoor and ground biomes carve voids from the perimeter rather than punching interior holes', () => {
    const perimeterThemes: Id[] = ['kitchen', 'alley', 'swamp', 'forest', 'foundry'];
    for (const id of perimeterThemes) {
      let voids = 0;
      let edgeConnected = 0;
      for (let s = 1; s <= 40; s++) {
        const { g } = build(id, 14, s);
        const seen = new Set<string>();
        const queue: { x: number; y: number }[] = [];
        for (let y = 0; y < g.height; y++) {
          for (let x = 0; x < g.width; x++) {
            if (g.tiles[y][x].kind !== 'void') continue;
            voids++;
            if (x === 0 || y === 0 || x === g.width - 1 || y === g.height - 1) {
              const k = `${x},${y}`;
              seen.add(k);
              queue.push({ x, y });
            }
          }
        }
        while (queue.length) {
          const p = queue.shift()!;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = p.x + dx;
            const ny = p.y + dy;
            const k = `${nx},${ny}`;
            if (g.tiles[ny]?.[nx]?.kind === 'void' && !seen.has(k)) {
              seen.add(k);
              queue.push({ x: nx, y: ny });
            }
          }
        }
        edgeConnected += seen.size;
      }
      expect(voids).toBeGreaterThan(0);
      expect(edgeConnected / voids, `${id} voids should connect to arena edge`).toBeGreaterThanOrEqual(0.95);
    }
  });

  test('wells sit in the contested interior and props avoid awkward adjacent clumping', () => {
    let wells = 0;
    let interiorWells = 0;
    let propPairs = 0;
    let clumpedPairs = 0;
    for (const id of ['kitchen', 'alley', 'foundry', 'forest', 'swamp'] as Id[]) {
      for (let s = 1; s <= 40; s++) {
        const { m, g } = build(id, 14, s);
        for (let y = 0; y < g.height; y++) {
          for (let x = 0; x < g.width; x++) {
            if (g.tiles[y][x].kind === 'well') {
              wells++;
              if (x >= 2 && x <= g.width - 3 && y >= 1 && y <= g.height - 2) interiorWells++;
            }
          }
        }
        for (let i = 0; i < m.props.length; i++) {
          for (let j = i + 1; j < m.props.length; j++) {
            propPairs++;
            const d = Math.abs(m.props[i].x - m.props[j].x) + Math.abs(m.props[i].y - m.props[j].y);
            if (d <= 1) clumpedPairs++;
          }
        }
      }
    }
    expect(wells).toBeGreaterThan(20);
    expect(interiorWells / wells).toBeGreaterThanOrEqual(0.9);
    expect(clumpedPairs / propPairs).toBeLessThan(0.05);
  });
});

/** Terrain, heights and props of the core sitting at (x0, y0), maybe flipped top to bottom; spawns read as floor. */
const holds = (m: GeneratedMap, core: Core, x0: number, y0: number, flip: boolean) => {
  const rows = flip ? [...core.rows].reverse() : core.rows;
  const heights = flip ? [...core.heights].reverse() : core.heights;
  const cut = (all: string[]) => all.slice(y0, y0 + 8).map((r) => r.slice(x0, x0 + 8).replace(/[PE]/g, '.'));
  const inside = m.props.filter((p) => p.x >= x0 && p.x < x0 + 8 && p.y >= y0 && p.y < y0 + 8).map((p) => `${p.kind} ${p.x - x0},${p.y - y0}`);
  const own = core.props.map((p) => `${p.kind} ${p.x},${flip ? 7 - p.y : p.y}`);
  return cut(m.rows).join() === rows.join() && cut(m.heights).join() === heights.join() && inside.sort().join() === own.sort().join();
};
const offsets = (size: number) => (size === 12 ? [2] : Array.from({ length: size - 9 }, (_, i) => i + 1));

describe('generateMap with a core', () => {
  test.each(CORES.map((c) => [c.name, c] as const))('%s: every seed is playable and keeps the core whole', (_, core) => {
    for (const size of SIZES) {
      const places = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const m = generateMap(THEMES[core.theme], size, makeRng(seed), core.boss, core);
        const g = parseMap(m.rows, undefined, m.heights);
        const props = m.props.map((p) => ({ x: p.x, y: p.y }));
        const open = g.tiles.flat().filter((t) => t.kind !== 'void' && t.kind !== 'wall').length - props.length;
        expect(g.reachable(g.spawns.party[0], 999, props)).toHaveLength(open - 1);
        expect(g.distancesTo(g.spawns.party[0], props).size).toBe(open);
        expect(g.spawns.party).toHaveLength(4);
        expect(g.spawns.enemy.length).toBeGreaterThanOrEqual(5);
        expectGap(g, props);
        if (core.boss) expect(g.heightAt(g.spawns.enemy[0])).toBe(2);

        const found = offsets(size).flatMap((x0) =>
          Array.from({ length: size - 7 }, (_, y0) => y0).flatMap((y0) => [false, true].filter((f) => holds(m, core, x0, y0, f)).map((f) => ({ x0, y0, f }))),
        );
        expect(found, `seed ${seed} size ${size}`).not.toEqual([]);
        const { x0, y0, f } = found[0];
        places.add(`${x0},${y0},${f}`);
        expect([...new Set(g.spawns.party.map((p) => p.x))].every((x) => x === x0 - 1 || x === x0)).toBe(true);
        expect(g.spawns.enemy.every((p) => p.x === x0 + 7 || p.x === x0 + 8)).toBe(true);
        expect(m.landmark).toEqual({ x: x0 + core.landmark.x, y: y0 + (f ? 7 - core.landmark.y : core.landmark.y) });
        expect(m.tide).toEqual(core.tide?.map((p) => ({ x: x0 + p.x, y: y0 + (f ? 7 - p.y : p.y) })));
      }
      expect(places.size).toBeGreaterThan(size === 12 ? 1 : 4);
    }
  }, 60_000);
});

describe('high ground', () => {
  test.each(Object.keys(THEMES) as Id[])('%s: on average at least 15%% of the walkable tiles', (id) => {
    const cores = CORES.filter((c) => c.theme === id);
    for (const size of SIZES) {
      let total = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const core = cores[seed % (cores.length || 1)];
        const m = generateMap(THEMES[id], size, makeRng(seed), core?.boss, core);
        const open = parseMap(m.rows, undefined, m.heights).tiles.flat().filter((t) => t.kind !== 'void' && t.kind !== 'wall');
        total += open.filter((t) => t.height >= 1).length / open.length;
      }
      expect(total / 200, `size ${size}`).toBeGreaterThanOrEqual(0.15);
    }
  }, 60_000);
});
