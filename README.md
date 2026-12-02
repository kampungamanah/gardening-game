# 🌱 Verdant Acres

[![Bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/kampungamanah/gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/kampungamanah/gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

**Verdant Acres** is an original, offline HTML5 gardening game, built for the
[best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200)
on make.fun.

Till the soil with your hoe, plant seeds from the seed shop, water them with
your watering can (refill it at the pond), and harvest ripe crops to sell.
Six crops — lettuce, carrot, sunflower, tomato, strawberry and pumpkin — grow
on different schedules and pay off differently, and each one loves a different
season: in-season crops grow twice as fast, out-of-season ones crawl, and
almost nothing grows in winter. Weeds slow a plot down and aphids eat a crop
in two days if you don't net them. Every action costs energy, so each day is a
small puzzle of what to plant, what to water, and what to leave.

Earn **1000 coins before Day 28 ends** to win the Harvest Festival — or keep
gardening in endless mode after you win.

## How to play

- **Mouse / keyboard:** click a tool (or press `1–5`), then click a plot.
  `Q`/`E` pick a seed, `Space` ends the day, `M` mutes, `H` shows help,
  `R` restarts.
- **Tools:** Hoe (till soil, pull weeds) · Seeds (plant) · Watering Can
  (water; crops only grow overnight when wet) · Harvest Basket (pick ripe
  crops) · Bug Net (shoo aphids).
- **Seasons:** Spring → Summer → Autumn → Winter, 7 days each, shown on the
  season calendar at the top. The seed shop marks each crop's favoured season
  with a ★.

## Run it

No build step, no network — just static files under `game/`:

```sh
node serve.ts   # then open http://localhost:8080
```

All art is drawn in code on the canvas and all sounds and music are
synthesised with WebAudio, so the game plays fully offline.

## Layout

- `game/index.html` — the page, one canvas
- `game/src/config.js` — crops, seasons, prices, layout
- `game/src/world.js` — garden state, growth, pests, days, economy
- `game/src/render.js` — all canvas drawing (plants, HUD, calendar, panels)
- `game/src/input.js` — mouse and keyboard intents
- `game/src/audio.js` — synthesised sound effects and music
- `game/src/shots.js` — deterministic staged scenes for the screenshots
- `game/src/main.js` — game loop and wiring
- `main.ts` — the make.fun hand-in program (writes `game/`, `screenshots/`,
  `dossier.json` to `/output`)
- `screenshots/` — three real renders of the game's own code

## License

MIT — see [LICENSE](LICENSE).
