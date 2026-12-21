# Potret karakter: rencana

Status: tiga contoh pertama (112, 96, dan 128 piksel, meniru gambar acuan lukisan) ditolak pemilik 21 Desember: terlihat buatan AI dan tidak cocok dengan sprite. Contoh keempat diturunkan dari sprite (Sally dan Bob) **disetujui 21 Desember.** Jack menyusul dengan cara yang sama, dan ketiganya sudah dipasang di game (Task 3). Kuota gambar AGY habis sampai sekitar 25 Desember pukul 19.00; 11 potret lain dibuat setelah itu dan langsung tampil begitu berkasnya ditambahkan.

**Tujuan:** setiap kru punya potret dada ke atas yang digambar khusus, supaya wajah dan sifatnya terbaca di buku resep dan di pertarungan.

## Keadaan sekarang

- Semua "potret" memakai sprite badan penuh 64x64 (`portraitUrl` di `src/scenes/sprites.ts`), dipotong di bagian kepala. Wajahnya hanya sekitar 24 piksel, dan sering tampil 44 piksel sehingga pikselnya tidak rata.
- Ada 14 sprite kru (`CREW_SPRITES` di `src/data/recruits.ts`): sally, bob, daisy, jack, rita, tom, mia, bram, pippa, hector, clover, android, mech, big_mech_suit.
- Nama kru diacak, jadi potret menempel pada sprite, bukan nama. Dua orang dengan sprite sama berbagi potret. Evolusi class tidak mengganti sprite, jadi 14 potret sudah lengkap.

## Keputusan yang diusulkan

| Hal | Usulan | Alasan |
| --- | --- | --- |
| Ukuran | 64x64 piksel, warna dikunci ke palet sprite masing-masing (sekitar 20 warna) | Piksel dan warnanya sama dengan sprite. Tampil 192 (3x) di rekrut, 128 (2x) di kepala halaman, 64 (1x) di daftar |
| Isi | Kepala dan dada dengan proporsi, arah hadap, wajah sederhana, dan garis tepi gelap dari sprite; memegang benda miliknya. Warna datar dengan satu bayangan, tanpa dither, lipatan halus, atau helai rambut | Orangnya harus sama dengan yang di papan |
| Latar | Transparan | Bisa dipakai di kertas terang dan HUD gelap; kru gugur tetap bisa dibuat abu-abu |
| Alat | Gemini lewat AGY, memakai sprite sekarang sebagai acuan | Lihat tabel di bawah |
| Musuh | Tidak dibuat; tetap memakai sprite | Di luar permintaan "karakter"; bisa menyusul dengan cara yang sama |
| Ekspresi tambahan | Tidak dibuat | Belum ada tempat di game yang memakainya |

### Cara membuat yang dipertimbangkan

| Cara | Kelebihan | Kekurangan |
| --- | --- | --- |
| **Gemini lewat AGY, 1 potret per gambar, acuan hanya sprite itu (dipilih)** | Sama dengan sprite; sekitar 1% kuota mingguan per gambar (ukuran 14 Desember) | 12 gambar lagi, ditambah ulangan |
| PixelLab `character_to_portrait` | Dibuat khusus untuk sprite ke potret | 10 generasi per potret = 140. Saldo 21 Desember: jatah paket 0, bonus harian 20 (+5 per malam), jadi sekitar 24 malam |
| Memotong sprite yang ada | Gratis dan langsung | Hanya 24 piksel wajah. Ditolak pemilik: terlalu kasar dan tidak cocok |

PixelLab dipakai hanya bila satu atau dua potret terus gagal di Gemini, dengan izin per gambar.

## Di mana potret dipakai

- **Potret:** baris kru di buku, kartu Party, juru masak di Cook, pemilih orang, daftar kru di judul, rekrut, bulatan party dan panel unit kru di pertarungan.
- **Tetap badan penuh:** kru di api unggun, boneka Gear, kru di toko, pemimpin di halaman event, halaman Class. Di sana pakaian dan pose yang penting.

