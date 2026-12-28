import assert from 'node:assert'; import {readFileSync} from 'node:fs'; import LEVELS from './levels.js';
import {COUNT, SLOTS, parse, clone, free, go, won, lost, atStop, waiting} from './rules.js'; import {rate} from './bot.mjs'; import {ABC, hard, open} from './make-levels.mjs';
const ways = readFileSync(new URL('solutions.txt', import.meta.url), 'utf8').trim().split('\n').map(l => [...l].map(q => ABC.indexOf(q)));
const start = l => parse(LEVELS[l]);
// plays every level to the end by the rules of the game, without power-ups
export function rules() {
  assert.equal(LEVELS.length, COUNT); assert.equal(ways.length, COUNT); assert.equal(new Set(LEVELS).size, COUNT);
  LEVELS.forEach((line, l) => {
    const s = start(l), n = {}; assert(s.c <= 7 && s.r <= 8 && s.color.length <= 62 && s.slots.length === SLOTS, 'size ' + l); for (const q of s.color) n[q] = (n[q] || 0) + 1; for (const b of s.buses) n[b.color] -= b.seats; assert(Object.values(n).every(q => !q), 'seats ' + l); assert(open(line), 'shut in ' + l);
    for (const i of ways[l]) { assert(!lost(s) && free(s).includes(i), 'way ' + l); assert(go(s, i)) } assert(won(s) && !waiting(s), 'not won ' + l);
  });
  // how hard: few games per level, so only the means are checked. All of it: node make-levels.mjs --check
  for (const [h, least, most] of [[0, .8, 1], [1, .42, .58], [2, .25, .4]]) { const all = LEVELS.map((_, l) => l).filter(l => hard(l) === h), l = all.filter((_, i) => i % Math.ceil(all.length / 25) === 0), m = l.reduce((a, l) => a + rate(LEVELS[l], 40, 9).share, 0) / l.length; assert(m >= least && m <= most, 'hard ' + h + ': ' + m) }
  // the rules themselves
  let s = parse('abb/Baa;ab;'); assert.deepEqual(free(s), [0, 1, 2]); assert(s.hidden[3]); assert.deepEqual(go(s, 1), [{who: 1, slot: 0}]); assert(free(s).includes(4) && s.hidden[3]); go(s, 0); assert(!s.hidden[3]); go(s, 4); const t = clone(s);
  assert.deepEqual(go(s, 5), [{who: 5, bus: 0}, {leave: 0}, {who: 1, bus: 1}]); assert.equal(waiting(t), 1); assert.equal(atStop(s), 1); for (const i of free(s)) go(s, i); assert(won(s) && atStop(s) === -1);
  s = parse('b.#;b;2,0,l,bb'); assert.equal(s.at[1], 1); assert.equal(go(s, 1).length, 2); assert.equal(s.at[2], 1); s = parse('bbbbbb;abb;'); for (let i = 0; i < 5; i++) go(s, i); assert(lost(s) && !go(s, 5));
}
export async function solve(page, frame, level) { // taps the way that is known to win
  await frame.waitForFunction(l => self.test?.ready(l), level); let n = 0;
  for (const i of ways[level]) { const [x, y] = await frame.evaluate(i => self.test.spot(i), i); await page.touchscreen.tap(x, y); assert.equal(await frame.evaluate(() => self.test.out()), ++n, 'on the screen, level ' + level) }
}
