import type { StatMods, Unit } from '../core/types';

/** `mods` change the stats; `unit` changes how the character behaves in a fight. */
export type TraitDef = { text: string; mods?: StatMods; unit?: Partial<Pick<Unit, 'wellBonus' | 'frail' | 'avoidsWater'>> };

export const TRAITS: Record<string, TraitDef> = {
  'afraid of water': { text: 'Will not walk onto water. Move +1.', mods: { move: 1 }, unit: { avoidsWater: true } },
  glutton: { text: 'The well heals 2 more.', unit: { wellBonus: 2 } },
  careless: { text: 'Damage +1, but takes 1 more from every hit.', mods: { damage: 1 }, unit: { frail: 1 } },
  lazy: { text: 'HP +4, Move -1.', mods: { maxHp: 4, move: -1 } },
  brave: { text: 'Status Guard +1.', mods: { resist: 1 } },
  'easily bored': { text: 'Move +1, HP -2.', mods: { move: 1, maxHp: -2 } },
  meticulous: { text: 'Throws one tile further.', mods: { throwBonus: 1 } },
};

export const describeTrait = (trait: string) => (TRAITS[trait] ? `${trait} (${TRAITS[trait].text.replace(/\.$/, '')})` : trait);
