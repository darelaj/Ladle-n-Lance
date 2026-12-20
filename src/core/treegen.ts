import { balance } from '../data/balance';
import { BRANCHES, HIDDEN, PERSONALS } from '../data/trees';
import type { Character } from './character';
import { hash } from './growth';
import { makeRng } from './rng';

/** The ids that make up one character's tree. Flaw nodes are left out: the trait decides them. */
export type TreeIds = { personal: string; branches: [string, string, string]; hidden: string };

/** Identity of a tree: two characters with the same fingerprint have the same tree. */
export function fingerprint(t: TreeIds): string {
  return `${t.personal}|${[...t.branches].sort().join(',')}|${t.hidden}`;
}

const isTree = (t: unknown): t is TreeIds => {
  if (typeof t !== 'object' || t === null) return false;
  const { personal, branches, hidden } = t as Record<string, unknown>;
  return typeof personal === 'string' && Object.hasOwn(PERSONALS, personal)
    && Array.isArray(branches) && branches.length === 3 && new Set(branches).size === 3
    && branches.every((b) => typeof b === 'string' && Object.hasOwn(BRANCHES, b))
    && typeof hidden === 'string' && HIDDEN.includes(hidden);
};

/**
 * Gives a tree to whoever lacks a valid one, refunds their spent points, registers the fingerprints. Idempotent.
 * Seeded from the character id.
 */
export function ensureTrees(roster: Character[], prints: string[]): void {
  const register = (t: TreeIds) => {
    const print = fingerprint(t);
    if (!prints.includes(print)) prints.push(print);
  };
  // the trees already there come first, so nobody is given one of them
  const crew = roster.filter((c) => isTree(c.tree));
  for (const c of crew) register(c.tree!);
  for (const ch of roster) {
    if (isTree(ch.tree)) continue;
    ch.universalPoints += Object.values(ch.universal).reduce((a, b) => a + b, 0);
    ch.universal = {};
    ch.tree = rollTree(ch, 0, new Set(prints), crew);
    register(ch.tree);
    crew.push(ch);
  }
}

const BRANCH_IDS = Object.keys(BRANCHES);
const PERSONAL_IDS = Object.keys(PERSONALS);
const RANDOM_TRIES = 200;

/** Weight of a branch: its attribute, and a bonus for a trait that suits it. */
function weight(ch: Character, id: string): number {
  const b = BRANCHES[id];
  const w = balance.universal.tree;
  return 1 + ch.attrs[b.attr] * w.attr + (b.traits.includes(ch.trait) ? w.trait : 0);
}

/** Three different branches, drawn by weight, sorted. */
function pickBranches(ch: Character, rng: () => number): [string, string, string] {
  const left = [...BRANCH_IDS];
  const picked: string[] = [];
  for (let n = 0; n < 3; n++) {
    const weights = left.map((id) => weight(ch, id));
    let r = rng() * weights.reduce((a, b) => a + b, 0);
    let i = 0;
    while (i < left.length - 1 && r >= weights[i]) r -= weights[i++];
    picked.push(...left.splice(i, 1));
  }
  return picked.sort() as [string, string, string];
}

let everything: TreeIds[] | undefined;

/** Every combination in a fixed order: the last resort when random rolls keep hitting taken ones. */
function allTrees(): TreeIds[] {
  if (!everything) {
    everything = [];
    for (const personal of PERSONAL_IDS)
      for (let a = 0; a < BRANCH_IDS.length; a++)
        for (let b = a + 1; b < BRANCH_IDS.length; b++)
          for (let c = b + 1; c < BRANCH_IDS.length; c++)
            for (const hidden of HIDDEN)
              everything.push({ personal, branches: [BRANCH_IDS[a], BRANCH_IDS[b], BRANCH_IDS[c]], hidden });
  }
  return everything;
}

/**
 * The tree for `ch`, never one whose fingerprint is in `seen`. Pure: `seen`, `ch` and `crew` are only read.
 * Among the crew, no two personal skills share `when` or `what`; when that leaves no room, the rule is
 * dropped before fingerprints are: a fingerprint is never repeated. Throws only when every combination is taken.
 */
export function rollTree(ch: Character, seed: number, seen: ReadonlySet<string>, crew: Character[]): TreeIds {
  const rng = makeRng(hash(`${seed}:${ch.id}`));
  const crewSkills = crew.flatMap((c) => (c.tree && PERSONALS[c.tree.personal] ? [PERSONALS[c.tree.personal]] : []));
  const roll = (withCrewRule: boolean): TreeIds | undefined => {
    const options = PERSONAL_IDS.filter((id) => {
      const p = PERSONALS[id];
      return !withCrewRule || !crewSkills.some((s) => s.when === p.when || s.what === p.what);
    });
    if (options.length === 0) return undefined;
    const personal = options[Math.floor(rng() * options.length)];
    const branches = pickBranches(ch, rng);
    const hidden = HIDDEN[Math.floor(rng() * HIDDEN.length)];
    return { personal, branches, hidden };
  };
  for (const withCrewRule of [true, false]) {
    for (let i = 0; i < RANDOM_TRIES; i++) {
      const t = roll(withCrewRule);
      if (t && !seen.has(fingerprint(t))) return t;
    }
  }
  const free = allTrees().find((t) => !seen.has(fingerprint(t)));
  if (!free) throw new Error('no skill tree left: every combination is taken');
  return { ...free, branches: [...free.branches] as [string, string, string] };
}
