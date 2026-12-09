import { startSkills } from './classes';

export type Attr = 'tubuh' | 'tenaga' | 'kelincahan' | 'akal' | 'nyali' | 'bakat';
export type GearSlot = 'tool' | 'clothes' | 'charm';

export type Character = {
  id: string;
  name: string;
  attrs: Record<Attr, number>;
  trait: string;
  classId: string;
  universal: Record<string, number>;
  gear: Partial<Record<GearSlot, string>>;
  // class system (Task 6)
  discovered: string[];
  events: Record<string, number>;
  learned: string[];
  classPoints: number;
  skillUses: Record<string, number>;
  inherited: string | null;
};

export function newCharacter(id: string, name: string, over: Partial<Character> = {}): Character {
  return {
    id,
    name,
    attrs: { tubuh: 1, tenaga: 1, kelincahan: 1, akal: 1, nyali: 1, bakat: 1 },
    trait: '',
    classId: 'civilian',
    universal: {},
    gear: {},
    discovered: ['civilian'],
    events: {},
    learned: startSkills('civilian'),
    classPoints: 0,
    skillUses: {},
    inherited: null,
    ...over,
  };
}
