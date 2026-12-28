// How gummies and monsters look. One cell is one unit; the caller scales the context.
import {SHAPES, size} from './rules.js';
export const COLORS = {a: ['#ff4a5c', '#b51f3a', '#ff8b8f'], b: ['#ff962b', '#bd5a08', '#ffc27a'], c: ['#ffd92e', '#c09000', '#fff08c'], d: ['#43c451', '#1b7d34', '#93ea8c'],
  e: ['#38a5ff', '#1660b8', '#93d4ff'], f: ['#9a5cf5', '#5a28ad', '#c9a3ff'], g: ['#ff7ac6', '#bb3c88', '#ffb8e2'], h: ['#f6eddc', '#a8987f', '#ffffff'],
  w: ['#ff7ac6', '#7a4bc4', '#ffffff'], x: ['#d39a5c', '#82501f', '#ecc08a']};
const RAINBOW = ['#ff5c6c', '#ff9f38', '#ffdc3a', '#52cc5c', '#40a9ff', '#a067f7'];
const TAU = Math.PI * 2;
// a sign for every colour, so that nobody has to tell colours apart; about 1 wide
const SIGNS = {
  a: 'M0 .42C-.3 .2-.46 0-.46-.18A.24 .24 0 0 1 0-.24A.24 .24 0 0 1 .46-.18C.46 0 .3 .2 0 .42z', b: 'M-.4 0A.4 .4 0 1 1 .4 0A.4 .4 0 1 1-.4 0zM-.17 0A.17 .17 0 1 0 .17 0A.17 .17 0 1 0-.17 0z',
  c: 'M0-.48L.14-.16L.48-.13L.22 .09L.3 .43L0 .25L-.3 .43L-.22 .09L-.48-.13L-.14-.16z', d: 'M0-.42L.46 .38H-.46z', e: 'M0-.48C.2-.18 .34-.02 .34 .14A.34 .32 0 0 1-.34 .14C-.34-.02-.2-.18 0-.48z',
  f: 'M0-.48L.36 0L0 .48L-.36 0z', g: 'M-.15-.45H.15V-.15H.45V.15H.15V.45H-.15V.15H-.45V-.15H-.15z', h: 'M.12-.44A.45 .45 0 1 0 .42 .2A.38 .38 0 0 1 .12-.44z', w: 'M0-.5Q.08-.08 .5 0Q.08 .08 0 .5Q-.08 .08-.5 0Q-.08-.08 0-.5z'};
const signs = Object.fromEntries(Object.entries(SIGNS).map(([k, d]) => [k, new Path2D(d)]));
function sign(c, k, x, y, s, fill) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = fill; c.fill(signs[k]); c.restore() }

// the outline of a shape, pulled in by d, with round corners
function outline(shape, d, r) {
  const cells = SHAPES[shape], has = (x, y) => cells.some(c => c[0] === x && c[1] === y), next = new Map();
  const edge = (x, y, u, v) => next.set(x + ',' + y, [x, y, u, v]);
  for (const [x, y] of cells) { if (!has(x, y - 1)) edge(x, y, 1, 0); if (!has(x + 1, y)) edge(x + 1, y, 0, 1); if (!has(x, y + 1)) edge(x + 1, y + 1, -1, 0); if (!has(x - 1, y)) edge(x, y + 1, 0, -1) }
  const all = [], first = next.values().next().value; let e = first; do { all.push(e); e = next.get((e[0] + e[2]) + ',' + (e[1] + e[3])) } while (e !== first);
  const p = []; all.forEach((e, i) => { const q = all[(i || all.length) - 1]; if (q[2] !== e[2] || q[3] !== e[3]) p.push([e[0] - (q[3] + e[3]) * d, e[1] + (q[2] + e[2]) * d]) });
  const path = new Path2D(), n = p.length; path.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2); p.forEach((a, i) => { const b = p[(i + 1) % n]; path.arcTo(a[0], a[1], b[0], b[1], r) }); path.closePath(); return path;
}
// the cell nearest to the middle carries the sign
export function heart(shape) { const [w, h] = size(shape), far = c => Math.hypot(c[0] + .5 - w / 2, c[1] + .5 - h / 2); return SHAPES[shape].reduce((a, b) => far(b) < far(a) - .01 ? b : a) }

