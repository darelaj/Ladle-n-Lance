# Keputusan pengembangan fitur Ladle & Lance

12 Desember 2026 · Catatan desain untuk pengembangan berikutnya. Status implementasi ada di [PROGRESS.md](../../PROGRESS.md).

Nomor dan huruf mengikuti jawaban dalam sesi desain. Urutan huruf mempertahankan urutan pilihan. Contoh nama, angka, dan rekomendasi yang belum dipilih tetap terbuka.

## Alasan bermain ulang dan persiapan run

| No. | Pilihan | Keputusan |
| --- | --- | --- |
| 1 | ABE | Prioritas pemain berturut-turut adalah bereksperimen dengan build, menguasai taktik, lalu mengejar progres jangka panjang. |
| 2 | AD | Progres lintas run memperluas pilihan dan memberi pemain kendali atas kondisi awal run. |
| 3 | DB | Pemain bisa mengejar build lewat rute, encounter, dan reward tertentu. Pemain menentukan fondasinya lalu beradaptasi dengan pilihan acak selama run. |
| 4 | AE | Class menentukan identitas karakter. Sinergi antaranggota party menentukan strategi tim. |
| 5 | CB | Class dasar bisa berevolusi ke advanced class dan bercabang ke beberapa spesialisasi. |
| 6 | BDEF | Akses evolusi melibatkan pencapaian spesifik, encounter khusus, mastery lintas run, dan kebiasaan bertindak dalam combat. |
| 7 | DE | Hanya karakter yang sudah menguasai advanced class tertentu yang boleh memulai run dengan class itu. Pilihannya dibatasi oleh loadout awal. |
| 8 | DB | Kekuatan party awal memengaruhi threat. Pemain membagi anggaran poin untuk menentukan keuntungan awal. |

## Threat dan imbalan

| No. | Pilihan | Keputusan |
| --- | --- | --- |
| 9 | CDF | Threat yang lebih tinggi membuat komposisi musuh lebih kompleks, membuka mekanik musuh baru, dan meningkatkan peluang bertemu elite serta miniboss. |
| 10 | CEF | Threat tinggi memberi akses ke konten eksklusif, lebih banyak kesempatan evolusi, dan penghargaan prestise seperti kosmetik atau pencapaian. |
| 11 | BDEF | Threat mengikuti kekuatan party, jalur yang dipilih, konsekuensi keputusan atau tindakan, dan kemajuan perjalanan. |
| 12 | CD | Hanya komponen threat dari kekuatan party yang bisa turun saat party melemah. Kenaikan dari perjalanan dan keputusan tetap berlaku selama run. Event atau encounter bisa memberi peluang pemulihan. |

## Tumbang, revival, dan cedera

| No. | Pilihan | Keputusan |
| --- | --- | --- |
| 13 | DAEF | Anggota party bisa menolong karakter yang berstatus Downed dalam batas giliran. Jika gagal, karakter absen hingga akhir run kecuali dihidupkan kembali. Pemain juga bisa merekrut pengganti. |
| 14 | BF | Revival memakai item langka atau resource lintas run. |
| 15 | D | Item langka menghidupkan karakter dengan penalti. Resource lintas run memberi pemulihan penuh. |
| 16 | DF | Revival dengan item langka memberi satu cedera acak dan status Fragile. Jika tumbang lagi, karakter langsung gugur tanpa fase Downed. |
| 17 | BC | Cedera berkaitan dengan bagian tubuh dan mengubah mekanik permainan karakter. |
| 18 | AEF | Cedera bisa timbul dari revival dengan item langka, kemampuan musuh tertentu, atau konsekuensi event. |
| 19 | BCDG | Pengobatan tersedia lewat item medis, class spesialis, encounter khusus, atau mengistirahatkan karakter di cadangan selama beberapa encounter. |
| 20 | A | Fragile bertahan hingga akhir run meskipun cedera sudah sembuh. |
| 21 | E | Setiap karakter bisa dihidupkan kembali maksimal dua kali per run. Jika gugur lagi setelah itu, karakter absen hingga run berakhir. |

## Evolusi, skill, dan pewarisan

