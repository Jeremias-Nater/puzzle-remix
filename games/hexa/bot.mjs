// Plays levels for make-levels.mjs: once as well as it can (the solution), and often like a hasty player (how hard it is).
import {begin, copy, place, isFree, won, full, left, top, face, run} from './rules.js';
function worth(L, s) {
  let v = 0; for (const k in L.goals) v -= left(L, s, k) * (k === 'n' ? 1 : k === 'z' ? 9 : 1.6);
  for (const w of s.wax) v -= w * 14; for (const w of s.seal) if (w) v -= 9;
  s.st.forEach((a, i) => {
    if (!a) { if (isFree(L, s, i)) v += 2.5; return }
    for (let k = 1; k < a.length; k++) if (a[k] !== a[k - 1]) v -= 2.2;
    const n = run(a); v += n * n * .06; if (n < a.length) { const c = a[a.length - n - 1]; if (L.near[i].some(j => face(s, j) === c)) v += 1.5 }
    if (n > 4) for (const j of L.near[i]) if (s.wax[j] && (!L.want[j] || L.want[j] === top(a)) || s.seal[j] || L.cells[j].c === 'f') v += 1;
  });
  return v;
}
function options(L, s) {
  const o = []; s.tray.forEach((t, a) => { if (t && s.tray.indexOf(t) === a) s.st.forEach((_, i) => { if (isFree(L, s, i)) { const n = copy(s); place(L, n, a, i); o.push({s: n, a, i, v: worth(L, n)}) } }) }); return o;
}
// a beam search; returns the moves or null
export function best(L, width = 14, max = 60) {
  let beam = [{s: begin(L), way: ''}];
  for (let d = 0; d < max; d++) {
    const all = [], seen = new Set();
    for (const b of beam) for (const o of options(L, b.s)) {
      const way = b.way + o.a + o.i.toString(36); if (won(L, o.s)) return way; if (full(L, o.s)) continue;
      const key = o.s.st.join() + '|' + o.s.tray.slice().sort().join() + o.s.wax.join('') + (o.s.got.z || 0); if (seen.has(key)) continue; seen.add(key); all.push({s: o.s, way, v: o.v});
    }
    if (!all.length) return null; beam = all.sort((x, y) => y.v - x.v).slice(0, width);
  }
  return null;
}
// a hasty player: sees only the next move, and not exactly. Returns the number of moves, or 0 when the comb is full
export function hasty(L, r, blur, max = 90) {
  const s = begin(L); let cur = s;
  for (let d = 1; d <= max; d++) {
    let b = null, bv = -1e9; for (const o of options(L, cur)) { const v = o.v + (r() + r() - 1) * blur; if (v > bv) { bv = v; b = o } }
    if (!b) return 0; cur = b.s; if (won(L, cur)) return d; if (full(L, cur)) return 0;
  }
  return 0;
}
