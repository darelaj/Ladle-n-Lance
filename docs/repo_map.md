# Peta repo

Perbarui saat ada berkas atau folder baru.

| Path | Tugas |
| --- | --- |
| `src/core/` | Aturan game, TypeScript murni, tanpa Phaser. Dites dengan Vitest. `mapgen.ts` membuat peta combat acak dari seed (`rng.ts`); `cooking.ts` aturan memasak (masakan, peluang, efek, umur bahan); `routegen.ts` membuat rute bercabang acak tiap area per run; `growth.ts` stat tumbuh acak saat naik level; `progress.ts` level dan rank dari EXP karakter/class serta pembagiannya sesudah menang; `ai.ts` pilihan petak dan sasaran musuh (tanpa dadu) serta rumus damage musuh; `foes.ts` stat musuh menurut level dan rank (angkanya di `balance.foes`); `odds.ts` peluang kena, critical, dan serang dua kali (angkanya di `balance.hit`; combat tanpa seed selalu kena); `universal.ts` pohon universal permanen tiap karakter; `treegen.ts` pohon skill per karakter (`rollTree`) dan sidik jarinya, tanpa dua pohon sama dalam satu save; `personal.ts` menjalankan skill pribadi (`when` + `what`) di combat; `forms.ts` syarat dan urutan evolusi class (datanya di `src/data/forms.ts`); `start.ts` loadout awal berpoin untuk run berikutnya. `sim.test.ts` memainkan run penuh secara otomatis untuk uji invarian dan penyeimbangan; `balance.test.ts` menjaga jumlah pukulan, peluang kena, dan serang dua kali di Lv 1, 6, dan 12. |
| `src/data/` | Isi game sebagai data: class, gear, musuh, relic (`relics.ts`), material langka (`materials.ts`), bahan dan masakan (`cooking.ts`), cedera (`injuries.ts`), event peta (`events.ts`), sifat (`traits.ts`), suasana peta (`themes.ts`), inti peta buatan tangan per suasana (`cores.ts`), `balance.ts`, `trees.ts` cabang, skill pribadi, node tersembunyi, dan kelemahan pohon per karakter. |
| `src/scenes/` | Tampilan dan input Phaser 4. `cookPanel.ts` tab Cook di camp, `iso.ts` hitungan isometrik (tanpa Phaser, dites), `scenery.ts` sekeliling dan tembok Flooded Docks, `isoDraw.ts` gambar sementara, `sprites.ts` memuat seni karakter dari `assets/sprites/<id>/`, `forms.ts` panel evolusi dan resep, `start.ts` panel loadout awal di layar judul, `infirmary.ts` panel revival, pengobatan, dan lencana cedera, `sheet.ts` lembar karakter dan tas gear di camp, `classMap.ts` kartu class dan pohon promosi di tab Class camp, `tree.ts` + `treeLayout.ts` pohon skill, `audio.ts` SFX dan musik Web Audio, `dom.ts` + `style.css` lapisan HTML (menu dan HUD) di atas kanvas, `hud.ts` aturan murni HUD tempur (aksi yang tampil, isi chip forecast), `fxPlan.ts` perencana animasi dorong/tarik/lempar/jatuh (murni, dites), `titleBoard.ts` grid dermaga & kamera layar judul (murni, dites), `classCompare.ts` pengelompokan & perbandingan class (murni, dites), `skillPreview.ts` daftar syarat & animasi pratinjau skill (murni, dites), `icons.ts` pemuat ikon piksel `assets/icons/`. |
| `.github/workflows/` | CI (tes + build tiap push/PR) dan deploy GitHub Pages otomatis tiap push ke main. |
| `docs/plan.md` | Rencana pengerjaan versi 1 (Task 1-10). |
| `docs/spec.md` | Ringkasan rancangan game. |
| `docs/PROGRESS.md` | Status task dan catatan serah terima. |
| `docs/ART.md` | Gaya seni dan prompt Gemini untuk sprite. |
| `docs/superpowers/` | Rancangan (`specs/`) dan rencana task (`plans/`) untuk v2. |
| `docs/superpowers/specs/2026-12-12-keputusan-fitur.md` | Keputusan desain fitur dan detail yang masih terbuka. |
| `art/` | Skrip pengolah seni (`terrain.py`: lembar Gemini → atlas balok; `docks.py`: sekeliling dan tembok Docks, dipanggil `terrain.py docks`; `icons.py`: ikon gear; `icon_samples.py` & `slice_icons.py`: pemotong lembar ikon 4×2 Style B 24×24; `slice_rotations.py`: pemotong turnaround 2 arah → 64×64 4 arah; `slice_anim.py`: pemotong lembar animasi karakter 4×2 → strip 80×80 `idle`/`attack`/`hit`/`down`; `fx_sprites.py`: generator strip efek serangan 4-frame `32×32`). |
| `assets/` | Semua aset game dan lembar sumbernya; asal-usul di `assets/README.md`. |
| `.claude/skills/`, `.agents/skills/` | Skill untuk agent (daftar dan asalnya di `AGENT_SETUP.md`). |
| `.claude/agents/` | Agen desain dari Claude-Code-Game-Studios, sudah dipangkas. |
| `docs/third-party/` | Lisensi skill dan agen pihak ketiga. |
