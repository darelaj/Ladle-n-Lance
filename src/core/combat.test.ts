import { describe, expect, test } from 'vitest';
import { parseMap } from './grid';
import { createCombat } from './combat';
import type { Unit } from './types';
import { balance } from '../data/balance';

const grid = (rows: string[]) => parseMap(rows, { min: 1, max: 11 });
const u = (id: string, side: Unit['side'], x: number, y: number, hp = 10): Unit => ({
  id, side, pos: { x, y }, hp, maxHp: hp, moved: false, acted: false,
});
const hp = (c: ReturnType<typeof createCombat>, id: string) => c.units.find((x) => x.id === id)!.hp;
const at = (c: ReturnType<typeof createCombat>, id: string) => c.units.find((x) => x.id === id)!.pos;

describe('movement', () => {
  const rows = ['.....', '..#..', '.....'];
  test('one move per turn', () => {
    const c = createCombat(grid(rows), [u('a', 'party', 0, 0), u('e', 'enemy', 4, 2)]);
    expect(c.move('a', { x: 1, y: 0 }).ok).toBe(true);
    expect(c.move('a', { x: 2, y: 0 }).ok).toBe(false);
  });
  test('rejects void, occupied, out of range, same tile and enemy-controlled units', () => {
    const c = createCombat(grid(rows), [u('a', 'party', 0, 0), u('b', 'party', 1, 0), u('e', 'enemy', 4, 2)]);
    expect(c.move('a', { x: 2, y: 1 }).ok).toBe(false); // void
    expect(c.move('a', { x: 1, y: 0 }).ok).toBe(false); // occupied
    expect(c.move('a', { x: 4, y: 0 }).ok).toBe(false); // too far (range 3)
    expect(c.move('a', { x: 0, y: 0 }).ok).toBe(false); // same tile
    expect(c.move('e', { x: 3, y: 2 }).ok).toBe(false); // not the party's unit
    expect(c.move('nobody', { x: 3, y: 2 }).ok).toBe(false);
    expect(at(c, 'a')).toEqual({ x: 0, y: 0 });
  });
});

describe('actions and outcome', () => {
  test('attack needs adjacent enemy; one action per turn', () => {
    const c = createCombat(grid(['.....']), [u('a', 'party', 0, 0), u('e', 'enemy', 2, 0)]);
    expect(c.act('a', 'attack', { x: 2, y: 0 }).ok).toBe(false);
    c.move('a', { x: 1, y: 0 });
    expect(c.act('a', 'attack', { x: 2, y: 0 }).ok).toBe(true);
    expect(hp(c, 'e')).toBe(10 - balance.attackDamage);
    expect(c.act('a', 'attack', { x: 2, y: 0 }).ok).toBe(false);
  });
  test("won when every enemy hp is 0; no input afterwards", () => {
    const c = createCombat(grid(['...']), [u('a', 'party', 0, 0), u('e', 'enemy', 1, 0, 1)]);
    expect(c.outcome()).toBe('ongoing');
    c.act('a', 'attack', { x: 1, y: 0 });
    expect(c.outcome()).toBe('won');
    expect(c.move('a', { x: 0, y: 0 }).ok).toBe(false);
  });
  test('lost when every party hp is 0', () => {
    const c = createCombat(grid(['...']), [u('a', 'party', 0, 0, 1), u('e', 'enemy', 1, 0)]);
    c.endPartyTurn();
    expect(c.outcome()).toBe('lost');
  });
});

describe('enemy intents', () => {
  test('endPartyTurn returns next-turn intents and enemies execute exactly the shown intent', () => {
    const c = createCombat(grid(['.......']), [u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)]);
    const shown = c.intents;
    expect(shown).toEqual([{ unitId: 'e', action: 'attack', target: { x: 0, y: 0 } }]);
    const next = c.endPartyTurn(); // e moves 2: 4 -> 2, not adjacent, no damage
    expect(at(c, 'e')).toEqual({ x: 2, y: 0 });
    expect(hp(c, 'a')).toBe(10);
    expect(next).toEqual([{ unitId: 'e', action: 'attack', target: { x: 0, y: 0 } }]);
    c.endPartyTurn(); // moves to 1 and hits
    expect(at(c, 'e')).toEqual({ x: 1, y: 0 });
    expect(hp(c, 'a')).toBe(10 - balance.attackDamage);
  });
  test('intent whiffs if its target moved away', () => {
    const c = createCombat(grid(['.......', '.......']), [u('a', 'party', 1, 0), u('e', 'enemy', 2, 0)]);
    expect(c.intents[0].target).toEqual({ x: 1, y: 0 });
    expect(c.move('a', { x: 3, y: 1 }).ok).toBe(true);
    const next = c.endPartyTurn();
    expect(hp(c, 'a')).toBe(10);
    expect(next[0].target).toEqual({ x: 3, y: 1 }); // re-aimed for the following turn
  });
  test('turn flags reset after endPartyTurn', () => {
    const c = createCombat(grid(['.....']), [u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)]);
    c.move('a', { x: 1, y: 0 });
    c.endPartyTurn();
    expect(c.move('a', { x: 0, y: 0 }).ok).toBe(true);
  });
});

