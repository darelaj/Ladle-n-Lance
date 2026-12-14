import { balance } from '../data/balance';
import type { Character } from './character';

/** A saved total; anything that is not a positive number counts as none. */
const total = (n: unknown): number => (typeof n === 'number' && n > 0 && Number.isFinite(n) ? n : 0);
const classTotals = (ch: Character): Record<string, number> => (typeof ch.classExp === 'object' && ch.classExp ? ch.classExp : {});

export const levelOf = (ch: Character): number => 1 + Math.floor(total(ch.exp) / balance.exp.step);

export function classRank(ch: Character, classId = ch.classId): number {
  const { ranks, step } = balance.classExp;
  const n = total(classTotals(ch)[classId]);
  return ranks.filter((from) => n >= from).length + Math.max(0, Math.floor((n - ranks[ranks.length - 1]) / step));
}

/** Character EXP, more for someone behind the enemies and less for someone ahead of them. */
export function charGain(base: number, level: number, enemyLevel: number): number {
  const { catchUpPct, minPct, maxPct } = balance.exp;
  const pct = Math.min(maxPct, Math.max(minPct, 100 + catchUpPct * (enemyLevel - level)));
  return Math.floor((base * pct) / 100);
}

/** What a won fight teaches someone who is still standing; `fought` is null for those who stayed back. */
export function awardFight(ch: Character, enemyLevel: number, fought: { takedowns: number; skillUses: number } | null): void {
  const c = balance.exp;
  const k = balance.classExp;
  const base = fought ? c.fight + Math.min(c.takedownCap, c.takedown * fought.takedowns) : c.bench;
  const classGain = fought ? k.fight + k.use * Math.min(k.useCap, fought.skillUses) : k.bench;
  ch.exp = total(ch.exp) + charGain(base, levelOf(ch), enemyLevel);
  ch.classExp = { ...classTotals(ch), [ch.classId]: total(classTotals(ch)[ch.classId]) + classGain };
}
