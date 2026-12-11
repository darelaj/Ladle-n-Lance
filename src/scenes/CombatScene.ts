import Phaser from 'phaser';
import type { Combat } from '../core/combat';
import type { Pos } from '../core/grid';
import type { Unit } from '../core/types';
import { SKILLS } from '../data/classes';
import { THEMES } from '../data/themes';
import { button, el, meter, mount, panel } from './dom';
import { blockFrame, depthOf, facingOf, hpBarWidth, isCovered, isoBounds, openZoom, isoCenter, isoOrigin, pickTile } from './iso';
import type { Facing, Point, Standing } from './iso';
import { dashedDiamond, diamond, drawBlock, drawGhost, drawShadow, drawUnit } from './isoDraw';
import { arrow, className, COLOR } from './ui';
import { finishCombat, session } from './session';
import { hasSprite, loadSprites, playWalk, standingSprite, walkingSprite } from './sprites';
import { blockCounts, blockImage, loadTiles, propImage } from './tiles';

const BASE: [string, string][] = [['attack', 'Attack'], ['push', 'Push'], ['pull', 'Pull'], ['throw', 'Throw'], ['use_well', 'Well']];
/** Above every tile: highlight outlines, arrows and labels stay readable behind tall blocks. */
const TOP = 1000;
const MAX_ZOOM = 4; // the size the tiles are painted at
const DRAG_SLOP = 6;
const STEP_MS = 160;
/** Art is shared by every enemy of a kind: 'rat2' uses 'rat'. */
const artOf = (u: Unit) => u.id.replace(/\d+$/, '');

