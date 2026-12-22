import { balance } from '../data/balance';
import { COOKING } from '../data/cooking';
import type { Building, BuildingId, Home } from '../data/home';
import { buyPantrySlot } from './meta';
import type { Meta } from './meta';
import { fail, OK } from './types';
import type { Result } from './types';

const LOTS: Building[] = ['tent', 'garden', 'stove'];

export const noHome = (): Home => ({ tent: 0, garden: 0, stove: 0 });

/** A copy of what is built; a save from before the buildings has none. */
export const homeOf = (meta: Meta): Home => ({ ...noHome(), ...meta.home });

export const levelsOf = (meta: Meta): Record<BuildingId, number> => ({ ...homeOf(meta), pantry: meta.pantryUpgrades ?? 0 });

/** The Renown price of each level, first to last. */
export const costsOf = (id: BuildingId): readonly number[] => (id === 'pantry' ? COOKING.pantry.upgradeCost : balance.home[id].cost);

/** What the next level costs, or null when the building is finished. */
export const nextCost = (meta: Meta, id: BuildingId): number | null => costsOf(id)[levelsOf(meta)[id]] ?? null;

/** Buys the next level. A run in progress keeps the levels it set out with. */
export function build(meta: Meta, id: BuildingId): Result {
  if (id === 'pantry') return buyPantrySlot(meta);
  const cost = nextCost(meta, id);
  if (cost === null) return fail('already finished');
  if (meta.renown < cost) return fail('not enough Renown');
  meta.renown -= cost;
  const home = homeOf(meta);
  meta.home = { ...home, [id]: home[id] + 1 };
  return OK;
}

/** Levels built and levels there are, over all four buildings. */
export function built(meta: Meta): { have: number; of: number } {
  const levels = levelsOf(meta);
  const ids: BuildingId[] = [...LOTS, 'pantry'];
  return {
    have: ids.reduce((sum, id) => sum + Math.min(levels[id], costsOf(id).length), 0),
    of: ids.reduce((sum, id) => sum + costsOf(id).length, 0),
  };
}

/** Whether a saved value is a whole level, from 0 to the last, for every building. */
export function validHome(x: unknown): boolean {
  if (typeof x !== 'object' || x === null) return false;
  const home = x as Record<string, unknown>;
  return LOTS.every((id) => {
    const level = home[id];
    return typeof level === 'number' && Number.isInteger(level) && level >= 0 && level <= costsOf(id).length;
  });
}
