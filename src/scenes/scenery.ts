// What the Flooded Docks looks like around and on the board: art from assets/scenery/docks/ (cut by art/docks.py).
import Phaser from 'phaser';
import type { Grid, Pos } from '../core/grid';
import type { Sky } from '../data/sky';
import { depthOf, ISO, isoCenter, placeHash } from './iso';
import type { Point } from './iso';
import { dropOthers } from './tiles';

const FILES = import.meta.glob('../../assets/scenery/docks/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const BACKDROPS = import.meta.glob('../../assets/scenery/*/backdrop{,-day}.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const BIOME_WALLS = import.meta.glob('../../assets/scenery/{alley,forest,foundry,kitchen,magical_forest,rooftops,swamp}/wall_*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const WALLS = ['stones', 'crates', 'barrels', 'nets'];
/** Below every block: the sea, the holes in the pier, its posts, and what floats around it. */
const DEPTH = { sea: -1000, hole: -900, prop: -500, light: 999 };
/** Bollard & pier geometry in board units (4 atlas px per unit): cap rises 10u above deck, sea sits 42u below height 0. */
const POST_ABOVE = 10;
const WATERLINE = 42;
const POST_W = 68;
const POST_H = 380;
const BAY_BOTTOM_PX = 130;
const STEP_PX = ISO.step * 4;

const key = (name: string) => `scenery:${name}`;
const backdropKey = (theme: string, day = false) => key(`backdrop:${theme}${day ? ':day' : ''}`);
/** The daytime sky in flat bands, top to bottom: the same as in the pictures (SKY in art/day.mjs). */
const SKY_BANDS = Array.from({ length: 9 }, (_, i) => {
  const mix = (a: number, b: number) => Math.floor(a + ((b - a) * i) / 8);
  return (mix(150, 212) << 16) | (mix(200, 232) << 8) | mix(226, 232);
});

/** Which lantern prop index glows for each biome (from art/slice_biome_props.py). */
const BIOME_LANTERN_IDX: Record<string, number> = {
  alley: 3,
  forest: 3,
  foundry: 2,
  kitchen: 3,
  magical_forest: 3,
  rooftops: 3,
  swamp: 2,
};

export const hasBiomeWalls = (theme: string) =>
  !!BIOME_WALLS[`../../assets/scenery/${theme}/wall_0.png`];

export function loadScenery(scene: Phaser.Scene, theme: string, day = false) {
  const texBackdrop = backdropKey(theme, day);
  dropOthers(scene, key('backdrop:'), texBackdrop);
  if (theme === 'docks') {
    for (const [path, url] of Object.entries(FILES)) scene.load.image(key(path.split('/').pop()!.replace('.png', '')), url);
    return;
  }
  const backdrop = BACKDROPS[`../../assets/scenery/${theme}/backdrop${day ? '-day' : ''}.webp`];
  if (backdrop && !scene.textures.exists(texBackdrop)) {
    scene.load.image(texBackdrop, backdrop);
  }
  for (let i = 0; i < 4; i++) {
    const wallUrl = BIOME_WALLS[`../../assets/scenery/${theme}/wall_${i}.png`];
    const texKey = key(`${theme}:wall_${i}`);
    if (wallUrl && !scene.textures.exists(texKey)) scene.load.image(texKey, wallUrl);
  }
}

/** Two standing things of a place, for a small picture of it on a page. */
export const placeProps = (theme: string): string[] => (theme === 'docks'
  ? ['crates', 'crane_quay'].map((name) => FILES[`../../assets/scenery/docks/wall_${name}.png`])
  : [0, 3].map((i) => BIOME_WALLS[`../../assets/scenery/${theme}/wall_${i}.png`])).filter(Boolean);

/** A bespoke pixel-art wall/prop structure for non-Docks biomes, anchored to its tile center. */
export function biomeWallImage(scene: Phaser.Scene, theme: string, p: Pos, at: Point) {
  const texKey = key(`${theme}:wall_${placeHash(p) % 4}`);
  return crispKey(scene, texKey) ? scene.add.image(at.x, at.y + 15, texKey).setOrigin(0.5, 1) : scene.add.image(at.x, at.y + 15, texKey).setOrigin(0.5, 1);
}

const AMBIENT: Record<string, { tint: number; speedY: [number, number]; scale: [number, number]; alpha: [number, number]; freq: number }> = {
  swamp: { tint: 0x9ef06b, speedY: [-18, -6], scale: [0.6, 1.3], alpha: [0.15, 0.85], freq: 240 },
  forest: { tint: 0xffe484, speedY: [-14, 4], scale: [0.5, 1.1], alpha: [0.15, 0.75], freq: 280 },
  magical_forest: { tint: 0x7be0ff, speedY: [-22, -6], scale: [0.6, 1.4], alpha: [0.2, 0.9], freq: 200 },
  foundry: { tint: 0xff8a3d, speedY: [-45, -18], scale: [0.5, 1.15], alpha: [0.35, 0.95], freq: 140 },
  kitchen: { tint: 0xffc873, speedY: [-28, -10], scale: [0.5, 1.0], alpha: [0.2, 0.7], freq: 260 },
  rooftops: { tint: 0xb8d0f0, speedY: [8, 22], scale: [0.4, 0.9], alpha: [0.12, 0.45], freq: 220 },
  alley: { tint: 0xaab4c2, speedY: [10, 26], scale: [0.4, 0.85], alpha: [0.1, 0.4], freq: 240 },
};

/** Draws the theme's isometric scenery diorama & ambient particles behind non-Docks tactical boards. */
export function drawBiomeScenery(scene: Phaser.Scene, theme: string, grid: Grid, origin: Point, sky?: Sky) {
  const texKey = backdropKey(theme, sky?.day);
  if (!scene.textures.exists(texKey)) return;
  const center = isoCenter({ x: (grid.width - 1) / 2, y: (grid.height - 1) / 2 }, 0, origin);
  const boardSpanW = (grid.width + grid.height) * (ISO.tileW / 2);
  const img = scene.add.image(center.x, center.y - ISO.tileH * 0.35, texKey).setDepth(DEPTH.sea).setAlpha(sky?.day ? 1 : 0.92);
  // Scale the 16:9 diorama so its open center wraps comfortably around the playable board perimeter.
  const targetW = Math.max(1450, boardSpanW * 2.18);
  const scale = targetW / img.width;
  img.setScale(scale).setTint(sky?.backdrop ?? 0xffffff);
  if (sky?.day) {
    // the picture ends before a wide window does: its sky goes on behind it
    const air = scene.add.graphics().setDepth(DEPTH.sea - 1);
    const top = img.y - img.displayHeight / 2;
    const band = img.displayHeight / SKY_BANDS.length;
    SKY_BANDS.forEach((color, i) => {
      const from = i === 0 ? top - 2000 : top + i * band;
      air.fillStyle(color).fillRect(img.x - 3000, from, 6000, i === SKY_BANDS.length - 1 ? 2000 : top + (i + 1) * band - from + 1);
    });
  }
  if (sky?.glow.alpha) {
    // later areas: the same picture added on top of itself, still below the board
    scene.add.image(img.x, img.y, texKey).setScale(scale).setDepth(DEPTH.sea + 1)
      .setBlendMode(Phaser.BlendModes.ADD).setTint(sky.glow.tint).setAlpha(sky.glow.alpha);
  }

  const amb = AMBIENT[theme];
  if (amb) {
    const dotKey = key('ambient:dot');
    if (!scene.textures.exists(dotKey)) {
      const c = scene.textures.createCanvas(dotKey, 8, 8)!;
      const g = c.context.createRadialGradient(4, 4, 0, 4, 4, 4);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.context.fillStyle = g;
      c.context.fillRect(0, 0, 8, 8);
      c.refresh();
    }
    const rx = boardSpanW * 0.62;
    const ry = (grid.width + grid.height) * (ISO.tileH / 2) * 0.62;
    scene.add.particles(center.x, center.y, dotKey, {
      x: { min: -rx, max: rx },
      y: { min: -ry, max: ry },
      speedX: { min: -12, max: 12 },
      speedY: { min: amb.speedY[0], max: amb.speedY[1] },
      scale: { start: amb.scale[1], end: amb.scale[0] },
      alpha: { start: amb.alpha[1], end: amb.alpha[0] },
      lifespan: { min: 2200, max: 4200 },
      frequency: amb.freq,
      quantity: 1,
      tint: amb.tint,
      blendMode: Phaser.BlendModes.ADD,
    }).setDepth(DEPTH.light);
  }

  // Perimeter corner lanterns / braziers & soft warm light pools matching Flooded Docks.
  const lanternIdx = BIOME_LANTERN_IDX[theme];
  if (lanternIdx !== undefined) {
    const lanternKey = key(`${theme}:wall_${lanternIdx}`);
    if (scene.textures.exists(lanternKey)) {
      crispKey(scene, lanternKey);
      const solidAt = (x: number, y: number) => {
        const t = grid.tiles[y]?.[x];
        return !!t && t.kind !== 'void' && (theme !== 'swamp' || t.kind !== 'water');
      };
      const corners: [Pos, Pos][] = [
        [{ x: -1, y: -1 }, { x: 0, y: 0 }],
        [{ x: grid.width, y: -1 }, { x: grid.width - 1, y: 0 }],
        [{ x: -1, y: grid.height }, { x: 0, y: grid.height - 1 }],
        [{ x: grid.width, y: grid.height }, { x: grid.width - 1, y: grid.height - 1 }],
      ];
      for (const [cp, anchor] of corners) {
        if (!solidAt(anchor.x, anchor.y)) continue;
        const at = isoCenter(cp, 0, origin);
        if (theme === 'swamp') {
          scene.add.ellipse(at.x, at.y + 10, 26, 12, 0x0b1612, 0.55).setDepth(depthOf(cp, 1));
        }
        scene.add.image(at.x, at.y + 12, lanternKey).setOrigin(0.5, 1).setDepth(depthOf(cp, 2));
        lanternLight(scene, { x: at.x, y: at.y - 26 }, 210, 130, DEPTH.light, 0.85);
      }
      // Two extra subtle edge props framing the upper sides (skip rooftops/swamp where outer edges drop into void/water)
      if (theme !== 'rooftops' && theme !== 'swamp') {
        const edges: [Pos, Pos][] = [
          [{ x: Math.floor(grid.width / 2), y: -1 }, { x: Math.floor(grid.width / 2), y: 0 }],
          [{ x: -1, y: Math.floor(grid.height / 2) }, { x: 0, y: Math.floor(grid.height / 2) }],
        ];
        edges.forEach(([ep, anchor], i) => {
          if (!solidAt(anchor.x, anchor.y)) return;
          const propKey = key(`${theme}:wall_${i % 2}`);
          if (!scene.textures.exists(propKey)) return;
          crispKey(scene, propKey);
          const at = isoCenter(ep, 0, origin);
          scene.add.image(at.x, at.y + 14, propKey).setOrigin(0.5, 1).setDepth(depthOf(ep, 1));
        });
      }
    }
  }
}

/** Textures already smoothed: every `setFilter` re-uploads the whole image (see tiles.ts). */
const smoothed = new WeakSet<Phaser.Textures.Texture>();

/** Hard-edged pier pieces on the half-unit grid: nearest sampling keeps the boards crisp. */
function crispKey(scene: Phaser.Scene, texKey: string) {
  const texture = scene.textures.get(texKey);
  if (!smoothed.has(texture)) {
    texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    smoothed.add(texture);
  }
  return texKey;
}

/** Painted art, not pixel art, so it is sampled smoothly. */
function smoothKey(scene: Phaser.Scene, texKey: string) {
  const texture = scene.textures.get(texKey);
  if (!smoothed.has(texture)) {
    texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    smoothed.add(texture);
  }
  return texKey;
}

const smooth = (scene: Phaser.Scene, name: string) => smoothKey(scene, key(name));

const sourceImage = (scene: Phaser.Scene, name: string) =>
  scene.textures.get(key(name)).getSourceImage() as HTMLImageElement;

/** Screen position of grid corner `(vx, vy)` at elevation `elev`. */
const isoCorner = (vx: number, vy: number, elev: number, origin: Point): Point => ({
  x: origin.x + (vx - vy) * (ISO.tileW / 2),
  y: origin.y + (vx + vy) * (ISO.tileH / 2) - ISO.tileH / 2 - elev * ISO.step,
});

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

/** Warm amber pool where a pier lantern reaches the deck or shimmers on the dark sea. */
function lanternLight(scene: Phaser.Scene, at: Point, width = 200, height = 100, depth = DEPTH.light, alpha = 1) {
  const name = key('glow');
  if (!scene.textures.exists(name)) {
    const canvas = scene.textures.createCanvas(name, 128, 128)!;
    const fade = canvas.context.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, 'rgba(255, 178, 86, 0.34)');
    fade.addColorStop(0.55, 'rgba(255, 162, 68, 0.12)');
    fade.addColorStop(1, 'rgba(255, 155, 60, 0)');
    canvas.context.fillStyle = fade;
    canvas.context.fillRect(0, 0, 128, 128);
    canvas.refresh();
  }
  scene.add.image(at.x, at.y, name).setDisplaySize(width, height).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD).setDepth(depth);
}

