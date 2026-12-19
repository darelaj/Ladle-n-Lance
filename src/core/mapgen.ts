import { balance } from '../data/balance';
import type { Core } from '../data/cores';
import type { Theme } from '../data/themes';
import { parseMap } from './grid';
import type { Pos } from './grid';

export type GeneratedMap = {
  rows: string[];
  heights: string[];
  props: { kind: 'bucket' | 'barrel'; x: number; y: number }[];
  /** Where the core's landmark and tide tiles ended up. */
  landmark?: Pos;
  tide?: Pos[];
};
type Size = 12 | 14 | 16;

const DIRS: Pos[] = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
const ATTEMPTS = 60;
/** Share of all tiles raised, a little over the 15% of walkable ones every theme should average. */
const HIGH_GROUND = 0.17;

/** A map for one fight. Every walkable tile is connected; if random tries all fail, the ground around the core is left flat. */
export function generateMap(theme: Theme, size: Size, rng: () => number, boss = false, core?: Core): GeneratedMap {
  for (let i = 0; i < ATTEMPTS; i++) {
    const m = draft(theme, size, rng, boss, core);
    if (playable(m)) return m;
  }
  return draft({ ...theme, voids: 0, water: 0, slick: 0, dirty: 0, hills: 0, barrels: 0, buckets: 0, wellChance: 0 }, size, rng, boss, core);
}

