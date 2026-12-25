import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { starterRoster } from '../data/recruits';
import { addPoints, bondKey, bondOf, dropBonds, nextRank, readiness, tidyBonds } from './bonds';
import type { Bonds } from './bonds';
import { createCombat } from './combat';
import { parseMap } from './grid';
import { bury, newMeta } from './meta';
import { restoreRun, startRun } from './run';
import type { Run } from './run';
import { load, serialize } from './save';
import type { Side, Unit } from './types';

const newRun = (bonds: Bonds = {}): Run => {
  const run = startRun(starterRoster(1), 1);
  run.bonds = bonds;
  return run;
};
const ids = (run: Run) => run.roster.map((c) => c.id);
const unit = (id: string, side: Side, x: number, y: number): Unit => ({ id, side, pos: { x, y }, hp: 20, maxHp: 20, moved: false, acted: false });

describe('the rules of a bond', () => {
  test('a pair has one bond whichever way round it is asked for', () => {
    const bonds: Bonds = {};
    addPoints(bonds, 'sally', 'bob', 3);
    expect(bondOf(bonds, 'bob', 'sally').points).toBe(3);
    expect(Object.keys(bonds)).toEqual(['bob|sally']);
  });

  test('points stop at the next rank until the pair has talked', () => {
    const bonds: Bonds = {};
    addPoints(bonds, 'a', 'b', 20);
    expect(bondOf(bonds, 'a', 'b')).toEqual({ points: 8 });
    expect(readiness(bonds, 'a', 'b').rank).toBe('C');
    bonds['a|b'].rank = 'C';
    addPoints(bonds, 'a', 'b', 3);
    expect(bondOf(bonds, 'a', 'b').points).toBe(11);
    expect(readiness(bonds, 'a', 'b').rank).toBeNull();
  });

  test('Rank A is the last one', () => {
    const bonds: Bonds = { 'a|b': { points: 50, rank: 'A', ability: 'feet' } };
    expect(nextRank(bonds['a|b'])).toBeNull();
    addPoints(bonds, 'a', 'b', 3);
    expect(bonds['a|b'].points).toBe(50);
  });

  test('one Rank A bond per person', () => {
    const bonds: Bonds = { 'a|b': { points: 50, rank: 'A', ability: 'trade' }, 'a|c': { points: 50, rank: 'B' } };
    const r = readiness(bonds, 'a', 'c');
    expect(r.rank).toBeNull();
    expect(r.why).toBeTruthy();
    dropBonds(bonds, ['b']);
    expect(readiness(bonds, 'a', 'c').rank).toBe('A');
  });

  test('broken entries are dropped, good ones stay', () => {
    expect(tidyBonds({
      'a|b': { points: 9, rank: 'C' }, 'a|c': { points: -1 }, x: 4, 'a|d': { points: 1, rank: 'S' },
      'b|a': { points: 2 }, 'a|e': { points: 50, rank: 'A' }, 'a|f': { points: 50, rank: 'A', ability: 'after' },
    })).toEqual({ 'a|b': { points: 9, rank: 'C' }, 'a|f': { points: 50, rank: 'A', ability: 'after' } });
    expect(tidyBonds('nope')).toEqual({});
  });
});

