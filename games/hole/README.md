# Black Hole

A hole swallows everything that fits, and grows. 100 levels, each in a world of its own mix.

| Path | What it is |
|---|---|
| `game.js`, `index.html` | The game inside the kit: steering, HUD, camera, effects. |
| `js/sim.js` | The rules, without drawing, so node can run them. |
| `js/body.js`, `js/shape.js` | The physics: real rigid bodies with their real outline, against the ground, the drawn rim and each other. |
| `js/levels.js` | Works out a level from its number. Same number, same level. |
| `js/times.js` | Per level: the time limit, and steps that make it longer. Made by `node tools/make-times.mjs`. |
| `js/things.js`, `js/gl.js`, `js/skins.js` | Models, WebGL 2 renderer, and the looks of the hole (unlocked by all stars won, `game-hole-stars`). |
| `tools/test-levels.mjs` | Checks all levels: the lists, how long they take, how much is swallowed at once. |
| `tools/bot.mjs` | The test player: sees only what is on the screen, searches, makes mistakes. |
| `archive/` | The 3000 older levels, not in the game. |
| `tools/test-body.mjs` | Every kind of thing at the hole, all sizes, several ways to steer: falls in, doesn't cut into the ground, shake or stay stuck. |

- Speed: the graphics chip is the limit, not the script. No `discard` in the shaders of things, shadows and the wide ground (tablets then skip hidden pixels); things are drawn before the ground; every thing comes in eight finenesses (`FINE` in js/gl.js), chosen by its size on the screen, shadows half as fine; what is outside the picture is not drawn. On an iPad (7th generation) the number of triangles counts most. At most `MOST` pixels while things move, all of them while paused; `measure()` in game.js goes lower when frames stay slow. The physics uses the `low` meshes: don't change those.
- Physics: everything the hole or another moving thing touches is a rigid body, one set of rules for all sizes: weight, contact, friction, momentum. Nothing leans, returns or gets pulled in by a script; don't add such effects (Jeremias asked for that). Two helpers keep a level going: what fits but is stuck in the hole for half a second, or is just too big and hangs there for 1.5 s, squeezes through. A thing counts when the middle of its weight drops below the ground. After changes look at slow-motion pictures of ordinary play, not only at numbers.
- Owner (2026-12-29), after playing: 100 good levels come first, don't work on the archived ones. A round hole only, just its colours change. No crown on a common thing as something to find.
- Levels: every size of the hole has one kind of thing to find, one or two more of it than needed, far from each other among groups of other things (`GROUP` in `js/levels.js`). `DULL` things are never to be found, and nothing that looks like another thing in the level (`LOOKALIKE`).
- Growth: everything of a size found makes the hole grow at once, and anything swallowed charges it up (the ring), whichever comes first.
- Nothing is ever pulled in by itself. The old frenzy after quick eating and the whirl at the end of a level are gone because they felt like an uncontrolled magnet. The bought magnet only pulls what is on the list.
- Searching is the game: arrow and glow only come as a hint after `HELP` seconds without a find. Things that can be eaten but are not on the list are never pointed out (player feedback).
- Difficulty follows the rule in the main AGENTS.md: `rank()` says which levels are hard, `SHARE` how many attentive players should win. Only the time limit depends on it. `node tools/make-times.mjs --check` prints the win rates of the simulated player, not of real people.
- Power-ups must be worth their price: `node tools/test-powers.mjs`.
- Owner: not more complicated than its famous counterparts ("All in Hole" is the model). The hole is quick and grows quickly.
- Tests: `self.autoplay = true` lets the page play itself, `self.test.sim` is the running level.
