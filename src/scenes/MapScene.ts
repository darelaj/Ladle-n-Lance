import Phaser from 'phaser';
import { describeTrait } from '../data/traits';
import { newCharacter } from '../core/character';
import type { Result } from '../core/types';
import { balance } from '../data/balance';
import { ENCOUNTERS } from '../data/encounters';
import { GEAR } from '../data/gear';
import { RECRUITS } from '../data/recruits';
import { THEMES } from '../data/themes';
import { button, el, mount, panel } from './dom';
import { describeGear } from './sheet';
import { describeNode, NODE_LABEL, runMapView } from './tree';
import { attrLine, className } from './ui';
import { saveNow, session } from './session';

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
        el('header', {}, el('h1', {}, THEMES[run.theme].name), el('p', { class: 'coins' }, `${run.coins} coins`)),
        ...runMapView(run, (i) => this.choose(i)),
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

  private choose(index: number) {
    session.run.choose(index);
    this.scene.restart();
  }

  private shop(): HTMLElement {
    const run = session.run;
    const message = el('p', { class: 'error' });
    const buy = (deal: () => Result) => () => {
      const r = deal();
      if (r.ok) this.scene.restart();
      else message.textContent = r.error;
    };
    const { gear, lesson, revive } = balance.shop;
    return panel('wide', 'Shop',
      el('p', { class: 'muted' }, `You have ${run.coins} coins. Gear goes into the bag; put it on at camp.`),
      el('div', { class: 'stack' },
        ...run.stock.map((id) => button(`${GEAR[id].name}: ${gear} coins`, buy(() => run.buyGear(id)), { title: describeGear(id) })),
        ...run.roster.map((c) => run.fallen.has(c.id)
          ? button(`Patch up ${c.name}: ${revive} coins`, buy(() => run.revive(c.id)))
          : button(`Lesson for ${c.name} (+1 class point): ${lesson} coins`, buy(() => run.buyLesson(c.id))))),
      message,
      button('Leave shop', () => { run.leaveShop(); this.scene.restart(); }, { class: 'primary' }));
  }

  /** What the player can do at the current node. */
  private nextStep(): HTMLElement {
    const run = session.run;
    const status = run.status();
    if (status !== 'ongoing') {
      return panel('', status === 'won' ? 'Run over: victory!' : 'Run over: defeat',
        button('To title', () => this.scene.start('title'), { class: 'primary' }));
    }
    if (run.options().length) {
      return panel('', 'Choose your way',
        el('div', { class: 'stack' }, ...run.options().map((i) => button(describeNode(run.nodes[i]), () => this.choose(i)))));
    }
    const node = run.current();
    if (node.kind === 'shop') return this.shop();
    if (node.kind === 'treasure') {
      return panel('', NODE_LABEL.treasure,
        el('p', {}, 'A chest nobody is watching.'),
        button('Open it', () => {
          const loot = run.openTreasure()!;
          session.notes.push(`The chest held ${loot.coins} coins${loot.gear ? ` and a ${GEAR[loot.gear].name}` : ''}.`);
          this.scene.restart();
        }, { class: 'primary big' }));
    }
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
        el('p', {}, `Trait: ${describeTrait(next.trait)}`),
        el('p', { class: 'muted' }, attrLine(a)),
        el('div', { class: 'row' }, button('Accept', answer(true), { class: 'primary' }), button('Decline', answer(false))));
    }
    const enc = ENCOUNTERS[node.encounter!];
    const message = el('p', { class: 'error' });
    return panel('', node.kind === 'boss' ? 'Boss fight' : 'Fight',
      el('p', {}, `Enemies: ${enc.enemies.join(', ')}`),
      el('p', { class: 'coins' }, `Reward: ${balance.coins[node.encounter!]} coins`),
      el('p', { class: 'muted' }, `Battlefield ${enc.size}x${enc.size}`),
      button('Start fight', () => {
        const r = run.startCombat();
        if (r.ok) this.scene.start('combat');
        else message.textContent = r.error;
      }, { class: 'primary big' }),
      message);
  }
}
