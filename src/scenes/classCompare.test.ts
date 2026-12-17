import { describe, expect, it } from 'vitest';
import { newCharacter } from '../core/character';
import { CLASSES } from '../data/classes';
import { effectiveTags, groupedClasses, growthList, highlightSkills, statDiff, stepClassId } from './classCompare';

describe('groupedClasses', () => {
  it('puts current class first in open, hides foreign innate classes, and lists locked classes after', () => {
    const ch = newCharacter('sally', 'Sally');
    ch.discovered.push('fisherman');
    const res = groupedClasses(ch);
    expect(res.open[0].id).toBe('civilian');
    expect(res.open.some((c) => c.id === 'fisherman')).toBe(true);
    expect(res.locked.some((c) => c.id === 'butcher')).toBe(true);
    expect(res.orderedIds).toEqual([...res.open, ...res.locked].map((c) => c.id));
    expect(res.orderedIds.some((id) => id === 'android' || id === 'mechanic')).toBe(false);
  });

  it('places non-civilian current class first in open', () => {
    const ch = newCharacter('sally', 'Sally');
    ch.discovered.push('fisherman');
    ch.classId = 'fisherman';
    const res = groupedClasses(ch);
    expect(res.open[0].id).toBe('fisherman');
    expect(res.open[1].id).toBe('civilian');
  });
});

describe('statDiff', () => {
  it('computes positive and negative stat deltas vs base class in stat order', () => {
    const diff = statDiff(CLASSES.fisherman, CLASSES.civilian);
    expect(diff).toEqual([
      { key: 'dex', label: 'Dex', delta: 2 },
      { key: 'lck', label: 'Luck', delta: -1 },
    ]);
    expect(statDiff(CLASSES.civilian, CLASSES.civilian)).toEqual([]);
  });
});

describe('growthList', () => {
  it('returns non-zero growth percentages in display order', () => {
    expect(growthList(CLASSES.fisherman)).toEqual([
      { key: 'str', label: 'Str', pct: 10 },
      { key: 'dex', label: 'Dex', pct: 20 },
    ]);
  });
});

describe('effectiveTags', () => {
  it('maps combat weakness tags to Effective vs labels', () => {
    expect(effectiveTags(CLASSES.fisherman)).toEqual([
      'Effective vs Beast, +3',
      'Effective vs Infantry, +3',
    ]);
  });
});

describe('highlightSkills', () => {
  it('returns start active skills plus ultimate active skill', () => {
    const list = highlightSkills(CLASSES.fisherman);
    expect(list.map((s) => s.id)).toEqual(['hook', 'big_catch']);
  });
});

describe('stepClassId', () => {
  it('wraps forward and backward cleanly', () => {
    const ids = ['civilian', 'fisherman', 'butcher'];
    expect(stepClassId(ids, 'civilian', 1)).toBe('fisherman');
    expect(stepClassId(ids, 'butcher', 1)).toBe('civilian');
    expect(stepClassId(ids, 'civilian', -1)).toBe('butcher');
    expect(stepClassId([], 'civilian', 1)).toBe('civilian');
  });
});
