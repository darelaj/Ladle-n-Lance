import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { EVENTS } from '../data/events';
import { RELICS } from '../data/relics';
import { starterRoster } from '../data/recruits';
import { effectiveStats, newCharacter } from './character';
import { createCombat } from './combat';
import { parseMap } from './grid';
import { generateAreaRoute } from './routegen';
import { startRun } from './run';
import { loadRun, serializeRun } from './save';
import type { Unit } from './types';

const grid = (rows: string[]) => parseMap(rows, { min: 1, max: 11 });
const u = (id: string, side: Unit['side'], x: number, y: number, over: Partial<Unit> = {}): Unit => ({
  id, side, pos: { x, y }, hp: 20, maxHp: 20, moved: false, acted: false, ...over,
});

describe('relics', () => {
  test('8 tactical relics exist and apply stat mods via effectiveStats', () => {
    expect(Object.keys(RELICS)).toHaveLength(8);
    Object.values(RELICS).forEach((r) => {
      expect(r.name).not.toBe('');
      expect(r.desc).not.toBe('');
    });

    const ch = newCharacter('c1', 'Sally');
    const base = effectiveStats(ch);
    const boosted = effectiveStats(ch, { relics: ['spiked_soles', 'ember_core', 'asbestos_cloak'] });
    expect(boosted.move).toBe(base.move + 1);
    expect(boosted.damage).toBe(base.damage + 1);
    expect(boosted.resist).toBe(base.resist + 1);
    expect(boosted.maxHp).toBe(base.maxHp + 2);
  });

  test('iron_bumper adds wall slam damage and vampiric_ladle heals party attacker on KO', () => {
    const c = createCombat(grid(['...B']), [
      u('a', 'party', 1, 0, { hp: 10, maxHp: 20 }),
      u('e', 'enemy', 2, 0, { hp: 2, maxHp: 10 }),
    ], [], { wallSlamBonus: RELICS.iron_bumper.wallSlamBonus, koHeal: RELICS.vampiric_ladle.koHeal });
    // Push enemy into B wall: default slam 2 + wallSlamBonus 2 = 4 dmg -> kills enemy
    expect(c.act('a', 'push', { x: 2, y: 0 }).ok).toBe(true);
    expect(c.units.find((x) => x.id === 'e')!.hp).toBe(0);

    // Separate KO heal test using attack
    const c2 = createCombat(grid(['....']), [
      u('a', 'party', 0, 0, { hp: 10, maxHp: 20 }),
      u('e', 'enemy', 1, 0, { hp: 2, maxHp: 10 }),
    ], [], { koHeal: RELICS.vampiric_ladle.koHeal });
    expect(c2.act('a', 'attack', { x: 1, y: 0 }).ok).toBe(true);
    expect(c2.units.find((x) => x.id === 'a')!.hp).toBe(12);
  });

  test('beating area boss offers 3 relic choices and pickRelic grants the relic', () => {
    const run = startRun(starterRoster(), undefined, undefined, 7);
    const stepForward = () => {
      const opts = run.options();
      if (opts.length) return run.choose(opts[0]);
      const k = run.current().kind;
      if (k === 'camp') run.leaveCamp();
      else if (k === 'recruit') run.resolveRecruit(true);
      else if (k === 'shop') run.leaveShop();
      else if (k === 'treasure') run.openTreasure();
      else if (k === 'event') run.resolveEvent(0);
      else {
        run.startCombat();
        run.combat!.units.filter((x) => x.side === 'enemy').forEach((x) => (x.hp = 0));
        run.finishCombat('won');
      }
    };
    while (run.area === 0 && run.status() === 'ongoing') stepForward();
    expect(run.area).toBe(1);
    expect(run.relicChoices).toHaveLength(3);
    expect(new Set(run.relicChoices).size).toBe(3);

    const pick = run.relicChoices[1];
    expect(run.pickRelic(pick).ok).toBe(true);
    expect(run.relics).toEqual([pick]);
    expect(run.relicChoices).toEqual([]);
  });

  test('scholars_bell gives extra class point and merchants_ledger boosts coins', () => {
    const run = startRun(starterRoster(), undefined, undefined, 3);
    run.relics.push('scholars_bell', 'merchants_ledger');
    while (run.current().kind !== 'combat') {
      if (run.options().length) run.choose(run.options()[0]);
      else run.leaveCamp();
    }
    const enc = run.current().encounter!;
    const beforePts = run.roster[0].classPoints;
    run.startCombat();
    run.combat!.units.filter((x) => x.side === 'enemy').forEach((x) => (x.hp = 0));
    run.finishCombat('won');
    expect(run.roster[0].classPoints).toBe(beforePts + balance.classPointsPerWin + 1);
    expect(run.coins).toBe(Math.round(balance.coins[enc] * 1.3));
  });
});

