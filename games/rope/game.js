// Loose Ends: untangle the ropes before the time is up. The rules are in rules.js, ropes.js moves the ropes, scene.js draws.
import {play, tone, buzz, now, quiet} from './kit.js';
import {COUNT, TOUGH, parse, frame, rest, lift, place, take, wake, movable, pinIn, empty, frozen, locked, slotAt, won} from './rules.js';
import {createScene, COLORS} from './scene.js'; import {R, N} from './ropes.js';

const TIPS = {
  0: {en: 'Tap a pin, then an empty spot. Ropes that cross nothing are done.', de: 'Tippe auf einen Knopf, dann auf einen freien Platz. Seile, die nichts kreuzen, sind fertig.'},
  1: {en: 'You can also drag the pins.', de: 'Du kannst die Knöpfe auch ziehen.'},
  7: {en: 'Pins that are screwed down stay where they are.', de: 'Festgeschraubte Knöpfe bleiben, wo sie sind.'},
  14: {en: 'Nothing fits into the covered spots.', de: 'Auf die abgedeckten Plätze passt nichts.'},
  24: {en: 'Free the rope with the key to open the lock.', de: 'Befreie das Seil mit dem Schlüssel, dann geht das Schloss auf.'},
  36: {en: 'Some ropes have three pins.', de: 'Manche Seile haben drei Knöpfe.'},
  50: {en: 'The ice melts when enough other ropes are done.', de: 'Das Eis schmilzt, wenn genug andere Seile fertig sind.'},
};
const LATER = {30: TIPS[24], 40: TIPS[36], 50: TIPS[50]}; // the same things in the challenge levels
const svg = p => `<svg viewBox="0 0 38 38" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const POWERS = [
  {id: 'freeze', name: {en: 'Stop the clock', de: 'Uhr anhalten'}, price: 25, icon: svg('<circle cx="19" cy="21" r="13" fill="#38b6ef"/><path d="M19 13v8l5 3M15 3h8M19 3v5"/>')},
  {id: 'cut', name: {en: 'Cut a rope', de: 'Ein Seil durchschneiden'}, price: 40, icon: svg('<path d="M12 25L27 4M26 25L11 4" stroke="#dfe8f2" stroke-width="4"/><circle cx="10" cy="29" r="5.500" stroke="#ff5468" stroke-width="4"/><circle cx="28" cy="29" r="5.500" stroke="#ff5468" stroke-width="4"/>')},
];
const FREEZE = 15, MORE = 60, files = {}; // seconds
const read = async f => files[f] ||= (await (await fetch(f)).text()).trimEnd().split('\n');
let w = null, level = 0, tough = false, tip = null, run = 0, built = -1, time = 0, total = 0, ticking = false, ice = 0, used = false, moved = 0, hold = null, picking = null, leaving = [], paused = false, raf = 0, last = 0, rest60 = 0, slow = 0, ending = false, snip = null, second = 0;
const kit = play({
  id: 'rope', name: {en: 'Loose Ends', de: 'Seilsalat'}, levels: COUNT, challenge: TOUGH, hard: l => l < 15 || l % 10 < 9 ? 0 : l % 50 === 49 ? 2 : 1,
  async start(l, challenge) {
    const own = ++run, [lines] = await Promise.all([read(challenge ? 'challenge.txt' : 'levels.txt'), ready]); if (own !== run) return; const next = parse(lines[l]); await view.prepare(next); if (own !== run) return; level = l; tough = !!challenge; tip = (tough ? LATER : TIPS)[l]; w = next; rest(w);
    total = time = w.time; ticking = ending = used = false; ice = moved = 0; hold = snip = null; leaving = []; view.live.length = 0; if (tip) kit.hint(tip); layout(); clock(); wakeUp();
  },
  resize() { if (w) { layout(); wakeUp() } },
  pause(on) { paused = on; last = now(); if (!on) wakeUp() },
  powers: POWERS, power, cancel() { if (picking) { const p = picking; picking = null; kit.hint(''); layout(); p(false) } },
  revive: {name: {en: '60 more seconds', de: '60 Sekunden mehr'}, price: 40, go() { ending = false; used = true; total = time = MORE; second = 0; ticking = true; clock(); wakeUp() }},
});
kit.slot.innerHTML = '<div id="clock"><i></i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.500 1.500M9 2h6"/></svg><b></b></div>';
const face = document.getElementById('clock'), view = createScene(kit.canvas), ready = view.warm(() => run > 0), SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319];

/* ---------- the clock: it starts with the first touch ---------- */
function clock() { const s = Math.ceil(time - 1e-6), t = (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'), c = ice > 0 ? 'ice' : time < 10.5 ? 'low' : ''; if (face.lastChild.textContent !== t) face.lastChild.textContent = t; if (face.className !== c) face.className = c; face.firstChild.style.transform = `scaleX(${ice > 0 ? ice / FREEZE : time / total})` }
let was = now();
setInterval(() => {
  const t = now(), dt = Math.min(.5, (t - was) / 1000); was = t; if (!w || paused || document.hidden || !ticking || ending || !kit.playing || picking) return;
  if (ice > 0) ice = Math.max(0, ice - dt); else time = Math.max(0, time - dt); clock();
  if (time <= 10 && !ice && Math.ceil(time) !== second) { second = Math.ceil(time); tone(880, 860, 0, .05, .07) }
  if (!time) { ending = true; ticking = false; if (hold) drop(null); tone(300, 90, 0, .5, .1, 'sawtooth'); buzz([30, 60, 30]); kit.lose({en: 'Time is up', de: 'Die Zeit ist um'}, {en: 'A few ropes are still tangled.', de: 'Ein paar Seile sind noch verheddert.'}) }
}, 100);

function power(id) {
  if (ending) return false; if (id === 'freeze') { if (ice > 0) return false; ice = FREEZE; used = true; clock(); return true }
  if (hold) drop(null); kit.hint({en: 'Tap the rope you want to cut.', de: 'Tippe auf das Seil, das du durchschneiden willst.'}); layout(); return new Promise(ok => { picking = ok });
}
function layout() {
  if (built !== run) { built = run; view.build(w, level) }
  const side = innerHeight < 520 && innerWidth > innerHeight * 1.25, x = document.getElementById('k-home').getBoundingClientRect().right + 14; // a phone on its side: the board stands left of the buttons
  view.fit(side ? {x, y: 10, w: document.getElementById('k-level').getBoundingClientRect().left - x - 14, h: innerHeight - 20} : kit.area(), innerWidth, innerHeight);
}

/* ---------- moving the pins ---------- */
function pick(r, k) { hung = 0; hold = {r, k, drag: false}; r.pins[k].high = .85; lift(w, r, k); ticking = true; tone(420, 640, 0, .08, .11, 'triangle'); buzz(8); wakeUp() }
function drop(s) { // into slot s, or back to where it was
  const {r, k} = hold, q = r.pins[k], back = s === null || s === q.s; q.high = undefined; q.fast = undefined; hold = null; place(w, r, k, back ? q.s : s); if (!back) { moved++; if (tip && moved > (level ? 1 : 0)) kit.hint('') } tone(back ? 300 : 520, back ? 260 : 380, .04, .09, .1, 'triangle'); wakeUp();
}
function no(r, k) { const q = r.pins[k]; q.shake = now(); tone(210, 160, 0, .1, .12, 'triangle'); buzz([8, 30, 8]); wakeUp() }
const nearest = (x, y, far, ok) => { let best = null, d = far * far; for (let s = 0; s < w.w * w.h; s++) { const [a, b] = slotAt(w, s), q = (a - x) ** 2 + (b - y) ** 2; if (q < d && ok(s)) { d = q; best = s } } return best };
let finger = null;
kit.canvas.addEventListener('pointerdown', e => {
  if (!w || !kit.playing || ending || finger !== null || snip) return; const [x, y] = view.ray(e.clientX, e.clientY, .12);
  if (picking) return cutAt(x, y);
  const s = nearest(x, y, .62, s => pinIn(w, s) || hold && empty(w, s)); if (s === null) { if (hold) drop(null); return }
  const p = pinIn(w, s); if (hold) { if (!p) return drop(s); const same = p[0] === hold.r && p[1] === hold.k; drop(null); if (same) return }
  const [r, k] = p; if (!movable(w, r, k)) return no(r, k); pick(r, k); finger = e.pointerId; hold.from = [e.clientX, e.clientY]; try { kit.canvas.setPointerCapture(finger) } catch (e) {}
});
kit.canvas.addEventListener('pointermove', e => {
  if (e.pointerId !== finger || !hold) return; if (!hold.drag && Math.hypot(e.clientX - hold.from[0], e.clientY - hold.from[1]) < 12) return; hold.drag = true; const [x, y] = view.ray(e.clientX, e.clientY, .5), q = hold.r.pins[hold.k]; q.fast = 1.6; q.to = [Math.max(-.6, Math.min(w.w - .4, x)), Math.max(-.6, Math.min(w.h - .4, y))]; hold.at = [x, y]; hung = 0; wakeUp();
});
const up = e => { if (e.pointerId !== finger) return; finger = null; if (hold?.drag) drop(e.type === 'pointercancel' ? null : nearest(...hold.at, .75, s => empty(w, s) || s === hold.r.pins[hold.k].s)) };
kit.canvas.addEventListener('pointerup', up); kit.canvas.addEventListener('pointercancel', up);
function cutAt(x, y) {
  let best = null, d = .45 ** 2, at = 0; for (const r of w.left) for (let i = 0; i < r.n; i++) { const q = (r.p[i * 3] - x) ** 2 + (r.p[i * 3 + 1] - y) ** 2 - r.p[i * 3 + 2] * .02; if (q < d) { d = q; best = r; at = i } } if (!best) return;
  const ok = picking, i = Math.max(3, Math.min(best.n - 4, at)); picking = null; used = true; kit.hint(''); layout(); snip = {r: best, i, t: 0, turn: Math.atan2(best.p[i * 3 + 4] - best.p[i * 3 - 2], best.p[i * 3 + 3] - best.p[i * 3 - 3]), done: false}; ok(true); wakeUp();
}

/* ---------- what happens ---------- */
function gone(r, cut) {
  leaving.push({p: r.p.slice(), n: r.n, color: r.color, id: r.id, t: 0, cut: cut || 0, pins: r.pins.map(q => [q.x, q.y, q.bolt])}); const k = Math.min(SCALE.length - 1, w.gone - 1), f = SCALE[k]; tone(f, f, 0, .26, .13, 'triangle'); tone(f * 1.5, f * 1.5, .07, .26, .07, 'triangle'); tone(f * 2, f * 2, .14, .3, .05); buzz(14);
  if (hold && hold.r === r) { hold = null; finger = null }
  for (const o of w.left) { if (o.ice && o.ice === w.gone) { for (let i = 2; i < o.n; i += 4) view.burst(o.p[i * 3], o.p[i * 3 + 1], .3, 2, ['#dff5ff', '#a9e2ff'], {v: 1.4, up: 2.4}); for (let k = 0; k < 4; k++) tone(3200 - k * 400, 2600 - k * 400, .1 + k * .03, .07, .05, 'triangle') } if (o.lock === r.id) { for (const q of o.pins) view.burst(q.x, q.y, .4, 8, ['#ffcf4d', '#fff2b8'], {v: 1.5}); tone(1200, 1900, .18, .1, .08) } }
  if (won(w)) { ending = true; ticking = false; const own = run; setTimeout(() => { if (own === run) kit.win(used ? 1 : time > total * .4 ? 3 : 2) }, 520) }
}
const ease = f => f < 0 ? 0 : f > 1 ? 1 : f * f * (3 - 2 * f), P = new Float64Array((3 * N + 1) * 3);
// a free rope hops off its pins, winds itself up and leaves
function leave(l, dt) {
  l.t += dt; const a = ease(l.t / .42), b = ease((l.t - .4) / .3), n = l.n, turns = 2.2; let mx = 0, my = 0; for (let i = 0; i < n; i++) { mx += l.p[i * 3] / n; my += l.p[i * 3 + 1] / n }
  if (l.cut) for (const half of [0, 1]) { // both halves snap back to their pins
    const from = half ? n - 1 : 0, long = (l.cut - from) * (1 - a * .8) * .97; for (let i = 0; i <= N; i++) { const u = from + long * i / N, k = Math.min(n - 2, u | 0), f = u - k; for (let c = 0; c < 3; c++) P[i * 3 + c] = l.p[k * 3 + c] + (l.p[k * 3 + 3 + c] - l.p[k * 3 + c]) * f; P[i * 3 + 2] += Math.sin(i / N * 2) * a * .35 }
    view.drawRope(l.id + half * 20, P, N + 1, l.color, {thick: 1 - b, key: l.id + 'c' + half + run}) }
  else for (let i = 0; i < n; i++) { const e = i * 3, f = i / (n - 1), w = f * turns * 6.283 + l.t * 5, q = .15 + .3 * f; P[e] = l.p[e] + (mx + Math.cos(w) * q - l.p[e]) * a; P[e + 1] = l.p[e + 1] + (my + Math.sin(w) * q - l.p[e + 1]) * a; P[e + 2] = l.p[e + 2] + (.5 + b * 1.2 - l.p[e + 2]) * a; if (b) { P[e] = mx + (P[e] - mx) * (1 - b * .9); P[e + 1] = my + (P[e + 1] - my) * (1 - b * .9) } }
  if (!l.cut) view.drawRope(l.id, P, n, l.color, {thick: (1 - b) * (1 - a * .25), key: l.id + '-' + run, glow: a * .25}); const s = 1 - ease(l.t / .3); if (s > 0) for (const [x, y, bolt] of l.pins) view.put(bolt ? 'plate' : 'pin', x, y, view.LIFT + a * .5, s, bolt ? '#fff' : l.color);
  if (b > .5 && !l.lit) { l.lit = true; view.burst(mx, my, 1, quiet ? 6 : 18, [COLORS[l.color], '#ffffff', COLORS[l.color], '#ffe9a8'], {v: 2.2, up: 2.6}) } return l.t < .72;
}
function draw(dt) {
  view.begin(); const usedTubes = new Set(), t = now(); let live = false;
  for (const r of w.left) {
    const cold = frozen(w, r), shut = locked(w, r), pick = picking && !snip, mid = (r.n >> 1) * 3; usedTubes.add(r.id); view.drawRope(r.id, r.p, r.n, r.color, {pins: true, key: r.id + '-' + run, dim: cold ? .22 : 0, glow: pick ? .18 : hold?.r === r ? .12 : 0});
    r.pins.forEach((q, k) => { let x = q.x; const s = q.shake ? (t - q.shake) / 320 : 1; if (s < 1) { x += Math.sin(s * 22) * .06 * (1 - s); live = true } else q.shake = 0; const h = q.z - R + view.LIFT; view.put(q.bolt ? 'plate' : 'pin', x, q.y, h, 1, q.bolt ? '#fff' : r.color); view.put('eye', x, q.y, h, 1, q.bolt ? '#1b1f27' : -1 - r.color);
      if (shut) { view.put('body', x, q.y + .1, h + .34, 1); view.put('bow', x, q.y - .05, h + .34, 1); view.put('hole', x, q.y + .08, h + .43, 1) } if (hold && hold.r === r && hold.k === k && !hold.drag) view.put('halo', slotAt(w, q.s)[0], slotAt(w, q.s)[1], .02, 1, '#ffffff') });
    if (cold) { for (let i = 1; i < r.n - 1; i += 2) { const e = i * 3, j = ((i * 7919) % 13) / 13; view.put('ice', r.p[e] + (j - .5) * .07, r.p[e + 1] + (((i * 31) % 7) / 7 - .5) * .07, r.p[e + 2] + view.LIFT, [.17 + j * .05, .16, .17 + (1 - j) * .05], '#ffffff', i) } for (const q of r.pins) view.put('ice', q.x, q.y, .1, [.43, .26, .43], '#ffffff'); view.label(r.ice - w.gone, r.p[mid], r.p[mid + 1], r.p[mid + 2] + .35, .62) }
    if (w.left.some(o => o.lock === r.id)) view.put('key', r.p[mid], r.p[mid + 1] - .05, r.p[mid + 2] + view.LIFT + .2, 1.15, '#fff', .5);
  }
  if (hold && !hold.drag) for (let s = 0; s < w.w * w.h; s++) if (empty(w, s)) view.put('halo', ...slotAt(w, s), .02, 1, '#ffe27a');
  if (hold?.drag && hold.at) { const s = nearest(...hold.at, .75, s => empty(w, s)); if (s !== null) view.put('halo', ...slotAt(w, s), .02, 1, '#ffe27a') }
  for (const l of leaving) usedTubes.add(l.id).add(l.id + (l.cut ? 20 : 0)); leaving = leaving.filter(l => leave(l, dt));
  if (snip) { live = true; snip.t += dt; const {r, i} = snip, f = snip.t / .42, x = r.p[i * 3], y = r.p[i * 3 + 1]; view.cut(x, y + .02, r.p[i * 3 + 2] + .3 + Math.max(0, .5 - f) * 1.4, -snip.turn, f < .6 ? .55 : Math.max(.04, .55 - (f - .6) * 2.4)); if (f > .82 && !snip.done) { snip.done = true; tone(2400, 1500, 0, .05, .1, 'square'); take(w, r); view.burst(x, y, .4, 14, [COLORS[r.color], '#ffffff']); gone(r, i) } if (f > 1.15) snip = null }
  const sparks = view.sparks(dt); view.end(usedTubes); view.render(); return live || leaving.length > 0 || sparks > 0;
}

// a pin is held up and its ropes have come to rest: no point has moved visibly for 20 pictures
let hung = 0, before = [];
function hangs() { if (!hold) { hung = 0; return false } let far = 0; const l = w.left.flatMap(r => [...r.p]); if (l.length !== before.length) far = 1; else for (let i = 0; i < l.length; i++) far = Math.max(far, Math.abs(l[i] - before[i])); before = l; hung = far < 1e-4 ? hung + 1 : 0; return hung > 20 }
function wakeUp() { if (!raf) { last = now(); raf = requestAnimationFrame(tick) } }
function tick() { // nothing is drawn while nothing moves, also while a pin is held up
  raf = 0; if (!w || paused) return; const t = now(), real = (t - last) / 1000, dt = Math.min(.05, real); last = t;
  if (real > .028 && real < 1) { if ((slow += real > .12 ? 5 : real > .042 ? 2 : 1) > 24) { slow = 0; view.simple(real > .042) } } else if (slow) slow = Math.max(0, slow - .5);
  rest60 = Math.min(4, rest60 + dt * 60 * self.test.speed); let n = 0; while (rest60 >= 1 && n++ < 4 * self.test.speed) { rest60--; for (const r of frame(w)) gone(r) }
  view.sharp(false); if (draw(dt) || !w.still && !hangs()) raf = requestAnimationFrame(tick); else if (view.sharp(true)) view.render(); view.rest();
}
kit.canvas.addEventListener('webglcontextrestored', () => { view.restore(); wakeUp() });
document.fonts?.load('700 60px Fredoka').then(() => { view.forget(); if (w) wakeUp() });
self.test = {speed: 1, clock: n => { time = n }, ready: (l, challenge) => !!w && level === l && tough === !!challenge && kit.playing && w.still && !raf, spot: s => view.screen(...slotAt(w, s), .1), pin: (r, k) => w.ropes[r].pins[k].s, has: r => w.left.some(o => o.id === r), at: (x, y) => view.screen(x, y, .1), calm: () => w.still && !raf, get w() { return w }}; // for test.mjs
