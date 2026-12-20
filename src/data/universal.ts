import type { Attr } from '../core/character';
import { balance } from './balance';
import type { SkillTag } from '../core/classes';
import type { StatKey, StatMods, UnitChange } from '../core/types';

/** English labels for the attribute ids kept in the save. */
export const ATTR_LABEL: Record<string, string> = { tubuh: 'Body', tenaga: 'Strength', kelincahan: 'Agility', akal: 'Wit', nyali: 'Nerve', bakat: 'Luck' };

export type UniversalNode = {
  id: string;
  name: string;
  attr: Attr;
  maxLevel: number;
  /** What one level does, in words. */
  text: string;
  perLevel?: StatMods;
  /** Percent added to growth chances, per level of the node. */
  growth?: Partial<Record<StatKey, number>>;
  /** The character level each level of the node waits for before its `perLevel` counts. */
  atLevels?: number[];
  /** Percent more class EXP from every fight. */
  classExp?: number;
  /** Changes to how the character fights. */
  unit?: UnitChange;
  /** Extra wall slam damage for the whole party. */
  partySlam?: number;
  /** Classes with this tag give their mastery skills one rank earlier. */
  early?: SkillTag;
  /** Extra mastery slots. */
  slots?: number;
  /** Any one of these must be taken first; without it the node starts a spoke at the hub. */
  requires?: string[];
  /** Only one keystone can be held at a time. */
  keystone?: boolean;
  /** Only in the tree of characters whose best attribute is `attr`. */
  signature?: boolean;
  /** Hidden until the character has done `event` this often, or has mastered the class. */
  reveal?: { event: string; count: number } | { mastered: string };
  /** What is shown while it is hidden. */
  clue?: string;
  /** Where it is drawn when it is not on a spoke: degrees clockwise from the right, and distance from the hub (0.5 = edge). */
  spot?: { angle: number; r: number };
};

const CORNER = 0.56;
const SIGNATURE = { keystone: true, signature: true, maxLevel: 1, requires: ['agility', 'wit'], spot: { angle: 45, r: CORNER } };

