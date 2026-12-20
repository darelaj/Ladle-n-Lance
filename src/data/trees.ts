import type { Attr } from '../core/character';
import { balance } from './balance';
import type { What, When } from '../core/types';

/** A branch: three chained nodes of UNIVERSAL; the last one is its keystone. */
export type Branch = { id: string; name: string; attr: Attr; traits: string[]; nodes: [string, string, string] };

const branch = (id: string, name: string, attr: Attr, traits: string[]): [string, Branch] => [
  id,
  { id, name, attr, traits, nodes: [`${id}_1`, `${id}_2`, `${id}_3`] },
];

/** The 15 branches of Task 6; `traits` raise a branch's weight for characters with that trait. */
export const BRANCHES: Record<string, Branch> = Object.fromEntries([
  branch('brawler', 'Brawler', 'tenaga', ['careless', 'lazy']),
  branch('wrecker', 'Wrecker', 'tenaga', ['easily bored']),
  branch('guard', 'Guard', 'nyali', ['brave']),
  branch('stoic', 'Stoic', 'nyali', ['brave', 'afraid of water']),
  branch('fisher', 'Fisher', 'akal', ['afraid of water']),
  branch('scholar', 'Scholar', 'akal', ['meticulous', 'easily bored']),
  branch('cook', 'Cook', 'tubuh', ['glutton']),
  branch('tank', 'Tank', 'tubuh', ['lazy']),
  branch('runner', 'Runner', 'kelincahan', ['easily bored']),
  branch('thief', 'Thief', 'kelincahan', ['careless', 'meticulous']),
  branch('medic', 'Medic', 'bakat', ['brave']),
  branch('tinker', 'Tinker', 'bakat', ['meticulous', 'glutton']),
  branch('warden', 'Warden', 'nyali', ['lazy']),
  branch('diver', 'Diver', 'kelincahan', ['afraid of water']),
  branch('gambler', 'Gambler', 'bakat', ['easily bored']),
]);

export type Personal = { id: string; name: string; text: string; when: When; what: What };

const WHEN_TEXT: Record<When, string> = {
  below_half: 'When HP drops to half or less and still above 0',
  takedown: 'When this unit downs an enemy',
  ally_downed: 'When an ally is downed',
  first_hit: 'When first hit in a fight and still above 0',
  end_in_water: 'At the end of the party turn, in or next to water',
  end_alone: 'At the end of the party turn, with no ally next to this unit',
  turn_start: "At the start of this unit's turn",
  end_beside_foe: 'At the end of the party turn, next to an enemy',
  at_full_hp: 'At the end of the party turn, at full HP',
  below_quarter: 'When HP drops to a quarter or less and still above 0',
  double_takedown: 'When this unit downs two enemies in one turn',
  suffer_status: 'When this unit gets a status effect',
  ally_helped: 'When this unit helps an ally up',
  foe_moves_beside: 'When an enemy moves next to this unit',
  attack_missed: 'When an attack on this unit misses',
  wall_slam: "When this unit's push slams someone into a wall",
  throw_landed: "When this unit's throw lands",
  struck_by_throw: 'When hit by a thrown object',
  well_used: 'When this unit uses a well',
};

const WHAT_TEXT: Record<What, string> = {
  shove_around: `push every adjacent enemy ${balance.personal.shove} tile away`,
  mend: `heal this unit ${balance.personal.mend} HP`,
  again: 'gain one more action this turn; if it fires in the enemy turn, it waits for the next party turn',
  daze_around: 'daze every adjacent enemy',
  brace: `damage taken is reduced by ${balance.personal.brace} until the party's next turn`,
  quick: "gain back this unit's Move this turn; if it fires in the enemy turn, it waits for the next party turn",
  mend_ally: `heal the adjacent ally with the lowest HP by ${balance.personal.mendAlly}`,
  heal_now: `heal this unit ${balance.personal.healNow} HP`,
  spread_poison: 'poison every adjacent enemy',
  set_burn: 'set one adjacent enemy on fire',
  shove_far: `push the adjacent enemy ${balance.personal.shoveFar} tiles away`,
  pull_nearest: `pull the nearest enemy ${balance.personal.pull} tile toward this unit`,
  wet_pull: `pull the nearest enemy ${balance.personal.pull} tile toward the nearest water`,
  step_back: 'move 1 tile away from the nearest enemy, even onto a tile next to water',
  guard_up: `Status Guard +${balance.personal.guardUp} until the party's next turn`,
  shield_ally: `the next hit on each adjacent ally deals ${balance.personal.shield} less damage`,
  hit_harder: `the next attack this turn deals ${balance.personal.hitHarder} more damage`,
  grant_move: `gain ${balance.personal.grantMove} Move this turn`,
  free_strike: 'attack the nearest enemy if it is adjacent, without using the action',
};

