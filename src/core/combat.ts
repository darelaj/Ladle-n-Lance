import { balance } from '../data/balance';
import { bondKey } from './bonds';
import type { BondAbility, BondRank } from './bonds';
import { choose, foeDamage, foePower, strikeFrom } from './ai';
import { Grid } from './grid';
import type { Pos } from './grid';
import type { Prop } from './objects';
import { critChance, doubles, hitChance, trueHit } from './odds';
import { firePersonal, takeBank } from './personal';
import { makeRng } from './rng';
import { SKILLS } from '../data/classes';
import { BASE_EFFECTS, checkEffect, rollNumbers, runEffect } from './skillfx';
import type { Effect } from './skillfx';
import { floodTile, igniteAt, pull, push, pushResult } from './terrain';
import { fail, OK } from './types';
import type { CombatEvent, Fx, Result, Side, StatusId, Unit } from './types';

const dist = (a: Pos, b: Pos) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const same = (a: Pos, b: Pos) => a.x === b.x && a.y === b.y;
const STATUS_NAME: Record<StatusId, string> = { poison: 'Poisoned', burn: 'On fire', dazed: 'Dazed' };
export type UnitPreview = {
  id: string;
  side: Side;
  from: Pos;
  movedTo: Pos | null;
  hpDelta: number;
  killed: boolean;
  voidFall: boolean;
  addedStatuses: StatusId[];
  notes: string[];
};

export type ActPreview = {
  hits: UnitPreview[];
  blasts: Pos[];
  splashes: Pos[];
};

/**
 * What ends the fight besides losing the party: all enemies down (`defeat`), the leader down, holding out `turns` party turns,
 * every living party member on an exit `tiles` (`escape`), or every civilian helped (`rescue`, `total` at the start).
 * Clearing every enemy wins under any goal.
 */
export type Goal = { kind: 'defeat' } | { kind: 'leader'; id: string } | { kind: 'survive'; turns: number } | { kind: 'escape'; tiles: Pos[] } | { kind: 'rescue'; total: number };

/** Without a `seed` every action lands and nothing crits. `waves` arrive at the start of that party turn. */
export type CombatMods = { wallSlamBonus?: number; koHeal?: number; seed?: number; goal?: Goal; waves?: { turn: number; units: Unit[] }[] };

/** `bond` is the part of the chance a friend beside the unit adds. `hit` and `crit` are true percents, `crit` null when this action cannot; `damage` is one hit that lands without a crit. */
export type Odds = { hit: number; crit: number | null; damage: number; double: boolean; effective: boolean; flank: boolean; guarded: boolean; bond: number };

export class Combat {
  /** All units, including defeated ones (hp 0) so results can be read afterwards. */
  readonly units: Unit[];
  readonly props: Prop[];
  readonly events: CombatEvent[] = [];
  /** Party turns each pair ended standing side by side, by `bondKey`. */
  readonly sideBySide: Record<string, number> = {};
  /** Scheduled map changes; the tiles flood when turnsLeft reaches 0. */
  readonly tides: { tiles: Pos[]; turnsLeft: number }[] = [];
  turn = 1;
  private fx: Fx[] = [];
  private readonly rng?: () => number;
  /** Where each unit moved from, while that move can still be taken back. */
  private readonly undoable = new Map<string, { from: Pos; acted: boolean; refund: boolean }>();
/** True while endPartyTurn runs (the enemy turn): again and quick fired then are banked. */
ending = false;
  readonly goal: Goal;
  /** Reinforcements not yet on the board; they join `units` at the start of their turn. */
  private pending: { turn: number; units: Unit[] }[];
  /** Tiles where reinforcements arrive next turn, so the party can see them coming. */
  incoming: Pos[] = [];

  constructor(readonly grid: Grid, units: Unit[], props: Prop[] = [], readonly mods: CombatMods = {}) {
    this.units = units.map((u) => ({ ...u, pos: { ...u.pos } }));
    this.props = props.map((p) => ({ ...p, pos: { ...p.pos } }));
    const seen: Pos[] = [];
    for (const o of [...this.units, ...this.props]) {
      if (!grid.passable(o.pos)) throw new Error(`${o.id} is on a void or out-of-bounds tile`);
      if (seen.some((p) => same(p, o.pos))) throw new Error(`${o.id} shares a tile`);
      seen.push(o.pos);
    }
    if (mods.seed !== undefined) this.rng = makeRng(mods.seed);
    this.goal = mods.goal ?? { kind: 'defeat' };
    this.pending = (mods.waves ?? []).map((w) => structuredClone(w));
    this.refreshIncoming();
  }

  /** Living units in turn order. */
  order(): Unit[] {
    return this.units.filter((u) => u.hp > 0);
  }

  /** Living enemies in the exact order they act during the enemy phase. */
  enemyOrder(): Unit[] {
    return this.order().filter((u) => u.side === 'enemy');
  }

