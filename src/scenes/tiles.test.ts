import { describe, expect, test, vi } from 'vitest';
import { blockImage } from './tiles';

vi.mock('phaser', () => ({ default: { Textures: { FilterMode: { LINEAR: 0 } } } }));

describe('blockImage', () => {
  // Phaser re-uploads the whole atlas to the GPU on every setFilter: once per tile froze the game for seconds.
  test('sets the filter once per atlas, not once per tile', () => {
    const texture = { setFilter: vi.fn() };
    const image = { setOrigin: () => image, setScale: () => image };
    const scene = { textures: { get: () => texture }, add: { image: () => image } } as unknown as Parameters<typeof blockImage>[0];
    for (let i = 0; i < 200; i++) blockImage(scene, 'alley', 0, { x: 0, y: 0 });
    expect(texture.setFilter).toHaveBeenCalledTimes(1);
  });
});
