import { describe, expect, it } from 'vitest';
import { newCharacter } from '../core/character';
import { balance } from '../data/balance';
import { previewMotion, skillChecklist, stepSkillId } from './skillPreview';

describe('skillChecklist', () => {
  it('returns Learned for an already learned skill in current class', () => {
    const ch = newCharacter('sally', 'Sally');
    expect(skillChecklist(ch, 'civilian', 'strike')).toEqual([{ ok: true, text: 'Learned' }]);
  });

  it('checks requires, requiresAny, branch conflict, and class points', () => {
    const ch = newCharacter('sally', 'Sally');
    ch.classPoints = 0;
    expect(skillChecklist(ch, 'civilian', 'grit')).toEqual([
      { ok: true, text: 'Punch learned' },
      { ok: true, text: 'Shove learned' },
      { ok: false, text: '1 class point (you have 0)' },
    ]);

    ch.learned.push('grit', 'kick');
    ch.classPoints = 1;
    expect(skillChecklist(ch, 'civilian', 'improvise')).toEqual([
      { ok: true, text: 'Grit learned' },
      { ok: false, text: 'Another branch already chosen' },
      { ok: true, text: '1 class point (you have 1)' },
    ]);

    const ult = skillChecklist(ch, 'civilian', 'mob_rage');
    expect(ult[0]).toEqual({ ok: false, text: 'One of: Roundhouse, Scrap Swing, Headbutt' });
    expect(ult[1]).toEqual({ ok: true, text: '1 class point (you have 1)' });
  });
});

describe('previewMotion', () => {
  it('computes push and pull slide positions and labels', () => {
    const pushStart = previewMotion({ kind: 'push', dist: 2, dmg: 1 }, 0);
    const pushEnd = previewMotion({ kind: 'push', dist: 2, dmg: 1 }, 1);
    expect(pushStart.enemyX).toBe(1);
    expect(pushEnd.enemyX).toBe(3);
    expect(pushEnd.showEnemy).toBe(true);
    expect(pushEnd.label).toBe('-1');

    const pullStart = previewMotion({ kind: 'pull', dist: 2, range: 4 }, 0);
    const pullEnd = previewMotion({ kind: 'pull', dist: 2, range: 4 }, 1);
    expect(pullStart.enemyX).toBe(4);
    expect(pullEnd.enemyX).toBe(2);
    expect(pullEnd.label).toBe('Pull 2');
  });

  it('handles attack, throw, heal, and passive effects', () => {
    expect(previewMotion({ kind: 'attack', dmg: 5 }, 0.5)).toMatchObject({ enemyX: 1, showEnemy: true, label: '-5' });
    expect(previewMotion({ kind: 'throw' }, 0.5)).toMatchObject({ enemyX: 3, showEnemy: true, label: 'Throw' });
    expect(previewMotion({ kind: 'heal', amount: 4, range: 3 }, 1)).toMatchObject({ showEnemy: false, label: '+4 HP' });
    expect(previewMotion({ kind: 'passive', hp: 2 }, 1)).toMatchObject({ showEnemy: false, label: '+2 HP' });
  });

  it('counts Str and Mag, as the skill text does', () => {
    const by = { str: 3, mag: 8 };
    expect(previewMotion({ kind: 'attack', dmg: 3 }, 1, by).label).toBe('-6');
    expect(previewMotion({ kind: 'attack', dmg: 3, magic: true }, 1, by).label).toBe('-11');
    expect(previewMotion({ kind: 'heal', amount: 4, range: 3 }, 1, by).label).toBe(`+${4 + Math.floor(8 / balance.healPerMag)} HP`);
  });
});

describe('stepSkillId', () => {
  it('wraps forward and backward cleanly', () => {
    const ids = ['strike', 'shove', 'grit'];
    expect(stepSkillId(ids, 'strike', 1)).toBe('shove');
    expect(stepSkillId(ids, 'grit', 1)).toBe('strike');
    expect(stepSkillId(ids, 'strike', -1)).toBe('grit');
    expect(stepSkillId([], 'strike', 1)).toBe('strike');
  });
});
