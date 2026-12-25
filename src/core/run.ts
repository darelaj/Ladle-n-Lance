import { balance } from '../data/balance';
import { CLASSES } from '../data/classes';
import { FORMS } from '../data/forms';
import { pickCore } from '../data/cores';
import type { Core } from '../data/cores';
import { castFor } from '../data/cast';
import { ENCOUNTERS } from '../data/encounters';
import { ENEMIES } from '../data/enemies';
import { foeUnit } from './foes';
import { EVENTS } from '../data/events';
import type { EventDef } from '../data/events';
import { generateRecruit } from '../data/recruits';
import type { Home } from '../data/home';
import { INJURIES } from '../data/injuries';
import { RELICS } from '../data/relics';
import { BOSS_DROP, COOKING, FOE_DROP, INGREDIENTS, THEME_DROP } from '../data/cooking';
import type { DishEffect } from '../data/cooking';
import { addPoints, bondKey, bondOf, nextRank, readiness } from './bonds';
import type { BondAbility, Bonds } from './bonds';
import { addStock, ageStock, dishFor, mealEffect, odds, tierOf } from './cooking';
import type { Meal, Stock } from './cooking';
import { noHome } from './home';
import { THEMES } from '../data/themes';
import type { ThemeId } from '../data/themes';
import { GEAR } from '../data/gear';
import { effectiveStats, equip, toUnit } from './character';
import type { GearSlot, StatOptions } from './character';
import type { Character } from './character';
import { fingerprint, rollTree } from './treegen';
import { universalPartySlam } from './universal';
import { changeClass, chosenMastery, defaultClassFor, fillMastery, masteryPool, recordEvent, recordSkillUse, startSkills, toggleMastery, toggleSkill } from './classes';
import { createCombat } from './combat';
import type { Prop } from './objects';
import { civilianTiles, exitTiles } from './goals';
import { currentForm, evolveInto, featId, peakRank } from './forms';
import type { Combat, Goal } from './combat';
import { parseMap, type Pos } from './grid';
import { awardFight, gainExp, levelOf } from './progress';
import { generateMap } from './mapgen';
import { makeRng } from './rng';
import { FIGHTS_PER_AREA, generateAreaRoute, TOTAL_AREAS } from './routegen';
import { formPath } from './start';
import type { StartPlan } from './start';
import { scheduleTide } from './terrain';
import { fail, OK } from './types';
import type { Result, Unit } from './types';

export type RunNode = {
  kind: 'camp' | 'combat' | 'recruit' | 'shop' | 'treasure' | 'event' | 'boss';
  /** Step of the way, for drawing the map. */
  col: number;
  /** Indexes of the nodes this one leads to; none at the end of the run. */
  next?: number[];
  encounter?: string;
  gear?: string[];
  /** The run can be ended here with everything it earned. */
  exit?: boolean;
  /** A harder fight that pays more. */
  elite?: boolean;
};

/** An enemy about to be fought: its kind, and whether it is tougher than usual. */
export type Foe = { type: string; rank?: Unit['rank'] };

/** Chosen when a run starts: Classic keeps the fallen out for good, Casual brings them back after each fight. */
export type RunMode = 'classic' | 'casual';

export type RunSnapshot = {
  version: number;
  seed: number;
  area: number;
  index: number;
  path: number[];
  ways: number[];
  coins: number;
  stock: string[];
  loot: string[];
  activeIds: string[];
  fallen: string[];
  wins: Record<string, number>;
  lastWinners: string[];
  discovered: { charId: string; classId: string }[];
  relics?: string[];
  relicChoices?: string[];
  gearLevels?: Record<string, number>;
  eventId?: string | null;
  renown?: number;
  materials?: Record<string, number>;
  smokeBomb?: boolean;
  salts?: boolean;
  saltsForSale?: boolean;
  revives?: Record<string, number>;
  injuries?: Record<string, string[]>;
  fragile?: string[];
  splint?: boolean;
  splintForSale?: boolean;
  medicReady?: boolean;
  rested?: Record<string, number>;
  risk?: number;
  peakThreat?: number;
  feats?: Record<string, string[]>;
  mode?: RunMode;
  pantry?: Stock[];
  pantryBase?: number;
  meal?: Meal | null;
  lastDish?: string;
  streak?: number;
  home?: Home;
  tentReady?: boolean;
  harvest?: string[];
  satDown?: boolean;
};

export const RUN_SNAPSHOT_VERSION = 1;

export const MAX_PARTY = 4;

/** The ingredients a won fight pays: the place's, one foe's (something the place lacks if any foe has it), and the boss's of area `bossOf`. */
export function dropsOf(theme: ThemeId, foes: string[], bossOf?: number): string[] {
  const own = THEME_DROP[theme];
  const given = foes.map((f) => FOE_DROP[f]).filter(Boolean);
  const foe = given.find((id) => id !== own) ?? given[0];
  return [own, foe, bossOf === undefined ? undefined : BOSS_DROP[bossOf]].filter((id): id is string => !!id);
}
/** Places for enemies on every generated map (see mapgen.ts). */
const ENEMY_SPAWNS = 5;

