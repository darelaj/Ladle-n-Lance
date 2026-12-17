# Desain: pohon skill universal per karakter

18 Desember 2026. Riset: `docs/research/skill-tree-per-karakter.md`, `skill-tree-referensi-taktik.md`, `skill-tree-referensi-roguelite.md`.

## Maksud

Pemilik ingin setiap karakter punya pohon universal (bebas class) yang benar-benar unik dan menarik: tidak akan pernah ada dua karakter dengan pohon yang sama persis, dan melihat rekrut baru harus memancing "orang ini bisa jadi build apa?". Sekarang semua karakter berbagi node yang sama kecuali satu node signature menurut atribut terbaik (`src/core/universal.ts`), sehingga pohon identik sering terjadi.

## Tujuan

- Tiap karakter punya satu skill pribadi yang mengubah cara main.
- Tiap karakter punya susunan cabang yang cocok dengan atribut dan trait-nya.
- Dalam satu save, tidak ada dua karakter (termasuk yang sudah hilang) dengan pohon sama persis.

## Bukan tujuan

- Pohon skill class tidak berubah.
- Cara mendapat poin universal tidak berubah (1 per 3 kemenangan, 1 per class yang dikuasai).
- Fitur "setelah versi 1" di AGENTS.md tidak dikerjakan.
- Tidak ada peta raksasa ala Path of Exile.

## Anti-tujuan (gagal walau jalan)

- Unik hanya di angka (+2% lawan +3%).
- Layar pohon padat atau sulit dibaca.
- Save pemilik yang ada tidak bisa dimuat.

## Pendekatan yang dipertimbangkan

1. Satu peta bersama, pintu masuk berbeda (ala POE). Mudah dihafal dan dibandingkan. Ditolak pemilik setelah mockup dan diskusi: ia memilih peta berbeda per karakter. Bentuk heksagonal di `docs/concept/ui/skillmap.html` juga ditolak.
2. Peta per karakter: acak penuh, atau bentuk mengikuti siluet karakter. Acak penuh menghasilkan banyak pohon yang tidak masuk akal; siluet cepat berulang.
3. **Dipilih:** peta per karakter yang disusun dari cabang buatan tangan, dengan skill pribadi hasil rakitan `KAPAN + APA` yang dikurasi. Pemilik memilih varian campuran (dirakit, lalu dikurasi dan diberi nama) dibanding semua dirakit (sebagian hambar) atau semua ditulis tangan (habis setelah ~60 rekrut).

## Isi satu pohon

| Bagian | Jumlah | Dari mana | Biaya |
| --- | --- | --- | --- |
| Skill pribadi | 1 | Daftar kurasi ~120 kombinasi bernama dari 20 `KAPAN` x 20 `APA` | Gratis, aktif sejak direkrut |
| Cabang | 3 | Dipilih dari 15 cabang buatan tangan (Brawler, Guard, Fisher, Cook, Thief, ...), berbobot atribut dan trait | 3 node berurutan per cabang, 1 poin per node; node ketiga adalah keystone |
| Node kelemahan | 1 | Satu per trait (7 trait sekarang): membalik atau memanfaatkan trait itu | 1 poin |
| Node tersembunyi | 1 | Kolam ~30, masing-masing dengan syarat dari riwayat karakter (misalnya `takedown` 10 kali) | 1 poin setelah terbuka |

Contoh:

```
BUSTER  Brawler, Guard, Fisher           trait: afraid of water
* Last Orders  When below half HP, shove every adjacent enemy.
  Brawler  o - o - <> Wall Cracker
  Guard    o - o - <> Human Shield
  Fisher   o - o - <> Big Catch
  Flaw     o Get Off Me
  ???      "Survive 5 falls into water"
```

## Aturan

- Seluruh pohon terlihat sejak karakter muncul sebagai calon rekrut, kecuali isi node tersembunyi (syaratnya terlihat).
- Aturan yang sudah ada tetap: hanya satu keystone per karakter, respec 10 Renown di luar run, batas stat di `balance.universal.caps`.
- Pohon memang dirancang tidak terisi penuh: isi lengkap butuh ~11 poin, dan pendapatan poin tidak dinaikkan. Memilih apa yang ditinggalkan adalah bagian dari build. (Keputusan penulis desain.)
- Skill pribadi selalu mengubah perilaku di pertarungan. Kombinasi yang hasilnya hanya tambahan angka permanen tidak masuk daftar kurasi.
- Skill pribadi punya batas pemakaian yang mencegah putaran tak berujung (misalnya "dapat 1 aksi lagi" paling banyak sekali per giliran).

