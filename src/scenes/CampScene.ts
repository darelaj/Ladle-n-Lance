import Phaser from 'phaser';
import { describeTrait } from '../data/traits';
import { displayClassName, chosenMastery, learnSkill, loadout, masteryHome, masteryPool, masterySlots, skillState, startSkills } from '../core/classes';
import { levelOf } from '../core/progress';
import type { Character } from '../core/character';
import { balance } from '../data/balance';
import { CLASSES, SKILLS } from '../data/classes';
import { GEAR } from '../data/gear';
import { INJURIES } from '../data/injuries';
import { RELICS } from '../data/relics';
import { button, el, mount, panel } from './dom';
import type { Child } from './dom';
import { playMusic, playSfx } from './audio';
import { bookPages, crewStrip, stamp } from './book';
import { groupedClasses, stepClassId } from './classCompare';
import { classScreen } from './classMap';
import { formSkillPanels } from './forms';
import { iconImg } from './icons';
import { stepSkillId } from './skillPreview';
import { CLASS_COLOR, describe, skillScreen } from './tree';
import { infirmary, woundBadges } from './infirmary';
import { characterSheet, gearIconUrl, gearModsText, picture } from './sheet';
import { portraitUrl } from './sprites';
import { className } from './ui';
import { cookPanel } from './cookPanel';
import type { CookState } from './cookPanel';
import { saveNow, session } from './session';

const TABS = ['Party', 'Gear', 'Cook', 'Class', 'Skills'] as const;
type Tab = (typeof TABS)[number];
/** Tabs drawn as the recipe book (book.css). Other tabs keep the old look until their task moves them. */
const BOOK_TABS: readonly Tab[] = ['Cook', 'Party', 'Gear'];

export class CampScene extends Phaser.Scene {
  private selected = '';
  /** The class looked at on the Class tab. */
  private view = '';
  private tab: Tab = 'Party';
  private skillView = '';
  private stopPreview = () => {};
  private message = '';
  /** Who cooks, which pantry slots are in the pot, and the book's page, for this visit only. */
  private cookState: CookState = { cook: '', picks: [], view: 'dish', look: '' };
  private root!: HTMLElement;

  constructor() {
    super('camp');
  }

