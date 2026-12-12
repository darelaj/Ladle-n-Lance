import type { GearSlot } from '../core/character';
import type { StatMods } from '../core/types';

/** `bonus` is added on top of `mods` when the wearer's class is `fits`. */
export type GearDef = { id: string; name: string; slot: GearSlot; mods: StatMods; fits?: string; bonus?: StatMods };

export const GEAR: Record<string, GearDef> = Object.fromEntries(
  ([
    { id: 'frying_pan', name: 'Frying Pan', slot: 'tool', mods: { reflect: true }, fits: 'civilian', bonus: { maxHp: 2 } },
    { id: 'mop_handle', name: 'Mop Handle', slot: 'tool', mods: { shove: 1 }, fits: 'janitor', bonus: { damage: 1 } },
    { id: 'fishing_rod', name: 'Old Rod', slot: 'tool', mods: { throwBonus: 1 }, fits: 'fisherman', bonus: { shove: 1 } },
    { id: 'cleaver', name: 'Cleaver', slot: 'tool', mods: { damage: 1 }, fits: 'butcher', bonus: { damage: 1 } },
    { id: 'wrench', name: 'Wrench', slot: 'tool', mods: { damage: 1 }, fits: 'plumber', bonus: { throwBonus: 1 } },
    { id: 'apron', name: 'Apron', slot: 'clothes', mods: { maxHp: 2 }, fits: 'butcher', bonus: { maxHp: 2 } },
    { id: 'rubber_boots', name: 'Rubber Boots', slot: 'clothes', mods: { resist: 1 }, fits: 'fisherman', bonus: { resist: 1 } },
    { id: 'overalls', name: 'Overalls', slot: 'clothes', mods: { maxHp: 1 }, fits: 'plumber', bonus: { maxHp: 2 } },
    { id: 'lucky_coin', name: 'Lucky Coin', slot: 'charm', mods: { resist: 1 } },
    { id: 'rabbit_foot', name: 'Rabbit Foot', slot: 'charm', mods: { maxHp: 1 }, fits: 'civilian', bonus: { maxHp: 1 } },
    { id: 'rolling_pin', name: 'Rolling Pin', slot: 'tool', mods: { shove: 1 }, fits: 'baker', bonus: { maxHp: 2 } },
    { id: 'oven_mitts', name: 'Oven Mitts', slot: 'clothes', mods: { resist: 1 }, fits: 'baker', bonus: { maxHp: 2 } },
    { id: 'mortar', name: 'Mortar', slot: 'tool', mods: { damage: 1 }, fits: 'apothecary', bonus: { throwBonus: 1 } },
    { id: 'herbal_satchel', name: 'Herbal Satchel', slot: 'charm', mods: { resist: 1 }, fits: 'apothecary', bonus: { maxHp: 2 } },
    { id: 'forging_hammer', name: 'Forging Hammer', slot: 'tool', mods: { shove: 1 }, fits: 'smith', bonus: { damage: 1 } },
    { id: 'messenger_cap', name: 'Messenger Cap', slot: 'charm', mods: { move: 1 }, fits: 'courier', bonus: { resist: 1 } },
    { id: 'slag_shield', name: 'Slag Shield', slot: 'clothes', mods: { maxHp: 3, resist: 1 }, fits: 'juggernaut', bonus: { maxHp: 3 } },
    { id: 'tesla_coil', name: 'Tesla Coil', slot: 'charm', mods: { damage: 1 }, fits: 'android', bonus: { resist: 1, throwBonus: 1 } },
  ] as GearDef[]).map((g) => [g.id, g]),
);
