# Monster bahan (rancangan tahap 3C-1)

Tanggal: 24 Desember 2026. Bagian ketiga tahap 3 dari `2026-12-19-memasak-dan-lapar-sang-kala-design.md`. Pemilik memilih arah "monster bahan makanan" lewat chat; rincian di bawah menunggu persetujuannya.

## Tujuan

Pertarungan ikut terasa seperti buku resep: yang dilawan bisa dimasak, dan memilih rute berarti memilih bahan. Sekarang hanya 5 dari 13 musuh biasa yang memberi bahan, tidak ada yang memberi ikan, sayur, atau bumbu, dan musuh diundi terpisah dari tempatnya.

## Termasuk

- Empat monster baru.
- Tiap tempat punya musuhnya sendiri.
- Bahan yang didapat terlihat sebelum rute dipilih.

## Tidak termasuk

- Latar siang hari (3C-2, rancangan sendiri).
- Tempat baru, boss baru, dan perubahan pada boss.
- Skeleton dan lich. Gambarnya ada, tetapi tidak cocok dengan tema bahan.
- Aturan bertarung baru. Keempat monster memakai peran dan status yang sudah ada.

## Pendekatan

| Pilihan | Kelebihan | Kekurangan |
| --- | --- | --- |
| **A. Monster bahan makanan (dipilih pemilik)** | Menyatu dengan memasak | Perlu gambar baru |
| B. Anak buah Nyxthar | Ceritanya lebih kuat | Tidak menambah bahan, perlu gambar baru |
| C. Tata ulang musuh lama | Tanpa gambar baru | Paling sedikit terasa baru |

Cara memasangnya: daftar pertarungan yang ada tetap dipakai, lalu tiap tempat menukar musuh yang tidak cocok dengan yang setara. Membuat daftar baru per tempat (8 tempat, 3 area) lebih bebas, tetapi keseimbangannya harus diatur ulang dari awal.

## Monster

| Nama di game (id) | Bahan | Cara bertarung | HP | Gerak | Damage | Lainnya |
| --- | --- | --- | --- | --- | --- | --- |
| Crab (`crab`) | Harbor Fish | Melindungi teman di sebelahnya | 18 | 2 | 2 | armored, bodyguard, guards, resist 1 |
| Mushroom (`mushroom`) | Wild Greens | Melempar spora beracun | 11 | 2 | 0 | ranged, charger, range 3, poison |
| Chili lizard (`chili_lizard`) | Rock Spice | Mengincar yang terlemah dan membakar dari jauh | 11 | 4 | 0 | ranged, hunter, range 3, burn |
| Boar (`boar`) | Game Meat | Menyeruduk sampai lawan terdorong | 20 | 4 | 3 | beast, shover |

Angka mengikuti musuh setara: crab dan boar menggantikan thug, mushroom dan chili lizard setara goblin. Angka ini titik awal dan boleh digeser setelah simulasi.

## Musuh per tempat

Yang tidak disebut tetap. Boss tidak pernah ditukar; pengawal dan gelombang susulan ikut ditukar.

| Tempat | Penukaran |
| --- | --- |
| Back Alley | goblin → mushroom, orc → thug, ogre → brute, dread mech → bouncer, dread suit → brute |
| Rooftops | seperti Back Alley, tetapi goblin dan thrower → chili lizard |
| Market Kitchen | seperti Rooftops, tetapi goblin → mushroom |
| Flooded Docks | thug dan orc → crab, goblin → thrower, ogre → brute, dread mech → bouncer, dread suit → brute |
| Iron Foundry | goblin dan harpooneer → scrap drone, thrower → chili lizard, orc → thug, ogre → dread suit, bouncer dan brute → dread mech |
| Whispering Forest | thug → boar, thrower → mushroom, harpooneer → goblin, bouncer dan dread mech → orc, dread suit → ogre |
| Magical Forest | seperti Whispering Forest, dan goblin serta harpooneer → mushroom |
| Mire Swamp | seperti Whispering Forest, tetapi thug → crab |

Tiap monster muncul di setidaknya satu tempat yang bahannya lain, jadi selalu ada tempat di mana ia menambah pilihan masakan. Penukaran terjadi satu kali, tidak berantai. Dihitung untuk 24 pertarungan di 8 tempat, total HP musuh menjadi 0,81 sampai 1,29 kali dari sekarang.

Run yang sedang berjalan ikut memakai susunan baru di pertarungan berikutnya. Tidak ada data save yang berubah.

## Bahan yang didapat

- Seperti sekarang, menang memberi satu bahan dari tempatnya dan paling banyak satu dari musuhnya.
- **Berubah:** bahan dari musuh memilih yang berbeda dari bahan tempatnya, bila ada. Sekarang selalu musuh pertama yang punya bahan. Tanpa perubahan ini, mushroom di hutan hampir selalu memberi sayur dua kali.
- Kartu rute dan panel sebelum bertarung menyebut bahannya di baris hadiah, misalnya `Reward: 25 coins, Wild Greens, Game Meat`. Kalau pantry penuh, aturan buang yang sekarang tetap berlaku.
- Orang, goblin, orc, dan ogre tetap tidak memberi bahan. Pertarungan yang hanya berisi mereka memberi bahan tempatnya saja.

## Gambar

Gaya mengikuti sprite musuh yang ada: piksel, garis tepi gelap, terbaca di ukuran papan. Tidak realistis dan tidak imut berlebihan. Bahannya harus langsung terbaca dari bentuknya: capit besar, tudung jamur, sisik merah seperti cabai, taring dan bulu tengkuk.

Tiap monster, semuanya di PixelLab:

| Gambar | Jatah |
| --- | --- |
| Berdiri menghadap kanan bawah | 1 |
| Berdiri menghadap kanan atas | 1 |
| Menyerang, dua arah | 2 |

Arah kiri dicerminkan. Gerak diam memakai gerakan napas yang sudah ada di game. Gambar terkena serangan dan tumbang dibuat dari gambar berdiri oleh skrip di `art/`.

Total 16 jatah, ditambah cadangan sampai 8 untuk gambar yang ditolak. Saldo pada 24 Desember 10, bertambah 5 tiap malam. Potret karakter tidak memakai jatah ini.

Urutannya: empat gambar berdiri dulu (4 jatah), ditunjukkan ke pemilik. Sisanya baru dibuat setelah disetujui. Yang ditolak diulang dari contoh itu.

## Batasan

- Aturan di `src/core`, data di `src/data`. Tidak ada dependency baru.
- Teks dalam game berbahasa Inggris.
- Bagian aturan bisa selesai lebih dulu, tetapi baru dipasang di game bila gambarnya ada. Monster tidak boleh tampil sebagai gambar sementara.

## Pemeriksaan

- **Tes:** semua hasil penukaran ada di daftar musuh, boss tidak tertukar, gelombang susulan ikut tertukar, bahan berbeda dari bahan tempatnya bila ada, dan bahan di kartu rute sama dengan yang diterima.
- **Keseimbangan:** simulasi run dibandingkan sebelum dan sesudah. Bila peluang menang di satu tempat bergeser lebih dari 10 poin, angka monsternya disesuaikan.
- **Di game:** tiap monster dilihat berdiri, menyerang, terkena, dan tumbang di empat arah; kartu rute di 1024x768 dan 1440x810.

## Diserahkan ke pembuat

- Nama field, pembagian berkas, dan skrip gambar.
- Letak kaki monster di petaknya.
