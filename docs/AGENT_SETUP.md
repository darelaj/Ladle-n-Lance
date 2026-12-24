# Setup agent

Skill dipasang dengan `npx -y skills add <repo> --skill <nama> --agent <agent> -y`. Ganti `claude-code` dengan `codex` atau `cursor` untuk agent lain.

## Yang dipasang

| Alat | Fungsi | Dipakai kapan |
| --- | --- | --- |
| `ponytail` (DietrichGebert/ponytail) | Agent menulis solusi terkecil yang lengkap, memakai kode yang ada sebelum membuat baru | Semua task koding |
| `karpathy-guidelines` (multica-ai/andrej-karpathy-skills) | Berpikir dulu, sederhana, ubah seperlunya, kerja berpatokan target yang bisa dites | Semua task koding |
| `phaserjs/skills` (22 skill) | Nama API Phaser 4 yang benar, dimuat hanya saat perlu. 12 skill untuk fitur yang tidak dipakai game ini dibuang: `actions-and-utilities`, `curves-and-paths`, `custom-rendering`, `data-manager`, `lighting`, `masks-and-stencils`, `physics-arcade`, `physics-matter`, `render-textures`, `tilemaps`, `v3-to-v4-migration`, `world3d`. Skill lain masih menyebutnya; pasang lagi bila fiturnya mulai dipakai | Task 5, 8 (tampilan) |
| `pixel-art-studio` (Gamezxz) | Agent menggambar sprite lewat Python/Pillow, melihat hasilnya, lalu memperbaiki | Setelah Task 10, untuk pixel art |
| RTK (rtk-ai/rtk) | Memadatkan keluaran perintah shell sebelum masuk konteks | Semua sesi |
| 7 skill dari `gamedev-skills/awesome-gamedev-agent-skills` (commit `2edd54a`, Apache-2.0): `game-ui-ux`, `game-feel`, `level-design`, `procedural-gen`, `game-ai`, `roguelike`, `rpg` | Panduan desain: HUD dan menu, rasa pukulan, peta, AI musuh, roguelite, stat dan class | Overhaul fase 1-4 |
| 4 agen dari `Donchitos/Claude-Code-Game-Studios` (commit `abc0de7`, MIT): `game-designer`, `systems-designer`, `ux-designer`, `level-designer` | Konsultan desain sebagai subagent | Hanya bila pemilik meminta |
| 8 skill dari `rbergman/dark-matter-marketplace` (commit `621a21a`): `game-design`, `game-vision`, `systems-design`, `game-balance`, `mechanic-ablation`, `simulation-first-design`, `game-verification`, `playtest-design` | Menilai mekanik, keseimbangan angka, simulasi, dan uji main. Diubah lokal: rujukan ke skill yang tidak dipasang dibuang, dan `routing-map.md` hanya memuat skill yang ada di sini. `game-ai` dan `game-feel` tetap versi gamedev-skills | Merancang, menyeimbangkan, atau mengkritik mekanik |

**REA (`morluto/rea`, paket npm `rea-agents@7.1.0`, MIT), khusus project ini.** MCP server untuk membongkar aplikasi, game, dan website. Terdaftar sebagai `rea` di `.mcp.json`; kodenya di `.tools/rea` (tidak masuk git). Pasang ulang di komputer lain: `npm install rea-agents@7.1.0 --prefix .tools/rea --ignore-scripts --omit=optional`. `.mcp.json` belum masuk git, jadi entrinya perlu ditulis lagi: `"rea": {"type": "stdio", "command": "node", "args": ["<folder project>/.tools/rea/node_modules/rea-agents/scripts/rea.mjs", "mcp"], "env": {"NO_UPDATE_NOTIFIER": "1"}}`. `rea setup` sengaja tidak dijalankan karena mendaftarkannya untuk semua project; skill bawaannya juga tidak dipasang. Tool-nya bisa menjalankan dan menyadap program di komputer ini, jadi pakai hanya atas permintaan pemilik. Hasil bongkaran dipakai untuk memahami mekanik, bukan menyalin kode atau aset orang lain.

Ponytail dan Karpathy saling tumpang tindih. Kalau konteks terasa boros, pertahankan satu saja (saran: ponytail) dan hapus yang lain dari folder skill.

Keempat agen itu diubah: klausul yang membolehkan menulis berkas tanpa izin, `memory: project`, dan rujukan skill `balance-check` dibuang. Template Studios sisanya (`CLAUDE.md`, `settings.json`, hook, 75 skill) sengaja tidak dipasang, karena menimpa pengaturan project dan menambah izin menjalankan skrip otomatis. Lisensi ada di `docs/third-party/`.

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
