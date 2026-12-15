# Seni: sprite karakter dan musuh

Gaya acuan (dipilih pemilik, 2026-12-11): lembar Bob (`assets/source/bob/gemini-sheet.webp`), pixel besar. Karakter sekitar 28 pixel asli (pitch lembar Bob 10,5), ditampilkan 2× supaya tingginya sekitar 56 pixel di petak 64×32. Semua karakter dan musuh sudah punya sprite (lihat `assets/README.md`); hasil Gemini ternyata pixelnya lebih halus (sekitar 60 pixel tinggi, ditampilkan 1×); tikus (sekitar 18 pixel) juga ditampilkan 1×.

## Cara membuat satu lembar

1. Di Gemini web, **lampirkan lembar Bob** sebagai acuan gaya.
2. Tempel **prompt dasar**, lalu ganti `[CHARACTER]`, `[SIZE]`, dan `[HELD]` dengan blok karakter di bawah. Satu karakter per percakapan.
3. Periksa hasilnya (daftar di bawah). Kalau meleset, minta perbaikan di percakapan yang sama.
4. Unduh ukuran penuh dan simpan sebagai `assets/source/<nama>/gemini-sheet.webp` (atau `.png`). Nama folder huruf kecil: `sally`, `daisy`, `jack`, `rita`, `tom`, `mia`, `rat`, `thug`, `brute`, `boss` (`bob` sudah ada). Untuk Sally, simpan sebagai `gemini-sheet-v2.webp`.

## Prompt dasar

```text
Using the attached sprite sheet as the exact style reference, make a new sprite sheet of a different, original character in the identical style: low-resolution chunky pixel art where every art pixel is a large clean square, thick near-black outline, flat colours with a single darker shade, tiny dark dot eyes, small pink cheek pixels, simple shapes with no fine detail.

CHARACTER: [CHARACTER]

Layout, same as the reference: one wide 16:9 image, pure white (#FFFFFF) background, 4 columns x 2 rows, the same character eight times.
Row 1: front, front turned right, side facing right, back turned right.
Row 2: back, back turned LEFT (ear and cheek visible on the left side of the head), side facing left, front turned left.

Rules:
- [SIZE]
- Identical design, colours and size in all eight views, standing still, same baseline in each row, wide gaps between figures.
- [HELD]
- One consistent pixel grid. No anti-aliasing, no gradients, no ground shadow, no text, no grid lines.
```

`[HELD]` untuk yang membawa benda: `The held item stays in the same hand and is visible in every view.` Untuk yang tidak (rat, brute): `Holds nothing in every view.`

## Blok karakter

`[SIZE]` untuk manusia biasa (kru dan thug): `Same height as the character in the reference, about 28 art pixels tall, drawn with the same pixel size.`

### Kru (warna hangat dan cerah)

**sally** (afraid of water, cerdik)

```text
Sally, a clever young cook. Auburn hair in one thick side braid, blue dot eyes, red neckerchief, cream shirt with rolled sleeves, teal apron, brown skirt, brown boots. Holds a black iron frying pan in her right hand.
```

**bob** (glutton, kuat)

```text
Bob, a big round-bellied cook who loves to eat. Short black hair, thick moustache, rosy cheeks, white shirt with rolled sleeves, mustard-yellow apron with food stains, brown trousers, sturdy boots. Holds a giant wooden ladle in his right hand.
```

**daisy** (careless, lincah)

```text
Daisy, a small quick delivery girl who never looks where she goes. Messy short blonde hair with one daisy flower clip, freckles, big grin, sky-blue short-sleeved shirt, cream shorts, mismatched socks, scuffed sneakers, a satchel half open. Holds a string mop in her right hand.
```

**jack** (lazy, kuat)

```text
Jack, a tall lazy dock worker with a slouched posture. Shaggy dark-brown hair covering one eye, stubble, half-closed sleepy eyes, olive-green overalls with one strap undone over an off-white shirt, work boots. Holds a large pipe wrench resting low in his right hand.
```

