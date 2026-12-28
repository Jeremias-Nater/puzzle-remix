// Hexa Hive: put stacks on the comb, equal colours slide together, ten of a colour are cleared. The rules are in rules.js.
import {play, now, tone, buzz, calm, isDE} from './kit.js';
import {NEED, hard, parse, begin, copy, place, settle, deal, isFree, isOpen, bees, left, won, full, run, top, face} from './rules.js';
import {LEVELS} from './levels.js';

/* ---------- pictures ---------- */
const COLORS = [['#f0424c', '#b01f34'], ['#2e8df2', '#1759ae'], ['#16994a', '#0b6630'], ['#9152e6', '#5c2aa6'], ['#ff86c6', '#cc4c93'], ['#c4f03c', '#83ad12'], ['#1cc8c8', '#0d8489'], ['#41476f', '#23274a']];
const INK = '#4a240a', HONEY = '#f7a81b';
const BEE = `<g stroke="${INK}" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="17" cy="13" rx="8" ry="10" transform="rotate(-28 17 13)" fill="#fff"/><ellipse cx="31" cy="13" rx="8" ry="10" transform="rotate(28 31 13)" fill="#fff"/><ellipse cx="24" cy="29" rx="17" ry="14" fill="#ffcf2e"/><path d="M17 17q-4 12 0 24M31 17q4 12 0 24" fill="none" stroke-width="5"/><path d="M21.500 32q2.500 3 5 0" fill="none"/></g><circle cx="20.500" cy="27" r="2.200" fill="${INK}"/><circle cx="27.500" cy="27" r="2.200" fill="${INK}"/>`;
const svg = (body, box = '0 0 48 48') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="96" height="96">${body}</svg>`;
const HEX = 'M24 5l16 9.500v19L24 43 8 33.500v-19z';
const tileIcon = ([a, b]) => svg(`<path d="${HEX}" transform="translate(0 4)" fill="${b}" stroke="${b}" stroke-width="5" stroke-linejoin="round"/><path d="${HEX}" transform="translate(0 -2)" fill="${a}" stroke="${a}" stroke-width="5" stroke-linejoin="round"/>`);
const dropIcon = svg(`<path d="M24 4c8 11 14 17 14 25a14 14 0 0 1-28 0c0-8 6-14 14-25z" fill="${HONEY}" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/><path d="M17 29a7 7 0 0 0 5 7" fill="none" stroke="#ffe7a3" stroke-width="3.500" stroke-linecap="round"/>`);
const done = svg('<path d="M10 25l10 10 19-22" fill="none" stroke="#2f9c46" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>');
const FLOWER = `<g stroke="${INK}" stroke-width="2.500">${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="24" cy="12" rx="7.500" ry="9.500" transform="rotate(${a} 24 24)" fill="#ff9bd0"/>`).join('')}<circle cx="24" cy="24" r="7.500" fill="#ffcf2e"/></g>`;
const HAND = '<path d="M17 42c-3-5-8-11-9-14-1-3 2-5 5-2l4 4V9c0-5 7-5 7 0v12c1-3 6-3 6 1 1-3 6-2 6 1 2-2 5-1 5 2v9c0 4-2 6-3 9z" fill="#fff" stroke="#4a240a" stroke-width="2.500" stroke-linejoin="round"/>';
const picture = body => { const i = new Image(); i.onload = () => dirty(); i.src = 'data:image/svg+xml,' + encodeURIComponent(svg(body)); return i }, bee = picture(BEE), flower = picture(FLOWER), hand = picture(HAND);
const small = (x, y, c) => `<path d="M${x} ${y}l7 4v8l-7 4-7-4v-8z" fill="${c}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`;
const ICON = {
  clear: `<svg viewBox="0 0 48 48">${small(24, 31, '#ff86c6')}${small(24, 24, '#ff86c6')}${small(24, 17, '#ff86c6')}<path d="M12 10l24 26M36 10L12 36" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/></svg>`,
  move: `<svg viewBox="0 0 48 48">${small(12, 26, '#2e8df2')}${small(12, 20, '#2e8df2')}<path d="M36 20l7 4v8l-7 4-7-4v-8z" fill="none" stroke="#fff" stroke-width="2.500" stroke-dasharray="4 3"/><path d="M13 13q11-11 22 0M36 5v9h-9" fill="none" stroke="#ffd23f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  fresh: `<svg viewBox="0 0 48 48">${small(12, 16, '#f0424c')}${small(36, 16, '#16994a')}${small(24, 27, '#2e8df2')}<path d="M9 9a21 21 0 0 1 30 0M40 2v8h-8" fill="none" stroke="#ffd23f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

/* ---------- the kit ---------- */
const kit = play({
  id: 'hexa', name: {en: 'Hexa Hive', de: 'Hexa Hive'}, levels: LEVELS.length, hard, start, resize,
  powers: [
    {id: 'fresh', name: {en: 'Three new stacks', de: 'Drei neue Stapel'}, icon: ICON.fresh, price: 15},
    {id: 'move', name: {en: 'Move a stack', de: 'Stapel versetzen'}, icon: ICON.move, price: 20},
    {id: 'clear', name: {en: 'Take a stack away', de: 'Stapel wegnehmen'}, icon: ICON.clear, price: 30},
  ],
  power(id) { // false: nothing happened, so it costs nothing
    if (!L || over) return false; finish(); drop();
    if (id === 'fresh') { deal(L, s); look = copy(s); trayT = now(); dirty(); return true }
    if (!s.st.some(t => t)) return false;
    mode = id; taken = -1; kit.hint(id === 'clear' ? {en: 'Which stack should go?', de: 'Welcher Stapel soll weg?'} : {en: 'Which stack do you want to move?', de: 'Welchen Stapel willst du versetzen?'}); dirty();
    return new Promise(ok => answer = ok);
  },
  cancel: () => endMode(false),
  revive: {name: {en: 'Clear 3 stacks', de: '3 Stapel wegräumen'}, price: 40, go() {
    const far = s.st.map((t, i) => [colours(t) * 10 + t.length, i]).filter(x => s.st[x[1]]).sort((a, b) => b[0] - a[0]).slice(0, 3);
    for (const [, i] of far) puff(i, s.st[i]), s.st[i] = '', s.seal[i] = false; over = false; look = copy(s); dirty();
  }},
});
const colours = t => [...t].filter((c, i) => c !== t[i - 1]).length;
function endMode(ok) { if (!mode) return; mode = ''; taken = -1; kit.hint(''); const f = answer; answer = null; f?.(ok); dirty() }

/* ---------- the level ---------- */
// s is the truth, look is what the screen shows; `todo` leads from one to the other. A move of the player counts at once
let L = null, lv = 0, s = null, look = null, moves = 0, over = false, todo = [], act = null, trayT = 0;
let mode = '', taken = -1, answer = null; // a power-up that waits for a stack; the stack that is being moved
let held = -1, drag = null; // the chosen stack of the tray; where the finger is
let bits = [], fliers = [], words = [], back = null, chain = 0, clears = 0, chips = [];
const paint = c => COLORS[(c.charCodeAt(0) - 97 + lv * 3) % 8]; // other colours in every level
function start(l) {
  lv = l; L = parse(LEVELS[l]); s = begin(L); look = copy(s); moves = 0; over = false; todo = []; act = null; mode = ''; taken = -1; answer = null; drop(); bits = []; fliers = []; words = []; back = null; trayT = now();
  kit.slot.innerHTML = '<div id="goals"></div>'; const box = kit.slot.firstChild;
  chips = [...Object.keys(L.goals).map(k => [k, k === 'n' ? dropIcon : k === 'z' ? svg(FLOWER) : tileIcon(paint(k))]), ...(bees(s) ? [['bee', svg(BEE)]] : [])].map(([k, icon]) => { const e = document.createElement('div'); e.innerHTML = icon + (k === 'n' ? '<i><u></u><b></b></i>' : '<b></b>'); box.append(e); return {k, e, n: -1} });
  goals(); teach();
}
const open = k => k === 'bee' ? bees(look) : left(L, look, k);
function goals() {
  for (const c of chips) {
    const n = open(c.k); if (n === c.n) continue;
    if (c.n >= 0) { c.e.className = ''; void c.e.offsetWidth; c.e.className = 'bump' }
    c.n = n; if (c.k === 'n') { const all = L.goals.n; c.e.querySelector('u').style.width = 100 * (1 - n / all) + '%'; c.e.querySelector('b').textContent = Math.min(all, look.cleared) + '/' + all } else if (n) c.e.lastChild.textContent = n; else { c.e.lastChild.remove(); c.e.insertAdjacentHTML('beforeend', done) }
  }
}
const TEACH = {
  0: () => !moves ? held < 0 ? {en: 'Drag a stack onto the comb.', de: 'Zieh einen Stapel auf die Wabe.'} : {en: 'Put it on a free cell.', de: 'Setz ihn auf ein freies Feld.'} : {en: 'Put equal colours side by side. Ten of a colour turn into honey.', de: 'Setz gleiche Farben nebeneinander. Zehn einer Farbe werden zu Honig.'},
  1: () => !moves && {en: 'Collect as much honey as shown at the top.', de: 'Sammle so viel Honig, wie oben steht.'},
  2: () => !moves && {en: 'Only the colour on top counts.', de: 'Nur die oberste Farbe zählt.'},
  3: () => !moves && {en: 'Clear ten next to the bee to set it free.', de: 'Räume zehn neben der Biene ab, dann ist sie frei.'},
  5: () => !moves && {en: 'Here you need these two colours.', de: 'Hier brauchst du diese zwei Farben.'},
};
const first = (c, k = 4) => LEVELS.findIndex(x => x.split('|')[k].match(c)), LOCKED = first('L'), THICK = first('2');
TEACH[first('f')] = () => !moves && {en: 'Every clear next to a flower gives pollen.', de: 'Jedes Abräumen neben einer Blume gibt Blütenstaub.'};
TEACH[first('w')] = () => !moves && {en: 'Clear ten next to a sealed stack to open it.', de: 'Räume zehn neben einem versiegelten Stapel ab, dann geht er auf.'};
TEACH[first(/\?/, 2)] = () => !moves && {en: 'Here you only see the top colour of a stack.', de: 'Hier siehst du nur die oberste Farbe eines Stapels.'};
TEACH[first(/[A-H]/)] = () => !moves && {en: 'This bee wants its own colour cleared next to it.', de: 'Diese Biene will, dass du neben ihr ihre Farbe abräumst.'};
TEACH[first('m')] = () => !moves && {en: 'Equal colours always slide onto the cell with the arrows.', de: 'Gleiche Farben rutschen immer auf das Feld mit den Pfeilen.'};
TEACH[first('d')] = () => !moves && {en: 'Honey made on the golden cell counts double.', de: 'Honig auf dem goldenen Feld zählt doppelt.'};
TEACH[LOCKED] = () => !moves && {en: 'The closed cell opens after that much honey.', de: 'Das geschlossene Feld geht nach so viel Honig auf.'};
TEACH[THICK] = () => !moves && {en: 'Thick wax needs two clears next to it.', de: 'Dickes Wachs braucht zweimal Abräumen daneben.'};
let taught = '';
function teach() { const t = !over && TEACH[lv]?.() || '', key = t.en || ''; if (key !== taught || !moves) { taught = key; kit.hint(t); layout() } dirty() } // the hint takes room
function drop() { held = -1; drag = null }

function put(slot, i, from) {
  finish(); drop(); back = null; const steps = [], was = s.drawn; look = copy(s); moves++; place(L, s, slot, i, steps); steps[0].at0 = from; todo = steps; chain = clears = 0;
  look.tray = s.tray.slice(); if (s.drawn > was) trayT = now(); buzz(8); check(); teach();
}
function check() { if (won(L, s)) over = 'won'; else if (full(L, s)) over = 'full'; if (calm) finish(); dirty() }
// shows the end of everything that is still moving
function finish() { while (act || todo.length) { if (!act) act = {...todo.shift(), t: 0}; land(act); act = null } }
function shown() { // the screen has caught up
  look = copy(s);
  if (over === 'won') { const par = L.way.length; over = 'told'; kit.win(moves <= par * 1.3 + 2 ? 3 : moves <= par * 1.7 + 4 ? 2 : 1) }
  if (over === 'full') { over = 'told'; kit.lose({en: 'No room left', de: 'Kein Platz mehr'}, {en: 'Every cell is taken.', de: 'Alle Felder sind belegt.'}) }
}

/* ---------- where everything is ---------- */
let g = null, W = 0, H = 0, R = 30, spots = [], slots = []; // R: a cell from its middle to a corner
const SQ = .8, W3 = Math.sqrt(3), TH = .2; // seen from the front: lower rows; how thick a tile is
function resize() { g = kit.fit2d(); W = innerWidth; H = innerHeight; layout(); dirty() }
function layout() {
  if (!g || !L) return;
  const a = kit.area(), xs = L.cells.map(c => c.x), ys = L.cells.map(c => c.y), x0 = Math.min(...xs), x1 = Math.max(...xs), rows = Math.max(...ys), above = 1.25, tray = 3.1;
  if (H <= 520 && W >= 600) { // a phone held sideways: the comb has the whole height on the left, the tray is above the buttons
    const w = (x1 - x0 + 2) * W3 / 2 + .1, h = rows * 1.5 * SQ + 2 * SQ + above, room = H - a.y - 12, right = Math.min(360, W * .46); R = Math.min(52, (W - right - 30) / w, room / h, right / 8.9, a.h / 2.9);
    const mid = 12 + (W - right - 24) / 2, y = a.y + (room - h * R) / 2, step = Math.min(right / 3, R * 3.2); spots = L.cells.map(c => [mid + (c.x - (x0 + x1) / 2) * W3 / 2 * R, y + (above + SQ + c.y * 1.5 * SQ) * R]);
    slots = [-1, 0, 1].map(k => [W - 12 - right / 2 + k * step, a.y + a.h / 2 + R * .9]); return sprites.clear();
  }
  const wide = (x1 - x0 + 2) * W3 / 2 + .1, tall = rows * 1.5 * SQ + 2 * SQ + above, below = Math.min(a.w / wide, a.h / (tall + tray)), beside = Math.min(a.w / (wide + 9), a.h / Math.max(tall, tray)), side = beside > below; // on a wide screen the tray stands next to the comb
  R = Math.min(52, Math.max(below, beside));
  const high = (side ? Math.max(tall, tray) : tall + tray) * R, y = a.y + Math.max(0, (a.h - high) * .5), mid = a.x + a.w / 2 - (side ? 4.5 * R : 0);
  spots = L.cells.map(c => [mid + (c.x - (x0 + x1) / 2) * W3 / 2 * R, y + (above + SQ + c.y * 1.5 * SQ) * R]);
  const step = Math.min(a.w / 3, R * 2.9), tx = side ? mid + (wide / 2 + 4.5) * R : mid; slots = [-1, 0, 1].map(k => [tx + k * step, side ? y + high / 2 + R : Math.min(a.y + a.h - R * SQ - 4, y + high + (a.h - high) * .2 - R * SQ)]);
  sprites.clear();
}
const thick = n => Math.min(TH, 1.9 / n) * R;
function nearest(x, y, ok, reach = 1.15) { let b = -1, bd = R * reach; spots.forEach(([sx, sy], i) => { const d = Math.hypot(x - sx, (y - sy) / SQ); if (d < bd && ok(i)) { bd = d; b = i } }); return b }
// a stack is tapped anywhere on its height, the front one first
function stackAt(x, y) { let b = -1; spots.forEach(([sx, sy], i) => { const n = s.st[i].length; if (n && Math.abs(x - sx) < R * .87 && y < sy + R * SQ && y > sy - n * thick(n) - R * SQ && (b < 0 || sy >= spots[b][1])) b = i }); return b }
const target = () => drag?.moved ? nearest(drag.x, drag.y - LIFT * R, i => isFree(L, s, i)) : -1, LIFT = 1.5; // the stack hangs above the finger

/* ---------- the finger ---------- */
kit.canvas.addEventListener('pointerdown', e => {
  if (e.button || !kit.playing || over || !L || drag) return; const x = e.clientX, y = e.clientY;
  if (mode) {
    finish(); if (!mode) return;
    if (mode === 'clear') { const i = stackAt(x, y); if (i < 0) return; puff(i, s.st[i]); s.st[i] = ''; s.seal[i] = false; look = copy(s); sfx('pop'); return endMode(true) }
    if (taken < 0) { const i = stackAt(x, y); if (i < 0 || s.seal[i]) return sfx('no'); taken = i; sfx('up'); kit.hint({en: 'And where to?', de: 'Und wohin?'}); return dirty() }
    const to = nearest(x, y, i => isFree(L, s, i)); if (to < 0) { const i = stackAt(x, y); if (i >= 0 && !s.seal[i]) { taken = i === taken ? -1 : i; sfx('up'); dirty() } return }
    const steps = []; look.st[taken] = ''; const t = s.st[taken]; s.st[taken] = ''; s.st[to] = t; steps.push({k: 'place', to, stack: t}); settle(L, s, to, steps); todo = steps; chain = clears = 0; endMode(true); return check();
  }
  const k = slots.findIndex(([sx, sy]) => Math.abs(x - sx) < R * 1.35 && y > sy - R * 2.6 && y < sy + R * 1.5);
  if (k >= 0 && s.tray[k]) { back = null; drag = {id: e.pointerId, x, y, x0: x, y0: y, sx: slots[k][0], sy: slots[k][1] - R * .4, was: held === k}; try { kit.canvas.setPointerCapture(e.pointerId) } catch (e) {} held = k; sfx('up'); return teach() }
  if (held >= 0) { const i = nearest(x, y, i => isFree(L, s, i)); if (i >= 0) put(held, i); else { sfx('no'); drop(); teach() } }
});
kit.canvas.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; drag.x = e.clientX; drag.y = e.clientY; if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > 9) drag.moved = true; dirty() });
kit.canvas.addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.id) return; const i = target(), was = drag;
  if (!kit.playing || over) return drop(); if (i >= 0) return put(held, i, [was.sx, was.sy]);
  if (was.moved && !calm) back = {k: held, x: was.sx, y: was.sy, t: now()}; drag = null; if (was.moved || was.was) { held = -1; sfx('down') } teach();
});
kit.canvas.addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) { drop(); dirty() } });