describe('sitting together at camp', () => {
  test('one pair per camp, also after closing the game', () => {
    const run = newRun();
    const [a, b, c] = ids(run);
    expect(run.sit(a, b).ok).toBe(true);
    expect(bondOf(run.bonds, a, b).points).toBe(balance.bonds.sitPoints);
    expect(run.sit(a, c)).toEqual({ ok: false, error: 'already sat together here' });

    const again = restoreRun(run.roster, run.snapshot()!);
    again.bonds = run.bonds;
    expect(again.sit(a, c).ok).toBe(false);

    again.index = again.nodes.findIndex((n, i) => i > 0 && n.next?.some((j) => again.nodes[j].kind === 'camp'));
    const camp = again.nodes[again.index].next!.find((j) => again.nodes[j].kind === 'camp')!;
    (again as unknown as { ways: number[] }).ways = [camp];
    again.choose(camp);
    expect(again.sit(a, c).ok).toBe(true);
  });

  test('anyone alive may sit, the reserve too', () => {
    const run = newRun();
    const [a, b, c] = ids(run);
    run.fallen.add(a);
    expect(run.sit(a, b).ok).toBe(false);
    expect(run.sit(b, b).ok).toBe(false);
    expect(run.sit(b, 'nobody').ok).toBe(false);
    run.setActiveParty([b]);
    expect(run.sit(b, c).ok).toBe(true);
  });

  test('only at a camp', () => {
    const run = newRun();
    run.leaveCamp();
    run.choose(run.options()[0]);
    expect(run.sit(ids(run)[0], ids(run)[1]).ok).toBe(false);
  });

  test('a ready pair ranks up instead of earning points', () => {
    const run = newRun();
    const [a, b] = ids(run);
    run.bonds[bondKey(a, b)] = { points: 8 };
    expect(run.sit(a, b).ok).toBe(true);
    expect(bondOf(run.bonds, a, b)).toEqual({ points: 8, rank: 'C' });
  });

  test('Rank A needs a choice, and nothing is spent without one', () => {
    const run = newRun();
    const [a, b] = ids(run);
    run.bonds[bondKey(a, b)] = { points: 50, rank: 'B' };
    expect(run.sit(a, b)).toEqual({ ok: false, error: 'choose what they learned' });
    expect(run.satDown).toBe(false);
    expect(run.sit(a, b, 'after').ok).toBe(true);
    expect(bondOf(run.bonds, a, b)).toEqual({ points: 50, rank: 'A', ability: 'after' });
  });
});

test('a pair with nothing left to gain does not use up the camp', () => {
  const run = newRun();
  const [a, b, c] = ids(run);
  run.bonds = { [bondKey(a, b)]: { points: 50, rank: 'A', ability: 'trade' }, [bondKey(a, c)]: { points: 50, rank: 'B' } };
  expect(run.sit(a, b).ok).toBe(false);
  expect(run.sit(a, c).ok).toBe(false);
  expect(run.satDown).toBe(false);
});

describe('fighting side by side', () => {
  const board = () => parseMap(Array.from({ length: 5 }, () => '.....'), { min: 1, max: 11 });

  test('each party turn ended side by side counts, but not beside the downed', () => {
    const c = createCombat(board(), [unit('a', 'party', 0, 0), unit('b', 'party', 1, 0), unit('d', 'party', 0, 1), unit('e', 'enemy', 4, 4)]);
    Object.assign(c.units[2], { hp: 0, downed: 2 });
    c.endPartyTurn();
    expect(c.sideBySide).toEqual({ 'a|b': 1 });
  });

  test.each(['won', 'lost'] as const)('a %s fight pays out at most three points', (outcome) => {
    const run = newRun();
    run.leaveCamp();
    run.choose(run.options()[0]);
    expect(run.startCombat().ok).toBe(true);
    const c = run.combat!;
    const [a, b, d] = c.units.filter((u) => u.side === 'party').map((u) => u.id);
    c.sideBySide[bondKey(a, b)] = 5;
    c.sideBySide[bondKey(a, d)] = 1;
    for (const u of c.units) if (u.side === (outcome === 'won' ? 'enemy' : 'party')) u.hp = 0;
    run.finishCombat(outcome);
    expect(bondOf(run.bonds, a, b).points).toBe(3);
    expect(bondOf(run.bonds, a, d).points).toBe(1);
  });
});

describe('bonds and the save', () => {
  test.each([['classic', ['b|c']], ['casual', ['a|b', 'b|c']]] as const)('%s: who is lost for good takes their bonds along', (mode, left) => {
    const meta = newMeta(1);
    ['a', 'b', 'c'].forEach((id, i) => { meta.roster[i].id = id; });
    meta.bonds = { 'a|b': { points: 9, rank: 'C' }, 'b|c': { points: 2 } };
    const run = startRun(meta.roster, 1, undefined, mode);
    run.fallen.add('a');
    bury(meta, run);
    expect(Object.keys(meta.bonds)).toEqual(left);
  });

  test('bonds are kept, and a broken list does not cost the save', () => {
    const meta = newMeta(1);
    const names = meta.roster.map((c) => c.id);
    meta.bonds = { [bondKey(names[0], names[1])]: { points: 9, rank: 'C' } };
    expect(load(serialize(meta)).bonds).toEqual(meta.bonds);
    for (const bonds of [undefined, 'nope']) {
      const back = load(JSON.stringify({ ...meta, bonds }));
      expect(back.roster.map((c) => c.id)).toEqual(names);
      expect(back.bonds).toEqual({});
    }
  });
});
