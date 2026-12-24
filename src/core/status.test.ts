import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { CLASSES } from '../data/classes';
import { GEAR } from '../data/gear';
import { recordEvent } from './classes';
import { ENEMIES } from '../data/enemies';
import { ENCOUNTERS } from '../data/encounters';
import { THEMES } from '../data/themes';
import { RECRUITS, starterRoster } from '../data/recruits';
import { TRAITS } from '../data/traits';
import { effectiveStats, newCharacter, toUnit } from './character';
import { createCombat } from './combat';
import { parseMap } from './grid';
import type { Unit } from './types';

const grid = (rows: string[], heights?: string[]) => parseMap(rows, { min: 1, max: 11 }, heights);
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
  test('an enemy blow names who strikes, from where and at whom, once per turn', () => {
    const c = createCombat(grid(['......']), [u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)]);
    c.endPartyTurn();
    expect(c.takeFx().filter((f) => f.type === 'attack')).toEqual([{ type: 'attack', id: 'e', from: { x: 1, y: 0 }, to: { x: 0, y: 0 } }]);
  });
  test('a thrower swings before its shot flies, and an enemy with nobody in reach does not swing', () => {
    const c = createCombat(grid(['......']), [u('a', 'party', 0, 0), u('t', 'enemy', 3, 0, { range: 4, move: 0 })]);
    c.endPartyTurn();
    expect(c.takeFx().map((f) => f.type).slice(0, 2)).toEqual(['attack', 'shot']);
    const far = createCombat(grid(['......']), [u('a', 'party', 0, 0), u('e', 'enemy', 5, 0, { move: 0 })]);
    far.endPartyTurn();
    expect(far.takeFx().some((f) => f.type === 'attack')).toBe(false);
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
    expect(types).toEqual(['move', 'attack', 'hit']);
    expect(c.takeFx()).toEqual([]);
    c.act('a', 'push', { x: 1, y: 0 });
    expect(c.takeFx()).toContainEqual({ type: 'slide', id: 'e', from: { x: 1, y: 0 }, to: { x: 3, y: 0 } });
  });
});

