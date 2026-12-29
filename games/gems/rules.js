// The rules of Orchard Jam, without a screen. swap(), use() and bonus() change the state and return a list of steps that game.js shows
// and the simulated player (player.js) ignores. Chance comes only from s.seed, so the same seed and moves give the same level.
export const COUNT = 2000, CHALLENGE = 1000, GEM = 0, TREASURE = 1, ROCK = 2, DARK = 3, LAMP = 4, BOX = 5, HIVE = 6, HOG = 7, MELON = 8, COCOON = 9; // the kinds of pieces
export const COLORS = ['ruby', 'amber', 'topaz', 'emerald', 'sapphire', 'amethyst'], GOALS = [...'abcdef', 'slab', 'rock', 'ice', 'dark', 'lamp', 'gold', 'box', 'bee', 'hog', 'melon', 'cocoon'], NAME = ['', '', 'rock', 'dark', 'lamp', 'box', 'bee', 'hog', 'melon', 'cocoon']; // a to f: gems of that colour
export const hard = l => l < 15 || l % 10 < 9 ? 0 : l % 50 === 49 ? 2 : 1, tough = l => l % 10 === 9 ? 2 : 1;
// which world is behind a level: a new one every 20 levels
export const worldOf = (l, ch) => (ch ? 3 + (l / 20 | 0) : l / 20 | 0) % 8;

