import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { newCharacter } from './character';
import { newMeta } from './meta';
import { awardFight, charGain, classRank, levelOf } from './progress';
import { load } from './save';

const ch = (over: object = {}) => newCharacter('a', 'A', over);

describe('levels and ranks from the saved totals', () => {
  test('a level every 100 EXP', () => {
    expect([undefined, 99, 100, 300].map((exp) => levelOf(ch({ exp })))).toEqual([1, 1, 2, 4]);
  });
  test('class ranks at 30, 70, 120, 170, then every 60', () => {
    const rank = (n: number) => classRank(ch({ classExp: { civilian: n } }), 'civilian');
    expect([29, 30, 70, 120, 170, 229, 230].map(rank)).toEqual([1, 2, 3, 4, 5, 5, 6]);
    expect(classRank(ch({ classId: 'butcher', classExp: { butcher: 30 } }))).toBe(2);
  });
  test('broken values count as nothing', () => {
    expect([ch({ exp: 'x' }), ch({ exp: -500 }), ch({ classExp: 'x' }), ch({ classExp: null })].map((c) => [levelOf(c), classRank(c)])).toEqual(Array(4).fill([1, 1]));
    const meta = newMeta(1);
    meta.runs = 7;
    meta.roster[0].exp = 'x' as never;
    const back = load(JSON.stringify(meta));
    expect(back.runs).toBe(7);
    expect(levelOf(back.roster[0])).toBe(1);
  });
});

test('character EXP catches up with the enemy level, within limits', () => {
  expect(charGain(80, 2, 4)).toBe(104);
  expect(charGain(80, 6, 1)).toBe(40);
  expect(charGain(80, 1, 8)).toBe(128);
});

test('a node with classExp adds to class EXP', () => {
  const gained = (over: object) => {
    const c = ch(over);
    awardFight(c, 1, { takedowns: 0, skillUses: 4 });
    return c.classExp?.[c.classId] ?? 0;
  };
  const earned = balance.classExp.fight + balance.classExp.use * Math.min(balance.classExp.useCap, 4);
  expect(gained({})).toBe(earned);
  expect(gained({ tree: { personal: 'takedown.mend', branches: ['tinker', 'guard', 'fisher'], hidden: 'h_iron_liver' }, universal: { tinker_1: 1 } })).toBe(Math.floor((earned * 115) / 100));
});

test('awardFight scales character EXP by expPct when leader is sniped', () => {
  const full = ch();
  const sniped = ch();
  awardFight(full, 1, { takedowns: 1, skillUses: 0 });
  awardFight(sniped, 1, { takedowns: 1, skillUses: 0 }, balance.exp.leaderSnipePct);
  const expected = charGain(Math.floor(((balance.exp.fight + balance.exp.takedown) * balance.exp.leaderSnipePct) / 100), 1, 1);
  expect(sniped.exp).toBe(expected);
  expect(sniped.exp!).toBeLessThan(full.exp!);
});
