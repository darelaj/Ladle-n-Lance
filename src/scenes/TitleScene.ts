import Phaser from 'phaser';
import { introOf } from '../data/recruits';
import { describeTrait } from '../data/traits';
import { effectiveStats } from '../core/character';
import { spendUniversalPoint } from '../core/universal';
import { unlockProgress } from '../core/classes';
import { formsOfClass } from '../core/forms';
import { build, built, costsOf, levelsOf, nextCost } from '../core/home';
import { respecUniversal, unlockRecipe } from '../core/meta';
import { readPlan, startBudget } from '../core/start';
import type { Character } from '../core/character';
import type { Grid } from '../core/grid';
import type { Result } from '../core/types';
import { balance } from '../data/balance';
import { CLASSES } from '../data/classes';
import { bookPages, crewStrip, stamp, storyPicture } from './book';
import { button, el, mount, showLoading, panel } from './dom';
import type { Child } from './dom';
import { playMusic, playSfx } from './audio';
import { recipeRows } from './forms';
import { homeBackground } from './homeArt';
import { blockFrame, depthOf, isoCenter, isoOrigin } from './iso';
import type { Point } from './iso';
import { drawDocks, loadScenery } from './scenery';
import { hasSprite, loadSprites, standingSprite } from './sprites';
import { startPanel } from './start';
import { blockCounts, blockImage, loadTiles } from './tiles';
import { buildTitleGrid, cycleHero, TITLE_HERO_SLOTS, titleCameraZoom } from './titleBoard';
import { universalTreeView } from './tree';
import { className, masteryLine } from './ui';
import { startRun } from '../core/run';
import { BUILDINGS } from '../data/home';
import type { BuildingId } from '../data/home';
import { INTRO } from '../data/story';
import { THEMES } from '../data/themes';
import type { ThemeId } from '../data/themes';
import { describeHaul, newRun, resetSave, saveNow, session } from './session';

type View = 'title' | 'loadout' | 'growth' | 'story' | 'cauldra';

const MODE_NOTE: Record<string, string> = {
  classic: 'Classic: revive the fallen or lose them.',
  casual: 'Casual: they return.',
};

export class TitleScene extends Phaser.Scene {
  private view: View = 'title';
  private selected = '';
  private stopLoading = () => {};
  private message = '';
  private confirmReset = false;
  /** Whether the story page leads into a new run, or was only opened to read again. */
  private storyStarts = false;
  private root!: HTMLElement;
  private pierGrid!: Grid;
  private pierOrigin!: Point;
  private heroWorld = new Map<string, Point>();
  private heroTags = new Map<string, HTMLElement>();

  constructor() {
    super('title');
  }

  preload() {
    this.stopLoading = showLoading(this);
    loadSprites(this);
    loadTiles(this, 'docks');
    loadScenery(this, 'docks');
  }

