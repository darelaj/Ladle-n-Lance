import Phaser from 'phaser';
import { learnSkill } from '../core/classes';
import { CLASSES, SKILLS } from '../data/classes';
import { button, el, mount, panel } from './dom';
import { characterSheet, picture } from './sheet';
import { portraitUrl } from './sprites';
import { className } from './ui';
import { session } from './session';

export class CampScene extends Phaser.Scene {
  private selected = '';
  private message = '';
  private root!: HTMLElement;

  constructor() {
    super('camp');
  }

  create() {
    this.root = mount(this, 'screen');
    this.selected = session.run.roster[0].id;
    this.message = '';
    this.refresh();
  }

  private refresh() {
    const run = session.run;
    const act = (fn: () => string | void) => () => {
      this.message = fn() ?? '';
      this.refresh();
    };
    const err = (r: { ok: boolean } & { error?: string }) => (r.ok ? '' : (r.error ?? ''));
    const ch = run.roster.find((c) => c.id === this.selected)!;
    const def = CLASSES[ch.classId];
    const skillName = (id: string) => SKILLS[id]?.name ?? id;
    const learnable = def.skills.filter((s) => !ch.learned.includes(s.id));
    const others = ch.discovered.filter((d) => d !== ch.classId);
    const active = run.activeIds.filter((i) => !run.fallen.has(i)).length;

    this.root.replaceChildren(
      el('div', { class: 'sheet' },
        el('header', {}, el('h1', {}, 'Camp'), el('p', { class: 'muted' }, `Active party: ${active} of 4`)),
        el('div', { class: 'crew' },
          ...run.roster.map((c) => {
            const inParty = run.activeIds.includes(c.id);
            const toggle = () => err(run.setActiveParty(inParty ? run.activeIds.filter((id) => id !== c.id) : [...run.activeIds, c.id]));
            const face = el('button', { class: `portrait${c.id === this.selected ? ' active' : ''}`, onClick: act(() => { this.selected = c.id; }) },
              picture(portraitUrl(c.id), 'face', ''), el('span', {}, c.name));
            return el('div', { class: run.fallen.has(c.id) ? 'member fallen' : 'member' },
              face,
              button(run.fallen.has(c.id) ? 'Fallen' : inParty ? 'In party' : 'Benched', act(toggle), { class: inParty ? 'active' : '', title: inParty ? 'Remove from party' : 'Add to party' }));
          })),
        el('div', { class: 'cols' },
          ...characterSheet(ch, run.bag(), {
            wear: (id) => act(() => err(run.takeGear(ch.id, id)))(),
            remove: (slot) => act(() => err(run.removeGear(ch.id, slot)))(),
          })),
        el('div', { class: 'cols' },
          panel('', `Skills of ${ch.name}`,
            el('p', {}, ch.learned.map(skillName).join(', ') + (ch.inherited ? ` (+ inherited ${skillName(ch.inherited)})` : '')),
            el('p', { class: 'muted' }, `Trait: ${ch.trait}`),
            el('p', { class: 'muted' }, `Weakness: ${def.weakness}`),
            others.length ? button(`Switch to ${className(others[0])}`, act(() => err(run.changeClass(ch.id, others[0])))) : null),
          panel('', `Class points: ${ch.classPoints}`,
            el('div', { class: 'stack' },
              ...learnable.map((s) => button(`Learn ${s.name}${s.ultimate ? ' (ultimate)' : ''}`, act(() => err(learnSkill(ch, s.id)))))))),
        el('p', { class: 'error' }, this.message),
        el('div', { class: 'row spread' },
          el('span', {}),
          button('Continue', () => {
            const r = run.leaveCamp();
            if (r.ok) this.scene.start('map');
            else { this.message = r.error; this.refresh(); }
          }, { class: 'primary big' })),
      ),
    );
  }
}
