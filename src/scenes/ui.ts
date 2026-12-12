import Phaser from 'phaser';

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

/** English labels for the attribute ids kept in the save. */
export const ATTR_LABEL: Record<string, string> = { tubuh: 'Body', tenaga: 'Strength', kelincahan: 'Agility', akal: 'Wit', nyali: 'Nerve', bakat: 'Talent' };
export const attrLine = (a: { tubuh: number; tenaga: number; kelincahan: number; akal: number; nyali: number; bakat: number }) =>
  `Body ${a.tubuh}  Strength ${a.tenaga}  Agility ${a.kelincahan}  Wit ${a.akal}  Nerve ${a.nyali}  Talent ${a.bakat}`;

export function arrow(g: Phaser.GameObjects.Graphics, x1: number, y1: number, x2: number, y2: number, color: number) {
  g.lineStyle(4, color, 1);
  g.lineBetween(x1, y1, x2, y2);
  const a = Math.atan2(y2 - y1, x2 - x1);
  const head = 12;
  g.fillStyle(color, 1);
  g.fillTriangle(
    x2, y2,
    x2 - head * Math.cos(a - 0.5), y2 - head * Math.sin(a - 0.5),
    x2 - head * Math.cos(a + 0.5), y2 - head * Math.sin(a + 0.5),
  );
}

/** Display name for a class id: 'fisherman' -> 'Fisherman'. */
export const className = (id: string) => id.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
