# Progress

Perbarui setelah tiap task. Catatan singkat untuk agent berikutnya, bukan laporan.

| Task | Judul | Selesai | Catatan |
| --- | --- | --- | --- |
| 1 | Perancah proyek | [x] | Phaser 4.2.1, Vite 8, Vitest 7 (reporter dot). CI di .github/workflows/ci.yml; deploy Pages otomatis (https://darelaj.github.io/Ladle-n-Lance/) (deploy.yml). Build memberi peringatan chunk >500kB dari Phaser, abaikan. |
| 2 | Grid dan peta asimetris | [x] | Legenda ascii: # void . lantai ~ air = licin , kotor W sumur P/E spawn. `parseMap(rows, limits)`: limits default 7-11, tes kecil memakai {min:1}. Peta dengan P dan E ditolak bila ada E tanpa jalur ke P. Semua petak non-void bisa dilewati. `reachable` tidak menyertakan petak awal. |
| 3 | Mesin giliran combat | [x] | `Combat` di src/core/combat.ts; angka di src/data/balance.ts. `combat.intents` = niat yang terlihat; target niat = petak party saat direncanakan, jika petak itu kosong saat dieksekusi musuh hanya maju (tidak memukul). Unit tumbang tetap di `combat.units` (hp 0) tapi tidak ada di `order()` dan tidak menempati petak; pakai `survivors('party')` untuk hitungan menang di Task 9. Aksi baru hanya 'attack' (adjacent). |
| 4 | Medan, dorong/tarik, benda, perubahan peta | [x] | `createCombat(grid, units, props?)`. Benda (`c.props`) menghalangi jalan dan dorongan; `isFree(p)` = petak sah tanpa unit/benda. Slick: +1 petak saat didorong dari petak slick. Ember mengubah petak jadi water, tong memberi `balance.barrelDamage`; benda habis setelah dilempar; target void/di luar peta tidak melakukan apa-apa. Air pasang: `c.tides`, `c.warnings` muncul saat sisa 1 giliran (scheduleTide dengan inTurns=1 langsung memberi tanda); unit di petak banjir diberi `wet`. Belum ada aksi UI untuk dorong/tarik/lempar; hubungkan di Task 5/6. |
| 5 | Tampilan kotak warna yang bisa dimainkan | [x] | MENUNGGU PENILAIAN PEMILIK sebelum Task 6. Aksi inti baru: `act(id, 'attack'/'push'/'pull'/'throw', target)`, `moveTargets`, `actTargets` (balance: pushDist/pullDist/pullRange/throwRange). Scene: src/scenes/CombatScene.ts memakai peta alley7 (2 party, 1 musuh, tong+ember, air pasang di giliran 3). Dicoba manual di browser: pilih, gerak, lempar, dorong, akhir giliran, KALAH, Main lagi. Menang tidak dicoba manual (ada tes inti). |
| 6 | Class, syarat membuka, class tree, warisan | [ ] | |
| 7 | Karakter, universal tree, gear | [ ] | |
| 8 | Struktur run, camp, rekrut, boss | [ ] | |
| 9 | Penguasaan class dan simpan progres | [ ] | |
| 10 | Putaran main dan penyeimbangan | [ ] | |

## Asumsi dan pertanyaan terbuka

- Task 2: tes dan implementasi ditulis bersamaan, langkah "FAIL dulu" dilewati.
