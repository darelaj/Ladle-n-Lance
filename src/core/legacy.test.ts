import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { CLASSES, SKILLS } from '../data/classes';
import { GEAR } from '../data/gear';
import { newCharacter, toUnit } from './character';
import type { Character } from './character';
import { activeSkills, changeClass, inheritSkill, legacyNeeds, loadout } from './classes';
import { newMeta } from './meta';
import { startRun } from './run';
import { load } from './save';
import { spendUniversalPoint } from './universal';

const flat = { tubuh: 2, tenaga: 2, kelincahan: 2, akal: 2, nyali: 2, bakat: 2 };
const min = balance.legacyAttr;
const { skill, tag, attr } = CLASSES.butcher.legacy; // Heavy Swing, for heavy classes
/** Has mastered Butcher and is now a smith, which is heavy too. */
const heir = (over: Partial<Character> = {}) => newCharacter('h', 'H', {
  classId: 'smith', discovered: ['civilian', 'butcher', 'smith', 'apothecary'], mastered: ['butcher'], attrs: { ...flat, [attr]: min }, ...over,
});
const unmet = (ch: Character) => legacyNeeds(ch, skill).filter((n) => !n.met).length;

describe('legacy skills', () => {
  test('every class has one: an action of its own that is no ultimate, and some other class can take it', () => {
    const all = Object.values(CLASSES);
    for (const c of all) {
      const s = c.skills.find((x) => x.id === c.legacy.skill);
      expect(s, c.id).toBeDefined();
      expect(s!.ultimate, c.id).toBeFalsy();
      expect(s!.effect.kind, c.id).not.toBe('passive');
      expect(all.filter((o) => o.id !== c.id && o.tags.includes(c.legacy.tag)).length, c.id).toBeGreaterThanOrEqual(2);
      expect(c.tags, c.id).toContain(c.legacy.tag);
    }
    expect(new Set(all.map((c) => c.legacy.skill)).size).toBe(all.length);
  });
  test('opened by mastering the class it comes from', () => {
    expect(inheritSkill(heir({ mastered: [] }), skill).ok).toBe(false);
    const ch = heir();
    expect(inheritSkill(ch, skill).ok).toBe(true);
    expect(loadout(ch).inherited).toEqual([skill]);
    expect(toUnit(ch, { x: 0, y: 0 }).skills).toEqual(['forge_bash', skill]);
  });
  test('no other skill can be passed on, however often it was used', () => {
    const ch = heir({ skillUses: { cleave: 99 } });
    expect(inheritSkill(ch, 'cleave').ok).toBe(false);
    expect(inheritSkill(ch, 'finale').ok).toBe(false);
    expect(inheritSkill(ch, 'nope').ok).toBe(false);
  });
  test('not for its own class, nor for a class without the tag', () => {
    expect(CLASSES.apothecary.tags).not.toContain(tag);
    expect(inheritSkill(heir({ classId: 'apothecary', learned: ['bitter_vial'] }), skill).ok).toBe(false);
    expect(inheritSkill(heir({ classId: 'butcher', learned: ['cleave'] }), skill).ok).toBe(false);
  });
  test('needs the attribute itself; gear does not stand in for it', () => {
    const ch = heir({ attrs: flat });
    expect(unmet(ch)).toBe(1);
    for (const g of Object.values(GEAR)) {
      ch.gear = { [g.slot]: g.id };
      expect(inheritSkill(ch, skill).ok, g.id).toBe(false);
    }
  });
  test('another one takes the place of the first', () => {
    const ch = heir({ mastered: ['butcher', 'courier'], attrs: { ...flat, tenaga: 4, kelincahan: 4 } });
    inheritSkill(ch, skill);
    expect(inheritSkill(ch, CLASSES.courier.legacy.skill).ok).toBe(true);
    expect(loadout(ch).inherited).toEqual([CLASSES.courier.legacy.skill]);
  });
  test('sleeps in a class it does not suit and wakes up again after', () => {
    const ch = heir();
    inheritSkill(ch, skill);
    changeClass(ch, 'apothecary');
    expect(ch.inherited).toBe(skill);
    expect(activeSkills(ch)).toEqual(['bitter_vial']);
    changeClass(ch, 'smith');
    expect(activeSkills(ch)).toContain(skill);
  });
});

describe('universal nodes', () => {
  test('one lends a tag, another lowers the attribute asked for', () => {
    const ch = heir({ classId: 'apothecary', learned: ['bitter_vial'], attrs: { ...flat, [attr]: min - 1 }, universalPoints: 9 });
    expect(unmet(ch)).toBe(2);
    ['force', 'strong_back'].forEach((id) => expect(spendUniversalPoint(ch, id).ok).toBe(true));
    expect(unmet(ch)).toBe(1);
    ['talent', 'open_mind'].forEach((id) => expect(spendUniversalPoint(ch, id).ok).toBe(true));
    expect(inheritSkill(ch, skill).ok).toBe(true);
    ch.universal = {}; // started over
    expect(loadout(ch).inherited).toEqual([]);
  });
});

test('taken at camp only', () => {
  const run = startRun(newMeta(1).roster, undefined, undefined, 1);
  const ch = run.roster[0];
  Object.assign(ch, { mastered: ['butcher'], discovered: ['smith'], attrs: { ...flat, [attr]: min } });
  changeClass(ch, 'smith');
  expect(run.inheritSkill('nobody', skill).ok).toBe(false);
  expect(run.inheritSkill(ch.id, skill).ok).toBe(true);
  run.leaveCamp();
  expect(run.inheritSkill(ch.id, skill).ok).toBe(false);
});

test('an old save keeps what it had inherited, asleep when it no longer fits; nothing in there costs the save', () => {
  const meta = newMeta(1);
  meta.renown = 9;
  for (const id of ['cleave', 'gone']) {
    meta.roster[0].inherited = id;
    const back = load(JSON.stringify(meta));
    expect(back.renown).toBe(9);
    expect(loadout(back.roster[0]).inherited).toEqual([]);
    expect(activeSkills(back.roster[0]).every((s) => SKILLS[s])).toBe(true);
  }
});
