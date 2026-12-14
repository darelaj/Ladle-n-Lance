import { describe, expect, test, vi } from 'vitest';
import { docksPropImage, structureImage } from './scenery';

vi.mock('phaser', () => ({ default: { Textures: { FilterMode: { LINEAR: 0 } } } }));

describe('structureImage', () => {
  const keys: string[] = [];
  const texture = { setFilter: vi.fn() };
  const image = { setOrigin: () => image, setScale: () => image };
  const scene = { textures: { get: () => texture }, add: { image: (_x: number, _y: number, key: string) => (keys.push(key), image) } } as unknown as Parameters<typeof structureImage>[0];

  test('pixel art is drawn as it is, never smoothed', () => {
    structureImage(scene, { x: 1, y: 1 }, { x: 0, y: 0 }, null);
    docksPropImage(scene, 'barrel', { x: 0, y: 0 });
    expect(texture.setFilter).not.toHaveBeenCalled();
  });

  test('the landmark tile gets its own art, other walls an ordinary one', () => {
    keys.length = 0;
    const landmark = { id: 'crane_quay', pos: { x: 4, y: 1 } };
    structureImage(scene, { x: 4, y: 1 }, { x: 0, y: 0 }, landmark);
    structureImage(scene, { x: 2, y: 1 }, { x: 0, y: 0 }, landmark);
    expect(keys[0]).toBe('scenery:wall_crane_quay');
    expect(keys[1]).toMatch(/^scenery:wall_(crates|stones|barrels|nets)$/);
  });
});
