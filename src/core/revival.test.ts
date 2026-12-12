import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { EVENTS } from '../data/events';
import { INJURIES } from '../data/injuries';
import { createCombat } from './combat';
import { Grid } from './grid';
import { newMeta, reviveFull } from './meta';
import { startRun } from './run';
import type { Run } from './run';
import { loadRun, serializeRun } from './save';
import type { Unit } from './types';

const setup = (seed = 1) => {
  const meta = newMeta(seed);
  const run = startRun(meta.roster, undefined, undefined, seed);
  return { meta, run, id: run.roster[1].id };
};
const put = (run: Run, kind: string) => {
  run.index = run.nodes.findIndex((n) => n.kind === kind);
  (run as unknown as { ways: number[] }).ways = [];
};
const [cheap, dear] = balance.revive.full;

describe('smelling salts', () => {
  test('one for sale per shop, one carried at a time', () => {
    const { run, id } = setup();
    run.coins = 999;
    expect(run.buySalts().ok).toBe(false); // at camp
    run.choose(run.options()[0]);
    put(run, 'shop');
    run.saltsForSale = true;
    expect(run.buySalts().ok).toBe(true);
    expect(run.coins).toBe(999 - balance.shop.salts);
    run.fallen.add(id);
    expect(run.reviveWithSalts(id).ok).toBe(true);
    expect(run.buySalts().ok).toBe(false); // sold out
  });
  test('bring someone back hurt and fragile, only out of combat stops', () => {
    const { run, id } = setup();
    run.fallen.add(id);
    expect(run.reviveWithSalts(id).ok).toBe(false); // none carried
    run.salts = true;
    put(run, 'combat');
    expect(run.reviveWithSalts(id).ok).toBe(false);
    put(run, 'camp');
    expect(run.reviveWithSalts(run.roster[0].id).ok).toBe(false); // standing
    expect(run.reviveWithSalts(id).ok).toBe(true);
    expect([run.salts, run.fallen.has(id), run.fragile.has(id), run.revives[id]]).toEqual([false, false, true, 1]);
    expect(run.injuries[id]).toHaveLength(1);
    expect(INJURIES[run.injuries[id][0]]).toBeDefined();
  });
});

describe('full revival', () => {
  test('costs banked renown, more the second time, and never a third', () => {
    const { meta, run, id } = setup();
    run.renown = 999; // not banked yet, so it does not count
    meta.renown = cheap - 1;
    run.fallen.add(id);
    expect(reviveFull(meta, run, id).ok).toBe(false);
    expect([meta.renown, run.fallen.has(id)]).toEqual([cheap - 1, true]);
    meta.renown = cheap + dear;
    expect(reviveFull(meta, run, id).ok).toBe(true);
    expect([meta.renown, run.fragile.has(id), run.injuries[id] ?? []]).toEqual([dear, false, []]);
    run.fallen.add(id);
    expect(reviveFull(meta, run, id).ok).toBe(true);
    expect(meta.renown).toBe(0);
    run.fallen.add(id);
    meta.renown = 999;
    run.salts = true;
    expect(reviveFull(meta, run, id).ok).toBe(false);
    expect(run.reviveWithSalts(id).ok).toBe(false);
    expect([meta.renown, run.salts]).toEqual([999, true]);
  });
  test('heals every injury but stays fragile', () => {
    const { meta, run, id } = setup();
    run.salts = true;
    run.fallen.add(id);
    run.reviveWithSalts(id);
    run.fallen.add(id);
    meta.renown = dear;
    expect(reviveFull(meta, run, id).ok).toBe(true);
    expect([run.injuries[id] ?? [], run.fragile.has(id)]).toEqual([[], true]);
  });
});

