import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { ENEMIES } from '../data/enemies';
import { newCharacter, toUnit } from './character';
import type { Character } from './character';
import { createCombat } from './combat';
import { foeStats } from './foes';
import { parseMap } from './grid';
import { growthChance } from './growth';
import { doubles, hitChance, trueHit } from './odds';
import { STAT_KEYS } from './types';
import type { Unit } from './types';

const LEVELS = [1, 6, 12];
/** Basic attacks to take down each boss, in order of appearance: [kind, min, max]. */
const BOSS_HITS = [['boss', 8, 20], ['boss2', 10, 24], ['boss3', 11, 26], ['boss4', 13, 30]] as const;
const attrs = (n: number) => ({ tubuh: n, tenaga: n, kelincahan: n, akal: n, nyali: n, bakat: n });
const butcher = (over = {}) => newCharacter('b', 'B', { classId: 'butcher', attrs: { ...attrs(2), tenaga: 3, ...over } });
const civilian = (over = {}) => newCharacter('c', 'C', { attrs: { ...attrs(2), ...over } });

/** The expected character at `level`: each level adds its growth chances, without rolling. */
function partyAt(ch: Character, level: number): Unit {
  const n = level - 1;
  ch.exp = n * balance.exp.step;
  ch.gains = Object.fromEntries(STAT_KEYS.map((k) => [k, (n * ((k === 'hp' ? 100 : 0) + growthChance(ch, k))) / 100]));
  return toUnit(ch, { x: 0, y: 0 });
}

function foeAt(type: string, level: number): Unit {
  const d = ENEMIES[type];
  const stats = foeStats(d, level);
  return { id: type, side: 'enemy', ...stats, pos: { x: 1, y: 0 }, maxHp: stats.hp, moved: false, acted: false };
}

/** What the screen would show before a basic attack. */
const strike = (u: Unit, foe: Unit) =>
  createCombat(parseMap(Array(7).fill('.......')), [u, foe], [], { seed: 1 }).odds(u.id, 'attack', foe.pos)!;

describe.each(LEVELS)('level %i', (level) => {
  describe.each([['butcher', butcher], ['civilian', civilian]] as const)('%s', (_, make) => {
    test.each([['thug', 2, 6], ['brute', 4, 12]] as const)('hits to take down a %s', (type, min, max) => {
      const foe = foeAt(type, level);
      const hits = foe.hp / strike(partyAt(make(), level), foe).damage;
      expect(hits).toBeGreaterThanOrEqual(min);
      expect(hits).toBeLessThanOrEqual(max);
    });

    // Each boss is thicker than the one before; the last (boss4) is the thickest.
    test.each(BOSS_HITS)('basic attacks to take down %s', (type, min, max) => {
      const foe = foeAt(type, level);
      const hits = foe.hp / strike(partyAt(make(), level), foe).damage;
      expect(hits).toBeGreaterThanOrEqual(min);
      expect(hits).toBeLessThanOrEqual(max);
    });

    test.each([['thug', 1.5, 4], ['brute', 1, 3]] as const)('%s hits to fell them', (type, min, max) => {
      const u = partyAt(make(), level);
      const hits = u.hp / (foeAt(type, level).str! - u.def!);
      expect(hits).toBeGreaterThanOrEqual(min);
      expect(hits).toBeLessThanOrEqual(max);
    });

    test.each(['thug', 'brute'])('hit chances against a %s', (type) => {
      const u = partyAt(make(), level);
      const foe = foeAt(type, level);
      const party = strike(u, foe).hit;
      expect(party).toBeGreaterThanOrEqual(80);
      expect(party).toBeLessThanOrEqual(97);
      const enemy = trueHit(hitChance(balance.hit.enemy, foe, u)) * 100;
      expect(enemy).toBeGreaterThanOrEqual(75);
      expect(enemy).toBeLessThanOrEqual(90);
    });
  });

  test('a rat strikes twice against a slow Butcher', () => {
    expect(doubles(foeAt('rat', level), partyAt(butcher({ kelincahan: 2 }), level))).toBe(true);
  });
});

test('a quick Civilian strikes a thug twice by level 6', () => {
  expect(doubles(partyAt(civilian({ kelincahan: 4 }), 6), foeAt('thug', 6))).toBe(true);
});
