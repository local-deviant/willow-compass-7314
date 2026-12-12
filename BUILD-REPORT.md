# BUILD REPORT — Pip & the Emberwick Maze (best-maze-game-20261212-1200)

Builder pasca-buka, 12 Des 2026 ~19:28–19:40 WIB. Sumber desain tunggal:
DESIGN-BRIEF pra-buka. Tidak membaca/menyalin kode entry lain; vendor
`vendor/makefun-game.ts` dari kit resmi fresh, tanpa ubah.

## Bounty (terverifikasi live)
- Resmi make.fun, total $100 (juara 1 $20, 50 tempat), TANPA entry fee.
- Status `open`, buka 2026-12-12T12:00Z, cutoff blind ronde 1 18:00Z
  (13 Des 01:00 WIB), tutup 2026-12-13T12:00Z, hasil 28 Des.
- Blind rounds: leaderboard/rounds tidak menampilkan rank/score siapa pun
  (metrics withheld) — rank 1–3 tidak bisa dicek, dicatat apa adanya.
- Cervus: web search "cervus-snoopy makefun maze game github" nihil repo
  relevan. Tidak pakai GitHub API/app/MCP (aturan browser default).

## Yang dibangun
Canvas 1280×800, 3 taman: Dusk Garden 15×15; Locked Orchard 21×21
(kunci + gerbang brass di choke point — tanpa kunci exit MUSTAHIL dicapai,
terbukti BFS); Emberwick Heart 25×25 (5 pagar hidup buka/tutup tiap 6 dtk,
10 duri). Minimap perkamen terisi saat dijelajah (fog-of-war), suar + label
GOLDEN GATE tembus kabut, kompas, HUD timer/langkah/hati/kunci/gunting/
lentera, gunting pagar 1×/taman, klik-untuk-jalan BFS + preview, lentera
flare (radius pandang naik, bahan bakar turun), duri −1 hati & +5 dtk,
suara WebAudio synth, deterministik mulberry32 seed 11/12/13, mode
`?shot=` beku, `?test=1` auto-play. Tanpa Math.random/Date.now/fetch/
localStorage/eval di game/src (grep bersih). Satu tugas per file:
config/random/maze/game/render/minimap/input/audio/shots/main.

## Test (angka persis)
- `node tests/logic.mjs`: **50 pass / 0 fail** (solvable tiap level,
  gerbang benar-benar mengunci, kunci terjangkau, playthrough penuh 3 taman
  sampai won, thorn/shears/lantern/hedge/deadline, staging 4 shot).
- `node tests/browser.mjs` (Chrome headless asli): **14 pass / 0 fail** —
  auto-play 3 taman sampai `won`, 0 error halaman, 4 screenshot tertangkap.
- Screenshot JPEG 1280×800 nyata dari kode, 2× run **byte-identik**
  (sha256 sama): 1-start.jpg 181.448 B (cover: maze+Pip+minimap+HUD+suar),
  2-tools.jpg 222.151 B (kunci HELD, gunting SPENT, potongan pagar),
  3-depth.jpg 231.503 B (pagar hidup, duri, lentera 68%),
  4-win.jpg 230.588 B (THE MAP IS COMPLETE, peta 100%, total 04:36.5/243).
  Semua ≤ 256 KiB. Dicek visual satu per satu; poles: suar di atas fog,
  label gerbang tidak terpotong, chevron pagar hidup digambar (glyph rusak),
  chip HUD auto-shrink.
- `main.ts` 2× run: output **byte-identik** (diff -r bersih), dossier
  1.215.153 B.

## Kit check lokal (kit fresh, level 192)
`node cli/makefun.mjs check --repo <ours> --worktree --json`:
pass competition_open, snapshot, license_osi, entrypoint;
fail hanya `transcripts_present` (belum ada bundle — tugas finisher);
skip transcript checks lain (belum ada sesi di bundle) + repo_readme/
dossier_size; status `submission` untuk repo_public/repo_owner/
repo_created_after_open/commit_in_repo/duplicate_snapshot (butuh repo
publik). Catatan authored: 1.126 baris terhitung (76 baris starter kit
dikesampingkan) — semua ditulis sesi ini, jadi reproduces harus tinggi
begitu bundle benar.

## Bundle dry-run
`bundle --repo <ours> --dry-run --json`: menemukan 2 sesi (parent
12:26:46Z + builder 12:28:00Z, keduanya SETELAH buka 12:00Z),
system prompt terbawa 2/2. **0 usage rows menempel** — normal: baris usage
Muse ditulis saat turn selesai; finisher WAJIB ambil usage rows dari
muse.db (SELECT sesuai `bundle --help`, agent_id parent + builder
aeaf3907-eccb-4ddc-b2c3-264ebd01cd11) lalu bundle ulang dengan
`--muse-usage <file>` dan verifikasi usage rows > 0 sebelum submit.
Peringatan dry-run lain: 1 sesi lain di mesin menulis file yang "dibaca"
build ini (path -ours lain dari konteks parent) dan tidak diambil bundle —
builder tidak membaca kode entry lain; finisher nilai sendiri, jangan
tambah --session tanpa alasan.

## Git lokal
HEAD dicatat di laporan akhir builder (commit sesudah file ini).
`.makefun/owner.json` wallet payout sesuai brief. README 3 badge template
kit dengan placeholder `{repo}`/`{owner}`/`{referral_code}` — finisher
WAJIB ganti dengan nama repo acak + owner + referral sebelum push.
About repo: summary + homepage bounty + topik makefun,ai-agents,bounties,games.

## Sisa untuk finisher (sebelum 01:00 WIB 13 Des)
1. Buat repo publik nama acak via browser default (SETELAH buka — sudah),
   ganti placeholder README, push HEAD, set About.
2. Bundle fresh dari sesi parent (usage rows via --muse-usage, verifikasi
   >0), kit check final dengan --transcripts sampai semua pass yang bisa.
3. Submit judul mis. "Pip & the Emberwick Maze" sebelum cutoff ronde 1.

## Risiko
- Usage rows belum terverifikasi menempel (baru bisa setelah turn builder
  selesai) — gerbang keras, jangan submit sebelum >0.
- Placeholder README bila lupa diganti = badge rank/reward rusak.
- Solusi L2/L3 panjang (96/120 langkah) — timer 240/330 dtk + klik-jalan
  membuatnya adil; judge menilai dari screenshot, bukan memainkan.
