// The pictures. Everything is drawn around 0, 0 in a cell of size 1.
export const COLORS = [ // body, dark, light
  ['#ee3b46', '#a81a2b', '#ff7d7d'], ['#ffcb1f', '#c48300', '#ffe983'], ['#2f7bf0', '#1748a8', '#7db4ff'], ['#4fc23a', '#25801f', '#9bea7c'], ['#9350ea', '#5a27a6', '#c69bff'],
  ['#ff8424', '#b94c00', '#ffb776'], ['#ff74bd', '#c03482', '#ffb5dd'], ['#22c9cf', '#0b7f8c', '#8df3f1'], ['#f3f5fa', '#98a2b8', '#ffffff'],
];
const INK = '#26304a';
const box = (c, x, y, w, h, r, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill() };
const dot = (c, x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill() };
const poly = (c, p) => { c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill() };
// every colour also has its own sign on the roof, so that nobody has to tell colours apart
const SIGN = [
  c => { const p = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? .065 : .145; p.push([Math.cos(a) * r, Math.sin(a) * r]) } poly(c, p) },
  c => { for (const y of [-.1, .035]) c.fillRect(-.13, y, .26, .07) },
  c => { c.beginPath(); c.arc(0, 0, .12, 0, 7); c.fill() },
  c => poly(c, [[0, -.14], [.14, .1], [-.14, .1]]),
  c => poly(c, [[0, -.15], [.13, 0], [0, .15], [-.13, 0]]),
  c => { c.fillRect(-.045, -.14, .09, .28); c.fillRect(-.14, -.045, .28, .09) },
  c => { c.beginPath(); c.moveTo(0, .13); c.bezierCurveTo(-.24, -.04, -.1, -.2, 0, -.07); c.bezierCurveTo(.1, -.2, .24, -.04, 0, .13); c.fill() },
  c => { c.beginPath(); c.arc(0, 0, .135, 0, 7); c.arc(0, 0, .07, 0, 7, true); c.fill() },
  c => c.fillRect(-.11, -.11, .22, .22),
];
export function car(c, k) { // seen from above, the front is at the bottom
  const [body, dark, light] = COLORS[k], wide = k % 3 === 1 ? .035 : 0;
  for (const x of [-1, 1]) for (const y of [-.25, .24]) box(c, x * (.33 + wide) - .06, y - .1, .12, .2, .04, '#171c2b');
  box(c, -.34 - wide, -.44, .68 + 2 * wide, .9, k % 3 === 2 ? .27 : .19, dark);
  box(c, -.34 - wide, -.46, .68 + 2 * wide, .87, k % 3 === 2 ? .27 : .19, body);
  box(c, -.25, .2, .5, .15, .07, light + '66'); // bonnet
  for (const x of [-1, 1]) { box(c, x * .22 - .075, .335, .15, .085, .04, '#fff6c9'); box(c, x * .22 - .07, -.455, .14, .05, .02, '#c91f2f'); box(c, x * (.38 + wide) - .045, .06, .09, .07, .03, dark) }
  c.fillStyle = INK; poly(c, [[-.25, .06], [.25, .06], [.28, .22], [-.28, .22]]); // windscreen
  c.fillStyle = '#ffffff40'; poly(c, [[-.18, .07], [-.06, .07], [-.12, .21], [-.23, .21]]);
  box(c, -.22, -.38, .44, .1, .04, INK);
  box(c, -.26, -.29, .52, .37, .1, light); box(c, -.26, -.27, .52, .35, .1, body);
  if (k % 3 === 0) box(c, -.36, -.5, .72, .08, .035, dark); // spoiler
  c.save(); c.translate(0, -.1); c.fillStyle = k === 1 || k === 8 ? INK : '#fff'; SIGN[k](c); c.restore();
}
export const blocked = c => { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(38,46,72,.38)'; c.fillRect(-1, -1, 2, 2); c.globalCompositeOperation = 'source-over' };
export function parcel(c) {
  box(c, -.44, -.42, .88, .88, .1, '#8a5528'); box(c, -.44, -.46, .88, .86, .1, '#dda15e'); box(c, -.39, -.41, .78, .76, .07, '#e9b777'); box(c, -.44, -.11, .88, .16, 0, '#cf8d49');
  dot(c, 0, -.03, .27, '#fff8e8'); c.fillStyle = '#a4561c'; c.font = '700 .46px Fredoka,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, -.01);
}
export function tree(c, seed) {
  box(c, -.45, -.43, .9, .9, .16, '#1f2638'); box(c, -.45, -.46, .9, .88, .16, '#c9b594'); box(c, -.37, -.38, .74, .72, .11, '#6b4a2f');
  const a = seed * 1.7; for (const [d, r, col] of [[.2, .23, '#1f7a3a'], [.16, .2, '#2f9b48'], [.1, .15, '#52bd5c']]) for (let i = 0; i < 6; i++) dot(c, Math.cos(a + i * 1.047) * d, Math.sin(a + i * 1.047) * d - .03 - (.23 - r) * .7, r, col);
  dot(c, -.07, -.16, .06, '#8fdc83');
}
export function tunnel(c, d) { // d: 0 up, 1 right, 2 down, 3 left
  c.save(); c.rotate((d - 2) * Math.PI / 2);
  box(c, -.47, -.47, .94, .97, .12, '#8f98ad'); box(c, -.47, -.47, .94, .9, .12, '#c3cad9');
  c.beginPath(); c.moveTo(-.35, .5); c.lineTo(-.35, -.04); c.arc(0, -.04, .35, Math.PI, 0); c.lineTo(.35, .5); c.closePath();
  const g = c.createLinearGradient(0, -.35, 0, .5); g.addColorStop(0, '#080b14'); g.addColorStop(.55, '#161c2e'); g.addColorStop(1, '#4a5168'); c.fillStyle = g; c.fill();
  c.fillStyle = '#ffd23f'; for (const y of [.12, .3]) poly(c, [[-.12, y], [0, y + .08], [.12, y], [.12, y + .06], [0, y + .14], [-.12, y + .06]]);
  c.restore();
}
export function badge(c, text, fill = '#ffd23f', ink = '#2b2200') { const w = Math.max(.44, .2 + String(text).length * .2); box(c, -w / 2, -.2, w, .44, .2, '#0005'); box(c, -w / 2, -.23, w, .44, .2, fill); c.fillStyle = ink; c.font = '700 .36px Fredoka,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, .01) }
export function gate(c) {
  for (const x of [-1, 1]) { box(c, x * .36 - .07, -.24, .14, .62, .04, '#1f2638'); box(c, x * .36 - .07, -.28, .14, .6, .04, '#7b849b') }
  for (const y of [-.2, .1]) { box(c, -.48, y + .03, .96, .2, .06, '#7d1420'); c.save(); c.beginPath(); c.roundRect(-.48, y, .96, .19, .06); c.clip(); c.fillStyle = '#fff'; c.fillRect(-.5, y, 1, .2); c.fillStyle = '#e8343f'; for (let x = -.6; x < .6; x += .3) poly(c, [[x, y + .2], [x + .15, y + .2], [x + .25, y], [x + .1, y]]); c.restore() }
}
export function wagon(c, k) { const [body, dark] = COLORS[k]; box(c, -.47, -.3, .94, .66, .1, dark); box(c, -.47, -.34, .94, .64, .1, body); box(c, -.39, -.26, .78, .48, .06, '#ffffff38'); box(c, -.56, -.05, .12, .08, .02, '#1b2133') }
export function engine(c, k) { // drives to the right
  const [body, dark, light] = COLORS[k]; box(c, -.47, -.3, 1.08, .66, .12, dark); box(c, -.47, -.34, 1.06, .64, .12, body); box(c, -.42, -.29, .36, .54, .07, '#26304a'); box(c, -.38, -.25, .28, .46, .05, light); box(c, 0, -.2, .5, .36, .16, light); dot(c, .33, -.02, .12, '#26304a'); dot(c, .33, -.04, .07, '#596483'); box(c, .55, -.27, .08, .14, .03, '#fff6c9'); box(c, .55, .09, .08, .14, .03, '#fff6c9');
}
