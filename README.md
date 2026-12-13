# Lantern Labyrinth — The Sunken Observatory

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/BIDGDCB/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/BIDGDCB/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

A torch-lit procedural maze game: gather star keys, dodge shade wisps, follow compass trails and escape through the portal. The map fills as you explore; every run is timed and counted, and each level is bigger, darker and richer.

![gameplay](screenshots/1-play.jpg)

## How to play

Move with WASD / arrow keys, click any tile to pathfind there, or swipe / use the on-screen pad on touch. Shift sprints, H burns a compass hint (3 per level), P pauses, N starts a new maze. Collect every star key to unseal the exit portal, grab sun-gems for score, and avoid the wisps — one touch costs a heart and sends you back to the entrance.

## Run it

Static files, no build step and no network: serve `game/` with any static
server (`node serve.ts`, then open the printed local address) or hand the
entry in with `MAKEFUN_OUTPUT_DIR=out node main.ts`, which copies `game/`
and `screenshots/` to the output directory and writes `dossier.json`.

## Layout

- `game/index.html` — page, layout and styles
- `game/src/` — the game's own source, one job per file
- `main.ts` — copies the game and screenshots out and builds the dossier
- `vendor/makefun-game.ts` — make.fun's dossier library, unchanged
- `screenshots/` — real renders of the game

Built for the make.fun bounty [best-maze-game-20261212-1200](https://make.fun/bounty/best-maze-game-20261212-1200?ref=6s2kbv28).
