# Memasak Tahap 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fights drop ingredients, the party cooks one dish at camp, and a recipe book with mastery lasts between runs.

**Architecture:** Content and numbers in `src/data/cooking.ts`; pure rules in `src/core/cooking.ts`; `Run` holds the pantry and the active meal; `Meta` holds the cookbook, carried pantry and pantry upgrades. The meal reaches combat through the existing `StatOptions` and `CombatMods`. Screens only draw and call these.

**Tech Stack:** TypeScript, Vite, Phaser 4 (DOM screens), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-19-memasak-dan-lapar-sang-kala-design.md`

## Global Constraints

- `src/core` is pure TypeScript and never imports Phaser.
- Content is data under `src/data`; every balance number goes in `src/data/balance.ts` or `src/data/cooking.ts`.
- All in-game text is English; code names and comments are English.
- No new dependencies. No minigame, no cooking or eating during a fight.
- Test first. Run only the test files named in the task; `npm run build` must pass.
- One commit per task, `feat: ...` or `chore: ...`, with no co-author or tool attribution line.
- Each task ticks its own line under "Memasak tahap 1" in `docs/PROGRESS.md` and includes it in its commit.
- Humans, goblins, orcs and ogres are people: they are never an ingredient.
- Old saves without the new fields must still load.

## Review Focus

- Reloading a save at camp must not reroll the cooking result (Task 3).
- A save written before this change loads with an empty pantry and cookbook (Task 4).
- A full pantry never exceeds its size and never throws away a special ingredient for a common one (Task 2).
- Cooking with the same pantry slot twice, or a slot that does not exist, fails and consumes nothing (Task 3).
- Abandoning a run does not copy its pantry back into the save (Task 4).
- A meal that ends on reaching camp must not show as lost stats in growth notes or level-up cards (Task 6).
- A run save naming an unknown ingredient or dish is rejected, not shown (Task 3).

---

### Task 1: Cooking data

**Files:**
- Create: `src/data/cooking.ts`
- Test: `src/core/cooking.test.ts`

**Interfaces:**
- Consumes: `StatMods` from `src/core/types.ts`.
- Produces:
  - `type Category = 'meat' | 'fish' | 'veg' | 'spice' | 'odd'`
  - `type DishEffect = { mods?: StatMods; koHeal?: number; wallSlamBonus?: number; coinMult?: number }`
  - `INGREDIENTS: Record<string, { name: string; category: Category; special?: string }>` (`special` is a dish id)
  - `DISHES: Record<string, { name: string; main?: [Category, Category]; effect: DishEffect }>`
  - `EXTRA: Record<Category, DishEffect>`, `MASTERY_TRAIT: Record<Category, DishEffect>`
  - `PORRIDGE: DishEffect`, `GREAT: DishEffect`, `MASTERED: DishEffect`
  - `THEME_DROP: Record<string, string>` (theme id → ingredient), `FOE_DROP: Record<string, string>`, `BOSS_DROP: string[]` (by area)
  - `COOKING` numbers

**Values:**

Ingredients (`id`, name, category): `game_meat` "Game Meat" meat · `harbor_fish` "Harbor Fish" fish · `wild_greens` "Wild Greens" veg · `rock_spice` "Rock Spice" spice · `odd_scrap` "Odd Scrap" odd. Specials, category odd: `golden_stock` "Golden Stock" → `golden_feast` · `deep_pearl` "Deep Pearl" → `pearl_broth` · `ember_pepper` "Ember Pepper" → `ember_banquet`. These are stores the bosses guard, not body parts.

| Dish id | Name | Main | Effect |
|---|---|---|---|
| roast | Hunter's Roast | meat, meat | str 2 |
| skewer | Surf and Turf Skewer | meat, fish | str 1, spd 1 |
| stew | Hearty Stew | meat, veg | maxHp 3, str 1 |
| jerky | Pepper Jerky | meat, spice | str 1, lck 2 |
| mystery_pie | Mystery Pie | meat, odd | wallSlamBonus 2 |
| sashimi | Sashimi Plate | fish, fish | dex 2, spd 1 |
| chowder | Harbor Chowder | fish, veg | maxHp 2, res 2 |
| curry | Fish Curry | fish, spice | spd 2 |
| jelly | Wobbly Jelly | fish, odd | throwBonus 1, dex 1 |
| salad | Giant Salad | veg, veg | maxHp 5 |
| soup | Warming Soup | veg, spice | mag 2, res 1 |
| mushroom_pot | Mushroom Pot | veg, odd | resist 1, def 1 |
| pepper_oil | Pepper Oil Noodles | spice, spice | damage 1, res -1 |
| fire_broth | Fire Broth | spice, odd | damage 1, maxHp -2 |
| engine_goulash | Engine Goulash | odd, odd | move 1, maxHp -2 |
| golden_feast | Golden Feast | — | maxHp 4, str 2 |
| pearl_broth | Pearl Broth | — | dex 2, spd 2 |
| ember_banquet | Ember Banquet | — | damage 1, koHeal 1 |

- `EXTRA`: meat str 1 · fish spd 1 · veg maxHp 2 · spice lck 2 · odd def 1, res 1.
- `MASTERY_TRAIT` (tier 3, keyed by the first of the dish's main categories in the order meat, fish, veg, spice, odd; specials use veg): meat wallSlamBonus 1 · fish throwBonus 1 · veg koHeal 1 · spice coinMult 0.1 · odd resist 1.
- `PORRIDGE` maxHp 2, spd -1 · `GREAT` maxHp 2, lck 1 · `MASTERED` (tier 2) maxHp 2.
- `COOKING = { chance: { base: 45, perDex: 5, known: 10, tier1: 10, min: 30, max: 95 }, great: { perLck: 3, max: 35 }, tiers: [3, 6, 10], boredom: [1, 0.75, 0.5], pantry: { base: 8, max: 12, upgradeCost: [10, 15, 20, 25] }, shelfAreas: 2, spicePrice: 10, starter: ['wild_greens', 'rock_spice'] }`
- `THEME_DROP`: alley rock_spice · docks harbor_fish · rooftops game_meat · kitchen wild_greens · foundry odd_scrap · forest wild_greens · magical_forest wild_greens · swamp wild_greens.
- `FOE_DROP`: rat game_meat · plague_rat, dread_mech, dread_suit, scrap_drone odd_scrap. People (thug, thrower, brute, bouncer, harpooneer, goblin, orc, ogre) and bosses are absent.
- `BOSS_DROP = ['golden_stock', 'deep_pearl', 'ember_pepper']`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, test } from 'vitest';
import { BOSS_DROP, DISHES, FOE_DROP, INGREDIENTS, THEME_DROP } from '../data/cooking';
import { THEMES } from '../data/themes';

const CATS = ['meat', 'fish', 'veg', 'spice', 'odd'] as const;

describe('cooking data', () => {
  test('every pair of categories has exactly one dish', () => {
    const keys = Object.values(DISHES).flatMap((d) => (d.main ? [[...d.main].sort().join()] : []));
    const pairs = CATS.flatMap((a, i) => CATS.slice(i).map((b) => [a, b].sort().join()));
    expect(keys.sort()).toEqual(pairs.sort());
  });
  test('every drop and special points at something real', () => {
    for (const id of [...Object.values(THEME_DROP), ...Object.values(FOE_DROP), ...BOSS_DROP]) expect(INGREDIENTS[id]).toBeDefined();
    for (const i of Object.values(INGREDIENTS)) if (i.special) expect(DISHES[i.special]).toBeDefined();
    expect(Object.keys(THEME_DROP).sort()).toEqual(Object.keys(THEMES).sort());
    for (const human of ['thug', 'thrower', 'brute', 'bouncer', 'harpooneer', 'goblin', 'orc', 'ogre']) expect(FOE_DROP[human]).toBeUndefined();
  });
});
```

