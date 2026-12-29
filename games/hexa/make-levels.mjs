// Replaces the levels in levels.js that are too hard or too easy for their number; all others stay as they are, and so does every number.
// Usage: node make-levels.mjs                    rates every level and lists the ones that miss their target (some minutes)
//        node make-levels.mjs 301 400            only these levels
//        node make-levels.mjs write [301 400]    also replaces the ones that miss
//        node make-levels.mjs extend 1000        adds levels until there are 1000; saves after every hundred, so it can go on where it stopped
//        node make-levels.mjs challenge ...      any of these for the challenge levels (challenge.js)
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {writeFileSync} from 'node:fs';
import {cpus} from 'node:os';
import {parse, hard} from './rules.js';
import {best, hasty} from './bot.mjs';
const ARGS = process.argv.slice(2), CHALLENGE = isMainThread ? ARGS[0] === 'challenge' && !!ARGS.shift() : workerData.challenge, FILE = new URL(CHALLENGE ? 'challenge.js' : 'levels.js', import.meta.url);
const {LEVELS} = await import(FILE).catch(() => ({LEVELS: []})), rank = l => CHALLENGE ? l % 10 === 9 ? 2 : 1 : hard(l);
const TRIES = 70, ENOUGH = 25; // candidates for a level; fewer when a good one is found early
const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const SHAPES = [
  '  . . .  / . . . . /. . . . ./ . . . . /  . . .  ', ' . . . /. . . ./ . . . /. . . ./ . . . ', '. . . ./ . . . /. . . ./ . . . /. . . .', ' . . . /. . . ./ . . . /. . . .',
  '  . . .  / . . . . /. .   . ./ . . . . /  . . .  ', '   . .   /  . . .  / . . . . /. . . . ./ . . . . ', '. . . . ./ . . . . /  . . .  / . . . . /. . . . .', '. .   . ./ . . . . /. . . . ./ . . . . /. .   . .',
  '    .    / . . . . /  . . .  / . . . . /    .    ', '  . .  / . . . /. . . ./ . . . /. . . ./ . . . ', ' . .   . . /. . . . . ./ . . . . . /  . . . .  /   . . .   /    . .    ', '. . .   / . . .  /. . . . / . . .  /  . . . /   . . .',
  '. .    / . .   /. . .  / . . . /  . . ./   . . /    . .', '. .   . ./ . .   . /  . . .  / . .   . /. .   . .', ' . . . . /. . . . ./ .     . /. . . . ./ . . . . ', '  . .  / . . . /. . . ./ . . . /  . .  ',
  ' . . /. . ./ . . /. . ./ . . /. . .', '. . . . ./ .     . /. . . . ./ .     . /. . . . .', '    . .    /   . . .   /. . . . . ./ . . . . . /  .     .  ',
];
// from level 301 on the shapes also come mirrored, upside down and with some cells missing on both sides
function vary(shape, r) {
  let rows = shape.split('/'); const w = Math.max(...rows.map(x => x.length)); rows = rows.map(x => [...x.padEnd(w)]);
  if (r() < .5) rows.reverse(); if (r() < .5) rows.forEach(x => x.reverse());
  const same = rows.every(x => x.join('') === [...x].reverse().join('')); // then it stays the same on both sides
  for (let n = r() * 4 | 0; n > 0; n--) {
    const was = rows.map(x => x.slice()), y = r() * rows.length | 0, x = r() * w | 0; rows[y][x] = ' '; if (same) rows[y][w - 1 - x] = ' ';
    const L = parse('1|3|0||' + rows.map(x => x.join('')).join('/')), seen = [0]; for (const a of seen) for (const b of L.near[a]) if (!seen.includes(b)) seen.push(b);
    if (seen.length < Math.max(14, L.cells.length) || L.near.some(a => a.length < 2)) rows = was;
  }
  while (!rows[0].join('').trim()) rows.shift(); while (!rows.at(-1).join('').trim()) rows.pop();
  return rows.map(x => x.join('')).join('/');
}
// a new thing every now and then: the level it comes in
const NEW = CHALLENGE ? {locks: -1, thick: 30, flowers: 45, sealed: 60} : {locks: 15, thick: 24, flowers: 40, sealed: 64}, OF = Object.fromEntries(Object.entries(NEW).map(([k, l]) => [l, k]));
const KINDS = ['any', 'bees', 'colours', 'starts', 'mixed', 'locks', 'bees', 'flowers', 'colours', 'mixed'];
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
// how often an attentive player should make it at the first try (from, to, what to aim at), and in how many moves
function target(l) {
  const h = rank(l), d = CHALLENGE ? 150 : l, [from, to, win] = h === 2 ? [.25, .38, .31] : h ? [.41, .6, .5] : l > 15 && l % 10 === 0 || l < 10 || OF[l] ? [.9, 1, .97] : [.8, 1, lerp(.96, .87, l / 100)];
  return {from, to, win, moves: Math.min(21, lerp(10, 19, d / 100) + (l * 7 % 5 - 2))};
}
function candidate(l, r) {
  const t = target(l), h = rank(l), d = CHALLENGE ? 150 : l, varied = CHALLENGE || l >= 300, fresh = OF[l], turn = KINDS[(varied ? l + 3 * (l / 10 | 0) : l) % 10], kind = fresh || (l < NEW[turn] ? 'any' : turn), has = (k, p) => l > NEW[k] && r() < p, int = (a, b) => a + (r() * (b - a + 1) | 0), usable = SHAPES.filter((_, i) => (i + l * 5) % 3 !== 0 || l < 3);
  const colours = Math.max(3, Math.min(8, Math.round(lerp(4, 6, d / 100) + h * .8 + r() * 2.6 - 1))), mix = Math.min(9, int(4, d < 20 ? 6 : 9)), shape = usable[r() * usable.length | 0], map = [...varied ? vary(shape, r) : shape];
  const free = () => map.flatMap((c, i) => c === '.' ? [i] : []), put = (c, n) => { for (; n-- > 0;) { const f = free(); map[f[r() * f.length | 0]] = c } };
  let goal = ''; const bees = () => { const n = int(1, d < 30 ? 2 : 4); for (let i = 0; i < n; i++) put(fresh === 'thick' || has('thick', .4) ? '2' : '1', 1) };
  const any = () => goal = 'n' + 10 * Math.max(kind === 'locks' ? 4 : 2, Math.round((t.moves * 5 - 34) / 10)), some = () => { const n = int(2, Math.min(3, colours - 1)); goal = [...'abc'.slice(0, n)].map(c => c + 10 * int(1, d < 60 ? 2 : 3)).join('') };
  const locks = () => { put('L', int(1, 2)); if (d > 40 && l > 29) put('M', int(0, 2)); if (d > 90 && l > 29) put('N', int(0, 1)) };
  if (kind === 'any') any(); if (kind === 'bees') { bees(); bees() } if (kind === 'colours') some(); if (kind === 'thick') bees(); if (kind === 'starts') { any(); if (has('sealed', .7)) put('w', int(2, 4)); put('s', int(2, 4)) }
  if (kind === 'sealed') { any(); put('w', 3) } if (kind === 'flowers') { const n = fresh ? 1 : int(1, 3); put('f', n); goal = 'z' + (fresh ? 3 : int(3, d < 80 ? 5 : 8)) } if (kind === 'locks') { any(); locks() }
  if (kind === 'mixed') { r() < .5 ? any() : some(); bees(); if (has('flowers', .35)) { put('f', 1); goal += 'z' + int(2, 4) } if (r() < .5) put(has('sealed', .5) ? 'w' : 's', int(1, 3)); else if (l > NEW.locks && goal[0] === 'n') locks() }
  const last = map.includes('N') ? 60 : map.includes('M') ? 40 : map.includes('L') ? 20 : 0; // a cell that opens too late is no use
  if (free().length < 8 || last && +(goal.match(/n(\d+)/)?.[1] || 0) < last + 20) return null;
  return [int(1, 99999), colours, mix, goal, map.join('')].join('|');
}
// the bot that looks at the next move only, with a small error, stands for an attentive player
const rate = (L, r, n) => { let w = 0; for (let i = 0; i < n; i++) if (hasty(L, r, 3)) w++; return w / n };
const fits = (l, w, slack = .03) => { const t = target(l); return w >= t.from && w <= t.to + slack };
const looks = l => LEVELS[l].split('|')[4]; // the map
const simple = L => Object.keys(L.goals).length + (L.cells.some(c => +c.c) ? 1 : 0) < 4; // three goals at most
const SIGN = {locks: 'L', thick: '2', flowers: 'f', sealed: 'w'}, brings = l => !OF[l] || looks(l).includes(SIGN[OF[l]]); // is the new thing in the level it should come in?
const early = l => Object.entries(NEW).some(([k, from]) => l < from && looks(l).includes(SIGN[k]));
function make(l, again = 0) {
  const r = rng(l * 7919 + 78 + again * 1e6 + (CHALLENGE ? 5e8 : 0)), t = target(l); let pick = null, off = 1e9;
  for (let n = 0, k = 0; (n < TRIES || off > 1 && n < TRIES * 5) && k < 9000 && !(n >= ENOUGH && off < .06); k++) { // longer when nothing fits yet
    const line = candidate(l, r); if (!line) continue; const L = parse(line); if (!simple(L)) continue; const way = best(L); n++; if (!way) continue;
    const moves = way.length / 2, far = Math.abs(moves - t.moves) / 25 + (moves > 24 || moves < 7 ? 9 : 0); if (far >= off) continue;
    const o = far + Math.abs(rate(L, r, 40) - t.win) * 4; if (o >= off) continue; const w = rate(L, r, 800); // sure enough only with more games
    const p = far + Math.abs(w - t.win) * 4 + (fits(l, w - .02, 0) && fits(l, w + .02, 0) || w > .98 && t.to === 1 ? 0 : 1); if (p < off) { off = p; pick = [line + '|' + way, w] }
  }
  return pick;
}
const save = lines => writeFileSync(FILE, '// Made by make-levels.mjs, format in rules.js\nexport const LEVELS = `\n' + lines.join('\n') + '\n`.slice(1, -1).split(\'\\n\');\n');
// gives the levels one by one to a worker for every core; each answers with [level, share won before, [line, share won now]]
function share(list, job, got) {
  const queue = list.slice(); return Promise.all(cpus().map(() => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url), {workerData: {job, challenge: CHALLENGE}}), next = () => queue.length ? w.postMessage(queue.shift()) : (w.terminate(), ok());
    w.on('message', m => { if (m) got(m); next() }).on('error', no); next();
  })));
}
const NAMES = ['normal', 'hard', 'super hard'];
if (isMainThread) {
  const out = LEVELS.slice(), [a, b, c] = ARGS;
  if (a === 'extend') while (out.length < +b) {
    const from = out.length, to = Math.min(+b, (from / 100 | 0) * 100 + 100), off = [];
    await share(Array.from({length: to - from}, (_, i) => from + i), 'make', ([l, , made]) => { out[l] = made[0]; if (!fits(l, made[1], 0)) off.push(`${l + 1} (${NAMES[rank(l)]}): ${made[1]}`) });
    save(out); console.log(`${to} levels` + (off.length ? ', off target: ' + off.join(', ') : ''));
  } else {
    const write = a === 'write', [from, to] = (write ? [b, c] : [a, b]).map(Number), missed = [];
    await share(LEVELS.map((_, l) => l).slice((from || 1) - 1, to || LEVELS.length), write ? 'write' : 'rate', ([l, was, made]) => { missed.push([l, was, made?.[1]]); if (made) out[l] = made[0] });
    for (const [l, was, is] of missed.sort((x, y) => x[0] - y[0])) console.log(`level ${l + 1} (${NAMES[rank(l)]}): ${was}${is === undefined ? '' : ' -> ' + is}${is === undefined || fits(l, is, 0) ? '' : ' STILL OFF'}`);
    console.log(missed.length + ' levels miss their target'); if (write) save(out);
  }
} else parentPort.on('message', l => {
  // up to 6 tries; what fits must also do so in 3000 more games, because the luckiest measurement tends to win
  const tries = () => {
    let made = null, off = 1e9;
    for (let i = 0; i < 6 && off; i++) { const m = make(l, i); if (!m) continue; const w = rate(parse(m[0]), rng(l + 9), 3000), far = fits(l, w, 0) ? 0 : Math.abs(w - target(l).win); if (far < off) { off = far; made = [m[0], w] } }
    return made;
  };
  if (workerData.job === 'make') return parentPort.postMessage([l, null, tries()]);
  const w = rate(parse(LEVELS[l]), rng(l + 5), 800);
  parentPort.postMessage(fits(l, w, .02) && brings(l) && !early(l) && simple(parse(LEVELS[l])) ? null : [l, w, workerData.job === 'write' ? tries() : null]);
});
