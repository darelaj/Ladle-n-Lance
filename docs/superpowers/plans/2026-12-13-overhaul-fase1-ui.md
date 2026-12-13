# Overhaul Fase 1 (UI) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pemain tahu apa yang akan terjadi sebelum menekan tombol, dan tiap layar menjawab satu pertanyaan.

**Architecture:** Aturan combat tidak berubah. Apa yang perlu diketahui UI (akan kena apa, jangkauan musuh, alasan aksi tidak bisa dipakai) dihitung di `src/core` dan diuji di sana; `src/scenes` hanya menggambar.

**Tech Stack:** TypeScript, Phaser 4, HTML/CSS di atas kanvas, Vitest.

**Spec:** [riset dan rencana overhaul](../specs/2026-12-13-riset-dan-rencana-overhaul.md), bagian Fase 1.

## Global Constraints

- `src/core` tanpa Phaser. Angka keseimbangan di `src/data/balance.ts`.
- Teks di dalam game berbahasa Inggris. Teks minimal 14 px pada layar yang disentuh task.
- Aturan combat tidak berubah. `sim.test` tidak boleh berubah hasilnya.
- Save tetap bisa dimuat; `SAVE_VERSION` tidak dinaikkan.
- Satu commit per task, `feat:` atau `chore:`, tanpa baris Co-Authored-By. Tes sempit, lalu `npm run build`.
- Setelah mencoba di browser, kembalikan save pemilik (salin `localStorage` dulu, pulihkan, cocokkan).

## Review Focus

- Atlas suasana sudah ter-cache (pertarungan kedua di area yang sama): layar memuat tetap harus hilang. (1.1, cek di browser)
- Unit tumbang di petak yang kemudian ditempati unit lain: pratinjau tidak boleh melempar galat. (1.2)
- Niat ke petak yang penghuninya berganti: tanda mengikuti penghuni petak sekarang. (1.2)
- Musuh terjatuh atau Dazed: tidak ditandai akan kena. (1.2)
- Tembakan pelempar meledakkan tong: damage ke party ikut terhitung. (1.2)

---

### Task 1.1: Memuat hanya yang dipakai

**Files:** Modify `src/scenes/tiles.ts`, `src/scenes/CombatScene.ts`, `src/scenes/style.css`. Test `src/scenes/tiles.test.ts`.

**Interfaces:** Produces `loadTiles(scene: Phaser.Scene, theme: string): void`.

- [ ] Tes: `loads only the atlas of the theme being fought in` — `load.spritesheet` dipanggil hanya dengan `tiles:docks`, `load.image` memuat `prop:barrel` dan `prop:bucket`. Jalankan, harus gagal.
- [ ] `loadTiles` menyaring atlas menurut `theme`; `preload` mengirim `session.run.theme`.
- [ ] `preload` memasang jendela `Loading` dengan meter dari `load.on('progress')`; `create` selalu melepasnya (bila semua sudah ter-cache, `complete` tidak dipanggil).
- [ ] Teks "Drop on a blue tile." menjadi "Drop on a purple tile." (petak gerak memang ungu, karena air sudah biru).
- [ ] `npx vitest run src/scenes/tiles.test.ts`, `npm run build`, cek di browser bahwa hanya satu atlas terunduh. Commit.

### Task 1.2: Ancaman yang jujur

**Files:** Modify `src/core/combat.ts`, `src/scenes/CombatScene.ts`, `src/scenes/ui.ts`. Test `src/core/combat.test.ts`.

**Interfaces:** Produces
- `type Threat = { unitId: string; victimId: string; pos: Pos; amount: number }` — `unitId` musuh, `victimId` anggota party.
- `Combat.threats(): Threat[]` — apa yang akan kena bila giliran party diakhiri sekarang; papan tidak berubah.
- `Combat.reachOf(enemyId: string): Pos[]` — petak yang bisa dipukul musuh itu setelah bergerak; kosong bila terjatuh atau Dazed.

