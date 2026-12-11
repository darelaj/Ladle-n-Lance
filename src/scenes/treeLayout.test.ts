import { describe, expect, test } from 'vitest';
import { CLASSES } from '../data/classes';
import { UNIVERSAL } from '../data/universal';
import { RUN_NODES } from '../data/encounters';
import { classTree, radialTree, runLayout } from './treeLayout';

describe('class tree layout', () => {
  const tree = classTree(CLASSES.civilian.skills);
  const at = (id: string) => tree.nodes.find((n) => n.id === id)!;

  test('grows upward: start skills at the bottom, the ultimate on top', () => {
    expect(at('strike').y).toBe(at('shove').y);
    expect(at('grit').y).toBeLessThan(at('strike').y);
    expect(at('kick').y).toBeLessThan(at('grit').y);
    expect(at('mob_rage').y).toBeLessThan(at('kick').y);
  });
  test('branches run left to right, lone main skills line up in a column', () => {
    expect(at('kick').x).toBeLessThan(at('improvise').x);
    expect(at('improvise').x).toBeLessThan(at('grab').x);
    expect(at('grit').x).toBe(at('mob_rage').x);
    expect(at('roundhouse').x).toBe(at('kick').x);
    expect(at('roundhouse').y).toBeLessThan(at('kick').y);
  });
  test('the side line stands apart on the right and climbs too', () => {
    expect(at('jog').y).toBe(at('grit').y);
    expect(at('jog').x).toBeGreaterThan(0.8);
    expect(at('second_wind').x).toBe(at('jog').x);
    expect(at('second_wind').y).toBeLessThan(at('jog').y);
  });
  test('every node is inside the box and linked from what it needs', () => {
    expect(tree.nodes).toHaveLength(12);
    expect(tree.nodes.every((n) => n.x > 0 && n.x < 1 && n.y > 0 && n.y < 1)).toBe(true);
    expect(tree.links).toContainEqual({ from: 'roundhouse', to: 'mob_rage' });
    expect(tree.links).toContainEqual({ from: 'strike', to: 'grit' });
  });
});

describe('universal tree layout', () => {
  const tree = radialTree(Object.values(UNIVERSAL));

  test('one node per level, chained outward from the middle', () => {
    const levels = Object.values(UNIVERSAL).reduce((n, u) => n + u.maxLevel, 0);
    expect(tree.nodes).toHaveLength(levels);
    const radius = (id: string) => {
      const n = tree.nodes.find((x) => x.id === id)!;
      return Math.hypot(n.x - 0.5, n.y - 0.5);
    };
    expect(radius('body:1')).toBeGreaterThan(radius('body:0'));
    expect(tree.links).toContainEqual({ from: 'hub', to: 'body:0' });
    expect(tree.links).toContainEqual({ from: 'body:0', to: 'body:1' });
    expect(tree.nodes.every((n) => n.x > 0 && n.x < 1 && n.y > 0 && n.y < 1)).toBe(true);
  });
});

describe('run map', () => {
  const map = runLayout(RUN_NODES);
  test('columns run left to right and nodes in a column are spread out', () => {
    expect(map.nodes).toHaveLength(RUN_NODES.length);
    expect(map.nodes[0].x).toBeLessThan(map.nodes[1].x);
    expect(map.nodes[0].y).toBe(0.5);
    expect(map.nodes[1].x).toBe(map.nodes[2].x);
    expect(map.nodes[1].y).toBeLessThan(map.nodes[2].y);
    expect(map.nodes.every((n) => n.x > 0 && n.x < 1 && n.y > 0 && n.y < 1)).toBe(true);
    expect(map.links).toContainEqual({ from: '0', to: '1' });
  });
});