Aturan ukuran: selalu 1x, 2x, atau 3x dengan `image-rendering: pixelated`, tidak pernah diperkecil. Kotak yang lebih kecil dari 64 memakai potongan wajah (`object-fit: none` dengan `object-position` di kepala).

## Task 1: Contoh (gerbang pemilik)

**Berkas:** `assets/source/portraits/`

- [x] Buat contoh lewat AGY dengan sprite yang diperbesar sebagai satu-satunya acuan: `sally.jpg`, `bob.jpg`, prompt di sebelahnya.
- [x] Potong contoh: satu piksel per kotak 16x16 (nilai tengah), magenta jadi transparan, kunci ke palet sprite, gabungkan warna yang hampir sama, hapus bintik satu piksel, lalu rapikan wajah dengan tangan.
- [x] Tampilkan di samping spritenya, di atas kertas terang dan HUD gelap.
- [x] **Pemilik menyetujui gaya.** Tanpa itu, tidak ada yang di-commit dan Task 2 tidak dimulai.

Diterima bila: rambut, warna baju, dan ciri khas (kumis Bob, kacamata Mia, ikat kepala Rita) sama dengan sprite; wajah terbaca di daftar kru; tepinya tidak berbayang magenta.

## Task 2: Dua belas potret sisanya

**Berkas:** `art/slice_portraits.py`, `assets/portraits/*.png`, `assets/source/portraits/`, `assets/README.md`

- [ ] Buat satu gambar per kru menurut `sally-prompt.txt` (jack sudah): daisy, rita, tom, mia, bram, pippa, hector, clover, android, mech, big_mech_suit. Deskripsi yang belum ada di `docs/ART.md` ditulis dari spritenya.
- [x] Tulis `art/slice_portraits.py` menurut cara potong di Task 1.
- [ ] Jalankan untuk semua lembar.
- [ ] Periksa dengan ukuran yang sama, ulangi yang gagal, lalu minta persetujuan pemilik.
- [ ] Catat asal, tanggal, dan prompt di `assets/README.md`. Berkas itu punya perubahan pemilik yang belum di-commit: tanyakan dulu sebelum meng-commit-nya.
- [ ] Commit `feat: potret 14 kru`.

## Task 3: Pasang di game

**Berkas:** `src/scenes/sprites.ts`, `src/scenes/book.ts`, `CampScene.ts`, `cookPanel.ts`, `MapScene.ts`, `TitleScene.ts`, `CombatScene.ts`, `book.css`, `style.css`; tes `src/scenes/portraits.test.ts`

**Antarmuka:** `faceUrl(who: string): string` di `sprites.ts`: berkas `assets/portraits/<who>.png`, atau `portraitUrl(who)` bila tidak ada (musuh).

- [x] Tulis tes yang gagal: sally, bob, dan jack memakai potret, setiap id di `CREW_SPRITES` punya gambar, dan `faceUrl('thug')` sama dengan `portraitUrl('thug')`.
- [x] Implementasikan `faceUrl`, jalankan `npx vitest run src/scenes/portraits.test.ts` sampai lolos.
- [x] Ganti `portraitUrl` dengan `faceUrl` hanya di tempat yang disebut pada "Potret" di atas, lalu setel ukurannya menurut aturan ukuran.
- [x] Periksa di game pada 1440x810 dan 1024x768: 8 kru, kru gugur, rekrut, Cook, Gear, dan pertarungan dengan musuh. Musuh di HUD harus tetap terpotong rapi seperti sekarang.
- [x] `npm run build`, perbarui `docs/PROGRESS.md`, commit `feat: pasang potret kru`.

## Urutan terhadap buku resep

Task 1 dan 2 hanya menyentuh gambar, jadi bisa jalan kapan saja. Task 3 menyentuh berkas yang sama dengan buku resep, jadi dikerjakan setelah Task 6 selesai dan sebelum Task 7, supaya layar judul dan Class & Skills langsung memakai `faceUrl`.

Bila potret belum disetujui saat Task 6 selesai, buku resep jalan terus dan Task 3 menyusul sebelum Task 9 (pembersihan).
