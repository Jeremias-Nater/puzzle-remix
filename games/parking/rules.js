// The rules without any drawing. make.mjs, test.mjs and the game all use this.
// The parking lot is a grid that is open at the bottom. A car can leave when free cells lead from it to the bottom edge. It takes one
// of the spaces; three of one colour are picked up by a train. When every space is taken, the level is lost.
export const COUNT = 5000, CHALLENGE = 1000, CHUNK = 500, SPACES = 7; // the challenge levels, all hard, are kept behind the normal ones: number COUNT and up
// what is in a cell: FREE, TREE, WALL (a barrier, stands in the way like a tree), CAR + colour, BOX + colour, TUNNEL + number
export const FREE = 0, TREE = 1, WALL = 2, CAR = 10, BOX = 30, TUNNEL = 50;
export const isCar = v => v >= CAR && v < BOX, isBox = v => v >= BOX && v < TUNNEL, isTunnel = v => v >= TUNNEL;
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
export const mix = (list, r) => { for (let i = list.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [list[i], list[j]] = [list[j], list[i]] } return list };

/* ---------- levels as text ---------- */
// "7 <cells> <tunnels> [h]": width; one letter per cell; the cars in each tunnel; h for hard
// cells: . free, # tree, a-i car, A-I box with a car inside, ^ > v < tunnel and where it leads, = barrier. An empty list is -
export const DIRS = '^>v<', STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const colour = ch => ch.charCodeAt(0) - 97;
export function read(text) {
  const [w, cells, ts, h] = text.split(' '), W = +w, queues = ts === '-' ? [] : ts.split(','), tunnels = [];
  const grid = [...cells].map((ch, at) => {
    if (ch === '.') return FREE; if (ch === '#') return TREE; if (ch === '=') return WALL;
    const d = DIRS.indexOf(ch); if (d >= 0) { tunnels.push({at, d, front: at + STEP[d][0] + STEP[d][1] * W, q: [...queues[tunnels.length]].map(colour)}); return TUNNEL + tunnels.length - 1 }
    return ch < 'a' ? BOX + colour(ch.toLowerCase()) : CAR + colour(ch);
  });
  // id: every car keeps its number, so that the drawing can follow it. next: how many cars each tunnel has sent out. hold: the spaces
  return {w: W, h: grid.length / W, grid, id: grid.map((v, i) => isCar(v) || isBox(v) ? i : -1), tunnels, next: tunnels.map(() => 0), hold: [], spaces: SPACES, hard: h === 'h'};
}
export function write(s) {
  const cells = s.grid.map(v => v === FREE ? '.' : v === TREE ? '#' : v === WALL ? '=' : isTunnel(v) ? DIRS[s.tunnels[v - TUNNEL].d] : isBox(v) ? String.fromCharCode(65 + v - BOX) : String.fromCharCode(97 + v - CAR)).join('');
  return [s.w, cells, s.tunnels.map(t => t.q.map(c => String.fromCharCode(97 + c)).join('')).join(',') || '-', ...(s.hard ? ['h'] : [])].join(' ');
}
export const copy = s => ({...s, grid: [...s.grid], id: [...s.id], next: [...s.next], hold: s.hold.map(x => ({...x}))}); // tunnels are replaced as a whole, never changed

