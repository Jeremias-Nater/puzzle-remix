// Piggy Pixels: tap a pig, it rides around the picture once and shoots away the cubes of its colour.
import {play, now, tone, buzz, calm} from './kit.js';
import {COUNT, CHALLENGE, PLACES, BELT, grade, parse, stops, sight} from './js/rules.js';
import {COLORS} from './js/colors.js';
import {renderer, look, mul} from './js/gl.js';
import {pace} from './js/pace.js';
import {cube, slab, belt as conveyor, pig, sphere} from './js/meshes.js';

const LAP = 4.8, HOP = .06, MOST = 7; // seconds for a lap; the jump onto the belt, in laps; places at the most
const RGB = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16) / 255)])), hex = v => [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16) / 255);
const THEME = {ground: hex('#3f3a68'), plate: hex('#56518a'), pit: hex('#2c2847'), belt: hex('#a6b4e8')}, RED = hex('#ff2f52'), MYSTERY = hex('#6b5a9e'), PALE = hex('#e6eaff'), GOLD = hex('#ffd23f');
const mini = (c, more) => `<svg viewBox="0 0 40 40"><g fill="${c}"><path d="M7 7l9 4-7 7zM33 7l-9 4 7 7z"/><ellipse cx="20" cy="21" rx="14.500" ry="13"/></g><ellipse cx="20" cy="25" rx="6.500" ry="4.800" fill="#fff" fill-opacity=".55"/><g fill="#2a2238"><circle cx="13" cy="18" r="2.200"/><circle cx="27" cy="18" r="2.200"/><ellipse cx="17.800" cy="25" rx="1.200" ry="1.800"/><ellipse cx="22.200" cy="25" rx="1.200" ry="1.800"/></g>${more}</svg>`;
const ICON = {
  place: '<svg viewBox="0 0 40 40"><rect x="4" y="4" width="32" height="32" rx="9" fill="#8fa2ff"/><rect x="8" y="8" width="24" height="24" rx="6" fill="#4c5cb0"/><path d="M20 12v16M12 20h16" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/></svg>',
  super: mini('#ff8a1c', '<g fill="#ffd23f"><circle cx="6" cy="33" r="3.500"/><circle cx="20" cy="36.500" r="3.500"/><circle cx="34" cy="33" r="3.500"/></g>'),
};
const kit = play({
  id: 'piggy', name: {en: 'Piggy Pixels', de: 'Piggy Pixels'}, levels: COUNT, hard: l => grade(l), challenge: CHALLENGE, start, resize,
  pause(on) { paused = on; last = 0; dirty() },
  powers: [
    {id: 'place', name: {en: 'Extra place', de: 'Extra Platz'}, icon: ICON.place, price: 40},
    {id: 'super', name: {en: 'Super pig: one colour is gone', de: 'Superschwein: Eine Farbe ist weg'}, icon: ICON.super, price: 50},
  ],
  power(id) { // false: nothing happened, so it costs nothing
    if (!w || over) return false;
    if (id === 'place') { if (wait.length >= MOST) return false; wait.push(null); fresh = now(); dirty(); return true }
    kit.hint({en: 'Tap a pig: all cubes of its colour go, and all pigs of this colour too.', de: 'Tippe auf ein Schwein: Alle Würfel seiner Farbe verschwinden, und alle Schweine dieser Farbe auch.'});
    layout(); dirty(); return new Promise(ok => { choosing = {ok} });
  },
  cancel() { choose(false) },
  revive: {name: {en: '2 extra places', de: '2 Extra Plätze'}, price: 40, go() { const f = lost; lost = null; over = false; wait.push(null, null); /* one for the pig that had none, one free: others may still be on the belt */ fresh = now(); sit(f); last = 0; dirty() }},
});
function choose(done) { const c = choosing; if (!c) return; choosing = null; c.ok(done); kit.hint(''); layout(); dirty() }

