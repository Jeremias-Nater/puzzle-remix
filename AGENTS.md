# Notes for coding agents

No build step, no dependencies. German and English, by the phone's language.

## First: rules for every game project (the owner's wish)

1. **Only your own game.** A game project handles only what concerns its own game, in `games/<id>/`. Anything else belongs to the Puzzle Tower project: other games, the tower and its rooms, menu, coins and prices, share and feedback dialogs, the dashboard, releases. If the owner asks for such a thing in a game project, don't do it there: hand it to the Puzzle Tower project and tell him so in one line. That includes the rooms of your own game: a new game brings a first `room.js` with its first version, later wishes and redesigns of rooms go to the Puzzle Tower project.
2. **A new game starts with 100 levels.** Well refined and ready for release, so that the owner can play them. Not more at first, and no challenge levels. But build the generator, the checks and the saved format so that they can grow later to 2,000 levels and 1,000 challenge levels, without changing the numbers of levels that are out.

| Path | What it is |
|---|---|
| `index.html`, `remix.js`, `base.js` | Menu, coins, and the frames the games run in. |
| `install.js`, `manifest.webmanifest`, `sw.js` | Install as an app (same steps as Swellrider) and offline play. The service worker finds the files of every game by following their links; files a game names only in code go in its `game.json`: `"offline": ["levels/0.json"]`. |
| `tools/make-icons.mjs` | App icons: a photo of the skyline. With `dev`: those of the dev app. |
| `tools/dev/` | The dev app's own manifest and icons. On the dev address they take the place of the files with the same names. |
| `mix.js` | Which game comes next (rules without a screen). |
| `prices.js` | What power-ups and skipping cost, by levels won. |
| `asks.js` | The questions to share the game, and when one comes. |
| `wishes.js`, `wishbox.js` | The windows for wishes and feedback: the texts and when one comes; the window on the screen. |
| `report.js` | Anonymous statistics on the phone: counts, keeps the sums while offline, sends them as one report when the server's last answer allows it. Only at the real addresses; `/?report` turns it on elsewhere. |
| `lag.js` | Lost frames for the statistics, per game, tower size and rough kind of phone. It looks at the frames a game asks for with its own `requestAnimationFrame`, so games do nothing for it. Each number keeps the version that ran: `tools/site-build.mjs` marks pages and scripts with it when they are uploaded, and writes `releases.json` (when each version went online and what it brought). |
| `stats/` | The Worker behind `/report` and the developer's page, https://reports.puzzle-tower.app: `worker.js`, `pace.js` (how often phones may report), `push.js` (notifications about new players on the developer’s devices), `schema.sql`, `page.html`. Uploaded by `.github/workflows/stats.yml`. Tests: `stats/test.mjs` (also against `wrangler dev`), `stats/play.mjs` (a real level). |
| `skyline/` | The 3D city behind the menu and between levels. `rules.js`: shops, residents, saving (no drawing). `rooms.js`: every shape and colour, `kinds.js`: the rooms of five games. `people.js`: the residents. `square.js`: lobby and square at the foot, crane, flags, trees. `skyline.js`: scene, camera, movement; the menu uses only what `createSkyline()` returns. `demo.html`: the skyline alone. `meshopt.js`: the simplifier of meshoptimizer 1.3.0 (MIT). `three.js`: the parts of three.js 0.170 listed in `tools/three-parts.js`, bundled with esbuild. |
| `bench/` | Speed test: `/bench/` plays the tower and one level of every game by itself and measures script and graphics time per frame; the options stand in `bench.js`. Only for development. |
| `games.json` | The list of game folders, in the order the owner wants: Loose Ends first, then by how popular the well-known games of the same kind are and how good ours is, and last those a new player isn't offered for the first 50 levels (`LATER` in `mix.js`). New players see and are offered them in this order. A new game goes where it belongs, not simply to the end. |
| `games/<id>/` | One complete game: `game.json`, `cover.svg` (3:4), `index.html`, `game.js`, its own copy of the kit. Must not load anything from outside its folder. |
| `kit/` | The master copy of the kit and the template for new games. |
| `tools/new-game.mjs` | New game: `node tools/new-game.mjs tiles "Tile Match"`. Kit update of one game: `--kit <id>`. |
| `tools/site-build.mjs`, `.github/workflows/site.yml` | Upload the files of `main` and `stable` to Cloudflare after each push, as static assets: free, without a daily limit. Never put a Worker script in front of the files. |
| `tools/site-worker.js` | The old way of serving the addresses, kept to go back to. |
| `tools/test.mjs` | The mix, every game's own `test.mjs`, and with playwright every game in the real page. |

