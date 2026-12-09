import type { GearSlot } from '../core/character';
import type { StatMods } from '../core/types';

/** `bonus` is added on top of `mods` when the wearer's class is `fits`. */
export type GearDef = { id: string; name: string; slot: GearSlot; mods: StatMods; fits?: string; bonus?: StatMods };

export const GEAR: Record<string, GearDef> = Object.fromEntries(
  ([
    { id: 'frying_pan', name: 'Wajan', slot: 'tool', mods: { reflect: true }, fits: 'civilian', bonus: { maxHp: 2 } },
    { id: 'mop_handle', name: 'Gagang Pel', slot: 'tool', mods: { shove: 1 }, fits: 'janitor', bonus: { damage: 1 } },
    { id: 'fishing_rod', name: 'Joran Tua', slot: 'tool', mods: { throwBonus: 1 }, fits: 'fisherman', bonus: { shove: 1 } },
    { id: 'cleaver', name: 'Golok', slot: 'tool', mods: { damage: 1 }, fits: 'butcher', bonus: { damage: 1 } },
    { id: 'wrench', name: 'Kunci Inggris', slot: 'tool', mods: { damage: 1 }, fits: 'plumber', bonus: { throwBonus: 1 } },
    { id: 'apron', name: 'Celemek', slot: 'clothes', mods: { maxHp: 2 }, fits: 'butcher', bonus: { maxHp: 2 } },
    { id: 'rubber_boots', name: 'Sepatu Karet', slot: 'clothes', mods: { resist: 1 }, fits: 'fisherman', bonus: { resist: 1 } },
    { id: 'overalls', name: 'Baju Montir', slot: 'clothes', mods: { maxHp: 1 }, fits: 'plumber', bonus: { maxHp: 2 } },
    { id: 'lucky_coin', name: 'Koin Hoki', slot: 'charm', mods: { resist: 1 } },
    { id: 'rabbit_foot', name: 'Kaki Kelinci', slot: 'charm', mods: { maxHp: 1 }, fits: 'civilian', bonus: { maxHp: 1 } },
  ] as GearDef[]).map((g) => [g.id, g]),
);
