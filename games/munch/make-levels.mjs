// Makes levels.txt, and solutions.txt for the tests. The same code gives the same levels. Usage: node make-levels.mjs [level ...]
// With level numbers (from 0) it makes only those again; levels that are out keep their places.
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {readFileSync, writeFileSync} from 'node:fs'; import {cpus} from 'node:os';
import {COUNT, SHAPES, size, SIDES, parse, format, grid, fits, solve} from './rules.js';
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };

// drawn by hand: one gummy, one monster; then two; then one in the way of the other
const FIRST = ['3x4;;b5@1,2;t02b;0', '4x5;;a1@1,3 b2@0,1;t12a r12b;60', '4x5;;c5@1,3 a1@1,1 a0@3,4;t12c l02a;60'];
const STEPS = [[8, 4, 5, 3], [18, 5, 5, 3], [35, 5, 6, 4], [70, 5, 7, 4], [150, 6, 7, 5], [300, 6, 8, 6], [550, 7, 8, 7], [COUNT, 7, 9, 8]]; // up to level, columns, rows, colours
const NEW = {way: 10, ice: 22, wall: 34, inner: 46, sleep: 64, cookie: 84, rainbow: 109, crumb: 139}; // the first level of each new thing
const WEIGHT = [3, 6, 6, 4, 4, 4, 5, 5, 5, 5, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, .5, .7, .7];

