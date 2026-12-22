# Daftar isi pohon skill per karakter

18 Desember 2026. Sumber: `docs/superpowers/specs/2026-12-18-pohon-skill-per-karakter-design.md` dan Task 2 di `docs/superpowers/plans/2026-12-18-pohon-skill-per-karakter.md`.

Dokumen ini menentukan isi yang dipakai Task 3, 6, dan 7. Nama dan teks efek ditulis dalam bahasa Inggris karena tampil di game. Penjelasan dalam bahasa Indonesia.

Catatan: node yang bertanda **(baru)** belum ada di `src/data/universal.ts` dan butuh data baru. Node tanpa tanda memakai ulang node yang sudah ada (id dalam kurung).

## Aturan yang dipakai di dokumen ini

- Tiap cabang: 3 node berurutan. Node 1 dan 2 efek biasa. Node 3 keystone.
- "Harga" keystone ditafsirkan sebagai efek buruk yang menyertai keystone, seperti Berserker (`HP -4`). Tidak ada poin tambahan. Ini tafsiran saya; pemilik boleh membantah.
- Satu node hanya masuk satu cabang, supaya `requires` rantai tetap valid.
- Efek `early: 'heavy'`, `early: 'reach'`, `slots: 1`, `partySlam`, dan `classExp` masing-masing hidup di minimal satu cabang.

## 15 cabang

Kolom "Trait pendongkrak" adalah trait yang menaikkan bobot cabang di `rollTree` (Task 3). Cabang bertanda ✔ masuk Task 3.

| No | Cabang | Atribut | Trait pendongkrak | Node 1 | Node 2 | Keystone (node 3) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 ✔ | Brawler | tenaga | careless, lazy | Pushing Power (`force`): Str growth +10%. | Heavy Hands (`strong_back`): Heavy classes give their mastery skills one rank earlier. | Berserker (`berserker`): Damage +3 at half HP or less. HP -4. |
| 2 | Wrecker | tenaga | easily bored | Wall Cracker (`wrecking_crew`): Whole party: wall slams hurt 1 more. | Shove Harder **(baru)**: Push and pull 1 tile further. | Wrecking Ball (`wrecking_ball`): Push and pull 2 tiles further. Damage -1. |
| 3 ✔ | Guard | nyali | brave | Nerves of Steel (`nerve`): Res growth +10%. | Shoulder to Shoulder (`shoulder`): Damage +1 while next to an ally. | Mirror Guard (`mirror_guard`): Sends thrown things back. Move -1. |
| 4 | Stoic | nyali | brave, afraid of water | Cool Head **(baru)**: Status Guard +1. | Iron Gut (`stoic_2`, disetujui): Recover 1 HP each turn while poisoned. | Last Stand **(baru, keystone)**: Damage +2 while no ally is next to you. |
| 5 ✔ | Fisher | akal | afraid of water | Sharp Eyes (`wit`): Dex and Mag growth +10%. | Riverborn (`riverborn`): Damage +1 while next to water. | Tidecaller (`tidecaller`): Damage +3 while next to water. Takes 1 more from every hit. |
| 6 | Scholar | akal | meticulous, easily bored | Long Arms (`long_arms`): Reach classes give their mastery skills one rank earlier. | Open Mind (`open_mind`): One more mastery slot. | Overthinker **(baru, keystone)**: Mag growth +20%. Move -1. |
| 7 ✔ | Cook | tubuh | glutton | Big Appetite (`big_appetite`): Wells heal 2 more. | Fire Eater (`fire_eater`): Cannot be set on fire. | Head Chef **(baru, keystone)**: Allies helped up get 50% more of their HP. Damage -1. |
| 8 | Tank | tubuh | lazy | Tough Body (`body`): HP and Def growth +10%. | Thick Skin **(baru)**: Def +1. | Living Wall (`living_wall`): Damage +3 while next to an ally. Move -1. |
| 9 | Runner | kelincahan | easily bored | Light Feet (`agility`): Spd growth +10%. Move +1 from level 5. | Hit and Run **(baru, disetujui)**: Your first attack each turn gives back 1 Move. | Never Still (`never_still`): Cannot be dazed. HP -3. |
| 10 ✔ | Thief | kelincahan | careless, meticulous | Quick Hands **(baru)**: Dex growth +10%. | Pickpocket **(baru)**: Throw one tile further. | Backstab **(baru, keystone)**: Damage +2 against a foe that has not moved this turn. |
| 11 ✔ | Medic | bakat | brave | First Aid (`first_aid`): Allies helped up get 30% more of their HP. | Triage **(baru)**: Helping an ally up also heals 2 HP. | Born Healer (`born_healer`): Allies helped up get 70% more of their HP. HP -3. |
| 12 | Tinker | bakat | meticulous, glutton | Quick Study (`talent`): Class EXP +15%. | Scrap Sense **(baru)**: Thrown objects deal 1 more damage. | Master Tinker **(baru, keystone)**: Class EXP +30%. HP -2. |
| 13 | Warden | nyali | lazy | Hold the Line **(baru)**: Allies next to you cannot be pushed. | Bulwark **(baru)**: Def +2 while next to a wall. | Iron Warden **(baru, keystone)**: Status Guard +2. Move -1. |
| 14 | Diver | kelincahan, akal | afraid of water | Kick Off **(baru)**: Shove an adjacent foe 1 tile. | Wet Step **(baru)**: Move +1 while next to water. | Undertow **(baru, keystone)**: Foes next to water are pulled 1 tile toward it at the end of your turn. |
| 15 | Gambler | bakat | easily bored | Lucky Break **(baru)**: A missed attack gives back 1 Move. | Second Chance **(baru)**: Once per fight, a downed ally stands up with 1 HP. | All In **(baru, keystone)**: Damage +4. Takes 1 more from every hit. |

