// Well Seated: everybody has wishes about their seat. The rules are in rules.js; this file holds the finger, the guests and the drawing.
// The pictures come from art/ (Blender). One unit is the width of a seat; U is how many pixels that is.
import {play, now, tone, buzz, quiet, say} from './kit.js';
import {GUESTS, hard, parse, judge, mood, taken, won, nearest, givesUp} from './rules.js';
import {PICTURES} from './pictures.js';

const COUNT = 20; // as in make-levels.mjs
const COLOURS = {garden: ['#7cc45a', '#2f6b46', '#3f8759', '#64ab7c', '#d9efd6'], cabin: ['#dfe8f6', '#8f2a35', '#ad3b46', '#cf6a72', '#fbdcdc'], ship: ['#b48a63', '#1f5277', '#2d6d99', '#5a97c0', '#d3e9f8'], inn: ['#8a4f30', '#6e3524', '#8d4a33', '#b87358', '#f6dfcd']};
const NAMES = GUESTS.map(n => n[0].toUpperCase() + n.slice(1)), SAY = {
  '+tree': {en: 'Under the tree, please.', de: 'Gern unter den Baum.'}, '-tree': {en: 'Not under the tree.', de: 'Nicht unter den Baum.'}, '+flower': {en: 'By the flowers, please.', de: 'Gern zu den Blumen.'}, '-flower': {en: 'Not by the flowers.', de: 'Nicht zu den Blumen.'},
  '+window': {en: 'By the window, please.', de: 'Gern ans Fenster.'}, '-window': {en: 'Not by the window.', de: 'Nicht ans Fenster.'}, '+door': {en: 'Close to the door, please.', de: 'Gern vorne beim Ausgang.'}, '-door': {en: 'Not by the door, it\'s draughty.', de: 'Nicht zum Ausgang, da zieht es.'},
  '+shade': {en: 'Under the awning, please.', de: 'Gern unter das Sonnendach.'}, '-shade': {en: 'Not under the awning.', de: 'Nicht unter das Sonnendach.'}, '+wave': {en: 'Up front by the water, please.', de: 'Gern vorne ans Wasser.'}, '-wave': {en: 'Not by the water.', de: 'Nicht ans Wasser.'},
  '+stove': {en: 'By the warm stove, please.', de: 'Gern an den warmen Ofen.'}, '-stove': {en: 'Not by the stove, too hot.', de: 'Nicht an den Ofen, zu heiss.'},
  '+dog': {en: 'Next to the dog, please.', de: 'Gern neben den Hund.'}, '-dog': {en: 'Not next to the dog.', de: 'Nicht neben den Hund.'}, '+horn': {en: 'Next to the horn, please.', de: 'Gern neben das Horn.'}, '-horn': {en: 'Not next to the horn, too loud.', de: 'Nicht neben das Horn, zu laut.'},
  '+cheese': {en: 'Next to the cheese, please.', de: 'Gern neben den Käse.'}, '-cheese': {en: 'Not next to the smelly cheese.', de: 'Nicht neben den Stinkekäse.'}, one: {en: 'Nobody next to me, please.', de: 'Bitte niemand neben mir.'}, two: {en: 'Somebody on both sides, please.', de: 'Gern links und rechts jemand.'}};
