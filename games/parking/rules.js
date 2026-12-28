// The rules without any drawing. make.mjs, test.mjs and the game all use this.
// The parking lot is a grid that is open at the bottom. A car can leave when free cells lead from it to the bottom edge. It takes one
// of the spaces; three of one colour are picked up by a train. When every space is taken, the level is lost.
export const COUNT = 5000, CHUNK = 500, SPACES = 7;
// what is in a cell: FREE, TREE, CAR + colour, BOX + colour, TUNNEL + number, GATE + number
export const FREE = 0, TREE = 1, CAR = 10, BOX = 30, TUNNEL = 50, GATE = 80;
export const isCar = v => v >= CAR && v < BOX, isBox = v => v >= BOX && v < TUNNEL, isTunnel = v => v >= TUNNEL && v < GATE, isGate = v => v >= GATE;
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
export const mix = (list, r) => { for (let i = list.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [list[i], list[j]] = [list[j], list[i]] } return list };

/* ---------- levels as text ---------- */
// "7 <cells> <tunnels> <gates> [h]": width; one letter per cell; the cars in each tunnel; how many cars must leave before each gate opens; h for hard
// cells: . free, # tree, a-i car, A-I box with a car inside, ^ > v < tunnel and where it leads, = gate. An empty list is -
export const DIRS = '^>v<', STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const colour = ch => ch.charCodeAt(0) - 97;
export function read(text) {
  const [w, cells, ts, gs, h] = text.split(' '), W = +w, queues = ts === '-' ? [] : ts.split(','), gates = gs === '-' ? [] : gs.split(',').map(Number), tunnels = []; let g = 0;
  const grid = [...cells].map((ch, at) => {
    if (ch === '.') return FREE; if (ch === '#') return TREE; if (ch === '=') return GATE + g++;
    const d = DIRS.indexOf(ch); if (d >= 0) { tunnels.push({at, d, front: at + STEP[d][0] + STEP[d][1] * W, q: [...queues[tunnels.length]].map(colour)}); return TUNNEL + tunnels.length - 1 }
    return ch < 'a' ? BOX + colour(ch.toLowerCase()) : CAR + colour(ch);
  });
  // id: every car keeps its number, so that the drawing can follow it. next: how many cars each tunnel has sent out. hold: the spaces
  return {w: W, h: grid.length / W, grid, id: grid.map((v, i) => isCar(v) || isBox(v) ? i : -1), tunnels, next: tunnels.map(() => 0), gates, gone: 0, hold: [], spaces: SPACES, hard: h === 'h'};
}
export function write(s) {
  const cells = s.grid.map(v => v === FREE ? '.' : v === TREE ? '#' : isGate(v) ? '=' : isTunnel(v) ? DIRS[s.tunnels[v - TUNNEL].d] : isBox(v) ? String.fromCharCode(65 + v - BOX) : String.fromCharCode(97 + v - CAR)).join('');
  return [s.w, cells, s.tunnels.map(t => t.q.map(c => String.fromCharCode(97 + c)).join('')).join(',') || '-', s.gates.join(',') || '-', ...(s.hard ? ['h'] : [])].join(' ');
}
export const copy = s => ({...s, grid: [...s.grid], id: [...s.id], next: [...s.next], hold: s.hold.map(x => ({...x}))}); // tunnels and gates never change

