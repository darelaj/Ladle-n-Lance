import { describe, expect, test, vi } from 'vitest';
import { blockImage, loadTiles } from './tiles';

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

describe('loadTiles', () => {
  // All eight atlases are about 12 MB, and a fight is fought in one theme.
  test('loads only the atlas of the theme being fought in', () => {
    const load = { spritesheet: vi.fn(), image: vi.fn() };
    const textures = { getTextureKeys: () => [] };
    loadTiles({ load, textures } as unknown as Parameters<typeof loadTiles>[0], 'docks');
    expect(load.spritesheet.mock.calls.map((c) => c[0])).toEqual(['tiles:docks']);
    expect(load.image.mock.calls.map((c) => c[0])).toEqual(expect.arrayContaining(['prop:barrel', 'prop:bucket']));
  });

  // Each atlas takes about 21 MB of GPU memory; a run passes through several themes.
  test('lets go of the atlases of other themes', () => {
    const load = { spritesheet: vi.fn(), image: vi.fn() };
    const textures = { getTextureKeys: () => ['tiles:docks', 'tiles:alley', 'prop:barrel', 'bob:south-east'], remove: vi.fn() };
    loadTiles({ load, textures } as unknown as Parameters<typeof loadTiles>[0], 'docks');
    expect(textures.remove.mock.calls).toEqual([['tiles:alley']]);
  });
});
