// Block art from assets/tiles/<theme>.webp and .json (made by art/terrain.py). A theme without them keeps the drawn blocks.
import Phaser from 'phaser';
import type { BlockCounts, Point } from './iso';

const FILES = import.meta.glob('../../assets/tiles/{alley,docks,rooftops,kitchen,foundry,forest,magical_forest,swamp}.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const COUNTS = import.meta.glob('../../assets/tiles/{alley,docks,rooftops,kitchen,foundry,forest,magical_forest,swamp}.json', { eager: true, import: 'default' }) as Record<string, BlockCounts>;

export const blockCounts = (theme: string): BlockCounts | undefined => COUNTS[`../../assets/tiles/${theme}.json`];

/** Atlas frames are four times the board's 64x84 units (the size they were painted at); the top face is 32 units tall at the top. */
const DENSITY = 4;
/** The docks' frames are taller: they keep the pier's side and its shadow under each block. */
const tall = (theme: string) => (theme === 'docks' ? 112 : 84);

const key = (theme: string) => `tiles:${theme}`;

// the throwables, 32x32 art from assets/props/
const PROPS = import.meta.glob('../../assets/props/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const nameOf = (path: string) => path.split('/').pop()!.replace(/\.(png|webp)$/, '');

export function loadTiles(scene: Phaser.Scene, theme: string) {
  // only this fight's atlas: each is up to 3 MB
  for (const [path, url] of Object.entries(FILES)) {
    if (nameOf(path) === theme) scene.load.spritesheet(key(theme), url, { frameWidth: 64 * DENSITY, frameHeight: tall(theme) * DENSITY });
  }
  for (const [path, url] of Object.entries(PROPS)) scene.load.image(`prop:${nameOf(path)}`, url);
}

/** Atlases already set to smooth sampling. Phaser re-uploads the whole image on every `setFilter`, so only once each. */
const smoothed = new WeakSet<Phaser.Textures.Texture>();

export function blockImage(scene: Phaser.Scene, theme: string, frame: number, at: Point) {
  // The paint is not pixel art: sample it smoothly, unlike the sprites standing on it.
  const texture = scene.textures.get(key(theme));
  if (!smoothed.has(texture)) {
    texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    smoothed.add(texture);
  }
  return scene.add.image(at.x, at.y, key(theme), frame).setOrigin(0.5, 16 / tall(theme)).setScale(1 / DENSITY);
}

/** A barrel or bucket standing on the tile centred at `at`, using the biome's own variant when available. */
export function propImage(scene: Phaser.Scene, kind: 'bucket' | 'barrel', at: Point, theme?: string) {
  const alias = theme === 'rooftops' ? 'alley' : theme;
  const themed = alias ? `prop:${alias}_${kind}` : '';
  const tex = themed && scene.textures.exists(themed) ? themed : `prop:${kind}`;
  return scene.add.image(at.x, at.y + 6, tex).setOrigin(0.5, 1);
}
