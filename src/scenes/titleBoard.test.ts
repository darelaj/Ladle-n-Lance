import { describe, expect, it } from 'vitest';
import { buildTitleGrid, cycleHero, TITLE_HERO_SLOTS, titleCameraZoom } from './titleBoard';

describe('buildTitleGrid', () => {
  it('builds a 7x6 Docks pier with elevated tiles and passable hero slots', () => {
    const grid = buildTitleGrid();
    expect(grid.width).toBe(7);
    expect(grid.height).toBe(6);

    let maxH = 0;
    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        maxH = Math.max(maxH, grid.heightAt({ x, y }));
      }
    }
    expect(maxH).toBeGreaterThanOrEqual(2);

    for (const slot of TITLE_HERO_SLOTS) {
      expect(grid.inBounds(slot)).toBe(true);
      expect(grid.passable(slot)).toBe(true);
    }
  });
});

describe('cycleHero', () => {
  const ids = ['sally', 'bob', 'daisy'];

  it('cycles forward and backward with wrap-around', () => {
    expect(cycleHero(ids, 'sally', 1)).toBe('bob');
    expect(cycleHero(ids, 'daisy', 1)).toBe('sally');
    expect(cycleHero(ids, 'sally', -1)).toBe('daisy');
  });

  it('falls back safely on unknown id or empty list', () => {
    expect(cycleHero(ids, 'unknown', 1)).toBe('sally');
    expect(cycleHero([], 'sally', 1)).toBe('sally');
  });
});

describe('titleCameraZoom', () => {
  it('computes responsive zoom within [1.3, 2.4] at 1440x810 and 1024x768', () => {
    const z1440 = titleCameraZoom(1440, 810);
    const z1024 = titleCameraZoom(1024, 768);
    expect(z1440).toBeGreaterThanOrEqual(1.3);
    expect(z1440).toBeLessThanOrEqual(2.4);
    expect(z1024).toBeGreaterThanOrEqual(1.3);
    expect(z1024).toBeLessThanOrEqual(z1440);
  });
});
