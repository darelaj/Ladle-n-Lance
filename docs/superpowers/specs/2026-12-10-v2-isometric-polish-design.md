# Rancangan v2: Isometrik, tinggi petak, dan pixel art

Tanggal: 2026-12-10. Status: disetujui pemilik (2026-12-10). Bahasa dokumen: Indonesia; teks di dalam game: Inggris.

## Maksud dan alasan

v1 adalah prototipe yang mekanik inti dan alurnya sudah jalan (combat, class, camp, rekrut, boss, simpanan) tetapi tampilannya kotak dan teks polos ("barebones"). v2 membuat game ini terasa seperti game sungguhan: pixel art bergaya Final Fantasy Tactics, grid isometrik "3D-ish", dan antarmuka yang ikut bergaya sama. Pemilik tidak bisa menggambar, jadi seni dihasilkan layanan AI lalu dirapikan agent (lihat Pipeline seni).

Tinggi petak ikut menjadi aturan gameplay, bukan hanya tampilan, supaya dorong/tarik/air yang jadi ciri game ini makin taktis (jatuh dari tebing, tempat tinggi).

## Tujuan

1. Peta punya tinggi per petak; gerak, serang, dorong, tarik, air, dan AI musuh memahami tinggi.
2. Combat digambar isometrik (petak berbalok, sprite karakter di atasnya, urutan gambar benar, klik membaca petak isometrik).
3. Sprite karakter dan musuh pixel art yang tidak "polosan": kepala besar ekspresif (sekitar 2,5-3 kepala), rambut dan pakaian berlapis, outline gelap, warna kaya, siluet dan warna dominan khas tiap class. Empat arah hadap (dua digambar, dua hasil cermin) dan animasi dasar (idle, jalan, serang, kena pukul, jatuh).
4. Medan pixel art bertekstur (rumput, batu bata, lumut, air, tangga, properti seperti tong dan sumur).
5. Antarmuka bergaya tactics: petak bisa dituju menyala, ikon status dan HP di atas unit, panel info unit, potret karakter, tombol aksi bergaya.
6. Berkas sumber seni (lembar asli, ID aset PixelLab) dan skrip pengolahnya disimpan di repo (aset di `assets/`, skrip di `art/`), sehingga agent lain bisa memproses ulang atau menambah aset dengan gaya yang sama.

## Bukan tujuan

- Fitur "setelah versi 1" (Ikatan, Pekerjaan sampingan, Musuh ber-class, Bekas luka, Julukan) tidak masuk v2 kecuali pemilik minta.
- Musik dan efek suara tidak termasuk (belum diminta).
- Tidak ada class, gear, atau musuh baru selain yang sudah ada di v1.
- Tidak ada 3D sungguhan (kamera dan model 3D).

## Anti-tujuan (dianggap gagal walau secara teknis jalan)

- Tampilan baru indah tetapi petak yang bisa dituju, niat musuh, atau tinggi petak sulit dibaca.
- Aturan tinggi bocor ke `src/core` lewat Phaser atau proyeksi layar (inti harus tetap murni TypeScript).
- Seni yang gayanya tidak konsisten antar karakter, musuh, dan medan.
- Aset yang tidak bisa ditelusuri asalnya (lembar sumber, prompt, atau ID PixelLab tidak disimpan).

## Batasan

- `src/core` tanpa Phaser; angka tinggi, batas lompat, bonus, dan damage jatuh ada di `src/data/balance.ts`; isi peta di `src/data`.
- Aturan v1 tetap: bahasa teks game Inggris, satu task satu commit, tes dulu, tes seperlunya (bukan seluruh suite tiap kali), commit hanya atas nama pemilik tanpa atribusi Claude.
- Skala pixel selalu bilangan bulat; tanpa penghalusan (nearest neighbour).
- Format simpanan tetap bisa dimuat; peta yang sudah ada diberi tinggi 0 secara bawaan.

## Pendekatan yang dipertimbangkan

| Pendekatan | Isi | Kelebihan | Kekurangan |
|---|---|---|---|
| **A. Proyeksi manual di Phaser (dipilih)** | Posisi layar dihitung dari (x, y, tinggi); balok petak dan sprite digambar dengan urutan manual | Sederhana, inti tidak berubah, klik petak dihitung dengan rumus | Urutan gambar dan klik ditulis sendiri (mudah untuk peta 7-11) |
| B. Tilemap isometrik Phaser | Memakai fitur peta bawaan | Sebagian kerja tersedia | Dukungan beda tinggi per petak terbatas |
| C. 3D sungguhan (world3d) | Kamera dan model kotak | Tinggi dan cahaya alami | Bukan pixel art murni; bertentangan dengan tujuan |

