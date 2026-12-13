# Overhaul Fase Class Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (atau subagent-driven-development) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Karakter naik level dengan stat acak, punya EXP class terpisah, bertarung dengan peluang kena, critical, dan serang dua kali, ganti class tanpa kehilangan progres, meracik skill mastery, dan promosi lewat level.

**Architecture:** Aturan di `src/core`, angka di `balance.ts`. Yang disimpan: total EXP (karakter dan per class), hasil tumbuh, dan pilihan slot; level, rank, dan mastery diturunkan darinya. Combat tanpa seed (`CombatMods.seed` kosong) selalu kena dan tanpa critical, jadi tes lama dan pratinjau memakai jalur yang sama.

**Tech Stack:** TypeScript, Vite, Phaser 4, Vitest.

**Spec:** [desain stat, level, dan EXP](../specs/2026-12-14-stat-dan-level-design.md) (menang bila bertentangan), [desain class](../specs/2026-12-13-class-mastery-design.md), dan [keputusan overhaul](../specs/2026-12-14-keputusan-overhaul.md). Baca ketiganya.

## Global Constraints

- Save tidak boleh ter-reset. `SAVE_VERSION` dan `RUN_SNAPSHOT_VERSION` tidak dinaikkan. Field baru opsional, tidak punya aturan tolak di `save.ts`, dan dibaca lewat fungsi yang menganggap nilai rusak sebagai kosong. Atribut lama tidak ditulis ulang.
- Skill mastery **tidak pernah** masuk `learned` atau `loadout` (pemeriksa save menolak `learned` di luar pohon class sekarang).
- `src/core` tanpa Phaser. Angka di `balance.ts`, bonus per class di `data/classes.ts`. Teks dalam game berbahasa Inggris.
- Lemparan acak selalu dari `makeRng` ber-seed, tidak pernah `Math.random`.
- `sim.test` tetap 5–95%. Bila keluar, setel angka musuh dulu.
- Tes dulu. Tiap task ditutup dengan `npx vitest run <berkas task> src/core/sim.test.ts` dan `npm run build`, lalu satu commit `feat:`/`chore:` tanpa Co-Authored-By. Tes lama yang menyatakan aturan lama ditulis ulang di task yang mengubah aturannya.
- Di luar cakupan: **serangan balik**, musuh tanpa niat, mode Classic/Casual, peta, skill baru, senjata, aturan khas per class.
- Setelah mencoba di browser, pulihkan save pemilik (salin `localStorage` dulu, pulihkan, cocokkan).

## Keputusan yang perlu dicek pemilik

| Hal | Pilihan di rencana |
| --- | --- |
| Area ke-4 (**usulan**, Task 12) | Terbuka bila Threat Severe atau lebih saat bos area 3 tumbang; bisa pulang dari camp pertamanya. |
| Folk Hero | Cukup Lv 4. |
| Skill mastery yang baru diraih | Langsung masuk slot bila kosong. |
| Pilihan slot untuk class yang dikuasai lintas run | Diingat ke run berikutnya. |
| "Wujud class mana pun yang ditemukan" | Ganti class dulu (gratis), lalu promosi. |
| Poin class dari toko, event, Scholar's Bell | Tetap, masuk ke class yang sedang dipakai. |
| Tumbangan untuk EXP | Hanya dari aksi; mati karena racun atau api di akhir giliran tidak dihitung. |
| Ancaman di HUD ("Will take N damage") | Menghitung seolah semua kena tanpa critical. |

## Review Focus

1. Save lama: ada `inherited`, tanpa field baru, run di tengah jalan. Termuat, party mendapat level, tidak galat. (Task 2, 3, 8)
2. Muat ulang lalu mengulang langkah yang sama memberi hasil level up dan lemparan yang sama; melihat forecast tidak menggeser lemparan. (Task 3, 5)
3. Ganti class A → B → A dengan simpan dan muat di tengah: save diterima, rank, poin, wujud, dan stat tumbuh utuh. (Task 7)
4. Def lebih besar dari serangan: damage tetap minimal 1; benturan, jatuh, barrel, api, dan status tidak dikurangi Def. (Task 4)
5. Respec universal mencabut Open Mind saat slot ke-4 terisi: slot tidur, tidak galat. (Task 8)

