# Notes for coding agents

No build step, no dependencies. German or English, by the phone's language.

| Path | What it is |
|---|---|
| `index.html`, `remix.js`, `base.js` | Menu, coins, and the frames the games run in. |
| `install.js`, `manifest.webmanifest`, `sw.js` | Install as an app (same steps as Swellrider) and offline play. The service worker finds the files of every game by following their links; files a game names only in code go in its `game.json`: `"offline": ["levels/0.json"]`. |
| `tools/icon.svg`, `tools/make-icons.mjs` | App icons. |
| `mix.js` | Which game comes next (rules without a screen). |
| `skyline/` | The 3D city behind the menu and between levels. `rules.js`: shops, residents, saving (no drawing). `rooms.js`: every shape and colour. `skyline.js`: scene, camera, movement; the menu uses only what `createSkyline()` returns. `demo.html`: the skyline alone. `three.js`: the parts of three.js 0.170 listed in `tools/three-parts.js`, bundled with esbuild. |
| `games.json` | The list of game folders. |
| `games/<id>/` | One complete game: `game.json`, `cover.svg` (3:4), `index.html`, `game.js`, its own copy of the kit. Must not load anything from outside its folder. |
| `kit/` | The master copy of the kit and the template for new games. |
| `tools/new-game.mjs` | New game: `node tools/new-game.mjs tiles "Tile Match"`. Kit update of one game: `--kit <id>`. |
| `tools/test.mjs` | The mix, every game's own `test.mjs`, and with playwright every game in the real page. |

## Owner's decisions

- The games are technically independent of each other; only the coins are shared. So: a frame per game, own storage keys (`game-<id>-*`), own kit copy.
- Levels alternate between the games. The player can go on with the same game at any time: one button after a win ("Another Snake Escape", no choice of how many), or a tap on the game in the menu. In the menu the games last chosen or extended by hand come first (`mix.js`).
- A game can be removed for a while after having played it for a while (from 3 wins, for 20 levels).
- The skyline (`skyline/`): every level won is a room, 300 rooms are a tower, then the next one starts beside it. A won level shrinks to a block and lands; the player picks another of the same game or the next; its block comes and opens. The look follows the clock: clay by day, lights at night. Residents move in after every win; shops open and each adds 1 coin to every win, forever. Prices of power-ups never grow, nothing is paid while away, a skipped level builds and pays nothing. Coins may pile up.
- While a level is played the skyline draws nothing. Without WebGL (try `/#flat`) the kit shows a card after a win instead.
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

## What a game has to provide

1. `game.json`: `id`, `name {en, de}`, `color`, `cover`. The cover is a 3:4 picture without text.
2. `index.html` that starts on its own, touch first, portrait from 360 px wide, German and English.
3. The messages below. With the kit that is one call, `play({...})`, explained in `kit/kit.js`: `levels`, `start(level)`, `kit.win(1 to 3 stars)`, `kit.lose(...)`, `powers` with a price from the table below, `power(id)`. The kit draws coins, power-ups, restart, skip and the end of a level, and keeps the level number, so a game has no menu, level list or install card of its own.
4. At least 100 levels from easy to hard, about 30 seconds to 2 minutes each. Every level must be possible without power-ups. Don't reorder levels that are out: progress goes by number.
5. A room in the skyline: `room.js` in the game's folder and `"room": "room.js"` in `game.json`. It exports one function that gets building tools (`TOOLS` in `skyline/rooms.js`) and returns `{figure, wall, decor, low, roof}`. Only `figure` is needed: one merged geometry with painted colours, about 0.5 wide, standing on y = 0, facing +z, under 600 triangles. `wall` is the colour of the back wall, `decor` fixed furniture, `low` the figure with under 60 triangles for the view from afar, `roof` a big figure (about 4 high) for a finished tower. Without a room the game gets an arcade machine in its `color`. Example: `export default ({at, paint, sph, mergeGeometries}) => ({wall: '#ffd9a0', figure: mergeGeometries([paint(at(sph(.2), 0, .2, 0), '#f0a01e')])})`.
6. `test.mjs`: `rules()` checks the levels, `solve(page, frame, level)` wins the level on the screen.

## Power-ups and prices

A game has power-ups if well-known games of its kind have them: at most three, plus one offer after a lost level (`revive`). The price goes by how much it helps, so the same help costs the same in every game. No other prices, never growing, never different on hard levels.

| Coins | Help | Examples |
|---|---|---|
| 5 | Take back the last move | undo |
| 15 | A tip or another choice, the board stays as it is | show a move, three new stacks |
| 25 | Help for a moment, or another order | stop the clock, magnet, mix the colours, move a stack, send any pig |
| 40 | One piece less or one place more | magic wand, eat a gummy, extra tube, extra hole |
| 40 | Go on after a lost level, once per level: enough time, lives or room for a real chance | 30 more seconds, 2 more lives |
| 50 | Clears a lot at once | fetch three cars, a pig fires everything at once |

- Everything stays below the 60 coins for skipping a level. A normal win pays 20 to 40 coins and more with shops, so one win pays for a small help and two at the most for a big one.
- A power-up that changes nothing costs nothing (`power()` returns false). One that needs a target can be called off for free.
- Difficulty is measured without power-ups. No level may be built so that it needs one.
- A new kind of help takes the price of the row it fits best. If none fits, ask the Puzzle Remix project.

## Messages

All have `remix: 1` and `type`. A game that doesn't use the kit only has to speak these.

- game to remix: `hello`; `spend {n}`; `won {stars, coins}`; `skip`; `next {same}` (same: another level of this game); `other`; `home`
- remix to game: `start {coins, number, sound, vib, insets: [top, right, bottom, left], others, city}` (also starts the next level in the same frame; `city`: after `won` show the stars, but no card with buttons, because 1.5 s later the menu takes the level away); `after {name, others, coins, bonus, gain}` (only without `city`) what comes next, whether another game is active, and the coins with the shops' share; `pause {on, sound, vib, coins, number, others}` the player is in the menu, or back (then with the current coins and level number); `insets {insets}`

Every game is kept by its own project: snake by Snake Escape, hole by Black Hole, fluid by Fluid Sort.
