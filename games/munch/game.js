// Gummy Munch: slide every gummy to the monster of its colour. Rules in rules.js, looks in draw.js.
import {play, now, tone, buzz, calm, say} from './kit.js';
import {COUNT, OUT, SHAPES, size, parse, grid, fits, eater, reach, eat, solve, solved} from './rules.js';
import {COLORS, gummy, monster, wall} from './draw.js';

let lines = null;
const load = () => lines ||= fetch('levels.txt').then(r => { if (!r.ok) throw Error(r.status); return r.text() }).then(t => t.trim().split('\n')).catch(e => { lines = null; throw e });
const HINTS = { // the level where something is new
  0: {en: 'Slide the gummy to the monster of the same colour.', de: 'Schieb das Gummi zum Monster mit der gleichen Farbe.'}, 1: {en: 'Feed them all before the time is up.', de: 'Füttere alle, bevor die Zeit um ist.'},
  10: {en: 'Arrows: this gummy slides only along them.', de: 'Pfeile: Dieses Gummi gleitet nur in diese Richtungen.'}, 22: {en: 'Frozen: it thaws after that many bites.', de: 'Gefroren: Es taut nach so vielen Bissen auf.'},
  46: {en: 'Two layers: the outer one is eaten first.', de: 'Zwei Schichten: Die äussere wird zuerst gegessen.'}, 64: {en: 'Asleep: it wakes up after that many bites.', de: 'Es schläft: Nach so vielen Bissen wacht es auf.'},
  84: {en: 'Nobody eats cookies. Push them out of the way.', de: 'Kekse mag niemand. Schieb sie aus dem Weg.'}, 109: {en: 'Every monster likes rainbow gummies.', de: 'Regenbogengummis schmecken jedem Monster.'}, 139: {en: 'This wall crumbles after that many bites.', de: 'Diese Mauer zerfällt nach so vielen Bissen.'}};
// new colours every 50 levels: background, panel, button, line, quiet text; rim of the tray, tray, cell; walls
const LOOKS = [['#14284f', '#1f3a6e', '#2d5194', '#456cb3', '#b3c6ea', '#5b86d1', '#0d1b38', '#182c56', ['#6c95dd', '#3a5c9c', '#4c74bb']], ['#0d3f47', '#155863', '#1f7480', '#3892a0', '#a9d8dd', '#3fa9b5', '#082b31', '#114048', ['#5dbcc6', '#26747e', '#3c97a2']],
  ['#4a1a3a', '#662850', '#86396b', '#a8568b', '#e6bcd6', '#c765a0', '#300f26', '#481c39', ['#d885b6', '#85386a', '#b25f91']], ['#1d4029', '#2b5739', '#3b734c', '#58946a', '#bcdcc4', '#66ab7a', '#112a1a', '#1e3f2a', ['#86c497', '#3f7751', '#61a073']],
  ['#4b2a1c', '#653c2a', '#83513a', '#a97055', '#e6cbbc', '#c98b67', '#301a11', '#472b1f', ['#d9a584', '#895639', '#b57d5b']], ['#33246b', '#45338a', '#5a46ac', '#7a66cb', '#cfc6f2', '#8d78e3', '#211648', '#322465', ['#a898ee', '#5947a5', '#7f6cc9']]];
