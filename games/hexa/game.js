// Hexa Hive: put stacks on the comb, equal colours slide together, ten of a colour are cleared. The rules are in rules.js.
import {play, now, tone, buzz, calm} from './kit.js';
import {NEED, parse, begin, copy, place, settle, deal, isFree, isOpen, bees, left, won, full, run, top} from './rules.js';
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
const bee = new Image(); bee.src = 'data:image/svg+xml,' + encodeURIComponent(svg(BEE)); bee.onload = () => dirty();
const small = (x, y, c) => `<path d="M${x} ${y}l7 4v8l-7 4-7-4v-8z" fill="${c}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`;
const ICON = {
  clear: `<svg viewBox="0 0 48 48">${small(24, 31, '#ff86c6')}${small(24, 24, '#ff86c6')}${small(24, 17, '#ff86c6')}<path d="M12 10l24 26M36 10L12 36" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/></svg>`,
  move: `<svg viewBox="0 0 48 48">${small(12, 26, '#2e8df2')}${small(12, 20, '#2e8df2')}<path d="M36 20l7 4v8l-7 4-7-4v-8z" fill="none" stroke="#fff" stroke-width="2.500" stroke-dasharray="4 3"/><path d="M13 13q11-11 22 0M36 5v9h-9" fill="none" stroke="#ffd23f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  fresh: `<svg viewBox="0 0 48 48">${small(12, 16, '#f0424c')}${small(36, 16, '#16994a')}${small(24, 27, '#2e8df2')}<path d="M9 9a21 21 0 0 1 30 0M40 2v8h-8" fill="none" stroke="#ffd23f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

/* ---------- the kit ---------- */
const kit = play({
  id: 'hexa', name: {en: 'Hexa Hive', de: 'Hexa Hive'}, levels: LEVELS.length, start, resize,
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
    for (const [, i] of far) puff(i, s.st[i]), s.st[i] = ''; over = false; look = copy(s); dirty();
  }},
});
const colours = t => [...t].filter((c, i) => c !== t[i - 1]).length;
function endMode(ok) { if (!mode) return; mode = ''; taken = -1; kit.hint(''); const f = answer; answer = null; f?.(ok); dirty() }

/* ---------- the level ---------- */
// s is the truth, look is what the screen shows; `todo` leads from one to the other. A move of the player counts at once
let L = null, lv = 0, s = null, look = null, moves = 0, over = false, todo = [], act = null, trayT = 0;
let mode = '', taken = -1, answer = null; // a power-up that waits for a stack; the stack that is being moved
let held = -1, drag = null; // the chosen stack of the tray; where the finger is
let bits = [], fliers = [], chain = 0, chips = [];
const paint = c => COLORS[(c.charCodeAt(0) - 97 + lv * 3) % 8]; // other colours in every level
function start(l) {
  lv = l; L = parse(LEVELS[l]); s = begin(L); look = copy(s); moves = 0; over = false; todo = []; act = null; mode = ''; taken = -1; answer = null; drop(); bits = []; fliers = []; trayT = now();
  kit.slot.innerHTML = '<div id="goals"></div>'; const box = kit.slot.firstChild;
  chips = [...Object.keys(L.goals).map(k => [k, k === 'n' ? dropIcon : tileIcon(paint(k))]), ...(bees(s) ? [['bee', svg(BEE)]] : [])].map(([k, icon]) => { const e = document.createElement('div'); e.innerHTML = icon + '<b></b>'; box.append(e); return {k, e, n: -1} });
  goals(); teach(); return {hard: l > 15 && l % 10 === 9};
}
const open = k => k === 'bee' ? bees(look) : left(L, look, k);
function goals() {
  for (const c of chips) {
    const n = open(c.k); if (n === c.n) continue;
    if (c.n >= 0) { c.e.className = ''; void c.e.offsetWidth; c.e.className = 'bump' }
    c.n = n; if (n) c.e.lastChild.textContent = n; else { c.e.lastChild.remove(); c.e.insertAdjacentHTML('beforeend', done) }
  }
}
const TEACH = {
  0: () => !moves ? held < 0 ? {en: 'Drag a stack onto the comb.', de: 'Zieh einen Stapel auf die Wabe.'} : {en: 'Put it on a free cell.', de: 'Setz ihn auf ein freies Feld.'} : {en: 'Put equal colours side by side. Ten of a colour turn into honey.', de: 'Setz gleiche Farben nebeneinander. Zehn einer Farbe werden zu Honig.'},
  1: () => !moves && {en: 'Collect as much honey as shown at the top.', de: 'Sammle so viel Honig, wie oben steht.'},
  2: () => !moves && {en: 'Only the colour on top counts.', de: 'Nur die oberste Farbe zählt.'},
  3: () => !moves && {en: 'Clear ten next to the bee to set it free.', de: 'Räume zehn neben der Biene ab, dann ist sie frei.'},
  5: () => !moves && {en: 'Here you need these two colours.', de: 'Hier brauchst du diese zwei Farben.'},
};
const LOCKED = LEVELS.findIndex(x => /[LMN]/.test(x.split('|')[4])), THICK = LEVELS.findIndex(x => x.split('|')[4].includes('2'));
TEACH[LOCKED] = () => !moves && {en: 'The closed cell opens after that much honey.', de: 'Das geschlossene Feld geht nach so viel Honig auf.'};
TEACH[THICK] = () => !moves && {en: 'Thick wax needs two clears next to it.', de: 'Dickes Wachs braucht zweimal Abräumen daneben.'};
let taught = '';
function teach() { const t = !over && TEACH[lv]?.() || '', key = t.en || ''; if (key !== taught || !moves) { taught = key; kit.hint(t); layout() } dirty() } // the hint takes room
function drop() { held = -1; drag = null }

