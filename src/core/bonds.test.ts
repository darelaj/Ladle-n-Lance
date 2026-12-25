import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { starterRoster } from '../data/recruits';
import { addPoints, bondKey, bondOf, dropBonds, nextRank, readiness, tidyBonds } from './bonds';
import type { BondAbility, BondRank, Bonds } from './bonds';
import { createCombat } from './combat';
import { parseMap } from './grid';
import { bury, newMeta } from './meta';
import { trueHit } from './odds';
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

describe('bonds in a fight', () => {
  const pair = (rank: BondRank, ability?: BondAbility) => (a: Unit, b: Unit) => {
    (a.bonds ??= []).push({ id: b.id, rank, ability });
    (b.bonds ??= []).push({ id: a.id, rank, ability });
  };
  const field = (rows = ['.....', '.....', '.....', '.....', '.....']) => parseMap(rows, { min: 1, max: 11 });
  /** a at 0,0 and b beside it, a foe next to a, bonded as asked. */
  const duo = (rank: BondRank, ability?: BondAbility, seed?: number, foeHp = 20) => {
    const [a, b, e] = [unit('a', 'party', 0, 0), unit('b', 'party', 1, 0), { ...unit('e', 'enemy', 0, 1), hp: foeHp }];
    pair(rank, ability)(a, b);
    const c = createCombat(field(), [a, b, e], [], { seed });
    return { c, a: c.units[0], b: c.units[1], e: c.units[2] };
  };

  test('side by side, both hit and dodge better', () => {
    const { c, a, b, e } = duo('B');
    expect(c.chance(60, a, e)).toBe(70);
    expect(c.chance(60, e, a)).toBe(50);
    expect(c.chance(60, e, b)).toBe(50);
    b.pos = { x: 2, y: 0 };
    expect(c.chance(60, a, e)).toBe(60);
    b.pos = { x: 1, y: 0 };
    Object.assign(b, { hp: 0, downed: 2 });
    expect(c.chance(60, a, e)).toBe(60);
  });

  test('between two friends only the stronger bond counts', () => {
    const [a, b, d] = [unit('a', 'party', 1, 1), unit('b', 'party', 0, 1), unit('d', 'party', 2, 1)];
    pair('C')(a, b);
    pair('B')(a, d);
    const c = createCombat(field(), [a, b, d, unit('e', 'enemy', 4, 4)]);
    expect(c.bondAt(c.units[0])).toEqual({ id: 'd', rank: 'B', hit: 10, avoid: 10 });
    expect(c.bondAt(c.units[1])).toEqual({ id: 'a', rank: 'C', hit: 5, avoid: 5 });
  });

  test('the forecast shows the same chance the roll uses', () => {
    const { c, a, b, e } = duo('B', undefined, 7);
    const near = c.odds('a', 'attack', e.pos)!;
    expect(near.bond).toBe(10);
    expect(near.hit).toBeCloseTo(trueHit(c.chance(balance.hit.attack, a, e)) * 100, 1);
    const foeNear = c.foeOdds('e', 'a')!.hit;
    b.pos = { x: 4, y: 0 };
    const far = c.odds('a', 'attack', e.pos)!;
    expect(far.bond).toBe(0);
    expect(far.hit).toBeLessThan(near.hit);
    expect(c.foeOdds('e', 'a')!.hit).toBeGreaterThan(foeNear);
  });

  test('Trade Places swaps the two once a fight, for free', () => {
    const { c, a, b } = duo('A', 'trade');
    expect(c.move('b', { x: 1, y: 1 }).ok).toBe(true);
    expect(c.tradeWith('a')).toBeNull();
    expect(c.undoMove('b').ok).toBe(true);
    expect(c.move('b', { x: 1, y: 1 }).ok && c.move('a', { x: 1, y: 0 }).ok).toBe(true);
    const flags = [a.moved, a.acted, b.moved, b.acted];
    expect(c.tradeWith('a')).toBe('b');
    expect(c.tradePlaces('a').ok).toBe(true);
    expect([a.pos, b.pos]).toEqual([{ x: 1, y: 1 }, { x: 1, y: 0 }]);
    expect([a.moved, a.acted, b.moved, b.acted]).toEqual(flags);
    expect(c.canUndo('a') || c.canUndo('b')).toBe(false);
    expect(c.tradePlaces('b').ok).toBe(false);
    c.endPartyTurn();
    expect(c.tradeWith('a')).toBeNull();
  });

  test('Trade Places needs the friend standing, and spares who is afraid of water', () => {
    const { c, b } = duo('A', 'trade');
    Object.assign(b, { hp: 0, downed: 2 });
    expect(c.tradePlaces('a').ok).toBe(false);

    const [p, q] = [unit('a', 'party', 0, 0), { ...unit('b', 'party', 1, 0), avoidsWater: true }];
    pair('A', 'trade')(p, q);
    const wet = createCombat(field(['~....', '.....', '.....', '.....', '.....']), [p, q, unit('e', 'enemy', 4, 4)]);
    expect(wet.tradeWith('a')).toBeNull();
    expect(wet.tradeWith('b')).toBeNull();
  });

  test('On Your Feet: helping the friend up is free and heals more', () => {
    const { c, a, b } = duo('A', 'feet');
    c.damage(b, 99);
    expect(c.act('a', 'help', b.pos).ok).toBe(true);
    expect(b.hp).toBe(12);
    expect(a.acted).toBe(false);
  });

  test('On Your Feet does nothing for anyone else', () => {
    const [a, b, d] = [unit('a', 'party', 1, 1), unit('b', 'party', 0, 1), unit('d', 'party', 2, 1)];
    pair('A', 'feet')(a, b);
    const c = createCombat(field(), [a, b, d, unit('e', 'enemy', 4, 4)]);
    c.damage(c.units[2], 99);
    expect(c.act('a', 'help', { x: 2, y: 1 }).ok).toBe(true);
    expect(c.units[2].hp).toBe(6);
    expect(c.units[0].acted).toBe(true);
  });

  test('After You: a takedown lets the friend move again, once a fight', () => {
    const { c, a, b } = duo('A', 'after', undefined, 1);
    c.units.push({ ...unit('e2', 'enemy', 4, 4) }, { ...unit('e3', 'enemy', 1, 1), hp: 1 });
    b.moved = true;
    expect(c.act('a', 'attack', { x: 0, y: 1 }).ok).toBe(true);
    expect(b.moved).toBe(false);
    a.moved = true;
    expect(c.act('b', 'attack', { x: 1, y: 1 }).ok).toBe(true);
    expect(a.moved).toBe(true);
  });

  test('After You waits for a friend who can use it', () => {
    const still = duo('A', 'after', undefined, 1);
    still.c.units.push(unit('e2', 'enemy', 4, 4));
    still.c.act('a', 'attack', { x: 0, y: 1 });
    expect(still.b.bondUsed).toBeUndefined(); // had not moved yet
    const hurt = duo('A', 'after', undefined, 1);
    hurt.c.units.push(unit('e2', 'enemy', 4, 4));
    Object.assign(hurt.b, { moved: true, acted: true, injuries: ['leg'] });
    hurt.c.act('a', 'attack', { x: 0, y: 1 });
    expect(hurt.b.moved).toBe(true);
  });

  test('a run brings the ranked bonds into the fight', () => {
    const run = newRun();
    const [a, b, d] = ids(run);
    run.bonds = { [bondKey(a, b)]: { points: 50, rank: 'A', ability: 'after' }, [bondKey(a, d)]: { points: 7 } };
    run.leaveCamp();
    run.choose(run.options()[0]);
    run.startCombat();
    const of = (id: string) => run.combat!.units.find((u) => u.id === id)!.bonds;
    expect(of(a)).toEqual([{ id: b, rank: 'A', ability: 'after' }]);
    expect(of(b)).toEqual([{ id: a, rank: 'A', ability: 'after' }]);
    expect(of(d)).toBeUndefined();
  });
});
