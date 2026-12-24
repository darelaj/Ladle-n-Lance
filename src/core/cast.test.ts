import { describe, expect, test } from 'vitest';
import { CAST, castFor } from '../data/cast';
import { FOE_DROP, THEME_DROP } from '../data/cooking';
import { ENCOUNTERS } from '../data/encounters';
import { ENEMIES } from '../data/enemies';
import type { ThemeId } from '../data/themes';
import { newMeta } from './meta';
import { restoreRun, startRun } from './run';
import type { Run } from './run';

describe('foes by place', () => {
  test('every swap leads from a real foe to a real foe, and bosses stay', () => {
    for (const swaps of Object.values(CAST)) for (const [from, to] of Object.entries(swaps)) {
      expect(ENEMIES[from]).toBeDefined();
      expect(ENEMIES[to]).toBeDefined();
      expect(from).not.toMatch(/^boss/);
      expect(to).not.toMatch(/^boss/);
    }
  });
  test('a swap happens once', () => {
    expect(castFor('docks', 'goblin')).toBe('thrower');
    expect(castFor('rooftops', 'goblin')).toBe('chili_lizard');
    expect(castFor('forest', 'thug')).toBe('boar');
    expect(castFor('forest', 'rat')).toBe('rat');
  });
  test('no machines in the woods, no goblins in town', () => {
    // the foundry's own fights and its boss are full of machines and only happen there
    const at = (t: ThemeId) => Object.values(ENCOUNTERS).filter((e) => !e.enemies.includes('scrap_drone') && !e.enemies.includes('boss4'))
      .flatMap((e) => [...e.enemies, ...(e.waves ?? []).flatMap((w) => w.enemies)]).map((f) => castFor(t, f));
    for (const t of ['forest', 'magical_forest', 'swamp'] as const) for (const f of ['dread_mech', 'dread_suit', 'thug']) expect(at(t)).not.toContain(f);
    for (const t of ['alley', 'rooftops', 'kitchen', 'docks'] as const) for (const f of ['goblin', 'orc', 'ogre', 'dread_mech']) expect(at(t)).not.toContain(f);
  });
  test('each monster adds an ingredient its place does not give, somewhere', () => {
    for (const m of ['crab', 'mushroom', 'chili_lizard', 'boar']) {
      expect(Object.entries(CAST).some(([t, s]) => Object.values(s).includes(m) && FOE_DROP[m] !== THEME_DROP[t])).toBe(true);
    }
  });
});

describe('foes by place in a run', () => {
  /** A run standing at a fight of its first area that plays `encounter` in `theme`. */
  const at = (theme: ThemeId, encounter: string): Run => {
    const run = startRun(newMeta(1).roster, 1);
    run.themes[0] = theme;
    run.index = run.nodes.findIndex((n) => n.kind === 'combat' && !n.elite);
    (run as unknown as { ways: number[] }).ways = [];
    run.nodes[run.index].encounter = encounter;
    return run;
  };
  test('a leader whose kind was swapped is still the goal, and is there', () => {
    const run = at('alley', 'mire_den');
    expect(run.startCombat().ok).toBe(true);
    expect(run.combat!.goal).toMatchObject({ kind: 'leader', id: 'brute1' });
    expect(run.combat!.units.some((u) => u.id === 'brute1' && u.side === 'enemy')).toBe(true);
  });
  test('reinforcements are swapped too', () => {
    const run = at('forest', 'boss3');
    expect(run.startCombat().ok).toBe(true);
    const c = run.combat!;
    c.units.filter((u) => u.side === 'party').forEach((u) => (u.hp = u.maxHp = 999));
    for (let i = 0; i < 5; i++) c.endPartyTurn();
    const came = c.units.map((u) => u.id).filter((id) => id.startsWith('t4'));
    expect(came).toContain('t4mushroom1');
    expect(came.some((id) => id.includes('thrower'))).toBe(false);
  });
  test('a saved run at a fight starts it with the foes of its place', () => {
    const run = at('swamp', 'cellar');
    const back = restoreRun(run.roster, JSON.parse(JSON.stringify(run.snapshot())));
    back.nodes[back.index].encounter = 'cellar';
    back.themes[0] = 'swamp';
    expect(back.foes().map((f) => f.type)).toEqual(['crab', 'crab', 'rat']);
    expect(back.startCombat().ok).toBe(true);
  });
});
