# v2 Fase 1-2: Tinggi Petak dan Tampilan Isometrik Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tinggi petak menjadi aturan main, dan combat digambar isometrik dengan seni sementara.

**Architecture:** Tinggi disimpan di `Tile` pada `src/core`; semua aturan tinggi dihitung di sana. Tampilan memakai proyeksi manual: matematika layar di `src/scenes/iso.ts` (tanpa Phaser, dites), gambar di `CombatScene`.

**Tech Stack:** TypeScript, Vite, Phaser 4, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-10-v2-isometric-polish-design.md`

## Global Constraints

- `src/core` tidak mengimpor Phaser; isi peta di `src/data`; semua angka aturan di `src/data/balance.ts`.
- Teks dalam game Inggris; nama kode dan komentar Inggris; dokumen Indonesia.
- Tes dulu. Jalankan hanya berkas tes yang relevan; `npm run build` bila scene atau tipe berubah.
- Satu commit per task, hanya atas identitas git pemilik, **tanpa** baris Co-Authored-By atau atribusi lain.
- Phaser 4: cek nama API lewat skill Phaser, jangan dari ingatan Phaser 3.
- Petak 64x32 pixel, 14 pixel per tingkat tinggi; skala bilangan bulat, tanpa penghalusan.
- Peta tanpa data tinggi = tinggi 0; format simpanan tidak berubah.

## Review Focus

- Musuh terhalang tebing harus memutar, tidak diam menempel di bawahnya (tes di Task 4).
- Klik pada sisi balok tinggi memilih balok itu, bukan petak tersembunyi di belakangnya (Task 6).
- Unit yang tumbang karena jatuh di tengah dorongan: berhenti, petaknya jadi bebas (Task 2).
- Peta dengan baris tinggi salah panjang, bukan angka, atau spawn yang tak terjangkau ditolak saat dimuat (Task 1).
- Petak target atau niat musuh di belakang balok tinggi tetap terlihat (pemeriksaan browser di Task 7).

## Aturan tinggi (angka awal)

| Aturan | Nilai di `balance.ts` |
|---|---|
| Jalan naik / turun maksimum per langkah | `jumpUp: 1`, `jumpDown: 2` |
| Serangan dari lebih tinggi / lebih rendah | `heightDamage: 1` (+/-, hasil minimal 1) |
| Jatuh karena didorong/ditarik | turun lebih dari `safeDrop: 1` memberi `fallDamage: 2` per tingkat kelebihan |
| Jangkauan tambahan dari tempat lebih tinggi (serangan jarak jauh dan lempar) | `highRange: 1` |

Dorongan dan tarikan tidak pernah membawa unit naik. Serangan jarak dekat tidak dibatasi tinggi. Tidak ada aturan garis pandang.

---

### Task 1: Tinggi di Grid

**Files:**
- Modify: `src/core/grid.ts`, `src/data/balance.ts`
- Test: `src/core/grid.test.ts`

**Interfaces:**
- Produces: `Tile = { kind: TileKind; height: number }`; `parseMap(ascii: string[], limits?: {min,max}, heights?: string[]): Grid` (satu karakter `0`-`9` per petak); `grid.heightAt(p: Pos): number`; `grid.canStep(from: Pos, to: Pos): boolean` (passable dan beda tinggi dalam batas, petak bersebelahan diasumsikan); `grid.distancesTo(to: Pos, blocked?: Pos[]): Map<string, number>` (kunci `"x,y"`, jumlah langkah dari petak itu ke `to`); `balance.jumpUp`, `balance.jumpDown`.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
describe('heights', () => {
  const tiny = { min: 1, max: 11 };

  test('default to 0', () => {
    expect(parseMap(['..'], tiny).heightAt({ x: 1, y: 0 })).toBe(0);
  });

  test('walking climbs 1 and drops 2, no more', () => {
    const g = parseMap(['.....'], tiny, ['01310']);
    expect(g.reachable({ x: 0, y: 0 }, 5, []).map((p) => p.x)).toEqual([1]);
    expect(g.reachable({ x: 2, y: 0 }, 5, []).map((p) => p.x).sort()).toEqual([0, 1, 3, 4]);
  });

  test('rejects bad height rows and spawns cut off by height', () => {
    expect(() => parseMap(['..'], tiny, ['0'])).toThrow(/height/i);
    expect(() => parseMap(['..'], tiny, ['0a'])).toThrow(/height/i);
    expect(() => parseMap(['..', '..'], tiny, ['00'])).toThrow(/height/i);
    expect(() => parseMap(['P.E'], tiny, ['020'])).toThrow(/path/i);
  });

  test('distancesTo walks around a step that is too high', () => {
    const g = parseMap(['...', '...', '...'], tiny, ['020', '010', '000']);
    expect(g.distancesTo({ x: 2, y: 0 }).get('0,0')).toBe(4);
  });
});
```

