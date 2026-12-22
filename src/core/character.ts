import { CLASSES, SKILLS } from '../data/classes';
import { balance } from '../data/balance';
import { GEAR } from '../data/gear';
import { RELICS } from '../data/relics';
import type { DishEffect } from '../data/cooking';
import { TRAITS } from '../data/traits';
import { PERSONALS } from '../data/trees';
import { activeSkills, defaultClassFor, loadout, startSkills } from './classes';
import { formChain } from './forms';
import { gainsOf } from './growth';
import type { Pos } from './grid';
import { levelOf } from './progress';
import { universalMods, universalUnit } from './universal';
import type { TreeIds } from './treegen';
import { fail, OK } from './types';
import type { Result, Side, StatKey, StatMods, Stats, Unit, UnitChange } from './types';

export type Attr = 'tubuh' | 'tenaga' | 'kelincahan' | 'akal' | 'nyali' | 'bakat';
export type GearSlot = 'tool' | 'clothes' | 'charm';

/** What a character has in a class it has left; read it through `progressOf` in classes.ts. */
export type ClassProgress = { learned: string[]; loadout?: string[]; classPoints: number };

export type Character = {
  id: string;
  name: string;
  /** Sprite folder name (defaults to `id` for legacy saves; randomized characters share from CREW_SPRITES). */
  sprite?: string;
  attrs: Record<Attr, number>;
  trait: string;
  classId: string;
  /** Level of each universal tree node. */
  universal: Record<string, number>;
  /** Unspent universal tree points. */
  universalPoints: number;
  /** The skill tree this character was given (Task 3): its personal skill, three branches and hidden node. */
  tree?: TreeIds;
  gear: Partial<Record<GearSlot, string>>;
  // class system (Task 6)
  discovered: string[];
  events: Record<string, number>;
  learned: string[];
  /** Learned skills taken into fights, oldest first; read it through `loadout` in classes.ts. */
  loadout?: string[];
  classPoints: number;
  /** The classes left this run, by class id. `learned`, `loadout` and `classPoints` above are the current one. */
  progress?: Record<string, ClassProgress>;
  /** Totals earned this run, missing on older saves; read them through `levelOf` and `classRank` in progress.ts. */
  exp?: number;
  classExp?: Record<string, number>;
  /** Stats grown this run and the seed of their rolls; read `gains` through `gainsOf` in growth.ts. */
  gains?: Partial<Record<StatKey, number>>;
  growthSeed?: number;
  skillUses: Record<string, number>;
  /** The one inherited skill of older saves, read as the first mastery choice until a choice is stored. */
  inherited: string | null;
  /** Mastery skills chosen at camp; some may not work now, so read them through `loadout`. */
  mastery?: string[];
  /** Class id when evolved to its apex form (null/undefined otherwise). */
  evolvedClass?: string | null;
  /** Evolved forms taken this run, first to last; read them through `formChain` in forms.ts. */
  forms?: string[];
  // these last: fights won per form, forms mastered, and recipes owned
  formWins?: Record<string, number>;
  masteredForms?: string[];
  recipes?: string[];
  // mastery (Task 9): combats won per class, and the classes mastered
  classWins: Record<string, number>;
  mastered: string[];
};

export function newCharacter(id: string, name: string, over: Partial<Character> = {}): Character {
  const baseClass = over.classId ?? defaultClassFor(over.sprite);
  return {
    id,
    name,
    attrs: { tubuh: 1, tenaga: 1, kelincahan: 1, akal: 1, nyali: 1, bakat: 1 },
    trait: '',
    classId: baseClass,
    universal: {},
    universalPoints: 0,
    gear: {},
    discovered: [baseClass],
    events: {},
    learned: startSkills(baseClass),
    classPoints: 0,
    skillUses: {},
    inherited: null,
    evolvedClass: null,
    classWins: {},
    mastered: [],
    ...over,
  };
}

