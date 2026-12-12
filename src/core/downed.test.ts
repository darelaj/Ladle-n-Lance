import { describe, expect, it } from 'vitest';
import { createCombat } from './combat';
import { Grid } from './grid';
import type { Unit } from './types';

const unit = (id: string, side: 'party' | 'enemy', x: number, y: number, hp = 10): Unit =>
  ({ id, side, pos: { x, y }, hp, maxHp: 10, moved: false, acted: false });

const board = () => {
  const tiles = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => ({ kind: 'floor' as const, height: 0 })));
  return new Grid(tiles, { party: [{ x: 0, y: 0 }], enemy: [{ x: 4, y: 4 }] });
};

const setup = () => createCombat(board(), [unit('a', 'party', 0, 0), unit('b', 'party', 1, 0), unit('e', 'enemy', 4, 4)]);

describe('downed', () => {
  it('a party unit at 0 HP is downed and keeps its tile', () => {
    const c = setup();
    c.damage(c.units[1], 99);
    expect(c.units[1].downed).toBe(2);
    expect(c.isFree({ x: 1, y: 0 })).toBe(false);
  });

  it('an enemy at 0 HP just dies', () => {
    const c = setup();
    c.damage(c.units[2], 99);
    expect(c.units[2].downed).toBeUndefined();
  });

  it('help revives an adjacent downed ally with 30% HP', () => {
    const c = setup();
    c.damage(c.units[1], 99);
    expect(c.actTargets('a', 'help')).toEqual([{ x: 1, y: 0 }]);
    expect(c.act('a', 'help', { x: 1, y: 0 }).ok).toBe(true);
    expect(c.units[1]).toMatchObject({ hp: 3, moved: true, acted: true });
    expect(c.units[1].downed).toBeUndefined();
  });

  it('lasts two party turns, then the unit is gone for good', () => {
    const c = createCombat(board(), [unit('a', 'party', 0, 0), unit('b', 'party', 0, 4), unit('e', 'enemy', 4, 0)]);
    c.damage(c.units[1], 99);
    c.endPartyTurn();
    expect(c.units[1].downed).toBe(1);
    c.endPartyTurn();
    expect(c.units[1].downed).toBeUndefined();
    expect(c.isFree({ x: 0, y: 4 })).toBe(true);
  });
});
