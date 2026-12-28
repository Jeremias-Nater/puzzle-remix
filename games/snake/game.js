// Snake Escape: tap a snake and it crawls out the way it looks. Rules, levels and drawing come from the Snake Escape project.
import {play, now, tone, buzz} from './kit.js';

const COUNT = 1000, PER_FILE = 250, files = new Map();
function levelText(l) {
  const f = l / PER_FILE | 0; if (!files.has(f)) { const p = fetch('levels/' + f + '.json').then(r => { if (!r.ok) throw Error(r.status); return r.json() }); files.set(f, p); p.catch(() => files.delete(f)) }
  return files.get(f).then(a => a[l % PER_FILE]);
}
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]], ABC = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
const COLORS = ['#ff6b6b', '#ffa23e', '#ffe066', '#7bd84f', '#2fd0b5', '#4db2ff', '#9d8bff', '#ff86c8'];
const DARK = ['#c23c48', '#c9701a', '#c9a520', '#4a9e2c', '#149280', '#217cc4', '#6955cf', '#c74f92'];
// a level is columns, rows, then every snake: head cell, number of steps, steps from head to tail
function decode(s) {
  const n = i => ABC.indexOf(s[i]), c = n(0), r = n(1), snakes = [];
  for (let i = 2; i < s.length;) {
    let p = n(i) << 6 | n(i + 1); const k = n(i + 2), cells = [p]; i += 3;
    for (let j = 0; j < k; j++) { const d = DIRS[n(i + (j / 3 | 0)) >> (j % 3 * 2) & 3]; p += d[0] + d[1] * c; cells.push(p) }
    i += Math.ceil(k / 3); snakes.push(cells);
  }
  return {c, r, snakes};
}
const HEART = '<path d="M12 21C5 15.500 2.500 12 2.500 8.500A5 5 0 0 1 12 6.300a5 5 0 0 1 9.500 2.200C21.500 12 19 15.500 12 21z"/>';
const kit = play({
  id: 'snake', name: {en: 'Snake Escape', de: 'Snake Escape'}, levels: COUNT, start, resize, cancel,
  hard: l => l < 15 || l % 10 < 9 ? 0 : l % 50 === 49 ? 2 : 1,
  powers: [
    {id: 'hint', name: {en: 'Show free snakes', de: 'Freie Schlangen zeigen'}, price: 15, icon: '<svg viewBox="0 0 40 40"><path d="M3 20s6.500-11 17-11 17 11 17 11-6.500 11-17 11S3 20 3 20z" fill="#fff"/><circle cx="20" cy="20" r="7" fill="#2fd0b5"/><circle cx="20" cy="20" r="3.200" fill="#12211f"/></svg>'},
    {id: 'wand', name: {en: 'Magic wand', de: 'Zauberstab'}, price: 40, icon: '<svg viewBox="0 0 40 40"><path d="M7 34L24 17" stroke="#9d8bff" stroke-width="6" stroke-linecap="round"/><path d="M27 3l2.600 7.400L37 13l-7.400 2.600L27 23l-2.600-7.400L17 13l7.400-2.600z" fill="#ffd23f"/><circle cx="35" cy="27" r="2.500" fill="#fff"/><circle cx="13" cy="8" r="2.500" fill="#fff"/></svg>'},
  ],
  power(id) {
    if (id === 'hint') {
      const free = snakes.filter(s => !s.gone && !s.mode && look(s).free); if (!free.length) return false;
      if (!free.some(inView)) fitView(); // zoomed in where none is free: show the whole board
      glow = now(); dirty(); return true;
    }
    kit.hint({en: 'Tap the snake that should vanish.', de: 'Tippe auf die Schlange, die verschwinden soll.'}); refit();
    return new Promise(done => wand = done);
  },
  revive: {name: {en: '2 more lives', de: '2 Leben mehr'}, price: 40, go() { hearts = 2; hud(); dirty() }},
});
let C = 1, R = 1, lv = 0, grid = [], snakes = [], left = 0, hearts = 3, dots = null, wonAt = 0, glow = -1e9, wand = null, ready = false;
function cancel() { if (wand) { const w = wand; wand = null; kit.hint(''); refit(); w(false) } }

