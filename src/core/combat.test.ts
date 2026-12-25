import { describe, expect, test } from 'vitest';
import { parseMap } from './grid';
import { createCombat } from './combat';
import type { Unit } from './types';
import type { Prop } from './objects';
import { checkEffect } from './skillfx';
import { balance } from '../data/balance';

const grid = (rows: string[]) => parseMap(rows, { min: 1, max: 11 });
const u = (id: string, side: Unit['side'], x: number, y: number, hp = 10): Unit => ({
  id, side, pos: { x, y }, hp, maxHp: hp, moved: false, acted: false,
});
const hp = (c: ReturnType<typeof createCombat>, id: string) => c.units.find((x) => x.id === id)!.hp;
const at = (c: ReturnType<typeof createCombat>, id: string) => c.units.find((x) => x.id === id)!.pos;

describe('movement', () => {
  const rows = ['.....', '..#..', '.....'];
  test('one move per turn', () => {
    const c = createCombat(grid(rows), [u('a', 'party', 0, 0), u('e', 'enemy', 4, 2)]);
    expect(c.move('a', { x: 1, y: 0 }).ok).toBe(true);
    expect(c.move('a', { x: 2, y: 0 }).ok).toBe(false);
  });
  test('rejects void, occupied, out of range, same tile and enemy-controlled units', () => {
    const c = createCombat(grid(rows), [u('a', 'party', 0, 0), u('b', 'party', 1, 0), u('e', 'enemy', 4, 2)]);
    expect(c.move('a', { x: 2, y: 1 }).ok).toBe(false); // void
    expect(c.move('a', { x: 1, y: 0 }).ok).toBe(false); // occupied
    expect(c.move('a', { x: 4, y: 0 }).ok).toBe(false); // too far (range 3)
    expect(c.move('a', { x: 0, y: 0 }).ok).toBe(false); // same tile
    expect(c.move('e', { x: 3, y: 2 }).ok).toBe(false); // not the party's unit
    expect(c.move('nobody', { x: 3, y: 2 }).ok).toBe(false);
    expect(at(c, 'a')).toEqual({ x: 0, y: 0 });
  });
});

describe('undo move', () => {
  const two = () => createCombat(grid(['......', '......']), [u('a', 'party', 0, 0), u('b', 'party', 1, 0), u('e', 'enemy', 5, 0)]);
  const refused = (c: ReturnType<typeof createCombat>, id: string) => {
    const before = structuredClone(c.units);
    expect(c.canUndo(id)).toBe(false);
    expect(c.undoMove(id).ok).toBe(false);
    expect(c.units).toEqual(before);
  };

  test('puts the unit back and lets it move again', () => {
    const c = two();
    c.move('b', { x: 2, y: 0 });
    expect(c.canUndo('b')).toBe(true);
    expect(c.undoMove('b').ok).toBe(true);
    expect(c.units[1]).toMatchObject({ pos: { x: 1, y: 0 }, moved: false, acted: false });
    refused(c, 'b');
    expect(c.move('b', { x: 2, y: 0 }).ok).toBe(true);
  });
  test('gives back the action a broken leg took with the move', () => {
    const c = createCombat(grid(['...']), [{ ...u('a', 'party', 0, 0), injuries: ['leg'] }, u('e', 'enemy', 2, 0)]);
    c.move('a', { x: 1, y: 0 });
    expect(c.units[0].acted).toBe(true);
    c.undoMove('a');
    expect(c.units[0]).toMatchObject({ moved: false, acted: false });
  });
  test('any action after the move locks it in; a refused one does not', () => {
    const c = createCombat(grid(['......']), [u('a', 'party', 0, 0), u('b', 'party', 3, 0), u('e', 'enemy', 4, 0)]);
    c.move('a', { x: 1, y: 0 });
    expect(c.act('b', 'attack', { x: 5, y: 0 }).ok).toBe(false);
    expect(c.canUndo('a')).toBe(true);
    expect(c.act('b', 'attack', { x: 4, y: 0 }).ok).toBe(true);
    refused(c, 'a');
  });
  test('refused while someone else stands on the starting tile', () => {
    const c = two();
    expect(c.move('a', { x: 2, y: 0 }).ok).toBe(true);
    expect(c.move('b', { x: 0, y: 0 }).ok).toBe(true);
    refused(c, 'a');
    c.undoMove('b');
    expect(c.undoMove('a').ok).toBe(true);
  });
  test('refused before moving and once the turn has ended', () => {
    const c = two();
    refused(c, 'a');
    expect(c.move('b', { x: 2, y: 0 }).ok).toBe(true);
    c.endPartyTurn();
    refused(c, 'b');
  });
});

describe('actions and outcome', () => {
  test('attack needs adjacent enemy; one action per turn', () => {
    const c = createCombat(grid(['.....']), [u('a', 'party', 0, 0), u('e', 'enemy', 2, 0)]);
    expect(c.act('a', 'attack', { x: 2, y: 0 }).ok).toBe(false);
    c.move('a', { x: 1, y: 0 });
    expect(c.act('a', 'attack', { x: 2, y: 0 }).ok).toBe(true);
    expect(hp(c, 'e')).toBe(10 - balance.attackDamage);
    expect(c.act('a', 'attack', { x: 2, y: 0 }).ok).toBe(false);
  });
  test("won when every enemy hp is 0; no input afterwards", () => {
    const c = createCombat(grid(['...']), [u('a', 'party', 0, 0), u('e', 'enemy', 1, 0, 1)]);
    expect(c.outcome()).toBe('ongoing');
    c.act('a', 'attack', { x: 1, y: 0 });
    expect(c.outcome()).toBe('won');
    expect(c.move('a', { x: 0, y: 0 }).ok).toBe(false);
  });
  test('lost when every party hp is 0', () => {
    const c = createCombat(grid(['...']), [u('a', 'party', 0, 0, 1), u('e', 'enemy', 1, 0)]);
    c.endPartyTurn();
    expect(c.outcome()).toBe('lost');
  });
});

