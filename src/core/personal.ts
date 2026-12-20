// The personal skill of a character's tree: one `when` + one `what`, run by a single dispatcher.
import { balance } from '../data/balance';
import type { Combat } from './combat';
import { push } from './terrain';
import type { Unit, What, When } from './types';

/** These fire once a fight; the others once per turn. */
const ONCE_A_FIGHT: When[] = ['below_half', 'below_quarter', 'first_hit'];
const DIRS = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];

/** Set while an effect runs, so one personal skill never sets off another. */
const busy = new WeakSet<Combat>();

const adjacentFoes = (c: Combat, u: Unit) => c.order().filter((o) => o.side !== u.side && Math.abs(o.pos.x - u.pos.x) + Math.abs(o.pos.y - u.pos.y) === 1);

const WHAT: Record<What, (c: Combat, u: Unit) => void> = {
  shove_around: (c, u) => {
    for (const d of DIRS) {
      const foe = c.at({ x: u.pos.x + d.x, y: u.pos.y + d.y });
      if (foe && foe.side !== u.side) push(c, foe.id, d, balance.personal.shove);
    }
  },
  mend: (c, u) => {
    const gain = Math.min(u.maxHp - u.hp, balance.personal.mend);
    u.hp += gain;
    if (gain > 0) c.show({ type: 'note', id: u.id, pos: { ...u.pos }, text: `+${gain} HP` });
  },
  again: (c, u) => {
    if (c.ending) bank(u, 'again');
    else if (!u.status?.dazed) u.acted = false;
  },
  daze_around: (c, u) => adjacentFoes(c, u).forEach((foe) => c.afflict(foe, 'dazed')),
  brace: (_c, u) => { u.braced = true; },
  quick: (c, u) => {
    if (c.ending) bank(u, 'quick');
    else u.moved = false;
  },
};

const bank = (u: Unit, what: 'again' | 'quick') => {
  u.banked ??= {};
  u.banked[what] = true;
};

/** Spends a banked extra action or Move, if the unit has one. */
export function takeBank(u: Unit, what: 'again' | 'quick'): boolean {
  if (!u.banked?.[what]) return false;
  delete u.banked[what];
  return true;
}

export function firePersonal(c: Combat, u: Unit, when: When): void {
  const p = u.personal;
  if (!p || p.when !== when || u.hp <= 0 || u.fired || busy.has(c)) return;
  u.fired = ONCE_A_FIGHT.includes(when) ? 'fight' : 'turn';
  c.show({ type: 'note', id: u.id, pos: { ...u.pos }, text: p.name });
  busy.add(c);
  try {
    WHAT[p.what](c, u);
  } finally {
    busy.delete(c);
  }
}
