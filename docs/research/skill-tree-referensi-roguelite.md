# Referensi pohon skill per karakter: roguelite, tactics barat, dan desain pohon RPG

Tanggal: 18 Desember 2026. Status: riset saja. Tidak ada kode atau berkas lain yang diubah.
Lingkup: roguelite, tactics barat, dan desain pohon RPG. Tactics JRPG (Tactics Ogre, Fire Emblem, FFT, dll.) diteliti agent lain.

## Cara membaca dokumen ini

- **Primer**: halaman resmi, devblog, atau talk GDC yang saya buka sendiri.
- **Sekunder**: wiki, situs panduan, atau forum. Dipakai hanya bila tidak ada sumber primer.
- **Belum terverifikasi**: klaim yang tidak bisa saya cek. Banyak situs menjawab 403, 402, atau 502 saat diambil, dan saya tidak mencoba cara lain untuk melewatinya.
- Kutipan sengaja dibatasi. Isi ditulis ulang dengan kata sendiri.

## Tabel perbandingan

| Game | Yang unik per karakter | Acak atau buatan tangan | Bisa dua karakter identik? |
|---|---|---|---|
| Darkest Dungeon 1 | Quirk dan trait per pahlawan (lihat catatan) | Acak, sebagian dipengaruhi stres | Belum terverifikasi |
| Darkest Dungeon 2 | Skill per pahlawan dari kumpulan skill kelas, satu pahlawan per kelas | Kelas buatan tangan, pilihan skill pemain | Belum terverifikasi (sumber diblokir) |
| Battle Brothers (vanilla) | Perk yang dipilih pemain saat naik level | Pilihan pemain, bukan acak | Ya, bila pemain memilih sama |
| Battle Brothers Reforged (mod) | Grup perk per latar belakang dan roll | Acak berbobot, roll sebelumnya memengaruhi roll berikutnya | Tidak ada pengecekan duplikat yang tertulis |
| XCOM 2 War of the Chosen | Kumpulan kemampuan per prajurit | Acak, hanya sebagian yang muncul | Tidak tertulis; pool ukuran tidak pasti |
| Wildermyth | Sifat dan transformasi per karakter yang dibuat prosedural | Prosedural dengan lapisan buatan tangan | Tidak tertulis; bergantung pada sifat |
| Into the Breach | Pilot bernama punya skill awal unik; pilot generik acak | Sebagian acak (klaim pemain) | Belum terverifikasi |
| Monster Train | Klan (utama dan sekutu) memengaruhi deck | Pilihan pemain, kartu acak | Bukan pohon per karakter |
| Slay the Spire | Tidak ada pohon per karakter; kartu dari pool karakter | Acak dengan offset rarity | Bukan pohon; tidak relevan langsung |
| Hades | Tidak ada pohon per karakter; boon dari dewa | Tiga pilihan acak per simbol dewa | Bukan pohon; boon bisa sama antar run |
| Domina (gladiator) | Gladiator punya kelas dan skill tree; kartu berlaku untuk seluruh roster | Campuran | Belum terverifikasi |
| Jagged Alliance 3 | Mercenary tanpa kelas; talent dan trait dipilih pemain, dibatasi | Mercenary yang tersedia diacak | Belum terverifikasi |
| Phoenix Point | 6 perk dari kelas dasar, 6 dari multiclass, 1 sampai 3 perk pribadi | Perk pribadi diacak | Belum terverifikasi |
| Wartales | Pilihan atribut dan spesialisasi per level | Pilihan pemain; acak tidak terverifikasi | Tidak tertulis |
| Final Fantasy X Sphere Grid | Satu papan untuk semua karakter; titik awal sama, langkah diatur pemain | Buatan tangan | Ya, dengan pilihan node yang sama |
| FFXII License Board | Papan karakter; kunci dibuka dengan LP | Buatan tangan | Tidak tertulis |
| Path of Exile | Satu pohon untuk semua class; titik awal berbeda per class | Buatan tangan | Ya, bila pilihan node sama |
| Grim Dawn (Devotion) | Papan bintang terpisah dari skill | Buatan tangan | Tidak tertulis |
| Xenoblade (XC2) affinity chart | Setiap Driver dan Blade punya chart sendiri; Driver punya chart kedua tersembunyi | Buatan tangan | Tidak; setiap chart unik |
| Tales of Berseria | Title per karakter membuka skill; syarat unlock berbeda per karakter | Buatan tangan | Syarat unlock berbeda |
| Salt and Sanctuary | Satu pohon bersama; playstyle diatur sebagai wilayah | Buatan tangan | Ya (pohon sama) |