  /** True when a Leader fight was won immediately while other enemies are still standing. */
  leaderSniped(): boolean {
    return this.goal.kind === 'leader' && this.outcome() === 'won' && this.enemyOrder().length > 0;
  }

  survivors(side: Side): string[] {
    return this.order().filter((u) => u.side === side).map((u) => u.id);
  }

  /** Hands over what has happened since the last call. */
  takeFx(): Fx[] {
    return this.fx.splice(0);
  }

  show(f: Fx) {
    this.fx.push(f);
  }

  /** The strongest bond `u` has with someone standing beside it, and what it adds; bonds never add up. */
  bondAt(u: Unit): { id: string; rank: BondRank; hit: number; avoid: number } | null {
    const best = (u.bonds ?? [])
      .filter((b) => this.friend(u, b.id))
      .sort((x, y) => balance.bonds.rank[y.rank] - balance.bonds.rank[x.rank])[0];
    return best ? { id: best.id, rank: best.rank, ...balance.bonds.bonus[best.rank] } : null;
  }

  /** Percent `a` needs to roll under to land on `d`, bonds included. */
  chance(accuracy: number, a: Unit, d: Unit): number {
    return hitChance(accuracy + (this.bondAt(a)?.hit ?? 0) - (this.bondAt(d)?.avoid ?? 0), a, d);
  }

  /** The unit with this id when it stands beside `u`. */
  private friend(u: Unit, id: string): Unit | undefined {
    return u.hp > 0 ? this.units.find((o) => o.id === id && o.hp > 0 && dist(o.pos, u.pos) === 1) : undefined;
  }

  /** The friend beside `u` who shares this Rank A ability with it, while it is not spent. */
  private partner(u: Unit, ability: BondAbility): Unit | undefined {
    const bond = u.bondUsed ? undefined : u.bonds?.find((b) => b.ability === ability);
    return bond && this.friend(u, bond.id);
  }

  /** Who this unit can trade places with now. */
  tradeWith(id: string): string | null {
    const u = this.partyUnit(id);
    const o = typeof u === 'string' ? undefined : this.partner(u, 'trade');
    if (typeof u === 'string' || !o) return null;
    const dreads = (x: Unit, p: Pos) => !!x.avoidsWater && this.grid.tiles[p.y][p.x].kind === 'water';
    return dreads(u, o.pos) || dreads(o, u.pos) ? null : o.id;
  }

  /** Trade Places: the pair swaps tiles, which costs neither of them anything. */
  tradePlaces(id: string): Result {
    const other = this.tradeWith(id);
    if (!other) return fail('nobody to trade places with');
    const [u, o] = [id, other].map((x) => this.units.find((y) => y.id === x)!);
    [u.pos, o.pos] = [o.pos, u.pos];
    u.bondUsed = o.bondUsed = true;
    this.undoable.clear();
    this.show({ type: 'note', id: u.id, pos: { ...u.pos }, text: 'Trade Places' });
    return OK;
  }

  /** One try by `a` on `d`: two dice for the hit, then one for a crit when it can have one. A miss is shown. */
  attempt(a: Unit, d: Unit, accuracy: number, critBase?: number): 'miss' | 'hit' | 'crit' {
    const rng = this.rng;
    if (!rng) return 'hit';
    const die = () => Math.floor(rng() * 100);
    if (die() + die() >= 2 * this.chance(accuracy, a, d)) {
      this.show({ type: 'note', id: d.id, pos: { ...d.pos }, text: 'Miss' });
      firePersonal(this, d, 'attack_missed');
      return 'miss';
    }
    if (critBase === undefined || die() >= critChance(critBase, a, d)) return 'hit';
    this.show({ type: 'note', id: d.id, pos: { ...d.pos }, text: 'Critical!' });
    return 'crit';
  }

  /** The numbers to show before acting on a foe; null when the action is not allowed or never rolls. */
  odds(unitId: string, action: string, target: Pos): Odds | null {
    const u = this.partyUnit(unitId);
    if (typeof u === 'string' || u.acted || this.checkAct(u, action, target)) return null;
    const v = this.at(target);
    const e = this.effectFor(u, action);
    const n = e && v && v.side !== u.side ? rollNumbers(this, u, e, v) : null;
    if (!n) return null;
    return {
      hit: Math.round(trueHit(this.chance(n.accuracy, u, v!)) * 10000) / 100,
      crit: n.critBase === undefined ? null : critChance(n.critBase, u, v!),
      damage: n.damage,
      double: e!.kind === 'attack' && doubles(u, v!),
      effective: !!n.effective,
      flank: !!n.flank,
      guarded: !!n.guarded,
      bond: this.bondAt(u)?.hit ?? 0,
    };
  }

