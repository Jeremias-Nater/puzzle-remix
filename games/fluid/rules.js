// Rules, level format and solver, without any drawing. test.mjs runs this too.
// A tube is a string of colour letters from bottom to top.
// levels.txt, and challenge.txt with the challenge levels: one level per line: a digit for the empty tubes, the full tubes with 4 letters each, a space, the moves of a known solution.
// Made by make-levels.mjs. Players' progress goes by level number: a level may be replaced, but never insert, remove or move one.
export const COUNT = 5000, CHALLENGE = 1000, CAP = 4;
export function parse(line) {
  const [s, par] = line.split(' '), tubes = [];
  for (let i = 1; i < s.length; i += CAP) tubes.push(s.slice(i, i + CAP));
  for (let i = 0; i < +s[0]; i++) tubes.push('');
  return {tubes, par: +par};
}
export const uniform = s => { for (let i = 1; i < s.length; i++) if (s[i] !== s[0]) return false; return true };
export const isDone = s => s.length === CAP && uniform(s);
export const solved = t => t.every(s => !s || isDone(s));
export const run = s => { let n = 1; while (n < s.length && s[s.length - 1 - n] === s[s.length - 1]) n++; return s ? n : 0 }; // same colour on top
// how many units go from tube a to tube b; 0: not allowed
export const amount = (a, b) => !a || isDone(a) || b.length >= CAP || b && b[b.length - 1] !== a[a.length - 1] ? 0 : Math.min(run(a), CAP - b.length);
export function move(t, i, j, n) { const r = t.slice(); r[j] += t[i].slice(t[i].length - n); r[i] = t[i].slice(0, t[i].length - n); return r }
export const pour = (t, i, j) => move(t, i, j, amount(t[i], t[j]));
// all moves that change something: not one colour into an empty tube, and only one of several empty tubes
export function moves(t) {
  const m = [], e = t.indexOf('');
  t.forEach((a, i) => { if (a) t.forEach((b, j) => { if (i !== j && (b || j === e && !uniform(a)) && amount(a, b)) m.push([i, j]) }) });
  return m;
}
const key = t => t.slice().sort().join();
// depth first; returns the moves, null when there is no solution, undefined when it gave up
export function solve(start, max = 60000) {
  const seen = new Set(), path = []; let gaveUp = false;
  const go = t => {
    if (solved(t)) return true;
    const k = key(t); if (seen.has(k)) return false;
    if (seen.size >= max) { gaveUp = true; return false } seen.add(k);
    const rank = ([i, j]) => t[j] ? (run(t[i]) <= CAP - t[j].length ? 0 : 2) : 1;
    for (const m of moves(t).sort((a, b) => rank(a) - rank(b))) { path.push(m); if (go(pour(t, ...m))) return true; path.pop(); if (gaveUp) return false }
    return false;
  };
  return go(start) ? path : gaveUp ? undefined : null;
}
// true when only a handful of positions can still be reached and none of them is solved
export const deadEnd = t => solve(t, 60) === null;
// 0 normal, 1 hard (every 10th level from 20 on), 2 super hard (every 50th instead); levels count from 0
export const hard = l => l < 15 || l % 10 < 9 ? 0 : l % 50 === 49 ? 2 : 1;
export const tough = l => l % 10 === 9 ? 2 : 1; // the same for challenge levels
// the share of first tries an attentive player (player.mjs) wins: [from, to]
export function target(l, extra) {
  if (extra) return tough(l) === 2 ? [.28, .35] : [.45, .55];
  if (hard(l)) return hard(l) === 2 ? [.28, .36] : [.44, .56];
  if (l < 15) return [.97, 1];
  if (hard(l - 1)) return [.95, 1]; // a breather
  const p = Math.min(1, l / 100); return [.96 - .14 * p, 1 - .08 * p]; // a little harder until level 100, then it stays: .82 to .92
}
