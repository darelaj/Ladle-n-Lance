import { describe, expect, test } from 'vitest';
import { BOSS_DROP, DISHES, FOE_DROP, INGREDIENTS, THEME_DROP } from '../data/cooking';
import { THEMES } from '../data/themes';

const CATS = ['meat', 'fish', 'veg', 'spice', 'odd'] as const;

describe('cooking data', () => {
  test('every pair of categories has exactly one dish', () => {
    const keys = Object.values(DISHES).flatMap((d) => (d.main ? [[...d.main].sort().join()] : []));
    const pairs = CATS.flatMap((a, i) => CATS.slice(i).map((b) => [a, b].sort().join()));
    expect(keys.sort()).toEqual(pairs.sort());
  });
  test('every drop and special points at something real', () => {
    for (const id of [...Object.values(THEME_DROP), ...Object.values(FOE_DROP), ...BOSS_DROP]) expect(INGREDIENTS[id]).toBeDefined();
    for (const i of Object.values(INGREDIENTS)) if (i.special) expect(DISHES[i.special]).toBeDefined();
    expect(Object.keys(THEME_DROP).sort()).toEqual(Object.keys(THEMES).sort());
    for (const human of ['thug', 'thrower', 'brute', 'bouncer', 'harpooneer', 'goblin', 'orc', 'ogre']) expect(FOE_DROP[human]).toBeUndefined();
  });
});
