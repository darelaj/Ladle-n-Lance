// The character sheet at camp: attributes, worn gear around the figure, and the bag.
import { displayClassName } from '../core/classes';
import { effectiveStats, upgradedGearMods } from '../core/character';
import type { Character, GearSlot, StatOptions } from '../core/character';
import type { StatMods } from '../core/types';
import { GEAR } from '../data/gear';
import { el, panel } from './dom';
import { portraitUrl } from './sprites';
import { ATTR_LABEL } from '../data/universal';
import { className } from './ui';

const ICONS = import.meta.glob('../../assets/gear/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const SLOTS: [GearSlot, string][] = [['tool', 'Tool'], ['clothes', 'Clothes'], ['charm', 'Charm']];
const BAG_CELLS = 15;
const MOD_LABEL: Record<string, string> = { maxHp: 'HP', move: 'Move', damage: 'Damage', shove: 'Push', throwBonus: 'Throw', resist: 'Status Guard', masteryWins: 'Mastery wins' };

const mods = (m: StatMods = {}) =>
  Object.entries(m).map(([k, v]) => (k === 'reflect' ? 'Reflects' : `${MOD_LABEL[k] ?? k} ${(v as number) > 0 ? '+' : ''}${v}`)).join(', ');

/** "Cleaver +1 (tool): Damage +2. As Butcher: Damage +1". */
export function describeGear(id: string, level = 0) {
  const g = GEAR[id];
  const label = level > 0 ? `${g.name} +${level}` : g.name;
  return `${label} (${g.slot}): ${mods(upgradedGearMods(id, level))}${g.fits ? `. As ${className(g.fits)}: ${mods(g.bonus)}` : ''}`;
}

export function picture(url: string, cls: string, alt: string) {
  const img = el('img', { class: cls }) as HTMLImageElement;
  img.src = url;
  img.alt = alt;
  img.draggable = false;
  return img;
}

type Actions = { wear: (gearId: string) => void; remove: (slot: GearSlot) => void };

export function characterSheet(ch: Character, bag: string[], actions: Actions, opts: StatOptions = {}): HTMLElement[] {
  const hint = el('p', { class: 'muted hint' }, 'Click or drag an item to wear it.');
  /** What is being dragged: 'bag:<gear>' or 'slot:<slot>'. */
  const draggable = (node: HTMLElement, data: string) => {
    node.draggable = true;
    node.addEventListener('dragstart', (e) => e.dataTransfer!.setData('text/plain', data));
  };
  const target = (node: HTMLElement, drop: (data: string) => void) => {
    node.addEventListener('dragover', (e) => e.preventDefault());
    node.addEventListener('drop', (e) => {
      e.preventDefault();
      drop(e.dataTransfer!.getData('text/plain'));
    });
  };

  const item = (id: string, data: string, onClick: () => void) => {
    const lvl = opts.gearLevels?.[id] ?? 0;
    const tip = describeGear(id, lvl);
    const node = el('button', { class: 'cell filled', title: tip, onClick }, picture(ICONS[`../../assets/gear/${id}.png`], 'icon', GEAR[id].name));
    node.addEventListener('mouseenter', () => { hint.textContent = tip; });
    draggable(node, data);
    return node;
  };

  const slots = SLOTS.map(([slot, label]) => {
    const id = ch.gear[slot];
    const box = el('div', { class: `slot ${slot}` },
      id ? item(id, `slot:${slot}`, () => actions.remove(slot)) : el('div', { class: 'cell' }),
      el('span', { class: 'muted' }, label));
    target(box, (data) => {
      const [from, gear] = data.split(':');
      if (from === 'bag' && GEAR[gear].slot === slot) actions.wear(gear);
    });
    return box;
  });

  const grid = el('div', { class: 'bag' },
    ...bag.map((id) => item(id, `bag:${id}`, () => actions.wear(id))),
    ...Array.from({ length: Math.max(0, BAG_CELLS - bag.length) }, () => el('div', { class: 'cell' })));
  target(grid, (data) => {
    const [from, slot] = data.split(':');
    if (from === 'slot') actions.remove(slot as GearSlot);
  });

  const s = effectiveStats(ch, opts);
  const rows = (pairs: [string, string | number][]) => el('dl', { class: 'stats' }, ...pairs.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, String(v))]));

  return [
    panel('', `${ch.name}, ${displayClassName(ch)}`,
      rows(Object.entries(ch.attrs).map(([k, v]) => [ATTR_LABEL[k], v])),
      el('hr'),
      rows([['HP', s.maxHp], ['Str', s.str], ['Mag', s.mag], ['Dex', s.dex], ['Spd', s.spd], ['Lck', s.lck], ['Def', s.def], ['Res', s.res], ['Mov', s.move], ['Damage bonus', s.damage], ['Push bonus', s.shove], ['Throw bonus', s.throwBonus], ['Status Guard', s.resist]])),
    panel('', 'Equipment',
      el('div', { class: 'doll' }, picture(portraitUrl(ch.sprite ?? ch.id), 'figure', ch.name), ...slots)),
    panel('', 'Bag', grid, hint),
  ];
}
