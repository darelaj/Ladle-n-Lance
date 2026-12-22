# Riset lengkap: SD Gundam G Generation

Tujuan: memetakan seluruh seri SD Gundam G Generation (GG) dan mengambil mekanik yang bisa dipakai untuk Ladle & Lance: party sekitar 3 unit, grid isometrik kecil, 9 class dengan pohon skill, loadout, mastery, promosi, musuh Charger/Hunter/Shover/Bodyguard, weakness +3, flank +2, push/pull/throw, tujuan Defeat all/Leader/Survive/Escape/Rescue, dan HUD yang tidak ramai.

Melanjutkan `docs/research/srw-g-generation.md` (riset awal yang tipis). Dokumen ini tidak mengulang isinya kecuali bila ada koreksi.

## Ringkasan

- GG adalah seri strategi giliran dengan unit dan pilot dari banyak seri Gundam. Berbeda dengan Super Robot Wars, pilot GG tidak terkunci ke mesin asalnya.
- Garis besar: seri awal (1998 sampai 2002) fokus pada alur resmi Universal Century (UC) dan crossover ringan. Seri 2002 sampai 2009 (NEO, SEED, DS, Cross Drive, Spirits, Wars) memperkenalkan giliran per unit yang lebih kaya, kombinasi serangan, dan chance step. Seri 2011 sampai 2019 (World, 3D, Overworld, Genesis, Cross Rays) menambah pilihan skill, Generation Break, dan Secret Mission. Seri mobile (2003 sampai 2025, termasuk Eternal) memakai gacha, support, dan sistem pengembangan.
- Mekanik yang paling menonjol dan berulang: (1) kill memberi aksi tambahan, (2) tension atau morale yang naik karena kill atau menghindar, (3) pengembangan unit lewat XP atau materi, (4) capture musuh, (5) serangan gabungan dari beberapa unit, (6) reinforcement yang bisa dipicu per misi (Wars Break / Generation Break), (7) pilot yang bisa disewa atau dikumpulkan untuk satu misi.
- Untuk Ladle, enam ide paling layak ada di Bagian "Pelajaran" di bawah. Sebagian besar rasio angka GG (rumus hit, besar damage, ambang tension) belum bisa diverifikasi dari sumber yang terbuka.

## Catatan sumber dan keterbatasan

- Sumber primer yang terbuka: halaman resmi Eternal di `http://gget.ggame.jp/en/system/` dan `http://gget.ggame.jp/en/about/` (dua-duanya hanya menjelaskan sistem umum, tanpa angka). Halaman utama ggene.jp, `gget.ggame.jp` versi Jepang, dan manual PDF tidak terbuka dalam sesi ini.
- Sumber sekunder utama: Wikipedia Jepang (ja) untuk tiap judul, dan Wikipedia Inggris (en). Keduanya dibaca lewat ekstraksi, bukan salinan langsung.
- Sumber yang menolak akses (HTTP 403 atau 404): wiki altema.jp untuk battle system Eternal (`https://altema.jp/ggeneeternal/battle` 403), Destructoid (403 saat dibuka, hanya cuplikan pencarian yang terbaca), en wiki untuk Spirits (404), en wiki untuk World (404), ja wiki untuk Cross Drive (404). Fandom GG dan wiki komunitas (Fandom 402, neo-akurasu 502) tidak dipakai.
- Cuplikan pencarian (bukan halaman yang dibuka) dipakai hanya untuk arah umum dan diberi label sekunder.
- Angka: hampir semua angka yang ada berasal dari halaman resmi Eternal (persentase limit break dari cuplikan altema) atau dari ja wiki. Rumus damage, peluang hit, dan ambang morale tidak ditemukan di sumber yang terbuka.

## Timeline

Tanggal dari ja wiki bila tersedia. Kolom "Sistem kunci" hanya menyebut hal yang disebut sumber.