describe('enemy turn', () => {
  test('enemies walk in from the board as it stands, then strike', () => {
    const c = createCombat(grid(['.........']), [u('a', 'party', 0, 0), u('e', 'enemy', 5, 0)]);
    c.endPartyTurn(); // e moves 3: 5 -> 2, not adjacent, no damage
    expect(at(c, 'e')).toEqual({ x: 2, y: 0 });
    expect(hp(c, 'a')).toBe(10);
    c.endPartyTurn(); // moves to 1 and hits
    expect(at(c, 'e')).toEqual({ x: 1, y: 0 });
    expect(hp(c, 'a')).toBe(10 - balance.attackDamage);
  });
  test('stepping away does not shake off an enemy that can follow', () => {
    const c = createCombat(grid(['.......', '.......']), [u('a', 'party', 1, 0), u('e', 'enemy', 2, 0)]);
    expect(c.move('a', { x: 3, y: 1 }).ok).toBe(true);
    c.endPartyTurn();
    expect(hp(c, 'a')).toBe(10 - balance.attackDamage);
  });
  test('turn flags reset after endPartyTurn', () => {
    const c = createCombat(grid(['.....']), [u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)]);
    c.move('a', { x: 1, y: 0 });
    c.endPartyTurn();
    expect(c.move('a', { x: 0, y: 0 }).ok).toBe(true);
  });
});

describe('defeated units', () => {
  test('removed from order, tile held while downed, turn continues, party of one still plays', () => {
    const c = createCombat(grid(['.....']), [
      u('a', 'party', 0, 0), u('b', 'party', 3, 0, 1), u('e', 'enemy', 4, 0),
    ]);
    c.endPartyTurn(); // e hits b (hp 1) and defeats it
    expect(c.order().map((x) => x.id)).toEqual(['a', 'e']);
    expect(c.move('b', { x: 2, y: 0 }).ok).toBe(false);
    expect(c.act('b', 'attack', { x: 4, y: 0 }).ok).toBe(false);
    expect(c.move('a', { x: 3, y: 0 }).ok).toBe(false); // b is downed there
    expect(c.outcome()).toBe('ongoing');
    expect(c.survivors('party')).toEqual(['a']);
  });
});

describe('createCombat validation', () => {
  test('rejects overlapping, void and out-of-bounds units', () => {
    const g = grid(['.#.']);
    expect(() => createCombat(g, [u('a', 'party', 0, 0), u('b', 'enemy', 0, 0)])).toThrow();
    expect(() => createCombat(g, [u('a', 'party', 1, 0)])).toThrow();
    expect(() => createCombat(g, [u('a', 'party', 5, 5)])).toThrow();
  });
});

describe('push / pull / throw actions', () => {
  const row = ['.......', '.......'];
  const mk2 = (units: Unit[], props: import('./objects').Prop[] = [], rows = row) =>
    createCombat(grid(rows), units, props);

  test('push moves an adjacent enemy away from the actor and stops at the wall', () => {
    const c = mk2([u('a', 'party', 4, 0), u('e', 'enemy', 5, 0)]);
    expect(c.act('a', 'push', { x: 5, y: 0 }).ok).toBe(true);
    expect(at(c, 'e')).toEqual({ x: 6, y: 0 }); // 2 tiles asked, wall after 1
    expect(c.act('a', 'push', { x: 6, y: 0 }).ok).toBe(false); // already acted
  });
  test('push needs an adjacent enemy', () => {
    const c = mk2([u('a', 'party', 0, 0), u('e', 'enemy', 3, 0)]);
    expect(c.act('a', 'push', { x: 3, y: 0 }).ok).toBe(false);
  });
  test('pull drags an enemy in line toward the actor, not past them', () => {
    const c = mk2([u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)]);
    expect(c.act('a', 'pull', { x: 4, y: 0 }).ok).toBe(true);
    expect(at(c, 'e')).toEqual({ x: 2, y: 0 });
  });
  test('pull rejects adjacent, off-line and too-far targets', () => {
    const c = mk2([u('a', 'party', 0, 0), u('e', 'enemy', 1, 0)]);
    expect(c.act('a', 'pull', { x: 1, y: 0 }).ok).toBe(false);
    const d = mk2([u('a', 'party', 0, 0), u('e', 'enemy', 3, 1)]);
    expect(d.act('a', 'pull', { x: 3, y: 1 }).ok).toBe(false);
    const f = mk2([u('a', 'party', 0, 0), u('e', 'enemy', 6, 0)]);
    expect(f.act('a', 'pull', { x: 6, y: 0 }).ok).toBe(false);
  });
  test('throw uses an adjacent prop on a tile in range', () => {
    const c = mk2([u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)], [{ id: 'p', kind: 'barrel', pos: { x: 0, y: 1 } }]);
    expect(c.act('a', 'throw', { x: 4, y: 0 }).ok).toBe(true);
    expect(hp(c, 'e')).toBe(10 - balance.barrelDamage);
    expect(c.props).toHaveLength(0);
  });
  test('throw rejects: no adjacent prop, out of range', () => {
    const none = mk2([u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)], [{ id: 'p', kind: 'barrel', pos: { x: 3, y: 1 } }]);
    expect(none.act('a', 'throw', { x: 4, y: 0 }).ok).toBe(false);
    const far = mk2([u('a', 'party', 0, 0), u('e', 'enemy', 6, 1)], [{ id: 'p', kind: 'barrel', pos: { x: 0, y: 1 } }]);
    expect(far.act('a', 'throw', { x: 6, y: 1 }).ok).toBe(false);
    expect(far.props).toHaveLength(1);
  });
  test('actTargets lists exactly the tiles act would accept', () => {
    const c = mk2([u('a', 'party', 1, 0), u('e', 'enemy', 2, 0)]);
    expect(c.actTargets('a', 'attack')).toEqual([{ x: 2, y: 0 }]);
    expect(c.actTargets('a', 'pull')).toEqual([]);
    expect(c.actTargets('nobody', 'attack')).toEqual([]);
  });
});

