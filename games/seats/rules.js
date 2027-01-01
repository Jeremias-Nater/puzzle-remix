// Well Seated: rows of benches, guests with wishes. Without a screen; used by the game, the tests and make-levels.mjs.
// A level is one line: place;rows;guests;wishes[;more]   e.g.  garden;22/3;0,4d,7;+tree f1|n0|;c4 s2@1
//   rows      from the back to the front, one digit per bench: how many can sit on it
//   guests    numbers in GUESTS, with a letter for what they carry (THINGS)
//   wishes    per guest: +tree at such a place, -tree not there, +dog / -dog beside somebody who carries it or not,
//             n1 beside guest 1 of this level (counted from 0), f1 not beside, r1 in the same row as guest 1, v1 in a row further forward, b1 in one further back, one: nobody beside, two: somebody on both sides,
//             +hat / -hat beside somebody with something on their head or not, the same for glasses and beard (LOOKS),
//             g1 on the same bench as guest 1, +end at the end of a bench, -end not there, +cat / -cat beside a sleeping cat or not, +full: no empty seat on the bench (cats and suitcases fill theirs), -full: at least one
//   more      c4: a cat sleeps on seat 4, nobody can sit there and it counts as nobody; k4: the same with a suitcase; s2@1: guest 2 is asleep on seat 1 and stays there, without wishes; dusk: in the evening;
//             o4,1,0: everybody sits already, guest 0 on seat 4 and so on, and only has to change places;
//             m21: only hard levels and the challenge: everybody has to sit well after 21 moves
export const GUESTS = ['rosa', 'kuno', 'hedi', 'anton', 'frieda', 'emil', 'gerda', 'otto', 'selma', 'yusuf', 'mira', 'paul', 'greta', 'nils', 'yuki', 'hugo', 'amara', 'viktor', 'lotte', 'carlos', 'priya', 'finn', 'nadia', 'werner'], THINGS = {d: 'dog', h: 'horn', c: 'cheese', k: 'cactus', t: 'cake', p: 'parrot', g: 'guitar', b: 'teddy', f: 'fishbowl'}, GAP = .4;
// how the guests look, as they are drawn (art/people.py); a moustache counts as a beard
export const LOOKS = {hat: ['anton', 'otto', 'selma', 'mira', 'greta', 'hugo', 'carlos', 'finn', 'nadia'], glasses: ['hedi', 'gerda', 'paul', 'amara', 'lotte', 'werner'], beard: ['kuno', 'anton', 'emil', 'otto', 'yusuf', 'nils', 'hugo', 'viktor', 'carlos', 'werner']};
// what is special about a place: per row (back, middle, front), or per bench of the back row
export const PLACES = {garden: [['tree'], [''], ['flower']], cabin: [['window'], [''], ['door']], ship: [['shade'], [''], ['wave']], inn: [['stove', 'window'], [''], ['door']], beach: [['palm'], [''], ['castle']], theatre: [['popcorn'], [''], ['star']],
  aquarium: [['fish'], [''], ['turtle']], farm: [['barn', 'hay'], [''], ['chick']], market: [['heart'], [''], ['snowman']], library: [['books'], ['lamp'], ['globe']], circus: [['balloon'], [''], ['ball']], blossom: [['blossom'], [''], ['lantern']],
  space: [['planet'], [''], ['rocket']], jungle: [['waterfall'], [''], ['fire']], cafe: [['cupcake'], [''], ['teapot']], hall: [['crown'], [''], ['knight']], station: [['train'], [''], ['clock']], pool: [['slide'], [''], ['duck']]};
export const FACE = /^[nfrvbg]\d/; // wishes about another guest
export const hard = l => l < 15 || l % 10 < 9 ? 0 : l % 50 === 49 ? 2 : 1;

