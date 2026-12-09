import type { Attr } from '../core/character';
import type { StatMods } from '../core/types';

export type UniversalNode = { id: string; name: string; attr: Attr; maxLevel: number; perLevel: StatMods };

// One small upgrade per attribute, each with a level cap.
export const UNIVERSAL: Record<string, UniversalNode> = Object.fromEntries(
  ([
    { id: 'body', name: 'Tough Body', attr: 'tubuh', maxLevel: 3, perLevel: { maxHp: 2 } },
    { id: 'force', name: 'Pushing Power', attr: 'tenaga', maxLevel: 2, perLevel: { damage: 1 } },
    { id: 'agility', name: 'Light Feet', attr: 'kelincahan', maxLevel: 1, perLevel: { move: 1 } },
    { id: 'wit', name: 'Sharp Eyes', attr: 'akal', maxLevel: 2, perLevel: { throwBonus: 1 } },
    { id: 'nerve', name: 'Nerves of Steel', attr: 'nyali', maxLevel: 2, perLevel: { resist: 1 } },
    { id: 'talent', name: 'Quick Study', attr: 'bakat', maxLevel: 1, perLevel: { masteryWins: -1 } },
  ] as UniversalNode[]).map((n) => [n.id, n]),
);
