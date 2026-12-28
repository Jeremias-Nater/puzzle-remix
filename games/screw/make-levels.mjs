// node make-levels.mjs   makes levels/*.txt and solutions.txt (all cores, some minutes). Don't run it again once the levels are out:
// players' progress goes by level number.   node make-levels.mjs fix   keeps every level that is as hard as plan.js wants, replaces the others in place.
// node make-levels.mjs challenge   makes only the challenge levels, the last file, and leaves the normal ones alone.
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads'; import {cpus} from 'node:os'; import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {ABC, CELL, TOUCH, ROOM, parse, begin, moves, move, freeHoles, won, solve, settle, isFree, covers, holeAt, drillSpot} from './rules.js';
import {COUNT, CHALLENGE, FILE, WINS, grade} from './plan.js';
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };

/* ---------- what a level should be like ---------- */
export function wish(l) {
  const g = grade(l), after = l > 0 && grade(l - 1) > 0, up = Math.min(1, l / 100), wave = after ? 0 : [0, .3, .6, .2, .8, .4, 1, .1, .7, 0][l % 10];
  if (l >= COUNT) { // challenge: as hard from start to end; the first 30 only with what normal levels up to 20 have shown
    const c = l - COUNT, early = c < 30, n = (early ? 6 : 6.5) + [0, 1, .4, 2, .8, 1.5, .2, 2.4, 1.2, 1.6][c % 10] * (early ? .7 : 1), W = n < 6.5 ? 5 : n < 8.5 ? 6 : 7; return {planks: Math.round(n), W, H: W + 2, empty: 2, shapes: early ? 3 : 4, extra: 9, wins: WINS[g]};
  }
  if (l < 10) return {planks: [1, 2, 2, 3, 3, 3, 4, 4, 5, 5][l], W: 5, H: l < 3 ? 6 : 7, empty: 2, shapes: l < 3 ? 1 : l < 6 ? 2 : 3, wins: [l < 6 ? 90 : 80, 100], extra: 1};
  const n = 5 + up * 2 + wave * 3 * (.4 + .6 * up) + g, W = n < 6.5 ? 5 : n < 8.5 ? 6 : 7;
  return {planks: Math.round(n), W, H: W + 2, empty: g ? 2 : l % 3 ? 2 : 3, shapes: l < 20 ? 3 : 4, extra: 9,
    wins: after ? [92, 100] : g ? WINS[g] : [WINS[0][0], 100 - Math.round(wave * up * 8)]};
}

/* ---------- one random level ---------- */
const SHAPES = [
  [[[0, 0], [1, 0]], [[0, 0], [2, 0]], [[0, 0], [2, 0]], [[0, 0], [3, 0]]],
  [[[0, 0], [1, 1]], [[0, 0], [2, 2]], [[0, 0], [4, 0]]],
  [[[0, 0], [2, 0], [2, 1]], [[0, 0], [2, 0], [2, 2]], [[0, 0], [1, 0], [1, 1]], [[0, 0], [1, 1], [2, 0]], [[0, 0], [2, 1]], [[0, 0], [3, 0], [3, 1]]],
  [[[0, 0], [0, 1], [2, 1], [2, 0]], [[0, 0], [2, 0], [1, 1], [0, 0]], [[0, 0], [2, 0], [0, 2], [0, 0]], [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], [[0, 0], [2, 0], [2, 1], [0, 1], [0, 0]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[[0, 0], [2, 0]], [[1, 0], [1, 1]]], [[[0, 1], [2, 1]], [[1, 0], [1, 2]]], [[[0, 0], [2, 0]], [[1, 0], [1, 2]]], [[0, 0], [3, 3]], [[0, 0], [1, 2], [2, 0]]]];