function put(slot, i) {
  finish(); drop(); const steps = [], was = s.drawn; look = copy(s); moves++; place(L, s, slot, i, steps); todo = steps; chain = 0;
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
  R = Math.min(46, a.w / ((x1 - x0 + 2) * W3 / 2 + .1), a.h / (rows * 1.5 * SQ + 2 * SQ + above + tray));
  const high = (rows * 1.5 * SQ + 2 * SQ + above + tray) * R, y = a.y + Math.max(0, (a.h - high) * .5), mid = a.x + a.w / 2;
  spots = L.cells.map(c => [mid + (c.x - (x0 + x1) / 2) * W3 / 2 * R, y + (above + SQ + c.y * 1.5 * SQ) * R]);
  const step = Math.min(a.w / 3, R * 2.9); slots = [-1, 0, 1].map(k => [mid + k * step, Math.min(a.y + a.h - R * SQ - 4, y + high + (a.h - high) * .2 - R * SQ)]);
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
    if (mode === 'clear') { const i = stackAt(x, y); if (i < 0) return; puff(i, s.st[i]); s.st[i] = ''; look = copy(s); sfx('pop'); return endMode(true) }
    if (taken < 0) { const i = stackAt(x, y); if (i < 0) return; taken = i; sfx('up'); kit.hint({en: 'And where to?', de: 'Und wohin?'}); return dirty() }
    const to = nearest(x, y, i => isFree(L, s, i)); if (to < 0) { const i = stackAt(x, y); if (i >= 0) { taken = i === taken ? -1 : i; sfx('up'); dirty() } return }
    const steps = []; look.st[taken] = ''; const t = s.st[taken]; s.st[taken] = ''; s.st[to] = t; steps.push({k: 'place', to, stack: t}); settle(L, s, to, steps); todo = steps; chain = 0; endMode(true); return check();
  }
  const k = slots.findIndex(([sx, sy]) => Math.abs(x - sx) < R * 1.35 && y > sy - R * 2.6 && y < sy + R * 1.5);
  if (k >= 0 && s.tray[k]) { drag = {id: e.pointerId, x, y, x0: x, y0: y, was: held === k}; try { kit.canvas.setPointerCapture(e.pointerId) } catch (e) {} held = k; sfx('up'); return teach() }
  if (held >= 0) { const i = nearest(x, y, i => isFree(L, s, i)); if (i >= 0) put(held, i); else { sfx('no'); drop(); teach() } }
});
kit.canvas.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; drag.x = e.clientX; drag.y = e.clientY; if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > 9) drag.moved = true; dirty() });
kit.canvas.addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.id) return; const i = target(), was = drag;
  if (!kit.playing || over) return drop(); if (i >= 0) return put(held, i);
  drag = null; if (was.moved || was.was) { held = -1; sfx('down') } teach();
});
kit.canvas.addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) { drop(); dirty() } });

