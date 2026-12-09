import { balance } from '../data/balance';
import type { Grid, Pos } from './grid';
import type { Prop } from './objects';
import { throwProp } from './objects';
import { floodTile, pull, push } from './terrain';
import { fail, OK } from './types';
import type { Intent, Result, Side, Unit } from './types';

const dist = (a: Pos, b: Pos) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const same = (a: Pos, b: Pos) => a.x === b.x && a.y === b.y;

export class Combat {
  /** All units, including defeated ones (hp 0) so results can be read afterwards. */
  readonly units: Unit[];
  readonly props: Prop[];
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
    const victim = this.at(target);
    if (action === 'attack') this.damage(victim!, balance.attackDamage);
    if (action === 'push') push(this, victim!.id, { x: target.x - u.pos.x, y: target.y - u.pos.y }, balance.pushDist);
    if (action === 'pull') pull(this, victim!.id, u.pos, balance.pullDist);
    if (action === 'throw') throwProp(this, this.adjacentProp(u.pos)!.id, target);
    u.acted = true;
    return OK;
  }

  /** Tiles this unit can still walk to this turn (for highlighting). */
  moveTargets(id: string): Pos[] {
    const u = this.partyUnit(id);
    if (typeof u === 'string' || u.moved) return [];
    return this.grid.reachable(u.pos, balance.moveRange, this.blockers(u));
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

  private adjacentProp(p: Pos) {
    return this.props.find((o) => dist(o.pos, p) === 1);
  }

  /** Returns why the action is not allowed, or null when it is. */
  private checkAct(u: Unit, action: string, target: Pos): string | null {
    const victim = this.at(target);
    const foe = victim && victim.side !== u.side;
    const d = dist(u.pos, target);
    switch (action) {
      case 'attack':
      case 'push':
        if (!foe) return 'no enemy on target tile';
        return d === 1 ? null : 'target not adjacent';
      case 'pull':
        if (!foe) return 'no enemy on target tile';
        if (u.pos.x !== target.x && u.pos.y !== target.y) return 'target not in line';
        return d >= 2 && d <= balance.pullRange ? null : 'target out of pull range';
      case 'throw':
        if (!this.adjacentProp(u.pos)) return 'no prop next to the unit';
        if (!this.grid.passable(target)) return 'cannot throw there';
        return d >= 1 && d <= balance.throwRange ? null : 'target out of throw range';
      default:
        return `unknown action ${action}`;
    }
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
    const blocked = this.blockers(e);
    let best = e.pos;
    for (const p of this.grid.reachable(e.pos, balance.enemyMoveRange, blocked)) {
      if (dist(p, target) < dist(best, target)) best = p;
    }
    e.pos = { ...best };
    const victim = this.at(target);
    if (victim && victim.side === 'party' && dist(e.pos, target) === 1) {
      this.damage(victim, balance.attackDamage);
    }
  }
}

export function createCombat(grid: Grid, units: Unit[], props: Prop[] = []): Combat {
  return new Combat(grid, units, props);
}
