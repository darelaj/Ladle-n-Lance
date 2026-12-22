# Pohon universal per karakter: riset dan usulan

Tanggal: 18 Desember 2026. Status: riset saja. Tidak ada kode yang diubah.
Pertanyaan pemilik: "Universal Skill tree per Character, per karakter memiliki skill tree yang berbeda-beda dan tidak pernah sama persis."

## Ringkasan

- **Kondisi sekarang belum memenuhi permintaan.** Semua karakter memakai satu daftar 26 node yang sama. Satu-satunya perbedaan adalah satu node signature dari enam, yang dipilih oleh atribut tertinggi. Jadi dua karakter hanya berbeda pada satu node.
- **Tree bisa sama persis.** Simulasi 200.000 roll memakai aturan `randomAttrs` yang sama dengan kode. Untuk satu pasang recruit acak, tree-nya identik sekitar **21%** kemungkinannya. Angka ini memakai Math.random, bukan RNG game, jadi hanya perkiraan.
- **Keputusan #31 sudah disetujui pemilik:** "Tiap karakter punya tree radial unik dengan cabang yang saling terhubung" (`docs/superpowers/specs/2026-12-12-keputusan-fitur.md:61`). Usulan ini menyelesaikan keputusan itu, bukan fitur baru.
- **Usulan:** tiga desain di bawah. **Rekomendasi: Desain 1**, pohon acak berbobot per karakter dengan enam spoke atribut tetap, hasil disimpan sebagai daftar id, dan setiap pohon diperiksa sidik jarinya agar tidak sama dengan karakter lain di roster.
- Semua desain **tidak** menumbuhkan pohon dari luka, ikatan, atau julukan. Fitur itu ada di daftar "jangan" `AGENTS.md`.

## Kondisi sekarang

**Pohon universal** adalah satu record `UNIVERSAL` berisi 26 node: 6 spoke atribut, 6 penghubung, 3 mastery, 3 tersembunyi, 2 keystone, dan 6 signature (`src/data/universal.ts:47-81`). Setiap node punya `requires` tetap (salah satu harus sudah diambil), dan posisinya digambar dari `spot` yang diatur tangan (`src/data/universal.ts:44-45`, `SIGNATURE` memakai `spot` yang sama untuk keenamnya).

- **Dibagi?** Ya. `universalTree` menyaring signature hanya yang cocok dengan `bestAttr` (`src/core/universal.ts:14-15`). `bestAttr` memilih atribut tertinggi, dan seri imbang jatuh ke urutan `tubuh` dulu (`src/core/universal.ts:11`).
- **Yang disimpan per karakter:** `universal: Record<string, number>` (level tiap node) dan `universalPoints` (`src/core/character.ts:29-32`). Validasi save hanya mengecek angka di `universal` dan `universalPoints` (`src/core/save.ts:37,46`). Node yang tidak dikenal dilewati, bukan ditolak.
- **Cara dapat poin:**
  - 1 poin per 3 combat menang di run (`src/core/meta.ts:133`).
  - 1 poin saat satu class pertama kali dikuasai (`src/core/meta.ts:40-55`, baris 53).
  - Respec mengulang tree dengan biaya 10 Renown (`src/data/balance.ts:114`, `src/core/meta.ts:77-89`).
- **Cara recruit dibuat:** `randomAttrs` memberi dasar 2 dan 3-4 poin tambahan, maks 4 per atribut (`src/data/recruits.ts:44-56`). Trait dan sprite diacak di `randomCharacter` (`src/data/recruits.ts:59-78`). Starter lewat `starterRoster` (`src/data/recruits.ts:81-92`). Recruit di run lewat `peekRecruit` dengan seed (`src/core/run.ts:694-701`). Ketiganya memakai `randomCharacter`, jadi satu titik pemeriksaan sudah mencakup semuanya.
- **Yang tersimpan di save:** `Meta` dengan `SAVE_VERSION = 1` (`src/core/meta.ts:13`). Save versi lain ditolak (`src/core/save.ts:55`). Menaikkan versi berarti save lama hilang, jadi harus dihindari.
- **Hal yang harus diperhatikan:**
  - Node yang belum ada di `universalTree(ch)` tampil `locked` (`src/core/universal.ts:30-31`), tetapi efeknya tetap berlaku lewat `taken` (`src/core/universal.ts:25-26`). Desain baru harus memastikan node yang sudah diambil selalu ada di tree karakter.
  - Bot simulasi tidak pernah memanggil `spendUniversalPoint`. Pencarian di seluruh `src` (termasuk tes) hanya menemukan pemanggilan di UI (`src/scenes/TitleScene.ts:355`) dan tes unit. Jadi angka winrate 50-65% belum mengukur keseimbangan tree.