let look = LOOKS[0];
const kit = play({
  id: 'munch', name: {en: 'Gummy Munch', de: 'Gummi Mampf'}, levels: COUNT, start, resize, cancel, pause(on) { paused = on; last = now(); if (on) drop() },
  powers: [
    {id: 'hint', name: {en: 'Show the next move', de: 'Nächsten Zug zeigen'}, price: 20, icon: '<svg viewBox="0 0 40 40"><path d="M20 3a12.500 12.500 0 0 0-7 23c1.500 1.200 2 2.500 2 4h10c0-1.500.5-2.800 2-4a12.500 12.500 0 0 0-7-23z" fill="#ffd23f"/><path d="M15.500 33.500h9M17.500 37h5" stroke="#c9d6ee" stroke-width="2.800" stroke-linecap="round"/><path d="M13 15a7.500 7.500 0 0 1 5-6" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/></svg>'},
    {id: 'ice', name: {en: 'Stop the clock for 20 seconds', de: 'Uhr 20 Sekunden anhalten'}, price: 20, icon: '<svg viewBox="0 0 40 40" fill="none" stroke="#8fdcff" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4v32M6 12l28 16M34 12L6 28M15 6l5 4 5-4M15 34l5-4 5 4M6 18l1-6-5-1M34 22l-1 6 5 1M34 18l-1-6 5-1M6 22l1 6-5 1"/></svg>'},
    {id: 'fork', name: {en: 'Eat any gummy', de: 'Ein Gummi wegessen'}, price: 50, icon: '<svg viewBox="0 0 40 40"><path d="M18 20L6 34" stroke="#c9d6ee" stroke-width="5" stroke-linecap="round"/><path d="M15 15l10 10c3 0 5-1 7-3l5-5M20 14l7-8M24 18l8-8" fill="none" stroke="#c9d6ee" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/><rect x="21" y="3" width="15" height="15" rx="5" fill="#ff4a5c"/><path d="M25 7h5" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/></svg>'},
  ],
  power(id) {
    if (!s) return false;
    if (id === 'hint') { if (tips.length) return false; drop(); tips = solve(s, 20000, true) || []; aim(); if (!tips.length) kit.hint({en: 'No hint here. Make some room first.', de: 'Hier gibt es keinen Tipp. Mach erst etwas Platz.'}, 2500); return tips.length > 0 }
    if (id === 'ice') { if (!s.secs) return false; frozen += 20; clock(); return true }
    drop(); kit.hint({en: 'Tap the gummy you want to eat.', de: 'Tippe auf das Gummi, das du essen willst.'}); return new Promise(done => fork = done);
  },
  revive: {name: {en: '30 more seconds', de: '30 Sekunden mehr'}, price: 40, go() { left = 30; clock() }},
});
kit.slot.innerHTML = '<div id="clock"><i></i><u style="left:45%"></u><u style="left:20%"></u><svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg><b></b><em hidden>' + say({en: 'Hard', de: 'Schwer'}) + '</em></div>';
const box = kit.slot.firstChild;

let c = null, s = null, lv = 0, U = 40, X = 0, Y = 0; // size of a cell and where the board starts
let tips = [], ghost = null; // the slides up to the next bite, and the way of the first of them
let tries = 0, tried = -1; // lost in a row on the same level
let left = 0, frozen = 0, running = false, paused = false, last = now(), fork = null, drag = null, asked = 0;
let view = [], faces = [], bites = [], crumbs = [], cheers = [], combo = 0, bitten = -1e9, touched = false; // what is seen: gummies on their way to their place, monsters, gummies going down

async function start(l) {
  const own = ++asked; s = null; drag = null; fork = null; draw(); const all = await load(); if (own !== asked) return;
  lv = l; s = parse(all[l]); if (tried !== l) { tried = l; tries = 0 } s.secs = Math.round(s.secs * (1 + .15 * Math.min(3, tries)) / 5) * 5; // a little more time after every lost try
  left = s.secs; tips = []; ghost = null; const hard = l > 15 && l % 10 === 9; box.lastChild.hidden = !hard; frozen = 0; running = touched = false; bites = []; crumbs = [];
  const t = now(); view = s.gums.map((g, i) => ({x: g.x, y: g.y, pop: 0, pic: null, born: calm ? 0 : t + (g.x + g.y) * 28})); faces = s.mons.map(() => ({open: 0, bite: -1e9, blink: -1e9, party: 0}));
  look = LOOKS[(l / 50 | 0) % LOOKS.length]; ['bg', 'panel', 'btn', 'line', 'muted'].forEach((k, i) => document.documentElement.style.setProperty('--' + k, look[i])); combo = 0; cheers = [];
  box.style.visibility = s.secs ? '' : 'hidden'; clock(); tip(); resize(); return {hard};
}
const tip = () => kit.hint(HINTS[lv] || '');
function cancel() { if (fork) { const f = fork; fork = null; tip(); f(false) } }
function resize() {
  c = kit.fit2d(); if (!s) return; const a = kit.area();
  U = Math.min(a.w / (s.c + 1.64), a.h / (s.r + 1.7), 74); X = a.x + (a.w - U * s.c) / 2; Y = a.y + (a.h - U * s.r) / 2; for (const v of view) v.pic = null; wake();
}

