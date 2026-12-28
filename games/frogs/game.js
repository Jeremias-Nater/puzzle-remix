// Hungry Frogs: tap a frog, it rides around the picture once and licks away the pixels of its colour.
import {play, now, tone, buzz, calm} from './kit.js';
import {COUNT, PLACES, BELT, parse, stops, sight} from './rules.js';

const COLORS = {a: '#e8323c', b: '#ff8a1f', c: '#ffd92e', d: '#35b04a', e: '#4cc9f0', f: '#2c5be0', g: '#9148e0', h: '#ff86c0', i: '#99572b', j: '#f7f3ea', k: '#3a3547', l: '#a3a9b8'};
const INK = '#1b2030', GOLD = '#ffd23f', TONGUE = '#ff5d7e', LIGHT = 'bcehjl'; // LIGHT: colours that carry dark numbers
const LAP = 4.4, HOP = .055, MOST = 7; // seconds for a lap; the jump onto the stream, in laps; places at the most
const mini = (c, more) => `<svg viewBox="0 0 40 40"><g fill="${c}"><circle cx="13" cy="13" r="6"/><circle cx="27" cy="13" r="6"/><rect x="6" y="13" width="28" height="21" rx="10"/></g><g fill="#fff"><circle cx="13" cy="12.500" r="3.600"/><circle cx="27" cy="12.500" r="3.600"/></g><g fill="${INK}"><circle cx="13" cy="12.500" r="1.800"/><circle cx="27" cy="12.500" r="1.800"/></g>${more}</svg>`;
const ICON = {
  place: '<svg viewBox="0 0 40 40"><path d="M20 22L36 15A17 13 0 1 1 28 10z" fill="#4fc27a"/><path d="M19 17v12M13 23h12" stroke="#ffd23f" stroke-width="4.500" stroke-linecap="round"/></svg>',
  pick: mini('#ff8a1f', '<path d="M20 38V24M14 29l6-6 6 6" fill="none" stroke="#ffd23f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'),
  feast: mini('#ff86c0', '<path d="M12 21h16q-2 9-8 9t-8-9z" fill="#1b2030"/><path d="M20 26v11" stroke="#ff5d7e" stroke-width="5" stroke-linecap="round"/>'),
};
const kit = play({
  id: 'frogs', name: {en: 'Hungry Frogs', de: 'Hungrige Frösche'}, levels: COUNT, start, resize,
  pause(on) { paused = on; last = 0; dirty() },
  powers: [
    {id: 'place', name: {en: 'Extra place', de: 'Extra Platz'}, icon: ICON.place, price: 40},
    {id: 'pick', name: {en: 'Send any frog', de: 'Beliebigen Frosch losschicken'}, icon: ICON.pick, price: 30},
    {id: 'feast', name: {en: 'A frog eats at once', de: 'Ein Frosch frisst sofort'}, icon: ICON.feast, price: 50},
  ],
  power(id) { // false: nothing happened, so it costs nothing
    if (!w || over) return false;
    if (id === 'place') { if (wait.length >= MOST) return false; wait.push(null); layout(); dirty(); return true }
    if (id === 'pick' && belt.length >= BELT) { full(); return false }
    kit.hint(id === 'pick' ? {en: 'Tap any frog. It goes next.', de: 'Tippe auf irgendeinen Frosch. Er ist als Nächster dran.'} : {en: 'Tap the frog that may eat everything at once.', de: 'Tippe auf den Frosch, der sofort alles fressen darf.'});
    layout(); dirty(); return new Promise(ok => { choosing = {id, ok} });
  },
  cancel() { choose(false) },
  revive: {name: {en: 'Extra place', de: 'Extra Platz'}, price: 40, go() { const f = lost; lost = null; over = false; wait.push(null); layout(); sit(f); last = 0; dirty() }},
});
function choose(done) { const c = choosing; if (!c) return; choosing = null; c.ok(done); kit.hint(''); layout(); dirty() }

