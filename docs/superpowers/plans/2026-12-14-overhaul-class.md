# Overhaul Fase Class Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (atau subagent-driven-development) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Karakter naik level selama run, ganti class tanpa kehilangan progres, meracik skill mastery, dan promosi lewat level.

**Architecture:** Semua aturan di `src/core`, angka di `balance.ts`. Yang disimpan hanya total EXP (karakter dan per class) dan pilihan slot; level, rank, dan kepemilikan mastery diturunkan darinya. Class yang sedang dipakai tetap di kolom lama; class yang ditinggalkan disimpan di kolom baru yang opsional.

**Tech Stack:** TypeScript, Vite, Phaser 4, Vitest.

**Spec:** [desain class](../specs/2026-12-13-class-mastery-design.md) dan [keputusan overhaul](../specs/2026-12-14-keputusan-overhaul.md) (menang bila bertentangan). Baca keduanya.

**Prasyarat:** Fase 1 selesai (task 1.7 menyentuh `MapScene` dan `TitleScene`; kerjakan dulu).

## Global Constraints

- Save tidak boleh ter-reset. `SAVE_VERSION` dan `RUN_SNAPSHOT_VERSION` tidak dinaikkan. Field baru opsional, tidak punya aturan tolak di `save.ts`, dan dibaca lewat fungsi yang menganggap nilai rusak sebagai kosong.
- Skill mastery **tidak pernah** masuk `learned` atau `loadout` (pemeriksa save menolak `learned` di luar pohon class sekarang, dan `loadout()` menyaring menurut `learned`).
- `src/core` tanpa Phaser. Teks dalam game berbahasa Inggris.
- `sim.test` tetap 5–95%. Bila keluar, setel kekuatan musuh dulu.
- Tes dulu. Tiap task ditutup dengan `npx vitest run <berkas task> src/core/sim.test.ts` dan `npm run build`, lalu satu commit `feat:`/`chore:` tanpa Co-Authored-By. Tes lama yang menyatakan aturan lama ditulis ulang di task yang mengubah aturannya.
- Di luar cakupan: peluang kena, critical, serangan balik, musuh tanpa niat, mode Classic/Casual, peta, skill baru, dan aturan khas per class (bagian 6 spec, ditunda oleh "Waktu pengerjaan").
- Setelah mencoba di browser, pulihkan save pemilik (salin `localStorage` dulu, pulihkan, cocokkan).

## Keputusan yang perlu dicek pemilik

Rencana ini memakai pilihan di kolom kanan bila tidak diubah.

| Hal | Pilihan di rencana |
| --- | --- |
| Area ke-4 (**usulan**, Task 10) | Terbuka otomatis bila Threat Severe atau lebih saat bos area 3 tumbang; bisa pulang dari camp pertamanya. |
| Run lama yang dilanjutkan | Level party mulai 1, level musuh tetap ikut jalur (bisa Lv 9–12 di area 3). Alternatif: simpan offset di snapshot supaya musuhnya juga mulai Lv 1. |
| Folk Hero | Cukup Lv 4, tanpa syarat lain. |
| "Damage +1 tiap 5 level" | Di Lv 6 dan 11 (tiap 5 kenaikan), sama untuk party dan musuh. |
| Skill mastery yang baru diraih | Langsung masuk slot bila ada yang kosong. |
| Pilihan slot untuk class yang dikuasai lintas run | Diingat ke run berikutnya. |
| "Wujud class mana pun yang ditemukan" | Ganti class dulu (gratis), lalu promosi. Tidak ada layar terpisah. |
| Poin dari toko, event, Scholar's Bell | Tetap, masuk ke class yang sedang dipakai. |
| Bonus tumbang | Hanya dari aksi; mati karena racun/api akhir giliran tidak dihitung. Minum dari sumur dihitung aksi. Pecahan dibulatkan ke bawah. |
| Ekonomi 3 area | Boss Core dan Renown per run berkurang; harga tidak diubah. |

## Review Focus

