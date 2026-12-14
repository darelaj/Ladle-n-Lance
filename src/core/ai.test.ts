import { describe, expect, test } from 'vitest';
import { parseMap } from './grid';
import { createCombat } from './combat';
import type { Combat } from './combat';
import { choose } from './ai';
import type { Unit } from './types';

const grid = (rows: string[]) => parseMap(rows, { min: 1, max: 11 });
const u = (id: string, side: Unit['side'], x: number, y: number, hp = 10): Unit => ({
  id, side, pos: { x, y }, hp, maxHp: hp, moved: false, acted: false,
});
const get = (c: Combat, id: string) => c.units.find((x) => x.id === id)!;

describe('enemy choices', () => {
  test('targets where the party is now', () => {
    const c = createCombat(grid(['.......']), [u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)]);
    expect(c.move('a', { x: 1, y: 0 }).ok).toBe(true);
    c.endPartyTurn();
    expect(get(c, 'e').pos).toEqual({ x: 2, y: 0 });
    expect(get(c, 'a').hp).toBeLessThan(10);
  });

  test('finishes off whom it can', () => {
    const c = createCombat(grid(['.......']), [u('a', 'party', 1, 0), u('b', 'party', 5, 0, 2), u('e', 'enemy', 3, 0)]);
    c.endPartyTurn();
    expect(get(c, 'b').hp).toBe(0);
    expect(get(c, 'a').hp).toBe(10);
  });

  test('a thrower needs a clear line', () => {
    const c = createCombat(grid(['..B....', '.......']), [u('a', 'party', 0, 0), { ...u('e', 'enemy', 5, 0), range: 6, move: 1 }]);
    expect(choose(c, get(c, 'e')).victim).toBeNull();
    c.endPartyTurn();
    expect(get(c, 'a').hp).toBe(10);
    expect(get(c, 'e').pos).not.toEqual({ x: 5, y: 0 });
  });

  test('a thrower does not prefer a kill that would be thrown back at it', () => {
    const thrower: Unit = { ...u('e', 'enemy', 3, 0), range: 4, move: 0 };
    const c = createCombat(grid(['.......']), [{ ...u('a', 'party', 0, 0, 1), reflect: true }, u('b', 'party', 6, 0), thrower]);
    expect(choose(c, get(c, 'e')).victim?.id).toBe('b');
  });

  test('walks around bodies', () => {
    const c = createCombat(grid(['......', '......']), [u('a', 'party', 0, 0), u('f', 'enemy', 2, 0), u('e', 'enemy', 4, 0)]);
    expect(choose(c, get(c, 'e')).stand).toEqual({ x: 2, y: 1 });
  });

  test('still advances when every way is blocked', () => {
    const c = createCombat(grid(['.......']), [u('a', 'party', 0, 0), u('f', 'enemy', 1, 0), u('e', 'enemy', 6, 0)]);
    c.endPartyTurn();
    expect(get(c, 'e').pos).toEqual({ x: 3, y: 0 });
  });

  test('looking does not move the dice', () => {
    const make = () => createCombat(grid(['.......']), [u('a', 'party', 0, 0, 100), u('e', 'enemy', 1, 0, 100)], [], { seed: 5 });
    const plain = make();
    const looked = make();
    for (let i = 0; i < 8; i++) {
      looked.previewAct('a', 'attack', { x: 1, y: 0 });
      looked.odds('a', 'attack', { x: 1, y: 0 });
      looked.reachOf('e');
      choose(looked, get(looked, 'e'));
      plain.endPartyTurn();
      looked.endPartyTurn();
      expect(get(looked, 'a').hp).toBe(get(plain, 'a').hp);
    }
    expect(get(plain, 'a').hp).toBeLessThan(100);
  });

  test('a dazed enemy walks but does not strike', () => {
    const c = createCombat(grid(['.......']), [u('a', 'party', 0, 0), { ...u('e', 'enemy', 3, 0), status: { dazed: 1 } }]);
    c.endPartyTurn();
    expect(get(c, 'e').pos).toEqual({ x: 1, y: 0 });
    expect(get(c, 'a').hp).toBe(10);
  });

  test('a prone enemy only gets up', () => {
    const c = createCombat(grid(['.......']), [u('a', 'party', 0, 0), { ...u('e', 'enemy', 1, 0), prone: true }]);
    c.endPartyTurn();
    expect(get(c, 'e').prone).toBe(false);
    expect(get(c, 'a').hp).toBe(10);
  });
});
