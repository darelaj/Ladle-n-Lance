// The Class tab at camp: 3-column class browser, hero showcase, stat comparison, and promotion tree.
import type { Character } from '../core/character';
import { unlockProgress } from '../core/classes';
import type { ClassDef } from '../core/classes';
import { formChain, formLevel, formsOfClass, habitDone, nextForms } from '../core/forms';
import { classRank, levelOf } from '../core/progress';
import type { Result } from '../core/types';
import { balance } from '../data/balance';
import { CLASSES, SKILLS } from '../data/classes';
import { FORMS } from '../data/forms';
import type { FormDef } from '../data/forms';
import { stamp } from './book';
import { effectiveTags, groupedClasses, growthList, highlightSkills, statDiff } from './classCompare';
import { el, meter } from './dom';
import { evolutionPanel } from './forms';
import { iconImg } from './icons';
import { picture } from './sheet';
import { portraitUrl } from './sprites';
import { CLASS_COLOR, describe } from './tree';
import { className } from './ui';

/** 'next' can be grown into from here; 'closed' belongs to the path not taken. */
type State = 'taken' | 'next' | 'later' | 'closed';

const ICON_PATH: Record<string, string> = {
  attack: 'M4 20l4-4M6 14l4 4M9 15L20 4v5l-9 8',
  push: 'M4 5v14M8 12h12M15 7l5 5-5 5',
  pull: 'M14 4v10a5 5 0 0 1-10 0v-2M10 8l4-4 4 4',
  throw: 'M3 19C6 6 15 4 20 12M20 5v7h-7',
  mop: 'M19 3l-8 10M11 13l-7 4 4 4 6-6z',
  channel: 'M12 3c-4 6-6 9-6 12a6 6 0 0 0 12 0c0-3-2-6-6-12z',
  heart: 'M12 20s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z',
  feet: 'M4 6l6 6-6 6M12 6l6 6-6 6',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
  star: 'M12 3l3 6 6 1-4 4 1 7-6-3-6 3 1-7-4-4 6-1z',
  person: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 21c1-5 4-7 8-7s7 2 8 7',
};

const CLASS_ICON: Record<string, string> = {
  civilian: 'person',
  fisherman: 'pull',
  janitor: 'mop',
  butcher: 'attack',
  plumber: 'channel',
  baker: 'heart',
  apothecary: 'eye',
  smith: 'shield',
  courier: 'feet',
  android: 'shield',
  mechanic: 'throw',
};

const EFFECT_ICON: Record<string, string> = {
  attack: 'attack',
  push: 'push',
  pull: 'pull',
  throw: 'throw',
  mop: 'mop',
  channel: 'channel',
  heal: 'heart',
  passive: 'heart',
};

function lineIcon(name: string, cls = 'cls-ico'): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', cls);
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', ICON_PATH[name] ?? ICON_PATH.star);
  svg.append(p);
  return svg;
}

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

function panelHead(title: string, note: string) {
  return el('div', { class: 'cls-head' }, el('h2', {}, title), el('span', { class: 'muted text-sm' }, note));
}

function pips(done: number, need: number): HTMLElement {
  if (need > 6) return el('small', { class: 'muted' }, `${done}/${need}`);
  return el('span', { class: 'cls-pips' },
    ...Array.from({ length: need }, (_, i) => el('i', { class: i < done ? 'filled' : '' })));
}

export type ClassScreenOpts = {
  settingOut: boolean;
  feats: string[];
  onPick: (id: string) => void;
  onSwitch: (id: string) => void;
  onEvolve: (id: string) => void;
  onEvolveOld: (r: Result) => void;
};