- [ ] **Step 2:** `npx vitest run src/core/grid.test.ts` → FAIL (`heightAt is not a function`).
- [ ] **Step 3: Implementasikan sesuai Interfaces.** `reachable` memakai `canStep`. Pemeriksaan jalur di `parseMap` memakai `canStep` dua arah: tiap spawn musuh harus bisa berjalan ke suatu spawn party **dan** didatangi darinya.
- [ ] **Step 4:** `npx vitest run src/core/grid.test.ts` → PASS.
- [ ] **Step 5:** Commit `feat: tile heights and step limits`.

### Task 2: Dorong, tarik, dan jatuh

**Files:**
- Modify: `src/core/terrain.ts` (fungsi `slide`), `src/data/balance.ts`
- Test: `src/core/terrain.test.ts`

**Interfaces:**
- Consumes: `grid.heightAt`, `parseMap(..., heights)`.
- Produces: `balance.safeDrop`, `balance.fallDamage`. `push`/`pull` tetap bertanda tangan sama.

- [ ] **Step 1: Tulis tes yang gagal** (helper unit `u(id, side, x, y, hp = 10)` seperti di `combat.test.ts`)

```ts
describe('forced movement and heights', () => {
  const shove = (rows: string, heights: string, hp = 10) => {
    const c = createCombat(parseMap([rows], { min: 1, max: 11 }, [heights]), [u('a', 'party', 0, 0), u('e', 'enemy', 1, 0, hp)]);
    c.act('a', 'push', { x: 1, y: 0 });
    return { c, e: c.units[1] };
  };

  test('falling 2 levels hurts and the slide goes on', () => {
    const { e } = shove('....', '2200');
    expect([e.pos.x, e.hp]).toEqual([3, 8]);
  });
  test('a 1 level drop is free', () => {
    const { e } = shove('....', '1100');
    expect([e.pos.x, e.hp]).toEqual([3, 10]);
  });
  test('cannot be pushed uphill', () => {
    expect(shove('...', '001').e.pos.x).toBe(1);
  });
  test('dying from a fall stops the slide and frees the tile', () => {
    const { c, e } = shove('....', '3300', 3);
    expect([e.pos.x, e.hp]).toEqual([2, 0]);
    expect(c.isFree({ x: 2, y: 0 })).toBe(true);
  });
  test('ending on water makes the unit wet', () => {
    expect(shove('...~', '0000').e.wet).toBe(true);
  });
});
```

- [ ] **Step 2:** `npx vitest run src/core/terrain.test.ts` → FAIL.
- [ ] **Step 3: Implementasikan di `slide`**: berhenti sebelum petak yang lebih tinggi; setelah tiap langkah turun lebih dari `safeDrop`, `c.damage(u, (drop - balance.safeDrop) * balance.fallDamage)`; berhenti bila hp 0; setelah bergerak, petak air → `u.wet = true`.
- [ ] **Step 4:** `npx vitest run src/core/terrain.test.ts` → PASS.
- [ ] **Step 5:** Commit `feat: fall damage from push and pull`.

### Task 3: Bonus damage dan jangkauan dari tinggi

**Files:**
- Modify: `src/core/skillfx.ts`, `src/core/combat.ts` (`enemyStep`), `src/data/balance.ts`
- Test: `src/core/combat.test.ts`

