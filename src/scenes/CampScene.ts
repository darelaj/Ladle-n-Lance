import Phaser from 'phaser';
import { CLASSES } from '../data/classes';
import { GEAR } from '../data/gear';
import { learnSkill } from '../core/classes';
import { attrLine, makeButton } from './ui';
import { session } from './session';

export class CampScene extends Phaser.Scene {
  private selected = '';
  private message = '';
  private objs: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('camp');
  }

  create() {
    this.cameras.main.setScroll(-80, -10); // laid out for 800x520; centre it on the wider screen
    this.selected = session.run.roster[0].id;
    this.message = '';
    this.refresh();
  }

  private refresh() {
    this.objs.forEach((o) => o.destroy());
    this.objs = [];
    const run = session.run;
    const keep = <T extends Phaser.GameObjects.GameObject>(o: T) => { this.objs.push(o); return o; };
    const text = (x: number, y: number, s: string, size = '14px', color = '#dddddd', width = 440) =>
      keep(this.add.text(x, y, s, { fontFamily: 'monospace', fontSize: size, color, wordWrap: { width } }));
    const act = (fn: () => string | void) => () => {
      this.message = fn() ?? '';
      // Rebuild after this click has finished, so we never destroy the button being pressed.
      this.time.delayedCall(0, () => this.refresh());
    };
    const err = (r: { ok: boolean } & { error?: string }) => (r.ok ? '' : (r.error ?? ''));

    text(24, 12, `Camp  (active party ${run.activeIds.filter((i) => !run.fallen.has(i)).length}/4)`, '22px', '#ffffff');

    run.roster.forEach((c, i) => {
      const y = 56 + i * 38;
      const inParty = run.activeIds.includes(c.id);
      const down = run.fallen.has(c.id);
      keep(makeButton(this, 24, y, 34, 30, inParty ? 'x' : '', act(() => {
        const ids = inParty ? run.activeIds.filter((id) => id !== c.id) : [...run.activeIds, c.id];
        return err(run.setActiveParty(ids));
      })));
      const b = keep(makeButton(this, 64, y, 250, 30, `${c.name} [${c.classId}]${down ? ' X' : ''}`, act(() => { this.selected = c.id; })));
      if (c.id === this.selected) b.setActive2(true);
    });

    const ch = run.roster.find((c) => c.id === this.selected)!;
    const def = CLASSES[ch.classId];
    const a = ch.attrs;
    let y = 56;
    const line = (s: string, color = '#dddddd') => { text(340, y, s, '14px', color); y += 24 * Math.ceil(s.length / 52); };
    line(`${ch.name}, trait: ${ch.trait}`, '#ffffff');
    line(attrLine(a));
    line(`Class: ${def.id}. Weakness: ${def.weakness}`);
    line(`Class points: ${ch.classPoints}   Universal points: ${ch.universalPoints}`);
    line(`Skill: ${ch.learned.join(', ')}${ch.inherited ? ` (+inherited ${ch.inherited})` : ''}`);
    line(`Gear: ${Object.values(ch.gear).join(', ') || '-'}`);
    y += 4;

    const others = ch.discovered.filter((d) => d !== ch.classId);
    if (others.length) {
      const next = others[0];
      keep(makeButton(this, 340, y, 220, 30, `Switch to ${next}`, act(() => err(run.changeClass(ch.id, next)))));
      y += 36;
    }
    def.skills.filter((s) => !ch.learned.includes(s.id)).forEach((s) => {
      keep(makeButton(this, 340, y, 220, 28, `Learn ${s.name}${s.ultimate ? ' *' : ''}`, act(() => err(learnSkill(ch, s.id)))));
      y += 32;
    });
    y = Math.max(y, 56 + run.roster.length * 38);
    (run.current().gear ?? []).filter((g) => !run.claimed.has(g)).forEach((g, i) => {
      keep(makeButton(this, 580, 240 + i * 36, 200, 30, `Equip ${GEAR[g].name}`, act(() => err(run.takeGear(ch.id, g)))));
    });

    text(24, 440, this.message, '15px', '#ff9a9a', 440);
    keep(makeButton(this, 580, 440, 200, 48, 'Continue', () => {
      const r = run.leaveCamp();
      if (r.ok) this.scene.start('map');
      else { this.message = r.error; this.refresh(); }
    }));
  }
}
