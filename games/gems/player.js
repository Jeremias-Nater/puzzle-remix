// A simulated player: looks at every move, sees what it does at once, but not what falls down after it, and makes mistakes
import {parse, swap, moves, matches, won, GEM, TREASURE, ROCK, DARK, LAMP, BOX, MELON, NAME} from './rules.js';
const MAKE = {'': 0, h: 3, v: 3, b: 4.5, f: 4, '*': 8}, VALUE = {5: [3, .7], 6: [2.6, 0], 7: [3, .5], 8: [2.6, 1.2], 9: [3.2, 2]}; // of the later obstacles: when they are needed, and when not
function worth(s, i, seen) { // what it is worth to clear this place
  if (s.P[i]?.k === MELON) i = s.P[i].a; if (seen.has(i) || s.hole[i]) return 0; seen.add(i); const n = s.need, p = s.P[i]; if (!p) return 0; let v = .12; if (p.k > LAMP) return VALUE[p.k][n[NAME[p.k]] > 0 ? 0 : 1];
  if (p.k === ROCK) return n.rock > 0 ? 2.6 : .7; if (p.k === DARK) return n.dark > 0 ? 3.5 : 2; if (p.k === LAMP) return p.hp && n.lamp > 0 ? 4 : 0; if (p.k === TREASURE) return 0;
  if (s.ice[i]) return n.ice > 0 ? 2.6 : .8; if (s.slab[i] && n.slab > 0) v += 2.4; if (n['abcdef'[p.c]] > 0) v += 1; if (p.s) v += 2.5;
  if (n.gold > 0) for (let u = s.up[i], k = 0; u >= 0 && k < 7; u = s.up[u], k++) if (s.P[u]?.k === TREASURE) { v += 1.6; break } return v;
}
const around = (s, i) => [i % s.W < s.W - 1 ? i + 1 : -1, i % s.W ? i - 1 : -1, i + s.W < s.N ? i + s.W : -1, i - s.W];
function blast(s, i, k, seen) { let v = 0; const W = s.W, x = i % W, y = i / W | 0; if (k === 'h') for (let j = 0; j < W; j++) v += worth(s, y * W + j, seen); else if (k === 'v') for (let j = 0; j < s.H; j++) v += worth(s, j * W + x, seen); else if (k === 'b') { for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (a * a + b * b <= 4 && x + a >= 0 && x + a < W && y + b >= 0 && y + b < s.H) v += worth(s, (y + b) * W + x + a, seen) } else if (k === 'f') v += 2.5; else if (k === '*') v += 8; return v }
export function rate(s, [a, b]) {
  const p = s.P[a], q = s.P[b], seen = new Set(); if (p.s && q.s) return p.s === '*' || q.s === '*' ? 22 : 5 + 1.6 * (blast(s, b, p.s, seen) + blast(s, b, q.s, seen)); if (p.s === '*' || q.s === '*') { const c = p.s === '*' ? q.c : p.c; let v = 0; for (let i = 0; i < s.N; i++) if (s.P[i]?.k === GEM && s.P[i].c === c) v += worth(s, i, seen); return v * .9 }
  s.P[a] = q; s.P[b] = p; let v = 0; for (const m of matches(s, [b, a])) { v += MAKE[m.make]; for (const i of m.cells) { v += worth(s, i, seen); if (s.P[i].s) v += blast(s, i, s.P[i].s, seen); for (const j of around(s, i)) if (j >= 0 && s.P[j]?.k >= ROCK && !(s.P[j].k === BOX && s.P[j].c !== s.P[i]?.c)) v += worth(s, j, seen) } } s.P[a] = p; s.P[b] = q;
  if (s.need.gold > 0) { if (p.k === TREASURE) v += b === a + s.W ? 1.5 : 0; if (q.k === TREASURE) v += b === a + s.W ? -1.5 : 0 } return v;
}
export function choose(s, rnd, slip = .22) {
  const l = moves(s); if (!l.length) return null; const r = l.map(m => ({m, v: rate(s, m) * (.8 + .4 * rnd()) + (m[0] / s.N) * .3})).sort((x, y) => y.v - x.v); return (rnd() < slip ? r[rnd() * Math.min(r.length, 6) | 0] : r[0]).m; // now and then only one of the better moves
}
export const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
// how many moves the player needs, up to `most`; most + 1: more than that
export function need(line, seed, most = 60, slip) { const s = parse(line, seed), rnd = rng(seed * 7 + 3); s.moves = most; let n = 0; while (!won(s)) { if (n >= most) return most + 1; const m = choose(s, rnd, slip); if (!m || !swap(s, ...m)) return most + 1; n++ } return n }
