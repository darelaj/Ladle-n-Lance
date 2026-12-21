import { expect, test, vi } from 'vitest';
import { CREW_SPRITES } from '../data/recruits';

vi.mock('phaser', () => ({ default: {} }));
const { faceUrl, hasFace, portraitUrl } = await import('./sprites');

test('a crew member with a portrait shows it, everyone else keeps the sprite', () => {
  for (const who of ['sally', 'bob', 'jack']) {
    expect(hasFace(who)).toBe(true);
    expect(faceUrl(who)).toContain(`portraits/${who}.png`);
  }
  expect(hasFace('thug')).toBe(false);
  expect(faceUrl('thug')).toBe(portraitUrl('thug'));
});

test('every crew sprite has a picture to show', () => {
  for (const who of CREW_SPRITES) expect(faceUrl(who), who).toBeTruthy();
});
