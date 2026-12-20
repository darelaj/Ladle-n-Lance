# Tampilan Buku Resep Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task, one task per session. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every menu screen outside combat looks like the crew's recipe book, with the same actions as today.

**Architecture:** A new stylesheet, `src/scenes/book.css`, holds the whole look under one root class, `.paper`. A screen moves to the new look by getting that class, one screen or tab at a time, so combat and screens not done yet keep the old style. `src/scenes/book.ts` holds the few shared DOM pieces. Illustrations are optional files: a screen shows one when it exists and a plain backdrop when it does not.

**Tech Stack:** TypeScript, Vite, Phaser 4 (menus are DOM), Tailwind 4, Vitest, Pillow for baked pixel art.

**Spec:** `docs/superpowers/specs/2026-12-20-tampilan-buku-resep-design.md`. **Look to match:** `docs/concept/ui/recipe-book-cook.html` (throwaway: copy its look, not its code).

## Global Constraints

- No change to rules, numbers or content. `src/core` and `src/data` stay untouched, and so does `CombatScene.ts`.
- Never edit `.window`, `.btn`, `.pill`, `.badge`, `h1`, `h2` or any other shared rule in `style.css`. Override them in `book.css`, under `.paper`.
- `book.css` is plain CSS without `@apply`, imported in `src/main.ts` after `style.css`. Keyframe names start with `paper-`.
- Colours: ink `#3a2314`, faded ink `#75553a`, paper `#f3e4bf`, line `#c9a873`, red `#a8322a`, green `#41692b`, text gold `#8a5a0e`, fill gold `#d99a34` (never text), tab `#cfae75` with text `#5c3d22`.
- Class, stop and item colours (`CLASS_COLOR`, `NODE_COLOR`, shop accents) are only fills or borders on paper, never text.
- Hard edges: no rounded corners, no glow. Smallest text 14px. Disabled controls use faded ink, not opacity.
- One red stamp per screen, for its main action. Other actions are paper buttons with a line border.
- Layout reflows with grid or flex. Never shrink a screen with `transform: scale` (the mockup does; do not copy that).
- 1440x810: Cook, Party and Gear show everything without scrolling. 1024x768: still two pages filling the screen, long lists scroll inside their page, the stamp is always visible. Below 1024 wide: pages stack.
- Tooltips (`title`), keyboard control and sounds stay as they are.
- In-game text is English; code names and comments are English. No new dependencies.
- Run only the test files named in the task; `npm run build` must pass.
- One commit per task, `feat: ...` or `chore: ...`, no co-author or tool attribution. Commit by path: the tree holds other people's uncommitted files.
- Each task ticks its line under "Tampilan buku resep" in `docs/PROGRESS.md` and includes it in its commit.

## Review Focus

- A book rule leaks into the combat HUD (Task 2, automated test).
- Clicking something in a long list jumps the page back to the top: `CampScene.refresh()` restores scroll by the children of `.camp-body.tab-<name>` (Tasks 2, 3, 8).
- A large roster with long names, wounds and an open infirmary pushes the stamp or `Continue` off the page (Tasks 3, 6).
- Errors such as a refused `leaveCamp()` or a purchase that fails must stay visible (Tasks 2, 6).
- Drag and drop of gear, arrow keys on Class and Skills, and arrows and Escape on the title screen stop working after the markup changes (Tasks 3, 7, 8).

## Checking a screen in the browser

There is no DOM test environment, so every screen task ends with this check, at 1440x810 and at 1024x768.

1. `preview_start` with name `dev`. Back up `localStorage` (`JSON.stringify(localStorage)`) and restore it at the end. Set the corner button to `Sound: Off`.
2. If the Browser pane is hidden, `requestAnimationFrame` never fires and the game stays blank. Work around it: from the page, fetch `/`, insert `<base href="/">` and a script that replaces `requestAnimationFrame` with `(f) => setTimeout(() => f(performance.now()), 16)` at the start of `<head>`, and load the result as the `srcdoc` of a full-size iframe. Work inside that iframe. Do not wait for the pane to become visible.
3. Reach a screen: start a run from the title. For a state that is hard to reach, run `const { session } = await import('/src/scenes/session.ts')` in the page, change `session.run` (for example `run.pantry`, `run.injuries`, `run.coins`), then reopen the screen by clicking.
4. Run this in the page. It must return two empty lists, apart from lists meant to scroll:

