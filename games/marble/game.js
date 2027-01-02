// Marble Run: empty the boxes so that every marble finds a tray of its colour. The rules are in rules.js, show.js moves the marbles, scene.js draws.
import {play, tone, buzz, now} from './kit.js';
import LEVELS from './levels.js'; import CHALLENGE from './challenge.js';
import {parse, clone, go, sweep, pull, useful, free, won, lost} from './rules.js';
import {createScene, CELL} from './scene.js'; import {createShow} from './show.js';

const TIPS = {
  0: {en: 'Tap a box. Its marbles roll to the trays of their colour.', de: 'Tippe auf eine Kiste. Ihre Murmeln rollen zu den Schalen ihrer Farbe.'},
  1: {en: 'Marbles without a tray stay on the belt. It must not fill up.', de: 'Murmeln ohne Schale bleiben auf dem Band. Es darf nicht voll werden.'},
  2: {en: 'The trays behind show what is needed next.', de: 'Die hinteren Schalen zeigen, was als Nächstes gebraucht wird.'},
  15: {en: 'A closed box shows its colour once its way is free.', de: 'Eine geschlossene Kiste zeigt ihre Farbe, sobald ihr Weg frei ist.'},
  30: {en: 'More boxes slide out when there is room.', de: 'Hier rutschen weitere Kisten nach, sobald Platz ist.'},
  45: {en: 'Tall boxes hold twice as many marbles.', de: 'Hohe Kisten enthalten doppelt so viele Murmeln.'},
  65: {en: 'The ice melts a little with every box you empty.', de: 'Das Eis schmilzt mit jeder Kiste, die du leerst.'},
};
const LATER = {30: TIPS[30], 40: TIPS[45], 50: TIPS[65]}; // the same things in the challenge levels, where they come sooner
const svg = p => `<svg viewBox="0 0 38 38" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const POWERS = [
  {id: 'any', name: {en: 'Open any box', de: 'Beliebige Kiste öffnen'}, price: 25, icon: svg('<rect x="5" y="17" width="28" height="16" rx="4" fill="#ff8a12"/><path d="M19 3v9M8 6l4 6M30 6l-4 6"/>')},
  {id: 'pull', name: {en: 'Bring matching trays to the front', de: 'Passende Schalen nach vorn holen'}, price: 25, icon: svg('<rect x="3" y="5" width="14" height="9" rx="3" fill="#ffd21c"/><rect x="21" y="24" width="14" height="9" rx="3" fill="#2fae3e"/><path d="M23 9h7v9M27 15l3 3 3-3M15 29H8v-9M5 23l3-3 3 3"/>')},
  {id: 'sweep', name: {en: 'Clear the belt', de: 'Band leeren'}, price: 50, icon: svg('<rect x="3" y="21" width="32" height="13" rx="6.5"/><circle cx="12" cy="9" r="4.500" fill="#ee2b3b"/><circle cx="26" cy="9" r="4.500" fill="#2a5cf0"/>')},
];
let s = null, level = 0, tough = false, tip = null, taps = 0, used = false, most = 0, picking = null, helpful = new Set(), waiting = null, ending = 0, paused = false, open = new Set(), frame = 0, last = 0, built = '', run = 0, note = 0, noteAt = 0, clinkAt = 0;
const kit = play({
  id: 'marble', name: {en: 'Marble Run', de: 'Murmelbahn'}, levels: LEVELS.length, hard: level => level < 15 || level % 10 < 9 ? 0 : level % 50 === 49 ? 2 : 1, challenge: CHALLENGE.length,
  start(l, challenge) { level = l; tough = !!challenge; tip = (tough ? LATER : TIPS)[l]; run++; s = parse((tough ? CHALLENGE : LEVELS)[l]); taps = 0; used = false; most = ending = 0; if (tip) kit.hint(tip); layout(); show.reset(s); look(); wake(); return prepared ? undefined : ready },
  resize() { if (s) { layout(); wake() } },
  pause(on) { paused = on; if (!on) wake() },
  powers: POWERS, power, cancel() { if (waiting) { const w = waiting; waiting = null; w(false) } if (picking) { const p = picking; picking = null; kit.hint(''); layout(); p(false) } },
  revive: {name: {en: 'Room on the belt', de: 'Platz auf dem Band'}, price: 40, go() { ending = 0; used = true; show.halt(false); show.swept(sweep(s, 5)); look(); after(); wake() }},
});
const clink = (v = .5, f = 1) => { const t = now(); if (t - clinkAt < 26) return; clinkAt = t; const q = (2300 + Math.random() * 1500) * f; tone(q, q * .985, 0, .045 + v * .03, .012 + v * .05); tone(q * 1.52, q * 1.5, 0, .03, .006 + v * .02) };
const view = createScene(kit.canvas), SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319];
const show = createShow(view, {
  clink, land(n) { clink(.9, .55 + n * .1); buzz(4) }, crack() { for (let k = 0; k < 4; k++) tone(3200 - k * 400, 2600 - k * 400, k * .03, .07, .05, 'triangle') },
  full() { const t = now(); note = t - noteAt < 1600 ? Math.min(SCALE.length - 1, note + 1) : 0; noteAt = t; tone(SCALE[note], SCALE[note], 0, .22, .13, 'triangle'); tone(SCALE[note] * 2, SCALE[note] * 2, .05, .2, .05); buzz(12) },
});
const look = () => { open = new Set(free(s)); most = Math.max(most, s.n) };

function power(id) {
  if (ending) return false;
  if (id === 'sweep' && !s.n || id === 'pull' && !pull(clone(s))) return false;
  if (id !== 'any') return settled().then(ok => { // the marbles that are still rolling arrive first
    if (!ok) return false; if (id === 'pull') show.mixed(pull(s)); else show.swept(sweep(s, 0)); used = true; look(); after(); return true });
  helpful = new Set(useful(s)); if (!helpful.size) { kit.hint({en: 'No shut-in box fits a front tray right now.', de: 'Gerade passt keine eingeschlossene Kiste zu einer vorderen Schale.'}, 2600); return false }
  kit.hint({en: 'Tap any box, even one that is shut in. The hopping ones fit a front tray.', de: 'Tippe auf eine beliebige Kiste. Die hüpfenden passen zu einer vorderen Schale.'}); layout(); return new Promise(ok => { picking = ok });
}
const settled = () => show.idle() ? Promise.resolve(true) : new Promise(ok => { waiting = ok });
function layout() {
  const key = run + ''; if (built !== key) { built = key; const blocks = []; for (let n = 0; n < s.c * s.r; n++) if (s.cell[n] < 0) blocks.push([n % s.c, n / s.c | 0]); view.build({c: s.c, r: s.r, level, blocks, chutes: s.chutes.map(t => ({x: t.x, z: t.y, dir: t.dir}))}) }
  const side = innerHeight < 520 && innerWidth > innerHeight * 1.25, x = document.getElementById('k-home').getBoundingClientRect().right + 14; // a phone on its side: the board stands left of the buttons
  view.fit(side ? {x, y: 10, w: document.getElementById('k-level').getBoundingClientRect().left - x - 14, h: innerHeight - 20} : kit.area(), innerWidth, innerHeight);
}
function no(i) { show.shake(i); tone(210, 160, 0, .1, .12, 'triangle'); buzz([8, 30, 8]) }
function tap(i) {
  if (!kit.playing || ending || waiting) return; const any = !!picking, log = go(s, i, any); if (!log) return no(i);
  taps++; if (any) used = true; show.pour(i, log); look(); tone(330, 520, 0, .09, .12, 'triangle'); tone(150, 110, 0, .08, .16); buzz(10); if (tip && taps > 1) kit.hint('');
  if (picking) { const ok = picking; picking = null; kit.hint(''); layout(); ok(true) } after();
}
function after() { if (won(s)) ending = 1; else if (lost(s)) ending = 2 } // how it ends is clear; the marbles still have to get there
function finish() {
  if (ending === 1 && show.idle()) { ending = 3; kit.win(used ? 1 : most > 7 ? 2 : 3) } // stars: 3 if a few places on the belt always stayed free
  else if (ending === 2 && show.stuck()) { ending = 4; show.halt(true); tone(300, 90, 0, .5, .12, 'sawtooth'); const own = run; setTimeout(() => { if (own === run) kit.lose({en: 'The belt is full', de: 'Das Band ist voll'}, {en: 'No marble on it fits a front tray.', de: 'Keine Murmel darauf passt in eine vordere Schale.'}) }, 700) }
}

// Slow devices first lose a little gloss, then pixels, and only the very slow ones the shadows. Quick ones get every pixel while nothing rolls.
// What a device needed is kept for a week, so that the next level is smooth from the start.
const KEEP = 'game-marble-pace'; let frames = [], before = 0, total = 0, fixed = false, tried = false, quick = 0;
try { const [t, ...l] = JSON.parse(localStorage[KEEP]); if (Math.abs(Date.now() - t) < 6e8) { view.recall(l); tried = true } } catch (e) {}
function changed() { layout(); try { localStorage[KEEP] = JSON.stringify([Date.now(), ...view.state()]) } catch (e) {} }
function pace(real) {
  frames.push(real); total += real; if (frames.length < 45 && (total < 1.2 || frames.length < 6)) return; frames.sort((a, b) => a - b).length = Math.ceil(frames.length * .9); const t = frames.reduce((a, b) => a + b) / frames.length, was = before; frames = []; total = before = 0;
  if (was && t > was * .94) { fixed = true; const back = view.pixels(-1); if (t < .042) { if (back) changed(); return } } // fewer pixels didn't help: something else sets the pace, such as a phone that saves power
  if (t < .0185) { if (!tried && ++quick > 4 && show.idle()) { tried = true; if (view.pixels(-1)) layout() } return } quick = 0; if (t < .024) return;
  if (view.plain()) { tried = true; changed() } else if (!fixed && view.pixels(1)) { tried = true; before = t; changed() } else if (t > .042 && view.simple()) { while (view.pixels(1)); fixed = true; changed() }
}
let prepared = false; const ready = view.prepare(); ready.then(() => { prepared = true; built = ''; if (s) layout(); wake() });
function wake() { if (prepared && !frame) { last = now(); frame = requestAnimationFrame(tick) } }
function tick() { // the belt never stops, so every frame is drawn, except while the player is somewhere else
  frame = 0; if (!s || paused) return; const t = now(), real = (t - last) / 1000, dt = Math.min(.05, real); last = t;
  if (real < 1) pace(real);
  show.advance(dt * self.test.speed * (waiting ? 3 : 1)); show.draw(open, picking && helpful, s.n); view.sparks(dt); view.end(); view.render(); finish(); if (waiting && show.idle()) { const w = waiting; waiting = null; w(true) } frame = requestAnimationFrame(tick);
}

kit.canvas.addEventListener('pointerdown', e => { // the box under the finger, or the next one if it is close
  if (!s || !kit.playing || ending) return; const [x, z] = view.ray(e.clientX, e.clientY); let best = -1, d = CELL * .72;
  s.at.forEach((at, i) => { if (at < 0) return; const [bx, bz] = view.cellAt(at % s.c, at / s.c | 0), q = Math.max(Math.abs(bx - x), Math.abs(bz - z)); if (q < d) { d = q; best = i } }); if (best >= 0) tap(best);
});
kit.canvas.addEventListener('webglcontextrestored', () => { view.restore(); wake() });
document.fonts?.load('700 60px Fredoka').then(() => view.forget());
self.test = {speed: 1, ready: (l, challenge) => !!s && level === l && tough === !!challenge && kit.playing, spot: i => { const [x, z] = view.cellAt(s.at[i] % s.c, s.at[i] / s.c | 0); return view.screen(x, .6, z) }, out: () => s.out, idle: () => show.idle(), get s() { return s }}; // for test.mjs
