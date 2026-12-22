// The personal skill of a character's tree: one `when` + one `what`, run by a single dispatcher.
import { balance } from '../data/balance';
import type { Combat } from './combat';
import { pull, push } from './terrain';
import type { Unit, What, When } from './types';
import type { Pos } from './grid';
import { BASE_EFFECTS, runEffect } from './skillfx';

/** These fire once a fight; the others once per turn. */
const ONCE_A_FIGHT: When[] = ['below_half', 'below_quarter', 'first_hit', 'double_takedown'];
const DIRS = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];

/** Set while an effect runs, so one personal skill never sets off another. */
const busy = new WeakSet<Combat>();

const beside = (c: Combat, u: Unit) => c.order().filter((o) => o !== u && o.hp > 0 && Math.abs(o.pos.x - u.pos.x) + Math.abs(o.pos.y - u.pos.y) === 1);
const adjacentFoes = (c: Combat, u: Unit) => beside(c, u).filter((o) => o.side !== u.side);

const gap = (a: Pos, b: Pos) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const nearestFoe = (c: Combat, u: Unit) => c.order().filter((o) => o.side !== u.side && o.hp > 0).sort((x, y) => gap(x.pos, u.pos) - gap(y.pos, u.pos))[0];
const nearestWater = (c: Combat, p: Pos): Pos | undefined => {
  let best: Pos | undefined;
  c.grid.tiles.forEach((row, y) => row.forEach((t, x) => {
    if (t.kind === 'water' && (!best || gap({ x, y }, p) < gap(best, p))) best = { x, y };
  }));
  return best;
};

const heal = (c: Combat, v: Unit, amount: number) => {
  const gain = Math.min(v.maxHp - v.hp, amount);
  v.hp += gain;
  if (gain > 0) c.show({ type: 'note', id: v.id, pos: { ...v.pos }, text: `+${gain} HP` });
};

const WHAT: Record<What, (c: Combat, u: Unit) => void> = {
  shove_around: (c, u) => {
    for (const d of DIRS) {
      const foe = c.at({ x: u.pos.x + d.x, y: u.pos.y + d.y });
      if (foe && foe.side !== u.side) push(c, foe.id, d, balance.personal.shove);
    }
  },
  mend: (c, u) => heal(c, u, balance.personal.mend),
  heal_now: (c, u) => heal(c, u, balance.personal.healNow),
  mend_ally: (c, u) => {
    const [ally] = beside(c, u).filter((o) => o.side === u.side).sort((x, y) => x.hp - y.hp);
    if (ally) heal(c, ally, balance.personal.mendAlly);
  },
  spread_poison: (c, u) => adjacentFoes(c, u).forEach((foe) => c.afflict(foe, 'poison')),
  set_burn: (c, u) => {
    const [foe] = adjacentFoes(c, u);
    if (foe) c.afflict(foe, 'burn');
  },
  pull_nearest: (c, u) => {
    const foe = nearestFoe(c, u);
    if (foe) pull(c, foe.id, u.pos, balance.personal.pull);
  },
  wet_pull: (c, u) => {
    const foe = nearestFoe(c, u);
    const water = foe && nearestWater(c, foe.pos);
    if (foe && water) pull(c, foe.id, water, balance.personal.pull);
  },
  step_back: (c, u) => {
    const foes = c.order().filter((o) => o.side !== u.side && o.hp > 0);
    const reach = (p: Pos) => Math.min(...foes.map((f) => gap(p, f.pos)));
    let best: Pos | undefined;
    let bestGap = reach(u.pos);
    for (const d of DIRS) {
      const p = { x: u.pos.x + d.x, y: u.pos.y + d.y };
      if (!c.isFree(p) || reach(p) <= bestGap) continue;
      best = p;
      bestGap = reach(p);
    }
    if (best) u.pos = best;
  },
  guard_up: (_c, u) => { u.guardUp = balance.personal.guardUp; },
  shield_ally: (c, u) => beside(c, u).filter((o) => o.side === u.side).forEach((o) => { o.shield = balance.personal.shield; }),
  hit_harder: (_c, u) => { u.hitHarder = balance.personal.hitHarder; },
  grant_move: (_c, u) => { u.extraMove = balance.personal.grantMove; },
  free_strike: (c, u) => {
    const foe = nearestFoe(c, u);
    if (!foe || gap(foe.pos, u.pos) !== 1) return;
    u.attacked = true;
    runEffect(c, u, BASE_EFFECTS.attack, foe.pos);
  },
  refund_throw: (c, u) => {
    if (c.ending || !u.threwThisTurn) return;
    if (u.acted) u.acted = false;
    else u.throwBack = true; // the throw is still in its act: give the action back when the act ends
  },
  shove_far: (c, u) => {
    const [foe] = adjacentFoes(c, u);
    if (foe) push(c, foe.id, { x: Math.sign(foe.pos.x - u.pos.x), y: Math.sign(foe.pos.y - u.pos.y) }, balance.personal.shoveFar);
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
