# Cauldra, rumah yang tumbuh (rancangan tahap 3B)

Tanggal: 22 Desember 2026. Bagian kedua tahap 3 dari `2026-12-19-memasak-dan-lapar-sang-kala-design.md`. Pemilik sudah menyetujui daftar bangunan dan gambarnya lewat chat; rincian di bawah menunggu persetujuannya.

## Perubahan 25 Desember 2026: Cauldra sebesar gunung

Pemilik meminta Cauldra dan camp dibuat ulang, karena gambar lama tidak terasa berskala. Bagian ini menggantikan aturan gambar dan letak kru di bawah.

- Cauldra terlihat dari samping dan berjalan ke kanan, sebesar gunung. Bangunan, api, dan kru hanya pemandangan kecil di punggungnya: pohon 22 piksel, Pantry 26, orang 13.
- Semua lapisan dan orang kecil dibuat `python art/build_cauldra.py` dari `assets/source/cauldra/`. Gambar dasarnya PixelLab `create_image_pixen`, detail rendah dan garis tepi selektif, seed 42, aset `cb4e2e23-68f3-54e7-906c-569776c1998a`. Kebun dan tungku digambar per piksel di skrip itu.
- Titik kaki kru ada di `src/scenes/homeArt.ts`, melingkari api di x 200. Tidak ada lagi susunan berjajar.
- Papan nama kru menjadi satu baris di atas kartu, dan catatan camp pindah ke kanan atas.
- Di jendela yang lebih sempit dari gambar, sisi ekor yang terpotong, bukan wajahnya.

## Tujuan

Kru punya rumah yang terlihat tumbuh. Renown yang dibawa pulang berubah menjadi bangunan di punggung Cauldra, dan bangunan itu tampak di setiap camp. Sekarang satu-satunya upgrade rumah adalah baris "Bigger pantry" di layar judul, dan camp selalu terlihat sama.

## Bukan tujuan

- Bangunan yang menambah stat, damage, atau HP dalam pertarungan.
- Cauldra sebagai tokoh yang berbicara, diberi makan, atau punya level sendiri.
- Membeli bangunan di tengah camp.
- Gambar berbeda untuk tiap tingkat bangunan. Bisa menyusul bila jatah PixelLab cukup.
- Musuh, peta, dan latar siang hari (3C).

## Pendekatan

| Pendekatan | Untung rugi | Hasil |
|---|---|---|
| A. Camp pindah ke punggung Cauldra, upgrade tetap satu baris teks | Paling murah, tetapi rumahnya tidak pernah berubah | Ditolak |
| B. Rumah tumbuh: empat bangunan yang terlihat, masing-masing dengan satu manfaat kecil | Satu gambar dasar dan empat gambar bangunan | **Dipilih** |
| C. Cauldra sebagai tokoh dengan kebutuhan dan level sendiri | Paling hidup, tetapi butuh sistem dan tulisan baru | Mungkin nanti |

Untuk gambarnya, versi yang digambar lewat kode ditolak pemilik. Yang dipakai adalah gambar PixelLab dengan gaya `camp.png`.

## Bangunan

| Bangunan | Tingkat dan harga (Renown) | Manfaat |
|---|---|---|
| Pantry | 4 tingkat: 10, 15, 20, 25 | +1 tempat bahan per tingkat (sudah ada, tidak berubah) |
| Garden | 2 tingkat: 15, 25 | Di camp pertama tiap area: 1 Wild Greens. Tingkat 2 menambah 1 Rock Spice |
| Stove | 2 tingkat: 15, 25 | Peluang masak berhasil +5%. Tingkat 2 menjadi +10% |
| Sick tent | 2 tingkat: 20, 30 | Cedera sembuh setelah 1 pertarungan menang di bangku cadangan, bukan 2. Tingkat 2 menambah 1 perawatan gratis per area |

Totalnya 200 Renown. Run yang menang membawa sekitar 36 atau lebih, jadi rumah penuh butuh sekitar enam run menang bila Renown tidak dipakai untuk hal lain.