export function seatsOf(place, rows, cats = [], bags = []) { // {x, row (0 back to 2 front), bench, tag, end, cat: taken by a cat or a suitcase, by: the seats beside it where somebody can sit, pet: a cat beside it}
  const seats = [], benches = [], list = rows.split('/'), at = list.length === 1 ? [1] : list.length === 2 ? [0, 2] : [0, 1, 2];
  list.forEach((r, k) => { const row = at[k], n = [...r].map(Number), all = n.reduce((a, b) => a + b, 0) + GAP * (n.length - 1), T = PLACES[place][row]; let x = -all / 2;
    n.forEach((m, j) => { const tag = T[Math.min(j, T.length - 1)], b = benches.length; benches.push({x: x + m / 2, n: m, row, tag}); for (let i = 0; i < m; i++) { const q = seats.length; seats.push({x: x + i + .5, row, bench: b, tag, end: !i || i === m - 1, cat: cats.includes(q), by: [i ? q - 1 : -1, i < m - 1 ? q + 1 : -1].filter(v => v >= 0 && !cats.includes(v)), pet: [i ? q - 1 : -1, i < m - 1 ? q + 1 : -1].some(v => cats.includes(v) && !bags.includes(v))}) } x += m + GAP }) });
  return {seats, benches};
}
export function parse(line) {
  const [place, rows, guests, wishes, more = ''] = line.split(';'), m = more.split(' ').filter(Boolean), cats = m.filter(x => /^[ck]\d/.test(x)).map(x => +x.slice(1)), bags = m.filter(x => /^k\d/.test(x)).map(x => +x.slice(1)), who = guests.split(',').map(g => parseInt(g)), fixed = who.map(() => -1);
  for (const x of m) if (/^s\d/.test(x)) { const [g, q] = x.slice(1).split('@'); fixed[g] = +q }
  const o = m.find(x => /^o\d/.test(x)), start = o ? o.slice(1).split(',').map(Number) : fixed;
  return {start, mess: !!o, place, rows, cats, bags, ...seatsOf(place, rows, cats, bags), who, has: guests.split(',').map(g => THINGS[g.at(-1)] || ''), wish: wishes.split('|').map(w => w ? w.split(' ') : []), fixed, dusk: m.includes('dusk'), limit: +(m.find(x => /^m\d/.test(x))?.slice(1) || 0)};
}
export const format = s => [s.place, s.rows, s.who.map((g, i) => g + (Object.keys(THINGS).find(k => THINGS[k] === s.has[i]) || '')).join(), s.wish.map(w => w.join(' ')).join('|'), [...s.cats.map(q => (s.bags?.includes(q) ? 'k' : 'c') + q), ...s.fixed.flatMap((q, g) => q >= 0 ? [`s${g}@${q}`] : []), ...s.dusk ? ['dusk'] : [], ...s.mess ? ['o' + s.start.join()] : [], ...s.limit ? ['m' + s.limit] : []].join(' ')].join(';').replace(/;$/, '');