/* ---------- what happens, step by step ---------- */
const FLY = 270, GAP = 52, POP = 36, quick = () => Math.max(.55, 1 - chain * .05); // long chains get faster
const length = a => a.k === 'place' ? 130 : a.k === 'move' ? (FLY + (a.n - 1) * GAP) * a.q : (190 + a.n * POP) * a.q;
function land(a) { // look after the step
  if (a.k === 'place') look.st[a.to] = a.stack;
  if (a.k === 'move') { look.st[a.from] = look.st[a.from].slice(0, -a.n); look.st[a.to] += a.c.repeat(a.n) }
  if (a.k === 'clear') {
    const was = look.cleared; look.st[a.at] = look.st[a.at].slice(0, -a.n); look.cleared += a.count; look.got[a.c] = (look.got[a.c] || 0) + a.count;
    for (const j of a.wax) { look.wax[j]--; crumbs(j); if (!look.wax[j]) free(j) }
    for (const j of a.seal) { look.seal[j] = false; crumbs(j) } if (a.pollen.length) { look.got.z = (look.got.z || 0) + a.pollen.length; for (const j of a.pollen) { sfx('bee'); if (!calm) for (let m = 0; m < 6; m++) bits.push({x: spots[j][0] + (Math.random() - .5) * R, y: spots[j][1] + (Math.random() - .5) * R * .6, drop: 1, t: now() + m * 40, r: R * .13, to: spotOf('z'), c: '#ffcf2e'}) } }
    L.lock.forEach((n, i) => { if (n > was && n <= look.cleared) crumbs(i) }); goals();
  }
}
function advance(n) {
  if (act && n - act.t >= length(act)) { land(act); if (act.k === 'clear') buzz([10, 30, 20]); act = null; chain++; if (!todo.length) shown() }
  if (!act && todo.length) { act = {...todo.shift(), t: n, q: quick(), told: 0}; if (act.k === 'place') sfx('down'); if (act.k === 'clear') praise(act, n) }
  else if (!act && over && over !== 'told') shown();
}
// the number that was cleared, and a word when one move clears more than once
const WORDS = isDE ? ['Süss!', 'Klasse!', 'Wahnsinn!', 'Unglaublich!'] : ['Sweet!', 'Great!', 'Amazing!', 'Unbelievable!'];
function praise(a, t) {
  clears++; if (calm) return; const [x, y] = spots[a.at];
  words.push({x, y: y - look.st[a.at].length * thick(look.st[a.at].length) - R * .7, t, size: R * .8, text: '+' + a.count, c: a.c});
  if (clears > 1 || a.n >= 15) words.push({x: W / 2, y: Math.min(...spots.map(p => p[1])) - R * .7, t, size: Math.min(R * 1.2, 44), text: WORDS[Math.min(3, clears > 1 ? clears - 2 : 0)], big: 1});
}
function crumbs(i) { if (calm) return; const [x, y] = spots[i]; for (let k = 0; k < 9; k++) { const a = Math.random() * 6.3, v = R * (1.5 + Math.random() * 3); bits.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - R * 3, r: R * (.08 + Math.random() * .1), c: '#fff0c2', t: now()}) } }
function puff(i, stack) { if (calm) return; const [x, y] = spots[i], th = thick(stack.length); [...stack].forEach((c, k) => { for (let m = 0; m < 2; m++) bits.push({x: x + (Math.random() - .5) * R, y: y - k * th, vx: (Math.random() - .5) * R * 6, vy: -R * (1 + Math.random() * 4), r: R * (.1 + Math.random() * .1), c: paint(c)[0], t: now()}) }) }
function free(i) { sfx('bee'); if (!calm) fliers.push({i, t: now()}) } // the bee flies up to its counter
const spotOf = k => { const c = chips.find(c => c.k === k); if (!c) return [W / 2, 0]; const b = c.e.getBoundingClientRect(); return [b.x + 22, b.y + b.height / 2] };

