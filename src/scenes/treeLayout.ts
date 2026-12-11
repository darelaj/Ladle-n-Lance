// Where the skill tree nodes sit, in a unit square. Pure maths, no DOM.
import type { SkillDef } from '../core/classes';

export type TreeNode = { id: string; x: number; y: number };
export type Link = { from: string; to: string };
export type Layout = { nodes: TreeNode[]; links: Link[] };

/** Skills in rows by how deep they are, growing upward; branch a on the left. */
export function classTree(skills: SkillDef[]): Layout {
  const byId = new Map(skills.map((s) => [s.id, s]));
  const parents = (s: SkillDef) => [...(s.requires ?? []), ...(s.requiresAny ?? [])];
  const depth = (s: SkillDef): number => (parents(s).length ? 1 + Math.max(...parents(s).map((p) => depth(byId.get(p)!))) : 0);
  const rows: SkillDef[][] = [];
  for (const s of skills) (rows[depth(s)] ??= []).push(s);
  const nodes = rows.flatMap((row, d) =>
    [...row]
      .sort((a, b) => (a.branch ?? '').localeCompare(b.branch ?? ''))
      .map((s, i) => ({ id: s.id, x: (i + 1) / (row.length + 1), y: (rows.length - d - 0.5) / rows.length })),
  );
  return { nodes, links: skills.flatMap((s) => parents(s).map((from) => ({ from, to: s.id }))) };
}

/** One spoke per upgrade around a hub, one node per level going outward. Node ids are '<upgrade>:<level>'. */
export function radialTree(upgrades: { id: string; maxLevel: number }[]): Layout {
  const deepest = Math.max(...upgrades.map((u) => u.maxLevel));
  const nodes: TreeNode[] = [];
  const links: Link[] = [];
  upgrades.forEach((u, i) => {
    const angle = (i / upgrades.length) * Math.PI * 2 - Math.PI / 2;
    for (let level = 0; level < u.maxLevel; level++) {
      const r = 0.19 + (level * 0.23) / Math.max(1, deepest - 1);
      nodes.push({ id: `${u.id}:${level}`, x: 0.5 + r * Math.cos(angle), y: 0.5 + r * Math.sin(angle) });
      links.push({ from: level ? `${u.id}:${level - 1}` : 'hub', to: `${u.id}:${level}` });
    }
  });
  return { nodes, links };
}
