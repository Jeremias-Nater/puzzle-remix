// The pictures: sheets rendered from 3D models (make-art.mjs, models.mjs), and the ground, which is painted for the screen size.
import {rng} from './rules.js';
// per picture: width and height in cells, how far down (0..1) the thing stands, and how many columns and rows the sheet has
export const SHEETS = {cars: [1.7, 1.7, .68, 9, 2], drive: [1.7, 1.7, .68, 9, 9], things: [1.6, 2, .7, 7, 1], props: [1.6, 2, .8, 5, 1], train: [1.8, 1.6, .75, 9, 2], town: [8, 4.6, .77, 1, 1]};
const im = {}; let all = null;
// they are unpacked right away, as bitmaps: a browser unpacks an image only when it is drawn for the first time, and that made the game stop for a moment
const unpacked = i => i.decode().then(() => createImageBitmap(i)).catch(() => i);
export const pics = () => all ||= Promise.all(Object.keys(SHEETS).map(k => new Promise((ok, no) => { const i = new Image(); i.onload = () => unpacked(i).then(b => { im[k] = b; ok() }); i.onerror = no; i.src = `pics/${k}.webp` }))).catch(e => { all = null; throw e });
export function cut(sheet, col, row, px) { // one picture at the size it is needed, so that the screen gets it without scaling. Row 2 of the cars: eyes closed for a moment
  const [w, h, , cols, rows] = SHEETS[sheet], i = im[sheet], cw = i.width / cols, ch = i.height / rows, o = new OffscreenCanvas(Math.ceil(w * px), Math.ceil(h * px)), x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, col * cw, (sheet === 'cars' ? Math.min(row, 1) : row) * ch, cw, ch, 0, 0, o.width, o.height);
  if (sheet === 'cars' && row === 1) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(28,36,84,.14)'; x.fillRect(0, 0, o.width, o.height) } return o; // sleeping cars are a little darker
}
export function ground({c, W, H, U, S, gx, gy, lane, sy, ty, s, slotX, free}) {
  const q = c.getTransform().a, o = new OffscreenCanvas(Math.ceil(W * q), Math.ceil(H * q)), b = o.getContext('2d'), r = rng(s.w * 31 + s.h); b.scale(q, q); b.imageSmoothingQuality = 'high';
  const fill = (y0, y1, ...cs) => { const g = b.createLinearGradient(0, y0, 0, y1); cs.forEach((k, i) => g.addColorStop(i / (cs.length - 1), k)); return g }, rect = (x, y, w, h, rad, f) => { b.fillStyle = f; b.beginPath(); b.roundRect(x, y, w, h, rad); b.fill() };
  // grit: thousands of dots, so they are painted on one tile that is repeated. area: how much room each dot has
  const speck = (x, y, w, h, area, light, dark) => { const T = 192, o = new OffscreenCanvas(Math.round(T * q), Math.round(T * q)), g = o.getContext('2d'), k = o.width / T; g.scale(k, k); for (let i = 0; i < T * T / area; i++) { g.fillStyle = i % 2 ? light : dark; g.fillRect(r() * (T - 2), r() * (T - 2), 1 + r(), 1 + r()) } const p = b.createPattern(o, 'repeat'); p.setTransform(new DOMMatrix().scale(1 / k)); b.fillStyle = p; b.fillRect(x, y, w, h) };
  const prop = (sheet, col, row, x, y, k) => { const [w, h, base, cols, rows] = SHEETS[sheet], i = im[sheet], cw = i.width / cols, ch = i.height / rows; b.drawImage(i, col * cw, row * ch, cw, ch, x - w * k / 2, y - h * base * k, w * k, h * k) };
  // paving
  b.fillStyle = '#96695e'; b.fillRect(0, 0, W, H); const tw = 34, th = 24; for (let y = 0, k = 0; y < H; y += th, k++) for (let x = -tw * (k % 2) / 2; x < W; x += tw) { const l = 61 + r() * 4.5; rect(x + .8, y + .8, tw - 1.6, th - 1.6, 4, `hsl(${12 + r() * 8} 25% ${l}%)`); b.fillStyle = 'rgba(255,255,255,.14)'; b.fillRect(x + 4, y + 1.5, tw - 8, 1.2) }
  const w = s.w * U, h = s.h * U, x = gx, y = gy, top = lane - U * .36, end = sy + S * .72, edge = Math.max(9, U * .2);
  // the town stands behind the lot
  const street = y - edge - U * .3, [tws, ths, tb] = SHEETS.town, unit = Math.max(46, Math.min(66, W / 7.6)), full = tws * unit; b.fillStyle = fill(0, street, '#8ed2ff', '#d9f1ff'); b.fillRect(0, 0, W, Math.max(0, street - unit * 1.9)); for (let k = -Math.ceil((W / 2 + full) / full); k <= Math.ceil(W / full); k++) { const X = W / 2 - full / 2 + k * full; if (X < W && X + full > 0) b.drawImage(im.town, X, street - ths * unit + unit * .22, full, ths * unit) }
  // the road with kerbs
  const kerb = (y, up) => { rect(-9, y - 4, W + 18, 12, 0, '#a9793f'); rect(-9, y - 5, W + 18, 10, 0, fill(y - 5, y + 5, '#fff0d2', '#e7bf85')); b.fillStyle = 'rgba(130,84,36,.45)'; for (let X = 12; X < W; X += 46) b.fillRect(X, y - 5, 1.5, 10); if (up) { b.fillStyle = fill(y + 7, y + 20, 'rgba(14,18,52,.42)', 'rgba(14,18,52,0)'); b.fillRect(0, y + 7, W, 13) } };
  b.fillStyle = fill(top, end, '#56639a', '#535f95'); b.fillRect(0, top, W, end - top); speck(0, top, W, end - top, 45, 'rgba(255,255,255,.07)', 'rgba(10,14,50,.10)'); kerb(top - 2, true);
  // the lot: a kerb around it with depth, open at the bottom
  rect(x - edge, y - edge + 5, w + 2 * edge, h + edge + U * .12, edge * 1.1, 'rgba(70,38,8,.35)'); rect(x - edge, y - edge, w + 2 * edge, h + edge + U * .1, edge * 1.1, fill(y - edge, y + h, '#b98a4e', '#a9793f')); rect(x - edge, y - edge - 3, w + 2 * edge, h + edge + U * .08, edge * 1.1, fill(y - edge, y + h, '#fff3da', '#edc78e')); rect(x - edge + 2.5, y - edge - .5, w + 2 * edge - 5, h + edge + U * .05, edge * .9, fill(y - edge, y + h, '#f9deb0', '#e9bf82'));
  b.save(); b.beginPath(); b.roundRect(x - 3, y - 4, w + 6, h + U * .7, 9); b.clip(); b.fillStyle = fill(y, y + h + U * .4, '#6674ac', '#56639a'); b.fillRect(x - 3, y - 4, w + 6, h + U * .62); speck(x, y, w, h + U * .4, 45, 'rgba(255,255,255,.07)', 'rgba(10,14,50,.10)');
  b.fillStyle = fill(y - 4, y + 14, 'rgba(14,18,52,.5)', 'rgba(14,18,52,0)'); b.fillRect(x - 3, y - 4, w + 6, 18); for (const [X, k] of [[x - 3, 1], [x + w + 3, -1]]) { const g = b.createLinearGradient(X, 0, X + 11 * k, 0); g.addColorStop(0, 'rgba(14,18,52,.4)'); g.addColorStop(1, 'rgba(14,18,52,0)'); b.fillStyle = g; b.fillRect(k > 0 ? X : X - 11, y, 11, h) } b.restore();
  b.lineCap = 'round'; b.strokeStyle = 'rgba(214,224,255,.34)'; b.lineWidth = Math.max(1.5, U * .035); b.beginPath(); for (let i = 1; i < s.w; i++) for (let j = 0; j < s.h; j++) { b.moveTo(x + i * U, y + (j + .3) * U); b.lineTo(x + i * U, y + (j + .7) * U) } b.stroke();
  // the spaces
  const hw = s.spaces * S, hx = W / 2 - hw / 2, hy = sy - S * .56, hh = S * 1.16; rect(hx - 6, hy - 2, hw + 12, hh + 11, 14, 'rgba(12,16,50,.45)'); rect(hx - 5, hy - 5, hw + 10, hh + 11, 13, '#a9b8e2'); rect(hx - 5, hy - 5, hw + 10, hh + 7, 13, fill(hy, hy + hh, '#ffffff', '#dce5fb'));
  for (let i = 0; i < s.spaces; i++) { const X = slotX(i) - S / 2 + 1.5, z = S - 3; rect(X, hy, z, hh - 3, 8, fill(hy, hy + hh, '#27336b', '#3d4c8f')); rect(X, hy, z, 7, [8, 8, 0, 0], 'rgba(8,10,40,.3)');
    b.fillStyle = 'rgba(190,206,255,.2)'; b.font = `700 ${S * .5}px Fredoka,sans-serif`; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText('P', X + z / 2, sy + S * .05) }
  kerb(end, false);
  // the railway on gravel
  const g0 = ty - S * .3, g1 = ty + S * .52; b.fillStyle = fill(g0, g1, '#a58c78', '#8b725f'); b.fillRect(0, g0, W, g1 - g0); speck(0, g0, W, g1 - g0, 14, 'rgba(255,240,220,.35)', 'rgba(60,34,20,.3)');
  for (let X = -4; X < W + 20; X += S * .46) { rect(X, ty - S * .2, S * .2, S * .66, 3, '#5a3218'); rect(X, ty - S * .22, S * .2, S * .63, 3, fill(ty - S * .2, ty + S * .4, '#b9713a', '#8f4f24')) }
  for (const Y of [-.08, .26]) { b.fillStyle = 'rgba(40,20,10,.4)'; b.fillRect(0, ty + Y * S + 5, W, 3); b.fillStyle = fill(ty + Y * S - 1, ty + Y * S + 5, '#ffffff', '#aebad8', '#66729a'); b.fillRect(0, ty + Y * S - 1, W, 6) }
  // a promenade below
  const p0 = g1 + S * .95; if (p0 + 6 < free) { kerb(g1 + 2, false); const n = Math.ceil(W / 78); for (let i = 0; i < n; i++) prop('props', [2, 1, 0, 3, 1][i % 5], 0, (i + .5) * W / n, p0, 40) }
  if (gx > 110) for (const X of [gx - 60, W - gx + 60]) for (let Y = gy + 60, k = 0; Y < top - 10; Y += 84, k++) prop(...(k % 3 === 1 ? ['props', 0, 0] : k % 3 ? ['props', 2, 0] : ['things', 1, 0]), X, Y, 46);
  return o;
}
