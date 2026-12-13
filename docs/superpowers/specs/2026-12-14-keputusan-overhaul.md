# Keputusan overhaul

14 Desember 2026 · Jawaban pemilik atas hal yang belum ditentukan. Bila bertentangan dengan dokumen yang lebih lama, dokumen ini yang berlaku.

## Ronde 1

| No. | Topik | Keputusan | Menggantikan |
| --- | --- | --- | --- |
| 1 | Panjang run | **3 area, sekitar 12 pertarungan**, sesuai target 45–60 menit. Area ke-4 menjadi konten Threat tinggi. | 4 area |
| 2 | Serangan musuh | **Seperti Fire Emblem penuh:** tanpa niat terlihat. Musuh memilih sasaran setelah party bergerak; pemain membaca jangkauan bahaya. | "Niat musuh terlihat" di `spec.md`; usulan 2.0 di overhaul |
| 3 | Gugur | **Mode pilihan** saat mulai run: Classic (mati permanen) atau Casual (kembali setelah pertarungan). | Satu aturan gugur (keputusan #13–21 berlaku sebagian, lihat ronde berikutnya) |
| 4 | Prioritas | Setelah Fase 1, **class dikerjakan dulu** (ganti class, EXP class, skill mastery), baru map dan combat. Level karakter tetap menunggu musuh yang ikut naik level. | Urutan UI → map dan combat → class |

## Ronde 2

| No. | Topik | Keputusan | Menggantikan |
| --- | --- | --- | --- |
| 5 | Peluang kena | **Peluang kena dan critical** seperti Fire Emblem, tanpa rewind. | Overhaul pertanyaan 1 ("pasti kena + balasan + Break") |
| 6 | Pergantian class | Diminta dibuat lebih mirip Fire Emblem. Bentuknya belum diputuskan. | Masih terbuka |
| 7 | Classic | Bisa diselamatkan: yang gugur dapat dihidupkan selama run; bila run selesai tanpa itu, hilang selamanya. Casual: kembali setelah pertarungan. | – |
| 8 | Desain class | Disetujui: EXP, ganti class tanpa kehilangan progres, 3 slot mastery, pohon pertumbuhan. **Aturan promosi dan angka untuk 12 pertarungan masih terbuka.** | – |

### Akibat yang perlu dibawa ke perancangan

- `threats()` (tugas 1.2) tidak berlaku lagi setelah niat musuh dihapus. `reachOf` tetap dipakai: itu jangkauan bahaya Fire Emblem.
- Forecast dan HUD perlu peluang kena dan critical.
- Stat Hit, Avoid, Crit, dan Speed belum ada; dirancang di Fase 2 dari atribut.
- Bot simulasi membaca niat, jadi harus ditulis ulang. Combat perlu RNG ber-seed supaya `sim.test` bisa diulang.
- Peluang kena ditampilkan jujur memakai 2 lemparan atau hybrid ([True hit](https://fireemblemwiki.org/wiki/True_hit)), bukan 1 lemparan.
- Peringatan air pasang dan bala bantuan tetap ada: itu peringatan peta, bukan niat musuh.
- Tabel EXP di desain class memberi EXP untuk "aksi yang berhasil"; perlu aturan untuk aksi yang meleset.

## Ronde 3

| No. | Topik | Keputusan |
| --- | --- | --- |
| 9 | Promosi | **Tingkatan dipegang level karakter:** Lv 4, 7, dan 10 membuka Advanced, Master, dan Legendary untuk class mana pun yang syarat kebiasaannya terpenuhi. Poin class hanya membeli pohon class dan skill. Akibatnya level karakter dan level musuh dikerjakan bersama class (dimajukan dari Fase 2). Membuka lagi #45, tabel biaya katalog, dan resep Elite Crest. |
| 10 | Meleset | **Semua aksi ke musuh bisa meleset,** termasuk dorong dan tarik. |
| 11 | Classic, kru habis | Rekrut baru tanpa mastery mengisi kru; save tetap jalan. |
| 12 | Muat ulang | Lemparan acak ber-seed: langkah yang sama memberi hasil yang sama. |

## Ronde 4

| No. | Topik | Keputusan |
| --- | --- | --- |
| 13 | Balasan | **Serangan balik dan serangan dobel** dari selisih Speed, seperti Fire Emblem. |
| 14 | Support (Ikatan) | Tetap ditunda sampai versi 1 selesai. |
| 15 | Desain peta | [Disetujui](2026-12-13-map-design.md). Dikerjakan bersama Fase map dan combat. |
| 16 | Gambar | Lewat web Gemini. Pemilik masuk ke akunnya di browser. |

## Ronde 5

| No. | Topik | Keputusan |
| --- | --- | --- |
| 17 | EXP | EXP karakter dan EXP class **dipisah**. |
| 18 | Stat | Tiga lapis: atribut jadi bakat, stat ala Fire Emblem, class menambah keduanya, tanpa sistem senjata. **Stat tumbuh acak.** Rinciannya di [desain stat, level, dan EXP](2026-12-14-stat-dan-level-design.md). |
| 19 | Serangan balik | **Tidak ada.** Serang dua kali tetap. Menggantikan sebagian keputusan 13. |

Akibatnya Hit, Avoid, Crit, dan Speed dikerjakan bersama class, bukan menunggu Fase 2.
