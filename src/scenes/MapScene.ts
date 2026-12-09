import Phaser from 'phaser';
import { ENCOUNTERS } from '../data/encounters';
import { RECRUITS } from '../data/recruits';
import { newCharacter } from '../core/character';
import { makeButton } from './ui';
import { newRun, session } from './session';

const KIND_LABEL = { camp: 'Camp', combat: 'Tarung', recruit: 'Rekrut', boss: 'BOSS' };
const text = (s: Phaser.Scene, x: number, y: number, str: string, size = '15px', color = '#dddddd', width = 740) =>
  s.add.text(x, y, str, { fontFamily: 'monospace', fontSize: size, color, wordWrap: { width } });

export class MapScene extends Phaser.Scene {
  constructor() {
    super('map');
  }

  create() {
    const run = session.run;
    text(this, 24, 14, 'Ladle & Lance: peta run', '22px', '#ffffff');

    run.nodes.forEach((n, i) => {
      const x = 24 + i * 94;
      const done = i < run.index;
      const here = i === run.index && run.status() === 'ongoing';
      this.add.rectangle(x + 40, 84, 84, 50, here ? 0x8a6a1f : done ? 0x2c3038 : 0x3a4150).setStrokeStyle(2, here ? 0xffe14d : 0x667080);
      this.add.text(x + 40, 84, KIND_LABEL[n.kind], { fontFamily: 'monospace', fontSize: '15px', color: done ? '#777777' : '#ffffff' }).setOrigin(0.5);
    });

    const party = run.roster
      .map((c) => `${run.activeIds.includes(c.id) ? '[x]' : '[ ]'} ${c.name} (${c.classId})${run.fallen.has(c.id) ? ' TUMBANG' : ''}`)
      .join('\n');
    text(this, 24, 130, `Anggota (${run.roster.length}):\n${party}`);
    if (run.discovered.length) {
      const names = run.discovered.map((d) => `${run.roster.find((c) => c.id === d.charId)!.name} menemukan ${d.classId}`);
      text(this, 400, 130, `Class ditemukan:\n${names.join('\n')}`, '15px', '#ffe14d');
    }

    const status = run.status();
    if (status !== 'ongoing') {
      text(this, 24, 340, status === 'won' ? 'RUN SELESAI: MENANG!' : 'RUN SELESAI: KALAH', '30px', '#ffffff');
      makeButton(this, 24, 400, 200, 48, 'Run baru', () => {
        newRun();
        this.scene.restart();
      });
      return;
    }

    const node = run.current();
    if (node.kind === 'camp') {
      text(this, 24, 340, 'Camp: atur party, ganti class, pelajari skill.');
      makeButton(this, 24, 400, 200, 48, 'Masuk camp', () => this.scene.start('camp'));
    } else if (node.kind === 'recruit') {
      const next = RECRUITS.find((r) => !run.roster.some((c) => c.id === r.id));
      if (!next) {
        text(this, 24, 340, 'Tidak ada lagi yang bisa direkrut.');
        makeButton(this, 24, 400, 200, 48, 'Lanjut', () => { run.resolveRecruit(false); this.scene.restart(); });
        return;
      }
      const a = newCharacter(next.id, next.name, { attrs: { tubuh: 2, tenaga: 2, kelincahan: 2, akal: 2, nyali: 2, bakat: 2, ...next.attrs } }).attrs;
      text(this, 24, 340, `${next.name} ingin bergabung. Sifat: ${next.trait}\nTubuh ${a.tubuh}  Tenaga ${a.tenaga}  Lincah ${a.kelincahan}  Akal ${a.akal}  Nyali ${a.nyali}  Bakat ${a.bakat}`);
      makeButton(this, 24, 400, 160, 48, 'Terima', () => { run.resolveRecruit(true); this.scene.restart(); });
      makeButton(this, 204, 400, 160, 48, 'Tolak', () => { run.resolveRecruit(false); this.scene.restart(); });
    } else {
      const enc = ENCOUNTERS[node.encounter!];
      text(this, 24, 340, `${node.kind === 'boss' ? 'BOSS' : 'Tarung'}: musuh ${enc.enemies.join(', ')}`);
      const msg = text(this, 240, 412, '', '15px', '#ff8888');
      makeButton(this, 24, 400, 200, 48, 'Mulai tarung', () => {
        const r = run.startCombat();
        if (r.ok) this.scene.start('combat');
        else msg.setText(r.error);
      });
    }
  }
}
