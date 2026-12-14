import { balance } from '../data/balance';
import { CLASSES } from '../data/classes';
import type { Attr, Character } from './character';
import { makeRng } from './rng';
import { STAT_KEYS } from './types';
import type { StatKey } from './types';
import { universalGrowth } from './universal';

/** A saved total; anything that is not a positive number counts as none. */
export const total = (n: unknown): number => (typeof n === 'number' && n > 0 && Number.isFinite(n) ? n : 0);

/** What a character has grown this run; read it through this, a saved value may be broken. */
export function gainsOf(ch: Character): Partial<Record<StatKey, number>> {
  const saved = typeof ch.gains === 'object' && ch.gains ? ch.gains : {};
  return Object.fromEntries(STAT_KEYS.map((key) => [key, total(saved[key])]));
}

/** The attribute behind each stat; HP and Def both come from Body. */
const GROWS_FROM: Record<StatKey, Attr> = {
  hp: 'tubuh', str: 'tenaga', mag: 'akal', dex: 'akal', spd: 'kelincahan', lck: 'bakat', def: 'tubuh', res: 'nyali',
};

/** Percent chance that the stat rises at a level up; for HP, the chance of a second point. */
export function growthChance(ch: Character, key: StatKey): number {
  const g = balance.growth;
  const attr = ch.attrs[GROWS_FROM[key]];
  const own = key === 'hp' ? g.hpPerAttr * attr
    : key === 'def' || key === 'res' ? g.guardBase + g.guardPerAttr * attr
    : g.base + g.perAttr * attr;
  return Math.min(100, Math.max(0, own + (CLASSES[ch.classId].growth?.[key] ?? 0) + universalGrowth(ch, key)));
}

/** FNV-1a, so the rolls of one level are the same after a reload. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/** Rolls the rises of one level into `gains`. Returns what rose; HP is listed once even when it rose by 2. */
export function levelUp(ch: Character, level: number): StatKey[] {
  const rng = makeRng(hash(`${ch.growthSeed ?? 0}:${ch.id}:${level}`));
  const passes = (key: StatKey) => rng() * 100 < growthChance(ch, key);
  const hp = passes('hp') ? 2 : 1;
  const rest = STAT_KEYS.filter((key) => key !== 'hp');
  const up = rest.filter(passes);
  // a level is never empty: the likeliest stat rises, the first one on a tie
  if (!up.length) up.push(rest.reduce((a, b) => (growthChance(ch, b) > growthChance(ch, a) ? b : a)));
  const gains = gainsOf(ch);
  gains.hp = (gains.hp ?? 0) + hp;
  for (const key of up) gains[key] = (gains[key] ?? 0) + 1;
  ch.gains = gains;
  return ['hp', ...up];
}