**rita** (brave)

```text
Rita, a fearless butcher woman standing tall and proud. Black hair in a high ponytail with a red headband, confident smile, rolled-up crimson shirt, striped white-and-red apron, dark trousers, tall boots. Holds a heavy cleaver in her right hand.
```

**tom** (easily bored, berbakat)

```text
Tom, a lanky teenage boy who gets bored easily. Spiky orange-brown hair, bored half smile, loose purple hooded vest over a yellow shirt, rolled trousers, sandals. Holds a thin bamboo fishing rod in his right hand.
```

**mia** (meticulous)

```text
Mia, a meticulous plumber woman, very neat and tidy. Dark hair in a tight round bun, round glasses, spotless teal work shirt buttoned to the collar, navy trousers with a tool belt, polished boots, white gloves. Holds a short metal pipe in her right hand.
```

### Musuh (warna gelap dengan aksen merah, supaya beda dari kru)

**rat**

`[SIZE]`:

```text
Small: about half the height of the character in the reference (about 14 art pixels), drawn with the same pixel size.
```

```text
A scruffy giant sewer rat on four legs. Dirty grey-brown fur, pink tail and ears, small glowing red eyes, one torn ear, a piece of red string around its neck.
```

**thug** (pakai `[SIZE]` manusia biasa)

```text
A street thug. Shaved head, scar across the nose, scowl, dark charcoal sleeveless jacket, blood-red neck scarf, patched black trousers, heavy boots. Holds a wooden club with a nail in his right hand.
```

**brute**

`[SIZE]`:

```text
Slightly taller than the character in the reference (about 31 art pixels) and much wider in the shoulders, drawn with the same pixel size.
```

```text
A huge enforcer with tiny head and enormous arms. Bald, thick jaw, dark leather harness over a bare chest, dark red wraps on the forearms, black trousers, iron-capped boots. Clenched fists.
```

**boss**

`[SIZE]`:

```text
Taller than the character in the reference (about 31 art pixels) and clearly wider, drawn with the same pixel size.
```

```text
The boss of the market gang. A broad older man with a slicked-back grey mane, long black coat with a deep red lining and gold buttons, thick gold chain, gold tooth, cigar. Holds a massive spiked meat tenderizer hammer in his right hand.
```

## Periksa sebelum disimpan

- Delapan pose, latar putih polos, besar pixelnya sama dengan lembar Bob.
- Yang dipakai game adalah empat arah **serong**. Gemini cenderung menggambar "belakang kiri" sama dengan "belakang kanan" (terjadi di lembar Bob); kalau begitu tidak perlu diulang, arah itu dicerminkan saat dipotong.
- Warna dan benda di tangan sama di semua pose.
- Tidak meniru karakter dari game atau film mana pun.

# Seni: balok medan

Satu lembar dasar per suasana (8 balok), ditambah lembar variasi sebanyak yang mau. Peta tetap dibuat acak oleh kode (`src/core/mapgen.ts`): kode memilih jenis petak dan tingginya, lalu memasang gambar balok yang sesuai.

## Ukuran yang dipakai game

- Muka atas belah ketupat 64×32 pixel asli (2:1). Tiap tingkat tinggi 14 pixel, alas 10 pixel.
- Tiap balok digambar sekali dengan tinggi penuh (sisi 52 pixel = tinggi 3). Balok yang lebih rendah dipotong dari atas, jadi garis sisi tiap 14 pixel harus ada.
- `void` tidak digambar. Tiap petak memilih satu variasi jenisnya secara acak (tetap sama selama pertarungan). Sekitar 1 dari 8 lantai memakai lantai berdetail.
- Dinding sisi diambil dari balok pertama lembar dasar; lembar tambahan hanya menyumbang muka atas.

## Cara membuat

