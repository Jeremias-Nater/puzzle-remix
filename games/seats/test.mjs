import assert from 'node:assert'; import {readFileSync} from 'node:fs'; import {GUESTS, hard, parse, format, won, solve as ways, nearest, givesUp} from './rules.js'; import {effort} from './player.js'; import {COUNT, make} from './make-levels.mjs'; import {PICTURES} from './pictures.js';
const lines = readFileSync(new URL('levels.txt', import.meta.url), 'utf8').trim().split('\n');
// the wishes once more, written in another way: from where people sit on the screen
function good(s, at) {
  const near = (a, b) => s.seats[a].row === s.seats[b].row && Math.abs(Math.abs(s.seats[a].x - s.seats[b].x) - 1) < 1e-9; assert.equal(new Set(at).size, at.length);
  return s.wish.every((l, g) => { const by = at.map((_, i) => i).filter(i => i !== g && near(at[g], at[i])), t = s.seats[at[g]].tag; return l.every(w => { const k = w.slice(1), yes = w === 'one' ? !by.length : w === 'two' ? by.length === 2 : /^[nf]\d/.test(w) ? by.includes(+k) === (w[0] === 'n') : ((['dog', 'horn', 'cheese'].includes(k) ? by.some(i => s.has[i] === k) : t === k)) === (w[0] === '+'); return yes }) });
}
export function rules() {
  assert.equal(lines.length, COUNT); assert.equal(new Set(lines).size, COUNT); assert(readFileSync(new URL('game.js', import.meta.url), 'utf8').includes(`COUNT = ${COUNT};`));
  const parts = ['stand', 'sit', 'ok', 'blink', 'happy', 'sad']; for (const g of GUESTS) { for (const p of parts) assert(PICTURES.guests[g + '-' + p], g + p); assert(PICTURES.icons[g]) }
  lines.forEach((line, l) => {
    const s = parse(line), n = s.who.length; assert.equal(format(s), line); assert.equal(new Set(s.who).size, n); assert(n <= s.seats.length && n <= 8, 'too many ' + l); assert(s.wish.every(w => w.length > 0 && w.length < 3), 'wishes ' + l); for (const b of s.benches) assert(PICTURES.benches[s.place + b.n]); for (const w of s.wish.flat()) assert(PICTURES.icons[w === 'one' ? 'alone' : w === 'two' ? w : /\d/.test(w) ? GUESTS[s.who[w.slice(1)]] : w.slice(1)], w);
    const all = ways(s, 500); assert(all.length, 'no way ' + l); for (const at of all) assert(good(s, at) && won(s, at), 'wrong way ' + l);
    // whoever is seated by chance is judged the same both ways
    for (let k = 0; k < 40; k++) { const at = s.seats.map((_, i) => [Math.sin(i * 91.7 + k * 13.3 + l), i]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]); assert.equal(won(s, at), good(s, at)) }
    // the tip always leads to the end, from any mess, in at most one move per guest
    const at = s.seats.map((_, i) => i).slice(0, n); let k = 0; while (!won(s, at)) { assert(k++ < n, 'tip ' + l); const w = nearest(s, at), i = at.findIndex((q, g) => q !== w[g]), o = at.indexOf(w[i]); if (o >= 0) at[o] = at[i]; at[i] = w[i] }
    // flowers never make it impossible
    const t = {...s, wish: s.wish.map(w => [...w])}; for (let g = 0; g < n; g++) { t.wish[g].splice(givesUp(t, g, Array(n).fill(-1)), 1); assert(ways(t).length) }
    const e = effort(s, l + 1), h = hard(l); assert(h ? e >= 2.3 && e <= 4.2 : e <= 2.2, `effort ${l}: ${e}`);
  });
  // more levels can be made at any time without changing the ones that are out
  for (const l of [0, 7, 19]) assert.equal(make(l).line, lines[l]); for (const l of [20, 49, 99, 777, 1999]) assert(good(...(s => [s, ways(s)[0]])(parse(make(l).line))));
}
export async function solve(page, frame, level) { // dragged and tapped in turn
  await frame.waitForFunction(l => self.test?.ready(l), level); const way = ways(parse(lines[level]))[0];
  for (let i = 0; i < way.length; i++) {
    const [p, q] = await frame.evaluate(([i, q]) => [self.test.guest(i), self.test.seat(q)], [i, way[i]]);
    if (i % 2) { await page.touchscreen.tap(...p); await page.waitForTimeout(60); await page.touchscreen.tap(...q) } else { await page.mouse.move(...p); await page.mouse.down(); await page.mouse.move((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, {steps: 3}); await page.mouse.move(...q, {steps: 3}); await page.waitForTimeout(40); await page.mouse.up() }
    await page.waitForTimeout(60); assert.equal((await frame.evaluate(() => self.test.state()))[i], way[i], 'on the screen, level ' + level); await page.waitForTimeout(380);
  }
}
