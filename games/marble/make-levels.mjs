// Makes levels.js, and solutions.txt for the tests; with --challenge in front the challenge levels: challenge.js and challenge-solutions.txt. Usage: node make-levels.mjs [level ...]
// With level numbers (from 0) it makes only those again; levels that are out keep their places. node make-levels.mjs --more: only those that are missing up to COUNT. --check: how hard they are
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads'; import {readFileSync, writeFileSync} from 'node:fs'; import {cpus} from 'node:os';
import {COUNT, TOUGH, APART, QUEUES, DIRS, parse, free, clone, go, won, pull} from './rules.js'; import {rng, rate, simple} from './bot.mjs';
// the challenge levels are numbered from APART on in here
export const hard = l => l >= APART ? l % 10 === 9 ? 2 : 1 : l < 15 || l % 10 < 9 ? 0 : l % 50 === 49 ? 2 : 1;
const STEPS = [[1, 3, 1, 3, 3], [2, 3, 2, 5, 3], [4, 3, 3, 8, 4], [8, 4, 3, 10, 4], [15, 4, 3, 12, 5], [25, 4, 4, 14, 6], [45, 5, 4, 16, 6], [70, 5, 4, 18, 7], [COUNT + 1, 5, 5, 20, 8]]; // up to level, columns, rows, boxes, colours
// From level 1,001 on many boards have the shape of something: # is a block. Same rules, same difficulty
const SHAPES = `#...#/...../...../#...# ..#../...../...../#...# #.#.#/...../...../...../#...# ##.##/#...#/...../...../#...# ..#../...../..#../...../#...# #...#/..#../...../..#../#...# .#.#./...../...../#...#/##.##
  ...../.#.#./...../.#.#./..... ##.##/#...#/...../...../...../..#.. ..#../...../#...#/#...#/...../..#.. #...#/...../..#../..#../...../#...# .#.#./...../...../...../#...#/##.## #..#/..../..../..../#..# ...../.###./...../...../.....
  #.../..../..../..../...# ...../#.#.#/...../#.#.#/..... ..#../..#../...../...../..#.. #..../...../...../...../....# ..../.##./..../..../.... ..#../.###./...../...../..... ...../...../##.##/...../..... #...#/#...#/...../...../.....`.trim().split(/\s+/);
export const NEW = {block: 6, hidden: 15, chute: 30, twice: 45, ice: 65}, LATER = {block: -3, hidden: -3, chute: 30, twice: 40, ice: 50}, SHAPED = 60; // the first level of each new thing; the same for the challenge levels, which start with what level 20 knows, and their first shapes

