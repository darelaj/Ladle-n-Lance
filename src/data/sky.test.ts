import { expect, test } from 'vitest';
import { balance } from './balance';
import { skyOf } from './sky';
import { THEMES } from './themes';

const areas = Array.from({ length: balance.run.areas }, (_, i) => skyOf(i));

test('every area has its own light: night, dusk with a glow, then real day', () => {
  expect(new Set(areas).size).toBe(balance.run.areas);
  expect(areas.map((s) => s.glow.alpha > 0)).toEqual([false, true, false]);
  expect(areas.map((s) => s.day)).toEqual([false, false, true]);
});

test('every place has a picture for the day', () => {
  const files = Object.keys(import.meta.glob('../../assets/scenery/*/{backdrop-day.webp,sea_day.png}'));
  for (const theme of Object.keys(THEMES)) expect(files.some((f) => f.includes(`/${theme}/`)), theme).toBe(true);
});

test('only the first area darkens the backdrop, and only the last shows the menus in full light', () => {
  expect(areas.map((s) => s.backdrop < 0xffffff)).toEqual([true, false, false]);
  expect(areas.map((s) => s.veil === 'transparent')).toEqual([false, false, true]);
});

test('an area past the last keeps the last light', () => {
  expect(skyOf(99)).toBe(areas.at(-1));
});
