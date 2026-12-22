# Riset: Super Robot Wars dan SD Gundam G Generation

Tujuan: mencari mekanik dari seri Super Robot Wars (SRW) dan SD Gundam G Generation (GG) yang relevan untuk game tactics grid roguelite kita (Ladle & Lance): party sekitar 3 unit, grid isometrik kecil, 9 class dengan pohon skill, musuh Charger/Hunter/Shover/Bodyguard, Effective +3, flank +2, push/pull/throw, overlay Danger dengan nomor urut musuh, chip forecast, tujuan Defeat all/Leader/Survive/Escape/Rescue, mode Classic/Casual.

## Catatan sumber dan keterbatasan

- **Halaman resmi Bandai Namco hanya sebagian terbaca.** `https://www.suparobo.jp/about` (situs resmi SRW, primer) terbuka dan dipakai untuk alur giliran dan fase strategi. `https://www.suparobo.jp/` dan `https://www.suparobo.jp/srw_lineup` menautkan ke situs per judul (V, X, 30, Y, T, DD), tetapi halaman judulnya **belum dibuka**. `https://ggame.jp/` (portal resmi Gundam game) **belum dibuka**.
- **Wiki penggemar (Fandom, neo-akurasu) menolak akses:** `superrobotwars.fandom.com` mengembalikan HTTP 402, `neo-akurasu.duckdns.org` mengembalikan 502, GiantBomb 403. Cuplikan hasil pencarian dari situs-situs itu dipakai hanya bila diberi label **(cuplikan, sekunder)**, dan angkanya **belum terverifikasi** karena halamannya tidak terbuka.
- **Wikipedia (Inggris) adalah sumber sekunder**, dipakai untuk fakta umum dan daftar mekanik. Tidak ada angka keseimbangan yang berasal dari Wikipedia kecuali disebut.
- **Tidak ada manual resmi atau wawancara pengembang yang berhasil dibuka.** Karena itu angka rumus (damage, peluang hit, biaya SP/EN, ambang morale) **belum terverifikasi** untuk semua judul.
- **Tidak ada screenshot yang dianalisis.** Tata letak HUD dan tampilan forecast SRW/GG **belum terverifikasi**.
- Istilah SRW yang tidak tercantum di sumber yang dibaca (misalnya rumus morale, EN, ace bonus secara lengkap) ditandai **belum terverifikasi**. Ingatan umum penulis tidak dipakai sebagai fakta.
- Catatan Devil Survivor (`docs/research/devil-survivor.md` dan `devil-survivor-mekanik.md`) sudah mencakup Skill Crack, extra turn dari pukulan kelemahan, dan kabur. Bagian di bawah **tidak mengulang** itu, kecuali bila SRW/GG memberi hal yang berbeda.

Sumber yang dibaca:
- Resmi: https://www.suparobo.jp/about (alur giliran, fase, fase strategi)
- Sekunder: https://en.wikipedia.org/wiki/Super_Robot_Wars (fase peta, blok/hindar/balas, MAP weapon, squad)
- Sekunder: https://en.wikipedia.org/wiki/Super_Robot_Wars_Original_Generations (Spirit Command, Twin Command, squad, ALL/ALLW)
- Sekunder: https://en.wikipedia.org/wiki/Super_Robot_Wars_Alpha (Skill Point / Battle Mastery)
- Sekunder: https://en.wikipedia.org/wiki/SD_Gundam_G_Generation (seri, Haro Points, Hyper Mode, Wars Break)
- Sekunder: https://en.wikipedia.org/wiki/SD_Gundam_G_Generation_Genesis (squad 3 orang di handheld, tangkap mesin musuh)
- Cuplikan, sekunder, tidak dibuka: https://neo-akurasu.duckdns.org/wiki/Super_Robot_Wars/OGs/Spirit_Commands (SP diisi ulang setiap skenario; biaya per pilot)

## Ringkasan: 5 mekanik terbaik untuk dipinjam

