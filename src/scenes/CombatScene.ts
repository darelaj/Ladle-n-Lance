import Phaser from 'phaser';
import { displayClassName, liveUnlockUpdates } from '../core/classes';
import type { ActPreview, Combat } from '../core/combat';
import type { Pos } from '../core/grid';
import type { Fx, Role, StatusId, Unit } from '../core/types';
import { balance } from '../data/balance';
import { SKILLS } from '../data/classes';
import { WEAK_TO } from '../data/enemies';
import { THEMES } from '../data/themes';
import { button, el, meter, mount, panel } from './dom';
import { blockFrame, depthOf, facingOf, hpBarWidth, isCovered, isoBounds, openZoom, isoCenter, isoOrigin, pickTile, sinkWater, structureHides } from './iso';
import type { Facing, Point, Standing } from './iso';
import { dashedDiamond, diamond, drawBlock, drawGhost, drawShadow, drawUnit } from './isoDraw';
import { arrow, className, COLOR, RANK_LABEL } from './ui';
import { woundBadges } from './infirmary';
import { finishCombat, session } from './session';
import { playMusic, playSfx } from './audio';
import { hasSprite, loadSprites, playWalk, portraitUrl, standingSprite, walkingSprite } from './sprites';
import { picture } from './sheet';
import { blockCounts, blockImage, loadTiles, propImage } from './tiles';
import { docksPropImage, drawDeckGrounding, drawDocks, loadScenery, structureImage } from './scenery';

const BASE: [string, string][] = [['attack', 'Attack'], ['push', 'Push'], ['pull', 'Pull'], ['throw', 'Throw'], ['use_well', 'Well'], ['help', 'Help']];
/** Above every tile: highlight outlines, arrows and labels stay readable behind tall blocks. */
const TOP = 1000;
/** One glyph per enemy role, shown beside its HP. */
const ROLE_ICON: Record<Role, string> = { charger: '⚔', hunter: '➶', shover: '⤳', bodyguard: '⛨' };
/** What each enemy role does, for the info window. */
const ROLE_LINE: Record<Role, string> = {
  charger: 'Strikes the party member it can hurt most.',
  hunter: 'Hunts the weakest party member; a body in its way holds it back.',
  shover: 'Pushes on hit: its victim lands one tile further away.',
  bodyguard: 'Stays beside its allies and fights from there.',
};
const MAX_ZOOM = 4; // the size the tiles are painted at
const DRAG_SLOP = 6;
const STEP_MS = 160;
/** Kept apart from the save: it is a setting of this browser, like mute. */
const SPEED_KEY = 'ladle-n-lance-speed';
const kindOf = (u: Unit) => u.id.replace(/\d+$/, '');
/** Kinds without art of their own borrow another's, tinted to tell them apart. */
const BORROWED: Record<string, { art: string; tint: number }> = {};
const tintOf = (u: Unit) => (u.rank ? 0xffc46b : BORROWED[kindOf(u)]?.tint);
/** Art is shared by every enemy of a kind: 'rat2' uses 'rat'. */
const artOf = (u: Unit) => u.sprite ?? BORROWED[kindOf(u)]?.art ?? kindOf(u);
const STATUS: Record<StatusId, { tag: string; color: string; name: string }> = {
  poison: { tag: 'PSN', color: '#9be15d', name: 'Poisoned' },
  burn: { tag: 'FIRE', color: '#ff9d42', name: 'On fire' },
  dazed: { tag: 'DAZE', color: '#e6c2ff', name: 'Dazed' },
};
const statuses = (u: Unit) => Object.keys(u.status ?? {}) as StatusId[];
const FONT = '"Pixelify Sans", "Trebuchet MS", sans-serif';
/** Where units stood and how they were before what is being played back. */
type Stage = Map<string, Pick<Unit, 'pos' | 'hp' | 'status' | 'prone' | 'downed'>>;

type Part = 'turn' | 'party' | 'zoom' | 'info' | 'log' | 'unlock' | 'unit' | 'actions' | 'forecast' | 'bar' | 'toast' | 'result';
type LogEntry = { turn: number; text: string; tone?: 'hit' | 'heal' | 'warn' | 'unlock' };

export class CombatScene extends Phaser.Scene {
  private combat!: Combat;
  private origin: Point = { x: 0, y: 0 };
  private selected: string | null = null;
  private mode = 'move';
  private message = '';
  private gfx!: Phaser.GameObjects.Graphics;
  private dynamic: Phaser.GameObjects.GameObject[] = [];
  private unitSprites = new Map<string, { img: Phaser.GameObjects.Image; phase: number; unit: Unit }>();
  private parts!: Record<Part, HTMLElement>;
  private hovered: Pos | null = null;
  /** Whether every tile an enemy could strike next turn is tinted. */
  private danger = false;
  /** Where the pointer went down on the board, whether it has since moved far enough to be a drag, and the unit it can carry. */
  private press: { x: number; y: number; dragged: boolean; unit?: string } | null = null;
  /** The figure following the pointer while a unit is dragged. */
  private carry: (Phaser.GameObjects.Image | Phaser.GameObjects.Graphics) | null = null;
  private finished = false;
  private resultPlayed = false;
  /** Before the first turn: the player arranges the crew. */
  private deploying = false;
  private facing = new Map<string, Facing>();
  /** The unit now on the move; its own sprite is travelling, so the board leaves it out. */
  private walking: string | null = null;
  /** Set while the results of a turn or action are being played back. */
  private stage: Stage | null = null;
  private auraTimer = 0;
  private logOpen = false;
  private logEntries: LogEntry[] = [];
  private seenEvents = 0;
  private unlockBanner: { text: string; unlocked: boolean } | null = null;
  private unlockTimer?: Phaser.Time.TimerEvent;
  private endTurnArmed = false;
  private speed = 1;
  private stopLoading = () => {};

  constructor() {
    super('combat');
  }

  /** The map as it is drawn: at the docks, water sits down at sea level. */
  private get ground() {
    return session.run.theme === 'docks' ? sinkWater(this.combat.grid) : this.combat.grid;
  }
  private center = (p: Pos) => isoCenter(p, this.ground.heightAt(p), this.origin);
  private actionName = (mode: string) => BASE.find(([m]) => m === mode)?.[1] ?? SKILLS[mode]?.name ?? mode;
  /** Input waits while something is moving on the board. */
  private get busy() {
    return this.walking !== null || this.stage !== null;
  }

  private unitName = (u: Unit) => {
    const hero = session.run.roster.find((c) => c.id === u.id)?.name;
    if (hero) return hero;
    if (u.id.startsWith('boss4')) return 'Artillery Overlord';
    const rank = u.rank ? `${RANK_LABEL[u.rank]} ` : '';
    return rank + u.id.replace(/^(\D+)(\d+)$/, (_, kind: string, n: string) => `${kind[0].toUpperCase()}${kind.replace(/_/g, ' ').slice(1)} ${n}`);
  };

  preload() {
    const root = mount(this, 'loading');
    const show = (done: number) => root.replaceChildren(panel('', 'Loading', meter(done, 1, 'party')));
    show(0);
    this.load.on('progress', show);
    this.stopLoading = () => {
      this.load.off('progress', show);
      root.remove();
    };
    loadSprites(this);
    loadTiles(this, session.run.theme);
    loadScenery(this, session.run.theme);
  }

