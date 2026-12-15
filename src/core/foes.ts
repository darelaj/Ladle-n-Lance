import { balance } from '../data/balance';
import { ENEMIES } from '../data/enemies';
import type { EnemyDef } from '../data/enemies';
import type { Pos } from './grid';
import type { Unit } from './types';

/** An enemy's numbers at this level, derived from its kind (see balance.foes). */
export function foeStats(def: EnemyDef, level: number, rank?: Unit['rank']) {
  const f = balance.foes;
  const boost = rank ? balance.threat.ranks[rank] : { hp: 1, damage: 0 };
  const n = level - 1;
  // whole percents, so a floor never lands one short
  const grown = (base: number, pct: number) => base + Math.floor((pct * n) / 100);
  const resist = def.resist ? f.resistBonus : 0;
  return {
    hp: Math.round(Math.round((def.hp * (100 + f.hpPct * n)) / 100) * boost.hp),
    str: grown(balance.attackDamage + def.damage + f.str, f.strPct) + boost.damage,
    def: grown(f.def + resist, f.defPct),
    res: grown(f.res + resist, f.resPct),
    spd: grown(2 * def.move - 4, def.move >= f.fastMove ? f.fastSpdPct : f.spdPct),
    dex: grown(f.dex, f.dexPct),
    lck: grown(f.lck, f.lckPct),
    magic: !!def.range && (def.inflicts === 'burn' || def.inflicts === 'poison'),
  };
}

/** A foe ready for a fight: its kind at `level`, a rank's boost, and maiming from its kind or from a rank at the maim tier or higher. */
export function foeUnit(type: string, id: string, pos: Pos, level: number, tier: number, rank?: Unit['rank']): Unit {
  const d = ENEMIES[type];
  const stats = foeStats(d, level, rank);
  return { id, side: 'enemy', rank, level, ...stats, pos: { ...pos }, maxHp: stats.hp, moved: false, acted: false, move: d.move, type: d.type, role: d.role, guards: d.guards, range: d.range, inflicts: d.inflicts, resist: d.resist, maims: d.maims || (!!rank && tier >= balance.threat.maimTier) };
}
