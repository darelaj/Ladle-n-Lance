# Poles: ikon, animasi, dan UI baru

Dikerjakan **sesudah Fase 2 selesai**. Satu task per sesi, satu commit per task.

**Acuan tampilan (disetujui pemilik, 14 Desember):** mockup di `docs/concept/ui/` (`menu.html`, `class.html`, `skills.html`; jalankan `npm run dev`, buka `/docs/concept/ui/...`). Mockup menunjukkan tata letak dan isi, bukan kode untuk disalin. Ikon di dalamnya masih sementara.

## Keadaan sekarang

- Ikon skill: garis SVG 24x24 di `src/scenes/tree.ts` (`ICON`), dipilih menurut jenis efek, jadi banyak skill berbagi ikon.
- Ikon gear: 18 PNG 16x16 di `assets/gear/`, digambar `art/icons.py`.
- Animasi: jalan hanya untuk 9 karakter (2 arah); musuh dan dorongan melompat; serangan dan efek berupa tween lingkaran dan getar kamera di `src/scenes/CombatScene.ts`. Tidak ada idle, pukul, kena, atau tumbang.

## Aturan umum

- Satu gaya: piksel, garis luar gelap, palet `src/scenes/style.css`. Ikon harus terbaca pada 24px.
- Aset baru lewat lembar Gemini/Antigravity atau PixelLab (akun diurus pemilik); asal dicatat di `assets/README.md`.
- Tiap lembar diperlihatkan ke pemilik **sebelum** dipasang.
- Animasi mengikuti tombol Speed dan menghormati `prefers-reduced-motion`. Tidak mengubah aturan atau `src/core`.

## Task P1: Contoh gaya ikon

- [x] Buat 8 ikon contoh (Punch, Shove, Kick, Grab, Throw, Heal, Poison, Grit) dalam dua gaya.
- [x] Tampilkan di atas panel gim pada ukuran 24, 32, dan 48px. Pemilik memilih satu. **Berhenti sampai dipilih.** (Dipilih: **Style B — Framed Tactical Crest**).

## Task P2: Ikon skill, status, dan class

- [ ] Satu ikon per skill (semua class dan promosi), per status (burn, dazed, poison), per class, dan per peran musuh.
- [ ] Simpan `assets/icons/<id>.png`; yang belum ada tetap memakai ikon garis.
- [ ] Tes: tiap id skill di `src/data` punya berkas ikon.
- [ ] Ikon gear diganti dengan gaya yang sama.
- [ ] Sesuaikan simpul skill tree (`.skill .dot`) ke kotak/rounded-rect agar pas dengan bingkai medali Style B.

## Task P3: Menu utama sesuai mockup

- [x] `TitleScene`: papan dermaga dari aset Docks, tombol balok, pilihan hero di dermaga, Classic/Casual (perlu Task 8 Fase 2), `Delete save` kecil.

## Task P4: Layar Class sesuai mockup

- [x] Daftar class, karakter di tengah, `Compared with Civilian`, skill dan mastery, pohon promosi satu class.
- [x] Data dari `src/data` seperti di mockup.

## Task P5: Layar Skill Tree sesuai mockup

- [x] Node per tingkat, syarat berupa daftar centang, loadout, pratinjau efek di petak yang bergerak.

P3 sampai P5: cek di 1440x810 dan 1024x768, bisa dipakai dengan keyboard, screenshot ke pemilik.

## Task P6: Animasi dorong, tarik, lempar, dan jatuh

- [x] Unit meluncur antar petak (tidak melompat); benturan tembok, jatuh, dan tercebur punya gerak dan cipratan sendiri. Berlaku untuk musuh juga. Tanpa aset baru.

## Task P7: Animasi karakter

- [ ] Mulai dari party awal dan musuh Flooded Docks: idle (2-4 frame), pukul, kena, tumbang; 2 arah, dicerminkan untuk 2 lainnya.
- [ ] Jalan untuk yang belum punya.
- [ ] Sprite Brute goblin hijau (`docs/concept/brute-goblin-hijau.png`).
- [ ] Coba dulu pada satu karakter dan satu musuh; lanjut hanya bila pemilik setuju hasilnya.

## Task P8: Efek serangan

- [ ] Efek sprite per jenis (tebas, hantam, kail, api, racun, sembuh) mengganti lingkaran tween; angka damage dan `Effective`/`Flank`/`Guarded` tetap terbaca.

## Urutan

P1 → P2 → P6 → P3, P4, P5 → P7 → P8. P6 didahulukan karena paling terasa saat bermain dan tidak butuh aset.

## Di luar rencana ini

Sprite per class (27 bentuk × karakter) terlalu banyak untuk sekarang; bila diinginkan, rencanakan sendiri. HUD combat tetap di Task 12 rencana Fase 2.

## Tambahan dari riset Devil Survivor (disetujui pemilik, 16 Desember)

Sumber: `docs/research/devil-survivor-mekanik.md`. Dikerjakan bersama rencana poles, masing-masing satu sesi.

## Task P9: Nomor urut musuh

- [x] Saat Danger aktif, tiap musuh yang masih hidup menampilkan nomor urutan geraknya di fase musuh. Hanya tampilan; urutan diambil dari `core`, tidak mengubah aturan.

## Task P10: XP menang lewat Leader

- [x] Di pertarungan Leader, menumbangkan pemimpin saat musuh lain masih hidup tetap menang seketika, tetapi XP lebih kecil daripada membersihkan semua musuh. Angka di `src/data/balance.ts`, tes dulu, dan layar hasil menyebut selisihnya.

## Untuk Fase 3 (belum direncanakan)

- Skill Crack: skill musuh ditugaskan ke satu unit sebelum pertarungan dan didapat bila unit itu menumbangkan pemiliknya. Perlu desain sendiri (brainstorming) sebelum ditulis jadi task.
