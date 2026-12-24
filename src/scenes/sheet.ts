// The character sheet at camp: attributes, worn gear around the figure, and the bag.
import { balance } from '../data/balance';
import { displayClassName } from '../core/classes';
import { growthChance, STAT_LABEL, total } from '../core/growth';
import { classRank, classRankProgress, levelOf } from '../core/progress';
import { STAT_KEYS } from '../core/types';
import { effectiveStats, upgradedGearMods } from '../core/character';
import type { Character, GearSlot, StatOptions } from '../core/character';
import type { StatMods } from '../core/types';
import { GEAR } from '../data/gear';
import { el, meter, panel } from './dom';
import { faceUrl, hasFace, portraitUrl } from './sprites';
import { ATTR_LABEL } from '../data/universal';
import { className } from './ui';

const ICONS = import.meta.glob('../../assets/gear/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const SLOTS: [GearSlot, string][] = [['tool', 'Tool'], ['clothes', 'Clothes'], ['charm', 'Charm']];
const BAG_CELLS = 15;
const MOD_LABEL: Record<string, string> = { maxHp: 'HP', move: 'Move', damage: 'Damage', shove: 'Push', throwBonus: 'Throw', resist: 'Status Guard', masteryWins: 'Mastery wins' };

const mods = (m: StatMods = {}) =>
  Object.entries(m).map(([k, v]) => (k === 'reflect' ? 'Reflects' : `${MOD_LABEL[k] ?? k} ${(v as number) > 0 ? '+' : ''}${v}`)).join(', ');

export const gearIconUrl = (id: string): string | undefined => ICONS[`../../assets/gear/${id}.png`];

export const gearModsText = (id: string, level = 0) => mods(upgradedGearMods(id, level));

/** "Cleaver +1 (tool): Damage +2. As Butcher: Damage +1". */
export function describeGear(id: string, level = 0) {
  const g = GEAR[id];
  const label = level > 0 ? `${g.name} +${level}` : g.name;
  return `${label} (${g.slot}): ${gearModsText(id, level)}${g.fits ? `. As ${className(g.fits)}: ${mods(g.bonus)}` : ''}`;
}

export function picture(url: string, cls: string, alt: string) {
  const img = el('img', { class: cls }) as HTMLImageElement;
  img.src = url;
  img.alt = alt;
  img.draggable = false;
  return img;
}

/** Someone's face. The class `bust` marks a real portrait, which is cropped at its own pixel size. */
export function facePicture(c: { id: string; sprite?: string }, cls: string, alt: string) {
  const who = c.sprite ?? c.id;
  return picture(faceUrl(who), hasFace(who) ? `${cls} bust` : cls, alt);
}

/** The six attributes as small boxes. */
export const attrBoxes = (attrs: Character['attrs']) => el('div', { class: 'cs-attrs' },
  ...Object.entries(attrs).map(([k, v]) =>
    el('div', { class: 'cs-attr' },
      el('span', { class: 'cs-attr-k' }, ATTR_LABEL[k]),
      el('strong', { class: 'cs-attr-v' }, String(v)))));

type Actions = { wear: (gearId: string) => void; remove: (slot: GearSlot) => void };

export function characterSheet(ch: Character, bag: string[], actions: Actions, opts: StatOptions = {}): HTMLElement[] {
  const preview = el('div', { class: 'gear-preview' },
    el('span', { class: 'muted text-sm' }, 'Hover or click an item to inspect and equip it.'));
  const showPreview = (id: string) => {
    const lvl = opts.gearLevels?.[id] ?? 0;
    const g = GEAR[id];
    const url = gearIconUrl(id);
    const fits = g.fits === ch.classId;
    const nodes: (Node | string)[] = [
      el('div', { class: 'gp-head' },
        el('div', { class: 'gp-ico' }, url ? picture(url, 'gp-px', g.name) : null),
        el('div', { class: 'gp-title' },
          el('strong', {}, `${g.name}${lvl > 0 ? ` +${lvl}` : ''}`),
          el('div', { class: 'row gap-1.5' },
            el('span', { class: 'pg-slot' }, g.slot),
            g.fits ? el('span', { class: `gp-fit${fits ? ' on' : ''}` }, fits ? `★ Fits ${className(g.fits)}` : `Bonus: ${className(g.fits)}`) : null))),
      el('p', { class: 'gp-stats' }, gearModsText(id, lvl)),
    ];
    // what is worn in the slot this item would go into
    const worn = ch.gear[g.slot];
    nodes.push(el('p', { class: 'gp-now' }, worn ? `Now: ${GEAR[worn].name} (${gearModsText(worn, opts.gearLevels?.[worn] ?? 0)})` : 'Now: nothing'));
    if (g.fits) nodes.push(el('p', { class: 'gp-bonus' }, `As ${className(g.fits)}: ${mods(g.bonus)}`));
    preview.replaceChildren(...nodes);
  };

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
    const fits = GEAR[id].fits === ch.classId;
    const node = el('button', { class: `cell filled${fits ? ' fit' : ''}`, title: tip, onClick },
      picture(ICONS[`../../assets/gear/${id}.png`], 'icon', GEAR[id].name));
    node.addEventListener('mouseenter', () => showPreview(id));
    draggable(node, data);
    return node;
  };
  if (bag.length > 0) showPreview(bag[0]);

  const wornCount = SLOTS.filter(([slot]) => !!ch.gear[slot]).length;
  const slots = SLOTS.map(([slot, label]) => {
    const id = ch.gear[slot];
    const box = el('div', { class: `slot ${slot}` },
      id ? item(id, `slot:${slot}`, () => actions.remove(slot)) : el('div', { class: 'cell empty-slot' }),
      el('span', { class: 'slot-lbl' }, label));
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
  const bar = (label: string, done: number, need: number) =>
    el('div', { class: 'cs-bar' },
      el('div', { class: 'row spread text-sm' }, el('strong', {}, label), el('span', { class: 'cs-exp' }, `${done}/${need} EXP`)),
      meter(done, need, 'party'));
  const rank = classRankProgress(ch);

  const combatGrid = el('div', { class: 'cs-stats' },
    ...STAT_KEYS.map((key) =>
      el('div', {
        class: 'cs-stat',
        title: key === 'hp' ? 'HP rises by 1 every level; this is the chance of a second point.' : 'Chance to rise at a level up.',
      },
        el('span', { class: 'cs-stat-k' }, STAT_LABEL[key]),
        el('strong', { class: 'cs-stat-v' }, String(key === 'hp' ? s.maxHp : s[key])),
        el('small', { class: 'cs-stat-pct' }, `${growthChance(ch, key)}%`))));

  const bonuses = el('div', { class: 'cs-bonuses' },
    el('span', { class: 'cs-bchip' }, `Move ${s.move}`),
    el('span', { class: 'cs-bchip' }, `Dmg +${s.damage}`),
    el('span', { class: 'cs-bchip' }, `Push +${s.shove}`),
    el('span', { class: 'cs-bchip' }, `Throw +${s.throwBonus}`),
    el('span', { class: 'cs-bchip' }, `Guard +${s.resist}`));

  return [
    panel('cs-panel', null,
      el('div', { class: 'panel-head-row' },
        el('h2', {}, ch.name),
        el('span', { class: 'meta-tag' }, displayClassName(ch))),
      bar(`Lv ${levelOf(ch)}`, total(ch.exp) % balance.exp.step, balance.exp.step),
      bar(`${className(ch.classId)} Rank ${classRank(ch)}`, rank.done, rank.need),
      el('div', { class: 'cs-sec' }, 'Attributes'),
      attrBoxes(ch.attrs),
      el('div', { class: 'cs-sec' }, 'Stats · % growth / lv'),
      combatGrid,
      el('div', { class: 'cs-sec' }, 'Bonuses'),
      bonuses),
    panel('eq-panel', null,
      el('div', { class: 'panel-head-row' },
        el('h2', {}, 'Equipment'),
        el('span', { class: 'meta-tag' }, `${wornCount} / 3 worn`)),
      el('div', { class: 'eq-stage' },
        el('div', { class: 'eq-aura' }),
        el('div', { class: 'doll' }, picture(portraitUrl(ch.sprite ?? ch.id), 'figure', ch.name), ...slots)),
      el('p', { class: 'eq-tip' }, 'Drag items from the bag or click to equip / remove.')),
    panel('bag-panel', null,
      el('div', { class: 'panel-head-row' },
        el('h2', {}, 'Bag'),
        el('span', { class: 'meta-tag' }, `${bag.length} / ${BAG_CELLS}`)),
      grid,
      preview),
  ];
}
