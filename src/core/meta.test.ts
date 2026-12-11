import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { endRun, newMeta, recordCombatWin, recordWinners, setPermanent } from './meta';
import { startRun } from './run';
import { changeClass, defaultClassFor } from './classes';

const wins = (meta: ReturnType<typeof newMeta>, id: string, n: number) => {
  const ch = meta.roster.find((c) => c.id === id)!;
  const out: string[][] = [];
  for (let i = 0; i < n; i++) out.push(recordCombatWin(meta, ch));
  return out;
};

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

describe('permanent class', () => {
  test('needs a mastered class, and the next run starts with it', () => {
    const meta = newMeta();
    const [a, b] = meta.roster;
    expect(setPermanent(meta, a.id, 'butcher').ok).toBe(false);
    a.mastered.push('butcher');
    a.discovered.push('butcher');
    expect(setPermanent(meta, a.id, 'butcher').ok).toBe(true);
    expect(setPermanent(meta, b.id, 'butcher').ok).toBe(false);
    const run = startRun(meta.roster, meta.permanent!.classId, meta.permanent!.charId);
    expect(run.roster.map((c) => c.classId)).toEqual(['butcher', defaultClassFor(meta.roster[1].sprite), defaultClassFor(meta.roster[2].sprite)]);
    expect(setPermanent(meta, null, null).ok).toBe(true);
    expect(meta.permanent).toBeNull();
  });
});
