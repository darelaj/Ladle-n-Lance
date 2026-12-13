import type { SkillDef } from '../core/classes';
import type { Effect } from '../core/skillfx';
import type { StatMods, StatusId, UnitChange } from '../core/types';

/** Something done often enough over all runs: an event in fights, or uses of skills that do one of these things. */
export type Habit = { text: string; count: number } & ({ event: string } | { kinds: Effect['kind'][] } | { inflicts: StatusId } | { ranged: true });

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

/** Evolved forms of every class but Civilian, which has the single `ClassDef.evolution`. A class's first form takes over old saves. */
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
      mods: { maxHp: 4, move: 1 }, unit: { rule: 'feast' }, skills: [],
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
    // ---- Fisherman
    {
      id: 'sea_captain', name: 'Sea Captain', base: 'fisherman', tier: 'advanced', from: [],
      habit: { text: 'Use pulling skills', count: 12, kinds: ['pull'] },
      mods: { maxHp: 2, shove: 1, damage: 1, resist: 1 }, unit: { frail: 1 },
      core: { id: 'barbed_hook', name: 'Barbed Hook', effect: { kind: 'pull', dist: 3, range: 5 } },
      skills: [
        { id: 'boarding_shot', name: 'Boarding Shot', effect: { kind: 'attack', dmg: 4, range: 5 } },
        { id: 'kraken_haul', name: 'Kraken Haul', ultimate: true, requires: ['boarding_shot'], effect: { kind: 'pull', dist: 6, range: 8 } },
        { id: 'salt_in_the_blood', name: 'Salt in the Blood', side: true, effect: { kind: 'passive', dmg: 2, when: 'beside_water' } },
      ],
    },
    {
      id: 'netmaster', name: 'Netmaster', base: 'fisherman', tier: 'advanced', from: [],
      habit: { text: 'Attack while next to water', count: 10, event: 'attack_beside_water' },
      mods: { maxHp: 4, resist: 2, shove: 1 }, unit: { frail: 1 },
      core: { id: 'weighted_hook', name: 'Weighted Hook', effect: { kind: 'pull', dist: 2, range: 6 } },
      skills: [
        { id: 'drag_net', name: 'Drag Net', effect: { kind: 'attack', dmg: 2, range: 4, inflicts: 'dazed' } },
        { id: 'full_catch', name: 'Full Catch', ultimate: true, requires: ['drag_net'], effect: { kind: 'attack', dmg: 6, range: 5, inflicts: 'dazed' } },
        { id: 'sea_stride', name: 'Sea Stride', side: true, effect: { kind: 'passive', hp: 4 } },
      ],
    },
    {
      id: 'leviathan_hunter', name: 'Leviathan Hunter', base: 'fisherman', tier: 'master', from: ['sea_captain'],
      mods: { maxHp: 2, damage: 2 }, unit: { frail: 1 },
      skills: [
        { id: 'whalebone_harpoon', name: 'Whalebone Harpoon', ultimate: true, effect: { kind: 'attack', dmg: 9, range: 6 } },
        { id: 'cornered_whaler', name: 'Cornered Whaler', side: true, effect: { kind: 'passive', dmg: 3, when: 'wounded' } },
      ],
    },
    {
      id: 'harbor_warden', name: 'Harbor Warden', base: 'fisherman', tier: 'master', from: ['netmaster'],
      mods: { maxHp: 4, resist: 1, shove: 2 }, unit: { frail: 1 },
      skills: [
        { id: 'drydock', name: 'Drydock', ultimate: true, effect: { kind: 'attack', dmg: 8, range: 6, inflicts: 'dazed' } },
        { id: 'net_wall', name: 'Net Wall', side: true, effect: { kind: 'passive', dmg: 2, when: 'beside_ally' } },
      ],
    },
    {
      id: 'the_old_tide', name: 'The Old Tide', base: 'fisherman', tier: 'legendary', from: ['leviathan_hunter', 'harbor_warden'],
      habit: { text: 'Use pulling skills', count: 100, kinds: ['pull'] },
      mods: { shove: 1, damage: 1, maxHp: 2 }, unit: { rule: 'flood' },
      skills: [],
      rule: 'Where an enemy stops after you pull it, the tile turns to water.',
    },
    // ---- Butcher
    {
      id: 'executioner', name: 'Executioner', base: 'butcher', tier: 'advanced', from: [],
      habit: { text: 'Land the final blow on enemies', count: 10, event: 'final_blow' },
      mods: { maxHp: 4, damage: 1, resist: 1, move: -1 },
      core: { id: 'headsmans_cleave', name: 'Headsman\'s Cleave', effect: { kind: 'attack', dmg: 5, proneMult: 2 } },
      skills: [
        { id: 'drag_to_the_block', name: 'Drag to the Block', effect: { kind: 'pull', dist: 3, range: 4 } },
        { id: 'guillotine', name: 'Guillotine', ultimate: true, requires: ['drag_to_the_block'], effect: { kind: 'attack', dmg: 8, proneMult: 2 } },
        { id: 'cold_blood', name: 'Cold Blood', side: true, effect: { kind: 'passive', dmg: 3, when: 'wounded' } },
      ],
    },
    {
      id: 'knife_juggler', name: 'Knife Juggler', base: 'butcher', tier: 'advanced', from: [],
      habit: { text: 'Use ranged attack skills', count: 12, ranged: true },
      mods: { maxHp: 4, damage: 1, throwBonus: 1, move: -1 },
      core: { id: 'boning_knife', name: 'Boning Knife', effect: { kind: 'attack', dmg: 4, range: 3 } },
      skills: [
        { id: 'fan_of_knives', name: 'Fan of Knives', effect: { kind: 'attack', dmg: 5, range: 4 } },
        { id: 'full_rack', name: 'Full Rack', ultimate: true, requires: ['fan_of_knives'], effect: { kind: 'attack', dmg: 8, range: 5 } },
        { id: 'steady_hand', name: 'Steady Hand', side: true, effect: { kind: 'passive', dmg: 1 } },
      ],
    },
    {
      id: 'slaughterlord', name: 'Slaughterlord', base: 'butcher', tier: 'master', from: ['executioner'],
      mods: { damage: 2, maxHp: 2 }, unit: { frail: 1 },
      skills: [
        { id: 'last_course', name: 'Last Course', ultimate: true, effect: { kind: 'attack', dmg: 11, proneMult: 2 } },
        { id: 'red_apron', name: 'Red Apron', side: true, effect: { kind: 'passive', hp: 5 } },
      ],
    },
    {
      id: 'blade_maestro', name: 'Blade Maestro', base: 'butcher', tier: 'master', from: ['knife_juggler'],
      mods: { damage: 2, resist: 1 }, unit: { frail: 1 },
      skills: [
        { id: 'thousand_cuts', name: 'Thousand Cuts', ultimate: true, effect: { kind: 'attack', dmg: 10, range: 6 } },
        { id: 'encore', name: 'Encore', side: true, effect: { kind: 'passive', dmg: 3, when: 'wounded' } },
      ],
    },
    {
      id: 'the_red_table', name: 'The Red Table', base: 'butcher', tier: 'legendary', from: ['slaughterlord', 'blade_maestro'],
      habit: { text: 'Land the final blow on enemies', count: 60, event: 'final_blow' },
      mods: { damage: 1, maxHp: 4 }, unit: { rule: 'encore' },
      skills: [],
      rule: 'Once per turn, defeating an enemy gives your action back.',
    },
    // ---- Smith
    {
      id: 'forgemaster', name: 'Forgemaster', base: 'smith', tier: 'advanced', from: [],
      habit: { text: 'Use skills that set things on fire', count: 8, inflicts: 'burn' },
      mods: { maxHp: 4, shove: 1, damage: 1, move: -1 },
      core: { id: 'glowing_bash', name: 'Glowing Bash', effect: { kind: 'push', dist: 3, dmg: 3 } },
      skills: [
        { id: 'quench', name: 'Quench', effect: { kind: 'attack', dmg: 6, inflicts: 'dazed' } },
        { id: 'volcanic_anvil', name: 'Volcanic Anvil', ultimate: true, requires: ['quench'], effect: { kind: 'attack', dmg: 8, range: 3, inflicts: 'burn' } },
        { id: 'forge_heart', name: 'Forge Heart', side: true, effect: { kind: 'passive', unit: { immune: ['burn'] } } },
      ],
    },
    {
      id: 'bulwark', name: 'Bulwark', base: 'smith', tier: 'advanced', from: [],
      habit: { text: 'Use pushing skills', count: 12, kinds: ['push'] },
      mods: { maxHp: 6, resist: 2, move: -1 },
      core: { id: 'shield_bash', name: 'Shield Bash', effect: { kind: 'push', dist: 3, dmg: 2 } },
      skills: [
        { id: 'chain_hoist', name: 'Chain Hoist', effect: { kind: 'pull', dist: 3, range: 4 } },
        { id: 'gatecrasher', name: 'Gatecrasher', ultimate: true, requires: ['chain_hoist'], effect: { kind: 'push', dist: 6, dmg: 6 } },
        { id: 'hold_the_line', name: 'Hold the Line', side: true, effect: { kind: 'passive', dmg: 3, when: 'beside_ally' } },
      ],
    },
    {
      id: 'runesmith', name: 'Runesmith', base: 'smith', tier: 'master', from: ['forgemaster'],
      mods: { maxHp: 4, damage: 1, shove: 1 }, unit: { frail: 1 },
      skills: [
        { id: 'heart_of_the_forge', name: 'Heart of the Forge', ultimate: true, effect: { kind: 'attack', dmg: 11, range: 3, inflicts: 'burn' } },
        { id: 'tempered_soul', name: 'Tempered Soul', side: true, effect: { kind: 'passive', dmg: 3, when: 'wounded' } },
      ],
    },
    {
      id: 'iron_citadel', name: 'Iron Citadel', base: 'smith', tier: 'master', from: ['bulwark'],
      mods: { maxHp: 6, resist: 1, shove: 1 }, unit: { frail: 1 },
      skills: [
        { id: 'falling_gate', name: 'Falling Gate', ultimate: true, effect: { kind: 'push', dist: 7, dmg: 8 } },
        { id: 'polished_plate', name: 'Polished Plate', side: true, effect: { kind: 'passive', unit: { reflect: true } } },
      ],
    },
    {
      id: 'the_first_hammer', name: 'The First Hammer', base: 'smith', tier: 'legendary', from: ['runesmith', 'iron_citadel'],
      habit: { text: 'Use pushing skills', count: 100, kinds: ['push'] },
      mods: { maxHp: 4, shove: 2 }, unit: { rule: 'stun' },
      skills: [],
      rule: 'Enemies you slam into a wall are dazed too.',
    },
    // ---- Janitor
    {
      id: 'hazmat_chief', name: 'Hazmat Chief', base: 'janitor', tier: 'advanced', from: [],
      habit: { text: 'End your turn on a dirty tile', count: 10, event: 'turn_on_dirty' },
      mods: { maxHp: 4, resist: 2, shove: 1, damage: -1 },
      core: { id: 'caustic_mop', name: 'Caustic Mop', effect: { kind: 'mop', range: 4 } },
      skills: [
        { id: 'fume_cloud', name: 'Fume Cloud', effect: { kind: 'attack', dmg: 4, range: 4, inflicts: 'poison' } },
        { id: 'toxic_deluge', name: 'Toxic Deluge', ultimate: true, requires: ['fume_cloud'], effect: { kind: 'attack', dmg: 6, range: 4, inflicts: 'poison' } },
        { id: 'sealed_suit', name: 'Sealed Suit', side: true, effect: { kind: 'passive', unit: { immune: ['poison'] } } },
      ],
    },
    {
      id: 'head_custodian', name: 'Head Custodian', base: 'janitor', tier: 'advanced', from: [],
      habit: { text: 'Use pushing skills', count: 12, kinds: ['push'] },
      mods: { maxHp: 2, shove: 2, move: 1, damage: -1 },
      core: { id: 'wax_coat', name: 'Wax Coat', effect: { kind: 'mop', range: 3 } },
      skills: [
        { id: 'broom_charge', name: 'Broom Charge', effect: { kind: 'push', dist: 4, dmg: 3 } },
        { id: 'clean_sweep', name: 'Clean Sweep', ultimate: true, requires: ['broom_charge'], effect: { kind: 'push', dist: 6, dmg: 4 } },
        { id: 'waxed_soles', name: 'Waxed Soles', side: true, effect: { kind: 'passive', move: 1 } },
      ],
    },
    {
      id: 'plague_warden', name: 'Plague Warden', base: 'janitor', tier: 'master', from: ['hazmat_chief'],
      mods: { maxHp: 4, resist: 1, move: 1 }, unit: { frail: 1 },
      skills: [
        { id: 'black_bucket', name: 'Black Bucket', ultimate: true, effect: { kind: 'attack', dmg: 10, range: 4, inflicts: 'poison' } },
        { id: 'breeding_ground', name: 'Breeding Ground', side: true, effect: { kind: 'passive', hp: 5 } },
      ],
    },
    {
      id: 'master_of_keys', name: 'Master of Keys', base: 'janitor', tier: 'master', from: ['head_custodian'],
      mods: { maxHp: 2, shove: 2, move: 1 }, unit: { frail: 1 },
      skills: [
        { id: 'lock_up', name: 'Lock-Up', ultimate: true, effect: { kind: 'push', dist: 7, dmg: 7 } },
        { id: 'firm_footing', name: 'Firm Footing', side: true, effect: { kind: 'passive', unit: { immune: ['dazed'] } } },
      ],
    },
    // ---- Plumber
    {
      id: 'hydromancer', name: 'Hydromancer', base: 'plumber', tier: 'advanced', from: [],
      habit: { text: 'Use flooding skills', count: 12, kinds: ['channel'] },
      mods: { maxHp: 2, shove: 1, resist: 1, move: 1, damage: -1 },
      core: { id: 'high_pressure', name: 'High Pressure', effect: { kind: 'channel', range: 5 } },
      skills: [
        { id: 'undertow', name: 'Undertow', effect: { kind: 'pull', dist: 4, range: 5 } },
        { id: 'tidal_surge', name: 'Tidal Surge', ultimate: true, requires: ['undertow'], effect: { kind: 'push', dist: 5, dmg: 4 } },
        { id: 'wet_work', name: 'Wet Work', side: true, effect: { kind: 'passive', dmg: 3, when: 'beside_water' } },
      ],
    },
    {
      id: 'well_keeper', name: 'Well Keeper', base: 'plumber', tier: 'advanced', from: [],
      habit: { text: 'Drink from a well', count: 8, event: 'use_well' },
      mods: { maxHp: 6, resist: 2, damage: -1 },
      core: { id: 'spring_line', name: 'Spring Line', effect: { kind: 'channel', range: 4 } },
      skills: [
        { id: 'fresh_draught', name: 'Fresh Draught', effect: { kind: 'heal', amount: 6, range: 3, cleanse: true } },
        { id: 'spring_eternal', name: 'Spring Eternal', ultimate: true, requires: ['fresh_draught'], effect: { kind: 'heal', amount: 9, range: 5, cleanse: true } },
        { id: 'well_of_plenty', name: 'Well of Plenty', side: true, effect: { kind: 'passive', unit: { wellBonus: 4 } } },
      ],
    },
    {
      id: 'floodbringer', name: 'Floodbringer', base: 'plumber', tier: 'master', from: ['hydromancer'],
      mods: { maxHp: 2, shove: 2, move: 1, damage: -1 },
      skills: [
        { id: 'deluge', name: 'Deluge', ultimate: true, effect: { kind: 'push', dist: 7, dmg: 8 } },
        { id: 'rising_river', name: 'Rising River', side: true, effect: { kind: 'passive', hp: 5 } },
      ],
    },
    {
      id: 'oasis_sage', name: 'Oasis Sage', base: 'plumber', tier: 'master', from: ['well_keeper'],
      mods: { maxHp: 6, resist: 2, damage: -1 },
      skills: [
        { id: 'living_spring', name: 'Living Spring', ultimate: true, effect: { kind: 'heal', amount: 13, range: 6, cleanse: true } },
        { id: 'pure_blood', name: 'Pure Blood', side: true, effect: { kind: 'passive', unit: { immune: ['poison', 'burn'] } } },
      ],
    },
    // ---- Apothecary
    {
      id: 'grand_alchemist', name: 'Grand Alchemist', base: 'apothecary', tier: 'advanced', from: [],
      habit: { text: 'Use skills that set things on fire', count: 10, inflicts: 'burn' },
      mods: { damage: 1, resist: 1, throwBonus: 1, maxHp: -2 },
      core: { id: 'volatile_vial', name: 'Volatile Vial', effect: { kind: 'attack', dmg: 3, range: 4, inflicts: 'burn' } },
      skills: [
        { id: 'flash_powder', name: 'Flash Powder', effect: { kind: 'attack', dmg: 4, range: 4, inflicts: 'dazed' } },
        { id: 'philosopher_fire', name: 'Philosopher Fire', ultimate: true, requires: ['flash_powder'], effect: { kind: 'attack', dmg: 7, range: 5, inflicts: 'burn' } },
        { id: 'flameward', name: 'Flameward', side: true, effect: { kind: 'passive', unit: { immune: ['burn'] } } },
      ],
    },
    {
      id: 'plague_doctor', name: 'Plague Doctor', base: 'apothecary', tier: 'advanced', from: [],
      habit: { text: 'Use poisoning skills', count: 10, inflicts: 'poison' },
      mods: { resist: 2, move: 1, maxHp: -2 },
      core: { id: 'festering_vial', name: 'Festering Vial', effect: { kind: 'attack', dmg: 3, range: 4, inflicts: 'poison' } },
      skills: [
        { id: 'antidote', name: 'Antidote', effect: { kind: 'heal', amount: 5, range: 4, cleanse: true } },
        { id: 'black_vial', name: 'Black Vial', ultimate: true, requires: ['antidote'], effect: { kind: 'attack', dmg: 8, range: 5, inflicts: 'poison' } },
        { id: 'beaked_mask', name: 'Beaked Mask', side: true, effect: { kind: 'passive', unit: { immune: ['poison'] } } },
      ],
    },
    {
      id: 'philosopher', name: 'Philosopher', base: 'apothecary', tier: 'master', from: ['grand_alchemist'],
      mods: { damage: 2, resist: 1 }, unit: { frail: 1 },
      skills: [
        { id: 'magnum_opus', name: 'Magnum Opus', ultimate: true, effect: { kind: 'attack', dmg: 10, range: 6, inflicts: 'burn' } },
        { id: 'pure_reagents', name: 'Pure Reagents', side: true, effect: { kind: 'passive', dmg: 1 } },
      ],
    },
    {
      id: 'pale_physician', name: 'Pale Physician', base: 'apothecary', tier: 'master', from: ['plague_doctor'],
      mods: { damage: 1, move: 1, resist: 1 }, unit: { frail: 1 },
      skills: [
        { id: 'final_dose', name: 'Final Dose', ultimate: true, effect: { kind: 'attack', dmg: 10, range: 5, inflicts: 'poison' } },
        { id: 'bedside_manner', name: 'Bedside Manner', side: true, effect: { kind: 'passive', unit: { aid: 0.5 } } },
      ],
    },
    // ---- Android
    {
      id: 'prime_android', name: 'Prime Android', base: 'android', tier: 'advanced', short: true, from: [],
      habit: { text: 'Use dazing skills', count: 15, inflicts: 'dazed' },
      mods: { damage: 2, move: 1, resist: 1, shove: 1, throwBonus: 1, maxHp: -2 }, unit: { frail: 1 },
      core: { id: 'pulse_lance', name: 'Pulse Lance', effect: { kind: 'attack', dmg: 4, range: 2 } },
      skills: [
        { id: 'chain_arc', name: 'Chain Arc', effect: { kind: 'attack', dmg: 6, range: 5 } },
        { id: 'singularity_pulse', name: 'Singularity Pulse', requires: ['chain_arc'], effect: { kind: 'attack', dmg: 8, range: 5, inflicts: 'dazed' } },
        { id: 'zero_point', name: 'Zero Point', ultimate: true, requires: ['singularity_pulse'], effect: { kind: 'attack', dmg: 10, range: 6, inflicts: 'dazed' } },
        { id: 'backup_battery', name: 'Backup Battery', side: true, effect: { kind: 'passive', hp: 4 } },
        { id: 'firewall', name: 'Firewall', side: true, requires: ['backup_battery'], effect: { kind: 'passive', unit: { immune: ['dazed'] } } },
      ],
    },
    {
      id: 'caretaker_unit', name: 'Caretaker Unit', base: 'android', tier: 'advanced', short: true, from: [],
      habit: { text: 'Use healing skills', count: 15, kinds: ['heal'] },
      mods: { damage: 1, move: 1, resist: 3, shove: 2, maxHp: -2 }, unit: { frail: 1 },
      core: { id: 'soft_touch', name: 'Soft Touch', effect: { kind: 'attack', dmg: 3, range: 3 } },
      skills: [
        { id: 'nano_swarm', name: 'Nano Swarm', effect: { kind: 'heal', amount: 7, range: 5, cleanse: true } },
        { id: 'tractor_beam', name: 'Tractor Beam', requires: ['nano_swarm'], effect: { kind: 'pull', dist: 4, range: 6 } },
        { id: 'full_restore', name: 'Full Restore', ultimate: true, requires: ['tractor_beam'], effect: { kind: 'heal', amount: 13, range: 6, cleanse: true } },
        { id: 'field_protocol', name: 'Field Protocol', side: true, effect: { kind: 'passive', unit: { aid: 0.5 } } },
        { id: 'clean_room', name: 'Clean Room', side: true, requires: ['field_protocol'], effect: { kind: 'passive', unit: { immune: ['poison'] } } },
      ],
    },
    // ---- Mech
    {
      id: 'siege_mech', name: 'Siege Mech', base: 'mech', tier: 'advanced', short: true, from: [],
      habit: { text: 'Use skills that set things on fire', count: 15, inflicts: 'burn' },
      mods: { maxHp: 6, damage: 2, shove: 2, resist: 1, move: -1 }, unit: { frail: 1 },
      core: { id: 'furnace_clamp', name: 'Furnace Clamp', effect: { kind: 'push', dist: 3, dmg: 4 } },
      skills: [
        { id: 'napalm_arc', name: 'Napalm Arc', effect: { kind: 'attack', dmg: 6, range: 4, inflicts: 'burn' } },
        { id: 'inferno_salvo', name: 'Inferno Salvo', requires: ['napalm_arc'], effect: { kind: 'attack', dmg: 8, range: 4, inflicts: 'burn' } },
        { id: 'scorched_earth', name: 'Scorched Earth', ultimate: true, requires: ['inferno_salvo'], effect: { kind: 'attack', dmg: 11, range: 4, inflicts: 'burn' } },
        { id: 'heat_sink', name: 'Heat Sink', side: true, effect: { kind: 'passive', unit: { immune: ['burn'] } } },
        { id: 'overpressure', name: 'Overpressure', side: true, requires: ['heat_sink'], effect: { kind: 'passive', dmg: 3, when: 'wounded' } },
      ],
    },
    {
      id: 'salvage_rig', name: 'Salvage Rig', base: 'mech', tier: 'advanced', short: true, from: [],
      habit: { text: 'Use pulling skills', count: 15, kinds: ['pull'] },
      mods: { maxHp: 6, damage: 1, shove: 3, resist: 2, move: -1 }, unit: { frail: 1 },
      core: { id: 'crane_clamp', name: 'Crane Clamp', effect: { kind: 'push', dist: 3, dmg: 3 } },
      skills: [
        { id: 'magnet_crane', name: 'Magnet Crane', effect: { kind: 'pull', dist: 5, range: 6 } },
        { id: 'crusher_jaw', name: 'Crusher Jaw', requires: ['magnet_crane'], effect: { kind: 'attack', dmg: 8, proneMult: 2 } },
        { id: 'scrap_press', name: 'Scrap Press', ultimate: true, requires: ['crusher_jaw'], effect: { kind: 'attack', dmg: 11, proneMult: 2 } },
        { id: 'spare_parts', name: 'Spare Parts', side: true, effect: { kind: 'passive', hp: 5 } },
        { id: 'grip_locks', name: 'Grip Locks', side: true, requires: ['spare_parts'], effect: { kind: 'passive', dmg: 3, when: 'beside_ally' } },
      ],
    },
  ] as FormDef[]).map((f) => [f.id, f]),
);
