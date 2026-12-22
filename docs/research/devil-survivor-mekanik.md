# Riset mekanik: Shin Megami Tensei: Devil Survivor (DS 1, Overclocked, DS 2, Record Breaker)

Tujuan: menggali aturan dan angka mekanik DS untuk dibandingkan dengan Ladle & Lance. Lanjutan dari `docs/research/devil-survivor.md`.

## Catatan sumber dan keterbatasan

- Tidak ada sumber primer yang bisa dibuka. Manual Atlus tidak ditemukan lewat pencarian. Halaman Atlus resmi sudah gagal di riset pertama.
- Sumber yang dibuka dan dibaca isinya (semua **sekunder**):
  - Wikipedia DS 1: https://en.wikipedia.org/wiki/Shin_Megami_Tensei:_Devil_Survivor
  - Wikipedia DS 2: https://en.wikipedia.org/wiki/Shin_Megami_Tensei:_Devil_Survivor_2
  - Wikipedia Overclocked: https://en.wikipedia.org/wiki/Shin_Megami_Tensei:_Devil_Survivor_Overclocked
  - Ulasan God Is A Geek (Overclocked): https://godisageek.com/2013/05/shin-megami-tensei-devil-survivor-overclocked-review/
  - Ulasan Operation Rainfall (Overclocked): https://operationrainfall.com/2015/04/02/review-shin-megami-tensei-devil-survivor-overclocked/2
  - Nintenpedia (DS 2 RB): https://nintenpedia.com/how-battling-works-in-devil-survivor-2-record-breaker
  - Ulasan RPGFan (Overclocked): https://www.rpgfan.com/review/shin-megami-tensei-devil-survivor-overclocked/
- Sumber yang diakses hanya lewat cuplikan pencarian (halaman tidak terbuka). Ditandai **(cuplikan)**:
  - MegaTen Wiki, Extra Turn System dan Skill Crack: https://megatenwiki.com/wiki/Press_Turn_System (halaman 403)
  - MegaTen Wiki, Null Ruin / Null Elec / Devil Speed (cuplikan, halamannya 402/403 atau tidak dibuka)
- Diblokir (403/402/404), tidak bisa dibaca: StrategyWiki DS (`Shin_Megami_Tensei:_Devil_Survivor/Gameplay`), StrategyWiki DS 2 RB (`/Battles`), MegaTen Wiki `Combat`, GameSpot, GamesRadar (cuplikan judul saja), Tropedia.
- **Belum ditemukan dari sumber mana pun:** nilai Turn Cost per aksi, aturan afinitas DS (Weak/Resist/Null/Reflect/Drain) secara detail, durasi status dan buff, jumlah slot skill per demon, rumus kritikal, rumus kabur, dan perilaku pemilihan target musuh. Bagian yang bergantung pada angka ini ditandai **belum terverifikasi**.
- Istilah "Smirk" tidak muncul di sumber DS mana pun yang dibaca. Tetap dianggap bukan bagian DS.

## Koreksi untuk devil-survivor.md

