# Kampung Cup — 8 Teams, 6 Stadiums, 18 Power-Ups: 5v5 Street Soccer

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Herman-234/mend-soccer-game-7-des-2026/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Herman-234/mend-soccer-game-7-des-2026/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

Entry for [Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600) — $100, 50 paid places.

## The game

Street soccer on a village pitch at dusk: dirt field, string lights, a becak parked
by the touchline, a warung on the side — and chickens that wander onto the pitch
and deflect the ball. A complete 5v5 match: pitch, two goals, two teams, a ball,
a scoreboard and a clock, and a match that ends (2 minutes, golden goal on a draw).

- **8 teams** with their own colours, speed/power and story: Garuda Kampung,
  Becak United, Warung FC, Sawah Rovers, Pasar Strikers, Ojek Boys, Nelayan FC,
  Gunung Stars.
- **6 stadiums**: Lapangan Sawah, Pantai Pasir, Gang Sempit, Alun-Alun Kota,
  Atap Warung, Lapangan Sekolah — each with its own pitch, sky and flavour.
- **18 power-ups**: Sepatu Kilat, Tendangan Meriam, Tembok Es, Bola Api, Magnet
  Bola, Kopi Tubruk, Tendangan Pisang, Gol Ganda, Ayam Liar, Perisai Bambu,
  Peluit Wasit, Bola Emas, Sepatu Roda, Gawang Raksasa, Kerupuk Renyah,
  Bendera Suporter, Lumpur Sawah, Sepatu Emas.
- AI teammates and opponents with roles (GK/DF/MF/FW), goalkeeper dives,
  charged shots, passes, sprint with stamina, goal celebrations with confetti,
  full-time screen with shots and possession stats, pause and restart.
- Synthesised sound (kick, whistle, goal cheer) via WebAudio — no audio assets.

## Controls

Move: WASD / arrow keys · Hold SPACE: charge shot, release to shoot · K: pass ·
SHIFT: sprint (stamina) · P: pause · R: restart · M: menu. Menu: click a team
card or press 1–8, click ◀ ▶ or [ ] to change stadium, ENTER to kick off.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then
http://localhost:8080). No network needed. `main.ts` hands the game in:
it copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` — run `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## License

MIT — see [LICENSE](LICENSE).
