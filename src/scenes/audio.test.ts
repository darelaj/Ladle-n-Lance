import { describe, expect, it } from 'vitest';
import { MUSIC, SAMPLES } from './audio';

describe('recorded audio', () => {
  it('has recordings for the sounds the packs cover', () => {
    expect(Object.keys(SAMPLES).sort()).toEqual(['click', 'coin', 'hit', 'reflect', 'shot', 'shove', 'step', 'turn']);
    expect(SAMPLES.hit).toHaveLength(5);
  });

  it('has one song per track', () => {
    expect(Object.keys(MUSIC).sort()).toEqual(['calm', 'camp', 'combat']);
  });
});
