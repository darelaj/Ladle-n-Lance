import { balance } from './balance';

/** Built on Cauldra's back with Renown. The pantry was sold before the others and keeps its own count in the save. */
export type Building = 'tent' | 'garden' | 'stove';
export type BuildingId = Building | 'pantry';
/** The level of each building; 0 is an empty lot. */
export type Home = Record<Building, number>;

const { tent, stove } = balance.home;

/** `levels[n]` says what buying level n + 1 gives, `full` what a finished building gives. */
export const BUILDINGS: Record<BuildingId, { name: string; levels: string[]; full: string }> = {
  tent: {
    name: 'Sick tent',
    levels: [`A benched crew member heals an injury after ${tent.restFights} won fight, not ${balance.restFights}.`, 'Treats 1 injury for free in each area.'],
    full: `Injuries heal after ${tent.restFights} won fight on the bench. 1 free treatment in each area.`,
  },
  garden: {
    name: 'Garden',
    levels: ['1 Wild Greens at the first camp of each area.', '1 Rock Spice with every harvest.'],
    full: '1 Wild Greens and 1 Rock Spice at the first camp of each area.',
  },
  pantry: {
    name: 'Pantry',
    levels: Array<string>(4).fill('1 more pantry slot.'),
    full: '4 more pantry slots.',
  },
  stove: {
    name: 'Stove',
    levels: [`+${stove.chance[1]}% chance to cook a dish.`, `+${stove.chance[2]}% chance to cook a dish, up from ${stove.chance[1]}%.`],
    full: `+${stove.chance[2]}% chance to cook a dish.`,
  },
};
