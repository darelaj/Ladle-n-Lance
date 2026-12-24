# Cerita dan penutup (rancangan tahap 3A)

Tanggal: 22 Desember 2026. Bagian pertama tahap 3 dari `2026-12-19-memasak-dan-lapar-sang-kala-design.md`. Pemilik menyetujui isi 3A lewat chat; rincian di bawah menunggu persetujuannya.

## Tujuan

Pemain tahu kenapa kru berangkat, melihat dunia makin terang selama run, dan mendapat akhir yang berarti. Sekarang run berakhir dengan kotak "Run over: victory!".

## Bukan tujuan

- Mengubah aturan, angka, atau hadiah.
- Dialog, cutscene, atau mode baru.
- Cauldra (3B). Musuh, peta, dan latar pertarungan siang hari (3C).

## Pendekatan

| Pendekatan | Untung rugi | Hasil |
|---|---|---|
| Halaman buku untuk pembuka dan penutup, pencahayaan lewat kode | Memakai tampilan yang ada, hanya 4 gambar baru | **Dipilih** |
| Tiga versi tiap latar (malam, senja, siang) | Paling meyakinkan, tetapi puluhan gambar baru | Ditunda ke 3C |
| Teks saja tanpa gambar | Paling murah, tetapi penutupnya terasa sama seperti sekarang | Ditolak |

## Cerita

Gambar camp dan Street Sparring sudah menampilkan matahari rendah di cakrawala. Karena itu Nyxthar menelan **siang hari**, dan yang tersisa hanya bara matahari di cakrawala. Tidak ada gambar lama yang perlu diganti.

Teks dalam game (Inggris):

**Pembuka, "The Hunger of Nyxthar"**
1. Nyxthar, Swallower of Suns, has eaten the daylight. Only an ember of it still glows on the horizon.
2. The palace sent feast after feast. None was enough. The palace calls this a delay.
3. So now it sends the kitchen crew. Hunt the three great ingredients, and cook a meal worth a sun.

**Menang, "The Feast Is Served"**
1. Golden Stock, Deep Pearl and Ember Pepper: one table, one enormous guest.
2. Nyxthar eats, sighs, and gives the daylight back.

**Kalah, "Eaten"**
1. Nyxthar swallowed the crew whole.
2. Casual: It did not like the taste, and spat everyone back out.
2. Classic: It did not spit them back out.

**Pulang selamat, "Safely Home"**
1. The crew slipped away with whatever it could carry.
2. Nyxthar is still hungry. The table can wait for another day.

Di Classic, ketiga penutup menambah baris `Lost for good: <nama>, <nama>.` bila ada yang gugur, karena aturan yang ada menghapus mereka di setiap akhir run. Save lama tanpa mode mengikuti teks Casual, sama seperti aturannya.

## Layar

- **Pembuka:** gambar di halaman kiri, teks di kanan, stempel `Set out`. Muncul saat pemain memulai run dan belum pernah membacanya, termasuk di save lama. `Escape` kembali ke judul tanpa memulai run. Tombol `Story` di kaki layar judul membukanya lagi, dengan stempel `Back`.
- **Penutup:** halaman run selesai yang sekarang. Halaman kiri memuat gambar, bukan peta rute. Halaman kanan memuat judul, teks, `Brought home: ...`, dan stempel `To title`. Layar naik level tetap muncul lebih dulu.
- Tanpa gambar, halaman kiri menampilkan plat kosong seperti event tanpa gambar.

## Dunia makin terang

| | Area 1 | Area 2 | Area 3 |
|---|---|---|---|
| Meja, gambar camp dan toko | Lapisan biru malam | Lapisan ungu senja tipis | Seperti sekarang |
| Sekeliling papan tempur | Lebih gelap dari gambarnya (permintaan pemilik, 22 Des) | Lebih terang, hangat | Paling terang |

Papan, karakter, penanda petak, teks, dan halaman buku tidak ikut berubah, supaya tetap mudah dibaca. Latar pertarungan yang ada semuanya bergambar malam, jadi area 3 menjadi "malam yang terang benderang", belum siang. Siang sungguhan butuh gambar baru di 3C.

Layar judul tidak berubah.

## Gambar

Empat gambar 180x200, gaya sama dengan gambar event: `story_intro`, `ending_feast`, `ending_eaten`, `ending_home`. PixelLab `create_image_pixen`, minimal 4 jatah. Izin diminta lagi sebelum membuat, dan pemilik menyetujui hasilnya sebelum commit.

Nyxthar (diubah 25 Des atas permintaan pemilik): kodok sebesar gunung yang selalu tampak sebagai siluet jauh, tidak pernah potret dekat. Di pembuka ia menggigit sisa matahari di atas pelabuhan, di `ending_eaten` ia duduk di balik pegunungan dengan mulut tertutup, dan di `ending_feast` ia tidur menyamping, samar di langit siang. Pemandangannya dari PixelLab (`assets/source/nyxthar/`), siluetnya digambar `art/build_nyxthar.py`. Rancangannya asli, tidak meniru Kala Rau. Versi awalnya kepala raksasa tanpa badan.

## Selesai bila

- Run pertama dibuka dengan cerita, dan run berikutnya tidak.
- Tiga akhir run masing-masing punya halaman, dengan nama yang hilang di Classic.
- Tiga area terlihat berbeda di menu dan pertarungan, dan semua teks tetap terbaca.
- Hadiah dan aturan run sama seperti sebelumnya.

## Keputusan saya yang boleh diubah

- Semua teks Inggris di atas.
- Penguasa disebut "the palace", tanpa nama.
- Pemain lama ikut melihat pembuka sekali.
- Nama Nyxthar belum dicek apakah sudah dipakai pihak lain.
