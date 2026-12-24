// What the next run begins with, chosen on the title screen.
import type { Character } from '../core/character';
import { defaultClassFor } from '../core/classes';
import type { Meta } from '../core/meta';
import { expandBudget, expandPrice, readPlan, setStartClass, startBudget, startGear, startOptions, toggleStartGear, toggleStartItem } from '../core/start';
import type { StartItem } from '../core/start';
import type { Result } from '../core/types';
import { balance } from '../data/balance';
import { GEAR } from '../data/gear';
import { button, el } from './dom';
import { iconUrl } from './icons';
import { describeGear, gearIconUrl, gearModsText, picture } from './sheet';
import { className } from './ui';

const ITEMS: Record<StartItem, { name: string; icon: string; text: string }> = {
  splint: { name: 'Splint Kit', icon: 'heal', text: 'Heals one injury at a camp or a shop.' },
  salts: { name: 'Smelling Salts', icon: 'bell_salts', text: 'Brings one of the fallen back, hurt and Fragile.' },
  smokeBomb: { name: 'Smoke Bomb', icon: 'smoke_flask', text: 'Lets the party leave the run right after a won fight, keeping everything.' },
};

const heading = (text: string) => el('span', { class: 'text-sm font-bold' }, text);

/** Classes for `ch`, gear and supplies for everyone, and the points they take. `gear` is the starting gear list; `rest` is everything else. */
export function startPanel(meta: Meta, ch: Character, act: (fn: () => Result) => () => void): { gear: HTMLElement[]; rest: HTMLElement[] } {
  const plan = readPlan(meta);
  const budget = startBudget(meta);
  const price = expandPrice(meta);
  const cores = meta.materials.boss_core ?? 0;
  const pick = (label: string, on: boolean, title: string, fn: () => Result) => button(label, act(fn), { class: on ? 'active' : '', title });
  /** The same choice as a card with its picture and what it does. */
  const card = (url: string | undefined, label: string, text: string, on: boolean, title: string, fn: () => Result) =>
    el('button', { class: `btn pick-card${on ? ' active' : ''}`, title, onClick: act(fn) },
      url ? picture(url, 'pick-ico', '') : null, el('span', {}, el('strong', {}, label), el('small', {}, text)));
  const options = startOptions(ch);
  const others = meta.roster.filter((c) => c.id !== ch.id && plan.classes[c.id])
    .map((c) => `${c.name} as ${startOptions(c).find((o) => o.id === plan.classes[c.id])!.name}`);
  const gear = [
    el('h2', {}, `Starting gear (${balance.start.gear} point each)`),
    el('div', { class: 'pick-cards' },
      ...startGear().map((id) => card(gearIconUrl(id), GEAR[id].name, gearModsText(id), plan.gear.includes(id), describeGear(id), () => toggleStartGear(meta, id)))),
  ];
  const rest = [
    el('div', { class: 'row spread' },
      el('span', { class: 'badge' }, `${plan.cost}/${budget} points used`),
      el('span', { class: 'badge' }, `Threat +${plan.cost * balance.start.threat} for the whole run`)),
    el('p', { class: 'muted text-sm mt-1' }, 'For the next new run. Nothing here has to be used: an empty plan starts at Threat 0.'),
    el('div', { class: 'row mt-1.5' },
      heading(`${ch.name} starts as:`),
      pick(`${className(defaultClassFor(ch.sprite))} (free)`, !plan.classes[ch.id], 'The usual class', () => setStartClass(meta, ch.id, null)),
      ...options.map((o) => pick(`${o.name} (${o.cost})`, plan.classes[ch.id] === o.id, `${o.cost} points`, () => setStartClass(meta, ch.id, o.id)))),
    options.length ? null : el('p', { class: 'muted text-sm' }, `Classes and forms ${ch.name} has mastered show up here.`),
    others.length ? el('p', { class: 'muted text-sm' }, `Also: ${others.join(', ')}`) : null,
    el('h2', {}, 'Supplies'),
    el('div', { class: 'pick-cards wide' },
      ...(Object.keys(ITEMS) as StartItem[]).map((id) => card(iconUrl(ITEMS[id].icon), `${ITEMS[id].name} (${balance.start.items[id]})`, ITEMS[id].text, plan.items.includes(id), ITEMS[id].text, () => toggleStartItem(meta, id)))),
    price === null ? null : cores >= price
      ? button(`One more point for good (${price} Boss Core)`, act(() => expandBudget(meta)))
      : el('p', { class: 'muted text-sm mt-1' }, `One more point for good: ${price} Boss Core (have ${cores}).`),
  ].filter((x): x is HTMLElement => !!x);
  return { gear, rest };
}