describe('skills in combat', () => {
  const sk = (id: string, skills: string[], x: number, y: number, side: Unit['side'] = 'party'): Unit => ({ ...u(id, side, x, y), skills });
  const g = (rows: string[]) => parseMap(rows, { min: 1, max: 11 });
  const open = ['.......', '.......'];

  test('a learned skill can be used, an unlearned one cannot', () => {
    const c = createCombat(g(open), [sk('a', ['hook'], 0, 0), u('e', 'enemy', 4, 0)]);
    expect(c.act('a', 'hook', { x: 4, y: 0 }).ok).toBe(true); // Kail: pull 2
    expect(at(c, 'e')).toEqual({ x: 2, y: 0 });
    const d = createCombat(g(open), [u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)]);
    expect(d.act('a', 'hook', { x: 4, y: 0 }).ok).toBe(false);
  });
  test('passive skills cannot be used as actions', () => {
    const c = createCombat(g(open), [sk('a', ['grit'], 0, 0), u('e', 'enemy', 1, 0)]);
    expect(c.act('a', 'grit', { x: 1, y: 0 }).ok).toBe(false);
  });
  test('mop makes a slick tile', () => {
    const c = createCombat(g(open), [sk('a', ['mop'], 0, 0), u('e', 'enemy', 6, 1)]);
    expect(c.act('a', 'mop', { x: 2, y: 0 }).ok).toBe(true);
    expect(c.grid.tiles[0][2].kind).toBe('slick');
  });
  test('channel needs water or a well next to the user', () => {
    const dry = createCombat(g(open), [sk('p', ['channel'], 1, 0), u('e', 'enemy', 6, 1)]);
    expect(dry.act('p', 'channel', { x: 3, y: 0 }).ok).toBe(false);
    const wet = createCombat(g(['~......', '.......']), [sk('p', ['channel'], 1, 0), u('e', 'enemy', 6, 1)]);
    expect(wet.act('p', 'channel', { x: 3, y: 0 }).ok).toBe(true);
    expect(wet.grid.tiles[0][3].kind).toBe('water');
  });
  test('events: attack beside water, final blow and skill use', () => {
    const c = createCombat(g(['~......', '.......']), [sk('a', ['cleave'], 1, 0), u('e', 'enemy', 2, 0, 3)]);
    expect(c.act('a', 'cleave', { x: 2, y: 0 }).ok).toBe(true);
    const ev = c.events.map((x) => x.event);
    expect(ev).toContain('attack_beside_water');
    expect(ev).toContain('final_blow');
    expect(c.events.find((x) => x.event === 'skill_used')?.skillId).toBe('cleave');
  });
  test('use_well heals and logs; it needs an adjacent well', () => {
    const c = createCombat(g(['W......']), [{ ...u('a', 'party', 1, 0), hp: 4, maxHp: 10 }, u('e', 'enemy', 6, 0)]);
    expect(c.act('a', 'use_well', { x: 0, y: 0 }).ok).toBe(true);
    expect(hp(c, 'a')).toBe(4 + balance.wellHeal);
    expect(c.events.some((x) => x.event === 'use_well')).toBe(true);
    const far = createCombat(g(['W......']), [u('a', 'party', 3, 0), u('e', 'enemy', 6, 0)]);
    expect(far.act('a', 'use_well', { x: 0, y: 0 }).ok).toBe(false);
  });
  test('standing on a dirty tile at the end of the turn logs turn_on_dirty', () => {
    const c = createCombat(g([',......']), [u('a', 'party', 0, 0), u('e', 'enemy', 6, 0)]);
    c.endPartyTurn();
    expect(c.events.filter((x) => x.event === 'turn_on_dirty')).toHaveLength(1);
  });
  test('an enemy shoved off a slick tile falls: cleave does double and it skips its next turn', () => {
    const c = createCombat(g(['.=.....', '.......']), [
      u('b', 'party', 0, 0), sk('a', ['cleave'], 4, 1), u('e', 'enemy', 1, 0, 20),
    ]);
    expect(c.act('b', 'push', { x: 1, y: 0 }).ok).toBe(true); // slick adds a tile: lands on (4,0)
    expect(at(c, 'e')).toEqual({ x: 4, y: 0 });
    expect(c.act('a', 'cleave', { x: 4, y: 0 }).ok).toBe(true);
    expect(hp(c, 'e')).toBe(20 - balance.attackDamage * 2);
    c.endPartyTurn();
    expect(hp(c, 'a')).toBe(10); // it spent the turn getting up
    c.endPartyTurn();
    expect(hp(c, 'a')).toBe(10 - balance.attackDamage); // next turn it hits again
  });
});

describe('character stats in combat', () => {
  const g = (rows: string[]) => parseMap(rows, { min: 1, max: 11 });
  test('a unit move stat overrides the default move range', () => {
    const c = createCombat(g(['.........']), [{ ...u('a', 'party', 0, 0), move: 5 }, u('e', 'enemy', 8, 0)]);
    expect(c.move('a', { x: 5, y: 0 }).ok).toBe(true);
    const d = createCombat(g(['.........']), [{ ...u('a', 'party', 0, 0), move: 1 }, u('e', 'enemy', 8, 0)]);
    expect(d.move('a', { x: 2, y: 0 }).ok).toBe(false);
  });
  test('damage and shove bonuses add to attacks and pushes', () => {
    const c = createCombat(g(['.........']), [{ ...u('a', 'party', 0, 0), damage: 2, shove: 1 }, u('e', 'enemy', 1, 0)]);
    c.act('a', 'attack', { x: 1, y: 0 });
    expect(hp(c, 'e')).toBe(10 - balance.attackDamage - 2);
    const p = createCombat(g(['.........']), [{ ...u('a', 'party', 0, 0), shove: 1 }, u('e', 'enemy', 1, 0)]);
    p.act('a', 'push', { x: 1, y: 0 });
    expect(at(p, 'e')).toEqual({ x: 1 + balance.pushDist + 1, y: 0 });
  });
  test('throwBonus extends throwing range', () => {
    const props = [{ id: 'p', kind: 'barrel' as const, pos: { x: 0, y: 1 } }];
    const far = { x: 0 + balance.throwRange + 1, y: 0 };
    const base = createCombat(g(['.........', '.........']), [u('a', 'party', 0, 0), u('e', 'enemy', 8, 1)], props);
    expect(base.act('a', 'throw', far).ok).toBe(false);
    const buffed = createCombat(g(['.........', '.........']), [{ ...u('a', 'party', 0, 0), throwBonus: 1 }, u('e', 'enemy', 8, 1)], props);
    expect(buffed.act('a', 'throw', far).ok).toBe(true);
  });
});

