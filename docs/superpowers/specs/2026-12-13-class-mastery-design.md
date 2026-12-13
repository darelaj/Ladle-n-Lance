# Desain class: promosi, ganti class, dan skill mastery

13 Desember 2026 · **Menunggu persetujuan pemilik.** Ini rancangan Fase 3 dari [overhaul](2026-12-13-riset-dan-rencana-overhaul.md). Belum ada kode yang diubah.

## Maksud

Kata pemilik: yang paling disukai dari Fire Emblem adalah **promosi dan ganti class untuk meracik skill antar class**, dan **class yang unik**: cara bermain, skill, dan mekaniknya berubah sesuai class.

Sekarang keduanya saling meniadakan. Ganti class menghapus skill, poin, dan promosi. Yang bisa dibawa hanya satu skill warisan, dari class yang sudah dikuasai lintas run, ke class yang tag dan atributnya cocok.

## Tujuan, bukan tujuan, anti-tujuan

| | Isi |
| --- | --- |
| Tujuan | Dalam satu run, satu karakter bisa melewati 2–4 class dan membawa sesuatu dari tiap class. |
| Tujuan | Dua karakter di class yang sama bisa bermain berbeda karena skill yang dibawanya. |
| Tujuan | Berada di sebuah class tetap terasa lain dari sekadar membawa skill-nya. |
| Bukan tujuan | Level karakter, kenaikan stat acak, grinding pertarungan ulang, class baru. |
| Anti-tujuan | Semua karakter berujung memakai tiga skill yang sama. |
| Anti-tujuan | Ganti class terasa seperti hukuman. |

## Pendekatan yang dipertimbangkan

| Cara | Isi | Untung | Rugi |
| --- | --- | --- | --- |
| A. Semua dibawa (mirip Awakening) | Semua skill yang dipelajari bisa dipasang di class mana pun | Racikan paling bebas | Class terasa mirip |
| **B. Skill mastery (dipilih pemilik)** | Tiap class memberi satu-dua skill yang ikut ke mana pun | Meracik terasa, identitas class kuat | Pilihan lebih sedikit dari A |
| C. Class kedua (mirip FF Tactics) | Skill satu class lain dipasang sebagai paket | Paling mudah dipahami | Kurang bisa diracik |

## Aturan

### 1. Ganti class tidak menghapus apa pun

- Di camp, kecuali camp pertama, ke class yang sudah ditemukan. Gratis.
- Tiap class menyimpan sendiri skill yang dipelajari, loadout, poin, dan promosinya selama run. Kembali ke class itu, semuanya utuh.
- Poin class dari tiap kemenangan masuk ke class yang sedang dipakai.
- Run baru mengulang semuanya, seperti sekarang.

### 2. Rank: kemenangan di class itu, dalam run ini

| Diraih | Saat | Yang didapat |
| --- | --- | --- |
| Skill mastery aktif | 2 kemenangan di class itu | Satu skill aktif class itu |
| Skill mastery passive | 4 kemenangan di class itu | Satu passive class itu |
| Passive promosi | Begitu passive wujud Advanced atau Master dipelajari | Passive wujud itu |

Ketiganya tetap milik karakter sampai run selesai dan bisa dipasang di class mana pun, tanpa syarat tag atau atribut. Skill mastery aktif dan passive tidak perlu dibeli dengan poin. Passive promosi tetap dibeli dengan poin seperti sekarang, dan **setiap** yang sudah dipelajari bisa dibawa; yang membatasi adalah slotnya.

Class yang sudah **dikuasai lintas run** (5 kemenangan, seperti sekarang) membuat kedua skill mastery-nya tersedia sejak awal run.

### 3. Slot

Tiap karakter punya **3 slot mastery**, bebas diisi aktif atau passive. Ini menggantikan 1 slot warisan. Slot lain tetap: skill inti, 3 skill fleksibel, 2 passive dari class yang sedang dipakai.

Seperti aturan warisan sekarang, skill mastery **hanya bekerja di class lain**. Di class asalnya skill itu tetap dibeli lewat pohon, sehingga pilihan cabang tidak bisa diakali.

Bonus stat tetap (HP, Move, Damage) dari slot mastery **tidak menumpuk**: untuk tiap stat hanya yang terbesar yang dihitung. Satu slot bisa menutup sebagian kelemahan class, tidak lebih.

### 4. Yang tidak bisa dibawa

Skill inti (termasuk inti wujud), aturan khas class, keistimewaan tipe, bonus dan kelemahan stat, pohon class, dan aturan Legendary. Inilah yang membuat class terasa unik.

### 5. Aturan khas per class

Tiap class dasar mendapat satu aturan yang hanya berlaku selama memakainya, dan promosi memperkuatnya. Tiga contoh pertama:

| Class | Aturan khas | Rasanya |
| --- | --- | --- |
| Butcher | Bila pukulannya menumbangkan musuh, maju ke petak musuh itu dan boleh melangkah 1 petak lagi. | Menerobos barisan |
| Courier | Boleh memakai sisa langkah setelah beraksi (seperti Canto). | Pukul lalu kabur |
| Plumber | Selama berdiri di air atau di sebelahnya, jangkauan skill +2. | Menguasai genangan |

