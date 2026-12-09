import type { Pos } from './grid';

export type Side = 'party' | 'enemy';
export type Unit = {
  id: string;
  side: Side;
  pos: Pos;
  hp: number;
  maxHp: number;
  moved: boolean;
  acted: boolean;
  wet?: boolean;
  /** Knocked down (slid off a slick tile): skips its next turn; some skills hit it harder. */
  prone?: boolean;
  /** Skill ids this unit may use, on top of the base actions. */
  skills?: string[];
};

/** Things that happened in combat, for class discovery and skill-use counts. */
export type CombatEvent = { unitId: string; event: string; skillId?: string };
export type Intent = { unitId: string; action: string; target: Pos };
export type Result = { ok: true } | { ok: false; error: string };

export const OK: Result = { ok: true };
export const fail = (error: string): Result => ({ ok: false, error });