export function equip(ch: Character, gearId: string): Result {
  const gear = GEAR[gearId];
  if (!gear) return fail('no such gear');
  if (ch.gear[gear.slot]) return fail('slot is taken');
  ch.gear[gear.slot] = gearId;
  return OK;
}

function add(s: Stats, m: StatMods = {}, times = 1) {
  s.maxHp += (m.maxHp ?? 0) * times;
  s.move += (m.move ?? 0) * times;
  s.damage += (m.damage ?? 0) * times;
  s.shove += (m.shove ?? 0) * times;
  s.throwBonus += (m.throwBonus ?? 0) * times;
  s.resist += (m.resist ?? 0) * times;
  s.masteryWins += (m.masteryWins ?? 0) * times;
  s.reflect = s.reflect || !!m.reflect;
}

export type StatOptions = { gearLevels?: Record<string, number>; relics?: string[]; meal?: DishEffect };

/** Gear mods scaled by upgrade level (+1/+2): each positive numeric mod gets +level, or +2*level HP if reflect-only. */
export function upgradedGearMods(gearId: string, level = 0): StatMods {
  const base = GEAR[gearId]?.mods ?? {};
  if (level <= 0) return base;
  const out: StatMods = { ...base };
  let boosted = false;
  for (const key of ['maxHp', 'move', 'damage', 'shove', 'throwBonus', 'resist'] as const) {
    if ((out[key] ?? 0) > 0) {
      out[key] = (out[key] ?? 0) + level;
      boosted = true;
    }
  }
  if (!boosted) out.maxHp = (out.maxHp ?? 0) + level * 2;
  return out;
}

/** The equipped passives: every one of the class, and those carried from mastery. */
function passiveEffects(ch: Character) {
  const { passives, mastery } = loadout(ch);
  type Passive = Extract<(typeof SKILLS)[string]['effect'], { kind: 'passive' }>;
  const of = (ids: string[]) => ids.map((id) => SKILLS[id].effect).filter((e): e is Passive => e.kind === 'passive');
  return { own: of(passives), carried: of(mastery) };
}

/** Everything that shapes a character in combat: attributes, upgrades, class, gear, and run relics. */
export function effectiveStats(ch: Character, opts: StatOptions = {}): Stats {
  const a = ch.attrs;
  const gains = gainsOf(ch);
  const grown = (key: Exclude<StatKey, 'hp'>, base: number) => base + (CLASSES[ch.classId].stats?.[key] ?? 0) + (gains[key] ?? 0);
  const s: Stats = {
    maxHp: balance.baseHp + a.tubuh * balance.hpPerTubuh + (gains.hp ?? 0),
    str: grown('str', a.tenaga),
    mag: grown('mag', a.akal),
    dex: grown('dex', a.akal),
    spd: Math.max(0, grown('spd', a.kelincahan)),
    lck: grown('lck', a.bakat),
    def: grown('def', Math.floor(a.tubuh / 2)),
    res: grown('res', Math.floor(a.nyali / 2)),
    move: balance.moveRange + Math.floor(a.kelincahan / 5),
    damage: 0,
    shove: Math.floor(a.tenaga / 4),
    throwBonus: Math.floor(a.akal / 3),
    resist: Math.floor(a.nyali / 3),
    masteryWins: balance.masteryWins - Math.floor(a.bakat / 4),
    reflect: false,
  };
  const uni = universalMods(ch, levelOf(ch));
  add(s, uni);
  s.def += uni.def ?? 0;
  add(s, CLASSES[ch.classId].mods);
  if (ch.evolvedClass === ch.classId) add(s, CLASSES[ch.classId].evolution?.mods);
  for (const f of formChain(ch)) add(s, f.mods);
  add(s, TRAITS[ch.trait]?.mods);
  const { own, carried } = passiveEffects(ch);
  const flat = (e: (typeof own)[number]) => ('when' in e ? {} : { maxHp: e.hp, move: e.move, damage: e.dmg });
  for (const e of own) add(s, flat(e));
  // flat bonuses from mastery slots do not stack: the largest of each counts
  const best = (key: 'maxHp' | 'move' | 'damage') => Math.max(0, ...carried.map((e) => flat(e)[key] ?? 0));
  add(s, { maxHp: best('maxHp'), move: best('move'), damage: best('damage') });
  for (const id of Object.values(ch.gear)) {
    const g = GEAR[id];
    add(s, upgradedGearMods(id, opts.gearLevels?.[id] ?? 0));
    if (g.fits === ch.classId) add(s, g.bonus);
  }
  for (const rid of opts.relics ?? []) add(s, RELICS[rid]?.mods);
  // a meal: the primary stats never drop below 0; the rest go through `add` like any other source
  const meal = opts.meal?.mods ?? {};
  add(s, meal);
  for (const k of ['str', 'mag', 'dex', 'spd', 'lck', 'def', 'res'] as const) s[k] = Math.max(0, s[k] + (meal[k] ?? 0));
  s.maxHp = Math.max(1, s.maxHp);
  s.move = Math.min(balance.statLimits.move, Math.max(1, s.move));
  s.masteryWins = Math.max(balance.statLimits.masteryWins, s.masteryWins);
  return s;
}