Jumlah node baru: 22 dari 45. Node existing yang dipakai: 23 (body, force, agility, wit, nerve, talent, big_appetite, wrecking_crew, riverborn, shoulder, first_aid, fire_eater, strong_back, long_arms, open_mind, iron_liver, berserker, mirror_guard, living_wall, wrecking_ball, never_still, tidecaller, born_healer). Sisanya dihapus di Task 6 bila tidak dirujuk.

Catatan: node `body`, `agility`, `wit`, `nerve`, `talent` yang bertanda sumbu (spoke) tetap dipakai sebagai node cabang. Ini mengubah cara kerja spoke yang sekarang. Task 3 perlu memutuskan apakah spoke tetap ada. Dalam dokumen ini saya memakainya sebagai node cabang.

## 6 cabang untuk Task 3

Brawler, Guard, Fisher, Cook, Thief, Medic. Dipilih karena mencakup tiga atribut, tiga trait, dan satu tiap jenis keystone lama dan baru.

## 20 KAPAN

Enam pertama harus persis sama dengan nilai `When` di Task 4. Sisanya dipakai Task 7.

| No | Id | Teks |
| --- | --- | --- |
| 1 | `below_half` | When HP drops to half or less and still above 0 |
| 2 | `takedown` | When this unit downs an enemy |
| 3 | `ally_downed` | When an ally is downed |
| 4 | `first_hit` | When first hit in a fight and still above 0 |
| 5 | `end_in_water` | At the end of the party turn, in or next to water |
| 6 | `end_alone` | At the end of the party turn, with no ally next to this unit |
| 7 | `turn_start` | At the start of this unit's turn |
| 8 | `end_beside_foe` | At the end of the party turn, next to an enemy |
| 9 | `struck_by_throw` | When hit by a thrown object |
| 10 | `throw_landed` | When this unit's throw lands |
| 11 | `suffer_status` | When this unit gets a status effect |
| 12 | `ally_helped` | When this unit helps an ally up |
| 13 | `double_takedown` | When this unit downs its second enemy in a fight |
| 14 | `wall_slam` | When a wall slam hurts someone |
| 15 | `at_full_hp` | At the end of the party turn, at full HP |
| 16 | `below_quarter` | When HP drops to a quarter or less and still above 0 |
| 17 | `foe_moves_beside` | When an enemy moves next to this unit |
| 18 | `well_used` | When this unit uses a well |
| 19 | `ally_hit` | When an ally next to this unit is hit |
| 20 | `attack_missed` | When an attack on this unit misses |

