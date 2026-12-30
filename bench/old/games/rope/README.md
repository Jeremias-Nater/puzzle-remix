# Loose Ends / Seilsalat

Lift a pin over everything and set it into an empty slot. A rope that crosses no other one leaves the board; all of them have to go before the time is up.

- `ropes.js` moves the ropes: chains of points that pull tight, keep their thickness apart and slide over pins. Only + - * / and sqrt in fixed steps, so every device gets the same result. No rope gets through another (`MAX` is well below the radius). Don't change its numbers without making the levels again: node make-levels.mjs --check tells whether they can still be won.
- `rules.js`: slots, who may move, when a rope is free, and how a level is written. `scene.js` draws with `three.js` (the same file as Marble Run), `game.js` holds the finger, the clock and the animations.
- A pin is always carried over everything, so a move can be taken back by the reverse move and nobody gets stuck.
- `make-levels.mjs` ties up ropes that lie free, lets the simulated player of `bot.mjs` untangle them and sets the clock so that as many simulated players make it as AGENTS.md asks for. `levels.txt` and `solutions.txt`; with `--challenge` in front `challenge.txt` and `challenge-solutions.txt`. `--more` makes missing ones, `--check` plays all again, level numbers (from 0) make only those again.
- New things: screwed-down pins at level 8, covered slots 15, lock and key 25, ropes with three pins 37, ice 51. In the challenge: lock 31, three pins 41, ice 51.
- Try a level by hand: set `game-rope-level` or `game-rope-challenge-level` in localStorage. `self.test.speed` makes it faster.
