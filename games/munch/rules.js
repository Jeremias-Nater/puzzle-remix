// The rules of Gummy Munch, without a screen.
// Gummies slide freely on the board. A monster on the rim eats a gummy of its colour that is pushed against it, if its mouth is
// wide enough and nothing is in between. No monster likes cookies: those only lie in the way.
// Eating only ever makes room and a slide can be taken back, so no level can get stuck.
export const COUNT = 2000, CHALLENGE = 1000; // normal levels, and challenge levels: a second set, all of them hard
// the rule of all games, by level from 0: 0 normal, 1 hard (every 10th from the 20th), 2 super hard (every 50th)
export const hard = level => level < 15 || level % 10 < 9 ? 0 : level % 50 === 49 ? 2 : 1;
export const tough = level => level % 10 === 9 ? 2 : 1; // the same for the challenge levels: every 10th is super hard
// the first level of each new thing, in both sets
export const NEW = {way: 10, ice: 22, wall: 34, inner: 46, sleep: 64, cookie: 84}, LATE = {way: 0, ice: 30, wall: 40, inner: 50, sleep: 60, cookie: 70};
// the shapes, row by row; a shape's number is its place here
export const SHAPES = `# ## #/# ### #/#/# ##/## ##/#. ##/.# #./## .#/## #./#./## .#/.#/## ##/#./#. ##/.#/.# ###/#.. ###/..# #../### ..#/###
  ###/.#. .#./### #./##/#. .#/##/.# ##./.## .##/##. #./##/.# .#/##/#. ###/### ##/##/## .#./###/.#. #.#/### ###/#.#`.split(/\s+/)
  .map(s => s.split('/').flatMap((row, y) => [...row].flatMap((q, x) => q === '#' ? [[x, y]] : [])));
export const size = shape => [Math.max(...SHAPES[shape].map(c => c[0])) + 1, Math.max(...SHAPES[shape].map(c => c[1])) + 1];
export const SIDES = ['t', 'r', 'b', 'l'], OUT = {t: [0, -1], r: [1, 0], b: [0, 1], l: [-1, 0]};
const STEPS = Object.values(OUT);

// A level is one line: columns x rows ; walls x,y ... ; gummies ; monsters ; seconds
//   gummy:   colour a-h or x cookie, shape number, @x,y, then: - or | slides only this way, *n frozen until n are eaten, +c a second layer of colour c inside
//   monster: side t r b l, where it starts, width, colour, then: *n sleeps until n are eaten
export function parse(line) {
  const [dim, walls, gums, mons, secs] = line.split(';'), [c, r] = dim.split('x').map(Number), list = s => s ? s.split(' ') : [];
  return {c, r, secs: +secs, walls: list(walls).map(w => w.split(',').map(Number)),
    gums: list(gums).map(g => { const m = g.match(/^([a-hx])(\d+)@(\d+),(\d+)([-|]?)(?:\*(\d+))?(?:\+([a-h]))?$/); return {color: m[1], shape: +m[2], x: +m[3], y: +m[4], way: m[5], ice: +(m[6] || 0), inner: m[7] || '', gone: false} }),
    mons: list(mons).map(g => { const m = g.match(/^([trbl])(\d)(\d)([a-h])(?:\*(\d+))?$/); return {side: m[1], at: +m[2], len: +m[3], color: m[4], sleep: +(m[5] || 0)} }), eaten: 0};
}
export const format = s => [s.c + 'x' + s.r, s.walls.map(w => w.join()).join(' '),
  s.gums.map(g => g.color + g.shape + '@' + g.x + ',' + g.y + g.way + (g.ice ? '*' + g.ice : '') + (g.inner ? '+' + g.inner : '')).join(' '),
  s.mons.map(m => m.side + m.at + m.len + m.color + (m.sleep ? '*' + m.sleep : '')).join(' '), s.secs].join(';');

