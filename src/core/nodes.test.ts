// The per-character tree nodes that need a combat rule of their own. Each goes through Character -> toUnit -> Combat.
import { describe, expect, test } from 'vitest';
import { effectiveStats, newCharacter, toUnit } from './character';
import { createCombat } from './combat';
import type { Combat } from './combat';
import { BRANCHES, FLAWS } from '../data/trees';
import { parseMap } from './grid';
import type { Unit } from './types';
import { universalPartySlam, universalTree } from './universal';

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

describe('Task 6 nodes', () => {
  /** A character whose branches are the ones its node ids name; its hidden node is the one asked for, if any. */
  const charIn = (nodes: string[], id = 'a') => {
    const branches = [...new Set(nodes.map((n) => n.split('_')[0]).filter((b) => BRANCHES[b]))];
    for (const b of Object.keys(BRANCHES)) if (branches.length < 3 && !branches.includes(b)) branches.push(b);
    const hidden = nodes.find((n) => n.startsWith('h_')) ?? 'h_iron_liver';
    return newCharacter(id, 'A', {
      trait: 'brave',
      tree: { personal: 'takedown.mend', branches: branches.slice(0, 3).sort() as [string, string, string], hidden },
      universal: Object.fromEntries(nodes.map((n) => [n, 1])),
    });
  };
  /** A party unit of `charIn`. */
  const heroIn = (nodes: string[], x: number, y: number, id = 'a', over: Partial<Unit> = {}): Unit => ({ ...toUnit(charIn(nodes, id), { x, y }), ...over });
  const rows5 = ['.......', '.......', '.......', '.......', '.......'];

  test('Last Stand: +2 damage while no ally is beside you', () => {
    const plain = createCombat(grid(open), [heroIn([], 2, 0), foe('e', 3, 0)]);
    const lone = createCombat(grid(open), [heroIn(['stoic_3'], 2, 0), foe('e', 3, 0)]);
    const crowded = createCombat(grid(open), [heroIn(['stoic_3'], 2, 0), heroIn([], 1, 0, 'b'), foe('e', 3, 0)]);
    const dmg = (c: Combat) => c.odds('a', 'attack', { x: 3, y: 0 })!.damage;
    expect(dmg(lone)).toBe(dmg(plain) + 2);
    expect(dmg(crowded)).toBe(dmg(plain));
  });

  test('Hold the Line: an ally beside the holder cannot be pushed', () => {
    // the holder at (2,2), its ally at (3,2), a shover south of the ally: without the node the ally goes north
    const held = createCombat(grid(rows5), [heroIn(['warden_1'], 2, 2), heroIn([], 3, 2, 'b'), foe('s', 3, 3, { role: 'shover', str: 1 })]);
    held.endPartyTurn();
    expect(get(held, 'b').pos).toEqual({ x: 3, y: 2 });
    const free = createCombat(grid(rows5), [heroIn([], 2, 2), heroIn([], 3, 2, 'b'), foe('s', 3, 3, { role: 'shover', str: 1 })]);
    free.endPartyTurn();
    expect(get(free, 'b').pos).toEqual({ x: 3, y: 1 });
  });

  test('Kick Off: a landed hit shoves the foe one tile further', () => {
    const plain = createCombat(grid(open), [heroIn([], 1, 0), foe('e', 2, 0, { hp: 99, maxHp: 99 })]);
    const kick = createCombat(grid(open), [heroIn(['diver_1'], 1, 0), foe('e', 2, 0, { hp: 99, maxHp: 99 })]);
    plain.act('a', 'attack', { x: 2, y: 0 });
    kick.act('a', 'attack', { x: 2, y: 0 });
    expect(get(plain, 'e').pos).toEqual({ x: 2, y: 0 });
    expect(get(kick, 'e').pos).toEqual({ x: 3, y: 0 });
  });

  test('Wet Step: +1 Move while next to water', () => {
    const tiles = (nodes: string[]) => {
      const c = createCombat(grid(['.~.......', '.........', '.........']), [heroIn(nodes, 0, 0, 'a', { move: 2 }), foe('e', 8, 2)]);
      return c.moveTargets('a').length;
    };
    expect(tiles(['diver_2'])).toBeGreaterThan(tiles([]));
  });

  test('Undertow: a foe beside water is pulled toward it at the end of the party turn', () => {
    const c = createCombat(grid(['~......']), [heroIn(['diver_3'], 6, 0), foe('e', 1, 0, { move: 0 })]);
    c.endPartyTurn();
    expect(get(c, 'e').pos).toEqual({ x: 0, y: 0 });
  });

  test('Lucky Break: a miss gives back one tile of Move, not more', () => {
    // seed 0 with dex 0 against spd 99: the attack misses
    const fight = (nodes: string[]) => {
      const c = createCombat(grid(['..........']), [heroIn(nodes, 3, 0, 'a', { move: 4, dex: 0 }), foe('e', 1, 0, { spd: 99 })], [], { seed: 0 });
      c.move('a', { x: 2, y: 0 });
      c.act('a', 'attack', { x: 1, y: 0 });
      return c.moveTargets('a');
    };
    expect(fight([])).toEqual([]);
    const after = fight(['gambler_1']);
    expect(after.some((p) => p.x === 3 && p.y === 0)).toBe(true);
    expect(after.every((p) => Math.abs(p.x - 2) + Math.abs(p.y) <= 1)).toBe(true);
  });

  test('Hit and Run: the first attack of the turn gives back the Move, so the unit may walk again', () => {
    const after = (nodes: string[]) => {
      const c = createCombat(grid(['..........']), [heroIn(nodes, 3, 0, 'a', { move: 4 }), foe('e', 1, 0, { hp: 99, maxHp: 99 })]);
      c.move('a', { x: 2, y: 0 });
      c.act('a', 'attack', { x: 1, y: 0 });
      return c.moveTargets('a');
    };
    expect(after([])).toEqual([]);
    const tiles = after(['runner_2']);
    expect(tiles.some((p) => p.x === 6 && p.y === 0)).toBe(true);
  });
 per-character tree nodes that need a combat rule of their own. Each goes through Character -> toUnit -> Combat.
import { describe, expect, test } from 'vitest';
import { effectiveStats, newCharacter, toUnit } from './character';
import { createCombat } from './combat';
import type { Combat } from './combat';
import { BRANCHES, FLAWS } from '../data/trees';
import { parseMap } from './grid';
import type { Unit } from './types';
import { universalPartySlam, universalTree } from './universal';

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

describe('Task 6 nodes', () => {
  /** A character whose branches are the ones its node ids name; its hidden node is the one asked for, if any. */
  const charIn = (nodes: string[], id = 'a') => {
    const branches = [...new Set(nodes.map((n) => n.split('_')[0]).filter((b) => BRANCHES[b]))];
    for (const b of Object.keys(BRANCHES)) if (branches.length < 3 && !branches.includes(b)) branches.push(b);
    const hidden = nodes.find((n) => n.startsWith('h_')) ?? 'h_iron_liver';
    return newCharacter(id, 'A', {
      trait: 'brave',
      tree: { personal: 'takedown.mend', branches: branches.slice(0, 3).sort() as [string, string, string], hidden },
      universal: Object.fromEntries(nodes.map((n) => [n, 1])),
    });
  };
  /** A party unit of `charIn`. */
  const heroIn = (nodes: string[], x: number, y: number, id = 'a', over: Partial<Unit> = {}): Unit => ({ ...toUnit(charIn(nodes, id), { x, y }), ...over });
  const rows5 = ['.......', '.......', '.......', '.......', '.......'];

  test('Last Stand: +2 damage while no ally is beside you', () => {
    const plain = createCombat(grid(open), [heroIn([], 2, 0), foe('e', 3, 0)]);
    const lone = createCombat(grid(open), [heroIn(['stoic_3'], 2, 0), foe('e', 3, 0)]);
    const crowded = createCombat(grid(open), [heroIn(['stoic_3'], 2, 0), heroIn([], 1, 0, 'b'), foe('e', 3, 0)]);
    const dmg = (c: Combat) => c.odds('a', 'attack', { x: 3, y: 0 })!.damage;
    expect(dmg(lone)).toBe(dmg(plain) + 2);
    expect(dmg(crowded)).toBe(dmg(plain));
  });

  test('Hold the Line: an ally beside the holder cannot be pushed', () => {
    // the holder at (2,2), its ally at (3,2), a shover south of the ally: without the node the ally goes north
    const held = createCombat(grid(rows5), [heroIn(['warden_1'], 2, 2), heroIn([], 3, 2, 'b'), foe('s', 3, 3, { role: 'shover', str: 1 })]);
    held.endPartyTurn();
    expect(get(held, 'b').pos).toEqual({ x: 3, y: 2 });
    const free = createCombat(grid(rows5), [heroIn([], 2, 2), heroIn([], 3, 2, 'b'), foe('s', 3, 3, { role: 'shover', str: 1 })]);
    free.endPartyTurn();
    expect(get(free, 'b').pos).toEqual({ x: 3, y: 1 });
  });

  test('Kick Off: a landed hit shoves the foe one tile further', () => {
    const plain = createCombat(grid(open), [heroIn([], 1, 0), foe('e', 2, 0, { hp: 99, maxHp: 99 })]);
    const kick = createCombat(grid(open), [heroIn(['diver_1'], 1, 0), foe('e', 2, 0, { hp: 99, maxHp: 99 })]);
    plain.act('a', 'attack', { x: 2, y: 0 });
    kick.act('a', 'attack', { x: 2, y: 0 });
    expect(get(plain, 'e').pos).toEqual({ x: 2, y: 0 });
    expect(get(kick, 'e').pos).toEqual({ x: 3, y: 0 });
  });

  test('Wet Step: +1 Move while next to water', () => {
    const tiles = (nodes: string[]) => {
      const c = createCombat(grid(['.~.......', '.........', '.........']), [heroIn(nodes, 0, 0, 'a', { move: 2 }), foe('e', 8, 2)]);
      return c.moveTargets('a').length;
    };
    expect(tiles(['diver_2'])).toBeGreaterThan(tiles([]));
  });

  test('Undertow: a foe beside water is pulled toward it at the end of the party turn', () => {
    const c = createCombat(grid(['~......']), [heroIn(['diver_3'], 6, 0), foe('e', 1, 0, { move: 0 })]);
    c.endPartyTurn();
    expect(get(c, 'e').pos).toEqual({ x: 0, y: 0 });
  });

  test('Lucky Break: a miss gives back one tile of Move, not more', () => {
    // seed 0 with dex 0 against spd 99: the attack misses
    const fight = (nodes: string[]) => {
      const c = createCombat(grid(['..........']), [heroIn(nodes, 3, 0, 'a', { move: 4, dex: 0 }), foe('e', 1, 0, { spd: 99 })], [], { seed: 0 });
      c.move('a', { x: 2, y: 0 });
      c.act('a', 'attack', { x: 1, y: 0 });
      return c.moveTargets('a');
    };
    expect(fight([])).toEqual([]);
    const after = fight(['gambler_1']);
    expect(after.some((p) => p.x === 3 && p.y === 0)).toBe(true);
    expect(after.every((p) => Math.abs(p.x - 2) + Math.abs(p.y) <= 1)).toBe(true);
  });

  test('Hit and Run: after a hit, a unit that already moved may walk 1 more tile', () => {
    const after = (nodes: string[]) => {
      const c = createCombat(grid(['..........']), [heroIn(nodes, 3, 0, 'a', { move: 4 }), foe('e', 1, 0, { hp: 99, maxHp: 99 })]);
      c.move('a', { x: 2, y: 0 });
      c.act('a', 'attack', { x: 1, y: 0 });
      return c.moveTargets('a');
    };
    expect(after([])).toEqual([]);
    const tiles = after(['runner_2']);
    expect(tiles.some((p) => p.x === 3 && p.y === 0)).toBe(true);
    expect(tiles.every((p) => Math.abs(p.x - 2) + Math.abs(p.y) <= 1)).toBe(true);
  });

  test('Second Chance: once per fight, a downed ally stands up with 1 HP', () => {
    const c = createCombat(grid(open), [heroIn(['gambler_2'], 0, 0), heroIn([], 1, 0, 'b'), foe('e', 3, 0)]);
    c.damage(get(c, 'b'), 99);
    expect(get(c, 'b').hp).toBe(1);
    expect(get(c, 'b').downed).toBeUndefined();
    c.damage(get(c, 'b'), 99);
    expect(get(c, 'b').hp).toBe(0);
    expect(get(c, 'b').downed).toBeGreaterThan(0);
  });

  test('Scrap Sense: a thrown barrel deals 1 more damage', () => {
    // the thrower at (0,0) throws the barrel on (1,0) at the foe on (3,0)
    const hurt = (nodes: string[]) => {
      const c = createCombat(grid(['........']), [heroIn(nodes, 0, 0), foe('e', 3, 0, { hp: 99, maxHp: 99 })], [{ id: 'b', kind: 'barrel', pos: { x: 1, y: 0 } }]);
      expect(c.act('a', 'throw', { x: 3, y: 0 }).ok).toBe(true);
      return 99 - get(c, 'e').hp;
    };
    expect(hurt(['tinker_2'])).toBe(hurt([]) + 1);
  });

  test('a meal\'s Def is counted once, next to a Def node', () => {
    const meal = { meal: { mods: { def: 1 } } } as never;
    expect(effectiveStats(charIn([]), meal).def - effectiveStats(charIn([])).def).toBe(1);
    expect(effectiveStats(charIn(['warden_2']), meal).def - effectiveStats(charIn(['warden_2'])).def).toBe(1);
  });

  test('Wall Cracker: the whole party\'s wall slams hurt 1 more', () => {
    expect(universalPartySlam(charIn(['wrecker_1']))).toBe(1);
    expect(universalPartySlam(charIn([]))).toBe(0);
  });

  test('Bulwark adds 2 Def and Thick Skin 1 Def, and nothing else changes', () => {
    const def = (nodes: string[]) => toUnit(newCharacter('x', 'X', {
      tree: { personal: 'takedown.mend', branches: ['warden', 'tank', 'guard'], hidden: 'h_iron_liver' },
      universal: Object.fromEntries(nodes.map((n) => [n, 1])),
    }), { x: 0, y: 0 });
    expect(def(['warden_2']).def).toBe(def([]).def! + 2);
    expect(def(['tank_2']).def).toBe(def([]).def! + 1);
    expect(def(['warden_2']).maxHp).toBe(def([]).maxHp);
    expect(universalTree(charIn(['warden_2'])).map((n) => n.id)).toContain('warden_2');
  });
});