## Catatan per game

### Darkest Dungeon 1
- Quirk dan trait didapat saat rekrut atau dari stres. Angka jumlah quirk, peluang, dan aturan penghapusan **belum terverifikasi**: halaman wiki (darkestdungeon.fandom.com/wiki/Quirks) menjawab 402 saat diambil.
- Pelajaran untuk Ladle & Lance: sifat dan kejadian bisa membentuk identitas karakter. Ini masuk kategori "bekas luka" yang dilarang `AGENTS.md`, jadi hanya dicatat sebagai pembanding.

### Darkest Dungeon 2 (Red Hook)
- Setiap pahlawan hanya satu per kelas (klaim dari hasil pencarian yang merangkum wawancara early access): https://store.epicgames.com/news/darkest-dungeon-2-early-access-interview (403 saat diambil, **belum terverifikasi**).
- Klaim sekunder dari forum: setiap pahlawan punya 11 skill yang mungkin, dan pemain bisa mengganti skill yang aktif. **Belum terverifikasi**.
- Wawancara PC Gamer menyebut "randomness" sebagai bagian identitas, tetapi pemain perlu bisa memahami mekanisme: https://www.pcgamer.com/interview-darkest-dungeon-2s-new-3d-look-monsters-the-narrator-and-its-surprising-aspirational-spirit (hanya cuplikan pencarian).
- Pelajaran: keacakan yang tidak bisa dibaca pemain terasa tidak adil. Pohon kita harus bisa dipahami walaupun acak.

### Battle Brothers (vanilla)
- Pemain yang memilih perk saat naik level. Devblog #80 menyebut 51 perk (dari 42), baris perk dibuka dengan jumlah poin yang sudah diinvestasikan, dan kategori offense, defense, utility sekarang boleh dicampur. Tidak ada pemilihan acak: https://battlebrothersgame.com/?p=16450 (dibuka langsung).
- Jumlah perk per level **belum terverifikasi**. Wiki fan berbahasa Prancis menyebut 50 perk dalam 7 tingkat, yang tidak cocok dengan 51 di devblog; https://battlebrothers.fandom.com/fr/wiki/Perks?oldid=1647 (sekunder).
- Pelajaran: baris dengan syarat poin yang diinvestasikan membuat pohon mudah dibaca, dan pemain memegang kontrol penuh.

### Battle Brothers Reforged (mod, bukan resmi)
- Ini sumber terkuat untuk generasi berbobot. Pembuat mod menjelaskan urutan: grup Exclusive dari latar belakang dan grup General masuk dulu. Lalu grup dirolling per kategori dengan urutan Shared, Weapon, Armor, Fighting Style. Hampir semua latar belakang mendapat dua grup Shared, dan karakter rata-rata mendapat tiga grup Weapon: https://github-wiki-see.page/m/Battle-Modders/mod-reforged/wiki/devdiary-3-dynamic-perk-trees (wiki mod, bukan resmi).
- Roll sebelumnya memengaruhi peluang roll berikutnya. Bobot persisnya tidak disebut. Tidak ada pengecekan duplikat yang disebut.
- Pelajaran: urutan roll tetap dan roll berikutnya dipengaruhi roll sebelumnya adalah cara mudah membuat variasi tanpa acak murni.

