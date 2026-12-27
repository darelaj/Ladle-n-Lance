import Phaser from 'phaser';
import { displayClassName, liveUnlockUpdates } from '../core/classes';
import type { ActPreview, Combat } from '../core/combat';
import type { Pos } from '../core/grid';
import type { Prop } from '../core/objects';
import type { Fx, Role, StatusId, Unit } from '../core/types';
import { balance } from '../data/balance';
import { ABILITIES } from '../data/bonds';
import { SKILLS } from '../data/classes';
import { WEAK_TO } from '../data/enemies';
import { skyOf } from '../data/sky';
import { THEMES } from '../data/themes';
import { button, el, meter, mount, showLoading, panel } from './dom';
import { blockFrame, depthOf, facingOf, hpBarWidth, isBridgeTile, isCovered, isTileCovered, isoBounds, openZoom, isoCenter, isoOrigin, pickTile, sinkWater, structureHides, waterMask } from './iso';
import type { Facing, Point, Standing } from './iso';
import { dashedDiamond, diamond, drawBlock, drawGhost, drawShadow, drawUnit } from './isoDraw';
import { arrow, className, COLOR, foeKind, RANK_LABEL } from './ui';
import { enemyTurnNumbers, foeChips, forecastChips, splitActions } from './hud';
import { iconImg } from './icons';
import { woundBadges } from './infirmary';
import { finishCombat, session } from './session';
import { playMusic, playSfx } from './audio';
import { hasAnim, hasSprite, loadSprites, playActionAnim, playWalk, standingSprite, walkingSprite } from './sprites';
import { attackFxForAction, classifySlide, prefersReducedMotion, thrownPropKind, voidEdgeTile, wallBumpDir } from './fxPlan';
import type { AttackFxKind } from './fxPlan';

