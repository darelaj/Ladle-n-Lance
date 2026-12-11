import type { RunNode } from '../core/run';

/** `tideIn`: two tiles flood after that many turns. The map itself is generated per run. */
export type Encounter = { size: 12 | 14 | 16; enemies: string[]; tideIn?: number; boss?: boolean };

export const ENCOUNTERS: Record<string, Encounter> = {
  alley: { size: 12, enemies: ['thug', 'rat', 'rat'], tideIn: 3 },
  cellar: { size: 12, enemies: ['thug', 'thug', 'rat'] },
  yard: { size: 14, enemies: ['thug', 'rat', 'rat', 'thrower'], tideIn: 3 },
  dock: { size: 14, enemies: ['brute', 'thrower', 'rat'] },
  gang: { size: 14, enemies: ['brute', 'thug', 'thrower'], tideIn: 3 },
  boss: { size: 16, enemies: ['boss', 'thug', 'rat', 'rat'], tideIn: 4, boss: true },
};

/**
 * One area, as a map that forks: `col` is the step of the way, `next` the nodes it leads to (indexes below).
 * Every way holds three fights and then the boss.
 */
export const RUN_NODES: RunNode[] = [
  { col: 0, kind: 'camp', gear: ['frying_pan', 'rubber_boots'], next: [1, 2] }, // 0
  { col: 1, kind: 'combat', encounter: 'alley', next: [3, 4] }, // 1
  { col: 1, kind: 'combat', encounter: 'cellar', next: [4, 5] }, // 2
  { col: 2, kind: 'shop', next: [6] }, // 3
  { col: 2, kind: 'recruit', next: [6] }, // 4
  { col: 2, kind: 'treasure', next: [6] }, // 5
  { col: 3, kind: 'combat', encounter: 'yard', next: [7] }, // 6
  { col: 4, kind: 'camp', gear: ['cleaver', 'apron'], next: [8, 9] }, // 7
  { col: 5, kind: 'combat', encounter: 'dock', next: [10, 11] }, // 8
  { col: 5, kind: 'combat', encounter: 'gang', next: [11, 12] }, // 9
  { col: 6, kind: 'recruit', next: [13] }, // 10
  { col: 6, kind: 'shop', next: [13] }, // 11
  { col: 6, kind: 'treasure', next: [13] }, // 12
  { col: 7, kind: 'camp', gear: ['wrench', 'lucky_coin'], next: [14] }, // 13
  { col: 8, kind: 'boss', encounter: 'boss' }, // 14
];
