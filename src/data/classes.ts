import type { ClassDef, SkillDef } from '../core/classes';

// Each tree: start skill(s), a middle skill, one fork (branch a / branch b), and one ultimate that needs a branch skill.
export const CLASSES: Record<string, ClassDef> = {
  civilian: {
    id: 'civilian',
    unlock: { event: 'start', count: 0 },
    weakness: 'Tidak punya keahlian',
    skills: [
      { id: 'strike', name: 'Pukul', start: true, effect: { kind: 'attack', dmg: 3 } },
      { id: 'shove', name: 'Dorong', start: true, effect: { kind: 'push', dist: 1 } },
      { id: 'grit', name: 'Nekat', requires: ['strike', 'shove'], effect: { kind: 'passive', hp: 2 } },
      { id: 'kick', name: 'Tendang', branch: 'a', requires: ['grit'], effect: { kind: 'push', dist: 2, dmg: 1 } },
      { id: 'improvise', name: 'Asal Lempar', branch: 'b', requires: ['grit'], effect: { kind: 'throw' } },
      { id: 'mob_rage', name: 'Amuk Warga', ultimate: true, requiresAny: ['kick', 'improvise'], effect: { kind: 'attack', dmg: 6 } },
    ],
  },
  fisherman: {
    id: 'fisherman',
    unlock: { event: 'attack_beside_water', count: 3 },
    weakness: 'Lemah dari jarak dekat',
    skills: [
      { id: 'hook', name: 'Kail', start: true, effect: { kind: 'pull', dist: 2, range: 4 } },
      { id: 'rod', name: 'Joran', requires: ['hook'], effect: { kind: 'attack', dmg: 2, range: 3 } },
      { id: 'longcast', name: 'Lempar Jauh', branch: 'a', requires: ['rod'], effect: { kind: 'pull', dist: 3, range: 6 } },
      { id: 'gaff', name: 'Gancu', branch: 'b', requires: ['rod'], effect: { kind: 'attack', dmg: 4 } },
      { id: 'big_catch', name: 'Tangkapan Besar', ultimate: true, requiresAny: ['longcast', 'gaff'], effect: { kind: 'pull', dist: 5, range: 7 } },
    ],
  },
  janitor: {
    id: 'janitor',
    unlock: { event: 'turn_on_dirty', count: 3 },
    weakness: 'Damage kecil',
    mods: { damage: -1 },
    skills: [
      { id: 'mop', name: 'Pel', start: true, effect: { kind: 'mop', range: 2 } },
      { id: 'sweep', name: 'Sapu', requires: ['mop'], effect: { kind: 'push', dist: 1, dmg: 1 } },
      { id: 'wet_floor', name: 'Awas Licin', branch: 'a', requires: ['sweep'], effect: { kind: 'mop', range: 4 } },
      { id: 'plunger', name: 'Pompa Sedot', branch: 'b', requires: ['sweep'], effect: { kind: 'pull', dist: 2, range: 3 } },
      { id: 'big_clean', name: 'Bersih Total', ultimate: true, requiresAny: ['wet_floor', 'plunger'], effect: { kind: 'push', dist: 3, dmg: 2 } },
    ],
  },
  butcher: {
    id: 'butcher',
    unlock: { event: 'final_blow', count: 3 },
    weakness: 'Gerak lambat',
    mods: { move: -1 },
    skills: [
      { id: 'cleave', name: 'Cincang', start: true, effect: { kind: 'attack', dmg: 3, proneMult: 2 } },
      { id: 'tenderize', name: 'Empukkan', requires: ['cleave'], effect: { kind: 'push', dist: 1, dmg: 2 } },
      { id: 'meat_hook', name: 'Kait Daging', branch: 'a', requires: ['tenderize'], effect: { kind: 'pull', dist: 2, range: 3 } },
      { id: 'heavy_swing', name: 'Ayun Berat', branch: 'b', requires: ['tenderize'], effect: { kind: 'attack', dmg: 5, proneMult: 2 } },
      { id: 'finale', name: 'Pemotongan Akhir', ultimate: true, requiresAny: ['meat_hook', 'heavy_swing'], effect: { kind: 'attack', dmg: 7, proneMult: 2 } },
    ],
  },
  plumber: {
    id: 'plumber',
    unlock: { event: 'use_well', count: 2 },
    weakness: 'Butuh sumber air',
    skills: [
      { id: 'channel', name: 'Alirkan', start: true, effect: { kind: 'channel', range: 3 } },
      { id: 'wrench', name: 'Kunci Inggris', requires: ['channel'], effect: { kind: 'attack', dmg: 3 } },
      { id: 'burst_pipe', name: 'Pipa Bocor', branch: 'a', requires: ['wrench'], effect: { kind: 'channel', range: 5 } },
      { id: 'pipe_swing', name: 'Ayun Pipa', branch: 'b', requires: ['wrench'], effect: { kind: 'push', dist: 2, dmg: 2 } },
      { id: 'flood', name: 'Banjir Bandang', ultimate: true, requiresAny: ['burst_pipe', 'pipe_swing'], effect: { kind: 'channel', range: 7 } },
    ],
  },
};

export const SKILLS: Record<string, SkillDef> = Object.fromEntries(
  Object.values(CLASSES).flatMap((c) => c.skills.map((s) => [s.id, s])),
);
