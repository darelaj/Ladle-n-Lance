// The Cook tab of camp, drawn as the crew's recipe book: pantry, pot and cooks on the left;
// the dish under the pot, or the recipe list, on the right.
import type { Run } from '../core/run';
import { mealEffect, tierOf } from '../core/cooking';
import type { Meal, Stock } from '../core/cooking';
import { effectiveStats } from '../core/character';
import { COOKING, DISHES, INGREDIENTS } from '../data/cooking';
import type { Category } from '../data/cooking';
import { el } from './dom';
import { playSfx } from './audio';
import { saveNow } from './session';
import { bookPages, stamp } from './book';
import { describeEffect, effectParts } from './dish';
import type { EffectPart } from './dish';
import { bowlUrl, ingredientUrl } from './ingredients';
import { picture } from './sheet';
import { portraitUrl } from './sprites';

export type CookState = { cook: string; picks: number[]; view: 'dish' | 'recipes'; look: string };

const SLOT_NAME = ['Main', 'Main', 'Extra (optional)'];
const pct = (n: number) => `${Math.round(n)}%`;
const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);
/** Where each picked icon sits in the bowl, in bowl pixels (the mockup's bowl()). */
const ICON_AT: [number, number][] = [[24, 10], [47, 9], [36, 2]];
/** The meal whose result stamp plays once, on the redraw right after cooking. */
let stampPending: Meal | null = null;

const icon = (id: string, cls: string) => {
  const url = ingredientUrl(id);
  return url ? picture(url, cls, INGREDIENTS[id].name) : null;
};
const chip = (p: EffectPart) => el('span', { class: `book-chip${p.loss ? ' loss' : ''}` }, p.text);
const bar = (value: number, gold = false) => {
  const fill = el('i');
  fill.style.width = `${value}%`;
  return el('div', { class: `book-bar${gold ? ' g' : ''}` }, fill);
};

/** The bowl with the picked icons standing behind it. `result` is the word stamped over it. */
function dishPicture(ids: string[], category: Category | undefined, result?: string, play = false): HTMLElement {
  const art = el('div', { class: 'book-pic-art' },
    ...ids.map((id, i) => {
      const img = icon(id, 'book-ing');
      if (img) {
        img.style.left = `${ICON_AT[i][0] * 3}px`;
        img.style.top = `${ICON_AT[i][1] * 3}px`;
      }
      return img;
    }),
    picture(bowlUrl(category), 'book-bowl', 'Bowl'));
  return el('div', { class: 'book-pic' }, art,
    result ? el('span', { class: `book-inked${play ? ' play' : ''}` }, result) : null);
}

