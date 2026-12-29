// Orchard Jam: swap two fruits, three alike are picked. In the rules a fruit is a gem, a crate a rock, a garden bed a slab, a mole a dark one, a sunflower a lamp, and jam jars are the gold.
// The rules are in rules.js; this file holds the finger, the sounds and everything one sees.
// The pictures come from art/ (Blender) and are drawn by gl.js. Lengths on the board are in places, times in seconds of the game's own clock.
import {play, tone, buzz, quiet, say, isDE} from './kit.js';
import {COUNT, CHALLENGE, GEM, TREASURE, ROCK, DARK, LAMP, BOX, HIVE, HOG, MELON, COCOON, NAME, hard, tough, worldOf, parse, swap, valid, use, bonus, won, moves, loose, show} from './rules.js';
import {rate} from './player.js';
import {painter} from './gl.js';

const SHEET = ['strawberry', 'orange', 'lemon', 'pear', 'blueberry', 'grape', 'star', 'arrow', 'ring', 'wing', 'rock1', 'rock2', 'rock3', 'ice1', 'ice2', 'slab1', 'slab2', 'jam', 'honey', 'dark1', 'dark2', 'lamp1', 'lamp2', 'bit1', 'bit2', 'chip', 'hammer', 'box', 'hive', 'bee', 'hog1', 'hog2', 'melon1', 'melon2', 'cocoon1', 'cocoon2', 'glow', 'spark', 'wave', 'beam', 'smoke', 'shadow', 'dot'];
const N = Object.fromEntries(SHEET.map((n, i) => [n, i])), COLS = 8, ROWS = 8, S = 256, F = 1.13; // F: a picture shows a little more than its place
const RGB = [[1, .14, .22], [1, .5, .06], [1, .86, .16], [.5, .86, .16], [.25, .48, 1], [.64, .26, 1], [1, 1, 1]];
//        page, panel, button, line, quiet text; frame of the board: light, dark; inside of the board
const WORLDS = [
  ['orchard', ['#1f5a24', '#22632a', '#358a3a', '#58ab52', '#dcf5c8'], ['#ffe2a6', '#b57a3a'], '#1d3a20d8'], ['blossom', ['#7a2c5c', '#8a3468', '#b0508a', '#d27cb0', '#ffdcee'], ['#ffffff', '#f09cc4'], '#4a1e42d8'], ['coast', ['#0c4a78', '#12598c', '#1f7ab4', '#48a0d4', '#d2f0ff'], ['#fffdf4', '#e0b878'], '#0f3352d8'],
  ['autumn', ['#6a2c0e', '#7c3612', '#a8521c', '#cf7a34', '#ffe4c4'], ['#ffe09a', '#c07428'], '#42200ed8'], ['market', ['#8a2a26', '#99302b', '#c24a40', '#e0786a', '#ffe0d8'], ['#fff4e0', '#e08a4a'], '#4a1c20d8'], ['vineyard', ['#4a2466', '#582c78', '#7a449e', '#a06cc4', '#f0dcff'], ['#ffdca0', '#b87844'], '#2e1a46d8'],
  ['winter', ['#24508c', '#2c5c9c', '#4a80c4', '#7aa8e0', '#e0f0ff'], ['#ffffff', '#9cc4ec'], '#1a3862d8'], ['night', ['#141c54', '#22307a', '#3a4aa4', '#5c6ccc', '#d6dcff'], ['#ffe6a8', '#a8803c'], '#0d1238d8']];
const HINTS = {
  0: {en: 'Swap two fruits so that three alike are in a row.', de: 'Vertausche zwei Früchte, damit drei gleiche in einer Reihe sind.'}, 1: {en: 'The numbers above show what you need.', de: 'Oben siehst du, was du brauchst.'},
  2: {en: 'Four in a row make a fruit that clears a whole line.', de: 'Vier in einer Reihe ergeben eine Frucht, die eine ganze Linie räumt.'}, 4: {en: 'An L or a T makes a wreath that bursts.', de: 'Ein L oder ein T ergibt einen Kranz, der platzt.'},
  6: {en: 'Four in a square make a butterfly. It flies to where it helps.', de: 'Vier im Quadrat ergeben einen Schmetterling. Er fliegt dahin, wo er hilft.'}, 8: {en: 'Five in a row make a rainbow blossom. Swap it with any fruit.', de: 'Fünf in einer Reihe ergeben eine Regenbogenblüte. Vertausche sie mit irgendeiner Frucht.'}, 11: {en: 'Swap two special fruits with each other!', de: 'Vertausche zwei besondere Früchte miteinander!'}};
const NEW = {slab: {en: 'Pick fruit on the garden beds to clear them.', de: 'Pflücke Früchte auf den Beeten, dann sind sie abgeerntet.'}, rock: {en: 'Pick fruit next to the crates to open them.', de: 'Pflücke Früchte neben den Kisten, dann gehen sie auf.'}, ice: {en: 'Frozen fruit needs a match to come free.', de: 'Gefrorene Früchte kommen frei, wenn sie in einer Reihe sind.'}, gold: {en: 'Bring the jam jars down to the bottom.', de: 'Bring die Marmeladengläser ganz nach unten.'},
  lamp: {en: 'Pick fruit next to the sunflowers to make them bloom.', de: 'Pflücke Früchte neben den Sonnenblumen, dann blühen sie auf.'}, dark: {en: 'Pick fruit next to a mole, or another one digs itself up.', de: 'Pflücke Früchte neben einem Maulwurf, sonst gräbt sich noch einer aus.'},
  box: {en: 'A fruit box opens when you pick the same fruit next to it.', de: 'Eine Obstkiste geht auf, wenn du daneben dieselbe Frucht pflückst.'}, bee: {en: 'Pick fruit next to a beehive and a bee comes out.', de: 'Pflücke Früchte neben dem Bienenstock, dann kommt eine Biene heraus.'}, hog: {en: 'The hedgehog wanders with every move. Pick fruit next to it twice.', de: 'Der Igel wandert mit jedem Zug. Pflücke zweimal Früchte neben ihm.'},
  melon: {en: 'Pick fruit next to the melon until it bursts.', de: 'Pflücke Früchte neben der Melone, bis sie platzt.'}, moody: {en: 'Fruits with a bubble change with every move. The bubble shows what comes next.', de: 'Früchte mit einer Blase wechseln mit jedem Zug. Die Blase zeigt, was als Nächstes kommt.'}, cocoon: {en: 'Pick fruit next to a cocoon three times and butterflies fly out.', de: 'Pflücke dreimal Früchte neben einer Puppe, dann fliegen Schmetterlinge heraus.'}};
const WORDS = {en: ['Fresh!', 'Juicy!', 'Fruity!', 'Unbelievable!'], de: ['Frisch!', 'Saftig!', 'Fruchtig!', 'Unglaublich!']}[isDE ? 'de' : 'en'];

