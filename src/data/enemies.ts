// Enemy kinds. `move` and `damage` override the balance defaults for that enemy.
export type EnemyDef = { id: string; hp: number; move: number; damage: number };

export const ENEMIES: Record<string, EnemyDef> = {
  rat: { id: 'rat', hp: 5, move: 3, damage: -1 },
  thug: { id: 'thug', hp: 8, move: 2, damage: 0 },
  brute: { id: 'brute', hp: 14, move: 1, damage: 1 },
  boss: { id: 'boss', hp: 36, move: 2, damage: 1 },
};
