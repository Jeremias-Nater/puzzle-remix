// node make-levels.mjs          writes levels.txt and challenge.txt anew (always the same levels)
// node make-levels.mjs --try N  makes N levels without saving them: do they all work out, are they all different, how long does it take
// To add levels later, make COUNT or CHALLENGE larger (and the same in game.js): the levels that are out keep their numbers, because every level has its own seed.
// Something new never goes into levels that are out: give it a later level in COMES.
import {writeFileSync} from 'node:fs'; import {availableParallelism} from 'node:os'; import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads'; import {GUESTS, PLACES, THINGS, LOOKS, looks, seatsOf, judge, mood, taken, solve, format, hard, FACE, nearest} from './rules.js'; import {rng, effort, enough, share} from './player.js';
export const COUNT = 500, CHALLENGE = 500;
const TAGS = ['+tag', '-tag'], THING = ['+thing', '-thing'], ENDS = ['+end', '-end'], ALL = [...TAGS, 'n', 'f', ...THING, 'one', 'two', ...ENDS], P = Object.keys(PLACES).slice(0, 6);
// what is new after the first hundred, at which normal level and at which challenge level (counted from 0)
export const COMES = {aquarium: [100, 30], greta: [106, 33], cactus: [115, 37], mess: [124, 42], nils: [133, 50], rows: [142, 56], solo: [153, 64], farm: [164, 72], yuki: [175, 80], cake: [186, 88], front: [201, 96], hugo: [215, 106], hat: [226, 115], market: [241, 126], parrot: [256, 138], amara: [271, 150], glasses: [286, 163], library: [304, 178], viktor: [322, 195], beard: [341, 212], circus: [364, 235], blossom: [391, 265]};
const knows = (x, l, ch) => l >= COMES[x][+ch];
// the first levels, one new thing at a time: place, rows, guests, how many wishes of which kind, how many different solutions at most, and what else
const FIRST = [
  ['garden', '3/3', 3, ['+tag'], 9], ['beach', '3/3', 4, ['+tag', 'n'], 4], ['theatre', '22/3', 4, ['+tag', 'n', 'f'], 4], ['cabin', '3/22', 4, ['+tag', '-tag', 'n', '-thing'], 4], ['inn', '22/3', 5, ['+tag', 'n', 'f', '+thing'], 4], ['ship', '3/2/3', 5, ['+tag', '-tag', 'n', 'two'], 4],
  ['garden', '22/22', 5, ['+tag', 'n', 'f', '-thing'], 3], ['theatre', '3/3', 5, ['+tag', 'n', '+end', '-end'], 3], ['beach', '3/22/3', 6, ['+tag', '-tag', 'n', 'one'], 3], ['cabin', '4/3', 6, ['+tag', 'n', 'f', 'two', ...THING], 3],
  ['ship', '3/4', 5, ['+tag', '-tag', 'n', 'f'], 3, {cats: 1}], ['inn', '22/3/2', 6, ALL, 3], ['garden', '4/22', 5, ['+tag', 'n', 'f', '-thing'], 3, {sleep: 1}], ['beach', '2/3/4', 6, ALL, 3], ['theatre', '22/4', 6, ['+tag', 'n', 'f', ...ENDS, 'two'], 3, {cats: 1}]];
// what a level is mostly about, so that two in a row never feel the same. things: how many carry something; free: how many seats stay empty
const ABOUT = {
  mixed: {use: ALL, free: [1, 3]}, friends: {use: ['n', 'n', 'two', '+tag', '+end'], free: [1, 4]}, quarrel: {use: ['f', 'f', '-tag', '-thing', '+tag'], free: [1, 3]}, pets: {use: [...THING, ...THING, '+tag', 'n'], free: [1, 3], things: 3}, full: {use: ALL.filter(x => x !== 'one'), free: [0, 0]},
  rows: {use: ['r', 'r', 'v', 'b', '+tag', 'n', '-thing'], free: [1, 3]}, party: {use: [...THING, ...THING, 'n', 'f', 'two'], free: [1, 2], things: 4},
  looks: {use: ['+look', '-look', '+look', '-look', '+tag', 'n', 'f'], free: [1, 3]},
  cats: {use: [...TAGS, 'n', 'f', ...ENDS, 'two'], free: [1, 2], cats: 2}, sleepy: {use: [...TAGS, 'n', 'f', 'n', 'f', 'two', ...THING], free: [1, 3], sleep: 2}, corners: {use: [...ENDS, ...ENDS, ...TAGS, 'n', 'f'], free: [1, 3]}, quiet: {use: ['one', 'f', ...TAGS, 'n', '-thing'], free: [2, 4]}, both: {use: ALL, free: [1, 2], cats: 1, sleep: 1}};
