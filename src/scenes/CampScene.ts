import Phaser from 'phaser';
import { describeTrait } from '../data/traits';
import { learnSkill } from '../core/classes';
import { CLASSES, SKILLS } from '../data/classes';
import { button, el, mount, panel } from './dom';
import { playMusic, playSfx } from './audio';
import { classTreeView } from './tree';
import { characterSheet, picture } from './sheet';
import { portraitUrl } from './sprites';
import { className } from './ui';
import { saveNow, session } from './session';

export class CampScene extends Phaser.Scene {
  private selected = '';
  /** The class whose tree is shown. */
  private view = '';
  private message = '';
  private root!: HTMLElement;

  constructor() {
    super('camp');
  }

  create() {
    playMusic('calm');
    this.root = mount(this, 'screen');
    this.selected = session.run.roster[0].id;
    this.view = session.run.roster[0].classId;
    this.message = '';
    this.refresh();
  }

  private refresh() {
    const run = session.run;
    const act = (fn: () => string | void) => () => {
      playSfx('click');
      this.message = fn() ?? '';
      saveNow();
      this.refresh();
    };
    const err = (r: { ok: boolean } & { error?: string }) => (r.ok ? '' : (r.error ?? ''));
    const ch = run.roster.find((c) => c.id === this.selected)!;
    const def = CLASSES[ch.classId];
    const skillName = (id: string) => SKILLS[id]?.name ?? id;
    const active = run.activeIds.filter((i) => !run.fallen.has(i)).length;

    this.root.replaceChildren(
      el('div', { class: 'sheet' },
        el('header', { class: 'window hero-bar' },
          el('div', { class: 'hero-title' },
            el('h1', {}, 'Camp'),
            el('div', { class: 'hero-meta' },
              el('span', { class: 'pill area' }, `Area ${run.area + 1} / ${run.totalAreas}`),
              el('span', { class: 'pill' }, `Active party: ${active} of 4`),
              el('span', { class: 'pill coins' }, `${run.coins} coins`))),
          button('Continue', () => {
            const r = run.leaveCamp();
            if (r.ok) {
              saveNow();
              this.scene.start('map');
            } else {
              this.message = r.error;
              this.refresh();
            }
          }, { class: 'primary big' })),
        el('div', { class: 'crew' },
          ...run.roster.map((c) => {
            const inParty = run.activeIds.includes(c.id);
            const toggle = () => err(run.setActiveParty(inParty ? run.activeIds.filter((id) => id !== c.id) : [...run.activeIds, c.id]));
            const face = el('button', { class: `portrait${c.id === this.selected ? ' active' : ''}`, onClick: act(() => { this.selected = c.id; this.view = c.classId; }) },
              picture(portraitUrl(c.sprite ?? c.id), 'face', ''), el('span', {}, c.name));
            return el('div', { class: run.fallen.has(c.id) ? 'member fallen' : 'member' },
              face,
              button(run.fallen.has(c.id) ? 'Fallen' : inParty ? 'In party' : 'Benched', act(toggle), { class: inParty ? 'active' : '', title: inParty ? 'Remove from party' : 'Add to party' }));
          })),
        this.message ? el('p', { class: 'error' }, this.message) : null,
        el('div', { class: 'camp-grid' },
          el('div', { class: 'stack' },
            ...characterSheet(ch, run.bag(), {
              wear: (id) => act(() => err(run.takeGear(ch.id, id)))(),
              remove: (slot) => act(() => err(run.removeGear(ch.id, slot)))(),
            })),
          panel('', `Skill tree — ${ch.classPoints} class ${ch.classPoints === 1 ? 'point' : 'points'}`,
            el('div', { class: 'row' },
              ...ch.discovered.map((id) => button(`${className(id)}${id === ch.classId ? ' (now)' : ''}`, act(() => { this.view = id; }), { class: id === this.view ? 'active' : '' }))),
            this.view === ch.classId
              ? el('p', { class: 'muted text-sm mt-2' }, `Weakness: ${def.weakness}. Trait: ${describeTrait(ch.trait)}${ch.inherited ? `. Inherited: ${skillName(ch.inherited)}` : ''}`)
              : button(`Switch to ${className(this.view)} (resets skills and points)`, act(() => err(run.changeClass(ch.id, this.view)))),
            ...classTreeView(ch, this.view, (id) => act(() => err(learnSkill(ch, id)))())),
        ),
      ),
    );
  }
}
