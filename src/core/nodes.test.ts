// The per-character tree nodes that need a combat rule of their own. Each goes through Character -> toUnit -> Combat.
import { describe, expect, test } from 'vitest';
import { newCharacter, toUnit } from './character';
import { createCombat } from './combat';
import type { Combat } from './combat';
import { FLAWS } from '../data/trees';
import { parseMap } from './grid';
import type { Unit } from './types';

const grid = (rows: string[]) => parseMap(rows, { min: 1, max: 11 });
const open = ['.......', '.......', '.......'];
const foe = (id: string, x: number, y: number, over: Partial<Unit> = {}): Unit => ({
  id, side: 'enemy', pos: { x, y }, hp: 30, maxHp: 30, moved: false, acted: false, ...over,
});
const far = () => foe('far', 6, 2, { move: 0 });
/** A party unit of a character holding just these nodes. */
const hero = (nodes: string[], x: number, y: number, id = 'a', over: Partial<Unit> = {}, trait?: string): Unit => ({
  ...toUnit(newCharacter(id, 'A', {
    // the trait whose flaw is asked for, so the node is in the tree
    trait: trait ?? Object.keys(FLAWS).find((t) => nodes.includes(FLAWS[t])) ?? 'brave',
    tree: { personal: 'takedown.mend', branches: ['brawler', 'medic', 'thief'], hidden: 'h_iron_liver' },
    universal: Object.fromEntries(nodes.map((n) => [n, 1])),
  }), { x, y }),
  ...over,
});
const get = (c: Combat, id: string) => c.units.find((x) => x.id === id)!;
/** Damage one basic attack by `a` does to the foe `e`. */
const dealt = (c: Combat) => {
  const before = get(c, 'e').hp;
  expect(c.act('a', 'attack', get(c, 'e').pos).ok).toBe(true);
  return before - get(c, 'e').hp;
};

test('Triage: helping an ally up also heals 2 HP', () => {
  const helped = (nodes: string[]) => {
    const c = createCombat(grid(open), [hero(nodes, 0, 0), hero([], 1, 0, 'b'), far()]);
    const b = get(c, 'b');
    c.damage(b, b.hp);
    expect(c.act('a', 'help', b.pos).ok).toBe(true);
    return b.hp;
  };
  expect(helped(['medic_2'])).toBe(helped([]) + 2);
});

describe('Backstab', () => {
  const fight = (nodes: string[], move: number) =>
    createCombat(grid(open), [hero(nodes, 0, 0), foe('e', 3, 0, { move, str: 1 })]);

  test('+2 against a foe that did not walk in its last turn, in the odds too', () => {
    const plain = createCombat(grid(open), [hero([], 2, 0), foe('e', 3, 0)]);
    const sly = createCombat(grid(open), [hero(['thief_3'], 2, 0), foe('e', 3, 0)]);
    expect(sly.odds('a', 'attack', { x: 3, y: 0 })!.damage).toBe(plain.odds('a', 'attack', { x: 3, y: 0 })!.damage + 2);
    expect(dealt(sly)).toBe(dealt(plain) + 2);
  });

  test('no bonus once the foe has walked up, until it stays put again', () => {
    const walked = (nodes: string[]) => {
      const c = fight(nodes, 3);
      c.endPartyTurn(); // the foe walks from x=3 to x=1
      expect(get(c, 'e').pos).toEqual({ x: 1, y: 0 });
      return c;
    };
    expect(dealt(walked(['thief_3']))).toBe(dealt(walked([])));
    const stayed = (nodes: string[]) => {
      const c = walked(nodes);
      c.endPartyTurn();
      return c;
    };
    expect(dealt(stayed(['thief_3']))).toBe(dealt(stayed([])) + 2);
  });
});

