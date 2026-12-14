import type { StatusId } from '../core/types';

// Enemy kinds. `damage` is added to balance.attackDamage (see core/foes.ts); `range` means it throws in a straight line.
export type EnemyDef = { id: string; hp: number; move: number; damage: number; range?: number; inflicts?: StatusId; resist?: number; /** Whoever it fells is left with an injury. */ maims?: boolean };

export const ENEMIES: Record<string, EnemyDef> = {
  rat: { id: 'rat', hp: 5, move: 4, damage: 0, inflicts: 'poison' },
  plague_rat: { id: 'plague_rat', hp: 10, move: 4, damage: 1, inflicts: 'poison' },
  thug: { id: 'thug', hp: 15, move: 3, damage: 3 },
  thrower: { id: 'thrower', hp: 10, move: 3, damage: -1, range: 4, inflicts: 'burn' },
  harpooneer: { id: 'harpooneer', hp: 13, move: 3, damage: 1, range: 3 },
  bouncer: { id: 'bouncer', hp: 25, move: 2, damage: 4, resist: 1 },
  brute: { id: 'brute', hp: 30, move: 3, damage: 6, inflicts: 'dazed', maims: true },
  dread_mech: { id: 'dread_mech', hp: 23, move: 2, damage: 3, range: 3, inflicts: 'burn', resist: 1 },
  dread_suit: { id: 'dread_suit', hp: 35, move: 2, damage: 5, inflicts: 'dazed', resist: 1 },
  scrap_drone: { id: 'scrap_drone', hp: 12, move: 4, damage: 1, range: 3, inflicts: 'dazed' },
  goblin: { id: 'goblin', hp: 10, move: 4, damage: 0, range: 3, inflicts: 'poison' },
  orc: { id: 'orc', hp: 20, move: 3, damage: 4 },
  ogre: { id: 'ogre', hp: 36, move: 2, damage: 6, inflicts: 'dazed', resist: 1, maims: true },
  boss: { id: 'boss', hp: 60, move: 3, damage: 4, resist: 1 },
  boss2: { id: 'boss2', hp: 60, move: 3, damage: 4, inflicts: 'dazed', resist: 1 },
  boss3: { id: 'boss3', hp: 60, move: 3, damage: 3, range: 3, inflicts: 'burn', resist: 1 },
  boss4: { id: 'boss4', hp: 60, move: 2, damage: 4, range: 6, inflicts: 'burn', resist: 1 },
};
