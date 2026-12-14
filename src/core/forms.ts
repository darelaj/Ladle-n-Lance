import { balance } from '../data/balance';
import { CLASSES, SKILLS } from '../data/classes';
import { FORMS } from '../data/forms';
import type { FormDef, Habit } from '../data/forms';
import type { Character } from './character';
import { fail, OK } from './types';
import type { Result } from './types';

const TIERS = ['advanced', 'master', 'legendary'] as const;

/** The forms the character has grown through in its current class, first to last. Unknown ones are skipped. */
export const formChain = (ch: Character): FormDef[] =>
  (ch.forms ?? []).flatMap((id) => (FORMS[id]?.base === ch.classId ? [FORMS[id]] : []));
export const currentForm = (ch: Character): FormDef | undefined => formChain(ch).at(-1);

export const formsOfClass = (classId: string): FormDef[] => Object.values(FORMS).filter((f) => f.base === classId);

/** What the character can grow into from where it is now. */
export function nextForms(ch: Character): FormDef[] {
  const now = currentForm(ch);
  return formsOfClass(ch.classId).filter((f) => (now ? f.from.includes(now.id) : !f.from.length));
}

/** Steps above the base class, counting a short path's only form as two. Classes without forms count their one evolution. */
export function formRank(ch: Character): number {
  const now = currentForm(ch);
  if (!now) return ch.evolvedClass === ch.classId ? 1 : 0;
  return now.short ? 2 : TIERS.indexOf(now.tier) + 1;
}

/** The highest rank the character holds in any class it has worn this run. */
export const peakRank = (ch: Character): number =>
  Math.max(...[ch.classId, ...Object.keys(ch.progress ?? {})].map((classId) => (CLASSES[classId] ? formRank({ ...ch, classId }) : 0)));

export const formCost = (f: FormDef): number => (f.short ? balance.evolve.short : balance.evolve[f.tier]);

/** Elite Crests its recipe takes; 0 when it needs none. */
export const recipePrice = (f: FormDef): number => (f.tier === 'advanced' ? 0 : balance.recipe[f.tier]);

export function habitDone(ch: Character, h: Habit): number {
  if ('event' in h) return ch.events[h.event] ?? 0;
  return Object.entries(ch.skillUses).reduce((sum, [id, n]) => {
    const e = SKILLS[id]?.effect;
    const fits = e && ('kinds' in h ? h.kinds.includes(e.kind)
      : 'ranged' in h ? e.kind === 'attack' && (e.range ?? 1) > 1
        : 'inflicts' in e && e.inflicts === h.inflicts);
    return sum + (fits ? n : 0);
  }, 0);
}

/** A won fight that counts toward the next form. They last for one run; see `Run.feats`. */
export const featId = (kind: 'elite' | 'boss', form: FormDef) => `${kind}:${form.id}`;

export const finisherOf = (ch: Character) => (currentForm(ch)?.skills ?? CLASSES[ch.classId].skills).find((s) => s.ultimate);

/** Everything `form` asks of the character, met or not. */
export function formNeeds(ch: Character, form: FormDef, feats: string[] = []): { text: string; met: boolean }[] {
  const now = currentForm(ch);
  const finisher = finisherOf(ch);
  const needs: { text: string; met: boolean }[] = [];
  if (form.habit) {
    const done = habitDone(ch, form.habit);
    needs.push({ text: `${form.habit.text} (${Math.min(done, form.habit.count)}/${form.habit.count})`, met: done >= form.habit.count });
  }
  if (finisher) needs.push({ text: `Learn ${finisher.name}`, met: ch.learned.includes(finisher.id) });
  if (now) {
    const boss = form.tier === 'legendary';
    needs.push(
      { text: `Master ${now.name} (${ch.formWins?.[now.id] ?? 0} wins)`, met: !!ch.masteredForms?.includes(now.id) },
      { text: 'Own the recipe (title screen)', met: !!ch.recipes?.includes(form.id) },
      {
        text: `This run, as ${now.name} with ${finisher?.name}: ${boss ? 'beat a boss at Severe Threat or more' : 'win an Elite fight'}`,
        met: feats.includes(featId(boss ? 'boss' : 'elite', now)),
      },
    );
  }
  needs.push({ text: `${formCost(form)} class points`, met: ch.classPoints >= formCost(form) });
  return needs;
}

export function evolveInto(ch: Character, formId: string, feats: string[] = []): Result {
  const form = nextForms(ch).find((f) => f.id === formId);
  if (!form) return fail('no such evolution from here');
  const missing = formNeeds(ch, form, feats).find((n) => !n.met);
  if (missing) return fail(`missing: ${missing.text}`);
  ch.classPoints -= formCost(form);
  ch.forms = [...(ch.forms ?? []), form.id];
  return OK;
}
