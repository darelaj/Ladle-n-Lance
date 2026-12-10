# Rancangan: peta besar, layar penuh, UI bergaya tactics

Tanggal: 2026-12-10. Status: disetujui pemilik dalam percakapan (ukuran peta ditentukan pemilik). Tambahan untuk rancangan v2.

## Maksud
Game terasa sempit dan UI-nya polos: layar tidak di tengah, tidak penuh, panel berupa kotak abu-abu.

## Tujuan
- Peta 12x12 (pertarungan pertama), 14x14 (berikutnya), 16x16 (boss), dengan gerak dan jumlah musuh disesuaikan.
- Game mengisi seluruh jendela; peta berada di tengah, bisa digeser (drag) dan diperbesar (scroll, bilangan bulat); tombol layar penuh.
- Panel dan menu empat layar dibuat dengan HTML/CSS di atas kanvas, bergaya jendela Final Fantasy Tactics.

## Anti-tujuan
Panel menutupi unit; klik pada panel ikut menggerakkan unit; teks game selain Inggris.

## Cara yang dipertimbangkan
| Cara | Untung rugi |
|---|---|
| Menggambar UI di Phaser | Satu sistem, tetapi tata letak responsif dan teks tajam harus ditulis sendiri |
| **HTML/CSS di atas kanvas (dipilih)** | Teks tajam, tata letak mengikuti layar; dua sistem tampilan |

## Arah visual
- Warna: malam `#12162a` (latar), biru jendela `#232c55`, kuningan `#d9a441` (bingkai dan sorotan), kertas `#f3e9d2` (teks), herba `#6fbf6a` (party), tomat `#e0604a` (musuh).
- Font: Pixelify Sans, diunduh atas izin pemilik (OFL) ke `assets/fonts/`. Angka dan kurung memakai font cadangan karena bentuknya mudah tertukar.
- Satu ciri: jendela berbingkai ganda kuningan. Sisanya tenang.

## Diserahkan ke pembangun
Susunan panel, ukuran, dan angka keseimbangan.