/* ---------- the level ---------- */
let levels = null;
function levelText(l) { // all levels are one small file
  if (!levels) { levels = fetch('levels.txt').then(r => { if (!r.ok) throw Error(r.status); return r.text() }).then(x => x.trim().split('\n')); levels.catch(() => { levels = null }) }
  return levels.then(a => a[l]);
}
let lv = 0, round = 0, w = 0, h = 0, cells = [], queues = [], wait = [], belt = [], left = 0;
let over = false, lost = null, paused = false, choosing = null, rush = false, most = 0, taps = 0; // most: places that were taken at once
let licks = [], gone = [], shake = 0, slide = [], speed = 1;
async function start(l) {
  const own = ++round; let text; w = 0; choosing = null;
  for (;;) {
    try { text = await levelText(l); break } catch (e) { kit.hint({en: 'Waiting for the internet …', de: 'Warte auf Internet …'}); await new Promise(r => setTimeout(r, 2000)) }
    if (own !== round) return;
  }
  if (own !== round) return;
  ({w, h, cells, queues} = parse(text)); lv = l; wait = Array(PLACES).fill(null); belt = []; licks = []; gone = []; slide = queues.map(() => -1e9); left = cells.filter(c => c !== '.').length;
  over = rush = false; lost = null; most = taps = 0; last = 0; help(); dirty(); return {hard: l % 10 === 9};
}
function help() {
  if (choosing) return;
  kit.hint(lv === 0 ? (!taps ? {en: 'Tap a frog. It eats pixels of its colour.', de: 'Tippe auf einen Frosch. Er frisst Pixel in seiner Farbe.'} : '')
    : lv === 1 && taps < 3 ? {en: 'A frog that is still hungry waits. When all places are taken, there is no room for the next one.', de: 'Wer noch Hunger hat, wartet. Sind alle Plätze besetzt, hat der Nächste keinen Platz mehr.'}
    : lv === 2 && taps < 3 ? {en: 'Waiting frogs can go again: tap them.', de: 'Wartende Frösche können nochmal los: Tippe sie an.'} : '');
  layout();
}
function full() { shake = now(); sfx('no'); dirty() } // the stream is full
function launch(f, from) {
  const u = Math.min(-HOP, ...belt.map(b => b.u - gap)); belt.push({c: f.c, n: f.n, u, from, next: 0, eats: 0}); taps++; sfx('jump'); buzz(8); help(); dirty();
}
function tapQueue(i, k = 0) {
  if (belt.length >= BELT) return full();
  const f = queues[i][k]; if (!f) return; launch(f, queueSpot(i, k)); queues[i].splice(k, 1); slide[i] = k ? -1e9 : now();
}
function tapWait(i) { const f = wait[i]; if (!f) return; if (belt.length >= BELT) return full(); launch(f, waitSpot(i)); wait[i] = null }
function sit(f) { // back from the lap and still hungry
  const i = wait.indexOf(null);
  if (i < 0) { over = true; lost = f; belt = belt.filter(b => b !== f); buzz([30, 50, 30]); kit.lose({en: 'No place left', de: 'Kein Platz mehr frei'}, {en: 'Too many hungry frogs are waiting.', de: 'Es warten zu viele hungrige Frösche.'}); return }
  belt = belt.filter(b => b !== f); wait[i] = {c: f.c, n: f.n, t: now()}; most = Math.max(most, wait.filter(x => x).length); sfx('sit');
}
function eat(i, from, delay = 0, of = null) { // from: a function that says where the mouth is
  const t = now() + delay; licks.push({i, c: cells[i], t, from, of}); cells[i] = '.'; left--;
  if (!left) { over = true; const own = round; setTimeout(() => { if (own === round) kit.win(most <= 3 ? 3 : most <= 4 ? 2 : 1) }, delay + 420) }
}
function feast(f, x, y) { // eats from the outside to the inside, whatever is in the way
  const edge = i => Math.min(i % w, w - 1 - i % w, i / w | 0, h - 1 - (i / w | 0)), all = cells.map((c, i) => i).filter(i => cells[i] === f.c).sort((a, b) => edge(a) - edge(b)).slice(0, f.n), step = Math.min(40, 900 / all.length);
  all.forEach((i, k) => { eat(i, () => [x, y], k * step); setTimeout(() => sfx('eat', k), k * step) }); gone.push({c: f.c, n: 0, x, y, t: now() + all.length * step + 150});
}
function finished(f) { const [x, y] = place(f.u); gone.push({c: f.c, n: 0, x, y, t: now()}); belt = belt.filter(b => b !== f); sfx('happy') }