### XCOM 2: War of the Chosen
- Pernyataan resmi bahwa kumpulan kemampuan setiap prajurit diacak dan hanya sebagian yang muncul: https://xcom.com/news/xcom-2-war-of-the-chosen-soldier-bonds-and-new-skills/amp. Halaman ini mengalihkan ke https://2k.com/games/xcom/xcom-2/ dan tidak saya buka lebih jauh, jadi hanya klaim dari cuplikan.
- Jumlah kemampuan di pool per pangkat **tidak pasti**. Forum Steam menyebut 3 sampai 5 per kelas; GamePressure menyebut 2 per pangkat plus beberapa dari kelas lain: https://www.gamepressure.com/xcom2/unlocking-skills-using-ap/z8a142 (sekunder). Keduanya belum terverifikasi.
- Combat Intelligence: setiap prajurit mendapat level acak yang menentukan poin kemampuan per kenaikan pangkat: https://xcom.fandom.com/wiki/Soldier_(XCOM_2) (sekunder).
- Pelajaran: pool acak per pangkat dengan satu atribut acak (combat intelligence) adalah pola yang bisa ditiru.

### Wildermyth
- Talk GDC 2022 oleh Nate Austin tentang membuat pemain peduli pada karakter prosedural: https://gdcvault.com/play/1027614/Independent-Games-Summit-Session-Getting. Halaman ini hanya memuat abstrak; isi lengkap butuh login.
- Karakter berkembang secara prosedural sehingga setiap playthrough berbeda, dengan lapisan cerita buatan tangan dan prosedural bergantian: https://en.wikipedia.org/wiki/Wildermyth (sekunder). Pembahasan pengembangan: https://rpgcodex.net/forums/posts/7424836/ (sekunder).
- Tim mengakui bahwa mengaitkan kejadian cerita dengan kematian dan luka karakter punya efek samping yang tidak diinginkan. Ini juga masuk kategori yang dilarang untuk kita. Animasi dibuat minimal karena banyak kombinasi karakter: https://rpgcodex.net/forums/posts/7424836/ (sekunder).
- Pelajaran: lapisan buatan tangan di sekitar generasi prosedural menjaga karakter tetap bermakna, dan animasi minimal menghemat kerja seni.
- Bobot sifat dan aturan generasi **belum terverifikasi**. Halaman talk tidak memuatnya.

### Into the Breach (pilot)
- Pilot bernama mulai dengan skill unik. Pilot generik mulai tanpa skill dan mengambil dari pool yang sama saat naik level. Klaim ini datang dari thread pemain, bukan resmi, dan **belum terverifikasi**: https://steamcommunity.com/app/590380/discussions/0/2650805212055727912.
- Klaim pemain: empat pilihan skill saat naik level, batas dua kali naik level, dan skill yang sudah diambil tidak bisa diganti. **Belum terverifikasi**.
- Advanced Edition menambah empat pilot dan melipatgandakan jumlah skill dari promosi: https://kotaku.com/games/into-the-breach-advanced-edition (sekunder, dari cuplikan).
- Pelajaran: karakter bernama dengan skill awal unik, ditambah pool acak untuk yang generik, memberi identitas tanpa mengorbankan keterbacaan.

### Monster Train
- Pemain memilih satu klan utama dan satu klan sekutu, lalu deck dicampur: https://www.itechguides.com/monster-train-2-build-a-strong-first-deck-and-choose-clans/ (sekunder). Ini bukan pohon per karakter, tetapi pilihan dua lapis yang bisa menjadi pola.
- Klaim CEO Shiny Shoe bahwa tim melacak pick rate dan win rate per kombinasi klan: **belum terverifikasi** (dari ringkasan pencarian; sumber asli tidak saya buka).
- Pelajaran: pilihan dua lapis (utama plus sekunder) memberi variasi tanpa mengacak semuanya.

### Slay the Spire
- Pool rarity kartu: klaim dari forum Steam bahwa peluangnya (65-x)% common, 37% uncommon, (x-2)% rare untuk combat biasa. Dengan x=5 menjadi 60/37/3. Ini rumus pemain, **belum terverifikasi**: https://steamcommunity.com/app/646570/discussions/0/594015710347314793.
- Wiki Fandom menyebut offset yang bergeser setelah rare tidak muncul, dan reset ke -5% saat rare muncul; boss tidak terpengaruh: https://slay-the-spire.fandom.com/wiki/Card_Rewards (sekunder). Sumber lain (wiki.gg) memberi 15/30/55 tanpa konteks, jadi angka ini bertentangan dan belum jelas.
- Video Casey Yano di Game Developer tidak memuat transkrip dan tidak bisa dibaca dari halaman itu: https://gamedeveloper.com/game-platforms/watch-casey-yano-break-down-the-design-decisions-behind-i-slay-the-spire-i- (sudah dibuka).
- Pelajaran: offset pity mencegah serangkaian pilihan jelek tanpa menghilangkan keacakan.

