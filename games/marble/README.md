# Marble Run / Murmelbahn

Tap a box, its nine marbles roll through the funnel onto the belt and into trays of their colour. A full belt loses.

- `rules.js` decides, without a screen and always in the same way, counted in threes of marbles. `show.js` brings the marbles to where the rules want them; they bounce only in the funnel, and nothing depends on how. `scene.js` draws with `three.js` (the same parts as in the skyline).
- `make-levels.mjs` makes `levels.js` and `solutions.txt` and measures every level with the simulated players in `bot.mjs`; `--check` measures again. With level numbers (from 0) it replaces only those.
- From level 1,001 on many boards have a shape (`SHAPES`); `node make-levels.mjs --more` adds levels up to `COUNT`.
- New things come at level 7 (blocks), 16 (closed boxes), 31 (chutes), 46 (tall boxes), 66 (ice).
- `play-test.mjs` plays levels with everything moving, but without a screen: every play has to come to rest. `node play-test.mjs 0 3` takes every third level (about a minute).
- Try a level by hand: set `game-marble-level` in localStorage. `self.test.speed` makes it faster.