## Owner's decisions

- The games are technically independent of each other; only the coins are shared. So: a frame per game, own storage keys (`game-<id>-*`), own kit copy.
- One view for the start and after every level: the tower and two ways on. The big button plays more of the game played last, the one above it another game. After every level won or skipped the next other game is offered there (`alt` in `remix.js`): two of three suggestions are games the player really plays (at least 8 of the last 100 levels started, from 500 levels on 16 of the last 200, `liked` in `mix.js`), each as often as it is played compared with the others but at most every second time and three times as often as it is played, and the third is one of the rest, in turn (`suggest`), so all come round. In a player's first 50 levels (the owner's wish) the games in `STARTERS` count as if 8 levels of each had been played already, and those in `LATER` aren't suggested or chosen by the mix until the player has started one of them from the list of all games. The player isn't told, nothing looks different. A list of all games comes at two moments only (`choose` in `remix.js`): somebody new picks the first level from it, in the order of `games.json`, and whoever paid for another suggestion picks it there, the most played games first (`plays`), then those never played in the order of `games.json`. Closed without a choice, the next game in turn is offered. The small button beside the offer has two choices, both for about what a normal win pays (`swapPrice` in `prices.js`): "Skip this time" lets the player pick another game, "Show less often" also leaves this one out for the next 2 rounds, chosen again 4, then 8 (`less` in `mix.js`); every win of it takes a step back, and it never disappears. After a skipped level or a lost one ("Another game") the mix chooses (`mix.js`).
- The skyline (`skyline/`): every level won is a room, 500 rooms are a tower, then the next one starts beside it. A won level shrinks to a block and lands; the player picks another of the same game or the next; its block comes and opens. The look follows the clock: clay by day, lights at night. Residents move in after every win; shops open and each pays 1 coin on every win, forever (`pay` in `rules.js`). Nothing is paid while away, a skipped level builds and pays nothing. Coins may pile up.
- While a level is played the skyline draws nothing. Without WebGL (try `/#flat`) the kit shows a card after a win instead.
- Skip asks: only this level (60 at first, free after 3 failed tries), or not this game for now (40 more than a skip at first). Undo right after gives the coins back and leads back into the level. In the background the game stays away for 30 levels and then just turns up again; sent away again without a win of it in between, for 60, then 120 (`rest` in `mix.js`). The player is not told about this. It isn't offered in the menu meanwhile. The last game left can't be sent away.
- Leaving a level for the menu keeps it open; it goes on where it was, also after a level of another game (the last few open levels are kept).
- Two addresses, both straight from this repo, uploaded by themselves after a push (`.github/workflows/site.yml`):
  - https://dev.puzzle-tower.app is `main`, about a minute after a push; the `x-commit` header names the commit. Game projects push finished steps to `main` often and without asking the owner, as long as `node tools/test.mjs --game <id>` passes.
  - https://puzzle-tower.app is `stable`, for players. Only the Puzzle Tower project moves it, to a commit of `main` that passed `node tools/test.mjs`: `git push origin <commit>:stable`. Back to an older state: a revert on `main`, then the same.
  - Both keep their own saves.