### Hades
- Setiap simbol dewa menawarkan tiga boon untuk dipilih: https://www.pcinvasion.com/hades-guide-olympian-god-boons-skills/2/ (sekunder).
- Jumlah rarity bertentangan: satu panduan memberi empat tier (Common, Rare, Epic, Heroic), panduan lain memberi tiga: https://www.dbltap.com/posts/hades-boon-rarity-guide-to-standard-and-special-boons-01ek30qqebzt (sekunder). Bobot pemilihan **belum terverifikasi**.
- Pelajaran: tiga pilihan per titik keputusan adalah cara yang mudah dipahami pemain.

### Domina (gladiator)
- Skill tree membuka dua kelas tambahan (dual wield dan spear dan net). Kartu bonus berlaku untuk seluruh roster: https://www.pcgamer.com/managing-a-team-of-gladiators-to-crushing-defeat-in-domina (sekunder, dari cuplikan).
- Trait acak saat rekrut **belum terverifikasi**. Halaman wiki Domina tidak berhasil diakses lewat pencarian.
- Pelajaran: bonus berlaku untuk seluruh roster memberi lapisan yang tidak bergantung pada karakter.

### Jagged Alliance 3
- Desain tanpa kelas: karakter dibangun dari atribut, talent, dan trait. Halaman devdiary #4 menjawab 403, jadi klaim berikut berasal dari cuplikan: https://gamebanshee.com/94hhk (sekunder).
- Pemain bisa memilih talent atau trait, dengan batas dua (klaim forum): https://steamcommunity.com/app/1084160/discussions/0/604151850480974766 (fan, **belum terverifikasi**).
- Mercenary yang tersedia diacak di awal permainan (sekunder, sama sumber gamebanshee).
- Pelajaran: batas jumlah talent atau trait memaksa pemain memilih, sehingga setiap karakter punya identitas yang jelas.

### Phoenix Point
- Perk dari kelas dasar: 6. Dari multiclass: 6. Perk pribadi: 1 sampai 3 dan diacak untuk setiap prajurit: https://phoenixpoint.fandom.com/wiki/Soldier_Class (sekunder).
- Presentasi desain Snapshot menyebut "Origin" perk dan trait "Personality" yang acak. Tidak jelas apakah ini masuk seperti itu: https://docs.google.com/presentation/d/1xeFZfUbqXs8dv8A_2kw4IXYDfxRa2ICRQW3GpZA5Up8/htmlpresent (belum dibuka).
- Pelajaran: lapisan kelas tetap plus beberapa slot pribadi acak adalah pola yang paling dekat dengan usulan kita.

### Wartales
- Setiap naik level ada tiga pilihan atribut, salah satunya bernilai dua kali (++). Spesialisasi datang sekitar setiap dua level, dan spesialisasi pertama yang memberi skill baru mengubah judul kelas: https://progameguides.com/?p=574278 dan https://progameguides.com/?p=575025 (sekunder).
- Respec tersedia. Apakah pilihan acak **belum terverifikasi**.
- Pelajaran: pilihan atribut yang satu lebih kuat dari yang lain membuat pemain memutuskan, tanpa acak.

### Final Fantasy X Sphere Grid
- Satu papan yang sama untuk semua karakter. Produser menyebut pemain memilih upgrade dari papan: https://blog.playstation.com/2022/01/05/final-fantasy-x-and-x-2-producer-reflects-on-the-innovative-ps2-titles/ (primer, dari pihak produksi).
- Ide awal sistem tato, dengan dua kotak dibuka per level, disebut dalam artikel Polandia: https://www.ppe.pl/publicystyka/209640/final-fantasy-x--kulisy-produkcji-hitu-z-ps2.html (sekunder, belum dibuka penuh).
- Titik awal per karakter dan aturan adjacency **belum terverifikasi**: game8 dan strategywiki menjawab 403.
- Talk GDC tentang Sphere Grid **tidak ditemukan**.
- Pelajaran: satu papan bersama dengan titik awal berbeda adalah pola yang sama dengan Path of Exile dan paling murah untuk dibangun.