/** The 30 personal skills of this stage: 30 of the 36 When x What pairs, each pair one that changes a decision. */
const PAIRS: [When, What, string][] = [
  ['below_half', 'shove_around', 'Last Orders'],
  ['below_half', 'mend', 'Last Breath'],
  ['below_half', 'again', 'Adrenaline'],
  ['below_half', 'daze_around', 'Cornered Glare'],
  ['below_half', 'quick', 'Cornered Dash'],
  ['below_half', 'brace', 'Last Guard'],
  ['takedown', 'shove_around', 'Follow Through'],
  ['takedown', 'mend', 'Bloodied Grin'],
  ['takedown', 'again', 'Finishing Flurry'],
  ['takedown', 'daze_around', 'Aftermath'],
  ['takedown', 'brace', 'Hard Earned'],
  ['ally_downed', 'shove_around', 'Rally Shove'],
  ['ally_downed', 'mend', 'Last Rites'],
  ['ally_downed', 'daze_around', 'Warning Shout'],
  ['ally_downed', 'brace', 'Protective Instinct'],
  ['ally_downed', 'quick', 'Fleet Rescue'],
  ['first_hit', 'shove_around', 'Counter Shove'],
  ['first_hit', 'mend', 'Shake It Off'],
  ['first_hit', 'again', 'Stubborn Reply'],
  ['first_hit', 'daze_around', 'Dazing Retort'],
  ['first_hit', 'brace', 'Bracing Stance'],
  ['first_hit', 'quick', 'Quick Dodge'],
  ['end_in_water', 'shove_around', 'Splash Back'],
  ['end_in_water', 'mend', 'Cool Dip'],
  ['end_in_water', 'daze_around', 'Waterlogged Glare'],
  ['end_in_water', 'brace', 'Waterproof Guard'],
  ['end_alone', 'shove_around', 'Lone Shove'],
  ['end_alone', 'mend', 'Lone Wolf'],
  ['end_alone', 'daze_around', 'Lone Stare'],
  ['end_alone', 'brace', 'Lone Guard'],
];

export const PERSONALS: Record<string, Personal> = Object.fromEntries(
  PAIRS.map(([when, what, name]) => {
    const id = `${when}.${what}`;
    return [id, { id, name, text: `${WHEN_TEXT[when]}, ${WHAT_TEXT[what]}.`, when, what }];
  }),
);

/** Hidden nodes: ids in UNIVERSAL, each opened by an event or a mastery (see `reveal` there). */
export const HIDDEN: string[] = [
  'h_iron_liver', 'h_demolition', 'h_comfort_food', 'h_killing_edge', 'h_well_fed', 'h_mud_walker', 'h_pack_mule', 'h_hard_skin', 'h_lookout', 'h_splash_fighter', 'h_high_ground', 'h_throw_master', 'h_stubborn', 'h_practiced', 'h_quick_draw', 'h_rearguard', 'h_sweepers_stamina', 'h_regrowth', 'h_clean_cut', 'h_supportive_drive', 'h_field_notes', 'h_cool_circuits', 'h_juggernaut_frame', 'h_field_care', 'h_quiet_mind', 'h_bloodlust', 'h_grounded', 'h_clear_head', 'h_buddy_system', 'h_veteran_nerves',
];

/** Flaw node of each trait: one per trait in `traits.ts`. */
export const FLAWS: Record<string, string> = {
  'afraid of water': 'flaw_dry_feet',
  glutton: 'flaw_second_helping',
  careless: 'flaw_sloppy_strike',
  lazy: 'flaw_second_wind',
  brave: 'flaw_stand_firm',
  'easily bored': 'flaw_restless',
  meticulous: 'flaw_long_throw',
};
