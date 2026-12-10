import Phaser from 'phaser';
import type { Combat } from '../core/combat';
import type { Pos } from '../core/grid';
import { SKILLS } from '../data/classes';
import { THEMES } from '../data/themes';
import { depthOf, isCovered, isoCenter, isoOrigin, pickTile } from './iso';
import type { Point } from './iso';
import { dashedDiamond, diamond, drawBlock, drawGhost, drawProp, drawUnit } from './isoDraw';
import { arrow, COLOR, makeButton } from './ui';
import type { Button } from './ui';
import { finishCombat, session } from './session';

const BASE: [string, string][] = [['attack', 'Attack'], ['push', 'Push'], ['pull', 'Pull'], ['throw', 'Throw'], ['use_well', 'Well']];
/** The board takes the left part of the screen; the panel sits to its right. */
const BOARD = { w: 720, h: 540 };
const PANEL_X = 728;
const PANEL_W = 220;
/** Above every tile: highlights outlines, arrows and labels stay readable behind tall blocks. */
const TOP = 1000;

export class CombatScene extends Phaser.Scene {
  private combat!: Combat;
  private origin: Point = { x: 0, y: 0 };
  private tileText!: Phaser.GameObjects.Text;
  private hovered: Pos | null = null;
  private selected: string | null = null;
  private mode = 'move';
  private message = 'Click a green unit.';
  private gfx!: Phaser.GameObjects.Graphics;
  private dynamic: Phaser.GameObjects.GameObject[] = [];
  private buttons: Record<string, Button> = {};
  private skillButtons: Button[] = [];
  private info!: Phaser.GameObjects.Text;
  private finished = false;

  constructor() {
    super('combat');
  }

  private center = (p: Pos) => isoCenter(p, this.combat.grid.heightAt(p), this.origin);
  private name = (mode: string) => BASE.find(([m]) => m === mode)?.[1] ?? SKILLS[mode]?.name ?? mode;

  create() {
    const run = session.run;
    if (!run.combat) {
      this.scene.start('map');
      return;
    }
    this.combat = run.combat;
    this.origin = isoOrigin(this.combat.grid, BOARD);
    this.hovered = null;
    this.selected = null;
    this.mode = 'move';
    this.message = 'Click a green unit.';
    this.dynamic = [];
    this.skillButtons = [];
    this.finished = false;

    this.gfx = this.add.graphics().setDepth(TOP);
    const style = { fontFamily: 'monospace', fontSize: '14px', color: '#dddddd', wordWrap: { width: PANEL_W } };
    this.info = this.add.text(PANEL_X, 16, '', style);
    this.tileText = this.add.text(PANEL_X, 112, '', { ...style, color: '#9fb3c8', fontSize: '12px' });
    makeButton(this, PANEL_X, 140, PANEL_W, 38, 'End turn', () => this.endTurn());
    BASE.forEach(([action, label], i) => {
      this.buttons[action] = makeButton(this, PANEL_X + (i % 2) * 114, 186 + Math.floor(i / 2) * 40, 106, 34, label, () => this.chooseMode(action));
    });
    const onDown = (p: Phaser.Input.Pointer) => this.onTile(p);
    const onMove = (p: Phaser.Input.Pointer) => this.hover(this.tileAt(p));
    this.input.on('pointerdown', onDown).on('pointermove', onMove);
    this.events.once('shutdown', () => this.input.off('pointerdown', onDown).off('pointermove', onMove));
    this.render();
  }

  private buildSkillButtons() {
    this.skillButtons.forEach((b) => b.destroy());
    this.skillButtons = [];
    const u = this.selected ? this.combat.order().find((x) => x.id === this.selected) : undefined;
    (u?.skills ?? []).forEach((id, i) => {
      const b = makeButton(this, PANEL_X, 312 + i * 34, PANEL_W, 30, SKILLS[id].name, () => this.chooseMode(id));
      this.buttons[id] = b;
      this.skillButtons.push(b);
    });
  }

  private chooseMode(action: string) {
    if (this.combat.outcome() !== 'ongoing') return;
    if (!this.selected) {
      this.message = 'Select a unit first.';
    } else {
      this.mode = this.mode === action ? 'move' : action;
      const n = this.mode === 'move' ? 0 : this.combat.actTargets(this.selected, this.mode).length;
      this.message = this.mode !== 'move' && n === 0 ? 'No targets for that action.' : '';
    }
    this.render();
  }

  private endTurn() {
    if (this.combat.outcome() !== 'ongoing') return;
    this.combat.endPartyTurn();
    this.mode = 'move';
    if (this.selected && !this.combat.order().some((u) => u.id === this.selected)) this.selected = null;
    this.message = 'Enemy turn done.';
    this.render();
  }

  private tileAt(pointer: Phaser.Input.Pointer): Pos | null {
    const c = this.combat;
    if (pointer.x >= BOARD.w) return null;
    return pickTile(c.grid, pointer, this.origin, this.occupied());
  }

  /** Tiles with something standing on them. */
  private occupied(): Pos[] {
    return [...this.combat.order().map((u) => u.pos), ...this.combat.props.map((p) => p.pos)];
  }

  private hover(p: Pos | null) {
    if (p?.x === this.hovered?.x && p?.y === this.hovered?.y) return;
    this.hovered = p;
    const t = p && this.combat.grid.tiles[p.y][p.x];
    this.tileText.setText(t ? `Tile: ${t.kind}, height ${t.height}` : '');
    if (this.combat.outcome() === 'ongoing') this.render();
  }

