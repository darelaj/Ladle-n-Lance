import { describe, expect, it } from 'vitest';
import type { Pos, TileKind } from '../core/grid';
import type { Prop } from '../core/objects';
import type { Fx } from '../core/types';
import { attackFxForAction, classifySlide, prefersReducedMotion, slideSteps, thrownPropKind, voidEdgeTile, wallBumpDir } from './fxPlan';

describe('prefersReducedMotion', () => {
  it('returns true when matchMedia matches reduce', () => {
    expect(prefersReducedMotion({ matchMedia: () => ({ matches: true }) })).toBe(true);
  });

  it('returns false when matchMedia does not match or is missing', () => {
    expect(prefersReducedMotion({ matchMedia: () => ({ matches: false }) })).toBe(false);
    expect(prefersReducedMotion({})).toBe(false);
    expect(prefersReducedMotion(undefined)).toBe(false);
  });
});

describe('slideSteps', () => {
  it('returns empty for same tile', () => {
    expect(slideSteps({ x: 2, y: 3 }, { x: 2, y: 3 })).toEqual([]);
  });

  it('steps orthogonally for 1-tile and multi-tile straight slides', () => {
    expect(slideSteps({ x: 2, y: 3 }, { x: 3, y: 3 })).toEqual([{ x: 3, y: 3 }]);
    expect(slideSteps({ x: 2, y: 3 }, { x: 2, y: 0 })).toEqual([
      { x: 2, y: 2 },
      { x: 2, y: 1 },
      { x: 2, y: 0 },
    ]);
  });

  it('steps along the larger delta axis first for L-shaped pulls', () => {
    expect(slideSteps({ x: 1, y: 1 }, { x: 3, y: 2 })).toEqual([
      { x: 2, y: 1 },
      { x: 3, y: 1 },
      { x: 3, y: 2 },
    ]);
  });
});

describe('classifySlide', () => {
  const flat = () => 1;
  const floor = (): TileKind => 'floor';

  it('detects plain slide with no slam, void, or water', () => {
    const list: Fx[] = [{ type: 'slide', id: 'thug1', from: { x: 2, y: 2 }, to: { x: 4, y: 2 } }];
    expect(classifySlide(list, 0, flat, floor)).toEqual({
      steps: [{ x: 3, y: 2 }, { x: 4, y: 2 }],
      stepDrops: [0, 0],
      wallSlam: false,
      voidFall: false,
      waterPlunge: false,
    });
  });

  it('records height drops per step', () => {
    const list: Fx[] = [{ type: 'slide', id: 'thug1', from: { x: 1, y: 1 }, to: { x: 3, y: 1 } }];
    const heights: Record<string, number> = { '1,1': 3, '2,1': 1, '3,1': 1 };
    const plan = classifySlide(list, 0, (p) => heights[`${p.x},${p.y}`] ?? 0, floor);
    expect(plan.stepDrops).toEqual([2, 0]);
  });

  it('detects wall slam, void fall, and water plunge from following fx and tile kind', () => {
    const slamList: Fx[] = [
      { type: 'slide', id: 'thug1', from: { x: 2, y: 2 }, to: { x: 3, y: 2 } },
      { type: 'hit', id: 'thug1', pos: { x: 3, y: 2 }, amount: 2 },
      { type: 'note', id: 'thug1', pos: { x: 3, y: 2 }, text: 'Slam!' },
    ];
    expect(classifySlide(slamList, 0, flat, floor).wallSlam).toBe(true);

    const voidList: Fx[] = [
      { type: 'slide', id: 'thug1', from: { x: 2, y: 2 }, to: { x: 4, y: 2 } },
      { type: 'note', id: 'thug1', pos: { x: 4, y: 2 }, text: 'Void!' },
    ];
    expect(classifySlide(voidList, 0, flat, floor).voidFall).toBe(true);

    const waterList: Fx[] = [
      { type: 'slide', id: 'thug1', from: { x: 2, y: 2 }, to: { x: 3, y: 2 } },
      { type: 'splash', pos: { x: 3, y: 2 } },
    ];
    expect(classifySlide(waterList, 0, flat, floor).waterPlunge).toBe(true);
    expect(classifySlide([waterList[0]], 0, flat, () => 'water').waterPlunge).toBe(true);
  });

  it('stops scanning follow-up fx at the next move, slide, or shot', () => {
    const list: Fx[] = [
      { type: 'slide', id: 'thug1', from: { x: 2, y: 2 }, to: { x: 3, y: 2 } },
      { type: 'slide', id: 'thug1', from: { x: 3, y: 2 }, to: { x: 4, y: 2 } },
      { type: 'note', id: 'thug1', pos: { x: 4, y: 2 }, text: 'Slam!' },
    ];
    expect(classifySlide(list, 0, flat, floor).wallSlam).toBe(false);
    expect(classifySlide(list, 1, flat, floor).wallSlam).toBe(true);
  });
});