function draft(theme: Theme, size: Size, rng: () => number, boss: boolean, core?: Core): GeneratedMap {
  const int = (n: number) => Math.floor(rng() * n);
  const take = <T>(list: T[]): T => list.splice(int(list.length), 1)[0];
  const glyph = Array.from({ length: size }, () => Array<string>(size).fill('.'));
  const height = Array.from({ length: size }, () => Array<number>(size).fill(0));
  const cells = (xs: number[], from: number, to: number) => xs.flatMap((x) => Array.from({ length: to - from + 1 }, (_, i) => ({ x, y: from + i })));

  // The core sits in the middle, shifted about on the bigger maps and maybe flipped top to bottom.
  let mid = Math.floor(size / 2);
  let x0 = Math.floor((size - 8) / 2);
  let y0 = x0;
  let flip = false;
  if (core) {
    flip = rng() < 0.5;
    if (size > 12) {
      x0 = 1 + int(size - 9);
      y0 = int(size - 7);
    }
    mid = y0 + 4;
  }
  const kept = (p: Pos) => !!core && p.x >= x0 && p.x < x0 + 8 && p.y >= y0 && p.y < y0 + 8;
  const place = (p: Pos): Pos => ({ x: x0 + p.x, y: y0 + (flip ? 7 - p.y : p.y) });
  const coreProps = core?.props.map((p) => ({ kind: p.kind, ...place(p) })) ?? [];
  core?.rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const p = place({ x, y });
      glyph[p.y][p.x] = ch;
      height[p.y][p.x] = Number(core.heights[y][x]);
    }),
  );
  const open = (p: Pos) => glyph[p.y][p.x] === '.' && !coreProps.some((c) => c.x === p.x && c.y === p.y);

  // Party on the left, enemies on the right, a set walk apart. The boss arena has a dais with the boss on its top step.
  const left = cells([x0 - 1, x0], mid - 3, mid + 2).filter(open);
  for (let i = 0; i < 4; i++) {
    const p = take(left);
    glyph[p.y][p.x] = 'P';
  }
  const top = mid - 3;
  const right = cells([x0 + 7, x0 + 8], boss ? top + 1 : mid - 4, boss ? top + 5 : mid + 3).filter(open);
  const foes = boss ? [{ x: x0 + 8, y: top }] : [];
  while (foes.length < 5) foes.push(take(right));
  foes.forEach((p) => (glyph[p.y][p.x] = 'E'));

  const middle = (p: Pos) => p.x >= 2 && p.x <= size - 3 && p.y >= 0 && p.y < size;
  const raise = (p: Pos, h: number) => {
    if (middle(p) && !kept(p)) height[p.y][p.x] = Math.max(height[p.y][p.x], Math.min(3, h));
  };
  /** A wall tile, where nothing else is yet. */
  const pillar = (x: number, y: number) => {
    if (glyph[y]?.[x] === '.' && !kept({ x, y })) {
      glyph[y][x] = 'B';
      height[y][x] = 3;
    }
  };

  /** Place a cohesive raised building/cliff plateau with a guaranteed stepped staircase on one side. */
  const placeStructure = (x0: number, y0: number, w: number, d: number, level: number, rampDir?: Pos) => {
    const clampedX = Math.max(2, Math.min(size - 2 - w, x0));
    const clampedY = Math.max(0, Math.min(size - d, y0));
    for (let y = clampedY; y < clampedY + d; y++) {
      for (let x = clampedX; x < clampedX + w; x++) raise({ x, y }, level);
    }
    // Build a connected stepped ramp descending by 1 per tile, aimed toward the arena center when unspecified.
    const cx = clampedX + w / 2;
    const cy = clampedY + d / 2;
    const autoDir: Pos = Math.abs(cy - size / 2) >= Math.abs(cx - size / 2)
      ? { x: 0, y: cy < size / 2 ? 1 : -1 }
      : { x: cx < size / 2 ? 1 : -1, y: 0 };
    const dir = rampDir ?? autoDir;
    const rx = dir.x > 0 ? clampedX + w - 1 : dir.x < 0 ? clampedX : clampedX + int(w);
    const ry = dir.y > 0 ? clampedY + d - 1 : dir.y < 0 ? clampedY : clampedY + int(d);
    for (let s = 1; s < level; s++) {
      raise({ x: rx + dir.x * s, y: ry + dir.y * s }, level - s);
    }
  };

  const scale = (size * size) / 81;
  const span = size - 4; // usable middle columns width (8, 10, or 12)

  if (theme.hills > 0) {
    if (theme.layout === 'alley') {
      // Flanking tenement buildings along top and/or bottom edges framing a central cobbled street.
      const topW = 3 + int(Math.max(2, Math.floor(span / 2) - 1));
      const topD = 2 + int(2);
      const topX = 2 + int(Math.max(1, span - topW + 1));
      placeStructure(topX, 0, topW, topD, 2 + int(2), { x: 0, y: 1 });

      const botW = 3 + int(Math.max(2, Math.floor(span / 2) - 1));
      const botD = 2 + int(2);
      const botX = 2 + int(Math.max(1, span - botW + 1));
      placeStructure(botX, size - botD, botW, botD, 2 + int(2), { x: 0, y: -1 });

      // Optional mid-street stoop/balcony
      if (rng() < 0.5) {
        const w = 2 + int(2);
        placeStructure(2 + int(Math.max(1, span - w)), mid - 1 + int(2), w, 2, 1 + int(2));
      }
    } else if (theme.layout === 'docks') {
      // Raised harbor warehouse/pier terrace overlooking the low water canal.
      const onTop = rng() < 0.5;
      const pierW = 4 + int(Math.max(2, Math.floor(span / 2)));
      const pierD = 3 + int(2);
      const pierX = 2 + int(Math.max(1, span - pierW + 1));
      const pierY = onTop ? 0 : size - pierD;
      placeStructure(pierX, pierY, pierW, pierD, 2, { x: 0, y: onTop ? 1 : -1 });

      // Secondary dockside crate platform
      const platW = 2 + int(2);
      const platD = 2 + int(2);
      const platY = onTop ? size - platD - int(2) : int(2);
      placeStructure(2 + int(Math.max(1, span - platW)), platY, platW, platD, 1 + int(2));
    } else if (theme.layout === 'rooftops') {
      // Two distinct multi-tier rooftops flanking a central alley chasm (see docs/concept/hud-rooftops.png).
      const gapX = Math.floor(size / 2) + (rng() < 0.5 ? 0 : -1);
      const westW = Math.max(2, Math.min(4, gapX - 2));
      const eastW = Math.max(2, Math.min(4, size - 2 - (gapX + 1)));
      const westD = 3 + int(3);
      const eastD = 3 + int(3);
      placeStructure(2, int(Math.max(1, size - westD + 1)), westW, westD, 2 + int(2), { x: 1, y: 0 });
      placeStructure(gapX + 1, int(Math.max(1, size - eastD + 1)), eastW, eastD, 3, { x: -1, y: 0 });
      // Carve a narrow dark alley chasm between the two roofs, leaving 2 clean bridge crossings.
      const bridgeA = 2 + int(Math.max(1, Math.floor(size / 2) - 3));
      const bridgeB = Math.floor(size / 2) + 1 + int(Math.max(1, Math.floor(size / 2) - 3));
      for (let y = 0; y < size; y++) {
        if (Math.abs(y - bridgeA) <= 0 || Math.abs(y - bridgeB) <= 0) continue;
        if (glyph[y][gapX] === '.' && height[y][gapX] === 0 && !kept({ x: gapX, y })) {
          glyph[y][gapX] = '#';
        }
      }
    } else if (theme.layout === 'foundry') {
      // Industrial foundry catwalks & furnace gantries with cover pillars against long-range fire.
      const catW = 4 + int(Math.max(2, Math.floor(span / 2)));
      const catX = 2 + int(Math.max(1, span - catW + 1));
      placeStructure(catX, 1, catW, 2, 2 + int(2), { x: 0, y: 1 });
      placeStructure(2 + int(Math.max(1, span - catW + 1)), size - 3, catW, 2, 2, { x: 0, y: -1 });
      const coverX = 3 + int(Math.max(1, span - 3));
      const coverY = mid - 1 + int(2);
      pillar(coverX, coverY);
    } else if (theme.layout === 'forest') {
      // Forest ridges along upper and lower flanks with ancient tree trunks as cover.
      const ridgeW = 3 + int(Math.max(2, Math.floor(span / 2) - 1));
      const topX = 2 + int(Math.max(1, span - ridgeW + 1));
      const botX = 2 + int(Math.max(1, span - ridgeW + 1));
      placeStructure(topX, 1, ridgeW, 2, 1 + int(2), { x: 0, y: 1 });
      placeStructure(botX, size - 3, ridgeW, 2, 2 + int(2), { x: 0, y: -1 });
      for (let i = 0; i < 2; i++) {
        const tx = 3 + int(Math.max(1, span - 2));
        const ty = mid - 2 + int(5);
        pillar(tx, ty);
      }
    } else if (theme.layout === 'magical_forest') {
      // Central arcane shrine plateau flanked by elevated crystal ledges.
      const platW = 3;
      const platD = 2 + int(2);
      const platX = 2 + Math.floor((span - platW) / 2);
      const platY = Math.max(1, mid - Math.floor(platD / 2));
      placeStructure(platX, platY, platW, platD, 2 + int(2), { x: -1, y: 0 });
      const ledgeX = 2 + int(Math.max(1, span - 3));
      const ledgeY = rng() < 0.5 ? 0 : size - 2;
      placeStructure(ledgeX, ledgeY, 3, 2, 2, { x: 0, y: ledgeY === 0 ? 1 : -1 });
    } else if (theme.layout === 'swamp') {
      // Low dry hummocks rising out of wide bog water and mud.
      for (let i = 0; i < 2; i++) {
        const hw = 2 + int(2);
        const hx = 2 + int(Math.max(1, span - hw + 1));
        const hy = i === 0 ? 1 + int(Math.max(1, mid - 2)) : mid + int(Math.max(1, size - mid - 3));
        placeStructure(hx, hy, hw, 2, 1);
      }
    } else {
      // Kitchen: raised stone cooking counters & hearth islands with clean walkways between them.
      const w1 = 3 + int(2);
      const x1 = 2 + int(Math.max(1, Math.floor(span / 2) - w1 + 2));
      placeStructure(x1, 1 + int(2), w1, 2 + int(2), 2, { x: 0, y: 1 });

      const w2 = 2 + int(3);
      const x2 = 2 + Math.floor(span / 2) + int(Math.max(1, Math.floor(span / 2) - w2 + 1));
      placeStructure(x2, size - 4 - int(2), w2, 2 + int(2), 1 + int(2), { x: 0, y: -1 });
    }

    // Impassable tall building / sheer cliff pillar(s) framing the arena (cover + Wall Slam).
    const wallCount = size >= 14 ? 2 : 1;
    for (let i = 0; i < wallCount; i++) {
      const bw = 1 + int(2);
      const bd = 1 + int(2);
      const bx = 2 + int(Math.max(1, span - bw + 1));
      const by = i === 0 ? 0 : size - bd;
      for (let y = by; y < by + bd; y++) {
        for (let x = bx; x < bx + bw; x++) pillar(x, y);
      }
    }

    // Bigger maps need more high ground than the set pieces give: add small decks until there is enough.
    const high = () => height.flat().filter((h, i) => h > 0 && glyph[Math.floor(i / size)][i % size] !== 'B').length;
    for (let i = 0; i < 40 && high() < HIGH_GROUND * size * size; i++) {
      placeStructure(2 + int(span - 1), int(size - 1), 2 + int(2), 2 + int(2), 1 + int(2));
    }
  }

  // The dais is laid last so no building raises it further.
  if (boss) for (let y = top; y <= top + 5; y++) [height[y][x0 + 7], height[y][x0 + 8]] = [1, 2];

  // Ground features go on low, empty tiles and grow in cohesive, connected clusters.
  const free = cells(Array.from({ length: size }, (_, x) => x), 0, size - 1).filter((p) => glyph[p.y][p.x] === '.' && height[p.y][p.x] === 0 && !kept(p));
  const share = (v: number) => Math.round(v * size * size);

  const isEdge = (p: Pos) => p.x === 0 || p.y === 0 || p.x === size - 1 || p.y === size - 1;
  const pickFrom = (pool: Pos[]) => {
    const chosen = pool[int(pool.length)];
    free.splice(free.indexOf(chosen), 1);
    return chosen;
  };

  // Voids: carve natural bays/notches from the outer perimeter (no awkward floating holes inside rooms).
  const carveEdgeVoids = (total: number, seeds: number) => {
    if (total <= 0 || !free.length) return;
    let placed = 0;
    const targetSeeds = Math.min(seeds, total);
    while (placed < total && free.length) {
      const adjacent = free.filter((p) => DIRS.some((d) => glyph[p.y + d.y]?.[p.x + d.x] === '#'));
      const edgeFree = free.filter((p) =>
        theme.layout === 'rooftops' ? p.y === 0 || p.y === size - 1 : isEdge(p),
      );
      const canGrow = adjacent.length > 0 && (placed >= targetSeeds || !edgeFree.length || rng() < 0.72);
      const pool = canGrow ? adjacent : edgeFree.length ? edgeFree : adjacent;
      if (!pool.length) break;
      const chosen = pickFrom(pool);
      glyph[chosen.y][chosen.x] = '#';
      placed++;
    }
  };

  const growCluster = (ch: string, total: number, seeds = 2, stickiness = 0.92, edgeSeed = false) => {
    if (total <= 0 || !free.length) return;
    let placed = 0;
    const targetSeeds = Math.min(seeds, total);
    while (placed < total && free.length) {
      const adjacent = free.filter((p) => DIRS.some((d) => glyph[p.y + d.y]?.[p.x + d.x] === ch));
      const useAdjacent = adjacent.length > 0 && (placed >= targetSeeds ? rng() < stickiness : rng() < 0.45);
      const edgeFree = edgeSeed ? free.filter(isEdge) : [];
      const pool = useAdjacent ? adjacent : edgeFree.length ? edgeFree : free;
      const chosen = pickFrom(pool);
      glyph[chosen.y][chosen.x] = ch;
      placed++;
    }
  };

  const existingVoids = glyph.flat().filter((c) => c === '#').length;
  carveEdgeVoids(Math.max(0, share(theme.voids) - existingVoids), Math.max(1, Math.round(size / 6)));

  // Well: place in the contested interior so both sides can fight over it.
  if (rng() < theme.wellChance && free.length) {
    const center = free.filter((p) => p.x >= 3 && p.x <= size - 4 && p.y >= 2 && p.y <= size - 3);
    const interior = free.filter((p) => p.x >= 2 && p.x <= size - 3 && p.y >= 1 && p.y <= size - 2);
    const chosen = pickFrom(center.length ? center : interior.length ? interior : free);
    glyph[chosen.y][chosen.x] = 'W';
  }

  // Water: edge-anchored bays for docks/swamp, continuous channels/creeks for other biomes.
  const edgeWater = theme.layout === 'docks' || theme.layout === 'swamp';
  growCluster('~', share(theme.water), edgeWater || theme.layout === 'forest' || theme.layout === 'foundry' ? 1 : 2, 0.96, edgeWater);
  // Dirty & slick: cohesive spills / gutters / grease pools.
  growCluster(',', share(theme.dirty), Math.max(1, Math.round(share(theme.dirty) / 5)), 0.9);
  growCluster('=', share(theme.slick), Math.max(1, Math.round(share(theme.slick) / 5)), 0.92);

  // Throwable props: prefer tactical skirmish lanes near walls/cliffs/hazards, spaced apart.
  const props: GeneratedMap['props'] = [];
  const kinds = [
    ...Array<'barrel'>(Math.round(theme.barrels * scale)).fill('barrel'),
    ...Array<'bucket'>(Math.round(theme.buckets * scale)).fill('bucket'),
  ];
  const floor = free.filter((p) => glyph[p.y][p.x] === '.');
  const isTactical = (p: Pos) =>
    p.x >= 2 && p.x <= size - 3 && DIRS.some((d) => {
      const g = glyph[p.y + d.y]?.[p.x + d.x];
      return g === 'B' || g === '~' || g === '#' || g === '=';
    }) && !DIRS.some((d) => (height[p.y + d.y]?.[p.x + d.x] ?? 0) === 1);
  for (const kind of kinds) {
    if (!floor.length) break;
    const allPlaced = [...coreProps, ...props];
    const spaced = floor.filter((p) => allPlaced.every((o) => Math.abs(o.x - p.x) + Math.abs(o.y - p.y) >= 2));
    const tactical = spaced.filter(isTactical);
    const midLane = spaced.filter((p) => p.x >= 2 && p.x <= size - 3);
    const pool = tactical.length && rng() < 0.75 ? tactical : midLane.length ? midLane : spaced.length ? spaced : floor;
    const chosen = pool[int(pool.length)];
    floor.splice(floor.indexOf(chosen), 1);
    props.push({ kind, ...chosen });
  }
  return {
    rows: glyph.map((r) => r.join('')),
    heights: height.map((r) => r.join('')),
    props: [...coreProps, ...props],
    landmark: core && place(core.landmark),
    tide: core?.tide?.map(place),
  };
}

/** Enemies can get to the party in a set number of steps and every open tile can be walked to and back from. */
function playable(m: GeneratedMap): boolean {
  let grid;
  try {
    grid = parseMap(m.rows, undefined, m.heights);
  } catch {
    return false;
  }
  const props = m.props.map((p) => ({ x: p.x, y: p.y }));
  const start = grid.spawns.party[0];
  const open = grid.tiles.flat().filter((t) => t.kind !== 'void' && t.kind !== 'wall').length - props.length;
  if (grid.reachable(start, open, props).length !== open - 1 || grid.distancesTo(start, props).size !== open) return false;
  const walk = Math.min(...grid.spawns.party.flatMap((p) => {
    const d = grid.distancesTo(p, props);
    return grid.spawns.enemy.map((e) => d.get(`${e.x},${e.y}`) ?? Infinity);
  }));
  return walk >= balance.spawnGap.min && walk <= balance.spawnGap.max;
}