/** A combat unit for this character, at full health, with its stats and usable skills. */
export function toUnit(ch: Character, pos: Pos, side: Side = 'party', opts: StatOptions = {}): Unit {
  const s = effectiveStats(ch, opts);
  const trait = TRAITS[ch.trait]?.unit;
  const { own, carried } = passiveEffects(ch);
  const passives = own.concat(carried).map((eff): UnitChange =>
    'when' in eff ? { tactics: [{ when: eff.when, dmg: eff.dmg }] } : (eff.unit ?? {}));
  const changes: UnitChange[] = [...passives, ...formChain(ch).map((f) => f.unit ?? {}), universalUnit(ch), trait ?? {}];
  const sum = (key: 'aid' | 'wellBonus' | 'frail' | 'backstab' | 'triage' | 'regen' | 'restless' | 'throwDamage') => changes.reduce((n, u) => n + (u[key] ?? 0), 0);
  const personal = ch.tree && PERSONALS[ch.tree.personal];
  return {
    ...(personal && { personal: { name: personal.name, when: personal.when, what: personal.what } }),
    backstab: sum('backstab'), triage: sum('triage'), regen: sum('regen'), restless: sum('restless'),
    rooted: changes.some((u) => u.rooted), dryFeet: changes.some((u) => u.dryFeet),
    holdLine: changes.some((u) => u.holdLine), kickOff: changes.some((u) => u.kickOff), wetStep: changes.some((u) => u.wetStep),
    undertow: changes.some((u) => u.undertow), rescue: changes.some((u) => u.rescue), hitAndRun: changes.some((u) => u.hitAndRun), poisonHeal: changes.some((u) => u.poisonHeal),
    luckyBreak: changes.some((u) => u.luckyBreak), throwDamage: sum('throwDamage'),
    id: ch.id, sprite: ch.sprite ?? ch.id, side, pos, hp: s.maxHp, maxHp: s.maxHp, moved: false, acted: false,
    level: levelOf(ch), str: s.str, mag: s.mag, dex: s.dex, spd: s.spd, lck: s.lck, def: s.def, res: s.res,
    skills: activeSkills(ch), tactics: changes.flatMap((u) => u.tactics ?? []), aid: sum('aid'), immune: changes.flatMap((u) => u.immune ?? []), move: s.move, damage: s.damage, shove: s.shove, throwBonus: s.throwBonus,
    resist: s.resist, reflect: s.reflect || changes.some((u) => u.reflect), status: {}, ...trait,
    wellBonus: sum('wellBonus'), frail: sum('frail'), rule: changes.find((u) => u.rule)?.rule, tags: CLASSES[ch.classId].tags,
  };
}
