# Pohon Skill per Karakter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Setiap karakter mendapat pohon universal sendiri (1 skill pribadi, 3 cabang, 1 node kelemahan, 1 node tersembunyi) yang tidak pernah sama persis dengan karakter lain di save itu.

**Architecture:** Pohon disimpan sebagai id di `Character.tree`, dan sidik jari yang pernah dipakai di `Meta.treePrints`. Node cabang/kelemahan/tersembunyi adalah `UniversalNode` biasa di `UNIVERSAL`, sehingga aturan yang ada (`universalState`, keystone, mods, respec) tetap dipakai; yang berubah hanya `universalTree(ch)`. Skill pribadi adalah pasangan `when + what` yang dijalankan oleh satu dispatcher di combat.

**Tech Stack:** TypeScript, Vite, Phaser 4, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-18-pohon-skill-per-karakter-design.md`

## Global Constraints

- `src/core` tanpa impor Phaser; isi di `src/data`; angka di `src/data/balance.ts`.
- Teks di game berbahasa Inggris; nama kode dan komentar Inggris.
- **Jangan naikkan `SAVE_VERSION`** (`validMeta` menuntut sama persis, jadi save pemilik akan terhapus). Field baru opsional.
- Hanya satu keystone per karakter. Respec 10 Renown. Caps di `balance.universal.caps`. Pendapatan poin tidak berubah.
- Nama publik `universalTree`, `universalState`, `universalLevel`, `spendUniversalPoint` tidak berubah.
- Syarat node tersembunyi hanya memakai event yang sudah di-`emit` atau `mastered` (contoh "falls into water" di spec tidak punya event).
- Tiap task: tes dulu, jalankan hanya tes terkait, `npm run build` sukses, centang di `docs/PROGRESS.md`, perbarui `docs/repo_map.md` bila ada berkas baru, satu commit **tanpa baris co-author / atribusi**.
- Tes browser: matikan suara dulu, pakai `http://fresh.localhost:5173`, jangan sentuh save di `localhost`.
- Berkas tak ter-track atau sudah termodifikasi milik orang lain jangan ikut ter-commit: selalu `git add` per path.

## Review Focus

1. Save lama dimuat dua kali atau lebih: poin di-refund tepat sekali, pohon tidak berganti. (Task 5)
2. Melihat calon rekrut berulang kali atau menolaknya: pohonnya sama tiap dilihat, dan tidak memakan sidik jari. (Task 5)
3. Skill pribadi terpicu oleh akibat skill pribadi lain (dorong → tumbang → takedown): tidak boleh berantai tanpa batas. (Task 4)
4. Karakter tumbang atau mati pada saat pemicunya terjadi: tidak ada efek dari unit dengan HP 0. (Task 4)
5. Id cabang/skill di save yang tidak dikenal versi ini: save tetap termuat, bagian itu diacak ulang. (Task 5)

## Urutan

```
Task 1 mockup ──(pemilik setuju)──────────────┐
Task 2 daftar isi ─(pemilik setuju)─ Task 3 ── Task 4 ── Task 5 ── Task 6 ── Task 7 ── Task 8
```

Task 1 dan 2 boleh paralel.

---

### Task 1: Mockup layar pohon (gerbang pemilik)

**Files:**
- Create: `docs/concept/ui/tree-per-character.html`

**Interfaces:**
- Produces: bentuk visual yang disetujui pemilik; Task 5 menyalin tata letak ini.

- [ ] **Step 1:** Buat satu halaman HTML mandiri, 1440x810, memakai `docs/concept/ui/ui.css`, dengan **dua atau tiga bentuk berbeda** yang bisa ditukar lewat tab. Jangan memakai heksagon (sudah ditolak). Data contoh: Buster dari spec.
- [ ] **Step 2:** Setiap bentuk menampilkan: skill pribadi paling menonjol, 3 cabang x 3 node dengan keystone di ujung, node kelemahan, node tersembunyi terkunci dengan syaratnya, sisa poin, ganti karakter, klik untuk ambil, keystone lain tertutup setelah satu diambil.
- [ ] **Step 3:** Periksa di Browser pane: tidak ada scroll, teks terbaca, tidak ada error konsol.
- [ ] **Step 4:** Tunjukkan ke pemilik dan **berhenti** sampai ia memilih satu bentuk. Catat pilihannya di `docs/PROGRESS.md`, commit mockup `chore: mockup layar pohon skill per karakter`.

### Task 2: Daftar isi (gerbang pemilik)

