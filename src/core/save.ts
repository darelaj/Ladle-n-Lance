import { CLASSES, SKILLS } from '../data/classes';
import { GEAR } from '../data/gear';
import { UNIVERSAL } from '../data/universal';
import { newMeta, SAVE_VERSION } from './meta';
import type { Meta } from './meta';

export const SAVE_KEY = 'ladle-n-lance-save';
type Store = Pick<Storage, 'getItem' | 'setItem'>;

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isCount = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0;
const strings = (x: unknown, ok: (s: string) => boolean): boolean => Array.isArray(x) && x.every((s) => typeof s === 'string' && ok(s));
const numbers = (x: unknown, ok: (k: string) => boolean): boolean =>
  isObj(x) && Object.entries(x).every(([k, v]) => ok(k) && isCount(v));

function validCharacter(c: unknown): boolean {
  if (!isObj(c)) return false;
  const cls = typeof c.classId === 'string' ? CLASSES[c.classId] : undefined;
  if (typeof c.id !== 'string' || !c.id || typeof c.name !== 'string' || typeof c.trait !== 'string' || !cls) return false;
  if (!isObj(c.attrs) || !['tubuh', 'tenaga', 'kelincahan', 'akal', 'nyali', 'bakat'].every((a) => isCount((c.attrs as Record<string, unknown>)[a]))) return false;
  if (!isObj(c.universal) || !Object.entries(c.universal).every(([k, v]) => UNIVERSAL[k] && isCount(v) && v <= UNIVERSAL[k].maxLevel)) return false;
  if (!isObj(c.gear) || !Object.entries(c.gear).every(([slot, id]) => typeof id === 'string' && GEAR[id]?.slot === slot)) return false;
  const known = (id: string) => !!CLASSES[id];
  return (
    isCount(c.universalPoints) && isCount(c.classPoints) &&
    strings(c.discovered, known) && strings(c.mastered, known) &&
    strings(c.learned, (id) => cls.skills.some((s) => s.id === id)) &&
    numbers(c.events, () => true) && numbers(c.skillUses, (k) => !!SKILLS[k]) && numbers(c.classWins, known) &&
    (c.inherited === null || (typeof c.inherited === 'string' && !!SKILLS[c.inherited]))
  );
}

function validMeta(m: unknown): m is Meta {
  if (!isObj(m) || m.version !== SAVE_VERSION || !isCount(m.runs)) return false;
  if (!Array.isArray(m.roster) || m.roster.length === 0 || !m.roster.every(validCharacter)) return false;
  const ids = (m.roster as { id: string }[]).map((c) => c.id);
  if (new Set(ids).size !== ids.length) return false;
  if (m.permanent === null) return true;
  const p = m.permanent;
  return isObj(p) && typeof p.charId === 'string' && typeof p.classId === 'string' &&
    (m.roster as { id: string; mastered: string[] }[]).some((c) => c.id === p.charId && c.mastered.includes(p.classId as string));
}

// Characters were renamed after the first release; older saves still use these ids.
const RENAMED: Record<string, string> = { sari: 'sally', bimo: 'bob', dewi: 'daisy', joko: 'jack', rina: 'rita', tono: 'tom', mira: 'mia' };
// Traits are stored in the save too, so the first release's Indonesian ones need translating.
const OLD_TRAITS: Record<string, string> = {
  'takut air': 'afraid of water', rakus: 'glutton', ceroboh: 'careless', pemalas: 'lazy',
  pemberani: 'brave', 'cepat bosan': 'easily bored', teliti: 'meticulous',
};

/** Translates old traits, and moves old characters to their new id and name unless the save already has the new one. */
function renameOld(data: unknown): void {
  if (!isObj(data) || !Array.isArray(data.roster)) return;
  const roster = data.roster.filter(isObj);
  for (const c of roster) {
    const trait = String(c.trait);
    if (Object.hasOwn(OLD_TRAITS, trait)) c.trait = OLD_TRAITS[trait];
    const id = String(c.id);
    const next = Object.hasOwn(RENAMED, id) ? RENAMED[id] : undefined;
    if (!next || roster.some((o) => o.id === next)) continue;
    if (isObj(data.permanent) && data.permanent.charId === id) data.permanent.charId = next;
    c.id = next;
    c.name = next[0].toUpperCase() + next.slice(1);
  }
}

export const serialize = (meta: Meta): string => JSON.stringify(meta);

/** Anything missing, broken, from another version or not making sense gives a fresh game. */
export function load(raw: string | null): Meta {
  if (!raw) return newMeta();
  try {
    const data: unknown = JSON.parse(raw);
    renameOld(data);
    return validMeta(data) ? data : newMeta();
  } catch {
    return newMeta();
  }
}

const browserStore = (): Store | undefined => (typeof localStorage === 'undefined' ? undefined : localStorage);

export function writeSave(meta: Meta, store: Store | undefined = browserStore()): boolean {
  try {
    store?.setItem(SAVE_KEY, serialize(meta));
    return !!store;
  } catch {
    return false;
  }
}

export function readSave(store: Store | undefined = browserStore()): Meta {
  try {
    return load(store?.getItem(SAVE_KEY) ?? null);
  } catch {
    return newMeta();
  }
}