function step(dt) {
  if (!queues.some(q => q.length) && !rush && belt.length + wait.filter(f => f).length <= wait.length) rush = true; // nothing can go wrong any more: the rest goes by itself
  if (rush && belt.length < BELT) { const see = new Set(); for (let p = 0; p < stops(w, h); p++) { const i = sight({w, h, cells}, p); if (i >= 0) see.add(cells[i]) } const i = wait.findIndex(f => f && see.has(f.c) && now() - f.t > 200); if (i >= 0) tapWait(i) }
  for (const f of [...belt]) {
    f.u += dt / LAP * (rush ? 1.7 : 1);
    while (f.next < stops(w, h) && f.u >= stopAt(f.next) && !over) { const i = sight({w, h, cells}, f.next++); if (i >= 0 && cells[i] === f.c) { eat(i, () => f.n ? place(f.u) : [f.x, f.y], 0, f); sfx('eat', f.eats++); if (!--f.n) { [f.x, f.y] = place(f.u); finished(f); break } } }
    if (f.n && f.u >= 1 && !over) sit(f);
  }
}

/* ---------- where things are ---------- */
let g = null, W = 0, H = 0, F = 40, cell = 10, px = 0, py = 0, side = 20, gap = .1, len = 1, rows = 3, waitY = 0, queueY = 0, art = null; // F: a frog; px, py: the picture; side: from the picture to the middle of the stream
function resize() { g = kit.fit2d(); W = innerWidth; H = innerHeight; layout(); dirty() }
function layout() {
  if (!g || !w) return;
  const a = kit.area(); F = Math.min(48, a.w * .125, a.h * .085); rows = a.h > 520 ? 3 : 2;
  const below = F * 1.3 + 10 + rows * F * 1.12 + F * .4, B = Math.min(a.w, a.h - below), stream = F * 1.02; side = stream / 2 + 3;
  cell = Math.min((B - 2 * stream - 6) / w, (B - 2 * stream - 6) / h, 26); const pw = w * cell, ph = h * cell, spare = Math.max(0, a.h - below - ph - 2 * stream - 6);
  px = W / 2 - pw / 2; py = a.y + stream + 3 + spare * .4; len = 2 * (pw + ph) + 8 * side; gap = F * 1.04 / len;
  waitY = py + ph + stream + 3 + 8 + F * .65 + spare * .25; queueY = waitY + F * 1.3 + spare * .15; paintArt();
}
const waitSpot = i => { const n = wait.length, d = Math.min(F * 1.32, (W - 16) / n); return [W / 2 + (i - (n - 1) / 2) * d, waitY] };
const queueSpot = (i, k) => [W / 2 + (i - (queues.length - 1) / 2) * F * 1.6, queueY + k * F * 1.12];
function stopAt(p) { // when a frog passes stop p, in laps
  const pw = w * cell, ph = h * cell; let s = side;
  if (p < w) s += (p + .5) * cell; else if ((p -= w) < h) s += pw + 2 * side + (p + .5) * cell; else if ((p -= h) < w) s += pw + ph + 4 * side + (p + .5) * cell; else s += 2 * pw + ph + 6 * side + (p - w + .5) * cell;
  return s / len;
}
function place(u) { // the point on the stream, with round corners
  const a = w * cell + 2 * side, b = h * cell + 2 * side, x0 = px - side, y0 = py - side, C = [[x0, y0 + b], [x0 + a, y0 + b], [x0 + a, y0], [x0, y0]], D = [[1, 0], [0, -1], [-1, 0], [0, 1]], L = [a, b, a, b], r = side;
  let s = Math.max(0, Math.min(.9999, u)) * len, k = 0; while (s > L[k]) s -= L[k++];
  const at = (k, s) => [C[k][0] + D[k][0] * s, C[k][1] + D[k][1] * s], bend = (k, t) => { const p = at((k + 3) % 4, L[(k + 3) % 4] - r), c = C[k], q = at(k, r); return [0, 1].map(i => p[i] * (1 - t) ** 2 + 2 * c[i] * t * (1 - t) + q[i] * t * t) };
  return s < r ? bend(k, .5 + s / r / 2) : s > L[k] - r ? bend((k + 1) % 4, (s - L[k] + r) / r / 2) : at(k, s);
}
function paintArt() { // the picture on a canvas of its own; eaten pixels are wiped out of it
  const k = g.getTransform().a; art = document.createElement('canvas'); art.width = Math.ceil(w * cell * k) || 1; art.height = Math.ceil(h * cell * k) || 1; const c = art.getContext('2d'); c.scale(k, k);
  cells.forEach((x, i) => { if (x !== '.') pixel(c, i % w * cell, (i / w | 0) * cell, cell, x) });
}
function pixel(c, x, y, s, col) {
  const r = s * .2, m = s * .035; c.fillStyle = COLORS[col]; c.beginPath(); c.roundRect(x + m, y + m, s - 2 * m, s - 2 * m, r); c.fill();
  c.fillStyle = '#00000026'; c.fillRect(x + m + r * .5, y + s * .82, s - 2 * m - r, s * .13); c.fillStyle = '#ffffff55'; c.fillRect(x + m + r * .7, y + s * .1, s - 2 * m - r * 1.4, s * .14);
}

