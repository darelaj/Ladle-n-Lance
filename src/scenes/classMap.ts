// The Class tab at camp: every class as a card with its promotion path, like a Fire Emblem class tree.
import type { Character } from '../core/character';
import { unlockProgress } from '../core/classes';
import type { ClassDef } from '../core/classes';
import { formChain, formLevel, formsOfClass, habitDone, nextForms } from '../core/forms';
import { classRank, levelOf } from '../core/progress';
import { balance } from '../data/balance';
import { CLASSES } from '../data/classes';
import { FORMS } from '../data/forms';
import type { FormDef } from '../data/forms';
import { el, meter } from './dom';
import { CLASS_COLOR } from './tree';
import { className } from './ui';

/** 'next' can be grown into from here; 'closed' belongs to the path not taken. */
type State = 'taken' | 'next' | 'later' | 'closed';

const node = (name: string, state: State, extra: string, tip: string, notes: { text: string; met?: boolean }[] = []) =>
  el('span', { class: `form-node ${state} ${extra}`, title: tip },
    el('strong', {}, name),
    ...notes.map((n) => el('small', { class: n.met ? 'met' : '' }, n.text)));

function formNode(ch: Character, f: FormDef, state: State, extra: string) {
  const reqs = [{ text: `Lv ${formLevel(f)}`, met: levelOf(ch) >= formLevel(f) }];
  if (f.habit) {
    const done = Math.min(habitDone(ch, f.habit), f.habit.count);
    reqs.push({ text: `Habit ${done}/${f.habit.count}`, met: done >= f.habit.count });
  }
  if (f.tier !== 'advanced') reqs.push({ text: 'Recipe', met: !!ch.recipes?.includes(f.id) });
  const mastered = !!ch.masteredForms?.includes(f.id);
  const notes = state === 'taken'
    ? [{ text: mastered ? '★ Mastered' : 'Taken', met: true }]
    : [...(mastered ? [{ text: '★ Mastered', met: true }] : []), ...reqs.map((r) => ({ text: `${r.met ? '✓' : '○'} ${r.text}`, met: r.met }))];
  const tip = `${f.name} (${f.tier}${f.short ? ', final' : ''}).${f.habit ? ` Habit: ${f.habit.text} ${f.habit.count} times.` : ''}`;
  return node(f.name, state, extra, tip, notes);
}

/** The forms of one class from first to last: two paths, joining again at a Legendary form where there is one. */
function path(ch: Character, cls: ClassDef): HTMLElement {
  const mine = ch.classId === cls.id;
  if (cls.evolution) {
    const state: State = ch.evolvedClass === cls.id ? 'taken' : mine ? 'next' : 'later';
    const level = balance.promotion.level.advanced;
    const met = levelOf(ch) >= level;
    return el('span', { class: 'promo' },
      el('span', { class: 'fork one' }),
      node(cls.evolution.name, state, 'wide', `${cls.evolution.name}: the only evolution.`,
        [state === 'taken' ? { text: 'Taken', met: true } : { text: `${met ? '✓' : '○'} Lv ${level}`, met }]));
  }
  const forms = formsOfClass(cls.id);
  // forms taken in a class that was left are still taken
  const taken = formChain({ ...ch, classId: cls.id }).map((f) => f.id);
  const next = mine ? nextForms(ch).map((f) => f.id) : [];
  const now = taken.at(-1);
  const reachable = (f: FormDef): boolean => !now || f.from.some((id) => id === now || reachable(FORMS[id]));
  const state = (f: FormDef): State => (taken.includes(f.id) ? 'taken' : next.includes(f.id) ? 'next' : !reachable(f) ? 'closed' : 'later');

  const first = forms.filter((f) => !f.from.length);
  const second = first.map((a) => forms.find((f) => f.tier === 'master' && f.from.includes(a.id))).filter((f) => !!f);
  const last = forms.find((f) => f.tier === 'legendary');
  return el('span', { class: 'promo' },
    el('span', { class: 'fork' }),
    ...first.map((f) => formNode(ch, f, state(f), '')),
    ...second.map((f) => formNode(ch, f, state(f), 'child')),
    last ? formNode(ch, last, state(last), 'join') : null,
    first.some((f) => f.short) ? el('small', { class: 'wide muted' }, 'Short path: ends here') : null);
}

/** Classes born with the sprite show only for the crew born to them. */
const shown = (ch: Character) =>
  Object.values(CLASSES).filter((c) => !c.innateFor || ch.discovered.includes(c.id) || c.innateFor.includes(ch.sprite ?? ch.id));

/** Each card carries `data-class`, so the caller can mark the one it is showing. */
export function classMap(ch: Character, onPick: (classId: string) => void): HTMLElement {
  return el('div', { class: 'class-map' }, ...shown(ch).map((cls) => {
    const p = unlockProgress(ch, cls.id);
    const current = ch.classId === cls.id;
    const card = el('button', {
      class: `class-card${current ? ' current' : ''}${p.unlocked ? '' : ' locked'}`,
      title: p.unlocked ? cls.role : `Unlock: ${cls.unlockHint}${p.need ? ` (${p.done}/${p.need})` : ''}`,
      onClick: () => onPick(cls.id),
    },
    el('span', { class: 'card-head' },
      el('strong', {}, className(cls.id)),
      p.unlocked || current
        ? el('small', { class: current ? 'met' : '' }, `${current ? 'Current, ' : ''}Rank ${classRank(ch, cls.id)}`)
        : el('small', {}, p.need ? `Locked ${p.done}/${p.need}` : 'Locked')),
    // a class with nothing to count toward it (Civilian) has no progress to draw
    p.unlocked || !p.need ? null : meter(p.done, p.need, 'party'),
    path(ch, cls));
    card.dataset.class = cls.id;
    card.style.setProperty('--c', CLASS_COLOR[cls.id] ?? CLASS_COLOR.civilian);
    return card;
  }));
}
