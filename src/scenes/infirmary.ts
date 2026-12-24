import { balance } from '../data/balance';
import { INJURIES } from '../data/injuries';
import { reviveFull } from '../core/meta';
import type { Result } from '../core/types';
import { playSfx } from './audio';
import { button, el, panel } from './dom';
import { saveNow, session } from './session';

/** What a character carries around from earlier fights. */
export const woundBadges = (injuries: string[], fragile: boolean, rested = 0, need = balance.restFights): HTMLElement[] => [
  ...injuries.map((id) => el('span', { class: 'badge burn', title: INJURIES[id].desc }, INJURIES[id].name)),
  ...(fragile ? [el('span', { class: 'badge burn', title: 'Dies at 0 HP instead of being downed, for the rest of this run.' }, 'Fragile')] : []),
  ...(rested ? [el('span', { class: 'badge', title: 'Won fights sat out in a row; enough of them heal one injury.' }, `Resting ${rested}/${need}`)] : []),
];

/** Ways to bring the fallen back and to treat the injured; null when nobody needs it or this is not the place. */
export function infirmary(refresh: () => void): HTMLElement | null {
  const { run, meta } = session;
  const place = run.current()?.kind;
  if (run.status() !== 'ongoing' || run.options().length || (place !== 'camp' && place !== 'shop')) return null;
  const hurt = run.roster.filter((c) => !run.fallen.has(c.id) && run.injuries[c.id]);
  if (!run.fallen.size && !hurt.length) return null;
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
  return panel('infirm-panel', 'Infirmary',
    el('p', { class: 'muted text-sm mb-2' }, `Banked: ${meta.renown} Renown. Smelling Salts: ${run.salts ? 1 : 0}. Splint Kit: ${run.splint ? 1 : 0}.${place === 'camp' ? ` Medic: ${run.medicReady ? 'ready' : 'none free'}.` : ''}`),
    el('div', { class: 'stack' }, ...run.roster.filter((c) => run.fallen.has(c.id)).flatMap((c) => {
      const can = run.canRevive(c.id);
      if (!can.ok) return [el('p', { class: 'muted text-sm' }, `${c.name}: ${can.error}.`)];
      const cost = balance.revive.full[run.revives[c.id] ?? 0];
      return [
        button(`${c.name}: Smelling Salts (injury + Fragile)`, pay(() => run.reviveWithSalts(c.id)), { disabled: !run.salts }),
        button(`${c.name}: full recovery (${cost} Renown)`, pay(() => reviveFull(meta, run, c.id)), { disabled: meta.renown < cost }),
      ];
    })),
    el('div', { class: 'stack mt-2' }, ...hurt.flatMap((c) => run.injuries[c.id].flatMap((id) => [
      button(`${c.name}: splint ${INJURIES[id].name}`, pay(() => run.treatWithSplint(c.id, id)), { disabled: !run.splint, title: INJURIES[id].desc }),
      place === 'camp' ? button(`${c.name}: medic treats ${INJURIES[id].name}`, pay(() => run.treatByMedic(c.id, id)), { disabled: !run.medicReady, title: 'One treatment per camp, if a Baker in the party came here with you.' }) : null,
      place === 'camp' && run.tentReady ? button(`${c.name}: sick tent treats ${INJURIES[id].name}`, pay(() => run.treatInTent(c.id, id)), { title: 'One free treatment in each area.' }) : null,
    ]))),
    hurt.length ? el('p', { class: 'muted text-sm mt-2' }, `Benching someone for ${run.restFights()} won fight${run.restFights() === 1 ? '' : 's'} also heals an injury.`) : null,
    message);
}
