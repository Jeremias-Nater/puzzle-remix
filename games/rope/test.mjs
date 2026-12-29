import assert from 'node:assert'; import {readFileSync} from 'node:fs';
import {COUNT, TOUGH, parse, format, clone, rest, place, lift, frame, movable, empty, won, take} from './rules.js'; import {rope, settle, crossings, step, heat, HIGH} from './ropes.js'; import {run, rng, share} from './bot.mjs'; import {follow, readWay, hard, NEW, LATER} from './make-levels.mjs';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8').trimEnd().split('\n'), LEVELS = read('levels.txt'), WAYS = read('solutions.txt'), TOUGHS = read('challenge.txt'), LATERS = read('challenge-solutions.txt');
export function rules() {
  assert.equal(LEVELS.length, COUNT); assert.equal(WAYS.length, COUNT); assert.equal(TOUGHS.length, TOUGH); assert.equal(LATERS.length, TOUGH); assert.equal(new Set([...LEVELS, ...TOUGHS]).size, COUNT + TOUGH);
  for (const [set, first, tough] of [[LEVELS, NEW, false], [TOUGHS, LATER, true]]) set.forEach((line, l) => {
    const w = parse(line), name = (tough ? 'challenge ' : '') + l, pins = w.ropes.flatMap(r => r.pins); assert(w.w <= 5 && w.h <= 7 && w.ropes.length >= 2 && w.ropes.length <= 10 && w.time >= 15 && w.time <= 120, 'size ' + name); assert.equal(new Set(pins.map(q => q.s)).size, pins.length, 'two pins in a slot ' + name); assert(!pins.some(q => w.closed.includes(q.s))); assert.equal(new Set(w.ropes.map(r => r.color)).size, w.ropes.length, 'colours ' + name);
    const c = crossings(w.left); for (const r of w.left) assert(c.some(q => q[0] === r.id || q[1] === r.id), 'a rope is free at the start ' + name); // every rope is part of the tangle
    for (const [key, has] of [['bolt', pins.some(q => q.bolt)], ['shut', w.closed.length], ['lock', w.ropes.some(r => r.lock >= 0)], ['three', w.ropes.some(r => r.pins.length > 2)], ['ice', w.ropes.some(r => r.ice)]]) if (l < first[key]) assert(!has, key + ' too early ' + name);
  });
  // the known way wins. All of it, and how hard the levels are: node make-levels.mjs --check
  for (let l = 0; l < COUNT; l += l < 60 ? 6 : 61) assert(follow(parse(LEVELS[l]), readWay(WAYS[l])), 'way ' + l); for (let l = 0; l < TOUGH; l += 61) assert(follow(parse(TOUGHS[l]), readWay(LATERS[l])), 'challenge way ' + l);
  for (const [set, h, tough, least, most] of [[LEVELS, 0, false, .85, 1], [LEVELS, 1, false, .4, .65], [LEVELS, 2, false, .25, .45], [TOUGHS, 1, true, .4, .65], [TOUGHS, 2, true, .25, .45]]) { const all = set.map((_, l) => l).filter(l => hard(l, tough) === h), l = all.filter((_, i) => i % Math.ceil(all.length / 8) === 0), r = rng(4), m = l.reduce((a, l) => { const w = parse(set[l]); return a + share(Array.from({length: 4}, () => run(w, r, 60)?.time ?? null), w.time) }, 0) / l.length; assert(m >= least - .08 && m <= most + .08, `hard ${h}: ${m}`) }
  // the rules themselves: carried over another rope and back, a pin leaves no trace; carried under and over, two ropes hook into each other
  const at = (w, s) => { let i = -1; w.left.forEach((r, k) => r.pins.forEach(q => { if (q.s === s) i = k })); return i }, make = l => { const w = parse('4,4,60||' + l); return w };
  { const a = rope([[0, 0], [0, 3]], 0), b = rope([[1, 1], [2, 1]], 1), l = [a, b], go = (r, k, x, y) => { r.pins[k].to = [x, y]; settle(l); return crossings(l).length }; assert.equal(go(b, 0, -1, 1), 1); assert.equal(go(b, 0, 1, 1), 0); go(b, 0, -1, 1); assert.equal(go(a, 0, 3, 0), 1); assert.equal(go(a, 0, 3, 1), 2, 'hooked'); assert.equal(go(a, 0, 0, 0), 1); assert.equal(go(b, 0, 1, 1), 0) }
  { const w = clone(parse(LEVELS[0])); rest(w); const n = w.left.length, r = w.left[0], k = r.pins.findIndex((_, k) => movable(w, r, k)), s = r.pins[k].s; lift(w, r, k); for (let i = 0; i < 60; i++) frame(w); assert(!w.still && r.pins[k].z > .5, 'held up'); place(w, r, k, s); rest(w); assert(w.still); while (w.left.length) take(w, w.left[0]); assert(won(w) && n) }
  assert.equal(format(parse(LEVELS[9])).split('|')[0], LEVELS[9].split('|')[0]);
}
export async function solve(page, frame, level, challenge) { // taps the way that is known to win
  await frame.waitForFunction(([l, c]) => self.test?.ready(l, c), [level, challenge], {timeout: 60000}); await frame.evaluate(() => { self.test.speed = 4 });
  for (const [r, k, s] of readWay((challenge ? LATERS : WAYS)[level])) {
    if (!await frame.evaluate(r => self.test.has(r), r)) continue; const [a, b] = await frame.evaluate(([r, k, s]) => [self.test.spot(self.test.pin(r, k)), self.test.spot(s)], [r, k, s]);
    await page.touchscreen.tap(...a); await page.touchscreen.tap(...b); assert.equal(await frame.evaluate(([r, k]) => self.test.pin(r, k), [r, k]), s, 'on the screen, level ' + level); await frame.waitForFunction(() => self.test.calm(), null, {timeout: 60000});
  }
}
