// The rules of Marble Run, without a screen.
// Boxes of marbles stand on a board whose lower edge is open. Tap a box with a free way down: its marbles roll into the funnel and
// from there onto the belt, as long as a place is free. Four queues of trays wait at the belt; the front tray of each takes three
// marbles of its colour, leaves, and the next one moves up. Lost: every place on the belt is taken and nothing on it fits.
// Boxes hold 9 marbles (or 18) and trays 3, so everything is counted in threes. The rules decide at once and always in the same way;
// how the marbles bounce is only for show.
export const COUNT = 2000, TOUGH = 1000, APART = 1e4, CAP = 10, QUEUES = 4, SHOW = 4; // threes on the belt; queues of trays; how many trays of a queue can be seen
export const DIRS = {u: [0, -1], r: [1, 0], d: [0, 1], l: [-1, 0]};
const WALL = -1, STEPS = Object.values(DIRS);

// A level is one line: rows ; queues ; chutes
//   rows:   split by /, the last one is at the funnel. Per cell: . free, # block, a-j box, A-J box whose colour shows only once its way is free;
//           after a letter 2: twice as many marbles, *5: frozen until five boxes have been emptied
//   queues: colours of the trays, front first: abc/abd/...
//   chutes: x,y,direction,colours: whenever the cell in front is free the next box comes out
export function parse(line) {
  const [rows, queues, chutes] = line.split(';'), g = rows.split('/').map(q => q.match(/[.#]|[a-jA-J]2?(\*\d+)?/g)), c = g[0].length, r = g.length;
  const s = {c, r, cell: new Int8Array(c * r), color: [], size: [], hidden: [], ice: [], at: [], chutes: [], out: 0,
    queue: queues.split('/').map(q => [...q].map(x => x.charCodeAt(0) - 97)), pos: Array(QUEUES).fill(0), belt: new Int8Array(10), n: 0, over: 0};
  const box = (t, at) => { s.color.push(t.toLowerCase().charCodeAt(0) - 97); s.size.push(t[1] === '2' ? 6 : 3); s.hidden.push(t[0] < 'a'); s.ice.push(+(t.split('*')[1] || 0)); s.at.push(at); return s.color.length }; // the cell holds the number + 1
  g.forEach((row, y) => row.forEach((t, x) => { s.cell[y * c + x] = t === '.' ? 0 : t === '#' ? WALL : box(t, y * c + x) }));
  for (const t of chutes ? chutes.split(' ') : []) { const [x, y, dir, l] = t.split(','), [dx, dy] = DIRS[dir]; s.cell[y * c + +x] = WALL; s.chutes.push({x: +x, y: +y, dir, to: (+y + dy) * c + +x + dx, list: [...l].map(q => box(q, -1) - 1)}) }
  emerge(s); look(s); return s;
}
export const clone = s => ({...s, cell: s.cell.slice(), hidden: s.hidden.slice(), ice: s.ice.slice(), at: s.at.slice(), pos: s.pos.slice(), belt: s.belt.slice(), chutes: s.chutes.length ? s.chutes.map(t => ({...t, list: t.list.slice()})) : s.chutes});

function emerge(s) { const l = []; for (const t of s.chutes) if (t.list.length && !s.cell[t.to]) { const i = t.list.shift(); s.cell[t.to] = i + 1; s.at[i] = t.to; l.push([i, t]) } return l }
// every box with a free way down (frozen ones too, if all is set)
export function free(s, all) {
  const {c, r, cell} = s, seen = new Uint8Array(c * r), queue = [], l = [];
  const visit = at => { if (seen[at]) return; seen[at] = 1; const w = cell[at]; if (!w) queue.push(at); else if (w > 0 && (all || !s.ice[w - 1])) l.push(w - 1) };
  for (let x = 0; x < c; x++) visit((r - 1) * c + x);
  for (let q = 0; q < queue.length; q++) { const at = queue[q], x = at % c, y = at / c | 0; for (const [dx, dy] of STEPS) { const u = x + dx, v = y + dy; if (u >= 0 && v >= 0 && u < c && v < r) visit(v * c + u) } }
  return l;
}
function look(s) { if (s.hidden.includes(true)) for (const i of free(s, true)) s.hidden[i] = false } // hidden colours show

export const front = (s, q) => s.queue[q][s.pos[q]]; // undefined: the queue is done
// k threes of colour c go through the funnel. log: 'in' for three marbles onto the belt, a number for a full tray of that queue
function flow(s, c, k, log) {
  for (;;) {
    let q = 0; while (q < QUEUES && !(s.belt[front(s, q)] > 0)) q++;
    if (q < QUEUES) { s.belt[front(s, q)]--; s.n--; s.pos[q]++; log?.push(q) }
    else if (k && s.n < CAP) { s.belt[c]++; s.n++; k--; log?.push('in') }
    else break;
  }
  s.over = k; s.last = c;
}
// Empties box i. Returns what happens: {flow, out: [[box, chute]]}, or null if it has no free way (any: it doesn't need one)
export function go(s, i, any) {
  if (s.at[i] < 0 || lost(s) || !any && !free(s).includes(i)) return null;
  s.cell[s.at[i]] = 0; s.at[i] = -1; s.hidden[i] = false; s.out++; for (let k = 0; k < s.ice.length; k++) if (s.ice[k]) s.ice[k] = k === i ? 0 : s.ice[k] - 1;
  const log = []; flow(s, s.color[i], s.size[i], log); const out = emerge(s); look(s); return {flow: log, out};
}
// Takes marbles off the belt until only `keep` threes are left, and for each three the next tray of their colour.
// Returns {gone: [colour], trays: [[queue, how many stood before it]], flow}
export function sweep(s, keep) {
  const gone = [], trays = []; s.queue = s.queue.map(q => q.slice());
  const drop = c => { let b = -1, d = 1e9; s.queue.forEach((q, i) => { const k = q.indexOf(c, s.pos[i]); if (k >= 0 && k - s.pos[i] < d) { d = k - s.pos[i]; b = i } }); trays.push([b, d]); s.queue[b].splice(s.pos[b] + d, 1); gone.push(c) };
  for (; s.over; s.over--) drop(s.last);
  while (s.n > keep) { let c = 0; for (let k = 1; k < 10; k++) if (s.belt[k] > s.belt[c]) c = k; s.belt[c]--; s.n--; drop(c) }
  const log = []; flow(s, 0, 0, log); return {gone, trays, flow: log};
}
// In every queue the first tray that can be seen and is needed moves to the front: needed for marbles on the belt, or else for a box that
// can be opened. Returns {deal: per queue the old places of its trays, flow}, or null if nothing would move
export function pull(s) {
  const have = s.belt.slice(), open = new Int8Array(10); for (const i of free(s)) open[s.color[i]] += s.size[i]; let moved = false;
  const deal = s.queue.map((q, i) => q.slice(s.pos[i]).map((_, k) => k)), seen = i => s.queue[i].slice(s.pos[i], s.pos[i] + SHOW), fixed = s.queue.map(() => false);
  for (const want of [have, open]) s.queue.forEach((q, i) => { if (fixed[i]) return; const k = seen(i).findIndex(c => want[c] > 0); if (k < 0) return; want[seen(i)[k]]--; fixed[i] = true; if (k) { moved = true; deal[i].splice(k, 1); deal[i].unshift(k) } });
  if (!moved) return null; s.queue = s.queue.map((q, i) => deal[i].map(k => q[s.pos[i] + k])); s.pos = Array(QUEUES).fill(0); const log = []; flow(s, 0, 0, log); return {deal: deal.map((l, i) => l.map(k => [i, k])), flow: log};
}
// The shut-in boxes that would help now: at least three of their marbles find a tray at once
export const useful = s => { const f = free(s); return s.color.map((_, i) => i).filter(i => s.at[i] >= 0 && !s.hidden[i] && !f.includes(i) && go(clone(s), i, true)?.flow.some(e => e !== 'in')) };
export const won = s => s.queue.every((q, i) => s.pos[i] >= q.length);
export const lost = s => s.n >= CAP;
