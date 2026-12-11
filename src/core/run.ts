import { CLASSES } from '../data/classes';
import { ENCOUNTERS, RUN_NODES } from '../data/encounters';
import { ENEMIES } from '../data/enemies';
import { makeRecruit, RECRUITS } from '../data/recruits';
import { THEMES } from '../data/themes';
import type { ThemeId } from '../data/themes';
import { GEAR } from '../data/gear';
import { equip, toUnit } from './character';
import type { GearSlot } from './character';
import type { Character } from './character';
import { awardClassPoint, changeClass, recordEvent, recordSkillUse, startSkills } from './classes';
import { createCombat } from './combat';
import type { Combat } from './combat';
import { parseMap } from './grid';
import { generateMap } from './mapgen';
import { makeRng } from './rng';
import { scheduleTide } from './terrain';
import { fail, OK } from './types';
import type { Result, Unit } from './types';

export type RunNode = { kind: 'camp' | 'combat' | 'recruit' | 'boss'; encounter?: string; gear?: string[] };

export const MAX_PARTY = 4;

export class Run {
  readonly nodes: RunNode[] = RUN_NODES;
  index = 0;
  activeIds: string[];
  /** Down for the rest of this run; back in the next one. */
  fallen = new Set<string>();
  /** Combats won while standing, per character (the fallen do not count). */
  wins: Record<string, number> = {};
  lastWinners: string[] = [];
  /** Classes found during this run. */
  discovered: { charId: string; classId: string }[] = [];
  combat: Combat | null = null;
  /** Set once `endRun` has paid out this run. */
  settled = false;
  private lost = false;

  /** One look and feel for the whole run. */
  readonly theme: ThemeId;

  constructor(readonly roster: Character[], readonly seed = Math.floor(Math.random() * 2 ** 31)) {
    const themes = Object.keys(THEMES) as ThemeId[];
    this.theme = themes[Math.floor(makeRng(seed)() * themes.length)];
    this.activeIds = roster.slice(0, MAX_PARTY).map((c) => c.id);
  }

  current(): RunNode {
    return this.nodes[this.index];
  }

  status(): 'ongoing' | 'won' | 'lost' {
    if (this.lost) return 'lost';
    return this.index >= this.nodes.length ? 'won' : 'ongoing';
  }

  private atCamp(): boolean {
    return this.status() === 'ongoing' && this.current().kind === 'camp';
  }

  /** Party changes only happen at camp. At most four, all alive, no repeats. */
  setActiveParty(ids: string[]): Result {
    if (!this.atCamp()) return fail('the party can only change at camp');
    if (ids.length < 1) return fail('the party needs someone');
    if (ids.length > MAX_PARTY) return fail(`at most ${MAX_PARTY} in the active party`);
    if (new Set(ids).size !== ids.length) return fail('duplicate member');
    for (const id of ids) {
      if (!this.roster.some((c) => c.id === id)) return fail(`unknown member ${id}`);
      if (this.fallen.has(id)) return fail(`${id} has fallen`);
    }
    this.activeIds = [...ids];
    return OK;
  }

  changeClass(charId: string, classId: string): Result {
    const ch = this.roster.find((c) => c.id === charId);
    if (!this.atCamp()) return fail('classes change at camp');
    if (!ch) return fail('unknown member');
    if (!CLASSES[classId] || !ch.discovered.includes(classId)) return fail('class not discovered');
    changeClass(ch, classId);
    return OK;
  }

  /** Gear found so far (every camp reached) that nobody is wearing. */
  bag(): string[] {
    const worn = new Set(this.roster.flatMap((c) => Object.values(c.gear)));
    return this.nodes.slice(0, this.index + 1).flatMap((n) => n.gear ?? []).filter((id) => !worn.has(id));
  }

  /** Put on something from the bag; whatever was in that slot goes back in. */
  takeGear(charId: string, gearId: string): Result {
    const ch = this.roster.find((c) => c.id === charId);
    if (!this.atCamp()) return fail('gear is changed at camp');
    if (!ch) return fail('unknown member');
    if (!this.bag().includes(gearId)) return fail('gear is not available');
    delete ch.gear[GEAR[gearId].slot];
    return equip(ch, gearId);
  }

  removeGear(charId: string, slot: GearSlot): Result {
    const ch = this.roster.find((c) => c.id === charId);
    if (!this.atCamp()) return fail('gear is changed at camp');
    if (!ch?.gear[slot]) return fail('nothing to take off');
    delete ch.gear[slot];
    return OK;
  }

  leaveCamp(): Result {
    if (!this.atCamp()) return fail('not at camp');
    if (!this.activeIds.some((id) => !this.fallen.has(id))) return fail('nobody in the party can fight');
    this.index++;
    return OK;
  }