/* ---------- playing ---------- */
const NEXT = {}; // the neighbours of every cell, kept per size of the lot
const next = (w, n) => NEXT[w * 1000 + n] ||= Array.from({length: n}, (_, i) => { const x = i % w, out = []; if (i + w < n) out.push(i + w); if (x) out.push(i - 1); if (x < w - 1) out.push(i + 1); if (i >= w) out.push(i - w); return out });
export const around = (s, i) => next(s.w, s.grid.length)[i];
// for every free cell the number of steps to the exit, 0 if there is no way
export function roads(s) {
  const N = s.grid.length, near = next(s.w, N), dist = new Int16Array(N), todo = [];
  for (let i = N - s.w; i < N; i++) if (s.grid[i] === FREE) { dist[i] = 1; todo.push(i) }
  for (let k = 0; k < todo.length; k++) for (const j of near[todo[k]]) if (s.grid[j] === FREE && !dist[j]) { dist[j] = dist[todo[k]] + 1; todo.push(j) }
  return dist;
}
export const canGo = (s, i, dist = roads(s)) => isCar(s.grid[i]) && (i >= s.grid.length - s.w || around(s, i).some(j => dist[j]));
export function open(s) { const dist = roads(s), out = []; for (let i = 0; i < s.grid.length; i++) if (canGo(s, i, dist)) out.push(i); return out }
// the cells a car drives over, from its own to the bottom row
export function route(s, i) {
  const dist = roads(s), way = [i]; if (i >= s.grid.length - s.w) return way;
  for (let at = i, d = Infinity; ;) { let best = -1; for (const j of around(s, at)) if (dist[j] && dist[j] < d) { d = dist[j]; best = j } if (best < 0) return way; way.push(best); at = best }
}
// takes a car out of the lot: boxes next to it open, a tunnel sends the next car
export function leave(s, i) {
  const car = {c: s.grid[i] - CAR, id: s.id[i]}; s.grid[i] = FREE; s.id[i] = -1;
  for (const j of around(s, i)) if (isBox(s.grid[j])) s.grid[j] += CAR - BOX;
  s.tunnels.forEach((t, k) => { if (s.grid[t.front] === FREE && s.next[k] < t.q.length) { s.grid[t.front] = CAR + t.q[s.next[k]]; s.id[t.front] = 1000 * (k + 1) + s.next[k]++ } });
  return car;
}
// a car takes a space next to its own colour. Returns the three that leave, or null
export function park(s, car) {
  let at = s.hold.length; while (at && s.hold[at - 1].c !== car.c) at--; if (!at) at = s.hold.length;
  s.hold.splice(at, 0, car); const same = s.hold.filter(x => x.c === car.c); if (same.length < 3) return null;
  s.hold = s.hold.filter(x => x.c !== car.c); return same;
}
export const left = s => s.grid.reduce((n, v) => n + (isCar(v) || isBox(v)), 0) + s.tunnels.reduce((n, t, k) => n + t.q.length - s.next[k], 0);
export const lost = s => s.hold.length >= s.spaces;
export const won = s => !s.hold.length && !left(s);

/* ---------- a player who only knows what can be seen ---------- */
// first what completes three, then what goes with a car that is already parked, then a colour of which many are free
export function choose(s, r) {
  const cars = open(s), n = {}, held = {}; for (const i of cars) n[s.grid[i] - CAR] = (n[s.grid[i] - CAR] || 0) + 1; for (const x of s.hold) held[x.c] = (held[x.c] || 0) + 1;
  let best = -1, top = -1e9;
  for (const i of cars) { const c = s.grid[i] - CAR, have = held[c] || 0, all = have + n[c], v = (all >= 3 ? 10 + have * 4 : have * 3 + n[c]) + r() * 4; if (v > top) { top = v; best = i } }
  return best;
}
export function playout(start, r, way) {
  const s = copy(start); for (;;) { if (won(s)) return true; const i = choose(s, r); if (i < 0) return false; way?.push(i); park(s, leave(s, i)); if (lost(s)) return false }
}
export const chance = (s, r, n) => { let k = 0; for (let i = 0; i < n; i++) k += playout(s, r); return k / n };
// the cells to tap to win, or null
export function solve(s, tries = 3000) { const r = rng(7); for (let i = 0; i < tries; i++) { const way = []; if (playout(s, r, way)) return way } return null }

