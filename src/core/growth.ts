import { balance } from '../data/balance';
import { CLASSES, SKILLS } from '../data/classes';
import { effectiveStats } from './character';
import type { Attr, Character, StatOptions } from './character';
import { masteryPool } from './classes';
import { classRank, levelOf } from './progress';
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
export function hash(text: string): number {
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

export const STAT_LABEL: Record<StatKey, string> = { hp: 'HP', str: 'Str', mag: 'Mag', dex: 'Dex', spd: 'Spd', lck: 'Lck', def: 'Def', res: 'Res' };

/** What the level up screen and the growth note compare. */
export type Snapshot = { level: number; classId: string; rank: number; stats: Record<StatKey, number>; mastery: string[] };

export function snapshotOf(ch: Character, opts: StatOptions = {}): Snapshot {
  const s = effectiveStats(ch, opts);
  const stats = Object.fromEntries(STAT_KEYS.map((key) => [key, key === 'hp' ? s.maxHp : s[key]])) as Record<StatKey, number>;
  return { level: levelOf(ch), classId: ch.classId, rank: classRank(ch), stats, mastery: masteryPool(ch) };
}

/** "Jasper: Lv 4 → 5, Str 6 → 7. Butcher Rank 5: learned Iron Gut.", or null when nothing is worth telling. */
export function growthNote(name: string, before: Snapshot, after: Snapshot): string | null {
  const rose = [
    ...(after.level !== before.level ? [`Lv ${before.level} → ${after.level}`] : []),
    ...STAT_KEYS.filter((key) => after.stats[key] !== before.stats[key]).map((key) => `${STAT_LABEL[key]} ${before.stats[key]} → ${after.stats[key]}`),
  ];
  const learned = after.mastery.filter((id) => !before.mastery.includes(id)).map((id) => SKILLS[id].name);
  const cls = after.classId.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
  const parts = [
    ...(rose.length ? [rose.join(', ')] : []),
    ...(after.rank !== before.rank || learned.length ? [`${cls} Rank ${after.rank}${learned.length ? `: learned ${learned.join(', ')}` : ''}`] : []),
  ];
  return parts.length ? `${name}: ${parts.join('. ')}.` : null;
}
