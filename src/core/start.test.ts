import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { CLASSES } from '../data/classes';
import { FORMS } from '../data/forms';
import { GEAR } from '../data/gear';
import { defaultClassFor, displayClassName } from './classes';
import { formChain } from './forms';
import { levelOf } from './progress';
import { newMeta } from './meta';
import type { Meta } from './meta';
import { restoreRun, startRun } from './run';
import { load, serialize } from './save';
import { expandBudget, readPlan, startBudget, startGear, startOptions, setStartClass, toggleStartGear, toggleStartItem } from './start';

const price = balance.start;
const setup = (extra = 0): Meta => {
  const meta = newMeta(1);
  meta.roster.forEach((c) => { c.sprite = 'tom'; });
  meta.startExtra = extra;
  return meta;
};
const begin = (meta: Meta) => startRun(meta.roster, 5, readPlan(meta));

describe('who may start as what', () => {
  test('ids of classes and forms never clash', () => {
    expect(Object.keys(FORMS).filter((id) => CLASSES[id])).toEqual([]);
  });
  test('only what the character itself has mastered; its usual class is free and not listed', () => {
    const meta = setup();
    const [a, b] = meta.roster;
    a.mastered = ['civilian', 'smith'];
    a.masteredForms = ['grand_patissier'];
    expect(startOptions(a)).toEqual([
      { id: 'smith', name: 'Smith', cost: price.classes.base },
      { id: 'grand_patissier', name: 'Grand Patissier', cost: price.classes.advanced },
    ]);
    expect(setStartClass(meta, a.id, 'butcher').ok).toBe(false);
    expect(setStartClass(meta, b.id, 'smith').ok).toBe(false);
    expect(setStartClass(meta, 'nobody', 'smith').ok).toBe(false);
    expect(setStartClass(meta, a.id, 'smith').ok).toBe(true);
    expect(begin(meta).roster.map((c) => c.classId)).toEqual(['smith', 'civilian', 'civilian']);
    expect(setStartClass(meta, a.id, null).ok).toBe(true);
    expect(readPlan(meta)).toMatchObject({ classes: {}, cost: 0 });
  });
  test('higher forms cost more, a path that ends early as much as a Master', () => {
    const meta = setup();
    const a = meta.roster[0];
    const short = Object.values(FORMS).find((f) => f.short)!;
    a.masteredForms = ['feastmaster', short.id, 'the_long_table'];
    expect(startOptions(a).map((o) => o.cost)).toEqual([price.classes.master, price.classes.short, price.classes.legendary]);
    expect(price.classes.short).toBe(price.classes.master);
    expect(setStartClass(meta, a.id, 'the_long_table').ok).toBe(false); // more than the free budget
  });
});

describe('starting evolved', () => {
  test('with every form on the way, the skills still to learn', () => {
    const meta = setup();
    const a = meta.roster[0];
    a.masteredForms = ['grand_patissier', 'feastmaster'];
    setStartClass(meta, a.id, 'feastmaster');
    const run = begin(meta);
    expect(a.classId).toBe('baker');
    expect(formChain(a).map((f) => f.id)).toEqual(['grand_patissier', 'feastmaster']);
    expect(displayClassName(a)).toBe('Feastmaster');
    expect(levelOf(a)).toBe(1); // a loadout needs no level
    expect(a.learned).toEqual(['warm_loaf']);
    expect(a.classPoints).toBe(0);
    expect(a.discovered).toContain('baker');
    expect(run.medicReady).toBe(true);
  });
  test('a legendary form comes by the road this character took, and starts at High threat', () => {
    const meta = setup(price.expand.length);
    const a = meta.roster[0];
    a.masteredForms = ['oven_guard', 'hearthkeeper', 'the_long_table'];
    expect(setStartClass(meta, a.id, 'the_long_table').ok).toBe(true);
    const run = begin(meta);
    expect(a.forms).toEqual(['oven_guard', 'hearthkeeper', 'the_long_table']);
    expect(balance.threat.tiers[run.threat().tier].name).toBe('High');
  });
});