const HINTS = {0: {en: 'The pictures show where everybody wants to sit. Drag them there.', de: 'Die Bilder zeigen, wo jeder sitzen möchte. Zieh alle dorthin.'}, 1: {en: 'A face in the bubble: sit next to that person, on the same bench.', de: 'Ein Gesicht in der Blase: neben dieser Person auf derselben Bank.'}, 2: {en: 'A red cross means: not there, or not next to them.', de: 'Ein rotes Kreuz heisst: nicht dort oder nicht daneben.'}, 3: {en: 'Some bring something along. Not everybody likes cheese.', de: 'Manche haben etwas dabei. Käse mag nicht jeder.'}};
const NEW = [['two', {en: 'Three pegs: somebody on both sides.', de: 'Drei Figuren: links und rechts soll jemand sitzen.'}], ['one', {en: 'Zzz: nobody on the seats beside them.', de: 'Zzz: Die Plätze daneben bleiben frei.'}]], TELL = {en: 'Tap somebody to read their wishes.', de: 'Tippe jemanden an, um die Wünsche zu lesen.'}, PICK = {en: 'Who gets the flowers? They give up one wish.', de: 'Wer bekommt die Blumen und verzichtet dafür auf einen Wunsch?'}, DONE = {en: 'Everybody sits well!', de: 'Alle sitzen gut!'};
const ROW = 1.448, HOP = 330, WIDE = 4.72, TALL = 5.15; // rows of benches are ROW apart; milliseconds of a jump; units across the board, and from the front row's feet up to the bubbles of the back row

/* ---------- pictures ---------- */
const files = {}, picture = n => files[n] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = () => { delete files[n]; no(Error(n)) }; i.src = `pictures/${n}.webp` });
let lines = null; const load = () => lines ||= fetch('levels.txt').then(r => { if (!r.ok) throw Error(r.status); return r.text() }).then(t => t.trimEnd().split('\n')).catch(e => { lines = null; throw e }), later = ms => new Promise(ok => setTimeout(ok, ms));
async function fetchAll(l) { for (let wait = 500; ; wait = Math.min(8000, wait * 2)) try { const s = parse((await load())[l]), [guests, icons, benches, place] = await Promise.all(['guests', 'icons', 'benches', s.place].map(picture)); return {s, pics: {guests, icons, benches, place}} } catch (e) { await later(wait) } } // on a bad connection it keeps trying
let pics = {};
// draws a part so that the middle of its feet is at x, y; k: pixels per unit
function part(g, sheet, key, x, y, k) { const [sx, sy, w, h, ox, oy, px] = PICTURES[sheet][key], q = k / px; g.drawImage(pics[sheet], sx, sy, w, h, x - ox * k, y - oy * k, w * q, h * q) }
// the picture of a wish, z wide, around x, y
function wishIcon(g, w, x, y, z) {
  const no = w[0] === '-' || /^f\d/.test(w), key = /^[nf]\d/.test(w) ? GUESTS[s.who[w.slice(1)]] : w === 'one' ? 'alone' : w === 'two' ? 'two' : w.slice(1); part(g, 'icons', key, x, y, z);
  if (no) { const r = z * .25, a = x + z * .31, b = y + z * .3, d = r * .42; g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(a, b, r * 1.22, 0, 7); g.fill(); g.fillStyle = '#e2352f'; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = r * .36; g.lineCap = 'round'; g.beginPath(); g.moveTo(a - d, b - d); g.lineTo(a + d, b + d); g.moveTo(a + d, b - d); g.lineTo(a - d, b + d); g.stroke() }
}
const small = (z, f) => { const c = document.createElement('canvas'); c.width = c.height = z * 3; const g = c.getContext('2d'); g.scale(3, 3); f(g); return c };

const kit = play({
  id: 'seats', name: {en: 'Well Seated', de: 'Gut gesetzt'}, levels: COUNT, hard, start, resize: layout, pause(on) { paused = on; touched = now(); if (!on) wake() }, cancel() { asking?.(false) },
  powers: [{id: 'tip', name: {en: 'Show somebody to a good seat', de: 'Jemanden an einen guten Platz bringen'}, price: 15, icon: '<img src="pictures/tip.webp" alt="" draggable="false">'}, {id: 'bouquet', name: {en: 'Flowers: somebody gives up a wish', de: 'Blumen: Jemand verzichtet auf einen Wunsch'}, price: 40, icon: '<img src="pictures/bouquet.webp" alt="" draggable="false">'}],
  power(id) { if (!s || over || !born) return false; touched = now(); return id === 'tip' ? tip() : flowers() },
});
const who = document.createElement('div'); who.id = 'who'; who.className = 'text'; who.setAttribute('aria-live', 'polite'); document.getElementById('powers').before(who);

