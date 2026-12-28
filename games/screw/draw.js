// All pictures: the board, the planks, holes, screws and locks. u is how many pixels a cell has.
import {CELL, HALF} from './rules.js'; import {rng} from './kit.js';
export const GOLD = '#ffd23f', LOCKS = ['#ffc93a', '#6fd3ff'];
// wood: main colour, light edge, dark edge, grain
const WOOD = [['#e9b56c', '#ffdba0', '#a86f2e', '#c98d43'], ['#c9743c', '#f0a268', '#7f3f17', '#a4562590'], ['#8d5130', '#bb7a52', '#4f2811', '#6d3a1c'], ['#d9584a', '#ff9080', '#8a2a22', '#b03f34'], ['#4d9d8c', '#86d3c1', '#235a4e', '#378172'], ['#5b83c4', '#97b9f0', '#2c4a80', '#446aa8'], ['#e6cfa2', '#fff0cf', '#a48753', '#c9ad78']];
export const CHIPS = WOOD.map(w => w[0]);
const canvas = (w, h, k) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const x = c.getContext('2d'); x.scale(k, k); return [c, x] }, dpr = () => Math.min(3, devicePixelRatio || 1);
function grain(c, r, x, y, w, h, u, color, alpha) { // long wavy lines and a few knots
  c.strokeStyle = color; c.lineCap = 'round';
  for (let v = y; v < y + h; v += u * (.07 + r() * .09)) { c.globalAlpha = alpha * (.35 + r() * .65); c.lineWidth = u * (.012 + r() * .025); c.beginPath(); const p = r() * 7, a = u * (.02 + r() * .05), f = .5 + r(); for (let q = x; q <= x + w + u * .3; q += u * .3) c[q === x ? 'moveTo' : 'lineTo'](q, v + Math.sin(q / u * f + p) * a); c.stroke() }
  c.globalAlpha = 1;
}
export function drawBoard(L, u) {
  const m = u * .75, w = (L.W - 1) * u + 2 * m, h = (L.H - 1) * u + 2 * m, pad = u * .3, [img, c] = canvas(w + 2 * pad, h + 2 * pad, dpr()), r = rng(5), R = u * .42; c.translate(pad, pad);
  c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = u * .3 * dpr(); c.shadowOffsetY = u * .1 * dpr(); c.fillStyle = '#7d5238'; c.beginPath(); c.roundRect(0, 0, w, h, R); c.fill(); c.restore();
  c.save(); c.beginPath(); c.roundRect(0, 0, w, h, R); c.clip(); const n = Math.max(4, Math.round(h / u / 1.3)); // boards side by side
  for (let i = 0; i < n; i++) { c.fillStyle = ['#c99a6b', '#c29263', '#cfa173'][i * 2 % 3]; c.fillRect(0, h * i / n, w, h / n + 1); grain(c, r, 0, h * i / n + u * .08, w, h / n - u * .12, u, '#8a5c36', .38); c.fillStyle = 'rgba(70,38,18,.4)'; c.fillRect(0, h * (i + 1) / n - u * .02, w, u * .035) }
  c.restore(); const b = u * .16; c.lineWidth = b; c.strokeStyle = '#8b5a38'; c.beginPath(); c.roundRect(b / 2, b / 2, w - b, h - b, R - b / 2); c.stroke(); c.lineWidth = u * .03; c.strokeStyle = 'rgba(255,220,170,.4)'; c.beginPath(); c.roundRect(u * .02, u * .02, w - u * .04, h - u * .04, R); c.stroke(); c.strokeStyle = 'rgba(60,30,12,.45)'; c.beginPath(); c.roundRect(b, b, w - 2 * b, h - 2 * b, R - b); c.stroke();
  return {img, dx: m + pad, dy: m + pad, w: w + 2 * pad, h: h + 2 * pad};
}
export function drawHole(c, x, y, u) {
  c.fillStyle = 'rgba(255,226,180,.55)'; c.beginPath(); c.arc(x, y + u * .025, u * .215, 0, 7); c.fill(); c.fillStyle = '#4a2c1b'; c.beginPath(); c.arc(x, y, u * .2, 0, 7); c.fill(); c.fillStyle = '#26140c'; c.beginPath(); c.arc(x, y + u * .03, u * .16, 0, 7); c.fill();
}
// a plank, lying as in the level, with real holes; shade is its shadow
export function plankPicture(P, u, tone, seed, key) {
  const pts = P.paths.flat(), k = u / CELL, m = u * .5, x0 = Math.min(...pts.map(p => p[0])) * k - m, y0 = Math.min(...pts.map(p => p[1])) * k - m, w = Math.max(...pts.map(p => p[0])) * k + m - x0, h = Math.max(...pts.map(p => p[1])) * k + m - y0, [main, light, dark, line] = WOOD[tone], r = rng(seed);
  const [img, c] = canvas(w, h, dpr()), [shade, d] = canvas(w, h, 1); c.translate(-x0, -y0); d.translate(-x0, -y0);
  const shape = (c, half, color, dy = 0) => { c.strokeStyle = c.fillStyle = color; c.lineWidth = half * 2 * u; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (const p of P.paths) p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * k, y * k + dy)); c.stroke(); if (P.solids.length) c.fill('evenodd') }, H = HALF / CELL;
  shape(c, H, dark); shape(c, H - .035, light, -u * .008); shape(c, H - .07, main, u * .012);
  c.globalCompositeOperation = 'source-atop'; const [a, b, e, f] = P.segs.reduce((x, y) => Math.hypot(y[2] - y[0], y[3] - y[1]) > Math.hypot(x[2] - x[0], x[3] - x[1]) ? y : x), ang = Math.atan2(f - b, e - a), far = w + h; c.save(); c.translate(x0 + w / 2, y0 + h / 2); c.rotate(ang); grain(c, r, -far / 2, -far / 2, far, far, u, line.slice(0, 7), .6); c.restore();
  c.globalCompositeOperation = 'source-over';
  for (const [x, y] of P.holes) { c.fillStyle = dark; c.globalAlpha = .75; c.beginPath(); c.arc(x * k, y * k, u * .235, 0, 7); c.fill(); c.globalAlpha = 1 }
  if (key) { const at = keySpot(P); c.save(); c.translate(at[0] * k, at[1] * k); c.scale(u, u); keyShape(c, key); c.restore() }
  shape(d, H, 'rgba(35,14,8,.42)');
  for (const x of [c, d]) { x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; for (const [p, q] of P.holes) { x.beginPath(); x.arc(p * k, q * k, u * .2, 0, 7); x.fill() } }
  return {img, shade, dx: -x0, dy: -y0, w: img.width / dpr(), h: img.height / dpr()};
}
// between two holes, where no screw sits
function keySpot(P) { let best = [0, 0], most = -1; for (const [a, b, c, d] of P.segs) for (let t = 0; t <= 1; t += .125) { const p = [a + (c - a) * t, b + (d - b) * t], e = Math.min(...P.holes.map(h => Math.hypot(h[0] - p[0], h[1] - p[1]))); if (e > most + 1) { most = e; best = p } } return best }
function keyShape(c, color) { c.lineCap = c.lineJoin = 'round'; for (const [w, s] of [[.13, '#3a2110'], [.06, color]]) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.arc(-.1, 0, .075, 0, 7); c.moveTo(-.02, 0); c.lineTo(.19, 0); c.lineTo(.19, .08); c.moveTo(.1, 0); c.lineTo(.1, .07); c.stroke() } }
// up: 0 screwed in, 1 pulled out
export function drawScrew(c, x, y, u, up, turn) {
  const r = u * (.285 + up * .035), lift = up * u * .34;
  c.fillStyle = `rgba(30,12,6,${.42 - up * .14})`; c.beginPath(); c.ellipse(x + u * (.03 + up * .1), y + u * (.06 + up * .16), r, r * .96, 0, 0, 7); c.fill();
  if (up > .02) { const w = u * .1; c.fillStyle = '#8f9bb0'; c.beginPath(); c.moveTo(x - w, y - lift); c.lineTo(x + w, y - lift); c.lineTo(x + w * .8, y - u * .02); c.lineTo(x, y + u * .1); c.lineTo(x - w * .8, y - u * .02); c.fill(); c.strokeStyle = '#5a657a'; c.lineWidth = u * .03; for (let i = 1; i < 5; i++) { const v = y - lift + (lift + u * .02) * i / 5; c.beginPath(); c.moveTo(x - w, v + u * .02); c.lineTo(x + w, v - u * .02); c.stroke() } }
  y -= lift; let s = c.createRadialGradient(x - r * .35, y - r * .45, r * .1, x, y, r); s.addColorStop(0, '#ffffff'); s.addColorStop(.45, '#d3dbe8'); s.addColorStop(1, '#8a96ad'); c.fillStyle = '#4b566b'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = s; c.beginPath(); c.arc(x, y, r * .92, 0, 7); c.fill();
  c.save(); c.translate(x, y); c.rotate(turn); c.lineCap = 'round'; for (const [w, q, o] of [[.3, '#f8fbff', .06], [.27, '#4b566b', 0]]) { c.strokeStyle = q; c.lineWidth = r * w; c.beginPath(); c.moveTo(-r * .5, 0); c.lineTo(r * .5, 0); c.moveTo(0, -r * .5); c.lineTo(0, r * .5); if (o) { c.save(); c.rotate(-turn); c.translate(0, r * o); c.rotate(turn); c.stroke(); c.restore() } else c.stroke() } c.restore();
}
// a padlock over the screw; k from 0 to 1 opens it and lets it vanish
export function drawLock(c, x, y, u, color, k) {
  c.save(); c.globalAlpha = 1 - Math.max(0, k - .4) / .6; c.translate(x, y - k * u * .3); c.scale(u * (1 + k * .3), u * (1 + k * .3)); c.lineCap = 'round';
  for (const [w, s] of [[.15, '#3a2110'], [.075, '#eef2f8']]) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(-.12, 0); c.lineTo(-.12, -.12 - k * .1); c.arc(0, -.12 - k * .1, .12, Math.PI, 0); if (k < .1) c.lineTo(.12, 0); c.stroke() }
  c.fillStyle = '#3a2110'; c.beginPath(); c.roundRect(-.24, -.07, .48, .37, .09); c.fill(); c.fillStyle = color; c.beginPath(); c.roundRect(-.2, -.03, .4, .29, .06); c.fill(); c.fillStyle = '#3a2110'; c.beginPath(); c.arc(0, .09, .05, 0, 7); c.fill(); c.fillRect(-.02, .1, .04, .09); c.restore();
}