/* ---------- power-ups ---------- */
// mixing and fetching try out a lot, which takes too long for one frame. So they stop at every yield, and the game goes on with them a
// frame later. They change the level only at the end. shuffle and magnet do all at once
const atOnce = work => { for (;;) { const x = work.next(); if (x.done) return x.value } };
function* chances(s, r, n) { let k = 0; for (let i = 0; i < n; i++) { k += playout(s, r); if (i % 4 === 3) yield } return k / n }
// mixes the colours of all cars that haven't left, also in boxes and tunnels, and keeps the mix that is best to play on with. What the
// parked cars wait for is dealt to the cars that can leave first. false: no mix helps, as when all parked cars are different and one space is left
export const shuffle = (s, r) => atOnce(mixing(s, r));
export function* mixing(s, r) {
  const at = s.grid.flatMap((v, i) => isCar(v) || isBox(v) ? [i] : []), base = i => isBox(s.grid[i]) ? BOX : CAR, free = new Set(open(s)), queued = s.tunnels.flatMap((t, k) => t.q.slice(s.next[k]));
  const all = [...at.map(i => s.grid[i] - base(i)), ...queued], held = {}; for (const x of s.hold) held[x.c] = (held[x.c] || 0) + 1; const pairs = Object.keys(held).filter(c => held[c] === 2).map(Number);
  if (new Set(all).size < 2) return false;
  let best = null, top = 0; for (let k = 0; k < 24; k++) {
    const t = copy(s), cs = mix([...all], r), places = [...mix(at.filter(i => free.has(i)), r), ...at.filter(i => !free.has(i))];
    mix([...pairs], r).slice(0, k % 4).forEach((c, q) => { const j = cs.indexOf(c, q); if (j >= 0) [cs[q], cs[j]] = [cs[j], cs[q]] });
    places.forEach((i, q) => t.grid[i] = base(i) + cs[q]); let q = at.length; t.tunnels = s.tunnels.map((x, k) => ({...x, q: x.q.map((c, i) => i < s.next[k] ? c : cs[q++])}));
    const v = (yield* chances(t, r, 12)) + (open(t).some(i => pairs.includes(t.grid[i] - CAR)) ? .01 : 0); if (v > top) { top = v; best = t } if (v >= 1) break;
  }
  if (!best) return false; s.grid = best.grid; s.tunnels = best.tunnels; return true;
}
// a train fetches three cars of one colour, wherever they are. Returns them, the parked ones first
export const magnet = s => atOnce(fetching(s));
export function* fetching(s) {
  const n = {}; for (const x of s.hold) n[x.c] = (n[x.c] || 0) + 1; const most = Math.max(...Object.values(n)), can = Object.keys(n).filter(c => n[c] === most).map(Number); let c = can[0] ?? -1;
  // of several colours with as many cars in the spaces, the one after which it is easiest to go on
  if (can.length > 1) { const r = rng(s.hold.length + left(s)); let top = -1; for (const k of can) { const t = copy(s); fetch3(t, k); const v = yield* chances(t, r, 40); if (v > top) { top = v; c = k } } }
  if (c < 0) { const i = open(s)[0]; if (i === undefined) return null; c = s.grid[i] - CAR }
  return fetch3(s, c);
}
function fetch3(s, c) {
  const out = s.hold.filter(x => x.c === c); s.hold = s.hold.filter(x => x.c !== c);
  while (out.length < 3) {
    let i = open(s).find(i => s.grid[i] === CAR + c) ?? -1; if (i < 0) i = s.grid.indexOf(CAR + c);
    if (i < 0) { i = s.grid.indexOf(BOX + c); if (i >= 0) s.grid[i] = CAR + c }
    if (i >= 0) { out.push(leave(s, i)); continue }
    // still in a tunnel: swap it to the front of the queue, as the tunnel's list is shared the tunnel is copied first
    const k = s.tunnels.findIndex((t, k) => t.q.indexOf(c, s.next[k]) >= 0), t = s.tunnels[k], q = [...t.q], j = q.indexOf(c, s.next[k]);
    q.splice(j, 1); s.tunnels = s.tunnels.map((x, m) => m === k ? {...x, q} : x); out.push({c, id: 1000 * (k + 1) + 500 + q.length, from: t.at});
  }
  return out;
}