- Every game counts its own levels. The two buttons show the number (read from what the kit saves: `game-<id>-level`, `game-<id>-challenge-level`), and the level itself the same one. The number of rooms stands at the top, with the residents.
- Simple comes first: few buttons, few words.
- Coins come only from the shops of the tower: a win pays 1 coin per open shop, 1.5 times as much on a hard level (rounded up), twice on a super hard one. Stars pay nothing. Everybody starts with 100. Power-ups cost coins. A level can be skipped for coins, and for free after 3 failed tries. Prices grow in step with the shops (`prices.js`), from 30 wins on (staying in a challenge: from 100 on), so that things go on costing about the same number of wins.
- Challenge mode, per game: offered after a hard level is won (after a "Not now" not for the next two hard wins of that game). Only hard levels, 2 or 3 coins per shop, two rooms per win (`builds` in `skyline/rules.js`; in Piggy Pixels the picture hangs in the first and a golden pig stands in the second, because no picture hangs twice). It stays on for that game while others are played, and ends with a lost level unless the player pays to stay in. It can also be ended in the menu, with a question first: by the button beside the big one, or in the choices for the other game. Normal and challenge levels are counted apart.
- Settings (gear in the menu): sound, vibration, and resets, each after a warning. Resetting a game or its challenge removes `game-<id>-[challenge-]level` and `-tries` and closes its frame; rooms and coins stay. Resetting the tower takes the rooms, shops and residents; levels and coins stay, and prices, which follow the rooms, start low again. So a game's own saves must not break when its level goes back to 1.
- Sharing: after every 100th level won, from 1,000 on every 200th, a card asks to share the game (`asks.js`, `ask` in `remix.js`). The share button works at once, the other one after 5 seconds. Never the same one again before all have come; the first ten in the order of the list (the owner's wish), then each time one of the ten best that are left, by chance. Shared links carry a random code of the phone and the number of the question (`?i=k3f9x2ab-12`), and a phone that is new counts that it came through it: opened, won a level, won ten. `/?ask` shows a question at once, `/?ask=12` number 12, on dev.
- Wishes and feedback: after every 500th level won a window asks something (`wishes.js`, eight in turn, `wish` in `remix.js`), closed only after 5 seconds. A question to share that is due at the same win is left out. The one in the settings opens at any time without the wait. Always a question and a text of up to 300 characters, nothing to tick (the owner's wish). A message goes by itself to `/report`, also with the statistics turned off, without any code, waits on the phone while offline (`mailer` in `report.js`), and at most 500 a day are taken. It is text from anybody: only ever show it with `textContent`. `/?wish` shows a window at once, `/?wish=3` number 3, on dev.
- Statistics are anonymous and nobody waits for them: no name, no IP address in the database, no id of a phone (but the random code in shared links, which is only ever sent by those who come through one), a switch in the settings that also takes the code away. The server sets the rhythm, about once a minute of play with few players, rarer the closer Cloudflare's free daily limits come. Reports on dev are kept apart from the players'. The key to the page is made on the owner's device with a link that works once (`stats/schema.sql`, `door`); never put it here. A new game needs its name and cover in `GAMES` in `stats/page.html`.
- Nobody gets stuck in a game: see "How hard levels are".
- More games will follow.

## German and English

Everything a player reads comes in both, as in Swellrider.

- The language follows the phone: the first of the browser's languages that is German or English. Every German (de-CH, de-AT, gsw) is the same German, anything else falls back to English. No switch in the menu. `?lang=de` or `?lang=en` forces one for testing, also for the games in the mix.
- Reduced motion ("Bewegung reduzieren", on in many iPhones): movements that show what happens (snakes, cars, tiles, pouring, eating, screws, the tower growing) always play, at normal speed. Only shaking, flashes and confetti may be left out: ask `quiet` from `kit.js`, never `matchMedia`. `calm` is always false and only there for older code.
- Every text is `{en: '…', de: '…'}` and goes through `say()`; `kit.hint`, `kit.lose` and the names in `play()` do that themselves. `isDE` (`base.js`, `kit.js`) is the only place that decides: never look at `navigator.language`.
- That includes texts drawn on a canvas, `aria-label`s and the `name` in `game.json`. No words in pictures.
- German says "du" and has no "ß" (one text for Switzerland too).
- Look at both before pushing: `/games/<id>/?lang=de` and `?lang=en`. `tools/test.mjs` finds missing German, "ß" and own language checks.

## Add a game

1. `node tools/new-game.mjs tiles "Tile Match"` makes `games/tiles/`, a small working game, and adds it to `games.json`.
2. Replace `game.js`, `test.mjs`, `cover.svg` and the colours in `index.html`. Start with 100 levels.
3. Play it alone: `npx http-server`, then open `/games/tiles/`. Check it: `node tools/test.mjs --game tiles shots`.
4. Play it in the mix: open `/`.
5. Push only `games/<id>/`, not the line in `games.json`, and tell the Puzzle Tower project. It adds the game to `games.json` and the dashboard, runs the whole test and puts it on dev, and later on the players' address.

## Who works where

- A game project works only in its own `games/<id>/`: levels, rules, look, power-ups and their price steps, tests. The exceptions are that folder's copy of the kit (`kit.js`, `kit.css`), which the Puzzle Tower project updates with `--kit`, and `room.js` once the game is in the mix; don't edit them. Otherwise no other project touches that folder, and nothing in it may depend on another game.
- Everything else (menu, coins, mix, `kit/`, `tools/`, `games.json`) belongs to the Puzzle Tower project. If a game needs a change there, ask that project.
- Before pushing: `node tools/test.mjs --game <id>` and `git pull --rebase`. One game per commit.

## What a game has to provide

1. `game.json`: `id`, `name {en, de}`, `color`, `cover`. The cover is a 3:4 picture without text.
2. `index.html` that starts on its own, touch first, portrait from 360 px wide, German and English.
3. The messages below. With the kit that is one call, `play({...})`, explained in `kit/kit.js`: `levels`, `start(level)`, `kit.win(1 to 3 stars)`, `kit.lose(...)`, `powers` with a `price` step from "Power-ups and prices", `power(id)`. The kit draws coins, power-ups, restart, skip and the end of a level, and keeps the level number, so a game has no menu, level list or install card of its own.
4. 100 levels to start with (2,000 later, see the rules at the top), about 30 seconds to 2 minutes each, as hard as described in "How hard levels are". Every level must be possible without power-ups. Don't reorder levels that are out: progress goes by number. After its last level a game with fewer than 200 starts again at its level 1, with more it goes on at level 101; the number shown goes on counting. When new levels are added, everybody gets them at their own number.
5. A room in the skyline: `room.js` in the game's folder and `"room": "room.js"` in `game.json`. It exports one function that gets building tools (`TOOLS` in `skyline/rooms.js`) and returns an object. Without a room the game gets an arcade machine in its `color`. The rooms of snake, hole, fluid, parking and screw are in `skyline/kinds.js`; look there for examples. The rules: everything stays inside its room, looks as it does in the game, and is smooth and cute. `tools/clips.mjs` (part of the test) checks that nothing pokes through a wall or reaches out at the front. To look at a room, add the game's id to the list in `skyline/demo.html`.
   - `figure`: the only thing needed. One merged geometry with painted colours, about 0.5 wide, standing on y = 0, facing +z, with up to about 3,000 triangles. It is scaled so that it fits. For smaller sizes on the screen the skyline simplifies every shape by itself (up to five steps, never off by more than about a pixel), so nothing extra is needed for the view from afar; `low`, `skinLow` and `lowDecor` in older rooms are ignored.
   - `skin`: the parts that take one of `colours`, painted white; another colour for every room, or one for all levels in a row with `perRun: true`.
   - `wall`: the colour of the back wall. `decor`: fixed furniture, built in the place of the room. `roof`: a big figure, about 4 high, for a finished tower. It stands there on jelly springs until the menu's project gives the game its own machine in `skyline/machines.js`.
   - Several levels in a row form one picture that goes on from room to room without a seam: `first`, `row` (a list) and `last` are like `{figure, skin}`; `solo` is the room of a single level, if it is built this way too. With `whole: true` such a figure is built in the place of the room and may reach its left and right border. `loft` makes long shapes, `along(g, u)` moves a piece along the floor, `hang(g, x, y)` puts it on the back wall (at most 0.39 from the middle).
   - `alive`: small things that move all the time: one or a list of `{shape, most, draw, glass, cast}`. `shape` is one geometry, `most` the largest number per room, `cast` for things that throw a shadow and stay about where they are, `glass` gives a small light spot; a second attribute `pale` (0 to 1) says how white a corner stays when the thing gets a colour. `draw({put, t, q, k, l, e, w, lod, born, colour})` is called 30 times a second for every room that faces the camera: `t` seconds, `q` the room, `k` the same counted over all towers, `l` to `e` the first and last room of the run, `colour` that of the room's `skin`, `pic` whether a picture hangs there, `second` (see below), `lod` 0 (near) to 5 (far away): leave out what nobody can see. `put(u, y, r, roll, colour, size, tall)` places one. It must depend only on `t` and be cheap. Examples: marbles in `games/marble/room.js`, a blinking bus in `games/bus/room.js`, a bee in `games/hexa/room.js`. Everything else in the skyline stands still in a kept picture, so nothing else moves by itself.
   - `pictures`, for games with a pixel picture per level: an async function that returns a list with one `{w, cells, colors}` per level (cells: a letter per cube, row by row, `.` is empty; at most 32 by 32). The picture of the level that was won hangs in the room, and the figure stands small beside it. `decor` brings the wall it hangs on, 1.685 from the middle.
   - `second`, only with `pictures`: what stands in the second room of a challenge win, so that no picture hangs twice: `{figure, tints, decor}`. `figure` is built in the place of the room; `tints` is a list of parts painted white, each takes one of the brightest colours of the picture; `decor` stands there instead of the usual one. In such a room `draw` of `alive` gets these colours as `second`, elsewhere null. Example: `games/piggy/room.js`.
6. `test.mjs`: `rules()` checks the levels, `solve(page, frame, level)` wins the level on the screen.
7. Not for the first release: challenge levels, if the game has a way to be hard. See "Challenge levels".

## How hard levels are

The same in every game, so that nobody gets stuck because a game becomes too hard.

| | Which | Won at the first try by an attentive player | Coins |
|---|---|---|---|
| normal | all others | 80 % or more | 1 per shop |
| hard | every 10th from level 20 (20, 30, 40, 60 ...) | about 50 % | × 1.5 |
| super hard | every 50th instead (50, 100, 150 ...) | about 30 %, never under 25 % | × 2 |

- Normal levels get harder slowly until about level 100 and then stay as they are. Later levels bring new things and variety, but are not harder or longer. The level after a hard one is an easy one.
- The game tells the kit: `hard: level => level < 15 || level % 10 < 9 ? 0 : level % 50 === 49 ? 2 : 1` (counted from 0). The kit does the rest: the note at the start, the coloured level number, the coins.
- Measure it with a simulated player who looks ahead a little but makes mistakes, and check the shares in `make-levels.mjs` or `test.mjs`. Without chance or a way to lose, use the size and length of the level instead.
- After 3 failed tries (lost, or restarted; only tries of 10 seconds or more count) skipping the level is free. That is the kit's job.
- The mix keeps hard levels of different games at least 3 levels apart, unless the player picks the game or no other game has a normal level next.
- Levels that are out keep their number, but what is in a number may change: replace a level that is too hard by an easier one in the same place. Never insert, remove or move levels.

## Challenge levels

A second set of levels, all hard, for players who want more. A game without the set never offers the mode; a new game is released without it.

- What a game adds: at least 1,000 levels of their own (none of them among the normal ones), `challenge: 1000` (how many) in `play({...})`, and `start(level, challenge)`: with `challenge` true it shows level `level` of this set, counted from 0. That is all. The kit and Puzzle Tower do the rest: the place in each set (the normal levels stay where they are), the mark, coins, prices, the question after a lost level.
- How hard: every 10th (level 10, 20, 30 ...) is super hard, all others are hard, by the shares in "How hard levels are" (about 50 % and 30 %, never under 25 %), measured in the same way and without power-ups. The kit doesn't ask `hard(level)` for them.
- Equally hard from the first to the last; what changes is variety. The mode is offered from about level 20 on, so the first 30 use only what the normal levels up to 20 have shown. Later ones may bring in everything the game has, new things one at a time and with a hint.
- Not longer than 3 minutes. The other rules for levels hold too: possible without power-ups, never reordered once they are out.
- Games with a pixel picture per level (`pictures` of the room): `pictures(true)` returns the list for the challenge levels.
- Files with these levels that are named only in code go into `offline` in `game.json`.
- A game that gets all new levels can say `"restart": 1` in its `game.json` (the next time 2): everybody starts it once more at level 1. Coins and rooms stay. Only if Jeremias asked for it.
- A game that had this set and takes it out says `"challenge": false` in its `game.json`, so that the menu stops showing its challenge at once.
- To try it alone: `/games/<id>/?challenge`. In `test.mjs`, `rules()` checks this set too, and `solve(page, frame, level, challenge)` gets `true` for it. `tools/test.mjs --game <id>` then wins the first challenge level.
- What the player sees: after a hard level is won, Puzzle Tower offers the challenge of that game. While it is on, the game shows only these levels, a win pays 2 coins per shop (3 on a super hard one) and builds two rooms. It stays on for this game while others are played. A lost level, or a restart after more than 10 seconds, ends it, unless the player pays to stay in (first price 40).

## Power-ups and prices

A game has power-ups if well-known games of its kind have them: at most three, plus one offer after a lost level (`revive`). The price goes by how much it helps, so the same help costs the same in every game. No other steps, and the same on hard levels.

A game names only the step (`price: 40`), not the coins. Puzzle Tower works out the coins, twice the step at first (`POWER` in `prices.js`), from 30 wins on in step with the coins of a win, and tells the game (`prices` in `start` and `pause`); the kit shows and charges them. So don't double the numbers in a game. Never write a number of coins into a text or a picture.

| `price` in the game | Coins up to 30 wins | After 100 | After 1,000 | In wins, from 30 on | Help | Examples |
|---|---|---|---|---|---|---|
| 5 | 10 | 20 | 95 | 1 | Take back the last move | undo |
| 15 | 30 | 60 | 285 | 3 | A tip or another choice, the board stays as it is | show the next moves, show what is free, three stacks that fit |
| 25 | 50 | 100 | 475 | 5 | Help for a moment, or another order | stop the clock, magnet, mix the colours, move a stack, open any box |
| 40 | 80 | 160 | 760 | 8 | One piece less or one place more | eat a gummy, take a stack away, extra tube, two more places |
| 40 | 80 | 160 | 760 | 8 | Go on after a lost level, once per level: enough time, lives or room for a real chance | 60 more seconds, 2 more lives |
| 50 | 100 | 200 | 950 | 10 | Clears a lot at once | fetch three cars, clear the belt, a super pig clears one colour |

- Skipping a level costs 60 up to 30 wins, 120 after 100 and 570 after 1,000: about 6 wins for good, and free after 3 failed tries. Sending a game away costs 100 at first, about 10 wins. Staying in a challenge (40 at first, then in step from 100 wins on) and changing the suggested game (about one win) are cheaper on purpose. A new shop makes things 5 or 10 dearer at most.
- A win pays 10 coins after 30 wins, 20 after 100, 37 after 300 and 95 after 1,000.
- A game that runs by itself, outside Puzzle Tower, has no shops: it pays 10 coins (15, 20) and keeps them in its own purse, `game-<id>-coins`.
- A power-up that changes nothing costs nothing (`power()` returns false). One that needs a target can be called off for free.
- Difficulty is measured without power-ups. No level may be built so that it needs one.
- A new kind of help takes the price of the row it fits best. If none fits, ask the Puzzle Tower project.

## Messages

All have `remix: 1` and `type`. A game that doesn't use the kit only has to speak these.

- game to remix: `hello {hard, tough}`; `spend {n, on}` (`on`: the id of the power-up, or `skip`, `rest`, `stay`, `revive`); `try {level, challenge}` a level starts, also again, and `fail {again}` it was lost, or started again after 10 s (both only for the statistics); `won {stars, hard, tough, level, challenge}`; `skip {hard, tough}` (`hard`: 0, 1 or 2 for the game's next normal level; `tough`: 1 or 2 for its next challenge level, 0 or left out if it has none; `level`: the one that was won, counted from 0; `challenge`: it was a challenge level); `calm` (the challenge of this game is over); `rest {n}` (not this game for now, n coins were paid); `next {same}` (same: another level of this game); `other`; `home`
- optional, for a game whose first picture takes a moment after `start` (shaders, large pictures): set `document.documentElement.dataset.soon = 1` in `start()`, in the same step and not later, and `delete document.documentElement.dataset.soon` once the picture is drawn. The menu then lets the level come out of the tower only after that, so that nobody sees an empty board; it waits 3 s at the most. Without the sign nothing changes
- remix to game: `start {coins, sound, vib, insets: [top, right, bottom, left], others, city, prices, challenge}` (`number`, left out: shown instead of the game's own level number; `challenge`: show the next challenge level, not a normal one; `prices`: `{power: {5, 15, 25, 40, 50}, skip, rest, 40}`, the coins for each step now, and for staying in a challenge; also starts the next level in the same frame; `city`: after `won` show the stars, but no card with buttons, because 1.5 s later the menu takes the level away); `pause {on, sound, vib, coins, others, prices}` the player is in the menu, or back (then with the current coins and prices); `insets {insets}`

Every game is kept by its own project: snake by Snake Escape, hole by Black Hole, fluid by Fluid Sort.
