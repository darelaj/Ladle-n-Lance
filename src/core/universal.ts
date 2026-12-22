import { balance } from '../data/balance';
import { UNIVERSAL } from '../data/universal';
import { BRANCHES, FLAWS } from '../data/trees';
import type { UniversalNode } from '../data/universal';
import type { Character } from './character';
import { fail, OK } from './types';
import type { Result, StatKey, StatMods } from './types';

/** The nodes of this character's own tree: its three branches, the flaw of its trait and its hidden node. */
export function universalTree(ch: Character): UniversalNode[] {
  if (!ch.tree) return [];
  const ids = [...ch.tree.branches.flatMap((id) => BRANCHES[id]?.nodes ?? []), FLAWS[ch.trait], ch.tree.hidden];
  return ids.flatMap((id) => (UNIVERSAL[id] ? [UNIVERSAL[id]] : []));
}

/** Deeds and mastery are never undone, so neither is this. */
export function isRevealed(ch: Character, node: UniversalNode): boolean {
  if (!node.reveal) return true;
  return 'mastered' in node.reveal ? ch.mastered.includes(node.reveal.mastered) : (ch.events[node.reveal.event] ?? 0) >= node.reveal.count;
}

const levelIn = (ch: Character, node: UniversalNode) => Math.min(ch.universal[node.id] ?? 0, node.maxLevel);
const taken = (ch: Character) => universalTree(ch).map((node) => ({ node, level: levelIn(ch, node) })).filter((t) => t.level > 0);

/** Levels taken; nothing for a node outside the character's tree. */
export function universalLevel(ch: Character, id: string): number {
  const node = universalTree(ch).find((n) => n.id === id);
  return node ? levelIn(ch, node) : 0;
}

/** The state of the node's next level, as `SkillState`; 'learned' once every level is taken. */
export function universalState(ch: Character, id: string): 'learned' | 'ready' | 'open' | 'locked' | 'closed' {
  const node = universalTree(ch).find((n) => n.id === id);
  if (!node) return 'locked';
  if (universalLevel(ch, id) >= node.maxLevel) return 'learned';
  if (!isRevealed(ch, node)) return 'locked';
  if (node.keystone && taken(ch).some((t) => t.node.keystone)) return 'closed';
  if (node.requires && !node.requires.some((r) => universalLevel(ch, r) > 0)) return 'locked';
  return ch.universalPoints > 0 ? 'ready' : 'open';
}

export function spendUniversalPoint(ch: Character, nodeId: string): Result {
  switch (universalState(ch, nodeId)) {
    case 'learned': return fail('upgrade is at its level cap');
    case 'locked': return fail('not available yet');
    case 'closed': return fail('another keystone is already taken');
    case 'open': return fail('no universal point');
  }
  ch.universal[nodeId] = universalLevel(ch, nodeId) + 1;
  ch.universalPoints -= 1;
  return OK;
}

/** Percent the tree adds to a growth chance. */
export const universalGrowth = (ch: Character, key: StatKey): number => taken(ch).reduce((n, t) => n + (t.node.growth?.[key] ?? 0) * t.level, 0);

/** Percent more class EXP from the tree. */
export const universalClassExp = (ch: Character): number => taken(ch).reduce((n, t) => n + (t.node.classExp ?? 0) * t.level, 0);

/** Stat changes from the whole tree for a character of this level, held to the caps. */
export function universalMods(ch: Character, charLevel: number): StatMods {
  const sum = { maxHp: 0, move: 0, damage: 0, shove: 0, throwBonus: 0, resist: 0, masteryWins: 0, def: 0 };
  let reflect = false;
  for (const { node, level } of taken(ch)) {
    reflect ||= !!node.perLevel?.reflect;
    const times = node.atLevels ? node.atLevels.slice(0, level).filter((from) => charLevel >= from).length : level;
    for (const key of Object.keys(sum) as (keyof typeof sum)[]) sum[key] += (node.perLevel?.[key] ?? 0) * times;
  }
  const caps = balance.universal.caps;
  for (const key of Object.keys(sum) as (keyof typeof sum)[]) {
    // fewer wins to mastery is the better way round
    sum[key] = key === 'masteryWins' ? Math.max(sum[key], -caps[key]) : Math.min(sum[key], caps[key]);
  }
  return { ...sum, reflect };
}

/** How the tree changes the character's unit in a fight. */
export function universalUnit(ch: Character) {
  const units = taken(ch).map((t) => t.node.unit ?? {});
  const sum = (key: 'aid' | 'wellBonus' | 'frail' | 'backstab' | 'triage' | 'regen' | 'restless' | 'throwDamage') => units.reduce((n, u) => n + (u[key] ?? 0), 0);
  return {
    backstab: sum('backstab'),
    triage: sum('triage'),
    regen: sum('regen'),
    restless: sum('restless'),
    rooted: units.some((u) => u.rooted),
    dryFeet: units.some((u) => u.dryFeet),
    holdLine: units.some((u) => u.holdLine),
    kickOff: units.some((u) => u.kickOff),
    wetStep: units.some((u) => u.wetStep),
    undertow: units.some((u) => u.undertow),
    rescue: units.some((u) => u.rescue),
    hitAndRun: units.some((u) => u.hitAndRun),
    poisonHeal: units.some((u) => u.poisonHeal),
    luckyBreak: units.some((u) => u.luckyBreak),
    throwDamage: sum('throwDamage'),
    tactics: units.flatMap((u) => u.tactics ?? []),
    immune: units.flatMap((u) => u.immune ?? []),
    aid: sum('aid'),
    wellBonus: sum('wellBonus'),
    frail: sum('frail'),
  };
}

/** The tags whose classes give mastery skills one rank earlier. */
export const universalEarly = (ch: Character) => taken(ch).flatMap((t) => t.node.early ?? []);

/** Mastery slots the tree adds. */
export const universalSlots = (ch: Character): number => taken(ch).reduce((n, t) => n + (t.node.slots ?? 0) * t.level, 0);

export const universalPartySlam = (ch: Character): number => taken(ch).reduce((n, t) => n + (t.node.partySlam ?? 0), 0);
