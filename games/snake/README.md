# Snake Escape

Tap a snake and it crawls out the way it looks. 1000 levels.

| Path | What it is |
|---|---|
| `game.js`, `index.html` | The game inside the kit. |
| `levels/<n>.json` | 250 levels per file, one string each. A new file also goes in `offline` in `game.json`. |
| `levels-lib.mjs` | Level format, solver, the simulated player (`wins`) and what each level has to be like (`plan`). |
| `make-levels.mjs` | Replaces only the levels that don't fit the plan, in their place. |

- A snake that leaves never blocks another one, so any order of free snakes solves a level and a player can't get stuck.
- How hard a level is comes from the simulated player. Its share of mistakes is an assumption: if real players win more or less often, change it in `wins`, then run `make-levels.mjs`.
- Owner: levels were rather easy, and small ones are boring: keep boards big (`plan`), only the first few are small.
- Owner: no diagonal snakes, coloured snakes, tap and hold shows the line, pinch zoom and pan.
- Slips cost no life: a blocked snake counts only if the finger is on it and not right after a tap on the same spot (`slip` in `game.js`). Before that, a double tap on small cells often lost a life.
- With "Reduce Motion" on (iPhone setting) snakes still crawl out: that is the game itself, not decoration. Before, they just vanished.
