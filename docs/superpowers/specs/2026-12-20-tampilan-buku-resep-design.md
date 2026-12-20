# Tampilan buku resep (rancangan tahap 2)

Tanggal: 20 Desember 2026. Tahap 2 dari `2026-12-19-memasak-dan-lapar-sang-kala-design.md`. Pemilik memilih cara "buku + ilustrasi pixel" dan menyetujui gaya contoh tab Cook.

Acuan gaya: `docs/concept/ui/recipe-book-cook.html` (buka lewat `npm run dev`, alamat `/docs/concept/ui/recipe-book-cook.html`). Acuan suasana: Figma "Ladle & Lance - Map References", section B.

## Tujuan

Semua menu di luar pertarungan terasa seperti membuka buku resep milik kru: hangat, terang, dan mudah dibaca. Pemain tetap menemukan semua yang ada sekarang, tanpa langkah tambahan.

## Bukan tujuan

- Mengubah aturan, angka, atau isi game.
- Mengubah layar pertarungan. HUD pertarungan tetap gelap.
- Meniru lukisan konsep persis. Ilustrasi mengikuti pixel art game.
- Cerita Nyxthar, Cauldra, dan dunia yang makin terang. Itu tahap 3.

## Pendekatan yang dipertimbangkan

| Cara | Untung rugi | Hasil |
|---|---|---|
| Buku CSS saja | Murah, tetapi camp, toko, dan event kurang hidup | Ditolak |
| Buku CSS + ilustrasi pixel | Hangat dan serasi dengan karakter; perlu membuat 9 gambar | **Dipilih** |
| Lukisan penuh sebagai latar | Paling mirip konsep; bentrok dengan pixel art dan sulit menyesuaikan layar | Ditolak |

## Gaya bersama

- **Buku:** dua halaman perkamen di dalam sampul kulit merah, di atas meja kayu. Garis tepi keras, tanpa sudut membulat dan tanpa cahaya.
- **Warna:** tinta `#3a2314`, tinta pudar `#75553a`, kertas `#f3e4bf`, garis `#c9a873`, merah `#a8322a`, hijau `#41692b`, emas tulisan `#8a5a0e` (bintang). Emas terang `#d99a34` hanya untuk isian dan hiasan. Hijau dan emas ini lebih gelap dari contoh, supaya tulisannya terbaca.
- **Arti warna:** merah = aksi dan pilihan, hijau = bonus, merah dengan tanda minus = kerugian. Arti tidak pernah hanya lewat warna.
- **Tombol:** aksi utama tiap layar berupa cap merah, hanya satu per layar. Aksi lain berupa kertas bergaris.
- **Tab:** pembatas di atas buku untuk layar, pembatas di sisi kanan untuk isi halaman kanan.
- **Huruf:** Pixelify Sans seperti sekarang, angka memakai huruf pengganti yang sudah ada. Teks paling kecil 14px.
- **Gerak:** cap saat hasil keluar. Dimatikan bila pemain meminta gerak dikurangi.

Gaya ini hanya berlaku di dalam buku. Tombol dan bingkai yang sama juga dipakai layar pertarungan, jadi gaya lama tidak boleh berubah untuk pertarungan.

## Ukuran layar

- **1440x810:** dua halaman, semua isi Cook, Party, dan Gear terlihat tanpa menggulir.
- **1024x768:** tetap dua halaman dan buku mengisi layar. Teks tidak diperkecil; jaraknya yang dirapatkan. Daftar panjang boleh digulir di dalam halamannya, tetapi tombol utama selalu terlihat.
- **Di bawah 1024:** satu halaman bertumpuk, seperti perilaku sekarang.

## Layar