function jelly(c, shape, color, d, r) {
  const [mid, dark, light] = COLORS[color], [w, h] = size(shape), path = outline(shape, d, r);
  c.save(); c.translate(0, .07); c.fillStyle = dark; c.fill(path); c.restore();
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, light); g.addColorStop(Math.min(.5, .45 / h), mid); g.addColorStop(1, mid); c.fillStyle = g;
  if (color === 'w') { const q = c.createLinearGradient(0, 0, w, h); RAINBOW.forEach((k, i) => q.addColorStop((i + .5) / 6, k)); c.fillStyle = q }
  c.fill(path);
  c.save(); c.clip(path); c.strokeStyle = light; c.globalAlpha = .55; c.lineWidth = .1; c.stroke(path); c.restore();
}
// g: a gummy of the rules; ice: how many are still to be eaten before it thaws
export function gummy(c, g, ice) {
  const cells = SHAPES[g.shape], has = (x, y) => cells.some(q => q[0] === x && q[1] === y), [hx, hy] = heart(g.shape), ink = k => k === 'h' ? '#8a785cb0' : '#ffffffd0';
  jelly(c, g.shape, g.color, .045, .27); if (g.inner) jelly(c, g.shape, g.inner, .24, .13);
  if (g.color === 'x') { // a cookie: chips instead of a shine and a sign
    c.fillStyle = '#5a3213'; for (const [x, y] of cells) for (const [p, q, r] of [[.3, .32, .085], [.68, .26, .06], [.52, .56, .09], [.26, .74, .06], [.76, .72, .08]]) { c.beginPath(); c.arc(x + p, y + q, r, 0, TAU); c.fill() } return;
  }
  if (!g.inner) { c.strokeStyle = '#ffffff9c'; c.lineWidth = .085; c.lineCap = 'round'; for (const [x, y] of cells) if (!has(x, y - 1) && (!has(x - 1, y) || has(x - 1, y - 1))) { let n = x; while (has(n + 1, y) && !has(n + 1, y - 1)) n++; c.beginPath(); c.moveTo(x + .27, y + .19); c.lineTo(n + .5, y + .19); c.moveTo(n + .68, y + .19); c.lineTo(n + .69, y + .19); c.stroke() } }
  sign(c, g.inner || g.color, hx + .5, hy + .54, g.inner ? .3 : g.way ? .3 : .4, ink(g.inner || g.color));
  if (g.way) { // arrows on both ends of the row or column it can slide along
    c.save(); c.translate(hx + .5, hy + .54); if (g.way === '|') c.rotate(Math.PI / 2); c.strokeStyle = '#fff'; c.lineWidth = .1; c.lineCap = c.lineJoin = 'round'; c.shadowColor = '#0006'; c.shadowBlur = 3;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * .25, -.13); c.lineTo(s * .37, 0); c.lineTo(s * .25, .13); c.stroke() } c.restore();
  }
  if (ice > 0) {
    const path = outline(g.shape, .02, .16); c.fillStyle = '#c4ecff70'; c.fill(path); c.strokeStyle = '#fff'; c.lineWidth = .06; c.stroke(path);
    c.save(); c.clip(path); c.strokeStyle = '#ffffffd0'; c.lineWidth = .05; for (const [x, y] of cells) { c.beginPath(); c.moveTo(x + .12, y + .42); c.lineTo(x + .42, y + .1); c.moveTo(x + .7, y + .92); c.lineTo(x + .92, y + .68); c.stroke() } c.restore();
    const o = cells.find(q => q[0] !== hx || q[1] !== hy); if (o) sign(c, g.color, o[0] + .5, o[1] + .5, .36, '#fff');
    count(c, hx + .5, hy + .5, ice, g.color === 'h' ? '#6d5f47' : COLORS[g.color][1], '#fff');
  }
}
export function count(c, x, y, n, bg, fg) { c.fillStyle = bg; c.beginPath(); c.arc(x, y, .29, 0, TAU); c.fill(); c.fillStyle = fg; c.font = '700 .42px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x, y + .025) }

// a wall; left: how many until it crumbles, 0: never. look: [top, front, dots]
export function wall(c, x, y, left, look) {
  const [top, front, dots] = left ? ['#c9b79c', '#8a7658', '#a08c6d'] : look; c.fillStyle = front; c.beginPath(); c.roundRect(x + .01, y + .03, .98, .97, .14); c.fill(); c.fillStyle = top; c.beginPath(); c.roundRect(x + .01, y + .01, .98, .86, .14); c.fill();
  if (!left) { c.fillStyle = dots; for (const [p, q] of [[.22, .22], [.78, .22], [.22, .66], [.78, .66]]) { c.beginPath(); c.arc(x + p, y + q, .06, 0, TAU); c.fill() } return }
  c.strokeStyle = front; c.lineWidth = .05; c.lineCap = c.lineJoin = 'round'; for (const l of [[.06, .3, .24, .36, .3, .1], [.95, .22, .78, .34, .8, .55, .94, .62], [.1, .72, .26, .62, .34, .84], [.62, .84, .7, .7]]) { c.beginPath(); for (let i = 0; i < l.length; i += 2) c.lineTo(x + l[i], y + l[i + 1]); c.stroke() }
  count(c, x + .5, y + .44, left, '#5b4a33', '#fff');
}

// a monster on the rim, drawn as if it sat on the upper one: the board is below y = 0.
// open 0..1, look: where the eyes turn, sleep: how many until it wakes, full: nothing left to eat, up: turn that keeps signs upright, blink: eyes shut for a moment
export function monster(c, m, {open, look, sleep, full, up, blink}) {
  const [mid, dark, light] = COLORS[m.color], w = m.len / 2 - .05, h = .74;
  const body = new Path2D(); body.moveTo(-w, 0); body.lineTo(-w, -h + .3); body.quadraticCurveTo(-w, -h, -w + .3, -h); body.lineTo(w - .3, -h); body.quadraticCurveTo(w, -h, w, -h + .3); body.lineTo(w, 0); body.closePath();
  c.fillStyle = dark; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * (w - .08), -h + .2); c.lineTo(s * (w - .1), -h - .13); c.lineTo(s * (w - .34), -h + .04); c.fill() }
  const g = c.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, light); g.addColorStop(.4, mid); g.addColorStop(1, dark); c.fillStyle = g; c.fill(body);
  const t = sleep || full ? .07 : .17 + open * .1, n = Math.max(3, Math.round(m.len * 3)), a = -w + .05, step = 2 * (w - .05) / n;
  c.fillStyle = '#3a0d22'; c.beginPath(); c.roundRect(a - .01, -t - .02, 2 * (w - .04), t + .04, [.07, .07, 0, 0]); c.fill();
  if (!sleep && !full) { c.fillStyle = '#fff'; for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(a + i * step + .015, -t - .02); c.lineTo(a + (i + 1) * step - .015, -t - .02); c.lineTo(a + (i + .5) * step, -t + .13); c.fill() } }
  const y = -.47 - open * .03, one = m.len === 1, eyes = one ? [-.2] : [-.38, .38];
  for (const x of eyes) {
    c.lineCap = 'round'; c.lineWidth = .06; c.strokeStyle = m.color === 'h' ? '#5c4d36' : '#fff';
    if (sleep || full) { c.beginPath(); if (full) c.arc(x, y + .06, .13, Math.PI * 1.1, Math.PI * 1.9); else c.arc(x, y - .05, .13, Math.PI * .1, Math.PI * .9); c.stroke(); continue }
    if (blink) { c.beginPath(); c.moveTo(x - .13, y); c.lineTo(x + .13, y); c.stroke(); continue }
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, .17, 0, TAU); c.fill(); c.fillStyle = '#1d1433'; c.beginPath(); c.arc(x + look[0] * .07, y + look[1] * .07, .09, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + look[0] * .07 - .03, y + look[1] * .07 - .03, .03, 0, TAU); c.fill();
  }
  c.save(); c.translate(one ? .21 : 0, y); c.rotate(up); if (sleep) count(c, 0, 0, sleep, '#1d1433', '#fff'); else sign(c, m.color, 0, 0, one ? .28 : .3, m.color === 'h' ? '#8a785c' : '#fff'); c.restore();
}
