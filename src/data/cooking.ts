import type { StatMods } from '../core/types';

export type Category = 'meat' | 'fish' | 'veg' | 'spice' | 'odd';

export type DishEffect = { mods?: StatMods; koHeal?: number; wallSlamBonus?: number; coinMult?: number };

/** Stores guarded by bosses carry a special dish; other ingredients are plain. */
export const INGREDIENTS: Record<string, { name: string; category: Category; special?: string }> = {
  game_meat: { name: 'Game Meat', category: 'meat' },
  harbor_fish: { name: 'Harbor Fish', category: 'fish' },
  wild_greens: { name: 'Wild Greens', category: 'veg' },
  rock_spice: { name: 'Rock Spice', category: 'spice' },
  odd_scrap: { name: 'Odd Scrap', category: 'odd' },
  golden_stock: { name: 'Golden Stock', category: 'odd', special: 'golden_feast' },
  deep_pearl: { name: 'Deep Pearl', category: 'odd', special: 'pearl_broth' },
  ember_pepper: { name: 'Ember Pepper', category: 'odd', special: 'ember_banquet' },
};

/** Two categories make a dish; specials have no main. */
export const DISHES: Record<string, { name: string; main?: [Category, Category]; effect: DishEffect }> = {
  roast: { name: "Hunter's Roast", main: ['meat', 'meat'], effect: { mods: { str: 2 } } },
  skewer: { name: 'Surf and Turf Skewer', main: ['meat', 'fish'], effect: { mods: { str: 1, spd: 1 } } },
  stew: { name: 'Hearty Stew', main: ['meat', 'veg'], effect: { mods: { maxHp: 3, str: 1 } } },
  jerky: { name: 'Pepper Jerky', main: ['meat', 'spice'], effect: { mods: { str: 1, lck: 2 } } },
  mystery_pie: { name: 'Mystery Pie', main: ['meat', 'odd'], effect: { wallSlamBonus: 2 } },
  sashimi: { name: 'Sashimi Plate', main: ['fish', 'fish'], effect: { mods: { dex: 2, spd: 1 } } },
  chowder: { name: 'Harbor Chowder', main: ['fish', 'veg'], effect: { mods: { maxHp: 2, res: 2 } } },
  curry: { name: 'Fish Curry', main: ['fish', 'spice'], effect: { mods: { spd: 2 } } },
  jelly: { name: 'Wobbly Jelly', main: ['fish', 'odd'], effect: { mods: { throwBonus: 1, dex: 1 } } },
  salad: { name: 'Giant Salad', main: ['veg', 'veg'], effect: { mods: { maxHp: 5 } } },
  soup: { name: 'Warming Soup', main: ['veg', 'spice'], effect: { mods: { mag: 2, res: 1 } } },
  mushroom_pot: { name: 'Mushroom Pot', main: ['veg', 'odd'], effect: { mods: { resist: 1, def: 1 } } },
  pepper_oil: { name: 'Pepper Oil Noodles', main: ['spice', 'spice'], effect: { mods: { damage: 1, res: -1 } } },
  fire_broth: { name: 'Fire Broth', main: ['spice', 'odd'], effect: { mods: { damage: 1, maxHp: -2 } } },
  engine_goulash: { name: 'Engine Goulash', main: ['odd', 'odd'], effect: { mods: { move: 1, maxHp: -2 } } },
  golden_feast: { name: 'Golden Feast', effect: { mods: { maxHp: 4, str: 2 } } },
  pearl_broth: { name: 'Pearl Broth', effect: { mods: { dex: 2, spd: 2 } } },
  ember_banquet: { name: 'Ember Banquet', effect: { mods: { damage: 1 }, koHeal: 1 } },
};

/** Flat bonus for every dish that uses this category. */
export const EXTRA: Record<Category, DishEffect> = {
  meat: { mods: { str: 1 } },
  fish: { mods: { spd: 1 } },
  veg: { mods: { maxHp: 2 } },
  spice: { mods: { lck: 2 } },
  odd: { mods: { def: 1, res: 1 } },
};

/** Tier 3 trait, keyed by the dish's first main category (specials use veg). */
export const MASTERY_TRAIT: Record<Category, DishEffect> = {
  meat: { wallSlamBonus: 1 },
  fish: { mods: { throwBonus: 1 } },
  veg: { koHeal: 1 },
  spice: { coinMult: 0.1 },
  odd: { mods: { resist: 1 } },
};

export const PORRIDGE: DishEffect = { mods: { maxHp: 2, spd: -1 } };
export const GREAT: DishEffect = { mods: { maxHp: 2, lck: 1 } };
/** Tier 2 mastery bonus. */
export const MASTERED: DishEffect = { mods: { maxHp: 2 } };

/** Theme id → ingredient dropped in that theme. */
export const THEME_DROP: Record<string, string> = {
  alley: 'rock_spice',
  docks: 'harbor_fish',
  rooftops: 'game_meat',
  kitchen: 'wild_greens',
  foundry: 'odd_scrap',
  forest: 'wild_greens',
  magical_forest: 'wild_greens',
  swamp: 'wild_greens',
};

/** Foe id → ingredient. People and bosses are absent. */
export const FOE_DROP: Record<string, string> = {
  rat: 'game_meat',
  plague_rat: 'odd_scrap',
  dread_mech: 'odd_scrap',
  dread_suit: 'odd_scrap',
  scrap_drone: 'odd_scrap',
  crab: 'harbor_fish',
  mushroom: 'wild_greens',
  chili_lizard: 'rock_spice',
  boar: 'game_meat',
};

/** Boss drops, by area. */
export const BOSS_DROP = ['golden_stock', 'deep_pearl', 'ember_pepper'];

export const COOKING = {
  chance: { base: 45, perDex: 5, known: 10, tier1: 10, min: 30, max: 95 },
  great: { perLck: 3, max: 35 },
  tiers: [3, 6, 10],
  boredom: [1, 0.75, 0.5],
  pantry: { base: 8, max: 12, upgradeCost: [10, 15, 20, 25] },
  shelfAreas: 2,
  spicePrice: 10,
  starter: ['wild_greens', 'rock_spice'],
} as const;
