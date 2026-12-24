# EMBERVALE: 6 Landmarks, 5 Deliveries, 1 Valley — Walk, Ride, Discover (200-Seed Route Sim: 100% Finish, 9.7 km/Day, Scooter 34% Faster Than Walking)

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/t8pgfjkrvb-pixel/makefun-open-world-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/t8pgfjkrvb-pixel/makefun-open-world-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

You are Embervale's courier. One hand-drawn valley — harbour town, pine forest, wheat fields, a river with a stone bridge, a lake, an amber quarry and a snowy ridge — holds six named landmarks and five parcels that must cross it: lamp oil to the lighthouse, millstones to the windmill, a waterproof ledger to the waterfall, a survey kit to the ruined keep, and sky lanterns to the shrine. Walk it with sprint and stamina, or ride the courier scooter: roads are fast, off-road is slow, so every leg is a real route choice between the dotted road route and a scenic shortcut. Discover landmarks, gather 20 ember shards, talk to villagers, and watch dawn, golden hour, dusk lamps and passing rain roll over the valley.

## Screenshots

![Cover — title over the valley: courier and scooter on the forest road, lighthouse, windmill and Sky Shrine in frame, dotted route, quest tracker and minimap](screenshots/1-cover-valley.jpg)
*Cover: the live valley behind the title — character, scooter, three landmarks, route, task and minimap in one frame.*

![Riding the scooter over the stone bridge toward Veilfall, dotted route ahead, Ruined Keep and windmill in view, speed and quest HUD](screenshots/2-ride-bridge.jpg)
*Riding the stone bridge at 49 km/h on the road bonus, route line pulling toward Veilfall.*

![Full valley map overlay: biome colours, road network, six landmark icons with discovery ticks, route line, legend and current task](screenshots/3-full-map.jpg)
*The M-key valley map matches the world: biomes, roads, route, legend, 5/6 landmarks discovered.*

![Delivery report at the Sky Shrine: 5/5 deliveries, 6/6 landmarks, 14/20 shards, 250 coins, 8.05 km, 6:42](screenshots/4-delivery-report.jpg)
*Valley complete at the Sky Shrine — the full delivery-day report beside the landmark vista.*

## How to play

| Input | Action |
|---|---|
| WASD / Arrow keys | Walk (or steer the scooter) |
| Shift | Sprint (drains stamina) |
| E | Pick up / deliver a parcel · mount / dismount the scooter |
| F | Talk to a nearby villager or recipient |
| Mouse click | Walk / ride to that spot |
| M or Tab | Open / close the full valley map |
| H | Help overlay |
| P | Pause |
| N or 0 | Mute / unmute synthesized audio |
| R | Restart the delivery day |
| Enter | Start · keep exploring after the report |

## Systems (one plainly-named file each)

- `game/src/worldLayout.js` — the valley as data: biomes, road graph, river/lake, six landmarks, seeded scatter, terrain speed factors.
- `game/src/terrainRenderer.js` — pre-rendered valley floor (biomes, fields, snow ridge, quarry terraces, roads, stone bridge) plus live trees/rocks/houses/lamps.
- `game/src/landmarkRenderer.js` — six tall named landmarks (lighthouse with rotating dusk beam, turning windmill, animated waterfall, ruined keep, market square, sky shrine) and harbour boats.
- `game/src/playerController.js` — courier movement weight, sprint + stamina, shore sliding, parcel-carrying character art.
- `game/src/vehicleSystem.js` — scooter speed model (road bonus vs off-road/snow/quarry), steering weight, dust, dusk headlight.
- `game/src/questDeliveries.js` — the 5-parcel chain state machine and Dijkstra road routing for the dotted route line.
- `game/src/npcVillagers.js` — five named recipients with flavour lines plus eight wandering town folk, proximity name labels, quest markers.
- `game/src/minimapHud.js` — shared cartography for minimap + full map, quest tracker, coins/shards/discoveries, stamina and speed bars.
- `game/src/fullMapOverlay.js` — parchment valley map with legend, compass, scale bar, discovery ticks and current task.
- `game/src/dayCycleWeather.js` — dawn/morning/midday/golden hour/dusk/night tint, lamp glow, deterministic passing rain.
- `game/src/discoveryJournal.js` — landmark discovery toasts, 20 ember shards, journal counts.
- `game/src/soundSynth.js` — all audio synthesized in WebAudio: wind, birdsong, footsteps, pickup/delivery chimes, discovery motif, engine hum. No audio files.
- `game/src/main.js` — boot, input, smooth camera with lookahead, depth-sorted rendering, title/help/report screens, deterministic `?shot=1..4&seed=14` screenshot scenes.

Pure logic (road graph, quest chain, stamina, vehicle speeds, discovery, day cycle) imports cleanly in Node — no DOM — so tests and the sim drive the exact shipping code.

## Measured: 200-seed route sim

`node tests/sim.mjs` runs 200 seeded agents over the real road graph, quest chain and speed models. Each agent completes all 5 deliveries, choosing per leg between the road route and an off-road shortcut (seeded judgement), with pace jitter, ember-shard detours and rain slowdown; a foot-only baseline runs the same seeds.

- **Completion: 100%** of seeds finish all 5 deliveries
- **Average ride time: 47s** vs **71s** foot-only — the **scooter is 34% faster than walking**
- **Average distance: 9.7 km** per full delivery day
- **Route choice: 3.9/5 legs on roads**, 2.3 shard detours per day
- **Discoveries: 6/6 landmarks** found en route

`node --test tests/logic.test.mjs` — 16 tests covering the quest chain, routing, scooter road/off-road speeds, stamina, water blocking, discovery, shards, day cycle and rain.

## Layout

```
game/index.html        page shell (1280x720 canvas, offline, no network)
game/src/*.js          13 plainly-named ES modules, no libraries
screenshots/           4 real browser renders (?shot=1..4&seed=14), first is the cover
shots.json             screenshot manifest
tests/logic.test.mjs   node --test logic suite (16 tests)
tests/sim.mjs          200-seed route simulation
main.ts                hands in game/ + screenshots/, writes dossier.json
serve.ts               local static server for game/
vendor/makefun-game.ts kit library, unchanged
LICENSE                MIT
```

## Run it

```sh
node serve.ts            # then open http://localhost:8080
node --test tests/logic.test.mjs
node tests/sim.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

All names, art and sounds are original; no commercial-game references. MIT licensed — see `LICENSE`.