  create() {
    // here and not on 'complete': with everything cached the loader never starts
    this.stopLoading();
    const run = session.run;
    if (!run.combat) {
      this.scene.start('map');
      return;
    }
    this.combat = run.combat;
    // The map is centred on world (0, 0), where the camera looks.
    this.origin = isoOrigin(this.combat.grid, { w: 0, h: 0 });
    this.selected = null;
    this.mode = 'move';
    this.deploying = this.combat.canDeploy();
    this.message = this.deploying ? 'Drag your crew to arrange them.' : 'Pick one of your units.';
    this.hovered = null;
    this.press = null;
    this.carry = null;
    this.dynamic = [];
    this.unitSprites.clear();
    this.finished = false;
    this.resultPlayed = false;
    playMusic('combat');
    this.facing = new Map();
    this.walking = null;
    this.stage = null;
    this.auraTimer = 0;
    this.logOpen = false;
    this.logEntries = [{ turn: this.combat.turn, text: 'Battle started.' }];
    this.seenEvents = this.combat.events.length;
    this.unlockBanner = null;
    this.unlockTimer = undefined;
    this.endTurnArmed = false;
    this.gfx = this.add.graphics().setDepth(TOP);
    if (run.theme === 'docks') drawDocks(this, this.combat.grid, this.origin);

    const hud = mount(this, 'hud');
    const names: Part[] = ['turn', 'party', 'zoom', 'info', 'log', 'unlock', 'unit', 'actions', 'forecast', 'toast', 'bar', 'result'];
    this.parts = Object.fromEntries(names.map((n) => [n, el('div', { class: 'empty' })])) as Record<Part, HTMLElement>;
    // the bottom-middle windows stack in one column, so none can cover another
    const docked: Part[] = ['forecast', 'toast', 'bar'];
    hud.append(...names.filter((n) => !docked.includes(n)).map((n) => this.parts[n]), el('div', { class: 'dock' }, ...docked.map((n) => this.parts[n])));
    this.speed = localStorage.getItem(SPEED_KEY) === '2' ? 2 : 1;
    this.applySpeed();
    this.renderZoom();

    this.frame();
    this.listen();
    this.render();
  }

  private show(part: Part, node: HTMLElement | null) {
    const next = node ?? el('div', { class: 'empty' });
    this.parts[part].replaceWith(next);
    this.parts[part] = next;
  }

  /** The largest whole-number zoom that shows the whole map (smaller than 1 only on tiny windows). */
  private fitZoom() {
    const map = isoBounds(this.ground);
    const fit = Math.min(this.scale.width / (map.right - map.left), this.scale.height / (map.bottom - map.top));
    return fit < 1 ? fit : Math.min(MAX_ZOOM, Math.floor(fit));
  }

  /** Open close up, looking between the crew and the middle of the map (world 0, 0); zooming out gives the overview. */
  private frame() {
    const crew = this.combat.order().filter((u) => u.side === 'party').map((u) => this.center(u.pos));
    const middle = (xs: number[]) => (Math.min(...xs) + Math.max(...xs)) / 2;
    const zoom = openZoom(this.scale.width, this.fitZoom(), MAX_ZOOM);
    const at = zoom > this.fitZoom() ? { x: middle(crew.map((p) => p.x)) / 2, y: middle(crew.map((p) => p.y)) / 2 } : { x: 0, y: 0 };
    this.cameras.main.setZoom(zoom).centerOn(at.x, at.y);
  }

  private zoom(step: number) {
    const cam = this.cameras.main;
    const low = Math.min(1, this.fitZoom());
    const next = step > 0 ? Math.floor(cam.zoom) + 1 : Math.ceil(cam.zoom) - 1;
    cam.setZoom(Math.max(low, Math.min(MAX_ZOOM, next)));
  }

  private listen() {
    const down = (p: Phaser.Input.Pointer) => {
      // Pressing a party unit that can still move picks it up; anywhere else pans the map.
      const t = this.tileAt(p);
      const u = t && this.combat.at(t);
      const free = !this.busy && this.combat.outcome() === 'ongoing' && u?.side === 'party' && !u.moved;
      this.press = { x: p.x, y: p.y, dragged: false, unit: free ? u.id : undefined };
    };
    const move = (p: Phaser.Input.Pointer) => {
      const press = this.press;
      if (press && p.isDown && (press.dragged || Math.hypot(p.x - press.x, p.y - press.y) > DRAG_SLOP)) {
        if (press.unit) {
          this.dragUnit(press.unit, p);
          return;
        }
        const cam = this.cameras.main;
        cam.scrollX -= (p.x - press.x) / cam.zoom;
        cam.scrollY -= (p.y - press.y) / cam.zoom;
        this.press = { x: p.x, y: p.y, dragged: true };
        return;
      }
      this.hover(this.tileAt(p));
    };
    const up = (p: Phaser.Input.Pointer) => {
      const press = this.press;
      this.press = null;
      if (press && !press.dragged) this.onTile(p);
      else if (press?.unit) this.drop(press.unit, this.groundAt(p));
    };
    // Released outside the board: the unit goes back.
    const lost = () => {
      const press = this.press;
      this.press = null;
      if (press?.dragged && press.unit) this.drop(press.unit, null);
    };
    const wheel = (_p: unknown, _over: unknown, _dx: number, dy: number) => this.zoom(dy > 0 ? -1 : 1);
    const resize = () => this.frame();
    const onKey = (e: KeyboardEvent) => this.onKey(e);
    window.addEventListener('keydown', onKey);
    this.input.on('pointerdown', down).on('pointermove', move).on('pointerup', up).on('pointerupoutside', lost).on('wheel', wheel);
    this.scale.on('resize', resize);
    this.events.once('shutdown', () => {
      window.removeEventListener('keydown', onKey);
      this.unlockTimer?.remove(false);
      this.input.off('pointerdown', down).off('pointermove', move).off('pointerup', up).off('pointerupoutside', lost).off('wheel', wheel);
      this.scale.off('resize', resize);
    });
  }

  private renderZoom() {
    this.show('zoom', el('div', { class: 'zoom' },
      button('Zoom out [-]', () => this.zoom(-1)),
      button('Zoom in [+]', () => this.zoom(1)),
      button('Danger [D]', () => this.toggleDanger(), { class: this.danger ? 'active' : '' }),
      button('Log [L]', () => this.toggleLog(), { class: this.logOpen ? 'active' : '' }),
      button(`Speed ${this.speed}x`, () => this.toggleSpeed(), { class: this.speed > 1 ? 'active' : '' })));
  }

  private applySpeed() {
    // tweens keep their own clock, so both need setting
    this.tweens.timeScale = this.time.timeScale = this.speed;
  }

  private toggleSpeed() {
    playSfx('click');
    this.speed = this.speed === 1 ? 2 : 1;
    localStorage.setItem(SPEED_KEY, String(this.speed));
    this.applySpeed();
    this.renderZoom();
  }

  private toggleDanger() {
    playSfx('click');
    this.danger = !this.danger;
    this.renderZoom();
    this.renderBoard();
  }

  private toggleLog() {
    playSfx('click');
    this.logOpen = !this.logOpen;
    this.renderZoom();
    this.renderHud();
  }

  private addLog(text: string, tone?: LogEntry['tone']) {
    this.logEntries.push({ turn: this.combat.turn, text, tone });
    if (this.logEntries.length > 40) this.logEntries.shift();
  }

  private checkUnlockEvents() {
    const events = this.combat.events;
    if (events.length <= this.seenEvents) return;
    for (const ch of session.run.roster) {
      const updates = liveUnlockUpdates(ch, events, this.seenEvents);
      for (const up of updates) {
        const cls = className(up.classId);
        const text = up.justUnlocked
          ? `${ch.name} unlocked ${cls}!`
          : `${ch.name}: ${cls} unlock (${up.done}/${up.need})`;
        this.addLog(text, 'unlock');
        this.unlockBanner = { text, unlocked: up.justUnlocked };
        if (up.justUnlocked) playSfx('turn');
        this.unlockTimer?.remove(false);
        this.unlockTimer = this.time.delayedCall(3600 * this.speed, () => {
          this.unlockBanner = null;
          if (this.parts) this.renderHud();
        });
      }
    }
    this.seenEvents = events.length;
  }

