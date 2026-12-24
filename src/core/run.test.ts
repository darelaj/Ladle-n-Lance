import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { ENCOUNTERS, RUN_NODES } from '../data/encounters';
import { GEAR } from '../data/gear';
import { starterRoster } from '../data/recruits';
import { fingerprint } from './treegen';
import { THEMES } from '../data/themes';
import { effectiveStats, newCharacter } from './character';
import { COOKING, INGREDIENTS } from '../data/cooking';
import { defaultClassFor } from './classes';
import { gainsOf } from './growth';
import { levelOf } from './progress';
import { dropsOf, restoreRun, startRun } from './run';
import { loadRun } from './save';
import type { Run } from './run';

const kill = (run: Run, ids: string[]) => run.combat!.units.filter((u) => ids.includes(u.id)).forEach((u) => (u.hp = 0));
/** Kills the enemies on the board; reinforcements still to come walk in over the next turns and are killed too. */
const killEnemies = (run: Run) => {
  const c = run.combat!;
  for (let i = 0; i < 6 && c.outcome() === 'ongoing'; i++) {
    c.units.filter((u) => u.side === 'enemy').forEach((u) => (u.hp = 0));
    if (c.outcome() === 'ongoing') c.endPartyTurn();
  }
};
/** Leave camp and open the next fight. */
const enterFight = (run: Run) => {
  while (run.options().length || run.current().kind === 'camp') {
    if (run.options().length) expect(run.choose(run.options()[0]).ok).toBe(true);
    else expect(run.leaveCamp().ok).toBe(true);
  }
  expect(run.startCombat().ok).toBe(true);
};
/** Resolve whatever the run is waiting on; at a fork take the way to `goal`, else the first. */
const step = (run: Run, goal?: number) => {
  const reaches = (from: number): boolean => from === goal || (run.nodes[from].next ?? []).some(reaches);
  const options = run.options();
  if (options.length) return void expect(run.choose(options.find(reaches) ?? options[0]).ok).toBe(true);
  const k = run.current().kind;
  if (k === 'camp') run.leaveCamp();
  else if (k === 'recruit') run.resolveRecruit(true);
  else if (k === 'shop') run.leaveShop();
  else if (k === 'treasure') run.openTreasure();
  else if (k === 'event') {
    const idx = Math.max(0, run.currentEvent()?.choices.findIndex((c) => !c.costCoins || run.coins >= c.costCoins) ?? 0);
    run.resolveEvent(idx);
  }
  else { expect(run.startCombat().ok).toBe(true); killEnemies(run); run.finishCombat('won'); }
};
/** Play forward until standing on a node of this kind, ready to act there. */
const walkTo = (run: Run, kind: string) => {
  const goal = run.nodes.findIndex((n) => n.kind === kind);
  for (let i = 0; i < 40 && (run.options().length || run.current().kind !== kind); i++) step(run, goal);
  expect(run.current().kind).toBe(kind);
};

/** Play forward until standing on this named encounter, ready to start it; false when the run never gets there. */
const walkToEncounter = (run: Run, name: string): boolean => {
  for (let i = 0; i < 200 && run.status() === 'ongoing' && run.current()?.encounter !== name; i++) {
    const goal = run.nodes.findIndex((n) => n.encounter === name);
    step(run, goal < 0 ? undefined : goal);
  }
  return run.current()?.encounter === name && run.options().length === 0;
};

describe('escape and rescue fights', () => {
  test('the exits and the civilians are placed for every seed that reaches them', () => {
    let escapes = 0;
    let rescues = 0;
    for (let seed = 1; seed <= 20; seed++) {
      for (const name of ['bridge', 'vault', 'camp_raid']) {
        const run = startRun(starterRoster(), seed);
        if (!walkToEncounter(run, name)) continue;
        expect(run.startCombat().ok).toBe(true);
        const c = run.combat!;
        const goal = c.goal as { kind: string; tiles?: { x: number; y: number }[]; total?: number };
        const civilians = c.props.filter((p) => p.kind === 'civilian');
        if (goal.kind === 'escape') {
          escapes++;
          expect(goal.tiles!.length).toBeGreaterThanOrEqual(4);
          for (const t of goal.tiles!) expect(c.grid.passable(t)).toBe(true);
        } else {
          rescues++;
          expect(goal.kind).toBe('rescue');
          expect(civilians).toHaveLength(2);
          expect(goal.total).toBe(2);
          for (const p of civilians) expect(c.grid.passable(p.pos)).toBe(true);
        }
      }
    }
    expect(escapes).toBeGreaterThan(0);
    expect(rescues).toBeGreaterThan(0);
  }, 60_000);
});

const firstFight = (seed: number) => {
  const run = startRun(starterRoster(), seed);
  enterFight(run);
  return { run, rows: run.combat!.grid.tiles.map((r) => r.map((t) => t.kind + t.height).join()).join('|') };
};

