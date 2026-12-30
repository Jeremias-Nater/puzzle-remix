# Piggy Pixels

Tap a pig: it rides once around the picture and shoots the outermost cubes of its colour. Shots left? Then it needs one of 5 places to wait, and can go again. No place left: lost. 2000 levels, and 1000 challenge levels.

| Path | What it is |
|---|---|
| `game.js` | The game inside the kit: camera, taps, animation, power-ups. |
| `js/rules.js` | Rules and level format, without drawing, so node can run them. |
| `js/gl.js`, `js/flat.js`, `js/meshes.js`, `js/colors.js` | WebGL 2 renderer with shadows, the numbers and the glow on top, the shapes (all built in code), the colours. |
| `levels.txt`, `challenge.txt` | The normal and the challenge levels. One level per line, each with a known solution. Once levels are out: a level may be replaced, but never inserted, removed or moved. |
| `js/pace.js` | Fewer pixels and coarser shadows in motion on devices that draw slowly. |
| `room.js` | The room in the skyline. |
| `tools/make-levels.mjs` | Made the levels. Adds only what `levels.txt` doesn't have yet, about 6 minutes for 1000 challenge levels on 4 cores, longer for normal ones. Needs playwright, npm and the font Noto Color Emoji. More levels: add a batch in `tools/pictures.mjs` and raise `COUNT`. |
| `tools/pictures.mjs` | The pictures: a subject, or two that belong together, with an outline in front of a drawn scene. |

- As many shots as cubes, per colour. Which levels are hard: `grade()` in `js/rules.js`. How hard: `WANT` in `tools/make-levels.mjs`, measured with a simple test player who doesn't look ahead. The kit marks them on the screen, the game doesn't.
- Stars: 3 when at most 3 places were taken at once, 2 for 4, else 1.
- From level 40 on, some pigs hide their colour until they are in front.
- Owner: look and feel and picture quality like Pixel Flow, with a name, pigs and pictures of our own. No frogs.
- The subjects come from [Noto Emoji](https://github.com/googlefonts/noto-emoji) by Google (font: SIL Open Font License 1.1), from level 1001 on from [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft (MIT License), loaded from the npm package `@iconify-json/fluent-emoji-flat`.
- The colours were made easier to tell apart after the levels were out. `make-levels.mjs` picks the nearest colours, so making one of the first 400 again gives a slightly different picture.
- Power-ups were measured with the simple test player, from the moment all 5 places are taken (share of hard levels still won): nothing 41 %, extra place 82 %, two places (carrying on) 97 %, super pig 92 %. "Send any pig" (46 %, at best 55 %) and "a pig fires everything at once" (75 %) were taken out for that.
