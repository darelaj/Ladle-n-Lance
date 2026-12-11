import { describe, expect, test } from 'vitest';
import { CLASSES, SKILLS } from '../data/classes';
import { balance } from '../data/balance';
import { newCharacter } from './character';
import { activeSkills, awardClassPoint, changeClass, inheritSkill, learnSkill, recordEvent, recordSkillUse, skillState } from './classes';

const pts = (ch: ReturnType<typeof newCharacter>, n: number) => { for (let i = 0; i < n; i++) awardClassPoint(ch); };

describe('class data', () => {
  test('five version-1 classes with the spec unlock rules', () => {
    expect(Object.keys(CLASSES).sort()).toEqual(['butcher', 'civilian', 'fisherman', 'janitor', 'plumber']);
    expect(CLASSES.fisherman.unlock).toEqual({ event: 'attack_beside_water', count: 3 });
    expect(CLASSES.janitor.unlock).toEqual({ event: 'turn_on_dirty', count: 3 });
    expect(CLASSES.butcher.unlock).toEqual({ event: 'final_blow', count: 3 });
    expect(CLASSES.plumber.unlock).toEqual({ event: 'use_well', count: 2 });
  });
  test.each(Object.values(CLASSES))('$id tree: three exclusive branches, a side passive, one ultimate, valid prerequisites', (c) => {
    expect(c.skills.length).toBeGreaterThanOrEqual(7);
    expect(c.skills.length).toBeLessThanOrEqual(8);
    expect(c.skills.filter((s) => s.ultimate)).toHaveLength(1);
    expect(c.skills.filter((s) => s.branch === 'a').length).toBeGreaterThan(0);
    expect(c.skills.filter((s) => s.branch === 'b').length).toBeGreaterThan(0);
    expect(c.skills.filter((s) => s.branch === 'c').length).toBeGreaterThan(0);
    // every branch leads to the ultimate
    const ultimate = c.skills.find((s) => s.ultimate)!;
    expect([...ultimate.requiresAny!].sort()).toEqual(c.skills.filter((s) => s.branch).map((s) => s.id).sort());
    // one extra passive off the main line, which no other skill needs
    const needed = new Set(c.skills.flatMap((s) => [...(s.requires ?? []), ...(s.requiresAny ?? [])]));
    const side = c.skills.filter((s) => s.effect.kind === 'passive' && !needed.has(s.id));
    expect(side).toHaveLength(1);
    expect(c.skills.some((s) => s.start)).toBe(true);
    expect(c.weakness).not.toBe('');
    const ids = new Set(c.skills.map((s) => s.id));
    for (const s of c.skills) {
      [...(s.requires ?? []), ...(s.requiresAny ?? [])].forEach((r) => expect(ids.has(r)).toBe(true));
      expect(SKILLS[s.id]).toBe(s);
    }
  });
});

describe('discovery', () => {
  test('three attacks beside water find the fisherman, once', () => {
    const ch = newCharacter('c1', 'Sally');
    expect(recordEvent(ch, 'attack_beside_water')).toEqual([]);
    expect(recordEvent(ch, 'attack_beside_water')).toEqual([]);
    expect(recordEvent(ch, 'attack_beside_water')).toEqual(['fisherman']);
    expect(recordEvent(ch, 'attack_beside_water')).toEqual([]);
    expect(ch.discovered).toContain('fisherman');
  });
  test('two well uses find the plumber; unrelated events do nothing', () => {
    const ch = newCharacter('c1', 'Sally');
    expect(recordEvent(ch, 'nothing')).toEqual([]);
    recordEvent(ch, 'use_well');
    expect(recordEvent(ch, 'use_well')).toEqual(['plumber']);
  });
  test('civilian is known from the start', () => {
    expect(newCharacter('c1', 'Sally').discovered).toEqual(['civilian']);
  });
});

describe('changeClass', () => {
  test('resets learned skills and points, keeps the inherited slot, needs a discovered class', () => {
    const ch = newCharacter('c1', 'Sally');
    pts(ch, 2);
    expect(learnSkill(ch, 'grit').ok).toBe(true);
    expect(() => changeClass(ch, 'fisherman')).toThrow();
    recordEvent(ch, 'attack_beside_water'); recordEvent(ch, 'attack_beside_water'); recordEvent(ch, 'attack_beside_water');
    changeClass(ch, 'fisherman');
    expect(ch.classId).toBe('fisherman');
    expect(ch.learned).toEqual(CLASSES.fisherman.skills.filter((s) => s.start).map((s) => s.id));
    expect(ch.classPoints).toBe(0);
  });
});

