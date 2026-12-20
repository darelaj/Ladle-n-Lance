# Memasak dan cerita "Lapar Sang Kala" (rancangan)

Tanggal: 19 Desember 2026. Diputuskan pemilik lewat sesi tanya jawab. Dokumen ini menggantikan kalimat "Fokus gameplay, bukan cerita" dan tampilan malam di `docs/spec.md` untuk hal yang disebut di sini.

Acuan tampilan: berkas Figma "Ladle & Lance - Map References" (https://www.figma.com/design/ITFaCcHuDp7reNHgn8rvDN), section B.

## Tujuan

Memasak membuat tiap run terasa berbeda: pilihan rute menentukan bahan, bahan menentukan masakan, masakan mengubah cara bertarung. Giliran combat tidak boleh jadi lebih lama.

## Bukan tujuan

- Minigame memasak, memasak atau memakan di tengah combat.
- Sistem dialog atau cutscene panjang, mode permainan baru untuk penutup.
- Masakan menggantikan relic.

## Pendekatan yang dipertimbangkan

| Pendekatan | Untung rugi | Hasil |
|---|---|---|
| Tema dan istilah saja | Murah, tidak mengubah cara main | Ditolak |
| Bahan dan masakan di camp | Sedang, rute jadi "daftar belanja" | **Dipilih** |
| Memasak sebagai inti (juga di combat) | Banyak sistem diubah, giliran melambat | Ditolak |

Untuk pemakaian: satu panci bersama (dipilih), piring per karakter (camp terlalu lama), bekal di combat (ditolak pemilik).

## Cerita

- Sang penguasa tidak dapat memuaskan hasrat **Nyxthar, Swallower of Suns**. Nyxthar menelan matahari.
- Penguasa mengutus kru dapur, sambil menyembunyikan kegagalannya.
- **Cauldra**, kura-kura raksasa, adalah markas kru: camp, dapur, dan tempat upgrade terlihat.
- Monster adalah bahan (ala Dungeon Meshi). Manusia (preman, pelempar, dan lain-lain) adalah orang lapar dan pencuri bahan: dikalahkan, tidak pernah dimasak.
- Dunia mulai gelap dan makin terang tiap area. Boss menjaga bahan utama areanya.
- Akhir run adalah layar penutup: perjamuan disajikan.
- Party tumbang berarti dimakan. Classic: karakter dan bahan hilang. Casual: Nyxthar memuntahkan kru kembali. Buku resep, mastery masakan, upgrade Cauldra, class terbuka, dan Renown tetap ada.

Nama Nyxthar dan Cauldra belum dicek apakah sudah dipakai pihak lain.

## Memasak

- Hanya di camp, satu kali per camp, satu panci untuk seluruh party.
- 2 bahan utama, boleh ditambah 1 bahan ketiga yang memperkuat atau menambah efek.
- Satu masakan aktif, berlaku sampai tiba di camp berikutnya.
- Pemasak: siapa pun di roster yang masih hidup, termasuk cadangan. Dex menentukan peluang berhasil, Lck peluang hasil istimewa. Peluang tampil sebelum memasak.
- Tiga hasil: istimewa, berhasil, gagal ("bubur aneh": bonus kecil dan kerugian kecil). Bahan selalu habis.
- Kombinasi yang belum pernah dicoba hasilnya tersembunyi. Resep yang sudah tercatat memberi peluang berhasil lebih tinggi.
- Mastery tiga tingkat per masakan, permanen: peluang naik, efek sedikit lebih kuat, satu sifat tambahan.
- Bosan: masakan yang sama secara beruntun berefek 75%, lalu 50%, dan tidak menambah mastery. Satu selingan mengembalikannya.

## Bahan

- Lima jenis: daging, ikan, sayur, bumbu, aneh. Ditambah bahan khusus dari boss yang membuka resep spesial.
- Sumber: monster dan tempat. Toko hanya menjual bumbu dasar.
- 8 slot, bisa sampai 12 lewat item (hilang setelah run) dan upgrade permanen berbiaya Renown.
- Bahan bertahan di area asalnya dan satu area sesudahnya. Terbawa ke run berikutnya hanya kalau menang atau pulang selamat.

## Tahapan

Tiap tahap bisa dimainkan sendiri dan punya rencana sendiri.

1. **Bahan, panci, buku resep** (tampilan gaya sekarang). Rencana: `docs/superpowers/plans/2026-12-19-memasak-tahap-1.md`.
2. Tampilan gaya B (buku resep) untuk layar menu.
3. Cerita, Cauldra, musuh dan peta baru, aturan "dimakan" untuk Casual.

## Usulan yang belum dibahas dengan pemilik

Semua angka dan daftar berikut adalah usulan saya, dan boleh diubah. Angka tahap 1 ada di rencana.

- Daftar bahan, 15 masakan dasar dan 3 masakan spesial, besar bonus, rumus peluang, harga toko dan upgrade slot.
- Run baru dengan dapur kosong diberi 1 sayur dan 1 bumbu.
- Dapur penuh: bahan biasa yang paling dekat basi diganti bahan baru.
- Run yang ditinggalkan untuk memulai run baru dianggap gagal (bahan hilang).
- Ide "class pemasak mengubah hasil" belum disetujui dan **tidak** masuk tahap 1.
- Masih terbuka untuk tahap 3: nama sang penguasa, daftar musuh dan peta baru.
