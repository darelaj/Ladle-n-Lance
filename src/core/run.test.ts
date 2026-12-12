import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { ENCOUNTERS, RUN_NODES } from '../data/encounters';
import { GEAR } from '../data/gear';
import { RECRUITS, starterRoster } from '../data/recruits';
import { THEMES } from '../data/themes';
import { newCharacter } from './character';
import { defaultClassFor } from './classes';
import { startRun } from './run';
import type { Run } from './run';

const kill = (run: Run, ids: string[]) => run.combat!.units.filter((u) => ids.includes(u.id)).forEach((u) => (u.hp = 0));
const killEnemies = (run: Run) => run.combat!.units.filter((u) => u.side === 'enemy').forEach((u) => (u.hp = 0));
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

const firstFight = (seed: number) => {
  const run = startRun(starterRoster(), undefined, undefined, seed);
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
  test('a tide floods two walkable tiles that nobody starts on', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const run = startRun(starterRoster(), undefined, undefined, seed);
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
  test('everyone starts in their default class except one permanent class', () => {
    const roster = starterRoster();
    roster[0].classId = 'butcher';
    roster[0].discovered.push('butcher');
    roster[0].evolvedClass = 'butcher';
    roster[1].gear.tool = 'cleaver';
    roster[1].classPoints = 3;
    const run = startRun(roster, 'fisherman');
    expect(run.roster.map((c) => c.classId)).toEqual(['fisherman', defaultClassFor(roster[1].sprite), defaultClassFor(roster[2].sprite)]);
    expect(run.roster[0].discovered).toContain('fisherman');
    expect(run.roster[0].evolvedClass).toBeNull();
    expect(run.roster[1].gear).toEqual({});
    expect(run.roster[1].classPoints).toBe(0);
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
  test('winners get a class point and a win; the fallen get neither', () => {
    const roster = starterRoster();
    const run = startRun(roster);
    enterFight(run);
    kill(run, [roster[1].id]);
    killEnemies(run);
    run.finishCombat('won');
    expect(roster[0].classPoints).toBe(balance.classPointsPerWin);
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
  test('combats, a recruit, camps, then the boss; winning all 4 areas wins the run', () => {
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
    expect(kinds.filter((k) => k === 'combat').length).toBe(12);
    expect(kinds.filter((k) => k === 'boss').length).toBe(4);
    expect(ENCOUNTERS[run.nodes.at(-1)!.encounter!].size).toBe(16);
  });
  test('cannot fight at camp or skip an unfinished combat', () => {
    const run = startRun(starterRoster());
    expect(run.startCombat().ok).toBe(false);
    enterFight(run);
    expect(run.leaveCamp().ok).toBe(false);
  });
  test('recruits are randomized new members with valid sprites; declining adds nobody', () => {
    const run = startRun(starterRoster(10), undefined, undefined, 10);
    walkTo(run, 'recruit');
    const preview = run.peekRecruit();
    expect(preview).not.toBeNull();
    const got = run.resolveRecruit(true);
    expect(got).not.toBeNull();
    expect(got!.name).toBe(preview!.name);
    expect(got!.sprite).toBe(preview!.sprite);
    expect(run.roster).toContain(got);
    expect(run.activeIds).not.toContain(got!.id); // joins the roster, not the party

    const run2 = startRun(starterRoster(11), undefined, undefined, 11);
    walkTo(run2, 'recruit');
    const before = run2.roster.length;
    expect(run2.resolveRecruit(false)).toBeNull();
    expect(run2.roster.length).toBe(before);
  });
  test('camp: change class and take offered gear once', () => {
    const roster = starterRoster();
    roster[0].discovered.push('butcher');
    const run = startRun(roster);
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
    const run = startRun(starterRoster(), undefined, undefined, 3);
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
  test('the shop teaches a class point and revives the fallen', () => {
    const run = startRun(starterRoster());
    walkTo(run, 'shop');
    const [a, b] = run.roster;
    run.coins = balance.shop.lesson + balance.shop.revive;
    const points = a.classPoints;
    expect(run.revive(b.id).ok).toBe(false); // standing
    run.fallen.add(b.id);
    expect(run.buyLesson(b.id).ok).toBe(false); // fallen
    expect(run.buyLesson(a.id).ok).toBe(true);
    expect(a.classPoints).toBe(points + 1);
    expect(run.revive(b.id).ok).toBe(true);
    expect(run.fallen.has(b.id)).toBe(false);
    expect(run.coins).toBe(0);
    expect(run.leaveShop().ok).toBe(true);
    expect(run.buyLesson(a.id).ok).toBe(false); // gone
  });
  test('a treasure gives coins and a piece of gear, then the way goes on', () => {
    const run = startRun(starterRoster());
    expect(run.openTreasure()).toBeNull();
    walkTo(run, 'treasure');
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
  test('beating Areas 1-3 bosses advances through all 4 areas with distinct random themes and keeps bag gear', () => {
    const run = startRun(starterRoster(), undefined, undefined, 7);
    expect(run.area).toBe(0);
    expect(run.totalAreas).toBe(4);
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

    // Beat Area 3 boss -> Area 4
    while (run.area === 2 && run.status() === 'ongoing' && guard++ < 120) step(run);
    expect(run.status()).toBe('ongoing');
    expect(run.area).toBe(3);
    expect(run.current().kind).toBe('camp');
    expect(run.bag()).toContain(area1Gear);
    seenThemes.add(run.theme);
    expect(seenThemes.size).toBe(4);
    expect(new Set(Array.from({ length: 20 }, (_, s) => startRun(starterRoster(), undefined, undefined, s + 1).themes[3])).size).toBeGreaterThan(1);

    // Beat Area 4 boss -> run won
    while (run.status() === 'ongoing' && guard++ < 160) step(run);
    expect(run.status()).toBe('won');
  });

  test('routes vary across seeds, are deterministic for the same seed, and form a valid DAG with 3 fights + 1 boss', () => {
    const sig = (seed: number) => {
      const r = startRun(starterRoster(), undefined, undefined, seed);
      return r.nodes.map((n) => `${n.col}:${n.kind}:${n.encounter ?? ''}:${(n.next ?? []).join(',')}`).join('|');
    };
    expect(sig(11)).toBe(sig(11));
    const distinct = new Set(Array.from({ length: 20 }, (_, i) => sig(i + 1)));
    expect(distinct.size).toBeGreaterThan(10);

    // Every node is reachable from 0, every non-boss has outgoing edges, and every path has 3 combats + 1 boss
    for (let seed = 1; seed <= 25; seed++) {
      const r = startRun(starterRoster(), undefined, undefined, seed);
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
