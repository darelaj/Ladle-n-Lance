// How an enemy picks where to stand and whom to hit. Pure and without dice, so looking never changes a fight.
import { balance } from '../data/balance';
import type { Combat } from './combat';
import type { Pos } from './grid';
import { doubles, hitChance, trueHit } from './odds';
import { heightMod } from './skillfx';
import type { Unit } from './types';

const dist = (a: Pos, b: Pos) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const same = (a: Pos, b: Pos) => a.x === b.x && a.y === b.y;
/** Is `a` lexicographically smaller than `b`? */
const better = (a: number[], b: number[]) => {
  const i = a.findIndex((v, n) => v !== b[n]);
  return i >= 0 && a[i] < b[i];
};

/** What an enemy's own attack starts from, before height, frailty and the victim's guard. */
export const foePower = (e: Unit) => e.str ?? balance.attackDamage + (e.damage ?? 0);

/** One hit by `e` standing on `from`, without a crit. */
export function foeDamage(c: Combat, e: Unit, from: Pos, victim: Unit): number {
  const guard = (e.magic ? victim.res : victim.def) ?? 0;
  return Math.max(1, foePower(e) + (victim.frail ?? 0) + heightMod(c, from, victim.pos) - guard);
}

/** Whether `e` can strike `victim` from `from`: beside it, or for a thrower along a clear straight line. */
export function aims(c: Combat, e: Unit, from: Pos, victim: Unit): boolean {
  const d = dist(from, victim.pos);
  if (!e.range) return d === 1;
  if ((from.x !== victim.pos.x && from.y !== victim.pos.y) || d < 1 || d > e.range) return false;
  const step = { x: Math.sign(victim.pos.x - from.x), y: Math.sign(victim.pos.y - from.y) };
  for (let i = 1; i < d; i++) {
    const p = { x: from.x + step.x * i, y: from.y + step.y * i };
    if (c.grid.tiles[p.y][p.x].kind === 'wall' || c.props.some((o) => same(o.pos, p))) return false;
    const inWay = c.at(p);
    if (inWay && inWay !== e) return false; // `e` itself will have left that tile
  }
  return true;
}

/** Where `e` would stand to hit `victim`, the hardest blow then the shortest walk; null when it cannot. */
export function strikeFrom(c: Combat, e: Unit, victim: Unit): Pos | null {
  if (e.prone || e.status?.dazed) return null;
  const blockers = c.blockers(e);
  let best: { score: number[]; stand: Pos } | undefined;
  for (const stand of [e.pos, ...c.grid.reachable(e.pos, e.move ?? balance.enemyMoveRange, blockers)]) {
    if (!aims(c, e, stand, victim)) continue;
    const score = [-foeDamage(c, e, stand, victim), c.grid.path(e.pos, stand, blockers).length];
    if (!best || better(score, best.score)) best = { score, stand };
  }
  return best?.stand ?? null;
}

export function choose(c: Combat, e: Unit): { stand: Pos; victim: Unit | null } {
  const blockers = c.blockers(e);
  const stands = [e.pos, ...c.grid.reachable(e.pos, e.move ?? balance.enemyMoveRange, blockers)];
  const steps = stands.map((s) => c.grid.path(e.pos, s, blockers).length);
  const party = c.order().filter((u) => u.side === 'party');

  let best: { score: number[]; stand: Pos; victim: Unit } | undefined;
  for (const victim of party) {
    stands.forEach((stand, i) => {
      if (!aims(c, e, stand, victim)) return;
      const damage = foeDamage(c, e, stand, victim);
      const swings = doubles(e, victim) ? 2 : 1;
      const bounced = !!e.range && !!victim.reflect;
      const kill = !bounced && damage * swings >= victim.hp;
      const expected = bounced ? 0 : trueHit(hitChance(balance.hit.enemy, e, victim)) * damage * swings;
      const score = [kill ? 0 : 1, -expected, victim.hp, e.range ? -dist(stand, victim.pos) : 0, steps[i]];
      if (!best || better(score, best.score)) best = { score, stand, victim };
    });
  }
  if (best) return { stand: best.stand, victim: best.victim };

  // Nobody to strike: walk toward the closest party member, past the bodies only if every way is blocked.
  for (const blocked of [blockers, c.props.map((p) => p.pos)]) {
    let pick: { stand: Pos; far: number } | undefined;
    for (const victim of party) {
      const left = c.grid.distancesTo(victim.pos, blocked.filter((b) => !same(b, victim.pos)));
      for (const stand of stands) {
        const far = left.get(`${stand.x},${stand.y}`);
        if (far !== undefined && (!pick || far < pick.far)) pick = { stand, far };
      }
    }
    if (pick) return { stand: pick.stand, victim: null };
  }
  return { stand: e.pos, victim: null };
}
