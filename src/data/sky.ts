/**
 * The light of an area. Each ingredient the crew wins brings some daylight back, so it grows with every area.
 * `veil` lies over the pictures behind the menus; `sea` tints the water of the docks;
 * `backdrop` tints the picture around the board in the other fights, and `glow` adds a second copy of it on top.
 * With `day` the fights use the daylight pictures (art/build_day.py) instead of the night ones.
 */
export type Sky = { veil: string; sea: number; backdrop: number; glow: { tint: number; alpha: number }; day: boolean };

const SKY: Sky[] = [
  { veil: 'rgb(16 18 52 / 58%)', sea: 0x5a6c84, backdrop: 0x8a90b4, glow: { tint: 0xffffff, alpha: 0 }, day: false },
  { veil: 'rgb(92 44 78 / 22%)', sea: 0xd8a0ac, backdrop: 0xffffff, glow: { tint: 0xffb27a, alpha: 0.18 }, day: false },
  { veil: 'transparent', sea: 0xffffff, backdrop: 0xffffff, glow: { tint: 0xffffff, alpha: 0 }, day: true },
];

/** The light of area `area` (from 0); the last one stays for any area after it. */
export const skyOf = (area: number): Sky => SKY[Math.min(area, SKY.length - 1)];
