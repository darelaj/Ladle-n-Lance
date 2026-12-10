# Seni: sprite karakter dan musuh

Gaya acuan: lembar Sally (`assets/source/sally/gemini-sheet.webp`). Petak game 64×32; sprite berada di kanvas 64×64.

## Cara membuat satu lembar

1. Di Gemini web, **lampirkan lembar Sally** sebagai acuan gaya.
2. Tempel **prompt dasar**, lalu ganti `[CHARACTER]` dan `[SIZE]` dengan blok karakter di bawah. Satu karakter per percakapan.
3. Periksa hasilnya (daftar di bawah). Kalau meleset, minta perbaikan di percakapan yang sama.
4. Unduh ukuran penuh dan simpan sebagai `assets/source/<nama>/gemini-sheet.webp` (atau `.png`). Nama folder huruf kecil: `bob`, `daisy`, `jack`, `rita`, `tom`, `mia`, `rat`, `thug`, `brute`, `boss`.

## Prompt dasar

```text
Create a pixel art character sprite sheet in exactly the same art style as the attached reference sheet: same pixel size, same dark coloured outline, same soft three-step shading, same chibi proportions, same slightly-from-above camera used in isometric tactics games. The attached image is only a style reference. Draw a different, original character:

[CHARACTER]

Layout: one wide 2:1 image, a plain 4 columns x 2 rows grid of eight views of this one character, on a pure white (#FFFFFF) background.
Row 1, left to right: facing front (south), front-right (south-east), right (east), back-right (north-east).
Row 2, left to right: facing back (north), back-left (north-west), left (west), front-left (south-west).

Rules:
- [SIZE]
- Identical design, colours and size in all eight views, standing still, feet on the same baseline in each row.
- Anything held stays in the same hand in every view and is always visible or partly visible, even from behind.
- Wide empty space between the figures; nothing touches or crosses into another cell.
- Crisp hard-edged pixels. No anti-aliasing, no blur, no gradients, no ground shadow, no text, no grid lines, no extra objects.
```

## Blok karakter

`[SIZE]` untuk semua manusia biasa (Bob sampai Mia, dan thug):

```text
Same height as the character in the reference.
```

### Kru (warna hangat dan cerah)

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
Small: about half the height of the reference character.
```

```text
A scruffy giant sewer rat on four legs. Dirty grey-brown fur, pink tail and ears, small glowing red eyes, one torn ear, a piece of red string around its neck. It holds nothing.
```

**thug** (pakai `[SIZE]` manusia biasa)

```text
A street thug. Shaved head, scar across the nose, scowl, dark charcoal sleeveless jacket, blood-red neck scarf, patched black trousers, heavy boots. Holds a wooden club with a nail in his right hand.
```

**brute**

`[SIZE]`:

```text
Noticeably bigger than the reference character: about 10% taller and twice as wide.
```

```text
A huge enforcer with tiny head and enormous arms. Bald, thick jaw, dark leather harness over a bare chest, dark red wraps on the forearms, black trousers, iron-capped boots. Holds nothing; clenched fists.
```

**boss**

`[SIZE]`:

```text
Bigger than the reference character: about 15% taller and clearly wider.
```

```text
The boss of the market gang. A broad older man with a slicked-back grey mane, long black coat with a deep red lining and gold buttons, thick gold chain, gold tooth, cigar. Holds a massive spiked meat tenderizer hammer in his right hand.
```

## Periksa sebelum disimpan

- Delapan pose, urutan sesuai prompt, latar putih polos.
- Yang dipakai game adalah empat arah **serong** (tenggara, barat daya, timur laut, barat laut): pastikan dua yang belakang benar-benar membelakangi, bukan salinan yang depan.
- Warna dan benda di tangan sama di semua pose.
- Tidak meniru karakter dari game atau film mana pun.