let asked = 0;
async function start(l) {
  const n = ++asked; ready = false; let text; for (;;) { try { text = await levelText(l); break } catch (e) { kit.hint({en: 'Waiting for the internet …', de: 'Warte auf Internet …'}); await new Promise(r => setTimeout(r, 2000)) } if (n !== asked) return } if (n !== asked) return;
  lv = l; const d = decode(text); C = d.c; R = d.r; grid = new Int16Array(C * R).fill(-1); dots = new Path2D();
  snakes = d.snakes.map((cells, id) => {
    const pts = cells.map(p => [p % C + .5, (p / C | 0) + .5]).reverse(); // from tail to head
    cells.forEach(p => { grid[p] = id; dots.moveTo(p % C + .58, (p / C | 0) + .5); dots.arc(p % C + .5, (p / C | 0) + .5, .08, 0, 7) });
    const h = pts[pts.length - 1], q = pts[pts.length - 2], xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    return {id, cells, pts, dx: h[0] - q[0], dy: h[1] - q[1], gone: false, mode: 0, t0: 0, shake: -1e9, col: 0, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], path: trace(pts)};
  });
  // neighbours get different colours
  const uses = COLORS.map(() => 0);
  snakes.forEach((s, i) => {
    const near = new Set(); for (const p of s.cells) for (const [dx, dy] of DIRS) { const x = p % C + dx, y = (p / C | 0) + dy, o = x >= 0 && y >= 0 && x < C && y < R ? grid[y * C + x] : -1; if (o >= 0 && o < i) near.add(snakes[o].col) }
    let best = 0, bs = 1e9; for (let k = 0; k < COLORS.length; k++) { const v = (near.has(k) ? 1e4 : 0) + uses[k] * 8 + (k * 5 + i * 3 + l) % 8; if (v < bs) { bs = v; best = k } } s.col = best; uses[best]++;
  });
  left = snakes.length; hearts = 3; wonAt = 0; held = null; flying.clear(); glow = -1e9; ready = true;
  kit.hint(l === 0 ? {en: 'Tap a snake. It leaves the way it’s looking, if nothing is in front of it.', de: 'Tippe auf eine Schlange. Sie kriecht dorthin, wo sie hinschaut, wenn der Weg frei ist.'} : l === 1 ? {en: 'Hold a snake to see its way out.', de: 'Halte eine Schlange gedrückt, um ihren Weg zu sehen.'} : l === 5 ? {en: 'Zoom with two fingers, move with one.', de: 'Zoome mit zwei Fingern, verschiebe mit einem.'} : '');
  hud(); fitView();
}
function hud() { kit.slot.innerHTML = `<div id="hearts" role="img" aria-label="${hearts} / 3">${[0, 1, 2].map(i => `<svg viewBox="0 0 24 24"${i < hearts ? '' : ' class="off"'}>${HEART}</svg>`).join('')}</div>` }
function look(s) { // how many cells are clear in front of a snake
  const h = s.cells[0]; let x = h % C + s.dx, y = (h / C | 0) + s.dy, n = 0;
  for (; x >= 0 && y >= 0 && x < C && y < R; x += s.dx, y += s.dy, n++) { const o = grid[y * C + x]; if (o >= 0) return {free: false, n, by: snakes[o]} } return {free: true, n};
}
function remove(s) { s.gone = true; left--; for (const p of s.cells) grid[p] = -1; if (!left) { wonAt = now(); kit.win(hearts) } }
let combo = 0, comboT = 0, last = {x: 0, y: 0, t: -1e9};
// Is it a slip? A blocked snake costs a life only if the finger is on it, and not when the same spot was tapped just before (double tap: the snake there has left)
function slip(x, y) {
  const again = now() - last.t < 400 && Math.hypot(x - last.x, y - last.y) < 24, u = Math.floor((x - cam.x) / cam.s), v = Math.floor((y - cam.y) / cam.s);
  return again || u < 0 || v < 0 || u >= C || v >= R || grid[v * C + u] < 0;
}
function tap(s, x, y) {
  if (!kit.playing || s.gone || s.mode || !wand && !look(s).free && slip(x, y)) return;
  last = {x, y, t: now()};
  if (wand) { const w = wand; wand = null; kit.hint(''); refit(); s.mode = 3; s.t0 = now(); flying.add(s); w(true); setTimeout(() => remove(s)); return dirty() }
  const w = look(s); s.t0 = now(); flying.add(s);
  if (w.free) {
    s.mode = 1; const h = s.pts[s.pts.length - 1], sx = cam.x + h[0] * cam.s, sy = cam.y + h[1] * cam.s; // it crawls on until its tail has left the screen
    s.end = Math.max(w.n, (s.dx > 0 ? W - sx : s.dx < 0 ? sx : s.dy > 0 ? H - sy : sy) / cam.s) + s.pts.length + 1;
    combo = now() - comboT < 1800 ? Math.min(combo + 1, 12) : 0; comboT = now(); const f = 330 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28][combo] / 12); tone(f, f * 1.5, 0, .16, .16); buzz(8);
    remove(s); if (lv === 0) kit.hint('');
  } else {
    s.mode = 2; s.reach = w.n + .22; s.by = w.by; s.hit = false; hearts--; hud(); kit.hint('');
    if (!hearts) kit.lose({en: 'No lives left', de: 'Keine Leben mehr'}, {en: 'Hold a snake to check its way first.', de: 'Halte eine Schlange gedrückt, um erst ihren Weg zu prüfen.'});
  }
  dirty();
}

