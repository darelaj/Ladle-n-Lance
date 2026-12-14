# Desain Fase 2: map dan combat

14 Desember 2026 · **Disetujui pemilik 14 Desember.** Belum ada kode yang diubah. Menggantikan tabel Fase 2 di [overhaul](2026-12-13-riset-dan-rencana-overhaul.md). Berlaku bersama [keputusan overhaul](2026-12-14-keputusan-overhaul.md) dan [desain peta](2026-12-13-map-design.md).

Bertanda **(usulan)** berarti belum pernah diputuskan pemilik; angkanya nilai awal di `balance.ts`.

## Maksud

Pertarungan cepat bersentuhan, ancaman dibaca dari jangkauan seperti Fire Emblem, tiap peta terasa sebagai tempat, dan tidak semua pertarungan dimenangkan dengan cara yang sama.

## Tujuan, bukan tujuan, anti-tujuan

| | Isi |
| --- | --- |
| Tujuan | Kontak pertama paling lambat giliran 2, rata-rata 5–6 giliran per pertarungan, giliran unit tanpa aksi di bawah 15% (diukur bot). |
| Tujuan | Musuh berbeda masalah, bukan hanya berbeda angka. |
| Bukan tujuan | Serangan balik, Break, Ikatan, skill baru, ciri khas class, seni musuh baru, suasana baru. |
| Anti-tujuan | Pemain tidak bisa tahu siapa yang bisa dipukul musuh giliran ini. |
| Anti-tujuan | Save lama rusak atau ter-reset. |

## Sudah selesai atau gugur

| Tugas lama | Status |
| --- | --- |
| 2.0 niat mengunci unit | Gugur: niat musuh dihapus. |
| 2.3 balasan dan Break | Gugur: serangan balik dibatalkan, Break dihapus (14 Desember). |
| 2.9 level musuh, peluang kena, critical, serang dua kali | Selesai di overhaul class. |

## Pendekatan yang dipertimbangkan

| Pendekatan | Untung | Rugi |
| --- | --- | --- |
| **Dipilih: combat dulu, peta sesudahnya, satu rencana** | Bot dan tempo dibereskan sekali sebelum peta diukur | Tampilan baru terlihat belakangan |
| Peta dulu | Perubahan cepat terlihat | Jarak awal disetel dua kali; bot masih membaca niat |
| Dua rencana terpisah | Tiap rencana pendek | Tempo dan keseimbangan saling bergantung, jadi diulang |

## 1. Musuh tanpa niat

- Tiap musuh memilih sasaran saat gilirannya sendiri, dari papan saat itu. Pilihannya pasti (tanpa lemparan); hanya kena dan critical yang dilempar.
- Urutan pilihan **(usulan)**: bisa diserang giliran ini → bisa ditumbangkan → damage harapan terbesar → HP paling sedikit → paling dekat.
- Dihapus: panah dan petak niat, "Will take N damage", `threats()`.
- Ditambah: tombol **Danger [D]** menampilkan gabungan jangkauan semua musuh. Menyorot satu musuh tetap menampilkan jangkauannya, dan bila ada unit party terpilih, juga damage serta peluang kenanya terhadap unit itu **(usulan)**.
- Peringatan air pasang tetap.

### Peran musuh

Pemilik memilih (14 Desember): tiap peran memaksa pemain menjawab dengan cara berbeda. Dipertimbangkan: (A) Charger dan Sentry yang bangun berkelompok, paling murah tetapi musuh tetap terasa sama; (**B, dipilih**) empat peran yang memakai posisi dan medan; (C) perilaku mengikuti tujuan pertarungan, tidak berbeda di Defeat all. Rincian di bawah **(usulan)**.

| Peran | Aturan | Jawaban pemain | Musuh |
| --- | --- | --- | --- |
| Charger | Aturan pilihan di atas; bila tidak ada yang terjangkau, mendekati yang terdekat. | Duel biasa. | thug, thrower, harpooneer, goblin, dread_mech |
| Hunter | Selalu menuju party dengan HP paling sedikit, lewat jalan memutar bila perlu. Tidak bisa menembus unit. Bila mangsanya belum terjangkau, ia memukul siapa pun yang terjangkau dari petak akhirnya. | Hadang jalannya dengan badan. | rat, plague_rat, scrap_drone |
| Shover | Serangan yang kena juga mendorong 1 petak, dengan aturan dorong yang sudah ada. Memilih petak serang yang membenturkan ke dinding, menjatuhkan dari ketinggian, atau mendorong ke air (benturan ke unit tidak berefek dalam aturan dorong sekarang, dan tidak ada petak api). Tidak pernah mendorong ke jurang: di tepi jurang unit tetap di tempat. | Jaga tempat berdiri. | brute, orc, ogre |
| Bodyguard | Kawan yang bersebelahan menerima damage serangan 2 lebih kecil (tidak menumpuk, tidak untuk dirinya sendiri, tidak untuk medan). Bergerak ke sebelah pemimpin, atau kawan ber-HP paling sedikit, dan menyerang hanya bila tetap bersebelahan. Tanpa kawan menjadi Charger. | Dorong ia menjauh, atau habisi dulu. | bouncer, dread_suit |

