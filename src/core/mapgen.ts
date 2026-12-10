import type { Theme } from '../data/themes';
import { parseMap } from './grid';
import type { Pos } from './grid';

export type GeneratedMap = { rows: string[]; heights: string[]; props: { kind: 'bucket' | 'barrel'; x: number; y: number }[] };
type Size = 7 | 9 | 11;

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
  const left = cells([0, 1], 1, size - 2);
  for (let i = 0; i < 4; i++) {
    const p = take(left);
    glyph[p.y][p.x] = 'P';
  }
  if (boss) for (let y = 3; y <= 7; y++) [height[y][size - 2], height[y][size - 1]] = [1, 2];
  const right = cells([size - 2, size - 1], boss ? 4 : 1, boss ? 7 : size - 2);
  const foes = boss ? [{ x: size - 1, y: 3 }] : [];
  while (foes.length < 5) foes.push(take(right));
  foes.forEach((p) => (glyph[p.y][p.x] = 'E'));

  // Raised blocks in the middle columns, each with a staircase on one side.
  const middle = (p: Pos) => p.x >= 2 && p.x <= size - 3 && p.y >= 0 && p.y < size;
  const raise = (p: Pos, h: number) => {
    if (middle(p)) height[p.y][p.x] = Math.max(height[p.y][p.x], h);
  };
  for (let i = 0; i < theme.hills; i++) {
    const w = size === 7 ? 2 : 2 + int(2);
    const d = size === 7 ? 2 : 2 + int(2);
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
  const kinds = [...Array<'barrel'>(theme.barrels).fill('barrel'), ...Array<'bucket'>(theme.buckets).fill('bucket')];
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
