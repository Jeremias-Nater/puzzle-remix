import assert from 'node:assert'; import {readFileSync} from 'node:fs'; import LEVELS from './levels.js';
import {COUNT, QUEUES, CAP, parse, clone, free, go, sweep, pull, useful, won, lost} from './rules.js'; import {rate} from './bot.mjs'; import {KINDS, play} from './play-test.mjs'; import {ABC, hard} from './make-levels.mjs';
const ways = readFileSync(new URL('solutions.txt', import.meta.url), 'utf8').trim().split('\n').map(l => [...l].map(q => ABC.indexOf(q)));
// plays every level to the end by the rules of the game, without power-ups
export function rules() {
  assert.equal(LEVELS.length, COUNT); assert.equal(ways.length, COUNT); assert.equal(new Set(LEVELS).size, COUNT);
  LEVELS.forEach((line, l) => {
    const s = parse(line), n = {}; assert(s.c <= 5 && s.r <= 6 && s.color.length <= 40 && s.queue.length === QUEUES, 'size ' + l); s.color.forEach((c, i) => n[c] = (n[c] || 0) + s.size[i]); for (const c of s.queue.flat()) n[c]--; assert(Object.values(n).every(q => !q), 'as many trays as marbles ' + l);
    for (const i of ways[l]) { assert(!lost(s) && go(s, i), 'way ' + l) } assert(won(s) && !s.n, 'not won ' + l);
    const t = parse(line); while (t.at.some(a => a >= 0)) { t.belt.fill(0); t.n = 0; const f = free(t); assert(f.length, 'shut in ' + l); go(t, f[0]) } // with an endless belt every box gets out, whatever the order
  });
  // how hard: few games per level, so only the means are checked. All of it: node make-levels.mjs --check
  for (const [h, least, most] of [[0, .8, 1], [1, .42, .58], [2, .25, .42]]) { const all = LEVELS.map((_, l) => l).filter(l => hard(l) === h), l = all.filter((_, i) => i % Math.ceil(all.length / 25) === 0), m = l.reduce((a, l) => a + rate(LEVELS[l], 40, 9).share, 0) / l.length; assert(m >= least && m <= most, 'hard ' + h + ': ' + m) }
  // the marbles always arrive, for slow and quick players and phones, and never jump onto the belt. More of it: node play-test.mjs
  for (let l = 3, n = 0; l < COUNT; l += 13, n++) { const {end, far} = play(l, KINDS[n % KINDS.length], n % 5 === 4); assert(end < Infinity, 'marbles got stuck, level ' + l); assert.equal(far, 0, 'marbles jumped, level ' + l) }
  // the rules themselves
  let s = parse('aB/bc;ab/bc/aa/bbc;'); assert(s.hidden[1]); assert.deepEqual(free(s).sort(), [2, 3]); assert.equal(go(s, 0), null); assert.deepEqual(go(s, 2).flow, ['in', 1, 'in', 3, 'in', 3]); const t = clone(s); assert.deepEqual(go(s, 0).flow, ['in', 0, 'in', 2, 'in', 2]); assert(s.hidden[1] === false && t.at[0] === 0 && !s.n);
  s = parse('a/a/a/b;baaaaaaaaa/b/b/;'); s.cell[3] = 0; s.at[3] = -1; for (let k = 0; k < 3; k++) go(s, 2 - k); assert.equal(s.n, 9); assert(!lost(s)); const m = sweep(s, 5); assert.equal(m.gone.length, 4); assert.equal(s.n, 5); assert.equal(s.queue[0].length, 6);
  s = parse('ab;ccccc/ddcda/ccba/cbad;'); s.belt[3] = 1; s.n = 1; s.queue[1][0] = 2; const d = pull(s); assert.deepEqual(d.deal.map(l => l[0][1]), [0, 1, 2, 1]); assert.deepEqual(d.flow, [1]); assert.equal(pull(parse('a;a/a/a/b;')), null); // the belt first, then the open boxes; a queue without anything needed stays
  s = parse('a/b;a/ab/a/b;'); assert.deepEqual(useful(s), [0]); s = parse('a/b;b/b/b/aaa;'); s.queue[3].unshift(2); assert.deepEqual(useful(s), []);
  s = parse('a2*1/b;aaa/aaa/bb/b;'); assert.equal(free(s).length, 1); go(s, 1); assert.deepEqual(free(s), [0]); go(s, 0); assert(won(s)); s = parse('#./a.;b/ab/a/a;0,0,r,b'); assert(s.at[1] === 1); go(s, 1); assert.equal(s.n, 2);
}
export async function solve(page, frame, level) { // taps the way that is known to win
  await frame.waitForFunction(l => self.test?.ready(l), level); let n = 0; await frame.evaluate(() => self.test.speed = 4);
  for (const i of ways[level]) { const [x, y] = await frame.evaluate(i => self.test.spot(i), i); await page.touchscreen.tap(x, y); assert.equal(await frame.evaluate(() => self.test.out()), ++n, 'on the screen, level ' + level) }
}