describe('random maps', () => {
  test('the seed decides theme and maps', () => {
    expect(firstFight(5).rows).toBe(firstFight(5).rows);
    expect(firstFight(5).rows).not.toBe(firstFight(6).rows);
    const themes = new Set(Array.from({ length: 60 }, (_, s) => firstFight(s).run.theme));
    expect(themes.size).toBe(Object.keys(THEMES).length);
    expect(themes.has('foundry')).toBe(true);
  });
  test('a docks fight tells the scene where its landmark stands', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const { run } = firstFight(seed);
      if (run.theme !== 'docks') {
        expect(run.landmark).toBeNull();
        continue;
      }
      const { id, pos } = run.landmark!;
      expect(run.placeName()).not.toBeNull();
      expect(id).toBeTruthy();
      expect(run.combat!.grid.tiles[pos.y][pos.x].kind).toBe('wall');
    }
  });
  test('a tide floods two walkable tiles that nobody starts on', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const run = startRun(starterRoster(), seed);
      run.leaveCamp();
      const tideOpt = run.options().find((i) => ENCOUNTERS[run.nodes[i].encounter!].tideIn) ?? run.options()[0];
      run.choose(tideOpt);
      run.startCombat();
      const c = run.combat!;
      expect(c.tides[0].tiles).toHaveLength(2);
      expect(c.tides[0].tiles.every((p) => c.grid.passable(p) && !c.at(p))).toBe(true);
    }
  });
});

describe('active party', () => {
  test('rejects 5 ids, fallen, unknown, duplicate and empty parties; accepts fewer than 4', () => {
    const roster = [...starterRoster(), newCharacter('d', 'D'), newCharacter('e', 'E')];
    const run = startRun(roster);
    expect(run.setActiveParty(roster.map((c) => c.id)).ok).toBe(false);
    expect(run.setActiveParty([]).ok).toBe(false);
    expect(run.setActiveParty(['nobody']).ok).toBe(false);
    expect(run.setActiveParty([roster[0].id, roster[0].id]).ok).toBe(false);
    run.fallen.add(roster[1].id);
    expect(run.setActiveParty([roster[0].id, roster[1].id]).ok).toBe(false);
    expect(run.setActiveParty([roster[0].id]).ok).toBe(true);
    expect(run.setActiveParty(roster.slice(2, 5).map((c) => c.id)).ok).toBe(true);
    expect(run.activeIds).toHaveLength(3);
  });
  test('only at camp', () => {
    const run = startRun(starterRoster());
    run.leaveCamp();
    run.choose(run.options()[0]);
    expect(run.current().kind).not.toBe('camp');
    expect(run.setActiveParty([run.roster[0].id]).ok).toBe(false);
    expect(run.changeClass(run.roster[0].id, 'civilian').ok).toBe(false);
  });
});

describe('start of a run', () => {
  test('everyone starts over in their default class', () => {
    const roster = starterRoster();
    roster[0].classId = 'butcher';
    roster[0].discovered.push('butcher');
    roster[0].evolvedClass = 'butcher';
    roster[1].gear.tool = 'cleaver';
    roster[1].classPoints = 3;
    roster[1].progress = { butcher: { learned: [], classPoints: 4 } };
    const run = startRun(roster);
    expect(run.roster.map((c) => c.classId)).toEqual(roster.map((c) => defaultClassFor(c.sprite)));
    expect(run.roster[0].evolvedClass).toBeNull();
    expect(run.roster[1].gear).toEqual({});
    expect(run.roster[1].classPoints).toBe(0);
    expect(run.roster[1].progress).toEqual({});
  });
  test('who fell comes back in the next run', () => {
    const roster = starterRoster();
    const first = startRun(roster);
    enterFight(first);
    kill(first, [roster[0].id]);
    killEnemies(first);
    first.finishCombat('won');
    expect(first.fallen.has(roster[0].id)).toBe(true);
    const second = startRun(roster);
    expect(second.fallen.size).toBe(0);
    expect(second.setActiveParty([roster[0].id]).ok).toBe(true);
  });
});

