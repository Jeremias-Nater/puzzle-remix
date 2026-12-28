// Rules and level format, without any drawing. bot.mjs, make-levels.mjs and test.mjs use this too.
// Put stacks on the comb. Neighbours with the same colour on top slide together; NEED or more of one colour on top of a stack are cleared.
// A stack is a string of colour letters from bottom to top. A level is one line:
//   seed|colours|mix|goal|map|solution
//   mix: 0 (stacks of one colour) to 9 (up to three colours); a "?" after it hides the colours below the top one
//   goal: any of n40 (40 tiles), a20 (20 of colour a), z5 (5 times pollen); all bees must be free as well
//   map: rows split by "/", neighbours in a row are two characters apart. "." free, "s" starts with a stack, 1 or 2 a bee below that much wax
//        (a clear next to it takes one layer off), L M N closed until 20, 40, 60 tiles are cleared,
//        A to H a bee that only a clear of colour a to h sets free, m stacks always gather here, d what is cleared here counts double,
//        f a flower: gives pollen for every clear next to it, w starts with a sealed stack that a clear next to it opens
//   solution: two characters a move: which of the three stacks, which cell (base 36)
// The stacks come in the same order every time. Players' progress goes by level number, so don't change levels that are out.
export const NEED = 10, LOCK = {L: 20, M: 40, N: 60};
// 0 normal, 1 hard, 2 super hard, by the level's number counted from 0: the same rule for all games
export const hard = l => l < 15 || l % 10 < 9 ? 0 : l % 50 === 49 ? 2 : 1;
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };

export function parse(line) {
  const [seed, colours, mix, goal, map, way = ''] = line.split('|'), cells = [], goals = {};
  map.split('/').forEach((row, y) => [...row].forEach((c, x) => { if (c !== ' ') cells.push({x, y, c}) }));
  for (const [, k, n] of goal.matchAll(/([a-z])(\d+)/g)) goals[k] = +n;
  const near = cells.map(a => cells.flatMap((b, j) => { const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y); return dy === 0 && dx === 2 || dy === 1 && dx === 1 ? [j] : [] }));
  return {seed: +seed, colours: +colours, mix: parseInt(mix), hidden: mix.includes('?'), goals, cells, near, lock: cells.map(c => LOCK[c.c] || 0), want: cells.map(c => /[A-H]/.test(c.c) ? c.c.toLowerCase() : ''), way: (way.match(/../g) || []).map(m => [+m[0], parseInt(m[1], 36)])};
}
// the i-th stack of a level; negative numbers are the ones on the comb at the start
export function stackAt(L, i, not = '') {
  const r = rng(L.seed * 9973 + i * 131), size = 3 + (r() * 5 | 0), x = r() * 10;
  const runs = x >= L.mix ? 1 : x >= L.mix * .4 || L.colours < 3 ? 2 : 3;
  let s = '', last = '';
  for (let k = 0; k < runs; k++) {
    let c; do c = String.fromCharCode(97 + (r() * L.colours | 0)); while (c === last || k === runs - 1 && not.includes(c) && not.length < L.colours);
    s += c.repeat(Math.floor(size / runs) + (k < size % runs ? 1 : 0)); last = c;
  }
  return s;
}
export const top = s => s[s.length - 1];
export const face = (s, i) => s.seal[i] ? '' : top(s.st[i]); // the colour that can slide
export function run(s) { let n = 0; while (n < s.length && s[s.length - 1 - n] === top(s)) n++; return n }
const beneath = s => { let n = 0; for (let i = s.length - run(s) - 1; i >= 0; i--) if (s[i] !== s[i + 1]) n++; return n }; // colours below the top one

export function begin(L) {
  const s = {st: L.cells.map(() => ''), wax: L.cells.map((c, i) => L.want[i] ? 1 : +c.c || 0), seal: L.cells.map(c => c.c === 'w'), cleared: 0, got: {}, drawn: 3, tray: [0, 1, 2].map(i => stackAt(L, i))};
  L.cells.forEach((c, i) => { if (c.c === 's' || c.c === 'w') s.st[i] = stackAt(L, -1 - i, L.near[i].map(j => top(s.st[j]) || '').join('')) });
  return s;
}
export const copy = s => ({...s, st: s.st.slice(), wax: s.wax.slice(), seal: s.seal.slice(), got: {...s.got}, tray: s.tray.slice()});
export const isOpen = (L, s, i) => !s.wax[i] && L.cells[i].c !== 'f' && s.cleared >= L.lock[i];
export const isFree = (L, s, i) => !s.st[i] && isOpen(L, s, i);
export const bees = s => s.wax.filter(w => w).length;
export const left = (L, s, k) => Math.max(0, L.goals[k] - (k === 'n' ? s.cleared : s.got[k] || 0));
export const won = (L, s) => !bees(s) && Object.keys(L.goals).every(k => !left(L, s, k));
export const full = (L, s) => !s.st.some((_, i) => isFree(L, s, i));
export function deal(L, s) { s.tray = [0, 1, 2].map(i => stackAt(L, s.drawn + i)); s.drawn += 3 }

// lets everything slide that can, beginning at cell i. Changes s; steps gets what happened, in order
export function settle(L, s, i, steps) {
  const hot = [i]; // cells whose top has changed; everywhere else neighbours differ
  while (hot.length) {
    const a = hot[0], c = face(s, a);
    if (!c || !L.near[a].some(j => face(s, j) === c)) { hot.shift(); continue }
    const group = [a]; for (const g of group) for (const j of L.near[g]) if (face(s, j) === c && !group.includes(j)) group.push(j);
    // they gather on a gathering cell, then where the fewest other colours lie below, then where the most of this colour is, then on the stack just moved
    const pull = g => L.cells[g].c === 'm' ? -99 : 0; let to = a; for (const g of group) { const d = beneath(s.st[g]) + pull(g) - beneath(s.st[to]) - pull(to); if (d < 0 || !d && run(s.st[g]) > run(s.st[to])) to = g }
    const order = [to], from = {}; for (const g of order) for (const j of L.near[g]) if (group.includes(j) && !order.includes(j)) { order.push(j); from[j] = g }
    for (const g of order.slice(1).reverse()) { const n = run(s.st[g]); s.st[g] = s.st[g].slice(0, -n); s.st[from[g]] += c.repeat(n); steps?.push({k: 'move', from: g, to: from[g], n, c}) }
    const n = run(s.st[to]);
    if (n >= NEED) {
      const count = L.cells[to].c === 'd' ? 2 * n : n; s.st[to] = s.st[to].slice(0, -n); s.cleared += count; s.got[c] = (s.got[c] || 0) + count;
      const wax = L.near[to].filter(j => s.wax[j] && (!L.want[j] || L.want[j] === c)); for (const j of wax) s.wax[j]--;
      const seal = L.near[to].filter(j => s.seal[j]), pollen = L.near[to].filter(j => L.cells[j].c === 'f'); for (const j of seal) { s.seal[j] = false; hot.push(j) } if (pollen.length) s.got.z = (s.got.z || 0) + pollen.length;
      steps?.push({k: 'clear', at: to, n, count, c, wax, seal, pollen});
    }
    for (const g of group) if (!hot.includes(g)) hot.push(g);
  }
}
// puts stack `slot` of the tray on cell i
export function place(L, s, slot, i, steps) {
  s.st[i] = s.tray[slot]; s.tray[slot] = ''; steps?.push({k: 'place', to: i, stack: s.st[i]});
  settle(L, s, i, steps); if (!s.tray.some(t => t)) deal(L, s);
}
