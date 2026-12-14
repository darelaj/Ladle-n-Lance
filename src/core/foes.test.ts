import { describe, expect, test } from 'vitest';
import { ENEMIES } from '../data/enemies';
import { foeStats } from './foes';

describe('foeStats', () => {
  test('a level 1 thug', () => {
    expect(foeStats(ENEMIES.thug, 1)).toEqual({ hp: 16, str: 5, def: 2, res: 1, spd: 2, dex: 2, lck: 2, magic: false });
  });
  test('stats grow with level', () => {
    expect(foeStats(ENEMIES.thug, 12)).toMatchObject({ hp: 23, str: 11, def: 5, spd: 4, dex: 6, lck: 5 });
  });
  test('fast foes gain speed quicker', () => {
    expect(foeStats(ENEMIES.rat, 1).spd).toBe(4);
    expect(foeStats(ENEMIES.rat, 5).spd).toBe(6);
  });
  test('a resist foe is a little harder to hurt', () => {
    expect(foeStats(ENEMIES.bouncer, 1)).toMatchObject({ spd: 0, def: 3, res: 2 });
  });
  test('ranks multiply HP and add to strength', () => {
    expect(foeStats(ENEMIES.thug, 1, 'miniboss')).toMatchObject({ hp: 26, str: 7 });
  });
  test('ranged burners and poisoners use magic, the rest do not', () => {
    expect(foeStats(ENEMIES.thrower, 1).magic).toBe(true);
    expect(foeStats(ENEMIES.goblin, 1).magic).toBe(true);
    expect(foeStats(ENEMIES.rat, 1).magic).toBe(false); // poisons, but up close
    expect(foeStats(ENEMIES.harpooneer, 1).magic).toBe(false);
  });
});
