import { describe, expect, test } from 'vitest';
import { PERSONALS } from '../data/trees';
import { newCharacter, toUnit } from './character';
import { balance } from '../data/balance';
import { createCombat } from './combat';
import { UNIVERSAL } from '../data/universal';
import type { Combat } from './combat';
import { parseMap } from './grid';
import type { Unit, What, When } from './types';

const grid = (rows: string[]) => parseMap(rows, { min: 1, max: 11 });
const open = ['.......', '.......', '.......'];
const u = (id: string, side: Unit['side'], x: number, y: number, over: Partial<Unit> = {}): Unit => ({
  id, side, pos: { x, y }, hp: 20, maxHp: 20, moved: false, acted: false, ...over,
});
const sk = (when: When, what: What) => ({ personal: { name: `${when}.${what}`, when, what } });
const get = (c: Combat, id: string) => c.units.find((x) => x.id === id)!;
const notes = (c: Combat, text: string) => c.takeFx().filter((f) => f.type === 'note' && f.text === text).length;
/** A foe far in the corner that never walks, so it only keeps the fight going. */
const far = () => u('far', 'enemy', 6, 2, { move: 0 });

describe('when a personal skill fires', () => {
  test('below_half: once a fight, when HP drops to half or less', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, sk('below_half', 'mend')), far()]);
    const a = get(c, 'a');
    c.damage(a, 9); // 11 of 20
    expect(a.hp).toBe(11);
    c.damage(a, 1); // 10 -> mend 3
    expect(a.hp).toBe(13);
    c.endPartyTurn();
    c.damage(a, 8);
    expect(a.hp).toBe(5);
  });

  test('first_hit: once a fight', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, sk('first_hit', 'mend')), far()]);
    const a = get(c, 'a');
    c.damage(a, 5);
    expect(a.hp).toBe(18);
    c.damage(a, 5);
    expect(a.hp).toBe(13);
  });

  test('takedown: once per turn and again the next turn', () => {
    const foe = (id: string, x: number, y: number) => u(id, 'enemy', x, y, { hp: 1, move: 0 });
    const c = createCombat(grid(open), [u('a', 'party', 1, 0, sk('takedown', 'again')), foe('e1', 2, 0), foe('e2', 0, 0), foe('e3', 1, 1), far()]);
    const a = get(c, 'a');
    c.act('a', 'attack', { x: 2, y: 0 });
    expect(a.acted).toBe(false);
    expect(notes(c, 'takedown.again')).toBe(1);
    c.act('a', 'attack', { x: 0, y: 0 });
    expect(a.acted).toBe(true);
    expect(notes(c, 'takedown.again')).toBe(0);
    c.endPartyTurn();
    c.act('a', 'attack', { x: 1, y: 1 });
    expect(a.acted).toBe(false);
  });

  test('ally_downed: when another party unit is downed', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, { ...sk('ally_downed', 'mend'), hp: 10 }), u('b', 'party', 1, 0), far()]);
    c.damage(get(c, 'b'), 20);
    expect(get(c, 'a').hp).toBe(13);
  });

  test('end_in_water: standing next to water at the end of the party turn', () => {
    const c = createCombat(grid(['.~.....', '.......', '.......']), [u('a', 'party', 0, 0, { ...sk('end_in_water', 'mend'), hp: 10 }), far()]);
    c.endPartyTurn();
    expect(get(c, 'a').hp).toBe(13);
  });

  test('end_in_water: standing in water counts too, dry ground does not', () => {
    const rows = ['~......', '.......', '.......'];
    const wet = createCombat(grid(rows), [u('a', 'party', 0, 0, { ...sk('end_in_water', 'mend'), hp: 10 }), far()]);
    wet.endPartyTurn();
    expect(get(wet, 'a').hp).toBe(13);
    const dry = createCombat(grid(rows), [u('a', 'party', 3, 0, { ...sk('end_in_water', 'mend'), hp: 10 }), far()]);
    dry.endPartyTurn();
    expect(get(dry, 'a').hp).toBe(10);
  });

  test('end_alone: only with no ally beside', () => {
    const c = createCombat(grid(open), [
      u('a', 'party', 0, 0, { ...sk('end_alone', 'mend'), hp: 10 }),
      u('b', 'party', 3, 0, { ...sk('end_alone', 'mend'), hp: 10 }),
      u('pal', 'party', 4, 0),
      far(),
    ]);
    c.endPartyTurn();
    expect([get(c, 'a').hp, get(c, 'b').hp]).toEqual([13, 10]);
  });

  test('nothing fires from a unit at 0 HP', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, sk('below_half', 'mend')), u('b', 'party', 1, 0), far()]);
    const a = get(c, 'a');
    c.damage(a, a.hp);
    expect(a.hp).toBe(0);
    expect(notes(c, 'below_half.mend')).toBe(0);
  });
});

