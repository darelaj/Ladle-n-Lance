import { describe, expect, test } from 'vitest';
import { BRANCHES, HIDDEN, PERSONALS } from '../data/trees';
import { UNIVERSAL } from '../data/universal';
import { newCharacter } from './character';
import type { Character } from './character';
import { fingerprint, rollTree } from './treegen';
import { universalTree } from './universal';

const mk = (i: number, over: Partial<Character> = {}) => newCharacter(`c${i}`, 'C', { trait: 'brave', ...over });

/** Every combination rollTree can hand out: personal x 3 of the branches x hidden. */
function allFingerprints(): string[] {
  const keys = Object.keys(BRANCHES);
  const out: string[] = [];
  for (const personal of Object.keys(PERSONALS))
    for (let a = 0; a < keys.length; a++)
      for (let b = a + 1; b < keys.length; b++)
        for (let c = b + 1; c < keys.length; c++)
          for (const hidden of HIDDEN) out.push(fingerprint({ personal, branches: [keys[a], keys[b], keys[c]], hidden }));
  return out;
}

const branchCount = (attrs: Partial<Character['attrs']>) => {
  const base = { tubuh: 1, tenaga: 1, kelincahan: 1, akal: 1, nyali: 1, bakat: 1 };
  let n = 0;
  for (let s = 1; s <= 500; s++) {
    const t = rollTree(newCharacter(`x${s}`, 'X', { attrs: { ...base, ...attrs } }), s, new Set(), []);
    if (t.branches.includes('brawler')) n++;
  }
  return n;
};

describe('skill tree rolls', () => {
  test('same input, same tree', () => {
    expect(rollTree(mk(1), 7, new Set(), [])).toEqual(rollTree(mk(1), 7, new Set(), []));
  });

  test('never repeats a fingerprint', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 2000; i++) seen.add(fingerprint(rollTree(mk(i), 1, seen, [])));
    expect(seen.size).toBe(2000);
  });

  test('finds the last free combination when every other one is taken', () => {
    const all = allFingerprints();
    expect(all).toHaveLength(30 * 20 * HIDDEN.length);
    const last = all.pop()!;
    expect(fingerprint(rollTree(mk(1), 1, new Set(all), []))).toBe(last);
  });

  test('throws when every combination is taken', () => {
    expect(() => rollTree(mk(1), 1, new Set(allFingerprints()), [])).toThrow();
  });

  test('crew members do not share when or what', () => {
    const crew: Character[] = [];
    for (let i = 0; i < 3; i++) {
      const ch = mk(i);
      ch.tree = rollTree(ch, 1, new Set(), crew);
      crew.push(ch);
    }
    const skills = crew.map((c) => PERSONALS[c.tree!.personal]);
    expect(new Set(skills.map((s) => s.when)).size).toBe(3);
    expect(new Set(skills.map((s) => s.what)).size).toBe(3);
  });

  test('branches follow attribute', () => {
    const strong = branchCount({ tenaga: 8 });
    const witty = branchCount({ akal: 8 });
    expect(strong).toBeGreaterThan(witty * 1.5);
  });

  test('every branch is a chain ending in a keystone', () => {
    for (const b of Object.values(BRANCHES)) {
      expect(UNIVERSAL[b.nodes[0]].requires).toBeUndefined();
      expect(UNIVERSAL[b.nodes[1]].requires).toEqual([b.nodes[0]]);
      expect(UNIVERSAL[b.nodes[2]]).toMatchObject({ requires: [b.nodes[1]], keystone: true });
    }
  });

  test('the new nodes are not in anyone\'s tree yet', () => {
    const ids = universalTree(mk(1)).map((n) => n.id);
    for (const b of Object.values(BRANCHES)) expect(ids).not.toContain(b.nodes[0]);
    for (const h of HIDDEN) expect(ids).not.toContain(h);
  });
});
