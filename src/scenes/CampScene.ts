import Phaser from 'phaser';
import { learnSkill } from '../core/classes';
import { CLASSES, SKILLS } from '../data/classes';
import { GEAR } from '../data/gear';
import { button, el, mount, panel } from './dom';
import { attrLine, className } from './ui';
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
    const gear = (run.current().gear ?? []).filter((g) => !run.claimed.has(g));
    const others = ch.discovered.filter((d) => d !== ch.classId);
    const active = run.activeIds.filter((i) => !run.fallen.has(i)).length;

    this.root.replaceChildren(
      el('div', { class: 'sheet' },
        el('header', {}, el('h1', {}, 'Camp'), el('p', { class: 'muted' }, `Active party: ${active} of 4`)),
        el('div', { class: 'cols' },
          panel('', 'Crew',
            el('div', { class: 'stack' },
              ...run.roster.map((c) => {
                const inParty = run.activeIds.includes(c.id);
                const toggle = () => err(run.setActiveParty(inParty ? run.activeIds.filter((id) => id !== c.id) : [...run.activeIds, c.id]));
                return el('div', { class: 'party-row' },
                  button(inParty ? '✓' : ' ', act(toggle), { title: inParty ? 'Remove from party' : 'Add to party' }),
                  button(`${c.name}, ${className(c.classId)}${run.fallen.has(c.id) ? ' (fallen)' : ''}`, act(() => { this.selected = c.id; }), { class: c.id === this.selected ? 'active' : '' }));
              }))),
          panel('', `${ch.name}, ${className(def.id)}`,
            el('p', {}, `Trait: ${ch.trait}`),
            el('p', { class: 'muted' }, attrLine(ch.attrs)),
            el('p', {}, `Weakness: ${def.weakness}`),
            el('p', {}, `Skills: ${ch.learned.map(skillName).join(', ')}${ch.inherited ? ` (+ inherited ${skillName(ch.inherited)})` : ''}`),
            el('p', {}, `Gear: ${Object.values(ch.gear).map((g) => GEAR[g!]?.name ?? g).join(', ') || 'none'}`),
            others.length ? button(`Switch to ${className(others[0])}`, act(() => err(run.changeClass(ch.id, others[0])))) : null),
          panel('', `Class points: ${ch.classPoints}`,
            el('div', { class: 'stack' },
              ...learnable.map((s) => button(`Learn ${s.name}${s.ultimate ? ' (ultimate)' : ''}`, act(() => err(learnSkill(ch, s.id))))))),
          gear.length
            ? panel('', 'Gear on offer', el('div', { class: 'stack' }, ...gear.map((g) => button(`Equip ${GEAR[g].name}`, act(() => err(run.takeGear(ch.id, g)))))))
            : null,
        ),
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