- [ ] **Step 2:** `npx vitest run src/core/cooking.test.ts` — FAIL, `../data/cooking` not found.
- [ ] **Step 3:** Write `src/data/cooking.ts` with the values above.
- [ ] **Step 4:** Same command — PASS.
- [ ] **Step 5:** Commit `feat: add cooking ingredients and dishes`.

---

### Task 2: Cooking rules

**Files:**
- Create: `src/core/cooking.ts`
- Test: `src/core/cooking.test.ts`

**Interfaces:**
- Consumes: Task 1.
- Produces:
  - `type Stock = { id: string; left: number }`
  - `type Quality = 'porridge' | 'good' | 'great'`
  - `type Meal = { dishId: string; extra?: Category; quality: Quality; tier: number; factor: number }`
  - `dishFor(ids: string[]): { dishId: string; extra?: Category } | null` — null unless 2 or 3 known ids; the first two are the main ones, a special among them decides the dish (first one wins); a third gives `extra`.
  - `tierOf(count: number): number` — 0 to 3 from `COOKING.tiers`.
  - `odds(dex: number, lck: number, known: boolean, tier: number): { success: number; great: number }` — percents; `success = clamp(45 + 5*dex + (known ? 10 : 0) + (tier >= 1 ? 10 : 0), 30, 95)`, `great = clamp(3*lck, 0, 35)`; `great` is the share of successful cooks.
  - `mealEffect(meal: Meal): DishEffect` — porridge returns `PORRIDGE`. Otherwise sum dish, `EXTRA[extra]`, `MASTERED` (tier ≥ 2), `MASTERY_TRAIT` (tier 3), `GREAT` (great). Then scale positive numbers by `factor`: `Math.floor(v * factor + (factor >= 0.75 ? 0.5 : 0))`; `coinMult` is `v * factor`; negative numbers stay.
  - `addStock(pantry: Stock[], id: string, size: number): boolean` — pushes `{ id, left: 2 }`; when full, replaces the non-special entry with the smallest `left`; if every entry is special, changes nothing and returns false.
  - `ageStock(pantry: Stock[]): Stock[]` — every `left` minus 1, entries at 0 removed.

