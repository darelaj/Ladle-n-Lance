import { describe, expect, it } from 'vitest';
import { EVENTS } from '../data/events';
import { ENDINGS, INTRO } from '../data/story';
import css from './book.css?raw';

const token = (name: string) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`))![1];

// WCAG contrast ratio between two #rrggbb colours
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// Every selector in the sheet: comments and @keyframes dropped, @media unwrapped, lists split on commas.
function selectors(src: string): string[] {
  const clean = src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
    .replace(/@media[^{]*\{/g, '');
  return [...clean.matchAll(/([^{}]+)\{[^{}]*\}/g)]
    .flatMap((m) => m[1].split(','))
    .map((s) => s.trim())
    .filter(Boolean);
}

describe('book.css', () => {
  it('is loaded from the file, not empty', () => {
    expect(css.length).toBeGreaterThan(100);
    expect(selectors(css).length).toBeGreaterThan(10);
  });

  it.each([
    ['ink', 'page'],
    ['ink-soft', 'page'],
    ['red', 'page'],
    ['green', 'page'],
    ['gold-ink', 'page'],
    ['tab-ink', 'tab'],
  ])('%s is readable on %s', (text, back) => {
    expect(contrast(token(text), token(back))).toBeGreaterThanOrEqual(4.5);
  });

  it('only styles what is inside .paper, so combat keeps its look', () => {
    const outside = selectors(css).filter((s) => !s.startsWith('.paper') && !s.startsWith('body:has(#ui > .paper)'));
    expect(outside).toEqual([]);
  });
});

describe('illustrations', () => {
  const files = Object.keys(import.meta.glob('../../assets/illustrations/*.png'));
  it.each(['cauldra', 'cauldra_tent', 'cauldra_garden', 'cauldra_pantry', 'cauldra_stove', 'shop', 'desk', ...EVENTS.map((e) => e.id), INTRO.art, ...Object.values(ENDINGS).map((e) => e.art)])('%s has a picture', (id) => {
    expect(files).toContain(`../../assets/illustrations/${id}.png`);
  });

  it('the desk picture lies under the book', () => {
    expect(css).toContain('illustrations/desk.png');
  });
});
