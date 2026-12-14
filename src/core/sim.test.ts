import { describe, expect, test } from 'vitest';
import { RUN_NODES } from '../data/encounters';
import { starterRoster } from '../data/recruits';
import { SKILLS, CLASSES } from '../data/classes';
import { learnSkill, changeClass, evolveClass, fillMastery, loadout } from './classes';
import { levelOf } from './progress';
import { formChain, nextForms } from './forms';
import { MAX_PARTY, startRun } from './run';
import type { Combat } from './combat';
import type { Pos } from './grid';
import { makeRng } from './rng';

export type Policy = 'random' | 'greedy';
const dist = (a: Pos, b: Pos) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** Every living unit sits on its own passable tile inside the map. */
function checkBoard(c: Combat): string | null {
  const seen = new Set<string>();
  for (const u of c.order()) {
    const k = `${u.pos.x},${u.pos.y}`;
    if (!c.grid.inBounds(u.pos) || !c.grid.passable(u.pos)) return `${u.id} off the map at ${k}`;
    if (seen.has(k)) return `units stacked at ${k}`;
    seen.add(k);
  }
  return null;
}

function playCombat(c: Combat, policy: Policy, r: () => number): string | null {
  // Def makes a weak lone survivor chip away for a long time, so a fight gets this many turns before it counts as stuck.
  for (let turn = 0; turn < 60 && c.outcome() === 'ongoing'; turn++) {
    for (const u of c.order().filter((x) => x.side === 'party')) {
      const enemies = c.order().filter((x) => x.side === 'enemy');
      if (!enemies.length) break;
      if (policy === 'greedy') {
        const near = enemies.sort((a, b) => dist(u.pos, a.pos) - dist(u.pos, b.pos))[0];
        // Like a player reading the intents: attack from a tile no enemy is aiming at, else close in.
        const path = c.grid.distancesTo(near.pos, c.props.map((p) => p.pos));
        const aimed = (p: Pos) => c.intents.some((i) => i.target.x === p.x && i.target.y === p.y);
        const score = (p: Pos) => (dist(p, near.pos) === 1 ? 0 : 1000) + (aimed(p) ? 100 : 0) + (path.get(`${p.x},${p.y}`) ?? 99);
        const best = [u.pos, ...c.moveTargets(u.id)].sort((a, b) => score(a) - score(b))[0];
        if (best !== u.pos) c.move(u.id, best);
        // Like a player reading the odds: finish someone off if possible, else the most damage to expect.
        let pick: { a: string; t: Pos; kill: number; worth: number } | undefined;
        for (const a of ['attack', ...(u.skills ?? [])]) {
          for (const t of c.actTargets(u.id, a)) {
            const e = enemies.find((x) => x.hp > 0 && x.pos.x === t.x && x.pos.y === t.y);
            if (!e) continue;
            const o = c.odds(u.id, a, t);
            const damage = o ? o.damage * (o.double ? 2 : 1) : 0;
            const kill = o && damage >= e.hp ? 1 : 0;
            const worth = o ? (kill ? o.hit : damage * o.hit) : 0;
            if (!pick || kill > pick.kill || (kill === pick.kill && worth > pick.worth)) pick = { a, t, kill, worth };
          }
        }
        if (pick) c.act(u.id, pick.a, pick.t);
      } else {
        const moves = c.moveTargets(u.id);
        if (moves.length && r() < 0.8) c.move(u.id, moves[Math.floor(r() * moves.length)]);
        const acts = ['attack', 'push', 'pull', 'throw', 'use_well', ...(u.skills ?? [])].filter((a) => c.actTargets(u.id, a).length);
        if (acts.length) {
          const a = acts[Math.floor(r() * acts.length)];
          const ts = c.actTargets(u.id, a);
          c.act(u.id, a, ts[Math.floor(r() * ts.length)]);
        }
      }
      const bad = checkBoard(c);
      if (bad) return bad;
    }
    c.endPartyTurn();
    const bad = checkBoard(c);
    if (bad) return bad;
  }
  return null;
}

