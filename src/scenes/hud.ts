// Pure rules for the combat HUD: which actions show, and what the forecast says. No Phaser here.

/** Rounds a chance for display, but never makes a certain or impossible hit look uncertain. */
export const percentLabel = (n: number) => (n <= 0 || n >= 100 ? n : Math.min(99, Math.max(1, Math.round(n))));

/** Actions the unit can use now are shown; the rest are hidden, with the reason for the bar's hint. */
export function splitActions(actions: string[], whyNot: (id: string) => string | null) {
  const usable: string[] = [];
  const hidden: { id: string; why: string }[] = [];
  for (const id of actions) {
    const why = whyNot(id);
    if (why) hidden.push({ id, why });
    else usable.push(id);
  }
  return { usable, hidden };
}

type Odds = { hit: number; crit: number | null; damage: number; double: boolean; effective: boolean; flank: boolean; guarded: boolean; bond: number };

/** An enemy's threat to the selected unit, for the chip under the pointer. */
export function foeChips(o: { hit: number; damage: number; double: boolean; push: unknown } | null): string[] {
  if (!o) return ['Out of reach'];
  return [`Hit ${percentLabel(o.hit)}%`, `Dmg ${o.damage}${o.double ? ' ×2' : ''}`, o.push ? 'Push' : ''].filter(Boolean);
}

/** The short labels for the forecast chip beside the target. */
export function forecastChips(o: Odds | null, push: boolean): string[] {
  const chips: string[] = [];
  if (o) {
    chips.push(`Hit ${percentLabel(o.hit)}%`);
    if (o.crit !== null) chips.push(`Crit ${o.crit}%`);
    if (o.damage) chips.push(`Dmg ${o.damage}${o.double ? ' ×2' : ''}`);
    if (o.effective) chips.push('Effective');
    if (o.flank) chips.push('Flank');
    if (o.guarded) chips.push('Guarded');
    if (o.bond) chips.push(`Bond +${o.bond}`);
  }
  if (push) chips.push('Push');
  return chips;
}

/** Short name of a fight's goal for the route map; a fight with no goal is won by clearing every enemy. */
export function fightGoal(goal: string | undefined): string {
  return ({ leader: 'Leader', survive: 'Survive', escape: 'Escape', rescue: 'Rescue' } as Record<string, string>)[goal ?? ''] ?? 'Defeat all';
}

/** 1-based movement order for each living enemy, for the Danger overlay. */
export function enemyTurnNumbers(enemies: readonly { id: string }[]): Map<string, number> {
  return new Map(enemies.map((e, i) => [e.id, i + 1]));
}
