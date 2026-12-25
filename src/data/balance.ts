// Every tunable number lives here (starting values, to be tuned in Task 10).
export const balance = {
  /** How far from a party spawn a unit may be placed before the fight. */
  deployRange: 2,
  /** Survive: the party holds out this many party turns. */
  surviveTurns: 5,
  /** Walking steps between the closest party and enemy spawns on a generated map. */
  spawnGap: { min: 7, max: 9 },
  /** A downed party member: party turns left to be helped, and the HP share they get up with. */
  downed: { turns: 2, helpHp: 0.3 },
  moveRange: 4,
  enemyMoveRange: 3,
  /** Enemy AI fairness: non-lethal attacks per party member in one enemy turn before preferring another target. */
  ai: { focusCap: 1 },
  attackDamage: 3,
  /**
   * Enemy stats by level: a base plus `...Pct` percent of a point for each level above 1. Strength starts at
   * attackDamage + the kind's damage + `str`; kinds with `resist` get `resistBonus` more Def and Res (0 for now, so `resist` only shortens statuses); kinds that
   * move `fastMove` or more gain Spd at `fastSpdPct`.
   */
  foes: { hpPct: 5, str: -1, strPct: 55, def: 2, defPct: 33, res: 1, resPct: 30, resistBonus: 0, spdPct: 25, fastSpdPct: 50, fastMove: 4, dex: 2, dexPct: 40, lck: 2, lckPct: 30 },
  /** A heal gains the healer's Mag divided by this. */
  healPerMag: 3,
  /**
   * Accuracy by action and the enemy's own. Skills of `heavyDmg` power or more use `heavy` and add `heavyCrit`.
   * `crit` is the party's base (enemies start at 0); Spd ahead by `double` attacks twice.
   */
  hit: { attack: 80, heavy: 70, shove: 85, throw: 80, enemy: 75, heavyDmg: 6, crit: 5, heavyCrit: 10, critMult: 2, double: 3 },
  barrelDamage: 4,
  igniteDamage: 3,
  pushDist: 2,
  pullDist: 2,
  pullRange: 4,
  throwRange: 4,
  wellHeal: 2,
  /** The class rank that opens each mastery skill, and how many can be carried at once. */
  mastery: { activeRank: 3, passiveRank: 5, slots: 3 },
  /** Class tree points for each class rank reached. */
  classPointsPerRank: 2,
  /**
   * Character EXP from a won fight, `step` to a level. `catchUpPct` more or less for each level the enemies are
   * above or below, kept between `minPct` and `maxPct`.
   */
  exp: { step: 100, fight: 80, takedown: 10, takedownCap: 20, bench: 40, catchUpPct: 15, minPct: 50, maxPct: 160, leaderSnipePct: 70 },
  /**
   * Percent chance for a stat to rise at a level up: a base plus so much per point of its attribute. Def and Res use
   * the `guard` pair; HP always rises by 1, and `hpPerAttr` is the chance of a second point.
   */
  growth: { base: 20, perAttr: 10, guardBase: 10, guardPerAttr: 5, hpPerAttr: 10 },
  /** Class EXP from a won fight. `ranks` is where ranks 1 to 5 begin; every `step` after that is one more. */
  classExp: { fight: 20, use: 5, useCap: 6, bench: 10, ranks: [0, 30, 70, 120, 170] as readonly number[], step: 60 },
  /**
   * The character level each tier of evolved form asks for; `short` is a path that ends at its first form, and Folk
   * Hero counts as `advanced`. An Elite win from `legendaryThreatTier` on counts toward a Legendary form.
   */
  promotion: { level: { advanced: 4, short: 7, master: 7, legendary: 10 }, legendaryThreatTier: 2 },
  /** Elite Crests for the recipe of a form, paid once per character. */
  recipe: { master: 1, legendary: 3 },
  /** Coins for winning each encounter. */
  coins: {
    alley: 20, cellar: 30, yard: 25, dock: 30, gang: 45, glade: 25, camp_raid: 40, boss: 50,
    ambush: 30, sewer: 35, bridge: 35, warehouse: 45, gauntlet: 50, bog: 35, mire_den: 50, boss2: 60,
    courtyard: 40, spire: 45, citadel: 45, vault: 55, sanctum: 60, groves: 45, ogre_hold: 60, boss3: 65,
    foundry_gate: 45, smelter: 50, slag_pit: 50, assembly: 55, core_chamber: 60, boss4: 0,
  } as Record<string, number>,
  treasureCoins: 15,
  /** Lasting currency per won fight (a boss pays its own amount), and the share kept after a defeat. */
  renown: { win: 2, elite: 5, boss: 6, keptOnLoss: 0.5 },
  /** Party turns a status lasts, and what it takes at the end of each. */
  status: { poison: { turns: 2, damage: 1 }, burn: { turns: 2, damage: 2 }, dazed: { turns: 1, damage: 0 } },
  shop: { gear: 25, lesson: 20, salts: 40, splint: 25, smokeBomb: 40, stock: 3, upgrade: [20, 35] as readonly number[] },
  /** Banked renown for a character's first and second full revival; its length is how often anyone can come back per run. */
  revive: { full: [8, 16] as readonly number[] },
  /**
   * Threat runs from 0 to 20: party power (points per standing member and relic, divided) plus the journey.
   * Each tier starts at `from`; `extra` more foes join, and an ordinary fight holds an elite this often.
   */
  /** Areas in one run. Maps are still generated for 4 areas (routegen.ts), so older saves in area 4 load. */
  run: { areas: 3 },
  threat: {
    max: 20,
    powerMax: 8,
    powerDivisor: 4,
    perArea: 2,
    eliteRisk: 2,
    eliteCoins: 15,
    /** From these tiers on (index into `tiers`): elites maim; elites are minibosses and drop curios. */
    maimTier: 2,
    minibossTier: 3,
    tiers: [
      { name: 'Low', from: 0, extra: 0, elite: 0 },
      { name: 'Guarded', from: 4, extra: 0, elite: 0 },
      { name: 'High', from: 8, extra: 0, elite: 0.1 },
      { name: 'Severe', from: 12, extra: 1, elite: 0.3 },
      { name: 'Extreme', from: 16, extra: 2, elite: 0.45 },
    ],
    ranks: { elite: { hp: 1.25, damage: 1 }, miniboss: { hp: 1.6, damage: 2 } },
  },
  /**
   * Free points to spend before a run: on a mastered class or form per character, gear, and supplies. `expand` is the Boss Cores
   * for each further point; every point spent adds `threat` to the journey.
   */
  start: {
    points: 6,
    expand: [1, 2, 3, 4] as readonly number[],
    classes: { base: 1, advanced: 2, short: 4, master: 4, legendary: 8 },
    gear: 1,
    items: { splint: 1, salts: 2, smokeBomb: 2 },
    threat: 1,
  },
  /** Won fights in a row an injured member sits out to get over one injury. */
  restFights: 2,
  /** Skills beyond the class core that can be taken into a fight, by kind. */
  slots: { flex: 3, passives: 2 },
  /** Personal skills: HP healed, damage a braced unit ignores, tiles a shove pushes. */
  personal: { mend: 3, brace: 2, shove: 1, mendAlly: 3, healNow: 4, shoveFar: 2, pull: 1, shield: 2, hitHarder: 2, guardUp: 1, grantMove: 1 },
  /** Tree nodes with a combat rule of their own. */
  nodes: { triage: 2, backstab: 2, sloppyStrike: 2, secondWind: 2, restless: 1, moveCap: 1, rescueHp: 1, kickOff: 1, undertow: 1 },
  /** The most the universal tree may add to each stat, and the Renown it takes to start a character's tree over. */
  /** `tree`: weights for picking a character's branches, per point of its attribute and for a matching trait. */
  universal: { caps: { maxHp: 6, damage: 2, move: 1, shove: 2, throwBonus: 2, resist: 2, masteryWins: 1, def: 3 }, respec: 10, tree: { attr: 1, trait: 3 } },
  /** However much everything else adds: the furthest walk, and the fewest wins to master a class. */
  statLimits: { move: 8, masteryWins: 1 },
  masteryWins: 5,
  baseHp: 6,
  hpPerTubuh: 2,
  /** Levels a unit can walk up / down in one step. */
  jumpUp: 1,
  jumpDown: 2,
  /** Pushed or pulled further down than this, a unit takes fallDamage per extra level. */
  safeDrop: 1,
  fallDamage: 2,
  /** Damage taken when pushed or pulled into an impassable building/cliff wall. */
  wallSlamDamage: 2,
  /** Damage added when attacking from above, removed when attacking from below. */
  heightDamage: 1,
  /** Extra range for ranged attacks and throws from above. */
  highRange: 1,
  /** Damage a Bodyguard's ally takes less from each attack, not counting itself or the terrain. */
  guarded: 2,
  /** Extra damage when a party hit lands on an enemy weak to the attacker's skill tag (see WEAK_TO). */
  effective: 3,
  /** Extra damage from a party hit on an enemy with an ally of the attacker's on the far side. */
  flank: 2,
  /** Tiles a Shover pushes its victim after a hit that lands. */
  shoverPush: 1,
  /**
   * Bonds between two crew members: points per party turn ended side by side (at most `fightCap` a fight) and for sitting together
   * at camp, the points each rank needs, and what a rank adds side by side. `feetAid`: extra HP share when helped up by On Your Feet.
   */
  bonds: {
    turnPoints: 1, fightCap: 3, sitPoints: 3,
    rank: { C: 8, B: 24, A: 50 },
    bonus: { C: { hit: 5, avoid: 5 }, B: { hit: 10, avoid: 10 }, A: { hit: 10, avoid: 10 } },
    feetAid: 0.3,
  },
  /** Buildings on Cauldra: the Renown price of each level and what they give. The pantry's prices are in `COOKING.pantry`. */
  home: {
    /** Level 1 shortens `restFights` to this. */
    tent: { cost: [20, 30], restFights: 1 },
    /** Ingredients per level, picked at the first camp of each area. */
    garden: { cost: [15, 25], harvest: [[], ['wild_greens'], ['wild_greens', 'rock_spice']] },
    /** Added to the chance to cook a dish, per level. */
    stove: { cost: [15, 25], chance: [0, 5, 10] },
  },
};
