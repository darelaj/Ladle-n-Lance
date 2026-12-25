import { describe, expect, test } from 'vitest';
import { balance } from '../data/balance';
import { RUN_NODES } from '../data/encounters';
import { starterRoster } from '../data/recruits';
import { SKILLS, CLASSES } from '../data/classes';
import { learnSkill, changeClass, evolveClass, fillMastery, loadout } from './classes';
import { bondKey, bondOf, readiness } from './bonds';
import type { Bonds } from './bonds';
import { levelOf } from './progress';
import { formChain, nextForms } from './forms';
import { MAX_PARTY, startRun } from './run';
import type { Run } from './run';
import type { Combat } from './combat';
import type { Pos } from './grid';
import { makeRng } from './rng';
import { newCharacter } from './character';
import type { Character } from './character';
import { ensureTrees } from './treegen';
import { spendUniversalPoint, universalLevel } from './universal';
import { BRANCHES, FLAWS, PERSONALS } from '../data/trees';

export type Policy = 'random' | 'greedy';
/** Which parts of the skill tree a simulated run uses. Both on is the real game. */
export type TreeOpts = { personal: boolean; spend: boolean };
/** `sit` seats the pair with the most points at every camp and keeps what they earn in `bonds`; `A` starts the first two at Rank A. */
type BondOpts = { bonds: Bonds; sit?: boolean; A?: boolean };
const FULL: TreeOpts = { personal: true, spend: true };
const PERSONAL_NAMES = new Set(Object.values(PERSONALS).map((p) => p.name));

/** Spends the character's universal points the way a bot would: shuffle its three branches, take the first from base to tip, then the next, then its flaw and hidden node. */
export function spendLikeBot(ch: Character, rng: () => number): void {
  if (!ch.tree) return;
  const order = [...ch.tree.branches];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const plan = [...order.flatMap((b) => BRANCHES[b].nodes), FLAWS[ch.trait], ch.tree.hidden];
  // a node that is not open yet, or a keystone already taken, is skipped; the points stay for the next one
  for (const id of plan) for (; ch.universalPoints > 0 && spendUniversalPoint(ch, id).ok;);
}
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

/** Pace of one fight: the turn HP first dropped (0 if never), turns it ran, and idle unit turns. A unit turn is idle when the unit neither moved nor acted. */
type Pace = { contact: number; turns: number; unitTurns: number; idle: number; opening: number; fires: string[] };

