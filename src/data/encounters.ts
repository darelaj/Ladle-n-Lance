import type { RunNode } from '../core/run';

/** `tideIn`: two tiles flood after that many turns. The map itself is generated per run. */
export type Encounter = { size: 12 | 14 | 16; enemies: string[]; tideIn?: number; boss?: boolean; goal?: 'leader' | 'survive' | 'escape' | 'rescue'; civilians?: number; waves?: { turn: number; enemies: string[] }[] };

export const ENCOUNTERS: Record<string, Encounter> = {
  // Area 1
  alley: { size: 12, enemies: ['thug', 'rat', 'rat'], tideIn: 3 },
  cellar: { size: 12, enemies: ['thug', 'thug', 'rat'] },
  yard: { size: 14, enemies: ['thug', 'rat', 'rat', 'thrower'], tideIn: 3, goal: 'survive', waves: [{ turn: 3, enemies: ['rat', 'rat'] }] },
  dock: { size: 14, enemies: ['brute', 'thrower', 'rat'] },
  gang: { size: 14, enemies: ['brute', 'thug', 'thrower'], tideIn: 3 },
  glade: { size: 12, enemies: ['goblin', 'goblin', 'rat'], tideIn: 3 },
  camp_raid: { size: 14, enemies: ['orc', 'goblin', 'goblin', 'goblin'], tideIn: 3, goal: 'rescue', civilians: 2 },
  boss: { size: 16, enemies: ['boss', 'thug', 'rat', 'rat'], tideIn: 4, boss: true, goal: 'leader' },
  // Area 2
  ambush: { size: 12, enemies: ['thug', 'harpooneer', 'plague_rat'], tideIn: 3 },
  sewer: { size: 12, enemies: ['plague_rat', 'plague_rat', 'thrower'], tideIn: 2 },
  bridge: { size: 14, enemies: ['bouncer', 'harpooneer', 'rat'], tideIn: 3, goal: 'escape' },
  warehouse: { size: 14, enemies: ['dread_mech', 'thrower', 'plague_rat'] },
  gauntlet: { size: 14, enemies: ['dread_mech', 'harpooneer', 'thrower'], tideIn: 3 },
  bog: { size: 12, enemies: ['goblin', 'orc', 'plague_rat'], tideIn: 2 },
  mire_den: { size: 14, enemies: ['ogre', 'goblin', 'goblin'], tideIn: 3, goal: 'leader' },
  boss2: { size: 16, enemies: ['boss2', 'harpooneer', 'plague_rat'], tideIn: 3, boss: true, goal: 'leader', waves: [{ turn: 3, enemies: ['rat', 'rat'] }] },
  // Area 3
  courtyard: { size: 14, enemies: ['bouncer', 'thug', 'plague_rat', 'rat'] },
  spire: { size: 14, enemies: ['dread_mech', 'harpooneer', 'thrower'], tideIn: 3 },
  citadel: { size: 14, enemies: ['dread_suit', 'bouncer', 'plague_rat'], tideIn: 2, goal: 'survive', waves: [{ turn: 3, enemies: ['plague_rat', 'rat'] }] },
  vault: { size: 14, enemies: ['dread_suit', 'bouncer', 'harpooneer'], goal: 'escape' },
  sanctum: { size: 16, enemies: ['dread_mech', 'bouncer', 'thrower', 'plague_rat'], tideIn: 3 },
  groves: { size: 14, enemies: ['orc', 'orc', 'goblin', 'thrower'] },
  ogre_hold: { size: 16, enemies: ['ogre', 'orc', 'goblin', 'goblin'], tideIn: 3 },
  boss3: { size: 16, enemies: ['boss3', 'dread_mech', 'thrower', 'plague_rat'], tideIn: 3, boss: true, goal: 'leader', waves: [{ turn: 4, enemies: ['thrower', 'plague_rat'] }] },
  // Area 4 — Iron Foundry
  foundry_gate: { size: 14, enemies: ['dread_mech', 'scrap_drone', 'scrap_drone'], tideIn: 3 },
  smelter: { size: 14, enemies: ['dread_mech', 'thrower', 'scrap_drone'] },
  slag_pit: { size: 14, enemies: ['dread_suit', 'scrap_drone', 'thrower'], tideIn: 3 },
  assembly: { size: 14, enemies: ['dread_suit', 'dread_mech', 'scrap_drone'] },
  core_chamber: { size: 16, enemies: ['dread_suit', 'dread_mech', 'scrap_drone', 'thrower'], tideIn: 3 },
  boss4: { size: 16, enemies: ['boss4', 'dread_mech', 'dread_mech', 'dread_suit'], tideIn: 4, boss: true, goal: 'leader' },
};