const FX_FILES = import.meta.glob('../../assets/fx/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;
import { facePicture } from './sheet';
import { blockCounts, blockImage, loadTiles, propImage, wellImage } from './tiles';
import { biomeWallImage, docksPropImage, drawBiomeScenery, drawDeckGrounding, drawDocks, hasBiomeWalls, loadScenery, structureImage } from './scenery';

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
const ATTACK_HOLD_MS = 110;
/** Kept apart from the save: it is a setting of this browser, like mute. */
const SPEED_KEY = 'ladle-n-lance-speed';
const kindOf = (u: Unit) => foeKind(u.id);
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
const FONT = '"Ladle Caps", "Pixelify Sans", "Trebuchet MS", sans-serif';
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
  private unitSprites = new Map<string, { img: Phaser.GameObjects.Sprite; phase: number; unit: Unit; animated: boolean }>();
  private parts!: Record<Part, HTMLElement>;
  private hovered: Pos | null = null;
  /** The unit clicked on the board: its full window stays open until another click. */
  private inspect: string | null = null;
  /** Where the pointer is on the page, so the forecast chip sits beside it. */
  private pointer = { x: 0, y: 0 };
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
  private stageProps: Prop[] | null = null;
  private reducedMotion = false;
  private slammedIds = new Set<string>();
  private plungedIds = new Set<string>();
  private lastActionFx: AttackFxKind = 'impact';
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
    return session.run.theme === 'docks' || session.run.theme === 'swamp' ? sinkWater(this.combat.grid) : this.combat.grid;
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
    if (u.id.startsWith('boss')) return 'Boss';
    const rank = u.rank ? `${RANK_LABEL[u.rank]} ` : '';
    return rank + u.id.replace(/^(\D+)(\d+)$/, (_, kind: string, n: string) => `${kind[0].toUpperCase()}${kind.replace(/_/g, ' ').slice(1)} ${n}`);
  };

  preload() {
    this.stopLoading = showLoading(this);
    loadSprites(this);
    loadTiles(this, session.run.theme);
    loadScenery(this, session.run.theme, skyOf(session.run.area).day);
    for (const [path, url] of Object.entries(FX_FILES)) {
      const kind = path.split('/').pop()!.replace('.png', '');
      this.load.spritesheet(`fx:${kind}`, url, { frameWidth: 32, frameHeight: 32 });
    }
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
    this.stageProps = null;
    this.slammedIds.clear();
    this.plungedIds.clear();
    this.reducedMotion = prefersReducedMotion();
    this.auraTimer = 0;
    this.logOpen = false;
    this.logEntries = [{ turn: this.combat.turn, text: 'Battle started.' }];
    this.seenEvents = this.combat.events.length;
    this.unlockBanner = null;
    this.unlockTimer = undefined;
    this.endTurnArmed = false;
    this.gfx = this.add.graphics().setDepth(TOP);
    if (run.theme === 'docks') drawDocks(this, this.combat.grid, this.origin, skyOf(run.area));
    else drawBiomeScenery(this, run.theme, this.combat.grid, this.origin, skyOf(run.area));

    const hud = mount(this, 'hud');
    const names: Part[] = ['turn', 'party', 'zoom', 'info', 'log', 'unlock', 'unit', 'actions', 'forecast', 'toast', 'bar', 'result'];
    this.parts = Object.fromEntries(names.map((n) => [n, el('div', { class: 'empty' })])) as Record<Part, HTMLElement>;
    // the bottom-middle windows stack in one column, so none can cover another
    const docked: Part[] = ['toast', 'bar'];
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

  /** Open showing the whole diorama and board cleanly; zooming in stays available via + / wheel. */
  private frame() {
    const crew = this.combat.order().filter((u) => u.side === 'party').map((u) => this.center(u.pos));
    const middle = (xs: number[]) => (Math.min(...xs) + Math.max(...xs)) / 2;
    const fit = this.fitZoom();
    const zoom = Math.min(openZoom(this.scale.width, fit, MAX_ZOOM), Math.max(1, fit));
    const at = zoom > fit ? { x: middle(crew.map((p) => p.x)) / 2, y: middle(crew.map((p) => p.y)) / 2 } : { x: 0, y: 0 };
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
      const ev = p.event as MouseEvent;
      this.pointer = { x: ev.clientX ?? p.x, y: ev.clientY ?? p.y };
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
      this.unitSprites.clear();
      this.dynamic.length = 0;
      this.facing.clear();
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
    if (e.key === 't' || e.key === 'T') {
      e.preventDefault();
      this.tradePlaces();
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
      const image = standingSprite(this, who, this.facingFor(u), at, u.prone || u.downed ? 'down' : 'idle', this.reducedMotion);
      const tint = tintOf(u);
      return tint ? image.setTint(tint) : image;
    }
    const g = this.add.graphics().setPosition(at.x, at.y + 2);
    drawUnit(g, { x: 0, y: 0 }, u.side === 'party' ? COLOR.party : COLOR.enemy, 1);
    return g;
  }

  /** Walk the unit's sprite along its steps. */
  private walk(u: Unit, from: Pos, path: Pos[], done: () => void) {
    if (this.reducedMotion || !path.length) {
      if (path.length) {
        const prev = path.length >= 2 ? path[path.length - 2] : from;
        this.facing.set(u.id, facingOf(prev, path[path.length - 1]));
        playSfx('step');
      }
      done();
      return;
    }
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
      sprite.anims.timeScale = Math.max(sprite.anims.timeScale, 1) * this.speed;
      playSfx('step');
      const fromPt = this.center(at);
      const to = this.center(next);
      const lean = facing.endsWith('west') ? -3.5 : 3.5;
      const ease = path.length === 1 ? 'Sine.easeInOut' : i === 0 ? 'Sine.easeIn' : i === path.length - 1 ? 'Sine.easeOut' : 'Linear';
      const hop = { t: 0 };
      this.tweens.add({
        targets: hop,
        t: 1,
        duration: Math.round(STEP_MS / this.speed),
        ease,
        onUpdate: () => {
          const arc = Math.sin(hop.t * Math.PI);
          sprite.setPosition(
            fromPt.x + (to.x - fromPt.x) * hop.t,
            fromPt.y + 2 + (to.y - fromPt.y) * hop.t - arc * 5,
          );
          sprite.setScale(1 - arc * 0.05, 1 + arc * 0.06);
          sprite.setAngle(lean * arc);
        },
        onComplete: () => {
          sprite.setScale(1, 1).setAngle(0);
          step(i + 1, next);
        },
      });
    };
    step(0, from);
  }

  private snapshot(): Stage {
    return new Map(this.combat.units.map((u) => [u.id, { pos: { ...u.pos }, hp: u.hp, status: { ...u.status }, prone: u.prone, downed: u.downed }]));
  }

  private snapshotProps(): Prop[] {
    return this.combat.props.map((p) => ({ ...p, pos: { ...p.pos } }));
  }

  private shake(ms: number, intensity: number) {
    if (!this.reducedMotion) this.cameras.main.shake(Math.round(ms / this.speed), intensity, true);
  }

  /** Show what the rules just did, one thing after another, starting from how the board looked. */
  private play(before: Stage, propsBefore?: Prop[]) {
    const list = this.combat.takeFx();
    if (!list.length) return this.render();
    this.stage = before;
    this.stageProps = propsBefore ?? this.snapshotProps();
    this.slammedIds.clear();
    this.plungedIds.clear();
    const next = (i: number) => {
      if (i === list.length) {
        this.stage = null;
        this.stageProps = null;
        this.render();
        return;
      }
      this.playOne(list, i, () => next(i + 1));
    };
    // drawn first: a redraw after the start would wipe the first event's animation
    this.render();
    next(0);
  }

  private playFx(kind: AttackFxKind, at: Point, scale = 1.35) {
    if (this.reducedMotion) return;
    const key = `fx:${kind}`;
    if (!this.textures.exists(key)) return;
    if (!this.anims.exists(key)) {
      this.anims.create({ key, frames: this.anims.generateFrameNumbers(key, {}), frameRate: 14, repeat: 0 });
    }
    const sp = this.add.sprite(at.x, at.y - 16, key).setDepth(TOP + 2).setScale(scale);
    sp.play({ key, timeScale: this.speed });
    sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
  }

  private burst(at: Point, color: number, count = 8, spread = 20) {
    if (this.reducedMotion) return;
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

  /** The unit's attack pose and a short lunge from its tile at `to`; `then` runs after the lunge. False when it has no sprite on the board. */
  private lunge(u: Unit, from: Pos, to: Pos, then: () => void): boolean {
    const img = this.unitSprites.get(u.id)?.img;
    if (!img?.active) return false;
    const fromPt = this.center(from);
    const toPt = this.center(to);
    const len = Math.hypot(toPt.x - fromPt.x, toPt.y - fromPt.y) || 1;
    const hasAtk = playActionAnim(img, artOf(u), 'attack', this.facingFor(u), this.speed, this.reducedMotion);
    this.tweens.add({
      targets: img,
      x: img.x + ((toPt.x - fromPt.x) / len) * 11,
      y: img.y + ((toPt.y - fromPt.y) / len) * 11,
      duration: Math.round((hasAtk ? 120 : 65) / this.speed),
      hold: Math.round((hasAtk ? 70 : 0) / this.speed),
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: then,
    });
    return true;
  }

  private playOne(list: Fx[], index: number, done: () => void) {
    const f = list[index];
    const stage = this.stage!;
    const after = (ms: number) => (this.reducedMotion ? done() : this.time.delayedCall(ms, done));
    if (f.type === 'move') {
      const u = this.combat.units.find((x) => x.id === f.id)!;
      const from = f.path[0];
      const to = f.path[f.path.length - 1];
      const arrive = () => {
        stage.get(u.id)!.pos = { ...to };
        this.renderBoard();
        done();
      };
      if (hasSprite(this, artOf(u))) {
        this.walk(u, from, f.path.slice(1), arrive);
      } else if (this.reducedMotion || f.path.length <= 1) {
        if (f.path.length > 1) playSfx('step');
        arrive();
      } else {
        // Step tile-by-tile smoothly with continuous stride and walk animation.
        this.walking = u.id;
        const body = this.figure(u, this.center(from));
        const whoArt = artOf(u);
        const steps = f.path.slice(1);
        const step = (k: number, atPos: Pos) => {
          if (k === steps.length) {
            body.destroy();
            this.walking = null;
            arrive();
            return;
          }
          const next = steps[k];
          const facing = facingOf(atPos, next);
          this.facing.set(u.id, facing);
          body.setDepth(Math.max(depthOf(atPos, 3), depthOf(next, 3)));
          if (body instanceof Phaser.GameObjects.Sprite && hasSprite(this, whoArt)) {
            playWalk(body, whoArt, facing);
            body.anims.timeScale = Math.max(body.anims.timeScale, 1) * this.speed;
          }
          playSfx('step');
          const fromPt = this.center(atPos);
          const pt = this.center(next);
          const ease = steps.length === 1 ? 'Sine.easeInOut' : k === 0 ? 'Sine.easeIn' : k === steps.length - 1 ? 'Sine.easeOut' : 'Linear';
          const hop = { t: 0 };
          this.tweens.add({
            targets: hop,
            t: 1,
            duration: Math.round(STEP_MS / this.speed),
            ease,
            onUpdate: () => {
              const arc = Math.sin(hop.t * Math.PI);
              body.setPosition(
                fromPt.x + (pt.x - fromPt.x) * hop.t,
                fromPt.y + 2 + (pt.y - fromPt.y) * hop.t - arc * 4.5,
              );
            },
            onComplete: () => step(k + 1, next),
          });
        };
        step(0, from);
      }
      this.renderBoard();
      return;
    }
    if (f.type === 'slide') {
      const u = this.combat.units.find((x) => x.id === f.id)!;
      const c = this.combat;
      const plan = classifySlide(
        list,
        index,
        (p) => this.ground.heightAt(p),
        (p) => (c.grid.inBounds(p) ? c.grid.tiles[p.y][p.x].kind : 'void'),
      );
      const arrive = () => {
        const entry = stage.get(u.id)!;
        entry.pos = { ...f.to };
        if (plan.voidFall) entry.hp = 0;
        this.renderBoard();
        done();
      };
      if (this.reducedMotion) {
        playSfx(plan.voidFall ? 'fall' : plan.waterPlunge ? 'splash' : 'shove');
        if (plan.wallSlam) this.slammedIds.add(f.id);
        if (plan.voidFall) {
          this.plungedIds.add(f.id);
          this.addLog(`${this.unitName(u)} fell into the void!`, 'warn');
        }
        arrive();
        return;
      }
      this.walking = u.id;
      const body = this.figure(u, this.center(f.from)).setDepth(Math.max(depthOf(f.from, 3), depthOf(f.to, 3)));
      const finish = () => {
        body.destroy();
        this.walking = null;
        arrive();
      };
      const afterSteps = () => {
        if (plan.voidFall) {
          this.plungedIds.add(f.id);
          playSfx('fall');
          this.addLog(`${this.unitName(u)} fell into the void!`, 'warn');
          const edge = voidEdgeTile(
            f.to,
            (p) => c.grid.inBounds(p),
            (p) => c.grid.tiles[p.y][p.x].kind === 'void',
            f.from,
          );
          const edgePt = isoCenter(edge, this.ground.heightAt(f.to), this.origin);
          this.tweens.add({
            targets: body,
            x: edgePt.x,
            y: edgePt.y + 2,
            duration: 95,
            ease: 'Quad.easeIn',
            onComplete: () => {
              this.tweens.add({
                targets: body,
                y: edgePt.y + 54,
                scale: 0.35,
                alpha: 0,
                angle: edgePt.x >= this.center(f.to).x ? 24 : -24,
                duration: 240,
                ease: 'Quad.easeIn',
                onComplete: finish,
              });
            },
          });
          return;
        }
        if (plan.wallSlam) {
          this.slammedIds.add(f.id);
          const dir = wallBumpDir(
            f.to,
            (p) => c.grid.tiles[p.y][p.x].kind,
            (p) => c.grid.inBounds(p),
            f.from,
          );
          const endPt = this.center(f.to);
          const wallPt = dir ? this.center({ x: f.to.x + dir.x, y: f.to.y + dir.y }) : { x: endPt.x, y: endPt.y - 8 };
          const dx = Math.sign(wallPt.x - endPt.x) * 9;
          const dy = Math.sign(wallPt.y - endPt.y) * 6;
          this.tweens.add({
            targets: body,
            x: endPt.x + dx,
            y: endPt.y + 2 + dy,
            duration: 45,
            ease: 'Quad.easeIn',
            onComplete: () => {
              this.shake(95, 0.004);
              this.burst(endPt, 0xd8a373, 7, 16);
              this.tweens.add({
                targets: body,
                x: endPt.x,
                y: endPt.y + 2,
                duration: 90,
                ease: 'Back.easeOut',
                onComplete: finish,
              });
            },
          });
          return;
        }
        if (plan.waterPlunge) {
          const endPt = this.center(f.to);
          playSfx('splash');
          for (let r = 0; r < 2; r++) {
            const ring = this.add.ellipse(endPt.x, endPt.y, 16, 8).setStrokeStyle(2, 0x9ed8ff).setDepth(TOP + 2);
            this.tweens.add({ targets: ring, scaleX: 3.6 + r, scaleY: 3.6 + r, alpha: 0, delay: r * 70, duration: 300, onComplete: () => ring.destroy() });
          }
          this.burst(endPt, 0x74c0fc, 10, 22);
          this.tweens.add({
            targets: body,
            y: endPt.y + 9,
            duration: 105,
            yoyo: true,
            ease: 'Quad.easeOut',
            onComplete: finish,
          });
          return;
        }
        finish();
      };
      if (!plan.steps.length) {
        afterSteps();
        this.renderBoard();
        return;
      }
      playSfx('shove');
      const stepSlide = (k: number, atPos: Pos) => {
        if (k === plan.steps.length) {
          afterSteps();
          return;
        }
        const next = plan.steps[k];
        const drop = plan.stepDrops[k];
        const fromPt = this.center(atPos);
        const toPt = this.center(next);
        body.setDepth(Math.max(depthOf(atPos, 3), depthOf(next, 3)));
        if (drop > 0) {
          const flight = { t: 0 };
          this.tweens.add({
            targets: flight,
            t: 1,
            duration: 155,
            ease: 'Quad.easeIn',
            onUpdate: () => {
              const x = fromPt.x + (toPt.x - fromPt.x) * flight.t;
              const y = fromPt.y + (toPt.y - fromPt.y) * flight.t - Math.sin(flight.t * Math.PI) * 10;
              body.setPosition(x, y + 2);
            },
            onComplete: () => {
              if (drop > balance.safeDrop) {
                playSfx('fall');
                this.shake(70, 0.003);
              }
              this.burst(toPt, 0xd8a373, 6, 14);
              stepSlide(k + 1, next);
            },
          });
        } else {
          this.tweens.add({
            targets: body,
            x: toPt.x,
            y: toPt.y + 2,
            duration: 110,
            ease: 'Quad.easeOut',
            onComplete: () => stepSlide(k + 1, next),
          });
        }
      };
      stepSlide(0, f.from);
      this.renderBoard();
      return;
    }
    if (f.type === 'attack') {
      const u = this.combat.units.find((x) => x.id === f.id)!;
      if (f.from.x !== f.to.x || f.from.y !== f.to.y) this.facing.set(u.id, facingOf(f.from, f.to));
      this.renderBoard();
      // the lunge is over before a four-frame attack is: hold the pose until its last frame has shown
      if (this.reducedMotion || !this.lunge(u, f.from, f.to, () => after(ATTACK_HOLD_MS))) done();
      return;
    }
    if (f.type === 'shot') {
      playSfx('shot');
      const kind = thrownPropKind(this.stageProps ?? [], f.from);
      if (kind !== 'shot' && this.stageProps) {
        const idx = this.stageProps.findIndex((p) => p.pos.x === f.from.x && p.pos.y === f.from.y && p.kind === kind);
        if (idx >= 0) {
          this.stageProps.splice(idx, 1);
          this.renderBoard();
        }
      }
      if (this.reducedMotion) {
        done();
        return;
      }
      const a = this.center(f.from);
      const b = this.center(f.to);
      if (kind !== 'shot') {
        const image = session.run.theme === 'docks' ? docksPropImage : propImage;
        const propImg = image(this, kind, a, session.run.theme, f.from.x * 7 + f.from.y * 13).setDepth(TOP + 3);
        const flight = { t: 0 };
        this.tweens.add({
          targets: flight,
          t: 1,
          duration: 300,
          onUpdate: () => {
            propImg.setPosition(
              a.x + (b.x - a.x) * flight.t,
              a.y + (b.y - a.y) * flight.t - Math.sin(flight.t * Math.PI) * 34,
            );
            propImg.setAngle(flight.t * 360);
          },
          onComplete: () => { propImg.destroy(); done(); },
        });
        return;
      }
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
      if (!this.reducedMotion) {
        for (let r = 0; r < 2; r++) {
          const ring = this.add.ellipse(at.x, at.y, 16, 8).setStrokeStyle(2, 0x9ed8ff).setDepth(TOP + 2);
          this.tweens.add({ targets: ring, scaleX: 3.6 + r, scaleY: 3.6 + r, alpha: 0, delay: r * 70, duration: 320, onComplete: () => ring.destroy() });
        }
        this.burst(at, 0x74c0fc, 8, 22);
      }
      after(150);
      return;
    }
    if (f.type === 'blast') {
      playSfx('blast');
      this.shake(130, 0.0055);
      if (!this.reducedMotion) {
        this.playFx('fire', at, 1.85);
      }
      this.burst(at, 0xff922b, 12, 26);
      this.addLog('Barrel explosion!', 'warn');
      this.renderBoard();
      after(120);
      return;
    }
    const rise = (s: string, color: string) => {
      if (this.reducedMotion) return;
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
      else if (f.text === 'Critical!') { col = '#ffd43b'; this.shake(100, 0.004); this.burst(at, 0xffd43b, 8, 20); }
      else if (f.text === 'Reflected') { playSfx('reflect'); col = '#a5d8ff'; this.burst(at, 0xa5d8ff, 6, 16); }
      else if (f.text === 'Steam!') { playSfx('steam'); col = '#e9ecef'; this.burst(at, 0xe9ecef, 8, 20); }
      else if (f.text === 'Slam!') {
        col = '#ffd43b';
        if (!this.slammedIds.has(f.id)) {
          this.shake(95, 0.004);
          this.playFx('impact', at, 1.35);
          this.burst(at, 0xd8a373, 8, 20);
          const sp = this.unitSprites.get(f.id)?.img;
          if (!this.reducedMotion && sp?.active) {
            const dir = wallBumpDir(
              f.pos,
              (p) => this.combat.grid.tiles[p.y][p.x].kind,
              (p) => this.combat.grid.inBounds(p),
            );
            const wallPt = dir ? this.center({ x: f.pos.x + dir.x, y: f.pos.y + dir.y }) : { x: at.x, y: at.y - 8 };
            const dx = Math.sign(wallPt.x - at.x) * 8;
            const dy = Math.sign(wallPt.y - at.y) * 5;
            this.tweens.add({ targets: sp, x: sp.x + dx, y: sp.y + dy, duration: 50, yoyo: true, ease: 'Quad.easeOut' });
          }
        }
      } else if (f.text === 'Void!') {
        col = '#ff8a7a';
        if (!this.plungedIds.has(f.id) && unit) {
          this.plungedIds.add(f.id);
          playSfx('fall');
          this.addLog(`${this.unitName(unit)} fell into the void!`, 'warn');
          if (!this.reducedMotion) {
            rise(f.text, col);
            this.walking = unit.id;
            const body = this.figure(unit, at).setDepth(TOP + 2);
            this.renderBoard();
            const edge = voidEdgeTile(
              f.pos,
              (p) => this.combat.grid.inBounds(p),
              (p) => this.combat.grid.tiles[p.y][p.x].kind === 'void',
            );
            const edgePt = isoCenter(edge, this.ground.heightAt(f.pos), this.origin);
            this.tweens.add({
              targets: body,
              x: edgePt.x,
              y: edgePt.y + 54,
              scale: 0.35,
              alpha: 0,
              angle: edgePt.x >= at.x ? 24 : -24,
              duration: 240,
              ease: 'Quad.easeIn',
              onComplete: () => {
                body.destroy();
                this.walking = null;
                stage.get(f.id)!.hp = 0;
                this.renderBoard();
                done();
              },
            });
            return;
          }
          stage.get(f.id)!.hp = 0;
        }
      }
      else if (f.text.startsWith('+') || f.text === 'Cleansed') { col = '#8ce99a'; this.playFx('heal', at, 1.25); this.burst(at, 0x6ee08a, 8, 18); }
      else if (f.text === 'On fire') { col = '#ff922b'; this.playFx('fire', at, 1.25); this.burst(at, 0xff7b29, 7, 18); }
      else if (f.text === 'Poisoned') { col = '#6ee08a'; this.playFx('poison', at, 1.25); this.burst(at, 0x6ee08a, 7, 18); }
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
    if (!this.reducedMotion) {
      this.playFx(this.lastActionFx, at, now.hp === 0 ? 1.65 : 1.35);
    }
    this.burst(at, 0xff8a7a, 6, 16);
    if (now.hp === 0) {
      this.shake(120, 0.0045);
      this.burst(at, 0xffe08a, 10, 24);
      rise('KO!', '#ffd43b');
    }
    this.renderBoard();
    const hitSprite = this.unitSprites.get(f.id)?.img;
    if (!this.reducedMotion && hitSprite?.active) {
      const playedHit = now.hp > 0 && playActionAnim(hitSprite, artOf(targetUnit), 'hit', this.facingFor(targetUnit), this.speed, this.reducedMotion);
      if (!playedHit) {
        const baseTint = tintOf(targetUnit);
        hitSprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        this.time.delayedCall(Math.round(90 / this.speed), () => {
          if (!hitSprite.active) return;
          if (baseTint) hitSprite.setTint(baseTint).setTintMode(Phaser.TintModes.MULTIPLY);
          else hitSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        });
      }
      const rx = hitSprite.x;
      this.tweens.add({ targets: hitSprite, x: rx + (Math.random() < 0.5 ? -4 : 4), duration: Math.round(55 / this.speed), yoyo: true, ease: 'Quad.easeOut' });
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

  /** Swaps the selected unit with its bonded friend, when they can (see Combat.tradeWith). */
  private tradePlaces() {
    if (this.deploying || this.busy || !this.selected) return;
    const before = this.snapshot();
    if (!this.combat.tradePlaces(this.selected).ok) return;
    playSfx('step');
    this.endTurnArmed = false;
    this.mode = 'move';
    this.message = '';
    this.play(before);
  }

  private endTurn() {
    if (this.deploying || this.busy || this.combat.outcome() !== 'ongoing') return;
    playSfx('turn');
    this.endTurnArmed = false;
    const before = this.snapshot();
    const propsBefore = this.snapshotProps();
    this.combat.endPartyTurn();
    this.checkUnlockEvents();
    this.addLog(`Turn ${this.combat.turn}`);
    this.mode = 'move';
    if (this.selected && !this.combat.order().some((u) => u.id === this.selected)) this.selected = null;
    this.message = 'Enemy turn done.';
    this.play(before, propsBefore);
  }

  private onTile(pointer: Phaser.Input.Pointer) {
    const c = this.combat;
    if (this.busy || c.outcome() !== 'ongoing') return;
    const t = this.tileAt(pointer);
    if (!t) return;
    const here = c.at(t);
    this.endTurnArmed = false;
    if (this.mode === 'move') {
      this.inspect = here?.id ?? null;
      this.renderInfo();
    }
    if (this.selected && this.mode !== 'move') {
      const actor = c.order().find((u) => u.id === this.selected);
      const before = this.snapshot();
      const propsBefore = this.snapshotProps();
      const actionUsed = this.actionName(this.mode);
      this.lastActionFx = attackFxForAction(this.mode, SKILLS[this.mode]?.effect);
      const r = c.act(this.selected, this.mode, t);
      if (r.ok && actor && (actor.pos.x !== t.x || actor.pos.y !== t.y)) this.facing.set(actor.id, facingOf(actor.pos, t));
      this.message = r.ok ? `${actionUsed}!` : `Can't: ${r.error}`;
      if (r.ok) {
        if (actor) this.addLog(`${this.unitName(actor)} used ${actionUsed}`);
        this.checkUnlockEvents();
        this.mode = 'move';
        const sp = actor ? this.unitSprites.get(actor.id)?.img : undefined;
        if (!this.reducedMotion && sp?.active && actor && (actor.pos.x !== t.x || actor.pos.y !== t.y)) {
          this.stage = before;
          this.stageProps = propsBefore;
          this.renderBoard();
          if (this.lunge(actor, actor.pos, t, () => this.play(before, propsBefore))) {
            this.renderHud();
            return;
          }
        }
        return this.play(before, propsBefore);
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
    const savedAnims = new Map<string, { key: string; progress: number; inReverse: boolean }>();
    for (const [id, entry] of this.unitSprites) {
      const a = entry.img.anims;
      if (entry.img.active && a?.currentAnim) {
        savedAnims.set(id, { key: a.currentAnim.key, progress: a.getProgress(), inReverse: a.inReverse });
      }
    }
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
        const waterMode = t.kind === 'water' && counts
          ? counts.water === 16
            ? waterMask(c.grid, p)
            : (waterMask(c.grid, p) & 3) === 0
          : undefined;
        const bridge = theme === 'rooftops' ? isBridgeTile(c.grid, p) : undefined;
        if (counts) this.dynamic.push(blockImage(this, theme, blockFrame(t.kind, p, t.height, counts, waterMode, bridge)!, at).setDepth(depthOf(p, 0)));
        else drawBlock(layer(p, 0), at, t.kind, t.kind === 'floor' ? floor : COLOR[t.kind], t.height);
        if (t.kind === 'well' && theme !== 'docks') {
          const well = wellImage(this, at, theme);
          if (well) this.dynamic.push(well.setDepth(depthOf(p, 1)));
        }
        if (t.kind === 'wall' && theme === 'docks') {
          const image = structureImage(this, p, at, session.run.landmark).setDepth(depthOf(p, 2));
          this.dynamic.push(image);
          structures.push({ p, image });
        } else if (t.kind === 'wall' && hasBiomeWalls(theme)) {
          const image = biomeWallImage(this, theme, p, at).setDepth(depthOf(p, 2));
          this.dynamic.push(image);
          structures.push({ p, image });
        } else if (t.kind === 'wall' && this.textures.exists('prop:roof')) {
          this.dynamic.push(this.add.image(at.x, at.y + 16, 'prop:roof').setOrigin(0.5, 1).setDepth(depthOf(p, 2)));
        }
      }),
    );
    if (theme === 'docks' || theme === 'swamp') drawDeckGrounding(this, this.ground, this.origin, this.dynamic);
    // Highlights lie on their tile; if a raised block in front hides part of one, draw a faint X-ray outline over it.
    const mark = (p: Pos) => layer(p, 1);
    const tileGhost = this.add.graphics().setDepth(TOP - 1);
    this.dynamic.push(tileGhost);
    const coverCache = new Map<string, boolean>();
    const coveredTile = (p: Pos) => {
      const k = `${p.x},${p.y}`;
      let hit = coverCache.get(k);
      if (hit === undefined) {
        hit = isTileCovered(this.ground, p, this.origin);
        coverCache.set(k, hit);
      }
      return hit;
    };
    const markHint = (p: Pos, color: number, fillAlpha = 0.16, lineAlpha = 0.65, width = 2, inset = 6) => {
      if (!coveredTile(p)) return;
      const pts = diamond(this.center(p), inset);
      if (fillAlpha > 0) tileGhost.fillStyle(color, fillAlpha).fillPoints(pts, true);
      tileGhost.lineStyle(width, color, lineAlpha).strokePoints(pts, true);
    };

    const sel = this.selected ? c.order().find((u) => u.id === this.selected) : undefined;
    if (!this.stage && (sel || this.deploying)) {
      const tiles = this.deploying ? c.deployZone() : this.mode === 'move' ? c.moveTargets(sel!.id) : c.actTargets(sel!.id, this.mode);
      const color = this.deploying ? COLOR.select : this.mode === 'move' ? COLOR.move : COLOR.target;
      tiles.forEach((p) => {
        mark(p).fillStyle(color, this.deploying ? 0.3 : 0.5).fillPoints(diamond(this.center(p), 4), true)
          .lineStyle(1, color, 0.9).strokePoints(diamond(this.center(p), 6), true);
        markHint(p, color, this.deploying ? 0.12 : 0.18, 0.65, 2, 6);
      });
      if (sel) {
        mark(sel.pos).lineStyle(3, COLOR.select, 1).strokePoints(diamond(this.center(sel.pos), 4), true);
        markHint(sel.pos, COLOR.select, 0, 0.85, 2.5, 4);
      }
      // while dragging, outline where the unit would land
      if (this.carry && this.hovered && tiles.some((p) => p.x === this.hovered!.x && p.y === this.hovered!.y)) {
        mark(this.hovered).lineStyle(3, 0xffffff, 1).strokePoints(diamond(this.center(this.hovered), 3), true);
        markHint(this.hovered, 0xffffff, 0, 0.9, 2.5, 3);
      }
    }

    const preview = this.activePreview();
    if (preview) {
      for (const p of preview.blasts) {
        mark(p).fillStyle(0xff6a24, 0.45).fillPoints(diamond(this.center(p), 3), true)
          .lineStyle(2, 0xffe066, 0.95).strokePoints(diamond(this.center(p), 3), true);
        markHint(p, 0xffe066, 0.16, 0.75, 2, 3);
      }
      for (const p of preview.splashes) {
        mark(p).fillStyle(0x5bc0ff, 0.38).fillPoints(diamond(this.center(p), 3), true)
          .lineStyle(2, 0xb5e6ff, 0.9).strokePoints(diamond(this.center(p), 3), true);
        markHint(p, 0xb5e6ff, 0.14, 0.7, 2, 3);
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

    (this.stageProps ?? c.props).forEach((p) => {
      drawShadow(layer(p.pos, 2), this.center(p.pos));
      if (p.kind === 'civilian') {
        // placeholder figure until civilian art exists
        const at = this.center(p.pos);
        layer(p.pos, 2).fillStyle(COLOR.civilian, 1).fillEllipse(at.x, at.y - 14, 12, 18).lineStyle(2, 0x101216, 1).strokeEllipse(at.x, at.y - 14, 12, 18);
        return;
      }
      const image = theme === 'docks' ? docksPropImage : propImage;
      this.dynamic.push(image(this, p.kind, this.center(p.pos), theme, p.pos.x * 7 + p.pos.y * 13).setDepth(depthOf(p.pos, 2)));
    });

    // how far the hovered enemy can strike, unless an action is being aimed
    const enemy = !this.stage && this.mode === 'move' && this.hovered ? c.at(this.hovered) : undefined;
    if (enemy?.side === 'enemy') {
      c.reachOf(enemy.id).forEach((p) => {
        mark(p).fillStyle(COLOR.intent, 0.2).fillPoints(diamond(this.center(p), 3), true)
          .lineStyle(1, COLOR.intent, 0.8).strokePoints(diamond(this.center(p), 3), true);
        markHint(p, COLOR.intent, 0.1, 0.6, 1.5, 3);
      });
    }
    if (this.danger && !this.stage) {
      c.danger().forEach((p) => {
        mark(p).fillStyle(COLOR.intent, 0.16).fillPoints(diamond(this.center(p), 3), true)
          .lineStyle(1, COLOR.intent, 0.6).strokePoints(diamond(this.center(p), 3), true);
        markHint(p, COLOR.intent, 0.08, 0.55, 1.5, 3);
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
    const turnOrder = this.danger && !this.stage ? enemyTurnNumbers(c.enemyOrder()) : null;
    // while playing back, draw everyone as they were up to this point
    const units = (this.stage ? c.units.map((u) => ({ ...u, ...this.stage!.get(u.id)! })) : c.units).filter((u) => u.hp > 0 || u.downed);
    // see through a tall structure that stands in front of someone
    const unitPositions = units.map((u) => u.pos);
    structures.forEach(({ p, image }) => {
      if (structureHides(this.ground, p, image.displayHeight - 20, unitPositions, this.origin)) image.setAlpha(0.45);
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
          const img = (this.figure(u, at) as Phaser.GameObjects.Sprite).setDepth(depth).setAlpha(alpha);
          this.dynamic.push(img);
          return img;
        };
        const primary = draw(depthOf(u.pos, 3), done ? 0.5 : 1);
        const prevAnim = savedAnims.get(u.id);
        if (prevAnim && primary.anims?.currentAnim?.key === prevAnim.key) {
          primary.anims.inReverse = prevAnim.inReverse;
          primary.anims.setProgress(prevAnim.progress);
        }
        const animated = !this.reducedMotion && !(u.prone || u.downed) && hasAnim(this, who, 'idle', this.facingFor(u));
        this.unitSprites.set(u.id, { img: primary, phase: (u.id.charCodeAt(0) * 1.7 + u.pos.x * 0.9) % (Math.PI * 2), unit: u, animated });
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
      const orderNum = u.side === 'enemy' ? turnOrder?.get(u.id) : undefined;
      if (orderNum !== undefined) {
        const bx = at.x - width / 2 - 11;
        const by = head;
        bar.fillStyle(0x161210, 0.95).fillCircle(bx, by, 8).lineStyle(1.5, 0xe3a845, 1).strokeCircle(bx, by, 8);
        this.dynamic.push(this.add.text(bx, by, String(orderNum), {
          fontFamily: FONT, fontSize: '11px', fontStyle: 'bold', color: '#ffe08a', resolution: 3,
        }).setOrigin(0.5).setDepth(TOP + 2));
      }
      // the Leader of a Leader fight wears a star beside its HP bar, so it can be picked out in a crowd
      if (u.side === 'enemy' && c.goal.kind === 'leader' && c.goal.id === u.id) {
        const sx = at.x + width / 2 + 11;
        bar.fillStyle(0x161210, 0.95).fillCircle(sx, head, 8).lineStyle(1.5, 0xe3a845, 1).strokeCircle(sx, head, 8);
        this.dynamic.push(this.add.text(sx, head, '★', {
          fontFamily: FONT, fontSize: '11px', fontStyle: 'bold', color: '#ffe08a', resolution: 3,
        }).setOrigin(0.5).setDepth(TOP + 2));
      }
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

  /** The full window about the unit that was clicked; hovering only shows the forecast. */
  private renderInfo() {
    const u = this.inspect ? this.combat.units.find((x) => x.id === this.inspect) : undefined;
    if (!u) return this.show('info', null);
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
      ));
  }

  /** The chip beside the pointer: what the aimed action does, or what an enemy under the pointer would do to the selected unit. */
  private renderForecast() {
    const c = this.combat;
    const preview = this.activePreview();
    const foe = !preview && this.hovered && this.selected && this.mode === 'move' ? c.at(this.hovered) : undefined;
    const mine = foe?.side === 'enemy' ? c.order().find((x) => x.id === this.selected) : undefined;
    if (!preview && !(mine?.side === 'party' && foe)) return this.show('forecast', null);
    if (!preview) {
      const chips = foeChips(c.foeOdds(foe!.id, mine!.id));
      return this.showChip(el('p', { class: 'odds' }, `vs ${this.unitName(mine!)}: ${chips.join(' · ')}`));
    }
    const odds = c.odds(this.selected!, this.mode, this.hovered!);
    const pushed = this.mode === 'push' && preview.hits.some((h) => !!h.movedTo);
    const chances = forecastChips(odds, pushed).join(' · ');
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
    this.showChip(
      el('p', { class: 'odds' }, `${this.actionName(this.mode)}: ${chances}`),
      // everything below, collisions and blasts included, waits on that one roll
      ...rows,
      preview.blasts.length ? el('p', { class: 'note' }, 'Barrel explodes') : null,
      rows.length ? null : el('p', { class: 'muted' }, 'No unit is hurt or moved.'));
  }

  /** The forecast chip, placed beside the pointer; the board keeps its clicks. */
  private showChip(...children: (Node | string | null)[]) {
    const node = panel('forecast', null, ...children);
    node.style.left = `${this.pointer.x + 18}px`;
    node.style.top = `${this.pointer.y + 18}px`;
    this.show('forecast', node);
  }

  /** Every action of the selected unit, always in the same place; one with nothing to be used on says why. */
  private renderBar(sel: Unit | undefined) {
    const c = this.combat;
    if (!sel || this.deploying || c.outcome() !== 'ongoing') return this.show('bar', null);
    const all = this.allActions(sel);
    const { usable, hidden } = splitActions(all, (id) => c.whyNot(sel.id, id));
    // the reasons for hidden actions show only while the pointer is over the bar
    const reasons = hidden.map((h) => `${this.actionName(h.id)}: ${h.why}`).join(' · ');
    this.show('bar', panel('actionbar', null,
      reasons ? el('p', { class: 'why-line' }, `Not now · ${reasons}`) : null,
      ...usable.map((id) => {
        const i = all.indexOf(id);
        return el('button', { class: `btn${this.mode === id ? ' active' : ''}`, onClick: () => this.chooseMode(id) },
          iconImg(id, 24, this.actionName(id)),
          el('span', {}, i < 9 ? `[${i + 1}] ${this.actionName(id)}` : this.actionName(id)));
      }),
      c.tradeWith(sel.id) && !this.busy
        ? el('button', { class: 'btn', title: ABILITIES.trade.text, onClick: () => this.tradePlaces() }, el('span', {}, `[T] ${ABILITIES.trade.name}`)) : null));
  }

  update(time: number, delta: number) {
    if (!this.combat || this.finished || this.reducedMotion) return;
    for (const entry of this.unitSprites.values()) {
      if (!entry.unit.prone && !entry.unit.downed && entry.img.active && !this.tweens.isTweening(entry.img)) {
        const breath = Math.sin(time * 0.0038 + entry.phase);
        const amp = entry.animated ? 0.014 : 0.025;
        entry.img.setScale(1 - breath * amp * 0.5, 1 + breath * amp);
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
            title: this.unitName(u),
            onClick: () => {
              if (this.busy || c.outcome() !== 'ongoing') return;
              playSfx('click');
              this.selected = u.id;
              this.mode = 'move';
              this.message = '';
              this.render();
            },
          },
          facePicture(u, 'chip-face', ''),
          meter(u.hp, u.maxHp, 'party'),
          this.deploying ? null : el('span', { class: 'pips', title: 'Purple: move ready, Gold: action ready' },
            el('span', { class: `pip move${!u.moved ? ' on' : ''}` }),
            el('span', { class: `pip act${!u.acted && !u.status?.dazed ? ' on' : ''}` })))))
      : null);

    const beside = sel && c.bondAt(sel);
    const friend = beside && c.units.find((u) => u.id === beside.id);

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
            facePicture(sel, 'unit-face', ''),
            el('div', { class: 'unit-title' },
              el('strong', {}, this.unitName(sel)),
              character ? el('span', {}, displayClassName(character)) : null)),
          el('div', { class: 'flex justify-between text-sm' },
            el('span', { class: 'muted' }, 'HP'),
            el('span', { class: 'font-bold' }, `${sel.hp} / ${sel.maxHp}`)),
          meter(sel.hp, sel.maxHp, 'party'),
          this.deploying ? null : el('p', { class: 'text-sm muted mt-1' }, `Move ${sel.moved ? 'used' : 'ready'} · Action ${sel.status?.dazed ? 'dazed' : sel.acted ? 'used' : 'ready'}`),
          beside && friend && !this.deploying ? el('p', { class: 'text-sm mt-1' }, `Beside ${this.unitName(friend)}: Hit +${beside.hit}, Avoid +${beside.avoid}`) : null,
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
    const left = this.combat.enemyOrder().length;
    const expNote = out === 'won' && this.combat.goal.kind === 'leader'
      ? (this.combat.leaderSniped()
          ? el('p', { class: 'muted text-sm mb-3' },
              `Leader fell with ${left} ${left === 1 ? 'enemy' : 'enemies'} left: ${balance.exp.leaderSnipePct}% EXP (${100 - balance.exp.leaderSnipePct}% less than clearing all).`)
          : el('p', { class: 'muted text-sm mb-3' }, 'All enemies cleared: 100% EXP.'))
      : null;
    this.show('result', el('div', { class: 'result' },
      panel('', null,
        el('h1', {}, out === 'won' ? 'Victory!' : 'Defeat'),
        expNote,
        button('Continue', () => {
          if (this.finished) return;
          this.finished = true;
          finishCombat(out);
          this.scene.start('map');
        }, { class: 'primary big' }))));
  }
}