describe('defeated units', () => {
  test('removed from order, tile freed, turn continues, party of one still plays', () => {
    const c = createCombat(grid(['.....']), [
      u('a', 'party', 0, 0), u('b', 'party', 3, 0, 1), u('e', 'enemy', 4, 0),
    ]);
    c.endPartyTurn(); // e hits b (hp 1) and defeats it
    expect(c.order().map((x) => x.id)).toEqual(['a', 'e']);
    expect(c.move('b', { x: 2, y: 0 }).ok).toBe(false);
    expect(c.act('b', 'attack', { x: 4, y: 0 }).ok).toBe(false);
    expect(c.move('a', { x: 3, y: 0 }).ok).toBe(true); // tile of b is free
    expect(c.outcome()).toBe('ongoing');
    expect(c.survivors('party')).toEqual(['a']);
  });
});

describe('createCombat validation', () => {
  test('rejects overlapping, void and out-of-bounds units', () => {
    const g = grid(['.#.']);
    expect(() => createCombat(g, [u('a', 'party', 0, 0), u('b', 'enemy', 0, 0)])).toThrow();
    expect(() => createCombat(g, [u('a', 'party', 1, 0)])).toThrow();
    expect(() => createCombat(g, [u('a', 'party', 5, 5)])).toThrow();
  });
});

describe('push / pull / throw actions', () => {
  const row = ['.......', '.......'];
  const mk2 = (units: Unit[], props: import('./objects').Prop[] = [], rows = row) =>
    createCombat(grid(rows), units, props);

  test('push moves an adjacent enemy away from the actor and stops at the wall', () => {
    const c = mk2([u('a', 'party', 4, 0), u('e', 'enemy', 5, 0)]);
    expect(c.act('a', 'push', { x: 5, y: 0 }).ok).toBe(true);
    expect(at(c, 'e')).toEqual({ x: 6, y: 0 }); // 2 tiles asked, wall after 1
    expect(c.act('a', 'push', { x: 6, y: 0 }).ok).toBe(false); // already acted
  });
  test('push needs an adjacent enemy', () => {
    const c = mk2([u('a', 'party', 0, 0), u('e', 'enemy', 3, 0)]);
    expect(c.act('a', 'push', { x: 3, y: 0 }).ok).toBe(false);
  });
  test('pull drags an enemy in line toward the actor, not past them', () => {
    const c = mk2([u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)]);
    expect(c.act('a', 'pull', { x: 4, y: 0 }).ok).toBe(true);
    expect(at(c, 'e')).toEqual({ x: 2, y: 0 });
  });
  test('pull rejects adjacent, off-line and too-far targets', () => {
    const c = mk2([u('a', 'party', 0, 0), u('e', 'enemy', 1, 0)]);
    expect(c.act('a', 'pull', { x: 1, y: 0 }).ok).toBe(false);
    const d = mk2([u('a', 'party', 0, 0), u('e', 'enemy', 3, 1)]);
    expect(d.act('a', 'pull', { x: 3, y: 1 }).ok).toBe(false);
    const f = mk2([u('a', 'party', 0, 0), u('e', 'enemy', 6, 0)]);
    expect(f.act('a', 'pull', { x: 6, y: 0 }).ok).toBe(false);
  });
  test('throw uses an adjacent prop on a tile in range', () => {
    const c = mk2([u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)], [{ id: 'p', kind: 'barrel', pos: { x: 0, y: 1 } }]);
    expect(c.act('a', 'throw', { x: 4, y: 0 }).ok).toBe(true);
    expect(hp(c, 'e')).toBe(10 - balance.barrelDamage);
    expect(c.props).toHaveLength(0);
  });
  test('throw rejects: no adjacent prop, out of range', () => {
    const none = mk2([u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)], [{ id: 'p', kind: 'barrel', pos: { x: 3, y: 1 } }]);
    expect(none.act('a', 'throw', { x: 4, y: 0 }).ok).toBe(false);
    const far = mk2([u('a', 'party', 0, 0), u('e', 'enemy', 6, 1)], [{ id: 'p', kind: 'barrel', pos: { x: 0, y: 1 } }]);
    expect(far.act('a', 'throw', { x: 6, y: 1 }).ok).toBe(false);
    expect(far.props).toHaveLength(1);
  });
  test('actTargets lists exactly the tiles act would accept', () => {
    const c = mk2([u('a', 'party', 1, 0), u('e', 'enemy', 2, 0)]);
    expect(c.actTargets('a', 'attack')).toEqual([{ x: 2, y: 0 }]);
    expect(c.actTargets('a', 'pull')).toEqual([]);
    expect(c.actTargets('nobody', 'attack')).toEqual([]);
  });
});
