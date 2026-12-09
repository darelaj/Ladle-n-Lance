# Ladle & Lance Versi 1 Implementation Plan

> **For agentic workers:** Kerjakan task satu per satu, secara native (satu agent mengerjakan semua task, bukan subagent per task). Di Claude Code gunakan superpowers:executing-plans; agent lain cukup mengikuti rencana ini apa adanya. Steps memakai checkbox (`- [ ]`) untuk pelacakan.
>
> **Serah terima antar agent:** beberapa agent boleh mengerjakan proyek ini secara bergantian, tidak bersamaan. Sebelum mulai, baca `AGENTS.md` dan `docs/PROGRESS.md`. Setelah tiap task selesai (tes lolos), centang task itu di `docs/PROGRESS.md`, tulis 1-2 baris catatan untuk agent berikutnya, lalu commit.

**Goal:** Game web turn-based roguelite berbasis grid yang bisa dimainkan: 1 area + 1 boss, 5 class, ember dan tong, universal tree per karakter, simpan progres.

**Architecture:** Aturan game ada di `src/core` (TypeScript murni, tanpa Phaser, dites dengan Vitest). Isi game (class, gear, musuh, peta) ada di `src/data` sebagai data, bukan kode. Phaser 4 hanya menggambar dan menerima input di `src/scenes`, dengan kotak warna dulu, pixel art belakangan.

**Tech Stack:** TypeScript, Vite, Phaser 4, Vitest.