Sembilan class lain dirancang setelah tiga ini dicoba.

Hitungan kebiasaan untuk evolusi tetap seperti sekarang: dikumpulkan seumur hidup, dari class mana pun. Jadi memakai skill bawaan juga ikut memajukan syarat promosi.

## Contoh meracik

Jasper jadi Butcher selama 4 pertarungan dan mendapat **Heavy Swing** (pukul keras, dua kali lipat ke musuh yang terjatuh) serta **Iron Gut** (damage +2 saat terluka). Di camp ia pindah ke Courier. Sekarang ia melaju jauh, menghantam dengan Heavy Swing, lalu mundur dengan sisa langkahnya. Kalau nanti kembali ke Butcher, skill dan promosinya masih ada.

## Skill mastery tiap class

Skill aktif memakai skill warisan yang sudah ada. Passive memakai passive yang sudah ada.

| Class | Aktif | Passive |
| --- | --- | --- |
| Civilian | Kick | Jog |
| Fisherman | Long Cast | Old Salt |
| Janitor | Wet Floor | Soft Soles |
| Butcher | Heavy Swing | Iron Gut |
| Plumber | Burst Pipe | Tool Belt |
| Baker | Sweet Bun | Hot Oven |
| Apothecary | Venom Brew | Potent Mix |
| Smith | Iron Ram | Tempered Grip |
| Courier | Skillet Fling | Light Feet |
| Android | Taser Dart | Servo Boost |
| Mech | Boiler Jet | Steam Drive |
| Juggernaut | Quake Stomp | Power Gauntlets |

**Tabel ini hanya pengisi sementara, dan Fase 4 mengganti ke-24-nya.** Ke-12 skill aktifnya kalah mutlak oleh skill lain di class asalnya, dan banyak passive-nya hanya menambah Move atau Damage. Meracik baru terasa kalau skill-nya berbeda.

## Angka awal

Semua angka di bawah adalah nilai awal yang belum diuji, dan ada di `balance.ts`.

| Angka | Nilai | Diuji dengan | Lulus bila | Kalau gagal |
| --- | --- | --- | --- | --- |
| Menang untuk skill aktif | 2 | Pemilik memainkan satu run | Sudah punya skill dari class lain sebelum area 2 selesai | Turunkan ke 1 |
| Menang untuk passive | 4 | Sama | Bisa menguasai minimal 2 class penuh per run | Turunkan ke 3 |
| Slot mastery | 3 | Akhir run, lihat 4 anggota party | Minimal 3 racikan berbeda | Turunkan ke 2 |

## Dampak ke keputusan yang sudah ada

| Keputusan | Perubahan |
| --- | --- |
| `spec.md`: "Ganti class mereset class tree" | Dihapus. |
| #25 dan #49 (slot) | 1 slot warisan menjadi 3 slot mastery. |
| #27 (satu skill warisan per class) | Menjadi satu aktif, satu passive, ditambah passive promosi. |
| #28 dan #29 (syarat tag dan atribut) | Syarat dihapus. |
| Node pohon universal Strong Back, Long Arms, Open Mind | Efek lamanya tidak berarti lagi. Id tetap. Strong Back: skill mastery class Heavy terbuka 1 kemenangan lebih cepat. Long Arms: sama untuk class Reach. Open Mind: +1 slot mastery. |
| Threat (#47) | Party Power menghitung class dan wujud tertinggi yang dicapai tiap anggota run ini (termasuk bedanya Civilian dan bukan), supaya ganti class tidak bisa dipakai untuk menurunkannya. |

Tidak berubah: empat tier dan dua cabang (#5, #6, #22), syarat evolusi (#45), dan loadout awal dari class yang dikuasai (#46).

## Batasan untuk pembangun

- **Save tidak boleh ter-reset.** Pemeriksa save menolak isi `learned` yang bukan dari class sekarang. Jadi class yang sedang dipakai tetap di kolom lama, dan progres class lain disimpan di kolom baru yang opsional (misalnya `shelved`, `classRank`, `mastery`). `SAVE_VERSION` tidak dinaikkan. Isi `inherited` lama dibaca sebagai skill mastery pertama. Run yang sedang berjalan tetap bisa dilanjutkan: kolom baru ada di karakter (bukan di snapshot run), dan rank-nya mulai dari 0.
- Tag class tetap disimpan sebagai data, karena dipakai node pohon universal di atas.
- Aturan di `src/core` tanpa Phaser, angka di `balance.ts`.
- Bot simulasi harus bisa ganti class dan memasang skill mastery, supaya `sim.test` tetap bermakna.
- Tampilan class (tab Class, task 1.6) disiapkan untuk menampilkan rank dan skill mastery.

## Diserahkan ke pembangun

Bentuk persis data tersimpan, tata letak layar, dan teks bahasa Inggris di dalam game.

## Waktu pengerjaan

Fase 3, sesuai urutan pemilik. Bagian "ganti class dan skill mastery" (aturan 1–3) tidak bergantung pada Fase 2, jadi bisa dimajukan bila pemilik mau. Kalau dimajukan, racikannya akan terasa hambar sampai Fase 4 mengganti skill di tabel. Aturan khas (5) menunggu Fase 2, karena bergantung pada aturan combat yang baru.