let c = null, s = null, lv = 0, asked = 0, over = false, paused = false, born = false, touched = 0, at = [], g = [], picked = -1, drag = null, count = 0, helped = false, bits = [], back = null, asking = null, hintText = null;
let U = 60, QU = 50, CX = 0, Y0 = 0, YQ = 0, B = 24; // U: pixels per unit; QU: the same for those who wait; CX: the middle; Y0: feet of the front row; YQ: feet of those who wait; B: a wish in a bubble

async function start(l) {
  const own = ++asked; s = null; born = false; asking = null; draw(); const got = await fetchAll(l); if (own !== asked) return;
  s = got.s; pics = got.pics; lv = l; over = helped = false; count = 0; picked = -1; drag = null; bits = []; back = null; at = s.who.map(() => -1); touched = now();
  ['bg', 'panel', 'btn', 'line', 'muted'].forEach((k, i) => document.documentElement.style.setProperty('--' + k, COLOURS[s.place][i]));
  g = s.who.map((w, i) => ({i, w, name: GUESTS[w], has: s.has[i], x: 0, y: 0, k: 1, sit: 0, fly: null, m: 0, since: -1e9, blink: Math.random() * 4000, phase: Math.random() * 7, lean: 0, come: now() + 160 + i * 110}));
  hintText = HINTS[lv] || null; if (!hintText) for (const [k, x] of NEW) if (s.wish.flat().includes(k) && !seen(k)) { hintText = x; break } card(); layout(); born = true; g.forEach((q, i) => tone(330 + i * 45, 390 + i * 45, .3 + i * .11, .07, .05, 'triangle')); wake();
  if (l + 1 < COUNT) picture(parse((await load())[l + 1]).place).catch(() => {});
}
const seen = k => { try { const was = localStorage.getItem('game-seats-new-' + k); if (was === null) localStorage.setItem('game-seats-new-' + k, lv); return was !== null && was !== '' + lv } catch (e) { return true } };

/* ---------- where things are ---------- */
const seatAt = q => ({x: CX + s.seats[q].x * U, y: Y0 - (2 - s.seats[q].row) * ROW * U, k: U}), waitAt = i => ({x: CX + (i - (g.length - 1) / 2) * pitch, y: YQ, k: QU}), spot = i => at[i] < 0 ? waitAt(i) : seatAt(at[i]); let pitch = 50;
function layout() {
  c = kit.fit2d(); if (!s) return draw(); const side = innerHeight < 520 && innerWidth >= 600, a = kit.area(), f = side ? {x: 10, y: 10, w: innerWidth - 390, h: innerHeight - 20} : a, W = Math.min(f.w, 620);
  // as large as the benches and the queue below them allow
  U = Math.min(W / WIDE, 118); for (let k = 0; k < 9; k++) { pitch = Math.min(W / g.length, U); QU = Math.min(U * .92, pitch * .98); B = Math.max(20, Math.min(34, pitch * .44)); const need = TALL * U + 22 + .32 * U + 1.72 * QU + B + 14; if (need > f.h) U *= f.h / need }
  const rest = Math.max(0, f.h - (TALL * U + 22 + .32 * U + 1.72 * QU + B + 14)); CX = f.x + f.w / 2; Y0 = f.y + rest * .45 + TALL * U + 22; YQ = Y0 + .32 * U + B + 12 + 1.72 * QU + rest * .3;
  back = null; for (const q of g) if (!q.fly && !(drag && drag.i === q.i)) Object.assign(q, spot(q.i)); draw(); wake();
}
// place and benches stand still: one picture
function still() {
  const z = document.createElement('canvas'), W = kit.canvas.width, H = kit.canvas.height, k = W / innerWidth; z.width = W; z.height = H; const g = z.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingQuality = 'high';
  const w = 9 * U, h = 13.4 * U, x = CX - w / 2, y = Y0 - 7.75 * U, I = pics.place, e = I.width / 9; // beyond its edges the place goes on: mirrored above and below, its outermost strip at the sides
  for (let j = -1; j < 2; j++) { const py = y + j * h; if (py > innerHeight || py + h < 0) continue; g.save(); g.translate(0, py + (j & 1 ? h : 0)); g.scale(1, j & 1 ? -1 : 1); g.drawImage(I, x, 0, w, h + .5);
    for (let n = 0; x - n * U > 0 || x + w + n * U < innerWidth; n++) for (const q of [0, 1]) { g.save(); g.translate(q ? x + w + n * U : x - n * U, 0); g.scale(n & 1 ? 1 : -1, 1); g.drawImage(I, q ? I.width - e : 0, 0, e, I.height, q ? (n & 1 ? 0 : -U) : n & 1 ? -U : 0, 0, U + .6, h + .5); g.restore() } g.restore() }
  for (const b of s.benches) part(g, 'benches', s.place + b.n, CX + b.x * U, Y0 - (2 - b.row) * ROW * U, U); return z;
}

