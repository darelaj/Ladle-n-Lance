import type { RunNode } from '../core/run';

/** `tideIn`: two tiles flood after that many turns. The map itself is generated per run. */
export type Encounter = { size: 7 | 9 | 11; enemies: string[]; tideIn?: number; boss?: boolean };

export const ENCOUNTERS: Record<string, Encounter> = {
  alley: { size: 7, enemies: ['rat', 'thug'], tideIn: 3 },
  yard: { size: 9, enemies: ['thug', 'thug', 'rat'], tideIn: 3 },
  dock: { size: 9, enemies: ['brute', 'thug'] },
  boss: { size: 11, enemies: ['boss', 'thug', 'thug'], tideIn: 4, boss: true },
};

/** One area: a few fights, a recruit, camps in between, then the boss. */
export const RUN_NODES: RunNode[] = [
  { kind: 'camp', gear: ['frying_pan', 'rubber_boots'] },
  { kind: 'combat', encounter: 'alley' },
  { kind: 'combat', encounter: 'yard' },
  { kind: 'recruit' },
  { kind: 'camp', gear: ['cleaver', 'apron'] },
  { kind: 'combat', encounter: 'dock' },
  { kind: 'camp', gear: ['wrench', 'lucky_coin'] },
  { kind: 'boss', encounter: 'boss' },
];
