import assert from 'node:assert'; import {readFileSync} from 'node:fs'; import {COUNT, CHALLENGE, ABC, hard, parse, format, open, move, won, stuck, left, room, settle, fetch3, tidy, clone} from './rules.js'; import {rng, times} from './player.js'; import {ways} from './make-levels.mjs'; import {GOODS} from './goods.js';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8').trim().split('\n'), levels = read('levels.txt'), sols = read('solutions.txt').map(ways), chLevels = read('challenge.txt'), chSols = read('challenge-solutions.txt').map(ways);
// plays every level to the end by the rules of the game, without power-ups
export function rules() {
  assert.equal(levels.length, COUNT); assert.equal(sols.length, COUNT); assert.equal(chLevels.length, CHALLENGE); assert.equal(chSols.length, CHALLENGE); assert.equal(new Set([...levels, ...chLevels].map(l => l.slice(l.indexOf(';')))).size, COUNT + CHALLENGE); assert(GOODS.length <= ABC.length);
  for (const [levels_, sols_, ch] of [[levels, sols], [chLevels, chSols, true]]) levels_.forEach((line, l) => {
    const s = parse(line), n = {}, at = new Set(); assert.equal(format(s), line, 'format ' + l); assert(ch ? s.secs >= 40 && s.secs <= 180 : l < 2 ? !s.secs : s.secs >= 25 && s.secs <= 240, 'time ' + l); if (ch && l < 30) assert(!s.shelves.some(q => q.kind === 'n'), 'too early ' + l);
    for (const q of s.shelves) { for (let k = 0; k < (q.kind === 'n' ? 1 : 3); k++) { const p = q.x + k + ',' + q.y; assert(!at.has(p) && q.x + k < 9 && q.y < 7, 'overlap ' + l); at.add(p) } for (const g of q.layers) { for (const c of g) if (c) { assert(ABC.indexOf(c) < GOODS.length); n[c] = (n[c] || 0) + 1 } assert(!(g[0] && g[0] === g[1] && g[0] === g[2]), 'ready set ' + l) } }
    assert(Object.values(n).every(x => x % 3 === 0), 'threes ' + l); assert(!stuck(s)); for (const m of sols_[l]) { assert(!stuck(s), 'stuck ' + l); assert(move(s, ...m), 'way ' + l) } assert(won(s), 'not won ' + l);
  });
  // the power-ups never lose anything and never leave a level that can't go on
  for (let l = 0; l < COUNT; l += 37) { const s = parse(levels[l]), n = left(s), t = clone(s); for (const m of sols[l].slice(0, 5)) move(t, ...m); while (!won(t)) { const k = left(t); assert(fetch3(t)); tidy(t); assert(left(t) === k - 3 && !stuck(t)) } while (!won(s)) { const k = left(s); assert(fetch3(s)); tidy(s); assert.equal(left(s), k - 3) } assert.equal(s.sets, n / 3) }
  // how hard: the share of simulated players that win at the first try. All levels: node make-levels.mjs --check
  for (const [k, few, many, some] of [[0, .85, 1, [33, 104, 317, 555, 742, 931, 1204, 1555, 1871]], [1, .4, .62, [29, 119, 309, 529, 759, 989, 1229, 1509, 1889]], [2, .25, .42, [49, 199, 449, 749, 999, 1249, 1599, 1999]]]) { const w = some.reduce((a, l) => { const s = parse(levels[l]); assert.equal(hard(l), k); return a + times(s, l + 5000, 40).filter(t => t <= s.secs).length / 40 }, 0) / some.length; assert(w >= few && w <= many, `first tries won, ${k}: ${w}`) }
  for (const [few, many, some] of [[.4, .62, [0, 14, 28, 333, 666, 998]], [.25, .42, [9, 29, 249, 499, 749, 999]]]) { const w = some.reduce((a, l) => { const s = parse(chLevels[l]); return a + times(s, l + 5000, 60).filter(t => t <= s.secs).length / 60 }, 0) / some.length; assert(w >= few && w <= many, `first tries won, challenge: ${w}`) }
  // the rules themselves
  let s = parse('60;00w:ab.cc.|30w:a..|01w*1:bbc|31n:ab'); assert(!move(s, 0, 0, 2, 0) && !move(s, 0, 2, 1, 1) && !move(s, 0, 0, 3, 0)); assert.equal(room(s), 3); assert(open(s, s.shelves[3])); assert.deepEqual(move(s, 0, 0, 1, 1), []); assert.deepEqual(move(s, 3, 0, 1, 2), [{set: 1, kind: 'a'}, {open: 2}, {next: 3}]); assert(open(s, s.shelves[2])); assert.deepEqual(move(s, 0, 1, 1, 0), [{next: 0}]);
  s = parse('60;00w:aab|30w:bcc'); assert(stuck(s)); s = parse('60;00w:ab.ddd|30w:cc.'); assert(stuck(s)); s = parse('60;00w:a..bbc|30w:cc.'); assert(!stuck(s)); assert.equal(settle(s).length, 0);
}
export async function solve(page, frame, level, challenge = false) { // drags the goods along the way that is known to win
  await frame.waitForFunction(([l, c]) => self.test?.ready(l, c), [level, challenge]); await page.waitForTimeout(500); const s = parse((challenge ? chLevels : levels)[level]), show = s => s.shelves.map(q => q.layers.map(l => l.map(k => k || '.').join('')).join('/'));
  for (const [a, i, b, j] of (challenge ? chSols : sols)[level]) {
    const [p, q] = await frame.evaluate(([a, i, b, j]) => [self.test.spot(a, i), self.test.spot(b, j)], [a, i, b, j]); await page.mouse.move(...p); await page.mouse.down(); await page.mouse.move((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); await page.mouse.move(...q); await page.mouse.up();
    move(s, a, i, b, j); assert.deepEqual(await frame.evaluate(() => self.test.state()), show(s), 'on the screen, level ' + level); await page.waitForTimeout(30);
  }
}
