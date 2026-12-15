import { describe, expect, test } from 'vitest';
import { parseMap } from './grid';
import { createCombat } from './combat';
import type { Unit } from './types';
import type { Prop } from './objects';
import { ENCOUNTERS } from '../data/encounters';
import { balance } from '../data/balance';

const grid = (rows: string[]) => parseMap(rows, { min: 1, max: 11 });
const u = (id: string, side: Unit['side'], x: number, y: number, hp = 10): Unit => ({
  id, side, pos: { x, y }, hp, maxHp: hp, moved: false, acted: false,
});
const wave = (turn: number, ...ids: string[]) => ({ turn, units: ids.map((id) => u(id, 'enemy', 0, 0, 5)) });
const alive = (c: ReturnType<typeof createCombat>, id: string) => c.units.some((x) => x.id === id && x.hp > 0);
/** Ends the party turn `n` times; the rows leave every tile free, so nothing else happens. */
const endTurns = (c: ReturnType<typeof createCombat>, n: number) => { for (let i = 0; i < n; i++) c.endPartyTurn(); };

const open = ['..........', '..........', '..........'];
// with an enemy spawn, so a reinforcement has somewhere to land
const spawned = ['P........E', '..........'];

describe('goal: defeat the leader', () => {
  test('the leader falling wins even while other enemies stand', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0), u('boss1', 'enemy', 5, 0, 1), u('rat2', 'enemy', 9, 2)], [], { goal: { kind: 'leader', id: 'boss1' } });
    expect(c.outcome()).toBe('ongoing');
    c.units.find((x) => x.id === 'boss1')!.hp = 0;
    expect(c.outcome()).toBe('won');
  });
  test('a leader still standing keeps the fight going', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0), u('boss1', 'enemy', 5, 0)], [], { goal: { kind: 'leader', id: 'boss1' } });
    expect(c.outcome()).toBe('ongoing');
  });
});

describe('goal: survive', () => {
  const mods = { goal: { kind: 'survive' as const, turns: balance.surviveTurns } };
  test('wins after the enemy phase of the fifth party turn, not before', () => {
    const c = createCombat(grid(open), [u("a", "party", 0, 0, 999), u("e", "enemy", 9, 2, 99)], [], mods);
    endTurns(c, balance.surviveTurns - 1);
    expect(c.turn).toBe(balance.surviveTurns);
    expect(c.outcome()).toBe('ongoing');
    endTurns(c, 1);
    expect(c.outcome()).toBe('won');
  });
  test('killing every enemy wins at once, even on turn 1', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0), u('e', 'enemy', 9, 2, 1)], [], mods);
    c.units.find((x) => x.id === 'e')!.hp = 0;
    expect(c.outcome()).toBe('won');
  });
  test('no enemies left but a reinforcement still to come: ongoing until it is beaten', () => {
    const c = createCombat(grid(spawned), [u('a', 'party', 0, 0, 999), u('e', 'enemy', 8, 0, 1)], [], { ...mods, waves: [wave(3, 'w3')] });
    c.units.find((x) => x.id === 'e')!.hp = 0;
    expect(c.outcome()).toBe('ongoing');
    endTurns(c, 2); // turn 3 begins: the reinforcement arrives
    expect(alive(c, 'w3')).toBe(true);
    expect(c.outcome()).toBe('ongoing');
    c.units.find((x) => x.id === 'w3')!.hp = 0;
    expect(c.outcome()).toBe('won');
  });
  test('the party falling still loses even after turn 5', () => {
    const c = createCombat(grid(open), [u("a", "party", 0, 0, 999), u("e", "enemy", 9, 2, 99)], [], mods);
    c.units.find((x) => x.id === 'a')!.hp = 0;
    endTurns(c, balance.surviveTurns);
    expect(c.outcome()).toBe('lost');
  });
});

describe('reinforcements', () => {
  const mods = (waves: ReturnType<typeof wave>[]) => ({ goal: { kind: 'survive' as const, turns: balance.surviveTurns }, waves });

  test('shown one turn ahead, on the enemy spawn tile', () => {
    const rows = ['P.....E', '.......'];
    const c = createCombat(grid(rows), [u("a", "party", 0, 0, 999), u("e", "enemy", 3, 1, 99)], [], mods([wave(2, 'w2')]));
    expect(c.incoming).toEqual([{ x: 6, y: 0 }]);
    expect(c.units.some((x) => x.id === 'w2')).toBe(false);
    c.endPartyTurn(); // turn 2 begins
    expect(c.units.find((x) => x.id === 'w2')!.pos).toEqual({ x: 6, y: 0 });
    expect(c.incoming).toEqual([]);
  });

  test('a spawn tile that is taken sends the reinforcement to the nearest free tile', () => {
    const rows = ['P.....E', '.......'];
    const c = createCombat(grid(rows), [u('a', 'party', 0, 0), u('e', 'enemy', 3, 1, 99), u('blocker', 'party', 6, 0)], [], mods([wave(2, 'w2')]));
    expect(c.incoming).toEqual([{ x: 5, y: 0 }]);
    c.units.find((x) => x.id === 'blocker')!.pos = { x: 6, y: 0 };
    c.endPartyTurn();
    const landed = c.units.find((x) => x.id === 'w2')!.pos;
    expect(landed).not.toEqual({ x: 6, y: 0 });
    expect(c.grid.passable(landed)).toBe(true);
  });

  test('a preview on a board with a reinforcement still to come does not fail', () => {
    const rows = ['P.....E', '.......'];
    const c = createCombat(grid(rows), [u("a", "party", 0, 0, 999), u("e", "enemy", 1, 0, 99)], [], mods([wave(2, 'w2')]));
    expect(c.previewAct('a', 'attack', { x: 1, y: 0 })).not.toBeNull();
    expect(c.incoming).toEqual([{ x: 6, y: 0 }]);
  });
});