/* ---------- the finger ---------- */
function under(x, y) { let best = -1, far = 1; for (const q of g) { const dx = Math.abs(q.x - x) / (Math.max(q.k, 44) * .5), dy = Math.abs(q.y - q.k * .72 - y) / (q.k * .9); const d = Math.max(dx, dy); if (d < far) { far = d; best = q.i } } return best }
function seatUnder(x, y, reach = .85) { let best = -1, far = reach; s.seats.forEach((_, i) => { const p = seatAt(i), d = Math.hypot((p.x - x) / U, (p.y - .5 * U - y) / U * .8); if (d < far) { far = d; best = i } }); return best }
const live = () => s && born && !over && kit.playing && !paused;
kit.canvas.addEventListener('pointerdown', e => {
  if (!live() || drag) return; touched = now(); const x = e.clientX, y = e.clientY, i = under(x, y); wake();
  if (asking) { if (i >= 0) asking(i); return } if (picked >= 0 && i < 0) { const q = seatUnder(x, y); if (q >= 0) return seat(picked, q); if (y > YQ - 2 * QU && at[picked] >= 0) return seat(picked, -1); picked = -1; return card() }
  if (i < 0) return; drag = {i, id: e.pointerId, x, y, dx: g[i].x - x, dy: g[i].y - y, moved: false, over: -1, was: picked}; picked = i; card(); try { kit.canvas.setPointerCapture(e.pointerId) } catch (e) {} pop(i); buzz(6);
});
kit.canvas.addEventListener('pointermove', e => {
  if (!drag || drag.id !== e.pointerId) return; touched = now(); const q = g[drag.i], x = e.clientX, y = e.clientY; if (!drag.moved) { if (Math.hypot(x - drag.x, y - drag.y) < 8) return; drag.moved = true; q.fly = null; q.sit = 0 }
  drag.px = x; drag.py = y; const o = drag.over; drag.over = seatUnder(x, y + .1 * U, .95); if (o !== drag.over && drag.over >= 0) { tone(700, 740, 0, .03, .03); buzz(4) } wake();
});
const drop = e => {
  if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; touched = now(); if (d.moved && e.type !== 'pointercancel') { if (d.over >= 0) return seat(d.i, d.over); if (e.clientY > YQ - 1.9 * QU) return seat(d.i, -1) }
  if (d.moved) { jump(d.i, 200); picked = -1; card() } else if (d.was === d.i) { picked = -1; card() } wake();
};
kit.canvas.addEventListener('pointerup', drop); kit.canvas.addEventListener('pointercancel', drop);

