# LANTERNFALL — Keeper of the Last Light

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/muhamadyusufseptian6-lab/makefun-best-arcade-game-20261201-2000-r2/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/muhamadyusufseptian6-lab/makefun-best-arcade-game-20261201-2000-r2/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**Catch the falling starlight before the lantern dies.** An original arcade
catcher for the [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000)
bounty ($100, top 50 share the pot).

## The game in numbers

- **LIGHT 90s** — the named deadline. The lantern burns 90 seconds; at 0 the night takes the valley and the run ends.
- **Shard +10** — caught in the lantern rim; each catch buys **+1s LIGHT**.
- **Sunshard +50** — spawns only at the far left/right edges; **+3s LIGHT**. The run out there is the risk.
- **Combo ×1–×8** — every 2 catches in a row add a multiplier; a shard hitting the ground breaks the streak.
- **Danger catch +25, −5s LIGHT** — press **SPACE** (or click) to snuff an ember near the rim. Points now, oil burned.
- **Wave +1 every 15 catches** — fall speed +22 px/s per wave; patterns escalate rain → drift → burst → ember wall with one safe gap.
- **3 flames** — an ember touching the keeper burns one. No flames left and the lantern shatters.

## How to play

Move with **← →** / **A D** or the **mouse**. **SPACE** snuffs a nearby
ember (+25, −5s LIGHT). **H** help, **P** pause, **R** instant restart,
**M** sound. The run ends when LIGHT hits 0 or the last flame burns out.

## Play it

```sh
node serve.ts   # then open http://localhost:8080
```

Static files only — `game/index.html` plus its ES modules, no build step,
no network request, no library. Sound is synthesised with Web Audio.

## Layout

- `game/index.html` + `game/style.css` — shell, HUD, overlays
- `game/src/config.js` — every tuning number, once
- `game/src/rng.js` — seeded randomness (deterministic replays)
- `game/src/keeper.js` — the lantern: movement, catch window, autopilot
- `game/src/falling.js` — shards, sunshards, embers + the 4 spawn patterns
- `game/src/scoring.js` — score, combo, wave, flames, LIGHT
- `game/src/particles.js` — pooled bursts + floating score text + shake
- `game/src/render.js` — the valley, the sky, the falling light
- `game/src/hud.js` — DOM HUD, banners, help + game-over overlays
- `game/src/shots.js` — deterministic screenshot presets (`?shot=cover|play|over&seed=7`)
- `game/src/main.js` — boot, fixed-step loop, input, state machine
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output`, writes `dossier.json`
- `screenshots/` — 3 real renders of the game's own code (cover first)

## Verify it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`out/` holds `game/`, `screenshots/` and `dossier.json` (≤1.5 MiB).
Two runs write byte-identical bytes.

## Referral

Built with make.fun — try it with referral code **515temp1**.
