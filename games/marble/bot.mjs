// A simulated player for measuring how hard a level is: looks one box ahead, sees the trays on the screen, and makes mistakes.
import {parse, clone, free, go, front, won, lost, SHOW, QUEUES, CAP} from './rules.js';
const SLIP = .03, BLUR = 1.0;
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
function value(s, hidden) { // hidden: what the player didn't know before
  if (won(s)) return 99; if (lost(s)) return -60;
  let v = -s.n * 1.1 - (s.n > 8 ? 5 : s.n > 7 ? 2.5 : s.n > 6 ? 1 : 0); const have = s.belt.slice();
  for (let d = 1; d < SHOW; d++) for (let q = 0; q < QUEUES; q++) { const c = s.queue[q][s.pos[q] + d]; if (have[c] > 0) { have[c]--; v += d === 1 ? .8 : d === 2 ? .45 : .2 } }
  const open = new Set, l = free(s); let guess = 0; for (const i of l) if (hidden[i]) guess++; else open.add(s.color[i]);
  for (let q = 0; q < QUEUES; q++) if (open.has(front(s, q))) v += .7; return v + Math.min(3, guess) * .25 + Math.min(6, l.length) * .12;
}
// one game; returns the boxes in order if it was won, else null
export function run(level, r) {
  const s = clone(level), way = [];
  while (!won(s)) {
    if (lost(s)) return null; const l = free(s); if (!l.length) return null; let best = -1, top = -1e9;
    if (r() < SLIP) best = l[r() * l.length | 0]; else for (const i of l) { const t = clone(s); go(t, i); const v = value(t, s.hidden) + (r() + r() - 1) * BLUR * 2; if (v > top) { top = v; best = i } }
    go(s, best); way.push(best);
  }
  return way;
}
// the share of games won, and the way of one that was
export function rate(line, games, seed = 1) { const s = typeof line === 'string' ? parse(line) : line, r = rng(seed); let n = 0, way = null; for (let k = 0; k < games; k++) { const w = run(s, r); if (w) { n++; way ||= w } } return {share: n / games, way} }
// the same for a player who only ever takes a box that fits a front tray, without looking ahead: hard levels must not be won like that
export function simple(line, games, seed = 1) { const r = rng(seed), start = parse(line); let n = 0; for (let k = 0; k < games; k++) { const s = clone(start); while (!won(s) && !lost(s)) { const f = free(s), m = f.filter(i => s.queue.some((_, q) => front(s, q) === s.color[i])), l = m.length ? m : f; go(s, l[r() * l.length | 0]) } n += won(s) } return n / games }
