import type { Combat } from './combat';
import type { Pos } from './grid';
import type { Unit } from './types';
import { balance } from '../data/balance';

const sign = (n: number) => Math.sign(n);
const DIRS: Pos[] = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
const neighbors = (c: Combat, p: Pos) => DIRS.map((d) => ({ x: p.x + d.x, y: p.y + d.y })).filter((q) => c.grid.inBounds(q));

function douseUnit(c: Combat, u: { id: string; pos: Pos; hp: number; wet?: boolean; status?: Partial<Record<'poison' | 'burn' | 'dazed', number>> }) {
  u.wet = true;
  if (u.status?.burn) {
    delete u.status.burn;
    c.show({ type: 'note', id: u.id, pos: { ...u.pos }, text: 'Steam!' });
    c.afflict(u as Parameters<Combat['afflict']>[0], 'dazed');
  }
}

/**
 * Where a unit at `from` ends a slide of up to `steps`, and what it costs on the way. Pure: nothing is moved.
 * Higher ground, a unit or a prop stops it; drops add `fall`; a wall sets `slam`; a void or the map edge sets `lost`
 * unless `safe`, when it just stops like a unit does.
 */
function walk(c: Combat, from: Pos, hp: number, stepOf: (from: Pos) => Pos, steps: number, safe: boolean, dry = false): { to: Pos; fall: number; slam: boolean; lost: boolean } {
  let at = { ...from };
  let fall = 0;
  let slam = false;
  let lost = false;
  for (let i = 0; i < steps; i++) {
    const s = stepOf(at);
    const next = { x: at.x + s.x, y: at.y + s.y };
    if (s.x === 0 && s.y === 0) break;
    if (!c.grid.inBounds(next) || c.grid.tiles[next.y][next.x].kind === 'void') {
      lost = !safe;
      break;
    }
    if (c.grid.tiles[next.y][next.x].kind === 'wall') {
      slam = true;
      break;
    }
    if (!c.isFree(next) || (dry && c.grid.tiles[next.y][next.x].kind === 'water')) break;
    const drop = c.grid.heightAt(at) - c.grid.heightAt(next);
    if (drop < 0) break;
    at = next;
    if (drop > balance.safeDrop) fall += (drop - balance.safeDrop) * balance.fallDamage;
    if (fall >= hp) break;
  }
  return { to: at, fall, slam, lost };
}

/** Slide a unit step by step (see `walk`). Drops can hurt; a void or the map edge kills unless `safe`. Returns whether it hit a wall. */
function slide(c: Combat, id: string, stepOf: (from: Pos) => Pos, steps: number, safe = false): boolean {
  const u = c.order().find((x) => x.id === id);
  if (!u) return false;
  const from = { ...u.pos };
  const w = walk(c, u.pos, u.hp, stepOf, steps, safe, u.dryFeet);
  u.pos = w.to;
  const slam = w.slam ? balance.wallSlamDamage + (c.mods.wallSlamBonus ?? 0) : 0;
  if (u.pos.x !== from.x || u.pos.y !== from.y) c.show({ type: 'slide', id, from, to: { ...u.pos } });
  if (w.lost) {
    c.show({ type: 'note', id, pos: { ...u.pos }, text: 'Void!' });
    c.damage(u, u.hp);
    delete u.downed; // nobody can be helped out of the void
    return false;
  }
  if (w.fall) c.damage(u, w.fall);
  if (slam && u.hp > 0) {
    c.show({ type: 'note', id, pos: { ...u.pos }, text: 'Slam!' });
    c.damage(u, slam);
  }
  if (u.hp > 0 && c.grid.tiles[u.pos.y][u.pos.x].kind === 'water') {
    douseUnit(c, u);
    c.show({ type: 'splash', pos: { ...u.pos } });
  }
  return slam > 0;
}

/**
 * What a push along `dir` would do to unit `id` without doing it: where it lands, the damage from drops and a wall,
 * and whether it ends in water. A slick start tile adds a step, as `push` does.
 */
export function pushResult(c: Combat, id: string, dir: Pos, dist: number, safe = false): { to: Pos; damage: number; water: boolean } {
  const u = c.order().find((x) => x.id === id)!;
  if (u.rooted || held(c, u)) return { to: { ...u.pos }, damage: 0, water: false };
  const extra = c.grid.tiles[u.pos.y][u.pos.x].kind === 'slick' ? 1 : 0;
  const w = walk(c, u.pos, u.hp, () => ({ x: sign(dir.x), y: sign(dir.y) }), dist + extra, safe, u.dryFeet);
  if (w.lost) return { to: w.to, damage: u.hp, water: false };
  const damage = w.fall + (w.slam ? balance.wallSlamDamage + (c.mods.wallSlamBonus ?? 0) : 0);
  return { to: w.to, damage, water: damage < u.hp && c.grid.tiles[w.to.y][w.to.x].kind === 'water' };
}

/** Push along `dir` (a unit vector). A unit that starts on a slick tile slides one tile extra. Returns whether it hit a wall. */
/** A party unit beside a living ally that holds the line cannot be pushed. */
export const held = (c: Combat, u: Unit): boolean =>
  u.side === 'party' && c.order().some((o) => o !== u && o.side === 'party' && o.holdLine && o.hp > 0 && Math.abs(o.pos.x - u.pos.x) + Math.abs(o.pos.y - u.pos.y) === 1);