type EdgeDir = 'fl' | 'fr' | 'bl' | 'br';
type PierPost = { vx: number; vy: number; height: number; isFront: boolean; maxBayDepth: number; edges: Set<EdgeDir> };
type FrontRun = { axis: 'x' | 'y'; fixed: number; from: number; to: number; height: number; stops: number[] };

/** Void tiles connected to outside the map (true open sea, as opposed to interior pits or pools). */
function findOuterVoid(grid: Grid): Set<string> {
  const h = grid.tiles.length;
  const w = grid.tiles[0].length;
  const seen = new Set<string>();
  const queue: Pos[] = [];
  const push = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h || grid.tiles[y][x].kind !== 'void') return;
    const k = `${x},${y}`;
    if (seen.has(k)) return;
    seen.add(k);
    queue.push({ x, y });
  };
  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }
  while (queue.length) {
    const p = queue.shift()!;
    push(p.x + 1, p.y);
    push(p.x - 1, p.y);
    push(p.x, p.y + 1);
    push(p.x, p.y - 1);
  }
  return seen;
}

/**
 * Full-thickness wharf piling cached per deck elevation `0..3`, with wet sea-damp darkening at the
 * submerged base and painted waterline foam ripples + dark reflection hugging the leg in the water.
 */
/** `drop` is how far below the deck the water lies, in board units. */
function frontPostTexture(scene: Phaser.Scene, drop: number, owned: string[]): string {
  const texKey = key(`post_d${drop}`);
  if (scene.textures.exists(texKey)) return crispKey(scene, texKey);
  const cropH = Math.min(POST_H, (POST_ABOVE + drop) * 4);
  const cw = 104;
  const ch = cropH + 22;
  const cx = cw / 2;
  const canvas = scene.textures.createCanvas(texKey, cw, ch)!;
  const ctx = canvas.context;

  // 1. Full-thickness painted piling from bevelled deck-level cap straight down into the sea
  ctx.drawImage(sourceImage(scene, 'post'), 0, 0, POST_W, cropH, cx - POST_W / 2, 0, POST_W, cropH);

  // 2. Wet sea-damp / algae darkening gradient over the bottom 40px right above the waterline
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const wet = ctx.createLinearGradient(0, cropH - 42, 0, cropH);
  wet.addColorStop(0, 'rgba(10, 20, 24, 0)');
  wet.addColorStop(0.6, 'rgba(8, 18, 22, 0.28)');
  wet.addColorStop(1, 'rgba(6, 15, 19, 0.56)');
  ctx.fillStyle = wet;
  ctx.fillRect(0, cropH - 42, cw, 44);
  ctx.restore();

  // 3. Submerged shadow and foam in the same 4 px blocks as the art
  const block = (color: string, dx: number, dy: number, bw: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(cx + dx * 4, cropH + dy * 4, bw * 4, 4);
  };
  ctx.save();
  ctx.globalCompositeOperation = 'destination-over';
  block('rgba(4, 9, 15, 0.55)', -9, 0, 18);
  block('rgba(4, 9, 15, 0.55)', -7, 1, 14);
  ctx.restore();
  block('rgba(186, 224, 236, 0.55)', -10, 0, 3);
  block('rgba(186, 224, 236, 0.55)', 7, 0, 3);
  block('rgba(218, 242, 248, 0.45)', -6, 1, 12);

  canvas.refresh();
  owned.push(texKey);
  return crispKey(scene, texKey);
}

