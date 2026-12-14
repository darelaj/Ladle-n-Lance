import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { critChance, hitChance, trueHit } from './odds';
import type { Unit } from './types';

const u = (stats: Partial<Unit> = {}): Unit => ({
  id: 'x', side: 'party', pos: { x: 0, y: 0 }, hp: 10, maxHp: 10, moved: false, acted: false, ...stats,
});

describe('odds', () => {
  test('hit is accuracy + Dex and Lck against Spd and Lck, kept within 0 to 100', () => {
    expect(hitChance(80, u({ dex: 4, lck: 2 }), u({ spd: 3, lck: 2 }))).toBe(81);
    expect(hitChance(80, u(), u({ spd: 99 }))).toBe(0);
    expect(hitChance(80, u({ dex: 99 }), u())).toBe(100);
  });
  test('crit is the base plus half Dex less Lck, never below 0', () => {
    expect(critChance(balance.hit.crit, u({ dex: 4 }), u({ lck: 2 }))).toBe(5);
    expect(critChance(0, u(), u({ lck: 5 }))).toBe(0);
    expect(critChance(balance.hit.crit, u({ dex: 300 }), u())).toBe(100);
  });
  test('the shown chance is what two averaged rolls really give', () => {
    expect(trueHit(0)).toBe(0);
    expect(trueHit(50)).toBe(0.505);
    expect(trueHit(90)).toBe(0.981);
    expect(trueHit(100)).toBe(1);
  });
});
