import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { ENEMIES } from '../data/enemies';
import { RECRUITS, starterRoster } from '../data/recruits';
import { TRAITS } from '../data/traits';
import { effectiveStats, newCharacter, toUnit } from './character';
import { createCombat } from './combat';
import { parseMap } from './grid';
import type { Unit } from './types';

const grid = (rows: string[]) => parseMap(rows, { min: 1, max: 11 });
const u = (id: string, side: Unit['side'], x: number, y: number, over: Partial<Unit> = {}): Unit => ({
  id, side, pos: { x, y }, hp: 20, maxHp: 20, moved: false, acted: false, ...over,
});
const unit = (c: ReturnType<typeof createCombat>, id: string) => c.units.find((x) => x.id === id)!;
const biter = (inflicts: Unit['inflicts'], over: Partial<Unit> = {}) => u('e', 'enemy', 1, 0, { inflicts, ...over });
const { poison, burn, dazed } = balance.status;

describe('statuses', () => {
  test('poison hurts at the end of each of the party turns that follow, then wears off', () => {
    const c = createCombat(grid(['.....']), [u('a', 'party', 0, 0), biter('poison', { damage: 0 })]);
    c.endPartyTurn();
    expect(unit(c, 'a').status).toEqual({ poison: poison.turns });
    unit(c, 'e').prone = true; // no more bites
    const before = unit(c, 'a').hp;
    for (let i = 0; i < poison.turns; i++) { unit(c, 'e').prone = true; c.endPartyTurn(); }
    expect(unit(c, 'a').hp).toBe(before - poison.turns * poison.damage);
    expect(unit(c, 'a').status).toEqual({});
  });
  test('standing in water puts a burn out', () => {
    const c = createCombat(grid(['~....']), [u('a', 'party', 0, 0, { status: { burn: burn.turns } }), u('e', 'enemy', 4, 0, { prone: true })]);
    c.endPartyTurn();
    expect(unit(c, 'a').hp).toBe(20);
    expect(unit(c, 'a').status).toEqual({});
  });
  test('dazed takes the action of the next turn, not the move', () => {
    const c = createCombat(grid(['.....']), [u('a', 'party', 0, 0), biter('dazed')]);
    c.endPartyTurn();
    expect(c.actTargets('a', 'attack')).toEqual([]);
    expect(c.act('a', 'attack', { x: 1, y: 0 })).toEqual({ ok: false, error: 'dazed' });
    expect(unit(c, 'a').moved).toBe(false);
    unit(c, 'e').prone = true;
    c.endPartyTurn();
    expect(c.actTargets('a', 'attack')).toHaveLength(1);
  });
  test('resist shortens a status, and enough of it stops one', () => {
    const c = createCombat(grid(['.....']), [u('a', 'party', 0, 0, { resist: 1 }), biter('poison')]);
    c.endPartyTurn();
    expect(unit(c, 'a').status).toEqual({ poison: poison.turns - 1 });
    const d = createCombat(grid(['.....']), [u('a', 'party', 0, 0, { resist: dazed.turns }), biter('dazed')]);
    d.endPartyTurn();
    expect(unit(d, 'a').status ?? {}).toEqual({});
    expect(d.actTargets('a', 'attack')).toHaveLength(1);
  });
  test('the well washes statuses away', () => {
    const c = createCombat(grid(['W....']), [u('a', 'party', 1, 0, { hp: 5, status: { poison: 2, burn: 2 } }), u('e', 'enemy', 4, 0)]);
    expect(c.act('a', 'use_well', { x: 0, y: 0 }).ok).toBe(true);
    expect(unit(c, 'a').status).toEqual({});
  });
});

