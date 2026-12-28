import assert from 'node:assert'; import {readFileSync} from 'node:fs'; import {COUNT, CAP, parse, amount, pour, isDone, solve as way, solved} from './rules.js';
const levels = readFileSync(new URL('levels.txt', import.meta.url), 'utf8').trim().split('\n');
// solves every level by the rules of the game, without extra tubes
export function rules() {
  assert.equal(levels.length, COUNT); assert.equal(new Set(levels).size, COUNT);
  levels.forEach((line, l) => {
    assert(/^[12][a-l]+ \d+$/.test(line), 'format ' + l); let {tubes: t, par} = parse(line); const n = {}; for (const c of t.join('')) n[c] = (n[c] || 0) + 1;
    assert(Object.values(n).every(x => x === CAP) && !t.some(isDone), 'fluid ' + l);
    const w = way(t); assert(w && w.length === par, 'no solution ' + l); for (const [i, j] of w) { assert(amount(t[i], t[j])); t = pour(t, i, j) } assert(solved(t), 'fluid ' + l);
  });
}
export async function solve(page, frame, level) { for (const move of way(parse(levels[level]).tubes)) for (const q of move) { const s = await frame.evaluate(q => self.test.spot(q), q); await page.touchscreen.tap(s[0], s[1]); await page.waitForTimeout(60) } }