**Files:**
- Create: `docs/superpowers/specs/2026-12-18-pohon-skill-isi.md`

**Interfaces:**
- Produces: nama dan efek 15 cabang, 20 `KAPAN`, 20 `APA`; Task 3, 6, 7 mengambil isi dari sini.

- [ ] **Step 1:** Tulis 15 cabang: nama, atribut utama, trait yang menaikkan bobotnya, 3 node dengan efek satu kalimat, node ketiga keystone dengan harga. Efek `early: 'heavy'`, `early: 'reach'`, `slots: 1`, `partySlam`, `classExp` masing-masing harus hidup di minimal satu cabang (sekarang hanya ada di node yang akan dihapus).
- [ ] **Step 2:** Tulis 20 `KAPAN` dan 20 `APA`, satu baris masing-masing. Enam pertama di tiap daftar harus persis yang dipakai mesin di Task 4 (lihat Interfaces Task 4).
- [ ] **Step 3:** Tulis 7 node kelemahan, satu per trait di `src/data/traits.ts`.
- [ ] **Step 4:** Tandai 6 cabang yang masuk Task 3. Minta persetujuan pemilik dan **berhenti**. Setelah disetujui, commit `chore: daftar isi pohon skill`.

### Task 3: Data, pembuat pohon, sidik jari

Belum disambungkan ke game; perilaku game tidak berubah.

**Files:**
- Create: `src/data/trees.ts`, `src/core/treegen.ts`, `src/core/treegen.test.ts`
- Modify: `src/core/character.ts` (field `tree?`), `src/data/universal.ts` (node baru masuk `UNIVERSAL`)

**Interfaces:**
- Produces:
```ts
// core/treegen.ts
export type TreeIds = { personal: string; branches: [string, string, string]; hidden: string };
export function fingerprint(t: TreeIds): string;            // personal|b1,b2,b3 (sorted)|hidden
export function rollTree(ch: Character, seed: number, seen: ReadonlySet<string>, crew: Character[]): TreeIds; // pure
// core/character.ts
tree?: TreeIds;
// data/trees.ts
export type Branch = { id: string; name: string; attr: Attr; traits: string[]; nodes: [string, string, string] }; // ids in UNIVERSAL
export const BRANCHES: Record<string, Branch>;              // 6 marked branches
export const PERSONALS: Record<string, { id: string; name: string; text: string; when: When; what: What }>; // 30
export const HIDDEN: string[];                              // 6 node ids, each with reveal + clue
export const FLAWS: Record<string, string>;                 // trait -> node id
```
- `When`/`What` didefinisikan di `src/core/types.ts` dengan nilai dari Interfaces Task 4.
- Node cabang: id `<branch>_1..3`, `_2.requires = [_1]`, `_3.requires = [_2]`, `_3.keystone = true`, `maxLevel: 1`.

- [ ] **Step 1: Tulis tes yang gagal** di `src/core/treegen.test.ts`
```ts
const mk = (i: number) => newCharacter(`c${i}`, 'C', { trait: 'brave' });

test('same input, same tree', () => {
  expect(rollTree(mk(1), 7, new Set(), [])).toEqual(rollTree(mk(1), 7, new Set(), []));
});
test('never repeats a fingerprint', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 2000; i++) seen.add(fingerprint(rollTree(mk(i), 1, seen, []))); // stage pool: 30 * 20 * 6 = 3600
  expect(seen.size).toBe(2000);
});
test('finishes when one combination is left', () => {
  const all = allFingerprints(); // local helper over PERSONALS x C(BRANCHES,3) x HIDDEN
  const last = all.pop()!;
  expect(fingerprint(rollTree(mk(1), 1, new Set(all), []))).toBe(last);
});
test('crew members do not share when or what', () => {
  // for 3 characters rolled one after another with the previous ones as crew:
  expect(new Set(skills.map((s) => s.when)).size).toBe(3);
  expect(new Set(skills.map((s) => s.what)).size).toBe(3);
});
test('branches follow attribute and trait', () => {
  // 500 rolls with attrs.tenaga = 8 vs 500 with attrs.akal = 8:
  expect(countStrongBranch(strong)).toBeGreaterThan(countStrongBranch(witty) * 1.5);
});
test('every branch is a chain ending in a keystone', () => {
  for (const b of Object.values(BRANCHES)) {
    expect(UNIVERSAL[b.nodes[1]].requires).toEqual([b.nodes[0]]);
    expect(UNIVERSAL[b.nodes[2]]).toMatchObject({ requires: [b.nodes[1]], keystone: true });
  }
});
```
- [ ] **Step 2:** `npx vitest run src/core/treegen.test.ts` → FAIL (modul belum ada).
- [ ] **Step 3:** Implementasikan data (dari daftar Task 2) dan `rollTree`. Urutan: coba 200 acakan berbobot dengan aturan kru; lalu 200 tanpa aturan kru; lalu pencarian berurutan atas seluruh ruang. Bobot di `balance.universal.tree`. Pakai `makeRng` yang sudah ada.
- [ ] **Step 4:** `npx vitest run src/core/treegen.test.ts src/core/universal.test.ts` → PASS. `universalTree` belum boleh menampilkan node baru: filter di `universalTree` mengecualikan id milik `BRANCHES`, `HIDDEN`, `FLAWS`.
- [ ] **Step 5:** Commit `feat: pembuat pohon skill per karakter`.

