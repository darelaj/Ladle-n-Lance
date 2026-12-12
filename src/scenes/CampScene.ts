import Phaser from 'phaser';
import { describeTrait } from '../data/traits';
import { canEvolve, displayClassName, evolveClass, inheritSkill, learnSkill, loadout, unlockProgress } from '../core/classes';
import { balance } from '../data/balance';
import { CLASSES, SKILLS } from '../data/classes';
import { RELICS } from '../data/relics';
import { button, el, meter, mount, panel } from './dom';
import { playMusic, playSfx } from './audio';
import { classTreeView, describe } from './tree';
import { infirmary, woundBadges } from './infirmary';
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
    const viewDef = CLASSES[this.view] ?? CLASSES[ch.classId];
    const viewUnlocked = ch.discovered.includes(this.view);
    const prog = unlockProgress(ch, this.view);
    const skillName = (id: string) => SKILLS[id]?.name ?? id;
    const { core, flex, passives } = loadout(ch);
    const isPassive = (id: string) => SKILLS[id].effect.kind === 'passive';
    const optional = ch.learned.filter((id) => !core.includes(id));
    const slotRow = (title: string, used: string[], slots: number, ids: string[]) => el('div', { class: 'row' },
      el('span', { class: 'text-xs font-bold' }, `${title} ${used.length}/${slots}:`),
      ...(ids.length
        ? ids.map((id) => button(skillName(id), act(() => err(run.toggleSkill(ch.id, id))), {
            class: used.includes(id) ? 'active' : '',
            title: `${describe(SKILLS[id].effect)} ${used.includes(id) ? 'Click to take it out.' : 'Click to equip it.'}`,
          }))
        : [el('span', { class: 'muted text-xs' }, 'none learned yet')]));
    const inheritable = !ch.inherited
      ? ch.learned.filter((id) => !SKILLS[id]?.ultimate && (ch.skillUses[id] ?? 0) >= balance.inheritUses)
      : [];
    const active = run.activeIds.filter((i) => !run.fallen.has(i)).length;

    this.root.replaceChildren(
      el('div', { class: 'sheet' },
        el('header', { class: 'window hero-bar' },
          el('div', { class: 'hero-title' },
            el('h1', {}, 'Camp'),
            el('div', { class: 'hero-meta' },
              el('span', { class: 'pill area' }, `Area ${run.area + 1} / ${run.totalAreas}`),
              el('span', { class: 'pill' }, `Active party: ${active} of 4`),
              el('span', { class: 'pill coins' }, `${run.coins} coins`),
              ...run.relics.map((id) => el('span', { class: 'pill points', title: RELICS[id]?.desc }, RELICS[id]?.name ?? id)))),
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
              button(run.fallen.has(c.id) ? 'Fallen' : inParty ? 'In party' : 'Benched', act(toggle), { class: inParty ? 'active' : '', title: inParty ? 'Remove from party' : 'Add to party' }),
              ...woundBadges(run.injuries[c.id] ?? [], run.fragile.has(c.id), run.rested[c.id]));
          })),
        this.message ? el('p', { class: 'error' }, this.message) : null,
        infirmary(() => this.refresh()),
        el('div', { class: 'camp-grid' },
          el('div', { class: 'stack' },
            ...characterSheet(ch, run.bag(), {
              wear: (id) => act(() => err(run.takeGear(ch.id, id)))(),
              remove: (slot) => act(() => err(run.removeGear(ch.id, slot)))(),
            }, run.statOpts())),
          panel('', `Skill tree — ${ch.classPoints} class ${ch.classPoints === 1 ? 'point' : 'points'}`,
            el('div', { class: 'row' },
              ...Object.keys(CLASSES)
                .filter((id) => !CLASSES[id].innateFor || ch.discovered.includes(id) || CLASSES[id].innateFor!.includes(ch.sprite ?? ch.id))
                .map((id) => {
                  const p = unlockProgress(ch, id);
                  const title = id === ch.classId ? displayClassName(ch) : className(id);
                  const label = p.unlocked
                    ? `${title}${id === ch.classId ? ' (now)' : ''}`
                    : `Locked: ${className(id)} (${p.done}/${p.need})`;
                  return button(label, act(() => { this.view = id; }), {
                    class: id === this.view ? 'active' : p.unlocked ? '' : 'opacity-75',
                    title: p.unlocked ? CLASSES[id].role : `Unlock: ${CLASSES[id].unlockHint} (${p.done}/${p.need})`,
                  });
                })),
            el('div', { class: 'mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm' },
              el('span', { class: 'text-brass-bright font-bold' }, viewDef.role),
              el('span', { class: 'muted' }, `Weakness: ${viewDef.weakness}`)),
            !viewUnlocked
              ? el('div', { class: 'rounded border border-brass-dark bg-[#1a130f] px-3 py-2 mt-2' },
                  el('div', { class: 'row spread text-sm' },
                    el('span', { class: 'note font-bold' }, `Unlock: ${viewDef.unlockHint}`),
                    el('span', { class: 'badge' }, `${prog.done}/${prog.need}`)),
                  meter(prog.done, Math.max(1, prog.need), 'party'))
              : this.view === ch.classId
                ? el('div', { class: 'stack mt-1.5' },
                    el('p', { class: 'muted text-sm' }, `Trait: ${describeTrait(ch.trait)}`),
                    el('div', { class: 'rounded border border-brass-dark/80 bg-[#1a130f] px-3 py-2 stack gap-1.5' },
                      el('span', { class: 'text-brass-bright font-bold text-sm' }, 'Loadout'),
                      el('div', { class: 'row' },
                        el('span', { class: 'text-xs font-bold' }, 'Always:'),
                        ...core.map((id) => el('span', { class: 'badge', title: describe(SKILLS[id].effect) }, skillName(id))),
                        el('span', { class: 'text-xs font-bold' }, 'Inherited:'),
                        ch.inherited ? el('span', { class: 'badge', title: describe(SKILLS[ch.inherited].effect) }, skillName(ch.inherited)) : el('span', { class: 'muted text-xs' }, 'empty')),
                      slotRow('Skills', flex, balance.slots.flex, optional.filter((id) => !isPassive(id))),
                      slotRow('Passives', passives, balance.slots.passives, optional.filter(isPassive))),
                    inheritable.length
                      ? el('div', { class: 'row' },
                          el('span', { class: 'text-xs text-herb font-bold' }, 'Ready to inherit:'),
                          ...inheritable.map((id) => button(`Inherit ${skillName(id)}`, act(() => err(inheritSkill(ch, id))), { title: 'Carry this skill into any other class' })))
                      : null)
                : button(`Switch to ${className(this.view)} (resets skills and points)`, act(() => err(run.changeClass(ch.id, this.view)))),
            el('div', { class: 'rounded border border-brass-dark/80 bg-[#1a130f] px-3 py-2 mt-2 text-sm' },
              el('div', { class: 'row spread' },
                el('span', { class: 'text-brass-bright font-bold' }, `Evolution: ${viewDef.evolution.name}`),
                this.view === ch.classId && ch.evolvedClass === ch.classId
                  ? el('span', { class: 'badge poison' }, 'Evolved')
                  : el('span', { class: 'badge' }, `${balance.evolveCost} pts`)),
              el('p', { class: 'text-xs muted mt-0.5' }, `Grants skill ${viewDef.evolution.skill.name} · ${Object.entries(viewDef.evolution.mods).map(([k, v]) => `${k === 'maxHp' ? 'HP' : k === 'shove' ? 'Push' : k[0].toUpperCase() + k.slice(1)} +${v}`).join(', ')}`),
              this.view === ch.classId && ch.evolvedClass !== ch.classId
                ? canEvolve(ch).ok
                  ? button(`Evolve into ${viewDef.evolution.name} (${balance.evolveCost} pts)`, act(() => err(evolveClass(ch))), { class: 'primary mt-1.5' })
                  : el('p', { class: 'text-xs muted mt-1' }, `Requirement: Learn Ultimate + ${balance.evolveCost} class points.`)
                : null),
            el('p', { class: 'text-xs muted mt-2' }, 'Start -> Mid -> Pick 1 of 3 branches -> Ultimate · Right side: Passives'),
            ...classTreeView(ch, this.view, (id) => act(() => err(learnSkill(ch, id)))())),
        ),
      ),
    );
  }
}