1. **Demonic Compendium bukan fitur baru Overclocked.** Wikipedia Overclocked menyebut compendium sudah ada di versi asli untuk memanggil demon fusi dengan harga. Yang ditambahkan Overclocked adalah fitur mendaftar demon (level, stat, skill) dan membuat salinan dengan biaya (ulasan God Is A Geek). Sumber: https://en.wikipedia.org/wiki/Shin_Megami_Tensei:_Devil_Survivor_Overclocked dan https://godisageek.com/2013/05/shin-megami-tensei-devil-survivor-overclocked-review/
2. **"Turunan Press Turn: masing-masing sisi mendapat satu putaran" tidak didukung.** Wikipedia DS 1 menggambarkan urutan berdasarkan Turn Cost pada timeline per unit. Cuplikan MegaTen Wiki menyebut sistemnya "Extra Turn System", bukan Press Turn. Ulasan atau ringkasan Wikipedia DS 2 menyebut setiap kelompok (party) mendapat satu putaran. Kedua deskripsi berbeda antar game, jadi klaim Press Turn harus dihapus dari riset pertama.
3. **"Hit kelemahan ... mengambil giliran lawan" belum terverifikasi.** Wikipedia DS 1 dan DS 2 hanya menyebut pelaku pukulan mendapat satu putaran tambahan. Cuplikan pencarian menyebut pelaku yang terkena damage atau serangannya dinetralkan kehilangan putaran tambahan itu, tetapi bukan tentang lawan kehilangan giliran. Koreksi: tidak ada bukti bahwa lawan kehilangan giliran.
4. **"Satu file simpan" perlu dicek.** Ulasan RPGFan (riset pertama) menyebut satu file. Ulasan God Is A Geek menyebut Overclocked memperluas menjadi tiga slot simpan. Ini tidak saling menafikan, tetapi jumlah slot di DS 1 asli belum dikonfirmasi dari sumber kedua.
5. **"Pertempuran bebas ada di arena" tidak didukung.** Ulasan Operation Rainfall menyebut pertempuran bebas tidak memakan waktu cerita, tetapi hadiahnya rata-rata dan membosankan. Lokasi "arena" tidak disebutkan.
6. **Smirk**: benar, tidak ditemukan di sumber DS. Tidak perlu diubah.

## Ringkasan: 5 mekanik terbaik untuk dipinjam

1. **Timeline urutan giliran dari biaya aksi (DS 1: Turn Cost).** Setiap aksi punya biaya yang menentukan posisi di timeline. Pemain bisa melihat siapa bertindak berikutnya.
2. **Pukulan kelemahan atau kritikal memberi aksi ekstra, dengan batas.** Cuplikan menyebut maksimum dua putaran tambahan per tim.
3. **Skill Crack: skill dipilih sebelum pertempuran, didapat bila unit yang ditugaskan mengalahkan musuh pemiliknya.** Hadiah skill terikat pada tindakan di pertempuran.
4. **Mengalahkan pemimpin (tengah) memenangkan pertempuran seketika, tapi XP lebih kecil.** Pilihan taktik dengan tradeoff hadiah.
5. **Latihan lewat pertempuran bebas yang tidak memakan waktu cerita.** Memberi tempat latihan tanpa mengurangi batas giliran atau langkah.

---

## 1. Alur pertempuran

### 1a. Peta dan gerak

