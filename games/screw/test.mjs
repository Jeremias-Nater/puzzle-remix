import assert from 'node:assert'; import {readFileSync, readdirSync} from 'node:fs';
import {ABC, parse, begin, settle, isFree, isLocked, move, won, drillSpot} from './rules.js'; import {COUNT, FILE} from './plan.js';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8').trim().split('\n'), way = l => read('solutions.txt')[l].match(/../g).map(([a, h]) => [ABC.indexOf(a), ABC.indexOf(h)]);
// plays the known solution of every level by the rules, without power-ups
export function rules() {
  const levels = readdirSync(new URL('levels', import.meta.url)).sort((a, b) => parseInt(a) - parseInt(b)).flatMap(f => { const a = read('levels/' + f); assert.equal(a.length, FILE); return a }), ways = read('solutions.txt');
  assert.equal(levels.length, COUNT); assert.equal(ways.length, COUNT); assert.equal(new Set(levels.map(l => l.slice(l.indexOf('|')))).size, COUNT);
  levels.forEach((line, l) => {
    assert(/^\d+\|[5-7][6-9]\|\w+\|\w+\|[\w,:.]+(\|(\w\w)+)?$/.test(line), 'format ' + l); const L = parse(line); let s = begin(L);
    assert(L.holes.length <= 26 && new Set(s.at).size === s.at.length && !s.at.includes(-1), 'holes ' + l); assert(s.p.every((q, i) => q && !(q.cover & s.occ) && settle(L, s, i) === q), 'a plank moves by itself or lies on a screw ' + l);
    assert(drillSpot(L, s), 'no room for the drill ' + l); assert(L.locks.every(([a, p]) => s.at[a] >= 0 && s.p[p]), 'lock ' + l);
    const w = ways[l].match(/../g); assert.equal(w.length, L.par, 'par ' + l);
    for (const [a, b] of w) { const i = ABC.indexOf(a), h = ABC.indexOf(b); assert(!won(s) && s.at[i] >= 0 && !isLocked(L, s, i) && isFree(L, s, h), 'move ' + l); s = move(L, s, i, h) }
    assert(won(s), 'no solution ' + l);
  });
}
export async function solve(page, frame, level) { for (const [i, h] of way(level)) for (const q of [['at', i], ['hole', h]]) { const p = await frame.evaluate(([k, n]) => self.test.hole(k === 'at' ? self.test.at(n) : n), q); await page.touchscreen.tap(p[0], p[1]); await page.waitForTimeout(60) } } // win the level on the screen