/* ---------- the level ---------- */
const files = {};
function levelText(l, name) { // all levels of a set are one small file
  if (!files[name]) { files[name] = fetch(name).then(r => { if (!r.ok) throw Error(r.status); return r.text() }).then(x => x.trim().split('\n')); files[name].catch(() => { delete files[name] }) }
  return files[name].then(a => a[l]);
}
let secret = false, lv = 0, round = 0, w = 0, h = 0, cells = [], shown = [], queues = [], wait = [], belt = [], left = 0; // cells: the rules' picture; shown: what is still to be seen, until the ball arrives
let over = false, lost = null, paused = false, choosing = null, rush = false, most = 0, taps = 0; // most: places that were taken at once
let balls = [], gone = [], bits = [], bump = [], pops = [], slide = [], shake = 0, fresh = 0, born = 0, speed = 1;
async function start(l, challenge) {
  const own = ++round; let line; w = 0; choosing = null;
  for (;;) {
    try { line = await levelText(l, challenge ? 'challenge.txt' : 'levels.txt'); break } catch (e) { kit.hint({en: 'Waiting for the internet …', de: 'Warte auf Internet …'}); await new Promise(r => setTimeout(r, 2000)) }
    if (own !== round) return;
  }
  if (own !== round) return; const hard = grade(l, challenge) > 0;
  ({w, h, cells, queues} = parse(line)); shown = [...cells]; lv = challenge ? -1 : l; secret = l === 43 && queues.some(q => q.some(f => f.hidden)); wait = Array(PLACES).fill(null); belt = []; balls = []; gone = []; bits = []; pops = []; bump = cells.map(() => -1e9); slide = queues.map(() => -1e9); left = cells.filter(c => c !== '.').length;
  over = rush = false; lost = null; most = taps = 0; last = fresh = 0; born = now(); built = ''; help(); dirty(); return {hard};
}
function help() {
  if (choosing) return;
  kit.hint(lv === 0 ? (!taps ? {en: 'Tap a pig. It shoots cubes of its colour.', de: 'Tippe auf ein Schwein. Es schiesst Würfel in seiner Farbe ab.'} : '')
    : lv === 1 && taps < 3 ? {en: 'A pig with shots left waits. When all 5 places are taken, the next one has no room.', de: 'Wer noch Schüsse hat, wartet. Sind alle 5 Plätze besetzt, ist für den Nächsten kein Platz.'}
    : lv === 2 && taps < 3 ? {en: 'Waiting pigs can go again: tap them.', de: 'Wartende Schweine können nochmal los: Tippe sie an.'}
    : secret && taps < 3 ? {en: 'A pig with a ? shows its colour once it is in front.', de: 'Ein Schwein mit ? zeigt seine Farbe, sobald es vorne steht.'} : '');
  layout();
}
function full() { shake = now(); sfx('no'); buzz([8, 30, 8]); dirty() }
function launch(f, from) { const u = Math.min(-HOP, ...belt.map(b => b.u - gap)); belt.push({c: f.c, n: f.n, u, from, next: 0, hits: 0, shot: -1e9}); taps++; sfx('jump'); buzz(10); help(); dirty() }
function tapQueue(i) { if (belt.length >= BELT) return full(); if (!queues[i].length) return; launch(queues[i].shift(), queueAt(i, 0)); slide[i] = now() }
function tapWait(i) { const f = wait[i]; if (!f) return; if (belt.length >= BELT) return full(); launch(f, waitAt(i)); wait[i] = null }
function sit(f) { // back from the lap with shots left
  const i = wait.indexOf(null); belt = belt.filter(b => b !== f);
  if (i < 0) { over = true; lost = f; buzz([30, 50, 30]); kit.lose({en: 'No place left', de: 'Kein Platz mehr frei'}, {en: 'All waiting places are taken.', de: 'Alle Warteplätze sind besetzt.'}); return }
  wait[i] = {c: f.c, n: f.n, t: now()}; most = Math.max(most, wait.filter(x => x).length); sfx('sit');
}
const cubeAt = i => [(i % w + .5 - w / 2) * cell, cell * .5, ((i / w | 0) + .5 - h / 2) * cell];
function shoot(i, from, delay = 0, k = 0) { // the rules count at once, the cube goes when the ball gets there
  const to = cubeAt(i), t = now() + delay; balls.push({i, c: cells[i], t, end: t + Math.max(70, Math.min(240, Math.hypot(to[0] - from[0], to[2] - from[2]) * 26)), from, to, k}); cells[i] = '.'; left--;
  if (!left) { over = true; const own = round; setTimeout(() => { if (own === round) kit.win(most <= 3 ? 3 : most <= 4 ? 2 : 1) }, delay + 520) }
}
function hit(b, n) { // a ball arrives
  shown[b.i] = '.'; pops.push({i: b.i, c: b.c, t: n}); sfx('pop', b.k);
  for (const d of [1, -1, w, -w]) if (bump[b.i + d] !== undefined && (Math.abs(d) > 1 || (b.i / w | 0) === ((b.i + d) / w | 0))) bump[b.i + d] = n;
  if (!calm && bits.length < 160) for (let k = 0; k < 3; k++) { const a = Math.random() * 7, v = 1.5 + Math.random() * 2.5; bits.push({x: b.to[0], y: cell * .8, z: b.to[2], vx: Math.cos(a) * v, vy: 4 + Math.random() * 4, vz: Math.sin(a) * v, s: cell * (.22 + Math.random() * .16), c: b.c, t: n, r: a}) }
}
function superPig(f, at) { // shoots away all cubes of its colour, from the outside to the inside, whatever is in the way; the other pigs of this colour go home
  const {c} = f, n = now(), edge = i => Math.min(i % w, w - 1 - i % w, i / w | 0, h - 1 - (i / w | 0)), all = cells.map((x, i) => i).filter(i => cells[i] === c).sort((a, b) => edge(a) - edge(b)), step = Math.min(35, 900 / all.length);
  const leave = (at, turn, own) => gone.push({c, at, turn, t: n + (own ? 200 + all.length * step : 0)});
  wait.forEach((p, i) => { if (p && p.c === c) { leave(waitAt(i), Math.PI, p === f); wait[i] = null } });
  queues.forEach((q, i) => { q.forEach((p, k) => { if (p.c === c && k < rows) leave(queueAt(i, k), Math.PI, p === f) }); const rest = q.filter(p => p.c !== c); if (q[0] !== rest[0]) slide[i] = n; queues[i] = rest });
  for (const p of belt) if (p.c === c) { const [x, z, ox, oz] = place(p.u); leave([x, .2, z], Math.atan2(-ox, -oz)) } belt = belt.filter(p => p.c !== c);
  all.forEach((i, k) => shoot(i, [at[0], .7, at[2] - .5], 150 + k * step, k)); dirty();
}
function step(dt) {
  if (!queues.some(q => q.length) && !rush && belt.length + wait.filter(f => f).length <= wait.length) rush = true; // nothing can go wrong any more: the rest goes by itself
  if (rush && belt.length < BELT) { const see = new Set(); for (let p = 0; p < stops(w, h); p++) { const i = sight({w, h, cells}, p); if (i >= 0) see.add(cells[i]) } const i = wait.findIndex(f => f && see.has(f.c) && now() - f.t > 200); if (i >= 0) tapWait(i) }
  for (const f of [...belt]) {
    f.u += dt / LAP * (rush ? 1.7 : 1);
    while (f.next < stops(w, h) && f.u >= stopAt(f.next) && !over) {
      const i = sight({w, h, cells}, f.next++); if (i < 0 || cells[i] !== f.c) continue; const s = place(f.u); f.shot = now(); shoot(i, [s[0] - s[2] * .6, .75, s[1] - s[3] * .6], 0, f.hits++);
      if (!--f.n) { gone.push({c: f.c, at: [s[0], .2, s[1]], turn: Math.atan2(-s[2], -s[3]), t: now()}); belt = belt.filter(b => b !== f); sfx('happy'); buzz(18); break }
    }
    if (f.n && f.u >= 1 && !over) sit(f);
  }
}

