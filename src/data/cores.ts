import type { Pos } from '../core/grid';
import type { GeneratedMap } from '../core/mapgen';
import { makeRng } from '../core/rng';
import type { ThemeId } from './themes';

/**
 * A hand-made 8x8 place in the middle of a map (glyphs as in `parseMap`); the generator fills in around it.
 * The outer ring stays at height 0-1, water or wall so it joins up. `landmark` is its signature wall.
 */
export type Core = {
  id: string;
  theme: ThemeId;
  name: string;
  boss?: boolean;
  rows: string[];
  heights: string[];
  props: GeneratedMap['props'];
  landmark: Pos;
  /** Low tiles the tide floods, when the encounter has one. */
  tide?: Pos[];
};

export const CORES: Core[] = [
  {
    id: 'fish_bridge',
    theme: 'docks',
    name: 'Fish Bridge',
    rows: ['...~~...', '...~~B..', '...~~...', '........', '........', '...~~...', '...~~...', '...~~...'],
    heights: ['11100111', '12100321', '11100111', '00011000', '00011000', '11100000', '12100121', '11100111'],
    props: [{ kind: 'bucket', x: 2, y: 2 }, { kind: 'barrel', x: 6, y: 5 }],
    landmark: { x: 5, y: 1 }, // signal tower
    tide: [{ x: 2, y: 3 }, { x: 5, y: 4 }],
  },
  {
    id: 'tide_market',
    theme: 'docks',
    name: 'Tide Market',
    rows: ['........', '.B....B.', '........', '........', '........', '..~~~~..', '..~~~~..', '........'],
    heights: ['11111111', '13111131', '11122111', '00122100', '00111100', '00000000', '11000011', '11100111'],
    props: [{ kind: 'bucket', x: 2, y: 2 }, { kind: 'barrel', x: 1, y: 5 }],
    landmark: { x: 6, y: 1 }, // fish stall
    tide: [{ x: 1, y: 3 }, { x: 6, y: 4 }],
  },
  {
    id: 'crane_quay',
    theme: 'docks',
    name: 'Crane Quay',
    rows: ['........', '....B...', '..~~....', '..~~....', '........', '....~~..', '....~~..', '........'],
    heights: ['00011111', '00013221', '00001221', '00001211', '00000111', '11100011', '12100011', '11100111'],
    props: [{ kind: 'barrel', x: 6, y: 4 }, { kind: 'bucket', x: 2, y: 5 }],
    landmark: { x: 4, y: 1 }, // crane
    tide: [{ x: 2, y: 4 }, { x: 3, y: 5 }],
  },
  {
    // The boss dais raises the column east of this one to 2; this east column is already the step up to it.
    id: 'lighthouse_steps',
    theme: 'docks',
    name: 'Lighthouse Steps',
    boss: true,
    rows: ['........', '.....B..', '..~.....', '........', '........', '..~.....', '........', '~~~.....'],
    heights: ['00011111', '00112321', '00012221', '00012221', '00012221', '00012221', '00112221', '00011111'],
    props: [{ kind: 'barrel', x: 1, y: 1 }, { kind: 'bucket', x: 1, y: 6 }],
    landmark: { x: 5, y: 1 }, // lighthouse
    tide: [{ x: 2, y: 3 }, { x: 2, y: 4 }],
  },
];

/** The place a fight happens: a run's three ordinary fights in an area never repeat one. Themes without cores get none. */
export function pickCore(theme: ThemeId, seed: number, area: number, fightNo: number, boss: boolean): Core | undefined {
  const own = CORES.filter((c) => c.theme === theme && !!c.boss === boss);
  if (boss) return own[0];
  const rng = makeRng(seed * 131 + area * 977 + 5);
  const order = own.map((c) => ({ c, at: rng() })).sort((a, b) => a.at - b.at);
  return order[fightNo % order.length]?.c;
}
