import type { Pos } from '../core/grid';
import type { RunNode } from '../core/run';

export type Encounter = { map: string; enemies: string[]; tide?: { tiles: Pos[]; inTurns: number } };

export const ENCOUNTERS: Record<string, Encounter> = {
  alley: { map: 'alley7', enemies: ['rat', 'thug'], tide: { tiles: [{ x: 3, y: 3 }, { x: 3, y: 4 }], inTurns: 3 } },
  yard: { map: 'yard9', enemies: ['thug', 'thug', 'rat'], tide: { tiles: [{ x: 2, y: 4 }, { x: 3, y: 5 }], inTurns: 3 } },
  dock: { map: 'yard9', enemies: ['brute', 'thug'] },
  boss: { map: 'bossHall11', enemies: ['boss', 'thug', 'thug'], tide: { tiles: [{ x: 4, y: 5 }, { x: 6, y: 5 }], inTurns: 4 } },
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
