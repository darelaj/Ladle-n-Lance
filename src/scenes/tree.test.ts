import { expect, test, vi } from 'vitest';
import { foeNames } from './tree';
import { foeKind } from './ui';

vi.mock('phaser', () => ({ default: {} }));

test('foes of one kind are counted together, and a boss is not called by its number', () => {
  expect(foeNames([{ type: 'boar' }, { type: 'rat' }, { type: 'boar' }])).toBe('Boar x2, Rat');
  expect(foeNames([{ type: 'boss2' }, { type: 'chili_lizard', rank: 'elite' }, { type: 'chili_lizard' }])).toBe('Boss, Elite chili lizard, Chili lizard');
});

test('a foe on the board keeps the number that belongs to its kind, so every boss has its own picture', () => {
  expect(['rat2', 'dread_mech12', 'boss1', 'boss21', 'boss31', 'boss41'].map(foeKind)).toEqual(['rat', 'dread_mech', 'boss', 'boss2', 'boss3', 'boss4']);
});