// who is where: 0 free, 1 wall, i + 2 gummy i
export function grid(s) {
  const a = new Uint8Array(s.c * s.r); for (const [x, y] of s.walls) a[y * s.c + x] = 1;
  s.gums.forEach((g, i) => { if (!g.gone) for (const [x, y] of SHAPES[g.shape]) a[(g.y + y) * s.c + g.x + x] = i + 2 }); return a;
}
export function fits(s, a, i, x, y) {
  for (const q of SHAPES[s.gums[i].shape]) { const u = x + q[0], v = y + q[1]; if (u < 0 || v < 0 || u >= s.c || v >= s.r) return false; const w = a[v * s.c + u]; if (w && w !== i + 2) return false } return true;
}
// the monster that can eat gummy i when it lies at x, y (only on this side, if one is given)
export function eater(s, a, i, x, y, side) {
  const g = s.gums[i], [w, h] = size(g.shape);
  return s.mons.find(m => {
    if (m.color !== g.color || m.sleep > s.eaten || side && m.side !== side) return false;
    const flat = m.side === 't' || m.side === 'b'; if (g.way && (g.way === '|') !== flat) return false;
    const p = flat ? x : y, n = flat ? w : h; if (p < m.at || p + n > m.at + m.len) return false;
    if (m.side === 't' ? y : m.side === 'l' ? x : m.side === 'b' ? y + h !== s.r : x + w !== s.c) return false;
    const [dx, dy] = OUT[m.side];
    return SHAPES[g.shape].every(([p, q]) => { for (let u = x + p, v = y + q; u >= 0 && v >= 0 && u < s.c && v < s.r; u += dx, v += dy) { const o = a[v * s.c + u]; if (o && o !== i + 2) return false } return true });
  });
}
// every place gummy i can slide to: [x, y, index of the place before]
export function reach(s, a, i) {
  const g = s.gums[i], out = [[g.x, g.y, -1]]; if (g.gone || g.ice > s.eaten) return out;
  const seen = new Uint8Array(s.c * s.r); seen[g.y * s.c + g.x] = 1;
  for (let k = 0; k < out.length; k++) for (const [dx, dy] of STEPS) {
    if (g.way === '-' && dy || g.way === '|' && dx) continue; const x = out[k][0] + dx, y = out[k][1] + dy;
    if (x < 0 || y < 0 || x >= s.c || y >= s.r || seen[y * s.c + x] || !fits(s, a, i, x, y)) continue; seen[y * s.c + x] = 1; out.push([x, y, k]);
  }
  return out;
}
// gummy i, lying at a monster, is eaten: all of it, or its outer layer
export function eat(s, i) { const g = s.gums[i]; s.eaten++; if (g.inner) { g.color = g.inner; g.inner = '' } else g.gone = true }
export const clone = s => ({...s, gums: s.gums.map(g => ({...g}))});
export const solved = s => s.gums.every(g => g.gone || g.color === 'x');

// The way to the end as [gummy, x, y, eaten there?], or null: none, or none found with `cap` positions per gummy eaten.
// Eating never hurts, so whatever can be eaten is eaten at once; in between the fewest slides that let some gummy be eaten.
// With `first` it stops after the first bite.
export function solve(level, cap = 3000, first = false) {
  let s = clone(level); const way = [];
  while (!solved(s)) {
    const key = t => t.map(p => String.fromCharCode(p)).join(''), begin = s.gums.map(g => g.y * s.c + g.x), seen = new Set([key(begin)]), queue = [[begin, null, null]]; let found = null;
    for (let q = 0; q < queue.length && !found; q++) {
      const [pos] = queue[q]; s.gums.forEach((g, i) => { g.x = pos[i] % s.c; g.y = pos[i] / s.c | 0 }); const a = grid(s);
      const all = s.gums.map((g, i) => g.gone || g.ice > s.eaten ? [] : reach(s, a, i));
      for (let i = 0; i < all.length && !found; i++) for (const [x, y] of all[i]) if (eater(s, a, i, x, y)) { found = [q, i, x, y]; break }
      if (found) break;
      for (let i = 0; i < all.length; i++) for (let k = 1; k < all[i].length; k++) {
        const t = pos.slice(); t[i] = all[i][k][1] * s.c + all[i][k][0]; const n = key(t); if (seen.has(n)) continue; if (seen.size >= cap) return null;
        seen.add(n); queue.push([t, q, [i, all[i][k][0], all[i][k][1], false]]);
      }
    }
    if (!found) return null;
    const [q, i, x, y] = found, steps = []; for (let k = q; queue[k][2]; k = queue[k][1]) steps.unshift(queue[k][2]);
    way.push(...steps, [i, x, y, true]); s.gums[i].x = x; s.gums[i].y = y; eat(s, i); if (first) break;
  }
  return way;
}
