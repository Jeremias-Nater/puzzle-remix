// node make-levels.mjs [from] [to]       makes layouts.txt, levels.txt, challenge.txt and their solutions (a few minutes)
// node make-levels.mjs --check          plays all levels with the simulated player and prints the shares won
import {readFileSync, writeFileSync} from 'node:fs'; import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads'; import {availableParallelism} from 'node:os'; import {fileURLToPath} from 'node:url';
import {COUNT, CHALLENGE, ABC, SLOTS, hard, tough, cover, game, formatLayout, parse, take, won, free} from './rules.js'; import {rng, chance} from './player.js'; import {pile} from './shapes.js'; import {ICONS} from './icons.js';
const here = f => new URL(f, import.meta.url), idx = l => l.split(' ').map(n => { const i = ICONS.indexOf(n); if (i < 0) throw Error(n); return i });
// pictures that look a bit like each other: at most one of each group in small levels, two in large ones
const ALIKE = ['cherry strawberry chili heart ladybug lantern mushroom', 'lemon pear star bell moon bolt', 'leaf_ clover kiwi cactus', 'blueberry drop anchor butterfly', 'grapes amethyst note ufo', 'orange peach carrot maple starfish fish planet flame', 'diamond snowflake', 'acorn coconut', 'crown key compass', 'melon strawberry', 'balloon rainbow', 'tulip shell'].map(idx);
const FROM = {piles: 8, hidden: 24, ice: 44}; // the levels (from 0) with which something new comes
export function plan(l, r, ch) {
  const h = ch ? tough(l) : hard(l), q = ch ? 1 : Math.min(1, l / 100), late = ch ? l >= 30 : true, between = (a, b) => a + r() * (b - a), p = {h};
  if (l < 8 && !ch) return {h, ...[{tiles: 9, kinds: 3, layers: 1, wide: 3, high: 3, only: ['full']}, {tiles: 18, kinds: 4, layers: 2, wide: 4, high: 4, only: ['full']}, {tiles: 27, kinds: 6, layers: 2, wide: 5, high: 5, only: ['disc', 'diamond', 'full']}, {tiles: 33, kinds: 7, layers: 3, wide: 5, high: 6}, {tiles: 36, kinds: 8, layers: 3, wide: 6, high: 6}, {tiles: 42, kinds: 8, layers: 3, wide: 6, high: 7}, {tiles: 42, kinds: 9, layers: 3, wide: 6, high: 7}, {tiles: 45, kinds: 9, layers: 3, wide: 7, high: 7}][l]};
  const easy = !h && l % 10 === 0 ? .8 : 1; p.tiles = Math.round((h === 2 ? between(78, 96) : h ? between(66, 87) : (45 + 15 * q + between(-3, 12)) * easy) / 3) * 3; p.layers = p.tiles > 70 ? 4 + (r() * 2 | 0) : 3 + (r() * 2 | 0); p.wide = 7; p.high = 7 + (r() * 4 | 0) / 2;
  p.piles = (ch ? l % 10 !== 9 : l >= FROM.piles) && r() < (l === FROM.piles && !ch ? 1 : .3) ? 1 : 0; p.kinds = Math.max(8, Math.min(20, Math.round(p.tiles / 3 * between(.5, .8))));
  p.hidden = late && (ch || l >= FROM.hidden) && (!ch && l === FROM.hidden || r() < .28) ? between(.15, .45) : 0; p.ice = late && (ch || l >= FROM.ice) && (!ch && l === FROM.ice || r() < .28) ? 2 + (r() * 5 | 0) : 0; return p;
}
// Gives the tiles their pictures along a way that is known to work: the tray never holds more than `most` on it
function deal(t, c, r, kinds, most, spread) {
  const load = c.on.map(l => l.length), gone = t.map(() => 0), kind = Array(t.length).fill(-1), way = [], hold = [], sets = t.length / 3; let started = 0, bag = []; const pick = () => { if (!bag.length) { bag = kinds.slice(); for (let i = bag.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [bag[i], bag[j]] = [bag[j], bag[i]] } } const i = bag.findIndex(k => !hold.some(h => h.k === k)); return i < 0 ? -1 : bag.splice(i, 1)[0] }; let last = -1;
  for (let n = 0; n < t.length; n++) {
    const open = t.map((_, i) => i).filter(i => !gone[i] && !load[i]), near = last >= 0 ? open.filter(i => c.on[i].includes(last)) : [], i = near.length && r() < .4 ? near[r() * near.length | 0] : open[r() * open.length | 0], size = hold.reduce((n, h) => n + h.n, 0);
    let h = null; if (started < sets && (!hold.length || size < most && r() < spread)) { const k = pick(); if (k >= 0) { h = {k, n: 0}; hold.push(h); started++ } } h ||= hold[r() * hold.length | 0]; if (!h) return null; if (h.n < 2 && size >= SLOTS - 1) { h = hold.find(q => q.n === 2); if (!h) return null }
    kind[i] = h.k; gone[i] = 1; for (const u of c.under[i]) load[u]--; way.push(i); last = i; if (++h.n === 3) hold.splice(hold.indexOf(h), 1);
  }
  return {kind, way};
}
export const works = (s, way) => { for (const i of way) { if (!take(s, i)) return false; if (s.tray.length >= SLOTS) return false } return won(s) };
const GOAL = [[.88, 1], [.45, .57], [.3, .38]];
export function make(l, ch) {
  const r = rng(l * 7919 + (ch ? 7000013 : 13));
  for (let a = 0; a < 3000; a++) {
    const p = plan(l, r, ch), t = pile(r, p); if (!t) continue; if (Math.abs(t.length - p.tiles) > 9) continue; const c = cover(t), n = Math.min(p.kinds, t.length / 3), pool = ICONS.map((_, i) => i), kinds = [];
    while (kinds.length < n) { const k = pool.splice(r() * pool.length | 0, 1)[0]; if (ALIKE.some(g => g.includes(k) && kinds.filter(q => g.includes(q)).length >= (n > 9 ? 2 : 1)) && pool.length > n - kinds.length) continue; kinds.push(k) }
    // the same pile with other pictures, looser or tighter, until it is as hard as it should be
    let spread = p.h ? .55 : .35, use = n; const [lo, hi] = GOAL[p.h];
    for (let b = 0; b < 14; b++) {
      const d = deal(t, c, r, kinds.slice(0, use), p.h ? 6 : l < 8 && !ch ? 4 : 5, spread); if (!d) continue; const hidden = t.map((_, i) => p.hidden && c.on[i].length && r() < p.hidden ? 1 : 0), ice = t.map(() => 0); for (let k = 0; k < (p.ice || 0); k++) ice[r() * t.length | 0] = 1;
      const G = () => game(t, d.kind, hidden, ice.slice(), c); while (!works(G(), d.way)) { const f = ice.map((x, i) => x ? i : -1).filter(i => i >= 0); if (!f.length) throw Error('way'); ice[f[r() * f.length | 0]] = 0 }
      if (p.ice && !ice.some(Boolean)) continue; if (p.hidden && !hidden.some(Boolean)) continue; const s = G(); let v = chance(s, l + 3, 60); if (v < lo - .1) { spread *= .82; if (use > 7) use--; continue } if (v > hi + .1) { spread = Math.min(.95, spread * 1.2); if (use < n) use++; continue }
      v = chance(s, l + 17, p.h ? 900 : 300); if (v < lo || v > hi) continue; return {layout: formatLayout(t), tiles: s.kind.map((k, i) => (hidden[i] ? '?' : '') + (ice[i] ? '*' : '') + ABC[k]).join(''), way: d.way.map(i => String.fromCharCode(i + 40)).join('')};
    }
  }
  throw Error('no level ' + l);
}
export const ways = line => [...line].map(c => c.charCodeAt(0) - 40);
const each = (what, list, data) => new Promise(done => { const out = {}, n = availableParallelism(); let next = 0, busy = n; const t = Date.now(); for (let k = 0; k < n; k++) { const w = new Worker(fileURLToPath(import.meta.url), {workerData: {what, data}}), go = () => next < list.length ? w.postMessage(list[next++]) : (w.terminate(), --busy || done(out)); w.on('message', ([l, v]) => { out[l] = v; if (next % 250 === 0) console.log(what, next, (Date.now() - t) / 1000 | 0, 's'); go() }); w.on('error', e => { throw e }); go() } });
if (!isMainThread && workerData?.what) parentPort.on('message', l => { const {what, data} = workerData; parentPort.postMessage([l, what === 'normal' ? make(l) : what === 'challenge' ? make(l, true) : chance(parse(data.lines[l], data.layouts), l + 9000, 300)]) });
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const read = f => readFileSync(here(f), 'utf8').trimEnd().split('\n'), all = n => Array.from({length: n}, (_, i) => i);
  if (process.argv[2] !== '--check') { const A = await each('normal', all(COUNT)), B = await each('challenge', all(CHALLENGE)), layouts = [], at = new Map(), put = o => { if (!at.has(o.layout)) { at.set(o.layout, layouts.length); layouts.push(o.layout) } return at.get(o.layout) + ';' + o.tiles };
    for (const [n, f, O] of [[COUNT, 'levels', A], [CHALLENGE, 'challenge', B]]) { writeFileSync(here(f + '.txt'), all(n).map(l => put(O[l])).join('\n') + '\n'); writeFileSync(here(f === 'levels' ? 'solutions.txt' : 'challenge-solutions.txt'), all(n).map(l => O[l].way).join('\n') + '\n') } writeFileSync(here('layouts.txt'), layouts.join('\n') + '\n') }
  const layouts = read('layouts.txt'); for (const [f, rank] of [['levels.txt', hard], ['challenge.txt', tough]]) { const lines = read(f), v = await each('check', all(lines.length), {lines, layouts}); for (const h of [0, 1, 2]) for (const [a, b] of [[0, 30], [30, 100], [100, 1000], [1000, 2000]]) { const w = all(lines.length).filter(l => rank(l) === h && l >= a && l < b).map(l => v[l]); if (w.length) console.log(f, ['normal', 'hard', 'super hard'][h], a, 'to', b, 'mean', (w.reduce((a, b) => a + b, 0) / w.length).toFixed(3), 'least', Math.min(...w).toFixed(3), 'most', Math.max(...w).toFixed(3)) } }
}
