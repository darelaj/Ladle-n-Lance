# Setup agent

Skill dipasang dengan `npx -y skills add <repo> --skill <nama> --agent <agent> -y`. Ganti `claude-code` dengan `codex` atau `cursor` untuk agent lain.

## Yang dipasang

| Alat | Fungsi | Dipakai kapan |
| --- | --- | --- |
| `ponytail` (DietrichGebert/ponytail) | Agent menulis solusi terkecil yang lengkap, memakai kode yang ada sebelum membuat baru | Semua task koding |
| `karpathy-guidelines` (multica-ai/andrej-karpathy-skills) | Berpikir dulu, sederhana, ubah seperlunya, kerja berpatokan target yang bisa dites | Semua task koding |
| `phaserjs/skills` | Nama API Phaser 4 yang benar, dimuat hanya saat perlu | Task 5, 8 (tampilan) |
| `pixel-art-studio` (Gamezxz) | Agent menggambar sprite lewat Python/Pillow, melihat hasilnya, lalu memperbaiki | Setelah Task 10, untuk pixel art |
| RTK (rtk-ai/rtk) | Memadatkan keluaran perintah shell sebelum masuk konteks | Semua sesi |

Ponytail dan Karpathy saling tumpang tindih. Kalau konteks terasa boros, pertahankan satu saja (saran: ponytail) dan hapus yang lain dari folder skill.

## Cara hemat token

1. **Satu sesi, satu task.** Pindah task = sesi baru atau `/clear`. Konteks lama dikirim ulang di tiap permintaan.
2. **`AGENTS.md` di bawah 200 baris.** Isinya dimuat di tiap sesi. Instruksi khusus pekerjaan taruh di skill, yang dimuat hanya saat perlu.
3. **RTK untuk keluaran shell.** Hook-nya hanya menjangkau perintah shell. Alat baca berkas dan pencarian bawaan agent tidak lewat hook, jadi untuk itu tetap batasi dengan rentang baris.
4. **Tes sempit.** `npx vitest run <berkas>`, bukan seluruh suite, kecuali saat menutup task.
5. **Model hemat.** Pakai model menengah untuk sebagian besar task. Model terbesar hanya untuk keputusan desain atau penyeimbangan yang rumit.
6. **Pantau.** Di Claude Code: `/context` untuk melihat apa yang memenuhi jendela, `/usage` untuk pemakaian.
7. **Jangan pasang skill berlebihan.** Metadata tiap skill ikut dimuat di tiap sesi.
8. **Task yang sudah jelas langsung dikerjakan**, jangan diawali sesi brainstorming lagi. Rancangan sudah disetujui.

## Catatan keamanan

- Skill adalah instruksi untuk agent, dan semua di atas adalah proyek pihak ketiga. Baca `SKILL.md`-nya sekali setelah terpasang, dan jangan memperbarui tanpa melihat perubahan.
- Ponytail: sumber asli hanya repo GitHub dan paket npm `@dietrichgebert/ponytail`. Jangan memasang salinan dari tempat lain.
- RTK: ada proyek lain bernama `rtk` (Rust Type Kit). Setelah pasang, `rtk gain` harus menampilkan statistik. Skrip tidak menjalankan `curl | sh`.
- `rtk init -g` mengubah pengaturan global agent, bukan hanya proyek ini. Skrip meminta konfirmasi dulu.

## Serah terima antar agent

Aturannya ada di `AGENTS.md` dan `docs/PROGRESS.md`. Agent yang membaca `CLAUDE.md` mendapat isi yang sama lewat `@AGENTS.md`. Agent yang tidak membaca `AGENTS.md` otomatis: minta ia membacanya sebagai langkah pertama.
