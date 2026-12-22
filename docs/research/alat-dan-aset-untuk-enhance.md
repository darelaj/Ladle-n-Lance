# Alat, aset, dan mesin untuk memperbagus game

Dicari 22 Desember 2026 di GitHub, itch.io, OpenGameArt, Kenney, npm, dan catatan rilis Phaser. Belum ada yang dipasang atau diunduh. "Dicek" berarti halaman atau README aslinya dibaca, bukan alatnya dicoba.

## Kekurangan game sekarang

| Bagian | Keadaan |
| --- | --- |
| Suara dan musik | Dibuat dari osilator di `src/scenes/audio.ts`, tanpa rekaman |
| Efek serangan | 6 strip, 4 frame, 32x32 (`assets/fx/`) |
| Animasi | Bram, Clover, Hector, Pippa, dan musuh belum punya animasi jalan |
| Cahaya | Baru percobaan di browser (Back Alley) |
| Mesin | Phaser 4.2.1; versi terbaru 4.3.0 (10 Desember 2026) |

## Mesin game

**Tetap di Phaser, naikkan ke 4.3.0.** Aturan game ada di `src/core` tanpa Phaser, jadi pindah mesin mungkin dilakukan, tetapi semua layar di `src/scenes` harus ditulis ulang.

| Pilihan | Penilaian |
| --- | --- |
| Phaser 4.3.0 | Dianjurkan. Pekerjaan render per draw call dikurangi. Tint dua warna (`MULTIPLY_ADD`) cocok untuk kilat saat terpukul. Risiko: garis dan lingkaran dari Graphics digambar dengan cara baru sehingga tampak lain; bisa dikembalikan dengan `render.sdfShapes: false`. Periksa sorotan petak dan bar HP |
| Lampu bawaan Phaser (`setLighting`, normal map, lampu kerucut) | Sudah ada di 4.2. Coba bila cahaya percobaan dirasa kurang. Perlu normal map dan mengganggu pengelompokan sprite |
| World3D (baru di 4.3) | Dunia 3D kecil bergaya konsol 32-bit. Papan harus dibuat ulang, jadi tidak sekarang |
| Godot 4 | Editor lengkap dan cahaya 2D/3D matang, tetapi tulis ulang dan unduhan web lebih besar |
| PixiJS | Hanya penggambar; adegan, suara, dan input harus dibuat sendiri |
| Electron atau Tauri | Untuk rilis desktop/Steam nanti. Contoh nyata: Desktop Heroes (Phaser + Electron) di Steam |

## Aset siap pakai