describe('baker and apothecary', () => {
  test('baker heal restores ally or self HP and cleanse removes bad statuses', () => {
    const c = createCombat(grid(['.....']), [
      u('a', 'party', 0, 0, { hp: 10, maxHp: 20, skills: ['warm_loaf', 'herbal_bun'] }),
      u('b', 'party', 1, 0, { hp: 12, maxHp: 20, status: { poison: 2, burn: 1 } }),
      u('e', 'enemy', 4, 0),
    ]);
    expect(c.act('a', 'warm_loaf', { x: 0, y: 0 }).ok).toBe(true); // self-heal
    expect(unit(c, 'a').hp).toBeGreaterThan(10);
    c.endPartyTurn();
    const beforeHeal = unit(c, 'b').hp;
    expect(c.act('a', 'herbal_bun', { x: 1, y: 0 }).ok).toBe(true); // ally heal + cleanse
    expect(unit(c, 'b').hp).toBe(beforeHeal + 3);
    expect(unit(c, 'b').status).toEqual({});
  });

  test('apothecary skills inflict status; dazed enemy skips attack; bosses resist dazed but take poison', () => {
    const c = createCombat(grid(['.....']), [
      u('a', 'party', 0, 0, { hp: 20, skills: ['dizzy_dust', 'bitter_vial'] }),
      u('e', 'enemy', 1, 0, { hp: 20 }),
    ]);
    expect(c.act('a', 'dizzy_dust', { x: 1, y: 0 }).ok).toBe(true);
    expect(unit(c, 'e').status?.dazed).toBe(1);
    c.endPartyTurn();
    expect(unit(c, 'a').hp).toBe(20); // dazed enemy did not attack

    expect(ENEMIES.boss.resist).toBe(1);
    expect(ENEMIES.boss2.resist).toBe(1);
    expect(ENEMIES.boss3.resist).toBe(1);

    const b = createCombat(grid(['.....']), [
      u('a', 'party', 0, 0, { hp: 20, skills: ['dizzy_dust', 'bitter_vial'] }),
      u('boss1', 'enemy', 1, 0, { hp: 50, resist: ENEMIES.boss.resist }),
    ]);
    expect(b.act('a', 'dizzy_dust', { x: 1, y: 0 }).ok).toBe(true);
    expect(unit(b, 'boss1').status?.dazed).toBeUndefined(); // resisted
    b.endPartyTurn();
    expect(b.act('a', 'bitter_vial', { x: 1, y: 0 }).ok).toBe(true);
    expect(unit(b, 'boss1').status?.poison).toBe(1); // 2 - 1 resist
  });

  test('baker and apothecary unlock via combat events and have class gear', () => {
    const c = createCombat(grid(['.....']), [
      u('a', 'party', 0, 0),
      u('b', 'party', 1, 0),
      u('e', 'enemy', 2, 0, { inflicts: 'poison' }),
    ]);
    c.endPartyTurn();
    expect(c.events.some((e) => e.unitId === 'a' && e.event === 'end_turn_beside_ally')).toBe(true);
    expect(c.events.some((e) => e.unitId === 'b' && e.event === 'suffer_status')).toBe(true);

    const ch = newCharacter('c1', 'Sally');
    expect(CLASSES.baker.mods?.damage).toBe(-1);
    expect(CLASSES.apothecary.mods?.maxHp).toBe(-2);
    for (let i = 0; i < 3; i++) recordEvent(ch, 'end_turn_beside_ally');
    for (let i = 0; i < 2; i++) recordEvent(ch, 'suffer_status');
    expect(ch.discovered).toContain('baker');
    expect(ch.discovered).toContain('apothecary');

    expect(GEAR.rolling_pin?.fits).toBe('baker');
    expect(GEAR.oven_mitts?.fits).toBe('baker');
    expect(GEAR.mortar?.fits).toBe('apothecary');
    expect(GEAR.herbal_satchel?.fits).toBe('apothecary');
  });

  test('smith and courier unlock via throw_prop and high_ground_hit events and have class gear', () => {
    const cHigh = createCombat(grid(['...'], ['100']), [
      u('a', 'party', 0, 0),
      u('e', 'enemy', 1, 0),
    ]);
    expect(cHigh.act('a', 'attack', { x: 1, y: 0 }).ok).toBe(true);
    expect(cHigh.events.some((e) => e.unitId === 'a' && e.event === 'high_ground_hit')).toBe(true);

    const cThrow = createCombat(
      grid(['....']),
      [u('a', 'party', 0, 0), u('e', 'enemy', 3, 0)],
      [{ id: 'b1', kind: 'barrel', pos: { x: 1, y: 0 } }],
    );
    expect(cThrow.act('a', 'throw', { x: 2, y: 0 }).ok).toBe(true);
    expect(cThrow.events.some((e) => e.unitId === 'a' && e.event === 'throw_prop')).toBe(true);

    expect(GEAR.forging_hammer?.fits).toBe('smith');
    expect(GEAR.messenger_cap?.fits).toBe('courier');
  });

  test('villain mechs (dread_mech and dread_suit) exist in ENEMIES and appear in Area 2-3 encounters', () => {
    expect(ENEMIES.dread_mech).toBeDefined();
    expect(ENEMIES.dread_mech.inflicts).toBe('burn');
    expect(ENEMIES.dread_mech.resist).toBe(1);
    expect(ENEMIES.dread_mech.range).toBe(3);

    expect(ENEMIES.dread_suit).toBeDefined();
    expect(ENEMIES.dread_suit.inflicts).toBe('dazed');
    expect(ENEMIES.dread_suit.resist).toBe(1);
    expect(ENEMIES.dread_suit.hp).toBeGreaterThanOrEqual(32);

    const encs = Object.values(ENCOUNTERS);
    expect(encs.some((e) => e.enemies.includes('dread_mech'))).toBe(true);
    expect(encs.some((e) => e.enemies.includes('dread_suit'))).toBe(true);
  });

  test('Area 4 Iron Foundry has boss4 (Artillery Overlord), scrap_drone, and Foundry gear', () => {
    expect(ENEMIES.boss4).toMatchObject({ hp: 90, move: 2, range: 6, inflicts: 'burn', resist: 1 });
    expect(ENEMIES.scrap_drone).toMatchObject({ hp: 12, move: 4, range: 3, inflicts: 'dazed' });
    expect((THEMES as Record<string, { layout: string }>).foundry?.layout).toBe('foundry');
    expect(GEAR.slag_shield?.fits).toBe('juggernaut');
    expect(GEAR.tesla_coil?.fits).toBe('android');

    const b4 = ENCOUNTERS.boss4;
    expect(b4).toBeDefined();
    expect(b4.enemies).toContain('boss4');
    expect(b4.enemies).toContain('dread_mech');
    expect(b4.enemies).toContain('dread_suit');
    expect(Object.values(ENCOUNTERS).some((e) => e.enemies.includes('scrap_drone'))).toBe(true);
  });

  test('goblin, orc, ogre enemies and forest, magical_forest, swamp themes exist in data and encounters', () => {
    expect(ENEMIES.goblin).toMatchObject({ hp: 10, move: 4, range: 3, inflicts: 'poison' });
    expect(ENEMIES.orc).toMatchObject({ hp: 20, move: 3, damage: 4 });
    expect(ENEMIES.ogre).toMatchObject({ hp: 36, move: 2, damage: 6, inflicts: 'dazed', resist: 1 });

    const themes = THEMES as Record<string, { layout: string }>;
    expect(themes.forest?.layout).toBe('forest');
    expect(themes.magical_forest?.layout).toBe('magical_forest');
    expect(themes.swamp?.layout).toBe('swamp');

    const encs = Object.values(ENCOUNTERS);
    expect(encs.some((e) => e.enemies.includes('goblin'))).toBe(true);
    expect(encs.some((e) => e.enemies.includes('orc'))).toBe(true);
    expect(encs.some((e) => e.enemies.includes('ogre'))).toBe(true);
  });
});