function plan(l) {
  const r = rng(l * 31 + 7), step = STEPS.findIndex(s => l < s[0]), ease = l % 10 === 4 ? 1 : 0, [, c, rows, n] = STEPS[Math.max(0, step - ease)], p = l / COUNT, use = {};
  const known = Object.keys(NEW).filter(k => NEW[k] < l), fresh = Object.keys(NEW).find(k => l >= NEW[k] && l < NEW[k] + 3);
  if (fresh) use[fresh] = true; else if (l > 12) for (let k = 0; k < 1 + (r() < .3 + p) + (r() < p * .6); k++) use[known[r() * known.length | 0]] = true;
  const hard = l > 15 && l % 10 === 9;
  return {c, r: rows, n, use, free: Math.max(.29, .5 - .27 * Math.sqrt(p * 1.6)) + (ease ? .05 : 0), want: hard ? 1 : ease ? .15 : Math.min(.85, .2 + .6 * p + r() * .2)};
}
function random(o, r) {
  const s = {c: o.c, r: o.r, secs: 0, walls: [], gums: [], mons: [], eaten: 0}, int = n => r() * n | 0, colors = [...'abcdefgh'].sort(() => r() - .5).slice(0, o.n);
  const wall = w => { if (!s.walls.some(v => v[0] === w[0] && v[1] === w[1])) s.walls.push(w) };
  if (o.use.wall) { const even = r() < .7; for (let k = 1 + int(3); k; k--) { const x = int(o.c), y = int(o.r); wall([x, y]); if (even) wall([o.c - 1 - x, y]) } } // mostly the same left and right
  if (o.use.crumb) for (let k = 1 + int(3); k; k--) wall([int(o.c), int(o.r), 1 + int(6)]);
  const total = WEIGHT.reduce((a, b) => a + b); let free = o.c * o.r - s.walls.length; const goal = free * o.free;
  for (let t = 0; t < 400 && free > goal; t++) {
    let k = r() * total, shape = 0; while ((k -= WEIGHT[shape]) > 0) shape++; if (SHAPES[shape].length > free - goal + 2) continue; const [w, h] = size(shape); if (w > o.c || h > o.r) continue;
    const g = {color: colors[s.gums.length < o.n ? s.gums.length : int(o.n)], shape, x: int(o.c - w + 1), y: int(o.r - h + 1), way: '', ice: 0, inner: '', gone: false}; s.gums.push(g);
    if (!fits(s, grid({...s, gums: s.gums.slice(0, -1)}), s.gums.length - 1, g.x, g.y)) { s.gums.pop(); continue } free -= SHAPES[shape].length;
  }
  const all = s.gums.length; if (all < Math.max(3, o.n)) return null;
  if (o.use.cookie) for (let k = 1 + int(2); k; k--) s.gums[int(all)].color = 'x';
  if (o.use.rainbow) for (let k = 1 + int(2); k; k--) { const g = s.gums[int(all)]; if (g.color !== 'x') g.color = 'w' }
  const food = s.gums.map((g, i) => i).filter(i => s.gums[i].color !== 'x'), N = food.length; if (N < 3) return null;
  const some = n => food.slice().sort(() => r() - .5).slice(0, n);
  if (o.use.way) for (const i of some(1 + int(N * .4))) { const [w, h] = size(s.gums[i].shape); s.gums[i].way = w > h ? '-' : h > w ? '|' : r() < .5 ? '-' : '|' }
  if (o.use.inner) for (const i of some(1 + int(N * .3))) { const d = colors.filter(x => x !== s.gums[i].color); if (SHAPES[s.gums[i].shape].length > 1 && s.gums[i].color !== 'w') s.gums[i].inner = d[int(d.length)] }
  for (const w of s.walls) if (w[2] > N - 2) return null;
  const meals = N + s.gums.filter(g => g.inner).length;
  if (o.use.ice) for (const i of some(1 + int(N * .3))) s.gums[i].ice = 1 + int(Math.min(9, meals - 2));
  // a monster for every colour, wide enough for all its gummies
  for (const c of colors) {
    const mine = s.gums.filter(g => g.color === c || g.inner === c); if (!mine.length) continue;
    const need = f => Math.max(0, ...mine.filter(g => !g.way || (g.way === '|') === f).map(g => size(g.shape)[f ? 0 : 1]));
    const flats = mine.some(g => g.way === '|') ? mine.some(g => g.way === '-') ? [true, false] : [true] : mine.some(g => g.way === '-') ? [false] : [r() < o.c / (o.c + o.r)]; if (r() < .12 && flats.length < 2) flats.push(!flats[0]);
    for (const flat of flats) {
      const len = Math.max(1, need(flat)) + (r() < .2), whole = flat ? o.c : o.r; let ok = false;
      for (let t = 0; t < 12 && !ok; t++) {
        const m = {side: flat ? r() < .5 ? 't' : 'b' : r() < .5 ? 'l' : 'r', at: int(whole - len + 1), len, color: c, sleep: 0};
        const beside = [m.side === 'l' ? 0 : o.c - 1, m.side === 't' ? 0 : o.r - 1], shut = s.walls.some(w => !w[2] && (flat ? w[1] === beside[1] && w[0] >= m.at && w[0] < m.at + len : w[0] === beside[0] && w[1] >= m.at && w[1] < m.at + len));
        if (len <= whole && !shut && !s.mons.some(q => q.side === m.side && m.at < q.at + q.len && q.at < m.at + len)) { s.mons.push(m); ok = true }
      }
      if (!ok) return null;
    }
  }
  if (!s.mons.length) return null;
  if (o.use.sleep) for (let k = 1 + (r() < .4); k; k--) s.mons[int(s.mons.length)].sleep = 1 + int(Math.min(8, meals - 2));
  return s;
}
const used = (s, u) => (!u.way || s.gums.some(g => g.way)) && (!u.ice || s.gums.some(g => g.ice)) && (!u.inner || s.gums.some(g => g.inner)) && (!u.sleep || s.mons.some(m => m.sleep)) && (!u.wall || s.walls.some(w => !w[2])) && (!u.crumb || s.walls.some(w => w[2])) && (!u.cookie || s.gums.some(g => g.color === 'x')) && (!u.rainbow || s.gums.some(g => g.color === 'w'));
function make(l) {
  if (FIRST[l]) return [FIRST[l], solve(parse(FIRST[l]))];
  const o = plan(l), r = rng(l * 7919 + 13), found = [], more = l >= 200 && l % 10 === 9, K = more ? 45 : 10; // the hard ones are picked from more
  for (let t = 0; found.length < K && (t < (more ? 4000 : 700) || !found.length); t++) {
    const s = random(o, r); if (!s || !used(s, o.use)) continue; const w = solve(s, 1000); if (!w) continue;
    const slides = w.filter(m => !m[3]).length; let last = -1, changes = 0; for (const m of w) { if (m[0] !== last) changes++; last = m[0] }
    if (l > 8 && slides < 2 || slides > 5 + l / 20) continue; found.push({s, w, hard: slides * 2 + changes * .5});
  }
  if (!found.length) throw Error('no level ' + l);
  const {s, w} = found.sort((a, b) => a.hard - b.hard)[Math.round((found.length - 1) * o.want)];
  const slides = w.filter(m => !m[3]).length; s.secs = Math.min(240, Math.ceil((25 + 4 * w.length + 5 * slides) / 5) * 5);
  return [format(s), w];
}
if (isMainThread) {
  const only = process.argv.slice(2).map(Number), n = cpus().length, todo = only.length ? only : Array.from({length: COUNT}, (_, l) => l), old = f => only.length ? readFileSync(new URL(f, import.meta.url), 'utf8').trim().split('\n') : [], levels = old('levels.txt'), ways = old('solutions.txt');
  await Promise.all(Array.from({length: n}, (_, w) => new Promise((ok, no) => new Worker(new URL(import.meta.url), {workerData: todo.filter((_, k) => k % n === w)}).on('message', ([l, [line, way]]) => { levels[l] = line; ways[l] = way.map(m => m.slice(0, 3).join() + (m[3] ? '!' : '')).join(' ') }).on('error', no).on('exit', ok))));
  writeFileSync(new URL('levels.txt', import.meta.url), levels.join('\n') + '\n');
  writeFileSync(new URL('solutions.txt', import.meta.url), ways.join('\n') + '\n');
} else for (const l of workerData) parentPort.postMessage([l, make(l)]);
