# Cerita dan Penutup (Tahap 3A) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A run opens with the story of Nyxthar, gets brighter each area, and ends on its own page.

**Architecture:** Story text and the choice of ending are plain TypeScript in `src/data/story.ts` and `src/core/ending.ts`, tested without a browser. The pages reuse the recipe-book pieces (`mapBook`, `bookPages`, `stamp`, `illustrationUrl`). One table, `src/data/sky.ts`, holds the light of each area for both the menus (a CSS variable) and the fights (a tint and an extra glow layer behind the board).

**Tech Stack:** TypeScript, Vite, Phaser 4 (menus are DOM), Vitest, PixelLab for four pictures.

**Spec:** `docs/superpowers/specs/2026-12-22-cerita-dan-penutup-design.md`

## Global Constraints

- No change to rules, numbers or rewards. `endRun`, `bury` and `Run` stay as they are.
- `src/core` must not import Phaser. In-game text is English, copied word for word from the spec.
- The board, units, tile highlights, text and book pages are never tinted.
- Every selector in `book.css` starts with `.paper` or `body:has(#ui > .paper)`; no `:is(a, b)`. Smallest text 14px. One red stamp per screen.
- Phaser 4: read the matching skill (`sprites-and-images`) for API names. No new dependencies.
- Run only the test files named in the task; `npm run build` must pass.
- One commit per task, by explicit path, no co-author or tool attribution, no push. The tree holds other people's uncommitted files: never stage or edit `assets/README.md`, `docs/repo_map.md`, `docs/AGENT_SETUP.md`, `index.html`, `skills-lock.json`.
- Each task ticks its line in `docs/PROGRESS.md`, section "Cerita dan penutup", with one or two lines of notes.

## Review Focus

- A Classic run that was won or left early, with someone fallen: the page must name who is gone, not only after a defeat (Task 1 test).
- A save from before modes existed (`run.mode` undefined) that ends in defeat: nobody is removed, so the page must not say they are (Task 1 test).
- A save with a broken `introSeen` value: the save is kept and the story shows again (Task 2 test).
- Pressing `Escape` on the opening while a run is in progress: that run must still be there (Task 2, browser check).
- A click in Camp that redraws the tab, or an area change inside one session: the light must match `run.area` (Task 3, browser check).

## Browser check (every task)

Use `preview_start` with name `dev`, at 1440x810 and 1024x768. Back up `localStorage` first, put it back at the end and confirm it matches. Set `ladle-n-lance-muted` to `1`. Reach a state with `const { session } = await import('/src/scenes/session.ts')`, change `session.run`, then click to redraw. Nothing may overlap, be cut off, or log an error. Stop the server you started.

---

### Task 1: The three endings

**Files:**
- Create: `src/data/story.ts`, `src/core/ending.ts`, `src/core/ending.test.ts`
- Modify: `src/scenes/MapScene.ts` (`stopArt`, `nextStep`), `docs/PROGRESS.md` (new section "Cerita dan penutup" with a table of the 4 tasks)

**Interfaces:**
- Consumes: `Run.status()`, `Run.mode`, `Run.fallen: Set<string>`, `Run.roster`; `runHaul(run)` from `core/meta`; `describeHaul(haul)` from `scenes/session`; `illustrationUrl(id)` from `scenes/book`.
- Produces:
  - `src/data/story.ts`: `type StoryPage = { art: string; title: string; lines: string[] }`; `INTRO: StoryPage` (art `story_intro`); `ENDINGS: Record<'feast' | 'eaten' | 'home', StoryPage>` (art `ending_feast`, `ending_eaten`, `ending_home`); `EATEN_CLASSIC: string`, `EATEN_CASUAL: string`. `ENDINGS.eaten.lines` holds only its first line.
  - `src/core/ending.ts`: `endingOf(run: Pick<Run, 'status' | 'mode' | 'fallen' | 'roster'>): StoryPage | null`

- [ ] **Step 1: Write the failing tests** in `src/core/ending.test.ts`

