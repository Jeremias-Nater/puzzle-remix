// A simulated player: looks for an end that can be carried to a place where its rope crosses less, does not see everything and makes mistakes.
import {parse, clone, rest, place, movable, empty, slotAt, won} from './rules.js'; import {crossings} from './ropes.js';
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const bell = r => (r() + r() + r() + r() + r() + r() - 3) / .707;
const meet = (ax, ay, bx, by, cx, cy, dx, dy) => { const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (!d) return false; const s = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, t = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d; return s > 0 && s < 1 && t > 0 && t < 1 };
// all moves with what they seem to lead to: how many crossings the rope would have. An end that is carried comes loose up to the first place where its rope lies under another
export function moves(w) {
  const cross = crossings(w.left), out = [], slots = [...Array(w.w * w.h).keys()].filter(s => empty(w, s)), at = w.left.map(() => []), z = (r, i) => r.p[i * 3 + 2];
  for (const [a, b, x, y, i, j] of cross) { const over = z(w.left[a], i) > z(w.left[b], j); at[a].push({i, x, y, over}); at[b].push({i: j, x, y, over: !over}) }
  w.left.forEach((r, n) => { if (!at[n].length) return; r.pins.forEach((q, k) => { if (!movable(w, r, k)) return; let keep = 0; const from = [];
    for (const dir of [-1, 1]) { const o = r.pins[k + dir]; if (!o) continue; const l = at[n].filter(c => dir > 0 ? c.i >= q.i && c.i < o.i : c.i < q.i && c.i >= o.i).sort((a, b) => (a.i - b.i) * dir), u = l.findIndex(c => !c.over); if (u < 0) from.push([o.x, o.y]); else { keep += l.length - u; from.push([l[u].x, l[u].y]) } }
    const all = r.pins.length > 2 && k !== 1 ? at[n].filter(c => k ? c.i < r.pins[1].i : c.i >= r.pins[1].i).length : 0;
    for (const s of slots) { const [x, y] = slotAt(w, s); let c = keep + all; for (const [fx, fy] of from) for (const o of w.left) if (o !== r) for (let i = 0; i < o.n - 1; i += 2) { const e = i * 3, m = Math.min(o.n - 1, i + 2) * 3; if (meet(fx, fy, x, y, o.p[e], o.p[e + 1], o.p[m], o.p[m + 1])) c++ } out.push({r: r.id, k, s, c, was: at[n].length}) } }) });
  return out;
}
export const value = m => m.c - m.was - (m.c ? 0 : 1.2);
// one game; returns the seconds it took and its moves, or null if it went on for too long
export function run(start, r, most = 70) {
  const w = clone(start), way = []; let time = 1.5, last = -1;
  while (!won(w)) {
    if (way.length >= most) return null; const l = moves(w); if (!l.length) return null; let best = null, top = 1e9;
    for (const m of l) { if (r() < .25) continue; const v = value(m) + bell(r) * .55 + (m.r === last ? .8 : 0); if (v < top) { top = v; best = m } } best ||= l[r() * l.length | 0];
    time += (1.15 + (1.3 + .13 * Math.min(12, crossings(w.left).length)) * Math.exp(bell(r) * .4)); last = best.r; place(w, w.ropes[best.r], best.k, best.s); rest(w, .003); way.push([best.r, best.k, best.s]);
  }
  return {time, way};
}
// how many of a hundred players make it in so many seconds: quick and slow ones, from the times of a few games
export function share(times, limit) { let n = 0; const r = rng(3); for (let i = 0; i < 600; i++) { const t = times[i % times.length]; n += t !== null && t * Math.exp(bell(r) * .28) <= limit } return n / 600 }
