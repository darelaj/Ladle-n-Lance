import { describe, expect, test } from 'vitest';
import { parseMap } from './grid';
import { createCombat } from './combat';
import { push, pull, scheduleTide } from './terrain';
import { throwProp } from './objects';
import type { Prop } from './objects';
import type { Unit } from './types';
import { balance } from '../data/balance';

const mk = (rows: string[], units: Unit[], props: Prop[] = []) =>
  createCombat(parseMap(rows, { min: 1, max: 11 }), units, props);
const u = (id: string, side: Unit['side'], x: number, y: number, hp = 10): Unit => ({
  id, side, pos: { x, y }, hp, maxHp: hp, moved: false, acted: false,
});
const pos = (c: ReturnType<typeof mk>, id: string) => c.units.find((x) => x.id === id)!.pos;
const unique = (c: ReturnType<typeof mk>) => {
  const keys = c.order().map((x) => `${x.pos.x},${x.pos.y}`);
  return new Set(keys).size === keys.length;
};
const E = { x: 1, y: 0 };

describe('push', () => {
  test('a unit shoved past the map edge falls and dies', () => {
    const c = mk(['.....'], [u('e', 'enemy', 3, 0), u('a', 'party', 0, 0)]);
    push(c, 'e', E, 5);
    expect(c.order().map((x) => x.id)).toEqual(['a']);
    expect(c.outcome()).toBe('won');
  });
  test('a unit shoved into a void falls and dies, whatever its HP', () => {
    const c = mk(['..#..'], [u('e', 'enemy', 0, 0, 70), u('a', 'party', 4, 0)]);
    push(c, 'e', E, 3);
    expect(c.order().map((x) => x.id)).toEqual(['a']);
  });
  test('stopping right beside a void is safe', () => {
    const c = mk(['..#..'], [u('e', 'enemy', 0, 0), u('a', 'party', 4, 0)]);
    push(c, 'e', E, 1);
    expect(pos(c, 'e')).toEqual({ x: 1, y: 0 });
    expect(c.order()).toHaveLength(2);
  });
  test('pulling a unit across a void drops it in', () => {
    const c = mk(['..#..'], [u('e', 'enemy', 3, 0), u('a', 'party', 0, 0)]);
    pull(c, 'e', { x: 0, y: 0 }, 2);
    expect(c.order().map((x) => x.id)).toEqual(['a']);
  });
  test('never stacks on another unit or a prop', () => {
    const c = mk(['......'], [u('e', 'enemy', 0, 0), u('a', 'party', 3, 0)], [{ id: 'p', kind: 'barrel', pos: { x: 5, y: 0 } }]);
    push(c, 'e', E, 5);
    expect(pos(c, 'e')).toEqual({ x: 2, y: 0 });
    expect(unique(c)).toBe(true);
    push(c, 'a', E, 5);
    expect(pos(c, 'a')).toEqual({ x: 4, y: 0 }); // prop at 5 blocks
  });
  test('slick tile adds one extra tile', () => {
    const c = mk(['.=....', '......'], [u('e', 'enemy', 1, 0), u('a', 'party', 0, 1)]);
    push(c, 'e', E, 1);
    expect(pos(c, 'e')).toEqual({ x: 3, y: 0 });
  });
  test('defeated or unknown units are ignored', () => {
    const c = mk(['....'], [u('e', 'enemy', 1, 0, 1), u('a', 'party', 0, 0)]);
    expect(() => push(c, 'nobody', E, 2)).not.toThrow();
  });
});

describe('pull', () => {
  test('moves toward the point and stops on it', () => {
    const c = mk(['.....'], [u('e', 'enemy', 4, 0), u('a', 'party', 0, 0)]);
    pull(c, 'e', { x: 2, y: 0 }, 5);
    expect(pos(c, 'e')).toEqual({ x: 2, y: 0 });
  });
  test('stops before an occupied tile', () => {
    const c = mk(['.....'], [u('e', 'enemy', 4, 0), u('a', 'party', 0, 0)]);
    pull(c, 'e', { x: 0, y: 0 }, 5);
    expect(pos(c, 'e')).toEqual({ x: 1, y: 0 });
    expect(unique(c)).toBe(true);
  });
});

