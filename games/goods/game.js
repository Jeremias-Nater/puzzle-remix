// Shelf Help: three alike on one shelf are sold. The rules are in rules.js; this file holds the finger, the clock and the drawing.
// The pictures come from art/ (Blender). Lengths on the board are in places: one of the goods is 1 wide.
import {play, now, tone, buzz, quiet} from './kit.js';
import {COUNT, CHALLENGE, ABC, hard, tough, parse, open, move, won, stuck, front, left as goodsLeft, canPut, canTake, fetch3, tidy, room} from './rules.js';
import {GOODS, COLORS} from './goods.js';
import {gather} from './player.js';

const PW = 3.44, PH = 1.84, BOARD = .14, GAP = 1.08, FLOOR = .117, BEHIND = .165, SPRITE = {w: 1.24, h: 1.6, lift: .13}; // from art/shop.py and art/render.py: distance of the shelves, thickness of a board, distance of the goods; where the middle of the floor and the second row are seen
// name of the furniture; page, panel, button, line, quiet text; wall above and below, stripes, floor, skirting
const LOOKS = [
  ['oak', ['#f9d59d', '#7a4326', '#a0623c', '#c08457', '#f3dcc6'], ['#ffe9bd', '#fbcf8e', '#ffffff40', '#c98a52', '#fff3dc']], ['mint', ['#c9ede2', '#1f6f64', '#2f8f82', '#55b3a5', '#c6ebe3'], ['#e2f8f0', '#b4e4d6', '#ffffff55', '#8bbfae', '#ffffff']],
  ['berry', ['#ffd6df', '#8a2f58', '#ae4676', '#d2719c', '#f7cfe0'], ['#ffe9ee', '#ffc3d2', '#ffffff55', '#d98ba5', '#fff6f8']], ['sky', ['#cfe6fb', '#24508e', '#3569b3', '#5b8ed4', '#cadffa'], ['#e6f3ff', '#b9dafa', '#ffffff55', '#86aed4', '#ffffff']],
  ['walnut', ['#f3dcae', '#5a3220', '#7b4830', '#a06a4c', '#ead2bf'], ['#fbeccb', '#edcb91', '#ffffff40', '#b98552', '#fff6e2']], ['plum', ['#e2d6fb', '#4b3390', '#664ab5', '#8c72d6', '#ddd2fa'], ['#f1eaff', '#cfbdf6', '#ffffff55', '#a48bd6', '#ffffff']],
  // from level 1,001 on
  ['cherry', ['#f8dcc4', '#6e2426', '#93363a', '#b85c58', '#f5cfc6'], ['#fff0dc', '#f6cda6', '#ffffff4d', '#b87a55', '#fff8ec']], ['snow', ['#dbe7f6', '#33507f', '#4a6ca3', '#7393c6', '#d5e2f6'], ['#f3f8ff', '#c6d8ef', '#ffffff66', '#93a9c8', '#ffffff']],
  ['lime', ['#e6f3bd', '#3f6526', '#567f36', '#7da657', '#dcecc4'], ['#f6fbd9', '#d3e79b', '#ffffff55', '#a8b96a', '#fffdf0']], ['night', ['#b9c3ee', '#262d5c', '#3d4786', '#6370b8', '#cdd4f7'], ['#dfe4ff', '#a3aee4', '#ffffff40', '#6f78b4', '#f4f5ff']]];
const lookOf = (l, ch) => LOOKS[ch ? (l / 30 | 0) % 10 : l < 1000 ? (l / 50 | 0) % 6 : (6 + (l / 50 | 0)) % 10];
const HINTS = {
  0: {en: 'Put three alike on one shelf.', de: 'Stell drei Gleiche in ein Fach.'}, 1: {en: 'You can put goods on any free place.', de: 'Du kannst die Sachen auf jeden freien Platz stellen.'}, 2: {en: 'More goods wait behind. Empty the front to get them.', de: 'Dahinter steht noch mehr. Räum vorne leer, dann rückt es nach.'},
  3: {en: 'Clear all shelves before the time is up.', de: 'Räum alle Fächer leer, bevor die Zeit um ist.'}};
const NEW = [['lock', {en: 'The shutter opens after that many sets of three.', de: 'Das Rollo geht nach so vielen Dreiern auf.'}], ['narrow', {en: 'From the narrow shelves you can only take.', de: 'Aus den schmalen Fächern kannst du nur nehmen.'}]];

