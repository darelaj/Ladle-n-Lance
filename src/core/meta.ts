import { balance } from '../data/balance';
import { FORMS } from '../data/forms';
import { starterRoster } from '../data/recruits';
import type { Character } from './character';
import { effectiveStats } from './character';
import { currentForm, recipePrice } from './forms';
import type { Run } from './run';
import { fail, OK } from './types';
import type { Result } from './types';

export const SAVE_VERSION = 1;

/** Everything that lasts between runs. The roster holds the persistent Character objects. */
export type Meta = {
  version: number;
  roster: Character[];
  /** Who starts the next run with which mastered class. */
  permanent: { charId: string; classId: string } | null;
  runs: number;
  /** Lasting currency. */
  renown: number;
  /** Rare materials by id. */
  materials: Record<string, number>;
  /** Highest Threat at which a fight was won, over all runs. */
  bestThreat: number;
};

export const newMeta = (seed?: number): Meta => ({ version: SAVE_VERSION, roster: starterRoster(seed), permanent: null, runs: 0, renown: 0, materials: {}, bestThreat: 0 });

/**
 * A combat won with the character's current class and form. Returns the class id if this win just mastered it
 * (the first mastery of a class gives the character one universal point).
 */
export function recordCombatWin(_meta: Meta, ch: Character): string[] {
  const id = ch.classId;
  const form = currentForm(ch)?.id;
  if (form) {
    const won = (ch.formWins?.[form] ?? 0) + 1;
    ch.formWins = { ...ch.formWins, [form]: won };
    if (won >= effectiveStats(ch).masteryWins && !ch.masteredForms?.includes(form)) ch.masteredForms = [...(ch.masteredForms ?? []), form];
  }
  ch.classWins[id] = (ch.classWins[id] ?? 0) + 1;
  if (ch.mastered.includes(id) || ch.classWins[id] < effectiveStats(ch).masteryWins) return [];
  ch.mastered.push(id);
  ch.universalPoints += 1;
  return [id];
}

/** Credits the survivors of the run's last won combat. Returns who mastered what. */
export function recordWinners(meta: Meta, run: Run): { charId: string; classId: string }[] {
  return run.lastWinners.flatMap((charId) => {
    const ch = meta.roster.find((c) => c.id === charId);
    return ch ? recordCombatWin(meta, ch).map((classId) => ({ charId, classId })) : [];
  });
}

/** Brings someone back unhurt for banked renown. What this run has earned is not banked yet, so it cannot pay. */
export function reviveFull(meta: Meta, run: Run, charId: string): Result {
  const r = run.canRevive(charId);
  if (!r.ok) return r;
  const cost = balance.revive.full[run.revives[charId] ?? 0];
  if (meta.renown < cost) return fail('not enough Renown');
  meta.renown -= cost;
  run.comeBack(charId);
  delete run.injuries[charId]; // being Fragile stays until the run ends
  return OK;
}

/** Starts a character's universal tree over, for banked renown and only between runs: every point comes back. */
export function respecUniversal(meta: Meta, charId: string, run?: Run): Result {
  const ch = meta.roster.find((c) => c.id === charId);
  if (!ch) return fail('unknown member');
  if (run?.status() === 'ongoing') return fail('finish the run first');
  const points = Object.values(ch.universal).reduce((a, b) => a + b, 0);
  if (!points) return fail('nothing to reset');
  if (meta.renown < balance.universal.respec) return fail('not enough Renown');
  meta.renown -= balance.universal.respec;
  ch.universalPoints += points;
  ch.universal = {};
  return OK;
}

/** Buys a character the recipe of a Master or Legendary form, once and for all, after mastering a form that leads to it. */
export function unlockRecipe(meta: Meta, charId: string, formId: string): Result {
  const ch = meta.roster.find((c) => c.id === charId);
  const form = FORMS[formId];
  if (!ch || !form || form.tier === 'advanced') return fail('no such recipe');
  if (ch.recipes?.includes(formId)) return fail('recipe already owned');
  if (!form.from.some((id) => ch.masteredForms?.includes(id))) return fail('master the form before it first');
  const price = recipePrice(form);
  if ((meta.materials.elite_crest ?? 0) < price) return fail('not enough Elite Crests');
  meta.materials.elite_crest -= price;
  ch.recipes = [...(ch.recipes ?? []), formId];
  return OK;
}

/** What a finished run hands over: everything, or after a defeat only part of the renown. */
export function runHaul(run: Run): Pick<Meta, 'renown' | 'materials'> {
  if (run.status() === 'lost') return { renown: Math.floor(run.renown * balance.renown.keptOnLoss), materials: {} };
  return { renown: run.renown, materials: run.materials };
}

/** Pays out a finished run: its haul, and one universal point per three combats won. Safe to call twice. */
export function endRun(meta: Meta, run: Run): Meta {
  if (run.status() === 'ongoing' || run.settled) return meta;
  run.settled = true;
  for (const ch of meta.roster) ch.universalPoints += Math.floor((run.wins[ch.id] ?? 0) / 3);
  const haul = runHaul(run);
  meta.renown += haul.renown;
  for (const [id, n] of Object.entries(haul.materials)) meta.materials[id] = (meta.materials[id] ?? 0) + n;
  meta.bestThreat = Math.max(meta.bestThreat, run.peakThreat);
  meta.runs += 1;
  return meta;
}

/** Choose who starts the next run with a mastered class, or pass nulls to clear it. */
export function setPermanent(meta: Meta, charId: string | null, classId: string | null): Result {
  if (charId === null || classId === null) {
    meta.permanent = null;
    return OK;
  }
  const ch = meta.roster.find((c) => c.id === charId);
  if (!ch || !ch.mastered.includes(classId)) return fail('that character has not mastered the class');
  meta.permanent = { charId, classId };
  return OK;
}