**Interfaces:**
- Produces: `heightMod(c: Combat, from: Pos, to: Pos): number` diekspor dari `skillfx.ts` (`+heightDamage`, `0`, `-heightDamage`); `balance.heightDamage`, `balance.highRange`.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
describe('height advantage', () => {
  const make = (rows: string, heights: string, units: Unit[], props: Prop[] = []) =>
    createCombat(parseMap([rows], { min: 1, max: 11 }, [heights]), units, props);

  test('attacking down hits harder, attacking up weaker', () => {
    const down = make('..', '10', [u('a', 'party', 0, 0), u('e', 'enemy', 1, 0)]);
    down.act('a', 'attack', { x: 1, y: 0 });
    expect(hp(down, 'e')).toBe(6);
    const up = make('..', '01', [u('a', 'party', 0, 0), u('e', 'enemy', 1, 0)]);
    up.act('a', 'attack', { x: 1, y: 0 });
    expect(hp(up, 'e')).toBe(8);
  });
  test('enemies get the same bonus', () => {
    const c = make('..', '01', [u('a', 'party', 0, 0), u('e', 'enemy', 1, 0)]);
    c.endPartyTurn();
    expect(hp(c, 'a')).toBe(6);
  });
  test('high ground throws one tile further', () => {
    const bucket: Prop[] = [{ id: 'b', kind: 'bucket', pos: { x: 1, y: 0 } }];
    const units = [u('a', 'party', 0, 0), u('e', 'enemy', 6, 0)];
    const targets = (h: string) => make('.......', h, units, bucket).actTargets('a', 'throw').map((p) => p.x);
    expect(targets('1000000')).toContain(5);
    expect(targets('0000000')).not.toContain(5);
  });
  test('high ground extends a ranged attack but not a melee one', () => {
    const units = [u('a', 'party', 0, 0), u('e', 'enemy', 3, 0)];
    const c = make('....', '1000', units);
    expect(checkEffect(c, c.units[0], { kind: 'attack', dmg: 1, range: 2 }, { x: 3, y: 0 })).toBeNull();
    expect(checkEffect(c, c.units[0], { kind: 'attack', dmg: 1 }, { x: 3, y: 0 })).not.toBeNull();
  });
});
```

- [ ] **Step 2:** `npx vitest run src/core/combat.test.ts` → FAIL.
- [ ] **Step 3: Implementasikan.** `heightMod` masuk ke dalam `Math.max(1, …)` pada `attack` (sebelum pengali prone) dan pada serangan musuh. `highRange` ditambahkan ke `range` (hanya bila `range > 1`) dan ke jangkauan `throw` saat penyerang lebih tinggi dari target.
- [ ] **Step 4:** `npx vitest run src/core/combat.test.ts src/core/classes.test.ts` → PASS.
- [ ] **Step 5:** Commit `feat: high ground damage and range`.

### Task 4: Musuh mencari jalan

**Files:**
- Modify: `src/core/combat.ts` (`enemyStep`)
- Test: `src/core/combat.test.ts`

**Interfaces:**
- Consumes: `grid.distancesTo(to, blocked)`.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
test('an enemy walks around a cliff instead of waiting under it', () => {
  const g = parseMap(['.....', '.....', '.....'], { min: 1, max: 11 }, ['00300', '00300', '00000']);
  const c = createCombat(g, [u('a', 'party', 0, 0), u('e', 'enemy', 4, 0)]);
  for (let i = 0; i < 6; i++) c.endPartyTurn();
  expect(hp(c, 'a')).toBeLessThan(10);
});
```

- [ ] **Step 2:** `npx vitest run src/core/combat.test.ts` → FAIL.
- [ ] **Step 3: Implementasikan.** Di antara petak terjangkau (termasuk posisi sekarang), pilih nilai terkecil dari urutan: bersebelahan dengan target (ya dulu), lalu `distancesTo(target, posisiBenda)` (tak terjangkau = Infinity), lalu jarak Manhattan.
- [ ] **Step 4:** `npx vitest run src/core/combat.test.ts` → PASS.
- [ ] **Step 5:** Commit `feat: enemies path around height`.

### Task 5: Peta bertinggi dan penyeimbangan

**Files:**
- Modify: `src/data/maps.ts`, `src/core/run.ts` (`startCombat`), `src/core/sim.test.ts`
- Test: `src/core/grid.test.ts`, `src/core/sim.test.ts`