/* ---------- pictures ---------- */
// Bitmaps are ready to be drawn. An <img> is only unpacked when it is drawn for the first time, and the frame waits for it
const files = {}, unpack = b => self.createImageBitmap ? createImageBitmap(b) : new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(b) });
const picture = n => files[n] ||= fetch(`pictures/${n}.webp`).then(r => { if (!r.ok) throw Error(n); return r.blob() }).then(unpack).catch(e => { delete files[n]; throw e });
const lines = {}, load = f => lines[f] ||= fetch(f).then(r => { if (!r.ok) throw Error(r.status); return r.text() }).then(t => t.trim().split('\n')).catch(e => { delete lines[f]; throw e });
let pics = {}; // the pictures of this level by name
const later = ms => new Promise(ok => setTimeout(ok, ms));
async function fetchAll(l, ch) { // on a bad connection it keeps trying
  for (let wait = 500; ; wait = Math.min(8000, wait * 2)) try {
    const all = await load(ch ? 'challenge.txt' : 'levels.txt'), s = parse(all[l]), look = lookOf(l, ch), cols = Math.round((Math.max(...s.shelves.map(q => q.x)) + 1.5) / 3), n = look[0], need = {lamp: 'lamp', plant: 'plant', crate: 'crate', shelf: 'shelf-' + n, awning: `awning${cols}-${cols === 1 ? 'oak' : n}`};
    if (s.shelves.some(q => q.kind === 'n')) need.narrow = 'narrow-' + n; if (s.shelves.some(q => q.kind === 'x')) need.door = 'door-' + n; if (s.shelves.some(q => q.lock)) { need.shutter = 'shutter'; need.padlock = 'padlock' }
    for (const k of new Set(s.shelves.flatMap(q => q.layers.flat()))) if (k) need[k] = 'goods/' + GOODS[ABC.indexOf(k)]; // by its letter
    const list = await Promise.all(Object.values(need).map(picture)); return {s, look, cols, pics: Object.fromEntries(Object.keys(need).map((k, i) => [k, list[i]]))};
  } catch (e) { await later(wait) }
}

const img = n => `<img src="pictures/${n}.webp" alt="" draggable="false">`;
const kit = play({
  id: 'goods', name: {en: 'Shelf Help', de: 'Regal Genial'}, levels: COUNT, challenge: CHALLENGE, hard, start, resize: layout, pause(on) { paused = on; last = now(); if (on) letGo(); else wake() },
  powers: [
    {id: 'ice', name: {en: 'Stop the clock for 20 seconds', de: 'Uhr 20 Sekunden anhalten'}, price: 25, icon: img('ice')},
    {id: 'three', name: {en: 'Take away five sets of three', de: 'Fünf Dreier wegnehmen'}, price: 50, icon: img('basket')},
  ],
  power(id) {
    if (!s || over) return false; touched = now(); if (id !== 'ice') letGo();
    if (id === 'ice') { if (!s.secs) { kit.hint({en: 'This level has no clock.', de: 'Dieses Level hat keine Uhr.'}, 2000); return false } frozen += 20; running = true; clock(); wake(); return true }
    if (!take3(0, 0)) return false; for (let k = 1; k < 5 && !won(s); k++) take3(k * .2, k); running = true; ending(); return true;
  },
  revive: {get name() { return lostBy === 'time' ? {en: '45 more seconds', de: '45 Sekunden mehr'} : {en: 'Make room', de: 'Platz schaffen'} }, price: 40, go: revive},
});
kit.slot.innerHTML = '<div id="clock"><i></i><u></u><u></u><svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg><b></b></div>';
const box = kit.slot.firstChild;

let c = null, s = null, lv = 0, ch = false, rank = 0, cols = 2, rows = 1, look = LOOKS[0], U = 40, X = 0, Y = 0, K = 1; // lv, ch: number of the level, and whether it is one of the challenge levels; rank: 0 to 2, how hard; U: pixels per place, X and Y: the upper left corner of the cabinet
let todo = [], things = [], gone = [], sparks = [], shut = {}, still = null; // things[shelf][layer][place], like the shelves in s: what is seen of the goods
let drag = null, chosen = null, over = false, lostBy = 'time', revived = false, tries = 0, tried = -1, asked = 0, combo = 0, lastSet = -1e9, touched = 0, hand = null;
let left = 0, frozen = 0, running = false, paused = false, last = now();
const STARS = [[.36, .15], [.2, .07], [.12, .04]]; // the share of the clock that has to be left for three and for two stars: normal, hard, super hard

async function start(l, challenge = false) {
  const own = ++asked; s = null; todo = []; drag = chosen = hand = null; draw(); const got = await fetchAll(l, challenge); if (own !== asked) return;
  s = got.s; look = got.look; pics = got.pics; cols = got.cols; rows = Math.max(...s.shelves.map(q => q.y)) + 1; lv = l; ch = challenge; rank = (ch ? tough : hard)(l); if (tried !== name()) { tried = name(); tries = 0 }
  s.secs = Math.round(s.secs * (1 + .15 * Math.min(3, tries)) / 5) * 5; // a little more time after every lost try
  left = s.secs; frozen = combo = 0; lastSet = -1e9; running = over = revived = false; gone = []; sparks = []; shut = {}; touched = now();
  things = s.shelves.map((q, a) => q.layers.map((g, d) => g.map((k, i) => k && {k, ...spot(a, i, d), dim: d ? 1 : 0, born: Infinity, turn: (q.x / 3 + q.y) * 45 + i * 25, land: 0, hold: 0})));
  ['bg', 'panel', 'btn', 'line', 'muted'].forEach((k, i) => document.documentElement.style.setProperty('--' + k, look[1][i])); const st = STARS[rank]; box.querySelectorAll('u').forEach((u, i) => u.style.left = st[i] * 100 + '%');
  box.style.visibility = s.secs ? '' : 'hidden'; clock(); tip(); layout();
  // The first frames draw wall and cabinet, the next ones do one of these each. Goods appear in turn, as soon as their picture is ready
  const kinds = {}; for (const g of things.flat(2)) if (g) (kinds[g.k] ||= []).push(g); const first = k => Math.min(...kinds[k].map(g => g.turn)); let t0 = 0;
  todo = [t => { t0 = t; lid ||= canopy() }, ...Object.keys(kinds).sort((a, b) => first(a) - first(b)).map(k => t => { good(k); good(k, true); for (const g of kinds[k]) g.born = Math.max(t, t0 + g.turn) })];
}
function tip() {
  let text = !ch && HINTS[lv]; if (!text) for (const [k, x] of NEW) if (pics[k === 'lock' ? 'shutter' : 'narrow'] && !seen(k)) { text = x; break }
  kit.hint(text || '');
}
// new things are explained on the first level that has them
const name = () => (ch ? 'c' : '') + lv, seen = k => { try { const at = localStorage.getItem('game-goods-new-' + k); if (at === null) localStorage.setItem('game-goods-new-' + k, name()); return at !== null && at !== name() } catch (e) { return true } };

