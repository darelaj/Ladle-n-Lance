// Block art from assets/tiles/<theme>.png and .json (made by art/terrain.py). A theme without them keeps the drawn blocks.
import Phaser from 'phaser';
import type { BlockCounts, Point } from './iso';

const FILES = import.meta.glob('../../assets/tiles/{alley,docks,rooftops,kitchen}.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const COUNTS = import.meta.glob('../../assets/tiles/{alley,docks,rooftops,kitchen}.json', { eager: true, import: 'default' }) as Record<string, BlockCounts>;

export const blockCounts = (theme: string): BlockCounts | undefined => COUNTS[`../../assets/tiles/${theme}.json`];

/** The top face is 32 pixels tall at the top of an 84 pixel frame. */
const CENTRE = 16 / 84;

const key = (theme: string) => `tiles:${theme}`;

export function loadTiles(scene: Phaser.Scene) {
  for (const [path, url] of Object.entries(FILES)) {
    scene.load.spritesheet(key(path.split('/').pop()!.replace('.png', '')), url, { frameWidth: 64, frameHeight: 84 });
  }
}

export const blockImage = (scene: Phaser.Scene, theme: string, frame: number, at: Point) =>
  scene.add.image(at.x, at.y, key(theme), frame).setOrigin(0.5, CENTRE);
