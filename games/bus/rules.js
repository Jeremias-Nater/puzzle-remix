// The rules of All Aboard, without a screen.
// A crowd stands on a square whose upper edge is open. Tap a passenger who has a free way out: with the colour of the bus at the
// stop they get in, otherwise they take a waiting place. A full bus leaves, the next one comes, and whoever waits for it gets in.
// Lost: all waiting places are taken and nobody who can get out fits the bus.
// Kept as simple as the well-known games of this kind (owner's wish): one bus at a time, three seats each; besides that only flower
// beds, hidden colours and subway exits.
export const COUNT = 2000, CHALLENGE = 1000, SLOTS = 5, SEATS = 3;
export const DIRS = {u: [0, -1], r: [1, 0], d: [0, 1], l: [-1, 0]};
const WALL = -1, STEPS = Object.values(DIRS);

// A level is one line: rows ; buses ; tunnels
//   rows:    split by /, one letter per cell: . free, # flower bed, a-h passenger, A-H passenger whose colour shows only once they can get out
//   buses:   their colours, in the order they come: abc
//   tunnels: x,y,direction,colours: whenever the cell in front is free the next passenger comes out
export function parse(line) {
  const [rows, buses, tunnels] = line.split(';'), g = rows.split('/'), c = g[0].length, r = g.length, list = s => s ? s.split(' ') : [];
  const s = {c, r, cell: new Int8Array(c * r), color: [], hidden: [], at: [], tunnels: [], out: 0, slots: Array(SLOTS).fill(-1),
    buses: [...buses].map(color => ({color, seats: SEATS, on: 0}))};
  const person = (ch, at) => { s.color.push(ch.toLowerCase()); s.hidden.push(ch < 'a'); s.at.push(at); return s.color.length }; // the cell holds the number + 1
  g.forEach((row, y) => [...row].forEach((ch, x) => { s.cell[y * c + x] = ch === '.' ? 0 : ch === '#' ? WALL : person(ch, y * c + x) }));
  for (const t of list(tunnels)) { const [x, y, dir, who] = t.split(','), [dx, dy] = DIRS[dir]; s.cell[y * c + +x] = WALL; s.tunnels.push({x: +x, y: +y, dir, to: (+y + dy) * c + +x + dx, who: [...who].map(ch => person(ch, -1) - 1)}) }
  emerge(s); look(s); return s;
}
export const clone = s => ({...s, cell: s.cell.slice(), hidden: s.hidden.slice(), at: s.at.slice(), slots: s.slots.slice(), buses: s.buses.map(b => ({...b})), tunnels: s.tunnels.map(t => ({...t, who: t.who.slice()}))});

// passengers come out of the tunnels: [[passenger, tunnel]]
function emerge(s) { const l = []; for (const t of s.tunnels) if (t.who.length && !s.cell[t.to]) { const i = t.who.shift(); s.cell[t.to] = i + 1; s.at[i] = t.to; l.push([i, t]) } return l }

// free cells with a way out: the cell to go to next (-1: out over the upper edge), -2 for all others
export function ways(s) {
  const {c, r, cell} = s, from = new Int8Array(c * r).fill(-2), queue = []; for (let x = 0; x < c; x++) if (!cell[x]) { from[x] = -1; queue.push(x) }
  for (let q = 0; q < queue.length; q++) { const at = queue[q], x = at % c, y = at / c | 0; for (const [dx, dy] of STEPS) { const u = x + dx, v = y + dy, n = v * c + u; if (u >= 0 && v >= 0 && u < c && v < r && !cell[n] && from[n] === -2) { from[n] = at; queue.push(n) } } }
  return from;
}
// the cells a passenger walks over, their own first, or null if they are shut in
export function path(s, i, from = ways(s)) {
  const at = s.at[i], {c, r} = s; if (at < 0) return null; if (at < c) return [at];
  let best = null; for (const [dx, dy] of STEPS) { const x = at % c + dx, y = (at / c | 0) + dy, n = y * c + x; if (x < 0 || y < 0 || x >= c || y >= r || from[n] === -2) continue; const l = [at]; for (let k = n; k >= 0; k = from[k]) l.push(k); if (!best || l.length < best.length) best = l }
  return best;
}
// everybody who can get out now
export function free(s) {
  const from = ways(s), l = [], {c, r} = s;
  for (let at = 0; at < c * r; at++) { const i = s.cell[at] - 1; if (i < 0) continue; const x = at % c; if (at < c || from[at - c] !== -2 || x && from[at - 1] !== -2 || x < c - 1 && from[at + 1] !== -2 || at + c < c * r && from[at + c] !== -2) l.push(i) }
  return l;
}
function look(s) { for (const i of free(s)) s.hidden[i] = false } // hidden colours show

export const atStop = s => s.buses.findIndex(b => b.on < b.seats); // -1 when all have left
export const busFor = (s, color) => { const b = atStop(s); return b >= 0 && s.buses[b].color === color ? b : -1 };
export const waiting = s => s.slots.reduce((n, i) => n + (i >= 0), 0);

// Passenger i leaves the square. Returns what happens, in order, or null if there is no room for them:
//   {who, bus} gets in; {who, slot} waits; {leave: bus}; {who, tunnel} comes out
export function go(s, i) {
  const color = s.color[i], log = []; let b = busFor(s, color); const slot = b < 0 ? s.slots.indexOf(-1) : -1; if (b < 0 && slot < 0) return null;
  s.cell[s.at[i]] = 0; s.at[i] = -1; s.out++; s.hidden[i] = false;
  if (b < 0) { s.slots[slot] = i; log.push({who: i, slot}) } else { s.buses[b].on++; log.push({who: i, bus: b}) }
  while (b >= 0 && s.buses[b].on === s.buses[b].seats) {
    log.push({leave: b}); b = -1;
    for (let k = 0; k < s.slots.length; k++) { const w = s.slots[k]; if (w < 0) continue; const to = busFor(s, s.color[w]); if (to < 0) continue; s.slots[k] = -1; s.buses[to].on++; log.push({who: w, bus: to}); if (s.buses[to].on === s.buses[to].seats) { b = to; break } }
  }
  for (const [who, tunnel] of emerge(s)) log.push({who, tunnel}); look(s); return log;
}
export const won = s => s.buses.every(b => b.on === b.seats);
export const lost = s => !won(s) && !s.slots.includes(-1) && !free(s).some(i => busFor(s, s.color[i]) >= 0);
