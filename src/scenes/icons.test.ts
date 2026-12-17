import { describe, expect, it } from 'vitest';
import { iconUrl } from './icons';

describe('iconUrl', () => {
  it('resolves URLs for the starter Style B icons in assets/icons', () => {
    for (const id of ['strike', 'attack', 'shove', 'push', 'kick', 'grab', 'pull', 'throw', 'improvise', 'heal', 'poison', 'grit']) {
      expect(iconUrl(id)).toBeTruthy();
    }
  });

  it('returns undefined when no icon file exists for an id', () => {
    expect(iconUrl('nonexistent_skill_id')).toBeUndefined();
  });
});
