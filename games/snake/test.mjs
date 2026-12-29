import assert from 'node:assert'; import {readFileSync} from 'node:fs';
import {ALL, COUNT, PER_FILE, decode, encode, fits, kind, ray, solve as waves, wins} from './levels-lib.mjs'; import {PICTURES, pictureNumber, shown} from './pictures.mjs';
// every level: straight steps, no overlaps, solvable, as hard as planned, the right picture, and no picture twice
export function rules() {
  const levels = []; for (let f = 0; f < ALL / PER_FILE; f++) { const a = JSON.parse(readFileSync(new URL(`levels/${f}.json`, import.meta.url))); assert.equal(a.length, PER_FILE); levels.push(...a) }
  assert.equal(new Set(levels).size, ALL); { const n = levels.filter((_, l) => pictureNumber(l + 1) >= 0).length; assert.equal(PICTURES.length, n); for (const f of ['name', 'fine']) { const a = PICTURES.map(p => p[f]).filter(Boolean); assert.equal(new Set(a).size, a.length, 'a picture twice') } } const share = [[], [], []], tough = [[], [], []]; // tough: the challenge levels
  levels.forEach((text, l) => {
    const v = decode(text), used = new Set(); assert.equal(encode(v), text, 'format ' + l);
    for (const s of v.snakes) { assert(s.length > 1); s.forEach((p, i) => { assert(p >= 0 && p < v.c * v.r && !used.has(p), 'overlap ' + l); used.add(p); if (i) assert.equal(Math.abs(s[i - 1] % v.c - p % v.c) + Math.abs((s[i - 1] / v.c | 0) - (p / v.c | 0)), 1, 'broken snake ' + l) }); assert(!ray(s, v.c, v.r).some(p => s.includes(p)), 'blocks itself ' + l) }
    const w = wins(v); assert(waves(v), 'no solution ' + l); assert(fits(l + 1, v, w), 'not as planned ' + l); assert(shown(l + 1, v), 'not its picture ' + l); (l < COUNT ? share : tough)[kind(l + 1)].push(w);
  });
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length, [normal, hard, top] = share.map(mean); assert(normal > .85 && hard > .45 && hard < .55 && top > .28 && top < .36, [normal, hard, top].join()); assert(Math.min(...share[2], ...tough[2]) >= .25);
  assert.deepEqual(tough.map(a => a.length), [0, 900, 100]); const h = mean(tough[1]), t = mean(tough[2]); assert(h > .45 && h < .55 && t > .28 && t < .36, [h, t].join());
}
export async function solve(page, frame) { for (;;) { const s = await frame.evaluate(() => self.test.free()); if (!s) break; await page.touchscreen.tap(s[0], s[1]); await page.waitForTimeout(60) } }