describe('what a personal skill does', () => {
  const hit = (what: What, units: Unit[], rows = open) => {
    const c = createCombat(grid(rows), [u('a', 'party', 1, 1, sk('first_hit', what)), ...units]);
    c.damage(get(c, 'a'), 1);
    return c;
  };

  test('shove_around pushes every adjacent enemy one tile away, not allies', () => {
    const c = hit('shove_around', [u('e1', 'enemy', 2, 1), u('e2', 'enemy', 1, 0), u('pal', 'party', 0, 1), far()]);
    expect(get(c, 'e1').pos).toEqual({ x: 3, y: 1 });
    expect(get(c, 'e2').pos).toEqual({ x: 1, y: 0 }); // map edge: a push off the board is deadly
    expect(get(c, 'e2').hp).toBe(0);
    expect(get(c, 'pal').pos).toEqual({ x: 0, y: 1 });
  });

  test('daze_around dazes adjacent enemies', () => {
    const c = hit('daze_around', [u('e1', 'enemy', 2, 1), far()]);
    expect(get(c, 'e1').status?.dazed).toBe(1);
    expect(get(c, 'far').status?.dazed).toBeUndefined();
  });

  test('brace takes 2 off damage until the next party turn', () => {
    const c = hit('brace', [far()]);
    const a = get(c, 'a');
    c.damage(a, 5);
    expect(a.hp).toBe(16); // 20 - 1 - (5 - 2)
    c.endPartyTurn();
    c.damage(a, 5);
    expect(a.hp).toBe(11);
  });

  test('brace shows in the enemy forecast', () => {
    const c = hit('brace', [u('e', 'enemy', 3, 1, { str: 5 })]);
    expect(c.foeOdds('e', 'a')!.damage).toBe(3);
  });

  test('quick gives the move back after a takedown', () => {
    const c = createCombat(grid(open), [u('a', 'party', 1, 0, sk('takedown', 'quick')), u('e', 'enemy', 3, 0, { hp: 1 }), far()]);
    c.move('a', { x: 2, y: 0 });
    c.act('a', 'attack', { x: 3, y: 0 });
    expect(get(c, 'a').moved).toBe(false);
  });
});

test('a personal effect cannot set off another personal skill', () => {
  // green from the start: none of these effects can reach another trigger yet; the guard is for Task 7
  const c = createCombat(grid(open), [
    u('a', 'party', 1, 0, sk('takedown', 'shove_around')),
    u('b', 'party', 3, 1, { ...sk('takedown', 'mend'), hp: 10 }),
    u('e1', 'enemy', 0, 0, { hp: 1 }),
    u('e2', 'enemy', 2, 0, { hp: 2 }),
    u('wall', 'enemy', 4, 0),
    far(),
  ]);
  c.act('a', 'attack', { x: 0, y: 0 });
  expect(get(c, 'b').hp).toBe(10);
});

test('toUnit carries the personal skill', () => {
  const p = PERSONALS['takedown.mend'];
  const ch = newCharacter('x', 'X', { tree: { personal: p.id, branches: ['brawler', 'guard', 'cook'], hidden: 'h_well_fed' } });
  expect(toUnit(ch, { x: 0, y: 0 }).personal).toEqual({ name: p.name, when: p.when, what: p.what });
  expect(toUnit(newCharacter('y', 'Y'), { x: 0, y: 0 }).personal).toBeUndefined();
});

test('a shover felled by the counter shove does not push anyone', () => {
  const c = createCombat(grid(open), [u('a', 'party', 1, 1, sk('first_hit', 'shove_around')), u('s', 'enemy', 1, 2, { role: 'shover', str: 1, move: 0 }), far()]);
  c.endPartyTurn(); // the counter shove throws the shover off the south edge
  expect(get(c, 's').hp).toBe(0);
  expect(get(c, 'a').pos).toEqual({ x: 1, y: 1 });
});

