# Rancangan: peta acak bertema

Tanggal: 2026-12-10. Status: disetujui pemilik dalam percakapan. Tambahan untuk rancangan v2.

## Maksud
Tiap run punya medan dan rasa yang berbeda. Sekarang hanya ada 3 peta tetap.

## Tujuan
- Tiap run memilih satu suasana; tiap pertarungan mendapat susunan baru (air, tebing, licin, kotor, sumur, benda, titik muncul).
- Peta dibuat oleh kode di browser pemain. PixelLab hanya dipakai saat pengembangan untuk membuat balok, disimpan di `assets/tiles/`.
- Empat suasana: Back Alley (sempit, banyak tong), Flooded Docks (banyak air, air pasang), Rooftops (tebing untuk mendorong jatuh), Market Kitchen (licin dan kotor).

## Bukan tujuan
Editor peta, suasana baru di luar empat itu, menyimpan run yang sedang berjalan.

## Anti-tujuan
- Peta dengan petak atau spawn yang terkurung.
- Suasana yang membuat class tertentu tidak bisa ditemukan.
- Suasana yang hanya beda warna, tanpa beda cara bermain.

## Batasan
Generator murni TypeScript di `src/core`, angka suasana di `src/data`. Seed yang sama menghasilkan peta yang sama (untuk tes dan simulasi).

## Cara yang dipertimbangkan
| Cara | Untung rugi |
|---|---|
| A. Kumpulan peta buatan tangan | Mutu terjamin, cepat berulang |
| **B. Generator bertema (dipilih pemilik)** | Variasi tak habis dan tiap run punya rasa; sesekali ada peta biasa saja |
| C. Potongan buatan tangan disambung | Sambungan tinggi dan air sering janggal di peta kecil |

## Keputusan saya (boleh dikoreksi)
- Tiap peta minimal punya 1 sumur, 2 petak air, dan 2 petak kotor, apa pun suasananya, supaya semua class tetap bisa ditemukan.
- Arena boss selalu punya panggung tinggi di sisi musuh; sekelilingnya diacak.
- Balok seni awal untuk Back Alley dan Flooded Docks; dua suasana lain sementara dibedakan lewat warna dan susunan.

## Diserahkan ke pembangun
Algoritma penempatan dan angka kepadatan tiap suasana.
