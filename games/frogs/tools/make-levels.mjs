// Makes levels.txt. The same code (and the same emoji font) gives the same levels. Usage: node tools/make-levels.mjs
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads'; import {writeFileSync} from 'node:fs'; import {cpus} from 'node:os';
import {COUNT, PLACES, parse, lap, tap, done} from '../rules.js'; import {pictures, EMOJI} from './pictures.mjs';
const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const FIRST = [...'🍓🌷🍉🍄🦊🥕🐤🍦🎁🐼'], HEART = '❤', UNCLEAR = [...'🗼🚲🎡🩺🎻🔭🪴🦐🪀🦧🍇🫐🧬👙🍷🍺🍹🥛🧊🍼🍨👒🚤🥪⛵🏈🎪⛲🪁🌾🐆🎾']; // left out: hard to recognise, or too thin
const SIZES = [10, 12, 14, 16, 18, 20, 22];
function order() { // every picture comes once before one comes back
  const all = EMOJI.filter(e => !UNCLEAR.includes(e) && !FIRST.includes(e) && e !== HEART), out = [HEART, ...FIRST];
  for (let k = 0; out.length < COUNT; k++) { const r = rng(77 + k), a = k ? [...all, ...FIRST] : [...all]; for (let i = a.length - 1; i; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } out.push(...a) }
  return out;
}
const count = cells => { const n = {}; for (const c of cells) if (c !== '.') n[c] = (n[c] || 0) + 1; return n };
// colours that take up too little room are taken over by their neighbours
function calmDown([w, s], most, least) {
  const cells = [...s];
  for (;;) {
    const n = Object.entries(count(cells)).sort((a, b) => a[1] - b[1]); if (n.length < 2 || n.length <= most && n[0][1] >= least) return [w, cells];
    const c = n[0][0], swap = []; cells.forEach((x, i) => { if (x !== c) return; const near = {}; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const X = i % w + dx, y = cells[(i / w | 0) * w + dy * w + X]; if (X >= 0 && X < w && y && y !== '.' && y !== c) near[y] = (near[y] || 0) + 1 } const best = Object.entries(near).sort((a, b) => b[1] - a[1])[0]; swap.push([i, best ? best[0] : n[n.length - 1][0]]) });
    for (const [i, x] of swap) cells[i] = x;
  }
}
const BACK = {e: 'fgjl', j: 'hcle', d: 'cbj', h: 'agjb', g: 'fhk', f: 'gek', l: 'jke', c: 'bjd'}; // backgrounds, and the colours that don't stand out from them
function background(w, cells, r) {
  const h = cells.length / w, side = Math.max(w, h) + 2, ox = side - w >> 1, oy = side - h >> 1, n = count(cells), sum = Object.values(n).reduce((a, b) => a + b);
  const good = Object.keys(BACK).map(b => [b, ((n[b] || 0) * 3 + [...BACK[b]].reduce((a, c) => a + (n[c] || 0), 0)) / sum + r() * .25]).sort((a, b) => a[1] - b[1])[0][0];
  const out = Array(side * side).fill(good); cells.forEach((c, i) => { if (c !== '.') out[(oy + (i / w | 0)) * side + ox + i % w] = c }); return [side, out];
}
// plays the picture forward and invents the frogs on the way: this is the known solution. Returns [frogs in order, taps with ~n for frog n]
function invent(w, cells, r, unit, waitMost, greed) {
  const b = {w, h: cells.length / w, cells: [...cells]}, left = count(cells), wait = [], frogs = [], way = []; let relaps = 0;
  const could = c => { const t = {...b, cells: [...b.cells]}; return 1e4 - lap(t, c, 1e4) };
  while (b.cells.some(c => c !== '.')) {
    const see = [...new Set(b.cells)].filter(c => c !== '.').map(c => [c, could(c)]).filter(x => x[1]);
    let go = wait.findIndex(f => f && (see.find(x => x[0] === f.c)?.[1] || 0) >= f.n);
    if (go < 0) {
      const fresh = see.filter(x => left[x[0]]), used = wait.filter(f => f).length;
      if (fresh.length) {
        const total = fresh.reduce((a, x) => a + Math.sqrt(x[1]), 0); let k = r() * total, i = 0; while (i < fresh.length - 1 && (k -= Math.sqrt(fresh[i][1])) > 0) i++;
        const [c, m] = fresh[i]; let n = unit * (1 + (r() * 3 | 0)); if (n > m && (used >= waitMost || r() > greed)) n = Math.min(n, Math.max(5, Math.floor(m / 5) * 5), Math.max(m, 1)); n = Math.min(n, left[c]); if (left[c] - n && left[c] - n < 5) n = left[c] <= m || used < waitMost ? left[c] : n;
        left[c] -= n; frogs.push({c, n}); way.push('~'); const rest = lap(b, c, n); if (rest) { let q = wait.findIndex(f => !f); if (q < 0) q = wait.length; if (q >= PLACES) return null; wait[q] = {c, n: rest} } continue;
      }
      go = wait.findIndex(f => f && see.some(x => x[0] === f.c)); if (go < 0) return null;
    }
    if (++relaps > 40) return null; const f = wait[go]; wait[go] = null; way.push(String.fromCharCode(97 + go)); const rest = lap(b, f.c, f.n); if (rest) wait[wait.findIndex(x => !x)] = {c: f.c, n: rest};
  }
  return [frogs, way];
}
// somebody who mostly takes what can eat most right now, but doesn't look further ahead. Returns [share of games won, taps of the shortest win]
function easy(board, queues, r, games) {
  let won = 0, best = null;
  for (let g = 0; g < games; g++) {
    const s = {...board, cells: [...board.cells], queues: queues.map(q => [...q]), wait: []}; let taps = '';
    while (taps.length < 60) {
      if (done(s)) { won++; if (!best || taps.length < best.length) best = taps; break }
      const see = {}, could = f => { see[f.c] ??= 1e4 - lap({...s, cells: [...s.cells]}, f.c, 1e4); return Math.min(1, see[f.c] / f.n) };
      const some = [...s.queues.map((q, k) => [String(k), q[0]]), ...s.wait.map((f, k) => [String.fromCharCode(97 + k), f])].filter(x => x[1]).map(([t, f]) => [t, could(f)]).filter(x => x[1] > 0 || x[0] < 'a');
      const pick = r() < .7 ? some.sort((a, b) => b[1] - a[1])[0] : some[r() * some.length | 0]; if (!pick || !tap(s, pick[0])) break; taps += pick[0];
    }
  }
  return [won / games, best];
}
function plan(l, r) {
  const p = l / COUNT, small = l % 10 === 5;
  return {size: l < 1 ? 10 : l < 5 ? 12 : l < 20 ? 14 : l < 60 || small ? 16 : l < 140 ? 18 : l % 3 ? 20 : 22, back: l >= 10 && (l % 10 === 9 || l % 5 !== 0 && r() < .7), most: l < 3 ? 3 : l < 12 ? 4 : l < 40 ? 5 : l < 120 ? 6 : 8,
    queues: l < 3 ? 2 : l < 25 ? 3 : 3 + (r() * 3 | 0), hidden: l >= 40 && l % 4 === 3 ? .15 + .2 * p : 0, frogs: Math.min(24, 5 + l * .35) + (r() * 5 | 0),
    want: l < 8 ? 1 : l % 10 === 9 ? .25 - .15 * p : Math.max(.35, .95 - .5 * Math.sqrt(p) - r() * .15)}; // want: the share of games the simple player wins
}
function make(l, P, emoji) {
  const r = rng(l * 7919 + 5), q = plan(l, r), src = P[emoji][q.size]; let [w, cells] = calmDown(src, q.most, 5); if (q.back || l >= 12 && Object.keys(count(cells)).length < (l % 5 ? 4 : 3)) [w, cells] = background(w, cells, r);
  const total = cells.filter(c => c !== '.').length, unit = Math.max(5, Math.round(total / q.frogs / 2 / 5) * 5), board = {w, h: cells.length / w, cells}; let x;
  do x = invent(w, cells, r, unit, l < 8 ? 1 : 4, l < 8 ? .15 : .8); while (!x);
  let queues = Array.from({length: q.queues}, () => []); x[0].forEach((f, i) => queues[i % q.queues].push(f)); let [e, way] = easy(board, queues, r, 16); if (!way) throw Error('level ' + l);
  // swaps frogs until the level is as hard as wanted. The simple player still wins sometimes: that win is the known solution
  for (let k = 0; k < 90 && e > q.want + .06; k++) {
    const t = queues.map(a => [...a]); for (let z = r() * 3 | 0; z >= 0; z--) { const i = r() * t.length | 0, j = r() * t.length | 0, u = r() * t[i].length | 0, v = r() * t[j].length | 0; if (t[i][u] && t[j][v]) [t[i][u], t[j][v]] = [t[j][v], t[i][u]] }
    const [f, w] = easy(board, t, r, 16); if (w && f <= e && f >= q.want - .2) { queues = t; e = f; way = w }
  }
  return [e, [w, cells.join(''), queues.map(a => a.map((f, i) => (i && r() < q.hidden ? f.c.toUpperCase() : f.c) + f.n).join('')).join('/'), way].join(' ')];
}
if (isMainThread) {
  const P = await pictures(SIZES), out = [], info = [], n = cpus().length;
  await Promise.all(Array.from({length: n}, (_, w) => new Promise((ok, no) => new Worker(new URL(import.meta.url), {workerData: {w, n, P}}).on('message', ([l, b]) => { out[l] = b[1]; info[l] = b[0] }).on('error', no).on('exit', ok))));
  writeFileSync(new URL('../levels.txt', import.meta.url), out.join('\n') + '\n');
  for (let l = 0; l < COUNT; l += 20) console.log(l, 'won by the simple player:', info.slice(l, l + 20).map(x => x.toFixed(1)).join(' '), 'taps:', out.slice(l, l + 20).map(x => x.split(' ')[3].length).join(' '));
} else { const names = order(); for (let l = workerData.w; l < COUNT; l += workerData.n) parentPort.postMessage([l, make(l, workerData.P, names[l])]) }
