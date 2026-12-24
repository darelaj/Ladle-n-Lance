import type { SkillTag } from '../core/classes';
import type { EnemyType, Role, StatusId } from '../core/types';

// Enemy kinds. `damage` is added to balance.attackDamage (see core/foes.ts); `range` means it throws in a straight line.
// `role` says how it picks its target (see core/ai.ts); `guards` makes a living ally beside it take less damage.
// `type` is the kind of body; WEAK_TO says which skill tag hits each kind harder.
export type EnemyDef = { id: string; type: EnemyType; hp: number; move: number; damage: number; range?: number; inflicts?: StatusId; resist?: number; /** Whoever it fells is left with an injury. */ maims?: boolean; role: Role; guards?: boolean };

export const WEAK_TO: Record<EnemyType, SkillTag> = { infantry: 'control', armored: 'heavy', beast: 'reach', ranged: 'melee' };

export const ENEMIES: Record<string, EnemyDef> = {
  rat: { id: 'rat', type: 'beast', hp: 5, move: 4, damage: 0, inflicts: 'poison', role: 'hunter' },
  plague_rat: { id: 'plague_rat', type: 'beast', hp: 10, move: 4, damage: 1, inflicts: 'poison', role: 'hunter' },
  thug: { id: 'thug', type: 'infantry', hp: 15, move: 3, damage: 3, role: 'charger' },
  thrower: { id: 'thrower', type: 'ranged', hp: 10, move: 3, damage: -1, range: 4, inflicts: 'burn', role: 'charger' },
  harpooneer: { id: 'harpooneer', type: 'ranged', hp: 13, move: 3, damage: 1, range: 3, role: 'charger' },
  bouncer: { id: 'bouncer', type: 'armored', hp: 25, move: 2, damage: 4, resist: 1, role: 'bodyguard', guards: true },
  brute: { id: 'brute', type: 'infantry', hp: 30, move: 3, damage: 6, inflicts: 'dazed', maims: true, role: 'shover' },
  dread_mech: { id: 'dread_mech', type: 'armored', hp: 23, move: 2, damage: 3, range: 3, inflicts: 'burn', resist: 1, role: 'charger' },
  dread_suit: { id: 'dread_suit', type: 'armored', hp: 35, move: 2, damage: 5, inflicts: 'dazed', resist: 1, role: 'bodyguard', guards: true },
  scrap_drone: { id: 'scrap_drone', type: 'ranged', hp: 12, move: 4, damage: 1, range: 3, inflicts: 'dazed', role: 'hunter' },
  crab: { id: 'crab', type: 'armored', hp: 18, move: 2, damage: 2, resist: 1, role: 'bodyguard', guards: true },
  mushroom: { id: 'mushroom', type: 'ranged', hp: 11, move: 2, damage: 0, range: 3, inflicts: 'poison', role: 'charger' },
  chili_lizard: { id: 'chili_lizard', type: 'ranged', hp: 11, move: 4, damage: 0, range: 3, inflicts: 'burn', role: 'hunter' },
  boar: { id: 'boar', type: 'beast', hp: 20, move: 4, damage: 3, role: 'shover' },
  goblin: { id: 'goblin', type: 'ranged', hp: 10, move: 4, damage: 0, range: 3, inflicts: 'poison', role: 'charger' },
  orc: { id: 'orc', type: 'infantry', hp: 20, move: 3, damage: 4, role: 'shover' },
  ogre: { id: 'ogre', type: 'armored', hp: 36, move: 2, damage: 6, inflicts: 'dazed', resist: 1, maims: true, role: 'shover' },
  boss: { id: 'boss', type: 'armored', hp: 60, move: 3, damage: 4, resist: 1, role: 'shover' },
  boss2: { id: 'boss2', type: 'armored', hp: 72, move: 3, damage: 4, inflicts: 'dazed', resist: 1, role: 'charger', guards: true },
  boss3: { id: 'boss3', type: 'armored', hp: 78, move: 3, damage: 3, range: 3, inflicts: 'burn', resist: 1, role: 'hunter' },
  boss4: { id: 'boss4', type: 'armored', hp: 90, move: 2, damage: 4, range: 6, inflicts: 'burn', resist: 1, role: 'shover' },
};