---

### Task 1: Run tiga area

**Files:** Modify `src/data/balance.ts`, `src/core/run.ts`. Test `src/core/run.test.ts`.

**Interfaces:** Produces `balance.run = { areas: 3 }`; `Run.totalAreas` menjadi getter `Math.max(balance.run.areas, this.area + 1)`.

`TOTAL_AREAS` di `routegen.ts` tetap 4, supaya seed lama menghasilkan peta yang sama dan run tersimpan di `area === 3` tetap diterima.

- [ ] Tes: tulis ulang `multi-area run` (`totalAreas` 3, sesudah bos ketiga `status()` `'won'`). Tes baru `a run saved in the fourth area loads and can finish`: `loadRun(JSON.stringify({ ...run.snapshot(), area: 3, index: 0, path: [0], ways: [] }), roster)` bukan `null`, dimainkan sampai habis → `'won'`.
- [ ] `advance()` dan pilihan relic di `finishCombat` memakai `this.area + 1 < balance.run.areas`.
- [ ] `npx vitest run src/core/run.test.ts src/core/extract.test.ts src/core/threat.test.ts src/core/sim.test.ts`, `npm run build`, commit.

### Task 2: EXP karakter dan EXP class

**Files:** Create `src/core/progress.ts`, `progress.test.ts`. Modify `character.ts`, `combat.ts`, `run.ts`, `routegen.ts`, `data/balance.ts`. Test juga `combat.test.ts`, `run.test.ts`.

**Interfaces:** Produces
- `Character.exp?: number`, `Character.classExp?: Record<string, number>` (total dalam run).
- `balance.exp = { step: 100, fight: 80, takedown: 10, takedownCap: 20, bench: 40, catchUpPct: 15, minPct: 50, maxPct: 160 }`; `balance.classExp = { fight: 20, use: 5, useCap: 6, bench: 10, ranks: [0, 30, 70, 120, 170], step: 60 }`.
- `levelOf(ch): number` = `1 + floor(exp / 100)`; `classRank(ch, classId = ch.classId): number` dari ambang di atas.
- `charGain(base, level, enemyLevel): number` = `floor(base * clamp(100 + 15 * (enemyLevel - level), 50, 160) / 100)`.
- `FIGHTS_PER_AREA = 4` (routegen); `Run.enemyLevel(): number` = `1 + 4 * area +` jumlah node `combat`/`boss` di `path` sebelum node sekarang.
- Event combat baru `'takedown'` (satu per `kills` di `act`). `'skill_used'` sudah ada.

- [ ] Tes `progress.test.ts`: exp 0/99/100/300 → level 1/1/2/4; classExp 29/30/70/120/170/229/230 → rank 1/2/3/4/5/5/6; `charGain(80, 2, 4)` → 104; `charGain(80, 6, 1)` → 40; `charGain(80, 1, 8)` → 128.
- [ ] Tes `combat.test.ts`: serangan yang menumbangkan memberi satu `takedown`; dorongan yang membunuh lewat void juga; `act` yang ditolak tidak memberi apa pun.
- [ ] Tes `run.test.ts`: `enemyLevel()` pertarungan pertama 1, pertama di area 2 = 5, terakhir area 3 = 12, sama setelah `restoreRun`. Pemenang selevel musuh: 0 tumbangan → `exp` +80, 3 tumbangan → +100; 0 pakai skill → class +20, 8 pakai → +50; cadangan → +40 dan +10; gugur → 0; Downed saat menang dihitung selamat. Meta dengan `exp: 'x'` terbaca level 1 tanpa membuang save. `startRun` mengosongkan `exp` dan `classExp`.
- [ ] Implementasi: di `finishCombat`, hanya saat menang dan sebelum `advance`. `takedown` tidak diteruskan ke `recordEvent`. EXP class masuk ke class yang sedang dipakai, termasuk dari skill mastery yang dibawa.
- [ ] Jalankan tes, `npm run build`, commit.

### Task 3: Stat dan tumbuh acak

**Files:** Create `src/core/growth.ts`, `growth.test.ts`. Modify `character.ts`, `types.ts`, `universal.ts`, `run.ts`, `data/classes.ts`, `data/universal.ts`, `data/balance.ts`. Test juga `character.test.ts`, `universal.test.ts`.

