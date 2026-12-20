// The Cook tab of camp: pantry, pot, cook picker, the dish under the pot, and the recipe book.
import type { Run } from '../core/run';
import { mealEffect, tierOf } from '../core/cooking';
import type { Meal } from '../core/cooking';
import { effectiveStats } from '../core/character';
import { STAT_LABEL } from '../core/growth';
import { COOKING, DISHES, INGREDIENTS } from '../data/cooking';
import type { DishEffect } from '../data/cooking';
import { button, el, panel } from './dom';
import { playSfx } from './audio';
import { saveNow } from './session';

const LABEL: Record<string, string> = { ...STAT_LABEL, maxHp: 'Max HP', move: 'Move', damage: 'Damage', throwBonus: 'Throw', resist: 'Status Guard' };
const SLOT_NAME = ['Main', 'Main', 'Extra (optional)'];
const pct = (n: number) => `${Math.round(n)}%`;

/** "Str +2, Spd +1, Coins +10%". Stat names are the ones the sheet shows. */
export function describeEffect(e: DishEffect): string {
  const parts = Object.entries(e.mods ?? {})
    .filter((entry): entry is [string, number] => typeof entry[1] === 'number' && entry[1] !== 0)
    .map(([k, v]) => `${LABEL[k] ?? k} ${v > 0 ? '+' : ''}${v}`);
  if (e.koHeal) parts.push(`KO heal +${e.koHeal}`);
  if (e.wallSlamBonus) parts.push(`Wall slam +${e.wallSlamBonus}`);
  if (e.coinMult) parts.push(`Coins +${Math.round(e.coinMult * 100)}%`);
  return parts.join(', ') || 'No effect';
}

