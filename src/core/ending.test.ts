import { describe, expect, test } from 'vitest';
import { newMeta } from './meta';
import { endingOf } from './ending';
import type { Run } from './run';

const roster = newMeta(1).roster;
const [a, b] = roster;
const run = (status: ReturnType<Run['status']>, mode?: Run['mode'], fallen: string[] = []) =>
  ({ status: () => status, mode, fallen: new Set(fallen), roster }) as Parameters<typeof endingOf>[0];

describe('endingOf', () => {
  test('a run in progress has no ending', () => {
    expect(endingOf(run('ongoing', 'classic'))).toBeNull();
  });

  test('each way to end has its own page', () => {
    expect(endingOf(run('won', 'casual'))!.title).toBe('The Feast Is Served');
    expect(endingOf(run('lost', 'casual'))!.title).toBe('Eaten');
    expect(endingOf(run('extracted', 'casual'))!.title).toBe('Safely Home');
  });

  test('Classic names who is gone, whichever way the run ended', () => {
    for (const status of ['won', 'lost', 'extracted'] as const) {
      expect(endingOf(run(status, 'classic', [a.id, b.id]))!.lines.at(-1)).toBe(`Lost for good: ${a.name}, ${b.name}.`);
    }
    expect(endingOf(run('won', 'classic'))!.lines.join(' ')).not.toContain('Lost for good');
  });

  test('Casual and saves without a mode lose nobody', () => {
    for (const mode of ['casual', undefined] as const) {
      const text = endingOf(run('lost', mode, [a.id]))!.lines;
      expect(text).toEqual(['Nyxthar swallowed the crew whole.', 'It did not like the taste, and spat everyone back out.']);
    }
  });

  test('asking twice does not add the lines twice', () => {
    endingOf(run('lost', 'classic', [a.id]));
    expect(endingOf(run('lost', 'classic', [a.id]))!.lines).toHaveLength(3);
  });
});