**Interfaces:** Produces
- `type StatKey = 'hp' | 'str' | 'mag' | 'dex' | 'spd' | 'lck' | 'def' | 'res'`.
- `Character.gains?: Partial<Record<StatKey, number>>`, `Character.growthSeed?: number`.
- `Stats` dan `Unit` mendapat `str, mag, dex, spd, lck, def, res` (di `Unit` opsional).
- `ClassDef.stats?: Partial<Record<StatKey, number>>`, `ClassDef.growth?: Partial<Record<StatKey, number>>` (persen): isi dari tabel "Class" di spec. Wujud memakai milik class dasar.
- `growthChance(ch, key): number` (0–100), rumus tabel "Stat" di spec + class + node universal.
- `levelUp(ch, level): StatKey[]` memakai `makeRng(hash(growthSeed, ch.id, level))`, menambah `gains`, mengembalikan yang naik.
- `gainExp(ch, amount): StatKey[][]` di `progress.ts` — menambah `exp` dan memanggil `levelUp` per level yang dilewati.
- `UniversalNode.growth?: Partial<Record<StatKey, number>>` (per tingkat), `atLevels?: number[]` (ambang `perLevel` per tingkat), `classExp?: number`.

`effectiveStats`: `maxHp` lama + `gains.hp`; `str = tenaga + class + gains.str`, dan seterusnya sesuai tabel; `spd` minimal 0; `def = floor(tubuh / 2) + ...`; `res = floor(nyali / 2) + ...`. `damage` tidak lagi memuat `floor(tenaga / 3)`; upgrade gear `damage` tetap.

| Node | Perubahan |
| --- | --- |
| body | `growth: { hp: 10, def: 10 }`, tanpa `perLevel` |
| force | `growth: { str: 10 }`, tanpa `perLevel` |
| agility | `growth: { spd: 10 }`, `perLevel: { move: 1 }`, `atLevels: [5]` |
| wit | `growth: { dex: 10, mag: 10 }`, `perLevel: { throwBonus: 1 }`, `atLevels: [4, 4]` |
| nerve | `growth: { res: 10 }`, `perLevel: { resist: 1 }`, `atLevels: [4, 4]` |
| talent | `classExp: 15`, tanpa `perLevel` |

- [ ] Tes: atribut semua 2, butcher → hp 10, str 4, mag 2, dex 2, spd 1, lck 2, def 1, res 1; civilian → lck 3, spd 2. Butcher Strength 4: `growthChance(ch, 'str')` 80, pindah ke baker 60; chance tidak melebihi 100.
- [ ] Tes `levelUp`: seed, id, dan level sama → hasil sama, di `ch` yang berbeda objeknya; `hp` selalu minimal +1; 200 seed: minimal satu stat selain HP selalu naik.
- [ ] Tes node: force tingkat 2 → chance str +20; agility memberi move +1 mulai Lv 5, bukan Lv 4; talent → EXP class 20 menjadi 23. Id dan `maxLevel` tidak berubah.
- [ ] Tes run: `startRun` mengosongkan `gains` dan mengisi `growthSeed` dari seed run. Rekrut pada party level 4 dan 5 bergabung level 3 dengan `gains` terisi; `peekRecruit` dan `resolveRecruit` sama. Snapshot lama (roster tanpa `exp`) dipulihkan: tiap anggota di `max(1, enemyLevel() - 1)` dengan `gains` terisi, dan memulihkan dua kali memberi angka sama.
- [ ] `finishCombat` memberi EXP karakter lewat `gainExp`, bukan menambah `exp` langsung. Tes run: menang pertarungan yang membuat `exp` melewati 100 meninggalkan `gains.hp >= 1`.
- [ ] Label UI: `Talent` → `Luck`, `resist` → `Status Guard` (`ATTR_LABEL`, teks trait, node, gear).
- [ ] Jalankan tes, `npm run build`, commit.

### Task 4: Damage dengan Str, Mag, Def, Res, dan stat musuh

**Files:** Create `src/core/foes.ts`, `foes.test.ts`. Modify `skillfx.ts`, `combat.ts`, `types.ts`, `run.ts`, `data/classes.ts`, `data/balance.ts`. Test juga `combat.test.ts`.

