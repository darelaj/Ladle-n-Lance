import type { SkillDef } from '../core/classes';
import type { Effect } from '../core/skillfx';
import type { StatMods, StatusId, UnitChange } from '../core/types';

/** Something done often enough over all runs: an event in fights, or uses of skills that do one of these things. */
export type Habit = { text: string; count: number } & ({ event: string } | { kinds: Effect['kind'][] } | { inflicts: StatusId });

export type FormDef = {
  id: string;
  name: string;
  /** The class it grows from. */
  base: string;
  tier: 'advanced' | 'master' | 'legendary';
  /** The path ends here at once: dearer, but as strong as a Master form. */
  short?: boolean;
  /** Forms it can follow; empty when it comes straight from the class. */
  from: string[];
  habit?: Habit;
  /** Added to those of the forms before it. */
  mods: StatMods;
  unit?: UnitChange;
  /** Takes the place of the class core. */
  core?: SkillDef;
  /** Its own small tree: techniques, then the finisher (`ultimate`), and passives on the side. */
  skills: SkillDef[];
  /** A rule no other form has, in words. */
  rule?: string;
};

/** Evolved forms of the classes that have them; the other classes still use `ClassDef.evolution`. */
export const FORMS: Record<string, FormDef> = Object.fromEntries(
  ([
    // ---- Baker
    {
      id: 'grand_patissier', name: 'Grand Patissier', base: 'baker', tier: 'advanced', from: [],
      habit: { text: 'Use healing skills', count: 12, kinds: ['heal'] },
      mods: { maxHp: 4, move: 1, resist: 1, damage: -1 },
      core: { id: 'fresh_loaf', name: 'Fresh Loaf', effect: { kind: 'heal', amount: 5, range: 3 } },
      skills: [
        { id: 'honey_cake', name: 'Honey Cake', effect: { kind: 'heal', amount: 7, range: 4 } },
        { id: 'royal_banquet', name: 'Royal Banquet', ultimate: true, requires: ['honey_cake'], effect: { kind: 'heal', amount: 10, range: 6, cleanse: true } },
        { id: 'kitchen_medic', name: 'Kitchen Medic', side: true, effect: { kind: 'passive', unit: { aid: 0.3 } } },
      ],
    },
    {
      id: 'oven_guard', name: 'Oven Guard', base: 'baker', tier: 'advanced', from: [],
      habit: { text: 'End your turn next to an ally', count: 15, event: 'end_turn_beside_ally' },
      mods: { maxHp: 4, shove: 2, resist: 1, damage: -1 },
      core: { id: 'hearth_loaf', name: 'Hearth Loaf', effect: { kind: 'heal', amount: 4, range: 3 } },
      skills: [
        { id: 'hot_tray', name: 'Hot Tray', effect: { kind: 'attack', dmg: 5, inflicts: 'burn' } },
        { id: 'brick_oven', name: 'Brick Oven', ultimate: true, requires: ['hot_tray'], effect: { kind: 'attack', dmg: 9, inflicts: 'burn' } },
        { id: 'side_by_side', name: 'Side by Side', side: true, effect: { kind: 'passive', dmg: 3, when: 'beside_ally' } },
      ],
    },
    {
      id: 'feastmaster', name: 'Feastmaster', base: 'baker', tier: 'master', from: ['grand_patissier'],
      mods: { maxHp: 4, move: 1, resist: 1 }, unit: { frail: 1 },
      skills: [
        { id: 'midnight_feast', name: 'Midnight Feast', ultimate: true, effect: { kind: 'heal', amount: 14, range: 7, cleanse: true } },
        { id: 'second_helping', name: 'Second Helping', side: true, effect: { kind: 'passive', unit: { aid: 0.5 } } },
      ],
    },
    {
      id: 'hearthkeeper', name: 'Hearthkeeper', base: 'baker', tier: 'master', from: ['oven_guard'],
      mods: { maxHp: 6, shove: 1, resist: 1 }, unit: { frail: 1 },
      skills: [
        { id: 'open_the_oven', name: 'Open the Oven', ultimate: true, effect: { kind: 'push', dist: 6, dmg: 7 } },
        { id: 'asbestos_hands', name: 'Asbestos Hands', side: true, effect: { kind: 'passive', unit: { immune: ['burn'] } } },
      ],
    },
    {
      id: 'the_long_table', name: 'The Long Table', base: 'baker', tier: 'legendary', from: ['feastmaster', 'hearthkeeper'],
      habit: { text: 'Use healing skills', count: 100, kinds: ['heal'] },
      mods: { maxHp: 4, move: 1 }, unit: { feast: true }, skills: [],
      rule: 'Healing skills also reach every ally next to the target.',
    },
    // ---- Courier
    {
      id: 'windrunner', name: 'Windrunner', base: 'courier', tier: 'advanced', from: [],
      habit: { text: 'Attack from higher ground', count: 8, event: 'high_ground_hit' },
      mods: { move: 1, damage: 1, maxHp: -2 },
      core: { id: 'gale_strike', name: 'Gale Strike', effect: { kind: 'attack', dmg: 5 } },
      skills: [
        { id: 'rooftop_shot', name: 'Rooftop Shot', effect: { kind: 'attack', dmg: 5, range: 5 } },
        { id: 'sonic_delivery', name: 'Sonic Delivery', ultimate: true, requires: ['rooftop_shot'], effect: { kind: 'attack', dmg: 7, range: 5, inflicts: 'dazed' } },
        { id: 'downhill_run', name: 'Downhill Run', side: true, effect: { kind: 'passive', move: 1 } },
      ],
    },
    {
      id: 'fence_runner', name: 'Fence Runner', base: 'courier', tier: 'advanced', from: [],
      habit: { text: 'Use pulling or slippery floor skills', count: 10, kinds: ['pull', 'mop'] },
      mods: { damage: 1, shove: 1, resist: 1, maxHp: -2 },
      core: { id: 'cheap_shot', name: 'Cheap Shot', effect: { kind: 'attack', dmg: 4, proneMult: 2 } },
      skills: [
        { id: 'grease_trail', name: 'Grease Trail', effect: { kind: 'mop', range: 4 } },
        { id: 'dead_drop', name: 'Dead Drop', ultimate: true, requires: ['grease_trail'], effect: { kind: 'attack', dmg: 8, proneMult: 2 } },
        { id: 'slip_away', name: 'Slip Away', side: true, effect: { kind: 'passive', unit: { immune: ['dazed'] } } },
      ],
    },
    {
      id: 'stormcourier', name: 'Stormcourier', base: 'courier', tier: 'master', from: ['windrunner'],
      mods: { move: 1, damage: 1, resist: 1 }, unit: { frail: 1 },
      skills: [
        { id: 'overnight_express', name: 'Overnight Express', ultimate: true, effect: { kind: 'attack', dmg: 10, range: 6, inflicts: 'dazed' } },
        { id: 'tailwind', name: 'Tailwind', side: true, effect: { kind: 'passive', dmg: 1 } },
      ],
    },
    {
      id: 'kingpin', name: 'Kingpin', base: 'courier', tier: 'master', from: ['fence_runner'],
      mods: { damage: 2, shove: 1 }, unit: { frail: 1 },
      skills: [
        { id: 'contraband', name: 'Contraband', ultimate: true, effect: { kind: 'attack', dmg: 11, proneMult: 2 } },
        { id: 'no_witnesses', name: 'No Witnesses', side: true, effect: { kind: 'passive', dmg: 3, when: 'wounded' } },
      ],
    },
    // ---- Juggernaut
    {
      id: 'dreadnought', name: 'Dreadnought', base: 'juggernaut', tier: 'advanced', short: true, from: [],
      habit: { text: 'Use pushing skills', count: 15, kinds: ['push'] },
      mods: { maxHp: 8, damage: 2, shove: 2, move: -1 }, unit: { frail: 1 },
      core: { id: 'colossus_slam', name: 'Colossus Slam', effect: { kind: 'push', dist: 3, dmg: 5 } },
      skills: [
        { id: 'shockwave', name: 'Shockwave', effect: { kind: 'attack', dmg: 6, inflicts: 'dazed' } },
        { id: 'cataclysm_slam', name: 'Cataclysm Slam', requires: ['shockwave'], effect: { kind: 'push', dist: 5, dmg: 6 } },
        { id: 'world_breaker', name: 'World Breaker', ultimate: true, requires: ['cataclysm_slam'], effect: { kind: 'push', dist: 7, dmg: 8 } },
        { id: 'walking_fortress', name: 'Walking Fortress', side: true, effect: { kind: 'passive', hp: 6 } },
        { id: 'unstoppable', name: 'Unstoppable', side: true, requires: ['walking_fortress'], effect: { kind: 'passive', unit: { immune: ['dazed'] } } },
      ],
    },
    {
      id: 'reactor_titan', name: 'Reactor Titan', base: 'juggernaut', tier: 'advanced', short: true, from: [],
      habit: { text: 'Use skills that set things on fire', count: 15, inflicts: 'burn' },
      mods: { maxHp: 6, damage: 2, resist: 2, throwBonus: 1, move: -1 }, unit: { frail: 1 },
      core: { id: 'reactor_fist', name: 'Reactor Fist', effect: { kind: 'push', dist: 2, dmg: 5 } },
      skills: [
        { id: 'slag_lob', name: 'Slag Lob', effect: { kind: 'attack', dmg: 6, range: 3, inflicts: 'burn' } },
        { id: 'core_vent', name: 'Core Vent', requires: ['slag_lob'], effect: { kind: 'attack', dmg: 8, inflicts: 'burn' } },
        { id: 'supernova', name: 'Supernova', ultimate: true, requires: ['core_vent'], effect: { kind: 'attack', dmg: 11, range: 2, inflicts: 'burn' } },
        { id: 'coolant_loop', name: 'Coolant Loop', side: true, effect: { kind: 'passive', unit: { immune: ['burn'] } } },
        { id: 'critical_mass', name: 'Critical Mass', side: true, requires: ['coolant_loop'], effect: { kind: 'passive', dmg: 3, when: 'wounded' } },
      ],
    },
  ] as FormDef[]).map((f) => [f.id, f]),
);