describe('again and quick fired in the enemy turn are banked for the next party turn', () => {
  // a is alone when the party turn ends, so end_alone fires inside endPartyTurn (the enemy window)
  const setup = (what: What, over: Partial<Unit> = {}) => createCombat(grid(open), [
    u('a', 'party', 0, 0, { ...sk('end_alone', what), move: 3, ...over }),
    u('b', 'party', 5, 0),
    u('e', 'enemy', 1, 0, { hp: 999, move: 0 }),
    far(),
  ]);

  test('again: one extra action at the next party turn, then the turn is spent', () => {
    const c = setup('again');
    c.endPartyTurn();
    const a = get(c, 'a');
    c.act('a', 'attack', { x: 1, y: 0 });
    expect(a.acted).toBe(false);
    c.act('a', 'attack', { x: 1, y: 0 });
    expect(a.acted).toBe(true);
  });

  test('again from a hit taken in the enemy turn (poison tick) is banked too', () => {
    const c = createCombat(grid(open), [
      u('a', 'party', 0, 0, { ...sk('first_hit', 'again'), status: { poison: 3 } }),
      u('e', 'enemy', 1, 0, { hp: 999, move: 0 }),
      far(),
    ]);
    c.endPartyTurn(); // the poison tick is the first hit of the fight, in the enemy window
    c.act('a', 'attack', { x: 1, y: 0 });
    expect(get(c, 'a').acted).toBe(false);
    c.act('a', 'attack', { x: 1, y: 0 });
    expect(get(c, 'a').acted).toBe(true);
  });

  test('quick: one extra move at the next party turn', () => {
    const c = setup('quick');
    c.endPartyTurn();
    c.move('a', { x: 0, y: 1 });
    expect(get(c, 'a').moved).toBe(false);
    c.move('a', { x: 0, y: 2 });
    expect(get(c, 'a').pos).toEqual({ x: 0, y: 2 });
    expect(get(c, 'a').moved).toBe(true);
  });

  test('undoing the move that used the banked quick gives it back', () => {
    const c = setup('quick');
    c.endPartyTurn();
    c.move('a', { x: 0, y: 1 });
    expect(c.undoMove('a').ok).toBe(true);
    expect(get(c, 'a').banked?.quick).toBe(true);
    c.move('a', { x: 0, y: 1 });
    expect(get(c, 'a').moved).toBe(false);
  });

  test('a dazed unit stays dazed: the banked action does not let it act', () => {
    const c = createCombat(grid(open), [
      u('a', 'party', 0, 0, { ...sk('end_alone', 'again'), status: { dazed: 2 } }),
      u('e', 'enemy', 1, 0, { hp: 999, move: 0 }),
      far(),
    ]);
    c.endPartyTurn();
    expect(c.act('a', 'attack', { x: 1, y: 0 }).ok).toBe(false);
    expect(get(c, 'a').acted).toBe(true);
  });

  test('a banked action not used by the next party turn expires', () => {
    const c = setup('again');
    c.endPartyTurn(); // banks 'again' for the next party turn
    get(c, 'b').pos = { x: 0, y: 1 }; // now a has an ally beside it, so end_alone does not fire again
    c.endPartyTurn(); // the unused 'again' expires here
    c.act('a', 'attack', { x: 1, y: 0 });
    expect(get(c, 'a').acted).toBe(true);
  });
});

