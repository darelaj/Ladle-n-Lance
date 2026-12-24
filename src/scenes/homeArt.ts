// Cauldra's back, the picture behind every camp: one base and one see-through layer per building, all 480x270 and already in place.
import type { Run } from '../core/run';
import { COOKING } from '../data/cooking';
import type { BuildingId } from '../data/home';
import { illustrationUrl } from './illustrations';

/** Front to back. */
const LAYERS: BuildingId[] = ['stove', 'garden', 'pantry', 'tent'];

/** Where the feet stand on the 480x270 picture, by crew size: a ring round the fire. */
const RING: [number, number][][] = [
  [[272, 138]],
  [[244, 138], [300, 138]],
  [[195, 192], [272, 138], [349, 192]],
  [[195, 192], [244, 138], [300, 138], [349, 192]],
  [[186, 196], [222, 136], [272, 140], [322, 136], [358, 196]],
  [[176, 196], [214, 136], [253, 140], [291, 140], [330, 136], [368, 196]],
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

/** Each one's feet, in percent of the frame. The row is a zigzag behind the fire, so neighbouring name plates do not meet. */
export const campSpots = (n: number, shape: 'ring' | 'row'): [number, number][] =>
  shape === 'ring'
    ? RING[n - 1].map(([x, y]) => [x / 4.8, y / 2.7])
    : Array.from({ length: n }, (_, i) => [50 + (i - (n - 1) / 2) * 11.2, i % 2 ? 52 : 56]);
