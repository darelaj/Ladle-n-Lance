import { describe, expect, test, vi } from 'vitest';
import { structureImage } from './scenery';

vi.mock('phaser', () => ({ default: { Textures: { FilterMode: { LINEAR: 0 } } } }));

describe('structureImage', () => {
  test('sets smooth sampling once per texture, not once per redraw', () => {
    const texture = { setFilter: vi.fn() };
    const image = { setOrigin: () => image, setScale: () => image };
    const scene = { textures: { get: () => texture }, add: { image: () => image } } as unknown as Parameters<typeof structureImage>[0];
    for (let i = 0; i < 200; i++) structureImage(scene, { x: 1, y: 1 }, { x: 0, y: 0 }, null);
    expect(texture.setFilter).toHaveBeenCalledTimes(1);
  });
});