### Task 4: Mesin skill pribadi

**Files:**
- Create: `src/core/personal.ts`, `src/core/personal.test.ts`
- Modify: `src/core/types.ts`, `src/core/combat.ts`, `src/core/character.ts` (`toUnit`)

**Interfaces:**
- Consumes: `Character.tree`, `PERSONALS` (Task 3).
- Produces:
```ts
export type When = 'below_half' | 'takedown' | 'ally_downed' | 'first_hit' | 'end_in_water' | 'end_alone';
export type What = 'shove_around' | 'mend' | 'again' | 'daze_around' | 'brace' | 'quick';
// Unit
personal?: { name: string; when: When; what: What };
fired?: 'turn' | 'fight';
// core/personal.ts
export function firePersonal(c: Combat, u: Unit, when: When): void;
```

Pemicu dan titik kait:

| `When` | Kapan | Titik di `combat.ts` | Batas |
| --- | --- | --- | --- |
| `below_half` | HP turun ke <= setengah dan masih > 0 | `damage()` | sekali per pertarungan |
| `first_hit` | pertama kali kena damage dan masih > 0 | `damage()` | sekali per pertarungan |
| `takedown` | unit ini menumbangkan musuh | `act()`, di cabang `kills > 0` | sekali per giliran |
| `ally_downed` | kawan lain jadi `downed` | `damage()` | sekali per giliran |
| `end_in_water` | akhir giliran party, di/bersebelahan air | `endPartyTurn()` sebelum musuh jalan | sekali per giliran |
| `end_alone` | akhir giliran party, tanpa kawan bersebelahan | sama | sekali per giliran |

Efek: `shove_around` dorong tiap musuh bersebelahan 1 petak menjauh; `mend` +3 HP (angka di `balance.personal`); `again` `acted = false`; `daze_around` musuh bersebelahan kena `dazed`; `brace` damage masuk -2 sampai giliran party berikutnya; `quick` `moved = false`. `again` meniru pola `rule: 'encore'` + `again` yang sudah ada. Tiap pemicu menampilkan `show({ type: 'note', text: name })`.

- [ ] **Step 1: Tulis tes yang gagal** di `src/core/personal.test.ts`, satu per baris tabel dan satu per efek, plus:
```ts
test('a personal effect cannot set off another personal skill', () => {
  // A: takedown -> shove_around; the shove fells an enemy next to B, who has takedown -> mend
  expect(b.hp).toBe(hpBefore);
});
test('nothing fires from a unit at 0 HP', () => {
  c.damage(u, u.hp); // personal: below_half -> mend
  expect(u.hp).toBe(0);
});
test('takedown fires once per turn and again next turn', () => { /* two kills, one note; endPartyTurn; third kill, second note */ });
test('toUnit carries the personal skill', () => {
  expect(toUnit(ch, at).personal).toEqual({ name: p.name, when: p.when, what: p.what });
  expect(toUnit(newCharacter('x', 'X'), at).personal).toBeUndefined();
});
```
- [ ] **Step 2:** `npx vitest run src/core/personal.test.ts` → FAIL.
- [ ] **Step 3:** Implementasikan. Cegah rantai dengan satu flag re-entrancy di `firePersonal`. `brace` berlaku di `damage()`.
- [ ] **Step 4:** `npx vitest run src/core/personal.test.ts src/core/combat.test.ts` → PASS.
- [ ] **Step 5:** Commit `feat: mesin skill pribadi di pertarungan`.

### Task 5: Nyalakan di game: migrasi, rekrut, layar

**Prasyarat:** bentuk layar Task 1 sudah dipilih pemilik.