1. Save lama: ada `inherited`, tanpa field baru, run di tengah jalan. Termuat, skill lama jadi mastery pertama. (Task 2, 6)
2. Run tersimpan di area ke-4 dari aturan lama. Tetap termuat dan bisa diselesaikan. (Task 1)
3. Ganti class A → B → A dengan simpan/muat di tengah. Save diterima, progres utuh. (Task 5)
4. Respec universal mencabut Open Mind saat slot ke-4 terisi. Slot itu tidur, tidak galat. (Task 6)
5. Satu pertarungan menaikkan dua level; batas 50 sudah termasuk tumbang; Downed dapat 70, gugur 0. (Task 2)

---

### Task 1: Run tiga area

**Files:** Modify `src/data/balance.ts`, `src/core/run.ts`. Test `src/core/run.test.ts`.

**Interfaces:** Produces `balance.run = { areas: 3 }`; `Run.totalAreas: number` menjadi getter `Math.max(balance.run.areas, this.area + 1)`.

`TOTAL_AREAS` di `routegen.ts` **tetap 4**: rute dan tema tetap dibuat empat, sehingga seed lama menghasilkan peta yang sama dan `validRunSnapshot` tetap menerima `area === 3`.

- [ ] Tes: tulis ulang `multi-area run` — `totalAreas` 3, setelah bos ketiga `status()` `'won'`. Tes baru `a run saved in the fourth area loads and can finish`: `loadRun(JSON.stringify({ ...run.snapshot(), area: 3, index: 0, path: [0], ways: [] }), roster)` tidak `null`; dimainkan sampai habis → `'won'`. Jalankan, harus gagal.
- [ ] `advance()` dan pilihan relic di `finishCombat` memakai `this.area + 1 < balance.run.areas`.
- [ ] `npx vitest run src/core/run.test.ts src/core/extract.test.ts src/core/threat.test.ts src/core/sim.test.ts`, `npm run build`. Commit.

### Task 2: EXP dan level

**Files:** Create `src/core/progress.ts`, `src/core/progress.test.ts`. Modify `src/core/character.ts`, `src/core/combat.ts`, `src/core/run.ts`, `src/core/universal.ts`, `src/data/balance.ts`. Test juga `combat.test.ts`, `run.test.ts`.

**Interfaces:** Produces
- `Character.exp?: number`, `Character.classExp?: Record<string, number>` (total, seumur run).
- `balance.exp = { step: 100, fight: 70, action: 10, takedown: 10, bonusCap: 50, bench: 35, talentPct: 10 }`.
- `levelOf(ch): number` dan `classRank(ch, classId = ch.classId): number`, keduanya `1 + floor(total / 100)`.
- `gainExp(ch: Character, base: number): void` — menambah ke `exp` dan `classExp[ch.classId]`; Talent di dua atribut tertinggi: `floor(base * 110 / 100)`.
- `topAttrs(ch): Attr[]` di `universal.ts` (dua tertinggi; seri memakai urutan atribut).
- Event combat baru `'acted'` (tiap `act` yang berhasil) dan `'takedown'` (satu per `kills`, yang sudah dihitung di `act`, jadi termasuk dinding, void, tong).

- [ ] Tes `progress.test.ts`: exp 0/99/100/230 → level 1/1/2/3; `gainExp(ch, 70)` dengan bakat 4 (lainnya 1) → 77, `gainExp(ch, 35)` → 38; `gainExp(ch, 250)` dari 0 → level 3.
- [ ] Tes `combat.test.ts`: serangan yang menumbangkan memberi satu `acted` dan satu `takedown`; dorongan yang membunuh lewat void juga; `act` yang ditolak tidak memberi apa pun; `help` memberi `acted`.
- [ ] Tes `run.test.ts` (atur `hp` dan panggil `run.combat!.emit` sendiri): A 2 `acted` + 1 `takedown` → 100; B 7 `acted` + 1 `takedown` → 120; Downed saat menang → 70; cadangan → 35; gugur → 0. `ch.events` tidak berisi `acted`/`takedown`. `startRun` mengembalikan `exp` 0 dan `classExp` `{}`. Meta dengan `exp: 230` lolos `load(serialize(meta))`; `exp: 'x'` terbaca level 1 tanpa membuang save.
- [ ] Tes rekrut: party level 4 dan 5 → rekrut level 3 (`floor(rata-rata) - 1`); semua level 1 → 1. `peekRecruit` dan `resolveRecruit` memberi level sama. Rata-rata dari anggota aktif yang masih berdiri.
- [ ] Implementasi. `finishCombat` (hanya saat menang, sebelum `advance`): pemenang `gainExp(70 + min(50, 10*acted + 10*takedown))`, anggota roster yang tidak ikut dan tidak gugur `gainExp(35)`. `acted`/`takedown` dilewati sebelum `recordEvent`.
- [ ] Jalankan tes, `npm run build`. Commit.