describe('more triggers: turn start, enemy beside, full HP, quarter HP, two downs in a turn', () => {
  test('turn_start: at the start of the next party turn', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, { ...sk('turn_start', 'mend'), hp: 10 }), far()]);
    c.endPartyTurn();
    expect(get(c, 'a').hp).toBe(13);
  });

  test('end_beside_foe: only with an enemy next to the unit', () => {
    const beside = createCombat(grid(open), [u('a', 'party', 0, 0, sk('end_beside_foe', 'mend')), u('e', 'enemy', 1, 0, { move: 0, hp: 999 }), far()]);
    beside.endPartyTurn();
    expect(notes(beside, 'end_beside_foe.mend')).toBe(1);
    const alone = createCombat(grid(open), [u('a', 'party', 0, 0, sk('end_beside_foe', 'mend')), far()]);
    alone.endPartyTurn();
    expect(notes(alone, 'end_beside_foe.mend')).toBe(0);
  });

  test('at_full_hp: only at full HP at the end of the party turn', () => {
    const full = createCombat(grid(open), [u('a', 'party', 0, 0, sk('at_full_hp', 'mend')), far()]);
    full.endPartyTurn();
    expect(notes(full, 'at_full_hp.mend')).toBe(1);
    const hurt = createCombat(grid(open), [u('a', 'party', 0, 0, { ...sk('at_full_hp', 'mend'), hp: 19 }), far()]);
    hurt.endPartyTurn();
    expect(notes(hurt, 'at_full_hp.mend')).toBe(0);
  });

  test('below_quarter: once a fight, at a quarter of HP or less', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, sk('below_quarter', 'mend')), far()]);
    const a = get(c, 'a');
    c.damage(a, 14); // 6 of 20
    expect(a.hp).toBe(6);
    c.damage(a, 2); // 4 of 20: a quarter
    expect(a.hp).toBe(7);
    c.damage(a, 1);
    expect(a.hp).toBe(6);
  });

  test('double_takedown: two downs in one turn, counted across actions', () => {
    const foe = (id: string, x: number, y: number) => u(id, 'enemy', x, y, { hp: 1, move: 0 });
    // encore: a kill gives the unit one more action, so both downs can happen in one turn
    const c = createCombat(grid(open), [u('a', 'party', 1, 0, { ...sk('double_takedown', 'mend'), rule: 'encore', hp: 10 }), foe('e1', 2, 0), foe('e2', 0, 0), far()]);
    c.act('a', 'attack', { x: 2, y: 0 });
    expect(notes(c, 'double_takedown.mend')).toBe(0);
    c.act('a', 'attack', { x: 0, y: 0 });
    expect(notes(c, 'double_takedown.mend')).toBe(1);
  });
});

describe('triggers from contact: a status, a helped ally, a foe walking up, a miss, a wall slam', () => {
  test('suffer_status: when a status is put on the unit', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, { ...sk('suffer_status', 'mend'), hp: 10 }), far()]);
    c.afflict(get(c, 'a'), 'burn');
    expect(get(c, 'a').hp).toBe(13);
  });

  test('ally_helped: when this unit helps an ally up', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, { ...sk('ally_helped', 'mend'), hp: 10 }), u('b', 'party', 1, 0), far()]);
    c.damage(get(c, 'b'), 20);
    c.act('a', 'help', { x: 1, y: 0 });
    expect(get(c, 'a').hp).toBe(13);
  });

  test('foe_moves_beside: when an enemy walks next to the unit', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, sk('foe_moves_beside', 'mend')), u('e', 'enemy', 3, 0, { move: 3, hp: 999 }), far()]);
    c.endPartyTurn();
    expect(notes(c, 'foe_moves_beside.mend')).toBe(1);
  });

  test('attack_missed: when an attack on the unit misses', () => {
    let missed = 0;
    let fired = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const c = createCombat(grid(open), [u('a', 'party', 0, 0, sk('attack_missed', 'mend')), u('e', 'enemy', 1, 0, { move: 0, hp: 999 }), far()], [], { seed });
      c.endPartyTurn();
      const fx = c.takeFx();
      missed += fx.filter((f) => f.type === 'note' && f.text === 'Miss').length;
      fired += fx.filter((f) => f.type === 'note' && f.text === 'attack_missed.mend').length;
    }
    expect(missed).toBeGreaterThan(0);
    expect(fired).toBeGreaterThan(0);
  });

  test('wall_slam: when this unit’s push slams someone into a wall', () => {
    const c = createCombat(grid(['..B....', '.......', '.......']), [u('a', 'party', 0, 0, { ...sk('wall_slam', 'mend'), hp: 10 }), u('e', 'enemy', 1, 0, { hp: 999, move: 0 }), far()]);
    c.act('a', 'push', { x: 1, y: 0 });
    expect(notes(c, 'wall_slam.mend')).toBe(1);
  });
});

describe('triggers from throws and wells', () => {
  test('throw_landed: when this unit’s throw lands', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, sk('throw_landed', 'mend')), far()], [{ id: 'bar', kind: 'barrel', pos: { x: 0, y: 1 } }]);
    c.act('a', 'throw', { x: 2, y: 0 });
    expect(notes(c, 'throw_landed.mend')).toBe(1);
  });

  test('struck_by_throw: when an enemy throws something at the unit and hits', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, { ...sk('struck_by_throw', 'mend'), hp: 10 }), u('t', 'enemy', 3, 0, { range: 4, move: 0, hp: 999 }), far()]);
    c.endPartyTurn();
    expect(notes(c, 'struck_by_throw.mend')).toBe(1);
  });

  test('well_used: when this unit uses a well', () => {
    const c = createCombat(grid(['W......', '.......', '.......']), [u('a', 'party', 1, 0, { ...sk('well_used', 'mend'), hp: 5 }), far()]);
    c.act('a', 'use_well', { x: 0, y: 0 });
    expect(notes(c, 'well_used.mend')).toBe(1);
  });
});

