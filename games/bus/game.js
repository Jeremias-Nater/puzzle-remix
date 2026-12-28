// All Aboard: send the crowd to the buses of their colours. The rules are in rules.js, this file draws them.
// A tap counts at once; what is seen follows by a timetable: every passenger and bus has a list of trips with a start and an end.
import {play, tone, buzz, el, now, calm} from './kit.js';
import LEVELS from './levels.js';
import {SLOTS, DIRS, parse, clone, go, path, free, frozen, waiting, won, lost} from './rules.js';

const MORE = 2, STEP = .055, RIDE = .42; // places the second time; seconds per cell; seconds for the buses to move up
const COLOR = {a: '#f03e4d', b: '#2f86f0', c: '#ffc61a', d: '#35b24a', e: '#8f4fe8', f: '#ff8420', g: '#ff7ac6', h: '#84523a'};
const INK = '#173943', PAVE = ['#efe6d3', '#e7dcc5'];
const TIPS = {
  0: {en: 'Tap the passengers who match the bus.', de: 'Tippe auf die Passagiere, die zum Bus passen.'},
  1: {en: 'Everyone else waits below the bus. Don’t let all places fill up.', de: 'Alle anderen warten unter dem Bus. Es dürfen nicht alle Plätze voll werden.'},
  2: {en: 'You can see which buses come next.', de: 'Du siehst, welche Busse als Nächstes kommen.'},
  14: {en: 'Buses now have different numbers of seats.', de: 'Die Busse haben jetzt verschieden viele Sitze.'},
  24: {en: 'The colour under a grey coat shows once the way out is free.', de: 'Die Farbe unter dem grauen Mantel zeigt sich, sobald der Weg frei ist.'},
  36: {en: 'More passengers come out of the subway when there is room.', de: 'Aus der Unterführung kommen weitere Passagiere, sobald Platz ist.'},
  54: {en: 'Frozen: thaws after that many passengers have left.', de: 'Eingefroren: taut auf, wenn so viele Passagiere gegangen sind.'},
  74: {en: 'Two buses can be boarded at once.', de: 'Es kann in zwei Busse gleichzeitig eingestiegen werden.'},
};
const svg = p => `<svg viewBox="0 0 38 38" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const POWERS = [
  {id: 'undo', name: {en: 'Take back', de: 'Zurücknehmen'}, price: 5, icon: svg('<path d="M12 8l-6 6 6 6M7 14h15a8 8 0 0 1 0 16h-8"/>')},
  {id: 'lift', name: {en: 'Pick anyone', de: 'Beliebige Person holen'}, price: 25, icon: svg('<path d="M4 16a15 13 0 0 1 30 0z" fill="#ff7ac6" stroke="#fff"/><path d="M19 16v14M5 17l14 13 14-13"/>')},
  {id: 'place', name: {en: 'One more place', de: 'Ein Platz mehr'}, price: 40, icon: svg('<rect x="5" y="5" width="28" height="28" rx="8" stroke-dasharray="7 5"/><path d="M19 13v12M13 19h12"/>')},
];

let c = null, s = null, L = null, own = 0, level = 0, history = [], used = false, placed = false, picking = null, ending = false;
let men = [], buses = [], freeAt = [], shiftEnd = 0, until = 0, frame = 0, shake = {}, marks = [], open = new Set(), art = {};
const sec = () => now() / 1000;

const left = el('div', {id: 'left'}, '<svg viewBox="0 0 24 24" fill="#fff"><circle cx="12" cy="6" r="4.300"/><path d="M4 22v-4a8 7 0 0 1 16 0v4z"/></svg><b></b>');
const kit = play({
  id: 'bus', name: {en: 'All Aboard', de: 'Alle einsteigen'}, levels: LEVELS.length, hard: level => level < 15 || level % 10 < 9 ? 0 : level % 50 === 49 ? 2 : 1,
  start(l) { level = l; own++; s = parse(LEVELS[l]); history = []; used = placed = ending = false; settle(); if (TIPS[l]) kit.hint(TIPS[l]); layout(); draw() },
  resize() { c = kit.fit2d(); if (s) { layout(); draw() } },
  powers: POWERS, power, cancel() { if (picking) { const p = picking; picking = null; kit.hint(''); p(false); layout(); draw() } },
  revive: {name: {en: MORE + ' more places', de: MORE + ' Plätze mehr'}, price: 40, go() { ending = false; used = true; s.slots.push(...Array(MORE).fill(-1)); layout(); wake(0) }},
});
kit.slot.append(left);

function power(id) {
  if (ending) return false;
  if (id === 'undo') { if (!history.length) return false; const n = s.slots.length; s = history.pop(); while (s.slots.length < n) s.slots.push(-1); settle(); draw(); return true }
  if (id === 'place') { if (placed) { kit.hint({en: 'Only once per level.', de: 'Nur einmal pro Level.'}, 2200); return false } used = placed = true; s.slots.push(-1); layout(); draw(); return true }
  kit.hint({en: 'Tap anyone, even in the middle of the crowd.', de: 'Tippe auf eine beliebige Person, auch mitten in der Menge.'}); return new Promise(ok => { picking = ok; layout(); draw() });
}

/* ---------- where everything is ---------- */
function layout() {
  // on a wide screen the crowd stands on the left, between the menu button and the level number, and has the full height
  const rect = id => document.getElementById(id).getBoundingClientRect(), a = kit.area(), wide = a.w > a.h * 1.35, x0 = rect('k-home').right + 12, x1 = rect('k-level').left - 12;
  const w = wide ? a.x + a.w - x1 : Math.min(a.w, 620), x = wide ? x1 : a.x + (a.w - w) / 2, n = s.slots.length;
  const road = {x: wide ? x : 0, y: a.y, w: wide ? w : innerWidth, h: Math.min(wide ? a.h * .55 : a.h * .24, 128)}, bw = Math.min(road.h * 1.32, w * .4), pad = Math.min(56, (w - 8) / n - 4, wide ? a.h * .3 : a.h * .13);
  const slots = {y: road.y + road.h + 10, s: pad, x: x + (w - n * (pad + 5) + 5) / 2};
  const box = wide ? {x: x0, y: 12, w: x1 - x0 - 12, h: innerHeight - 24} : {x, y: slots.y + pad * 1.16 + 14, w, h: 0}; if (!wide) box.h = a.y + a.h - box.y;
  const k = Math.min(62, (box.w - 12) / s.c, (box.h - 8) / (s.r + .25));
  L = {wide, road, bw, slots, k, x: box.x + (box.w - s.c * k) / 2, y: box.y + k * .25 + Math.max(0, Math.min(wide ? 999 : 18, (box.h - 8 - (s.r + .25) * k) / 2))}; art = {};
}
const at = n => [L.x + (n % s.c + .5) * L.k, L.y + ((n / s.c | 0) + .5) * L.k];
const place = i => [L.slots.x + i * (L.slots.s + 5) + L.slots.s / 2, L.slots.y + L.slots.s / 2];
const stopX = rank => L.road.x + L.road.w - (L.wide ? 12 : Math.max(14, (L.road.w - 600) / 2)) - L.bw * (s.stops > 1 ? .52 : .85) - rank * (L.bw + 10);
const mix = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;

// everybody stands where the rules say, no trips
function settle() {
  men = s.color.map(() => ({home: null, trips: [], end: 0, gone: false})); s.at.forEach((n, i) => { if (n >= 0) men[i].home = {cell: n}; else if (!s.tunnels.some(t => t.who.includes(i))) men[i].gone = true }); s.slots.forEach((i, k) => { if (i >= 0) men[i] = {home: {slot: k}, trips: [], end: 0, gone: false} });
  let rank = 0; buses = s.buses.map(b => b.on === b.seats ? {gone: true, rank: -1, moves: [], ready: 0, last: 0, got: []} : {rank: rank++, moves: [], ready: 0, last: 0, got: Array(b.on).fill(0)});
  freeAt = []; shiftEnd = until = 0; shake = {}; marks = []; open = new Set(free(s)); count();
}
const count = () => { left.lastElementChild.textContent = s.color.length - s.out };
const spot = h => h.cell !== undefined ? at(h.cell) : h.slot !== undefined ? place(h.slot) : h.exit !== undefined ? [at(h.exit)[0], L.y - L.k * .45] : h.bus !== undefined ? [busX(h.bus, sec()) + L.bw * .22, L.road.y + L.road.h * .84] : h.mouth;

function busX(b, t) { const B = buses[b]; let x = stopX(B.rank); for (const m of B.moves) { if (t < m.t0) return m.from === undefined ? x : stopX(m.from); if (t < m.t1) return mix(stopX(m.from), m.to < 0 ? L.road.x + L.road.w + L.bw : stopX(m.to), m.to < 0 ? ((t - m.t0) / (m.t1 - m.t0)) ** 2 : ease((t - m.t0) / (m.t1 - m.t0))) } return B.rank < 0 ? L.road.x + L.road.w + 3 * L.bw : x }

// turns what the rules report into trips
function show(log, way, lifted) {
  const t = sec(); let end = t;
  for (const e of log) {
    if (e.leave !== undefined) {
      const B = buses[e.leave], t0 = Math.max(B.last + .12, shiftEnd, t); B.moves.push({t0, t1: t0 + .55, from: B.rank, to: -1}); const gap = B.rank; B.rank = -1; shiftEnd = t0 + .1 + RIDE; end = Math.max(end, t0 + .55); later(t0, () => { tone(170, 320, 0, .38, .1, 'sawtooth'); tone(880, 880, 0, .09, .07, 'triangle'); buzz(12) });
      for (const q of buses) if (q.rank > gap) { q.moves.push({t0: t0 + .1, t1: shiftEnd, from: q.rank, to: --q.rank}); q.ready = shiftEnd; end = Math.max(end, shiftEnd) } continue;
    }
    const m = men[e.who];
    if (e.tunnel) { const [dx, dy] = DIRS[e.tunnel.dir]; m.home = {cell: s.at[e.who]}; m.trips = [{t0: t + .12, t1: t + .4, pts: [{cell: e.tunnel.y * s.c + e.tunnel.x}, m.home]}]; m.end = t + .4; end = Math.max(end, m.end); continue }
    let start = Math.max(t, m.end); const pts = [];
    if (e.who === way.who) { if (lifted) pts.push(m.home); else pts.push(...way.path.map(cell => ({cell})), {exit: way.path[way.path.length - 1] % s.c}) } else { pts.push(m.home); freeAt[m.home.slot] = 0 }
    if (pts.length > 1) { const d = pts.length * STEP; m.trips.push({t0: start, t1: start + d, pts}); start += d }
    const from = pts[pts.length - 1], B = e.bus !== undefined ? buses[e.bus] : null, go = B ? Math.max(start, B.ready, B.last - .16) : Math.max(start, freeAt[e.slot] || 0), d = lifted && e.who === way.who ? .5 : .24, home = B ? {bus: e.bus} : {slot: e.slot};
    m.trips.push({t0: go, t1: go + d, pts: [from, home], hop: lifted && e.who === way.who ? 1.6 : B ? .5 : .15, wait: from}); if (m.home?.slot !== undefined) freeAt[m.home.slot] = go + .1;
    m.home = home; m.end = go + d; end = Math.max(end, m.end);
    if (B) { B.last = m.end; const n = B.got.push(m.end); m.gone = true; later(m.end, () => tone(460 + n * 90, 640 + n * 90, 0, .1, .12)) } else later(m.end, () => tone(300, 240, 0, .09, .1, 'triangle'));
  }
  return end;
}
function later(t, f) { const o = own, k = history.length; setTimeout(() => { if (o === own && history.length >= k) f() }, Math.max(0, (t - sec()) * 1000)) }

function tap(i) {
  if (!kit.playing || ending || !s) return; const lift = !!picking, way = {who: i, path: path(s, i)};
  if (frozen(s, i) || !lift && !way.path) return no(i);
  const before = clone(s), log = go(s, i); if (!log) return no(i);
  history.push(before); const was = open; open = new Set(free(s)); if (TIPS[level]) { if (history.length > 2) kit.hint('') } tone(620, 760, 0, .06, .08); buzz(8); count();
  const end = show(log, way, lift); for (const q of open) if (!was.has(q) && !men[q].trips.length) marks.push({q, t: sec()});
  if (lift) { const ok = picking; picking = null; kit.hint(''); layout(); ok(true) }
  if (won(s)) { ending = true; const n = used ? 1 : fullest() ? 2 : 3; later(end, () => kit.win(n)) }
  else if (lost(s)) { ending = true; later(end + .15, () => kit.lose({en: 'All places are taken', de: 'Alle Plätze sind besetzt'}, {en: 'Nobody who can get out fits the bus.', de: 'Niemand mit freiem Weg passt zum Bus.'})) }
  wake(end - sec() + .1);
}
// stars: 3 if a waiting place always stayed free, 2 if not, 1 with more places than the level gives
const fullest = () => history.some(h => !h.slots.includes(-1));
function no(i) { shake[i] = sec(); tone(210, 160, 0, .1, .12, 'triangle'); buzz([8, 30, 8]); wake(.35) }

/* ---------- drawing ---------- */
function wake(d) { until = Math.max(until, sec() + d + .3); if (!frame) frame = requestAnimationFrame(tick) }
function tick() { frame = 0; draw(); if (sec() < until) frame = requestAnimationFrame(tick) }
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16), q = v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f); return `rgb(${q(n >> 16)},${q(n >> 8 & 255)},${q(n & 255)})` };
const box = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill() };
// every colour has its sign, so that nobody has to tell the colours apart
function sign(g, k, x, y, r) {
  g.save(); g.translate(x, y); g.scale(r, r); g.beginPath(); const poly = l => { l.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath() };
  if (k === 'a') { g.moveTo(0, .9); g.bezierCurveTo(-1.6, -.2, -.8, -1.3, 0, -.45); g.bezierCurveTo(.8, -1.3, 1.6, -.2, 0, .9) } else if (k === 'b') g.arc(0, 0, .85, 0, 7);
  else if (k === 'c') poly(Array.from({length: 10}, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? .45 : 1.05; return [Math.cos(a) * q, Math.sin(a) * q] })); else if (k === 'd') poly([[0, -.95], [1, .8], [-1, .8]]);
  else if (k === 'e') poly([[0, -1.1], [.85, 0], [0, 1.1], [-.85, 0]]); else if (k === 'f') g.roundRect(-.78, -.78, 1.56, 1.56, .15);
  else if (k === 'g') for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 - Math.PI / 2; g.moveTo(Math.cos(a) * .55 + .45, Math.sin(a) * .55); g.arc(Math.cos(a) * .55, Math.sin(a) * .55, .45, 0, 7) }
  else poly([[-.35, -1], [.35, -1], [.35, -.35], [1, -.35], [1, .35], [.35, .35], [.35, 1], [-.35, 1], [-.35, .35], [-1, .35], [-1, -.35], [-.35, -.35]]);
  g.fill(); g.restore();
}
// pictures of things that are drawn often, made once per size
function picture(key, w, h, paint) { let p = art[key]; if (!p) { const d = Math.min(3, devicePixelRatio || 1); p = art[key] = document.createElement('canvas'); p.width = Math.ceil(w * d); p.height = Math.ceil(h * d); const g = p.getContext('2d'); g.scale(d, d); paint(g) } return p }

// a passenger, feet at x, y; z: height of the whole figure
function man(color, x, y, z, {dim = false, step = 0, out = false} = {}) {
  const w = z, p = picture(`m${color}${dim}${out}${z.toFixed(1)}`, w, z * 1.1, g => {
    g.scale(z, z); g.translate(.5, 0); const base = color === '?' ? '#8f9aa3' : COLOR[color], col = dim ? shade(base, -.13) : base, dark = shade(base, -.35);
    const body = () => { g.beginPath(); g.moveTo(-.3, .9); g.bezierCurveTo(-.37, .62, -.3, .5, -.2, .46); g.bezierCurveTo(-.34, .3, -.24, .07, 0, .07); g.bezierCurveTo(.24, .07, .34, .3, .2, .46); g.bezierCurveTo(.3, .5, .37, .62, .3, .9); g.quadraticCurveTo(0, .99, -.3, .9); g.closePath() };
    if (out) { body(); g.strokeStyle = '#fff'; g.lineWidth = .11; g.lineJoin = 'round'; g.stroke() } body(); g.fillStyle = col; g.fill(); g.strokeStyle = dark; g.lineWidth = .028; g.stroke();
    g.save(); body(); g.clip(); g.fillStyle = shade(base, dim ? .1 : .32); g.beginPath(); g.ellipse(-.1, .17, .1, .055, -.5, 0, 7); g.fill(); g.fillStyle = dark; g.globalAlpha = .28; g.beginPath(); g.ellipse(0, .5, .2, .045, 0, 0, 7); g.fill(); g.restore();
    for (const q of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(q * .095, .3, .062, .075, 0, 0, 7); g.fill(); g.fillStyle = '#1b1b2b'; g.beginPath(); g.arc(q * .09, .305, .036, 0, 7); g.fill() }
    g.fillStyle = dim ? '#ffffffb8' : '#fff'; if (color === '?') { g.font = '700 .36px Fredoka,sans-serif'; g.textAlign = 'center'; g.fillText('?', 0, .85) } else sign(g, color, 0, .715, .115);
  });
  c.fillStyle = 'rgba(40,30,20,.22)'; c.beginPath(); c.ellipse(x, y - z * .06, z * .33, z * .11, 0, 0, 7); c.fill();
  c.save(); c.translate(x, y); if (step) c.rotate(Math.sin(step * 6.3) * .09); c.drawImage(p, -w / 2, -z - (step ? Math.abs(Math.sin(step * 6.3)) * z * .07 : 0), w, z * 1.1); c.restore();
}

function bus(b, t) {
  const x = busX(b, t), w = L.bw, h = L.road.h * .62, y = L.road.y + L.road.h * .1, B = buses[b], q = s.buses[b]; if (x < L.road.x - w || x > L.road.x + L.road.w + w) return;
  const moving = B.moves.some(m => t > m.t0 && t < m.t1), up = moving ? Math.sin(t * 40) * .8 : 0, col = COLOR[q.color];
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x, y + h * 1.07, w * .5, h * .1, 0, 0, 7); c.fill();
  c.save(); c.translate(x - w / 2, y + up); c.drawImage(picture('b' + q.color, w, h * 1.15, g => {
    box(g, 0, h * .06, w, h * .9, h * .2, shade(col, -.3)); box(g, 0, 0, w, h * .88, h * .2, col); box(g, w * .05, h * .04, w * .8, h * .06, h * .03, shade(col, .4));
    box(g, w * .05, h * .16, w * .7, h * .36, h * .08, '#d8f2fa'); box(g, w * .8, h * .16, w * .16, h * .4, h * .08, '#d8f2fa'); // windows
    box(g, w * .62, h * .16, w * .2, h * .74, h * .06, shade(col, -.28)); box(g, w * .64, h * .19, w * .16, h * .7, h * .04, '#20404a'); // the open door
    g.fillStyle = '#fff'; g.beginPath(); g.arc(w * .3, h * .7, h * .135, 0, 7); g.fill(); g.fillStyle = col; sign(g, q.color, w * .3, h * .7, h * .085);
    box(g, w * .95, h * .66, w * .05, h * .12, 2, '#fff3b0');
  }), 0, 0, w, h * 1.15);
  const got = B.got.filter(e => e <= t).length, n = q.seats, sw = w * .7 / n; // a head at the window for everybody on board
  for (let k = 0; k < n; k++) { const u = w * .05 + sw * (k + .5), r = Math.min(sw * .4, h * .14); if (k < got) { c.fillStyle = col; c.strokeStyle = shade(col, -.35); c.lineWidth = 1; c.beginPath(); c.arc(u, h * .36, r, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#1b1b2b'; for (const e of [-1, 1]) { c.beginPath(); c.arc(u + e * r * .36, h * .35, r * .17, 0, 7); c.fill() } } else { c.strokeStyle = '#5d8f9d'; c.setLineDash([2.500, 2.500]); c.lineWidth = 1.5; c.beginPath(); c.arc(u, h * .36, r * .85, 0, 7); c.stroke(); c.setLineDash([]) } }
  for (const u of [.2, .88]) { c.fillStyle = '#1c2730'; c.beginPath(); c.arc(w * u, h * .95, h * .14, 0, 7); c.fill(); c.fillStyle = '#c9d3d8'; c.beginPath(); c.arc(w * u, h * .95, h * .06, 0, 7); c.fill() }
  c.restore();
}

// where passenger i is at time t: [x, y, height of the hop, walking]
function where(i, t) {
  const m = men[i]; let last = null; for (const p of m.trips) { if (t < p.t0) return last ? [...spot(last), 0, 0] : [...spot(p.pts[0]), 0, 0]; if (t < p.t1) { const f = (t - p.t0) / (p.t1 - p.t0) * (p.pts.length - 1), k = Math.min(p.pts.length - 2, f | 0), a = spot(p.pts[k]), b = spot(p.pts[k + 1]), u = f - k; return [mix(a[0], b[0], u), mix(a[1], b[1], u), p.hop ? Math.sin(u * Math.PI) * p.hop * L.k : 0, t * 2.4] } last = p.pts[p.pts.length - 1] }
  return m.gone || !m.home ? null : [...spot(m.home), 0, 0];
}

function draw() {
  if (!c || !s || !L) return; const t = sec(), {road, k} = L; c.clearRect(0, 0, innerWidth, innerHeight);
  // road, stop, buses
  c.save(); c.beginPath(); c.roundRect(road.x, road.y, road.w, road.h, L.wide ? 14 : 0); c.clip(); c.fillStyle = '#4a5560'; c.fillRect(road.x, road.y, road.w, road.h); c.fillStyle = '#ffffff55'; for (let x = road.x + 8; x < road.x + road.w; x += 44) c.fillRect(x, road.y + road.h * .12, 24, 3);
  c.fillStyle = '#c4ccd0'; c.fillRect(road.x, road.y + road.h * .87, road.w, road.h); c.fillStyle = '#8c979d'; c.fillRect(road.x, road.y + road.h * .85, road.w, 3);
  for (let q = 0; q < s.stops; q++) { c.fillStyle = '#ffd23f'; c.fillRect(stopX(q) - L.bw * .46, road.y + road.h * .87, L.bw * .92, road.h * .06) }
  for (let b = s.buses.length - 1; b >= 0; b--) if (!buses[b].gone) bus(b, t); c.restore();
  // waiting places
  const S = L.slots.s, full = waiting(s) >= s.slots.length - 1; s.slots.forEach((_, i) => { const [x, y] = place(i); box(c, x - S / 2, y - S / 2, S, S, S * .24, '#0d3f4c'); c.beginPath(); c.roundRect(x - S / 2 + 1.5, y - S / 2 + 1.5, S - 3, S - 3, S * .22); c.strokeStyle = full ? '#ff8d7a' : i >= SLOTS ? '#ffd23f' : '#3c98ab'; c.lineWidth = 2; c.stroke() });
  // the square, open at the top
  const X = L.x - 6, Y = L.y - k * .22, W = s.c * k + 12, H = s.r * k + k * .22 + 6; box(c, X, Y + 4, W, H, 14, '#0b3b47'); box(c, X, Y, W, H, 14, PAVE[0]);
  for (let n = 0; n < s.c * s.r; n++) { const x = L.x + n % s.c * k, y = L.y + (n / s.c | 0) * k; if ((n % s.c + (n / s.c | 0)) % 2) { c.fillStyle = PAVE[1]; c.fillRect(x, y, k, k) } }
  for (let n = 0; n < s.c * s.r; n++) if (s.cell[n] < 0) { const [x, y] = at(n), u = s.tunnels.find(q => q.x === n % s.c && q.y === (n / s.c | 0)); if (u) tunnel(u, x, y, k); else c.drawImage(picture('bed' + n % 3, k, k, g => bed(g, k, n % 3)), x - k / 2, y - k / 2, k, k) }
  // the crowd from back to front; whoever is on the way comes last
  const list = []; for (let i = 0; i < men.length; i++) { if (!men[i].home) continue; const p = where(i, t); if (p) list.push([i, p]) } list.sort((a, b) => a[1][3] - b[1][3] && (a[1][3] ? 1 : -1) || a[1][1] - b[1][1]);
  for (const [i, [x, y, up, step]] of list) {
    const inside = s.at[i] >= 0, ice = inside && frozen(s, i), can = inside && (open.has(i) || picking && !ice), z = inside ? k * .98 : S * .96, sh = t - shake[i] < .3 ? Math.sin((t - shake[i]) * 45) * k * .07 : 0;
    man(s.hidden[i] ? '?' : s.color[i], x + sh, y - up + z * .47, z, {dim: inside && !can, out: can, step: calm ? 0 : step});
    if (ice) { c.drawImage(picture('ice', k, k, g => { box(g, k * .06, k * .02, k * .88, k * .94, k * .2, '#a9e4ffb0'); g.strokeStyle = '#ffffffd0'; g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(k * .2, k * .3); g.lineTo(k * .34, k * .14); g.stroke() }), x - k / 2, y - k / 2, k, k); badge(s.ice[i] - s.out, x, y + k * .24, k * .21, '#1673b8') }
  }
  marks = marks.filter(m => t - m.t < .35); if (!calm) for (const m of marks) if (s.at[m.q] >= 0) { const [x, y] = at(s.at[m.q]), f = (t - m.t) / .35; c.strokeStyle = `rgba(255,255,255,${1 - f})`; c.lineWidth = 3; c.beginPath(); c.arc(x, y, k * (.35 + f * .3), 0, 7); c.stroke() }
}
function badge(n, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = `600 ${r * 1.35}px Fredoka,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x, y + r * .08); c.textBaseline = 'alphabetic' }
function bed(g, k, v) {
  box(g, k * .06, k * .1, k * .88, k * .86, k * .2, '#a98f6c'); box(g, k * .06, k * .05, k * .88, k * .84, k * .2, '#c9b08a'); box(g, k * .14, k * .12, k * .72, k * .68, k * .15, '#4f9a55');
  for (const [x, y, r] of [[.34, .34, .17], [.64, .32, .16], [.5, .58, .19]]) { g.fillStyle = '#66b56a'; g.beginPath(); g.arc(x * k, y * k, r * k, 0, 7); g.fill() }
  for (const [x, y] of [[.3, .3], [.66, .36], [.46, .62]]) { g.fillStyle = ['#fff', '#fff3b8', '#ffe1ec'][v]; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc((x + Math.cos(i * 1.257) * .05) * k, (y + Math.sin(i * 1.257) * .05) * k, .036 * k, 0, 7); g.fill() } g.fillStyle = '#e8a63a'; g.beginPath(); g.arc(x * k, y * k, .032 * k, 0, 7); g.fill() }
}
// stairs to the subway; at the exit the colour of the next one, in the middle how many are still inside
function tunnel(u, x, y, k) {
  const [dx, dy] = DIRS[u.dir], next = u.who[0]; box(c, x - k * .47, y - k * .47, k * .94, k * .94, k * .16, '#5c6b75'); c.save(); c.translate(x, y); c.rotate(Math.atan2(dy, dx)); for (let i = 0; i < 4; i++) { c.fillStyle = ['#1a262d', '#2e3d46', '#465862', '#647883'][i]; c.fillRect(k * (-.36 + i * .19), -k * .34, k * .2, k * .68) } c.restore();
  if (next === undefined) return; const col = COLOR[s.color[next]]; c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x + dx * k * .27, y + dy * k * .27, k * .17, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff'; sign(c, s.color[next], x + dx * k * .27, y + dy * k * .27, k * .09);
  badge(u.who.length, x - dx * k * .2, y - dy * k * .2, k * .2, INK);
}

kit.canvas.addEventListener('pointerdown', e => {
  if (!s || !kit.playing || ending) return; const x = Math.floor((e.clientX - L.x) / L.k), y = Math.floor((e.clientY - L.y) / L.k); if (x < 0 || y < 0 || x >= s.c || y >= s.r) return;
  const i = s.cell[y * s.c + x] - 1; if (i >= 0) tap(i);
});
document.fonts?.ready.then(() => { art = {}; draw() });
self.test = {ready: l => !!s && level === l && kit.playing, spot: i => at(s.at[i]), out: () => s.out, waiting: () => waiting(s)}; // for test.mjs
