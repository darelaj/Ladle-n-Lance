import Phaser from 'phaser';

export const COLOR = {
  floor: 0x4a4f57,
  water: 0x2a6fdb,
  slick: 0x7fd1d6,
  dirty: 0x6b4f2a,
  well: 0x8a8aa8,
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

/** English labels for the attribute ids kept in the save. */
export const ATTR_LABEL: Record<string, string> = { tubuh: 'Body', tenaga: 'Strength', kelincahan: 'Agility', akal: 'Wit', nyali: 'Nerve', bakat: 'Talent' };
export const attrLine = (a: { tubuh: number; tenaga: number; kelincahan: number; akal: number; nyali: number; bakat: number }) =>
  `Body ${a.tubuh}  Strength ${a.tenaga}  Agility ${a.kelincahan}  Wit ${a.akal}  Nerve ${a.nyali}  Talent ${a.bakat}`;

export type Button = Phaser.GameObjects.Container & { setActive2(on: boolean): void };

/** A clickable box with a label. */
export function makeButton(scene: Phaser.Scene, x: number, y: number, w: number, h: number, label: string, onClick: () => void): Button {
  const box = scene.add.rectangle(0, 0, w, h, 0x333a44).setStrokeStyle(2, 0x8893a0);
  const text = scene.add.text(0, 0, label, { fontFamily: 'monospace', fontSize: '16px', color: '#ffffff' }).setOrigin(0.5);
  const c = scene.add.container(x + w / 2, y + h / 2, [box, text]) as Button;
  c.setSize(w, h).setInteractive({ useHandCursor: true });
  c.on('pointerdown', onClick);
  c.setActive2 = (on: boolean) => box.setFillStyle(on ? 0x8a6a1f : 0x333a44);
  return c;
}

export function dashedRect(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, color: number) {
  g.lineStyle(3, color, 1);
  const dash = 8;
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const ux = (x2 - x1) / len;
    const uy = (y2 - y1) / len;
    for (let d = 0; d < len; d += dash * 2) {
      const e = Math.min(d + dash, len);
      g.lineBetween(x1 + ux * d, y1 + uy * d, x1 + ux * e, y1 + uy * e);
    }
  };
  line(x, y, x + w, y);
  line(x + w, y, x + w, y + h);
  line(x + w, y + h, x, y + h);
  line(x, y + h, x, y);
}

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