  /** Everything on the bar, in the order of the number keys: it never shifts with what happens to be usable. */
  private allActions(sel: Unit): string[] {
    return [...BASE.map(([id]) => id), ...(sel.skills ?? []).filter((id) => SKILLS[id]?.effect.kind !== 'passive')];
  }

  private cycleUnit(step: number) {
    if (this.busy || this.combat.outcome() !== 'ongoing') return;
    const party = this.combat.order().filter((u) => u.side === 'party');
    if (!party.length) return;
    const ready = party.filter((u) => !u.moved || (!u.acted && !u.status?.dazed));
    const pool = ready.length ? ready : party;
    const idx = pool.findIndex((u) => u.id === this.selected);
    const next = pool[(idx + step + pool.length) % pool.length];
    playSfx('click');
    this.endTurnArmed = false;
    this.selected = next.id;
    this.mode = 'move';
    this.message = '';
    this.render();
  }

  private tryEndTurn() {
    if (this.busy || this.combat.outcome() !== 'ongoing') return;
    if (this.deploying) {
      this.beginBattle();
      return;
    }
    const stillReady = this.combat.order().some((u) => u.side === 'party' && (!u.moved || (!u.acted && !u.status?.dazed)));
    if (stillReady && !this.endTurnArmed) {
      this.endTurnArmed = true;
      this.message = 'Units still have actions — press E or Space again to end turn.';
      playSfx('click');
      this.render();
      return;
    }
    this.endTurnArmed = false;
    this.endTurn();
  }