/* ---------- a level as text: width;moves;colours;goals;pieces by row;slabs by row ---------- */
// pieces: . gem, _ no place, 1 2 3 rock, i I ice (one or two layers) on a gem, d Dunkel, l lantern, t treasure,
// A to F a box that only its own colour opens, h hive (gives a bee for every hit), g hog (walks, needs two hits), w melon (takes four places, x: the other three), c cocoon (sends out fireflies), m a gem that changes its colour with every move. goals: a12 slab rock5 ... ; without a number: all there are
export function parse(line, seed = 1) {
  const [w, moves, n, goals, map, slabs = ''] = line.split(';'), W = +w, N = map.length, s = {W, H: N / W, N, moves: +moves, colors: [...n].map(c => c.charCodeAt(0) - 97), P: Array(N).fill(null), hole: new Uint8Array(N), ice: new Uint8Array(N), slab: new Uint8Array(N), seed: seed | 0, id: 0, need: {}, made: 0, spare: 0, calm: false, moody: map.includes('m')}, HP = {h: [HIVE, 1], g: [HOG, 2], c: [COCOON, 3]};
  [...map].forEach((c, i) => {
    if (c === '_') s.hole[i] = 1; else if (c === 'i' || c === 'I') s.ice[i] = c === 'i' ? 1 : 2; else if (c === 'd') s.P[i] = piece(s, DARK); else if (c === 'l') s.P[i] = piece(s, LAMP, 0, 1); else if (c === 't') s.P[i] = piece(s, TREASURE, s.id % 2); else if (c > '0' && c < '4') s.P[i] = piece(s, ROCK, 0, +c); else if (c >= 'A' && c <= 'F') s.P[i] = piece(s, BOX, c.charCodeAt(0) - 65); else if (HP[c]) s.P[i] = piece(s, HP[c][0], 0, HP[c][1]);
    else if (c === 'w') for (const j of [i, i + 1, i + W, i + W + 1]) s.P[j] = {...piece(s, MELON, 0, 4), a: i};
    if (slabs[i] > '0') s.slab[i] = +slabs[i];
  });
  for (const g of goals.split(',')) { const [, k, c] = g.match(/^([a-z]+)(\d*)$/); s.need[k] = c ? +c : count(s, k) }
  if (s.need.gold) s.spare = s.need.gold - count(s, 'gold'); // the rest comes from above later
  link(s); do { for (let i = 0; i < N; i++) if (!s.hole[i] && (!s.P[i] || s.P[i].k === GEM)) s.P[i] = fresh(s, i); if (s.moody) [...map].forEach((c, i) => { if (c === 'm') s.P[i].x = other(s, s.P[i].c) }) } while (!moves_(s, true).length); return s;
}
const piece = (s, k, c = -1, hp = 1) => ({id: ++s.id, k, c, s: '', hp});
const count = (s, k) => { let n = 0; for (let i = 0; i < s.N; i++) n += k === 'slab' ? s.slab[i] > 0 : k === 'ice' ? s.ice[i] > 0 : k === 'rock' ? s.P[i]?.k === ROCK : k === 'dark' ? s.P[i]?.k === DARK : k === 'lamp' ? s.P[i]?.k === LAMP && s.P[i].hp > 0 : k === 'gold' ? s.P[i]?.k === TREASURE : s.P[i]?.k > LAMP && s.P[i].k !== HIVE && NAME[s.P[i].k] === k && (s.P[i].a ?? i) === i; return n };
export function random(s) { s.seed = s.seed + 0x6D2B79F5 | 0; let t = Math.imul(s.seed ^ s.seed >>> 15, 1 | s.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const any = (s, l) => l[random(s) * l.length | 0];
const other = (s, c) => any(s, s.colors.filter(k => k !== c));
function fresh(s, i) { // a gem that doesn't make a match with what is already there to the left and above
  const {W, P} = s, x = i % W, c = j => P[j]?.k === GEM ? P[j].c : -2, l = s.colors.filter(k => !(x > 1 && c(i - 1) === k && c(i - 2) === k) && !(i >= 2 * W && c(i - W) === k && c(i - 2 * W) === k) && !(x && i >= W && c(i - 1) === k && c(i - W) === k && c(i - W - 1) === k)); return piece(s, GEM, any(s, l.length ? l : s.colors));
}
// up[i]: the place above, over holes; -1: new gems come in here. down[i]: the place below, -1: the lowest one, treasures leave here
function link(s) { const {W, N, hole} = s; s.up = new Int16Array(N).fill(-1); s.down = new Int16Array(N).fill(-1); for (let x = 0; x < W; x++) { let last = -1; for (let i = x; i < N; i += W) if (!hole[i]) { s.up[i] = last; if (last >= 0) s.down[last] = i; last = i } } }

/* ---------- finding matches ---------- */
const color = (s, i) => { const p = s.P[i]; return p && p.k === GEM && p.s !== '*' ? p.c : -1 };
export const loose = (s, i) => { const p = s.P[i]; return !!p && p.k < ROCK && !s.ice[i] }; // can be moved
function matchAt(s, i) { // is this gem part of a match?
  const c = color(s, i); if (c < 0) return false; const {W, N} = s, x = i % W; let a = 0, b = 0; for (let k = 1; k <= x && color(s, i - k) === c; k++) a++; for (let k = 1; k < W - x && color(s, i + k) === c; k++) a++; if (a > 1) return true; for (let j = i - W; j >= 0 && color(s, j) === c; j -= W) b++; for (let j = i + W; j < N && color(s, j) === c; j += W) b++; if (b > 1) return true; if (!a || !b) return false;
  for (const d of [-1, 1]) if (x + d >= 0 && x + d < W && color(s, i + d) === c) for (const e of [-W, W]) if (i + e >= 0 && i + e < N && color(s, i + e) === c && color(s, i + e + d) === c) return true; return false;
}
export function matches(s, prefer = []) { // [{cells, make: '' or the special gem it makes, at}]
  const {W, H, N} = s, h = new Int8Array(N), v = new Int8Array(N), q = new Uint8Array(N), out = []; let found = false;
  for (let y = 0; y < H; y++) for (let x = 0; x < W;) { const i = y * W + x, c = color(s, i); let n = 1; if (c >= 0) while (x + n < W && color(s, i + n) === c) n++; if (n > 2) { found = true; for (let k = 0; k < n; k++) h[i + k] = n } x += n }
  for (let x = 0; x < W; x++) for (let y = 0; y < H;) { const i = y * W + x, c = color(s, i); let n = 1; if (c >= 0) while (y + n < H && color(s, i + n * W) === c) n++; if (n > 2) { found = true; for (let k = 0; k < n; k++) v[i + k * W] = n } y += n }
  for (let i = 0; i + W < N; i++) if (i % W < W - 1) { const c = color(s, i); if (c >= 0 && color(s, i + 1) === c && color(s, i + W) === c && color(s, i + W + 1) === c) { found = true; q[i] = q[i + 1] = q[i + W] = q[i + W + 1] = 1 } }
  if (!found) return out; const seen = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (!seen[i] && (h[i] || v[i] || q[i])) {
    const c = color(s, i), cells = [], todo = [i]; seen[i] = 1; while (todo.length) { const j = todo.pop(), x = j % W; cells.push(j); for (const [o, ok] of [[1, x < W - 1], [-1, x > 0], [W, true], [-W, true]]) { const k = j + o; if (ok && k >= 0 && k < N && !seen[k] && (h[k] || v[k] || q[k]) && color(s, k) === c) { seen[k] = 1; todo.push(k) } } }
    const five = cells.filter(j => h[j] > 4 || v[j] > 4), cross = cells.filter(j => h[j] && v[j]), four = cells.filter(j => h[j] === 4 || v[j] === 4), sq = cells.filter(j => q[j]), pick = l => prefer.find(j => l.includes(j)) ?? prefer.find(j => cells.includes(j)) ?? l[l.length >> 1];
    if (five.length) out.push({cells, make: '*', at: pick(five)}); else if (cross.length) out.push({cells, make: 'b', at: pick(cross)}); else if (four.length) { const at = pick(four); out.push({cells, make: h[four[0]] === 4 ? 'v' : 'h', at}) } else if (sq.length) out.push({cells, make: 'f', at: pick(sq)}); else out.push({cells, make: '', at: cells[0]});
  }
  return out;
}
const flip = (s, a, b) => { const p = s.P[a]; s.P[a] = s.P[b]; s.P[b] = p };
export function valid(s, a, b) {
  if (a > b) [a, b] = [b, a]; if (!(b - a === 1 && b % s.W || b - a === s.W) || a < 0 || b >= s.N || !loose(s, a) || !loose(s, b)) return false; const p = s.P[a], q = s.P[b];
  if (p.s && q.s || p.s === '*' && q.k === GEM || q.s === '*' && p.k === GEM) return true; if (p.k === q.k && p.c === q.c) return false; flip(s, a, b); const ok = matchAt(s, a) || matchAt(s, b); flip(s, a, b); return ok;
}
function moves_(s, one) { const l = []; for (let i = 0; i < s.N; i++) { if (!loose(s, i)) continue; for (const j of [i + 1, i + s.W]) if (j < s.N && valid(s, i, j)) { l.push([i, j]); if (one) return l } } return l }
export const moves = s => moves_(s), won = s => Object.values(s.need).every(n => n <= 0);

/* ---------- blasts ---------- */
const near = (s, i, r) => { const {W, H} = s, x = i % W, y = i / W | 0, l = []; for (let b = Math.max(0, y - 3); b <= Math.min(H - 1, y + 3); b++) for (let a = Math.max(0, x - 3); a <= Math.min(W - 1, x + 3); a++) { const d = (a - x) ** 2 + (b - y) ** 2; if (d <= r) l.push([b * W + a, Math.sqrt(d)]) } return l };
const line = (s, i, v) => { const {W, N} = s, l = []; if (v) for (let j = i % W; j < N; j += W) l.push([j, Math.abs(j - i) / W]); else for (let j = i - i % W, e = j + W; j < e; j++) l.push([j, Math.abs(j - i)]); return l };
const SPEED = .045; // seconds per place for a beam
// what a firefly wants most: whatever is still needed
function wish(s, taken) {
  const l = []; let best = 0; for (let i = 0; i < s.N; i++) {
    if (s.hole[i] || taken.has(i)) continue; const p = s.P[i], n = s.need; if (!p) continue; let v = p.k === GEM && !p.s ? 1 : 0;
    if (p.k === DARK) v = n.dark > 0 ? 9 : 5; else if (p.k === LAMP) v = p.hp > 0 && n.lamp > 0 ? 9 : 0; else if (p.k === ROCK) v = n.rock > 0 ? 8 : 3; else if (p.k > LAMP) v = n[NAME[p.k]] > 0 ? 8 : p.k === HIVE ? 0 : 4; else if (p.k === TREASURE) v = 0;
    else if (s.ice[i]) v = n.ice > 0 ? 8 : 3; else if (s.slab[i] && n.slab > 0) v = 8; else if (n['abcdef'[p.c]] > 0) v = 5;
    if (n.gold > 0 && p.k !== TREASURE) for (let u = s.up[i], k = 0; u >= 0 && k < 3; u = s.up[u], k++) if (s.P[u]?.k === TREASURE) v += 6;
    if (v > best) { best = v; l.length = 0 } if (v && v === best) l.push(i);
  }
  return l.length ? any(s, l) : -1;
}
// one round of clearing. fires: [{k, i, d, c, to}] what goes off, found: the matches. Everything that happens gets a time d in seconds
function clear(s, found, fires, log) {
  const {P, W, N} = s, step = {t: 'clear', gone: [], made: [], fx: [], hurt: [], slabs: [], ice: []}, done = new Set(), slabbed = new Set(), hit = new Set(), queue = [...fires], need = k => { if (s.need[k] > 0) s.need[k]-- }, keep = new Map(), aimed = new Set();
  const under = (i, d) => { if (s.slab[i] && !slabbed.has(i)) { slabbed.add(i); s.slab[i]--; if (!s.slab[i]) need('slab'); step.slabs.push({i, n: s.slab[i], d}) } };
  const beat = (i, d, c = -1) => { // something that stands there is hit; c: the colour of the match beside it
    let p = P[i]; if (p?.k === MELON) p = P[i = p.a]; if (!p || p.k < ROCK || hit.has(i) || p.k === LAMP && !p.hp || p.k === BOX && c >= 0 && c !== p.c) return; hit.add(i); if (p.k === HIVE) { need('bee'); step.hurt.push({i, id: p.id, k: p.k, hp: 1, d}); return } p.hp--; if (p.k === DARK) s.calm = true; step.hurt.push({i, id: p.id, k: p.k, hp: p.hp, d});
    if (p.hp <= 0) { need(NAME[p.k]); if (p.k === MELON) { for (const j of [i, i + 1, i + W, i + W + 1]) { P[j] = null; under(j, d) } queue.push({k: 'b', i, d: d + .1, c: 0}) } else if (p.k !== LAMP) { P[i] = null; under(i, d) } if (p.k === COCOON) for (const e of [.05, .14, .23]) queue.push({k: 'f', i, d: d + e, c: 5}) }
  };
  const take = (i, d, by) => { // a gem goes, with everything it sets off
    const p = P[i]; if (!p || done.has(i) || s.hole[i]) return; if (p.k >= ROCK) return beat(i, d); if (p.k === TREASURE) return under(i, d); done.add(i);
    if (s.ice[i]) { s.ice[i]--; if (!s.ice[i]) need('ice'); step.ice.push({i, n: s.ice[i], d}); return } under(i, d); if (keep.get(i) === p) return; P[i] = null; if (p.s !== '*') need('abcdef'[p.c]); step.gone.push({i, id: p.id, c: p.c, s: p.s, d, by}); if (p.s) queue.push({k: p.s, i, d: d + .03, c: p.c});
  };
  for (const m of found) {
    const old = P[m.at]; for (const i of m.cells) { take(i, 0, 'match'); if (!s.ice[i]) for (const [j, ok] of [[i + 1, i % W < W - 1], [i - 1, i % W > 0], [i + W, true], [i - W, true]]) if (ok && j >= 0 && j < N) beat(j, .05, old.c) }
    if (m.make && !P[m.at]) { const p = piece(s, GEM, m.make === '*' ? 6 : old.c); p.s = m.make; P[m.at] = p; keep.set(m.at, p); done.add(m.at); s.made++; step.made.push({i: m.at, p: {...p}, from: m.cells}) }
  }
  for (let q = 0; q < queue.length; q++) {
    const f = queue[q], {k, i, d} = f; let cells = [], after = 0;
    if (k === 'h' || k === 'v') cells = line(s, i, k === 'v').map(([j, n]) => [j, n * SPEED]); else if (k === 'b') cells = near(s, i, 4).map(([j, n]) => [j, .05 + n * .04]); else if (k === 'B') cells = near(s, i, 10).map(([j, n]) => [j, .1 + n * .05]);
    else if (k === 'f') { const to = wish(s, new Set([...done, ...aimed])); if (to < 0) continue; aimed.add(to); f.to = to; after = .52; if (f.carry) { queue.push({k: f.carry, i: to, d: d + after, c: f.c}); cells = [[to, after]] } else cells = [[to, after]] }
    else if (k === '*') { let c = f.of; if (c === undefined) { const n = {}; for (const p of P) if (p?.k === GEM && p.c < 6) n[p.c] = (n[p.c] || 0) + 1; c = +Object.keys(n).sort((a, b) => n[b] - n[a])[0] } f.of = c; let o = 0; for (let j = 0; j < N; j++) if (P[j]?.k === GEM && P[j].c === c && !done.has(j)) cells.push([j, .28 + o++ * .03]); f.cells = cells.map(q => [...q]) ; if (f.turn) for (const [j] of cells) if (!s.ice[j] && !P[j].s) { delete P[j].x; P[j].s = f.turn === 'l' ? random(s) < .5 ? 'h' : 'v' : f.turn; (f.turned ||= []).push([j, P[j].s]) } if (f.turn) cells.forEach(q => q[1] += .35) }
    else if (k === 'all') cells = near_all(s, i); else if (k === 'hit' && f.deep) cells = [[i, .1]];
    step.fx.push({k, i, d, c: f.c, to: f.to, of: f.of, cells: f.cells, turned: f.turned, carry: f.carry}); for (const [j, t] of cells) take(j, d + t, k);
  }
  log.push(step); return step;
}
const near_all = (s, i) => { const l = []; for (let j = 0; j < s.N; j++) if (!s.hole[j]) l.push([j, .35 + Math.hypot(j % s.W - i % s.W, (j / s.W | 0) - (i / s.W | 0)) * .07]); return l };

/* ---------- falling: in beats, one place per beat ---------- */
function fall(s, log) {
  const {P, W, N, up} = s, paths = new Map(), born = []; let beat = 0;
  const go = (p, from, to) => { let q = paths.get(p); if (!q) paths.set(p, q = {id: p.id, at: beat, path: [from]}); while (q.at + q.path.length - 1 < beat) q.path.push(q.path[q.path.length - 1]); q.path.push(to) };
  const fed = i => { for (let u = i; ; u = up[u]) { if (up[u] < 0) return true; const p = P[up[u]]; if (p && !loose(s, up[u])) return false; if (p) return true } }; // something comes from straight above
  for (; beat < 60; beat++) {
    let any_ = false; const still = new Set();
    for (let i = N - 1; i >= 0; i--) {
      if (P[i] || s.hole[i]) continue; const u = up[i];
      if (u < 0) { const p = s.spare > 0 && count(s, 'gold') < 2 && random(s) < .12 ? (s.spare--, piece(s, TREASURE, s.spare % 2)) : piece(s, GEM, any(s, s.colors)); if (s.moody && p.k === GEM && random(s) < .07) p.x = other(s, p.c); P[i] = p; still.add(p); born.push({p: {...p}, i}); go(p, -1, i); any_ = true; continue }
      if (P[u] && loose(s, u)) { if (still.has(P[u])) continue; const p = P[u]; P[u] = null; P[i] = p; still.add(p); go(p, u, i); any_ = true; continue }
      if (fed(i)) continue; const x = i % W, side = [i - W - 1, i - W + 1].filter((j, k) => i >= W && (k ? x < W - 1 : x > 0) && P[j] && loose(s, j) && !still.has(P[j]) && !(s.down[j] >= 0 && !P[s.down[j]])); if (side.length) { const j = side.length > 1 ? any(s, side) : side[0], p = P[j]; P[j] = null; P[i] = p; still.add(p); go(p, j, i); any_ = true }
    }
    if (!any_) break;
  }
  if (paths.size) log.push({t: 'fall', beats: beat, paths: [...paths.values()], born}); return paths.size > 0;
}
function leave(s, log) { const l = []; for (let i = 0; i < s.N; i++) if (s.P[i]?.k === TREASURE && s.down[i] < 0 && !s.hole[i]) { l.push({i, id: s.P[i].id, c: s.P[i].c}); s.P[i] = null; if (s.need.gold > 0) s.need.gold-- } if (l.length) log.push({t: 'out', l}); return l.length }
function settle(s, log, prefer) { // until nothing moves any more
  for (let round = 0; round < 80; round++) { if (fall(s, log)) { leave(s, log) && fall(s, log); prefer = [] } else if (leave(s, log)) continue; const m = matches(s, prefer); if (!m.length) break; clear(s, m, [], log) }
}
function spread(s, log) { // a Dunkel that was left in peace takes the place of a gem beside it
  if (s.calm) return; const {P, W, N} = s, l = []; for (let i = 0; i < N; i++) if (P[i]?.k === DARK) for (const [j, ok] of [[i + 1, i % W < W - 1], [i - 1, i % W > 0], [i + W, true], [i - W, true]]) if (ok && P[j]?.k === GEM && !P[j].s && !s.ice[j]) l.push([i, j]);
  if (!l.length) return; const [from, to] = any(s, l), old = P[to].id, p = P[to] = piece(s, DARK); if (s.need.dark !== undefined) s.need.dark++; log.push({t: 'dark', from, to, old, p: {...p}});
}
export function mix(s, log = []) { // the loose gems change places, until there is a move and no match
  const at = [], {P} = s; for (let i = 0; i < s.N; i++) if (P[i]?.k === GEM && !s.ice[i]) at.push(i); const old = at.map(i => P[i]);
  for (let n = 0; ; n++) { const l = old.slice(); if (n > 200) l.forEach(p => { if (!p.s) p.c = any(s, s.colors) }); for (let k = l.length - 1; k > 0; k--) { const j = random(s) * (k + 1) | 0; [l[k], l[j]] = [l[j], l[k]] } at.forEach((i, k) => P[i] = l[k]); if (n > 1200 || !matches(s).length && moves_(s, true).length) break }
  log.push({t: 'mix', to: at.map(i => ({i, id: P[i].id, c: P[i].c}))}); return log;
}
function walk(s, log) { // every hog that isn't rolled up changes places with a gem beside it, where that makes no match
  const {P, W, N} = s, l = []; for (const i of P.map((p, i) => p?.k === HOG && p.hp > 1 ? i : -1).filter(i => i >= 0)) { const to = [[i + 1, i % W < W - 1], [i - 1, i % W > 0], [i + W, true], [i - W, true]].filter(([j, ok]) => { if (!ok || P[j]?.k !== GEM || P[j].s || s.ice[j] || s.slab[j] !== s.slab[i] && s.need.slab > 0) return false; flip(s, i, j); const m = matchAt(s, i); flip(s, i, j); return !m }); if (to.length) { const [j] = any(s, to); flip(s, i, j); l.push([i, j]) } } if (l.length) log.push({t: 'walk', l});
}
function change(s, log) { if (!s.moody) return false; const l = []; for (let i = 0; i < s.N; i++) { const p = s.P[i]; if (p?.x === undefined) continue; if (p.s) { delete p.x; continue } if (s.ice[i]) continue; const c = p.c; p.c = p.x; p.x = c; l.push({i, id: p.id, c: p.c, x: p.x}) } if (l.length) log.push({t: 'change', l}); return l.length > 0 }
function after(s, log) { if (!won(s)) { spread(s, log); walk(s, log); if (change(s, log)) settle(s, log, []); if (!won(s) && !moves_(s, true).length) mix(s, log) } return log }

/* ---------- what the player can do ---------- */
export function swap(s, a, b) {
  if (!valid(s, a, b)) return null; const {P} = s, log = [{t: 'swap', a, b}], p = P[a], q = P[b]; s.moves--; s.calm = false; flip(s, a, b); // p is on b now, the place the finger moved to
  if (p.s && q.s || p.s === '*' || q.s === '*') {
    const fires = [], pair = [p.s, q.s].map(k => k === 'h' || k === 'v' ? 'l' : k).sort().join(''), star = p.s === '*' ? p : q, other = star === p ? q : p, L = (i, v, d = 0) => fires.push({k: v ? 'v' : 'h', i, d, c: p.c});
    const spend = i => { const g = P[i]; P[i] = null; if (g.c < 6 && s.need['abcdef'[g.c]] > 0) s.need['abcdef'[g.c]]--; log[0].used = [...log[0].used || [], g.id]; if (s.slab[i]) { s.slab[i]--; if (!s.slab[i]) s.need.slab > 0 && s.need.slab--; (log[0].slabs ||= []).push({i, n: s.slab[i], d: .1}) } };
    if (pair === '**') { spend(a); spend(b); fires.push({k: 'all', i: b, d: 0}) } else if (star.s === '*') { const c = other.c, t = other.s; spend(P[a] === star ? a : b); if (t) spend(P[a] === other ? a : b); fires.push({k: '*', i: b, d: 0, of: c, turn: t ? t === 'h' || t === 'v' ? 'l' : t : ''}) }
    else {
      spend(a); spend(b); const x = b % s.W, y = b / s.W | 0;
      if (pair === 'll') { L(b, 0); L(b, 1) } else if (pair === 'bl') for (const o of [-1, 0, 1]) { if (y + o >= 0 && y + o < s.H) L(b + o * s.W, 0, .1); if (x + o >= 0 && x + o < s.W) L(b + o, 1, .1) } else if (pair === 'bb') fires.push({k: 'B', i: b, d: 0, c: p.c});
      else if (pair === 'ff') for (const d of [0, .08, .16]) fires.push({k: 'f', i: b, d, c: d ? q.c : p.c}); else { const o = p.s === 'f' ? q : p; fires.push({k: 'f', i: b, d: 0, c: p.c, carry: o.s}) }
    }
    clear(s, [], fires, log);
  } else { const m = matches(s, [b, a]); clear(s, m, [], log) }
  settle(s, log, []); return after(s, log);
}
// power-ups: a hammer for one place, a bolt that takes all gems of the colour the player picks
export function use(s, id, i) {
  const p = s.P[i], log = []; if (id === 'mix') { mix(s, log); settle(s, log, []); return log } if (!p || s.hole[i]) return null; s.calm = true;
  if (id === 'hammer' && p.k > LAMP) { const q = s.P[p.a ?? i]; if (p.k !== HIVE) q.hp = 1; clear(s, [], [{k: 'hit', i, d: 0, deep: true}], log) } else if (id === 'hammer') { if (p.k === TREASURE || p.k === LAMP && !p.hp) return null; const n = p.k === ROCK ? p.hp : 1; if (p.k === ROCK) p.hp = 1; if (s.ice[i]) s.ice[i] = 1; clear(s, [], [{k: 'hit', i, d: 0, n}], log); const st = log[0]; strike(s, i, st) }
  else { if (p.k !== GEM || p.c > 5) return null; clear(s, [], [{k: '*', i, d: 0, of: p.c}], log) }
  settle(s, log, []); if (!won(s) && !moves_(s, true).length) mix(s, log); return log;
}
function strike(s, i, st) { const l = []; const p = s.P[i]; if (p.k === GEM && !s.ice[i]) { if (p.s) clear(s, [], [{k: p.s, i, d: .1, c: p.c}], l); else { s.P[i] = null; const k = 'abcdef'[p.c]; if (s.need[k] > 0) s.need[k]--; st.gone.push({i, id: p.id, c: p.c, s: '', d: .1, by: 'hit'}) } } else if (s.ice[i]) { s.ice[i] = 0; if (s.need.ice > 0) s.need.ice--; st.ice.push({i, n: 0, d: .1}); return } else { p.hp = 0; st.hurt.push({i, id: p.id, k: p.k, hp: 0, d: .1}); const k = ['', '', 'rock', 'dark', 'lamp'][p.k]; if (s.need[k] > 0) s.need[k]--; if (p.k !== LAMP) s.P[i] = null }
  if (l[0]) for (const k of ['gone', 'made', 'fx', 'hurt', 'slabs', 'ice']) st[k].push(...l[0][k]); else if (s.slab[i]) { s.slab[i]--; if (!s.slab[i] && s.need.slab > 0) s.need.slab--; st.slabs.push({i, n: s.slab[i], d: .1}) } }
// after a win: first the special gems that are there go off, then every move that is left makes one more; chain reactions run out, as long as anything is left to go off
export function bonus(s) {
  const log = [], blow = most => { for (let round = 0; round < most; round++) {
    const at = []; for (let i = 0; i < s.N; i++) if (s.P[i]?.k === GEM && s.P[i].s && !s.ice[i]) at.push(i); if (!at.length) return; for (let k = at.length - 1; k > 0; k--) { const j = random(s) * (k + 1) | 0; [at[k], at[j]] = [at[j], at[k]] }
    const st = {t: 'clear', gone: [], made: [], fx: [], hurt: [], slabs: [], ice: []}, gap = Math.max(.1, Math.min(.24, 2.6 / at.length)); let d = 0;
    for (const i of at) { const p = s.P[i]; if (!p?.s) continue; const l = [], k = p.s; s.P[i] = null; clear(s, [], [{k, i, d, c: p.c}], l); st.gone.push({i, id: p.id, c: p.c, s: k, d, by: k}); for (const q of ['gone', 'fx', 'hurt', 'slabs', 'ice']) st[q].push(...l[0][q]); d += gap }
    log.push(st); settle(s, log, []);
  } };
  let n = Math.min(20, s.moves); s.moves = 0; blow(2); const l = [], turned = []; for (let i = 0; i < s.N; i++) if (s.P[i]?.k === GEM && !s.ice[i] && !s.P[i].s) l.push(i);
  while (n-- > 0 && l.length) { const i = l.splice(random(s) * l.length | 0, 1)[0], k = ['h', 'v', 'b'][random(s) * 3 | 0]; s.P[i].s = k; turned.push([i, k]) } if (turned.length) { log.push({t: 'turn', l: turned}); blow(3) } return log;
}
export const clone = s => ({...s, P: s.P.map(p => p && {...p}), ice: s.ice.slice(), slab: s.slab.slice(), need: {...s.need}});
export const show = s => s.P.map((p, i) => s.hole[i] ? '_' : !p ? ' ' : p.k === GEM ? (p.s === '*' ? '*' : 'abcdef'[p.c]) + p.s.replace('*', '') + (s.ice[i] || '') : 'tRDLBHGWC'[p.k - 1] + p.hp).join(',');