describe('ranged enemies and reflecting', () => {
  const thrower = (x: number, over: Partial<Unit> = {}) => u('t', 'enemy', x, 0, { range: 4, move: 0, damage: 0, inflicts: 'burn', ...over });

  test('hits from a distance and can set alight', () => {
    const c = createCombat(grid(['......']), [u('a', 'party', 0, 0), thrower(3)]);
    c.endPartyTurn();
    expect(unit(c, 'a').hp).toBe(20 - balance.attackDamage);
    expect(unit(c, 'a').status).toEqual({ burn: burn.turns });
    expect(c.takeFx().some((f) => f.type === 'shot')).toBe(true);
  });
  test('steps back into range rather than closing in', () => {
    const c = createCombat(grid(['.......']), [u('a', 'party', 0, 0), thrower(1, { move: 3 })]);
    c.endPartyTurn();
    expect(unit(c, 't').pos).toEqual({ x: 4, y: 0 });
  });
  test('whatever is in the way takes the bottle', () => {
    const c = createCombat(grid(['......']), [u('a', 'party', 0, 0), thrower(4)], [{ id: 'b', kind: 'barrel', pos: { x: 2, y: 0 } }]);
    c.endPartyTurn();
    expect(unit(c, 'a').hp).toBe(20);
  });
  test('a reflecting unit sends it back', () => {
    const c = createCombat(grid(['......']), [u('a', 'party', 0, 0, { reflect: true }), thrower(3)]);
    c.endPartyTurn();
    expect(unit(c, 'a').hp).toBe(20);
    expect(unit(c, 'a').status ?? {}).toEqual({});
    expect(unit(c, 't').hp).toBe(20 - balance.attackDamage);
  });
  test('reflecting does nothing against a blow up close', () => {
    const c = createCombat(grid(['.....']), [u('a', 'party', 0, 0, { reflect: true }), u('e', 'enemy', 1, 0)]);
    c.endPartyTurn();
    expect(unit(c, 'a').hp).toBeLessThan(20);
  });
  test('the encounters have someone who throws', () => {
    expect(ENEMIES.thrower.range).toBeGreaterThan(1);
    expect(ENEMIES.thrower.inflicts).toBe('burn');
  });
});

describe('traits', () => {
  test('every crew member has a trait that does something', () => {
    for (const t of [...starterRoster().map((c) => c.trait), ...RECRUITS.map((r) => r.trait)]) {
      expect(TRAITS[t]?.text, t).toBeTruthy();
      expect(Object.keys({ ...TRAITS[t].mods, ...TRAITS[t].unit }).length, t).toBeGreaterThan(0);
    }
  });
  test('stat traits show up in the stats', () => {
    const plain = effectiveStats(newCharacter('a', 'A'));
    const brave = effectiveStats(newCharacter('a', 'A', { trait: 'brave' }));
    expect(brave.resist).toBe(plain.resist + 1);
    expect(toUnit(newCharacter('a', 'A', { trait: 'brave' }), { x: 0, y: 0 }).resist).toBe(brave.resist);
  });
  test('afraid of water: will not stop on water', () => {
    const me = u('a', 'party', 0, 0, { avoidsWater: true });
    const c = createCombat(grid(['.~...']), [me, u('e', 'enemy', 4, 0)]);
    expect(c.moveTargets('a')).not.toContainEqual({ x: 1, y: 0 });
    expect(c.moveTargets('a')).toContainEqual({ x: 2, y: 0 });
  });
  test('glutton drinks more, careless gets hurt more', () => {
    const c = createCombat(grid(['W....']), [u('a', 'party', 1, 0, { hp: 5, wellBonus: 2 }), u('e', 'enemy', 4, 0)]);
    c.act('a', 'use_well', { x: 0, y: 0 });
    expect(unit(c, 'a').hp).toBe(5 + balance.wellHeal + 2);
    const d = createCombat(grid(['.....']), [u('a', 'party', 0, 0, { frail: 1 }), u('e', 'enemy', 1, 0)]);
    d.endPartyTurn();
    expect(unit(d, 'a').hp).toBe(20 - balance.attackDamage - 1);
  });
});

describe('what happened, for the screen to play', () => {
  test('walking, hitting and being shoved are listed in order and handed out once', () => {
    const c = createCombat(grid(['......']), [u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)]);
    c.endPartyTurn();
    const types = c.takeFx().map((f) => f.type);
    expect(types).toEqual(['move', 'hit']);
    expect(c.takeFx()).toEqual([]);
    c.act('a', 'push', { x: 1, y: 0 });
    expect(c.takeFx()).toContainEqual({ type: 'slide', id: 'e', from: { x: 1, y: 0 }, to: { x: 3, y: 0 } });
  });
});
