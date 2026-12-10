# Aset game

Semua gambar (dan nanti suara) yang dipakai game disimpan di sini. Game memuatnya lewat `import` Vite.

| Path | Isi | Asal |
| --- | --- | --- |
| `source/bob/gemini-sheet.webp` | Lembar 8 arah Bob, acuan gaya sekarang (belum dipakai game) | Gemini web, dibuat pemilik |
| `source/sally/gemini-sheet.webp` | Lembar 8 arah pilihan pemilik | Gemini web, dibuat pemilik |
| `sprites/sally/rotations/*.png` | 8 arah, kanvas 64x64 transparan | Lembar di atas, dikembalikan ke pixel asli (pitch 5,5; 48 warna) |
| `sprites/sally/walk/*.png` | Jalan 6 frame (strip 384x64), serong tenggara dan timur laut | PixelLab, karakter `aecde384-7763-4eb0-a0fa-6bec7436f41a`, template `walking-6-frames`. Wajan yang hilang di frame 4 dan 5 arah timur laut disalin dari frame 1 |
| `tiles/grass-stone.png` | Contoh balok rumput/batu 64x64 | PixelLab isometric tile `3826d1e1-c798-4217-99e8-6b05b3ba3a2b`, seed 7 |
| `sprites/adventurer-idle.png` | Sprite 32x32, belum dipakai game | Gemini (Antigravity) dengan skill pixel-art-studio |

## Hak pakai (diperiksa 2026-12-11, bukan nasihat hukum)

Kesimpulan: hasil Gemini dan PixelLab boleh dipakai di game dan di-commit ke repo publik.

- **PixelLab** ([Terms of Service](https://pixellab.ai/termsofservice), diperbarui 2026-10-30): hasil milik pembuat; boleh dipakai, diubah, dan disebarkan untuk tujuan apa pun termasuk komersial (1.3, 3.3). Dilarang memakai hasilnya untuk melatih model tanpa izin tertulis (1.2). Tidak ada syarat atribusi dan tidak dibedakan akun trial/berbayar. Terikat juga pada [Open RAIL-M](https://github.com/CompVis/stable-diffusion/blob/main/LICENSE) (4.1), yang tidak mengklaim hak atas hasil dan hanya melarang penggunaan merugikan.
- **Gemini** ([Terms](https://policies.google.com/terms), berlaku 2026-07-30; [Prohibited Use Policy](https://policies.google.com/terms/generative-ai/use-policy)): Google tidak mengklaim kepemilikan. Dilarang melanggar hak orang lain dan dilarang membuat orang mengira konten AI dibuat manusia. Soal pemakaian komersial dan repo publik tidak disebut.
- Karena itu: asal tiap berkas dicatat di tabel di atas (jangan akui sebagai gambar tangan), jangan tiru karakter berhak cipta, dan jangan commit berkas yang asalnya tidak diketahui.
- Gambar buatan AI belum tentu dilindungi hak cipta, jadi orang lain mungkin bisa memakainya ulang.
