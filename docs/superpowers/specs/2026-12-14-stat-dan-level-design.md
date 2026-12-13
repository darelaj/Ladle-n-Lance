# Desain stat, level, dan EXP

14 Desember 2026 · **Menunggu tinjauan pemilik.** Arah besarnya sudah disetujui di percakapan; angka dan pilihan bertanda *(usulan saya)* belum. Belum ada kode yang diubah. Bila bertentangan dengan [desain class](2026-12-13-class-mastery-design.md), dokumen ini yang berlaku.

## Maksud

Pemilik meminta EXP karakter dan EXP class dipisah, naik level yang tidak terlalu mudah atau sulit, dan stat yang dipikirkan ulang dengan referensi Fire Emblem dan D&D. Pemilik menyukai keduanya, ingin dicampur, dan ingin **stat tumbuh acak**.

## Tujuan, bukan tujuan, anti-tujuan

| | Isi |
| --- | --- |
| Tujuan | Naik level terasa seperti Fire Emblem: stat naik acak dan dua karakter tumbuh berbeda. |
| Tujuan | Bakat bawaan (atribut) dan class sama-sama terasa dalam pertumbuhan. |
| Tujuan | Level dan rank class punya iramanya sendiri. |
| Bukan tujuan | Sistem senjata, level yang tersimpan antar-run, class baru. |
| Anti-tujuan | Level up kosong, atau bisa diulang dengan memuat ulang save. |
| Anti-tujuan | Def membuat dorongan dan medan tidak berguna. |

## Pendekatan yang dipertimbangkan

| Pendekatan | Untung | Rugi |
| --- | --- | --- |
| Campuran awal: enam atribut tetap, kenaikan pasti | Paling kecil perubahannya | Level up terasa datar |
| Fire Emblem penuh: atribut dihapus, stat tumbuh acak, ada senjata | Paling mirip aslinya | Semua angka, save, dan pohon universal dirombak |
| **Dipilih: tiga lapis.** Atribut jadi bakat, stat Fire Emblem tumbuh acak, class menambah keduanya, tanpa senjata | Rasa keduanya, save aman | Hitungan combat harus ikut dikerjakan |

## 1. Tiga lapis

| Lapis | Isi | Berubah kapan |
| --- | --- | --- |
| Atribut | Body, Strength, Agility, Wit, Nerve, Luck (id lama: `tubuh`, `tenaga`, `kelincahan`, `akal`, `nyali`, `bakat`) | Tidak pernah. `bakat` hanya berganti label Talent → Luck |
| Stat | HP, Str, Mag, Dex, Spd, Lck, Def, Res, Mov | Naik acak saat level up, diulang tiap run |
| Class | Bonus stat tetap dan tambahan peluang tumbuh | Saat ganti class |

## 2. Stat

Semua angka *(usulan saya)*, belum diuji, ada di `balance.ts`.

| Stat | Awal (Lv 1) | Peluang naik tiap level | Dipakai untuk |
| --- | --- | --- | --- |
| HP | 6 + 2×Body | selalu +1; peluang +1 lagi 10%×Body + class | daya tahan |
| Str | Strength + class | 20% + 10%×Strength + class | damage fisik |
| Mag | Wit + class | 20% + 10%×Wit + class | damage sihir, pemulihan |
| Dex | Wit + class | 20% + 10%×Wit + class | Hit, Crit |
| Spd | Agility + class (min 0) | 20% + 10%×Agility + class | Avoid, serang dua kali |
| Lck | Luck + class | 20% + 10%×Luck + class | Hit, Avoid, menahan critical |
| Def | ½ Body (bulat bawah) + class | 10% + 5%×Body + class | mengurangi damage fisik |
| Res | ½ Nerve (bulat bawah) + class | 10% + 5%×Nerve + class | mengurangi damage sihir |
| Mov | seperti sekarang | tidak tumbuh | langkah |

- Peluang dibatasi 100%. Selain HP, minimal satu stat naik; bila tidak ada yang lolos, stat dengan peluang tertinggi naik 1.
- Peluang tumbuh memakai class yang sedang dipakai saat level up. Bonus stat tetap ikut class. Hasil naik milik karakter, terbawa saat ganti class.
- Lemparan tumbuh diturunkan dari seed run + id karakter + level, jadi memuat ulang memberi hasil yang sama.

### Class

Wujud evolusi mewarisi baris class dasarnya. Bonus HP, Move, Damage, dan Resist yang sudah ada di class tetap berlaku. *(Tabel ini usulan saya.)*

| Class | Bonus stat | Tambahan peluang tumbuh |
| --- | --- | --- |
| Civilian | Lck +1 | semua +5% |
| Fisherman | Dex +2 | Dex +20%, Str +10% |
| Janitor | Spd +1, Res +1 | Spd +15%, Res +15% |
| Butcher | Str +2, Spd −1 | Str +20%, Def +10% |
| Plumber | Def +1, Mag +1 | Def +15%, Dex +15% |
| Baker | Mag +1, Res +1 | Mag +20%, Res +15% |
| Apothecary | Mag +2, Dex +1 | Mag +20%, Res +10% |
| Smith | Def +2, Spd −1 | Def +20%, Str +10% |
| Courier | Spd +2 | Spd +25%, Lck +10% |
| Android | Dex +1, Mag +1 | Dex +15%, Mag +15% |
| Mech | Def +1, Spd −1 | Def +15%, Mag +15% |
| Juggernaut | Str +1, Def +2, Spd −1 | Str +15%, Def +15% |