function playCombat(c: Combat, policy: Policy, r: () => number, pace: Pace): string | null {
  const full = new Map(c.units.map((u) => [u.id, u.hp]));
  const touch = () => { if (!pace.contact && c.units.some((u) => u.hp < full.get(u.id)!)) pace.contact = pace.turns; };
  // personal skills announce themselves as a note carrying their name
  const collect = () => { for (const f of c.takeFx()) if (f.type === 'note' && PERSONAL_NAMES.has(f.text)) pace.fires.push(f.text); };
  // Def makes a weak lone survivor chip away for a long time, so a fight gets this many turns before it counts as stuck.
  for (let turn = 0; turn < 60 && c.outcome() === 'ongoing'; turn++) {
    pace.turns++;
    for (const u of c.order().filter((x) => x.side === 'party')) {
      const enemies = c.order().filter((x) => x.side === 'enemy');
      if (!enemies.length) break;
      let acted = false;
      let moved = false;
      if (policy === 'greedy') {
        // Like a player reading enemy reach: from any tile it can walk to, finish someone off if possible, else the most damage
        // to expect; with nobody in range, close in while staying where few enemies can strike.
        const threats = new Map<string, number>();
        for (const e of enemies) for (const p of c.reachOf(e.id)) threats.set(`${p.x},${p.y}`, (threats.get(`${p.x},${p.y}`) ?? 0) + 1);
        const danger = (p: Pos) => threats.get(`${p.x},${p.y}`) ?? 0;
        const stands = [u.pos, ...c.moveTargets(u.id)];
        let pick: { from: Pos; a: string; t: Pos; kill: number; worth: number } | undefined;
        for (const from of stands) {
          const stepped = from !== u.pos && c.move(u.id, from).ok;
          if (from !== u.pos && !stepped) continue;
          for (const a of ['attack', ...(u.skills ?? [])]) {
            for (const e of enemies) {
              const o = e.hp > 0 ? c.odds(u.id, a, e.pos) : null;
              if (!o) continue;
              const damage = o.damage * (o.double ? 2 : 1);
              const kill = damage >= e.hp ? 1 : 0;
              // the leader is worth more than its blow: a fight with a leader ends when it falls
              const lead = c.goal.kind === 'leader' && e.id === c.goal.id ? 10 : 0;
              const worth = (kill ? o.hit : damage * o.hit) - danger(from) + (o.flank ? 5 : 0) + lead;
              if (!pick || kill > pick.kill || (kill === pick.kill && worth > pick.worth)) pick = { from, a, t: e.pos, kill, worth };
            }
          }
          if (stepped) c.undoMove(u.id);
        }
        // Rescue: nothing to strike, so help a civilian from any tile it can reach.
        if (!pick && c.goal.kind === 'rescue') {
          for (const from of stands) {
            const civ = c.props.find((o) => o.kind === 'civilian' && dist(o.pos, from) === 1);
            if (civ) {
              pick = { from, a: 'help', t: civ.pos, kill: 0, worth: 0 };
              break;
            }
          }
        }
        let to = pick?.from;
        if (!to) {
          // Escape and Rescue: walk toward the exits, or the civilians still standing.
          const targets = c.goal.kind === 'escape' ? c.goal.tiles : c.goal.kind === 'rescue' ? c.props.filter((o) => o.kind === 'civilian').map((o) => o.pos) : [];
          const left = new Map<string, number>();
          for (const t of targets) for (const [k, v] of c.grid.distancesTo(t, c.props.map((p) => p.pos))) left.set(k, Math.min(left.get(k) ?? Infinity, v));
          const near = enemies.filter((e) => e.hp > 0).sort((a, b) => dist(u.pos, a.pos) - dist(u.pos, b.pos))[0];
          const path = targets.length ? left : c.grid.distancesTo(near.pos, c.props.map((p) => p.pos));
          const score = (p: Pos) => 100 * danger(p) + (path.get(`${p.x},${p.y}`) ?? 99);
          to = [...stands].sort((a, b) => score(a) - score(b))[0];
        }
        if (to !== u.pos) moved = c.move(u.id, to).ok;
        if (pick) acted = c.act(u.id, pick.a, pick.t).ok;
      } else {
        const moves = c.moveTargets(u.id);
        if (moves.length && r() < 0.8) moved = c.move(u.id, moves[Math.floor(r() * moves.length)]).ok;
        const acts = ['attack', 'push', 'pull', 'throw', 'use_well', ...(u.skills ?? [])].filter((a) => c.actTargets(u.id, a).length);
        if (acts.length) {
          const a = acts[Math.floor(r() * acts.length)];
          const ts = c.actTargets(u.id, a);
          acted = c.act(u.id, a, ts[Math.floor(r() * ts.length)]).ok;
        }
      }
      pace.unitTurns++;
      if (!acted && !moved) pace.idle++;
      if (!acted && !moved && turn === 0) pace.opening++;
      touch();
      collect();
      const bad = checkBoard(c);
      if (bad) return bad;
    }
    c.endPartyTurn();
    touch();
    collect();
    const bad = checkBoard(c);
    if (bad) return bad;
  }
  return null;
}

/** Seats the standing pair with the most points that can still gain something. */
function seatBest(run: Run): void {
  const up = run.roster.filter((c) => !run.fallen.has(c.id)).map((c) => c.id);
  const pairs = up.flatMap((a, i) => up.slice(i + 1).map((b) => ({ a, b, points: bondOf(run.bonds, a, b).points })));
  for (const { a, b } of pairs.sort((x, y) => y.points - x.points)) {
    if (run.sit(a, b, readiness(run.bonds, a, b).rank === 'A' ? 'after' : undefined).ok) return;
  }
}