describe('combats', () => {
  test('a fallen member stays out; a party of fewer than four still fights', () => {
    const run = startRun(starterRoster());
    expect(run.setActiveParty([run.roster[0].id]).ok).toBe(true);
    enterFight(run);
    expect(run.combat!.order().filter((u) => u.side === 'party')).toHaveLength(1);
    expect(run.combat!.move(run.roster[0].id, run.combat!.moveTargets(run.roster[0].id)[0]).ok).toBe(true);
  });
  test('winners get class EXP and a win; the fallen get no win', () => {
    const roster = starterRoster();
    const run = startRun(roster);
    enterFight(run);
    kill(run, [roster[1].id]);
    killEnemies(run);
    run.finishCombat('won');
    expect(roster[0].classPoints).toBe(0); // the first rank up is at 30 class EXP
    expect(run.wins[roster[0].id]).toBe(1);
    expect(roster[1].classPoints).toBe(0);
    expect(run.wins[roster[1].id] ?? 0).toBe(0);
    expect(run.lastWinners).toContain(roster[0].id);
    expect(run.lastWinners).not.toContain(roster[1].id);
  });
  test('combat events discover classes and count skill use', () => {
    const roster = starterRoster();
    const run = startRun(roster);
    enterFight(run);
    for (let i = 0; i < 2; i++) run.combat!.emit(roster[0].id, 'use_well');
    run.combat!.emit(roster[0].id, 'skill_used', 'strike');
    killEnemies(run);
    run.finishCombat('won');
    expect(run.discovered).toEqual([{ charId: roster[0].id, classId: 'plumber' }]);
    expect(roster[0].skillUses.strike).toBe(1);
  });
  test('lost only when the whole active party fell, even with members on the bench', () => {
    const roster = starterRoster();
    const run = startRun(roster);
    run.setActiveParty([roster[0].id, roster[1].id]);
    enterFight(run);
    kill(run, [roster[0].id]);
    killEnemies(run);
    run.finishCombat('won');
    expect(run.status()).toBe('ongoing');
    while (run.options().length || (run.current().kind !== 'combat' && run.current().kind !== 'boss')) {
      if (!run.options().length && run.current().kind === 'camp') expect(run.setActiveParty([roster[1].id]).ok).toBe(true);
      step(run);
    }
    expect(run.startCombat().ok).toBe(true);
    kill(run, [roster[1].id]);
    run.finishCombat('lost');
    expect(run.status()).toBe('lost');
    expect(run.startCombat().ok).toBe(false);
  });
});

describe('whole run', () => {
  test('combats, a recruit, camps, then the boss; winning all 3 areas wins the run', () => {
    const run = startRun(starterRoster());
    const kinds: string[] = [];
    let guard = 0;
    while (run.status() === 'ongoing' && guard++ < 160) {
      if (!run.options().length) kinds.push(run.current().kind);
      const wantRecruit = !kinds.includes('recruit') ? run.nodes.findIndex((n) => n.kind === 'recruit') : undefined;
      step(run, wantRecruit !== undefined && wantRecruit >= 0 ? wantRecruit : undefined);
    }
    expect(run.status()).toBe('won');
    expect(kinds[0]).toBe('camp');
    expect(kinds.at(-1)).toBe('boss');
    expect(kinds).toContain('recruit');
    expect(run.roster.length).toBeGreaterThanOrEqual(4);
    expect(kinds.filter((k) => k === 'combat').length).toBe(9);
    expect(kinds.filter((k) => k === 'boss').length).toBe(3);
    expect(ENCOUNTERS[run.nodes.at(-1)!.encounter!].size).toBe(16);
  });
  test('cannot fight at camp or skip an unfinished combat', () => {
    const run = startRun(starterRoster());
    expect(run.startCombat().ok).toBe(false);
    enterFight(run);
    expect(run.leaveCamp().ok).toBe(false);
  });
  test('recruits are randomized new members with valid sprites; declining adds nobody', () => {
    const run = startRun(starterRoster(10), 10);
    walkTo(run, 'recruit');
    const preview = run.peekRecruit();
    expect(preview).not.toBeNull();
    const got = run.resolveRecruit(true);
    expect(got).not.toBeNull();
    expect(got!.name).toBe(preview!.name);
    expect(got!.sprite).toBe(preview!.sprite);
    expect(run.roster).toContain(got);
    expect(run.activeIds).not.toContain(got!.id); // joins the roster, not the party

    const run2 = startRun(starterRoster(11), 11);
    walkTo(run2, 'recruit');
    const before = run2.roster.length;
    expect(run2.resolveRecruit(false)).toBeNull();
    expect(run2.roster.length).toBe(before);
  });
  test('camp: change class and take offered gear once', () => {
    const roster = starterRoster();
    roster[0].discovered.push('butcher');
    const run = startRun(roster);
    run.area = 1; // classes are fixed at the very first camp
    expect(run.changeClass(roster[0].id, 'butcher').ok).toBe(true);
    expect(roster[0].classId).toBe('butcher');
    expect(run.changeClass(roster[0].id, 'plumber').ok).toBe(false); // not discovered
    const offer = run.current().gear![0];
    expect(run.takeGear(roster[0].id, offer).ok).toBe(true);
    expect(run.takeGear(roster[1].id, offer).ok).toBe(false); // already taken
    expect(run.takeGear(roster[1].id, 'not-offered').ok).toBe(false);
  });
});