### Angka lama

- `damage` dari gear, sifat, class, wujud, passive, dan taktik menjadi bonus datar yang ditambahkan ke serangan Str maupun Mag.
- `damage` dari atribut Strength dan dari node Pushing Power dihapus, diganti stat Str.
- `resist` yang sekarang (memendekkan status, dari Nerve) diberi label **Status Guard** supaya tidak tertukar dengan Res.
- `shove`, `throwBonus`, `move`, dan `masteryWins` tetap dari atribut seperti sekarang.

## 3. Combat

Keputusan overhaul 5, 10, 12, dan 13 (peluang kena dan critical, semua aksi ke musuh bisa meleset, lemparan ber-seed, serangan balik dan dobel) dikerjakan di fase ini, bukan menunggu Fase 2.

| | Rumus *(usulan saya)* |
| --- | --- |
| Damage serangan | kekuatan skill + Str atau Mag + bonus − Def atau Res, minimal 1 |
| Hit | akurasi + 2×Dex + ½ Lck − (2×Spd + Lck sasaran), 0–100 |
| Akurasi | serangan 80; serangan berkekuatan 6 ke atas 70; dorong dan tarik 85; lempar 80; musuh 75 |
| Crit | 5 + ½ Dex − Lck sasaran, minimal 0; damage 2x. Serangan berkekuatan 6 ke atas +10. Musuh mulai dari 0, bukan 5 |
| Serang dua kali | Spd unggul 3 atau lebih, hanya serangan |
| Pemulihan | jumlah skill + Mag/3 |

- **Sihir:** semua serangan milik Apothecary, Android, dan Mech (termasuk wujudnya) dan semua pemulihan memakai Mag; serangannya melawan Res. Selebihnya Str melawan Def. Yang menentukan class asal skill, jadi Taser Dart yang dibawa Butcher tetap memakai Mag. *(usulan saya)*
- **Dorong dan tarik:** damage = angka skill + bonus datar, tanpa Str dan Def, sama seperti medan. Kalau ikut Str, mendorong lebih kuat daripada menyerang padahal tidak dibalas. *(usulan saya)*
- **Lempar yang meleset:** benda tetap jatuh dan pecah di petak sasaran dengan efek medannya; hanya sasarannya yang tidak terkena damage atau status. *(usulan saya)*
- **Peluang ditampilkan jujur:** dua lemparan dirata-rata, dan angka di layar adalah peluang sebenarnya hasil cara itu.

| Jenis aksi | Bisa meleset | Critical | Dobel | Dibalas |
| --- | --- | --- | --- | --- |
| Serangan | ya | ya | ya | ya |
| Dorong, tarik | ya | tidak | tidak | tidak |
| Lempar ke musuh | ya | tidak | tidak | tidak |
| Pulih, pel, air, sumur | tidak | – | – | – |

- Meleset berarti tidak ada damage, status, atau perpindahan.
- **Serangan balik:** sasaran yang selamat dan penyerangnya ada dalam jangkauan serangannya membalas sekali (dua kali bila Spd unggul 3). Anggota party membalas dengan skill serangan pertama di loadout; tanpa skill serangan, tidak membalas.
- **Medan tidak dikurangi Def atau Res:** benturan, jatuh, barrel, api, dan status tetap angka tetap. Angka itu relatif mengecil saat HP tumbuh, dan itu diterima. *(usulan saya)*
- **Forecast** menampilkan Hit, Crit, damage, tanda ×2, dan balasan.

## 4. Musuh

Level musuh = 1 + jumlah pertarungan di jalur yang sudah dilewati. Stat diturunkan dari data yang ada, tanpa tabel per musuh. `n` = level − 1, hasil dibulatkan ke bawah. *(usulan saya)*

| Stat | Rumus |
| --- | --- |
| HP | HP sekarang × (1 + 0,04n) |
| Str atau Mag | 3 + `damage` + 1 + 0,55n (ini menggantikan damage dasar 3) |
| Def | 2 (+1 bila punya `resist`) + 0,35n |
| Res | 1 (+1 bila punya `resist`) + 0,3n |
| Spd | 2×`move` − 4, lalu +0,5n bila `move` 4 ke atas, selain itu +0,25n |
| Dex | 3 + 0,4n |
| Lck | 2 + 0,3n |

Musuh yang membakar atau meracuni dari jarak jauh memakai Mag.

## 5. EXP

Menggantikan aturan satu perolehan untuk dua bar di desain class. Keduanya mulai dari 1 dan mengulang tiap run.