Pemilik memilih A (disetujui dalam percakapan). Empat arah hadap karakter, dua digambar dan dua dicerminkan, juga disetujui.

## Keputusan yang sudah diambil pemilik

- Gaya: pixel art isometrik ala Final Fantasy Tactics; sprite tidak boleh polos.
- Tinggi petak ikut aturan gameplay.
- Pipeline seni (diputuskan setelah uji coba): pemilik membuat lembar 8 arah karakter dan musuh di Gemini web, gaya lembar ketiga Sally (disukai pemilik dibanding karakter buatan PixelLab); skrip mengembalikannya ke pixel asli; PixelLab (MCP, akun trial) mengimpor dan membuat animasi serta petak medan. Berlangganan PixelLab belum diputuskan.
- Contoh awal (Sally + terrain isometrik) dinilai cukup sebagai gambaran awal, boleh dipoles. Skrip contoh ada di `.superpowers/spike/` (sally2.py, tiles.py) sebagai titik awal; tidak masuk repo apa adanya.

## Usulan saya (belum diputuskan pemilik; boleh dikoreksi)

- **Aturan tinggi awal:** tiap petak punya tinggi bulat >= 0. Unit hanya bisa naik/turun sejauh `jumpHeight` per langkah (usulan 1 saat naik, 2 saat turun). Serangan dari tempat lebih tinggi +bonus damage, dari lebih rendah -bonus (angka kecil). Unit yang didorong/ditarik melewati tebing jatuh dan menerima damage jatuh sebanding selisih tinggi; jatuh ke air tetap membuatnya basah. Penyerang jarak jauh mendapat jangkauan tambahan dari tempat tinggi. Semua angka di `balance.ts` dan disetel lewat sim.
- **Format peta:** tambahan baris tinggi per baris peta (mis. angka 0-9 per petak) di `MapDef`, bawaan 0 sehingga peta lama jalan.
- **Ukuran seni:** petak 64x32 dengan 14 pixel per tingkat tinggi; sprite pada kanvas 64x64 (figur sekitar 52 pixel). Game memakai empat arah serong; animasi dibuat untuk serong tenggara dan timur laut, dua lainnya dicerminkan.
- **Urutan pekerjaan** (satu fase satu rangkaian task): 1) tinggi di aturan inti + peta + AI + tes + sim; 2) renderer isometrik dengan seni sementara; 3) seni: karakter dan musuh (4 arah + animasi), medan, properti; 4) antarmuka bergaya tactics; 5) poles dan penyetelan ulang setelah dimainkan.
- **Penyimpanan seni:** atas permintaan pemilik semua aset ada di `assets/` (lembar sumber di `assets/source/<nama>/`, PNG siap pakai dan atlas di `assets/`), dimuat lewat `import` Vite; skrip pengolah di `art/`. Animasi diam, kena pukul, dan jatuh dibuat dengan tween di kode; jalan dan serang dari PixelLab. Boss boleh dicoba dengan gaya acuan khusus. Syarat hak pakai Gemini dan PixelLab diperiksa sebelum aset masuk repo publik. `docs/ART.md` memuat palet, ukuran, aturan siluet, dan ringkasan gaya referensi (tanpa menyimpan screenshot berhak cipta di repo publik).
- **Tes:** aturan tinggi diuji di inti (gerak, lompat, jatuh, dorong lewat tebing, AI); simulasi 200 seed diperluas dengan peta bertinggi; seni diperiksa dengan pratinjau (tanpa tes otomatis).

## Diserahkan ke pembangun

- Angka pasti aturan tinggi dan penyetelannya.
- Bentuk persis format peta bertinggi dan peta-peta baru yang memanfaatkan tinggi (v1 punya 3 peta; peta bertinggi perlu didesain ulang).
- Palet warna, penamaan aset, dan tata letak atlas.
- Detail antarmuka (susunan panel, ikon) dalam gaya yang sudah dijelaskan.
- Seberapa jauh animasi dibuat di fase 3 (mulai dari idle dan jalan lalu menyusul).

## Utang dari v1 yang dicatat (bukan bagian v2 kecuali diminta)

Nyali/resist, wajan reflect, dan sifat karakter belum berefek; satu run penuh belum dimainkan manusia (panjang run dan angka musuh disetel dari bot); run yang sedang berjalan tidak disimpan.