/**
 * Along every open-sea outer edge: one continuous composed painted pier side per run (layered beams,
 * recessed vertical boards, corner knee-braces, thick braided rope swags, open shadow under the pier),
 * locked to deduplicated full-thickness wharf pilings running unbroken from deck level into the water,
 * plus pier-mounted lanterns. The far edges stay clean.
 */
function pierPosts(scene: Phaser.Scene, grid: Grid, origin: Point) {
  const h = grid.tiles.length;
  const w = grid.tiles[0].length;
  const outerVoid = findOuterVoid(grid);
  const isDeck = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && grid.tiles[y][x].kind !== 'void' && grid.tiles[y][x].kind !== 'water';
  const isOpenSea = (x: number, y: number) => x < 0 || y < 0 || x >= w || y >= h || outerVoid.has(`${x},${y}`);

  const posts = new Map<string, PierPost>();
  const frontRuns: FrontRun[] = [];
  const ownedTextures: string[] = [];

  // tiles in front of a corner hide the leg and would leave only the cap poking out of the deck
  const hidden = (vx: number, vy: number, height: number) =>
    (isDeck(vx, vy) && grid.tiles[vy][vx].height >= height) || (isDeck(vx + 1, vy) && isDeck(vx, vy + 1));

  const addPost = (vx: number, vy: number, height: number, isFront: boolean, dir: EdgeDir, bayDepth = -Infinity) => {
    const k = `${vx},${vy}`;
    const existing = posts.get(k);
    if (existing) {
      existing.height = Math.max(existing.height, height);
      existing.isFront = existing.isFront || isFront;
      existing.maxBayDepth = Math.max(existing.maxBayDepth, bayDepth);
      existing.edges.add(dir);
    } else {
      posts.set(k, { vx, vy, height, isFront, maxBayDepth: bayDepth, edges: new Set([dir]) });
    }
  };

  const addRun = (axis: 'x' | 'y', fixed: number, from: number, to: number, height: number, isFront: boolean, dir: EdgeDir) => {
    const stops: number[] = [];
    for (let i = from; i < to; i += 2) stops.push(i);
    stops.push(to);
    for (const s of stops) {
      const vx = axis === 'x' ? s : fixed;
      const vy = axis === 'x' ? fixed : s;
      addPost(vx, vy, height, isFront, dir);
    }
    if (isFront) {
      frontRuns.push({ axis, fixed, from, to, height, stops });
    }
  };

  // Scan maximal same-height outer runs along all four directions
  const scanRow = (dir: 'fl' | 'br', dy: number, isFront: boolean, faces = isOpenSea, run = addRun) => {
    for (let y = 0; y < h; y++) {
      let x = 0;
      while (x < w) {
        if (!isDeck(x, y) || !faces(x, y + dy)) {
          x++;
          continue;
        }
        const elev = grid.tiles[y][x].height;
        const start = x;
        while (x < w && isDeck(x, y) && faces(x, y + dy) && grid.tiles[y][x].height === elev) x++;
        run('x', dy > 0 ? y + 1 : y, start, x, elev, isFront, dir);
      }
    }
  };
  const scanCol = (dir: 'fr' | 'bl', dx: number, isFront: boolean, faces = isOpenSea, run = addRun) => {
    for (let x = 0; x < w; x++) {
      let y = 0;
      while (y < h) {
        if (!isDeck(x, y) || !faces(x + dx, y)) {
          y++;
          continue;
        }
        const elev = grid.tiles[y][x].height;
        const start = y;
        while (y < h && isDeck(x, y) && faces(x + dx, y) && grid.tiles[y][x].height === elev) y++;
        run('y', dx > 0 ? x + 1 : x, start, y, elev, isFront, dir);
      }
    }
  };
  scanRow('fl', 1, true);
  scanCol('fr', 1, true);
  scanCol('bl', -1, false);
  scanRow('br', -1, false);

  // Compose one continuous painted CanvasTexture per front open-sea run, then display per bay for exact depth
  if (scene.textures.exists(key('bay_l2'))) {
    frontRuns.forEach((run, idx) => {
      const len = run.to - run.from;
      const side = run.axis === 'x' ? 'l' : 'r';
      const cw = len * 128;
      const ch = len * 64 + 172 + run.height * STEP_PX;
      const runKey = key(`pier_run_${idx}`);
      if (scene.textures.exists(runKey)) scene.textures.remove(runKey);
      const canvas = scene.textures.createCanvas(runKey, cw, ch)!;
      const ctx = canvas.context;

      const bayPlacements: { bx: number; span: 1 | 2; a: number; b: number }[] = [];
      for (let i = 0; i < run.stops.length - 1; i++) {
        const a = run.stops[i];
        const b = run.stops[i + 1];
        const ka = a - run.from;
        const kb = b - run.from;
        const span = (kb - ka) as 1 | 2;
        const bx = run.axis === 'x' ? ka * 128 : (len - kb) * 128;
        const by = ka * 64;
        ctx.drawImage(sourceImage(scene, `bay_${side}${span}`), bx, by);
        for (let t = 0; t < run.height; t++) {
          ctx.drawImage(sourceImage(scene, `sub_${side}${span}`), bx, by + BAY_BOTTOM_PX + t * STEP_PX);
        }
        bayPlacements.push({ bx, span, a, b });
      }
      canvas.refresh();
      ownedTextures.push(runKey);
      crispKey(scene, runKey);

      const ptStart = isoCorner(run.axis === 'x' ? run.from : run.fixed, run.axis === 'x' ? run.fixed : run.from, run.height, origin);
      const ptEnd = isoCorner(run.axis === 'x' ? run.to : run.fixed, run.axis === 'x' ? run.fixed : run.to, run.height, origin);
      const originRunX = run.axis === 'x' ? ptStart.x : ptEnd.x;
      const originRunY = ptStart.y;

      for (const bp of bayPlacements) {
        // Frontmost tile covered by this bay determines its exact isometric sort depth
        const frontX = run.axis === 'x' ? bp.b - 1 : run.fixed - 1;
        const frontY = run.axis === 'x' ? run.fixed - 1 : bp.b - 1;
        const bayDepth = (frontX + frontY) * 10 + 0.35;
        scene.add.image(originRunX, originRunY, runKey)
          .setOrigin(0, 0)
          .setScale(0.25)
          .setCrop(bp.bx, 0, bp.span * 128, ch)
          .setDepth(bayDepth);
        const dir: EdgeDir = run.axis === 'x' ? 'fl' : 'fr';
        addPost(run.axis === 'x' ? bp.a : run.fixed, run.axis === 'x' ? run.fixed : bp.a, run.height, true, dir, bayDepth);
        addPost(run.axis === 'x' ? bp.b : run.fixed, run.axis === 'x' ? run.fixed : bp.b, run.height, true, dir, bayDepth);
      }
    });
  }

  // Draw deduplicated full-thickness pilings locked seamlessly onto bay joins and standing in the water
  const postDepthOf = (p: PierPost) => {
    const base = (p.vx + p.vy - 1) * 10 + 0.5;
    return !isDeck(p.vx, p.vy) && p.maxBayDepth > -Infinity ? Math.max(base, p.maxBayDepth + 0.2) : base;
  };
  if (scene.textures.exists(key('post'))) {
    for (const p of posts.values()) {
      const deckPt = isoCorner(p.vx, p.vy, p.height, origin);
      const topY = deckPt.y - POST_ABOVE;
      const depth = postDepthOf(p);
      // only the two near edges carry pilings: a bollard cut off at the far edge reads as a stray stump
      if (!p.isFront || hidden(p.vx, p.vy, p.height)) continue;
      const texKey = frontPostTexture(scene, WATERLINE + Math.min(3, Math.max(0, p.height)) * ISO.step, ownedTextures);
      scene.add.image(deckPt.x, topY, texKey).setOrigin(0.5, 0).setScale(0.25).setDepth(depth);
    }
  }

  // Near walls that drop into a pool carry pilings too, ending at the pool surface one level below height 0
  const isPool = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && !isDeck(x, y) && !isOpenSea(x, y);
  const poolPosts = new Map<string, { vx: number; vy: number; height: number }>();
  const addPoolRun: typeof addRun = (axis, fixed, from, to, height) => {
    for (let i = from; i < to + 2; i += 2) {
      const vx = axis === 'x' ? Math.min(i, to) : fixed;
      const vy = axis === 'x' ? fixed : Math.min(i, to);
      const k = `${vx},${vy}`;
      if (!posts.get(k)?.isFront) poolPosts.set(k, { vx, vy, height: Math.max(height, poolPosts.get(k)?.height ?? 0) });
    }
  };
  scanRow('fl', 1, true, isPool, addPoolRun);
  scanCol('fr', 1, true, isPool, addPoolRun);
  if (scene.textures.exists(key('post'))) {
    for (const p of poolPosts.values()) {
      if (hidden(p.vx, p.vy, p.height)) continue;
      const deckPt = isoCorner(p.vx, p.vy, p.height, origin);
      const texKey = frontPostTexture(scene, (p.height + 1) * ISO.step + 4, ownedTextures);
      scene.add
        .image(deckPt.x, deckPt.y - POST_ABOVE, texKey)
        .setOrigin(0.5, 0)
        .setScale(0.25)
        .setDepth((p.vx + p.vy - 1) * 10 + 0.5);
    }
  }

  // Clean up dynamic per-battle textures on Scene shutdown so restarts never leak or show stale pier runs
  if (ownedTextures.length) {
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const k of ownedTextures) {
        if (scene.textures.exists(k)) scene.textures.remove(k);
      }
    });
  }

  // Mount warm lanterns directly on selected pier posts (tall gallows on back edges, hanging lanterns on front)
  const touchesWall = (vx: number, vy: number) =>
    [
      [vx - 1, vy - 1],
      [vx, vy - 1],
      [vx - 1, vy],
      [vx, vy],
    ].some(([tx, ty]) => grid.tiles[ty]?.[tx]?.kind === 'wall');
  const pickPost = (list: PierPost[], frac: number, avoid: PierPost[] = []) => {
    const far = (p: PierPost) => avoid.every((o) => Math.abs(o.vx - p.vx) + Math.abs(o.vy - p.vy) >= 4);
    const open = list.filter((p) => !touchesWall(p.vx, p.vy) && p.height <= 1 && far(p));
    const pool = open.length ? open : list.filter(far);
    if (!pool.length) return undefined;
    return pool[Math.round((pool.length - 1) * frac)];
  };

  const chosen: PierPost[] = [];
  const backLeft = [...posts.values()].filter((p) => p.edges.has('bl') && !p.isFront).sort((a, b) => a.vy - b.vy);
  const backRight = [...posts.values()].filter((p) => p.edges.has('br') && !p.isFront).sort((a, b) => a.vx - b.vx);
  const backPicks: [PierPost | undefined, boolean][] = [
    [pickPost(backLeft, 0.35, chosen), false],
  ];
  if (backPicks[0][0]) chosen.push(backPicks[0][0]);
  const br1 = pickPost(backRight, 0.3, chosen);
  if (br1) {
    backPicks.push([br1, true]);
    chosen.push(br1);
  }
  const br2 = pickPost(backRight, 0.8, chosen);
  if (br2) {
    backPicks.push([br2, true]);
    chosen.push(br2);
  }

  for (const [p, flip] of backPicks) {
    if (!p) continue;
    const deckPt = isoCorner(p.vx, p.vy, p.height, origin);
    const depth = postDepthOf(p) + 0.05;
    scene.add.image(deckPt.x, deckPt.y + 6, smooth(scene, 'lantern'))
      .setFlipX(flip)
      .setOrigin(flip ? 0.68 : 0.32, 0.92)
      .setScale(0.36)
      .setDepth(depth);
    lanternLight(scene, { x: deckPt.x + (flip ? -16 : 16), y: deckPt.y + 10 }, 210, 108, DEPTH.light, 0.9);
  }

  if (scene.textures.exists(key('post_lantern'))) {
    const frontLeft = [...posts.values()].filter((p) => p.edges.has('fl')).sort((a, b) => a.vx - b.vx);
    const frontRight = [...posts.values()].filter((p) => p.edges.has('fr')).sort((a, b) => a.vy - b.vy);
    const frontPicks: [PierPost | undefined, boolean][] = [];
    const fl1 = pickPost(frontLeft, 0.25, chosen);
    if (fl1) {
      frontPicks.push([fl1, false]);
      chosen.push(fl1);
    }
    const fr1 = pickPost(frontRight, 0.55, chosen);
    if (fr1) {
      frontPicks.push([fr1, true]);
      chosen.push(fr1);
    }
    for (const [p, flip] of frontPicks) {
      if (!p) continue;
      const deckPt = isoCorner(p.vx, p.vy, p.height, origin);
      const waterY = isoCorner(p.vx, p.vy, 0, origin).y + WATERLINE;
      const depth = postDepthOf(p) + 0.1;
      scene.add.image(deckPt.x + (flip ? -6 : 6), deckPt.y - 9, smooth(scene, 'post_lantern'))
        .setFlipX(flip)
        .setOrigin(flip ? 0.85 : 0.15, 0.1)
        .setScale(0.28)
        .setDepth(depth);
      lanternLight(scene, { x: deckPt.x + (flip ? -10 : 10), y: deckPt.y - 4 }, 185, 92, DEPTH.light, 0.85);
      lanternLight(scene, { x: deckPt.x + (flip ? -4 : 4), y: waterY + 6 }, 96, 44, DEPTH.sea + 20, 0.9);
    }
  }
}

