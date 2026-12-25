import { newCharacter } from '../core/character';
import type { Attr, Character } from '../core/character';
import { makeRng } from '../core/rng';
import { TRAITS } from './traits';

type CastMember = { id: string; name: string; best: Attr; intro: string };

/** The crew there is to meet: the sprite folder is the id. Name, face, `best` attribute and `intro` are fixed; the rest is rolled. */
export const CAST: readonly CastMember[] = [
  { id: 'sally', name: 'Sally', best: 'nyali', intro: 'One good pan has settled more arguments than any sword.' },
  { id: 'bob', name: 'Bob', best: 'tubuh', intro: 'I cooked for sixty on a slow day. Sit down, there is room.' },
  { id: 'daisy', name: 'Daisy', best: 'kelincahan', intro: 'I swept the same street for years. Now I want to see the rest of them.' },
  { id: 'jack', name: 'Jack', best: 'kelincahan', intro: 'If it squeaks, hand it over. If it screams, hand it over faster.' },
  { id: 'rita', name: 'Rita', best: 'tenaga', intro: 'Nothing on my board ever got a second chance.' },
  { id: 'tom', name: 'Tom', best: 'bakat', intro: 'I never catch the fish I want. I always catch the one I need.' },
  { id: 'mia', name: 'Mia', best: 'akal', intro: 'Everything broken is only waiting to be understood.' },
  { id: 'bram', name: 'Bram', best: 'tubuh', intro: "My grandmother's rolling pin. Four generations, no cracks." },
  { id: 'pippa', name: 'Pippa', best: 'akal', intro: 'It is only supposed to smoke a little. Stand there. No, further.' },
  { id: 'hector', name: 'Hector', best: 'tenaga', intro: 'I built half the doors in my town. I know where to hit one.' },
  { id: 'clover', name: 'Clover', best: 'bakat', intro: 'I won this hat, this coat and most of this purse. Shall we play?' },
  { id: 'android', name: 'Unit-7', best: 'kelincahan', intro: 'I was built to carry plates. No one told me to stop there.' },
  { id: 'mech', name: 'Bolt', best: 'tenaga', intro: 'Boiler warm. Fists ready. Where do I stand?' },
  { id: 'big_mech_suit', name: 'Aegis', best: 'nyali', intro: 'My last order was to hold the gate. The gate is gone. I am not.' },
];

/** All crew sprite folders. */
export const CREW_SPRITES = CAST.map((c) => c.id);

const ATTRS: Attr[] = ['tubuh', 'tenaga', 'kelincahan', 'akal', 'nyali', 'bakat'];
const TRAIT_IDS = Object.keys(TRAITS);

const FEMALE_SPRITES = new Set(['sally', 'daisy', 'rita', 'mia', 'pippa', 'clover']);
const CONSTRUCT_SPRITES = new Set(['android', 'mech', 'big_mech_suit']);

// Names of strangers, who come once the whole cast is used up.
const FEMALE_NAMES = [
  'Mabel', 'Wren', 'Tamsin', 'Nora', 'Poppy', 'Bessie',
  'Margo', 'Hazel', 'Freya', 'Della', 'Sylvie', 'Nettie',
  'Tilda', 'Beatrice', 'Cora', 'Nell', 'Etta', 'Gretel',
];
const MALE_NAMES = [
  'Gideon', 'Otis', 'Barnaby', 'Fennel', 'Corbin', 'Soren',
  'Caleb', 'Rufus', 'Alden', 'Percy', 'Orson', 'Garrick',
  'Hugo', 'Otto', 'Milo', 'Buster', 'Jasper', 'Wally', 'Finn',
];
const CONSTRUCT_NAMES = ['Rivet', 'Nova', 'Titan', 'Circuit', 'Cogsworth'];

const namesForSprite = (sprite: string): readonly string[] =>
  CONSTRUCT_SPRITES.has(sprite) ? CONSTRUCT_NAMES : FEMALE_SPRITES.has(sprite) ? FEMALE_NAMES : MALE_NAMES;