### Aturan rinci

- **Kapan berlaku:** run membawa tingkat bangunan saat berangkat, sama seperti ukuran pantry sekarang. Bangunan yang dibeli saat ada run berjalan baru berlaku di run berikutnya. Halaman Cauldra memberi tahu hal ini.
- **Garden:** panen terjadi saat tiba di camp pertama setiap area, termasuk camp tempat run dimulai. Di awal run, panen masuk setelah isi pantry dibawa dan setelah bahan awal diberikan, jadi panen tidak membatalkan bahan awal. Panen hanya mengisi tempat kosong; bila penuh, hasilnya hilang. `addStock` tidak bisa dipakai begitu saja, karena pada pantry penuh ia membuang bahan yang paling basi. Memuat ulang save tidak memberi panen kedua.
- **Stove:** bonus dijumlahkan sebelum batas 30–95%, dan peluang yang tampil di panel Cook sudah memasukkannya. Peluang masakan "great" tidak berubah.
- **Sick tent, perawatan gratis:** menyembuhkan satu cedera pilihan pemain di camp, tanpa perlu Baker. Pulih setiap masuk area baru dan tidak menumpuk. Tidak menghapus Fragile dan tidak menghidupkan yang gugur. Perawatan dari Baker tetap ada dan terpisah.
- **Teks istirahat** (`Resting 1/2` dan "Benching someone for 2 won fights") mengikuti angka run yang sedang berjalan.
- **Tumbang, pulang, atau menang:** bangunan tidak pernah hilang. Hanya `Delete save` yang menghapusnya.

### Save lama

- Slot pantry yang sudah dibeli tetap dihitung sebagai tingkat Pantry. Tidak ada Renown yang dikembalikan atau hilang.
- Save dan run tanpa data bangunan dianggap belum punya Garden, Stove, dan Sick tent.
- Tingkat yang melebihi batas atau bukan bilangan bulat membuat data save ditolak, sama seperti data rusak lain.

## Layar

### Camp

- Gambar camp hutan diganti punggung Cauldra di setiap camp. Gambar dasar 480x270 ditumpuk dengan satu gambar transparan berukuran sama per bangunan, jadi letaknya sudah tetap.
- Bangunan tampil sejak tingkat 1, menurut tingkat yang dibawa run itu. Pantry tampil bila `pantryBase` run di atas ukuran dasar, jadi run lama yang sedang berjalan juga benar. Yang belum dibeli berarti lempeng tempurung kosong.
- Urutan tumpukan dari belakang: Sick tent, Pantry, Garden, Stove.
- Cahaya area dari 3A tetap berlaku di atas gambar dan bangunannya. Lingkaran terang di sekitar api tidak perlu digeser, karena letak apinya sama.
- Kru melingkari api, paling banyak enam orang seperti sekarang. Yang berdiri di kanan api dicerminkan supaya semua melihat ke api. Titik kaki dalam piksel gambar 480x270, disetujui untuk jendela 1440x810:

| Jumlah kru | Titik kaki (x, y) |
|---|---|
| 1 | (272, 138) |
| 2 | (244, 138), (300, 138) |
| 3 | (195, 192), (272, 138), (349, 192) |
| 4 | (195, 192), (244, 138), (300, 138), (349, 192) |
| 5 | (186, 196), (222, 136), (272, 140), (322, 136), (358, 196) |
| 6 | (186, 196), (206, 136), (252, 140), (296, 140), (342, 136), (358, 196) |

- **Papan nama kru tidak boleh tertutup kartu di bawah.** Di jendela pendek atau sempit (misalnya 1536x730, 1366x650, 1024x768), titik kaki di y 192-196 terlalu rendah. Di sana kru kembali berjajar di belakang api seperti sekarang (kaki di sekitar y 140-151). Menggeser seluruh gambar ke atas bukan jalan keluar, karena kepala Cauldra ikut terpotong.
- Bila Garden memberi hasil, catatan camp menyebutnya, misalnya `From the garden: Wild Greens.`
- Di Infirmary ada tombol `Sick tent treats <cedera>` selama perawatan gratis masih ada.

