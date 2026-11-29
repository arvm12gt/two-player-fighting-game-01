# Ember Clash — Two-Player Fighting Game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/arvm12gt/two-player-fighting-game-01/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/arvm12gt/two-player-fighting-game-01/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember Clash** is an original two-player fighting game for one keyboard, set
in **Neon Harbor Arena — Dock 7, The Crumbling Ring**. Two named fighters —
**Ember Voss**, the dockside brawler, and **Frost Ilya**, the glacier duelist —
trade blows in front of a live crowd while the ring itself falls apart under
them. First to 2 rounds takes the night.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step, no install.

| | P1 — Ember (left) | P2 — Frost (right) |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Punch (fast, short) | F | , |
| Kick (slow, long, cracks the ring) | G | . |
| Super (needs a full meter) | H | / |

Enter starts, M mutes. Click START on the title screen, then each player
locks in a fighter on the character-select screen (mirror matches allowed).

## What makes it different

- **Named fighters, not stickmen.** Ember and Frost have distinct silhouettes,
  colours, speeds, reach and supers: Ember's **Inferno Rush** fire wave vs
  Frost's **Glacier Lance** ice wave.
- **A ring that breaks.** The floor is eight tiles. Heavy kicks and supers crack
  them; the two edge tiles can drop clean off, opening a ring-out gap. Get
  knocked back over an open gap and the round ends on the spot.
- **A crowd that watches.** Ninety spectators in three rows bounce, raise
  their arms and shout ("K.O.!", "COMBO ×12!", "THE RING BREAKS!") as the
  fight heats up.
- **Real fighting-game feel.** Hitstop on every connect, block with chip
  damage, combo counter with callouts, super meter that builds on hitting and
  being hit, damage numbers, hit sparks, screen shake — and a slow-motion
  K.O. finish (×0.25) before the round is awarded.
- **Full match structure.** Character select, round intros ("ROUND 2 — FIGHT!"),
  99-second timer, best-of-3 rounds, timeout decisions, match-end screen and
  run-it-back.
- **Synthesized sound.** Every punch, kick, block, super and crowd cheer is
  built with WebAudio at run time; a bassline loop drives the fight. No audio
  files.

## Layout

- `game/index.html` — the page; `game/src/` is split by job: `config.js`
  (fighters, moves, stage), `input.js` (two keyboards on one keyboard),
  `audio.js` (synth SFX + music), `fighter.js` (state machine), `stage.js`
  (crumbling floor, crowd, particles), `render.js` (all canvas drawing +
  HUD), `game.js` (match flow, combat, slow-mo KO, showcase frames),
  `main.js` (boot + 60fps loop).
- `main.ts` — the make.fun entrypoint: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with the kit's
  `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game: the K.O. poster frame, a
  mid-fight block, character select, and the round intro.

## Entry

Built for the make.fun bounty
[best-two-player-fighting-game-20261129-1200](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).
All art, names, music and code are original to this entry.

**Fix (2026-11-30, round-2 resubmission):** the first submission's dev grade
run failed with exit code 1 — `main.ts` removed the output directory itself
with `rmSync(outDir, …)`, but in the grader that directory is a root-owned
mount point the program cannot remove (EACCES). `main.ts` now clears only the
entries inside the output directory, making each tree writable first (files
copied out of the read-only repo keep mode 0444/0555). Verified in a
grader-like sandbox (read-only repo copy, root-owned 0777 out dir, run as uid
65534, cwd `/`): exit 0, and `dossier.json` is byte-identical across fresh,
re-run and stale-file runs (705,257 bytes).
