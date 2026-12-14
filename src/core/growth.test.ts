import { describe, expect, test } from 'vitest';
import { effectiveStats, newCharacter, toUnit } from './character';
import type { Character } from './character';
import { gainsOf, growthChance, growthNote, levelUp, snapshotOf } from './growth';
import type { Snapshot } from './growth';
import { classRankProgress, gainExp, levelOf } from './progress';
import { STAT_KEYS } from './types';

const attrs = (n: number) => ({ tubuh: n, tenaga: n, kelincahan: n, akal: n, nyali: n, bakat: n });
const butcher = (over: Partial<Character> = {}) => newCharacter('b', 'B', { classId: 'butcher', attrs: attrs(2), ...over });

describe('stats', () => {
  test('attributes and class make the starting stats', () => {
    expect(effectiveStats(butcher())).toMatchObject({ maxHp: 10, str: 4, mag: 2, dex: 2, spd: 1, lck: 2, def: 1, res: 1 });
    expect(effectiveStats(newCharacter('c', 'C', { attrs: attrs(2) }))).toMatchObject({ lck: 3, spd: 2 });
  });
  test('grown stats add on top, speed stays at 0 or more, and broken gains count as none', () => {
    expect(effectiveStats(butcher({ gains: { hp: 3, str: 2 } }))).toMatchObject({ maxHp: 13, str: 6 });
    expect(effectiveStats(butcher({ attrs: attrs(0) })).spd).toBe(0);
    for (const gains of ['x', null, { hp: -5, str: 'many' }]) {
      expect(effectiveStats(butcher({ gains: gains as never }))).toMatchObject({ maxHp: 10, str: 4 });
    }
  });
  test('Strength and Pushing Power no longer add flat damage', () => {
    expect(effectiveStats(newCharacter('c', 'C', { attrs: attrs(6), universal: { force: 2 } })).damage).toBe(0);
  });
  test('the unit carries the stats', () => {
    expect(toUnit(butcher(), { x: 0, y: 0 })).toMatchObject({ str: 4, mag: 2, dex: 2, spd: 1, lck: 2, def: 1, res: 1 });
  });
});

describe('growth chance', () => {
  test('attribute plus class, never above 100', () => {
    const ch = butcher({ attrs: { ...attrs(2), tenaga: 4 } });
    expect(growthChance(ch, 'str')).toBe(80);
    expect(growthChance({ ...ch, classId: 'baker' }, 'str')).toBe(60);
    expect(growthChance(butcher({ attrs: attrs(20) }), 'str')).toBe(100);
  });
  test('hp, def and res have their own bases', () => {
    const ch = butcher();
    expect([growthChance(ch, 'hp'), growthChance(ch, 'def'), growthChance(ch, 'res')]).toEqual([20, 30, 20]);
  });
  test('the universal tree adds to it', () => {
    expect(growthChance(butcher({ universal: { force: 2 } }), 'str')).toBe(growthChance(butcher(), 'str') + 20);
  });
});

describe('level up', () => {
  const grown = (seed: number, level = 2) => {
    const ch = butcher({ growthSeed: seed, attrs: attrs(0) });
    return { ch, up: levelUp(ch, level) };
  };
  test('the same seed, character and level roll the same', () => {
    for (let seed = 0; seed < 20; seed++) expect(grown(seed).up).toEqual(grown(seed).up);
    expect(new Set(Array.from({ length: 20 }, (_, s) => grown(s).up.join())).size).toBeGreaterThan(1);
  });
  test('hp always rises, and so does at least one other stat', () => {
    for (let seed = 0; seed < 200; seed++) {
      const { ch, up } = grown(seed);
      expect(gainsOf(ch).hp).toBeGreaterThanOrEqual(1);
      expect(up.some((k) => k !== 'hp')).toBe(true);
      for (const k of STAT_KEYS) expect(gainsOf(ch)[k] ?? 0).toBeGreaterThanOrEqual(up.includes(k) ? 1 : 0);
    }
  });
  test('adds to what was grown before', () => {
    const ch = butcher({ growthSeed: 1, gains: { hp: 4 } });
    levelUp(ch, 3);
    expect(gainsOf(ch).hp).toBeGreaterThanOrEqual(5);
  });
  test('EXP rolls once for every level passed', () => {
    const ch = butcher({ growthSeed: 7, exp: 50 });
    expect(gainExp(ch, 260)).toHaveLength(3);
    expect(levelOf(ch)).toBe(4);
    expect(gainExp(ch, 10)).toEqual([]);
    const other = butcher({ growthSeed: 7 });
    gainExp(other, 310);
    expect(other.gains).toEqual(ch.gains);
  });
});

describe('universal nodes by level', () => {
  const at = (level: number, universal: Record<string, number>) => effectiveStats(newCharacter('c', 'C', { exp: (level - 1) * 100, universal }));
  test('Light Feet adds Move from level 5', () => {
    expect(at(4, { agility: 1 }).move).toBe(at(4, {}).move);
    expect(at(5, { agility: 1 }).move).toBe(at(5, {}).move + 1);
  });
  test('Sharp Eyes and Nerves of Steel add theirs from level 4', () => {
    expect(at(3, { wit: 2, nerve: 2 })).toMatchObject({ throwBonus: 0, resist: 0 });
    expect(at(4, { wit: 2, nerve: 2 })).toMatchObject({ throwBonus: 2, resist: 2 });
  });
  test('the ids and level caps stay', async () => {
    const { UNIVERSAL } = await import('../data/universal');
    expect(['body', 'force', 'agility', 'wit', 'nerve', 'talent'].map((id) => UNIVERSAL[id].maxLevel)).toEqual([3, 2, 1, 2, 2, 1]);
  });
});

describe('growth note', () => {
  const before: Snapshot = { level: 4, classId: 'butcher', rank: 4, stats: { hp: 19, str: 6, mag: 1, dex: 2, spd: 1, lck: 2, def: 1, res: 1 }, mastery: ['heavy_swing'] };
  test('tells what rose and what was learned', () => {
    const after: Snapshot = { ...before, level: 5, rank: 5, stats: { ...before.stats, hp: 20, str: 7 }, mastery: ['heavy_swing', 'iron_gut'] };
    expect(growthNote('Jasper', before, after)).toBe('Jasper: Lv 4 → 5, HP 19 → 20, Str 6 → 7. Butcher Rank 5: learned Iron Gut.');
  });
  test('says nothing when nothing changed', () => {
    expect(growthNote('Jasper', before, structuredClone(before))).toBeNull();
  });
  test('a rank alone is worth a line', () => {
    expect(growthNote('Jasper', before, { ...before, rank: 5 })).toBe('Jasper: Butcher Rank 5.');
  });
  test('a snapshot reads level, rank, stats and mastery', () => {
    expect(snapshotOf(butcher({ exp: 100, classExp: { butcher: 70 } }))).toMatchObject({ level: 2, classId: 'butcher', rank: 3, stats: { hp: 10, str: 4 }, mastery: ['heavy_swing'] });
  });
});

describe('class rank progress', () => {
  const at = (n: number) => classRankProgress(butcher({ classExp: { butcher: n } }));
  test('counts toward the next rank, also past the listed ones', () => {
    expect(at(0)).toEqual({ done: 0, need: 30 });
    expect(at(75)).toEqual({ done: 5, need: 50 });
    expect(at(170)).toEqual({ done: 0, need: 60 });
    expect(at(245)).toEqual({ done: 15, need: 60 });
  });
});
