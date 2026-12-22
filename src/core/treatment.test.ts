import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { EVENTS } from '../data/events';
import { newMeta } from './meta';
import { startRun } from './run';
import type { Run } from './run';
import { loadRun, serializeRun } from './save';

/** A run whose second member is hurt twice and Fragile. */
const setup = () => {
  const run = startRun(newMeta(1).roster, 1);
  const [a, b, c] = run.roster.map((x) => x.id);
  run.injuries[b] = ['leg', 'arm'];
  run.fragile.add(b);
  return { run, a, b, c };
};
const ways = (run: Run) => (run as unknown as { ways: number[] });
const put = (run: Run, kind: string) => {
  run.index = run.nodes.findIndex((n) => n.kind === kind);
  ways(run).ways = [];
};
const win = (run: Run) => {
  put(run, 'combat');
  expect(run.startCombat().ok).toBe(true);
  run.combat!.units.filter((u) => u.side === 'enemy').forEach((u) => (u.hp = 0));
  run.finishCombat('won');
};
/** Walk into the camp in the middle of the area. */
const arriveAtCamp = (run: Run) => {
  const camp = run.nodes.findIndex((n) => n.kind === 'camp' && n.col === 4);
  ways(run).ways = [camp];
  expect(run.choose(camp).ok).toBe(true);
};

describe('splint kit', () => {
  test('one for sale per shop, one carried at a time', () => {
    const { run, b } = setup();
    run.coins = 999;
    expect(run.buySplint().ok).toBe(false);
    put(run, 'shop');
    run.splintForSale = true;
    expect(run.buySplint().ok).toBe(true);
    expect(run.coins).toBe(999 - balance.shop.splint);
    expect(run.treatWithSplint(b, 'arm').ok).toBe(true);
    expect(run.buySplint().ok).toBe(false);
  });
  test('heals the chosen injury, between fights only', () => {
    const { run, a, b } = setup();
    expect(run.treatWithSplint(b, 'arm').ok).toBe(false); // none carried
    run.splint = true;
    expect(run.treatWithSplint(b, 'head').ok).toBe(false);
    expect(run.treatWithSplint(a, 'arm').ok).toBe(false);
    put(run, 'combat');
    expect(run.treatWithSplint(b, 'arm').ok).toBe(false);
    put(run, 'camp');
    run.fallen.add(b);
    expect(run.treatWithSplint(b, 'arm').ok).toBe(false);
    run.fallen.clear();
    expect(run.splint).toBe(true);
    expect(run.treatWithSplint(b, 'arm').ok).toBe(true);
    expect([run.splint, run.injuries[b], run.fragile.has(b)]).toEqual([false, ['leg'], true]);
  });
});

describe('medic', () => {
  test('treats one injury at each camp the party reaches with one', () => {
    const { run, a, b } = setup();
    run.roster.find((c) => c.id === a)!.classId = 'baker';
    expect(run.treatByMedic(b, 'leg').ok).toBe(false); // was not one on arrival
    arriveAtCamp(run);
    expect(run.treatByMedic(b, 'leg').ok).toBe(true);
    expect(run.treatByMedic(b, 'arm').ok).toBe(false);
    expect(loadRun(serializeRun(run.snapshot()!), run.roster)!.treatByMedic(b, 'arm').ok).toBe(false);
    arriveAtCamp(run);
    expect(run.treatByMedic(b, 'arm').ok).toBe(true);
    expect([run.injuries[b], run.fragile.has(b)]).toEqual([undefined, true]);
  });
  test('a fallen or benched medic is no help', () => {
    const { run, a, b } = setup();
    run.roster.find((c) => c.id === a)!.classId = 'baker';
    run.fallen.add(a);
    arriveAtCamp(run);
    expect(run.treatByMedic(b, 'leg').ok).toBe(false);
    run.fallen.clear();
    run.activeIds = [b];
    arriveAtCamp(run);
    expect(run.treatByMedic(b, 'leg').ok).toBe(false);
  });
});

describe('rest', () => {
  test('sitting out enough won fights in a row heals one injury', () => {
    const { run, a, b, c } = setup();
    run.activeIds = [a, c];
    for (let i = 1; i < balance.restFights; i++) win(run);
    expect(run.injuries[b]).toEqual(['leg', 'arm']);
    win(run);
    expect([run.injuries[b], run.rested[b] ?? 0, run.fragile.has(b)]).toEqual([['arm'], 0, true]);
  });
  test('fighting starts the count over; the fallen do not rest', () => {
    const { run, a, b, c } = setup();
    run.activeIds = [a, c];
    win(run);
    expect(run.rested[b]).toBe(1);
    run.activeIds = [a, b];
    win(run);
    expect(run.rested[b] ?? 0).toBe(0);
    run.activeIds = [a, c];
    run.fallen.add(b);
    win(run);
    expect(run.rested[b] ?? 0).toBe(0);
  });
});

describe('sick tent', () => {
  test('one won fight on the bench is enough', () => {
    const { run, a, b, c } = setup();
    run.home.tent = 1;
    run.activeIds = [a, c];
    win(run);
    expect(run.injuries[b]).toEqual(['arm']);
  });
  test('level 2 treats one injury in each area, needs no medic and leaves Fragile', () => {
    const { run, b } = setup();
    arriveAtCamp(run);
    expect(run.treatInTent(b, 'leg').ok).toBe(false);
    run.settle({ tent: 2, garden: 0, stove: 0 });
    expect(run.treatInTent(b, 'leg').ok).toBe(true);
    arriveAtCamp(run); // another camp of the same area
    expect(run.treatInTent(b, 'arm').ok).toBe(false);
    expect(run.fragile.has(b)).toBe(true);
  });
});

describe('event', () => {
  const shrine = EVENTS.find((e) => e.choices.some((c) => c.treat))!;
  const pick = (run: Run) => {
    put(run, 'event');
    run.eventId = shrine.id;
    return run.resolveEvent(shrine.choices.findIndex((c) => c.treat));
  };
  test('heals one injury of everyone standing, or pays when nobody is hurt', () => {
    const { run, b, c } = setup();
    run.injuries[c] = ['head'];
    expect(pick(run).ok).toBe(true);
    expect(run.injuries).toEqual({ [b]: ['arm'] });
    expect(run.fragile.has(b)).toBe(true);
    const well = startRun(newMeta(1).roster, 1);
    pick(well);
    expect(well.coins).toBe(10);
  });
});

test('all of it survives a reload; older saves have none; nonsense is refused', () => {
  const { run, b } = setup();
  Object.assign(run, { splint: true, medicReady: true, rested: { [b]: 1 } });
  const snap = run.snapshot()!;
  expect(loadRun(serializeRun(snap), run.roster)).toMatchObject({ splint: true, splintForSale: false, medicReady: true, rested: { [b]: 1 } });
  const { splint: _a, splintForSale: _b, medicReady: _c, rested: _d, ...old } = snap;
  expect(loadRun(JSON.stringify(old), run.roster)).toMatchObject({ splint: false, medicReady: false, rested: {} });
  for (const bad of [{ splint: 1 }, { medicReady: 'yes' }, { rested: { nobody: 1 } }, { rested: { [b]: -1 } }]) {
    expect(loadRun(JSON.stringify({ ...snap, ...bad }), run.roster)).toBeNull();
  }
});
