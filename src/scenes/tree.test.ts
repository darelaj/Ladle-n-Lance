import { expect, test, vi } from 'vitest';
import { foeNames } from './tree';

vi.mock('phaser', () => ({ default: {} }));

test('foes of one kind are counted together, and a boss is not called by its number', () => {
  expect(foeNames([{ type: 'boar' }, { type: 'rat' }, { type: 'boar' }])).toBe('Boar x2, Rat');
  expect(foeNames([{ type: 'boss2' }, { type: 'chili_lizard', rank: 'elite' }, { type: 'chili_lizard' }])).toBe('Boss, Elite chili lizard, Chili lizard');
});
