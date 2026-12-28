# Hungry Frogs

Tap a frog: it rides once around the picture and licks away the outermost pixels of its colour. Still hungry? Then it needs one of 5 places to wait, and can go again. No place left: lost. 400 levels.

| Path | What it is |
|---|---|
| `game.js` | The game inside the kit: stream, frogs, drawing, power-ups. |
| `rules.js` | Rules and level format, without drawing, so node can run them. |
| `levels.txt` | One level per line, each with a known solution. Levels are out: don't change or reorder them, add new ones at the end. |
| `tools/make-levels.mjs` | Made the levels. Needs playwright and the font Noto Color Emoji. About half a minute on 4 cores. |
| `tools/pictures.mjs` | Turns emoji into pixel pictures. |

- As many bites as pixels, per colour. Every tenth level is hard: a simple test player seldom wins it.
- Stars: 3 when at most 3 places were taken at once, 2 for 4, else 1.
- From level 40 on, some frogs hide their colour until they are in front.
- The pictures are made from [Noto Emoji](https://github.com/googlefonts/noto-emoji) by Google (font: SIL Open Font License 1.1).
