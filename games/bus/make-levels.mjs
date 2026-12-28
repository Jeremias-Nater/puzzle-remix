// Makes levels.js, and solutions.txt for the tests. Usage: node make-levels.mjs [--challenge] [level ...]
// --challenge: the second set, all hard: challenge.js and challenge.txt. Inside this file its levels count from BASE on
// With level numbers (from 0) it makes only those again; levels that are out keep their places. node make-levels.mjs --check: how hard they are
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads'; import {existsSync, readFileSync, writeFileSync} from 'node:fs'; import {cpus} from 'node:os';
import {COUNT, CHALLENGE, SEATS, DIRS, parse, free, clone, go, won} from './rules.js'; import {rng, rate} from './bot.mjs';
export const BASE = 1e5;
export const hard = l => l >= BASE ? l % 10 === 9 ? 2 : 1 : l < 15 || l % 10 < 9 ? 0 : l % 50 === 49 ? 2 : 1;
const STEPS = [[1, 3, 3, 9, 3], [4, 4, 3, 12, 3], [9, 4, 4, 15, 4], [18, 5, 5, 21, 4], [35, 5, 6, 27, 5], [60, 6, 6, 33, 6], [90, 6, 7, 36, 6], [Infinity, 7, 7, 42, 7]]; // up to level, columns, rows, passengers, colours
const NEW = {bed: 6, hidden: 15, tunnel: 30}; // the first level of each new thing

function plan(l) {
  const r = rng(l * 97 + 13), h = hard(l), ease = l > 15 && l < BASE && l % 10 === 0 ? 1 : 0; let [, c, rows, n, k] = STEPS[Math.max(0, STEPS.findIndex(s => l < s[0]) - ease)];
  if (l >= 90 && !ease) { [c, rows] = [[6, 7], [6, 8], [7, 7], [7, 8], [5, 8]][r() * 5 | 0]; n = Math.min(c * rows - 4, 36 + 3 * (r() * 4 | 0)); n -= n % 3; k = 6 + (r() * 3 | 0) }
  const c0 = l - BASE; if (c0 >= 0 && c0 < 30) { [c, rows] = [[5, 6], [6, 6], [5, 7]][r() * 3 | 0]; n = 24 + 3 * (r() * 2 | 0); k = 5 } // the first ones: no more than the normal levels up to 20 have shown
  if (c0 >= 0) l = c0 < 30 ? 20 : c0 < 33 ? NEW.tunnel : Math.max(c0, 101);
  const known = Object.keys(NEW).filter(x => l >= NEW[x] + 3), fresh = Object.keys(NEW).find(x => l >= NEW[x] && l < NEW[x] + 3), use = {}; if (fresh) use[fresh] = true;
  if (known.length) for (let i = 0; i < 1 + (r() < .6) + (l > 100 && r() < .5); i++) use[known[r() * known.length | 0]] = true;
  if (h && !Object.keys(use).length) use.bed = true;
  const target = h === 2 ? .32 : h ? .5 : l < 100 ? .98 - .11 * l / 100 : .87;
  return {c, rows, n, k, use, target, tol: h === 2 ? .03 : h ? .05 : .04};
}
function build(p, r, noise) {
  const {c, rows, use} = p, buses = []; let left = p.n;
  const colors = [...'abcdefgh'].map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, p.k);
  while (left > 0) { buses.push(buses.length < p.k ? colors[buses.length] : colors[r() * p.k | 0]); left -= SEATS }
  for (let i = buses.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [buses[i], buses[j]] = [buses[j], buses[i]] }
  const g = Array(c * rows).fill('.'), tunnels = []; let spare = c * rows - p.n;
  if (use.tunnel) for (let t = 0; t < 1 + (r() < .4); t++) { // in a side column or at the bottom, facing inwards
    const side = r() * 3 | 0, y = side === 2 ? rows - 1 : 1 + (r() * (rows - 1) | 0), x = side === 2 ? r() * c | 0 : side ? c - 1 : 0, dir = side === 2 ? 'u' : side ? 'l' : 'r', to = (y + DIRS[dir][1]) * c + x + DIRS[dir][0];
    if (g[y * c + x] !== '.' || tunnels.some(q => q.to === y * c + x || q.to === to) || g[to] !== '.') continue; const k = 3 + (r() * 4 | 0); g[y * c + x] = '#'; tunnels.push({x, y, dir, to, k}); spare += k - 1 }
  if (use.bed || spare > 6) for (let k = 0; k < 12 && spare > 1; k++) { if (!use.bed && spare < 5) break; if (use.bed && k > 5 && spare < 5) break; const x = r() * c | 0, y = r() * rows | 0, m = r() < .75 ? c - 1 - x : x, l = [...new Set([y * c + x, y * c + m])]; if (l.length > spare - 1 || l.some(a => g[a] !== '.' || tunnels.some(t => t.to === a))) continue; for (const a of l) g[a] = '#'; spare -= l.length }
  // how deep everybody stands; the crowd is then filled in the order of the buses, more or less mixed up
  const depth = Array(c * rows).fill(-1), q = []; for (let x = 0; x < c; x++) if (g[x] === '.') { depth[x] = 0; q.push(x) }
  for (let i = 0; i < q.length; i++) for (const [dx, dy] of Object.values(DIRS)) { const x = q[i] % c + dx, y = (q[i] / c | 0) + dy, a = y * c + x; if (x >= 0 && y >= 0 && x < c && y < rows && g[a] === '.' && depth[a] < 0) { depth[a] = depth[q[i]] + 1; q.push(a) } }
  const cells = [], inside = tunnels.flatMap((t, ti) => Array.from({length: t.k}, (_, j) => ({t: ti, j, d: depth[t.to] + j + 1}))); g.forEach((v, a) => { if (v === '.') { if (depth[a] < 0) return; cells.push({a, d: depth[a]}) } }); if (g.some((v, a) => v === '.' && depth[a] < 0)) return null;
  const stand = p.n - inside.length; if (stand > cells.length || stand < 6) return null; const must = a => tunnels.some(t => t.to === a.a); cells.sort((a, b) => must(b) - must(a) || r() - .5); const spots = [...cells.slice(0, stand), ...inside];
  for (const s of spots) s.key = s.d + (r() + r() + r() - 1.5) * noise; spots.sort((a, b) => a.key - b.key);
  let i = 0; const ins = tunnels.map(t => Array(t.k)); for (const color of buses) for (let k = 0; k < SEATS; k++) { const s = spots[i++]; if (s.t === undefined) g[s.a] = color; else ins[s.t][s.j] = color }
  const people = cells.slice(0, stand);
  if (use.hidden) for (const s of people) if (s.d > 0 && r() < .3) g[s.a] = g[s.a].toUpperCase();
  return [Array.from({length: rows}, (_, y) => g.slice(y * c, y * c + c).join('')).join('/'), buses.join(''), tunnels.map((t, k) => [t.x, t.y, t.dir, ins[k].join('')].join()).join(' ')].join(';');
}
// with endless waiting places everybody can get out, whatever the order: nobody is shut in for good
export function open(line) { const s = clone(parse(line)); s.slots = Array(99).fill(-1); return openRest(s) }
function openRest(s) { while (!won(s)) { const l = free(s); if (!l.length) return false; go(s, l[0]) } return true }

