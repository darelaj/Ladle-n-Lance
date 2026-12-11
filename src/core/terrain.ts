import type { Combat } from './combat';
import type { Pos } from './grid';
import { balance } from '../data/balance';

const sign = (n: number) => Math.sign(n);

/** Slide a unit step by step. Higher ground, a unit or a prop stops it; drops can hurt; a void or the map edge kills. */
function slide(c: Combat, id: string, stepOf: (from: Pos) => Pos, steps: number) {
  const u = c.order().find((x) => x.id === id);
  if (!u) return;
  const from = { ...u.pos };
  let fall = 0;
  let lost = false;
  for (let i = 0; i < steps; i++) {
    const s = stepOf(u.pos);
    const next = { x: u.pos.x + s.x, y: u.pos.y + s.y };
    if (s.x === 0 && s.y === 0) break;
    if (!c.grid.passable(next)) {
      lost = true;
      break;
    }
    if (!c.isFree(next)) break;
    const drop = c.grid.heightAt(u.pos) - c.grid.heightAt(next);
    if (drop < 0) break;
    u.pos = next;
    if (drop > balance.safeDrop) fall += (drop - balance.safeDrop) * balance.fallDamage;
    if (fall >= u.hp) break;
  }
  if (u.pos.x !== from.x || u.pos.y !== from.y) c.show({ type: 'slide', id, from, to: { ...u.pos } });
  if (lost) return c.damage(u, u.hp);
  if (fall) c.damage(u, fall);
  if (c.grid.tiles[u.pos.y][u.pos.x].kind === 'water') {
    u.wet = true;
    c.show({ type: 'splash', pos: { ...u.pos } });
  }
}

/** Push along `dir` (a unit vector). A unit that starts on a slick tile slides one tile extra. */
export function push(c: Combat, id: string, dir: Pos, dist: number): void {
  const u = c.order().find((x) => x.id === id);
  if (!u) return;
  const extra = c.grid.tiles[u.pos.y][u.pos.x].kind === 'slick' ? 1 : 0;
  slide(c, id, () => ({ x: sign(dir.x), y: sign(dir.y) }), dist + extra);
  if (extra) {
    u.prone = true;
    c.show({ type: 'note', id, pos: { ...u.pos }, text: 'Knocked down' });
  }
}

/** Pull toward `toward`, stopping on it or before whatever blocks the way. */
export function pull(c: Combat, id: string, toward: Pos, dist: number): void {
  slide(c, id, (p) => {
    const dx = toward.x - p.x;
    const dy = toward.y - p.y;
    return Math.abs(dx) >= Math.abs(dy) ? { x: sign(dx), y: 0 } : { x: 0, y: sign(dy) };
  }, dist);
}

/** Turn a tile into water; a unit standing there stays and becomes wet. */
export function floodTile(c: Combat, p: Pos): void {
  if (!c.grid.passable(p)) return;
  c.grid.tiles[p.y][p.x].kind = 'water';
  const u = c.at(p);
  if (u) u.wet = true;
  c.show({ type: 'splash', pos: { ...p } });
}

/** Flood `tiles` after `inTurns` party turns; `c.warnings` shows them for the last turn before. */
export function scheduleTide(c: Combat, tiles: Pos[], inTurns: number): void {
  c.tides.push({ tiles: tiles.map((p) => ({ ...p })), turnsLeft: inTurns });
}