- [ ] **Step 1: Write the failing tests**

```ts
test('the two main ingredients pick the dish, in either order', () => {
  expect(dishFor(['game_meat', 'harbor_fish'])).toEqual({ dishId: 'skewer' });
  expect(dishFor(['harbor_fish', 'game_meat', 'rock_spice'])).toEqual({ dishId: 'skewer', extra: 'spice' });
  expect(dishFor(['wild_greens', 'deep_pearl'])).toEqual({ dishId: 'pearl_broth' });
  expect(dishFor(['game_meat'])).toBeNull();
  expect(dishFor(['game_meat', 'nope'])).toBeNull();
});
test('odds follow the cook and the book, within bounds', () => {
  expect(odds(3, 2, false, 0)).toEqual({ success: 60, great: 6 });
  expect(odds(3, 20, true, 1)).toEqual({ success: 80, great: 35 });
  expect(odds(-5, 0, false, 0).success).toBe(30);
  expect(odds(30, 0, true, 3).success).toBe(95);
  expect([0, 3, 6, 10].map(tierOf)).toEqual([0, 1, 2, 3]);
});
test('boredom keeps a +1 once and drops it the third time', () => {
  const meal = (factor: number) => mealEffect({ dishId: 'skewer', quality: 'good', tier: 0, factor });
  expect(meal(1).mods).toEqual({ str: 1, spd: 1 });
  expect(meal(0.75).mods).toEqual({ str: 1, spd: 1 });
  expect(meal(0.5).mods).toEqual({ str: 0, spd: 0 });
});
test('mastery, extra and a great result add up; porridge ignores them', () => {
  const e = mealEffect({ dishId: 'roast', extra: 'veg', quality: 'great', tier: 3, factor: 1 });
  expect(e.mods).toEqual({ str: 2, maxHp: 6, lck: 1 });
  expect(e.wallSlamBonus).toBe(1);
  expect(mealEffect({ dishId: 'roast', quality: 'porridge', tier: 3, factor: 1 }).mods).toEqual({ maxHp: 2, spd: -1 });
});
test('a full pantry gives up its stalest common ingredient, never a special', () => {
  const pantry = [{ id: 'deep_pearl', left: 1 }, { id: 'game_meat', left: 1 }, { id: 'rock_spice', left: 2 }];
  expect(addStock(pantry, 'harbor_fish', 3)).toBe(true);
  expect(pantry.map((s) => s.id).sort()).toEqual(['deep_pearl', 'harbor_fish', 'rock_spice']);
  expect(addStock([{ id: 'deep_pearl', left: 1 }], 'game_meat', 1)).toBe(false);
  expect(ageStock(pantry).map((s) => s.id).sort()).toEqual(['harbor_fish', 'rock_spice']);
});
```

