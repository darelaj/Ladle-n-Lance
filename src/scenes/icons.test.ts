import { describe, expect, it } from 'vitest';
import { CLASSES } from '../data/classes';
import { iconUrl } from './icons';

describe('iconUrl', () => {
  it('provides Style B icons for every class, status, enemy role, and Civilian skill', () => {
    for (const classId of Object.keys(CLASSES)) {
      expect(iconUrl(classId), `missing class icon ${classId}`).toBeTruthy();
    }
    for (const id of ['burn', 'dazed', 'poison', 'charger', 'hunter', 'shover', 'bodyguard']) {
      expect(iconUrl(id), `missing status/role icon ${id}`).toBeTruthy();
    }
    for (const s of CLASSES.civilian.skills) {
      expect(iconUrl(s.id), `missing Civilian skill icon ${s.id}`).toBeTruthy();
    }
    for (const id of ['attack', 'push', 'pull', 'throw', 'heal']) {
      expect(iconUrl(id), `missing base action icon ${id}`).toBeTruthy();
    }
  });

  it('returns undefined when no icon file exists for an id', () => {
    expect(iconUrl('nonexistent_skill_id')).toBeUndefined();
  });
});