describe('gear upgrades', () => {
  test('upgrading gear at shop costs coins (+1: 20, +2: 35) and scales stats', () => {
    const run = startRun(starterRoster(), undefined, undefined, 3);
    const ch = run.roster[0];
    expect(run.takeGear(ch.id, 'rubber_boots').ok).toBe(true);
    expect(run.takeGear(run.roster[1].id, 'frying_pan').ok).toBe(true);

    const walkKind = (kind: string) => {
      const goal = run.nodes.findIndex((n) => n.kind === kind);
      const reaches = (from: number): boolean => from === goal || (run.nodes[from].next ?? []).some(reaches);
      while (run.options().length || run.current().kind !== kind) {
        if (run.options().length) run.choose(run.options().find(reaches) ?? run.options()[0]);
        else if (run.current().kind === 'camp') run.leaveCamp();
        else if (run.current().kind === 'recruit') run.resolveRecruit(false);
        else if (run.current().kind === 'treasure') run.openTreasure();
        else if (run.current().kind === 'event') {
          const idx = Math.max(0, run.currentEvent()?.choices.findIndex((c) => !c.costCoins || run.coins >= c.costCoins) ?? 0);
          run.resolveEvent(idx);
        } else {
          run.startCombat();
          run.combat!.units.filter((x) => x.side === 'enemy').forEach((x) => (x.hp = 0));
          run.finishCombat('won');
        }
      }
    };
    walkKind('shop');

    run.coins = balance.shop.upgrade[0] - 1;
    expect(run.upgradeGear('rubber_boots').ok).toBe(false);

    run.coins = balance.shop.upgrade[0] + balance.shop.upgrade[1];
    const baseResist = effectiveStats(ch).resist;
    expect(run.upgradeGear('rubber_boots').ok).toBe(true);
    expect(run.gearLevels.rubber_boots).toBe(1);
    expect(effectiveStats(ch, { gearLevels: run.gearLevels }).resist).toBe(baseResist + 1);

    expect(run.upgradeGear('rubber_boots').ok).toBe(true);
    expect(run.gearLevels.rubber_boots).toBe(2);
    expect(effectiveStats(ch, { gearLevels: run.gearLevels }).resist).toBe(baseResist + 2);
    expect(run.coins).toBe(0);

    run.coins = 999;
    expect(run.upgradeGear('rubber_boots').ok).toBe(false); // max +2

    const panCh = run.roster[1];
    const baseHp = effectiveStats(panCh).maxHp;
    expect(effectiveStats(panCh, { gearLevels: { frying_pan: 1 } }).maxHp).toBe(baseHp + 2);
  });
});

describe('random map events & snapshot persistence', () => {
  test('6 events exist and route generation includes event nodes', () => {
    expect(EVENTS).toHaveLength(6);
    EVENTS.forEach((e) => expect(e.choices.length).toBeGreaterThanOrEqual(2));
    const nodes = generateAreaRoute(0, 7);
    expect(nodes.some((n) => n.kind === 'event')).toBe(true);
  });

  test('resolving an event applies reward and RunSnapshot persists relics, choices, gearLevels, and eventId', () => {
    const run = startRun(starterRoster(), undefined, undefined, 7);
    const goal = run.nodes.findIndex((n) => n.kind === 'event');
    const reaches = (from: number): boolean => from === goal || (run.nodes[from].next ?? []).some(reaches);
    while (run.options().length || run.current().kind !== 'event') {
      if (run.options().length) run.choose(run.options().find(reaches) ?? run.options()[0]);
      else if (run.current().kind === 'camp') run.leaveCamp();
      else if (run.current().kind === 'shop') run.leaveShop();
      else if (run.current().kind === 'recruit') run.resolveRecruit(false);
      else if (run.current().kind === 'treasure') run.openTreasure();
      else {
        run.startCombat();
        run.combat!.units.filter((x) => x.side === 'enemy').forEach((x) => (x.hp = 0));
        run.finishCombat('won');
      }
    }
    const ev = run.currentEvent();
    expect(ev).not.toBeNull();
    run.relics.push('ember_core');
    run.gearLevels.frying_pan = 1;
    run.relicChoices = ['iron_bumper', 'spiked_soles', 'vampiric_ladle'];

    const reloaded = loadRun(serializeRun(run.snapshot()!), run.roster)!;
    expect(reloaded.relics).toEqual(['ember_core']);
    expect(reloaded.gearLevels).toEqual({ frying_pan: 1 });
    expect(reloaded.relicChoices).toEqual(['iron_bumper', 'spiked_soles', 'vampiric_ladle']);
    expect(reloaded.currentEvent()?.id).toBe(ev!.id);

    const freeIdx = ev!.choices.findIndex((c) => !c.costCoins);
    expect(reloaded.resolveEvent(freeIdx).ok).toBe(true);
    expect(reloaded.eventId).toBeNull();
  });
});
