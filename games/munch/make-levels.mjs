// Makes levels.txt, and solutions.txt for the tests. The same code gives the same levels. Usage: node make-levels.mjs [--times] [level ...]
// With level numbers (from 0) it makes only those again; levels that are out keep their places.
// --challenge makes the challenge levels (challenge.txt, challenge-solutions.txt) instead; it comes first.
// --times keeps the levels and only sets the seconds, by the simulated player in player.mjs.
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {existsSync, readFileSync, writeFileSync} from 'node:fs'; import {cpus} from 'node:os';
import {COUNT, CHALLENGE, NEW, LATE, hard, tough, SHAPES, size, SIDES, parse, format, grid, fits, solve} from './rules.js';
import {rng, times} from './player.mjs';

// drawn by hand: one gummy, one monster; then two; then one in the way of the other
const FIRST = ['3x4;;b5@1,2;t02b;0', '4x5;;a1@1,3 b2@0,1;t12a r12b;60', '4x5;;c5@1,3 a1@1,1 a0@3,4;t12c l02a;60'];
const STEPS = [[8, 4, 5, 3], [18, 5, 5, 3], [35, 5, 6, 4], [70, 5, 7, 4], [100, 6, 7, 5]]; // up to level, columns, rows, colours
const LATER = [[5, 7, 4], [6, 7, 5], [6, 8, 5], [6, 7, 5], [5, 8, 5], [6, 8, 6], [7, 7, 5]], HARD = [[5, 7, 5], [6, 7, 5], [6, 8, 6], [7, 8, 6]], SUPER = [[6, 8, 6], [7, 8, 7], [7, 9, 7]]; // from level 100 on normal levels vary, but stay as hard as they are
const TOUGH = [[6, 7, 5], [6, 8, 5], [6, 8, 6], [7, 7, 6], [7, 8, 6], [5, 8, 5]], TOUGHER = [[6, 8, 6], [7, 8, 7], [7, 9, 7], [7, 8, 6]]; // the challenge levels: equally hard from the first to the last
const C = 1e5, rank = l => l < C ? hard(l) : tough(l - C); // in here challenge level l is level C + l
const WEIGHT = [3, 6, 6, 4, 4, 4, 5, 5, 5, 5, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, .5, .7, .7];

// from level 1000 on many boards have a form of their own: the walls of the left half, the right half is the same
const FORMS = [
  (c, r) => [[0, 0], [0, r - 1]], // corners cut
  (c, r) => [[0, 0], [1, 0], [0, 1]], // a roof
  (c, r) => [[0, r - 1], [1, r - 1], [0, r - 2]], // a bowl
  (c, r) => [[0, r >> 1], [0, (r - 1) >> 1]], // a waist
  (c, r) => [[(c - 1) >> 1, r >> 1], [(c - 1) >> 1, (r - 1) >> 1]], // a hole in the middle
  (c, r) => [[1, 1], [1, r - 2]], // four posts
  c => [[(c - 1) >> 1, 0], [(c - 1) >> 1, 1]], // a heart
  (c, r) => [[0, 0], [0, 1], [0, r - 1], [0, r - 2]]]; // a cross
