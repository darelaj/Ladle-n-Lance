# Desain peta: tempat buatan tangan di dalam peta acak

13 Desember 2026 · **Disetujui pemilik 14 Desember.** Bagian dari Fase 2.7 di [overhaul](2026-12-13-riset-dan-rencana-overhaul.md). Belum ada kode yang diubah. Niat musuh akan dihapus (lihat [keputusan overhaul](2026-12-14-keputusan-overhaul.md)); target tempo di sini tetap berlaku.

## Maksud

Kata pemilik: peta harus menarik, enak dilihat, terlihat seperti tempat sungguhan, tidak kosong, dan unik.

Yang membuatnya belum begitu sekarang:

- Papan melayang di ruang hitam, tanpa lingkungan sekitar.
- Semua tembok di semua suasana digambar sebagai rumah bata beratap, termasuk di hutan.
- Makin besar peta, makin datar: petak tinggi sekitar 15% di peta 12 dan 10% di peta 16.
- Susunannya acak tanpa tempat yang bisa dikenali, dan hanya ada tong serta ember.

## Tujuan, bukan tujuan, anti-tujuan

| | Isi |
| --- | --- |
| Tujuan | Tiap peta punya satu tempat bernama yang dikenali pemain. |
| Tujuan | Tiap suasana terasa seperti lokasi: ada sekeliling, tembok, dan penanda khasnya. |
| Tujuan | Tetap bervariasi antar-run. |
| Bukan tujuan | Editor peta, suasana baru, benda dengan mekanik baru, kamera berputar. |
| Anti-tujuan | Hiasan yang disangka rintangan, atau rintangan yang disangka hiasan. |
| Anti-tujuan | Sambungan antara tempat buatan tangan dan sisanya terlihat janggal. |
| Anti-tujuan | Hiasan menutupi unit. |

## Pendekatan yang dipertimbangkan

| Cara | Isi | Untung | Rugi |
| --- | --- | --- | --- |
| A | Generator sekarang ditambah hiasan | Paling murah | Susunan tetap terasa acak |
| **B (dipilih pemilik)** | Inti buatan tangan, sisanya diacak | Punya identitas, tetap bervariasi | Banyak inti yang harus dirancang |
| C | Seluruh peta buatan tangan | Paling rapi | Cepat terasa berulang |

Pada 10 Desember pemilik [memilih generator](2026-12-10-random-maps-design.md) dibanding peta tangan, dan menolak potongan sambung karena sambungan tinggi dan air janggal di peta kecil. B tetap memakai generator. Peta sekarang jauh lebih besar (12–16, dulu 7–11), dan aturan sambungan di bawah menjawab kekhawatiran itu.

## Aturan

### 1. Inti

- Inti adalah potongan **8×8** buatan tangan: petak, tinggi, benda, dan satu penanda khas. Contoh: jembatan, pasar, sumur desa. Di peta 12, inti mengisi persis bagian tengah di antara kedua sisi muncul.
- Inti milik **suasana**, bukan milik pertarungan, karena suasana tiap area diundi acak. Tiap suasana punya **3 tempat biasa dan 1 arena boss**, cukup untuk satu jalur (3 pertarungan dan boss).
- Tiap pertarungan mengambil tempat dari suasananya, tanpa mengulang selama masih ada yang belum dipakai di area itu. Jenis encounter tidak menentukan tempat.
- Inti diletakkan di tengah, di antara sisi party dan sisi musuh. Ia boleh dicerminkan atas-bawah. Di peta 14 dan 16 posisinya digeser acak.
- **Tempo (target Fase 2.1):** zona muncul boleh menempati baris terluar inti, supaya jarak awal bisa 7–9 langkah. Tiap inti punya jalur dari tepi sisi party ke tepi sisi musuh paling panjang 10 langkah, dan punya beberapa petak tinggi.
- Nama tempat ditampilkan di panel giliran, misalnya *Fish Market — Flooded Docks*.

### 2. Sambungan

- Sambungan diatur di dalam inti, tanpa menambah petak di luarnya: **baris terluar inti** hanya boleh setinggi 0 atau 1, air, atau tembok. Tinggi 2–3 hanya di bagian dalam 6×6.
- Air inti boleh mencapai tepi. Gumpalan air generator tumbuh menempel pada air yang sudah ada, jadi tersambung sendiri.
- Benda tidak diletakkan di baris terluar.

### 3. Sisa peta

- Diisi generator sekarang, mengikuti suasana.
- Jumlah struktur tinggi bertambah sesuai ukuran. Petak tinggi (tinggi 1 ke atas, bukan tembok) rata-rata minimal 15% dari petak yang bisa dilewati. Rata-rata, bukan tiap peta, karena generator punya cadangan peta datar saat undiannya gagal.
- **Air pasang:** inti boleh menentukan petak mana yang kebanjiran (misalnya lantai dermaga rendah). Bila tidak, dipilih seperti sekarang. Petak kebanjiran tetap bisa dilewati.