Catatan: `struck_by_throw`, `throw_landed`, `foe_moves_beside`, `attack_missed`, dan `mastery_learned` mungkin butuh event `emit` baru. Task 4 hanya menghubungkan enam pertama; sisanya dicek saat Task 7.

## 20 APA

Enam pertama harus persis sama dengan nilai `What` di Task 4. Sisanya dipakai Task 7.

| No | Id | Teks |
| --- | --- | --- |
| 1 | `shove_around` | Push every adjacent enemy 1 tile away |
| 2 | `mend` | Heal this unit 3 HP |
| 3 | `again` | Gain one more action this turn |
| 4 | `daze_around` | Daze every adjacent enemy |
| 5 | `brace` | Damage taken is reduced by 2 until the party's next turn |
| 6 | `quick` | Gain back this unit's Move this turn |
| 7 | `pull_nearest` | Pull the nearest enemy 1 tile toward this unit |
| 8 | `refund_throw` | Gain back this unit's action if it threw this turn |
| 9 | `mend_ally` | Heal the adjacent ally with the lowest HP by 3 |
| 10 | `hit_harder` | This unit's next attack deals 2 more damage |
| 11 | `spread_poison` | Poison every adjacent enemy |
| 12 | `step_back` | Move 1 tile away, even if that tile is next to water |
| 13 | `guard_up` | Status Guard +1 until the party's next turn |
| 14 | `shield_ally` | The next hit on an adjacent ally deals 2 less damage |
| 15 | `heal_now` | Heal this unit 4 HP |
| 16 | `shove_far` | Push the adjacent enemy 2 tiles away |
| 17 | `set_burn` | Set one adjacent enemy on fire |
| 18 | `free_strike` | Attack the nearest enemy without using an action |
| 19 | `grant_move` | Gain 1 Move this turn |
| 20 | `wet_pull` | Pull the nearest enemy 1 tile toward water |

Aturan batas dari spec tetap berlaku: `again` dan `free_strike` paling banyak sekali per giliran. Semua efek harus mengubah keputusan, bukan hanya angka.

## 7 node kelemahan (satu per trait di `src/data/traits.ts`)

| Trait | Node | Efek |
| --- | --- | --- |
| `afraid of water` | Dry Feet | Cannot be pushed into water. |
| `glutton` | Second Helping | Each well use heals 1 more. |
| `careless` | Sloppy Strike | Damage +2 while at full HP. |
| `lazy` | Second Wind | Restore 2 HP at the start of each turn this unit did not move. |
| `brave` | Stand Firm | Cannot be pushed or pulled. |
| `easily bored` | Restless | Gain 1 Move if this unit did not attack this turn. |
| `meticulous` | Long Throw | Throws two tiles further. |

Node kelemahan tidak masuk sidik jari (sudah ditentukan trait), jadi tidak ada node ini di daftar cabang.

## Belum masuk dokumen ini

- 30 node tersembunyi: Task 6. Task 3 butuh 6 node dengan `reveal` dan `clue`. Tiga node sudah ada (`iron_liver`, `demolition`, `comfort_food`). Tiga lagi dipilih saat Task 3.
- 120 nama kombinasi `KAPAN` + `APA`: Task 7.
- Bobot atribut dan trait untuk `rollTree`: Task 3, di `balance.universal.tree`.

## Pertanyaan untuk pemilik

1. Tafsiran "harga" keystone sebagai efek buruk, bukan poin tambahan. Setuju?
2. Spoke lama (`body`, `agility`, `wit`, `nerve`, `talent`) dipakai sebagai node cabang. Setuju, atau sebagian dihapus?
3. Daftar 6 cabang untuk Task 3 (Brawler, Guard, Fisher, Cook, Thief, Medic). Mau diganti?
