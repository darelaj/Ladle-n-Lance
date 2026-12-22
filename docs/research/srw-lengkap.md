# Riset lengkap: seri Super Robot Wars untuk Ladle & Lance

Tanggal riset: 2026-12-17. Menggantikan dan memperluas `docs/research/srw-g-generation.md` (versi tipis). SD Gundam G Generation tidak dibahas di sini kecuali bila disebut sumber SRW.

Tujuan: memetakan mekanik SRW per era, lalu menyaring ide yang cocok untuk roguelite taktik grid isometrik dengan party sekitar 3 karakter, 9 class dengan pohon skill, musuh Charger/Hunter/Shover/Bodyguard, bonus Weakness +3, Flank +2, push/pull/throw, dan tujuan Defeat all / Leader / Survive / Escape / Rescue.

## Ringkasan

- SRW adalah seri strategi giliran berbasis peta yang berjalan sejak 1991. Inti yang tidak berubah: pemain menggerakkan satu unit per aksi, menyerang, lalu musuh bergerak; misi selesai saat semua musuh di peta dikalahkan (sumber primer: https://www.suparobo.jp/about). Mekanik ekstra ditambahkan dan dibuang dari judul ke judul.
- Mekanik yang paling bertahan lama adalah pasangan unit (squad/Twin), serangan dukungan (Support Attack/Defend), dan Spirit Command berbiaya SP. Versi terbaru memakai nama baru (Assist Link, Supporter Command, Tactical Area Select).
- Dua fitur yang sering disebut kritikus sebagai tambahan bermanfaat: sistem sumber daya per-misi (SP/TacP/Credits) dan pilihan rute di peta dunia (30, Y). Keluhan paling konsisten: tujuan misi berulang ("kalahkan semua musuh"), pacing panjang, dan grinding.
- Sumber primer untuk era 2016 ke atas cukup terbaca (halaman SYSTEM tiap judul). Untuk era Classic dan Z, rumus dan detail mekanik sebagian besar hanya dari Wikipedia dan wiki penggemar. Lihat "Yang tidak bisa diverifikasi".

## Catatan sumber dan keterbatasan

- **Primer, resmi (dibaca):**
  - https://www.suparobo.jp/about (alur giliran, fase strategi, syarat clear).
  - https://34.suparobo.jp/system/ (Y), https://srwx.suparobo.jp/system/ (X), https://srw-v.suparobo.jp/system/ (V), https://srw30-thirty.suparobo.jp/system/ dan versi Inggris https://srw30-thirty.suparobo.jp/en/system (30), https://sorewaterada.suparobo.jp/system/ (T), https://srw-dd.suparobo.jp/system/ (DD), https://srwog-md.suparobo.jp/system/ (OG: The Moon Dwellers, hanya nama sistem).
  - https://www.suparobo.jp/srw_lineup (daftar judul, tanpa deskripsi sistem).
  - Halaman resmi sering hanya memakai nama Jepang. Terjemahan Inggris di catatan ini adalah terjemahan penulis.
- **Ensiklopedia (sekunder):** Wikipedia Inggris (SRW, Original Generations, Alpha, Alpha Gaiden, Compact, Compact 2, Z, V, Y, daftar judul) dan Wikipedia Jepang (https://ja.wikipedia.org/wiki/スーパーロボット大戦シリーズ, bagian awal saja).
- **Ulasan (sekunder):** https://noobfeed.com/reviews/super-robot-wars-y-review (Y), https://www.rpgsite.net/review/12163-super-robot-wars-30-review (30), https://www.rpgsite.net/review/4951-super-robot-wars-og-the-moon-dwellers-review (OG: Moon Dwellers).
- **Wiki penggemar (sekunder, angka belum terverifikasi):** https://neo-akurasu.duckdns.org/wiki/Super_Robot_Wars/OGs/Formulas. Halaman ini menyatakan rumus berasal dari pengamatan dan pengujian penulis wiki ("as far as I can tell"). Dipakai sebagai petunjuk, bukan fakta.
- **Cuplikan mesin pencari saja (tidak dibuka penuh):** halaman Y di appmedia.jp (angka Hyper Mode, Attacker, Bottom Power); lparchive (rumus hit Z); Giant Bomb (Twin Battle di OG atau Alpha, tidak jelas).
- **Ditolak atau gagal dibuka:** Destructoid (403 untuk ulasan V), GamerBraves (403 untuk wawancara Terada dan Mogami), Siliconera (403 untuk wawancara T), AnimeNewsNetwork (tidak dicoba), lparchive (502), halaman Wikipedia Y lewat tautan lama (404), Fandom superrobotwars (402 pada catatan sebelumnya). Tidak ada usaha melewati pembatasan.
- **Tidak ditemukan:** wawancara Takanobu Terada yang membahas keseimbangan atau SP secara langsung. Hanya satu cuplikan sekunder dari Famitsu (lewat Pastebin, tidak dibuka) yang menyebut Spirit Command kadang dipakai otomatis saat auto-battle di 30. Diperlakukan sebagai belum terverifikasi.

## Garis waktu

Kolom "perubahan" adalah mekanik yang diperkenalkan atau diubah. Kosong berarti sumber yang dibuka tidak menyebut perubahan mekanik untuk judul itu.

| Judul | Tahun | Perubahan sistem utama | Sumber |
|---|---|---|---|
| Super Robot Wars (GB) | 1991 | Spirit Command (精神コマンド) diperkenalkan; hanya unit "hero" yang bisa memakainya (versi asli) | ja.wikipedia SRW; en.wikipedia OG (pada bagian penjelasan) |
| 2nd Super Robot Wars | 1991 | — | en.wikipedia SRW |
| 3rd Super Robot Wars | 1993 | 気力 (semangat/morale), 反撃命令 (perintah balas), のりかえ (ganti pilot-mesin), 改造 (upgrade) | ja.wikipedia SRW |
| SRW EX | 1994 | 武器改造 (upgrade senjata) | ja.wikipedia SRW |
| 4th Super Robot Wars | 1995 | 反撃の指定 manual, 強化パーツ (parts), 特殊技能 (skill pilot dengan level) | ja.wikipedia SRW |
| SRW F / F Final | 1997–1998 | — | en.wikipedia SRW |
| SRW 64 | 1999 | 合体攻撃 (serangan gabungan) pertama kali, sebagai uji coba di kartrid; 改造段階差別化 (upgrade bertahap berbeda) | ja.wikipedia SRW |
| SRW Compact (WonderSwan) | 1999 | Spirit Command diacak per karakter memakai tanggal lahir dan golongan darah; Select Scenario (pilih urutan misi) | en.wikipedia Compact |
| SRW Compact 2 | 2000–2001 | Support Attack/Defend pertama kali; V-UP parts; simpan progres antar bagian | en.wikipedia Compact 2; ja.wikipedia SRW |
| SRW Alpha (PS) | 2000 (25 Mei) | Skill Point, dinamai Battle Mastery di versi Inggris: keputusan memengaruhi tingkat kesulitan dan membuka unit | en.wikipedia Alpha |
| SRW Alpha Gaiden | 2001 | Semua senjata satu unit ditingkatkan sekaligus; kemampuan dukungan untuk serang dan bertahan | en.wikipedia Alpha Gaiden |
| 2nd SRW Alpha | 2003 | Sistem skuad (小隊), hingga 4 unit per skuad | en.wikipedia SRW (daftar fitur) |
| SRW D | 2003 | Chain Attack: serang musuh yang berbaris dengan serangan jarak dekat terarah | en.wikipedia SRW |
| SRW OG (GBA) | 2007 (28 Juni) | Twin Battle System; Twin Command sebagai Spirit Command ke-7 yang memakai SP dua anggota; untuk pertama kali melampaui batas 6 Spirit Command | en.wikipedia OG |
| SRW A Portable | 2008 | Unit yang hilang tidak dikenai biaya perbaikan (fitur ini kemudian menjadi bagian kemampuan Negotiator di Z) | cuplikan mesin pencari (sekunder) |
| SRW Z (PS2) | 2008 (25 Sep) | Animasi serangan berbeda untuk udara dan darat | en.wikipedia Z |
| SRW Z Special Disk | 2009 | Challenge Battle, Battle Viewer | en.wikipedia Z |
| SRW K | 2009 | Partner Battle System (mirip Twin Battle) | en.wikipedia SRW (daftar) |
| SRW Neo | 2009 | Gerak radial, bukan grid | en.wikipedia SRW (daftar, sekunder) |
| SRW UX | 2013 | Tactician: satu karakter dipilih sebagai taktisi tim, setiap yang memenuhi syarat memberi bonus berbeda | en.wikipedia SRW (daftar) |
| SRW Z2 Hen / Z3 (Hell 2014, Heaven 2015) | 2014–2015 | Perubahan mekanik tidak terverifikasi (lihat "Yang tidak bisa diverifikasi") | en.wikipedia Z |
| SRW V | 2017 (23 Feb) | Extra Action (poin ExC per misi) dan Extra Order (kapal memberi semangat ke unit lain); kombinasi serangan kembali; penjelajahan dengan kemampuan skill (sekunder, Wikipedia) | en.wikipedia V; srw-v.suparobo.jp/system (kemampuan Protection, Ace Pride) |
| SRW X | 2018 | TacP (poin taktik, dibagi se-skuad, didapat dari kills, dipakai untuk membuat skill program); 底力 (guts), 援護攻撃 (serangan dukungan dengan follow-up 0.5x), 闘争心, E-Save, 先制攻撃, Rescue skill, Lucky Star | srwx.suparobo.jp/system |
| SRW T | 2019 | Supporter Command dan S-SP (poin dukungan bersama, mulai dari setengah maksimum, +5 tiap fase pemain); Hacking, Fund Recovery, dan lainnya dari karakter pendukung | sorewaterada.suparobo.jp/system |
| SRW DD (mobile) | 2019 | Urutan giliran berdasar kecepatan, tanpa fase pemain dan musuh terpisah; unit parts; pendukung | srw-dd.suparobo.jp/system |
| SRW 30 | 2021 (28 Okt) | Tactical Area Select (pilih titik di peta dunia), AUTO battle pertama di konsol rumahan; Credits, PP, MXP | srw30-thirty.suparobo.jp/en/system; bandainamcoent.eu (Tactical Area Select) |
| SRW OG: The Moon Dwellers | 2016 | Twin Battle System, Weapon Select System, Maximum Break, 機体換装 (ganti perlengkapan unit) | srwog-md.suparobo.jp/system (nama saja) |
| SRW Y | 2025 (28 Agu) | Assist Link: karakter non-pilot memberi Assist Command dari crew pra-atur, dengan Assist Count bersama; Memori STG yang dibuka dengan MXP; dua tingkat gauge musuh | 34.suparobo.jp/system |

Catatan urutan: Wikipedia menaruh V dalam trilogi 3 judul (V, X, T) dengan peta isometrik dan sistem TacP yang sama (sekunder, ja.wikipedia).

## 1. Alur giliran dan gerak

- **Giliran pemain dan musuh (klasik).** Pemain menggerakkan robot satu per satu, lalu fase musuh (sumber primer: https://www.suparobo.jp/about). Ini sudah dipakai di Ladle & Lance.
- **Giliran berdasar kecepatan (DD, mobile).** Tidak ada fase terpisah; setiap unit bertindak sesuai kecepatannya (sumber primer: https://srw-dd.suparobo.jp/system/). Tidak cocok dengan overlay Danger kita yang memakai nomor urut musuh; **jangan ditiru**.
- **Gerak radial (Neo, 2009).** Gerak tidak berbasis grid (sekunder, en.wikipedia SRW). **Jangan ditiru** karena grid kita kecil dan isometrik.
- **Tujuan per peta.** Setiap peta punya syarat clear sendiri, misalnya kalahkan semua musuh (sumber primer: https://34.suparobo.jp/system/). Pada V, tujuan bisa bertambah atau bertahap (sekunder, en.wikipedia V).
- **Tiga bentuk pola grid lama (OG, Alpha).** Unit berupa satu petak dan gerak per petak. Unit besar (2x2, 3x3) hanya muncul di beberapa judul (fan wiki, sekunder). **Jangan ditiru.**

## 2. Medan dan gerak

- **Terrain Rank.** Rumus akurasi dan penghindaran memakai Terrain Rank sebagai pengali. Rumusnya ada di wiki penggemar (OG, belum terverifikasi): Hit = ([Akurasi pilot / 2] + Akurasi mesin) × Terrain Rank + Hit senjata; Evasion = ([Evasion pilot / 2] + Mobilitas mesin) × Terrain Rank (https://neo-akurasu.duckdns.org/wiki/Super_Robot_Wars/OGs/Formulas).
- **Hutan memberi penghindaran lebih tinggi (OG: Moon Dwellers).** Sekunder, https://www.rpgsite.net/review/4951-super-robot-wars-og-the-moon-dwellers-review.
- **Medan sebagai alat taktik utama (Y).** Ulasan Y menyebut pemain harus memakai medan untuk keuntungan (sekunder, https://noobfeed.com/reviews/super-robot-wars-y-review).
- **Peta lebar, sedikit bottleneck (30).** Ulasan 30 menulis bahwa peta sering terbuka dan jarang memanfaatkan medan untuk leher botol, dan hampir semua tahap punya tujuan yang sama (sekunder, https://www.rpgsite.net/review/12163-super-robot-wars-30-review). Ini kritik yang relevan untuk grid kecil kita.
- **Pelajaran.** Terrain Rank sebagai pengali sederhana, dan medan yang jelas di layar, bisa dipakai sebagai tag petak tanpa sistem baru. Effort small, tidak mengubah aturan dasar.

## 3. Senjata, energi, dan jangkauan

- **Energi.** Judul X punya E-Save: skill yang mengurangi konsumsi EN senjata, skalanya mengikuti level skill (sumber primer, https://srwx.suparobo.jp/system/). Angka tidak diberikan.
- **Peringkat senjata.** Pengali peringkat terhadap serangan: S 110%, A 100%, B 80%, C 60% (fan wiki OG, belum terverifikasi).
- **Rumus kerusakan (fan wiki OG, belum terverifikasi).** Serangan = (Melee atau Range + Will) × (Serangan senjata × Terrain Rank senjata) / 200. Pertahanan = [(Pertahanan + Will) × Armor] / 200. Kerusakan akhir = (Serangan - Pertahanan) × Terrain Modifiers + Size Modifier % × Ability Modifiers × Squad Leader Modifiers × Formation Modifier - Barrier. Critical mengalikan 1.5x.
- **Size Modifier.** Berdasarkan selisih ukuran: 1 + (ukuran penyerang - ukuran pemain bertahan) × 10%. Nilai ukuran Small 1, Medium 2, Large 3, 2Large 4 (fan wiki, belum terverifikasi).
- **Map weapon.** Ada proteksi terhadap senjata peta (V): hit rate senjata peta dipangkas setengah dan kerusakan menjadi 0.6x (sumber primer, https://srw-v.suparobo.jp/system/). Aturan apakah sekutu kena tidak terverifikasi.
- **Pelajaran.** Senjata yang lemah terhadap sekutu tapi kuat di area bisa menjadi ide push/pull/throw yang lebih berbobot. Lihat ide 6.

## 4. Counter, bertahan, dan menghindar

- **Pilihan saat diserang.** Blok (naikkan pertahanan), hindar (turunkan peluang kena), atau balas (sekunder, en.wikipedia SRW).
- **Aktivasi balas (fan wiki OG, belum terverifikasi).** Peluang = [(Skill bertahan - Skill menyerang) ÷ 8 + Level Counter] ÷ 16. Blok = (Skill bertahan - Skill menyerang) + 10 + modifier pemimpin skuad, minimal 10; terhadap musuh dibagi dua, minimal 5.
- **Proteksi (V, sumber primer).** Balas dengan menghindar: evasion akhir +10%. Balas dengan bertahan: kerusakan diterima 0.9x. Full Counter: saat membalas, selalu menyerang lebih dulu. Dash: gerak +1.
- **Pelajaran.** Balasan yang bisa dipasang sebagai skill (bukan otomatis) cocok untuk Bodyguard dan Charger kita. Lihat ide 3.

## 5. Serangan dukungan dan pertahanan dukungan

- **Support Attack (sejak Compact 2, 2000).** Unit yang bersebelahan menyerang lebih dulu, lalu unit kedua menyusul (sekunder, en.wikipedia Compact 2). Di X, follow-up hanya 0.5x kerusakan normal dan jumlahnya dibatasi level skill per giliran (sumber primer, https://srwx.suparobo.jp/system/).
- **Hingga empat serangan per aksi (OG).** Squad bisa mendukung squad lain secara ofensif dan atau defensif, sampai empat serangan dalam satu aksi (sekunder, en.wikipedia OG).
- **Formasi (fan wiki, belum terverifikasi).** Formation Tri, Center, Wide, dengan bonus +10% kerusakan dalam pola segitiga. Tri Formation: pendukung skuad +20 evasion; Center: pemimpin skuad +20 akurasi.
- **Pelajaran.** Support Attack dengan follow-up melemah dan batas per giliran lebih mudah dijaga dari sisi keseimbangan dibanding serangan ganda penuh. Lihat ide 1.

## 6. Skuad dan unit kembar

- **Dua unit bersebelahan membentuk skuad (OG).** Keduanya menyerang bersama. Melawan satu target, unit kedua menerima penalti kerusakan. Melawan skuad, tiap unit bisa menargetkan anggota berbeda (sekunder, en.wikipedia OG).
- **ALL dan ALLW (OG).** ALL: satu unit menyerang kedua anggota skuad musuh sekaligus. ALLW: menyerang kedua anggota skuad musuh plus satu unit atau skuad di sebelahnya. Dibandingkan dengan Double Attack di MX (sekunder, en.wikipedia OG).
- **Ukuran skuad.** Sampai empat unit (2nd Alpha, sekunder). OG memakai dua unit (Twin).
- **Maximum Break (OG: Moon Dwellers).** Sumber berbeda memberi deskripsi berbeda: empat unit menyerang sekaligus; dua unit kembar sinkron menyerang; atau pilot dengan skill Leadership memulai serangan bersama tiga sekutu (sekunder, cuplikan mesin pencari). **Belum terverifikasi.**
- **Pelajaran.** Pasangan adjacent dengan penalti pada target tunggal dan bonus pada dua target sekaligus adalah cara yang bersih untuk memberi arti pada Flank +2. Lihat ide 2.

## 7. Morale (気力 / Will)

- **Rentang Will (fan wiki OG, belum terverifikasi).** Batas bawah 50, batas atas 150 (170 dengan Will Limit Break). Setiap poin Will menambah satu poin ke Melee, Range, dan Defense.
- **Ambang 130.** Beberapa kemampuan aktif di atas 130 (Guard, SEED, Mazin Power, Dizer Full Power) (fan wiki OG).
- **Spirit Command yang memengaruhi akurasi.** Focus: +30 hit, -30 evasion. Confuse (dari pilot lawan): semua hit rate turun setengah untuk giliran itu (fan wiki OG).
- **Hyper Mode di Y (sekunder, cuplikan appmedia.jp).** Aktif saat Will 120 atau lebih, bertahan sampai misi selesai. Attacker: serangan naik di atas 130.
- **Fighting Spirit (X, sumber primer).** Menaikkan morale awal saat penempatan; besarnya sesuai level skill, angka tidak diberikan.
- **Kritik.** Ulasan Y menyebut morale musuh bergeser dan harus dibaca untuk menang (sekunder, noobfeed). Ini menambah lapisan beban berpikir.
- **Pelajaran.** Satu sumber daya tiap unit dengan ambang jelas lebih mudah dibaca daripada tiga sumber sekaligus. Ambang 130 ini bisa menjadi ide mirip pengaruh Weakness, tetapi jangan ditambah sebagai sumber daya baru tanpa alasan.

## 8. Spirit Command dan SP

- **Jumlah.** Enam Spirit Command per karakter; Twin Command ketujuh di skuad (sekunder, en.wikipedia OG).
- **Biaya.** Setiap Spirit Command memakai SP; biaya berbeda per pilot (fan wiki OG; contoh cuplikan Focus 15 SP, Strike 20 SP, belum terverifikasi). Twin Command memakai SP kedua anggota (sekunder).
- **Isi ulang.** SP diisi ulang setiap skenario (cuplikan fan wiki OG, belum terverifikasi). Sebagian skill pilot menaikkan SP, mengurangi biaya, atau mengisi ulang SP (cuplikan).
- **Konsentrasi (V, sumber primer).** Skill yang mengurangi biaya poin tiap Spirit Command, skala sesuai level (https://srw-v.suparobo.jp/system/).
- **Supporter Command (T, sumber primer).** S-SP dibagi semua sekutu, mulai dari setengah maksimum, bertambah 5 di tiap awal fase pemain. Perintah yang sama hanya bisa dipakai sekali per giliran. Biaya tiap pemakaian dibayar dari S-SP (https://sorewaterada.suparobo.jp/system/).
- **Compact (1999).** Daftar Spirit Command diacak tiap karakter dengan tanggal lahir dan golongan darah dari data WonderSwan (sekunder, en.wikipedia Compact). Ini cara menyisipkan variasi tanpa mengubah kode.
- **Pelajaran.** Satu sumber daya per karakter yang diisi ulang per misi (bukan per giliran) lebih sesuai roguelite daripada cooldown per giliran. Lihat ide 4.

## 9. Skill pilot dan ace

- **Skill pilot dengan level (4th, 1995; X, V).** Skill punya level dan skala pengaruhnya; angka per level tidak diberikan di sumber primer.
- **Ace (V, sumber primer).** Ace Pride: pilot jadi ace di 50 kill (normal 60). Ace mendapat bonus ace (https://srw-v.suparobo.jp/system/).
- **Ace A Portable (cuplikan).** Pilot mendapat skill bonus di 50 kill (sekunder).
- **Pelajaran.** Penanda ace berbasis jumlah kill yang jelas di UI bisa dipakai sebagai "mastery" ringan untuk tiap karakter. Lihat ide 6.

## 10. Upgrade dan bawa-bawa antarmisi

- **Upgrade unit (3rd, 1993).** 改造 (upgrade mesin), lalu 武器改造 (EX, 1994), dan 改造段階差別化 (64, 1999): unit lemah bisa di-upgrade lebih banyak kali (sumber: ja.wikipedia SRW; sekunder).
- **Alpha Gaiden (2001).** Semua senjata satu unit ditingkatkan sekaligus (sekunder, en.wikipedia Alpha Gaiden).
- **Parts (4th 1995; Compact 2 2000 V-UP).** V-UP memperkuat unit lemah saat dipasang (sekunder, ja.wikipedia SRW).
- **Parts di X dan V (sumber primer).** Unit parts di DD memberi kemampuan spesial; di X, Part Supply memungkinkan sekutu sebelah memakai parts (https://srw-v.suparobo.jp/system/, https://srwx.suparobo.jp/system/).
- **Carry-over (X, sumber primer).** Kode bonus di X membawa dana, pengalaman, kill, dan TacP ke cerita utama (https://srwx.suparobo.jp/).
- **Carry-over skenario (Compact 2, sekunder).** Progres tiap bagian dibawa ke bagian berikutnya.
- **Pelajaran.** Upgrade bertahap yang terlihat di layar cocok dengan Camp. Carry-over sebaiknya kecil supaya tidak memotong run.

## 11. MAP weapon

- **Ada opsi tidak mengenai sekutu (sekunder, en.wikipedia SRW).** Detail per judul belum terverifikasi.
- **Proteksi terhadap MAP (V, sumber primer).** Lihat bagian 3.
- **Pelajaran.** Peta serangan ke area dengan pengecualian sekutu adalah bentuk push/pull/throw dengan area. Lihat ide 6.

## 12. Ukuran dan barrier

- **Size modifier.** Lihat bagian 3 (fan wiki OG, belum terverifikasi).
- **Barrier.** Barrier mengurangi kerusakan akhir (fan wiki OG).
- **Pelajaran.** Ukuran mesin menjadi pengali akurasi dan kerusakan. Untuk Ladle, ukuran tidak relevan karena semua unit satu petak. Tidak diambil.

## 13. AI musuh dan desain boss

- **AUTO Type (30, sumber primer).** Setiap sekutu punya pola AI sendiri di menu "AUTO Type"; AUTO juga mengatur gerak dan serangan di peta (https://srw30-thirty.suparobo.jp/en/system). Ini bukan AI musuh tetapi pola pilihan sekutu.
- **AI musuh.** Tidak ada sumber primer yang dibuka tentang perilaku musuh SRW. **Belum terverifikasi.**
- **Boss.** Boss sering memakai Spirit Command sendiri (sekunder, cuplikan). Tidak ada angka.
- **Kritik auto-battle (30).** Kustomisasi minim, hanya pengaturan menyerang atau bertahan. Tidak sebanding dengan sistem gambit (sekunder, https://www.rpgsite.net/review/12163-super-robot-wars-30-review).
- **Pelajaran.** Pola AI yang bisa dipilih per unit lebih berguna dibanding AI musuh yang rumit. Ini bisa menjadi mode Casual, tetapi bukan prioritas v1.

## 14. Menang, kalah, dan tujuan opsional

- **Syarat clear (sumber primer).** Kalahkan semua musuh di peta (https://www.suparobo.jp/about). Ini sama dengan "Defeat all".
- **Tujuan bertahap (V, sekunder).** Beberapa tujuan bisa bertambah atau bertahap dalam satu peta.
- **SR points (OG: Moon Dwellers, sekunder).** Tujuan opsional dengan tantangan tambahan. Jumlah SR yang dimiliki mengatur kesulitan. Mode Beginner membayar dana untuk poin SR (https://www.rpgsite.net/review/4951-super-robot-wars-og-the-moon-dwellers-review). Angka pastinya belum terverifikasi.
- **Relic missions (30, sekunder).** Menggantikan SR points: tantangan opsional lebih berat, biasanya dengan hadiah part kuat (https://www.rpgsite.net/review/12163-super-robot-wars-30-review).
- **Pelajaran.** Tujuan opsional yang memberi hadiah kecil tidak mengubah syarat menang. Cocok untuk Rescue dan Escape sebagai bonus, bukan syarat utama. Lihat ide 5.

## 15. Rute bercabang

- **Select Scenario (Compact, sekunder).** Pemain memilih urutan misi.
- **Tactical Area Select (30, sumber primer).** Pilih titik di peta dunia; pilihan memengaruhi cerita dan urutan karakter/mesin yang didapat. Ada misi "legacy" opsional, dan ikon peri untuk peristiwa khusus. Dana, PP, dan MXP didapat dari musuh yang dikalahkan dan misi (https://srw30-thirty.suparobo.jp/en/system; https://www.bandainamcoent.eu/super-robot/news/super-robot-wars-30-explanation-of-the-new-system-tactical-area-select).
- **Kritik.** Misi emergency mengunci konten lain dan bisa membuat misi terlewat permanen; ulasan menyebutnya "frustrating misstep" (sekunder, noobfeed/rpgsite).
- **Pelajaran.** Rute di peta dunia berat untuk v1. Pilihan titik per run lebih sederhana: dua atau tiga pilihan per tahap. Lihat ide 5 dan "Jangan ditiru".

## 16. Tingkat kesulitan dan NG+

- **Y (sekunder).** Hard lebih ramah daripada keras; Expert punya aturan lebih ketat yang membatasi buff bersama (noobfeed Y).
- **30 (sekunder).** Pemain memilih tingkat kesulitan di awal dan bisa mengubahnya di antara misi (rpgsite 30).
- **Alpha.** Battle Mastery (Skill Point) memengaruhi kesulitan dan membuka unit (sekunder, en.wikipedia Alpha).
- **NG+ (OG: Moon Dwellers, sekunder).** Ada New Game+. Ulasan menyebut total 50 sampai 80 jam.
- **Pelajaran.** Kesulitan yang bisa diganti di tengah run sudah ada di Classic/Casual kita. Tidak perlu tambahan.

## 17. Antarmuka: forecast, rentang, dan lewati

- **Forecast angka (sumber primer belum dibuka).** Ulasan 30 menyebut tampilan critical hit chance yang baru (sekunder). Layar forecast angka pasti belum terverifikasi.
- **Status bar kiri atas (Y, sekunder).** Menampilkan sisa unit musuh terus-menerus; dipuji sebagai UI yang jelas (noobfeed).
- **Sembunyikan teks dan gauge saat animasi serangan (30, sekunder).** Dipuji, tetapi pemain ingin bisa mengubah saat animasi berjalan (rpgsite 30).
- **Animasi serangan (30, sekunder).** Animasi serangan khusus yang mewah tetapi sering memutus alur dengan transisi layar hitam; framerate dipotong untuk serangan ikonik, dan ulasan lebih menyukai alur Alpha 3 dan Z (rpgsite 30).
- **Lokasi misi tersembunyi (30, sekunder).** Muncul hanya saat diarahkan mouse (hover), dan game tidak memberi tahu saat ada yang baru; ini tidak nyaman (rpgsite 30).
- **Pelajaran.** Status sisa musuh di satu tempat sudah cukup. Animasi yang bisa dilewati atau dimatikan wajib ada, dan lokasi penting harus terlihat tanpa hover.

## 18. Yang dipuji dan dikeluhkan

Dipuji (berulang di sumber sekunder):
- Kedalaman strategi dan fitur kerja tim (skuad, serangan dukungan, Assist).
- Cerita yang bersambung dan kelanjutan dari judul ke judul (Y, 30).
- Animasi serangan yang ikonik dan soundtrack (Y, OG).
- Layar cerita dan peta dunia yang fleksibel (30, Y).

Dikeluhkan (berulang):
- Tujuan misi berulang ("kalahkan semua musuh") dan peta lebar tanpa tantangan medan (rpgsite OG, rpgsite 30).
- Pacing panjang dan grinding; siklus cerita-pertempuran-intermisi cepat membosankan (rpgsite OG).
- Misi emergency mengunci konten (noobfeed, rpgsite 30).
- Transisi layar hitam dan animasi yang terpotong (noobfeed, rpgsite).
- Kesulitan terlalu ringan menurut sebagian ulasan Y (noobfeed Y).
- Bug yang bisa dieksploitasi berat (W, en.wikipedia daftar judul).

## Pelajaran untuk Ladle & Lance

Ranking 8 ide terbaik, dengan effort dan apakah mengubah aturan. Semua tidak masuk daftar fitur setelah v1 di AGENTS.md (Ikatan, Pekerjaan sampingan, Musuh ber-class, Bekas luka, Julukan).

1. **Support Attack ringan dengan follow-up 0.5x dan batas per giliran (X).** Dipakai untuk Bodyguard membantu sekutu. Effort: **small**. Mengubah aturan: **ya**, tetapi kecil (satu aksi tambahan dengan pengali). Sumber: https://srwx.suparobo.jp/system/.
2. **Pasangan adjacent dengan penalti pada target tunggal dan bonus ke dua target (OG Twin, ALL/ALLW).** Memberi arti pada Flank +2: sekutu yang berdiri berhadapan dari dua sisi menjadi aksi bersama. Effort: **medium**. Mengubah aturan: **ya**. Sumber: en.wikipedia OG.
3. **Proteksi balasan sebagai skill: menghindar +10% atau bertahan 0.9x, dan proteksi terhadap area (hit setengah, damage 0.6x) (V).** Cocok untuk Charger dan Bodyguard, dan memberi jawaban terhadap serangan area. Effort: **small**. Mengubah aturan: **ya**, tetapi hanya lewat skill. Sumber: https://srw-v.suparobo.jp/system/.
4. **Sumber daya per karakter yang diisi ulang per misi (SP OG, S-SP T).** Cocok untuk skill loadout dan mastery: biaya per karakter, isi ulang di awal misi, bukan per giliran. Effort: **small**. Mengubah aturan: **tidak** pada misi, hanya satu angka baru. Sumber: https://sorewaterada.suparobo.jp/system/; fan wiki OG.
5. **Tujuan utama dan tujuan opsional yang terpisah dengan hadiah kecil (SR points, relic missions, tujuan bertahap V).** Memberi tambahan untuk Rescue, Escape, Survive tanpa mengubah syarat menang. Effort: **small**. Mengubah aturan: **tidak**. Sumber: sekunder (rpgsite OG dan 30); en.wikipedia V.
6. **Penanda ace berbasis jumlah kill (50 kill, normal 60) dan bonus kecil (V).** Cocok untuk mastery per class: setelah kill tertentu, satu slot skill terbuka. Effort: **small**. Mengubah aturan: **tidak**. Sumber: https://srw-v.suparobo.jp/system/.
7. **Pembukaan per misi (First Strike X: sekali per misi, misalnya gerak +3 atau kebal sebagian).** Memberi pilihan awal misi tanpa menambah sumber daya terus-menerus. Effort: **small**. Mengubah aturan: **ya**, satu efek sekali pakai. Sumber: https://srwx.suparobo.jp/system/.
8. **HUD ringkas: satu bar status sisa musuh dan opsi menyembunyikan teks saat animasi (Y, 30).** Sesuai aturan HUD tidak ramai di AGENTS.md. Effort: **small**. Mengubah aturan: **tidak**. Sumber: noobfeed Y, rpgsite 30 (sekunder).

Ide yang tidak masuk 8 besar tetapi layak dicatat: push/pull/throw dengan pengecualian sekutu (MAP weapon, sekunder), Fighting Spirit sebagai morale awal (X), dan Confuse yang memangkas hit setengah (OG, fan wiki). Semuanya butuh verifikasi angka sebelum dipakai.

Pemetaan ke fitur Ladle & Lance:
- Charger: Proteksi balasan (ide 3) dan Support Attack (ide 1).
- Hunter: pembuka misi (ide 7) atau Focus (+30 hit) bila diadaptasi menjadi bonus akurasi dalam batas kecil.
- Shover: push/pull/throw dengan pengecualian sekutu (MAP ally exclusion, sekunder).
- Bodyguard: Support Defend dan Protection 0.9x (ide 1 dan 3).
- Weakness +3 dan Flank +2: pasangan adjacent (ide 2) memberi bobot ke Flank.
- Goals: utama Defeat all, Leader, Survive, Escape, Rescue; bonus opsional (ide 5).

## Jangan ditiru

- **Unit lebih dari satu petak (SRW OG, Neo).** Menambah kasus gerak, tabrakan, dan forecast. Tidak sesuai grid kecil dan party 3.
- **Gerak radial atau giliran berdasar kecepatan (Neo, DD).** Bertentangan dengan urutan satu unit per aksi dan overlay Danger berbasis nomor urut.
- **Empat unit dalam satu skuad atau Maximum Break empat unit.** Tidak sesuai party 3.
- **Banyak sumber daya sekaligus (EN, Will, SP, TacP, S-SP, ExC, Assist Count, MXP).** HUD ramai dan sulit dibaca; kritik dari ulasan.
- **Enam atau tujuh Spirit Command per karakter.** Tidak perlu untuk 9 class dengan skill tree.
- **Rute peta dunia dengan misi emergency yang mengunci konten (30, Y).** Menambah kompleksitas run dan rawan membuat pemain kehilangan misi.
- **Auto-battle dengan kustomisasi minim dan Spirit Command otomatis.** Mengurangi kendali pemain.
- **Hit formula dan rumus kerusakan dari wiki penggemar dipakai sebagai angka acuan.** Hanya boleh diadaptasi dengan tes sendiri.
- **Kritik yang konsisten:** tujuan berulang, pacing panjang, dan transisi yang memutus alur.

## Yang tidak bisa diverifikasi

- Rumus hit, damage, dan blok pada judul Classic (1991–1999), Alpha, dan Z. Hanya ada rumus OG dari wiki penggemar dan cuplikan Z dari mesin pencari (lparchive belum bisa dibuka).
- Angka SP per Spirit Command per pilot untuk OG dan judul lain (hanya contoh Focus 15, Strike 20; sumber cuplikan).
- Ambang Will dan aturan Hyper Mode di luar Y (Hyper Mode 120 dari appmedia, sekunder).
- Maximum Break: tiga deskripsi berbeda di sumber yang dibaca.
- Mekanik Z, Z2, dan Z3 (Negotiator, Chain/Dimension, Dual Battle): tidak ditemukan sumber primer atau sekunder yang memadai.
- Perilaku AI musuh dan boss pada semua judul.
- Layar forecast angka, kecepatan animasi, dan opsi lewati pada judul selain 30.
- Wawancara Takanobu Terada tentang keseimbangan atau SP: tidak ditemukan di sumber yang bisa dibuka.
- Terjemahan Inggris nama sistem pada halaman resmi Jepang adalah terjemahan penulis.
- Tidak ada screenshot yang dianalisis; tampilan HUD hanya dari deskripsi ulasan.