### FFXII License Board
- Papan berbentuk catur. Setiap kotak berisi satu kemampuan yang dibuka dengan LP atau quest: https://samurai-gamers.com/final-fantasy-12-zodiac-age-ffxii/ff12-zodiac-age-license-board/ (sekunder).
- Gambit slot berasal dari papan; dengan papan penuh karakter bisa mendapat hingga 10 perintah: https://strategywiki.org/wiki/Final_Fantasy_XII/Gambits (sekunder; dari cuplikan).
- Sumber sekunder menyebut papan ini berasal dari gaya sphere grid FFX. Itu tidak dibuktikan di sini.
- Pelajaran: papan yang digambar di layar dan bisa dibaca sekilas membantu pemain, tetapi tanpa petunjuk arah pemain kebingungan (ulasan sekunder, belum diverifikasi).

### Grim Dawn (Devotion)
- Devotion adalah lapisan terpisah dari skill. Poin maksimal 50, dan 55 setelah ekspansi Ashes of Malmouth: https://allthings.how/grim-dawn-how-to-respec-skills-attributes-and-devotion/ (sekunder).
- Respec devotion murah dan bisa dibatalkan sebelum konfirmasi. Klaim ini dari sumber pemain, **belum terverifikasi**.
- Pelajaran: lapisan kedua yang terpisah dari pohon utama membuat pohon dasar tetap sederhana, dan respec murah mengurangi rasa terjebak.

### Xenoblade Chronicles 2 (affinity chart)
- Setiap Driver punya dua chart: satu terbuka sejak bergabung, satu tersembunyi yang terbuka saat New Game Plus. Setiap Blade punya chart sendiri. Node harus dibuka berurutan: https://xenoblade.fandom.com/wiki/Affinity_Chart_(XC2) (sekunder).
- Menyelesaikan chart Blade memberi item kunci dan mengangkat trust Driver ke Rank S (sekunder, sama sumber).
- Nama developer (Monolith Soft) **belum terverifikasi** dari sumber yang saya buka.
- Pelajaran: chart per karakter yang unik dan hadiah penyelesaian memberi alasan untuk mengembangkan setiap karakter, tetapi aturan urut membuat chart panjang.

### Tales of Berseria
- Skill didapat lewat title per karakter. Title diperoleh dengan pertarungan atau cutscene, dan setiap title punya syarat sendiri: https://samurai-gamers.com/tales-of-berseria/title-list-characters-tales-berseriatob/ (sekunder).
- Syarat yang sama bisa berbeda per karakter. Contoh achievement: title Ailment butuh 200 kali terkena ailment, tetapi 70 untuk Laphicet dan 100 untuk Eizen: https://trophieshunter.com/games/tales-of-berseria-steam/achievements/a-solid-b (sekunder).
- Tidak ada Sphere Grid di Berseria menurut sumber yang saya temukan. Itu tidak dikonfirmasi langsung.
- Pelajaran: syarat unlock yang berbeda per karakter membuat setiap karakter punya tujuan sendiri, tetapi perlu tabel syarat yang jelas agar tidak membingungkan.

### Salt and Sanctuary
- Satu pohon skill bersama untuk semua karakter. Node dikelompokkan per gaya bermain: sihir, dexterity, strength, wisdom, dan hibrida di antaranya. Skill diambil dengan Black Pearls dan Gray Pearls: https://saltandsanctuary.wiki.fextralife.com/Skills (sekunder).
- Gray Pearls bisa mereset pohon menurut komentar pemain saja, **belum terverifikasi**.
- Pohon bersama dengan titik awal yang berbeda per karakter tidak ditemukan dalam sumber yang saya buka.
- Pelajaran: pengelompokan node per gaya bermain membuat pohon bersama mudah dibaca, tetapi tidak membedakan karakter sama sekali.

