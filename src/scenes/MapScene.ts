import Phaser from 'phaser';
import { newCharacter } from '../core/character';
import { ENCOUNTERS } from '../data/encounters';
import { RECRUITS } from '../data/recruits';
import { THEMES } from '../data/themes';
import { button, el, mount, panel } from './dom';
import { attrLine, className } from './ui';
import { saveNow, session } from './session';

const KIND_LABEL = { camp: 'Camp', combat: 'Fight', recruit: 'Recruit', boss: 'Boss' };

export class MapScene extends Phaser.Scene {
  constructor() {
    super('map');
  }

  create() {
    const run = session.run;
    const root = mount(this, 'screen');
    const news = [...run.discovered.map((d) => `${run.roster.find((c) => c.id === d.charId)!.name} discovered ${className(d.classId)}`), ...session.notes];
    root.append(
      el('div', { class: 'sheet' },
        el('header', {}, el('h1', {}, THEMES[run.theme].name), el('p', { class: 'muted' }, 'This run')),
        el('div', { class: 'track' },
          ...run.nodes.map((n, i) => {
            const state = i < run.index ? 'done' : i === run.index && run.status() === 'ongoing' ? 'here' : '';
            return el('div', { class: `node ${state}` }, KIND_LABEL[n.kind]);
          })),
        el('div', { class: 'cols' },
          panel('', 'Crew',
            ...run.roster.map((c) =>
              el('p', { class: run.fallen.has(c.id) ? 'muted' : '' },
                `${c.name}, ${className(c.classId)}${run.fallen.has(c.id) ? ' (fallen)' : run.activeIds.includes(c.id) ? '' : ' (resting)'}`))),
          news.length ? panel('', 'News', ...news.map((line) => el('p', { class: 'note' }, line))) : null,
          this.nextStep(),
        ),
      ),
    );
  }

  /** What the player can do at the current node. */
  private nextStep(): HTMLElement {
    const run = session.run;
    const status = run.status();
    if (status !== 'ongoing') {
      return panel('', status === 'won' ? 'Run over: victory!' : 'Run over: defeat',
        button('To title', () => this.scene.start('title'), { class: 'primary' }));
    }
    const node = run.current();
    if (node.kind === 'camp') {
      return panel('', 'Camp',
        el('p', {}, 'Set your party, switch class, learn skills.'),
        button('Enter camp', () => this.scene.start('camp'), { class: 'primary big' }));
    }
    if (node.kind === 'recruit') {
      const next = RECRUITS.find((r) => !run.roster.some((c) => c.id === r.id));
      const answer = (accept: boolean) => () => {
        run.resolveRecruit(accept);
        saveNow();
        this.scene.restart();
      };
      if (!next) return panel('', 'Recruit', el('p', {}, 'No one else to recruit.'), button('Continue', answer(false), { class: 'primary' }));
      const a = newCharacter(next.id, next.name, { attrs: { tubuh: 2, tenaga: 2, kelincahan: 2, akal: 2, nyali: 2, bakat: 2, ...next.attrs } }).attrs;
      return panel('', `${next.name} wants to join`,
        el('p', {}, `Trait: ${next.trait}`),
        el('p', { class: 'muted' }, attrLine(a)),
        el('div', { class: 'row' }, button('Accept', answer(true), { class: 'primary' }), button('Decline', answer(false))));
    }
    const enc = ENCOUNTERS[node.encounter!];
    const message = el('p', { class: 'error' });
    return panel('', node.kind === 'boss' ? 'Boss fight' : 'Fight',
      el('p', {}, `Enemies: ${enc.enemies.join(', ')}`),
      el('p', { class: 'muted' }, `Battlefield ${enc.size}x${enc.size}`),
      button('Start fight', () => {
        const r = run.startCombat();
        if (r.ok) this.scene.start('combat');
        else message.textContent = r.error;
      }, { class: 'primary big' }),
      message);
  }
}
