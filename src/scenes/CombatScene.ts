import Phaser from 'phaser';
import { createCombat } from '../core/combat';
import type { Combat } from '../core/combat';
import { parseMap } from '../core/grid';
import type { Pos } from '../core/grid';
import { scheduleTide } from '../core/terrain';
import type { Unit } from '../core/types';
import { MAPS } from '../data/maps';
import { arrow, COLOR, dashedRect, makeButton } from './ui';
import type { Button } from './ui';

const TILE = 64;
const OX = 24;
const OY = 24;
const PANEL_X = 500;
const ACTIONS: [string, string][] = [['attack', 'Serang'], ['push', 'Dorong'], ['pull', 'Tarik'], ['throw', 'Lempar']];
const ACTION_NAME = Object.fromEntries(ACTIONS);

const px = (p: Pos) => OX + p.x * TILE;
const py = (p: Pos) => OY + p.y * TILE;
const cx = (p: Pos) => px(p) + TILE / 2;
const cy = (p: Pos) => py(p) + TILE / 2;

export class CombatScene extends Phaser.Scene {
  private combat!: Combat;
  private selected: string | null = null;
  private mode = 'move';
  private message = 'Klik unit hijau.';
  private gfx!: Phaser.GameObjects.Graphics;
  private dynamic: Phaser.GameObjects.GameObject[] = [];
  private actionButtons: Record<string, Button> = {};
  private info!: Phaser.GameObjects.Text;

  constructor() {
    super('combat');
  }

  create() {
    const map = MAPS.alley7;
    const grid = parseMap(map.rows);
    const unit = (id: string, side: Unit['side'], pos: Pos, hp: number): Unit => ({ id, side, pos, hp, maxHp: hp, moved: false, acted: false });
    const units = [
      unit('p1', 'party', grid.spawns.party[0], 10),
      unit('p2', 'party', grid.spawns.party[1], 10),
      unit('e1', 'enemy', grid.spawns.enemy[0], 12),
    ];
    const props = (map.props ?? []).map((p, i) => ({ id: `prop${i}`, kind: p.kind, pos: { x: p.x, y: p.y } }));
    this.combat = createCombat(grid, units, props);
    scheduleTide(this.combat, [{ x: 3, y: 3 }, { x: 3, y: 4 }], 3);
    this.selected = null;
    this.mode = 'move';
    this.message = 'Klik unit hijau.';
    this.dynamic = [];

    this.gfx = this.add.graphics();
    this.info = this.add.text(PANEL_X, 24, '', { fontFamily: 'monospace', fontSize: '15px', color: '#dddddd', wordWrap: { width: 280 } });
    ACTIONS.forEach(([action, label], i) => {
      this.actionButtons[action] = makeButton(this, PANEL_X, 200 + i * 48, 140, 40, label, () => this.chooseMode(action));
    });
    makeButton(this, PANEL_X, 410, 200, 44, 'Akhiri giliran', () => this.endTurn());
    const onDown = (p: Phaser.Input.Pointer) => this.onTile(p);
    this.input.on('pointerdown', onDown);
    this.events.once('shutdown', () => this.input.off('pointerdown', onDown));
    this.render();
  }

  private chooseMode(action: string) {
    if (this.combat.outcome() !== 'ongoing') return;
    if (!this.selected) {
      this.message = 'Pilih unit dulu.';
    } else {
      this.mode = this.mode === action ? 'move' : action;
      const n = this.mode === 'move' ? 0 : this.combat.actTargets(this.selected, this.mode).length;
      this.message = this.mode !== 'move' && n === 0 ? 'Tidak ada target untuk aksi itu.' : '';
    }
    this.render();
  }

  private endTurn() {
    if (this.combat.outcome() !== 'ongoing') return;
    this.combat.endPartyTurn();
    this.mode = 'move';
    const s = this.selected && this.combat.order().find((u) => u.id === this.selected);
    if (!s) this.selected = null;
    this.message = 'Giliran musuh selesai.';
    this.render();
  }

  private onTile(pointer: Phaser.Input.Pointer) {
    if (this.combat.outcome() !== 'ongoing') return;
    const t = { x: Math.floor((pointer.x - OX) / TILE), y: Math.floor((pointer.y - OY) / TILE) };
    if (!this.combat.grid.inBounds(t) || pointer.x < OX || pointer.y < OY) return;
    const here = this.combat.at(t);
    if (this.selected && this.mode !== 'move') {
      const r = this.combat.act(this.selected, this.mode, t);
      this.message = r.ok ? `${ACTION_NAME[this.mode]}!` : `Tidak bisa: ${r.error}`;
      if (r.ok) this.mode = 'move';
    } else if (here && here.side === 'party') {
      this.selected = here.id;
      this.message = '';
    } else if (this.selected) {
      const r = this.combat.move(this.selected, t);
      this.message = r.ok ? '' : `Tidak bisa: ${r.error}`;
    }
    this.render();
  }

