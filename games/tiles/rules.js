// The rules of Tile Match, without a screen; also used by make-levels.mjs and the tests.
// A layout (layouts.txt) is a list of layers from below, "/" between them; a tile is two characters, x and y in eighths of a tile.
// A level is "layout;tiles": one letter for the picture of each tile, in the order of the layout; "?" before it: the picture shows only when nothing lies on the tile, "*": frozen.
export const COUNT = 2000, hard = l => l < 15 || l % 10 < 9 ? 0 : l % 50 === 49 ? 2 : 1;
export const CHALLENGE = 1000, tough = l => l % 10 === 9 ? 2 : 1; // the challenge levels, a set of their own
export const SLOTS = 7, E = 8; // places in the tray; eighths
export const ABC = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function layout(line) {
  const t = []; line.split('/').forEach((l, z) => { for (let i = 0; i < l.length; i += 2) t.push({x: ABC.indexOf(l[i]), y: ABC.indexOf(l[i + 1]), z}) }); return t;
}
export const formatLayout = t => { const n = Math.max(...t.map(q => q.z)); return Array.from({length: n + 1}, (_, z) => t.filter(q => q.z === z).map(q => ABC[q.x] + ABC[q.y]).join('')).join('/') };
// for every tile the ones that lie on it, and the other way round
export function cover(t) {
  const on = t.map(() => []), under = t.map(() => []); for (let a = 0; a < t.length; a++) for (let b = 0; b < t.length; b++) if (t[b].z > t[a].z && Math.abs(t[a].x - t[b].x) < E && Math.abs(t[a].y - t[b].y) < E) { on[a].push(b); under[b].push(a) } return {on, under};
}
// a game: kind, hidden and ice by tile; gone: 1 when it has left the pile; load: how many still lie on it; tray: tiles in their order; side: the ones put aside by the last chance
export function parse(line, layouts) {
  const [n, tiles] = line.split(';'), t = layout(layouts[+n]), kind = [], hidden = [], ice = []; let h = 0, i = 0; for (const c of tiles) { if (c === '?') h = 1; else if (c === '*') i = 1; else { kind.push(ABC.indexOf(c)); hidden.push(h); ice.push(i); h = i = 0 } }
  return game(t, kind, hidden, ice);
}
export function game(t, kind, hidden = t.map(() => 0), ice = t.map(() => 0), c = cover(t)) { return {t, on: c.on, under: c.under, kind, hidden, ice, gone: t.map(() => 0), load: c.on.map(l => l.length), tray: [], side: [], sets: 0, left: t.length} }
export const format = (n, s) => n + ';' + s.kind.map((k, i) => (s.hidden[i] ? '?' : '') + (s.ice[i] ? '*' : '') + ABC[k]).join('');
export const clone = s => ({...s, kind: s.kind.slice(), ice: s.ice.slice(), gone: s.gone.slice(), load: s.load.slice(), tray: s.tray.slice(), side: s.side.slice()});
export const free = (s, i) => !s.gone[i] && !s.load[i];
export const canTake = (s, i) => (free(s, i) && !s.ice[i] || s.side.includes(i)) && s.tray.length < SLOTS;
export const won = s => !s.left && !s.tray.length && !s.side.length;
export const lost = s => s.tray.length >= SLOTS;
// The ice on a tile that nothing lies on breaks with the next three of a kind; also if there is nothing else to take, so that nobody is ever stuck
function thaw(s, log, all) { for (let i = 0; i < s.t.length; i++) if (s.ice[i] && free(s, i) && (all || log.was.has(i))) { s.ice[i] = 0; log.thaw.push(i) } }
// Takes a tile into the tray, beside its like. Returns {at: its place, set: the three that go, thaw: [tiles]} or null
export function take(s, i) {
  if (!canTake(s, i)) return null; const log = {at: 0, set: null, thaw: [], was: new Set()}, k = s.kind[i];
  for (let j = 0; j < s.t.length; j++) if (s.ice[j] && free(s, j)) log.was.add(j);
  const side = s.side.indexOf(i); if (side >= 0) s.side.splice(side, 1); else { s.gone[i] = 1; s.left--; for (const u of s.under[i]) s.load[u]-- }
  let at = s.tray.length; for (let j = s.tray.length - 1; j >= 0; j--) if (s.kind[s.tray[j]] === k) { at = j + 1; break } s.tray.splice(at, 0, i); log.at = at;
  const l = s.tray.filter(j => s.kind[j] === k); if (l.length >= 3) { log.set = l.slice(0, 3); s.tray = s.tray.filter(j => !log.set.includes(j)); s.sets++; thaw(s, log) }
  if (s.left && !lost(s) && !s.side.length && !s.t.some((_, j) => free(s, j) && !s.ice[j])) thaw(s, log, true); return log;
}
/* ---------- power-ups ---------- */
// The tile goes from the tray back to where it was: on the pile or beside it
export function back(s, i, side) { s.tray.splice(s.tray.indexOf(i), 1); if (side) s.side.push(i); else { s.gone[i] = 0; s.left++; for (const u of s.under[i]) s.load[u]++ } }
// The three tiles of one kind that bring the most: kinds that lie in the tray first, then what is easy to reach. Returns the tiles or null
export function wish(s) {
  const by = {}; const add = (i, cost) => (by[s.kind[i]] ||= []).push([i, cost]); for (const i of s.tray) add(i, -20); for (const i of s.side) add(i, -5); s.t.forEach((_, i) => { if (!s.gone[i]) add(i, s.load[i] ? 2 + s.load[i] + (s.hidden[i] ? 1 : 0) : 0) });
  let best = null, v = 1e9; for (const k in by) { const l = by[k].sort((a, b) => a[1] - b[1]).slice(0, 3); if (l.length < 3) continue; const c = l.reduce((n, q) => n + q[1], 0); if (c < v) { v = c; best = l.map(q => q[0]) } } return best;
}
export function grant(s, l) { // takes these three away, wherever they are. Returns the tiles that thaw
  const log = {thaw: [], was: new Set()}; for (let j = 0; j < s.t.length; j++) if (s.ice[j] && free(s, j)) log.was.add(j);
  for (const i of l) { if (s.tray.includes(i)) s.tray.splice(s.tray.indexOf(i), 1); else if (s.side.includes(i)) s.side.splice(s.side.indexOf(i), 1); else { s.gone[i] = 1; s.left--; s.ice[i] = 0; for (const u of s.under[i]) s.load[u]-- } }
  s.sets++; thaw(s, log); if (s.left && !s.t.some((_, j) => free(s, j) && !s.ice[j])) thaw(s, log, true); return log.thaw;
}
// New places for all pictures on the pile. What lies in the tray gets its like on top as far as possible
export function shuffle(s, r = Math.random) {
  const at = s.t.map((_, i) => i).filter(i => !s.gone[i]); if (at.length < 2) return false; const kinds = at.map(i => s.kind[i]); for (let i = kinds.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [kinds[i], kinds[j]] = [kinds[j], kinds[i]] }
  const need = {}; for (const i of s.tray) need[s.kind[i]] = (need[s.kind[i]] || 0) + 1; const want = []; for (const k of Object.keys(need).sort((a, b) => need[b] - need[a])) for (let n = need[k]; n < 3; n++) { const j = kinds.indexOf(+k); if (j >= 0) want.push(...kinds.splice(j, 1)) }
  if (!want.length) { const n = {}; for (const k of kinds) if ((n[k] = (n[k] || 0) + 1) === 3) { for (let q = 0; q < 3; q++) want.push(...kinds.splice(kinds.indexOf(k), 1)); break } }
  const top = at.filter(i => !s.load[i] && !s.ice[i]), rest = at.filter(i => s.load[i] || s.ice[i]); for (let i = top.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [top[i], top[j]] = [top[j], top[i]] } const order = [...top, ...rest], all = [...want, ...kinds]; order.forEach((i, n) => { s.kind[i] = all[n] }); return true;
}
export function rescue(s) { const n = Math.min(3, s.tray.length), l = s.tray.splice(0, n); s.side.push(...l); return l } // the last chance: three tiles leave the tray and lie beside the pile