/* ---------- view: zoom and position ---------- */
const cv = kit.canvas; let g = null, W = 0, H = 0, DPR = 1, area = {x: 0, y: 0, w: 1, h: 1}; const cam = {s: 1, x: 0, y: 0, min: 1, max: 1};
function resize() { DPR = Math.min(3, devicePixelRatio || 1); g = kit.fit2d(); W = innerWidth; H = innerHeight; if (ready) fitView() }
function fitView() { area = kit.area(); cam.min = Math.min(area.w / (C + .3), area.h / (R + .3), 64); cam.max = Math.max(60, cam.min * 1.6); cam.s = cam.min; vel = null; cam.x = area.x + (area.w - C * cam.s) / 2; cam.y = area.y + (area.h - R * cam.s) / 2; dirty() }
const refit = () => { if (cam.s === cam.min) fitView() }; // a hint came or went: it must not cover the board
const inView = s => { const [x, y] = s.pts[s.pts.length - 1], X = cam.x + x * cam.s, Y = cam.y + y * cam.s; return X > area.x && Y > area.y && X < area.x + area.w && Y < area.y + area.h };
function clamp() {
  const ax = (p, a, w, n) => { const b = n * cam.s, m = Math.min(60, (cam.s / cam.min - 1) * 200); return b <= w ? Math.max(a - m, Math.min(a + w - b + m, b + 2 * m <= w ? a + (w - b) / 2 : p)) : Math.max(a + w - b - m, Math.min(a + m, p)) };
  cam.x = ax(cam.x, area.x, area.w, C); cam.y = ax(cam.y, area.y, area.h, R);
}
function zoomAt(x, y, s) { s = Math.max(cam.min, Math.min(cam.max, s)); const k = s / cam.s; cam.x = x - (x - cam.x) * k; cam.y = y - (y - cam.y) * k; cam.s = s; clamp(); dirty() }