**Interfaces:**
- Produces: `MapDef.heights?: string[]`; `run.startCombat` memanggil `parseMap(map.rows, undefined, map.heights)`.

- [ ] **Step 1: Perluas tes `data maps`**: `const g = parseMap(m.rows, undefined, m.heights);` lalu `expect(g.tiles.flat().some((t) => t.height > 0)).toBe(true);`. Jalankan → FAIL.
- [ ] **Step 2: Tambahkan `heights` pada tiap peta** (angka awal, boleh disetel selama tes lolos):

```ts
// alley7
['0000111', '0000001', '0000001', '0000011', '0000001', '2100000', '2210000']
// yard9
['000111222', '000001122', '000000011', '000000000', '000000000', '000000000', '000000011', '110000122', '221000222']
// bossHall11
['00000000000', '00000000011', '00000000012', '00000000012', '00000000012', '00000000012', '00000000012', '00000000012', '00000000012', '00000000011', '00000000000']
```

- [ ] **Step 3: Perbarui simulasi.** Bot `greedy` memilih langkah dengan `c.grid.distancesTo(near.pos)`, bukan jarak Manhattan. Tambahkan di tes win rate: hitung `playRun(seed, 'greedy').stalled` untuk seed 1-100 dan `expect(stalls).toBeLessThanOrEqual(5)`.
- [ ] **Step 4:** `npx vitest run src/core/grid.test.ts src/core/run.test.ts src/core/sim.test.ts` → PASS. Bila win rate greedy keluar dari 5-95%, setel angka di `src/data/enemies.ts` atau `balance.ts` dan catat nilai akhirnya.
- [ ] **Step 5:** Commit `feat: maps with heights`.

### Task 6: Matematika isometrik

**Files:**
- Create: `src/scenes/iso.ts`, `src/scenes/iso.test.ts` (keduanya tanpa impor Phaser)

**Interfaces:**
- Produces:
  - `ISO = { tileW: 64, tileH: 32, step: 14, base: 10 }`
  - `isoCenter(p: Pos, height: number, origin: Point): Point` (pusat sisi atas; `type Point = { x: number; y: number }`)
  - `isoOrigin(grid: Grid, area: { w: number; h: number }): Point` (menaruh peta di tengah area)
  - `pickTile(grid: Grid, point: Point, origin: Point): Pos | null`
  - `depthOf(p: Pos, layer: number): number` = `(p.x + p.y) * 10 + layer` (layer 0 balok, 1 sorotan, 2 unit/benda)

- [ ] **Step 1: Tulis tes yang gagal**

```ts
const o = { x: 0, y: 0 };
const g = (rows: string[], h?: string[]) => parseMap(rows, { min: 1, max: 11 }, h);

test('projects tiles and heights', () => {
  expect(isoCenter({ x: 1, y: 0 }, 0, o)).toEqual({ x: 32, y: 16 });
  expect(isoCenter({ x: 0, y: 1 }, 2, o)).toEqual({ x: -32, y: -12 });
});
test('picks the tile under the pointer', () => {
  expect(pickTile(g(['..', '..']), { x: 0, y: 32 }, o)).toEqual({ x: 1, y: 1 });
  expect(pickTile(g(['..', '..']), { x: 300, y: 0 }, o)).toBeNull();
});
test('a tall block in front hides the tile behind it', () => {
  expect(pickTile(g(['..', '..'], ['00', '03']), { x: 0, y: 0 }, o)).toEqual({ x: 1, y: 1 });
});
test('void tiles cannot be picked', () => {
  expect(pickTile(g(['#.', '..']), { x: 0, y: 0 }, o)).toBeNull();
});
test('the largest map fits the play area', () => {
  const grid = g(Array(11).fill('.'.repeat(11)));
  const origin = isoOrigin(grid, { w: 720, h: 540 });
  for (const p of [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 10 }, { x: 10, y: 10 }]) {
    const c = isoCenter(p, 0, origin);
    expect(c.x).toBeGreaterThanOrEqual(32);
    expect(c.x).toBeLessThanOrEqual(688);
    expect(c.y).toBeGreaterThanOrEqual(16);
    expect(c.y).toBeLessThanOrEqual(514);
  }
});
```

