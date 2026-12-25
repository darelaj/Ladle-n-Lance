# Ikatan di api unggun (rancangan)

Tanggal: 26 Desember 2026. Pemilik meminta fitur Ikatan dan memilih arah B lewat chat. Rincian di bawah menunggu persetujuannya. Rancangan ini mencabut larangan "Ikatan" di `AGENTS.md` dan `docs/spec.md`; fitur lain di daftar itu tetap ditunda.

## Tujuan

Pemain peduli pada pasangan kru, bukan hanya tiap orang: siapa berdiri di sebelah siapa, dan siapa duduk bersama di camp. Kehilangan kru di Classic jadi lebih terasa.

## Bukan tujuan

- Serangan bersama, menahan pukulan untuk teman, atau hal lain yang memperlambat giliran.
- Romansa, pernikahan, anak, hadiah, atau suka dan tidak suka.
- Percakapan khusus per nama. Nama kru acak.
- Gambar baru. Potret kru yang ada sudah cukup.

Yang akan membuatnya gagal: pemain merasa wajib menempelkan semua orang tiap giliran, atau camp jadi panjang.

## Pendekatan yang dipertimbangkan

| Pendekatan | Untung rugi | Hasil |
|---|---|---|
| A. Bonus saja | Paling kecil, tetapi terasa seperti angka | Ditolak |
| B. Api unggun: bonus, percakapan di camp, kemampuan pasangan | Ada cerita dan pilihan tanpa memperlambat pertarungan; perlu menulis percakapan | **Dipilih pemilik** |
| C. Serangan bersama | Seru, tetapi keseimbangan diatur ulang dan giliran lebih lama | Ditolak |

## Aturan

### Poin dan peringkat

- Ikatan dicatat per pasangan. Peringkatnya: belum ada, C, B, A.
- **Bertarung:** tiap giliran party yang diakhiri dengan dua kru berdiri dan bersebelahan memberi pasangan itu 1 poin, paling banyak 3 per pertarungan. Dihitung saat pertarungan selesai, menang atau kalah.
- **Duduk bersama:** satu pasangan per camp, siapa saja yang masih hidup termasuk cadangan. Memberi 3 poin.
- Ambang: C 8, B 24, A 50 poin. Poin berhenti di ambang berikutnya sampai pasangan itu bicara.
- Pasangan yang mencapai ambang berstatus "ready to talk". Memilih mereka memakai jatah duduk camp itu, memutar percakapan, lalu menaikkan peringkat.
- Tiap orang hanya boleh punya satu ikatan A. Pasangan lain tetap bisa sampai B.
- Perkiraan: pasangan yang sengaja dirawat mencapai A dalam sekitar dua run. Angkanya diperiksa lewat simulasi.

### Bonus

Berlaku saat dua kru berikatan bersebelahan, untuk keduanya:

| Peringkat | Kena | Menghindar | Tambahan |
|---|---|---|---|
| C | +5 | +5 | |
| B | +10 | +10 | |
| A | +10 | +10 | Satu kemampuan pasangan |

- Bila bersebelahan dengan dua teman, hanya ikatan tertinggi yang berlaku.
- Bonusnya bukan damage, karena beberapa skill sudah memberi damage saat di sebelah teman.
- Teman yang Downed tidak memberi bonus.

### Kemampuan pasangan (peringkat A)

Pemain memilih satu dari tiga saat pasangan mencapai A. Pilihan itu tetap.

| Nama di game | Efek |
|---|---|
| Trade Places | Sekali per pertarungan, salah satu bertukar petak dengan pasangannya yang bersebelahan tanpa memakai aksi. |
| On Your Feet | Menolong pasangan yang Downed tidak memakai aksi, dan ia bangun dengan 60% HP (biasanya 30%). |
| After You | Sekali per pertarungan, saat salah satu mengalahkan musuh, pasangannya yang bersebelahan boleh bergerak lagi. |

### Bertahan dan hilang