/* ---------- the clock: runs from the first touch ---------- */
function clock() {
  if (!s) return; const n = Math.ceil(left); box.querySelector('b').textContent = (n / 60 | 0) + ':' + String(n % 60).padStart(2, '0');
  box.firstChild.style.transform = `scaleX(${s.secs ? Math.min(1, left / s.secs) : 1})`; box.className = frozen > 0 ? 'ice' : left <= 10 ? 'low' : '';
}
setInterval(() => {
  const t = now(), dt = Math.min(1, (t - last) / 1000); last = t; if (!s || !s.secs || !running || paused || fork || !kit.playing) return;
  if (frozen > 0) { frozen -= dt; return clock() }
  const was = Math.ceil(left); left = Math.max(0, left - dt); clock(); if (left <= 10 && Math.ceil(left) < was) tone(900, 880, 0, .05, .06, 'square');
  if (!left) { drop(); tries++; kit.lose({en: 'Time is up!', de: 'Die Zeit ist um!'}, {en: 'Some monsters are still hungry.', de: 'Einige Monster haben noch Hunger.'}) }
}, 100);

/* ---------- sliding ---------- */
const cell = e => [(e.clientX - X) / U, (e.clientY - Y) / U];
function at(px, py) { // the gummy under the finger, or the nearest one within reach
  let best = -1, far = .45; s.gums.forEach((g, i) => { if (!g.gone) for (const [x, y] of SHAPES[g.shape]) { const d = Math.hypot(Math.max(0, Math.abs(px - g.x - x - .5) - .5), Math.max(0, Math.abs(py - g.y - y - .5) - .5)); if (d < far) { far = d; best = i } } }); return best;
}
const E = 1e-6, lo = v => Math.floor(v + E), hi = v => Math.ceil(v - E);
const free = (x, y) => fits(s, drag.grid, drag.i, lo(x), lo(y)) && fits(s, drag.grid, drag.i, hi(x), lo(y)) && fits(s, drag.grid, drag.i, lo(x), hi(y)) && fits(s, drag.grid, drag.i, hi(x), hi(y));
kit.canvas.addEventListener('pointerdown', e => {
  if (!s || !kit.playing || drag) return; const [px, py] = cell(e), i = at(px, py); if (i < 0) return; const g = s.gums[i];
  if (fork) { const f = fork; fork = null; tip(); running = true; const inner = g.inner; g.inner = ''; if (inner) s.eaten++; swallow(i, null); f(true); return }
  running = touched = true;
  if (g.ice > s.eaten) { view[i].pop = now(); tone(1500, 1300, 0, .06, .07); buzz(8); return wake() }
  ghost = null; drag = {i, id: e.pointerId, dx: px - g.x, dy: py - g.y, x: g.x, y: g.y, tx: g.x, ty: g.y, grid: grid(s), bump: false}; try { kit.canvas.setPointerCapture(e.pointerId) } catch (e) {} tone(300, 380, 0, .06, .08); buzz(6); wake();
});
kit.canvas.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const [px, py] = cell(e); drag.tx = px - drag.dx; drag.ty = py - drag.dy; slide() });
for (const n of ['pointerup', 'pointercancel']) kit.canvas.addEventListener(n, e => { if (drag && e.pointerId === drag.id) drop(true) });

