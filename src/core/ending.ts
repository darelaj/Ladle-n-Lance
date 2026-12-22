import { EATEN_CASUAL, EATEN_CLASSIC, ENDINGS } from '../data/story';
import type { StoryPage } from '../data/story';
import type { Run } from './run';

/** The last page of a run that is over; null while it goes on. Who is named as lost follows `bury` in meta.ts. */
export function endingOf(run: Pick<Run, 'status' | 'mode' | 'fallen' | 'roster'>): StoryPage | null {
  const status = run.status();
  if (status === 'ongoing') return null;
  const classic = run.mode === 'classic';
  const page = ENDINGS[status === 'won' ? 'feast' : status === 'lost' ? 'eaten' : 'home'];
  const lines = [...page.lines];
  if (status === 'lost') lines.push(classic ? EATEN_CLASSIC : EATEN_CASUAL);
  const gone = classic ? run.roster.filter((c) => run.fallen.has(c.id)).map((c) => c.name) : [];
  if (gone.length) lines.push(`Lost for good: ${gone.join(', ')}.`);
  return { ...page, lines };
}
