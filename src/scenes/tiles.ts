// Block art from assets/tiles/<theme>.png (made by art/terrain.py). A theme without one keeps the drawn blocks.
import Phaser from 'phaser';
import type { Point } from './iso';

const FILES = import.meta.glob('../../assets/tiles/{alley,docks,rooftops,kitchen}.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

/** The top face is 32 pixels tall at the top of an 84 pixel frame. */
const CENTRE = 16 / 84;

const key = (theme: string) => `tiles:${theme}`;

export function loadTiles(scene: Phaser.Scene) {
  for (const [path, url] of Object.entries(FILES)) {
    scene.load.spritesheet(key(path.split('/').pop()!.replace('.png', '')), url, { frameWidth: 64, frameHeight: 84 });
  }
}

export const hasTiles = (scene: Phaser.Scene, theme: string) => scene.textures.exists(key(theme));

export const blockImage = (scene: Phaser.Scene, theme: string, frame: number, at: Point) =>
  scene.add.image(at.x, at.y, key(theme), frame).setOrigin(0.5, CENTRE);