describe('props', () => {
  test('bucket turns the target tile to water and is consumed', () => {
    const c = mk(['.....'], [u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)], [{ id: 'b', kind: 'bucket', pos: { x: 1, y: 0 } }]);
    throwProp(c, 'b', { x: 2, y: 0 });
    expect(c.grid.tiles[0][2].kind).toBe('water');
    expect(c.props).toHaveLength(0);
  });
  test('bucket cannot flood a void tile', () => {
    const c = mk(['..#..'], [u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)], [{ id: 'b', kind: 'bucket', pos: { x: 1, y: 0 } }]);
    throwProp(c, 'b', { x: 2, y: 0 });
    expect(c.grid.tiles[0][2].kind).toBe('void');
  });
  test('barrel hitting a unit deals barrelDamage', () => {
    const c = mk(['.....'], [u('a', 'party', 0, 0), u('e', 'enemy', 3, 0)], [{ id: 'p', kind: 'barrel', pos: { x: 1, y: 0 } }]);
    throwProp(c, 'p', { x: 3, y: 0 });
    expect(c.units.find((x) => x.id === 'e')!.hp).toBe(10 - balance.barrelDamage);
  });
  test('props block walking', () => {
    const c = mk(['....'], [u('a', 'party', 0, 0), u('e', 'enemy', 3, 0)], [{ id: 'p', kind: 'barrel', pos: { x: 1, y: 0 } }]);
    expect(c.move('a', { x: 1, y: 0 }).ok).toBe(false);
  });
});

describe('tide', () => {
  test('warns one turn ahead, then floods; units stay and are marked wet', () => {
    const c = mk(['.......'], [u('a', 'party', 2, 0), u('e', 'enemy', 3, 0)]);
    const t = [{ x: 3, y: 0 }, { x: 5, y: 0 }];
    scheduleTide(c, t, 2);
    expect(c.warnings).toEqual([]);
    c.endPartyTurn(); // turn 1
    expect(c.warnings).toEqual(t);
    expect(c.grid.tiles[0][3].kind).toBe('floor');
    c.endPartyTurn(); // turn 2
    expect(c.warnings).toEqual([]);
    expect(c.grid.tiles[0][3].kind).toBe('water');
    expect(c.grid.tiles[0][5].kind).toBe('water');
    const e = c.units.find((x) => x.id === 'e')!;
    expect(e.hp).toBeGreaterThan(0);
    expect(c.order().some((x) => x.id === 'e')).toBe(true);
    expect(e.wet).toBe(true);
  });
  test('inTurns 1 warns immediately', () => {
    const c = mk(['.....'], [u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)]);
    scheduleTide(c, [{ x: 2, y: 0 }], 1);
    expect(c.warnings).toEqual([{ x: 2, y: 0 }]);
  });
});

describe('forced movement and heights', () => {
  const shove = (rows: string, heights: string, hp = 10) => {
    const c = createCombat(parseMap([rows], { min: 1, max: 11 }, [heights]), [u('a', 'party', 0, 0), u('e', 'enemy', 1, 0, hp)]);
    c.act('a', 'push', { x: 1, y: 0 });
    return { c, e: c.units[1] };
  };

  test('falling 2 levels hurts and the slide goes on', () => {
    const { e } = shove('....', '2200');
    expect([e.pos.x, e.hp]).toEqual([3, 8]);
  });
  test('a 1 level drop is free', () => {
    const { e } = shove('....', '1100');
    expect([e.pos.x, e.hp]).toEqual([3, 10]);
  });
  test('cannot be pushed uphill', () => {
    expect(shove('...', '001').e.pos.x).toBe(1);
  });
  test('dying from a fall stops the slide and frees the tile', () => {
    const { c, e } = shove('....', '3300', 3);
    expect([e.pos.x, e.hp]).toEqual([2, 0]);
    expect(c.isFree({ x: 2, y: 0 })).toBe(true);
  });
  test('ending on water makes the unit wet', () => {
    expect(shove('...~', '0000').e.wet).toBe(true);
  });
});
