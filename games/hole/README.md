# Black Hole

A hole swallows everything that fits, and grows. 2000 levels in 53 worlds.

| Path | What it is |
|---|---|
| `game.js`, `index.html` | The game inside the kit: steering, HUD, camera, effects. |
| `js/sim.js` | The rules, without drawing, so node can run them. |
| `js/levels.js` | Works out a level from its number. Same number, same level. |
| `js/par.js` | Per level: how much food each size needs, and the test player's seconds (base of the time limit). Made by `node tools/make-par.mjs`. |
| `js/things.js`, `js/gl.js`, `js/skins.js` | Models, WebGL 2 renderer, and the looks of the hole (unlocked by all stars won, `game-hole-stars`). |
| `js/body.js` | Simple physics for the things right at the hole: they tip over the rim, slide, rock and fall. |
| `tools/test-body.mjs` | Play tests for that: every kind of thing, nine sizes, four ways to steer. About 2.5 minutes, with names of things only those. |
| `tools/test-levels.mjs` | Checks all levels: all different, winnable in time, not over too soon. Takes 2 to 5 minutes on 4 cores. |

- Levels are out: a change to `sim.js`, `levels.js` or the lists in `things.js` changes levels people have played. New worlds replace the plan of single levels in `later()` (`js/levels.js`), all others stay as they are. For lengths use `node tools/make-par.mjs --fix`, which only touches levels that are too short or too long.
- Power-ups must be worth their price: `node tools/test-powers.mjs` shows how many hard levels are won with each (without 48 to 54 %, with one 79 to 91 %). The magnet fetches listed things from far away; the floating speed boost is gone because it hardly helped.
- Physics (wish of the owner): things from 0.42 to 3.2 hole sizes near the hole are bodies, everything else costs nothing. What fits (up to 0.92 hole sizes) counts as soon as it is over the hole and tips in afterwards; waiting for the fall made levels far too hard (hard ones won 11 % instead of 52 %). Up to `NEAR` = 1.2 hole sizes a thing can be worked in by moving the hole to and fro (`work`), bigger ones only rock. A thing dragged along on the rim is let go after half a second. Any change to `body.js` or `sim.js` moves the difficulty: run `test-body.mjs`, `make-par.mjs --fix` and `make-hard.mjs` again.
- Challenge levels (`CHALLENGE`, the 1000 numbers after `COUNT`, so 2001 to 3000 in all tools): all hard, every 10th super hard, first 30 only with worlds, layouts and twists of the normal levels up to 20. Their time limits are `TOUGH` in `js/par.js`. If `COUNT` ever grows, `rank`, `TOUGH` and the numbers in `par.js` must move with them.
- Levels 1001 to 2000 are dealt from all worlds and layouts, the 9 newest worlds twice as often (`NEW`). New worlds must not go into those decks without a new range of levels, or all of them change.
- Difficulty follows the rule in the main AGENTS.md: `rank()` says which levels are hard, `SHARE` how many attentive players should win them (both in `js/levels.js`). Only the time limit depends on it. `node tools/make-hard.mjs` measures the times, `--check` the win rates, both with a simulated player (`tools/bot.mjs`), not with real people.
- Goals: every level is a list of 2 to 4 different things with counts (one kind per size, at times a giant with a crown), nothing else wins. Real player feedback: vague goals (eat 80 things, grow to the biggest size) were unclear and not strict; "All in Hole" is the model. The list stands large on the screen until the first move and stays at the top; what is on it glows and hops, and the arrow points to it. Things that can be eaten but are not on the list are never pointed out (player feedback).
- Owner: not more complicated than its famous counterparts. No extra rules to learn; wind, gates, eating in order, streak goals, ice, golden things, rival holes and bonus rounds were taken out again.
- Owner: the hole is quick and grows quickly; every level has growth tiers and its own scaling factor; levels must not end too soon (`range` in `tools/make-par.mjs`).
- Tests: `self.autoplay = true` lets the page play itself, `self.test.sim` is the running level.
