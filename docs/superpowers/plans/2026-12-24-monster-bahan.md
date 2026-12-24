# Monster Bahan (Tahap 3C-1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fights feed the pot: four ingredient monsters, foes that fit their place, and ingredients shown before a route is chosen.

**Architecture:** Encounters stay as they are. A table in `src/data/cast.ts` swaps foe kinds per place, applied where a run builds its foes and its waves. One function decides what a won fight drops, and both the route card and the payout use it. Pictures are made in PixelLab, then a script turns them into the sprite files the game already loads.

**Tech Stack:** TypeScript, Vite, Phaser 4, Vitest, Python with Pillow, PixelLab.

**Spec:** `docs/superpowers/specs/2026-12-24-monster-bahan-design.md`

## Global Constraints

- `src/core` must not import Phaser. Game content goes in `src/data`.
- In-game text is English. Documents are Indonesian. Code and comments are English.
- No new combat rules, places or bosses. No save field changes. No new dependencies.
- A monster never appears in the game without its pictures: Task 4 is committed only after Task 3.
- PixelLab: call `get_balance` before each batch. 4 generations in Task 2, 12 in Task 3, at most 8 more for rejected pictures. Ask the owner before going over that. Never switch accounts; the owner does that.
- Pictures: pixel art with a dark outline, like `assets/sprites/goblin`. No realistic or glossy rendering, no code-drawn monsters.
- Run only the test files named in the task; `npm run build` must pass. Before a push, run `npm test`, because the deploy runs it.
- One commit per task, by explicit path, no co-author or tool attribution, no push. Never stage or edit `assets/README.md`, `docs/repo_map.md`, `docs/AGENT_SETUP.md`, `index.html`, `skills-lock.json`, `public/`: they hold other people's changes.
- Every task changes what the owner sees: show pictures or screenshots and wait for approval before committing.
- Each task ticks its line in `docs/PROGRESS.md`, section "Monster bahan", with one or two lines of notes.

## Review Focus

- A fight where nobody drops anything (`camp_raid` in the forest): the card names the place's ingredient only (Task 1 test).
- Two of the same ingredient: the card says `Wild Greens x2`, not the name twice (Task 1 test).
- A swapped foe that is itself in the table (docks: goblin becomes thrower): it is swapped once, never again (Task 4 test).
- A fight that names a leader whose kind was swapped (`mire_den`, ogre becomes brute): the goal points at a foe that is there (Task 4 test).
- A run saved before this plan: it loads, and its next fight starts (Task 4 test).

## Browser check (Tasks 1 and 4)

Use `preview_start` with name `dev`. Back up `localStorage` first, put it back at the end and confirm it matches. Set `ladle-n-lance-muted` to `1`. Reach a state with `const { session } = await import('/src/scenes/session.ts')`. The Browser pane must be visible, and loading can take 20 seconds after a reload. Nothing may overlap, be cut off, or log an error. Stop the server you started.

---

### Task 1: Ingredients you can see coming

**Files:**
- Modify: `src/core/run.ts` (`rewardAt`, `finishCombat`), `src/scenes/tree.ts` (`nodeParts`), `src/scenes/MapScene.ts` (fight panel)
- Test: `src/core/threat.test.ts`, `src/core/run.test.ts`

**Interfaces:**
- Produces: `dropsOf(theme: ThemeId, foes: string[], bossOf?: number): string[]`, exported from `src/core/run.ts`: ingredient ids in the order they are paid. `bossOf` is the area whose boss is fought.
- Produces: `Run.rewardAt(index)` also returns `ingredients: string[]` (names, repeats collapsed to `Wild Greens x2`); empty for a treasure.

- [ ] **Step 1: Write the failing tests**

In `run.test.ts`:

```ts
describe('what a won fight drops', () => {
  test('the place first, then a foe with something else to give', () => {
    expect(dropsOf('kitchen', ['thug', 'rat'])).toEqual(['wild_greens', 'game_meat']);
    expect(dropsOf('rooftops', ['rat', 'plague_rat'])).toEqual(['game_meat', 'odd_scrap']);
  });
  test('the same twice when the foes have nothing else', () => {
    expect(dropsOf('rooftops', ['rat', 'thug'])).toEqual(['game_meat', 'game_meat']);
  });
  test('the place alone when no foe gives anything', () => {
    expect(dropsOf('forest', ['orc', 'goblin'])).toEqual(['wild_greens']);
  });
  test('a boss adds its own', () => {
    expect(dropsOf('docks', ['boss', 'rat'], 0)).toEqual(['harbor_fish', 'game_meat', 'golden_stock']);
  });
});
```