/* ---------- where things are: the picture's middle is 0, x to the right, z to the front, a pig is about 1 wide ---------- */
const SIDE = 1.75, HALF = .7, SPAN = 13.2; // from the picture to the middle of the belt; half its width; room for all waiting places, which leaves the counter at the gate free
const SHARP = 2, STEPS = [[2.7e6, 1], [1.8e6, .75], [1.2e6, .5], [.8e6, .5]]; // screen pixels per css pixel. While something moves: at most so many pixels, and how fine the shadows are; slow devices go down step by step. When it stands still, everything is drawn finely
const rate = pace(STEPS.length, {load() { try { return localStorage['game-piggy-pace'] } catch (e) {} }, save(x) { try { localStorage['game-piggy-pace'] = x } catch (e) {} }});
let gl = null, W = 0, H = 0, k2 = 1, moved = 0, wake = 0, cell = .4, gap = .1, len = 1, rows = 3, view = null, eye = [0, 1, 0], built = '', px = 20, K = 1; // px: screen pixels per unit; K: pigs off the belt are bigger where there is room
const halfW = () => w * cell / 2, halfD = () => h * cell / 2, waitZ = () => halfD() + SIDE + HALF + .72 + .95 * K, queueZ = () => waitZ() + 1.9 * K, row = () => 1.6 * K;
const waitAt = i => { const n = wait.length, d = Math.min(2 * K, SPAN / n); return [(i - (n - 1) / 2) * d + (n > PLACES ? .7 : 0), .16, waitZ()] }, queueAt = (i, k) => [(i - (queues.length - 1) / 2) * 1.9 * K, 0, queueZ() + k * row()];
function stopAt(p) { // when a pig passes stop p, in laps
  const pw = w * cell, ph = h * cell; let s = SIDE;
  if (p < w) s += (p + .5) * cell; else if ((p -= w) < h) s += pw + 2 * SIDE + (p + .5) * cell; else if ((p -= h) < w) s += pw + ph + 4 * SIDE + (p + .5) * cell; else s += 2 * pw + ph + 6 * SIDE + (p - w + .5) * cell;
  return s / len;
}
function place(u) { // a point of the belt: [x, z, and which way is outwards]; round corners, but not where they get on
  const a = w * cell + 2 * SIDE, b = h * cell + 2 * SIDE, x0 = -a / 2, z0 = -b / 2, C = [[x0, z0 + b], [x0 + a, z0 + b], [x0 + a, z0], [x0, z0]], D = [[1, 0], [0, -1], [-1, 0], [0, 1]], L = [a, b, a, b], r = SIDE;
  let s = Math.max(0, Math.min(.99999, u)) * len, k = 0; while (s > L[k]) s -= L[k++];
  const out = i => [-D[i][1], D[i][0]], bend = (i, t) => { // corner i, t from 0 to 1. A quarter of a circle around the corner of the picture
    const p = out((i + 3) % 4), q = out(i), f = t * Math.PI / 2, n = [p[0] * Math.cos(f) + q[0] * Math.sin(f), p[1] * Math.cos(f) + q[1] * Math.sin(f)], m = [C[i][0] - (p[0] + q[0]) * r, C[i][1] - (p[1] + q[1]) * r]; return [m[0] + n[0] * r, m[1] + n[1] * r, ...n] };
  if (s < r && k) return bend(k, .5 + s / r / 2); if (s > L[k] - r && k < 3) return bend((k + 1) % 4, (s - L[k] + r) / r / 2);
  return [C[k][0] + D[k][0] * s, C[k][1] + D[k][1] * s, ...out(k)];
}
const project = (x, y, z) => { const m = view, q = m[3] * x + m[7] * y + m[11] * z + m[15]; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / q * .5 + .5) * W, (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / q * .5) * H] };
function resize() {
  W = innerWidth; H = innerHeight; if (!gl) setup(); layout(); dirty();
}
function sharpen(still) { // sets the size of the canvas
  const full = Math.min(SHARP, devicePixelRatio || 1), less = Math.sqrt(STEPS[rate.step][0] / (W * H)); k2 = still || less > full * .93 ? full : Math.max(1, less);
  const a = Math.round(W * k2), b = Math.round(H * k2); if (kit.canvas.width !== a || kit.canvas.height !== b) { kit.canvas.width = a; kit.canvas.height = b } return k2 === full;
}
function setup() { gl = renderer(kit.canvas); built = ''; if (!gl) return kit.hint({en: 'This device can\'t show 3D pictures.', de: 'Dieses Gerät kann keine 3D-Bilder zeigen.'}); gl.set('cube', cube(.25, 5, false)); gl.set('loose', cube()); gl.set('box', cube(.1, 1)); gl.set('block', cube(.1, 1)); gl.set('pig', pig()); gl.set('line', pig(1)); gl.set('dark', pig(2)); gl.set('ball', sphere()); gl.set('plate', slab(1.6, 1.64, .36, .1, .04)); gl.set('pit', slab(1.5, 1.54, .32, .105, .004)); gl.set('gate', slab(2.1, 2, .3, .62, .1)); gl.set('chip', slab(1, 1, .3, 1, .12)) }
kit.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null }); kit.canvas.addEventListener('webglcontextrestored', () => { setup(); layout(); dirty() });
function layout() { // moves the camera until everything fits into the free part of the screen
  if (!w || !W) return; cell = 10 / Math.max(w, h); len = 2 * (w + h) * cell + 8 * SIDE; gap = 1.3 / len;
  const a = kit.area(); rows = a.h / a.w > 1.35 ? 3 : 2; K = Math.max(1, Math.min(1.32, 1 + (a.h / a.w - 1.4) * .85)); const x = halfW() + SIDE + HALF + .3, top = -halfD() - SIDE - HALF - .3, end = queueZ() + (rows - 1) * row() + 1.25 * K, mid = (top + end) / 2, wide = Math.max(x, 6.6), tilt = .4, f = 1 / Math.tan(.06);
  const see = d => { eye = [0, Math.cos(tilt) * d, mid + Math.sin(tilt) * d]; view = persp(d, f); const P = [[-wide, 0, top], [wide, 0, top], [-wide, 0, end], [wide, 0, end], [0, 1.3, top]].map(p => project(...p)); return [Math.min(...P.map(p => p[0])), Math.max(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[1]))] };
  const persp = (d, f) => { const n = d * .4, r = d * 2.5; return mul(new Float32Array([f * H / W, 0, 0, 0, 0, f, 0, 0, 0, 0, -(r + n) / (r - n), -1, 0, 0, -2 * r * n / (r - n), 0]), look(eye, [0, 0, mid], [0, 1, 0])) };
  let lo = 20, hi = 1200, b; for (let i = 0; i < 24; i++) { const d = (lo + hi) / 2; b = see(d); if (b[1] - b[0] > a.w + 12 || b[3] - b[2] > a.h) lo = d; else hi = d } b = see(hi);
  const dx = (W / 2 - (b[0] + b[1]) / 2) / W * 2, dy = -((a.y + (a.h - b[3] + b[2]) * .42) - b[2]) / H * 2; for (let i = 0; i < 4; i++) { view[i * 4] += dx * view[i * 4 + 3]; view[i * 4 + 1] += dy * view[i * 4 + 3] } // shifted on the screen, so the view stays straight
  px = project(.5, 0, waitZ())[0] - project(-.5, 0, waitZ())[0];
  const key = w + ' ' + h; if (gl && built !== key) { built = key; gl.set('belt', conveyor(s => place(s / len), len, HALF)); }
}

