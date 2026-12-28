// node games/parking/make.mjs [--challenge] [--fix]   writes levels/*.json, the normal levels or the challenge levels. A level that is out may be replaced in its number, never moved.
// A lot is drawn first, then the cars are sent out in some order, and the colours are dealt along that order so that never more
// than 5 spaces are needed. So every level can be won with two spaces to spare. A lot is kept when simulated
// players (players.mjs), who don't know what is in the boxes and tunnels, win it about as often as wanted. Takes about half an hour.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'; import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads'; import {cpus} from 'node:os';
import * as R from './rules.js'; import {kind, wins} from './players.mjs'; const {FREE, TREE, CAR, BOX, TUNNEL, WALL} = R;
const PEAK = 5;

// How hard a level should be: the share of first tries that simulated players win, as [lowest, highest]. Until level 100 the normal
// levels get slowly harder, after that they stay the same and only the lots change.
export function plan(n) {
  const k = kind(n), r = R.rng(n * 613 + 5), grow = Math.min(1, n / 99), hard = k === 'hard' || k === 'super', late = n > 99, size = late ? .72 + r() * .28 : Math.sqrt(grow) * (.85 + r() * .15);
  const mid = k === 'super' ? .32 : k === 'hard' ? .5 : k === 'easy' ? .97 : n < 6 ? 1 : late ? .86 + r() * .07 : .97 - .08 * grow, room = k === 'super' ? .035 : k === 'hard' ? .05 : .04;
  const own = n >= R.COUNT ? {boxes: r() < .75, tunnels: r() < .6, walls: r() < .3} : {}; // challenge levels: any mix of what the normal levels have shown by level 20
  return {
    kind: k, hard, want: [mid - room, mid + room], w: n < 1 ? 3 : n < 3 ? 4 : n < 8 ? 5 : n < 25 ? 6 : late && r() < .2 ? 6 : 7, h: n < 3 ? 3 : Math.round(4 + (k === 'super' ? Math.max(.75, size) : size) * 5) - (k === 'easy' ? 1 : 0),
    colours: n < 1 ? [3, 3] : n < 4 ? [4, 4] : k === 'super' ? [7, 9] : hard ? [6, 9] : k === 'easy' ? [4, 6] : [Math.round(4 + grow * 1.5), Math.round(5 + grow * 3)],
    trees: n >= 3, boxes: n === 5 || n > 5 && n % 3 !== 1, tunnels: n === 10 || n > 11 && n % 4 !== 1, walls: n === 18 || n > 19 && n % 5 === 3, ...own,
  };
}
function lot(p, n, r) {
  const {w, h} = p, grid = new Array(w * h).fill(CAR), style = n < 3 ? 0 : r() * (n < 40 ? 6 : 10) | 0, even = r() < .85, tunnels = [];
  const pair = i => [...new Set([i, even ? i - i % w + w - 1 - i % w : i])], put = (i, v) => { for (const j of pair(i)) grid[j] = v }, any = () => r() * w * h | 0;
  if (p.trees) {
    if (style === 1) for (let y = 1; y < h - 1; y += 2) for (let x = 1 + (r() * 2 | 0); x < w / 2; x++) put(y * w + x, TREE); // hedges across
    if (style === 2) for (let y = r() * 3 | 0; y < h; y++) put(y * w + 1, FREE); // lanes on both sides
    if (style === 3) for (let y = 1; y < h - 1; y++) if (y % 3) put(y * w + (w >> 1), TREE); // hedge down the middle
    if (style === 4) for (let y = 1; y < h; y += 2) for (let x = 1; x < w; x += 2) if (r() < .7) put(y * w + x, TREE); // posts
    if (style === 5) for (let y = h >> 1; y < h; y++) put(y * w + (w >> 1), FREE); // a square to drive into
    if (style === 6) for (let y = 1; y < h; y++) for (const x of [1, w - 2]) if (y % 3) grid[y * w + x] = FREE; // three blocks with lanes
    if (style === 7) for (let y = 2; y < h; y += 3) for (let x = 0; x < w; x++) grid[y * w + x] = x % 3 === 1 ? TREE : FREE; // streets across
    if (style === 8) { for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (y === 1 || y === h - 2 || x === 1 || x === w - 2) grid[y * w + x] = FREE; for (let y = h - 2; y < h; y++) grid[y * w + (w >> 1)] = FREE } // a ring road
    if (style === 9) for (let y = 1; y < h; y++) { const x = Math.abs(y % 6 - 3); put(y * w + x, y % 2 ? TREE : FREE) } // a zigzag
    for (let k = 1 + r() * 3 | 0; k--;) put(any(), r() < .6 ? TREE : FREE);
  }
  if (p.tunnels) for (let k = 1 + (n > 60 ? r() * 2 | 0 : 0); k--;) for (let t = 0; t < 20; t++) {
    const i = any(), d = [1, 2, 3, 2][r() * 4 | 0], x = i % w + R.STEP[d][0], y = (i / w | 0) + R.STEP[d][1]; if (x < 0 || x >= w || y >= h) continue;
    const add = (i, d) => { const f = i + R.STEP[d][0] + R.STEP[d][1] * w; if (grid[i] < BOX && grid[f] !== TREE && grid[f] < BOX && !tunnels.some(t => t.front === i || t.front === f)) { tunnels.push({at: i, d, front: f, q: []}); grid[i] = TUNNEL; grid[f] = CAR; return true } };
    if (add(i, d)) { if (even && i % w !== w - 1 - i % w && r() < .6) add(i - i % w + w - 1 - i % w, d === 1 ? 3 : d === 3 ? 1 : d); break }
  }
  if (p.walls) { const y = h - 1 - (r() < .75 ? 0 : 1), long = 1 + (r() * (w >> 1) | 0), x = even ? w - long >> 1 : r() * (w - long + 1) | 0; for (let i = 0; i < long; i++) { const j = y * w + x + i; if (grid[j] === CAR && !tunnels.some(t => t.front === j)) grid[j] = WALL } } // a row of barriers across the way out
  if (p.boxes) { const share = n < 20 ? .15 : .08 + r() * .2; grid.forEach((v, i) => { if (v === CAR && r() < share && !tunnels.some(t => t.front === i)) for (const j of pair(i)) if (grid[j] === CAR && !tunnels.some(t => t.front === j)) grid[j] = BOX }) }
  // tunnels are numbered in reading order
  tunnels.sort((a, b) => a.at - b.at).forEach((t, k) => { grid[t.at] = TUNNEL + k; t.q = new Array(2 + (r() * (n < 50 ? 3 : 5) | 0)).fill(0) });
  const cars = () => grid.filter(v => v === CAR || v === BOX).length + tunnels.reduce((s, t) => s + t.q.length, 0);
  while (cars() % 3) { if (tunnels.length) tunnels[0].q.push(0); else { const at = grid.flatMap((v, i) => v === CAR ? [i] : []); if (!at.length) return null; grid[at[r() * at.length | 0]] = FREE } }
  return {w, h, grid, id: grid.map((v, i) => R.isCar(v) || R.isBox(v) ? i : -1), tunnels, next: tunnels.map(() => 0), hold: [], spaces: R.SPACES, hard: p.hard};
}
function deal(s, p, r) {
  const t = R.copy(s), order = []; for (let at; (at = R.open(t)).length;) order.push(R.leave(t, at[r() * at.length | 0]).id); if (R.left(t)) return false; // something can never leave
  const held = new Map(), colourOf = new Map(), names = R.mix([...Array(9).keys()], r).slice(0, p.colours[0] + (r() * (p.colours[1] - p.colours[0] + 1) | 0)); let used = 0, bag = [];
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
export function build(n, again = 0) {
  const p = plan(n), r = R.rng(n * 7919 + 4242 + again * 1e6), [lo, hi] = p.want, mid = (lo + hi) / 2, floor = p.kind === 'super' ? .27 : p.kind === 'hard' ? .36 : .78; let best = null, off = 9, got = 0;
  for (let k = 0, good = 0; k < 20000 && (good < (p.hard ? 1500 : 400) || !best); k++) {
    const s = lot(p, n, r); if (!s || (p.boxes && !s.grid.some(R.isBox)) || s.grid.filter(R.isBox).length > R.left(s) * .45 || (p.tunnels && !s.tunnels.length) || (p.walls && !s.grid.includes(WALL))) continue;
    const cars = R.left(s); if (cars < p.w * p.h * .5 || cars > 60 || n > 5 && cars < 18 || R.open(s).length < 2 || !deal(s, p, r)) continue; good++;
    // a quick look first, then a real estimate
    if (Math.abs(wins(s, 'careful', r, 10) - mid) > .35 || Math.abs(wins(s, 'careful', r, 30) - mid) > .2) continue; const a = wins(s, 'careful', r, 160); if (a < floor || Math.abs(a - mid) > .14) continue; const b = wins(s, 'thinking', r, 100); if (b < floor || !R.solve(s)) continue;
    const c = (a + b) / 2, d = Math.abs(c - mid); if (d < off) { off = d; best = s; got = c } if (c >= lo && c <= hi) break;
  }
  if (!best) throw Error('no level ' + n); return {text: R.write(best), got, cars: R.left(best), kind: p.kind, off: got < lo || got > hi};
}
// `--fix` keeps the levels that are there, measures them with other random numbers, and replaces only those outside these limits
const LIMIT = {normal: [.81, 1], easy: [.9, 1], hard: [.42, .58], super: [.27, .4]}, inside = (n, c, m = 0) => c >= LIMIT[kind(n)][0] + m && c <= LIMIT[kind(n)][1] - (LIMIT[kind(n)][1] < 1 ? m : 0);
const share = (s, r, k) => (wins(s, 'careful', r, 2 * k) + wins(s, 'thinking', r, k)) / 2;
function fix(n, text) {
  const r = R.rng(n * 77 + 5), good = s => inside(n, share(s, r, 50), .03) || inside(n, share(s, r, 350)); if (good(R.read(text))) return {text};
  for (let again = 1; again < 40; again++) { const b = build(n, again); if (good(R.read(b.text))) return {...b, off: false, changed: true} }
  throw Error('cannot fix ' + n);
}
const JOB = 50, FIX = process.argv.includes('--fix'), MORE = process.argv.includes('--challenge'), FROM = MORE ? R.COUNT : 0, MANY = MORE ? R.CHALLENGE : R.COUNT;
if (isMainThread) {
  const dir = new URL('levels/', import.meta.url).pathname, jobs = MANY / JOB, stats = []; mkdirSync(dir, {recursive: true}); let next = 0, done = 0;
  await Promise.all(cpus().map(async () => { while (next < jobs) { const k = next++; await new Promise((ok, no) => new Worker(new URL(import.meta.url), {workerData: FROM / JOB + k, argv: process.argv.slice(2)}).on('message', l => { stats[k] = l; if (++done % 4 === 0) console.log(done * JOB, 'levels'); ok() }).on('error', no)) } }));
  const all = stats.flat(); for (let k = 0; k * R.CHUNK < MANY; k++) writeFileSync(dir + (FROM / R.CHUNK + k) + '.json', JSON.stringify(all.slice(k * R.CHUNK, (k + 1) * R.CHUNK).map(x => x.text)).replaceAll('","', '",\n"') + '\n');
  if (FIX) console.log('replaced:', all.flatMap((x, n) => x.changed ? [FROM + n + 1] : []).join(', '));
  console.log('outside the wanted range:', all.flatMap((x, n) => x.off ? [FROM + n + 1 + ' ' + x.kind + ' ' + x.got.toFixed(2)] : []).join(', ') || 'none', '| different levels:', new Set(all.map(x => x.text)).size, '| now run measure.mjs');
} else { const out = [], old = FIX && JSON.parse(readFileSync(new URL(`levels/${workerData * JOB / R.CHUNK | 0}.json`, import.meta.url))); for (let n = workerData * JOB; n < (workerData + 1) * JOB; n++) out.push(FIX ? fix(n, old[n % R.CHUNK]) : build(n)); parentPort.postMessage(out) }
