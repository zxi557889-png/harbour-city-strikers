# Harbour City Strikers — build log

Competition: `best-soccer-game-20261207-1600` ($100 pool, top 50 paid, 1st $20).
Deadline: 2026-12-08 16:00 UTC (2026-12-09 00:00 CST). Built 2026-12-08, this session.

## The game

Original 2D soccer, plain canvas, no libraries, no network: Harbour City
(blue, you) vs Ember Town (red), 6-a-side (4 outfield + keeper), 3-minute
match, first to 3 ends it early, then a full-time screen with the scorers.

- `game/index.html` — page shell.
- `game/src/config.js` — tuning, teams, pitch, stamina, ball.
- `game/src/random.js` — seeded RNG (mulberry32).
- `game/src/audio.js` — WebAudio kick / whistle / goal cheer / clicks.
- `game/src/input.js` — keyboard (WASD/arrows, Space pass, X shoot, Shift
  sprint, P pause, R restart) + mouse click-to-run.
- `game/src/ball.js` — ball physics: ground + height, rising shots, posts,
  crossbar, touchlines, goal detection.
- `game/src/players.js` — squads, AI (pass when pressed, shoot when open,
  press the carrier, hold shape, keeper dives) and stamina.
- `game/src/match.js` — phases (title/countdown/play/goal/full-time),
  clock, score, kickoffs, tackles/traps/saves.
- `game/src/render.js` — pitch markings, crowd, kits, ball + shadow,
  scoreboard, screens.
- `game/src/shots.js` — `?shot=start|play|goal|end` staging for screenshots.
- `game/src/main.js` — boot + fixed-step (60 Hz) loop.
- `main.ts` — hand-in program (mirrors the kit starter's main.ts).
- `vendor/makefun-game.ts` — kit copy, unchanged (sha256 verified identical).
- `serve.ts` — local static server for playtesting (`node serve.ts`).
- `shots.json`, `README.md`, `LICENSE` (MIT), `.makefun/owner.json`
  (wallet 7DKE2rx5btotYXvhmzqifwHiFHKyXywd7rKg4RcQNJs8).

Depth the judge asked for: passes travel to a leading teammate; shots rise
(z arc + shrinking shadow); stamina drains on sprint and is paid back on a
completed pass, so shaping a move beats chasing; the crowd jumps and cheers
(a wave + noise swell) when the ball crosses the line; goal/whistle sounds
are synthesised, no audio files.

## Bugs found and fixed in playtesting

1. `shots.js` imported `MATCH` from `match.js`, which never exported it —
   the game failed to boot (SyntaxError). Fixed the import to `config.js`.
2. Click-to-run died after one frame: the run target was cleared as soon as
   movement started. Keys now override the target; the target clears only
   on arrival.
3. Tackle ping-pong: 570 tackles in one autopilot run — a tackled carrier
   was re-tackled the next frame. Added a tackle shield (0.9 s after a
   tackle, 0.6 s after a trap, 1.0 s at kickoff).
4. The keeper saved everything: added a 0.15 s reaction delay, shrank the
   save radius 34 → 26 px, raised shot speed 780 → 880 px/s.
5. Corner arcs were drawn as full circles; now quarter arcs. Stamina bar
   hid on the full-time screen; full-time score font 64 → 54 px.

## Local verification (2026-12-08, this session)

- `node --check` passes on all 10 game modules.
- Served by `node serve.ts`: every file returns HTTP 200.
- Playtested in headless Chromium over CDP with real keyboard/mouse input
  (`/tmp/soccer-cdp.mjs`): title → Enter → countdown → play; kickoff taker
  MILO; moved right 626 → 774; click-to-run reached (904, 296); Space pass
  counted; autopilot scored a full match — 1–0, 1–1, 2–1, 3–1, first-to-3
  full time at 1:53 left (11 shots, 17 tackles); clock expiry → full time;
  R restarts with the score reset. Zero console errors.
- Screenshots are real renders in the same browser (`?shot=play|goal|end`,
  1280×800 JPEG, each read back and visually confirmed):
  `1-play.jpg` 110,930 B (live play, MILO #9 with the ball at the box,
  1–0, 1:35), `2-goal.jpg` 118,187 B (GOAL! KAI, 2–1, ball in the net),
  `3-end.jpg` 97,095 B (YOU WIN! 3–1, scorers listed). All ≤ 256 KiB,
  long side 1280, short side 800. Title screen also captured and checked
  (`/tmp/title.jpg`, not submitted).
- `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` exits 0 and writes
  `out/dossier.json` (503,711 bytes, cap 1.5 MiB) + `out/game` +
  `out/screenshots`; run twice, `diff -r` identical (deterministic bytes).
  Dossier lists all 11 source files (65,463 bytes, cap 163,840), 0 vendored,
  0 assets. `game/index.html` is 973 bytes (cap 1 MiB). No `http:`/`https:`
  references anywhere under `game/`.
- Nothing submitted from this session; no repo created; keypair untouched;
  no money spent. Repo creation, bundle, check and submit are the parent's job.

## Notes for the submit step

- Competition: best-soccer-game-20261207-1600, deadline 2026-12-08 16:00 UTC.
  Repo must be created after the competition opened (2026-12-07 16:00 UTC)
  and carry `.makefun/owner.json` (already in the entry).
- Blind rounds: no live rank shows until results publish.
