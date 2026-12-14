import { balance } from '../data/balance';
import { Grid } from './grid';
import type { Pos } from './grid';
import type { Prop } from './objects';
import { critChance, doubles, hitChance, trueHit } from './odds';
import { makeRng } from './rng';
import { SKILLS } from '../data/classes';
import { BASE_EFFECTS, checkEffect, heightMod, rollNumbers, runEffect } from './skillfx';
import type { Effect } from './skillfx';
import { floodTile, igniteAt } from './terrain';
import { fail, OK } from './types';
import type { CombatEvent, Fx, Intent, Result, Side, StatusId, Unit } from './types';

const dist = (a: Pos, b: Pos) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const same = (a: Pos, b: Pos) => a.x === b.x && a.y === b.y;
/** What an enemy's own attack starts from, before height, frailty and the victim's guard. */
const foePower = (e: Unit) => e.str ?? balance.attackDamage + (e.damage ?? 0);
const STATUS_NAME: Record<StatusId, string> = { poison: 'Poisoned', burn: 'On fire', dazed: 'Dazed' };
/** Is `a` lexicographically smaller than `b`? */
const better = (a: number[], b: number[]) => {
  const i = a.findIndex((v, n) => v !== b[n]);
  return i >= 0 && a[i] < b[i];
};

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

/** Damage one enemy will do to one party member on its coming turn; `pos` is where the victim stands. */
export type Threat = { unitId: string; victimId: string; pos: Pos; amount: number };

export type ActPreview = {
  hits: UnitPreview[];
  blasts: Pos[];
  splashes: Pos[];
};

/** Without a `seed` every action lands and nothing crits. */
export type CombatMods = { wallSlamBonus?: number; koHeal?: number; seed?: number };

/** `hit` and `crit` are true percents, `crit` null when this action cannot; `damage` is one hit that lands without a crit. */
export type Odds = { hit: number; crit: number | null; damage: number; double: boolean };

export class Combat {
  /** All units, including defeated ones (hp 0) so results can be read afterwards. */
  readonly units: Unit[];
  readonly props: Prop[];
  readonly events: CombatEvent[] = [];
  /** Scheduled map changes; the tiles flood when turnsLeft reaches 0. */
  readonly tides: { tiles: Pos[]; turnsLeft: number }[] = [];
  turn = 1;
  private plan: Intent[] = [];
  private fx: Fx[] = [];
  /** The enemy now taking its step, so damage it causes in any way is put down to it. */
  private attacker: string | null = null;
  private struck: Threat[] = [];
  private readonly rng?: () => number;
  /** Where each unit moved from, while that move can still be taken back. */
  private readonly undoable = new Map<string, { from: Pos; acted: boolean }>();

  constructor(readonly grid: Grid, units: Unit[], props: Prop[] = [], readonly mods: CombatMods = {}) {
    this.units = units.map((u) => ({ ...u, pos: { ...u.pos } }));
    this.props = props.map((p) => ({ ...p, pos: { ...p.pos } }));
    const seen: Pos[] = [];
    for (const o of [...this.units, ...this.props]) {
      if (!grid.passable(o.pos)) throw new Error(`${o.id} is on a void or out-of-bounds tile`);
      if (seen.some((p) => same(p, o.pos))) throw new Error(`${o.id} shares a tile`);
      seen.push(o.pos);
    }
    this.plan = this.makePlan();
    if (mods.seed !== undefined) this.rng = makeRng(mods.seed);
  }

  /** Living units in turn order. */
  order(): Unit[] {
    return this.units.filter((u) => u.hp > 0);
  }

  survivors(side: Side): string[] {
    return this.order().filter((u) => u.side === side).map((u) => u.id);
  }

  /** What the enemies will do after the party ends its turn. */
  get intents(): Intent[] {
    return this.plan.map((i) => ({ ...i, target: { ...i.target } }));
  }

  /** Hands over what has happened since the last call. */
  takeFx(): Fx[] {
    return this.fx.splice(0);
  }

  show(f: Fx) {
    this.fx.push(f);
  }

