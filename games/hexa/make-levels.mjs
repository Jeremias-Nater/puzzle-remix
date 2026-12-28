// Makes levels.js. The same code gives the same levels. Usage: node make-levels.mjs (some minutes on 4 cores)
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {writeFileSync} from 'node:fs';
import {cpus} from 'node:os';
import {parse} from './rules.js';
import {best, hasty} from './bot.mjs';
const COUNT = 300, TRIES = 50;
const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
// the first levels are made by hand (without the solution): one new thing at a time
const FIRST = ['3|2|0|n10| . . /. . ./ . . ', '5|2|0|n30| . . /. . ./ . . ', '4|3|4|n30| . . /. . ./ . . /. . .', '8|3|4|| . . . /. . . ./ . 1 . /. . . ./ . . . ',
  '2|3|5|n50|  . . .  / . . . . /. . . . ./ . . . . /  . . .  ', '6|4|4|a20b20| . . . /. . . ./ . . . /. . . .', '9|4|5|| . . . /1 . . 1/ . . . /. . . ./ . . . ', '7|4|5|n60|. . . ./ s . s /. . . ./ s . s /. . . .'];
const SHAPES = [
  '  . . .  / . . . . /. . . . ./ . . . . /  . . .  ', ' . . . /. . . ./ . . . /. . . ./ . . . ', '. . . ./ . . . /. . . ./ . . . /. . . .', ' . . . /. . . ./ . . . /. . . .',
  '  . . .  / . . . . /. .   . ./ . . . . /  . . .  ', '   . .   /  . . .  / . . . . /. . . . ./ . . . . ', '. . . . ./ . . . . /  . . .  / . . . . /. . . . .', '. .   . ./ . . . . /. . . . ./ . . . . /. .   . .',
  '    .    / . . . . /  . . .  / . . . . /    .    ', '  . .  / . . . /. . . ./ . . . /. . . ./ . . . ', ' . .   . . /. . . . . ./ . . . . . /  . . . .  /   . . .   /    . .    ', '. . .   / . . .  /. . . . / . . .  /  . . . /   . . .',
  '. .    / . .   /. . .  / . . . /  . . ./   . . /    . .', '. .   . ./ . .   . /  . . .  / . .   . /. .   . .', ' . . . . /. . . . ./ .     . /. . . . ./ . . . . ', '  . .  / . . . /. . . ./ . . . /  . .  ',
  ' . . /. . ./ . . /. . ./ . . /. . .', '. . . . ./ .     . /. . . . ./ .     . /. . . . .', '    . .    /   . . .   /. . . . . ./ . . . . . /  .     .  ',
];
// a new thing every now and then: the level it comes in
const NEW = {locks: 15, thick: 24, flowers: 39, sealed: 64, hidden: 99}, OF = Object.fromEntries(Object.entries(NEW).map(([k, l]) => [l, k]));
const KINDS = ['any', 'bees', 'colours', 'starts', 'mixed', 'locks', 'bees', 'flowers', 'colours', 'mixed'];
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
// what a level should be like: how often a hasty player makes it, and how many moves it takes
function target(l) {
  if (OF[l]) return {win: 1, moves: 12};
  const k = l % 10, hard = l > 15 && k === 9, p = l < 60 ? lerp(1, .8, (l - 8) / 52) : lerp(.8, .55, (l - 60) / 240);
  return {win: hard ? p - .3 : k === 0 ? Math.min(1, p + .2) : p + (k % 3 - 1) * .07, moves: (l < 40 ? lerp(10, 17, (l - 8) / 32) : lerp(17, 22, (l - 40) / 160)) + (k * 7 % 5 - 2)};
}
function candidate(l, r) {
  const t = target(l), fresh = OF[l], kind = fresh || (l < NEW[KINDS[l % 10]] ? 'any' : KINDS[l % 10]), has = (k, p) => l > NEW[k] && r() < p, int = (a, b) => a + (r() * (b - a + 1) | 0), usable = SHAPES.filter((_, i) => (i + l * 5) % 3 !== 0 || l < 3);
  const colours = Math.max(3, Math.min(8, Math.round(lerp(4, 7, l / 120) + r() * 2.6 - 1))), mix = Math.min(9, int(4, l < 20 ? 6 : 9)) + (fresh === 'hidden' || !fresh && l % 5 === 4 && has('hidden', 1) ? '?' : ''), map = [...usable[r() * usable.length | 0]];
  const free = () => map.flatMap((c, i) => c === '.' ? [i] : []), put = (c, n) => { for (; n-- > 0;) { const f = free(); map[f[r() * f.length | 0]] = c } };
  let goal = ''; const bees = () => { const n = int(1, l < 30 ? 2 : 4); for (let i = 0; i < n; i++) put(fresh === 'thick' || has('thick', .4) ? '2' : '1', 1) };
  const any = () => goal = 'n' + 10 * Math.max(kind === 'locks' ? 4 : 2, Math.round((t.moves * 5 - 34) / 10)), some = () => { const n = int(2, Math.min(3, colours - 1)); goal = [...'abc'.slice(0, n)].map(c => c + 10 * int(1, l < 60 ? 2 : 3)).join('') };
  const locks = () => { put('L', int(1, 2)); if (l > 40) put('M', int(0, 2)); if (l > 90) put('N', int(0, 1)) };
  if (kind === 'any') any(); if (kind === 'bees') { bees(); bees() } if (kind === 'colours') some(); if (kind === 'thick') bees(); if (kind === 'hidden') any(); if (kind === 'starts') { any(); if (has('sealed', .7)) put('w', int(2, 4)); put('s', int(2, 4)) }
  if (kind === 'sealed') { any(); put('w', 3) } if (kind === 'flowers') { const n = fresh ? 1 : int(1, 3); put('f', n); goal = 'z' + (fresh ? 3 : int(3, l < 80 ? 5 : 8)) } if (kind === 'locks') { any(); locks() }
  if (kind === 'mixed') { r() < .5 ? any() : some(); bees(); if (has('flowers', .35)) { put('f', 1); goal += 'z' + int(2, 4) } if (r() < .5) put(has('sealed', .5) ? 'w' : 's', int(1, 3)); else if (l > NEW.locks && goal[0] === 'n') locks() }
  const last = map.includes('N') ? 60 : map.includes('M') ? 40 : map.includes('L') ? 20 : 0; // a cell that opens too late is no use
  if (free().length < 8 || last && +(goal.match(/n(\d+)/)?.[1] || 0) < last + 20) return null;
  return [int(1, 99999), colours, mix, goal, map.join('')].join('|');
}
function make(l) {
  if (FIRST[l]) return FIRST[l] + '|' + best(parse(FIRST[l]), 40);
  const r = rng(l * 7919 + 13), t = target(l); let pick = null, off = 1e9;
  for (let n = 0, k = 0; n < TRIES && k < 5000; k++) {
    const line = candidate(l, r); if (!line) continue; const L = parse(line), way = best(L); n++; if (!way) continue;
    const moves = way.length / 2, far = Math.abs(moves - t.moves) / 8 + (moves > 28 || moves < 7 ? 9 : 0); if (far >= off) continue;
    let w = 0; for (let i = 0; i < 24; i++) if (hasty(L, r, 9)) w++;
    const o = far + Math.abs(w / 24 - t.win) * 4; if (o < off) { off = o; pick = [line + '|' + way, w / 24, moves] }
  }
  if (process.env.SHOW && l % 6 === 0) console.log(l, JSON.stringify(t), pick[1], pick[2], pick[0]); return pick[0];
}
if (isMainThread) {
  const out = [], n = cpus().length;
  await Promise.all(Array.from({length: n}, (_, w) => new Promise((ok, no) => new Worker(new URL(import.meta.url), {workerData: {w, n}}).on('message', ([l, s]) => out[l] = s).on('error', no).on('exit', ok))));
  writeFileSync(new URL('levels.js', import.meta.url), '// Made by make-levels.mjs, format in rules.js\nexport const LEVELS = `\n' + out.join('\n') + '\n`.slice(1, -1).split(\'\\n\');\n');
} else for (let l = workerData.w; l < COUNT; l += workerData.n) parentPort.postMessage([l, make(l)]);
