import assert from 'node:assert'; import {readFileSync, existsSync} from 'node:fs'; import {COUNT, CHALLENGE, SLOTS, ABC, E, hard, tough, parse, layout, formatLayout, cover, game, take, back, free, canTake, won, lost, wish, grant, shuffle, rescue, clone} from './rules.js'; import {chance, rng} from './player.js'; import {ICONS, COLORS} from './icons.js';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8').trimEnd().split('\n'), ways = l => [...l].map(c => c.charCodeAt(0) - 40), layouts = read('layouts.txt'), levels = read('levels.txt'), sols = read('solutions.txt').map(ways), chLevels = read('challenge.txt'), chSols = read('challenge-solutions.txt').map(ways);
// plays every level to the end by the rules of the game, without power-ups
export function rules() {
  assert.equal(levels.length, COUNT); assert.equal(sols.length, COUNT); assert.equal(chLevels.length, CHALLENGE); assert.equal(chSols.length, CHALLENGE); assert.equal(new Set([...levels, ...chLevels]).size, COUNT + CHALLENGE); assert.equal(COLORS.length, ICONS.length); assert(ICONS.length <= ABC.length);
  layouts.forEach((l, n) => { const t = layout(l), c = cover(t); assert.equal(formatLayout(t), l); assert(t.length % 3 === 0 && t.length >= 9 && t.length <= 105, 'size ' + n); t.forEach((q, i) => { assert(q.x >= 0 && q.y >= 0 && q.x <= 6 * E && q.y <= 61, 'outside ' + n); for (let j = 0; j < i; j++) assert(t[j].z !== q.z || Math.abs(t[j].x - q.x) >= E || Math.abs(t[j].y - q.y) >= E, 'two in one place ' + n); if (q.z) assert(c.under[i].length, 'in the air ' + n) }) });
  for (const [lines, ways_, ch] of [[levels, sols], [chLevels, chSols, true]]) lines.forEach((line, l) => {
    const s = parse(line, layouts), n = {}; assert.equal(s.kind.length, s.t.length, 'length ' + l); for (const k of s.kind) { assert(k >= 0 && k < ICONS.length); n[k] = (n[k] || 0) + 1 } assert(Object.values(n).every(x => x % 3 === 0), 'threes ' + l); if (ch && l < 30 || !ch && l < 24) assert(!s.hidden.some(Boolean) && !s.ice.some(Boolean), 'too early ' + l); assert.equal(ways_[l].length, s.t.length);
    for (const i of ways_[l]) { assert(take(s, i), 'way ' + l); assert(!lost(s), 'full ' + l) } assert(won(s), 'not won ' + l);
  });
  // the power-ups never lose a tile, and nobody is ever left without a tile to take
  const r = rng(5); for (let l = 3; l < COUNT; l += 41) {
    let s = parse(levels[l], layouts), all = s.kind.slice().sort().join(); for (let k = 0; !won(s) && k < 400; k++) { const open = s.t.map((_, i) => i).filter(i => canTake(s, i)); assert(open.length, 'stuck ' + l);
      if (s.tray.length >= SLOTS - 1) { const n = s.left + s.tray.length + s.side.length; if (r() < .5) { grant(s, wish(s)); assert.equal(s.left + s.tray.length + s.side.length, n - 3) } else { assert.equal(rescue(s).length, 3); assert.equal(s.left + s.tray.length + s.side.length, n) } continue }
      if (r() < .1) { shuffle(s, r); assert.equal(s.kind.slice().sort().join(), all) } const i = open[r() * open.length | 0], was = clone(s), side = s.side.includes(i), log = take(s, i); if (!log.set && !log.thaw.length && r() < .3) { back(s, i, side); for (const x of ['tray', 'gone', 'load', 'left']) assert.deepEqual(s[x], was[x], 'back ' + l) } } assert(won(s), 'won with help ' + l);
  }
  // how hard: the share of simulated players that win at the first try. All levels: node make-levels.mjs --check
  for (const [lines, rank, h, few, many, some] of [[levels, hard, 0, .8, 1, [7, 33, 104, 317, 555, 742, 931, 1204, 1555, 1871]], [levels, hard, 1, .4, .62, [29, 119, 309, 529, 759, 989, 1229, 1509, 1889]], [levels, hard, 2, .25, .43, [49, 199, 449, 749, 999, 1249, 1599, 1999]], [chLevels, tough, 1, .4, .62, [0, 14, 28, 333, 666, 998]], [chLevels, tough, 2, .25, .43, [9, 29, 249, 499, 749, 999]]]) {
    const w = some.reduce((a, l) => { assert.equal(rank(l), h); return a + chance(parse(lines[l], layouts), l + 5000, 150) }, 0) / some.length; assert(w >= few && w <= many, `first tries won, ${h}: ${w}`) }
  // the rules themselves: a tile that is covered or frozen stays; three alike go and break the ice that lies free
  const t = layout('0080g0o0/00'), s = game(t, [1, 1, 1, 2, 2].slice(0, t.length), [], [0, 0, 0, 1, 0]); assert(!free(s, 0) && !take(s, 0) && !take(s, 3)); assert.equal(take(s, 1).at, 0); assert.equal(take(s, 4).at, 1); const q = take(s, 2); assert.deepEqual([q.at, q.set], [1, null]); const e = take(s, 0); assert.deepEqual([e.at, e.set, e.thaw, s.tray], [2, [1, 2, 0], [3], [4]]);
  const a = parse(levels[0], layouts); while (!lost(a) && a.left) { const i = a.t.findIndex((_, i) => canTake(a, i)); take(a, i) } assert.equal(JSON.parse(readFileSync(new URL('game.json', import.meta.url))).offline.every(f => existsSync(new URL(f, import.meta.url))), true);
}
export async function solve(page, frame, level, challenge = false) { // taps the tiles along the way that is known to win
  await frame.waitForFunction(([l, c]) => self.test?.ready(l, c), [level, challenge]); await page.waitForTimeout(700); const s = parse((challenge ? chLevels : levels)[level], layouts);
  for (const i of (challenge ? chSols : sols)[level]) { const p = await frame.evaluate(i => self.test.spot(i), i); await page.touchscreen.tap(...p); take(s, i); assert.equal(await frame.evaluate(() => self.test.state()), [s.left, s.tray.length, s.sets].join(), 'on the screen, level ' + level); await page.waitForTimeout(30) }
}
