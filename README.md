# 滇池黄昏 · Dianchi Dusk

An original open-world game set in a 1996 lakeside village on Dianchi Lake,
Yunnan, at sunset. You are a boy with a red scarf. Tonight's task: light the
eight sky lanterns along the route from the fishing dock, past the village
shop and the white-walled houses, up to the five-storey pagoda — on foot,
or in the village's red pickup truck. The village is alive: six neighbours
wander and talk (F), a dog follows you, twelve memory postcards hide around
the shore and streets, teal race gates time a pickup run from the north road
to the pagoda, and as each lantern lights the dusk deepens — stars, a moon,
fireflies and 64 floating lanterns rising at the finale.

## Play

Serve `game/` with any static HTTP server and open `game/index.html` in a
desktop browser. The game loads nothing from the network.

- **WASD / arrows** — move (drive when in the truck)
- **Shift** — run · **Space** — jump
- **E** — get in / out of the red pickup
- **Mouse drag** — camera · **Wheel** — zoom
- **C** — cinema camera · **M** — generative pentatonic music, lake wind,
  gulls, footsteps and engine, all synthesised
- **F** — talk to villagers · **P** — photo mode · **R** — restart

The world holds a route and a map (the round minimap, top right), landmarks
(the pagoda, the shop with its red sign, the dock and sailboats), red-billed
gulls over the water, cooking smoke, power lines, street lamps, and 64
floating lanterns on the lake that all rise when the eighth post is lit.

## Layout

- `game/index.html`, `game/style.css` — page and editorial dusk interface
- `game/js/game.js` — input, movement, driving, camera, task logic
- `game/js/world.js` — procedural lake, village, pagoda, nature, sky
- `game/js/actors.js` — the boy and the pickup truck
- `game/js/interface.js` — task card, compass, minimap, ambience
- `game/js/expansion.js` — villagers and dialogue, the dog, postcard hunt,
  race gates, market stalls, rice terraces, bridge, windmill, night sky,
  fireflies, route beacon and the generative score
- `game/vendor/three.min.js` — vendored Three.js (MIT)
- `main.ts` + `vendor/makefun-game.ts` — the make.fun hand-in
- `screenshots/` — three renders of the game itself

Original idea, art, names and sound. MIT licensed; see `LICENSE`.

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/tongqx2-ui/dianchi-dusk-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/tongqx2-ui/dianchi-dusk-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