1. **Serangan berpasangan dari dua unit bersebelahan (Twin Command / squad, OG).** Menyentuh: class skill dan flank (+2). Effort: **medium**. Mengubah aturan: **ya**, ada aksi baru. Aturan sumber: dua unit yang bersebelahan bisa membentuk squad; saat menyerang satu target, unit kedua memberi damage yang lebih kecil. Cocok untuk satu skill pasangan per class tanpa menambah jumlah unit.
2. **Burst per karakter yang biayanya terpisah dan diisi ulang di luar pertempuran (Spirit Command, SP).** Menyentuh: Skill Crack dan loadout. Effort: **small** untuk sisi data, **medium** untuk UI. Mengubah aturan: **ya**, ada sumber daya baru (SP). Sumber: SP diisi ulang setiap skenario, dan biaya berbeda per pilot (cuplikan, sekunder, belum terverifikasi angkanya).
3. **MAP weapon dengan opsi mengecualikan sekutu.** Menyentuh: push/pull/throw dan area Danger. Effort: **medium**. Mengubah aturan: **ya**. Sumber: sebagian MAP weapon merusak semua di area, sebagian lain tidak mengenai sekutu (sekunder: Wikipedia SRW).
4. **Fase strategi antar-misi: dana dan poin dibagi untuk melatih unit dan pilot.** Menyentuh: Camp, loadout, dan progres roguelite. Effort: **small**. Mengubah aturan: **tidak** (hanya di antara pertempuran). Sumber primer: https://www.suparobo.jp/about (setelah tiap skenario, pemain membelanjakan dana dan poin hasil pertempuran).
5. **Tangkap mesin musuh yang rusak dan dikepung tiga unit, atau hanya setelah kapal induk hancur (GG handheld).** Menyentuh: Bodyguard dan tujuan Rescue/Leader. Effort: **large**. Mengubah aturan: **ya**. Sumber: sekunder, Wikipedia GG dan GG Genesis. Angka dan kondisi tepatnya **belum terverifikasi** dari sumber primer.

## 1. Alur pertempuran

### 1a. Peta dan gerak

- **Fase giliran.** SRW memakai fase pemain dan fase musuh. Pemain menggerakkan robot satu per satu (sumber primer: suparobo.jp/about, "シミュレーションパートでは、マップに配置されたロボットを１体ずつ操作します"). Kita sudah memakai satu unit per aksi, jadi tidak perlu meniru.
- **Petak yang memberi bonus dan membatasi gerak.** Pangkalan militer di peta memberi perbaikan, isi energi, dan bonus pertahanan, tetapi juga bisa membatasi gerak (sekunder: Wikipedia SRW). Cocok dengan benda di `c.props` (menghalangi jalan) dan tong/sumur kita. Belum ada angka.
- **Medan memengaruhi unit, pilot, dan senjata** (darat, udara, laut, luar angkasa) (sekunder: Wikipedia SRW). Kita bisa meniru ini sebagai tag petak tanpa menambah sistem baru, misalnya Air pasang. Effort small, tidak mengubah aturan.
- **Unit besar memakan lebih dari satu petak** (sekunder: Wikipedia GG, Spirits). Tidak cocok untuk tahap v1, karena grid kita kecil dan party hanya 3. Catat sebagai **jangan ditiru** untuk sekarang.

### 1b. Bertahan, membalas, menghindar

- **Pilihan saat diserang: blok (naikkan pertahanan), hindar (turunkan peluang kena), atau balas** (sekunder: Wikipedia SRW). Kita hanya punya serangan dan tidak punya balasan untuk pemain, sesuai catatan di brief.
- **Hindar hanya mengurangi peluang kena**, bukan menghilangkan serangan, dan angkanya belum terverifikasi.
- Saran: balasan untuk pemain bisa menjadi aksi "siaga" (menyimpan giliran untuk membalas serangan musuh pertama), bukan balasan otomatis. Ini mengubah aturan, effort medium. Tanpa sumber angka, ukur di tes dulu.

### 1c. Serangan dukungan (Support Attack / Support Defend)

- Support Attack adalah aksi tim: unit lain bisa ikut menyerang saat sekutu menyerang (sekunder: cuplikan wiki, belum dibuka). Pada beberapa judul, Support Attack adalah skill pilot (Z3, cuplikan, sekunder: "damage x1.4", belum terverifikasi).
- Support Defend: unit kedua menerima serangan untuk unit pertama. Belum terverifikasi dari sumber yang dibuka.
- Ini mirip pola Twin Command di nomor 1 pada ringkasan. Jika kita memakai satu mekanik, pilih Twin Command (OG) karena sudah dibaca sumbernya.

