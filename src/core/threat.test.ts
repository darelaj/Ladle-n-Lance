import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { castFor } from '../data/cast';
import { ENCOUNTERS } from '../data/encounters';
import { ENEMIES } from '../data/enemies';
import { foeStats } from './foes';
import { EVENTS } from '../data/events';
import { RELICS } from '../data/relics';
import { endRun, newMeta } from './meta';
import { generateAreaRoute, TOTAL_AREAS } from './routegen';
import { startRun } from './run';
import type { Run } from './run';
import { load, loadRun, serializeRun } from './save';

const fresh = (seed = 1) => {
  const run = startRun(newMeta(seed).roster, seed);
  for (const c of run.roster) c.classId = 'civilian';
  return run;
};
const put = (run: Run, index: number) => {
  run.index = index;
  (run as unknown as { ways: number[] }).ways = [];
};
const find = (run: Run, ok: (n: Run['nodes'][number]) => boolean) => run.nodes.findIndex(ok);
const plain = (run: Run) => find(run, (n) => n.kind === 'combat' && !n.elite);
const marked = (run: Run) => find(run, (n) => !!n.elite);
const win = (run: Run) => {
  expect(run.startCombat().ok).toBe(true);
  run.combat!.units.filter((u) => u.side === 'enemy').forEach((u) => (u.hp = 0));
  run.finishCombat('won');
};
const severe = balance.threat.tiers[3].from;

describe('the number', () => {
  test('a fresh civilian party starts at nothing, in the lowest tier', () => {
    expect(fresh().threat()).toEqual({ power: 0, journey: 0, total: 0, tier: 0 });
  });
  test('party power follows class, gear and relics, and drops with losses', () => {
    const run = fresh();
    const [a, b] = run.roster;
    a.classId = 'butcher';
    a.forms = ['executioner'];
    b.gear = { tool: 'frying_pan' };
    run.relics = ['ember_core', 'iron_bumper', 'spiked_soles'];
    const strong = run.threat().power;
    expect(strong).toBeGreaterThan(0);
    run.risk = 5;
    run.injuries[a.id] = ['leg', 'arm'];
    const hurt = run.threat();
    expect(hurt.power).toBeLessThan(strong);
    run.activeIds.forEach((id) => run.fallen.add(id));
    expect(run.threat().power).toBeLessThanOrEqual(hurt.power);
    expect(run.threat().journey).toBe(5); // never goes down with the party
  });
  test('never leaves 0 to 20', () => {
    const run = fresh();
    run.injuries[run.roster[0].id] = ['leg', 'arm', 'head'];
    expect(run.threat().power).toBe(0);
    run.risk = 99;
    expect(run.threat()).toMatchObject({ total: 20, tier: 4 });
  });
  test('civilians reach the top tier by taking every risk on the way', () => {
    const run = fresh();
    const risky = Math.max(...EVENTS.flatMap((e) => e.choices.map((c) => c.risk ?? 0)));
    run.area = TOTAL_AREAS - 1;
    run.risk = TOTAL_AREAS * balance.threat.eliteRisk + risky;
    expect(run.threat().tier).toBe(4);
  });
});

describe('who shows up', () => {
  test('low threat leaves every ordinary fight as it was', () => {
    const run = fresh();
    run.nodes.forEach((n, i) => {
      if ((n.kind !== 'combat' && n.kind !== 'boss') || n.elite) return;
      put(run, i);
      expect(run.foes()).toEqual(ENCOUNTERS[n.encounter!].enemies.map((type) => ({ type: castFor(run.theme, type) })));
    });
  });
  test('high threat adds foes but never more than the map has room for', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const run = fresh(seed);
      run.risk = 20;
      run.nodes.forEach((n, i) => {
        if (n.kind !== 'combat' && n.kind !== 'boss') return;
        put(run, i);
        const base = ENCOUNTERS[n.encounter!].enemies.length;
        expect(run.foes().length).toBe(Math.min(5, base + 2));
        expect(run.startCombat().ok).toBe(true);
        expect(run.combat!.units.filter((u) => u.side === 'enemy').map((u) => u.id.replace(/\d$/, ''))).toEqual(run.foes().map((f) => f.type));
        run.combat = null;
      });
    }
  });
  test('each area marks one avoidable elite fight, tougher than its plain self', () => {
    for (let seed = 1; seed <= 20; seed++) for (let a = 0; a < TOTAL_AREAS; a++) {
      const nodes = generateAreaRoute(a, seed);
      const elites = nodes.filter((n) => n.elite);
      expect(elites.map((n) => [n.kind, n.col])).toEqual([['combat', 5]]);
      expect(nodes.filter((n) => n.col === 5).length).toBeGreaterThan(1);
    }
    const run = fresh();
    put(run, marked(run));
    expect(run.foes().filter((f) => f.rank)).toEqual([expect.objectContaining({ rank: 'elite' })]);
    run.startCombat();
    const elite = run.combat!.units.find((u) => u.rank)!;
    const kind = run.foes().find((f) => f.rank)!.type;
    expect(elite.maxHp).toBeGreaterThan(ENEMIES[kind].hp);
    expect(elite.str).toBeGreaterThan(foeStats(ENEMIES[kind], run.enemyLevel()).str);
  });
  test('elites turn up more often, then as minibosses that maim, as threat rises', () => {
    const count = (risk: number) => {
      let n = 0;
      for (let seed = 1; seed <= 60; seed++) {
        const run = fresh(seed);
        run.risk = risk;
        put(run, plain(run));
        if (run.foes().some((f) => f.rank)) n++;
      }
      return n;
    };
    expect(count(0)).toBe(0);
    expect(count(20)).toBeGreaterThan(count(balance.threat.tiers[2].from));
    const run = fresh();
    run.risk = severe;
    put(run, marked(run));
    run.startCombat();
    expect(run.combat!.units.find((u) => u.rank)).toMatchObject({ rank: 'miniboss', maims: true });
  });
});

