// Every tunable number lives here (starting values, to be tuned in Task 10).
export const balance = {
  moveRange: 3,
  enemyMoveRange: 2,
  attackDamage: 3,
  barrelDamage: 4,
  pushDist: 2,
  pullDist: 2,
  pullRange: 4,
  throwRange: 4,
  wellHeal: 2,
  inheritUses: 5,
  masteryWins: 5,
  baseHp: 6,
  hpPerTubuh: 2,
  /** Levels a unit can walk up / down in one step. */
  jumpUp: 1,
  jumpDown: 2,
  /** Pushed or pulled further down than this, a unit takes fallDamage per extra level. */
  safeDrop: 1,
  fallDamage: 2,
  /** Damage added when attacking from above, removed when attacking from below. */
  heightDamage: 1,
  /** Extra range for ranged attacks and throws from above. */
  highRange: 1,
};
