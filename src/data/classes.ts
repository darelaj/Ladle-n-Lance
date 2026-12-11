import type { ClassDef, SkillDef } from '../core/classes';

// Each tree: start skill(s), a middle skill, a fork into branches a / b / c (only one may be taken), one ultimate that needs
// a branch skill, and a side passive off the start. A run only gives about three points, so branches stay one skill deep.
export const CLASSES: Record<string, ClassDef> = {
  civilian: {
    id: 'civilian',
    unlock: { event: 'start', count: 0 },
    weakness: 'No real skills',
    skills: [
      { id: 'strike', name: 'Punch', start: true, effect: { kind: 'attack', dmg: 3 } },
      { id: 'shove', name: 'Shove', start: true, effect: { kind: 'push', dist: 1 } },
      { id: 'grit', name: 'Grit', requires: ['strike', 'shove'], effect: { kind: 'passive', hp: 2 } },
      { id: 'kick', name: 'Kick', branch: 'a', requires: ['grit'], effect: { kind: 'push', dist: 2, dmg: 1 } },
      { id: 'improvise', name: 'Improvise', branch: 'b', requires: ['grit'], effect: { kind: 'throw' } },
      { id: 'grab', name: 'Grab', branch: 'c', requires: ['grit'], effect: { kind: 'pull', dist: 2, range: 3 } },
      { id: 'mob_rage', name: 'Mob Rage', ultimate: true, requiresAny: ['kick', 'improvise', 'grab'], effect: { kind: 'attack', dmg: 6 } },
      { id: 'jog', name: 'Jog', requires: ['shove'], effect: { kind: 'passive', move: 1 } },
    ],
  },
  fisherman: {
    id: 'fisherman',
    unlock: { event: 'attack_beside_water', count: 3 },
    weakness: 'Weak up close',
    skills: [
      { id: 'hook', name: 'Hook', start: true, effect: { kind: 'pull', dist: 2, range: 4 } },
      { id: 'rod', name: 'Rod', requires: ['hook'], effect: { kind: 'attack', dmg: 2, range: 3 } },
      { id: 'longcast', name: 'Long Cast', branch: 'a', requires: ['rod'], effect: { kind: 'pull', dist: 3, range: 6 } },
      { id: 'gaff', name: 'Gaff', branch: 'b', requires: ['rod'], effect: { kind: 'attack', dmg: 4 } },
      { id: 'fish_oil', name: 'Fish Oil', branch: 'c', requires: ['rod'], effect: { kind: 'mop', range: 3 } },
      { id: 'big_catch', name: 'Big Catch', ultimate: true, requiresAny: ['longcast', 'gaff', 'fish_oil'], effect: { kind: 'pull', dist: 5, range: 7 } },
      { id: 'sea_legs', name: 'Sea Legs', requires: ['hook'], effect: { kind: 'passive', hp: 3 } },
    ],
  },
  janitor: {
    id: 'janitor',
    unlock: { event: 'turn_on_dirty', count: 3 },
    weakness: 'Low damage',
    mods: { damage: -1 },
    skills: [
      { id: 'mop', name: 'Mop', start: true, effect: { kind: 'mop', range: 2 } },
      { id: 'sweep', name: 'Sweep', requires: ['mop'], effect: { kind: 'push', dist: 1, dmg: 1 } },
      { id: 'wet_floor', name: 'Wet Floor', branch: 'a', requires: ['sweep'], effect: { kind: 'mop', range: 4 } },
      { id: 'plunger', name: 'Plunger', branch: 'b', requires: ['sweep'], effect: { kind: 'pull', dist: 2, range: 3 } },
      { id: 'bleach', name: 'Bleach Splash', branch: 'c', requires: ['sweep'], effect: { kind: 'attack', dmg: 4, range: 2 } },
      { id: 'big_clean', name: 'Big Clean', ultimate: true, requiresAny: ['wet_floor', 'plunger', 'bleach'], effect: { kind: 'push', dist: 3, dmg: 2 } },
      { id: 'soft_soles', name: 'Soft Soles', requires: ['mop'], effect: { kind: 'passive', move: 1 } },
    ],
  },
  butcher: {
    id: 'butcher',
    unlock: { event: 'final_blow', count: 3 },
    weakness: 'Slow mover',
    mods: { move: -1 },
    skills: [
      { id: 'cleave', name: 'Cleave', start: true, effect: { kind: 'attack', dmg: 3, proneMult: 2 } },
      { id: 'tenderize', name: 'Tenderize', requires: ['cleave'], effect: { kind: 'push', dist: 1, dmg: 2 } },
      { id: 'meat_hook', name: 'Meat Hook', branch: 'a', requires: ['tenderize'], effect: { kind: 'pull', dist: 2, range: 3 } },
      { id: 'heavy_swing', name: 'Heavy Swing', branch: 'b', requires: ['tenderize'], effect: { kind: 'attack', dmg: 5, proneMult: 2 } },
      { id: 'knife_toss', name: 'Knife Toss', branch: 'c', requires: ['tenderize'], effect: { kind: 'attack', dmg: 3, range: 3 } },
      { id: 'finale', name: 'Grand Finale', ultimate: true, requiresAny: ['meat_hook', 'heavy_swing', 'knife_toss'], effect: { kind: 'attack', dmg: 7, proneMult: 2 } },
      { id: 'thick_skin', name: 'Thick Skin', requires: ['cleave'], effect: { kind: 'passive', hp: 3 } },
    ],
  },
  plumber: {
    id: 'plumber',
    unlock: { event: 'use_well', count: 2 },
    weakness: 'Needs a water source',
    skills: [
      { id: 'channel', name: 'Channel', start: true, effect: { kind: 'channel', range: 3 } },
      { id: 'wrench', name: 'Wrench', requires: ['channel'], effect: { kind: 'attack', dmg: 3 } },
      { id: 'burst_pipe', name: 'Burst Pipe', branch: 'a', requires: ['wrench'], effect: { kind: 'channel', range: 5 } },
      { id: 'pipe_swing', name: 'Pipe Swing', branch: 'b', requires: ['wrench'], effect: { kind: 'push', dist: 2, dmg: 2 } },
      { id: 'suction', name: 'Suction', branch: 'c', requires: ['wrench'], effect: { kind: 'pull', dist: 3, range: 4 } },
      { id: 'flood', name: 'Flood', ultimate: true, requiresAny: ['burst_pipe', 'pipe_swing', 'suction'], effect: { kind: 'channel', range: 7 } },
      { id: 'tool_belt', name: 'Tool Belt', requires: ['channel'], effect: { kind: 'passive', dmg: 1 } },
    ],
  },
};

export const SKILLS: Record<string, SkillDef> = Object.fromEntries(
  Object.values(CLASSES).flatMap((c) => c.skills.map((s) => [s.id, s])),
);
