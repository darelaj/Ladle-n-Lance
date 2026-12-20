import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { UNIVERSAL } from '../data/universal';
import { effectiveStats, newCharacter, toUnit } from './character';
import type { Character } from './character';
import { createCombat } from './combat';
import { Grid } from './grid';
import { newMeta, respecUniversal } from './meta';
import { BRANCHES, FLAWS } from '../data/trees';
import { startRun } from './run';
import { load } from './save';
import type { Unit } from './types';
import { isRevealed, spendUniversalPoint, universalState, universalTree } from './universal';

const flat = { tubuh: 1, tenaga: 1, kelincahan: 1, akal: 1, nyali: 1, bakat: 1 };
/** A tree with these three branches and this hidden node. */
const tree = (branches: string[] = ['brawler', 'guard', 'medic'], hidden = 'h_iron_liver') =>
  ({ personal: 'takedown.mend', branches: branches as [string, string, string], hidden });
const rich = (over: Partial<Character> = {}) => newCharacter('c', 'C', { universalPoints: 50, tree: tree(), ...over });
const ids = (ch: Character) => universalTree(ch).map((n) => n.id);
const take = (ch: Character, ...nodes: string[]) => nodes.forEach((id) => expect(spendUniversalPoint(ch, id).ok).toBe(true));
const at = { x: 0, y: 0 };

describe('the tree of one character', () => {
  test('its three branches, the flaw of its trait and its hidden node', () => {
    const ch = rich({ trait: 'brave' });
    expect(ids(ch)).toEqual([...['brawler', 'guard', 'medic'].flatMap((b) => BRANCHES[b].nodes), FLAWS.brave, 'h_iron_liver']);
    expect(spendUniversalPoint(ch, 'fisher_1').ok).toBe(false); // someone else's
    expect(universalTree(rich({ tree: undefined }))).toEqual([]);
  });
  test('a branch is taken from its root up', () => {
    const ch = rich();
    expect(universalState(ch, 'medic_2')).toBe('locked');
    take(ch, 'medic_1', 'medic_2');
  });
  test('deeds and mastery reveal hidden nodes', () => {
    const ch = rich();
    expect(isRevealed(ch, UNIVERSAL.h_iron_liver)).toBe(false);
    expect(spendUniversalPoint(ch, 'h_iron_liver').ok).toBe(false);
    ch.events.suffer_status = 10;
    take(ch, 'h_iron_liver');
    const cook = rich({ tree: tree(undefined, 'h_comfort_food') });
    expect(spendUniversalPoint(cook, 'h_comfort_food').ok).toBe(false);
    cook.mastered.push('baker');
    take(cook, 'h_comfort_food');
  });
  test('one keystone across all three branches', () => {
    const ch = rich();
    take(ch, ...BRANCHES.brawler.nodes);
    take(ch, 'guard_1', 'guard_2');
    expect(universalState(ch, 'guard_3')).toBe('closed');
    expect(spendUniversalPoint(ch, 'guard_3').ok).toBe(false);
  });
});

describe('limits', () => {
  test('the tree alone stops at its caps; unknown nodes and too high levels are ignored', () => {
    const bare = effectiveStats(rich());
    // Pickpocket (+1) and Long Throw (+2) together go past the cap; a node of someone else's tree counts for nothing
    const all = rich({ trait: 'meticulous', tree: tree(['brawler', 'guard', 'thief']), universal: { thief_2: 99, flaw_long_throw: 99, medic_3: 1, gone: 5 } });
    const untouched = effectiveStats(rich({ trait: 'meticulous' }));
    expect(effectiveStats(all)).toMatchObject({ maxHp: untouched.maxHp, throwBonus: untouched.throwBonus + balance.universal.caps.throwBonus });
  });
  test('gear and relics may go past them, up to what the map can bear', () => {
    const ch = rich({ attrs: { ...flat, kelincahan: 40, bakat: 40 } });
    expect(effectiveStats(ch)).toMatchObject({ move: balance.statLimits.move, masteryWins: balance.statLimits.masteryWins });
  });
});

