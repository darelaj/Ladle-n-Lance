# Riset: Shin Megami Tensei: Devil Survivor (DS 1 & 2, Overclocked, Record Breaker)

Tujuan: mencari hal dari Devil Survivor yang relevan untuk game tactics grid roguelite kita (Ladle & Lance).

## Catatan sumber dan keterbatasan

- Halaman resmi Atlus tidak berhasil dibuka (`atlus.com/devilsurvivor/` 404, dan pencarian tidak menemukan halaman resmi). Semua klaim di bawah berasal dari sumber sekunder: Wikipedia (en), RPGFan, dan cuplikan hasil pencarian. Cuplikan pencarian ditandai **(cuplikan)**.
- Halaman MegaTenWiki (`Devil_Auction`) menolak akses (403). Tidak dibaca.
- Tidak ada screenshot yang dianalisis, jadi tata letak layar atas/bawah dan tampilan forecast **belum terverifikasi**.
- Istilah "Smirk" hanya muncul di cuplikan tentang Shin Megami Tensei IV, bukan Devil Survivor. Tidak ada sumber yang dibaca menyebut Smirk di Devil Survivor.

## Ringkasan: 5 takeaway paling berguna

1. **Biaya tiap aksi menentukan urutan giliran (HUD: timeline).** Setiap aksi punya Turn Cost yang menentukan posisinya di timeline giliran. Cocok untuk Initiative/urutan giliran di game kita, asal urutannya tampil jelas. (Lihat bagian 3.)
2. **Hit ke kelemahan memberi giliran tambahan (dan mengambil giliran lawan).** Ini pola yang sama dengan "Effective +3" kita, tetapi hadiahnya berupa aksi ekstra. Bisa jadi cara kita memberi imbalan pada flanking dan kelemahan. (Bagian 3.)
3. **Pemain memilih skill yang diwarisi saat fusi.** Di DS 1, pemain memilih skill yang diturunkan ke demon hasil fusi, bukan acak. Ini cocok untuk sistem skill tree per class kita: pemain memilih, bukan dadu. (Bagian 2.)
4. **Skill didapat dengan "Skill Crack": mengalahkan musuh dengan skill yang sudah ditugaskan.** Hadiah skill terikat pada tindakan spesifik di pertempuran, bukan hanya naik level. (Bagian 2.)
5. **Waktu dibatasi per hari (7 hari, tiap cerita memakan 30 menit).** Tekanan waktu yang jelas dan terbatas bisa menggantikan timer yang rumit. Kita bisa memakai ini untuk mode Classic. (Bagian 4.)

---

## 1. UI dan HUD pertempuran