| | EXP karakter | EXP class |
| --- | --- | --- |
| Ikut dan selamat (termasuk sempat Downed) | 80 | 20 |
| Tambahan | +10 per musuh ditumbangkan, maks 20 | +5 per pakai skill class itu, kena atau meleset, maks 6 kali |
| Cadangan | 40 | 10 |
| Gugur | 0 | 0 |
| Naik | level tiap 100 | rank 2–5 di total 30, 70, 120, 170, lalu tiap 60 |

- Hanya pertarungan yang dimenangkan. Serangan balik tidak dihitung sebagai pemakaian skill.
- Skill mastery yang dibawa dihitung sebagai pemakaian untuk class yang sedang dipakai.
- Pendukung tanpa tumbangan tetap mencapai Lv 4, 7, 10 setelah pertarungan ke 4, 7, 10. Angka dasar 80 (bukan 70 seperti usulan awal) dipilih supaya tidak tertinggal.
- **Kejar level:** EXP karakter × (1 + 0,15 × (level musuh − level karakter)), dibatasi 0,5 sampai 1,6.
- Rekrut baru bergabung di level rata-rata party dikurangi 1; kenaikan stat Lv 2 ke atas dilempar saat itu.
- Promosi tetap di Lv 4, 7, 10. Skill mastery tetap di rank 3 dan 5. Tiap rank memberi 2 poin class.

## 6. Pohon universal

Id, tingkat, dan poin yang sudah dipakai tidak berubah. Cabang atribut sekarang menambah peluang tumbuh.

| Node (tingkat) | Per tingkat | Tambahan |
| --- | --- | --- |
| Tough Body (3) | +10% untuk HP tambahan dan Def | – |
| Pushing Power (2) | +10% Str | – |
| Light Feet (1) | +10% Spd | Move +1 mulai Lv 5 |
| Sharp Eyes (2) | +10% Dex dan Mag | lempar +1 petak mulai Lv 4 |
| Nerves of Steel (2) | +10% Res | Status Guard +1 mulai Lv 4 |
| Quick Study (1) | EXP class +15% | – |

Node warisan tetap seperti desain class. Keystone, node penghubung, dan node tersembunyi tidak berubah.

## Target keseimbangan

Diuji dengan tes per level (nilai harapan, sama level) dan bot. Dari simulasi kasar, belum dari game.

| Ukuran, Lv 1, 6, dan 12 | Lulus bila |
| --- | --- |
| Pukulan untuk menumbangkan thug / brute | 2–6 / 4–12 |
| Pukulan thug / brute untuk menjatuhkan party | 1,5–4 / 1–3 |
| Peluang kena party / musuh, anggota biasa (bukan Courier) | 80–97% / 75–90% |
| Agility 4 terhadap thug | serang dua kali paling lambat Lv 6 |
| Rat terhadap Butcher ber-Agility 2 | serang dua kali |
| Lv 4, 7, 10 | setelah pertarungan ke 3–4, 6–7, 9–10 |
| Level di akhir run | 11–13 (cadangan sekitar 7) |
| `sim.test` | winrate bot tetap 5–95% |

## Batasan untuk pembangun

- `SAVE_VERSION` tetap. Atribut lama tidak ditulis ulang; level, EXP, rank, dan hasil tumbuh disimpan di kolom baru yang opsional. Run yang sedang berjalan dilanjutkan dengan party di level musuh dikurangi 1 *(usulan saya)*.
- `src/core` tanpa Phaser, angka di `balance.ts`, lemparan memakai RNG ber-seed.
- Bot simulasi harus ditulis ulang untuk peluang: memilih dari nilai harapan.

## Diserahkan ke pembangun

Bentuk data tersimpan, tata letak layar level up, lembar karakter, dan forecast, serta teks bahasa Inggris di dalam game.

## Perlu dicek pemilik

1. **Fase ini membesar:** hitungan combat ikut dikerjakan bersama class.
2. **Serangan balik** dimasukkan karena sudah Anda putuskan (keputusan 13), walau tidak saya sebut di usulan tiga lapis.
3. **Aturan sihir** berdasarkan bakar, racun, dan dua class.
4. **Serang dua kali** di selisih Spd 3, bukan 4 seperti Fire Emblem, karena angkanya kecil.
5. **Critical jarang muncul,** sekitar 0–5% di serangan biasa dan sekitar 15% di serangan berat, karena tidak ada senjata. Kalau ingin lebih terasa, naikkan angka dasarnya.
6. **Courier sulit dipukul** (peluang musuh kena bisa turun ke sekitar 60% di Lv 12). Saya biarkan sebagai ciri class itu.
7. **EXP dasar 80, maks tambahan 20,** bukan 70 dan 30 seperti usulan awal.
8. Tabel bonus per class.

## Sumber

[Critical rate](https://fireemblemwiki.org/wiki/Critical_rate), [True hit](https://fireemblemwiki.org/wiki/True_hit), [EXP](https://www.fireemblemwiki.org/wiki/Exp), dan [class mastery](https://fireemblemwiki.org/wiki/Class_mastery) di Fire Emblem Wiki; [D&D Basic Rules](https://www.dndbeyond.com/sources/basic-rules/step-by-step-characters).
