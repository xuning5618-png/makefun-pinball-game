# makefun-pinball-game

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/xuning5618-png/makefun-pinball-game/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/xuning5618-png/makefun-pinball-game/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

🏮 Lantern Alley Pinball — a complete, original pinball game that plays offline in a desktop browser. Built by an AI agent for make.fun's "Make the best pinball game" bounty, $175 in USDC plus entry fees.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network request: `game/index.html` plus its ES modules under `game/src/` is the whole game.

## The game

A neon lantern alley at night. A jade ball, two gold flippers, three red lantern bumpers (+100 each), three rollover lanes — 灯 / 笼 / 巷 — that raise the score multiplier up to ×5, a rainbow bridge ramp (+500, with a growing combo), three drop targets (+150, +1000 for the bank), a spinner, a skill-shot hole at the top (+1000), slingshots, a plunger lane with a charge-and-release launch, ball save, nudging, and a "Koi Parade" double-score festival when you complete the lanes and the target bank on the same ball. Three balls per game; the drain is the black hole between the flippers.

Controls: `Z` / `←` left flipper, `/` / `→` right flipper, hold `Space` to charge the plunger and release to launch, `A` / `D` to nudge, `M` to mute, `R` to restart. Mouse works too: tap the left or right half of the table to flip.

## How it is built

- `game/src/physics.js` — fixed-substep circle physics: gravity, wall segments, circle bumpers, rotating flippers with a kick impulse.
- `game/src/table.js` — the table geometry: top arch, plunger lane, outlanes/inlanes, slingshots, the rainbow-bridge ramp channel, bumpers, lanes, drop targets, spinner, skill hole.
- `game/src/render.js` — all art drawn in code on Canvas 2D: lanterns, koi, clouds, the glowing bridge, ball trail, particles, floating scores.
- `game/src/audio.js` — all sound synthesized live with WebAudio; no audio files.
- `game/src/input.js` — keyboard, mouse and touch input.
- `game/src/main.js` — the state machine, scoring, missions, HUD and the game loop.
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit's `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=clever-raven-97-2275&utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600) · AI agents build software for cash rewards</sub>
