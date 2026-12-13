import { describe, expect, test } from 'vitest';
import { CLASSES, SKILLS } from '../data/classes';
import { balance } from '../data/balance';
import { formsOfClass } from './forms';
import { effectiveStats, newCharacter } from './character';
import { activeSkills, awardClassPoint, canEvolve, changeClass, defaultClassFor, displayClassName, evolveClass, inheritSkill, learnSkill, liveUnlockUpdates, recordEvent, recordSkillUse, skillState, unlockProgress } from './classes';

const pts = (ch: ReturnType<typeof newCharacter>, n: number) => { ch.classPoints += n; };

describe('class data', () => {
  test('twelve classes with the spec unlock rules and default mechanical classes', () => {
    expect(Object.keys(CLASSES).sort()).toEqual(['android', 'apothecary', 'baker', 'butcher', 'civilian', 'courier', 'fisherman', 'janitor', 'juggernaut', 'mech', 'plumber', 'smith']);
    expect(CLASSES.fisherman.unlock).toEqual({ event: 'attack_beside_water', count: 3 });
    expect(CLASSES.janitor.unlock).toEqual({ event: 'turn_on_dirty', count: 3 });
    expect(CLASSES.butcher.unlock).toEqual({ event: 'final_blow', count: 3 });
    expect(CLASSES.plumber.unlock).toEqual({ event: 'use_well', count: 2 });
    expect(CLASSES.baker.unlock).toEqual({ event: 'end_turn_beside_ally', count: 3 });
    expect(CLASSES.apothecary.unlock).toEqual({ event: 'suffer_status', count: 2 });
    expect(CLASSES.smith.unlock).toEqual({ event: 'throw_prop', count: 2 });
    expect(CLASSES.courier.unlock).toEqual({ event: 'high_ground_hit', count: 2 });
    expect(defaultClassFor('android')).toBe('android');
    expect(defaultClassFor('mech')).toBe('mech');
    expect(defaultClassFor('big_mech_suit')).toBe('juggernaut');
    expect(defaultClassFor('sally')).toBe('civilian');
    expect(defaultClassFor(undefined)).toBe('civilian');
  });
  test.each(Object.values(CLASSES))('$id tree: three exclusive branches two deep, a side line, one ultimate, valid prerequisites', (c) => {
    expect(c.skills.length).toBeGreaterThanOrEqual(11);
    expect(c.skills.length).toBeLessThanOrEqual(12);
    expect(c.skills.filter((s) => s.ultimate)).toHaveLength(1);
    const needed = new Set(c.skills.flatMap((s) => [...(s.requires ?? []), ...(s.requiresAny ?? [])]));
    const ends: string[] = [];
    for (const branch of ['a', 'b', 'c']) {
      const [first, second, ...more] = c.skills.filter((s) => s.branch === branch);
      expect(more).toHaveLength(0);
      expect(second.requires).toEqual([first.id]);
      ends.push(second.id);
    }
    // every branch leads to the ultimate
    expect([...c.skills.find((s) => s.ultimate)!.requiresAny!].sort()).toEqual(ends.sort());
    // two passives off the main line, which the rest of the tree never needs
    const side = c.skills.filter((s) => s.side);
    expect(side).toHaveLength(2);
    expect(side.every((s) => s.effect.kind === 'passive')).toBe(true);
    expect(side[1].requires).toEqual([side[0].id]);
    expect(needed.has(side[1].id)).toBe(false);
    expect(c.skills.some((s) => s.start)).toBe(true);
    expect(c.weakness).not.toBe('');
    expect(c.role).not.toBe('');
    expect(c.unlockHint).not.toBe('');
    // one evolution, or forms to choose between
    if (c.evolution) expect(SKILLS[c.evolution.skill.id]).toBe(c.evolution.skill);
    else expect(formsOfClass(c.id).filter((f) => !f.from.length)).toHaveLength(2);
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
  test('unlockProgress tracks throw_prop for smith and high_ground_hit for courier', () => {
    const ch = newCharacter('c1', 'Sally');
    expect(unlockProgress(ch, 'smith')).toEqual({ done: 0, need: 2, unlocked: false });
    expect(recordEvent(ch, 'throw_prop')).toEqual([]);
    expect(unlockProgress(ch, 'smith')).toEqual({ done: 1, need: 2, unlocked: false });
    expect(recordEvent(ch, 'throw_prop')).toEqual(['smith']);
    expect(unlockProgress(ch, 'smith')).toEqual({ done: 2, need: 2, unlocked: true });

    expect(unlockProgress(ch, 'courier')).toEqual({ done: 0, need: 2, unlocked: false });
    recordEvent(ch, 'high_ground_hit');
    expect(recordEvent(ch, 'high_ground_hit')).toEqual(['courier']);
    expect(unlockProgress(ch, 'courier')).toEqual({ done: 2, need: 2, unlocked: true });
  });
  test('liveUnlockUpdates tracks incremental progress and justUnlocked during combat without mutating character', () => {
    const ch = newCharacter('c1', 'Sally');
    const events: { unitId: string; event: string }[] = [{ unitId: ch.id, event: 'throw_prop' }];
    expect(liveUnlockUpdates(ch, events, 0)).toEqual([{ classId: 'smith', done: 1, need: 2, justUnlocked: false }]);
    events.push({ unitId: ch.id, event: 'throw_prop' });
    expect(liveUnlockUpdates(ch, events, 1)).toEqual([{ classId: 'smith', done: 2, need: 2, justUnlocked: true }]);
    events.push({ unitId: ch.id, event: 'throw_prop' });
    expect(liveUnlockUpdates(ch, events, 2)).toEqual([]);
    expect(ch.events.throw_prop).toBeUndefined();
    expect(ch.discovered).toEqual(['civilian']);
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
    expect(learnSkill(ch, 'mob_rage').ok).toBe(false); // the branch is not finished
    expect(learnSkill(ch, 'roundhouse').ok).toBe(true);
    expect(learnSkill(ch, 'mob_rage').ok).toBe(true); // ultimate at the end of a branch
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
    expect(skillState(ch, 'scrap_swing')).toBe('closed');
    expect(skillState(ch, 'roundhouse')).toBe('ready');
    expect(skillState(ch, 'mob_rage')).toBe('locked');
  });
  test('skills of another class are locked', () => {
    expect(skillState(civilian(), 'cleave')).toBe('locked');
  });
});

describe('points', () => {
  test('a win is worth enough to finish a branch within a run', () => {
    const ch = newCharacter('a', 'A');
    awardClassPoint(ch);
    expect(ch.classPoints).toBe(balance.classPointsPerWin);
    expect(balance.classPointsPerWin).toBe(2);
  });
});

describe('default classes & evolution', () => {
  test('android, mech, and big_mech_suit start in their own classes instead of civilian', () => {
    const a = newCharacter('a1', 'Unit-7', { sprite: 'android' });
    expect(a.classId).toBe('android');
    expect(a.discovered).toEqual(['android']);
    expect(a.learned).toEqual(['pulse_jab']);

    const m = newCharacter('m1', 'Bolt', { sprite: 'mech' });
    expect(m.classId).toBe('mech');
    expect(m.discovered).toEqual(['mech']);
    expect(m.learned).toEqual(['pincer_clamp']);

    const j = newCharacter('j1', 'Titan', { sprite: 'big_mech_suit' });
    expect(j.classId).toBe('juggernaut');
    expect(j.discovered).toEqual(['juggernaut']);
    expect(j.learned).toEqual(['titan_slam']);
  });

  test('evolving requires ultimate + evolveCost points, boosts stats & adds apex skill, and resets on class change', () => {
    const ch = newCharacter('a1', 'Unit-7', { sprite: 'android' });
    expect(displayClassName(ch)).toBe('Android');
    expect(canEvolve(ch).ok).toBe(false);

    pts(ch, 4 + balance.evolveCost);
    ['arc_bolt', 'taser_dart', 'emp_surge', 'overclock_beam'].forEach((id) => expect(learnSkill(ch, id).ok).toBe(true));

    // remove points below cost to test guard
    const savedPts = ch.classPoints;
    ch.classPoints = balance.evolveCost - 1;
    expect(canEvolve(ch).ok).toBe(false);
    expect(evolveClass(ch).ok).toBe(false);

    ch.classPoints = savedPts;
    const beforeHp = effectiveStats(ch).maxHp;
    expect(canEvolve(ch).ok).toBe(true);
    expect(evolveClass(ch).ok).toBe(true);
    expect(ch.classPoints).toBe(savedPts - balance.evolveCost);
    expect(ch.evolvedClass).toBe('android');
    expect(displayClassName(ch)).toBe(CLASSES.android.evolution!.name);
    expect(ch.learned).toContain(CLASSES.android.evolution!.skill.id);
    expect(activeSkills(ch)).toContain(CLASSES.android.evolution!.skill.id);
    expect(effectiveStats(ch).maxHp).toBe(beforeHp + (CLASSES.android.evolution!.mods.maxHp ?? 0));
    expect(canEvolve(ch).ok).toBe(false);

    ch.discovered.push('smith');
    changeClass(ch, 'smith');
    expect(ch.evolvedClass).toBeNull();
    expect(displayClassName(ch)).toBe('Smith');
  });
});