describe('gear bag', () => {
  const fightToNextCamp = (run: ReturnType<typeof startRun>) => {
    run.leaveCamp();
    while (run.options().length || run.current().kind !== 'camp') step(run);
  };

  test('what camps offer waits in the bag until worn', () => {
    const run = startRun(starterRoster());
    expect(run.bag()).toEqual(['frying_pan', 'rubber_boots']);
    run.takeGear(run.roster[0].id, 'frying_pan');
    expect(run.bag()).toEqual(['rubber_boots']);
    fightToNextCamp(run);
    expect(run.bag()).toEqual(expect.arrayContaining(['rubber_boots', 'cleaver', 'apron'])); // leftovers stay
  });
  test('wearing something in a taken slot swaps it back into the bag', () => {
    const run = startRun(starterRoster());
    const ch = run.roster[0];
    run.takeGear(ch.id, 'frying_pan');
    fightToNextCamp(run);
    expect(run.takeGear(ch.id, 'cleaver').ok).toBe(true);
    expect(ch.gear.tool).toBe('cleaver');
    expect(run.bag()).toContain('frying_pan');
  });
  test('taking gear off returns it, only at camp', () => {
    const run = startRun(starterRoster());
    const ch = run.roster[0];
    run.takeGear(ch.id, 'rubber_boots');
    expect(run.removeGear(ch.id, 'charm').ok).toBe(false); // nothing there
    expect(run.removeGear(ch.id, 'clothes').ok).toBe(true);
    expect(ch.gear.clothes).toBeUndefined();
    expect(run.bag()).toContain('rubber_boots');
    run.takeGear(ch.id, 'rubber_boots');
    run.leaveCamp();
    expect(run.removeGear(ch.id, 'clothes').ok).toBe(false);
  });
});

describe('branching map', () => {
  /** Every way from the start to the end, as node indexes. */
  const paths = (i = 0): number[][] => (RUN_NODES[i].next?.length ? RUN_NODES[i].next!.flatMap((n) => paths(n).map((p) => [i, ...p])) : [[i]]);

  test('every way ends at the boss after the same number of fights, and every node is on some way', () => {
    const all = paths();
    expect(all.length).toBeGreaterThan(4);
    for (const p of all) {
      expect(RUN_NODES[p.at(-1)!].kind).toBe('boss');
      expect(p.filter((i) => RUN_NODES[i].kind === 'combat')).toHaveLength(3);
    }
    expect(new Set(all.flat()).size).toBe(RUN_NODES.length);
    for (const [i, n] of RUN_NODES.entries()) for (const t of n.next ?? []) {
      expect(t).toBeGreaterThan(i);
      expect(RUN_NODES[t].col).toBe(n.col + 1);
    }
    for (const kind of ['shop', 'treasure', 'recruit']) expect(RUN_NODES.some((n) => n.kind === kind)).toBe(true);
  });
  test('at a fork nothing happens until a way is chosen', () => {
    const run = startRun(starterRoster());
    expect(run.options()).toEqual([]);
    run.leaveCamp();
    expect(run.options()).toEqual(run.nodes[0].next);
    expect(run.startCombat().ok).toBe(false);
    expect(run.leaveCamp().ok).toBe(false);
    expect(run.choose(RUN_NODES.length - 1).ok).toBe(false);
    expect(run.choose(run.options()[1]).ok).toBe(true);
    expect(run.path).toEqual([0, RUN_NODES[0].next![1]]);
    expect(run.options()).toEqual([]);
  });
});

describe('coins, shop and treasure', () => {
  test('a won fight pays its reward', () => {
    const run = startRun(starterRoster());
    expect(run.coins).toBe(0);
    enterFight(run);
    const enc = run.current().encounter!;
    killEnemies(run);
    run.finishCombat('won');
    expect(run.coins).toBe(balance.coins[enc]);
  });
  test('the shop sells gear into the bag, once each, if you can pay', () => {
    const run = startRun(starterRoster(), 3);
    walkTo(run, 'shop');
    expect(run.stock.length).toBeGreaterThan(0);
    expect(run.stock.length).toBeLessThanOrEqual(balance.shop.stock);
    const campGear = run.nodes.flatMap((n) => n.gear ?? []);
    expect(run.stock.every((id) => GEAR[id] && !campGear.includes(id))).toBe(true);
    const id = run.stock[0];
    run.coins = balance.shop.gear - 1;
    expect(run.buyGear(id).ok).toBe(false);
    run.coins = balance.shop.gear;
    expect(run.buyGear(id).ok).toBe(true);
    expect(run.coins).toBe(0);
    expect(run.bag()).toContain(id);
    expect(run.stock).not.toContain(id);
    run.coins = 999;
    expect(run.buyGear(id).ok).toBe(false);
  });
  test('the shop teaches a class point, but not to the fallen', () => {
    const run = startRun(starterRoster());
    walkTo(run, 'shop');
    const [a, b] = run.roster;
    run.coins = balance.shop.lesson;
    const points = a.classPoints;
    run.fallen.add(b.id);
    expect(run.buyLesson(b.id).ok).toBe(false); // fallen
    expect(run.buyLesson(a.id).ok).toBe(true);
    expect(a.classPoints).toBe(points + 1);
    expect(run.coins).toBe(0);
    expect(run.leaveShop().ok).toBe(true);
    expect(run.buyLesson(a.id).ok).toBe(false); // gone
  });
  test('a treasure gives coins and a piece of gear, then the way goes on', () => {
    const run = startRun(starterRoster());
    expect(run.openTreasure()).toBeNull();
    walkTo(run, 'treasure');
    // a random walk can pick up a coin relic such as Merchant's Ledger; this test checks the base amount
    run.relics = [];
    const coins = run.coins;
    const bag = run.bag().length;
    const loot = run.openTreasure()!;
    expect(loot.coins).toBe(balance.treasureCoins);
    expect(run.coins).toBe(coins + balance.treasureCoins);
    expect(run.bag()).toContain(loot.gear);
    const nextCampGear = !run.options().length && run.current().kind === 'camp' ? (run.current().gear?.length ?? 0) : 0;
    expect(run.bag().length).toBe(bag + 1 + nextCampGear);
    expect(run.openTreasure()).toBeNull();
  });
});

