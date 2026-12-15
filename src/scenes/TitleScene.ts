import Phaser from 'phaser';
import { describeTrait } from '../data/traits';
import { effectiveStats } from '../core/character';
import { spendUniversalPoint } from '../core/universal';
import { unlockProgress } from '../core/classes';
import { formsOfClass } from '../core/forms';
import { respecUniversal, unlockRecipe } from '../core/meta';
import { readPlan, startBudget } from '../core/start';
import type { Character } from '../core/character';
import type { Result } from '../core/types';
import { balance } from '../data/balance';
import { CLASSES } from '../data/classes';
import { button, el, mount, panel } from './dom';
import { playMusic, playSfx } from './audio';
import { recipeRows } from './forms';
import { picture } from './sheet';
import { portraitUrl } from './sprites';
import { startPanel } from './start';
import { universalTreeView } from './tree';
import { className, masteryLine } from './ui';
import { describeHaul, newRun, resetSave, saveNow, session } from './session';

type View = 'title' | 'loadout' | 'growth';

const MODE_NOTE: Record<string, string> = {
  classic: 'Classic: revive the fallen or lose them.',
  casual: 'Casual: they return.',
};

export class TitleScene extends Phaser.Scene {
  private view: View = 'title';
  private selected = '';
  private message = '';
  private confirmReset = false;
  private root!: HTMLElement;

  constructor() {
    super('title');
  }

  create() {
    playMusic('calm');
    this.root = mount(this, 'screen');
    this.view = 'title';
    this.selected = session.meta.roster[0].id;
    this.message = '';
    this.confirmReset = false;
    this.refresh();
  }

  /** Runs a click, saving when it went through and showing why when it did not. */
  private act(fn: () => Result | void) {
    return () => {
      playSfx('click');
      const r = fn();
      if (r?.ok) saveNow();
      this.message = r && !r.ok ? r.error : '';
      this.refresh();
    };
  }

  private open(view: View) {
    playSfx('click');
    this.view = view;
    this.message = '';
    this.confirmReset = false;
    this.refresh();
    this.root.scrollTop = 0;
  }

  private refresh() {
    const ch = session.meta.roster.find((c) => c.id === this.selected)!;
    const sheet = this.view === 'loadout' ? this.loadoutView(ch) : this.view === 'growth' ? this.growthView(ch) : this.titleView(ch);
    sheet.classList.add('menu');
    this.root.replaceChildren(sheet);
  }

  private crew(): HTMLElement {
    return el('div', { class: 'crew' },
      ...session.meta.roster.map((c) => el('button', {
        class: `portrait${c.id === this.selected ? ' active' : ''}`,
        onClick: this.act(() => { this.selected = c.id; }),
      }, picture(portraitUrl(c.sprite ?? c.id), 'face', ''), el('span', {}, c.name), el('span', { class: 'text-sm muted' }, `${c.mastered.length} mastered`))));
  }

  private error(): HTMLElement | null {
    return this.message ? el('p', { class: 'error' }, this.message) : null;
  }

  private titleView(ch: Character): HTMLElement {
    const meta = session.meta;
    const ongoing = session.hasSavedRun && session.run.status() === 'ongoing';
    const plan = readPlan(meta);
    const points = ch.universalPoints;
    return el('div', { class: 'sheet' },
      el('header', { class: 'window hero-bar' },
        el('div', { class: 'hero-title' },
          el('h1', {}, 'Ladle & Lance'),
          el('div', { class: 'hero-meta' },
            el('span', { class: 'pill' }, `Runs finished: ${meta.runs}`),
            el('span', { class: 'pill' }, describeHaul(meta)),
            meta.bestThreat ? el('span', { class: 'pill points', title: 'Highest Threat at which you won a fight.' }, `Best Threat: ${meta.bestThreat}`) : null)),
        el('div', { class: 'row' },
          ongoing
            ? button(`Continue run (Area ${session.run.area + 1}/${session.run.totalAreas})`, () => {
                playSfx('turn');
                this.scene.start('map');
              }, { class: 'primary big' })
            : null,
          button(ongoing ? 'New run' : 'Start run', () => {
            if (!meta.mode) {
              this.message = 'Choose a mode first.';
              this.refresh();
              return;
            }
            playSfx('turn');
            newRun(meta.mode);
            this.scene.start('map');
          }, { class: ongoing ? '' : 'primary big' }),
          button('Mode: Classic', this.act(() => { meta.mode = 'classic'; }), { class: meta.mode === 'classic' ? 'primary' : '', title: 'Revive the fallen during the run, or lose them for good.' }),
          button('Mode: Casual', this.act(() => { meta.mode = 'casual'; }), { class: meta.mode === 'casual' ? 'primary' : '', title: 'The fallen return after each fight, unhurt.' }))),
      el('p', { class: 'muted text-sm' }, MODE_NOTE[meta.mode ?? ''] ?? 'Choose a mode to start. Classic: revive the fallen or lose them. Casual: they return.'),
      this.crew(),
      el('div', { class: 'row' },
        button(plan.cost ? `Loadout (${plan.cost}/${startBudget(meta)} points)` : 'Loadout', () => this.open('loadout'), { class: 'big', title: 'What the next new run starts with.' }),
        button(points ? `Growth of ${ch.name} (${points} points)` : `Growth of ${ch.name}`, () => this.open('growth'), { class: 'big', title: 'Permanent upgrades, recipes and classes.' })),
      this.error(),
      el('div', { class: 'row mt-6' },
        button(this.confirmReset ? 'Really delete save?' : 'Delete save', () => {
          if (!this.confirmReset) {
            this.confirmReset = true;
            this.refresh();
            return;
          }
          resetSave();
          this.scene.restart();
        }, { class: 'danger', title: 'Mastery progress and universal points are saved in this browser.' })));
  }

