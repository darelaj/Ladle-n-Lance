import Phaser from 'phaser';
import type { ActPreview, Combat } from '../core/combat';
import type { Pos } from '../core/grid';
import type { Fx, StatusId, Unit } from '../core/types';
import { SKILLS } from '../data/classes';
import { THEMES } from '../data/themes';
import { button, el, meter, mount, panel } from './dom';
import { blockFrame, depthOf, facingOf, hpBarWidth, isCovered, isoBounds, openZoom, isoCenter, isoOrigin, pickTile } from './iso';
import type { Facing, Point, Standing } from './iso';
import { dashedDiamond, diamond, drawBlock, drawGhost, drawShadow, drawUnit } from './isoDraw';
import { arrow, className, COLOR } from './ui';
import { finishCombat, session } from './session';
import { playMusic, playSfx } from './audio';
import { hasSprite, loadSprites, playWalk, portraitUrl, standingSprite, walkingSprite } from './sprites';
import { picture } from './sheet';
import { blockCounts, blockImage, loadTiles, propImage } from './tiles';

const BASE: [string, string][] = [['attack', 'Attack'], ['push', 'Push'], ['pull', 'Pull'], ['throw', 'Throw'], ['use_well', 'Well']];
/** Above every tile: highlight outlines, arrows and labels stay readable behind tall blocks. */
const TOP = 1000;
const MAX_ZOOM = 4; // the size the tiles are painted at
const DRAG_SLOP = 6;
const STEP_MS = 160;
const kindOf = (u: Unit) => u.id.replace(/\d+$/, '');
/** Kinds without art of their own borrow another's, tinted to tell them apart. */
const BORROWED: Record<string, { art: string; tint: number }> = {};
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
type Stage = Map<string, Pick<Unit, 'pos' | 'hp' | 'status' | 'prone'>>;

type Part = 'turn' | 'party' | 'zoom' | 'info' | 'unit' | 'actions' | 'menu' | 'toast' | 'result';

export class CombatScene extends Phaser.Scene {
  private combat!: Combat;
  private origin: Point = { x: 0, y: 0 };
  private selected: string | null = null;
  private mode = 'move';
  private message = '';
  private gfx!: Phaser.GameObjects.Graphics;
  private dynamic: Phaser.GameObjects.GameObject[] = [];
  private parts!: Record<Part, HTMLElement>;
  private hovered: Pos | null = null;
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

  constructor() {
    super('combat');
  }

  private center = (p: Pos) => isoCenter(p, this.combat.grid.heightAt(p), this.origin);
  private actionName = (mode: string) => BASE.find(([m]) => m === mode)?.[1] ?? SKILLS[mode]?.name ?? mode;
  /** Input waits while something is moving on the board. */
  private get busy() {
    return this.walking !== null || this.stage !== null;
  }

  private unitName = (u: Unit) =>
    session.run.roster.find((c) => c.id === u.id)?.name ?? u.id.replace(/^(\D+)(\d+)$/, (_, kind: string, n: string) => `${kind[0].toUpperCase()}${kind.slice(1)} ${n}`);

  preload() {
    loadSprites(this);
    loadTiles(this);
  }

  create() {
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
    this.finished = false;
    this.resultPlayed = false;
    playMusic('combat');
    this.facing = new Map();
    this.walking = null;
    this.stage = null;
    this.gfx = this.add.graphics().setDepth(TOP);

    const hud = mount(this, 'hud');
    const names: Part[] = ['turn', 'party', 'zoom', 'info', 'unit', 'actions', 'menu', 'toast', 'result'];
    this.parts = Object.fromEntries(names.map((n) => [n, el('div', { class: 'empty' })])) as Record<Part, HTMLElement>;
    hud.append(...Object.values(this.parts));
    this.show('zoom', el('div', { class: 'zoom' }, button('Zoom out', () => this.zoom(-1)), button('Zoom in', () => this.zoom(1))));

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
    const map = isoBounds(this.combat.grid);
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
    this.input.on('pointerdown', down).on('pointermove', move).on('pointerup', up).on('pointerupoutside', lost).on('wheel', wheel);
    this.scale.on('resize', resize);
    this.events.once('shutdown', () => {
      this.input.off('pointerdown', down).off('pointermove', move).off('pointerup', up).off('pointerupoutside', lost).off('wheel', wheel);
      this.scale.off('resize', resize);
    });
  }

