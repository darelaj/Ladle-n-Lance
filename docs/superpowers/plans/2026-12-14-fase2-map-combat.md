# Fase 2: Map dan Combat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (atau subagent-driven-development) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Musuh tanpa niat dengan empat peran, tipe musuh dan jepit, tempo lebih cepat, lima tujuan pertarungan, mode Classic/Casual, dan inti peta buatan tangan untuk Flooded Docks.

**Architecture:** Pilihan musuh pindah ke `src/core/ai.ts` (murni, tanpa RNG) dan dipanggil saat giliran tiap musuh. Angka damage tetap satu sumber: `rollNumbers` (party) dan `foeDamage` (musuh), dipakai oleh aksi, AI, dan tampilan. Tujuan, warga, pintu keluar, dan bala bantuan adalah data di `Combat`, bukan jenis petak baru.

**Tech Stack:** TypeScript, Vite, Phaser 4, Vitest.

**Spec:** [desain Fase 2](../specs/2026-12-14-fase2-map-combat-design.md) (menang bila bertentangan), [desain peta](../specs/2026-12-13-map-design.md), [keputusan overhaul](../specs/2026-12-14-keputusan-overhaul.md). Baca ketiganya.

## Global Constraints

- `SAVE_VERSION` dan `RUN_SNAPSHOT_VERSION` tidak dinaikkan. Field baru opsional.
- `src/core` tanpa Phaser. Angka di `balance.ts`, isi di `src/data`. Teks dalam game berbahasa Inggris.
- Lemparan acak hanya dari `makeRng` ber-seed. **Pilihan musuh dan semua tampilan (Danger, forecast, odds) tidak boleh memanggil RNG combat.**
- `sim.test` tetap 5–95%.
- Tes dulu. Tiap task ditutup dengan `npx vitest run <berkas task> src/core/sim.test.ts` dan `npm run build`, lalu satu commit `feat:`/`chore:` tanpa Co-Authored-By. Tes lama yang menyatakan aturan lama ditulis ulang di task yang mengubah aturannya.
- Di luar cakupan: serangan balik, Break, Ikatan, skill baru, ciri khas class, seni musuh baru, suasana baru, `TileKind` baru.
- Setelah mencoba di browser, pulihkan save pemilik (salin `localStorage` dulu, pulihkan, cocokkan).

## Acuan tampilan (Task 2, 3, 4, 6, 7, 10, 12)

**Arah yang disukai pemilik (14 Desember), detailnya masih akan disesuaikan:** [HUD di Fish Bridge](../../concept/hud-arah.png). Yang diambil: HUD lega di tepi layar, potret party bulat, tombol aksi berikon hanya untuk yang bisa dipakai, forecast ringkas di dekat sasaran, suasana dermaga (acuan lembar Gemini untuk Task 10). Pemilik juga menyukai **konsep petanya**: papan dermaga mengambang di laut, jembatan di tengah, petak tinggi, peti ikan dan lentera.

**Jangan ditiru:** panah dorong terbalik, bar HP party merah, angka HP, tag tanpa angka +3/+2/-2, bentuk ikon peran. Aturan selalu dari spec.

**Sprite Brute:** pemilik mau Brute menjadi [goblin hijau bercelemek dengan golok](../../concept/brute-goblin-hijau.png) ([gambar asal](../../concept/hud-dapur.png)). Sprite dibuat nanti dengan gaya yang sama dengan karakter lain (64px, 4 arah). Gambar ini hanya acuan, bukan aset.