function plan(l, salt) {
  const r = rng(l * 97 + 13 + salt * 1e6), h = hard(l), i = l - APART, first = i >= 0 ? LATER : NEW, at = i >= 0 ? i : l, ease = i < 0 && l > 15 && l % 10 === 0 ? 1 : 0; let [, c, rows, n, k] = STEPS[Math.max(0, STEPS.findIndex(s => Math.min(l, COUNT) < s[0]) - ease)];
  if (i >= 0) { [c, rows] = [[5, 5], [4, 5], [5, 4], [5, 6], [4, 6]][r() * 5 | 0]; n = Math.min(c * rows, 17 + (r() * 7 | 0)); k = 7 + (r() * 4 | 0) } // as hard and as big from the first to the last
  else if (l >= 90 && !ease) { [c, rows] = [[5, 5], [5, 5], [5, 4], [4, 5], [5, 6]][r() * 5 | 0]; n = Math.min(c * rows, 18 + (r() * 6 | 0)); k = 7 + (r() * 3 | 0) }
  else if (h) { k++; n = Math.min(c * ++rows, n + 3) }
  const shape = (i < 0 ? l >= 1000 : i >= SHAPED) && r() < .6 ? SHAPES[r() * SHAPES.length | 0].split('/') : null; if (shape) { rows = shape.length; c = shape[0].length; n = Math.min(n, shape.join('').split('.').length - 1) }
  const known = Object.keys(NEW).filter(x => at >= first[x] + 3), fresh = Object.keys(NEW).find(x => at >= first[x] && at < first[x] + 3), use = {}; if (fresh) use[fresh] = true;
  if (known.length) for (let i = 0; i < 1 + (r() < .6) + (l > 100 && r() < .5); i++) use[known[r() * known.length | 0]] = true;
  const target = h === 2 ? .33 : h ? .5 : l < 100 ? .98 - .1 * l / 100 : .87;
  return {l, c, rows, n, k, use, shape, target, tol: h === 2 ? .03 : h ? .05 : .04};
}
const shuffle = (l, r) => { for (let i = l.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]] } return l };
function build(p, r, noise) {
  const {c, rows, use} = p, colors = shuffle([...'abcdefghij'].slice(0, p.l < 12 ? 7 : 10), r).slice(0, p.k), g = Array(c * rows).fill('.'), chutes = []; let spare = c * rows - p.n;
  if (p.shape) { p.shape.forEach((q, y) => [...q].forEach((v, x) => { g[y * c + x] = v })); spare = g.filter(v => v === '.').length - p.n }
  if (use.chute) for (let t = 0; t < 1 + (r() < .4); t++) { // at the side or at the top, facing inwards
    const side = r() * 3 | 0, y = side === 2 ? 0 : r() * (rows - 1) | 0, x = side === 2 ? r() * c | 0 : side ? c - 1 : 0, dir = side === 2 ? 'd' : side ? 'l' : 'r', to = (y + DIRS[dir][1]) * c + x + DIRS[dir][0];
    if (g[y * c + x] !== '.' || g[to] !== '.' || chutes.some(q => q.to === y * c + x || q.to === to)) continue; const k = 2 + (r() * 3 | 0); g[y * c + x] = '#'; chutes.push({x, y, dir, to, k}); spare += k - 1 }
  const blocks = use.block && !p.shape ? Math.max(0, Math.min(spare, 2 + 2 * (r() * 2 | 0))) : 0;
  for (let k = 0, n = 0; k < 30 && n < blocks; k++) { const x = r() * c | 0, y = r() * rows | 0, l = [...new Set([y * c + x, y * c + c - 1 - x])]; if (l.some(a => g[a] !== '.' || chutes.some(t => t.to === a)) || n + l.length > blocks) continue; for (const a of l) g[a] = '#'; n += l.length }
  // symmetric gaps look better than single ones; the cell in front of a chute is always taken
  const inside = chutes.reduce((a, t) => a + t.k, 0), cells = []; g.forEach((v, a) => v === '.' && cells.push(a)); const stand = p.n - inside; if (stand > cells.length || stand < 2) return null;
  const mirror = a => (a / c | 0) * c + c - 1 - a % c, weight = {}; for (const a of cells) weight[a] ??= weight[mirror(a)] = r() + (rows - 1 - (a / c | 0)) * -.1; for (const t of chutes) weight[t.to] = 9; cells.sort((a, b) => weight[b] - weight[a]); const spots = cells.slice(0, stand);
  // colours by pieces: every colour comes at least once
  const n = p.n, pick = shuffle(Array.from({length: n}, (_, i) => i < p.k ? colors[i] : colors[r() * p.k | 0]), r), mark = {}; let i = 0;
  for (const a of spots) g[a] = pick[i++]; for (const t of chutes) t.list = Array.from({length: t.k}, () => pick[i++]).join('');
  if (use.twice) for (const a of shuffle(spots.slice(), r).slice(0, 1 + (r() * 3 | 0))) mark[a] = '2';
  if (use.hidden) for (const a of spots) if (a < (rows - 1) * c && r() < .3) g[a] = g[a].toUpperCase();
  if (use.ice) for (const a of shuffle(spots.slice(), r).slice(0, 1 + (r() * 3 | 0))) if (!chutes.some(t => t.to === a)) mark[a] = (mark[a] || '') + '*' + (2 + (r() * Math.min(7, n * .5) | 0));
  const board = Array.from({length: rows}, (_, y) => g.slice(y * c, y * c + c).map((v, x) => v + (mark[y * c + x] || '')).join('')).join('/'), more = chutes.map(t => [t.x, t.y, t.dir, t.list].join()).join(' ');
  // the trays follow one way of emptying the board, more or less mixed up
  const s = parse([board, '///', more].join(';')), threes = []; for (let k = 0; k < n; k++) { s.belt.fill(0); s.n = 0; const l = free(s); if (!l.length) return null; const b = l[r() * l.length | 0]; for (let j = 0; j < s.size[b]; j++) threes.push([k + (j / s.size[b]) + (r() + r() + r() - 1.5) * noise, 'abcdefghij'[s.color[b]]]); go(s, b) }
  threes.sort((a, b) => a[0] - b[0]); const q = Array(QUEUES).fill(''); for (const [, x] of threes) { const least = Math.min(...q.map(a => a.length)), l = q.map((_, i) => i).filter(i => q[i].length <= least + (r() < .3 ? 1 : 0)); q[l[r() * l.length | 0]] += x }
  return [board, q.join('/'), more].join(';');
}

