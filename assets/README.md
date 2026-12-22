# Aset game

Semua gambar (dan nanti suara) yang dipakai game disimpan di sini. Game memuatnya lewat `import` Vite.

| Path | Isi | Asal |
| --- | --- | --- |
| `source/docks/*.jpg` | Lembar sekeliling, tembok dan penanda, serta lantai Flooded Docks (prompt di `docs/ART.md`) | Gemini lewat Antigravity, atas permintaan pemilik; `floor.jpg` dan `props.jpg` (tong, ember, tembok) dibuat ulang 15 Desember; `landmarks.jpg` dari Gemini web |
| `source/bob/gemini-sheet.webp` | Lembar 8 arah Bob, acuan gaya untuk prompt (tidak dipakai game) | Gemini web, dibuat pemilik |
| `source/sally/gemini-sheet.webp` | Lembar Sally lama (tidak dipakai lagi) | Gemini web, dibuat pemilik |
| `source/<nama>/gemini-sheet*.webp` | Lembar 8 arah sumber sprite sekarang (`-v2` untuk sally dan bob) | Gemini web, dibuat pemilik |
| `sprites/<nama>/rotations/*.png` | 8 arah, kanvas 64x64 transparan, kaki di tepi bawah. 7 kru dan 4 musuh | Lembar di atas, dikembalikan ke pixel asli (pitch 5,26; tikus 10,5, ditengahkan pada badannya; 48 warna) |
| `sprites/sally/walk/*.png` | Jalan 6 frame (strip 480x80), serong tenggara dan timur laut | PixelLab, karakter `4e6a2681-4734-40b7-aeec-91707fa74f3e` (dari rotasi di atas), template `walking-6-frames` |
| `sprites/{bob,daisy,jack,rita,tom,mia}/walk/*.png` | Jalan 6 frame (strip 480x80), tenggara dan timur laut | PixelLab dari rotasi masing-masing: bob `ede3c382-e019-490b-a120-0200074efef8`, daisy `b6517aff-6960-4f01-b571-278251c77675`, jack `71340f98-ff4f-496c-9355-ad685e0734c2`, rita `5f97ec07-a8fc-4fdd-9f0f-3fe95798c8b2`, tom `e9658ebe-b566-4b82-895e-af99ddf1940f`, mia `937993a8-aad5-4a63-a7e1-420fa4fec871`. Template `walking-6-frames`, kecuali bob/daisy/jack tenggara dan jack/rita/mia timur laut (mode `v3`). Dirapikan: mia tenggara frame 4 = frame 3; coretan putih mia timur laut dihapus; bob tenggara memakai 3 frame bersih bolak-balik |
| `source/terrain/<suasana>*.webp` | Lembar 8 balok per suasana: dasar dan variasi | Gemini web, dibuat pemilik, di atas template |
| `tiles/<suasana>.webp`, `.json` | Atlas balok 256x336 (WebP q88, 2× ukuran papan, 16 frame per baris; semua variasi × tinggi 0-3) dan jumlah variasi tiap jenis | `python art/terrain.py <suasana>` dari lembar di atas |
| `scenery/docks/*.png` | Laut berulang, benda sekeliling, tembok dan 4 penanda Flooded Docks; `tiles/docks.webp` memakai lantai dari lembar yang sama | `python art/terrain.py docks` dari `source/docks/` |
| `props/barrel.png`, `props/bucket.png` | Benda lempar 32x32, dibuat dengan PixelLab (pixen) |
| `gear/<id>.png` | Semua 18 ikon gear Style B 24x24 | Gemini web (`gear_batch1/2.jpg`, `batch4.jpg`), dipotong `art/slice_icons.py` |
| `ingredients/<id>.png`, `ingredients/bowl-*.png` | Ikon 24x24 untuk 8 bahan dan 6 mangkuk 96x56 (kosong dan lima kategori) | Digambar dengan Pillow oleh `art/ingredient_icons.py`, tanpa sumber luar |
| `audio/sfx/*.ogg` | 25 rekaman untuk langkah, pukulan, dorongan, pantulan, tembakan, koin, giliran, dan klik. Efek lain masih dibuat kode | Kenney, CC0: [Impact Sounds](https://kenney.nl/assets/impact-sounds), [RPG Audio](https://opengameart.org/content/50-rpg-sound-effects), [Interface Sounds](https://opengameart.org/content/interface-sounds) |
| `audio/music/{calm,camp}.mp3` | Lagu judul dan peta (The Old Tower Inn), lagu camp (King's Feast) | RandomMind, CC0: [satu](https://opengameart.org/content/medieval-the-old-tower-inn), [dua](https://opengameart.org/content/medieval-kings-feast) |
| `audio/music/combat.ogg` | Lagu pertarungan (Heartfelt Battle, bagian berulang) | OpenGameArt, CC0: [halaman](https://opengameart.org/content/heartfelt-battle-loopable-fantasy-stringspianohorn) |
| `fx/<kind>.png` | 6 strip efek serangan piksel 4-frame `32x32` (`slash`, `impact`, `hook`, `fire`, `poison`, `heal`) | Digambar prosedural oleh `art/fx_sprites.py` (Python/Pillow) |
| `icons/<id>.png` | Ikon skill, status, class, dan peran 24x24 (Style B: Framed Tactical Crest) | Gemini web (lembar 4×2), dipotong `art/slice_icons.py` / `art/icon_samples.py` |
| `source/terrain/template.png` | Cetakan bentuk 8 balok untuk dilampirkan ke Gemini (lihat `docs/ART.md`) | Digambar skrip Pillow |
| `tiles/grass-stone.png` | Contoh balok rumput/batu 64x64 | PixelLab isometric tile `3826d1e1-c798-4217-99e8-6b05b3ba3a2b`, seed 7 |
| `sprites/adventurer-idle.png` | Sprite 32x32, belum dipakai game | Gemini (Antigravity) dengan skill pixel-art-studio |

## Hak pakai (diperiksa 2026-12-11, bukan nasihat hukum)

Kesimpulan: hasil Gemini dan PixelLab boleh dipakai di game dan di-commit ke repo publik.

- **PixelLab** ([Terms of Service](https://pixellab.ai/termsofservice), diperbarui 2026-10-30): hasil milik pembuat; boleh dipakai, diubah, dan disebarkan untuk tujuan apa pun termasuk komersial (1.3, 3.3). Dilarang memakai hasilnya untuk melatih model tanpa izin tertulis (1.2). Tidak ada syarat atribusi dan tidak dibedakan akun trial/berbayar. Terikat juga pada [Open RAIL-M](https://github.com/CompVis/stable-diffusion/blob/main/LICENSE) (4.1), yang tidak mengklaim hak atas hasil dan hanya melarang penggunaan merugikan.
- **Gemini** ([Terms](https://policies.google.com/terms), berlaku 2026-07-30; [Prohibited Use Policy](https://policies.google.com/terms/generative-ai/use-policy)): Google tidak mengklaim kepemilikan. Dilarang melanggar hak orang lain dan dilarang membuat orang mengira konten AI dibuat manusia. Soal pemakaian komersial dan repo publik tidak disebut.
- Karena itu: asal tiap berkas dicatat di tabel di atas (jangan akui sebagai gambar tangan), jangan tiru karakter berhak cipta, dan jangan commit berkas yang asalnya tidak diketahui.
- Gambar buatan AI belum tentu dilindungi hak cipta, jadi orang lain mungkin bisa memakainya ulang.
