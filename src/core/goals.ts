import type { Grid, Pos } from './grid';

const same = (a: Pos, b: Pos) => a.x === b.x && a.y === b.y;
const key = (p: Pos) => `${p.x},${p.y}`;

/** The tiles the party can walk to from its spawns, as a set of keys. */
function partyReach(grid: Grid, blocked: Pos[]): Set<string> {
  const out = new Set<string>();
  for (const s of grid.spawns.party) for (const k of grid.distancesTo(s, blocked).keys()) out.add(k);
  return out;
}

/**
 * Escape tiles: the open tiles the party can reach that lie nearest the far edge, the middle rows first.
 * Enemy spawns are never exits.
 */
export function exitTiles(grid: Grid, count = 4): Pos[] {
  const mid = Math.floor(grid.height / 2);
  const band = (p: Pos) => p.x >= grid.width - 2 && Math.abs(p.y - mid) <= 2;
  const reach = partyReach(grid, []);
  const tiles: Pos[] = [];
  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      const p = { x, y };
      if (reach.has(key(p)) && !grid.spawns.enemy.some((e) => same(e, p))) tiles.push(p);
    }
  }
  tiles.sort((a, b) => Number(!band(a)) - Number(!band(b)) || (grid.width - 1 - a.x) - (grid.width - 1 - b.x) || Math.abs(a.y - mid) - Math.abs(b.y - mid));
  return tiles.slice(0, count);
}

/**
 * Civilians on open floor in the enemies' half, drawn from `rng` (the fight's own seed). `taken` are the props already
 * on the map, which block walking like civilians do. A tile is taken only when it does not cut any other tile off from
 * the party's first spawn, so every exit and civilian stays reachable. Fewer than `count` come back when the map is cramped.
 */
export function civilianTiles(grid: Grid, taken: Pos[], count: number, rng: () => number): Pos[] {
  const half = Math.floor(grid.width / 2);
  const spawns = [...grid.spawns.party, ...grid.spawns.enemy];
  const candidates: Pos[] = [];
  for (let y = 0; y < grid.height; y++) {
    for (let x = half; x < grid.width; x++) {
      const p = { x, y };
      if (grid.tiles[y][x].kind === 'floor' && !taken.some((t) => same(t, p)) && !spawns.some((s) => same(s, p))) candidates.push(p);
    }
  }
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const out: Pos[] = [];
  const spawn = grid.spawns.party[0];
  if (!spawn) return out;
  for (const p of candidates) {
    if (out.length === count) break;
    const blocked = [...taken, ...out];
    const before = grid.distancesTo(spawn, blocked);
    // Blocking `p` may cut off only `p` itself.
    if (before.has(`${p.x},${p.y}`) && grid.distancesTo(spawn, [...blocked, p]).size === before.size - 1) out.push(p);
  }
  return out;
}
