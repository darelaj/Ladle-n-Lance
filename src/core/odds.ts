import { balance } from '../data/balance';
import type { Unit } from './types';

const clamp = (n: number) => Math.min(100, Math.max(0, n));

/** Percent `a` needs to roll under to land on `d`. */
export const hitChance = (accuracy: number, a: Unit, d: Unit): number =>
  clamp(accuracy + 2 * (a.dex ?? 0) + Math.floor((a.lck ?? 0) / 2) - (2 * (d.spd ?? 0) + (d.lck ?? 0)));

export const critChance = (base: number, a: Unit, d: Unit): number => Math.max(0, base + Math.floor((a.dex ?? 0) / 2) - (d.lck ?? 0));

export const doubles = (a: Unit, d: Unit): boolean => (a.spd ?? 0) - (d.spd ?? 0) >= balance.hit.double;

/** The real probability (0 to 1) that two rolls of 0 to 99 average below `chance`. */
export function trueHit(chance: number): number {
  const t = 2 * chance;
  return (t <= 100 ? (t * (t + 1)) / 2 : 10000 - ((199 - t) * (200 - t)) / 2) / 10000;
}