describe('wallBumpDir', () => {
  const inBounds = (p: Pos) => p.x >= 0 && p.x < 5 && p.y >= 0 && p.y < 5;

  it('uses slide direction when from differs from pos', () => {
    expect(wallBumpDir({ x: 3, y: 2 }, () => 'floor', inBounds, { x: 1, y: 2 })).toEqual({ x: 1, y: 0 });
  });

  it('finds adjacent wall tile when from is omitted or equal to pos', () => {
    const kind = (p: Pos): TileKind => (p.x === 2 && p.y === 1 ? 'wall' : 'floor');
    expect(wallBumpDir({ x: 2, y: 2 }, kind, inBounds)).toEqual({ x: 0, y: -1 });
    expect(wallBumpDir({ x: 2, y: 2 }, () => 'floor', inBounds)).toBeNull();
  });
});

describe('voidEdgeTile', () => {
  const inBounds = (p: Pos) => p.x >= 0 && p.x < 4 && p.y >= 0 && p.y < 4;
  const isVoid = (p: Pos) => p.x === 1 && p.y === 1;

  it('continues push direction into void or off-map', () => {
    expect(voidEdgeTile({ x: 3, y: 2 }, inBounds, isVoid, { x: 2, y: 2 })).toEqual({ x: 4, y: 2 });
    expect(voidEdgeTile({ x: 0, y: 0 }, inBounds, isVoid, { x: 0, y: 1 })).toEqual({ x: 0, y: -1 });
    expect(voidEdgeTile({ x: 1, y: 2 }, inBounds, isVoid, { x: 1, y: 3 })).toEqual({ x: 1, y: 1 });
  });

  it('finds adjacent void or out-of-bounds tile when standing on edge without from', () => {
    expect(voidEdgeTile({ x: 0, y: 2 }, inBounds, isVoid)).toEqual({ x: -1, y: 2 });
    expect(voidEdgeTile({ x: 2, y: 1 }, inBounds, isVoid)).toEqual({ x: 1, y: 1 });
  });
});

describe('thrownPropKind', () => {
  const props: Prop[] = [
    { id: 'b1', kind: 'barrel', pos: { x: 1, y: 1 } },
    { id: 'w1', kind: 'bucket', pos: { x: 2, y: 1 } },
    { id: 'c1', kind: 'civilian', pos: { x: 3, y: 1 } },
  ];

  it('returns barrel or bucket when present at from, else shot', () => {
    expect(thrownPropKind(props, { x: 1, y: 1 })).toBe('barrel');
    expect(thrownPropKind(props, { x: 2, y: 1 })).toBe('bucket');
    expect(thrownPropKind(props, { x: 3, y: 1 })).toBe('shot');
    expect(thrownPropKind(props, { x: 0, y: 0 })).toBe('shot');
  });
});

describe('attackFxForAction', () => {
  it('maps skills and base actions to sprite FX kinds', () => {
    expect(attackFxForAction('help')).toBe('heal');
    expect(attackFxForAction('warm_loaf', { kind: 'heal' })).toBe('heal');
    expect(attackFxForAction('pull')).toBe('hook');
    expect(attackFxForAction('meat_hook', { kind: 'pull' })).toBe('hook');
    expect(attackFxForAction('oil_flask', { kind: 'attack', inflicts: 'burn' })).toBe('fire');
    expect(attackFxForAction('bitter_vial', { kind: 'attack', inflicts: 'poison' })).toBe('poison');
    expect(attackFxForAction('push')).toBe('impact');
    expect(attackFxForAction('throw')).toBe('impact');
    expect(attackFxForAction('attack')).toBe('slash');
    expect(attackFxForAction('cleave', { kind: 'attack' })).toBe('slash');
    expect(attackFxForAction('unknown')).toBe('impact');
  });
});
