// What the Flooded Docks looks like around and on the board: art from assets/scenery/docks/ (cut by art/docks.py).
import Phaser from 'phaser';
import type { Grid, Pos } from '../core/grid';
import { depthOf, inStonePatch, ISO, isoCenter, placeHash } from './iso';
import type { Point } from './iso';

const FILES = import.meta.glob('../../assets/scenery/docks/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const WALLS = ['stones', 'crates', 'barrels', 'nets'];
/** Below every block: the sea, the holes in the pier, its posts, and what floats around it. */
const DEPTH = { sea: -1000, hole: -900, prop: -500, light: 999 };

const key = (name: string) => `scenery:${name}`;

export function loadScenery(scene: Phaser.Scene, theme: string) {
  if (theme !== 'docks') return;
  for (const [path, url] of Object.entries(FILES)) scene.load.image(key(path.split('/').pop()!.replace('.png', '')), url);
}

/** Textures already smoothed: every `setFilter` re-uploads the whole image (see tiles.ts). */
const smoothed = new WeakSet<Phaser.Textures.Texture>();

/** Painted art, not pixel art, so it is sampled smoothly. */
function smooth(scene: Phaser.Scene, name: string) {
  const texture = scene.textures.get(key(name));
  if (!smoothed.has(texture)) {
    texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    smoothed.add(texture);
  }
  return key(name);
}

/** The wall standing on tile `p` (centred at `at`): the place's landmark, or one of the ordinary dock walls. */
export function structureImage(scene: Phaser.Scene, p: Pos, at: Point, landmark: { id: string; pos: Pos } | null) {
  const own = landmark && landmark.pos.x === p.x && landmark.pos.y === p.y;
  const name = `wall_${own ? landmark.id : WALLS[placeHash(p) % WALLS.length]}`;
  // pixel art on the characters' grid (one art pixel per unit), standing near the bottom corner of its tile
  return scene.add.image(at.x, at.y + 14, key(name)).setOrigin(0.5, 1);
}

/** A barrel or bucket of the docks, standing on the tile centred at `at`. */
export const docksPropImage = (scene: Phaser.Scene, kind: 'bucket' | 'barrel', at: Point) =>
  scene.add.image(at.x, at.y + 9, key(`prop_${kind}`)).setOrigin(0.5, 1);

/** Warm pools where the back lanterns reach the deck. */
function lanternLight(scene: Phaser.Scene, at: Point) {
  const name = key('glow');
  if (!scene.textures.exists(name)) {
    const canvas = scene.textures.createCanvas(name, 128, 128)!;
    const fade = canvas.context.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, 'rgba(255, 170, 80, 0.3)');
    fade.addColorStop(1, 'rgba(255, 170, 80, 0)');
    canvas.context.fillStyle = fade;
    canvas.context.fillRect(0, 0, 128, 128);
    canvas.refresh();
  }
  // over the blocks and whoever stands there, under highlights' labels
  scene.add.image(at.x, at.y, name).setDisplaySize(220, 110).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.light);
}

/**
 * The sea around the pier, its posts, and the harbour things afloat. Tall things stand only behind the
 * board (x < 0 or y < 0); the near sides get low ones. Drawn once: nothing here changes during a fight.
 */
export function drawDocks(scene: Phaser.Scene, grid: Grid, origin: Point) {
  const h = grid.tiles.length;
  const w = grid.tiles[0].length;
  const sea = scene.add.tileSprite(0, 0, 6000, 4000, smooth(scene, 'sea')).setTileScale(0.5).setTint(0x7d93a8).setDepth(DEPTH.sea);
  scene.tweens.add({ targets: sea, tilePositionX: 256, tilePositionY: 128, duration: 24000, repeat: -1 });

  const holes = scene.add.graphics().setDepth(DEPTH.hole);
  const solid = (x: number, y: number) => !!grid.tiles[y]?.[x] && grid.tiles[y][x].kind !== 'void';
  grid.tiles.forEach((row, y) =>
    row.forEach((t, x) => {
      const c = isoCenter({ x, y }, 0, origin);
      const low = c.y + ISO.base;
      if (t.kind === 'void') {
        // a drop into black water, unlike the blue water tiles one can stand in
        holes.fillStyle(0x03070b, 0.8).fillPoints(
          [[0, -16], [32, 0], [0, 16], [-32, 0]].map(([dx, dy]) => new Phaser.Math.Vector2(c.x + dx, low + dy)), true);
        return;
      }
      if (t.kind === 'water') {
        // open sea: nothing is built on it, but the deck behind a pool shows plain planks, without posts
        const w = isoCenter({ x, y }, t.height, origin);
        for (const [name, dx, behind] of [['poolwall_l', 0, { x, y: y - 1 }], ['poolwall_r', -32, { x: x - 1, y }]] as const) {
          const back = grid.tiles[behind.y]?.[behind.x];
          if (back && back.kind !== 'water' && back.kind !== 'void') {
            const art = (back.kind === 'floor' || back.kind === 'wall') && inStonePatch(behind) ? name.replace('poolwall', 'poolwall_stone') : name;
            scene.add.image(w.x + dx, w.y - 16 + 0.5, smooth(scene, art)).setOrigin(0, 0).setScale(0.25).setDepth(depthOf({ x, y }, 0) + 0.5);
          }
        }
        return;
      }
      // the pier's shadow on the water, under the legs painted on the two near edges
      for (const [dx, near] of [[-16, solid(x, y + 1)], [16, solid(x + 1, y)]] as const) {
        if (!near) holes.fillStyle(0x03070b, 0.35).fillEllipse(c.x + dx, low + 50, 46, 18);
      }
    }),
  );

  for (const p of [{ x: 1, y: h * 0.3 }, { x: w * 0.7, y: 1 }]) lanternLight(scene, isoCenter(p, 0, origin));

  // [art, tile x, tile y, scale]
  const things: [string, number, number, number][] = [
    ['ship', 2, -4.5, 0.75], ['lantern', -1.2, 1, 0.45], ['lantern', 1, -1.2, 0.45], ['banner', -1.6, h * 0.45, 0.45],
    ['net', -2, h * 0.75, 0.45], ['mooring', -1.3, h - 1, 0.4], ['basket', w * 0.7, -1.8, 0.5], ['lantern', w, -1.4, 0.45],
    ['boat', w * 0.45, h + 3.3, 0.6], ['piling', w + 1.8, h * 0.3, 0.4], ['gull', w + 1.5, h * 0.75, 0.45], ['planks', w * 0.85, h + 2.2, 0.4],
  ];
  for (const [name, x, y, scale] of things) {
    const at = isoCenter({ x, y }, 0, origin);
    // sunk a little below the deck: they float
    scene.add.image(at.x, at.y + 24, smooth(scene, name)).setOrigin(0.5, 1).setScale(scale).setDepth(DEPTH.prop + x + y);
  }
}
