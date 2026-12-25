import { describe, expect, test } from 'vitest';
import { bondPairs } from '../core/bonds';
import type { BondRank } from '../core/bonds';
import { ABILITIES, CLOSING, TALK, talkLines } from './bonds';
import { TRAITS } from './traits';

const RANKS: BondRank[] = ['C', 'B', 'A'];

describe('campfire talks', () => {
  test('every trait has something to say at every rank, and nobody repeats a line', () => {
    expect(Object.keys(TALK).sort()).toEqual(Object.keys(TRAITS).sort());
    const lines = [...Object.values(TALK).flatMap((t) => RANKS.flatMap((r) => [t[r].open, t[r].reply])), ...RANKS.map((r) => CLOSING[r])];
    expect(lines).toHaveLength(45);
    expect(new Set(lines).size).toBe(45);
    for (const line of lines) {
      expect(line.length, line).toBeGreaterThan(0);
      expect(line.length, line).toBeLessThanOrEqual(90);
    }
  });

  test('the first speaks, the second answers, the fire closes', () => {
    expect(talkLines('lazy', 'glutton', 'C')).toEqual([TALK.lazy.C.open, TALK.glutton.C.reply, CLOSING.C]);
    expect(talkLines('nobody knows', 'lazy', 'A')).toEqual([TALK.brave.A.open, TALK.lazy.A.reply, CLOSING.A]);
  });

  test('an opener is never a question, so any reply fits', () => {
    for (const t of Object.values(TALK)) for (const r of RANKS) expect(t[r].open).not.toContain('?');
  });

  test('each ability has a name and a text', () => {
    expect(Object.values(ABILITIES).map((a) => a.name)).toEqual(['Trade Places', 'On Your Feet', 'After You']);
  });
});

describe('the list of pairs', () => {
  test('ready pairs first, then the most points', () => {
    const bonds = { 'a|b': { points: 9, rank: 'C' as const }, 'a|c': { points: 8 }, 'b|c': { points: 12, rank: 'C' as const } };
    expect(bondPairs(['a', 'b', 'c'], bonds).map((p) => [p.a, p.b, p.ready])).toEqual([['a', 'c', 'C'], ['b', 'c', null], ['a', 'b', null]]);
    expect(bondPairs(['a'], bonds)).toEqual([]);
  });

  test('a pair knows how far it is to the next rank', () => {
    const at = (bond: { points: number; rank?: BondRank }) => bondPairs(['a', 'b'], { 'a|b': bond })[0].steps;
    expect(at({ points: 0 })).toBe(0);
    expect(at({ points: 7 })).toBe(4);
    expect(at({ points: 8 })).toBe(5);
    expect(at({ points: 8, rank: 'C' })).toBe(0);
    expect(at({ points: 16, rank: 'C' })).toBe(2);
    expect(at({ points: 50, rank: 'A' })).toBe(5);
  });
});