  create(data?: { tab?: Tab }) {
    playMusic('calm');
    this.root = mount(this, 'screen camp');
    this.selected = session.run.roster[0].id;
    this.view = session.run.roster[0].classId;
    this.skillView = '';
    this.stopPreview = () => {};
    this.message = '';
    this.cookState = { cook: '', picks: [], view: 'dish', look: '' };
    this.tab = data?.tab ?? 'Party';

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

    // Party: the crew on the left page, the chosen person's sheet on the right
    const partyTab = (): HTMLElement => {
      const hurt = run.injuries[ch.id] ?? [];
      const rest = run.rested[ch.id];
      const isFallen = run.fallen.has(ch.id);
      const inParty = run.activeIds.includes(ch.id);
      const togglePartyOf = (c: Character) => err(run.setActiveParty(run.activeIds.includes(c.id) ? run.activeIds.filter((id) => id !== c.id) : [...run.activeIds, c.id]));

      const card = (c: Character) => {
        const down = run.fallen.has(c.id);
        const inP = run.activeIds.includes(c.id);
        const wounds = woundBadges(run.injuries[c.id] ?? [], run.fragile.has(c.id), run.rested[c.id]);
        const node = el('div', { class: `book-card${c.id === this.selected ? ' on' : ''}${down ? ' fallen' : ''}` },
          el('button', { class: 'book-card-pick', onClick: act(() => { this.selected = c.id; this.view = c.classId; }) },
            picture(portraitUrl(c.sprite ?? c.id), 'book-card-face', c.name),
            el('span', { class: 'book-card-meta' },
              el('strong', {}, c.name, !down && c.classPoints > 0 ? el('span', { class: 'st-cp' }, `${c.classPoints} CP`) : null),
              el('small', {}, `Lv ${levelOf(c)} · ${displayClassName(c)}`),
              wounds.length ? el('span', { class: 'badges' }, ...wounds) : null)),
          button(down ? 'Fallen' : inP ? 'In' : 'Out', act(() => togglePartyOf(c)), {
            class: `book-toggle ${down ? 'danger' : inP ? 'in' : 'out'}`,
            disabled: down,
            title: down ? 'Fallen' : inP ? 'Remove from active party' : 'Add to active party',
          }));
        node.style.setProperty('--c', CLASS_COLOR[c.classId] ?? '#e3a845');
        return node;
      };

      const gearRows = (['tool', 'clothes', 'charm'] as const).map((slot) => {
        const id = ch.gear[slot];
        if (!id) {
          return el('div', { class: 'pg-row empty-row' },
            el('span', { class: 'pg-slot' }, slot),
            el('span', { class: 'muted text-sm' }, 'Empty slot'));
        }
        const url = gearIconUrl(id);
        return el('div', { class: 'pg-row' },
          el('div', { class: 'pg-ico' }, url ? picture(url, 'pg-px', GEAR[id].name) : null),
          el('div', { class: 'pg-info' },
            el('strong', {}, GEAR[id].name),
            el('span', { class: 'pg-mods' }, gearModsText(id, run.gearLevels[id] ?? 0))),
          el('span', { class: 'pg-slot' }, slot));
      });

      const [stats] = sheet();
      const right = [
        el('div', { class: 'book-cols' },
          stats,
          el('div', { class: 'book-stack' },
            el('section', { class: 'book-sec cond-panel' },
              el('h2', {}, 'Condition', el('small', {}, isFallen ? 'Fallen' : hurt.length ? `${hurt.length} Injury` : 'Healthy')),
              el('div', { class: 'cond-trait' },
                el('strong', { class: 'cond-k' }, 'Trait'),
                el('span', { class: 'cond-v' }, describeTrait(ch.trait))),
              ...hurt.map((id) => el('p', { class: 'cond-alert' }, el('strong', {}, `${INJURIES[id].name}: `), INJURIES[id].desc)),
              run.fragile.has(ch.id) ? el('p', { class: 'cond-alert' }, el('strong', {}, 'Fragile: '), 'dies at 0 HP instead of being downed, for the rest of this run.') : null,
              rest ? el('p', { class: 'cond-note' }, `Resting ${rest}/${balance.restFights}: won fights sat out in a row.`) : null,
              isFallen ? el('p', { class: 'cond-alert' }, 'Fallen — revive with Smelling Salts in the Infirmary.') : !hurt.length ? el('p', { class: 'cond-ok' }, 'No injuries. Ready for battle.') : null),
            el('section', { class: 'book-sec pg-panel' },
              el('h2', {}, 'Equipped Gear'),
              el('div', { class: 'pg-list' }, ...gearRows)))),
        el('div', { class: 'book-foot' },
          isFallen
            ? stamp('Fallen', () => {}, { disabled: true })
            : inParty
              ? button('In Active Party', act(() => togglePartyOf(ch)), { class: 'active' })
              : stamp('Add to Party', act(() => togglePartyOf(ch))),
          button('Manage Gear →', () => { playSfx('click'); this.tab = 'Gear'; this.refresh(); })),
      ];

      const left: Child[] = [
        el('h2', {}, 'Party', el('small', {}, `${active} / 4 active`)),
        el('div', { class: 'book-list' }, ...run.roster.map(card)),
        sick,
      ];
      return bookPages(left, right, { cls: 'camp-body tab-party' });
    };

    // Gear: the crew strip and the figure with its stats on the left, the bag on the right
    const gearTab = (): HTMLElement => {
      const [stats, equip, bag] = sheet();
      return bookPages([
        crewStrip(run.roster, this.selected, (id) => act(() => {
          this.selected = id;
          this.view = run.roster.find((c) => c.id === id)!.classId;
        })()),
        equip,
        stats,
      ], [bag], { cls: 'camp-body tab-gear' });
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

    const cookTab = () => [cookPanel(run, session.meta.cookbook, this.cookState, () => this.refresh())];

    const body = { Party: () => [partyTab()], Gear: () => [gearTab()], Cook: cookTab, Class: classTab, Skills: skillsTab }[this.tab]();
    // a rebuild of the same tab keeps each column where it was scrolled to
    const old = this.root.querySelector(`.camp-body.tab-${this.tab.toLowerCase()}`);
    const scrolls = old ? [...old.children].map((n) => n.scrollTop) : [];

    const book = BOOK_TABS.includes(this.tab);
    this.root.classList.toggle('paper', book);
    const goTab = (t: Tab) => () => {
      playSfx('click');
      this.tab = t;
      this.message = '';
      this.refresh();
    };
    const tabLabel = (t: Tab) => (t === 'Party' && sick ? 'Party (!)' : t);
    const cont = () => {
      const r = run.leaveCamp();
      if (r.ok) {
        saveNow();
        this.scene.start('map');
      } else {
        this.message = r.error;
        this.refresh();
      }
    };
    const tag = (cls: string, text: string, title?: string) => el('span', { class: book ? 'book-label' : cls, title }, text);
    const labels = [
      el('h1', {}, 'Camp'),
      tag('meta-tag', `Area ${run.area + 1} / ${run.totalAreas}`),
      tag('pill threat low', `Active ${active} / 4`),
      tag('pill coins hero-coin', `${run.coins} coins`),
      ...run.relics.map((id) => tag('pill points', RELICS[id]?.name ?? id, RELICS[id]?.desc)),
      this.message ? el('span', { class: 'error' }, this.message) : null,
    ];

    const shell = book
      ? el('div', { class: 'book-wrap' },
        el('header', { class: 'book-head' }, ...labels, el('button', { class: 'book-go', onClick: cont }, 'Continue →')),
        el('nav', { class: 'book-tabs' },
          ...TABS.map((t) => el('button', { class: `book-tab${t === this.tab ? ' on' : ''}`, onClick: goTab(t) }, tabLabel(t)))),
        body[0] as HTMLElement)
      : el('div', { class: 'sheet camp-sheet' },
        el('header', { class: 'v2-hud camp-hud' },
          el('div', { class: 'v2-hud-left' }, ...labels),
          button('Continue →', cont, { class: 'primary big' })),
        el('div', { class: 'camp-nav' },
          el('div', { class: 'camp-crew' },
            ...run.roster.map((c) => {
              const inParty = run.activeIds.includes(c.id);
              const isFallen = run.fallen.has(c.id);
              const isSel = c.id === this.selected;
              const toggle = () => err(run.setActiveParty(inParty ? run.activeIds.filter((id) => id !== c.id) : [...run.activeIds, c.id]));
              const chip = el('div', { class: `cc-card${isSel ? ' sel' : ''}${isFallen ? ' fallen' : ''}` },
                el('button', {
                  class: 'cc-pick',
                  onClick: act(() => { this.selected = c.id; this.view = c.classId; }),
                },
                  el('div', { class: 'cc-ava' }, picture(portraitUrl(c.sprite ?? c.id), 'cc-face', c.name)),
                  el('div', { class: 'cc-meta' },
                    el('div', { class: 'cc-name-row' },
                      el('strong', {}, c.name),
                      !isFallen && c.classPoints > 0 ? el('span', { class: 'st-cp' }, `${c.classPoints} CP`) : null),
                    el('span', { class: 'cc-sub' }, `Lv ${levelOf(c)} · ${displayClassName(c)}`))),
                button(isFallen ? 'Fallen' : inParty ? 'In' : 'Out', act(toggle), {
                  class: `cc-toggle ${isFallen ? 'danger' : inParty ? 'in' : 'out'}`,
                  title: isFallen ? 'Fallen' : inParty ? 'Remove from active party' : 'Add to active party',
                }));
              chip.style.setProperty('--c', CLASS_COLOR[c.classId] ?? '#e3a845');
              const wounds = woundBadges(run.injuries[c.id] ?? [], run.fragile.has(c.id), run.rested[c.id]);
              return wounds.length ? el('div', { class: 'cc-wrap' }, chip, el('div', { class: 'badges' }, ...wounds)) : chip;
            })),
          el('nav', { class: 'tabs' },
            ...TABS.map((t) => button(tabLabel(t), goTab(t), { class: t === this.tab ? 'active' : '' })))),
        el('div', { class: `camp-body tab-${this.tab.toLowerCase()}` }, ...body),
      );

    this.root.replaceChildren(shell);
    [...this.root.querySelector('.camp-body')!.children].forEach((n, i) => { n.scrollTop = scrolls[i] ?? 0; });
  }
}
