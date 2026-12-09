import { balance } from '../data/balance';
import type { Grid, Pos } from './grid';
import { fail, OK } from './types';
import type { Intent, Result, Side, Unit } from './types';

const dist = (a: Pos, b: Pos) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const same = (a: Pos, b: Pos) => a.x === b.x && a.y === b.y;

export class Combat {
  /** All units, including defeated ones (hp 0) so results can be read afterwards. */
  readonly units: Unit[];
  turn = 1;
  private plan: Intent[] = [];

  constructor(readonly grid: Grid, units: Unit[]) {
    this.units = units.map((u) => ({ ...u, pos: { ...u.pos } }));
    const seen: Pos[] = [];
    for (const u of this.units) {
      if (!grid.passable(u.pos)) throw new Error(`unit ${u.id} is on a void or out-of-bounds tile`);
      if (seen.some((p) => same(p, u.pos))) throw new Error(`unit ${u.id} shares a tile`);
      seen.push(u.pos);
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

  outcome(): 'ongoing' | 'won' | 'lost' {
    if (!this.order().some((u) => u.side === 'enemy')) return 'won';
    if (!this.order().some((u) => u.side === 'party')) return 'lost';
    return 'ongoing';
  }

  move(id: string, to: Pos): Result {
    const u = this.partyUnit(id);
    if (typeof u === 'string') return fail(u);
    if (u.moved) return fail('already moved this turn');
    const blocked = this.order().filter((o) => o !== u).map((o) => o.pos);
    if (!this.grid.reachable(u.pos, balance.moveRange, blocked).some((p) => same(p, to))) {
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
    if (action !== 'attack') return fail(`unknown action ${action}`);
    const victim = this.at(target);
    if (!victim || victim.side === u.side) return fail('no enemy on target tile');
    if (dist(u.pos, target) !== 1) return fail('target not adjacent');
    this.hit(victim, balance.attackDamage);
    u.acted = true;
    return OK;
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

  private at(p: Pos): Unit | undefined {
    return this.order().find((u) => same(u.pos, p));
  }

  private hit(u: Unit, dmg: number) {
    u.hp = Math.max(0, u.hp - dmg);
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
    const blocked = this.order().filter((o) => o !== e).map((o) => o.pos);
    let best = e.pos;
    for (const p of this.grid.reachable(e.pos, balance.enemyMoveRange, blocked)) {
      if (dist(p, target) < dist(best, target)) best = p;
    }
    e.pos = { ...best };
    const victim = this.at(target);
    if (victim && victim.side === 'party' && dist(e.pos, target) === 1) {
      this.hit(victim, balance.attackDamage);
    }
  }
}

export function createCombat(grid: Grid, units: Unit[]): Combat {
  return new Combat(grid, units);
}
