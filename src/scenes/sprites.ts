// Character art from assets/sprites/<who>/. A folder named after a character id or an enemy kind
// replaces the placeholder drawing; nothing else needs to change.
import Phaser from 'phaser';
import type { Facing, Point } from './iso';

const FILES = import.meta.glob('../../assets/sprites/*/{rotations,walk}/{south,north}-{east,west}.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

/** Where the feet are: at the bottom of the 64x64 standing art, row 69 of the 80x80 walk frames. */
const FEET = { stand: 1, walk: 69 / 80 };

/** Pixels a four-legged body reaches below the tile centre, so it stands over it and not behind it. */
const SINK: Record<string, number> = { rat: 6, plague_rat: 6 };

/** The standing art as a plain image URL, for the HTML screens. */
export const portraitUrl = (who: string) => FILES[`../../assets/sprites/${who}/rotations/south-east.png`];

export function loadSprites(scene: Phaser.Scene) {
  for (const [path, url] of Object.entries(FILES)) {
    const [who, kind, file] = path.split('/').slice(-3);
    const facing = file.replace('.png', '');
    if (kind === 'walk') scene.load.spritesheet(`${who}:walk:${facing}`, url, { frameWidth: 80, frameHeight: 80 });
    else scene.load.image(`${who}:${facing}`, url);
  }
}

export const hasSprite = (scene: Phaser.Scene, who: string) => scene.textures.exists(`${who}:south-east`);

export const standingSprite = (scene: Phaser.Scene, who: string, facing: Facing, at: Point) =>
  scene.add.image(at.x, at.y + 2 + (SINK[who] ?? 0), `${who}:${facing}`).setOrigin(0.5, FEET.stand);

export const walkingSprite = (scene: Phaser.Scene, who: string, at: Point) => scene.add.sprite(at.x, at.y + 2, `${who}:south-east`).setOrigin(0.5, FEET.walk);

/** Plays the walk for a direction. Only the two rightward ones are drawn; the others are mirrored. */
export function playWalk(sprite: Phaser.GameObjects.Sprite, who: string, facing: Facing) {
  const drawn = facing.startsWith('south') ? 'south-east' : 'north-east';
  const key = `${who}:walk:${drawn}`;
  const scene = sprite.scene;
  sprite.setFlipX(facing.endsWith('west'));
  if (!scene.textures.exists(key)) {
    sprite.setTexture(`${who}:${drawn}`).setOrigin(0.5, FEET.stand);
    return;
  }
  if (!scene.anims.exists(key)) scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(key, {}), frameRate: 10, repeat: -1 });
  sprite.play(key, true);
}
