import Phaser from 'phaser';
import { ENCOUNTERS } from '../data/encounters';
import { RECRUITS } from '../data/recruits';
import { THEMES } from '../data/themes';
import { newCharacter } from '../core/character';
import { attrLine, makeButton } from './ui';
import { saveNow, session } from './session';

const KIND_LABEL = { camp: 'Camp', combat: 'Fight', recruit: 'Recruit', boss: 'BOSS' };
const text = (s: Phaser.Scene, x: number, y: number, str: string, size = '15px', color = '#dddddd', width = 740) =>
  s.add.text(x, y, str, { fontFamily: 'monospace', fontSize: size, color, wordWrap: { width } });

export class MapScene extends Phaser.Scene {
  constructor() {
    super('map');
  }

  create() {
    this.cameras.main.setScroll(-80, -10); // laid out for 800x520; centre it on the wider screen
    const run = session.run;
    text(this, 24, 14, 'Ladle & Lance: run map', '22px', '#ffffff');
    text(this, 520, 20, `Area: ${THEMES[run.theme].name}`, '15px', '#ffe14d', 260);

    run.nodes.forEach((n, i) => {
      const x = 24 + i * 94;
      const done = i < run.index;
      const here = i === run.index && run.status() === 'ongoing';
      this.add.rectangle(x + 40, 84, 84, 50, here ? 0x8a6a1f : done ? 0x2c3038 : 0x3a4150).setStrokeStyle(2, here ? 0xffe14d : 0x667080);
      this.add.text(x + 40, 84, KIND_LABEL[n.kind], { fontFamily: 'monospace', fontSize: '15px', color: done ? '#777777' : '#ffffff' }).setOrigin(0.5);
    });

    const party = run.roster
      .map((c) => `${run.activeIds.includes(c.id) ? '[x]' : '[ ]'} ${c.name} (${c.classId})${run.fallen.has(c.id) ? ' FALLEN' : ''}`)
      .join('\n');
    text(this, 24, 130, `Roster (${run.roster.length}):\n${party}`);
    const news = [...run.discovered.map((d) => `${run.roster.find((c) => c.id === d.charId)!.name} discovered ${d.classId}`), ...session.notes];
    if (news.length) text(this, 400, 130, news.join('\n'), '15px', '#ffe14d', 380);

    const status = run.status();
    if (status !== 'ongoing') {
      text(this, 24, 340, status === 'won' ? 'RUN OVER: VICTORY!' : 'RUN OVER: DEFEAT', '30px', '#ffffff');
      makeButton(this, 24, 400, 200, 48, 'To title', () => this.scene.start('title'));
      return;
    }

    const node = run.current();
    if (node.kind === 'camp') {
      text(this, 24, 340, 'Camp: set your party, switch class, learn skills.');
      makeButton(this, 24, 400, 200, 48, 'Enter camp', () => this.scene.start('camp'));
    } else if (node.kind === 'recruit') {
      const next = RECRUITS.find((r) => !run.roster.some((c) => c.id === r.id));
      if (!next) {
        text(this, 24, 340, 'No one else to recruit.');
        makeButton(this, 24, 400, 200, 48, 'Continue', () => { run.resolveRecruit(false); saveNow(); this.scene.restart(); });
        return;
      }
      const a = newCharacter(next.id, next.name, { attrs: { tubuh: 2, tenaga: 2, kelincahan: 2, akal: 2, nyali: 2, bakat: 2, ...next.attrs } }).attrs;
      text(this, 24, 340, `${next.name} wants to join. Trait: ${next.trait}
${attrLine(a)}`);
      makeButton(this, 24, 400, 160, 48, 'Accept', () => { run.resolveRecruit(true); saveNow(); this.scene.restart(); });
      makeButton(this, 204, 400, 160, 48, 'Decline', () => { run.resolveRecruit(false); saveNow(); this.scene.restart(); });
    } else {
      const enc = ENCOUNTERS[node.encounter!];
      text(this, 24, 340, `${node.kind === 'boss' ? 'BOSS' : 'Fight'}: enemies ${enc.enemies.join(', ')}`);
      const msg = text(this, 240, 412, '', '15px', '#ff8888');
      makeButton(this, 24, 400, 200, 48, 'Start fight', () => {
        const r = run.startCombat();
        if (r.ok) this.scene.start('combat');
        else msg.setText(r.error);
      });
    }
  }
}