/** `state.picks` are pantry indexes in pot order (Main, Main, Extra). `redraw` rebuilds the camp screen. */
export function cookPanel(run: Run, cookbook: Record<string, number>, state: CookState, redraw: () => void): HTMLElement {
  const living = run.roster.filter((c) => !run.fallen.has(c.id));
  if (!living.some((c) => c.id === state.cook)) state.cook = living[0]?.id ?? '';
  const known = (id: string) => cookbook[id] !== undefined;
  if (!(state.look in DISHES) || !known(state.look)) state.look = Object.keys(DISHES).find(known) ?? '';
  // one pot per camp: once cooked, the pot only shows what came out
  const locked = run.meal !== null;
  const size = run.pantrySize();

  const toggle = (i: number) => {
    playSfx('click');
    state.picks = state.picks.includes(i) ? state.picks.slice(0, state.picks.indexOf(i)) : [...state.picks, i];
    state.view = 'dish';
    redraw();
  };

  const pantryItem = (s: Stock, i: number) => {
    const picked = state.picks.includes(i);
    const full = state.picks.length >= 3 && !picked;
    const ing = INGREDIENTS[s.id];
    return el('button', {
      class: `book-item${picked ? ' on' : ''}`,
      title: `${ing.name}, ${ing.category}`,
      disabled: locked || full,
      onClick: () => toggle(i),
    },
      icon(s.id, ''),
      el('strong', {}, ing.name),
      s.left === 1 ? el('span', { class: 'book-tag', title: 'Spoils after this area' }, 'last area') : null);
  };

  const potSlot = (i: number) => {
    const p = state.picks[i];
    const stock = p !== undefined ? run.pantry[p] : undefined;
    const ing = stock ? INGREDIENTS[stock.id] : undefined;
    return el('button', {
      class: `book-slot${ing ? '' : ' empty'}`,
      title: ing ? 'Take this out of the pot' : undefined,
      disabled: locked || p === undefined,
      onClick: () => {
        playSfx('click');
        state.picks = state.picks.slice(0, i);
        state.view = 'dish';
        redraw();
      },
    },
      ing && stock ? icon(stock.id, '') : null,
      el('span', {}, el('small', {}, SLOT_NAME[i]), ing ? ing.name : i === 2 ? 'Optional' : 'Empty'));
  };

  const cookers = living.map((c) => {
    const s = effectiveStats(c, run.statOpts());
    return el('button', {
      class: `book-cook${state.cook === c.id ? ' on' : ''}`,
      disabled: locked,
      onClick: () => {
        playSfx('click');
        state.cook = c.id;
        redraw();
      },
    },
      picture(portraitUrl(c.sprite ?? c.id), 'book-face', c.name),
      el('span', {}, c.name, el('small', {}, `Dex ${s.dex}`), el('small', {}, `Lck ${s.lck}`)));
  });

  const pantryFull = el('div', { class: 'book-pantry' },
    ...run.pantry.map(pantryItem),
    ...Array.from({ length: Math.max(0, size - run.pantry.length) }, () => el('div', { class: 'book-empty' })));

  const left = [
    el('h2', {}, 'Pantry', el('small', {}, `${run.pantry.length} / ${size}`)),
    pantryFull,
    run.pantry.length ? null : el('p', { class: 'book-note' }, 'Empty. Win fights to find ingredients, or buy Rock Spice at the shop.'),
    el('h2', {}, 'In the pot'),
    el('div', { class: 'book-pot' }, potSlot(0), potSlot(1), potSlot(2)),
    locked ? null : el('h2', {}, 'Who cooks'),
    locked ? null : el('div', { class: 'book-cooks' }, ...cookers),
  ];

  const cookAction = () => {
    const r = run.cook(state.cook, state.picks, cookbook);
    if (!r.ok) return;
    playSfx('click');
    stampPending = run.meal;
    state.picks = [];
    saveNow();
    redraw();
  };

  const dishView = (): HTMLElement => {
    if (locked) {
      const meal: Meal = run.meal!;
      const porridge = meal.quality === 'porridge';
      const word = porridge ? 'Odd Porridge' : meal.quality === 'great' ? 'Great!' : 'Done';
      const play = stampPending === meal;
      if (play) stampPending = null;
      return el('div', { class: 'book-dish' },
        dishPicture([], porridge ? undefined : DISHES[meal.dishId].main?.[0], word, play),
        el('h1', { class: 'book-name' }, porridge ? 'Odd Porridge' : DISHES[meal.dishId].name),
        porridge ? null : el('div', { class: 'book-stars' }, stars(tierOf(cookbook[meal.dishId] ?? 0))),
        el('div', { class: 'book-effects' }, ...effectParts(mealEffect(meal)).map(chip)),
        el('p', { class: 'book-note' }, 'Already cooked at this camp.'));
    }

    const picks = state.picks;
    const pickedIds = picks.map((i) => run.pantry[i].id);
    const category = picks.length ? INGREDIENTS[pickedIds[0]].category : undefined;
    const o = picks.length >= 2 ? run.cookOdds(state.cook, picks, cookbook) : null;
    if (!o) {
      return el('div', { class: 'book-dish' },
        dishPicture(pickedIds, category),
        el('h1', { class: 'book-name' }, picks.length >= 2 ? 'Unknown dish' : 'Empty pot'),
        el('div', { class: 'book-foot' },
          el('p', { class: 'book-note' }, picks.length ? 'Pick two or three ingredients.' : 'Pick two ingredients for the pot.'),
          stamp('Cook', cookAction, { disabled: true })));
    }

    // a dish can only repeat one that is already known, so the warning never names an unknown dish
    const bored = o.known && o.dishId === run.lastDish;
    const factor = bored ? COOKING.boredom[Math.min(run.streak + 1, 3) - 1] : 1;
    const extra = picks.length === 3 ? INGREDIENTS[pickedIds[2]].category : undefined;
    const tier = tierOf(cookbook[o.dishId] ?? 0);
    const cookable = !locked && state.cook !== '';
    return el('div', { class: 'book-dish' },
      dishPicture(pickedIds, category),
      el('h1', { class: 'book-name' }, o.known ? DISHES[o.dishId].name : 'Unknown dish'),
      o.known
        ? el('div', { class: 'book-stars', title: `Made ${cookbook[o.dishId]} time${cookbook[o.dishId] === 1 ? '' : 's'}` }, stars(tier))
        : el('span', { class: 'book-note' }, 'Cook it once to write it down.'),
      el('div', { class: 'book-effects' }, ...(o.known
        ? effectParts(mealEffect({ dishId: o.dishId, extra, quality: 'good', tier, factor })).map(chip)
        : [el('span', { class: 'book-chip unknown' }, '? ? ?')])),
      el('div', { class: 'book-odds' },
        el('span', {}, 'Success'), bar(o.success), el('span', {}, pct(o.success)),
        el('span', {}, 'Great'), bar(o.great, true), el('span', {}, pct(o.great))),
      el('div', { class: 'book-foot' },
        el('p', { class: 'book-bored' }, bored ? `Same dish as last time: bored, ${pct(factor * 100)} effect.` : ''),
        stamp('Cook', cookAction, { disabled: !cookable })));
  };

  const recipesView = (): HTMLElement => {
    const ids = Object.keys(DISHES);
    const found = ids.filter(known).length;
    const look = known(state.look) ? DISHES[state.look] : undefined;
    const count = cookbook[state.look];
    return el('div', { class: 'book-dish book-recipes-view' },
      el('h2', {}, 'Recipes', el('small', {}, `${found} of ${ids.length} found`)),
      el('div', { class: 'book-recipes' }, ...ids.map((id) => {
        const k = known(id);
        return el('button', {
          class: `book-rec${state.look === id ? ' on' : ''}`,
          disabled: !k,
          onClick: () => {
            playSfx('click');
            state.look = id;
            redraw();
          },
        },
          k ? DISHES[id].name : '? ? ?',
          k ? el('b', { title: `Made ${cookbook[id]} time${cookbook[id] === 1 ? '' : 's'}` }, stars(tierOf(cookbook[id]))) : null);
      })),
      look
        ? el('div', { class: 'book-about' },
          el('strong', {}, look.name),
          el('div', {}, look.main ? `${look.main.join(' + ')}: ` : '', describeEffect(look.effect)),
          el('div', { class: 'book-note' }, `Cooked ${count} time${count === 1 ? '' : 's'}`))
        : el('div', { class: 'book-about book-note' }, 'Cook a dish once to find its recipe here.'));
  };

  const mark = (view: CookState['view'], label: string) => el('button', {
    class: `book-mark${state.view === view ? ' on' : ''}`,
    onClick: () => {
      playSfx('click');
      state.view = view;
      redraw();
    },
  }, label);

  return bookPages(left, [state.view === 'recipes' ? recipesView() : dishView()], {
    cls: 'camp-body tab-cook',
    bookmarks: [mark('dish', 'Dish'), mark('recipes', 'Recipes')],
  });
}
