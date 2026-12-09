import type { Combat } from './combat';
import type { Pos } from './grid';
import { floodTile } from './terrain';
import { balance } from '../data/balance';

export type Prop = { id: string; kind: 'bucket' | 'barrel'; pos: Pos };

/** A bucket floods the target tile; a barrel hurts whoever stands there. The prop is used up. Void or out-of-bounds targets do nothing. */
export function throwProp(c: Combat, propId: string, target: Pos): void {
  const i = c.props.findIndex((p) => p.id === propId);
  if (i < 0 || !c.grid.passable(target)) return;
  const [prop] = c.props.splice(i, 1);
  if (prop.kind === 'bucket') {
    floodTile(c, target);
    return;
  }
  const victim = c.at(target);
  if (victim) c.damage(victim, balance.barrelDamage);
}
