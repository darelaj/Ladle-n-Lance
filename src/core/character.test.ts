import { describe, expect, test } from 'vitest';
import { GEAR } from '../data/gear';
import { UNIVERSAL } from '../data/universal';
import { CLASSES } from '../data/classes';
import { effectiveStats, equip, newCharacter, toUnit } from './character';
import { growthChance } from './growth';
import { spendUniversalPoint } from './universal';
import { learnSkill } from './classes';

const tree = { personal: 'takedown.mend', branches: ['brawler', 'guard', 'medic'] as [string, string, string], hidden: 'h_iron_liver' };
const withPoints = (n: number, over = {}) => newCharacter('c', 'Sally', { universalPoints: n, tree, ...over });
const attrs = (o: Partial<ReturnType<typeof newCharacter>['attrs']>) => ({ tubuh: 1, tenaga: 1, kelincahan: 1, akal: 1, nyali: 1, bakat: 1, ...o });

describe('universal tree', () => {
  test('an upgrade adds a small value, costs a point, and stops at its level cap', () => {
    const ch = withPoints(10);
    const before = growthChance(ch, 'str');
    expect(spendUniversalPoint(ch, 'brawler_1').ok).toBe(true);
    expect(growthChance(ch, 'str')).toBe(before + 10);
    expect(ch.universalPoints).toBe(9);
    for (let i = 1; i < UNIVERSAL.brawler_1.maxLevel; i++) expect(spendUniversalPoint(ch, 'brawler_1').ok).toBe(true);
    const spent = ch.universalPoints;
    expect(spendUniversalPoint(ch, 'brawler_1').ok).toBe(false);
    expect(ch.universalPoints).toBe(spent); // a refused upgrade costs nothing
    expect(ch.universal.brawler_1).toBe(UNIVERSAL.brawler_1.maxLevel);
  });
  test('needs a point, and a real node', () => {
    expect(spendUniversalPoint(withPoints(0), 'brawler_1').ok).toBe(false);
    expect(spendUniversalPoint(withPoints(1), 'nope').ok).toBe(false);
  });
  test('the same upgrade leaves characters with different starting attributes different', () => {
    const sally = withPoints(1, { attrs: attrs({ akal: 4, tubuh: 1 }) });
    const bob = withPoints(1, { attrs: attrs({ tenaga: 4 }) });
    spendUniversalPoint(sally, 'brawler_1');
    spendUniversalPoint(bob, 'brawler_1');
    expect(growthChance(bob, 'str')).toBeGreaterThan(growthChance(sally, 'str'));
  });
  test('every attribute has a node', () => {
    expect(new Set(Object.values(UNIVERSAL).map((n) => n.attr))).toEqual(new Set(['tubuh', 'tenaga', 'kelincahan', 'akal', 'nyali', 'bakat']));
  });
});

describe('gear', () => {
  test('about ten pieces, every slot covered, one frying pan that reflects', () => {
    const all = Object.values(GEAR);
    expect(all.length).toBeGreaterThanOrEqual(10);
    (['tool', 'clothes', 'charm'] as const).forEach((s) => expect(all.some((g) => g.slot === s)).toBe(true));
    expect(GEAR.frying_pan.mods.reflect).toBe(true);
    all.forEach((g) => g.fits && expect(CLASSES[g.fits]).toBeDefined());
  });
  test('rejects a second item in the same slot and unknown gear', () => {
    const ch = newCharacter('c', 'Sally');
    expect(equip(ch, 'cleaver').ok).toBe(true);
    expect(equip(ch, 'wrench').ok).toBe(false);
    expect(ch.gear.tool).toBe('cleaver');
    expect(equip(ch, 'nope').ok).toBe(false);
  });
  test('matching class gives an extra bonus', () => {
    const civ = newCharacter('a', 'A');
    const butcher = newCharacter('b', 'B', { classId: 'butcher', discovered: ['civilian', 'butcher'], learned: ['cleave'] });
    equip(civ, 'cleaver');
    equip(butcher, 'cleaver');
    expect(effectiveStats(butcher).damage).toBeGreaterThan(effectiveStats(civ).damage);
  });
});

describe('effectiveStats', () => {
  test('class passives and class weaknesses count', () => {
    const ch = newCharacter('c', 'Sally');
    const base = effectiveStats(ch).maxHp;
    ch.classPoints = 1;
    learnSkill(ch, 'grit');
    expect(effectiveStats(ch).maxHp).toBe(base + 2);
    const butcher = newCharacter('b', 'B', { classId: 'butcher', learned: ['cleave'] });
    expect(effectiveStats(butcher).move).toBe(effectiveStats(newCharacter('x', 'X')).move - 1);
  });
  test('never drops below 1 move or 1 hp', () => {
    const s = effectiveStats(newCharacter('c', 'C', { classId: 'butcher', learned: ['cleave'], attrs: attrs({ tubuh: 0 }) }));
    expect(s.move).toBeGreaterThanOrEqual(1);
    expect(s.maxHp).toBeGreaterThanOrEqual(1);
  });
  test('toUnit carries stats and usable skills into combat', () => {
    const ch = newCharacter('c', 'Sally');
    const unit = toUnit(ch, { x: 1, y: 2 });
    expect(unit).toMatchObject({ id: 'c', side: 'party', pos: { x: 1, y: 2 }, hp: effectiveStats(ch).maxHp, skills: ['strike', 'shove'] });
  });
  test('toUnit carries the tags of the class in use', () => {
    const butcher = newCharacter('b', 'B', { classId: 'butcher' });
    expect(toUnit(butcher, { x: 0, y: 0 }).tags).toEqual(CLASSES.butcher.tags);
  });
});