/* ---------- drawing ---------- */
const sprites = new Map(), DPR = () => Math.min(3, devicePixelRatio || 1);
function hex(c, x, y, r) { // rounded, pointing up
  const p = [0, 1, 2, 3, 4, 5].map(i => [x + Math.sin(i * Math.PI / 3) * r, y - Math.cos(i * Math.PI / 3) * r * SQ]), m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  c.beginPath(); c.moveTo(...m(p[5], p[0])); for (let i = 0; i < 6; i++) c.arcTo(...p[i], ...m(p[i], p[(i + 1) % 6]), r * .24); c.closePath();
}
function tile(c) { // one tile as a picture, middle of its upper side at (R, R)
  let p = sprites.get(c); if (p) return p; const k = DPR(), [a, b] = c === '?' ? ['#c2a27c', '#8f6f4c'] : paint(c), th = TH * R; p = document.createElement('canvas'); p.width = p.height = Math.ceil(2.3 * R * k); const q = p.getContext('2d'); q.scale(k, k);
  q.fillStyle = b; for (let d = th; d > 0; d -= .5) { hex(q, R, R + d, R * .9); q.fill() }
  q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(255,255,255,.1)'; q.fillRect(R, 0, 2 * R, 3 * R); q.globalCompositeOperation = 'source-over';
  q.strokeStyle = 'rgba(0,0,0,.2)'; q.lineWidth = R * .035; hex(q, R, R + th, R * .9); q.stroke();
  hex(q, R, R, R * .9); q.fillStyle = a; q.fill(); hex(q, R, R, R * .87); q.strokeStyle = 'rgba(255,255,255,.4)'; q.lineWidth = R * .05; q.stroke();
  hex(q, R, R, R * .56); q.fillStyle = 'rgba(255,255,255,.17)'; q.fill();
  sprites.set(c, p); return p;
}
const drawTile = (c, x, y, z = 1) => { const w = 2.3 * R * z; g.drawImage(tile(c), x - R * z, y - R * z, w, w) };
function text(t, x, y, size, color) { g.font = `700 ${size}px Fredoka,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t, x, y) }
const masked = (t, n = run(t)) => L.hidden && n < t.length ? '?'.repeat(t.length - n) + t.slice(t.length - n) : t; // only the top colour shows
function drawStack(t, x, y, {count = true, glow = false, sealed = false} = {}) { // x, y: the middle of the cell
  const n = t.length; if (!n) return; const th = thick(n);
  g.fillStyle = 'rgba(110,55,5,.22)'; hex(g, x, y + R * .1, R * .97); g.fill();
  const m = masked(t); for (let i = 0; i < n; i++) drawTile(m[i], x, y - (i + 1) * th);
  if (sealed) { // wax runs down over it
    const z = y - n * th; g.fillStyle = '#e3c284'; hex(g, x, z + R * .06, R * .94); g.fill(); g.fillStyle = '#fff0c2'; for (const [d, l] of [[-.62, .7], [-.25, .45], [.12, .85], [.5, .5]]) { g.beginPath(); g.roundRect(x + d * R - R * .13, z, R * .3, R * (.45 + l * .6), R * .15); g.fill() }
    hex(g, x, z - R * .06, R * .94); g.fill(); hex(g, x, z - R * .06, R * .7); g.strokeStyle = '#ecd196'; g.lineWidth = R * .07; g.stroke(); hex(g, x, z - R * .06, R * .36); g.fillStyle = paint(top(t))[0]; g.fill(); return;
  }
  if (glow) { hex(g, x, y - n * th, R * .9); g.strokeStyle = '#fff'; g.lineWidth = R * .12; g.stroke() }
  if (count) { const c = paint(top(t)); text(run(t), x, y - n * th + R * .03, R * .62, c[0] === '#c4f03c' ? INK : '#fff') }
}
function drawCell(i) {
  const [x, y] = spots[i], w = look.wax[i], lock = L.lock[i] > look.cleared;
  hex(g, x, y + R * .13, R * .96); g.fillStyle = '#d48a22'; g.fill(); hex(g, x, y, R * .96); g.fillStyle = lock ? '#c98429' : '#f5b944'; g.fill();
  if (lock) { hex(g, x, y, R * .74); g.fillStyle = '#a9651a'; g.fill(); g.beginPath(); g.moveTo(x, y - R * .62); g.bezierCurveTo(x + R * .2, y - R * .36, x + R * .24, y - R * .28, x + R * .24, y - R * .16); g.arc(x, y - R * .16, R * .24, 0, Math.PI); g.bezierCurveTo(x - R * .24, y - R * .28, x - R * .2, y - R * .36, x, y - R * .62); g.fillStyle = '#ffd04a'; g.fill(); text(L.lock[i] - look.cleared, x, y + R * .33, R * .46, '#fff'); return }
  const kind = L.cells[i].c; if (kind === 'm' || kind === 'd') return special(kind, x, y);
  if (!w) { hex(g, x, y + R * .04, R * .78); const f = kind === 'f'; g.fillStyle = f ? '#8ac44b' : '#e9a52f'; g.fill(); if (f && flower.complete) g.drawImage(flower, x - R * .62, y - R * .68, R * 1.24, R * 1.24); return }
  for (let k = 0; k < w; k++) { const d = k * R * .24; hex(g, x, y - d + R * .04, R * .93); g.fillStyle = '#d9b676'; g.fill(); hex(g, x, y - d - R * .14, R * .93); g.fillStyle = '#fff0c2'; g.fill(); hex(g, x, y - d - R * .14, R * .76); g.strokeStyle = '#ecd196'; g.lineWidth = R * .07; g.stroke() }
  if (L.want[i]) { const [a, b] = paint(L.want[i]); hex(g, x, y - R * .14, R * .84); g.strokeStyle = b; g.lineWidth = R * .2; g.stroke(); g.strokeStyle = a; g.lineWidth = R * .13; g.stroke() } // its colour
  if (bee.complete) { const b = R * 1.12; g.drawImage(bee, x - b / 2, y - b * .62 - (w - 1) * R * .24, b, b) }
}
// a cell where stacks gather (arrows to the middle) or where honey counts double
function special(kind, x, y) {
  const m = kind === 'm'; hex(g, x, y, R * .96); g.fillStyle = m ? '#8a4b1c' : '#ffdf4d'; g.fill(); hex(g, x, y + R * .04, R * .78); g.fillStyle = m ? '#a9632a' : '#ffc61a'; g.fill();
  if (!m) return text('×2', x, y + R * .04, R * .72, INK);
  hex(g, x, y + R * .04, R * .26); g.fillStyle = '#5e3110'; g.fill(); g.strokeStyle = '#ffe7a3'; g.lineWidth = R * .1; g.lineCap = g.lineJoin = 'round'; // a hole, and an arrow from every side
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, at = (r, t) => [x + (Math.cos(a) * r - Math.sin(a) * t) * R, y + R * .04 + (Math.sin(a) * r + Math.cos(a) * t) * R * SQ]; g.beginPath(); g.moveTo(...at(.6, .15)); g.lineTo(...at(.44, 0)); g.lineTo(...at(.6, -.15)); g.stroke() }
}
function badge(kind, x, y) { // says so in front of the stack that stands there
  const m = kind === 'm', w = R * .46, z = y + R * .66; g.beginPath(); g.roundRect(x - w, z - R * .23, 2 * w, R * .46, R * .23); g.fillStyle = m ? '#8a4b1c' : '#ffdf4d'; g.fill(); g.strokeStyle = m ? '#ffe7a3' : INK; g.lineWidth = R * .06; g.stroke();
  if (!m) return text('×2', x, z + R * .02, R * .4, INK); g.fillStyle = '#ffe7a3'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(x + k * R * .07, z); g.lineTo(x + k * R * .3, z - R * .14); g.lineTo(x + k * R * .3, z + R * .14); g.fill() }
}
// a tile turns over like a page around the edge between two cells; d: 0 to 1 of the way
function flip(c, y0, y1, d) {
  const e = ease(d), an = e * Math.PI, cells = W3 * R, way = spots[act.to], from = spots[act.from], ux = (way[0] - from[0]) / cells, uy = (way[1] - from[1]) / SQ / cells, half = cells / 2, co = Math.cos(an), si = Math.sin(an), up = Math.sin(e * Math.PI) * R * .25;
  const mx = (from[0] + way[0]) / 2, lift = (y0 - from[1]) + ((y1 - way[1]) - (y0 - from[1])) * e, my = (from[1] + way[1]) / 2, [a, b] = paint(c);
  const side = (sink, col) => { // the tile's face, `sink` below its upper side
    g.beginPath(); for (let i = 0; i < 6; i++) {
      const hx = Math.sin(i * Math.PI / 3) * R * .84, hy = -Math.cos(i * Math.PI / 3) * R * .84, u = hx * ux + hy * uy, v = -hx * uy + hy * ux, r = half - u, l = -r * co - sink * si, h = r * si - sink * co;
      g.lineTo(mx + l * ux - v * uy, my + lift + (l * uy + v * ux) * SQ - h * .8 - up);
    } g.closePath(); g.fillStyle = g.strokeStyle = col; g.fill(); g.stroke();
  };
  g.lineJoin = 'round'; g.lineWidth = R * .12; const th = TH * R, seen = co * .8 + si * uy * .6 > 0; // which face looks at the player
  for (let i = 0; i <= 4; i++) side(seen ? th * (1 - i / 4) : th * i / 4, i < 4 ? b : a);
}
const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
let queued = false;
function dirty() { if (!queued) { queued = true; requestAnimationFrame(frame) } } // draws only when something changes: saves battery
function frame() {
  queued = false; if (!g || !L) return; const n = now(); advance(n); let more = !!act || todo.length > 0;
  g.clearRect(0, 0, W, H); for (let i = 0; i < spots.length; i++) drawCell(i);
  // where the stack would go, and what it would meet there
  const aim = target(), c = aim >= 0 && top(s.tray[held]); const hot = new Set(aim >= 0 && !act ? L.near[aim].filter(j => face(s, j) === c) : []);
  const room = over ? [] : spots.map((_, i) => i).filter(i => isFree(L, look, i));
  const mark = (i, col, w) => { hex(g, ...spots[i], R * .88); g.strokeStyle = col; g.lineWidth = R * w; g.stroke() };
  if (room.length < 3 && !act) for (const i of room) { mark(i, `rgba(214,40,50,${calm ? .7 : .45 + .35 * Math.sin(n / 220)})`, .11); more = !calm || more } // it gets tight
  if (aim >= 0) { hex(g, ...spots[aim], R * .9); g.fillStyle = '#fff3'; g.fill(); mark(aim, '#fff', .13) }
  else if (held >= 0 && !drag?.moved || mode === 'move' && taken >= 0) spots.forEach((_, i) => isFree(L, look, i) && mark(i, '#fff9', .08));
  const order = spots.map((_, i) => i), a = act, k = a ? (n - a.t) / a.q : 0;
  for (const i of order) { // the rows come from back to front
    let [x, y] = spots[i], t = look.st[i]; const tag = () => 'md'.includes(L.cells[i].c) && badge(L.cells[i].c, ...spots[i]);
    if (a?.k === 'place' && a.to === i) { const d = ease((n - a.t) / 130), [x0, y0] = a.at0 || [x, y - R * .7]; drawStack(a.stack, x0 + (x - x0) * d, y0 + (y - y0) * d, {count: false}); continue }
    if (a?.k === 'move' && (a.from === i || a.to === i)) {
      const gone = Math.min(a.n, Math.floor(k / GAP) + 1), here = Math.max(0, Math.min(a.n, Math.floor((k - FLY) / GAP) + 1));
      t = a.from === i ? t.slice(0, t.length - gone) : t + a.c.repeat(here); drawStack(t, x, y, {count: a.to === i || gone === a.n}); if (t) tag(); continue;
    }
    if (a?.k === 'clear' && a.at === i) {
      const f = Math.max(0, (k - 90) / POP), th = thick(t.length), rest = t.length - a.n; g.fillStyle = 'rgba(110,55,5,.22)'; hex(g, x, y + R * .1, R * .97); g.fill();
      for (let j = 0; j < t.length; j++) { const d = j < rest ? 0 : f - (t.length - 1 - j); if (d < 1) drawTile(masked(t, a.n)[j], x, y - (j + 1) * th - Math.max(0, d) * R * .3, d > 0 ? 1 - d * .8 : 1) }
      while (a.told < a.n && f > a.told) { sfx('honey', a.told); if (!calm) bits.push({x, y: y - (t.length - a.told) * th, drop: 1, t: n, r: R * .2, to: spotOf(L.goals[a.c] ? a.c : L.goals.n ? 'n' : 'bee'), c: L.goals[a.c] ? paint(a.c)[0] : HONEY}); a.told++ } tag(); continue;
    }
    if (mode === 'move' && taken === i) y -= R * .5; if (mode === 'clear' && t && !calm) { x += Math.sin(n / 70 + i) * R * .03; more = true }
    drawStack(t, x, y, {glow: hot.has(i) || taken === i, sealed: look.seal[i]}); if (t) tag();
  }
  if (a?.k === 'move') { // tiles turn over while they fly
    const y0 = spots[a.from][1], y1 = spots[a.to][1], f = look.st[a.from], t = look.st[a.to], tf = thick(f.length);
    while (a.told < a.n && k > a.told * GAP + FLY * .8) sfx('tick', a.told++);
    for (let j = a.n - 1; j >= 0; j--) { const d = (k - j * GAP) / FLY; if (d > 0 && d < 1) flip(a.c, y0 - (f.length - j) * tf, y1 - (t.length + j + 1) * thick(t.length + j + 1), d) }
  }
  // the tray
  const inT = calm ? 2 : (n - trayT) / 260;
  slots.forEach(([x, y], i) => {
    hex(g, x, y + R * .12, R * 1.12); g.fillStyle = '#dc9a34'; g.fill(); hex(g, x, y, R * 1.12); g.fillStyle = '#fff6dc'; g.fill();
    if (held === i) { if (drag?.moved) return; y -= R * .4 } if (back?.k === i) return; const d = ease(inT - i * .25); if (d < 1) more = true; if (look.tray[i]) { g.globalAlpha = Math.min(1, d * 2); drawStack(look.tray[i], x + (1 - d) * R * 3, y, {glow: held === i}); g.globalAlpha = 1 }
  });
  if (drag?.moved && held >= 0) { // hangs a little behind the finger
    const f = calm ? 1 : 1 - .72 ** ((n - (drag.t || n - 16)) / 16), dx = drag.x - drag.sx, dy = drag.y - LIFT * R - drag.sy; drag.t = n; drag.sx += dx * f; drag.sy += dy * f; if (Math.abs(dx) + Math.abs(dy) > .5) more = true;
    drawStack(s.tray[held], drag.sx, drag.sy);
  }
  if (back) { const d = (n - back.t) / 220, [x, y] = slots[back.k], e = 1 - (1 - Math.min(1, d)) ** 3; drawStack(s.tray[back.k], back.x + (x - back.x) * e, back.y + (y - back.y) * e); if (d >= 1) back = null; more = true }
  if (!lv && !moves && held < 0 && !over && hand.complete) { // shows how in the first level
    const d = calm ? 1 : n % 2000 / 2000, e = ease((d - .15) / .55), [x0, y0] = slots[1], [x1, y1] = spots[3], x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e; g.globalAlpha = Math.min(1, d * 8, (1 - d) * 8 + (calm ? 1 : 0)); g.drawImage(hand, x - R * .35, y - R * .1, R * 1.5, R * 1.5); g.globalAlpha = 1; if (!calm) more = true;
  }
  // drops, crumbs and bees
  bits = bits.filter(b => n - b.t < (b.drop ? 520 : 600));
  for (const b of bits) { const d = Math.max(0, n - b.t) / 1000; more = true; g.fillStyle = b.c; g.beginPath();
    if (b.drop) { const e = ease(d / .52), x = b.x + (b.to[0] - b.x) * e, y = b.y + (b.to[1] - b.y) * e * e; g.arc(x + Math.sin(e * 3.14) * R * .8, y, b.r * (1 - e * .3), 0, 7) } else g.arc(b.x + b.vx * d, b.y + b.vy * d + R * 11 * d * d, b.r * (1 - d / .6), 0, 7); g.fill() }
  fliers = fliers.filter(f => n - f.t < 900);
  for (const f of fliers) { const d = ease((n - f.t) / 900), [x0, y0] = spots[f.i], [x1, y1] = spotOf('bee'), b = R * (1.12 + Math.sin(d * 3.14) * .5); more = true; g.drawImage(bee, x0 + (x1 - x0) * d + Math.sin(d * 14) * R * .35 - b / 2, y0 + (y1 - y0) * d - b / 2, b, b) }
  words = words.filter(w => n - w.t < (w.big ? 1100 : 800));
  for (const w of words) {
    const d = (n - w.t) / (w.big ? 1100 : 800), z = d < .18 ? .4 + d / .18 * .75 : Math.max(1, 1.15 - (d - .18)); g.save(); g.globalAlpha = Math.min(1, (1 - d) * 4); g.translate(w.x, w.y - d * R * .7); g.scale(z, z); g.font = `700 ${w.size}px Fredoka,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = w.size * .22;
    g.strokeStyle = w.big ? '#6a3610' : '#fff'; g.strokeText(w.text, 0, 0); g.fillStyle = w.big ? '#ffd23f' : paint(w.c)[1]; g.fillText(w.text, 0, 0); g.restore(); more = true;
  }
  if (more) dirty();
}

/* ---------- sound ---------- */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31], note = i => 294 * 2 ** (SCALE[Math.min(i, 13)] / 12);
function sfx(k, i = 0) {
  if (k === 'tick') { const f = note(i + Math.min(6, chain >> 1)); buzz(5); tone(f, f * 1.02, 0, .09, .12, 'triangle') }
  else if (k === 'honey') { const f = note(i + clears * 2 - 2) * 2; tone(f, f * 1.2, 0, .13, .08) }
  else if (k === 'bee') [660, 880, 990, 1320].forEach((f, i) => tone(f, f * 1.06, i * .07, .12, .1, 'triangle'));
  else if (k === 'pop') tone(500, 180, 0, .18, .16, 'triangle');
  else if (k === 'up') tone(360, 520, 0, .07, .11);
  else if (k === 'down') tone(300, 190, 0, .09, .16, 'triangle');
  else tone(170, 120, 0, .12, .16, 'triangle');
}
self.test = {slot: i => slots[i], cell: i => spots[i], state: () => s, ready: () => !act && !todo.length}; // for test.mjs
