import type { BondAbility, BondRank } from './bonds';
import type { SkillTag } from './classes';
import type { Pos } from './grid';

export type Side = 'party' | 'enemy';
export type StatusId = 'poison' | 'burn' | 'dazed';
/** How an enemy picks its target: Charger takes the best blow, Hunter goes for the weakest, Shover pushes, Bodyguard stays by its allies. */
export type Role = 'charger' | 'hunter' | 'shover' | 'bodyguard';
/** What kind of body an enemy has; each kind is weak to one skill tag (see data/enemies.ts). */
export type EnemyType = 'infantry' | 'armored' | 'beast' | 'ranged';
/** What must hold for a conditional passive: water next to the unit, an ally next to it, or at most half its HP left, or all of it. */
export type Condition = 'beside_water' | 'beside_ally' | 'alone' | 'wounded' | 'full_hp';
/** When a personal skill fires (Task 3 values; Task 7 adds the rest). */
export type When = 'below_half' | 'takedown' | 'ally_downed' | 'first_hit' | 'end_in_water' | 'end_alone' | 'turn_start' | 'end_beside_foe' | 'at_full_hp' | 'below_quarter' | 'double_takedown' | 'suffer_status' | 'ally_helped' | 'foe_moves_beside' | 'attack_missed' | 'wall_slam' | 'throw_landed' | 'struck_by_throw' | 'well_used' | 'ally_hit';
/** What a personal skill does (Task 3 values; Task 7 adds the rest). */
export type What = 'shove_around' | 'mend' | 'again' | 'daze_around' | 'brace' | 'quick' | 'mend_ally' | 'heal_now' | 'spread_poison' | 'set_burn' | 'shove_far' | 'pull_nearest' | 'wet_pull' | 'step_back' | 'guard_up' | 'shield_ally' | 'hit_harder' | 'grant_move' | 'free_strike' | 'refund_throw';

export type Unit = {
  id: string;
  /** Sprite folder name when decoupled from id (for randomized characters). */
  sprite?: string;
  side: Side;
  pos: Pos;
  hp: number;
  maxHp: number;
  moved: boolean;
  acted: boolean;
  /** Party only: at 0 HP, party turns left to be helped up. */
  downed?: number;
  wet?: boolean;
  /** Knocked down (slid off a slick tile): skips its next turn; some skills hit it harder. */
  prone?: boolean;
  /** Skill ids this unit may use, on top of the base actions. */
  skills?: string[];
  /** Per-unit overrides from Stats (see toUnit); absent means the balance defaults. */
  move?: number;
  str?: number;
  mag?: number;
  dex?: number;
  spd?: number;
  lck?: number;
  def?: number;
  res?: number;
  damage?: number;
  /** Enemies: attacks with magic, so Res guards against them instead of Def. */
  magic?: boolean;
  /** Enemies: the level of the fight; party: the character's level. */
  level?: number;
  shove?: number;
  throwBonus?: number;
  /** Turns left of each bad status. */
  status?: Partial<Record<StatusId, number>>;
  /** Turns taken off every status that would be put on this unit. */
  resist?: number;
  /** Sends thrown things back at the thrower. */
  reflect?: boolean;
  /** Enemies: attacks this far in a straight line. */
  range?: number;
  /** Enemies: what a hit leaves behind. */
  inflicts?: StatusId;
  /** Party: extra damage while a condition holds. */
  tactics?: { when: Condition; dmg: number }[];
  /** Party: share of max HP an ally gets on top when this unit helps them up. */
  aid?: number;
  /** Statuses that never stick to this unit. */
  immune?: StatusId[];
  /** Enemies: tougher than others of their kind. */
  rank?: 'elite' | 'miniboss';
  /** Enemies: whoever it fells is left with an injury. */
  maims?: boolean;
  /** Enemies: how it picks its target. */
  role?: Role;
  /** Enemies: the kind of body, which decides the skill tag that hits it harder. */
  type?: EnemyType;
  /** Party: the skill tags of the class in use; a flank or effective hit needs them (see skillfx.ts). */
  tags?: SkillTag[];
  /** Enemies: a living ally beside this unit takes balance.guarded less from each attack. */
  guards?: boolean;
  /** Party: injury ids carried into this fight. */
  injuries?: string[];
  /** Party: at 0 HP this unit dies at once instead of being downed. */
  fragile?: boolean;
  // traits
  wellBonus?: number;
  /** Extra damage taken from every enemy hit. */
  frail?: number;
  /**
   * The one rule of a Legendary form. `feast`: healing also reaches every ally next to the target. `flood`: an enemy it pulls
   * ends up in water. `stun`: an enemy it slams into a wall is dazed. `encore`: its first kill each turn gives the action back.
   */
  rule?: 'feast' | 'flood' | 'stun' | 'encore';
  /** The action was already given back this turn. */
  again?: boolean;
  avoidsWater?: boolean;
  /** Party: ranked bonds with others in this fight. */
  bonds?: { id: string; rank: BondRank; ability?: BondAbility }[];
  /** Party: the once-a-fight ability of the Rank A bond is spent. */
  bondUsed?: boolean;
  // rules of single tree nodes
  /** Extra attack damage against a foe that did not walk in its last turn. */
  backstab?: number;
  /** HP an ally gets on top when this unit helps them up. */
  triage?: number;
  /** HP restored at the start of a turn after one without moving. */
  regen?: number;
  /** Extra Move while not having attacked this turn. */
  restless?: number;
  /** Cannot be pushed or pulled. */
  rooted?: boolean;
  /** Cannot be pushed or pulled into water. */
  dryFeet?: boolean;
  attacked?: boolean;
  /** Party: a miss or a hit gave Move back; the most a unit may walk on it this turn. */
  moveCap?: number;
  /** Party: a pushed ally beside this unit cannot be pushed. */
  holdLine?: boolean;
  /** Party: a landed hit shoves the foe one tile further. */
  kickOff?: boolean;
  /** Party: +1 Move while next to water. */
  wetStep?: boolean;
  /** Party: at the end of the party turn, foes beside water are pulled toward it. */
  undertow?: boolean;
  /** Party: once per fight, a downed ally stands up with 1 HP. */
  rescue?: boolean;
  /** Party: the rescue of this fight is used. */
  rescued?: boolean;
  /** Party: the first attack of each turn gives back 1 Move. */
  hitAndRun?: boolean;
  /** Party: recovers 1 HP each turn while poisoned. */
  poisonHeal?: boolean;
  /** Party: threw something this turn (refund_throw). */
  threwThisTurn?: boolean;
  /** Party: a throw gave its action back during the act, to be applied when the act ends. */
  throwBack?: boolean;
  /** Party: a missed attack gives back Move. */
  luckyBreak?: boolean;
  /** Party: extra damage of thrown objects. */
  throwDamage?: number;
  /** Enemies: walked in their last turn. */
  walked?: boolean;
  // personal skill (see personal.ts)
  personal?: { name: string; when: When; what: What };
  /** The personal skill already fired this turn, or for the rest of the fight. */
  fired?: 'turn' | 'fight';
  /** Takedowns so far this fight (double_takedown). */
  felled?: number;
  /** Takes balance.personal.brace less damage until the party's next turn. */
  braced?: boolean;
  /** Shield Ally: the next hit on this unit deals this much less. */
  shield?: number;
  /** Guard Up: one more Status Guard until the party's next turn. */
  guardUp?: number;
  /** Hit Harder: the next attack deals this much more, whichever turn it comes. */
  hitHarder?: number;
  /** Grant Move: this turn's extra tiles of Move. */
  extraMove?: number;
  /** Extra action or Move fired in the enemy turn, kept for the party's next turn (at most one of each). */
  banked?: { again?: true; quick?: true };
};