/** Renders the 3-column Class tab matching `docs/concept/ui/class.html`. */
export function classScreen(ch: Character, viewId: string, opts: ClassScreenOpts): HTMLElement[] {
  const { open, locked, orderedIds } = groupedClasses(ch);
  const activeId = orderedIds.includes(viewId) ? viewId : ch.classId;
  const def = CLASSES[activeId];
  const base = CLASSES[ch.classId] ?? CLASSES.civilian;
  const mine = activeId === ch.classId;
  const prog = unlockProgress(ch, activeId);
  const color = CLASS_COLOR[activeId] ?? CLASS_COLOR.civilian;

  const rowFor = (cls: ClassDef, isLocked: boolean) => {
    const p = unlockProgress(ch, cls.id);
    const cur = cls.id === ch.classId;
    const sel = cls.id === activeId;
    const row = el('button', {
      class: `cls-row${cur ? ' cur' : ''}${sel ? ' sel' : ''}${isLocked ? ' locked' : ''}`,
      title: isLocked ? `Unlock: ${cls.unlockHint}${p.need ? ` (${p.done}/${p.need})` : ''}` : cls.role,
      onClick: () => opts.onPick(cls.id),
    },
    iconImg(cls.id, 24, className(cls.id)) ?? lineIcon(CLASS_ICON[cls.id] ?? 'star'),
    el('span', { class: 'truncate' }, className(cls.id)),
    cur
      ? el('small', {}, 'current')
      : isLocked
        ? pips(p.done, p.need)
        : el('small', {}, `Rank ${classRank(ch, cls.id)}`));
    row.dataset.class = cls.id;
    row.style.setProperty('--c', CLASS_COLOR[cls.id] ?? CLASS_COLOR.civilian);
    return row;
  };

  const leftList = el('section', { class: 'window cls-list-panel' },
    panelHead('Classes', `${open.length} of ${orderedIds.length} open`),
    el('div', { class: 'cls-grp' }, 'Open'),
    ...open.map((c) => rowFor(c, false)),
    locked.length ? el('div', { class: 'cls-grp' }, 'Locked') : null,
    ...locked.map((c) => rowFor(c, true)));

  const statusBlock = !prog.unlocked
    ? el('div', { class: 'mt-3' },
        el('div', { class: 'row spread mb-1' },
          el('span', { class: 'text-sm font-bold text-brass-bright' }, `Unlock: ${def.unlockHint}`),
          el('span', { class: 'badge' }, `${prog.done}/${prog.need}`)),
        meter(prog.done, Math.max(1, prog.need), 'party'))
    : mine
      ? el('div', { class: 'mt-3' },
          el('span', { class: 'badge text-herb border-herb' }, `Current class · Rank ${classRank(ch, activeId)}`),
          ...evolutionPanel(ch, activeId, opts.feats, { evolve: opts.onEvolve, evolveOld: opts.onEvolveOld }))
      : opts.settingOut
        ? el('p', { class: 'muted text-sm mt-3' }, 'Classes can be changed from the next camp on. Starting class is chosen on the title screen.')
        : el('div', { class: 'mt-3' },
            stamp(`Switch to ${className(activeId)}`, () => opts.onSwitch(activeId)));

  // the class colour is a rule under the name, never the text colour (it is text on paper)
  const nameEl = el('div', { class: 'cls-name' }, className(activeId));
  nameEl.style.setProperty('--c', color);

  const centerPanel = el('section', { class: 'window cls-center-panel' },
    panelHead(`${ch.name} as ${className(activeId)}`, `Lv ${levelOf(ch)}`),
    el('div', { class: 'cls-stage' },
      el('div', { class: 'cls-pedestal' }),
      picture(portraitUrl(ch.sprite ?? ch.id), 'cls-hero-img', ch.name)),
    nameEl,
    el('p', { class: 'text-sm muted mt-1' }, `${def.role}. Weakness: ${def.weakness}.`),
    el('div', { class: 'cls-tags' },
      ...effectiveTags(def).map((t) => el('span', { class: 'cls-tag' }, t))),
    statusBlock);

  const diffs = statDiff(def, base);
  const growths = growthList(def);
  const highlights = highlightSkills(def);
  const masteryActive = SKILLS[def.mastery.active];
  const masteryPassive = SKILLS[def.mastery.passive];

  const abilityRow = (iconId: string, iconName: string, label: string, sub: string, tip: string) =>
    el('div', { class: 'cls-ab', title: tip },
      iconImg(iconId, 24, label) ?? lineIcon(iconName),
      el('span', { class: 'truncate' }, label),
      el('small', { class: 'muted' }, sub));

  const comparePanel = el('section', { class: 'window' },
    panelHead(`Compared with ${className(base.id)}`, 'class bonus'),
    el('div', { class: 'cls-cmp' },
      el('div', { class: 'cls-cmp-stats' },
        el('table', { class: 'cls-table' },
          el('tr', {}, el('td', { class: 'muted' }, 'Stat'), el('td', { class: 'muted' }, 'change')),
          ...(diffs.length
            ? diffs.map((d) => el('tr', {},
                el('td', {}, d.label),
                el('td', { class: d.delta > 0 ? 'cls-up' : 'cls-down' }, `${d.delta > 0 ? '+' : ''}${d.delta}`)))
            : [el('tr', {}, el('td', { class: 'muted' }, 'No change'), el('td', {}, ''))])),
        el('div', { class: 'muted text-sm mt-2.5 mb-1' }, 'Growth on level up'),
        el('div', { class: 'cls-growth' },
          ...(growths.length
            ? growths.map((g) => el('span', {}, `${g.label} ${g.pct}%`))
            : [el('span', { class: 'muted' }, 'None')]))),
      el('div', { class: 'cls-cmp-skills' },
        el('div', { class: 'muted text-sm mb-1' }, 'Class skills'),
        ...highlights.map((k) => abilityRow(k.id, k.ultimate ? 'star' : (EFFECT_ICON[k.effect.kind] ?? 'star'), k.name, k.ultimate ? 'ultimate' : 'start', describe(k.effect))),
        el('div', { class: 'muted text-sm mt-2.5 mb-1' }, 'Mastery, kept in any class'),
        masteryActive ? abilityRow(masteryActive.id, 'star', masteryActive.name, `Rank ${balance.mastery.activeRank}`, describe(masteryActive.effect)) : null,
        masteryPassive ? abilityRow(masteryPassive.id, 'heart', masteryPassive.name, `Rank ${balance.mastery.passiveRank}`, describe(masteryPassive.effect)) : null)));

  const promoPanel = el('section', { class: 'window cls-promo-panel' },
    panelHead('Promotion', `Pick one branch at level ${balance.promotion.level.advanced}`),
    el('div', { class: 'cls-promo-box' },
      node(className(activeId), 'taken', 'wide', 'Starting class for this promotion path.', [{ text: 'start of the path', met: true }]),
      path(ch, def)));

  const rightCol = el('div', { class: 'cls-right-col' }, comparePanel, promoPanel);
  return [leftList, centerPanel, rightCol];
}
