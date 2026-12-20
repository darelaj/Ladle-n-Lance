import type { StatMods } from '../core/types';

export type RelicDef = {
  id: string;
  name: string;
  desc: string;
  mods?: StatMods;
  wallSlamBonus?: number;
  koHeal?: number;
  extraClassPoints?: number;
  coinMult?: number;
  pantry?: number;
};

export const RELICS: Record<string, RelicDef> = Object.fromEntries(
  ([
    { id: 'iron_bumper', name: 'Iron Bumper', desc: 'Wall Slam deals +2 extra damage.', wallSlamBonus: 2 },
    { id: 'hydraulic_lever', name: 'Hydraulic Lever', desc: 'All pushes and pulls go +1 tile further.', mods: { shove: 1 } },
    { id: 'vampiric_ladle', name: 'Vampiric Ladle', desc: 'Attacker heals +2 HP when defeating an enemy.', koHeal: 2 },
    { id: 'scholars_bell', name: "Scholar's Bell", desc: 'Survivors gain 1 Class Point per fight won.', extraClassPoints: 1 },
    { id: 'merchants_ledger', name: "Merchant's Ledger", desc: '+30% coins earned from combats and chests.', coinMult: 0.3 },
    { id: 'spiked_soles', name: 'Spiked Soles', desc: 'Entire party gains +1 Move.', mods: { move: 1 } },
    { id: 'asbestos_cloak', name: 'Asbestos Cloak', desc: 'Entire party gains +1 Status Guard and +2 Max HP.', mods: { maxHp: 2, resist: 1 } },
    { id: 'spice_rack', name: 'Spice Rack', desc: 'The pantry holds 2 more ingredients.', pantry: 2 },
    { id: 'ember_core', name: 'Ember Core', desc: 'Entire party deals +1 Damage.', mods: { damage: 1 } },
  ] as RelicDef[]).map((r) => [r.id, r]),
);
