import { CLASSES, SKILLS } from '../data/classes';
import { balance } from '../data/balance';
import type { Character } from './character';
import { currentForm, formChain } from './forms';
import type { Effect } from './skillfx';
import { fail, OK } from './types';
import type { Result, StatMods } from './types';

export type SkillDef = {
  id: string;
  name: string;
  effect: Effect;
  /** Known as soon as the class is taken. */
  start?: boolean;
  /** Every one of these must be learned first. */
  requires?: string[];
  /** At least one of these must be learned first. */
  requiresAny?: string[];
  /** The tree forks once: learning one branch locks out the others. */
  branch?: 'a' | 'b' | 'c';
  /** Part of the passive line beside the main tree. */
  side?: boolean;
  ultimate?: boolean;
};
export type EvolutionDef = { name: string; mods: StatMods; skill: SkillDef };

export type ClassDef = {
  id: string;
  role: string;
  unlock: { event: string; count: number };
  unlockHint: string;
  /** Can treat one injury at each camp. */
  medic?: boolean;
  /** Sprites that start in this class by default instead of Civilian. */
  innateFor?: string[];
  skills: SkillDef[];
  weakness: string;
  /** The weakness as numbers, when it has any. */
  mods?: StatMods;
  /** The single evolution of a class that has no forms in data/forms.ts yet. */
  evolution?: EvolutionDef;
};

export const SPRITE_DEFAULT_CLASS: Record<string, string> = {
  android: 'android',
  mech: 'mech',
  big_mech_suit: 'juggernaut',
};

export const defaultClassFor = (sprite?: string): string => (sprite && SPRITE_DEFAULT_CLASS[sprite]) || 'civilian';

/** Counts progress toward unlocking a class for `ch`. */
export function unlockProgress(ch: Character, classId: string): { done: number; need: number; unlocked: boolean } {
  const c = CLASSES[classId];
  const unlocked = ch.discovered.includes(classId);
  if (!c || c.unlock.count <= 0 || (c.innateFor && !unlocked)) return { done: 0, need: 0, unlocked };
  const raw = ch.events[c.unlock.event] ?? 0;
  return { done: unlocked ? c.unlock.count : Math.min(raw, c.unlock.count), need: c.unlock.count, unlocked };
}

export type LiveUnlockUpdate = { classId: string; done: number; need: number; justUnlocked: boolean };

/** Tracks incremental unlock progress for `ch` from new combat events without mutating `ch`. */
export function liveUnlockUpdates(
  ch: Character,
  combatEvents: { unitId: string; event: string }[],
  fromIndex: number,
): LiveUnlockUpdate[] {
  const counts: Record<string, number> = { ...ch.events };
  for (let i = 0; i < fromIndex && i < combatEvents.length; i++) {
    const e = combatEvents[i];
    if (e.unitId === ch.id) counts[e.event] = (counts[e.event] ?? 0) + 1;
  }
  const updates: LiveUnlockUpdate[] = [];
  for (let i = fromIndex; i < combatEvents.length; i++) {
    const e = combatEvents[i];
    if (e.unitId !== ch.id) continue;
    const next = (counts[e.event] ?? 0) + 1;
    counts[e.event] = next;
    for (const c of Object.values(CLASSES)) {
      if (c.unlock.event === e.event && c.unlock.count > 0 && !ch.discovered.includes(c.id) && next <= c.unlock.count) {
        updates.push({ classId: c.id, done: next, need: c.unlock.count, justUnlocked: next === c.unlock.count });
      }
    }
  }
  return updates;
}

export const startSkills = (classId: string) => CLASSES[classId].skills.filter((s) => s.start).map((s) => s.id);

/** Counts an event; returns the ids of classes this character has just discovered. */
export function recordEvent(ch: Character, event: string): string[] {
  ch.events[event] = (ch.events[event] ?? 0) + 1;
  const found = Object.values(CLASSES)
    .filter((c) => c.unlock.event === event && ch.events[event] >= c.unlock.count && !ch.discovered.includes(c.id))
    .map((c) => c.id);
  ch.discovered.push(...found);
  return found;
}

/** Class tree points earned for each combat the character wins. */
export function awardClassPoint(ch: Character): void {
  ch.classPoints += balance.classPointsPerWin;
}

const isPassive = (id: string) => SKILLS[id].effect.kind === 'passive';

/**
 * What the character takes into a fight: the class core always, then up to the slots for other skills and for passives.
 * Entries that are not learned are skipped; without a stored choice the newest skills are taken.
 */
export function loadout(ch: Character): { core: string[]; flex: string[]; passives: string[] } {
  const start = startSkills(ch.classId);
  // an evolved form puts its own skill in the place of the class core
  const evolved = formChain(ch).filter((f) => f.core).at(-1)?.core;
  const core = evolved ? [evolved.id] : start.filter((id) => ch.learned.includes(id));
  const ids = [...new Set(ch.loadout ?? ch.learned)].filter((id) => SKILLS[id] && ch.learned.includes(id) && !start.includes(id));
  return {
    core,
    flex: ids.filter((id) => !isPassive(id)).slice(-balance.slots.flex),
    passives: ids.filter(isPassive).slice(-balance.slots.passives),
  };
}

/** A skill just learned goes straight in; `loadout` drops the oldest of its kind when that is one too many. */
function takeUp(ch: Character, skillId: string): void {
  const { flex, passives } = loadout(ch);
  ch.learned.push(skillId);
  ch.loadout = [...flex, ...passives, skillId];
  const now = loadout(ch);
  ch.loadout = [...now.flex, ...now.passives];
}