describe('height advantage', () => {
  const make = (rows: string, heights: string, units: Unit[], props: Prop[] = []) =>
    createCombat(parseMap([rows], { min: 1, max: 11 }, [heights]), units, props);

  test('attacking down hits harder, attacking up weaker', () => {
    const down = make('..', '10', [u('a', 'party', 0, 0), u('e', 'enemy', 1, 0)]);
    down.act('a', 'attack', { x: 1, y: 0 });
    expect(hp(down, 'e')).toBe(6);
    const up = make('..', '01', [u('a', 'party', 0, 0), u('e', 'enemy', 1, 0)]);
    up.act('a', 'attack', { x: 1, y: 0 });
    expect(hp(up, 'e')).toBe(8);
  });
  test('enemies get the same bonus', () => {
    const c = make('..', '01', [u('a', 'party', 0, 0), u('e', 'enemy', 1, 0)]);
    c.endPartyTurn();
    expect(hp(c, 'a')).toBe(6);
  });
  test('high ground throws one tile further', () => {
    const bucket: Prop[] = [{ id: 'b', kind: 'bucket', pos: { x: 1, y: 0 } }];
    const units = [u('a', 'party', 0, 0), u('e', 'enemy', 6, 0)];
    const targets = (h: string) => make('.......', h, units, bucket).actTargets('a', 'throw').map((p) => p.x);
    expect(targets('1000000')).toContain(5);
    expect(targets('0000000')).not.toContain(5);
  });
  test('high ground extends a ranged attack but not a melee one', () => {
    const c = make('....', '1000', [u('a', 'party', 0, 0), u('e', 'enemy', 3, 0)]);
    expect(checkEffect(c, c.units[0], { kind: 'attack', dmg: 1, range: 2 }, { x: 3, y: 0 })).toBeNull();
    expect(checkEffect(c, c.units[0], { kind: 'attack', dmg: 1 }, { x: 3, y: 0 })).not.toBeNull();
  });
});

test('an enemy walks around a cliff instead of waiting under it', () => {
  const g = parseMap(['.....', '.....', '.....'], { min: 1, max: 11 }, ['00300', '00300', '00000']);
  const c = createCombat(g, [u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)]);
  for (let i = 0; i < 6; i++) c.endPartyTurn();
  expect(hp(c, 'a')).toBeLessThan(10);
});

describe('deployment', () => {
  // two party spawns on the left, a void inside the zone, the enemy far away
  const rows = ['P......', '.#.....', 'P.....E'];
  const start = () => createCombat(grid(rows), [u('a', 'party', 0, 0), u('b', 'party', 0, 2), u('e', 'enemy', 6, 2)], [{ id: 'barrel1', kind: 'barrel', pos: { x: 1, y: 0 } }]);
  const keys = (ps: { x: number; y: number }[]) => ps.map((p) => `${p.x},${p.y}`).sort();

  test('the zone is the open ground within reach of the spawns', () => {
    // radius 2 around (0,0) and (0,2), without the void (1,1) and the barrel (1,0)
    expect(keys(start().deployZone())).toEqual(['0,0', '0,1', '0,2', '1,2', '2,0', '2,2']);
  });
  test('placing a unit does not use its move, and the enemy goes for the new spot', () => {
    const c = start();
    expect(c.deploy('b', { x: 2, y: 2 }).ok).toBe(true);
    expect(at(c, 'b')).toEqual({ x: 2, y: 2 });
    expect(c.units.find((x) => x.id === 'b')!.moved).toBe(false);
    c.endPartyTurn();
    expect(at(c, 'e')).toEqual({ x: 3, y: 2 });
    expect(hp(c, 'b')).toBeLessThan(10);
  });
  test('placing a unit on an ally swaps them', () => {
    const c = start();
    expect(c.deploy('a', { x: 0, y: 2 }).ok).toBe(true);
    expect(at(c, 'a')).toEqual({ x: 0, y: 2 });
    expect(at(c, 'b')).toEqual({ x: 0, y: 0 });
  });
  test('rejects tiles outside the zone and enemy units', () => {
    const c = start();
    expect(c.deploy('a', { x: 4, y: 0 }).ok).toBe(false);
    expect(c.deploy('a', { x: 1, y: 0 }).ok).toBe(false); // barrel
    expect(c.deploy('e', { x: 2, y: 0 }).ok).toBe(false);
  });
  test('closes once the fight has begun', () => {
    const moved = start();
    expect(moved.canDeploy()).toBe(true);
    expect(moved.move('a', { x: 0, y: 1 }).ok).toBe(true); // the barrel and the void wall off the rest
    expect(moved.canDeploy()).toBe(false);
    expect(moved.deploy('b', { x: 2, y: 2 }).ok).toBe(false);
    const ended = start();
    ended.endPartyTurn();
    expect(ended.canDeploy()).toBe(false);
  });
});

