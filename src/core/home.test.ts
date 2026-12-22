import { expect, test } from 'vitest';
import { balance } from '../data/balance';
import { BUILDINGS } from '../data/home';
import type { BuildingId, Home } from '../data/home';
import type { Stock } from './cooking';
import { build, built, costsOf, homeOf, levelsOf, nextCost, noHome } from './home';
import { endRun, newMeta, takePantry } from './meta';
import { startRun } from './run';
import type { Run } from './run';
import { loadRun, serializeRun } from './save';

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

/** Finishes the current area: from its last node on to the first camp of the next one. */
const nextArea = (run: Run) => {
  run.index = run.nodes.findIndex((n) => !n.next?.length);
  (run as unknown as { advance: () => void }).advance();
};
const setOut = (home: Partial<Home>, pantry: Stock[] = []) => {
  const meta = newMeta(1);
  meta.home = { ...noHome(), ...home };
  meta.pantry = pantry;
  const run = startRun(meta.roster, 1);
  takePantry(meta, run);
  return { meta, run };
};
const ids = (run: Run) => run.pantry.map((s) => s.id);

test('the first harvest comes on top of the starter pair', () => {
  expect(ids(setOut({}).run)).toEqual(['wild_greens', 'rock_spice']);
  expect(ids(setOut({ garden: 1 }).run)).toEqual(['wild_greens', 'rock_spice', 'wild_greens']);
  const { run } = setOut({ garden: 2 });
  expect(run.harvest).toEqual(['wild_greens', 'rock_spice']);
  expect(run.pantry).toHaveLength(4);
});

test('each new area brings one harvest, the next stop none', () => {
  const { run } = setOut({ garden: 1 });
  run.pantry = [];
  nextArea(run);
  expect([ids(run), run.harvest]).toEqual([['wild_greens'], ['wild_greens']]);
  run.leaveCamp();
  if (run.options().length) run.choose(run.options()[0]); // a fork: the camp is left once a way is picked
  expect(run.harvest).toEqual([]);
});

test('a full pantry keeps what it has', () => {
  const full = Array.from({ length: 8 }, () => ({ id: 'harbor_fish', left: 1 }));
  const { run } = setOut({ garden: 2 }, full);
  expect(ids(run)).toEqual(Array(8).fill('harbor_fish'));
  expect(run.harvest).toEqual([]);
});

test('a reload neither harvests again nor gives the free treatment back', () => {
  const { run } = setOut({ garden: 1, tent: 2 });
  const who = run.roster[1].id;
  run.injuries[who] = ['leg', 'arm'];
  expect(run.treatInTent(who, 'leg').ok).toBe(true);
  const back = loadRun(serializeRun(run.snapshot()!), run.roster)!;
  expect(ids(back)).toEqual(ids(run));
  expect([back.home, back.harvest, back.tentReady]).toEqual([run.home, run.harvest, false]);
  expect(back.treatInTent(who, 'arm').ok).toBe(false);
});

test('a building bought during a run waits for the next one', () => {
  const { meta, run } = setOut({});
  meta.renown = 100;
  build(meta, 'tent');
  expect([run.home.tent, run.restFights()]).toEqual([0, balance.restFights]);
});

test('a run saved before there were buildings loads without them', () => {
  const { run } = setOut({});
  run.pantryBase = 10;
  const snap = JSON.parse(serializeRun(run.snapshot()!));
  for (const k of ['home', 'tentReady', 'harvest']) delete snap[k];
  const back = loadRun(JSON.stringify(snap), run.roster)!;
  expect([back.home, back.tentReady, back.harvest, back.pantryBase]).toEqual([noHome(), false, [], 10]);
});

test('buildings outlive a lost run', () => {
  const { meta, run } = setOut({ tent: 1 });
  (run as unknown as { lost: boolean }).lost = true;
  endRun(meta, run);
  expect(homeOf(meta).tent).toBe(1);
});
