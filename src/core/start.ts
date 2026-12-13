import { balance } from '../data/balance';
import { CLASSES } from '../data/classes';
import { FORMS } from '../data/forms';
import { GEAR } from '../data/gear';
import type { Character } from './character';
import { defaultClassFor } from './classes';
import type { Meta } from './meta';
import { generateAreaRoute } from './routegen';
import { fail, OK } from './types';
import type { Result } from './types';

export type StartItem = keyof typeof balance.start.items;
/** What the next run begins with: a class or evolved form per character, gear in the bag, and supplies. */
export type StartPlan = { classes: Record<string, string>; gear: string[]; items: StartItem[] };

/** The classes and forms a character may begin with: those it has mastered. Its usual class is free, so it is not listed. */
export function startOptions(ch: Character): { id: string; name: string; cost: number }[] {
  const { classes } = balance.start;
  return [
    ...ch.mastered.filter((id) => CLASSES[id] && id !== defaultClassFor(ch.sprite)).map((id) => ({ id, name: id[0].toUpperCase() + id.slice(1), cost: classes.base })),
    ...(ch.masteredForms ?? []).filter((id) => FORMS[id]).map((id) => ({ id, name: FORMS[id].name, cost: FORMS[id].short ? classes.short : classes[FORMS[id].tier] })),
  ];
}

/** The form and those before it, first to last, by the road this character took when there are two. */
export function formPath(ch: Character, formId: string): string[] {
  const { from } = FORMS[formId];
  const before = from.find((id) => ch.masteredForms?.includes(id)) ?? from[0];
  return [...(before ? formPath(ch, before) : []), formId];
}

/** Gear to choose from: all but what the first camp hands out anyway. */
export function startGear(): string[] {
  const free = generateAreaRoute(0, 1)[0].gear ?? [];
  return Object.keys(GEAR).filter((id) => !free.includes(id));
}

export const startBudget = (meta: Meta): number => balance.start.points + Math.min(meta.startExtra ?? 0, balance.start.expand.length);

/** Keeps what is allowed and affordable, in order; `error` says why the first thing left out was. */
function fit(meta: Meta, want: StartPlan): StartPlan & { cost: number; error?: string } {
  const out: ReturnType<typeof fit> = { classes: {}, gear: [], items: [], cost: 0 };
  const take = (cost: number | undefined, why: string, add: () => void) => {
    if (cost === undefined) out.error ??= why;
    else if (out.cost + cost > startBudget(meta)) out.error ??= 'not enough start points';
    else {
      out.cost += cost;
      add();
    }
  };
  for (const [charId, id] of Object.entries(want.classes)) {
    const ch = meta.roster.find((c) => c.id === charId);
    take(ch && startOptions(ch).find((o) => o.id === id)?.cost, 'that character has not mastered it', () => { out.classes[charId] = id; });
  }
  const gear = startGear();
  for (const id of new Set(want.gear)) take(gear.includes(id) ? balance.start.gear : undefined, 'no such gear', () => out.gear.push(id));
  for (const id of new Set(want.items)) take(balance.start.items[id], 'no such item', () => out.items.push(id));
  return out;
}

/** The plan as it holds now, with what it costs. */
export function readPlan(meta: Meta): StartPlan & { cost: number } {
  const { error: _left, ...plan } = fit(meta, meta.startPlan ?? { classes: {}, gear: [], items: [] });
  return plan;
}

function change(meta: Meta, edit: (plan: StartPlan) => void): Result {
  const { cost: _was, ...want } = readPlan(meta);
  edit(want);
  const { error, cost: _cost, ...plan } = fit(meta, want);
  if (error) return fail(error);
  meta.startPlan = plan;
  return OK;
}

/** Null goes back to the character's usual class. */
export const setStartClass = (meta: Meta, charId: string, id: string | null): Result =>
  change(meta, (p) => {
    if (id) p.classes[charId] = id;
    else delete p.classes[charId];
  });

const toggled = <T>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
export const toggleStartGear = (meta: Meta, id: string): Result => change(meta, (p) => { p.gear = toggled(p.gear, id); });
export const toggleStartItem = (meta: Meta, id: StartItem): Result => change(meta, (p) => { p.items = toggled(p.items, id); });

/** Boss Cores for one more start point, for good; null at the limit. */
export const expandPrice = (meta: Meta): number | null => balance.start.expand[meta.startExtra ?? 0] ?? null;

export function expandBudget(meta: Meta): Result {
  const price = expandPrice(meta);
  if (price === null) return fail('the budget is as large as it gets');
  if ((meta.materials.boss_core ?? 0) < price) return fail('not enough Boss Cores');
  meta.materials.boss_core -= price;
  meta.startExtra = (meta.startExtra ?? 0) + 1;
  return OK;
}
