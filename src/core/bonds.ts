import { balance } from '../data/balance';

export type BondRank = 'C' | 'B' | 'A';
export type BondAbility = 'trade' | 'feet' | 'after';
/** `ability` is what the pair learned at Rank A. */
export type Bond = { points: number; rank?: BondRank; ability?: BondAbility };
/** By pair, see `bondKey`. */
export type Bonds = Record<string, Bond>;

const RANKS: BondRank[] = ['C', 'B', 'A'];
const ABILITY_IDS: BondAbility[] = ['trade', 'feet', 'after'];

export const bondKey = (a: string, b: string): string => [a, b].sort().join('|');

export const bondOf = (bonds: Bonds, a: string, b: string): Bond => bonds[bondKey(a, b)] ?? { points: 0 };

/** The rank after this one; null at A. */
export const nextRank = (b: Bond): BondRank | null => RANKS[b.rank ? RANKS.indexOf(b.rank) + 1 : 0] ?? null;

/** Points wait at the next rank until the pair has talked. */
export function addPoints(bonds: Bonds, a: string, b: string, n: number): void {
  const bond = bondOf(bonds, a, b);
  const next = nextRank(bond);
  if (next) bonds[bondKey(a, b)] = { ...bond, points: Math.min(bond.points + n, balance.bonds.rank[next]) };
}

/** The rank a talk would give now; null when not ready. `why` is set when only a Rank A bond elsewhere stops them. */
export function readiness(bonds: Bonds, a: string, b: string): { rank: BondRank | null; why?: string } {
  const bond = bondOf(bonds, a, b);
  const next = nextRank(bond);
  if (!next || bond.points < balance.bonds.rank[next]) return { rank: null };
  const taken = next === 'A' && Object.entries(bonds).some(([key, o]) => o.rank === 'A' && key.split('|').some((id) => id === a || id === b));
  return taken ? { rank: null, why: 'One of them already has a Rank A bond.' } : { rank: next };
}

/** Removes every bond of those who left the crew for good. */
export function dropBonds(bonds: Bonds, gone: string[]): void {
  for (const key of Object.keys(bonds)) if (key.split('|').some((id) => gone.includes(id))) delete bonds[key];
}

/** Keeps the entries of a saved list that make sense. */
export function tidyBonds(raw: unknown): Bonds {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
  return Object.fromEntries(Object.entries(raw as Record<string, Partial<Bond> | null>).filter(([key, b]) => {
    const pair = key.split('|');
    return pair.length === 2 && !!pair[0] && pair[0] < pair[1]
      && typeof b === 'object' && b !== null && Number.isInteger(b.points) && b.points! >= 0
      && (b.rank === undefined || RANKS.includes(b.rank))
      && (b.rank === 'A' ? ABILITY_IDS.includes(b.ability!) : b.ability === undefined);
  })) as Bonds;
}

export type BondPair = { a: string; b: string; bond: Bond; ready: BondRank | null; why?: string; steps: number };

/** Every pair among `ids`, those ready to talk first, then by points. `steps` is how far they are to the next rank, 0 to 5. */
export function bondPairs(ids: string[], bonds: Bonds): BondPair[] {
  const pairs = ids.flatMap((a, i) => ids.slice(i + 1).map((b): BondPair => {
    const bond = bondOf(bonds, a, b);
    const next = nextRank(bond);
    const from = bond.rank ? balance.bonds.rank[bond.rank] : 0;
    const steps = next ? Math.floor((5 * (bond.points - from)) / (balance.bonds.rank[next] - from)) : 5;
    const { rank: ready, why } = readiness(bonds, a, b);
    return { a, b, bond, ready, why, steps: Math.max(0, Math.min(5, steps)) };
  }));
  return pairs.sort((x, y) => Number(!!y.ready) - Number(!!x.ready) || y.bond.points - x.bond.points);
}