export const looks = (guest, k) => LOOKS[k].includes(GUESTS[guest]);
const CARRIED = new Set(Object.values(THINGS));
// at[guest]: the seat, or -1; s.start is where everybody is at first. sit[seat]: the guest, or -1
export const taken = (s, at) => { const sit = Array(s.seats.length).fill(-1); at.forEach((q, g) => { if (q >= 0) sit[q] = g }); return sit };
// one wish: 1 fulfilled, 0 not yet (somebody is still missing), -1 broken
export function judge(s, g, w, at, sit) {
  const q = at[g]; if (q < 0) return 0; const by = s.seats[q].by, open = at.includes(-1) && by.some(b => sit[b] < 0), k = w.slice(1);
  if (w === 'one') return by.some(b => sit[b] >= 0) ? -1 : 1;
  if (w === 'two') return by.length < 2 ? -1 : by.every(b => sit[b] >= 0) ? 1 : open ? 0 : -1;
  if (w[0] === 'n') return at[k] < 0 ? open ? 0 : -1 : by.includes(at[k]) ? 1 : -1;
  if (w[0] === 'f') return by.includes(at[k]) ? -1 : 1;
  if (w[0] === 'g' && /\d/.test(k)) { const b = s.seats[q].bench; return at[k] < 0 ? s.seats.some((o, i) => o.bench === b && !o.cat && sit[i] < 0) ? 0 : -1 : s.seats[at[k]].bench === b ? 1 : -1 }
  if (k === 'cat') return s.seats[q].pet === (w[0] === '+') ? 1 : -1;
  if (k === 'full') { const b = s.seats[q].bench, free = s.seats.some((o, i) => o.bench === b && !o.cat && sit[i] < 0); return w[0] === '-' ? free ? 1 : -1 : !free ? 1 : at.includes(-1) ? 0 : -1 }
  if (/^[rvb]\d/.test(w)) { if (at[k] < 0) return 0; const d = s.seats[q].row - s.seats[at[k]].row; return (w[0] === 'r' ? !d : w[0] === 'v' ? d > 0 : d < 0) ? 1 : -1 }
  if (CARRIED.has(k) || LOOKS[k]) { const yes = by.some(b => sit[b] >= 0 && (LOOKS[k] ? looks(s.who[sit[b]], k) : s.has[sit[b]] === k)); return w[0] === '-' ? yes ? -1 : 1 : yes ? 1 : open ? 0 : -1 }
  if (k === 'end') return s.seats[q].end === (w[0] === '+') ? 1 : -1;
  return (s.seats[q].tag === k) === (w[0] === '+') ? 1 : -1;
}
export const mood = (s, g, at, sit) => at[g] < 0 ? 0 : s.wish[g].reduce((m, w) => Math.min(m, judge(s, g, w, at, sit)), 1);
export const won = (s, at) => { const sit = taken(s, at); return at.every((q, g) => q >= 0 && mood(s, g, at, sit) === 1) };

// up to `cap` ways to seat everybody
export function solve(s, cap = 1) {
  const at = [...s.fixed], sit = taken(s, at), out = [], weight = g => s.wish[g].reduce((t, w) => t + (w === 'two' || w === 'one' ? 3 : w === '+end' || w === '+full' ? 2 : w[0] === '+' ? 5 : w[0] === 'n' ? 3 : 1), 0), order = [...at.keys()].filter(g => at[g] < 0).sort((a, b) => weight(b) - weight(a));
  const whole = s.wish.some(w => w.some(x => /full$/.test(x) || /^g\d/.test(x))), n = order.length, dep = at.map((_, g) => [...at.keys()].filter(q => s.wish[q].some(w => FACE.test(w) && +w.slice(1) === g))), fine = g => g < 0 || at[g] < 0 || mood(s, g, at, sit) >= 0;
  (function go(i) { if (out.length >= cap) return; if (i === n) { if (won(s, at)) out.push([...at]); return }
    const g = order[i]; for (let q = 0; q < sit.length; q++) if (sit[q] < 0 && !s.seats[q].cat) { at[g] = q; sit[q] = g; if (fine(g) && s.seats[q].by.every(b => fine(sit[b])) && dep[g].every(fine) && (!whole || sit.every((o, b) => s.seats[b].bench !== s.seats[q].bench || fine(o)))) go(i + 1); sit[q] = at[g] = -1 } })(0);
  return out;
}
// the way that needs the fewest changes from here, for the tip
export function nearest(s, at) { let best = null, most = -1; for (const w of solve(s, 600)) { const n = w.filter((q, g) => q === at[g]).length; if (n > most) { most = n; best = w } } return best }
// which wish a guest gives up: a broken one, else the one that leaves the most freedom
export function givesUp(s, g, at) {
  const sit = taken(s, at), l = s.wish[g]; if (!l.length) return -1; const b = l.findIndex(w => judge(s, g, w, at, sit) < 0); if (b >= 0) return b;
  let best = 0, most = -1; l.forEach((_, i) => { const n = solve({...s, wish: s.wish.map((w, k) => k === g ? w.filter((_, j) => j !== i) : w)}, 200).length; if (n > most) { most = n; best = i } }); return best;
}