describe('what it pays', () => {
  test('an elite gives a crest, more renown and coins, and raises the journey for good', () => {
    const run = fresh();
    put(run, marked(run));
    const base = balance.coins[run.current().encounter!];
    win(run);
    expect(run.materials).toEqual({ elite_crest: 1 });
    expect(run.renown).toBe(balance.renown.elite);
    expect(run.coins).toBe(base + balance.threat.eliteCoins);
    expect(run.threat().journey).toBe(balance.threat.eliteRisk);
  });
  test('curio essence only drops from elites and bosses at severe threat', () => {
    const run = fresh();
    run.risk = severe;
    put(run, marked(run));
    win(run);
    expect(run.materials).toEqual({ elite_crest: 1, curio_essence: 1 });
    const calm = fresh();
    put(calm, find(calm, (n) => n.kind === 'boss'));
    win(calm);
    expect(calm.materials).toEqual({ boss_core: 1 });
  });
  test('risky event choices say so and add to it', () => {
    const ev = EVENTS.find((e) => e.choices.some((c) => c.risk))!;
    const i = ev.choices.findIndex((c) => c.risk);
    expect(ev.choices[i].desc).toContain(`+${ev.choices[i].risk} Threat`);
    const run = fresh();
    put(run, find(run, (n) => n.kind === 'event'));
    run.eventId = ev.id;
    run.resolveEvent(i);
    expect(run.risk).toBe(ev.choices[i].risk);
  });
  test('the highest threat beaten is remembered between runs', () => {
    const meta = newMeta(1);
    const run = startRun(meta.roster, 1);
    run.risk = severe;
    put(run, plain(run));
    win(run);
    run.risk = 0;
    run.index = run.nodes.length;
    endRun(meta, run);
    expect(meta.bestThreat).toBeGreaterThanOrEqual(severe);
    const { bestThreat: _b, ...old } = meta;
    expect(load(JSON.stringify(old))).toMatchObject({ bestThreat: 0, runs: 1 });
  });
});

test('survives a reload; older saves start at zero; nonsense is refused', () => {
  const run = fresh();
  run.risk = 6;
  run.peakThreat = 9;
  const snap = run.snapshot()!;
  expect(loadRun(serializeRun(snap), run.roster)).toMatchObject({ risk: 6, peakThreat: 9 });
  const { risk: _r, peakThreat: _p, ...old } = snap;
  expect(loadRun(JSON.stringify(old), run.roster)).toMatchObject({ risk: 0, peakThreat: 0 });
  expect(loadRun(JSON.stringify({ ...snap, risk: -1 }), run.roster)).toBeNull();
});

describe('what a way ahead holds, before walking it', () => {
  test('foesAt tells the same foes the fight there will have', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const run = fresh(seed);
      run.risk = severe;
      run.nodes.forEach((n, i) => {
        if (n.kind !== 'combat') return;
        put(run, 0);
        const ahead = run.foesAt(i);
        put(run, i);
        expect(run.foes()).toEqual(ahead);
      });
    }
  });
  test('rewardAt tells the coins and spoils that winning there pays', () => {
    const run = fresh();
    run.relics.push(Object.keys(RELICS).find((id) => RELICS[id].coinMult)!);
    const boss = find(run, (n) => n.kind === 'boss');
    for (const i of [plain(run), marked(run), boss]) {
      put(run, i);
      run.pantry = [];
      const told = run.rewardAt(i);
      const before = { coins: run.coins, crest: run.materials.elite_crest ?? 0, curio: run.materials.curio_essence ?? 0 };
      win(run);
      expect(run.coins - before.coins).toBe(told.coins);
      expect((run.materials.elite_crest ?? 0) - before.crest).toBe(told.crest ? 1 : 0);
      expect((run.materials.curio_essence ?? 0) - before.curio).toBe(told.curio ? 1 : 0);
      const names = [...new Set(run.lastDrops)].map((d) => (run.lastDrops.filter((x) => x === d).length > 1 ? `${d} x2` : d));
      expect(told.ingredients).toEqual(names);
    }
  });
  test('rewardAt counts an ingredient that comes twice, and names none for a chest', () => {
    const run = fresh();
    run.themes[0] = 'rooftops';
    const i = plain(run);
    run.nodes[i].encounter = 'alley';
    expect(run.rewardAt(i).ingredients).toEqual(['Game Meat x2']);
    const chest = find(run, (n) => n.kind === 'treasure');
    if (chest >= 0) expect(run.rewardAt(chest).ingredients).toEqual([]);
  });
});
