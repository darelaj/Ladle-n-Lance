# Desain class: EXP, promosi, ganti class, dan skill mastery

13 Desember 2026 · **Disetujui pemilik 14 Desember.** Aturan promosi dan angka sudah disesuaikan dengan [keputusan overhaul](2026-12-14-keputusan-overhaul.md): 3 area, sekitar 12 pertarungan. Belum ada kode yang diubah.

**Sebagian diganti oleh [desain stat, level, dan EXP](2026-12-14-stat-dan-level-design.md)** (disetujui, tanpa serangan balik): bukan tujuan "kenaikan stat acak", aturan 1 (EXP), aturan 2 (level dan level musuh), ambang rank, efek pohon universal di aturan 7, dan baris pertumbuhan di "Angka awal".

## Maksud

Kata pemilik: yang paling disukai dari Fire Emblem adalah **promosi dan ganti class untuk meracik skill antar class**, dan **class yang unik**: cara bermain, skill, dan mekaniknya berubah sesuai class. Pemilik juga meminta **EXP karakter dan EXP class**.

Sekarang ganti class menghapus skill, poin, dan promosi. Yang bisa dibawa hanya satu skill warisan, dari class yang sudah dikuasai lintas run, ke class yang tag dan atributnya cocok. Karakter juga tidak punya level.

## Tujuan, bukan tujuan, anti-tujuan

| | Isi |
| --- | --- |
| Tujuan | Dalam satu run, satu karakter bisa melewati 2–4 class dan membawa sesuatu dari tiap class. |
| Tujuan | Dua karakter di class yang sama bisa bermain berbeda karena skill yang dibawanya. |
| Tujuan | Berada di sebuah class tetap terasa lain dari sekadar membawa skill-nya. |
| Tujuan | Karakter terasa tumbuh sepanjang run, seperti satu kampanye pendek. |
| Bukan tujuan | Kenaikan stat acak, level yang tersimpan antar-run, class baru. |
| Anti-tujuan | Semua karakter berujung memakai tiga skill yang sama. |
| Anti-tujuan | Ganti class terasa seperti hukuman. |
| Anti-tujuan | Pemain mengulur giliran demi EXP, atau unit pendukung tertinggal. |

## Pendekatan yang dipertimbangkan