### Task 3: Kenaikan stat dan pohon universal

**Files:** Modify `src/core/progress.ts`, `src/core/character.ts`, `src/core/universal.ts`, `src/data/universal.ts`, `src/data/balance.ts`. Test `progress.test.ts`, `universal.test.ts`.

**Interfaces:** Consumes `levelOf`, `topAttrs`. Produces `levelMods(ch): StatMods` (ditambahkan di `effectiveStats`); `UniversalNode.atLevels?: number[][]` (ambang per tingkat) dan `classExp?: number` (persen).

`balance.level = { hp: 1, damageEvery: 5, bodyHpEvery: 2, strength: [8, 15], agility: [10], wit: [6, 12], nerve: [6, 12] }`. Dengan `n = level - 1`: HP `+n`, Damage `+floor(n / 5)`; Body di dua teratas HP `+floor(n / 2)`; atribut lain menambah satu per ambang yang sudah dicapai.

| Node | `atLevels` | Teks |
| --- | --- | --- |
| body | `[[6,12],[6,12],[6,12]]` | `HP +1 at Lv 6 and Lv 12.` |
| force | `[[5],[11]]` | `Damage +1 from Lv 5 (second step from Lv 11).` |
| agility | `[[5]]` | `Move +1 from Lv 5.` |
| wit | `[[4],[9]]` | `Throw one tile further from Lv 4 (again from Lv 9).` |
| nerve | `[[4],[9]]` | `Resist +1 from Lv 4 (again from Lv 9).` |
| talent | – (`classExp: 15`, tanpa `perLevel`) | `Class EXP +15%.` |

- [ ] Tes `levelMods` (selisih terhadap level 1): Body+Strength Lv 8 → maxHp 10, damage 2; Agility+Wit Lv 12 → maxHp 11, damage 2, move 1, throw 2; Nerve+Talent Lv 6 → maxHp 5, damage 1, resist 1; semua seri → dua teratas Body dan Strength.
- [ ] Tes node: body 3 tingkat memberi +0 di Lv 5, +3 di Lv 6, +6 di Lv 12; force 2 tingkat 0/1/2 di Lv 4/5/11; wit 0/1/2 di Lv 3/4/9. Contoh spec: butcher dengan akal dan nyali teratas dan node agility, Lv 4 → 5: move 3 → 4, maxHp +1, damage tetap.
- [ ] Tes `gainExp(ch, 70)` dengan Quick Study → exp 70, classExp 80; ditambah Talent teratas → 77 dan 87 (persen dijumlahkan).
- [ ] Perbarui tes cap: hitung di Lv 12 untuk `bare` dan `all`; hapus `masteryWins` dari `balance.universal.caps` dan `universalMods`.
- [ ] Implementasi: `times = node.atLevels ? node.atLevels.slice(0, level).flat().filter((l) => l <= levelOf(ch)).length : level`. Id dan `maxLevel` tidak berubah.
- [ ] Jalankan tes, `npm run build`. Commit.

### Task 4: Musuh ikut naik level

**Files:** Modify `src/core/run.ts`, `src/core/routegen.ts`, `src/core/types.ts`, `src/data/balance.ts`. Test `run.test.ts`.

**Interfaces:** Produces `FIGHTS_PER_AREA = 4` (routegen; dijamin tes "3 fights + 1 boss"), `Run.enemyLevel(): number`, `Unit.level?: number`, `balance.enemyLevel = { hpPct: 4, damageEvery: 5 }`.

`enemyLevel()` = `1 + 4 * area +` jumlah node `combat`/`boss` di `path` sebelum node sekarang. Tidak ada field save baru.

