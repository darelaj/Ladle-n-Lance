import { describe, expect, it } from 'vitest';
import { INGREDIENTS } from '../data/cooking';
import { bowlUrl, ingredientUrl } from './ingredients';

describe('ingredient art', () => {
  it('has an icon for every ingredient', () => {
    for (const id of Object.keys(INGREDIENTS)) expect(ingredientUrl(id), id).toBeTruthy();
    expect(ingredientUrl('nope')).toBeUndefined();
  });

  it('has a bowl for every category and an empty one', () => {
    const urls = [undefined, ...new Set(Object.values(INGREDIENTS).map((i) => i.category))].map((c) => bowlUrl(c));
    expect(urls.every(Boolean)).toBe(true);
    expect(new Set(urls).size).toBe(urls.length);
  });
});
