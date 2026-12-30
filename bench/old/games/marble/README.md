# Marble Run / Murmelbahn

Tap a box, its nine marbles roll through the funnel onto the belt and into trays of their colour. A full belt loses.

- `rules.js` decides, without a screen and always in the same way, counted in threes of marbles. `show.js` brings the marbles to where the rules want them; they bounce only in the funnel, and nothing depends on how. `scene.js` draws with `three.js` (the same parts as in the skyline).
- `make-levels.mjs` makes `levels.js` and `solutions.txt` and measures every level with the simulated players in `bot.mjs`; `--check` measures again. With level numbers (from 0) it replaces only those.
- From level 1,001 on many boards have a shape (`SHAPES`); `node make-levels.mjs --more` adds levels up to `COUNT`.
- New things come at level 7 (blocks), 16 (closed boxes), 31 (chutes), 46 (tall boxes), 66 (ice).
- `challenge.js` and `challenge-solutions.txt`: 1,000 challenge levels, all hard and equally big (`?challenge` in the address shows them). `node make-levels.mjs --challenge` makes them, also with `--check`, `--more` or numbers. Chutes come at 31, tall boxes at 41, ice at 51, shapes from 61.
- `play-test.mjs` plays levels with everything moving, but without a screen: every play has to come to rest. `node play-test.mjs 0 3` takes every third level (about a minute), `--challenge 0 3` the same of the challenge levels.
- Try a level by hand: set `game-marble-level` or `game-marble-challenge-level` in localStorage. `self.test.speed` makes it faster.
- Speed: `shine.bin` is the light from all around, ready-made by `make-shine.mjs`; `prepare` in `scene.js` lets the browser build all programs of the graphics chip in the background before the first picture. Shadows are drawn again only if something moved that throws one. `three.js` has the cheaper soft shadows of `tools/three-shadow.mjs`: run it again after a new bundle.
- Slow devices (`pace` in `game.js`): fewer pixels first, shadows go last. It starts at 2.7 million pixels at most; quick devices get all of them after a few seconds.