describe('multi-area run', () => {
  test('beating Areas 1-2 bosses advances through all 3 areas with distinct random themes and keeps bag gear', () => {
    const run = startRun(starterRoster(), 7);
    expect(run.area).toBe(0);
    expect(run.totalAreas).toBe(3);
    const seenThemes = new Set([run.theme]);
    const area1Gear = run.bag()[0];
    expect(area1Gear).toBeDefined();

    // Beat Area 1 boss
    let guard = 0;
    while (run.area === 0 && run.status() === 'ongoing' && guard++ < 40) step(run);
    expect(run.status()).toBe('ongoing');
    expect(run.area).toBe(1);
    expect(run.current().kind).toBe('camp');
    expect(run.bag()).toContain(area1Gear);
    seenThemes.add(run.theme);

    // Beat Area 2 boss
    while (run.area === 1 && run.status() === 'ongoing' && guard++ < 80) step(run);
    expect(run.status()).toBe('ongoing');
    expect(run.area).toBe(2);
    expect(run.current().kind).toBe('camp');
    expect(run.bag()).toContain(area1Gear);
    seenThemes.add(run.theme);

    expect(seenThemes.size).toBe(3);
    expect(new Set(Array.from({ length: 20 }, (_, s) => startRun(starterRoster(), s + 1).themes[2])).size).toBeGreaterThan(1);

    // Beat Area 3 boss -> run won
    while (run.status() === 'ongoing' && guard++ < 160) step(run);
    expect(run.status()).toBe('won');
  });

  test('a run saved in the fourth area loads and can finish', () => {
    const run = startRun(starterRoster(), 7);
    const snap = { ...run.snapshot()!, area: 3, index: 0, path: [0], ways: [] };
    const loaded = loadRun(JSON.stringify(snap), run.roster);
    expect(loaded).not.toBeNull();
    let guard = 0;
    while (loaded!.status() === 'ongoing' && guard++ < 200) step(loaded!);
    expect(loaded!.status()).toBe('won');
  });

  test('routes vary across seeds, are deterministic for the same seed, and form a valid DAG with 3 fights + 1 boss', () => {
    const sig = (seed: number) => {
      const r = startRun(starterRoster(), seed);
      return r.nodes.map((n) => `${n.col}:${n.kind}:${n.encounter ?? ''}:${(n.next ?? []).join(',')}`).join('|');
    };
    expect(sig(11)).toBe(sig(11));
    const distinct = new Set(Array.from({ length: 20 }, (_, i) => sig(i + 1)));
    expect(distinct.size).toBeGreaterThan(10);

    // Every node is reachable from 0, every non-boss has outgoing edges, and every path has 3 combats + 1 boss
    for (let seed = 1; seed <= 25; seed++) {
      const r = startRun(starterRoster(), seed);
      const nodes = r.nodes;
      expect(nodes[0].kind).toBe('camp');
      expect(nodes.at(-1)!.kind).toBe('boss');
      const seen = new Set<number>([0]);
      const checkPaths = (i: number, fights: number) => {
        const n = nodes[i];
        const f = fights + (n.kind === 'combat' ? 1 : 0);
        if (n.kind === 'boss') {
          expect(f).toBe(3);
          return;
        }
        expect((n.next ?? []).length).toBeGreaterThan(0);
        for (const to of n.next!) {
          expect(nodes[to].col).toBeGreaterThan(n.col);
          seen.add(to);
          checkPaths(to, f);
        }
      };
      checkPaths(0, 0);
      expect(seen.size).toBe(nodes.length);
    }
  });
});