Extend the `rewardAt` test in `threat.test.ts`: for each fight it already walks, with an empty pantry before the fight, `told.ingredients` names the same things, in the same order, as `run.lastDrops` after the win. Add one case with `run.themes[0] = 'rooftops'` at the encounter `alley` (a thug and two rats): `ingredients` is `['Game Meat x2']`.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/core/run.test.ts src/core/threat.test.ts`
Expected: FAIL, `dropsOf` is not exported and `ingredients` is undefined.

- [ ] **Step 3: Implement**

`dropsOf` takes the first foe drop that differs from `THEME_DROP[theme]`, else the first foe drop. `finishCombat` loops over `dropsOf(this.theme, this.fight.foes, wasBoss ? this.area : undefined)` in place of its own list; `rewardAt` uses it with `foesAt(index)`.

- [ ] **Step 4: Show it**

In `nodeParts` and in the fight panel of `MapScene`, the ingredients follow the coins: `25 coins, Wild Greens, Game Meat, Elite Crest`.

- [ ] **Step 5: Run the tests and build**

Run: `npx vitest run src/core/run.test.ts src/core/threat.test.ts src/core/cooking.test.ts` and `npm run build`
Expected: PASS, build succeeds.

- [ ] **Step 6: Browser check** at 1024x768 and 1440x810: three route cards side by side including an elite one, the map's hover line, and the fight panel for a plain and a boss fight. The longest line wraps inside its card.

- [ ] **Step 7: Show the owner, wait, then commit** `feat: bahan terlihat di kartu rute`

---

### Task 2: Four standing pictures

**Files:**
- Create: `assets/source/monsters/<id>/south-east.png` for `crab`, `mushroom`, `chili_lizard`, `boar`

**Interfaces:**
- Produces: four transparent 64x64 pictures facing down and to the right, feet on the bottom row, body no taller than 56px.

- [ ] **Step 1: Check the balance.** Need 4. If there are fewer, stop and tell the owner when it refills.

- [ ] **Step 2: Make them** with `create_image_pixen`: 64x64, `no_background: true`, `view: "low top-down"`, `direction: "south-east"`, `outline: "single color black outline"`, `detail: "medium detail"`. One generation each:

| Id | Description |
| --- | --- |
| `crab` | stocky harbor crab monster, one oversized claw held like a shield, barnacles on a rust-orange shell, small angry eyes on stalks |
| `mushroom` | walking mushroom monster, wide speckled brown cap, short stem body with two stubby legs, scowling, faint green spores under the cap |
| `chili_lizard` | small upright lizard monster with glossy red chili-pepper scales, green stem-like crest on its head, smoke at its mouth |
| `boar` | heavy wild boar monster, dark bristly mane, big curved tusks, head low and ready to charge |

- [ ] **Step 3: Put them beside the old ones.** Make one sheet at 4x, whole-number scale, with the goblin, rat and thug next to the four, on the floor colour of a place each one lives in. Look at it before sending: is the outline as dark, the pixel size the same, and the ingredient readable at 1x?

- [ ] **Step 4: Show the owner and wait.** Redo only what they reject, from the spare generations. Write each asset id and seed in the PROGRESS note.

- [ ] **Step 5: Commit** `feat: gambar contoh empat monster bahan` with only the four pictures and `docs/PROGRESS.md`.

---

### Task 3: Every pose

**Files:**
- Create: `art/build_monsters.py`, `assets/source/monsters/<id>/north-east.png`, `assets/source/monsters/<id>/attack-<facing>.png`
- Create (by the script): `assets/sprites/<id>/{rotations,attack,hit,down}/`

**Interfaces:**
- Consumes: the four approved pictures of Task 2.
- Produces: for each id, `rotations/{south-east,south-west,north-east,north-west}.png` (64x64), and `attack` (320x80, four frames), `hit` (80x80), `down` (80x80) for `south-east` and `north-east`. No `idle`: the game then uses its own breathing motion.

- [ ] **Step 1: Check the balance.** Need 12. With fewer, do whole monsters, one at a time, and leave the rest for the next night.

- [ ] **Step 2: The back view**, one generation each: `edit_image_pixen` on the south-east picture, "the same creature seen from behind, facing up and to the right, its face hidden". Same size, colours and outline.

- [ ] **Step 3: The attacks**, two generations each: `animate_image_pixminimax`, `frame_count: 4`, `direction` set, `view: "low top-down"`, on the standing picture padded to 80x80 with its feet on row 69. Motions: crab snaps its big claw forward; mushroom rears back and shakes out spores; chili lizard leans in and spits; boar lunges with its tusks. The projectile and flame come from the game, so none in the picture. Save the four generated frames as one 320x80 strip.

- [ ] **Step 4: Write `art/build_monsters.py`**, run from the repo root as `python art/build_monsters.py`. It places both views with feet on the bottom row of 64x64, mirrors them for the west, copies the attack strips, makes `hit` from the standing picture on the 80x80 frame (feet on row 69; the game adds the flash and squash), and `down` from the standing picture turned 90 degrees with its lowest row at 71. Quarter turns and mirroring only: no scaling, no smoothing.

- [ ] **Step 5: Check the files.** The sizes match the interface above, every edge is fully opaque or fully transparent, and the feet do not jump between the four attack frames by more than 2px.

- [ ] **Step 6: Show the owner** one sheet at 4x with every pose, and one looping GIF per attack at 12 frames a second. Wait.

- [ ] **Step 7: Commit** `feat: pose lengkap empat monster bahan`

---

### Task 4: Monsters in their places

**Files:**
- Create: `src/data/cast.ts`
- Modify: `src/data/enemies.ts`, `src/data/cooking.ts` (`FOE_DROP`), `src/core/run.ts` (`foesAt`, the waves in `startCombat`), `src/scenes/sprites.ts` (`SINK`), `src/scenes/CombatScene.ts` (health bar height), `docs/spec.md`, `docs/PROGRESS.md`
- Test: create `src/core/cast.test.ts`; modify `src/core/threat.test.ts` (two tests that compare foes with the raw encounter), `src/core/cooking.test.ts`

**Interfaces:**
- Consumes: `dropsOf` (Task 1), the sprite folders (Task 3).
- Produces: `CAST: Record<ThemeId, Record<string, string>>` and `castFor(theme: ThemeId, type: string): string` in `src/data/cast.ts`; a kind not in the table comes back unchanged.

- [ ] **Step 1: Measure before changing anything.** Write a throwaway test in the scratchpad that plays greedy runs with `playRun`'s policy (copy what it needs from `sim.test.ts`) and prints, per place, fights and percent won, and the percent of runs won. Seeds 1 to 200, split over four files that run at the same time, so it takes about a minute. Keep the numbers.

- [ ] **Step 2: Write the failing tests** in `cast.test.ts`:

```ts
test('every swap leads from a real foe to a real foe, and bosses stay', () => {
  for (const swaps of Object.values(CAST)) for (const [from, to] of Object.entries(swaps)) {
    expect(ENEMIES[from]).toBeDefined();
    expect(ENEMIES[to]).toBeDefined();
    expect(from).not.toMatch(/^boss/);
    expect(to).not.toMatch(/^boss/);
  }
});
test('a swap happens once', () => {
  expect(castFor('docks', 'goblin')).toBe('thrower');
  expect(castFor('rooftops', 'goblin')).toBe('chili_lizard');
  expect(castFor('forest', 'thug')).toBe('boar');
  expect(castFor('forest', 'rat')).toBe('rat');
});
test('no machines in the woods, no goblins in town', () => {
  const at = (t: ThemeId) => Object.values(ENCOUNTERS).filter((e) => !e.enemies.includes('scrap_drone') && !e.enemies.includes('boss4'))
    .flatMap((e) => [...e.enemies, ...(e.waves ?? []).flatMap((w) => w.enemies)]).map((f) => castFor(t, f));
  for (const t of ['forest', 'magical_forest', 'swamp'] as const) for (const f of ['dread_mech', 'dread_suit', 'thug']) expect(at(t)).not.toContain(f);
  for (const t of ['alley', 'rooftops', 'kitchen', 'docks'] as const) for (const f of ['goblin', 'orc', 'ogre', 'dread_mech']) expect(at(t)).not.toContain(f);
});
test('each monster adds an ingredient its place does not give, somewhere', () => {
  for (const m of ['crab', 'mushroom', 'chili_lizard', 'boar']) {
    expect(Object.entries(CAST).some(([t, s]) => Object.values(s).includes(m) && FOE_DROP[m] !== THEME_DROP[t])).toBe(true);
  }
});
```

Three more, driven through a `Run`: at `mire_den` with `run.themes[1] = 'alley'`, the fight's goal id is `brute1` and that unit is on the board; at `boss3` with `run.themes[2] = 'forest'`, the wave of turn 4 brings a mushroom and no thrower; a snapshot of a run at a fight, restored, starts that fight. In `threat.test.ts` the two comparisons expect `castFor(run.theme, type)`. In `cooking.test.ts`, assert the four new `FOE_DROP` entries.

- [ ] **Step 3: Run them to see them fail**

Run: `npx vitest run src/core/cast.test.ts`
Expected: FAIL, `../data/cast` does not exist.

- [ ] **Step 4: Add the data.** `enemies.ts`:

```ts
  crab: { id: 'crab', type: 'armored', hp: 18, move: 2, damage: 2, resist: 1, role: 'bodyguard', guards: true },
  mushroom: { id: 'mushroom', type: 'ranged', hp: 11, move: 2, damage: 0, range: 3, inflicts: 'poison', role: 'charger' },
  chili_lizard: { id: 'chili_lizard', type: 'ranged', hp: 11, move: 4, damage: 0, range: 3, inflicts: 'burn', role: 'hunter' },
  boar: { id: 'boar', type: 'beast', hp: 20, move: 4, damage: 3, role: 'shover' },
