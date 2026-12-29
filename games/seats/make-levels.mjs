// node make-levels.mjs          writes levels.txt anew (always the same levels)
// node make-levels.mjs --try N  makes N levels without saving them: do they all work out, are they all different, how long does it take
// To add levels later, make COUNT larger: the levels that are out keep their numbers, because every level has its own seed.
import {writeFileSync} from 'node:fs'; import {GUESTS, PLACES, THINGS, seatsOf, judge, taken, solve, format, hard} from './rules.js'; import {rng, effort} from './player.js';
export const COUNT = 20;
const TAGS = ['+tag', '-tag'], ALL = [...TAGS, 'n', 'f', '+thing', '-thing', 'one', 'two'], P = Object.keys(PLACES);
// place, rows, guests, how many wishes of which kind, how many different solutions at most, effort from and to
const FIRST = [
  ['garden', '3/3', 3, ['+tag', '+tag', '+tag'], 9], ['garden', '3/3', 4, ['+tag', 'n'], 4], ['garden', '22/3', 4, ['+tag', 'n', 'f'], 4], ['garden', '3/22', 5, ['+tag', '-tag', 'n', '-thing'], 4], ['garden', '3/2/3', 5, ['+tag', 'n', 'f', '-thing'], 3],
  ['cabin', '3/3', 5, ['+tag', '-tag', 'n', 'two'], 3], ['cabin', '4/22', 5, ['+tag', 'f', 'n', '-thing'], 3], ['cabin', '3/22/3', 6, ['+tag', '-tag', 'n', '+thing'], 3], ['cabin', '4/3', 6, ['+tag', 'n', 'f', '-thing', 'two'], 3], ['cabin', '22/3/22', 6, ['+tag', 'n', 'f', 'one'], 3],
  ['ship', '3/22', 5, ['+tag', '-tag', 'n', '-thing'], 3], ['ship', '3/22/3', 6, ALL, 3], ['ship', '22/4', 6, ALL, 3], ['ship', '4/3', 6, ALL, 3], ['ship', '3/4/3', 7, ALL, 3],
  ['inn', '22/3', 5, ['+tag', '-tag', 'n', 'f'], 3], ['inn', '22/22', 6, ALL, 3], ['inn', '22/3/3', 7, ALL, 3], ['inn', '22/4', 6, ALL, 2], ['inn', '22/3/22', 7, ALL, 1]];