Letak rinci tiap elemen lama: [draf HUD superdesign](https://p.superdesign.dev/draft/53f49590-2673-4767-8f42-970eac9a6895).

## Keputusan yang perlu dicek pemilik

| Hal | Pilihan di rencana |
| --- | --- |
| Shover "membenturkan ke unit" dan "api" (desain) | Aturan dorong sekarang tidak memberi efek apa pun untuk itu. Shover hanya mengincar dinding, jatuh, dan air. |
| Survive, Escape, Rescue saat semua musuh tumbang | Langsung menang (bila tidak ada bala bantuan tersisa). |
| Survive | Menang sesudah fase musuh ke-5. |
| Encounter bertujuan | `yard` Survive, `camp_raid` Rescue, `bridge` Escape, `mire_den` Leader, `citadel` Survive, `vault` Escape, semua boss Leader. |
| `boss2`–`boss4` | Armored. |
| Boss bergaya Bodyguard | Bergerak seperti Charger, hanya auranya yang dipakai. |
| Casual, karakter yang gugur | Tidak dapat EXP, tidak cedera. |
| Classic, run ditinggal (New run) | Yang gugur tetap dihapus, supaya tidak bisa diakali. |
| Mode bawaan | Classic. **Berarti karakter yang gugur dan tidak dihidupkan terhapus permanen dari kru, beserta mastery dan poin universalnya.** Sekarang semua kembali di run berikutnya. |
| Pukulan untuk menumbangkan boss | 8–20 di Lv 1, 6, 12. |
| Party yang terguling karena didorong | `prone` dibersihkan di awal giliran party, jadi tidak ada akibat tambahan. |
| Baris Shover di desain | Diubah saat menyusun rencana agar sesuai aturan dorong yang ada. |

## Review Focus

1. Muat ulang di tengah pertarungan, atau menyorot Danger, forecast, dan odds musuh: pilihan musuh dan lemparan tetap sama. (Task 1, 2)
2. Shover di tepi jurang, tepi peta, atau dari petak licin yang berujung jurang tidak pernah membunuh. (Task 3)
3. Run lama tanpa `mode` dan meta lama termuat; `startPlan` yang menunjuk karakter terhapus tidak membuang save. (Task 8)
4. Escape dengan kawan Downed, warga di jalur dorong, bala bantuan di petak yang terisi: tidak galat dan tidak menumpuk unit. (Task 6, 7)
5. Angka forecast sama dengan damage yang terjadi untuk Effective + Flank + Guarded + crit + minimal 1. (Task 4)

---

### Task 1: Musuh memilih saat gilirannya

**Files:** Create `src/core/ai.ts`, `ai.test.ts`. Modify `combat.ts`, `types.ts` (hapus `Intent`), `combat.test.ts`, `sim.test.ts`, `scenes/CombatScene.ts`.

**Interfaces:** Produces
- `foeDamage(c: Combat, e: Unit, from: Pos, victim: Unit): number` = `max(1, foePower(e) + frail + heightMod(c, from, victim.pos) - guard)`; dipakai `strike`.
- `aims(c: Combat, e: Unit, from: Pos, victim: Unit): boolean`: jarak dekat = bersebelahan; lempar = segaris, 1..`range`, tanpa dinding, prop, atau unit lain di antaranya.
- `choose(c: Combat, e: Unit): { stand: Pos; victim: Unit | null }`.
- `Combat.endPartyTurn(): void`. Dihapus: `plan`, `intents`, `threats()`, `Threat`, `struck`, `attacker`, `makePlan`.

Aturan `choose`: kandidat petak = posisi sekarang dan `grid.reachable` (terhalang unit, Downed, dan prop). Di antara pasangan (petak, korban) yang `aims`, bandingkan berurutan: bisa menumbangkan (`foeDamage × (doubles ? 2 : 1) >= hp`), damage harapan (`trueHit(hitChance(balance.hit.enemy, e, v)) × damage × swings`; 0 bila korban `reflect` dan musuh pelempar), HP korban paling sedikit, (pelempar saja) paling jauh, langkah paling sedikit; seri terakhir urutan unit. Tanpa pasangan: petak dengan jarak jalan terpendek ke party terdekat, `distancesTo(victim, blockers tanpa victim)`; bila tidak ada jalur, ulangi hanya dengan prop sebagai penghalang.

- [ ] Tes `ai.test.ts` (pakai helper `grid`/`u` seperti `combat.test.ts`):
  - `targets where the party is now`: `['.......']`, a(0), e(4); `move('a',{x:1,y:0})`, `endPartyTurn()` → e di `{x:2,y:0}`, hp a berkurang.
  - `finishes off whom it can`: e bisa mencapai a (hp 10) dan b (hp 2) → b yang kena.
  - `a thrower needs a clear line`: dinding di antara → tidak ada damage, musuh pindah.
  - `walks around bodies, and still advances when every way is blocked`: tidak galat di koridor 1 petak.
  - `looking does not move the dice`: dua combat ber-seed sama, satu memanggil `previewAct` dan `reachOf` dulu → HP sesudah `endPartyTurn` sama.
  - Dazed tetap berjalan tetapi tidak memukul; prone hanya bangun.
- [ ] Jalankan: FAIL.
- [ ] Implementasi `ai.ts`; `enemyStep` memakai `choose`.
- [ ] `combat.test.ts`: tulis ulang blok `enemy intents`, `deployment` (baris yang membaca `intents`), dan `forecast of the enemy turn` (hapus tes `threats`, pertahankan `reachOf`).
- [ ] `sim.test.ts`: bot greedy memilih petak serang dengan jumlah musuh yang `reachOf`-nya memuat petak itu sebagai penalti (ganti `aimed`). Tambah ukuran di `playRun` dan cetak rata-ratanya: giliran kontak pertama (ada HP berkurang), giliran per pertarungan, persen giliran unit tanpa `act` berhasil. Belum di-assert. Catat angkanya di PROGRESS.
- [ ] `CombatScene.ts`: hapus panah niat, petak merah "akan kena", "Aimed at by enemy!", "Will hit", "Will take", dan `this.threats`. Jangkauan musuh yang disorot tetap.
- [ ] Jalankan tes dan build, commit.

### Task 2: Danger dan odds musuh

**Files:** Modify `combat.ts`, `ai.ts`, `scenes/CombatScene.ts`. Test `ai.test.ts`.

**Interfaces:** Produces `Combat.danger(): Pos[]` (gabungan unik `reachOf` semua musuh); `Combat.foeOdds(enemyId: string, partyId: string): { hit: number; damage: number; double: boolean; push: Pos | null } | null` (`null` bila tidak terjangkau; `hit` = `trueHit` dalam persen; `push` selalu `null` sampai Task 3).

- [ ] Tes: `danger` memuat petak dua musuh tanpa duplikat; `foeOdds` angkanya sama dengan yang terjadi pada `endPartyTurn` tanpa seed; `null` di luar jangkauan; tidak mengubah `c.units`.
- [ ] Implementasi.
- [ ] Scene: tombol `Danger [D]` di bilah aksi dan tombol `D` (pastikan `D` belum dipakai `onKey`); menyorot musuh dengan unit party terpilih menulis `vs <name>: <dmg> dmg, <hit>%` atau `Cannot reach <name>`.
- [ ] Cek di browser pane 1440x810 dan 1024x768. Tes, build, commit.

### Task 3: Empat peran

**Files:** Modify `data/enemies.ts`, `data/balance.ts`, `ai.ts`, `combat.ts`, `terrain.ts`, `skillfx.ts`, `run.ts`, `types.ts`, `sim.test.ts`, `scenes/CombatScene.ts`. Test `ai.test.ts`, `combat.test.ts`.

**Interfaces:** Produces
- `type Role = 'charger' | 'hunter' | 'shover' | 'bodyguard'`; `EnemyDef.role: Role`, `EnemyDef.guards?: boolean`; `Unit.role?`, `Unit.guards?` (diisi `run.startCombat`).
- `push(c, id, dir, dist, safe = false)`: bila `safe`, void dan tepi peta menghentikan seperti unit, bukan membunuh.
- `balance.guarded = 2`, `balance.shoverPush = 1`.
- `pushResult(c, id, dir, dist, safe): { to: Pos; damage: number; water: boolean }` di `terrain.ts`: murni, tidak mengubah papan; `push` memakainya. `choose` dan `foeOdds().push` memakai ini, **jangan** meng-clone `Combat` per petak kandidat (`sim.test` akan lewat batas 60 detik).
- `guarded(c: Combat, v: Unit): boolean`: `v` bersebelahan dengan sekutu hidup lain yang `guards`.

Data: charger = thug, thrower, harpooneer, goblin, dread_mech; hunter = rat, plague_rat, scrap_drone; shover = brute, orc, ogre; bodyguard (+`guards`) = bouncer, dread_suit. Boss: `boss` shover, `boss2` charger + `guards`, `boss3` hunter, `boss4` shover.

Aturan:
- **Hunter:** mangsa = party hidup dengan HP paling sedikit (seri: terdekat). Bisa `aims` mangsa → serang mangsa. Bila tidak, ke petak berjarak jalan terpendek ke mangsa (terhalang unit), lalu pukul korban terbaik dari petak itu bila ada.
- **Shover:** sesudah kena dan korban masih hidup, `push(..., shoverPush, true)` ke arah menjauhi penyerang (`sign` selisih posisi). Di `choose`, sesudah damage harapan: damage benturan/jatuh dari dorongan, lalu jatuh ke air.
- **Bodyguard:** jaga = pemimpin bila ada (Task 6), bila tidak sekutu ber-HP paling sedikit. Hanya petak yang bersebelahan dengan sekutu; utamakan yang bersebelahan dengan yang dijaga. Tidak ada petak begitu → ke arahnya. Tanpa sekutu → charger.
- **Guarded:** di `rollNumbers` attack, dikurangi sesudah Def/Res, sebelum batas minimal 1. Tidak untuk medan.
- Party yang `prone` (didorong dari petak licin) dibersihkan saat giliran party berikutnya dimulai.

- [ ] Tes `ai.test.ts`: hunter mengejar HP terendah walau yang lain lebih dekat; hunter yang dihadang badan di koridor memukul penghadang; shover membenturkan ke dinding (damage serangan + `wallSlamDamage`); shover di tepi jurang, di tepi peta, dan korban di petak licin menghadap jurang → korban hidup dan tidak di void; shover meleset tidak mendorong; bodyguard tetap bersebelahan; bodyguard tanpa kawan menyerang; `foeOdds().push` berisi petak akhir.
- [ ] Tes `combat.test.ts`: kawan bodyguard menerima 2 lebih kecil; dua bodyguard tidak menumpuk; bodyguard sendiri penuh; barrel tidak dikurangi.
- [ ] Jalankan FAIL, implementasi, PASS.
- [ ] Scene: ikon satu glyph per peran di label unit (`ROLE_ICON` di scene); satu kalimat peran di jendela info; `Pushes on hit` untuk shover; panah dorong saat odds musuh ditampilkan; forecast menulis `Guarded`.
- [ ] Tes, build, cek di browser, commit.

### Task 4: Tipe musuh dan jepit

**Files:** Modify `data/enemies.ts`, `data/balance.ts`, `skillfx.ts`, `combat.ts`, `character.ts`, `types.ts`, `run.ts`, `scenes/CombatScene.ts`, `sim.test.ts`. Test `combat.test.ts`, `character.test.ts`.

**Interfaces:** Produces `type EnemyType = 'infantry' | 'armored' | 'beast' | 'ranged'`; `EnemyDef.type`; `Unit.type?`; `Unit.tags?: SkillTag[]` (`toUnit`: `CLASSES[ch.classId].tags`); `WEAK_TO: Record<EnemyType, SkillTag> = { infantry: 'control', armored: 'heavy', beast: 'reach', ranged: 'melee' }`; `balance.effective = 3`, `balance.flank = 2`; `Odds` tambah `effective: boolean; flank: boolean; guarded: boolean`; `rollNumbers` attack mengembalikan ketiganya.

Tipe: infantry = thug, brute, orc; armored = bouncer, dread_mech, dread_suit, ogre, boss, boss2, boss3, boss4; beast = rat, plague_rat; ranged = thrower, harpooneer, goblin, scrap_drone.

Urutan damage: `max(1, dmg + stat + power + height + effective + flank − guard − guarded)`, lalu `proneMult`, lalu crit. Jepit: penyerang party bersebelahan dengan sasaran dan sekutu hidup di `2·target − attacker`. Effective dan jepit hanya untuk efek `attack`.

- [ ] Tes: serangan dasar tanpa stat ke armored ber-tag heavy = 6; dengan kawan di seberang = 8; ditambah bodyguard di sebelah sasaran = 6; lawan Def 20 = 1; diagonal atau kawan Downed tidak menjepit; musuh tidak pernah menjepit; `push` dan lempar tidak berubah. Untuk tiap kasus `odds().damage` sama dengan HP yang hilang (combat tanpa seed). Satu tes ber-seed: cari seed yang memberi crit, HP hilang = `odds().damage × critMult`; dan penyerang ber-Spd unggul 3 menghilangkan dua kali `odds().damage`.
- [ ] Tes `character.test.ts`: `toUnit` membawa tag class yang sedang dipakai.
- [ ] Implementasi.
- [ ] Scene: forecast menulis `Effective` dan `Flank`; jendela info musuh menulis tipe dan `Weak to <tag>`.
- [ ] Bot greedy sudah memakai `odds`; tambahkan bonus kecil untuk petak yang menjepit. Tes, build, commit.

### Task 5: Jarak awal 7–9 langkah

**Files:** Modify `core/mapgen.ts`, `data/balance.ts`. Test `mapgen.test.ts`.

**Interfaces:** Produces `balance.spawnGap = { min: 7, max: 9 }`. Kolom muncul: `x0 = floor((size - 8) / 2)`, party `{x0-1, x0}`, musuh `{x0+7, x0+8}`; dais boss ikut pindah ke kolom musuh.

- [ ] Tes: semua suasana, ukuran, seed 1–200: jarak jalan terpendek dari pasangan spawn party–musuh yang paling dekat (bukan semua pasangan) di 7–9 (prop menghalangi). Tes dais tetap: `heightAt(spawns.enemy[0]) === 2`.
- [ ] Implementasi: syarat jarak masuk `playable()`, sehingga draf yang gagal diundi ulang. Tes "not the flat fallback" harus tetap lolos.
- [ ] Peta dari seed lama berubah; tes yang bergantung pada susunan seed tertentu disesuaikan. Catat ukuran tempo dari sim di PROGRESS. Tes, build, commit.

### Task 6: Tujuan A (Leader, Survive, bala bantuan)

**Files:** Create `core/goals.test.ts`. Modify `data/encounters.ts`, `combat.ts`, `ai.ts`, `run.ts`, `scenes/CombatScene.ts`, `sim.test.ts`.

**Interfaces:** Produces
- `type Goal = { kind: 'defeat' } | { kind: 'leader'; id: string } | { kind: 'survive'; turns: number } | { kind: 'escape'; tiles: Pos[] } | { kind: 'rescue' }` di `combat.ts`; `CombatMods.goal?: Goal`, `CombatMods.waves?: { turn: number; units: Unit[] }[]`.
- `Combat.incoming: Pos[]` (petak bala bantuan giliran berikutnya). Gelombang `turn: N` muncul di awal giliran party N, di petak spawn musuhnya atau petak bebas terdekat.
- `Encounter.goal?: 'leader' | 'survive' | 'escape' | 'rescue'`, `Encounter.waves?: { turn: number; enemies: string[] }[]`. `run.ts` membuat unit gelombang dan unit awal dengan satu helper yang sama, `foeUnit(type, id, pos, level, rank?): Unit` (stat, role, tipe, range, inflicts, resist, maims).
- `balance.surviveTurns = 5`.

Data: `goal: 'leader'` untuk `boss`, `boss2`, `boss3`, `boss4`, `mire_den` (pemimpin = musuh pertama); `survive` untuk `yard` (gelombang turn 3: rat, rat) dan `citadel` (turn 3: plague_rat, rat); gelombang `boss2` turn 3: rat, rat; `boss3` turn 4: thrower, plague_rat.

- [ ] Tes: pemimpin tumbang → `won` walau ada musuh lain; survive menang sesudah fase musuh ke-5, atau saat musuh habis dan tidak ada gelombang tersisa; musuh habis tetapi gelombang tersisa → `ongoing`; `incoming` terisi satu giliran sebelumnya; petak terisi → muncul di petak bebas; `alley`, `cellar`, `glade` tidak punya `goal`; previewAct di combat bergelombang tidak galat.
- [ ] FAIL, implementasi (`clone` ikut menyalin gelombang), PASS.
- [ ] Scene: panel giliran menulis `Defeat the leader` atau `Survive: turn N of 5`; tanda peringatan di petak `incoming`; ikon pemimpin. Peta rute: kartu jalan menulis tujuan bila bukan Defeat all.
- [ ] Bot: leader → incar pemimpin. Tes, build, commit.

### Task 7: Tujuan B (Escape, Rescue)

**Files:** Modify `combat.ts`, `ai.ts`, `skillfx.ts`, `data/encounters.ts`, `run.ts`, `scenes/CombatScene.ts`, `sim.test.ts`. Test `goals.test.ts`.

**Interfaces:** Consumes `Goal` (Task 6). Produces `Combat.civilians: Pos[]`, `CombatMods.civilians?: Pos[]`.

Data: `escape` untuk `bridge` dan `vault`; `rescue` untuk `camp_raid` (2 warga).

- Pintu keluar: minimal 4 petak yang bisa dilewati dan terjangkau dari spawn party, diambil yang paling dekat ke tepi kanan (dua kolom terkanan, baris `mid-3..mid+2` lebih dulu).
- Warga: petak lantai bebas di paruh musuh, diundi dari seed pertarungan, tidak memutus jalur. Menghalangi gerak, dorongan, dan tembakan seperti prop; tidak bisa diserang atau terluka.
- `help` diterima pada warga yang bersebelahan dan menghapusnya.

- [ ] Tes: escape menang tepat saat unit berdiri terakhir masuk (lewat `move`, tanpa `endPartyTurn`); kawan Downed tidak menahan dan tidak masuk `fallen`; dorongan ke warga berhenti; `isFree`/`moveTargets` menolak petak warga; help kedua warga → `won`; `whyNot(id,'help')` benar saat tidak di sebelah siapa pun.
- [ ] Tes `run.test.ts`: `startCombat` pada `bridge` punya ≥4 pintu keluar, pada `camp_raid` 2 warga yang terjangkau, untuk seed 1–50.
- [ ] FAIL, implementasi, PASS.
- [ ] Scene: gambar penanda pintu keluar dan warga (sprite sementara di `isoDraw.ts`); periksa `outcome()` juga sesudah `move` dan drag; panel giliran `Escape` / `Rescue: 1 of 2`.
- [ ] Bot: escape dan rescue → menuju petak tujuan. Tes, build, cek di browser, commit.

### Task 8: Classic dan Casual

**Files:** Modify `core/run.ts`, `core/save.ts`, `core/meta.ts`, `scenes/session.ts`, `scenes/TitleScene.ts`, `scenes/MapScene.ts`. Test `run.test.ts`, `meta.test.ts`, `save.test.ts`.

**Interfaces:** Produces `type RunMode = 'classic' | 'casual'`; `Run.mode?: RunMode`; `RunSnapshot.mode?`; `Meta.mode?: RunMode` (pilihan terakhir); `startRun(roster, seed?, plan?, mode?)`; `bury(meta: Meta, run: Run): void` di `meta.ts`.

- `casual`: `finishCombat` yang menang tidak menambah `fallen`, tidak memberi cedera `maimed`, dan tidak memberi EXP ke yang gugur.
- `bury`: hanya `classic`; hapus `run.fallen` dari `meta.roster`, lalu `generateRecruit` sampai jumlah `starterRoster().length`. Dipanggil `endRun`, dan `newRun` bila run tersimpan masih berjalan.
- `mode` kosong: aturan sekarang.

- [ ] Tes: casual gugur → tetap bisa turun di pertarungan berikut, tanpa cedera, EXP tidak naik; casual semua tumbang → `lost`; classic akhir run (menang, kalah, extract) menghapus yang gugur dan mengisi ulang, rekrut tanpa mastery; yang sudah dihidupkan tidak dihapus; kru habis → save tetap dimuat; snapshot tanpa `mode` diterima; `mode: 'x'` diterima dan dibaca sebagai kosong (tanpa aturan tolak baru di `save.ts`); `startPlan` berisi id terhapus → `readPlan` melewatinya.
- [ ] FAIL, implementasi, PASS.
- [ ] Scene: di layar judul tombol `Mode: Classic` / `Mode: Casual` di sebelah Start, dengan satu kalimat penjelasan; pill mode di layar peta.
- [ ] Tes, build, cek di browser, commit.

### Task 9: Inti Flooded Docks (logika)

**Files:** Create `data/cores.ts`, `core/cores.test.ts`. Modify `core/mapgen.ts`, `core/run.ts`, `data/themes.ts` (bila perlu untuk petak tinggi), `scenes/CombatScene.ts`. Test `mapgen.test.ts`.

**Interfaces:** Produces
- `type Core = { id: string; theme: ThemeId; name: string; boss?: boolean; rows: string[]; heights: string[]; props: GeneratedMap['props']; landmark: Pos; tide?: Pos[] }`, `CORES: Core[]`.
- `pickCore(theme: ThemeId, seed: number, area: number, fightNo: number, boss: boolean): Core | undefined`: tiga tempat biasa diacak dengan `makeRng(seed*131 + area*977 + 5)`, diambil `fightNo % 3`; `fightNo` = jumlah node `combat` di `path` sebelum node ini.
- `generateMap(theme, size, rng, boss, core?)`; `Run.placeName(): string | null`.

Isi: `Fish Bridge`, `Tide Market`, `Crane Quay`, boss `Lighthouse Steps` (contoh Fish Bridge di desain peta §5).

- [ ] Tes `cores.test.ts`, tiap inti: 8×8; baris/kolom terluar hanya tinggi 0–1, air, atau tembok; tinggi 2–3 hanya di 6×6 dalam; prop tidak di tepi; `landmark` adalah `B`; minimal 4 petak tinggi; ada jalur tepi kiri → tepi kanan ≤10 langkah; kolom barat ≥4 petak lantai, timur ≥5.
- [ ] Tes `mapgen.test.ts`: tiap inti × ukuran × 200 seed: playable, jarak awal 7–9, inti ada utuh (boleh cermin atas-bawah, digeser di 14/16). Rata-rata petak tinggi ≥15% dari yang bisa dilewati, semua suasana tiap ukuran. `pickCore` tidak mengulang dalam tiga pertarungan.
- Kolom muncul mengikuti `x0` inti (`{x0-1, x0}` dan `{x0+7, x0+8}`); `x0` yang digeser tetap di `1..size-9`.
- [ ] FAIL, implementasi: petak inti dicadangkan sebelum generator menaruh struktur dan medan; `core.tide` menggantikan pilihan petak pasang. Tambah struktur sesuai ukuran sampai syarat tinggi terpenuhi. PASS.
- [ ] Panel giliran: `Fish Bridge — Flooded Docks`. Tes, build, cek satu pertarungan Docks di browser, commit.

### Task 10: Tampilan Docks (menunggu gambar pemilik; boleh dilompati)

**Files:** Modify `docs/ART.md`, `art/terrain.py`, `assets/`, `scenes/CombatScene.ts`, `scenes/iso.ts`.

- [x] Tulis prompt Gemini untuk tiga lembar Docks (sekeliling; tembok dan 4 penanda; sekitar 8 hiasan lantai rata) di `docs/ART.md`. Minta pemilik membuat lembarnya. **Berhenti di sini sampai lembarnya ada.**
- [x] Potong lembar dengan skrip, catat asal di `assets/README.md`.
- [x] Gambar menurut [desain peta](../specs/2026-12-13-map-design.md) §4: sekeliling terbaca sebagai tempat jatuh; hiasan tinggi hanya di sisi belakang (x=0, y=0); kamera tetap membingkai papan; hanya hiasan rata di dalam petak; tidak menutupi unit.
- [x] Cek di browser 1440x810 dan 1024x768, ambil screenshot untuk pemilik. Build, commit.

### Task 11: Bot, keseimbangan, sisa lama

**Files:** Modify `sim.test.ts`, `balance.test.ts`, `data/balance.ts`, `data/enemies.ts`, `core/objects.ts`, `scenes/CombatScene.ts`, `scenes/tree.ts`, `scenes/session.ts`, `docs/PROGRESS.md`, `docs/spec.md`, `docs/repo_map.md`.

- [ ] `sim.test`: assert kontak pertama rata-rata ≤ 2, giliran per pertarungan 5–6, giliran unit tanpa aksi < 15%, menang 5–95%, macet ≤ 5.
- [ ] `balance.test`: serangan dasar menumbangkan tiap boss dalam 8–20 pukulan di Lv 1, 6, 12.
- [ ] Setel angka di `balance.ts`/`enemies.ts` sampai lolos. Bila satu target tidak bisa dicapai tanpa mengubah aturan, berhenti dan laporkan angkanya ke pemilik; jangan longgarkan assert diam-diam.
- [ ] Sisa: komentar `throwProp` disamakan dengan kode; forecast Help menampilkan HP; teks skill di pohon class ikut Str/Mag; News tidak menyebut mastery dua kali.
- [ ] Dokumen: hapus "niat musuh terlihat" di `spec.md`, perbarui `repo_map.md` (`ai.ts`, `cores.ts`). `npx vitest run src/core/sim.test.ts src/core/balance.test.ts src/core/ai.test.ts src/core/goals.test.ts`, build, commit.

---

## Task 12: HUD lega dan sprite Brute (disepakati 15 Desember)

Dikerjakan dalam dua sesi: **12a HUD**, lalu **12b sprite Brute**. Acuan: **Acuan tampilan** di atas dan mockup `docs/concept/ui/` (hanya tata letak).

- Selalu tampil: potret party bulat (HP, giliran), label tujuan, tombol Danger dan End turn, Speed/Zoom. Sisanya muncul saat unit dipilih atau disorot.
- Aksi: hanya skill yang bisa dipakai tampil sebagai ikon; yang tidak bisa dipakai disembunyikan dan alasannya (`whyNot`) muncul saat disorot.
- Forecast ringkas dekat sasaran (damage, peluang kena, Effective, Flank, Guarded, push); panel info penuh hanya saat unit diklik.
- Ikon garis yang ada dipakai dulu; ikon baru dari `2026-12-14-poles-ui-ikon-animasi.md` menyusul tanpa mengubah tata letak.
- 12b: Brute goblin hijau bercelemek dengan golok (`docs/concept/brute-goblin-hijau.png`), PixelLab, gaya karakter lain (64px, 4 arah), contoh ditunjukkan ke pemilik sebelum dipasang; peran tetap Shover.
- Uji di 1440x810 dan 1024x768; tanpa dukungan ponsel. Berkas, tes, dan kriteria selesai ditulis sesi 12a setelah membaca kode HUD yang ada.

### 12a: rincian (ditulis sesi 12a setelah membaca kode HUD)

Kode HUD sekarang: `CombatScene.renderHud` (turn, party strip, unit, actions, log), `renderInfo` (jendela kanan, ikut kursor), `renderForecast` (panel bawah-tengah, berisi semua baris), `renderBar` (delapan tombol, yang tak bisa dipakai tetap tampil dengan alasan), `renderZoom` (kanan atas). Gaya di `style.css` blok "Combat HUD".

**Keputusan (dari spec "lebih sedikit di layar"):**
- Selalu tampil: jendela giliran + tujuan, potret party (bulat, HP tipis, pip giliran), zoom/Danger/Log/Speed, End turn.
- Jendela info penuh hanya untuk unit yang **diklik** (`inspect`, dilepas dengan klik kosong atau Escape). Info terrain saat kursor lewat tidak lagi tampil di jendela.
- Forecast: chip kecil di dekat kursor (`position: fixed`, dari `pointer.event.clientX/Y`), isi: Dmg (×2), Hit, Crit, Effective, Flank, Guarded, Push. Baris HP per unit hanya bila ada lebih dari satu unit terkena atau sekutu terkena.
- Action bar: hanya aksi yang bisa dipakai (`whyNot` null) sebagai tombol. Yang tidak bisa dipakai disembunyikan; alasannya (`whyNot`) tampil sebagai satu baris di atas bar saat kursor di atas bar.
- Tidak mengubah `src/core`, angka, atau aturan. Semua angka tetap dari `combat.odds` / `foeOdds` / `previewAct` (tanpa RNG).

**Berkas:**
- `src/scenes/hud.ts` (baru, murni): `splitActions(actions, whyNot)` → `{ usable, hidden }`; `forecastChips(odds, push)` → string[]; `percentLabel(n)` (pembulatan dari `renderForecast`, dipindah).
- `src/scenes/hud.test.ts` (baru).
- `src/scenes/CombatScene.ts`: `renderBar`, `renderForecast`, `renderInfo` (hanya saat inspect), `renderHud` (potret party), pelacakan kursor di `listen`.
- `src/scenes/style.css`: blok "Combat HUD" (potret bulat, chip forecast, bar).
- `docs/repo_map.md`: satu baris untuk `hud.ts` (berkas baru).
- `docs/PROGRESS.md`: centang 12a, catatan (12b belum).

**Tes (tulis dulu, lihat gagal):**
- `splitActions`: aksi usable tetap urutannya; yang punya `whyNot` masuk `hidden` dengan alasan; `whyNot` null untuk semua → hidden kosong.
- `forecastChips`: odds null dan push false → []; Dmg dengan ×2 saat `double`; Effective/Flank/Guarded hanya bila true; Push bila push tidak null; Crit tampil bila tidak null.
- `percentLabel`: 0 → 0, 100 → 100, 0,4 → 1, 99,6 → 99.
- Tes lain yang disentuh: `npx vitest run src/scenes/hud.test.ts src/scenes/iso.test.ts src/core/odds.test.ts`, lalu `npm run build`.

**Selesai bila:**
1. Tes di atas lolos dan `npm run build` sukses.
2. Di pertarungan nyata (1440x810 dan 1024x768, suara mati, `fresh.localhost:5173`): awal giliran hanya potret, giliran/tujuan, tombol kanan atas, End turn; bar aksi muncul saat unit dipilih dan hanya memuat aksi yang bisa dipakai; chip forecast muncul dekat sasaran.
3. Label yang belum pernah dilihat di layar terlihat dan dicatat di PROGRESS: Effective, Flank, Guarded, panah dorong, ikon Shover ⤳ dan Bodyguard ⛨, panel tujuan (tiap jenis yang muncul), penanda bala bantuan (bila ada di run yang bisa dicapai; bila tidak, catat).
4. Sebelum/sesudah dikirim ke pemilik (`before_1440_battle.jpg` di scratchpad sesi ini).
5. Satu commit `feat:` berisi berkas di atas dan plan ini; tanpa Co-Authored-By.