describe('tactical preview (previewAct)', () => {
  test('returns null on invalid target and never mutates live combat state', () => {
    const c = createCombat(grid(['.===...', '.......']), [
      { ...u('a', 'party', 0, 0), skills: ['oil_flask'] },
      u('e1', 'enemy', 1, 0, 20),
      u('b', 'party', 3, 0, 20),
    ], [{ id: 'bar', kind: 'barrel', pos: { x: 4, y: 0 } }]);

    expect(c.previewAct('a', 'oil_flask', { x: 0, y: 1 })).toBeNull();

    const p = c.previewAct('a', 'oil_flask', { x: 1, y: 0 });
    expect(p).not.toBeNull();
    // Live combat is untouched
    expect(c.units.find((x) => x.id === 'a')!.acted).toBe(false);
    expect(hp(c, 'e1')).toBe(20);
    expect(hp(c, 'b')).toBe(20);
    expect(c.props).toHaveLength(1);
    expect(c.grid.tiles[0][1].kind).toBe('slick');
    expect(c.takeFx()).toEqual([]);

    // Preview reports blast tiles and friendly fire on ally `b`
    expect(p!.blasts.length).toBeGreaterThanOrEqual(4);
    const allyHit = p!.hits.find((h) => h.id === 'b')!;
    expect(allyHit.side).toBe('party');
    expect(allyHit.hpDelta).toBe(-(balance.igniteDamage + balance.barrelDamage));
    expect(allyHit.addedStatuses).toContain('burn');
  });

  test('predicts push into wall (Slam) and push into void (voidFall + killed)', () => {
    const wallMap = createCombat(grid(['...B.']), [u('a', 'party', 0, 0), u('e', 'enemy', 1, 0, 10)]);
    const slam = wallMap.previewAct('a', 'push', { x: 1, y: 0 })!;
    expect(slam.hits[0].movedTo).toEqual({ x: 2, y: 0 });
    expect(slam.hits[0].hpDelta).toBe(-balance.wallSlamDamage);
    expect(slam.hits[0].notes).toContain('Slam!');

    const voidMap = createCombat(grid(['..#..']), [u('a', 'party', 0, 0), u('e', 'enemy', 1, 0, 70)]);
    const fall = voidMap.previewAct('a', 'push', { x: 1, y: 0 })!;
    expect(fall.hits[0].killed).toBe(true);
    expect(fall.hits[0].voidFall).toBe(true);
  });

  test('predicts heal and cleanse without mutating unit', () => {
    const c = createCombat(grid(['.....']), [
      { ...u('a', 'party', 0, 0), skills: ['herbal_bun'] },
      { ...u('b', 'party', 1, 0, 10), maxHp: 20, status: { poison: 2 } },
      u('e', 'enemy', 4, 0),
    ]);
    const p = c.previewAct('a', 'herbal_bun', { x: 1, y: 0 })!;
    expect(p.hits[0].hpDelta).toBe(3);
    expect(p.hits[0].notes).toContain('Cleansed');
    expect(hp(c, 'b')).toBe(10);
    expect(c.units.find((x) => x.id === 'b')!.status?.poison).toBe(2);
  });
});

describe('enemy reach', () => {
  const rows = ['......', '......'];
  const tiles = (list: { x: number; y: number }[]) => list.map((p) => `${p.x},${p.y}`).sort();

  test('a knocked down or dazed enemy threatens nothing', () => {
    for (const state of [{ prone: true }, { status: { dazed: 1 } }]) {
      const c = createCombat(grid(rows), [u('a', 'party', 0, 0), { ...u('e', 'enemy', 1, 0), ...state }]);
      expect(c.reachOf('e')).toEqual([]);
    }
  });

  test('a fallen unit under another does not break the preview', () => {
    const c = createCombat(grid(rows), [u('a', 'party', 0, 0), u('b', 'enemy', 1, 0, 1), u('p', 'party', 2, 1), u('e', 'enemy', 3, 1)]);
    c.act('a', 'attack', { x: 1, y: 0 });
    expect(c.move('a', { x: 1, y: 0 }).ok).toBe(true);
    expect(c.previewAct('p', 'attack', { x: 3, y: 1 })?.hits.map((h) => h.id)).toEqual(['e']);
  });

  test('reach is where an enemy can strike after moving', () => {
    const c = createCombat(grid(['.......']), [u('a', 'party', 0, 0), { ...u('e', 'enemy', 6, 0), move: 1 }]);
    expect(tiles(c.reachOf('e'))).toEqual(['4,0', '5,0', '6,0']);
    expect(c.reachOf('a')).toEqual([]);
  });

  test('reach of a thrower is a straight line that a wall stops', () => {
    const c = createCombat(grid(['..B....']), [u('a', 'party', 0, 0), { ...u('e', 'enemy', 6, 0), move: 0, range: 4 }]);
    expect(tiles(c.reachOf('e'))).toEqual(['3,0', '4,0', '5,0']);
  });
});

describe('whyNot', () => {
  const fight = (party: Partial<Unit> = {}, ex = 1) =>
    createCombat(grid(['......', '......']), [{ ...u('a', 'party', 0, 0), ...party }, u('e', 'enemy', ex, 0)]);

  test('null when the action has a target', () => {
    expect(fight().whyNot('a', 'attack')).toBeNull();
  });
  test('gives the one reason that holds on every tile', () => {
    expect(fight().whyNot('a', 'throw')).toBe('no prop next to the unit');
    expect(fight().whyNot('a', 'use_well')).toBe('no well next to the unit');
    expect(fight({ injuries: ['arm'] }).whyNot('a', 'push')).toBe('broken arm');
  });
  test('sums up reasons that differ from tile to tile', () => {
    expect(fight({}, 4).whyNot('a', 'attack')).toBe('nothing in range');
  });
  test('help says whether anyone is down', () => {
    const c = createCombat(grid(['......']), [u('a', 'party', 0, 0), u('b', 'party', 3, 0), u('e', 'enemy', 5, 0)]);
    expect(c.whyNot('a', 'help')).toBe('nobody is down');
    c.damage(c.units[1], 99);
    expect(c.whyNot('a', 'help')).toBe('not beside a downed ally');
    c.move('a', { x: 2, y: 0 });
    expect(c.whyNot('a', 'help')).toBeNull();
  });
  test('the Help preview shows the HP the ally gets up with', () => {
    const c = createCombat(grid(['....']), [u('a', 'party', 0, 0), u('b', 'party', 1, 0), u('e', 'enemy', 3, 0)]);
    c.damage(c.units[1], 99);
    expect(c.units[1].hp).toBe(0);
    const [hit] = c.previewAct('a', 'help', { x: 1, y: 0 })!.hits;
    expect(hit).toMatchObject({ id: 'b', killed: false });
    expect(hit.hpDelta).toBeGreaterThan(0);
  });
  test('a spent or dazed unit, and one that is not the party’s', () => {
    const c = fight();
    c.act('a', 'attack', { x: 1, y: 0 });
    expect(c.whyNot('a', 'attack')).toBe('already acted');
    expect(fight({ acted: true, status: { dazed: 1 } }).whyNot('a', 'attack')).toBe('dazed');
    expect(fight().whyNot('e', 'attack')).toBe('not a party unit');
  });
});

