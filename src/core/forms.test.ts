import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { CLASSES, SKILLS } from '../data/classes';
import { FORMS } from '../data/forms';
import { effectiveStats, newCharacter, toUnit } from './character';
import type { Character } from './character';
import { activeSkills, changeClass, displayClassName, learnSkill, loadout, skillState, toggleSkill } from './classes';
import { createCombat } from './combat';
import { evolveInto, featId, formNeeds, formRank, nextForms } from './forms';
import { Grid } from './grid';
import { newMeta, recordCombatWin, unlockRecipe } from './meta';
import { restoreRun, startRun } from './run';
import type { Run } from './run';
import { load, readRunSave, RUN_SAVE_KEY } from './save';
import type { Unit } from './types';

const BASE: Record<string, string[]> = {
  baker: ['rolling_push', 'sweet_bun', 'sourdough', 'grand_feast'],
  courier: ['vault_kick', 'skillet_fling', 'boomerang_pan', 'express_delivery'],
  juggernaut: ['reactor_lob', 'battering_charge', 'wall_crusher', 'orbital_drop'],
};
const ready = (classId: string, over: Partial<Character> = {}) => {
  const ch = newCharacter('c', 'C', { classId, discovered: ['civilian', classId], classPoints: 60, ...over });
  BASE[classId].forEach((id) => expect(learnSkill(ch, id).ok).toBe(true));
  return ch;
};
const patissier = () => {
  const ch = ready('baker', { skillUses: { warm_loaf: 12 } });
  expect(evolveInto(ch, 'grand_patissier').ok).toBe(true);
  return ch;
};