### Halaman Cauldra

- Layar judul: baris `Cauldra` menggantikan `Bigger pantry`, dengan nilai `<tingkat dibeli>/10 built`. Baris ini tetap ada setelah semuanya selesai, supaya rumahnya bisa dilihat.
- Isinya gambar Cauldra selayar penuh seperti di camp, tanpa kru, dengan empat kartu kertas di bawah: Sick tent, Garden, Pantry, Stove. Bangunan langsung muncul di gambar begitu dibeli.
- Tiap kartu memuat tingkat (`Level 1 of 2`), nama, manfaat tingkat berikutnya, dan harganya. Klik membeli satu tingkat. Kartu yang tidak terjangkau tidak bisa diklik tetapi harganya tetap terbaca. Kartu yang selesai bertuliskan `Complete` dan memuat manfaat yang dimiliki.
- Di atas: judul `Cauldra`, Renown yang dimiliki, dan satu kalimat. Saat ada run berjalan, kalimatnya `New buildings are ready from the next run.`
- Stempel `Back` di kanan bawah, dan `Escape` juga kembali ke judul.
- Rancangan awal menaruh gambar di halaman kiri buku dan daftar di kanan. Itu diubah karena halaman buku terlalu sempit untuk gambar ini pada ukuran piksel yang sama.

### Cerita

Pembuka mendapat satu baris terakhir: `Cauldra, the old turtle, carries the camp on her back.` Pemain yang sudah membaca pembuka tidak dipaksa membacanya lagi.

## Gambar

Tersimpan di `assets/source/cauldra/`: `cauldra.png` (dasar), `cauldra_tent.png`, `cauldra_garden.png`, `cauldra_pantry.png`, `cauldra_stove.png`. Semuanya 480x270 dan sudah di posisi akhir yang disetujui pemilik. Saat dipasang, berkasnya dipindah ke `assets/illustrations/`. `camp.png` dipindah ke `assets/source/`, karena masih menjadi acuan gaya.

Asalnya PixelLab, enam jatah pada 22 Desember 2026: dua contoh dasar (yang dipakai aset `7c95ba5c-4414-59a3-a8f6-283570cc34ee`, seed 22) dan satu edit `edit_image_pixen` per bangunan. Lantai kayu tenda, alas bundar tungku, dan kaleng penyiram dibuang dengan memotong gambar; bayangan di bawah tenda, Pantry, dan tungku ditambahkan.

## Batasan

- Aturan rumah ada di `src/core`, angkanya di `src/data`. Tidak ada dependency baru.
- Teks dalam game berbahasa Inggris, ukuran terkecil 14px, dan satu stempel merah per layar.
- Tanpa bangunan apa pun, semua angka permainan sama persis dengan sekarang.

## Pemeriksaan

- **Tes:** pembelian (harga, batas, Renown kurang), panen (tiap area, pantry penuh, muat ulang), peluang masak dan batas 95%, istirahat 1 pertarungan, perawatan gratis per area, save lama dan save rusak.
- **Di game:** camp tanpa bangunan dan dengan semua bangunan, area 1 dan area 3, kru satu, empat, dan enam orang, di 1024x768, 1366x650, 1536x730, 1440x810, dan 1920x1080. Halaman Cauldra di ukuran yang sama.

## Diserahkan ke pembuat

- Nama field dan pembagian berkas.
- Kata-kata persis di kartu, asalkan menyebut manfaat dengan angkanya.
- Susunan kartu di layar sempit.

## Belum diputuskan

- Nama Cauldra dan Nyxthar belum dicek apakah sudah dipakai pihak lain. Ini perlu dilakukan sebelum game dirilis, dan tidak menghalangi 3B.
