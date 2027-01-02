import assert from 'node:assert'; import {play} from './tools/bot.mjs'; import {run} from './tools/test-body.mjs'; import {KIND} from './js/things.js'; import {rank, COUNT} from './js/levels.js'; import {check} from './tools/test-levels.mjs'; import {Sim} from './js/sim.js';
// tools/test-levels.mjs also plays all levels
export function rules() {
  assert.equal(COUNT, 100); assert.deepEqual([14, 18, 19, 29, 49, 50, 59, 99].map(rank), [0, 0, 1, 1, 2, 0, 1, 2]);
  for (let n = 0; n < COUNT; n++) assert.deepEqual(check(n), []);
  for (const n of [0, 1, 2, 5, 9, 14, 19, 40, 68, 77, 99]) { const {won, t} = play(n, {seed: 3}); assert(won, 'hole ' + (n + 1)); assert(t > (n < 3 ? 6 : 15), `hole ${n + 1}: over after ${t} s`) }
  // finding everything of a size makes the hole grow at once, and so does charging up; nothing is pulled in
  { const s = new Sim(3), g = s.goal.list[0]; for (const o of s.items.filter(o => o.kind === g.kind).slice(0, g.need)) { assert.equal(s.me.tier, 0); s.wake(o); s.eat(o, s.me) } assert.equal(s.me.tier, 1);
    const c = new Sim(3); for (const o of c.items.filter(o => o.tier === 0 && !c.want(o))) { if (c.me.tier) break; c.wake(o); c.eat(o, c.me) } assert.equal(c.me.tier, 1); assert.deepEqual(c.fx, {}) }
  // physics at the hole; tools/test-body.mjs tries every kind of thing
  for (const k of ['pear', 'bench', 'lamp', 'robot', 'trophy', 'football', 'cherry']) for (const way of ['to', 'across', 'rest']) for (const size of [.6, .9, 1.5, 2.5]) { const x = run(KIND[k], size, way, 1), at = `hole physics ${k} ${size} ${way}`; assert(!x.nan && x.cut < .3 && x.up < 1, at); if (size < 1 && way !== 'across') assert(x.in, at + ' does not fall in'); assert(!x.moving, at + ' does not come to rest') }
}
export async function solve(page, frame) { await frame.evaluate(() => { self.autoplay = true; self.test.go() }); await page.waitForTimeout(3000); await frame.evaluate(() => { const s = self.test.sim; s.time += 90; while (s.goal.list.some(g => g.got < g.need - 1) && !s.over) self.test.ahead(1 / 60) }) }