## Jaminan unik

- Sidik jari pohon = id skill pribadi + tiga id cabang (terurut) + id node tersembunyi. Node kelemahan tidak dihitung karena ditentukan trait.
- Save menyimpan semua sidik jari yang pernah dibuat di save itu, termasuk milik karakter yang sudah hilang. Pembuatan karakter yang bentrok diacak ulang, lalu jatuh ke pencarian berurutan bila acakan gagal, sehingga selalu selesai selama ruang kombinasi belum habis (~120 x 455 x 30, sekitar 1,6 juta).
- Di antara karakter yang ada di kru saat ini, tidak boleh ada dua skill pribadi dengan `KAPAN` yang sama atau `APA` yang sama. Bila kolam tidak cukup, aturan ini yang dilonggarkan lebih dulu; jaminan sidik jari tidak pernah dilonggarkan.
- Jaminan berlaku mulai versi ini: kru yang ada saat migrasi dan semua karakter yang dibuat sesudahnya. Karakter yang sudah hilang sebelum migrasi tidak pernah tercatat.
- Tes: membuat 10.000 karakter berturut-turut menghasilkan 10.000 sidik jari berbeda.

## Batasan teknis

- `src/core` tanpa Phaser; isi (cabang, KAPAN, APA, daftar kurasi) sebagai data di `src/data`; angka di `src/data/balance.ts`.
- Teks di game berbahasa Inggris.
- Pohon disimpan sebagai daftar id pada karakter, bukan seed, supaya perubahan kolam kelak tidak mengubah karakter yang sudah ada. Field baru opsional di save.
- Bot sim sekarang tidak pernah membelanjakan poin universal. Ia harus membelanjakannya sebelum keseimbangan dinilai; target menang bot 50-65% tetap. Cara bot memilih: tiap karakter memilih satu cabangnya secara acak (seed tetap), menghabiskannya dari pangkal ke ujung, lalu cabang berikutnya.

## Keputusan penulis desain (belum dibahas dengan pemilik, silakan dibantah)

- Karakter di save lama mendapat pohon baru saat dimuat, dan poin universal yang sudah dibelanjakan dikembalikan penuh.
- Bentuk visual layar pohon belum diputuskan. Task pertama di rencana adalah mockup yang bisa diklik untuk disetujui pemilik; UI gim baru dikerjakan sesudahnya. Mesin dan data tidak bergantung pada bentuk itu.
- Dikerjakan bertahap: (1) mockup, (2) pembuatan pohon + sidik jari + migrasi save dengan 6 cabang dan 30 skill pribadi, (3) layar pohon, (4) isi penuh 15 cabang dan ~120 skill pribadi dalam beberapa sesi, (5) bot dan keseimbangan.
- Sebelum tahap 2, pelaksana menulis daftar 15 cabang (dengan nama keystone), 20 `KAPAN`, dan 20 `APA` dalam satu halaman untuk disetujui pemilik. 6 cabang dan 30 skill tahap 2 diambil dari daftar itu dan terbawa ke set akhir.
- 26 node universal yang ada dipakai ulang sebagai bahan cabang sejauh cocok; sisanya dihapus.

- Keystone tetap satu per karakter walau tiap cabang punya satu di ujungnya. Ditanyakan ke pemilik, yang lanjut ke rencana tanpa menjawab; saya pakai saran saya.

## Diserahkan ke pelaksana

- Daftar pasti 15 cabang, 20 `KAPAN`, 20 `APA`, nama kombinasi, dan 30 node tersembunyi, dalam batas aturan di atas. Daftar cabang, `KAPAN`, dan `APA` disetujui pemilik sebelum tahap 2; nama kombinasi ditinjau di akhir tahap 4.
- Bobot atribut dan trait untuk pemilihan cabang.
- Bentuk kait di `combat.ts` untuk `KAPAN` baru; event yang sudah ada (`takedown`, `suffer_status`, `attack_beside_water`, dan lain-lain) dipakai bila cukup.
