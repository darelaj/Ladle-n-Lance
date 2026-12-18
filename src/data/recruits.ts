import { newCharacter } from '../core/character';
import type { Attr, Character } from '../core/character';
import { makeRng } from '../core/rng';
import { TRAITS } from './traits';

/** All crew sprite folders. Multiple randomized characters may share a sprite. */
export const CREW_SPRITES = [
  'sally', 'bob', 'daisy', 'jack', 'rita', 'tom', 'mia',
  'bram', 'pippa', 'hector', 'clover',
  'android', 'mech', 'big_mech_suit',
] as const;

const ATTRS: Attr[] = ['tubuh', 'tenaga', 'kelincahan', 'akal', 'nyali', 'bakat'];
const TRAIT_IDS = Object.keys(TRAITS);

const FEMALE_SPRITES = new Set(['sally', 'daisy', 'rita', 'mia', 'pippa', 'clover']);
const CONSTRUCT_SPRITES = new Set(['android', 'mech', 'big_mech_suit']);

const FEMALE_NAMES = [
  'Sally', 'Daisy', 'Rita', 'Mia', 'Pippa', 'Clover',
  'Mabel', 'Wren', 'Tamsin', 'Nora', 'Poppy', 'Bessie',
  'Margo', 'Hazel', 'Freya', 'Della', 'Sylvie', 'Nettie',
  'Tilda', 'Beatrice', 'Cora', 'Nell', 'Etta', 'Gretel',
];
const MALE_NAMES = [
  'Bob', 'Jack', 'Tom', 'Bram', 'Hector',
  'Gideon', 'Otis', 'Barnaby', 'Fennel', 'Corbin', 'Soren',
  'Caleb', 'Rufus', 'Alden', 'Percy', 'Orson', 'Garrick',
  'Hugo', 'Otto', 'Milo', 'Buster', 'Jasper', 'Wally', 'Finn',
];
const CONSTRUCT_NAMES = ['Unit-7', 'Bolt', 'Aegis', 'Rivet', 'Nova', 'Titan', 'Circuit', 'Cogsworth'];

const namesForSprite = (sprite: string): readonly string[] =>
  CONSTRUCT_SPRITES.has(sprite) ? CONSTRUCT_NAMES : FEMALE_SPRITES.has(sprite) ? FEMALE_NAMES : MALE_NAMES;

type Template = { id: string; name: string; trait: string; sprite?: string; attrs: Partial<Record<Attr, number>> };
const make = (t: Template): Character =>
  newCharacter(t.id, t.name, {
    sprite: t.sprite ?? t.id,
    trait: t.trait,
    attrs: { tubuh: 2, tenaga: 2, kelincahan: 2, akal: 2, nyali: 2, bakat: 2, ...t.attrs },
  });

/** Legacy template list kept for trait coverage tests. */
export const RECRUITS: Template[] = [
  { id: 'jack', name: 'Jack', trait: 'lazy', attrs: { tenaga: 4 } },
  { id: 'rita', name: 'Rita', trait: 'brave', attrs: { nyali: 4 } },
  { id: 'tom', name: 'Tom', trait: 'easily bored', attrs: { bakat: 4 } },
  { id: 'mia', name: 'Mia', trait: 'meticulous', attrs: { akal: 3, tubuh: 3 } },
];

const pick = <T>(list: readonly T[], rng: () => number): T => list[Math.floor(rng() * list.length)];

function randomAttrs(rng: () => number): Record<Attr, number> {
  const attrs: Record<Attr, number> = { tubuh: 2, tenaga: 2, kelincahan: 2, akal: 2, nyali: 2, bakat: 2 };
  // Distribute 3-4 bonus points across random attributes (max 4 per stat at start)
  let bonus = 3 + (rng() < 0.5 ? 1 : 0);
  while (bonus > 0) {
    const a = pick(ATTRS, rng);
    if (attrs[a] < 4) {
      attrs[a] += 1;
      bonus--;
    }
  }
  return attrs;
}

/** Generate one randomized character with a unique id/name and a sprite from CREW_SPRITES. */
export function randomCharacter(
  rng: () => number,
  usedIds: Set<string>,
  usedNames: Set<string>,
  sprite?: string,
): Character {
  const chosenSprite = sprite ?? pick(CREW_SPRITES, rng);
  const pool = namesForSprite(chosenSprite);
  const freeNames = pool.filter((n) => !usedNames.has(n));
  const baseName = freeNames.length ? pick(freeNames, rng) : `${pick(pool, rng)} ${usedNames.size + 1}`;
  usedNames.add(baseName);

  const slug = baseName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  let id = slug;
  let n = 2;
  while (usedIds.has(id)) id = `${slug}_${n++}`;
  usedIds.add(id);

  const trait = pick(TRAIT_IDS, rng);
  return newCharacter(id, baseName, { sprite: chosenSprite, trait, attrs: randomAttrs(rng) });
}

/** Generates 3 randomized starting characters. Uses a fresh random seed when none is supplied. */
export function starterRoster(seed = Math.floor(Math.random() * 2 ** 31)): Character[] {
  const rng = makeRng(seed);
  const usedIds = new Set<string>();
  const usedNames = new Set<string>();
  const sprites = [...CREW_SPRITES];
  const out: Character[] = [];
  for (let i = 0; i < 3; i++) {
    const sprite = sprites.splice(Math.floor(rng() * sprites.length), 1)[0];
    out.push(randomCharacter(rng, usedIds, usedNames, sprite));
  }
  return out;
}

/** Deterministically generates a randomized recruit for a run node, never repeating names/ids in `roster`. */
export function generateRecruit(roster: Character[], seed: number): Character {
  const rng = makeRng(seed);
  const usedIds = new Set(roster.map((c) => c.id));
  const usedNames = new Set(roster.map((c) => c.name));
  return randomCharacter(rng, usedIds, usedNames);
}

export const makeRecruit = (id: string): Character => make(RECRUITS.find((r) => r.id === id)!);
