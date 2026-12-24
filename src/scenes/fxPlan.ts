import type { Pos, TileKind } from '../core/grid';
import type { Prop } from '../core/objects';
import type { Fx } from '../core/types';

export type SlidePlan = {
  steps: Pos[];
  stepDrops: number[];
  wallSlam: boolean;
  voidFall: boolean;
  waterPlunge: boolean;
};

const ORTHO: readonly Pos[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

type MediaWin = { matchMedia?: (query: string) => { matches: boolean } };

/** Checks the OS/browser reduced-motion preference safely (works in headless/SSR too). */
export function prefersReducedMotion(win: MediaWin | undefined = typeof window !== 'undefined' ? window : undefined): boolean {
  return Boolean(win?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
}

/** Expands a slide (`from -> to`) into orthogonal tile-by-tile steps, excluding `from`. */
export function slideSteps(from: Pos, to: Pos): Pos[] {
  const steps: Pos[] = [];
  let cx = from.x;
  let cy = from.y;
  const stepAxis = (axis: 'x' | 'y') => {
    const target = axis === 'x' ? to.x : to.y;
    const d = Math.sign(target - (axis === 'x' ? cx : cy));
    while ((axis === 'x' ? cx : cy) !== target) {
      if (axis === 'x') cx += d;
      else cy += d;
      steps.push({ x: cx, y: cy });
    }
  };
  if (Math.abs(to.x - from.x) >= Math.abs(to.y - from.y)) {
    stepAxis('x');
    stepAxis('y');
  } else {
    stepAxis('y');
    stepAxis('x');
  }
  return steps;
}

/** Classifies a `slide` Fx by inspecting height drops and immediate follow-up Fx for the same unit. */
export function classifySlide(
  list: readonly Fx[],
  index: number,
  heightAt: (p: Pos) => number,
  tileKindAt: (p: Pos) => TileKind,
): SlidePlan {
  const f = list[index];
  if (!f || f.type !== 'slide') {
    return { steps: [], stepDrops: [], wallSlam: false, voidFall: false, waterPlunge: false };
  }
  const steps = slideSteps(f.from, f.to);
  const stepDrops: number[] = [];
  let prev = f.from;
  for (const next of steps) {
    stepDrops.push(Math.max(0, heightAt(prev) - heightAt(next)));
    prev = next;
  }
  let wallSlam = false;
  let voidFall = false;
  let waterPlunge = tileKindAt(f.to) === 'water';
  for (let i = index + 1; i < list.length; i++) {
    const nxt = list[i];
    if (nxt.type === 'move' || nxt.type === 'slide' || nxt.type === 'attack' || nxt.type === 'shot') break;
    if (nxt.type === 'note' && nxt.id === f.id) {
      if (nxt.text === 'Slam!') wallSlam = true;
      else if (nxt.text === 'Void!') voidFall = true;
    } else if (nxt.type === 'splash' && nxt.pos.x === f.to.x && nxt.pos.y === f.to.y) {
      waterPlunge = true;
    }
  }
  return { steps, stepDrops, wallSlam, voidFall, waterPlunge };
}

/** Unit vector toward the wall that stopped a unit, from slide direction or an adjacent wall tile. */
export function wallBumpDir(
  pos: Pos,
  tileKindAt: (p: Pos) => TileKind,
  inBounds: (p: Pos) => boolean,
  from?: Pos,
): Pos | null {
  if (from && (from.x !== pos.x || from.y !== pos.y)) {
    const dx = Math.sign(pos.x - from.x);
    const dy = Math.sign(pos.y - from.y);
    return Math.abs(dx) >= Math.abs(dy) ? { x: dx, y: 0 } : { x: 0, y: dy };
  }
  for (const d of ORTHO) {
    const q = { x: pos.x + d.x, y: pos.y + d.y };
    if (inBounds(q) && tileKindAt(q) === 'wall') return d;
  }
  return null;
}

/** Returns the out-of-bounds or void tile a unit plunges into when pushed off an edge. */
export function voidEdgeTile(
  pos: Pos,
  inBounds: (p: Pos) => boolean,
  isVoid: (p: Pos) => boolean,
  from?: Pos,
): Pos {
  if (from && (from.x !== pos.x || from.y !== pos.y)) {
    const dx = Math.sign(pos.x - from.x);
    const dy = Math.sign(pos.y - from.y);
    const step = Math.abs(dx) >= Math.abs(dy) ? { x: dx, y: 0 } : { x: 0, y: dy };
    const ahead = { x: pos.x + step.x, y: pos.y + step.y };
    if (!inBounds(ahead) || isVoid(ahead)) return ahead;
  }
  for (const d of ORTHO) {
    const q = { x: pos.x + d.x, y: pos.y + d.y };
    if (!inBounds(q) || isVoid(q)) return q;
  }
  return { x: pos.x, y: pos.y + 1 };
}

/** Identifies whether a `shot` originating at `from` is a thrown barrel, bucket, or regular projectile. */
export function thrownPropKind(propsBefore: readonly Prop[], from: Pos): 'barrel' | 'bucket' | 'shot' {
  const found = propsBefore.find((p) => p.pos.x === from.x && p.pos.y === from.y && (p.kind === 'barrel' || p.kind === 'bucket'));
  return found ? (found.kind as 'barrel' | 'bucket') : 'shot';
}

export type AttackFxKind = 'slash' | 'impact' | 'hook' | 'fire' | 'poison' | 'heal';

/** Picks the sprite FX sheet for an action/skill effect. */
export function attackFxForAction(actionId?: string, effect?: { kind?: string; inflicts?: string }): AttackFxKind {
  if (effect?.kind === 'heal' || actionId === 'help' || actionId === 'use_well') return 'heal';
  if (effect?.kind === 'pull' || actionId === 'pull' || actionId?.includes('hook')) return 'hook';
  if (effect?.inflicts === 'burn') return 'fire';
  if (effect?.inflicts === 'poison') return 'poison';
  if (effect?.kind === 'push' || actionId === 'push' || effect?.kind === 'throw' || actionId === 'throw') return 'impact';
  if (effect?.kind === 'attack' || actionId === 'attack') return 'slash';
  return 'impact';
}