export class Run {
  area = 0;
  /** Areas in this run; a save already in a later area keeps its own count. */
  get totalAreas(): number {
    return Math.max(balance.run.areas, this.area + 1);
  }
  private readonly areas: RunNode[][];
  nodes: RunNode[];
  index = 0;
  /** Nodes walked so far in the current area, in order. */
  path: number[] = [];
  coins = 0;
  /** Earned so far; only `endRun` moves these into the lasting save. */
  renown = 0;
  materials: Record<string, number> = {};
  /** Carrying Smelling Salts: brings one of the fallen back, at a price. */
  salts = false;
  saltsForSale = false;
  /** Times each character was brought back this run. */
  revives: Record<string, number> = {};
  injuries: Record<string, string[]> = {};
  /** Brought back with salts: no second chance in a fight, for the rest of the run. */
  fragile = new Set<string>();
  /** Carrying a Splint Kit: heals one injury at a camp or a shop. */
  splint = false;
  splintForSale = false;
  /** The party came to this camp with a medic who has not treated anyone yet. */
  medicReady = false;
  /** Won fights in a row each injured member has sat out. */
  rested: Record<string, number> = {};
  /** Threat taken on by choices: elite fights won and risky events. Never goes down. */
  risk = 0;
  /** Highest Threat at which a fight was won. */
  peakThreat = 0;
  /** Won fights that count toward the next evolved form, per character (see `featId`). */
  feats: Record<string, string[]> = {};
  /** Carrying one lets the party slip away right after a won fight. */
  smokeBomb = false;
  /** What the shop being visited still has for sale. */
  stock: string[] = [];
  /** Gear found in camps, shops and treasures during this run. */
  private loot: string[] = [];
  /** Ways to pick from once the current node is done with. */
  private ways: number[] = [];
  activeIds: string[];
  /** Down for the rest of this run; back in the next one. */
  fallen = new Set<string>();
  /** Undefined for runs from before the choice: they keep the rules as they were. */
  mode?: RunMode;
  /** Combats won while standing, per character (the fallen do not count). */
  wins: Record<string, number> = {};
  lastWinners: string[] = [];
  /** Classes found during this run. */
  discovered: { charId: string; classId: string }[] = [];
  relics: string[] = [];
  relicChoices: string[] = [];
  /** Ingredients in stock, each with meals of life left; `pantrySize()` caps them. */
  pantry: Stock[] = [];
  pantryBase: number = COOKING.pantry.base;
  /** The dish cooked at this camp, or null: entering a camp clears it, so there is one pot per camp. */
  meal: Meal | null = null;
  lastDish = '';
  streak = 0;
  /** What stood on Cauldra when the run set out; building more changes the next run only. */
  home: Home = noHome();
  /** The sick tent's free treatment is still to be had in this area. */
  tentReady = false;
  /** Ingredient ids the garden gave at this camp; empty anywhere else. */
  harvest: string[] = [];
  /** Names of the ingredients a settled won fight gave. Not saved. */
  lastDrops: string[] = [];
  gearLevels: Record<string, number> = {};
  eventId: string | null = null;
  combat: Combat | null = null;
  /** The signature structure of the current fight's place, for the scene. Rebuilt with the map, never saved. */
  landmark: { id: string; pos: Pos } | null = null;
  /** What the fight was like when it began, for paying it out: losses in it may lower the Threat. */
  private fight = { threat: 0, tier: 0, curio: false, elite: false, foes: [] as string[] };
  /** Set once `endRun` has paid out this run. */
  settled = false;
  private lost = false;
  private extracted = false;

  /** Distinct look and feel for each area of this run. */
  readonly themes: ThemeId[];

  /** Tree fingerprints already used; the session points this at `meta.treePrints`. */
  prints: string[] = [];
  /** Bonds of the crew; the session points this at `meta.bonds`. */
  bonds: Bonds = {};
  /** Cast members lost for good; the session points this at `meta.gone`. */
  gone: string[] = [];
  /** A pair already sat together at this camp. */
  satDown = false;

  constructor(readonly roster: Character[], readonly seed = Math.floor(Math.random() * 2 ** 31)) {
    const rng = makeRng(seed);
    const pool = [...(Object.keys(THEMES) as ThemeId[])];
    const picked: ThemeId[] = [];
    while (picked.length < TOTAL_AREAS && pool.length) {
      picked.push(...pool.splice(Math.floor(rng() * pool.length), 1));
    }
    this.themes = picked;
    this.areas = Array.from({ length: TOTAL_AREAS }, (_, a) => generateAreaRoute(a, seed));
    this.nodes = this.areas[0];
    this.activeIds = roster.slice(0, MAX_PARTY).map((c) => c.id);
    this.enter(0);
  }

  get theme(): ThemeId {
    return this.themes[this.area];
  }

  current(): RunNode {
    return this.nodes[this.index];
  }

  /** The nodes to choose between; empty while there is something to do here. */
  options(): number[] {
    return this.ways;
  }

  choose(index: number): Result {
    if (this.status() !== 'ongoing' || !this.ways.includes(index)) return fail('that way is not open');
    this.enter(index);
    return OK;
  }

  private enter(index: number): void {
    this.index = index;
    this.path.push(index);
    this.ways = [];
    for (const id of this.current().gear ?? []) {
      if (!this.loot.includes(id)) this.loot.push(id);
    }
    this.stock = this.current().kind === 'shop' ? this.findable().slice(0, balance.shop.stock) : [];
    this.saltsForSale = this.splintForSale = this.current().kind === 'shop';
    // checked on arrival, so nobody turns medic just for the treatment
    this.medicReady = this.current().kind === 'camp' && this.roster.some((c) => this.activeIds.includes(c.id) && !this.fallen.has(c.id) && CLASSES[c.classId].medic);
    if (this.current().kind === 'camp') this.meal = null;
    this.satDown = false;
    if (this.current().kind === 'event') {
      const rng = makeRng(this.seed * 41 + this.area * 101 + index);
      this.eventId = EVENTS[Math.floor(rng() * EVENTS.length)].id;
    } else {
      this.eventId = null;
    }
    this.harvest = [];
    if (index === 0) this.beginArea();
  }

  /** Takes over the buildings, for the camp the run begins at. */
  settle(home: Home): void {
    this.home = { ...home };
    this.beginArea();
  }

  /** What the buildings give at the first camp of an area. A harvest never pushes out what is already stored. */
  private beginArea(): void {
    this.tentReady = this.home.tent >= 2;
    this.harvest = balance.home.garden.harvest[this.home.garden].filter((id) => this.pantry.length < this.pantrySize() && addStock(this.pantry, id, this.pantrySize()));
  }

  /** The current node is done with: walk on, move to the next area, or wait for a choice at a fork. */
  private advance(): void {
    const next = this.current().next ?? [];
    if (next.length === 0) {
      this.pantry = ageStock(this.pantry);
      if (this.area + 1 < balance.run.areas) {
        this.area += 1;
        this.nodes = this.areas[this.area];
        this.path = [];
        this.enter(0);
      } else {
        this.index = this.nodes.length;
      }
    } else if (next.length === 1) {
      this.enter(next[0]);
    } else {
      this.ways = next;
    }
  }

  /** Gear that no camp hands out and that has not turned up yet, in this run's order. */
  private findable(): string[] {
    const taken = new Set([...this.areas.flatMap((a) => a.flatMap((n) => n.gear ?? [])), ...this.loot]);
    const rng = makeRng(this.seed * 17 + this.area * 100 + this.index);
    return Object.keys(GEAR)
      .filter((id) => !taken.has(id))
      .map((id) => ({ id, order: rng() }))
      .sort((a, b) => a.order - b.order)
      .map((g) => g.id);
  }

  /** Standing at a node of this kind with it still to be dealt with. */
  private at(kind: RunNode['kind']): boolean {
    return this.status() === 'ongoing' && this.ways.length === 0 && this.current().kind === kind;
  }