| Aset | Isi | Lisensi | Cocok untuk |
| --- | --- | --- | --- |
| [PVFX Foundry](https://nerijs.itch.io/pvfx-foundry) | 453 efek piksel, ada kelompok isometrik; versi "Strict" berpalet terbatas; ekspor Phaser | CC0, dicek | Serangan, sembuh, racun, api, jebakan |
| [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) | 130 suara | CC0, dicek | Pukulan, dorongan, tabrakan tembok |
| [Kenney RPG Audio](https://kenney.nl/assets/rpg-audio) | 50 suara | CC0, dicek | Langkah, senjata, buku |
| [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds) | 100 suara | CC0, dicek | Tombol dan menu |
| [The Old Tower Inn](https://opengameart.org/content/medieval-the-old-tower-inn), [Minstrel Dance](https://opengameart.org/content/medieval-minstrel-dance), [King's Feast](https://opengameart.org/content/medieval-kings-feast) (RandomMind) | Musik kedai, versi penuh dan berulang | CC0, dicek | Camp, peta, judul |
| [Heartfelt Battle](https://opengameart.org/content/heartfelt-battle-loopable-fantasy-stringspianohorn) | Musik tempur berulang, gesek/piano/horn | CC0, dicek | Pertarungan |
| [Kitchen Interaction SFX](https://summerssounds.itch.io/kitchen-interaction-sound-effects-essentials) | 45 suara dapur: wajan, pisau, panci | $1.99. Boleh komersial, berkas asli tidak boleh disebar ulang, jadi jangan masuk repo publik | Memasak |

Musik belum didengarkan, jadi cocok atau tidaknya dengan suasana harus dinilai pemilik. Lagu tempur bernuansa rakyat (akordeon) yang jelas CC0 tidak ditemukan.

## Alat pembuat

| Alat | Fungsi | Lisensi dan biaya | Catatan |
| --- | --- | --- | --- |
| [spritefx](https://github.com/HoangLong256/spritefx) | Membuat efek piksel dari JSON, tiap frame diperiksa otomatis | MIT, gratis, lokal, Python 3.11+ | Untuk efek khas dapur yang tidak ada di PVFX: cipratan sup, uap, tepung |
| [SpriteCast](https://github.com/Sunghwan0112/spritecast) | Karakter berjalan dan menyerang dari satu gambar, dipandu model 3D, sudut isometrik 2:1, dengan bayangan | MIT; API OpenAI: sekitar $0.75 per jalan 8 arah lewat mannequin, $2.9 lewat Tripo | Paling cocok dengan sudut papan. Ada mode coba tanpa kunci. Jalur mannequin bisa bergetar antar frame |
| [sprite-gen](https://github.com/aldegad/sprite-gen) | Satu gambar menjadi lembar animasi, dengan pemeriksaan gerak dan ekspor Phaser | Apache-2.0; memakai login ChatGPT (Codex) atau Grok, atau kunci Gemini berbayar | Menarik bila pemilik sudah berlangganan ChatGPT. Pembuatnya masih menandai jalan/lari sebagai eksperimental |
| [Bfxr2](https://www.bfxr.net/) | Pembuat suara: langkah, benda pecah, benturan, kain | MIT, gratis, di browser | Mengisi suara yang tidak ada di Kenney |
| [Pixel VFX Codex](https://github.com/888wing/pixel-vfx-codex) | 138 efek dengan kamera isometrik 30° | MIT | Acuan gerak jurus besar; hasilnya kode, bukan strip |

Alat-alat ini saling menggantikan. Untuk animasi cukup pilih satu setelah diuji pada Hector.

## Tidak dianjurkan

- **SpriteKiln**: perlu sekitar 73 GB model dan hanya diuji di Mac 48 GB. Laptop ini memakai RTX 3050.
- **phaser4-gamedev (Yakoub-ai)**: 26 skill, tumpang tindih dengan skill Phaser resmi yang sudah terpasang.
- **hd2d-world-builder**: untuk peta 3D di Godot; ambil panduan teksturnya saja.
- **Codixel**: menyarankan memakai gambar acuan, tumpang tindih dengan `pixel-art-studio`.
- **RPG Essentials SFX (Leohpaz)**: boleh komersial, tetapi tidak CC0 dan ada larangan sebar ulang.
- **Bloom Phaser di seluruh layar**: pada percobaan menambah sekitar 20 ms per gambar di laptop ini.

## Urutan yang disarankan

1. Suara dan musik CC0. Pengaruh terbesar, tanpa akun atau biaya.
2. Efek serangan dari PVFX, versi Strict.
3. Phaser 4.3.0, dengan pemeriksaan sorotan petak dan bar HP.
4. Cahaya gaya HD-2D di Back Alley (percobaan sudah ada).
5. Animasi: uji Hector dengan nb3-pixel dan satu alat lain, lalu pilih.

## Sumber lain

- [Catatan rilis Phaser 4.3.0](https://github.com/phaserjs/phaser/blob/master/changelog/v4/4.3/CHANGELOG-v4.3.0.md)
- [Lampu dinamis Phaser 4](https://phaser.io/news/2026/05/phaser-4-dynamic-lighting)
- [Desktop Heroes di Steam](https://phaser.io/news/2026/04/desktop-heroes-phaser-electron-steam)
- [Perbandingan mesin web 2026](https://app.cinevva.com/guides/web-game-engines-comparison) (sumber sekunder)
- [Pengembang Into the Breach tentang kejelasan UI](https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-)
