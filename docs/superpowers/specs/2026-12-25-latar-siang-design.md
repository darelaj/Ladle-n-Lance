# Latar siang di area 3 (rancangan tahap 3C-2)

**Tujuan:** ceritanya, tiap bahan yang dimenangkan mengembalikan siang. Area 1 malam, area 2 senja, area 3 sekarang benar-benar siang.

**Pilihan yang ditimbang**

| Cara | Untung-rugi | Keputusan |
|---|---|---|
| Ubah tiap gambar malam jadi siang | Tiap tempat tetap punya ciri sendiri; 7 gambar dan laut | **Dipilih pemilik** |
| Satu langit bersama | Paling cepat, tetapi semua tempat jadi mirip | Tidak |
| Sebagian tempat saja | Area 3 kadang siang, kadang malam | Tidak |

**Cara membuatnya:** bukan gambar AI baru. `python art/build_day.py` (Pillow dan Node, tanpa paket lain) membagi habis cahaya setempat dari gambar malam, mengangkat terangnya, lalu mengganti gelap di sekelilingnya dengan langit bergaris datar. Bentuk dan letak semua benda sama persis dengan versi malam. Penyesuaian tiap tempat ada di `PLACES` di `art/day.mjs`.

**Di game:** `Sky.day` di `src/data/sky.ts` bernilai benar hanya untuk area 3. `loadScenery` memuat `backdrop-day.webp`, dan `drawBiomeScenery` meneruskan langitnya sampai ke luar tepi gambar. Dermaga memakai `sea_day.png`. Papan, karakter, dan penanda petak tidak berubah.

**Tidak termasuk:** benda dan lentera di sekitar dermaga tetap bernuansa malam, begitu juga petak papan. Lentera di latar tetap menyala.