/** `state.picks` are pantry indexes in pot order (Main, Main, Extra). `redraw` rebuilds the camp screen. */
export function cookPanel(run: Run, cookbook: Record<string, number>, state: { cook: string; picks: number[] }, redraw: () => void): HTMLElement {
  const living = run.roster.filter((c) => !run.fallen.has(c.id));
  if (!living.some((c) => c.id === state.cook)) state.cook = living[0]?.id ?? '';
  // one pot per camp: once cooked, the pot only shows what came out
  const locked = run.meal !== null;
  const size = run.pantrySize();

  const toggle = (i: number) => {
    playSfx('click');
    state.picks = state.picks.includes(i) ? state.picks.slice(0, state.picks.indexOf(i)) : [...state.picks, i];
    redraw();
  };
  const pantryBtn = (s: { id: string; left: number }, i: number) => {
    const picked = state.picks.includes(i);
    const full = state.picks.length >= 3 && !picked;
    const ing = INGREDIENTS[s.id];
    return el('button', {
      class: `btn cook-item${picked ? ' active' : ''}`,
      title: `${ing.name}, ${ing.category}`,
      disabled: locked || full,
      onClick: () => toggle(i),
    },
      el('strong', {}, ing.name),
      el('span', { class: 'muted text-sm' }, ing.category),
      s.left === 1 ? el('span', { class: 'cook-spoil text-sm' }, 'spoils after this area') : null);
  };

  const potSlot = (i: number) => {
    const p = state.picks[i];
    const stock = p !== undefined ? run.pantry[p] : undefined;
    const ing = stock ? INGREDIENTS[stock.id] : undefined;
    return el('button', {
      class: `pot-slot${ing ? ' filled' : ''}`,
      title: ing ? 'Take this out of the pot' : undefined,
      disabled: locked || p === undefined,
      onClick: () => {
        playSfx('click');
        state.picks = state.picks.slice(0, i);
        redraw();
      },
    },
      el('span', { class: 'muted text-sm' }, SLOT_NAME[i]),
      el('strong', {}, ing ? ing.name : 'Empty'));
  };

  const cookers = living.map((c) => {
    const s = effectiveStats(c, run.statOpts());
    return button(`${c.name} · Dex ${s.dex} · Lck ${s.lck}`, () => {
      playSfx('click');
      state.cook = c.id;
      redraw();
    }, { class: state.cook === c.id ? 'active' : '', disabled: locked });
  });

  const pantryPanel = panel('cook-pantry', null,
    el('div', { class: 'panel-head-row' }, el('h2', {}, 'Pantry'), el('span', { class: 'meta-tag' }, `${run.pantry.length}/${size}`)),
    run.pantry.length
      ? el('div', { class: 'cook-list' }, ...run.pantry.map(pantryBtn))
      : el('p', { class: 'muted text-sm' }, 'Empty. Win fights to find ingredients, or buy Rock Spice at the shop.'));

  let under: HTMLElement;
  if (locked) {
    const meal: Meal = run.meal!;
    const word = meal.quality === 'porridge' ? 'Odd Porridge' : meal.quality === 'great' ? 'Great!' : 'Done';
    under = el('div', { class: 'cook-result' },
      el('strong', {}, word),
      meal.quality === 'porridge' ? null : el('span', {}, DISHES[meal.dishId].name),
      el('p', { class: 'cook-effect' }, describeEffect(mealEffect(meal))),
      el('p', { class: 'muted text-sm' }, 'Already cooked at this camp.'));
  } else {
    const o = state.picks.length >= 2 ? run.cookOdds(state.cook, state.picks, cookbook) : null;
    if (!o) {
      under = el('p', { class: 'muted text-sm' }, state.picks.length ? 'Pick two or three ingredients.' : 'Pick two ingredients for the pot.');
    } else {
      // a dish can only repeat one that is already known, so the warning never names an unknown dish
      const bored = o.known && o.dishId === run.lastDish;
      const factor = bored ? COOKING.boredom[Math.min(run.streak + 1, 3) - 1] : 1;
      const extra = state.picks.length === 3 ? INGREDIENTS[run.pantry[state.picks[2]].id].category : undefined;
      under = el('div', { class: 'cook-preview' },
        el('strong', {}, o.known ? DISHES[o.dishId].name : 'Unknown dish'),
        o.known
          ? el('p', { class: 'cook-effect' }, describeEffect(mealEffect({ dishId: o.dishId, extra, quality: 'good', tier: tierOf(cookbook[o.dishId] ?? 0), factor })))
          : null,
        el('p', { class: 'muted text-sm' }, `Success ${pct(o.success)} · Great ${pct(o.great)}`),
        bored ? el('p', { class: 'cook-bored text-sm' }, `Bored: ${pct(factor * 100)}`) : null);
    }
  }

  const cookAction = () => {
    const r = run.cook(state.cook, state.picks, cookbook);
    if (!r.ok) return;
    playSfx('click');
    state.picks = [];
    saveNow();
    redraw();
  };
  const cookable = !locked && state.cook !== '' && run.cookOdds(state.cook, state.picks, cookbook) !== null;

  // after a cook there is nothing left to do at this camp, so no buttons
  const potPanel = panel('cook-pot', 'Pot',
    el('div', { class: 'pot-slots' }, potSlot(0), potSlot(1), potSlot(2)),
    under,
    locked ? null : el('div', { class: 'row' },
      button('Cook', cookAction, { class: 'primary', disabled: !cookable })),
    locked ? null : el('div', { class: 'stack' },
      el('span', { class: 'text-sm font-bold' }, 'Who cooks'),
      el('div', { class: 'cook-list' }, ...cookers)));

  const bookPanel = panel('cook-book', 'Recipe book',
    el('div', { class: 'cook-book-list' }, ...Object.keys(DISHES).map((id) => {
      const count = cookbook[id];
      if (count === undefined) return el('div', { class: 'cb-row unknown' }, el('strong', {}, '???'));
      const d = DISHES[id];
      const stars = tierOf(count);
      return el('div', { class: 'cb-row' },
        el('strong', {}, d.name),
        el('span', { class: 'cb-stars', title: `Made ${count} time${count === 1 ? '' : 's'}` }, '★'.repeat(stars) + '☆'.repeat(3 - stars)),
        el('span', { class: 'muted text-sm' }, describeEffect(d.effect)));
    })));

  return el('div', { class: 'cook-layout' },
    el('div', { class: 'stack' }, pantryPanel, potPanel),
    bookPanel);
}