### 4. Tampilan

| Unsur | Aturan |
| --- | --- |
| Sekeliling papan | Di luar petak, per suasana: laut di dermaga, kota di bawah atap, pepohonan di hutan. Harus terbaca sebagai tempat jatuh, bukan lantai. |
| Sisi depan dan belakang | Hiasan tinggi di luar papan hanya di sisi belakang (tepi x=0 dan y=0, bagian atas layar). Sisi depan rendah. Struktur di dalam papan adalah bagian permainan dan tetap ditangani gambar tembus yang sudah ada. |
| Kamera | Tetap membingkai papan. Sekeliling boleh terpotong layar. |
| Tembok | Sesuai suasana: pohon atau batu di hutan, rumah di gang, mesin di pabrik. |
| Penanda khas | Satu per inti (menara lampu, pohon tua). Ia menempati petak tembok, jadi memang menghalangi. |
| Hiasan di dalam petak | Hanya yang rata di lantai (retakan, lumut, papan). Apa pun yang tampak padat harus memang bisa berinteraksi. |
| Benda | Tampilan baru boleh, bila perilakunya sama dengan tong atau ember. |
| Suasana | Warna cahaya per suasana dan gerak kecil: air, asap, lampu. |

Lubang di dalam peta tetap harus terlihat mematikan.

### 5. Contoh: *Fish Bridge* (Flooded Docks)

```text
≈≈≈≈≈≈≈ laut di sekeliling papan, kapal dan tiang di sisi belakang ≈≈≈≈≈≈≈
   . . .   ┌──────── inti 8×8 ────────┐   . . .
   . . .   │ gudang▲   . .   menara ▲ │   . . .
   P P .   │ . . ≈ ≈ ═ ═ ≈ ≈ . .      │   . E E
   P P .   │ . . ≈ ≈ ═ ═ ≈ ≈ . .      │   . E E
   . . .   │ peti . .  . .  . . peti  │   . . .
           └──────────────────────────┘
```

Simbol pada gambar hanya ilustrasi; di data, jembatan adalah petak lantai di antara petak air. Jembatan dua petak menjadi jalur sempit: bisa ditahan, atau lawan didorong ke air. Air di sini tidak mematikan; hanya membasahi, seperti sekarang.

## Gambar yang dibutuhkan dari pemilik

Sama seperti balok medan: lembar dibuat di Gemini, lalu dipotong skrip. Prompt disiapkan agent. Per suasana:

| Lembar | Isi |
| --- | --- |
| Sekeliling | Latar dan benda sisi belakang |
| Tembok dan penanda | Tembok suasana dan 4 penanda |
| Hiasan lantai | Sekitar 8 variasi rata |

Dimulai dari **Flooded Docks** saja sebagai percobaan. Suasana yang belum punya inti memakai generator seperti sekarang, jadi bisa dirilis satu per satu.

## Angka awal

| Angka | Nilai | Diuji dengan | Lulus bila | Kalau gagal |
| --- | --- | --- | --- | --- |
| Ukuran inti | 8×8 | Pemilik memainkan suasana percobaan | Tempatnya dikenali dan sambungannya tidak janggal | Coba 6×6 atau 10×10 |
| Tempat per suasana | 3 + 1 boss | Tiga run yang mendapat suasana yang sama | Pengulangan tidak mengganggu | Tambah jadi 5 |
| Jarak awal dan kontak | 7–9 langkah | Bot, di peta berinti | Kontak pertama paling lambat giliran 2 | Geser zona muncul atau buka jalur di inti |
| Petak tinggi rata-rata | minimal 15% | Tes generator, 200 seed tiap ukuran | Rata-rata terpenuhi | Tambah struktur |

## Batasan untuk pembangun

- Inti disimpan sebagai data (`src/data`), memakai legenda `parseMap` dan baris tinggi yang sudah ada.
- Generator tetap murni di `src/core`. Seed yang sama menghasilkan peta yang sama.
- Setiap peta hasil tetap lolos `playable()` (tidak ada petak atau spawn terkurung) di 200 seed per inti per ukuran.
- Tiap inti dites: ukurannya benar, tepinya sesuai aturan sambungan, dan penandanya ada.
- `sim.test` tetap antara 5% dan 95%.
- Tidak ada perubahan format save. Peta dibuat ulang dari seed saat pertarungan dimulai.

## Diserahkan ke pembangun

Isi tiap inti, algoritma penempatan, cara menggambar sekeliling dan urutan gambarnya, dan teks bahasa Inggris.

## Waktu pengerjaan

Fase 2.7. Bagian tampilan (sekeliling, tembok per suasana) tidak bergantung pada aturan combat dan bisa dimajukan bila pemilik mau. Ukuran peta tetap 12/14/16.
