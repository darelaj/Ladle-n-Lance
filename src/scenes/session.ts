import { endRun, newMeta, recordWinners } from '../core/meta';
import type { Meta } from '../core/meta';
import { startRun } from '../core/run';
import type { Run } from '../core/run';
import { readSave, writeSave } from '../core/save';

/** The save in memory, the run in progress, and messages to show about it. */
export const session: { meta: Meta; run: Run; notes: string[] } = {
  meta: readSave(),
  run: undefined as unknown as Run,
  notes: [],
};

const nameOf = (id: string) => session.meta.roster.find((c) => c.id === id)?.name ?? id;

export const saveNow = () => writeSave(session.meta);

/** Starts a run from the saved roster, with the chosen permanent class if there is one. */
export function newRun() {
  const p = session.meta.permanent;
  session.run = startRun(session.meta.roster, p?.classId, p?.charId);
  session.notes = [];
}

/** Settles the finished fight, pays out the run if it just ended, and saves. */
export function finishCombat(outcome: 'won' | 'lost') {
  const run = session.run;
  run.finishCombat(outcome);
  if (outcome === 'won') {
    for (const m of recordWinners(session.meta, run)) session.notes.push(`${nameOf(m.charId)} mastered ${m.classId}! (+1 universal point)`);
  }
  if (run.status() !== 'ongoing') {
    const before = new Map(session.meta.roster.map((c) => [c.id, c.universalPoints]));
    endRun(session.meta, run);
    for (const c of session.meta.roster) {
      const gained = c.universalPoints - (before.get(c.id) ?? 0);
      if (gained > 0) session.notes.push(`${c.name}: +${gained} universal point(s) from this run`);
    }
  }
  saveNow();
}

/** Throws the save away and starts over. */
export function resetSave() {
  session.meta = newMeta();
  saveNow();
  newRun();
}

newRun();
