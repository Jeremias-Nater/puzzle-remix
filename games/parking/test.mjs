import assert from 'node:assert'; import {readFileSync} from 'node:fs'; import * as R from './rules.js'; import {wins, kind} from './players.mjs';
const chunk = k => JSON.parse(readFileSync(new URL('levels/' + k + '.json', import.meta.url))), level = n => R.read(chunk(n / R.CHUNK | 0)[n % R.CHUNK]);
export function rules() {
  const all = R.COUNT + R.CHALLENGE, seen = new Set(); let n = 0; for (let k = 0; k < all / R.CHUNK; k++) for (const text of chunk(k)) {
    assert(!seen.has(text), 'twice ' + n); seen.add(text);
    const s = R.read(text); assert.equal(R.write(s), text); const count = {}; for (const c of [...s.grid.flatMap(v => R.isCar(v) ? [v - R.CAR] : R.isBox(v) ? [v - R.BOX] : []), ...s.tunnels.flatMap(t => t.q)]) count[c] = (count[c] || 0) + 1;
    assert(Object.values(count).every(v => v % 3 === 0), 'threes ' + n);
    const way = R.solve(s); assert(way, 'parking ' + n); for (const i of way) { assert(R.canGo(s, i)); R.park(s, R.leave(s, i)); assert(!R.lost(s)) } assert(R.won(s)); n++;
  }
  assert.equal(n, all);
  { // as hard as AGENTS.md wants it, checked on some levels with a simulated player; measure.mjs looks at all of them
    const share = {}; for (let n = 20; n < all; n++) if (kind(n) === 'normal' ? n % 41 === 0 : n < 700 || n >= R.COUNT && n % 13 === 0) { const s = level(n), k = kind(n); assert.equal(s.hard, k === 'hard' || k === 'super', 'mark ' + n); (share[n < R.COUNT ? k : 'challenge ' + k] ||= []).push(wins(s, 'careful', R.rng(n), 40)) }
    const mean = k => share[k].reduce((a, b) => a + b) / share[k].length; assert(mean('normal') > .8 && mean('easy') > .9, 'normal levels too hard'); for (const set of ['', 'challenge ']) { const h = mean(set + 'hard'), s = mean(set + 'super'); assert(h > .4 && h < .6, set + 'hard levels'); assert(s > .25 && s < .42, set + 'super hard levels') }
  }
  for (let n = 0; n < all; n += 37) { // power-ups never lose or add a car, and the magnet alone can empty every lot
    const s = level(n), r = R.rng(n), cars = R.left(s); const cs = s => [...s.grid.filter(v => R.isCar(v) || R.isBox(v)).map(v => R.isBox(v) ? v - R.BOX : v - R.CAR), ...s.tunnels.flatMap((t, k) => t.q.slice(s.next[k]))].sort().join(), was = cs(s); R.shuffle(s, r); assert.equal(R.left(s), cars); assert.equal(cs(s), was, 'mix ' + n); for (let i = 0; i < 4; i++) R.park(s, R.leave(s, R.choose(s, r)));
    while (!R.won(s)) { const before = R.left(s) + s.hold.length, out = R.magnet(s); assert(out.length === 3 && new Set(out.map(x => x.id)).size === 3, 'magnet ' + n); assert.equal(R.left(s) + s.hold.length, before - 3) }
  }
  { // one space left: with six different cars parked no mix helps, so it must not take effect. With a pair among them it does
    const parked = pair => { const s = level(99), seen = {}; for (const [i, v] of s.grid.entries()) if (R.isCar(v) && s.hold.length < 6) { const c = v - R.CAR, n = seen[c] || 0; if (n === 0 && s.hold.length < (pair ? 5 : 6) || n === 1 && pair) { if (n) pair = false; seen[c] = n + 1; s.hold.push({c, id: s.id[i]}); s.grid[i] = R.FREE; s.id[i] = -1 } } assert.equal(s.hold.length, 6); return s };
    const no = parked(false), text = JSON.stringify(no); assert.equal(R.shuffle(no, R.rng(1)), false); assert.equal(JSON.stringify(no), text);
    const yes = parked(true); assert.equal(R.shuffle(yes, R.rng(1)), true); assert(R.open(yes).some(i => yes.hold.filter(x => x.c === yes.grid[i] - R.CAR).length === 2), 'mix with a pair');
  }
}
export async function solve(page, frame, n, challenge) { for (const i of R.solve(level(challenge ? R.COUNT + n : n))) { const [x, y] = await frame.evaluate(i => self.test.spot(i), i); await page.touchscreen.tap(x, y); await page.waitForTimeout(140) } }