  create() {
    this.stopLoading();
    if (import.meta.env.DEV) {
      const previewTheme = new URLSearchParams(window.location.search).get('theme');
      if (previewTheme && Object.hasOwn(THEMES, previewTheme)) {
        const run = startRun(session.meta.roster, 42, undefined, 'casual');
        Object.defineProperty(run, 'theme', { get: () => previewTheme as ThemeId, configurable: true });
        const firstFight = run.options().find((i) => run.nodes[i].kind === 'combat') ?? run.options()[0];
        if (firstFight !== undefined) run.choose(firstFight);
        if (run.current().kind === 'camp') {
          run.leaveCamp();
          const next = run.options().find((i) => run.nodes[i].kind === 'combat') ?? run.options()[0];
          if (next !== undefined) run.choose(next);
        }
        run.startCombat();
        session.run = run;
        session.hasSavedRun = false;
        this.scene.start('combat');
        return;
      }
    }
    playMusic('calm');
    this.root = mount(this, 'screen');
    this.view = 'title';
    this.selected = session.meta.roster[0].id;
    this.message = '';
    this.confirmReset = false;
    this.heroWorld.clear();
    this.heroTags.clear();

    this.drawPierScene();
    this.positionPierCamera();

    const onResize = () => {
      this.positionPierCamera();
      this.placeHeroTags();
    };
    const onKey = (e: KeyboardEvent) => this.handleKey(e);
    this.scale.on('resize', onResize);
    window.addEventListener('keydown', onKey);
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
      window.removeEventListener('keydown', onKey);
    });

    this.refresh();
  }

  private drawPierScene() {
    this.pierGrid = buildTitleGrid();
    this.pierOrigin = isoOrigin(this.pierGrid, { w: 0, h: 0 });
    drawDocks(this, this.pierGrid, this.pierOrigin, undefined, false);

    const counts = blockCounts('docks');
    const tiles: { x: number; y: number }[] = [];
    for (let y = 0; y < this.pierGrid.height; y++) {
      for (let x = 0; x < this.pierGrid.width; x++) {
        if (this.pierGrid.passable({ x, y })) tiles.push({ x, y });
      }
    }
    tiles.sort((a, b) => a.x + a.y - (b.x + b.y));
    if (counts) {
      for (const p of tiles) {
        const h = this.pierGrid.heightAt(p);
        const pt = isoCenter(p, h, this.pierOrigin);
        const frame = blockFrame(this.pierGrid.tiles[p.y][p.x].kind, p, h, counts);
        if (frame !== null) blockImage(this, 'docks', frame, pt).setDepth(depthOf(p, 0));
      }
    }

    const shadowGfx = this.add.graphics().setDepth(500);
    session.meta.roster.forEach((c, i) => {
      const slot = TITLE_HERO_SLOTS[i % TITLE_HERO_SLOTS.length];
      const pt = isoCenter(slot, this.pierGrid.heightAt(slot), this.pierOrigin);
      this.heroWorld.set(c.id, pt);
      shadowGfx.fillStyle(0x000000, 0.4).fillEllipse(pt.x, pt.y + 1, 26, 12);
      const who = c.sprite ?? c.id;
      if (hasSprite(this, who)) {
        const sp = standingSprite(this, who, 'south-west', pt)
          .setDepth(depthOf(slot, 3))
          .setInteractive({ useHandCursor: true });
        sp.on('pointerdown', () => this.selectHero(c.id));
      }
    });
  }

  private positionPierCamera() {
    const cam = this.cameras.main;
    const w = this.scale.width;
    const h = this.scale.height;
    const zoom = titleCameraZoom(w, h);
    cam.setZoom(zoom);
    cam.centerOn(-w / (4.4 * zoom), -8);
  }

  private placeHeroTags() {
    if (this.view !== 'title') return;
    const cam = this.cameras.main;
    const cx = cam.scrollX + cam.width / 2;
    const cy = cam.scrollY + cam.height / 2;
    for (const [id, pt] of this.heroWorld) {
      const tag = this.heroTags.get(id);
      if (!tag) continue;
      const sx = (pt.x - cx) * cam.zoom + cam.width / 2;
      const sy = (pt.y - cy) * cam.zoom + cam.height / 2 - 64 * cam.zoom;
      tag.style.left = `${Math.round(sx)}px`;
      tag.style.top = `${Math.round(sy)}px`;
    }
  }

  private selectHero(id: string) {
    if (this.selected === id) return;
    playSfx('click');
    this.selected = id;
    this.message = '';
    this.refresh();
  }

  private handleKey(e: KeyboardEvent) {
    if (this.view !== 'title') {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.open('title');
      }
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const ids = session.meta.roster.map((c) => c.id);
      const next = cycleHero(ids, this.selected, e.key === 'ArrowRight' ? 1 : -1);
      this.selectHero(next);
      return;
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const buttons = Array.from(this.root.querySelectorAll<HTMLButtonElement>('.title-nav > button'));
      if (!buttons.length) return;
      e.preventDefault();
      const idx = buttons.indexOf(document.activeElement as HTMLButtonElement);
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      const next = idx < 0 ? 0 : (idx + delta + buttons.length) % buttons.length;
      buttons[next].focus();
    }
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
    this.refresh(false);
    this.root.scrollTop = 0;
  }

  /** Redraws the screen. `keepScroll` keeps each book page where it was scrolled, so a click does not jump it to the top. */
  private refresh(keepScroll = true) {
    const ch = session.meta.roster.find((c) => c.id === this.selected)!;
    const sheet = this.view === 'loadout' ? this.loadoutView(ch) : this.view === 'growth' ? this.growthView(ch) : this.view === 'story' ? this.storyView() : this.view === 'cauldra' ? this.cauldraView() : this.titleView(ch);
    const scrolls = keepScroll ? [...this.root.querySelectorAll<HTMLElement>('.book-page')].map((n) => n.scrollTop) : [];
    this.root.className = `screen paper ${this.view === 'title' ? 'title-root' : 'title-sub'}`;
    if (this.view !== 'title') sheet.classList.add('menu');
    this.root.replaceChildren(sheet);
    this.root.querySelectorAll<HTMLElement>('.book-page').forEach((n, i) => { n.scrollTop = scrolls[i] ?? 0; });
    this.placeHeroTags();
  }

  private error(): HTMLElement | null {
    return this.message ? el('p', { class: 'error' }, this.message) : null;
  }

  private titleView(ch: Character): HTMLElement {
    const meta = session.meta;
    const ongoing = session.hasSavedRun && session.run.status() === 'ongoing';
    const plan = readPlan(meta);
    const points = ch.universalPoints;

    this.heroTags.clear();
    const tags = el('div', { class: 'pier-tags' },
      ...meta.roster.map((c) => {
        const tag = el('button', {
          class: `pier-tag${c.id === this.selected ? ' on' : ''}`,
          onClick: () => this.selectHero(c.id),
        }, c.name);
        this.heroTags.set(c.id, tag);
        return tag;
      }));

    const modeSwitch = el('div', { class: 'mode-switch', title: 'Choose Classic or Casual mode before starting a run.' },
      button('Classic', this.act(() => { meta.mode = 'classic'; }), {
        class: meta.mode === 'classic' ? 'on' : '',
        title: 'Revive the fallen during the run, or lose them for good.',
      }),
      button('Casual', this.act(() => { meta.mode = 'casual'; }), {
        class: meta.mode === 'casual' ? 'on' : '',
        title: 'The fallen return after each fight, unhurt.',
      }));

    const beginRun = () => {
      if (!meta.mode) {
        this.message = 'Choose a mode first.';
        this.refresh();
        return;
      }
      if (meta.introSeen) this.startNew();
      else this.openStory(true);
    };
    // the one red stamp: continue a run in progress, otherwise start one
    const startAction = ongoing ? null : stamp('Start run', beginRun);

    const home = built(meta);

    // a line of the menu card: the dish, dots, and what it is for or costs
    const line = (name: string, value: string, onClick: () => void, title: string) =>
      el('button', { class: 'menu-line', onClick, title }, el('span', {}, name), el('i', {}), el('b', {}, value));

    const nav = el('nav', { class: 'title-nav' },
      ongoing
        ? stamp(`Continue run (Area ${session.run.area + 1}/${session.run.totalAreas})`, () => {
            playSfx('turn');
            this.scene.start('map');
          })
        : null,
      startAction,
      modeSwitch,
      el('p', { class: 'mode-note' }, MODE_NOTE[meta.mode ?? ''] ?? 'Choose a mode to start. Classic: revive the fallen or lose them. Casual: they return.'),
      ongoing ? line('New run', 'Start over', beginRun, 'Leaves the run in progress and starts a new one.') : null,
      line('Loadout', plan.cost ? `${ch.name}, ${plan.cost}/${startBudget(meta)} pts` : ch.name, () => this.open('loadout'),
        'What the next new run starts with.'),
      line('Growth', points ? `${ch.name}, ${points} pts` : ch.name, () => this.open('growth'),
        'Permanent upgrades, recipes and classes.'),
      line('Cauldra', `${home.have}/${home.of} built`, () => this.open('cauldra'),
        "Your camp on the turtle's back, and what you can build there."));

    const footerMeta = [
      `Runs finished ${meta.runs}`,
      describeHaul(meta),
      meta.bestThreat ? `Best Threat ${meta.bestThreat}` : '',
    ].filter(Boolean).join(' · ');

    const footer = el('div', { class: 'title-footer' },
      el('span', { class: 'muted' }, footerMeta),
      button('Story', () => this.openStory(false), { class: 'title-delete', title: 'Read the opening again.' }),
      button(this.confirmReset ? 'Really delete save?' : 'Delete save', () => {
        if (!this.confirmReset) {
          this.confirmReset = true;
          this.refresh();
          return;
        }
        resetSave();
        this.scene.restart();
      }, { class: this.confirmReset ? 'title-delete armed' : 'title-delete', title: 'Mastery progress and universal points are saved in this browser.' }));

    return el('div', { class: 'title-stage' },
      el('div', { class: 'title-scrim' }),
      tags,
      el('div', { class: 'title-left' },
        el('h1', { class: 'title-logo' }, el('span', {}, 'Ladle'), el('span', {}, '& Lance')),
        nav,
        this.error()),
      footer);
  }

  private openStory(starts: boolean) {
    this.storyStarts = starts;
    this.open('story');
  }

  private startNew() {
    playSfx('turn');
    newRun(session.meta.mode!);
    this.scene.start('map');
  }

  /** The opening: why the crew sets out. `Back` and Escape leave it unread. */
  private storyView(): HTMLElement {
    return this.bookSheet('Story', [],
      [storyPicture(INTRO)],
      [panel('story', INTRO.title,
        ...INTRO.lines.map((line) => el('p', { class: 'book-text' }, line)),
        this.storyStarts
          ? stamp('Set out', () => {
              session.meta.introSeen = true;
              this.startNew();
            })
          : null)], 'title-story');
  }

  /** The crew as portraits, to pick whose loadout or growth is shown. */
  private crewBar(): HTMLElement {
    return crewStrip(session.meta.roster, this.selected, (id) => this.act(() => { this.selected = id; })());
  }

  /** A sub screen as a book: Back and the title in the header, then two pages. */
  private bookSheet(title: string, header: Child[], left: Child[], right: Child[], cls: string): HTMLElement {
    return el('div', { class: 'book-wrap' },
      el('header', { class: 'book-head' },
        el('button', { class: 'book-label', onClick: () => this.open('title') }, 'Back'),
        el('h1', {}, title),
        ...header),
      bookPages(left, right, { cls }));
  }

  /** Home: Cauldra's back over the whole screen, and one card per building to buy its next level. */
  private cauldraView(): HTMLElement {
    const meta = session.meta;
    const ongoing = session.hasSavedRun && session.run.status() === 'ongoing';
    const levels = levelsOf(meta);
    const frame = el('div', { class: 'hall-frame camp has-art' });
    frame.style.backgroundImage = homeBackground(levels);
    const card = (id: BuildingId) => {
      const { name, levels: gives, full } = BUILDINGS[id];
      const cost = nextCost(meta, id);
      return el('button', { class: `hall-card home-card ${cost === null ? 'herb done' : 'brass'}`, onClick: this.act(() => build(meta, id)), disabled: cost === null || meta.renown < cost },
        el('span', { class: 'hall-card-badge' }, cost === null ? 'Complete' : `Level ${levels[id]} of ${costsOf(id).length}`),
        el('strong', { class: 'hall-card-title' }, name),
        el('span', { class: 'hall-card-desc' }, cost === null ? full : gives[levels[id]]),
        cost === null ? null : el('span', { class: 'home-price' }, `${cost} Renown`));
    };
    return el('div', { class: 'home-view' },
      el('div', { class: 'hall-backdrop' }, frame),
      el('div', { class: 'book-wrap hall-wrap' },
        el('header', { class: 'book-head' },
          el('h1', {}, 'Cauldra'),
          el('span', { class: 'pill hero-coin' }, `${meta.renown} Renown`),
          this.error()),
        el('div', { class: 'hall-note' },
          el('h2', {}, 'Home on her back'),
          el('p', {}, ongoing ? 'New buildings are ready from the next run.' : 'Spend Renown on buildings. They stay, whatever happens to the crew.')),
        el('div', { class: 'hall-space' }),
        el('div', { class: 'hall-bottom' },
          el('div', { class: 'hall-cards' },
            ...(['tent', 'garden', 'pantry', 'stove'] as const).map(card),
            el('div', { class: 'hall-leave' }, stamp('Back', () => this.open('title')))))));
  }

  private loadoutView(ch: Character): HTMLElement {
    const { gear, rest } = startPanel(session.meta, ch, (fn) => this.act(fn));
    return this.bookSheet('Loadout', [this.error()], [this.crewBar(), ...gear], [el('h2', {}, 'Starting loadout'), ...rest], 'title-loadout');
  }

  private growthView(ch: Character): HTMLElement {
    const meta = session.meta;
    const s = effectiveStats(ch);
    const progress = Object.entries(ch.classWins).map(([id, n]) => `${className(id)} ${ch.mastered.includes(id) ? 'mastered' : `${n}/${s.masteryWins}`}`);
    const left: Child[] = [
      this.crewBar(),
      panel('', ch.name,
        introOf(ch) ? el('p', { class: 'intro-quote' }, introOf(ch)!) : null,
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
            return el('div', { class: 'note-box px-2.5 py-1.5 border-brass-dark/60' },
              el('div', { class: 'row spread' },
                el('strong', { class: 'text-brass-bright' }, `${className(c.id)} -> ${c.evolution?.name ?? formsOfClass(c.id).filter((f) => !f.from.length).map((f) => f.name).join(' or ')}`),
                badge),
              el('p', { class: 'muted mt-0.5' }, `${c.role} · ${c.unlockHint}`),
              el('p', { class: 'muted' }, masteryLine(c)));
          }))),
    ];
    const right: Child[] = [
      panel('', `Universal points: ${ch.universalPoints}`,
        this.error(),
        ...universalTreeView(ch, (nodeId) => this.act(() => spendUniversalPoint(ch, nodeId))()),
        Object.keys(ch.universal).length
          ? button(`Reset tree (${balance.universal.respec} Renown)`, this.act(() => respecUniversal(meta, ch.id, session.hasSavedRun ? session.run : undefined)),
              { title: 'Between runs only. Every point comes back, and what was revealed stays revealed.' })
          : null),
    ];
    return this.bookSheet('Growth', [], left, right, 'title-growth');
  }
}
