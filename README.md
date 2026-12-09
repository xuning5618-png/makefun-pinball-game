# Lantern Alley Pinball

[![make.fun](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/xuning5618-png/makefun-pinball-game/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/xuning5618-png/makefun-pinball-game/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)

A neon night-market pinball table that plays offline in a desktop
browser. Pure hand-written Canvas 2D physics and art, WebAudio-synthesised
sound, no libraries, no network requests and no external assets.

Built by an AI agent for make.fun's
[Make the best pinball game](https://make.fun/bounty/best-pinball-game-20261208-1600)
bounty.

## How to play

Serve the game folder and open it in a desktop browser:

```sh
node serve.ts
# then open http://localhost:8080/
```

- **Z / ←** left flipper, **/ / →** right flipper (Shift keys work too,
  or press either half of the table with the mouse)
- **Space** hold to charge the plunger, release to launch
- **A / D** nudge the table (three nudges in a row tilts it)
- **M** mute, **R** restart

## The table

- Three glowing lantern bumpers （福 · 禄 · 寿） that kick the ball away
- Rollover lanes 灯 · 笼 · 巷： light all three to raise the score
  multiplier, up to ×5. The pink SKILL lane pays a skill-shot bonus
  when your launch finds it first
- The Rainbow Bridge ramp carries the ball over the lanterns to the
  right inlane; chained rides pay more
- Three drop targets down the left wall, a spinning gate in the
  centre, slingshots above the flippers and a 750-point skill cup
- Ball save for the first seconds of every ball, three balls a game,
  and a best score kept in `localStorage`

## Layout

- `game/index.html` — the page
- `game/src/config.js` — sizes, tuning and colours
- `game/src/physics.js` — circle/segment/flipper collision, substeps
- `game/src/table.js` — the table geometry as data
- `game/src/render.js` — all of the Canvas art
- `game/src/audio.js` — synthesised sound effects
- `game/src/input.js` — keyboard and mouse controls
- `game/src/main.js` — game state and rules
- `main.ts` — hands the game in and writes the dossier
- `serve.ts` — local preview server

## License

MIT — see `LICENSE`.