type Part = 'turn' | 'zoom' | 'info' | 'unit' | 'actions' | 'menu' | 'toast' | 'result';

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
  /** Before the first turn: the player arranges the crew. */
  private deploying = false;
  private facing = new Map<string, Facing>();
  /** The unit now walking; its own sprite is on the move and input waits. */
  private walking: string | null = null;

  constructor() {
    super('combat');
  }

  private center = (p: Pos) => isoCenter(p, this.combat.grid.heightAt(p), this.origin);
  private actionName = (mode: string) => BASE.find(([m]) => m === mode)?.[1] ?? SKILLS[mode]?.name ?? mode;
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
    this.facing = new Map();
    this.walking = null;
    this.gfx = this.add.graphics().setDepth(TOP);

    const hud = mount(this, 'hud');
    const names: Part[] = ['turn', 'zoom', 'info', 'unit', 'actions', 'menu', 'toast', 'result'];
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
      const free = !this.walking && this.combat.outcome() === 'ongoing' && u?.side === 'party' && !u.moved;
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

  /** Slide the unit's sprite along its steps, then draw the board as it now is. */
  private walk(u: Unit, from: Pos, path: Pos[]) {
    this.walking = u.id;
    const who = artOf(u);
    const sprite = walkingSprite(this, who, this.center(from));
    const step = (i: number, at: Pos) => {
      if (i === path.length) {
        sprite.destroy();
        this.walking = null;
        this.render();
        return;
      }
      const next = path[i];
      const facing = facingOf(at, next);
      this.facing.set(u.id, facing);
      playWalk(sprite.setDepth(Math.max(depthOf(at, 2), depthOf(next, 2))), who, facing);
      const to = this.center(next);
      this.tweens.add({ targets: sprite, x: to.x, y: to.y + 2, duration: STEP_MS, onComplete: () => step(i + 1, next) });
    };
    step(0, from);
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
      else if (!this.deploying) this.facing.set(id, facingOf(from, to));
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
    this.deploying = false;
    this.selected = null;
    this.message = 'Pick one of your units.';
    this.render();
  }

  private chooseMode(action: string) {
    if (this.combat.outcome() !== 'ongoing' || !this.selected) return;
    this.mode = this.mode === action ? 'move' : action;
    const n = this.mode === 'move' ? 0 : this.combat.actTargets(this.selected, this.mode).length;
    this.message = this.mode !== 'move' && n === 0 ? 'No targets for that action.' : '';
    this.render();
  }

  private endTurn() {
    if (this.deploying || this.walking || this.combat.outcome() !== 'ongoing') return;
    this.combat.endPartyTurn();
    this.mode = 'move';
    if (this.selected && !this.combat.order().some((u) => u.id === this.selected)) this.selected = null;
    this.message = 'Enemy turn done.';
    this.render();
  }

  private onTile(pointer: Phaser.Input.Pointer) {
    const c = this.combat;
    if (this.walking || c.outcome() !== 'ongoing') return;
    const t = this.tileAt(pointer);
    if (!t) return;
    const here = c.at(t);
    if (this.selected && this.mode !== 'move') {
      const actor = c.order().find((u) => u.id === this.selected);
      const r = c.act(this.selected, this.mode, t);
      if (r.ok && actor && (actor.pos.x !== t.x || actor.pos.y !== t.y)) this.facing.set(actor.id, facingOf(actor.pos, t));
      this.message = r.ok ? `${this.actionName(this.mode)}!` : `Can't: ${r.error}`;
      if (r.ok) this.mode = 'move';
    } else if (here && here.side === 'party') {
      this.selected = here.id;
      this.message = '';
    } else if (this.selected && this.deploying) {
      const r = c.deploy(this.selected, t);
      this.message = r.ok ? '' : `Can't: ${r.error}`;
    } else if (this.selected) {
      const mover = c.order().find((u) => u.id === this.selected);
      const from = mover && { ...mover.pos };
      const others = [...c.order().filter((u) => u !== mover).map((u) => u.pos), ...c.props.map((p) => p.pos)];
      const r = c.move(this.selected, t);
      this.message = r.ok ? '' : `Can't: ${r.error}`;
      if (r.ok && mover && from && hasSprite(this, artOf(mover))) this.walk(mover, from, c.grid.path(from, t, others));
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
      const t = this.add.text(x, y, s, { fontFamily: '"Pixelify Sans", "Trebuchet MS", sans-serif', fontSize: '12px', fontStyle: 'bold', color, stroke: '#101216', strokeThickness: 3, resolution: 3 });
      this.dynamic.push(t.setOrigin(0.5).setDepth(TOP + 1));
    };

    c.grid.tiles.forEach((row, y) =>
      row.forEach((t, x) => {
        if (t.kind === 'void') return;
        const p = { x, y };
        if (counts) this.dynamic.push(blockImage(this, theme, blockFrame(t.kind, p, t.height, counts)!, this.center(p)).setDepth(depthOf(p, 0)));
        else drawBlock(layer(p, 0), this.center(p), t.kind, t.kind === 'floor' ? floor : COLOR[t.kind], t.height);
      }),
    );
    c.warnings.forEach((p) => dashedDiamond(g, this.center(p), COLOR.warn));

    const sel = this.selected ? c.order().find((u) => u.id === this.selected) : undefined;
    if (sel || this.deploying) {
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
    }

    c.props.forEach((p) => {
      drawShadow(layer(p.pos, 2), this.center(p.pos));
      this.dynamic.push(propImage(this, p.kind, this.center(p.pos)).setDepth(depthOf(p.pos, 2)));
    });

    c.intents.forEach((i) => {
      const from = c.order().find((u) => u.id === i.unitId);
      if (!from) return;
      const a = this.center(from.pos);
      const b = this.center(i.target);
      arrow(g, a.x, a.y - 10, b.x, b.y, COLOR.intent);
    });

    const occupied = this.occupied();
    c.order().forEach((u) => {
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
        const draw = (depth: number, alpha: number) => this.dynamic.push(standingSprite(this, who, this.facingFor(u), at).setDepth(depth).setAlpha(alpha));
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
    });
  }

  /** The window about whatever the pointer is over. */
  private renderInfo() {
    const p = this.hovered;
    if (!p) return this.show('info', null);
    const c = this.combat;
    const t = c.grid.tiles[p.y][p.x];
    const u = c.at(p);
    const ground = el('p', { class: 'muted' }, `${t.kind[0].toUpperCase()}${t.kind.slice(1)}, height ${t.height}`);
    if (!u) return this.show('info', panel('info', null, ground));
    const intent = c.intents.find((i) => i.unitId === u.id);
    const target = intent && c.at(intent.target);
    this.show('info', panel('info', this.unitName(u),
      el('p', {}, `HP ${u.hp} of ${u.maxHp}`),
      meter(u.hp, u.maxHp, u.side),
      u.wet || u.prone ? el('p', { class: 'note' }, [u.wet && 'Wet', u.prone && 'Knocked down'].filter(Boolean).join(', ')) : null,
      intent ? el('p', {}, target ? `Will attack ${this.unitName(target)}` : 'Will move in') : null,
      ground));
  }

  /** The selected unit's actions, in a small window beside it. While aiming it shrinks so it hides no targets. */
  private renderMenu(sel: Unit | undefined) {
    const c = this.combat;
    if (!sel || sel.acted || this.deploying || this.walking || this.carry || c.outcome() !== 'ongoing') return this.show('menu', null);
    // only what would hit something from here
    const usable = (ids: string[]) => ids.filter((id) => c.actTargets(sel.id, id).length);
    const action = (id: string) => button(this.actionName(id), () => this.chooseMode(id));
    const basic = usable(BASE.map(([id]) => id));
    const skills = usable(sel.skills ?? []);
    this.show('menu', this.mode === 'move'
      ? panel('menu', null,
          ...basic.map(action),
          skills.length ? el('div', { class: basic.length ? 'skills' : 'skills first' }, ...skills.map(action)) : null,
          basic.length || skills.length ? null : el('p', { class: 'muted' }, 'Nothing in reach'))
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

    this.show('turn', panel('turn', this.deploying ? 'Set up' : `Turn ${c.turn}`, el('p', { class: 'muted' }, THEMES[session.run.theme].name)));

    this.show('unit', sel
      ? panel('unit', this.unitName(sel),
          character ? el('p', { class: 'muted' }, className(character.classId)) : null,
          el('p', {}, `HP ${sel.hp} of ${sel.maxHp}`),
          meter(sel.hp, sel.maxHp, 'party'),
          this.deploying ? null : el('p', {}, `Move ${sel.moved ? 'used' : 'ready'}, action ${sel.acted ? 'used' : 'ready'}`))
      : null);

    this.show('actions', panel('actions', null, this.deploying
      ? button('Begin battle', () => this.beginBattle(), { class: 'primary end' })
      : button('End turn', () => this.endTurn(), { class: 'primary end' })));
    this.renderMenu(sel);

    this.show('toast', this.message ? panel('toast', null, el('p', {}, this.message)) : null);

    const out = c.outcome();
    if (out === 'ongoing') return this.show('result', null);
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
