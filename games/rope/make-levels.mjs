// Makes levels.txt, and solutions.txt for the tests; with --challenge in front challenge.txt and challenge-solutions.txt. node make-levels.mjs [level ...]: only these again (from 0). --more: only those that are missing. --check: plays them again. --clock: only sets the seconds again
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads'; import {readFileSync, writeFileSync, existsSync} from 'node:fs'; import {cpus} from 'node:os';
import {COUNT, TOUGH, parse, format, start, clone, rest, place, take, won, slotAt} from './rules.js'; import {rope, copy, settle, crossings} from './ropes.js'; import {rng, run, share} from './bot.mjs';
export const hard = (l, tough) => tough ? l % 10 === 9 ? 2 : 1 : l < 15 || l % 10 < 9 ? 0 : l % 50 === 49 ? 2 : 1;
export const NEW = {bolt: 7, shut: 14, lock: 24, three: 36, ice: 50}, LATER = {bolt: -3, shut: -3, lock: 30, three: 40, ice: 50}; // the first level of each new thing; the same for the challenge levels
//             up to level, columns, rows, ropes, moves to untangle
const STEPS = [[1, 3, 3, 2, 1], [2, 3, 4, 2, 2], [4, 3, 4, 3, 3], [8, 4, 4, 4, 5], [15, 4, 5, 5, 7], [30, 4, 5, 6, 9], [50, 4, 6, 7, 11], [75, 4, 6, 7, 13], [100, 5, 6, 8, 14], [1e9, 5, 6, 8, 15]];
export function plan(l, tough, salt = 0) {
  const r = rng(l * 97 + 13 + salt * 1e6 + (tough ? 5e5 : 0)), h = hard(l, tough), first = tough ? LATER : NEW, ease = !tough && l > 15 && l % 10 === 0 ? 1 : 0; let [, c, rows, n, k] = STEPS[Math.max(0, STEPS.findIndex(s => (tough ? 200 : l) < s[0]) - ease)];
  if (tough || l >= 90 && !ease) { [c, rows, n, k] = [[4, 6, 8, 14], [5, 5, 8, 14], [5, 6, 8, 15], [4, 7, 8, 15], [5, 6, 9, 15], [5, 7, 9, 16]][r() * 6 | 0] } if (h && !tough || tough && h > 1) { k += 3; if (n < 9) n++; if (l < 40) rows = Math.min(6, rows + 1) }
  const known = Object.keys(NEW).filter(x => l >= first[x] + 4), fresh = Object.keys(NEW).find(x => l >= first[x] && l < first[x] + 4), use = {}; if (fresh) use[fresh] = 1;
  if (known.length) for (let i = 0; i < 1 + (r() < .6) + (l > 100 && r() < .4); i++) use[known[r() * known.length | 0]] = 1; 
  const least = tough || h ? 8 : Math.min(7, k * .6), most = tough || h ? 18 : Math.min(13, 4 + k * .8); // moves of the simulated player
  return {l, tough, c, rows, n, k, use, h, least, most};
}
const near = (a, b, c) => { const dx = Math.abs(a % c - b % c), dy = Math.abs((a / c | 0) - (b / c | 0)); return dx + dy > 0 && dx < 2 && dy < 2 };
// no rope lies over a pin: it would be hard to see what belongs to what
const clear = ropes => !ropes.some(o => ropes.some(u => o !== u && u.pins.some(q => { for (let i = 0; i < o.n * 3; i += 3) if ((o.p[i] - q.x) ** 2 + (o.p[i + 1] - q.y) ** 2 < .1 ** 2) return true })));
// a board without a tangle, then moves that tie it up
function build(p, r) {
  const {c, rows, n, k, use} = p, all = [...Array(c * rows).keys()], pick = l => l[r() * l.length | 0], used = new Set(), ropes = [], extra = n + 1 + (n > 4 ? 1 : 0), color = [...Array(10).keys()].sort(() => r() - .5);
  const line = (a, b) => [a % c, a / c | 0, b % c, b / c | 0], cut = (a, b) => ropes.some(o => o.at.slice(1).some((q, i) => { const [x, y, u, v] = line(a, b), [s, t, e, f] = line(o.at[i], q); return x + u === s + e && y + v === t + f }));
  for (let t = 0; t < 200 && ropes.length < Math.min(10, extra); t++) { const a = pick(all), m = [a], need = use.three && ropes.length < 2 ? 3 : 2; if (used.has(a)) continue; while (m.length < need) { const l = all.filter(s => !used.has(s) && !m.includes(s) && near(m.at(-1), s, c) && !cut(m.at(-1), s)); if (!l.length) break; m.push(pick(l)) } if (m.length < need) continue; if (c * rows - used.size - need < 4) break; const o = rope(m.map(s => [s % c, s / c | 0]), color[ropes.length]); o.at = m; o.pins.forEach((q, i) => { q.s = m[i] }); m.forEach(s => used.add(s)); ropes.push(o) }
  if (ropes.length < 2) return null; settle(ropes); if (crossings(ropes).length) return null; let last = null;
  for (let t = 0; t < k + 7; t++) {
    if (t >= k && clear(ropes)) break;
    const idle = ropes.filter(o => o !== last && !(o.cut)), o = pick(idle.length && r() < .75 ? idle : ropes.filter(o => o !== last)), i = r() * o.pins.length | 0, q = o.pins[i], others = o.pins.filter((_, j) => Math.abs(j - i) === 1); let best = -1, top = -1e9;
    for (const s of all) { if (used.has(s)) continue; let v = r() * 1.6; const [x, y] = [s % c, s / c | 0];
      if (ropes.some(u => { for (let j = 3; j < u.n * 3; j += 3) if ((u.p[j] - x) ** 2 + (u.p[j + 1] - y) ** 2 < .07) return true })) v -= 4; // where no rope lies over the slot, and the new line meets no pin
      for (const e of others) for (const u of ropes) for (const g of u.pins) if (u !== o) { const dx = x - e.x, dy = y - e.y, f = ((g.x - e.x) * dx + (g.y - e.y) * dy) / (dx * dx + dy * dy); if (f > 0 && f < 1 && (g.x - e.x - dx * f) ** 2 + (g.y - e.y - dy * f) ** 2 < .06) v -= 4 }
      for (const e of others) for (const u of ropes) if (u !== o) for (let j = 0; j < u.n - 1; j += 2) { const a = j * 3, b = Math.min(u.n - 1, j + 2) * 3, P = u.p, d = (x - e.x) * (P[b + 1] - P[a + 1]) - (y - e.y) * (P[b] - P[a]); if (!d) continue; const f = ((P[a] - e.x) * (P[b + 1] - P[a + 1]) - (P[a + 1] - e.y) * (P[b] - P[a])) / d, g = ((P[a] - e.x) * (y - e.y) - (P[a + 1] - e.y) * (x - e.x)) / d; if (f > 0 && f < 1 && g > 0 && g < 1) v += v < 3 ? 1 : .2 } if (v > top) { top = v; best = s } }
    if (best < 0) return null; used.delete(q.s); used.add(best); q.s = best; q.to = [best % c, best / c | 0]; settle(ropes); last = o; o.cut = true;
  }
  // ropes that nothing touches would leave at once
  for (;;) { const x = crossings(ropes), tied = new Set(x.flatMap(q => [ropes[q[0]], ropes[q[1]]])), l = ropes.filter(o => !tied.has(o)); if (!l.length) break; for (const o of l) ropes.splice(ropes.indexOf(o), 1); if (!ropes.length) return null; settle(ropes) }
  const w = start({w: c, h: rows, time: 0, closed: [], ropes}); if (ropes.length < Math.min(n, 4) || ropes.length < n - 1) return null;

  return {w};
}
// plays the known way; returns the moves that were needed and when each rope moved first and left, or null if it doesn't win
export function follow(w, way) {
  const need = [], first = {}, gone = {}; for (const r of rest(w)) gone[r.id] = 0;
  for (const [id, k, s] of way) { const r = w.ropes[id]; if (won(w)) break; if (!w.left.includes(r)) continue; if (r.pins[k].bolt || w.closed.includes(s) || r.ice > w.gone || r.lock >= 0 && w.left.some(q => q.id === r.lock) || w.left.some(q => q.pins.some(e => e.s === s))) return null; need.push([id, k, s]); first[id] ??= need.length; place(w, r, k, s); for (const q of rest(w)) gone[q.id] = need.length }
  return won(w) ? {need, first, gone} : null;
}
function add(p, w, way, info, r) { // things that make it harder, only where the known way isn't disturbed
  const {use} = p, pick = l => l.splice(r() * l.length | 0, 1)[0], moved = new Set(way.map(m => m[0] + '.' + m[1])), goals = new Set(way.map(m => m[2])), ids = w.ropes.map((_, i) => i);
  if (use.bolt) { const l = w.ropes.flatMap((o, i) => o.pins.map((_, k) => [i, k])).filter(([i, k]) => !moved.has(i + '.' + k)); for (let n = 1 + (r() * 3 | 0); n-- && l.length;) { const [i, k] = pick(l); w.ropes[i].pins[k].bolt = true } if (!w.ropes.some(o => o.pins.some(q => q.bolt))) return false }
  if (use.shut) { const l = [...Array(w.w * w.h).keys()].filter(s => !goals.has(s) && !w.ropes.some(o => o.pins.some(q => q.s === s))), open = w.w * w.h - w.ropes.reduce((a, o) => a + o.pins.length, 0); for (let n = Math.min(open - 4, 2 + (r() * 4 | 0)); n-- > 0 && l.length;) w.closed.push(pick(l)); if (!w.closed.length) return false; w.closed.sort((a, b) => a - b) }
  if (use.lock) { const l = ids.flatMap(a => ids.filter(b => a !== b && info.gone[b] < (info.first[a] ?? 1e9) && info.gone[b] < info.gone[a]).map(b => [a, b])); if (!l.length) return false; const [a, b] = pick(l); w.ropes[a].lock = b }
  if (use.ice) { const l = ids.filter(a => w.ropes[a].lock < 0).map(a => [a, ids.filter(b => info.gone[b] < Math.min(info.first[a] ?? 1e9, info.gone[a])).length]).filter(x => x[1] > 0); if (!l.length) return false; for (let n = 1 + (r() < .4); n-- && l.length;) { const [a, m] = pick(l); w.ropes[a].ice = Math.min(m, 1 + (r() * 4 | 0)) } }
  return true;
}
const GAMES = 6, AIM = [.93, .5, .32];
export function limit(times, h) { let t = 20; while (share(times, t) < AIM[h] && t < 400) t += h ? 1 : 5; return t }
export function make(l, tough) {
  let more = 0; // moves more or less than planned, when the tangles turn out too easy or too hard
  for (let t = 0; t < 400; t++) {
    const p = plan(l, tough, t / 60 | 0), r = rng(l * 7919 + 5 + t * 1e7 + (tough ? 77 : 0)), b = (p.k = Math.max(p.n - 2, Math.round(p.k + more)), build(p, r)); if (!b) continue; if (p.use.three && !b.w.ropes.some(o => o.pins.length > 2)) continue;
    const q = rng(l + 99 + t), mean = l => l.reduce((a, g) => a + (g ? g.way.length : p.most), 0) / l.length; let plain = parse(format(b.w)), known = run(plain, q, 45)?.way; if (!known || known.length < p.least) { more++; continue }
    // too much of a tangle: the level starts where the player has as many moves left as it should have
    const tied = l => { const c = crossings(l); return l.every((_, i) => c.some(x => x[0] === i || x[1] === i)) }, starts = [];
    if (known.length <= p.most && clear(plain.left)) starts.push([b.w, known]);
    else { const w = clone(plain); rest(w); known.forEach(([id, i, s], k) => { if (w.left.includes(w.ropes[id])) { place(w, w.ropes[id], i, s); rest(w) } const to = known.length - k - 1; if (to > p.most || to < p.least || w.left.length < Math.max(3, p.n - 2) || !clear(w.left) || !tied(w.left)) return;
      const ropes = w.left.map(copy), id2 = w.left.map(o => o.id); ropes.forEach(o => { delete o.calm; delete o.id }); starts.push([start({w: w.w, h: w.h, time: 0, closed: [], ropes}), known.slice(k + 1).filter(x => id2.includes(x[0])).map(x => [id2.indexOf(x[0]), x[1], x[2]])]) }); if (!starts.length && known.length > p.most) more-- }
    for (let turn = 0; turn < 5 && starts.length; turn++) {
      let [w, way] = starts.splice(r() * starts.length | 0, 1)[0]; if (p.use.three && !w.ropes.some(o => o.pins.length > 2)) continue; const clean = parse(format(w));
      let info = follow(clone(clean), way); if (!info) { way = run(clean, q, p.most)?.way; info = way && follow(clone(clean), way) } if (!info || !add(p, w, info.need, info, r)) continue; const line = format(w), base = parse(line); if (!follow(clone(base), info.need)) continue;
      const games = [run(base, q, p.most * 1.8 | 0)]; if (!games[0]) continue; games.push(run(base, q, p.most * 1.8 | 0)); if (!games[1] || mean(games) > p.most * 1.3) continue; while (games.length < GAMES) games.push(run(base, q, 60)); if (mean(games) < p.least || mean(games) > p.most * 1.3 || games.filter(g => !g).length > (p.h ? 1 : 0)) continue;
      const times = games.map(g => g ? g.time : null); let sec = limit(times, p.h); if (!p.h) sec = Math.max(l < 5 ? 60 : 45, Math.ceil(sec * 1.15 / 5) * 5); if (sec > 120) continue;
      w.time = sec; return {line: format(w), way: info.need.map(m => m[0].toString(36) + m[1] + m[2].toString(36)).join(' '), moves: games.reduce((a, g) => a + (g ? g.way.length : 0), 0) / games.filter(Boolean).length, sec, share: share(times, sec), tries: t + 1, ropes: w.ropes.length};
    }
  }
  return null;
}
// is this level all right: the known way wins, no rope is free from the start, and as many simulated players as intended make it in time
export function check(line, way, h, games = 6) { const w = parse(line), q = rng(7); if (!follow(clone(w), readWay(way))) return 'way'; if (rest(clone(w)).length && clone(w).left.length !== w.ropes.length) return 'free'; const times = Array.from({length: games}, () => run(w, q, 60)?.time ?? null); return share(times, w.time) }
// the clock again, from many fresh games: the few that a level was chosen by were lucky ones now and then
export function retime(line, h, l, games = 16) { const w = parse(line), q = rng(l + 5e4), times = Array.from({length: games}, () => run(w, q, 60)?.time ?? null); let t = limit(times, h); if (!h) t = Math.max(l < 5 ? 60 : 45, Math.ceil(t * 1.05 / 5) * 5); return line.replace(/^(\d+,\d+),\d+/, '$1,' + Math.min(h ? 120 : 150, t)) }
export const readWay = t => t.split(' ').map(m => [parseInt(m[0], 36), +m[1], parseInt(m[2], 36)]);
if (!isMainThread) { if (workerData?.ropes) parentPort.on('message', l => parentPort.postMessage([l, workerData.clock ? retime(workerData.clock[l], hard(l, workerData.tough), l) : workerData.check ? check(...workerData.check[l], hard(l, workerData.tough)) : make(l, workerData.tough)])) }
else if (process.argv[1] === new URL(import.meta.url).pathname) {
  const args = process.argv.slice(2), tough = args[0] === '--challenge' && !!args.shift(), dry = args[0] === '--dry' && !!args.shift(), count = tough ? TOUGH : COUNT, files = [tough ? 'challenge.txt' : 'levels.txt', (tough ? 'challenge-' : '') + 'solutions.txt'].map(f => new URL(f, import.meta.url)), more = args[0] === '--more', test = args[0] === '--check', clock = args[0] === '--clock', all = [];
  const [lines, ways] = files.map(f => (more || args.length) && existsSync(f) ? readFileSync(f, 'utf8').trimEnd().split('\n') : []), todo = test || clock ? [...Array(count).keys()] : more ? [...Array(count).keys()].filter(l => !lines[l] || lines[l] === '?') : args.length ? args.map(Number) : [...Array(count).keys()], stat = [], t0 = Date.now(); let at = 0, left = todo.length;
  const save = () => { if (dry) return; for (let l = 0; l < count; l++) { lines[l] ||= '?'; ways[l] ||= '?' } writeFileSync(files[0], lines.join('\n') + '\n'); writeFileSync(files[1], ways.join('\n') + '\n') };
  for (let k = 0; k < cpus().length; k++) { const w = new Worker(new URL(import.meta.url), {workerData: {ropes: true, tough, clock: clock && lines.slice(), check: test && lines.map((x, l) => [x, ways[l]])}}), next = () => at < todo.length && w.postMessage(todo[at++]); w.on('error', e => { throw e });
    w.on('message', ([l, m]) => {
      if (test) { all[l] = m; if (typeof m === 'string') console.log('level', l, m); if (--left) return next(); for (const h of [0, 1, 2]) { const x = all.filter((_, l) => hard(l, tough) === h && typeof all[l] === 'number'); if (x.length) console.log('hard', h, 'levels', x.length, 'won by', (x.reduce((a, b) => a + b, 0) / x.length).toFixed(3), 'least', Math.min(...x).toFixed(2)) } process.exit() }
      if (clock) { lines[l] = m; if (--left) return next(); save(); process.exit() }
      if (m) { lines[l] = m.line; ways[l] = m.way; stat[l] = m } else console.log('no level', l); if (dry && m) console.log(l, 'h' + hard(l, tough), 'ropes', m.ropes, 'way', m.way.split(' ').length, 'bot', m.moves.toFixed(1), m.sec + 's', m.share.toFixed(2), 'tries', m.tries, m.line.length); if (--left % 100 === 0) { save(); console.log(left, 'left', Math.round((Date.now() - t0) / 1000) + 's') } if (!left) process.exit(); next() }); next(); next() }
}