/* ---------- the clock: runs from the first touch ---------- */
function clock() {
  if (!s) return; const n = Math.ceil(left); box.querySelector('b').textContent = (n / 60 | 0) + ':' + String(n % 60).padStart(2, '0');
  box.firstChild.style.transform = `scaleX(${s.secs ? Math.min(1, left / s.secs) : 1})`; box.className = frozen > 0 ? 'ice' : left <= 10 ? 'low' : '';
}
setInterval(() => {
  const t = now(), dt = Math.min(1, (t - last) / 1000); last = t; if (!s || paused || over || !kit.playing) return;
  if (t - touched > (rank ? 14000 : 9000) && !drag) { touched = t; nudge() }
  if (!s.secs || !running) return; if (frozen > 0) { frozen -= dt; if (frozen <= 0) wake(); return clock() }
  const was = Math.ceil(left); left = Math.max(0, left - dt); clock(); if (left <= 10 && Math.ceil(left) < was) tone(900, 880, 0, .05, .06, 'square');
  if (!left) lose('time');
}, 100);
function lose(by) {
  if (over) return; letGo(); over = true; lostBy = by; tries++; running = false;
  setTimeout(own => { if (own !== asked) return; by === 'time' ? kit.lose({en: 'Time is up!', de: 'Die Zeit ist um!'}, {en: 'There are still goods on the shelves.', de: 'Es steht noch etwas in den Fächern.'}) : kit.lose({en: 'No room left!', de: 'Kein Platz mehr!'}, {en: 'Nothing can move forward any more.', de: 'So geht es nicht mehr weiter.'}) }, by === 'time' ? 0 : 500, asked);
}
function revive() {
  over = false; revived = running = true; if (lostBy === 'time') left += 45; else { for (let k = 0; k < 8 && !won(s) && (k < 2 || stuck(s)); k++) take3(k * .25); left = Math.max(left, Math.min(30, s.secs)) }
  touched = now(); clock(); wake(); ending();
}
// three alike in front wiggle when nobody has touched the board for a while
function nudge() {
  const by = {}; for (const [a, i, k] of front(s)) (by[k] ||= []).push(things[a][0][i]); const three = Object.values(by).find(l => l.length >= 3); if (three) { for (const g of three.slice(0, 3)) g.wave = now(); wake() }
}

/* ---------- moving goods ---------- */
const spot = (a, i, d) => { const q = s.shelves[a]; return {x: q.x * PW / 3 + BOARD / 2 + (q.kind === 'n' ? PW / 6 : PW / 2 + (i - 1) * GAP), y: (q.y + 1) * PH - FLOOR - (d ? BEHIND : 0)} }; // where one of the goods stands; layers further back hide behind the second
function shift(a, i, b, j) {
  const g = things[a][0][i], log = move(s, a, i, b, j); if (!log) return false; const t = now(); things[a][0][i] = null; things[b][0][j] = g; g.land = t; g.wave = 0;
  running = true; touched = t; hand = null; tone(260, 190, 0, .08, .13, 'triangle'); buzz(8); follow(log, .1); ending(); wake(); return true;
}
// shows what the rules report; after: seconds until it begins
function follow(log, after = 0) {
  const t = now(); let at = t + after * 1000;
  for (const e of log) {
    if (e.set !== undefined) {
      const l = things[e.set][0], x = spot(e.set, 1, 0).x; l.forEach((g, i) => gone.push({...g, t: at, x0: g.x, y0: g.y, x1: x + (i - 1) * .62, y1: spot(e.set, 1, 0).y, i})); things[e.set][0] = [null, null, null];
      combo = t - lastSet < 7000 ? Math.min(7, combo + 1) : 0; lastSet = t; const p = 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][combo] / 12), w = (at - t) / 1000; for (const [i, f] of [523, 659, 784].entries()) tone(f * p, f * p, w + .22 + i * .06, .22, .11, 'triangle'); tone(1568 * p, 2093 * p, w + .4, .16, .05); setTimeout(() => buzz([10, 30, 16]), w * 1000 + 250);
      at += 330; if (!ch && lv < 2) kit.hint('');
    } else if (e.next !== undefined) { things[e.next].shift(); (things[e.next][0] || []).forEach(g => { if (g) g.hold = at }); tone(180, 260, (at - t) / 1000 + .05, .1, .06) }
    else if (e.open !== undefined) { shut[e.open] = at + 250; tone(120, 300, (at - t) / 1000 + .25, .35, .07, 'sawtooth') }
  }
}
function ending() {
  if (over) return;
  if (won(s)) { over = true; running = false; const p = s.secs ? left / s.secs : 1, [three, two] = STARS[rank], own = asked; setTimeout(() => { if (own === asked) kit.win(revived ? 1 : p >= three ? 3 : p >= two ? 2 : 1) }, 750) }
  else if (stuck(s)) lose('room');
}
function take3(after = 0, row = 2) { // row: 0 to 4, where the three meet, from above
  const at = fetch3(s); if (!at) return false; const t = now() + after * 1000, x = cols * PW / 2, y = rows * PH / 2 + .5 + (row - 2) * Math.min(1.5, rows * PH / 6);
  at.forEach(([a, d, i], k) => { const g = things[a][d][i]; things[a][d][i] = null; gone.push({...g, dim: 0, t, x0: g.x, y0: g.y, x1: x + (k - 1) * 1.05, y1: y, i: k, far: true}) });
  things.forEach(l => { for (let d = l.length - 1; d > 0; d--) if (l[d].every(g => !g)) l.splice(d, 1) }); const was = s.shelves.map(q => q.lock > s.sets - 1 && q.lock <= s.sets); was.forEach((o, a) => { if (o && s.shelves[a].kind !== 'x') shut[a] = t + 600 });
  for (const n of [523, 659, 784]) { const f = n * 2 ** (after * 10 / 12); tone(f, f, after + .5 + n / 4000, .25, .1, 'triangle') } follow(tidy(s), after + .3); wake(); return true;
}