describe('takedowns', () => {
  const takedowns = (c: ReturnType<typeof createCombat>) => c.events.filter((e) => e.event === 'takedown');

  test('a killing hit counts one for whoever struck', () => {
    const c = createCombat(grid(['....']), [u('a', 'party', 0, 0), u('e', 'enemy', 1, 0, 1), u('f', 'enemy', 3, 0)]);
    expect(c.act('a', 'attack', { x: 1, y: 0 }).ok).toBe(true);
    expect(takedowns(c)).toEqual([expect.objectContaining({ unitId: 'a' })]);
  });
  test('so does a shove into the void', () => {
    const c = createCombat(grid(['...#']), [u('a', 'party', 1, 0), u('e', 'enemy', 2, 0)]);
    expect(c.act('a', 'push', { x: 2, y: 0 }).ok).toBe(true);
    expect(hp(c, 'e')).toBe(0);
    expect(takedowns(c)).toHaveLength(1);
  });
  test('a refused action and a preview count nothing', () => {
    const c = createCombat(grid(['......']), [u('a', 'party', 0, 0), u('e', 'enemy', 1, 0, 1), u('f', 'enemy', 5, 0)]);
    expect(c.act('a', 'attack', { x: 5, y: 0 }).ok).toBe(false);
    expect(c.previewAct('a', 'attack', { x: 1, y: 0 })).not.toBeNull();
    expect(takedowns(c)).toHaveLength(0);
  });
});

describe('Str, Mag, Def, Res', () => {
  const rows = ['.....'];
  const hero = (over: Partial<Unit> = {}): Unit => ({ ...u('a', 'party', 0, 0), ...over });
  const foe = (over: Partial<Unit> = {}): Unit => ({ ...u('e', 'enemy', 1, 0, 40), ...over });
  const lost = (a: Unit, e: Unit, action = 'attack') => {
    const c = createCombat(grid(rows), [a, e]);
    expect(c.act('a', action, { x: 1, y: 0 }).ok).toBe(true);
    return e.hp - hp(c, 'e');
  };

  test('an attack adds Str and loses Def, never below 1', () => {
    expect(lost(hero({ str: 4 }), foe({ def: 2 }))).toBe(balance.attackDamage + 4 - 2);
    expect(lost(hero({ str: 4 }), foe({ def: 99 }))).toBe(1);
  });
  test('a tech class skill uses Mag against Res, whoever carries it', () => {
    const butcher = hero({ skills: ['arc_bolt'], str: 9, mag: 4 });
    expect(lost(butcher, foe({ def: 99, res: 2 }), 'arc_bolt')).toBe(3 + 4 - 2);
  });
  test('shoves, walls and poison ignore Str, Def and Res', () => {
    const shoved = (e: Unit) => {
      const c = createCombat(grid(['..B..']), [hero({ str: 9, mag: 9 }), e]);
      c.act('a', 'push', { x: 1, y: 0 });
      return e.hp - hp(c, 'e');
    };
    const soft = shoved(foe());
    expect(soft).toBeGreaterThan(0);
    expect(shoved(foe({ def: 99, res: 99 }))).toBe(soft);

    const c = createCombat(grid(rows), [hero(), foe({ def: 99, res: 99, status: { poison: 2 }, prone: true })]);
    c.endPartyTurn();
    expect(hp(c, 'e')).toBe(40 - balance.status.poison.damage);
  });
  test('healing adds a third of Mag', () => {
    const c = createCombat(grid(rows), [hero({ skills: ['warm_loaf'], mag: 6 }), { ...u('b', 'party', 1, 0, 20), hp: 5 }, u('e', 'enemy', 4, 0)]);
    c.act('a', 'warm_loaf', { x: 1, y: 0 });
    expect(hp(c, 'b')).toBe(5 + 3 + 2);
  });
  test('an enemy hits with its own strength, less the matching guard', () => {
    const taken = (e: Partial<Unit>) => {
      const c = createCombat(grid(rows), [{ ...u('a', 'party', 0, 0, 30), def: 2, res: 5 }, foe(e)]);
      c.endPartyTurn();
      return 30 - hp(c, 'a');
    };
    expect(taken({ str: 9 })).toBe(7);
    expect(taken({ str: 9, magic: true })).toBe(4);
    expect(taken({ str: 1 })).toBe(1);
  });
});

