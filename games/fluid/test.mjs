import assert from 'node:assert'; import {readFileSync} from 'node:fs'; import {COUNT, CAP, parse, amount, pour, isDone, solve as way, solved, hard} from './rules.js'; import {wins} from './player.mjs';
const levels = readFileSync(new URL('levels.txt', import.meta.url), 'utf8').trim().split('\n');
// solves every level by the rules of the game, without extra tubes
export function rules() {
  assert.equal(levels.length, COUNT); assert.equal(new Set(levels).size, COUNT);
  levels.forEach((line, l) => {
    assert(/^[12][a-l]+ \d+$/.test(line), 'format ' + l); let {tubes: t, par} = parse(line); const n = {}; for (const c of t.join('')) n[c] = (n[c] || 0) + 1;
    assert(Object.values(n).every(x => x === CAP) && !t.some(isDone), 'fluid ' + l);
    const w = way(t); assert(w && w.length === par, 'no solution ' + l); for (const [i, j] of w) { assert(amount(t[i], t[j])); t = pour(t, i, j) } assert(solved(t), 'fluid ' + l);
  });
  // how hard: a sample of every kind, from all over the game, played by the simulated player
  let a = 5; const rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  for (const [kind, from, to] of [[0, .8, 1], [1, .42, .58], [2, .25, .4]]) {
    const all = levels.map((_, l) => l).filter(l => hard(l) === kind), some = all.filter((_, i) => i % Math.ceil(all.length / 90) === 0);
    const share = some.reduce((s, l) => s + wins(parse(levels[l]).tubes, 40, rnd), 0) / some.length; assert(share >= from && share <= to, `fluid: kind ${kind} is won ${share}`);
  }
}
export async function solve(page, frame, level) { for (const move of way(parse(levels[level]).tubes)) for (const q of move) { const s = await frame.evaluate(q => self.test.spot(q), q); await page.touchscreen.tap(s[0], s[1]); await page.waitForTimeout(60) } }
