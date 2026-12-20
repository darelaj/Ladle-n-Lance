import { WEAK_TO } from '../data/enemies';
import { balance } from '../data/balance';
import type { Combat } from './combat';
import type { Pos } from './grid';
import { throwProp } from './objects';
import { firePersonal } from './personal';
import { doubles } from './odds';
import { floodTile, igniteAt, pull, push } from './terrain';
import type { Condition, StatusId, Unit, UnitChange } from './types';

/** What a skill (or base action) does. Skills are data: a kind plus numbers. */
export type Effect =
  | { kind: 'attack'; dmg: number; range?: number; proneMult?: number; inflicts?: StatusId; /** Adds Mag against Res rather than Str against Def. */ magic?: boolean }
  | { kind: 'heal'; amount: number; range: number; cleanse?: boolean }
  | { kind: 'push'; dist: number; dmg?: number }
  | { kind: 'pull'; dist: number; range: number }
  | { kind: 'throw' }
  | { kind: 'mop'; range: number } // target tile becomes slick
  | { kind: 'channel'; range: number } // needs water or a well next to the user; target tile becomes water
  | { kind: 'use_well' }
  | { kind: 'passive'; hp?: number; move?: number; dmg?: number; unit?: UnitChange }
  | { kind: 'passive'; dmg: number; when: Condition; hp?: undefined; move?: undefined; unit?: undefined };

/** Actions every unit has. */
export const BASE_EFFECTS: Record<string, Effect> = {
  attack: { kind: 'attack', dmg: balance.attackDamage },
  push: { kind: 'push', dist: balance.pushDist },
  pull: { kind: 'pull', dist: balance.pullDist, range: balance.pullRange },
  throw: { kind: 'throw' },
  use_well: { kind: 'use_well' },
};

const dist = (a: Pos, b: Pos) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const inLine = (a: Pos, b: Pos) => a.x === b.x || a.y === b.y;
const near = (c: Combat, p: Pos) =>
  [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }].map((d) => ({ x: p.x + d.x, y: p.y + d.y })).filter((q) => c.grid.inBounds(q));
const kindAt = (c: Combat, p: Pos) => c.grid.tiles[p.y][p.x].kind;
const adjacentProp = (c: Combat, p: Pos) => c.props.find((o) => o.kind !== 'civilian' && dist(o.pos, p) === 1);

function holds(c: Combat, u: Unit, when: Condition): boolean {
  switch (when) {
    case 'beside_water': return near(c, u.pos).some((p) => kindAt(c, p) === 'water');
    case 'beside_ally': return near(c, u.pos).some((p) => c.at(p)?.side === u.side);
    case 'alone': return !near(c, u.pos).some((p) => c.at(p)?.side === u.side);
    case 'wounded': return u.hp * 2 <= u.maxHp;
    case 'full_hp': return u.hp >= u.maxHp;
  }
}

/** Damage this unit adds to its hits right now. */
const power = (c: Combat, u: Unit) =>
  (u.damage ?? 0) + (u.tactics ?? []).reduce((sum, t) => sum + (holds(c, u, t.when) ? t.dmg : 0), 0);

/** Damage change for hitting `to` from `from`. */
/** A foe beside another living bodyguard of its side takes balance.guarded less from each attack. A guard never guards itself. */
export function guarded(c: Combat, v: Unit): boolean {
  return v.side === 'enemy' && c.order().some((o) => o !== v && o.side === v.side && !!o.guards && Math.abs(o.pos.x - v.pos.x) + Math.abs(o.pos.y - v.pos.y) === 1);
}

/** A party attack on an enemy whose kind is weak to one of the attacker's skill tags. */
const effectiveOn = (u: Unit, v: Unit) => !!v.type && !!u.tags?.includes(WEAK_TO[v.type]);

/** A party unit beside the foe, with another living party unit straight across it. */
function flanks(c: Combat, u: Unit, v: Unit): boolean {
  if (u.side !== 'party' || dist(u.pos, v.pos) !== 1) return false;
  const across = { x: 2 * v.pos.x - u.pos.x, y: 2 * v.pos.y - u.pos.y };
  return c.order().some((o) => o.side === u.side && o.pos.x === across.x && o.pos.y === across.y);
}

export const heightMod =(c: Combat, from: Pos, to: Pos) => Math.sign(c.grid.heightAt(from) - c.grid.heightAt(to)) * balance.heightDamage;
const reach = (c: Combat, from: Pos, to: Pos) => (c.grid.inBounds(to) && c.grid.heightAt(from) > c.grid.heightAt(to) ? balance.highRange : 0);

