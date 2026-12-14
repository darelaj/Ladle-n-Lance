import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { CLASSES, SKILLS } from '../data/classes';
import { FORMS } from '../data/forms';
import { effectiveStats, newCharacter, toUnit } from './character';
import type { Character } from './character';
import { activeSkills, changeClass, displayClassName, learnSkill, loadout, skillState, toggleSkill } from './classes';
import { createCombat } from './combat';
import { evolveInto, featId, formNeeds, formRank, formsOfClass, habitDone, nextForms, peakRank } from './forms';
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
// EXP that reaches a level (100 to a level)
const at = (level: number) => (level - 1) * balance.exp.step;
const patissier = () => {
  const ch = ready('baker', { skillUses: { warm_loaf: 12 }, exp: at(4) });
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
  test('every class but Civilian has two ways on', () => {
    for (const id of Object.keys(CLASSES)) expect(Object.values(FORMS).filter((f) => f.base === id && !f.from.length)).toHaveLength(id === 'civilian' ? 0 : 2);
  });
  test.each(Object.values(FORMS).filter((f) => f.habit && !('event' in f.habit)))('the habit for $id can be formed with the skills of its class', (f) => {
    const uses = Object.fromEntries(CLASSES[f.base].skills.map((s) => [s.id, 1]));
    expect(habitDone(newCharacter('c', 'C', { skillUses: uses }), f.habit!)).toBeGreaterThan(0);
  });
  test('only attacks from afar count as ranged', () => {
    const ch = newCharacter('c', 'C', { skillUses: { cleave: 5, fan_of_knives: 2, trawl: 4 } });
    expect(habitDone(ch, FORMS.knife_juggler.habit!)).toBe(2);
  });
  test('skill ids are used once', () => {
    const ids = [...Object.values(CLASSES).flatMap((c) => c.skills), ...Object.values(FORMS).flatMap((f) => [...f.skills, ...(f.core ? [f.core] : [])])].map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('from class to Advanced', () => {
  test('two ways on, each with its own habit, at level 4, costing no points', () => {
    const ch = ready('baker', { exp: at(4) });
    expect(nextForms(ch).map((f) => f.id)).toEqual(['grand_patissier', 'oven_guard']);
    expect(evolveInto(ch, 'grand_patissier').ok).toBe(false); // habit
    ch.skillUses = { warm_loaf: 7, sourdough: 5, dough_shove: 50 };
    ch.exp = at(4) - 1;
    expect(evolveInto(ch, 'grand_patissier')).toEqual({ ok: false, error: 'missing: Reach level 4' });
    ch.exp = at(4);
    const points = ch.classPoints;
    expect(evolveInto(ch, 'oven_guard').ok).toBe(false); // the other habit
    expect(evolveInto(ch, 'feastmaster').ok).toBe(false); // not yet
    expect(evolveInto(ch, 'grand_patissier').ok).toBe(true);
    expect(ch.classPoints).toBe(points);
    expect(displayClassName(ch)).toBe('Grand Patissier');
    expect(nextForms(ch).map((f) => f.id)).toEqual(['feastmaster']);
  });
  test('needs no ultimate and no points', () => {
    const ch = newCharacter('c', 'C', { classId: 'baker', exp: at(4), skillUses: { warm_loaf: 20 } });
    expect(evolveInto(ch, 'grand_patissier').ok).toBe(true);
  });
  test('the core changes, the old tree stays open and a new one opens', () => {
    const ch = ready('baker', { skillUses: { warm_loaf: 12 }, exp: at(4) });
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
  test('a short path waits for level 7 and counts double', () => {
    const ch = ready('juggernaut', { skillUses: { titan_slam: 15 }, exp: at(7) - 1 });
    expect(evolveInto(ch, 'dreadnought').ok).toBe(false);
    ch.exp = at(7);
    expect(evolveInto(ch, 'dreadnought').ok).toBe(true);
    expect(nextForms(ch)).toEqual([]);
    expect(formRank(ch)).toBe(2);
    expect(toUnit(ch, { x: 0, y: 0 }).frail).toBe(1);
  });
  test('the form waits in its class while another one is worn', () => {
    const ch = patissier();
    changeClass(ch, 'civilian');
    expect(formRank(ch)).toBe(0);
    expect(peakRank(ch)).toBe(1);
    changeClass(ch, 'baker');
    expect(displayClassName(ch)).toBe('Grand Patissier');
  });
  test('taking a form keeps the forms of other classes', () => {
    const ch = ready('juggernaut', { skillUses: { titan_slam: 15 }, forms: ['grand_patissier'], exp: at(7) });
    expect(evolveInto(ch, 'dreadnought').ok).toBe(true);
    expect(ch.forms).toEqual(['grand_patissier', 'dreadnought']);
  });
});

describe('Master and Legendary', () => {
  test('want the level, the form mastered, a recipe and a feat this run', () => {
    const ch = patissier();
    const elite = [featId('elite', FORMS.grand_patissier)];
    ['honey_cake', 'royal_banquet'].forEach((id) => learnSkill(ch, id));
    ch.masteredForms = ['grand_patissier'];
    ch.recipes = ['feastmaster'];
    ch.exp = at(7) - 1;
    expect(evolveInto(ch, 'feastmaster', elite).ok).toBe(false); // level
    ch.exp = at(7);
    ch.masteredForms = [];
    expect(evolveInto(ch, 'feastmaster', elite).ok).toBe(false); // not mastered
    ch.masteredForms = ['grand_patissier'];
    ch.recipes = [];
    expect(evolveInto(ch, 'feastmaster', elite).ok).toBe(false); // no recipe
    ch.recipes = ['feastmaster'];
    expect(evolveInto(ch, 'feastmaster').ok).toBe(false); // no win
    expect(formNeeds(ch, FORMS.feastmaster, elite).map((n) => n.text)).toEqual([
      'Reach level 7', 'Master Grand Patissier (0 wins)', 'Own the recipe (title screen)', 'This run, as Grand Patissier: win an Elite fight',
    ]);
    expect(evolveInto(ch, 'feastmaster', elite).ok).toBe(true);
    expect(loadout(ch).core).toEqual(['fresh_loaf']); // keeps the newest core
    learnSkill(ch, 'midnight_feast');
    ch.masteredForms.push('feastmaster');
    ch.recipes.push('the_long_table');
    const high = [featId('high', FORMS.feastmaster)];
    ch.exp = at(10) - 1;
    ch.skillUses.warm_loaf = 100;
    expect(evolveInto(ch, 'the_long_table', high).ok).toBe(false); // level
    ch.exp = at(10);
    ch.skillUses.warm_loaf = 12;
    expect(evolveInto(ch, 'the_long_table', high).ok).toBe(false); // 100 heals
    ch.skillUses.warm_loaf = 100;
    expect(evolveInto(ch, 'the_long_table', [featId('elite', FORMS.feastmaster)]).ok).toBe(false); // not at High Threat
    expect(evolveInto(ch, 'the_long_table', ['boss:feastmaster']).ok).toBe(false); // the old feat counts for nothing
    expect(formNeeds(ch, FORMS.the_long_table, high).at(-1)).toEqual({ text: 'This run, as Feastmaster: win an Elite fight at High Threat or more', met: true });
    expect(evolveInto(ch, 'the_long_table', high).ok).toBe(true);
    expect(formRank(ch)).toBe(3);
    expect(ch.forms).toEqual(['grand_patissier', 'feastmaster', 'the_long_table']);
    expect(toUnit(ch, { x: 0, y: 0 })).toMatchObject({ rule: 'feast', frail: 1 });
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
    const run = startRun(meta.roster, 2);
    const ch = run.roster[0];
    ch.discovered.push('baker');
    changeClass(ch, 'baker');
    ch.classPoints = 40;
    ch.exp = at(4);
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
  test('party power keeps the best form after switching to another class', () => {
    const { run, ch } = inRun();
    ch.classId = 'butcher';
    ch.discovered = ['civilian', 'butcher'];
    ch.forms = [formsOfClass('butcher')[0].id];
    ch.gear = {};
    run.activeIds = [ch.id];
    const power = run.threat().power;
    expect(power).toBe(1); // (class 1 + form 1) / 4
    changeClass(ch, 'civilian');
    expect(run.threat().power).toBe(power);
  });
  test('an Elite win as a form is kept in the saved run, finisher or not', () => {
    const { meta, run, ch } = inRun();
    run.evolve(ch.id, 'grand_patissier');
    winAs(run, () => { run.current().elite = true; });
    expect(run.feats[ch.id]).toEqual(['elite:grand_patissier']);
    expect(run.feats[run.roster[1].id]).toBeUndefined();
    expect(restoreRun(meta.roster, run.snapshot()!).feats).toEqual(run.feats);
    const store = { [RUN_SAVE_KEY]: JSON.stringify(run.snapshot()) } as Record<string, string>;
    const read = readRunSave(meta.roster, { getItem: (k) => store[k] ?? null, setItem: () => {} });
    expect(read?.feats).toEqual(run.feats);
  });
  test('at High Threat it also counts for a Legendary form', () => {
    const { run, ch } = inRun();
    run.evolve(ch.id, 'grand_patissier');
    winAs(run, () => { run.current().elite = true; run.risk = 8; });
    expect(run.feats[ch.id]).toEqual(['elite:grand_patissier', 'high:grand_patissier']);
  });
  test('an ordinary win does not', () => {
    const { run, ch } = inRun();
    run.evolve(ch.id, 'grand_patissier');
    winAs(run, () => {});
    expect(run.feats).toEqual({});
  });
  test('a saved run with an old boss feat still loads', () => {
    const { meta, run, ch } = inRun();
    run.feats = { [ch.id]: ['boss:grand_patissier'] };
    const store = { [RUN_SAVE_KEY]: JSON.stringify(run.snapshot()) } as Record<string, string>;
    expect(readRunSave(meta.roster, { getItem: (k) => store[k] ?? null, setItem: () => {} })?.feats).toEqual(run.feats);
  });
});

const boss = (id: string, side: 'party' | 'enemy', x: number, y: number, over: Partial<Unit> = {}): Unit =>
  ({ id, side, pos: { x, y }, hp: 10, maxHp: 10, moved: false, acted: false, ...over });
const field = (units: Unit[], walls: [number, number][] = []) => {
  const tiles = Array.from({ length: 6 }, () => Array.from({ length: 6 }, (): { kind: 'floor' | 'wall' | 'water'; height: number } => ({ kind: 'floor', height: 0 })));
  walls.forEach(([x, y]) => { tiles[y][x].kind = 'wall'; });
  return createCombat(new Grid(tiles, { party: [{ x: 0, y: 0 }], enemy: [{ x: 5, y: 5 }] }), units);
};

test('The Old Tide: an enemy is pulled into water, with the plain pull too', () => {
  for (const rule of [undefined, 'flood'] as const) {
    const c = field([boss('a', 'party', 0, 0, { rule }), boss('e', 'enemy', 4, 0)]);
    expect(c.act('a', 'pull', { x: 4, y: 0 }).ok).toBe(true);
    const at = c.units[1].pos;
    expect(at).toEqual({ x: 2, y: 0 });
    expect(c.grid.tiles[0][2].kind).toBe(rule ? 'water' : 'floor');
    expect(!!c.units[1].wet).toBe(!!rule);
  }
});
test('The First Hammer: a slam into a wall dazes', () => {
  for (const rule of [undefined, 'stun'] as const) {
    const c = field([boss('a', 'party', 0, 0, { rule }), boss('e', 'enemy', 1, 0)], [[3, 0]]);
    c.act('a', 'push', { x: 1, y: 0 });
    expect(c.units[1].status?.dazed).toBe(rule ? 1 : undefined);
  }
  const open = field([boss('a', 'party', 0, 0, { rule: 'stun' }), boss('e', 'enemy', 1, 0)]);
  open.act('a', 'push', { x: 1, y: 0 });
  expect(open.units[1].status?.dazed).toBeUndefined();
});
test('The Red Table: the first kill of each turn gives the action back', () => {
  const c = field([
    boss('a', 'party', 1, 1, { rule: 'encore', hp: 90, maxHp: 90 }),
    ...[[0, 1], [2, 1], [1, 0]].map(([x, y], i) => boss(`e${i}`, 'enemy', x, y, { hp: 1 })), boss('far', 'enemy', 5, 5, { hp: 99 }),
  ]);
  expect(c.canDeploy()).toBe(true);
  expect(c.act('a', 'attack', { x: 0, y: 1 }).ok).toBe(true);
  expect(c.canDeploy()).toBe(false); // the fight has begun
  expect(c.act('a', 'attack', { x: 2, y: 1 }).ok).toBe(true);
  expect(c.act('a', 'attack', { x: 1, y: 0 }).ok).toBe(false); // once per turn
  c.endPartyTurn();
  expect(c.act('a', 'attack', c.units[3].pos).ok).toBe(true);
  expect(c.units[0].acted).toBe(false);
});
test('a plain kill, or a hit that does not kill, uses up the action', () => {
  const c = field([boss('a', 'party', 1, 1), boss('b', 'party', 3, 1, { rule: 'encore' }), boss('e', 'enemy', 0, 1, { hp: 1 }), boss('f', 'enemy', 4, 1)]);
  c.act('a', 'attack', { x: 0, y: 1 });
  c.act('b', 'attack', { x: 4, y: 1 });
  expect(c.units.slice(0, 2).map((u) => u.acted)).toEqual([true, true]);
});
test('passives can reflect and improve wells', () => {
  const ch = newCharacter('c', 'C', { classId: 'smith', forms: ['bulwark', 'iron_citadel'], learned: ['forge_bash', 'polished_plate'] });
  expect(toUnit(ch, { x: 0, y: 0 }).reflect).toBe(true);
  const well = newCharacter('c', 'C', { classId: 'plumber', forms: ['well_keeper'], learned: ['channel', 'well_of_plenty'] });
  expect(toUnit(well, { x: 0, y: 0 })).toMatchObject({ wellBonus: 4, reflect: false });
});

test('The Long Table: healing also reaches allies next to the target', () => {
  const u = (id: string, side: 'party' | 'enemy', x: number, y: number, over: Partial<Unit> = {}): Unit =>
    ({ id, side, pos: { x, y }, hp: side === 'party' ? 2 : 10, maxHp: 10, moved: false, acted: false, ...over });
  const heal = (rule?: Unit['rule']) => {
    const grid = new Grid(Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => ({ kind: 'floor' as const, height: 0 }))), { party: [{ x: 0, y: 0 }], enemy: [{ x: 3, y: 3 }] });
    const c = createCombat(grid, [u('a', 'party', 0, 0, { skills: ['warm_loaf'], rule }), u('b', 'party', 2, 0), u('c', 'party', 2, 1), u('d', 'party', 0, 3), u('e', 'enemy', 3, 0)]);
    expect(c.act('a', 'warm_loaf', { x: 2, y: 0 }).ok).toBe(true);
    return c.units.map((x) => x.hp);
  };
  expect(heal()).toEqual([2, 5, 2, 2, 10]);
  expect(heal('feast')).toEqual([2, 5, 5, 2, 10]);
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
  test.each([
    ['fisherman', 'hook', 'kraken_haul', 'Sea Captain'], ['butcher', 'cleave', 'guillotine', 'Executioner'],
    ['smith', 'forge_bash', 'volcanic_anvil', 'Forgemaster'], ['janitor', 'mop', 'toxic_deluge', 'Hazmat Chief'],
    ['plumber', 'channel', 'tidal_surge', 'Hydromancer'], ['apothecary', 'bitter_vial', 'philosopher_fire', 'Grand Alchemist'],
    ['android', 'pulse_jab', 'singularity_pulse', 'Prime Android'], ['mech', 'pincer_clamp', 'inferno_salvo', 'Siege Mech'],
    ['courier', 'dash_strike', 'sonic_delivery', 'Windrunner'], ['juggernaut', 'titan_slam', 'cataclysm_slam', 'Dreadnought'],
    ['civilian', 'strike', 'rallying_cry', 'Folk Hero'],
  ])('an old save with an evolved %s opens under the same name', (classId, start, skill, name) => {
    const meta = newMeta(1);
    meta.renown = 9;
    Object.assign(meta.roster[0], { classId, evolvedClass: classId, learned: [start, skill], skillUses: { [skill]: 3 }, discovered: [classId] });
    const back = load(JSON.stringify(meta));
    expect(back.renown).toBe(9);
    expect(displayClassName(back.roster[0])).toBe(name);
    expect(activeSkills(back.roster[0])).toContain(skill);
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
