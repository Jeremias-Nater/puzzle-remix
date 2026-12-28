// The rules without any drawing: levels, moves and a solver. tools/test.mjs runs this too.
export const COUNT = 1000, CAP = 4;
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };

// a tube is a list of colour numbers from bottom to top
export const top = t => t[t.length - 1];
export const run = t => { let n = 0; while (n < t.length && t[t.length - 1 - n] === top(t)) n++; return n };
export const full = t => t.length === CAP && run(t) === CAP;
export const amount = (a, b) => !a.length || b.length === CAP || b.length && top(b) !== top(a) ? 0 : Math.min(run(a), CAP - b.length);
export const solved = ts => ts.every(t => !t.length || full(t));
export const pour = (ts, i, j) => { const n = amount(ts[i], ts[j]); if (i === j || !n) return 0; ts[j].push(...ts[i].splice(-n)); return n };
// moves worth making: never from a finished tube, never one colour from tube to empty tube
export function moves(ts) {
  const out = [], hole = ts.findIndex(t => !t.length);
  ts.forEach((a, i) => { if (!a.length || full(a)) return; const r = run(a);
    ts.forEach((b, j) => { if (i === j || !b.length && (j !== hole || r === a.length)) return; const n = amount(a, b); if (n) out.push({i, j, n, w: (b.length ? 4 : 0) + (r === a.length ? 3 : 0) + (n === r ? 2 : -5) + (b.length && run(b) === b.length ? 2 : 0)}) }) });
  return out.sort((p, q) => q.w - p.w);
}
// depth first with memory; returns the moves [i, j] or null. Gives up after `limit` positions
export function solve(start, limit = 20000) {
  const seen = new Set(), path = []; let count = 0;
  const go = ts => {
    if (solved(ts)) return true; const key = ts.map(t => t.join('.')).sort().join('|'); if (seen.has(key) || ++count > limit) return false; seen.add(key);
    for (const {i, j} of moves(ts)) { const next = ts.map(t => [...t]); pour(next, i, j); path.push([i, j]); if (go(next)) return true; path.pop() }
    return false;
  };
  return go(start.map(t => [...t])) ? path : null;
}
// The same number always gives the same level. Colours rise from 2 to 12 and go up and down a little, so hard ones are followed by easy ones
export function build(n) {
  const wave = [0, 1, 0, 2, 1, 3, 1, 2, 0, 4][n % 10], colors = n < 2 ? 2 + n : Math.min(12, 3 + Math.floor(Math.sqrt(n) * .3) + (n < 6 ? n >> 1 : wave)), hidden = n > 10 && n % 7 === 4, hard = n > 5 && n % 10 === 9;
  for (let k = 0; ; k++) {
    const r = rng(n * 7919 + k * 104729 + 13), all = []; for (let c = 0; c < colors; c++) for (let i = 0; i < CAP; i++) all.push(c);
    for (let i = all.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [all[i], all[j]] = [all[j], all[i]] }
    const palette = Array.from({length: 12}, (_, i) => i); for (let i = 11; i > 0; i--) { const j = r() * (i + 1) | 0; [palette[i], palette[j]] = [palette[j], palette[i]] }
    const tubes = []; for (let c = 0; c < colors; c++) tubes.push(all.slice(c * CAP, c * CAP + CAP).map(v => palette[v]));
    tubes.push([]); if (colors > 2) tubes.push([]);
    if (tubes.some(full)) continue; const way = solve(tubes); if (way) return {tubes, par: way.length, hidden, hard};
  }
}