| Layar | Halaman kiri | Halaman kanan |
|---|---|---|
| Cook | Dapur, panci, pemasak | Masakan atau daftar resep |
| Party | Kartu kru aktif dan cadangan | Orang yang dipilih: stat, sifat, gear, cedera |
| Gear | Orang yang dipilih dan 3 slot | Tas, dengan perbandingan terhadap gear yang dipakai |
| Class dan Skills | Isi sekarang di atas kertas, satu bidang selebar buku | |
| Peta rute | Peta perkamen, rute sekarang digambar dengan tinta dan cap lilin | Tempat yang ditunjuk atau pilihan jalan, lalu tombol pergi |
| Event | Ilustrasi | Judul, cerita, pilihan |
| Rekrut, harta, pilih relic | Gambar orang atau barang yang sudah ada | Keterangan dan pilihan |
| News, naik level | Lembar catatan di atas buku | |

Dua layar bukan buku:

- **Camp:** ilustrasi api unggun selebar layar dengan kru yang sebenarnya berdiri di depannya, lalu lima kartu: Party, Gear, Cook, Class & Skills, Infirmary, dan tombol lanjut.
- **Toko:** ilustrasi kios, dengan barang sebagai kartu harga kertas. Penyaring All, Gear, Supplies, Training, dan Forge tetap ada.

**Layar judul** tetap memakai dermaga dan kru yang sekarang. Menunya menjadi kertas, sedangkan Loadout dan Growth dibuka sebagai buku.

Keterangan yang sekarang hanya muncul saat kursor menunjuk tetap ada, dan semua layar tetap bisa dipakai dengan keyboard seperti sekarang.

## Ilustrasi

Sembilan gambar: meja (pinggirannya saja, karena tertutup buku), camp, kios toko, dan enam event (Back Alley Tinker, Forgotten Shrine, Street Sparring, Scrap Peddler, Night Kitchen, Smugglers Cache).

- Pixel art dengan ukuran titik yang sama seperti karakter, tanpa teks di dalam gambar, tanpa tokoh yang mirip kru (kru digambar dari sprite asli).
- Satu contoh, camp, dibuat dan disetujui pemilik dulu. Gambar lain mengikuti gaya contoh itu.
- Tiap gambar disetujui pemilik sebelum masuk game. Asal-usulnya dicatat di `assets/README.md`.
- Semua layar harus sudah layak tanpa gambar: latar polos bergaya sama dipakai sampai gambarnya ada.

Delapan ikon bahan dan mangkuk masakan dari contoh dipakai sebagai aset pertama.

## Urutan pengerjaan

Tiap langkah bisa dimainkan. Layar yang belum dikerjakan tetap memakai gaya lama.

1. Dasar buku dan tab Cook.
2. Party dan Gear.
3. Peta rute, event, rekrut, harta, relic, News, naik level.
4. Camp dan toko.
5. Layar judul, Loadout, dan Growth.
6. Class dan Skills, terakhir, karena pohon skill masih dikerjakan sesi lain.
7. Ilustrasi. Contoh camp boleh dibuat kapan saja; sisanya setelah contoh disetujui.

## Selesai berarti

- Tidak ada layar menu bergaya lama yang tersisa, dan layar pertarungan sama seperti sebelumnya.
- Semua aksi yang ada sekarang masih bisa dilakukan dari layar yang sama.
- Dicek di 1440x810 dan 1024x768: tidak ada teks terpotong, bertumpuk, atau sulit dibaca di atas kertas (kontras minimal 4,5:1).

## Pilihan yang disetujui bersama rancangan ini

- Camp dan toko berupa ilustrasi penuh, bukan halaman buku (mengikuti konsep B).
- Kartu Cook ditambahkan di camp; konsep B dibuat sebelum ada memasak.
- Satu peta perkamen untuk semua suasana, dibedakan warna dan nama, bukan satu lukisan per suasana.
- Layar judul mempertahankan dermaga.
- Toko juga menampilkan Infirmary bila ada yang perlu dirawat. Keterangan Splint Kit dan Smelling Salts menjanjikannya, tetapi layar toko sekarang tidak menampilkannya. (Ditambahkan saat menulis rencana.)
- Di Gear, Class, dan Skills, orang dipilih lewat deretan potret di dalam buku. (Ditambahkan saat menulis rencana.)
- Alat pembuat gambar: PixelLab untuk contoh camp; bila hasilnya kurang, Gemini seperti lembar terrain sebelumnya.