kit.canvas.addEventListener('pointerdown', e => {
  if (e.button || !kit.playing || !w || over || paused) return;
  let hit = null, bd = F * .85; const near = (p, f) => { const d = Math.max(Math.abs(p[0] - e.clientX), Math.abs(p[1] - e.clientY)); if (d < bd) { bd = d; hit = f } };
  wait.forEach((f, i) => { if (f) near(waitSpot(i), {i, f, wait: true}) });
  queues.forEach((q, i) => q.forEach((f, k) => { if (k < (choosing ? rows : 1)) near(queueSpot(i, k), {i, k, f}) }));
  if (!choosing) { // the whole queue is a big button for its first frog
    if (!hit && e.clientY > queueY - F * .6 && e.clientY < queueY + rows * F * 1.12) queues.forEach((q, i) => { if (q.length && Math.abs(queueSpot(i, 0)[0] - e.clientX) < F * .75) hit = {i, k: 0} });
    if (hit) hit.wait ? tapWait(hit.i) : tapQueue(hit.i, hit.k); return;
  }
  if (!hit) return;
  if (choosing.id === 'pick') { if (belt.length >= BELT) return full(); hit.wait ? tapWait(hit.i) : tapQueue(hit.i, hit.k) }
  else { const p = hit.wait ? waitSpot(hit.i) : queueSpot(hit.i, hit.k); if (hit.wait) wait[hit.i] = null; else { queues[hit.i].splice(hit.k, 1); if (!hit.k) slide[hit.i] = now() } feast(hit.f, ...p) }
  choose(true);
});

