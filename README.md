# Senja Strikers

[![Make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/himiiiuuu/soccer-game-01/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/himiiiuuu/soccer-game-01/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

**Senja Strikers** — sepak bola lima lawan lima di bawah lampu Stadion Senja.
SENJA FC (oranye) melawan LAUT FC (biru), dua babak × 45 menit, gol
terbanyak menang. Dibangun untuk bounty
[Make the best soccer game](https://make.fun/c/best-soccer-game-20261207-1600)
di [make.fun](https://make.fun).

## Cara main

Buka `game/index.html` di desktop Chrome (tanpa server pun bisa, semua file
statis dan tanpa network), atau jalankan server statis apa pun dari folder
`game/`.

- **WASD / panah** — gerak
- **SHIFT** — sprint (pakai stamina, ada bar di kiri bawah)
- **X** — oper ke teman yang paling terbuka
- **SPASI** — tembak ke gawang (bola naik, ada bayangan)
- **Klik mouse** — oper ke arah klik; klik dekat gawang lawan = tembak
- **R** — ulang pertandingan, **M** — bisu

## Yang ada di dalam game

- Lapangan lengkap: garis, lingkaran tengah, kotak penalti, titik penalti,
  busur, dua gawang dengan jaring
- Dua tim 5v5 (kiper + 2 bek + 2 penyerang) dengan nomor punggung dan
  kit yang mudah dibedakan
- Scoreboard (skor + nama tim) dan jam pertandingan yang berjalan
  2 × 45 menit, lalu FULL TIME dengan hasil akhir
- Operan berarah dengan lead ke teman, tembakan melambung, kiper yang
  menjaga garis gawang, lawan yang menekan dan menembak
- Stamina sprint, pergantian pemain otomatis mengikuti bola
- Penonton yang melompat saat gol, confetti, spanduk GOOOL!, klakson gol,
  peluit wasit, dan semua suara disintesis WebAudio (tanpa file audio)

## Struktur kode

- `game/src/config.js` — semua angka tuning, tim, dan formasi
- `game/src/audio.js` — semua suara, disintesis WebAudio
- `game/src/input.js` — keyboard + mouse jadi satu state input
- `game/src/physics.js` — bola: terbang, gesekan, pantul, gol
- `game/src/players.js` — pemain: gerak, stamina, kontrol bola
- `game/src/ai.js` — keputusan tim: menyerang, bertahan, kiper
- `game/src/render.js` — semua yang terlihat di layar
- `game/src/demo.js` — momen showcase untuk screenshot (`?shot=`)
- `game/src/main.js` — loop game dan mesin state pertandingan
- `main.ts` — menyerahkan `game/` + `screenshots/` dan menulis
  `dossier.json` via `vendor/makefun-game.ts`

## Lisensi

MIT — lihat [LICENSE](LICENSE).
