import type { Role, StatusId } from '../core/types';

// Enemy kinds. `damage` is added to balance.attackDamage (see core/foes.ts); `range` means it throws in a straight line.
// `role` says how it picks its target (see core/ai.ts); `guards` makes a living ally beside it take less damage.
export type EnemyDef = { id: string; hp: number; move: number; damage: number; range?: number; inflicts?: StatusId; resist?: number; /** Whoever it fells is left with an injury. */ maims?: boolean; role: Role; guards?: boolean };

export const ENEMIES: Record<string, EnemyDef> = {
  rat: { id: 'rat', hp: 5, move: 4, damage: 0, inflicts: 'poison', role: 'hunter' },
  plague_rat: { id: 'plague_rat', hp: 10, move: 4, damage: 1, inflicts: 'poison', role: 'hunter' },
  thug: { id: 'thug', hp: 15, move: 3, damage: 3, role: 'charger' },
  thrower: { id: 'thrower', hp: 10, move: 3, damage: -1, range: 4, inflicts: 'burn', role: 'charger' },
  harpooneer: { id: 'harpooneer', hp: 13, move: 3, damage: 1, range: 3, role: 'charger' },
  bouncer: { id: 'bouncer', hp: 25, move: 2, damage: 4, resist: 1, role: 'bodyguard', guards: true },
  brute: { id: 'brute', hp: 30, move: 3, damage: 6, inflicts: 'dazed', maims: true, role: 'shover' },
  dread_mech: { id: 'dread_mech', hp: 23, move: 2, damage: 3, range: 3, inflicts: 'burn', resist: 1, role: 'charger' },
  dread_suit: { id: 'dread_suit', hp: 35, move: 2, damage: 5, inflicts: 'dazed', resist: 1, role: 'bodyguard', guards: true },
  scrap_drone: { id: 'scrap_drone', hp: 12, move: 4, damage: 1, range: 3, inflicts: 'dazed', role: 'hunter' },
  goblin: { id: 'goblin', hp: 10, move: 4, damage: 0, range: 3, inflicts: 'poison', role: 'charger' },
  orc: { id: 'orc', hp: 20, move: 3, damage: 4, role: 'shover' },
  ogre: { id: 'ogre', hp: 36, move: 2, damage: 6, inflicts: 'dazed', resist: 1, maims: true, role: 'shover' },
  boss: { id: 'boss', hp: 60, move: 3, damage: 4, resist: 1, role: 'shover' },
  boss2: { id: 'boss2', hp: 60, move: 3, damage: 4, inflicts: 'dazed', resist: 1, role: 'charger', guards: true },
  boss3: { id: 'boss3', hp: 60, move: 3, damage: 3, range: 3, inflicts: 'burn', resist: 1, role: 'hunter' },
  boss4: { id: 'boss4', hp: 60, move: 2, damage: 4, range: 6, inflicts: 'burn', resist: 1, role: 'shover' },
};
