import { parseMap } from '../core/grid';
import type { Grid, Pos } from '../core/grid';

/** Up to 8 standing spots on the 7x6 title pier, ordered so the first 3 match the menu mockup. */
export const TITLE_HERO_SLOTS: readonly Pos[] = [
  { x: 2, y: 3 },
  { x: 3, y: 1 },
  { x: 4, y: 3 },
  { x: 1, y: 2 },
  { x: 4, y: 2 },
  { x: 2, y: 1 },
  { x: 3, y: 4 },
  { x: 5, y: 2 },
];

const PIER_TILES = [
  '.....##',
  '......#',
  '.......',
  '#......',
  '##....#',
  '###..##',
];

const PIER_HEIGHTS = [
  '3211100',
  '1111110',
  '1111112',
  '0111111',
  '0021100',
  '0001000',
];

/** Builds the 7x6 Flooded Docks pier shown behind the title menu. */
export function buildTitleGrid(): Grid {
  return parseMap(PIER_TILES, { min: 1, max: 16 }, PIER_HEIGHTS);
}

/** Cycles through hero IDs with wrap-around for keyboard left/right navigation. */
export function cycleHero(ids: readonly string[], current: string, delta: number): string {
  if (!ids.length) return current;
  const idx = ids.indexOf(current);
  if (idx < 0) return ids[0];
  return ids[(idx + delta % ids.length + ids.length) % ids.length];
}

/** Responsive camera zoom for framing the title pier on the right side of the viewport. */
export function titleCameraZoom(width: number, height: number): number {
  return Math.max(1.3, Math.min(2.4, Math.min(width / 640, height / 390)));
}