/**
 * Soft grounding shadows where raised pier terraces meet lower decks, plus wharf overhang shadows
 * and faint waterline foam along sunken canal edges. Drawn into `out` so tide updates stay in sync.
 */
export function drawDeckGrounding(scene: Phaser.Scene, ground: Grid, origin: Point, out: Phaser.GameObjects.GameObject[]) {
  const isDeck = (x: number, y: number) => {
    const tile = ground.tiles[y]?.[x];
    return !!tile && tile.kind !== 'void' && tile.kind !== 'water';
  };
  ground.tiles.forEach((row, y) =>
    row.forEach((t, x) => {
      if (t.kind === 'void') return;
      const nwHigher = isDeck(x - 1, y) && ground.tiles[y][x - 1].height > t.height;
      const neHigher = isDeck(x, y - 1) && ground.tiles[y - 1][x].height > t.height;
      if (!nwHigher && !neHigher) return;
      const c = isoCenter({ x, y }, t.height, origin);
      const gfx = scene.add.graphics().setDepth(depthOf({ x, y }, 0) + 0.25);
      out.push(gfx);
      const water = t.kind === 'water';
      const outerA = water ? 0.26 : 0.16;
      const innerA = water ? 0.36 : 0.26;
      if (nwHigher) {
        const band = (d: number, alpha: number) =>
          gfx.fillStyle(0x060a10, alpha).fillPoints(
            [
              new Phaser.Math.Vector2(c.x, c.y - 16),
              new Phaser.Math.Vector2(c.x - 32, c.y),
              new Phaser.Math.Vector2(c.x - 32 + d, c.y + d * 0.5),
              new Phaser.Math.Vector2(c.x + d, c.y - 16 + d * 0.5),
            ],
            true,
          );
        band(9, outerA);
        band(3.5, innerA);
        if (water) gfx.lineStyle(1, 0x9fc4cf, 0.22).lineBetween(c.x - 31, c.y + 0.5, c.x - 1, c.y - 15.5);
      }
      if (neHigher) {
        const band = (d: number, alpha: number) =>
          gfx.fillStyle(0x060a10, alpha).fillPoints(
            [
              new Phaser.Math.Vector2(c.x, c.y - 16),
              new Phaser.Math.Vector2(c.x + 32, c.y),
              new Phaser.Math.Vector2(c.x + 32 - d, c.y + d * 0.5),
              new Phaser.Math.Vector2(c.x - d, c.y - 16 + d * 0.5),
            ],
            true,
          );
        band(9, outerA);
        band(3.5, innerA);
        if (water) gfx.lineStyle(1, 0x9fc4cf, 0.22).lineBetween(c.x + 1, c.y - 15.5, c.x + 31, c.y + 0.5);
      }
    }),
  );
}

