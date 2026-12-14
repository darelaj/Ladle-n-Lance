import Phaser from 'phaser';
import { describeTrait } from '../data/traits';
import { chosenMastery, displayClassName, learnSkill, loadout, masteryHome, masteryPool, masterySlots, startSkills, unlockProgress } from '../core/classes';
import { balance } from '../data/balance';
import { CLASSES, SKILLS } from '../data/classes';
import { INJURIES } from '../data/injuries';
import { RELICS } from '../data/relics';
import { button, el, meter, mount, panel } from './dom';
import { playMusic, playSfx } from './audio';
import { classMap } from './classMap';
import { evolutionPanel, formSkillPanels } from './forms';
import { classTreeView, describe } from './tree';
import { infirmary, woundBadges } from './infirmary';
import { characterSheet, picture } from './sheet';
import { portraitUrl } from './sprites';
import { className, masteryLine } from './ui';
import { saveNow, session } from './session';

const TABS = ['Party', 'Gear', 'Class', 'Skills'] as const;
type Tab = (typeof TABS)[number];

export class CampScene extends Phaser.Scene {
  private selected = '';
  /** The class looked at on the Class tab. */
  private view = '';
  private tab: Tab = 'Party';
  private message = '';
  private root!: HTMLElement;

  constructor() {
    super('camp');
  }

