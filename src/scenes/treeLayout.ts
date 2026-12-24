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

/**
 * The recipe cards of one character: the personal skill on top, a column per branch, the flaw and the hidden node
 * on two small cards below. Only the nodes of a branch are joined, so no line runs across the cards' text.
 */
export function cardTree(branches: string[][], flaw: string, hidden: string): Layout {
  const nodes: TreeNode[] = [{ id: 'personal', x: 0.11, y: 0.125 }];
  const links: Link[] = [];
  branches.forEach((ids, col) =>
    ids.forEach((id, row) => {
      nodes.push({ id, x: (col * 2 + 1) / 6, y: 0.355 + row * 0.135 });
      if (row) links.push({ from: ids[row - 1], to: id });
    }));
  nodes.push({ id: flaw, x: 0.28, y: 0.845 }, { id: hidden, x: 0.72, y: 0.845 });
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