  /** One try by `a` on `d`: two dice for the hit, then one for a crit when it can have one. A miss is shown. */
  attempt(a: Unit, d: Unit, accuracy: number, critBase?: number): 'miss' | 'hit' | 'crit' {
    const rng = this.rng;
    if (!rng) return 'hit';
    const die = () => Math.floor(rng() * 100);
    if (die() + die() >= 2 * hitChance(accuracy, a, d)) {
      this.show({ type: 'note', id: d.id, pos: { ...d.pos }, text: 'Miss' });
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
      hit: Math.round(trueHit(hitChance(n.accuracy, u, v!)) * 10000) / 100,
      crit: n.critBase === undefined ? null : critChance(n.critBase, u, v!),
      damage: n.damage,
      double: e!.kind === 'attack' && doubles(u, v!),
    };
  }

  /** Put a status on a unit, shortened by its resist. */
  afflict(u: Unit, status: StatusId) {
    if (u.hp <= 0) return;
    if (u.side === 'party') this.emit(u.id, 'suffer_status');
    const turns = balance.status[status].turns - (u.resist ?? 0);
    if (turns <= 0 || u.immune?.includes(status)) return this.show({ type: 'note', id: u.id, pos: { ...u.pos }, text: 'Resisted' });
    u.status = { ...u.status, [status]: turns };
    this.show({ type: 'note', id: u.id, pos: { ...u.pos }, text: STATUS_NAME[status] });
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
    if (!this.order().some((u) => u.side === 'enemy')) return 'won';
    if (!this.order().some((u) => u.side === 'party')) return 'lost';
    return 'ongoing';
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
    this.plan = this.makePlan();
    return OK;
  }

  move(id: string, to: Pos): Result {
    const u = this.partyUnit(id);
    if (typeof u === 'string') return fail(u);
    if (u.moved) return fail('already moved this turn');
    if (!this.moveTargets(id).some((p) => same(p, to))) {
      return fail('tile not reachable');
    }
    this.undoable.set(id, { from: { ...u.pos }, acted: u.acted });
    u.pos = { ...to };
    u.moved = true;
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
    const enemyAliveBefore = this.units.filter((x) => x.side === 'enemy' && x.hp > 0).length;
    if (action === 'help') this.revive(this.downedAt(target)!, u.aid);
    else runEffect(this, u, this.effectFor(u, action)!, target);
    const kills = enemyAliveBefore - this.units.filter((x) => x.side === 'enemy' && x.hp > 0).length;
    if (kills > 0 && this.mods.koHeal && u.hp > 0 && u.hp < u.maxHp) {
      const gain = Math.min(u.maxHp - u.hp, this.mods.koHeal * kills);
      u.hp += gain;
      if (gain > 0) this.show({ type: 'note', id: u.id, pos: { ...u.pos }, text: `+${gain} HP` });
    }
    for (let i = 0; i < kills; i++) this.emit(u.id, 'takedown');
    if (SKILLS[action]) this.emit(u.id, 'skill_used', action);
    if (kills > 0 && u.rule === 'encore' && !u.again) {
      u.again = true;
      this.show({ type: 'note', id: u.id, pos: { ...u.pos }, text: 'Again!' });
    } else u.acted = true;
    if (u.injuries?.includes('leg')) u.moved = true;
    return OK;
  }

  emit(unitId: string, event: string, skillId?: string) {
    this.events.push({ unitId, event, skillId });
  }

