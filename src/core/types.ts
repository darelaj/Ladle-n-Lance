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
};
export type Intent = { unitId: string; action: string; target: Pos };
export type Result = { ok: true } | { ok: false; error: string };

export const OK: Result = { ok: true };
export const fail = (error: string): Result => ({ ok: false, error });
