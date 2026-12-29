// The rules, without a screen. A board with holes, planks on it, screws through both.
// Move: take a screw out and put it into a free hole. A plank with one screw left swings down until it hangs or touches a
// screw. With none left it falls: off the board, or until it comes to rest on screws below it, where it covers holes. Planks lie
// in layers and slide over each other, but never over a screw: so every screw can always be reached. All planks off: won.
// Everything is counted in whole numbers (a cell is 1000, a turn is 720), so every phone gets exactly the same swing and fall.
export const CELL = 1000, TURN = 720, HALF = 340, TOUCH = 540, ROOM = 420, FIT = 120; // half a plank's width; how near a screw comes to a plank; the same for putting one in, less, because a hole that is mostly in sight must take a screw; how exactly holes must lie over each other
const SIN = Array.from({length: TURN}, (_, i) => Math.round(Math.sin(i * Math.PI * 2 / TURN) * 16384)), sin = a => SIN[a], cos = a => SIN[(a + TURN / 4) % TURN];
export const turn = (x, y, a) => [Math.round((x * cos(a) - y * sin(a)) / 16384), Math.round((x * sin(a) + y * cos(a)) / 16384)];

/* A level in one line:  par|WH|holes|screws|planks
   Cells are single characters, row by row. holes: all holes of the board. screws: the holes with a screw.
   planks, lowest first, split by a dot: path[,path]:holes. A path that ends where it starts is a solid plate. */
export const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_';
export function parse(line) {
  const [par, size, holes, screws, planks] = line.split('|'), W = +size[0], H = +size[1], at = c => { const i = ABC.indexOf(c); return [i % W * CELL, Math.floor(i / W) * CELL] };
  const L = {par: +par, W, H, holes: [...holes].map(at), screws: [...screws].map(c => holes.indexOf(c)), planks: planks.split('.').map(t => plank(t, at))};
  return L;
}
function plank(text, at) {
  const [paths, holes] = text.split(':'), o = at(paths[0]), rel = c => { const p = at(c); return [p[0] - o[0], p[1] - o[1]] }, segs = [], solids = []; let sx = 0, sy = 0, sum = 0;
  for (const p of paths.split(',')) {
    const q = [...p].map(rel); for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], n = Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2); segs.push([...a, ...b]); sx += (a[0] + b[0]) / 2 * n; sy += (a[1] + b[1]) / 2 * n; sum += n }
    if (q.length > 3 && p[0] === p[p.length - 1]) solids.push(q);
  }
  const h = [...holes].map(rel); let reach = 0; for (const [a, b, c, d] of segs) for (const [x, y] of [[a, b], [c, d]]) reach = Math.max(reach, Math.sqrt(x * x + y * y));
  return {o, segs, solids, holes: h, com: [Math.round(sx / sum), Math.round(sy / sum)], reach: reach + TOUCH, paths: paths.split(',').map(p => [...p].map(rel))};
}
// from a point of the board to the plank's own points, and how far a point is from its middle line
const local = (q, x, y) => { const dx = x - q.x, dy = y - q.y, s = sin(q.a), c = cos(q.a); return [(dx * c + dy * s) / 16384, (dy * c - dx * s) / 16384] };
function dist(P, x, y) {
  let best = Infinity;
  for (const [a, b, c, d] of P.segs) { const vx = c - a, vy = d - b; let t = ((x - a) * vx + (y - b) * vy) / (vx * vx + vy * vy); t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - a - vx * t, ey = y - b - vy * t, e = ex * ex + ey * ey; if (e < best) best = e }
  for (const s of P.solids) { let inside = false; for (let i = 1; i < s.length; i++) { const [a, b] = s[i - 1], [c, d] = s[i]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) inside = !inside } if (inside) return 0 }
  return Math.sqrt(best);
}
export const covers = (P, q, x, y, r) => { const dx = x - q.x, dy = y - q.y; if (dx * dx + dy * dy > P.reach * P.reach) return false; const [u, v] = local(q, x, y); return dist(P, u, v) < r };
export function holeAt(P, q, x, y) { const [u, v] = local(q, x, y); return P.holes.findIndex(h => (h[0] - u) ** 2 + (h[1] - v) ** 2 < FIT * FIT) }