```ts
import { describe, expect, test } from 'vitest';
import { newMeta } from './meta';
import { endingOf } from './ending';
import type { Run } from './run';

const roster = newMeta(1).roster;
const [a, b] = roster;
const run = (status: ReturnType<Run['status']>, mode?: Run['mode'], fallen: string[] = []) =>
  ({ status: () => status, mode, fallen: new Set(fallen), roster }) as Parameters<typeof endingOf>[0];

describe('endingOf', () => {
  test('a run in progress has no ending', () => {
    expect(endingOf(run('ongoing', 'classic'))).toBeNull();
  });

  test('each way to end has its own page', () => {
    expect(endingOf(run('won', 'casual'))!.title).toBe('The Feast Is Served');
    expect(endingOf(run('lost', 'casual'))!.title).toBe('Eaten');
    expect(endingOf(run('extracted', 'casual'))!.title).toBe('Safely Home');
  });

  test('Classic names who is gone, whichever way the run ended', () => {
    for (const status of ['won', 'lost', 'extracted'] as const) {
      expect(endingOf(run(status, 'classic', [a.id, b.id]))!.lines.at(-1)).toBe(`Lost for good: ${a.name}, ${b.name}.`);
    }
    expect(endingOf(run('won', 'classic'))!.lines.join(' ')).not.toContain('Lost for good');
  });

  test('Casual and saves without a mode lose nobody', () => {
    for (const mode of ['casual', undefined] as const) {
      const text = endingOf(run('lost', mode, [a.id]))!.lines;
      expect(text).toEqual(['Nyxthar swallowed the crew whole.', 'It did not like the taste, and spat everyone back out.']);
    }
  });

  test('asking twice does not add the lines twice', () => {
    endingOf(run('lost', 'classic', [a.id]));
    expect(endingOf(run('lost', 'classic', [a.id]))!.lines).toHaveLength(3);
  });
});
```

- [ ] **Step 2: Run them:** `npx vitest run src/core/ending.test.ts`. Expected: FAIL, `./ending` not found.
- [ ] **Step 3: Write `src/data/story.ts` and `src/core/ending.ts`** with the text of the spec. Build a new `lines` array on each call.
- [ ] **Step 4: Run them again.** Expected: 5 pass.
- [ ] **Step 5: Show the page in `MapScene`.**
  - `stopArt()`: when `endingOf(session.run)` is not null, return `[picture(url, 'event-pic', title)]`, or `[el('div', { class: 'event-plate' })]` while the file is missing. This goes before the current early return.
  - `nextStep()`: the finished-run branch returns `panel('', title, ...)` with one `p.book-text` per line, then `p.book-text` reading `` `Brought home: ${describeHaul(runHaul(run))}` ``, then the existing `To title` stamp.
- [ ] **Step 6: Browser check:** all three endings, plus Classic with ten fallen crew with long names at 1024x768: the stamp stays reachable.
- [ ] **Step 7:** `npm run build`, tick PROGRESS, commit `feat: halaman akhir run`.

### Task 2: The opening

**Files:**
- Modify: `src/core/meta.ts` (type `Meta`), `src/core/save.ts` (`load`), `src/core/save.test.ts`, `src/scenes/TitleScene.ts`, `docs/PROGRESS.md`

**Interfaces:**
- Consumes: `INTRO: StoryPage` from `src/data/story.ts`; `bookPages`, `stamp`, `illustrationUrl` from `scenes/book`.
- Produces: `Meta.introSeen?: boolean` (`/** The opening story has been read. */`).

- [ ] **Step 1: Write the failing test** in the `load` block of `src/core/save.test.ts`

```ts
  test('the opening is remembered; a broken value only shows it again', () => {
    expect(newMeta().introSeen).toBeUndefined();
    expect(load(JSON.stringify({ ...fresh(), introSeen: true })).introSeen).toBe(true);
    const broken = load(JSON.stringify({ ...fresh(), runs: 3, introSeen: 'yes' }));
    expect(broken.runs).toBe(3);
    expect(broken.introSeen).toBeUndefined();
  });
```

