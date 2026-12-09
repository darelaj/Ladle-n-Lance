import Phaser from 'phaser';
import type { Combat } from '../core/combat';
import type { Pos } from '../core/grid';
import { SKILLS } from '../data/classes';
import { arrow, COLOR, dashedRect, makeButton } from './ui';
import type { Button } from './ui';
import { finishCombat, session } from './session';

const BASE: [string, string][] = [['attack', 'Serang'], ['push', 'Dorong'], ['pull', 'Tarik'], ['throw', 'Lempar'], ['use_well', 'Sumur']];
const OX = 24;
const OY = 24;

export class CombatScene extends Phaser.Scene {
  private combat!: Combat;
  private tile = 64;
  private panelX = 500;
  private selected: string | null = null;
  private mode = 'move';
  private message = 'Klik unit hijau.';
  private gfx!: Phaser.GameObjects.Graphics;
  private dynamic: Phaser.GameObjects.GameObject[] = [];
  private buttons: Record<string, Button> = {};
  private skillButtons: Button[] = [];
  private info!: Phaser.GameObjects.Text;
  private finished = false;

  constructor() {
    super('combat');
  }

  private px = (p: Pos) => OX + p.x * this.tile;
  private py = (p: Pos) => OY + p.y * this.tile;
  private cx = (p: Pos) => this.px(p) + this.tile / 2;
  private cy = (p: Pos) => this.py(p) + this.tile / 2;
  private name = (mode: string) => BASE.find(([m]) => m === mode)?.[1] ?? SKILLS[mode]?.name ?? mode;

  create() {
    const run = session.run;
    if (!run.combat) {
      this.scene.start('map');
      return;
    }
    this.combat = run.combat;
    this.tile = Math.min(64, Math.floor(470 / Math.max(this.combat.grid.width, this.combat.grid.height)));
    this.panelX = OX + this.combat.grid.width * this.tile + 24;
    this.selected = null;
    this.mode = 'move';
    this.message = 'Klik unit hijau.';
    this.dynamic = [];
    this.skillButtons = [];
    this.finished = false;

    this.gfx = this.add.graphics();
    this.info = this.add.text(this.panelX, 16, '', { fontFamily: 'monospace', fontSize: '14px', color: '#dddddd', wordWrap: { width: 800 - this.panelX - 12 } });
    BASE.forEach(([action, label], i) => {
      this.buttons[action] = makeButton(this, this.panelX, 190 + i * 40, 120, 34, label, () => this.chooseMode(action));
    });
    makeButton(this, this.panelX, 400, 200, 44, 'Akhiri giliran', () => this.endTurn());
    const onDown = (p: Phaser.Input.Pointer) => this.onTile(p);
    this.input.on('pointerdown', onDown);
    this.events.once('shutdown', () => this.input.off('pointerdown', onDown));
    this.render();
  }

  private buildSkillButtons() {
    this.skillButtons.forEach((b) => b.destroy());
    this.skillButtons = [];
    const u = this.selected ? this.combat.order().find((x) => x.id === this.selected) : undefined;
    (u?.skills ?? []).forEach((id, i) => {
      const b = makeButton(this, this.panelX + 130, 190 + i * 40, Math.min(150, 800 - this.panelX - 140), 34, SKILLS[id].name, () => this.chooseMode(id));
      this.buttons[id] = b;
      this.skillButtons.push(b);
    });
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
    if (this.selected && !this.combat.order().some((u) => u.id === this.selected)) this.selected = null;
    this.message = 'Giliran musuh selesai.';
    this.render();
  }

  private onTile(pointer: Phaser.Input.Pointer) {
    const c = this.combat;
    if (c.outcome() !== 'ongoing') return;
    const t = { x: Math.floor((pointer.x - OX) / this.tile), y: Math.floor((pointer.y - OY) / this.tile) };
    if (pointer.x < OX || pointer.y < OY || !c.grid.inBounds(t)) return;
    const here = c.at(t);
    let reselect = false;
    if (this.selected && this.mode !== 'move') {
      const r = c.act(this.selected, this.mode, t);
      this.message = r.ok ? `${this.name(this.mode)}!` : `Tidak bisa: ${r.error}`;
      if (r.ok) this.mode = 'move';
    } else if (here && here.side === 'party') {
      this.selected = here.id;
      this.message = '';
      reselect = true;
    } else if (this.selected) {
      const r = c.move(this.selected, t);
      this.message = r.ok ? '' : `Tidak bisa: ${r.error}`;
    }
    if (reselect) this.buildSkillButtons();
    this.render();
  }