/* ---------- playing ---------- */
const voice = i => 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][g[i].w % 8] / 12), pop = i => tone(420 * voice(i), 560 * voice(i), 0, .07, .07);
function jump(i, ms = HOP) { const q = g[i], p = spot(i); q.fly = {t: now(), x: q.x, y: q.y, k: q.k, ms, up: Math.min(1.1 * U, 16 + Math.hypot(q.x - p.x, q.y - p.y) * .22)}; q.sit = 0; wake() }
function seat(i, q) { // onto a seat, or back to the others (-1); whoever sits there takes the old one
  const old = at[i], other = q < 0 ? -1 : at.indexOf(q); picked = -1; if (old === q) { jump(i, 200); return card() } at[i] = q; if (other >= 0) { at[other] = old; jump(other) } jump(i, drag ? HOP : HOP * .8); count++; if (lv < 4 && hintText && count > 1 && lv) hintText = null; card(); later(HOP).then(() => { if (s) { tone(180, 110, 0, .09, .16, 'triangle'); buzz(9) } }); feel(HOP + 60);
}
let feeling = 0; function feel(wait) { // how everybody feels about it, once they sit
  const own = asked, n = ++feeling; if (won(s, at)) { over = true; card() }
  setTimeout(() => {
    if (own !== asked || n !== feeling && !over) return; const sit = taken(s, at), t = now(); let k = 0, sad = false;
    for (const q of g) { const m = mood(s, q.i, at, sit); if (m === q.m) continue; q.m = m; q.since = t + k * 70; if (m > 0) { const f = 523 * voice(q.i); tone(f, f, k * .07, .1, .09, 'triangle'); tone(f * 1.335, f * 1.335, k * .07 + .08, .16, .09, 'triangle'); hearts(q, 4); k++ } else if (m < 0) sad = true }
    if (sad) { tone(300, 230, .02, .16, .09, 'triangle'); tone(230, 180, .17, .2, .08, 'triangle'); buzz([8, 40, 8]) } card(); wake(); if (over) finish(own);
  }, wait);
}
function finish(own) { const t = now(); g.forEach(q => q.joy = t + 350 + (q.x - CX + 2.4 * U) / U * 90); [0, 1, 2, 3].forEach(i => tone(392 * 2 ** (i * 4 / 12), 392 * 2 ** (i * 4 / 12), .35 + i * .09, .16, .08, 'triangle')); setTimeout(() => { if (own === asked) for (const q of g) hearts(q, 3) }, 600); const n = g.length; setTimeout(() => { if (own === asked) kit.win(helped ? 2 - (count > 2 * n) : count <= n + 2 ? 3 : count <= 2 * n + 2 ? 2 : 1) }, 1150) }
function hearts(q, n) { if (quiet) return; const t = now(); for (let i = 0; i < n; i++) bits.push({t: t + i * 60, x: q.x + (Math.random() - .5) * q.k * .6, y: q.y - q.k * 1.45, vx: (Math.random() - .5) * .5, z: (.13 + Math.random() * .08) * q.k, c: ['#ff5d7a', '#ffc93a', '#ff8fae'][i % 3]}) }
function tip() { const way = nearest(s, at); if (!way) return false; const sit = taken(s, at), bad = g.map(q => q.i).filter(i => at[i] !== way[i]); if (!bad.length) return false; const i = bad.find(i => i === picked) ?? bad.find(i => at[i] >= 0 && mood(s, i, at, sit) < 0) ?? bad[0]; helped = true; const n = count; seat(i, way[i]); count = n; hearts(g[i], 4); return true }
function flowers() { if (!s.wish.some(w => w.length)) return false; picked = -1; return new Promise(ok => { const end = v => { asking = null; card(); wake(); ok(v) }; asking = i => { if (i === false) return end(false); if (!s.wish[i].length) return; const w = givesUp(s, i, at); s.wish[i] = s.wish[i].filter((_, k) => k !== w); helped = true; g[i].m = 0; g[i].gift = now(); hearts(g[i], 8); end(true); feel(250) }; card(); wake() }) }