| No. | Pilihan | Keputusan |
| --- | --- | --- |
| 22 | CD | Di luar Civilian, jalur evolusi memiliki maksimal empat tier, dari Base ke Advanced, Master, lalu Legendary. Panjang jalur bisa berbeda antarclass. |
| 23 | CDE | Tier lebih tinggi memperkuat spesialisasi sekaligus memperbesar kelemahan. Jalur dengan panjang berbeda ditargetkan punya potensi akhir setara. Legendary menjadi pengecualian dengan kekuatan istimewa dan syarat yang sangat sulit. |
| 24 | CE | Skill tertentu berevolusi mengikuti jalur class. Setiap tier membuka tree sendiri dan tree lama tetap bisa dikembangkan. |
| 25 | BF | Jumlah slot skill aktif tetap. Skill inti class selalu tersedia dan pemain mengisi slot fleksibel. Loadout hanya bisa diganti di camp. |
| 26 | EF | Passive bawaan class selalu terpasang, ditambah slot passive pilihan. Efek tertentu hanya aktif jika syarat taktisnya terpenuhi. |
| 27 | EF | Menguasai satu class membuka satu skill warisan khusus yang hanya bisa digunakan class kompatibel. |
| 28 | CB | Pewarisan membutuhkan kecocokan tag mekanik dan atribut minimum karakter. |
| 29 | AF | Syarat kompatibilitas wajib dipenuhi. Node universal tree bisa memperluas kompatibilitas. Gear tidak bisa dipakai untuk melewati syarat. |

## Universal tree

| No. | Pilihan | Keputusan |
| --- | --- | --- |
| 30 | ABCEGF | Node mencakup atribut, kompatibilitas, mekanik universal, interaksi dengan lingkungan dan benda, keuntungan party, serta keystone yang mengubah mekanik dengan konsekuensi tertentu. |
| 31 | DFBC | Tiap karakter punya tree radial unik dengan cabang yang saling terhubung. Pencapaian atau tindakan tertentu mengungkap node tersembunyi. |
| 32 | AEF | Poin bisa terus dikumpulkan tanpa batas. Semua node yang tidak saling mengunci bisa diaktifkan. Mastery class tertentu memperluas tree. Respec membutuhkan resource. |
| 33 | ADE | Eksklusivitas berlaku pada keystone, mekanik yang bertentangan, dan aturan unik tiap karakter. Respec bisa membatalkan pilihan eksklusif dan membuka kembali cabang yang terkunci. |

## Ekonomi dan akhir run

| No. | Pilihan | Keputusan |
| --- | --- | --- |
| 34 | BE | Ada beberapa mata uang dengan fungsi berbeda serta material langka dari boss, elite, dan encounter khusus. |
| 35 | BDE | Saat kalah, pemain mempertahankan sebagian hasil sesuai jenis resource. Mata uang biasa tetap tersimpan dan material langka hilang. Pemain bisa mengakhiri run secara sukarela lewat extraction untuk mengamankan seluruh hasil. |
| 36 | CDE | Ada tiga jalur extraction: lokasi khusus, setelah mengalahkan boss area, atau menggunakan consumable langka sekali pakai. |
| 37 | A | Ketiga jalur extraction berdiri sendiri. Salah satunya cukup untuk mengakhiri run. |
| 38 | C | Consumable extraction hanya bisa digunakan setelah menang combat dan sebelum memilih node rute berikutnya. |

## Pendalaman sistem dan aturan detail