// follow the finger as far as the others let it, slipping round corners
function slide() {
  const d = drag, g = s.gums[d.i], tx = g.way === '|' ? d.x : d.tx, ty = g.way === '-' ? d.y : d.ty;
  const step = (ax, to) => { // one small step on one axis, up to the next cell if there is no more room
    const v = d[ax], n = Math.abs(to - v) < .2 ? to : v + Math.sign(to - v) * .2, ok = n => ax === 'x' ? free(n, d.y) : free(d.x, n); if (Math.abs(n - v) < E) return false;
    if (ok(n)) { d[ax] = n; return true } const m = to > v ? hi(v) : lo(v); if (Math.abs(m - v) > E && ok(m)) { d[ax] = m; return true } return false;
  };
  const slip = (ax, to) => { // blocked, but it would fit if it lay straight
    if (g.way || Math.abs(to - d[ax]) < .05) return false; const o = ax === 'x' ? 'y' : 'x', r = Math.round(d[o]), n = d[ax] + Math.sign(to - d[ax]) * .2; if (Math.abs(r - d[o]) < E || !(ax === 'x' ? free(n, r) : free(r, n))) return false;
    d[o] = Math.abs(r - d[o]) < .15 ? r : d[o] + Math.sign(r - d[o]) * .15; return true;
  };
  for (let k = 0; k < 160; k++) { const x = Math.abs(tx - d.x) > Math.abs(ty - d.y), p = x ? ['x', tx] : ['y', ty], q = x ? ['y', ty] : ['x', tx]; if (!step(...p) && !slip(...p) && !step(...q)) break }
  const x = Math.round(d.x), y = Math.round(d.y), px = d.tx - d.x, py = d.ty - d.y; // pushed against a monster?
  for (const side of [px > .2 && 'r', px < -.2 && 'l', py > .2 && 'b', py < -.2 && 't']) if (side) { const m = eater(s, d.grid, d.i, x, y, side); if (m) return meal(m, x, y) }
  const bump = Math.hypot(px, py) > .5; if (bump && !d.bump) tone(170, 130, 0, .05, .07, 'triangle'); d.bump = bump; wake();
}
function drop(eats) {
  if (!drag) return; const d = drag, x = Math.round(d.x), y = Math.round(d.y), m = eats && eater(s, d.grid, d.i, x, y); if (m) return meal(m, x, y);
  drag = null; s.gums[d.i].x = x; s.gums[d.i].y = y; aim(); wake();
}
// the way of the ghost that shows the next slide; a slide that is done makes room for the next one
function aim() {
  ghost = null; while (tips.length && !tips[0][3] && s.gums[tips[0][0]].x === tips[0][1] && s.gums[tips[0][0]].y === tips[0][2]) tips.shift();
  if (!tips.length) return; const [i, x, y, bite] = tips[0], a = grid(s), all = reach(s, a, i), way = []; let k = all.findIndex(p => p[0] === x && p[1] === y);
  if (k < 0) { tips = []; return } for (; k >= 0; k = all[k][2]) way.unshift(all[k]);
  const m = bite && eater(s, a, i, x, y); if (bite && !m) { tips = []; return } if (m) way.push([x + OUT[m.side][0] * .8, y + OUT[m.side][1] * .8]); ghost = {i, way, t: now()}; wake();
}
function meal(m, x, y) { const i = drag.i; view[i].x = drag.x; view[i].y = drag.y; drag = null; s.gums[i].x = x; s.gums[i].y = y; swallow(i, m) }
// gummy i goes to monster m, or to the fork
function swallow(i, m) {
  const g = s.gums[i], v = view[i], t = now(), color = g.color, [w, h] = size(g.shape); if (!v.pic) picture(i);
  if (g.inner) v.pop = t; else bites.push({pic: v.pic, x: v.x, y: v.y, w, h, out: m ? OUT[m.side] : null, t});
  if (m) { faces[s.mons.indexOf(m)].bite = t; const flat = m.side === 't' || m.side === 'b'; crumble(color, flat ? g.x + w / 2 : m.side === 'l' ? 0 : s.c, flat ? m.side === 't' ? 0 : s.r : g.y + h / 2, OUT[m.side]) } else crumble(color, g.x + w / 2, g.y + h / 2, [0, 0]);
  tips = []; ghost = null; eat(s, i); v.pic = null;
  // quick bites in a row give a little time back
  if (m) { combo = t - bitten < 3000 ? combo + 1 : 1; bitten = t; if (combo > 1 && s.secs && !solved(s)) { left = Math.min(s.secs, left + 2); clock(); const flat = m.side === 't' || m.side === 'b', mid = m.at + m.len / 2; cheers.push({text: '+2 s', t, x: flat ? mid : m.side === 'l' ? .8 : s.c - .8, y: flat ? m.side === 't' ? .7 : s.r - .5 : mid}) } }
  const up = 1 + Math.min(6, m ? combo - 1 : 0) * .12; for (let k = 0; k < 3; k++) tone((330 - k * 50) * up, 150 * up, .05 + k * .1, .07, .16, 'triangle'); tone(520 * up, 780 * up, .34, .1, .08);
  for (const [x, y, n] of s.walls) if (n && n === s.eaten) { crumble('x', x + .5, y + .5, [0, 0]); crumble('h', x + .5, y + .5, [0, 0]); tone(140, 70, .12, .25, .2, 'triangle') } buzz([12, 40, 12]);
  s.gums.forEach((q, k) => { if (q.ice && !q.gone && q.ice >= s.eaten) { view[k].pic = null; if (q.ice === s.eaten) { view[k].pop = t; crumble('e', q.x + .5, q.y + .5, [0, 0]); tone(1400, 2100, .1, .12, .08) } } });
  if (s.mons.some(q => q.sleep && q.sleep === s.eaten)) tone(440, 880, .15, .18, .1);
  wake(); if (solved(s)) { const p = s.secs ? left / s.secs : 1; running = false; faces.forEach((f, k) => f.party = t + 350 + k * 70); kit.win(p >= .45 ? 3 : p >= .2 ? 2 : 1) }
}

