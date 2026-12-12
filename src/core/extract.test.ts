import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { endRun, newMeta } from './meta';
import { generateAreaRoute, TOTAL_AREAS } from './routegen';
import { startRun } from './run';
import type { Run } from './run';
import { loadRun, serializeRun } from './save';

const fresh = (seed = 1) => startRun(newMeta(seed).roster, undefined, undefined, seed);
/** Stand at a node with it still to be dealt with. */
const put = (run: Run, index: number) => {
  run.index = index;
  (run as unknown as { ways: number[] }).ways = [];
};
const find = (run: Run, ok: (n: Run['nodes'][number]) => boolean) => run.nodes.findIndex(ok);
const win = (run: Run) => {
  expect(run.startCombat().ok).toBe(true);
  run.combat!.units.filter((u) => u.side === 'enemy').forEach((u) => (u.hp = 0));
  run.finishCombat('won');
};

describe('way out on the map', () => {
  test('every area marks exactly one stop, and the player can leave there', () => {
    for (let seed = 1; seed <= 20; seed++) {
      for (let a = 0; a < TOTAL_AREAS; a++) {
        const exits = generateAreaRoute(a, seed).filter((n) => n.exit);
        expect(exits.map((n) => n.col)).toEqual([6]);
      }
    }
    const run = fresh();
    put(run, find(run, (n) => !!n.exit));
    expect(run.wayOut()).toBe('exit');
    expect(run.extract().ok).toBe(true);
    expect(run.status()).toBe('extracted');
    expect(run.snapshot()).toBeNull();
  });
  test('not from the first camp, nor after a plain win', () => {
    const run = fresh();
    expect(run.extract().ok).toBe(false);
    put(run, find(run, (n) => n.col === 1));
    win(run);
    expect(run.wayOut()).toBeNull();
    expect(run.extract().ok).toBe(false);
    expect(run.status()).toBe('ongoing');
  });
});

describe('after an area boss', () => {
  test('open until the next camp is left', () => {
    const run = fresh();
    put(run, find(run, (n) => n.kind === 'boss'));
    win(run);
    expect(run.area).toBe(1);
    expect(run.wayOut()).toBe('boss');
    run.leaveCamp();
    expect(run.wayOut()).toBeNull();
  });
  test('brings everything home', () => {
    const meta = newMeta(1);
    const run = startRun(meta.roster, undefined, undefined, 1);
    put(run, find(run, (n) => n.kind === 'boss'));
    win(run);
    run.extract();
    endRun(meta, run);
    expect(meta).toMatchObject({ renown: balance.renown.boss, materials: { boss_core: 1 }, runs: 1 });
  });
});

describe('smoke bomb', () => {
  test('sold in shops, one at a time', () => {
    const run = fresh();
    expect(run.buySmokeBomb().ok).toBe(false);
    put(run, find(run, (n) => n.kind === 'shop'));
    run.coins = balance.shop.smokeBomb - 1;
    expect(run.buySmokeBomb().ok).toBe(false);
    run.coins = balance.shop.smokeBomb * 2;
    expect(run.buySmokeBomb().ok).toBe(true);
    expect(run.buySmokeBomb().ok).toBe(false);
    expect(run.coins).toBe(balance.shop.smokeBomb);
  });
  test('works between a win and the next stop, even when only one way leads on', () => {
    const run = fresh();
    run.smokeBomb = true;
    const fight = find(run, (n) => n.col === 3);
    expect(run.nodes[fight].next).toHaveLength(1);
    put(run, fight);
    expect(run.wayOut()).toBeNull(); // not before the fight
    win(run);
    expect(run.wayOut()).toBe('bomb');
    run.choose(run.options()[0]);
    expect(run.wayOut()).toBeNull();
    expect(run.smokeBomb).toBe(true);
  });
  test('is spent on the way out', () => {
    const run = fresh();
    run.smokeBomb = true;
    put(run, find(run, (n) => n.col === 1));
    win(run);
    expect(run.extract().ok).toBe(true);
    expect(run.smokeBomb).toBe(false);
  });
  test('survives a reload; older saves have none; nonsense is refused', () => {
    const run = fresh();
    run.smokeBomb = true;
    put(run, find(run, (n) => n.col === 3));
    win(run);
    const snap = run.snapshot()!;
    expect(loadRun(serializeRun(snap), run.roster)!.wayOut()).toBe('bomb');
    const { smokeBomb, ...old } = snap;
    expect(smokeBomb).toBe(true);
    expect(loadRun(JSON.stringify(old), run.roster)!.smokeBomb).toBe(false);
    expect(loadRun(JSON.stringify({ ...snap, smokeBomb: 3 }), run.roster)).toBeNull();
  });
});