/** Which of the cast this is. Older saves hold people with a cast face or name who are someone else. */
export const castMember = (ch: Pick<Character, 'id' | 'name' | 'sprite'>): CastMember | undefined =>
  CAST.find((c) => c.id === ch.id && c.name === ch.name && c.id === ch.sprite);

/** What they say when they are met; strangers say nothing. */
export const introOf = (ch: Pick<Character, 'id' | 'name' | 'sprite'>): string | undefined => castMember(ch)?.intro;

type Template = { id: string; name: string; trait: string; sprite?: string; attrs: Partial<Record<Attr, number>> };

/** Legacy template list kept for trait coverage tests. */
export const RECRUITS: Template[] = [
  { id: 'jack', name: 'Jack', trait: 'lazy', attrs: { tenaga: 4 } },
  { id: 'rita', name: 'Rita', trait: 'brave', attrs: { nyali: 4 } },
  { id: 'tom', name: 'Tom', trait: 'easily bored', attrs: { bakat: 4 } },
  { id: 'mia', name: 'Mia', trait: 'meticulous', attrs: { akal: 3, tubuh: 3 } },
];

const pick = <T>(list: readonly T[], rng: () => number): T => list[Math.floor(rng() * list.length)];

/** 15 or 16 points: 2 in each, 4 in `best` when there is one, and the rest at random (max 4 per attribute at the start). */
function randomAttrs(rng: () => number, best?: Attr): Record<Attr, number> {
  const attrs: Record<Attr, number> = { tubuh: 2, tenaga: 2, kelincahan: 2, akal: 2, nyali: 2, bakat: 2 };
  let bonus = 3 + (rng() < 0.5 ? 1 : 0);
  if (best) {
    attrs[best] += 2;
    bonus -= 2;
  }
  while (bonus > 0) {
    const a = pick(ATTRS, rng);
    if (attrs[a] < 4) {
      attrs[a] += 1;
      bonus--;
    }
  }
  return attrs;
}

const meet = (who: CastMember, rng: () => number): Character =>
  newCharacter(who.id, who.name, { sprite: who.id, trait: pick(TRAIT_IDS, rng), attrs: randomAttrs(rng, who.best) });

/** Someone outside the cast: a name and id nobody has, and a face that may be seen before. */
function stranger(rng: () => number, roster: Character[]): Character {
  const sprite = pick(CREW_SPRITES, rng);
  const pool = namesForSprite(sprite);
  const free = pool.filter((n) => !roster.some((c) => c.name === n));
  const name = free.length ? pick(free, rng) : `${pick(pool, rng)} ${roster.length + 1}`;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  let id = slug;
  for (let n = 2; roster.some((c) => c.id === id); n++) id = `${slug}_${n}`;
  return newCharacter(id, name, { sprite, trait: pick(TRAIT_IDS, rng), attrs: randomAttrs(rng) });
}

/** Three of the cast to start with. Uses a fresh random seed when none is supplied. */
export function starterRoster(seed = Math.floor(Math.random() * 2 ** 31)): Character[] {
  const rng = makeRng(seed);
  const cast = [...CAST];
  return Array.from({ length: 3 }, () => meet(cast.splice(Math.floor(rng() * cast.length), 1)[0], rng));
}

/**
 * The recruit for a run node, the same for the same seed: one of the cast who is not in `roster`
 * (by id, name or face) nor `gone` for good, or a stranger when nobody is left.
 */
export function generateRecruit(roster: Character[], seed: number, gone: readonly string[] = []): Character {
  const rng = makeRng(seed);
  const free = CAST.filter((who) => !gone.includes(who.id)
    && !roster.some((c) => c.id === who.id || c.name === who.name || c.sprite === who.id));
  return free.length ? meet(pick(free, rng), rng) : stranger(rng, roster);
}
