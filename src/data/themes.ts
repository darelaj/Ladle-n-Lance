export type ThemeLayout = 'alley' | 'docks' | 'rooftops' | 'kitchen' | 'foundry' | 'forest' | 'magical_forest' | 'swamp';

/** How a run's maps look and play. voids/water/slick/dirty are shares of all tiles; wellChance is the odds of one well. */
export type Theme = {
  name: string;
  layout: ThemeLayout;
  color: number;
  voids: number;
  water: number;
  slick: number;
  dirty: number;
  hills: number;
  maxHeight: number;
  barrels: number;
  buckets: number;
  wellChance: number;
};

export const THEMES = {
  alley: { name: 'Back Alley', layout: 'alley', color: 0x4a4f57, voids: 0.03, water: 0.03, slick: 0.02, dirty: 0.08, hills: 2, maxHeight: 3, barrels: 3, buckets: 1, wellChance: 0.5 },
  docks: { name: 'Flooded Docks', layout: 'docks', color: 0x5a4a3a, voids: 0.02, water: 0.22, slick: 0.06, dirty: 0, hills: 2, maxHeight: 2, barrels: 1, buckets: 2, wellChance: 0.2 },
  rooftops: { name: 'Rooftops', layout: 'rooftops', color: 0x7a4a44, voids: 0.05, water: 0, slick: 0.03, dirty: 0.02, hills: 3, maxHeight: 3, barrels: 2, buckets: 1, wellChance: 0.2 },
  kitchen: { name: 'Market Kitchen', layout: 'kitchen', color: 0x8a7a5a, voids: 0.015, water: 0.04, slick: 0.14, dirty: 0.12, hills: 2, maxHeight: 2, barrels: 1, buckets: 2, wellChance: 0.8 },
  foundry: { name: 'Iron Foundry', layout: 'foundry', color: 0x3b3332, voids: 0.03, water: 0.02, slick: 0.08, dirty: 0.04, hills: 3, maxHeight: 3, barrels: 4, buckets: 1, wellChance: 0.3 },
  forest: { name: 'Whispering Forest', layout: 'forest', color: 0x3f6237, voids: 0.02, water: 0.06, slick: 0.02, dirty: 0.06, hills: 3, maxHeight: 3, barrels: 2, buckets: 1, wellChance: 0.6 },
  magical_forest: { name: 'Magical Forest', layout: 'magical_forest', color: 0x3b4e7a, voids: 0.04, water: 0.1, slick: 0.1, dirty: 0.02, hills: 3, maxHeight: 3, barrels: 1, buckets: 2, wellChance: 0.9 },
  swamp: { name: 'Mire Swamp', layout: 'swamp', color: 0x4b5638, voids: 0.025, water: 0.24, slick: 0.08, dirty: 0.16, hills: 1, maxHeight: 2, barrels: 1, buckets: 2, wellChance: 0.3 },
} satisfies Record<string, Theme>;

export type ThemeId = keyof typeof THEMES;
