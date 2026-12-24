// How an enemy picks where to stand and whom to hit. Pure and without dice, so looking never changes a fight.
import { balance } from '../data/balance';
import type { Combat } from './combat';
import type { Pos } from './grid';
import { doubles, hitChance, trueHit } from './odds';
import { heightMod } from './skillfx';
import { pushResult } from './terrain';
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

/** The unit vector from `from` toward `to`, along the axis they share. */
const towards = (from: Pos, to: Pos): Pos => ({ x: Math.sign(to.x - from.x), y: Math.sign(to.y - from.y) });

/** The stand nearest a target by walking, given `left` (distance from each tile to the target); null when none can get there. */
function nearest(stands: Pos[], left: Map<string, number>): Pos | null {
  let pick: { stand: Pos; far: number } | undefined;
  for (const stand of stands) {
    const far = left.get(`${stand.x},${stand.y}`);
    if (far !== undefined && (!pick || far < pick.far)) pick = { stand, far };
  }
  return pick ? pick.stand : null;
}

/** The party member `stand` can strike for most damage, the weakest on a tie; null when it can strike none. */
function strongestFrom(c: Combat, e: Unit, stand: Pos, party: Unit[]): Unit | null {
  let best: Unit | null = null;
  for (const v of party) {
    if (!aims(c, e, stand, v)) continue;
    if (!best || better([-foeDamage(c, e, stand, v), v.hp], [-foeDamage(c, e, stand, best), best.hp])) best = v;
  }
  return best;
}

/** Charger: finishes off when it can, avoids reflected hits and dogpiling, then prefers the nearest frontline target over sniping a far squishy hero. One with range steps back before it throws. A Shover also counts the push after a hit. */
function charge(c: Combat, e: Unit, targeted?: Map<string, number>): { stand: Pos; victim: Unit | null } {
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
      const blow = bounced ? 0 : damage * swings;
      // a Shover's hit that does not kill also pushes: a slam, a drop or a drowning can finish the job
      const shove = e.role === 'shover' && !bounced && blow < victim.hp ? pushResult(c, victim.id, towards(stand, victim.pos), balance.shoverPush, true) : null;
      const extra = shove?.damage ?? 0;
      const kill = !bounced && blow + extra >= victim.hp;
      const expected = bounced ? 0 : trueHit(hitChance(balance.hit.enemy, e, victim)) * (blow + extra);
      const hits = targeted?.get(victim.id) ?? 0;
      const crowded = !kill && hits >= balance.ai.focusCap ? 1 : 0;
      // up close the shortest walk wins; with range, the nearest target from as far off as the throw allows
      const reach = e.range ? [dist(e.pos, victim.pos), -dist(stand, victim.pos), -expected, steps[i]] : [steps[i], -expected];
      const score = [kill ? 0 : 1, bounced ? 1 : 0, crowded, e.role === 'shover' && shove?.water ? -1 : 0, ...reach];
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

/** Hunter: goes for the weakest party member (the nearer on a tie). Hits it when it can; otherwise walks as near as the board allows and hits the best it reaches from there. Null when it is walled off. */
function hunt(c: Combat, e: Unit): { stand: Pos; victim: Unit | null } | null {
  const party = c.order().filter((u) => u.side === 'party');
  if (!party.length) return null;
  const prey = party.reduce((a, b) => (b.hp < a.hp || (b.hp === a.hp && dist(b.pos, e.pos) < dist(a.pos, e.pos)) ? b : a));
  const blockers = c.blockers(e);
  const stands = [e.pos, ...c.grid.reachable(e.pos, e.move ?? balance.enemyMoveRange, blockers)];
  const aimed = stands.filter((s) => aims(c, e, s, prey));
  if (aimed.length) {
    const key = (s: Pos) => [-foeDamage(c, e, s, prey), c.grid.path(e.pos, s, blockers).length];
    return { stand: aimed.reduce((a, b) => (better(key(b), key(a)) ? b : a)), victim: prey };
  }
  const left = c.grid.distancesTo(prey.pos, blockers.filter((b) => !same(b, prey.pos)));
  const stand = nearest(stands, left);
  return stand ? { stand, victim: strongestFrom(c, e, stand, party) } : null;
}

/** Bodyguard: stays beside a living ally (the weakest, the nearer on a tie) and strikes only from there. Null with no ally left. */
function guard(c: Combat, e: Unit): { stand: Pos; victim: Unit | null } | null {
  const allies = c.order().filter((u) => u.side === 'enemy' && u !== e);
  if (!allies.length) return null;
  const ward = allies.reduce((a, b) => (b.hp < a.hp || (b.hp === a.hp && dist(b.pos, e.pos) < dist(a.pos, e.pos)) ? b : a));
  const blockers = c.blockers(e);
  const stands = [e.pos, ...c.grid.reachable(e.pos, e.move ?? balance.enemyMoveRange, blockers)];
  const posts = stands.filter((s) => allies.some((a) => dist(s, a.pos) === 1));
  if (!posts.length) {
    const left = c.grid.distancesTo(ward.pos, blockers.filter((b) => !same(b, ward.pos)));
    const stand = nearest(stands, left);
    return stand ? { stand, victim: null } : null;
  }
  // beside the one it guards first, then the shortest walk
  const key = (s: Pos) => [dist(s, ward.pos) === 1 ? 0 : 1, c.grid.path(e.pos, s, blockers).length];
  const stand = posts.reduce((a, b) => (better(key(b), key(a)) ? b : a));
  return { stand, victim: strongestFrom(c, e, stand, c.order().filter((u) => u.side === 'party')) };
}

/** Where an enemy stands and whom it strikes, by its role. Looking at this changes nothing. */
export function choose(c: Combat, e: Unit, targeted?: Map<string, number>): { stand: Pos; victim: Unit | null } {
  if (e.role === 'hunter') return hunt(c, e) ?? charge(c, e, targeted);
  if (e.role === 'bodyguard') return guard(c, e) ?? charge(c, e, targeted);
  return charge(c, e, targeted);
}
