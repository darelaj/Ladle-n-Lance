# Referensi game taktik: bagaimana skill dan pertumbuhan berbeda per karakter

Tanggal: 18 Desember 2026. Status: riset saja. Tidak ada kode yang diubah.
Cakupan: game taktik (Tactics Ogre, Unicorn Overlord, Triangle Strategy, Fire Emblem, Final Fantasy Tactics, Disgaea, SMT Devil Survivor, Super Robot Wars, SD Gundam G Generation, Langrisser, Brigandine, Jeanne d'Arc, Vestaria/Berwick Saga, Phantom Brave).
Pertanyaan: bagaimana satu karakter berbeda dari karakter lain dalam pertumbuhan dan skill, dan apakah ada yang bisa sama persis.
Konteks: lihat `docs/research/skill-tree-per-karakter.md` untuk kondisi pohon universal sekarang.

## Cara membaca

- **Sumber:** URL di setiap klaim. Kalau sumber resmi tidak bisa dibuka, dipakai wiki atau situs panduan dan ditandai **sekunder**.
- **"Belum terverifikasi"** berarti tidak ada sumber yang saya buka dan cocokkan. Klaim seperti itu tidak dipakai untuk keputusan.
- **Banyak halaman menjawab 403 Forbidden** (Gematsu, GamerBraves, GameWith sebagian, Game8, Gamer Guides, MegaTen Wiki sebagian, Square Enix pada halaman mekanik). Untuk halaman itu, yang dipakai hanya cuplikan hasil pencarian. Cuplikan ditandai "cuplikan". Tidak ada upaya melewati pemblokiran.
- Ringkasan halaman yang saya buka dilakukan oleh model kecil, jadi detail angka perlu dicek ulang sebelum dipakai sebagai data.

## Tabel perbandingan

| Game | Apa yang unik per karakter | Acak atau buatan tangan | Bisa dua karakter identik? |
|---|---|---|---|
| Tactics Ogre Reborn | Skill tergantung **kelas dan ras**, bukan unit. Level per unit. Charm untuk stat. | Kartu battlefield acak. Skill buatan tangan per kelas. | **Ya**, bila kelas, ras, dan level sama. Tidak ada identitas per unit di skill. (`rpgsite`) |
| Unicorn Overlord | Growth Type per karakter (bisa diubah dengan item). Kelas. Passive skill dengan Passive Points. | Growth Type tetap untuk karakter bernama. Karakter rekrutan bisa dipilih pemain. | **Ya** dalam kelas dan growth type yang sama. Karakter bernama punya set tetap. |
| Triangle Strategy | Skill berbeda per karakter (dikonfirmasi di daftar skill). Rekrutan lewat jalur cerita. | Buatan tangan. Cara belajar skill **belum terverifikasi**. | Belum terverifikasi. |
| Fire Emblem (Three Houses, Engage, Fates) | **Personal skill** tetap per unit. Growth rate tetap per unit. | Buatan tangan. Warisan (inheritance) memilih dari daftar tertentu. | Tidak untuk personal skill (unik). Untuk growth bisa mirip. |
| Final Fantasy Tactics (Ivalice Chronicles) | Brave dan Faith per unit (0–100). Zodiac per unit. | Brave/Faith berubah dari pertempuran. Angka awal dan zodiac **belum terverifikasi**. | Belum terverifikasi untuk zodiac. Brave/Faith bisa sama bila nilai dan aksi sama. |
| Disgaea 1 | Karakter cerita punya kelas unik dan skill unik (kelas unik). | Kelas unik buatan tangan. Generik: enam tingkat kelas. | Kelas unik tidak bisa sama (hanya satu karakter). Generik bisa sama. |
| Disgaea RPG | Evility unik per hero. Weapon preference per hero. | Buatan tangan. | Tidak (Evility unik per hero). (`gamepressure`) |
| SMT Devil Survivor | Skill dari fusi. Pemain memilih skill mana yang diwariskan. | Tergantung pilihan pemain (aturan warisan 10 tipe, `megatenwiki`). | Ya, bila pemain memilih sama. |
| Super Robot Wars | Pilot skill dan Spirit Command per pilot. Daftar per pilot dengan level. | Buatan tangan per pilot. Dibeli pakai PP. | **Tidak** untuk skill unik per pilot. Pilot generik bisa sama. |
| SD Gundam G Generation | Pilot ability dan personality per pilot. | Buatan tangan. Detail belum terverifikasi. | Belum terverifikasi. |
| Langrisser | Relationship-based lead skill (Re:Incarnation). Detail growth **belum terverifikasi**. | Buatan tangan. | Belum terverifikasi. |
| Brigandine | Rune Power dipengaruhi item dan Chara Growth (cuplikan). | Belum terverifikasi. | Belum terverifikasi. |
| Jeanne d'Arc (PSP) | Tidak ada kelas dan tidak ada skill dari level. Skill dari **skill stone** yang dipasang ke slot. | Stone dipilih pemain. Slot tergantung level. | Ya. Stone bukan milik karakter. |
| Vestaria Saga / Berwick Saga | **Tidak ditemukan** sumber mekanik. | - | Belum terverifikasi. |
| Phantom Brave | Mastery dan mana per karakter. Mana dari kill. | Belum terverifikasi. | Belum terverifikasi. |

## Catatan per game

### 1. Tactics Ogre: Reborn (Square Enix, 2022)

- **Level per unit, bukan per kelas.** Sistem kelas bersama dari Wheel of Fortune diganti dengan level tiap unit. Sumber: `https://gematsu.com/2022/10/tactics-ogre-reborn-details-unit-development-charms-battle-updates-balance-adjustments-shop-improvements-classes-and-characters` (403, cuplikan hasil pencarian). Sekunder.
- **Stat lewat item charm.** Charm bernama "Develop Unit's Stats with Charm" (cuplikan). Sumber sama.
- **Skill mengikuti kelas dan ras.** Menurut ringkasan halaman RPG Site tentang kartu battlefield: "skill tergantung kelas dan ras, bukan unit individu". Setiap unit membawa maksimal empat skill yang sudah dipasang. Skill dibagi empat tipe: Action (pakai MP), Support (pasif), Auto (acak), Special (khusus ras). `https://www.rpgsite.net/news/13383-tactics-ogre-reborn-details-skills-battiefield-elements-unit-recruitment-the-wheel-of-fortune-the-chariot-tarot-rewind-feature-and-the-world-tarot-route-change-mechanic`. Ini berita, bukan wiki. Ringkasan model kecil, belum dicek ulang per kalimat.
- **Kartu battlefield acak.** Kartu buff muncul acak. Kartu stat jatuh dari musuh dan menaikkan stat permanen sedikit. Sumber sama.
- **Pelajaran:** kalau skill hanya bergantung pada kelas dan ras, dua unit kelas sama tidak akan berbeda. Pembedaan per karakter harus berasal dari data tersendiri, bukan dari kelas.
- Halaman resmi Square Enix (`https://www.square-enix-games.com/news/tactics-ogre-reborn-new-features`) tidak berisi mekanik saat dibuka. Dicatat sebagai tidak ditemukan.

### 2. Unicorn Overlord (Vanillaware, 2024)

- **Growth Type per karakter.** Growth Type memengaruhi stat dan bisa mengimbangi stat E atau menguatkan stat S. Pemain bisa mengubah growth type dengan item (Idealist's Handmirror). Karakter bernama punya growth type awal tetap. Sumber: `https://progameguides.com/?p=784451` dan `https://gamewith.net/unicorn-overlord/66812` (cuplikan). Keduanya sekunder.
- **Stat E sampai S.** Setiap stat diberi huruf. Semakin tinggi huruf, semakin besar kenaikan per level. Sumber: `https://progameguides.com/?p=784451` (cuplikan).
- **Passive Points (PP).** Passive skill memakai PP, ditampilkan sebagai permata biru. Aktif otomatis saat kondisi terpenuhi (misalnya diserang), dan tidak aktif tanpa PP. Sumber: `https://www.gonintendo.com/contents/32056-unicorn-overlord-characters-and-battle-tactics-detailed` (cuplikan). Sekunder.
- **Kelas menentukan kemampuan tempur.** Tiap karakter punya kelas tetap yang menentukan kemampuan dan senjata. Sumber: cuplikan hasil pencarian. Halaman Gematsu (`https://gematsu.com/2024/01/unicorn-overlord-details-more-characters-classes-leaders-and-promotions`) 403.
- **Wawancara pengembang.** Wawancara Famitsu September 2023 dengan direktur Takafumi Noma dan desainer Wataru Nakanishi, menurut hasil pencarian, menyebut 60-an karakter unik bisa direkrut dalam satu permainan. Itu soal rekrutmen, bukan pohon skill. Halaman sumber asli belum dibuka. Dicatat sebagai cuplikan.
- Wawancara Push Square dengan produser (`https://pushsquare.com/features/interview-unicorn-overlords-producer-on-the-games-success-development-and-vanillawares-relationship-with-atlus`) 403. Tidak ada klaim dari sana.
- Belum terverifikasi: tabel pasti growth per growth type dan per karakter.

### 3. Triangle Strategy (Square Enix, 2022)

- **Skill berbeda per karakter.** Halaman daftar skill (Samurai Gamers) menyatakan setiap karakter di party, termasuk protagonis, punya skill berbeda. Halaman itu tidak menyebut cara belajarnya. Sumber: `https://samurai-gamers.com/triangle-strategy/skills-and-abilities/` (dibuka, sekunder).
- **Pengalaman dari aksi.** Unit dapat EXP dari aksi di pertempuran (menyerang, memakai skill). Sumber: `https://samurai-gamers.com/triangle-strategy/leveling-guide-11/` (cuplikan). Level maksimum 50 (`https://game8.co/games/Triangle-Strategy/archives/368777`, cuplikan).
- **Rekrutmen.** 30 unit bisa dimainkan dengan cara membuka yang berbeda (`https://progameguides.com/project-triangle-strategy/every-playable-unit-in-triangle-strategy-and-how-to-recruit-them/`, cuplikan).
- Klaim tentang "Lumen" tidak ditemukan. Sumber Triangle Strategy yang dicari tidak menyebut Lumen sebagai sistem skill.
- Belum terverifikasi: tabel pertumbuhan per karakter, dan apakah skill dipelajari dari level, poin, atau cerita.

### 4. Fire Emblem (Three Houses, Engage, Fates, dan lainnya)

- **Personal skill tetap.** Personal skill dimiliki satu unit, tidak bisa dilepas, dan tidak bisa dipelajari unit lain. Sumber: `https://www.fireemblemwiki.org/wiki/Capacity` (dibuka, wiki fan). Di Three Houses personal ability bersifat bawaan dan permanen. Sumber: `https://samurai-gamers.com/fire-emblem-three-houses/inherent-skills-list/` (cuplikan).
- **Jumlah slot per game** (dari Fire Emblem Wiki, halaman Capacity):
  - Path of Radiance dan Radiant Dawn: batas capacity. Setiap kelas memberi poin tetap. Skill wajib juga memakan poin.
  - Awakening dan Fates: lima skill aktif, plus satu personal skill tetap di Fates.
  - Three Houses: sembilan kemampuan sekaligus: satu personal, tiga kelas, lima terpasang.
  - Engage: empat skill non-Emblem: satu personal, satu kelas (level tertentu), dua yang dipilih atau diwariskan. Emblem Ring bisa menambah hingga enam.
- **Warisan.** Di Awakening, anak mewarisi skill dari daftar orang tua. Pengecualian: Special Dance dan skill eksklusif DLC. Chrom dan Lucina selalu mewariskan skill tertentu. Sumber: halaman Capacity (dibuka).
- **Growth rate.** Setiap karakter punya growth rate tetap. Angkanya dari halaman Fire Emblem Wiki Growth (`https://www.fireemblemwiki.org/wiki/Growth`), tidak dibuka. Belum terverifikasi untuk angka.
- Gamer Guides Engage (`https://www.gamerguides.com/fire-emblem-engage/guide/skills`) 403.
- **Pelajaran FE:** campuran personal tetap dengan slot pilihan adalah pola standar. Pemain bisa membangun, tetapi identitas karakter tetap di personal.

### 5. Final Fantasy Tactics: The Ivalice Chronicles (Square Enix)

- **Brave dan Faith.** Keduanya 0–100. Brave memengaruhi reaksi, damage fisik, dan peluang item langka. Faith memengaruhi damage sihir dan keberhasilan sihir. Sumber: `https://www.rpgsite.net/guide/18606-final-fantasy-tactics-the-ivalice-chronicles-how-bravery-and-faith-works` (dibuka, sekunder).
- **Perubahan di pertempuran.** Perubahan selama pertempuran diteruskan ke stat dasar dengan rasio 4:1. Setiap empat poin menggeser stat dasar satu poin. Sumber sama.
- **Batas keluar.** Unit dengan Brave terlalu rendah atau Faith terlalu tinggi bisa keluar dari party. Sumber sama. Faith di atas 95 bisa membuat unit pergi.
- **Zodiac.** Setiap karakter punya tanda zodiac dan dua angka. Efek tiap tanda **belum terverifikasi**. Sumber hanya menyebut ada panduan zodiac di RPG Site.
- Angka awal Brave dan Faith per karakter tidak ada di sumber yang dibuka. Belum terverifikasi.

### 6. Disgaea (Nippon Ichi)

- **Disgaea 1.** Karakter cerita memakai kelas khusus (unik) yang tidak bisa dipakai karakter lain (`https://strategywiki.org/wiki/Disgaea:_Hour_of_Darkness/Special_Classes`, cuplikan). Wiki sekunder menulis unit kelas unik belajar 3 skill unik (`https://breezewiki.discard.no/disgaea/wiki/Class`, cuplikan). Klaim itu bersumber dari ringkasan seri, bukan spesifik Disgaea 1. Belum terverifikasi untuk Disgaea 1 secara spesifik.
- **Disgaea D2.** Karakter unik mendapat skill unik yang tidak bisa diajarkan ke karakter lain. Stat tumbuh dari stat dasar level 1 (`https://primagames.com/eguides/disgaea-d2-a-brighter-darkness-eguide/essentials/the-basics/character-creation`, cuplikan). Sekunder.
- **Disgaea RPG.** Tiap hero punya Evility unik dan weapon preference sendiri. Evility bisa dinaikkan dengan salinan karakter di Mao's Lab hingga 10 kali (`https://www.gamepressure.com/disgaea-rpg/character-development/z1e81c`, dibuka, sekunder). Skill dibuka dari level dan bisa naik dari pertempuran atau Skill Book.
- **Pelajaran:** skill unik yang tidak bisa diajarkan adalah mekanik yang sangat dekat dengan ide "node personal" di Ladle & Lance.

### 7. Shin Megami Tensei: Devil Survivor 1 dan 2

- **Warisan skill dari fusi.** Devil Survivor disebut sebagai game pertama yang membiarkan pemain memilih skill mana yang diwariskan demon hasil fusi, dan juga mengajarkan skill baru (`https://www.tvtropes.org/pmwiki/pmwiki.php/Videogame/DevilSurvivor`, cuplikan, sekunder). Kontrol penuh itu dibawa ke SMT IV (cuplikan `https://megatenwiki.com/wiki/Fusion`, 403).
- **Tipe warisan.** Megami Tensei Wiki mencatat 10 tipe warisan di Devil Survivor, yang menentukan prioritas skill berdasarkan sifat skill (`https://megatenwiki.com/wiki/Inheritance`, cuplikan).
- **Devil Survivor 2.** Fusi terhubung dengan aplikasi Cathedral of Shadows. Add-on bisa dibeli dengan Macca Bonus untuk mengubah warisan (`https://megatenwiki.com/wiki/Inheritance`, cuplikan). Detail langkahnya belum terverifikasi.
- **Pertumbuhan.** Demon makin sulit dinaikkan level saat jauh dari level awalnya (tvtropes, cuplikan). Ini mendorong fusi.
- Angka dan rumus pertumbuhan per demon **belum terverifikasi**.

### 8. Super Robot Wars (Banpresto)

- **Pilot skill dibeli dengan Pilot Points (PP).** Sebagian bisa naik level (sampai Lv9), dan biaya PP ikut naik. Sumber: `https://neo-akurasu.duckdns.org/wiki/Super_Robot_Wars/OG/Pilot_Skills` (502 saat dibuka, cuplikan hasil pencarian). Wiki fan, sekunder.
- **Spirit Command per pilot.** Setiap pilot punya daftar Spirit Command dengan level dan biaya SP masing-masing. Biaya SP berbeda per pilot. Sumber: `https://neo-akurasu.duckdns.org/wiki/Super_Robot_Wars/OGs/Spirit_Commands` (cuplikan). Judul sumber menjelaskan Original Generations sebagai game pertama yang melewati batas enam Spirit Command.
- **Twin Spirit Command.** Pilot utama punya Twin Spirit Command sejak Lv1 (cuplikan OG).
- **Ace bonus.** Beberapa pilot mendapat PP lebih banyak untuk skill tertentu, misalnya 10 PP dibanding 5 (cuplikan).
- **Pelajaran:** daftar per pilot dengan biaya berbeda adalah contoh paling dekat dengan "tiap karakter punya tree sendiri". Tabel per pilot tetap buatan tangan, bukan acak.

### 9. SD Gundam G Generation (Bandai Namco)

- **Ability dan personality per pilot.** Pilot punya personality (misalnya Strong, Normal, Cautious) dan ability yang naik sesuai level (`https://ggenwars.shoutwiki.com/wiki/Game_Originals_Characters`, cuplikan wiki fan). Pengaruh personality ke statistik **belum terverifikasi**.
- **Ability Get system.** Cross Rays memperkenalkan sistem yang disebut Ability Get (`https://www.siliconera.com/2019/05/11/sd-gundam-g-generation-cross-rays-introduces-the-new-ability-get-system-and-even-more-units/`, cuplikan). Cara kerja rinci belum terverifikasi.
- Tidak ada sumber resmi yang dibuka.

### 10. Langrisser

- Hasil pencarian tidak menemukan wawancara atau sumber mekanik growth Langrisser 4 atau Langrisser Mobile yang layak dipakai.
- **Re:Incarnation:** relationship-based lead skill, misalnya skill yang menaikkan kedua stat pertahanan (`https://www.siliconera.com/langrisser-re-incarnation-tenseis-relationships-lead-skills/`, cuplikan). Ini bukan skill tree.
- Belum terverifikasi: semua mekanik growth per karakter.

### 11. Brigandine: The Legend of Runersia

- Hasil pencarian tidak menemukan cara belajar atau mewarisi skill.
- **Rune Power** dipengaruhi item dan Chara Growth (`https://gameplay.tips/guides/brigandine-the-legend-of-runersia-rune-power-explanatory-guide.html`, cuplikan). Ini stat, bukan skill.
- Belum terverifikasi.

### 12. Jeanne d'Arc (Level-5, PSP 2006)

- **Tidak ada kelas dan tidak ada skill dari level.** Sumber: `https://www.siliconera.com/jeanne-darc-and-the-depth-behind-it/` (cuplikan).
- **Skill stone.** Skill datang dari skill stone yang dipasang ke slot karakter. Jumlah slot tergantung level karakter (`https://www.rpgfan.com/review/jeanne-darc/`, cuplikan ulasan). Sistem ini paling dekat dengan "slot dan batas" di game taktik.
- **Pelajaran:** stone adalah item yang bisa dipindah. Bila skill datang dari item, dua karakter bisa identik dan pembedaan hilang. Ini alasan kuat untuk membuat node menempel pada karakter.
- Versi PS Vita tidak ditemukan. Rilis yang ditemukan adalah PSP.

### 13. Vestaria Saga dan Berwick Saga (Sting)

- Pencarian tidak menemukan sumber mekanik skill, warisan, atau growth untuk kedua game ini. Hasil pencarian menyebut Berwick Saga punya sistem yang banyak berbeda dari Fire Emblem, tetapi wiki-nya belum berisi mekanik (`https://fireemblemwiki.org/wiki/Berwick_Saga`, cuplikan).
- **Belum terverifikasi.** Tidak dipakai sebagai dasar keputusan.

### 14. Phantom Brave (Nippon Ichi)

- Karakter dan senjata mengumpulkan mana dari kill. Mana dipakai untuk menguatkan kemampuan karakter atau senjata itu (`https://en.wikipedia.com/wiki/Phantom_Brave`, cuplikan, sekunder).
- Sistem mastery per karakter ada di wiki Jepang (`https://altema.jp/phantombrave/masteryage`), tidak terbuka. Belum terverifikasi.

## Pola yang terlihat

1. **Tiga lapisan umum.** Pola yang paling sering: (a) kelas atau ras menentukan kumpulan dasar, (b) personal atau ciri unik menentukan siapa yang punya apa, (c) slot atau poin membatasi berapa banyak yang bisa dipasang.
2. **Identitas tetap lebih kuat daripada acak.** Game yang paling jelas dengan "tidak ada dua sama" (SRW, FE, Disgaea) memakai daftar personal tetap, bukan acak murni.
3. **Acak dipakai untuk variasi kecil.** Tactics Ogre Reborn dan FFT memakai acak untuk kartu dan stat, bukan untuk identitas skill.
4. **Item yang bisa dipindah menghapus identitas.** Jeanne d'Arc menunjukkan risikonya.
5. **Pertumbuhan lewat tipe.** Unicorn Overlord dan FE memakai growth type atau growth rate sebagai bobot, bukan sebagai hasil acak murni.

## Lima ide terkuat untuk pohon Ladle & Lance

1. **Node personal tetap per karakter** (FE personal skill, Disgaea D2 skill unik): satu node tiap karakter yang tidak bisa dilepas atau dipindah. Ini menjamin identitas.
2. **Bobot growth type per karakter** (Unicorn Overlord, FE): hasil pohon mengikuti kekuatan stat karakter, bukan hanya satu atribut tertinggi.
3. **Anggaran slot atau poin** (FE Three Houses dan Engage: kombinasi personal, kelas, pilihan): membatasi jumlah node dan membuat pilihan berarti.
4. **Jangan biarkan kelas menentukan pohon sendirian** (Tactics Ogre Reborn): kalau dua karakter punya kelas sama dan pohon sama, mereka akan identik. Pohon harus punya data per karakter.
5. **Simpan pohon sebagai daftar id dan cek sidik jari** (SRW per pilot dengan biaya berbeda dan daftar tetap sebagai acuan): data per karakter tetap, dan tes bisa memastikan tidak ada dua pohon sama persis.

## Batasan

- **Banyak sumber tidak bisa dibuka (403).** Gematsu, GamerBraves, Game8 (beberapa), Gamer Guides, dan MegaTen Wiki (sebagian) tidak bisa dibuka. Klaimnya dari cuplikan atau dilewatkan.
- **Tidak ada wawancara pengembang tentang pohon skill per karakter** yang ditemukan untuk game mana pun. Permintaan untuk wawancara pengembang tidak terpenuhi.
- **Tidak ditemukan sama sekali:** Langrisser growth, Brigandine skill, Vestaria/Berwick Saga, dan zodiac FFT.
- **Ringkasan halaman dibuat model kecil.** Angka dan kalimat perlu dicek ulang sebelum dipakai untuk keseimbangan.
- **Riset ini tidak menguji apa pun.** Keputusan desain tetap perlu uji bot dan uji keseimbangan.
- Riset roguelite dan non-taktik (Battle Brothers, Wildermyth, Darkest Dungeon, dan lainnya) dikerjakan terpisah dan tidak dicakup di sini.

## Sumber utama (dibuka atau cuplikan)

- Tactics Ogre Reborn, RPG Site (ringkasan): https://www.rpgsite.net/news/13383-tactics-ogre-reborn-details-skills-battiefield-elements-unit-recruitment-the-wheel-of-fortune-the-chariot-tarot-rewind-feature-and-the-world-tarot-route-change-mechanic
- Tactics Ogre Reborn, Gematsu (403, cuplikan): https://gematsu.com/2022/10/tactics-ogre-reborn-details-unit-development-charms-battle-updates-balance-adjustments-shop-improvements-classes-and-characters
- Tactics Ogre Reborn, Square Enix (kosong untuk mekanik): https://www.square-enix-games.com/news/tactics-ogre-reborn-new-features
- Unicorn Overlord, Progame Guides (cuplikan): https://progameguides.com/?p=784451
- Unicorn Overlord, GameWith (cuplikan): https://gamewith.net/unicorn-overlord/66812
- Unicorn Overlord, GoNintendo (cuplikan): https://www.gonintendo.com/contents/32056-unicorn-overlord-characters-and-battle-tactics-detailed
- Unicorn Overlord, Gematsu (403): https://gematsu.com/2024/01/unicorn-overlord-details-more-characters-classes-leaders-and-promotions
- Triangle Strategy, Samurai Gamers (dibuka): https://samurai-gamers.com/triangle-strategy/skills-and-abilities/
- Triangle Strategy, Samurai Gamers leveling (cuplikan): https://samurai-gamers.com/triangle-strategy/leveling-guide-11/
- Triangle Strategy, Pro Game Guides (cuplikan): https://progameguides.com/project-triangle-strategy/every-playable-unit-in-triangle-strategy-and-how-to-recruit-them/
- Fire Emblem Wiki, Capacity (dibuka): https://www.fireemblemwiki.org/wiki/Capacity
- Fire Emblem Three Houses, Samurai Gamers (cuplikan): https://samurai-gamers.com/fire-emblem-three-houses/inherent-skills-list/
- Fire Emblem Engage, Gamer Guides (403): https://www.gamerguides.com/fire-emblem-engage/guide/skills
- FFT Ivalice Chronicles, RPG Site (dibuka): https://www.rpgsite.net/guide/18606-final-fantasy-tactics-the-ivalice-chronicles-how-bravery-and-faith-works
- Disgaea 1, StrategyWiki (cuplikan): https://strategywiki.org/wiki/Disgaea:_Hour_of_Darkness/Special_Classes
- Disgaea 1 klasi, BreezeWiki (cuplikan, sekunder): https://breezewiki.discard.no/disgaea/wiki/Class
- Disgaea D2, Prima Games (cuplikan): https://primagames.com/eguides/disgaea-d2-a-brighter-darkness-eguide/essentials/the-basics/character-creation
- Disgaea RPG, Gamepressure (dibuka): https://www.gamepressure.com/disgaea-rpg/character-development/z1e81c
- Devil Survivor, TV Tropes (cuplikan, sekunder): https://www.tvtropes.org/pmwiki/pmwiki.php/Videogame/DevilSurvivor
- MegaTen Wiki, Inheritance (cuplikan): https://megatenwiki.com/wiki/Inheritance
- SRW Original Generations, pilot skills (502, cuplikan): https://neo-akurasu.duckdns.org/wiki/Super_Robot_Wars/OG/Pilot_Skills
- SRW Spirit Commands (cuplikan): https://neo-akurasu.duckdns.org/wiki/Super_Robot_Wars/OGs/Spirit_Commands
- SD Gundam G Generation, wiki fan (cuplikan): https://ggenwars.shoutwiki.com/wiki/Game_Originals_Characters
- SD Gundam G Generation Cross Rays, Siliconera (cuplikan): https://www.siliconera.com/2019/05/11/sd-gundam-g-generation-cross-rays-introduces-the-new-ability-get-system-and-even-more-units/
- Langrisser Re:Incarnation, Siliconera (cuplikan): https://www.siliconera.com/langrisser-re-incarnation-tenseis-relationships-lead-skills/
- Brigandine Rune Power, Gameplay.tips (cuplikan): https://gameplay.tips/guides/brigandine-the-legend-of-runersia-rune-power-explanatory-guide.html
- Jeanne d'Arc, Siliconera (cuplikan): https://www.siliconera.com/jeanne-darc-and-the-depth-behind-it/
- Jeanne d'Arc, RPGFan (cuplikan): https://www.rpgfan.com/review/jeanne-darc/
- Phantom Brave, Wikipedia (cuplikan): https://en.wikipedia.com/wiki/Phantom_Brave
- Berwick Saga, Fire Emblem Wiki (cuplikan): https://fireemblemwiki.org/wiki/Berwick_Saga