- [ ] Tes `enemy level counts the fights already walked past`: pertarungan pertama 1; sepanjang satu run tiap pertarungan bernilai `1 +` jumlah yang sudah dimenangkan; pertarungan pertama area 2 = 5, terakhir area 3 = 12; sama setelah `restoreRun`.
- [ ] Tes `startCombat`: di level `L`, musuh biasa punya `hp = round(d.hp * (100 + 4*(L-1)) / 100)`, `damage = d.damage + floor((L-1)/5)`; rank elite dikalikan sesudahnya.
- [ ] Implementasi, jalankan tes (cetak winrate sim di catatan commit), `npm run build`. Commit.

### Task 5: Rank class dan ganti class tanpa kehilangan

**Files:** Modify `src/core/character.ts`, `src/core/classes.ts`, `src/core/forms.ts`, `src/core/progress.ts`, `src/core/run.ts`, `src/data/balance.ts`, `src/data/classes.ts` (komentar poin), `src/scenes/CampScene.ts`. Test `classes.test.ts`, `run.test.ts`, `strategy.test.ts`, `forms.test.ts`.

**Interfaces:** Produces
- `type ClassProgress = { learned: string[]; loadout?: string[]; classPoints: number }`; `Character.progress?: Record<string, ClassProgress>` (class yang ditinggalkan; yang sedang dipakai tidak ada di sini).
- `changeClass(ch, classId): void` — menyimpan `learned/loadout/classPoints` ke `progress`, memuat milik class tujuan (atau baru). `forms` dan `evolvedClass` **tidak dihapus**: `formChain` sudah menyaring per class.
- `peakRank(ch): number` di `forms.ts`: `formRank` tertinggi di antara `ch.classId` dan kunci `progress`.
- `balance.classPointsPerRank = 2` menggantikan `classPointsPerWin`; `awardClassPoint` dihapus.

- [ ] Tes: butcher belajar skill, ganti courier, kembali → `learned`, `classPoints`, `forms`, `classRank` sama; sama juga setelah `load(serialize(meta))` di antara keduanya.
- [ ] Tes: id skill tak dikenal di `progress` dibuang saat dimuat ke `learned` (skill `start` selalu ada).
- [ ] Tes: `gainExp(ch, 200)` dari 0 → `classPoints` +4; menang satu fight dari 0 → `classPoints` 0; Scholar's Bell tetap +1 per menang.
- [ ] Tes Party Power: setelah mencapai Advanced di butcher lalu pindah ke civilian, `threat().power` tidak turun.
- [ ] Implementasi: `gainExp` menambah poin untuk tiap rank baru; `evolveInto` menambah ke daftar (`[...(ch.forms ?? []), form.id]`), bukan menimpa dengan rantai class sekarang; `startRun` mengosongkan `progress`; `threat()` memakai `peakRank` dan menganggap class non-civilian yang pernah dicapai.
- [ ] `CampScene`: tombol menjadi `Switch to ${nama}`.
- [ ] Jalankan tes, `npm run build`. Commit.

### Task 6: Skill mastery (menggantikan warisan)

**Files:** Modify `src/core/classes.ts`, `src/core/character.ts`, `src/core/universal.ts`, `src/core/run.ts`, `src/data/classes.ts`, `src/data/universal.ts`, `src/data/balance.ts`, `src/scenes/CampScene.ts`, `src/scenes/ui.ts`, `src/scenes/TitleScene.ts`, `src/scenes/session.ts`. Rename `legacy.test.ts` → `mastery.test.ts`; test juga `loadout.test.ts`, `universal.test.ts`.

**Interfaces:** Produces
- `ClassDef.mastery: { active: string; passive: string }` menggantikan `legacy` (isi = tabel "Skill mastery tiap class" di spec; id aktif sama dengan `legacy.skill` sekarang). `tags` tetap.
- `balance.mastery = { activeRank: 3, passiveRank: 5, slots: 3 }`; `legacyAttr` dihapus.
- `UniversalNode.early?: SkillTag` (Strong Back `heavy`, Long Arms `reach`) dan `slots?: number` (Open Mind 1), menggantikan `legacy`.
- `Character.mastery?: string[]`.
- `masteryHome(skillId): string` (class asal, atau `base` wujud untuk passive promosi).
- `masteryPool(ch): string[]` — per class: aktif bila `classRank >= 3`, passive bila `>= 5` (satu lebih awal untuk tag `early`), keduanya bila `ch.mastered` memuat class itu; ditambah passive `side` dari wujud Advanced/Master yang ada di `learned` class sekarang atau `progress`.
- `masterySlots(ch): number`; `chosenMastery(ch): string[]` = `(ch.mastery ?? (ch.inherited ? [ch.inherited] : []))` disaring `masteryPool`.
- `loadout(ch).mastery` = `chosenMastery(ch).slice(0, masterySlots(ch))` tanpa yang `masteryHome === ch.classId`; menggantikan `loadout(ch).inherited`.
- `toggleMastery(ch, skillId): Result`; `Run.toggleMastery(charId, skillId)` menggantikan `inheritSkill`.