const AGAIN = {1128: 1, 1576: 1, [C + 339]: 2}, seed = l => l * 31 + 7 + (AGAIN[l] || 0) * 1e7; // their first plan had no short level
function plan(l) {
  if (l >= C) return challenge(l);
  const r = rng(seed(l)), h = hard(l), easy = l >= 20 && l % 10 === 0, use = {};
  const [c, rows, n] = h === 2 ? SUPER[Math.min(2, l / 150 | 0)] : h ? HARD[Math.min(3, l / 60 | 0)] : l < 100 ? STEPS.find(s => l < s[0]).slice(1) : easy ? [5, 7, 4] : LATER[r() * LATER.length | 0];
  const form = l >= 1000 && r() < .4 ? 1 + (r() * FORMS.length | 0) : 0;
  const known = Object.keys(NEW).filter(k => NEW[k] < l), fresh = Object.keys(NEW).find(k => l >= NEW[k] && l < NEW[k] + 3), p = Math.min(1, l / 300);
  if (fresh) use[fresh] = true; else if (l > 12) for (let k = 0; k < 1 + (r() < .3 + p * .4); k++) use[known[r() * known.length | 0]] = true;
  // how many slides that don't end in a bite: the measure for how much there is to think about
  const slides = h === 2 ? [Math.min(13, 9 + l / 60 | 0), 20] : h ? [Math.min(9, 5 + l / 25 | 0), 12] : easy ? [1, 2] : l < 100 ? [1 + l / 40 | 0, 2 + l / 40 | 0] : r() < .5 ? [3, 3] : [4, 4];
  if (form) { delete use.cookie; use.wall = true }
  return {c, r: rows, n, use, form, slides, free: h ? .3 : easy ? .46 : Math.max(.34, .5 - l / 600)};
}
function challenge(l) {
  const r = rng(seed(l)), n = l - C, h = tough(n), use = {}, sizes = h === 2 ? TOUGHER : TOUGH, [c, rows, colors] = sizes[r() * sizes.length | 0];
  const known = Object.keys(LATE).filter(k => LATE[k] < n || !LATE[k]), fresh = Object.keys(LATE).find(k => LATE[k] && n >= LATE[k] && n < LATE[k] + 3);
  if (fresh) use[fresh] = true; else if (n < 30) use.way = r() < .5; else for (let k = r() < .15 ? 0 : 1 + (r() < .6); k; k--) use[known[r() * known.length | 0]] = true;
  const form = !fresh && n > LATE.wall + 2 && r() < .3 ? 1 + (r() * FORMS.length | 0) : 0; if (form) { delete use.cookie; use.wall = true }
  return {c, r: rows, n: colors, use, form, slides: h === 2 ? [12, 20] : [8, 12], free: .3};
}
function random(o, r) {
  const s = {c: o.c, r: o.r, secs: 0, walls: [], gums: [], mons: [], eaten: 0}, int = n => r() * n | 0, colors = [...'abcdefgh'].sort(() => r() - .5).slice(0, o.n);
  const wall = w => { if (!s.walls.some(v => v[0] === w[0] && v[1] === w[1])) s.walls.push(w) };
  if (o.form) for (const [x, y] of FORMS[o.form - 1](o.c, o.r)) { wall([x, y]); wall([o.c - 1 - x, y]) }
  else if (o.use.wall) { const even = r() < .7; for (let k = 1 + int(3); k; k--) { const x = int(o.c), y = int(o.r); wall([x, y]); if (even) wall([o.c - 1 - x, y]) } } // mostly the same left and right
  const total = WEIGHT.reduce((a, b) => a + b); let free = o.c * o.r - s.walls.length; const goal = free * o.free;
  for (let t = 0; t < 400 && free > goal; t++) {
    let k = r() * total, shape = 0; while ((k -= WEIGHT[shape]) > 0) shape++; if (SHAPES[shape].length > free - goal + 2) continue; const [w, h] = size(shape); if (w > o.c || h > o.r) continue;
    const g = {color: colors[s.gums.length < o.n ? s.gums.length : int(o.n)], shape, x: int(o.c - w + 1), y: int(o.r - h + 1), way: '', ice: 0, inner: '', gone: false}; s.gums.push(g);
    if (!fits(s, grid({...s, gums: s.gums.slice(0, -1)}), s.gums.length - 1, g.x, g.y)) { s.gums.pop(); continue } free -= SHAPES[shape].length;
  }
  const all = s.gums.length; if (all < Math.max(3, o.n)) return null;
  if (o.use.cookie) for (let k = 1 + int(2); k; k--) s.gums[int(all)].color = 'x';
  const food = s.gums.map((g, i) => i).filter(i => s.gums[i].color !== 'x'), N = food.length; if (N < 3) return null;
  const some = n => food.slice().sort(() => r() - .5).slice(0, n);
  if (o.use.way) for (const i of some(1 + int(N * .4))) { const [w, h] = size(s.gums[i].shape); s.gums[i].way = w > h ? '-' : h > w ? '|' : r() < .5 ? '-' : '|' }
  if (o.use.inner) for (const i of some(1 + int(N * .3))) { const d = colors.filter(x => x !== s.gums[i].color); if (SHAPES[s.gums[i].shape].length > 1) s.gums[i].inner = d[int(d.length)] }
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
        const beside = [m.side === 'l' ? 0 : o.c - 1, m.side === 't' ? 0 : o.r - 1], shut = s.walls.some(w => (flat ? w[1] === beside[1] && w[0] >= m.at && w[0] < m.at + len : w[0] === beside[0] && w[1] >= m.at && w[1] < m.at + len));
        if (len <= whole && !shut && !s.mons.some(q => q.side === m.side && m.at < q.at + q.len && q.at < m.at + len)) { s.mons.push(m); ok = true }
      }
      if (!ok) return null;
    }
  }
  if (!s.mons.length) return null;
  if (o.use.sleep) for (let k = 1 + (r() < .4); k; k--) s.mons[int(s.mons.length)].sleep = 1 + int(Math.min(8, meals - 2));
  return s;
}
const used = (s, u) => (!u.way || s.gums.some(g => g.way)) && (!u.ice || s.gums.some(g => g.ice)) && (!u.inner || s.gums.some(g => g.inner)) && (!u.sleep || s.mons.some(m => m.sleep)) && (!u.wall || s.walls.length) && (!u.cookie || s.gums.some(g => g.color === 'x'));
function make(l) {
  if (FIRST[l]) return [FIRST[l], solve(parse(FIRST[l]))];
  const o = plan(l), r = rng(l * 7919 + 13), [lo, hi] = o.slides, most = rank(l) ? l < C ? 1e9 : 180 : 130; let best = null; // most: seconds; normal levels stay short, challenge levels under 3 minutes
  for (let t = 0; t < (rank(l) > 1 || l >= C ? 4000 : 1500) || !best ; t++) {
    const s = random(o, r); if (!s || !used(s, o.use)) continue; const w = solve(s, 1500); if (!w) continue;
    const n = w.filter(m => !m[3]).length; let off = n < lo ? lo - n : n > hi ? n - hi : 0; let deep = 0, k = 0; for (const m of w) { k = m[3] ? 0 : k + 1; deep = Math.max(deep, k) } if (!rank(l) && deep > 3) continue;
    if (!off) { s.secs = seconds(s, l); if (s.secs > most) off = 1 }
    if (!best || off < best.off) best = {s, w, off}; if (!off) break;
  }
  best.s.secs ||= seconds(best.s, l); return [format(best.s), best.w];
}
// time for the share of simulated players that should win at the first try: 90 % of them, half of them on a hard level, 36 % on a super hard one
function seconds(s, l) {
  if (l < 3) return s.secs; const n = l >= C ? 120 : hard(l) ? 100 : 60, share = l < 19 ? .97 : [.9, .5, .36][rank(l)];
  return Math.max(30, Math.ceil(times(s, l, n)[Math.round((n - 1) * share)] / 5) * 5);
}
if (isMainThread) {
  const args = process.argv.slice(2), second = args[0] === '--challenge' && !!args.shift(), clock = args[0] === '--times' && !!args.shift(), only = args.map(Number), n = cpus().length, from = second ? C : 0, files = (second ? ['challenge.txt', 'challenge-solutions.txt'] : ['levels.txt', 'solutions.txt']).map(f => new URL(f, import.meta.url));
  const todo = only.length ? only : Array.from({length: second ? CHALLENGE : COUNT}, (_, l) => l), [levels, ways] = files.map(f => (only.length || clock) && existsSync(f) ? readFileSync(f, 'utf8').trim().split('\n') : []);
  await Promise.all(Array.from({length: n}, (_, w) => new Promise((ok, no) => new Worker(new URL(import.meta.url), {workerData: todo.filter((_, k) => k % n === w).map(l => [from + l, clock && levels[l]])}).on('message', ([l, [line, way]]) => { levels[l - from] = line; if (way) ways[l - from] = way.map(m => m.slice(0, 3).join() + (m[3] ? '!' : '')).join(' ') }).on('error', no).on('exit', ok))));
  [levels, ways].forEach((a, k) => writeFileSync(files[k], a.join('\n') + '\n'));
} else for (const [l, line] of workerData) { if (!line) { parentPort.postMessage([l, make(l)]); continue } const s = parse(line); s.secs = seconds(s, l); parentPort.postMessage([l, [format(s)]]) }
