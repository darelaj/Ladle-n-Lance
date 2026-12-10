import type { Theme } from '../data/themes';
import { parseMap } from './grid';
import type { Pos } from './grid';

export type GeneratedMap = { rows: string[]; heights: string[]; props: { kind: 'bucket' | 'barrel'; x: number; y: number }[] };
type Size = 12 | 14 | 16;

const DIRS: Pos[] = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
const ATTEMPTS = 50;

/** A map for one fight. Every walkable tile is connected; if random tries all fail, the ground is left flat. */
export function generateMap(theme: Theme, size: Size, rng: () => number, boss = false): GeneratedMap {
  for (let i = 0; i < ATTEMPTS; i++) {
    const m = draft(theme, size, rng, boss);
    if (playable(m)) return m;
  }
  return draft({ ...theme, voids: 0, water: 0, slick: 0, dirty: 0, hills: 0, barrels: 0, buckets: 0, wellChance: 0 }, size, rng, boss);
}

function draft(theme: Theme, size: Size, rng: () => number, boss: boolean): GeneratedMap {
  const int = (n: number) => Math.floor(rng() * n);
  const take = <T>(list: T[]): T => list.splice(int(list.length), 1)[0];
  const glyph = Array.from({ length: size }, () => Array<string>(size).fill('.'));
  const height = Array.from({ length: size }, () => Array<number>(size).fill(0));
  const cells = (xs: number[], from: number, to: number) => xs.flatMap((x) => Array.from({ length: to - from + 1 }, (_, i) => ({ x, y: from + i })));

  // Party on the left, enemies on the right. The boss arena has a dais with the boss on its top step.
  const mid = Math.floor(size / 2);
  const left = cells([0, 1], mid - 3, mid + 2);
  for (let i = 0; i < 4; i++) {
    const p = take(left);
    glyph[p.y][p.x] = 'P';
  }
  const top = mid - 3;
  if (boss) for (let y = top; y <= top + 5; y++) [height[y][size - 2], height[y][size - 1]] = [1, 2];
  const right = cells([size - 2, size - 1], boss ? top + 1 : mid - 4, boss ? top + 5 : mid + 3);
  const foes = boss ? [{ x: size - 1, y: top }] : [];
  while (foes.length < 5) foes.push(take(right));
  foes.forEach((p) => (glyph[p.y][p.x] = 'E'));

  // Raised blocks in the middle columns, each with a staircase on one side.
  const middle = (p: Pos) => p.x >= 2 && p.x <= size - 3 && p.y >= 0 && p.y < size;
  const raise = (p: Pos, h: number) => {
    if (middle(p)) height[p.y][p.x] = Math.max(height[p.y][p.x], h);
  };
  // Hills and props are written for a 9x9 area and grow with the map (hills slower, or paths get cut).
  const scale = (size * size) / 81;
  for (let i = 0; i < Math.round((theme.hills * size) / 9); i++) {
    const w = 2 + int(3);
    const d = 2 + int(3);
    const x0 = 2 + int(size - 3 - w);
    const y0 = int(size - d + 1);
    const level = 1 + int(theme.maxHeight);
    for (let y = y0; y < y0 + d; y++) for (let x = x0; x < x0 + w; x++) raise({ x, y }, level);
    const dir = DIRS[int(4)];
    const start = {
      x: dir.x > 0 ? x0 + w - 1 : dir.x < 0 ? x0 : x0 + int(w),
      y: dir.y > 0 ? y0 + d - 1 : dir.y < 0 ? y0 : y0 + int(d),
    };
    for (let s = 1; s < level; s++) raise({ x: start.x + dir.x * s, y: start.y + dir.y * s }, level - s);
  }

  // Ground features go on low, empty tiles.
  const free = cells(Array.from({ length: size }, (_, x) => x), 0, size - 1).filter((p) => glyph[p.y][p.x] === '.' && height[p.y][p.x] === 0);
  const put = (ch: string, n: number) => {
    while (n-- > 0 && free.length) {
      const p = take(free);
      glyph[p.y][p.x] = ch;
    }
  };
  const share = (v: number) => Math.round(v * size * size);
  put('#', share(theme.voids));
  if (rng() < theme.wellChance) put('W', 1);
  // Water pools: grow from tiles that are already water when possible.
  for (let n = share(theme.water); n > 0 && free.length; n--) {
    const near = free.filter((p) => DIRS.some((d) => glyph[p.y + d.y]?.[p.x + d.x] === '~'));
    const p = near.length && rng() < 0.8 ? near[int(near.length)] : free[int(free.length)];
    free.splice(free.indexOf(p), 1);
    glyph[p.y][p.x] = '~';
  }
  put(',', share(theme.dirty));
  put('=', share(theme.slick));

  const props: GeneratedMap['props'] = [];
  const kinds = [
    ...Array<'barrel'>(Math.round(theme.barrels * scale)).fill('barrel'),
    ...Array<'bucket'>(Math.round(theme.buckets * scale)).fill('bucket'),
  ];
  const floor = free.filter((p) => glyph[p.y][p.x] === '.');
  for (const kind of kinds) {
    if (!floor.length) break;
    props.push({ kind, ...take(floor) });
  }
  return { rows: glyph.map((r) => r.join('')), heights: height.map((r) => r.join('')), props };
}

/** Enemies can get to the party and every open tile can be walked to and back from. */
function playable(m: GeneratedMap): boolean {
  let grid;
  try {
    grid = parseMap(m.rows, undefined, m.heights);
  } catch {
    return false;
  }
  const props = m.props.map((p) => ({ x: p.x, y: p.y }));
  const start = grid.spawns.party[0];
  const open = grid.tiles.flat().filter((t) => t.kind !== 'void').length - props.length;
  return grid.reachable(start, open, props).length === open - 1 && grid.distancesTo(start, props).size === open;
}
