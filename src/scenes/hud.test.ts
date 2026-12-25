import { describe, expect, it } from 'vitest';
import { enemyTurnNumbers, fightGoal, foeChips, forecastChips, percentLabel, splitActions } from './hud';

describe('fightGoal', () => {
  it('names the goal of a fight, and a plain fight as Defeat all', () => {
    expect(fightGoal(undefined)).toBe('Defeat all');
    expect(fightGoal('leader')).toBe('Leader');
    expect(fightGoal('survive')).toBe('Survive');
    expect(fightGoal('escape')).toBe('Escape');
    expect(fightGoal('rescue')).toBe('Rescue');
  });
});

describe('foeChips', () => {
  it('shows what an enemy would do, and that it cannot reach', () => {
    expect(foeChips({ hit: 60, damage: 3, double: true, push: null })).toEqual(['Hit 60%', 'Dmg 3 ×2']);
    expect(foeChips({ hit: 80, damage: 2, double: false, push: { x: 1, y: 1 } })).toEqual(['Hit 80%', 'Dmg 2', 'Push']);
    expect(foeChips(null)).toEqual(['Out of reach']);
  });
});

const ok = { hit: 75, crit: null, damage: 4, double: false, effective: false, flank: false, guarded: false, bond: 0 };

describe('splitActions', () => {
  it('keeps usable actions in their order and moves the rest aside with the reason', () => {
    const why: Record<string, string | null> = { attack: null, push: 'nothing in range', pull: null, help: 'nobody is down' };
    const out = splitActions(['attack', 'push', 'pull', 'help'], (id) => why[id] ?? null);
    expect(out.usable).toEqual(['attack', 'pull']);
    expect(out.hidden).toEqual([
      { id: 'push', why: 'nothing in range' },
      { id: 'help', why: 'nobody is down' },
    ]);
  });

  it('hides nothing when every action can be used', () => {
    const out = splitActions(['attack', 'throw'], () => null);
    expect(out).toEqual({ usable: ['attack', 'throw'], hidden: [] });
  });
});

describe('forecastChips', () => {
  it('is empty when there are no odds and no push', () => {
    expect(forecastChips(null, false)).toEqual([]);
  });

  it('shows hit, damage and crit; damage doubles when it strikes twice', () => {
    expect(forecastChips({ ...ok, crit: 10 }, false)).toEqual(['Hit 75%', 'Crit 10%', 'Dmg 4']);
    expect(forecastChips({ ...ok, double: true }, false)).toEqual(['Hit 75%', 'Dmg 4 ×2']);
  });

  it('adds Effective, Flank and Guarded only when they apply', () => {
    expect(forecastChips({ ...ok, effective: true, flank: true, guarded: true }, false)).toEqual([
      'Hit 75%', 'Dmg 4', 'Effective', 'Flank', 'Guarded',
    ]);
  });

  it('says how much a friend beside the attacker adds', () => {
    expect(forecastChips({ ...ok, guarded: true, bond: 10 }, false)).toEqual(['Hit 75%', 'Dmg 4', 'Guarded', 'Bond +10']);
    expect(forecastChips(ok, false).some((c) => c.startsWith('Bond'))).toBe(false);
  });

  it('adds Push when the target would be pushed', () => {
    expect(forecastChips(ok, true)).toEqual(['Hit 75%', 'Dmg 4', 'Push']);
    expect(forecastChips(null, true)).toEqual(['Push']);
  });

  it('leaves out damage when the action deals none', () => {
    expect(forecastChips({ ...ok, damage: 0 }, false)).toEqual(['Hit 75%']);
  });
});

describe('percentLabel', () => {
  it('keeps certain outcomes certain and never rounds a chance to 0 or 100', () => {
    expect(percentLabel(0)).toBe(0);
    expect(percentLabel(100)).toBe(100);
    expect(percentLabel(0.4)).toBe(1);
    expect(percentLabel(99.6)).toBe(99);
  });
});

describe('enemyTurnNumbers', () => {
  it('assigns 1-based movement order to living enemies and returns empty map for none', () => {
    expect(enemyTurnNumbers([{ id: 'e1' }, { id: 'e3' }])).toEqual(new Map([['e1', 1], ['e3', 2]]));
    expect(enemyTurnNumbers([])).toEqual(new Map());
  });
});
