import type { StatusId } from '../core/types';

// Enemy kinds. `damage` is added to balance.attackDamage; `range` means it throws in a straight line.
export type EnemyDef = { id: string; hp: number; move: number; damage: number; range?: number; inflicts?: StatusId };

export const ENEMIES: Record<string, EnemyDef> = {
  rat: { id: 'rat', hp: 6, move: 4, damage: 0, inflicts: 'poison' },
  thug: { id: 'thug', hp: 20, move: 3, damage: 3 },
  brute: { id: 'brute', hp: 40, move: 3, damage: 6, inflicts: 'dazed' },
  thrower: { id: 'thrower', hp: 12, move: 3, damage: -1, range: 4, inflicts: 'burn' },
  boss: { id: 'boss', hp: 70, move: 3, damage: 4 },
};
