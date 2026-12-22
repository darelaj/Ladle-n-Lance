import { COOKING, DISHES, EXTRA, GREAT, INGREDIENTS, MASTERED, MASTERY_TRAIT, PORRIDGE, type Category, type DishEffect } from '../data/cooking';
import type { StatMods } from './types';

export type Stock = { id: string; left: number };
export type Quality = 'porridge' | 'good' | 'great';
export type Meal = { dishId: string; extra?: Category; quality: Quality; tier: number; factor: number };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Two or three known ingredients make a dish; a special among the first two decides it. */
export function dishFor(ids: string[]): { dishId: string; extra?: Category } | null {
  if (ids.length < 2 || ids.length > 3) return null;
  const known = ids.map((id) => INGREDIENTS[id]);
  if (known.some((i) => !i)) return null;
  const special = known.slice(0, 2).map((i) => i.special).find(Boolean);
  let dishId = special;
  if (!dishId) {
    const pair = [known[0].category, known[1].category].sort().join();
    dishId = Object.keys(DISHES).find((k) => {
      const main = DISHES[k].main;
      return main !== undefined && [...main].sort().join() === pair;
    });
  }
  if (!dishId) return null;
  return ids.length === 3 ? { dishId, extra: known[2].category } : { dishId };
}

/** Cooking tier from how many meals have been made: 0 to 3. */
export function tierOf(count: number): number {
  return COOKING.tiers.filter((t) => count >= t).length;
}

/** Percent chance to cook at all (`bonus` counts before the limits), and percent of successful cooks that come out great. */
export function odds(dex: number, lck: number, known: boolean, tier: number, bonus = 0): { success: number; great: number } {
  const { chance, great } = COOKING;
  return {
    success: clamp(chance.base + chance.perDex * dex + (known ? chance.known : 0) + (tier >= 1 ? chance.tier1 : 0) + bonus, chance.min, chance.max),
    great: clamp(great.perLck * lck, 0, great.max),
  };
}

/** Effect of a finished meal. Positive numbers shrink with boredom; negative ones stay. */
export function mealEffect(meal: Meal): DishEffect {
  if (meal.quality === 'porridge') return PORRIDGE;
  const dish = DISHES[meal.dishId];
  const parts: DishEffect[] = [dish.effect];
  if (meal.extra) parts.push(EXTRA[meal.extra]);
  if (meal.tier >= 2) parts.push(MASTERED);
  if (meal.tier >= 3) parts.push(MASTERY_TRAIT[dish.main?.[0] ?? 'veg']);
  if (meal.quality === 'great') parts.push(GREAT);

  const f = meal.factor;
  const scale = (v: number) => (v < 0 ? v : Math.floor(v * f + (f >= 0.75 ? 0.5 : 0)));
  const mods: Record<string, number> = {};
  const top: Partial<Record<'koHeal' | 'wallSlamBonus' | 'coinMult', number>> = {};
  for (const p of parts) {
    for (const [k, v] of Object.entries(p.mods ?? {})) if (typeof v === 'number') mods[k] = (mods[k] ?? 0) + v;
    if (p.koHeal !== undefined) top.koHeal = (top.koHeal ?? 0) + p.koHeal;
    if (p.wallSlamBonus !== undefined) top.wallSlamBonus = (top.wallSlamBonus ?? 0) + p.wallSlamBonus;
    if (p.coinMult !== undefined) top.coinMult = (top.coinMult ?? 0) + p.coinMult;
  }

  const out: DishEffect = { mods: Object.fromEntries(Object.entries(mods).map(([k, v]) => [k, scale(v)])) as StatMods };
  if (top.koHeal !== undefined) out.koHeal = scale(top.koHeal);
  if (top.wallSlamBonus !== undefined) out.wallSlamBonus = scale(top.wallSlamBonus);
  if (top.coinMult !== undefined) out.coinMult = top.coinMult * f;
  return out;
}

/** Adds an ingredient with 2 meals of life. A full pantry drops its stalest common ingredient; specials stay. */
export function addStock(pantry: Stock[], id: string, size: number): boolean {
  if (pantry.length >= size) {
    const common = pantry.filter((s) => !INGREDIENTS[s.id]?.special);
    if (common.length === 0) return false;
    const stalest = common.reduce((a, b) => (b.left < a.left ? b : a));
    pantry.splice(pantry.indexOf(stalest), 1);
  }
  pantry.push({ id, left: 2 });
  return true;
}

/** One day passes: every ingredient loses a meal of life, and the spoiled ones are removed. */
export function ageStock(pantry: Stock[]): Stock[] {
  return pantry.map((s) => ({ ...s, left: s.left - 1 })).filter((s) => s.left > 0);
}
