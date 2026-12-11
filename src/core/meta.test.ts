import { describe, expect, test } from 'vitest';
import { starterRoster } from '../data/recruits';
import { balance } from '../data/balance';
import { endRun, newMeta, recordCombatWin, recordWinners, setPermanent } from './meta';
import { startRun } from './run';
import { changeClass } from './classes';

const wins = (meta: ReturnType<typeof newMeta>, id: string, n: number) => {
  const ch = meta.roster.find((c) => c.id === id)!;
  const out: string[][] = [];
  for (let i = 0; i < n; i++) out.push(recordCombatWin(meta, ch));
  return out;
};

describe('mastery', () => {
  test('five wins with one class master it once, and give a universal point to that character only', () => {
    const meta = newMeta();
    const out = wins(meta, 'sally', balance.masteryWins);
    expect(out.slice(0, -1).every((o) => o.length === 0)).toBe(true);
    expect(out.at(-1)).toEqual(['civilian']);
    const [sally, bob] = meta.roster;
    expect(sally.mastered).toEqual(['civilian']);
    expect(sally.universalPoints).toBe(1);
    expect(bob.universalPoints).toBe(0);
    expect(wins(meta, 'sally', 3).flat()).toEqual([]); // no second reward
    expect(sally.universalPoints).toBe(1);
  });
  test('wins are counted per class', () => {
    const meta = newMeta();
    const sally = meta.roster[0];
    sally.discovered.push('butcher');
    wins(meta, 'sally', 3);
    changeClass(sally, 'butcher');
    wins(meta, 'sally', 3);
    expect(sally.classWins).toEqual({ civilian: 3, butcher: 3 });
    expect(sally.mastered).toEqual([]);
  });
  test('talent makes mastery come sooner', () => {
    const meta = newMeta();
    meta.roster[0].attrs.bakat = 8; // two wins fewer
    expect(wins(meta, 'sally', 3).at(-1)).toEqual(['civilian']);
  });
  test('only those who were still standing count', () => {
    const meta = newMeta();
    const run = startRun(meta.roster);
    run.leaveCamp();
    run.choose(run.options()[0]);
    run.startCombat();
    run.combat!.units.find((u) => u.id === 'bob')!.hp = 0;
    run.combat!.units.filter((u) => u.side === 'enemy').forEach((u) => (u.hp = 0));
    run.finishCombat('won');
    expect(recordWinners(meta, run)).toEqual([]);
    const wins = (id: string) => meta.roster.find((c) => c.id === id)!.classWins.civilian ?? 0;
    expect([wins('sally'), wins('bob'), wins('daisy')]).toEqual([1, 0, 1]);
  });
});

describe('endRun', () => {
  const finished = (winCount: number) => {
    const meta = newMeta();
    const run = startRun(meta.roster);
    run.wins = { sally: winCount, bob: 2 };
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

describe('permanent class', () => {
  test('needs a mastered class, and the next run starts with it', () => {
    const meta = newMeta();
    expect(setPermanent(meta, 'sally', 'butcher').ok).toBe(false);
    meta.roster[0].mastered.push('butcher');
    meta.roster[0].discovered.push('butcher');
    expect(setPermanent(meta, 'sally', 'butcher').ok).toBe(true);
    expect(setPermanent(meta, 'bob', 'butcher').ok).toBe(false);
    const run = startRun(meta.roster, meta.permanent!.classId, meta.permanent!.charId);
    expect(run.roster.map((c) => c.classId)).toEqual(['butcher', 'civilian', 'civilian']);
    expect(setPermanent(meta, null, null).ok).toBe(true);
    expect(meta.permanent).toBeNull();
  });
});
