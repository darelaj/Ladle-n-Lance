import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { UNIVERSAL } from '../data/universal';
import { effectiveStats, newCharacter, toUnit } from './character';
import type { Character } from './character';
import { createCombat } from './combat';
import { Grid } from './grid';
import { newMeta, respecUniversal } from './meta';
import { startRun } from './run';
import { load } from './save';
import type { Unit } from './types';
import { bestAttr, isRevealed, spendUniversalPoint, universalState, universalTree } from './universal';

const flat = { tubuh: 1, tenaga: 1, kelincahan: 1, akal: 1, nyali: 1, bakat: 1 };
const rich = (over: Partial<Character> = {}) => newCharacter('c', 'C', { universalPoints: 50, ...over });
const ids = (ch: Character) => universalTree(ch).map((n) => n.id);
const at = { x: 0, y: 0 };

describe('the tree of one character', () => {
  test('everyone has the shared nodes and one keystone of their own, set by their best attribute', () => {
    const strong = rich({ attrs: { ...flat, tenaga: 4 } });
    const witty = rich({ attrs: { ...flat, akal: 4 } });
    expect(bestAttr(strong)).toBe('tenaga');
    expect(ids(strong)).toContain('wrecking_ball');
    expect(ids(witty)).toContain('tidecaller');
    expect(ids(witty)).not.toContain('wrecking_ball');
    expect(ids(strong).length).toBe(ids(witty).length);
    spendUniversalPoint(witty, 'wit');
    expect(spendUniversalPoint(witty, 'wrecking_ball').ok).toBe(false); // someone else's
    expect(spendUniversalPoint(witty, 'tidecaller').ok).toBe(true);
  });
  test('a branch opens from either neighbour', () => {
    const ch = rich();
    expect(universalState(ch, 'first_aid')).toBe('locked');
    expect(spendUniversalPoint(ch, 'first_aid').ok).toBe(false);
    spendUniversalPoint(ch, 'talent');
    expect(spendUniversalPoint(ch, 'first_aid').ok).toBe(true);
    const other = rich();
    spendUniversalPoint(other, 'nerve');
    expect(universalState(other, 'first_aid')).toBe('ready');
  });
  test('deeds and mastery reveal hidden nodes', () => {
    const ch = rich();
    spendUniversalPoint(ch, 'nerve');
    spendUniversalPoint(ch, 'first_aid');
    expect(isRevealed(ch, UNIVERSAL.iron_liver)).toBe(false);
    expect(spendUniversalPoint(ch, 'iron_liver').ok).toBe(false);
    ch.events.suffer_status = 10;
    expect(spendUniversalPoint(ch, 'iron_liver').ok).toBe(true);
    expect(spendUniversalPoint(ch, 'comfort_food').ok).toBe(false);
    ch.mastered.push('baker');
    expect(spendUniversalPoint(ch, 'comfort_food').ok).toBe(true);
  });
  test('only one keystone', () => {
    const ch = rich();
    ['body', 'force', 'talent'].forEach((id) => spendUniversalPoint(ch, id));
    expect(spendUniversalPoint(ch, 'berserker').ok).toBe(true);
    expect(universalState(ch, 'mirror_guard')).toBe('closed');
    expect(spendUniversalPoint(ch, 'mirror_guard').ok).toBe(false);
  });
});

describe('limits', () => {
  test('the tree alone stops at its caps; unknown nodes and too high levels are ignored', () => {
    const bare = effectiveStats(rich());
    const plain = universalTree(rich()).filter((n) => !n.keystone).map((n) => n.id);
    const all = rich({ universal: { ...Object.fromEntries(plain.map((id) => [id, 99])), gone: 5 } });
    const caps = balance.universal.caps;
    // the spokes now add growth, not flat numbers, and Move waits for level 5
    expect(effectiveStats(all)).toMatchObject({ maxHp: bare.maxHp, move: bare.move, damage: bare.damage, throwBonus: bare.throwBonus, resist: bare.resist });
    expect(effectiveStats({ ...all, exp: 400 }).move).toBe(bare.move + caps.move);
    expect(effectiveStats({ ...all, exp: 400 }).throwBonus).toBe(bare.throwBonus + caps.throwBonus);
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
    const u = toUnit(rich({ trait: 'careless', universal: { big_appetite: 1, tidecaller: 1, fire_eater: 1 } }), at);
    expect(u).toMatchObject({ frail: 2, wellBonus: 2, immune: ['burn'] });
    expect(u.tactics).toEqual([{ when: 'beside_water', dmg: 3 }]);
    expect(toUnit(rich({ trait: 'glutton', universal: { big_appetite: 1 } }), at).wellBonus).toBe(4);
  });
  test('a keystone takes as well as gives', () => {
    const bare = effectiveStats(rich());
    expect(effectiveStats(rich({ universal: { mirror_guard: 1 } }))).toMatchObject({ reflect: true, move: bare.move - 1 });
    expect(effectiveStats(rich({ universal: { berserker: 1 } })).maxHp).toBe(bare.maxHp - 4);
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
    run.roster[0].universal = { wrecking_crew: 1 };
    expect(run.startCombat().ok).toBe(true);
    expect(run.combat!.mods.wallSlamBonus).toBe(1);
  });
});

describe('respec', () => {
  const setup = (renown: number) => {
    const meta = newMeta(1);
    const ch = meta.roster[0];
    Object.assign(ch, { universalPoints: 6, events: { suffer_status: 10 }, universal: {} });
    ['body', 'body', 'force', 'berserker', 'nerve', 'iron_liver'].forEach((id) => expect(spendUniversalPoint(ch, id).ok).toBe(true));
    meta.renown = renown;
    return { meta, ch };
  };
  test('costs renown, returns every point and reopens the keystones; what was revealed stays so', () => {
    const { meta, ch } = setup(balance.universal.respec + 1);
    expect(respecUniversal(meta, ch.id).ok).toBe(true);
    expect(meta.renown).toBe(1);
    expect(ch.universalPoints).toBe(6);
    expect(ch.universal).toEqual({});
    expect(universalState(ch, 'mirror_guard')).toBe('locked');
    expect(isRevealed(ch, UNIVERSAL.iron_liver)).toBe(true);
    expect(respecUniversal(meta, ch.id).ok).toBe(false); // nothing to give back
  });
  test('not without renown, and not during a run', () => {
    const poor = setup(balance.universal.respec - 1);
    expect(respecUniversal(poor.meta, poor.ch.id).ok).toBe(false);
    expect(poor.ch.universal.body).toBe(2);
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
