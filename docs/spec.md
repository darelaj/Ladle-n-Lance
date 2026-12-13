# Ringkasan rancangan: Ladle & Lance

Sumber lengkap: https://claude.ai/artifact/X2CFmmZhJvvPogwdjGWQeG (Rancangan Game). Berkas ini hanya ringkasan untuk agent yang tidak bisa membuka tautan. Bila ada beda, dokumen sumber yang benar.

**Perubahan 14 Desember 2026:** run menjadi 3 area, niat musuh tidak lagi ditampilkan, dan serangan memakai peluang kena. Lihat `docs/superpowers/specs/2026-12-14-keputusan-overhaul.md`.

**Inti:** roguelite turn-based pixel di grid, dimainkan sendiri oleh pemilik. Tiap run mencoba class dan skill berbeda. Fokus gameplay, bukan cerita. Latar fantasy yang aneh.

**Run:** 45-60 menit target akhir (3 area, sekitar 12 combat). Versi 1: 1 area + 1 boss, 15-20 menit. Mulai dengan 3 Civilian. Rekrut tanpa batas, party aktif maksimal 4, susunan bisa diganti di camp dan saat pindah area.

**Combat:** peta 7×7 sampai 11×11, boleh asimetris. Party bergerak dulu, lalu musuh. 1 gerak + 1 aksi per karakter. Niat musuh terlihat. Medan bereaksi (api, air, listrik, lumpur). Peta bisa berubah (air pasang) dengan tanda 1 giliran sebelumnya. Benda (ember, tong) bisa diangkat dan dilempar.

**Class:** Ditemukan (syarat di run) → Dikuasai (menang 5 combat, lintas run) → karakter itu boleh mulai run dengannya, dibayar dengan poin loadout awal (keputusan #46). Ganti class mereset class tree. Warisan: menguasai class membuka satu skill khususnya untuk class lain yang punya tag yang cocok, dengan atribut minimum (keputusan #27-29).

**Universal tree:** milik tiap karakter. Atribut Tubuh, Tenaga, Kelincahan, Akal, Nyali, Bakat, plus 1 sifat. Upgrade kecil, ada batas tingkat. Poin akhir run: 1 per 3 combat menang.

**Gear:** 3 slot (alat, pakaian, jimat), bonus kalau cocok class, hilang setelah run.

**Class versi 1:** Civilian, Fisherman, Janitor, Butcher, Plumber.

**Setelah versi 1 (jangan dikerjakan dulu):** Ikatan, Pekerjaan sampingan, Musuh ber-class, Bekas luka, Julukan, class tambahan, area 2-3.

**Dihindari:** class atau upgrade overpower, party yang itu-itu saja, giliran yang terasa lama.