**Interfaces:** Produces
- `foeStats(def: EnemyDef, level: number, rank?)` → `{ hp, str, def, res, spd, dex, lck, magic }` menurut tabel "Musuh" di spec, hasil `floor`; `hp = round(d.hp * (1 + 0.04n))` lalu pengali rank; bonus damage rank ditambahkan ke `str`. `magic` bila `def.range` dan `inflicts` `burn` atau `poison`.
- `Effect` jenis `attack` mendapat `magic?: boolean`, dipasang saat menyusun `SKILLS` untuk semua skill milik apothecary, android, mech, dan wujudnya.
- `Unit.magic?: boolean` (musuh).
- `Unit.level?: number`: musuh `enemyLevel()`, party `levelOf(ch)`.
- Angka musuh di `balance.foes`.

Aturan: serangan party `e.dmg + (magic ? mag : str) + power + height - (magic ? res : def)`, minimal 1, lalu × `proneMult`. Serangan musuh `(e.str ?? balance.attackDamage + e.damage) + frail + height - (e.magic ? res : def)`, minimal 1. Dorong, tarik, medan, barrel, status: tidak berubah. Pulih `amount + floor(mag / 3)`. Unit tanpa stat (0) berperilaku seperti sekarang.

- [ ] Tes `foes.test.ts`: thug level 1 → hp 16, str 7, def 2, res 1, spd 2, dex 3, lck 2; level 12 → 23, 13, 5, spd 4, dex 7, lck 5; rat level 1 spd 4, level 5 spd 6; bouncer level 1 spd 0, def 3, res 2.
- [ ] Tes combat: skill 3 + str 4 lawan def 2 → 5; def 99 → 1; Arc Bolt milik Butcher memakai mag dan res; dorongan dan benturan dinding sama seperti sebelumnya pada target ber-def 99; status tick tidak dikurangi; pulih 3 dengan mag 6 → 5.
- [ ] Ganti perakitan musuh di `startCombat` dengan `foeStats(d, this.enemyLevel(), rank)`.
- [ ] Jalankan tes (cetak winrate sim di pesan commit), `npm run build`, commit.

### Task 5: Peluang kena, critical, serang dua kali

**Files:** Create `src/core/odds.ts`, `odds.test.ts`. Modify `skillfx.ts`, `combat.ts`, `run.ts`, `data/balance.ts`. Test juga `combat.test.ts`, `sim.test.ts`.

**Interfaces:** Produces
- `balance.hit = { attack: 80, heavy: 70, shove: 85, throw: 80, enemy: 75, heavyDmg: 6, crit: 5, heavyCrit: 10, critMult: 2, double: 3 }`.
- `hitChance(accuracy, a: Unit, d: Unit): number` = `clamp(accuracy + 2*dex + floor(lck/2) - (2*d.spd + d.lck), 0, 100)`.
- `critChance(base, a, d): number` = `max(0, base + floor(dex/2) - d.lck)`; dasar party 5 (+10 bila `dmg >= 6`), musuh 0.
- `trueHit(chance): number` — peluang (0–1) bahwa rata-rata dua bilangan bulat 0–99 kurang dari `chance`.
- `CombatMods.seed?: number`; `Combat.odds(unitId, action, target): { hit: number; crit: number; damage: number; double: boolean } | null` (`hit`, `crit` dalam persen yang sudah jujur).

Petak sasaran tanpa unit (serangan api ke barrel) tidak pernah melempar.

Urutan lemparan per serangan: kena (dua angka), lalu critical (satu angka) bila kena. Serang dua kali: bila `a.spd - d.spd >= 3` dan target masih hidup, ulangi sekali. Meleset: tidak ada damage, status, maim, api, atau perpindahan; muncul `Fx` note `Miss`. Lempar yang meleset: benda tetap pecah dengan efek medannya, hanya korban di petak sasaran tidak terkena. `run.startCombat` mengisi `seed` dari seed run, area, dan index. `previewAct` dan `threats()` memakai salinan tanpa `seed`.

