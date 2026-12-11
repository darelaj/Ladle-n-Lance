export type Pos = { x: number; y: number };
export type TileKind = 'floor' | 'void' | 'water' | 'slick' | 'dirty' | 'well' | 'wall';
export type Tile = { kind: TileKind; height: number };

import { balance } from '../data/balance';

const GLYPH: Record<string, TileKind> = {
  '#': 'void',
  '.': 'floor',
  '~': 'water',
  '=': 'slick',
  ',': 'dirty',
  W: 'well',
  B: 'wall',
  P: 'floor', // party spawn
  E: 'floor', // enemy spawn
};

const DIRS: Pos[] = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
const key = (p: Pos) => `${p.x},${p.y}`;

export class Grid {
  constructor(
    public tiles: Tile[][],
    public spawns: { party: Pos[]; enemy: Pos[] },
  ) {}

  get width() { return this.tiles[0].length; }
  get height() { return this.tiles.length; }

  inBounds(p: Pos): boolean {
    return Number.isInteger(p.x) && Number.isInteger(p.y) && p.x >= 0 && p.y >= 0 && p.x < this.width && p.y < this.height;
  }

  /** In bounds and neither void nor solid building/cliff wall. Water, slick, dirty and well tiles can be walked on. */
  passable(p: Pos): boolean {
    if (!this.inBounds(p)) return false;
    const k = this.tiles[p.y][p.x].kind;
    return k !== 'void' && k !== 'wall';
  }

  heightAt(p: Pos): number {
    return this.tiles[p.y][p.x].height;
  }

  /** Whether a unit can walk from `from` onto the neighbouring tile `to`. */
  canStep(from: Pos, to: Pos): boolean {
    if (!this.passable(to)) return false;
    const rise = this.heightAt(to) - this.heightAt(from);
    return rise <= balance.jumpUp && -rise <= balance.jumpDown;
  }

  /** Steps needed to walk from each tile to `to` (keys "x,y"); tiles that cannot get there are absent. */
  distancesTo(to: Pos, blocked: Pos[] = []): Map<string, number> {
    const block = new Set(blocked.map(key));
    const out = new Map([[key(to), 0]]);
    const queue = [to];
    for (let i = 0; i < queue.length; i++) {
      const p = queue[i];
      for (const d of DIRS) {
        const q = { x: p.x + d.x, y: p.y + d.y };
        if (!this.passable(q) || out.has(key(q)) || block.has(key(q)) || !this.canStep(q, p)) continue;
        out.set(key(q), out.get(key(p))! + 1);
        queue.push(q);
      }
    }
    return out;
  }

  /** The steps of a shortest walk, without `from` and ending on `to`; empty if there is none. */
  path(from: Pos, to: Pos, blocked: Pos[]): Pos[] {
    const left = this.distancesTo(to, blocked);
    const out: Pos[] = [];
    let at = from;
    for (let n = left.get(key(from)) ?? 0; n > 0; n--) {
      at = DIRS.map((d) => ({ x: at.x + d.x, y: at.y + d.y })).find((q) => this.canStep(at, q) && left.get(key(q)) === n - 1)!;
      out.push(at);
    }
    return out;
  }

  /** Tiles within `moves` steps (BFS, 4-directional), excluding the start. Blocked tiles can't be entered or crossed. */
  reachable(from: Pos, moves: number, blocked: Pos[]): Pos[] {
    const block = new Set(blocked.map(key));
    const seen = new Set([key(from)]);
    const out: Pos[] = [];
    let frontier = [from];
    for (let step = 0; step < moves; step++) {
      const next: Pos[] = [];
      for (const p of frontier) {
        for (const d of DIRS) {
          const q = { x: p.x + d.x, y: p.y + d.y };
          if (!this.canStep(p, q) || seen.has(key(q)) || block.has(key(q))) continue;
          seen.add(key(q));
          out.push(q);
          next.push(q);
        }
      }
      frontier = next;
    }
    return out;
  }
}

/**
 * Legend: # void, . floor, ~ water, = slick, , dirty, W well, P party spawn, E enemy spawn.
 * Maps with both P and E are rejected unless every E can walk to some P.
 */
export function parseMap(ascii: string[], limits = { min: 7, max: 16 }, heights?: string[]): Grid {
  const h = ascii.length;
  const w = ascii[0]?.length ?? 0;
  if (ascii.some((r) => r.length !== w)) throw new Error('map rows must have equal length');
  if (w < limits.min || w > limits.max || h < limits.min || h > limits.max) {
    throw new Error(`map size ${w}x${h} outside ${limits.min}-${limits.max}`);
  }
  if (heights && (heights.length !== h || heights.some((r) => r.length !== w || !/^[0-9]*$/.test(r)))) {
    throw new Error('height rows must match the map and use digits 0-9');
  }
  const spawns = { party: [] as Pos[], enemy: [] as Pos[] };
  const tiles = ascii.map((row, y) =>
    [...row].map((ch, x) => {
      const kind = GLYPH[ch];
      if (!kind) throw new Error(`unknown map glyph '${ch}' at ${x},${y}`);
      if (ch === 'P') spawns.party.push({ x, y });
      if (ch === 'E') spawns.enemy.push({ x, y });
      return { kind, height: Number(heights?.[y][x] ?? (ch === 'B' ? 3 : 0)) };
    }),
  );
  const grid = new Grid(tiles, spawns);
  if (spawns.party.length && spawns.enemy.length) {
    // Heights make walking one-way in places, so check both directions.
    const there = spawns.party.map((p) => grid.distancesTo(p));
    const back = spawns.party.flatMap((p) => grid.reachable(p, w * h, []).map(key));
    if (spawns.enemy.some((e) => !there.some((d) => d.has(key(e))) || !back.includes(key(e)))) {
      throw new Error('an enemy spawn has no path to the party');
    }
  }
  return grid;
}
