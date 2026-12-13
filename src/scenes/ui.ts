import Phaser from 'phaser';
import type { ClassDef } from '../core/classes';
import { balance } from '../data/balance';
import { SKILLS } from '../data/classes';
import { ATTR_LABEL } from '../data/universal';

export const COLOR = {
  floor: 0x4a4f57,
  water: 0x2a6fdb,
  slick: 0x7fd1d6,
  dirty: 0x6b4f2a,
  well: 0x8a8aa8,
  wall: 0x3e322c,
  party: 0x3fae5a,
  enemy: 0xd04a4a,
  bucket: 0x5ab0ff,
  barrel: 0xd18a2e,
  move: 0xc77dff,
  target: 0xff9a2e,
  select: 0xffe14d,
  intent: 0xff5555,
  warn: 0xffffff,
};

export const RANK_LABEL = { elite: 'Elite', miniboss: 'Miniboss' };

export const attrLine = (a: { tubuh: number; tenaga: number; kelincahan: number; akal: number; nyali: number; bakat: number }) =>
  `Body ${a.tubuh}  Strength ${a.tenaga}  Agility ${a.kelincahan}  Wit ${a.akal}  Nerve ${a.nyali}  Talent ${a.bakat}`;

export function arrow(g: Phaser.GameObjects.Graphics, x1: number, y1: number, x2: number, y2: number, color: number, width = 4, alpha = 1) {
  g.lineStyle(width, color, alpha);
  g.lineBetween(x1, y1, x2, y2);
  const a = Math.atan2(y2 - y1, x2 - x1);
  const head = width * 3;
  g.fillStyle(color, alpha);
  g.fillTriangle(
    x2, y2,
    x2 - head * Math.cos(a - 0.5), y2 - head * Math.sin(a - 0.5),
    x2 - head * Math.cos(a + 0.5), y2 - head * Math.sin(a + 0.5),
  );
}

/** Display name for a class id: 'fisherman' -> 'Fisherman'. */
export const className = (id: string) => id.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

/** "Legacy once mastered: Kick, for other Melee classes with Agility 3". */
export const legacyLine = ({ legacy: l }: ClassDef) =>
  `Legacy once mastered: ${SKILLS[l.skill].name}, for other ${className(l.tag)} classes with ${ATTR_LABEL[l.attr]} ${balance.legacyAttr}`;
