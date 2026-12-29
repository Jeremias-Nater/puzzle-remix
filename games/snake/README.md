# Snake Escape

Tap a snake and it crawls out the way it looks. 2000 levels and 1000 challenge levels.

| Path | What it is |
|---|---|
| `game.js`, `index.html` | The game inside the kit. |
| `levels/<n>.json` | 250 levels per file, one string each; from file 8 on the challenge levels, all hard (level 2001 in the tools is challenge level 1). A new file also goes in `offline` in `game.json`. |
| `levels-lib.mjs` | Level format, solver, the simulated player (`wins`) and what each level has to be like (`plan`). |
| `make-levels.mjs` | Replaces only the levels that don't fit the plan or show the wrong picture, in their place, and makes missing ones. |
| `pictures.mjs`, `pictures.json` | Which picture a level shows. Half the levels from level 10 on are pictures, 996 different ones: 30 formulas for the small boards at the start, then 966 drawings from free icon sets (`pictures-license.txt`). A quarter of the challenge levels have 250 more. |

- A snake that leaves never blocks another one, so any order of free snakes solves a level and a player can't get stuck.
- How hard a level is comes from the simulated player. Its share of mistakes is an assumption: if real players win more or less often, change it in `wins`, then run `make-levels.mjs`.
- Owner: levels were rather easy, and small ones are boring: keep boards big (`plan`), only the first few are small.
- Owner: no diagonal snakes, coloured snakes, tap and hold shows the line, pinch zoom and pan.
- Slips cost no life: a blocked snake counts only if the finger is on it and not right after a tap on the same spot (`slip` in `game.js`). Before that, a double tap on small cells often lost a life.
- With "Reduce Motion" on (iPhone setting) snakes still crawl out: that is the game itself, not decoration. Before, they just vanished.
- One power-up: "Show free snakes". The snakes it marks stay marked until they are tapped (they used to fade after 3.5 s). The magic wand is gone: nobody can get stuck, so one snake less of about 95 hardly helped (simulated, first-try wins on hard levels: 48 % without help, 50 to 53 % with the wand, 57 % with the marks). Letting 25 snakes out at once was tried too: three times "Show free snakes" does as much for less. Holding a snake shows its way for free.
- Owner: pictures are cool, not only late in the game, and ideally no picture comes twice. With the challenge levels the good drawings of these sets are nearly used up. Another drawing in `pictures.json` gives that level a new board with the next `make-levels.mjs`. Drawings with many gaps are hard to make easy enough; it says when it finds nothing.