/* ---------- the card with the wishes ---------- */
let shown = ''; function card() {
  if (!s) return; const q = g[picked], sit = taken(s, at), sad = at.includes(-1) || over ? 0 : g.filter(q => mood(s, q.i, at, sit) < 0).length, text = asking ? PICK : over ? DONE : sad ? {en: `${sad === 1 ? 'One is' : sad + ' are'} not happy yet. Drag somebody onto somebody else to swap.`, de: `${sad === 1 ? 'Jemand ist' : sad + ' sind'} noch unzufrieden. Zieh jemanden auf jemand anderen, dann tauschen sie.`} : hintText || TELL, key = q && !asking ? [asked, picked, ...s.wish[picked].map(w => w + judge(s, picked, w, at, sit))].join() : say(text); if (key === shown) return; shown = key; who.className = asking ? 'text ask' : q ? '' : 'text'; if (!q || asking) { who.textContent = say(text); return }
  const box = document.createElement('div'); who.replaceChildren(small(68, c => part(c, 'icons', q.name, 34, 34, 62)), box); if (!s.wish[picked].length) box.append(Object.assign(document.createElement('p'), {textContent: say({en: 'Happy with any seat.', de: 'Mit jedem Platz zufrieden.'})}));
  for (const w of s.wish[picked]) { const p = document.createElement('p'), m = judge(s, picked, w, at, sit), n = /^[nf]\d/.test(w) && NAMES[s.who[w.slice(1)]]; p.className = m > 0 ? 'y' : m < 0 ? 'n' : ''; p.append(small(30, c => wishIcon(c, w, 15, 15, 27)), say(n ? w[0] === 'n' ? {en: `Next to ${n}, please.`, de: `Gern neben ${n}.`} : {en: `Not next to ${n}.`, de: `Nicht neben ${n}.`} : SAY[w])); box.append(p) }
}