/**
 * The sea around the pier, its posts, and the harbour things afloat. Tall things stand only behind the
 * board (x < 0 or y < 0); the near sides get low ones. Drawn once: nothing here changes during a fight.
 * `drops` marks the tiles one can fall through; a pier that is only a picture has none.
 */
export function drawDocks(scene: Phaser.Scene, grid: Grid, origin: Point, sky?: Sky, drops = true) {
  const h = grid.tiles.length;
  const w = grid.tiles[0].length;
  const sea = scene.add.tileSprite(0, 0, 6000, 4000, smooth(scene, sky?.day ? 'sea_day' : 'sea')).setTileScale(0.5).setTint(sky?.sea ?? 0x7d93a8).setDepth(DEPTH.sea);
  scene.tweens.add({ targets: sea, tilePositionX: 256, tilePositionY: 128, duration: 24000, repeat: -1 });

  const holes = scene.add.graphics().setDepth(DEPTH.hole);
  grid.tiles.forEach((row, y) =>
    row.forEach((t, x) => {
      if (!drops || t.kind !== 'void') return;
      const c = isoCenter({ x, y }, 0, origin);
      const low = c.y + ISO.step;
      // a drop into black water, unlike the blue water tiles one can stand in
      holes.fillStyle(0x03070b, 0.55).fillPoints(
        [[0, -16], [32, 0], [0, 16], [-32, 0]].map(([dx, dy]) => new Phaser.Math.Vector2(c.x + dx, low + dy)),
        true,
      );
    }),
  );

  pierPosts(scene, grid, origin);

  // [art, tile x, tile y, scale] — lanterns are mounted directly on pier posts above
  const things: [string, number, number, number][] = [
    ['ship', 2, -4.5, 0.75], ['banner', -1.6, h * 0.45, 0.45],
    ['net', -2, h * 0.75, 0.45], ['mooring', -1.3, h - 1, 0.4], ['basket', w * 0.7, -1.8, 0.5],
    ['boat', w * 0.45, h + 3.3, 0.6], ['piling', w + 1.8, h * 0.3, 0.4], ['gull', w + 1.5, h * 0.75, 0.45], ['planks', w * 0.85, h + 2.2, 0.4],
  ];
  for (const [name, x, y, scale] of things) {
    const at = isoCenter({ x, y }, 0, origin);
    // sunk a little below the deck: they float
    scene.add.image(at.x, at.y + 24, smooth(scene, name)).setOrigin(0.5, 1).setScale(scale).setDepth(DEPTH.prop + x + y);
  }
}