function make(w, r) {
  const {W, H} = w, pick = a => a[r() * a.length | 0], c = (x, y) => ABC[y * W + x], xy = q => [q % W, Math.floor(q / W)], board = {W, H}, planks = [], screws = new Set();
  const fake = p => parse(`0|${W}${H}|A|A|${p.path}:${p.holes.join('') || p.path[0]}`).planks[0], over = (p, q) => { const [x, y] = xy(q); return covers(p.P, {x: p.P.o[0], y: p.P.o[1], a: 0}, x * CELL, y * CELL, TOUCH) };
  for (let tries = 0; planks.length < w.planks; tries++) {
    if (tries > 260) return null;
    let g = pick(SHAPES.slice(0, w.shapes).flatMap((s, i) => i ? [pick(s), pick(s)] : [pick(s), pick(s), pick(s)])); if (typeof g[0][0] === 'number') g = [g];
    const f = r() * 8 | 0, all = g.map(p => p.map(([x, y]) => { if (f & 1) x = -x; if (f & 2) y = -y; return f & 4 ? [y, x] : [x, y] })), xs = all.flat().map(p => p[0]), ys = all.flat().map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w0 = Math.max(...xs) - x0, h0 = Math.max(...ys) - y0; if (w0 >= W || h0 >= H - 1) continue;
    const dx = (r() * (W - w0) | 0) - x0, dy = (r() * (H - h0 - (r() < .8 ? 1 : 0)) | 0) - y0, path = all.map(p => p.map(([x, y]) => c(x + dx, y + dy)).join('')).join(','), p = {path, holes: []}; if (planks.some(o => o.path === path)) continue; p.P = fake(p);
    const spots = [], bad = []; for (let q = 0; q < W * H; q++) if (over(p, q)) { const [x, y] = xy(q); (covers(p.P, {x: p.P.o[0], y: p.P.o[1], a: 0}, x * CELL, y * CELL, 5) ? spots : bad).push(q) }
    if (bad.some(q => screws.has(q))) continue; // would lie over a screw
    const shared = spots.filter(q => screws.has(q)); if (shared.length > 2 || planks.length && r() < .6 && !spots.concat(bad).some(q => planks.some(o => over(o, q)))) continue;
    const fits = q => planks.every(o => !over(o, q) || o.spots.includes(q)); let more = spots.filter(q => !screws.has(q) && fits(q)); const want = Math.max(shared.length ? 0 : 1, (r() < .75 ? 2 : r() < .75 ? 3 : 1) - shared.length), take = []; if (more.length < want) continue;
    for (let i = 0; i < want; i++) { const q = i ? pick(more) : more.reduce((a, b) => r() < .5 ? a : b); take.push(q); more = more.filter(x => x !== q) }
    for (const q of take) { screws.add(q); for (const o of planks) if (over(o, q) && !o.holes.includes(c(...xy(q)))) o.holes.push(c(...xy(q))) }
    for (const q of shared.concat(take)) p.holes.push(c(...xy(q))); for (const q of spots) if (!screws.has(q) && r() < .3) p.holes.push(c(...xy(q))); p.spots = spots; planks.push(p);
  }
  const free = [], under = []; for (let q = 0; q < W * H; q++) if (!screws.has(q)) (planks.some(o => over(o, q)) ? under : free).push(q); if (free.length < w.empty) return null;
  const empty = []; for (let i = 0; i < w.empty; i++) { const from = i && under.length && r() < .55 ? under : free; empty.push(...from.splice(r() * from.length | 0, 1)) }
  const cs = [...screws].map(q => c(...xy(q))), holes = cs.concat(empty.map(q => c(...xy(q)))).sort((a, b) => ABC.indexOf(a) - ABC.indexOf(b));
  return `${W}${H}|${holes.join('')}|${cs.join('')}|${planks.map(p => p.path + ':' + p.holes.join('')).join('.')}`;
}
// An attentive player, imitated: looks one move ahead, likes planks to fall and holes to come free, sometimes overlooks something,
// doesn't take the same screw twice in a row. Wins if all planks are off before nothing goes any more or it gets far too long.
// How often, of 100
function wins(L, par, r, n, more) {
  let good = 0, k = 0; const known = new Map(), look = s => { // every move from here: [position after it, screw, how good it looks]
    const id = s.occ + s.p.map(q => q ? q.k : '').join(';') + s.at; let a = known.get(id); if (a) return a; const planks = s.p.filter(q => q).length, free = freeHoles(L, s);
    a = moves(L, s).map(m => { const t = move(L, s, ...m), f = freeHoles(L, t), held = t.p.some(q => q && q.fit >> t.at[m[0]] & 1), was = s.p.some(q => q && q.fit >> s.at[m[0]] & 1);
      return [t, m[0], won(t) ? 1e9 : 3 * (planks - t.p.filter(q => q).length) + 1.2 * (f - free) + (was ? 1.5 : 0) - (held ? 1.5 : 0) - (f ? 0 : 6)] }); known.set(id, a); return a };
  for (; k < n; k++) {
    let s = L.first ||= begin(L), last = -1; const seen = new Set();
    for (let i = 0; !won(s) && i < par * 2 + 4; i++) {
      let best = null, top = -1e9; for (const m of look(s)) { if (m[1] === last) continue; const v = m[2] - (seen.has(m[0].occ) ? 2 : 0) + r() * 2.5; if (v > top) { top = v; best = m } }
      if (!best) break; [s, last] = best; seen.add(s.occ);
    }
    if (won(s)) good++;
    const far = {19: 25, 49: 16, 99: 12}[k], e = good / (k + 1) * 100; if (more && far && (e < more[0] - far || e > more[1] + far)) { k++; break } // clearly not what is wanted
  }
  return good / k * 100;
}
// counted again with new games, because the one that just fits was often only lucky
const holds = (l, L, r) => { const [a, b] = WINS[grade(l)], e = wins(L, L.screws.length, r, 500, WINS[grade(l)]); return e >= a && e <= b ? e : null };
const write = way => way.map(([a, h]) => ABC[a] + ABC[h]).join('');
function level({l, old}) {
  if (old) { const L = parse(old.line), e = holds(l, L, rng(l * 104729 + 5)), way = e !== null && solve(L, begin(L), 4000); if (way) return {l, miss: 0, line: old.line.replace(/^\d+/, way.length), way: write(way), wins: e, extra: way.length - L.screws.length} }
  const w = wish(l), r = rng(l * 7919 + (old ? 31 : 17)); let best = null, miss = 1e9, seen = 0;
  for (let t = 0; t < 400000; t++) {
    if (best && seen > 400) break;
    const text = make(w, r); if (!text) continue; const L = parse('0|' + text), s = begin(L);
    if (L.holes.length > 26 || s.p.some((q, i) => settle(L, s, i) !== q) || !drillSpot(L, s) || !freeHoles(L, s)) continue; seen++;
    let easy = wins(L, L.screws.length, r, 100, w.wins); const off = Math.max(0, w.wins[0] - easy, easy - w.wins[1]); if (off >= miss) continue; if (!off && (easy = holds(l, L, r)) === null) continue;
    const way = solve(L, s, 4000); if (!way || way.length - L.screws.length > w.extra) continue;
    miss = off; best = {line: way.length + '|' + text, way: write(way), wins: easy, extra: way.length - L.screws.length, seen}; if (!off) break;
  }
  return {l, miss, ...best};
}
if (!isMainThread) { parentPort.on('message', l => parentPort.postMessage(level(l))) }
else {
  const ALL = COUNT + CHALLENGE, fix = process.argv[2] === 'fix', add = process.argv[2] === 'challenge', read = f => readFileSync(new URL(f, import.meta.url), 'utf8').trim().split('\n'); let old = null;
  if (fix || add) { const ways = read('solutions.txt'); old = Array.from({length: (add ? COUNT : ALL) / FILE}, (_, f) => read(`levels/${f}.txt`)).flat().map((line, l) => ({line, way: ways[l]})) }
  const only = !fix && !add && process.argv[2]?.split('-').map(Number), list = []; for (let l = only ? only[0] : add ? COUNT : 0; l < (only ? only[1] : ALL); l++) list.push(l);
  const out = [], t0 = Date.now(); let next = 0;
  await Promise.all(cpus().map(() => new Promise(done => { const k = new Worker(new URL(import.meta.url)); const go = () => { if (next < list.length) { const l = list[next++]; k.postMessage({l, old: old?.[l]}) } else { k.terminate(); done() } }; k.on('error', e => { throw e }); k.on('message', x => { out[x.l] = x; if (Object.keys(out).length % 250 === 0) console.log(Object.keys(out).length, (Date.now() - t0) / 1000 | 0, 's'); go() }); go() })));
  if (only) for (const x of out) x && console.log(x.l, 'g' + grade(x.l), 'miss', x.miss?.toFixed(2), 'wins', x.wins, 'seen', x.seen, 'extra', x.extra, x.line);
  if (out.filter(x => x).some(x => !x.line)) throw Error('no level for ' + out.filter(x => x && !x.line).map(x => x.l));
  if (new Set(out.filter(x => x).map(x => x.line)).size !== list.length) throw Error('the same level twice');
  if (!only) { mkdirSync(new URL('levels', import.meta.url), {recursive: true}); for (let f = 0; f * FILE < ALL; f++) if (!add || f * FILE >= COUNT) writeFileSync(new URL(`levels/${f}.txt`, import.meta.url), out.slice(f * FILE, f * FILE + FILE).map(x => x.line).join('\n') + '\n'); writeFileSync(new URL('solutions.txt', import.meta.url), (add ? [...old, ...out.slice(COUNT)] : out).map(x => x.way).join('\n') + '\n') }
  const all = out.filter(x => x); for (const g of [0, 1, 2]) { const a = all.filter(x => grade(x.l) === g), m = f => (a.reduce((s, x) => s + f(x), 0) / a.length).toFixed(2); if (a.length) console.log('grade', g, 'levels', a.length, 'moves', m(x => +x.line.split('|')[0]), 'wins', m(x => x.wins), 'from', Math.min(...a.map(x => x.wins)), 'extra', m(x => x.extra), 'highest', Math.max(...a.map(x => x.wins)), 'new', a.filter(x => old?.[x.l] && x.line !== old[x.l].line).length, 'missed', a.filter(x => x.miss > 3).length) }
  console.log((Date.now() - t0) / 1000 | 0, 's');
}
