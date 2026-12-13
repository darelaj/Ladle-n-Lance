# Riset dan rencana overhaul

13 Desember 2026 · **Disetujui pemilik** ("saya percayakan kepada anda berdasarkan riset"). Urutan dari pemilik: UI → map dan combat → class → skill tree, dikerjakan satu per satu.

## Keputusan

**Sebagian sudah diganti pada 14 Desember:** panjang run, urutan fase, model combat (peluang kena, tanpa niat musuh), dan aturan gugur. Lihat [keputusan overhaul](2026-12-14-keputusan-overhaul.md) sebelum memakai dokumen ini.

Pertanyaan 1–5 diputuskan sesuai usulan.

| No. | Pertanyaan | Keputusan | Berlaku mulai |
| --- | --- | --- | --- |
| 1 | Combat mau seberapa mirip Fire Emblem? Sekarang semua serangan pasti kena dan niat musuh terlihat. | **Tetap pasti kena, tambah serangan balik dan Break.** Pilihan lain ada di [Fase 2](#fase-2-map-dan-combat). | Fase 2 |
| 2 | Boleh musuh punya tipe (Armored, Flying, dan seterusnya)? Ini dekat dengan "Musuh ber-class", yang dilarang di `AGENTS.md`. | Ya, tipe saja: ini pengecualian yang diizinkan dari larangan di `AGENTS.md`. Musuh tidak mendapat class tree. Ikatan (support) tetap ditunda. | Fase 2 |
| 3 | Ukuran peta 12/14/16 dulu Anda yang tentukan. Tetap? | Tetap. Yang diubah jarak awal kedua pihak. Peta dikecilkan hanya kalau itu belum cukup. | Fase 2 |
| 4 | Boleh poin class dikembalikan saat ganti class? Sekarang ganti class menghapus semua skill dan poin. | Ya. Tanpa ini, ganti class di tengah run hampir selalu merugikan, padahal itu inti serunya class Fire Emblem. | Fase 3 |
| 5 | Boleh isi skill dirombak, termasuk katalog evolusi yang baru disetujui? | Ya. Nama, jalur, dan syarat evolusi tetap. Yang berubah efek skill-nya. | Fase 4 |
| 6 | Seni baru dari mana? Kuota PixelLab trial tinggal 2,75 generation dan kreditnya $0. | Fase 1 tidak butuh PixelLab. Akun dan kuotanya diurus pemilik sendiri. | Fase 2 |

## Kondisi game sekarang

Diukur dari kode dan dari game yang dijalankan di 1440x810. Angka tempo berasal dari bot sederhana (40 run, 379 pertarungan), jadi bacalah sebagai petunjuk, bukan rasa bermain manusia.

| Bagian | Temuan | Akibat |
| --- | --- | --- |
| Skill | Di **29 dari 36 cabang**, skill kedua hanya versi lebih besar dari yang pertama. | Cabang terasa seperti jalan lurus. |
| Skill | **48 dari 95** skill aktif class dasar (di luar skill inti) kalah mutlak oleh skill lain yang bisa dimiliki bersamaan: jenis sama, semua angkanya sama atau lebih kecil. | Separuh skill tidak layak dibawa lagi setelah skill berikutnya dipelajari, padahal slot fleksibel cuma 3. |
| Skill | Dari 266 skill (termasuk milik wujud evolusi), **tidak ada yang berbentuk area**. Semua membidik satu petak. Damage ke banyak unit hanya datang dari medan: tong meledak dan api yang merambat di petak licin. | Tanpa tong atau petak licin, posisi musuh yang bergerombol tidak penting. |
| Passive | 34 dari 69 passive hanya menambah HP, Move, atau Damage. | Tidak mengubah cara bermain. |
| Tempo | Musuh terdekat rata-rata 12, 14, dan 16 langkah di peta 12, 14, dan 16. Party jalan 4, musuh umumnya 3. | Damage pertama hampir selalu baru terjadi di giliran 2 atau 3. |
| Tempo | Satu pertarungan rata-rata 8,8 giliran, dan 32% giliran unit lewat tanpa aksi. | Bertentangan dengan `spec.md`, yang ingin menghindari giliran yang terasa lama. |
| Musuh | Semua musuh, termasuk boss, mengincar unit terdekat. Satu-satunya perbedaan: pelempar berdiri sejauh mungkin dari sasarannya. | Musuh lebih banyak berbeda angka daripada berbeda masalah. |
| Musuh | Musuh mengunci **petak**, bukan unit, di awal giliran party. Unit yang pindah dari petak itu selalu lolos, dan kawan yang masuk ke sana yang terkena. | Serangan musuh mudah dihindari, jadi jangkauan musuh gaya Fire Emblem belum berarti. |
| Tujuan | Ke-30 encounter dimenangkan dengan cara sama: habisi semua musuh. | Peta yang berbeda tetap dimainkan sama. |
| Papan | Panah niat merah melintasi seluruh peta sejak giliran 1, walau musuhnya belum bisa mencapai siapa pun. | Ancaman nyata tertutup garis yang belum berarti. |
| Papan | Tidak ada tampilan jangkauan musuh dan tidak ada tombol batal gerak. | Pemain menghitung petak sendiri, dan salah klik tidak bisa diperbaiki. |
| Camp | Satu halaman setinggi 1.624 px di layar 810 px, dengan 30 tombol dan sekitar 300 kata. Teks terkecil 12 px. | Party, gear, class, evolusi, dan skill bertumpuk. Pohon skill ada di paling bawah. |
| Judul | Loadout awal, data karakter, dan pohon universal dalam satu halaman gulir. | Pemain baru langsung melihat sistem paling rumit. |
| Muat | Masuk combat mengunduh atlas kedelapan suasana (sekitar 12 MB), padahal satu pertarungan memakai satu. Tidak ada layar memuat. | Layar hitam saat menunggu. Lamanya belum diukur dengan benar. |
| Teks | Game menyuruh menaruh unit di petak biru ("Drop on a blue tile"), tetapi petaknya ungu. | Petunjuk salah. |

**Yang sudah bagus dan dipertahankan:** seni papan dan karakter, pratinjau hasil aksi yang akurat, dorong/tarik/jatuh, reaksi medan, fase menata posisi, dan progres class lewat kebiasaan bertarung. Hal terakhir ini ciri khas yang tidak ada di kelima referensi.

## Pelajaran dari referensi

Tanda ◦ berarti hanya terbaca dari ringkasan pencarian, bukan halaman aslinya.

| Game | Yang diambil | Yang tidak diambil |
| --- | --- | --- |
| **Fire Emblem Engage** | [Break](https://fireemblemwiki.org/wiki/Break): menang tipe membuat lawan tidak bisa membalas. [Tipe class](https://www.ginx.tv/en/unit-types) dengan satu keistimewaan masing-masing. [Forecast](https://www.fireemblemwiki.org/wiki/Combat_forecast) dengan urutan serangan dan tanda mematikan. [Garis ancaman](https://www.slashgear.com/1195513/fire-emblem-engage-review-engaging-where-it-counts)◦ saat unit dipindah ke area bahaya. | Markas penuh subsistem; [RPG Site](https://www.rpgsite.net/review/13676-fire-emblem-engage-review) mengkritiknya. |
| **Fire Emblem Three Houses** | [Syarat class](https://fireemblemwiki.org/wiki/Promotion) yang jelas dan naik bertahap. | Ujian dengan peluang gagal. Di roguelite pendek itu hanya terasa sial. |
| **Fire Emblem Fortune's Weave** (September 2026) | [Segitiga senjata dihapus](https://fireemblemwiki.org/wiki/Weapon_triangle) dan diganti [kelebihan per senjata](https://www.rpgsite.net/review/21412-fire-emblem-fortunes-weave-review), misalnya tombak kuat lawan kavaleri. [Passive hasil mastery](https://allthings.how/fire-emblem-fortune-s-weave-class-guide-all-tiers-and-masteries/) terbawa ke class lain. | Panjangnya. Reviewer yang sama merasa kelelahan di akhir. |
| **FF Tactics** | [Pohon job di dalam game](https://cogconnected.com/review/final-fantasy-tactics-the-ivalice-chronicles-review/), percepatan animasi, dan tampilan dari atas. | Daftar harga skill yang panjang. Urutan giliran per unit juga tidak perlu, karena game ini bergiliran per pihak seperti Fire Emblem. |
| **Triangle Strategy** | [Serangan jepit](https://www.nintendo.com/en-ca/whatsnew/tips-for-getting-started-with-triangle-strategy/): kawan di sisi seberang ikut memukul. [Node berpasangan](https://www.rpgfan.com/review/triangle-strategy): pilih salah satu. Reaksi elemen. | Class tetap per karakter; kurangnya kustomisasi [jadi keluhan](https://butwhytho.net/2022/03/07/review-triangle-strategy-is-a-love-letter-to-classic-tactical-rpgs-switch)◦. Papan yang kurang jelas terbaca, [satu-satunya kekurangan](https://www.rpgfan.com/review/triangle-strategy) menurut RPGFan. |
| **Metal Slug Tactics** | Bergerak itu menguntungkan: [Dodge](https://www.thegamer.com/metal-slug-tactics-dodge-cover-explained-guide/) tampil sebagai angka perisai di unit. Tombol [Undo](https://www.pcgamer.com/games/strategy/metal-slug-tactics-review/)◦ dipuji. | Tiga sumber daya sekaligus. Pemain mengeluhkan kurva belajarnya◦. |
| **Sword of Convallaria** | Benda peta yang bisa dipakai: [tong, batu besar, dan dorong ke jurang](https://www.pocketgamer.com/sword-of-convallaria/review/). | Gacha, energi, dan misi ulang untuk naik stat. |
| **Into the Breach** (pembanding UI) | Prinsip pembuatnya: [korbankan ide keren demi kejelasan](https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-). Skill dijelaskan dengan animasi kecil, bukan teks. | – |

**Kesimpulannya:** Fire Emblem unggul di class dan duel yang mudah dibaca. Game ini unggul di medan dan dorongan. Arah terbaik bukan menyalin angka Fire Emblem, melainkan membuat **posisi dan medan menjadi cara memenangkan duel**.

## Fase 1: UI

**Tujuan:** pemain tahu apa yang akan terjadi sebelum menekan tombol, dan tiap layar menjawab satu pertanyaan. Aturan combat tidak berubah di fase ini.

```text
┌ Turn 3 · Back Alley ┐                                       [Speed] [Menu]
│ Goal: defeat all    │
└─────────────────────┘
 Rita   ▓▓▓▓░ ●●                  ( papan )                 ┌ Brick floor ─┐
 Bessie ▓▓▓▓▓ ●○                                            │ Height 2     │
 Jasper ▓▓░░░ ○○                                            └──────────────┘
                  ┌────────── Tenderize ───────────┐
                  │ RITA              THUG 16 → 11 │
┌ Rita ─────────┐ │ Hit 3 (height +1) · Slam 2     │
│ Butcher       │ │ Pushed 1 tile into a wall      │     ┌──────────────┐
│ HP 10/12      │ └────────────────────────────────┘     │ Undo  End turn│
└───────────────┘   [1 Attack] [2 Cleave] [3 Tenderize]  └──────────────┘
```

Angka di gambar hanya contoh. Sisi kiri forecast baru berisi HP penyerang di Fase 2, bila serangan balik disetujui.

| Task | Isi | Referensi |
| --- | --- | --- |
| 1.1 Memuat | Muat hanya atlas suasana yang dipakai, tambah layar memuat, dan perbaiki teks petak biru. | – |
| 1.2 Ancaman | Serangan yang benar-benar akan kena giliran ini ditandai merah beserta damage-nya; niat yang tidak sampai dibuat samar. Menyorot satu musuh menampilkan jangkauannya. | Into the Breach, Triangle Strategy |
| 1.3 Forecast | Panel dua sisi: HP sebelum dan sesudah, rincian damage, dan tanda mematikan. Datanya sudah ada di `previewAct`. | Fire Emblem |
| 1.4 Batal gerak | Undo selama unit itu belum beraksi. Aman, karena gerak tidak membuka informasi baru. | Metal Slug Tactics |
| 1.5 HUD combat | Susunan di atas: bilah aksi di bawah, info petak di kanan, semua aksi tampil (yang tidak bisa dipakai redup beserta alasannya), dan tombol percepat animasi. | FF Tactics |
| 1.6 Camp | Empat tab: **Party, Gear, Class, Skills**. Tiap tab muat satu layar tanpa gulir di 1440x810. Class terkunci hanya tampil di tab Class. | Persiapan Fire Emblem |
| 1.7 Judul dan peta | Layar judul tinggal lanjut, run baru, dan kru. Loadout awal dan pohon universal punya layar sendiri. Peta rute menampilkan musuh dan hadiah tanpa harus menyorot. | – |

**Selesai bila:** jangkauan musuh terbaca tanpa menghitung petak, tidak ada layar utama yang perlu digulir di 1440x810, teks minimal 14 px, dan semua layar tetap bisa dipakai di jendela sempit.

Saya sarankan mulai dari 1.1 dan 1.2, karena dampaknya paling besar untuk pekerjaan paling kecil.

## Fase 2: Map dan combat

### Pilihan model combat (pertanyaan 1)

| Pilihan | Isi | Untung | Rugi |
| --- | --- | --- | --- |
| **A. Pasti kena + balasan + Break (usulan)** | Lawan yang selamat dan bisa menjangkau akan membalas. Membuatnya Broken mencegah balasan. | Duel terasa Fire Emblem, semua hasil tetap bisa direncanakan, dan dorongan makin penting. | Damage musuh harus disetel ulang. |
| B. Fire Emblem penuh | Tambah peluang kena, critical, dan serangan ganda dari selisih Speed. | Paling mirip aslinya. | Dorongan yang meleset merusak rencana, dan niat musuh tidak lagi bisa dipercaya. |
| C. Aturan tetap | Hanya peta, tujuan, dan musuh yang berubah. | Paling murah. | Duel tetap datar: memukul lebih dulu tidak pernah berisiko. |

**Aturan Break yang saya usulkan:** musuh menjadi Broken bila dibenturkan ke dinding, jatuh, terpeleset, atau diserang tipe yang unggul atasnya. Musuh Broken tidak bisa membalas sampai gilirannya berikutnya. Jadi medan menggantikan segitiga senjata.

| Task | Isi |
| --- | --- |
| 2.0 Sasaran musuh | Usulan, dikonfirmasi saat Fase 2: niat mengunci **unit**, bukan petak. Niatnya tetap terlihat, tetapi menghindar berarti keluar dari jangkauan atau menggeser musuhnya. Baru di sini tombol Danger (semua jangkauan musuh, seperti Fire Emblem) berguna. |
| 2.1 Tempo | Jarak awal menjadi 7–9 langkah supaya kontak terjadi di giliran 1 atau 2. |
| 2.2 Perilaku musuh | Pelempar tetap menjaga jarak. Tambah tiga perilaku: pemburu (mengincar yang paling lemah), penjaga (diam sampai didekati), dan pelindung (berdiri di dekat kawannya). Ditampilkan sebagai ikon di unit. |
| 2.3 Balasan dan Break | Sesuai jawaban pertanyaan 1, langsung tampil di forecast. |
| 2.4 Tipe musuh | Infantry, Armored, Beast, Ranged, Flying, masing-masing lemah terhadap satu tag class (misalnya Armored lemah terhadap Heavy). Memakai musuh yang sudah ada, tanpa seni baru. |
| 2.5 Jepit | Kawan di sisi seberang sasaran menambah damage. Ini satu-satunya aturan kerja sama, supaya mudah diingat. |
| 2.6 Tujuan | Tambahan: kalahkan pemimpin, bertahan N giliran, capai pintu keluar, selamatkan warga. Bala bantuan selalu diberi tanda satu giliran sebelumnya. |
| 2.7 Peta | Inti buatan tangan per suasana di dalam peta acak, ditambah sekeliling dan tembok per suasana: lihat [desain peta](2026-12-13-map-design.md). |
| 2.8 Penyeimbangan | Bot diajari membaca balasan, dorongan, dan tujuan, lalu angka disetel ulang. |
| 2.9 Level musuh | Musuh naik level mengikuti kemajuan run, dikerjakan bersama level karakter dari [desain class](2026-12-13-class-mastery-design.md). |

**Selesai bila:** pada bot yang sama, kontak pertama paling lambat giliran 2, rata-rata 5–6 giliran per pertarungan, dan giliran tanpa aksi di bawah 15%.

## Fase 3: Class

**Prioritas pemilik:** class system ala Fire Emblem adalah bagian yang paling diminati (13 Desember 2026). Saat fase ini direncanakan, bandingkan lagi tiap usulan di bawah dengan Fire Emblem.

Empat tier, dua cabang, syarat kebiasaan, dan skill warisan **tetap**. Fondasinya sudah dekat dengan Fire Emblem. Yang kurang adalah identitas sejak class dasar, karena sekarang aturan unik baru muncul di Legendary.

| Tipe | Class | Keistimewaan |
| --- | --- | --- |
| Vanguard | Civilian, Butcher | Jepit (2.5) aktif dari sisi mana pun di sebelah sasaran, bukan hanya seberang. |
| Armored | Smith, Mech, Juggernaut | Tidak bisa dibuat Broken dan terdorong lebih pendek. |
| Swift | Courier | Boleh memakai sisa langkah setelah beraksi. |
| Ranger | Fisherman, Android | Tidak terkena penalti menyerang dari bawah. |
| Fixer | Janitor, Plumber | Kebal petak licin, air, dan kotor, serta untung saat berdiri di atasnya. |
| Support | Baker, Apothecary | Bisa menolong kawan Downed dari jarak 2. |

| Task | Isi |
| --- | --- |
| 3.1 Tipe class | Enam tipe di atas, terlihat sebagai ikon di semua layar. Ini daftar terpisah dari lima tipe musuh (2.4). Tabel siapa unggul atas siapa ditetapkan di 2.4 dan memakai tag class yang sudah ada. |
| 3.2 Ciri khas | Satu aturan kecil per class dasar. Coba tiga dulu: Butcher, Courier, Plumber. |
| 3.3 Ganti class | Poin dikembalikan penuh (pertanyaan 4). |
| 3.4 Layar class | Peta semua class dan jalurnya, syarat yang sudah dan belum terpenuhi, serta perbandingan stat sebelum dan sesudah. |
| 3.5 Momen promosi | Layar khusus saat berevolusi: wujud baru, perubahan stat, dan skill baru. |

**Tidak saya usulkan:** level karakter dan kenaikan stat acak. Keduanya menambah grinding di run yang hanya 45–60 menit.

## Fase 4: Skill tree

**Aturan utama:** skill baru harus membuka cara bermain baru. Kalau hanya lebih besar, ia menjadi peningkatan skill lama di slot yang sama.

| Task | Isi |
| --- | --- |
| 4.1 Bentuk dan efek baru | Garis, kerucut, silang, dan ledakan. Efek baru: terjang, tukar posisi, lompat, lindungi kawan, dan petak yang aktif giliran depan. |
| 4.2 Pohon baru | Contoh cabang: **Hook** → pilih satu: **Trawl** (tarik semua musuh segaris) atau **Gaff** (tarik, lalu Broken). Bukan sekadar jarak +2. |
| 4.3 Tiga class dulu | Butcher, Courier, dan Plumber dirombak penuh. Sembilan sisanya menyusul setelah terasa enak. |
| 4.4 Bentuk evolusi | Katalog 42 wujud disesuaikan efeknya. Nama dan syarat tetap. |
| 4.5 Layar pohon | Pratinjau kecil di papan yang bergerak saat node disorot, dan tanda jelas untuk pilihan yang menutup cabang lain. |
| 4.6 Pohon universal | Node penambah angka diganti bertahap. Batas stat (#50) tetap. |

**Selesai bila:** tidak ada skill yang kalah mutlak oleh skill lain yang bisa dimiliki bersamaan (dijaga tes, skill inti dikecualikan), dan tiap class punya minimal satu skill yang mengenai lebih dari satu petak.

## Aturan yang berlaku di semua fase

- **Save tetap bisa dimuat.** `SAVE_VERSION` tidak dinaikkan. Id class, skill, dan wujud tidak dihapus atau diurutkan ulang, karena save yang memuat class atau skill tidak dikenal akan dianggap rusak dan direset.
- **Aturan game tetap di `src/core`** tanpa Phaser, dan semua angka di `balance.ts`.
- **Keputusan 1–52 tetap berlaku.** Yang dibuka lagi hanya ganti class (aturan `spec.md`) dan efek skill di katalog evolusi.
- **Bot ikut diperbarui** tiap kali aturan combat berubah. `sim.test` mensyaratkan bot menang antara 5% dan 95%.
- **Mekanik baru membawa UI-nya sendiri.** Fase 1 menyiapkan tempatnya, misalnya panel forecast, jadi UI tidak perlu dirombak dua kali.
- Satu sesi satu task, dengan rencana rinci ditulis di awal tiap fase.

## Alat dan aset

Tidak ada yang perlu dipasang untuk memulai Fase 1.

| Kebutuhan | Pilihan | Status |
| --- | --- | --- |
| Bingkai dan tombol | CSS yang sudah ada, atau [Kenney Fantasy UI Borders](https://kenney-assets.itch.io/fantasy-ui-borders) (CC0) | Dicoba di 1.5 |
| Ikon skill, tipe, dan status | [game-icons.net](https://game-icons.net/about.html) (CC BY 3.0, wajib mencantumkan pembuat) atau `pixel-art-studio` yang sudah terpasang | Dipilih di 1.5 |
| Animasi serang, kena, dan jatuh | PixelLab; perlu langganan | Harganya tidak berhasil saya pastikan. Cek di situs resminya. |
| Skill UI game | `game-ui-ux` dari [awesome-gamedev-agent-skills](https://claudemarketplaces.com/skills/gamedev-skills/awesome-gamedev-agent-skills/phaser-core) | Kandidat. Isinya harus dibaca dulu, dan dukungan Phaser 4-nya belum jelas. |

## Yang belum terverifikasi

Beberapa situs menolak dibuka, jadi hal berikut **tidak** dipakai sebagai dasar usulan: rumus damage Fire Emblem, jumlah slot skill FF Tactics, rumus Dodge dan Adrenaline Metal Slug Tactics, serta nama role dan cabang skill Sword of Convallaria. Angka tempo dari bot juga perlu dibandingkan dengan satu run yang Anda mainkan sendiri.
