import assert from 'node:assert'; import {readFileSync} from 'node:fs'; import * as R from './rules.js'; import {wins, kind} from './players.mjs';
const chunk = k => JSON.parse(readFileSync(new URL('levels/' + k + '.json', import.meta.url))), level = n => R.read(chunk(n / R.CHUNK | 0)[n % R.CHUNK]);
export function rules() {
  let n = 0; for (let k = 0; k < R.COUNT / R.CHUNK; k++) for (const text of chunk(k)) {
    const s = R.read(text); assert.equal(R.write(s), text); const count = {}; for (const c of [...s.grid.flatMap(v => R.isCar(v) ? [v - R.CAR] : R.isBox(v) ? [v - R.BOX] : []), ...s.tunnels.flatMap(t => t.q)]) count[c] = (count[c] || 0) + 1;
    assert(Object.values(count).every(v => v % 3 === 0), 'threes ' + n);
    const way = R.solve(s); assert(way, 'parking ' + n); for (const i of way) { assert(R.canGo(s, i)); R.park(s, R.leave(s, i)); assert(!R.lost(s)) } assert(R.won(s)); n++;
  }
  assert.equal(n, R.COUNT);
  { // as hard as AGENTS.md wants it, checked on some levels with a simulated player; measure.mjs looks at all of them
    const share = {}; for (let n = 20; n < R.COUNT; n++) if (kind(n) === 'normal' ? n % 41 === 0 : n < 700) { const s = level(n), k = kind(n); assert.equal(s.hard, k === 'hard' || k === 'super', 'mark ' + n); (share[k] ||= []).push(wins(s, 'careful', R.rng(n), 40)) }
    const mean = k => share[k].reduce((a, b) => a + b) / share[k].length; assert(mean('normal') > .8 && mean('easy') > .9, 'normal levels too hard'); assert(mean('hard') > .4 && mean('hard') < .6, 'hard levels'); assert(mean('super') > .25 && mean('super') < .42, 'super hard levels');
  }
  for (let n = 0; n < R.COUNT; n += 37) { // power-ups never lose or add a car, and the magnet alone can empty every lot
    const s = level(n), r = R.rng(n), cars = R.left(s); R.shuffle(s, r); assert.equal(R.left(s), cars); for (let i = 0; i < 4; i++) R.park(s, R.leave(s, R.choose(s, r)));
    while (!R.won(s)) { const before = R.left(s) + s.hold.length, out = R.magnet(s); assert(out.length === 3 && new Set(out.map(x => x.id)).size === 3, 'magnet ' + n); assert.equal(R.left(s) + s.hold.length, before - 3) }
  }
}
export async function solve(page, frame, n) { for (const i of R.solve(level(n))) { const [x, y] = await frame.evaluate(i => self.test.spot(i), i); await page.touchscreen.tap(x, y); await page.waitForTimeout(140) } }