describe('learnSkill', () => {
  test('one point per skill, prerequisites and the fork are enforced', () => {
    const ch = newCharacter('c1', 'Sally');
    expect(learnSkill(ch, 'grit').ok).toBe(false); // no points
    pts(ch, 1);
    expect(learnSkill(ch, 'kick').ok).toBe(false); // needs grit
    expect(learnSkill(ch, 'grit').ok).toBe(true);
    expect(ch.classPoints).toBe(0);
    expect(learnSkill(ch, 'kick').ok).toBe(false); // no points left
    pts(ch, 5);
    expect(learnSkill(ch, 'kick').ok).toBe(true);
    expect(learnSkill(ch, 'improvise').ok).toBe(false); // other branch
    expect(learnSkill(ch, 'kick').ok).toBe(false); // already learned
    expect(learnSkill(ch, 'strike').ok).toBe(false); // start skill, already known
    expect(learnSkill(ch, 'hook').ok).toBe(false); // other class
    expect(learnSkill(ch, 'nope').ok).toBe(false);
    expect(learnSkill(ch, 'mob_rage').ok).toBe(true); // ultimate after one branch skill
  });
  test('ultimate needs a branch skill first', () => {
    const ch = newCharacter('c1', 'Sally');
    pts(ch, 5);
    learnSkill(ch, 'grit');
    expect(learnSkill(ch, 'mob_rage').ok).toBe(false);
  });
});

describe('inheritSkill', () => {
  const ready = () => {
    const ch = newCharacter('c1', 'Sally');
    pts(ch, 5);
    ['grit', 'kick', 'mob_rage'].forEach((s) => learnSkill(ch, s));
    return ch;
  };
  test('needs 5 uses, rejects ultimates, unknown skills and a filled slot', () => {
    const ch = ready();
    expect(inheritSkill(ch, 'kick').ok).toBe(false); // not used yet
    for (let i = 0; i < balance.inheritUses; i++) { recordSkillUse(ch, 'kick'); recordSkillUse(ch, 'mob_rage'); }
    expect(inheritSkill(ch, 'mob_rage').ok).toBe(false); // ultimate
    expect(inheritSkill(ch, 'hook').ok).toBe(false); // not learned
    expect(inheritSkill(ch, 'kick').ok).toBe(true);
    for (let i = 0; i < balance.inheritUses; i++) recordSkillUse(ch, 'strike');
    expect(inheritSkill(ch, 'strike').ok).toBe(false); // slot full
  });
  test('survives a class change and becomes an active skill', () => {
    const ch = ready();
    for (let i = 0; i < balance.inheritUses; i++) recordSkillUse(ch, 'kick');
    inheritSkill(ch, 'kick');
    ch.discovered.push('fisherman');
    changeClass(ch, 'fisherman');
    expect(ch.inherited).toBe('kick');
    expect(activeSkills(ch)).toContain('kick');
    expect(activeSkills(ch)).toContain('hook');
  });
  test('passive skills are not actions', () => {
    const ch = ready();
    expect(activeSkills(ch)).not.toContain('grit');
  });
});

describe('skill states', () => {
  const civilian = () => newCharacter('a', 'A');

  test('learned, ready and locked follow the tree and the points', () => {
    const ch = civilian();
    expect(skillState(ch, 'strike')).toBe('learned');
    expect(skillState(ch, 'grit')).toBe('open'); // reachable, no point
    ch.classPoints = 1;
    expect(skillState(ch, 'grit')).toBe('ready');
    expect(skillState(ch, 'kick')).toBe('locked');
  });
  test('taking one branch closes the other', () => {
    const ch = civilian();
    ch.classPoints = 3;
    learnSkill(ch, 'grit');
    learnSkill(ch, 'kick');
    expect(skillState(ch, 'improvise')).toBe('closed');
    expect(skillState(ch, 'mob_rage')).toBe('ready');
  });
  test('skills of another class are locked', () => {
    expect(skillState(civilian(), 'cleave')).toBe('locked');
  });
});
