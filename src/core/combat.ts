import { balance } from '../data/balance';
import type { Grid, Pos } from './grid';
import type { Prop } from './objects';
import { SKILLS } from '../data/classes';
import { BASE_EFFECTS, checkEffect, heightMod, runEffect } from './skillfx';
import type { Effect } from './skillfx';
import { floodTile } from './terrain';
import { fail, OK } from './types';
import type { CombatEvent, Intent, Result, Side, Unit } from './types';

const dist = (a: Pos, b: Pos) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const same = (a: Pos, b: Pos) => a.x === b.x && a.y === b.y;

export class Combat {
  /** All units, including defeated ones (hp 0) so results can be read afterwards. */
  readonly units: Unit[];
  readonly props: Prop[];
  readonly events: CombatEvent[] = [];
  /** Scheduled map changes; the tiles flood when turnsLeft reaches 0. */
  readonly tides: { tiles: Pos[]; turnsLeft: number }[] = [];
  turn = 1;
  private plan: Intent[] = [];

  constructor(readonly grid: Grid, units: Unit[], props: Prop[] = []) {
    this.units = units.map((u) => ({ ...u, pos: { ...u.pos } }));
    this.props = props.map((p) => ({ ...p, pos: { ...p.pos } }));
    const seen: Pos[] = [];
    for (const o of [...this.units, ...this.props]) {
      if (!grid.passable(o.pos)) throw new Error(`${o.id} is on a void or out-of-bounds tile`);
      if (seen.some((p) => same(p, o.pos))) throw new Error(`${o.id} shares a tile`);
      seen.push(o.pos);
    }
    this.plan = this.makePlan();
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

  /** Tiles that will flood at the end of the next turn. */
  get warnings(): Pos[] {
    return this.tides.filter((t) => t.turnsLeft === 1).flatMap((t) => t.tiles);
  }

  /** In bounds, not void, and no living unit or prop on it. */
  isFree(p: Pos): boolean {
    return this.grid.passable(p) && !this.at(p) && !this.props.some((o) => same(o.pos, p));
  }

  outcome(): 'ongoing' | 'won' | 'lost' {
    if (!this.order().some((u) => u.side === 'enemy')) return 'won';
    if (!this.order().some((u) => u.side === 'party')) return 'lost';
    return 'ongoing';
  }

  /** The party can still be rearranged: nobody has done anything yet. */
  canDeploy(): boolean {
    return this.turn === 1 && this.units.every((u) => !u.moved && !u.acted);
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
    u.pos = { ...to };
    u.moved = true;
    return OK;
  }

  act(id: string, action: string, target: Pos): Result {
    const u = this.partyUnit(id);
    if (typeof u === 'string') return fail(u);
    if (u.acted) return fail('already acted this turn');
    const err = this.checkAct(u, action, target);
    if (err) return fail(err);
    runEffect(this, u, this.effectFor(u, action)!, target);
    if (SKILLS[action]) this.emit(u.id, 'skill_used', action);
    u.acted = true;
    return OK;
  }

  emit(unitId: string, event: string, skillId?: string) {
    this.events.push({ unitId, event, skillId });
  }

  /** Tiles this unit can still walk to this turn (for highlighting). */
  moveTargets(id: string): Pos[] {
    const u = this.partyUnit(id);
    if (typeof u === 'string' || u.moved) return [];
    return this.grid.reachable(u.pos, u.move ?? balance.moveRange, this.blockers(u));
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

  /** Runs the enemies on the intents they showed, then starts the next party turn. */
  endPartyTurn(): Intent[] {
    if (this.outcome() !== 'ongoing') return [];
    this.order()
      .filter((u) => u.side === 'party' && this.grid.tiles[u.pos.y][u.pos.x].kind === 'dirty')
      .forEach((u) => this.emit(u.id, 'turn_on_dirty'));
    for (const intent of this.plan) {
      const e = this.order().find((u) => u.id === intent.unitId);
      if (!e) continue;
      this.enemyStep(e, intent.target);
      if (this.outcome() !== 'ongoing') break;
    }
    this.tickTides();
    this.units.forEach((u) => { u.moved = false; u.acted = false; });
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

  damage(u: Unit, dmg: number) {
    u.hp = Math.max(0, u.hp - dmg);
  }

  private effectFor(u: Unit, action: string): Effect | undefined {
    return BASE_EFFECTS[action] ?? (u.skills?.includes(action) ? SKILLS[action]?.effect : undefined);
  }

  /** Returns why the action is not allowed, or null when it is. */
  private checkAct(u: Unit, action: string, target: Pos): string | null {
    const e = this.effectFor(u, action);
    return e ? checkEffect(this, u, e, target) : `unknown action ${action}`;
  }

  private blockers(except: Unit): Pos[] {
    return [...this.order().filter((o) => o !== except).map((o) => o.pos), ...this.props.map((p) => p.pos)];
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

  /** Walk toward the intent's tile, then hit whoever is standing on it if adjacent. */
  private enemyStep(e: Unit, target: Pos) {
    if (e.prone) {
      e.prone = false; // spends the turn getting up
      return;
    }
    // Walking distance, not straight-line, so cliffs are walked around.
    const path = this.grid.distancesTo(target, this.props.map((p) => p.pos));
    const score = (p: Pos) => [dist(p, target) === 1 ? 0 : 1, path.get(`${p.x},${p.y}`) ?? Infinity, dist(p, target)];
    const better = (a: number[], b: number[]) => {
      const i = a.findIndex((v, n) => v !== b[n]);
      return i >= 0 && a[i] < b[i];
    };
    let best = e.pos;
    for (const p of this.grid.reachable(e.pos, e.move ?? balance.enemyMoveRange, this.blockers(e))) {
      if (better(score(p), score(best))) best = p;
    }
    e.pos = { ...best };
    const victim = this.at(target);
    if (victim && victim.side === 'party' && dist(e.pos, target) === 1) {
      this.damage(victim, Math.max(1, balance.attackDamage + (e.damage ?? 0) + heightMod(this, e.pos, victim.pos)));
    }
  }
}

export function createCombat(grid: Grid, units: Unit[], props: Prop[] = []): Combat {
  return new Combat(grid, units, props);
}