  private render() {
    const c = this.combat;
    const g = this.gfx;
    g.clear();
    this.dynamic.forEach((o) => o.destroy());
    this.dynamic = [];
    const label = (x: number, y: number, s: string, color = '#ffffff', size = '14px') => {
      const t = this.add.text(x, y, s, { fontFamily: 'monospace', fontSize: size, color }).setOrigin(0.5);
      this.dynamic.push(t);
      return t;
    };
    const tint = (p: Pos, color: number, alpha: number) => {
      g.fillStyle(color, alpha);
      g.fillRect(px(p) + 2, py(p) + 2, TILE - 4, TILE - 4);
    };

    for (let y = 0; y < c.grid.height; y++) {
      for (let x = 0; x < c.grid.width; x++) {
        const kind = c.grid.tiles[y][x].kind;
        if (kind === 'void') continue;
        tint({ x, y }, COLOR[kind], 1);
        if (kind === 'well') label(cx({ x, y }), cy({ x, y }), 'W', '#222222', '20px');
        if (kind === 'slick') label(cx({ x, y }), cy({ x, y }), '=', '#226', '20px');
      }
    }
    c.warnings.forEach((p) => dashedRect(g, px(p) + 3, py(p) + 3, TILE - 6, TILE - 6, COLOR.warn));

    const sel = this.selected ? c.order().find((u) => u.id === this.selected) : undefined;
    if (sel) {
      const tiles = this.mode === 'move' ? c.moveTargets(sel.id) : c.actTargets(sel.id, this.mode);
      tiles.forEach((p) => tint(p, this.mode === 'move' ? COLOR.move : COLOR.target, 0.55));
    }

    c.props.forEach((p) => {
      g.fillStyle(COLOR[p.kind], 1);
      g.fillRect(px(p.pos) + 18, py(p.pos) + 18, TILE - 36, TILE - 36);
      label(cx(p.pos), cy(p.pos), p.kind === 'bucket' ? 'E' : 'T', '#000000');
    });

    c.order().forEach((u) => {
      const done = u.side === 'party' && u.moved && u.acted;
      g.fillStyle(u.side === 'party' ? COLOR.party : COLOR.enemy, done ? 0.5 : 1);
      g.fillRect(px(u.pos) + 8, py(u.pos) + 8, TILE - 16, TILE - 16);
      label(cx(u.pos), cy(u.pos) - 8, u.id);
      label(cx(u.pos), cy(u.pos) + 10, `${u.hp}/${u.maxHp}${u.wet ? ' ~' : ''}`, '#ffffff', '12px');
      if (u.id === this.selected) {
        g.lineStyle(3, COLOR.select, 1);
        g.strokeRect(px(u.pos) + 4, py(u.pos) + 4, TILE - 8, TILE - 8);
      }
    });

    c.intents.forEach((i) => {
      const from = c.order().find((u) => u.id === i.unitId);
      if (from) arrow(g, cx(from.pos), cy(from.pos), cx(i.target), cy(i.target), COLOR.intent);
    });

    for (const [action, btn] of Object.entries(this.actionButtons)) btn.setActive2(this.mode === action);
    const lines = [`Giliran ${c.turn}`, sel ? `${sel.id}: gerak ${sel.moved ? 'x' : 'ok'}, aksi ${sel.acted ? 'x' : 'ok'}` : 'Belum ada unit dipilih', this.mode === 'move' ? 'Mode: gerak' : `Mode: ${ACTION_NAME[this.mode]}`, this.message];
    this.info.setText(lines.join('\n\n'));

    const out = c.outcome();
    if (out !== 'ongoing') {
      const shade = this.add.rectangle(400, 260, 800, 520, 0x000000, 0.6);
      const text = this.add.text(400, 220, out === 'won' ? 'MENANG!' : 'KALAH', { fontFamily: 'monospace', fontSize: '56px', color: '#ffffff' }).setOrigin(0.5);
      const again = makeButton(this, 300, 290, 200, 48, 'Main lagi', () => this.scene.restart());
      this.dynamic.push(shade, text, again);
    }
  }
}
