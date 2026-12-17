import { balance } from '../data/balance';
import type { Character } from './character';
import { levelUp, total } from './growth';
import type { StatKey } from './types';
import { universalClassExp } from './universal';

const classTotals = (ch: Character): Record<string, number> => (typeof ch.classExp === 'object' && ch.classExp ? ch.classExp : {});

export const levelOf = (ch: Character): number => 1 + Math.floor(total(ch.exp) / balance.exp.step);

export function classRank(ch: Character, classId = ch.classId): number {
  const { ranks, step } = balance.classExp;
  const n = total(classTotals(ch)[classId]);
  return ranks.filter((from) => n >= from).length + Math.max(0, Math.floor((n - ranks[ranks.length - 1]) / step));
}

/** EXP gathered toward the next rank of the class, and how much that rank takes. */
export function classRankProgress(ch: Character, classId = ch.classId): { done: number; need: number } {
  const { ranks, step } = balance.classExp;
  const n = total(classTotals(ch)[classId]);
  const rank = classRank(ch, classId);
  const startOf = (r: number) => (r <= ranks.length ? ranks[r - 1] : ranks[ranks.length - 1] + (r - ranks.length) * step);
  return { done: n - startOf(rank), need: startOf(rank + 1) - startOf(rank) };
}

/** Character EXP, more for someone behind the enemies and less for someone ahead of them. */
export function charGain(base: number, level: number, enemyLevel: number): number {
  const { catchUpPct, minPct, maxPct } = balance.exp;
  const pct = Math.min(maxPct, Math.max(minPct, 100 + catchUpPct * (enemyLevel - level)));
  return Math.floor((base * pct) / 100);
}

/** Adds character EXP and rolls the growth of every level it passes; returns what rose at each. */
export function gainExp(ch: Character, amount: number): StatKey[][] {
  const before = levelOf(ch);
  ch.exp = total(ch.exp) + amount;
  return Array.from({ length: levelOf(ch) - before }, (_, i) => levelUp(ch, before + 1 + i));
}

/** What a won fight teaches someone who is still standing; `fought` is null for those who stayed back. */
export function awardFight(
  ch: Character,
  enemyLevel: number,
  fought: { takedowns: number; skillUses: number } | null,
  expPct = 100,
): void {
  const c = balance.exp;
  const k = balance.classExp;
  const rawBase = fought ? c.fight + Math.min(c.takedownCap, c.takedown * fought.takedowns) : c.bench;
  const base = Math.floor((rawBase * expPct) / 100);
  const earned = fought ? k.fight + k.use * Math.min(k.useCap, fought.skillUses) : k.bench;
  const classGain = Math.floor((earned * (100 + universalClassExp(ch))) / 100);
  gainExp(ch, charGain(base, levelOf(ch), enemyLevel));
  const rank = classRank(ch);
  ch.classExp = { ...classTotals(ch), [ch.classId]: total(classTotals(ch)[ch.classId]) + classGain };
  ch.classPoints += balance.classPointsPerRank * (classRank(ch) - rank);
}
