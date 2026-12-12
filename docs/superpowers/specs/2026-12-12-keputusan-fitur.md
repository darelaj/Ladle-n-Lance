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

## Detail yang masih terbuka

- **Extraction dan kekalahan** — Persentase retensi per jenis resource saat kalah, serta apakah ada jenis yang hanya tersimpan sebagian.
- **Evolusi dan threat** — Kombinasi syarat per jalur, biaya loadout, rumus threat, serta akses party Civilian ke threat tertinggi dan seluruh konten dalam satu run.
- **Revival** — Lokasi dan waktu revival, biaya, serta kondisi cedera lama saat pemulihan penuh. Aturan Fragile tetap berlaku sampai akhir run.
- **Build dan ekonomi** — Jumlah slot, batas bonus statistik, daftar mata uang dan material, serta biaya respec.