- Boss adalah Charger ditambah satu peran: boss area 1 Shover, area 2 Bodyguard, area 3 Hunter, area 4 Shover.
- Peran tampil sebagai ikon di unit dan satu kalimat di jendela info. Forecast menulis `Guarded`; menyorot Shover dengan unit party terpilih menampilkan arah dorongnya.
- Bila membaca `reachOf` saja menyesatkan (Shover), jendela info menulis `Pushes on hit`.

## 2. Tipe musuh dan jepit

| Tipe | Musuh **(usulan)** | Lemah terhadap tag class |
| --- | --- | --- |
| Infantry | thug, brute, orc | control |
| Armored | bouncer, dread_mech, dread_suit, ogre, boss | heavy |
| Beast | rat, plague_rat | reach |
| Ranged | thrower, harpooneer, goblin, scrap_drone | melee |

- Class yang sedang dipakai penyerang punya tag itu → damage +3 sebelum Def/Res, hanya untuk serangan (bukan dorong, tarik, lempar, atau medan). Forecast menulis `Effective`.
- Tipe **Flying dicabut (usulan)**: tanpa aturan gerak sendiri, namanya menipu.
- **Jepit:** serangan dari petak bersebelahan dengan sasaran, sementara kawan berdiri tepat di sisi seberang → damage +2. Hanya untuk party **(usulan)**. Forecast menulis `Flank`.

## 3. Tempo

Jarak awal 7–9 langkah di semua suasana. Zona muncul boleh menempati baris terluar inti. Peta dari seed lama berubah susunannya; save tetap dimuat.

## 4. Tujuan pertarungan (usulan)

| Tujuan | Menang bila |
| --- | --- |
| Defeat all | Semua musuh tumbang (bawaan). |
| Defeat the leader | Pemimpin tumbang. Dipakai semua boss. |
| Survive | Bertahan 5 giliran party. |
| Escape | Semua anggota yang masih berdiri berada di petak pintu keluar. |
| Rescue | Tiap warga didatangi dan diberi Help. Warga tidak bergerak, tidak bisa diserang. |

- Tiap area: dua encounter biasa memakai tujuan selain Defeat all. Encounter pertama run selalu Defeat all.
- Bala bantuan ditandai di petak muncul satu giliran sebelumnya. Dipakai Survive dan boss area 2–3.
- Panel giliran menulis tujuan dan hitungannya. Hadiah dan EXP sama seperti menang biasa.

## 5. Classic dan Casual

Diputuskan (keputusan 3, 7, 11), belum dibuat.

- Dipilih saat mulai run, tampil di layar peta, tidak bisa diganti di tengah run.
- **Classic:** fase Downed dan revival seperti sekarang. Karakter yang masih gugur saat run berakhir dihapus dari kru; kru diisi rekrut baru tanpa mastery sampai jumlah awal **(usulan: jumlah awal, bukan hanya saat kru habis)**.
- **Casual:** yang gugur kembali sesudah pertarungan, tanpa cedera atau Fragile. Run tetap kalah bila seluruh party tumbang **(usulan)**.
- Run tersimpan tanpa pilihan mode diselesaikan dengan aturan sekarang **(usulan)**.

## 6. Peta

Mengikuti [desain peta](2026-12-13-map-design.md). Tambahan:

- Dua bagian terpisah: **logika** (data inti Flooded Docks 3 + 1, penempatan, nama tempat, petak tinggi 15%) dan **tampilan** (sekeliling, tembok, penanda, hiasan lantai), yang menunggu lembar Gemini dari pemilik dan tidak menghambat task lain.
- Inti tiap pertarungan diturunkan dari seed + area + urutan pertarungan, sehingga tidak ada data save baru.

## 7. Penutup: keseimbangan dan sisa lama

- Bot membaca jangkauan bahaya, peran musuh, tipe, jepit, dan tujuan.
- Boss ikut diuji jumlah pukulannya (sekarang Def 4 membuat serangan dasar hanya 1 damage).
- Komentar `throwProp` disamakan dengan kode: tong meledak hanya bila sasarannya terbakar **(usulan)**.
- Forecast Help menampilkan HP; teks skill di pohon class ikut Str/Mag; News tidak menyebut mastery dua kali.

## Batasan untuk pembangun

- `SAVE_VERSION` dan `RUN_SNAPSHOT_VERSION` tetap; field baru opsional.
- `src/core` tanpa Phaser, angka di `balance.ts`, isi di `src/data`, teks game berbahasa Inggris.
- `sim.test` tetap 5–95%. Tes dulu, satu task satu commit.

## Diserahkan ke pembangun

Bentuk data, tata letak tombol, ikon, dan panel, isi tiap inti, algoritma penempatan, dan teks Inggris.