- Ikatan permanen dan tersimpan bersama kru, juga bila run kalah atau ditinggalkan.
- Classic: kru yang hilang selamanya membawa pergi ikatannya. Pasangannya boleh membangun ikatan A baru.
- Selama run, kru yang gugur tidak bisa duduk atau memberi bonus. Bila dihidupkan lagi, ikatannya kembali.
- Simpanan lama tanpa data ikatan tetap terbuka, dan semua pasangan mulai dari nol.

## Percakapan

- Tiap percakapan berisi tiga kalimat: orang pertama membuka, orang kedua membalas, lalu satu kalimat penutup.
- Kalimat dipilih menurut **sifat** dan peringkat. Ada 7 sifat, 3 peringkat, dan 2 peran (membuka dan membalas): 42 kalimat pendek, ditambah 3 penutup.
- Pembuka adalah kru yang lebih dulu ada di daftar kru, jadi hasilnya selalu sama untuk pasangan yang sama.
- Balasan harus masuk akal setelah pembuka mana pun, jadi balasan bercerita tentang diri si pembicara, bukan menjawab isi pembuka.
- Bahasa Inggris, hangat dan agak lucu, sesuai dunia dapur dan Nyxthar.

## Tampilan

**Camp.** Tab baru **Bonds** di buku. Papan "Gather by the Fire" di layar camp bisa diklik untuk membukanya, dan bertuliskan "Two of the crew want to talk" bila ada yang siap.

```
 Bonds                 one pair per camp |  Sally + Gideon         Rank C
 [Sally ][Gideon] C  ■■■■■ ready to talk |  (potret)   (potret)
 [Sally ][Nell  ] -  ■■□□□               |  Side by side: Hit +5, Avoid +5
 [Gideon][Nell  ] -  □□□□□               |  Next, Rank B: Hit +10, Avoid +10
                                         |            [ Sit together ]
```

- Halaman kiri: semua pasangan, yang siap bicara paling atas, lalu poin tertinggi.
- Halaman kanan: pasangan terpilih, bonus sekarang dan berikutnya, dan satu stempel **Sit together**. Setelah dipakai, tertulis "The fire has burned low. Sit together at the next camp."
- Percakapan memakai halaman cerita yang sudah ada, dengan dua potret. Peringkat A menampilkan tiga kartu kemampuan.

**Pertarungan.** Perkiraan serangan menulis "Bond +10" bila berlaku. Panel unit menulis "Beside Gideon: Hit +10, Avoid +10". Trade Places muncul sebagai tombol aksi hanya bila bisa dipakai.

## Keseimbangan

- Semua angka di `src/data/balance.ts`.
- Bot simulasi duduk dengan pasangan berpoin tertinggi. Peluang menangnya harus tetap 50–65% tanpa ikatan, dan tidak lebih dari 70% dengan satu pasangan A.
- Musuh tidak mendapat ikatan.

## Untuk pelaksana

- Aturan ikatan di berkas baru `src/core/bonds.ts`; kalimat di `src/data/bonds.ts`.
- Data permanen di `Meta` (seperti `cookbook`), kolomnya opsional. Jatah duduk per camp masuk `RunSnapshot`.
- Bonus masuk lewat peluang yang sama untuk perkiraan dan lemparan sebenarnya, jadi angka di layar selalu benar.
- `end_turn_beside_ally` tidak menyebut pasangannya, jadi pasangan perlu dicatat sendiri di `Combat.endPartyTurn`.
- Urutan kerja yang disarankan: (1) aturan, poin, dan simpanan; (2) bonus dan kemampuan di pertarungan; (3) tab Bonds dan percakapan; (4) tampilan pertarungan dan simulasi.
- Hapus "Ikatan" dari daftar larangan di `AGENTS.md` dan `docs/spec.md` pada tugas pertama.

## Keputusan saya yang boleh diubah pemilik

Ambang poin, besar bonus, tiga kemampuan, satu ikatan A per orang, satu pasangan per camp, percakapan menurut sifat, dan letaknya sebagai tab Bonds.