  create() {
    playMusic('calm');
    this.root = mount(this, 'screen camp');
    this.selected = session.run.roster[0].id;
    this.view = session.run.roster[0].classId;
    this.message = '';
    this.tab = 'Party';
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
    const skillName = (id: string) => SKILLS[id]?.name ?? id;
    const { core, flex, passives } = loadout(ch);
    const isPassive = (id: string) => SKILLS[id].effect.kind === 'passive';
    const optional = ch.learned.filter((id) => !core.includes(id) && !startSkills(ch.classId).includes(id));
    const slotRow = (title: string, used: string[], slots: number, ids: string[]) => el('div', { class: 'row' },
      el('span', { class: 'text-sm font-bold' }, `${title} ${used.length}/${slots}:`),
      ...(ids.length
        ? ids.map((id) => button(skillName(id), act(() => err(run.toggleSkill(ch.id, id))), {
            class: used.includes(id) ? 'active' : '',
            title: `${describe(SKILLS[id].effect)} ${used.includes(id) ? 'Click to take it out.' : 'Click to equip it.'}`,
          }))
        : [el('span', { class: 'muted text-sm' }, 'none learned yet')]));
    const masteryRow = () => {
      const chosen = chosenMastery(ch);
      const slots = masterySlots(ch);
      // why a skill does nothing now, if it does not
      const idle = (id: string) => masteryHome(id) === ch.classId ? 'sleeps here' : chosen.indexOf(id) >= slots ? 'no slot' : '';
      const ids = masteryPool(ch);
      return el('div', { class: 'row' },
        el('span', { class: 'text-sm font-bold' }, `Mastery ${Math.min(chosen.length, slots)}/${slots}:`),
        ...ids.map((id) => {
          const used = chosen.includes(id);
          const why = idle(id);
          const note = why === 'sleeps here' ? `It works in any class but ${className(ch.classId)}. ` : why ? 'No free slot for it. ' : '';
          return button(why ? `${skillName(id)} (${why})` : skillName(id), act(() => err(run.toggleMastery(ch.id, id))), {
            class: `${used ? 'active' : ''}${why ? ' opacity-75' : ''}`.trim(),
            title: `${describe(SKILLS[id].effect)} ${note}${used ? 'Click to take it out.' : 'Click to equip it.'}`,
          });
        }),
        ids.length ? null : el('span', { class: 'muted text-sm' }, `reach Rank ${balance.mastery.activeRank} in a class to open its mastery skill`));
    };
    const active = run.activeIds.filter((i) => !run.fallen.has(i)).length;
    const learn = (id: string) => act(() => err(learnSkill(ch, id)))();
    const sheet = () => characterSheet(ch, run.bag(), {
      wear: (id) => act(() => err(run.takeGear(ch.id, id)))(),
      remove: (slot) => act(() => err(run.removeGear(ch.id, slot)))(),
    }, run.statOpts());
    const sick = infirmary(() => this.refresh());

    const partyTab = () => {
      const hurt = run.injuries[ch.id] ?? [];
      const rest = run.rested[ch.id];
      return [
        sheet()[0],
        panel('', 'Condition',
          el('p', {}, `Trait: ${describeTrait(ch.trait)}`),
          ...hurt.map((id) => el('p', { class: 'mt-1' }, el('strong', { class: 'text-ember' }, `${INJURIES[id].name}: `), INJURIES[id].desc)),
          run.fragile.has(ch.id) ? el('p', { class: 'mt-1' }, el('strong', { class: 'text-ember' }, 'Fragile: '), 'dies at 0 HP instead of being downed, for the rest of this run.') : null,
          rest ? el('p', { class: 'mt-1 muted' }, `Resting ${rest}/${balance.restFights}: won fights sat out in a row.`) : null,
          run.fallen.has(ch.id) ? el('p', { class: 'mt-1 text-tomato' }, 'Fallen.') : hurt.length ? null : el('p', { class: 'mt-1 muted' }, 'No injuries.')),
        sick ?? '',
      ];
    };

    const classTab = () => {
      const def = CLASSES[this.view];
      const mine = this.view === ch.classId;
      const prog = unlockProgress(ch, this.view);
      const map = classMap(ch, (id) => act(() => { this.view = id; })());
      map.querySelector(`[data-class="${this.view}"]`)?.classList.add('viewing');
      return [
        map,
        panel('text-sm', mine ? displayClassName(ch) : className(this.view),
          el('p', { class: 'text-brass-bright font-bold' }, def.role),
          el('p', { class: 'muted' }, `Weakness: ${def.weakness}. Tags: ${def.tags.map(className).join(', ')}.`),
          el('p', { class: 'muted' }, masteryLine(def)),
          !prog.unlocked
            ? el('div', { class: 'mt-2' },
                el('div', { class: 'row spread' },
                  el('span', { class: 'note font-bold' }, `Unlock: ${def.unlockHint}`),
                  el('span', { class: 'badge' }, `${prog.done}/${prog.need}`)),
                meter(prog.done, Math.max(1, prog.need), 'party'))
            : mine
              ? null
              : run.settingOut()
                ? el('p', { class: 'muted mt-2' }, 'Classes can be changed from the next camp on. What you start as is chosen on the title screen.')
                : button(`Switch to ${className(this.view)}`, act(() => err(run.changeClass(ch.id, this.view))), { class: 'mt-2' }),
          mine ? null : el('div', { class: 'badges' }, ...def.skills.map((s) => el('span', { class: 'badge', title: describe(s.effect) }, s.name))),
          ...evolutionPanel(ch, this.view, run.feats[ch.id] ?? [], {
            evolve: (id) => act(() => err(run.evolve(ch.id, id)))(),
            evolveOld: (r) => act(() => err(r))(),
          })),
      ];
    };

    const skillsTab = () => {
      const forms = formSkillPanels(ch, learn);
      return [
        panel('', `${displayClassName(ch)} skills: ${ch.classPoints} class ${ch.classPoints === 1 ? 'point' : 'points'}`,
          el('p', { class: 'text-sm muted' }, 'Start, Mid, 1 of 3 branches, Ultimate. Passives on the right.'),
          ...classTreeView(ch, ch.classId, learn)),
        el('div', { class: 'stack' },
          panel('', 'Loadout',
            el('div', { class: 'stack' },
              el('div', { class: 'row' },
                el('span', { class: 'text-sm font-bold' }, 'Always:'),
                ...core.map((id) => el('span', { class: 'badge', title: describe(SKILLS[id].effect) }, skillName(id)))),
              slotRow('Skills', flex, balance.slots.flex, optional.filter((id) => !isPassive(id))),
              slotRow('Passives', passives, balance.slots.passives, optional.filter(isPassive)),
              masteryRow())),
          forms.length ? panel('text-sm', 'Form skills', ...forms) : null),
      ];
    };

    const body = { Party: partyTab, Gear: sheet, Class: classTab, Skills: skillsTab }[this.tab]();
    // a rebuild of the same tab keeps each column where it was scrolled to
    const old = this.root.querySelector(`.camp-body.tab-${this.tab.toLowerCase()}`);
    const scrolls = old ? [...old.children].map((n) => n.scrollTop) : [];

    this.root.replaceChildren(
      el('div', { class: 'sheet camp-sheet' },
        el('header', { class: 'window hero-bar' },
          el('h1', {}, 'Camp'),
          el('div', { class: 'hero-meta flex-1' },
            el('span', { class: 'pill area' }, `Area ${run.area + 1} / ${run.totalAreas}`),
            el('span', { class: 'pill' }, `Active party: ${active} of 4`),
            el('span', { class: 'pill coins' }, `${run.coins} coins`),
            ...run.relics.map((id) => el('span', { class: 'pill points', title: RELICS[id]?.desc }, RELICS[id]?.name ?? id)),
            this.message ? el('span', { class: 'error' }, this.message) : null),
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
        el('div', { class: 'camp-nav' },
          el('div', { class: 'crew' },
            ...run.roster.map((c) => {
              const inParty = run.activeIds.includes(c.id);
              const toggle = () => err(run.setActiveParty(inParty ? run.activeIds.filter((id) => id !== c.id) : [...run.activeIds, c.id]));
              const face = el('button', { class: `portrait${c.id === this.selected ? ' active' : ''}`, onClick: act(() => { this.selected = c.id; this.view = c.classId; }) },
                picture(portraitUrl(c.sprite ?? c.id), 'face', ''), el('span', {}, c.name));
              return el('div', { class: run.fallen.has(c.id) ? 'member fallen' : 'member' },
                face,
                button(run.fallen.has(c.id) ? 'Fallen' : inParty ? 'In party' : 'Benched', act(toggle), { class: inParty ? 'active' : '', title: inParty ? 'Remove from party' : 'Add to party' }),
                el('div', { class: 'badges' }, ...woundBadges(run.injuries[c.id] ?? [], run.fragile.has(c.id), run.rested[c.id])));
            })),
          el('nav', { class: 'tabs' },
            ...TABS.map((t) => button(t === 'Party' && sick ? 'Party (!)' : t, () => {
              playSfx('click');
              this.tab = t;
              this.message = '';
              this.refresh();
            }, { class: t === this.tab ? 'active' : '' })))),
        el('div', { class: `camp-body tab-${this.tab.toLowerCase()}` }, ...body),
      ),
    );
    [...this.root.querySelector('.camp-body')!.children].forEach((n, i) => { n.scrollTop = scrolls[i] ?? 0; });
  }
}