describe('gear and supplies', () => {
  test('are in the bag from the first camp on, and survive a reload', () => {
    const meta = setup();
    expect(toggleStartGear(meta, 'cleaver').ok).toBe(true);
    expect(toggleStartItem(meta, 'smokeBomb').ok).toBe(true);
    expect(toggleStartItem(meta, 'splint').ok).toBe(true);
    const run = begin(meta);
    expect(run.bag()).toContain('cleaver');
    expect(run.takeGear(meta.roster[0].id, 'cleaver').ok).toBe(true);
    expect(run).toMatchObject({ smokeBomb: true, splint: true, salts: false });
    const cost = price.gear + price.items.smokeBomb + price.items.splint;
    expect(restoreRun(meta.roster, run.snapshot()!)).toMatchObject({ smokeBomb: true, splint: true, risk: cost * price.threat });
    expect(toggleStartGear(meta, 'cleaver').ok).toBe(true); // out again
    expect(readPlan(meta).gear).toEqual([]);
  });
  test('gear the first camp hands out anyway is not for sale', () => {
    const free = startRun(setup().roster, 1).current().gear!;
    expect(startGear()).toHaveLength(Object.keys(GEAR).length - free.length);
    expect(toggleStartGear(setup(), free[0]).ok).toBe(false);
    expect(toggleStartGear(setup(), 'nope').ok).toBe(false);
  });
});

describe('the budget', () => {
  test('cannot be passed, and every point spent raises the starting threat', () => {
    const meta = setup();
    const gear = startGear();
    for (let i = 0; i < price.points; i++) expect(toggleStartGear(meta, gear[i]).ok).toBe(true);
    expect(toggleStartGear(meta, gear[price.points]).ok).toBe(false);
    expect(readPlan(meta).cost).toBe(price.points);
    expect(begin(meta).threat().journey).toBe(price.points * price.threat);
    expect(startRun(meta.roster, 5).threat().total).toBe(0); // nothing picked, nothing added
  });
  test('grows for Boss Cores, up to a limit', () => {
    const meta = setup();
    expect(expandBudget(meta).ok).toBe(false);
    meta.materials.boss_core = price.expand.reduce((x, y) => x + y, 0) + 1;
    price.expand.forEach(() => expect(expandBudget(meta).ok).toBe(true));
    expect(startBudget(meta)).toBe(price.points + price.expand.length);
    expect(meta.materials.boss_core).toBe(1);
    expect(expandBudget(meta).ok).toBe(false);
  });
});

test('classes cannot be changed for free at the very first camp', () => {
  const meta = setup();
  const a = meta.roster[0];
  a.discovered.push('smith');
  const run = begin(meta);
  expect(run.changeClass(a.id, 'smith').ok).toBe(false);
  run.index = run.nodes.findIndex((n, i) => i > 0 && n.kind === 'camp');
  expect(run.changeClass(a.id, 'smith').ok).toBe(true);
});

describe('saves', () => {
  test('a plan round-trips; what no longer holds is left out', () => {
    const meta = setup();
    const a = meta.roster[0];
    a.mastered = ['smith'];
    setStartClass(meta, a.id, 'smith');
    toggleStartGear(meta, 'cleaver');
    expect(load(serialize(meta))).toEqual(meta);
    a.mastered = [];
    meta.startPlan!.gear.push('gone');
    meta.startPlan!.classes.nobody = 'smith';
    expect(readPlan(load(serialize(meta)))).toEqual({ classes: {}, gear: ['cleaver'], items: [], cost: 1 });
  });
  test('a broken plan never costs the player the save', () => {
    for (const startPlan of [null, 'x', {}, { classes: [], gear: [], items: [] }, { classes: { a: 1 }, gear: [], items: [] }, { classes: {}, gear: [3], items: 'y' }]) {
      const back = load(JSON.stringify({ ...setup(), renown: 9, startPlan, startExtra: 'z' }));
      expect(back.renown).toBe(9);
      expect(readPlan(back).cost).toBe(0);
      expect(startBudget(back)).toBe(price.points);
    }
  });
  test('the permanent class of older saves becomes the plan', () => {
    const meta = setup();
    const a = meta.roster[0];
    a.mastered = ['smith'];
    const back = load(JSON.stringify({ ...meta, renown: 9, permanent: { charId: a.id, classId: 'smith' } }));
    expect(back.renown).toBe(9);
    expect(readPlan(back).classes).toEqual({ [a.id]: 'smith' });
    expect('permanent' in back).toBe(false);
    expect(defaultClassFor(a.sprite)).toBe('civilian');
  });
});