- [ ] Tes: butcher `classExp` 199/200/400 → tidak ada / `heavy_swing` / juga `iron_gut`; `mastered: ['butcher']` → keduanya di rank 1; Strong Back membuat `heavy_swing` muncul di `classExp` 100.
- [ ] Tes: tidak jalan di class asal, jalan setelah ganti; `learned` dan `loadout` tidak pernah berisi skill mastery; `activeSkills` memuat aktifnya.
- [ ] Tes: courier dengan `jog` dan `soft_soles` → move +1 saja (per stat hanya terbesar); passive bersyarat (`iron_gut`) tetap jalan sebagai tactic; `kitchen_medic` yang dipelajari lalu dibawa ke civilian memberi `aid` 0.3.
- [ ] Tes: slot 3, Open Mind 4; setelah `respecUniversal` pilihan ke-4 tersimpan tapi tidak jalan, tanpa galat; `toggleMastery` menolak `not mastered yet` dan `no free slot: take something out first`.
- [ ] Tes save lama: `inherited: 'kick'`, `mastered: ['civilian']`, class fisherman, tanpa `mastery` → termuat dan `loadout(ch).mastery` = `['kick']`.
- [ ] Tes: rank-up di `finishCombat` mengisi slot kosong; slot penuh tidak diganti; `startRun` menyisakan hanya pilihan yang masih ada di pool (class dikuasai) dan mengosongkan `inherited`.
- [ ] Implementasi core. Di `effectiveStats`, `hp/move/dmg` tetap dari passive mastery diambil maksimum per stat; di `toUnit`, passive mastery ikut memberi `tactics` dan `unit`.
- [ ] UI: baris `Mastery N/M` di tab Skills menggantikan `legacyRow` (tombol dari `masteryPool`, `(its own class)` untuk yang tidur, `rank up a class to earn its skills` bila kosong); `legacyLine` → `masteryLine(def)`: `Mastery: <active> at Rank 3, <passive> at Rank 5`; teks node universal (`Mastery skills of Heavy classes come one rank earlier.`, idem `Reach`, `One more mastery slot.`); catatan di `session.ts`: `... mastered X! (+1 universal point; its mastery skills are there from the start of each run)`.
- [ ] Jalankan tes, `npm run build`, cek tab Skills di 1440x810. Commit.

### Task 7: Promosi lewat level

**Files:** Modify `src/core/forms.ts`, `src/core/classes.ts`, `src/core/run.ts`, `src/data/balance.ts`, `src/scenes/forms.ts`, `src/scenes/classMap.ts`. Test `forms.test.ts`, `classes.test.ts`.

**Interfaces:** Produces `balance.promotion = { level: { advanced: 4, short: 7, master: 7, legendary: 10 }, legendaryThreatTier: 2 }`; `formLevel(f): number`; `featId(kind: 'elite' | 'high', form)`. Dihapus: `formCost`, `finisherOf`, `balance.evolve`, `balance.evolveCost`.

Syarat `formNeeds`, berurutan: `Reach level N`; kebiasaan; untuk Master/Legendary juga wujud sebelumnya dikuasai, resep, dan `This run, as <wujud>: win an Elite fight` (Legendary: `... at High Threat or more`). Folk Hero (`canEvolve`): `Reach level 4` saja.

