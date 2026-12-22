import { expect, test } from 'vitest';
import { BUILDINGS } from '../data/home';
import type { BuildingId } from '../data/home';
import { build, built, costsOf, homeOf, levelsOf, nextCost } from './home';
import { newMeta, takePantry } from './meta';
import { startRun } from './run';

test('a new home is empty and costs 200 Renown in all', () => {
  const meta = newMeta(1);
  expect(levelsOf(meta)).toEqual({ tent: 0, garden: 0, pantry: 0, stove: 0 });
  expect(built(meta)).toEqual({ have: 0, of: 10 });
  meta.renown = 200;
  for (const id of ['tent', 'garden', 'pantry', 'stove'] as const) while (nextCost(meta, id) !== null) expect(build(meta, id).ok).toBe(true);
  expect(meta.renown).toBe(0);
  expect(built(meta)).toEqual({ have: 10, of: 10 });
});

test('each level costs its own price, and too little Renown buys nothing', () => {
  const meta = newMeta(1);
  meta.renown = 44;
  expect(nextCost(meta, 'tent')).toBe(20);
  expect(build(meta, 'tent').ok).toBe(true);
  expect(nextCost(meta, 'tent')).toBe(30);
  expect(build(meta, 'tent').ok).toBe(false);
  expect([meta.renown, homeOf(meta).tent]).toEqual([24, 1]);
});

test('a finished building cannot be bought again', () => {
  const meta = newMeta(1);
  meta.renown = 500;
  build(meta, 'stove');
  build(meta, 'stove');
  expect(build(meta, 'stove').ok).toBe(false);
  expect(meta.renown).toBe(460);
});

test('pantry slots bought before count as pantry levels', () => {
  const meta = newMeta(1);
  meta.pantryUpgrades = 2;
  expect(levelsOf(meta).pantry).toBe(2);
  expect(nextCost(meta, 'pantry')).toBe(20);
});

test('there is a text for every level', () => {
  for (const [id, b] of Object.entries(BUILDINGS)) expect(b.levels).toHaveLength(costsOf(id as BuildingId).length);
});

test('building during a run leaves that run as it was', () => {
  const meta = newMeta(1);
  meta.renown = 200;
  const run = startRun(meta.roster, 42);
  takePantry(meta, run);
  expect(run.snapshot()).not.toBeNull();
  const before = JSON.stringify(run.snapshot());
  for (const id of ['tent', 'garden', 'pantry', 'stove'] as const) expect(build(meta, id).ok).toBe(true);
  expect(JSON.stringify(run.snapshot())).toBe(before);
});