- [ ] **Step 2:** `npx vitest run src/core/cooking.test.ts` — FAIL, `./cooking` not found.
- [ ] **Step 3:** Implement the functions above in `src/core/cooking.ts`.
- [ ] **Step 4:** Same command — PASS.
- [ ] **Step 5:** Commit `feat: add cooking rules`.

---

### Task 3: Pantry and meal in the run

**Files:**
- Modify: `src/core/run.ts` (`RunSnapshot`, `enter`, `advance`, `startCombat`, `finishCombat`, `statOpts`, `coinBonus`, `snapshot`, `applySnapshot`)
- Modify: `src/core/character.ts` (`StatOptions`, `effectiveStats`)
- Modify: `src/data/relics.ts` (add `pantry?: number` to the type; add `spice_rack`)
- Modify: `src/core/save.ts` (`validRunSnapshot`)
- Test: `src/core/run.test.ts`, `src/core/save.test.ts`

**Interfaces:**
- Consumes: Tasks 1-2.
- Produces on `Run`: `pantry: Stock[]`, `pantryBase: number` (default 8), `meal: Meal | null`, `lastDish: string`, `streak: number`, `lastDrops: string[]` (not saved), `pantrySize(): number` = `min(12, pantryBase + relic pantry)`, `cookOdds(cookId: string, picks: number[], cookbook: Record<string, number>): { success: number; great: number; dishId: string; known: boolean } | null`, `cook(cookId: string, picks: number[], cookbook: Record<string, number>): Result & { meal?: Meal }`.
- `StatOptions` gains `meal?: DishEffect`; `statOpts()` returns it from `mealEffect(this.meal)`.
- Relic: `{ id: 'spice_rack', name: 'Spice Rack', desc: 'The pantry holds 2 more ingredients.', pantry: 2 }`.

Rules:
- `cook` fails with: `'not at camp'`, `'already cooked here'`, `'nobody to cook'` (unknown or fallen), `'pick two or three ingredients'` (bad count, repeated or out-of-range index).
- `picks` are pantry indexes in pot order (main, main, extra), never sorted; they are all consumed.
- Random stream: `makeRng(seed * 113 + area * 131 + index)`; first draw decides success, second decides great.
- `streak` = previous + 1 when the dish equals `lastDish`, else 1; `factor = boredom[min(streak, 3) - 1]`. Porridge sets `lastDish = 'porridge'`.
- `cookbook[dishId]` is created at 0 on any success (discovery) and increases by 1 only when `streak === 1` or the dish was new. `tier` is `tierOf` of the count before this cook. Porridge writes nothing.
- Entering a camp sets `meal = null`.
- Finishing an area (both branches of `advance` when `next` is empty) applies `ageStock`.
- On a won fight, before `advance`/`ways`: add `THEME_DROP[theme]`, then `FOE_DROP` of the first foe type that has one, then `BOSS_DROP[area]` for a boss. Record names added in `lastDrops`. Keep the foe types in `this.fight` at `startCombat`.
- `validRunSnapshot` accepts the new fields when missing; it rejects a `pantry` entry with an unknown ingredient or a non-count `left`, and a `meal` with an unknown `dishId`. In `save.test.ts`, following its write-then-load pattern, pin that a run save with `pantry: [{ id: 'nope', left: 1 }]` does not load.
- Meal in a fight: `mods` through `effectiveStats` (also `str mag dex spd lck def res`, never below 0; other sources keep behaving as before), `koHeal` and `wallSlamBonus` added to `combatMods`, `coinMult` added in `coinBonus`.