/* ---------- drawing ---------- */
let going = false, last = 0; function wake() { if (going) return; going = true; requestAnimationFrame(tick) }
function tick(t) { // every frame while something happens, 30 times a second while the guests only breathe, and not at all after a minute without a touch
  going = false; if (document.hidden || paused || !s) return; const n = now(), busy = drag || bits.length || g.some(q => q.fly || n - q.since < 900 || n < q.come + 500 || q.joy && n - q.joy < 1500 || q.gift && n - q.gift < 900); if (!busy && n - touched > 6e4) return; wake(); if (busy || t - last > 31) { last = t; draw() }
}
const ease = t => t * t * (3 - 2 * t), bounce = t => t <= 0 || t >= 1 ? 0 : Math.sin(t * Math.PI);
function draw() {
  if (!c) return; const W = innerWidth, H = innerHeight; if (!s || !pics.place) { c.clearRect(0, 0, W, H); return } back ||= still(); c.drawImage(back, 0, 0, W, H); const t = now(), sit = taken(s, at);
  // free seats when somebody is chosen
  if (picked >= 0 && !over) s.seats.forEach((_, i) => { const p = seatAt(i), hot = drag?.moved && drag.over === i; if (sit[i] >= 0 && !hot) return; const k = hot ? 1 : .5 + .18 * Math.sin(t / 260); c.globalAlpha = k; c.fillStyle = hot ? '#fff3b0' : '#fff8d8'; c.beginPath(); c.ellipse(p.x, p.y - .34 * U, U * (hot ? .42 : .33), U * (hot ? .15 : .1), 0, 0, 7); c.fill(); c.globalAlpha = 1; if (hot) { c.strokeStyle = '#ffb92e'; c.lineWidth = 3; c.stroke() } });
  for (const q of g) move(q, t); const lifted = drag?.moved ? g[drag.i] : null, list = [...g].filter(q => q !== lifted).sort((a, b) => (a.fly ? 1 : 0) - (b.fly ? 1 : 0) || a.y - b.y); for (const q of list) guest(q, t); for (const b of s.benches) if (b.tag) sign(b); for (const q of list) bubble(q, t, sit); if (lifted) { guest(lifted, t); bubble(lifted, t, sit) } sparks(t);
}
function move(q, t) {
  if (drag?.moved && drag.i === q.i) { const x = drag.px, y = drag.py + .62 * U, vx = x - q.x; q.x += vx * .55; q.y += (y - q.y) * .55; q.k += (U * 1.06 - q.k) * .3; q.lean += (Math.max(-.35, Math.min(.35, vx / U * .7)) - q.lean) * .3; q.lift = 1; return }
  q.lift = 0; q.lean *= .8; const p = spot(q.i); if (!q.fly) { Object.assign(q, p); q.sit = at[q.i] >= 0 ? 1 : 0; return } const f = q.fly, a = Math.min(1, (t - f.t) / f.ms), e = ease(a); q.x = f.x + (p.x - f.x) * e; q.y = f.y + (p.y - f.y) * e; q.k = f.k + (p.k - f.k) * e; q.air = Math.sin(a * Math.PI) * f.up; if (a >= 1) { q.fly = null; q.air = 0; q.land = t; q.sit = at[q.i] >= 0 ? 1 : 0 }
}
function guest(q, t) {
  const come = Math.min(1, (t - q.come) / 380); if (come <= 0) return; let {x, y, k} = q, sx = 1, sy = 1, turn = q.lean, up = q.air || 0, face = q.m > 0 && (q.sit || over) ? 'happy' : q.m < 0 && q.sit ? 'sad' : 'ok';
  if (come < 1) { up += (1 - ease(come)) * .5 * k; c.globalAlpha = come } const land = (t - (q.land || -1e9)) / 260; if (land < 1) { const b = Math.sin(land * Math.PI) * .13 * (1 - land * .4); sy -= b; sx += b * .7 }
  const glad = (t - q.since) / 620; if (q.m > 0 && glad > 0 && glad < 1) up += Math.abs(Math.sin(glad * Math.PI * 2)) * .13 * k * (1 - glad * .5); if (q.m < 0 && glad > 0 && glad < 1) turn += Math.sin(glad * Math.PI * 5) * .06 * (1 - glad);
  if (q.joy) { const j = (t - q.joy) / 380; if (j > 0 && j < 3) up += Math.abs(Math.sin(j * Math.PI)) * .3 * k } if (picked === q.i && !q.lift && !q.fly) up += (.05 + .03 * Math.sin(t / 170)) * k;
  if (!q.sit) { c.fillStyle = '#2a182040'; c.beginPath(); c.ellipse(x, y + (q.lift ? .1 * k : 0), k * (.36 - Math.min(.12, up / k * .15)), k * .11, 0, 0, 7); c.fill() }
  const air = q.lift || q.fly, breath = Math.sin(t / 900 + q.phase) * .011; c.save(); c.translate(x, y - up); c.rotate(turn); c.scale(sx, sy + breath * .6); if (picked === q.i) { c.shadowColor = '#ffd23f'; c.shadowBlur = 14 }
  part(c, 'guests', q.name + (q.sit ? '-sit' : '-stand'), 0, 0, k); if (q.has) { const w = q.has === 'dog' ? Math.sin(t / 420 + q.phase) * .012 : q.has === 'cheese' ? 0 : Math.sin(t / 700 + q.phase) * .01; c.save(); c.translate(0, -w * k); part(c, 'guests', q.has, 0, -.01 * k, k); c.restore() } c.shadowBlur = 0;
  // the head sits on its own: it nods, tilts and blinks. Its hinge is the neck
  const b = (t + q.blink) % 4100; if (face === 'ok' && b < 130 && !air) face = 'blink'; if (q.lift) face = 'happy'; const neck = -(q.sit ? .93 : .9) * k, tilt = Math.sin(t / 1300 + q.phase * 2) * .025 + (face === 'happy' && !air ? Math.sin(t / 330 + q.phase) * .05 : 0) - turn * .5 + (face === 'sad' ? .04 : 0); c.translate(0, neck - breath * k * 1.2 + (face === 'sad' ? .02 * k : 0)); c.rotate(tilt); part(c, 'guests', q.name + '-' + face, 0, -neck + (q.sit ? 0 : 0), k); c.restore(); c.globalAlpha = 1;
}
const pill = (x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h) };
// what is special about a bench: a round sign at its left end
function sign(b) { const x = CX + (b.x - b.n / 2) * U + .02 * U, y = Y0 - (2 - b.row) * ROW * U - .98 * U, r = Math.max(13, .2 * U); c.fillStyle = '#2a182033'; c.beginPath(); c.arc(x, y + 2, r, 0, 7); c.fill(); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = '#ffb92e'; c.lineWidth = r * .16; c.stroke(); part(c, 'icons', b.tag, x, y, r * 1.36) }
function bubble(q, t, sit) { // the wishes that are still open, over the head
  if (t < q.come + 350 || over || q.fly) return; const all = s.wish[q.i], l = at[q.i] < 0 || q.lift ? all : all.filter(w => judge(s, q.i, w, at, sit) < 1); if (!l.length) return; const bad = at[q.i] >= 0 && !q.lift && q.m < 0, a = Math.min(1, (t - q.come - 350) / 200), z = B, w = l.length * (z + 2) + 6, h = z + 6, x = q.x, y = q.y - (1.66 + (q.lift ? .1 : 0)) * q.k - h - 1, shake = bad ? Math.sin(Math.min(1, (t - q.since) / 500) * Math.PI * 6) * 3 : 0;
  c.save(); c.translate(x + shake, y + h); c.scale(a, a); c.translate(-w / 2, -h); c.fillStyle = '#2a182030'; pill(0, 2, w, h, h * .42); c.fill(); c.fillStyle = bad ? '#ffd9d3' : '#fffaf0'; pill(0, 0, w, h, h * .42); c.fill(); if (bad) { c.strokeStyle = '#e2352f'; c.lineWidth = 2; c.stroke() } c.fillStyle = bad ? '#e2352f' : '#fffaf0'; c.beginPath(); c.moveTo(w / 2 - 5, h - 1); c.lineTo(w / 2 + 5, h - 1); c.lineTo(w / 2, h + 5); c.fill(); l.forEach((v, i) => wishIcon(c, v, 4 + z / 2 + i * (z + 2), h / 2, z - 2)); c.restore();
}
function sparks(t) { bits = bits.filter(b => t - b.t < 900); for (const b of bits) { const a = (t - b.t) / 900; if (a < 0) continue; const x = b.x + b.vx * a * 60, y = b.y - a * .7 * U, r = b.z * Math.min(1, a * 6); c.globalAlpha = 1 - a * a; c.fillStyle = b.c; c.beginPath(); c.moveTo(x, y + r * .9); c.bezierCurveTo(x - r * 1.5, y - r * .1, x - r * .7, y - r * 1.1, x, y - r * .35); c.bezierCurveTo(x + r * .7, y - r * 1.1, x + r * 1.5, y - r * .1, x, y + r * .9); c.fill() } c.globalAlpha = 1 }
// when nobody touches anything for a while, somebody who waits hops
setInterval(() => { if (!live() || drag || document.hidden || now() - touched < 9000 || now() - touched > 5e4) return; const l = g.filter(q => at[q.i] < 0); if (l.length) { l[Math.random() * l.length | 0].land = now(); wake() } }, 4200);

self.test = {ready: l => !!s && born && lv === l && now() > g.at(-1).come + 400, guest: i => [g[i].x, g[i].y - g[i].k * .7], seat: i => { const p = seatAt(i); return [p.x, p.y - .5 * U] }, state: () => [...at], size: () => ({U, QU, Y0, YQ})}; // for tools/test.mjs
