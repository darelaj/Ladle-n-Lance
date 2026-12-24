// Cauldra's back, the picture behind every camp: one base and one see-through layer per building, all 480x270 and already in place.
import type { Run } from '../core/run';
import { COOKING } from '../data/cooking';
import type { BuildingId } from '../data/home';
import { illustrationUrl } from './illustrations';

/** Front to back. */
const LAYERS: BuildingId[] = ['stove', 'garden', 'pantry', 'tent'];

/** The small fire on her back, across the 480x270 picture. */
export const FIRE_X = 200;

/** Where the feet stand on the 480x270 picture, by crew size: a ring round the fire. */
const RING: [number, number][][] = [
  [[180, 95]],
  [[180, 95], [221, 95]],
  [[179, 95], [185, 83], [221, 95]],
  [[179, 95], [185, 83], [214, 83], [222, 95]],
  [[179, 95], [185, 83], [214, 83], [222, 95], [208, 102]],
  [[179, 95], [185, 83], [214, 83], [222, 95], [191, 102], [208, 102]],
];

/** The buildings a run set out with. */
export const runLevels = (run: Run): Record<BuildingId, number> =>
  ({ ...run.home, pantry: Math.max(0, run.pantryBase - COOKING.pantry.base) });

/** The pictures to stack, front to back. */
export const homeLayers = (levels: Record<BuildingId, number>): string[] =>
  [...LAYERS.filter((id) => levels[id] > 0).map((id) => `cauldra_${id}`), 'cauldra'];

/** A CSS `background-image`: the light over everything, then the pictures. */
export const homeBackground = (levels: Record<BuildingId, number>, veil?: string): string =>
  [...(veil ? [veil] : []), ...homeLayers(levels).map((id) => `url("${illustrationUrl(id)}")`)].join(', ');

/** Each one's feet, in percent of the frame. */
export const campSpots = (n: number): [number, number][] => RING[n - 1].map(([x, y]) => [x / 4.8, y / 2.7]);

const FIGURES = import.meta.glob('../../assets/illustrations/crew/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** A crew member as small as they are on Cauldra's back, from art/build_cauldra.py. */
export const figureUrl = (who: string): string => FIGURES[`../../assets/illustrations/crew/${who}.png`];