describe('the catalogue', () => {
  // points as agreed in the draft: every path ends equally strong, weaknesses included
  const worth = (f: (typeof FORMS)[string]) => {
    const w = { maxHp: 0.5, damage: 2, move: 2, resist: 1, shove: 1, throwBonus: 1 };
    return Object.entries(w).reduce((n, [k, v]) => n + v * (f.mods[k as 'move'] ?? 0), 0) - 2 * (f.unit?.frail ?? 0);
  };
  test.each(Object.values(FORMS))('$id is worth its tier, and its tree hangs together', (f) => {
    expect(worth(f)).toBe(f.tier === 'legendary' ? 4 : f.short ? 6 : 3);
    expect(CLASSES[f.base]).toBeDefined();
    f.from.forEach((id) => expect(FORMS[id].base).toBe(f.base));
    for (const s of [...f.skills, ...(f.core ? [f.core] : [])]) {
      expect(SKILLS[s.id]).toBe(s);
      s.requires?.forEach((r) => expect(f.skills.some((x) => x.id === r)).toBe(true));
    }
    expect(f.skills.filter((s) => s.ultimate)).toHaveLength(f.tier === 'legendary' ? 0 : 1);
  });
  test('skill ids are used once', () => {
    const ids = [...Object.values(CLASSES).flatMap((c) => c.skills), ...Object.values(FORMS).flatMap((f) => [...f.skills, ...(f.core ? [f.core] : [])])].map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('from class to Advanced', () => {
  test('two ways on, each with its own habit, the class ultimate and points', () => {
    const ch = ready('baker');
    expect(nextForms(ch).map((f) => f.id)).toEqual(['grand_patissier', 'oven_guard']);
    expect(evolveInto(ch, 'grand_patissier').ok).toBe(false); // habit
    ch.skillUses = { warm_loaf: 7, sourdough: 5, dough_shove: 50 };
    ch.classPoints = balance.evolve.advanced - 1;
    expect(evolveInto(ch, 'grand_patissier').ok).toBe(false); // points
    ch.classPoints = balance.evolve.advanced;
    expect(evolveInto(ch, 'oven_guard').ok).toBe(false); // the other habit
    expect(evolveInto(ch, 'feastmaster').ok).toBe(false); // not yet
    expect(evolveInto(ch, 'grand_patissier').ok).toBe(true);
    expect(ch.classPoints).toBe(0);
    expect(displayClassName(ch)).toBe('Grand Patissier');
    expect(nextForms(ch).map((f) => f.id)).toEqual(['feastmaster']);
  });
  test('needs the ultimate', () => {
    const ch = newCharacter('c', 'C', { classId: 'baker', classPoints: 9, skillUses: { warm_loaf: 20 } });
    expect(evolveInto(ch, 'grand_patissier').ok).toBe(false);
  });
  test('the core changes, the old tree stays open and a new one opens', () => {
    const ch = ready('baker', { skillUses: { warm_loaf: 12 } });
    expect(skillState(ch, 'honey_cake')).toBe('locked');
    const before = effectiveStats(ch);
    evolveInto(ch, 'grand_patissier');
    expect(loadout(ch).core).toEqual(['fresh_loaf']);
    expect(activeSkills(ch)).toContain('fresh_loaf');
    expect(activeSkills(ch)).not.toContain('warm_loaf');
    expect(toggleSkill(ch, 'warm_loaf').ok).toBe(false);
    expect(effectiveStats(ch)).toMatchObject({ maxHp: before.maxHp + 4, damage: before.damage - 1, move: before.move + 1 });
    expect(learnSkill(ch, 'royal_banquet').ok).toBe(false);
    expect(learnSkill(ch, 'honey_cake').ok).toBe(true);
    expect(learnSkill(ch, 'royal_banquet').ok).toBe(true);
    expect(learnSkill(ch, 'kitchen_medic').ok).toBe(true);
    expect(learnSkill(ch, 'yeast_rise').ok).toBe(true); // class tree
    expect(learnSkill(ch, 'midnight_feast').ok).toBe(false); // the next form's
    expect(toUnit(ch, { x: 0, y: 0 }).aid).toBe(0.3);
  });
  test('a short path costs more and counts double', () => {
    const ch = ready('juggernaut', { skillUses: { titan_slam: 15 } });
    ch.classPoints = balance.evolve.short - 1;
    expect(evolveInto(ch, 'dreadnought').ok).toBe(false);
    ch.classPoints += 1;
    expect(evolveInto(ch, 'dreadnought').ok).toBe(true);
    expect(nextForms(ch)).toEqual([]);
    expect(formRank(ch)).toBe(2);
    expect(toUnit(ch, { x: 0, y: 0 }).frail).toBe(1);
  });
  test('switching class drops the form', () => {
    const ch = patissier();
    changeClass(ch, 'civilian');
    expect(formRank(ch)).toBe(0);
    changeClass(ch, 'baker');
    expect(displayClassName(ch)).toBe('Baker');
  });
});

describe('Master and Legendary', () => {
  test('want the form mastered, a recipe, a feat this run and points', () => {
    const ch = patissier();
    const elite = [featId('elite', FORMS.grand_patissier)];
    ['honey_cake', 'royal_banquet'].forEach((id) => learnSkill(ch, id));
    expect(evolveInto(ch, 'feastmaster', elite).ok).toBe(false);
    ch.masteredForms = ['grand_patissier'];
    expect(evolveInto(ch, 'feastmaster', elite).ok).toBe(false);
    ch.recipes = ['feastmaster'];
    expect(evolveInto(ch, 'feastmaster').ok).toBe(false);
    expect(formNeeds(ch, FORMS.feastmaster, elite).every((n) => n.met)).toBe(true);
    expect(evolveInto(ch, 'feastmaster', elite).ok).toBe(true);
    expect(loadout(ch).core).toEqual(['fresh_loaf']); // keeps the newest core
    learnSkill(ch, 'midnight_feast');
    ch.masteredForms.push('feastmaster');
    ch.recipes.push('the_long_table');
    const boss = [featId('boss', FORMS.feastmaster)];
    expect(evolveInto(ch, 'the_long_table', boss).ok).toBe(false); // 100 heals
    ch.skillUses.warm_loaf = 100;
    expect(evolveInto(ch, 'the_long_table', elite).ok).toBe(false); // not a boss
    expect(evolveInto(ch, 'the_long_table', boss).ok).toBe(true);
    expect(formRank(ch)).toBe(3);
    expect(ch.forms).toEqual(['grand_patissier', 'feastmaster', 'the_long_table']);
    expect(toUnit(ch, { x: 0, y: 0 })).toMatchObject({ feast: true, frail: 1 });
  });
  test('wins in a form master it, next to the class itself', () => {
    const ch = patissier();
    const points = ch.universalPoints;
    for (let i = 0; i < balance.masteryWins; i++) recordCombatWin(newMeta(1), ch);
    expect(ch.masteredForms).toEqual(['grand_patissier']);
    expect(ch.mastered).toEqual(['baker']);
    expect(ch.universalPoints).toBe(points + 1);
  });
  test('recipes cost Elite Crests once, for forms that follow a mastered one', () => {
    const meta = newMeta(1);
    const ch = meta.roster[0];
    meta.materials = { elite_crest: 4 };
    expect(unlockRecipe(meta, ch.id, 'feastmaster').ok).toBe(false);
    ch.masteredForms = ['grand_patissier', 'feastmaster'];
    expect(unlockRecipe(meta, ch.id, 'kingpin').ok).toBe(false);
    expect(unlockRecipe(meta, ch.id, 'feastmaster').ok).toBe(true);
    expect(unlockRecipe(meta, ch.id, 'feastmaster').ok).toBe(false);
    expect(meta.materials.elite_crest).toBe(3);
    expect(unlockRecipe(meta, ch.id, 'the_long_table').ok).toBe(true);
    expect(meta.materials.elite_crest).toBe(0);
  });
});

describe('during a run', () => {
  const inRun = () => {
    const meta = newMeta(2);
    const run = startRun(meta.roster, undefined, undefined, 2);
    const ch = run.roster[0];
    ch.discovered.push('baker');
    changeClass(ch, 'baker');
    ch.classPoints = 40;
    ch.skillUses.warm_loaf = 12;
    [...BASE.baker].forEach((id) => learnSkill(ch, id));
    return { meta, run, ch };
  };
  const winAs = (run: Run, setup: () => void) => {
    run.leaveCamp();
    if (run.options().length) run.choose(run.options()[0]);
    setup();
    expect(run.startCombat().ok).toBe(true);
    run.combat!.units.forEach((u) => { if (u.side === 'enemy') u.hp = 0; });
    run.finishCombat('won');
  };
  test('evolving happens at camp, and raises party power', () => {
    const { run, ch } = inRun();
    const other = run.roster[1];
    other.gear = { tool: 'cleaver', clothes: 'apron' };
    expect(run.evolve(ch.id, 'grand_patissier').ok).toBe(true);
    expect(run.threat().power).toBe(1); // (class 1 + form 1 + gear 2) / 4
    run.leaveCamp();
    expect(run.evolve(ch.id, 'oven_guard').ok).toBe(false);
  });
  test('an Elite win counts only with the finisher learned, and is kept in the saved run', () => {
    const { meta, run, ch } = inRun();
    run.evolve(ch.id, 'grand_patissier');
    learnSkill(ch, 'honey_cake');
    learnSkill(ch, 'royal_banquet');
    winAs(run, () => { run.current().elite = true; });
    expect(run.feats[ch.id]).toEqual(['elite:grand_patissier']);
    expect(run.feats[run.roster[1].id]).toBeUndefined();
    expect(restoreRun(meta.roster, run.snapshot()!).feats).toEqual(run.feats);
    const store = { [RUN_SAVE_KEY]: JSON.stringify(run.snapshot()) } as Record<string, string>;
    const read = readRunSave(meta.roster, { getItem: (k) => store[k] ?? null, setItem: () => {} });
    expect(read?.feats).toEqual(run.feats);
  });
  test('an ordinary win, or one without the finisher, does not', () => {
    const a = inRun();
    a.run.evolve(a.ch.id, 'grand_patissier');
    winAs(a.run, () => { a.run.current().elite = true; });
    expect(a.run.feats).toEqual({});
    const b = inRun();
    b.run.evolve(b.ch.id, 'grand_patissier');
    ['honey_cake', 'royal_banquet'].forEach((id) => learnSkill(b.ch, id));
    winAs(b.run, () => {});
    expect(b.run.feats).toEqual({});
  });
});

test('The Long Table: healing also reaches allies next to the target', () => {
  const u = (id: string, side: 'party' | 'enemy', x: number, y: number, over: Partial<Unit> = {}): Unit =>
    ({ id, side, pos: { x, y }, hp: side === 'party' ? 2 : 10, maxHp: 10, moved: false, acted: false, ...over });
  const heal = (feast?: boolean) => {
    const grid = new Grid(Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => ({ kind: 'floor' as const, height: 0 }))), { party: [{ x: 0, y: 0 }], enemy: [{ x: 3, y: 3 }] });
    const c = createCombat(grid, [u('a', 'party', 0, 0, { skills: ['warm_loaf'], feast }), u('b', 'party', 2, 0), u('c', 'party', 2, 1), u('d', 'party', 0, 3), u('e', 'enemy', 3, 0)]);
    expect(c.act('a', 'warm_loaf', { x: 2, y: 0 }).ok).toBe(true);
    return c.units.map((x) => x.hp);
  };
  expect(heal()).toEqual([2, 5, 2, 2, 10]);
  expect(heal(true)).toEqual([2, 5, 5, 2, 10]);
});

describe('saves', () => {
  test('a form, its skills, wins and recipes survive; unknown ones are skipped', () => {
    const meta = newMeta(1);
    meta.renown = 9;
    Object.assign(meta.roster[0], patissier(), { id: meta.roster[0].id, formWins: { grand_patissier: 2, gone: 1 }, masteredForms: ['gone'], recipes: ['feastmaster'] });
    learnSkill(meta.roster[0], 'honey_cake');
    meta.roster[0].forms!.push('gone');
    const back = load(JSON.stringify(meta));
    expect(back.renown).toBe(9);
    expect(displayClassName(back.roster[0])).toBe('Grand Patissier');
    expect(back.roster[0].learned).toContain('honey_cake');
  });
  test('an evolution from before forms becomes the first form', () => {
    const meta = newMeta(1);
    meta.renown = 9;
    Object.assign(meta.roster[0], { classId: 'baker', evolvedClass: 'baker', learned: ['warm_loaf', 'royal_banquet'], discovered: ['baker'] });
    const back = load(JSON.stringify(meta));
    expect(back.renown).toBe(9);
    expect(displayClassName(back.roster[0])).toBe('Grand Patissier');
    expect(activeSkills(back.roster[0])).toEqual(['fresh_loaf', 'royal_banquet']);
  });
});