**Files:**
- Modify: `src/core/universal.ts`, `src/core/meta.ts`, `src/core/save.ts`, `src/core/run.ts`, `src/data/recruits.ts`, `src/scenes/session.ts`, `src/scenes/tree.ts`, `src/scenes/treeLayout.ts`, `src/scenes/TitleScene.ts`, `src/scenes/MapScene.ts` (kartu rekrut), `src/style.css`
- Test: `src/core/universal.test.ts`, `src/core/save.test.ts`, `src/core/meta.test.ts`, `src/core/run.test.ts`, tes `treeLayout`

**Interfaces:**
- Consumes: `rollTree`, `fingerprint`, `TreeIds` (Task 3).
- Produces:
```ts
// Meta
treePrints?: string[];
// core/treegen.ts
/** Gives a tree to whoever lacks a valid one, refunds their spent points, registers the fingerprints. Idempotent. Seeded from the character id. */
export function ensureTrees(roster: Character[], prints: string[]): void;
// Run
prints: string[];   // session assigns meta.treePrints right after startRun / readRunSave
```

Aturan penyambungan:
- `ensureTrees` dipanggil di `newMeta`, di akhir `bury`, dan di `load()` sesudah `validMeta` (pola `renameOld`/`evolveOld`).
- `peekRecruit` hanya memanggil `rollTree` dengan `new Set(this.prints)` dan **tidak mendaftarkan**; `resolveRecruit(true)` mendaftarkan.
- `universalTree(ch)` = node tiga cabangnya + `FLAWS[ch.trait]` + `ch.tree.hidden`; `[]` bila `tree` kosong.
- `universalLevel` hanya menghitung node yang ada di `universalTree(ch)`.
- `bestAttr`, filter `signature`, dan `radialTree` lama dihapus bila tak terpakai.

- [ ] **Step 1: Tulis tes yang gagal**
```ts
// save.test.ts
test('an old save gets trees and its spent points back, once', () => {
  const raw = serialize(metaWith({ universal: { body: 3, force: 1 }, universalPoints: 2 }));
  const once = load(raw);
  expect(once.roster[0]).toMatchObject({ universal: {}, universalPoints: 6 });
  expect(once.treePrints).toContain(fingerprint(once.roster[0].tree!));
  expect(load(serialize(once))).toEqual(once);
  expect(load(raw).roster[0].tree).toEqual(once.roster[0].tree);
});
test('an unknown branch id rerolls the tree and keeps the save', () => {
  expect(load(rawWithBranch('gone')).roster[0].name).toBe('Kept');
  expect(load(rawWithBranch('gone')).roster[0].tree!.branches).not.toContain('gone');
});
// run.test.ts
test('a recruit looks the same every time and only joining uses up the tree', () => {
  const a = run.peekRecruit()!;
  expect(run.peekRecruit()!.tree).toEqual(a.tree);
  expect(run.prints).not.toContain(fingerprint(a.tree!));
  run.resolveRecruit(true);
  expect(run.prints).toContain(fingerprint(a.tree!));
});
// meta.test.ts
test('whoever replaces the fallen does not get the dead one’s tree', () => {
  expect(replacementPrints).not.toContain(deadPrint);
  expect(meta.treePrints).toContain(deadPrint);
});
// universal.test.ts
test('one keystone across all three branches', () => {
  take(ch, ...b1.nodes);
  take(ch, b2.nodes[0], b2.nodes[1]);
  expect(universalState(ch, b2.nodes[2])).toBe('closed');
});
```
- [ ] **Step 2:** `npx vitest run src/core/save.test.ts src/core/run.test.ts src/core/meta.test.ts src/core/universal.test.ts` → tes baru FAIL.
- [ ] **Step 3:** Implementasikan bagian core. Tulis ulang tes lama yang bergantung pada node lama agar memakai node cabang dengan mekanik yang sama: `universal.test.ts` (signature/`bestAttr`), `character.test.ts` (membelanjakan `'body'`), `growth.test.ts` (`force: 2`, dan baris 93 `maxLevel` jari-jari), `mastery.test.ts` (`strong_back` → `early`).
- [ ] **Step 4:** Jalankan lagi tes Step 2 ditambah `character.test.ts growth.test.ts mastery.test.ts forms.test.ts` → PASS.
- [ ] **Step 5:** Layar: ganti `universalTreeView` di `src/scenes/tree.ts` dengan bentuk yang dipilih di Task 1. Kartu rekrut di `MapScene` menampilkan skill pribadi (nama + teks) dan tiga nama cabang.
- [ ] **Step 6:** Periksa di `fresh.localhost:5173`: buka pohon 3 karakter, ambil node, respec, lihat calon rekrut, jalankan satu pertarungan sampai satu skill pribadi terpicu. Screenshot pohon dan kartu rekrut.
- [ ] **Step 7:** `npm run build`, commit `feat: pohon skill per karakter di game`.

