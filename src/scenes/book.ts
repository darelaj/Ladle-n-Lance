// Shared DOM pieces of the recipe book (see book.css). Every screen in the book uses these.
import type { Character } from '../core/character';
import { el } from './dom';
import type { Child } from './dom';
import { facePicture, picture } from './sheet';
import type { StoryPage } from '../data/story';

const FILES = import.meta.glob('../../assets/illustrations/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

/** Picture for a screen or an event, from assets/illustrations/<id>.png; undefined when there is none. */
export const illustrationUrl = (id: string): string | undefined =>
  FILES[`../../assets/illustrations/${id}.png`];

/** The picture of a story page; Nyxthar himself (art/draw_nyxthar.py) stands in for one that is not there yet. */
export const storyPicture = (page: StoryPage): HTMLElement =>
  picture(illustrationUrl(page.art) ?? illustrationUrl('nyxthar')!, 'event-pic', page.title);

/** The cover with two pages. `cls` goes on the cover; `bookmarks` are side tabs on its right edge. */
export function bookPages(left: Child[], right: Child[], opts: { cls?: string; bookmarks?: HTMLElement[] } = {}): HTMLElement {
  return el('div', { class: `book-cover ${opts.cls ?? ''}`.trim() },
    el('div', { class: 'book-page book-page-l' }, ...left),
    el('div', { class: 'book-page book-page-r' }, ...right),
    opts.bookmarks ? el('div', { class: 'book-marks' }, ...opts.bookmarks) : null);
}

/** One page as wide as the whole book. */
export function bookWide(children: Child[], cls = ''): HTMLElement {
  return el('div', { class: `book-cover book-wide ${cls}`.trim() },
    el('div', { class: 'book-page book-page-wide' }, ...children));
}

/** The red main action of a screen: a rubber stamp. */
export function stamp(label: string, onClick: () => void, opts: { disabled?: boolean; title?: string } = {}): HTMLElement {
  return el('button', { class: 'stamp', disabled: opts.disabled, title: opts.title, onClick }, label);
}

/** A row of portraits with names, for a screen that switches person. */
export function crewStrip(roster: Character[], selected: string, pick: (id: string) => void): HTMLElement {
  return el('div', { class: 'book-crew' },
    ...roster.map((c) => el('button', { class: `book-crew-pick${c.id === selected ? ' on' : ''}`, onClick: () => pick(c.id) },
      facePicture(c, 'book-crew-face', c.name),
      el('span', {}, c.name))));
}
