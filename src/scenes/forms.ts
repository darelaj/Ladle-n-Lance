// Evolved forms: the panel at camp, and the recipes on the title screen.
import type { Character } from '../core/character';
import { canEvolve, evolveClass, loadout, skillState } from '../core/classes';
import { currentForm, formChain, formLevel, formNeeds, nextForms, recipePrice } from '../core/forms';
import type { Result, StatMods } from '../core/types';
import { balance } from '../data/balance';
import { CLASSES } from '../data/classes';
import { FORMS } from '../data/forms';
import type { FormDef } from '../data/forms';
import { stamp } from './book';
import { button, el } from './dom';
import { describe } from './tree';

const STAT: Partial<Record<keyof StatMods, string>> = { maxHp: 'HP', move: 'Move', damage: 'Damage', shove: 'Push', throwBonus: 'Throw', resist: 'Status Guard' };
const modText = (mods: StatMods) =>
  Object.entries(mods).filter(([, v]) => v).map(([k, v]) => `${STAT[k as keyof StatMods] ?? k} ${Number(v) > 0 ? '+' : ''}${v}`).join(', ');

/** What a form changes, in one line. */
const formText = (f: FormDef) => [
  `${modText(f.mods)}.`,
  f.unit?.frail ? `Takes ${f.unit.frail} more from every hit.` : '',
  f.core ? `Core skill becomes ${f.core.name}: ${describe(f.core.effect)}` : '',
  f.rule ?? '',
].filter(Boolean).join(' ');

const TIER: Record<FormDef['tier'], string> = { advanced: 'Advanced', master: 'Master', legendary: 'Legendary' };
const box = (...kids: (HTMLElement | null)[]) => el('div', { class: 'note-box px-3 py-2 mt-2 text-sm' }, ...kids);
const head = (title: string, note: string) => el('div', { class: 'row spread' }, el('span', { class: 'text-brass-bright font-bold' }, title), el('span', { class: 'badge' }, note));

type Actions = { evolve: (formId: string) => void; evolveOld: (r: Result) => void };

/** The skills a form brings, each learned for a class point. */
function formSkills(ch: Character, f: FormDef, learn: (skillId: string) => void): HTMLElement {
  const equipped = Object.values(loadout(ch)).flat();
  return el('div', { class: 'stack gap-1 mt-1.5' }, ...f.skills.map((s) => {
    const state = skillState(ch, s.id);
    const needs = (s.requires ?? []).map((id) => f.skills.find((x) => x.id === id)?.name ?? id).join(', ');
    const note = state === 'learned' ? (equipped.includes(s.id) ? 'Learned' : 'Learned, not equipped') : state === 'locked' ? `Needs ${needs}` : 'Needs a class point';
    return el('div', { class: 'row spread' },
      el('span', { class: 'flex-1' }, el('strong', {}, s.name), el('span', { class: 'muted' }, ` ${describe(s.effect)}`)),
      state === 'ready' ? button('Learn (1 pt)', () => learn(s.id)) : el('span', { class: 'badge' }, note));
  }));
}

/** The skills of the forms already taken, to learn and to see which are equipped. */
export function formSkillPanels(ch: Character, learn: (skillId: string) => void): HTMLElement[] {
  return formChain(ch).filter((f) => f.skills.length).map((f) => box(head(f.name, TIER[f.tier]), formSkills(ch, f, learn)));
}

/** Where the class being looked at leads, and how far the character has come. */
export function evolutionPanel(ch: Character, classId: string, feats: string[], act: Actions): HTMLElement[] {
  const old = CLASSES[classId].evolution;
  const mine = classId === ch.classId;
  if (old) {
    const done = ch.evolvedClass === classId;
    const level = balance.promotion.level.advanced;
    return [box(
      head(`Evolution: ${old.name}`, done ? 'Evolved' : `Lv ${level}`),
      el('p', { class: 'muted mt-0.5' }, `Grants skill ${old.skill.name} · ${modText(old.mods)}`),
      !mine || done ? null : canEvolve(ch).ok
        ? stamp(`Evolve into ${old.name}`, () => act.evolveOld(evolveClass(ch)))
        : el('p', { class: 'muted mt-1' }, `Requirement: Reach level ${level}.`))];
  }
  // a class left behind keeps its forms, so show them as taken there too
  const there = { ...ch, classId };
  const taken = formChain(there);
  const next = nextForms(there);
  // the first form ready to take is the screen's stamp; any other ready form keeps a plain button
  const readyId = mine ? next.find((f) => formNeeds(ch, f, feats).every((n) => n.met))?.id : undefined;
  return [
    ...taken.map((f) => box(head(f.name, TIER[f.tier]), el('p', { class: 'muted mt-0.5' }, formText(f)))),
    ...next.map((f) => {
      const needs = formNeeds(ch, f, feats);
      const evolve = f.id === readyId
        ? stamp(`Evolve into ${f.name}`, () => act.evolve(f.id))
        : button(`Evolve into ${f.name}`, () => act.evolve(f.id), { class: 'primary mt-1.5' });
      return box(
        head(`${currentForm(ch) && mine ? 'Next form' : 'Evolution'}: ${f.name}`, `${TIER[f.tier]}${f.short ? ', final' : ''} · Lv ${formLevel(f)}`),
        el('p', { class: 'muted mt-0.5' }, formText(f)),
        mine
          ? el('ul', { class: 'mt-1' }, ...needs.map((n) => el('li', { class: n.met ? 'text-herb' : 'muted' }, `${n.met ? '✓' : '○'} ${n.text}`)))
          : f.habit ? el('p', { class: 'muted mt-1' }, `Habit: ${f.habit.text} ${f.habit.count} times.`) : null,
        mine && needs.every((n) => n.met) ? evolve : null);
    }),
  ];
}

/** Recipes within reach of the character: those after a form it has mastered. */
export function recipeRows(ch: Character, crests: number, buy: (formId: string) => void): HTMLElement[] {
  const open = Object.values(FORMS).filter((f) => f.from.some((id) => ch.masteredForms?.includes(id)));
  if (!open.length) return [el('p', { class: 'muted text-sm' }, `Win ${balance.masteryWins} fights in an Advanced form to master it, and the recipe of the form after it can be bought here.`)];
  return open.map((f) => el('div', { class: 'row spread text-sm' },
    el('span', {}, el('strong', { class: 'text-brass-bright' }, f.name), el('span', { class: 'muted text-sm' }, ` ${TIER[f.tier]}`)),
    ch.recipes?.includes(f.id)
      ? el('span', { class: 'badge poison' }, 'Owned')
      : crests >= recipePrice(f)
        ? button(`Buy recipe (${recipePrice(f)} Elite Crest)`, () => buy(f.id))
        : el('span', { class: 'badge' }, `Needs ${recipePrice(f)} Elite Crest (have ${crests})`)));
}