// a second look with other games, because the first one is partly luck
const LEAST = [.81, .44, .28], MOST = [1, .58, .38], sure = (l, line) => { const a = rate(line, 1200, 5).share; return a >= LEAST[hard(l)] && a <= MOST[hard(l)] && (!hard(l) || simple(line, 300) <= MOST[hard(l)]) };
function make(l, salt = 0) {
  const p = plan(l, salt), r = rng(l * 7919 + 5 + salt * 1e7); let best = null, noise = hard(l) ? 4 : 2;
  for (let t = 0; t < 900; t++) {
    const line = build(p, r, noise * (.7 + r() * .6)); if (!line || l === 1 && !pull(parse(line))) continue; // level 2 is where the tests of Puzzle Remix try the power-ups
    const a = rate(line, 40, t + 1).share; noise = Math.max(.3, Math.min(14, noise * (a > p.target ? 1.06 : .94))); if (Math.abs(a - p.target) > .12) continue;
    const m = rate(line, 400, 77), off = Math.abs(m.share - p.target); if (off < p.tol + (t > 500 ? .03 : 0) && !sure(l, line)) continue; if (m.way && (!best || off < best.off)) best = {line, off, noise, ...m}; if (off < p.tol + (t > 500 ? .03 : 0)) break;
  }
  if (salt < 6 && !(best?.off < p.tol + .03)) { const other = make(l, salt + 1); if (!best || other?.off < best.off) best = other } return best; // no luck with this size and these colours: another try
}
export const ABC = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
if (!isMainThread) { if (workerData?.marble) parentPort.on('message', l => parentPort.postMessage([l, workerData.lines ? rate(workerData.lines[l % APART], 400, 11) : make(l)])) }
else if (process.argv[1] === new URL(import.meta.url).pathname) {
  const args = process.argv.slice(2), tough = args[0] === '--challenge' && !!args.shift(), [file, known, base, count] = tough ? ['challenge.js', 'challenge-solutions.txt', APART, TOUGH] : ['levels.js', 'solutions.txt', 0, COUNT];
  const read = () => [readFileSync(new URL(file, import.meta.url), 'utf8').split('`')[1].trim().split('\n'), readFileSync(new URL(known, import.meta.url), 'utf8').trim().split('\n')];
  const check = args[0] === '--check', more = args[0] === '--more', some = check || more ? [] : args.map(Number), [lines, ways] = check || more || some.length ? read() : [[], []], todo = (some.length ? some : [...Array(count).keys()].slice(more ? lines.length : 0)).map(l => base + l), share = []; let left = todo.length, at = 0;
  const done = () => {
    for (const [name, h] of [['normal', 0], ['hard', 1], ['super hard', 2]]) { const l = todo.filter(l => hard(l) === h).map(l => share[l]); if (l.length) console.log(name, l.length, 'min', Math.min(...l).toFixed(2), 'mean', (l.reduce((a, b) => a + b) / l.length).toFixed(2), 'max', Math.max(...l).toFixed(2)) }
    console.log('look at', todo.filter(l => share[l] < LEAST[hard(l)] - .02 || share[l] > MOST[hard(l)] + .02).join(' '));
    if (!check) { writeFileSync(new URL(file, import.meta.url), '// made by make-levels.mjs, one level per line; how to read them: rules.js\nexport default `\n' + lines.join('\n') + '\n`.trim().split(\'\\n\');\n'); writeFileSync(new URL(known, import.meta.url), ways.join('\n') + '\n') } process.exit();
  };
  for (let k = 0; k < cpus().length; k++) { const w = new Worker(new URL(import.meta.url), {workerData: {marble: true, lines: check ? lines : null}}), next = () => { if (todo.length > at) w.postMessage(todo[at++]) }; w.on('error', e => { throw e }); w.on('message', ([l, m]) => { if (!m) { console.log('no level', l); lines[l - base] = '?'; ways[l - base] = ''; share[l] = 0 } else { share[l] = m.share; if (!check) { lines[l - base] = m.line; ways[l - base] = m.way.map(i => ABC[i]).join('') } } if (!--left) done(); next() }); next() }
}
