import { describe, expect, it } from 'vitest';
import { describeEffect, effectParts } from './dish';

describe('dish effects', () => {
  it('lists a dish effect piece by piece and marks losses', () => {
    expect(effectParts({ mods: { str: 2, spd: -1 }, coinMult: 0.1 })).toEqual([
      { text: 'Str +2', loss: false }, { text: 'Spd -1', loss: true }, { text: 'Coins +10%', loss: false }]);
    expect(describeEffect({})).toBe('No effect');
  });
});