describe('experience', () => {
  const crew = () => [...starterRoster(), newCharacter('d', 'D'), newCharacter('e', 'E'), newCharacter('f', 'F')];
  const inFight = () => {
    const run = startRun(crew(), 3);
    enterFight(run);
    const c = run.combat!;
    const fighting = c.units.filter((u) => u.side === 'party');
    const of = (id: string) => run.roster.find((x) => x.id === id)!;
    return { run, c, fighting, of };
  };
  const got = (ch: ReturnType<typeof newCharacter>) => [ch.exp, ch.classExp![ch.classId] ?? 0];

  test('enemy level follows the fights of the way, the same after a restore', () => {
    const run = startRun(starterRoster(), 7);
    const levels: number[][] = [[], [], []];
    for (let i = 0; i < 160 && run.status() === 'ongoing'; i++) {
      const k = run.current().kind;
      if (!run.options().length && (k === 'combat' || k === 'boss')) {
        levels[run.area].push(run.enemyLevel());
        expect(restoreRun(run.roster, run.snapshot()!).enemyLevel()).toBe(run.enemyLevel());
      }
      step(run);
    }
    expect(levels).toEqual([[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]);
  });

  test('a won fight pays the fighters, those who held on and those who stayed back, never the fallen', () => {
    const { run, c, fighting, of } = inFight();
    const [plain, keen, down, gone] = fighting;
    const bench = run.roster.filter((x) => !fighting.some((u) => u.id === x.id));
    run.fallen.add(bench[1].id);
    for (let i = 0; i < 3; i++) c.emit(keen.id, 'takedown');
    for (let i = 0; i < 8; i++) c.emit(keen.id, 'skill_used', 'cleave');
    down.hp = 0;
    down.downed = 2;
    gone.hp = 0;
    killEnemies(run);
    run.finishCombat('won');
    expect(got(of(plain.id))).toEqual([80, 20]);
    expect(got(of(keen.id))).toEqual([100, 50]);
    expect(got(of(down.id))).toEqual([80, 20]);
    expect(got(of(gone.id))).toEqual([0, 0]);
    expect(got(bench[0])).toEqual([40, 10]);
    expect(got(bench[1])).toEqual([0, 0]);
    // takedowns count toward hidden nodes too (Task 6), so the record has every one of them
    expect(of(keen.id).events.takedown).toBe(3);
  });

  test('a lost fight pays nothing', () => {
    const { run, fighting, of } = inFight();
    fighting.forEach((u) => (u.hp = 0));
    run.finishCombat('lost');
    expect(got(of(fighting[0].id))).toEqual([0, 0]);
  });

  test('broken saved totals start over when they are added to', () => {
    const { run, fighting, of } = inFight();
    const ch = of(fighting[0].id);
    ch.exp = 'x' as never;
    ch.classExp = 'x' as never;
    killEnemies(run);
    run.finishCombat('won');
    expect(ch.exp).toBe(80);
    expect(ch.classExp).toEqual({ [ch.classId]: 20 });
  });

  test('a new run starts everyone from nothing', () => {
    const roster = starterRoster();
    Object.assign(roster[0], { exp: 500, classExp: { butcher: 90 } });
    startRun(roster);
    expect(roster[0]).toMatchObject({ exp: 0, classExp: {} });
  });
});

describe('grown stats', () => {
  test('a new run clears them and seeds the rolls', () => {
    const roster = starterRoster(4);
    roster[0].gains = { hp: 9 };
    const run = startRun(roster, 11);
    expect(run.roster.map((c) => [c.gains, c.growthSeed])).toEqual(roster.map(() => [{}, 11]));
  });
  test('a won fight that passes 100 EXP grows HP', () => {
    const run = startRun(starterRoster(4), 11);
    run.roster[0].exp = 90;
    enterFight(run);
    killEnemies(run);
    run.finishCombat('won');
    expect(gainsOf(run.roster[0]).hp).toBeGreaterThanOrEqual(1);
  });
  test('a recruit joins one level under the party average, already grown', () => {
    const run = startRun(starterRoster(4), 11);
    walkTo(run, 'recruit');
    run.activeIds = [run.roster[0].id, run.roster[1].id];
    run.roster[0].exp = 300;
    run.roster[1].exp = 400;
    const seen = run.peekRecruit()!;
    expect(levelOf(seen)).toBe(3);
    expect(gainsOf(seen).hp).toBeGreaterThanOrEqual(2);
    expect(run.resolveRecruit(true)).toEqual(seen);
  });

  test('a recruit looks the same every time and only joining uses up the tree', () => {
    const run = startRun(starterRoster(4), 11);
    walkTo(run, 'recruit');
    const a = run.peekRecruit()!;
    expect(run.peekRecruit()!.tree).toEqual(a.tree);
    expect(run.prints).not.toContain(fingerprint(a.tree!));
    run.resolveRecruit(true);
    expect(run.prints).toContain(fingerprint(a.tree!));
  });

  /** A run two fights in, as saved by a version without grown stats. */
  const oldSave = (exp: number | undefined) => {
    const run = startRun(starterRoster(4), 11);
    for (let i = 0; i < 40 && run.enemyLevel() < 4; i++) step(run);
    const roster = structuredClone(run.roster);
    for (const ch of roster) {
      ch.exp = exp;
      delete ch.gains;
      delete ch.growthSeed;
    }
    return { roster, raw: JSON.stringify(run.snapshot()), level: run.enemyLevel() - 1 };
  };
  test('a save without EXP brings everyone to one under the enemies, the same way every time', () => {
    const { roster, raw, level } = oldSave(undefined);
    expect(level).toBeGreaterThanOrEqual(3);
    const a = structuredClone(roster);
    const b = structuredClone(roster);
    expect(loadRun(raw, a)).not.toBeNull();
    expect(loadRun(raw, b)).not.toBeNull();
    for (const ch of a) {
      expect(levelOf(ch)).toBe(level);
      expect(gainsOf(ch).hp).toBeGreaterThanOrEqual(level - 1);
    }
    expect(a).toEqual(b);
    loadRun(raw, a);
    expect(a).toEqual(b);
  });
  test('a save with EXP but no gains keeps its EXP and grows for its levels', () => {
    const { roster, raw } = oldSave(250);
    loadRun(raw, roster);
    for (const ch of roster) {
      expect(ch.exp).toBe(250);
      expect(gainsOf(ch).hp).toBeGreaterThanOrEqual(2);
    }
  });
});

test('a fight rolls from a seed that a reload gives back', () => {
  const seedOfFirstFight = () => {
    const run = startRun(starterRoster(5), 5);
    enterFight(run);
    return run.combat!.mods.seed;
  };
  expect(seedOfFirstFight()).toBeTypeOf('number');
  expect(seedOfFirstFight()).toBe(seedOfFirstFight());
});

describe('classic and casual', () => {
  const started = (mode?: 'classic' | 'casual') => {
    const roster = starterRoster();
    const run = startRun(roster, 5, undefined, mode);
    enterFight(run);
    return { roster, run, c: run.combat! };
  };
  test('casual: who falls in a won fight comes back, with no injury and no EXP', () => {
    const { roster, run, c } = started('casual');
    const ch = roster[0];
    const exp = ch.exp;
    c.emit(ch.id, 'maimed');
    c.units.find((u) => u.id === ch.id)!.hp = 0;
    killEnemies(run);
    run.finishCombat('won');
    expect(run.fallen.has(ch.id)).toBe(false);
    expect(run.injuries[ch.id]).toBeUndefined();
    expect(ch.exp).toBe(exp);
    expect(run.wins[ch.id] ?? 0).toBe(0);
  });
  test('classic: the same fall leaves the member fallen and maimed', () => {
    const { roster, run, c } = started('classic');
    const ch = roster[0];
    c.emit(ch.id, 'maimed');
    c.units.find((u) => u.id === ch.id)!.hp = 0;
    killEnemies(run);
    run.finishCombat('won');
    expect(run.fallen.has(ch.id)).toBe(true);
    expect(run.injuries[ch.id]).toHaveLength(1);
  });
  test('casual: a party that all falls still loses the run', () => {
    const { roster, run } = started('casual');
    roster.forEach((ch) => run.combat!.units.filter((u) => u.id === ch.id).forEach((u) => (u.hp = 0)));
    run.finishCombat('lost');
    expect(run.status()).toBe('lost');
  });
  test('the mode is kept in the snapshot, and an unknown one is read as none', () => {
    const roster = starterRoster();
    const run = startRun(roster, 5, undefined, 'casual');
    expect(restoreRun(roster, run.snapshot()!).mode).toBe('casual');
    const odd = { ...run.snapshot()!, mode: 'x' };
    const back = loadRun(JSON.stringify(odd), roster);
    expect(back).not.toBeNull();
    expect(back!.mode).toBeUndefined();
  });

  test('leader win with enemies remaining gives less EXP than clearing all enemies', () => {
    const setupLeader = () => {
      const roster = starterRoster();
      const run = startRun(roster, 7, undefined, 'casual');
      const fightIdx = run.nodes.findIndex((n) => n.kind === 'combat');
      expect(fightIdx).toBeGreaterThanOrEqual(0);
      run.index = fightIdx;
      run.nodes[fightIdx].encounter = 'mire_den';
      expect(run.startCombat()).toEqual({ ok: true });
      const c = run.combat!;
      return { roster, run, c };
    };

    const snipe = setupLeader();
    const leaderId = (snipe.c.goal as { kind: 'leader'; id: string }).id;
    snipe.c.units.find((u) => u.id === leaderId)!.hp = 0;
    expect(snipe.c.outcome()).toBe('won');
    expect(snipe.c.enemyOrder().length).toBeGreaterThan(0);
    snipe.run.finishCombat('won');

    const clear = setupLeader();
    clear.c.units.filter((u) => u.side === 'enemy').forEach((u) => { u.hp = 0; });
    clear.run.finishCombat('won');

    expect(snipe.roster[0].exp!).toBeLessThan(clear.roster[0].exp!);
  });
});

describe('what a won fight drops', () => {
  test('the place first, then a foe with something else to give', () => {
    expect(dropsOf('kitchen', ['thug', 'rat'])).toEqual(['wild_greens', 'game_meat']);
    expect(dropsOf('rooftops', ['rat', 'plague_rat'])).toEqual(['game_meat', 'odd_scrap']);
  });
  test('the same twice when the foes have nothing else', () => {
    expect(dropsOf('rooftops', ['rat', 'thug'])).toEqual(['game_meat', 'game_meat']);
  });
  test('the place alone when no foe gives anything', () => {
    expect(dropsOf('forest', ['orc', 'goblin'])).toEqual(['wild_greens']);
  });
  test('a boss adds its own', () => {
    expect(dropsOf('docks', ['boss', 'rat'], 0)).toEqual(['harbor_fish', 'game_meat', 'golden_stock']);
  });
});

describe('cooking in a run', () => {
  const atCamp = (seed = 1) => {
    const run = startRun(starterRoster(1), seed);
    run.pantry = [{ id: 'wild_greens', left: 2 }, { id: 'wild_greens', left: 2 }];
    return run;
  };

  test('one dish per camp, ingredients consumed, stats reach the party', () => {
    const run = atCamp();
    const chef = run.roster[0].id;
    const book: Record<string, number> = {};
    expect(run.cook(chef, [0, 0], book).ok).toBe(false);
    expect(run.cook(chef, [0, 5], book).ok).toBe(false);
    expect(run.pantry).toHaveLength(2);
    const before = effectiveStats(run.roster[0]).maxHp;
    expect(run.cook(chef, [0, 1], book).ok).toBe(true);
    expect(run.pantry).toHaveLength(0);
    const after = effectiveStats(run.roster[0], run.statOpts()).maxHp;
    expect(after).toBeGreaterThan(before);
    expect(run.cook(chef, [0, 1], book)).toMatchObject({ ok: false, error: 'already cooked here' });
  });

  test('the order of the picks decides what is main and what is extra, not where it lies in the pantry', () => {
    const run = atCamp();
    run.pantry = [{ id: 'rock_spice', left: 2 }, { id: 'wild_greens', left: 2 }, { id: 'wild_greens', left: 2 }];
    const chef = run.roster[0].id;
    expect(run.cookOdds(chef, [1, 2, 0], {})?.dishId).toBe('salad');
    expect(run.cookOdds(chef, [0, 1, 2], {})?.dishId).toBe('soup');
  });

  test('a reload does not reroll the pot', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const run = atCamp(seed);
      const chef = run.roster[0].id;
      expect(run.cook(chef, [0, 1], {}).ok).toBe(true);
      const copy = restoreRun(structuredClone(run.roster), run.snapshot()!);
      expect(copy.meal).toEqual(run.meal);
      expect(copy.cook(chef, [0, 1], {})).toMatchObject({ ok: false, error: 'already cooked here' });
    }
  });

  test('the meal reaches the fight stats and is gone by the next camp', () => {
    const run = atCamp();
    const ch = run.roster[0];
    const base = effectiveStats(ch).maxHp;
    expect(run.cook(ch.id, [0, 1], {}).ok).toBe(true);
    expect(effectiveStats(ch, run.statOpts()).maxHp).toBeGreaterThan(base);
    enterFight(run);
    expect(run.meal).not.toBeNull();
    killEnemies(run);
    run.finishCombat('won');
    for (let i = 0; i < 200 && run.current().kind !== 'camp'; i++) {
      if (run.options().length) expect(run.choose(run.options()[0]).ok).toBe(true);
      else if (run.current().kind === 'combat' || run.current().kind === 'boss') {
        expect(run.startCombat().ok).toBe(true);
        killEnemies(run);
        run.finishCombat('won');
      } else if (run.current().kind === 'event') expect(run.resolveEvent(0).ok).toBe(true);
      else if (run.current().kind === 'shop') expect(run.leaveShop().ok).toBe(true);
      else throw new Error(`cannot walk past a ${run.current().kind} node`);
    }
    expect(run.current().kind).toBe('camp');
    expect(run.meal).toBeNull();
  });

  test('a won fight stocks the pantry with the theme ingredient and names it', () => {
    const run = startRun(starterRoster(1), 1);
    enterFight(run);
    killEnemies(run);
    run.finishCombat('won');
    expect(run.pantry.length).toBeGreaterThan(0);
    expect(run.pantry.every((s) => s.left === 2)).toBe(true);
    expect(run.lastDrops).toEqual(run.pantry.map((s) => INGREDIENTS[s.id].name));
  });

  test('the spice rack widens the pantry, up to 12', () => {
    const run = atCamp();
    run.relics.push('spice_rack');
    expect(run.pantrySize()).toBe(10);
    run.pantryBase = 12;
    expect(run.pantrySize()).toBe(12);
  });

  test('the shop sells spice while there is room, and a full pantry or a short purse turns it away', () => {
    const run = startRun(starterRoster(1), 3);
    expect(run.buySpice()).toMatchObject({ ok: false, error: 'not for sale' });
    walkTo(run, 'shop');
    run.pantry = [];
    run.coins = COOKING.spicePrice - 1;
    expect(run.buySpice()).toMatchObject({ ok: false, error: 'not enough coins' });
    expect(run.coins).toBe(COOKING.spicePrice - 1);
    expect(run.pantry).toEqual([]);
    run.coins = 100;
    expect(run.buySpice().ok).toBe(true);
    expect(run.coins).toBe(100 - COOKING.spicePrice);
    expect(run.pantry).toEqual([{ id: 'rock_spice', left: 2 }]);
    run.pantry = Array.from({ length: run.pantrySize() }, () => ({ id: 'game_meat', left: 2 }));
    const full = run.pantry.map((s) => ({ ...s }));
    run.coins = 100;
    expect(run.buySpice()).toMatchObject({ ok: false, error: 'the pantry is full' });
    expect(run.coins).toBe(100);
    expect(run.pantry).toEqual(full);
  });
});
