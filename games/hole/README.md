# Black Hole

A hole swallows everything that fits, and grows. 1000 levels in 35 worlds.

| Path | What it is |
|---|---|
| `game.js`, `index.html` | The game inside the kit: steering, HUD, camera, effects. |
| `js/sim.js` | The rules, without drawing, so node can run them. |
| `js/levels.js` | Works out a level from its number. Same number, same level. |
| `js/par.js` | Per level: how much food each size needs, and the test player's seconds (base of the time limit). Made by `node tools/make-par.mjs`. |
| `js/things.js`, `js/gl.js`, `js/skins.js` | Models, WebGL 2 renderer, and the looks of the hole (unlocked by all stars won, `game-hole-stars`). |
| `tools/test-levels.mjs` | Checks all levels: all different, winnable in time, not over too soon. About 1.5 minutes on 4 cores. |

- Levels are out: a change to `sim.js`, `levels.js` or the lists in `things.js` changes levels people have played. New worlds, goals and rules replace the plan of single levels in `later()` (`js/levels.js`), all others stay as they are. For lengths use `node tools/make-par.mjs --fix`, which only touches levels that are too short or too long.
- Owner: the hole is quick and grows quickly; every level has growth tiers and its own scaling factor; levels must not end too soon (`range` in `tools/make-par.mjs`).
- Tests: `self.autoplay = true` lets the page play itself, `self.test.sim` is the running level.
