// The rules of Shelf Help, without a screen; also used by make-levels.mjs and the tests.
// A level is "seconds;shelf|shelf|...". A shelf: column (0 to 8, in thirds of a shelf) row kind (w: three places, n: narrow, one place to take from, x: a cupboard door, only for looks), lock (*3: opens after three sets), then ":" and its layers from front to back, three goods each; "." is an empty place.
export const COUNT = 1000, hard = l => l < 15 || l % 10 < 9 ? 0 : l % 50 === 49 ? 2 : 1;
export const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'; // one letter for every kind of goods

export function parse(line) {
  const [secs, rest] = line.split(';'), shelves = rest.split('|').map(q => {
    const [, x, y, kind, lock, goods] = q.match(/^(\d)(\d)([wnx])(?:\*(\d+))?:([a-zA-Z.]*)$/), n = kind === 'n' ? 1 : 3, layers = []; for (let i = 0; i < goods.length; i += n) layers.push([...goods.slice(i, i + n)].map(c => c === '.' ? null : c));
    return {x: +x, y: +y, kind, lock: +lock || 0, layers: kind === 'x' ? [] : layers.length ? layers : [Array(n).fill(null)]};
  });
  return {secs: +secs, shelves, sets: 0};
}
export const format = s => s.secs + ';' + s.shelves.map(q => `${q.x}${q.y}${q.kind}${q.lock ? '*' + q.lock : ''}:${q.layers.flat().map(c => c || '.').join('')}`).join('|');
export const clone = s => ({secs: s.secs, sets: s.sets, shelves: s.shelves.map(q => ({...q, layers: q.layers.map(l => l.slice())}))});
export const open = (s, q) => q.kind !== 'x' && q.lock <= s.sets;
const none = l => l.every(c => !c);
export const left = s => s.shelves.reduce((n, q) => n + q.layers.reduce((n, l) => n + l.filter(Boolean).length, 0), 0);
export const won = s => left(s) === 0;
export const canTake = (s, i, k) => { const q = s.shelves[i]; return !!q && open(s, q) && !!q.layers[0]?.[k] };
export const canPut = (s, i, k) => { const q = s.shelves[i]; return !!q && q.kind === 'w' && open(s, q) && q.layers[0][k] === null };

// what is behind comes forward as soon as the front is empty. Returns what happened, in order: {set, kind}, {next}, {open}
export function settle(s, log = []) {
  for (let again = true; again;) {
    again = false;
    s.shelves.forEach((q, i) => {
      if (!open(s, q)) return; const l = q.layers[0];
      if (q.kind === 'w' && l[0] && l[0] === l[1] && l[0] === l[2]) { const was = s.shelves.filter(p => p.kind !== 'x' && !open(s, p)); log.push({set: i, kind: l[0]}); q.layers[0] = [null, null, null]; s.sets++; for (const p of was) if (open(s, p)) log.push({open: s.shelves.indexOf(p)}); again = true }
      if (q.layers.length > 1 && none(q.layers[0])) { q.layers.shift(); log.push({next: i}); again = true }
    });
  }
  return log;
}
// from shelf a, place i to shelf b, place j. null if that is not allowed
export function move(s, a, i, b, j) {
  if (!canTake(s, a, i) || !canPut(s, b, j)) return null;
  s.shelves[b].layers[0][j] = s.shelves[a].layers[0][i]; s.shelves[a].layers[0][i] = null; return settle(s);
}
// the goods one can take now: [shelf, place, kind]
export const front = s => s.shelves.flatMap((q, a) => open(s, q) ? (q.layers[0] || []).flatMap((c, i) => c ? [[a, i, c]] : []) : []);
export const room = s => s.shelves.reduce((n, q) => n + (q.kind === 'w' && open(s, q) ? q.layers[0].filter(c => !c).length : 0), 0);
// Nothing leads on any more: no place is free, or no three alike are in front and no shelf can be emptied to see what is behind
export function stuck(s) {
  if (won(s)) return false; const free = room(s); if (!free) return true; const n = {}; for (const [, , c] of front(s)) if ((n[c] = (n[c] || 0) + 1) === 3) return false;
  return !s.shelves.some(q => open(s, q) && q.layers.length > 1 && (q.kind === 'n' || q.layers[0].filter(Boolean).length <= free - q.layers[0].filter(c => !c).length));
}

/* ---------- power-ups ---------- */
// takes away three of a kind, the ones easiest to see. Returns where they were: [[shelf, layer, place] x 3], then settle() has to follow
export function fetch3(s, only) {
  const at = {}; s.shelves.forEach((q, a) => q.layers.forEach((l, d) => l.forEach((c, i) => c && (at[c] ||= []).push([a, d, i, d + (open(s, q) ? 0 : 9)]))));
  let best = null, cost = 1e9; for (const c in at) { if (only && c !== only) continue; const l = at[c].sort((p, q) => p[3] - q[3]).slice(0, 3), v = l.reduce((n, p) => n + p[3], 0); if (l.length === 3 && v < cost) { cost = v; best = l } }
  if (!best) return null; for (const [a, d, i] of best) s.shelves[a].layers[d][i] = null; s.sets++; return best.map(p => p.slice(0, 3));
}
// after fetch3: layers in the middle that are empty now are left out
export const tidy = s => { for (const q of s.shelves) if (q.layers.length > 1) { const l = q.layers.filter((l, d) => !d || !none(l)); q.layers = l } return settle(s) };
// Another order: every place keeps being full or empty, only the goods change places, on open shelves. Then three alike are in front, and no set lies ready
export function shuffle(s, r = Math.random) {
  const spots = []; s.shelves.forEach((q, a) => { if (open(s, q)) q.layers.forEach((l, d) => l.forEach((c, i) => c && spots.push([a, d, i]))) }); if (spots.length < 2) return false;
  const goods = spots.map(([a, d, i]) => s.shelves[a].layers[d][i]), was = goods.join(''), lay = g => spots.forEach(([a, d, i], k) => s.shelves[a].layers[d][i] = g[k]), ready = () => s.shelves.some(q => q.kind === 'w' && q.layers.some(l => l[0] && l[0] === l[1] && l[0] === l[2]));
  for (let t = 0; t < 400; t++) { const g = goods.slice(); for (let k = g.length - 1; k > 0; k--) { const j = r() * (k + 1) | 0; [g[k], g[j]] = [g[j], g[k]] } lay(g); if (g.join('') !== was && !ready() && (t > 300 || alike(s) >= Math.min(2, spots.length / 6 | 0)) && !stuck(s)) return true }
  lay(goods); return false;
}
// how many kinds have three goods in front
export const alike = s => { const n = {}; let k = 0; for (const [, , c] of front(s)) if ((n[c] = (n[c] || 0) + 1) === 3) k++; return k };
