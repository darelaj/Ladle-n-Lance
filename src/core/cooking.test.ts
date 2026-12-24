import { describe, expect, test } from 'vitest';
import { BOSS_DROP, DISHES, FOE_DROP, INGREDIENTS, THEME_DROP } from '../data/cooking';
import { THEMES } from '../data/themes';
import { addStock, ageStock, dishFor, mealEffect, odds, tierOf } from './cooking';

const CATS = ['meat', 'fish', 'veg', 'spice', 'odd'] as const;

describe('cooking data', () => {
  test('every pair of categories has exactly one dish', () => {
    const keys = Object.values(DISHES).flatMap((d) => (d.main ? [[...d.main].sort().join()] : []));
    const pairs = CATS.flatMap((a, i) => CATS.slice(i).map((b) => [a, b].sort().join()));
    expect(keys.sort()).toEqual(pairs.sort());
  });
  test('every drop and special points at something real', () => {
    for (const id of [...Object.values(THEME_DROP), ...Object.values(FOE_DROP), ...BOSS_DROP]) expect(INGREDIENTS[id]).toBeDefined();
    for (const i of Object.values(INGREDIENTS)) if (i.special) expect(DISHES[i.special]).toBeDefined();
    expect(Object.keys(THEME_DROP).sort()).toEqual(Object.keys(THEMES).sort());
    expect(FOE_DROP).toMatchObject({ crab: 'harbor_fish', mushroom: 'wild_greens', chili_lizard: 'rock_spice', boar: 'game_meat' });
    for (const human of ['thug', 'thrower', 'brute', 'bouncer', 'harpooneer', 'goblin', 'orc', 'ogre']) expect(FOE_DROP[human]).toBeUndefined();
  });
});

describe('cooking rules', () => {
  test('the two main ingredients pick the dish, in either order', () => {
    expect(dishFor(['game_meat', 'harbor_fish'])).toEqual({ dishId: 'skewer' });
    expect(dishFor(['harbor_fish', 'game_meat', 'rock_spice'])).toEqual({ dishId: 'skewer', extra: 'spice' });
    expect(dishFor(['wild_greens', 'deep_pearl'])).toEqual({ dishId: 'pearl_broth' });
    expect(dishFor(['game_meat'])).toBeNull();
    expect(dishFor(['game_meat', 'nope'])).toBeNull();
  });
  test('odds follow the cook and the book, within bounds', () => {
    expect(odds(3, 2, false, 0)).toEqual({ success: 60, great: 6 });
    expect(odds(3, 20, true, 1)).toEqual({ success: 80, great: 35 });
    expect(odds(-5, 0, false, 0).success).toBe(30);
    expect(odds(30, 0, true, 3).success).toBe(95);
    // a stove counts before the limits
    expect(odds(3, 2, false, 0, 5).success).toBe(65);
    expect(odds(30, 0, true, 3, 10).success).toBe(95);
    expect(odds(-5, 0, false, 0, 10).success).toBe(30);
    expect([0, 3, 6, 10].map(tierOf)).toEqual([0, 1, 2, 3]);
  });
  test('boredom keeps a +1 once and drops it the third time', () => {
    const meal = (factor: number) => mealEffect({ dishId: 'skewer', quality: 'good', tier: 0, factor });
    expect(meal(1).mods).toEqual({ str: 1, spd: 1 });
    expect(meal(0.75).mods).toEqual({ str: 1, spd: 1 });
    expect(meal(0.5).mods).toEqual({ str: 0, spd: 0 });
  });
  test('mastery, extra and a great result add up; porridge ignores them', () => {
    const e = mealEffect({ dishId: 'roast', extra: 'veg', quality: 'great', tier: 3, factor: 1 });
    expect(e.mods).toEqual({ str: 2, maxHp: 6, lck: 1 });
    expect(e.wallSlamBonus).toBe(1);
    expect(mealEffect({ dishId: 'roast', quality: 'porridge', tier: 3, factor: 1 }).mods).toEqual({ maxHp: 2, spd: -1 });
  });
  test('a full pantry gives up its stalest common ingredient, never a special', () => {
    const pantry = [{ id: 'deep_pearl', left: 1 }, { id: 'game_meat', left: 1 }, { id: 'rock_spice', left: 2 }];
    expect(addStock(pantry, 'harbor_fish', 3)).toBe(true);
    expect(pantry.map((s) => s.id).sort()).toEqual(['deep_pearl', 'harbor_fish', 'rock_spice']);
    expect(addStock([{ id: 'deep_pearl', left: 1 }], 'game_meat', 1)).toBe(false);
    expect(ageStock(pantry).map((s) => s.id).sort()).toEqual(['harbor_fish', 'rock_spice']);
  });
});