### 1d. Serangan peta (MAP weapons)

- Senjata MAP mengenai beberapa petak sekaligus. Sebagian merusak semua di area, sebagian mengabaikan sekutu (sekunder: Wikipedia SRW).
- Kita punya Danger overlay dan forecast chip. Jika MAP masuk, forecast perlu menampilkan siapa yang kena, dengan satu tanda untuk tiap target, bukan daftar panjang.

## 2. Sumber daya dan ledakan (burst)

### 2a. EN, amunisi, dan energi

- Wikipedia SRW menyebut "high energy cost" untuk senjata super dan isi ulang energi di pangkalan (sekunder). Angka EN dan biaya tiap senjata **belum terverifikasi**.
- Kita tidak perlu EN. Sumber daya yang setara di kita adalah cooldown skill dan `skillUses`.

### 2b. Morale, will, dan tension

- Morale (sebagian judul) dan "Hyper Mode" yang aktif saat morale maksimum di konsol (sekunder: Wikipedia GG). Rumus morale, naik/turunnya, dan ambangnya **belum terverifikasi** dari sumber primer.
- Hyper Mode di GG DS aktif pada ambang SP tertentu (sekunder). Tidak ada angka.
- Pelajaran: satu sumber daya ledakan yang tampil jelas di HUD lebih mudah dibaca daripada dua sumber sekaligus. Sesuai larangan HUD ramai pemilik.

### 2c. Spirit Commands dan SP

- Karakter punya enam Spirit Command saat sendirian. Di squad muncul Twin Command yang memakai SP dari dua anggota (sekunder: Wikipedia OG).
- SP diisi ulang setiap skenario, dan beberapa kejadian di skenario juga mengisi SP (cuplikan sekunder, belum dibuka).
- Biaya SP berbeda per pilot (cuplikan sekunder, belum terverifikasi angkanya).
- Pelajaran untuk Skill Crack: biaya per karakter dan isi ulang per misi lebih cocok dengan roguelite (satu run) dibanding cooldown di tiap giliran. Ini mengubah sisi data, effort small.

### 2d. Ace bonus

- Pilot "ace" punya bonus khusus setelah kondisi tertentu (sekunder: wiki pilot, cuplikan). Kondisi dan angkanya **belum terverifikasi**.
- Ide yang bisa dipakai: bonus class saat seorang karakter mencapai kondisi, misalnya setelah menang di misi sulit. Effort small.

## 3. Skill, pilot, dan unit

### 3a. Skill dan slot

- Pilot punya skill yang dipelajari seiring level dan misi (sekunder, umum). Jumlah slot dan aturan slot **belum terverifikasi** dari sumber yang dibuka.
- Alpha: Skill Point (Battle Mastery) yang dibentuk oleh keputusan di dalam dan di luar pertempuran, memengaruhi kesulitan dan peluang membuka unit atau item (sekunder: Wikipedia Alpha). Ini sejalan dengan mastery kita.

### 3b. Pengembangan unit dan pohon evolusi (GG)

- Pada GG, pengembangan lewat "Gundam Factory" dan pohon evolusi. Wikipedia GG tidak membahas detailnya. Rincian pohon GG **belum terverifikasi**. Jangan tulis angka dari ingatan.
- Pelajaran yang aman: pohon evolusi yang jelas di layar meniru pohon class kita. Tidak butuh sumber tambahan.

### 3c. Fase strategi dan dana