  private onTile(pointer: Phaser.Input.Pointer) {
    const c = this.combat;
    if (c.outcome() !== 'ongoing') return;
    const t = this.tileAt(pointer);
    if (!t) return;
    const here = c.at(t);
    let reselect = false;
    if (this.selected && this.mode !== 'move') {
      const r = c.act(this.selected, this.mode, t);
      this.message = r.ok ? `${this.name(this.mode)}!` : `Can't: ${r.error}`;
      if (r.ok) this.mode = 'move';
    } else if (here && here.side === 'party') {
      this.selected = here.id;
      this.message = '';
      reselect = true;
    } else if (this.selected) {
      const r = c.move(this.selected, t);
      this.message = r.ok ? '' : `Can't: ${r.error}`;
    }
    if (reselect) this.buildSkillButtons();
    this.render();
  }

  private render() {
    const c = this.combat;
    const g = this.gfx;
    g.clear();
    this.dynamic.forEach((o) => o.destroy());
    this.dynamic = [];
    const floor = THEMES[session.run.theme].color;
    const layer = (p: Pos, n: number) => {
      const o = this.add.graphics().setDepth(depthOf(p, n));
      this.dynamic.push(o);
      return o;
    };
    const label = (x: number, y: number, s: string, color = '#ffffff') => {
      const t = this.add.text(x, y, s, { fontFamily: 'monospace', fontSize: '11px', color, stroke: '#101216', strokeThickness: 3 });
      this.dynamic.push(t.setOrigin(0.5).setDepth(TOP + 1));
    };

    c.grid.tiles.forEach((row, y) =>
      row.forEach((t, x) => {
        if (t.kind === 'void') return;
        const p = { x, y };
        drawBlock(layer(p, 0), this.center(p), t.kind, t.kind === 'floor' ? floor : COLOR[t.kind], t.height);
      }),
    );
    c.warnings.forEach((p) => dashedDiamond(g, this.center(p), COLOR.warn));

    const sel = this.selected ? c.order().find((u) => u.id === this.selected) : undefined;
    if (sel) {
      const tiles = this.mode === 'move' ? c.moveTargets(sel.id) : c.actTargets(sel.id, this.mode);
      const color = this.mode === 'move' ? COLOR.move : COLOR.target;
      tiles.forEach((p) => {
        layer(p, 1).fillStyle(color, 0.5).fillPoints(diamond(this.center(p), 4), true);
        g.lineStyle(1, color, 0.9).strokePoints(diamond(this.center(p), 6), true);
      });
      g.lineStyle(3, COLOR.select, 1).strokePoints(diamond(this.center(sel.pos), 4), true);
    }

    c.props.forEach((p) => drawProp(layer(p.pos, 2), this.center(p.pos), p.kind));

    c.intents.forEach((i) => {
      const from = c.order().find((u) => u.id === i.unitId);
      if (!from) return;
      const a = this.center(from.pos);
      const b = this.center(i.target);
      arrow(g, a.x, a.y - 10, b.x, b.y, COLOR.intent);
    });

    c.order().forEach((u) => {
      const at = this.center(u.pos);
      const done = u.side === 'party' && u.moved && u.acted;
      const color = u.side === 'party' ? COLOR.party : COLOR.enemy;
      drawUnit(layer(u.pos, 2), at, color, done ? 0.5 : 1);
      if (isCovered(c.grid, u.pos, this.origin, this.occupied())) drawGhost(g, at, color);
      // Just the HP by default, so labels do not cover the units behind; the full line on hover or selection.
      const focus = u.id === this.selected || (this.hovered?.x === u.pos.x && this.hovered?.y === u.pos.y);
      const status = `${u.wet ? ' wet' : ''}${u.prone ? ' down' : ''}`;
      label(at.x, at.y - 37, focus ? `${u.id} ${u.hp}/${u.maxHp}${status}` : `${u.hp}${status}`, u.side === 'party' ? '#b8f5c8' : '#ffc0b8');
    });

    for (const [action, btn] of Object.entries(this.buttons)) if (btn.active) btn.setActive2(this.mode === action);
    const lines = [
      `Turn ${c.turn}`,
      sel ? `${sel.id}: move ${sel.moved ? 'x' : 'ok'}, act ${sel.acted ? 'x' : 'ok'}` : 'No unit selected',
      this.mode === 'move' ? 'Mode: move' : `Mode: ${this.name(this.mode)}`,
      this.message,
    ];
    this.info.setText(lines.join('\n'));

    const out = c.outcome();
    if (out !== 'ongoing') {
      const shade = this.add.rectangle(480, 270, 960, 540, 0x000000, 0.6).setDepth(TOP + 2);
      const text = this.add.text(480, 220, out === 'won' ? 'VICTORY!' : 'DEFEAT', { fontFamily: 'monospace', fontSize: '56px', color: '#ffffff' }).setOrigin(0.5).setDepth(TOP + 3);
      const next = makeButton(this, 380, 290, 200, 48, 'Continue', () => {
        if (this.finished) return;
        this.finished = true;
        finishCombat(out);
        this.scene.start('map');
      });
      next.setDepth(TOP + 3);
      this.dynamic.push(shade, text, next);
    }
  }
}
