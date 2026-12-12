/** Injuries last until healed or until the run ends. What each one does is enforced in core/combat.ts and core/run.ts. */
export const INJURIES: Record<string, { name: string; desc: string }> = {
  arm: { name: 'Broken Arm', desc: 'Cannot use the basic Push, Pull or Throw.' },
  leg: { name: 'Bad Leg', desc: 'Can either move or act each turn, not both.' },
  head: { name: 'Concussion', desc: 'Starts every fight Dazed.' },
};