const ONE = ['2', '3', '4', '22'], LAYOUTS = [...ONE.flatMap(a => ONE.map(b => `${a}/${b}`)), ...ONE.flatMap(a => ONE.flatMap(b => ONE.map(c => `${a}/${b}/${c}`)))], count = rows => [...rows.replaceAll('/', '')].reduce((a, b) => a + +b, 0);
// from COMES.solo on also seats that stand alone
const SOLO = ['1', '12', '21', '31', '13', '121', '212', '111', ...ONE], ALONE = SOLO.flatMap(a => SOLO.flatMap(b => [`${a}/${b}`, ...SOLO.map(c => `${a}/${b}/${c}`)])).filter(x => x.includes('1') && (x.match(/1/g).length < 4));
const shuffled = (list, seed) => { const r = rng(seed), a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a };
// deals out a list again and again in another order, never the same twice in a row
const deal = (list, k, seed) => { const n = list.length, b = k / n | 0, block = b => shuffled(list, seed + b * 101), now = block(b); if (b && block(b - 1)[n - 1] === now[0]) now.push(now.shift()); if (now[n - 1] === block(b + 1)[0]) [now[n - 1], now[n - 2]] = [now[n - 2], now[n - 1]]; return now[k % n] };
// after the first hundred, and in the challenge: by chance, but none of the last ones again. Every level hangs only on the ones before it
const chain = {false: [], true: []};
function later(l, ch) {
  const c = chain[ch], from = ch ? 0 : 100; if (!ch && !c.length) for (let i = 95; i < 100; i++) c[i] = {place: plan(i).place, about: plan(i).about};
  for (let i = c.length; i <= l; i++) {
    const r = rng(i * 1201 + (ch ? 77003 : 19)), any = a => a[r() * a.length | 0], h = ch ? i % 10 === 9 ? 2 : 1 : hard(i), last = (k, n) => c.slice(Math.max(from && 95, i - n), i).map(x => x[k]);
    const isNew = x => i === COMES[x][+ch], places = [...P, ...['aquarium', 'farm', 'market', 'library', 'circus', 'blossom'].filter(x => knows(x, i, ch))], place = places.find(x => COMES[x] && isNew(x)) || any(places.filter(x => !last('place', places.length > 8 ? 6 : 4).includes(x)).flatMap(x => COMES[x] && i < COMES[x][+ch] + 60 ? [x, x] : [x]));
    const rows = knows('rows', i, ch), seen = knows('hat', i, ch), kinds = (h === 2 ? ['mixed', 'full', 'both', 'sleepy'] : h ? ['mixed', 'full', 'both', 'quarrel', 'corners', 'cats', 'sleepy'] : Object.keys(ABOUT)).concat(h && rows ? ['rows'] : [], h && seen ? ['looks'] : []).filter(x => (rows || x !== 'rows') && (seen || x !== 'looks') && (x !== 'party' || knows('cake', i, ch)));
    const about = isNew('rows') || isNew('front') ? 'rows' : isNew('mess') || isNew('solo') ? ['mixed', 'full'].find(x => !last('about', 1).includes(x)) : ['hat', 'glasses', 'beard'].some(isNew) ? 'looks' : ['cactus', 'cake', 'parrot'].some(isNew) ? 'pets' : any(kinds.filter(x => !last('about', ch && !rows ? 3 : 4).includes(x) && !c.slice(-24).some(o => o.place === place && o.about === x)).concat(any(kinds.filter(x => !last('about', 3).includes(x)))));
    // everybody already sits, but wrong: now and then, never twice within four levels
    const mess = isNew('mess') || knows('mess', i, ch) && !Object.keys(COMES).some(isNew) && !last('mess', 3).includes(true) && r() < .3;
    c[i] = {place, about, mess, fresh: Object.keys(COMES).find(isNew)};
  }
  return c[l];
}
const plans = new Map();
export function plan(l, ch = false) { const k = l + '' + ch; if (!plans.has(k)) plans.set(k, planned(l, ch)); return plans.get(k) }
function planned(l, ch) {
  if (ch || l >= 100) {
    const {place, about, fresh, mess} = later(l, ch), h = ch ? l % 10 === 9 ? 2 : 1 : hard(l), r = rng(l * 613 + (ch ? 50021 : 7)), A = ABOUT[about], n = h === 2 ? 8 : h ? 7 : about === 'party' ? 6 + (r() * 2 | 0) : l % 10 === 0 ? 5 : 5 + (r() * 3 | 0), extra = ['mixed', 'full', 'both', 'quarrel', 'sleepy'].includes(about) ? [...knows('rows', l, ch) ? ['r'] : [], ...knows('front', l, ch) ? ['v', 'b'] : [], ...knows('hat', l, ch) ? ['+look', '-look'] : []] : [];
    const use = [...about === 'rows' && !knows('front', l, ch) ? A.use.filter(x => x !== 'v' && x !== 'b') : A.use, ...extra], cats = A.cats || 0, sleep = A.sleep || 0;
    // benches as none of the last eight levels had them
    const before = Array.from({length: 8}, (_, i) => l - 1 - i).filter(i => i >= (ch ? 0 : 100)).map(i => plan(i, ch).rows), solo = knows('solo', l, ch) && !['cats', 'friends', 'sleepy', 'both'].includes(about) && (fresh === 'solo' || r() < .4);
    const fits = (more, list = solo ? ALONE : LAYOUTS) => list.filter(x => { const f = count(x) - n - cats - sleep; return f >= A.free[0] && f <= A.free[1] + more && (!['inn', 'farm'].includes(place) || x.split('/')[0].length === 2) && (x.match(/[34]/g)?.length || 0) >= Math.max(cats, about === 'corners' || about === 'friends' ? 1 : 0) }), pool = [0, 1, 2, 3, 4, 5].map(m => fits(m)).find(l => l.length > 9) || fits(5), other = pool.filter(x => !before.includes(x)), fit = other.length ? other : pool;
    return {place, rows: fit[r() * fit.length | 0], other: fit, plain: solo ? fits(3, LAYOUTS) : fit, n, use, most: h ? 1 : 3, about, things: A.things ?? (n < 6 ? 1 : 2), cats, sleep, dusk: ['garden', 'cabin', 'ship', 'beach', 'farm', 'market', 'blossom'].includes(place) && r() < .35, fresh, mess, seen: ['hat', 'glasses', 'beard'].filter(x => knows(x, l, ch)),
      guests: 12 + ['greta', 'nils', 'yuki', 'hugo', 'amara', 'viktor'].filter(x => knows(x, l, ch)).length, carried: 3 + ['cactus', 'cake', 'parrot'].filter(x => knows(x, l, ch)).length};
  }
  if (l < FIRST.length) { const [place, rows, n, use, most, more = {}] = FIRST[l]; return {place, rows, n, use, most, about: 'first', things: n < 6 ? 1 : 2, cats: 0, sleep: 0, ...more} }
  const h = hard(l), k = l - FIRST.length, r = rng(l * 613 + 7), kindAt = k => deal(Object.keys(ABOUT).filter(x => !['rows', 'party', 'looks'].includes(x)), k, 41), about = h ? shuffled(['mixed', 'full', 'both'], l).find(x => x !== kindAt(k - 1) && x !== kindAt(k + 1)) : kindAt(k), A = ABOUT[about], n = h === 2 ? 8 : h ? 7 : l % 10 === 0 ? 5 : 5 + (r() * (l < 40 ? 2 : 3) | 0), place = deal(P, k + 3, 17);
  const cats = A.cats || 0, sleep = A.sleep || 0, fits = more => LAYOUTS.filter(x => { const f = count(x) - n - cats - sleep; return f >= A.free[0] && f <= A.free[1] + more && (place !== 'inn' || x.startsWith('22')) && (x.match(/[34]/g)?.length || 0) >= Math.max(cats, about === 'corners' || about === 'friends' ? 1 : 0) }), fit = [0, 1, 2, 3].map(m => fits(m)).find(l => l.length > 3);
  return {place, rows: fit[r() * fit.length | 0], n, use: A.use, most: h ? 1 : 3, about, things: A.things ?? (n < 6 ? 1 : 2), cats, sleep, dusk: ['garden', 'cabin', 'ship', 'beach'].includes(place) && r() < .42};
}
// moves per guest: normal (slowly more until level 100, easy after a hard one), hard, super hard
export const range = (l, ch = false, mess = false) => { const h = ch ? l % 10 === 9 ? 2 : 1 : hard(l); if (ch) l += 100; if (mess) return h === 2 ? [2.4, 9] : h ? [1.7, 4.2] : [.8, 2.2]; return h === 2 ? [3.2, 9] : h ? [2.3, 4.2] : l < 3 ? [0, 9] : l < 8 ? [1, 1.8] : l > 19 && l % 10 === 0 ? [1, 1.6] : [1.1 + .3 * Math.min(1, l / 100), 1.8 + .4 * Math.min(1, l / 100)] };
// mirrored benches and equal benches that change places are the same solution
const kinds = (s, ways) => new Set(ways.map(at => { const sit = taken(s, at); return s.benches.map((b, j) => b.row + b.tag + b.n + ':' + sit.filter((g, q) => g >= 0 && s.seats[q].bench === j).sort().join('.')).sort().join('|') })).size;
// the share of attentive players who win with the moves a level gives: tight in the challenge, generous for hard normal levels, 0: as many moves as they like
// (Jeremias, 2026-12-30: moves instead of a clock, so that everybody can think as long as they want)
export const SHARE = (l, ch = true) => ch ? l % 10 === 9 ? .32 : .52 : [0, .75, .6][hard(l)];
export function make(l, salt = 0, ch = false) {
  const {place, rows: benches, other, plain, n: guests, use, most, about, things: carry, cats: C, sleep, dusk = false, fresh, mess: swaps, seen = [], guests: known = 12, carried = 3} = plan(l, ch), free = ch || l > 2, first = !ch && l < FIRST.length, n = guests + sleep;
  for (let k = 0; k < 9000; k++) {
    const r = rng(l * 7919 + k * 31 + salt * 1e6 + (ch ? 4e7 : 0) + 5), any = a => a[r() * a.length | 0], mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a };
    const list = k < 2500 ? other : plain, rows = other && k > 249 ? list[(Math.max(0, list.indexOf(benches)) + (k / 250 | 0)) % list.length] : benches, mess = swaps && k < 5000; // benches that don't work out are changed
    const cats = mix(Array(count(rows)).keys()).slice(0, C).sort((a, b) => a - b), g = seatsOf(place, rows, cats), at = mix([...g.seats.keys()].filter(q => !cats.includes(q))).slice(0, n), fixed = at.map((q, i) => i >= guests ? q : -1), s = {place, rows, cats, ...g, who: mix(Array(known).keys()).slice(0, n), has: Array(n).fill(''), wish: at.map(() => []), fixed, dusk}, sit = taken(s, at), tags = [...new Set(g.seats.map(q => q.tag).filter(Boolean))], awake = [...Array(guests).keys()];
    if (cats.length > 1 && g.seats[cats[0]].bench === g.seats[cats[1]].bench || C && g.benches.some((b, j) => b.n === 2 && cats.some(q => g.seats[q].bench === j))) continue; // a cat never takes half a bench or two of one
    if (sleep && fixed.some(q => q >= 0 && !g.seats[q].by.length) || sleep > 1 && g.seats[at[guests]].bench === g.seats[at[guests + 1]].bench) continue; // somebody who sleeps has a free seat beside them
    const kindsOf = mix(Object.values(THINGS).slice(0, carried)), things = use.some(x => x.endsWith('thing')) ? carry > 2 ? any(carry > 3 ? [[0, 0, 1, 1], [0, 1, 2, 2], [0, 0, 1, 2]] : [[0, 0, 1], [0, 1, 2], [0, 1, 1]]).map(i => kindsOf[i]) : kindsOf.slice(0, carry) : []; mix(at.keys()).slice(0, things.length).forEach((q, i) => s.has[q] = things[i]);
    const kind = w => w === 'one' || w === 'two' || w.endsWith('end') ? w : FACE.test(w) ? w[0] : w[0] + (tags.includes(w.slice(1)) ? 'tag' : LOOKS[w.slice(1)] ? 'look' : 'thing'), about_ = w => /tag/.test(kind(w)) ? 'tag' : /thing/.test(kind(w)) ? 'thing' : /end/.test(w) ? 'end' : /^[rvb]\d/.test(w) ? 'row' : /look/.test(kind(w)) ? 'look' : kind(w);
    // people seated by chance: a wish that nearly always comes true by itself is none
    const tries = Array.from({length: 50}, () => { const free = mix([...g.seats.keys()].filter(q => !cats.includes(q) && !fixed.includes(q))), a = fixed.map(q => q >= 0 ? q : free.pop()); return [a, taken(s, a)] }), vain = {}, idle = (q, w) => vain[q + w] ??= tries.filter(([a, t]) => judge(s, q, w, a, t) < 0).length < 7;
    const social = w => /^[nf]\d/.test(w) || /thing|look/.test(kind(w)) || w === 'two';
    const can = q => { const all = ['one', 'two', '+end', '-end', ...tags.flatMap(t => ['+' + t, '-' + t]), ...new Set(things.filter(t => t !== s.has[q]).flatMap(t => ['+' + t, '-' + t])), ...at.flatMap((_, o) => o === q ? [] : ['n' + o, 'f' + o]), ...use.includes('r') ? at.flatMap((_, o) => o === q ? [] : ['r' + o, 'v' + o, 'b' + o]) : [], ...seen.flatMap(k => ['+' + k, '-' + k])];
      return all.filter(w => use.includes(kind(w)) && judge(s, q, w, at, sit) === 1 && !(free && idle(q, w)) && !s.wish[q].some(v => about_(v) === about_(w) || v === 'one' && social(w) || w === 'one' && social(v) || v === 'two' && /end/.test(w) || w === 'two' && /end/.test(v)) && !(FACE.test(w) && (s.wish[w.slice(1)].includes(w[0] + q) || s.wish[w.slice(1)].includes({v: 'b', b: 'v'}[w[0]] + q) || s.wish[q].some(v => FACE.test(v) && v.slice(1) === w.slice(1)))) && !((w === 'one' || w === 'two') && s.wish.flat().filter(v => v === w).length >= (w === 'one' ? about === 'quiet' ? 2 : 1 : 2))) };
    let ok = true; for (const q of mix(awake)) { const c = can(q); if (!c.length) { ok = false; break } const have = new Set(c.map(kind)), x = any(use.filter(u => have.has(u))); s.wish[q].push(any(c.filter(w => kind(w) === x))) } if (!ok) continue;
    let ways = solve(s, 1500); if (ways.length >= 1500) continue;
    while (kinds(s, ways) > most) { const o = []; for (const q of awake) if (s.wish[q].length < 2) for (const w of can(q)) { const left = ways.filter(a => judge(s, q, w, a, taken(s, a)) === 1); if (left.length < ways.length) o.push({q, w, left}) } if (!o.length) break; o.sort((a, b) => a.left.length - b.left.length); const b = o[r() * Math.min(5, o.length) | 0]; s.wish[b.q].push(b.w); ways = b.left }
    const all = s.wish.flat(), has = x => all.filter(w => kind(w) === x).length; if (kinds(s, ways) > most || first && l !== 11 && l !== 13 && use.some(x => !has(x))) continue; // the first levels show every kind they are there for
    if (fresh && !(GUESTS.includes(fresh) ? s.who.includes(GUESTS.indexOf(fresh)) : fresh === 'mess' ? mess : fresh === 'solo' ? rows.includes('1') : fresh === 'rows' ? has('r') > 1 : fresh === 'front' ? has('v') && has('b') : PLACES[fresh] || all.some(w => w.slice(1) === fresh))) continue; // what is new here can be seen
    if (sleep && !all.some(w => /^[nf]\d/.test(w) && +w.slice(1) >= guests || s.has.some((t, i) => i >= guests && t && t === w.slice(1)))) continue; // somebody has an opinion about those who sleep
    if (about === 'pets' && has('+thing') + has('-thing') < 3 || about === 'corners' && has('+end') + has('-end') < 2 || about === 'friends' && has('n') + has('two') < 3 || about === 'quarrel' && has('f') < 2 || about === 'quiet' && !has('one') || about === 'rows' && has('r') + has('v') + has('b') < 2 || about === 'looks' && has('+look') + has('-look') < 3 || about === 'party' && has('+thing') + has('-thing') < 4) continue;
    if (mess) { // the places at the start: nearly everybody on a wrong one, and most of them unhappy
      let far = null, most = 0; for (const [a, t] of tries) { const sad = awake.filter(q => mood(s, q, a, t) < 1).length, off = nearest({...s, start: a}, a).filter((q, i) => q !== a[i]).length; if (off >= guests - 1 && sad > most) { most = sad; far = a } } if (most < guests * .6) continue; s.start = far; s.mess = true;
    }
    const e = effort(s, l + 1), [lo, hi] = range(l, ch, mess); if (e < lo || e > hi) continue;
    const part = SHARE(l, ch); if (part) { s.limit = enough(s, part, l + 1); while (share(s, s.limit) < part - .05) s.limit++; if (!ch) s.limit = Math.min(s.limit, guests * 4); if (ch && (s.limit < guests + 3 || s.limit > guests * 3)) continue }
    return {s, line: format(s), ways: kinds(s, ways), effort: e, about};
  }
  throw Error('no level ' + l + ' ' + ch + JSON.stringify(plan(l, ch)));
}
const id = m => m.line.slice(m.line.indexOf(';')).replace(/[ ;]m\d+$/, '');
if (!isMainThread && workerData?.seats) { const {ch, from, to, step} = workerData.seats, out = []; for (let l = from; l < to; l += step) { const t = Date.now(), m = (() => { try { return make(l, 0, ch) } catch (e) { console.log(e.message.slice(0, 90), plan(l, ch).about, plan(l, ch).mess) } })(); if (m) out.push([l, {line: m.line, about: m.about, ways: m.ways, effort: m.effort, ms: Date.now() - t}]) } parentPort.postMessage(out) }
else if (process.argv[1]?.endsWith('make-levels.mjs')) {
  const n = process.argv[2] === '--try' ? +process.argv[3] : 0, seen = new Set(), N = Math.max(2, availableParallelism()), t = Date.now(); // no level twice, not in the other set either
  const all = await Promise.all([false, true].map(async ch => (await Promise.all(Array.from({length: N}, (_, from) => new Promise((ok, no) => new Worker(new URL(import.meta.url), {workerData: {seats: {ch, from, to: n || (ch ? CHALLENGE : COUNT), step: N}}}).on('message', ok).on('error', no))))).flat().sort((a, b) => a[0] - b[0]).map(x => x[1])));
  if (all.some((out, ch) => out.length < (n || (ch ? CHALLENGE : COUNT)))) throw Error('some levels are missing'); all.forEach((out, k) => {
    const ch = !!k; out.forEach((m, l) => { let salt = 0; while (seen.has(id(m))) m = out[l] = {ms: 0, ...make(l, ++salt, ch)}; seen.add(id(m)); if (process.argv.includes('--show')) console.log(l + 1, m.about, m.line, m.ways, m.effort.toFixed(2)) });
    out.forEach((m, l) => { if (m.ms > 30000) console.log('slow', ch, l, m.ms, m.about, m.line) });
    if (!n) writeFileSync(new URL(ch ? 'challenge.txt' : 'levels.txt', import.meta.url), out.map(m => m.line).join('\n') + '\n'); console.log(out.length, ch ? 'challenge levels' : 'levels', 'slowest', Math.max(...out.map(m => m.ms)), 'ms');
  }); console.log(Date.now() - t, 'ms');
}
