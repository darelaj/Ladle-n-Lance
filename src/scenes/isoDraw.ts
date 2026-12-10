// Placeholder art for the isometric board, drawn with Graphics until the pixel art arrives.
import Phaser from 'phaser';
import type { TileKind } from '../core/grid';
import { ISO } from './iso';
import type { Point } from './iso';
import { COLOR } from './ui';

const HW = ISO.tileW / 2;
const HH = ISO.tileH / 2;
const v = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
const shade = (color: number, f: number) =>
  ((Math.min(255, ((color >> 16) & 255) * f) | 0) << 16) | ((Math.min(255, ((color >> 8) & 255) * f) | 0) << 8) | (Math.min(255, (color & 255) * f) | 0);

/** Corners of a tile's top face: top, right, bottom, left. */
export const diamond = (c: Point, inset = 0) => [
  v(c.x, c.y - HH + inset / 2),
  v(c.x + HW - inset, c.y),
  v(c.x, c.y + HH - inset / 2),
  v(c.x - HW + inset, c.y),
];

export function drawBlock(g: Phaser.GameObjects.Graphics, c: Point, kind: TileKind, color: number, height: number) {
  const d = height * ISO.step + ISO.base;
  const [top, right, bottom, left] = diamond(c);
  g.fillStyle(shade(color, 0.65), 1).fillPoints([left, bottom, v(bottom.x, bottom.y + d), v(left.x, left.y + d)], true);
  g.fillStyle(shade(color, 0.45), 1).fillPoints([bottom, right, v(right.x, right.y + d), v(bottom.x, bottom.y + d)], true);
  g.fillStyle(color, 1).fillPoints([top, right, bottom, left], true);
  // A line per level on the sides, so heights can be counted.
  g.lineStyle(1, 0x000000, 0.35);
  for (let i = 1; i <= height; i++) {
    const y = i * ISO.step;
    g.lineBetween(left.x, left.y + y, bottom.x, bottom.y + y).lineBetween(bottom.x, bottom.y + y, right.x, right.y + y);
  }
  g.lineStyle(1, shade(color, 1.35), 0.9).strokePoints([top, right, bottom, left], true);
  if (kind === 'water') g.lineStyle(2, 0xbfe0ff, 0.7).lineBetween(c.x - 12, c.y - 2, c.x - 2, c.y - 2).lineBetween(c.x + 2, c.y + 4, c.x + 12, c.y + 4);
  if (kind === 'slick') g.lineStyle(2, 0xffffff, 0.8).lineBetween(c.x - 10, c.y + 4, c.x + 2, c.y - 6).lineBetween(c.x + 2, c.y + 6, c.x + 10, c.y);
  if (kind === 'dirty') for (const [dx, dy] of [[-12, 0], [-2, -6], [8, 2], [0, 6], [14, -1]]) g.fillStyle(0x3a2a14, 1).fillRect(c.x + dx, c.y + dy, 3, 2);
  if (kind === 'well') {
    g.fillStyle(0x6c6c86, 1).fillEllipse(c.x, c.y, 34, 18);
    g.fillStyle(0x1c3f7a, 1).fillEllipse(c.x, c.y - 1, 24, 11);
  }
}

export function drawUnit(g: Phaser.GameObjects.Graphics, c: Point, color: number, alpha: number) {
  g.fillStyle(0x000000, 0.35).fillEllipse(c.x, c.y + 1, 26, 12);
  g.fillStyle(0x15171c, alpha).fillRoundedRect(c.x - 10, c.y - 18, 20, 20, 6);
  g.fillStyle(color, alpha).fillRoundedRect(c.x - 8, c.y - 16, 16, 16, 5);
  g.fillStyle(0x15171c, alpha).fillCircle(c.x, c.y - 22, 9);
  g.fillStyle(0xf2cfa6, alpha).fillCircle(c.x, c.y - 22, 7);
  g.fillStyle(color, alpha).fillRect(c.x - 7, c.y - 29, 14, 4);
}

/** A see-through outline for a unit that something in front is hiding. */
export function drawGhost(g: Phaser.GameObjects.Graphics, c: Point, color: number) {
  g.fillStyle(color, 0.45).fillRoundedRect(c.x - 8, c.y - 16, 16, 16, 5).fillCircle(c.x, c.y - 22, 7);
  g.lineStyle(2, 0xffffff, 0.9).strokeRoundedRect(c.x - 9, c.y - 17, 18, 18, 6).strokeCircle(c.x, c.y - 22, 8);
}

export function drawProp(g: Phaser.GameObjects.Graphics, c: Point, kind: 'bucket' | 'barrel') {
  const color = COLOR[kind];
  const w = kind === 'barrel' ? 20 : 16;
  const h = kind === 'barrel' ? 22 : 14;
  g.fillStyle(0x000000, 0.35).fillEllipse(c.x, c.y + 2, w + 6, 10);
  g.fillStyle(shade(color, 0.7), 1).fillRect(c.x - w / 2, c.y - h, w, h).fillEllipse(c.x, c.y, w, 8);
  g.fillStyle(color, 1).fillEllipse(c.x, c.y - h, w, 8);
  g.lineStyle(2, 0x3a2a14, 0.9).lineBetween(c.x - w / 2, c.y - h / 2, c.x + w / 2, c.y - h / 2);
}

export function dashedDiamond(g: Phaser.GameObjects.Graphics, c: Point, color: number) {
  const pts = diamond(c, 6);
  g.lineStyle(2, color, 1);
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % 4];
    for (let s = 0; s < 4; s += 2) g.lineBetween(a.x + ((b.x - a.x) * s) / 3, a.y + ((b.y - a.y) * s) / 3, a.x + ((b.x - a.x) * (s + 1)) / 3, a.y + ((b.y - a.y) * (s + 1)) / 3);
  });
}