kit.canvas.addEventListener('pointerdown', e => {
  if (e.button || !kit.playing || !w || over || paused) return;
  let hit = null, bd = px * .95 * K; const near = ([x, y, z], f) => { const p = project(x, y + .5, z), d = Math.max(Math.abs(p[0] - e.clientX), Math.abs(p[1] - e.clientY)); if (d < bd) { bd = d; hit = f } };
  wait.forEach((f, i) => { if (f) near(waitAt(i), {i, f, wait: true}) });
  queues.forEach((q, i) => q.forEach((f, k) => { if (k < (choosing ? rows : 1) && !(k && f.hidden)) near(queueAt(i, k), {i, k, f}) }));
  if (!choosing) { // the whole queue is a big button for its first pig
    if (!hit && e.clientY > project(0, .5, queueZ())[1] - px * .8 * K) queues.forEach((q, i) => { if (q.length && Math.abs(project(...queueAt(i, 0))[0] - e.clientX) < px * .95 * K) hit = {i, k: 0} });
    if (hit) hit.wait ? tapWait(hit.i) : tapQueue(hit.i); return;
  }
  if (!hit) return;
  superPig(hit.f, hit.wait ? waitAt(hit.i) : queueAt(hit.i, hit.k));
  choose(true);
});

/* ---------- drawing ---------- */
const ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k), back = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; // back: a little too far, then back
let queued = false, last = 0, flow = 0; // flow: how far the belt has moved
const dirty = () => { if (!queued) { queued = true; requestAnimationFrame(frame) } }; // draws only when something moves: saves battery
document.fonts?.load('700 20px Fredoka').then(() => { gl?.flat.fresh(); dirty() });
function frame(t) {
  queued = false; if (!gl) return; const n = now(); let more = false; if (!w) return;
  const real = last ? Math.min(.05, (n - last) / 1000) : 0, dt = real * speed, run = !over && !paused && kit.playing; last = n;
  if (run && (belt.length || rush)) { step(dt); if (belt.length) flow += dt / LAP * len * (rush ? 1.7 : 1); more = true }
  for (const b of balls) if (n >= b.end && !b.done) { b.done = true; hit(b, n) } balls = balls.filter(b => !b.done);
  const cubes = [], loose = [], pigs = [], dots = [], small = [], plates = [], pits = [], labels = [], put = (a, x, y, z, turn, sx, sy, sz, tilt, c, glow = 0) => a.push(x, y, z, turn, sx, sy, sz, tilt, c[0], c[1], c[2], glow);
  // the picture; at the start its cubes fall into place
  const size = cell * .95, intro = calm ? 1e9 : n - born; if (intro < 900) more = true;
  for (let i = 0; i < shown.length; i++) {
    if (shown[i] === '.') continue; const x = (i % w + .5 - w / 2) * cell, z = ((i / w | 0) + .5 - h / 2) * cell; let s = 1, y = .06;
    if (intro < 900) { const t = (intro - (i % w + h - (i / w | 0)) / (w + h) * 520) / 330; if (t <= 0) continue; s = back(t); y += (1 - ease(t)) * 2.2 }
    const q = n - bump[i]; if (q < 170 && !calm) { const t = Math.sin(q / 170 * Math.PI); s *= 1 + t * .1; y += t * cell * .16; more = true }
    put(cubes, x, y, z, 0, size * s, size * s, size * s, 0, RGB[shown[i]]);
  }
  pops = pops.filter(p => n - p.t < 170);
  for (const p of pops) { more = true; const t = (n - p.t) / 170, s = size * (t < .3 ? 1 + t : 1.3 * (1 - (t - .3) / .7)), [x, , z] = cubeAt(p.i); put(loose, x, .06 + t * cell * .9, z, t * .8, s, s, s, 0, RGB[p.c], .8 * (1 - t)) }
  // the places
  const taken = wait.filter(f => f).length, alarm = taken >= wait.length, beat = alarm && !calm && belt.length ? .5 + .5 * Math.sin(n / 110) : alarm ? .7 : 0;
  wait.forEach((f, i) => { const [x, , z] = waitAt(i), s = i === wait.length - 1 && n - fresh < 260 ? back((n - fresh) / 260) : 1, k = Math.min(K, SPAN / wait.length / 1.72); if (s < 1) more = true; const mix = (a, b, t) => a.map((v, j) => v + (b[j] - v) * t); put(plates, x, 0, z, 0, s * k, 1, s * K, 0, mix(THEME.plate, RED, beat)); put(pits, x, 0, z, 0, s * k, 1, s * K, 0, THEME.pit) });
  const show = (f, x, y, z, turn, s, o = {}) => { put(pigs, x, y, z, turn, s * (o.wide || 1), s * (o.high || 1), s * (o.long || 1), o.tilt || 0, o.hidden ? MYSTERY : RGB[f.c], o.glow || 0); if (f.n || o.hidden) labels.push([o.hidden ? '?' : f.n, x, y + .98 * s, z + .2 * s * Math.cos(turn), s * 1.08, undefined, o.faint]) };
  const glow = choosing ? .35 + (calm ? 0 : .25 * Math.sin(n / 150)) : 0; if (choosing && !calm) more = true;
  wait.forEach((f, i) => { if (!f) return; const [x, y, z] = waitAt(i), t = calm ? 1 : (n - f.t) / 300, k = ease(t), [sx, sz] = place(1), land = n - f.t - 300; if (land < 200) more = true; const q = land > 0 && land < 200 && !calm ? Math.sin(land / 200 * Math.PI) * .16 : 0; show(f, sx + (x - sx) * k, y + Math.sin(k * Math.PI) * 1.6 + .1 * (1 - k), sz + (z - sz) * k, Math.PI, 1.15 + (1.12 * Math.min(K, SPAN / wait.length / 1.6) - 1.15) * k, {wide: 1 + q, high: 1 - q, glow}) });
  // the queues
  queues.forEach((q, i) => {
    const s = calm ? 0 : 1 - back((n - slide[i]) / 260); if (n - slide[i] < 260) more = true;
    for (let k = Math.min(rows, q.length) - 1; k >= 0; k--) { const [x, y, z] = queueAt(i, k); show(q[k], x, y, z + s * row(), Math.PI, (k ? 1.1 : 1.2) * K, {hidden: q[k].hidden && k, glow: glow || (k ? -.1 : 0), faint: k && !choosing ? .45 : 1}) }
    if (q.length > rows) { const [x, , z] = queueAt(i, rows - 1); labels.push(['+' + (q.length - rows), x, 0, z + 1.12 * K, .85 * K, PALE]) }
  });
  // on the belt they look at the picture
  for (const f of belt) {
    if (f.u < 0) { const k = calm ? 1 : ease(1 + f.u / HOP), [x, z] = place(0), a = f.from; show(f, a[0] + (x - a[0]) * k, a[1] + (.62 - a[1]) * k + Math.sin(k * Math.PI) * 1.8, a[2] + (z - a[2]) * k, Math.PI, 1.2, {high: 1 + Math.sin(k * Math.PI) * .15}); continue }
    const [x, z, ox, oz] = place(f.u), kick = calm ? 0 : Math.max(0, 1 - (n - f.shot) / 110); show(f, x + ox * kick * .14, .2 + .42 * Math.max(0, 1 - Math.min(f.u, 1 - f.u) * len / 1.2), z + oz * kick * .14, Math.atan2(-ox, -oz), 1.3, {long: 1 - kick * .16, wide: 1 + kick * .08, high: 1 + kick * .05});
  }
  if (lost) { const [x, z] = place(1); show(lost, x, .2, z, Math.PI, 1.15) }
  for (const b of balls) { more = true; if (n < b.t) continue; const t = (n - b.t) / (b.end - b.t), s = Math.max(.3, cell * .8); put(dots, b.from[0] + (b.to[0] - b.from[0]) * t, b.from[1] + (b.to[1] - b.from[1]) * t + Math.sin(t * Math.PI) * .25, b.from[2] + (b.to[2] - b.from[2]) * t, 0, s, s, s, 0, [1, .97, .85], 1.2) }
  bits = bits.filter(b => n - b.t < 480);
  for (const b of bits) { more = true; const t = (n - b.t) / 1000, s = b.s * (1 - t / .48); put(small, b.x + b.vx * t, Math.max(.05, b.y + b.vy * t - 14 * t * t), b.z + b.vz * t, b.r + t * 9, s, s, s, t * 11, RGB[b.c], .1) }
  // empty pigs jump off
  gone = gone.filter(f => n - f.t < 420);
  for (const f of gone) { more = true; const t = Math.max(0, (n - f.t) / 420), s = 1.15 * (t < .35 ? 1 + t * .5 : 1.18 * (1 - (t - .35) / .65)); show({c: f.c, n: 0}, f.at[0], f.at[1] + Math.sin(Math.min(1, t * 1.3) * Math.PI * .6) * 2, f.at[2], f.turn + t * 7, Math.max(.01, s), {glow: t * .3}) }
  const gate = [], chips = []; { // where they get on: a box with a tray for every pig that may still go, and a grille where they get off
    const [x, z] = place(0), c = THEME.belt; put(gate, x, 0, z, 0, 1, 1, 1, 0, c.map(v => v * .86)); put(chips, x + .1, .55, z, 0, 1.55, .09, 1.35, 0, THEME.pit);
    for (let k = 0; k < BELT - belt.length; k++) put(chips, x - .47 + k * .285, .6, z, 0, .2, .16, 1.1, 0, c.map(v => v * .95)); for (let k = 0; k < 5; k++) put(chips, x, .2, z - 1.3 - k * .27, 0, 1.36, .1, .17, 0, [.96, .97, 1]);
  }
  const one = c => [0, 0, 0, 0, 1, 1, 1, 0, ...c, 0];
  if (n - shake < 300 || n - fresh < 260) more = true;
  if (more) { moved = n; rate.frame(t) } else rate.still(); const still = n - moved > 600, full = sharpen(still), F = gl.flat, size1 = px * .5 * 1.08;
  gl.draw({things: [['belt', one(THEME.belt), true], ['gate', gate, true], ['chip', chips, false], ['pig', pigs, false], ['dark', pigs, 'only'], ['line', pigs, 'line'], ['cube', cubes, false], ['loose', loose, false], ['block', [...cubes, ...loose], 'only'], ['box', small, true], ['ball', dots, true], ['pit', pits, false], ['plate', plates, true]], view, eye, center: [0, 0, (queueZ() + rows * row() - halfD() - 4) / 2], reach: 14, ground: THEME.ground, move: flow, shade: still ? 1 : STEPS[rate.step][1]});
  F.begin([1.3, 1.2 * K, 1.1 * K, 1.12 * Math.min(K, SPAN / wait.length / 1.6), .85 * K / 1.08, .46 / .5 / 1.08].map(k => size1 * k), k2); // the sizes that numbers have when they stand still
  for (const b of balls) if (n >= b.t) {
    const t = (n - b.t) / (b.end - b.t), at = t => project(b.from[0] + (b.to[0] - b.from[0]) * t, b.from[1] + (b.to[1] - b.from[1]) * t + Math.sin(t * Math.PI) * .25, b.from[2] + (b.to[2] - b.from[2]) * t); F.shot(...at(t), ...at(Math.max(0, t - .55)), Math.max(.42, cell) * px);
  }
  for (const [s, x, y, z, k, c, a] of labels) { const p = project(x, y, z); F.text(s, p[0], p[1], px * .5 * k, c, a, false, !more) }
  { const no = n - shake, dx = no < 300 ? Math.sin(no / 18) * 5 * (1 - no / 300) : 0, [x, y] = project(-halfW() - SIDE - HALF, 0, halfD() + SIDE + HALF + .5); F.text(BELT - belt.length + '/' + BELT, x + dx, y, px * .46, belt.length >= BELT ? GOLD : undefined, 1, true, !more) }
  F.end(W, H);
  clearTimeout(wake); if (more) dirty(); else { last = 0; if (!full) wake = setTimeout(dirty, 620) }
}