1. Di Gemini web lampirkan **dua** gambar: `assets/source/terrain/template.png` (bentuk) dan `assets/source/bob/gemini-sheet.webp` (gaya pixel). Boleh tambah 1-2 gambar acuan suasana milikmu; jangan commit tangkapan layar game orang lain.
2. Tempel prompt dasar, ganti `[THEME]` dengan blok suasana. Satu suasana per percakapan.
3. Simpan sebagai `assets/source/terrain/<alley|docks|rooftops|kitchen>.webp`, lalu jalankan `python art/terrain.py <suasana>`. Game otomatis memakainya; suasana tanpa atlas tetap memakai balok gambar sementara.

## Prompt dasar

```text
Make an isometric terrain tile sheet for a tactics game.

Image 1 is a GEOMETRY TEMPLATE: 8 blank blocks on magenta. Paint over these blocks. Keep every block at exactly the same position, size and angle, keep the horizontal lines on the sides as the joints between stone/brick/plank courses, and keep the background flat magenta (#FF00FF).
Image 2 is a STYLE reference for pixel size, outline and shading only. Do not draw any character. Any further images are for mood only; do not copy them.

Style: Final Fantasy Tactics-like isometric pixel art, crisp square pixels, flat colours with one or two shades, no anti-aliasing, no gradients, no blur. Light from the upper left: left face medium, right face darkest.

THEME: [THEME]

All 8 blocks share the SAME side walls. Only the top face differs:
Row 1: (1) plain floor, (2) plain floor, small variation, (3) plain floor, another variation, (4) plain floor with one small detail.
Row 2: (5) WATER: clearly blue with two or three light ripple lines. (6) SLIPPERY: the floor under a glossy pale-cyan wet film with white glints. (7) DIRTY: the floor with large, saturated brown greasy blotches covering about half of the top face, plus crumbs. (8) WELL: the floor with a round stone-rimmed hole of dark water, rim almost level with the floor.

Rules:
- The top face is completely flat: nothing stands up or sticks out above it, nothing hangs over the sides.
- The top faces are calm and low in contrast so characters standing on them stay easy to see. A thin slightly lighter rim along the top edges separates neighbouring tiles.
- Floor blocks must look good side by side in any order: no unique big shapes, no pattern that stops at the edge.
- The four floor tiles must never look like water, slippery or dirty tiles.
- No text, no numbers, no ground shadow, no props, no characters.
```

## Lembar tambahan (menambah variasi)

Lampirkan `template.png` **dan lembar dasar suasana itu** (`assets/source/terrain/<suasana>.webp`), lalu tempel:

```text
Make another isometric terrain tile sheet that matches the attached base sheet exactly in pixel size, colours, lighting and floor material.

Image 1 is the GEOMETRY TEMPLATE: paint over its 8 blocks, same position, size and angle, flat magenta (#FF00FF) background. Image 2 is the base sheet of this theme: same walls and same floor, but do not repeat its tiles.

[CONTENT]

Rules: top faces completely flat, nothing sticks out above or hangs over; calm and low in contrast; tiles must look good side by side in any order; no text, no props, no characters.
```

| Nama berkas | `[CONTENT]` |
| --- | --- |
| `<suasana>-floor.webp` | `Row 1: four more plain floor tiles, each a slightly different arrangement. Row 2: four floor tiles with one small flat detail each (a crack, a drain grate, a patch of moss, a few pebbles). None may look like water, slippery or dirty.` |
| `<suasana>-water.webp` | `All 8 are variants of WATER: clearly blue, with different ripple lines.` |
| `<suasana>-slick.webp` | `All 8 are variants of SLIPPERY: the floor under a glossy pale-cyan wet film with different white glints.` |
| `<suasana>-dirty.webp` | `All 8 are variants of DIRTY: large, saturated brown greasy blotches covering about half of the top face, in different shapes, plus crumbs.` |
| `<suasana>-well.webp` | `All 8 are variants of WELL: a round stone-rimmed hole of dark water, rim almost level with the floor, different stones.` |

