import assert from 'node:assert'; import {readFileSync} from 'node:fs'; import LEVELS from './levels.js'; import CHALLENGE from './challenge.js';
import {COUNT, CHALLENGE as MORE, SLOTS, parse, clone, free, go, won, lost, atStop, waiting} from './rules.js'; import {rate} from './bot.mjs'; import {ABC, BASE, hard, open} from './make-levels.mjs';
const [ways, hardWays] = ['solutions.txt', 'challenge.txt'].map(f => readFileSync(new URL(f, import.meta.url), 'utf8').trim().split('\n').map(l => [...l].map(q => ABC.indexOf(q))));
// plays every level to the end by the rules of the game, without power-ups
export function rules() {
  assert.equal(LEVELS.length, COUNT); assert.equal(ways.length, COUNT); assert.equal(CHALLENGE.length, MORE); assert.equal(hardWays.length, MORE); assert.equal(new Set([...LEVELS, ...CHALLENGE]).size, COUNT + MORE);
  for (const [set, known, name] of [[LEVELS, ways, ''], [CHALLENGE, hardWays, 'challenge ']]) set.forEach((line, q) => {
    const l = name + q, s = parse(line), n = {}; assert(s.c <= 7 && s.r <= 8 && s.color.length <= 62 && s.slots.length === SLOTS, 'size ' + l); for (const q of s.color) n[q] = (n[q] || 0) + 1; for (const b of s.buses) n[b.color] -= b.seats; assert(Object.values(n).every(q => !q), 'seats ' + l); assert(open(line), 'shut in ' + l);
    for (const i of known[q]) { assert(!lost(s) && free(s).includes(i), 'way ' + l); assert(go(s, i)) } assert(won(s) && !waiting(s), 'not won ' + l);
  });
  assert(CHALLENGE.slice(0, 30).every(q => q.endsWith(';')), 'no subway in the first challenge levels');
  // how hard: few games per level, so only the means are checked. All of it: node make-levels.mjs --check
  for (const [set, base, h, least, most] of [[LEVELS, 0, 0, .8, 1], [LEVELS, 0, 1, .42, .58], [LEVELS, 0, 2, .25, .4], [CHALLENGE, BASE, 1, .42, .58], [CHALLENGE, BASE, 2, .25, .4]]) { const all = set.map((_, l) => l).filter(l => hard(base + l) === h), l = all.filter((_, i) => i % Math.ceil(all.length / 25) === 0), m = l.reduce((a, l) => a + rate(set[l], 40, 9).share, 0) / l.length; assert(m >= least && m <= most, 'hard ' + h + ': ' + m) }
  // the rules themselves
  let s = parse('abb/Baa;ab;'); assert.deepEqual(free(s), [0, 1, 2]); assert(s.hidden[3]); assert.deepEqual(go(s, 1), [{who: 1, slot: 0}]); assert(free(s).includes(4) && s.hidden[3]); go(s, 0); assert(!s.hidden[3]); go(s, 4); const t = clone(s);
  assert.deepEqual(go(s, 5), [{who: 5, bus: 0}, {leave: 0}, {who: 1, bus: 1}]); assert.equal(waiting(t), 1); assert.equal(atStop(s), 1); for (const i of free(s)) go(s, i); assert(won(s) && atStop(s) === -1);
  s = parse('b.#;b;2,0,l,bb'); assert.equal(s.at[1], 1); assert.equal(go(s, 1).length, 2); assert.equal(s.at[2], 1); s = parse('bbbbbb;abb;'); for (let i = 0; i < 5; i++) go(s, i); assert(lost(s) && !go(s, 5));
}
export async function solve(page, frame, level, challenge = false) { // taps the way that is known to win
  await frame.waitForFunction(([l, c]) => self.test?.ready(l, c), [level, challenge]); let n = 0;
  for (const i of (challenge ? hardWays : ways)[level]) { const [x, y] = await frame.evaluate(i => self.test.spot(i), i); await page.touchscreen.tap(x, y); assert.equal(await frame.evaluate(() => self.test.out()), ++n, 'on the screen, level ' + level) }
}
