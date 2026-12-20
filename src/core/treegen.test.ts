import { describe, expect, test } from 'vitest';
import combatSrc from './combat.ts?raw';
import skillSrc from './skillfx.ts?raw';
import { BRANCHES, HIDDEN, PERSONALS } from '../data/trees';
import { UNIVERSAL } from '../data/universal';
import { newCharacter } from './character';
import type { Character } from './character';
import { recordCombatWin, newMeta } from './meta';
import { startRun } from './run';
import { fingerprint, rollTree } from './treegen';
import { isRevealed, universalTree } from './universal';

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
    // C(15, 3) = 455 branch trios
    expect(all).toHaveLength(Object.keys(PERSONALS).length * 455 * HIDDEN.length);
    const last = all.pop()!;
    expect(fingerprint(rollTree(mk(1), 1, new Set(all), []))).toBe(last);
  });

  test('throws when every combination is taken', () => {
    expect(() => rollTree(mk(1), 1, new Set(allFingerprints()), [])).toThrow();
  });

  test('10,000 characters, 10,000 different trees', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 10_000; i++) seen.add(fingerprint(rollTree(newCharacter(`c${i}`, 'C', { trait: 'brave' }), 1, seen, [])));
    expect(seen.size).toBe(10_000);
  }, 60_000);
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

describe('the 15 branches and 30 hidden nodes', () => {
  test('15 branches, each a chain of three nodes ending in a keystone', () => {
    expect(Object.keys(BRANCHES)).toHaveLength(15);
    for (const b of Object.values(BRANCHES)) {
      expect(UNIVERSAL[b.nodes[0]]).toBeDefined();
      expect(UNIVERSAL[b.nodes[1]].requires).toEqual([b.nodes[0]]);
      expect(UNIVERSAL[b.nodes[2]]).toMatchObject({ keystone: true, requires: [b.nodes[1]] });
    }
  });

  test('30 hidden nodes, each with a reveal and a clue; every event it waits for is emitted by combat', () => {
    expect(HIDDEN).toHaveLength(30);
    const emitted = new Set([...`${combatSrc}\n${skillSrc}`.matchAll(/emit\([^,]+, '(\w+)'/g)].map((m) => m[1]));
    for (const id of HIDDEN) {
      const n = UNIVERSAL[id];
      expect(n.reveal, id).toBeDefined();
      expect(n.clue, id).toBeTruthy();
      if (n.reveal && 'event' in n.reveal) expect([id, emitted.has(n.reveal.event)]).toEqual([id, true]);
    }
  });

  test('a hidden node is not revealed to a fresh character', () => {
    const fresh = newCharacter('f', 'F', {});
    for (const id of HIDDEN) expect(isRevealed(fresh, UNIVERSAL[id]), id).toBe(false);
  });

  test('every deed of a fight lands in the character record, won or lost, so its hidden node can open', () => {
    for (const outcome of ['won', 'lost'] as const) {
      const run = startRun(newMeta(3).roster, 3);
      run.index = run.nodes.findIndex((n) => n.kind === 'combat');
      (run as unknown as { ways: number[] }).ways = [];
      expect(run.startCombat().ok).toBe(true);
      const c = run.combat!;
      const party = c.units.filter((u) => u.side === 'party');
      for (const event of ['takedown', 'skill_used', 'maimed', 'use_well']) c.emit(party[0].id, event, event === 'skill_used' ? 'strike' : undefined);
      if (outcome === 'won') c.units.filter((u) => u.side === 'enemy').forEach((u) => (u.hp = 0));
      else party.forEach((u) => (u.hp = 0));
      run.finishCombat(outcome);
      const ch = run.roster.find((x) => x.id === party[0].id)!;
      expect([outcome, ch.events.takedown, ch.events.skill_used, ch.events.maimed, ch.events.use_well]).toEqual([outcome, 1, 1, 1, 1]);
    }
  });

  test('mastering a class opens the hidden node that waits for it', () => {
    const ch = newCharacter('m', 'M', { classId: 'civilian' });
    const quiet = UNIVERSAL.h_quiet_mind;
    expect(isRevealed(ch, quiet)).toBe(false);
    ch.classWins = { civilian: 50 };
    recordCombatWin(newMeta(1), ch);
    expect(ch.mastered).toContain('civilian');
    expect(isRevealed(ch, quiet)).toBe(true);
  });

  test('Iron Warden: Status Guard +2 and Move -1 as a keystone', () => {
    expect(UNIVERSAL.warden_3).toMatchObject({ keystone: true, perLevel: { resist: 2, move: -1 } });
  });
});
