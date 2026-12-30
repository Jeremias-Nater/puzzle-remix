// The rules of Loose Ends, without a screen: a board with slots and ropes. ropes.js moves the ropes; here it is decided who may move and who is free.
// A rope that crosses no other one any more is free and leaves the board. When all are gone the level is won.
// A level is one line: columns, rows, seconds | closed slots | ropes, separated by a blank. A rope: colour, a letter for each pin (. moves, x is
// screwed down), then a sign or nothing: *n frozen until n ropes are gone, @n locked until rope n is gone; then : and its shape, three characters a point, / between the pins
import {rope, copy, step, bounds, heat, crossings, R, N, STEPS} from './ropes.js';
export const COUNT = 2000, TOUGH = 1000;
const ABC = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()+,-.<=>?[]^_{}~', M = ABC.length - 1, FREE = 8; // FREE: so many frames in a row without a crossing
export const slotAt = (w, s) => [s % w.w, s / w.w | 0];

export function parse(line) {
  const [size, closed, list] = line.split('|'), [w, h, time] = size.split(',').map(Number);
  const ropes = list.split(' ').map(t => {
    const i = t.indexOf(':'), m = t.slice(0, i).match(/^(\w)([.x]+)(?:([*@])(\d+))?$/), parts = t.slice(i + 1).split('/').map(q => { const l = []; for (let k = 0; k < q.length; k += 3) l.push([ABC.indexOf(q[k]) / M * w - .5, ABC.indexOf(q[k + 1]) / M * h - .5, R + ABC.indexOf(q[k + 2]) / M * 1.2]); return l });
    for (const l of parts) for (const e of [l[0], l[l.length - 1]]) { e[0] = Math.round(e[0]); e[1] = Math.round(e[1]); e[2] = R } // the pins stand exactly in their slots
    const r = rope([parts[0][0], ...parts.map(l => l[l.length - 1])], parseInt(m[1], 36));
    parts.forEach((l, k) => { // N points at even distances along the shape
      const d = [0]; for (let j = 1; j < l.length; j++) d.push(d[j - 1] + Math.sqrt((l[j][0] - l[j - 1][0]) ** 2 + (l[j][1] - l[j - 1][1]) ** 2 + (l[j][2] - l[j - 1][2]) ** 2)); let j = 1;
      for (let i = 1; i < N; i++) { const at = d[d.length - 1] * i / N; while (j < l.length - 1 && d[j] < at) j++; const f = (at - d[j - 1]) / (d[j] - d[j - 1] || 1); for (let c = 0; c < 3; c++) r.p[(k * N + i) * 3 + c] = l[j - 1][c] + (l[j][c] - l[j - 1][c]) * f } });
    r.pins.forEach((q, k) => { q.s = q.x + q.y * w; q.bolt = m[2][k] === 'x' }); r.ice = m[3] === '*' ? +m[4] : 0; r.lock = m[3] === '@' ? +m[4] : -1; return r;
  });
  return start({w, h, time, closed: closed ? closed.split(',').map(Number) : [], ropes});
}
export const start = w => { w.ropes.forEach((r, i) => { bounds(r); r.id = i; r.calm = 0; r.ice ??= 0; r.lock ??= -1 }); return Object.assign(w, {left: w.ropes.slice(), gone: 0, since: 0, calm: 0, still: false, cross: []}) };
export function format(w) {
  const c = (v, m, o = .5) => ABC[Math.max(0, Math.min(M, Math.round((v + o) / m * M)))];
  return [w.w, w.h, w.time].join() + '|' + w.closed.join() + '|' + w.ropes.map(r => r.color.toString(36) + r.pins.map(q => q.bolt ? 'x' : '.').join('') + (r.ice ? '*' + r.ice : r.lock >= 0 ? '@' + r.lock : '') + ':' + r.pins.slice(1).map((_, k) => thin(r.p, k * N, k * N + N).map(i => c(r.p[i * 3], w.w) + c(r.p[i * 3 + 1], w.h) + c(r.p[i * 3 + 2], 1.2, -R)).join('')).join('/')).join(' ');
}
function thin(p, a, b) { // the points that are needed to keep the shape
  let far = 0, at = 0; const x = p[a * 3], y = p[a * 3 + 1], z = p[a * 3 + 2], ux = p[b * 3] - x, uy = p[b * 3 + 1] - y, uz = p[b * 3 + 2] - z, uu = ux * ux + uy * uy + uz * uz + 1e-12;
  for (let i = a + 1; i < b; i++) { const rx = p[i * 3] - x, ry = p[i * 3 + 1] - y, rz = p[i * 3 + 2] - z, f = Math.max(0, Math.min(1, (rx * ux + ry * uy + rz * uz) / uu)), d = (rx - ux * f) ** 2 + (ry - uy * f) ** 2 + (rz - uz * f) ** 2; if (d > far) { far = d; at = i } }
  return far < .025 ** 2 ? [a, b] : [...thin(p, a, at), ...thin(p, at, b).slice(1)];
}
export const clone = w => { const ropes = w.ropes.map(copy); return {...w, ropes, left: w.left.map(r => ropes[r.id]), cross: []} };

export const frozen = (w, r) => r.ice > w.gone, locked = (w, r) => r.lock >= 0 && w.left.some(q => q.id === r.lock);
export const movable = (w, r, k) => w.left.includes(r) && !r.pins[k].bolt && !frozen(w, r) && !locked(w, r);
export const pinIn = (w, s) => { for (const r of w.left) for (let k = 0; k < r.pins.length; k++) if (r.pins[k].s === s) return [r, k]; return null };
export const empty = (w, s) => !w.closed.includes(s) && !pinIn(w, s);
export function lift(w, r, k) { const q = r.pins[k]; q.up = true; q.to = [q.x, q.y]; q.waited = 0; wake(w) }
export function place(w, r, k, s) { const q = r.pins[k]; q.s = s; q.up = false; q.to = slotAt(w, s); q.waited = 0; wake(w) }
export const wake = w => { w.since = w.calm = 0; w.still = false };
export function take(w, r) { w.left = w.left.filter(q => q !== r); w.gone++; wake(w) } // off the board, also for the scissors

// one frame of 1/60 s; returns the ropes that have become free
export function frame(w) {
  if (w.still) return []; const busy = w.left.some(r => r.pins.some(q => q.to)); let most = 0;
  for (let k = 0; k < STEPS; k++) { w.since = busy ? 0 : w.since + 1; most = Math.max(most, step(w.left, heat(w.since))) }
  w.cross = crossings(w.left); const tied = new Set(); for (const [a, b] of w.cross) { tied.add(w.left[a]); tied.add(w.left[b]) }
  const free = []; for (const r of w.left) { if (tied.has(r) || r.pins.some(q => q.to) || frozen(w, r) || locked(w, r)) r.calm = 0; else if (++r.calm >= FREE) free.push(r) }
  for (const r of free) take(w, r);
  w.quick = most; w.calm = most < 4e-4 && !free.length ? w.calm + 1 : 0; if (!busy && w.calm > FREE + 2) w.still = true; return free;
}
export function rest(w, soon) { const out = []; for (let k = 0; k < 2000 && !w.still && !(soon && w.quick < soon && w.since > 80 && !w.left.some(r => r.calm)); k++) out.push(...frame(w)); return out } // soon: the simulated player doesn't wait until everything lies still
export const won = w => !w.left.length;
