// Dish effect text for the recipe book. Pure: no DOM, no Phaser.
import { STAT_LABEL } from '../core/growth';
import type { DishEffect } from '../data/cooking';

const LABEL: Record<string, string> = { ...STAT_LABEL, maxHp: 'Max HP', move: 'Move', damage: 'Damage', throwBonus: 'Throw', resist: 'Status Guard' };

export type EffectPart = { text: string; loss: boolean };

/** One part per change, in the order the sheet shows them. A negative stat is a loss. */
export function effectParts(e: DishEffect): EffectPart[] {
  const parts: EffectPart[] = Object.entries(e.mods ?? {})
    .filter((entry): entry is [string, number] => typeof entry[1] === 'number' && entry[1] !== 0)
    .map(([k, v]) => ({ text: `${LABEL[k] ?? k} ${v > 0 ? '+' : ''}${v}`, loss: v < 0 }));
  if (e.koHeal) parts.push({ text: `KO heal +${e.koHeal}`, loss: false });
  if (e.wallSlamBonus) parts.push({ text: `Wall slam +${e.wallSlamBonus}`, loss: false });
  if (e.coinMult) parts.push({ text: `Coins +${Math.round(e.coinMult * 100)}%`, loss: false });
  return parts;
}

/** "Str +2, Spd -1, Coins +10%". */
export function describeEffect(e: DishEffect): string {
  return effectParts(e).map((p) => p.text).join(', ') || 'No effect';
}