### Path of Exile
- Satu pohon bersama untuk semua class dengan 1.325 skill. Setiap class mulai di titik berbeda sesuai spesialisasi utamanya: https://www.pathofexile.com/passive-skill-tree (primer, dibuka langsung).
- Halaman resmi menyebut tujuh class dan titik awal. Sumber sekunder menyebut enam titik awal (Mobalytics), perbedaannya kemungkinan karena Scion dihitung atau tidak. **Jumlah pasti belum terverifikasi**.
- Respec dengan Passive Skill Refund hanya untuk perubahan kecil. Build yang sangat berbeda diarahkan ke karakter baru: https://www.pathofexile.com/passive-skill-tree (primer).
- Titik awal per class berarti seluruh pohon bisa dibaca sebagai satu peta.
- Pelajaran: satu peta dengan titik awal berbeda memberi kebebasan pindah build, dan batas respec yang jelas mengarahkan build besar ke karakter baru.

### Kelompok lain yang belum diteliti
- Tactics Ogre, Fire Emblem, FFT, dan lainnya: agent lain.
- Path of Exile 2 (rework pohon), Tales of Arise (ring dengan lima skill): belum diteliti secara memadai.

## Lima ide terkuat untuk pohon kita

1. **Roll berbobot per kategori dengan urutan tetap dan pengaruh roll sebelumnya.** Dari Battle Brothers Reforged. Variasi terjadi tanpa acak murni, dan urutan roll mudah dibuat ulang untuk tes.
2. **Satu graf bersama, titik awal berbeda per karakter.** Dari Path of Exile (primer). Hanya perlu satu peta untuk dibaca dan UI bisa dipakai ulang.
3. **Tiga pilihan acak per titik keputusan, dengan offset pity.** Dari Hades (sekunder) dan Slay the Spire (sekunder, rumus belum terverifikasi). Pemain selalu melihat pilihan yang bisa dibandingkan, dan serangkaian pilihan buruk bisa dihindari.
4. **Lapisan kelas tetap plus sedikit perk pribadi acak.** Dari Phoenix Point (sekunder). Ini paling dekat dengan Desain 1 di `skill-tree-per-karakter.md`: enam spoke tetap sebagai pembacaan, dan slot pribadi acak sebagai identitas.
5. **Chart tambahan yang terbuka setelah tujuan tertentu.** Dari Xenoblade (sekunder): setiap karakter punya chart sendiri, dan chart kedua tersembunyi memberi hadiah. Cocok sebagai lapisan lanjutan bila pohon dasar sudah stabil.

## Jebakan pohon acak

- **Build jebakan.** Acak tanpa batas bisa menghasilkan kombinasi kuat atau lemah. Ini sudah menjadi risiko di `skill-tree-per-karakter.md`. Butuh bot yang benar-benar membelanjakan poin untuk diuji. Bot sekarang belum melakukannya.
- **Pemain merasa tidak adil.** Darkest Dungeon mengakui randomness sebagai identitas. Namun sumber yang saya buka menekankan bahwa pemain harus bisa memahami mekanik. Ini sekunder dan belum terverifikasi lebih lanjut.
- **Pohon sulit dibandingkan.** Bila setiap karakter berbeda total, pemain sulit menilai karakter mana yang lebih baik. Pohon dengan spoke tetap menjaga perbandingan.
- **Respec mengubah nilai acak.** PoE membatasi respec dan mengarahkan build besar ke karakter baru. Ini perlu dipertimbangkan bila respec kita berbiaya 10 Renown.
- **Roll yang saling memengaruhi sulit diuji.** Bobot yang bergantung pada roll sebelumnya membuat kemungkinan sulit dihitung. Perlu simulasi dengan seed tetap.
- **Pengecekan duplikat tidak ada di referensi.** Battle Brothers dan Phoenix Point tidak menyebut pengecekan sidik jari. Ini aturan khusus kita dan harus diuji sendiri.

## Batasan

- Sebagian besar sumber penting menjawab 403, 402, atau 502 (Darkest Dungeon wiki, Hades wiki, game8, strategywiki, JA3 devdiary, Epic interview DD2, Subset Games, indiedb). Klaim dari sana ditandai belum terverifikasi.
- Tidak ada talk GDC yang berisi algoritma generasi yang bisa dibaca penuh. GDC Wildermyth hanya abstrak.
- Angka rarity, bobot, dan pool hampir semuanya dari sekunder atau forum. Tidak ada yang sudah diuji di game ini.
- Usulan belum divalidasi lewat simulasi keseimbangan.