- [ ] **Step 1: Write the failing tests** (append to `run.test.ts`, reusing its `enterFight` and `killEnemies`)

```ts
describe('cooking in a run', () => {
  const atCamp = (seed = 1) => {
    const run = startRun(starterRoster(1), seed);
    run.pantry = [{ id: 'wild_greens', left: 2 }, { id: 'wild_greens', left: 2 }];
    return run;
  };
  test('one dish per camp, ingredients consumed, stats reach the party', () => {
    const run = atCamp();
    const chef = run.roster[0].id;
    const book: Record<string, number> = {};
    expect(run.cook(chef, [0, 0], book).ok).toBe(false);
    expect(run.cook(chef, [0, 5], book).ok).toBe(false);
    expect(run.pantry).toHaveLength(2);
    const before = effectiveStats(run.roster[0]).maxHp;
    expect(run.cook(chef, [0, 1], book).ok).toBe(true);
    expect(run.pantry).toHaveLength(0);
    const after = effectiveStats(run.roster[0], run.statOpts()).maxHp;
    expect(after).toBeGreaterThan(before);
    expect(run.cook(chef, [0, 1], book)).toMatchObject({ ok: false, error: 'already cooked here' });
  });
  test('a reload does not reroll the pot', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const run = atCamp(seed);
      const copy = restoreRun(structuredClone(run.roster), run.snapshot()!);
      run.cook(run.roster[0].id, [0, 1], {});
      copy.cook(copy.roster[0].id, [0, 1], {});
      expect(copy.meal).toEqual(run.meal);
    }
  });
  test('a won fight stocks the pantry', () => {
    const run = startRun(starterRoster(1), 1);
    enterFight(run);
    killEnemies(run);
    run.finishCombat('won');
    expect(run.pantry.length).toBeGreaterThan(0);
    expect(run.pantry.every((s) => s.left === 2)).toBe(true);
    expect(run.lastDrops.length).toBe(run.pantry.length);
  });
  test('the spice rack widens the pantry, up to 12', () => {
    const run = atCamp();
    run.relics.push('spice_rack');
    expect(run.pantrySize()).toBe(10);
    run.pantryBase = 12;
    expect(run.pantrySize()).toBe(12);
  });
});
```

Add `import { effectiveStats } from './character';` if missing.

- [ ] **Step 2:** `npx vitest run src/core/run.test.ts` — FAIL, `run.cook is not a function`.
- [ ] **Step 3:** Implement the interfaces and rules. New snapshot fields are optional (`pantry`, `pantryBase`, `meal`, `lastDish`, `streak`) and default to empty.
- [ ] **Step 4:** `npx vitest run src/core/run.test.ts src/core/character.test.ts src/core/rewards.test.ts src/core/cooking.test.ts src/core/save.test.ts` — PASS. A test that pins which relics a seed offers may change because the relic pool grew; update the expected ids only.
- [ ] **Step 5:** Commit `feat: cook at camp and carry the meal into fights`.

---

### Task 4: Cookbook and pantry between runs

**Files:**
- Modify: `src/core/meta.ts`, `src/core/save.ts`, `src/scenes/session.ts` (`newRun`)
- Test: `src/core/meta.test.ts`, `src/core/save.test.ts`