```js
const lum = (c) => { const [r, g, b] = c.match(/[\d.]+/g).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const bg = (n) => { for (; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/, 0\)$/.test(c)) return c; } return 'rgb(0, 0, 0)'; };
const texts = [...document.querySelectorAll('.paper *')].filter((n) => n.offsetParent && [...n.childNodes].some((c) => c.nodeType === 3 && c.data.trim()));
({ cut: texts.filter((n) => n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== 'inline').map((n) => n.textContent),
  faint: texts.filter((n) => { const [a, b] = [lum(getComputedStyle(n).color), lum(bg(n))].sort((x, y) => y - x); return (a + .05) / (b + .05) < 4.5; }).map((n) => n.textContent) })
```

5. Take a screenshot and look at it: nothing overlaps, and it reads like the mockup. No console errors.
6. Start a fight and compare the combat HUD with the one before the task: it must look the same.
7. Restore `localStorage`, reset the viewport with preset `desktop`, stop the server you started.

---

### Task 1: Ingredient art

**Files:**
- Create: `art/ingredient_icons.py`, `assets/ingredients/*.png`, `src/scenes/ingredients.ts`, `src/scenes/ingredients.test.ts`
- Modify: `assets/README.md` (one row; the file has someone else's uncommitted edits, so stage only your line with `git apply --cached`), `docs/repo_map.md` (same care), `docs/PROGRESS.md` (new section "Tampilan buku resep" with a table of the 11 tasks)

**Interfaces:**
- Produces: `ingredientUrl(id: string): string | undefined`, `bowlUrl(category?: Category): string` (no category means the empty bowl; `Category` comes from `src/data/cooking.ts`).

- [ ] **Step 1: Write the failing test**

```ts
it('has an icon for every ingredient', () => {
  for (const id of Object.keys(INGREDIENTS)) expect(ingredientUrl(id), id).toBeTruthy();
  expect(ingredientUrl('nope')).toBeUndefined();
});
it('has a bowl for every category and an empty one', () => {
  const urls = [undefined, ...new Set(Object.values(INGREDIENTS).map((i) => i.category))].map((c) => bowlUrl(c));
  expect(urls.every(Boolean)).toBe(true);
  expect(new Set(urls).size).toBe(urls.length);
});
```

- [ ] **Step 2: Run `npx vitest run src/scenes/ingredients.test.ts`.** Expected: FAIL, module not found.
- [ ] **Step 3: Write `art/ingredient_icons.py`** in the style of `art/fx_sprites.py`. Port the shapes and colours of `ICON` and `bowl()` from the mockup one to one, with outline `#2d170d`. Output: 8 icons of 24x24 named `<ingredient id>.png`, and 96x56 bowls `bowl-empty.png` and `bowl-<category>.png`, where only the soup strip differs (`SOUP` in the mockup). The bowls contain no ingredients: the screen lays the icons behind them.
- [ ] **Step 4: Write `src/scenes/ingredients.ts`** with `import.meta.glob`, like `src/scenes/icons.ts`.
- [ ] **Step 5: Run the script, then the test.** Expected: PASS. Open two of the PNGs and compare them with the mockup.
- [ ] **Step 6: `npm run build`, then commit** `feat: ikon bahan dan mangkuk masakan`.

### Task 2: Book base and the Cook tab

**Files:**
- Create: `src/scenes/book.css`, `src/scenes/book.ts`, `src/scenes/book.test.ts`, `src/scenes/dish.ts`, `src/scenes/dish.test.ts`
- Modify: `src/main.ts`, `vite.config.ts`, `src/scenes/CampScene.ts`, `src/scenes/cookPanel.ts`, `src/scenes/style.css` (delete the `Camp > Cook` block at the end)

**Interfaces:**
- Consumes: `ingredientUrl`, `bowlUrl` (Task 1).
- Produces, in `book.ts`:
  - `bookPages(left: Child[], right: Child[], opts?: { cls?: string; bookmarks?: HTMLElement[] }): HTMLElement`: the cover with two `.book-page` children. `cls` goes on the element that holds the pages.
  - `bookWide(children: Child[], cls?: string): HTMLElement`: one page as wide as the book. Export the `Child` type from `dom.ts`.
  - `stamp(label: string, onClick: () => void, opts?: { disabled?: boolean; title?: string }): HTMLElement`: the red main action.
  - `crewStrip(roster: Character[], selected: string, pick: (id: string) => void): HTMLElement`: a row of portrait buttons with names, for screens that switch person.
  - `illustrationUrl(id: string): string | undefined`: from `assets/illustrations/<id>.png`; an empty folder is fine.
- Produces, in `dish.ts` (pure, no DOM): `effectParts(e: DishEffect): { text: string; loss: boolean }[]` and `describeEffect(e)`, moved from `cookPanel.ts`. Update its importers.
- Produces, in `CampScene.ts`: `const BOOK_TABS: readonly Tab[] = ['Cook']`. The root has class `paper` only while `this.tab` is in it. Later tasks add their tab.

- [ ] **Step 1: Let tests read the stylesheet.** Add `css: { include: [/book\.css/] }` to `test` in `vite.config.ts`. Without it, `?raw` on a CSS file gives an empty string in Vitest.
- [ ] **Step 2: Write the failing tests.**

```ts
// book.test.ts
import css from './book.css?raw';
const token = (name: string) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`))![1];
it.each([['ink', 'page'], ['ink-soft', 'page'], ['red', 'page'], ['green', 'page'], ['gold-ink', 'page'], ['tab-ink', 'tab']])('%s is readable on %s', (text, back) => {
  expect(contrast(token(text), token(back))).toBeGreaterThanOrEqual(4.5); // contrast(): WCAG ratio, a local helper in this test
});
it('only styles what is inside .paper, so combat keeps its look', () => {
  // selectors(): strips comments and @keyframes blocks, unwraps @media, splits lists on top-level commas
  const outside = selectors(css).filter((s) => !s.startsWith('.paper') && !s.startsWith('body:has(#ui > .paper)'));
  expect(outside).toEqual([]);
});
// dish.test.ts
it('lists a dish effect piece by piece and marks losses', () => {
  expect(effectParts({ mods: { str: 2, spd: -1 }, coinMult: 0.1 })).toEqual([
    { text: 'Str +2', loss: false }, { text: 'Spd -1', loss: true }, { text: 'Coins +10%', loss: false }]);
  expect(describeEffect({})).toBe('No effect');
});
```

- [ ] **Step 3: Run both files.** Expected: FAIL, modules not found.
- [ ] **Step 4: Write `book.css`.** `.paper` defines the tokens `--ink --ink-soft --page --line --red --green --gold-ink --gold --tab --tab-ink`, sets `color: var(--ink)`, and repoints the Tailwind colours (`--color-paper`, `--color-muted`, `--color-brass`, `--color-brass-bright`, `--color-brass-dark`, `--color-herb`, `--color-tomato`, `--color-ember`) to readable paper values, so existing utility classes follow. Then the desk background (plain planks; `illustrationUrl('desk')` replaces them when the file exists), cover, pages, spine, top tabs, side bookmarks, stamp, paper buttons, chips, header labels, scrollbars, focus outline in red, and the stamp animation, which is off under `prefers-reduced-motion`. A page also has `background-color: var(--page)`, so contrast can be measured. Restyle the global `Sound` and `Fullscreen` buttons through `body:has(#ui > .paper) .top-controls`, and keep the header clear of them.
- [ ] **Step 5: Write `book.ts` and `dish.ts`.** Run both test files. Expected: PASS.
- [ ] **Step 6: Convert the Cook tab.** In `CampScene.refresh()`, a tab in `BOOK_TABS` gets: header labels (Camp, Area, Active, coins, relics with their tooltips, the error message, `Continue`), the five tabs on top of the cover, then the pages. The crew bar and old header stay for the other tabs. Keep the classes `camp-body tab-cook` on the element that holds the pages, so scroll restoring works. `Continue` is a red label, not a stamp.
- [ ] **Step 7: Rebuild `cookPanel.ts` as pages.** `cookPanel(run, cookbook, state, redraw)` returns the `bookPages` element; `CookState` gains `view: 'dish' | 'recipes'` and `look: string` (the recipe being read).
  - Left: Pantry (`n / size`, a grid of icon and name, `last area` tag, dashed empty slots, the existing hint when empty), In the pot (Main, Main, Extra; clicking a slot empties it and those after it), cooks with portrait, Dex and Lck.
  - Right, `Dish`: picture (bowl over the picked icons), name or `Unknown dish`, stars, effect chips (`? ? ?` when unknown), Success and Great bars, the bored note, and the `Cook` stamp.
  - Right, `Recipes`: `n of 18 found`, two columns, `? ? ?` for unknown ones, details of the chosen recipe including `Cooked n times`. Take 18 from `Object.keys(DISHES).length`.
  - After cooking: the result word (`Great!`, `Done`, `Odd Porridge`) stamped over the picture, the effect, `Already cooked at this camp.`, and no Cook stamp. The animation plays only right after cooking, not on every redraw.
  - Picking an ingredient switches the right page back to `Dish`. Porridge must not reveal the name of an unknown dish.
- [ ] **Step 8: Check in the browser** (section above) with: an empty pantry, a full pantry, an unknown dish, a bored dish, each of the three results, and both bookmarks. Compare with the mockup.
- [ ] **Step 9: `npm run build`, then commit** `feat: tab Cook bergaya buku resep`.

### Task 3: Party and Gear

**Files:** Modify `src/scenes/CampScene.ts`, `src/scenes/sheet.ts`, `src/scenes/infirmary.ts` (classes only), `src/scenes/book.css`

**Interfaces:**
- Consumes: `bookPages`, `stamp`, `crewStrip`, `BOOK_TABS`.
- Produces: `characterSheet(...)` keeps its signature and still returns `[stats, equipment, bag]`.

- [ ] **Step 1: Party.** Left: one card per person (portrait, name, level and class, CP, wound badges, In/Out button; clicking the card selects), then the infirmary when `infirmary()` is not null. Right: the selected person's name, class, two EXP bars, trait, attributes, stats with growth, bonuses, worn gear, condition notes, and `Add to Party`. `Add to Party` is the stamp when the person is out; when in, a paper button `In Active Party` that takes them out. Keep the `Party (!)` tab label.
- [ ] **Step 2: Gear.** Left: `crewStrip`, the figure with its three slots, the stats that gear changes. Right: the bag and the preview. The preview adds one line comparing with what is worn in that slot, for example `Now: Cleaver (Damage +2)` or `Now: nothing`, using `gearModsText`. Click and drag both still work.
- [ ] **Step 3: Add `'Party', 'Gear'` to `BOOK_TABS`.** Remove the old `partyTab` markup that nothing uses any more.
- [ ] **Step 4: Check in the browser** with: 3 people; 8 people with two injuries each, one fallen and one fragile; a full bag of 15. Wear and remove gear by click and by drag, switch person on both tabs, scroll a long list and click in it (it must stay where it was), and press `Continue` with nobody active (the error must show).
- [ ] **Step 5: `npm run build`, then commit** `feat: tab Party dan Gear bergaya buku resep`.

### Task 4: Route map, fight page and drawers

**Files:** Modify `src/scenes/MapScene.ts`, `src/scenes/tree.ts` (`runMapView`, `wayCard`), `src/scenes/book.css`

**Interfaces:**
- Consumes: `bookPages`, `stamp`.
- Produces, in `MapScene.ts`: `mapBook(header: HTMLElement, left: Child[], right: Child[], extras: Child[]): HTMLElement`, the book frame Task 5 also uses. `create()` gives the root the class `paper` for every state except the camp and shop stages (Task 6) and the event stage and level-up (Task 5).

- [ ] **Step 1: Delete code nothing reaches.** `create()` sends camp, shop and event stops to `campHearth`, `shopBazaar` and `eventTome`, so `shop()`, `crewPanel()`, `newsPanel()` and the shop, event and camp branches of `nextStep()` are dead. So is the `infirmary()` call beside `nextStep()`, which only returns something at a camp or shop stop. Confirm with a search, delete them and the imports they leave unused, then `npm run build`.
- [ ] **Step 2: Route page.** Left: `runMapView` on parchment, with ink lines (walked: solid red, open: ink, closed: faded and dashed) and wax-seal stops filled with `NODE_COLOR`. Every stop keeps its label. The page gets a class `theme-<run.theme>` that tints the parchment and names the area: one tint per theme in `THEMES`, light enough to pass the contrast check.
- [ ] **Step 3: Right page for a choice.** `Choose your way` with one paper card per option (foes, goal, reward, notes). Pointing at or focusing a stop on the map shows its text at the bottom of this page. Choosing still takes one click, on the stop or on its card.
- [ ] **Step 4: Right page for the rest.** Fight and boss: enemies, reward, size, `Start fight` stamp, error line. Run over: the result and a `To title` stamp. `Way out` stays under these as a paper note with its two-click confirmation.
- [ ] **Step 5: Header, tray and drawers.** Header labels keep mode, threat with tooltip, coins, haul and `News (n)`; Smoke Bomb, Smelling Salts, Splint Kit and relics stay as small labels. The crew tray sits on the desk under the book. The News drawer is a sheet of note paper over the book.
- [ ] **Step 6: Check in the browser** with: a choice of three ways including an elite, a fight, a boss, a lost run, a won run, a way out, News open, and 8 people in the tray. Check every theme's tint by setting `session.run.theme`.
- [ ] **Step 7: `npm run build`, then commit** `feat: peta rute bergaya buku resep`.

### Task 5: Event, recruit, treasure, relic and level up

**Files:** Modify `src/scenes/MapScene.ts`, `src/scenes/book.css`

**Interfaces:**
- Consumes: `mapBook`, `bookPages`, `stamp`, `illustrationUrl`.

- [x] **Step 1: Event.** Left: the picture `illustrationUrl(ev.id)`; without a file, a framed plain page with the leader's sprite, as now. Right: title, text, choices with their cost, who is in front, hurt crew, error line. Choices are equal, so none is a stamp. The Route Map and News drawers use the paper style.
- [x] **Step 2: Recruit, treasure, relic.** Left: the recruit's portrait, the treasure icon, or for relics the route as now (relics have no art). Right: the same text and buttons as today. Stamps: `Accept`, `Open it`. Relic choices are equal paper cards.
- [x] **Step 3: Level up.** One note card per person over an empty book, with `Continue` as the stamp. At most 8 cards must fit at 1024x768; the list scrolls if it has to, not the stamp.
- [x] **Step 4: Check in the browser** with: an event choice that is too expensive, a recruit with a long trait and tree, a recruit when nobody is left, three relics, and level-ups for 1 and 4 people.
- [x] **Step 5: `npm run build`, then commit** `feat: event, rekrut, harta, dan naik level bergaya buku resep`.

### Task 6: Campfire and shop

**Files:** Modify `src/scenes/MapScene.ts`, `src/scenes/book.css`

**Interfaces:**
- Consumes: `illustrationUrl('camp')`, `illustrationUrl('shop')`, `stamp`.
- Produces: the size rule Tasks 10 and 11 draw for: the picture is 480x270, shown centred at exactly 3 times its size, or 4 times when the window is wider than 1440 or taller than 810. Crew sprites (64x64) on it use the same factor. It may be cropped, never stretched.

- [x] **Step 1: Campfire.** A full-screen picture with the crew standing in front of the fire (up to 6, as now, with name plates; the fallen are marked). Without a file: a plain warm ground with the existing flame sign. Over it, paper cards: Party, Gear, Cook, Class & Skills, Infirmary. Cards open the camp at their own tab: `Party`, `Gear`, `Cook`, `Class`, and `Party` for Infirmary. When someone needs treatment the infirmary itself replaces its card, as now. Keep the badges (items in bag, pantry, class points, injured or fallen) and the elite warning. The bag badge is wrong today: `run.bag` is a method, so `run.bag.length` always reads 0; use `run.bag().length` at both places in `MapScene.ts`.
- [x] **Step 2: Continue from the campfire.** A `Continue` stamp runs `run.leaveCamp()`, as `CampScene` does: on success `saveNow()` and restart the scene; on failure show `r.error` next to the stamp.
- [x] **Step 3: Shop.** The stall picture behind, goods as paper price tags. Keep the filters with counts, the affordable pick, the quote, tooltips and the crew tray. `Leave Outpost` is the stamp. An item that costs too much says `Need n` in red. Rock Spice uses `ingredientUrl('rock_spice')` instead of the mortar icon. Show `infirmary()` here when it is not null: the Splint Kit and Smelling Salts texts promise treatment "at a camp or a shop", but today's shop screen never shows it.
- [x] **Step 4: Check in the browser** with: a healthy crew, an injured and fallen crew with and without salts, a refused `Continue`, each shop filter, no coins, a full pantry when buying Rock Spice (the error must show), and 8 people.
- [x] **Step 5: `npm run build`, then commit** `feat: api unggun dan toko bergaya buku resep`.

### Task 7: Title, Loadout and Growth

**Files:** Modify `src/scenes/TitleScene.ts`, `src/scenes/start.ts`, `src/scenes/forms.ts` (`recipeRows`), `src/scenes/book.css`

**Interfaces:**
- Consumes: `bookPages`, `stamp`, `crewStrip`.

- [ ] **Step 1: Title.** The pier and crew stay. The menu becomes paper: the stamp is `Continue run` when a run is in progress, otherwise `Start run`. Keep `.title-nav > button` as the structure, because the arrow keys look for it. `.paper` must not paint a desk over the pier here.
- [ ] **Step 2: Loadout.** A book: `crewStrip` and starting gear on the left, the rest of `startPanel` on the right. `Back` is a label in the header.
- [ ] **Step 3: Growth.** A book: left has the person, recipes and class guide (this page may scroll), right has the universal tree, already in parchment colours, and `Reset tree`. Replace the `bg-[#1a130f]` boxes here and in `forms.ts` `box` with a class `note-box` that `style.css` defines with today's look and `book.css` overrides.
- [ ] **Step 4: Check in the browser** with: no save, a run in progress, no mode chosen (error shows), `Delete save` confirmation (do not confirm on the real save), arrow keys and Escape, 8 people, and every hidden node state of the tree.
- [ ] **Step 5: `npm run build`, then commit** `feat: layar judul, Loadout, dan Growth bergaya buku resep`.

### Task 8: Class and Skills

**Files:** Modify `src/scenes/CampScene.ts`, `src/scenes/classMap.ts`, `src/scenes/forms.ts`, `src/scenes/tree.ts` (`skillScreen`, `classTreeView`), `src/scenes/book.css`

**Interfaces:**
- Consumes: `bookWide`, `crewStrip`, `stamp`, `BOOK_TABS`.

- [ ] **Step 1: See whether the skill tree work is still open.** Read "Pohon skill per karakter" in `docs/PROGRESS.md` and run `git status` on these files. If someone has uncommitted changes in them, stop and tell the owner.
- [ ] **Step 2: Class.** `crewStrip` over the same three columns on one wide page. The stamp is the main action the screen offers for the class on view (switch or promote); without one there is no stamp.
- [ ] **Step 3: Skills.** `crewStrip` over the same tree, preview and loadout. `Learn` is the stamp. The animated preview keeps its dark frame, because it shows the combat board. Skill states must differ by more than colour, as they do now.
- [ ] **Step 4: Add both tabs to `BOOK_TABS`.** Every tab is now in it, so remove `BOOK_TABS`, the old header, the crew bar and the branch that chose between them.
- [ ] **Step 5: Check in the browser** with: a Civilian, a promoted character, a character with a third form, arrow keys on both tabs, learning a skill, switching class, and the scroll position after a click.
- [ ] **Step 6: Run `npx vitest run src/scenes/classCompare.test.ts src/scenes/skillPreview.test.ts src/scenes/treeLayout.test.ts`, `npm run build`, then commit** `feat: tab Class dan Skills bergaya buku resep`.

### Task 9: Clean up and check the whole way through

**Files:** Modify `src/scenes/style.css`, `src/scenes/MapScene.ts`, `docs/spec.md`, `docs/repo_map.md`, `docs/PROGRESS.md`

- [ ] **Step 1: Delete dead styles.** For each class in the menu sections of `style.css` (camp, party, gear, route, shop, crew, news, event, v2 camp, shop and tome), search `src/**/*.ts`, including names built in template strings; delete the rule only when nothing uses it. Leave the combat HUD section and the shared rules alone. If a rule is used only by menus and `book.css` fully replaces it, delete it too.
- [ ] **Step 2: `paper` on every menu.** Every menu root now has the class, so remove the conditions that chose it in `MapScene.ts`.
- [ ] **Step 3: Play through** at 1440x810, then 1024x768: title, Loadout, Growth, start, route, fight, level up, camp with all five tabs, shop, event, recruit, treasure, boss, relic, way out, run over. Win fights by script. Then look at 800x900 once: pages stack and nothing is cut off.
- [ ] **Step 4: Compare the combat HUD** with a screenshot from the commit before Task 1 (use `git worktree` in the scratchpad, not a checkout of this tree).
- [ ] **Step 5: Run the scene tests (`npx vitest run src/scenes`) and `npm run build`. Update the docs, then commit** `chore: bersihkan gaya menu lama`.

### Task 10: Camp illustration, the sample (needs the owner)

**Files:** Create `assets/illustrations/camp.png`. Modify `assets/README.md`.

This may be done any time after Task 6. It spends the owner's PixelLab credits: tell them the cost and wait for a yes before each generation.

- [ ] **Step 1: Agree on the brief with the owner.** 480x270 pixels. A warm evening camp: fire in the middle, tents, a cooking pot, trees. Empty ground in front of the fire for the crew. No people, no text. Quiet edges where the cards sit. Pixels as large as the characters'. If PixelLab cannot make this size or the result is weak, propose Gemini, as for the terrain sheets.
- [ ] **Step 2: Generate, then show it in the game**, in a local build at both sizes, with the crew in front of it.
- [ ] **Step 3: Get the owner's approval.** Without it, nothing is committed.
- [ ] **Step 4: Record the source in `assets/README.md`** (tool, id, prompt, date), `npm run build`, then commit `feat: ilustrasi camp`.

### Task 11: The other illustrations (needs the owner)

**Files:** Create in `assets/illustrations/`: `shop.png` and `desk.png` (480x270), and `back_alley_tinker.png`, `forgotten_shrine.png`, `street_sparring.png`, `scrap_peddler.png`, `night_kitchen.png`, `smugglers_cache.png` (180x200). Modify `assets/README.md`.

Starts only after the camp picture is approved. Use it as the style reference.

- [ ] **Step 1: Give the owner the total cost and the eight one-line briefs**, each event's brief taken from its text in `src/data/events.ts`. Wait for a yes.
- [ ] **Step 2: Make them in this order:** shop, desk, events. Show each one in the game and get its approval before the next. The desk has detail only at its edges, because the book covers the middle.
- [ ] **Step 3: Check that names match.** Every event id in `src/data/events.ts` has a picture: add this to `book.test.ts` with `illustrationUrl`.
- [ ] **Step 4: Record the sources, run `npx vitest run src/scenes/book.test.ts` and `npm run build`, then commit** `feat: ilustrasi toko, meja, dan event`.