/** The stats that grow at a level up, in the order they are rolled. */
export const STAT_KEYS = ['hp', 'str', 'mag', 'dex', 'spd', 'lck', 'def', 'res'] as const;
export type StatKey = (typeof STAT_KEYS)[number];
/** The combat stats beside HP. */
type Fighting = Record<Exclude<StatKey, 'hp'>, number>;

/** Numbers derived from a character (attributes, growth, universal tree, class, gear). */
export type Stats = Fighting & {
  maxHp: number;
  move: number;
  /** Added to the damage of attacks and shoves. */
  damage: number;
  /** Extra tiles when pushing or pulling. */
  shove: number;
  throwBonus: number;
  /** Turns taken off bad statuses. */
  resist: number;
  /** Combat wins needed to master a class. */
  masteryWins: number;
  /** Bounces thrown things back. */
  reflect: boolean;
};
export type StatMods = Partial<Stats>;

/** Things that happened in combat, for class discovery and skill-use counts. */
export type CombatEvent = { unitId: string; event: string; skillId?: string };

/** Something that visibly happened, in order, for the screen to play back. */
export type Fx =
  | { type: 'move'; id: string; path: Pos[] } // walked; path[0] is where it started
  | { type: 'slide'; id: string; from: Pos; to: Pos } // pushed or pulled
  | { type: 'attack'; id: string; from: Pos; to: Pos } // an enemy strikes at `to`; its shot or hits follow
  | { type: 'shot'; from: Pos; to: Pos }
  | { type: 'hit'; id: string; pos: Pos; amount: number }
  | { type: 'splash'; pos: Pos }
  | { type: 'blast'; pos: Pos }
  | { type: 'note'; id: string; pos: Pos; text: string };
export type Result = { ok: true } | { ok: false; error: string };

export const OK: Result = { ok: true };
export const fail = (error: string): Result => ({ ok: false, error });

/** What upgrades, traits, skills and forms may change about a unit besides its stats. */
export type UnitChange = Partial<Pick<Unit, 'tactics' | 'aid' | 'immune' | 'wellBonus' | 'frail' | 'reflect' | 'rule' | 'backstab' | 'triage' | 'regen' | 'restless' | 'rooted' | 'dryFeet' | 'holdLine' | 'kickOff' | 'wetStep' | 'undertow' | 'rescue' | 'hitAndRun' | 'poisonHeal' | 'luckyBreak' | 'throwDamage'>>;