/* ---------- pictures ---------- */
const files = {}, picture = n => files[n] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete files[n]; no(Error(n)) }; i.src = `pictures/${n}.webp` });
const texts = {}, load = f => texts[f] ||= fetch(f).then(r => { if (!r.ok) throw Error(r.status); return r.text() }).then(t => t.trim().split('\n')).catch(e => { delete texts[f]; throw e });
async function sure(f) { for (let ms = 400; ; ms = Math.min(8000, ms * 2)) try { return await f() } catch (e) { await new Promise(ok => setTimeout(ok, ms)) } } // on a bad connection it keeps trying
let sheet = null; // all pictures, with the lights that are painted here; 2048 on each side, because smaller copies of it are only made of powers of two
function makeSheet(pic) {
  const p = document.createElement('canvas'); p.width = COLS * S; p.height = ROWS * S; const q = p.getContext('2d'); q.drawImage(pic, 0, 0); const M = S / 2, at = (n, f) => { q.save(); q.translate(N[n] % COLS * S + M, (N[n] / COLS | 0) * S + M); q.beginPath(); q.rect(-M, -M, S, S); q.clip(); f(); q.restore() }, round = (r, stops) => { const g = q.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([a, c]) => g.addColorStop(a, c)); q.fillStyle = g; q.fillRect(-M, -M, S, S) }, w = a => `rgba(255,255,255,${a})`;
  at('glow', () => round(M - 4, [[0, w(1)], [.18, w(.62)], [.42, w(.24)], [.7, w(.06)], [1, w(0)]])); at('dot', () => round(M - 8, [[0, w(1)], [.55, w(1)], [.72, w(.4)], [1, w(0)]])); at('wave', () => round(M - 4, [[0, w(0)], [.6, w(0)], [.8, w(.35)], [.9, w(1)], [.95, w(.5)], [1, w(0)]]));
  at('spark', () => { round(M - 4, [[0, w(.9)], [.12, w(.35)], [.35, w(.06)], [.6, w(0)]]); q.fillStyle = '#fff'; for (const [a, l] of [[0, 1], [Math.PI / 2, 1], [Math.PI / 4, .42], [-Math.PI / 4, .42]]) { q.save(); q.rotate(a); q.beginPath(); const L = (M - 6) * l; q.moveTo(-L, 0); q.quadraticCurveTo(0, -5, 0, -9); q.quadraticCurveTo(0, -5, L, 0); q.quadraticCurveTo(0, 5, 0, 9); q.quadraticCurveTo(0, 5, -L, 0); q.fill(); q.restore() } });
  at('beam', () => { const g = q.createLinearGradient(0, -M, 0, M); for (const [a, v] of [[.05, 0], [.28, .12], [.4, .5], [.47, 1], [.53, 1], [.6, .5], [.72, .12], [.95, 0]]) g.addColorStop(a, w(v)); q.fillStyle = g; q.fillRect(-M, -M, S, S) }); // the same all along
  at('smoke', () => { for (const [x, y, r] of [[0, 0, 74], [-42, 18, 52], [40, 24, 50], [-20, -38, 50], [30, -30, 46]]) { q.save(); q.translate(x, y); const g = q.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, w(.55)); g.addColorStop(.6, w(.3)); g.addColorStop(1, w(0)); q.fillStyle = g; q.beginPath(); q.arc(0, 0, r, 0, 7); q.fill(); q.restore() } });
  at('shadow', () => round(M - 6, [[0, 'rgba(0,0,0,.75)'], [.5, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']])); return p;
}
const iconOf = {}, goalPic = k => ({slab: 'slab2', rock: 'rock1', ice: 'ice1', dark: 'dark1', lamp: 'lamp2', gold: 'jam', box: 'box', bee: 'bee', hog: 'hog1', melon: 'melon1', cocoon: 'cocoon1'})[k] || SHEET['abcdef'.indexOf(k)];
function icon(n) { if (iconOf[n]) return iconOf[n]; const p = document.createElement('canvas'), z = 96; p.width = p.height = z; const q = p.getContext('2d'); q.imageSmoothingQuality = 'high'; if (n === 'ice1') q.drawImage(sheet, N.blueberry * S, 0, S, S, z * .12, z * .12, z * .76, z * .76); q.drawImage(sheet, N[n] % COLS * S, (N[n] / COLS | 0) * S, S, S, 0, 0, z, z); return iconOf[n] = p.toDataURL() }

const img = n => `<img src="pictures/${n}.webp" alt="" draggable="false">`;
const kit = play({
  id: 'gems', name: {en: 'Orchard Jam', de: 'Früchtchen'}, levels: COUNT, challenge: CHALLENGE, hard, start, resize: layout, pause(on) { paused = on; if (!on) wake() },
  powers: [
    {id: 'mix', name: {en: 'Mix the fruit', de: 'Früchte mischen'}, price: 25, icon: `<i class="duo">${img('strawberry')}${img('blueberry')}</i>`}, {id: 'hammer', name: {en: 'Dig up one place', de: 'Einen Platz umgraben'}, price: 40, icon: img('hammer')}, {id: 'star', name: {en: 'Pick all of one fruit', de: 'Eine Sorte ganz pflücken'}, price: 50, icon: img('star')}],
  power(id) {
    if (!s || busy || over) return false; if (id === 'mix') { act(use(s, 'mix')); return true }
    kit.hint(id === 'hammer' ? {en: 'Tap the place to dig up.', de: 'Tippe auf den Platz, den du umgraben willst.'} : {en: 'Tap the fruit you want to pick.', de: 'Tippe auf die Frucht, die du pflücken willst.'}); picked = -1; layout(); return new Promise(ok => { target = {id, ok} });
  },
  cancel() { if (target) { const t = target; target = null; t.ok(false); kit.hint(''); layout() } },
  revive: {name: {en: '5 more moves', de: '5 Züge mehr'}, price: 40, go() { over = false; revived = true; s.moves += 5; count(); wake() }},
});
kit.slot.innerHTML = '<div id="goals"><div id="moves"><b></b><small></small></div><div id="list"></div></div>'; const goals = kit.slot.querySelector('#list'), movesBox = kit.slot.querySelector('#moves'), word = document.createElement('div'); word.id = 'word'; word.setAttribute('aria-hidden', 'true'); document.body.append(word);
movesBox.lastChild.textContent = say({en: 'moves', de: 'Züge'});
const gl = painter(kit.canvas); if (!gl) document.body.insertAdjacentHTML('beforeend', `<p id="sorry">${say({en: 'This phone cannot draw this game.', de: 'Dieses Handy kann das Spiel nicht zeichnen.'})}</p>`);

let s = null, lv = 0, ch = false, world = WORLDS[0], backdrop = null, U = 40, X = 0, Y = 0, K = 1; // U: pixels per place, X and Y: the upper left corner of the board
let V = new Map(), ice = [], slabs = [], left = {}, bits = [], fx = [], flying = [], lamps = new Map(); // what is seen: pieces by id, layers, goals still to come, things in the air
let busy = false, over = false, revived = false, paused = false, target = null, picked = -1, drag = null, next = null, tip = null, asked = 0, tries = 0, tried = '', first = 0, shake = 0, full = 0;
let T = 0, last = 0, asleep = true, touched = 0, waits = []; // T: the clock, it stands still while nothing is drawn
const wait = sec => new Promise(ok => { waits.push({t: T + sec, ok}); wake() }), xy = i => [i % s.W + .5, (i / s.W | 0) + .5];
const rand = (a, b) => a + Math.random() * (b - a), clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ease = p => (p = clamp(p)) * p * (3 - 2 * p), pop = p => p >= 1 ? 1 : p <= 0 ? 0 : 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;

async function start(l, challenge = false) {
  const own = ++asked, w = WORLDS[worldOf(l, challenge)]; s = null; busy = true; target = null; const [all, pic, back] = await sure(() => Promise.all([load(challenge ? 'challenge.txt' : 'levels.txt'), picture('fruit'), picture(w[0])])); if (own !== asked) return;
  if (!sheet) { sheet = makeSheet(pic); gl?.sheet(sheet) } lv = l; ch = challenge; world = w; backdrop = back; const name = (ch ? 'c' : '') + l; if (tried !== name) { tried = name; tries = 0 }
  begin(parse(all[l], self.test?.seed ?? (Math.random() * 2 ** 31 | 0))); s.moves += 2 * Math.min(3, tries); full = s.moves; // two more moves after every lost try
  ['bg', 'panel', 'btn', 'line', 'muted'].forEach((k, i) => document.documentElement.style.setProperty('--' + k, w[1][i])); left = {...s.need}; showGoals(); count(); hint(); layout(); busy = false; if (self.test) self.test.level = [l, challenge];
}
function begin(state) {
  s = state; V = new Map(); ice = [...s.ice]; slabs = [...s.slab]; bits = []; fx = []; flying = []; lamps = new Map(); waits = []; over = revived = skip = false; finale = 0; next = tip = drag = null; picked = -1; shake = 0; touched = T; first = T;
  s.P.forEach((p, i) => { if (p && (p.a ?? i) === i) { let [x, y] = xy(i); if (p.k === MELON) { x += .5; y += .5 } V.set(p.id, {...p, x2: p.x, i, x, y, born: T + .1 + (i % s.W + (s.H - (i / s.W | 0))) * .022}) } });
}
function hint() {
  let text = !ch && HINTS[lv]; if (!text) for (const k in NEW) if ((k in s.need || k === 'rock' && s.P.some(p => p?.k === ROCK) || k === 'ice' && s.ice.some(n => n) || k === 'dark' && s.P.some(p => p?.k === DARK) || k === 'moody' && s.moody || s.P.some(p => p?.k > LAMP && NAME[p.k] === k)) && !seen(k)) { text = NEW[k]; break } kit.hint(text || '');
}
// new things are explained on the first level that has them
const seen = k => { try { const n = (ch ? 'c' : '') + lv, at = localStorage.getItem('game-gems-orchard-' + k); if (at === null) localStorage.setItem('game-gems-orchard-' + k, n); return at !== null && at !== n } catch (e) { return true } };
function showGoals() { goals.innerHTML = Object.keys(left).map(k => `<div data-k="${k}"><img src="${icon(goalPic(k))}" alt=""><b></b></div>`).join(''); for (const k in left) goal(k, 0) }
function goal(k, by = 1) { // by: so many more are done, as far as one can see
  const box = goals.querySelector(`[data-k="${k}"]`); if (!box) return; left[k] = Math.max(0, left[k] - by); box.lastChild.textContent = left[k] || '✓'; box.className = left[k] ? '' : 'done'; if (by) { box.style.animation = 'none'; void box.offsetWidth; box.style.animation = 'got .3s' }
}
function count() { movesBox.firstChild.textContent = s.moves; movesBox.className = s.moves <= 3 && !over ? 'few' : '' }

/* ---------- sounds: wooden bars, drops, bells ---------- */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], note = n => 2 ** (SCALE[Math.min(SCALE.length - 1, n)] / 12);
const glass = (f, at = 0, v = .1) => { tone(f, f, at, .28, v); tone(f * 2.76, f * 2.75, at, .12, v * .35); tone(f * 5.4, f * 5.3, at, .05, v * .16) };
const bar = (f, at = 0, v = .1) => { tone(f, f, at, .2, v); tone(f * 3.98, f * 3.9, at, .05, v * .3); tone(f * .5, f * .5, at, .1, v * .4, 'triangle') }, drop = (f, at = 0, v = .1) => tone(f, f * 2.3, at, .07, v);
const sound = {
  match(n, big) { const p = note(n); [523, 659, 784].slice(0, big ? 3 : 2).forEach((f, i) => { bar(f * p, i * .045, .1); drop(240 * p + i * 60, i * .045 + .01, .1) }) }, make(n) { const p = note(n); [784, 988, 1175, 1568].forEach((f, i) => bar(f * p, .05 + i * .05, .06)) }, swap() { tone(420, 620, 0, .07, .07, 'triangle') }, no() { tone(230, 170, 0, .12, .1, 'triangle') }, land(n) { tone(190 + n * 14, 130, 0, .05, .045, 'triangle') },
  beam(d) { tone(320, 1900, d, .24, .07, 'sawtooth'); glass(1568, d + .04, .06) }, bomb(d) { tone(170, 38, d, .4, .32, 'triangle'); tone(90, 30, d, .5, .25); tone(900, 120, d, .12, .05, 'sawtooth') }, fly(d) { tone(700, 1300, d, .3, .05); tone(900, 1700, d + .1, .3, .04) }, star(d) { [523, 659, 784, 988, 1319, 1568].forEach((f, i) => glass(f, d + i * .05, .06)); tone(200, 1400, d, .5, .04, 'sawtooth') },
  hive(d) { tone(190, 215, d, .26, .07, 'sawtooth'); tone(285, 320, d + .05, .22, .04, 'sawtooth') }, hog(d) { tone(520, 760, d, .08, .08); tone(620, 880, d + .09, .1, .07) }, melon(d) { tone(150, 80, d, .14, .2, 'triangle'); drop(300, d + .03, .1) }, cocoon(d) { glass(1047, d, .05); glass(1397, d + .06, .05) }, walk() { [0, .07, .14].forEach(d => tone(300, 240, d, .035, .04, 'triangle')) },
  rock(d) { tone(260, 70, d, .1, .16, 'square'); tone(120, 50, d + .02, .12, .16, 'triangle') }, ice(d) { glass(2093, d, .06); glass(2637, d + .04, .05); glass(3136, d + .07, .04) }, slab(d) { tone(330, 110, d, .08, .12, 'triangle'); glass(1175, d + .03, .03) }, lamp(d) { [659, 988, 1319].forEach((f, i) => tone(f, f, d + i * .07, .5, .07, 'triangle')) }, dark(d) { tone(300, 720, d, .16, .1); tone(520, 210, d + .1, .16, .07) }, grow(d) { tone(150, 90, d, .4, .13); tone(210, 130, d + .05, .35, .08) }, gold(d) { [784, 1047, 1319, 1568, 2093].forEach((f, i) => glass(f, d + i * .07, .08)) }, got() { tone(1320, 1340, 0, .06, .035) },
};

/* ---------- lights and splinters ---------- */
const spark = (x, y, o) => { if (bits.length < 420) bits.push({x, y, vx: 0, vy: 0, g: 0, t: T + (o.d || 0), life: .5, r: .2, a: Math.random() * 7, va: 0, c: RGB[6], n: 'spark', add: 1, ...o}) };
function shatter(i, c, d, n = 6) { // a fruit is picked: juice
  const [x, y] = xy(i), k = quiet ? .5 : 1; fx.push({k: 'puff', x, y, c: RGB[c], t: T + d, len: .32}); for (let q = 0; q < n * k; q++) { const a = rand(0, 6.3), v = rand(1.6, 4.6); spark(x + Math.cos(a) * .2, y + Math.sin(a) * .2, {d, n: q & 1 ? 'bit1' : 'bit2', c: RGB[c], add: .08, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, g: 13, r: rand(.13, .3), va: rand(-9, 9), life: rand(.4, .75)}) }
  for (let q = 0; q < 3 * k; q++) { const a = rand(0, 6.3), v = rand(.4, 1.8); spark(x, y, {d: d + rand(0, .06), c: q ? RGB[c].map(v => v * .5 + .5) : RGB[6], vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rand(.25, .5), va: rand(-2, 2), life: rand(.35, .6)}) }
}
function chips(x, y, d, n, c, v = 3.4) { for (let q = 0; q < n; q++) { const a = rand(0, 6.3), w = rand(.4, 1) * v; spark(x + Math.cos(a) * .25, y + Math.sin(a) * .25, {d, n: 'chip', c, add: 0, vx: Math.cos(a) * w, vy: Math.sin(a) * w - 2.4, g: 15, r: rand(.12, .32), va: rand(-8, 8), life: rand(.45, .8)}) } }
const glint = (x, y, d, r = .6, c = RGB[6]) => spark(x, y, {d, r, c, va: 2.4, life: .5}), jolt = v => { if (!quiet) shake = Math.max(shake, v) };

/* ---------- showing what the rules report ---------- */
let finale = 0, skip = false; // finale: when the show after a win began; a tap ends it
async function act(log, bonusTime) {
  if (!log) return; const own = asked; busy = true; tip = null; touched = T; let round = 0, made = 0; wake();
  for (const e of log) {
    if (own !== asked || bonusTime && skip) return;
    if (e.t === 'swap') { const a = byPlace(e.a), b = byPlace(e.b); slide(a, e.b, .15, true); slide(b, e.a, .15); sound.swap(); count(); await wait(e.used ? .16 : .13); if (own !== asked) return; for (const id of e.used || []) { const o = V.get(id); V.delete(id); if (o) { fx.push({k: 'puff', x: xy(e.b)[0], y: xy(e.b)[1], c: RGB[o.c] || RGB[6], t: T, len: .4}); fly(o, 0) } } for (const q of e.slabs || []) crack(q) }
    else if (e.t === 'clear') { const len = burst(e, round, bonusTime); if (e.gone.some(g => g.by === 'match') || e.made.length) round++; made += e.gone.length; await wait(len) }
    else if (e.t === 'fall') await wait(fall(e))
    else if (e.t === 'out') { for (const q of e.l) { const o = V.get(q.id); V.delete(q.id); if (!o) continue; sound.gold(0); buzz(20); const [x, y] = xy(q.i); fx.push({k: 'wave', x, y, c: RGB[2], t: T, len: .5, r: 1.3}); for (let n = 0; n < 12; n++) { const a = rand(0, 6.3); spark(x, y, {c: RGB[2], vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, r: rand(.25, .5), life: rand(.4, .8)}) } launch(o, 'gold', 0, 1.25) } await wait(.12) }
    else if (e.t === 'dark') { const [x, y] = xy(e.to), [fx_, fy] = xy(e.from), o = V.get(e.old); if (o) { V.delete(e.old); shrink(o, 0, .25) } V.set(e.p.id, {...e.p, i: e.to, x: fx_, y: fy, born: T - 1, go: {x0: fx_, y0: fy, x1: x, y1: y, t: T, len: .38}}); for (let n = 0; n < 6; n++) spark(x + rand(-.3, .3), y + rand(-.3, .3), {n: 'smoke', add: 0, c: [.42, .27, .16], r: rand(.5, .9), life: rand(.5, .8), vy: -.5, d: .1}); sound.grow(0); goal('dark', -1); await wait(.4) }
    else if (e.t === 'walk') { for (const [a, b] of e.l) { const o = byPlace(a), q = byPlace(b); slide(o, b, .34, true); slide(q, a, .34) } sound.walk(); await wait(.36) }
    else if (e.t === 'change') { for (const q of e.l) { const o = V.get(q.id); if (!o) continue; o.c = q.c; o.x2 = q.x; o.kick = T; const [x, y] = xy(q.i); fx.push({k: 'puff', x, y, c: RGB[q.c], t: T, len: .35}) } drop(420, 0, .08); drop(520, .06, .06); await wait(.3) }
    else if (e.t === 'mix') { const [cx, cy] = [s.W / 2, s.H / 2]; for (const q of e.to) { const o = V.get(q.id), [x, y] = xy(q.i); if (!o) continue; o.c = q.c; o.i = q.i; o.go = {x0: o.x, y0: o.y, x1: x, y1: y, t: T + rand(0, .1), len: .55, mid: [cx, cy]} } tone(300, 900, 0, .4, .07, 'triangle'); tone(900, 400, .3, .3, .06, 'triangle'); await wait(.68) }
    else if (e.t === 'turn') { for (const [n, [i, k]] of e.l.entries()) { const o = byPlace(i); await wait(.09); if (own !== asked || skip) return; if (o) { o.s = k; o.kick = T; const [x, y] = xy(i); fx.push({k: 'puff', x, y, c: RGB[6], t: T, len: .35}); glint(x, y, 0, .9); glass(784 * note(n % 9), 0, .06) } movesBox.firstChild.textContent = Math.max(0, +movesBox.firstChild.textContent - 1) } await wait(.12) }
  }
  if (own !== asked) return; if (!bonusTime) { if (round > 3 || made > 34) praise(Math.min(3, Math.max(round - 4, made / 22 - 1.5 | 0, 0))); done() }
}
function redo() { bits = []; fx = []; flying = []; ice = [...s.ice]; slabs = [...s.slab]; V = new Map(); s.P.forEach((p, i) => { if (p && (p.a ?? i) === i) { const [x, y] = xy(i), m = p.k === MELON ? .5 : 0; V.set(p.id, {...p, x2: p.x, i, x: x + m, y: y + m, born: T - 1}) } }) } // everything stands where the rules have it
const byPlace = i => { for (const o of V.values()) if (o.i === i) return o };
function slide(o, i, len, top) { if (!o) return; const [x, y] = xy(i); o.i = i; o.go = {x0: o.x, y0: o.y, x1: x, y1: y, t: T, len, top} }
function shrink(o, d, len = .2) { fx.push({k: 'gone', o: {...o, go: null}, t: T + d, len}) }
function fly(o, d) { const k = 'abcdef'[o.c]; if (k in left && left[k] > flying.filter(f => f.k === k).length) { launch(o, k, d); return true } return false } // a fruit that is needed goes up to its number
function launch(o, k, d, size = 1) { const box = goals.querySelector(`[data-k="${k}"]`)?.firstChild.getBoundingClientRect(); if (!box) return goal(k); flying.push({o: {...o, go: null, s: ''}, k, t: T + d, len: rand(.5, .62), x0: o.x, y0: o.y, x1: (box.x + box.width / 2 - X) / U, y1: (box.y + box.height / 2 - Y) / U, z: box.width / U, bend: rand(-1.4, 1.4), size}) }
function crack(q) { const [x, y] = xy(q.i); fx.push({k: 'do', t: T + q.d, f() { slabs[q.i] = q.n; chips(x, y, 0, q.n ? 4 : 7, q.n ? [.5, .85, .3] : [.8, .56, .36], 2.8); fx.push({k: 'puff', x, y, c: [1, .8, .45], t: T, len: .3}); if (!q.n && 'slab' in left) goal('slab') }}) }
function burst(e, round, end) {
  let len = 0; const max = d => { if (d > len) len = d }, merge = new Map(); for (const m of e.made) for (const i of m.from) merge.set(i, m.i); let rocks = 0, slab = 0, icy = 0;
  for (const g of e.gone) {
    const o = V.get(g.id); if (!o) continue; V.delete(g.id); const into = g.by === 'match' && merge.get(g.i); if (o.go) { [o.x, o.y] = xy(g.i) }
    if (into !== undefined && into !== false) { const [x, y] = xy(into); fx.push({k: 'gone', o: {...o, go: {x0: o.x, y0: o.y, x1: x, y1: y, t: T, len: .16}}, t: T + .11, len: .06}); spark(o.x, o.y, {c: RGB[g.c], r: .5}); if ('abcdef'[g.c] in left) fly(o, .05); max(.17) }
    else { const f = !end && g.c < 6 && fly(o, g.d); if (!f) shrink(o, g.d); shatter(g.i, g.c, g.d + .04, f ? 3 : e.gone.length > 30 ? 4 : 6); max(g.d + .13) }
  }
  for (const m of e.made) { const [x, y] = xy(m.i); V.set(m.p.id, {...m.p, i: m.i, x, y, born: T + .13}); fx.push({k: 'wave', x, y, c: RGB[m.p.c], t: T + .13, len: .42, r: 1.1}); glint(x, y, .16, 1.2); sound.make(round); max(.36) }
  if (e.gone.some(g => g.by === 'match')) sound.match(round, e.gone.length > 3); if (e.gone.length) buzz(e.fx.length ? 18 : 8);
  for (const f of e.fx) { const [x, y] = xy(f.i), c = RGB[f.c] || RGB[6], t = T + f.d;
    if (f.k === 'h' || f.k === 'v') { fx.push({k: 'beam', v: f.k === 'v', x, y, c, t, len: .42}); sound.beam(f.d); fx.push({k: 'do', t, f: () => jolt(.05)}); max(f.d + .3) }
    else if (f.k === 'b' || f.k === 'B') { const r = f.k === 'B' ? 4 : 2.5; fx.push({k: 'boom', x, y, c, t, len: .5, r}, {k: 'do', t, f: () => { jolt(f.k === 'B' ? .22 : .12); buzz([20, 20, 30]) }}); for (let n = 0; n < (quiet ? 6 : 16); n++) { const a = rand(0, 6.3), v = rand(3, 8) * r / 2.5; spark(x, y, {d: f.d, c: n & 1 ? c : [1, .85, .5], vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 4, r: rand(.3, .7), life: rand(.35, .7)}) } sound.bomb(f.d); max(f.d + .32) }
    else if (f.k === 'f') { const [x1, y1] = xy(f.to); fx.push({k: 'fire', x, y, x1, y1, c: RGB[f.c] || RGB[2], carry: f.carry, t, len: .52, bend: rand(.6, 1.5) * (Math.random() < .5 ? 1 : -1)}); sound.fly(f.d); max(f.d + .6) }
    else if (f.k === '*') { fx.push({k: 'star', x, y, t, len: .35 + (f.cells.at(-1)?.[1] || .3), cells: f.cells.map(([i, d]) => [...xy(i), d]), c: RGB[f.of] || RGB[6]}); for (const [i, k] of f.turned || []) { const o = byPlace(i); if (o) fx.push({k: 'do', t: t + .3, f() { o.s = k; o.kick = T }}) } sound.star(f.d); max(f.d + .4) }
    else if (f.k === 'all') { fx.push({k: 'boom', x, y, c: RGB[6], t, len: 1, r: 9}, {k: 'do', t: t + .3, f: () => jolt(.3)}); sound.star(f.d); sound.bomb(f.d + .3); max(f.d + .9) }
    else if (f.k === 'hit') { fx.push({k: 'hammer', x, y, t: T - .02, len: .24}); sound.rock(.1); jolt(.08); max(.2) }
  }
  for (const h of e.hurt) { const o = V.get(h.id); let [x, y] = xy(h.i); if (!o) continue; max(h.d + .1); if (h.k > LAMP) { later(o, h, x, y); continue }
    fx.push({k: 'do', t: T + h.d, f() { o.hp = h.hp; o.kick = T; if (h.k === ROCK) { chips(x, y, 0, h.hp ? 5 : 10, [1, .93, .86]); if (!h.hp) { V.delete(h.id); fx.push({k: 'puff', x, y, c: [.8, .72, .64], t: T, len: .35}); goal('rock') } } else if (h.k === DARK) { V.delete(h.id); shrink(o, 0, .22); for (let n = 0; n < 7; n++) spark(x, y, {n: 'smoke', add: 0, c: [.5, .33, .2], vx: rand(-1.4, 1.4), vy: rand(-2, .2), r: rand(.4, .9), life: rand(.45, .8), drag: 3}); glint(x, y, .05, .8, [1, .85, .4]); goal('dark') } else { lamps.set(h.i, T); glint(x, y - .1, 0, 1.6, [1, .8, .35]); fx.push({k: 'wave', x, y, c: [1, .75, .3], t: T, len: .6, r: 1.6}); goal('lamp') } }});
    if (h.k === ROCK) { if (rocks++ < 4) sound.rock(h.d) } else h.k === DARK ? sound.dark(h.d) : sound.lamp(h.d);
  }
  for (const q of e.ice) { const [x, y] = xy(q.i); max(q.d + .12); if (icy++ < 4) sound.ice(q.d); fx.push({k: 'do', t: T + q.d, f() { ice[q.i] = q.n; const o = byPlace(q.i); if (o) o.kick = T; for (let n = 0; n < 7; n++) { const a = rand(0, 6.3); spark(x, y, {n: n & 1 ? 'bit1' : 'bit2', c: [.75, .93, 1], add: .4, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3 - 2, g: 12, r: rand(.12, .28), va: rand(-7, 7), life: .6}) } if (!q.n && 'ice' in left) goal('ice') }}) }
  for (const q of e.slabs) { crack(q); max(q.d + .06); if (slab++ < 4) sound.slab(q.d + .03) } return len;
}
function later(o, h, x, y) { // the obstacles that come after the first six are hit
  const gone = h.hp <= 0, puff = (c, n) => { for (let q = 0; q < n; q++) spark(x, y, {n: 'smoke', add: 0, c, vx: rand(-1.6, 1.6), vy: rand(-2, .3), r: rand(.4, .9), life: rand(.4, .8), drag: 3}) }; if (h.k === MELON) { x += .5; y += .5 }
  if (h.k === BOX) sound.rock(h.d); else if (h.k === HIVE) sound.hive(h.d); else if (h.k === HOG) sound.hog(h.d); else if (h.k === MELON) sound.melon(h.d); else sound.cocoon(h.d);
  fx.push({k: 'do', t: T + h.d, f() {
    o.hp = h.hp; o.kick = T; if (h.k === HIVE) { const a = rand(0, 6.3); if (left.bee > flying.filter(f => f.k === 'bee').length) launch({k: 'bee', id: 1, x: x + Math.cos(a) * .2, y: y + .2, c: 2}, 'bee', 0, 1); for (let q = 0; q < 5; q++) spark(x, y, {c: RGB[2], vx: rand(-2, 2), vy: rand(-2, 1), r: rand(.2, .4)}); return }
    if (h.k === BOX) chips(x, y, 0, 10, [1, .98, .92]); if (h.k === HOG) puff([.62, .44, .28], gone ? 7 : 3); if (h.k === COCOON) for (let q = 0; q < 8; q++) { const a = rand(0, 6.3); spark(x, y, {c: gone ? [1, .6, .85] : [.5, 1, .75], vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 2.4, r: rand(.2, .45)}) }
    if (h.k === MELON) { for (let q = 0; q < (gone ? 26 : 8) * (quiet ? .5 : 1); q++) { const a = rand(0, 6.3), v = rand(2, gone ? 8 : 4); spark(x, y, {n: q & 1 ? 'bit1' : 'bit2', add: .05, c: gone || q % 3 ? RGB[0] : [.3, .8, .3], vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, g: 13, r: rand(.16, gone ? .5 : .3), va: rand(-9, 9), life: rand(.4, .9)}) } if (gone) jolt(.16) }
    if (gone) { V.delete(h.id); fx.push({k: 'puff', x, y, c: h.k === MELON ? RGB[0] : [1, .9, .7], t: T, len: .35}); if (h.k === HOG || h.k === COCOON) shrink(o, 0, .22); goal(NAME[h.k]) }
  }});
}
// everything falls by one measure, so that columns stay together: beats after t seconds
const beats = t => t < .26 ? 6 * t + 23 * t * t : 3.115 + (t - .26) * 18, ground = b => b < 3.115 ? (Math.sqrt(36 + 92 * b) - 6) / 46 : .26 + (b - 3.115) / 18;
function fall(e) {
  for (const b of e.born) V.set(b.p.id, {...b.p, x2: b.p.x, i: b.i, x: 0, y: 0, born: T - 1, wait: true}); let end = 0, n = 0;
  for (const q of e.paths) { const o = V.get(q.id); if (!o) continue; o.i = q.path.at(-1); const p = q.path.map(i => i < 0 ? null : xy(i)); if (!p[0]) p[0] = [p[1][0], p[1][1] - 1]; o.drop = {t: T, at: q.at, p, born: q.path[0] < 0}; o.go = null; const l = ground(q.at + p.length - 1); if (l > end) end = l; if (n++ % 5 === 0) fx.push({k: 'do', t: T + l, f: () => sound.land(o.i % s.W)}) } return end + .05;
}
function praise(n) { word.textContent = WORDS[n]; word.className = ''; void word.offsetWidth; word.className = 'on'; word.style.top = Y + s.H * U * .42 + 'px'; [784, 988, 1175, 1568, 1976].slice(0, n + 2).forEach((f, i) => glass(f, i * .07, .08)) }

async function done() { // the move is over
  const own = asked; if (won(s)) {
    over = true; kit.hint(''); const kept = s.moves; await wait(.35); if (own !== asked) return; for (const k in left) goal(k, left[k]); if (kept) { praise(Math.min(3, kept / 4 | 0)); await wait(.25); kit.hint({en: 'Tap to skip', de: 'Tippen zum Überspringen'}); skip = false; finale = T; await act(bonus(s), true); finale = 0; if (own !== asked) return; if (skip) redo(); kit.hint(''); await wait(skip ? .05 : .4) } if (own !== asked) return; const share = kept / full; kit.win(revived ? 1 : share >= .2 ? 3 : share >= .08 ? 2 : 1); busy = false; return
  }
  if (s.moves <= 0) { over = true; busy = false; tries++; await wait(.3); if (own === asked) kit.lose({en: 'No moves left!', de: 'Keine Züge mehr!'}, {en: 'You were still missing something.', de: 'Es hat noch etwas gefehlt.'}); return }
  busy = false; touched = T; if (!ch && lv < 1 && s.moves < full - 1) kit.hint(''); if (next) { const n = next; next = null; tryMove(...n) }
}
function tryMove(a, b) {
  if (busy) { next = [a, b]; return } if (over || !kit.playing || !s || b < 0 || b >= s.N) return; picked = -1; tip = null; touched = T; const log = swap(s, a, b); if (log) return act(log);
  const o = byPlace(a), q = byPlace(b); if (o && loose(s, a)) { const [x, y] = xy(a), [x1, y1] = xy(b), can = q && loose(s, b); o.go = {x0: x, y0: y, x1: can ? x1 : x + (x1 - x) * .25, y1: can ? y1 : y + (y1 - y) * .25, t: T, len: .26, back: true, top: true}; if (can) q.go = {x0: x1, y0: y1, x1: x, y1: y, t: T, len: .26, back: true} } sound.no(); buzz([6, 30, 6]); wake();
}

/* ---------- the finger: pull a fruit to the side, or tap two beside each other ---------- */
const place = e => { const x = Math.floor((e.clientX - X) / U), y = Math.floor((e.clientY - Y) / U); return !s || x < 0 || y < 0 || x >= s.W || y >= s.H || s.hole[y * s.W + x] ? -1 : y * s.W + x };
kit.canvas.addEventListener('pointerdown', e => {
  if (finale && !skip) { skip = true; const w = waits; waits = []; w.forEach(q => q.ok()); wake(); return }
  if (!s || over || !kit.playing || drag) return; const i = place(e); touched = T; wake(); if (i < 0) { picked = -1; return }
  if (target) { if (busy) return; const t = target, log = use(s, t.id, i); if (!log) { sound.no(); return } target = null; kit.hint(''); layout(); t.ok(true); act(log); return }
  if (picked >= 0 && picked !== i && beside(picked, i)) { const p = picked; picked = -1; tryMove(p, i); return } if (!s.P[i] || !busy && !loose(s, i)) { picked = -1; if (s.P[i]) { const o = byPlace(i); if (o) o.kick = T } return }
  drag = {i, id: e.pointerId, x: e.clientX, y: e.clientY, again: picked === i}; picked = i; tone(520, 560, 0, .04, .04); try { kit.canvas.setPointerCapture(e.pointerId) } catch (e) {}
});
const beside = (a, b) => Math.abs(a - b) === s.W || Math.abs(a - b) === 1 && (a / s.W | 0) === (b / s.W | 0);
kit.canvas.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id || !s) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < U * .42) return; const i = drag.i, x = i % s.W, o = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? x < s.W - 1 ? 1 : 0 : x ? -1 : 0 : dy > 0 ? s.W : -s.W; drag = null; picked = -1; if (o && i + o >= 0 && i + o < s.N && !s.hole[i + o]) tryMove(i, i + o); wake() });
for (const n of ['pointerup', 'pointercancel']) kit.canvas.addEventListener(n, e => { if (drag && e.pointerId === drag.id) { if (drag.again) picked = -1; drag = null; wake() } });