**Interfaces:**
- Consumes: Task 3.
- Produces: `Meta.cookbook?: Record<string, number>`, `Meta.pantry?: Stock[]`, `Meta.pantryUpgrades?: number`; `takePantry(meta: Meta, run: Run): void`; `buyPantrySlot(meta: Meta): Result` (errors `'pantry is as big as it gets'`, `'not enough Renown'`).

Rules:
- `takePantry`: `run.pantryBase = 8 + (meta.pantryUpgrades ?? 0)`; move `meta.pantry` into `run.pantry` (cut to `pantrySize()`), leave `meta.pantry = []`; if the result is empty, stock `COOKING.starter`.
- `endRun`: `meta.pantry` = the run's pantry when status is `'won'`; `ageStock` of it when `'extracted'` (the area left early still counts); else `[]`.
- `newRun` calls `takePantry` right after `startRun`.
- Save validation accepts a missing field; rejects a `pantry` entry with an unknown id or a non-count `left`, and a `cookbook` with an unknown dish id or non-count value.

- [ ] **Step 1: Write the failing tests**

```ts
// meta.test.ts
test('the pantry comes along, and only a safe end brings it back', () => {
  const meta = newMeta(1);
  meta.pantry = [{ id: 'harbor_fish', left: 2 }];
  meta.pantryUpgrades = 1;
  const run = startRun(meta.roster, 1);
  takePantry(meta, run);
  expect(run.pantry).toEqual([{ id: 'harbor_fish', left: 2 }]);
  expect(run.pantrySize()).toBe(9);
  expect(meta.pantry).toEqual([]);
  run.smokeBomb = true;
  run.ways = [1];
  expect(run.extract().ok).toBe(true);
  endRun(meta, run);
  expect(meta.pantry).toEqual([{ id: 'harbor_fish', left: 1 }]);
});
test('a run left unfinished does not give its pantry back', () => {
  const meta = newMeta(1);
  meta.pantry = [{ id: 'harbor_fish', left: 2 }];
  takePantry(meta, startRun(meta.roster, 1));
  const next = startRun(meta.roster, 2);
  takePantry(meta, next);
  expect(meta.pantry).toEqual([]);
  expect(next.pantry.map((s) => s.id)).toEqual(['wild_greens', 'rock_spice']);
});
test('an empty pantry gets the starter pair', () => {
  const meta = newMeta(1);
  const run = startRun(meta.roster, 1);
  takePantry(meta, run);
  expect(run.pantry.map((s) => s.id)).toEqual(['wild_greens', 'rock_spice']);
});
test('pantry slots cost more each time and stop at four', () => {
  const meta = newMeta(1);
  meta.renown = 100;
  for (let i = 0; i < 4; i++) expect(buyPantrySlot(meta).ok).toBe(true);
  expect(meta.renown).toBe(30);
  expect(buyPantrySlot(meta).ok).toBe(false);
});
```

In `save.test.ts`, following its existing write-then-load pattern: a meta with `cookbook: { salad: 2 }`, `pantry` and `pantryUpgrades` round-trips; a meta without the three fields loads; `pantry: [{ id: 'nope', left: 1 }]` is rejected.

- [ ] **Step 2:** `npx vitest run src/core/meta.test.ts src/core/save.test.ts` — FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Same command — PASS.
- [ ] **Step 5:** Commit `feat: keep the recipe book and pantry between runs`.

---

### Task 5: Spice at the shop

**Files:**
- Modify: `src/core/run.ts`
- Test: `src/core/run.test.ts`

**Interfaces:**
- Produces: `Run.buySpice(): Result` — at a shop only, `COOKING.spicePrice` coins, errors `'not for sale'`, `'the pantry is full'`, `'not enough coins'`.

- [ ] **Step 1: Write the failing test**

