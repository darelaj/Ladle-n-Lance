// Where the skill tree nodes sit, in a unit square. Pure maths, no DOM.
import type { SkillDef } from '../core/classes';

export type TreeNode = { id: string; x: number; y: number };
export type Link = { from: string; to: string };
export type Layout = { nodes: TreeNode[]; links: Link[] };

/** Skills in rows by how deep they are, growing upward; branches left to right, the side line at the right edge. */
export function classTree(skills: SkillDef[]): Layout {
  const byId = new Map(skills.map((s) => [s.id, s]));
  const parents = (s: SkillDef) => [...(s.requires ?? []), ...(s.requiresAny ?? [])];
  const depth = (s: SkillDef): number => (parents(s).length ? 1 + Math.max(...parents(s).map((p) => depth(byId.get(p)!))) : 0);
  const rows: SkillDef[][] = [];
  for (const s of skills) (rows[depth(s)] ??= []).push(s);
  // the main tree keeps clear of the side line when there is one
  const width = skills.some((s) => s.side) ? 0.84 : 1;
  const nodes = rows.flatMap((row, d) => {
    const y = (rows.length - d - 0.5) / rows.length;
    const main = row.filter((s) => !s.side).sort((a, b) => (a.branch ?? '').localeCompare(b.branch ?? ''));
    return [
      ...main.map((s, i) => ({ id: s.id, x: (width * (i + 1)) / (main.length + 1), y })),
      ...row.filter((s) => s.side).map((s) => ({ id: s.id, x: 0.88, y })),
    ];
  });
  return { nodes, links: skills.flatMap((s) => parents(s).map((from) => ({ from, to: s.id }))) };
}

type Upgrade = { id: string; maxLevel: number; requires?: string[]; spot?: { angle: number; r: number } };

/** One spoke per upgrade around a hub, one node per level going outward; the rest sit at their own spot. Node ids are '<upgrade>:<level>'. */
export function radialTree(upgrades: Upgrade[]): Layout {
  const spokes = upgrades.filter((u) => !u.spot);
  const deepest = Math.max(...spokes.map((u) => u.maxLevel));
  const nodes: TreeNode[] = [];
  const links: Link[] = [];
  const place = (id: string, angle: number, r: number) => nodes.push({ id, x: 0.5 + r * Math.cos(angle), y: 0.5 + r * Math.sin(angle) });
  spokes.forEach((u, i) => {
    const angle = (i / spokes.length) * Math.PI * 2 - Math.PI / 2;
    for (let level = 0; level < u.maxLevel; level++) {
      place(`${u.id}:${level}`, angle, 0.17 + (level * 0.25) / Math.max(1, deepest - 1));
      links.push({ from: level ? `${u.id}:${level - 1}` : 'hub', to: `${u.id}:${level}` });
    }
  });
  for (const u of upgrades) {
    if (!u.spot) continue;
    place(`${u.id}:0`, (u.spot.angle * Math.PI) / 180, u.spot.r);
    for (const from of u.requires ?? []) links.push({ from: `${from}:0`, to: `${u.id}:0` });
  }
  return { nodes, links };
}

/** The run map: steps left to right, the nodes of one step spread top to bottom. */
export function runLayout(map: { col: number; next?: number[] }[]): Layout {
  const cols = Math.max(...map.map((n) => n.col)) + 1;
  const column = (col: number) => map.flatMap((n, i) => (n.col === col ? [i] : []));
  return {
    nodes: map.map((n, i) => {
      const same = column(n.col);
      return { id: String(i), x: (n.col + 0.5) / cols, y: (same.indexOf(i) + 0.5) / same.length };
    }),
    links: map.flatMap((n, i) => (n.next ?? []).map((to) => ({ from: String(i), to: String(to) }))),
  };
}
