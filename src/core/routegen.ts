import { makeRng } from './rng';
import type { RunNode } from './run';

type AreaSpec = {
  early: string[];
  mid: string[];
  late: string[];
  boss: string;
  startGear?: string[];
  midGear?: string[];
  endGear?: string[];
};

const AREA_SPECS: AreaSpec[] = [
  {
    early: ['alley', 'cellar', 'glade'],
    mid: ['yard', 'alley', 'cellar', 'glade'],
    late: ['dock', 'gang', 'camp_raid'],
    boss: 'boss',
    startGear: ['frying_pan', 'rubber_boots'],
    midGear: ['cleaver', 'apron'],
    endGear: ['wrench', 'lucky_coin'],
  },
  {
    early: ['ambush', 'sewer', 'bog'],
    mid: ['bridge', 'ambush', 'sewer', 'bog'],
    late: ['warehouse', 'gauntlet', 'mire_den'],
    boss: 'boss2',
    startGear: ['rolling_pin', 'mortar'],
  },
  {
    early: ['courtyard', 'spire', 'groves'],
    mid: ['citadel', 'courtyard', 'spire', 'groves'],
    late: ['vault', 'sanctum', 'ogre_hold'],
    boss: 'boss3',
  },
  {
    early: ['foundry_gate', 'smelter'],
    mid: ['slag_pit', 'foundry_gate', 'smelter'],
    late: ['assembly', 'core_chamber'],
    boss: 'boss4',
    startGear: ['slag_shield', 'tesla_coil'],
  },
];

export const TOTAL_AREAS = AREA_SPECS.length;

/** Combat and boss nodes on every way through one area. */
export const FIGHTS_PER_AREA = 4;

function shuffle<T>(items: T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const pick = <T>(items: T[], rng: () => number): T => items[Math.floor(rng() * items.length)];

/**
 * Generates a branching route DAG for one area from `(area, seed)`.
 * Always starts at a camp (col 0), ends at the area boss (col 8), has no dead ends
 * or unreachable nodes, and every path holds exactly 3 regular combats + 1 boss.
 */
export function generateAreaRoute(area: number, seed: number): RunNode[] {
  const spec = AREA_SPECS[area] ?? AREA_SPECS[0];
  const rng = makeRng(seed * 97 + area * 1009 + 13);

  const stops: ('shop' | 'recruit' | 'treasure' | 'event')[] = ['shop', 'recruit', 'treasure', 'event'];
  const col1Count = rng() < 0.55 ? 2 : 3;
  const col2Count = rng() < 0.45 ? 2 : 3;
  const col3Count = rng() < 0.5 ? 1 : 2;
  const col5Count = rng() < 0.55 ? 2 : 3;
  const col6Count = rng() < 0.45 ? 2 : 3;

  // Shuffle stops so every area has all four kinds (shop, recruit, treasure, event) across col 2 & col 6.
  const firstStops = shuffle(stops, rng);
  const col2Kinds = firstStops.slice(0, col2Count);
  const missing = firstStops.slice(col2Count);
  const col6Kinds = shuffle([...missing, ...shuffle(stops, rng).filter((k) => !missing.includes(k))].slice(0, col6Count), rng);

  const makeFights = (col: number, count: number, pool: string[]): RunNode[] => {
    const shuffled = shuffle(pool, rng);
    return Array.from({ length: count }, (_, i) => ({
      col,
      kind: 'combat' as const,
      encounter: shuffled[i % shuffled.length] ?? pick(pool, rng),
    }));
  };

  const columns: RunNode[][] = [
    [{ col: 0, kind: 'camp', ...(spec.startGear ? { gear: spec.startGear } : {}) }],
    makeFights(1, col1Count, spec.early),
    col2Kinds.map((kind) => ({ col: 2, kind })),
    makeFights(3, col3Count, spec.mid),
    [{ col: 4, kind: 'camp', ...(spec.midGear ? { gear: spec.midGear } : {}) }],
    makeFights(5, col5Count, spec.late),
    col6Kinds.map((kind) => ({ col: 6, kind })),
    [{ col: 7, kind: 'camp', ...(spec.endGear ? { gear: spec.endGear } : {}) }],
    [{ col: 8, kind: 'boss', encounter: spec.boss }],
  ];

  // Flatten columns and record global index ranges per column.
  const nodes: RunNode[] = [];
  const colIndices: number[][] = [];
  for (const col of columns) {
    const ids: number[] = [];
    for (const node of col) {
      ids.push(nodes.length);
      nodes.push(node);
    }
    colIndices.push(ids);
  }

  // Wire adjacent columns with clean non-crossing edges + random extra forks.
  for (let c = 0; c < colIndices.length - 1; c++) {
    const left = colIndices[c];
    const right = colIndices[c + 1];
    const m = left.length;
    const n = right.length;
    const edges = left.map(() => new Set<number>());
    const incoming = right.map(() => 0);

    if (m === 1) {
      for (let j = 0; j < n; j++) {
        edges[0].add(j);
        incoming[j]++;
      }
    } else if (n === 1) {
      for (let i = 0; i < m; i++) {
        edges[i].add(0);
        incoming[0]++;
      }
    } else {
      // Base monotonic spine so every left node connects cleanly without crossing.
      for (let i = 0; i < m; i++) {
        const j = Math.min(n - 1, Math.floor((i * n) / m));
        edges[i].add(j);
        incoming[j]++;
      }
      // Guarantee every right node is reachable.
      for (let j = 0; j < n; j++) {
        if (incoming[j] === 0) {
          const i = Math.min(m - 1, Math.floor((j * m) / n));
          edges[i].add(j);
          incoming[j]++;
        }
      }
      // Add 1-2 optional neighbor forks without creating ugly crossings.
      for (let i = 0; i < m; i++) {
        const j = Math.min(n - 1, Math.floor((i * n) / m));
        if (j + 1 < n && rng() < 0.5) {
          edges[i].add(j + 1);
          incoming[j + 1]++;
        } else if (j - 1 >= 0 && rng() < 0.35) {
          edges[i].add(j - 1);
          incoming[j - 1]++;
        }
      }
    }

    for (let i = 0; i < m; i++) {
      nodes[left[i]].next = [...edges[i]].sort((a, b) => a - b).map((j) => right[j]);
    }
  }

  // One late stop doubles as the way out. Its own rng, so marking it never changes the route of a saved run.
  nodes[pick(colIndices[6], makeRng(seed * 61 + area * 503 + 7))].exit = true;
  // One of the late fights is an elite one; there is always another way around it.
  nodes[pick(colIndices[5], makeRng(seed * 67 + area * 509 + 11))].elite = true;
  return nodes;
}