export const UNIVERSAL: Record<string, UniversalNode> = Object.fromEntries(
  ([
    // one spoke per attribute, small numbers
    { id: 'body', name: 'Tough Body', attr: 'tubuh', maxLevel: 3, text: 'HP and Def growth +10%.', growth: { hp: 10, def: 10 } },
    { id: 'force', name: 'Pushing Power', attr: 'tenaga', maxLevel: 2, text: 'Str growth +10%.', growth: { str: 10 } },
    { id: 'agility', name: 'Light Feet', attr: 'kelincahan', maxLevel: 1, text: 'Spd growth +10%. Move +1 from level 5.', growth: { spd: 10 }, perLevel: { move: 1 }, atLevels: [5] },
    { id: 'wit', name: 'Sharp Eyes', attr: 'akal', maxLevel: 2, text: 'Dex and Mag growth +10%. Throw one tile further from level 4.', growth: { dex: 10, mag: 10 }, perLevel: { throwBonus: 1 }, atLevels: [4, 4] },
    { id: 'nerve', name: 'Nerves of Steel', attr: 'nyali', maxLevel: 2, text: 'Res growth +10%. Status Guard +1 from level 4.', growth: { res: 10 }, perLevel: { resist: 1 }, atLevels: [4, 4] },
    { id: 'talent', name: 'Quick Study', attr: 'bakat', maxLevel: 1, text: 'Class EXP +15%.', classExp: 15 },
    // between two spokes, reached from either
    { id: 'big_appetite', name: 'Big Appetite', attr: 'tubuh', maxLevel: 1, text: 'Wells heal 2 more.', unit: { wellBonus: 2 }, requires: ['body', 'force'], spot: { angle: -60, r: 0.31 } },
    { id: 'wrecking_crew', name: 'Wrecking Crew', attr: 'tenaga', maxLevel: 1, text: 'Whole party: wall slams hurt 1 more.', partySlam: 1, requires: ['force', 'agility'], spot: { angle: 0, r: 0.27 } },
    { id: 'riverborn', name: 'Riverborn', attr: 'akal', maxLevel: 1, text: 'Damage +1 while next to water.', unit: { tactics: [{ when: 'beside_water', dmg: 1 }] }, requires: ['agility', 'wit'], spot: { angle: 60, r: 0.31 } },
    { id: 'shoulder', name: 'Shoulder to Shoulder', attr: 'nyali', maxLevel: 1, text: 'Damage +1 while next to an ally.', unit: { tactics: [{ when: 'beside_ally', dmg: 1 }] }, requires: ['wit', 'nerve'], spot: { angle: 120, r: 0.31 } },
    { id: 'first_aid', name: 'First Aid', attr: 'bakat', maxLevel: 1, text: 'Allies helped up get 30% more of their HP.', unit: { aid: 0.3 }, requires: ['nerve', 'talent'], spot: { angle: 180, r: 0.27 } },
    { id: 'fire_eater', name: 'Fire Eater', attr: 'tubuh', maxLevel: 1, text: 'Cannot be set on fire.', unit: { immune: ['burn'] }, requires: ['talent', 'body'], spot: { angle: 240, r: 0.31 } },
    // mastery skills, sooner or more of them
    { id: 'strong_back', name: 'Strong Back', attr: 'tenaga', maxLevel: 1, text: 'Heavy classes give their mastery skills one rank earlier.', early: 'heavy', requires: ['force'], spot: { angle: -17, r: 0.45 } },
    { id: 'long_arms', name: 'Long Arms', attr: 'akal', maxLevel: 1, text: 'Reach classes give their mastery skills one rank earlier.', early: 'reach', requires: ['wit'], spot: { angle: 74, r: 0.42 } },
    { id: 'open_mind', name: 'Open Mind', attr: 'bakat', maxLevel: 1, text: 'One more mastery slot.', slots: 1, requires: ['talent'], spot: { angle: 210, r: 0.39 } },
    // hidden at first
    { id: 'iron_liver', name: 'Iron Liver', attr: 'nyali', maxLevel: 1, text: 'Cannot be poisoned.', unit: { immune: ['poison'] }, requires: ['nerve', 'shoulder'], reveal: { event: 'suffer_status', count: 10 }, clue: 'Suffer a bad status 10 times.', spot: { angle: 135, r: CORNER } },
    { id: 'demolition', name: 'Demolition', attr: 'tenaga', maxLevel: 1, text: 'Whole party: wall slams hurt 1 more.', partySlam: 1, requires: ['wrecking_crew'], reveal: { mastered: 'smith' }, clue: 'Master Smith.', spot: { angle: 0, r: 0.43 } },
    { id: 'comfort_food', name: 'Comfort Food', attr: 'bakat', maxLevel: 1, text: 'Allies helped up get 20% more of their HP.', unit: { aid: 0.2 }, requires: ['first_aid'], reveal: { mastered: 'baker' }, clue: 'Master Baker.', spot: { angle: 180, r: 0.43 } },
    // keystones: a new rule at a price
    { id: 'berserker', name: 'Berserker', attr: 'tenaga', keystone: true, maxLevel: 1, text: 'Damage +3 at half HP or less. HP -4.', perLevel: { maxHp: -4 }, unit: { tactics: [{ when: 'wounded', dmg: 3 }] }, requires: ['body', 'force'], spot: { angle: -45, r: CORNER } },
    { id: 'mirror_guard', name: 'Mirror Guard', attr: 'nyali', keystone: true, maxLevel: 1, text: 'Sends thrown things back. Move -1.', perLevel: { reflect: true, move: -1 }, requires: ['body', 'talent'], spot: { angle: -135, r: CORNER } },
    { ...SIGNATURE, id: 'living_wall', name: 'Living Wall', attr: 'tubuh', text: 'Damage +3 while next to an ally. Move -1.', perLevel: { move: -1 }, unit: { tactics: [{ when: 'beside_ally', dmg: 3 }] } },
    { ...SIGNATURE, id: 'wrecking_ball', name: 'Wrecking Ball', attr: 'tenaga', text: 'Push and pull 2 tiles further. Damage -1.', perLevel: { shove: 2, damage: -1 } },
    { ...SIGNATURE, id: 'never_still', name: 'Never Still', attr: 'kelincahan', text: 'Cannot be dazed. HP -3.', perLevel: { maxHp: -3 }, unit: { immune: ['dazed'] } },
    { ...SIGNATURE, id: 'tidecaller', name: 'Tidecaller', attr: 'akal', text: 'Damage +3 while next to water. Takes 1 more from every hit.', unit: { tactics: [{ when: 'beside_water', dmg: 3 }], frail: 1 } },
    { ...SIGNATURE, id: 'stubborn', name: 'Stubborn', attr: 'nyali', text: 'Cannot be poisoned or set on fire. Damage -1.', perLevel: { damage: -1 }, unit: { immune: ['poison', 'burn'] } },
    { ...SIGNATURE, id: 'born_healer', name: 'Born Healer', attr: 'bakat', text: 'Allies helped up get 70% more of their HP. HP -3.', perLevel: { maxHp: -3 }, unit: { aid: 0.7 } },
    // per-character trees (Task 3): new ids so the current tree above is unchanged; effects copied from it where they exist
    { id: 'brawler_1', name: 'Pushing Power', attr: 'tenaga', maxLevel: 1, text: 'Str growth +10%.', growth: { str: 10 } },
    { id: 'brawler_2', name: 'Heavy Hands', attr: 'tenaga', maxLevel: 1, text: 'Heavy classes give their mastery skills one rank earlier.', early: 'heavy', requires: ['brawler_1'] },
    { id: 'brawler_3', name: 'Berserker', attr: 'tenaga', keystone: true, maxLevel: 1, text: 'Damage +3 at half HP or less. HP -4.', perLevel: { maxHp: -4 }, unit: { tactics: [{ when: 'wounded', dmg: 3 }] }, requires: ['brawler_2'] },
    { id: 'guard_1', name: 'Nerves of Steel', attr: 'nyali', maxLevel: 1, text: 'Res growth +10%.', growth: { res: 10 } },
    { id: 'guard_2', name: 'Shoulder to Shoulder', attr: 'nyali', maxLevel: 1, text: 'Damage +1 while next to an ally.', unit: { tactics: [{ when: 'beside_ally', dmg: 1 }] }, requires: ['guard_1'] },
    { id: 'guard_3', name: 'Mirror Guard', attr: 'nyali', keystone: true, maxLevel: 1, text: 'Sends thrown things back. Move -1.', perLevel: { reflect: true, move: -1 }, requires: ['guard_2'] },
    { id: 'fisher_1', name: 'Sharp Eyes', attr: 'akal', maxLevel: 1, text: 'Dex and Mag growth +10%.', growth: { dex: 10, mag: 10 } },
    { id: 'fisher_2', name: 'Riverborn', attr: 'akal', maxLevel: 1, text: 'Damage +1 while next to water.', unit: { tactics: [{ when: 'beside_water', dmg: 1 }] }, requires: ['fisher_1'] },
    { id: 'fisher_3', name: 'Tidecaller', attr: 'akal', keystone: true, maxLevel: 1, text: 'Damage +3 while next to water. Takes 1 more from every hit.', unit: { tactics: [{ when: 'beside_water', dmg: 3 }], frail: 1 }, requires: ['fisher_2'] },
    { id: 'cook_1', name: 'Big Appetite', attr: 'tubuh', maxLevel: 1, text: 'Wells heal 2 more.', unit: { wellBonus: 2 } },
    { id: 'cook_2', name: 'Fire Eater', attr: 'tubuh', maxLevel: 1, text: 'Cannot be set on fire.', unit: { immune: ['burn'] }, requires: ['cook_1'] },
    { id: 'cook_3', name: 'Head Chef', attr: 'tubuh', keystone: true, maxLevel: 1, text: 'Allies helped up get 50% more of their HP. Damage -1.', perLevel: { damage: -1 }, unit: { aid: 0.5 }, requires: ['cook_2'] },
    { id: 'thief_1', name: 'Quick Hands', attr: 'kelincahan', maxLevel: 1, text: 'Dex growth +10%.', growth: { dex: 10 } },
    { id: 'thief_2', name: 'Pickpocket', attr: 'kelincahan', maxLevel: 1, text: 'Throw one tile further.', perLevel: { throwBonus: 1 }, requires: ['thief_1'] },
    { id: 'thief_3', name: 'Backstab', attr: 'kelincahan', keystone: true, maxLevel: 1, text: `Damage +${balance.nodes.backstab} against a foe that has not moved this turn.`, unit: { backstab: balance.nodes.backstab }, requires: ['thief_2'] },
    { id: 'medic_1', name: 'First Aid', attr: 'bakat', maxLevel: 1, text: 'Allies helped up get 30% more of their HP.', unit: { aid: 0.3 } },
    { id: 'medic_2', name: 'Triage', attr: 'bakat', maxLevel: 1, text: `Helping an ally up also heals ${balance.nodes.triage} HP.`, unit: { triage: balance.nodes.triage }, requires: ['medic_1'] },
    { id: 'medic_3', name: 'Born Healer', attr: 'bakat', keystone: true, maxLevel: 1, text: 'Allies helped up get 70% more of their HP. HP -3.', perLevel: { maxHp: -3 }, unit: { aid: 0.7 }, requires: ['medic_2'] },
    // hidden (Task 3): iron_liver, demolition and comfort_food copied from above
    { id: 'h_iron_liver', name: 'Iron Liver', attr: 'nyali', maxLevel: 1, text: 'Cannot be poisoned.', unit: { immune: ['poison'] }, reveal: { event: 'suffer_status', count: 10 }, clue: 'Suffer a bad status 10 times.' },
    { id: 'h_demolition', name: 'Demolition', attr: 'tenaga', maxLevel: 1, text: 'Whole party: wall slams hurt 1 more.', partySlam: 1, reveal: { mastered: 'smith' }, clue: 'Master Smith.' },
    { id: 'h_comfort_food', name: 'Comfort Food', attr: 'bakat', maxLevel: 1, text: 'Allies helped up get 20% more of their HP.', unit: { aid: 0.2 }, reveal: { mastered: 'baker' }, clue: 'Master Baker.' },
    { id: 'h_killing_edge', name: 'Killing Edge', attr: 'tenaga', maxLevel: 1, text: 'Damage +1.', perLevel: { damage: 1 }, reveal: { event: 'final_blow', count: 10 }, clue: 'Land the final blow 10 times.' },
    { id: 'h_well_fed', name: 'Well Fed', attr: 'tubuh', maxLevel: 1, text: 'Wells heal 1 more.', unit: { wellBonus: 1 }, reveal: { event: 'use_well', count: 10 }, clue: 'Use a well 10 times.' },
    { id: 'h_mud_walker', name: 'Mud Walker', attr: 'kelincahan', maxLevel: 1, text: 'Move +1.', perLevel: { move: 1 }, reveal: { event: 'turn_on_dirty', count: 5 }, clue: 'End a turn on dirty ground 5 times.' },
    // flaws (Task 3): one per trait
    { id: 'flaw_dry_feet', name: 'Dry Feet', attr: 'kelincahan', maxLevel: 1, text: 'Cannot be pushed into water.', unit: { dryFeet: true } },
    { id: 'flaw_second_helping', name: 'Second Helping', attr: 'tubuh', maxLevel: 1, text: 'Each well use heals 1 more.', unit: { wellBonus: 1 } },
    { id: 'flaw_sloppy_strike', name: 'Sloppy Strike', attr: 'tenaga', maxLevel: 1, text: `Damage +${balance.nodes.sloppyStrike} while at full HP.`, unit: { tactics: [{ when: 'full_hp', dmg: balance.nodes.sloppyStrike }] } },
    { id: 'flaw_second_wind', name: 'Second Wind', attr: 'tubuh', maxLevel: 1, text: `Restore ${balance.nodes.secondWind} HP at the start of each turn this unit did not move.`, unit: { regen: balance.nodes.secondWind } },
    { id: 'flaw_stand_firm', name: 'Stand Firm', attr: 'nyali', maxLevel: 1, text: 'Cannot be pushed or pulled.', unit: { rooted: true } },
    { id: 'flaw_restless', name: 'Restless', attr: 'kelincahan', maxLevel: 1, text: `Gain ${balance.nodes.restless} Move if this unit did not attack this turn.`, unit: { restless: balance.nodes.restless } },
    { id: 'flaw_long_throw', name: 'Long Throw', attr: 'akal', maxLevel: 1, text: 'Throws two tiles further.', perLevel: { throwBonus: 2 } },
  ] as UniversalNode[]).map((n) => [n.id, n]),
);
