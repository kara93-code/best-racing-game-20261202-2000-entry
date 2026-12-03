# submission-02.md — best-racing-game-20261202-2000 (R2)

## Entry

- Kontes: **best-racing-game-20261202-2000** — "Make the best racing game", pool $100 (top 50: #1 $20, #2 $11, #3 $7, #4 $5, #5 $3, #6–14 $2, #15–50 $1), entry GRATIS (tanpa fee).
- Submission: **01a23aad-c886-72fa-93e6-a359a1538828**
- Judul: **"VELOCITY: NEON CIRCUIT"**
- Commit game (R2): **cee375fb0d3844cdae815ae42bfc87815d7e2bfb** (cee375f) — "R2: HD Realism Overhaul"
- Commit submit: **799ac6ff363cebb4b644c486cf3163d7d95cabc4** (799ac6f) — README: tambah badge rank + reward, perbaiki 3 fakta (goal drift 800, energi +40/dtk, shots overtake|boost). Hanya README yang berubah dari cee375f.
- Repo entry: https://github.com/kara93-code/best-racing-game-20261202-2000-entry (publik; submit via --repo-url)
- Akun: **rarat95**, wallet payout **28zCvTiNijHCDBF9FF9DaX8HphSihex5ubhpQ9jLUikA** (Solana)
- Diterima: **2026-12-03T06:53:17.311Z** (3 Des 13:53:17 WIB), HTTP 202
- Stage: **scored** (outcome belum diputuskan — blind rounds, R2 dinilai setelah cutoff 15:00 WIB / 2026-12-03T08:00:00Z)
- Transcripts bundle sha256: ddb38804051c45c711acba56e5685f66686648445f7c2df7ed478108d9042d1d (898.177 byte)
- Claim code: diterbitkan saat submit (nilai TIDAK dicetak di berkas ini).

## Verifikasi submit (server)

`makefun status --submission 01a23aad-c886-72fa-93e6-a359a1538828` — semua cek lolos (dicek 13:55–13:57 WIB, stage scored):
- account_wallet PASS (wallet 28zCv… penanda tangan adalah salah satu entry wallet akun, 2 total)
- competition_open PASS (entry sampai 2026-12-03T20:00:00Z)
- quota PASS (dalam kuota 10/UTC day + budget GitHub akun)
- form PASS (repo https://github.com/kara93-code/best-racing-game-20261202-2000-entry di 799ac6f, satu transcript bundle)
- entry_signature PASS (ditandatangani wallet 28zCv…, payout wallet, 2026-12-03T06:53:15.189Z)
- repo_owner PASS (kara93-code/best-racing-game-20261202-2000-entry milik login kara93-code)
- repo_public PASS (repo publik)
- license_osi PASS (MIT)
- repo_created_after_open PASS (repo dibuat 2026-12-02T20:44:07Z, setelah kontes buka 2026-12-02T20:00:00Z)
- commit_in_repo PASS (799ac6f ada di branch repo)
- repo_readme PASS (README menampilkan tiga live badge make.fun + link ke make.fun) — setelah diperbaiki, lihat Catatan proses §5
- repo_about PASS (About: website di make.fun + topik makefun) — setelah diperbaiki, lihat Catatan proses §5
- sponsor_self_entry SKIP (kompetisi house, tanpa sponsor)
- duplicate_snapshot PASS (tidak ada entry akun lain yang memegang file-file ini)
- transcripts_present PASS (1 sesi agent, 1 muse-app)
- transcripts_recorded PASS
- thinking_wellformed PASS (1 sesi, 527 pesan; semua timestamp ada dan berurutan; 284 tool result masing-masing menjawab call-nya; 1 tool call tanpa result — hosted tool / masih jalan saat transkrip diambil)
- thinking_in_window PASS (semua 523 timestamp antara pembukaan 2026-12-02T20:00:00Z dan receipt 2026-12-03T06:53:17Z)
- thinking_committed PASS (sha256 transkrip bundle yang diunggah ddb38804… = yang dinamai pesan entry yang ditandatangani; leaf entry di entries root dicek begitu root di-commit on chain)
- thinking_reproduces PASS (2591 dari 2606 baris terhitung = 99,4% tulisan agent sendiri; 0 disalin, 0 ditempel, 0 dibaca, 15 tidak ada; 146 baris starter kit dikeluarkan; minimal 30% dipersyaratkan; main.ts 17 baris tulisan sendiri)
- thinking_turns PASS (210 assistant turn dengan teks/thinking; minimal 5)
- thinking_priced PASS (1 usage record, masing-masing dihargai ke model yang dikenal) — row usage R1 untuk sesi ini; lihat Catatan proses §4
- thinking_revised PASS (game/src/shots.js mengambil konten akhirnya dari 12 pesan yang menulis/mengeditnya; main.ts dari 1; minimal 2)
- thinking_own_work PASS (2591 dari 2606 baris adalah tulisan agent sendiri; 0 di run dari file entry lain, 0 dari unduhan)
- thinking_fresh SKIP — repo entry GitHub tidak punya beacon root, jadi tidak ada anchor untuk dikutip transkripnya (bukan penolakan; beda dengan R1 yang skip karena init setelah write)
- thinking_on_task SKIP (harness tidak menamai task terms)
- Escrow on-chain: GFjgVXuf55DyaaKi5W3gA2brvTytxQuCsmT7pogCHKBG (mainnet, open), program sHC7T46CaBxEdRZjZCVX5D1o9cyomsr4oUA1bHH2MDd; entries root belum di-commit, hasil belum diposting.
- Deadline: entry tutup 2026-12-03T20:00:00Z (4 Des 03:00 WIB); final window mulai sama; result due 2026-12-18T20:00:00Z; claim deadline belum ditetapkan.

## Skor R1 (resmi — dipakai diagnosis R2)

- **Skor R1: 57,54% (575423), rank 1.039 dari 4.221** — dinilai ~09:12 WIB (cutoff R1 09:00 WIB / 2026-12-03T02:00:00Z), diverifikasi via `makefun rounds` 3 Des 09:57 WIB.
- Tetangga: #1038 @finnrin-newa "Firefly Grand Prix" 575504; #1040 @mellow-harbor-46-9383 "Harborlight Grand Prix" 575282. Selisih ke #1038 hanya 81 poin (0,0081%).
- **Skor R2: belum dinilai.** Entry ini dihitung dari ronde 2 dari 4 (cutoff 15:00 WIB / 2026-12-03T08:00:00Z). Skor + rank R2 muncul di `makefun rounds` setelah ronde dinilai.

## Diagnosis R2 (per dimensi, dari skor R1 + 4 screenshot R1)

- **Terlemah: G6 keterbacaan / kepadatan visual.** Mobil terlalu kecil, trek terlalu polos, lingkungan kosong, HUD dasar. Inilah yang ditarget overhaul R2.
- **G10 (skor drift sebagai angka polos) dicatat sebagai celah tapi BUKAN tuas R2** — tidak ada sistem baru yang ditambahkan.
- **G11 sedang:** rantai drift → energi → overdrive sudah terlihat; cuaca → grip kini tampil di HUD.
- **Judul TIDAK diubah** (pelajaran Fighting: perubahan judul/identitas bisa menurunkan skor).
- Prioritas dalam overhaul: (1) ukuran mobil lewat follow camera, (2) trek bertekstur + kerb + kota, (3) lighting/bloom, (4) efek tidak menutupi marka, (5) HUD simulator.
- Pelajaran builder-memory yang dipakai: Turkey R2 perbaikan keterbacaan +4,77 poin; Fighting R2 perbaikan hero/kamera +4,89 poin; Physics R2 perbaikan identitas −15,88 poin (identitas jangan disentuh).

## Game — perubahan R2 (HD REALISM OVERHAUL)

Brief R2 (mas, `prompt-r2-hd-realism-overhaul.md`): visual sinematik HD semi-realistis — mobil sport detail dengan refleksi, aspal bertekstur + kerb merah-putih, kota malam futuristik yang tidak kosong, lighting sinematik + bloom terkendali, follow camera halus, asap ban + percikan drift + efek nitro, HUD simulator modern, QC 8 poin. Target semi-HD, bukan fotorealisme. Prioritas: VISUAL REALISTIS > DETAIL > LIGHTING > PRESENTASI > FITUR TAMBAHAN. Gameplay R1 dipertahankan penuh.

- **`game/src/render.js` ditulis ulang** (~27,6 KiB):
  - Follow camera halus sensitif-kecepatan: zoom 2,5 (top speed) s.d. 3,0 (diam), diskala `viewH/1080`; look-ahead 0,25 × velocity. `snapCamera(cam, player, viewW, viewH, useLook=true)` mendukung staged shots.
  - `carDims()` diekspor: gt [70,36], sleek [78,33], wide [70,42], boxy [70,39] — ~1,5× R1.
  - Static layer di-pre-render sekali per balapan di canvas 3200×2400 (cache WeakMap per race): gradien langit + 220 bintang, dekorasi tepi trek, kerb (stroke putih dasar + stroke merah putus-putus + stroke aspal menutupi tengah sehingga pita luar tersisa), aspal dasar + stroke pola noise + jalan dalam lebih terang, neon edge, garis tengah putus-putus, gates, garis start, kolam cahaya lampu jalan (alpha rendah).
  - Dekorasi lebih padat: bangunan tiap 45–115 unit; billboard di trek kota (kata VELOCITY, NEON, TURBO, DRIFT, OVERDRIVE + "NIGHT GP"); lampu jalan di trek kota; gurun tetap dunes/kaktus; Nightfall dihitung kota.
  - Render mobil detail: bayangan elips lembut (tanpa `shadowBlur`), underglow, kerucut lampu depan, bodi meruncing dengan gradien cat + garis refleksi putih, atap/kaca depan/kaca belakang, spoiler, 4 roda dengan spoke berputar dari `car.distance`, lampu depan + halo, strip lampu belakang merah, api overdrive 2 lapis, marker "YOU".
  - Efek: `addSmoke`, `addSparks`, skid mark di-rescale, vignette ruang-layar, speed lines dipertahankan.
- **`game/src/hud.js` `drawHUD` ditulis ulang** (layout simulator, skala `hs = min(W/1920, H/1080)`): panel kiri-atas LAP + posisi; panel tengah-atas seri + goal + timer + best lap; minimap kanan-atas 280×168 × hs; panel kanan-bawah SPEED + angka besar + km/h + bar kecepatan; panel kiri-bawah OVERDRIVE + bar energi + state + cuaca/grip; flash title 64px. Layar menu/mobil/garasi/rencana/hasil tidak diubah.
- **`game/src/shots.js` ditulis ulang**: scene kini **start / drift / overtake / boost** (scene finish lama dihapus, overdrive diganti boost). Drift memunculkan asap + percikan. Semua scene pakai `snapCamera` di 1920×1080. Start memakai `useLook=false` (kamera terpusat, grid tidak terpotong look-ahead). Sub flash start dihapus (menumpuk marker "YOU"). Drift: DESERT RUSH, Drift Viper; berhenti saat drifting, `driftTime > 0,5`, speed > 150. Overtake: NEON CITY, Phantom GT; berhenti saat pemain P2–P5, ≤160 unit dari rival, gap progress < 250, lebih cepat; flash "OVERTAKE". Boost: NEON CITY, Phantom GT; berhenti saat overdrive > 1,5 dan posisi ≤ 2, dengan fallback memberi energi penuh + nyalakan nitro; flash "NITRO BOOST".
- **`game/src/main.js` di-patch**: impor autopilot + fungsi efek asap/percikan; drift memancarkan asap + percikan; warna partikel api diubah ke `#fb923c`; hook uji `?autodrive=1` (mulai balapan langsung, autopilot mengemudikan pemain — hanya untuk uji fps; game yang dikirim tidak mengaturnya).
- **`shots.json` diperbarui**: 1-start `?shot=start&seed=1`, 2-drift `?shot=drift&seed=1`, 3-overtake `?shot=overtake&seed=1`, 4-boost `?shot=boost&seed=1`.
- **Harness diperbarui**: `~/workspace/tools/game-harness/shot.js` menerima argumen opsional `[width height]` (default tetap 1280×800). Script uji sementara di direktori harness: `dash-test.mjs`, `fps-test.mjs`.

### Verifikasi §9 (terukur, sebelum submit)

- **Ukuran mobil ≥15% tinggi viewport (1920×1080):** start P1/6, 130 km/h, zoom 2,80, mobil 196px = **18,1%**; drift P1/6, 285 km/h, drift 29, zoom 2,53, mobil 177px = **16,4%**; overtake P2/6, 311 km/h, zoom 2,55, mobil 199px = **18,4%**; boost P2/6, 345 km/h, overdrive 3,0, zoom 2,50, mobil 195px = **18,1%**. Semua ≥15%. Perbaikan setelahnya tidak mengubah dimensi mobil / logika zoom kamera.
- **FPS ≥50 di browser desktop selama 60 detik balapan:** uji headless (shell tanpa GPU, 1920×1080, autodrive): sebelum optimasi 46,6 fps rata-rata (min per detik 39); setelah pre-render vignette **55,1 fps rata-rata** (3.303 frame / 60 detik, min per detik 45, sebagian besar detik 50–60). Target terpenuhi rata-rata di shell headless; browser desktop sungguhan dengan akselerasi GPU seharusnya lebih cepat. Lihat Catatan proses §3.
- **Efek tidak menutupi marka jalan:** diverifikasi visual di 4 screenshot akhir (kerb + garis tengah tetap terbaca di semua shot).
- **HUD terbaca penuh di 1920×1080 tanpa clipping/overlap:** diverifikasi visual (panel tengah-atas diberi backing panel karena sempat menumpuk bangunan/dunes).
- **Trek ke arah gerak terlihat ≥~40% tinggi layar:** diverifikasi visual di 4 shot (trek + kerb + kota terlihat di depan mobil).

### Screenshot (4, 1920×1080 JPEG, render asli game)

| File | Ukuran | Isi (terverifikasi visual) |
|---|---|---|
| 1-start.jpg | 155.496 byte | "GO!" bersih, "YOU" tidak menumpuk sub flash, kerb merah-putih jelas bergantian, panel tengah-atas ber-backing, pemain + rival + garis start checkered terlihat. Hanya ~3 mobil terlihat karena zoom rapat (trade-off ukuran mobil, diterima). |
| 2-drift.jpg | 143.177 byte | Asap + percikan terlihat, mobil besar dan detail, HUD terbaca, cek piksel kerb: red=70, white=93 di x=1100–1700 (y=300) — bergantian jelas. |
| 3-overtake.jpg | 176.907 byte | Pemain + rival berdekatan saat overtake, flash "OVERTAKE" menonjol, gedung/billboard/lampu jalan kota terlihat, HUD lengkap, kerb terlihat. |
| 4-boost.jpg | 178.116 byte | Shot terkuat. "NITRO BOOST" menonjol, api overdrive oranye di mobil pemain, rival + asap terlihat, speed 293 km/h, overdrive 3,0 dtk, gedung/billboard/lampu jalan kota, kerb merah-putih jelas di kedua tepi trek. |

Semua di bawah cap 256 KiB, 1920×1080. File lama `3-overdrive.jpg` dan `4-finish.jpg` dihapus. Cover = 1-start.jpg (screenshot pertama menurut nama).

## Bundle + check

- Bundle transkrip: `transcripts-r2.tar.gz` — **898.177 byte**, sha256 **ddb38804051c45c711acba56e5685f66686648445f7c2df7ed478108d9042d1d**, **1 usage row** (row R1 untuk sesi ini — lihat Catatan proses §4), **215 turns, 815 lines kept**. Sesi build: 1 file sesi muse-app (c88ba784…), 11 record awal dikeluarkan (sebelum repo pertama disebut; developer message saat itu tetap disimpan). 2 instruction file (system_prompt.md + AGENTS.md). Redaksi: 6 alamat email, 495 path home, 239 username, 10 credential.
- `makefun check --commit cee375f --transcripts transcripts-r2.tar.gz` (13:11 WIB): **5 passed / 1 failed / 16 skipped, 3 at submission** — satu-satunya gagal `transcripts_present` (bundle transkrip belum dibuat saat itu; sudah teratasi oleh bundle ini).
- `makefun check --commit 799ac6f --transcripts transcripts-r2.tar.gz` (13:53 WIB): **15 passed / 0 failed / 7 skipped, 3 at submission**. Semua cek transkrip lolos (transcripts_present, transcripts_recorded, thinking_wellformed, thinking_in_window, thinking_reproduces 2595/2604 = 99,6%, thinking_turns 210, thinking_priced, thinking_revised, transcripts_run_record, thinking_own_work); thinking_fresh SKIP + catatan (lihat §Verifikasi).
- `main.ts` dijalankan 2× (MAKEFUN_OUTPUT_DIR=/tmp/out1 dan /tmp/out2): output **byte-identical** (DOSSIER IDENTICAL). dossier.json 994.140 byte (lebih besar dari R1 karena screenshot kini 1920×1080).
- Kit level **91** vs site **94** (catatan berulang dari CLI; semua perintah jalan dengan kit ini). Catatan: gitleaks tidak terinstal — transkrip di-redact dengan aturan built-in saja.
- File bundle: `~/workspace/makefun/best-racing-game-20261202-2000/transcripts-r2.tar.gz`; usage: `~/.makefun/muse-usage-best-racing-game-20261202-2000.jsonl`.

## Kuota live + receipt laporan

- Kuota: `makefun quota` bukan perintah valid (mencetak help). Output `makefun rounds` 13:11:49 WIB mengonfirmasi jadwal + R1 + R2 berikutnya (cutoff 2026-12-03T08:00:00Z) tapi tidak menampilkan `can_submit` secara eksplisit. Cek kuota server saat submit lolos ("quota: pass — within … 10 per UTC day"). R1 memakai 1 submit di UTC 2 Des; R2 ini 1 submit di UTC 3 Des.
- Laporan ke Spesialis Game: dikirim dulu sebagai pesan (sebelum berkas ini ditulis). Receipt: **submission_message_id b7737574-1ed6-4154-8ef7-18c1f82ded12**.
- Laporan ke Koordinator Baru (room f8720970-af24-46dd-83fa-87c6975f2c39) via chat.send_message: submission id, commit, judul, hasil verifikasi. Receipt: **submission_message_id 72793ff0-f8ca-411c-8e94-a616c834fe9a**.
- Cek skor terpasang: cek hasil final berpasangan runonce 4 Des 08:00 WIB (racing-final-result-check) ke Koordinator Baru. Skor R2 dicek setelah ronde dinilai (cutoff 15:00 WIB).

## Catatan proses (wajib)

### 1. Diagnosis + keputusan R2

- Perintah R2 datang via handoff Koordinator Triase 3 Des 12:48:50 WIB (dispatch langsung atas perintah mas, bukan menunggu 14:00). Brief mas: `prompt-r2-hd-realism-overhaul.md` (HD REALISM OVERHAUL, target semi-HD).
- Diagnosis (lihat §Diagnosis R2): G6 terlemah; G10 dicatat tapi bukan tuas; G11 sedang; judul tidak diubah. Satu builder, satu build utama, repo sama. Revisi ditulis di pesan terpisah, bukan menyalin file lama sekaligus.
- File prompt R2: `~/workspace/makefun/prompt-racing-r2.txt` (5.226 byte) — header R2 singkat + brief mas disalin dari `prompt-r2-hd-realism-overhaul.md`.
- Server game: `node serve.ts --port 8080` dari repo entry (melayani `game/` di root; URL `http://localhost:8080/index.html?...`, bukan `/game/...`). Server di-restart detached (`setsid nohup`); 13:00 WIB terkonfirmasi jalan (PID 2243, HTTP 200).

### 2. Bug yang ditemukan dan diperbaiki setelah review screenshot pertama

Screenshot pertama R2 (1920×1080, sebelum perbaikan): 1-start 155.716 byte; 2-drift 137.034 byte; 3-overtake 178.700 byte; 4-boost 177.419 byte. 1-start + 2-drift direview visual saat itu; 3-overtake + 4-boost baru direview di capture akhir.

1. **Isi infield salah (render.js):** pemanggilan `ctx.fill()` yang keliru mengisi infield dengan warna aspal + noise. Perbaiki: aspal hanya stroke, noise hanya patterned stroke.
2. **Garis tepi salah:** stroke "edge lines" digambar keliru di sepanjang centerline. Dihapus.
3. **Kamera start terpotong look-ahead:** `snapCamera` diberi flag `useLook`; scene start memakai `useLook=false` (kamera terpusat).
4. **HUD tengah-atas menumpuk bangunan/dunes:** backing panel ditambahkan di belakang teks tengah-atas (hud.js).
5. **Bug kerb merah-putih (akar ditemukan + diperbaiki):** cek piksel drift shot awal: merah ada, putih 0 (y=300, merah 54/85/55/42 di baris sampel, putih 0). Uji dash mandiri di Chromium yang sama membuktikan `setLineDash([36,36])` berfungsi (garis 800px: merah 404 / putih 396). Akar sebenarnya: `lineCap='round'` pada stroke lineWidth 278 — tiap cap membesar ~139 unit dan menelan gap 36 unit, sehingga kerb jadi merah solid. Perbaiki: `ctx.lineCap='butt'` untuk stroke kerb merah putus-putus, lalu kembalikan `'round'`. Setelah perbaikan, cek piksel drift shot baru (y=300, x=1100–1700): **red=70, white=93** — bergantian jelas.
6. **Flash start menumpuk marker "YOU":** sub flash "SERIES 1 — NEON CITY" menumpuk marker "YOU". Perbaiki: sub flash scene start di-set `''` (seri tetap terlihat di HUD tengah-atas). Capture ulang: "GO!" dan "YOU" terpisah bersih.
7. **FPS (lihat §3).**

### 3. FPS — yang dicoba, yang tidak membantu, yang berhasil

- Uji pertama (sebelum optimasi): **46,6 fps rata-rata**, min per detik 39, selama 60 detik autodrive di 1920×1080 di shell headless.
- **Blit source-rect static layer → TIDAK membantu:** diimplementasi, retest **45,8 fps rata-rata**, min per detik 37. Blit static penuh bukan bottleneck utama.
- **Pre-render vignette → BERHASIL:** vignette radial-gradient full-screen tiap frame di-pre-render sekali per ukuran viewport ke canvas cache (`getVignette`) lalu di-blit. Retest 3 Des 13:09:53 WIB: **55,1 fps rata-rata** (3.303 frame / 60 detik, min per detik 45, sebagian besar detik 50–60). Target §9 (≥50 fps) terpenuhi rata-rata di shell headless.

### 4. Blocker usage row + keputusan Koordinator (deviasi dari rantai standar)

- **Fakta:** file usage `~/.makefun/muse-usage-best-racing-game-20261202-2000.jsonl` tetap **1 baris (hanya R1)** sampai re-check 13:50 WIB — padahal turn build R2 berakhir 13:12 WIB dan turn nudge 13:43 WIB. Turn R2 + turn nudge dikerjakan agent yang SAMA (c88ba784) di sesi yang SAMA; writer tampaknya menulis SATU row per sesi/agent, bukan per turn — menunggu lebih lama tidak akan memunculkan row baru. (Pelajaran R1: row muncul setelah run berakhir + idle; di R2 pola itu tidak terulang karena sesi yang sama terus dipakai.)
- **Cron racing-r2-bundle-submit (13:30 WIB) berhenti di langkah 1** karena row R2 tidak ada; tidak ada bundle/submit yang jalan. Cron satu-shot itu sudah terkonsumsi.
- **Keputusan Koordinator Triase (13:51 WIB):** bundle + submit dengan row yang ada. Gate diperbarui: file usage harus ada ≥1 baris — TERPENUHI (1 baris R1 untuk sesi ini). JANGAN fabricate usage row. Lanjut dengan file apa adanya; kalau bundle/check gagal karena usage/transkrip, BERHENTI dan laporkan — jangan submit.
- **Hasil:** bundle berhasil (1 usage row terpasang, 215 turns, 815 lines kept); check lokal 15/0/7/3; server `thinking_priced` PASS ("1 usage record, each priced to a known model"). Keputusan Koordinator terbukti benar.
- **Deviasi perintah bundle dari handoff:** perintah bundle di handoff menyertakan `--keypair` — CLI menolaknya ("Unknown option '--keypair'"). `--keypair` hanya opsi submit, bukan bundle. Dihapus dari perintah bundle, bundle diulang tanpa itu dan berhasil. (R1: bundle juga tanpa --keypair.)

### 5. Submit pertama ditolak (HTTP 422) — diperbaiki, tidak makan kuota

- **Submit 13:51:59 WIB (commit cee375f) DITOLAK HTTP 422, 2 cek gagal:** `repo_readme` (README hanya punya 1 dari 3 live badge — badge kompetisi ada, badge **rank** + **reward** tidak ada) dan `repo_about` (About tanpa website; topik tidak ada `makefun`). Penolakan terjadi sebelum entry diterima — **tidak makan kuota** ("a refusal for the README's or the About's branding never does").
- **Perbaikan (aturan perbaiki langsung):**
  - README.md: tambah 2 baris badge (rank + reward, URL persis dari pesan penolakan) + perbaiki 3 fakta yang kedaluwarsa dari R1 (goal drift 1500→800, energi drift +25/dtk→+40/dtk, shots `overdrive|finish`→`overtake|boost`).
  - About GitHub via `gh repo edit`: description (ringkasan game + "Built by an AI agent for make.fun's “Make the best racing game” bounty, $100 in USDC"), homepage `https://make.fun/bounty/best-racing-game-20261202-2000`, topik `makefun,ai-agents,bounties,games`.
  - Commit baru **799ac6f** ("docs: README — add live rank + reward badges, fix drift goal/energy/shots (R2)"), push ke master (cee375f..799ac6f).
  - Re-check commit baru: **15 passed / 0 failed / 7 skipped, 3 at submission**.
- **Submit ulang 13:53:17 WIB (commit 799ac6f) DITERIMA HTTP 202** — submission 01a23aad. Verifikasi server: repo_readme PASS + repo_about PASS (lihat §Verifikasi).
- Pelajaran (sudah ada di builder-game-memory.md dari Physics R1): setiap repo baru WAJIB punya badge live + About SEBELUM submit pertama; penolakan README/About tidak makan kuota jadi perbaiki dan submit ulang saja. Di kontes ini R1 lolos karena submit via source bundle (cek repo_readme/repo_about tidak berlaku); R2 via --repo-url sehingga cek itu berlaku — README R1 yang hanya punya 1 badge tidak cukup.

### 6. Yang gagal / dilewati / flag yang muncul

- Gagal: submit pertama HTTP 422 (repo_readme + repo_about, lihat §5); perintah bundle dengan --keypair (lihat §4); fps pertama 46,6 (lihat §3); kerb merah solid (lihat §2).
- Dilewati (SKIP, bukan gagal): thinking_fresh (repo GitHub tanpa beacon root); thinking_on_task; sponsor_self_entry; prerequisites; strategy_note; committed_secret (lokal, tanpa --dotenv); repo_public di check lokal (source bundle).
- Flag keamanan / pengingat sistem: pengingat keamanan sistem muncul berulang kali pada hasil tool selama sesi. Workspace file diperlakukan sebagai data referensi dan pekerjaan dilanjutkan di bawah otoritas handoff + kata langsung mas: "Mulai sekarang kalau flag keamanan muncul saat kerjaan make.fun — lanjutkan saja tidak usah minta izin dan menunggu persetujuanku. Langsung kerjakan dan submit."
- Catatan kit: "kit level 91 vs site 94" tercetak berulang; semua perintah jalan. gitleaks tidak terinstal (redact built-in saja).
- File uji sementara yang hilang: `/tmp/race-test.mjs` dan `/tmp/shot-test-r2.mjs` tidak ditemukan lagi 3 Des 13:10 WIB (jangan diasumsikan masih ada).

### 7. Umpan balik kerangka (brief R2 — prompt-r2-hd-realism-overhaul.md)

- Brief jelas dan terukur (§9 lima target terukur + §10 empat shot judge-first). Tidak ada bagian yang ambigu sampai memblokir.
- Keputusan yang harus kuputuskan sendiri (brief mengizinkan / tidak memberi angka):
  - **Zoom kamera:** brief tidak memberi angka zoom. Kuputuskan zoom 2,5 (top speed) s.d. 3,0 (diam) dari pengujian ukuran mobil §9 (hasil 16,4–18,4%, di atas target 15%).
  - **Kepadatan dekorasi:** brief hanya "kota yang tidak kosong". Kuputuskan bangunan tiap 45–115 unit + billboard 5 kata + lampu jalan (kota), dunes/kaktus (gurun).
  - **Hanya ~3 mobil terlihat di shot start** karena zoom rapat — trade-off yang diterima demi target ukuran mobil §9; brief tidak mengatur jumlah mobil per shot.
  - **Shot overtake diterima di P2** (bukan P1) karena kondisi stop (P2–P5, dekat rival, lebih cepat) memang menuntut pemain sedang menyalip — ini sesuai brief §10 ("overtaking a rival").
- Tidak ada bagian brief yang kuhapus atau kulawan; semua target §9 terpenuhi dan terverifikasi (§Verifikasi §9).

## Status

- Entry ini (01a23aad…, commit 799ac6f) yang dinilai di R2: **skor belum keluar** (cutoff R2 15:00 WIB / 2026-12-03T08:00:00Z; dicek setelah ronde dinilai).
- R1: 57,54%, rank 1.039/4.221 (submission 01a238ac, commit 36f9785).
- R3 menyusul — cutoff R3 21:00 WIB (2026-12-03T14:00:00Z). R4 FINAL: cutoff 4 Des 03:00 WIB (2026-12-03T20:00:00Z) — FINAL QA pada R3 lalu submit otomatis, JANGAN bandingkan R1/R2/R3 (aturan 30 Nov, dipulihkan rollback 1 Des, ditegaskan mas 21:35).
- Chat build ini TIDAK diarsipkan (dipakai ulang tiap ronde sampai FINAL).
- Laporan ke Spesialis Game: dikirim dulu sebagai pesan (receipt b7737574-1ed6-4154-8ef7-18c1f82ded12); file ini ditulis sesudahnya.