  /** Accept or decline the next recruit. Returns the new member, or null (declined or nobody left). */
  resolveRecruit(accept: boolean): Character | null {
    if (this.status() !== 'ongoing' || this.current().kind !== 'recruit') return null;
    const next = RECRUITS.find((r) => !this.roster.some((c) => c.id === r.id));
    this.index++;
    if (!accept || !next) return null;
    const ch = makeRecruit(next.id);
    this.roster.push(ch);
    return ch;
  }

  /** Builds the fight for the current node from the living members of the active party. */
  startCombat(): Result {
    if (this.status() !== 'ongoing') return fail('the run is over');
    const node = this.current();
    if (node.kind !== 'combat' && node.kind !== 'boss') return fail('no fight here');
    if (this.combat) return fail('a fight is already going');
    const enc = ENCOUNTERS[node.encounter!];
    const rng = makeRng(this.seed * 31 + this.index);
    const map = generateMap(THEMES[this.theme], enc.size, rng, enc.boss);
    const grid = parseMap(map.rows, undefined, map.heights);
    const party = this.activeIds.filter((id) => !this.fallen.has(id)).map((id) => this.roster.find((c) => c.id === id)!);
    if (party.length === 0) return fail('nobody in the party can fight');
    if (party.length > grid.spawns.party.length) return fail('map has too few party spawns');
    const units: Unit[] = [
      ...party.map((ch, i) => toUnit(ch, { ...grid.spawns.party[i] })),
      ...enc.enemies.map((type, i): Unit => {
        const d = ENEMIES[type];
        return { id: `${type}${i + 1}`, side: 'enemy', pos: { ...grid.spawns.enemy[i] }, hp: d.hp, maxHp: d.hp, moved: false, acted: false, move: d.move, damage: d.damage };
      }),
    ];
    const props = map.props.map((p, i) => ({ id: `prop${i}`, kind: p.kind, pos: { x: p.x, y: p.y } }));
    this.combat = createCombat(grid, units, props);
    if (enc.tideIn) {
      // Two free floor tiles, as close to the middle column as chance allows.
      const mid = Math.floor(enc.size / 2);
      const tiles = grid.tiles
        .flatMap((row, y) => row.map((t, x) => ({ x, y, kind: t.kind, order: Math.abs(x - mid) + rng() * 1.5 })))
        .filter((t) => t.kind === 'floor' && this.combat!.isFree(t))
        .sort((a, b) => a.order - b.order)
        .slice(0, 2)
        .map(({ x, y }) => ({ x, y }));
      scheduleTide(this.combat, tiles, enc.tideIn);
    }
    return OK;
  }

  /** Settle the fight: who fell, who learned what, then move on (or end the run). */
  finishCombat(outcome: 'won' | 'lost'): void {
    const c = this.combat;
    if (!c) throw new Error('no fight to finish');
    if (c.outcome() !== outcome) throw new Error(`fight is ${c.outcome()}, not ${outcome}`);
    const members = c.units.filter((u) => u.side === 'party').map((u) => ({ unit: u, ch: this.roster.find((x) => x.id === u.id)! }));
    for (const { unit } of members) if (unit.hp <= 0) this.fallen.add(unit.id);
    for (const e of c.events) {
      const ch = this.roster.find((x) => x.id === e.unitId);
      if (!ch) continue;
      if (e.event === 'skill_used' && e.skillId) recordSkillUse(ch, e.skillId);
      else this.discovered.push(...recordEvent(ch, e.event).map((classId) => ({ charId: ch.id, classId })));
    }
    this.combat = null;
    if (outcome === 'lost') {
      this.lost = true;
      this.lastWinners = [];
      return;
    }
    this.lastWinners = members.filter(({ unit }) => unit.hp > 0).map(({ ch }) => ch.id);
    for (const id of this.lastWinners) {
      awardClassPoint(this.roster.find((x) => x.id === id)!);
      this.wins[id] = (this.wins[id] ?? 0) + 1;
    }
    this.index++;
  }
}

/**
 * Begins a run with the persistent roster (the same Character objects are changed in place).
 * Everyone resets to Civilian with no gear, except one member who may start with `permanentClassId`.
 */
export function startRun(roster: Character[], permanentClassId?: string, permanentCharId?: string, seed?: number): Run {
  if (permanentClassId && !CLASSES[permanentClassId]) throw new Error(`unknown class ${permanentClassId}`);
  const special = permanentClassId ? (roster.find((c) => c.id === permanentCharId) ?? roster[0]) : undefined;
  for (const ch of roster) {
    const classId = ch === special ? permanentClassId! : 'civilian';
    ch.classId = classId;
    ch.learned = startSkills(classId);
    ch.classPoints = 0;
    ch.gear = {};
    if (!ch.discovered.includes(classId)) ch.discovered.push(classId);
  }
  return new Run(roster, seed);
}
