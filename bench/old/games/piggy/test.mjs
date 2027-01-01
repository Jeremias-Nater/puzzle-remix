import assert from 'node:assert'; import {readFileSync} from 'node:fs'; import {CHALLENGE, COUNT, parse, tap, done} from './js/rules.js';
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8').trim().split('\n'), levels = read('levels.txt'), tough = read('challenge.txt');
// wins every level with its known solution by the rules of the game, without power-ups
export function rules() {
  assert.equal(levels.length, COUNT); assert.equal(tough.length, CHALLENGE); const all = [...levels, ...tough]; assert.equal(new Set(all.map(x => x.split(' ')[1])).size, all.length, 'no picture twice');
  all.forEach((line, l) => {
    assert(/^\d+ [a-x.]+ ([a-xA-X]\d+)+(\/([a-xA-X]\d+)+)* [0-4a-e]+$/.test(line), 'format ' + l); const s = {...parse(line), wait: []}, n = {}; assert(Number.isInteger(s.h), 'size ' + l);
    for (const c of s.cells) if (c !== '.') n[c] = (n[c] || 0) + 1; for (const f of s.queues.flat()) { assert(f.n > 0); n[f.c] -= f.n } assert(Object.values(n).every(x => x === 0), 'as many bites as pixels ' + l);
    for (const t of s.way) assert(tap(s, t), 'solution ' + l); assert(done(s), 'solution ' + l);
  });
}
// one pig after the other; near the end the game sends the rest by itself
export async function solve(page, frame, level, challenge) {
  await frame.evaluate(() => { self.test.speed = 30 });
  for (const t of parse((challenge ? tough : levels)[level]).way) {
    await frame.waitForFunction(() => self.test.idle() || self.test.rush || !self.test.left); if (await frame.evaluate(() => self.test.rush || !self.test.left)) break;
    const s = await frame.evaluate(t => self.test.spot(t), t); await page.touchscreen.tap(s[0], s[1]); await page.waitForTimeout(60);
  }
}
