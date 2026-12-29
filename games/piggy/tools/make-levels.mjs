// Adds the levels that levels.txt doesn't have yet, up to COUNT (new batches: see BATCHES in pictures.mjs). Lines that are there stay as they are.
// Usage: node tools/make-levels.mjs           or, to make single levels again in their place: node tools/make-levels.mjs 75 205
// The challenge levels in challenge.txt: node tools/make-levels.mjs challenge [numbers]
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads'; import {existsSync, readFileSync, writeFileSync} from 'node:fs'; import {cpus} from 'node:os';
import {CHALLENGE, COUNT, PLACES, grade, lap, stops} from '../js/rules.js'; import {BATCHES, CHALLENGES, SCENES, list, subjects, compose, count, tens} from './pictures.mjs';
const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const START = [...'❤🍓🐤⭐🍄🐱🍩🚗🐶🎁🦊🍉']; // the first levels
function first(COUNT) { // [subject, scene] per level of the first batch; every subject comes once before one comes back, then with another scene
  const LIST = list(BATCHES[0][1]), kind = Object.fromEntries(LIST), rest = LIST.map(x => x[0]).filter(e => !START.includes(e)), out = [...START], times = {};
  for (let k = 0; out.length < COUNT; k++) { const r = rng(77 + k), a = k ? LIST.slice(1).map(x => x[0]) : rest; for (let i = a.length - 1; i; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } out.push(...a) }
  return out.slice(0, COUNT).map((e, l) => { const s = SCENES[kind[e]], t = times[e] ??= rng(l + 9)() * s.length | 0; times[e]++; return [e, s[t % s.length]] });
}
function later(n, subjects, seed) { // the same for a later batch; the kinds are spread evenly
  const r = rng(seed), out = [], start = {};
  for (let k = 0; out.length < n; k++) { const kinds = Object.groupBy(list(subjects), x => x[1]), a = []; for (const l of Object.values(kinds)) l.map(x => [r(), x]).sort((x, y) => x[0] - y[0]).forEach(([, x], i) => a.push([(i + r()) / l.length, x]));
    out.push(...a.sort((x, y) => x[0] - y[0]).map(([, [e, kind]]) => { const s = SCENES[kind]; start[e] ??= r() * s.length | 0; return [e, s[(start[e] + k) % s.length]] })) }
  return out.slice(0, n);
}
const normal = BATCHES.flatMap(([n, s], i) => i ? later(n, s, 500 + i) : first(n)), TOUGH = isMainThread ? process.argv[2] === 'challenge' : workerData.tough; // [subject, scene] per level; TOUGH: this run makes challenge levels
function challenges(n) { // every subject once, never in front of the scene it has in the normal levels
  const r = rng(900), last = BATCHES.at(-1)[1], had = Object.fromEntries(normal), mix = a => a.map(x => [r(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]), old = mix(list(last)), pairs = old.filter(([e]) => e.includes('+')), single = old.filter(([e]) => !e.includes('+')), own = list(CHALLENGES);
  const start = single.splice(0, 30), all = [...start, ...mix([...own, ...pairs, ...single.slice(0, n - 30 - own.length - pairs.length)])]; // pictures of two things are too big for the first 30
  return all.map(([e, kind]) => { const s = [...new Set(SCENES[kind])].filter(x => x !== had[e]); return [e, s[r() * s.length | 0]] });
}
const names = TOUGH ? challenges(CHALLENGE) : normal;
const side = l => l < 3 ? 13 : l < 8 ? 17 : l < 20 ? 20 : l < 50 ? 22 : l % 10 === 5 ? 20 : l < 100 ? 24 : 22 + l % 3 * 2, two = l => names[l][0].includes('+'), size = l => two(l) ? 26 : side(TOUGH ? l < 30 ? 19 : l + 100 : l), inner = l => l < 3 && !TOUGH ? 13 : Math.round(size(l) * .77); // pictures of two things need room
// plays the picture forward and invents the pigs on the way: this is the known solution. Returns [pigs in order, taps with ~n for pig n]
function invent(w, cells, r, unit, waitMost, greed) {
  const b = {w, h: cells.length / w, cells: [...cells]}, left = count(cells), wait = [], pigs = [], way = []; let relaps = 0;
  const could = c => { const t = {...b, cells: [...b.cells]}; return 1e4 - lap(t, c, 1e4) };
  while (b.cells.some(c => c !== '.')) {
    const see = [...new Set(b.cells)].filter(c => c !== '.').map(c => [c, could(c)]).filter(x => x[1]);
    let go = wait.findIndex(f => f && (see.find(x => x[0] === f.c)?.[1] || 0) >= f.n);
    if (go < 0) {
      const fresh = see.filter(x => left[x[0]]), used = wait.filter(f => f).length;
      if (fresh.length) {
        const total = fresh.reduce((a, x) => a + Math.sqrt(x[1]), 0); let k = r() * total, i = 0; while (i < fresh.length - 1 && (k -= Math.sqrt(fresh[i][1])) > 0) i++;
        const [c, m] = fresh[i]; let n = unit * (1 + (r() * 2 | 0)); if (n > m && (used >= waitMost || r() > greed)) n = Math.min(n, Math.max(10, Math.floor(m / 10) * 10)); n = Math.min(n, left[c]); if (left[c] - n && left[c] - n < 10) n = left[c] <= m || used < waitMost ? left[c] : n;
        left[c] -= n; pigs.push({c, n}); way.push('~'); const rest = lap(b, c, n); if (rest) { let q = wait.findIndex(f => !f); if (q < 0) q = wait.length; if (q >= PLACES) return null; wait[q] = {c, n: rest} } continue;
      }
      go = wait.findIndex(f => f && see.some(x => x[0] === f.c)); if (go < 0) return null;
    }
    if (++relaps > 60) return null; const f = wait[go]; wait[go] = null; way.push(String.fromCharCode(97 + go)); const rest = lap(b, f.c, f.n); if (rest) wait[wait.findIndex(x => !x)] = {c: f.c, n: rest};
  }
  return [pigs, way];
}
// somebody who mostly takes what can eat most right now, but doesn't look further ahead. Returns [share of games won, taps of the shortest win],
// or [-1] as soon as the share can't be from low to high any more
function easy(board, queues, r, games, low = 0, high = 1) {
  const {w, h} = board, ends = stops(w, h), id = {}, num = c => id[c] ??= Object.keys(id).length + 1, first = Uint8Array.from(board.cells, c => c === '.' ? 0 : num(c)), Q = queues.map(q => q.map(f => ({c: num(f.c), n: f.n}))), all = first.reduce((a, c) => a + (c > 0), 0);
  const From = new Int32Array(ends), By = new Int32Array(ends), Len = new Int32Array(ends); for (let p = 0; p < ends; p++) [From[p], By[p], Len[p]] = p < w ? [(h - 1) * w + p, -w, h] : p < w + h ? [(h - p + w) * w - 1, -1, w] : p < 2 * w + h ? [w - 1 - p + w + h, w, h] : [(p - 2 * w - h) * w, 1, w]; // like sight() in rules.js: where a stop starts to look, which way, how far
  const cells = new Uint8Array(first.length), deep = new Uint8Array(ends), cells2 = new Uint8Array(first.length), deep2 = new Uint8Array(ends); // deep: how far every stop sees already; cubes only go, so it only grows
  const ride = (a, d, c, n) => { let k = n; for (let p = 0; p < ends && k; p++) { const len = Len[p], by = By[p]; let z = d[p], at = From[p] + z * by; while (z < len && a[at] === 0) { z++; at += by } d[p] = z; if (z < len && a[at] === c) { a[at] = 0; k-- } } return n - k }; // like lap(): how many it shoots
  let won = 0, best = null; const see = new Int32Array(30);
  for (let g = 0; g < games; g++) {
    if (won + games - g < low * games || won > high * games) return [-1];
    cells.set(first); deep.fill(0); const front = Q.map(() => 0), wait = []; let taps = '', left = all;
    while (taps.length < 90) {
      if (!left) { won++; if (!best || taps.length < best.length) best = taps; break }
      see.fill(-1); const some = [], could = f => { if (see[f.c] < 0) { cells2.set(cells); deep2.set(deep); see[f.c] = ride(cells2, deep2, f.c, 1e4) } return Math.min(1, see[f.c] / f.n) };
      Q.forEach((q, k) => { if (front[k] < q.length) some.push([String(k), could(q[front[k]])]) }); for (let k = 0; k < wait.length; k++) if (wait[k]) { const x = could(wait[k]); if (x) some.push([String.fromCharCode(97 + k), x]) }
      const pick = r() < .7 ? some.sort((a, b) => b[1] - a[1])[0] : some[r() * some.length | 0]; if (!pick) break;
      const t = pick[0]; let f; if (t < 'a') f = Q[t][front[t]++]; else { f = wait[t.charCodeAt(0) - 97]; wait[t.charCodeAt(0) - 97] = null }
      const n = ride(cells, deep, f.c, f.n); left -= n; if (n < f.n) { let i = 0; while (wait[i]) i++; if (i >= PLACES) break; wait[i] = {c: f.c, n: f.n - n} } taps += t;
    }
  }
  return [won / games, best];
}
// pigs with only a few shots give them to an earlier or later pig of their colour
function gather(pigs, least) {
  const out = pigs.map(p => ({...p}));
  for (let i = out.length - 1; i >= 0; i--) if (out[i].n < least) { let j = out.findIndex((p, k) => k !== i && p.c === out[i].c && p.n + out[i].n <= least * 3); if (j < 0) j = out.findIndex((p, k) => k !== i && p.c === out[i].c && p.n + out[i].n <= 99); if (j >= 0) { out[Math.min(i, j)].n += out[Math.max(i, j)].n; out.splice(Math.max(i, j), 1) } }
  return out;
}
// how often the simple player should win: the numbers of the difficulty rule, a little higher because they are measured with few games. Normal levels get harder until level 100, a level after a hard one is easy
const WANT = {start: 1, normal: .87, after: .95, hard: .5, superHard: .3, least: .83, never: .27}, GAMES = 40;
function plan(l, r) {
  if (TOUGH) return {most: l < 30 ? 5 : 6, queues: l < 30 ? 3 : 3 + (r() * 3 | 0), hidden: l >= 40 && l % 4 === 3 ? .25 : 0, want: grade(l, true) === 2 ? WANT.superHard : WANT.hard};
  const g = grade(l), p = Math.min(1, l / 100), easier = l > 0 && grade(l - 1) > 0;
  return {most: l < 3 ? 3 : l < 12 ? 4 : l < 60 || easier ? 5 : 6, queues: l < 3 ? 2 : l < 25 ? 3 : 3 + (r() * 3 | 0), hidden: l >= 40 && l % 4 === 3 ? .15 + .1 * p : 0,
    want: g === 2 ? WANT.superHard : g ? WANT.hard : easier ? WANT.after : WANT.start + (WANT.normal - WANT.start) * p};
}
function make(l, P, subject) { // tries again until a second, longer measurement fits too. First with fewer colours, then with other pigs
  const g = grade(l, TOUGH), [from, to] = g === 2 ? [.3, .37] : g ? [.43, .57] : l && grade(l - 1) ? [.88, 1] : [WANT.least, 1]; let best, miss = 9;
  for (let k = 0; k < 16 && miss > 0; k++) { const x = attempt(l, P, subject, k), m = x[1] ? Math.max(from - x[0], x[0] - to, 0) : 9; if (x[1] && m < miss) { best = x; miss = m } }
  if (!best) throw Error('level ' + l); return best;
}
function attempt(l, P, [emoji, sceneName], less) {
  const r = rng(l * 7919 + 5 + less + (TOUGH ? 5e7 : 0)), q = plan(l, r); q.most = Math.max(2, q.most - Math.min(3, less) - (less > 9 ? 1 : 0)); const [w, raw] = compose(P[emoji][inner(l)], size(l), l < 3 && !TOUGH ? null : sceneName, q.most + (two(l) && less < 7 ? 2 : 0), r), cells = tens(w, raw);
  const total = cells.filter(c => c !== '.').length, unit = total > 640 ? 20 : 10, board = {w, h: cells.length / w, cells}, low = Math.max(grade(l, TOUGH) ? WANT.never : WANT.least, q.want - .08); let queues, e = -1, way, tries = 0;
  for (let k = 0; k < 60 && e < low; k++) { // first a level that is easy enough
    let x; do { if (++tries > 1500) return [-1, '']; x = invent(w, cells, r, unit, l < 8 && !TOUGH ? 1 : k > 8 ? 2 : 4, l < 8 && !TOUGH ? .15 : k > 8 ? .3 : .8) } while (!x); // too many colours are open at once
    const pigs = gather(x[0], total > 300 ? 20 : 10), t = Array.from({length: q.queues}, () => []); pigs.forEach((f, i) => t[i % q.queues].push(f)); const [f, w2] = easy(board, t, r, GAMES, e); if (w2 && f > e) { queues = t; e = f; way = w2 }
  }
  if (!way) return [-1, ''];
  // then swaps pigs until it is as hard as wanted. The simple player still wins sometimes: that win is the known solution
  for (let k = 0; k < 90 && e > q.want + .04; k++) {
    const t = queues.map(a => [...a]); for (let z = r() * 3 | 0; z >= 0; z--) { const i = r() * t.length | 0, j = r() * t.length | 0, u = r() * t[i].length | 0, v = r() * t[j].length | 0; if (t[i][u] && t[j][v]) [t[i][u], t[j][v]] = [t[j][v], t[i][u]] }
    const [f, w2] = easy(board, t, r, GAMES, low, e); if (w2 && f <= e && f >= low) { queues = t; e = f; way = w2 }
  }
  return [easy(board, queues, rng(l + 4001), 900)[0], [w, cells.join(''), queues.map(a => a.map((f, i) => (i && r() < q.hidden ? f.c.toUpperCase() : f.c) + f.n).join('')).join('/'), way].join(' ')];
}
const goal = TOUGH ? CHALLENGE : COUNT; if (names.length !== goal) throw Error(goal + ' levels in js/rules.js, but ' + names.length + ' pictures');
if (isMainThread) {
  const file = new URL(TOUGH ? '../challenge.txt' : '../levels.txt', import.meta.url), out = existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n') : [], again = process.argv.slice(TOUGH ? 3 : 2).map(x => x - 1), todo = again.length ? again : Array.from({length: goal - out.length}, (_, i) => out.length + i), info = [], n = cpus().length; let ready = 0;
  const save = () => { const gap = Array.from(out).findIndex(x => !x); writeFileSync(file, out.slice(0, gap < 0 ? out.length : gap).join('\n') + '\n') }; // also in between: a new run goes on from there
  if (!todo.length) { console.log('nothing to do'); process.exit() }
  const P = await subjects([...new Set(todo.map(l => names[l][0]))], [...new Set(todo.map(inner))]);
  await Promise.all(Array.from({length: n}, (_, w) => new Promise((ok, no) => new Worker(new URL(import.meta.url), {workerData: {todo: todo.filter((l, i) => i % n === w), P, tough: TOUGH}}).on('message', ([l, b]) => { out[l] = b[1]; info[l] = b[0]; if (++ready % 50 === 0) { console.log(ready + ' of ' + todo.length); save() } }).on('error', no).on('exit', ok))));
  save();
  const show = (name, f) => { const a = info.filter((x, l) => f(l)); if (a.length) console.log(name, 'levels:', a.length, 'won by the simple player:', (a.reduce((x, y) => x + y) / a.length).toFixed(2), 'lowest', Math.min(...a).toFixed(2)) };
  if (TOUGH) { show('hard', l => grade(l, true) === 1); show('super hard', l => grade(l, true) === 2) } else {
  show('normal to 100', l => l < 100 && !grade(l)); show('normal after 100', l => l >= 100 && !grade(l)); show('after a hard one', l => l && grade(l - 1)); show('hard', l => grade(l) === 1); show('super hard', l => grade(l) === 2) }
  console.log('pigs, taps:', ...[x => x[2].match(/\d+/g).length, x => x[3].length].map(f => (todo.reduce((s, l) => s + f(out[l].split(' ')), 0) / todo.length).toFixed(0)));
} else for (const l of workerData.todo) parentPort.postMessage([l, make(l, workerData.P, names[l])]);
