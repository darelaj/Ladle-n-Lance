import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { buyPantrySlot, bury, endRun, newMeta, recordCombatWin, recordWinners, takePantry } from './meta';
import { generateRecruit, starterRoster } from '../data/recruits';
import { fingerprint } from './treegen';
import { startRun } from './run';
import { changeClass, defaultClassFor } from './classes';

const wins = (meta: ReturnType<typeof newMeta>, id: string, n: number) => {
  const ch = meta.roster.find((c) => c.id === id)!;
  const out: string[][] = [];
  for (let i = 0; i < n; i++) out.push(recordCombatWin(meta, ch));
  return out;
};

describe('cookbook and pantry between runs', () => {
  test('the pantry comes along, and only a safe end brings it back', () => {
    const meta = newMeta(1);
    meta.pantry = [{ id: 'harbor_fish', left: 2 }];
    meta.pantryUpgrades = 1;
    const run = startRun(meta.roster, 1);
    takePantry(meta, run);
    expect(run.pantry).toEqual([{ id: 'harbor_fish', left: 2 }]);
    expect(run.pantrySize()).toBe(9);
    expect(meta.pantry).toEqual([]);
    // extract() needs a way out on the map; only the outcome matters here, so the flag is set directly
    (run as unknown as { extracted: boolean }).extracted = true;
    expect(run.status()).toBe('extracted');
    endRun(meta, run);
    expect(meta.pantry).toEqual([{ id: 'harbor_fish', left: 1 }]);
  });

  test('a run left unfinished does not give its pantry back', () => {
    const meta = newMeta(1);
    meta.pantry = [{ id: 'harbor_fish', left: 2 }];
    takePantry(meta, startRun(meta.roster, 1));
    const next = startRun(meta.roster, 2);
    takePantry(meta, next);
    expect(meta.pantry).toEqual([]);
    expect(next.pantry.map((s) => s.id)).toEqual(['wild_greens', 'rock_spice']);
  });

  test('an empty pantry gets the starter pair', () => {
    const meta = newMeta(1);
    const run = startRun(meta.roster, 1);
    takePantry(meta, run);
    expect(run.pantry.map((s) => s.id)).toEqual(['wild_greens', 'rock_spice']);
  });

  test('pantry slots cost more each time and stop at four', () => {
    const meta = newMeta(1);
    meta.renown = 100;
    for (let i = 0; i < 4; i++) expect(buyPantrySlot(meta).ok).toBe(true);
    expect(meta.renown).toBe(30);
    expect(buyPantrySlot(meta).ok).toBe(false);
  });

  test('a new meta has an empty cookbook', () => {
    expect(newMeta(1).cookbook).toEqual({});
  });
});

describe('mastery', () => {
  test('five wins with one class master it once, and give a universal point to that character only', () => {
    const meta = newMeta();
    const [a, b] = meta.roster;
    a.attrs.bakat = 2; // standard masteryWins threshold
    const base = a.classId;
    const out = wins(meta, a.id, balance.masteryWins);
    expect(out.slice(0, -1).every((o) => o.length === 0)).toBe(true);
    expect(out.at(-1)).toEqual([base]);
    expect(a.mastered).toEqual([base]);
    expect(a.universalPoints).toBe(1);
    expect(b.universalPoints).toBe(0);
    expect(wins(meta, a.id, 3).flat()).toEqual([]); // no second reward
    expect(a.universalPoints).toBe(1);
  });
  test('wins are counted per class', () => {
    const meta = newMeta();
    const a = meta.roster[0];
    a.attrs.bakat = 2;
    a.discovered.push('butcher');
    wins(meta, a.id, 3);
    changeClass(a, 'butcher');
    wins(meta, a.id, 3);
    expect(a.classWins).toEqual({ [defaultClassFor(a.sprite)]: 3, butcher: 3 });
    expect(a.mastered).toEqual([]);
  });
  test('talent makes mastery come sooner', () => {
    const meta = newMeta();
    const a = meta.roster[0];
    a.attrs.bakat = 8; // two wins fewer
    expect(wins(meta, a.id, 3).at(-1)).toEqual([a.classId]);
  });
  test('only those who were still standing count', () => {
    const meta = newMeta();
    const [a, b, c] = meta.roster;
    const run = startRun(meta.roster);
    run.leaveCamp();
    run.choose(run.options()[0]);
    run.startCombat();
    run.combat!.units.find((u) => u.id === b.id)!.hp = 0;
    run.combat!.units.filter((u) => u.side === 'enemy').forEach((u) => (u.hp = 0));
    run.finishCombat('won');
    expect(recordWinners(meta, run)).toEqual([]);
    const count = (ch: typeof a) => meta.roster.find((x) => x.id === ch.id)!.classWins[ch.classId] ?? 0;
    expect([count(a), count(b), count(c)]).toEqual([1, 0, 1]);
  });
});

