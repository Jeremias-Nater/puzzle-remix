// A simulated player for measuring how hard a level is: looks one tap ahead, sees the buses on the road, and makes mistakes.
import {parse, clone, free, frozen, go, atStop, waiting, won, lost, DIRS} from './rules.js';
const SLIP = .04, BLUR = .55, STEPS = Object.values(DIRS);
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };

// how many others have to go first until somebody for a bus at the stop can get out. `hidden`: what the player doesn't know
function need(s, colors, hidden) {
  const {c, r, cell} = s, cost = new Uint8Array(c * r).fill(99); let layer = [], next = [], guess = 9; for (let x = 0; x < c; x++) layer.push(x);
  for (let d = 0; layer.length && d < 9; d++) {
    for (let q = 0; q < layer.length; q++) {
      const at = layer[q], w = cell[at]; if (cost[at] <= d || w < 0) continue; cost[at] = d;
      if (w) { const i = w - 1; if (frozen(s, i)) continue; if (hidden[i]) guess = Math.min(guess, d + 1); else if (colors.includes(s.color[i])) return Math.min(d, guess) }
      const x = at % c, y = at / c | 0; for (const [dx, dy] of STEPS) { const u = x + dx, v = y + dy; if (u >= 0 && v >= 0 && u < c && v < r) (w ? next : layer).push(v * c + u) }
    }
    layer = next; next = [];
  }
  return guess;
}
function value(s, hidden) {
  if (won(s)) return 99; if (lost(s)) return -99;
  const stop = atStop(s), colors = stop.map(b => s.buses[b].color), last = stop[stop.length - 1], soon = s.buses.slice(last + 1, last + 3).map(b => b.color), n = need(s, colors, hidden), w = waiting(s);
  let v = -n * .9 - w; for (const i of s.slots) if (i >= 0) { const k = soon.indexOf(s.color[i]); if (k >= 0) v += k ? .35 : .6 }
  if (w + n > s.slots.length) v -= 6; else if (w + n === s.slots.length) v -= .8; return v;
}
// one game; returns the taps if it was won, else null
export function run(level, r) {
  const s = clone(level), taps = [];
  while (!won(s)) {
    if (lost(s)) return null; const l = free(s); let best = -1, top = -1e9; if (r() < SLIP) { best = l[r() * l.length | 0]; if (!go(s, best)) continue; taps.push(best); continue }
    for (const i of l) { const t = clone(s), hidden = s.hidden, log = go(t, i); if (!log) continue; const v = value(t, hidden) + (log[0].bus >= 0 ? 1.5 : 0) + (r() + r() - 1) * BLUR * 2; if (v > top) { top = v; best = i } }
    if (best < 0) return null; go(s, best); taps.push(best);
  }
  return taps;
}
// the share of games won, and the taps of one that was
export function rate(line, games, seed = 1) { const s = typeof line === 'string' ? parse(line) : line, r = rng(seed); let n = 0, way = null; for (let k = 0; k < games; k++) { const w = run(s, r); if (w) { n++; way ||= w } } return {share: n / games, way} }
