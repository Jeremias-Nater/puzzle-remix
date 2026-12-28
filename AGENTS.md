# Notes for coding agents

No build step, no dependencies. German or English, by the phone's language.

| Path | What it is |
|---|---|
| `index.html`, `remix.js`, `base.js` | Menu, coins, and the frames the games run in. |
| `install.js`, `manifest.webmanifest`, `sw.js` | Install as an app (same steps as Swellrider) and offline play. The service worker finds the files of every game by following their links; files a game names only in code go in its `game.json`: `"offline": ["levels/0.json"]`. |
| `tools/icon.svg`, `tools/make-icons.mjs` | App icons. |
| `mix.js` | Which game comes next (rules without a screen). |
| `games.json` | The list of game folders. |
| `games/<id>/` | One complete game: `game.json`, `cover.svg` (3:4), `index.html`, `game.js`, its own copy of the kit. Must not load anything from outside its folder. |
| `kit/` | The master copy of the kit and the template for new games. |
| `tools/new-game.mjs` | New game: `node tools/new-game.mjs tiles "Tile Match"`. Kit update of one game: `--kit <id>`. |
| `tools/test.mjs` | The mix, every game's own `test.mjs`, and with playwright every game in the real page. |

## Owner's decisions

- The games are technically independent of each other; only the coins are shared. So: a frame per game, own storage keys (`game-<id>-*`), own kit copy.
- Levels alternate between the games. The player can go on with the same game at any time: one button after a win ("Another Snake Escape", no choice of how many), or a tap on the game in the menu. In the menu the games last chosen or extended by hand come first (`mix.js`).
- Skip asks: only this level (60), or not this game for now (100). Undo right after gives the coins back and leads back into the level. In the background the game stays away for 30 levels and then just turns up again; sent away again without a win of it in between, for 60, then 120 (`rest` in `mix.js`). The player is not told about this. In the menu the game is greyed out, a tap plays it and ends the break. The last game left can't be sent away.
- Leaving a level for the menu keeps it open; it goes on where it was, also after a level of another game (the last few open levels are kept).
- main is public at once: GitHub Pages serves it at https://jeremias-nater.github.io/puzzle-remix/. Push only what `node tools/test.mjs` passes.
- Simple comes first: few buttons, few words.
- Power-ups cost coins, winning pays coins (20 to 40, hard levels 20 more). A level can be skipped for coins (`SKIP` in the kit).
- More games will follow.

## Add a game

1. `node tools/new-game.mjs tiles "Tile Match"` makes `games/tiles/`, a small working game, and adds it to `games.json`.
2. Replace `game.js`, `test.mjs`, `cover.svg` and the colours in `index.html`.
3. Play it alone: `npx http-server`, then open `/games/tiles/`. Check it: `node tools/test.mjs --game tiles shots`.
4. Play it in the mix: open `/`. Check everything: `node tools/test.mjs`.

## Who works where

- A game project works only in its own `games/<id>/`: levels, rules, look, power-ups and their prices, tests. The exception is that folder's copy of the kit (`kit.js`, `kit.css`), which the Puzzle Remix project updates with `--kit`; don't edit it. No other project touches that folder, and nothing in it may depend on another game.
- Everything else (menu, coins, mix, `kit/`, `tools/`, `games.json`) belongs to the Puzzle Remix project. If a game needs a change there, ask that project.
- Before pushing: `node tools/test.mjs --game <id>` and `git pull --rebase`. One game per commit.

What a game has to provide
1. `game.json`: `id`, `name {en, de}`, `color`, `cover`. The cover is a 3:4 picture without text.
2. `index.html` that starts on its own, touch first, portrait from 360 px wide, German and English.
3. The messages below. With the kit that is one call, `play({...})`, explained in `kit/kit.js`: `levels`, `start(level)`, `kit.win(1 to 3 stars)`, `kit.lose(...)`, `powers` with a price, `power(id)`. The kit draws coins, power-ups, restart, skip and the end of a level, and keeps the level number, so a game has no menu, level list or install card of its own.
4. At least 100 levels from easy to hard, about 30 seconds to 2 minutes each. Every level must be possible without power-ups. Don't reorder levels that are out: progress goes by number.
5. `test.mjs`: `rules()` checks the levels, `solve(page, frame, level)` wins the level on the screen.

## Messages

All have `remix: 1` and `type`. A game that doesn't use the kit only has to speak these.

- game to remix: `hello`; `spend {n}`; `won {stars, coins}`; `skip`; `rest {n}` (not this game for now, n coins were paid); `next {same}` (same: another level of this game); `other`; `home`
- remix to game: `start {coins, number, sound, vib, insets: [top, right, bottom, left], others}` (also starts the next level in the same frame); `after {name, others}` what comes next, and whether another game is active; `pause {on, sound, vib, coins, number, others}` the player is in the menu, or back (then with the current coins and level number); `insets {insets}`

Every game is kept by its own project: snake by Snake Escape, hole by Black Hole, fluid by Fluid Sort.
