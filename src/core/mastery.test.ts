import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { CLASSES, SKILLS } from '../data/classes';
import { effectiveStats, newCharacter, toUnit } from './character';
import type { Character } from './character';
import { activeSkills, changeClass, chosenMastery, loadout, masteryHome, masteryPool, masterySlots, toggleMastery } from './classes';
import { newMeta, recordCombatWin, respecUniversal } from './meta';
import { startRun } from './run';
import type { Run } from './run';
import { load, serialize } from './save';

const butcher = (over: Partial<Character> = {}) =>
  newCharacter('h', 'H', { classId: 'butcher', discovered: ['civilian', 'butcher', 'courier', 'janitor'], ...over });
/** Has mastered Butcher and Courier across runs, and is now a civilian. */
const veteran = (over: Partial<Character> = {}) =>
  butcher({ classId: 'civilian', learned: ['strike', 'shove'], mastered: ['butcher', 'courier'], ...over });

test('every class has an action that is no ultimate and a passive of its own', () => {
  const all = Object.values(CLASSES);
  for (const c of all) {
    const active = c.skills.find((s) => s.id === c.mastery.active);
    const passive = c.skills.find((s) => s.id === c.mastery.passive);
    expect(active?.effect.kind, c.id).not.toBe('passive');
    expect(active?.ultimate, c.id).toBeFalsy();
    expect(passive?.effect.kind, c.id).toBe('passive');
    expect(masteryHome(c.mastery.active)).toBe(c.id);
    expect(masteryHome(c.mastery.passive)).toBe(c.id);
  }
});

describe('the pool', () => {
  test('the active opens at rank 3 and the passive at rank 5 of the class', () => {
    const at = (exp: number) => masteryPool(butcher({ classExp: { butcher: exp } }));
    expect(at(69)).toEqual([]);
    expect(at(70)).toEqual(['heavy_swing']);
    expect(at(170)).toEqual(['heavy_swing', 'iron_gut']);
  });
  test('a class mastered across runs has both from the start', () => {
    expect(masteryPool(butcher({ mastered: ['butcher'] }))).toEqual(['heavy_swing', 'iron_gut']);
  });
  test('Heavy Hands brings heavy classes one rank forward', () => {
    const heavy = { tree: { personal: 'takedown.mend', branches: ['brawler', 'guard', 'medic'] as [string, string, string], hidden: 'h_iron_liver' }, universal: { brawler_2: 1 } };
    expect(masteryPool(butcher({ classExp: { butcher: 30 }, ...heavy }))).toEqual(['heavy_swing']);
    expect(masteryPool(butcher({ classExp: { courier: 30 }, ...heavy }))).toEqual([]);
  });
  test('a node with early: reach brings reach classes forward', () => {
    const reachClass = Object.values(CLASSES).find((c) => c.tags.includes('reach') && c.mastery.active)!;
    const need = (nodes: string[]) => {
      const tree = { personal: 'takedown.mend', branches: ['scholar', 'guard', 'fisher'] as [string, string, string], hidden: 'h_iron_liver' };
      const universal = Object.fromEntries(nodes.map((n) => [n, 1]));
      for (let exp = 0; exp <= 5000; exp += 5) {
        const ch = butcher({ classExp: { [reachClass.id]: exp }, tree, universal });
        if (masteryPool(ch).includes(reachClass.mastery.active)) return exp;
      }
      return Infinity;
    };
    expect(need(['scholar_1'])).toBeLessThan(need([]));
  });
  test('a learned passive of an Advanced or Master form joins it, asleep in its own class', () => {
    const ch = butcher({ learned: ['cleave', 'cold_blood'] });
    expect(SKILLS.cold_blood.effect.kind).toBe('passive');
    expect(masteryHome('cold_blood')).toBe('butcher');
    expect(masteryPool(ch)).toEqual(['cold_blood']);
    expect(toggleMastery(ch, 'cold_blood').ok).toBe(true);
    expect(loadout(ch).mastery).toEqual([]);
    changeClass(ch, 'courier');
    expect(masteryPool(ch)).toEqual(['cold_blood']);
    expect(loadout(ch).mastery).toEqual(['cold_blood']);
  });
});

describe('in a fight', () => {
  test('sleeps in its own class and wakes in any other, never entering learned or loadout', () => {
    const ch = butcher({ mastered: ['butcher'] });
    expect(toggleMastery(ch, 'heavy_swing').ok).toBe(true);
    expect(activeSkills(ch)).toEqual(['cleave']);
    changeClass(ch, 'courier');
    expect(activeSkills(ch)).toContain('heavy_swing');
    expect(toUnit(ch, { x: 0, y: 0 }).skills).toContain('heavy_swing');
    changeClass(ch, 'butcher');
    expect(activeSkills(ch)).toEqual(['cleave']);
    for (const list of [ch.learned, ch.loadout ?? [], ...Object.values(ch.progress ?? {}).flatMap((p) => [p.learned, p.loadout ?? []])]) {
      expect(list).not.toContain('heavy_swing');
    }
  });
  test('flat bonuses of mastery passives do not stack; only the best one counts', () => {
    const ch = butcher({ classId: 'courier', learned: startOf('courier'), mastered: ['civilian', 'janitor'] });
    const bare = effectiveStats(ch).move;
    expect(toggleMastery(ch, 'jog').ok).toBe(true);
    expect(toggleMastery(ch, 'soft_soles').ok).toBe(true);
    expect(effectiveStats(ch).move).toBe(bare + 1);
  });
  test('a passive with a condition still works as a tactic', () => {
    const ch = veteran();
    toggleMastery(ch, 'iron_gut');
    expect(toUnit(ch, { x: 0, y: 0 }).tactics).toContainEqual({ when: 'wounded', dmg: 2 });
  });
  test('a tech skill stays magic in another class', () => {
    expect(SKILLS.taser_dart.effect).toMatchObject({ magic: true });
  });
});