`<suasana>-detail.webp` berarti 8 lantai berdetail semua. Lembar berikutnya dengan nama sama diberi angka (`alley-floor-2.webp`). Balok yang menyesatkan pemain bisa dilewati lewat `SKIP` di `art/terrain.py`. `<suasana>-2.webp` berarti satu lembar lagi bersusunan seperti lembar dasar. Setelah menambah lembar, jalankan lagi `python art/terrain.py <suasana>`.

## Blok suasana

**alley** (Back Alley)

```text
A narrow city back alley. Floor: worn grey cobblestones, base colour around #4A4F57. Sides: old dark brick.
```

**docks** (Flooded Docks)

```text
An old flooded harbour. Floor: weathered brown planks, base colour around #5A4A3A. Sides: heavy timber pilings with a damp mossy tint.
```

**rooftops** (Rooftops)

```text
City rooftops. Floor: flat terracotta roof tiles, base colour around #7A4A44. Sides: warm red-brown brick wall with a stone ledge course at the top.
```

**kitchen** (Market Kitchen)

```text
A busy market kitchen. Floor: warm cream square floor tiles, base colour around #8A7A5A. Sides: wooden counter panels.
```

## Periksa sebelum disimpan

- Delapan balok, posisi dan sudutnya sama dengan template, latar magenta.
- Air, licin, kotor, dan sumur langsung bisa dibedakan dari lantai saat gambar diperkecil.
- Tidak ada yang menonjol di atas muka atas.


# Seni: peta Flooded Docks (Task 10)

Arah pemilik (14 Desember): ikuti kekayaan dan suasana `docs/concept/hud-arah.png`; template hanya acuan sudut, jangan kaku. Lembar dibuat 14 Desember lewat Antigravity (`agy -p`, gambar acuan diberikan sebagai path) dan disimpan di `assets/source/docks/`. Dipotong oleh `python art/terrain.py docks` (lantai) dan `art/docks.py` (sisanya).

## Sekeliling → `surround.jpg`

Acuan: `concept/hud-arah.png`.

```text
A sprite sheet of scenery props for the flooded harbour shown in the reference image: match its mood, richness, pixel-art detail, night-time teal water and warm lantern light. 16:9, flat magenta (#FF00FF) background, 4 columns x 3 rows, one separate item per cell, wide gaps, nothing touching. Isometric 2:1 view like the reference. Items: two diamond tiles of deep dark rippled sea; a moored wooden rowing boat; the stern of a large old ship with a lit window; a tall mooring post with rope and chain; two posts with a hanging fishing net; a lantern post; a hanging cargo basket on a pole arm; a torn harbour banner with a fish emblem; a low broken piling; floating planks and a buoy; a seagull on a post. No characters, no interface, no text, no grid lines.
```

## Tembok dan penanda → `walls.jpg`

Acuan: `concept/hud-arah.png`.

```text
A sprite sheet of solid obstacle structures for the isometric pier board shown in the reference image: match its stone blocks, heavy timber, pixel-art detail and warm lantern light. 16:9, flat magenta (#FF00FF) background, 4 columns x 2 rows, one separate item per cell, wide gaps, nothing touching. Each stands on an isometric 2:1 diamond footprint of the same width. Row 1, about one tile tall: a stack of grey stone blocks; crates heaped with silver fish; a cluster of barrels with rope; a small plank fisher shack. Row 2, landmarks up to twice as tall with distinct silhouettes: a wooden signal tower with a lantern; a fish market stall with a striped awning; a wooden cargo crane with a hanging basket; a small stone lighthouse with a glowing lamp. No characters, no interface, no text, no grid lines.
```

## Benda dan penanda gaya piksel → `props.jpg`, `landmarks.jpg`

