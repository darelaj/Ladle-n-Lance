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
  /** Any one of these must be taken first. */
  requires?: string[];
  /** Only one keystone can be held at a time. */
  keystone?: boolean;
  /** Hidden until the character has done `event` this often, or has mastered the class. */
  reveal?: { event: string; count: number } | { mastered: string };
  /** What is shown while it is hidden. */
  clue?: string;
};

export const UNIVERSAL: Record<string, UniversalNode> = Object.fromEntries(
  ([
    // branches: three chained nodes each, the last one a keystone (see BRANCHES in trees.ts)
    { id: 'brawler_1', name: 'Pushing Power', attr: 'tenaga', maxLevel: 1, text: 'Str growth +10%.', growth: { str: 10 } },
    { id: 'brawler_2', name: 'Heavy Hands', attr: 'tenaga', maxLevel: 1, text: 'Heavy classes give their mastery skills one rank earlier.', early: 'heavy', requires: ['brawler_1'] },
    { id: 'brawler_3', name: 'Berserker', attr: 'tenaga', keystone: true, maxLevel: 1, text: 'Damage +3 at half HP or less. HP -4.', perLevel: { maxHp: -4 }, unit: { tactics: [{ when: 'wounded', dmg: 3 }] }, requires: ['brawler_2'] },
    { id: 'wrecker_1', name: 'Wall Cracker', attr: 'tenaga', maxLevel: 1, text: 'Whole party: wall slams hurt 1 more.', partySlam: 1 },
    { id: 'wrecker_2', name: 'Shove Harder', attr: 'tenaga', maxLevel: 1, text: 'Push and pull 1 tile further.', perLevel: { shove: 1 }, requires: ['wrecker_1'] },
    { id: 'wrecker_3', name: 'Wrecking Ball', attr: 'tenaga', keystone: true, maxLevel: 1, text: 'Push and pull 1 tile further. Damage -1.', perLevel: { shove: 1, damage: -1 }, requires: ['wrecker_2'] },
    { id: 'guard_1', name: 'Nerves of Steel', attr: 'nyali', maxLevel: 1, text: 'Res growth +10%.', growth: { res: 10 } },
    { id: 'guard_2', name: 'Shoulder to Shoulder', attr: 'nyali', maxLevel: 1, text: 'Damage +1 while next to an ally.', unit: { tactics: [{ when: 'beside_ally', dmg: 1 }] }, requires: ['guard_1'] },
    { id: 'guard_3', name: 'Mirror Guard', attr: 'nyali', keystone: true, maxLevel: 1, text: 'Sends thrown things back. Move -1.', perLevel: { reflect: true, move: -1 }, requires: ['guard_2'] },
    { id: 'stoic_1', name: 'Cool Head', attr: 'nyali', maxLevel: 1, text: 'Bad statuses last 1 turn less.', perLevel: { resist: 1 } },
    { id: 'stoic_2', name: 'Iron Gut', attr: 'nyali', maxLevel: 1, text: 'Recover 1 HP each turn while poisoned.', unit: { poisonHeal: true }, requires: ['stoic_1'] },
    { id: 'stoic_3', name: 'Last Stand', attr: 'nyali', keystone: true, maxLevel: 1, text: 'Damage +2 while no ally is next to you.', unit: { tactics: [{ when: 'alone', dmg: 2 }] }, requires: ['stoic_2'] },
    { id: 'fisher_1', name: 'Sharp Eyes', attr: 'akal', maxLevel: 1, text: 'Dex and Mag growth +10%.', growth: { dex: 10, mag: 10 } },
    { id: 'fisher_2', name: 'Riverborn', attr: 'akal', maxLevel: 1, text: 'Damage +1 while next to water.', unit: { tactics: [{ when: 'beside_water', dmg: 1 }] }, requires: ['fisher_1'] },
    { id: 'fisher_3', name: 'Tidecaller', attr: 'akal', keystone: true, maxLevel: 1, text: 'Damage +3 while next to water. Takes 1 more from every hit.', unit: { tactics: [{ when: 'beside_water', dmg: 3 }], frail: 1 }, requires: ['fisher_2'] },
    { id: 'scholar_1', name: 'Long Arms', attr: 'akal', maxLevel: 1, text: 'Reach classes give their mastery skills one rank earlier.', early: 'reach' },
    { id: 'scholar_2', name: 'Open Mind', attr: 'akal', maxLevel: 1, text: 'One more mastery slot.', slots: 1, requires: ['scholar_1'] },
    { id: 'scholar_3', name: 'Overthinker', attr: 'akal', keystone: true, maxLevel: 1, text: 'Mag growth +20%. Move -1.', growth: { mag: 20 }, perLevel: { move: -1 }, requires: ['scholar_2'] },
    { id: 'cook_1', name: 'Big Appetite', attr: 'tubuh', maxLevel: 1, text: 'Wells heal 2 more.', unit: { wellBonus: 2 } },
    { id: 'cook_2', name: 'Fire Eater', attr: 'tubuh', maxLevel: 1, text: 'Cannot be set on fire.', unit: { immune: ['burn'] }, requires: ['cook_1'] },
    { id: 'cook_3', name: 'Head Chef', attr: 'tubuh', keystone: true, maxLevel: 1, text: 'Allies helped up get 50% more of their HP. Damage -1.', perLevel: { damage: -1 }, unit: { aid: 0.5 }, requires: ['cook_2'] },
    { id: 'tank_1', name: 'Tough Body', attr: 'tubuh', maxLevel: 1, text: 'HP and Def growth +10%.', growth: { hp: 10, def: 10 } },
    { id: 'tank_2', name: 'Thick Skin', attr: 'tubuh', maxLevel: 1, text: 'Def +1.', perLevel: { def: 1 }, requires: ['tank_1'] },
    { id: 'tank_3', name: 'Living Wall', attr: 'tubuh', keystone: true, maxLevel: 1, text: 'Damage +3 while next to an ally. Move -1.', perLevel: { move: -1 }, unit: { tactics: [{ when: 'beside_ally', dmg: 3 }] }, requires: ['tank_2'] },
    { id: 'runner_1', name: 'Light Feet', attr: 'kelincahan', maxLevel: 1, text: 'Spd growth +10%. Move +1 from level 5.', growth: { spd: 10 }, perLevel: { move: 1 }, atLevels: [5] },
    { id: 'runner_2', name: 'Hit and Run', attr: 'kelincahan', maxLevel: 1, text: 'Your first attack each turn gives back 1 Move.', unit: { hitAndRun: true }, requires: ['runner_1'] },
    { id: 'runner_3', name: 'Never Still', attr: 'kelincahan', keystone: true, maxLevel: 1, text: 'Cannot be dazed. HP -3.', perLevel: { maxHp: -3 }, unit: { immune: ['dazed'] }, requires: ['runner_2'] },
    { id: 'thief_1', name: 'Quick Hands', attr: 'kelincahan', maxLevel: 1, text: 'Dex growth +10%.', growth: { dex: 10 } },
    { id: 'thief_2', name: 'Pickpocket', attr: 'kelincahan', maxLevel: 1, text: 'Throw one tile further.', perLevel: { throwBonus: 1 }, requires: ['thief_1'] },
    { id: 'thief_3', name: 'Backstab', attr: 'kelincahan', keystone: true, maxLevel: 1, text: `Damage +${balance.nodes.backstab} against a foe that has not moved this turn.`, unit: { backstab: balance.nodes.backstab }, requires: ['thief_2'] },
    { id: 'medic_1', name: 'First Aid', attr: 'bakat', maxLevel: 1, text: 'Allies helped up get 30% more of their HP.', unit: { aid: 0.3 } },
    { id: 'medic_2', name: 'Triage', attr: 'bakat', maxLevel: 1, text: `Helping an ally up also heals ${balance.nodes.triage} HP.`, unit: { triage: balance.nodes.triage }, requires: ['medic_1'] },
    { id: 'medic_3', name: 'Born Healer', attr: 'bakat', keystone: true, maxLevel: 1, text: 'Allies helped up get 70% more of their HP. HP -3.', perLevel: { maxHp: -3 }, unit: { aid: 0.7 }, requires: ['medic_2'] },
    { id: 'tinker_1', name: 'Quick Study', attr: 'bakat', maxLevel: 1, text: 'Class EXP +15%.', classExp: 15 },
    { id: 'tinker_2', name: 'Scrap Sense', attr: 'bakat', maxLevel: 1, text: 'Thrown objects deal 1 more damage.', unit: { throwDamage: 1 }, requires: ['tinker_1'] },
    { id: 'tinker_3', name: 'Master Tinker', attr: 'bakat', keystone: true, maxLevel: 1, text: 'Class EXP +30%. HP -2.', classExp: 30, perLevel: { maxHp: -2 }, requires: ['tinker_2'] },
    { id: 'warden_1', name: 'Hold the Line', attr: 'nyali', maxLevel: 1, text: 'Allies next to you cannot be pushed.', unit: { holdLine: true } },
    { id: 'warden_2', name: 'Bulwark', attr: 'nyali', maxLevel: 1, text: 'Def +2.', perLevel: { def: 2 }, requires: ['warden_1'] },
    { id: 'warden_3', name: 'Iron Warden', attr: 'nyali', keystone: true, maxLevel: 1, text: 'Bad statuses last 2 turns less. Move -1.', perLevel: { resist: 2, move: -1 }, requires: ['warden_2'] },
    { id: 'diver_1', name: 'Kick Off', attr: 'kelincahan', maxLevel: 1, text: `Shove an adjacent foe ${balance.nodes.kickOff} tile when you hit it.`, unit: { kickOff: true } },
    { id: 'diver_2', name: 'Wet Step', attr: 'kelincahan', maxLevel: 1, text: 'Move +1 while next to water.', unit: { wetStep: true }, requires: ['diver_1'] },
    { id: 'diver_3', name: 'Undertow', attr: 'kelincahan', keystone: true, maxLevel: 1, text: `Foes next to water are pulled ${balance.nodes.undertow} tile toward it at the end of your turn.`, unit: { undertow: true }, requires: ['diver_2'] },
    { id: 'gambler_1', name: 'Lucky Break', attr: 'bakat', maxLevel: 1, text: `A missed attack gives back ${balance.nodes.moveCap} tile of Move.`, unit: { luckyBreak: true } },
    { id: 'gambler_2', name: 'Second Chance', attr: 'bakat', maxLevel: 1, text: `Once per fight, a downed ally stands up with ${balance.nodes.rescueHp} HP.`, unit: { rescue: true }, requires: ['gambler_1'] },
    { id: 'gambler_3', name: 'All In', attr: 'bakat', keystone: true, maxLevel: 1, text: 'Damage +4 at full HP. Takes 1 more from every hit.', unit: { tactics: [{ when: 'full_hp', dmg: 4 }], frail: 1 }, requires: ['gambler_2'] },
    // hidden: each opened by a deed or a mastery (see `reveal`)
    { id: 'h_iron_liver', name: 'Iron Liver', attr: 'nyali', maxLevel: 1, text: 'Cannot be poisoned.', unit: { immune: ['poison'] }, reveal: { event: 'suffer_status', count: 10 }, clue: 'Suffer a bad status 10 times.' },
    { id: 'h_demolition', name: 'Demolition', attr: 'tenaga', maxLevel: 1, text: 'Whole party: wall slams hurt 1 more.', partySlam: 1, reveal: { mastered: 'smith' }, clue: 'Master Smith.' },
    { id: 'h_comfort_food', name: 'Comfort Food', attr: 'bakat', maxLevel: 1, text: 'Allies helped up get 20% more of their HP.', unit: { aid: 0.2 }, reveal: { mastered: 'baker' }, clue: 'Master Baker.' },
    { id: 'h_killing_edge', name: 'Killing Edge', attr: 'tenaga', maxLevel: 1, text: 'Damage +1.', perLevel: { damage: 1 }, reveal: { event: 'final_blow', count: 10 }, clue: 'Land the final blow 10 times.' },
    { id: 'h_well_fed', name: 'Well Fed', attr: 'tubuh', maxLevel: 1, text: 'Wells heal 1 more.', unit: { wellBonus: 1 }, reveal: { event: 'use_well', count: 10 }, clue: 'Use a well 10 times.' },
    { id: 'h_mud_walker', name: 'Mud Walker', attr: 'kelincahan', maxLevel: 1, text: 'Move +1.', perLevel: { move: 1 }, reveal: { event: 'turn_on_dirty', count: 5 }, clue: 'End a turn on dirty ground 5 times.' },
    { id: 'h_pack_mule', name: 'Pack Mule', attr: 'tubuh', maxLevel: 1, text: 'Max HP +2.', perLevel: { maxHp: 2 }, reveal: { event: 'takedown', count: 10 }, clue: 'Take down 10 enemies.' },
    { id: 'h_hard_skin', name: 'Hard Skin', attr: 'nyali', maxLevel: 1, text: 'Bad statuses last 1 turn less.', perLevel: { resist: 1 }, reveal: { event: 'suffer_status', count: 5 }, clue: 'Suffer a bad status 5 times.' },
    { id: 'h_lookout', name: 'Lookout', attr: 'nyali', maxLevel: 1, text: 'Def growth +10%.', growth: { def: 10 }, reveal: { event: 'end_turn_beside_ally', count: 10 }, clue: 'End 10 turns beside an ally.' },
    { id: 'h_splash_fighter', name: 'Splash Fighter', attr: 'akal', maxLevel: 1, text: 'Damage +1 while next to water.', unit: { tactics: [{ when: 'beside_water', dmg: 1 }] }, reveal: { event: 'attack_beside_water', count: 10 }, clue: 'Attack from beside water 10 times.' },
    { id: 'h_high_ground', name: 'High Ground', attr: 'tenaga', maxLevel: 1, text: 'Damage +1.', perLevel: { damage: 1 }, reveal: { event: 'high_ground_hit', count: 5 }, clue: 'Hit from high ground 5 times.' },
    { id: 'h_throw_master', name: 'Throw Master', attr: 'kelincahan', maxLevel: 1, text: 'Throw one tile further.', perLevel: { throwBonus: 1 }, reveal: { event: 'throw_prop', count: 10 }, clue: 'Throw something 10 times.' },
    { id: 'h_stubborn', name: 'Stubborn', attr: 'nyali', maxLevel: 1, text: 'Res growth +10%.', growth: { res: 10 }, reveal: { event: 'maimed', count: 3 }, clue: 'Get maimed 3 times.' },
    { id: 'h_practiced', name: 'Practiced Hands', attr: 'kelincahan', maxLevel: 1, text: 'Dex growth +10%.', growth: { dex: 10 }, reveal: { event: 'skill_used', count: 20 }, clue: 'Use a skill 20 times.' },
    { id: 'h_quick_draw', name: 'Quick Draw', attr: 'kelincahan', maxLevel: 1, text: 'Spd growth +10%.', growth: { spd: 10 }, reveal: { event: 'takedown', count: 5 }, clue: 'Take down 5 enemies.' },
    { id: 'h_rearguard', name: 'Rearguard', attr: 'tenaga', maxLevel: 1, text: 'Push and pull 1 tile further.', perLevel: { shove: 1 }, reveal: { mastered: 'fisherman' }, clue: 'Master Fisherman.' },
    { id: 'h_sweepers_stamina', name: "Sweeper's Stamina", attr: 'tubuh', maxLevel: 1, text: 'HP growth +10%.', growth: { hp: 10 }, reveal: { mastered: 'janitor' }, clue: 'Master Janitor.' },
    { id: 'h_regrowth', name: 'Regrowth', attr: 'bakat', maxLevel: 1, text: 'Restore 1 HP at the start of each turn this unit did not move.', unit: { regen: 1 }, reveal: { event: 'use_well', count: 5 }, clue: 'Use a well 5 times.' },
    { id: 'h_clean_cut', name: 'Clean Cut', attr: 'tenaga', maxLevel: 1, text: 'Damage +1 at full HP.', unit: { tactics: [{ when: 'full_hp', dmg: 1 }] }, reveal: { mastered: 'butcher' }, clue: 'Master Butcher.' },
    { id: 'h_supportive_drive', name: 'Supportive Drive', attr: 'bakat', maxLevel: 1, text: 'Support classes give their mastery skills one rank earlier.', early: 'support', reveal: { mastered: 'courier' }, clue: 'Master Courier.' },
    { id: 'h_field_notes', name: 'Field Notes', attr: 'akal', maxLevel: 1, text: 'Class EXP +10%.', classExp: 10, reveal: { mastered: 'mech' }, clue: 'Master Mech.' },
    { id: 'h_cool_circuits', name: 'Cool Circuits', attr: 'tubuh', maxLevel: 1, text: 'Cannot be set on fire.', unit: { immune: ['burn'] }, reveal: { mastered: 'android' }, clue: 'Master Android.' },
    { id: 'h_juggernaut_frame', name: 'Juggernaut Frame', attr: 'tubuh', maxLevel: 1, text: 'Max HP +3.', perLevel: { maxHp: 3 }, reveal: { mastered: 'juggernaut' }, clue: 'Master Juggernaut.' },
    { id: 'h_field_care', name: 'Field Care', attr: 'bakat', maxLevel: 1, text: 'Allies helped up get 10% more of their HP.', unit: { aid: 0.1 }, reveal: { mastered: 'apothecary' }, clue: 'Master Apothecary.' },
    { id: 'h_quiet_mind', name: 'Quiet Mind', attr: 'akal', maxLevel: 1, text: 'Mag growth +10%.', growth: { mag: 10 }, reveal: { mastered: 'civilian' }, clue: 'Master Civilian.' },
    { id: 'h_bloodlust', name: 'Bloodlust', attr: 'tenaga', maxLevel: 1, text: 'Damage +1 at half HP or less.', unit: { tactics: [{ when: 'wounded', dmg: 1 }] }, reveal: { event: 'final_blow', count: 5 }, clue: 'Land the final blow 5 times.' },
    { id: 'h_grounded', name: 'Grounded', attr: 'tenaga', maxLevel: 1, text: 'Str growth +10%.', growth: { str: 10 }, reveal: { event: 'turn_on_dirty', count: 10 }, clue: 'End 10 turns on dirty ground.' },
    { id: 'h_clear_head', name: 'Clear Head', attr: 'akal', maxLevel: 1, text: 'Cannot be dazed.', unit: { immune: ['dazed'] }, reveal: { event: 'suffer_status', count: 3 }, clue: 'Suffer a bad status 3 times.' },
    { id: 'h_buddy_system', name: 'Buddy System', attr: 'nyali', maxLevel: 1, text: 'Max HP +1.', perLevel: { maxHp: 1 }, reveal: { event: 'end_turn_beside_ally', count: 5 }, clue: 'End 5 turns beside an ally.' },
    { id: 'h_veteran_nerves', name: 'Veteran Nerves', attr: 'nyali', maxLevel: 1, text: 'Bad statuses last 1 turn less.', perLevel: { resist: 1 }, reveal: { event: 'takedown', count: 20 }, clue: 'Take down 20 enemies.' },
    // flaws: one per trait
    { id: 'flaw_dry_feet', name: 'Dry Feet', attr: 'kelincahan', maxLevel: 1, text: 'Cannot be pushed into water.', unit: { dryFeet: true } },
    { id: 'flaw_second_helping', name: 'Second Helping', attr: 'tubuh', maxLevel: 1, text: 'Each well use heals 1 more.', unit: { wellBonus: 1 } },
    { id: 'flaw_sloppy_strike', name: 'Sloppy Strike', attr: 'tenaga', maxLevel: 1, text: `Damage +${balance.nodes.sloppyStrike} while at full HP.`, unit: { tactics: [{ when: 'full_hp', dmg: balance.nodes.sloppyStrike }] } },
    { id: 'flaw_second_wind', name: 'Second Wind', attr: 'tubuh', maxLevel: 1, text: `Restore ${balance.nodes.secondWind} HP at the start of each turn this unit did not move.`, unit: { regen: balance.nodes.secondWind } },
    { id: 'flaw_stand_firm', name: 'Stand Firm', attr: 'nyali', maxLevel: 1, text: 'Cannot be pushed or pulled.', unit: { rooted: true } },
    { id: 'flaw_restless', name: 'Restless', attr: 'kelincahan', maxLevel: 1, text: `Gain ${balance.nodes.restless} Move if this unit did not attack this turn.`, unit: { restless: balance.nodes.restless } },
    { id: 'flaw_long_throw', name: 'Long Throw', attr: 'akal', maxLevel: 1, text: 'Throws two tiles further.', perLevel: { throwBonus: 2 } },
  ] as UniversalNode[]).map((n) => [n.id, n]),
);