export function push(c: Combat, id: string, dir: Pos, dist: number, safe = false): boolean {
  const u = c.order().find((x) => x.id === id);
  if (!u || u.rooted || held(c, u)) return false;
  const extra = c.grid.tiles[u.pos.y][u.pos.x].kind === 'slick' ? 1 : 0;
  const slammed = slide(c, id, () => ({ x: sign(dir.x), y: sign(dir.y) }), dist + extra, safe);
  if (extra) {
    u.prone = true;
    c.show({ type: 'note', id, pos: { ...u.pos }, text: 'Knocked down' });
  }
  return slammed;
}

/** Pull toward `toward`, stopping on it or before whatever blocks the way. */
export function pull(c: Combat, id: string, toward: Pos, dist: number): void {
  if (c.order().find((x) => x.id === id)?.rooted) return;
  slide(c, id, (p) => {
    const dx = toward.x - p.x;
    const dy = toward.y - p.y;
    return Math.abs(dx) >= Math.abs(dy) ? { x: sign(dx), y: 0 } : { x: 0, y: sign(dy) };
  }, dist);
}

/** Turn a tile into water (or slick mud if dirty); a unit standing there stays and becomes wet (or steams if burning). */
export function floodTile(c: Combat, p: Pos): void {
  if (!c.grid.passable(p)) return;
  const u = c.at(p);
  if (c.grid.tiles[p.y][p.x].kind === 'dirty') {
    c.grid.tiles[p.y][p.x].kind = 'slick';
    c.show({ type: 'splash', pos: { ...p } });
    c.show({ type: 'note', id: u?.id ?? '', pos: { ...p }, text: 'Mud!' });
    if (u) douseUnit(c, u);
    return;
  }
  c.grid.tiles[p.y][p.x].kind = 'water';
  if (u) douseUnit(c, u);
  c.show({ type: 'splash', pos: { ...p } });
}

/** Ignite all orthogonally connected slick tiles, hurting and burning units on them and detonating adjacent barrels. */
export function igniteSlick(c: Combat, start: Pos): void {
  if (!c.grid.inBounds(start) || c.grid.tiles[start.y][start.x].kind !== 'slick') return;
  const chain: Pos[] = [];
  const queue: Pos[] = [{ ...start }];
  c.grid.tiles[start.y][start.x].kind = 'floor';
  while (queue.length) {
    const p = queue.shift()!;
    chain.push(p);
    for (const q of neighbors(c, p)) {
      if (c.grid.tiles[q.y][q.x].kind === 'slick') {
        c.grid.tiles[q.y][q.x].kind = 'floor';
        queue.push(q);
      }
    }
  }
  for (const p of chain) {
    c.show({ type: 'blast', pos: { ...p } });
    const v = c.at(p);
    if (v) {
      c.damage(v, balance.igniteDamage);
      if (v.hp > 0) c.afflict(v, 'burn');
    }
  }
  // Trigger any barrel standing on or adjacent to the ignited slick chain
  const toBlast: Pos[] = [];
  for (const p of chain) {
    for (const q of [p, ...neighbors(c, p)]) {
      const idx = c.props.findIndex((o) => o.kind === 'barrel' && o.pos.x === q.x && o.pos.y === q.y);
      if (idx >= 0) toBlast.push(c.props.splice(idx, 1)[0].pos);
    }
  }
  for (const bp of toBlast) explodeBarrel(c, bp);
}

/** Explode a barrel at `center` (plus its 4 orthogonal neighbors), dealing barrelDamage + burn and chaining to other barrels/slick. */
export function explodeBarrel(c: Combat, center: Pos): void {
  const area = [center, ...neighbors(c, center).filter((q) => c.grid.passable(q))];
  for (const q of area) {
    c.show({ type: 'blast', pos: { ...q } });
    const v = c.at(q);
    if (v) {
      c.damage(v, balance.barrelDamage);
      if (v.hp > 0) c.afflict(v, 'burn');
    }
  }
  for (const q of area) {
    const idx = c.props.findIndex((o) => o.kind === 'barrel' && o.pos.x === q.x && o.pos.y === q.y);
    if (idx >= 0) explodeBarrel(c, c.props.splice(idx, 1)[0].pos);
    if (c.grid.tiles[q.y][q.x].kind === 'slick') igniteSlick(c, q);
  }
}

/** Trigger fire reactions at `pos` (slick chain and/or barrel detonation). */
export function igniteAt(c: Combat, pos: Pos): void {
  if (!c.grid.inBounds(pos)) return;
  const idx = c.props.findIndex((o) => o.kind === 'barrel' && o.pos.x === pos.x && o.pos.y === pos.y);
  if (idx >= 0) explodeBarrel(c, c.props.splice(idx, 1)[0].pos);
  if (c.grid.tiles[pos.y][pos.x].kind === 'slick') igniteSlick(c, pos);
}

/** Flood `tiles` after `inTurns` party turns; `c.warnings` shows them for the last turn before. */
export function scheduleTide(c: Combat, tiles: Pos[], inTurns: number): void {
  c.tides.push({ tiles: tiles.map((p) => ({ ...p })), turnsLeft: inTurns });
}