/* ---------- the finger: drag, or tap one of the goods and then a place ---------- */
const at = e => [(e.clientX - X) / U, (e.clientY - Y) / U];
const shelfAt = (x, y, reach = 0) => { let best = -1, far = reach + 1e-6; s.shelves.forEach((q, a) => { if (q.kind === 'x' || !open(s, q)) return; const w = q.kind === 'n' ? PW / 3 : PW, x0 = q.x * PW / 3 + BOARD / 2, y0 = q.y * PH + BOARD / 2, f = Math.hypot(Math.max(0, x0 - x, x - x0 - w), Math.max(0, y0 - y, y - y0 - PH)); if (f < far) { far = f; best = a } }); return best };
function under(x, y) { // the one of the goods in front that the finger means
  const a = shelfAt(x, y, .3); if (a < 0) return null; let best = null, far = .85; things[a][0].forEach((g, i) => { if (!g) return; const f = Math.abs(spot(a, i, 0).x - x); if (f < far) { far = f; best = {a, i, g} } }); return best;
}
function aim(x, y, from) { // the free place that is meant: the nearest one on the shelf
  const a = shelfAt(x, y, .5); if (a < 0) return null; let best = null, far = 1e9; for (let j = 0; j < 3; j++) if (canPut(s, a, j)) { const f = Math.abs(spot(a, j, 0).x - x); if (f < far) { far = f; best = {b: a, j} } } if (best && from && best.b === from.a && Math.abs(spot(from.a, from.i, 0).x - x) < far) return null; return best;
}
kit.canvas.addEventListener('pointerdown', e => {
  if (!s || over || !kit.playing || drag || todo.length) return; const [x, y] = at(e), p = under(x, y); touched = now();
  if (chosen) {
    const q = chosen, to = aim(x, y); chosen = null; if (!things[q.a][0][q.i]) return wake();
    if (p && p.g === q.g) return wake(); if (to && (!p || p.g.k === q.g.k)) { q.g.fly = now(); q.g.fx = q.g.x; q.g.fy = q.g.y - .15; shift(q.a, q.i, to.b, to.j); return } wake(); if (!p) return;
  }
  if (!p || !canTake(s, p.a, p.i)) return; running = true;
  drag = {...p, id: e.pointerId, t: now(), px: e.clientX, py: e.clientY, x: p.g.x, y: p.g.y, tx: x, ty: y, moved: false, tilt: 0, to: null}; try { kit.canvas.setPointerCapture(e.pointerId) } catch (e) {} tone(420, 520, 0, .06, .08); buzz(6); wake();
});
kit.canvas.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return; [drag.tx, drag.ty] = at(e); if (Math.hypot(e.clientX - drag.px, e.clientY - drag.py) > 8) drag.moved = true;
  if (drag.moved) { const to = aim(drag.tx, drag.ty - .1, drag); if (to && (to.b !== drag.to?.b || to.j !== drag.to?.j)) buzz(4); drag.to = to } wake();
});
kit.canvas.addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; touched = now(); d.g.x = d.x; d.g.y = d.y;
  if (!d.moved) { chosen = {a: d.a, i: d.i, g: d.g}; return wake() } if (d.to && shift(d.a, d.i, d.to.b, d.to.j)) return;
  if (shelfAt(d.tx, d.ty) !== d.a) { tone(210, 160, 0, .1, .1, 'triangle'); buzz([8, 30, 8]) } wake();
});
kit.canvas.addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) letGo() });
function letGo() { if (drag) { drag.g.x = drag.x; drag.g.y = drag.y; drag = null } chosen = null; wake() }