  /** Put a status on a unit, shortened by its resist. */
  afflict(u: Unit, status: StatusId) {
    if (u.hp <= 0) return;
    if (u.side === 'party') this.emit(u.id, 'suffer_status');
    const turns = balance.status[status].turns - (u.resist ?? 0) - (u.guardUp ?? 0);
    if (turns <= 0 || u.immune?.includes(status)) return this.show({ type: 'note', id: u.id, pos: { ...u.pos }, text: 'Resisted' });
    u.status = { ...u.status, [status]: turns };
    this.show({ type: 'note', id: u.id, pos: { ...u.pos }, text: STATUS_NAME[status] });
    if (u.side === 'party') firePersonal(this, u, 'suffer_status');
  }

  /** Tiles that will flood at the end of the next turn. */
  get warnings(): Pos[] {
    return this.tides.filter((t) => t.turnsLeft === 1).flatMap((t) => t.tiles);
  }

  /** In bounds, not void, and no living unit or prop on it. */
  isFree(p: Pos): boolean {
    return this.grid.passable(p) && !this.at(p) && !this.downedAt(p) && !this.props.some((o) => same(o.pos, p));
  }

  outcome(): 'ongoing' | 'won' | 'lost' {
    if (this.goalMet()) return 'won';
    if (!this.order().some((u) => u.side === 'party')) return 'lost';
    return 'ongoing';
  }

  /** Clearing every enemy wins under any goal, as long as no reinforcement is still coming. */
  private goalMet(): boolean {
    const noEnemies = !this.order().some((u) => u.side === 'enemy') && this.pending.length === 0;
    const goal = this.goal;
    if (goal.kind === 'leader') {
      const leader = this.units.find((u) => u.id === goal.id);
      return !leader || leader.hp <= 0 || noEnemies;
    }
    if (goal.kind === 'survive') return noEnemies || (this.turn > goal.turns && this.order().some((u) => u.side === 'party'));
    if (goal.kind === 'escape') {
      const living = this.order().filter((u) => u.side === 'party');
      return noEnemies || (living.length > 0 && living.every((u) => goal.tiles.some((t) => same(t, u.pos))));
    }
    if (goal.kind === 'rescue') return noEnemies || !this.props.some((o) => o.kind === 'civilian');
    return noEnemies;
  }

  /** The party can still be rearranged: nobody has done anything yet. */
  canDeploy(): boolean {
    return this.turn === 1 && this.units.every((u) => !u.moved && !u.again && (!u.acted || !!u.status?.dazed));
  }

  /** Where the party may start: open ground close to the map's party spawns (allies' tiles included). */
  deployZone(): Pos[] {
    const out: Pos[] = [];
    for (let y = 0; y < this.grid.height; y++) {
      for (let x = 0; x < this.grid.width; x++) {
        const p = { x, y };
        const near = this.grid.spawns.party.some((s) => dist(s, p) <= balance.deployRange);
        if (near && (this.isFree(p) || this.at(p)?.side === 'party')) out.push(p);
      }
    }
    return out;
  }

  /** Place a unit before the fight; an ally already there takes its old tile. */
  deploy(id: string, to: Pos): Result {
    const u = this.partyUnit(id);
    if (typeof u === 'string') return fail(u);
    if (!this.canDeploy()) return fail('the fight has begun');
    if (!this.deployZone().some((p) => same(p, to))) return fail('outside the starting area');
    const ally = this.at(to);
    if (ally) ally.pos = { ...u.pos };
    u.pos = { ...to };
    return OK;
  }

  move(id: string, to: Pos): Result {
    const u = this.partyUnit(id);
    if (typeof u === 'string') return fail(u);
    if (u.moved) return fail('already moved this turn');
    if (!this.moveTargets(id).some((p) => same(p, to))) {
      return fail('tile not reachable');
    }
    const refund = !!u.banked?.quick;
    this.undoable.set(id, { from: { ...u.pos }, acted: u.acted, refund });
    u.pos = { ...to };
    u.moved = true;
    if (refund && takeBank(u, 'quick')) u.moved = false;
    if (u.injuries?.includes('leg')) u.acted = true;
    return OK;
  }

  /** A move can be taken back until anyone acts, the turn ends, or something takes the starting tile. */
  canUndo(id: string): boolean {
    const last = this.undoable.get(id);
    return !!last && typeof this.partyUnit(id) !== 'string' && this.isFree(last.from);
  }

  undoMove(id: string): Result {
    if (!this.canUndo(id)) return fail('that move cannot be undone');
    const u = this.partyUnit(id) as Unit;
    const last = this.undoable.get(id)!;
    u.pos = last.from;
    u.moved = false;
    u.acted = last.acted;
    if (last.refund) u.banked = { ...u.banked, quick: true };
    this.undoable.delete(id);
    return OK;
  }

