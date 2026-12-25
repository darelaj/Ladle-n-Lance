import { INJURIES } from '../data/injuries';
import { MATERIALS } from '../data/materials';
import { bury, endRun, newMeta, recordWinners, runHaul, takePantry } from '../core/meta';
import type { Meta } from '../core/meta';
import { startRun } from '../core/run';
import type { RunMode } from '../core/run';
import { growthNote, snapshotOf } from '../core/growth';
import type { Snapshot } from '../core/growth';
import { readPlan } from '../core/start';
import type { Run } from '../core/run';
import { clearRunSave, readRunSave, readSave, writeRunSave, writeSave } from '../core/save';

/** The save in memory, the run in progress, and messages to show about it. */
export type LevelUp = { name: string; before: Snapshot; after: Snapshot };

/** `levelUps` waits for the screen that shows it; it is not saved. */
export const session: { meta: Meta; run: Run; notes: string[]; levelUps: LevelUp[]; hasSavedRun: boolean } = {
  meta: readSave(),
  run: undefined as unknown as Run,
  notes: [],
  levelUps: [],
  hasSavedRun: false,
};

const nameOf = (id: string) => session.meta.roster.find((c) => c.id === id)?.name ?? id;

/** "12 Renown, 1 Boss Core" */
export const describeHaul = (h: Pick<Meta, 'renown' | 'materials'>) =>
  [`${h.renown} Renown`, ...Object.entries(h.materials).map(([id, n]) => `${n} ${MATERIALS[id].name}`)].join(', ');

/** The run shares the tree prints, the bonds and the list of the lost with the save. */
function useSaved() {
  session.run.prints = session.meta.treePrints ??= [];
  session.run.bonds = session.meta.bonds ??= {};
  session.run.gone = session.meta.gone ??= [];
}

export function saveNow() {
  writeSave(session.meta);
  if (session.hasSavedRun && session.run) {
    writeRunSave(session.run);
    session.hasSavedRun = session.run.status() === 'ongoing';
  }
}

/** Starts a run from the saved roster, with what was planned for it. Leaving a run in progress for this one buries its fallen in Classic. */
export function newRun(mode: RunMode) {
  if (session.hasSavedRun && session.run.status() === 'ongoing') bury(session.meta, session.run);
  session.meta.mode = mode;
  session.run = startRun(session.meta.roster, undefined, readPlan(session.meta), mode);
  useSaved();
  takePantry(session.meta, session.run);
  session.notes = [];
  session.levelUps = [];
  session.hasSavedRun = true;
  saveNow();
}

/** Settles the finished fight, pays out the run if it just ended, and saves. */
export function finishCombat(outcome: 'won' | 'lost') {
  const run = session.run;
  const before = structuredClone(run.injuries);
  // the meal is left out of both growth snapshots, so a dish used up at camp is not a stat that fell
  const noMeal = () => ({ ...run.statOpts(), meal: undefined });
  const shots = new Map(run.roster.map((c) => [c.id, snapshotOf(c, noMeal())]));
  run.finishCombat(outcome);
  for (const { id } of run.roster) {
    const [was, now] = [before[id] ?? [], run.injuries[id] ?? []];
    for (const i of now) if (!was.includes(i)) session.notes.push(`${nameOf(id)} was injured: ${INJURIES[i].name}`);
    for (const i of was) if (!now.includes(i)) session.notes.push(`${nameOf(id)} rested and got over: ${INJURIES[i].name}`);
  }
  if (outcome === 'won') {
    for (const m of recordWinners(session.meta, run)) session.notes.push(`${nameOf(m.charId)} mastered ${m.classId}! (+1 universal point)`);
    if (run.lastDrops.length) session.notes.push(`Found: ${run.lastDrops.join(', ')}`);
  }
  // after the masteries, so what they open is told too
  for (const c of run.roster) {
    const [was, now] = [shots.get(c.id)!, snapshotOf(c, noMeal())];
    const note = growthNote(c.name, was, now);
    if (note) session.notes.push(note);
    if (outcome === 'won' && now.level > was.level) session.levelUps.push({ name: c.name, before: was, after: now });
  }
  if (run.status() !== 'ongoing') payOut();
  saveNow();
}

/** Ends the run by choice, if there is a way out, and pays it out in full. */
export function extract() {
  if (!session.run.extract().ok) return;
  payOut();
  saveNow();
}

function payOut() {
  const run = session.run;
  const before = new Map(session.meta.roster.map((c) => [c.id, c.universalPoints]));
  endRun(session.meta, run);
  const lost = run.status() === 'lost' ? ` (of ${describeHaul(run)})` : '';
  session.notes.push(`Brought home: ${describeHaul(runHaul(run))}${lost}`);
  for (const c of session.meta.roster) {
    const gained = c.universalPoints - (before.get(c.id) ?? 0);
    if (gained > 0) session.notes.push(`${c.name}: +${gained} universal point(s) from this run`);
  }
}

/** Throws the save away and starts over. */
export function resetSave() {
  session.meta = newMeta();
  clearRunSave();
  session.hasSavedRun = false;
  writeSave(session.meta);
  session.run = startRun(session.meta.roster);
  useSaved();
  session.notes = [];
  session.levelUps = [];
}

// Restore an in-progress run if one was saved, otherwise prepare a fresh unsaved run in memory.
const restored = readRunSave(session.meta.roster);
if (restored) {
  session.run = restored;
  session.hasSavedRun = true;
} else {
  session.run = startRun(session.meta.roster, undefined, readPlan(session.meta));
  session.hasSavedRun = false;
}
useSaved();