export function playRun(seed: number, policy: Policy = 'random') {
  const r = makeRng(seed);
  const run = startRun(starterRoster(seed), seed);
  let error: string | null = null;
  let stalled = false;
  let changed = false;
  let mastery = false;
  let formed = false;
  for (let guard = 0; guard < 180 && run.status() === 'ongoing' && !error && !stalled; guard++) {
    const node = run.current();
    const options = run.options();
    if (run.relicChoices.length) {
      run.pickRelic(run.relicChoices[Math.floor(r() * run.relicChoices.length)]);
    } else if (options.length) {
      run.choose(options[Math.floor(r() * options.length)]);
    } else if (node.kind === 'shop') {
      for (const id of [...run.stock]) if (r() < 0.5) run.buyGear(id);
      for (const id of run.upgradeableGear()) if (r() < 0.5) run.upgradeGear(id);
      for (const ch of run.roster) {
        if (run.fallen.has(ch.id)) run.buySalts();
        run.reviveWithSalts(ch.id);
        if (r() < 0.5) run.buyLesson(ch.id);
      }
      run.leaveShop();
    } else if (node.kind === 'treasure') {
      run.openTreasure();
    } else if (node.kind === 'event') {
      const ev = run.currentEvent();
      const idx = ev ? ev.choices.findIndex((c) => !c.costCoins || run.coins >= c.costCoins) : 0;
      run.resolveEvent(Math.max(0, idx));
    } else if (node.kind === 'camp') {
      if (policy === 'greedy') {
        const alive = run.roster.filter((c) => !run.fallen.has(c.id)).slice(0, MAX_PARTY).map((c) => c.id);
        if (alive.length) run.setActiveParty(alive);
      }
      for (const ch of run.roster) {
        for (const g of run.bag()) if (r() < 0.5) run.takeGear(ch.id, g);
        const cls = CLASSES[ch.classId];
        for (const s of [...formChain(ch).flatMap((f) => f.skills), ...cls.skills]) if (r() < 0.7) learnSkill(ch, s.id);
        if (policy === 'greedy') {
          evolveClass(ch);
          for (const f of nextForms(ch)) run.evolve(ch.id, f.id);
        }
        const options = ch.discovered.filter((d) => d !== ch.classId);
        if (options.length && r() < 0.3 && run.changeClass(ch.id, options[Math.floor(r() * options.length)]).ok) changed = true;
        // whatever is mastered and fits goes into the free slots
        if (policy === 'greedy') fillMastery(ch, []);
        mastery ||= loadout(ch).mastery.length > 0;
        formed ||= formChain(ch).length > 0 || ch.evolvedClass === ch.classId;
      }
      run.leaveCamp();
    } else if (node.kind === 'recruit') {
      run.resolveRecruit(policy === 'greedy' || r() < 0.5);
    } else {
      run.startCombat();
      const c = run.combat!;
      error = playCombat(c, policy, r);
      const out = c.outcome();
      if (out === 'ongoing') stalled = true;
      else run.finishCombat(out);
    }
  }
  const standing = run.roster.filter((c) => !run.fallen.has(c.id));
  const level = standing.reduce((n, c) => n + levelOf(c), 0) / (standing.length || 1);
  const maxLevel = Math.max(...run.roster.map(levelOf));
  return { status: run.status(), error, stalled, level, maxLevel, changed, mastery, formed, wins: Object.values(run.wins).reduce((a, b) => a + b, 0), nodes: RUN_NODES.length };
}
void SKILLS; void changeClass;

// Big maps make a full run slow, so these get more time than the default.
describe('simulated runs', { timeout: 60_000 }, () => {
  test('200 random runs never crash, stack units or leave the map', () => {
    const bad: string[] = [];
    for (let seed = 1; seed <= 200; seed++) {
      const res = playRun(seed);
      if (res.error) bad.push(`seed ${seed}: ${res.error}`);
    }
    expect(bad).toEqual([]);
  });
  let cache: ReturnType<typeof playRun>[] | undefined;
  const greedy = () => (cache ??= Array.from({ length: 100 }, (_, i) => playRun(i + 1, 'greedy')));
  test('a sensible policy beats the run sometimes but not always', () => {
    const results = greedy();
    const won = results.filter((r) => r.status === 'won');
    const stalls = results.filter((r) => r.stalled).length;
    let rnd = 0;
    for (let seed = 1; seed <= 100; seed++) if (playRun(seed).status === 'won') rnd++;
    const level = won.reduce((n, r) => n + r.level, 0) / (won.length || 1);
    console.log(`win rate: greedy ${won.length}%, random ${rnd}%, greedy stalls ${stalls}, average level at the end of a won run ${level.toFixed(1)}`);
    expect(stalls).toBeLessThanOrEqual(5);
    expect(won.length).toBeGreaterThan(5);
    expect(won.length).toBeLessThan(95);
  });
  test('the bot grows', () => {
    const all = greedy().filter((r) => r.maxLevel >= 8 && r.changed && r.mastery && r.formed);
    expect(all.length).toBeGreaterThan(0);
  });
});
