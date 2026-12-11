import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { ENCOUNTERS } from '../data/encounters';
import { RECRUITS, starterRoster } from '../data/recruits';
import { newCharacter } from './character';
import { startRun } from './run';
import type { Run } from './run';

const kill = (run: Run, ids: string[]) => run.combat!.units.filter((u) => ids.includes(u.id)).forEach((u) => (u.hp = 0));
const killEnemies = (run: Run) => run.combat!.units.filter((u) => u.side === 'enemy').forEach((u) => (u.hp = 0));
/** Leave camp and open the next fight. */
const enterFight = (run: Run) => {
  while (run.current().kind === 'camp') expect(run.leaveCamp().ok).toBe(true);
  expect(run.startCombat().ok).toBe(true);
};
const nonCombat = (run: Run) => {
  if (run.current().kind === 'recruit') run.resolveRecruit(true);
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
    expect(new Set(Array.from({ length: 40 }, (_, s) => firstFight(s).run.theme)).size).toBe(4);
  });
  test('a tide floods two walkable tiles that nobody starts on', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const c = firstFight(seed).run.combat!;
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
    expect(run.current().kind).not.toBe('camp');
    expect(run.setActiveParty([run.roster[0].id]).ok).toBe(false);
    expect(run.changeClass(run.roster[0].id, 'civilian').ok).toBe(false);
  });
});

describe('start of a run', () => {
  test('everyone starts as a civilian except one permanent class', () => {
    const roster = starterRoster();
    roster[0].classId = 'butcher';
    roster[0].discovered.push('butcher');
    roster[1].gear.tool = 'cleaver';
    roster[1].classPoints = 3;
    const run = startRun(roster, 'fisherman');
    expect(run.roster.map((c) => c.classId)).toEqual(['fisherman', 'civilian', 'civilian']);
    expect(run.roster[0].discovered).toContain('fisherman');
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
    while (run.current().kind !== 'combat' && run.current().kind !== 'boss') {
      if (run.current().kind === 'camp') {
        expect(run.setActiveParty([roster[1].id]).ok).toBe(true);
        run.leaveCamp();
      } else nonCombat(run);
    }
    expect(run.startCombat().ok).toBe(true);
    kill(run, [roster[1].id]);
    run.finishCombat('lost');
    expect(run.status()).toBe('lost');
    expect(run.startCombat().ok).toBe(false);
  });
});

describe('whole run', () => {
  test('combats, a recruit, camps, then the boss; winning the boss wins the run', () => {
    const run = startRun(starterRoster());
    const kinds: string[] = [];
    let guard = 0;
    while (run.status() === 'ongoing' && guard++ < 30) {
      const k = run.current().kind;
      kinds.push(k);
      if (k === 'camp') run.leaveCamp();
      else if (k === 'recruit') run.resolveRecruit(true);
      else {
        expect(run.startCombat().ok).toBe(true);
        killEnemies(run);
        run.finishCombat('won');
      }
    }
    expect(run.status()).toBe('won');
    expect(kinds[0]).toBe('camp');
    expect(kinds.at(-1)).toBe('boss');
    expect(kinds).toContain('recruit');
    expect(run.roster.length).toBe(4);
    expect(kinds.filter((k) => k === 'combat').length).toBeGreaterThanOrEqual(3);
    expect(ENCOUNTERS[run.nodes.at(-1)!.encounter!].size).toBe(16);
  });
  test('cannot fight at camp or skip an unfinished combat', () => {
    const run = startRun(starterRoster());
    expect(run.startCombat().ok).toBe(false);
    enterFight(run);
    expect(run.leaveCamp().ok).toBe(false);
  });
  test('recruits are new members; declining adds nobody; the pool runs out', () => {
    const run = startRun(starterRoster());
    while (run.current().kind !== 'recruit') {
      if (run.current().kind === 'camp') run.leaveCamp();
      else { run.startCombat(); killEnemies(run); run.finishCombat('won'); }
    }
    const got = run.resolveRecruit(true);
    expect(got).not.toBeNull();
    expect(run.roster).toContain(got);
    expect(run.activeIds).not.toContain(got!.id); // joins the roster, not the party
    expect(RECRUITS.length).toBeGreaterThan(0);
    const small = startRun([...starterRoster(), ...RECRUITS.map((r) => newCharacter(r.id, r.name))]);
    while (small.current().kind !== 'recruit') {
      if (small.current().kind === 'camp') small.leaveCamp();
      else { small.startCombat(); killEnemies(small); small.finishCombat('won'); }
    }
    expect(small.resolveRecruit(true)).toBeNull();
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
    while (run.current().kind !== 'camp') {
      if (run.current().kind === 'recruit') run.resolveRecruit(false);
      else { run.startCombat(); killEnemies(run); run.finishCombat('won'); }
    }
  };

  test('what camps offer waits in the bag until worn', () => {
    const run = startRun(starterRoster());
    expect(run.bag()).toEqual(['frying_pan', 'rubber_boots']);
    run.takeGear(run.roster[0].id, 'frying_pan');
    expect(run.bag()).toEqual(['rubber_boots']);
    fightToNextCamp(run);
    expect(run.bag()).toEqual(['rubber_boots', 'cleaver', 'apron']); // leftovers stay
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
