import type { Character } from '../core/character';
import { unlockProgress } from '../core/classes';
import type { ClassDef, SkillDef } from '../core/classes';
import { CLASSES } from '../data/classes';

const STAT_ORDER: readonly [string, string][] = [
  ['hp', 'HP'],
  ['str', 'Str'],
  ['mag', 'Mag'],
  ['dex', 'Dex'],
  ['spd', 'Speed'],
  ['def', 'Def'],
  ['res', 'Res'],
  ['lck', 'Luck'],
];

const EFFECTIVE_TARGET: Record<string, string> = {
  reach: 'Beast',
  control: 'Infantry',
  heavy: 'Armored',
  melee: 'Ranged',
};

/** Groups visible classes into Open (current class first) and Locked, plus their keyboard navigation order. */
export function groupedClasses(ch: Character): { open: ClassDef[]; locked: ClassDef[]; orderedIds: string[] } {
  const visible = Object.values(CLASSES).filter(
    (c) => !c.innateFor || ch.discovered.includes(c.id) || c.innateFor.includes(ch.sprite ?? ch.id),
  );
  const open: ClassDef[] = [];
  const locked: ClassDef[] = [];
  for (const cls of visible) {
    if (cls.id === ch.classId || unlockProgress(ch, cls.id).unlocked) open.push(cls);
    else locked.push(cls);
  }
  open.sort((a, b) => (a.id === ch.classId ? -1 : b.id === ch.classId ? 1 : 0));
  return { open, locked, orderedIds: [...open, ...locked].map((c) => c.id) };
}

/** Computes non-zero stat bonus differences of `target` compared with `base`. */
export function statDiff(target: ClassDef, base: ClassDef): { key: string; label: string; delta: number }[] {
  const t = (target.stats ?? {}) as Record<string, number | undefined>;
  const b = (base.stats ?? {}) as Record<string, number | undefined>;
  const out: { key: string; label: string; delta: number }[] = [];
  for (const [key, label] of STAT_ORDER) {
    const delta = (t[key] ?? 0) - (b[key] ?? 0);
    if (delta !== 0) out.push({ key, label, delta });
  }
  return out;
}

/** Lists non-zero level-up growth percentages for a class in display order. */
export function growthList(cls: ClassDef): { key: string; label: string; pct: number }[] {
  const g = (cls.growth ?? {}) as Record<string, number | undefined>;
  const out: { key: string; label: string; pct: number }[] = [];
  for (const [key, label] of STAT_ORDER) {
    const pct = g[key] ?? 0;
    if (pct !== 0) out.push({ key, label, pct });
  }
  return out;
}

/** Maps a class's combat tags into `Effective vs <EnemyType>, +3` badges. */
export function effectiveTags(cls: ClassDef): string[] {
  return cls.tags
    .map((t) => EFFECTIVE_TARGET[t])
    .filter((target): target is string => !!target)
    .map((target) => `Effective vs ${target}, +3`);
}

/** Picks the start active skills and ultimate active skill for the class comparison summary. */
export function highlightSkills(cls: ClassDef): SkillDef[] {
  const active = cls.skills.filter((s) => s.effect.kind !== 'passive');
  const ult = active.find((s) => s.ultimate);
  return [...active.filter((s) => s.start), ...(ult ? [ult] : [])];
}

/** Steps through `ids` with wrap-around for ArrowUp / ArrowDown navigation. */
export function stepClassId(ids: readonly string[], current: string, delta: number): string {
  if (!ids.length) return current;
  const idx = ids.indexOf(current);
  if (idx < 0) return ids[0];
  return ids[(idx + (delta % ids.length) + ids.length) % ids.length];
}