// A place of a plank: x, y, angle. Kept once, with what it means for the holes of the board, one bit each:
// cover: no screw can go in there; fit: one of the plank's holes lies there; near: a screw there may hold or stop the plank
function pose(L, i, x, y, a) {
  const all = L.poses[i] ||= new Map(), k = x + ',' + y + ',' + a; let q = all.get(k); if (q) return q;
  const P = L.planks[i]; q = {x, y, a, k, cover: 0, fit: 0, near: 0, next: new Map(), falls: []}; all.set(k, q);
  L.holes.forEach(([u, v], h) => { if (holeAt(P, q, u, v) >= 0) q.fit |= 1 << h; else if (covers(P, q, u, v, ROOM)) q.cover |= 1 << h; if ((u - x) ** 2 + (v - y) ** 2 < 9 * P.reach * P.reach) q.near |= 1 << h });
  return q;
}
const bits = m => { let n = 0; for (; m; m &= m - 1) n++; return n };
// a position: at: the hole of every screw; occ: these holes as bits; p: the place of every plank, null when it has fallen
const position = (at, p) => ({at, occ: at.reduce((m, h) => m | 1 << h, 0), p});
export const begin = L => { L.poses = []; return position(L.screws.slice(), L.planks.map((p, i) => pose(L, i, p.o[0], p.o[1], 0))) };
const taken = s => s.p.reduce((m, q) => q ? m | q.cover : m, s.occ);
export const isFree = (L, s, h) => !(taken(s) >> h & 1);
// one plank follows gravity. Returns its new place, the same one if it stays, or null when it is off the board
export function settle(L, s, i) {
  const q = s.p[i], held = q.fit & s.occ; if (held & held - 1) return q;
  if (!held) { for (const f of q.falls) if ((s.occ & f.swept) === f.occ) return f.to; return fall(L, s, i, q) }
  const k = q.near & s.occ; let to = q.next.get(k); if (!to) q.next.set(k, to = swing(L, s, i, q, 31 - Math.clz32(held))); return to;
}
export const pinOf = (L, s, i) => { const h = L.holes.findIndex((_, h) => s.p[i].fit & s.occ & 1 << h); return h < 0 ? null : [h, holeAt(L.planks[i], s.p[i], ...L.holes[h])] }; // the first screw that holds a plank: [hole of the board, hole of the plank]
function swing(L, s, i, q, h) {
  const P = L.planks[i], [px, py] = L.holes[h], [hx, hy] = P.holes[holeAt(P, q, px, py)], cx = P.com[0] - hx, cy = P.com[1] - hy, len = Math.sqrt(cx * cx + cy * cy); if (len < 60) return q;
  const lean = a => (cx * cos(a) - cy * sin(a)) / 16384, eps = len * .0045; let a = q.a; const x0 = lean(a);
  if (Math.abs(x0) <= eps && cx * sin(a) + cy * cos(a) > 0) return q;
  const dir = x0 >= -eps ? 1 : -1, near = [], reach = P.reach + Math.sqrt(hx * hx + hy * hy); // to the right it turns clockwise
  const place = a => { const [x, y] = turn(hx, hy, a); return {x: px - x, y: py - y, a} };
  let now = place(a); for (const o of s.at) if (o !== h) { const [x, y] = L.holes[o]; if ((x - px) ** 2 + (y - py) ** 2 < reach * reach) near.push([x, y, dist(P, ...local(now, x, y))]) }
  for (let n = 0; n < TURN / 2; n++) {
    const b = (a + dir + TURN) % TURN, next = place(b); let hit = false; const d = near.map(o => dist(P, ...local(next, o[0], o[1]))); d.forEach((e, j) => { if (e < TOUCH && e < near[j][2]) hit = true }); if (hit) break;
    d.forEach((e, j) => near[j][2] = e); a = b; now = next; if (Math.abs(lean(a)) <= eps && cx * sin(a) + cy * cos(a) > 0) break;
  }
  return a === q.a ? q : pose(L, i, now.x, now.y, a);
}
// A loose plank. In small steps it goes straight down, and where screws are in the way it slides or tips over them, whatever lowers
// its middle most. When nothing does, it rests. `way` collects every step for the picture. Only + - * / and roots, so still the same everywhere
const DOWN = [0, 40], SLIDES = [[20, 35], [-20, 35], [35, 20], [-35, 20], [39, 10], [-39, 10]], SHIFTS = [2, 4, 7, 11, 16, 22, 30].flatMap(r => [[r, 0], [-r, 0], [0, r], [0, -r], [r * .7, r * .7], [-r * .7, r * .7], [r * .7, r * -.7], [r * -.7, r * -.7]]), LEAST = .5, SINK = TOUCH - 12, RAD = .00873;
export function fall(L, s, i, q, way) {
  const P = L.planks[i], end = Math.max(...L.holes.map(h => h[1])) + TOUCH, floor = [], now = L.holes.map(() => 0); let x = q.x, y = q.y, a = q.a, swept = 0, last = 0, n = 0, to;
  const measure = (x, y, a, out) => { const p = {x, y, a}; for (let h = 0; h < L.holes.length; h++) { const [u, v] = L.holes[h]; if ((u - x) ** 2 + (v - y) ** 2 > (P.reach + 60) ** 2) { out[h] = 1e6; continue } out[h] = dist(P, ...local(p, u, v)) } };
  const note = () => { for (let h = 0; h < now.length; h++) { if (now[h] < TOUCH + 60) swept |= 1 << h; floor[h] = Math.max(floor[h] ?? 0, Math.min(SINK, now[h])) } };
  const next = [], can = (u, v, b) => { measure(u, v, b, next); for (let h = 0; h < next.length; h++) if (s.occ >> h & 1 && next[h] < floor[h] - 1 && !(next[h] > now[h] - .5 && next[h] > floor[h] - 30)) return false; return true }; // a turn around a screw keeps its distance only to within some tenths: that must not stop it
  const top = () => { let m = 1e9; for (const [e, f, g, h] of P.segs) m = Math.min(m, y + (e * sin(a) + f * cos(a)) / 16384, y + (g * sin(a) + h * cos(a)) / 16384); return m };
  measure(x, y, a, now); note(); way?.push([x, y, a]);
  for (; n < 1500; n++) {
    let best = null, most = 0, turned = 0;
    if (can(x + DOWN[0], y + DOWN[1], a)) best = [x, y + DOWN[1], a];
    else {
      const mx = x + (P.com[0] * cos(a) - P.com[1] * sin(a)) / 16384, my = y + (P.com[0] * sin(a) + P.com[1] * cos(a)) / 16384;
      for (const [u, v] of SLIDES) if (v > most && can(x + u, y + v, a)) { most = v; best = [x + u, y + v, a] }
      for (let h = 0; h < now.length; h++) if (s.occ >> h & 1 && now[h] < TOUCH + 45) {
        const [u, v] = L.holes[h], off = mx - u, tie = Math.abs(off) <= 30; if (tie && my > v) continue; // it hangs on this screw
        const d = tie ? last || 1 : off > 0 ? 1 : -1, gain = tie ? .1 : Math.abs(off) * RAD; if (gain <= most) continue;
        const b = (a + d + TURN) % TURN, c = (cos(a) * cos(b) + sin(a) * sin(b)) / 268435456, e = (cos(a) * sin(b) - sin(a) * cos(b)) / 268435456, X = u + (x - u) * c - (y - v) * e, Y = v + (x - u) * e + (y - v) * c;
        if (can(X, Y, b)) { most = gain; best = [X, Y, b]; turned = d }
      }
    }
    if (!best) { // held by two screws at once: it can still turn and shift together
      const mid = (x, y, a) => y + (P.com[0] * sin(a) + P.com[1] * cos(a)) / 16384, my = mid(x, y, a), mx = x + (P.com[0] * cos(a) - P.com[1] * sin(a)) / 16384, around = [[mx, my]]; most = LEAST;
      for (let h = 0; h < now.length; h++) if (s.occ >> h & 1 && now[h] < TOUCH + 45) around.push(L.holes[h]);
      for (const d of [1, -1]) { const b = (a + d + TURN) % TURN, c = (cos(a) * cos(b) + sin(a) * sin(b)) / 268435456, e = (cos(a) * sin(b) - sin(a) * cos(b)) / 268435456;
        for (const [u, v] of around) { const X = u + (x - u) * c - (y - v) * e, Y = v + (x - u) * e + (y - v) * c; for (const [i, j] of SHIFTS) { const gain = mid(X + i, Y + j, b) - my; if (gain > most && can(X + i, Y + j, b)) { most = gain; best = [X + i, Y + j, b]; turned = d } } } }
    }
    if (!best) break; [x, y, a] = best; last = turned || last; measure(x, y, a, now); note(); way?.push([x, y, a]); if (top() > end) { to = null; break }
  }
  if (to === undefined) { x = Math.round(x); y = Math.round(y); to = Math.abs(x - q.x) + Math.abs(y - q.y) < 60 && Math.min(Math.abs(a - q.a), TURN - Math.abs(a - q.a)) < 4 ? q : pose(L, i, x, y, a) }
  if (!way) q.falls.push({swept, occ: s.occ & swept, to}); return to;
}
export function move(L, s, screw, hole) { // the caller has checked isFree
  const at = s.at.slice(), was = 1 << at[screw]; at[screw] = hole; const t = {at, occ: s.occ & ~was | 1 << hole, p: s.p.slice()};
  for (let i = 0; i < t.p.length; i++) if (t.p[i] && t.p[i].near & was) t.p[i] = settle(L, t, i); return t;
}
export const drill = (L, list, x, y) => { L.holes.push([x, y]); L.poses = []; return list.map(s => position(s.at, s.p.map((q, i) => q && pose(L, i, q.x, q.y, q.a)))) }; // one more hole, in every position of the list
export const won = s => s.p.every(p => !p);
export function moves(L, s) { const no = taken(s), out = []; for (let i = 0; i < s.at.length; i++) for (let h = 0; h < L.holes.length; h++) if (!(no >> h & 1)) out.push([i, h]); return out }
export const freeHoles = (L, s) => L.holes.length - bits(taken(s));
const holding = s => Math.max(s.p.some(q => q) ? 1 : 0, bits(s.p.reduce((m, q) => q ? m | q.fit & s.occ : m, 0))); // each of these screws has to move at least once
const key = s => s.occ + '|' + s.p.map(p => p ? p.k : '').join(';'); // which screw is where makes no difference
// the shortest way to win: a list of [screw, hole]. null: there is none. undefined: not found within `limit` positions
export function solve(L, s, limit) { const it = search(L, s, limit); for (;;) { const r = it.next(); if (r.done) return r.value } }
// the same in small steps, so that the game can go on meanwhile
export function* search(L, s, limit = 5000) {
  const seen = new Set([key(s)]), rows = [], add = n => { const f = (n.g + n.h) * 64 - n.g; (rows[f] ||= []).push(n); return f }; add({s, g: 0, h: holding(s)}); let count = 0;
  for (let f = 0; f < rows.length; f++) while (rows[f]?.length) {
    const n = rows[f].pop(); if (won(n.s)) { const way = []; for (let m = n; m.up; m = m.up) way.unshift(m.by); return way }
    if (++count > limit) return undefined; if (count % 40 === 0) yield; let low = f;
    for (const by of moves(L, n.s)) { const t = move(L, n.s, ...by), k = key(t); if (seen.has(k)) continue; seen.add(k); low = Math.min(low, add({s: t, g: n.g + 1, h: holding(t), up: n, by})) }
    f = low;
  }
  return null;
}
// for the drill: the best cell for one more hole, high up and away from the planks. null: no room
export function drillSpot(L, s) {
  let best = null, most = -1; if (L.holes.length > 30) return null; // a hole is one bit
  for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) { const X = x * CELL, Y = y * CELL; if (L.holes.some(h => h[0] === X && h[1] === Y) || s.p.some((q, i) => q && covers(L.planks[i], q, X, Y, ROOM))) continue;
    let d = 2000; s.p.forEach((q, i) => { if (q) d = Math.min(d, dist(L.planks[i], ...local(q, X, Y))) }); d += (L.H - y) * 300; if (d > most) { most = d; best = [X, Y] } }
  return best;
}