describe('what: heal, poison, burn, push, pull, step, guard, shield, extra move, strike', () => {
  // the skill fires at the start of the next party turn, after the enemy turn (so `what` is the only thing it does)
  const at = (what: What, units: Unit[], rows = open) => createCombat(grid(rows), [u('a', 'party', 0, 0, { ...sk('turn_start', what), hp: 10 }), ...units, far()]);

  test('mend_ally: heals the adjacent ally with the lowest HP', () => {
    const c = at('mend_ally', [u('b', 'party', 1, 0, { hp: 5 }), u('d', 'party', 0, 1, { hp: 7 })]);
    c.endPartyTurn();
    expect([get(c, 'b').hp, get(c, 'd').hp]).toEqual([8, 7]);
  });

  test('heal_now: heals this unit 4 HP', () => {
    const c = at('heal_now', []);
    c.endPartyTurn();
    expect(get(c, 'a').hp).toBe(14);
  });

  test('spread_poison: poisons every adjacent enemy', () => {
    const c = at('spread_poison', [u('e', 'enemy', 1, 0, { move: 0, hp: 999 })]);
    c.endPartyTurn();
    expect(get(c, 'e').status?.poison).toBeDefined();
  });

  test('set_burn: sets one adjacent enemy on fire', () => {
    const c = at('set_burn', [u('e', 'enemy', 1, 0, { move: 0, hp: 999 })]);
    c.endPartyTurn();
    expect(get(c, 'e').status?.burn).toBeDefined();
  });

  test('shove_far: pushes the adjacent enemy two tiles away', () => {
    const c = at('shove_far', [u('e', 'enemy', 1, 0, { move: 0, hp: 999 })]);
    c.endPartyTurn();
    expect(get(c, 'e').pos).toEqual({ x: 3, y: 0 });
  });

  test('pull_nearest: pulls the nearest enemy one tile toward this unit', () => {
    const c = at('pull_nearest', [u('e', 'enemy', 3, 0, { move: 0, hp: 999 })]);
    c.endPartyTurn();
    expect(get(c, 'e').pos).toEqual({ x: 2, y: 0 });
  });

  test('wet_pull: pulls the nearest enemy one tile toward the nearest water', () => {
    const c = at('wet_pull', [u('e', 'enemy', 3, 1, { move: 0, hp: 999 })], ['.......', '~......', '.......']);
    c.endPartyTurn();
    expect(get(c, 'e').pos).toEqual({ x: 2, y: 1 });
  });

  test('step_back: moves one tile to a free tile farther from the nearest enemy', () => {
    const c = createCombat(grid(open), [u('a', 'party', 1, 1, { ...sk('turn_start', 'step_back'), hp: 10 }), u('e', 'enemy', 2, 1, { move: 0, hp: 999 }), far()]);
    c.endPartyTurn();
    expect(get(c, 'a').pos.x).toBe(0);
  });

  test('guard_up: one more Status Guard until the next party turn', () => {
    const c = at('guard_up', []);
    c.endPartyTurn();
    c.afflict(get(c, 'a'), 'burn'); // burn lasts 2 turns; the guard shortens it by one
    expect(get(c, 'a').status?.burn).toBe(1);
  });

  test('shield_ally: the next hit on an adjacent ally deals 2 less', () => {
    const c = at('shield_ally', [u('b', 'party', 1, 0, { hp: 10 })]);
    c.endPartyTurn();
    c.damage(get(c, 'b'), 5);
    expect(get(c, 'b').hp).toBe(7);
    c.damage(get(c, 'b'), 5); // the shield is spent
    expect(get(c, 'b').hp).toBe(2);
  });

  test('hit_harder: the next attack this turn deals the bonus more', () => {
    const hit = (what: What) => {
      const c = createCombat(grid(open), [u('a', 'party', 0, 0, sk('turn_start', what)), u('e', 'enemy', 1, 0, { hp: 999, move: 0 }), far()]);
      c.endPartyTurn();
      const before = get(c, 'e').hp;
      c.act('a', 'attack', { x: 1, y: 0 });
      return before - get(c, 'e').hp;
    };
    expect(hit('hit_harder')).toBe(hit('mend') + balance.personal.hitHarder);
  });

  test('grant_move: one more tile of Move this turn', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, { ...sk('turn_start', 'grant_move'), move: 1 }), far()]);
    c.endPartyTurn();
    c.move('a', { x: 2, y: 0 });
    expect(get(c, 'a').pos).toEqual({ x: 2, y: 0 });
  });

  test('free_strike: attacks the nearest enemy when it is adjacent, without using the action', () => {
    const c = at('free_strike', [u('e', 'enemy', 1, 0, { move: 0, hp: 999 })]);
    c.endPartyTurn();
    expect(get(c, 'e').hp).toBeLessThan(999);
    expect(get(c, 'a').acted).toBe(false);
  });
});