- [ ] **Step 2: Run it:** `npx vitest run src/core/save.test.ts`. Expected: FAIL, `introSeen` is `'yes'`.
- [ ] **Step 3: Add the field, and in `load` delete it unless it is `true`,** next to the line that drops an unknown `mode`.
- [ ] **Step 4: Run it again.** Expected: all pass.
- [ ] **Step 5: Add the view `'story'` to `TitleScene`.**
  - Split `beginRun`: it keeps the mode check, then opens the story when `meta.introSeen` is not set, otherwise calls a new method `private startNew()` that plays `turn`, calls `newRun(meta.mode)` and starts `map`.
  - New field `private storyStarts = false`: true when opened by `beginRun`, false when opened by the `Story` button.
  - `private storyView(): HTMLElement`: `book-wrap` with `bookPages`; left the picture (`event-pic`) or an empty `event-plate`; right `h2` with the title, one `p.book-text` per line, and one stamp. `Set out` sets `meta.introSeen = true` and calls `startNew()`. `Back` calls `this.open('title')`.
  - `refresh()` picks this view. `Escape` already returns to the title from every other view.
  - A `Story` button in `.title-footer`, before `Delete save`.
- [ ] **Step 6: Browser check:** first `Start run` shows the story and `Set out` starts the run; the next `New run` skips it; `Escape` during the opening keeps the run in progress and `Continue run` still works; `Story` then `Back`; arrow keys on the title still work; the footer fits at 1024x768.
- [ ] **Step 7:** `npm run build`, tick PROGRESS, commit `feat: cerita pembuka`.

### Task 3: A brighter world

**Files:**
- Create: `src/data/sky.ts`, `src/data/sky.test.ts`
- Modify: `src/scenes/book.css`, `src/scenes/MapScene.ts` (`create`, `backdrop`), `src/scenes/CampScene.ts` (`create`), `src/scenes/scenery.ts` (`drawDocks`, `drawBiomeScenery`), `src/scenes/CombatScene.ts:194-195`, `docs/PROGRESS.md`

**Interfaces:**
- Produces:
  - `type Sky = { veil: string; sea: number; glow: { tint: number; alpha: number } }`
  - `skyOf(area: number): Sky`, clamped to the last entry
  - `drawDocks(scene, grid, origin, sky?: Sky)` and `drawBiomeScenery(scene, theme, grid, origin, sky?: Sky)`; without `sky` they draw what they draw today

| Area | `veil` | `sea` | `glow` |
|---|---|---|---|
| 0 | `rgb(22 26 66 / 45%)` | `0x7d93a8` | `0xffffff`, alpha 0 |
| 1 | `rgb(92 44 78 / 22%)` | `0xa89a98` | `0xffb27a`, alpha 0.45 |
| 2 | `transparent` | `0xd8e4ea` | `0xfff0d0`, alpha 0.95 |

These are starting values. Tune them on screen; the tests below must keep passing.

- [ ] **Step 1: Write the failing tests** in `src/data/sky.test.ts`

```ts
import { expect, test } from 'vitest';
import { balance } from './balance';
import { skyOf } from './sky';

const areas = Array.from({ length: balance.run.areas }, (_, i) => skyOf(i));

test('every area has its own light, and it only gets brighter', () => {
  expect(new Set(areas).size).toBe(balance.run.areas);
  for (let i = 1; i < areas.length; i++) expect(areas[i].glow.alpha).toBeGreaterThan(areas[i - 1].glow.alpha);
});

test('fights in the first area and menus in the last look as they did before', () => {
  expect(areas[0]).toMatchObject({ sea: 0x7d93a8, glow: { alpha: 0 } });
  expect(areas.at(-1)!.veil).toBe('transparent');
});

test('an area past the last keeps the last light', () => {
  expect(skyOf(99)).toBe(areas.at(-1));
});
```