- [ ] Tes: Advanced ditolak di `exp` 299, diterima di 300; jalur pendek 599/600; `classPoints` tidak berkurang dan jurus puncak tidak diperlukan; Master perlu `exp` 600 + dikuasai + resep + `elite:` ; Legendary `exp` 900 + `high:` (feat `elite:` saja ditolak); Folk Hero di Lv 4.
- [ ] Tes run: menang fight Elite mencatat `elite:<wujud>` tanpa jurus puncak; di tier ≥ 2 juga `high:<wujud>`; fight biasa dan bos tidak mencatat. Feat `boss:` lama di save diabaikan tanpa galat.
- [ ] Tes: loadout awal dengan wujud tetap jalan di level 1.
- [ ] Implementasi (`this.fight` menyimpan `tier`).
- [ ] UI: panel evolusi menampilkan `Lv N` di tempat `pts`; `classMap` menampilkan syarat level dan wujud yang sudah diambil di class lain sebagai taken.
- [ ] Jalankan tes, `npm run build`, cek tab Class. Commit.

### Task 8: Tampilkan pertumbuhan

**Files:** Create `src/core/growth.ts`, `src/core/growth.test.ts`. Modify `src/scenes/session.ts`, `sheet.ts`, `CampScene.ts`, `classMap.ts`, `CombatScene.ts`, `MapScene.ts`.

**Interfaces:** Consumes `levelOf`, `classRank`, `masteryPool`, `effectiveStats`, `Unit.level`. Produces `type Growth = { level: number; classId: string; rank: number; maxHp: number; move: number; damage: number; throwBonus: number; resist: number; mastery: string[] }`, `growthOf(ch, opts): Growth`, `growthNote(name, before, after): string | null`.

- [ ] Tes: literal `before`/`after` → `'Jasper: Lv 4 → 5, HP 19 → 20, Move 3 → 4. Butcher Rank 5: learned Iron Gut.'`; tanpa perubahan → `null`; stat yang tidak berubah tidak disebut.
- [ ] `session.finishCombat` memotret `growthOf` sebelum `run.finishCombat` dan mendorong catatan ke `session.notes` (sudah tampil di peta).
- [ ] Lembar karakter: `Lv N` dan bar EXP, `<Class> Rank N` dan bar-nya. Kartu class: `Rank N` bila punya EXP. Jendela info combat dan baris kru di peta: `Lv N` (musuh dari `u.level`).
- [ ] Jalankan tes, `npm run build`, cek camp dan combat di 1440x810 dan 1024x768. Commit.

### Task 9: Bot, keseimbangan, dokumen

**Files:** Modify `src/core/sim.test.ts`, `src/data/balance.ts`, `docs/spec.md`, `docs/repo_map.md`, `docs/PROGRESS.md`.

- [ ] Di camp bot memasang semua `masteryPool` yang muat (`run.toggleMastery`), promosi (`evolveClass`, `nextForms`), dan tetap kadang ganti class. `playRun` juga mengembalikan puncak level, jumlah ganti class, mastery terpasang, dan wujud.
- [ ] Tes `the bot grows`: dari 100 run greedy, ada yang mencapai Lv 8, ganti class, memasang mastery, dan berwujud.
- [ ] Jalankan `sim.test`; bila greedy di luar 5–95%, setel `balance.enemyLevel` dulu, baru pertumbuhan party. Catat winrate akhir.
- [ ] `spec.md`: hapus "Ganti class mereset class tree" dan kalimat warisan lama, tulis aturan baru dalam beberapa baris; tulis 3 area. `repo_map.md`: `progress.ts`, `growth.ts`.
- [ ] Di browser: lanjutkan satu run lama, mainkan sampai naik level, ganti class, pasang mastery, muat ulang halaman. Pulihkan save. Commit.

### Task 10: Area ke-4 untuk Threat tinggi (USULAN, tunggu persetujuan pemilik)

**Files:** Modify `src/core/run.ts`, `src/data/balance.ts`, `src/scenes/session.ts`. Test `run.test.ts`.

**Interfaces:** Produces `balance.run.overtimeTier = 3` (Severe); `Run` memakai satu pemeriksaan "masih ada area" di `advance` dan pilihan relic: `area + 1 < balance.run.areas || (area + 1 < TOTAL_AREAS && threat().tier >= overtimeTier)`.

- [ ] Tes: `risk = 20` saat bos area 3 tumbang → `area` 3, `status()` `'ongoing'`, `wayOut()` `'boss'`; `risk = 0` dengan party awal → `'won'`; bos area 4 tumbang → `'won'`.
- [ ] Implementasi; catatan: `Threat is Severe: a fourth area opens. You can leave from its first camp with everything.`
- [ ] Jalankan tes, `npm run build`. Commit.