  act(id: string, action: string, target: Pos): Result {
    const u = this.partyUnit(id);
    if (typeof u === 'string') return fail(u);
    if (u.acted) return fail(u.status?.dazed ? 'dazed' : 'already acted this turn');
    const err = this.checkAct(u, action, target);
    if (err) return fail(err);
    this.undoable.clear();
    let free = false;
    const enemyAliveBefore = this.units.filter((x) => x.side === 'enemy' && x.hp > 0).length;
    if (action === 'help') {
      const civ = this.civilianAt(target);
      if (civ) {
        this.props.splice(this.props.indexOf(civ), 1);
        this.show({ type: 'note', id: u.id, pos: { ...target }, text: 'Rescued' });
      } else {
        const fallen = this.downedAt(target)!;
        free = !!u.bonds?.some((b) => b.id === fallen.id && b.ability === 'feet');
        this.revive(fallen, (u.aid ?? 0) + (free ? balance.bonds.feetAid : 0), u.triage);
        if (free) this.show({ type: 'note', id: u.id, pos: { ...u.pos }, text: 'On Your Feet' });
        firePersonal(this, u, 'ally_helped');
      }
    } else {
      const effect = this.effectFor(u, action)!;
      const firstAttack = !u.attacked;
      if (effect.kind === 'attack') u.attacked = true;
      if (action === 'throw') u.threwThisTurn = true;
      runEffect(this, u, effect, target);
      if (effect.kind === 'attack') delete u.hitHarder;
      // Hit and Run: the first attack of the turn gives back the Move
      if (effect.kind === 'attack' && firstAttack && u.hitAndRun && u.moved) u.moved = false;
    }
    const kills = enemyAliveBefore - this.units.filter((x) => x.side === 'enemy' && x.hp > 0).length;
    if (kills > 0 && this.mods.koHeal && u.hp > 0 && u.hp < u.maxHp) {
      const gain = Math.min(u.maxHp - u.hp, this.mods.koHeal * kills);
      u.hp += gain;
      if (gain > 0) this.show({ type: 'note', id: u.id, pos: { ...u.pos }, text: `+${gain} HP` });
    }
    for (let i = 0; i < kills; i++) this.emit(u.id, 'takedown');
    if (SKILLS[action]) this.emit(u.id, 'skill_used', action);
    const refunded = !!u.throwBack;
    delete u.throwBack;
    if (kills > 0 && u.rule === 'encore' && !u.again) {
      u.again = true;
      this.show({ type: 'note', id: u.id, pos: { ...u.pos }, text: 'Again!' });
    } else if (!free && !refunded && !takeBank(u, 'again')) u.acted = true;
    if (u.injuries?.includes('leg')) u.moved = true;
    // after the lines above, so a skill that gives the action or Move back is not overwritten
    if (kills > 0) firePersonal(this, u, 'takedown');
    if (kills > 0) {
      const felled = (u.felled ?? 0) + kills;
      u.felled = felled;
      if (felled >= 2 && felled - kills < 2) firePersonal(this, u, 'double_takedown');
      const friend = this.partner(u, 'after');
      if (friend?.moved && !friend.injuries?.includes('leg')) {
        friend.moved = false;
        delete friend.moveCap;
        u.bondUsed = friend.bondUsed = true;
        this.show({ type: 'note', id: friend.id, pos: { ...friend.pos }, text: 'After You' });
      }
    }
    return OK;
  }

  emit(unitId: string, event: string, skillId?: string) {
    this.events.push({ unitId, event, skillId });
  }

  /** Tiles this unit can still walk to this turn (for highlighting). */
  moveTargets(id: string): Pos[] {
    const u = this.partyUnit(id);
    if (typeof u === 'string' || u.moved) return [];
    let range = (u.move ?? balance.moveRange) + (u.attacked ? 0 : (u.restless ?? 0)) + (u.wetStep && this.wetFeet(u.pos) ? 1 : 0) + (u.extraMove ?? 0);
    if (u.moveCap !== undefined) range = Math.min(range, u.moveCap);
    const open = this.grid.reachable(u.pos, range, this.blockers(u));
    return u.avoidsWater ? open.filter((p) => this.grid.tiles[p.y][p.x].kind !== 'water') : open;
  }

  /** Tiles `act` would accept for this unit and action (for highlighting). */
  actTargets(id: string, action: string): Pos[] {
    const u = this.partyUnit(id);
    if (typeof u === 'string' || u.acted) return [];
    const out: Pos[] = [];
    for (let y = 0; y < this.grid.height; y++) {
      for (let x = 0; x < this.grid.width; x++) {
        if (!this.checkAct(u, action, { x, y })) out.push({ x, y });
      }
    }
    return out;
  }

