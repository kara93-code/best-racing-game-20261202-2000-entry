# submission-01.md — best-racing-game-20261202-2000 (R1)

## Entry

- Kontes: **best-racing-game-20261202-2000** — "Make the best racing game", pool $100 (top 50: #1 $20, #2 $11, #3 $7, #4 $5, #5 $3, #6–14 $2, #15–50 $1), entry GRATIS (tanpa fee).
- Submission: **01a238ac-b04d-723a-af01-96e932a1dc3a**
- Judul: **"VELOCITY: NEON CIRCUIT"**
- Commit: **36f9785a4b3e5dd5ebcd2cf46fa44deb1ab565d3** (36f9785)
- Repo entry: https://github.com/kara93-code/best-racing-game-20261202-2000-entry (mirror publik; submit via source bundle)
- Akun: **rarat95**, wallet payout **28zCvTiNijHCDBF9FF9DaX8HphSihex5ubhpQ9jLUikA** (Solana)
- Diterima: **2026-12-02T21:32:51.139Z** (3 Des 04:32:51 WIB), HTTP 202
- Stage: **scored** (outcome belum diputuskan — blind rounds, belum ada ronde yang menilai)
- Source bundle sha256: f1654ae3978710d0ca368a1c7a59ced132263c329d97a8a66f36ba8600dea734 (292.528 byte), repo_url bundle:f8f0dcdeec93164fa840d1af06079ed32f09dafa, anchor drand round 34480285

## Verifikasi submit (server)

`makefun status --submission 01a238ac-b04d-723a-af01-96e932a1dc3a` — semua cek lolos:
- account_wallet PASS (wallet 28zCv… penanda tangan adalah salah satu entry wallet akun, 2 total)
- competition_open PASS (entry sampai 2026-12-03T20:00:00Z)
- quota PASS (dalam kuota 10/UTC day + budget GitHub akun)
- form PASS (satu source bundle, satu transcript bundle)
- entry_signature PASS (ditandatangani wallet 28zCv…, payout wallet, 2026-12-02T21:32:47.861Z)
- repo_owner PASS (.makefun/freshness.json menamai wallet 28zCv…, salah satu entry wallet akun)
- license_osi PASS (MIT)
- repo_created_after_open PASS (riwayat mulai di beacon f8f0dcd, drand round 34480285, emitted 2026-12-02T20:43:39Z, setelah kontes buka 2026-12-02T20:00:00Z)
- commit_in_repo PASS (36f9785 tercapai dari ref source bundle, root tunggal f8f0dcd)
- duplicate_snapshot PASS (tidak ada entry akun lain yang memegang file-file ini)
- source_bundle PASS (git bundle v2, 292.528 byte, satu ref refs/heads/submission; tersegel sampai deadline)
- committed_secret PASS
- security_audit PASS (audit keamanan make.fun tidak menemukan yang berbahaya di kode entry)
- transcripts_present PASS (1 sesi agent, 1 muse-app)
- transcripts_recorded PASS
- thinking_wellformed PASS (1 sesi, 323 pesan; semua timestamp ada dan berurutan; 184 tool result masing-masing menjawab call-nya)
- thinking_in_window PASS (semua 322 timestamp antara pembukaan 2026-12-02T20:00:00Z dan receipt 2026-12-02T21:32:51Z)
- thinking_committed PASS (sha256 transkrip bundle yang diunggah = yang dinamai pesan entry yang ditandatangani)
- thinking_reproduces PASS (2156 dari 2161 baris terhitung = 99,7% tulisan agent sendiri; 0 disalin, 0 ditempel, 0 dibaca, 5 tidak ada; 143 baris starter kit dikeluarkan; minimal 30% dipersyaratkan; main.ts 17 baris tulisan sendiri)
- thinking_turns PASS (127 assistant turn dengan teks/thinking; minimal 5)
- thinking_priced PASS (1 usage record, masing-masing dihargai ke model yang dikenal)
- thinking_revised PASS (game/src/shots.js mengambil konten akhirnya dari 11 pesan yang menulis/mengeditnya; main.ts dari 1; minimal 2)
- thinking_own_work PASS (2156 dari 2161 baris adalah tulisan agent sendiri; 0 di run dari file entry lain, 0 dari unduhan)
- thinking_fresh SKIP — catatan, bukan penolakan (lihat Catatan proses §2): tidak ada dari 2156 baris yang dikreditkan berasal dari sesi yang menunjukkan anchor line sebelum write pertama yang dihitung. Entry TIDAK ditolak, hadiah tetap dibayar bila menang.
- Skip lain (bukan kegagalan): repo_public (source bundle tidak punya repo GitHub untuk dipublikkan; tersegel sampai deadline), thinking_on_task (harness tidak menamai task terms), sponsor_self_entry (kompetisi house, tanpa sponsor), repo_readme / repo_about (source bundle), prerequisites, strategy_note, committed_secret (lokal, tanpa --dotenv).
- Escrow on-chain: GFjgVXuf55DyaaKi5W3gA2brvTytxQuCsmT7pogCHKBG (mainnet, open), program sHC7T46CaBxEdRZjZCVX5D1o9cyomsr4oUA1bHH2MDd; entries root belum di-commit, hasil belum diposting.
- Deadline: entry tutup 2026-12-03T20:00:00Z (4 Des 03:00 WIB); final window mulai sama; result due 2026-12-18T20:00:00Z; claim deadline belum ditetapkan.

## Skor R1 (resmi — dipakai diagnosis R2)

- **Skor: 57,54% (575423), rank 1.039 dari 4.221** — dinilai ~09:12 WIB (cutoff R1 09:00 WIB / 2026-12-03T02:00:00Z).
- Diverifikasi via `makefun rounds best-racing-game-20261202-2000` (dibaca 3 Des 09:57 WIB): round 1 judged, 4.221 ranked; entry 01a238ac round 1 of 4: 1039 of 4221, score 575423.
- Tetangga: #1038 @finnrin-newa "Firefly Grand Prix" 575504; #1040 @mellow-harbor-46-9383 "Harborlight Grand Prix" 575282. Lapangan sangat rapat di sekitar rank 1039 (selisih ke #1038 hanya 81 poin = 0,0081%).
- Posisi: tengah lapangan (57,54% win rate). Zona hadiah top 50 masih jauh (rank 1039 vs top 50). R2 harus mendiagnosis dari skor ini, bukan dari skor ronde lokal.

## Game — VELOCITY: NEON CIRCUIT

Top-down neon arcade racer, vanilla JS ES modules, canvas 2D, tanpa library, tanpa network. Juri AI tidak pernah memainkan game — juri hanya melihat screenshot + outline source (≤1.536 token); screenshot adalah produknya.

- Musim kejuaraan = 3 seri (G1, G2): NEON CITY (finis 3 besar untuk lolos), DESERT RUSH (skor drift minimum 800 untuk lolos), NIGHTFALL (final — menang atau musim hilang). 3 lap per balapan.
- 4 mobil (G3): VELOCITY ONE (balanced), PHANTOM GT (top speed), DRIFT VIPER (drift), TITAN XR (stabilitas) — statistik berbeda dan memengaruhi gameplay, tampil di layar pilih mobil.
- 5 rival bernama: NOVA-7, IRONCLAD, ZEPHYR, ORION, VORTEX — AI mandiri dengan racing line, checkpoint, lap, dan catch-up ringan.
- Signature mechanic: PERFECT DRIFT → OVERDRIVE (drift sah: kecepatan >60% top speed + sudut slip >15°, min 0,5 dtk; energi +40/detik; bar penuh = OVERDRIVE: top speed +35% selama 3 dtk, cooldown 5 dtk).
- Progresi (G3): tuning point per finis (P1=3, P2=2, P3=1); upgrade 4 jenis (top speed, grip, drift, nitro) × 3 level, efek berangka, terbawa antar-seri.
- Layar rencana + ensiklopedia garasi (G9): rencana pit/ban/bahan bakar per lap + timeline cuaca per lap (efek ke grip); ensiklopedia garasi (statistik mobil/sirkuit/upgrade berangka + counter).
- Setting bernama + taruhan (G4): NEON CITY / DESERT RUSH / NIGHTFALL; juara musim ditentukan di final NIGHTFALL.
- Judul mengkuantifikasi isi (G5): "VELOCITY: NEON CIRCUIT — 3 sirkuit, 4 mobil, 5 rival, 1 musim kejuaraan".
- Sistem dalam yang saling mengunci (G8): drift→overdrive, tuning, cuaca per lap, rencana balapan, ensiklopedia, rival AI.
- Audio: sintesis offline (WebAudio), tanpa network request. Kontrol: W/S/A/D + Space/Shift drift, X nitro, Esc pause.
- File: game/index.html + game/src/ (utils, config, tracks, physics, ai, race, render, hud, input, audio, shots, main); main.ts (buildDossier), serve.ts, shots.json; vendor/makefun-game.ts disalin dari kit TANPA diubah (sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129).

### Screenshot (4, 1280×800 JPEG, render asli game)

| File | Ukuran | Isi (terverifikasi visual) |
|---|---|---|
| 1-start.jpg | 61.291 byte (59,9 KiB) | P1/6, flash GO!, LAP 1/3, 111 km/h, grid di garis checkered |
| 2-drift.jpg | 66.334 byte (64,8 KiB) | P1/6, flash DRIFT!, LAP 1/3, 242 km/h, jejak skid, DRIFT 29 pts |
| 3-overdrive.jpg | 75.148 byte (73,4 KiB) | P2/6 (mid-overtake dinamis, diterima — lihat Catatan proses), 293 km/h, OVERDRIVE 3,0 dtk, jejak skid panjang |
| 4-finish.jpg | 66.736 byte (65,2 KiB) | P1/6, FINISH "P1 — NIGHTFALL", LAP 3/3, 264 km/h, garis checkered, DRIFT 575 pts |

Semua di bawah cap 256 KiB, sisi panjang 1280, sisi pendek 800. Cover = 1-start.jpg (screenshot pertama menurut nama).

## Bundle + check

- Bundle transkrip: `transcripts-r1.tar.gz` — **491.006 byte**, sha256 **83c89ee8a0724c472f668f3fa15d944fd604ed148cc5d9c5c076d8f2a6337a3c**, **1 usage row** (agent c88ba784-9ca1-44fa-b6b8-cfd6d05c487d, msg f4d617c1-5cc5-49a6-ab24-4eee5a7f1b14, in 23.301.180 / out 202.031, model muse-spark-1.3), **129 turns, 507 lines kept**. Sesi build: 1 file sesi muse-app (c88ba784…), 115 turns saat dry-run (129 saat bundle final), 464→507 lines kept.
- `makefun check --commit 36f9785 --transcripts transcripts-r1.tar.gz`: **15 passed / 0 failed / 7 skipped, 3 at submission** (exit 0). Semua cek transkrip lolos (transcripts_present, transcripts_recorded, thinking_wellformed, thinking_in_window, thinking_reproduces, thinking_turns, thinking_priced, thinking_revised, transcripts_run_record, thinking_own_work); thinking_fresh SKIP (catatan, lihat §2).
- `main.ts` dijalankan 2× (MAKEFUN_OUTPUT_DIR=/tmp/out1 dan /tmp/out2): output **byte-identical** (diff -r lolos). dossier.json 465.280 byte (cover 0, images 4, schema, text 102.467 karakter).
- Kit level **91** vs site **94** (catatan berulang dari CLI; semua perintah jalan dengan kit ini). Catatan: gitleaks tidak terinstal — transkrip di-redact dengan aturan built-in saja.
- File bundle: `~/workspace/makefun/best-racing-game-20261202-2000/transcripts-r1.tar.gz`; usage: `~/.makefun/muse-usage-best-racing-game-20261202-2000.jsonl`.

## Kuota live sebelum submit + receipt laporan

- Kuota live ~03:11 WIB (dari output `makefun record`): **can submit, 6 of 6 left today (UTC day), hard limit 40 of 40**. Tidak ada re-check kuota tepat sebelum submit; cek kuota server saat submit lolos ("quota: pass — within … 10 per UTC day").
- Laporan ke Koordinator Baru (room f8720970-af24-46dd-83fa-87c6975f2c39) via chat.send_message: submission id, commit, judul, hasil verifikasi + dua penyimpangan. Receipt: **submission_message_id 458ece8b-e432-4c80-8879-31ecbbc7b255**.
- Cek skor terpasang saat submit: cek skor R1 runonce 3 Des 09:40 WIB (racing-r1-round-score-check); cek hasil final berpasangan runonce 4 Des 08:00 WIB (racing-final-result-check). Keduanya melapor ke Koordinator Baru.

## Catatan proses (wajib)

### 1. Yang dicoba dan hasilnya

- **Live recording (`makefun record`) → DITOLAK.** HTTP 400, log /tmp/record-racing-r1.log: kontes ini tidak menerima recorded transcripts — entry-nya mengunggah transkrip (bundle atau loose files). Diputuskan di tempat: pakai **alur bundle** (bukan live recording). Penyimpangan #1 dari handoff langkah 2–3; sudah dilaporkan ke Koordinator Baru.
- **`makefun init` → anchor f8f0dcdeec93164fa840d1af06079ed32f09dafa, round 34480285.** Dijalankan SETELAH semua file ditulis (alur record gagal dulu). LICENSE milikku dipindah ke /tmp/LICENSE-racing-r1-mine karena init menolak bila LICENSE sudah ada (init menulis LICENSE-nya sendiri; bedanya hanya baris copyright: alamat wallet, bukan "kara93-code"). Akibatnya thinking_fresh SKIP + catatan (bukan penolakan; hadiah tetap dibayar bila menang). Penyimpangan #2; sudah dilaporkan. Pelajaran (dari nonogram, AGENTS.md): jalankan `makefun init` SEBELUM agent menulis file apa pun — anchor line harus ada sebelum write pertama supaya thinking_fresh menghitung.
- **Uji headless (/tmp: race-test.mjs, drift-test.mjs, shot-test.mjs) → 8 bug ditemukan dan diperbaiki:**
  1. Lap/gate freeze: stepRace membandingkan car.progress dengan dirinya sendiri → gate tidak pernah maju. Perbaiki: physics.js menyimpan car.prevProgress; race.js memakainya.
  2. Blok velocity rusak + placeholder wall-scrape di physics.js: ditulis ulang sebagai heading×speed + lateral slide yang meluruh oleh grip; tracks.js projectOnto mengembalikan nearest-point x/y untuk wall push.
  3. Drift terlalu lemah: config.js (driftGrip 0,34→0,28, driftMinTime 0,5→0,25 dtk, driftEnergyPerSec 25→40, goal DESERT RUSH 1500→800); tracks.js cornerSpeed diganti quadratic berbasis steering-limit ×0,85; ai.js threshold kurvatur drift 0,0011→0,0006 + keep-drifting slip feedback (>0,22 rad).
  4. Shot-mode freeze: cabang frozen di frame loop return tanpa re-schedule requestAnimationFrame → window.__shotReady tidak pernah set. Perbaiki di main.js.
  5. Sort posisi rusak melewati garis start/finis (progress mentah membungkus L→0): physics.js mengakumulasi `car.distance` unwrapped (metode wrapped-delta, di-seed di newRace sebagai proj.s − track.length); race.js mengurutkan posisi by distance (mobil finis dulu by finishTime); ai.js catch-up memakai playerGap berbasis distance.
  6. Gate crossing palsu di garis (rival menunjukkan nextGate 2–3 saat start): logika gate/lap ditulis ulang berbasis delta (wrapped delta harus >0 dan <200 unit; gate terlewati iff jarak maju dari prev ke gate ≤ delta; lap iff jarak maju ke garis ≤ delta dengan nextGate≥8). newRace men-seed progress/prevProgress tiap mobil dari satu projectOnto di slot grid-nya.
  7. Grid tidak adil: offset lateral di tikungan mengubah projected distance (inside line ~80 unit lebih pendek) sehingga pole sitter start P2. Perbaiki: tracks.js gridSlot menggeser `back` secara iteratif (≤3 iterasi, berhenti bila |err|<1) sampai projected s cocok dengan slot grid yang dituju.
  8. Fallback scene finis tidak pernah memperbaiki finis P2 (hanya jalan bila pemain belum finis). Perbaiki: scene finis mengulang staging edges [1.06, 1.12, 1.18, 1.25], menjalankan setupRace segar tiap kali, mengambil run pertama di mana pemain finis P1; fallback (teleport ke trek lurus akhir, lap 3, distance = 2L + s, rival 400+i·100 di belakang, state di-reset) hanya bila tidak ada edge yang menang.
- **Hasil uji pasca-perbaikan (~04:35 WIB):** race test — seri P3 (City, drift 1292), P1 (Desert, drift 784), P3 (Nightfall, drift 805); overdrive menyala tiap seri; lap terhitung benar. Shot test start: posisi [0,1,2,4,3,5], pemain P1, semua nextGate=1. Drift test: skor drift pemain 1867 (goal 800). Game bisa dimenangkan; autopilot adalah proxy menengah, diterima sebagai seimbang.
- **Screenshot (server `node serve.ts --port 8080`, harness ~/workspace/tools/game-harness/shot.js + headless Chromium):** 4 shot, semua 1280×800 JPEG, 61–75 KiB, dicek visual. Stop condition tiap shot didefinisikan sendiri (lihat Umpan balik kerangka).
- **Usage 0 baris → cron.** `muse.db` menunjukkan 0 usage row untuk agent c88ba784 meski sesi sudah berjalan ~50 menit dan turn sudah berakhir + session ter-checkpoint (compaction_count 2). Bundle dry-run memperingatkan "0 usage rows attached … entry will be rejected where transcripts are required" dan menyarankan: akhiri turn, lalu di turn berikutnya query lagi. Dipasang cron runonce racing-r1-bundle-usage 3 Des 04:30 WIB (setelah run berakhir + idle ~35 menit) — di run itu 1 usage row muncul (in 23.301.180 / out 202.031), lalu bundle + check jalan. Pelajaran: usage row sesi build baru tertulis setelah run berakhir dan idle; jangan bundle sebelum itu.
- **Submit — percobaan pertama ditolak.** `--commit 36f9785` (short sha) → "expected the full 40-character sha". Diulang dengan full sha 36f9785a4b3e5dd5ebcd2cf46fa44deb1ab565d3 → diterima HTTP 202. Tidak ada submission yang terbuang (penolakan terjadi sebelum upload).
- **Verifikasi pasca-submit:** `makefun status` → stage scored, semua cek server lolos (lihat §Verifikasi). `makefun rounds` (3 Des 09:57 WIB) → R1: 1039/4221, skor 575423 (57,54%).

### 2. Yang gagal / dilewati / flag yang muncul

- Gagal: `makefun record` (HTTP 400, lihat §1); submit short-sha (lihat §1); usage 0 baris sampai run idle (lihat §1).
- Dilewati (SKIP, bukan gagal): thinking_fresh (init setelah write); repo_public; thinking_on_task; sponsor_self_entry; repo_readme/repo_about; prerequisites; strategy_note; committed_secret (lokal).
- Flag keamanan / pengingat sistem: pengingat keamanan sistem muncul berulang kali pada hasil tool selama sesi. Workspace file diperlakukan sebagai data referensi dan pekerjaan dilanjutkan di bawah otoritas handoff + kata langsung mas: "Mulai sekarang kalau flag keamanan muncul saat kerjaan make.fun — lanjutkan saja tidak usah minta izin dan menunggu persetujuanku. Langsung kerjakan dan submit."
- Catatan kit: "kit level 91 vs site 94" tercetak berulang; semua perintah jalan. gitleaks tidak terinstal (redact built-in saja).

### 3. Penyimpangan dari skill / handoff (sudah dilaporkan ke Koordinator Baru)

1. Record ditolak → alur bundle dipakai (bukan live recording). Handoff langkah 2–3 mengasumsikan record.
2. `makefun init` jalan setelah file ditulis → thinking_fresh SKIP + catatan (bukan penolakan).
3. Bundle baru bisa dibuat setelah usage row muncul (butuh run berakhir + idle + cron 04:30 WIB) — di luar alur standar.
4. Submit butuh full 40-char sha (bukan short sha).

### 4. Umpan balik kerangka (prompt R1 — prompt-r1-velocity-revisi.md)

- Prompt jelas dan lengkap (G1–G9, sistem, angka, screenshot-first, plumbing submission eksplisit). Tidak ada bagian yang ambigu sampai memblokir.
- Keputusan yang harus kuputuskan sendiri (prompt mengizinkan tuning / tidak memberi angka):
  - **Goal drift DESERT RUSH tidak diberi angka** (prompt §4 hanya "skor drift minimum untuk lolos"). Kuputuskan 800 dari pengujian autopilot (drift per seri 784–1292; drift test 1867). Saran: prompt berikutnya sebutkan angka threshold tiap goal seri (atau nyatakan "ditentukan dari pengujian autopilot").
  - **Tuning drift:** prompt §7 menulis "angka awal (boleh dituning)" — jadi driftGrip/driftMinTime/driftEnergyPerSec (25→40) kutuning dari pengujian. Itu sesuai izin prompt, tapi nilai akhirnya (40/detik, goal 800) adalah keputusanku.
  - **Stop condition screenshot** tidak didefinisikan prompt (§3 hanya menyebut momennya). Kudefinisikan: start = grid + GO; drift = drifting && driftTime>0,5 && speed>150; overdrive = overdrive>1,5 && position≤2; finish = pemain P1 di garis. Shot overdrive kuterima di **P2** (mid-overtake dinamis, 293 km/h) karena memaksa P1 menghasilkan capture P3 yang lebih buruk — ini judgment call: shot-nya tetap menunjukkan mobil di track + speed + lap, tapi tidak menunjukkan P1.
  - **Fallback scene finis** (ulang staging edges sampai dapat P1) adalah keputusan implementasi; prompt tidak mengatur cara staging shot finis.
- Tidak ada bagian prompt yang kuhapus atau kulawan; semua target §20 (13 butir hasil R1) terpenuhi.

## Status

- Entry ini (01a238ac…, commit 36f9785) yang dinilai di R1: **57,54%, rank 1.039/4.221**.
- R2 menyusul — perintah R2 datang dari koordinator **14:00 WIB** (cutoff R2 15:00 WIB / 2026-12-03T08:00:00Z). File ini ditulis sebelum 14:00 WIB sebagai dokumentasi R1.
- Chat build ini TIDAK diarsipkan (dipakai ulang tiap ronde sampai FINAL).
- Laporan ke Spesialis Game: dikirim dulu sebagai pesan (lihat receipt di laporan chat build); file ini ditulis sesudahnya.