  status(): 'ongoing' | 'won' | 'lost' | 'extracted' {
    if (this.lost) return 'lost';
    if (this.extracted) return 'extracted';
    return this.index >= this.nodes.length ? 'won' : 'ongoing';
  }

  /** The level of the enemies at the current node: one more for each fight on the way here. */
  enemyLevel(): number {
    const before = this.path.slice(0, -1).filter((i) => ['combat', 'boss'].includes(this.nodes[i].kind));
    return 1 + FIGHTS_PER_AREA * this.area + before.length;
  }

  /** Party power rises and falls with the party; the journey only ever adds up. */
  threat(): { power: number; journey: number; total: number; tier: number } {
    const t = balance.threat;
    const points = this.roster
      .filter((c) => this.activeIds.includes(c.id) && !this.fallen.has(c.id))
      .map((c) => (c.classId !== 'civilian' || c.forms?.length ? 1 : 0) + peakRank(c) + Object.keys(c.gear).length - (this.injuries[c.id]?.length ?? 0))
      .reduce((a, b) => a + b, this.relics.length);
    const power = Math.max(0, Math.min(t.powerMax, Math.round(points / t.powerDivisor)));
    const journey = this.area * t.perArea + this.risk;
    const total = Math.min(t.max, power + journey);
    return { power, journey, total, tier: t.tiers.filter((x) => total >= x.from).length - 1 };
  }

  /** Who waits in the fight at the current node, at the current Threat. */
  foes(): Foe[] {
    return this.foesAt(this.index);
  }

  /** The foes waiting at the combat node `index`, as things stand now. */
  foesAt(index: number): Foe[] {
    const node = this.nodes[index];
    const enc = ENCOUNTERS[node.encounter!];
    const t = balance.threat;
    const { tier } = this.threat();
    const foes: Foe[] = enc.enemies.map((type) => ({ type: castFor(this.theme, type) }));
    const byHp = [...foes].sort((a, b) => ENEMIES[a.type].hp - ENEMIES[b.type].hp);
    const extra = Math.min(t.tiers[tier].extra, ENEMY_SPAWNS - foes.length);
    for (let i = 0; i < extra; i++) foes.push({ type: byHp[0].type });
    const rolled = makeRng(this.seed * 71 + this.area * 601 + index * 5)() < t.tiers[tier].elite;
    if (!enc.boss && (node.elite || rolled)) byHp[byHp.length - 1].rank = tier >= t.minibossTier ? 'miniboss' : 'elite';
    return foes;
  }

  /** What winning the fight at `index` would pay, or what its chest holds. */
  rewardAt(index: number): { coins: number; crest: boolean; curio: boolean; ingredients: string[] } {
    const node = this.nodes[index];
    if (node.kind === 'treasure') return { coins: this.coinBonus(balance.treasureCoins), crest: false, curio: false, ingredients: [] };
    const foes = this.foesAt(index);
    const elite = foes.some((f) => f.rank);
    const drops = dropsOf(this.theme, foes.map((f) => f.type), node.kind === 'boss' ? this.area : undefined);
    const ingredients = [...new Set(drops)].map((id) => {
      const n = drops.filter((d) => d === id).length;
      return INGREDIENTS[id].name + (n > 1 ? ` x${n}` : '');
    });
    const curio = this.threat().tier >= balance.threat.minibossTier && (elite || node.kind === 'boss');
    return { coins: this.coinBonus(balance.coins[node.encounter!] ?? 0) + (elite ? balance.threat.eliteCoins : 0), crest: elite, curio, ingredients };
  }

  /** How the run could be ended safely right now, or null. */
  wayOut(): 'exit' | 'boss' | 'bomb' | null {
    if (this.status() !== 'ongoing' || this.combat) return null;
    if (this.ways.length) return this.smokeBomb && this.current().kind === 'combat' ? 'bomb' : null;
    if (this.current().exit) return 'exit';
    // the first camp of a later area: its predecessor's boss has just been beaten
    return this.area > 0 && this.index === 0 ? 'boss' : null;
  }

  /** End the run by choice and keep all of it. */
  extract(): Result {
    const way = this.wayOut();
    if (!way) return fail('no way out from here');
    if (way === 'bomb') this.smokeBomb = false;
    this.extracted = true;
    return OK;
  }