/* ---------- drawing ---------- */
let sized = '', drawn = ''; // what the canvas and the background were made for
function layout() {
  if (!gl) return; const k = Math.min(3, devicePixelRatio || 1), size = [innerWidth, innerHeight, k].join(), lost = gl.lost; if (size !== sized) { sized = size; K = k; gl.size(innerWidth, innerHeight, K) } if (lost) { drawn = ''; if (sheet) gl.sheet(sheet) } if (!s) return; const a = kit.area(), side = innerHeight <= 520 && innerWidth >= 600;
  if (side) { const l = document.getElementById('goals').getBoundingClientRect().right + 12, r = Math.min(...['powers', 'k-level', 'k-hint'].map(n => document.getElementById(n).getBoundingClientRect()).filter(q => q.width).map(q => q.left)) - 12; Object.assign(a, {x: l, y: 5, w: Math.max(120, r - l), h: innerHeight - 10}) }
  if (!side) { const h = document.getElementById('k-hint').getBoundingClientRect().height, less = a.h + (h ? h + 10 : 0) - 78; if (less < a.h && less / (s.H + .24) >= (a.w + 2) / (s.W + .24)) a.h = less } // room for a hint, so that the board stays where it is when one comes or goes
  U = Math.min((a.w + 2) / (s.W + .24), a.h / (s.H + .24), 76); X = a.x + (a.w - U * s.W) / 2; Y = a.y + (a.h - U * s.H) / 2; const now_ = [size, U, X, Y, s.W, world[0], s.hole.join('')].join(); if (now_ !== drawn) { drawn = now_; gl.back(scenery()) } wake(); // the background is only made again when something about it is different
}
function outline(q, r) { // around all places, with round corners outside and inside
  const {W, H} = s, on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !s.hole[y * W + x], edge = new Map(), add = (a, b, c, d) => { const k = a + ',' + b; (edge.get(k) || edge.set(k, []).get(k)).push([c, d]) };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y)) { if (!on(x, y - 1)) add(x, y, x + 1, y); if (!on(x + 1, y)) add(x + 1, y, x + 1, y + 1); if (!on(x, y + 1)) add(x + 1, y + 1, x, y + 1); if (!on(x - 1, y)) add(x, y + 1, x, y) }
  q.beginPath(); for (const k of [...edge.keys()]) while (edge.get(k).length) {
    const l = [k.split(',').map(Number)]; let d = null; for (let p = l[0]; ;) { const o = edge.get(p.join()); let n = 0; if (o.length > 1 && d) n = o.findIndex(e => (e[0] - p[0]) * -d[1] + (e[1] - p[1]) * d[0] > 0); const e = o.splice(Math.max(0, n), 1)[0]; d = [e[0] - p[0], e[1] - p[1]]; p = e; if (p.join() === k) break; l.push(p) }
    const c = l.filter((p, i) => { const a = l[(i + l.length - 1) % l.length], b = l[(i + 1) % l.length]; return (p[0] - a[0]) * (b[1] - p[1]) !== (p[1] - a[1]) * (b[0] - p[0]) }), m = c.length, a = c[m - 1], b = c[0]; q.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); for (let i = 0; i < m; i++) q.arcTo(c[i][0], c[i][1], c[(i + 1) % m][0], c[(i + 1) % m][1], r); q.closePath();
  }
}
function scenery() { // the world and the board, made once per level and size
  const p = document.createElement('canvas'), k = Math.min(K, 2.5); p.width = Math.round(innerWidth * k); p.height = Math.round(innerHeight * k); const q = p.getContext('2d'); q.imageSmoothingQuality = 'high'; q.scale(k, k); const z = Math.max(innerWidth / backdrop.width, innerHeight / backdrop.height), w = backdrop.width * z, h = backdrop.height * z; q.drawImage(backdrop, (innerWidth - w) / 2, (innerHeight - h) * .5, w, h);
  q.translate(X, Y); q.scale(U, U); q.lineJoin = 'round'; const [hi, lo] = world[2]; outline(q, .24);
  q.save(); q.shadowColor = '#000000b0'; q.shadowBlur = .55 * U * k; q.shadowOffsetY = .14 * U * k; q.strokeStyle = lo; q.lineWidth = .26; q.stroke(); q.restore();
  const g = q.createLinearGradient(0, 0, s.W * .35, s.H); g.addColorStop(0, hi); g.addColorStop(.35, lo); g.addColorStop(.55, hi); g.addColorStop(1, lo); q.strokeStyle = g; q.lineWidth = .23; q.stroke(); q.strokeStyle = '#ffffff70'; q.lineWidth = .03; q.save(); q.translate(-.012, -.055); q.stroke(); q.restore(); q.strokeStyle = '#00000059'; q.lineWidth = .09; q.stroke();
  q.save(); q.clip(); q.fillStyle = world[3].slice(0, 7); q.globalAlpha = .93; q.fillRect(-1, -1, s.W + 2, s.H + 2); q.globalAlpha = 1; for (let i = 0; i < s.N; i++) if (!s.hole[i]) { const x = i % s.W, y = i / s.W | 0; q.beginPath(); q.roundRect(x + .035, y + .035, .93, .93, .17); q.fillStyle = (x + y) % 2 ? '#ffffff14' : '#ffffff20'; q.fill() }
  q.strokeStyle = '#00000066'; q.lineWidth = .2; q.filter = 'none'; outline(q, .24); q.stroke(); q.restore(); return p;
}
function wake() { if (asleep && gl) { asleep = false; last = performance.now(); requestAnimationFrame(frame) } }
const E = 1.5 / S; function put(n, x, y, w, h = w, rot = 0, c = RGB[6], a = 1, add = 0, flash = 0, gleam = 9, power = 0, mirror = false) {
  const k = N[n], u = k % COLS / COLS, v = (k / COLS | 0) / ROWS, u0 = u + E / COLS, u1 = u + (1 - E) / COLS; gl.quad(mirror ? u1 : u0, v + E / ROWS, mirror ? u0 : u1, v + (1 - E) / ROWS, X + x * U, Y + y * U, w * U, h * U, rot, c[0], c[1], c[2], a, add, flash, gleam, power);
}
const light = (n, x, y, r, c, a, rot = 0) => put(n, x, y, r * 2, r * 2, rot, c, a, 1);
function gemAt(o, x, y, z, sx, sy, rot, a, flash, gleam, power) { // a fruit with what makes it special
  const n = SHEET[o.c], c = RGB[o.c], beat = Math.sin(T * 5 + o.id); if (!o.s) return put(n, x, y, z * sx, z * sy, rot, RGB[6], a, 0, flash, gleam, power);
  light('glow', x, y, .72 + .05 * beat, c, .55 * a); if (o.s === '*') { put('star', x, y, z * sx * 1.04, z * sy * 1.04, rot + T * .7, RGB[6], a, 0, flash, gleam, power); light('spark', x + .2, y - .22, .3 + .08 * beat, RGB[6], .9 * a, T); return }
  if (o.s === 'f') { const f = .84 + .2 * Math.sin(T * 13 + o.id); for (const m of [false, true]) put('wing', x + (m ? -.17 : .17) * f, y + .04, z * 1.02 * f * sx, z * 1.02 * sy, 0, RGB[6], a, 0, 0, 9, 0, m); put(n, x, y + .02 * beat, z * sx * .62, z * sy * .62, rot, RGB[6], a, 0, flash, gleam, power); return light('glow', x, y + .16, .34, [1, .95, .8], (.3 + .2 * beat) * a) }
  if (o.s === 'b') { put(n, x, y, z * sx * .76, z * sy * .76, rot, RGB[6], a, 0, flash + .12 + .12 * beat, gleam, power); return put('ring', x, y, z * sx * .97, z * sy * .97, T * .5, RGB[6], a, 0, flash, gleam, power) }
  const v = o.s === 'v', r = v ? Math.PI / 2 : 0, d = .335 + .03 * beat, dx = v ? 0 : d, dy = v ? d : 0; put(n, x, y, z * sx * .8, z * sy * .8, rot, RGB[6], a, 0, flash, gleam, power); put('beam', x, y, v ? .62 : .62, .5, r, RGB[6], a * (.52 + .2 * beat), 1); for (const q of [1, -1]) put('arrow', x + dx * q, y + dy * q, z * .8, z * .8, r + (q < 0 ? Math.PI : 0), RGB[6], a, 0, flash);
}
function pieceAt(o, x, y, sx = 1, sy = 1, rot = 0, a = 1, flash = 0) {
  const z = F, sweep = (T - first) % 4.6 * 2.6 - (x + y) * .16 - .6; if (o.k === GEM) { gemAt(o, x, y, z, sx, sy, rot, a, flash, sweep > -1.5 && sweep < 1.5 ? sweep : 9, .32); if (o.x2 !== undefined && !o.s) { const u = x + .27 * sx, v = y + .26 * sy; put('dot', u, v, .62 * sx, .62 * sy, 0, [.98, .99, 1], a * .95); put('wave', u, v, .68 * sx, .68 * sy, 0, RGB[o.x2], a); put(SHEET[o.x2], u, v, .46 * sx, .46 * sy, 0, RGB[6], a) } return }
  if (o.k === TREASURE) { light('glow', x, y, .75, RGB[2], .4 * a); return put(o.c ? 'honey' : 'jam', x, y, z * sx * .97, z * sy * .97, rot, RGB[6], a, 0, flash, sweep, .7) } if (o.k === ROCK) return put('rock' + Math.max(1, o.hp), x, y, z * sx, z * sy, rot, RGB[6], a, 0, flash);
  if (o.k === DARK) { const b = Math.sin(T * 2.1 + o.id * 1.7), nap = (T * .9 + o.id * .37) % 3.4 < .13; light('glow', x, y, .7, [.8, .5, .3], .22 * a); return put(nap ? 'dark2' : 'dark1', x, y - .012 * b, z * sx * (1 + .025 * b), z * sy * (1 - .03 * b), rot + .03 * Math.sin(T * 1.3 + o.id), RGB[6], a, 0, flash) }
  if (o.k === BOX) { put('box', x, y, z * sx, z * sy, rot, RGB[6], a, 0, flash); return put(SHEET[o.c], x, y, .66 * sx, .66 * sy, rot, RGB[6], a, 0, flash) }
  if (o.k === 'bee') { const b = Math.sin(T * 30) * .05; return put('bee', x, y + b, z * sx * .8, z * sy * .8, rot + b, RGB[6], a) } if (o.k === HIVE) { put('hive', x, y, z * sx, z * sy, rot, RGB[6], a, 0, flash); const q = T * 1.6 + o.id; return put('bee', x + Math.cos(q) * .33, y - .02 + Math.sin(q * 2) * .16, .4, .4, .15 * Math.sin(q * 3), RGB[6], a, 0, 0, 9, 0, Math.sin(q) > 0) }
  if (o.k === HOG) { const b = Math.sin(T * 2.4 + o.id); return put(o.hp > 1 ? 'hog1' : 'hog2', x, y, z * sx * (1 + .015 * b), z * sy * (1 - .02 * b), rot + (o.go ? .14 * Math.sin(T * 26) : .03 * b), RGB[6], a, 0, flash) }
  if (o.k === MELON) return put(o.hp > 2 ? 'melon1' : 'melon2', x, y, z * sx * 2, z * sy * 2, rot, RGB[6], a, 0, flash, sweep > -1.5 && sweep < 1.5 ? sweep : 9, .3); if (o.k === COCOON) return put(o.hp > 1 ? 'cocoon1' : 'cocoon2', x, y, z * sx, z * sy, rot + .07 * Math.sin(T * 1.8 + o.id), RGB[6], a, 0, flash);
  const lit = lamps.has(o.i); put(lit ? 'lamp2' : 'lamp1', x, y, z * sx * .96, z * sy * .96, rot, RGB[6], a, 0, flash);
}
function frame() {
  const now_ = performance.now(); let dt = Math.min(.05, (now_ - last) / 1000); last = now_; if (paused || !s) { asleep = true; if (s) return; gl.begin(); gl.end(); return } if (finale) dt *= Math.min(2.4, 1 + Math.max(0, T - finale - 2) * .12); T += dt;
  for (let i = 0; i < fx.length; i++) if (fx[i].k === 'do' && T >= fx[i].t) { const f = fx[i].f; fx.splice(i--, 1); f() } const due = waits.filter(w => T >= w.t); if (due.length) { waits = waits.filter(w => T < w.t); due.forEach(w => w.ok()) }
  shake *= Math.exp(-dt * 9); if (shake < .004) shake = 0; gl.shift(rand(-1, 1) * shake * U, rand(-1, 1) * shake * U); gl.begin();
  for (let i = 0; i < s.N; i++) if (slabs[i]) { const [x, y] = xy(i); put('slab' + slabs[i], x, y, F * .99) }
  if (picked >= 0 && s.P[picked]) { const [x, y] = xy(picked); light('glow', x, y, .95, [1, .95, .7], .8); put('wave', x, y, 1.25, 1.25, 0, [1, .95, .75], .6 + .3 * Math.sin(T * 7), 1) } let moving = false;
  const top = [], where = o => { // the place of a piece now; what it does there
    let x = o.x, y = o.y, sx = 1, sy = 1, rot = 0, a = 1;
    if (o.drop) { const d = o.drop, b = beats(T - d.t), q = b - d.at, n = d.p.length - 1; if (q >= n) { [x, y] = d.p[n]; o.drop = null; o.land = T; o.wait = false } else if (q <= 0) { [x, y] = d.p[0]; if (d.born) a = 0 } else { const k = Math.floor(q), f = q - k; x = d.p[k][0] + (d.p[k + 1][0] - d.p[k][0]) * f; y = d.p[k][1] + (d.p[k + 1][1] - d.p[k][1]) * f; if (d.born && !k) a = clamp(f * 2 - .8) } sy = 1.05; sx = .97; moving = true; o.x = x; o.y = y }
    else if (o.go) { const g = o.go, p = (T - g.t) / g.len; if (p >= 1) { o.go = null; x = g.back ? g.x0 : g.x1; y = g.back ? g.y0 : g.y1 } else { const e = g.back ? Math.sin(clamp(p) * Math.PI) * .8 : ease(p); x = g.x0 + (g.x1 - g.x0) * e; y = g.y0 + (g.y1 - g.y0) * e; if (g.mid) { const m = Math.sin(clamp(p) * Math.PI) * .75; x += (g.mid[0] - x) * m; y += (g.mid[1] - y) * m; rot = ease(p) * 6.28 } if (g.top) { sx = sy = 1 + .12 * Math.sin(clamp(p) * Math.PI) } } moving = true; o.x = x; o.y = y }
    if (o.land) { const p = (T - o.land) / .24; if (p < 1) { const w = Math.sin(p * Math.PI * 1.5) * (1 - p) * .16; sy *= 1 - w; sx *= 1 + w * .8; y += w * .4; moving = true } else o.land = 0 }
    const b = (T - o.born) / .3; if (b < 1) { moving = true; const k = pop(b); sx *= k; sy *= k; if (b <= 0) a = 0 } if (o.kick) { const p = (T - o.kick) / .34; if (p < 1) { moving = true; rot += Math.sin(p * 22) * .16 * (1 - p); const k = 1 + Math.sin(p * Math.PI) * .14; sx *= k; sy *= k } else o.kick = 0 } return {x, y, sx, sy, rot, a};
  };
  for (const o of V.values()) { const w = where(o); if (w.a <= 0) continue; if (tip && (tip[0] === o.i || tip[1] === o.i)) { const [x, y] = xy(tip[tip[0] === o.i ? 1 : 0]), k = Math.max(0, Math.sin((T - tip.t) * 5)) * .16; w.x += (x - w.x) * k; w.y += (y - w.y) * k; light('glow', w.x, w.y, .85, [1, 1, .85], k * 4) } if (picked === o.i) w.sx = w.sy = 1.06 + .03 * Math.sin(T * 8); const big = o.k === MELON ? 2 : 1; put('shadow', w.x + .03, w.y + .1, 1.02 * big * w.sx, .98 * big * w.sy, 0, RGB[6], .5 * w.a); if (o.go?.top) top.push([o, w]); else pieceAt(o, w.x, w.y, w.sx, w.sy, w.rot, w.a) }
  for (const [o, w] of top) pieceAt(o, w.x, w.y, w.sx, w.sy, w.rot, w.a);
  for (let i = 0; i < s.N; i++) if (ice[i]) { const [x, y] = xy(i), g = (T - first) % 4.6 * 2.6 - (x + y) * .16 - .6; put('ice' + ice[i], x, y, F, F, 0, RGB[6], 1, 0, 0, g, .8) }
  for (const [i, t] of lamps) { const [x, y] = xy(i), k = ease((T - t) * 3); light('glow', x, y - .05, (1.55 + .08 * Math.sin(T * 6 + i) + .05 * Math.sin(T * 13 + i)) * k, [1, .68, .26], .6 * k) }
  effects(dt); gl.end();
  const calm = !busy && !moving && !fx.length && !bits.length && !flying.length; if (calm && !over && !target) { const idle = T - touched; if (!tip && idle > (!ch && lv < 3 ? 2.6 : 7)) { const l = moves(s); if (l.length) { tip = l.map(m => ({m, v: rate(s, m)})).sort((a, b) => b.v - a.v)[0].m.slice(); tip.t = T } } }
  if (calm && T - touched > 24) { asleep = true; return } requestAnimationFrame(frame); // after a while without a touch nothing is drawn any more
}
function effects(dt) {
  fx = fx.filter(f => {
    const p = (T - f.t) / f.len; if (f.k === 'do') return true; if (p >= 1) return false; if (p < 0) { if (f.k === 'gone') pieceAt(f.o, f.o.x, f.o.y); return true } const {x, y, c} = f, q = 1 - p;
    if (f.k === 'gone') { const o = f.o; if (o.go) { const e = ease((T - o.go.t) / o.go.len); pieceAt(o, o.go.x0 + (o.go.x1 - o.go.x0) * e, o.go.y0 + (o.go.y1 - o.go.y0) * e, q, q, 0, 1, .4) } else { const z = p < .3 ? 1 + p * .5 : 1.15 * (1 - (p - .3) / .7); pieceAt(o, o.x, o.y, z, z, p * .4, 1, clamp(p * 1.5) * .8) } }
    else if (f.k === 'puff') { light('glow', x, y, .5 + p * .75, c, .95 * q); light('wave', x, y, .25 + ease(p) * .5, c, .5 * q) } else if (f.k === 'wave') { light('wave', x, y, .2 + f.r * (1 - q * q), c, q); light('glow', x, y, f.r * .9, c, .7 * q * q) }
    else if (f.k === 'beam') { const reach = clamp(p * 2.6) , L = Math.max(s.W, s.H) * reach, w = (q > .3 ? 1 : q / .3), W = f.v ? 0 : s.W, a = f.v ? Math.max(0, y - L) : Math.max(0, x - L), b = f.v ? Math.min(s.H, y + L) : Math.min(s.W, x + L), m = (a + b) / 2, r = f.v ? Math.PI / 2 : 0; for (const [h, col, k] of [[1.35, c, .85], [.5, RGB[6], .9]]) put('beam', f.v ? x : m, f.v ? m : y, b - a, h * w, r, col, k, 1); if (reach < 1) for (const e of [a, b]) { const ex = f.v ? x : e, ey = f.v ? e : y; light('spark', ex, ey, .75, RGB[6], .9, T * 5); light('glow', ex, ey, .8, c, .7); if (Math.random() < dt * 60) spark(ex, ey, {c, vx: rand(-1.5, 1.5), vy: rand(-1.5, 1.5), r: rand(.2, .4), life: .4}) } light('glow', x, y, .9 * q, RGB[6], q * .6) }
    else if (f.k === 'boom') { const e = 1 - q ** 3; light('glow', x, y, f.r * (.5 + .8 * e), c, q * 1.0); light('glow', x, y, f.r * .7 * q, [1, .95, .8], q); light('wave', x, y, f.r * 1.05 * e, RGB[6], q * .9); light('wave', x, y, f.r * .8 * e, c, q) }
    else if (f.k === 'fire') { const e = ease(p), dx = f.x1 - x, dy = f.y1 - y, w = Math.sin(e * Math.PI) * f.bend, l = Math.hypot(dx, dy) || 1, px = x + dx * e - dy / l * w, py = y + dy * e + dx / l * w; f.px = px; f.py = py; light('glow', px, py, .9, [1, .92, .5], .9); const o = {k: GEM, id: 1, c: Math.max(0, RGB.indexOf(f.c)), s: 'f'}; pieceAt(o, px, py, 1.1 + .25 * Math.sin(e * Math.PI), 1.1 + .25 * Math.sin(e * Math.PI), dx * .04); if (Math.random() < dt * 70) spark(px + rand(-.1, .1), py + .1, {c: Math.random() < .5 ? [1, .92, .5] : f.c, vy: rand(.2, .9), r: rand(.16, .38), life: rand(.35, .7)}) }
    else if (f.k === 'star') { const t = T - f.t; light('glow', x, y, 1.7, [1, 1, 1], .8 * q); put('star', x, y, F * (1.15 + .15 * Math.sin(t * 20)), F * (1.15 + .15 * Math.sin(t * 20)), t * 9, RGB[6], clamp(q * 3), 0, .25); for (const [a, b, d] of f.cells) { const u = (t - Math.max(0, d - .25)) / .3; if (u < 0 || u > 1.2) continue; bolt(x, y, a, b, clamp(u * 3), f.c, clamp((1.2 - u) * 2)); light('glow', a, b, .7, f.c, clamp((1.2 - u) * 2)) } }
    else if (f.k === 'hammer') { const a = -1.1 + 1.5 * p * p; put('hammer', x + .35 - .1 * p, y - .35 + .1 * p, 1.7, 1.7, a + .5, RGB[6], 1) } return true;
  });
  bits = bits.filter(b => { const p = (T - b.t) / b.life; if (p >= 1) return false; if (p < 0) return true; b.vy += b.g * dt; if (b.drag) { const k = Math.exp(-b.drag * dt); b.vx *= k; b.vy *= k } b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; const z = b.n === 'spark' ? Math.sin(clamp(p * 1.15 + .12) * Math.PI) : b.n === 'smoke' ? .6 + p * .7 : 1 - p * p * .7; put(b.n, b.x, b.y, b.r * 2 * z, b.r * 2 * z, b.a, b.c, b.n === 'smoke' ? 1 - p : clamp((1 - p) * 3), b.add); return true });
  flying = flying.filter(f => { const p = (T - f.t) / f.len; if (p < 0) { pieceAt(f.o, f.x0, f.y0); return true } if (p >= 1) { goal(f.k); sound.got(); light('spark', f.x1, f.y1, .8, RGB[6], 1); return false } const e = p * p * (2.2 - 1.2 * p), m = Math.sin(p * Math.PI) * f.bend, z = (1 + .3 * Math.sin(Math.min(1, p * 2) * Math.PI)) * f.size * (1 - e) + f.z * e, x = f.x0 + (f.x1 - f.x0) * e + m, y = f.y0 + (f.y1 - f.y0) * e; light('glow', x, y, .7 * z, RGB[f.o.c] || RGB[2], .5); pieceAt(f.o, x, y, z, z, f.o.k === GEM ? m * .4 : 0); if (Math.random() < dt * 30) spark(x, y, {c: RGB[f.o.c] || RGB[2], r: rand(.12, .28), life: .4}); return true });
}
function bolt(x0, y0, x1, y1, k, c, a) { let x = x0, y = y0; const n = 5, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1; for (let i = 1; i <= n; i++) { const e = i / n; if (e > k + .2) break; const j = i < n ? rand(-.22, .22) : 0, nx = x0 + dx * e - dy / l * j, ny = y0 + dy * e + dx / l * j, w = Math.hypot(nx - x, ny - y), r = Math.atan2(ny - y, nx - x); put('beam', (x + nx) / 2, (y + ny) / 2, w * 1.06, .55, r, c, a, 1); put('beam', (x + nx) / 2, (y + ny) / 2, w * 1.06, .22, r, RGB[6], a, 1); x = nx; y = ny } }

