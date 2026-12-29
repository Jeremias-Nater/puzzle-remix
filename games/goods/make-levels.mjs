// node make-levels.mjs            makes levels.txt and solutions.txt (a quarter of an hour)
// node make-levels.mjs --more     keeps the levels there are and makes the missing ones up to COUNT
// node make-levels.mjs --challenge             makes challenge.txt and challenge-solutions.txt (half an hour); with --check behind it, it only measures them
// node make-levels.mjs --check    plays all levels with the simulated player and prints the shares won
// node make-levels.mjs --times    only sets the clocks of the hard levels again, more precisely
import {readFileSync, writeFileSync} from 'node:fs'; import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads'; import {availableParallelism} from 'node:os'; import {fileURLToPath} from 'node:url';
import {COUNT, CHALLENGE, ABC, hard, tough, parse, format, settle, clone, move, won, room, front, alike, stuck} from './rules.js'; import {rng, solve, times} from './player.js';
const here = f => new URL(f, import.meta.url);
// goods that look a bit like each other don't meet in small levels. The numbers are places in ABC, the order of GOODS in goods.js
export const ALIKE = ['fgF', 'GI', 'eihU', 'bck', 'uy', 'BH', 'no', 'ldV', 'pq', 'zA', 'tY', 'CZ', 'x0', 'D3', 'X9', '27'];

