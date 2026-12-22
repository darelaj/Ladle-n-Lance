import { expect, test } from 'vitest';
import { balance } from './balance';
import { skyOf } from './sky';

const areas = Array.from({ length: balance.run.areas }, (_, i) => skyOf(i));

test('every area has its own light, and it only gets brighter', () => {
  expect(new Set(areas).size).toBe(balance.run.areas);
  for (let i = 1; i < areas.length; i++) expect(areas[i].glow.alpha).toBeGreaterThan(areas[i - 1].glow.alpha);
});

test('only the first area darkens the backdrop, and only the last shows the menus in full light', () => {
  expect(areas.map((s) => s.backdrop < 0xffffff)).toEqual([true, false, false]);
  expect(areas.map((s) => s.veil === 'transparent')).toEqual([false, false, true]);
});

test('an area past the last keeps the last light', () => {
  expect(skyOf(99)).toBe(areas.at(-1));
});