  /** Why this action has nothing to be used on right now, in a few words; null when it has a target. */
  whyNot(id: string, action: string): string | null {
    const u = this.partyUnit(id);
    if (typeof u === 'string') return u;
    if (u.acted) return u.status?.dazed ? 'dazed' : 'already acted';
    if (this.actTargets(id, action).length) return null;
    if (action === 'help') {
      if (this.units.some((x) => x.downed)) return 'not beside a downed ally';
      return this.props.some((o) => o.kind === 'civilian') ? 'not beside a civilian' : 'nobody is down';
    }
    // a reason shared by every tile is the real one (no prop, broken arm); mixed ones only mean nothing is in reach
    const reasons = new Set(this.grid.tiles.flatMap((row, y) => row.map((_, x) => this.checkAct(u, action, { x, y }))));
    return reasons.size === 1 ? [...reasons][0] : 'nothing in range';
  }

  /** Dry-run an action on a cloned board to preview exact damage, slides, chain reactions and statuses without mutating live state. */
  previewAct(unitId: string, action: string, target: Pos): ActPreview | null {
    const actor = this.partyUnit(unitId);
    if (typeof actor === 'string' || actor.acted || this.checkAct(actor, action, target)) return null;
    const sim = this.clone();
    const res = sim.act(unitId, action, target);
    if (!res.ok) return null;
    const fx = sim.takeFx();
    const dedup = (list: Pos[]) => {
      const seen = new Set<string>();
      return list.filter((p) => {
        const k = `${p.x},${p.y}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    };
    const blasts = dedup(fx.filter((f): f is Extract<Fx, { type: 'blast' }> => f.type === 'blast').map((f) => f.pos));
    const splashes = dedup(fx.filter((f): f is Extract<Fx, { type: 'splash' }> => f.type === 'splash').map((f) => f.pos));
    const hits: UnitPreview[] = [];
    for (const before of this.units) {
      const after = sim.units.find((u) => u.id === before.id)!;
      if (before.hp <= 0 && after.hp <= 0) continue; // down and staying down
      const hpDelta = after.hp - before.hp;
      const moved = after.pos.x !== before.pos.x || after.pos.y !== before.pos.y;
      const notes = fx.filter((f): f is Extract<Fx, { type: 'note' }> => f.type === 'note' && f.id === before.id).map((f) => f.text);
      const beforeSt = new Set(Object.keys(before.status ?? {}));
      const addedStatuses = (Object.keys(after.status ?? {}) as StatusId[]).filter((s) => !beforeSt.has(s));
      const killed = after.hp <= 0;
      const voidFall = notes.includes('Void!');
      if (hpDelta !== 0 || moved || addedStatuses.length > 0 || notes.length > 0 || killed) {
        hits.push({
          id: before.id,
          side: before.side,
          from: { ...before.pos },
          movedTo: moved ? { ...after.pos } : null,
          hpDelta,
          killed,
          voidFall,
          addedStatuses,
          notes,
        });
      }
    }
    return { hits, blasts, splashes };
  }

  /** Tiles this enemy could strike after moving, as the board stands; none while it cannot strike at all. */
  reachOf(enemyId: string): Pos[] {
    const e = this.order().find((u) => u.id === enemyId && u.side === 'enemy');
    if (!e || e.prone || e.status?.dazed) return [];
    const stands = [e.pos, ...this.grid.reachable(e.pos, e.move ?? balance.enemyMoveRange, this.blockers(e))];
    const out = new Map<string, Pos>();
    for (const from of stands) {
      for (const d of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]) {
        for (let i = 1; i <= (e.range ?? 1); i++) {
          const p = { x: from.x + d.x * i, y: from.y + d.y * i };
          // walls and props stop a throw (see `aims`)
          if (!this.grid.inBounds(p) || this.grid.tiles[p.y][p.x].kind === 'wall' || this.props.some((o) => same(o.pos, p))) break;
          if (this.grid.passable(p)) out.set(`${p.x},${p.y}`, p);
        }
      }
    }
    return [...out.values()];
  }

  /** Every tile some enemy could strike next turn. */
  danger(): Pos[] {
    const out = new Map<string, Pos>();
    for (const e of this.order()) {
      if (e.side === 'enemy') for (const p of this.reachOf(e.id)) out.set(`${p.x},${p.y}`, p);
    }
    return [...out.values()];
  }

  /** What the enemy's blow on a party unit would be, or null when it cannot strike it. `push` is where a Shover's hit would leave the victim. */
  foeOdds(enemyId: string, partyId: string): { hit: number; damage: number; double: boolean; push: Pos | null } | null {
    const e = this.order().find((u) => u.id === enemyId && u.side === 'enemy');
    const v = this.order().find((u) => u.id === partyId && u.side === 'party');
    const stand = e && v && strikeFrom(this, e, v);
    if (!e || !v || !stand) return null;
    const damage = Math.max(0, foeDamage(this, e, stand, v) - (v.braced ? balance.personal.brace : 0));
    const dir = { x: Math.sign(v.pos.x - stand.x), y: Math.sign(v.pos.y - stand.y) };
    return {
      hit: Math.round(trueHit(this.chance(balance.hit.enemy, e, v)) * 10000) / 100,
      damage,
      double: doubles(e, v),
      push: e.role === 'shover' && damage < v.hp ? pushResult(this, v.id, dir, balance.shoverPush, true).to : null,
    };
  }

  /**
   * A copy to try things out on. Built empty and then filled, because a fight in progress
   * may have a living unit on the tile where another fell, which the constructor rejects.
   */
  private clone(): Combat {
    const sim = new Combat(new Grid(structuredClone(this.grid.tiles), structuredClone(this.grid.spawns)), [], [], { ...this.mods, seed: undefined });
    sim.units.push(...structuredClone(this.units));
    sim.props.push(...structuredClone(this.props));
    sim.tides.push(...structuredClone(this.tides));
    sim.turn = this.turn;
    sim.pending = structuredClone(this.pending);
    sim.incoming = structuredClone(this.incoming);
    return sim;
  }

  /** Lets each enemy choose and act from the board as it then stands, then starts the next party turn. */
  endPartyTurn(): void {
    if (this.outcome() !== 'ongoing') return;
    this.undoable.clear();
    // banked in the last enemy turn: this party turn is the one they were kept for, so they expire with it
    for (const u of this.units) delete u.banked;
    this.ending = true;
    const party = this.order().filter((u) => u.side === 'party');
    for (const u of party) {
      if (this.grid.tiles[u.pos.y][u.pos.x].kind === 'dirty') this.emit(u.id, 'turn_on_dirty');
      if (party.some((o) => o !== u && dist(u.pos, o.pos) === 1)) this.emit(u.id, 'end_turn_beside_ally');
    }
    party.forEach((u, i) => {
      for (const o of party.slice(i + 1)) {
        if (dist(u.pos, o.pos) === 1) this.sideBySide[bondKey(u.id, o.id)] = (this.sideBySide[bondKey(u.id, o.id)] ?? 0) + 1;
      }
    });
    for (const u of party) {
      if (this.wetFeet(u.pos)) firePersonal(this, u, 'end_in_water');
      if (!party.some((o) => o !== u && dist(u.pos, o.pos) === 1)) firePersonal(this, u, 'end_alone');
      if (this.units.some((o) => o.side === 'enemy' && o.hp > 0 && dist(u.pos, o.pos) === 1)) firePersonal(this, u, 'end_beside_foe');
      if (u.hp === u.maxHp) firePersonal(this, u, 'at_full_hp');
    }
    const rested = party.filter((u) => u.regen && !u.moved);
    // Before anything can down someone new, so they still get two full turns.
    for (const u of this.units) if (u.downed && --u.downed === 0) delete u.downed;
    // undertow: foes beside water are pulled one tile toward it before they act
    if (party.some((u) => u.undertow && u.hp > 0)) {
      for (const e of this.units.filter((x) => x.side === 'enemy' && x.hp > 0)) {
        const shore = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: e.pos.x + dx, y: e.pos.y + dy })).find((p) => this.grid.tiles[p.y]?.[p.x]?.kind === 'water');
        if (shore) pull(this, e.id, shore, balance.nodes.undertow);
      }
    }
    const dazedEnemies = new Set(this.order().filter((u) => u.side === 'enemy' && u.status?.dazed).map((u) => u.id));
    this.tickStatuses();
    const targeted = new Map<string, number>();
    for (const e of this.enemyOrder()) {
      if (this.outcome() !== 'ongoing') break;
      // a reflected throw or a blast may have felled it before its step
      if (e.hp > 0) this.enemyStep(e, dazedEnemies.has(e.id), targeted);
    }
    this.tickTides();
    // a party member knocked down by a push gets up when its next turn starts, so it has no lasting cost
    this.units.forEach((u) => {
      u.moved = u.again = u.braced = u.attacked = false;
      delete u.moveCap;
      if (u.fired === 'turn') delete u.fired;
      delete u.guardUp;
      delete u.extraMove;
      delete u.threwThisTurn;
      delete u.throwBack;
      u.acted = !!u.status?.dazed;
      if (u.side === 'party') delete u.prone;
    });
    this.ending = false;
    this.turn++;
    for (const u of rested) {
      const gain = Math.min(u.maxHp - u.hp, u.regen!);
      if (u.hp <= 0 || gain <= 0) continue;
      u.hp += gain;
      this.show({ type: 'note', id: u.id, pos: { ...u.pos }, text: `+${gain} HP` });
    }
    for (const u of this.units) if (u.side === 'party') firePersonal(this, u, 'turn_start');
    this.arrive();
  }

  /** Reinforcements due this turn join the fight; the tiles for next turn's are marked. */
  private arrive() {
    const due = this.pending.filter((w) => w.turn <= this.turn);
    this.pending = this.pending.filter((w) => w.turn > this.turn);
    for (const w of due) {
      for (const unit of w.units) {
        const at = this.arrivalTile([]);
        if (at) this.units.push({ ...unit, pos: { ...at } });
      }
    }
    this.refreshIncoming();
  }

  /** The tiles the reinforcements for next turn will take, as things stand now. */
  private refreshIncoming() {
    const taken: Pos[] = [];
    for (const w of this.pending.filter((x) => x.turn === this.turn + 1)) {
      for (let i = 0; i < w.units.length; i++) {
        const at = this.arrivalTile(taken);
        if (at) taken.push(at);
      }
    }
    this.incoming = taken;
  }

  /** An enemy spawn still free, else the free tile nearest the first one; `taken` tiles do not count. */
  private arrivalTile(taken: Pos[]): Pos | null {
    const free = (p: Pos) => this.isFree(p) && !taken.some((t) => same(t, p));
    const spawn = this.grid.spawns.enemy.find(free);
    if (spawn) return spawn;
    const origin = this.grid.spawns.enemy[0];
    let best: Pos | null = null;
    for (let y = 0; y < this.grid.height; y++) {
      for (let x = 0; x < this.grid.width; x++) {
        const p = { x, y };
        if (free(p) && (!best || dist(origin, p) < dist(origin, best))) best = p;
      }
    }
    return best;
  }

  private partyUnit(id: string): Unit | string {
    if (this.outcome() !== 'ongoing') return 'combat is over';
    const u = this.order().find((x) => x.id === id);
    if (!u) return 'no such living unit';
    if (u.side !== 'party') return 'not a party unit';
    return u;
  }

  at(p: Pos): Unit | undefined {
    return this.order().find((u) => same(u.pos, p));
  }

  downedAt(p: Pos): Unit | undefined {
    return this.units.find((u) => u.downed && same(u.pos, p));
  }

  private civilianAt(p: Pos): Prop | undefined {
    return this.props.find((o) => o.kind === 'civilian' && same(o.pos, p));
  }

  /** Back on their feet, but too shaken to do anything until the next turn. */
  private revive(u: Unit, aid = 0, heal = 0) {
    delete u.downed;
    delete u.status;
    u.prone = false;
    u.hp = Math.min(u.maxHp, Math.ceil(u.maxHp * Math.min(1, balance.downed.helpHp + aid)) + heal);
    u.moved = u.acted = true;
    this.show({ type: 'note', id: u.id, pos: { ...u.pos }, text: 'Back up' });
  }

  damage(u: Unit, dmg: number) {
    const shield = u.shield ?? 0;
    if (dmg > 0) delete u.shield;
    const cut = (u.braced ? balance.personal.brace : 0) + shield;
    const amount = Math.min(u.hp, cut ? Math.max(0, dmg - cut) : dmg);
    if (amount <= 0) return;
    u.hp -= amount;
    // a rescue: the first downed ally of a fight, while a living Second Chance holder is on the field, stands up
    const saver = u.hp <= 0 && u.side === 'party' && !u.fragile ? this.units.find((o) => o !== u && o.side === 'party' && o.rescue && !o.rescued && o.hp > 0) : undefined;
    if (saver) {
      saver.rescued = true;
      u.hp = balance.nodes.rescueHp;
    } else if (u.hp <= 0 && u.side === 'party' && !u.fragile) u.downed = balance.downed.turns;
    this.show({ type: 'hit', id: u.id, pos: { ...u.pos }, amount });
    if (u.hp > 0) {
      firePersonal(this, u, 'first_hit');
      if (u.hp * 2 <= u.maxHp) firePersonal(this, u, 'below_half');
      if (u.hp * 4 <= u.maxHp) firePersonal(this, u, 'below_quarter');
      if (u.side === 'party') for (const o of this.units) if (o !== u && o.side === 'party' && o.hp > 0 && dist(o.pos, u.pos) === 1) firePersonal(this, o, 'ally_hit');
    } else if (u.downed) {
      for (const o of this.order()) if (o.side === 'party') firePersonal(this, o, 'ally_downed');
    }
  }

  /** In water or next to it. */
  private wetFeet(p: Pos): boolean {
    return [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => this.grid.tiles[p.y + y]?.[p.x + x]?.kind === 'water');
  }

  /** Poison and fire bite at the end of the party's turn; water puts fire out. */
  private tickStatuses() {
    for (const u of this.order()) {
      for (const id of Object.keys(u.status ?? {}) as StatusId[]) {
        if (id === 'burn' && this.grid.tiles[u.pos.y][u.pos.x].kind === 'water') {
          delete u.status![id];
          continue;
        }
        // Iron Gut: one HP back each turn, so poison alone does no net damage
        if (id === 'poison' && u.poisonHeal && u.hp < u.maxHp) {
          u.hp += 1;
          this.show({ type: 'note', id: u.id, pos: { ...u.pos }, text: '+1 HP' });
        }
        this.damage(u, balance.status[id].damage);
        if (--u.status![id]! <= 0) delete u.status![id];
      }
    }
  }

  private effectFor(u: Unit, action: string): Effect | undefined {
    return BASE_EFFECTS[action] ?? (u.skills?.includes(action) ? SKILLS[action]?.effect : undefined);
  }

  /** Returns why the action is not allowed, or null when it is. */
  private checkAct(u: Unit, action: string, target: Pos): string | null {
    if (action === 'help') {
      if (!this.downedAt(target) && !this.civilianAt(target)) return 'no downed ally there';
      return dist(u.pos, target) === 1 ? null : 'too far';
    }
    if (u.injuries?.includes('arm') && ['push', 'pull', 'throw'].includes(action)) return 'broken arm';
    const e = this.effectFor(u, action);
    return e ? checkEffect(this, u, e, target) : `unknown action ${action}`;
  }

  /** Tiles nobody can walk onto or through: bodies, standing or downed, and props. */
  blockers(except: Unit): Pos[] {
    return [...this.units.filter((o) => o !== except && (o.hp > 0 || o.downed)).map((o) => o.pos), ...this.props.map((p) => p.pos)];
  }

  private tickTides() {
    for (const t of [...this.tides]) {
      if (--t.turnsLeft > 0) continue;
      t.tiles.forEach((p) => floodTile(this, p));
      this.tides.splice(this.tides.indexOf(t), 1);
    }
  }

  private enemyStep(e: Unit, dazed = false, targeted?: Map<string, number>) {
    e.walked = false;
    if (e.prone) {
      e.prone = false; // spends the turn getting up
      return;
    }
    const { stand, victim } = choose(this, e, targeted);
    if (!same(stand, e.pos)) {
      e.walked = true;
      this.show({ type: 'move', id: e.id, path: [{ ...e.pos }, ...this.grid.path(e.pos, stand, this.blockers(e))] });
      e.pos = { ...stand };
      for (const p of this.units) if (p.side === 'party' && p.hp > 0 && dist(p.pos, e.pos) === 1) firePersonal(this, p, 'foe_moves_beside');
    }
    if (dazed || !victim) return;
    if (targeted) targeted.set(victim.id, (targeted.get(victim.id) ?? 0) + 1);
    this.show({ type: 'attack', id: e.id, from: { ...e.pos }, to: { ...victim.pos } });
    if (e.range) return this.shoot(e, victim);
    this.strike(e, victim);
  }

  /** Returns whether any of its blows landed. */
  private strike(e: Unit, victim: Unit): boolean {
    const swings = doubles(e, victim) ? 2 : 1;
    let landed = false;
    for (let i = 0; i < swings && victim.hp > 0 && e.hp > 0; i++) {
      const res = this.attempt(e, victim, balance.hit.enemy, 0);
      if (res === 'miss') continue;
      landed = true;
      this.damage(victim, foeDamage(this, e, e.pos, victim) * (res === 'crit' ? balance.hit.critMult : 1));
      if (e.maims && victim.side === 'party' && victim.hp <= 0) this.emit(victim.id, 'maimed');
      if (e.inflicts && victim.side === 'party') this.afflict(victim, e.inflicts);
      if (e.inflicts === 'burn') igniteAt(this, victim.pos);
    }
    // a Shover's blow that lands also pushes its victim away from it, off the same rules as a push
    if (landed && e.role === 'shover' && victim.hp > 0 && e.hp > 0) {
      push(this, victim.id, { x: Math.sign(victim.pos.x - e.pos.x), y: Math.sign(victim.pos.y - e.pos.y) }, balance.shoverPush, true);
    }
    return landed;
  }

  /** `aims` already saw a clear line; a reflecting unit sends the throw back. */
  private shoot(e: Unit, hit: Unit) {
    this.show({ type: 'shot', from: { ...e.pos }, to: { ...hit.pos } });
    if (!hit.reflect) {
      if (this.strike(e, hit)) firePersonal(this, hit, 'struck_by_throw');
      return;
    }
    this.show({ type: 'note', id: hit.id, pos: { ...hit.pos }, text: 'Reflected' });
    this.show({ type: 'shot', from: { ...hit.pos }, to: { ...e.pos } });
    this.damage(e, Math.max(1, foePower(e)));
  }
}

export function createCombat(grid: Grid, units: Unit[], props: Prop[] = [], mods: CombatMods = {}): Combat {
  return new Combat(grid, units, props, mods);
}