- [ ] Tes `odds.test.ts`: dex 4 lck 2 lawan spd 3 lck 2, akurasi 80 → 81; crit 5 → 5; `trueHit(0)` 0, `trueHit(50)` 0.505, `trueHit(90)` 0.981, `trueHit(100)` 1.
- [ ] Tes combat: tanpa `seed` selalu kena tanpa crit (semua tes lama tetap lolos); seed sama dan urutan aksi sama → `units` akhir identik; `previewAct` dan `odds` dipanggil di tengah tidak mengubah hasil; meleset pada `pull` tidak memindahkan; spd unggul 3 memukul dua kali, unggul 2 sekali; skill tetap tercatat `skill_used` saat meleset.
- [ ] Bot `sim.test` memilih target dan aksi dari `odds` (damage × peluang, tumbangan lebih dulu).
- [ ] Jalankan tes, `npm run build`, commit.

### Task 6: Forecast dan lembar unit

**Files:** Modify `src/scenes/CombatScene.ts`, `sheet.ts`, `style.css`.

**Interfaces:** Consumes `Combat.odds`, `Combat.previewAct`, stat di `Unit`.

- [ ] Forecast: baris `Hit 81% · Crit 5%`, tanda `×2` bila `double`, HP hasil berlabel `if it hits`. Aksi tanpa lemparan (pulih, pel, air) tidak menampilkan peluang.
- [ ] Jendela info unit dan lembar karakter: `HP Str Mag Dex Spd Lck Def Res Mov`. Peringatan ancaman diberi `if every hit lands`.
- [ ] Teks meleset dan critical muncul di papan (`Miss`, `Critical!`).
- [ ] `npm run build`, cek satu pertarungan di 1440x810 dan 1024x768, commit.

### Task 7: Rank class dan ganti class tanpa kehilangan

**Files:** Modify `character.ts`, `classes.ts`, `forms.ts`, `progress.ts`, `run.ts`, `data/balance.ts`, `data/classes.ts` (komentar poin), `scenes/CampScene.ts`. Test `classes.test.ts`, `run.test.ts`, `strategy.test.ts`, `forms.test.ts`.

**Interfaces:** Produces
- `type ClassProgress = { learned: string[]; loadout?: string[]; classPoints: number }`; `Character.progress?: Record<string, ClassProgress>` (class yang ditinggalkan).
- `changeClass(ch, classId)` menyimpan `learned/loadout/classPoints` lama ke `progress` dan memuat milik tujuan. `forms` dan `evolvedClass` tidak dihapus.
- `peakRank(ch): number` di `forms.ts`: `formRank` tertinggi di `ch.classId` dan kunci `progress`.
- `balance.classPointsPerRank = 2` menggantikan `classPointsPerWin`; `awardClassPoint` dihapus.

- [ ] Tes: butcher belajar skill, ganti courier, kembali → `learned`, `classPoints`, `forms`, `classRank`, `gains` sama, juga setelah `load(serialize(meta))` di tengah.
- [ ] Tes: id skill tak dikenal di `progress` dibuang saat dimuat (skill `start` selalu ada). `classExp` 0 → 70 memberi `classPoints` +4; menang satu fight dari 0 → tanpa poin; Scholar's Bell tetap +1.
- [ ] Tes Party Power: Advanced di butcher lalu pindah ke civilian, `threat().power` tidak turun.
- [ ] Implementasi: rank baru menambah poin; `evolveInto` menambah ke daftar `forms`; `startRun` mengosongkan `progress`; `threat()` memakai `peakRank`.
- [ ] `CampScene`: tombol `Switch to ${nama}`.
- [ ] Jalankan tes, `npm run build`, commit.

### Task 8: Skill mastery (menggantikan warisan)

**Files:** Modify `classes.ts`, `character.ts`, `universal.ts`, `run.ts`, `data/classes.ts`, `data/universal.ts`, `data/balance.ts`, `scenes/CampScene.ts`, `ui.ts`, `TitleScene.ts`, `session.ts`. Rename `legacy.test.ts` → `mastery.test.ts`; test juga `loadout.test.ts`, `universal.test.ts`.