/** Take a learned skill out of its slot, or put it into a free one. */
export function toggleSkill(ch: Character, skillId: string): Result {
  const { core, flex, passives } = loadout(ch);
  if (core.includes(skillId)) return fail('the class core is always equipped');
  if (!ch.learned.includes(skillId)) return fail('skill is not learned');
  const all = [...flex, ...passives];
  if (all.includes(skillId)) {
    ch.loadout = all.filter((id) => id !== skillId);
    return OK;
  }
  const [used, slots] = isPassive(skillId) ? [passives.length, balance.slots.passives] : [flex.length, balance.slots.flex];
  if (used >= slots) return fail('no free slot: take something out first');
  ch.loadout = [...all, skillId];
  return OK;
}

/** Every skill the character can learn now: its class tree and those of the forms it has taken. */
const openTree = (ch: Character): SkillDef[] => [...CLASSES[ch.classId].skills, ...formChain(ch).flatMap((f) => f.skills)];

/** Why the tree does not allow this skill yet, points aside. */
function blocked(ch: Character, skill: SkillDef): 'closed' | 'locked' | null {
  const tree = openTree(ch);
  if (skill.branch && tree.some((s) => s.branch && s.branch !== skill.branch && ch.learned.includes(s.id))) return 'closed';
  const missing = skill.requires?.some((r) => !ch.learned.includes(r)) || (skill.requiresAny && !skill.requiresAny.some((r) => ch.learned.includes(r)));
  return missing ? 'locked' : null;
}

/** 'ready' can be learned now, 'open' only lacks a point, 'closed' lost to the other branch. */
export type SkillState = 'learned' | 'ready' | 'open' | 'locked' | 'closed';

export function skillState(ch: Character, skillId: string): SkillState {
  const skill = openTree(ch).find((s) => s.id === skillId);
  if (!skill) return 'locked';
  if (ch.learned.includes(skillId)) return 'learned';
  return blocked(ch, skill) ?? (ch.classPoints > 0 ? 'ready' : 'open');
}

export function learnSkill(ch: Character, skillId: string): Result {
  const skill = openTree(ch).find((s) => s.id === skillId);
  if (!skill) return fail('skill is not in this class');
  if (ch.learned.includes(skillId)) return fail('already learned');
  if (ch.classPoints < 1) return fail('no class point');
  const why = blocked(ch, skill);
  if (why) return fail(why === 'closed' ? 'the other branch is already taken' : 'prerequisite missing');
  takeUp(ch, skillId);
  ch.classPoints -= 1;
  return OK;
}

/** Switching class resets the tree (skills and unspent points). The inherited skill stays. */
export function changeClass(ch: Character, classId: string): void {
  if (!CLASSES[classId]) throw new Error(`unknown class ${classId}`);
  if (!ch.discovered.includes(classId)) throw new Error(`class ${classId} is not discovered`);
  ch.classId = classId;
  ch.learned = startSkills(classId);
  ch.loadout = [];
  ch.classPoints = 0;
  ch.evolvedClass = null;
  ch.forms = [];
}

export function canEvolve(ch: Character): Result {
  const cls = CLASSES[ch.classId];
  if (!cls?.evolution) return fail('no evolution for this class');
  if (ch.evolvedClass === ch.classId) return fail('already evolved');
  const ult = cls.skills.find((s) => s.ultimate);
  if (!ult || !ch.learned.includes(ult.id)) return fail('learn the ultimate skill first');
  if (ch.classPoints < balance.evolveCost) return fail(`needs ${balance.evolveCost} class points`);
  return OK;
}

export function evolveClass(ch: Character): Result {
  const check = canEvolve(ch);
  if (!check.ok) return check;
  const evo = CLASSES[ch.classId].evolution!;
  ch.classPoints -= balance.evolveCost;
  ch.evolvedClass = ch.classId;
  if (!ch.learned.includes(evo.skill.id)) takeUp(ch, evo.skill.id);
  return OK;
}

export function displayClassName(ch: Character): string {
  const evolved = currentForm(ch) ?? (ch.evolvedClass === ch.classId ? CLASSES[ch.classId]?.evolution : undefined);
  if (evolved) return evolved.name;
  return ch.classId.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
}

export function recordSkillUse(ch: Character, skillId: string): void {
  ch.skillUses[skillId] = (ch.skillUses[skillId] ?? 0) + 1;
}

/** One non-ultimate skill, used enough times, may be carried into any class. */
export function inheritSkill(ch: Character, skillId: string): Result {
  const skill = SKILLS[skillId];
  if (!skill || !ch.learned.includes(skillId)) return fail('skill is not learned');
  if (skill.ultimate) return fail('ultimates cannot be inherited');
  if ((ch.skillUses[skillId] ?? 0) < balance.inheritUses) return fail('skill not used enough');
  if (ch.inherited) return fail('inheritance slot is full');
  ch.inherited = skillId;
  return OK;
}

/** Skill ids a unit of this character can use in combat (passives excluded). */
export function activeSkills(ch: Character): string[] {
  const { core, flex } = loadout(ch);
  const ids = [...core, ...flex, ...(ch.inherited ? [ch.inherited] : [])];
  return [...new Set(ids)].filter((id) => SKILLS[id].effect.kind !== 'passive');
}