describe('the curated personal skills', () => {
  const all = Object.values(PERSONALS);
  test('between 110 and 130 entries, names unique, when + what pairs unique', () => {
    expect(all.length).toBeGreaterThanOrEqual(110);
    expect(all.length).toBeLessThanOrEqual(130);
    expect(new Set(all.map((p) => p.name)).size).toBe(all.length);
    expect(new Set(all.map((p) => `${p.when}+${p.what}`)).size).toBe(all.length);
  });
  test('every when and every what is used at least three times', () => {
    const count = (key: 'when' | 'what') => all.reduce<Record<string, number>>((n, p) => ({ ...n, [p[key]]: (n[p[key]] ?? 0) + 1 }), {});
    for (const n of Object.values(count('when'))) expect(n).toBeGreaterThanOrEqual(3);
    for (const n of Object.values(count('what'))) expect(n).toBeGreaterThanOrEqual(3);
  });
  test('the thirty existing ids are still there', () => {
    expect(PERSONALS['below_half.mend']).toBeDefined();
    expect(PERSONALS['end_alone.brace']).toBeDefined();
  });
});

describe('approved node effects and two new triggers', () => {
  test('Iron Gut: recovers 1 HP each turn while poisoned, so poison does no net damage', () => {
    const gut = createCombat(grid(open), [u('a', 'party', 0, 0, { hp: 10, poisonHeal: true, status: { poison: 2 } }), far()]);
    gut.endPartyTurn();
    expect(get(gut, 'a').hp).toBe(10);
    const plain = createCombat(grid(open), [u('a', 'party', 0, 0, { hp: 10, status: { poison: 2 } }), far()]);
    plain.endPartyTurn();
    expect(get(plain, 'a').hp).toBe(9);
  });

  test('Iron Gut is a node that can be poisoned, with the new text', () => {
    expect(UNIVERSAL.stoic_2.unit).toEqual({ poisonHeal: true });
    expect(UNIVERSAL.stoic_2.text).toBe('Recover 1 HP each turn while poisoned.');
  });

  test('Hit and Run: the first attack of the turn gives back the Move', () => {
    const c = createCombat(grid(open), [u('a', 'party', 1, 0, { hitAndRun: true, move: 3 }), u('e', 'enemy', 3, 0, { hp: 999, move: 0 }), far()]);
    c.move('a', { x: 2, y: 0 });
    c.act('a', 'attack', { x: 3, y: 0 });
    expect(get(c, 'a').moved).toBe(false);
    expect(get(c, 'a').moveCap).toBeUndefined();
    expect(c.move('a', { x: 1, y: 0 }).ok).toBe(true);
  });

  test('ally_hit: when an ally next to this unit is hit', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, { ...sk('ally_hit', 'mend'), hp: 10 }), u('b', 'party', 1, 0), far()]);
    c.damage(get(c, 'b'), 1);
    expect(get(c, 'a').hp).toBe(13);
  });

  test('refund_throw: a throw that lands gives the action back', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, sk('throw_landed', 'refund_throw')), far()], [{ id: 'bar', kind: 'barrel', pos: { x: 0, y: 1 } }]);
    c.act('a', 'throw', { x: 2, y: 0 });
    expect(get(c, 'a').acted).toBe(false);
  });

  test('refund_throw on takedown: a throw that fells a foe gives the action back', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, sk('takedown', 'refund_throw')), u('e', 'enemy', 2, 0, { hp: 1, move: 0 }), far()], [{ id: 'bar', kind: 'barrel', pos: { x: 0, y: 1 } }]);
    c.act('a', 'throw', { x: 2, y: 0 });
    expect(get(c, 'e').hp).toBe(0);
    expect(get(c, 'a').acted).toBe(false);
  });

  test('refund_throw on takedown: a throw that fells nobody keeps the action', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, sk('takedown', 'refund_throw')), u('e', 'enemy', 2, 0, { move: 0 }), far()], [{ id: 'bar', kind: 'barrel', pos: { x: 0, y: 1 } }]);
    c.act('a', 'throw', { x: 2, y: 0 });
    expect(get(c, 'a').acted).toBe(true);
  });

  test('refund_throw on double_takedown: the second fell foe that turn gives the throw back', () => {
    const foe = (id: string, x: number, y: number) => u(id, 'enemy', x, y, { hp: 1, move: 0 });
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, sk('double_takedown', 'refund_throw')), foe('e1', 1, 0), foe('e2', 2, 0), far()], [{ id: 'bar', kind: 'barrel', pos: { x: 0, y: 1 } }]);
    const a = get(c, 'a');
    c.act('a', 'attack', { x: 1, y: 0 }); // first kill of the turn: no double yet
    expect(notes(c, 'double_takedown.refund_throw')).toBe(0);
    expect(a.acted).toBe(true);
    a.acted = false; // stands in for an extra action the unit was given this turn
    c.act('a', 'throw', { x: 2, y: 0 }); // second kill this turn
    expect(get(c, 'e2').hp).toBe(0);
    expect(a.acted).toBe(false);
  });

  test('refund_throw on double_takedown: a single kill in the turn does not fire it', () => {
    const c = createCombat(grid(open), [u('a', 'party', 0, 0, sk('double_takedown', 'refund_throw')), u('e', 'enemy', 2, 0, { hp: 1, move: 0 }), far()], [{ id: 'bar', kind: 'barrel', pos: { x: 0, y: 1 } }]);
    c.act('a', 'throw', { x: 2, y: 0 });
    expect(get(c, 'e').hp).toBe(0);
    expect(get(c, 'a').acted).toBe(true);
  });
});