Pilihan pemilik (15 Desember): tong, ember, dan tembok bergaya piksel seukuran karakter (1 piksel gambar per satuan papan), bukan lukisan halus. `props.jpg` dibuat lewat Antigravity (tong, ember, 4 tembok tanpa alas papan); `art/docks.py` mengecilkannya ke ukuran piksel karakter. `landmarks.jpg` (4 penanda tanpa alas) dibuat lewat Gemini web dengan contoh papan gaya B dan strip penanda lama ditempel sebagai acuan.

## Lantai → `floor.jpg`

Versi 15 Desember: dibuat lewat Antigravity dengan potongan lantai `hud-arah.png` sebagai acuan utama (batu 2x2, papan lebar, tiang dan tali di sisi). Dari lembar lantai: muka atas dan bibirnya per balok; sisinya satu dinding papan dan balok menerus (`pier_side`, diambil dari bagian lukisan tanpa tiang/tali, sama untuk tepi luar, anak tangga, dan kolam, bingkai 64x112 khusus Docks). Tiang (`post.png`) dan tali (`rope_*.png`) dipotong dari lukisan yang sama dan dipasang `pierPosts`, hanya di tepi yang menghadap laut lepas, di tiap sudut kedua. Petak air hanya permukaan, tanpa sisi kayu, tiang, atau garis tepi, dan digambar satu tingkat di bawah lantai (`sinkWater`), setinggi laut: ia bagian dari laut. Petak licin tidak memakai genangan lukisan (pemilik menilainya tidak nyambung): `art/docks.py` membuatnya dari papan polos yang dibuat dingin dan mengilap. Prompt di bawah adalah prompt lembar 14 Desember.

Dibuat ulang 14 Desember (pemilik menolak lembar pertama: petaknya tidak setara dengan sekelilingnya). Acuan: `walls.jpg`, `surround.jpg`, `hud-arah.png`, `terrain/template.png`. Balok 3-4 batu, 5-7 papan berdetail, 8 petak licin. Air di papan dipotong dari muka laut `surround.jpg`.

```text
Generate one image, 16:9. Reference files in this folder: template.png (exact block layout and angle), walls.jpg and surround.jpg (match their painting style, sharpness, palette and night lighting exactly), hud-arah.png (mood and floor feel).
An isometric 2:1 pixel-art floor block sheet: 8 blocks on flat magenta (#FF00FF), positioned and sized exactly like template.png (4 columns x 2 rows). The top faces must look hand painted, smooth and clean, with LARGE calm shapes that still read well when the image is shrunk to a quarter: no fine stripes, no noise, no raised frame, bevel or trim around the top face, the surface runs right to the diamond edge. Dark warm night palette like the plank bases under the structures in walls.jpg.
Top faces, left to right, top row: 1 four wide weathered dark-brown planks; 2 the same planks running the other direction; 3 four large worn grey-brown flagstones with soft joints; 4 the same flagstones with a little dark green moss.
Bottom row: 5 wide planks with one flat coil of rope; 6 wide planks with a flat iron drain grate; 7 wide planks with a few silver fish scales and shells; 8 wide planks glossy with a wet slippery puddle reflecting warm lantern light and cool sky.
Side faces of all blocks: identical heavy dark timber pier beams with a few iron bolts, darker than the tops.
No characters, no interface, no text.
```

## Catatan untuk skrip potong

- Latar magenta; lubang jaring dan cahaya lentera (tepi merah muda) perlu ikut dibersihkan.
- Sekeliling: dua petak laut masih punya sisi (pakai muka atasnya saja); buritan kapal terpotong sedikit di kanan.
- Tembok: tiap benda punya alas papan seukuran petak; sejajarkan dari sudut bawah alas.
- Lantai: susunannya sama dengan `-floor` di `art/terrain.py` (4 polos, 4 berdetail). Balok batu (3, 4, 7) sebaiknya berkelompok, jangan diacak per petak di antara papan.