  /** Tiles this unit can still walk to this turn (for highlighting). */
  moveTargets(id: string): Pos[] {
    const u = this.partyUnit(id);
    if (typeof u === 'string' || u.moved) return [];
    const open = this.grid.reachable(u.pos, u.move ?? balance.moveRange, this.blockers(u));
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
    if (action === 'help') return this.units.some((x) => x.downed) ? 'not beside a downed ally' : 'nobody is down';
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
      if (before.hp <= 0) continue;
      const after = sim.units.find((u) => u.id === before.id)!;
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

  /** What would hit the party if its turn ended now. The board is left as it is. */
  threats(): Threat[] {
    const sim = this.clone();
    sim.endPartyTurn();
    return sim.struck;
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
          // walls and props stop a throw (see `shoot`)
          if (!this.grid.inBounds(p) || this.grid.tiles[p.y][p.x].kind === 'wall' || this.props.some((o) => same(o.pos, p))) break;
          if (this.grid.passable(p)) out.set(`${p.x},${p.y}`, p);
        }
      }
    }
    return [...out.values()];
  }

  /**
   * A copy to try things out on, holding the same enemy plan. Built empty and then filled, because a fight in progress
   * may have a living unit on the tile where another fell, which the constructor rejects.
   */
  private clone(): Combat {
    const sim = new Combat(new Grid(structuredClone(this.grid.tiles), structuredClone(this.grid.spawns)), [], [], { ...this.mods, seed: undefined });
    sim.units.push(...structuredClone(this.units));
    sim.props.push(...structuredClone(this.props));
    sim.tides.push(...structuredClone(this.tides));
    sim.plan = structuredClone(this.plan);
    sim.turn = this.turn;
    return sim;
  }

  /** Runs the enemies on the intents they showed, then starts the next party turn. */
  endPartyTurn(): Intent[] {
    if (this.outcome() !== 'ongoing') return [];
    this.undoable.clear();
    const party = this.order().filter((u) => u.side === 'party');
    for (const u of party) {
      if (this.grid.tiles[u.pos.y][u.pos.x].kind === 'dirty') this.emit(u.id, 'turn_on_dirty');
      if (party.some((o) => o !== u && dist(u.pos, o.pos) === 1)) this.emit(u.id, 'end_turn_beside_ally');
    }
    // Before anything can down someone new, so they still get two full turns.
    for (const u of this.units) if (u.downed && --u.downed === 0) delete u.downed;
    const dazedEnemies = new Set(this.order().filter((u) => u.side === 'enemy' && u.status?.dazed).map((u) => u.id));
    this.tickStatuses();
    for (const intent of this.plan) {
      if (this.outcome() !== 'ongoing') break;
      const e = this.order().find((u) => u.id === intent.unitId);
      this.attacker = e?.id ?? null;
      if (e) this.enemyStep(e, intent.target, dazedEnemies.has(e.id));
    }
    this.attacker = null;
    this.tickTides();
    this.units.forEach((u) => { u.moved = u.again = false; u.acted = !!u.status?.dazed; });
    this.turn++;
    this.plan = this.outcome() === 'ongoing' ? this.makePlan() : [];
    return this.intents;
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

  /** Back on their feet, but too shaken to do anything until the next turn. */
  private revive(u: Unit, aid = 0) {
    delete u.downed;
    delete u.status;
    u.prone = false;
    u.hp = Math.ceil(u.maxHp * Math.min(1, balance.downed.helpHp + aid));
    u.moved = u.acted = true;
    this.show({ type: 'note', id: u.id, pos: { ...u.pos }, text: 'Back up' });
  }

  damage(u: Unit, dmg: number) {
    const amount = Math.min(u.hp, dmg);
    u.hp -= amount;
    if (this.attacker && amount > 0 && u.side === 'party') this.struck.push({ unitId: this.attacker, victimId: u.id, pos: { ...u.pos }, amount });
    if (amount > 0 && u.hp <= 0 && u.side === 'party' && !u.fragile) u.downed = balance.downed.turns;
    if (amount > 0) this.show({ type: 'hit', id: u.id, pos: { ...u.pos }, amount });
  }

  /** Poison and fire bite at the end of the party's turn; water puts fire out. */
  private tickStatuses() {
    for (const u of this.order()) {
      for (const id of Object.keys(u.status ?? {}) as StatusId[]) {
        if (id === 'burn' && this.grid.tiles[u.pos.y][u.pos.x].kind === 'water') {
          delete u.status![id];
          continue;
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
      if (!this.downedAt(target)) return 'no downed ally there';
      return dist(u.pos, target) === 1 ? null : 'too far';
    }
    if (u.injuries?.includes('arm') && ['push', 'pull', 'throw'].includes(action)) return 'broken arm';
    const e = this.effectFor(u, action);
    return e ? checkEffect(this, u, e, target) : `unknown action ${action}`;
  }

  private blockers(except: Unit): Pos[] {
    return [...this.units.filter((o) => o !== except && (o.hp > 0 || o.downed)).map((o) => o.pos), ...this.props.map((p) => p.pos)];
  }

  private tickTides() {
    for (const t of [...this.tides]) {
      if (--t.turnsLeft > 0) continue;
      t.tiles.forEach((p) => floodTile(this, p));
      this.tides.splice(this.tides.indexOf(t), 1);
    }
  }

  private makePlan(): Intent[] {
    const party = this.order().filter((u) => u.side === 'party');
    return this.order()
      .filter((u) => u.side === 'enemy')
      .map((e) => {
        const nearest = party.reduce((a, b) => (dist(e.pos, b.pos) < dist(e.pos, a.pos) ? b : a));
        return { unitId: e.id, action: 'attack', target: { ...nearest.pos } };
      });
  }

  /** Move into position for the intent's tile, then hit it: up close, or by throwing along a line. */
  private enemyStep(e: Unit, target: Pos, dazed = false) {
    if (e.prone) {
      e.prone = false; // spends the turn getting up
      return;
    }
    // Walking distance, not straight-line, so cliffs are walked around.
    const path = this.grid.distancesTo(target, this.props.map((p) => p.pos));
    const far = (p: Pos) => path.get(`${p.x},${p.y}`) ?? Infinity;
    const aims = (p: Pos) => (e.range ? (p.x === target.x || p.y === target.y) && dist(p, target) >= 1 && dist(p, target) <= e.range : dist(p, target) === 1);
    // A thrower wants to be as far off as it can still aim from.
    const score = (p: Pos) => (e.range && aims(p) ? [0, -dist(p, target), 0] : [aims(p) ? 0 : 1, far(p), dist(p, target)]);
    const blockers = this.blockers(e);
    let best = e.pos;
    for (const p of this.grid.reachable(e.pos, e.move ?? balance.enemyMoveRange, blockers)) {
      if (better(score(p), score(best))) best = p;
    }
    if (!same(best, e.pos)) {
      this.show({ type: 'move', id: e.id, path: [{ ...e.pos }, ...this.grid.path(e.pos, best, blockers)] });
      e.pos = { ...best };
    }
    if (dazed || !aims(e.pos)) return;
    if (e.range) return this.shoot(e, target);
    const victim = this.at(target);
    if (victim?.side === 'party') this.strike(e, victim);
  }

  private strike(e: Unit, victim: Unit) {
    const swings = doubles(e, victim) ? 2 : 1;
    for (let i = 0; i < swings && victim.hp > 0 && e.hp > 0; i++) {
      const res = this.attempt(e, victim, balance.hit.enemy, 0);
      if (res === 'miss') continue;
      const guard = (e.magic ? victim.res : victim.def) ?? 0;
      const dmg = foePower(e) + (victim.frail ?? 0) + heightMod(this, e.pos, victim.pos) - guard;
      this.damage(victim, Math.max(1, dmg) * (res === 'crit' ? balance.hit.critMult : 1));
      if (e.maims && victim.side === 'party' && victim.hp <= 0) this.emit(victim.id, 'maimed');
      if (e.inflicts && victim.side === 'party') this.afflict(victim, e.inflicts);
      if (e.inflicts === 'burn') igniteAt(this, victim.pos);
    }
  }

  /** The first prop or unit on the way takes it; a reflecting unit sends it back. */
  private shoot(e: Unit, target: Pos) {
    const step = { x: Math.sign(target.x - e.pos.x), y: Math.sign(target.y - e.pos.y) };
    let p = e.pos;
    let hit: Unit | undefined;
    while (!hit && !same(p, target)) {
      p = { x: p.x + step.x, y: p.y + step.y };
      if (this.grid.tiles[p.y][p.x].kind === 'wall' || this.props.some((o) => same(o.pos, p))) break;
      hit = this.at(p);
    }
    this.show({ type: 'shot', from: { ...e.pos }, to: { ...p } });
    if (!hit) {
      if (e.inflicts === 'burn') igniteAt(this, p);
      return;
    }
    if (!hit.reflect) return this.strike(e, hit);
    this.show({ type: 'note', id: hit.id, pos: { ...hit.pos }, text: 'Reflected' });
    this.show({ type: 'shot', from: { ...hit.pos }, to: { ...e.pos } });
    this.damage(e, Math.max(1, foePower(e)));
  }
}

export function createCombat(grid: Grid, units: Unit[], props: Prop[] = [], mods: CombatMods = {}): Combat {
  return new Combat(grid, units, props, mods);
}
