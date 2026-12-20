// Ingredient icons and cooking bowls from assets/ingredients/ (drawn by art/ingredient_icons.py).
import type { Category } from '../data/cooking';

const FILES = import.meta.glob('../../assets/ingredients/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

/** Icon for an ingredient id, or undefined when no PNG exists for it. */
export const ingredientUrl = (id: string): string | undefined =>
  FILES[`../../assets/ingredients/${id}.png`];

/** Bowl for a category's soup strip; with no category, the empty bowl. */
export const bowlUrl = (category?: Category): string =>
  FILES[`../../assets/ingredients/bowl-${category ?? 'empty'}.png`];
