import Phaser from 'phaser';
import { describeTrait } from '../data/traits';
import { chosenMastery, learnSkill, loadout, masteryHome, masteryPool, masterySlots, skillState, startSkills } from '../core/classes';
import { balance } from '../data/balance';
import { CLASSES, SKILLS } from '../data/classes';
import { INJURIES } from '../data/injuries';
import { RELICS } from '../data/relics';
import { button, el, mount, panel } from './dom';
import { playMusic, playSfx } from './audio';
import { groupedClasses, stepClassId } from './classCompare';
import { classScreen } from './classMap';
import { formSkillPanels } from './forms';
import { iconImg } from './icons';
import { stepSkillId } from './skillPreview';
import { describe, skillScreen } from './tree';
import { infirmary, woundBadges } from './infirmary';
import { characterSheet, picture } from './sheet';
import { portraitUrl } from './sprites';
import { className } from './ui';
import { saveNow, session } from './session';

const TABS = ['Party', 'Gear', 'Class', 'Skills'] as const;
type Tab = (typeof TABS)[number];

export class CampScene extends Phaser.Scene {
  private selected = '';
  /** The class looked at on the Class tab. */
  private view = '';
  private tab: Tab = 'Party';
  private skillView = '';
  private stopPreview = () => {};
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
    this.skillView = '';
    this.stopPreview = () => {};
    this.message = '';
    this.tab = 'Party';

    const onKey = (e: KeyboardEvent) => {
      const ch = session.run.roster.find((c) => c.id === this.selected);
      if (!ch) return;
      if (this.tab === 'Class' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        playSfx('click');
        this.view = stepClassId(groupedClasses(ch).orderedIds, this.view, e.key === 'ArrowDown' ? 1 : -1);
        this.message = '';
        this.refresh();
      } else if (this.tab === 'Skills' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        playSfx('click');
        const ids = CLASSES[ch.classId].skills.map((s) => s.id);
        this.skillView = stepSkillId(ids, this.skillView, e.key === 'ArrowRight' ? 1 : -1);
        this.message = '';
        this.refresh();
      }
    };
    window.addEventListener('keydown', onKey);
    this.events.once('shutdown', () => {
      window.removeEventListener('keydown', onKey);
      this.stopPreview();
      this.stopPreview = () => {};
    });

    this.refresh();
  }

  private refresh() {
    this.stopPreview();
    this.stopPreview = () => {};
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
    const skillBtn = (id: string, label: string, used: boolean, extraCls: string, title: string, onClick: () => void) =>
      el('button', { class: `btn with-ico ${used ? 'active ' : ''}${extraCls}`.trim(), title, onClick }, iconImg(id, 20), label);
    const slotRow = (title: string, used: string[], slots: number, ids: string[]) => el('div', { class: 'row' },
      el('span', { class: 'text-sm font-bold' }, `${title} ${used.length}/${slots}:`),
      ...(ids.length
        ? ids.map((id) => skillBtn(id, skillName(id), used.includes(id), '', `${describe(SKILLS[id].effect)} ${used.includes(id) ? 'Click to take it out.' : 'Click to equip it.'}`, act(() => err(run.toggleSkill(ch.id, id)))))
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
          return skillBtn(id, why ? `${skillName(id)} (${why})` : skillName(id), used, why ? 'opacity-75' : '', `${describe(SKILLS[id].effect)} ${note}${used ? 'Click to take it out.' : 'Click to equip it.'}`, act(() => err(run.toggleMastery(ch.id, id))));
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
      const { orderedIds } = groupedClasses(ch);
      if (!orderedIds.includes(this.view)) this.view = ch.classId;
      return classScreen(ch, this.view, {
        settingOut: run.settingOut(),
        feats: run.feats[ch.id] ?? [],
        onPick: (id) => act(() => { this.view = id; })(),
        onSwitch: (id) => act(() => err(run.changeClass(ch.id, id)))(),
        onEvolve: (id) => act(() => err(run.evolve(ch.id, id)))(),
        onEvolveOld: (r) => act(() => err(r))(),
      });
    };

    const skillsTab = () => {
      const skills = CLASSES[ch.classId].skills;
      if (!skills.some((s) => s.id === this.skillView)) {
        this.skillView = skills.find((s) => skillState(ch, s.id) === 'ready')?.id ?? skills.find((s) => !s.start)?.id ?? skills[0].id;
      }
      const emptySlots = (used: string[], max: number) =>
        Array.from({ length: Math.max(0, max - used.length) }, () => el('span', { class: 'sk-slot', title: 'Empty slot' }));
      const loadoutPanel = panel('', 'Loadout',
        el('div', { class: 'stack' },
          el('div', { class: 'row' },
            el('span', { class: 'text-sm font-bold' }, 'Always:'),
            ...core.map((id) => el('span', { class: 'badge with-ico', title: describe(SKILLS[id].effect) }, iconImg(id, 20), skillName(id)))),
          el('div', { class: 'sk-slots' },
            slotRow('Skills', flex, balance.slots.flex, optional.filter((id) => !isPassive(id))),
            el('div', { class: 'row' }, ...emptySlots(flex, balance.slots.flex))),
          el('div', { class: 'sk-slots' },
            slotRow('Passives', passives, balance.slots.passives, optional.filter(isPassive)),
            el('div', { class: 'row' }, ...emptySlots(passives, balance.slots.passives))),
          masteryRow()));
      const forms = formSkillPanels(ch, learn);
      const formPanels = forms.length ? [panel('text-sm', 'Form skills', ...forms)] : [];
      const { panels, cleanup } = skillScreen(ch, this.skillView, {
        onSelect: (id) => {
          playSfx('click');
          this.skillView = id;
          this.message = '';
          this.refresh();
        },
        onLearn: learn,
        loadoutPanel,
        formPanels,
      });
      this.stopPreview = cleanup;
      return panels;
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