```ts
test('the shop sells spice while there is room', () => {
  const run = startRun(starterRoster(1), 1);
  expect(run.buySpice()).toMatchObject({ ok: false, error: 'not for sale' });
  for (let i = 0; i < 40 && run.current().kind !== 'shop'; i++) step(run, run.nodes.findIndex((n) => n.kind === 'shop'));
  run.coins = 100;
  run.pantry = [];
  expect(run.buySpice().ok).toBe(true);
  expect(run.coins).toBe(90);
  expect(run.pantry).toEqual([{ id: 'rock_spice', left: 2 }]);
  run.pantry = Array.from({ length: run.pantrySize() }, () => ({ id: 'game_meat', left: 2 }));
  expect(run.buySpice()).toMatchObject({ ok: false, error: 'the pantry is full' });
});
```

- [ ] **Step 2:** `npx vitest run src/core/run.test.ts` — FAIL.
- [ ] **Step 3:** Implement next to `buyGear`.
- [ ] **Step 4:** Same command — PASS.
- [ ] **Step 5:** Commit `feat: sell spice at the shop`.

---

### Task 6: Screens

**Files:**
- Create: `src/scenes/cookPanel.ts`
- Modify: `src/scenes/CampScene.ts` (`TABS`, `refresh`), `src/scenes/MapScene.ts` (`campHearth`, `shopBazaar`), `src/scenes/TitleScene.ts`, `src/scenes/session.ts` (`finishCombat` notes), `src/scenes/style.css`

**Interfaces:**
- Consumes: Tasks 3-5.
- Produces: `cookPanel(run: Run, cookbook: Record<string, number>, state: { cook: string; picks: number[] }, redraw: () => void): HTMLElement`.

What the player sees:
- Camp tab **Cook**: pantry as buttons (name, category, "spoils after next area" when `left` is 1) with `n/size`; three pot slots labelled "Main", "Main", "Extra (optional)"; a cook picker listing living members with Dex and Lck.
- Under the pot: the dish name and effect if known, else "Unknown dish"; "Success 60% · Great 6%"; "Bored: 75%" when it repeats `lastDish`; button **Cook**.
- After cooking: the result ("Great!", "Done", "Odd Porridge") and the active effect. A second visit at the same camp shows the active dish and no button.
- Recipe book list below: every discovered dish with mastery stars (0-3); undiscovered ones as "???".
- Camp hearth on the map: an action card **Cook** that opens the camp scene.
- Shop: a supplies card "Rock Spice", `COOKING.spicePrice` coins, calling `run.buySpice()`.
- Title screen, next to the other Renown purchases: "Bigger pantry (+1 slot) · N Renown", calling `buyPantrySlot(session.meta)`; hidden at the maximum.
- After a won fight: one note "Found: Harbor Fish, Game Meat" from `run.lastDrops`.
- In `session.finishCombat`, take both growth snapshots without the meal (`{ ...run.statOpts(), meal: undefined }`).

Cooking saves at once (`saveNow()`), like the other camp actions.

- [ ] **Step 1:** Build `cookPanel.ts` with `el` and `button` from `./ui`, then wire the six places above.
- [ ] **Step 2:** `npm run build` — succeeds.
- [ ] **Step 3:** Start the game with `preview_start`, **turn the sound off first**, and play: camp 1 cook the starter pair; win a fight and see the note; reload at camp and confirm the same meal; buy spice; check 1440x810 and 1024x768. No console errors.
- [ ] **Step 4:** Commit `feat: add the cooking screen`.

---

### Task 7: Docs

**Files:**
- Modify: `docs/spec.md`, `docs/repo_map.md`

- [ ] **Step 1:** In `docs/spec.md` add one line under the 14 December note pointing at the new design doc. In `docs/repo_map.md` add the three new files.
- [ ] **Step 2:** `npx vitest run src/core/cooking.test.ts src/core/run.test.ts src/core/meta.test.ts src/core/save.test.ts src/core/character.test.ts src/core/rewards.test.ts src/core/sim.test.ts` and `npm run build`; both pass.
- [ ] **Step 3:** Commit `chore: document cooking`.