const ROWS = {5: ['3/3', '22/3', '3/22', '4/3', '3/2/3'], 6: ['4/3', '22/4', '3/22/3', '22/22', '22/3/22'], 7: ['3/4/3', '22/3/3', '4/22', '22/3/22', '3/22/3'], 8: ['4/22/3', '22/4/3', '3/4/3', '22/22/22']};
export function plan(l) { if (l < FIRST.length) return FIRST[l]; const place = P[(l / 5 | 0) % 4], h = hard(l), n = h === 2 ? 8 : h ? 7 : l % 10 === 0 ? 5 : 5 + l * 7 % 3, r = ROWS[n].filter(x => place !== 'inn' || x.startsWith('22')); return [place, r[(l * 5 + (l / 10 | 0)) % r.length], n, ALL, h ? 1 : 3] }
const RANGE = [[1, 2.2], [2.3, 4.2], [3.4, 9]]; // moves per guest: normal, hard, super hard
// mirrored benches and equal benches that change places are the same solution
const kinds = (s, ways) => new Set(ways.map(at => { const sit = taken(s, at); return s.benches.map((b, j) => b.row + b.tag + b.n + ':' + sit.filter((g, q) => g >= 0 && s.seats[q].bench === j).sort().join('.')).sort().join('|') })).size;
export function make(l, salt = 0) {
  const [place, rows, n, use, most] = plan(l), h = hard(l);
  for (let k = 0; k < 4000; k++) {
    const r = rng(l * 7919 + k * 31 + salt * 1e6 + 5), any = a => a[r() * a.length | 0], mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a };
    const g = seatsOf(place, rows), at = mix(g.seats.keys()).slice(0, n), s = {place, rows, ...g, who: mix(GUESTS.keys()).slice(0, n), has: Array(n).fill(''), wish: at.map(() => [])}, sit = taken(s, at), tags = [...new Set(g.seats.map(q => q.tag).filter(Boolean))];
    const things = use.some(x => x.endsWith('thing')) ? mix(Object.values(THINGS)).slice(0, n < 6 ? 1 : 2) : []; mix(at.keys()).slice(0, things.length).forEach((q, i) => s.has[q] = things[i]);
    const kind = w => w === 'one' || w === 'two' ? w : w[0] === 'n' || w[0] === 'f' ? w[0] : w[0] + (tags.includes(w.slice(1)) ? 'tag' : 'thing'), about = w => /tag/.test(kind(w)) ? 'tag' : /thing/.test(kind(w)) ? 'thing' : kind(w);
    const can = q => { const all = ['one', 'two', ...tags.flatMap(t => ['+' + t, '-' + t]), ...things.filter(t => t !== s.has[q]).flatMap(t => ['+' + t, '-' + t]), ...at.flatMap((_, o) => o === q ? [] : ['n' + o, 'f' + o])];
      return all.filter(w => use.includes(kind(w)) && judge(s, q, w, at, sit) === 1 && !s.wish[q].some(v => about(v) === about(w) || v === 'one' && !/tag/.test(kind(w)) || w === 'one' && !/tag/.test(kind(v))) && !(/^[nf]\d/.test(w) && s.wish[w.slice(1)].includes(w[0] + q)) && !((w === 'one' || w === 'two') && s.wish.flat().filter(v => v === w).length >= (w === 'one' ? 1 : 2))) };
    let ok = true; for (const q of mix(at.keys())) { const c = can(q); if (!c.length) { ok = false; break } const x = any([...new Set(c.map(kind))]); s.wish[q].push(any(c.filter(w => kind(w) === x))) } if (!ok) continue;
    let ways = solve(s, 1500); if (ways.length >= 1500) continue;
    while (kinds(s, ways) > most) { const o = []; for (let q = 0; q < n; q++) if (s.wish[q].length < 2) for (const w of can(q)) { const left = ways.filter(a => judge(s, q, w, a, taken(s, a)) === 1); if (left.length < ways.length) o.push({q, w, left}) } if (!o.length) break; o.sort((a, b) => a.left.length - b.left.length); const b = o[r() * Math.min(5, o.length) | 0]; s.wish[b.q].push(b.w); ways = b.left }
    if (kinds(s, ways) > most || (l >= 2 && use.some(x => l < 11 && !s.wish.flat().some(w => kind(w) === x)))) continue; // the first levels show every kind they are there for
    const e = effort(s, l + 1), [lo, hi] = RANGE[h]; if (l > 2 && (e < lo || e > (l < 8 ? 1.8 : hi))) continue;
    return {s, line: format(s), ways: kinds(s, ways), effort: e};
  }
  throw Error('no level ' + l);
}
if (process.argv[1]?.endsWith('make-levels.mjs')) {
  const n = process.argv[2] === '--try' ? +process.argv[3] : COUNT, t = Date.now(), out = [], seen = new Set(); let slow = 0;
  for (let l = 0; l < n; l++) { const a = Date.now(); let salt = 0, m = make(l); while (seen.has(m.line.slice(m.line.indexOf(';')))) m = make(l, ++salt); seen.add(m.line.slice(m.line.indexOf(';'))); slow = Math.max(slow, Date.now() - a); out.push(m.line); if (n <= 60) console.log(l + 1, m.line, m.ways, m.effort) }
  if (process.argv[2] !== '--try') writeFileSync(new URL('levels.txt', import.meta.url), out.join('\n') + '\n'); console.log(out.length, 'levels', Date.now() - t, 'ms, slowest', slow);
}