export function playRun(seed: number, policy: Policy = 'random', opts: TreeOpts = FULL, bond?: BondOpts) {
  const r = makeRng(seed);
  const spendRng = makeRng(seed + 7919); // its own stream, so the other choices stay the same
  const roster = starterRoster(seed);
  ensureTrees(roster, []);
  const run = startRun(roster, seed);
  if (bond) run.bonds = bond.bonds;
  if (bond?.A) run.bonds[bondKey(roster[0].id, roster[1].id)] = { points: 50, rank: 'A', ability: 'after' };
  let error: string | null = null;
  let stalled = false;
  let changed = false;
  let mastery = false;
  let formed = false;
  const paces: Pace[] = [];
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
        if (opts.spend) spendLikeBot(ch, spendRng);
      }
      if (bond?.sit) seatBest(run);
      run.leaveCamp();
    } else if (node.kind === 'recruit') {
      run.resolveRecruit(policy === 'greedy' || r() < 0.5);
    } else {
      run.startCombat();
      const c = run.combat!;
      if (!opts.personal) for (const u of c.units) delete u.personal;
      const pace = { contact: 0, turns: 0, unitTurns: 0, idle: 0, opening: 0, fires: [] as string[] };
      paces.push(pace);
      error = playCombat(c, policy, r, pace);
      const out = c.outcome();
      if (out === 'ongoing') stalled = true;
      else run.finishCombat(out);
      // one universal point per three combats won, paid at once (the game pays it when a run ends)
      if (out === 'won' && opts.spend) for (const id of run.lastWinners) if ((run.wins[id] ?? 0) % 3 === 0) run.roster.find((x) => x.id === id)!.universalPoints += 1;
    }
  }
  const standing = run.roster.filter((c) => !run.fallen.has(c.id));
  const level = standing.reduce((n, c) => n + levelOf(c), 0) / (standing.length || 1);
  const maxLevel = Math.max(...run.roster.map(levelOf));
  return { paces, personals: run.roster.flatMap((c) => (c.tree ? [c.tree.personal] : [])), status: run.status(), error, stalled, level, maxLevel, changed, mastery, formed, wins: Object.values(run.wins).reduce((a, b) => a + b, 0), nodes: RUN_NODES.length };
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
    const paces = results.flatMap((r) => r.paces);
    const sum = (f: (p: (typeof paces)[number]) => number, list = paces) => list.reduce((n, p) => n + f(p), 0);
    const met = paces.filter((p) => p.contact);
    console.log(`pace over ${paces.length} greedy fights: first contact turn ${(sum((p) => p.contact, met) / met.length).toFixed(2)}, turns per fight ${(sum((p) => p.turns) / paces.length).toFixed(2)}, idle unit turns (no move, no action) ${(100 * sum((p) => p.idle) / sum((p) => p.unitTurns)).toFixed(1)}% (turn 1 alone ${(100 * sum((p) => p.opening) / sum((p) => p.unitTurns)).toFixed(1)}%)`);
    expect(sum((p) => p.contact, met) / met.length).toBeLessThanOrEqual(2);
    expect(sum((p) => p.turns) / paces.length).toBeGreaterThanOrEqual(4.5);
    expect(sum((p) => p.turns) / paces.length).toBeLessThanOrEqual(6);
    expect(stalls).toBeLessThanOrEqual(5);
    expect(won.length).toBeGreaterThan(5);
    expect(won.length).toBeLessThan(95);
  });
  test('one Rank A pair helps, but does not decide the run', () => {
    const won = Array.from({ length: 100 }, (_, i) => playRun(i + 1, 'greedy', FULL, { bonds: {}, A: true })).filter((r) => r.status === 'won').length;
    console.log(`win rate with one Rank A pair: greedy ${won}%`);
    expect(won).toBeLessThanOrEqual(70);
  });
  test('a tended pair comes to Rank C within its first run', () => {
    const best = Array.from({ length: 20 }, (_, i) => {
      const bonds: Bonds = {};
      playRun(i + 1, 'greedy', FULL, { bonds, sit: true });
      return Math.max(0, ...Object.values(bonds).map((b) => b.points));
    });
    const mean = best.reduce((n, x) => n + x, 0) / best.length;
    console.log(`best pair after one run: ${mean.toFixed(1)} points`);
    expect(mean).toBeGreaterThanOrEqual(balance.bonds.rank.C);
  });
  // Idle = the unit neither moved nor acted in its turn. Most of the rest is turn 1, when rear units stand 6-8 tiles out.
  test('idle unit turns (no move, no action) stay under 15%', () => {
    const paces = greedy().flatMap((r) => r.paces);
    const idle = paces.reduce((n, p) => n + p.idle, 0);
    const unitTurns = paces.reduce((n, p) => n + p.unitTurns, 0);
    expect(100 * idle / unitTurns).toBeLessThan(15);
  });
  test('the bot grows', () => {
    const all = greedy().filter((r) => r.maxLevel >= 8 && r.changed && r.mastery && r.formed);
    expect(all.length).toBeGreaterThan(0);
  });
});

describe('spendLikeBot', () => {
  test('4 points: three nodes of one branch and one node of another, none left', () => {
    const ch = newCharacter('c', 'C', { universalPoints: 4, tree: { personal: 'takedown.mend', branches: ['brawler', 'guard', 'medic'], hidden: 'h_iron_liver' } });
    spendLikeBot(ch, makeRng(7));
    const taken = ch.tree!.branches.map((b) => BRANCHES[b].nodes.filter((id) => universalLevel(ch, id) > 0).length);
    expect(taken.sort()).toEqual([0, 1, 3]);
    expect(ch.universalPoints).toBe(0);
  });
});