/* ---------- what happens, step by step ---------- */
const FLY = 230, GAP = 42, POP = 34, quick = () => Math.max(.55, 1 - chain * .05); // long chains get faster
const length = a => a.k === 'place' ? 110 : a.k === 'move' ? (FLY + (a.n - 1) * GAP) * a.q : (150 + a.n * POP) * a.q;
function land(a) { // look after the step
  if (a.k === 'place') look.st[a.to] = a.stack;
  if (a.k === 'move') { look.st[a.from] = look.st[a.from].slice(0, -a.n); look.st[a.to] += a.c.repeat(a.n) }
  if (a.k === 'clear') {
    const was = look.cleared; look.st[a.at] = look.st[a.at].slice(0, -a.n); look.cleared += a.n; look.got[a.c] = (look.got[a.c] || 0) + a.n;
    for (const j of a.wax) { look.wax[j]--; crumbs(j); if (!look.wax[j]) free(j) }
    L.lock.forEach((n, i) => { if (n > was && n <= look.cleared) crumbs(i) }); goals();
  }
}
function advance(n) {
  if (act && n - act.t >= length(act)) { land(act); if (act.k === 'clear') buzz([10, 30, 20]); act = null; chain++; if (!todo.length) shown() }
  if (!act && todo.length) { act = {...todo.shift(), t: n, q: quick(), told: 0}; if (act.k === 'place') sfx('down') }
  else if (!act && over && over !== 'told') shown();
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
  let p = sprites.get(c); if (p) return p; const k = DPR(), [a, b] = paint(c), th = TH * R; p = document.createElement('canvas'); p.width = p.height = Math.ceil(2.3 * R * k); const q = p.getContext('2d'); q.scale(k, k);
  q.fillStyle = b; for (let d = th; d > 0; d -= .5) { hex(q, R, R + d, R * .9); q.fill() }
  q.strokeStyle = 'rgba(0,0,0,.16)'; q.lineWidth = R * .035; hex(q, R, R + th, R * .9); q.stroke();
  hex(q, R, R, R * .9); q.fillStyle = a; q.fill(); hex(q, R, R, R * .87); q.strokeStyle = 'rgba(255,255,255,.4)'; q.lineWidth = R * .05; q.stroke();
  hex(q, R, R, R * .56); q.fillStyle = 'rgba(255,255,255,.17)'; q.fill();
  sprites.set(c, p); return p;
}
const drawTile = (c, x, y, z = 1) => { const w = 2.3 * R * z; g.drawImage(tile(c), x - R * z, y - R * z, w, w) };
function text(t, x, y, size, color) { g.font = `700 ${size}px Fredoka,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t, x, y) }
function drawStack(t, x, y, {count = true, glow = false} = {}) { // x, y: the middle of the cell
  const n = t.length; if (!n) return; const th = thick(n);
  g.fillStyle = 'rgba(110,55,5,.22)'; hex(g, x, y + R * .1, R * .97); g.fill();
  for (let i = 0; i < n; i++) drawTile(t[i], x, y - (i + 1) * th);
  if (glow) { hex(g, x, y - n * th, R * .9); g.strokeStyle = '#fff'; g.lineWidth = R * .12; g.stroke() }
  if (count) { const c = paint(top(t)); text(run(t), x, y - n * th + R * .03, R * .62, c[0] === '#c4f03c' ? INK : '#fff') }
}
function drawCell(i) {
  const [x, y] = spots[i], w = look.wax[i], lock = L.lock[i] > look.cleared;
  hex(g, x, y + R * .13, R * .96); g.fillStyle = '#d48a22'; g.fill(); hex(g, x, y, R * .96); g.fillStyle = lock ? '#c98429' : '#f5b944'; g.fill();
  if (lock) { hex(g, x, y, R * .74); g.fillStyle = '#a9651a'; g.fill(); g.beginPath(); g.moveTo(x, y - R * .62); g.bezierCurveTo(x + R * .2, y - R * .36, x + R * .24, y - R * .28, x + R * .24, y - R * .16); g.arc(x, y - R * .16, R * .24, 0, Math.PI); g.bezierCurveTo(x - R * .24, y - R * .28, x - R * .2, y - R * .36, x, y - R * .62); g.fillStyle = '#ffd04a'; g.fill(); text(L.lock[i] - look.cleared, x, y + R * .33, R * .46, '#fff'); return }
  if (!w) { hex(g, x, y + R * .04, R * .78); g.fillStyle = '#e9a52f'; g.fill(); return }
  for (let k = 0; k < w; k++) { const d = k * R * .24; hex(g, x, y - d + R * .04, R * .93); g.fillStyle = '#d9b676'; g.fill(); hex(g, x, y - d - R * .14, R * .93); g.fillStyle = '#fff0c2'; g.fill(); hex(g, x, y - d - R * .14, R * .76); g.strokeStyle = '#ecd196'; g.lineWidth = R * .07; g.stroke() }
  if (bee.complete) { const b = R * 1.12; g.drawImage(bee, x - b / 2, y - b * .62 - (w - 1) * R * .24, b, b) }
}
const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
let queued = false;
function dirty() { if (!queued) { queued = true; requestAnimationFrame(frame) } } // draws only when something changes: saves battery
function frame() {
  queued = false; if (!g || !L) return; const n = now(); advance(n); let more = !!act || todo.length > 0;
  g.clearRect(0, 0, W, H); for (let i = 0; i < spots.length; i++) drawCell(i);
  // where the stack would go, and what it would meet there
  const aim = target(), c = aim >= 0 && top(s.tray[held]); const hot = new Set(aim >= 0 && !act ? L.near[aim].filter(j => top(s.st[j]) === c) : []);
  const mark = (i, col, w) => { hex(g, ...spots[i], R * .88); g.strokeStyle = col; g.lineWidth = R * w; g.stroke() };
  if (aim >= 0) { hex(g, ...spots[aim], R * .9); g.fillStyle = '#fff3'; g.fill(); mark(aim, '#fff', .13) }
  else if (held >= 0 && !drag?.moved || mode === 'move' && taken >= 0) spots.forEach((_, i) => isFree(L, look, i) && mark(i, '#fff9', .08));
  const order = spots.map((_, i) => i), a = act, k = a ? (n - a.t) / a.q : 0;
  for (const i of order) { // the rows come from back to front
    let [x, y] = spots[i], t = look.st[i];
    if (a?.k === 'place' && a.to === i) { drawStack(a.stack, x, y - R * .7 * (1 - ease((n - a.t) / 110)), {count: false}); continue }
    if (a?.k === 'move' && (a.from === i || a.to === i)) {
      const gone = Math.min(a.n, Math.floor(k / GAP) + 1), here = Math.max(0, Math.min(a.n, Math.floor((k - FLY) / GAP) + 1));
      t = a.from === i ? t.slice(0, t.length - gone) : t + a.c.repeat(here); drawStack(t, x, y, {count: a.to === i}); continue;
    }
    if (a?.k === 'clear' && a.at === i) {
      const f = Math.max(0, (k - 90) / POP), th = thick(t.length), rest = t.length - a.n; g.fillStyle = 'rgba(110,55,5,.22)'; hex(g, x, y + R * .1, R * .97); g.fill();
      for (let j = 0; j < t.length; j++) { const d = j < rest ? 0 : f - (t.length - 1 - j); if (d < 1) drawTile(t[j], x, y - (j + 1) * th - Math.max(0, d) * R * .3, d > 0 ? 1 - d * .8 : 1) }
      while (a.told < a.n && f > a.told) { sfx('honey', a.told); if (!calm) bits.push({x, y: y - (t.length - a.told) * th, drop: 1, t: n, r: R * .2, to: spotOf(L.goals[a.c] ? a.c : L.goals.n ? 'n' : 'bee'), c: L.goals[a.c] ? paint(a.c)[0] : HONEY}); a.told++ } continue;
    }
    if (mode === 'move' && taken === i) y -= R * .5; if (mode === 'clear' && t && !calm) { x += Math.sin(n / 70 + i) * R * .03; more = true }
    drawStack(t, x, y, {glow: hot.has(i) || taken === i});
  }
  if (a?.k === 'move') { // tiles turn over while they fly
    const [x0, y0] = spots[a.from], [x1, y1] = spots[a.to], f = look.st[a.from], t = look.st[a.to], tf = thick(f.length);
    while (a.told < a.n && k > a.told * GAP + FLY * .8) sfx('tick', a.told++);
    for (let j = a.n - 1; j >= 0; j--) { const d = (k - j * GAP) / FLY; if (d <= 0 || d >= 1) continue;
      const e = ease(d), ya = y0 - (f.length - j) * tf, yb = y1 - (t.length + j + 1) * thick(t.length + j + 1), flip = Math.max(.12, Math.abs(Math.cos(d * Math.PI)));
      g.save(); g.translate(x0 + (x1 - x0) * e, ya + (yb - ya) * e - Math.sin(d * Math.PI) * R * .95); const an = Math.atan2(y1 - y0, x1 - x0); g.rotate(an); g.scale(flip, 1); g.rotate(-an); drawTile(a.c, 0, 0); g.restore() }
  }
  // the tray
  const inT = calm ? 1 : (n - trayT) / 260;
  slots.forEach(([x, y], i) => {
    hex(g, x, y + R * .12, R * 1.12); g.fillStyle = '#dc9a34'; g.fill(); hex(g, x, y, R * 1.12); g.fillStyle = '#fff6dc'; g.fill();
    if (held === i) { if (drag?.moved) return; y -= R * .4 } const d = ease(inT - i * .25); if (d < 1) more = true; if (look.tray[i]) { g.globalAlpha = Math.min(1, d * 2); drawStack(look.tray[i], x + (1 - d) * R * 3, y, {glow: held === i}); g.globalAlpha = 1 }
  });
  if (drag?.moved && held >= 0) drawStack(s.tray[held], drag.x, drag.y - LIFT * R);
  // drops, crumbs and bees
  bits = bits.filter(b => n - b.t < (b.drop ? 520 : 600));
  for (const b of bits) { const d = (n - b.t) / 1000; more = true; g.fillStyle = b.c; g.beginPath();
    if (b.drop) { const e = ease(d / .52), x = b.x + (b.to[0] - b.x) * e, y = b.y + (b.to[1] - b.y) * e * e; g.arc(x + Math.sin(e * 3.14) * R * .8, y, b.r * (1 - e * .3), 0, 7) } else g.arc(b.x + b.vx * d, b.y + b.vy * d + R * 11 * d * d, b.r * (1 - d / .6), 0, 7); g.fill() }
  fliers = fliers.filter(f => n - f.t < 900);
  for (const f of fliers) { const d = ease((n - f.t) / 900), [x0, y0] = spots[f.i], [x1, y1] = spotOf('bee'), b = R * (1.12 + Math.sin(d * 3.14) * .5); more = true; g.drawImage(bee, x0 + (x1 - x0) * d + Math.sin(d * 14) * R * .35 - b / 2, y0 + (y1 - y0) * d - b / 2, b, b) }
  if (more) dirty();
}

/* ---------- sound ---------- */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31], note = i => 294 * 2 ** (SCALE[Math.min(i, 13)] / 12);
function sfx(k, i = 0) {
  if (k === 'tick') { const f = note(i + Math.min(6, chain >> 1)); tone(f, f * 1.02, 0, .09, .12, 'triangle') }
  else if (k === 'honey') { const f = note(i) * 2; tone(f, f * 1.2, 0, .13, .08) }
  else if (k === 'bee') [660, 880, 990, 1320].forEach((f, i) => tone(f, f * 1.06, i * .07, .12, .1, 'triangle'));
  else if (k === 'pop') tone(500, 180, 0, .18, .16, 'triangle');
  else if (k === 'up') tone(360, 520, 0, .07, .11);
  else if (k === 'down') tone(300, 190, 0, .09, .16, 'triangle');
  else tone(170, 120, 0, .12, .16, 'triangle');
}
self.test = {slot: i => slots[i], cell: i => spots[i], state: () => s, ready: () => !act && !todo.length}; // for test.mjs