// for test.mjs and for trying things out
self.test = {seed: undefined, level: null, ready: (l, c) => !!s && !busy && kit.playing && self.test.level?.[0] === l && self.test.level?.[1] === !!c, busy: () => busy, over: () => over, state: () => show(s), need: () => s.need, moves: () => s.moves, spot: i => [X + (i % s.W + .5) * U, Y + ((i / s.W | 0) + .5) * U], best: () => moves(s).map(m => ({m, v: rate(s, m)})).sort((a, b) => b.v - a.v)[0]?.m, put(i, k) { const o = byPlace(i); s.P[i].s = o.s = k; if (k === '*') s.P[i].c = o.c = 6; wake() }, load(line, seed = 1) { asked++; begin(parse(line, seed)); full = s.moves; left = {...s.need}; showGoals(); count(); layout(); busy = false }, check() { const bad = []; s.P.forEach((p, i) => { if (p?.k === MELON && p.a !== i) return; const o = p && V.get(p.id); if (p && (!o || !p.s && o.x2 !== p.x || o.i !== i || o.c !== p.c || o.s !== p.s || o.hp !== p.hp)) bad.push(`${i}: ${JSON.stringify(p)} seen as ${JSON.stringify(o)}`) }); if (V.size !== s.P.filter((p, i) => p && (p.a ?? i) === i).length) bad.push('pieces ' + V.size); for (let i = 0; i < s.N; i++) if (ice[i] !== s.ice[i] || slabs[i] !== s.slab[i]) bad.push('layer ' + i); for (const k in left) if (left[k] !== Math.max(0, s.need[k])) bad.push(`${k}: ${left[k]} instead of ${s.need[k]}`); return bad }, air: () => fx.length + bits.length + flying.length, world(n) { world = WORLDS[n]; return picture(world[0]).then(p => { backdrop = p; ['bg', 'panel', 'btn', 'line', 'muted'].forEach((k, i) => document.documentElement.style.setProperty('--' + k, world[1][i])); layout() }) }};