/** Why the effect cannot be used on `target`, or null when it can. */
export function checkEffect(c: Combat, u: Unit, e: Effect, target: Pos): string | null {
  const victim = c.at(target);
  const foe = !!victim && victim.side !== u.side;
  const d = dist(u.pos, target);
  switch (e.kind) {
    case 'attack': {
      const barrel = e.inflicts === 'burn' && c.props.some((o) => o.kind === 'barrel' && o.pos.x === target.x && o.pos.y === target.y);
      if (!foe && !barrel) return 'no enemy on target tile';
      const r = e.range ?? 1;
      if (r === 1) return d === 1 ? null : 'target not adjacent';
      if (!inLine(u.pos, target)) return 'target not in line';
      return d <= r + reach(c, u.pos, target) ? null : 'target out of range';
    }
    case 'push':
      if (!foe) return 'no enemy on target tile';
      return d === 1 ? null : 'target not adjacent';
    case 'pull':
      if (!foe) return 'no enemy on target tile';
      if (!inLine(u.pos, target)) return 'target not in line';
      return d >= 2 && d <= e.range ? null : 'target out of pull range';
    case 'throw':
      if (!adjacentProp(c, u.pos)) return 'no prop next to the unit';
      if (!c.grid.passable(target) || c.props.some((o) => o.kind === 'civilian' && dist(o.pos, target) === 0)) return 'cannot throw there';
      return d >= 1 && d <= balance.throwRange + (u.throwBonus ?? 0) + reach(c, u.pos, target) ? null : 'target out of throw range';
    case 'mop':
      if (!c.grid.passable(target) || kindAt(c, target) === 'well') return 'cannot mop there';
      return d >= 1 && d <= e.range ? null : 'target out of range';
    case 'channel':
      if (!near(c, u.pos).some((p) => ['water', 'well'].includes(kindAt(c, p)))) return 'no water or well next to the unit';
      if (!c.grid.passable(target) || kindAt(c, target) === 'well') return 'cannot flood there';
      return d >= 1 && d <= e.range ? null : 'target out of range';
    case 'use_well':
      return c.grid.inBounds(target) && kindAt(c, target) === 'well' && d === 1 ? null : 'no well next to the unit';
    case 'heal':
      if (!victim || victim.side !== u.side) return 'no ally on target tile';
      return d <= e.range ? null : 'target out of range';
    case 'passive':
      return 'passive skill';
  }
}

/**
 * Accuracy, crit base (attacks only) and damage of this action against the foe `v`; null when it never rolls.
 * Shared by the action itself and the odds shown before it.
 */
export function rollNumbers(c: Combat, u: Unit, e: Effect, v: Unit): { accuracy: number; critBase?: number; damage: number; effective?: boolean; flank?: boolean; guarded?: boolean } | null {
  const h = balance.hit;
  switch (e.kind) {
    case 'attack': {
      const heavy = e.dmg >= h.heavyDmg;
      const stat = (e.magic ? u.mag : u.str) ?? 0;
      const guard = (e.magic ? v.res : v.def) ?? 0;
      const isGuarded = guarded(c, v);
      const effective = effectiveOn(u, v);
      const flank = flanks(c, u, v);
      const bonus = (effective ? balance.effective : 0) + (flank ? balance.flank : 0) + (v.walked ? 0 : (u.backstab ?? 0)) + (u.hitHarder ?? 0);
      const damage = Math.max(1, e.dmg + stat + power(c, u) + heightMod(c, u.pos, v.pos) + bonus - guard - (isGuarded ? balance.guarded : 0)) * (v.prone && e.proneMult ? e.proneMult : 1);
      return { accuracy: heavy ? h.heavy : h.attack, critBase: h.crit + (heavy ? h.heavyCrit : 0), damage, effective, flank, guarded: isGuarded };
    }
    case 'push':
      return { accuracy: h.shove, damage: e.dmg ? e.dmg + power(c, u) : 0 };
    case 'pull':
      return { accuracy: h.shove, damage: 0 };
    case 'throw':
      return { accuracy: h.throw, damage: adjacentProp(c, u.pos)?.kind === 'barrel' ? balance.barrelDamage : 0 };
    default:
      return null;
  }
}

