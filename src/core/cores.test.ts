import { describe, expect, test } from 'vitest';
import { CORES, pickCore } from '../data/cores';
import { ENCOUNTERS } from '../data/encounters';
import { starterRoster } from '../data/recruits';
import { THEMES } from '../data/themes';
import { parseMap } from './grid';
import { startRun } from './run';

const docks = CORES.filter((c) => c.theme === 'docks');
const EDGE = [0, 7];

describe.each(CORES.map((c) => [c.name, c] as const))('%s', (_, core) => {
  const g = parseMap(core.rows, undefined, core.heights);
  const all = g.tiles.flatMap((row, y) => row.map((t, x) => ({ x, y, ...t })));

  test('is 8x8', () => {
    expect([g.width, g.height]).toEqual([8, 8]);
    expect(core.heights).toHaveLength(8);
  });

  test('joins the rest of the map: low, water or wall on its outer ring, heights 2-3 inside only', () => {
    for (const t of all.filter((t) => EDGE.includes(t.x) || EDGE.includes(t.y))) {
      expect(t.height <= 1 || t.kind === 'water' || t.kind === 'wall', `${t.x},${t.y}`).toBe(true);
    }
    for (const p of core.props) {
      expect(EDGE.includes(p.x) || EDGE.includes(p.y)).toBe(false);
      expect(g.passable(p)).toBe(true);
    }
  });

  test('has a wall landmark and high ground', () => {
    expect(core.rows[core.landmark.y][core.landmark.x]).toBe('B');
    expect(all.filter((t) => t.kind !== 'wall' && t.height >= 1).length).toBeGreaterThanOrEqual(4);
    for (const p of core.tide ?? []) expect(core.rows[p.y][p.x]).toBe('.');
  });

  test('has a short way across and room to appear in', () => {
    const column = (x: number) => all.filter((t) => t.x === x && t.kind === 'floor' && !core.props.some((p) => p.x === x && p.y === t.y));
    expect(column(0).length).toBeGreaterThanOrEqual(4);
    expect(column(7).length).toBeGreaterThanOrEqual(5);
    const walks = column(0).flatMap((from) => column(7).map((to) => g.path(from, to, core.props).length || Infinity));
    expect(Math.min(...walks)).toBeLessThanOrEqual(10);
  });
});

test('Flooded Docks has three places and a boss arena', () => {
  expect(docks.filter((c) => !c.boss).map((c) => c.name)).toEqual(['Fish Bridge', 'Tide Market', 'Crane Quay']);
  expect(docks.filter((c) => c.boss).map((c) => c.name)).toEqual(['Lighthouse Steps']);
});

test('pickCore does not repeat within three fights and gives the boss its own arena', () => {
  for (let seed = 1; seed <= 100; seed++) {
    for (let area = 0; area < 3; area++) {
      const names = [0, 1, 2].map((n) => pickCore('docks', seed, area, n, false)!.name);
      expect(new Set(names).size).toBe(3);
      expect(pickCore('docks', seed, area, 3, true)!.name).toBe('Lighthouse Steps');
    }
  }
  expect(new Set(Array.from({ length: 20 }, (_, s) => pickCore('docks', s + 1, 0, 0, false)!.name)).size).toBe(3);
  expect(pickCore('alley', 1, 0, 0, false)).toBeUndefined();
});

test('a run fights on its place, names it, and floods the core tide tiles', () => {
  let seed = 1;
  while (startRun(starterRoster(), seed).theme !== 'docks') seed++;
  const run = startRun(starterRoster(), seed);
  expect(run.placeName()).toBeNull(); // no fight at camp
  const index = run.nodes.findIndex((n) => n.kind === 'combat' && ENCOUNTERS[n.encounter!].tideIn);
  run.index = index;
  run.path = [0, index];
  const core = pickCore('docks', seed, 0, 0, false)!;
  expect(run.placeName()).toBe(core.name);
  expect(run.startCombat().ok).toBe(true);
  const g = run.combat!.grid;
  const walls = (tiles: string[]) => tiles.join('').split('B').length - 1;
  expect(g.tiles.flat().filter((t) => t.kind === 'wall').length).toBeGreaterThanOrEqual(walls(core.rows));
  expect(run.combat!.tides[0].tiles).toHaveLength(core.tide!.length);
  expect(THEMES.docks.name).toBe('Flooded Docks');
});