describe('hit, crit and double attack', () => {
  type C = ReturnType<typeof createCombat>;
  const hero = (stats: Partial<Unit> = {}): Unit => ({ ...u('a', 'party', 0, 0), skills: ['strike', 'mob_rage'], ...stats });
  const foe = (stats: Partial<Unit> = {}, x = 1): Unit => ({ ...u('e', 'enemy', x, 0, 100), ...stats });
  const duel = (a: Partial<Unit> = {}, e: Partial<Unit> = {}, seed?: number, x = 1, props: Prop[] = []) =>
    createCombat(grid(['........']), [hero(a), foe(e, x)], props, { seed });
  const lost = (c: C) => 100 - hp(c, 'e');
  const missed = (c: C) => c.takeFx().some((f) => f.type === 'note' && f.text === 'Miss');

  test('without a seed everything lands and nothing crits', () => {
    const c = duel({ dex: 300 }, { spd: 99 });
    c.act('a', 'attack', { x: 1, y: 0 });
    expect(lost(c)).toBe(3);
  });
  test('a miss does no damage or status, shows Miss, and still counts the skill as used', () => {
    const c = duel({}, { spd: 99 }, 0);
    expect(c.act('a', 'strike', { x: 1, y: 0 }).ok).toBe(true);
    expect(lost(c)).toBe(0);
    expect(missed(c)).toBe(true);
    expect(c.events.map((e) => e.event)).toContain('skill_used');
  });
  test('a crit doubles the damage', () => {
    const c = duel({ dex: 300 }, {}, 1);
    c.act('a', 'attack', { x: 1, y: 0 });
    expect(lost(c)).toBe(6);
    expect(c.takeFx().some((f) => f.type === 'note' && f.id === 'e' && f.text === 'Critical!')).toBe(true);
  });
  test('a missed pull or push does not move', () => {
    const pulled = duel({}, { spd: 99 }, 1, 3);
    pulled.act('a', 'pull', { x: 3, y: 0 });
    expect(at(pulled, 'e')).toEqual({ x: 3, y: 0 });
    const pushed = duel({ rule: 'stun' }, { spd: 99 }, 1);
    pushed.act('a', 'push', { x: 1, y: 0 });
    expect(at(pushed, 'e')).toEqual({ x: 1, y: 0 });
    expect(pushed.units[1].status).toBeUndefined();
  });
  test('a missed throw still breaks the barrel but leaves the target unhurt', () => {
    const c = duel({}, { spd: 99, status: { burn: 2 } }, 1, 3, [{ id: 'bar', kind: 'barrel', pos: { x: 1, y: 0 } }]);
    expect(c.act('a', 'throw', { x: 3, y: 0 }).ok).toBe(true);
    expect(c.props).toHaveLength(0);
    expect(lost(c)).toBe(0);
    expect(missed(c)).toBe(true);
  });
  test('a fire attack on a barrel tile never rolls', () => {
    const c = createCombat(grid(['....']), [{ ...hero(), skills: ['oil_flask'] }, foe({}, 3)], [{ id: 'bar', kind: 'barrel', pos: { x: 1, y: 0 } }], { seed: 1 });
    c.act('a', 'oil_flask', { x: 1, y: 0 });
    expect(c.props).toHaveLength(0);
  });
  test('Spd 3 ahead strikes twice, 2 ahead once, and enemies do the same', () => {
    const twice = duel({ spd: 3 });
    twice.act('a', 'attack', { x: 1, y: 0 });
    expect(lost(twice)).toBe(6);
    const once = duel({ spd: 2 });
    once.act('a', 'attack', { x: 1, y: 0 });
    expect(lost(once)).toBe(3);
    const c = duel({ hp: 30, maxHp: 30 }, { spd: 3 });
    c.endPartyTurn();
    expect(hp(c, 'a')).toBe(30 - 6);
  });
  test('an enemy can miss', () => {
    const c = duel({ spd: 99 }, {}, 1);
    c.endPartyTurn();
    expect(hp(c, 'a')).toBe(10);
    expect(missed(c)).toBe(true);
  });
  test('the same seed and actions give the same result, and looking at odds does not shift the rolls', () => {
    const play = (seed: number, look: boolean) => {
      // about half of these land
      const c = duel({ hp: 90, maxHp: 90 }, { spd: 18 }, seed);
      for (let i = 0; i < 6; i++) {
        if (look) {
          c.previewAct('a', 'attack', { x: 1, y: 0 });
          c.odds('a', 'attack', { x: 1, y: 0 });
          c.reachOf('e');
        }
        c.act('a', 'attack', { x: 1, y: 0 });
        c.endPartyTurn();
      }
      return c.units;
    };
    expect(play(7, false)).toEqual(play(7, false));
    expect(play(7, true)).toEqual(play(7, false));
    const totals = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((s) => play(s, false)[1].hp));
    expect(totals.size).toBeGreaterThan(1);
  });
  test('odds reports honest percents, damage and doubling', () => {
    const c = duel({ spd: 3 }, {}, 1);
    expect(c.odds('a', 'attack', { x: 1, y: 0 })).toEqual({ hit: 92.2, crit: 5, damage: 3, double: true, effective: false, flank: false, guarded: false, bond: 0 });
    expect(c.odds('a', 'mob_rage', { x: 1, y: 0 })).toMatchObject({ hit: 82.3, crit: 15 });
    expect(c.odds('a', 'push', { x: 1, y: 0 })).toEqual({ hit: 95.65, crit: null, damage: 0, double: false, effective: false, flank: false, guarded: false, bond: 0 });
    expect(c.odds('a', 'attack', { x: 2, y: 0 })).toBeNull();
  });
});

describe('bodyguards', () => {
  const foe = (id: string, x: number, y: number, guards = false): Unit => ({ ...u(id, 'enemy', x, y), ...(guards ? { guards: true } : {}) });
  const hitFor = (c: ReturnType<typeof createCombat>, target: string, at: { x: number; y: number }) => c.odds('a', 'attack', at)!.damage;
  const strong = { ...u('a', 'party', 0, 0), str: 4 };

  test('a foe beside a bodyguard takes balance.guarded less from each hit', () => {
    const lone = createCombat(grid(['.....', '.....']), [strong, foe('e', 1, 0)]);
    const guarded = createCombat(grid(['.....', '.....']), [strong, foe('e', 1, 0), foe('g', 1, 1, true)]);
    expect(hitFor(guarded, 'e', { x: 1, y: 0 })).toBe(hitFor(lone, 'e', { x: 1, y: 0 }) - balance.guarded);
  });

  test('two bodyguards beside a foe do not stack', () => {
    const one = createCombat(grid(['.....', '.....']), [strong, foe('e', 1, 0), foe('g', 1, 1, true)]);
    const two = createCombat(grid(['.....', '.....']), [strong, foe('e', 1, 0), foe('g', 1, 1, true), foe('h', 0, 1, true)]);
    expect(hitFor(two, 'e', { x: 1, y: 0 })).toBe(hitFor(one, 'e', { x: 1, y: 0 }));
  });

  test('a bodyguard does not guard itself, nor a foe it is not beside', () => {
    const lone = createCombat(grid(['.....', '.....']), [strong, foe('g', 1, 0, true)]);
    const far = createCombat(grid(['.....', '.....']), [strong, foe('e', 1, 0), foe('g', 3, 0, true)]);
    const plain = createCombat(grid(['.....', '.....']), [strong, foe('e', 1, 0)]);
    expect(hitFor(lone, 'g', { x: 1, y: 0 })).toBe(hitFor(createCombat(grid(['.....', '.....']), [strong, foe('g', 1, 0)]), 'g', { x: 1, y: 0 }));
    expect(hitFor(far, 'e', { x: 1, y: 0 })).toBe(hitFor(plain, 'e', { x: 1, y: 0 }));
  });
});

