import { startRun } from '../core/run';
import type { Run } from '../core/run';
import { starterRoster } from '../data/recruits';

/** The roster and run in progress, shared by the scenes. (Saving comes in Task 9.) */
export const session: { roster: ReturnType<typeof starterRoster>; run: Run } = (() => {
  const roster = starterRoster();
  return { roster, run: startRun(roster) };
})();

export function newRun() {
  session.run = startRun(session.roster);
}