test('Sloppy Strike: +2 while at full HP only', () => {
  const hit = (nodes: string[], hurt: number) => {
    const c = createCombat(grid(open), [hero(nodes, 2, 0, 'a', {}, 'careless'), foe('e', 3, 0)]);
    c.damage(get(c, 'a'), hurt);
    return dealt(c);
  };
  expect(hit(['flaw_sloppy_strike'], 0)).toBe(hit([], 0) + 2);
  expect(hit(['flaw_sloppy_strike'], 1)).toBe(hit([], 1));
});

describe('Second Wind', () => {
  const hurt = (nodes: string[]) => {
    const c = createCombat(grid(open), [hero(nodes, 0, 0), far()]);
    c.damage(get(c, 'a'), 5);
    return c;
  };
  const lost = (c: Combat) => get(c, 'a').maxHp - get(c, 'a').hp;

  test('2 HP at the start of a turn after standing still', () => {
    const c = hurt(['flaw_second_wind']);
    c.endPartyTurn();
    expect(lost(c)).toBe(3);
  });
  test('nothing after moving', () => {
    const c = hurt(['flaw_second_wind']);
    c.move('a', { x: 1, y: 0 });
    c.endPartyTurn();
    expect(lost(c)).toBe(5);
  });
  test('nothing for the downed', () => {
    const c = createCombat(grid(open), [hero(['flaw_second_wind'], 0, 0), hero([], 2, 0, 'b'), far()]);
    c.damage(get(c, 'a'), 99);
    c.endPartyTurn();
    expect(get(c, 'a').hp).toBe(0);
  });
});

describe('pushes', () => {
  // a shover south of the hero pushes it north, onto the tile above
  const shoved = (nodes: string[], rows = open) => {
    const c = createCombat(grid(rows), [hero(nodes, 1, 1), foe('s', 1, 2, { role: 'shover', str: 1, move: 0 })]);
    return c;
  };
  const water = ['.~.....', '.......', '.......'];

  test('Stand Firm: cannot be pushed, and the forecast agrees', () => {
    const c = shoved(['flaw_stand_firm']);
    expect(c.foeOdds('s', 'a')!.push).toEqual({ x: 1, y: 1 });
    c.endPartyTurn();
    expect(get(c, 'a').pos).toEqual({ x: 1, y: 1 });
  });
  test('Stand Firm: not knocked down on a slick tile', () => {
    const c = shoved(['flaw_stand_firm'], ['.......', '.=.....', '.......']);
    c.endPartyTurn();
    expect(c.takeFx().some((f) => f.type === 'note' && f.text === 'Knocked down')).toBe(false);
  });
  test('Dry Feet: stops short of water, and the forecast agrees', () => {
    const c = shoved(['flaw_dry_feet'], water);
    expect(c.foeOdds('s', 'a')!.push).toEqual({ x: 1, y: 1 });
    c.endPartyTurn();
    expect(get(c, 'a').pos).toEqual({ x: 1, y: 1 });
  });
  test('Dry Feet: still pushed onto dry ground', () => {
    const c = shoved(['flaw_dry_feet']);
    c.endPartyTurn();
    expect(get(c, 'a').pos).toEqual({ x: 1, y: 0 });
  });
});

describe('Restless', () => {
  const fight = (nodes: string[]) => createCombat(grid(['..........']), [hero(nodes, 0, 0, 'a', { move: 3 }), foe('e', 9, 0, { move: 0 })]);
  const reach = (c: Combat) => Math.max(...c.moveTargets('a').map((p) => p.x));

  test('1 more Move while the unit has not attacked this turn', () => {
    expect(reach(fight([]))).toBe(3);
    expect(reach(fight(['flaw_restless']))).toBe(4);
  });
  test('no extra Move after attacking', () => {
    const c = createCombat(grid(['..........']), [hero(['flaw_restless'], 1, 0, 'a', { move: 3 }), foe('e', 0, 0)]);
    c.act('a', 'attack', { x: 0, y: 0 });
    expect(reach(c)).toBe(4); // 1 + 3
  });
});
