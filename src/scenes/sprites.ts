// Character art from assets/sprites/<who>/. A folder named after a character id or an enemy kind
// replaces the placeholder drawing; nothing else needs to change.
import Phaser from 'phaser';
import type { Facing, Point } from './iso';

const FILES = import.meta.glob('../../assets/sprites/*/{rotations,walk,idle,attack,hit,down}/{south,north}-{east,west}.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

/** Where the feet are: at the bottom of the 64x64 standing art, row 69 of the 80x80 walk/anim frames. */
const FEET = { stand: 1, walk: 69 / 80 };

/** Pixels a four-legged body reaches below the tile centre, so it stands over it and not behind it. */
const SINK: Record<string, number> = { rat: 6, plague_rat: 6 };

type AnimKind = 'idle' | 'attack' | 'hit' | 'down';

const drawnFacing = (facing: Facing): 'south-east' | 'north-east' =>
  facing.startsWith('south') ? 'south-east' : 'north-east';

/** The standing art as a plain image URL, for the HTML screens. */
export const portraitUrl = (who: string) => FILES[`../../assets/sprites/${who}/rotations/south-east.png`];

export function loadSprites(scene: Phaser.Scene) {
  for (const [path, url] of Object.entries(FILES)) {
    const [who, kind, file] = path.split('/').slice(-3);
    const facing = file.replace('.png', '');
    if (kind === 'walk' || kind === 'idle' || kind === 'attack') {
      scene.load.spritesheet(`${who}:${kind}:${facing}`, url, { frameWidth: 80, frameHeight: 80 });
    } else if (kind === 'hit' || kind === 'down') {
      scene.load.image(`${who}:${kind}:${facing}`, url);
    } else {
      scene.load.image(`${who}:${facing}`, url);
    }
  }
}

export const hasSprite = (scene: Phaser.Scene, who: string) => scene.textures.exists(`${who}:south-east`);

export const hasAnim = (scene: Phaser.Scene, who: string, kind: AnimKind, facing: Facing) =>
  scene.textures.exists(`${who}:${kind}:${drawnFacing(facing)}`);

export function playIdle(sprite: Phaser.GameObjects.Sprite, who: string, facing: Facing, reducedMotion = false): boolean {
  const drawn = drawnFacing(facing);
  const key = `${who}:idle:${drawn}`;
  const scene = sprite.scene;
  sprite.setFlipX(facing.endsWith('west'));
  if (reducedMotion || !scene.textures.exists(key)) {
    sprite.stop();
    const tex = scene.textures.exists(`${who}:${facing}`) ? `${who}:${facing}` : `${who}:${drawn}`;
    sprite.setTexture(tex).setOrigin(0.5, FEET.stand);
    if (scene.textures.exists(`${who}:${facing}`)) sprite.setFlipX(false);
    return false;
  }
  if (!scene.anims.exists(key)) {
    scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(key, {}), frameRate: 5, repeat: -1 });
  }
  sprite.setOrigin(0.5, FEET.walk);
  sprite.play(key, true);
  return true;
}

export function standingSprite(
  scene: Phaser.Scene,
  who: string,
  facing: Facing,
  at: Point,
  state: 'idle' | 'down' = 'idle',
  reducedMotion = false,
): Phaser.GameObjects.Sprite {
  const y = at.y + 2 + (SINK[who] ?? 0);
  const drawn = drawnFacing(facing);
  if (state === 'down' && scene.textures.exists(`${who}:down:${drawn}`)) {
    return scene.add.sprite(at.x, y, `${who}:down:${drawn}`).setOrigin(0.5, FEET.walk).setFlipX(facing.endsWith('west'));
  }
  const sp = scene.add.sprite(at.x, y, `${who}:${facing}`);
  playIdle(sp, who, facing, reducedMotion);
  return sp;
}

export const walkingSprite = (scene: Phaser.Scene, who: string, at: Point) =>
  scene.add.sprite(at.x, at.y + 2, `${who}:south-east`).setOrigin(0.5, FEET.walk);

export function playActionAnim(
  sprite: Phaser.GameObjects.Sprite,
  who: string,
  kind: 'attack' | 'hit',
  facing: Facing,
  speed = 1,
  reducedMotion = false,
): boolean {
  if (reducedMotion || !hasAnim(sprite.scene, who, kind, facing)) return false;
  const drawn = drawnFacing(facing);
  const key = `${who}:${kind}:${drawn}`;
  const scene = sprite.scene;
  sprite.setFlipX(facing.endsWith('west')).setOrigin(0.5, FEET.walk);
  if (kind === 'attack') {
    if (!scene.anims.exists(key)) {
      scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(key, {}), frameRate: 8, repeat: 0 });
    }
    sprite.play({ key, timeScale: speed }, true);
    sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      if (sprite.active) playIdle(sprite, who, facing, reducedMotion);
    });
    return true;
  }
  sprite.stop();
  sprite.setTexture(key);
  scene.time.delayedCall(Math.round(180 / speed), () => {
    if (sprite.active) playIdle(sprite, who, facing, reducedMotion);
  });
  return true;
}

/** Plays the walk for a direction. Only the two rightward ones are drawn; the others are mirrored. */
export function playWalk(sprite: Phaser.GameObjects.Sprite, who: string, facing: Facing) {
  const drawn = drawnFacing(facing);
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