### Task 6: 15 cabang dan 30 node tersembunyi

**Files:**
- Modify: `src/data/trees.ts`, `src/data/universal.ts`
- Test: `src/core/treegen.test.ts`

**Interfaces:**
- Consumes: daftar Task 2; bentuk data Task 3.
- Produces: `BRANCHES` berisi 15, `HIDDEN` berisi 30.

- [ ] **Step 1:** Tambah tes: `expect(Object.keys(BRANCHES)).toHaveLength(15)`, `expect(HIDDEN).toHaveLength(30)`, tiap `HIDDEN` punya `reveal` dan `clue`, tiap event di `reveal` muncul di daftar event yang di-`emit` combat. Jalankan → FAIL.
- [ ] **Step 2:** Isi data. Hapus node universal lama yang tidak dirujuk cabang, kelemahan, atau tersembunyi, beserta tes yang hanya menguji node itu.
- [ ] **Step 3:** `npx vitest run src/core/treegen.test.ts src/core/universal.test.ts src/core/save.test.ts` → PASS. `npm run build`.
- [ ] **Step 4:** Commit `feat: 15 cabang dan 30 node tersembunyi`.

### Task 7: 20 x 20 skill pribadi, dikurasi menjadi ~120

Boleh dipecah menjadi beberapa sesi (per 5 `KAPAN` baru).

**Files:**
- Modify: `src/core/types.ts`, `src/core/personal.ts`, `src/core/combat.ts`, `src/data/trees.ts`
- Test: `src/core/personal.test.ts`, `src/core/treegen.test.ts`

**Interfaces:**
- Consumes: `firePersonal`, aturan batas dan anti-rantai (Task 4); 14 `KAPAN` + 14 `APA` sisanya dari daftar Task 2.
- Produces: `PERSONALS` berisi 110-130 entri.

- [ ] **Step 1:** Untuk tiap `KAPAN` dan `APA` baru: tes yang gagal, implementasi, tes lolos.
- [ ] **Step 2:** Kurasi ~120 pasangan bernama di `PERSONALS`. Tes: nama unik, pasangan `when+what` unik, tiap `when` dan tiap `what` terpakai minimal 3 kali.
- [ ] **Step 3:** Tambah tes spec:
```ts
test('10,000 characters, 10,000 different trees', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 10_000; i++) seen.add(fingerprint(rollTree(mk(i), 1, seen, [])));
  expect(seen.size).toBe(10_000);
});
```
- [ ] **Step 4:** `npx vitest run src/core/personal.test.ts src/core/treegen.test.ts` → PASS. `npm run build`.
- [ ] **Step 5:** Kirim daftar nama + teks ke pemilik untuk ditinjau, terapkan coretannya, commit `feat: 120 skill pribadi`.

### Task 8: Bot membelanjakan poin, ukur keseimbangan

**Files:**
- Modify: `src/core/sim.test.ts`, `src/data/balance.ts` (hanya bila target meleset)

**Interfaces:**
- Consumes: `universalTree`, `universalState`, `spendUniversalPoint`, `BRANCHES`.
- Produces: `spendLikeBot(ch: Character, rng: () => number): void` di `sim.test.ts`: acak urutan tiga cabang karakter itu, habiskan cabang pertama dari pangkal ke ujung, lalu berikutnya, lalu kelemahan dan tersembunyi.

- [ ] **Step 1:** Tes yang gagal: karakter dengan 4 poin setelah `spendLikeBot` punya 3 node satu cabang + 1 node cabang lain, `universalPoints` 0.
- [ ] **Step 2:** Implementasikan dan panggil di `playRun` tiap kali karakter punya poin.
- [ ] **Step 3:** Ukur rasio menang bot greedy atas 100 seed, sebelum dan sesudah. Target 50-65%. Meleset: ubah hanya angka di `balance.personal` dan angka node, ukur ulang.
- [ ] **Step 4:** `npx vitest run src/core/sim.test.ts` → PASS. Catat kedua angka di `docs/PROGRESS.md`. Commit `chore: bot memakai pohon skill, ukur keseimbangan`.
