import assert from 'node:assert'; import {play} from './tools/bot.mjs'; import {run} from './tools/test-body.mjs'; import {KIND} from './js/things.js'; import {build, rank, COUNT, ALL} from './js/levels.js';
// the test player wins a selection of levels in time and not too soon; tools/test-levels.mjs checks all of them
export function rules() {
  assert.deepEqual([14, 18, 19, 29, 49, 50, 59, 99, 999].map(rank), [0, 0, 1, 1, 2, 0, 1, 2, 2]);
  for (let n = 19; n < 2000; n += 10) { const L = build(n); assert(L.time >= 20 && L.time < 180, `hole ${n + 1}: ${L.time} s`); } // hard levels: tools/make-hard.mjs --check measures the win rates
  for (let n = COUNT; n < ALL; n += 7) { const L = build(n); assert(L.time >= 15 && L.time <= 180, `hole challenge ${n - COUNT + 1}: ${L.time} s`); assert.equal(L.hard, n % 10 === 9 ? 2 : 1) }
  for (const n of [0, 1, 2, 3, 9, 14, 40, 68, 69, 77, 80, 86, 200, 455, 998, 1003, 1250, 1601, 1998, COUNT, COUNT + 1, COUNT + 400]) { const {won, t} = play(n, {timed: !rank(n)}); assert(won, 'hole ' + (n + 1)); assert(t > 12, `hole ${n + 1}: over after ${t} s`) }
  // physics at the hole; tools/test-body.mjs tries every kind of thing
  for (const k of ['pear', 'bench', 'lamp', 'robot', 'trophy', 'football', 'cherry']) for (const way of ['to', 'across', 'rest']) for (const size of [.6, .9, 1.5, 2.5]) { const x = run(KIND[k], size, way, 1), at = `hole physics ${k} ${size} ${way}`; assert(!x.nan && x.cut < .3 && x.up < 1, at); if (size < 1 && way !== 'across') assert(x.in, at + ' does not fall in'); assert(!x.moving, at + ' does not come to rest') }
}
export async function solve(page, frame) { await frame.evaluate(() => { self.autoplay = true; self.test.go() }); await page.waitForTimeout(3000); await frame.evaluate(() => { const s = self.test.sim; s.time += 90; while (s.goal.list.some(g => g.got < g.need - 1) && !s.over) self.test.ahead(1 / 60) }) }