/* ---------- drawing ---------- */
const ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
function frog(x, y, s, f, o = {}) { // o: hidden, look [x, y], open (mouth), happy, glow, dim
  const col = o.hidden ? '#6f8f8d' : COLORS[f.c], dark = o.hidden || LIGHT.includes(f.c) ? INK : '#fff';
  g.save(); g.translate(x, y); g.scale(s, s); if (o.dim) g.globalAlpha = o.dim;
  const body = () => { g.beginPath(); g.arc(-.23, -.27, .17, 0, 7); g.arc(.23, -.27, .17, 0, 7); g.roundRect(-.45, -.3, .9, .74, .3); g.fill() };
  g.fillStyle = o.glow ? GOLD : '#00000055'; g.save(); if (o.glow) g.scale(1.12, 1.12); else g.translate(0, .05); body(); g.restore();
  g.fillStyle = col; body(); g.fillStyle = '#ffffff38'; g.beginPath(); g.ellipse(0, -.2, .3, .06, 0, 0, 7); g.fill();
  const [lx, ly] = o.look || [0, -.03];
  if (o.happy) { g.strokeStyle = dark; g.lineWidth = .06; g.lineCap = 'round'; g.beginPath(); for (const e of [-.23, .23]) { g.moveTo(e - .09, -.24); g.quadraticCurveTo(e, -.4, e + .09, -.24) } g.stroke() }
  else for (const e of [-.23, .23]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(e, -.28, .115, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(e + lx, -.28 + ly, .06, 0, 7); g.fill() }
  if (o.open) { g.fillStyle = INK; g.beginPath(); g.ellipse(0, -.04, .11, .08, 0, 0, 7); g.fill() }
  else { g.strokeStyle = dark; g.lineWidth = .045; g.lineCap = 'round'; g.beginPath(); g.moveTo(-.12, -.08); g.quadraticCurveTo(0, o.sad ? -.16 : 0, .12, -.08); g.stroke() }
  if (f.n || o.hidden) { g.fillStyle = dark; g.font = '700 .4px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.hidden ? '?' : f.n, 0, .22) }
  g.restore();
}
function pad(x, y, s, a = 1, notch = -.5) { g.fillStyle = '#2f9e5f'; g.globalAlpha = a; g.beginPath(); g.moveTo(x, y); g.ellipse(x, y, s * .56, s * .5, 0, notch + .28, notch - .28 + Math.PI * 2); g.closePath(); g.fill(); g.globalAlpha = 1 }
let queued = false, last = 0;
const dirty = () => { if (!queued) { queued = true; requestAnimationFrame(frame) } }; // draws only when something moves: saves battery
let flow = 0; // how far the water has moved
function frame() {
  queued = false; const n = now(); let more = false; if (!g) return; g.clearRect(0, 0, W, H); if (!w) return;
  const dt = last ? Math.min(.05, (n - last) / 1000) * speed : 0; last = n;
  if (belt.length && !over && !paused && kit.playing) { step(dt); flow += dt; more = true } else if (rush && !over && kit.playing && !paused) { step(0); more = true }
  const pw = w * cell, ph = h * cell, st = 2 * side - 3;
  // the stream and the island in it
  g.fillStyle = '#2b86a8'; g.beginPath(); g.roundRect(px - side - st / 2, py - side - st / 2, pw + 2 * side + st, ph + 2 * side + st, st * .75); g.fill();
  g.strokeStyle = '#ffffff30'; g.lineWidth = 3; g.lineCap = 'round'; g.setLineDash([F * .3, F * .55]); g.lineDashOffset = -(flow / LAP * len) % (F * .85);
  for (const off of [-.27, .27]) { const d = side + off * st; g.beginPath(); g.moveTo(px, py + ph + d); g.lineTo(px + pw, py + ph + d); g.arcTo(px + pw + d, py + ph + d, px + pw + d, py + ph, d); g.lineTo(px + pw + d, py); g.arcTo(px + pw + d, py - d, px + pw, py - d, d); g.lineTo(px, py - d); g.arcTo(px - d, py - d, px - d, py, d); g.lineTo(px - d, py + ph); g.arcTo(px - d, py + ph + d, px, py + ph + d, d); g.stroke() }
  g.setLineDash([]); g.fillStyle = '#34797a'; g.beginPath(); g.roundRect(px - 3, py - 3, pw + 6, ph + 6, 8); g.fill();
  const no = n - shake, dx = no < 300 && !calm ? Math.sin(no / 20) * 5 * (1 - no / 300) : 0; if (no < 300) more = true;
  g.textBaseline = 'middle';
  // the picture
  for (const l of licks) if (!l.off && n >= l.t + 45) { l.off = true; art.getContext('2d').clearRect(l.i % w * cell, (l.i / w | 0) * cell, cell, cell) }
  if (art) g.drawImage(art, px, py, art.width / g.getTransform().a, art.height / g.getTransform().a);
  // places to wait
  const taken = wait.filter(f => f).length;
  wait.forEach((f, i) => { const [x, y] = waitSpot(i); g.fillStyle = f && taken >= wait.length ? '#a03a48' : '#185256'; const b = Math.min(F * .6, (W - 16) / wait.length / 2 - 1.5); g.beginPath(); g.roundRect(x - b, y - F * .6, 2 * b, F * 1.2, F * .3); g.fill(); pad(x, y + F * .08, Math.min(F, b * 1.7), f ? .9 : .35) });
  const [bx, by] = [px - side + dx, py + ph + side];
  wait.forEach((f, i) => { if (!f) return; const [x, y] = waitSpot(i), k = calm ? 1 : ease((n - f.t) / 230), [sx, sy] = place(1); if (k < 1) more = true; frog(sx + (x - sx) * k, sy + (y - sy) * k - Math.sin(k * Math.PI) * F * .7, F, f, {glow: choosing}) });
  // queues
  queues.forEach((q, i) => {
    const s = calm ? 0 : 1 - ease((n - slide[i]) / 200); if (s > 0) more = true;
    for (let k = Math.min(rows, q.length) - 1; k >= 0; k--) { const [x, y] = queueSpot(i, k); frog(x, y + s * F * 1.12, k ? F * .86 : F, q[k], {hidden: q[k].hidden && k, glow: choosing, dim: k && !choosing ? .75 : 1}) }
    if (q.length > rows) { const [x, y] = queueSpot(i, rows); g.fillStyle = '#a9cfc8'; g.font = `600 ${F * .36}px Fredoka, sans-serif`; g.textAlign = 'center'; g.fillText('+' + (q.length - rows), x, y - F * .32) }
  });
  // frogs on the stream, the first one on top
  for (const f of [...belt].reverse()) {
    if (f.u < 0) { const k = calm ? 1 : ease(1 + f.u / HOP), [x, y] = place(0); frog(f.from[0] + (x - f.from[0]) * k, f.from[1] + (y - f.from[1]) * k - Math.sin(k * Math.PI) * F * .8, F, f); continue }
    const [x, y] = place(f.u), mx = Math.max(px, Math.min(px + pw, x)) - x, my = Math.max(py, Math.min(py + ph, y)) - y, d = Math.hypot(mx, my) || 1; pad(x, y + F * .06, F * 1.05, 1, f.u * -6.28);
    frog(x, y, F, f, {look: [mx / d * .05, my / d * .05], open: licks.some(l => l.of === f)});
  }
  if (lost) { const [x, y] = place(1); frog(x, y, F, lost, {sad: true}) }
  // the number of frogs on the stream stands where they get on
  { const x = Math.max(6, bx - F * .1), y = Math.min(by + F * .98, waitY - F * .95); if (y > by + F * .6) { g.textAlign = 'left'; g.fillStyle = belt.length >= BELT ? GOLD : '#a9cfc8'; g.font = `600 ${F * .34}px Fredoka, sans-serif`; g.fillText(belt.length + '/' + BELT, x, y) } }
  // tongues, each with its pixel on the way back
  licks = licks.filter(l => n - l.t < 170);
  for (const l of licks) {
    more = true; const t = (n - l.t) / 170; if (t < 0) continue; const [x, y] = l.from(), tx = px + (l.i % w + .5) * cell, ty = py + ((l.i / w | 0) + .5) * cell, k = t < .28 ? t / .28 : 1 - (t - .28) / .72, ex = x + (tx - x) * k, ey = y - F * .04 + (ty - y) * k;
    g.strokeStyle = TONGUE; g.lineWidth = Math.max(3, F * .1); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y - F * .04); g.lineTo(ex, ey); g.stroke(); if (t > .28) pixel(g, ex - cell * .4, ey - cell * .4, cell * .8, l.c);
  }
  // full frogs jump off
  gone = gone.filter(f => n - f.t < 450);
  for (const f of gone) { more = true; const t = Math.max(0, (n - f.t) / 450); frog(f.x, f.y - Math.sin(t * Math.PI * .6) * F * 1.1, F * (1 + t * .25), f, {happy: true, dim: 1 - t * t}) }
  if (more) dirty(); else last = 0;
}

/* ---------- sound ---------- */
let lastEat = 0;
function sfx(k, i = 0) {
  if (k === 'eat') { const n = now(); if (n - lastEat < 35) return; lastEat = n; const f = 380 * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12 + Math.min(3, i / 5 | 0) * .5); tone(f, f * 1.3, 0, .07, .09); if (i % 3 === 0) buzz(4) }
  else if (k === 'jump') tone(260, 620, 0, .13, .13);
  else if (k === 'sit') tone(300, 180, 0, .16, .14, 'triangle');
  else if (k === 'happy') [660, 990].forEach((f, i) => tone(f, f * 1.05, i * .07, .14, .1));
  else tone(170, 120, 0, .12, .16, 'triangle');
}
// for test.mjs: where to tap for a letter of a solution, and whether the stream is empty
self.test = {spot: t => t < 'a' ? queueSpot(+t, 0) : waitSpot(t.charCodeAt(0) - 97), idle: () => !belt.length, get left() { return left }, set speed(x) { speed = x }, get rush() { return rush }};