| Tahun | Judul | Platform | Sistem kunci / perubahan | Sumber |
|---|---|---|---|---|
| 1998 (8/6) | SD Gundam G Generation | PlayStation | Debut seri. Mewarisi sistem SD Gundam Generation. 42 stage, 470+ unit, 160+ karakter. | [ja](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION) (tidak dibuka penuh, lihat catatan) |
| 1999 (8/12) | GGENERATION-ZERO | PlayStation | Tension (気力), bonus step (kill oleh non-kapal memberi aksi lagi), ACE registration, bridge crew, rental karakter, 50 stage, 700+ unit | [ja ZERO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION-ZERO) |
| 2000 (8/3) | GGENERATION-F | PlayStation | 38 sumber, 1.000+ unit. Turn A bonus. | [ja](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION) |
| 2000 (7/13) | GATHER BEAT | WonderSwan | Seri vanguard (tim kecil). Squad tiga orang jadi standar handheld. Link PocketStation. | [en](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation), [ja](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION) |
| 2001 (5/2) | F.I.F (add-on F) | PlayStation | Ekspansi misi bonus dan ensiklopedia unit. | [ja](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION) |
| 2001 (6/14) | GATHER BEAT 2 | WonderSwan Color | Misi unduhan. | [ja](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION) |
| 2002 (9/26) | MONOEYE GUNDAMS | WonderSwan Color | Cerita original pertama. | [ja](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION), [en](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation) |
| 2002 | DA | PC | Game ketik (typing). Bukan inti sistem. | [en](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation) |
| 2002 (11/28) | NEO | PlayStation 2 | Seri 3D pertama. Initiative (イニシアチブ制) dengan 機動値 sebagai penentu urutan aksi. Awakening (覚醒値) untuk senjata Newtype. Special Attack saat tension 超強気. Limit block. Jarak senjata 3 tingkat (近/中/遠). | [ja NEO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_NEO), [en](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation) |
| 2003 (4/8) | G Generation-i | i-mode (ponsel) | Judul ponsel pertama. Berlanjut i2 (2005) dan i3 (2007). | [ja](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION) |
| 2003 (11/27) | ADVANCE | Game Boy Advance | Remake gaya GATHER BEAT dengan konten SEED. | [ja](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION), [en](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation) |
| 2004 (2/19) | SEED | PlayStation 2 | Mode situasi (15 stage), mode generasi (25 stage), SEED tour. | [ja](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION) |
| 2005 (5/26) | DS | Nintendo DS | Combination attack pertama (en). Hyper Mode aktif saat SP mencapai ambang (angka tidak disebut). Tiga rute cerita. | [ja](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION), [en DS](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation_DS) |
| 2006 | PORTABLE | PSP | Double cut-in (karakter utama), master unit (援護 dalam jangkauan), 一斉射撃 untuk kapal tertentu, Haro Score (rank stage memberi opsi part). Briefing berlapis. | [ja PORTABLE](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_PORTABLE) |
| 2007 (8/9) | CROSS DRIVE | Nintendo DS | Posisi (ポジション制), Twin/Triple/Cross Drive (2 sampai 4 unit dalam formasi). Tidak ada supply point. | [ja](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION), [en](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation) |
| 2007 (11/29) | SPIRITS | PlayStation 2 | Super attack (超一撃) saat tension 超強気 dan kill. Pinpoint attack ke titik vital kapal. Scout point dari rank Haro. Kapal punya hit location. Unit besar memakan lebih dari satu petak. | [ja SPIRITS](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_SPIRITS), [en](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation) |
| 2009 (8/6) | WARS | PlayStation 2 / Wii | Wars Break (reinforcement dengan syarat), exchange (ukar unit setara dengan kapital), support defend, 援護射撃, character ability, MAP weapon sebagian jadi senjata biasa. | [ja WARS](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WARS), [en](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation_Wars) |
| 2009 (8/28) | MOBILE | i-appli | Judul ponsel. | [ja](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION) |
| 2010 | MOBILE NEXT UNIVERSE | feature phone, Android 2012 | Judul ponsel. | [ja](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION) |
| 2010 (12/15) | TOUCH | iOS | Kendali sentuh. | [ja](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION) |
| 2011 (2/24) | WORLD | PSP / Wii | Generation Break (nama baru Wars Break), Secret Mission, World Tour, mode karakter buatan (My Character), special attack (pengganti cut-in), master unit bisa keluar dari kapal, MAP weapon tidak melukai sekutu (sebagian besar). Secret Level dibuka setelah 2 Wars Break (en). | [ja WORLD](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WORLD), [en](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation) |
| 2011 (12/22) | 3D | Nintendo 3DS | Sistem Mobile Suit AGE, sistem dua kursi (複座), 精神コマンド dari SRW. Design dan trade dihapus dan digabung ke development. Unit harus didaftarkan lewat 解析. | [ja](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION), [en](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation) |
| 2012 (9/27) | OVER WORLD | PSP | Master skill (hanya karakter master), world core (dua jalur, clear keduanya membuka Over World). Hyper Mode F91 aktif saat morale maksimum (en). | [ja OVER WORLD](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_OVER_WORLD), [en](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation) |
| 2013 | FRONTIER | iOS / Android | Online. Ditutup 26 Oktober 2017 (en). Rincian sistem belum terverifikasi. | [en](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation) |
| 2016 (11/22) | GENESIS | PS4 / PS Vita (Switch 2018) | Grafik HD 3DCG, 650+ unit, squad tiga orang di handheld. Capture setelah kapal induk dihancurkan (sebagian judul). Retelling UC awal. | [ja](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION), [en](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation_Genesis) |
| 2017 | RE | iOS / Android | Online. Ditutup 30 Oktober 2018 (en). | [en](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation) |
| 2019 (11/28) | CROSS RAYS | PS4 / Switch / PC | Dunia non-UC saja (Wing, SEED, 00, Iron-Blooded Orphans). Rilis Amerika Utara pertama (Steam). | [en](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation) |
| 2025 (4/16) | ETERNAL | iOS / Android | Gacha. Battle: tim 5 pasang unit-karakter + 1 supporter (resmi). Chance step per pilot (CS1, CS2). Limit break +20/+30/+40% (cuplikan altema). | [ja](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION), [resmi](http://gget.ggame.jp/en/system/), [altema](https://altema.jp/ggeneeternal/unit/801) |

Catatan timeline: en dan ja kadang berbeda nama judul (F.I.F ditulis "IF" di en) dan urutan ponsel. Tanggal di atas memakai ja wiki.

## Sistem per bagian

### 1. Giliran, urutan aksi, dan chance step

- Giliran per unit (ZERO dan seterusnya): pemain memilih satu unit per aksi. Ini mirip grid kita. Sumber: [ja ZERO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION-ZERO).
- Bonus step (ZERO): bila unit selain kapal mengalahkan musuh, unit itu bisa bertindak lagi. Ini adalah cikal bakal chance step. Sumber: [ja ZERO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION-ZERO), [ja utama](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION).
- Initiative (NEO): sistem urutan aksi baru. Setiap unit punya 機動値 (nilai gerak). Kecepatan tim (チーム速度) ikut menentukan berapa aksi per fase. Angka dan rumus tidak disebut. Sumber: [ja NEO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_NEO).
- Chance step (Eternal, istilah resmi di wiki komunitas): unit dapat bertindak dua kali bila pilot memiliki CS1 atau CS2. Pemicu pastinya belum terverifikasi. Sumber: cuplikan [altema](https://altema.jp/ggeneeternal/characs), [altema battle](https://altema.jp/ggeneeternal/battle) (403, hanya cuplikan).
- Generation Break / Wars Break (WARS, WORLD): saat stage mulai, syarat tambahan ditampilkan. Bila syarat terpenuhi, musuh tambahan muncul. Maksimal 2 kali per stage (kecuali extra stage). Minimal satu tambahan dari seri lain. Bisa dilewati tanpa penalti tertulis. Hadiah tidak disebut. Sumber: [ja WARS](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WARS), [ja WORLD](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WORLD).

### 2. Tension (気力) dan Hyper Mode

- Tension (ZERO): naik karena mengalahkan musuh atau menghindari serangan. Level tertinggi 超強気: serangan selalu critical. Sumber: [ja ZERO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION-ZERO).
- Level tension lain dan angka naik-turunnya tidak disebut. Belum terverifikasi.
- Tension sebagai pemicu skill: 超強気 membuka Special Attack (NEO), 超一撃 saat membunuh (SPIRITS), dan Special Attack sekarang lebih sering di WORLD. Sumber: [ja ZERO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION-ZERO), [ja NEO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_NEO).
- Hyper Mode: di konsol, beberapa unit seperti F91 aktif saat morale pilot maksimum (en). Di judul portable, aktif saat SP mencapai ambang (DS; angka tidak disebut). Di handheld juga pakai ID Command. Sumber: [en utama](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation), [en DS](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation_DS).
- Latar cerita Hyper Mode: pilot UC biasanya Newtype, dan pilot alternate-universe biasanya sistem khusus mesin (misalnya ZERO System). Sumber: [en utama](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation).
- Awakening (覚醒値, NEO): menentukan kemampuan senjata khusus Newtype (bits, funnel). Nilai ambang tidak disebut. Sumber: [ja NEO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_NEO).

### 3. Pengembangan, desain, dan evolusi unit

- Dua gaya (ja utama): gaya Tom Create (ZERO, F, Portable, Spirits, WARS) dan gaya Vanguard (GATHER BEAT, Advance, Genesis). Tom Create: XP pilot membuat unit naik level dan bisa berubah menjadi unit lain lewat 開発. Ada juga 設計, yaitu dua unit jadi bahan untuk unit baru. Vanguard: karakter dilatih, supply point dipakai untuk mendapatkan unit. Unit didapat dengan membongkar unit lain menjadi suku cadang. Tidak ada desain. Sumber: [ja utama](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION).
- 3D: 設計 dan 交換 dihapus dan disatukan ke 開発. Unit yang bukan hasil 開発 harus didaftarkan lewat 解析. Sumber: [ja utama](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION).
- WORLD: 開発 dan 交換 dikembalikan ke sistem WORLD. Karakter original bisa membuat unit lewat 特殊設計 (OVER WORLD). Sumber: [ja OVER WORLD](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_OVER_WORLD).
- Eternal: tiap seri punya Development Diagram. Bahan berasal dari unit, Capital, dan item khusus. Unit langka butuh bahan tambahan. Sumber resmi: [resmi system](http://gget.ggame.jp/en/system/).
- Upgrade: unit, karakter, dan supporter bisa ditingkatkan lewat stage upgrade atau event (resmi). Limit break (Eternal): ada tiga tingkat, +20%, +30%, +40% statistik (cuplikan altema, sekunder, belum terverifikasi lewat halaman sumber). Sumber: [altema limit break](https://altema.jp/ggeneeternal/gennkaitoltupa) (cuplikan).
- Experience (ZERO): kill menaikkan level. Pada level ambang, unit bisa diubah lewat 開発. Level tamu tidak terbawa ke stage berikutnya, tetapi level pasukan sendiri terbawa. Sumber: [ja ZERO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION-ZERO).
- WORLD: bonus kemampuan naik setelah unit level 20. Sumber: [ja WORLD](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WORLD).
- 3D: poin bonus level-up bisa dibawa ke pengembangan berikutnya tanpa dialokasikan. Sumber: [ja WORLD](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WORLD) (ringkasan bagian 3D).

### 4. Capture (捕獲)

- Gaya Tom Create: setelah kapal musuh hancur, unit musuh yang dikerahkan tidak bisa bertindak, dan bisa ditangkap ke slot kosong kapal (ZERO dan turunannya). Unit tangkapan dipakai langsung atau dibongkar jadi Capital dan part. Sumber: [ja utama](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION).
- Gaya Vanguard (handheld): HP harus dikurangi atau unit dikepung beberapa unit sekutu. Biasanya hanya untuk unit yang dikemudikan prajurit biasa. Sumber: [en Genesis](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation_Genesis), [ja utama](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION).
- Batas pengepungan (berapa unit) belum terverifikasi. Ringkasan en menyebut "three or more" untuk beberapa judul handheld.
- Sebagian judul memperbolehkan capture setelah kapal induk hancur (en).
- Capture di Overworld: slot kapal dihapus, semua unit yang menyerah bisa ditangkap. Skill master "free capture" memungkinkan penangkapan di luar jangkauan kapal (ja OVER WORLD).
- Rekrutmen musuh (simpatik atau lawan): ada di banyak judul (en utama).

### 5. Serangan gabungan, squad, dan serangan kelompok

- Gather Beat (2000): tim tiga orang di handheld. Standar handheld setelahnya (en utama, en Genesis).
- Cross Drive (2007): formasi 2 sampai 4 unit. Twin Drive, Triple Drive, Cross Drive. Aktif saat formasi tertentu dipenuhi. Sumber: [ja utama](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION), [en utama](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation).
- Wars (2009): 援護射撃 (serangan gabungan dengan kapal), support defend (satu unit melindungi sekutu dari serangan), dan support attack (tidak tercantum di ja wiki). Sumber: [ja WARS](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WARS).
- Portable: double cut-in saat karakter utama bertarung (sebatas tampilan). Master unit menyokong sekutu dalam jangkauannya. Sumber: [ja PORTABLE](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_PORTABLE).
- Eternal: satu tim memuat 5 pasang unit-karakter dan 1 supporter. Pasangan yang cocok (tipe unit dan karakter) dianjurkan, dan supporter memberi leader skill yang meningkatkan kemampuan unit. Sumber: [resmi system](http://gget.ggame.jp/en/system/).

### 6. Pilot dan karakter: skill, rekrutmen, dan koleksi

- Character ability: diperkenalkan di WARS. WORLD membuatnya bisa dipilih. OVER WORLD hampir semua bisa dipilih, kecuali master skill milik karakter master. Sumber: [ja WARS](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WARS), [ja OVER WORLD](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_OVER_WORLD).
- Rental (ZERO, dan seterusnya): membayar Capital untuk memakai karakter dari skenario yang sudah tamat untuk satu stage. Satu orang tidak bisa tampil dua kali sekaligus. Beberapa karakter hanya didapat lewat ACE registration. Sumber: [ja ZERO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION-ZERO).
- ACE registration (ZERO): unit yang naik ke level ACE masuk daftar produksi. Dibutuhkan agar unit muncul di profil MS. Di WARS diganti dengan Exchange. Sumber: [ja ZERO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION-ZERO), [ja WARS](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WARS).
- Scout (SPIRITS): poin scout diperoleh dari rank Haro. Poin menentukan karakter asli yang bergabung. Karakter utama butuh poin tinggi. Semua karakter butuh rank tertinggi di setiap stage. Sumber: [ja SPIRITS](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_SPIRITS).
- Haro Score (PORTABLE): rank pada stage memberi opsi part. Dihapus di WARS. Dikritik sebagai sistem yang berbelit (sekunder, lihat Bagian Kritik). Sumber: [ja PORTABLE](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_PORTABLE).
- Master character (WORLD): karakter khusus dengan master skill, dan bisa berangkat dari kapal. Sumber: [ja OVER WORLD](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_OVER_WORLD).
- My Character (WORLD): karakter buatan dengan pilihan tipe pertumbuhan. Sumber: [ja WORLD](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WORLD).
- Sistem dua kursi (複座) muncul di 3D: dua pilot dalam satu unit. Detail aturannya belum terverifikasi.

### 7. Kapal (戦艦) dan dukungan kapal

- Bridge crew (ZERO): selain kapten, kapal punya kru. Pilot dengan kemampuan piloting tinggi sebagai juru mudi menaikkan evasi kapal. Pilot dengan maintenance tinggi sebagai mekanik menaikkan recovery HP/EN unit yang dibawa. Sumber: [ja ZERO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION-ZERO).
- Spirits: damage kapal bergantung titik kena. Katapult bisa diatur. Arah hadap mengubah gerak (maju kuat, samping atau mundur lemah). Pinpoint attack ke titik vital. Sumber: [ja SPIRITS](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_SPIRITS).
- 一斉射撃 (PORTABLE, WARS): kapal tertentu bisa menembak banyak sasaran, jumlahnya tergantung jenis kapal. Sumber: [ja PORTABLE](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_PORTABLE).
- Kapal sebagai pemicu serangan gabungan: 援護射撃 (WARS). Sumber: [ja WARS](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WARS).

### 8. Jarak, medan, petak, dan EN

- Jarak senjata 3 tingkat (近, 中, 遠) di NEO. Sumber: [ja NEO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_NEO).
- Unit besar memakan lebih dari satu petak (Spirits menyebut beberapa unit dan kapal dengan jumlah petak berbeda). Sumber: [en utama](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation).
- Medan dan efek terrain: tidak ditemukan detail di sumber terbuka. Belum terverifikasi.
- EN: ada di stat Eternal (HP, EN, ATK, DEF, mobilitas) menurut cuplikan limit break dan dari halaman resmi. Rumus konsumsi EN tidak ditemukan. Belum terverifikasi.
- Limit block (NEO): mengatur jumlah serangan per unit. Mekanisme pasti belum terverifikasi.

### 9. Serangan area (MAP weapon)

- Wars: sebagian senjata MAP bisa dipakai sebagai senjata biasa (ja WARS).
- World: sebagian besar MAP weapon tidak lagi melukai sekutu (ja WORLD, dengan pengecualian).
- Sumber: [ja WARS](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WARS), [ja WORLD](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WORLD).

### 10. Misi, tujuan, dan struktur stage

- Tujuan utama: kalahkan semua musuh (en utama, konsisten di seluruh seri). Sumber: [en utama](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation).
- Secret Mission (WORLD): tantangan tertentu bila diselesaikan memunculkan karakter dan unit dari seri lain. Daftar misi tidak disebut. Sumber: [ja WORLD](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WORLD).
- Generation Break (WORLD): syarat stage, reinforcement, maksimal 2. Sumber: [ja WORLD](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WORLD).
- Secret Level (WORLD): terbuka setelah dua Wars Break (en). Belum terverifikasi lewat halaman WORLD (en 404). Sumber: [en utama](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation).
- World Tour dan World Core (WORLD, OVER WORLD): dua jalur. Menyelesaikan keduanya membuka tahap akhir. Sumber: [ja OVER WORLD](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_OVER_WORLD).
- Core Impact (OVER WORLD): setelah Generation Break kedua dan syarat tertentu, muncul musuh dengan statistik sama dengan pasukan pemain. Sumber: [ja OVER WORLD](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_OVER_WORLD).
- Eternal: stage "Universe" mengulang adegan dan kutipan terkenal dari berbagai karya Gundam. Sumber: [resmi system](http://gget.ggame.jp/en/system/).

### 11. Musuh, AI, dan bos

- AI musuh: tidak ditemukan penjelasan di sumber yang terbuka. Belum terverifikasi.
- Bos: di Genesis dan Spirits, beberapa musuh punya skill khusus. Detail belum terverifikasi.
- Di Spirits, stage merujuk ke Turn A Gundam. Di Wars, lebih dari 50 stage. Sumber: [en Genesis](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation_Genesis), [en utama](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation).
- Musuh simpatik bisa direkrut (sebagian judul). Sumber: [en Genesis](https://en.wikipedia.org/wiki/SD_Gundam_G_Generation_Genesis).

### 12. UI, animasi, dan presentasi

- Cut-in: double cut-in PORTABLE (karakter utama saja). Cockpit cut-in SPIRITS (kombinasi tertentu). WORLD mengganti cut-in dengan special attack yang lebih banyak. Sumber: [ja PORTABLE](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_PORTABLE), [ja WORLD](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WORLD).
- Layar briefing PORTABLE dianggap berlapis dan membingungkan (cuplikan ulasan pengguna, sekunder). Sumber: [kakaku Portable](https://review.kakaku.com/review/41371210280/) (cuplikan pencarian).
- Genesis: model 3D diganti total, grafik HD. Sumber: [kakaku Genesis](https://review.kakaku.com/review/K0001030100) (cuplikan pencarian).
- 3D: cepat dimuat dan BGM dipuji (津久井箇人, Inside, dikutip oleh ja NEO). Sumber: [ja NEO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_NEO).
- Eternal: mode Auto untuk pemain ponsel. Sumber: [resmi system](http://gget.ggame.jp/en/system/).
- Belum terverifikasi: opsi kecepatan animasi, lewati animasi, dan format forecast hit di sebagian besar judul.

### 13. Apa yang dipuji dan dikeluhkan

Pujian (sekunder):
- Pengembangan unit dan transformasi yang terlihat. Sumber: [GMA review (cuplikan)](https://gmanetwork.com/news/scitech/technology/593019/sd-gundam-g-generation-genesis-is-a-fun-exploration-of-gundam-history/story).
- Keterbukaan roster. Banyak unit dari banyak seri membuat pemain terus mencari unit baru. Sumber: [GMA review (cuplikan)](https://gmanetwork.com/news/scitech/technology/593019/sd-gundam-g-generation-genesis-is-a-fun-exploration-of-gundam-history/story).
- Fokus sistem lebih penting daripada cerita (3D, pujian 津久井箇人 dikutip ja NEO).
- WARS dinilai lebih enak dimainkan dibanding sebelumnya (kakaku, cuplikan).

Kritik (sekunder):
- Haro Score (Portable) dan UI dikritik sebagai kelemahan sistem. Satu situs pribadi tentang GG Gensou (judul lain, bukan Portable) juga menyebut Haro Score tidak disukai dan UI-nya termasuk yang paling buruk di seri (sekunder, cuplikan pencarian: [situs pribadi GG Gensou](https://www.ne.jp/asahi/krk/kct/misc/ggen.htm)).
- Genesis: tampilan dan cerita dinilai kurang (GMA review, cuplikan). Destructoid memberi 7/10 dan menyebut masalah pada penutupan misi dini (cuplikan pencarian, halaman 403): [Destructoid](https://www.destructoid.com/reviews/import-review-sd-gundam-g-generation-genesis/).
- 3D: sistem desain dan trade dihapus, jumlah unit berkurang (cuplikan kakaku/ja NEO).
- Mode 3D pada NEO dan SEED: gerak monoton, loading lama, strategi dinilai dangkal (cuplikan ulasan pengguna, sekunder).
- Penutupan misi dini yang membuang progres (Destructoid, cuplikan).

## Pelajaran untuk Ladle & Lance

Peringkat delapan ide terbaik untuk roguelite dengan party 3 di grid isometrik kecil. Setiap ide memberi effort (S: kurang dari satu hari, M: beberapa hari, L: lebih dari seminggu) dan menjelaskan apakah aturan berubah.

1. **Kill memberi aksi tambahan (bonus step, ZERO).** Bila unit biasa mengalahkan musuh, unit itu bertindak lagi; kapal atau pemimpin tidak. Ini menghubungkan "kill" dengan tempo, dan cocok dengan flank +2 dan weakness +3 karena keduanya membuka kesempatan kedua. Effort S. Mengubah aturan: ya. Batas satu tambahan per unit per giliran dianjurkan agar tidak memicu loop. Sumber: [ja ZERO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION-ZERO).

2. **Chance step per pilot sebagai angka di class (CS1, CS2, Eternal).** Jumlah aksi tambahan dibawa oleh pilot atau class, bukan dibagi rata. Ini menjadi tuas pohon skill dan mastery: class tertentu bisa mendapat satu kali atau dua kali lewat skill tree. Effort S-M (data dan UI kecil). Mengubah aturan: ya, tetapi lewat data skill. Sumber: cuplikan [altema characs](https://altema.jp/ggeneeternal/characs).

3. **Formasi serangan gabungan (Cross Drive, Twin/Triple).** Dua atau tiga unit yang membentuk posisi tertentu menghasilkan serangan bersama. Ini cocok dengan Flank +2 dan bisa menjadi skill class (misalnya "pasangan" untuk Hunter dan Bodyguard). Dengan party 3, formasi penuh (tiga unit) lebih realistis daripada 4 atau 5. Effort M. Mengubah aturan: ya. Sumber: [ja utama](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION).

4. **Tension per unit: kill dan dodge menaikkan, puncak membuat serangan critical.** Meniru tension ZERO. Puncak bisa dipasang ke mastery (misalnya Shover mendapat efek push tanpa biaya). Effort M. Mengubah aturan: ya, ada sumber daya baru. Hati-hati: tanpa angka dari sumber, nilai awal harus dibuat di tes dan diseimbangkan di `src/data/balance.ts`. Sumber: [ja ZERO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION-ZERO).

5. **Reinforcement opsional yang syaratnya terlihat sejak awal (Wars Break / Generation Break).** Di awal misi ditampilkan syarat tambahan. Bila terpenuhi, musuh baru muncul, dengan batas maksimal dua per misi. Pemain bisa menang tanpa memenuhinya. Ini memberi variasi untuk Survive dan Escape tanpa menambah tujuan baru. Effort M. Mengubah aturan: ya (menambah musuh di tengah misi). Sumber: [ja WARS](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WARS).

6. **Sewa karakter yang sudah tamat untuk satu misi (rental, ZERO).** Di Camp, pemain bisa menyewa pilot dari run sebelumnya untuk satu pertempuran, dengan biaya dari sumber daya Camp. Ini bukan mengubah aturan tempur, cuma meta. Satu karakter tidak bisa muncul dua kali di misi yang sama. Effort S. Mengubah aturan: tidak. Sumber: [ja ZERO](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION-ZERO).

7. **Poin scout dari rank misi (SPIRITS).** Rank misi memberi poin yang membuka karakter. Poin ini memberi alasan untuk mengulang misi lama dengan rank lebih tinggi, dan cocok dengan Camp. Effort S. Mengubah aturan: tidak. Sumber: [ja SPIRITS](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_SPIRITS). Catatan: Haro Score di Portable dikritik, jadi rank harus jelas dan tidak berbelit.

8. **Tantangan opsional rahasia dengan hadiah karakter (Secret Mission, WORLD).** Misi tambahan dengan syarat khusus yang membuka karakter dari seri lain. Di Ladle, bisa berupa tujuan tambahan di atas lima goal (misalnya "Selesaikan tanpa unit tumbang") yang memberi hadiah. Ini tidak memengaruhi goal utama. Effort S. Mengubah aturan: tidak. Sumber: [ja WORLD](https://ja.wikipedia.org/wiki/SD%E3%82%AC%E3%83%B3%E3%83%80%E3%83%A0_GGENERATION_WORLD).

Catatan: delapan ide di atas tidak termasuk capture (Bodyguard), tension sebagai hal yang berat, atau kapal. Capture cocok dengan Bodyguard dan Rescue, tetapi effort L dan belum diverifikasi angkanya, jadi ditunda.

## Jangan ditiru

- Tim 5 pasang unit-karakter plus supporter (Eternal). Tidak cocok dengan party 3 dan tidak cocok dengan grid kecil. Menambah beban UI.
- Unit yang memakan beberapa petak (Spirits, Genesis). Membuat grid rumit dan tidak sesuai isometrik kecil.
- Kapal sebagai unit (hit location, katapult, facing, bridge crew). Terlalu banyak sistem baru untuk v1 dan tidak ada di spec.
- Haro Score (Portable). Sistem poin berbelit dengan opsi part yang sulit dibaca, dikritik di banyak ulasan.
- Limit break lewat duplikat gacha (Eternal). Ini model monetisasi yang tidak cocok dengan game offline roguelite.
- Initiative dengan 機動値 dan kecepatan tim (NEO). Menambah urutan aksi yang rumit dan bertabrakan dengan giliran per unit yang sudah sederhana.
- Briefing berlapis (Portable) dan forecast yang bertumpuk. Kami harus menjaga HUD ringan.
- Mode 3D dengan loading lambat dan gerak monoton (NEO, SEED, cuplikan ulasan). Tidak relevan untuk grid 2D isometrik.
- Eksklusi fitur post-v1 dari `AGENTS.md`: Ikatan, Pekerjaan sampingan, Musuh ber-class, Bekas luka, dan Julukan tidak dibahas di sini.

## Yang tidak bisa diverifikasi

- Rumus damage, peluang hit, EN, dan ambang morale tidak ditemukan di sumber yang terbuka.
- Pemicu chance step di Eternal (CS1 dan CS2) dan rumus tambahannya: hanya cuplikan dari altema.jp, halaman battle 403.
- Nilai ambang Hyper Mode di DS, dan pemicu Hyper Mode di Eternal dan Genesis.
- Angka tension selain level puncak "超強気".
- Hadiah Wars Break dan Generation Break, dan daftar Secret Mission.
- Detail Cross Drive: ukuran formasi dan posisi tepat (halaman ja Cross Drive 404).
- Detail Spirits dan DS di en wiki (halaman 404 atau tidak terbaca penuh).
- Konten Frontier dan RE (rincian sistem tidak terbaca).
- AI musuh, pola bos, dan aturan medan secara lengkap.
- Angka penjualan dan skor Famitsu (tidak ditemukan; satu angka 450.000 kiriman NEO dari GameMeca tidak diverifikasi).
- Opsi kecepatan animasi dan UI forecast untuk sebagian besar judul.
- Ulasan Destructoid, GMA, dan kakaku dikutip dari cuplikan pencarian, bukan halaman penuh.