// a second look with other games, because the first one is partly luck
const LEAST = [.81, .44, .28], MOST = [1, .58, .38], sure = (l, line) => { const a = rate(line, 1200, 5).share; return a >= LEAST[hard(l)] && a <= MOST[hard(l)] };
function make(l) {
  const p = plan(l), r = rng(l * 7919 + 5); let best = null, noise = hard(l) ? 5 : 3;
  for (let t = 0; t < 400; t++) {
    const line = build(p, r, noise * (.7 + r() * .6)); if (!line || !open(line)) continue;
    const a = rate(line, 40, t + 1).share; noise = Math.max(.5, Math.min(16, noise * (a > p.target ? 1.06 : .94))); if (Math.abs(a - p.target) > .12) continue;
    const m = rate(line, 400, 77), off = Math.abs(m.share - p.target); if (off < p.tol && !sure(l, line)) continue; if (m.way && (!best || off < best.off)) best = {line, off, ...m}; if (off < p.tol) break;
  }
  return best;
}
export const ABC = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
if (!isMainThread) { if (workerData?.bus) parentPort.on('message', l => parentPort.postMessage([l, workerData.lines ? rate(workerData.lines[l % BASE], 400, 11) : make(l)])) }
else if (process.argv[1] === new URL(import.meta.url).pathname) {
  const args = process.argv.slice(2), second = args.includes('--challenge'), base = second ? BASE : 0, [js, txt] = (second ? ['challenge.js', 'challenge.txt'] : ['levels.js', 'solutions.txt']).map(f => new URL(f, import.meta.url));
  const read = () => [readFileSync(js, 'utf8').split('`')[1].trim().split('\n'), readFileSync(txt, 'utf8').trim().split('\n')];
  const check = args.includes('--check'), some = args.filter(a => a[0] !== '-').map(Number), todo = (some.length ? some : [...Array(second ? CHALLENGE : COUNT).keys()]).map(l => l + base), [lines, ways] = check || some.length && existsSync(js) ? read() : [[], []], share = []; let left = todo.length, at = 0;
  const done = () => {
    for (const [name, h] of [['normal', 0], ['hard', 1], ['super hard', 2]]) { const l = todo.filter(l => hard(l) === h).map(l => share[l]); if (l.length) console.log(name, l.length, 'min', Math.min(...l).toFixed(2), 'mean', (l.reduce((a, b) => a + b) / l.length).toFixed(2), 'max', Math.max(...l).toFixed(2)) }
    if (check) console.log('look at', todo.filter(l => share[l] < LEAST[hard(l)] - .02 || share[l] > MOST[hard(l)] + .02).map(l => l - base).join(' '));
    if (!check) { writeFileSync(js, '// made by make-levels.mjs, one level per line; how to read them: rules.js\nexport default `\n' + lines.join('\n') + '\n`.trim().split(\'\\n\');\n'); writeFileSync(txt, ways.join('\n') + '\n') } process.exit();
  };
  for (let k = 0; k < cpus().length; k++) { const w = new Worker(new URL(import.meta.url), {workerData: {bus: true, lines: check ? lines : null}}), next = () => { if (todo.length > at) w.postMessage(todo[at++]) }; w.on('error', e => { throw e }); w.on('message', ([l, m]) => { if (!m) throw Error('no level ' + l); share[l] = m.share; if (!check) { lines[l - base] = m.line; ways[l - base] = m.way.map(i => ABC[i]).join('') } if (!--left) done(); next() }); next() }
}

