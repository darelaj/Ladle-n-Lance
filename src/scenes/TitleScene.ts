import Phaser from 'phaser';
import { effectiveStats, spendUniversalPoint } from '../core/character';
import { setPermanent } from '../core/meta';
import { CLASSES } from '../data/classes';
import { UNIVERSAL } from '../data/universal';
import { ATTR_LABEL, makeButton } from './ui';
import { newRun, resetSave, saveNow, session } from './session';

export class TitleScene extends Phaser.Scene {
  private selected = '';
  private message = '';
  private confirmReset = false;
  private objs: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('title');
  }

  create() {
    this.cameras.main.setScroll(-80, -10); // laid out for 800x520; centre it on the wider screen
    this.selected = session.meta.roster[0].id;
    this.message = '';
    this.confirmReset = false;
    this.refresh();
  }

  private refresh() {
    this.objs.forEach((o) => o.destroy());
    this.objs = [];
    const meta = session.meta;
    const keep = <T extends Phaser.GameObjects.GameObject>(o: T) => { this.objs.push(o); return o; };
    const text = (x: number, y: number, s: string, size = '14px', color = '#dddddd', width = 440) =>
      keep(this.add.text(x, y, s, { fontFamily: 'monospace', fontSize: size, color, wordWrap: { width } }));
    // Rebuild after the click has finished, so we never destroy the button being pressed.
    const act = (fn: () => string | void) => () => {
      this.message = fn() ?? '';
      this.time.delayedCall(0, () => this.refresh());
    };

    text(24, 12, 'Ladle & Lance', '28px', '#ffffff');
    text(24, 48, `Runs finished: ${meta.runs}`, '14px', '#aaaaaa');

    meta.roster.forEach((c, i) => {
      const b = keep(makeButton(this, 24, 80 + i * 38, 250, 30, `${c.name} [${c.mastered.length} mastered]`, act(() => { this.selected = c.id; })));
      if (c.id === this.selected) b.setActive2(true);
    });

    const ch = meta.roster.find((c) => c.id === this.selected)!;
    const s = effectiveStats(ch);
    let y = 80;
    const line = (str: string, color = '#dddddd') => { text(300, y, str, '14px', color, 480); y += 22 * Math.ceil(str.length / 60); };
    line(`${ch.name}, trait: ${ch.trait}`, '#ffffff');
    line(`HP ${s.maxHp}  Move ${s.move}  Damage +${s.damage}  Wins to master: ${s.masteryWins}`);
    const progress = Object.entries(ch.classWins).map(([id, n]) => `${id} ${ch.mastered.includes(id) ? 'MASTERED' : `${n}/${s.masteryWins}`}`);
    line(`Wins: ${progress.join(', ') || '-'}`);
    line(`Universal points: ${ch.universalPoints}`, '#ffe14d');
    Object.values(UNIVERSAL).forEach((n) => {
      const lv = ch.universal[n.id] ?? 0;
      keep(makeButton(this, 300, y, 290, 26, `${n.name} (${lv}/${n.maxLevel}) [${ATTR_LABEL[n.attr] ?? n.attr}]`, act(() => {
        const r = spendUniversalPoint(ch, n.id);
        if (r.ok) saveNow();
        return r.ok ? '' : r.error;
      })));
      y += 30;
    });

    const options = meta.roster.flatMap((c) => c.mastered.filter((id) => CLASSES[id]).map((id) => ({ charId: c.id, classId: id })));
    const cur = meta.permanent ? `${meta.roster.find((c) => c.id === meta.permanent!.charId)?.name} as ${meta.permanent.classId}` : 'none';
    text(24, 340, `Permanent class: ${cur}`, '14px', '#ffe14d');
    if (options.length) {
      keep(makeButton(this, 24, 366, 250, 30, 'Change permanent class', act(() => {
        const i = meta.permanent ? options.findIndex((o) => o.charId === meta.permanent!.charId && o.classId === meta.permanent!.classId) : -1;
        const next = options[i + 1];
        const r = next ? setPermanent(meta, next.charId, next.classId) : setPermanent(meta, null, null);
        if (r.ok) saveNow();
      })));
    }

    text(24, 410, this.message, '14px', '#ff9a9a', 270);
    keep(makeButton(this, 560, 440, 220, 48, 'Start run', () => {
      newRun();
      this.scene.start('map');
    }));
    keep(makeButton(this, 300, 450, 220, 30, this.confirmReset ? 'Really delete save?' : 'Delete save', () => {
      if (!this.confirmReset) {
        this.confirmReset = true;
        this.time.delayedCall(0, () => this.refresh());
        return;
      }
      resetSave();
      this.scene.restart();
    }));
  }
}
