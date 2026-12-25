import { describe, expect, test } from 'vitest';
import { newCharacter } from '../core/character';
import type { Character } from '../core/character';
import { CAST, CREW_SPRITES, generateRecruit, introOf, starterRoster } from './recruits';

const total = (c: Character) => Object.values(c.attrs).reduce((n, v) => n + v, 0);
const castOf = (c: Character) => CAST.find((x) => x.id === c.id);

/** Recruits until every one of the cast has joined. */
const everyone = () => {
  const crew: Character[] = [];
  for (let i = 0; i < CAST.length; i++) crew.push(generateRecruit(crew, 100 + i));
  return crew;
};

describe('the fixed cast', () => {
  test('has one person per face, each with a name, an intro and a signature', () => {
    expect(CAST.map((c) => c.id).sort()).toEqual([...CREW_SPRITES].sort());
    expect(new Set(CAST.map((c) => c.name)).size).toBe(CAST.length);
    for (const c of CAST) expect(c.intro.length, c.id).toBeGreaterThan(20);
  });

  test('a face always has its own name and starts strongest where it should', () => {
    for (let seed = 0; seed < 60; seed++) for (const c of starterRoster(seed)) {
      const who = castOf(c)!;
      expect([c.name, c.sprite]).toEqual([who.name, who.id]);
      expect(c.attrs[who.best]).toBe(4);
    }
  });

  test('starts with as many attribute points as before, 15 or 16, none above 4', () => {
    const totals = new Set<number>();
    for (let seed = 0; seed < 60; seed++) for (const c of starterRoster(seed)) {
      totals.add(total(c));
      expect(Math.max(...Object.values(c.attrs))).toBe(4);
      expect(Math.min(...Object.values(c.attrs))).toBeGreaterThanOrEqual(2);
    }
    expect([...totals].sort()).toEqual([15, 16]);
  });

  test('the same person does not always have the same trait', () => {
    const traits = new Set(Array.from({ length: 200 }, (_, seed) => starterRoster(seed)).flat().filter((c) => c.id === 'bob').map((c) => c.trait));
    expect(traits.size).toBeGreaterThan(3);
  });
});

describe('who can still be met', () => {
  test('nobody is in the crew twice, and all of the cast can join', () => {
    expect(everyone().map((c) => c.id).sort()).toEqual(CAST.map((c) => c.id).sort());
  });

  test('those gone for good are not met again', () => {
    const gone = CAST.slice(1).map((c) => c.id);
    for (let seed = 0; seed < 20; seed++) expect(generateRecruit([], seed, gone).id).toBe(CAST[0].id);
  });

  test('an older save keeps its crew, and nobody new shares a face or a name with them', () => {
    const old = [newCharacter('gideon', 'Gideon', { sprite: 'tom' }), newCharacter('sally', 'Sally', { sprite: 'pippa' })];
    for (let seed = 0; seed < 80; seed++) expect(['tom', 'pippa', 'sally']).not.toContain(generateRecruit(old, seed).id);
    expect(old.map(introOf)).toEqual([undefined, undefined]);
  });

  test('once the cast is used up, strangers with other names come', () => {
    const crew = everyone();
    for (let i = 0; i < 5; i++) {
      const next = generateRecruit(crew, 900 + i);
      expect(crew.map((c) => c.id)).not.toContain(next.id);
      expect(crew.map((c) => c.name)).not.toContain(next.name);
      expect(CAST.map((c) => c.name)).not.toContain(next.name);
      expect(introOf(next)).toBeUndefined();
      crew.push(next);
    }
  });
});