  /** Tiles with something standing on them. */
  private occupied(): Standing[] {
    return [
      ...this.combat.order().map((u) => ({ ...u.pos, tall: hasSprite(this, artOf(u)) && artOf(u) !== 'rat' })),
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
      const tint = BORROWED[kindOf(u)]?.tint;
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
    const tint = BORROWED[kindOf(u)]?.tint;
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
      playSfx('step');
      const to = this.center(next);
      this.tweens.add({ targets: sprite, x: to.x, y: to.y + 2, duration: STEP_MS, onComplete: () => step(i + 1, next) });
    };
    step(0, from);
  }

  private snapshot(): Stage {
    return new Map(this.combat.units.map((u) => [u.id, { pos: { ...u.pos }, hp: u.hp, status: { ...u.status }, prone: u.prone }]));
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
      after(150);
      return;
    }
    if (f.type === 'blast') {
      playSfx('blast');
      const flame = this.add.ellipse(at.x, at.y - 6, 22, 12, 0xff7b29, 0.85).setStrokeStyle(2, 0xffe066).setDepth(TOP + 2);
      this.tweens.add({ targets: flame, scaleX: 2.6, scaleY: 2.6, alpha: 0, duration: 280, onComplete: () => flame.destroy() });
      this.renderBoard();
      after(120);
      return;
    }
    const rise = (s: string, color: string) => {
      const t = this.add.text(at.x, at.y - 30, s, { fontFamily: FONT, fontSize: '14px', fontStyle: 'bold', color, stroke: '#101216', strokeThickness: 3, resolution: 3 }).setOrigin(0.5).setDepth(TOP + 3);
      this.tweens.add({ targets: t, y: t.y - 22, alpha: 0, duration: 750, ease: 'Quad.easeIn', onComplete: () => t.destroy() });
    };
    if (f.type === 'note') {
      if (f.text === 'Knocked down') playSfx('slip');
      else if (f.text === 'Reflected') playSfx('reflect');
      else if (f.text === 'Steam!') playSfx('steam');
      rise(f.text, '#ffe08a');
      after(200);
      return;
    }
    const now = stage.get(f.id)!;
    playSfx('hit');
    now.hp = Math.max(0, now.hp - f.amount);
    rise(`-${f.amount}`, '#ff8a7a');
    const flash = this.add.circle(at.x, at.y - 16, 10, 0xffffff, 0.9).setDepth(TOP + 2);
    this.tweens.add({ targets: flash, scale: 2.2, alpha: 0, duration: 200, onComplete: () => flash.destroy() });
    this.renderBoard();
    after(260);
  }

  private tileAt(pointer: Phaser.Input.Pointer): Pos | null {
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    return pickTile(this.combat.grid, world, this.origin, this.occupied());
  }

  /** The tile under the pointer, looking past the figures standing in front of it. */
  private groundAt(pointer: Phaser.Input.Pointer): Pos | null {
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    return pickTile(this.combat.grid, world, this.origin, []);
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
      this.message = this.deploying ? 'Drop on a gold tile.' : 'Drop on a blue tile.';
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
    if (this.combat.outcome() !== 'ongoing' || !this.selected) return;
    playSfx('click');
    this.mode = this.mode === action ? 'move' : action;
    const n = this.mode === 'move' ? 0 : this.combat.actTargets(this.selected, this.mode).length;
    this.message = this.mode !== 'move' && n === 0 ? 'No targets for that action.' : '';
    this.render();
  }

  private endTurn() {
    if (this.deploying || this.busy || this.combat.outcome() !== 'ongoing') return;
    playSfx('turn');
    const before = this.snapshot();
    this.combat.endPartyTurn();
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
    if (this.selected && this.mode !== 'move') {
      const actor = c.order().find((u) => u.id === this.selected);
      const before = this.snapshot();
      const r = c.act(this.selected, this.mode, t);
      if (r.ok && actor && (actor.pos.x !== t.x || actor.pos.y !== t.y)) this.facing.set(actor.id, facingOf(actor.pos, t));
      this.message = r.ok ? `${this.actionName(this.mode)}!` : `Can't: ${r.error}`;
      if (r.ok) {
        this.mode = 'move';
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
  }

  private renderBoard() {
    const c = this.combat;
    const g = this.gfx;
    g.clear();
    this.dynamic.forEach((o) => o.destroy());
    this.dynamic = [];
    const theme = session.run.theme;
    const floor = THEMES[theme].color;
    const counts = blockCounts(theme);
    const layer = (p: Pos, n: number) => {
      const o = this.add.graphics().setDepth(depthOf(p, n));
      this.dynamic.push(o);
      return o;
    };
    const label = (x: number, y: number, s: string, color: string) => {
      const t = this.add.text(x, y, s, { fontFamily: FONT, fontSize: '12px', fontStyle: 'bold', color, stroke: '#101216', strokeThickness: 3, resolution: 3 });
      this.dynamic.push(t.setOrigin(0.5).setDepth(TOP + 1));
    };

    c.grid.tiles.forEach((row, y) =>
      row.forEach((t, x) => {
        if (t.kind === 'void') return;
        const p = { x, y };
        const at = this.center(p);
        if (counts) this.dynamic.push(blockImage(this, theme, blockFrame(t.kind, p, t.height, counts)!, at).setDepth(depthOf(p, 0)));
        else drawBlock(layer(p, 0), at, t.kind, t.kind === 'floor' ? floor : COLOR[t.kind], t.height);
        if (t.kind === 'wall' && this.textures.exists('prop:roof')) {
          this.dynamic.push(this.add.image(at.x, at.y + 16, 'prop:roof').setOrigin(0.5, 1).setDepth(depthOf(p, 2)));
        }
      }),
    );
    c.warnings.forEach((p) => dashedDiamond(g, this.center(p), COLOR.warn));

    const sel = this.selected ? c.order().find((u) => u.id === this.selected) : undefined;
    if (!this.stage && (sel || this.deploying)) {
      const tiles = this.deploying ? c.deployZone() : this.mode === 'move' ? c.moveTargets(sel!.id) : c.actTargets(sel!.id, this.mode);
      const color = this.deploying ? COLOR.select : this.mode === 'move' ? COLOR.move : COLOR.target;
      tiles.forEach((p) => {
        layer(p, 1).fillStyle(color, this.deploying ? 0.3 : 0.5).fillPoints(diamond(this.center(p), 4), true);
        g.lineStyle(1, color, 0.9).strokePoints(diamond(this.center(p), 6), true);
      });
      if (sel) g.lineStyle(3, COLOR.select, 1).strokePoints(diamond(this.center(sel.pos), 4), true);
      // while dragging, outline where the unit would land
      if (this.carry && this.hovered && tiles.some((p) => p.x === this.hovered!.x && p.y === this.hovered!.y)) {
        g.lineStyle(3, 0xffffff, 1).strokePoints(diamond(this.center(this.hovered), 3), true);
      }
      // move mode: warn with a red outline when hovering a walkable tile aimed at by an enemy
      if (!this.deploying && this.mode === 'move' && this.hovered && tiles.some((p) => p.x === this.hovered!.x && p.y === this.hovered!.y)) {
        if (c.intents.some((i) => i.target.x === this.hovered!.x && i.target.y === this.hovered!.y)) {
          g.lineStyle(3, COLOR.intent, 1).strokePoints(diamond(this.center(this.hovered), 2), true);
        }
      }
    }

    const preview = this.activePreview();
    if (preview) {
      for (const p of preview.blasts) {
        layer(p, 1).fillStyle(0xff6a24, 0.45).fillPoints(diamond(this.center(p), 3), true);
        g.lineStyle(2, 0xffe066, 0.95).strokePoints(diamond(this.center(p), 3), true);
      }
      for (const p of preview.splashes) {
        layer(p, 1).fillStyle(0x5bc0ff, 0.38).fillPoints(diamond(this.center(p), 3), true);
        g.lineStyle(2, 0xb5e6ff, 0.9).strokePoints(diamond(this.center(p), 3), true);
      }
      for (const h of preview.hits) {
        const fromPt = this.center(h.from);
        if (h.movedTo) {
          const toPt = this.center(h.movedTo);
          arrow(g, fromPt.x, fromPt.y - 6, toPt.x, toPt.y - 6, 0xffc857);
          g.lineStyle(2, 0xffc857, 0.95).strokePoints(diamond(toPt, 4), true);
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
      this.dynamic.push(propImage(this, p.kind, this.center(p.pos)).setDepth(depthOf(p.pos, 2)));
    });

    (this.stage ? [] : c.intents).forEach((i) => {
      const from = c.order().find((u) => u.id === i.unitId);
      if (!from) return;
      const a = this.center(from.pos);
      const b = this.center(i.target);
      arrow(g, a.x, a.y - 10, b.x, b.y, COLOR.intent);
    });

    const occupied = this.occupied();
    // while playing back, draw everyone as they were up to this point
    const units = this.stage ? c.units.map((u) => ({ ...u, ...this.stage!.get(u.id)! })).filter((u) => u.hp > 0) : c.order();
    units.forEach((u) => {
      const at = this.center(u.pos);
      // spent units fade, and so does the spot a dragged unit is leaving
      const done = (u.side === 'party' && u.moved && u.acted) || (this.carry !== null && u.id === this.selected);
      const color = u.side === 'party' ? COLOR.party : COLOR.enemy;
      if (u.id === this.walking) return;
      const covered = isCovered(c.grid, u.pos, this.origin, occupied);
      const who = artOf(u);
      const art = hasSprite(this, who);
      if (art) {
        layer(u.pos, 2).fillStyle(0x000000, 0.35).fillEllipse(at.x, at.y + 1, 26, 12);
        const draw = (depth: number, alpha: number) => this.dynamic.push((this.figure(u, at) as Phaser.GameObjects.Image).setDepth(depth).setAlpha(alpha));
        draw(depthOf(u.pos, 3), done ? 0.5 : 1);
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
      label(at.x, head - 8, focus ? `${this.unitName(u)} ${u.hp}` : `${u.hp}`, u.side === 'party' ? '#b8f5c8' : '#ffc0b8');
      const marks = [...statuses(u).map((id) => STATUS[id]), ...(u.prone ? [{ tag: 'DOWN', color: '#ffe08a' }] : [])];
      marks.forEach((m, i) => label(at.x, head - 20 - i * 11, m.tag, m.color));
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

    const preview = this.activePreview();
    const previewLines = preview?.hits.map((h) => {
      const targetUnit = c.units.find((x) => x.id === h.id)!;
      const name = this.unitName(targetUnit);
      const summary = h.voidFall ? 'falls into void!' : h.killed ? `${h.hpDelta} HP (KILL!)` : h.hpDelta < 0 ? `${h.hpDelta} HP` : h.hpDelta > 0 ? `+${h.hpDelta} HP` : 'pushed';
      const extras = [...h.notes.filter((n) => n !== 'Void!'), ...h.addedStatuses.map((s) => STATUS[s].name)];
      const friendly = h.side === 'party' && (h.hpDelta < 0 || h.killed);
      return el('p', { class: friendly ? 'error' : 'note' }, `${name}: ${summary}${extras.length ? ` · ${extras.join(', ')}` : ''}${friendly ? ' (ally!)' : ''}`);
    }) ?? [];

    const moveDanger = !this.deploying && this.selected && this.mode === 'move'
      && c.moveTargets(this.selected).some((m) => m.x === p.x && m.y === p.y)
      && c.intents.some((i) => i.target.x === p.x && i.target.y === p.y);

    if (!u) {
      return this.show('info', panel('info', previewLines.length ? `Preview: ${this.actionName(this.mode)}` : null,
        ...previewLines,
        moveDanger ? el('p', { class: 'error' }, 'Aimed at by enemy!') : null,
        ground));
    }
    const intent = c.intents.find((i) => i.unitId === u.id);
    const target = intent && c.at(intent.target);
    this.show('info', panel('info', this.unitName(u),
      ...previewLines,
      el('p', {}, `HP ${u.hp} of ${u.maxHp}`),
      meter(u.hp, u.maxHp, u.side),
      u.wet || u.prone || statuses(u).length
        ? el('p', { class: 'note' }, [u.wet && 'Wet', u.prone && 'Knocked down', ...statuses(u).map((id) => `${STATUS[id].name} (${u.status![id]})`)].filter(Boolean).join(', '))
        : null,
      u.range ? el('p', { class: 'muted' }, `Throws up to ${u.range} tiles in a straight line.`) : null,
      u.inflicts ? el('p', { class: 'muted' }, `Its hit leaves you ${STATUS[u.inflicts].name.toLowerCase()}.`) : null,
      intent ? el('p', {}, target ? `Will attack ${this.unitName(target)}` : 'Will move in') : null,
      ground));
  }

  /** The selected unit's actions, in a small window beside it. While aiming it shrinks so it hides no targets. */
  private renderMenu(sel: Unit | undefined) {
    const c = this.combat;
    if (!sel || sel.acted || this.deploying || this.busy || this.carry || c.outcome() !== 'ongoing') return this.show('menu', null);
    // only what would hit something from here
    const usable = (ids: string[]) => ids.filter((id) => c.actTargets(sel.id, id).length);
    const action = (id: string) => button(this.actionName(id), () => this.chooseMode(id));
    const basic = usable(BASE.map(([id]) => id));
    const skills = usable(sel.skills ?? []);
    // nothing to offer: no window at all, so it does not cover the board
    if (this.mode === 'move' && !basic.length && !skills.length) return this.show('menu', null);
    this.show('menu', this.mode === 'move'
      ? panel('menu', null,
          ...basic.map(action),
          skills.length ? el('div', { class: basic.length ? 'skills' : 'skills first' }, ...skills.map(action)) : null)
      : panel('menu', null,
          el('p', { class: 'muted' }, `${this.actionName(this.mode)}: pick a target`),
          button('Cancel', () => this.chooseMode(this.mode), { class: 'active' })));
    this.placeMenu();
  }

  /** Keep the menu beside its unit while the map pans and zooms. */
  private placeMenu() {
    const menu = this.parts.menu;
    const sel = this.selected ? this.combat.order().find((u) => u.id === this.selected) : undefined;
    if (!sel || menu.className === 'empty') return;
    const cam = this.cameras.main;
    const at = this.center(sel.pos);
    const x = (at.x - cam.scrollX - cam.width / 2) * cam.zoom + cam.width / 2;
    const y = (at.y - cam.scrollY - cam.height / 2) * cam.zoom + cam.height / 2;
    // a tile and a half away, on the other side when there is no room on the right
    const gap = 48 * cam.zoom;
    const left = x + gap + menu.offsetWidth > cam.width - 8 ? x - gap - menu.offsetWidth : x + gap;
    const top = Math.max(8, Math.min(cam.height - menu.offsetHeight - 8, y - 20 * cam.zoom - menu.offsetHeight / 2));
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
  }

  update() {
    if (this.parts) this.placeMenu();
  }

  private renderHud() {
    const c = this.combat;
    const sel = this.selected ? c.order().find((u) => u.id === this.selected) : undefined;
    const character = sel && session.run.roster.find((x) => x.id === sel.id);

    this.show('turn', panel('turn', this.deploying ? 'Set up' : `Turn ${c.turn}`,
      el('div', { class: 'hero-meta' },
        el('span', { class: 'pill area text-xs' }, `Area ${session.run.area + 1}`),
        el('span', { class: 'muted text-sm' }, THEMES[session.run.theme].name))));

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
      return items.length ? el('div', { class: 'badges' }, ...items) : null;
    };

    this.show('unit', sel
      ? panel('unit', null,
          el('div', { class: 'unit-head' },
            picture(portraitUrl(sel.sprite ?? sel.id), 'unit-face', ''),
            el('div', { class: 'unit-title' },
              el('strong', {}, this.unitName(sel)),
              character ? el('span', {}, className(character.classId)) : null)),
          el('div', { class: 'flex justify-between text-sm' },
            el('span', { class: 'muted' }, 'HP'),
            el('span', { class: 'font-bold' }, `${sel.hp} / ${sel.maxHp}`)),
          meter(sel.hp, sel.maxHp, 'party'),
          this.deploying ? null : el('p', { class: 'text-sm muted mt-1' }, `Move ${sel.moved ? 'used' : 'ready'} · Action ${sel.status?.dazed ? 'dazed' : sel.acted ? 'used' : 'ready'}`),
          badgeList(sel))
      : null);

    this.show('actions', panel('actions', null, this.deploying
      ? button('Begin battle', () => this.beginBattle(), { class: 'primary end' })
      : button('End turn', () => this.endTurn(), { class: 'primary end' })));
    this.renderMenu(sel);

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