describe('endRun', () => {
  const finished = (winCount: number) => {
    const meta = newMeta();
    const [a, b] = meta.roster;
    const run = startRun(meta.roster);
    run.wins = { [a.id]: winCount, [b.id]: 2 };
    run.index = run.nodes.length; // boss beaten: the run is over
    return { meta, run };
  };
  test('one universal point per three combats won, per character', () => {
    const { meta, run } = finished(7);
    endRun(meta, run);
    expect(meta.roster[0].universalPoints).toBe(2);
    expect(meta.roster[1].universalPoints).toBe(0);
    expect(meta.runs).toBe(1);
  });
  test('settles only once and only when the run is over', () => {
    const { meta, run } = finished(3);
    endRun(meta, run);
    endRun(meta, run);
    expect(meta.roster[0].universalPoints).toBe(1);
    const open = newMeta();
    endRun(open, startRun(open.roster));
    expect(open.runs).toBe(0);
  });
});

describe('classic and casual at the end of a run', () => {
  const over = (meta: ReturnType<typeof newMeta>, mode?: 'classic' | 'casual') => {
    const run = startRun(meta.roster, 5, undefined, mode);
    run.index = run.nodes.length; // the run is over
    return run;
  };
  test('classic: the fallen leave, and the crew is filled with recruits without mastery', () => {
    const meta = newMeta(5);
    const [a, b, c] = meta.roster;
    const run = over(meta, 'classic');
    run.fallen.add(a.id);
    endRun(meta, run);
    expect(meta.roster.map((x) => x.id)).not.toContain(a.id);
    expect(meta.roster).toHaveLength(starterRoster().length);
    const newcomers = meta.roster.filter((x) => x.id !== b.id && x.id !== c.id);
    expect(newcomers).toHaveLength(1);
    expect(newcomers[0].mastered).toEqual([]);
    expect(newcomers[0].universalPoints).toBe(0);
  });
  test('classic: the fallen are not met again, in this crew or on the road', () => {
    const meta = newMeta(5);
    const lost = meta.roster[0].id;
    const run = over(meta, 'classic');
    run.fallen.add(lost);
    endRun(meta, run);
    expect(meta.gone).toEqual([lost]);
    for (let seed = 0; seed < 60; seed++) expect(generateRecruit(meta.roster, seed, meta.gone).id).not.toBe(lost);
  });
  test('casual: nobody is gone for good', () => {
    const meta = newMeta(5);
    const run = over(meta, 'casual');
    run.fallen.add(meta.roster[0].id);
    endRun(meta, run);
    expect(meta.gone ?? []).toEqual([]);
  });
  test('whoever replaces the fallen does not get the dead one’s tree', () => {
    const meta = newMeta(5);
    const dead = fingerprint(meta.roster[0].tree!);
    const run = over(meta, 'classic');
    run.fallen.add(meta.roster[0].id);
    endRun(meta, run);
    const prints = meta.roster.map((c) => fingerprint(c.tree!));
    expect(prints).not.toContain(dead);
    expect(meta.treePrints).toEqual(expect.arrayContaining([dead, ...prints]));
  });
  test('classic: someone brought back before the end stays', () => {
    const meta = newMeta(5);
    const run = over(meta, 'classic');
    run.fallen.add(meta.roster[0].id);
    run.comeBack(meta.roster[0].id);
    const ids = meta.roster.map((x) => x.id);
    endRun(meta, run);
    expect(meta.roster.map((x) => x.id)).toEqual(ids);
  });
  test('casual and no mode: nobody leaves', () => {
    for (const mode of ['casual', undefined] as const) {
      const meta = newMeta(5);
      const ids = meta.roster.map((x) => x.id);
      const run = over(meta, mode);
      run.fallen.add(meta.roster[0].id);
      endRun(meta, run);
      expect(meta.roster.map((x) => x.id)).toEqual(ids);
    }
  });
  test('a run left for New run takes its fallen with it', () => {
    const meta = newMeta(5);
    const run = startRun(meta.roster, 5, undefined, 'classic');
    run.fallen.add(meta.roster[0].id);
    bury(meta, run);
    expect(meta.roster).toHaveLength(starterRoster().length);
    expect(meta.roster.map((x) => x.id)).not.toContain(run.roster[0].id);
  });
});