// what a level is made of: columns, rows, sets, kinds, free places, goods behind, extras
export function plan(l, r, ch) { // ch: a challenge level. They are as hard as the hard ones from level 100 on; the first 30 have nothing that comes after level 20
  const h = ch ? tough(l) : hard(l), q = ch ? 1 : Math.min(1, l / 100), between = (a, b) => a + r() * (b - a), p = {};
  if (l < 15 && !ch) return [
    {cols: 1, rows: 3, sets: 2, kinds: 2, free: 3}, {cols: 1, rows: 4, sets: 3, kinds: 3, free: 3}, {cols: 2, rows: 3, sets: 5, kinds: 5, free: 5, back: 2}, {cols: 2, rows: 3, sets: 6, kinds: 5, free: 5, back: 5}, {cols: 2, rows: 3, sets: 7, kinds: 6, free: 5},
    {cols: 2, rows: 4, sets: 8, kinds: 7, free: 7}, {cols: 2, rows: 4, sets: 9, kinds: 7, free: 7}, {cols: 2, rows: 4, sets: 9, kinds: 8, free: 6}, {cols: 2, rows: 4, sets: 10, kinds: 8, free: 7}, {cols: 2, rows: 5, sets: 10, kinds: 8, free: 8},
    {cols: 2, rows: 5, sets: 11, kinds: 9, free: 8}, {cols: 2, rows: 5, sets: 10, kinds: 8, free: 7, lock: 1}, {cols: 2, rows: 5, sets: 12, kinds: 9, free: 8}, {cols: 2, rows: 5, sets: 11, kinds: 9, free: 8, lock: 1}, {cols: 2, rows: 5, sets: 12, kinds: 10, free: 8}][l];
  const easy = !h && l % 10 === 0 ? .82 : 1; // the level after a hard one
  p.sets = Math.round((h === 2 ? between(21, 24) : h === 1 ? 14 + 5 * q + between(0, 2) : 11 + 5 * q + between(-1, 2)) * easy);
  const wide = r() < (h ? .7 : .25 + .3 * q); p.cols = wide ? 3 : 2; p.rows = wide ? p.sets > 17 ? 7 : 6 : p.sets > 13 ? 6 : 5; // a wide cabinet has small goods, so it is high and shallow
  p.doors = wide ? 1 + (r() * 3 | 0) : r() < .35 ? 1 : 0; if (wide) p.doors = Math.max(p.doors, p.rows * 3 - Math.floor(p.sets * 1.15)); 
  p.narrow = l >= (ch ? 30 : 24) && r() < .4 ? 1 : 0; p.lock = (ch || l >= 15) && r() < (h ? .6 : .4) ? h && r() < .5 ? 2 : 1 : 0;
  p.kinds = Math.round(p.sets * between(.62, .85)); p.free = Math.round((h === 2 ? between(4, 6) : h === 1 ? between(5, 7) : between(8, 10) - q * 1.5) * (wide ? 1.15 : 1)); return p;
}
export function build(l, r, ch) {
  const p = plan(l, r, ch), n = p.cols * p.rows, cell = i => [i % p.cols, i / p.cols | 0], shelves = []; let shape = Array(n).fill('w');
  const mirror = i => { const [x, y] = cell(i); return y * p.cols + p.cols - 1 - x };
  for (let d = p.doors || 0, t = 0; d > 0 && t < 80; t++) { const i = p.cols + (r() * (n - p.cols) | 0), j = mirror(i), y = i / p.cols | 0; if (shape[i] !== 'w' || p.cols === 2 && shape.includes('x') || shape.slice(y * p.cols, (y + 1) * p.cols).includes('x') && !(p.cols === 3 && t > 40 && shape.slice(y * 3, y * 3 + 3).filter(c => c === 'x').length < 2)) continue; shape[i] = 'x'; d--; if (d > 0 && p.cols === 3 && j !== i) { shape[j] = 'x'; d-- } }
  if (p.narrow) { const l = shape.flatMap((c, i) => c === 'w' && (p.cols === 2 || i % 3 === 1 || r() < .3) ? [i] : []); shape[l[r() * l.length | 0]] = 'n' }
  shape.forEach((c, i) => { const [x, y] = cell(i); if (c === 'n') for (let k = 0; k < 3; k++) shelves.push({x: x * 3 + k, y, kind: 'n', lock: 0, layers: []}); else shelves.push({x: x * 3, y, kind: c, lock: 0, layers: []}) });
  const W = shelves.filter(q => q.kind === 'w'), N = shelves.filter(q => q.kind === 'n'); for (let k = 0; k < (p.lock || 0); k++) { const q = W[r() * W.length | 0]; q.lock = Math.max(q.lock, 2 + (r() * Math.min(6, p.sets / 3) | 0)) }
  // the goods
  const pool = [...ABC.slice(0, l < (ch ? 30 : 1000) ? 50 : 62)], kinds = []; while (kinds.length < p.kinds) { const c = pool.splice(r() * pool.length | 0, 1)[0], g = ALIKE.find(g => g.includes(c)); if (g && kinds.filter(k => g.includes(k)).length >= (p.kinds > 9 ? 2 : 1) && pool.length > p.kinds) continue; kinds.push(c) }
  const goods = []; for (let k = 0; k < p.sets; k++) { const c = kinds[k < kinds.length ? k : r() * kinds.length | 0]; goods.push(c, c, c) } for (let k = goods.length - 1; k > 0; k--) { const j = r() * (k + 1) | 0; [goods[k], goods[j]] = [goods[j], goods[k]] }
  // front places, then what is behind
  let total = goods.length; const fronts = W.length * 3, deepN = N.length ? Math.min(3, Math.max(2, Math.round(total * .15 / N.length))) : 0; for (const q of N) for (let k = 0; k < deepN; k++) q.layers.push([goods.pop()]); total = goods.length;
  const open = W.filter(q => !q.lock).length * 3; if (open < p.free + 3) return null; let full = Math.min(fronts - p.free, total); if (l < 2 && !ch) full = total;
  const holes = Array(W.length).fill(0); { let e = fronts - full; for (let t = 0; e > 0 && t < 500; t++) { const i = r() * W.length | 0; if (W[i].lock || holes[i] >= (r() < .12 || l < 2 && !ch ? 3 : 2)) continue; holes[i]++; e-- } if (e) return null }
  W.forEach((q, i) => { const g = Array.from({length: 3}, (_, k) => k < 3 - holes[i] ? goods.pop() : null); for (let k = 2; k > 0; k--) { const j = r() * (k + 1) | 0; [g[k], g[j]] = [g[j], g[k]] } q.layers = [g] });
  for (let t = 0; goods.length && t < 200; t++) { const i = r() * W.length | 0, q = W[i]; if (q.layers.length > (t < 60 ? 2 : 3) || q.layers[0].every(c => !c)) continue; const k = Math.min(goods.length, r() < .7 ? 3 : 2), g = [null, null, null]; for (let j = 0; j < k; j++) g[k === 2 && j ? 2 : j] = goods.pop(); q.layers.push(g) }
  if (goods.length) return null; const s = {secs: 0, sets: 0, shelves}; if (W.some(q => q.layers.some(g => g[0] && g[0] === g[1] && g[0] === g[2])) || stuck(s) || !l && !ch && alike(s) < 2 || l && !alike(s)) return null; return s;
}
const TARGET = [[.9, 1], [.45, .56], [.28, .36]];
// the clock: normal levels leave a good deal more time than nearly everybody needs, hard ones are measured to be won by half, super hard ones by a third
export function clockFor(s, l, n = 160, h = hard(l)) {
  const t = times(s, l + 7, h ? n : 60), ok = t.filter(x => x < 1e9), sure = ok.length / t.length; if (h ? sure < TARGET[h][0] + .08 : sure < .93) return null;
  const q = h ? t[Math.round(t.length * (h === 2 ? .31 : .5))] : t[Math.floor(t.length * .92)] * 1.15; return Math.ceil(q / 5) * 5;
}
export function make(l) {
  const r = rng(l * 7919 + 13); for (let t = 0; t < 4000; t++) {
    const s = build(l, r); if (!s) continue; s.secs = l < 2 ? 0 : clockFor(s, l) || -1; if (s.secs < 0 || s.secs > (hard(l) === 2 ? 210 : 180)) continue; const way = solve(s, 5); if (!way) continue; return {line: format(s), way: way.map(m => ABC[m[0]] + m[1] + ABC[m[2]] + m[3]).join('')};
  } throw Error('no level ' + l);
}
export function makeChallenge(l) {
  const r = rng(l * 7919 + 7000013), h = tough(l); for (let t = 0; t < 4000; t++) {
    const s = build(l, r, true), fits = n => { s.secs = clockFor(s, l + 5e4, n, h) || 999; return s.secs <= 180 }; if (!s || !fits(120)) continue; const way = solve(s, 5); if (!way || !fits(500)) continue; return {line: format(s), way: way.map(m => ABC[m[0]] + m[1] + ABC[m[2]] + m[3]).join('')};
  } throw Error('no challenge level ' + l);
}
export const ways = line => line.match(/..../g).map(m => [ABC.indexOf(m[0]), +m[1], ABC.indexOf(m[2]), +m[3]]);
const each = (what, list, data) => new Promise(done => { const out = {}, n = availableParallelism(); let next = 0, busy = n; const t = Date.now(); for (let k = 0; k < n; k++) { const w = new Worker(fileURLToPath(import.meta.url), {workerData: {what, data}}), go = () => next < list.length ? w.postMessage(list[next++]) : (w.terminate(), --busy || done(out)); w.on('message', ([l, v]) => { out[l] = v; if (next % 100 === 0) console.log(next, (Date.now() - t) / 1000 | 0, 's'); go() }); w.on('error', e => { throw e }); go() } });
if (!isMainThread && workerData?.what) parentPort.on('message', l => {
  const {what, data} = workerData; if (what === 'make') return parentPort.postMessage([l, make(l)]); if (what === 'challenge') return parentPort.postMessage([l, makeChallenge(l)]); const s = parse(data[l]);
  parentPort.postMessage([l, what === 'times' ? clockFor(s, l, 500) : what === 'checkChallenge' ? times(s, l + 90000, 300).filter(x => x <= s.secs).length / 300 : (t => [t.filter(x => x <= (s.secs || 1e9)).length / t.length, t[t.length >> 1]])(times(s, l + 9000, hard(l) ? 300 : 80))]);
});
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2], only = process.argv[5] === 'hard', from = +process.argv[3] || 0, to = +process.argv[4] || COUNT, list = Array.from({length: to - from}, (_, i) => i + from).filter(l => !only || hard(l));
  if (mode === '--challenge') {
    const list = Array.from({length: CHALLENGE}, (_, l) => l); if (process.argv[3] !== '--check') { const out = await each('challenge', list); writeFileSync(here('challenge.txt'), list.map(l => out[l].line).join('\n') + '\n'); writeFileSync(here('challenge-solutions.txt'), list.map(l => out[l].way).join('\n') + '\n') }
    const v = await each('checkChallenge', list, readFileSync(here('challenge.txt'), 'utf8').trim().split('\n')); for (const h of [1, 2]) for (const [a, b] of [[0, 30], [30, 500], [500, 1000]]) { const w = list.filter(l => tough(l) === h && l >= a && l < b).map(l => v[l]); console.log(['', 'hard', 'super hard'][h], a, 'to', b, 'mean', (w.reduce((a, b) => a + b, 0) / w.length).toFixed(3), 'least', Math.min(...w).toFixed(3), 'most', Math.max(...w).toFixed(3)) }
  } else if (mode === '--check' || mode === '--times') {
    const lines = readFileSync(here('levels.txt'), 'utf8').trim().split('\n');
    if (mode === '--times') { const some = list.filter(hard), t = await each('times', some, lines); for (const l of some) if (t[l] !== null) lines[l] = t[l] + lines[l].slice(lines[l].indexOf(';')); else console.log('level', l, 'does not fit any more'); writeFileSync(here('levels.txt'), lines.join('\n') + '\n') }
    else { const v = await each('check', list, lines); for (const h of only ? [1, 2] : [0, 1, 2]) { const m = list.filter(l => hard(l) === h), w = m.map(l => v[l][0]); console.log(['normal', 'hard', 'super hard'][h], 'mean', (w.reduce((a, b) => a + b, 0) / w.length).toFixed(3), 'least', Math.min(...w), 'most', Math.max(...w), 'median seconds', (m.reduce((a, l) => a + v[l][1], 0) / m.length).toFixed(0)) } console.log('normal under 80 %:', list.filter(l => !hard(l) && v[l][0] < .8).join(' ')) }
  } else if (mode === '--more') { const old = ['levels.txt', 'solutions.txt'].map(f => readFileSync(here(f), 'utf8').trim().split('\n')), more = list.slice(old[0].length), out = await each('make', more); writeFileSync(here('levels.txt'), [...old[0], ...more.map(l => out[l].line)].join('\n') + '\n'); writeFileSync(here('solutions.txt'), [...old[1], ...more.map(l => out[l].way)].join('\n') + '\n')
  } else { const out = await each('make', list); if (mode === '--some') for (const l of list) console.log(l, out[l].line, out[l].way.length / 4); else { writeFileSync(here('levels.txt'), list.map(l => out[l].line).join('\n') + '\n'); writeFileSync(here('solutions.txt'), list.map(l => out[l].way).join('\n') + '\n') } }
}
