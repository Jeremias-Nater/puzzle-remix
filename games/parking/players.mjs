// Simulated players, to estimate how often people win a level at the first try. Only make.mjs and measure.mjs use this.
import * as R from './rules.js';
// tries out every car in the head and looks at what it sets free
function think(s, r) { // what can be seen after each car has gone. Opened boxes are not peeked at: they count as unknown
  const cars = R.open(s), boxes = new Set(s.grid.flatMap((v, i) => R.isBox(v) ? [i] : [])); let best = -1, top = -1e9;
  for (const i of cars) { const t = R.copy(s), out = R.leave(t, i), three = R.park(t, out), n = {}; let v = -t.hold.length * 3 + (three ? 6 : 0) + r();
    for (const j of R.open(t)) if (!boxes.has(j) && (t.id[j] < 1000 || s.id.includes(t.id[j]))) n[t.grid[j] - R.CAR] = (n[t.grid[j] - R.CAR] || 0) + 1; const held = {}; for (const x of t.hold) held[x.c] = (held[x.c] || 0) + 1;
    if (t.hold.length >= t.spaces) v -= 1000; for (const c in held) v += held[c] + (n[c] || 0) >= 3 ? 3 + held[c] * 2 : held[c] === 2 ? 1 : -1; for (const c in n) if (n[c] >= 3 && !held[c]) v += 1.5; if (v > top) { top = v; best = i } }
  return best;
}
// `careful` takes the best car that can be seen (rules.js, choose), `thinking` looks one car ahead, `hasty` takes any car every fifth time
export const PLAYERS = {careful: R.choose, hasty: (s, r) => r() < .2 ? (o => o[r() * o.length | 0])(R.open(s)) : R.choose(s, r), thinking: think};
const play = (start, pick, r) => { const s = R.copy(start); for (;;) { if (R.won(s)) return 1; const i = pick(s, r); if (i < 0) return 0; R.park(s, R.leave(s, i)); if (R.lost(s)) return 0 } };
export function wins(s, who, r, n) { let w = 0; for (let i = 0; i < n; i++) w += play(s, PLAYERS[who], r); return w / n }
// the difficulty rule all Puzzle Remix games share, by level number counted from 1: every 10th from 20 is hard, every 50th super hard, the one after is easy.
// From R.COUNT on come the challenge levels: every 10th is super hard, all others are hard
export const kind = n => n >= R.COUNT ? (n + 1) % 10 === 0 ? 'super' : 'hard' : (n + 1) % 50 === 0 ? 'super' : n >= 19 && (n + 1) % 10 === 0 ? 'hard' : n >= 20 && n % 10 === 0 ? 'easy' : 'normal';
