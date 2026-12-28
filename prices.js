// What power-ups and skipping cost. n = levels won in total (skipped ones don't count). No screen in here, so tools/test.mjs can check it.
// Every game names a price from BASE; what is asked for it grows slowly by even steps, more slowly than the coins of a win (skyline/rules.js).
export const BASE = [5, 15, 25, 40, 50], SKIP = 60, REST = 40; // REST: how much more than a skip it costs to send a game away
const EVERY = {5: 500, 15: 300, 25: 200, 40: 100, 50: 100}; // so many wins make a power-up 5 dearer
// {5: ..., 15: ..., skip, rest}: goes to the games with `start` and `pause`
export function prices(n) {
  const skip = SKIP + 10 * Math.floor(n / 100), list = {skip, rest: skip + REST}; for (const b of BASE) list[b] = b + 5 * Math.floor(n / EVERY[b]); return list;
}
