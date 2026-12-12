import { balance } from '../data/balance';
import { INJURIES } from '../data/injuries';
import { reviveFull } from '../core/meta';
import type { Result } from '../core/types';
import { playSfx } from './audio';
import { button, el, panel } from './dom';
import { saveNow, session } from './session';

/** What a character carries around from earlier fights. */
export const woundBadges = (injuries: string[], fragile: boolean): HTMLElement[] => [
  ...injuries.map((id) => el('span', { class: 'badge burn', title: INJURIES[id].desc }, INJURIES[id].name)),
  ...(fragile ? [el('span', { class: 'badge burn', title: 'Dies at 0 HP instead of being downed, for the rest of this run.' }, 'Fragile')] : []),
];

/** Ways to bring the fallen back; null when nobody needs it or this is not the place. */
export function infirmary(refresh: () => void): HTMLElement | null {
  const { run, meta } = session;
  const place = run.current()?.kind;
  if (run.status() !== 'ongoing' || run.options().length || (place !== 'camp' && place !== 'shop') || !run.fallen.size) return null;
  const message = el('p', { class: 'error' });
  const pay = (deal: () => Result) => () => {
    const r = deal();
    if (!r.ok) {
      message.textContent = r.error;
      return;
    }
    playSfx('coin');
    saveNow();
    refresh();
  };
  return panel('', 'Fallen crew',
    el('p', { class: 'muted text-sm mb-2' }, `Banked: ${meta.renown} Renown. Smelling Salts: ${run.salts ? 1 : 0}.`),
    el('div', { class: 'stack' }, ...run.roster.filter((c) => run.fallen.has(c.id)).flatMap((c) => {
      const can = run.canRevive(c.id);
      if (!can.ok) return [el('p', { class: 'muted text-sm' }, `${c.name}: ${can.error}.`)];
      const cost = balance.revive.full[run.revives[c.id] ?? 0];
      return [
        button(`${c.name}: Smelling Salts (injury + Fragile)`, pay(() => run.reviveWithSalts(c.id)), { disabled: !run.salts }),
        button(`${c.name}: full recovery (${cost} Renown)`, pay(() => reviveFull(meta, run, c.id)), { disabled: meta.renown < cost }),
      ];
    })),
    message);
}