  private subHead(title: string): HTMLElement {
    return el('div', { class: 'row spread sub-head' },
      el('div', { class: 'row' }, button('Back', () => this.open('title')), el('h1', { class: 'sub-title' }, title)),
      this.crew());
  }

  private loadoutView(ch: Character): HTMLElement {
    return el('div', { class: 'sheet' },
      this.subHead('Loadout'),
      panel('', 'Starting loadout', ...startPanel(session.meta, ch, (fn) => this.act(fn)), this.error()));
  }

  private growthView(ch: Character): HTMLElement {
    const meta = session.meta;
    const s = effectiveStats(ch);
    const progress = Object.entries(ch.classWins).map(([id, n]) => `${className(id)} ${ch.mastered.includes(id) ? 'mastered' : `${n}/${s.masteryWins}`}`);
    return el('div', { class: 'sheet growth-sheet' },
      this.subHead('Growth'),
      el('div', { class: 'growth-body' },
        el('div', { class: 'stack' },
          panel('', ch.name,
            el('p', { class: 'mb-1.5' }, `Trait: ${describeTrait(ch.trait)}`),
            el('div', { class: 'badges mb-2' },
              el('span', { class: 'badge' }, `HP ${s.maxHp}`),
              el('span', { class: 'badge' }, `Move ${s.move}`),
              el('span', { class: 'badge' }, `Dmg +${s.damage}`),
              el('span', { class: 'badge' }, `Mastery ${s.masteryWins} wins`)),
            el('p', { class: 'muted text-sm' }, `Progress: ${progress.join(', ') || 'none yet'}`)),
          panel('', `Recipes of ${ch.name}`,
            ...recipeRows(ch, meta.materials.elite_crest ?? 0, (formId) => this.act(() => unlockRecipe(meta, ch.id, formId))())),
          panel('', 'Class Unlock Guide',
            el('div', { class: 'stack gap-1.5 text-sm' },
              ...Object.values(CLASSES).filter((c) => c.id !== 'civilian').map((c) => {
                const prog = unlockProgress(ch, c.id);
                const mastered = ch.mastered.includes(c.id);
                const badge = mastered
                  ? el('span', { class: 'badge poison' }, 'Mastered')
                  : prog.unlocked
                    ? el('span', { class: 'badge text-brass-bright border-brass' }, c.innateFor ? 'Innate' : 'Unlocked')
                    : c.innateFor
                      ? el('span', { class: 'badge' }, 'Innate')
                      : el('span', { class: 'badge' }, `${prog.done}/${prog.need}`);
                return el('div', { class: 'rounded border border-brass-dark/60 bg-[#1a130f] px-2.5 py-1.5' },
                  el('div', { class: 'row spread' },
                    el('strong', { class: 'text-brass-bright' }, `${className(c.id)} -> ${c.evolution?.name ?? formsOfClass(c.id).filter((f) => !f.from.length).map((f) => f.name).join(' or ')}`),
                    badge),
                  el('p', { class: 'muted mt-0.5' }, `${c.role} · ${c.unlockHint}`),
                  el('p', { class: 'muted' }, masteryLine(c)));
              })))),
        panel('', `Universal points: ${ch.universalPoints}`,
          ...universalTreeView(ch, (nodeId) => this.act(() => spendUniversalPoint(ch, nodeId))()),
          this.error(),
          Object.keys(ch.universal).length
            ? button(`Reset tree (${balance.universal.respec} Renown)`, this.act(() => respecUniversal(meta, ch.id, session.hasSavedRun ? session.run : undefined)),
                { title: 'Between runs only. Every point comes back, and what was revealed stays revealed.' })
            : null)));
  }
}