  private render() {
    const c = this.combat;
    const g = this.gfx;
    const T = this.tile;
    g.clear();
    this.dynamic.forEach((o) => o.destroy());
    this.dynamic = [];
    const small = T < 50;
    const label = (x: number, y: number, s: string, color = '#ffffff', size = small ? '10px' : '14px') => {
      const t = this.add.text(x, y, s, { fontFamily: 'monospace', fontSize: size, color }).setOrigin(0.5);
      this.dynamic.push(t);
    };
    const tint = (p: Pos, color: number, alpha: number) => {
      g.fillStyle(color, alpha);
      g.fillRect(this.px(p) + 2, this.py(p) + 2, T - 4, T - 4);
    };

    for (let y = 0; y < c.grid.height; y++) {
      for (let x = 0; x < c.grid.width; x++) {
        const kind = c.grid.tiles[y][x].kind;
        if (kind === 'void') continue;
        const p = { x, y };
        tint(p, COLOR[kind], 1);
        if (kind === 'well') label(this.cx(p), this.cy(p), 'W', '#222222', '20px');
        if (kind === 'slick') label(this.cx(p), this.cy(p), '=', '#226', '20px');
      }
    }
    c.warnings.forEach((p) => dashedRect(g, this.px(p) + 3, this.py(p) + 3, T - 6, T - 6, COLOR.warn));

    const sel = this.selected ? c.order().find((u) => u.id === this.selected) : undefined;
    if (sel) {
      const tiles = this.mode === 'move' ? c.moveTargets(sel.id) : c.actTargets(sel.id, this.mode);
      tiles.forEach((p) => tint(p, this.mode === 'move' ? COLOR.move : COLOR.target, 0.55));
    }

    c.props.forEach((p) => {
      g.fillStyle(COLOR[p.kind], 1);
      const m = Math.floor(T * 0.28);
      g.fillRect(this.px(p.pos) + m, this.py(p.pos) + m, T - 2 * m, T - 2 * m);
      label(this.cx(p.pos), this.cy(p.pos), p.kind === 'bucket' ? 'E' : 'T', '#000000');
    });

    c.order().forEach((u) => {
      const done = u.side === 'party' && u.moved && u.acted;
      g.fillStyle(u.side === 'party' ? COLOR.party : COLOR.enemy, done ? 0.5 : 1);
      g.fillRect(this.px(u.pos) + 6, this.py(u.pos) + 6, T - 12, T - 12);
      label(this.cx(u.pos), this.cy(u.pos) - T * 0.14, u.id);
      label(this.cx(u.pos), this.cy(u.pos) + T * 0.16, `${u.hp}/${u.maxHp}${u.wet ? '~' : ''}${u.prone ? 'v' : ''}`, '#ffffff', small ? '9px' : '12px');
      if (u.id === this.selected) {
        g.lineStyle(3, COLOR.select, 1);
        g.strokeRect(this.px(u.pos) + 3, this.py(u.pos) + 3, T - 6, T - 6);
      }
    });

    c.intents.forEach((i) => {
      const from = c.order().find((u) => u.id === i.unitId);
      if (from) arrow(g, this.cx(from.pos), this.cy(from.pos), this.cx(i.target), this.cy(i.target), COLOR.intent);
    });

    for (const [action, btn] of Object.entries(this.buttons)) if (btn.active) btn.setActive2(this.mode === action);
    const lines = [
      `Giliran ${c.turn}`,
      sel ? `${sel.id}: gerak ${sel.moved ? 'x' : 'ok'}, aksi ${sel.acted ? 'x' : 'ok'}` : 'Belum ada unit dipilih',
      this.mode === 'move' ? 'Mode: gerak' : `Mode: ${this.name(this.mode)}`,
      this.message,
    ];
    this.info.setText(lines.join('\n'));

    const out = c.outcome();
    if (out !== 'ongoing') {
      const shade = this.add.rectangle(400, 260, 800, 520, 0x000000, 0.6);
      const text = this.add.text(400, 210, out === 'won' ? 'MENANG!' : 'KALAH', { fontFamily: 'monospace', fontSize: '56px', color: '#ffffff' }).setOrigin(0.5);
      const next = makeButton(this, 300, 280, 200, 48, 'Lanjut', () => {
        if (this.finished) return;
        this.finished = true;
        finishCombat(out);
        this.scene.start('map');
      });
      this.dynamic.push(shade, text, next);
    }
  }
}
