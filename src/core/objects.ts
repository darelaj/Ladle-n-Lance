import type { Combat } from './combat';
import type { Pos } from './grid';
import { explodeBarrel, floodTile } from './terrain';
import { balance } from '../data/balance';

/** A civilian is a prop that blocks like one but cannot be thrown, hit, or moved; `help` from beside it removes it (Rescue). */
export type Prop = { id: string; kind: 'bucket' | 'barrel' | 'civilian'; pos: Pos };

/** A bucket floods the target tile; a barrel hurts whoever stands there (it explodes instead if they are burning). */
export function throwProp(c: Combat, propId: string, target: Pos, spared = false, bonus = 0): void {
  const i = c.props.findIndex((p) => p.id === propId);
  if (i < 0 || !c.grid.passable(target)) return;
  const [prop] = c.props.splice(i, 1);
  if (prop.kind === 'bucket') {
    floodTile(c, target);
    return;
  }
  if (spared) return; // a miss: the barrel breaks and hurts nobody
  const victim = c.at(target);
  if (victim?.status?.burn) {
    explodeBarrel(c, target);
    return;
  }
  if (victim) c.damage(victim, balance.barrelDamage + bonus);
}