- **Layout:** `universalTreeView` menggambar node dari `spot` tetap lewat `radialTree` (`src/scenes/tree.ts:165-185`). Node hasil generasi harus punya slot posisi sendiri.

## Riset: cara game lain

Catatan: "sekunder" berarti wiki atau situs panduan. "Belum terverifikasi" berarti belum saya buka sumbernya atau sumbernya tidak cukup.

1. **Battle Brothers (Overhype Studios): talenta dan perk per karakter.** Talenta per karakter diacak, tetapi aturan persisnya di game dasar **belum terverifikasi**. Mod Reforged membuat pohon perk dinamis per karakter. Dari dev diary mod itu (wiki mod, bukan resmi): latar belakang menentukan grup Exclusive yang pasti didapat. Grup dirolling per kategori dengan urutan Shared, Weapon, Armor, Fighting Style. Hasil roll awal mengubah peluang roll berikutnya, jadi tidak sepenuhnya acak. Tidak ada pemeriksaan duplikat. Sumber: https://github-wiki-see.page/m/Battle-Modders/mod-reforged/wiki/devdiary-3-dynamic-perk-trees. Perk baru tiap naik level: Dev Blog #80 (https://www.indiedb.com/news/dev-blog-80-progress-update-new-perk-system).

2. **XCOM 2 War of the Chosen: kemampuan acak per prajurit.** Hasil pencarian mengutip pernyataan resmi bahwa kumpulan kemampuan untuk setiap prajurit diacak, dan hanya sebagian yang muncul (https://xcom.com/news/xcom-2-war-of-the-chosen-soldier-bonds-and-new-skills/amp). Halaman itu mengalihkan ke situs 2K dan **belum saya buka penuh**. Angka "4 slot" hanya klaim forum, **belum terverifikasi**.

3. **Final Fantasy X: Sphere Grid.** Satu papan node yang sama untuk semua karakter. Setiap langkah harus menyambung ke node yang sudah dibuka, dan kunci memblokir jalur. Sumber: sekunder (https://game8.co/games/Final_Fantasy_X/archives/270662). Klaim GDC dari situs pihak ketiga **belum terverifikasi**.

4. **Path of Exile: satu pohon untuk semua class, titik awal berbeda.** Setiap class mulai di segmen berbeda dari pohon yang sama. Setiap alokasi harus tersambung ke node yang sudah dimiliki. Satu poin per level. Sumber: sekunder (https://poedb.tw/us/Passive_skill). Devblog GGG **belum terverifikasi**: tidak saya temukan.

5. **Fire Emblem: personal skill.** Personal skill dimiliki satu unit dan tidak bisa dicabut. Di Engage, unit memakai satu personal skill. Di Fire Emblem Heroes skill eksklusif tidak bisa dipindahkan lewat Inherit Skill. Sumber: sekunder (https://www.gamerguides.com/fire-emblem-engage/guide/skills). Warisan crest di Three Houses: pers (https://www.siliconera.com/2019/05/15/fire-emblem-three-houses-has-family-inherited-crests-and-gauntlet-weapons/).

6. **Wildermyth: karakter prosedural dan sifat berbobot.** Talk GDC 2022 Nate Austin, "Getting Players Emotionally Invested in Procedural Characters in 'Wildermyth'" (https://gdcvault.com/play/1027614/Independent-Games-Summit-Session-Getting). Halaman itu saya buka, tetapi isinya tidak merinci algoritma pembuatan. Sifat sebagai nilai berbobot: TV Tropes (sekunder). Karakter awal punya sifat acak dan satu kelas (VICE review, sekunder).

7. **Darkest Dungeon (quirk) dan transformasi Wildermyth.** Didapat lewat stres atau kejadian, yaitu jenis "bekas luka" yang dilarang. Hanya untuk pembanding. **Belum saya teliti.**

8. **Tactics Ogre Reborn, Unicorn Overlord, Triangle Strategy, Disgaea, Xenoblade affinity chart.** **Belum terverifikasi**: belum diteliti pada putaran ini.

Pola yang berulang: game dengan tree per karakter yang hampir selalu serupa (Battle Brothers, Wildermyth, Fire Emblem) memakai **bobot** dari atribut dan latar belakang, bukan acak murni. Game dengan satu graf besar (FFX, PoE) membedakan karakter lewat **titik awal**. Dari sumber yang saya buka, tidak ada yang menyebut pemeriksaan duplikat tertulis.

## Rekomendasi

**Desain 1.** Alasan:
1. Membuat seluruh bagian pohon selain spoke berbeda per karakter, paling dekat dengan keputusan #31.
2. Enam spoke tetap menjaga UI dan save lama. Tidak perlu menaikkan versi save.
3. "Tidak pernah sama" bisa diuji dengan sidik jari dan tes, bukan harapan.
4. Upayanya sedang. Desain 2 bisa dipakai sebagai langkah pertama bila pemilik ingin perubahan lebih kecil.

Urutan kerja yang disarankan: (a) tes sidik jari dan BFS, (b) generator tanpa UI, (c) field dan migrasi save, (d) tampilan di `tree.ts`, (e) bot yang bisa membelanjakan poin untuk menguji keseimbangan.

## Pertanyaan untuk pemilik

1. **Cakupan "tidak pernah sama".** Cukup berbeda di dalam satu roster dan recruit run, atau harus berbeda dari semua karakter yang pernah ada di save? Yang kedua butuh daftar sidik jari tersimpan di `Meta`.
   - Rekomendasi: satu roster dan recruit run. Daftar global tidak diperlukan.
2. **Simpan hasil atau seed?** Menyimpan daftar id menjaga pohon tidak berubah bila data node diubah nanti. Seed lebih kecil, tetapi perubahan generator akan mengubah pohon karakter lama.
   - Rekomendasi: simpan daftar id.
3. **Enam spoke atribut tetap untuk semua karakter?**
   - Rekomendasi: ya. Ini menjaga satu spoke per atribut tetap terbaca dan melindungi node yang sudah diambil.
4. **Signature dipilih acak dengan bobot (Desain 1) atau tetap sesuai atribut tertinggi (Desain 2)?**
   - Rekomendasi: Desain 1, karena itu yang paling mendekati "tidak pernah sama".
5. **Karakter lama:** pohonnya dibentuk ulang dari id, dan node yang sudah diambil dipertahankan?
   - Rekomendasi: ya. Karakter lama akan melihat pohon baru, tetapi poin yang sudah dipakai tetap utuh.

## Tiga usulan desain

Semua desain memakai aturan yang sama:
- Enam spoke atribut tetap untuk semua karakter, dengan id dan level yang sama.
- Node yang sudah diambil selalu ada di tree karakter.
- Setiap node yang dipilih harus punya salah satu `requires`-nya sudah ada (spoke atau node yang dipilih sebelumnya). Node tersembunyi juga memasukkan prasyarat `reveal`-nya, misalnya Demolition butuh Wrecking Crew. Pilihan yang prasyaratnya tidak ada ditolak lalu dicoba lagi.
- Sidik jari pohon = daftar id node non-spoke yang diurutkan.
- Angka pool dan bobot masuk `src/data/balance.ts`, sesuai `AGENTS.md`.

Pool non-signature (14 node): Big Appetite, Wrecking Crew, Riverborn, Shoulder to Shoulder, First Aid, Fire Eater, Strong Back, Long Arms, Open Mind, Iron Liver, Demolition, Comfort Food, Berserker, Mirror Guard.

### Desain 1: Pohon acak berbobot per karakter (rekomendasi)

Enam spoke tetap, satu signature dipilih dari enam dengan bobot ke atribut tertinggi, dan tujuh node dari pool 14. Total 14 node. Kombinasi: 6 x C(14,7) = 20.592 sebelum aturan sambung dan bobot.

```
SALLY (best: Strength, trait: brave)      BOB (best: Wit, trait: lazy)
HUB                                       HUB
+-- Tough Body                            +-- Tough Body
|   +-- Fire Eater                        |   +-- Mirror Guard (keystone)
|   +-- Big Appetite                      +-- Pushing Power
+-- Pushing Power                         |   +-- Strong Back
|   +-- Strong Back                       |   +-- Wrecking Crew
|   +-- Wrecking Crew                     +-- Light Feet
+-- Light Feet                            |   +-- Riverborn
|   +-- Wrecking Ball (signature)         +-- Sharp Eyes
+-- Sharp Eyes                            |   +-- Long Arms
|   +-- Riverborn                         |   +-- Tidecaller (signature)
+-- Nerves of Steel                       +-- Nerves of Steel
|   +-- Shoulder to Shoulder              |   +-- First Aid
+-- Quick Study                           +-- Quick Study
    +-- Open Mind                             +-- Open Mind
```

Sally dan Bob sama-sama punya 6 spoke. Dari 8 node tambahan masing-masing, mereka berbagi 4 (Strong Back, Wrecking Crew, Riverborn, Open Mind). Sally punya Wrecking Ball, Fire Eater, Big Appetite, Shoulder to Shoulder. Bob punya Tidecaller, Mirror Guard, Long Arms, First Aid. Setiap node punya prasyarat yang sudah ada: contohnya Strong Back butuh Pushing Power dan Riverborn butuh Light Feet atau Sharp Eyes.

- **Cara "tidak pernah sama" dijamin:**
  - Tiap karakter dibuat dari `seed` deterministik, dan sidik jarinya dibandingkan dengan semua karakter di roster.
  - Jika sama, lakukan perbaikan konstruktif: ganti node bobot terendah dengan node pool yang belum dipakai dan prasyaratnya terpenuhi. Ulangi sampai sidik jari berbeda. Dengan 20.592 kombinasi dan roster sekitar 10, perbaikan ini selalu berhenti.
  - Karakter lama yang dibentuk dari `hash(id)` dicek dengan cara yang sama saat dimuat.
- **Tes:**
  - Dari 500 `starterRoster` dengan seed berbeda, sidik jari tiap roster harus berbeda.
  - Dari 1.000 karakter acak, semua node harus bisa dicapai dari hub lewat BFS dengan aturan `requires` tadi.
  - Keystone tidak boleh dua sekaligus (`universalState` sudah mengaturnya).
  - Seed yang sama menghasilkan pohon yang sama.
  - `peekRecruit` dan recruit yang sebenarnya punya pohon yang sama.
  - Save lama (tanpa field baru) tetap dimuat, dan node yang sudah diambil tetap aktif.
- **Upaya:** sedang. Perlu generator di `src/core`, pool dan bobot di `balance.ts`, field opsional di `Character`, perubahan `universalTree` agar node yang diambil selalu masuk, dan penentuan slot posisi di `tree.ts`. Perkiraan dua sampai tiga sesi kecil.
- **Risiko:** kombinasi bisa terlalu kuat (misalnya keystone plus Long Arms). Caps di `balance.universal.caps` tetap berlaku, tetapi kombinasi perlu diuji lewat bot yang membelanjakan poin.
- **Migrasi save:** field baru `treeNodes?: string[]` opsional. Karakter lama tanpa field itu diberi daftar dari `hash(id)` saat dimuat. Tidak perlu menaikkan `SAVE_VERSION`. Node yang sudah diambil tetap ada.

### Desain 2: Signature tetap plus tujuh node berbobot trait

Signature tetap seperti sekarang, satu per atribut tertinggi. Tujuh node dari pool 14 dipilih dengan bobot dari **trait** karakter (`src/data/traits.ts`). Bedanya dari Desain 1: signature tidak dipilih acak, jadi variasi hanya datang dari tujuh node pool.

```
SALLY (best: Strength, trait: brave)      BOB (best: Wit, trait: lazy)
HUB                                       HUB
+-- Tough Body                            +-- Tough Body
|   +-- Fire Eater                        |   +-- Big Appetite
+-- Pushing Power                         |   +-- Fire Eater
|   +-- Strong Back                       |   +-- Mirror Guard (keystone)
|   +-- Wrecking Crew                     +-- Pushing Power
+-- Light Feet                            +-- Light Feet
|   +-- Wrecking Ball (signature)         +-- Sharp Eyes
+-- Sharp Eyes                            |   +-- Long Arms
|   +-- Riverborn                         |   +-- Tidecaller (signature)
+-- Nerves of Steel                       |   +-- Riverborn
|   +-- Shoulder to Shoulder             +-- Nerves of Steel
|   +-- First Aid                        |   +-- Shoulder to Shoulder
+-- Quick Study                           +-- Quick Study
    +-- Open Mind                             +-- Open Mind
```

- **Cara "tidak pernah sama":** sama seperti Desain 1: sidik jari, perbaikan konstruktif, dan tes. Pool lebih kecil dalam praktik karena signature tetap: pasangan atribut-tertinggi dan trait yang sama bisa menghasilkan pohon yang sama lebih sering. Perbaikan menjadi wajib.
- **Upaya:** kecil. Layout signature dan tampilan sudah ada.
- **Risiko:** perubahannya lebih kecil daripada Desain 1, sehingga pemain mungkin merasa pohonnya tetap mirip.
- **Migrasi:** sama dengan Desain 1. Karena signature tetap, karakter lama hanya mendapat variasi tambahan dari tujuh node pool.

### Desain 3: Graf bersama dengan titik awal dan bagian terlihat per karakter

Satu graf bersama sekitar 40 node baru, seperti FFX dan PoE. Setiap karakter dimulai di salah satu titik tepi yang dipilih dari seed, dan melihat 9 node dari graf itu. Node di luar bagian itu tidak tersedia untuknya.

```
SALLY (start: Pushing Power rim)          BOB (start: Sharp Eyes rim)
Pushing Power  [START]                    Sharp Eyes  [START]
+-- Strong Back                           +-- Long Arms
|   +-- Wrecking Crew                     +-- Riverborn
|       +-- Demolition (hidden)           |   +-- Tidecaller
+-- Tough Body                            +-- Nerves of Steel
|   +-- Fire Eater                        |   +-- First Aid
|   +-- Big Appetite                      |   +-- Shoulder to Shoulder
+-- Light Feet                            +-- Quick Study
    +-- Riverborn                             +-- Open Mind
```

Sally dan Bob berbagi 1 node (Riverborn). Ini ilustrasi: tepi di graf bersama mengikuti prasyarat, dan tata letak final belum ditentukan. Setiap karakter hanya melihat 9 node dari graf itu.

- **Cara "tidak pernah sama":** sidik jari dari titik awal dan daftar node terlihat, dengan perbaikan konstruktif.
- **Upaya:** besar. Perlu layout graf baru, aturan penyambungan, dan UI yang bisa menampilkan satu graf dengan banyak titik awal. Perkiraan lebih dari empat sesi.
- **Risiko:** tata letak dan keterbacaan di layar 810 px, dan pohon lebih rumit untuk pemain baru. Node yang tidak terlihat bisa terasa seperti kehilangan.
- **Migrasi:** karakter lama diberi titik awal dari `hash(id)`. Node yang sudah diambil tetap terlihat walau di luar bagian yang terlihat.

## Batasan

- Belum ada kode. Semua angka pool dan bobot adalah usulan awal, bukan hasil uji. Simulasi bot tidak membelanjakan poin universal, jadi keseimbangan pohon belum bisa diukur.
- Riset memeriksa sekitar sembilan sumber. Tactics Ogre, Unicorn Overlord, Triangle Strategy, dan Darkest Dungeon belum diteliti, dan klaim tentangnya tidak dipakai.
- Tidak ada desain yang memakai luka, ikatan, atau julukan, karena fitur itu masuk daftar "jangan" di `AGENTS.md`.

## Sumber

- Battle Brothers Reforged dev diary, dynamic perk trees (wiki mod): https://github-wiki-see.page/m/Battle-Modders/mod-reforged/wiki/devdiary-3-dynamic-perk-trees
- Battle Brothers Dev Blog #80 (IndieDB): https://www.indiedb.com/news/dev-blog-80-progress-update-new-perk-system
- XCOM 2 War of the Chosen, halaman resmi (dialihkan, belum dibuka penuh): https://xcom.com/news/xcom-2-war-of-the-chosen-soldier-bonds-and-new-skills/amp
- GDC Vault, Nate Austin, Wildermyth, 2022: https://gdcvault.com/play/1027614/Independent-Games-Summit-Session-Getting
- Final Fantasy X sphere grid (sekunder): https://game8.co/games/Final_Fantasy_X/archives/270662
- Path of Exile passive skill (sekunder): https://poedb.tw/us/Passive_skill
- Fire Emblem Engage skills (sekunder): https://www.gamerguides.com/fire-emblem-engage/guide/skills
- Fire Emblem Three Houses, warisan crest (pers): https://www.siliconera.com/2019/05/15/fire-emblem-three-houses-has-family-inherited-crests-and-gauntlet-weapons/
- Kode dan dokumen proyek: `src/core/universal.ts`, `src/data/universal.ts`, `src/data/recruits.ts`, `src/core/meta.ts`, `src/core/save.ts`, `src/scenes/tree.ts`, `docs/superpowers/specs/2026-12-12-keputusan-fitur.md`, `docs/superpowers/specs/2026-12-14-stat-dan-level-design.md`.
