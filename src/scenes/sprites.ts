// Character art from assets/sprites/<who>/. A folder named after a character id or an enemy kind
// replaces the placeholder drawing; nothing else needs to change.
import Phaser from 'phaser';
import type { Facing, Point } from './iso';

const FILES = import.meta.glob('../../assets/sprites/*/{rotations,walk,idle,attack,hit,down}/{south,north}-{east,west}.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

/** Head-and-chest portraits, assets/portraits/<who>.png. Adding a file is enough: art/slice_portraits.py makes them. */
const PORTRAITS = import.meta.glob('../../assets/portraits/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** Where the feet are: at the bottom of the 64x64 standing art, row 69 of the 80x80 walk/anim frames. */
const FEET = { stand: 1, walk: 69 / 80 };

/** Pixels a four-legged body reaches below the tile centre, so it stands over it and not behind it. */
const SINK: Record<string, number> = { rat: 6, plague_rat: 6 };

type AnimKind = 'idle' | 'attack' | 'hit' | 'down';

const drawnFacing = (facing: Facing): 'south-east' | 'north-east' =>
  facing.startsWith('south') ? 'south-east' : 'north-east';

/** The standing art as a plain image URL, for the HTML screens. */
export const portraitUrl = (who: string, facing = 'south-east') => FILES[`../../assets/sprites/${who}/rotations/${facing}.png`];

export const hasFace = (who: string) => `../../assets/portraits/${who}.png` in PORTRAITS;

/** The portrait, or the standing art for anyone without one. */
export const faceUrl = (who: string) => PORTRAITS[`../../assets/portraits/${who}.png`] ?? portraitUrl(who);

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

export function playIdle(
  sprite: Phaser.GameObjects.Sprite,
  who: string,
  facing: Facing,
  reducedMotion = false,
  phaseSeed?: number,
): boolean {
  const drawn = drawnFacing(facing);
  const key = `${who}:idle:${drawn}`;
  const scene = sprite.scene;
  sprite.setFlipX(facing.endsWith('west')).setScale(1, 1).setAngle(0);
  if (reducedMotion || !scene.textures.exists(key)) {
    sprite.stop();
    const tex = scene.textures.exists(`${who}:${facing}`) ? `${who}:${facing}` : `${who}:${drawn}`;
    sprite.setTexture(tex).setOrigin(0.5, FEET.stand);
    if (scene.textures.exists(`${who}:${facing}`)) sprite.setFlipX(false);
    return false;
  }
  const tex = scene.textures.get(key);
  const count = Math.max(1, tex.frameTotal - 1);
  if (!scene.anims.exists(key)) {
    // 4-frame idles ping-pong smoothly (0->1->2->3->2->1) so breathing never snaps; 6+ frame idles loop natively.
    scene.anims.create({
      key,
      frames: scene.anims.generateFrameNumbers(key, {}),
      frameRate: count <= 4 ? 5.5 : 8,
      yoyo: count <= 4,
      repeat: -1,
    });
  }
  sprite.setOrigin(0.5, FEET.walk);
  const startFrame = phaseSeed !== undefined ? Math.abs(Math.round(phaseSeed)) % count : 0;
  sprite.play({ key, startFrame }, true);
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
  playIdle(sp, who, facing, reducedMotion, at.x * 3 + at.y * 7);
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
    const count = Math.max(1, scene.textures.get(key).frameTotal - 1);
    if (!scene.anims.exists(key)) {
      // Weighted timing for 2-frame attacks (brief anticipation -> snappy strike hold); smooth 12fps for 4+ frame strips.
      const frames = count === 2
        ? [{ key, frame: 0, duration: 95 }, { key, frame: 1, duration: 155 }]
        : scene.anims.generateFrameNumbers(key, {});
      scene.anims.create({ key, frames, frameRate: 12, repeat: 0 });
    }
    sprite.play({ key, timeScale: speed }, true);
    // Anticipation stretch -> impact squash -> spring recovery
    scene.tweens.chain({
      targets: sprite,
      tweens: [
        { scaleX: 0.93, scaleY: 1.07, duration: Math.round(80 / speed), ease: 'Quad.easeOut' },
        { scaleX: 1.13, scaleY: 0.89, duration: Math.round(70 / speed), ease: 'Quad.easeIn' },
        { scaleX: 1, scaleY: 1, duration: Math.round(130 / speed), ease: 'Back.easeOut' },
      ],
    });
    sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      if (sprite.active) playIdle(sprite, who, facing, reducedMotion);
    });
    return true;
  }
  sprite.stop();
  sprite.setTexture(key);
  const prevTint = sprite.tintTopLeft;
  const wasTinted = sprite.isTinted;
  const prevMode = sprite.tintMode;
  sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
  scene.tweens.add({
    targets: sprite,
    scaleX: 1.14,
    scaleY: 0.87,
    duration: Math.round(65 / speed),
    yoyo: true,
    ease: 'Quad.easeOut',
    onComplete: () => { if (sprite.active) sprite.setScale(1, 1); },
  });
  scene.time.delayedCall(Math.round(65 / speed), () => {
    if (!sprite.active) return;
    if (wasTinted) sprite.setTint(prevTint).setTintMode(prevMode);
    else sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
  });
  scene.time.delayedCall(Math.round(190 / speed), () => {
    if (sprite.active) playIdle(sprite, who, facing, reducedMotion);
  });
  return true;
}

/** Plays the walk for a direction (falls back to brisk idle cycling when a character has no walk strip yet). */
export function playWalk(sprite: Phaser.GameObjects.Sprite, who: string, facing: Facing) {
  const drawn = drawnFacing(facing);
  const key = `${who}:walk:${drawn}`;
  const scene = sprite.scene;
  sprite.setFlipX(facing.endsWith('west')).setOrigin(0.5, FEET.walk);
  if (scene.textures.exists(key)) {
    if (!scene.anims.exists(key)) {
      scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(key, {}), frameRate: 11, repeat: -1 });
    }
    sprite.play(key, true);
    return;
  }
  const idleKey = `${who}:idle:${drawn}`;
  if (scene.textures.exists(idleKey)) {
    playIdle(sprite, who, facing, false);
    sprite.anims.timeScale = 2.1;
    return;
  }
  sprite.setTexture(`${who}:${drawn}`).setOrigin(0.5, FEET.stand);
}
