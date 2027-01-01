import assert from 'node:assert'; import {readFileSync} from 'node:fs'; import {GUESTS, THINGS, LOOKS, hard, parse, format, won, solve as ways, nearest, givesUp} from './rules.js'; import {effort, share} from './player.js'; import {COUNT, CHALLENGE, SHARE, make, plan, range} from './make-levels.mjs'; import {PICTURES} from './pictures.js';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8').trim().split('\n'), lines = read('levels.txt'), extra = read('challenge.txt'); // the normal levels, the challenge levels
// the wishes once more, written in another way: from where people sit on the screen
function good(s, at) {
  const near = (a, b) => s.seats[a].row === s.seats[b].row && Math.abs(Math.abs(s.seats[a].x - s.seats[b].x) - 1) < 1e-9; assert.equal(new Set(at).size, at.length); assert(at.every((q, i) => !s.cats.includes(q) && (s.fixed[i] < 0 || s.fixed[i] === q)));
  const last = q => { const at = s.seats[q], beside = d => s.seats.some(o => o.row === at.row && Math.abs(o.x - at.x - d) < 1e-9); return !beside(1) || !beside(-1) };
  return s.wish.every((l, g) => { const by = at.map((_, i) => i).filter(i => i !== g && near(at[g], at[i])), t = s.seats[at[g]].tag; return l.every(w => { const k = w.slice(1), yes = k === 'end' && w.length === 4 ? last(at[g]) === (w[0] === '+') : w === 'one' ? !by.length : w === 'two' ? by.length === 2 : /^g\d/.test(w) ? board(s, at[g]).includes(at[+k]) : k === 'cat' ? s.cats.some(c => !s.bags.includes(c) && near(at[g], c)) === (w[0] === '+') : k === 'full' ? board(s, at[g]).every(q => at.includes(q) || s.cats.includes(q)) === (w[0] === '+') : /^[rvb]\d/.test(w) ? (a => w[0] === 'r' ? a === 0 : w[0] === 'v' ? a > 0 : a < 0)(s.seats[at[g]].row - s.seats[at[+k]].row) : /^[nf]\d/.test(w) ? by.includes(+k) === (w[0] === 'n') : ((Object.values(THINGS).includes(k) ? by.some(i => s.has[i] === k) : LOOKS[k] ? by.some(i => LOOKS[k].includes(GUESTS[s.who[i]])) : t === k)) === (w[0] === '+'); return yes }) });
}
// the seats of a bench: side by side without a gap
const board = (s, q) => s.seats.flatMap((o, i) => { const a = s.seats[q], lo = Math.min(a.x, o.x), hi = Math.max(a.x, o.x); if (o.row !== a.row) return []; for (let x = lo; x < hi - 1e-9; x++) if (!s.seats.some(p => p.row === a.row && Math.abs(p.x - x) < 1e-9)) return []; return Math.abs((hi - lo) - Math.round(hi - lo)) < 1e-9 ? [i] : [] });
const bare = line => line.slice(line.indexOf(';')).replace(/[ ;]m\d+$/, ''), pic = (sheet, key) => assert(['', '2', '3', '4', '5'].some(e => PICTURES[sheet + e]?.[key]), sheet + ' ' + key);
// from, to: only a part of the levels
export function rules(from = 0, to = Math.max(COUNT, CHALLENGE)) {
  assert.equal(lines.length, COUNT); assert.equal(extra.length, CHALLENGE); assert.equal(new Set([...lines, ...extra].map(bare)).size, COUNT + CHALLENGE, 'a level twice'); assert(readFileSync(new URL('game.js', import.meta.url), 'utf8').includes(`COUNT = ${COUNT}, CHALLENGE = ${CHALLENGE};`));
  for (const g of GUESTS) { for (const p of ['stand', 'sit', 'ok', 'blink', 'happy', 'sad']) pic('guests', g + '-' + p); pic('icons', g) } for (const t of Object.values(THINGS)) { pic('guests', t); pic('icons', t) }
  for (const [list, ch] of [[lines, false], [extra, true]]) list.slice(from, to).forEach((line, i) => {
    const l = from + i, at_ = (ch ? 'challenge ' : 'level ') + l, s = parse(line), n = s.who.length, awake = s.fixed.filter(q => q < 0).length; assert.equal(format(s), line); assert.equal(new Set(s.who).size, n); assert(n <= s.seats.length - s.cats.length && n <= 10 && awake <= 8, 'too many ' + at_); assert(s.wish.every((w, g) => s.fixed[g] < 0 ? w.length > 0 && w.length < 3 : !w.length), 'wishes ' + at_);
    for (const b of s.benches) pic('benches', s.place + b.n); for (const w of s.wish.flat()) pic('icons', w === 'one' ? 'alone' : w === 'two' ? w : /cat$/.test(w) ? 'kitty' : /\d/.test(w) ? GUESTS[s.who[w.slice(1)]] : w.slice(1));
    const all = ways(s, 500); assert(all.length, 'no way ' + at_); assert(s.wish.flat().every(w => !LOOKS[w.slice(1)] || s.who.some(g => LOOKS[w.slice(1)].includes(GUESTS[g]))), 'look ' + at_); for (const at of all) assert(good(s, at) && won(s, at), 'wrong way ' + at_);
    // whoever is seated by chance is judged the same both ways
    for (let k = 0; k < 40; k++) { const free = s.seats.map((_, i) => [Math.sin(i * 91.7 + k * 13.3 + l), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]).filter(q => !s.cats.includes(q) && !s.fixed.includes(q)), at = s.fixed.map(q => q < 0 ? free.pop() : q); assert.equal(won(s, at), good(s, at)) }
    // the tip always leads to the end, from any mess, in at most one move per guest
    const free = s.seats.map((_, i) => i).filter(q => !s.cats.includes(q) && !s.fixed.includes(q)), at = s.fixed.map(q => q < 0 ? free.shift() : q); let k = 0; while (!won(s, at)) { assert(k++ < n, 'tip ' + at_); const w = nearest(s, at), i = at.findIndex((q, g) => q !== w[g]), o = at.indexOf(w[i]); if (o >= 0) at[o] = at[i]; at[i] = w[i] }
    // flowers never make it impossible
    const t = {...s, wish: s.wish.map(w => [...w])}; for (let g = 0; g < n; g++) { if (s.fixed[g] >= 0) continue; t.wish[g].splice(givesUp(t, g, s.fixed), 1); assert(ways(t).length) }
    const e = effort(s, l + 1), [lo, hi] = range(l, ch, s.mess); assert(e >= lo && e <= hi, `effort ${at_}: ${e}`);
    const part = SHARE(l, ch); if (part) { const p = share(s, s.limit); assert(s.limit >= awake + 3 && (p >= part - .05 || !ch && s.limit === awake * 4 && p > .28) && p < part + .2, `share ${at_}: ${p}`) } else assert(!s.limit);
    if (s.mess) { assert(s.start.every((q, g) => q >= 0 && !s.cats.includes(q) && (s.fixed[g] < 0 || s.fixed[g] === q)) && new Set(s.start).size === n && !won(s, s.start), 'start ' + at_) } else assert.deepEqual(s.start, s.fixed);
    // what is new after 500 is nowhere before, so that levels that are out stay as they are
    if (l < 500) assert(s.who.every(w => w < 18) && !/;[^;]*(g\d|[+-](cat|full)\b)[^;]*(;|$)/.test(line.replace(/^([^;]*;){2}[^;]*/, '')) && !s.bags.length, 'too new ' + at_);
    // nothing comes again soon: places not within four levels, benches not within six, and the same mixture of place and kind not within twenty
    if (ch || l > 107) { const o = list.slice(Math.max(0, l - 6), l).map(parse), k = i => plan(i, ch).place + plan(i, ch).about; assert(o.slice(-4).every(b => b.place !== s.place), 'place again ' + at_); assert(o.filter(b => b.rows === s.rows).length < 2, 'benches again ' + at_) }
    if (ch && l < 30) assert(s.who.every(w => w < 12) && s.has.every(h => ['', 'dog', 'horn', 'cheese'].includes(h)) && !/[ ;|][rvb]\d/.test(line.split(';')[3]) && lines.slice(0, 20).some(x => x.startsWith(s.place)), 'too new ' + at_);
    if (l) { const b = parse(list[l - 1]); assert(b.place !== s.place, 'the same place twice ' + at_); assert(!ch && l < 16 || plan(l, ch).about !== plan(l - 1, ch).about, 'the same kind twice ' + at_) }
  });
  if (from) return;
  // more levels can be made at any time without changing the ones that are out
  for (const l of [0, 7, 19, 50, 99, 140, 321, 499, 500, 1234, 1999]) assert.equal(make(l).line, lines[l]); for (const l of [0, 9, 200, 499, 500, 999]) assert.equal(make(l, 0, true).line, extra[l]); for (const l of [2222, 2999]) for (const ch of [false, true]) assert(good(...(s => [s, ways(s)[0]])(parse(make(l, 0, ch).line))));
}
export async function solve(page, frame, level, challenge = false) { // dragged and tapped in turn
  await frame.waitForFunction(([l, c]) => self.test?.ready(l, c), [level, challenge]); const s = parse((challenge ? extra : lines)[level]), way = nearest(s, s.start);
  for (let i = 0; i < way.length; i++) {
    const at = await frame.evaluate(() => self.test.state()); if (won(s, at)) break; if (at[i] === way[i]) continue; // it can be good earlier, in another way
   
    const [p, q] = await frame.evaluate(([i, q]) => [self.test.guest(i), self.test.seat(q)], [i, way[i]]);
    if (i % 2 && !at.includes(way[i])) { await page.touchscreen.tap(...p); await page.waitForTimeout(60); await page.touchscreen.tap(...q) } else { await page.mouse.move(...p); await page.mouse.down(); await page.mouse.move((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, {steps: 3}); await page.mouse.move(...q, {steps: 3}); await page.waitForTimeout(40); await page.mouse.up() }
    await page.waitForTimeout(60); assert.equal((await frame.evaluate(() => self.test.state()))[i], way[i], 'on the screen, level ' + level); await page.waitForTimeout(380);
  }
}
