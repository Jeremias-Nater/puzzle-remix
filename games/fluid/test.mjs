import assert from 'node:assert'; import {readFileSync} from 'node:fs'; import {COUNT, CHALLENGE, CAP, parse, amount, pour, isDone, solve as way, solved, hard, tough} from './rules.js'; import {wins} from './player.mjs';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8').trim().split('\n'), levels = read('levels.txt'), extra = read('challenge.txt');
// the same for levels that differ only in the names of the colours and the order of the tubes
const shape = t => { const m = {}; return t.map(s => s.replace(/./g, c => m[c] ??= String.fromCharCode(97 + Object.keys(m).length))) }, own = s => shape([s])[0];
const same = line => shape(parse(line).tubes.sort((a, b) => own(a) < own(b) ? -1 : 1)).join();
// solves every level by the rules of the game, without extra tubes
export function rules() {
  assert.equal(levels.length, COUNT); assert.equal(new Set(levels).size, COUNT); assert.equal(extra.length, CHALLENGE); const seen = new Set(levels.map(same)); for (const s of extra) { assert(!seen.has(same(s)), 'challenge level is there already ' + s); seen.add(same(s)) }
  [...levels, ...extra].forEach((line, l) => {
    assert(/^[12][a-l]+ \d+$/.test(line), 'format ' + l); let {tubes: t, par} = parse(line); const n = {}; for (const c of t.join('')) n[c] = (n[c] || 0) + 1;
    assert(Object.values(n).every(x => x === CAP) && !t.some(isDone), 'fluid ' + l);
    const w = way(t); assert(w && w.length === par, 'no solution ' + l); for (const [i, j] of w) { assert(amount(t[i], t[j])); t = pour(t, i, j) } assert(solved(t), 'fluid ' + l);
  });
  // how hard: a sample of every kind, from all over the game, played by the simulated player
  let a = 5; const rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  for (const [set, rank, kind, from, to] of [[levels, hard, 0, .8, 1], [levels, hard, 1, .42, .58], [levels, hard, 2, .25, .4], [extra, tough, 1, .42, .58], [extra, tough, 2, .25, .4]]) {
    const all = set.map((_, l) => l).filter(l => rank(l) === kind), some = all.filter((_, i) => i % Math.ceil(all.length / 90) === 0);
    const share = some.reduce((s, l) => s + wins(parse(set[l]).tubes, 40, rnd), 0) / some.length; assert(share >= from && share <= to, `fluid: ${set === extra ? 'challenge ' : ''}kind ${kind} is won ${share}`);
  }
}
export async function solve(page, frame, level, challenge) { for (const move of way(parse((challenge ? extra : levels)[level]).tubes)) for (const q of move) { const s = await frame.evaluate(q => self.test.spot(q), q); await page.touchscreen.tap(s[0], s[1]); await page.waitForTimeout(60) } }