describe('slots', () => {
  test('three of them, one more with Open Mind, and only what has been mastered', () => {
    const ch = veteran();
    expect(masterySlots(ch)).toBe(balance.mastery.slots);
    expect(toggleMastery(ch, 'kick')).toEqual({ ok: false, error: 'not mastered yet' });
    ['heavy_swing', 'iron_gut', 'skillet_fling'].forEach((id) => expect(toggleMastery(ch, id).ok).toBe(true));
    expect(toggleMastery(ch, 'light_feet')).toEqual({ ok: false, error: 'no free slot: take something out first' });
    expect(toggleMastery(ch, 'iron_gut').ok).toBe(true); // taken out
    expect(chosenMastery(ch)).toEqual(['heavy_swing', 'skillet_fling']);
  });
  test('after a respec the fourth choice is kept but does not work', () => {
    const ch = veteran({ tree: { personal: 'takedown.mend', branches: ['scholar', 'guard', 'fisher'], hidden: 'h_iron_liver' }, universal: { scholar_2: 1 } });
    const fourth = ['heavy_swing', 'iron_gut', 'skillet_fling', 'light_feet'];
    fourth.forEach((id) => expect(toggleMastery(ch, id).ok).toBe(true));
    const working = (n: number) => chosenMastery(ch).slice(0, n).filter((id) => masteryHome(id) !== ch.classId);
    expect(loadout(ch).mastery).toEqual(working(4));
    ch.universal = {}; // what a respec does
    expect(chosenMastery(ch)).toHaveLength(4);
    expect(loadout(ch).mastery).toEqual(working(3));
    ch.universal = { scholar_2: 1 };
    expect(loadout(ch).mastery).toEqual(working(4));
  });
});

describe('during a run', () => {
  const win = (run: Run) => {
    while (run.current().kind !== 'combat') {
      if (run.options().length) run.choose(run.options()[0]);
      else run.leaveCamp();
    }
    expect(run.startCombat().ok).toBe(true);
    run.combat!.units.filter((u) => u.side === 'enemy').forEach((u) => (u.hp = 0));
    run.finishCombat('won');
  };
  test('a new rank fills a free slot and never pushes anything out', () => {
    const run = startRun(newMeta(1).roster, 3);
    const [a, b] = run.roster;
    a.classExp = { [a.classId]: 69 };
    b.classExp = { [b.classId]: 69 };
    b.mastered = ['butcher', 'courier'];
    b.mastery = ['heavy_swing', 'iron_gut', 'skillet_fling'];
    win(run);
    expect(a.mastery).toEqual([CLASSES[a.classId].mastery.active]);
    expect(b.mastery).toEqual(['heavy_swing', 'iron_gut', 'skillet_fling']);
  });
  test('a class mastered across runs fills free slots too', () => {
    const ch = butcher({ classWins: { butcher: balance.masteryWins - 1 } });
    recordCombatWin(newMeta(1), ch);
    expect(ch.mastery).toEqual(['heavy_swing', 'iron_gut']);
  });
  test('a new run keeps the choices still in the pool and empties the old slot', () => {
    const meta = newMeta(1);
    const [a, b] = meta.roster;
    Object.assign(a, { mastered: ['butcher'], mastery: ['heavy_swing', 'skillet_fling'], classExp: { courier: 70 } });
    Object.assign(b, { mastered: ['courier'], inherited: 'skillet_fling' });
    startRun(meta.roster, 1);
    expect(a.mastery).toEqual(['heavy_swing']);
    expect(b.mastery).toEqual(['skillet_fling']);
    expect([a.inherited, b.inherited]).toEqual([null, null]);
    expect(load(serialize(meta)).roster[0].mastery).toEqual(['heavy_swing']);
  });
  test('slots are changed at camp only', () => {
    const run = startRun(newMeta(1).roster, 1);
    const ch = run.roster[0];
    ch.mastered = ['butcher'];
    expect(run.toggleMastery('nobody', 'heavy_swing').ok).toBe(false);
    expect(run.toggleMastery(ch.id, 'heavy_swing').ok).toBe(true);
    run.leaveCamp();
    expect(run.toggleMastery(ch.id, 'heavy_swing').ok).toBe(false);
  });
});

describe('old and broken saves', () => {
  test('what was inherited is the first mastery choice, without tag or attribute', () => {
    const meta = newMeta(1);
    Object.assign(meta.roster[0], { classId: 'fisherman', learned: ['hook'], discovered: ['civilian', 'fisherman'], inherited: 'kick', mastered: ['civilian'] });
    const ch = load(serialize(meta)).roster[0];
    expect(loadout(ch).mastery).toEqual(['kick']);
    expect(toggleMastery(ch, 'kick').ok).toBe(true); // taking it out sticks
    expect(loadout(ch).mastery).toEqual([]);
  });
  test('anything unknown is skipped and never costs the save', () => {
    const meta = newMeta(1);
    meta.renown = 9;
    for (const [inherited, mastery] of [['cleave', undefined], ['gone', 'junk'], [null, ['gone', 4]]] as const) {
      Object.assign(meta.roster[0], { inherited, mastery });
      const back = load(serialize(meta));
      expect(back.renown).toBe(9);
      expect(loadout(back.roster[0]).mastery).toEqual([]);
      expect(activeSkills(back.roster[0]).every((s) => SKILLS[s])).toBe(true);
    }
  });
});

function startOf(classId: string) {
  return CLASSES[classId].skills.filter((s) => s.start).map((s) => s.id);
}