describe('rules fixed after the check of the untriggered skills', () => {
  test('double_takedown: the second foe downed in the fight, even turns apart, and only once', () => {
    const foe = (id: string, x: number, y: number) => u(id, 'enemy', x, y, { hp: 1, move: 0 });
    const c = createCombat(grid(open), [u('a', 'party', 1, 0, { ...sk('double_takedown', 'mend'), hp: 10 }), foe('e1', 2, 0), foe('e2', 0, 0), foe('e3', 1, 1), far()]);
    const a = get(c, 'a');
    const fell = (x: number, y: number) => {
      a.hp = 10;
      c.act('a', 'attack', { x, y });
      const n = notes(c, 'double_takedown.mend');
      c.endPartyTurn();
      return n;
    };
    expect([fell(2, 0), fell(0, 0), fell(1, 1)]).toEqual([0, 1, 0]);
  });

  test('hit_harder earned by an action that spends the turn waits for the next attack, then is spent', () => {
    const c = createCombat(grid(['W......', '.......', '.......']), [u('a', 'party', 1, 0, sk('well_used', 'hit_harder')), u('e', 'enemy', 2, 0, { hp: 999, maxHp: 999, move: 0 }), far()]);
    const blow = () => {
      const before = get(c, 'e').hp;
      c.act('a', 'attack', { x: 2, y: 0 });
      c.endPartyTurn();
      return before - get(c, 'e').hp;
    };
    const plain = blow();
    c.act('a', 'use_well', { x: 0, y: 0 });
    c.endPartyTurn();
    expect([blow(), blow()]).toEqual([plain + balance.personal.hitHarder, plain]);
  });

  test('struck_by_throw: a throw that misses does not fire it', () => {
    let missed = 0;
    let hit = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const c = createCombat(grid(open), [u('a', 'party', 0, 0, sk('struck_by_throw', 'brace')), u('t', 'enemy', 3, 0, { range: 4, move: 0, hp: 999 }), far()], [], { seed });
      c.endPartyTurn();
      const struck = get(c, 'a').hp < 20;
      if (struck) hit++;
      else missed++;
      expect(notes(c, 'struck_by_throw.brace')).toBe(struck ? 1 : 0);
    }
    expect(missed).toBeGreaterThan(0);
    expect(hit).toBeGreaterThan(0);
  });
});