describe('in a fight', () => {
  const unit = (id: string, side: 'party' | 'enemy', x: number, y: number, over: Partial<Unit> = {}): Unit =>
    ({ id, side, pos: { x, y }, hp: 10, maxHp: 10, moved: false, acted: false, ...over });
  const floor = () => new Grid(Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => ({ kind: 'floor' as const, height: 0 }))), { party: [at], enemy: [{ x: 3, y: 3 }] });

  test('nodes reach the unit and add to its trait', () => {
    const u = toUnit(rich({ trait: 'careless', tree: tree(['cook', 'fisher', 'guard']), universal: { cook_1: 1, fisher_3: 1, cook_2: 1 } }), at);
    expect(u).toMatchObject({ frail: 2, wellBonus: 2, immune: ['burn'] });
    expect(u.tactics).toEqual([{ when: 'beside_water', dmg: 3 }]);
    expect(toUnit(rich({ trait: 'glutton', tree: tree(['cook', 'fisher', 'guard']), universal: { cook_1: 1 } }), at).wellBonus).toBe(4);
  });
  test('a keystone takes as well as gives', () => {
    const bare = effectiveStats(rich());
    expect(effectiveStats(rich({ universal: { guard_3: 1 } }))).toMatchObject({ reflect: true, move: bare.move - 1 });
    expect(effectiveStats(rich({ universal: { brawler_3: 1 } })).maxHp).toBe(bare.maxHp - 4);
  });
  test('immune units shrug a status off', () => {
    const c = createCombat(floor(), [unit('a', 'party', 0, 0, { immune: ['burn'] }), unit('e', 'enemy', 3, 3)]);
    c.afflict(c.units[0], 'burn');
    c.afflict(c.units[0], 'poison');
    expect(Object.keys(c.units[0].status ?? {})).toEqual(['poison']);
  });
  test('a good helper gets an ally up with more HP', () => {
    const c = createCombat(floor(), [unit('a', 'party', 0, 0, { aid: 0.3 }), unit('b', 'party', 1, 0), unit('e', 'enemy', 3, 3)]);
    c.damage(c.units[1], 10);
    expect(c.act('a', 'help', { x: 1, y: 0 }).ok).toBe(true);
    expect(c.units[1].hp).toBe(6);
  });
  test('a party node helps the whole party while its owner is in it', () => {
    const run = startRun(newMeta(3).roster, 3);
    run.leaveCamp();
    if (run.options().length) run.choose(run.options()[0]);
    Object.assign(run.roster[0], { tree: tree(undefined, 'h_demolition'), universal: { h_demolition: 1 } });
    expect(run.startCombat().ok).toBe(true);
    expect(run.combat!.mods.wallSlamBonus).toBe(1);
  });
});

describe('respec', () => {
  const setup = (renown: number) => {
    const meta = newMeta(1);
    const ch = meta.roster[0];
    Object.assign(ch, { universalPoints: 6, events: { suffer_status: 10 }, universal: {}, tree: tree() });
    take(ch, ...BRANCHES.brawler.nodes, 'guard_1', 'guard_2', 'h_iron_liver');
    meta.renown = renown;
    return { meta, ch };
  };
  test('costs renown, returns every point and reopens the keystones; what was revealed stays so', () => {
    const { meta, ch } = setup(balance.universal.respec + 1);
    expect(respecUniversal(meta, ch.id).ok).toBe(true);
    expect(meta.renown).toBe(1);
    expect(ch.universalPoints).toBe(6);
    expect(ch.universal).toEqual({});
    expect(universalState(ch, 'guard_3')).toBe('locked');
    expect(isRevealed(ch, UNIVERSAL.h_iron_liver)).toBe(true);
    expect(respecUniversal(meta, ch.id).ok).toBe(false); // nothing to give back
  });
  test('not without renown, and not during a run', () => {
    const poor = setup(balance.universal.respec - 1);
    expect(respecUniversal(poor.meta, poor.ch.id).ok).toBe(false);
    expect(poor.ch.universal.brawler_1).toBe(1);
    const { meta, ch } = setup(99);
    expect(respecUniversal(meta, ch.id, startRun(meta.roster, 1)).ok).toBe(false);
    expect(meta.renown).toBe(99);
  });
});

test('a node this version does not know never costs the player the save', () => {
  const meta = newMeta(1);
  meta.renown = 9;
  meta.roster[0].universal = { body: 9, gone: 2 };
  expect(load(JSON.stringify(meta)).renown).toBe(9);
});