/* ---------- drawing ---------- */
function crumble(color, x, y, [ox, oy]) { if (!calm) for (let k = 0; k < 12; k++) { const a = Math.random() * 7, v = 1 + Math.random() * 3; crumbs.push({x, y, vx: Math.cos(a) * v - ox * 2, vy: Math.sin(a) * v - oy * 2 - 1, r: .05 + Math.random() * .07, t: now() + 100, c: COLORS[color][k % 3]}) } }
const PAD = .15;
function picture(i) {
  const g = s.gums[i], [w, h] = size(g.shape), k = U * Math.min(3, devicePixelRatio || 1), p = document.createElement('canvas'); p.width = Math.ceil((w + 2 * PAD) * k); p.height = Math.ceil((h + 2 * PAD) * k);
  const q = p.getContext('2d'); q.scale(k, k); q.translate(PAD, PAD); gummy(q, g, g.ice - s.eaten); view[i].pic = p;
}
let asleep = true, frame = now();
function wake() { if (asleep) { asleep = false; frame = now(); requestAnimationFrame(draw) } }
document.fonts?.load('700 20px Fredoka').then(() => { for (const v of view) v.pic = null; wake() }).catch(() => {});
const TURN = {t: 0, r: Math.PI / 2, b: Math.PI, l: -Math.PI / 2};
function draw() {
  asleep = true; if (!c) return; const t = now(), dt = Math.min(.05, (t - frame) / 1000); frame = t; let live = false; c.clearRect(0, 0, innerWidth, innerHeight); if (!s) return;
  c.save(); c.translate(X, Y); c.scale(U, U);
  // the tray
  c.fillStyle = look[5]; c.beginPath(); c.roundRect(-.16, -.16, s.c + .32, s.r + .32, .28); c.fill(); c.fillStyle = look[6]; c.beginPath(); c.roundRect(-.03, -.03, s.c + .06, s.r + .06, .15); c.fill();
  c.fillStyle = look[7]; for (let y = 0; y < s.r; y++) for (let x = 0; x < s.c; x++) { c.beginPath(); c.roundRect(x + .035, y + .035, .93, .93, .14); c.fill() }
  for (const [x, y, n] of s.walls) if (!n || n > s.eaten) wall(c, x, y, n ? n - s.eaten : 0, look[8]);
  const put = (pic, x, y, w, h, k = 1) => { const W = (w + 2 * PAD) * k, H = (h + 2 * PAD) * k; c.drawImage(pic, x + w / 2 - W / 2, y + h / 2 - H / 2, W, H) };
  c.save(); c.beginPath(); c.rect(-.03, -.03, s.c + .06, s.r + .06); c.clip();
  bites = bites.filter(b => t - b.t < 280); for (const b of bites) { live = true; const p = (t - b.t) / 280, q = p * p; if (b.out) put(b.pic, b.x + b.out[0] * q * (b.w + .3), b.y + b.out[1] * q * (b.h + .3), b.w, b.h); else { c.globalAlpha = 1 - q; put(b.pic, b.x, b.y, b.w, b.h, 1 + p * .3); c.globalAlpha = 1 } }
  c.restore();
  const order = s.gums.map((g, i) => i); if (drag) order.push(order.splice(drag.i, 1)[0]);
  for (const i of order) {
    const g = s.gums[i], v = view[i]; if (g.gone) continue; const on = drag?.i === i, x = on ? drag.x : g.x, y = on ? drag.y : g.y, f = 1 - Math.exp(-dt * (on ? 60 : 28)), [w, h] = size(g.shape);
    v.x += (x - v.x) * f; v.y += (y - v.y) * f; if (Math.hypot(x - v.x, y - v.y) > .004) live = true; else { v.x = x; v.y = y }
    if (!v.pic) picture(i); const p = (t - v.pop) / 300; let k = 1; if (p < 1) { live = true; k += Math.sin(p * Math.PI * 3) * .06 * (1 - p) }
    const b = (t - v.born) / 260; if (b < 1) { live = true; if (b <= 0) continue; const q = b - 1; k *= 1 + 2.4 * q * q * q + 1.4 * q * q }
    if (on) { c.save(); c.shadowColor = '#000a'; c.shadowBlur = U * .3; c.shadowOffsetY = U * .1; put(v.pic, v.x, v.y, w, h, 1.03); c.restore() } else put(v.pic, v.x, v.y, w, h, k);
  }
  if (ghost && !drag) { // the next move, shown again and again
    live = true; const {i, way} = ghost, g = s.gums[i], v = view[i], [w, h] = size(g.shape), n = way.length - 1, len = 500 + n * 130, p = (t - ghost.t) % (len + 700), q = calm ? n : Math.min(1, Math.max(0, (p - 250) / len)) * n, k = Math.min(n - 1, q | 0), f = q - k, a = way[k], b = way[k + 1];
    if (n > 0 && v.pic) { c.globalAlpha = .65 * Math.min(1, p / 150, (len + 700 - p) / 250); put(v.pic, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, w, h, 1.04); c.globalAlpha = 1 }
    c.strokeStyle = '#fff'; c.lineWidth = .07; c.globalAlpha = .5 + .5 * Math.sin(t / 160); for (const [x, y] of SHAPES[g.shape]) { c.beginPath(); c.arc(v.x + x + .5, v.y + y + .5, .3, 0, 7); c.stroke() } c.globalAlpha = 1;
  }
  s.mons.forEach((m, k) => {
    const f = faces[k], [w, h] = drag ? size(s.gums[drag.i].shape) : [0, 0], mine = drag && (s.gums[drag.i].color === m.color || s.gums[drag.i].color === 'w'), flat = m.side === 't' || m.side === 'b', cx = flat ? m.at + m.len / 2 : m.side === 'l' ? 0 : s.c, cy = flat ? m.side === 't' ? 0 : s.r : m.at + m.len / 2;
    const p = (t - f.bite) / 420, goal = mine ? 1 : 0; let open = f.open += (goal - f.open) * Math.min(1, dt * 14), z = 1; if (Math.abs(goal - f.open) > .01) live = true;
    if (p < 1) { live = true; open = Math.abs(Math.cos(p * Math.PI * 3)); z = 1 + Math.sin(p * Math.PI * 3) * .07 * (1 - p) }
    const a = TURN[m.side]; let look = [0, .8]; if (drag) { const x = drag.x + w / 2 - cx, y = drag.y + h / 2 - cy, n = Math.hypot(x, y) || 1; look = [(x * Math.cos(a) + y * Math.sin(a)) / n, (y * Math.cos(a) - x * Math.sin(a)) / n] }
    let hop = 0; if (f.party) { const q = (t - f.party) / 900; if (q < 1) { live = true; if (q > 0) hop = Math.abs(Math.sin(q * Math.PI * 3)) * .16 * (1 - q) } } const blink = t - f.blink < 130; if (blink) live = true;
    c.save(); c.translate(cx, cy); c.rotate(a); c.translate(0, -hop); c.scale(z, 2 - z); monster(c, m, {open, look, sleep: Math.max(0, m.sleep - s.eaten), full: p >= 1 && !s.gums.some(g => !g.gone && (g.color === m.color || g.inner === m.color || g.color === 'w')), up: -a, blink}); c.restore();
  });
  crumbs = crumbs.filter(b => t - b.t < 600); for (const b of crumbs) { live = true; if (t < b.t) continue; b.vy += 9 * dt; b.x += b.vx * dt; b.y += b.vy * dt; c.globalAlpha = 1 - Math.max(0, (t - b.t) / 600); c.fillStyle = b.c; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill() } c.globalAlpha = 1;
  cheers = cheers.filter(b => t - b.t < 1000); for (const b of cheers) { live = true; const p = (t - b.t) / 1000; c.globalAlpha = Math.min(1, (1 - p) * 3); c.font = '700 .55px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = .16; c.strokeStyle = '#1d1433'; c.fillStyle = '#ffd23f'; c.strokeText(b.text, b.x, b.y - p * .6); c.fillText(b.text, b.x, b.y - p * .6) } c.globalAlpha = 1;
  // the first level shows how it goes
  if (!lv && !touched) { live = true; const g = s.gums[0], m = s.mons[0], [w, h] = size(g.shape), p = t % 2200 / 2200, q = calm ? .5 : Math.min(1, Math.max(0, (p - .2) / .55)), e = q * q * (3 - 2 * q), x = g.x + w / 2, y = g.y + h / 2; c.globalAlpha = p > .85 ? (1 - p) / .15 : Math.min(1, p / .1); c.fillStyle = '#ffffffe0'; c.strokeStyle = '#14284f'; c.lineWidth = .05; c.beginPath(); c.arc(x + (m.at + m.len / 2 - x) * e, y - y * e, .3, 0, 7); c.fill(); c.stroke(); c.globalAlpha = 1 }
  c.restore(); if (live) wake();
}
if (!calm) setInterval(() => { if (s && !paused && faces.length) { faces[Math.random() * faces.length | 0].blink = now(); wake() } }, 1700);
// for the tests: the level, and where on the screen the first cell of gummy i is when it lies at x, y
self.test = {grip(i, x, y) { const q = SHAPES[s.gums[i].shape][0]; return [X + (x + q[0] + .5) * U, Y + (y + q[1] + .5) * U] }, tip: () => tips[0], ready: l => !!s && lv === l, state: () => s.gums.map(g => g.gone ? null : [g.x, g.y, g.color])};