```

`FOE_DROP`: crab `harbor_fish`, mushroom `wild_greens`, chili lizard `rock_spice`, boar `game_meat`. `cast.ts`:

```ts
const town = { orc: 'thug', ogre: 'brute', dread_mech: 'bouncer', dread_suit: 'brute' };
const wild = { thug: 'boar', harpooneer: 'goblin', thrower: 'mushroom', bouncer: 'orc', dread_mech: 'orc', dread_suit: 'ogre' };

export const CAST: Record<ThemeId, Record<string, string>> = {
  alley: { ...town, goblin: 'mushroom' },
  rooftops: { ...town, goblin: 'chili_lizard', thrower: 'chili_lizard' },
  kitchen: { ...town, goblin: 'mushroom', thrower: 'chili_lizard' },
  docks: { ...town, thug: 'crab', orc: 'crab', goblin: 'thrower' },
  foundry: { goblin: 'scrap_drone', harpooneer: 'scrap_drone', thrower: 'chili_lizard', orc: 'thug', ogre: 'dread_suit', bouncer: 'dread_mech', brute: 'dread_mech' },
  forest: wild,
  magical_forest: { ...wild, goblin: 'mushroom', harpooneer: 'mushroom' },
  swamp: { ...wild, thug: 'crab' },
};
```

- [ ] **Step 5: Use it** in `foesAt`, before the extra foes and ranks are picked, and for each wave in `startCombat`.

- [ ] **Step 6: Run the tests**

Run: `npx vitest run src/core/cast.test.ts src/core/threat.test.ts src/core/cooking.test.ts src/core/run.test.ts src/core/foes.test.ts src/core/ai.test.ts` and, at the same time, `npx vitest run src/core/sim.test.ts`
Expected: PASS.

- [ ] **Step 7: Measure again** with the script of Step 1. If the fights won in one place, or the runs won overall, moved by more than 10 points, change `hp` or `damage` of the monsters living there, never the encounters or the old foes, and measure again. Put the before and after numbers in the PROGRESS note, and correct the monster table in the spec if a number changed.

- [ ] **Step 8: Browser check.** For each monster, in one of its places: standing, attacking, hit and down, in all four directions; its feet on its tile (`SINK` if a four-legged body stands behind it); the health bar just above its head (`CombatScene` gives everything but the rat the height of a person); a rank name such as `Elite Boar 1`; the tooltip; its poison or burn. Then a docks and a forest fight in areas 1 and 3, and a route card that names a monster, at 1024x768 and 1440x810.

- [ ] **Step 9: Documents.** A short paragraph in `docs/spec.md` on foes per place and what they drop. In `docs/PROGRESS.md`, mark stage 3C-1 done, and note that `docs/repo_map.md` lacks `src/data/cast.ts` and `art/build_monsters.py`, and `assets/README.md` lacks the monsters.

- [ ] **Step 10: Run everything once:** `npm test` and `npm run build`. Expected: PASS.

- [ ] **Step 11: Show the owner, wait, then commit** `feat: monster bahan dan musuh per tempat`