describe('in a fight', () => {
  const unit = (id: string, side: 'party' | 'enemy', x: number, y: number, over: Partial<Unit> = {}): Unit =>
    ({ id, side, pos: { x, y }, hp: 10, maxHp: 10, moved: false, acted: false, ...over });
  const fight = (over: Partial<Unit>, foe: Partial<Unit> = {}) => {
    const tiles = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => ({ kind: 'floor' as const, height: 0 })));
    const grid = new Grid(tiles, { party: [{ x: 0, y: 0 }], enemy: [{ x: 4, y: 4 }] });
    return createCombat(grid, [unit('a', 'party', 0, 0, over), unit('b', 'party', 0, 4), unit('e', 'enemy', 1, 0, foe)]);
  };
  test('the fragile die without being downed', () => {
    const c = fight({ fragile: true });
    c.damage(c.units[0], 99);
    expect(c.units[0].downed).toBeUndefined();
    expect(c.isFree({ x: 0, y: 0 })).toBe(true);
  });
  test('a broken arm rules out push, pull and throw but not attack', () => {
    const c = fight({ injuries: ['arm'] });
    expect(c.act('a', 'push', { x: 1, y: 0 }).ok).toBe(false);
    expect(c.act('a', 'attack', { x: 1, y: 0 }).ok).toBe(true);
  });
  test('a bad leg allows moving or acting, not both', () => {
    const walked = fight({ injuries: ['leg'] });
    walked.move('a', { x: 0, y: 1 });
    expect(walked.units[0].acted).toBe(true);
    const hit = fight({ injuries: ['leg'] });
    hit.act('a', 'attack', { x: 1, y: 0 });
    expect(hit.units[0].moved).toBe(true);
  });
  test('a crushing enemy leaves its mark on whoever it fells', () => {
    const c = fight({ hp: 1 }, { maims: true });
    c.endPartyTurn();
    expect(c.events).toContainEqual(expect.objectContaining({ unitId: 'a', event: 'maimed' }));
  });
  test('a concussion costs the first action, and the party can still be placed', () => {
    const { run } = setup();
    const id = run.roster[0].id;
    run.injuries[id] = ['head'];
    run.fragile.add(id);
    put(run, 'combat');
    run.startCombat();
    const c = run.combat!;
    const u = c.units.find((x) => x.id === id)!;
    expect(u).toMatchObject({ acted: true, fragile: true, injuries: ['head'] });
    expect(c.canDeploy()).toBe(true);
    c.units.filter((x) => x.side === 'enemy').forEach((x) => (x.prone = true));
    c.endPartyTurn();
    expect(u.acted).toBe(false);
  });
  test('being maimed sticks for the rest of the run', () => {
    const { run } = setup();
    const id = run.roster[0].id;
    put(run, 'combat');
    run.startCombat();
    run.combat!.emit(id, 'maimed');
    run.combat!.units.filter((u) => u.side === 'enemy').forEach((u) => (u.hp = 0));
    run.finishCombat('won');
    expect(run.injuries[id]).toHaveLength(1);
  });
});

describe('events', () => {
  const at = (eventId: string) => {
    const s = setup();
    put(s.run, 'event');
    s.run.eventId = eventId;
    return s;
  };
  test('the night kitchen gives salts instead of reviving', () => {
    const { run, id } = at('night_kitchen');
    run.fallen.add(id);
    run.resolveEvent(EVENTS.find((e) => e.id === 'night_kitchen')!.choices.findIndex((c) => c.salts));
    expect([run.salts, run.fallen.has(id)]).toEqual([true, true]);
  });
  test('prying the cache open hurts someone', () => {
    const { run } = at('smugglers_cache');
    run.resolveEvent(EVENTS.find((e) => e.id === 'smugglers_cache')!.choices.findIndex((c) => c.injury));
    expect(Object.values(run.injuries).flat()).toHaveLength(1);
  });
});

test('all of it survives a reload; older saves have none; nonsense is refused', () => {
  const { run, id } = setup();
  Object.assign(run, { salts: true, revives: { [id]: 1 }, injuries: { [id]: ['leg'] }, fragile: new Set([id]) });
  const snap = run.snapshot()!;
  expect(loadRun(serializeRun(snap), run.roster)).toMatchObject({ salts: true, revives: { [id]: 1 }, injuries: { [id]: ['leg'] }, fragile: new Set([id]) });
  const { salts: _s, saltsForSale: _f, revives: _r, injuries: _i, fragile: _g, ...old } = snap;
  expect(loadRun(JSON.stringify(old), run.roster)).toMatchObject({ salts: false, revives: {}, injuries: {}, fragile: new Set() });
  for (const bad of [{ salts: 1 }, { revives: { [id]: 3 } }, { injuries: { [id]: ['tail'] } }, { injuries: { nobody: ['leg'] } }, { fragile: ['nobody'] }]) {
    expect(loadRun(JSON.stringify({ ...snap, ...bad }), run.roster)).toBeNull();
  }
});
