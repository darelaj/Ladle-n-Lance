import { expect, test } from 'vitest';
import { startRun } from '../core/run';
import { CREW_SPRITES, starterRoster } from '../data/recruits';
import { campSpots, figureUrl, FIRE_X, homeLayers, runLevels } from './homeArt';

test('only what is built is drawn, the stove in front and the shell at the back', () => {
  expect(homeLayers({ tent: 0, garden: 0, pantry: 0, stove: 0 })).toEqual(['cauldra']);
  expect(homeLayers({ tent: 1, garden: 2, pantry: 4, stove: 1 })).toEqual(['cauldra_stove', 'cauldra_garden', 'cauldra_pantry', 'cauldra_tent', 'cauldra']);
});

test('pantry slots of a run already show the hut', () => {
  const run = startRun(starterRoster(), 1);
  expect(runLevels(run).pantry).toBe(0);
  run.pantryBase = 9;
  expect(runLevels(run)).toEqual({ tent: 0, garden: 0, pantry: 1, stove: 0 });
});

test('one to six stand in a ring round the small fire on her back', () => {
  for (let n = 1; n <= 6; n++) {
    const spots = campSpots(n);
    expect(new Set(spots.map(String)).size).toBe(n);
    for (const [x, y] of spots) {
      expect(Math.abs(x * 4.8 - FIRE_X)).toBeLessThanOrEqual(24);
      expect(y * 2.7).toBeGreaterThanOrEqual(82);
      expect(y * 2.7).toBeLessThanOrEqual(103);
    }
  }
});

test('everyone who can join the crew has a small figure', () => {
  expect(CREW_SPRITES.filter((who) => !figureUrl(who))).toEqual([]);
});
