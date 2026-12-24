# Ringkasan rancangan: Ladle & Lance

Sumber lengkap: https://claude.ai/artifact/X2CFmmZhJvvPogwdjGWQeG (Rancangan Game). Berkas ini hanya ringkasan untuk agent yang tidak bisa membuka tautan. Bila ada beda, dokumen sumber yang benar.

**Perubahan 14 Desember 2026:** run menjadi 3 area, niat musuh tidak lagi ditampilkan, dan serangan memakai peluang kena. Lihat `docs/superpowers/specs/2026-12-14-keputusan-overhaul.md`.

**Perubahan 19 Desember 2026:** party bisa memasak di camp, dengan bahan dari pertarungan dan toko. Ceritanya menyusul. Menu (judul, kemah, peta, toko, event, dan naik level) kini bergaya buku resep: kertas di bawah `.paper`, diatur `book.css`. Gaya menu lama sudah dihapus dari `style.css`. Lihat `docs/superpowers/specs/2026-12-19-memasak-dan-lapar-sang-kala-design.md`.

**Perubahan 22 Desember 2026:** ada cerita singkat (halaman pembuka dan tiga akhir run: menang, dimakan, pulang), dan dunia makin terang dari area 1 ke 3. Lihat `docs/superpowers/specs/2026-12-22-cerita-dan-penutup-design.md`.

**Perubahan 25 Desember 2026:** musuh menyesuaikan tempatnya (`src/data/cast.ts`), dan ada empat monster bahan: crab (Harbor Fish), mushroom (Wild Greens), chili lizard (Rock Spice), boar (Game Meat). Kartu rute menampilkan bahan yang didapat. Lihat `docs/superpowers/specs/2026-12-24-monster-bahan-design.md`.

**Inti:** roguelite turn-based pixel di grid, dimainkan sendiri oleh pemilik. Tiap run mencoba class dan skill berbeda. Fokus gameplay, dengan cerita singkat. Latar fantasy yang aneh.

**Run:** 45-60 menit target akhir (3 area, sekitar 12 combat). Run punya 3 area, masing-masing ditutup boss; sesudah boss boleh pulang dari camp pertama area berikutnya. Mulai dengan 3 Civilian. Rekrut tanpa batas, party aktif maksimal 4, susunan bisa diganti di camp dan saat pindah area.

**Combat:** peta 7×7 sampai 11×11, boleh asimetris. Party bergerak dulu, lalu musuh. 1 gerak + 1 aksi per karakter. Niat musuh tidak ditampilkan. Medan bereaksi (api, air, listrik, lumpur). Peta bisa berubah (air pasang) dengan tanda 1 giliran sebelumnya. Benda (ember, tong) bisa diangkat dan dilempar.

**Peluang kena:** serangan, dorong, tarik, dan lempar bisa meleset; peluang dan angkanya tampil sebelum bertindak. Lemparannya rata-rata dua dadu, jadi peluang di atas 50% lebih sering kena daripada angka mentahnya. Serangan bisa critical (damage x2), dan unit dengan Spd unggul 3 atau lebih menyerang dua kali. Tidak ada serangan balik.

**Stat:** HP, Str, Mag, Dex, Spd, Lck, Def, Res. Str/Mag menambah damage fisik/sihir, Def/Res menguranginya (minimal 1). Karakter naik level dari EXP (100 per level) dan tiap stat tumbuh acak; peluangnya dari atribut, class, dan universal tree.

**Class:** Ditemukan (syarat di run) → Dikuasai (menang 5 combat, lintas run) → karakter itu boleh mulai run dengannya, dibayar dengan poin loadout awal (keputusan #46). Tiap class punya rank sendiri dari EXP class; ganti class di camp tidak menghilangkan skill, poin, atau rank. Mastery: Rank 3 membuka skill aktif khas class dan Rank 5 pasifnya, untuk dibawa ke class lain (3 slot). Evolusi (promosi) diraih lewat level karakter di camp.

**Universal tree:** milik tiap karakter. Atribut Tubuh, Tenaga, Kelincahan, Akal, Nyali, Bakat, plus 1 sifat. Upgrade kecil, ada batas tingkat. Poin akhir run: 1 per 3 combat menang.

**Gear:** 3 slot (alat, pakaian, jimat), bonus kalau cocok class, hilang setelah run.

**Cauldra:** kura-kura raksasa yang membawa camp di punggungnya; setiap camp ada di sana. Di layar judul, Renown dibelikan empat bangunan yang menetap antar run:

- Sick tent (20, 30 Renown): cedera sembuh sesudah 1 kemenangan di bangku, bukan 2; lalu 1 pengobatan gratis tiap area.
- Garden (15, 25): 1 Wild Greens di camp pertama tiap area; lalu ditambah 1 Rock Spice.
- Pantry (10, 15, 20, 25): 1 slot pantry tiap tingkat.
- Stove (15, 25): peluang memasak +5%, lalu +10%.

Run membawa tingkat bangunan saat berangkat; yang dibeli saat ada run berjalan baru berlaku di run berikutnya. Lihat `docs/superpowers/specs/2026-12-22-cauldra-design.md`.

**Class versi 1:** Civilian, Fisherman, Janitor, Butcher, Plumber.

**Setelah versi 1 (jangan dikerjakan dulu):** Ikatan, Pekerjaan sampingan, Musuh ber-class, Bekas luka, Julukan, class tambahan.

**Dihindari:** class atau upgrade overpower, party yang itu-itu saja, giliran yang terasa lama.
