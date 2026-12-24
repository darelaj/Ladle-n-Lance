# Ladle & Lance

Game web turn-based roguelite berbasis grid (TypeScript, Vite, Phaser 4, Vitest). Dikerjakan bergantian oleh beberapa agent. Bahasa dokumen: Indonesia. Nama kode dan komentar: Inggris. **Teks di dalam game (UI, nama skill/gear/sifat): Inggris.**

## Mulai di sini (urutan baca)

1. `docs/PROGRESS.md`: berkasnya besar, jadi cari judul `##` dulu, lalu baca bagian yang sedang dikerjakan saja. Isinya status task dan catatan dari agent sebelumnya.
2. Rencana yang disebut di judul bagian itu (di `docs/superpowers/plans/`): baca batasan umum di awal dan **hanya task yang sedang dikerjakan**. `docs/plan.md` adalah rencana versi 1 yang sudah selesai.
3. `docs/repo_map.md`: peta folder. Pakai ini, jangan menjelajah seluruh repo.
4. Spesifikasi yang disebut di rencana (di `docs/superpowers/specs/`): hanya bila aturan game di task kurang jelas. `docs/spec.md` berisi dasar versi 1; bila berbeda, spesifikasi yang lebih baru yang berlaku.

## Perintah

- `npm run dev`: jalankan game. `npm run build`: build. `npm test`: semua tes.
- Satu berkas tes: `npx vitest run src/core/grid.test.ts`.

## Aturan kode

- `src/core` murni TypeScript, **tidak boleh mengimpor Phaser**. `src/scenes` hanya menggambar dan menerima input.
- Isi game (class, gear, musuh, peta, angka) ada di `src/data` sebagai data. Semua angka keseimbangan di `src/data/balance.ts`.
- Tes dulu: tulis tes yang gagal, jalankan, implementasikan, jalankan lagi.
- Kalau skill bertentangan dengan berkas ini, berkas ini yang berlaku.
- Ubah seperlunya saja. Tiap baris yang berubah harus terkait langsung dengan task.
- Pilih solusi terkecil yang lengkap. Pakai kode yang sudah ada dan fitur bawaan sebelum menulis yang baru. Jangan tambah abstraksi atau dependency yang tidak diminta.
- Bingung antara dua tafsiran? Tulis asumsinya di `docs/PROGRESS.md` dan lanjut dengan yang paling sederhana.
- Phaser 4: pakai skill Phaser (`.claude/skills` atau `.agents/skills`) untuk nama API. Jangan memakai kebiasaan Phaser 3 dari ingatan. Skill ditulis untuk 4.3: cek versi terpasang dengan `npm ls phaser`, dan jangan pakai fitur yang ditandai lebih baru dari itu (misalnya World3D dan Sky).

## Hemat token (wajib)

- Satu sesi, satu task. Pindah task = sesi baru atau `/clear`.
- Jangan membaca `node_modules`, `dist`, `package-lock.json`, atau seluruh berkas besar. Pakai pencarian dan baca per rentang baris.
- Jalankan tes sesempit mungkin. Batasi keluaran yang panjang: `... 2>&1 | tail -n 40`.
- Jawaban singkat: apa yang berubah dan hasil tesnya. Tanpa rangkuman langkah.
- Kerjakan penjelajahan besar dan keluaran panjang lewat subagent/ringkasan bila agent mendukung, supaya konteks utama tetap kecil.
- Perbarui `docs/repo_map.md` hanya saat ada berkas atau folder baru.

## Selesai satu task

1. Semua tes task lolos dan `npm run build` sukses.
2. Centang task di `docs/PROGRESS.md`, tulis 1-2 baris catatan untuk agent berikutnya.
3. Satu commit per task, pesan `feat: ...`, `fix: ...`, `docs: ...`, atau `chore: ...`.

## Jangan

- Jangan mengerjakan task di luar rencana, atau fitur "setelah versi 1" (Ikatan, Pekerjaan sampingan, Musuh ber-class, Bekas luka, Julukan).
- Jangan memasang alat atau skill baru tanpa izin pemilik proyek.
- Jangan menjalankan skrip dari internet tanpa membacanya dulu.
