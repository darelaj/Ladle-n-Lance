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
  dropOthers(scene, 'tiles:', key(theme));
  // only this fight's atlas: each is up to 3 MB
  for (const [path, url] of Object.entries(FILES)) {
    if (nameOf(path) === theme) scene.load.spritesheet(key(theme), url, { frameWidth: 64 * DENSITY, frameHeight: tall(theme) * DENSITY });
  }
  for (const [path, url] of Object.entries(PROPS)) scene.load.image(`prop:${nameOf(path)}`, url);
}

/** Frees the GPU memory of every texture named `prefix...` except `keep`. Call it while loading a scene, when nothing is drawn. */
export function dropOthers(scene: Phaser.Scene, prefix: string, keep: string) {
  for (const k of scene.textures.getTextureKeys()) {
    if (k.startsWith(prefix) && k !== keep) scene.textures.remove(k);
  }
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

/** A barrel or bucket (or biome-varied throwable prop) standing on the tile centred at `at`. */
export function propImage(scene: Phaser.Scene, kind: 'bucket' | 'barrel', at: Point, theme?: string, seed?: number) {
  const variants: string[] = [];
  if (theme) {
    const base = `prop:${theme}_${kind}`;
    if (scene.textures.exists(base)) variants.push(base);
    for (let i = 2; i <= 4; i++) {
      const alt = `${base}_${i}`;
      if (scene.textures.exists(alt)) variants.push(alt);
    }
  }
  const pick = variants.length
    ? variants[Math.abs(Math.round(seed ?? (at.x * 7 + at.y * 13))) % variants.length]
    : `prop:${kind}`;
  return scene.add.image(at.x, at.y + 6, pick).setOrigin(0.5, 1);
}

/** Biome-specific well sprite covering the flat baked-in oval well tile when available. */
export function wellImage(scene: Phaser.Scene, at: Point, theme: string) {
  const alias = theme === 'magical_forest' ? 'forest' : theme;
  const tex = `prop:${alias}_well`;
  if (!scene.textures.exists(tex)) return undefined;
  return scene.add.image(at.x, at.y + 12, tex).setOrigin(0.5, 1);
}