/** Runs the effect. Call only after `checkEffect` returned null. */
export function runEffect(c: Combat, u: Unit, e: Effect, target: Pos): void {
  const victim = c.at(target);
  switch (e.kind) {
    case 'attack': {
      if (!victim) {
        if (e.inflicts === 'burn') igniteAt(c, target);
        return;
      }
      if (near(c, u.pos).some((p) => kindAt(c, p) === 'water')) c.emit(u.id, 'attack_beside_water');
      const swings = doubles(u, victim) ? 2 : 1;
      let landed = false;
      for (let i = 0; i < swings && victim.hp > 0 && u.hp > 0; i++) {
        const n = rollNumbers(c, u, e, victim)!;
        const res = c.attempt(u, victim, n.accuracy, n.critBase);
        if (res === 'miss') continue;
        if (guarded(c, victim)) c.show({ type: 'note', id: victim.id, pos: { ...victim.pos }, text: 'Guarded' });
        if (!landed && heightMod(c, u.pos, victim.pos) > 0) c.emit(u.id, 'high_ground_hit');
        landed = true;
        c.damage(victim, n.damage * (res === 'crit' ? balance.hit.critMult : 1));
        if (e.inflicts && victim.hp > 0) c.afflict(victim, e.inflicts);
        if (victim.hp === 0) c.emit(u.id, 'final_blow');
        if (e.inflicts === 'burn') igniteAt(c, target);
      }
      // a missed attack gives back Move, once for the whole attack
      if (!landed && u.luckyBreak && u.moved) {
        u.moved = false;
        u.moveCap = balance.nodes.moveCap;
      }
      if (u.kickOff && landed && victim.hp > 0 && dist(u.pos, victim.pos) === 1) {
        push(c, victim.id, { x: victim.pos.x - u.pos.x, y: victim.pos.y - u.pos.y }, balance.nodes.kickOff);
      }
      return;
    }
    case 'heal': {
      const around = u.rule === 'feast' ? near(c, target).map((p) => c.at(p)).filter((x) => x?.side === u.side) : [];
      for (const v of [victim!, ...around] as Unit[]) {
        const gain = Math.min(v.maxHp - v.hp, e.amount + Math.floor((u.mag ?? 0) / balance.healPerMag));
        v.hp += gain;
        if (gain > 0) c.show({ type: 'note', id: v.id, pos: { ...v.pos }, text: `+${gain} HP` });
        if (e.cleanse && v.status && Object.keys(v.status).length) {
          v.status = {};
          c.show({ type: 'note', id: v.id, pos: { ...v.pos }, text: 'Cleansed' });
        }
      }
      return;
    }
    case 'push': {
      const n = rollNumbers(c, u, e, victim!)!;
      if (c.attempt(u, victim!, n.accuracy) === 'miss') return;
      const slammed = push(c, victim!.id, { x: target.x - u.pos.x, y: target.y - u.pos.y }, e.dist + (u.shove ?? 0));
      if (slammed) firePersonal(c, u, 'wall_slam');
      if (slammed && u.rule === 'stun') c.afflict(victim!, 'dazed');
      if (n.damage) c.damage(victim!, n.damage);
      return;
    }
    case 'pull':
      if (c.attempt(u, victim!, balance.hit.shove) === 'miss') return;
      pull(c, victim!.id, u.pos, e.dist + (u.shove ?? 0));
      if (u.rule === 'flood' && victim!.hp > 0 && kindAt(c, victim!.pos) !== 'well') floodTile(c, victim!.pos);
      return;
    case 'throw': {
      const prop = adjacentProp(c, u.pos)!;
      c.show({ type: 'shot', from: { ...prop.pos }, to: { ...target } });
      const spared = !!victim && victim.side !== u.side && c.attempt(u, victim, balance.hit.throw) === 'miss';
      throwProp(c, prop.id, target, spared, u.throwDamage ?? 0);
      if (!spared) firePersonal(c, u, 'throw_landed');
      c.emit(u.id, 'throw_prop');
      return;
    }
    case 'mop':
      c.grid.tiles[target.y][target.x].kind = 'slick';
      return;
    case 'channel':
      floodTile(c, target);
      return;
    case 'use_well':
      u.hp = Math.min(u.maxHp, u.hp + balance.wellHeal + (u.wellBonus ?? 0));
      u.status = {};
      c.show({ type: 'splash', pos: { ...target } });
      c.emit(u.id, 'use_well');
      firePersonal(c, u, 'well_used');
      return;
    case 'passive':
      return;
  }
}