**Yang tercatat:**
- Pertempuran dimulai saat dua unit bertemu di peta grid. Setelah itu tampilan berpindah ke pertempuran giliran dengan sudut pandang orang pertama, dan informasi dibagi di dua layar DS. ([Wikipedia, DS 1](https://en.wikipedia.org/wiki/Shin_Megami_Tensei:_Devil_Survivor); [Wikipedia, DS 2](https://en.wikipedia.org/wiki/Shin_Megami_Tensei:_Devil_Survivor_2))
- Pemain bisa memilih auto-battle sebagai opsi (Wikipedia, DS 1).
- Pembagian layar atas/bawah tidak dijelaskan di sumber yang berhasil dibaca. Perlu screenshot atau manual untuk memastikan.
- Ulasan menyebut bahwa informasi kelemahan dan elemen tersedia, tetapi tidak merinci cara ditampilkan (RPGFan, [ulasan](https://www.rpgfan.com/review/shin-megami-tensei-devil-survivor/)).

**Tidak ditemukan:** teks pratinjau hasil serangan (forecast) sebelum aksi. Tidak bisa dikonfirmasi dari sumber yang dibaca.

**Takeaway untuk kita:**
- Di sisi kita, chip forecast di kursor sudah cukup. Pola DS yang bisa dipakai: pisahkan info *giliran* (urutan, biaya) dari info *unit* (HP, elemen). Jangan tumpuk keduanya di satu area.
- Jika layar HUD kita nanti dibagi dua (peta dan panel), taruh urutan giliran di satu sisi dan info unit yang dipilih di sisi lain. Ini sejalan dengan HUD yang lega (Task 12a).

## 2. Sistem skill

**Yang tercatat (DS 1):**
- Tim: hingga empat manusia, masing-masing dengan dua demon. ([Wikipedia, DS 1](https://en.wikipedia.org/wiki/Shin_Megami_Tensei:_Devil_Survivor); RPGFan)
- Fusi dilakukan di Cathedral of Shadows. Pemain memilih skill mana yang diwarisi dari kedua induk. ([Wikipedia, DS 1](https://en.wikipedia.org/wiki/Shin_Megami_Tensei:_Devil_Survivor); RPGFan)
- Demon bisa mempelajari skill dengan Magnatite. ([Wikipedia, DS 1](https://en.wikipedia.org/wiki/Shin_Megami_Tensei:_Devil_Survivor))
- Manusia mendapat skill lewat **Skill Crack**: jika unit yang ditugaskan skill itu mengalahkan musuh yang ditandai, skill musuh itu dipelajari. ([Wikipedia, DS 1](https://en.wikipedia.org/wiki/Shin_Megami_Tensei:_Devil_Survivor))
- Demon bisa dibeli di Devil Auction dengan macca (Wikipedia, DS 1).

**Yang tercatat (Overclocked dan Record Breaker):**
- Overclocked menambahkan Demonic Compendium untuk merencanakan fusi (TV Tropes, **cuplikan**, [sumber](https://www.tvtropes.org/pmwiki/pmwiki.php/Videogame/DevilSurvivor)). TV Tropes juga menyebut bahwa warisan skill di versi asli acak. Ini **bertentangan** dengan Wikipedia dan RPGFan yang menyebut pemain sudah memilih sejak DS 1. Kita anggap Wikipedia dan RPGFan lebih kuat, tetapi ini belum terverifikasi.
- Record Breaker: Joint Skill Crack, yaitu karakter dengan Fate level 2 atau lebih bisa berbagi crack dengan protagonis (**cuplikan** dari ulasan, [RPGFan DS 2 R](https://www.rpgfan.com/review/shin-megami-tensei-devil-survivor-2-record-breaker)). Fate berisi peringkat 0 sampai 5 yang membuka bonus resistensi, stat, dan demon baru (cuplikan).

**Takeaway untuk kita:**
- Pemain memilih skill yang diwarisi, dan kita bisa menerapkannya pada pewarisan skill antar kelas atau unit. Batasi pilihannya agar tidak membingungkan (misalnya hanya 1 skill dari tiap induk).
- Skill Crack bisa dipakai sebagai cara mendapatkan skill musuh dalam run: pemain menandai musuh, dan skill didapat bila pemain mengalahkannya dengan unit tertentu. Ini menjaga pembelajaran skill tetap terkait dengan pertempuran.
- Peringkat hubungan (Fate) yang membuka bonus bisa jadi pengganti sistem Ikatan, tetapi Ikatan termasuk fitur pasca-v1 di AGENTS.md, jadi jangan diusulkan.

## 3. Desain musuh dan giliran

**Yang tercatat:**
- Setiap aksi memiliki Turn Cost yang menentukan posisinya pada timeline giliran (Wikipedia, DS 1).
- Mengenai musuh: kritikal dan memanfaatkan kelemahan memberi satu putaran tambahan (Wikipedia, DS 1). Ulasan menyebut memukul kelemahan juga mengambil giliran tambahan lawan (**cuplikan** Worth Playing; artikel tidak berhasil dibuka).
- Tiap karakter dan demon punya kelemahan yang bisa dieksploitasi, dan musuh juga bisa mengeksploitasi kelemahan kita, sehingga pemain perlu menyusun ulang skill (ulasan GameSpot, **cuplikan**).
- Sistem giliran adalah turunan Press Turn: masing-masing sisi mendapat satu putaran, lalu kembali ke grid (RPGFan; Worth Playing, **cuplikan**).
- Sistem "Smirk" dari Shin Megami Tensei IV tidak ada di sumber DS yang dibaca. Jangan diasumsikan ada.
- Tujuan pertempuran: mengalahkan pemimpin musuh memenangkan pertempuran. Pertempuran gagal jika syarat wajib gagal atau semua karakter tumbang (Wikipedia, DS 1).

**Catatan keterbacaan musuh:** sumber yang dibaca tidak merinci cara musuh ditampilkan. Jadi bagian ini belum terverifikasi.

**Takeaway untuk kita:**
- Urutan giliran berdasarkan biaya aksi bisa memberi kita pilihan yang bermakna: aksi cepat dan kuat sama-sama bernilai. Tetapi ulasan mengeluhkan urutan yang sulit diprediksi ketika unit sekutu acak bertindak lebih dulu. Jika kita pakai, tampilkan urutan dengan jelas sebelum pemain memutuskan.
- Hit ke kelemahan sebaiknya memberi aksi ekstra *dan* mengurangi aksi musuh. Dua efek ini membuat kelemahan terasa jelas. Ini bisa kita sambungkan dengan Effective +3 dan flanking +2, tetapi jangan tambahkan aturan giliran baru tanpa tes.
- Tujuan pertempuran dengan kemenangan lewat pemimpin sudah ada di kita (Leader). Pola DS memperkuat bahwa satu tujuan utama yang jelas lebih mudah dibaca daripada banyak syarat.

## 4. Ritme dan kesulitan

**Yang tercatat:**
- Cerita berlangsung dalam tujuh hari. Tiap percakapan atau peristiwa cerita memakan 30 menit waktu dalam game. Pemain bisa melompat ke pertempuran utama berikutnya (Wikipedia, DS 1).
- Pemain harus mengatur jadwal dan tiba tepat waktu. Terlewat momen yang diramalkan bisa membuat karakter mati. Satu file simpan, sehingga kesalahan bisa menutup ending dan memaksa mengulang (RPGFan, [ulasan](https://www.rpgfan.com/review/shin-megami-tensei-devil-survivor/)).
- Ulasan menilai pertempuran adil dan tidak mustahil. Famitsu menyebutnya "difficult but exquisitely balanced" (dikutip Wikipedia, DS 1). GamesRadar menyebut Overclocked terlalu sulit di beberapa bagian (Wikipedia, Overclocked).
- Overclocked menambahkan mode easy yang diseimbangkan ulang (Wikipedia, Overclocked).
- Pertempuran bebas ada di arena (Wikipedia, DS 1). Ulasan menyebut akhir game terasa berat karena hadiah XP mengecil saat karakter naik level (RPGFan).
- Di Record Breaker, DLC peta yang berbayar memudahkan mendapat uang dan XP (Wikipedia, DS 2).

**Takeaway untuk kita:**
- Batas waktu per hari (atau per giliran di peta) menciptakan tekanan, dan kita sudah punya mode Classic/Casual. Mode Classic bisa memakai batas langkah yang jelas, mode Casual tanpa batas.
- Pertempuran bebas (free battle) yang bisa diulang adalah tempat yang aman untuk latihan skill tanpa mengganggu run utama. Ini cocok untuk latihan roguelite tanpa membuat run terasa sia-sia.
- Hadiah yang mengecil bila level naik menyebabkan grinding di akhir. Di kita, pastikan hadiah tidak turun drastis agar tidak ada penumpukan pertarungan membosankan.

## 5. Layar menu dan lingkaran karakter

**Yang tercatat:**
- Menu karakter, skill, dan fusi ada di Cathedral of Shadows (Wikipedia, DS 1). Layar ini tidak dideskripsikan detail di sumber yang dibaca.
- Demon Auction berbasis penawaran macca melawan kelompok AI. Pemain bisa menang atau membeli langsung (Wikipedia, DS 1; RPGFan). Ulasan menyebut membeli demon menaikkan peringkat pemain yang membuka demon lebih baik (RPGFan).
- Di Overclocked, pilihan New Game Plus memakai poin yang didapat dari tugas untuk memilih bonus, bukan membawa elemen otomatis seperti versi asli (Wikipedia, Overclocked).

**Takeaway untuk kita:**
- Layar fusi/skill sebaiknya menampilkan dua induk, hasil, dan skill yang akan diwarisi berdampingan. Ini lebih jelas dibanding menu bertingkat.
- Mekanisme lelang bisa menjadi cara memilih hadiah pilihan pada akhir pertempuran, tetapi jangan pakai uang atau lelang sebagai sistem ekonomi baru tanpa izin pemilik. Lebih aman sebagai pilihan hadiah sekali pakai.
- Pilihan NG+ dengan poin yang dipilih pemain lebih cocok dengan prinsip "pemain memilih" daripada pembawaan otomatis.

---

## Jangan ditiru

- **Pertempuran dengan sudut pandang orang pertama dan dua layar DS.** Ini khas hardware DS dan tidak cocok dengan grid isometrik kita.
- **Sistem Press Turn (satu putaran per sisi).** Ini membuat giliran bergantian antara sisi, sementara kita sudah punya giliran per unit dengan flanking dan Danger overlay. Jangan dicampur.
- **Smirk.** Bukan bagian DS, dan terlalu rumit untuk kita.
- **Demon Auction dengan macca dan AI tamer.** Kita tidak punya ekonomi uang. Lelang akan melanggar batas fitur dan menambah kerumitan.
- **Fusi demon dengan Cathedral dan Magnatite.** Ini sistem koleksi, bukan skill tree per kelas kita.
- **Tujuh hari dengan 30 menit per adegan.** Ini mengikat cerita. Kita cukup batas langkah atau giliran.
- **Satu file simpan.** Di roguelite kita, run memang sudah sekali jalan. Jangan tambah kesulitan dengan permadeath tambahan tanpa tujuan.
- **Pertumbuhan NG+ dengan elemen otomatis.** Ini mengurangi pilihan pemain.
- **Fate dan Joint Skill Crack sebagai sistem relasi.** Itu dekat dengan Ikatan (fitur pasca-v1), jadi jangan diusulkan sekarang.
- **Hadiah XP yang mengecil.** Ini memicu grinding di akhir, dan kita ingin menghindarinya.
