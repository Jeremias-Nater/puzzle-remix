// Replaces the levels in levels.js that are too hard or too easy for their number; all others stay as they are, and so does every number.
// Usage: node make-levels.mjs         rates every level and lists the ones that miss their target (about a minute)
//        node make-levels.mjs write   also replaces them (some minutes on 4 cores)
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {writeFileSync} from 'node:fs';
import {cpus} from 'node:os';
import {parse, hard, begin, place} from './rules.js';
import {LEVELS} from './levels.js';
import {best, hasty} from './bot.mjs';
const TRIES = 70;
const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const SHAPES = [
  '  . . .  / . . . . /. . . . ./ . . . . /  . . .  ', ' . . . /. . . ./ . . . /. . . ./ . . . ', '. . . ./ . . . /. . . ./ . . . /. . . .', ' . . . /. . . ./ . . . /. . . .',
  '  . . .  / . . . . /. .   . ./ . . . . /  . . .  ', '   . .   /  . . .  / . . . . /. . . . ./ . . . . ', '. . . . ./ . . . . /  . . .  / . . . . /. . . . .', '. .   . ./ . . . . /. . . . ./ . . . . /. .   . .',
  '    .    / . . . . /  . . .  / . . . . /    .    ', '  . .  / . . . /. . . ./ . . . /. . . ./ . . . ', ' . .   . . /. . . . . ./ . . . . . /  . . . .  /   . . .   /    . .    ', '. . .   / . . .  /. . . . / . . .  /  . . . /   . . .',
  '. .    / . .   /. . .  / . . . /  . . ./   . . /    . .', '. .   . ./ . .   . /  . . .  / . .   . /. .   . .', ' . . . . /. . . . ./ .     . /. . . . ./ . . . . ', '  . .  / . . . /. . . ./ . . . /  . .  ',
  ' . . /. . ./ . . /. . ./ . . /. . .', '. . . . ./ .     . /. . . . ./ .     . /. . . . .', '    . .    /   . . .   /. . . . . ./ . . . . . /  .     .  ',
];
// a new thing every now and then: the level it comes in
const NEW = {locks: 15, thick: 24, flowers: 40, sealed: 64, hidden: 100, picky: 120, gather: 150, double: 200}, OF = Object.fromEntries(Object.entries(NEW).map(([k, l]) => [l, k]));
const KINDS = ['any', 'bees', 'colours', 'starts', 'mixed', 'locks', 'bees', 'flowers', 'colours', 'mixed'];
// from the level a late thing comes in, it takes over some places of every ten
const LATE = {1: 'picky', 6: 'picky', 8: 'gather', 2: 'gather', 3: 'double', 5: 'double'}, late = l => l > NEW[LATE[l % 10]] && (l % 10 % 2 || l % 20 < 10) ? LATE[l % 10] : '';
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
// how often an attentive player should make it at the first try (from, to, what to aim at), and in how many moves
function target(l) {
  const h = hard(l), [from, to, win] = h === 2 ? [.25, .38, .31] : h ? [.41, .6, .5] : l > 15 && l % 10 === 0 || l < 10 || OF[l] ? [.9, 1, .97] : [.8, 1, lerp(.96, .87, l / 100)];
  return {from, to, win, moves: Math.min(21, lerp(10, 19, l / 100) + (l * 7 % 5 - 2))};
}
function candidate(l, r) {
  const t = target(l), h = hard(l), fresh = OF[l], kind = fresh || late(l) || (l < NEW[KINDS[l % 10]] ? 'any' : KINDS[l % 10]), has = (k, p) => l > NEW[k] && r() < p, int = (a, b) => a + (r() * (b - a + 1) | 0), usable = SHAPES.filter((_, i) => (i + l * 5) % 3 !== 0 || l < 3);
  const colours = Math.max(3, Math.min(8, Math.round(lerp(4, 6, l / 100) + h * .8 + r() * 2.6 - 1))), mix = Math.min(9, int(4, l < 20 ? 6 : 9)) + (fresh === 'hidden' || !fresh && l % 5 === 4 && has('hidden', 1) ? '?' : ''), map = [...usable[r() * usable.length | 0]];
  const free = () => map.flatMap((c, i) => c === '.' ? [i] : []), put = (c, n) => { for (; n-- > 0;) { const f = free(); map[f[r() * f.length | 0]] = c } };
  let goal = ''; const bees = () => { const n = int(1, l < 30 ? 2 : 4); for (let i = 0; i < n; i++) put(fresh === 'thick' || has('thick', .4) ? '2' : '1', 1) };
  const any = () => goal = 'n' + 10 * Math.max(kind === 'locks' ? 4 : 2, Math.round((t.moves * 5 - 34) / 10)), some = () => { const n = int(2, Math.min(3, colours - 1)); goal = [...'abc'.slice(0, n)].map(c => c + 10 * int(1, l < 60 ? 2 : 3)).join('') };
  const locks = () => { put('L', int(1, 2)); if (l > 40) put('M', int(0, 2)); if (l > 90) put('N', int(0, 1)) };
  if (kind === 'any') any(); if (kind === 'bees') { bees(); bees() } if (kind === 'colours') some(); if (kind === 'thick') bees(); if (kind === 'hidden') any(); if (kind === 'starts') { any(); if (has('sealed', .7)) put('w', int(2, 4)); put('s', int(2, 4)) }
  if (kind === 'sealed') { any(); put('w', 3) } if (kind === 'flowers') { const n = fresh ? 1 : int(1, 3); put('f', n); goal = 'z' + (fresh ? 3 : int(3, l < 80 ? 5 : 8)) } if (kind === 'locks') { any(); locks() }
  if (kind === 'mixed') { r() < .5 ? any() : some(); bees(); if (has('flowers', .35)) { put('f', 1); goal += 'z' + int(2, 4) } if (r() < .5) put(has('sealed', .5) ? 'w' : 's', int(1, 3)); else if (l > NEW.locks && goal[0] === 'n') locks() }
  if (kind === 'picky') { const n = fresh ? 2 : int(2, 4); for (let i = 0; i < n; i++) put('ABCDEFGH'[int(0, colours - 1)], 1); if (!fresh && r() < .4) put('1', int(1, 2)) }
  if (kind === 'gather') { r() < .5 || fresh ? any() : some(); put('m', int(1, 2)); if (!fresh && r() < .3) put('1', int(1, 2)) }
  if (kind === 'double') { any(); goal = 'n' + (+goal.slice(1) + 10 * int(1, 3)); put('d', fresh ? 1 : int(1, 2)); if (!fresh && r() < .3) put('s', int(1, 3)) }
  if (kind === 'mixed') { if (has('picky', .3)) put('ABCDEFGH'[int(0, colours - 1)], int(1, 2)); if (has('gather', .25)) put('m', 1); if (has('double', .25)) put('d', 1) }
  const last = map.includes('N') ? 60 : map.includes('M') ? 40 : map.includes('L') ? 20 : 0; // a cell that opens too late is no use
  if (free().length < 8 || last && +(goal.match(/n(\d+)/)?.[1] || 0) < last + 20) return null;
  return [int(1, 99999), colours, mix, goal, map.join('')].join('|');
}
// the bot that looks at the next move only, with a small error, stands for an attentive player
const rate = (L, r, n) => { let w = 0; for (let i = 0; i < n; i++) if (hasty(L, r, 3)) w++; return w / n };
const fits = (l, w, slack = .03) => { const t = target(l); return w >= t.from && w <= t.to + slack };
const looks = l => { const p = LEVELS[l].split('|'); return p[2].slice(1) + p[4] }; // mix and map
const SIGN = {locks: /L/, thick: /2/, flowers: /f/, sealed: /w/, hidden: /\?/, picky: /[A-H]/, gather: /m/, double: /d/}, brings = l => { const k = OF[l] || late(l); return !k || SIGN[k].test(looks(l)) }; // is the thing in the levels it should be in?
// gathering and golden cells have at least four neighbours, and the solution clears on one of them
const central = L => L.cells.every((c, i) => !'md'.includes(c.c) || L.near[i].length > 3);
function useful(L) { const all = L.cells.filter(c => 'md'.includes(c.c)); if (!all.length) return true; const s = begin(L), steps = []; for (const [k, i] of L.way) place(L, s, k, i, steps); return central(L) && steps.some(x => x.k === 'clear' && 'md'.includes(L.cells[x.at].c)) }
const early = l => Object.entries(NEW).some(([k, from]) => l < from && SIGN[k].test(looks(l)));
function make(l) {
  const r = rng(l * 7919 + 79), t = target(l); let pick = null, off = 1e9;
  for (let n = 0, k = 0; (n < TRIES || off > 1 && n < TRIES * 5) && k < 9000; k++) { // longer when nothing fits yet
    const line = candidate(l, r); if (!line) continue; const L = parse(line); if (!central(L)) continue; const way = best(L); n++; if (!way || !useful(parse(line + '|' + way))) continue;
    const moves = way.length / 2, far = Math.abs(moves - t.moves) / 25 + (moves > 24 || moves < 7 ? 9 : 0); if (far >= off) continue;
    const o = far + Math.abs(rate(L, r, 40) - t.win) * 4; if (o >= off) continue; const w = rate(L, r, 800); // sure enough only with more games
    const p = far + Math.abs(w - t.win) * 4 + (fits(l, w - .02, 0) && fits(l, w + .02, 0) || w > .98 && t.to === 1 ? 0 : 1); if (p < off) { off = p; pick = [line + '|' + way, w] }
  }
  return pick;
}
if (isMainThread) {
  const out = LEVELS.slice(), n = cpus().length, write = process.argv[2] === 'write', missed = [];
  await Promise.all(Array.from({length: n}, (_, w) => new Promise((ok, no) => new Worker(new URL(import.meta.url), {workerData: {w, n, write}}).on('message', ([l, was, made]) => { missed.push([l, was, made?.[1]]); if (made) out[l] = made[0] }).on('error', no).on('exit', ok))));
  for (const [l, was, is] of missed.sort((a, b) => a[0] - b[0])) console.log(`level ${l + 1} (${['normal', 'hard', 'super hard'][hard(l)]}): ${was}${is === undefined ? '' : ' -> ' + is}${is === undefined || fits(l, is, 0) ? '' : ' STILL OFF'}`);
  console.log(missed.length + ' levels miss their target');
  if (write) writeFileSync(new URL('levels.js', import.meta.url), '// Made by make-levels.mjs, format in rules.js\nexport const LEVELS = `\n' + out.join('\n') + '\n`.slice(1, -1).split(\'\\n\');\n');
} else for (let l = workerData.w; l < LEVELS.length; l += workerData.n) {
  const w = rate(parse(LEVELS[l]), rng(l + 5), 800); if (fits(l, w, .02) && brings(l) && !early(l) && useful(parse(LEVELS[l]))) continue;
  parentPort.postMessage([l, w, workerData.write ? make(l) : null]);
}