/* ---------- tap = go, hold = show the way, one finger = move, two = zoom ---------- */
const HOLD = 260, SLOP = 9, ptr = new Map(); let press = null, held = null, vel = null, pin = null;
function snakeAt(x, y) {
  const u = (x - cam.x) / cam.s, v = (y - cam.y) / cam.s, reach = Math.max(.75, Math.min(1.6, 20 / cam.s)), r = Math.ceil(reach); let best = null, bd = reach;
  for (let cy = Math.floor(v) - r; cy <= v + r; cy++) for (let cx = Math.floor(u) - r; cx <= u + r; cx++) { if (cx < 0 || cy < 0 || cx >= C || cy >= R) continue; const o = grid[cy * C + cx]; if (o < 0) continue; const d = Math.hypot(cx + .5 - u, cy + .5 - v); if (d < bd) { bd = d; best = snakes[o] } }
  return best;
}
const dropPress = () => { if (press) clearTimeout(press.timer); press = null; if (held) { held = null; dirty() } };
const pinch = () => { const [a, b] = [...ptr.values()]; return {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y))} };
cv.addEventListener('pointerdown', e => {
  if (e.button || !ready) return; try { cv.setPointerCapture(e.pointerId) } catch (x) {} ptr.set(e.pointerId, {x: e.clientX, y: e.clientY}); vel = null;
  if (ptr.size === 1) { const p = press = {x: e.clientX, y: e.clientY, s: kit.playing ? snakeAt(e.clientX, e.clientY) : null, pan: false}; if (p.s) p.timer = setTimeout(() => { if (press === p && !p.pan && !p.s.gone && !p.s.mode) { held = p.s; buzz(12); dirty() } }, HOLD) }
  else { dropPress(); if (ptr.size === 2) pin = pinch() }
});
cv.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (ptr.size === 2 && pin) { const n = pinch(); cam.x += n.x - pin.x; cam.y += n.y - pin.y; zoomAt(n.x, n.y, cam.s * n.d / pin.d); pin = n; return }
  if (ptr.size !== 1 || !press) return;
  if (held) { const s = snakeAt(p.x, p.y); if (s && s !== held && !s.mode) { held = s; dirty() } return }
  if (!press.pan) { if (Math.hypot(p.x - press.x, p.y - press.y) < SLOP) return; press.pan = true; clearTimeout(press.timer); cam.x += p.x - press.x; cam.y += p.y - press.y } else { cam.x += dx; cam.y += dy }
  const n = now(), dt = Math.max(1, n - (press.t || n - 16)); press.t = n; press.vx = (press.vx || 0) * .6 + dx / dt * .4; press.vy = (press.vy || 0) * .6 + dy / dt * .4; clamp(); dirty();
});
function up(e) {
  if (!ptr.delete(e.pointerId)) return; if (ptr.size === 1) { pin = null; const [q] = ptr.values(); press = {x: q.x, y: q.y, s: null, pan: true}; return } if (ptr.size) return;
  const p = press, h = held; pin = null; dropPress(); if (!p || e.type === 'pointercancel') return;
  if (p.pan) { if (p.t && now() - p.t < 60 && Math.hypot(p.vx, p.vy) > .15) { vel = {x: p.vx, y: p.vy, t: now()}; dirty() } } else if (!h && p.s) tap(p.s, p.x, p.y);
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); if (ready) zoomAt(e.clientX, e.clientY, cam.s * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016))) }, {passive: false});

