import Phaser from 'phaser';
import { effectiveStats, spendUniversalPoint } from '../core/character';
import { setPermanent } from '../core/meta';
import { CLASSES } from '../data/classes';
import { UNIVERSAL } from '../data/universal';
import { button, el, mount, panel } from './dom';
import { ATTR_LABEL, className } from './ui';
import { newRun, resetSave, saveNow, session } from './session';

export class TitleScene extends Phaser.Scene {
  private selected = '';
  private message = '';
  private confirmReset = false;
  private root!: HTMLElement;

  constructor() {
    super('title');
  }

  create() {
    this.root = mount(this, 'screen');
    this.selected = session.meta.roster[0].id;
    this.message = '';
    this.confirmReset = false;
    this.refresh();
  }

  private refresh() {
    const meta = session.meta;
    const act = (fn: () => string | void) => () => {
      this.message = fn() ?? '';
      this.refresh();
    };
    const ch = meta.roster.find((c) => c.id === this.selected)!;
    const s = effectiveStats(ch);
    const progress = Object.entries(ch.classWins).map(([id, n]) => `${className(id)} ${ch.mastered.includes(id) ? 'mastered' : `${n}/${s.masteryWins}`}`);

    const options = meta.roster.flatMap((c) => c.mastered.filter((id) => CLASSES[id]).map((id) => ({ charId: c.id, classId: id })));
    const cur = meta.permanent ? `${meta.roster.find((c) => c.id === meta.permanent!.charId)?.name} as ${className(meta.permanent.classId)}` : 'none';
    const cycle = () => {
      const i = meta.permanent ? options.findIndex((o) => o.charId === meta.permanent!.charId && o.classId === meta.permanent!.classId) : -1;
      const next = options[i + 1];
      const r = next ? setPermanent(meta, next.charId, next.classId) : setPermanent(meta, null, null);
      if (r.ok) saveNow();
    };

    this.root.replaceChildren(
      el('div', { class: 'sheet' },
        el('header', {}, el('h1', {}, 'Ladle & Lance'), el('p', { class: 'muted' }, `Runs finished: ${meta.runs}`)),
        el('div', { class: 'cols' },
          panel('', 'Your crew',
            el('div', { class: 'stack' },
              ...meta.roster.map((c) => button(`${c.name}  (${c.mastered.length} mastered)`, act(() => { this.selected = c.id; }), { class: c.id === this.selected ? 'active' : '' }))),
            el('p', { class: 'note' }, `Permanent class: ${cur}`),
            options.length ? button('Change permanent class', act(cycle)) : null),
          panel('', ch.name,
            el('p', {}, `Trait: ${ch.trait}`),
            el('p', {}, `HP ${s.maxHp}, move ${s.move}, damage +${s.damage}`),
            el('p', { class: 'muted' }, `Wins to master a class: ${s.masteryWins}. Progress: ${progress.join(', ') || 'none yet'}`)),
          panel('', `Universal points: ${ch.universalPoints}`,
            el('div', { class: 'stack' },
              ...Object.values(UNIVERSAL).map((n) =>
                button(`${n.name} ${ch.universal[n.id] ?? 0}/${n.maxLevel} (${ATTR_LABEL[n.attr] ?? n.attr})`, act(() => {
                  const r = spendUniversalPoint(ch, n.id);
                  if (r.ok) saveNow();
                  return r.ok ? '' : r.error;
                }))))),
        ),
        el('p', { class: 'error' }, this.message),
        el('div', { class: 'row spread' },
          button(this.confirmReset ? 'Really delete save?' : 'Delete save', () => {
            if (!this.confirmReset) {
              this.confirmReset = true;
              this.refresh();
              return;
            }
            resetSave();
            this.scene.restart();
          }),
          button('Start run', () => {
            newRun();
            this.scene.start('map');
          }, { class: 'primary big' })),
      ),
    );
  }
}