- [ ] **Step 2:** `npx vitest run src/scenes/iso.test.ts` → FAIL.
- [ ] **Step 3: Implementasikan.** `pickTile` memeriksa petak dari depan ke belakang (x+y menurun); siluet balok: `|dx| <= 32` dan `dy` dari `-16·(1-|dx|/32)` sampai `16·(1-|dx|/32) + height·14 + 10`; hit pertama menang.
- [ ] **Step 4:** `npx vitest run src/scenes/iso.test.ts` → PASS.
- [ ] **Step 5:** Commit `feat: isometric projection and picking`.

### Task 7: Combat isometrik

**Files:**
- Create: `src/scenes/isoDraw.ts` (`drawBlock`, `drawDiamond`, `drawUnit`, `drawProp` dengan Graphics, tiap objek diberi `setDepth(depthOf(...))`)
- Modify: `src/scenes/CombatScene.ts`, `src/main.ts`, `src/scenes/TitleScene.ts`, `src/scenes/MapScene.ts`, `src/scenes/CampScene.ts`, `docs/repo_map.md`

**Interfaces:**
- Consumes: semua dari `iso.ts`; `grid.heightAt`.

- [ ] **Step 1: Ukuran layar.** `main.ts`: 960x540, `pixelArt: true`, zoom bilangan bulat `Math.max(1, Math.floor(Math.min(innerWidth / 960, innerHeight / 540)))`. Title, Map, Camp: `this.cameras.main.setScroll(-80, -10)` di awal `create` supaya tata letak lamanya berada di tengah.
- [ ] **Step 2: Papan isometrik.** Area peta 720x540; balok bersisi (atas warna `COLOR[kind]`, sisi kiri dan kanan digelapkan), `void` tidak digambar. Unit berupa figur sementara (bayangan, badan, kepala) warna sisi, benda berupa tong/ember sederhana, sumur diberi bibir.
- [ ] **Step 3: Keterbacaan.** Sorotan gerak/target: isi pada depth petak, **ditambah** garis tepi di lapisan paling atas. Panah niat, tanda air pasang, kilau slick, nama/HP/status unit, dan lingkaran pilihan juga di lapisan atas. Arahkan pointer ke petak menampilkan `Tile: <kind>, height <n>` di panel.
- [ ] **Step 4: Panel kanan (x=728, lebar 220).** Info di y=16; `End turn` y=140; enam aksi dasar dua kolom mulai y=186; tombol skill satu kolom selebar 220 mulai y=316, jarak 34. Input klik memakai `pickTile`. Layar VICTORY/DEFEAT berpusat di (480, 270).
- [ ] **Step 5:** `npm run build` → sukses.
- [ ] **Step 6: Periksa di browser** (`npm run dev`): mainkan satu combat di `alley7`; klik petak di ketinggian 0 dan 2; dorong musuh dari tebing dan lihat HP turun; pastikan sorotan di belakang balok tinggi terlihat; buka arena boss dan pastikan peta tidak tertutup panel. Kirim screenshot ke pemilik.
- [ ] **Step 7:** Catat di `docs/PROGRESS.md`, tambahkan `iso.ts`/`isoDraw.ts` ke `docs/repo_map.md`, commit `feat: isometric combat view`.

---

## Setelah rencana ini (direncanakan terpisah, setelah pemilik mencoba hasil fase 2)

| Fase | Isi | Yang dibutuhkan dari pemilik |
|---|---|---|
| 3. Seni | `docs/ART.md` (palet, ukuran, prompt Gemini), skrip potong lembar 8 arah, impor dan animasi di PixelLab, petak medan, atlas, cek syarat hak pakai | Lembar 8 arah Gemini untuk Bob, Daisy, Jack, Rita, Tom, Mia, rat, thug, brute, boss |
| 4. Antarmuka | Panel unit, potret, ikon status, tombol bergaya tactics untuk semua layar | Penilaian tampilan |
| 5. Poles | Animasi tween, efek, penyetelan angka setelah dimainkan manusia | Satu run penuh dimainkan |
