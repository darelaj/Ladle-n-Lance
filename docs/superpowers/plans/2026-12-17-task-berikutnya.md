# Task berikutnya (disusun 17 Desember)

Satu sesi per task, satu commit per task, sesi baru di Haiku dengan gaya Concise. Detail P1–P8 ada di `2026-12-14-poles-ui-ikon-animasi.md`; berkas ini hanya urutan dan task yang belum pernah ditulis.

## Tahap A: tutup Fase 2

- [ ] **A1. Sprite Brute (12b).** Menunggu pemilik menyetujui sampel 4. Selesai: terpasang, terlihat di pertarungan, Task 12 dicentang.
- [x] **A2. Bug dan cek layar.** Selidiki tombol Pull yang menampilkan "already moved". Lihat di layar: Effective, Flank, Guarded, panah dorong, ikon Shover dan Bodyguard, penanda bala bantuan. Selesai: screenshot tiap label, bug punya tes.
  Catatan: semua label tampil. Bug Pull murni layout: saat hover, `.why-line` melebarkan action bar, tombol lompat, klik meleset, lalu klik musuh jadi `move`. Diperbaiki di `style.css` (baris itu keluar dari alur layout). Tanpa tes Vitest (tidak ada layout engine); dicek di browser: posisi tombol tetap saat hover, Pull berhasil di jarak 2, 3, 4.
- [x] **A3. Sisa kecil Fase 2.** Peta rute menampilkan tujuan pertarungan; ikon di atas Leader; perbaiki tes harta di `run.test.ts` yang gagal acak (Merchant's Ledger). Selesai: tes dan build lolos.

## Tahap B: playtest

- [ ] **B1. Pemilik main 2 run** (satu Classic, satu Casual) dan mencatat yang terasa salah atau membosankan. Bukan task agen.
- [ ] **B2. Perbaikan dari playtest.** Catatan B1 dipecah jadi task; bug dulu, angka sesudahnya. Ditulis setelah B1.

- [ ] **B3. Tujuan opsional pertarungan** (dari riset SRW dan G Generation). Satu tujuan sampingan dengan hadiah kecil, misalnya "menang dalam 5 giliran" atau "tanpa yang gugur"; tampil di panel tujuan dan layar hasil. Angka di `balance.ts`, tes dulu. Tidak mengubah syarat menang.

## Tahap C: poles visual

- [ ] **C1. P1 contoh ikon.** Dua gaya, 8 ikon. Berhenti sampai pemilik memilih.
- [ ] **C2. P2 semua ikon** dengan gaya terpilih, termasuk gear dan peran musuh.
- [ ] **C3. Sprite warga Rescue**, mengganti oval krem. Gaya sama dengan karakter.
- [ ] **C4. P8 efek serangan.**
- [ ] **C5. P7 animasi karakter.** Paling mahal kreditnya: uji satu karakter dan satu musuh dulu, hitung biaya per karakter, pemilik memutuskan lanjut atau tidak.

## Tahap D: Fase 3

- [ ] **D1. Desain Fase 3** (brainstorming dengan pemilik, hasilnya spec): (a) serangan berpasangan, kawan di sebelah ikut memukul 0,5x damage maksimal sekali per giliran; (b) Skill Crack digabung dengan burst per karakter yang terisi ulang tiap pertarungan. Acuan: `docs/research/`.
- [ ] **D2. Rencana dan implementasi**, ditulis setelah D1 disetujui.
- Ditunda: aksi tambahan dari kill atau kelemahan, meter tension. Dinilai lagi setelah playtest.

## Urutan dan ketergantungan

- Mulai dari A2, lalu A3. A1 bisa kapan saja setelah sampel disetujui.
- B1 sebelum C dan D: hasil playtest bisa mengubah prioritas.
- C1 → C2. C4 dan C5 sesudah C2. D tidak bergantung pada C.
- A2, A3, C4, dan C5 sama-sama menyentuh `CombatScene.ts`: jangan dijalankan bersamaan.
