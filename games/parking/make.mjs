// node games/parking/make.mjs   writes levels/*.json. Levels that are out must not change, so this is only for making a new set.
// A lot is drawn first, then the cars are sent out in some order, and the colours are dealt along that order so that never more
// than 5 spaces are needed. So every level can be won with three stars. Of several such lots the one is kept that a careful
// player, who doesn't know what is in the boxes and tunnels, wins about as often as wanted.
import {writeFileSync, mkdirSync} from 'node:fs'; import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads'; import {cpus} from 'node:os';
import * as R from './rules.js'; const {FREE, TREE, CAR, BOX, TUNNEL, GATE} = R;
const PEAK = 5;

const wave = [0, .04, -.04, .06, -.06, .04, -.08, .08, .02, -.3];
export function plan(n) {
  const grow = Math.min(1, Math.sqrt(n / 400)), hard = n > 5 && n % 10 === 9, breath = n % 10 === 7 ? -1 : 0;
  return {
    hard, w: n < 1 ? 3 : n < 3 ? 4 : n < 8 ? 5 : n < 25 ? 6 : 7, h: n < 1 ? 3 : n < 3 ? 3 : Math.max(4, Math.round(4 + grow * 5) + breath),
    colours: n < 1 ? 3 : n < 4 ? 4 : Math.min(9, Math.round(4 + grow * 4.5) + (hard ? 1 : 0)), want: Math.min(1, n < 6 ? 1 : .96 - .36 * Math.min(1, n / 500) + wave[n % 10]),
    trees: n >= 3, boxes: n === 5 || n > 5 && n % 3 !== 1, tunnels: n === 10 || n > 11 && n % 4 !== 1, gates: n === 18 || n > 19 && n % 5 === 3,
  };
}
function lot(p, n, r) {
  const {w, h} = p, grid = new Array(w * h).fill(CAR), style = n < 3 ? 0 : r() * 6 | 0, even = r() < .85, tunnels = [], gates = [];
  const pair = i => [...new Set([i, even ? i - i % w + w - 1 - i % w : i])], put = (i, v) => { for (const j of pair(i)) grid[j] = v }, any = () => r() * w * h | 0;
  if (p.trees) {
    if (style === 1) for (let y = 1; y < h - 1; y += 2) for (let x = 1 + (r() * 2 | 0); x < w / 2; x++) put(y * w + x, TREE); // hedges across
    if (style === 2) for (let y = r() * 3 | 0; y < h; y++) put(y * w + 1, FREE); // lanes on both sides
    if (style === 3) for (let y = 1; y < h - 1; y++) if (y % 3) put(y * w + (w >> 1), TREE); // hedge down the middle
    if (style === 4) for (let y = 1; y < h; y += 2) for (let x = 1; x < w; x += 2) if (r() < .7) put(y * w + x, TREE); // posts
    if (style === 5) for (let y = h >> 1; y < h; y++) put(y * w + (w >> 1), FREE); // a square to drive into
    for (let k = 1 + r() * 3 | 0; k--;) put(any(), r() < .6 ? TREE : FREE);
  }
  if (p.tunnels) for (let k = 1 + (n > 60 ? r() * 2 | 0 : 0); k--;) for (let t = 0; t < 20; t++) {
    const i = any(), d = [1, 2, 3, 2][r() * 4 | 0], x = i % w + R.STEP[d][0], y = (i / w | 0) + R.STEP[d][1]; if (x < 0 || x >= w || y >= h) continue;
    const add = (i, d) => { const f = i + R.STEP[d][0] + R.STEP[d][1] * w; if (grid[i] < BOX && grid[f] !== TREE && grid[f] < BOX && !tunnels.some(t => t.front === i || t.front === f)) { tunnels.push({at: i, d, front: f, q: []}); grid[i] = TUNNEL; grid[f] = CAR; return true } };
    if (add(i, d)) { if (even && i % w !== w - 1 - i % w && r() < .6) add(i - i % w + w - 1 - i % w, d === 1 ? 3 : d === 3 ? 1 : d); break }
  }
  if (p.gates) for (let k = 1 + (r() * 2 | 0); k--;) { const x = r() * w | 0, i = (h - 1 - (r() * 2 | 0)) * w + x; for (const j of pair(i)) if (grid[j] === CAR && !tunnels.some(t => t.front === j)) grid[j] = GATE }
  if (p.boxes) { const share = n < 20 ? .15 : .12 + r() * .3; grid.forEach((v, i) => { if (v === CAR && r() < share && !tunnels.some(t => t.front === i)) for (const j of pair(i)) if (grid[j] === CAR && !tunnels.some(t => t.front === j)) grid[j] = BOX }) }
  // gates and tunnels are numbered in reading order
  tunnels.sort((a, b) => a.at - b.at).forEach((t, k) => { grid[t.at] = TUNNEL + k; t.q = new Array(2 + (r() * (n < 50 ? 3 : 5) | 0)).fill(0) });
  const cars = () => grid.filter(v => v === CAR || v === BOX).length + tunnels.reduce((s, t) => s + t.q.length, 0);
  while (cars() % 3) { if (tunnels.length) tunnels[0].q.push(0); else { const at = grid.flatMap((v, i) => v === CAR ? [i] : []); if (!at.length) return null; grid[at[r() * at.length | 0]] = FREE } }
  let g = 0; grid.forEach((v, i) => { if (v === GATE) { grid[i] = GATE + g++; gates.push(gates.length && r() < .6 ? gates[gates.length - 1] : 3 + (r() * cars() * .5 | 0)) } });
  return {w, h, grid, id: grid.map((v, i) => R.isCar(v) || R.isBox(v) ? i : -1), tunnels, next: tunnels.map(() => 0), gates, gone: 0, hold: [], spaces: R.SPACES, hard: p.hard};
}
function deal(s, p, r) {
  const t = R.copy(s), order = []; for (let at; (at = R.open(t)).length;) order.push(R.leave(t, at[r() * at.length | 0]).id); if (R.left(t)) return false; // something can never leave
  const held = new Map(), colourOf = new Map(), names = R.mix([...Array(9).keys()], r).slice(0, p.colours); let used = 0, bag = [];
  order.forEach((id, k) => {
    const rest = order.length - k, need = 3 * held.size - used, pairs = [...held].filter(([, v]) => v === 2).length, safe = (h, two) => h + (two ? 1 : 2) <= PEAK;
    const can = []; if (rest - need >= 3 && held.size < names.length && safe(used + 1, pairs)) can.push(-1, -1); // start a new colour
    for (const [c, v] of held) if (v === 2 || safe(used + 1, true)) can.push(c);
    let c = can[r() * can.length | 0]; if (c === -1) { do { if (!bag.length) bag = R.mix([...names], r); c = bag.pop() } while (held.has(c)) }
    colourOf.set(id, c); const v = (held.get(c) || 0) + 1; used++; if (v === 3) { held.delete(c); used -= 3 } else held.set(c, v);
  });
  s.grid.forEach((v, i) => { if (v === CAR || v === BOX) s.grid[i] = v + colourOf.get(i) }); s.tunnels.forEach((t, k) => t.q = t.q.map((_, q) => colourOf.get(1000 * (k + 1) + q)));
  // the promise is checked: this order wins with at most PEAK spaces
  const c = R.copy(s); for (const id of order) { if (!R.canGo(c, c.id.indexOf(id))) throw Error('order'); if (c.hold.length + 1 > PEAK) throw Error('peak'); R.park(c, R.leave(c, c.id.indexOf(id))) } if (!R.won(c)) throw Error('not won');
  return true;
}
export function build(n) {
  const p = plan(n), r = R.rng(n * 7919 + 4242); let best = null, off = 9, got = 0;
  for (let k = 0, good = 0; good < 14 && k < 3000; k++) {
    const s = lot(p, n, r); if (!s || (p.boxes && !s.grid.some(R.isBox)) || (p.tunnels && !s.tunnels.length) || (p.gates && !s.gates.length)) continue;
    const cars = R.left(s); if (cars < p.w * p.h * .55 || cars > 63 || R.open(s).length < 2 || !deal(s, p, r)) continue; good++;
    const c = R.chance(s, r, 50); if (c < .04 || !R.solve(s)) continue; const d = Math.abs(c - p.want); if (d < off) { off = d; best = s; got = c } if (d < .03) break;
  }
  if (!best) throw Error('no level ' + n); return {text: R.write(best), got, cars: R.left(best)};
}
if (isMainThread) {
  const dir = new URL('levels/', import.meta.url).pathname, jobs = R.COUNT / R.CHUNK, stats = []; mkdirSync(dir, {recursive: true}); let next = 0;
  await Promise.all(cpus().map(async () => { while (next < jobs) { const k = next++; await new Promise((ok, no) => new Worker(new URL(import.meta.url), {workerData: k}).on('message', l => { writeFileSync(dir + k + '.json', JSON.stringify(l.map(x => x.text)).replaceAll('","', '",\n"') + '\n'); stats[k] = l; ok() }).on('error', no)) } }));
  const all = stats.flat(), avg = (a, b, f) => { const l = all.slice(a, b); return (l.reduce((s, x, i) => s + f(x), 0) / l.length).toFixed(2) };
  for (const [a, b] of [[0, 10], [10, 50], [50, 200], [200, 500], [500, 1000], [1000, 5000]]) console.log(a + 1, 'to', b, 'cars', avg(a, b, x => x.cars), 'a careful player wins', avg(a, b, x => x.got));
  const hard = all.filter((_, i) => i > 200 && i % 10 === 9); console.log('hard ones', (hard.reduce((s, x) => s + x.got, 0) / hard.length).toFixed(2), 'different levels', new Set(all.map(x => x.text)).size);
} else { const out = []; for (let n = workerData * R.CHUNK; n < (workerData + 1) * R.CHUNK; n++) out.push(build(n)); parentPort.postMessage(out) }