- Setelah tiap skenario, pemain memakai dana dan poin dari pertempuran untuk memperkuat robot dan pilot, lalu lanjut ke skenario berikutnya (sumber primer: https://www.suparobo.jp/about).
- Cocok untuk Camp dan universal tree (poin yang kita dapat dari kemenangan).

### 3d. Warship dan squad

- Di handheld GG, squad tiga orang menjadi standar (sekunder: Wikipedia GG Genesis).
- Kapal besar bisa memuat unit dan mengisi energi (sekunder: Wikipedia SRW). Tidak cocok untuk party 3 kita. Jangan ditiru.

## 4. Musuh dan misi

### 4a. AI musuh

- Sumber yang dibuka tidak menjelaskan perilaku AI musuh SRW atau GG. **Belum terverifikasi.**
- Dari catatan Devil Survivor, musuh memilih target. Kita sudah punya enemy intent (niat terlihat). Tidak perlu sumber baru.

### 4b. Boss dan pemimpin

- Boss SRW sering punya Spirit Command sendiri (sekunder, cuplikan). Tidak ada angka.
- Di GG, boss dan mesin besar punya "Secret Level" dengan pilot yang memakai mesin besar (sekunder: Wikipedia GG, World). Belum jelas aturannya.

### 4c. Tujuan dan kondisi menang/kalah

- Skenario SRW selesai jika semua musuh di peta dikalahkan (sumber primer: suparobo.jp/about). Ini tujuan "Defeat all" kita.
- Tujuan opsional SRW, termasuk poin SR (Super Robot points), **belum terverifikasi** dari sumber yang dibuka.
- Penangkapan mesin musuh (sekunder, GG Genesis): sebagian judul hanya mengizinkan setelah kapal induk hancur, sebagian mengizinkan saat mesin rusak dan dikepung tiga unit. Kondisinya bisa menjadi tujuan opsional untuk Rescue atau Bodyguard.

### 4d. Kejadian di tengah misi

- Kejadian di skenario SRW (misalnya rekrutmen musuh, dialog) memicu perubahan peta. Sumber: sekunder, umum. Detail dan angkanya **belum terverifikasi**.
- Rekrutmen musuh yang "bersimpati" (sekunder: Wikipedia GG) bisa menjadi hadiah Survive/Escape. Belum ada sumber angka.

## 5. Antarmuka dan HUD

- **Hit% dan forecast.** Tidak ada sumber yang dibuka yang menampilkan layar forecast SRW/GG. **Belum terverifikasi.**
- **Rentang serang.** Tidak terverifikasi dari sumber yang dibuka.
- **Animasi pertempuran dan opsi lewati/kecepatan.** Tidak terverifikasi. Ini perlu dicek di game sendiri (Steam/PS/Switch) atau di manual resmi, yang belum dibuka.
- Pelajaran yang berdasar pada alur sumber primer: fase giliran dan urutan satu unit per aksi terbaca jelas di HUD (sesuai overlay Danger kita).

## 6. Roster dan layar menu

- **Pilot dan unit terpisah.** Di SRW, pilot dan robot punya stat dan level masing-masing (sekunder, umum). Kita sudah memakai class dan karakter. Belum perlu.
- **Database karakter.** Tiap judul punya database per karakter (sekunder: Wikipedia GG). Layar roster kita bisa memakai pola yang sama: satu daftar karakter dengan status, bukan banyak tab.
- **Tampilan pohon dan skill.** Belum terverifikasi dari layar game. Pohon skill kita sudah ada, jadi tidak perlu sumber baru untuk bentuknya.

## Jangan ditiru

- **Unit berukuran lebih dari satu petak.** Di grid kecil dan party 3, ini menambah kasus khusus untuk gerak, tabrakan, dan forecast. Belum ada manfaat yang jelas.
- **Kapal induk yang memuat unit.** Tidak cocok dengan party 3 dan roguelite satu run.
- **Banyak sumber daya sekaligus (EN, morale, SP, will).** Sumber daya ganda membuat HUD ramai, dan pemilik tidak menyukai itu.
- **Lebih dari enam Spirit Command per karakter.** Tidak perlu untuk 9 class kita.
- **Pelaporan rumus dari ingatan.** Semua angka SRW/GG di atas yang tidak berasal dari sumber yang dibuka harus ditandai belum terverifikasi.
- **Wiki yang menolak akses.** Jangan dipaksa lewat (bypass). Gunakan sumber lain atau tandai belum terverifikasi.

## Yang belum bisa dipastikan (perlu sumber primer)

- Rumus hit%, damage, dan balasan/hindar di SRW dan GG.
- Angka SP dan biaya tiap Spirit Command per pilot (OG dan judul lain).
- Ambang morale dan aturan ace bonus.
- Pohon pengembangan dan Gundam Factory di GG.
- Perilaku AI musuh, dan kondisi tujuan opsional (SR points).
- Layar forecast dan kecepatan animasi.
- Halaman judul resmi (V, X, 30, Y, T) dan ggame.jp. Perlu dibuka di sesi lain bila memungkinkan.
