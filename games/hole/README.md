# Black Hole

A hole swallows everything that fits, and grows. 2000 levels in 53 worlds.

| Path | What it is |
|---|---|
| `game.js`, `index.html` | The game inside the kit: steering, HUD, camera, effects. |
| `js/sim.js` | The rules, without drawing, so node can run them. |
| `js/body.js`, `js/shape.js` | The physics: real rigid bodies with their real outline, against the ground, the drawn rim and each other. |
| `js/levels.js` | Works out a level from its number. Same number, same level. |
| `js/par.js` | Per level: how much food each size needs, and the test player's seconds (base of the time limit). Made by `node tools/make-par.mjs`. |
| `js/things.js`, `js/gl.js`, `js/skins.js` | Models, WebGL 2 renderer, and the looks of the hole (unlocked by all stars won, `game-hole-stars`). |
| `tools/test-levels.mjs` | Checks all levels: all different, winnable in time, not over too soon. Takes 2 to 5 minutes on 4 cores. |
| `tools/test-body.mjs` | Every kind of thing at the hole, all sizes, several ways to steer: falls in, doesn't cut into the ground, shake or stay stuck. |

- Physics: everything the hole or another moving thing touches is a rigid body, one set of rules for all sizes: weight, contact, friction, momentum. Nothing leans, returns or gets pulled in by a script; don't add such effects (Jeremias asked for that). Two helpers keep a level going: what fits but is stuck in the hole for half a second, or is just too big and hangs there for 1.5 s, squeezes through. A thing counts when the middle of its weight drops below the ground. After changes look at slow-motion pictures of ordinary play, not only at numbers.
- Levels are out: a change to `sim.js`, `levels.js` or the lists in `things.js` changes levels people have played. New worlds replace the plan of single levels in `later()` (`js/levels.js`), all others stay as they are. For lengths use `node tools/make-par.mjs --fix`, which only touches levels that are too short or too long.
- Power-ups must be worth their price: `node tools/test-powers.mjs` shows how many hard levels are won with each (without 48 to 54 %, with one 79 to 91 %). The magnet fetches listed things from far away; the floating speed boost is gone because it hardly helped.
- Challenge levels (`CHALLENGE`, the 1000 numbers after `COUNT`, so 2001 to 3000 in all tools): all hard, every 10th super hard, first 30 only with worlds, layouts and twists of the normal levels up to 20. Their time limits are `TOUGH` in `js/par.js`. If `COUNT` ever grows, `rank`, `TOUGH` and the numbers in `par.js` must move with them.
- Levels 1001 to 2000 are dealt from all worlds and layouts, the 9 newest worlds twice as often (`NEW`). New worlds must not go into those decks without a new range of levels, or all of them change.
- Difficulty follows the rule in the main AGENTS.md: `rank()` says which levels are hard, `SHARE` how many attentive players should win them (both in `js/levels.js`). Only the time limit depends on it. `node tools/make-hard.mjs` measures the times, `--check` the win rates, both with a simulated player (`tools/bot.mjs`), not with real people.
- Goals: every level is a list of 2 to 4 different things with counts (one kind per size, at times a giant with a crown), nothing else wins. Real player feedback: vague goals (eat 80 things, grow to the biggest size) were unclear and not strict; "All in Hole" is the model. The list stands large on the screen until the first move and stays at the top; what is on it glows and hops, and the arrow points to it. Things that can be eaten but are not on the list are never pointed out (player feedback).
- Owner: not more complicated than its famous counterparts. No extra rules to learn; wind, gates, eating in order, streak goals, ice, golden things, rival holes and bonus rounds were taken out again.
- Owner: the hole is quick and grows quickly; every level has growth tiers and its own scaling factor; levels must not end too soon (`range` in `tools/make-par.mjs`).
- Tests: `self.autoplay = true` lets the page play itself, `self.test.sim` is the running level.
