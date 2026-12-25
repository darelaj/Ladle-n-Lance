import { balance } from '../data/balance';
import { COOKING } from '../data/cooking';
import { FORMS } from '../data/forms';
import type { Home } from '../data/home';
import { castMember, generateRecruit, starterRoster } from '../data/recruits';
import { dropBonds } from './bonds';
import type { Bonds } from './bonds';
import type { Character } from './character';
import { effectiveStats } from './character';
import { ageStock } from './cooking';
import type { Stock } from './cooking';
import { fillMastery, masteryPool } from './classes';
import { currentForm, recipePrice } from './forms';
import { homeOf } from './home';
import type { Run, RunMode } from './run';
import type { StartPlan } from './start';
import { ensureTrees } from './treegen';
import { fail, OK } from './types';
import type { Result } from './types';

export const SAVE_VERSION = 1;

/** Everything that lasts between runs. The roster holds the persistent Character objects. */
export type Meta = {
  version: number;
  roster: Character[];
  runs: number;
  /** Lasting currency. */
  renown: number;
  /** Rare materials by id. */
  materials: Record<string, number>;
  /** Highest Threat at which a fight was won, over all runs. */
  bestThreat: number;
  /** What the next run should begin with; read it through `readPlan` in start.ts. */
  startPlan?: StartPlan;
  /** Start points bought on top of the free ones. */
  startExtra?: number;
  /** The mode picked last; the next run starts with it. None until the player picks one. */
  mode?: RunMode;
  /** Dishes learned and how often each was made. Always an object: `Run.cook` writes into it directly. */
  cookbook: Record<string, number>;
  /** Fingerprints of every skill tree handed out in this save, the lost ones included. */
  treePrints?: string[];
  /** Ingredients kept between runs; `takePantry` moves them into the run that starts. */
  pantry?: Stock[];
  /** Pantry slots bought with Renown, on top of the base. */
  pantryUpgrades?: number;
  /** Levels of the other buildings on Cauldra; read it through `homeOf` in home.ts. */
  home?: Home;
  /** Bonds between crew members, by pair. Missing on older saves; the run writes into it directly. */
  bonds?: Bonds;
  /** Cast members lost for good in Classic: they are not met again. */
  gone?: string[];
  /** The opening story has been read. */
  introSeen?: boolean;
};

export const newMeta = (seed?: number): Meta => {
  const roster = starterRoster(seed);
  const treePrints: string[] = [];
  ensureTrees(roster, treePrints);
  return { version: SAVE_VERSION, roster, runs: 0, renown: 0, materials: {}, bestThreat: 0, cookbook: {}, bonds: {}, gone: [], treePrints };
};

/** Moves the saved pantry into the run that is starting, and tells it what is built on Cauldra. Only a safe end brings ingredients back (see `endRun`). */
export function takePantry(meta: Meta, run: Run): void {
  run.pantryBase = COOKING.pantry.base + (meta.pantryUpgrades ?? 0);
  run.pantry = (meta.pantry ?? []).slice(0, run.pantrySize()).map((s) => ({ ...s }));
  meta.pantry = [];
  if (run.pantry.length === 0) run.pantry = COOKING.starter.map((id) => ({ id, left: 2 }));
  run.settle(homeOf(meta));
}

/** Adds one pantry slot for Renown. Each costs more than the last, up to the cap. */
export function buyPantrySlot(meta: Meta): Result {
  const owned = meta.pantryUpgrades ?? 0;
  if (owned >= COOKING.pantry.upgradeCost.length) return fail('pantry is as big as it gets');
  const cost = COOKING.pantry.upgradeCost[owned];
  if (meta.renown < cost) return fail('not enough Renown');
  meta.renown -= cost;
  meta.pantryUpgrades = owned + 1;
  return OK;
}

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
  const pool = masteryPool(ch);
  ch.mastered.push(id);
  fillMastery(ch, pool);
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

/**
 * Classic only: the fallen of a run that is over, or left for a new one, leave the crew for good.
 * Recruits without mastery take their places, up to the starting size.
 */
export function bury(meta: Meta, run: Run): void {
  if (run.mode !== 'classic' || run.fallen.size === 0) return;
  const taken = [...meta.roster];
  const kept = meta.roster.filter((c) => !run.fallen.has(c.id));
  const size = starterRoster().length;
  meta.gone = [...(meta.gone ?? []), ...taken.filter((c) => run.fallen.has(c.id) && castMember(c)).map((c) => c.id)];
  for (let i = 0; kept.length < size; i++) {
    const recruit = generateRecruit(taken, run.seed * 61 + i, meta.gone);
    taken.push(recruit);
    kept.push(recruit);
  }
  ensureTrees(kept, (meta.treePrints ??= []));
  meta.roster = kept;
  dropBonds(meta.bonds ?? {}, [...run.fallen]);
}

/** Pays out a finished run: its haul, and one universal point per three combats won. Safe to call twice. */
export function endRun(meta: Meta, run: Run): Meta {
  if (run.status() === 'ongoing' || run.settled) return meta;
  run.settled = true;
  bury(meta, run);
  // a won run keeps its pantry; leaving early keeps it a day older; a lost one or an abandoned one keeps none
  const status = run.status();
  meta.pantry = status === 'won' ? run.pantry : status === 'extracted' ? ageStock(run.pantry) : [];
  for (const ch of meta.roster) ch.universalPoints += Math.floor((run.wins[ch.id] ?? 0) / 3);
  const haul = runHaul(run);
  meta.renown += haul.renown;
  for (const [id, n] of Object.entries(haul.materials)) meta.materials[id] = (meta.materials[id] ?? 0) + n;
  meta.bestThreat = Math.max(meta.bestThreat, run.peakThreat);
  meta.runs += 1;
  return meta;
}
