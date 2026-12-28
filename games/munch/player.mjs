// A simulated player, to find out how hard a level is. It is patient but not perfect: it sees at once when a gummy can be eaten,
// and the more slides are needed before the next bite, the more often it goes wrong. The numbers are guesses, not measured on people:
// change them here when real times are known, then run make-levels.mjs --times.
import {grid, reach, eater, eat, clone, solve, solved} from './rules.js';
const LOOK = 2, THINK = 3.6, DRAG = .8, RIGHT = [1, .75, .55, .42, .35]; // seconds; chance to find the right slide when 1, 2, ... are needed
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
// seconds until the level is won, without a clock
export function play(level, r) {
  const s = clone(level), wild = k => Math.exp(k * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r())), pace = wild(.3); let t = 0, last = -9;
  while (!solved(s) && t < 900) {
    const a = grid(s), ways = s.gums.map((g, i) => g.gone || g.ice > s.eaten ? [] : reach(s, a, i)), bites = [];
    ways.forEach((w, i) => { const q = w.find(p => eater(s, a, i, p[0], p[1])); if (q) bites.push([i, q[0], q[1]]) });
    const go = ([i, x, y]) => { s.gums[i].x = x; s.gums[i].y = y };
    if (bites.length) { const b = bites[r() * bites.length | 0]; t += (LOOK * wild(.5) + DRAG) * pace; go(b); eat(s, b[0]); if (t - last < 3) t -= 2; last = t; continue }
    t += (THINK * wild(.5) + DRAG) * pace; const way = solve(s, 1500, true), n = way ? way.length - 1 : 9;
    if (way && r() < (RIGHT[n] || .3)) go(way[0]); else if (r() < .5) { const some = ways.map((w, i) => [i, w]).filter(q => q[1].length > 1); if (some.length) { const [i, w] = some[r() * some.length | 0]; go([i, ...w[r() * w.length | 0]]) } }
  }
  return t;
}
export function times(level, seed, n = 60) { const r = rng(seed * 101 + 5); return Array.from({length: n}, () => play(level, r)).sort((a, b) => a - b) }