**Interfaces:** Produces
- `ClassDef.mastery: { active: string; passive: string }` menggantikan `legacy` (isi: tabel "Skill mastery tiap class" di desain class).
- `balance.mastery = { activeRank: 3, passiveRank: 5, slots: 3 }`; `legacyAttr` dihapus.
- `UniversalNode.early?: SkillTag` (Strong Back `heavy`, Long Arms `reach`), `slots?: number` (Open Mind 1), menggantikan `legacy`.
- `Character.mastery?: string[]`; `masteryHome(skillId): string`; `masteryPool(ch): string[]`; `masterySlots(ch): number`; `chosenMastery(ch)` = `(ch.mastery ?? (ch.inherited ? [ch.inherited] : []))` disaring `masteryPool`.
- `loadout(ch).mastery` = `chosenMastery(ch).slice(0, masterySlots(ch))` tanpa yang berasal dari class sekarang.
- `toggleMastery(ch, skillId): Result`; `Run.toggleMastery(charId, skillId)` menggantikan `inheritSkill`.

`masteryPool`, per class: aktif bila `classRank >= 3`, passive bila `>= 5` (satu rank lebih awal untuk tag `early`), keduanya bila `ch.mastered` memuat class itu; ditambah passive `side` wujud Advanced/Master yang ada di `learned` atau `progress`. Stat mastery: Str/Mag mengikuti class asal skill.

- [ ] Tes: butcher `classExp` 69/70/170 → tidak ada / `heavy_swing` / juga `iron_gut`; `mastered: ['butcher']` → keduanya di rank 1; Strong Back membuat `heavy_swing` muncul di `classExp` 30.
- [ ] Tes: tidak jalan di class asal, jalan setelah ganti; `learned` dan `loadout` tidak pernah berisi skill mastery.
- [ ] Tes: courier dengan `jog` dan `soft_soles` → move +1 saja; `iron_gut` tetap jalan sebagai tactic; slot 3, Open Mind 4; setelah `respecUniversal` pilihan ke-4 tersimpan tapi tidak jalan; `toggleMastery` menolak `not mastered yet` dan `no free slot: take something out first`.
- [ ] Tes save lama: `inherited: 'kick'`, `mastered: ['civilian']`, class fisherman → `loadout(ch).mastery` = `['kick']`.
- [ ] Tes: rank-up di `finishCombat` mengisi slot kosong tanpa mengganti yang penuh; `startRun` menyisakan pilihan yang masih ada di pool dan mengosongkan `inherited`.
- [ ] UI: baris `Mastery N/M` di tab Skills menggantikan `legacyRow`; `legacyLine` → `Mastery: <active> at Rank 3, <passive> at Rank 5`; teks node universal dan catatan class dikuasai diperbarui.
- [ ] Jalankan tes, `npm run build`, cek tab Skills di 1440x810, commit.

### Task 9: Promosi lewat level

**Files:** Modify `forms.ts`, `classes.ts`, `run.ts`, `data/balance.ts`, `scenes/forms.ts`, `scenes/classMap.ts`. Test `forms.test.ts`, `classes.test.ts`.

**Interfaces:** Produces `balance.promotion = { level: { advanced: 4, short: 7, master: 7, legendary: 10 }, legendaryThreatTier: 2 }`; `formLevel(f): number`; `featId(kind: 'elite' | 'high', form)`. Dihapus: `formCost`, `finisherOf`, `balance.evolve`, `balance.evolveCost`.

`formNeeds`, berurutan: `Reach level N`; kebiasaan; untuk Master dan Legendary juga wujud sebelumnya dikuasai, resep, dan `This run, as <wujud>: win an Elite fight` (Legendary: `... at High Threat or more`). Folk Hero: `Reach level 4` saja.

- [ ] Tes: Advanced ditolak di `exp` 299, diterima di 300; jalur pendek 599/600; `classPoints` tidak berkurang; Master perlu `exp` 600 + dikuasai + resep + `elite:`; Legendary `exp` 900 + `high:`.
- [ ] Tes run: menang fight Elite mencatat `elite:<wujud>`; di tier ≥ 2 juga `high:<wujud>`; feat `boss:` lama diabaikan tanpa galat. Loadout awal dengan wujud tetap jalan di level 1.
- [ ] UI: panel evolusi menampilkan `Lv N`; `classMap` menampilkan syarat level.
- [ ] Jalankan tes, `npm run build`, cek tab Class, commit.

