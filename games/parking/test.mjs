import assert from 'node:assert'; import {readFileSync} from 'node:fs'; import * as R from './rules.js';
const chunk = k => JSON.parse(readFileSync(new URL('levels/' + k + '.json', import.meta.url))), level = n => R.read(chunk(n / R.CHUNK | 0)[n % R.CHUNK]);
export function rules() {
  let n = 0; for (let k = 0; k < R.COUNT / R.CHUNK; k++) for (const text of chunk(k)) {
    const s = R.read(text); assert.equal(R.write(s), text); const count = {}; for (const c of [...s.grid.flatMap(v => R.isCar(v) ? [v - R.CAR] : R.isBox(v) ? [v - R.BOX] : []), ...s.tunnels.flatMap(t => t.q)]) count[c] = (count[c] || 0) + 1;
    assert(Object.values(count).every(v => v % 3 === 0), 'threes ' + n);
    const way = R.solve(s); assert(way, 'parking ' + n); for (const i of way) { assert(R.canGo(s, i)); R.park(s, R.leave(s, i)); assert(!R.lost(s)) } assert(R.won(s)); n++;
  }
  assert.equal(n, R.COUNT);
  for (let n = 0; n < R.COUNT; n += 37) { // power-ups never lose or add a car, and the magnet alone can empty every lot
    const s = level(n), r = R.rng(n), cars = R.left(s); R.shuffle(s, r); assert.equal(R.left(s), cars); for (let i = 0; i < 4; i++) R.park(s, R.leave(s, R.choose(s, r)));
    while (!R.won(s)) { const before = R.left(s) + s.hold.length, out = R.magnet(s); assert(out.length === 3 && new Set(out.map(x => x.id)).size === 3, 'magnet ' + n); assert.equal(R.left(s) + s.hold.length, before - 3) }
  }
}
export async function solve(page, frame, n) { for (const i of R.solve(level(n))) { const [x, y] = await frame.evaluate(i => self.test.spot(i), i); await page.touchscreen.tap(x, y); await page.waitForTimeout(140) } }