  private onKey(e: KeyboardEvent) {
    const target = e.target as HTMLElement | null;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
    if (e.key === 'l' || e.key === 'L') {
      e.preventDefault();
      this.toggleLog();
      return;
    }
    if (e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      this.toggleDanger();
      return;
    }
    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      this.zoom(1);
      return;
    }
    if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      this.zoom(-1);
      return;
    }
    if (this.finished || this.busy || this.combat.outcome() !== 'ongoing') return;

    if (e.key === 'Tab') {
      e.preventDefault();
      this.cycleUnit(e.shiftKey ? -1 : 1);
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      this.endTurnArmed = false;
      if (this.mode !== 'move') this.chooseMode(this.mode);
      else if (this.selected) { this.selected = null; this.message = ''; this.render(); }
      else if (this.logOpen) this.toggleLog();
      return;
    }
    if (e.key === 'm' || e.key === 'M') {
      if (this.mode !== 'move' && this.selected) {
        this.endTurnArmed = false;
        this.chooseMode(this.mode);
      }
      return;
    }
    if (e.key === 'u' || e.key === 'U') {
      e.preventDefault();
      this.undoMove();
      return;
    }
    if (e.key === 'e' || e.key === 'E' || e.key === ' ') {
      e.preventDefault();
      this.tryEndTurn();
      return;
    }
    if (!this.deploying && this.selected && e.key >= '1' && e.key <= '9') {
      const sel = this.combat.order().find((u) => u.id === this.selected);
      if (!sel) return;
      const action = this.allActions(sel)[Number(e.key) - 1];
      if (action) this.chooseMode(action);
    }
  }

  /** Tiles with something standing on them. */
  private occupied(): Standing[] {
    return [
      ...this.combat.units.filter((u) => u.hp > 0 || u.downed).map((u) => ({ ...u.pos, tall: hasSprite(this, artOf(u)) && artOf(u) !== 'rat' })),
      ...this.combat.props.map((p) => p.pos),
    ];
  }

  private facingFor(u: Unit): Facing {
    // The party starts on the left looking right, the enemies the other way round.
    return this.facing.get(u.id) ?? (u.side === 'party' ? 'south-east' : 'north-west');
  }

  /** A figure of the unit that can be moved about on its own. */
  private figure(u: Unit, at: Point) {
    const who = artOf(u);
    if (hasSprite(this, who)) {
      const image = standingSprite(this, who, this.facingFor(u), at);
      const tint = tintOf(u);
      return tint ? image.setTint(tint) : image;
    }
    const g = this.add.graphics().setPosition(at.x, at.y + 2);
    drawUnit(g, { x: 0, y: 0 }, u.side === 'party' ? COLOR.party : COLOR.enemy, 1);
    return g;
  }

  /** Walk the unit's sprite along its steps. */
  private walk(u: Unit, from: Pos, path: Pos[], done: () => void) {
    this.walking = u.id;
    const who = artOf(u);
    const sprite = walkingSprite(this, who, this.center(from));
    const tint = tintOf(u);
    if (tint) sprite.setTint(tint);
    const step = (i: number, at: Pos) => {
      if (i === path.length) {
        sprite.destroy();
        this.walking = null;
        done();
        return;
      }
      const next = path[i];
      const facing = facingOf(at, next);
      this.facing.set(u.id, facing);
      playWalk(sprite.setDepth(Math.max(depthOf(at, 2), depthOf(next, 2))), who, facing);
      sprite.anims.timeScale = this.speed;
      playSfx('step');
      const to = this.center(next);
      this.tweens.add({ targets: sprite, x: to.x, y: to.y + 2, duration: STEP_MS, onComplete: () => step(i + 1, next) });
    };
    step(0, from);
  }

  private snapshot(): Stage {
    return new Map(this.combat.units.map((u) => [u.id, { pos: { ...u.pos }, hp: u.hp, status: { ...u.status }, prone: u.prone, downed: u.downed }]));
  }

  /** Show what the rules just did, one thing after another, starting from how the board looked. */
  private play(before: Stage) {
    const list = this.combat.takeFx();
    if (!list.length) return this.render();
    this.stage = before;
    const next = (i: number) => {
      if (i === list.length) {
        this.stage = null;
        this.render();
        return;
      }
      this.playOne(list[i], () => next(i + 1));
    };
    next(0);
    this.render();
  }

  private burst(at: Point, color: number, count = 8, spread = 20) {
    for (let i = 0; i < count; i++) {
      const size = i % 2 === 0 ? 3 : 4;
      const p = this.add.rectangle(at.x, at.y - 12, size, size, color).setDepth(TOP + 3);
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const r = spread * (0.45 + Math.random() * 0.55);
      this.tweens.add({
        targets: p,
        x: at.x + Math.cos(a) * r,
        y: at.y - 12 + Math.sin(a) * r - 8,
        alpha: 0,
        duration: 240 + Math.floor(Math.random() * 120),
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  private playOne(f: Fx, done: () => void) {
    const stage = this.stage!;
    const after = (ms: number) => this.time.delayedCall(ms, done);
    if (f.type === 'move' || f.type === 'slide') {
      const u = this.combat.units.find((x) => x.id === f.id)!;
      const from = f.type === 'move' ? f.path[0] : f.from;
      const to = f.type === 'move' ? f.path[f.path.length - 1] : f.to;
      const arrive = () => {
        stage.get(u.id)!.pos = { ...to };
        this.renderBoard();
        done();
      };
      if (f.type === 'move' && hasSprite(this, artOf(u))) {
        this.walk(u, from, f.path.slice(1), arrive);
      } else {
        // shoved, or no art to animate: glide there
        if (f.type === 'slide') {
          playSfx(!this.combat.grid.passable(to) ? 'fall' : 'shove');
          if (!this.combat.grid.passable(to)) this.addLog(`${this.unitName(u)} fell into the void!`, 'warn');
        }
        this.walking = u.id;
        const body = this.figure(u, this.center(from)).setDepth(Math.max(depthOf(from, 3), depthOf(to, 3)));
        const end = this.center(to);
        this.tweens.add({
          targets: body, x: end.x, y: end.y + 2, duration: f.type === 'slide' ? 180 : STEP_MS * 2, ease: 'Quad.easeOut',
          onComplete: () => { body.destroy(); this.walking = null; arrive(); },
        });
      }
      this.renderBoard();
      return;
    }
    if (f.type === 'shot') {
      playSfx('shot');
      const a = this.center(f.from);
      const b = this.center(f.to);
      const bottle = this.add.circle(a.x, a.y - 24, 4, 0xffb347).setStrokeStyle(2, 0x3a1d00).setDepth(TOP + 3);
      // a lob: up on the way out, down on the way in
      const flight = { t: 0 };
      this.tweens.add({
        targets: flight, t: 1, duration: 320,
        onUpdate: () => bottle.setPosition(a.x + (b.x - a.x) * flight.t, a.y - 24 + (b.y - a.y) * flight.t - Math.sin(flight.t * Math.PI) * 30),
        onComplete: () => { bottle.destroy(); done(); },
      });
      return;
    }
    const at = this.center(f.pos);
    if (f.type === 'splash') {
      playSfx('splash');
      const ring = this.add.ellipse(at.x, at.y, 16, 8).setStrokeStyle(2, 0x9ed8ff).setDepth(TOP + 2);
      this.tweens.add({ targets: ring, scaleX: 4, scaleY: 4, alpha: 0, duration: 350, onComplete: () => ring.destroy() });
      this.burst(at, 0x74c0fc, 8, 22);
      after(150);
      return;
    }
    if (f.type === 'blast') {
      playSfx('blast');
      this.cameras.main.shake(130, 0.0055, true);
      const flame = this.add.ellipse(at.x, at.y - 6, 22, 12, 0xff7b29, 0.85).setStrokeStyle(2, 0xffe066).setDepth(TOP + 2);
      this.tweens.add({ targets: flame, scaleX: 2.6, scaleY: 2.6, alpha: 0, duration: 280, onComplete: () => flame.destroy() });
      this.burst(at, 0xff922b, 12, 26);
      this.addLog('Barrel explosion!', 'warn');
      this.renderBoard();
      after(120);
      return;
    }
    const rise = (s: string, color: string) => {
      const t = this.add.text(at.x, at.y - 30, s, { fontFamily: FONT, fontSize: '14px', fontStyle: 'bold', color, stroke: '#101216', strokeThickness: 3, resolution: 3 }).setOrigin(0.5).setDepth(TOP + 3).setScale(0.7);
      this.tweens.add({
        targets: t,
        scale: 1.15,
        duration: 110,
        ease: 'Back.easeOut',
        onComplete: () => {
          if (!t.active) return;
          this.tweens.add({ targets: t, y: t.y - 26, alpha: 0, duration: 700, ease: 'Quad.easeIn', onComplete: () => t.destroy() });
        },
      });
    };
    if (f.type === 'note') {
      const unit = this.combat.units.find((x) => x.id === f.id);
      const who = unit ? this.unitName(unit) : '';
      let col = '#ffe08a';
      if (f.text === 'Knocked down') { playSfx('slip'); col = '#ffd43b'; this.burst(at, 0xffd43b, 6, 16); }
      else if (f.text === 'Miss') col = '#ced4da';
      else if (f.text === 'Critical!') { col = '#ffd43b'; this.cameras.main.shake(100, 0.004, true); this.burst(at, 0xffd43b, 8, 20); }
      else if (f.text === 'Reflected') { playSfx('reflect'); col = '#a5d8ff'; this.burst(at, 0xa5d8ff, 6, 16); }
      else if (f.text === 'Steam!') { playSfx('steam'); col = '#e9ecef'; this.burst(at, 0xe9ecef, 8, 20); }
      else if (f.text === 'Slam!') { col = '#ffd43b'; this.cameras.main.shake(100, 0.004, true); this.burst(at, 0xd8a373, 8, 20); }
      else if (f.text.startsWith('+') || f.text === 'Cleansed') { col = '#8ce99a'; this.burst(at, 0x6ee08a, 8, 18); }
      else if (f.text === 'On fire') { col = '#ff922b'; this.burst(at, 0xff7b29, 7, 18); }
      else if (f.text === 'Poisoned') { col = '#6ee08a'; this.burst(at, 0x6ee08a, 7, 18); }
      else if (f.text === 'Dazed') { col = '#ffe066'; this.burst(at, 0xffe066, 7, 18); }
      rise(f.text, col);
      this.addLog(who ? `${who}: ${f.text}` : f.text, f.text.startsWith('+') || f.text === 'Cleansed' ? 'heal' : 'warn');
      after(200);
      return;
    }
    const targetUnit = this.combat.units.find((x) => x.id === f.id)!;
    const now = stage.get(f.id)!;
    playSfx('hit');
    now.hp = Math.max(0, now.hp - f.amount);
    rise(`-${f.amount}`, '#ff8a7a');
    this.addLog(`${this.unitName(targetUnit)} took ${f.amount} dmg${now.hp === 0 ? ' (KO!)' : ''}`, 'hit');
    const flash = this.add.circle(at.x, at.y - 16, 10, 0xffffff, 0.9).setDepth(TOP + 2);
    this.tweens.add({ targets: flash, scale: 2.2, alpha: 0, duration: 200, onComplete: () => flash.destroy() });
    this.burst(at, 0xff8a7a, 6, 16);
    if (now.hp === 0) {
      this.cameras.main.shake(120, 0.0045, true);
      this.burst(at, 0xffe08a, 10, 24);
      rise('KO!', '#ffd43b');
    }
    this.renderBoard();
    const hitSprite = this.unitSprites.get(f.id)?.img;
    if (hitSprite?.active) {
      const baseTint = tintOf(targetUnit);
      hitSprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      this.time.delayedCall(100, () => {
        if (!hitSprite.active) return;
        if (baseTint) hitSprite.setTint(baseTint).setTintMode(Phaser.TintModes.MULTIPLY);
        else hitSprite.clearTint();
      });
      const rx = hitSprite.x;
      this.tweens.add({ targets: hitSprite, x: rx + (Math.random() < 0.5 ? -4 : 4), duration: 55, yoyo: true, ease: 'Quad.easeOut' });
    }
    after(260);
  }

  private tileAt(pointer: Phaser.Input.Pointer): Pos | null {
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    return pickTile(this.ground, world, this.origin, this.occupied());
  }

  /** The tile under the pointer, looking past the figures standing in front of it. */
  private groundAt(pointer: Phaser.Input.Pointer): Pos | null {
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    return pickTile(this.ground, world, this.origin, []);
  }

  private dragUnit(id: string, pointer: Phaser.Input.Pointer) {
    const u = this.combat.order().find((x) => x.id === id);
    if (!u || !this.press) return;
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const started = !this.press.dragged;
    this.press.dragged = true;
    if (started) {
      this.selected = id;
      this.mode = 'move';
      this.message = this.deploying ? 'Drop on a gold tile.' : 'Drop on a purple tile.';
      const who = artOf(u);
      if (hasSprite(this, who)) this.carry = standingSprite(this, who, this.facingFor(u), world);
      else {
        const g = this.add.graphics();
        drawUnit(g, { x: 0, y: 0 }, COLOR.party, 1);
        this.carry = g;
      }
      this.carry.setDepth(TOP + 2).setAlpha(0.85);
    }
    this.carry?.setPosition(world.x, world.y + 2);
    this.hovered = this.groundAt(pointer);
    if (started) this.render();
    else this.renderBoard();
  }

  private drop(id: string, to: Pos | null) {
    this.carry?.destroy();
    this.carry = null;
    const u = this.combat.order().find((x) => x.id === id);
    this.message = '';
    if (u && to && (to.x !== u.pos.x || to.y !== u.pos.y)) {
      const from = { ...u.pos };
      const r = this.deploying ? this.combat.deploy(id, to) : this.combat.move(id, to);
      // placed units keep facing the enemy side; moved ones face where they went
      if (!r.ok) this.message = `Can't: ${r.error}`;
      else {
        playSfx('step');
        if (!this.deploying) this.facing.set(id, facingOf(from, to));
      }
    }
    this.render();
  }

  private hover(p: Pos | null) {
    if (p?.x === this.hovered?.x && p?.y === this.hovered?.y) return;
    this.hovered = p;
    this.renderInfo();
    this.renderForecast();
    if (this.combat.outcome() === 'ongoing') this.renderBoard();
  }

  private beginBattle() {
    playSfx('turn');
    this.deploying = false;
    this.selected = null;
    this.message = 'Pick one of your units.';
    this.render();
  }

  private chooseMode(action: string) {
    if (this.busy || this.deploying || this.combat.outcome() !== 'ongoing' || !this.selected) return;
    playSfx('click');
    this.endTurnArmed = false;
    const why = this.mode === action ? null : this.combat.whyNot(this.selected, action);
    if (why) this.message = `${this.actionName(action)}: ${why}`;
    else {
      this.mode = this.mode === action ? 'move' : action;
      this.message = this.mode === 'move' ? '' : `${this.actionName(action)}: pick a target (Esc cancels)`;
    }
    this.render();
  }

  private undoMove() {
    if (this.deploying || this.busy || !this.selected || !this.combat.undoMove(this.selected).ok) return;
    playSfx('step');
    this.endTurnArmed = false;
    this.mode = 'move';
    this.message = '';
    this.render();
  }

  private endTurn() {
    if (this.deploying || this.busy || this.combat.outcome() !== 'ongoing') return;
    playSfx('turn');
    this.endTurnArmed = false;
    const before = this.snapshot();
    this.combat.endPartyTurn();
    this.checkUnlockEvents();
    this.addLog(`Turn ${this.combat.turn}`);
    this.mode = 'move';
    if (this.selected && !this.combat.order().some((u) => u.id === this.selected)) this.selected = null;
    this.message = 'Enemy turn done.';
    this.play(before);
  }

  private onTile(pointer: Phaser.Input.Pointer) {
    const c = this.combat;
    if (this.busy || c.outcome() !== 'ongoing') return;
    const t = this.tileAt(pointer);
    if (!t) return;
    const here = c.at(t);
    this.endTurnArmed = false;
    if (this.selected && this.mode !== 'move') {
      const actor = c.order().find((u) => u.id === this.selected);
      const before = this.snapshot();
      const actionUsed = this.actionName(this.mode);
      const r = c.act(this.selected, this.mode, t);
      if (r.ok && actor && (actor.pos.x !== t.x || actor.pos.y !== t.y)) this.facing.set(actor.id, facingOf(actor.pos, t));
      this.message = r.ok ? `${actionUsed}!` : `Can't: ${r.error}`;
      if (r.ok) {
        if (actor) this.addLog(`${this.unitName(actor)} used ${actionUsed}`);
        this.checkUnlockEvents();
        this.mode = 'move';
        const sp = actor ? this.unitSprites.get(actor.id)?.img : undefined;
        if (sp?.active && actor && (actor.pos.x !== t.x || actor.pos.y !== t.y)) {
          this.stage = before;
          this.renderBoard();
          const lungeImg = this.unitSprites.get(actor.id)?.img;
          if (lungeImg?.active) {
            const fromPt = this.center(actor.pos);
            const toPt = this.center(t);
            const len = Math.hypot(toPt.x - fromPt.x, toPt.y - fromPt.y) || 1;
            this.tweens.add({
              targets: lungeImg,
              x: lungeImg.x + ((toPt.x - fromPt.x) / len) * 10,
              y: lungeImg.y + ((toPt.y - fromPt.y) / len) * 10,
              duration: 60,
              yoyo: true,
              ease: 'Quad.easeOut',
              onComplete: () => this.play(before),
            });
            this.renderHud();
            return;
          }
        }
        return this.play(before);
      }
    } else if (here && here.side === 'party') {
      playSfx('click');
      this.selected = here.id;
      this.message = '';
    } else if (this.selected && this.deploying) {
      const r = c.deploy(this.selected, t);
      if (r.ok) playSfx('step');
      this.message = r.ok ? '' : `Can't: ${r.error}`;
    } else if (this.selected) {
      const mover = c.order().find((u) => u.id === this.selected);
      const from = mover && { ...mover.pos };
      const others = [...c.order().filter((u) => u !== mover).map((u) => u.pos), ...c.props.map((p) => p.pos)];
      const r = c.move(this.selected, t);
      this.message = r.ok ? '' : `Can't: ${r.error}`;
      if (r.ok) {
        if (mover && from && hasSprite(this, artOf(mover))) this.walk(mover, from, c.grid.path(from, t, others), () => this.render());
        else playSfx('step');
      }
    }
    this.render();
  }

  private render() {
    this.renderBoard();
    this.renderHud();
    this.renderInfo();
    this.renderForecast();
  }

  private renderBoard() {
    const c = this.combat;
    const g = this.gfx;
    g.clear();
    this.dynamic.forEach((o) => o.destroy());
    this.dynamic = [];
    this.unitSprites.clear();
    const theme = session.run.theme;
    const floor = THEMES[theme].color;
    const counts = blockCounts(theme);
    const layer = (p: Pos, n: number) => {
      const o = this.add.graphics().setDepth(depthOf(p, n));
      this.dynamic.push(o);
      return o;
    };
    const label = (x: number, y: number, s: string, color: string) => {
      const t = this.add.text(x, y, s, { fontFamily: FONT, fontSize: '14px', fontStyle: 'bold', color, stroke: '#101216', strokeThickness: 3, resolution: 3 });
      this.dynamic.push(t.setOrigin(0.5).setDepth(TOP + 1));
    };

    const structures: { p: Pos; image: Phaser.GameObjects.Image }[] = [];
    c.grid.tiles.forEach((row, y) =>
      row.forEach((t, x) => {
        if (t.kind === 'void') return;
        const p = { x, y };
        const at = this.center(p);
        if (counts) this.dynamic.push(blockImage(this, theme, blockFrame(t.kind, p, t.height, counts)!, at).setDepth(depthOf(p, 0)));
        else drawBlock(layer(p, 0), at, t.kind, t.kind === 'floor' ? floor : COLOR[t.kind], t.height);
        if (t.kind === 'wall' && theme === 'docks') {
          const image = structureImage(this, p, at, session.run.landmark).setDepth(depthOf(p, 2));
          this.dynamic.push(image);
          structures.push({ p, image });
        } else if (t.kind === 'wall' && this.textures.exists('prop:roof')) {
          this.dynamic.push(this.add.image(at.x, at.y + 16, 'prop:roof').setOrigin(0.5, 1).setDepth(depthOf(p, 2)));
        }
      }),
    );
    if (theme === 'docks') drawDeckGrounding(this, this.ground, this.origin, this.dynamic);
    // Highlights lie on their tile: outline and fill share its depth, so a block in front hides both.
    const mark = (p: Pos) => layer(p, 1);

    const sel = this.selected ? c.order().find((u) => u.id === this.selected) : undefined;
    if (!this.stage && (sel || this.deploying)) {
      const tiles = this.deploying ? c.deployZone() : this.mode === 'move' ? c.moveTargets(sel!.id) : c.actTargets(sel!.id, this.mode);
      const color = this.deploying ? COLOR.select : this.mode === 'move' ? COLOR.move : COLOR.target;
      tiles.forEach((p) => {
        mark(p).fillStyle(color, this.deploying ? 0.3 : 0.5).fillPoints(diamond(this.center(p), 4), true)
          .lineStyle(1, color, 0.9).strokePoints(diamond(this.center(p), 6), true);
      });
      if (sel) mark(sel.pos).lineStyle(3, COLOR.select, 1).strokePoints(diamond(this.center(sel.pos), 4), true);
      // while dragging, outline where the unit would land
      if (this.carry && this.hovered && tiles.some((p) => p.x === this.hovered!.x && p.y === this.hovered!.y)) {
        mark(this.hovered).lineStyle(3, 0xffffff, 1).strokePoints(diamond(this.center(this.hovered), 3), true);
      }
    }

    const preview = this.activePreview();
    if (preview) {
      for (const p of preview.blasts) {
        mark(p).fillStyle(0xff6a24, 0.45).fillPoints(diamond(this.center(p), 3), true)
          .lineStyle(2, 0xffe066, 0.95).strokePoints(diamond(this.center(p), 3), true);
      }
      for (const p of preview.splashes) {
        mark(p).fillStyle(0x5bc0ff, 0.38).fillPoints(diamond(this.center(p), 3), true)
          .lineStyle(2, 0xb5e6ff, 0.9).strokePoints(diamond(this.center(p), 3), true);
      }
      for (const h of preview.hits) {
        const fromPt = this.center(h.from);
        if (h.movedTo) {
          const toPt = this.center(h.movedTo);
          arrow(g, fromPt.x, fromPt.y - 6, toPt.x, toPt.y - 6, 0xffc857);
          mark(h.movedTo).lineStyle(2, 0xffc857, 0.95).strokePoints(diamond(toPt, 4), true);
        }
        const parts: string[] = [];
        if (h.voidFall) parts.push('VOID!');
        else if (h.killed) parts.push('KILL!');
        else if (h.hpDelta < 0) parts.push(`${h.hpDelta}`);
        else if (h.hpDelta > 0) parts.push(`+${h.hpDelta} HP`);
        if (h.notes.includes('Slam!')) parts.push('SLAM');
        if (h.notes.includes('Steam!')) parts.push('STEAM');
        if (h.notes.includes('Cleansed')) parts.push('CLEANSE');
        if (h.notes.includes('Knocked down')) parts.push('PRONE');
        for (const st of h.addedStatuses) parts.push(`+${STATUS[st].tag}`);
        if (parts.length) {
          const col = h.hpDelta > 0 ? '#8df08a' : h.side === 'party' && (h.hpDelta < 0 || h.killed) ? '#ff5555' : h.killed ? '#ff7070' : '#ffe08a';
          label(fromPt.x, fromPt.y - 46, parts.join(' '), col);
        }
      }
    }

    c.props.forEach((p) => {
      drawShadow(layer(p.pos, 2), this.center(p.pos));
      if (p.kind === 'civilian') {
        // placeholder figure until civilian art exists
        const at = this.center(p.pos);
        layer(p.pos, 2).fillStyle(COLOR.civilian, 1).fillEllipse(at.x, at.y - 14, 12, 18).lineStyle(2, 0x101216, 1).strokeEllipse(at.x, at.y - 14, 12, 18);
        return;
      }
      const image = theme === 'docks' ? docksPropImage : propImage;
      this.dynamic.push(image(this, p.kind, this.center(p.pos)).setDepth(depthOf(p.pos, 2)));
    });

    // how far the hovered enemy can strike, unless an action is being aimed
    const enemy = !this.stage && this.mode === 'move' && this.hovered ? c.at(this.hovered) : undefined;
    if (enemy?.side === 'enemy') {
      c.reachOf(enemy.id).forEach((p) => {
        mark(p).fillStyle(COLOR.intent, 0.2).fillPoints(diamond(this.center(p), 3), true)
          .lineStyle(1, COLOR.intent, 0.8).strokePoints(diamond(this.center(p), 3), true);
      });
    }
    if (this.danger && !this.stage) {
      c.danger().forEach((p) => {
        mark(p).fillStyle(COLOR.intent, 0.16).fillPoints(diamond(this.center(p), 3), true)
          .lineStyle(1, COLOR.intent, 0.6).strokePoints(diamond(this.center(p), 3), true);
      });
    }
    // where a Shover's hit would leave the selected unit, when the pointer rests on the Shover
    const shover = !this.stage && this.hovered && this.selected ? c.at(this.hovered) : undefined;
    const pushedTo = shover?.side === 'enemy' ? c.foeOdds(shover.id, this.selected!)?.push : null;
    if (pushedTo) {
      const from = c.order().find((x) => x.id === this.selected)!.pos;
      arrow(g, this.center(from).x, this.center(from).y - 6, this.center(pushedTo).x, this.center(pushedTo).y - 6, COLOR.intent, 3);
    }
    // last, so the dashes lie over any fill on the same tile
    c.warnings.forEach((p) => dashedDiamond(mark(p), this.center(p), COLOR.warn));
    // reinforcements arriving next turn
    c.incoming.forEach((p) => dashedDiamond(mark(p), this.center(p), COLOR.warn));
    // Escape: the tiles to get everyone onto
    if (c.goal.kind === 'escape') c.goal.tiles.forEach((p) => dashedDiamond(mark(p), this.center(p), COLOR.exit));

    const occupied = this.occupied();
    // while playing back, draw everyone as they were up to this point
    const units = (this.stage ? c.units.map((u) => ({ ...u, ...this.stage!.get(u.id)! })) : c.units).filter((u) => u.hp > 0 || u.downed);
    // see through a tall structure that stands in front of someone
    structures.forEach(({ p, image }) => {
      if (structureHides(this.ground, p, image.displayHeight - 20, units.map((u) => u.pos), this.origin)) image.setAlpha(0.45);
    });
    units.forEach((u) => {
      const at = this.center(u.pos);
      // spent units fade, and so does the spot a dragged unit is leaving
      const done = !!u.downed || (u.side === 'party' && u.moved && u.acted) || (this.carry !== null && u.id === this.selected);
      const color = u.side === 'party' ? COLOR.party : COLOR.enemy;
      if (u.id === this.walking) return;
      const covered = isCovered(this.ground, u.pos, this.origin, occupied);
      const who = artOf(u);
      const art = hasSprite(this, who);
      if (art) {
        layer(u.pos, 2).fillStyle(0x000000, 0.35).fillEllipse(at.x, at.y + 1, 26, 12);
        const draw = (depth: number, alpha: number) => {
          const img = (this.figure(u, at) as Phaser.GameObjects.Image).setDepth(depth).setAlpha(alpha);
          this.dynamic.push(img);
          return img;
        };
        const primary = draw(depthOf(u.pos, 3), done ? 0.5 : 1);
        this.unitSprites.set(u.id, { img: primary, phase: (u.id.charCodeAt(0) * 1.7 + u.pos.x * 0.9) % (Math.PI * 2), unit: u });
        if (covered) draw(TOP, 0.45);
      } else {
        drawUnit(layer(u.pos, 2), at, color, done ? 0.5 : 1);
        if (covered) drawGhost(g, at, color);
      }
      // Just the HP by default, so labels do not cover the units behind; the name on hover or selection.
      const focus = u.id === this.selected || (this.hovered?.x === u.pos.x && this.hovered?.y === u.pos.y);
      const head = at.y - (art ? (who === 'rat' ? 20 : 56) : 35);
      const width = who === 'rat' ? 18 : 28;
      const bar = this.add.graphics().setDepth(TOP + 1);
      this.dynamic.push(bar);
      bar.fillStyle(0x101216, 0.9).fillRect(at.x - width / 2 - 1, head - 2, width + 2, 5);
      bar.fillStyle(u.side === 'party' ? 0x6ee08a : 0xff6b5c, 1).fillRect(at.x - width / 2, head - 1, hpBarWidth(u.hp, u.maxHp, width), 3);
      const icon = u.role && u.side === 'enemy' ? `${ROLE_ICON[u.role]} ` : '';
      label(at.x, head - 8, focus ? `${icon}${this.unitName(u)} ${u.hp}` : `${icon}${u.hp}`, u.side === 'party' ? '#b8f5c8' : '#ffc0b8');
      const marks = u.downed ? [{ tag: `DOWNED ${u.downed}`, color: '#ff9a8a' }] : [...statuses(u).map((id) => STATUS[id]), ...(u.prone ? [{ tag: 'DOWN', color: '#ffe08a' }] : [])];
      marks.forEach((m, i) => label(at.x, head - 20 - i * 13, m.tag, m.color));
    });
  }

  private activePreview(): ActPreview | null {
    if (this.stage || this.deploying || !this.selected || this.mode === 'move' || !this.hovered) return null;
    return this.combat.previewAct(this.selected, this.mode, this.hovered);
  }

  /** The window about whatever the pointer is over. */
  private renderInfo() {
    const p = this.hovered;
    if (!p) return this.show('info', null);
    const c = this.combat;
    const t = c.grid.tiles[p.y][p.x];
    const u = c.at(p);
    const ground = el('p', { class: 'muted' }, t.kind === 'wall'
      ? 'Building / Cliff — blocks movement & shots, wall slam +2'
      : `${t.kind[0].toUpperCase()}${t.kind.slice(1)}, height ${t.height}`);

    if (!u) {
      return this.show('info', panel('info', null, ground));
    }
    this.show('info', panel('info', this.unitName(u),
      el('p', {}, `${u.level ? `Lv ${u.level}, ` : ''}HP ${u.hp} of ${u.maxHp}`),
      meter(u.hp, u.maxHp, u.side),
      el('dl', { class: 'stats compact' }, ...[
        ['Str', u.str], ['Mag', u.mag], ['Dex', u.dex], ['Spd', u.spd], ['Lck', u.lck], ['Def', u.def], ['Res', u.res],
        ['Mov', u.move ?? (u.side === 'party' ? balance.moveRange : balance.enemyMoveRange)],
      ].flatMap(([k, v]) => [el('dt', {}, String(k)), el('dd', {}, String(v ?? 0))])),
      u.wet || u.prone || statuses(u).length
        ? el('p', { class: 'note' }, [u.wet && 'Wet', u.prone && 'Knocked down', ...statuses(u).map((id) => `${STATUS[id].name} (${u.status![id]})`)].filter(Boolean).join(', '))
        : null,
      u.maims ? el('p', { class: 'muted' }, 'Whoever it fells is left injured.') : null,
      u.range ? el('p', { class: 'muted' }, `Throws up to ${u.range} tiles in a straight line.`) : null,
      u.role && u.side === 'enemy' ? el('p', { class: 'muted' }, ROLE_LINE[u.role]) : null,
      u.type ? el('p', { class: 'muted' }, `${u.type[0].toUpperCase()}${u.type.slice(1)}. Weak to ${WEAK_TO[u.type]}.`) : null,
      u.guards ? el('p', { class: 'muted' }, `Allies beside it take ${balance.guarded} less damage.`) : null,
      u.inflicts ? el('p', { class: 'muted' }, `Its hit leaves you ${STATUS[u.inflicts].name.toLowerCase()}.`) : null,
      u.side === 'enemy' && this.mode === 'move' ? el('p', { class: 'muted' }, 'Red tiles: how far it can strike.') : null,
      this.foeLine(u),
      ground));
  }

  /** What this enemy would do to the selected unit, when the pointer rests on it. */
  private foeLine(foe: Unit) {
    const mine = foe.side === 'enemy' && this.selected ? this.combat.order().find((x) => x.id === this.selected) : undefined;
    if (!mine || mine.side !== 'party') return null;
    const o = this.combat.foeOdds(foe.id, mine.id);
    return el('p', { class: 'note' }, o
      ? `vs ${this.unitName(mine)}: ${o.damage}${o.double ? ' ×2' : ''} dmg, ${o.hit <= 0 || o.hit >= 100 ? o.hit : Math.min(99, Math.max(1, Math.round(o.hit)))}%`
      : `Cannot reach ${this.unitName(mine)}`);
  }

  /** What the aimed action would do to everyone it reaches, before committing to it. */
  private renderForecast() {
    const preview = this.activePreview();
    if (!preview) return this.show('forecast', null);
    const c = this.combat;
    const odds = c.odds(this.selected!, this.mode, this.hovered!);
    // rounding must not promise or rule out a hit that is not certain
    const percent = (n: number) => (n <= 0 || n >= 100 ? n : Math.min(99, Math.max(1, Math.round(n))));
    const chances = odds && [
      `Hit ${percent(odds.hit)}%`,
      odds.crit === null ? '' : `Crit ${odds.crit}%`,
      odds.damage ? `Dmg ${odds.damage}${odds.double ? ' ×2' : ''}` : '',
      odds.effective ? 'Effective' : '',
      odds.flank ? 'Flank' : '',
      odds.guarded ? 'Guarded' : '',
    ].filter(Boolean).join(' · ');
    const rows = preview.hits.map((h) => {
      const u = c.units.find((x) => x.id === h.id)!;
      const harmed = h.hpDelta < 0 || h.killed || h.voidFall || h.addedStatuses.length > 0 || h.notes.includes('Knocked down');
      const notes = new Set([
        h.voidFall ? 'Falls into the void' : h.killed ? 'KO' : h.movedTo ? 'Moved' : '',
        u.hp <= 0 ? 'Gets back up' : '',
        ...h.notes.filter((n) => n !== 'Void!'),
        ...h.addedStatuses.map((id) => STATUS[id].name),
      ]);
      notes.delete('');
      return el('div', { class: h.side === 'party' && harmed ? 'hit ally' : 'hit' },
        el('span', {}, this.unitName(u)),
        el('strong', {}, `HP ${u.hp} → ${Math.max(0, u.hp + h.hpDelta)}`),
        notes.size ? el('span', { class: 'extras' }, [...notes].join(', ')) : null);
    });
    this.show('forecast', panel('forecast', this.actionName(this.mode),
      chances ? el('p', { class: 'odds' }, chances) : null,
      // everything below, collisions and blasts included, waits on that one roll
      odds ? el('p', { class: 'if' }, 'If it hits:') : null,
      ...rows,
      preview.blasts.length ? el('p', { class: 'note' }, 'Barrel explodes') : null,
      rows.length ? null : el('p', { class: 'muted' }, 'No unit is hurt or moved.')));
  }

  /** Every action of the selected unit, always in the same place; one with nothing to be used on says why. */
  private renderBar(sel: Unit | undefined) {
    const c = this.combat;
    if (!sel || this.deploying || c.outcome() !== 'ongoing') return this.show('bar', null);
    this.show('bar', panel('actionbar', null, ...this.allActions(sel).map((id, i) => {
      const why = c.whyNot(sel.id, id);
      const node = el('button', { class: `btn${this.mode === id ? ' active' : why ? ' off' : ''}`, onClick: () => this.chooseMode(id) },
        el('span', {}, i < 9 ? `[${i + 1}] ${this.actionName(id)}` : this.actionName(id)),
        why ? el('span', { class: 'why' }, why) : null);
      if (why) node.setAttribute('aria-disabled', 'true');
      return node;
    })));
  }

  update(time: number, delta: number) {
    if (!this.combat || this.finished) return;
    for (const entry of this.unitSprites.values()) {
      if (!entry.unit.prone && entry.img.active) {
        entry.img.scaleY = 1 + Math.sin(time * 0.004 + entry.phase) * 0.025;
      }
    }
    this.auraTimer += delta;
    if (this.auraTimer >= 420) {
      this.auraTimer = 0;
      for (const entry of this.unitSprites.values()) {
        if (!entry.img.active) continue;
        const st = entry.unit.status;
        if (!st) continue;
        const color = st.burn ? 0xff7b29 : st.poison ? 0x6ee08a : st.dazed ? 0xffe066 : 0;
        if (!color) continue;
        const px = entry.img.x + (Math.random() - 0.5) * 16;
        const py = entry.img.y - 10 - Math.random() * 14;
        const mote = this.add.rectangle(px, py, 3, 3, color).setDepth(TOP + 2);
        this.tweens.add({ targets: mote, y: py - 14, alpha: 0, duration: 450, onComplete: () => mote.destroy() });
      }
    }
  }

  private renderHud() {
    const c = this.combat;
    const sel = this.selected ? c.order().find((u) => u.id === this.selected) : undefined;
    const character = sel && session.run.roster.find((x) => x.id === sel.id);

    const goal = c.goal.kind === 'leader' ? 'Defeat the leader'
      : c.goal.kind === 'survive' ? `Survive: turn ${Math.min(c.turn, c.goal.turns)} of ${c.goal.turns}`
      : c.goal.kind === 'escape' ? 'Escape: everyone to an exit'
      : c.goal.kind === 'rescue' ? `Rescue: ${c.goal.total - c.props.filter((o) => o.kind === 'civilian').length} of ${c.goal.total}`
      : null;
    this.show('turn', panel('turn', this.deploying ? 'Set up' : `Turn ${c.turn}`,
      goal ? el('p', { class: 'text-sm' }, goal) : null,
      el('div', { class: 'hero-meta' },
        el('span', { class: 'pill area' }, `Area ${session.run.area + 1}`),
        el('span', { class: 'muted text-sm' }, [session.run.placeName(), THEMES[session.run.theme].name].filter(Boolean).join(' — ')))));

    const partyUnits = c.order().filter((u) => u.side === 'party');
    this.show('party', partyUnits.length
      ? el('div', { class: 'party-strip' },
          ...partyUnits.map((u) => el('button', {
            class: `party-chip${u.id === this.selected ? ' selected' : ''}`,
            onClick: () => {
              if (this.busy || c.outcome() !== 'ongoing') return;
              playSfx('click');
              this.selected = u.id;
              this.mode = 'move';
              this.message = '';
              this.render();
            },
          },
          picture(portraitUrl(u.sprite ?? u.id), 'chip-face', ''),
          el('div', { class: 'chip-meta' },
            el('div', { class: 'chip-top' },
              el('span', { class: 'truncate' }, this.unitName(u)),
              this.deploying ? null : el('span', { class: 'pips', title: 'Purple: move ready, Gold: action ready' },
                el('span', { class: `pip move${!u.moved ? ' on' : ''}` }),
                el('span', { class: `pip act${!u.acted && !u.status?.dazed ? ' on' : ''}` }))),
            meter(u.hp, u.maxHp, 'party')))))
      : null);

    const badgeList = (u: Unit) => {
      const items: HTMLElement[] = statuses(u).map((id) => el('span', { class: `badge ${id}` }, `${STATUS[id].name} (${u.status![id]})`));
      if (u.wet) items.push(el('span', { class: 'badge wet' }, 'Wet'));
      if (u.prone) items.push(el('span', { class: 'badge prone' }, 'Prone'));
      items.push(...woundBadges(u.injuries ?? [], !!u.fragile));
      return items.length ? el('div', { class: 'badges' }, ...items) : null;
    };

    this.show('unit', sel
      ? panel('unit', null,
          el('div', { class: 'unit-head' },
            picture(portraitUrl(sel.sprite ?? sel.id), 'unit-face', ''),
            el('div', { class: 'unit-title' },
              el('strong', {}, this.unitName(sel)),
              character ? el('span', {}, displayClassName(character)) : null)),
          el('div', { class: 'flex justify-between text-sm' },
            el('span', { class: 'muted' }, 'HP'),
            el('span', { class: 'font-bold' }, `${sel.hp} / ${sel.maxHp}`)),
          meter(sel.hp, sel.maxHp, 'party'),
          this.deploying ? null : el('p', { class: 'text-sm muted mt-1' }, `Move ${sel.moved ? 'used' : 'ready'} · Action ${sel.status?.dazed ? 'dazed' : sel.acted ? 'used' : 'ready'}`),
          badgeList(sel))
      : null);

    this.show('actions', panel('actions', null,
      !this.deploying && !this.busy && sel && c.canUndo(sel.id) ? button('Undo [U]', () => this.undoMove(), { class: 'undo' }) : null,
      this.deploying
        ? button('Begin battle [Space]', () => this.beginBattle(), { class: 'primary end' })
        : button(this.endTurnArmed ? 'Confirm end [E]' : 'End turn [E]', () => this.tryEndTurn(), { class: 'primary end' })));
    this.renderBar(sel);

    this.show('log', this.logOpen
      ? panel('combat-log', 'Combat Log',
          ...this.logEntries.slice(-14).map((e) => {
            const cls = e.tone === 'hit' ? 'text-[#ff9c8a]'
              : e.tone === 'heal' ? 'text-herb'
              : e.tone === 'unlock' ? 'text-brass-bright font-bold'
              : e.tone === 'warn' ? 'text-[#ffe08a]'
              : 'text-muted';
            return el('p', { class: cls }, `T${e.turn}: ${e.text}`);
          }))
      : null);

    this.show('unlock', this.unlockBanner
      ? el('section', { class: `window unlock-banner${this.unlockBanner.unlocked ? ' unlocked' : ''}` },
          el('span', { class: 'badge text-brass-bright border-brass' }, this.unlockBanner.unlocked ? 'CLASS UNLOCKED' : 'PROGRESS'),
          el('span', {}, this.unlockBanner.text))
      : null);

    this.show('toast', this.message ? panel('toast', null, el('p', {}, this.message)) : null);

    const out = c.outcome();
    if (out === 'ongoing' || this.busy) return this.show('result', null);
    if (!this.resultPlayed) {
      this.resultPlayed = true;
      playSfx(out === 'won' ? 'win' : 'lose');
    }
    this.show('result', el('div', { class: 'result' },
      panel('', null,
        el('h1', {}, out === 'won' ? 'Victory!' : 'Defeat'),
        button('Continue', () => {
          if (this.finished) return;
          this.finished = true;
          finishCombat(out);
          this.scene.start('map');
        }, { class: 'primary big' }))));
  }
}