| Topik | Pilihan pemilik | Yang tidak dipilih |
| --- | --- | --- |
| Membawa skill antar class | **Skill mastery** (mirip Fortune's Weave) | Semua skill dibawa; class kedua sebagai paket |
| Umur level karakter | **Mengulang tiap run** | Tersimpan terus; campuran |
| Pohon universal | **Mengarahkan pertumbuhan** | Dibiarkan memberi angka langsung; hanya berisi aturan |

## Aturan

### 1. EXP

Ada dua bar, tetapi satu perolehan: tiap EXP yang didapat masuk ke **karakter** dan ke **class yang sedang dipakai**. 100 EXP menaikkan satu level atau satu rank. Keduanya mulai dari 1 dan mengulang tiap run.

| Sumber, per pertarungan yang dimenangkan | EXP |
| --- | --- |
| Ikut bertarung dan selamat (termasuk yang sempat Downed) | 70 |
| Tiap aksi yang dilakukan (kena atau meleset): memukul, memulihkan, mendorong, menarik, melempar, membuat petak licin atau air, menolong | 10 |
| Menumbangkan musuh | tambahan 10 |
| Batas seluruh bonus di atas, termasuk menumbangkan | 50 |
| Cadangan yang tidak ikut | 35 |
| Gugur | 0 |

Rekrut baru bergabung dengan level rata-rata party dikurangi 1.

### 2. Level karakter

Kenaikan stat tetap, bukan acak. Stat awal dari atribut tidak berubah.

- **Semua karakter:** HP +1 tiap level, Damage +1 tiap 5 level.
- **Dua atribut tertinggi karakter** tumbuh lebih cepat. Bila seri, pakai urutan atribut.

| Atribut | Tambahan |
| --- | --- |
| Body | HP +1 lagi tiap 2 level |
| Strength | Damage +1 di Lv 8 dan 15 |
| Agility | Move +1 di Lv 10 |
| Wit | Lempar +1 petak di Lv 6 dan 12 |
| Nerve | Resist +1 di Lv 6 dan 12 |
| Talent | EXP +10% |

**Musuh ikut naik level**, mengikuti kemajuan run, bukan level party: level musuh = 1 + jumlah pertarungan di jalur yang sudah dilewati (sekitar Lv 1 sampai 12). Per level, HP +4% dan Damage +1 tiap 5 level.

Threat tidak berubah dan tetap soal pilihan: class, gear, relic, dan rute berisiko. Level party tidak dihitung ke Party Power, karena pertumbuhannya sejalan dengan kemajuan run yang sudah dibalas lewat level musuh. Jadi bermain bagus tetap terasa menguntungkan.

### 3. Rank class

| Diraih | Saat | Yang didapat |
| --- | --- | --- |
| Poin class | Tiap naik rank | 2 poin untuk pohon class (menggantikan 2 poin per kemenangan) |
| Skill mastery aktif | Rank 3 | Satu skill aktif class itu |
| Skill mastery passive | Rank 5 | Satu passive class itu |
| Passive promosi | Begitu passive wujud Advanced atau Master dipelajari | Passive wujud itu |

Skill mastery tetap milik karakter sampai run selesai, tanpa syarat tag atau atribut, dan tidak perlu dibeli dengan poin. Passive promosi tetap dibeli dengan poin, dan setiap yang sudah dipelajari bisa dibawa; yang membatasi adalah slotnya.

**Promosi dipegang level karakter**, bukan poin di satu class, jadi ganti class tidak menunda promosi:

| Tingkat | Level | Syarat lain (tetap seperti sekarang) | Paling cepat |
| --- | --- | --- | --- |
| Advanced | 4 | Kebiasaan bertarung | Sekitar pertarungan 3 |
| Master | 7 | Wujud Advanced dikuasai, resep (1 Elite Crest), menang satu fight Elite dengan wujud itu di run ini | Sekitar pertarungan 6 |
| Legendary | 10 | Wujud Master dikuasai, resep (3 Elite Crest), pencapaian khusus, menang satu fight Elite di Threat High atau lebih | Sekitar pertarungan 9 |

Promosi tidak lagi memakai poin class dan tidak mensyaratkan jurus puncak. Di camp, karakter boleh mengambil wujud class mana pun yang ditemukan, sesuai levelnya, asalkan syarat wujud itu terpenuhi. Poin class hanya membeli pohon class dan pohon wujud. Jalur pendek (Android, Mech, Juggernaut) terbuka di Lv 7. Memulai run dari wujud yang dikuasai lewat loadout awal (#46) tidak perlu level. Hitungan kebiasaan tetap dikumpulkan seumur hidup, dari class mana pun.

Class yang sudah **dikuasai lintas run** (5 kemenangan, seperti sekarang) membuat kedua skill mastery-nya tersedia sejak awal run.

### 4. Ganti class

- Di camp, kecuali camp pertama, ke class yang sudah ditemukan. Gratis.
- Tiap class menyimpan sendiri rank, skill, loadout, poin, dan promosinya selama run. Kembali ke class itu, semuanya utuh.
- Level karakter tidak terpengaruh.

### 5. Slot

Tiap karakter punya **3 slot mastery**, bebas diisi aktif atau passive, menggantikan 1 slot warisan. Slot lain tetap: skill inti, 3 skill fleksibel, 2 passive dari class yang sedang dipakai.

- Skill mastery **hanya bekerja di class lain**. Di class asalnya skill itu dibeli lewat pohon, sehingga pilihan cabang tidak bisa diakali.
- Bonus stat tetap (HP, Move, Damage) dari slot mastery **tidak menumpuk**: untuk tiap stat hanya yang terbesar yang dihitung.
- **Tidak bisa dibawa:** skill inti (termasuk inti wujud), aturan khas, keistimewaan tipe, bonus dan kelemahan stat, pohon class, dan aturan Legendary.

### 6. Aturan khas per class

Berlaku hanya selama memakai class itu, dan diperkuat oleh promosi. Tiga contoh pertama, sisanya dirancang setelah tiga ini dicoba:

| Class | Aturan khas | Rasanya |
| --- | --- | --- |
| Butcher | Bila pukulannya menumbangkan musuh, maju ke petak musuh itu dan boleh melangkah 1 petak lagi. | Menerobos barisan |
| Courier | Boleh memakai sisa langkah setelah beraksi (seperti Canto). | Pukul lalu kabur |
| Plumber | Selama berdiri di air atau di sebelahnya, jangkauan skill +2. | Menguasai genangan |

### 7. Pohon universal

Permanen antar-run. Cara mendapat poin, node yang sudah dibeli, keystone, node penghubung, dan node tersembunyi tidak berubah. Cabang atribut tidak lagi memberi angka sejak awal, melainkan lewat level:

| Node (tingkat) | Sekarang, per tingkat | Baru, per tingkat | Total maksimal |
| --- | --- | --- | --- |
| Tough Body (3) | HP +2 | HP +1 di Lv 6 dan 12 | +6 HP |
| Pushing Power (2) | Damage +1 | Damage +1 mulai Lv 5 (tingkat 2 mulai Lv 11) | +2 |
| Light Feet (1) | Move +1 | Move +1 mulai Lv 5 | +1 |
| Sharp Eyes (2) | Lempar +1 | Lempar +1 mulai Lv 4 (tingkat 2 mulai Lv 9) | +2 |
| Nerves of Steel (2) | Resist +1 | Resist +1 mulai Lv 4 (tingkat 2 mulai Lv 9) | +2 |
| Quick Study (1) | Mastery 1 menang lebih cepat | EXP class +15% | – |

Tiga node warisan lama mendapat efek baru: Strong Back membuka skill mastery class Heavy satu rank lebih awal, Long Arms sama untuk class Reach, dan Open Mind memberi +1 slot mastery.

## Contoh meracik

Jasper masuk run sebagai Butcher di Lv 1. Setelah dua pertarungan ia Butcher Rank 3 dan mendapat **Heavy Swing**; setelah dua lagi Rank 5 dan mendapat **Iron Gut**. Di camp ia pindah ke Courier, Rank 1, tetapi tetap Lv 5. Sekarang ia melaju jauh, menghantam dengan Heavy Swing, lalu mundur dengan sisa langkahnya. Kalau kembali ke Butcher, rank dan promosinya masih ada.

```text
┌ LEVEL UP ─ Jasper ───────────────┐
│ Lv 4 → 5      HP 19 → 20         │
│ Light Feet    Move 3 → 4         │
│ Butcher Rank 5: learned Iron Gut │
└──────────────────────────────────┘
```

## Skill mastery tiap class

| Class | Aktif | Passive |
| --- | --- | --- |
| Civilian | Kick | Jog |
| Fisherman | Long Cast | Old Salt |
| Janitor | Wet Floor | Soft Soles |
| Butcher | Heavy Swing | Iron Gut |
| Plumber | Burst Pipe | Tool Belt |
| Baker | Sweet Bun | Hot Oven |
| Apothecary | Venom Brew | Potent Mix |
| Smith | Iron Ram | Tempered Grip |
| Courier | Skillet Fling | Light Feet |
| Android | Taser Dart | Servo Boost |
| Mech | Boiler Jet | Steam Drive |
| Juggernaut | Quake Stomp | Power Gauntlets |

**Tabel ini pengisi sementara, dan Fase 4 mengganti ke-24-nya.** Ke-12 skill aktifnya kalah mutlak oleh skill lain di class asalnya, dan banyak passive-nya hanya menambah Move atau Damage. Meracik baru terasa kalau skill-nya berbeda.

## Angka awal

Semua angka di dokumen ini adalah nilai awal yang belum diuji, dan ada di `balance.ts`.

| Angka | Nilai | Diuji dengan | Lulus bila | Kalau gagal |
| --- | --- | --- | --- | --- |
| EXP menang | 70 | Pemilik memainkan satu run | Level naik kira-kira sekali tiap pertarungan, Lv 10–15 di akhir | Naikkan atau turunkan 10 |
| Rank skill aktif | 3 | Sama | Sudah punya skill dari class lain sebelum area 2 selesai | Turunkan ke 2 |
| Rank passive | 5 | Sama | Bisa mendapat kedua skill dari minimal 2 class per run | Turunkan ke 4 |
| Slot mastery | 3 | Akhir run, lihat 4 anggota party | Minimal 3 racikan berbeda | Turunkan ke 2 |
| Pertumbuhan party (HP; Damage) | +1 per level; +1 tiap 5 level | Bot dan satu run | Winrate bot tetap antara 5% dan 95% | Setel kekuatan musuh dulu |

## Dampak ke keputusan yang sudah ada

| Keputusan | Perubahan |
| --- | --- |
| `spec.md`: "Ganti class mereset class tree" | Dihapus. |
| Poin class per kemenangan | Menjadi 2 poin per rank. |
| #45 (syarat evolusi) dan tabel biaya katalog | Poin class diganti level karakter; syarat jurus puncak dihapus; Legendary tidak lagi butuh boss di Threat Severe. |
| #25 dan #49 (slot) | 1 slot warisan menjadi 3 slot mastery. |
| #27 (satu skill warisan per class) | Menjadi satu aktif, satu passive, ditambah passive promosi. |
| #28 dan #29 (syarat tag dan atribut) | Syarat dihapus. |
| #30–33 (pohon universal) | Cabang atribut dan node warisan berubah efek. |
| #47 (Threat) | Party Power menghitung class dan wujud tertinggi yang dicapai tiap anggota run ini, supaya ganti class tidak bisa dipakai untuk menurunkannya. |
| #9–12, #48 (Threat dan musuh) | Rumus Threat tetap. Level musuh adalah lapisan terpisah yang mengikuti kemajuan run. |
| Cadangan | Kini mendapat EXP, jadi rank class-nya naik. Sebelumnya cadangan tidak mendapat poin class. |

Tidak berubah: empat tier dan dua cabang (#5, #6, #22), batas stat pohon (#50), resep Elite Crest, dan loadout awal (#46).

## Batasan untuk pembangun

- **Save tidak boleh ter-reset.** Pemeriksa save menolak isi `learned` yang bukan dari class sekarang. Jadi class yang sedang dipakai tetap di kolom lama, dan level, EXP, rank, serta progres class lain disimpan di kolom baru yang opsional. `SAVE_VERSION` tidak dinaikkan. Isi `inherited` lama dibaca sebagai skill mastery pertama. Run yang sedang berjalan bisa dilanjutkan, dengan level dan rank mulai dari 1.
- Id dan tingkat node pohon universal tidak berubah, supaya poin yang sudah dipakai tetap utuh.
- Aturan di `src/core` tanpa Phaser, angka di `balance.ts`.
- Bot simulasi harus bisa naik level, ganti class, dan memasang skill mastery, supaya `sim.test` tetap bermakna.
- Tampilan class (tab Class, task 1.6) disiapkan untuk menampilkan level, rank, dan skill mastery.

## Diserahkan ke pembangun

Bentuk persis data tersimpan, tata letak layar, dan teks bahasa Inggris di dalam game.

## Waktu pengerjaan

Dikerjakan **setelah Fase 1, sebelum map dan combat**, termasuk level karakter dan level musuh. Aturan khas (6) dan skill yang lebih berbeda (Fase 4) menyusul; sampai itu racikannya masih terasa hambar. Peluang kena, serangan balik, dan musuh tanpa niat datang di Fase map dan combat.
