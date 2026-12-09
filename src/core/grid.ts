export type Pos = { x: number; y: number };
export type TileKind = 'floor' | 'void' | 'water' | 'slick' | 'dirty' | 'well';
export type Tile = { kind: TileKind };

const GLYPH: Record<string, TileKind> = {
  '#': 'void',
  '.': 'floor',
  '~': 'water',
  '=': 'slick',
  ',': 'dirty',
  W: 'well',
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

  /** In bounds and not void. Water, slick, dirty and well tiles can be walked on. */
  passable(p: Pos): boolean {
    return this.inBounds(p) && this.tiles[p.y][p.x].kind !== 'void';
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
          if (!this.passable(q) || seen.has(key(q)) || block.has(key(q))) continue;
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
export function parseMap(ascii: string[], limits = { min: 7, max: 11 }): Grid {
  const h = ascii.length;
  const w = ascii[0]?.length ?? 0;
  if (ascii.some((r) => r.length !== w)) throw new Error('map rows must have equal length');
  if (w < limits.min || w > limits.max || h < limits.min || h > limits.max) {
    throw new Error(`map size ${w}x${h} outside ${limits.min}-${limits.max}`);
  }
  const spawns = { party: [] as Pos[], enemy: [] as Pos[] };
  const tiles = ascii.map((row, y) =>
    [...row].map((ch, x) => {
      const kind = GLYPH[ch];
      if (!kind) throw new Error(`unknown map glyph '${ch}' at ${x},${y}`);
      if (ch === 'P') spawns.party.push({ x, y });
      if (ch === 'E') spawns.enemy.push({ x, y });
      return { kind };
    }),
  );
  const grid = new Grid(tiles, spawns);
  if (spawns.party.length && spawns.enemy.length) {
    const reach = new Set<string>();
    const stack = [...spawns.party];
    stack.forEach((p) => reach.add(key(p)));
    while (stack.length) {
      const p = stack.pop()!;
      for (const d of DIRS) {
        const q = { x: p.x + d.x, y: p.y + d.y };
        if (grid.passable(q) && !reach.has(key(q))) { reach.add(key(q)); stack.push(q); }
      }
    }
    if (spawns.enemy.some((e) => !reach.has(key(e)))) throw new Error('an enemy spawn has no path to the party');
  }
  return grid;
}
