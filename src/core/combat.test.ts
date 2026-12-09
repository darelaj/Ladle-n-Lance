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
