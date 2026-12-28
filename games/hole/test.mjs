import assert from 'node:assert'; import {play} from './tools/bot.mjs'; import {build, rank} from './js/levels.js';
// the test player wins a selection of levels in time and not too soon; tools/test-levels.mjs checks all 1000
export function rules() {
  assert.deepEqual([14, 18, 19, 29, 49, 50, 59, 99, 999].map(rank), [0, 0, 1, 1, 2, 0, 1, 2, 2]);
  for (let n = 19; n < 1000; n += 10) { const L = build(n); assert(L.time >= 20 && L.time < 180, `hole ${n + 1}: ${L.time} s`); } // hard levels: tools/make-hard.mjs --check measures the win rates
  for (const n of [0, 1, 2, 3, 9, 14, 40, 68, 69, 77, 80, 86, 200, 455, 998]) { const {won, t, s} = play(n, {timed: true}); assert(won, 'hole ' + (n + 1)); assert(s.goal.type === 'bonus' || t > 12, `hole ${n + 1}: over after ${t} s`) }
}
export async function solve(page, frame) { await frame.evaluate(() => { self.autoplay = true; self.test.go() }); await page.waitForTimeout(3000); await frame.evaluate(() => { const s = self.test.sim; while (s.goal.list.some(g => g.grow ? s.me.tier < g.need - 1 : g.got < g.need - 1) && !s.over) self.test.ahead(1 / 60) }) }
