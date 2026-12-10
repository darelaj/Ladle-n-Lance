// Enemy kinds. `move` and `damage` override the balance defaults for that enemy.
export type EnemyDef = { id: string; hp: number; move: number; damage: number };

export const ENEMIES: Record<string, EnemyDef> = {
  rat: { id: 'rat', hp: 6, move: 4, damage: 0 },
  thug: { id: 'thug', hp: 20, move: 3, damage: 3 },
  brute: { id: 'brute', hp: 40, move: 3, damage: 6 },
  boss: { id: 'boss', hp: 70, move: 3, damage: 4 },
};