- [ ] Tes `forecast of the enemy turn`: niat yang sampai dilaporkan tanpa mengubah papan; pindah dari petak sasaran menghapusnya; kawan yang masuk ke petak itu yang dilaporkan; musuh terjatuh atau Dazed tidak ada; tong yang diledakkan pelempar terhitung; unit tumbang yang petaknya ditempati tidak membuat `threats()` atau `previewAct` melempar galat; `reachOf` jarak dekat dan jarak jauh (berhenti di dinding). Jalankan, harus gagal.
- [ ] Implementasi: `threats()` menjalankan `endPartyTurn()` pada salinan yang membawa `plan`, `tides`, dan `turn`. Salinan tidak boleh lewat pemeriksaan konstruktor (unit tumbang boleh bertumpuk) dan tidak boleh menyusun niat baru. `previewAct` memakai salinan yang sama.
- [ ] Tampilan: serangan yang akan kena = panah penuh, petak merah, label `-N` (`KO` bila mematikan); yang tidak sampai = panah tipis samar. Menyorot musuh saat tidak membidik = jangkauannya. Jendela info menyebut siapa yang akan kena dan berapa.
- [ ] `npx vitest run src/core/combat.test.ts src/core/sim.test.ts`, `npm run build`, cek di browser. Commit.

### Task 1.3: Forecast dua sisi

**Files:** Modify `src/scenes/CombatScene.ts`, `src/scenes/style.css`.

**Interfaces:** Consumes `Combat.previewAct(unitId, action, target): ActPreview | null`.

- [ ] Panel `forecast` di bawah tengah saat menyorot sasaran yang sah: nama aksi, tiap unit yang terkena dengan HP sebelum → sesudah, lalu catatan (Slam, jatuh, status). Kawan yang ikut terkena diberi warna bahaya. Ruang HP penyerang di kiri baru diisi di Fase 2.
- [ ] Baris pratinjau dipindah dari jendela info ke panel ini, supaya tidak dobel.
- [ ] `npm run build`, cek Attack, Push, dan lempar tong di browser. Commit.

### Task 1.4: Batal gerak

**Files:** Modify `src/core/combat.ts`, `src/scenes/CombatScene.ts`. Test `src/core/combat.test.ts`.

**Interfaces:** Produces `Combat.canUndo(id: string): boolean`, `Combat.undoMove(id: string): Result`.

- [ ] Tes: gerak lalu batal mengembalikan posisi, `moved`, dan `acted` (cedera kaki); ditolak setelah ada aksi apa pun oleh siapa pun sesudah gerak itu; ditolak bila petak asal sudah ditempati.
- [ ] Tombol `Undo [U]` di bilah aksi, hanya saat berlaku.
- [ ] `npx vitest run src/core/combat.test.ts`, `npm run build`. Commit.

### Task 1.5: HUD combat

**Files:** Modify `src/core/combat.ts`, `src/scenes/CombatScene.ts`, `src/scenes/style.css`. Test `src/core/combat.test.ts`.

**Interfaces:** Produces `Combat.whyNot(id: string, action: string): string | null` — `null` bila ada minimal satu sasaran; selain itu alasan singkat dalam bahasa Inggris.

- [ ] Bilah aksi tetap di bawah tengah: semua aksi unit terpilih, yang tidak bisa dipakai redup dengan alasannya. Menu melayang di samping karakter dihapus.
- [ ] Jendela info petak selalu di kanan; jendela unit di kiri bawah.
- [ ] Tombol `Speed 1x/2x` mengubah `tweens.timeScale` dan `time.timeScale`, tersimpan di `localStorage` terpisah dari save.
- [ ] `npm run build`, cek di 1440x810 dan jendela sempit. Commit.

### Task 1.6: Camp empat tab

**Files:** Modify `src/scenes/CampScene.ts`, `src/scenes/style.css`. Create `src/scenes/classMap.ts`.

**Interfaces:** Consumes `CLASSES`, `FORMS`, `unlockProgress`, `formChain`, `nextForms`. Produces `classMap(ch: Character, onPick: (classId: string) => void): HTMLElement`.

- [ ] Tab `Party`, `Gear`, `Class`, `Skills`; kepala camp (deretan kru, Continue) tetap terlihat.
- [ ] Tab `Class`: tiap class satu kartu dengan jalur evolusinya seperti pohon promosi Fire Emblem, syarat yang sudah dan belum terpenuhi, dan class terkunci dengan progresnya. Ini menarik bagian 3.4 ke depan, memakai data yang sudah ada.
- [ ] Tiap tab muat di 1440x810 tanpa gulir halaman. `npm run build`, cek di browser. Commit.

### Task 1.7: Judul dan peta

**Files:** Modify `src/scenes/TitleScene.ts`, `src/scenes/MapScene.ts`, `src/scenes/style.css`.

- [ ] Layar judul: Continue, New run, kru. `Loadout` dan `Growth` (pohon universal) menjadi layar sendiri dengan tombol kembali.
- [ ] Peta rute: kartu untuk tiap pilihan jalan berisi musuh dan hadiah, tanpa perlu menyorot.
- [ ] `npm run build`, cek di browser. Commit.