| No. | Topik | Keputusan |
| --- | --- | --- |
| 39 | Kategori mata uang dan resource | Terdapat 3 kategori utama: Run Coins (hanya untuk belanja dalam run, habis saat run berakhir), Meta Currency biasa (1 jenis utama untuk layanan meta, revival penuh, dan respec, di luar Universal Points & Class Points), serta Rare Materials (dari boss, elite/miniboss, dan encounter khusus). |
| 40 | Retensi saat kalah vs extraction | Saat kalah tanpa extraction, pemain mempertahankan 50% Meta Currency biasa yang dikumpulkan di run itu, 0% Rare Materials, dan 100% progres karakter (mastery, discovery class, Universal Points). Extraction mengamankan 100% Meta Currency biasa, 100% Rare Materials, dan 100% progres karakter (Run Coins tetap hanya berlaku dalam run). |
| 41 | Lokasi dan waktu revival | Revival hanya dilakukan di luar combat, tersedia di Camp atau Shop. Layanan revive di Shop memakai item revival langka atau resource lintas-run, menggantikan biaya Run Coins. |
| 42 | Biaya revival penuh | Revival pemulihan penuh memakai Meta Currency biasa dengan biaya meningkat pada revival kedua untuk karakter yang sama dalam satu run (misal 2x lipat; batas tetap maksimal 2x per karakter per run per #21). |
| 43 | Cedera lama saat revival penuh | Revival pemulihan penuh menyembuhkan semua cedera lama karakter sekaligus dan tidak menambah cedera atau Fragile baru. Jika karakter sudah memiliki Fragile dari revival item langka sebelumnya, Fragile tetap bertahan hingga akhir run (#20). |
| 44 | Mekanik fase Downed | Fase Downed di combat berlangsung selama 2 giliran party. Kawan di petak bersebelahan memakai aksi Help untuk membangunkan karakter dengan sebagian HP (~30%). Jika combat dimenangkan sebelum batas giliran habis, karakter Downed otomatis tertolong; jika batas habis atau didorong ke void, karakter langsung gugur. |
| 45 | Kombinasi syarat evolusi per tier | Evolusi mengikuti template bertingkat per tier: Civilian ke Base (kebiasaan combat), Base ke Advanced (kebiasaan combat + progres tree Base), Advanced ke Master (mastery lintas-run + encounter khusus), Master ke Legendary (mastery lintas-run + pencapaian spesifik berat + encounter khusus di Threat tinggi). |
| 46 | Anggaran poin loadout awal | Pemain mendapat anggaran poin loadout gratis di awal setiap run (mulai dari misal 6 poin, dapat diperluas lewat progres meta) untuk memilih start class per karakter yang sudah dikuasai (Base 1, Advanced 2, Master 4; Legendary boleh dipilih dengan biaya poin sangat besar hingga menghabiskan hampir seluruh anggaran dan langsung memicu Threat awal tinggi), gear awal, serta consumable awal (termasuk item extraction/revival). Makin banyak poin dipakai, makin tinggi Threat awal. |
| 47 | Rumus dan skala Threat | Threat memakai skala angka bulat kecil (0–20) yang dibagi ke 5 Tier Threat (Low hingga Extreme), ditampilkan terbuka sebagai penjumlahan 2 komponen: Party Power (dinamis, naik-turun dari tier class, gear, relic, anggota gugur/cedera) dan Journey & Choices (akumulatif dari kemajuan area, rute berisiko, serta keputusan event). |
| 48 | Akses party Civilian ke Threat tertinggi | Party yang memulai run sebagai Civilian (tanpa loadout awal) tetap bisa mencapai Tier 5 (Extreme) dan mengakses seluruh kontennya dalam satu run dengan aktif mengambil rute berisiko/elite, pilihan event penambah Threat, dan/atau berevolusi di tengah run. Loadout awal tinggi hanya mempercepat akses ke Threat tinggi sejak Area 1–2. |
| 49 | Slot skill aktif, passive, dan warisan | Loadout combat karakter memiliki slot tetap: skill inti class (1–2) selalu aktif + 3 slot fleksibel + 1 slot khusus skill Warisan (diubah hanya di Camp per #25); passive bawaan class selalu terpasang + 2 slot passive pilihan. |
| 50 | Batas bonus statistik | Diterapkan dua lapis batas: bonus stat permanen dari Universal Tree memiliki hard cap ketat agar tidak mematahkan taktik grid (node ekspansi difokuskan pada mekanik, kompatibilitas, dan keystone per #30), sementara bonus dalam-run (class, gear, relic) boleh melampaui batas permanen hingga batas aman absolut untuk grid 12–16 petak (misal `move <= 8`, `masteryWins >= 1`). |
| 51 | Daftar dan fungsi Rare Materials serta sumber consumable langka | Rare Materials terdiri dari 3 jenis berdasarkan sumbernya: Boss Core (perluasan anggaran loadout awal & upgrade permanen markas/roster), Elite Crest (membuka resep/akses evolusi lanjutan & menukar stok item langka), dan Curio Essence (membuka node tersembunyi/keystone khusus & kosmetik prestise). Di dalam run, item extraction dan revival langka bisa didapat dari Shop (stok sangat terbatas), Treasure/Event khusus, atau drop Elite/Boss. |
| 52 | Biaya dan aturan Respec Universal Tree | Respec dilakukan di layar persiapan (antar-run) dengan biaya tetap Meta Currency biasa untuk reset penuh Universal Tree satu karakter. Seluruh Universal Points dikembalikan, pilihan eksklusif/keystone terbuka lagi, dan node tersembunyi maupun ekspansi dari mastery yang sudah pernah terbuka tetap terbuka. |

## Detail yang masih terbuka

- **Penamaan dan angka penyeimbangan** — Nama final Inggris di dalam game untuk Meta Currency biasa dan 3 Rare Materials, nilai nominal biaya (revival ke-1/ke-2, respec, harga item langka di Shop), nilai pasti hard cap per stat di Universal Tree dan batas absolut, serta bobot rinci tiap komponen dalam skala Threat 0–20.
- **Katalog konten** — Daftar cedera bagian tubuh (#17), detail jalur class Advanced/Master/Legendary tiap class, serta peta node radial unik per karakter (#31).