### Task 10: Layar level up dan catatan pertumbuhan

**Files:** Modify `growth.ts`, `scenes/session.ts`, `sheet.ts`, `CampScene.ts`, `classMap.ts`, `MapScene.ts`. Test `growth.test.ts`.

**Interfaces:** Produces `type Snapshot = { level: number; classId: string; rank: number; stats: Record<StatKey, number>; mastery: string[] }`, `snapshotOf(ch): Snapshot`, `growthNote(name, before, after): string | null`.

- [ ] Tes: `growthNote` dengan `before`/`after` literal → `'Jasper: Lv 4 → 5, HP 19 → 20, Str 6 → 7. Butcher Rank 5: learned Iron Gut.'`; tanpa perubahan → `null`.
- [ ] `session.finishCombat` memotret sebelum `run.finishCombat` dan mendorong catatan ke `session.notes`.
- [ ] Layar level up: sesudah pertarungan yang dimenangkan, satu panel per anggota yang naik level (`LEVEL UP`, nama, `Lv 4 → 5`, semua stat dengan `▲` pada yang naik), dibuat dari selisih snapshot; `Continue` menutupnya sebelum peta.
- [ ] Lembar karakter: `Lv N` dan bar EXP, `<Class> Rank N` dan bar-nya, peluang tumbuh tiap stat. Baris kru di peta dan info musuh: `Lv N`.
- [ ] Jalankan tes, `npm run build`, cek camp dan peta di 1440x810 dan 1024x768, commit.

### Task 11: Bot, keseimbangan, dokumen

**Files:** Create `src/core/balance.test.ts`. Modify `sim.test.ts`, `data/balance.ts`, `docs/spec.md`, `docs/repo_map.md`, `docs/PROGRESS.md`.

- [ ] `balance.test.ts`, untuk Lv 1, 6, 12 (stat party = awal + jumlah level × peluang tumbuh, tanpa lemparan; Butcher Strength 3 dan Civilian semua 2; musuh `foeStats` level sama): pukulan menumbangkan thug 2–6, brute 4–12; pukulan thug menjatuhkan party 1,5–4, brute 1–3; peluang kena party 80–97%, musuh 75–90% (keduanya sesudah `trueHit`, seperti di layar); Civilian dengan Agility 4 (lainnya 2) serang dua kali thug paling lambat Lv 6; rat serang dua kali Butcher Agility 2.
- [ ] Di camp bot memasang `masteryPool` yang muat, promosi, dan kadang ganti class. Tes `the bot grows`: dari 100 run greedy ada yang mencapai Lv 8, ganti class, memasang mastery, dan berwujud.
- [ ] Jalankan `sim.test`; bila greedy di luar 5–95%, setel `balance.foes` dulu, baru pertumbuhan party. Catat winrate dan level rata-rata di akhir (target 11–13).
- [ ] `spec.md`: hapus "Ganti class mereset class tree" dan kalimat warisan lama; tulis 3 area, stat baru, dan peluang kena. `repo_map.md`: `progress.ts`, `growth.ts`, `foes.ts`, `odds.ts`.
- [ ] Di browser: lanjutkan satu run lama, mainkan sampai naik level, ganti class, pasang mastery, muat ulang halaman. Pulihkan save, commit.

### Task 12: Area ke-4 untuk Threat tinggi (USULAN, tunggu persetujuan pemilik)

**Files:** Modify `run.ts`, `data/balance.ts`, `scenes/session.ts`. Test `run.test.ts`.

**Interfaces:** Produces `balance.run.overtimeTier = 3`; `advance` dan pilihan relic memakai `area + 1 < balance.run.areas || (area + 1 < TOTAL_AREAS && threat().tier >= overtimeTier)`.

- [ ] Tes: `risk = 20` saat bos area 3 tumbang → `area` 3, `'ongoing'`, `wayOut()` `'boss'`; `risk = 0` dengan party awal → `'won'`; bos area 4 tumbang → `'won'`.
- [ ] Implementasi; catatan `Threat is Severe: a fourth area opens. You can leave from its first camp with everything.`
- [ ] Jalankan tes, `npm run build`, commit.
