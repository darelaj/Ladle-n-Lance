import { expect, test } from 'vitest';
import { startRun } from '../core/run';
import { starterRoster } from '../data/recruits';
import { campSpots, homeLayers, runLevels } from './homeArt';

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

test('one to six stand in a ring round the fire, or in the old row', () => {
  for (let n = 1; n <= 6; n++) for (const shape of ['ring', 'row'] as const) expect(campSpots(n, shape)).toHaveLength(n);
  const [x, y] = campSpots(4, 'ring')[0];
  expect([x * 4.8, y * 2.7].map(Math.round)).toEqual([195, 192]);
  expect(campSpots(2, 'row')).toEqual([[44.4, 56], [55.6, 52]]);
});
