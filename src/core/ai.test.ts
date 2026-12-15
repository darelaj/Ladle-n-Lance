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

describe('danger and odds', () => {
  const a = u('a', 'party', 0, 0);
  const thrower = (id: string, x: number): Unit => ({ ...u(id, 'enemy', x, 0), range: 3, move: 0 });

  test('danger is every tile an enemy could strike, without duplicates', () => {
    const c = createCombat(grid(['.......']), [a, { ...u('e1', 'enemy', 4, 0), move: 0 }, { ...u('e2', 'enemy', 6, 0), move: 0 }]);
    const keys = c.danger().map((p) => `${p.x},${p.y}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toEqual(expect.arrayContaining(['3,0', '5,0']));
    expect(keys).not.toContain('0,0');
  });

  test('foeOdds matches the blow that lands', () => {
    const c = createCombat(grid(['.......']), [u('a', 'party', 1, 0), u('e', 'enemy', 3, 0)]);
    const o = c.foeOdds('e', 'a')!;
    expect(o.push).toBeNull();
    expect(o.hit).toBeGreaterThan(0);
    expect(o.hit).toBeLessThanOrEqual(100);
    const before = c.units.map((x) => x.hp);
    c.endPartyTurn();
    const lost = before[0] - get(c, 'a').hp;
    expect(lost % o.damage).toBe(0); // 0 on a miss, damage per swing otherwise
    expect(lost).toBeLessThanOrEqual(o.damage * (o.double ? 2 : 1) * 2); // a crit may double each swing
  });

  test('foeOdds is null out of reach and looking changes nothing', () => {
    const c = createCombat(grid(['.......']), [u('a', 'party', 0, 0), { ...thrower('e', 6), range: 2 }]);
    const snap = JSON.stringify(c.units);
    expect(c.foeOdds('e', 'a')).toBeNull();
    c.danger();
    expect(JSON.stringify(c.units)).toBe(snap);
    expect(c.foeOdds('nobody', 'a')).toBeNull();
  });
});
