import { expect, test } from 'vitest';
import { describeTrait, TRAITS } from './traits';

test('a trait line has no full stop before its closing bracket', () => {
  expect(describeTrait('lazy')).toBe('lazy (HP +4, Move -1)');
  expect(describeTrait('afraid of water')).toBe('afraid of water (Will not walk onto water. Move +1)');
  for (const trait of Object.keys(TRAITS)) expect(describeTrait(trait)).not.toMatch(/\.\)/);
  expect(describeTrait('unknown')).toBe('unknown');
});
