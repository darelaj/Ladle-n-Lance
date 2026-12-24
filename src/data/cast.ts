import type { ThemeId } from './themes';

// Encounters name their foes once; a place swaps the kinds that do not belong there. Swapped once, never chained.
const town = { orc: 'thug', ogre: 'brute', dread_mech: 'bouncer', dread_suit: 'brute' };
const wild = { thug: 'boar', harpooneer: 'goblin', thrower: 'mushroom', bouncer: 'orc', dread_mech: 'orc', dread_suit: 'ogre' };

export const CAST: Record<ThemeId, Record<string, string>> = {
  alley: { ...town, goblin: 'mushroom' },
  rooftops: { ...town, goblin: 'chili_lizard', thrower: 'chili_lizard' },
  kitchen: { ...town, goblin: 'mushroom', thrower: 'chili_lizard' },
  docks: { ...town, thug: 'crab', orc: 'crab', goblin: 'thrower' },
  foundry: { goblin: 'scrap_drone', harpooneer: 'scrap_drone', thrower: 'chili_lizard', orc: 'thug', ogre: 'dread_suit', bouncer: 'dread_mech', brute: 'dread_mech' },
  forest: wild,
  magical_forest: { ...wild, goblin: 'mushroom', harpooneer: 'mushroom' },
  swamp: { ...wild, thug: 'crab' },
};

/** The kind of foe that turns up in `theme` where an encounter names `type`. */
export const castFor = (theme: ThemeId, type: string): string => CAST[theme][type] ?? type;