describe('effective and flank', () => {
  const heavy: Unit = { ...u('a', 'party', 0, 0), tags: ['heavy'] };
  const armored = (id: string, x: number, y: number, extra: Partial<Unit> = {}): Unit => ({ ...u(id, 'enemy', x, y, 100), type: 'armored', ...extra });
  const guard = (x: number, y: number): Unit => armored('g', x, y, { guards: true });
  const ally = (x: number, y: number, hp = 10): Unit => ({ ...u('b', 'party', x, y, hp) });
  const grid3 = () => grid(['.....', '.....', '.....']);
  const dmg = (units: Unit[], action = 'attack') => createCombat(grid3(), units).odds('a', action, { x: 1, y: 0 })!.damage;

  test('a heavy hit on an armored foe adds balance.effective', () => {
    expect(dmg([heavy, armored('e', 1, 0)])).toBe(3 + balance.effective);
  });

  test('a foe weak to another tag gets no effective bonus, and neither does a plain attacker', () => {
    expect(dmg([heavy, u('e', 'enemy', 1, 0)])).toBe(3);
    expect(dmg([{ ...heavy, tags: ['melee'] }, armored('e', 1, 0)])).toBe(3);
    expect(createCombat(grid3(), [{ ...heavy, tags: undefined }, armored('e', 1, 0)]).odds('a', 'attack', { x: 1, y: 0 })!.effective).toBe(false);
  });

  test('an ally across the foe flanks it and adds balance.flank', () => {
    expect(dmg([heavy, ally(2, 0), armored('e', 1, 0)])).toBe(3 + balance.effective + balance.flank);
  });

  test('a bodyguard beside the foe takes balance.guarded off the flanked hit', () => {
    expect(dmg([heavy, ally(2, 0), armored('e', 1, 0), guard(1, 1)])).toBe(3 + balance.effective + balance.flank - balance.guarded);
  });

  test('a diagonal ally or a downed ally does not flank', () => {
    expect(dmg([heavy, ally(2, 1), armored('e', 1, 0)])).toBe(3 + balance.effective);
    expect(dmg([heavy, ally(2, 0, 0), armored('e', 1, 0)])).toBe(3 + balance.effective);
  });

  test('an ally one tile too far behind the foe does not flank', () => {
    expect(dmg([heavy, ally(3, 0), armored('e', 1, 0)])).toBe(3 + balance.effective);
  });

  test('effective and flank count against Def and never drop a hit below 1', () => {
    expect(dmg([heavy, ally(2, 0), armored('e', 1, 0, { def: 20 })])).toBe(1);
  });

  test('foes never flank: an enemy blow is the same with or without an ally behind the victim', () => {
    const bare = createCombat(grid3(), [ally(1, 0, 100), armored('e', 2, 0)]);
    const backed = createCombat(grid3(), [ally(1, 0, 100), armored('e', 2, 0), armored('f', 0, 0)]);
    expect(backed.foeOdds('e', 'b')!.damage).toBe(bare.foeOdds('e', 'b')!.damage);
  });

  test('push and other non-attack actions get neither bonus', () => {
    const c = createCombat(grid3(), [heavy, ally(2, 0), armored('e', 1, 0)]);
    expect(c.odds('a', 'push', { x: 1, y: 0 })).toMatchObject({ damage: 0, effective: false, flank: false });
  });

  test('odds says which bonuses apply, and the hit that lands loses exactly that much HP', () => {
    const units = [heavy, ally(2, 0), armored('e', 1, 0)];
    const forecast = createCombat(grid3(), units).odds('a', 'attack', { x: 1, y: 0 })!;
    expect(forecast).toMatchObject({ effective: true, flank: true, guarded: false });
    const c = createCombat(grid3(), units);
    c.act('a', 'attack', { x: 1, y: 0 });
    expect(100 - hp(c, 'e')).toBe(forecast.damage);
  });

  test('a crit doubles the flanked, effective hit; a double attack takes it twice', () => {
    const units = [heavy, ally(2, 0), armored('e', 1, 0)];
    for (let seed = 1; seed < 500; seed++) {
      const c = createCombat(grid3(), units, [], { seed });
      const forecast = c.odds('a', 'attack', { x: 1, y: 0 })!;
      c.act('a', 'attack', { x: 1, y: 0 });
      if (c.takeFx().some((f) => f.type === 'note' && f.text === 'Critical!')) {
        expect(100 - hp(c, 'e')).toBe(forecast.damage * balance.hit.critMult);
        return;
      }
    }
    throw new Error('no seed in range crits');
  });

  test('a unit that is faster by the double margin strikes twice', () => {
    const units = [{ ...heavy, spd: 3 }, ally(2, 0), armored('e', 1, 0)];
    const c = createCombat(grid3(), units);
    const forecast = c.odds('a', 'attack', { x: 1, y: 0 })!;
    expect(forecast.double).toBe(true);
    c.act('a', 'attack', { x: 1, y: 0 });
    expect(100 - hp(c, 'e')).toBe(2 * forecast.damage);
  });

  test('enemyOrder lists living enemies in phase order without party or KOed units', () => {
    const c = createCombat(grid3(), [
      heavy,
      { id: 'e1', side: 'enemy', hp: 10, maxHp: 10, pos: { x: 1, y: 0 }, moved: false, acted: false },
      { id: 'e2', side: 'enemy', hp: 0, maxHp: 10, pos: { x: 2, y: 0 }, moved: false, acted: false },
      { id: 'e3', side: 'enemy', hp: 10, maxHp: 10, pos: { x: 2, y: 1 }, moved: false, acted: false },
    ]);
    expect(c.enemyOrder().map((u) => u.id)).toEqual(['e1', 'e3']);
  });

  test('leaderSniped is true only when a leader fight is won with other enemies alive', () => {
    const snipe = createCombat(grid3(), [
      heavy,
      { id: 'e1', side: 'enemy', hp: 0, maxHp: 10, pos: { x: 1, y: 0 }, moved: false, acted: false },
      { id: 'e2', side: 'enemy', hp: 10, maxHp: 10, pos: { x: 2, y: 1 }, moved: false, acted: false },
    ], [], { goal: { kind: 'leader', id: 'e1' } });
    expect(snipe.leaderSniped()).toBe(true);

    const cleared = createCombat(grid3(), [
      heavy,
      { id: 'e1', side: 'enemy', hp: 0, maxHp: 10, pos: { x: 1, y: 0 }, moved: false, acted: false },
    ], [], { goal: { kind: 'leader', id: 'e1' } });
    expect(cleared.leaderSniped()).toBe(false);

    const defeat = createCombat(grid3(), [
      heavy,
      { id: 'e1', side: 'enemy', hp: 0, maxHp: 10, pos: { x: 1, y: 0 }, moved: false, acted: false },
    ]);
    expect(defeat.leaderSniped()).toBe(false);
  });
});