  private atCamp(): boolean {
    return this.at('camp');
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

  /** At the camp the run begins at: what the party starts as was settled before it set out. */
  settingOut(): boolean {
    return this.area === 0 && this.index === 0;
  }

  changeClass(charId: string, classId: string): Result {
    const ch = this.roster.find((c) => c.id === charId);
    if (!this.atCamp()) return fail('classes change at camp');
    if (this.settingOut()) return fail('classes change from the next camp on');
    if (!ch) return fail('unknown member');
    if (!CLASSES[classId] || !ch.discovered.includes(classId)) return fail('class not discovered');
    changeClass(ch, classId);
    return OK;
  }

  evolve(charId: string, formId: string): Result {
    const ch = this.roster.find((c) => c.id === charId);
    if (!this.atCamp()) return fail('forms are taken at camp');
    if (!ch) return fail('unknown member');
    return evolveInto(ch, formId, this.feats[charId]);
  }

  toggleSkill(charId: string, skillId: string): Result {
    const ch = this.roster.find((c) => c.id === charId);
    if (!this.atCamp()) return fail('skills are changed at camp');
    if (!ch) return fail('unknown member');
    return toggleSkill(ch, skillId);
  }

  toggleMastery(charId: string, skillId: string): Result {
    const ch = this.roster.find((c) => c.id === charId);
    if (!this.atCamp()) return fail('skills are changed at camp');
    if (!ch) return fail('unknown member');
    return toggleMastery(ch, skillId);
  }

  /** Gear found so far (camps reached, shops and treasures) that nobody is wearing. */
  bag(): string[] {
    const worn = new Set(this.roster.flatMap((c) => Object.values(c.gear)));
    return this.loot.filter((id) => !worn.has(id));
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

  /** Puts what was bought before the run in the bag; the points spent count as Threat for good. */
  pack({ gear, items, cost }: StartPlan & { cost: number }): void {
    this.loot.push(...gear);
    for (const id of items) this[id] = true;
    this.risk += cost * balance.start.threat;
  }

  /** Two of the crew share the fire, one pair per camp: points, or the next rank when they are ready to talk. Rank A needs `ability`. */
  sit(a: string, b: string, ability?: BondAbility): Result {
    if (!this.at('camp')) return fail('not at camp');
    if (this.satDown) return fail('already sat together here');
    if (a === b || ![a, b].every((id) => this.roster.some((c) => c.id === id) && !this.fallen.has(id))) return fail('it takes two to share a fire');
    const { rank, why } = readiness(this.bonds, a, b);
    if (why || !nextRank(bondOf(this.bonds, a, b))) return fail(why ?? 'they are as close as can be');
    if (rank === 'A' && !ability) return fail('choose what they learned');
    if (rank) this.bonds[bondKey(a, b)] = { ...bondOf(this.bonds, a, b), rank, ...(rank === 'A' ? { ability } : {}) };
    else addPoints(this.bonds, a, b, balance.bonds.sitPoints);
    this.satDown = true;
    return OK;
  }

  leaveCamp(): Result {
    if (!this.atCamp()) return fail('not at camp');
    if (!this.activeIds.some((id) => !this.fallen.has(id))) return fail('nobody in the party can fight');
    this.advance();
    return OK;
  }

  private pay(price: number): Result {
    if (this.coins < price) return fail('not enough coins');
    this.coins -= price;
    return OK;
  }

  buyGear(gearId: string): Result {
    if (!this.at('shop') || !this.stock.includes(gearId)) return fail('not for sale');
    const r = this.pay(balance.shop.gear);
    if (!r.ok) return r;
    this.stock = this.stock.filter((id) => id !== gearId);
    this.loot.push(gearId);
    return OK;
  }

  /** Buy one Rock Spice into the pantry. A full pantry is turned away before any coin is spent. */
  buySpice(): Result {
    if (!this.at('shop')) return fail('not for sale');
    if (this.pantry.length >= this.pantrySize()) return fail('the pantry is full');
    const r = this.pay(COOKING.spicePrice);
    if (r.ok) addStock(this.pantry, 'rock_spice', this.pantrySize());
    return r;
  }

  buySmokeBomb(): Result {
    if (!this.at('shop') || this.smokeBomb) return fail('not for sale');
    const r = this.pay(balance.shop.smokeBomb);
    if (r.ok) this.smokeBomb = true;
    return r;
  }

  /** Buy one class point for someone still standing. */
  buyLesson(charId: string): Result {
    const ch = this.roster.find((c) => c.id === charId);
    if (!this.at('shop') || !ch || this.fallen.has(charId)) return fail('no lesson to give');
    const r = this.pay(balance.shop.lesson);
    if (r.ok) ch.classPoints += 1;
    return r;
  }

  buySalts(): Result {
    if (!this.at('shop') || !this.saltsForSale || this.salts) return fail('not for sale');
    const r = this.pay(balance.shop.salts);
    if (r.ok) {
      this.salts = true;
      this.saltsForSale = false;
    }
    return r;
  }

  /** The fallen are brought back between fights, at a camp or a shop, and only so often. */
  canRevive(charId: string): Result {
    if (!this.at('camp') && !this.at('shop')) return fail('only at a camp or a shop');
    if (!this.fallen.has(charId)) return fail('not fallen');
    if ((this.revives[charId] ?? 0) >= balance.revive.full.length) return fail('gone for the rest of this run');
    return OK;
  }

  /** Bring someone back; whoever pays for it has checked `canRevive` (see also reviveFull in meta.ts). */
  comeBack(charId: string): void {
    this.fallen.delete(charId);
    this.revives[charId] = (this.revives[charId] ?? 0) + 1;
  }

  reviveWithSalts(charId: string): Result {
    if (!this.salts) return fail('no Smelling Salts');
    const r = this.canRevive(charId);
    if (!r.ok) return r;
    this.salts = false;
    this.comeBack(charId);
    this.injure(charId);
    this.fragile.add(charId);
    return OK;
  }

  buySplint(): Result {
    if (!this.at('shop') || !this.splintForSale || this.splint) return fail('not for sale');
    const r = this.pay(balance.shop.splint);
    if (r.ok) {
      this.splint = true;
      this.splintForSale = false;
    }
    return r;
  }

  treatWithSplint(charId: string, injury: string): Result {
    if (!this.splint) return fail('no Splint Kit');
    if (!this.at('camp') && !this.at('shop')) return fail('only at a camp or a shop');
    const r = this.heal(charId, injury);
    if (r.ok) this.splint = false;
    return r;
  }

  treatByMedic(charId: string, injury: string): Result {
    if (!this.atCamp() || !this.medicReady) return fail('no medic free here');
    const r = this.heal(charId, injury);
    if (r.ok) this.medicReady = false;
    return r;
  }

  /** The sick tent's one free treatment in each area. */
  treatInTent(charId: string, injury: string): Result {
    if (!this.atCamp() || !this.tentReady) return fail('the sick tent is not free');
    const r = this.heal(charId, injury);
    if (r.ok) this.tentReady = false;
    return r;
  }

  /** Gets a standing member over one injury. Being Fragile is not one and stays. */
  private heal(charId: string, injury: string): Result {
    const had = this.injuries[charId] ?? [];
    if (this.fallen.has(charId) || !had.includes(injury)) return fail('nothing to treat');
    if (had.length > 1) this.injuries[charId] = had.filter((id) => id !== injury);
    else delete this.injuries[charId];
    return OK;
  }

  /** Won fights in a row on the bench that heal one injury. */
  restFights(): number {
    return this.home.tent >= 1 ? balance.home.tent.restFights : balance.restFights;
  }

  /** After a won fight: the injured who sat it out rest, everyone else starts over. */
  private rest(fought: string[]): void {
    for (const { id } of this.roster) {
      if (fought.includes(id) || this.fallen.has(id) || !this.injuries[id]) {
        delete this.rested[id];
        continue;
      }
      this.rested[id] = (this.rested[id] ?? 0) + 1;
      if (this.rested[id] < this.restFights()) continue;
      delete this.rested[id];
      this.heal(id, this.injuries[id][0]);
    }
  }

  /** A random injury the character does not have yet. Returns its id, or null when there is none left. */
  private injure(charId: string): string | null {
    const had = this.injuries[charId] ?? [];
    const pool = Object.keys(INJURIES).filter((id) => !had.includes(id));
    if (!pool.length) return null;
    const who = this.roster.findIndex((c) => c.id === charId);
    const rng = makeRng(this.seed * 113 + this.area * 401 + this.index * 17 + who * 7 + had.length);
    const id = pool[Math.floor(rng() * pool.length)];
    this.injuries[charId] = [...had, id];
    return id;
  }

  leaveShop(): Result {
    if (!this.at('shop')) return fail('not at a shop');
    this.advance();
    return OK;
  }

  upgradeCost(gearId: string): number | null {
    const lvl = this.gearLevels[gearId] ?? 0;
    return lvl < balance.shop.upgrade.length ? balance.shop.upgrade[lvl] : null;
  }

  upgradeableGear(): string[] {
    return [...new Set(this.loot)].filter((id) => this.upgradeCost(id) !== null);
  }

  upgradeGear(gearId: string): Result {
    if (!this.at('shop') || !this.loot.includes(gearId)) return fail('cannot upgrade that here');
    const cost = this.upgradeCost(gearId);
    if (cost === null) return fail('already at max upgrade');
    const r = this.pay(cost);
    if (!r.ok) return r;
    this.gearLevels[gearId] = (this.gearLevels[gearId] ?? 0) + 1;
    return OK;
  }

  statOpts(): StatOptions {
    return { gearLevels: this.gearLevels, relics: this.relics, meal: this.meal ? mealEffect(this.meal) : undefined };
  }

  private coinBonus(base: number): number {
    const meal = this.meal ? mealEffect(this.meal).coinMult ?? 0 : 0;
    const mult = 1 + meal + this.relics.reduce((sum, id) => sum + (RELICS[id]?.coinMult ?? 0), 0);
    return Math.round(base * mult);
  }

  /** Pantry slots: the base plus pantry relics, never more than the cap. */
  pantrySize(): number {
    return Math.min(COOKING.pantry.max, this.pantryBase + this.relics.reduce((sum, id) => sum + (RELICS[id]?.pantry ?? 0), 0));
  }

  /** Ingredient ids of the picked pantry slots, in the order picked (main, main, extra); null unless two or three different slots are picked. */
  private pickedIds(picks: number[]): string[] | null {
    if (picks.length < 2 || picks.length > 3 || new Set(picks).size !== picks.length) return null;
    if (!picks.every((i) => Number.isInteger(i) && i >= 0 && i < this.pantry.length)) return null;
    return picks.map((i) => this.pantry[i].id);
  }

  /** Dish and odds for cooking these pantry slots with this character; null if the pick cannot make a dish. */
  cookOdds(cookId: string, picks: number[], cookbook: Record<string, number>): { success: number; great: number; dishId: string; known: boolean } | null {
    const ch = this.roster.find((c) => c.id === cookId);
    const dish = dishFor(this.pickedIds(picks) ?? []);
    if (!ch || !dish) return null;
    const known = dish.dishId in cookbook;
    const s = effectiveStats(ch, this.statOpts());
    return { ...odds(s.dex, s.lck, known, tierOf(cookbook[dish.dishId] ?? 0), balance.home.stove.chance[this.home.stove]), dishId: dish.dishId, known };
  }

  /**
   * Cook once at this camp. Picked ingredients are used up either way; a failed pot is porridge.
   * `cookbook` (saved with the player's progress) learns each new dish and counts how often it is made.
   */
  cook(cookId: string, picks: number[], cookbook: Record<string, number>): Result & { meal?: Meal } {
    if (!this.at('camp')) return fail('not at camp');
    if (this.meal) return fail('already cooked here');
    if (!this.roster.some((c) => c.id === cookId) || this.fallen.has(cookId)) return fail('nobody to cook');
    const o = this.cookOdds(cookId, picks, cookbook);
    const dish = dishFor(this.pickedIds(picks) ?? []);
    if (!o || !dish) return fail('pick two or three ingredients');
    const rng = makeRng(this.seed * 113 + this.area * 131 + this.index);
    const success = rng() * 100 < o.success;
    const great = rng() * 100 < o.great;
    for (const i of [...picks].sort((a, b) => b - a)) this.pantry.splice(i, 1);
    // the same dish again and again gets boring; porridge is a dish of its own
    const key = success ? dish.dishId : 'porridge';
    this.streak = key === this.lastDish ? this.streak + 1 : 1;
    this.lastDish = key;
    const factor = COOKING.boredom[Math.min(this.streak, 3) - 1];
    let meal: Meal;
    if (success) {
      const tier = tierOf(cookbook[dish.dishId] ?? 0);
      const isNew = !o.known;
      if (isNew) cookbook[dish.dishId] = 0;
      if (this.streak === 1 || isNew) cookbook[dish.dishId] += 1;
      meal = { dishId: dish.dishId, extra: dish.extra, quality: great ? 'great' : 'good', tier, factor };
    } else {
      meal = { dishId: dish.dishId, quality: 'porridge', tier: 0, factor };
    }
    this.meal = meal;
    return { ok: true, meal };
  }

  private grantRandomRelic(seedOffset: number): string | null {
    const pool = Object.keys(RELICS).filter((id) => !this.relics.includes(id));
    if (!pool.length) return null;
    const rng = makeRng(this.seed * 73 + this.area * 211 + this.index + seedOffset);
    const id = pool[Math.floor(rng() * pool.length)];
    this.relics.push(id);
    return id;
  }

  pickRelic(id: string): Result {
    if (this.status() !== 'ongoing' || !this.relicChoices.includes(id)) return fail('relic not offered');
    if (!this.relics.includes(id)) this.relics.push(id);
    this.relicChoices = [];
    return OK;
  }

  currentEvent(): EventDef | null {
    if (!this.at('event') || !this.eventId) return null;
    return EVENTS.find((e) => e.id === this.eventId) ?? EVENTS[0];
  }

  resolveEvent(choiceIndex: number): Result & { note?: string } {
    const ev = this.currentEvent();
    const choice = ev?.choices[choiceIndex];
    if (!ev || !choice) return fail('no event choice available');
    if (choice.costCoins) {
      const r = this.pay(choice.costCoins);
      if (!r.ok) return r;
    }
    const notes: string[] = [];
    if (choice.coins) {
      this.coins += choice.coins;
      notes.push(`+${choice.coins} coins`);
    }
    if (choice.relic) {
      const rid = this.grantRandomRelic(choiceIndex + 1);
      if (rid) notes.push(`Relic: ${RELICS[rid].name}`);
      else { this.coins += 25; notes.push('+25 coins'); }
    }
    if (choice.classPoints) {
      for (const ch of this.roster) if (!this.fallen.has(ch.id)) ch.classPoints += choice.classPoints;
      notes.push(`+${choice.classPoints} class point`);
    }
    if (choice.upgradeGear) {
      const gid = this.upgradeableGear()[0];
      if (gid) {
        this.gearLevels[gid] = (this.gearLevels[gid] ?? 0) + 1;
        notes.push(`${GEAR[gid].name} +${this.gearLevels[gid]}`);
      } else {
        this.coins += 15;
        notes.push('+15 coins');
      }
    }
    if (choice.salts) {
      if (!this.salts) {
        this.salts = true;
        notes.push('Smelling Salts');
      } else {
        this.coins += 10;
        notes.push('+10 coins');
      }
    }
    if (choice.risk) {
      this.risk += choice.risk;
      notes.push(`+${choice.risk} Threat`);
    }
    if (choice.treat) {
      const hurt = this.roster.filter((c) => !this.fallen.has(c.id) && this.injuries[c.id]);
      for (const c of hurt) {
        const id = this.injuries[c.id][0];
        this.heal(c.id, id);
        notes.push(`${c.name} got over: ${INJURIES[id].name}`);
      }
      if (!hurt.length) {
        this.coins += 10;
        notes.push('+10 coins');
      }
    }
    if (choice.injury) {
      const standing = this.activeIds.filter((id) => !this.fallen.has(id));
      const who = standing[Math.floor(makeRng(this.seed * 131 + this.area * 37 + this.index)() * standing.length)];
      const hurt = who && this.injure(who);
      if (hurt) notes.push(`${this.roster.find((c) => c.id === who)!.name}: ${INJURIES[hurt].name}`);
    }
    if (choice.gear) {
      const gid = this.findable()[0];
      if (gid) {
        this.loot.push(gid);
        notes.push(`Found ${GEAR[gid].name}`);
      } else {
        this.coins += 15;
        notes.push('+15 coins');
      }
    }
    this.eventId = null;
    this.advance();
    return { ok: true, note: `${ev.title}: ${notes.join(', ') || 'Done.'}` };
  }

  /** Take what is in the chest and walk on. Null when there is no chest here. */
  openTreasure(): { coins: number; gear?: string } | null {
    if (!this.at('treasure')) return null;
    const gear = this.findable()[0];
    if (gear) this.loot.push(gear);
    const coins = this.coinBonus(balance.treasureCoins);
    this.coins += coins;
    this.advance();
    return { coins, gear };
  }

  /** Preview the randomized recruit waiting at this node, or null if not at a recruit node. */
  peekRecruit(): Character | null {
    if (!this.at('recruit')) return null;
    const seed = this.seed * 53 + this.area * 1009 + this.index * 19 + this.roster.length;
    const recruit = generateRecruit(this.roster, seed, this.gone);
    // only joining uses the tree up, so looking or declining costs no fingerprint
    recruit.tree = rollTree(recruit, seed, new Set(this.prints), this.roster);
    const party = this.roster.filter((c) => this.activeIds.includes(c.id) && !this.fallen.has(c.id));
    const average = Math.floor(party.reduce((n, c) => n + levelOf(c), 0) / (party.length || 1));
    this.growTo(recruit, Math.max(1, average - 1));
    return recruit;
  }

  /** Starts a character at this level, rolling the growth of each one on the way. */
  private growTo(ch: Character, level: number): void {
    ch.growthSeed = this.seed;
    ch.exp = 0;
    ch.gains = {};
    gainExp(ch, (level - 1) * balance.exp.step);
  }

  /** Saves from before levels or grown stats: gives the roster whichever it lacks, the same way every time. */
  catchUp(): void {
    for (const ch of this.roster) {
      if (typeof ch.gains === 'object' && ch.gains) continue;
      const exp = ch.exp;
      const known = typeof exp === 'number' && exp >= 0;
      this.growTo(ch, known ? levelOf(ch) : Math.max(1, this.enemyLevel() - 1));
      if (known) ch.exp = exp;
    }
  }

  /** Accept or decline the recruit. Returns the new member, or null if declined. */
  resolveRecruit(accept: boolean): Character | null {
    const candidate = this.peekRecruit();
    if (!candidate) return null;
    this.advance();
    if (!accept) return null;
    this.roster.push(candidate);
    this.prints.push(fingerprint(candidate.tree!));
    return candidate;
  }

  /** Builds the fight for the current node from the living members of the active party. */
  /** The hand-made place of the fight at this node, if its theme has any. */
  private core(): Core | undefined {
    const kind = this.current().kind;
    if (kind !== 'combat' && kind !== 'boss') return undefined;
    const fought = this.path.slice(0, -1).filter((i) => this.nodes[i].kind === 'combat').length;
    return pickCore(this.theme, this.seed, this.area, fought, kind === 'boss');
  }

  placeName(): string | null {
    return this.core()?.name ?? null;
  }

  startCombat(): Result {
    if (this.status() !== 'ongoing') return fail('the run is over');
    if (this.ways.length) return fail('choose a way first');
    const node = this.current();
    if (node.kind !== 'combat' && node.kind !== 'boss') return fail('no fight here');
    if (this.combat) return fail('a fight is already going');
    const enc = ENCOUNTERS[node.encounter!];
    const rng = makeRng(this.seed * 31 + this.area * 100 + this.index);
    const core = this.core();
    const map = generateMap(THEMES[this.theme], enc.size, rng, enc.boss, core);
    this.landmark = core && map.landmark ? { id: core.id, pos: map.landmark } : null;
    const grid = parseMap(map.rows, undefined, map.heights);
    const party = this.activeIds.filter((id) => !this.fallen.has(id)).map((id) => this.roster.find((c) => c.id === id)!);
    if (party.length === 0) return fail('nobody in the party can fight');
    if (party.length > grid.spawns.party.length) return fail('map has too few party spawns');
    const opts = this.statOpts();
    const foes = this.foes();
    const threat = this.threat();
    this.fight = { threat: threat.total, tier: threat.tier, curio: threat.tier >= balance.threat.minibossTier, elite: foes.some((f) => f.rank), foes: foes.map((f) => f.type) };
    const level = this.enemyLevel();
    const units: Unit[] = [
      ...party.map((ch, i): Unit => {
        const injuries = this.injuries[ch.id] ?? [];
        const u: Unit = { ...toUnit(ch, { ...grid.spawns.party[i] }, 'party', opts), injuries, fragile: this.fragile.has(ch.id) };
        const bonds = party.flatMap((o) => {
          const { rank, ability } = bondOf(this.bonds, ch.id, o.id);
          return o !== ch && rank ? [{ id: o.id, rank, ...(ability ? { ability } : {}) }] : [];
        });
        if (bonds.length) u.bonds = bonds;
        return injuries.includes('head') ? { ...u, acted: true, status: { dazed: 1 } } : u;
      }),
      ...foes.map(({ type, rank }, i): Unit => foeUnit(type, `${type}${i + 1}`, grid.spawns.enemy[i], level, threat.tier, rank)),
    ];
    // the first foe leads: the boss, or the leader of a fight that names one
    const goalRng = makeRng(this.seed * 53 + this.area * 100 + this.index + 17);
    const civilians = enc.goal === 'rescue' ? civilianTiles(grid, map.props.map((p) => ({ x: p.x, y: p.y })), enc.civilians ?? 0, goalRng) : [];
    const goal: Goal = enc.goal === 'leader' ? { kind: 'leader', id: `${foes[0].type}1` }
      : enc.goal === 'survive' ? { kind: 'survive', turns: balance.surviveTurns }
      : enc.goal === 'escape' ? { kind: 'escape', tiles: exitTiles(grid) }
      : enc.goal === 'rescue' ? { kind: 'rescue', total: civilians.length }
      : { kind: 'defeat' };
    const waves = (enc.waves ?? []).map((w) => ({ turn: w.turn, units: w.enemies.map((t) => castFor(this.theme, t)).map((type, i) => foeUnit(type, `t${w.turn}${type}${i + 1}`, { x: 0, y: 0 }, level, threat.tier)) }));
    const props = [
      ...map.props.map((p, i) => ({ id: `prop${i}`, kind: p.kind, pos: { x: p.x, y: p.y } })),
      ...civilians.map((pos, i): Prop => ({ id: `civilian${i + 1}`, kind: 'civilian', pos })),
    ];
    const meal: DishEffect = this.meal ? mealEffect(this.meal) : {};
    const combatMods = {
      wallSlamBonus: this.relics.reduce((sum, id) => sum + (RELICS[id]?.wallSlamBonus ?? 0), 0) + party.reduce((sum, ch) => sum + universalPartySlam(ch), 0) + (meal.wallSlamBonus ?? 0),
      koHeal: this.relics.reduce((sum, id) => sum + (RELICS[id]?.koHeal ?? 0), 0) + (meal.koHeal ?? 0),
    };
    this.combat = createCombat(grid, units, props, { ...combatMods, goal, waves, seed: this.seed * 97 + this.area * 1009 + this.index * 13 + 3 });
    if (enc.tideIn) {
      // The place's own low tiles, else two free floor tiles as close to the middle column as chance allows.
      const mid = Math.floor(enc.size / 2);
      const tiles = map.tide?.filter((p) => this.combat!.isFree(p)) ?? grid.tiles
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
    this.lastDrops = [];
    const c = this.combat;
    if (!c) throw new Error('no fight to finish');
    if (c.outcome() !== outcome) throw new Error(`fight is ${c.outcome()}, not ${outcome}`);
    const members = c.units.filter((u) => u.side === 'party').map((u) => ({ unit: u, ch: this.roster.find((x) => x.id === u.id)! }));
    const felled = members.filter(({ unit }) => unit.hp <= 0 && !(outcome === 'won' && unit.downed)).map(({ unit }) => unit.id);
    // Casual: whoever is down after a won fight is back for the next one, with no injury and no EXP.
    const casualWin = this.mode === 'casual' && outcome === 'won';
    if (!casualWin) for (const id of felled) this.fallen.add(id);
    for (const e of c.events) {
      const ch = this.roster.find((x) => x.id === e.unitId);
      if (!ch) continue;
      if (e.event === 'skill_used' && e.skillId) recordSkillUse(ch, e.skillId);
      if (e.event === 'maimed' && !casualWin) this.injure(ch.id);
      // every deed counts in ch.events, so the hidden nodes can open on it
      this.discovered.push(...recordEvent(ch, e.event).map((classId) => ({ charId: ch.id, classId })));
    }
    for (const [key, turns] of Object.entries(c.sideBySide)) {
      const [a, b] = key.split('|');
      addPoints(this.bonds, a, b, Math.min(turns * balance.bonds.turnPoints, balance.bonds.fightCap));
    }
    this.combat = null;
    if (outcome === 'lost') {
      this.lost = true;
      this.lastWinners = [];
      return;
    }
    this.rest(members.map(({ ch }) => ch.id));
    this.lastWinners = members.filter(({ unit }) => unit.hp > 0 || unit.downed).map(({ ch }) => ch.id);
    const extraPts = this.relics.reduce((sum, id) => sum + (RELICS[id]?.extraClassPoints ?? 0), 0);
    for (const id of this.lastWinners) {
      const winner = this.roster.find((x) => x.id === id)!;
      winner.classPoints += extraPts;
      this.wins[id] = (this.wins[id] ?? 0) + 1;
    }
    const enemyLevel = this.enemyLevel();
    const expPct = c.leaderSniped() ? balance.exp.leaderSnipePct : 100;
    for (const ch of this.roster) {
      if (this.fallen.has(ch.id) || felled.includes(ch.id)) continue;
      const own = c.events.filter((e) => e.unitId === ch.id);
      const count = (event: string) => own.filter((e) => e.event === event).length;
      const pool = masteryPool(ch);
      awardFight(ch, enemyLevel, this.lastWinners.includes(ch.id) ? { takedowns: count('takedown'), skillUses: count('skill_used') } : null, expPct);
      fillMastery(ch, pool);
    }
    const wasBoss = this.current().kind === 'boss';
    const { threat, tier, curio, elite } = this.fight;
    for (const ch of this.roster.filter((x) => this.lastWinners.includes(x.id))) {
      const form = currentForm(ch);
      if (!form || !elite) continue;
      const earned = [featId('elite', form), ...(tier >= balance.promotion.legendaryThreatTier ? [featId('high', form)] : [])];
      this.feats[ch.id] = [...new Set([...(this.feats[ch.id] ?? []), ...earned])];
    }
    this.renown += wasBoss ? balance.renown.boss : elite ? balance.renown.elite : balance.renown.win;
    const gain = (id: string) => { this.materials[id] = (this.materials[id] ?? 0) + 1; };
    if (wasBoss) gain('boss_core');
    if (elite) {
      gain('elite_crest');
      this.coins += balance.threat.eliteCoins;
    }
    if (curio && (wasBoss || elite)) gain('curio_essence');
    if (this.current().elite) this.risk += balance.threat.eliteRisk;
    this.peakThreat = Math.max(this.peakThreat, threat);
    this.coins += this.coinBonus(balance.coins[this.current().encounter!] ?? 0);
    for (const id of dropsOf(this.theme, this.fight.foes, wasBoss ? this.area : undefined)) {
      if (addStock(this.pantry, id, this.pantrySize())) this.lastDrops.push(INGREDIENTS[id].name);
    }
    if (wasBoss && this.area + 1 < balance.run.areas) {
      const pool = Object.keys(RELICS).filter((id) => !this.relics.includes(id));
      const rng = makeRng(this.seed * 89 + this.area * 307 + this.relics.length);
      const picked: string[] = [];
      while (picked.length < 3 && pool.length) {
        picked.push(...pool.splice(Math.floor(rng() * pool.length), 1));
      }
      this.relicChoices = picked;
    }
    // With a smoke bomb in hand, stop before the next node even if only one way leads on.
    if (this.smokeBomb && !wasBoss) this.ways = this.current().next ?? [];
    else this.advance();
  }

  /** Plain JSON snapshot of an ongoing run, or null once finished. */
  snapshot(): RunSnapshot | null {
    if (this.status() !== 'ongoing') return null;
    return {
      version: RUN_SNAPSHOT_VERSION,
      seed: this.seed,
      area: this.area,
      index: this.index,
      path: [...this.path],
      ways: [...this.ways],
      coins: this.coins,
      stock: [...this.stock],
      loot: [...this.loot],
      activeIds: [...this.activeIds],
      fallen: [...this.fallen],
      wins: { ...this.wins },
      lastWinners: [...this.lastWinners],
      discovered: this.discovered.map((d) => ({ ...d })),
      relics: [...this.relics],
      relicChoices: [...this.relicChoices],
      gearLevels: { ...this.gearLevels },
      eventId: this.eventId,
      renown: this.renown,
      materials: { ...this.materials },
      smokeBomb: this.smokeBomb,
      salts: this.salts,
      saltsForSale: this.saltsForSale,
      revives: { ...this.revives },
      injuries: structuredClone(this.injuries),
      fragile: [...this.fragile],
      splint: this.splint,
      splintForSale: this.splintForSale,
      medicReady: this.medicReady,
      rested: { ...this.rested },
      risk: this.risk,
      peakThreat: this.peakThreat,
      feats: structuredClone(this.feats),
      mode: this.mode,
      pantry: this.pantry.map((s) => ({ ...s })),
      pantryBase: this.pantryBase,
      meal: this.meal ? { ...this.meal } : null,
      lastDish: this.lastDish,
      streak: this.streak,
      home: { ...this.home },
      tentReady: this.tentReady,
      harvest: [...this.harvest],
      satDown: this.satDown,
    };
  }

  /** Applies a validated snapshot onto this Run instance. */
  applySnapshot(snap: RunSnapshot): void {
    this.area = snap.area;
    this.nodes = this.areas[snap.area];
    this.index = snap.index;
    this.path = [...snap.path];
    this.ways = [...snap.ways];
    this.coins = snap.coins;
    this.stock = [...snap.stock];
    this.loot = [...snap.loot];
    this.activeIds = [...snap.activeIds];
    this.fallen = new Set(snap.fallen);
    this.wins = { ...snap.wins };
    this.lastWinners = [...snap.lastWinners];
    this.discovered = snap.discovered.map((d) => ({ ...d }));
    this.relics = [...(snap.relics ?? [])];
    this.relicChoices = [...(snap.relicChoices ?? [])];
    this.gearLevels = { ...(snap.gearLevels ?? {}) };
    this.eventId = snap.eventId ?? null;
    this.renown = snap.renown ?? 0;
    this.materials = { ...(snap.materials ?? {}) };
    this.smokeBomb = snap.smokeBomb ?? false;
    this.salts = snap.salts ?? false;
    this.saltsForSale = snap.saltsForSale ?? this.current()?.kind === 'shop';
    this.revives = { ...(snap.revives ?? {}) };
    this.injuries = structuredClone(snap.injuries ?? {});
    this.fragile = new Set(snap.fragile ?? []);
    this.splint = snap.splint ?? false;
    this.splintForSale = snap.splintForSale ?? this.current()?.kind === 'shop';
    this.medicReady = snap.medicReady ?? false;
    this.rested = { ...(snap.rested ?? {}) };
    this.risk = snap.risk ?? 0;
    this.peakThreat = snap.peakThreat ?? 0;
    this.feats = structuredClone(snap.feats ?? {});
    this.mode = snap.mode === 'classic' || snap.mode === 'casual' ? snap.mode : undefined;
    this.pantry = (snap.pantry ?? []).map((s) => ({ ...s }));
    this.pantryBase = snap.pantryBase ?? COOKING.pantry.base;
    this.meal = snap.meal ? { ...snap.meal } : null;
    this.lastDish = snap.lastDish ?? '';
    this.streak = snap.streak ?? 0;
    this.home = { ...(snap.home ?? noHome()) };
    this.tentReady = snap.tentReady ?? false;
    this.harvest = [...(snap.harvest ?? [])];
    this.satDown = snap.satDown ?? false;
    this.combat = null;
    this.lost = false;
    this.extracted = false;
    this.settled = false;
  }
}

/** Rebuilds an ongoing Run from a validated snapshot and the saved roster. */
export function restoreRun(roster: Character[], snap: RunSnapshot): Run {
  const run = new Run(roster, snap.seed);
  run.applySnapshot(snap);
  run.catchUp();
  return run;
}

/**
 * Begins a run with the persistent roster (the same Character objects are changed in place).
 * Everyone resets to their usual class with no gear, then gets what `plan` (from `readPlan`) says.
 */
export function startRun(roster: Character[], seed?: number, plan?: StartPlan & { cost: number }, mode?: RunMode): Run {
  for (const ch of roster) {
    const pick = plan?.classes[ch.id];
    const form = pick ? FORMS[pick] : undefined;
    const classId = form?.base ?? pick ?? defaultClassFor(ch.sprite);
    ch.classId = classId;
    ch.learned = startSkills(classId);
    ch.loadout = [];
    ch.classPoints = 0;
    ch.progress = {};
    ch.exp = 0;
    ch.classExp = {};
    ch.evolvedClass = null;
    ch.forms = form ? formPath(ch, form.id) : [];
    ch.gear = {};
    if (!ch.discovered.includes(classId)) ch.discovered.push(classId);
    // only what can still be carried is remembered; the old slot is folded into the choice
    ch.mastery = chosenMastery(ch);
    ch.inherited = null;
  }
  const run = new Run(roster, seed);
  run.mode = mode;
  for (const ch of roster) {
    ch.gains = {};
    ch.growthSeed = run.seed;
  }
  if (plan) run.pack(plan);
  return run;
}