/* ---------- sound ---------- */
let lastPop = 0;
function sfx(k, i = 0) {
  if (k === 'pop') { const n = now(); if (n - lastPop < 32) return; lastPop = n; const f = 520 * 2 ** (([0, 2, 4, 7, 9][i % 5] + 12 * Math.min(1, i / 5 | 0) + Math.min(5, i / 10 | 0) * 2) / 12); tone(f * 1.5, f, 0, .06, .1); tone(180, 90, 0, .04, .06, 'triangle'); buzz(5) }
  else if (k === 'jump') { tone(300, 720, 0, .12, .13); tone(150, 90, 0, .06, .1, 'triangle') }
  else if (k === 'sit') tone(320, 170, .2, .12, .14, 'triangle');
  else if (k === 'happy') [784, 1175, 1568].forEach((f, i) => tone(f, f * 1.03, i * .055, .13, .08));
  else tone(170, 120, 0, .12, .16, 'triangle');
}
// for test.mjs: where to tap for a letter of a solution, and whether the belt is empty
self.test = {spot: t => { const [x, y, z] = t < 'a' ? queueAt(+t, 0) : waitAt(t.charCodeAt(0) - 97); return project(x, y + .5, z) }, idle: () => !belt.length, get left() { return left }, set speed(x) { speed = x }, get rush() { return rush }};