/* ---------- drawing ---------- */
function layout() {
  c = kit.fit2d(); K = Math.min(3, devicePixelRatio || 1); still = lid = null; cut = {}; if (!s) return; const a = kit.area(), side = innerHeight <= 520 && innerWidth >= 600;
  if (side) { const l = document.getElementById('k-home').getBoundingClientRect().right + 8; Object.assign(a, {x: l, y: 4, w: document.getElementById('powers').getBoundingClientRect().left - 8 - l, h: innerHeight - 10}) }
  const W = cols * PW + BOARD, H = rows * PH + BOARD, over = 1, foot = .12; U = Math.min((a.w + 8) / (W + .3), a.h / (H + over + foot), 62); X = a.x + (a.w - U * W) / 2; const spare = a.h - U * (H + over + foot); Y = a.y + U * over + spare * .56; wake();
}
// the goods in the size they have here; soft edges need the high quality
let cut = {}, lid = null;
function shade(k) { // a soft shadow in the shape of one of the goods, half as large as the picture it belongs to
  const n = k + '_'; if (cut[n]) return cut[n]; const g = good(k), p = document.createElement('canvas'), w = p.width = Math.ceil(g.width * .75), h = p.height = Math.ceil(g.height * .75), q = p.getContext('2d'); q.shadowColor = '#1a080090'; q.shadowBlur = .12 * U * K; q.shadowOffsetX = w * 2; q.drawImage(g, w / 6 - w * 2, h / 6, g.width / 2, g.height / 2); return cut[n] = p;
}
function good(k, dim) {
  const n = k + (dim ? '-' : ''); if (cut[n]) return cut[n]; const p = document.createElement('canvas'), z = 1.12, w = p.width = Math.max(1, Math.round(SPRITE.w * U * K * z)), h = p.height = Math.max(1, Math.round(SPRITE.h * U * K * z)), q = p.getContext('2d'); q.imageSmoothingQuality = 'high';
  q.drawImage(pics[k], 0, 0, w, h); if (dim) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = '#1d0d08'; q.globalAlpha = .52; q.fillRect(0, 0, w, h) } return cut[n] = p;
}
// wall, floor, cabinet: only drawn again when something about it changes. At the start of a level in three steps, one per frame
function room_() { const steps = paintRoom(); still = steps.next().value; if (todo.length) todo.unshift(() => steps.next(), () => steps.next()); else for (const _ of steps); }
function* paintRoom() {
  const p = document.createElement('canvas'); p.width = Math.round(innerWidth * K); p.height = Math.round(innerHeight * K); const q = p.getContext('2d'), W = cols * PW + BOARD, H = rows * PH + BOARD, [top, low, stripe, floor, skirt] = look[2]; q.imageSmoothingQuality = 'high'; q.scale(K, K);
  const g = q.createLinearGradient(0, 0, 0, innerHeight); g.addColorStop(0, top); g.addColorStop(1, low); q.fillStyle = g; q.fillRect(0, 0, innerWidth, innerHeight); q.fillStyle = stripe; const step = Math.max(26, innerWidth / 13); for (let x = innerWidth / 2 - step * 40.25; x < innerWidth; x += step) q.fillRect(x, 0, step / 2, innerHeight);
  const l = q.createRadialGradient(innerWidth / 2, Y, 0, innerWidth / 2, Y, Math.max(innerWidth, innerHeight) * .7); l.addColorStop(0, '#ffffff66'); l.addColorStop(1, '#ffffff00'); q.fillStyle = l; q.fillRect(0, 0, innerWidth, innerHeight);
  const fy = Y + U * (H - .35), f = q.createLinearGradient(0, fy, 0, innerHeight); f.addColorStop(0, floor); f.addColorStop(1, look[1][1]); q.fillStyle = f; q.fillRect(0, fy, innerWidth, innerHeight); q.fillStyle = skirt; q.fillRect(0, fy - U * .26, innerWidth, U * .26); q.fillStyle = '#00000022'; q.fillRect(0, fy - 1.5, innerWidth, 3);
  yield p;
  // what stands around, where there is room for it: lamps above, a plant and a crate below
  const a = kit.area(), over = Y - U - 6, under = a.y + a.h - Y - U * H, thing = (n, x, y, w, h, u) => { const i = pics[n]; q.drawImage(i, x - w * u / 2, y - h * u, w * u, h * u) }, wide = Math.min(innerWidth / 2 - 24, 230);
  if (over - a.y > 34) for (const d of [-1, 1]) { const x = innerWidth / 2 + d * wide * .62, u = Math.min(46, U); q.strokeStyle = '#5a4636'; q.lineWidth = 2; q.beginPath(); q.moveTo(x, 0); q.lineTo(x, over - 2 * u); q.stroke(); const g = q.createRadialGradient(x, over, 0, x, over, u * 2.6); g.addColorStop(0, '#fffbe0cc'); g.addColorStop(1, '#fffbe000'); q.fillStyle = g; q.fillRect(x - u * 3, over - u * 3, u * 6, u * 6); thing('lamp', x, over, 1, 3, u) }
  if (under > 44) { const u = Math.min(52, under / 1.75), y = a.y + a.h + 4; q.fillStyle = '#00000026'; for (const [d, r] of [[-1, .42], [1, .75]]) { q.beginPath(); q.ellipse(innerWidth / 2 + d * wide * .74, y - u * .1, r * u, r * u * .2, 0, 0, 7); q.fill() } thing('plant', innerWidth / 2 - wide * .74, y, 2.5, 1.9, u); thing('crate', innerWidth / 2 + wide * .74, y, 1.5, 1.15, u) }
  q.save(); q.translate(X, Y); q.scale(U, U); haze(q, W, H, 1.2, .5, .16, '#3a1c0a88', p => { p.fillStyle = '#3a1c0a'; p.fillRect(.03, .03, W - .06, H - .04) });
  yield p;
  for (const s_ of s.shelves) { const x = s_.x * PW / 3, y = s_.y * PH, n = s_.kind === 'n'; q.drawImage(s_.kind === 'x' ? pics.door : n ? pics.narrow : pics.shelf, x, y, (n ? PW / 3 : PW) + BOARD, PH + BOARD) }
  q.restore();
}
// The shadow of what paint() draws within 0, 0, w, h, and then the thing itself. m: how far the shadow reaches. It is soft, so a quarter of the size is enough, and a wide blur costs a sixteenth
function haze(q, w, h, m, blur, down, color, paint) {
  const k = U * K / 4, p = document.createElement('canvas'); p.width = Math.ceil((w + 2 * m) * k); p.height = Math.ceil((h + 2 * m) * k); const g = p.getContext('2d'), far = p.width + 9; g.shadowColor = color; g.shadowBlur = blur * k; g.shadowOffsetX = far; g.shadowOffsetY = down * k; g.setTransform(k, 0, 0, k, m * k - far, m * k); paint(g);
  q.drawImage(p, -m, -m, p.width / k, p.height / k); paint(q);
}
const lidW = () => cols * PW + BOARD + .34, LID = 1.36, RIM = .4;
function canopy() { // the awning is drawn over the goods in every frame, so its shadow is made only once
  const w = lidW(), p = document.createElement('canvas'); p.width = Math.ceil((w + 2 * RIM) * U * K); p.height = Math.ceil((LID + 2 * RIM) * U * K); const q = p.getContext('2d'); q.imageSmoothingQuality = 'high'; q.scale(U * K, U * K); q.translate(RIM, RIM); haze(q, w, LID, RIM, .22, .1, '#00000055', g => g.drawImage(pics.awning, 0, 0, w, LID)); return p;
}
function awning() { lid ||= canopy(); c.drawImage(lid, -.17 - RIM, -1.06 - RIM, lidW() + 2 * RIM, LID + 2 * RIM) }
let asleep = true, frame = now();
function wake() { if (asleep) { asleep = false; requestAnimationFrame(draw) } }
const ease = p => p < 0 ? 0 : p > 1 ? 1 : p * p * (3 - 2 * p), back = p => p >= 1 ? 1 : p <= 0 ? 0 : 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
function sprite(g, x, y, o = {}) { // stands with the middle of its foot on x, y
  const w = SPRITE.w * (o.sx ?? 1) * (o.k ?? 1), h = SPRITE.h * (o.sy ?? 1) * (o.k ?? 1), lift = SPRITE.lift * (o.sy ?? 1) * (o.k ?? 1); if (o.rot) { c.save(); c.translate(x, y - .6); c.rotate(o.rot); c.translate(-x, .6 - y) }
  if (o.dim < 1 || !o.dim) c.drawImage(good(g.k), x - w / 2, y + lift - h, w, h); if (o.dim > 0) { const a = c.globalAlpha; c.globalAlpha = a * o.dim; c.drawImage(good(g.k, true), x - w / 2, y + lift - h, w, h); c.globalAlpha = a } if (o.rot) c.restore();
}
let blot = null; // a soft round spot, drawn flat under everything that stands
function shadow(x, y, r, a) { if (!blot) { blot = document.createElement('canvas'); blot.width = blot.height = 64; const q = blot.getContext('2d'), g = q.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#190800'); g.addColorStop(.45, '#190800c0'); g.addColorStop(1, '#19080000'); q.fillStyle = g; q.fillRect(0, 0, 64, 64) } if (r <= 0) return; const o = c.globalAlpha; c.globalAlpha = o * a; c.drawImage(blot, x + .06 - r * 1.45, y - r * .36, r * 2.9, r * .8); c.globalAlpha = o }
function star(x, y, r, a) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .5 : r, b = a + i * Math.PI / 5; c.lineTo(x + Math.sin(b) * q, y - Math.cos(b) * q) } c.closePath(); c.fill() }
function burst(x, y, k, n) { if (quiet) n = n / 3 | 0; const col = COLORS[ABC.indexOf(k)]; for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 1.5 + Math.random() * 4; sparks.push({x: x + Math.cos(a) * .3, y: y + Math.sin(a) * .3, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.6, r: .07 + Math.random() * .11, a, w: (Math.random() - .5) * 9, t: now(), life: 450 + Math.random() * 350, c: ['#ffffff', '#ffe066', col, col][i % 4], star: i % 3 > 0}) } }