- Peta grid dengan pergerakan bergantian: pemain dan musuh bergerak di peta menuju syarat kemenangan. Pertempuran dimulai saat dua unit bertemu. (RPGFan Overclocked, https://www.rpgfan.com/review/shin-megami-tensei-devil-survivor-overclocked/; Wikipedia DS 1)
- Pertempuran terpisah berbentuk giliran dengan tampilan orang pertama. Informasi dibagi ke dua layar DS. (Wikipedia DS 1)
- Jangkauan gerak: cuplikan MegaTen Wiki Devil Speed menyebut skill Devil Speed di Overclocked menaikkan Move menjadi 7 dan memberi +10 initiative. Ini **cuplikan**, halaman tidak terbuka. Angka gerak dasar **belum terverifikasi**.

### 1b. Struktur kelompok dan urutan

- DS 1: satu unit berisi satu manusia dan dua demon, maksimal empat unit. (Wikipedia DS 1)
- DS 1: setiap pihak punya pemimpin dan dua petarung lain. (Wikipedia DS 1; ulasan God Is A Geek menyebut tiga sisi kelompok di tengah.)
- DS 2: pertempuran antar kelompok tiga lawan tiga. Setiap kelompok mendapat satu putaran. Ini diringkas dari Wikipedia DS 2.
- Urutan dalam satu putaran: ulasan menyebut urutan berdasarkan stat speed. (Ringkasan ulasan di RPGFan atau cuplikan). Angka pastinya belum ditemukan.

### 1c. Turn Cost dan aksi

- Setiap aksi punya Turn Cost yang menentukan posisi di timeline giliran. (Wikipedia DS 1)
- **Belum terverifikasi:** nilai Turn Cost per jenis aksi, dan apakah kecepatan menggeser posisi. Tabel itu ada di wiki yang diblokir.

### 1d. Extra turn (pukulan kelemahan dan kritikal)

- DS 1: kritikal dan pukulan kelemahan memberi satu putaran tambahan. (Wikipedia DS 1)
- DS 2: pukulan kelemahan memberi satu putaran tambahan bagi pelakunya. (Wikipedia DS 2)
- Aturan Extra Turn System (cuplikan MegaTen Wiki, **cuplikan**): fase putaran tambahan dimulai bila semua pihak sudah bertindak dan minimal satu punya extra turn. Dalam fase itu hanya unit yang punya extra turn yang bisa bertindak.
- Batas maksimum dua extra turn per tim (cuplikan, ringkasan dari beberapa sumber). Belum dikonfirmasi dari halaman utuh.
- Cuplikan menyebut extra turn bisa hilang bila pelaku terkena damage atau serangannya dinetralkan. Belum terverifikasi.
- Nintenpedia (DS 2 RB) mengonfirmasi: kelemahan musuh memberi extra turn.

### 1e. Kabur

- Tidak ditemukan aturan kabur di sumber yang terbaca. **Belum terverifikasi.**

**Pelajaran untuk Ladle & Lance:** Tampilkan urutan giliran berikutnya di HUD sebelum pemain memilih aksi. Ini sejalan dengan HUD lega (Task 12a). Jangan tambahkan timeline Turn Cost sebagai aturan baru tanpa tes.

**Pelajaran untuk Ladle & Lance (extra turn):** Efek Effective +3 bisa diberi pilihan aksi tambahan dengan batas. Mulai dengan satu tambahan per giliran per unit dan batas per pihak, lalu tes. Jangan sertakan aturan "kehilangan extra turn bila terkena damage" sebelum ada bukti dari sumber primer.

## 2. Skill, demon, dan fusi

### 2a. Skill Crack

- Sebelum pertempuran, setiap manusia bisa menugaskan satu skill untuk di-crack. Bila tim menang melawan demon pemilik skill itu, skill didapat. (Wikipedia DS 1; cuplikan MegaTen Wiki)
- Skill yang sudah di-crack bisa dipakai unit manusia mana pun. (Wikipedia DS 1)
- Cuplikan menyebut bila pemain lain (tim lain) mengalahkan demon itu dengan skill yang sama ditugaskan, crack hilang. **Cuplikan**, belum terverifikasi.
- DS 2: Skill Crack juga bisa dilakukan di tengah pertempuran lewat unit yang menugaskan skill itu. (Wikipedia DS 2)

### 2b. Demon, level, dan skill

- Demon naik level bersama manusia. Demon mempelajari skill dengan Magnatite yang didapat dari pertempuran. (Wikipedia DS 1)
- Protagonis mendapat poin skill yang dialokasikan pemain. Karakter lain dan demon punya kenaikan stat yang sudah ditentukan. (Wikipedia DS 1)
- Jumlah slot skill per demon dan batas skill tidak ditemukan. **Belum terverifikasi.**
- Skill pasif, aktif, dan support: sumber yang dibaca tidak merinci kategori dan aturannya untuk DS. Yang ada hanya contoh skill pasif Null (MegaTen Wiki, cuplikan).

### 2c. Fusi dan pewarisan skill

- Fusi di Cathedral of Shadows. Pemain memilih skill induk mana yang diwarisi. (Wikipedia DS 1; Wikipedia DS 2)
- Demon bisa dibeli di Demon Auction: menawar macca melawan kelompok AI, mengalahkan tawaran mereka, atau membeli langsung. (Wikipedia DS 1)
- DS 2: naik peringkat Fate membuka opsi fusi dan pertukaran skill. Fate mulai dari 0 dan maksimal 5. (Wikipedia DS 2)
- Overclocked: compendium bisa mendaftar demon dan membuat salinan dengan biaya. (God Is A Geek, lihat koreksi 1)
- Overclocked: New Game Plus memakai poin dari tugas untuk memilih bonus, bukan otomatis. (Wikipedia Overclocked)

**Pelajaran untuk Ladle & Lance (Skill Crack):** Pemain menugaskan satu skill musuh sebelum misi. Unit yang mengalahkan musuh pemilik skill itu mendapat skill tersebut. Ini cocok dengan peran Hunter atau Charger yang sudah ada. Batasi satu tugas per unit dan jangan tambah sistem demon.

**Pelajaran untuk Ladle & Lance (pewarisan):** Pemain memilih skill yang diwarisi dari dua induk, bukan acak. Ini sudah sejalan dengan skill tree per class, asal pilihannya terbatas.

## 3. Stat, pertumbuhan, dan afinitas

### 3a. Stat dan level

- Protagonis punya poin skill yang bisa dialokasikan. Karakter lain dan demon mengikuti kenaikan stat yang sudah ditentukan. (Wikipedia DS 1)
- Demon naik level bersama manusia. (Wikipedia DS 1)
- Rumus stat dan rentang HP/MP tidak ditemukan. **Belum terverifikasi.**
- Hadiah pertempuran: macca dan XP untuk semua anggota pihak. Mengalahkan seluruh musuh dan jumlah damage yang diterima memengaruhi hadiah. (Wikipedia DS 1)
- Mengalahkan pemimpin di tengah menang seketika, tetapi XP lebih kecil daripada mengalahkan semua musuh. (God Is A Geek, Overclocked)

### 3b. Afinitas (Weak/Resist/Null/Reflect/Drain)

- Tidak ditemukan tabel afinitas untuk DS 1 maupun DS 2. Cuplikan wiki menunjukkan halaman demon DS 2 punya tabel Weak, Resist, dan Null per demon. **Belum terverifikasi isinya.**
- Null bisa berasal dari skill pasif. Cuplikan MegaTen Wiki Null Ruin: skill DS menetralkan serangan Mystic. Versi Overclocked dan DS 2 menetralkan serangan Curse. (**cuplikan**, halaman 403)
- Makna umum (dari game SMT lain, bukan DS): Weak = damage lebih besar; Resist = damage dikurangi; Null = nol damage; Reflect = damage dikembalikan ke penyerang; Drain = damage menyembuhkan target. **Belum terverifikasi untuk DS.**
- Di DS 2, Fate membuka kemampuan tempur tambahan. (Wikipedia DS 2)

**Pelajaran untuk Ladle & Lance (afinitas):** Null dan Reflect sebaiknya datang dari skill pasif pada unit, bukan trait tetap tipe. Ini memberi pemain pilihan skill tanpa menambah tabel afinitas baru. Gunakan tipe dengan Effective +3 yang sudah ada dan jangan tambah Reflect atau Drain sebelum ada tes.

## 4. Status dan buff

- Spawn: ailment khusus DS 1 dan Overclocked, tanpa durasi yang ditemukan. (Cuplikan MegaTen Wiki, minor effects)
- Gohou: kondisi status di DS 2 RB. (Cuplikan MegaTen Wiki, minor effects)
- Sleep, Charm, Fear, Poison, Burn: tidak ditemukan detail DS. Belum terverifikasi.
- Durasi status dalam giliran atau waktu: **belum terverifikasi.**

**Pelajaran untuk Ladle & Lance:** Tidak perlu meniru daftar status panjang. Dua status (satu negatif, satu buff) sudah cukup dengan durasi tetap dalam giliran, dan angka durasinya di `src/data/balance.ts`.

## 5. Perilaku musuh, boss, dan tujuan

### 5a. Pemilihan target

- Tidak ditemukan aturan pemilihan target musuh di sumber yang terbaca. **Belum terverifikasi.**

### 5b. Boss dan pemimpin

- Setiap pihak punya pemimpin di tengah. Mengalahkan pemimpin memenangkan pertempuran seketika. (God Is A Geek; Wikipedia DS 1)
- Ulasan menyebut boss di akhir permainan lebih sering dan punya kemampuan yang menjengkelkan. (Ulasan Operation Rainfall, Overclocked)

### 5c. Tujuan khusus dan kondisi kegagalan

- Pertempuran gagal bila kondisi yang sudah ditentukan tidak terpenuhi, atau semua karakter tumbang. (Wikipedia DS 1)
- Contoh kondisi khusus (menahan N giliran, melindungi unit, batas waktu per pertempuran): tidak ditemukan. **Belum terverifikasi.**

### 5d. Tekanan waktu

- Cerita berlangsung tujuh hari. Setiap adegan atau kunjungan lokasi memakan 30 menit. Pemain bisa melompat ke pertempuran utama berikutnya. (Wikipedia DS 1; ulasan Operation Rainfall)

**Pelajaran untuk Ladle & Lance (pemimpin):** Mengalahkan pemimpin menang seketika, tetapi hadiah XP lebih kecil dibanding kalah semua musuh. Ini sejalan dengan tujuan Leader kita, dan bisa menjadi pilihan taktik dengan tradeoff hadiah. Jangan ubah angka hadiah tanpa `balance.ts`.

**Pelajaran untuk Ladle & Lance (tekanan waktu):** Tekanan berbasis hari atau langkah sudah ada di mode Classic. Pola DS memakai jumlah hari terbatas dengan biaya tetap per aksi cerita, bukan timer nyata.

## 6. Tingkat kesulitan dan tuas keseimbangan

- Ulasan menilai DS tantangan yang adil dengan kemungkinan kematian cepat. Strategi lebih penting daripada grinding. (God Is A Geek, Overclocked)
- Ulasan lain menyebut DS kadang terlalu sulit. Bagian akhir paling sulit. (Wikipedia DS 2; ulasan Operation Rainfall)
- Overclocked menyeimbangkan ulang mode mudah dan menambah New Game Plus. (Wikipedia Overclocked)
- Pertempuran bebas tidak memakan waktu cerita, tetapi hadiahnya rata-rata dan membosankan. (Operation Rainfall)
- Dalam DS 2 RB, DLC peta berbayar mempermudah mendapatkan uang dan XP. (Wikipedia DS 2) Ini bukan model yang kita pakai.
- Kecepatan turbo untuk pertempuran mempercepat gerak musuh. (God Is A Geek, Overclocked)
- Tiga slot simpan di Overclocked. (God Is A Geek)

**Pelajaran untuk Ladle & Lance (latihan):** Mode Casual bisa mengizinkan latihan atau pertempuran bebas tanpa mengurangi batas langkah. Mode Classic tetap dengan batas langkah.

**Pelajaran untuk Ladle & Lance (kecepatan):** Opsi kecepatan animasi (tanpa mengubah aturan) lebih aman dan terkait dengan HUD dan Turbo.

---

## Yang belum bisa dipastikan (perlu sumber primer)

- Nilai Turn Cost per aksi dan rumus kecepatan
- Jumlah skill per demon, MP/HP, rumus stat
- Tabel afinitas dan perilaku Reflect/Drain di DS
- Durasi status dan buff
- Pemilihan target musuh
- Aturan kabur
- Kondisi khusus pertempuran selain pemimpin dan kegagalan

Langkah berikutnya: buka StrategyWiki atau manual DS secara manual (di luar agen) untuk memeriksa angka yang belum terverifikasi di atas.