describe('goal: escape', () => {
  const exits = [{ x: 9, y: 0 }, { x: 9, y: 1 }, { x: 9, y: 2 }, { x: 8, y: 0 }];
  const mods = { goal: { kind: 'escape' as const, tiles: exits } };
  test('the last party member stepping onto an exit wins at once, with no enemy phase', () => {
    const c = createCombat(grid(open), [u('a', 'party', 8, 2, 999), u('e', 'enemy', 0, 0, 99)], [], mods);
    expect(c.outcome()).toBe('ongoing');
    expect(c.move('a', { x: 9, y: 2 }).ok).toBe(true);
    expect(c.outcome()).toBe('won');
    expect(c.turn).toBe(1);
  });
  test('every living party member has to be on an exit, not just one', () => {
    const c = createCombat(grid(open), [u('a', 'party', 8, 2, 999), u('b', 'party', 0, 0, 999), u('e', 'enemy', 0, 2, 99)], [], mods);
    c.move('a', { x: 9, y: 2 });
    expect(c.outcome()).toBe('ongoing');
  });
  test('a downed ally neither blocks the exit nor has to reach it', () => {
    const c = createCombat(grid(open), [u('a', 'party', 8, 2, 999), u('b', 'party', 0, 0, 999), u('e', 'enemy', 0, 2, 99)], [], mods);
    const b = c.units.find((x) => x.id === 'b')!;
    b.hp = 0;
    b.downed = 2;
    c.move('a', { x: 9, y: 2 });
    expect(c.outcome()).toBe('won');
  });
  test('clearing every enemy wins too, even off the exits', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, 999), u('e', 'enemy', 9, 2, 1)], [], mods);
    c.units.find((x) => x.id === 'e')!.hp = 0;
    expect(c.outcome()).toBe('won');
  });
});

describe('goal: rescue', () => {
  const civ = (id: string, x: number, y: number): Prop => ({ id, kind: 'civilian', pos: { x, y } });
  test('help from beside each civilian in turn wins; a civilian is never a target', () => {
    const c = createCombat(grid(open), [u('a', 'party', 4, 0, 999), u('e', 'enemy', 9, 2, 99)], [civ('c1', 5, 0), civ('c2', 3, 0)], { goal: { kind: 'rescue', total: 2 } });
    expect(c.act('a', 'attack', { x: 5, y: 0 }).ok).toBe(false);
    expect(c.moveTargets('a').some((p) => p.x === 5 && p.y === 0)).toBe(false);
    expect(c.act('a', 'help', { x: 9, y: 2 }).ok).toBe(false);
    expect(c.act('a', 'help', { x: 5, y: 0 }).ok).toBe(true);
    expect(c.outcome()).toBe('ongoing');
    c.endPartyTurn();
    expect(c.act('a', 'help', { x: 3, y: 0 }).ok).toBe(true);
    expect(c.outcome()).toBe('won');
  });
  test('clearing every enemy wins too, with civilians still standing', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, 999), u('e', 'enemy', 9, 2, 1)], [civ('c1', 5, 0)], { goal: { kind: 'rescue', total: 1 } });
    c.units.find((x) => x.id === 'e')!.hp = 0;
    expect(c.outcome()).toBe('won');
  });
  test('whyNot names the civilian, and a civilian is not something to throw', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, 999), u('e', 'enemy', 9, 2, 99)], [civ('c1', 5, 0)], { goal: { kind: 'rescue', total: 1 } });
    expect(c.whyNot('a', 'help')).toBe('not beside a civilian');
    expect(c.actTargets('a', 'throw')).toEqual([]);
  });
});

describe('encounters with goals', () => {
  test('the fights that keep the old rules have no goal', () => {
    expect(ENCOUNTERS.alley.goal).toBeUndefined();
    expect(ENCOUNTERS.cellar.goal).toBeUndefined();
    expect(ENCOUNTERS.glade.goal).toBeUndefined();
  });
  test('the bosses and the named fights carry the goals the plan asks for', () => {
    expect(ENCOUNTERS.boss.goal).toBe('leader');
    expect(ENCOUNTERS.mire_den.goal).toBe('leader');
    expect(ENCOUNTERS.yard.goal).toBe('survive');
    expect(ENCOUNTERS.citadel.goal).toBe('survive');
    expect(ENCOUNTERS.boss2.waves).toEqual([{ turn: 3, enemies: ['rat', 'rat'] }]);
    expect(ENCOUNTERS.bridge.goal).toBe('escape');
    expect(ENCOUNTERS.vault.goal).toBe('escape');
    expect(ENCOUNTERS.camp_raid.goal).toBe('rescue');
    expect(ENCOUNTERS.camp_raid.civilians).toBe(2);
  });
});
