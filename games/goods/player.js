// Two players: solve() knows everything and looks for a short way; play() is an attentive person, to find out how hard a level is.
import {move, clone, front, room, stuck, won, open, settle} from './rules.js';
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
// The next few moves that bring three of kind c together, or null: a list of [shelf, place, shelf, place]
export function gather(s0, c, target) {
  if (!s0.shelves[target].layers[0].some(x => !x || x !== c)) return null; const s = clone(s0), way = [], go = (a, i, b, j) => { const n = s.sets; way.push([a, i, b, j]); move(s, a, i, b, j); return s.sets > n };
  for (let k = 0; k < 12; k++) {
    const q = s.shelves[target], l = q.layers[0], hole = l.indexOf(null), mine = of(s, c, target); if (l.filter(x => x === c).length + mine.length < 3) return null;
    if (hole >= 0) { const p = mine.sort((p, q) => alone(s, p) - alone(s, q))[0]; if (!p) return null; if (go(p[0], p[1], target, hole)) return {way, s}; continue }
    // the target is full: something else has to leave, best to where it finds its like
    const i = l.findIndex(x => x && x !== c); if (i < 0) return null; const to = place(s, l[i], target, c); if (!to) return null; if (go(target, i, ...to)) return null;
  }
  return null;
}
const of = (s, c, not) => { const l = []; for (let a = 0; a < s.shelves.length; a++) { const q = s.shelves[a]; if (a === not || !open(s, q)) continue; const g = q.layers[0]; if (g) for (let i = 0; i < g.length; i++) if (g[i] === c) l.push([a, i, c]) } return l }; // where kind c stands in front
const count = (s, a) => s.shelves[a].layers[0].filter(Boolean).length;
const alone = (s, [a]) => s.shelves[a].layers.length > 1 ? -1 : 0;
function place(s, kind, not, avoid) { // a free place for something of this kind
  let best = null, v = -1e9; s.shelves.forEach((q, b) => { if (b === not || q.kind !== 'w' || !open(s, q)) return; const l = q.layers[0], j = l.indexOf(null); if (j < 0) return; const n = l.filter(x => x === kind).length * 3 - l.filter(x => x && x !== kind).length - (l.includes(avoid) ? 2 : 0) - (q.layers.length > 1 && l.every(x => !x) ? 5 : 0); if (n > v) { v = n; best = [b, j] } }); return best;
}
// moves that empty the front of shelf a, so that what is behind comes forward
export function dig(s0, a) {
  const s = clone(s0), way = []; const deep = s.shelves[a].layers.length; if (deep < 2) return null;
  for (let k = 0; k < 3; k++) { const l = s.shelves[a].layers[0], i = l.findIndex(Boolean), to = place(s, l[i], a); if (!to) return null; way.push([a, i, ...to]); move(s, a, i, ...to); if (s.shelves[a].layers.length < deep) return {way, s} } return null;
}
function options(s) {
  const n = {}, list = []; for (const [, , c] of front(s)) n[c] = (n[c] || 0) + 1;
  for (const c in n) if (n[c] >= 3) s.shelves.forEach((q, b) => { if (q.kind === 'w' && open(s, q)) { const g = gather(s, c, b); if (g) list.push({...g, set: 1, kind: c}) } });
  s.shelves.forEach((q, a) => { if (open(s, q) && q.layers.length > 1) { const g = dig(s, a); if (g) list.push({...g, set: 0}) } }); return list;
}
// What a state is worth: sets made, free places and kinds in front that are complete, against moves needed
const worth = (o, all) => { const n = {}; let t = 0, two = 0; for (const [, , c] of front(o.s)) { n[c] = (n[c] || 0) + 1; if (n[c] === 3) t++; if (n[c] === 2) two++ } return o.s.sets * 6 + Math.min(4, room(o.s)) * .8 + Math.min(3, t) * 2.2 + two * .3 - all * 1.4 };
// a beam search: [[shelf, place, shelf, place], ...] or null
export function solve(level, width = 6) {
  let beam = [{s: clone(level), way: []}], best = null; settle(beam[0].s);
  for (let k = 0; k < 90 && beam.length; k++) {
    const next = [], seen = new Set();
    for (const b of beam) for (const o of options(b.s)) {
      const way = b.way.concat(o.way); if (best && way.length >= best.length) continue; if (won(o.s)) { best = way; continue } if (stuck(o.s)) continue;
      const id = o.s.shelves.map(q => q.layers.length + [...(q.layers[0] || [])].map(c => c || '.').sort().join('')).sort().join(); if (seen.has(id)) continue; seen.add(id); next.push({s: o.s, way, v: worth(o, way.length)});
    }
    if (best && k > best.length) break; next.sort((p, q) => q.v - p.v); beam = next.slice(0, width);
  }
  return best;
}

/* ---------- a person ---------- */
// Times in seconds, guesses to be corrected when real ones are known: finding three alike takes longer the more there is to see
const LOOK = .9, EACH = .055, DRAG = .85, SEE = .86, SLIP = .05;
// Plays a level without a clock. Returns seconds until it is won, or Infinity if nothing went any more
export function play(level, r) {
  let s = clone(level), t = 1.5; settle(s); const wild = k => Math.exp(k * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r())), pace = wild(.18);
  for (let k = 0; k < 400; k++) {
    if (won(s)) return t; if (stuck(s)) return Infinity;
    const seen = front(s).length, all = options(s), sets = all.filter(o => o.set), kinds = [...new Set(sets.map(o => o.kind))]; t += (LOOK + EACH * seen) * wild(.45) * pace;
    let o = null; const free = room(s);
    if (kinds.length && r() < 1 - (1 - SEE) ** Math.sqrt(kinds.length)) { // sees one of the sets, mostly the easy one
      const c = kinds[r() * kinds.length | 0], l = sets.filter(o => o.kind === c || r() < .3).sort((p, q) => p.way.length - q.way.length); o = l[0];
    } else { // moves something to see what is behind, with a little care for room
      const l = all.filter(o => !o.set).map(o => [o, o.way.length * 1.2 - Math.min(3, room(o.s)) * .9 + (stuck(o.s) ? r() < .8 ? 9 : 0 : 0) + r() * 1.6]).sort((p, q) => p[1] - q[1]); if (l.length && (!kinds.length || r() < .5)) o = l[0][0]; else { t += .8; if (kinds.length) continue }
    }
    if (!o) o = all[r() * all.length | 0]; if (!o) return Infinity;
    for (const m of o.way) {
      if (r() < SLIP && free > 1) { // puts it somewhere without a plan
        const f = front(s), p = f[r() * f.length | 0], b = s.shelves.flatMap((q, b) => q.kind === 'w' && open(s, q) ? q.layers[0].flatMap((c, j) => c ? [] : [[b, j]]) : []), to = b[r() * b.length | 0]; if (p && to && to[0] !== p[0]) { move(s, p[0], p[1], ...to); t += DRAG * pace; break }
      }
      t += DRAG * wild(.25) * pace; if (!move(s, ...m)) break; if (won(s)) return t; if (stuck(s)) return Infinity;
    }
  }
  return Infinity;
}
export function times(level, seed, n = 60) { const r = rng(seed * 101 + 5); return Array.from({length: n}, () => play(level, r)).sort((a, b) => a - b) }
