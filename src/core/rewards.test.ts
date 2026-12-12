import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { endRun, newMeta } from './meta';
import { startRun } from './run';
import type { Run } from './run';
import { load, loadRun, serialize, serializeRun } from './save';

const win = (run: Run) => {
  expect(run.startCombat().ok).toBe(true);
  run.combat!.units.filter((u) => u.side === 'enemy').forEach((u) => (u.hp = 0));
  run.finishCombat('won');
};
const toFirstFight = (run: Run) => {
  run.leaveCamp();
  if (run.options().length) run.choose(run.options()[0]);
};

describe('what a run earns', () => {
  test('a won fight gives renown, a boss also a core', () => {
    const run = startRun(newMeta(1).roster, undefined, undefined, 1);
    toFirstFight(run);
    win(run);
    expect(run.renown).toBe(balance.renown.win);
    expect(run.materials).toEqual({});
    run.choose(run.options()[0]);
    run.index = run.nodes.findIndex((n) => n.kind === 'boss');
    (run as unknown as { ways: number[] }).ways = [];
    win(run);
    expect(run.renown).toBe(balance.renown.win + balance.renown.boss);
    expect(run.materials).toEqual({ boss_core: 1 });
  });
  test('survives a reload mid-run', () => {
    const meta = newMeta(1);
    const run = startRun(meta.roster, undefined, undefined, 1);
    run.renown = 7;
    run.materials = { boss_core: 2 };
    const back = loadRun(serializeRun(run.snapshot()!), meta.roster)!;
    expect([back.renown, back.materials]).toEqual([7, { boss_core: 2 }]);
  });
  test('a run saved before this existed still loads; nonsense does not', () => {
    const meta = newMeta(1);
    const snap = startRun(meta.roster, undefined, undefined, 1).snapshot()!;
    const { renown, materials, ...old } = snap;
    expect([renown, materials]).toEqual([0, {}]);
    expect(loadRun(JSON.stringify(old), meta.roster)).toMatchObject({ renown: 0, materials: {} });
    expect(loadRun(JSON.stringify({ ...snap, renown: -1 }), meta.roster)).toBeNull();
    expect(loadRun(JSON.stringify({ ...snap, materials: { gold: 1 } }), meta.roster)).toBeNull();
  });
});

describe('what is kept', () => {
  const ended = (outcome: 'won' | 'lost') => {
    const meta = newMeta(1);
    meta.renown = 10;
    meta.materials = { boss_core: 1 };
    const run = startRun(meta.roster, undefined, undefined, 1);
    if (outcome === 'won') run.index = run.nodes.length;
    else {
      toFirstFight(run);
      run.startCombat();
      run.combat!.units.filter((u) => u.side === 'party').forEach((u) => (u.hp = 0));
      run.finishCombat('lost');
    }
    run.renown = 7;
    run.materials = { boss_core: 2 };
    endRun(meta, run);
    endRun(meta, run); // pays once
    return meta;
  };
  test('everything after a victory', () => {
    expect(ended('won')).toMatchObject({ renown: 17, materials: { boss_core: 3 } });
  });
  test('half the renown and no materials after a defeat', () => {
    expect(ended('lost')).toMatchObject({ renown: 13, materials: { boss_core: 1 } });
  });
});

describe('saves', () => {
  test('a save from before keeps its crew and starts at nothing', () => {
    const meta = newMeta(1);
    meta.roster[0].universalPoints = 4;
    meta.runs = 3;
    const { renown: _r, materials: _m, ...old } = meta;
    expect(load(JSON.stringify(old))).toEqual({ ...meta, renown: 0, materials: {} });
  });
  test('round trip', () => {
    const meta = { ...newMeta(1), renown: 5, materials: { elite_crest: 1 } };
    expect(load(serialize(meta))).toEqual(meta);
  });
});
