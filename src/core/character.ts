import { CLASSES, SKILLS } from '../data/classes';
import { balance } from '../data/balance';
import { GEAR } from '../data/gear';
import { RELICS } from '../data/relics';
import { TRAITS } from '../data/traits';
import { UNIVERSAL } from '../data/universal';
import { activeSkills, defaultClassFor, loadout, startSkills } from './classes';
import type { Pos } from './grid';
import { fail, OK } from './types';
import type { Result, Side, StatMods, Stats, Unit } from './types';

export type Attr = 'tubuh' | 'tenaga' | 'kelincahan' | 'akal' | 'nyali' | 'bakat';
export type GearSlot = 'tool' | 'clothes' | 'charm';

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
  gear: Partial<Record<GearSlot, string>>;
  // class system (Task 6)
  discovered: string[];
  events: Record<string, number>;
  learned: string[];
  /** Learned skills taken into fights, oldest first; read it through `loadout` in classes.ts. */
  loadout?: string[];
  classPoints: number;
  skillUses: Record<string, number>;
  inherited: string | null;
  /** Class id when evolved to its apex form (null/undefined otherwise). */
  evolvedClass?: string | null;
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

export function spendUniversalPoint(ch: Character, nodeId: string): Result {
  const node = UNIVERSAL[nodeId];
  if (!node) return fail('no such upgrade');
  if ((ch.universal[nodeId] ?? 0) >= node.maxLevel) return fail('upgrade is at its level cap');
  if (ch.universalPoints < 1) return fail('no universal point');
  ch.universal[nodeId] = (ch.universal[nodeId] ?? 0) + 1;
  ch.universalPoints -= 1;
  return OK;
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

export type StatOptions = { gearLevels?: Record<string, number>; relics?: string[] };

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

/** Everything that shapes a character in combat: attributes, upgrades, class, gear, and run relics. */
export function effectiveStats(ch: Character, opts: StatOptions = {}): Stats {
  const a = ch.attrs;
  const s: Stats = {
    maxHp: balance.baseHp + a.tubuh * balance.hpPerTubuh,
    move: balance.moveRange + Math.floor(a.kelincahan / 5),
    damage: Math.floor(a.tenaga / 3),
    shove: Math.floor(a.tenaga / 4),
    throwBonus: Math.floor(a.akal / 3),
    resist: Math.floor(a.nyali / 3),
    masteryWins: balance.masteryWins - Math.floor(a.bakat / 4),
    reflect: false,
  };
  for (const [id, level] of Object.entries(ch.universal)) add(s, UNIVERSAL[id]?.perLevel, level);
  add(s, CLASSES[ch.classId].mods);
  if (ch.evolvedClass === ch.classId) add(s, CLASSES[ch.classId].evolution?.mods);
  add(s, TRAITS[ch.trait]?.mods);
  for (const id of loadout(ch).passives) {
    const eff = SKILLS[id].effect;
    if (eff.kind === 'passive' && !('when' in eff)) add(s, { maxHp: eff.hp, move: eff.move, damage: eff.dmg });
  }
  for (const id of Object.values(ch.gear)) {
    const g = GEAR[id];
    add(s, upgradedGearMods(id, opts.gearLevels?.[id] ?? 0));
    if (g.fits === ch.classId) add(s, g.bonus);
  }
  for (const rid of opts.relics ?? []) add(s, RELICS[rid]?.mods);
  s.maxHp = Math.max(1, s.maxHp);
  s.move = Math.max(1, s.move);
  return s;
}

/** A combat unit for this character, at full health, with its stats and usable skills. */
export function toUnit(ch: Character, pos: Pos, side: Side = 'party', opts: StatOptions = {}): Unit {
  const s = effectiveStats(ch, opts);
  const tactics = loadout(ch).passives.flatMap((id) => {
    const eff = SKILLS[id].effect;
    return eff.kind === 'passive' && 'when' in eff ? [{ when: eff.when, dmg: eff.dmg }] : [];
  });
  return {
    id: ch.id, sprite: ch.sprite ?? ch.id, side, pos, hp: s.maxHp, maxHp: s.maxHp, moved: false, acted: false,
    skills: activeSkills(ch), tactics, move: s.move, damage: s.damage, shove: s.shove, throwBonus: s.throwBonus,
    resist: s.resist, reflect: s.reflect, status: {}, ...TRAITS[ch.trait]?.unit,
  };
}