/* ---------- playing ---------- */
export function around(s, i) { const x = i % s.w, out = []; if (i + s.w < s.grid.length) out.push(i + s.w); if (x) out.push(i - 1); if (x < s.w - 1) out.push(i + 1); if (i >= s.w) out.push(i - s.w); return out }
// for every free cell the number of steps to the exit, 0 if there is no way
export function roads(s) {
  const dist = new Array(s.grid.length).fill(0), todo = [];
  for (let i = s.grid.length - s.w; i < s.grid.length; i++) if (s.grid[i] === FREE) { dist[i] = 1; todo.push(i) }
  for (let k = 0; k < todo.length; k++) for (const j of around(s, todo[k])) if (s.grid[j] === FREE && !dist[j]) { dist[j] = dist[todo[k]] + 1; todo.push(j) }
  return dist;
}
export const canGo = (s, i, dist = roads(s)) => isCar(s.grid[i]) && (i >= s.grid.length - s.w || around(s, i).some(j => dist[j]));
export function open(s) { const dist = roads(s), out = []; for (let i = 0; i < s.grid.length; i++) if (canGo(s, i, dist)) out.push(i); return out }
// the cells a car drives over, from its own to the bottom row
export function route(s, i) {
  const dist = roads(s), way = [i]; if (i >= s.grid.length - s.w) return way;
  for (let at = i, d = Infinity; ;) { let best = -1; for (const j of around(s, at)) if (dist[j] && dist[j] < d) { d = dist[j]; best = j } if (best < 0) return way; way.push(best); at = best }
}
// takes a car out of the lot: boxes next to it open, a tunnel sends the next car, gates count down
export function leave(s, i) {
  const car = {c: s.grid[i] - CAR, id: s.id[i]}; s.grid[i] = FREE; s.id[i] = -1; s.gone++;
  for (const j of around(s, i)) if (isBox(s.grid[j])) s.grid[j] += CAR - BOX;
  for (let g = 0; g < s.gates.length; g++) if (s.gone >= s.gates[g]) { const j = s.grid.indexOf(GATE + g); if (j >= 0) s.grid[j] = FREE }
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
// mixes the colours of the cars that can be seen, and keeps the mix that is best to play on with
export function shuffle(s, r) {
  const at = s.grid.flatMap((v, i) => isCar(v) ? [i] : []); if (new Set(at.map(i => s.grid[i])).size < 2) return false;
  let best = null, top = -1; for (let k = 0; k < 16; k++) { const t = copy(s), cs = mix(at.map(i => s.grid[i]), r); at.forEach((i, q) => t.grid[i] = cs[q]); const v = chance(t, r, 8); if (v > top) { top = v; best = t } if (v === 1) break }
  s.grid = best.grid; return true;
}
// a train fetches three cars of one colour, wherever they are. Returns them, the parked ones first
export function magnet(s) {
  const n = {}; for (const x of s.hold) n[x.c] = (n[x.c] || 0) + 1; let c = -1;
  for (const k in n) if (c < 0 || n[k] > n[c]) c = +k;
  if (c < 0) { const i = open(s)[0]; if (i === undefined) return null; c = s.grid[i] - CAR }
  const out = s.hold.filter(x => x.c === c); s.hold = s.hold.filter(x => x.c !== c);
  while (out.length < 3) {
    let i = open(s).find(i => s.grid[i] === CAR + c) ?? -1; if (i < 0) i = s.grid.indexOf(CAR + c);
    if (i < 0) { i = s.grid.indexOf(BOX + c); if (i >= 0) s.grid[i] = CAR + c }
    if (i >= 0) { out.push(leave(s, i)); continue }
    // still in a tunnel: swap it to the front of the queue, as the tunnel's list is shared the tunnel is copied first
    const k = s.tunnels.findIndex((t, k) => t.q.indexOf(c, s.next[k]) >= 0), t = s.tunnels[k], q = [...t.q], j = q.indexOf(c, s.next[k]);
    q.splice(j, 1); s.tunnels = s.tunnels.map((x, m) => m === k ? {...x, q} : x); s.gone++; out.push({c, id: 1000 * (k + 1) + 500 + q.length, from: t.at});
  }
  // cars that left from the middle may have been the last ones a gate was waiting for
  for (let g = 0; g < s.gates.length; g++) if (s.gone >= s.gates[g]) { const j = s.grid.indexOf(GATE + g); if (j >= 0) s.grid[j] = FREE }
  return out;
}
