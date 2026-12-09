import { newCharacter } from '../core/character';
import type { Attr, Character } from '../core/character';

type Template = { id: string; name: string; trait: string; attrs: Partial<Record<Attr, number>> };
const make = (t: Template): Character =>
  newCharacter(t.id, t.name, { trait: t.trait, attrs: { tubuh: 2, tenaga: 2, kelincahan: 2, akal: 2, nyali: 2, bakat: 2, ...t.attrs } });

const STARTERS: Template[] = [
  { id: 'sari', name: 'Sari', trait: 'afraid of water', attrs: { akal: 4 } },
  { id: 'bimo', name: 'Bimo', trait: 'glutton', attrs: { tubuh: 4, tenaga: 3 } },
  { id: 'dewi', name: 'Dewi', trait: 'careless', attrs: { kelincahan: 4 } },
];

/** People who may join during a run, in the order they appear. */
export const RECRUITS: Template[] = [
  { id: 'joko', name: 'Joko', trait: 'lazy', attrs: { tenaga: 4 } },
  { id: 'rina', name: 'Rina', trait: 'brave', attrs: { nyali: 4 } },
  { id: 'tono', name: 'Tono', trait: 'easily bored', attrs: { bakat: 4 } },
  { id: 'mira', name: 'Mira', trait: 'meticulous', attrs: { akal: 3, tubuh: 3 } },
];

export const starterRoster = (): Character[] => STARTERS.map(make);
export const makeRecruit = (id: string): Character => make(RECRUITS.find((r) => r.id === id)!);
