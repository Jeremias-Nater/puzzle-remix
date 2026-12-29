// Rules and level format, without any drawing. test.mjs and tools/make-levels.mjs run this too.
// levels.txt, and challenge.txt with the challenge levels: one level per line: width, picture (row by row, a letter per colour of colors.js, . is empty), queues, a known solution.
//   queues: a10b20/c15 are two queues; the first pig of each is in front. A capital letter: the colour shows only once the pig is in front.
//   solution: a digit is a tap on that queue, a letter on that waiting place (a is the first), each after the pig before has finished its lap.
// Made by tools/make-levels.mjs. Players' progress goes by level number, so never insert, remove or move levels that are out.
export const COUNT = 2000, CHALLENGE = 1000, PLACES = 5, BELT = 5; // places to wait, pigs on the belt at once
// Puzzle Remix's rule for all games. l counts from 0. 0: normal, 1: hard (20, 30, 40 ...), 2: super hard (every 50th)
// Of the challenge levels every 10th is super hard and all others are hard
export const grade = (l, challenge) => challenge ? (l + 1) % 10 ? 1 : 2 : (l + 1) % 50 === 0 ? 2 : l > 10 && (l + 1) % 10 === 0 ? 1 : 0;
export function parse(line) {
  const [w, cells, q, way] = line.split(' ');
  return {w: +w, h: cells.length / w, cells: [...cells], way,
    queues: q.split('/').map(s => [...s.matchAll(/([a-zA-Z])(\d+)/g)].map(m => ({c: m[1].toLowerCase(), n: +m[2], hidden: m[1] < 'a'})))};
}
// a lap goes along the bottom to the right, up, along the top to the left, and down. Stop p looks at one row or column
export const stops = (w, h) => 2 * (w + h);
export function sight({w, h, cells}, p) { // the first pixel seen from stop p, or -1
  let at, d, n;
  if (p < w) { at = (h - 1) * w + p; d = -w; n = h }
  else if ((p -= w) < h) { at = (h - p) * w - 1; d = -1; n = w }
  else if ((p -= h) < w) { at = w - 1 - p; d = w; n = h }
  else { at = (p - w) * w; d = 1; n = w }
  for (; n--; at += d) if (cells[at] !== '.') return at;
  return -1;
}
// a whole lap of a pig that is alone on the belt; eats from the picture and returns how much is still missing
export function lap(b, c, n) { for (let p = 0, e = stops(b.w, b.h); p < e && n; p++) { const i = sight(b, p); if (i >= 0 && b.cells[i] === c) { b.cells[i] = '.'; n-- } } return n }
// one tap as in a solution, on {w, h, cells, queues, wait: []}. False: not possible, or no place left
export function tap(s, t) {
  const f = t < 'a' ? s.queues[+t]?.shift() : s.wait[t.charCodeAt(0) - 97]; if (!f) return false;
  if (t >= 'a') s.wait[t.charCodeAt(0) - 97] = null;
  const n = lap(s, f.c, f.n); if (!n) return true;
  let i = s.wait.findIndex(x => !x); if (i < 0) i = s.wait.length; if (i >= PLACES) return false;
  s.wait[i] = {c: f.c, n}; return true;
}
export const done = s => s.cells.every(c => c === '.');