/* ---------- drawing (units: one cell = 1) ---------- */
function trace(pts, p = new Path2D()) { // a line through the points with round corners
  p.moveTo(...pts[0]);
  for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1]; p.arcTo(b[0], b[1], c[0], c[1], Math.min(.4, Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), Math.abs(c[0] - b[0]) + Math.abs(c[1] - b[1]))) }
  p.lineTo(...pts[pts.length - 1]); return p;
}
function crawl(s, o) { // the snake's points after it has crawled o cells along its own track
  const n = s.pts.length, h = s.pts[n - 1], at = u => { if (u >= n - 1) return [h[0] + s.dx * (u - n + 1), h[1] + s.dy * (u - n + 1)]; const i = Math.floor(u), f = u - i, a = s.pts[i], b = s.pts[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] };
  const out = [at(o)]; for (let i = Math.floor(o) + 1; i < Math.min(n, o + n - 1 - .001); i++) if (i - o > .001) out.push(s.pts[i]); out.push(at(o + n - 1)); return out;
}
function drawSnake(c, s, path, pts, px, flash) {
  const [hx, hy] = pts[pts.length - 1], {dx, dy} = s, col = flash ? '#fff' : COLORS[s.col];
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col; c.lineWidth = .6; c.stroke(path);
  if (px > 17) { const a = c.globalAlpha; c.strokeStyle = DARK[s.col]; c.globalAlpha = a * .6; c.lineWidth = .15; c.setLineDash([.001, .5]); c.stroke(path); c.setLineDash([]); c.globalAlpha = a }
  c.save(); c.translate(hx, hy); c.transform(dx, dy, -dy, dx, 0, 0); // from here on x points where it looks
  if (s.mode === 1 && px > 12) { c.strokeStyle = '#ff5a5a'; c.lineWidth = .08; c.beginPath(); c.moveTo(.4, 0); c.lineTo(.66, 0); c.lineTo(.78, -.1); c.moveTo(.66, 0); c.lineTo(.78, .1); c.stroke() }
  c.fillStyle = col; c.beginPath(); c.ellipse(.03, 0, .45, .41, 0, 0, 7); c.fill();
  if (s.mode !== 1) { c.fillStyle = '#fff'; c.beginPath(); c.arc(.13, -.19, .145, 0, 7); c.arc(.13, .19, .145, 0, 7); c.fill(); c.fillStyle = '#14201e'; c.beginPath(); c.arc(.185, -.19, .08, 0, 7); c.arc(.185, .19, .08, 0, 7); c.fill() }
  c.restore();
  if (s.mode === 1) { c.strokeStyle = '#14201e'; c.lineWidth = .095; c.beginPath(); for (const e of [-.2, .2]) { const x = hx + dx * .1 - dy * e, y = hy + dy * .1 + dx * e + .05; c.moveTo(x - .13, y + .04); c.quadraticCurveTo(x, y - .22, x + .13, y + .04) } c.stroke() } // happy eyes
}
function drawWay(s) { // from its head past the edge of the board
  const h = s.pts[s.pts.length - 1], a = [h[0] + s.dx * .5, h[1] + s.dy * .5], e = s.dx > 0 ? [C + .6, h[1]] : s.dx < 0 ? [-.6, h[1]] : s.dy > 0 ? [h[0], R + .6] : [h[0], -.6];
  g.lineCap = 'round'; g.strokeStyle = COLORS[s.col]; g.globalAlpha = .32; g.lineWidth = .8; g.beginPath(); g.moveTo(...a); g.lineTo(...e); g.stroke(); g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = Math.max(.12, 2.5 / cam.s); g.stroke();
  const k = Math.max(.3, 6 / cam.s); g.lineJoin = 'round'; g.beginPath(); g.moveTo(e[0] - s.dx * k - s.dy * k, e[1] - s.dy * k - s.dx * k); g.lineTo(...e); g.lineTo(e[0] - s.dx * k + s.dy * k, e[1] - s.dy * k + s.dx * k); g.stroke();
}
const flying = new Set(); let queued = false;
const dirty = () => { if (!queued) { queued = true; requestAnimationFrame(frame) } }; // draws only when something changed: saves battery
function frame() {
  queued = false; const n = now(); let more = false; if (!g || !dots) return;
  if (vel) { const dt = Math.min(40, n - vel.t); vel.t = n; cam.x += vel.x * dt; cam.y += vel.y * dt; const k = Math.exp(-dt / 180); vel.x *= k; vel.y *= k; clamp(); if (Math.hypot(vel.x, vel.y) < .02) vel = null; else more = true }
  const z = cam.s * DPR; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(z, 0, 0, z, cam.x * DPR, cam.y * DPR);
  const wave = wonAt ? (n - wonAt) / 1000 - .2 : 9;
  if (wave < 1.1) { // the last snake is out: a ripple runs over the empty board
    g.fillStyle = '#ffd23f'; g.beginPath(); more = true; for (const s of snakes) for (const [x, y] of s.pts) { const d = Math.hypot(x - C / 2, y - R / 2) / Math.hypot(C, R) * 2, q = 1 - Math.abs(wave * 1.5 - d) * 3.5, r = .08 + (q > 0 ? q * .24 : 0); g.moveTo(x + r, y); g.arc(x, y, r, 0, 7) } g.fill();
  } else { g.fillStyle = wonAt ? '#ffd23f' : '#35524d'; g.fill(dots) }
  const x0 = -cam.x / cam.s - 1, y0 = -cam.y / cam.s - 1, x1 = x0 + W / cam.s + 2, y1 = y0 + H / cam.s + 2, shine = n - glow < 3500; if (shine) more = true;
  for (const s of snakes) {
    if (s.mode || s === held) continue; const b = s.box; if (b[2] < x0 || b[0] > x1 || b[3] < y0 || b[1] > y1) continue;
    const free = shine && look(s).free; g.globalAlpha = held || shine && !free ? .35 : 1;
    if (free) { g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = .86 + Math.sin(n / 150) * .06; g.stroke(s.path) }
    const sh = n - s.shake;
    if (sh < 260) { more = true; g.save(); const a = Math.sin(sh / 22) * .09 * (1 - sh / 260); g.translate(s.sdx * a, s.sdy * a); drawSnake(g, s, s.path, s.pts, cam.s); g.restore() } else drawSnake(g, s, s.path, s.pts, cam.s);
  }
  g.globalAlpha = 1; if (held && !held.gone) { drawWay(held); drawSnake(g, held, held.path, held.pts, cam.s) } else held = null;
  for (const s of flying) {
    const dt = (n - s.t0) / 1000; let o, flash = false;
    if (s.mode === 3) { // the wand: it turns into sparks
      if (dt > .6) { flying.delete(s); s.mode = 9; continue } more = true; g.fillStyle = COLORS[s.col]; g.globalAlpha = 1 - dt / .6; g.beginPath(); s.pts.forEach(([x, y], i) => { for (let k = 0; k < 3; k++) { const a = i * 2.4 + k * 2.1, d = dt * 2.2, r = .16 * (1 - dt); g.moveTo(x + Math.cos(a) * d + r, y + Math.sin(a) * d); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r, 0, 7) } }); g.fill(); g.globalAlpha = 1; continue }
    if (s.mode === 1) { o = 9 * dt + 34 * dt * dt; // also with reduced motion: without it a snake would just vanish
      if (o >= s.end) { flying.delete(s); s.mode = 9; continue } }
    else { // bump into the one in the way and crawl back
      const out = .09 + s.reach * .022, back = out * 1.6;
      if (dt < out) o = s.reach * Math.pow(dt / out, 1.5);
      else {
        if (!s.hit) { s.hit = true; s.by.shake = n; s.by.sdx = s.dx; s.by.sdy = s.dy; combo = 0; tone(170, 60, 0, .2, .3, 'triangle'); buzz([30, 40, 30]) }
        const k = Math.min(1, (dt - out) / back); o = s.reach * (1 - k * (2 - k)); flash = (dt - out) < .13;
        if (k >= 1 && dt - out > .13) { flying.delete(s); s.mode = 0; drawSnake(g, s, s.path, s.pts, cam.s); more = true; continue }
      }
    }
    const pts = crawl(s, o); drawSnake(g, s, trace(pts), pts, cam.s, flash); more = true;
  }
  if (more) dirty();
}
self.test = {free() { const s = ready && kit.playing && snakes.find(s => !s.gone && !s.mode && look(s).free); if (!s) return null; const h = s.pts[s.pts.length - 1]; return [cam.x + h[0] * cam.s, cam.y + h[1] * cam.s] }}; // for tools/test.mjs