**Spec:** rancangan "Ladle & Lance: Rancangan Game" (https://claude.ai/artifact/X2CFmmZhJvvPogwdjGWQeG). Baca bagian "Aturan game" dan "Versi 1" sebelum mulai. Bagian "Alat untuk Claude Code" hanya berlaku bila memakai Claude Code. Salin isi spesifikasi ke `docs/spec.md` di Task 1, supaya agent tanpa akses tautan tetap bisa membacanya.

## Global Constraints

- Peta 7×7 sampai 11×11, boleh asimetris (ada petak kosong/lubang). Combat biasa 7×7 sampai 9×9, boss 11×11.
- Per karakter per giliran: 1 gerak dan 1 aksi. Seluruh party bergerak dulu (urutan bebas), lalu musuh.
- Niat musuh terlihat sebelum mereka bertindak. Perubahan peta (air pasang) diberi tanda 1 giliran sebelumnya.
- Party aktif maksimal 4. Anggota tidak dibatasi. Susunan hanya bisa diganti di camp dan saat pindah area.
- Run berakhir saat boss kalah atau seluruh party aktif tumbang. Yang tumbang kembali setelah run.
- Class: Ditemukan (syarat di run) → Dikuasai (menang 5 combat, lintas run) → Permanen (satu karakter boleh mulai run dengan class itu). Penguasaan pertama memberi karakter itu 1 poin universal.
- Class tree: 5-6 skill, satu percabangan, 1 ultimate, 1 poin per combat yang dimenangkan. Ganti class mereset class tree. Warisan: 1 slot, skill non-ultimate yang dipakai 5 kali.
- Universal tree milik tiap karakter, atribut: Tubuh, Tenaga, Kelincahan, Akal, Nyali, Bakat, plus 1 sifat. Poin akhir run: 1 per 3 combat dimenangkan. Tiap upgrade kecil dan punya batas tingkat.
- Gear: 3 slot (alat, pakaian, jimat), semua class boleh pakai apa saja, bonus kalau cocok, semua hilang setelah run.
- Semua angka adalah nilai awal untuk dites, simpan di satu berkas `src/data/balance.ts`.
- Aturan game tidak boleh mengimpor Phaser.
- Instruksi proyek untuk semua agent ada di `AGENTS.md` (di bawah 200 baris). `CLAUDE.md` hanya berisi `@AGENTS.md`, tanpa isi ganda.
- Hanya perintah dan alat yang lazim di semua agent: `npm` dan `git`. Skill memakai format Agent Skills di `.claude/skills/` hanya sebagai tambahan, tidak boleh jadi satu-satunya sumber aturan.

## Review Focus

- Peta asimetris: petak kosong tidak bisa dilewati, dan peta tanpa jalur ke musuh ditolak saat dimuat.
- Dorong/tarik ke luar peta, ke petak kosong, atau ke petak yang ditempati: unit tidak hilang dan tidak bertumpuk.
- Karakter tumbang di tengah combat: giliran lanjut, dan hitungan "menang 5 combat" tidak naik untuk yang tumbang.
- Party aktif kurang dari 4 (rekrut sedikit atau banyak yang tumbang): combat tetap jalan, dan susunan di atas 4 ditolak.
- Berkas simpanan kosong, rusak, atau dari versi lama: game mulai baru, tidak crash.

---

### Task 1: Perancah proyek

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.ts`, 
- Test: `src/core/smoke.test.ts`

**Interfaces:**
- Produces: perintah `npm run dev`, `npm test`, `npm run build`.

- [ ] **Step 1:** Buat proyek Vite + TypeScript dengan `phaser` (v4) dan `vitest`. Salin hanya skill Phaser yang dipakai (scenes, input, tweens) dari `node_modules/phaser/skills/` ke `.claude/skills/`.
- [ ] **Step 2:** Tulis tes `smoke.test.ts` yang `expect(1 + 1).toBe(2)`. Jalankan `npm test`, harapannya PASS.
- [ ] **Step 3:** Berkas setup agent (`AGENTS.md`, `CLAUDE.md`, `docs/`, `.gitignore`) sudah dibuat pada tahap setup: pastikan ada di root proyek dan jangan ditulis ulang. Atur Vitest memakai reporter `dot` supaya keluaran tes singkat.
- [ ] **Step 4:** `npm run build` harus sukses. Commit `chore: scaffold project`. Tiap commit berikutnya memakai satu task per commit, supaya agent berikutnya bisa melihat batas pekerjaan dari `git log`.

### Task 2: Grid dan peta asimetris

**Files:**
- Create: `src/core/grid.ts`, `src/data/maps.ts`
- Test: `src/core/grid.test.ts`

**Interfaces:**
- Produces: `type Pos = {x: number; y: number}`, `type Tile = {kind: 'floor' | 'void' | 'water' | 'slick' | 'dirty' | 'well'}`, `parseMap(ascii: string[]): Grid`, `Grid.inBounds(p: Pos): boolean`, `Grid.passable(p: Pos): boolean`, `Grid.reachable(from: Pos, moves: number, blocked: Pos[]): Pos[]`.

- [ ] **Step 1:** Tes: peta ascii `['#..', '...', '.#.']` dengan `#` = void; `passable({x:0,y:0})` false; `reachable({x:0,y:1}, 1, [])` tidak berisi petak void. Tes: `parseMap` melempar galat bila ukuran di luar 7-11 atau ada baris tak sama panjang.
- [ ] **Step 2:** Jalankan, harapannya FAIL. Implementasikan `parseMap` dan `Grid` dengan pencarian lebar (BFS) untuk `reachable`.
- [ ] **Step 3:** Tambah dua peta asimetris 7×7 dan 9×9 serta satu arena boss 11×11 di `maps.ts`. Tes memuat semuanya tanpa galat. Commit.

### Task 3: Mesin giliran combat

**Files:**
- Create: `src/core/combat.ts`, `src/core/types.ts`
- Test: `src/core/combat.test.ts`

**Interfaces:**
- Consumes: `Grid`, `Pos` dari Task 2.
- Produces: `type Unit = {id: string; side: 'party' | 'enemy'; pos: Pos; hp: number; maxHp: number; moved: boolean; acted: boolean}`, `type Intent = {unitId: string; action: string; target: Pos}`, `createCombat(grid: Grid, units: Unit[]): Combat`, `Combat.move(id, to: Pos): Result`, `Combat.act(id, action: string, target: Pos): Result`, `Combat.endPartyTurn(): Intent[]` (menjalankan musuh dan mengembalikan niat giliran berikutnya), `Combat.outcome(): 'ongoing' | 'won' | 'lost'`.

- [ ] **Step 1:** Tes: unit tidak bisa bergerak dua kali dalam satu giliran, tidak bisa bergerak ke petak void atau petak terisi, dan `outcome()` menjadi `'won'` saat semua musuh hp 0, `'lost'` saat semua party hp 0.
- [ ] **Step 2:** Tes: `endPartyTurn()` mengembalikan niat musuh untuk giliran berikutnya, dan niat itu persis yang dijalankan musuh (tidak berubah kecuali target pindah).
- [ ] **Step 3:** Tes: unit tumbang dikeluarkan dari urutan dan petaknya kosong. Jalankan, FAIL. Implementasikan dengan musuh sederhana (maju ke party terdekat lalu memukul). Commit.

### Task 4: Medan, dorong/tarik, benda, perubahan peta

**Files:**
- Create: `src/core/terrain.ts`, `src/core/objects.ts`
- Modify: `src/core/combat.ts`
- Test: `src/core/terrain.test.ts`

**Interfaces:**
- Consumes: `Combat`, `Grid`.
- Produces: `push(c: Combat, id: string, dir: Pos, dist: number): void`, `pull(c: Combat, id: string, toward: Pos, dist: number): void`, `type Prop = {id: string; kind: 'bucket' | 'barrel'; pos: Pos}`, `throwProp(c: Combat, propId: string, target: Pos): void`, `scheduleTide(c: Combat, tiles: Pos[], inTurns: number): void`.

- [ ] **Step 1:** Tes: dorong unit 2 petak ke dinding atau void berhenti di petak terakhir yang sah, dan tidak bertumpuk dengan unit lain. Tes: unit yang berdiri di `slick` terpeleset 1 petak ekstra saat didorong.
- [ ] **Step 2:** Tes: `throwProp` ember ke petak mengubahnya menjadi `water`; tong yang mengenai unit memberi damage `balance.barrelDamage`.
- [ ] **Step 3:** Tes: `scheduleTide(c, tiles, 2)` memunculkan penanda di `c.warnings` pada giliran ke-1 dan mengubah petak menjadi `water` pada giliran ke-2. Unit di petak itu tidak hilang, ia ditandai `wet`.
- [ ] **Step 4:** Jalankan, FAIL. Implementasikan. Commit.

### Task 5: Tampilan kotak warna yang bisa dimainkan

**Files:**
- Create: `src/scenes/CombatScene.ts`, `src/scenes/ui.ts`
- Modify: `src/main.ts`

**Interfaces:**
- Consumes: `createCombat`, `Combat.move/act/endPartyTurn`, peta dari Task 2.

- [ ] **Step 1:** Gambar grid dengan kotak warna per jenis petak, unit sebagai kotak berlabel, niat musuh sebagai panah, penanda air pasang sebagai garis putus-putus.
- [ ] **Step 2:** Klik unit → petak biru gerak sah → klik tujuan; tombol "Aksi" dan "Akhiri giliran". Tampilkan teks menang/kalah.
- [ ] **Step 3:** Jalankan `npm run dev`, mainkan satu combat dengan 2 karakter dan 1 musuh, pastikan semua alur jalan. Commit `feat: playable combat prototype`.
- [ ] **Step 4:** **Berhenti di sini dan minta pemilik proyek mencoba.** Lanjut hanya kalau memancing/mendorong musuh terasa seru.

### Task 6: Class, syarat membuka, class tree, warisan

**Files:**
- Create: `src/data/classes.ts`, `src/core/classes.ts`
- Test: `src/core/classes.test.ts`

**Interfaces:**
- Produces: `type ClassDef = {id: string; unlock: {event: string; count: number}; skills: SkillDef[]; weakness: string}`, `recordEvent(ch: Character, event: string): string[]` (mengembalikan id class yang baru ditemukan), `learnSkill(ch: Character, skillId: string): Result`, `changeClass(ch: Character, classId: string): void` (reset tree), `inheritSkill(ch: Character, skillId: string): Result`.

- [ ] **Step 1:** Isi lima class di `classes.ts` sesuai tabel "Versi 1" di spesifikasi: Civilian, Fisherman, Janitor, Butcher, Plumber, lengkap dengan syarat, skill awal, dan kelemahan.
- [ ] **Step 2:** Tes: tiga kali `recordEvent(ch, 'attack_beside_water')` menemukan `fisherman`; dua kali `use_well` menemukan `plumber`.
- [ ] **Step 3:** Tes: `changeClass` mengosongkan skill yang dipelajari; `inheritSkill` ditolak untuk ultimate, ditolak bila skill belum dipakai 5 kali, dan ditolak bila slot warisan sudah terisi.
- [ ] **Step 4:** Tes: satu poin per combat menang, dan `learnSkill` menolak skill di cabang lain bila syarat cabang belum terpenuhi. Implementasikan, hubungkan skill ke `Combat.act`. Commit.

### Task 7: Karakter, universal tree, gear

**Files:**
- Create: `src/core/character.ts`, `src/data/universal.ts`, `src/data/gear.ts`
- Test: `src/core/character.test.ts`

**Interfaces:**
- Produces: `type Character = {id: string; name: string; attrs: Record<Attr, number>; trait: string; classId: string; universal: Record<string, number>; gear: Partial<Record<'tool' | 'clothes' | 'charm', string>>}`, `spendUniversalPoint(ch: Character, nodeId: string): Result`, `equip(ch: Character, gearId: string): Result`, `effectiveStats(ch: Character): Stats`.

- [ ] **Step 1:** Tes: setiap upgrade menambah nilai kecil dan ditolak di batas tingkatnya; dua karakter dengan atribut awal berbeda menghasilkan `effectiveStats` berbeda setelah upgrade yang sama.
- [ ] **Step 2:** Tes: `equip` menolak slot ganda dan memberi bonus tambahan bila gear cocok dengan class. Isi sekitar 10 gear di `gear.ts`, termasuk wajan yang memantulkan proyektil.
- [ ] **Step 3:** Implementasikan dan hubungkan `effectiveStats` ke `Combat`. Commit.

### Task 8: Struktur run, camp, rekrut, boss

**Files:**
- Create: `src/core/run.ts`, `src/scenes/MapScene.ts`, `src/scenes/CampScene.ts`
- Test: `src/core/run.test.ts`

**Interfaces:**
- Consumes: `Character`, `createCombat`, peta.
- Produces: `startRun(roster: Character[], permanentClassId?: string): Run`, `Run.nodes: RunNode[]`, `Run.setActiveParty(ids: string[]): Result` (maksimal 4, hanya di camp), `Run.finishCombat(outcome): void`, `Run.status(): 'ongoing' | 'won' | 'lost'`.

- [ ] **Step 1:** Tes: `setActiveParty` menolak 5 id, menolak id yang tumbang, dan menolak bila dipanggil di luar camp; party kurang dari 4 diterima.
- [ ] **Step 2:** Tes: run kalah hanya bila seluruh party aktif tumbang; yang tumbang kembali di `startRun` berikutnya; tiap karakter mulai sebagai Civilian kecuali satu class permanen.
- [ ] **Step 3:** Implementasikan alur: beberapa combat, event rekrut, camp, lalu boss 11×11. Tambah tampilan peta run dan camp berupa kotak dan tombol. Commit.

### Task 9: Penguasaan class dan simpan progres

**Files:**
- Create: `src/core/meta.ts`, `src/core/save.ts`
- Test: `src/core/meta.test.ts`, `src/core/save.test.ts`

**Interfaces:**
- Produces: `recordCombatWin(meta: Meta, ch: Character): string[]` (id class yang baru dikuasai), `endRun(meta: Meta, run: Run): Meta` (poin universal 1 per 3 combat menang), `serialize(meta: Meta): string`, `load(raw: string | null): Meta`.

- [ ] **Step 1:** Tes: lima kemenangan dengan class yang sama menguasainya sekali, memberi 1 poin universal ke karakter itu saja; yang tumbang di combat itu tidak dihitung.
- [ ] **Step 2:** Tes: `load(null)`, `load('')`, `load('{rusak')`, dan simpanan berversi lama mengembalikan `Meta` baru tanpa galat. Implementasikan dengan `localStorage` dan nomor versi.
- [ ] **Step 3:** Pasang di akhir run dan di layar awal. Commit.

### Task 10: Putaran main dan penyeimbangan

**Files:**
- Modify: `src/data/balance.ts`
- Create: `src/core/sim.test.ts`

- [ ] **Step 1:** Tulis simulasi `playRun(seed: number, policy)` yang memakai musuh dan boss nyata dengan kebijakan acak. Tes: dari 200 seed, tidak ada yang crash, dan tidak ada run yang berakhir dengan unit bertumpuk atau di luar peta.
- [ ] **Step 2:** Mainkan satu run penuh di browser. Catat: panjang run (target 15-20 menit), class mana yang terasa lemah atau terlalu kuat, dan apakah mencari Fisherman via air terasa seru. Sesuaikan hanya `balance.ts`.
- [ ] **Step 3:** `npm test` dan `npm run build` lolos. Perbarui `docs/repo_map.md`. Commit `feat: odd jobs v1`.

---

## Self-Review

- **Cakupan spesifikasi:** peta asimetris (T2), giliran dan niat musuh (T3), medan, dorong/tarik, benda, air pasang (T4), class dan warisan (T6), universal tree per karakter dan gear (T7), party aktif dan camp (T8), penguasaan dan simpan (T9). Ikatan, pekerjaan sampingan, musuh ber-class, bekas luka, dan julukan sengaja ditunda sesuai spesifikasi.
- **Konsistensi:** `Combat`, `Character`, `Run`, `Meta` dipakai dengan nama yang sama di semua task.
- **Proporsi:** tiap task hanya memuat tanda tangan fungsi dan tes, tanpa isi fungsi.
- **Cabang berhenti:** Task 5 langkah 4 sengaja menunggu penilaian pemilik sebelum lanjut.