/**
 * Three areas, each a map that forks: `col` is the step of the way, `next` the nodes it leads to.
 * Every area holds three fights and then its boss (12 combats across a full run).
 */
export const AREAS: RunNode[][] = [
  // Area 1
  [
    { col: 0, kind: 'camp', gear: ['frying_pan', 'rubber_boots'], next: [1, 2] }, // 0
    { col: 1, kind: 'combat', encounter: 'alley', next: [3, 4] }, // 1
    { col: 1, kind: 'combat', encounter: 'cellar', next: [4, 5] }, // 2
    { col: 2, kind: 'shop', next: [6] }, // 3
    { col: 2, kind: 'recruit', next: [6] }, // 4
    { col: 2, kind: 'treasure', next: [6] }, // 5
    { col: 3, kind: 'combat', encounter: 'yard', next: [7] }, // 6
    { col: 4, kind: 'camp', gear: ['cleaver', 'apron'], next: [8, 9] }, // 7
    { col: 5, kind: 'combat', encounter: 'dock', next: [10, 11] }, // 8
    { col: 5, kind: 'combat', encounter: 'gang', next: [11, 12] }, // 9
    { col: 6, kind: 'recruit', next: [13] }, // 10
    { col: 6, kind: 'shop', next: [13] }, // 11
    { col: 6, kind: 'treasure', next: [13] }, // 12
    { col: 7, kind: 'camp', gear: ['wrench', 'lucky_coin'], next: [14] }, // 13
    { col: 8, kind: 'boss', encounter: 'boss' }, // 14
  ],
  // Area 2
  [
    { col: 0, kind: 'camp', gear: ['rolling_pin', 'mortar'], next: [1, 2] }, // 0
    { col: 1, kind: 'combat', encounter: 'ambush', next: [3, 4] }, // 1
    { col: 1, kind: 'combat', encounter: 'sewer', next: [4, 5] }, // 2
    { col: 2, kind: 'shop', next: [6] }, // 3
    { col: 2, kind: 'recruit', next: [6] }, // 4
    { col: 2, kind: 'treasure', next: [6] }, // 5
    { col: 3, kind: 'combat', encounter: 'bridge', next: [7] }, // 6
    { col: 4, kind: 'camp', next: [8, 9] }, // 7
    { col: 5, kind: 'combat', encounter: 'warehouse', next: [10, 11] }, // 8
    { col: 5, kind: 'combat', encounter: 'gauntlet', next: [11, 12] }, // 9
    { col: 6, kind: 'shop', next: [13] }, // 10
    { col: 6, kind: 'treasure', next: [13] }, // 11
    { col: 6, kind: 'recruit', next: [13] }, // 12
    { col: 7, kind: 'camp', next: [14] }, // 13
    { col: 8, kind: 'boss', encounter: 'boss2' }, // 14
  ],
  // Area 3
  [
    { col: 0, kind: 'camp', next: [1, 2] }, // 0
    { col: 1, kind: 'combat', encounter: 'courtyard', next: [3, 4] }, // 1
    { col: 1, kind: 'combat', encounter: 'spire', next: [4, 5] }, // 2
    { col: 2, kind: 'shop', next: [6] }, // 3
    { col: 2, kind: 'treasure', next: [6] }, // 4
    { col: 2, kind: 'recruit', next: [6] }, // 5
    { col: 3, kind: 'combat', encounter: 'citadel', next: [7] }, // 6
    { col: 4, kind: 'camp', next: [8, 9] }, // 7
    { col: 5, kind: 'combat', encounter: 'vault', next: [10, 11] }, // 8
    { col: 5, kind: 'combat', encounter: 'sanctum', next: [11, 12] }, // 9
    { col: 6, kind: 'shop', next: [13] }, // 10
    { col: 6, kind: 'treasure', next: [13] }, // 11
    { col: 6, kind: 'shop', next: [13] }, // 12
    { col: 7, kind: 'camp', next: [14] }, // 13
    { col: 8, kind: 'boss', encounter: 'boss3' }, // 14
  ],
];

export const RUN_NODES: RunNode[] = AREAS[0];