function draw() {
  asleep = true; if (!c) return; const t = now(), dt = Math.min(.05, (t - frame) / 1000); frame = t; let live = false; if (!s) { c.clearRect(0, 0, innerWidth, innerHeight); return }
  if (!still) room_(); else if (todo.length) todo.shift()(t);
  if (todo.length) live = true; c.drawImage(still, 0, 0, innerWidth, innerHeight); c.save(); c.translate(X, Y); c.scale(U, U);
  const f = 1 - Math.exp(-dt * 17);
  s.shelves.forEach((q, a) => {
    if (q.kind === 'x') return; const n = q.kind === 'n', x0 = q.x * PW / 3 + BOARD, y0 = q.y * PH + BOARD, w = (n ? PW / 3 : PW) - BOARD, h = PH - BOARD, closed = !open(s, q), rise = shut[a] ? (t - shut[a]) / 420 : closed ? 0 : 1, small = n ? .9 : 1;
    if (rise < 1) live = live || !closed;
    c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
    if (drag?.to?.b === a) { c.fillStyle = '#fff2b84d'; c.fillRect(x0, y0, w, h) }
    if (rise > 0) for (let d = Math.min(1, things[a].length - 1); d >= 0; d--) things[a][d].forEach((g, i) => {
      if (!g || drag?.g === g) return; const p = spot(a, i, d); if (t < g.hold) live = true; else if (!g.fly) { if (Math.hypot(p.x - g.x, p.y - g.y) > .004) { g.x += (p.x - g.x) * f; g.y += (p.y - g.y) * f; live = true } else Object.assign(g, p); const m = d ? 1 : 0; if (Math.abs(m - g.dim) > .02) { g.dim += (m - g.dim) * f; live = true } else g.dim = m }
      if (g.fly || Math.hypot(p.x - g.x, p.y - g.y) > .35) return; // still on its way: drawn above everything
      const b = (t - g.born) / 280; if (b < 1) live = true; if (b <= 0) return; let sx = 1, sy = 1, rot = 0, y = g.y; const l = (t - g.land) / 260; if (l < 1) { live = true; const z = Math.sin(l * Math.PI) * .13 * (1 - l * .4); sy = 1 - z; sx = 1 + z * .7 }
      if (g.wave) { const v = (t - g.wave) / 1100; if (v < 1) { live = true; rot = Math.sin(v * Math.PI * 6) * .13 * (1 - v); y -= Math.abs(Math.sin(v * Math.PI * 3)) * .1 * (1 - v) } else g.wave = 0 }
      const lift = chosen?.g === g ? .13 : 0; shadow(g.x, g.y, .4 * small * back(b), d ? .35 : lift ? .3 : .62); if (lift) { live = true; y -= lift + Math.sin(t / 170) * .025; rot = Math.sin(t / 240) * .03; c.fillStyle = '#fff2b866'; c.beginPath(); c.ellipse(g.x, g.y, .5, .14, 0, 0, 7); c.fill() }
      sprite(g, g.x, y, {k: back(b) * small, sx, sy, rot, dim: g.dim});
    });
    if (drag?.to?.b === a) { const p = spot(a, drag.to.j, 0); c.globalAlpha = .38; sprite(drag.g, p.x, p.y); c.globalAlpha = 1 }
    if (rise < 1) { const e = ease(rise), y = y0 - e * h; c.drawImage(pics.shutter, x0 - BOARD, y - BOARD, PW + BOARD, PH + BOARD);
      const cx = x0 + w / 2, cy = y0 + h * .5; if (closed) { c.drawImage(pics.padlock, cx - .62, cy - .85, 1.24, 1.49); c.save(); c.translate(cx, cy + .25); c.scale(.01, .01); c.font = '700 50px Fredoka,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#6b3a00'; c.fillText(q.lock - s.sets, 0, 0); c.restore() } }
    c.restore();
    if (rise >= 1 && things[a].length > 2) { const m = things[a].length - 2, y = (q.y + 1) * PH + BOARD / 2; for (let i = 0; i < m; i++) { c.fillStyle = '#00000040'; c.beginPath(); c.arc(x0 + w / 2 + (i - (m - 1) / 2) * .17, y + .012, .05, 0, 7); c.fill(); c.fillStyle = '#ffffffd9'; c.beginPath(); c.arc(x0 + w / 2 + (i - (m - 1) / 2) * .17, y, .042, 0, 7); c.fill() } } // so many more layers than one can see
  });
  if (lid || !todo.length) awning();
  // on their way to a place
  s.shelves.forEach((q, a) => things[a].forEach((l, d) => l.forEach((g, i) => {
    if (!g || drag?.g === g || !open(s, q)) return; const p = spot(a, i, d); if (g.fly) { const v = (t - g.fly) / 330; live = true; if (v >= 1) { Object.assign(g, p, {fly: 0, land: t, dim: d ? 1 : 0}); return } const e = ease(v); g.x = g.fx + (p.x - g.fx) * e; g.y = g.fy + (p.y - g.fy) * e - Math.sin(e * Math.PI) * .05 } else if (d > 1 || Math.hypot(p.x - g.x, p.y - g.y) <= .35) return;
    if (d < 2) sprite(g, g.x, g.y, {k: 1.05, dim: d ? .6 : 0, rot: g.fly ? Math.sin((t - g.fly) / 330 * Math.PI) * .12 : 0}); live = true;
  })));
  // sets that were sold: they jump together and are gone
  gone = gone.filter(g => {
    const v = (t - g.t) / 1000, far = g.far ? .35 : .16; live = true; if (v < 0) { sprite(g, g.x0, g.y0); return true } const m = ease(v / far), x = g.x0 + (g.x1 - g.x0) * m, y0 = g.y0 + (g.y1 - g.y0) * m, u = (v - far) / .26; if (u >= 1) { burst(x, y0 - .65, g.k, 15); return false }
    const j = u > 0 ? Math.sin(Math.min(1, u * 1.25) * Math.PI * .62) : 0; sprite(g, x, y0 - j * .34, {k: (g.far ? 1 + m * .15 : 1) * (u > .72 ? 1.12 + (u - .72) * 1.4 : 1 + Math.max(0, u) * .16), rot: (g.i - 1) * j * .1}); if (u > .72 && !quiet) { c.globalAlpha = (u - .72) * 2.2; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y0 - .9, .62, 0, 7); c.fill(); c.globalAlpha = 1 } return true;
  });
  sparks = sparks.filter(b => { const p = (t - b.t) / b.life; if (p >= 1) return false; live = true; b.vy += 9 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; c.globalAlpha = Math.min(1, (1 - p) * 2); c.fillStyle = b.c; if (b.star) star(b.x, b.y, b.r * (1 - p * .4), b.a); else { c.beginPath(); c.arc(b.x, b.y, b.r * .5, 0, 7); c.fill() } return true }); c.globalAlpha = 1;
  if (drag) { // hangs a little above the finger and swings
    live = true; const d = drag, up = d.moved ? .28 : .1, k = 1 - Math.exp(-dt * 32), x = d.moved ? d.tx : d.x, y = (d.moved ? d.ty + .55 : spot(d.a, d.i, 0).y) - up, vx = x - d.x; d.x += vx * k; d.y += (y - d.y) * k; d.tilt += (Math.max(-.3, Math.min(.3, vx * .9)) - d.tilt) * Math.min(1, dt * 12);
    const w = SPRITE.w * 1.14 * 1.5, h = SPRITE.h * 1.14 * 1.5; c.drawImage(shade(d.g.k), d.x - w / 2 + .06, d.y + .15 - h * .83 + .2, w, h); sprite(d.g, d.x, d.y, {k: 1.14, rot: d.tilt});
  }
  // the first levels show how it goes
  if (lv < 1 && !ch && !over && !drag && !running && t - touched > 700) { live = true; hand ||= guide(); if (hand) { const v = (t % 2100) / 2100, e = ease((v - .18) / .5), [p, q] = hand, x = p.x + (q.x - p.x) * e, y = p.y - .6 + (q.y - p.y) * e; c.globalAlpha = v > .85 ? (1 - v) / .15 : Math.min(1, v / .1); if (v > .12) sprite({k: hand[2]}, x, y + .5, {k: 1.05}); c.fillStyle = '#ffffffe8'; c.strokeStyle = '#7a4326'; c.lineWidth = .05; c.beginPath(); c.arc(x + .1, y + .15, .24, 0, 7); c.fill(); c.stroke(); c.globalAlpha = 1 } }
  c.restore(); if (frozen > 0) { const g = c.createRadialGradient(innerWidth / 2, innerHeight / 2, Math.min(innerWidth, innerHeight) * .45, innerWidth / 2, innerHeight / 2, Math.max(innerWidth, innerHeight) * .62); g.addColorStop(0, '#bfeaff00'); g.addColorStop(1, '#bfeaff90'); c.fillStyle = g; c.fillRect(0, 0, innerWidth, innerHeight) }
  if (live) wake();
}
function guide() { let best = null; for (const k of new Set(front(s).map(p => p[2]))) s.shelves.forEach((q, b) => { if (q.kind !== 'w') return; const g = gather(s, k, b); if (g && (!best || g.way.length < best.length)) best = g.way }); if (!best) return null; const [a, i, b, j] = best[0]; return [spot(a, i, 0), spot(b, j, 0), s.shelves[a].layers[0][i]] }
document.fonts?.load('700 20px Fredoka').then(wake).catch(() => {});
// for the tests: the level, and where on the screen a place is
self.test = {mirror: () => s.shelves.every((q, a) => q.layers.length === things[a].length && q.layers.every((l, d) => l.every((k, i) => (k || null) === (things[a][d][i]?.k || null)))), ready: (l, challenge = false) => !!s && lv === l && ch === challenge && kit.playing && !todo.length, spot: (a, i) => { const p = spot(a, i, 0); return [X + p.x * U, Y + (p.y - .5) * U] }, state: () => s.shelves.map(q => q.layers.map(l => l.map(k => k || '.').join('')).join('/')), left: () => goodsLeft(s), room: () => room(s), clock: n => { left = n; clock() }, info: () => ({U, X, Y, over, frozen, left, stuck: stuck(s)})};