- [ ] **Step 2: Run them:** `npx vitest run src/data/sky.test.ts`. Expected: FAIL, `./sky` not found.
- [ ] **Step 3: Write `src/data/sky.ts`,** then run them again. Expected: 3 pass.
- [ ] **Step 4: Menus.** `.paper` gets `--sky: transparent`, and its background becomes `linear-gradient(var(--sky), var(--sky)), #5f3719 url(...)` in the existing shorthand (the plain colour stays on the last layer). `MapScene.create` and `CampScene.create` call `root.style.setProperty('--sky', skyOf(session.run.area).veil)` right after `mount`, before the level-up branch. `backdrop()` sets `backgroundImage` to the same gradient followed by the picture, so the crew standing in the frame is not tinted.
- [ ] **Step 5: Fights.** `drawDocks` uses `sky.sea` for the sea tint. `drawBiomeScenery` adds, when `sky.glow.alpha > 0`, a second image of the same backdrop with the same position and scale, `Phaser.BlendModes.ADD`, `sky.glow.tint` and `sky.glow.alpha`, at `DEPTH.sea + 1`. `CombatScene` passes `skyOf(run.area)`; the title scene passes nothing.
- [ ] **Step 6: Browser check:** route map, camp, shop, all five camp tabs, and one fight in each of the areas 1, 2 and 3, for `docks`, `alley` and `kitchen` (the darkest and the brightest picture). Tile highlights and hit chances must be as clear as before. Run the contrast script of `2026-12-20-tampilan-buku-resep.md` ("Checking a screen in the browser", step 4) in area 1. Send the owner one picture with the three areas side by side.
- [ ] **Step 7:** `npx vitest run src/data/sky.test.ts src/scenes/book.test.ts src/scenes/scenery.test.ts`, `npm run build`, tick PROGRESS, commit `feat: dunia makin terang tiap area`.

### Task 4: Pictures and documents (needs the owner)

**Files:**
- Create: `assets/illustrations/story_intro.png`, `ending_feast.png`, `ending_eaten.png`, `ending_home.png` (180x200)
- Modify: `src/scenes/book.test.ts` (the `illustrations` list), `docs/spec.md`, `docs/PROGRESS.md`

- [ ] **Step 1: Ask the owner** for at least 4 PixelLab generations, stating how many are left. Do not generate before a yes.
- [ ] **Step 2: Add the four ids to the test list,** taken from the data: `INTRO.art` and `Object.values(ENDINGS).map((e) => e.art)`. Run `npx vitest run src/scenes/book.test.ts`. Expected: 4 fail.
- [ ] **Step 3: Generate one at a time** (the plan allows one job at once) with `create_image_pixen`, 180x200, `low detail`, `selective outline`, view `side`, seed 31. Every prompt starts with "Storybook scene, straight front view:" and ends with "Warm, friendly, flat color shapes, big readable pixels, few colors. No people, no text." In the first three, Nyxthar is "a giant round bodiless head like a dark moon, stone-grey skin, sleepy eyes, a very wide mouth with a small glowing sun ember inside".
  - `story_intro`: Nyxthar fills a dark purple sky above a tiny kingdom with lit windows; a thin orange glow on the horizon.
  - `ending_feast`: a long table with a golden soup pot, a shell bowl with a glowing pearl and a plate of red peppers; Nyxthar behind it, smiling, eyes closed; a bright sun rising in a blue sky.
  - `ending_eaten`: Nyxthar's closed smiling mouth fills the picture; a wooden ladle and one boot stick out between the lips; dark purple sky with stars.
  - `ending_home`: no Nyxthar; a warm cottage kitchen door at dusk, a full ingredient basket and a pot on the doorstep, a winding road behind.
- [ ] **Step 4: Look at each at 3x.** Regenerate only with generations the owner allowed. Run the test again. Expected: all pass.
- [ ] **Step 5: Browser check** of the four pages, then send the owner the pictures and wait for approval.
- [ ] **Step 6: Update `docs/spec.md`:** a dated line for this change, and "Fokus gameplay, bukan cerita" becomes "Fokus gameplay, dengan cerita singkat". Record the PixelLab asset ids, seed and date in the PROGRESS row.
- [ ] **Step 7:** `npm run build`, commit `feat: gambar cerita dan penutup`.
