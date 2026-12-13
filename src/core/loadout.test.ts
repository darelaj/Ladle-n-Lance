import { describe, expect, test } from 'vitest';
import { CLASSES } from '../data/classes';
import { effectiveStats, newCharacter, toUnit } from './character';
import { activeSkills, changeClass, learnSkill, loadout } from './classes';
import { createCombat } from './combat';
import { Grid } from './grid';
import { newMeta } from './meta';
import { startRun } from './run';
import { load } from './save';
import type { Unit } from './types';

const fisher = (...skills: string[]) => {
  const ch = newCharacter('f', 'F', { classId: 'fisherman', discovered: ['civilian', 'fisherman'], classPoints: 20 });
  skills.forEach((id) => expect(learnSkill(ch, id).ok).toBe(true));
  return ch;
};

describe('slots', () => {
  test('the class core is always there; others take one of three slots, the newest pushing out the oldest', () => {
    const ch = fisher('rod', 'longcast', 'trawl');
    expect(loadout(ch)).toMatchObject({ core: ['hook'], flex: ['rod', 'longcast', 'trawl'], passives: [] });
    learnSkill(ch, 'big_catch');
    expect(activeSkills(ch)).toEqual(['hook', 'longcast', 'trawl', 'big_catch']);
    expect(toUnit(ch, { x: 0, y: 0 }).skills).toEqual(['hook', 'longcast', 'trawl', 'big_catch']);
  });
  test('an inherited skill has its own slot', () => {
    const ch = fisher('rod', 'longcast', 'trawl');
    const { skill, attr } = CLASSES.plumber.legacy;
    Object.assign(ch, { mastered: ['plumber'], inherited: skill, attrs: { ...ch.attrs, [attr]: 3 } });
    expect(activeSkills(ch)).toEqual(['hook', 'rod', 'longcast', 'trawl', skill]);
  });
  test('two passives count, not three; class traits always do', () => {
    const ch = newCharacter('c', 'C', { classPoints: 20 });
    const bare = effectiveStats(ch);
    ['grit', 'jog', 'second_wind'].forEach((id) => learnSkill(ch, id));
    expect(loadout(ch).passives).toEqual(['jog', 'second_wind']);
    expect(effectiveStats(ch)).toMatchObject({ maxHp: bare.maxHp + 3, move: bare.move + 1 });
    expect(effectiveStats(fisher()).damage).toBe(bare.damage + (CLASSES.fisherman.mods?.damage ?? 0));
  });
  test('switching class empties it', () => {
    const ch = fisher('rod');
    changeClass(ch, 'civilian');
    expect(loadout(ch)).toMatchObject({ core: ['strike', 'shove'], flex: [], passives: [] });
  });
});

describe('changing it', () => {
  const setup = () => {
    const run = startRun(newMeta(1).roster, undefined, undefined, 1);
    const ch = run.roster[0];
    ch.discovered.push('fisherman');
    changeClass(ch, 'fisherman');
    ch.classPoints = 20;
    ['rod', 'longcast', 'trawl', 'big_catch', 'sea_legs'].forEach((id) => learnSkill(ch, id));
    return { run, ch };
  };
  test('at camp, taking one out makes room for another', () => {
    const { run, ch } = setup();
    expect(run.toggleSkill(ch.id, 'rod').ok).toBe(false); // all three taken
    expect(run.toggleSkill(ch.id, 'longcast').ok).toBe(true);
    expect(run.toggleSkill(ch.id, 'rod').ok).toBe(true);
    expect(loadout(ch).flex).toEqual(['trawl', 'big_catch', 'rod']);
    expect(run.toggleSkill(ch.id, 'sea_legs').ok).toBe(true);
    expect(loadout(ch).passives).toEqual([]);
  });
  test('not the core, not the unlearned, not away from camp', () => {
    const { run, ch } = setup();
    expect(run.toggleSkill(ch.id, 'hook').ok).toBe(false);
    expect(run.toggleSkill(ch.id, 'gaff').ok).toBe(false);
    run.leaveCamp();
    expect(run.toggleSkill(ch.id, 'trawl').ok).toBe(false);
  });
});

describe('saves', () => {
  test('one without a loadout gets the newest skills; stale entries are skipped, never fatal', () => {
    const meta = newMeta(1);
    meta.renown = 9;
    const ch = meta.roster[0];
    ch.discovered.push('fisherman');
    changeClass(ch, 'fisherman');
    ch.learned = ['hook', 'rod', 'longcast', 'trawl', 'big_catch'];
    delete ch.loadout;
    const old = load(JSON.stringify(meta));
    expect(old.renown).toBe(9);
    expect(loadout(old.roster[0]).flex).toEqual(['longcast', 'trawl', 'big_catch']);
    ch.loadout = ['nope', 'kick', 'trawl', 'hook'];
    const stale = load(JSON.stringify(meta));
    expect(stale.renown).toBe(9);
    expect(loadout(stale.roster[0]).flex).toEqual(['trawl']);
  });
});

describe('passives with a condition', () => {
  const unit = (id: string, side: 'party' | 'enemy', x: number, y: number, over: Partial<Unit> = {}): Unit =>
    ({ id, side, pos: { x, y }, hp: 10, maxHp: 10, moved: false, acted: false, ...over });
  const dealt = (when: NonNullable<Unit['tactics']>[number]['when'], o: { water?: boolean; ally?: boolean; hp?: number } = {}) => {
    const tiles = Array.from({ length: 4 }, (_, y) => Array.from({ length: 4 }, (_, x) => ({ kind: o.water && x === 0 && y === 0 ? 'water' as const : 'floor' as const, height: 0 })));
    const c = createCombat(new Grid(tiles, { party: [{ x: 0, y: 1 }], enemy: [{ x: 3, y: 3 }] }), [
      unit('a', 'party', 0, 1, { hp: o.hp ?? 10, tactics: [{ when, dmg: 2 }] }),
      unit('b', 'party', o.ally ? 0 : 3, o.ally ? 2 : 0),
      unit('e', 'enemy', 1, 1),
    ]);
    c.act('a', 'attack', { x: 1, y: 1 });
    return 10 - c.units[2].hp;
  };
  test('only help while the condition holds', () => {
    const plain = dealt('beside_water');
    expect(dealt('beside_water', { water: true })).toBe(plain + 2);
    expect(dealt('beside_ally')).toBe(plain);
    expect(dealt('beside_ally', { ally: true })).toBe(plain + 2);
    expect(dealt('wounded')).toBe(plain);
    expect(dealt('wounded', { hp: 5 })).toBe(plain + 2);
  });
  test('an equipped one reaches the unit and stays out of the flat damage', () => {
    const ch = fisher('sea_legs', 'old_salt');
    expect(toUnit(ch, { x: 0, y: 0 }).tactics).toEqual([{ when: 'beside_water', dmg: 2 }]);
    expect(effectiveStats(ch).damage).toBe(effectiveStats(fisher()).damage);
    ch.loadout = ['sea_legs'];
    expect(toUnit(ch, { x: 0, y: 0 }).tactics).toEqual([]);
  });
});
