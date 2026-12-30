// Car Parking Jam: tap the cars that can drive out. Three of one colour take the train, and the spaces must never be full.
import {play, now, tone, buzz, calm} from './kit.js';
import * as R from './rules.js';
import * as A from './art.js';

// what the help costs at first, in coins; the kit raises it with the wins
const PRICE = {undo: 5, mix: 25, magnet: 50, spaces: 40};
const svg = p => `<svg viewBox="0 0 40 40">${p}</svg>`;
const ICON = {
  undo: svg('<path d="M15 6L6 15l9 9M7 15h17a10 10 0 0 1 0 19h-7" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'),
  mix: svg('<path d="M4 12h6c9 0 11 16 20 16h5M4 28h6c3 0 5-2 7-5M23 17c2-3 4-5 7-5h5" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round"/><path d="M31 6l6 6-6 6M31 22l6 6-6 6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'),
  magnet: svg('<path d="M9 5v15a11 11 0 0 0 22 0V5" fill="none" stroke="#ff5a66" stroke-width="8"/><path d="M5 5h8v7H5zM27 5h8v7h-8z" fill="#fff"/>'),
};
const kit = play({
  id: 'parking', name: {en: 'Car Parking Jam', de: 'Car Parking Jam'}, levels: R.COUNT, challenge: R.CHALLENGE, start,
  hard: level => level < 15 || level % 10 < 9 ? 0 : level % 50 === 49 ? 2 : 1, // the rule all games share, see AGENTS.md; the levels are made for it
  resize() { c = kit.fit2d(); if (s) layout(); draw() },
  pause(on) { asleep = on; if (!on) draw() },
  powers: [
    {id: 'undo', name: {en: 'Undo', de: 'Zurück'}, icon: ICON.undo, price: PRICE.undo},
    {id: 'mix', name: {en: 'Mix the colours', de: 'Farben mischen'}, icon: ICON.mix, price: PRICE.mix},
    {id: 'magnet', name: {en: 'Fetch three cars', de: 'Drei Autos holen'}, icon: ICON.magnet, price: PRICE.magnet},
  ],
  cancel() { task++; busy = false },
  async power(id) {
    if (over || !s) return false;
    if (id === 'undo') { if (!past.length) return false; s = past.pop(); jobs = []; sync(true); draw(); return true }
    if (id === 'mix') { const old = R.copy(s); const ok = await spread(R.mixing(s, Math.random)); if (ok === undefined) return false; if (!ok) { kit.hint({en: 'Mixing doesn\'t help here.', de: 'Mischen hilft hier nicht.'}, 3000); return false } past.push(old); const t = now(); s.grid.forEach((v, i) => { const k = R.isCar(v) && cars.get(s.id[i]); if (k && k.c !== v - R.CAR) { k.old = k.c; k.c = v - R.CAR; k.flip = t + Math.random() * 180 } }); draw(); return true }
    const old = R.copy(s), before = new Set(old.id), out = await spread(R.fetching(s)); if (!out) return false; past.push(old);
    for (const x of out) if (!cars.has(x.id)) { const p = spotOf(x.from ?? s.tunnels[(x.id / 1000 | 0) - 1].at); cars.set(x.id, sprite(x, p.x, p.y)) }
    for (const x of out) { const k = cars.get(x.id); k.box = false; k.way = []; k.mode = 'lift' }
    row = row.filter(id => !out.some(x => x.id === id)); trio(out); sync(); draw(); return true;
  },
  revive: {name: {en: 'Two more spaces', de: 'Zwei Plätze mehr'}, price: PRICE.spaces, go() { s.spaces += 2; over = false; past = []; layout(); draw() }},
});

let s = null, past = [], over = false; // the level, earlier states, no more taps
let cars = new Map(), row = [], jobs = [], fades = []; // drawings of the cars, who stands in the spaces from left to right, trains, things that disappear
let c = null, back = null, stamps = new Map(), puffs = [], U = 40, S = 40, gx = 0, gy = 0, lane = 0, sy = 0, ty = 0, W = 0, H = 0, queued = false, last = 0, turn = 0, asleep = false, rail = 1, warm = 0, task = 0, busy = false; // rail: the clock of the trains, twice as fast while others wait
const chunks = {}, load = k => chunks[k] ||= fetch(`levels/${k}.json`).then(r => r.json()).catch(e => { delete chunks[k]; throw e });
const TIPS = {
  0: {en: 'Tap a car that can drive out at the bottom. Three of one colour take the train.', de: 'Tippe auf ein Auto, das unten hinausfahren kann. Drei gleiche nehmen den Zug.'},
  1: {en: 'When all the spaces are full, you lose.', de: 'Sind alle Plätze voll, hast du verloren.'},
  5: {en: 'A box opens when a car next to it leaves.', de: 'Eine Kiste geht auf, wenn ein Auto daneben wegfährt.'},
  10: {en: 'More cars wait in the tunnel. The number says how many.', de: 'Im Tunnel warten weitere Autos. Die Zahl sagt, wie viele.'},
};

// does a piece of work over several frames, 5 ms in each. Undefined if it was called off. Meanwhile no car can be tapped
async function spread(work) {
  const own = ++task; busy = true;
  try { for (let t = now(); ;) { const x = work.next(); if (x.done) return x.value; if (now() - t < 5) continue; await new Promise(requestAnimationFrame); if (own !== task) return; t = now() } } finally { if (own === task) busy = false }
}
async function start(level, challenge) {
  const n = challenge ? R.COUNT + level : level;
  const mine = ++turn; task++; busy = false; s = null; over = true; cars.clear(); puffs = []; row = []; jobs = []; fades = []; past = []; draw();
  let list; for (let wait = 500; !list; wait = Math.min(8000, wait * 2)) try { [list] = await Promise.all([load(n / R.CHUNK | 0), A.pics()]) } catch (e) { if (mine !== turn) return; kit.hint({en: 'Loading the level …', de: 'Level wird geladen …'}); await new Promise(r => setTimeout(r, wait)) }
  if (mine !== turn) return;
  s = R.read(list[n % R.CHUNK]); over = false; kit.hint(TIPS[n] || ''); layout(); draw(); return {hard: s.hard};
}

/* ---------- where things are ---------- */
const spotOf = i => ({x: gx + (i % s.w + .5) * U, y: gy + ((i / s.w | 0) + .5) * U}), slotX = i => W / 2 + (Math.min(i, s.spaces - 1) - (s.spaces - 1) / 2) * S;
function layout() {
  W = innerWidth; H = innerHeight; const a = kit.area(); S = Math.min((a.w - 10) / s.spaces, 58);
  const rows = s.h + 1.3, under = S * 2.75; U = Math.min((a.w - 24) / s.w, (a.h - under) / rows, 66); // the cars in the first row stick out at the top
  const y0 = a.y + Math.max(0, a.h - U * rows - under) * .62; gx = W / 2 - s.w * U / 2; gy = y0 + U * .5; lane = gy + (s.h + .36) * U; sy = gy + (s.h + .8) * U + S * .62; ty = sy + S * 1.62;
  // without a size, because the game is hidden, there is nothing to paint; frame() waits for a ground
  stamps.clear(); jobs = []; puffs = []; back = Math.min(U, S) < 1 || !W || !H ? null : A.ground({c, W, H, U, S, gx, gy, lane, sy, ty, s, slotX, free: document.getElementById('powers').getBoundingClientRect().top}); sync(true); if (back) prepare();
}
const cut = (sheet, col, row, size) => { const key = sheet + col + '/' + row + '/' + size; let im = stamps.get(key); if (!im) stamps.set(key, im = A.cut(sheet, col, row, size * c.getTransform().a)); return im };
// cuts what this level is going to need, a little at a time while nothing is due, so that no car has to wait for its pictures
function* needed() {
  const cs = [...new Set([...s.grid.filter(R.isCar).map(v => v - R.CAR), ...s.grid.filter(R.isBox).map(v => v - R.BOX), ...s.tunnels.flatMap(t => t.q), ...s.hold.map(x => x.c)])];
  for (const c of cs) for (let k = 1; k < 5; k++) yield ['drive', c, k, U]; for (const c of cs) yield ['cars', c, 0, U]; for (const c of cs) for (const k of [0, 1]) yield ['train', c, k, S];
  for (const c of cs) for (let k = 5; k < 9; k++) yield ['drive', c, k, U]; for (const c of cs) for (const k of [1, 2]) yield ['cars', c, k, U];
}
function prepare() {
  clearTimeout(warm); const list = needed(), some = () => { const t = now(); do { const x = list.next(); if (x.done) return; cut(...x.value) } while (now() - t < 2); warm = setTimeout(some, 20) }; warm = setTimeout(some, 150);
}
// a picture, kept for the current size. The point it stands on lands at x, y
function stamp(sheet, col, row, size, x, y, scale = 1, sx = 1, alpha = 1, sy = 1, turn = 0) {
  const im = cut(sheet, col, row, size), [w, h, base] = A.SHEETS[sheet], z = size * scale; c.globalAlpha = alpha; if (sx !== 1 || sy !== 1 || turn) { c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.scale(sx, sy); c.drawImage(im, -w * z / 2, -h * base * z, w * z, h * z); c.restore() } else c.drawImage(im, x - w * z / 2, y - h * base * z, w * z, h * z); c.globalAlpha = 1;
}
// the number on a tunnel, painted once like the pictures
function badge(x, y, text, fill, edge, ink) {
  const r = U * .235, w = Math.max(2 * r, r * (.9 + String(text).length * .62)), q = c.getTransform().a, mx = w / 2 + 4, my = r + 5, key = 'badge' + text; let im = stamps.get(key);
  if (!im) {
    stamps.set(key, im = new OffscreenCanvas(Math.ceil(2 * mx * q), Math.ceil(2 * my * q))); const b = im.getContext('2d'), pill = (dx, y, h, rad, f) => { b.fillStyle = f; b.beginPath(); b.roundRect(-w / 2 - dx, y, w + 2 * dx, h, rad); b.fill() }; b.scale(q, q); b.translate(mx, my);
    pill(2, 1 - r, 2 * r + 4, r + 2, 'rgba(10,14,40,.35)'); pill(2, -r - 2, 2 * r + 4, r + 2, edge); const g = b.createLinearGradient(0, -r, 0, r); g.addColorStop(0, fill[0]); g.addColorStop(1, fill[1]); pill(0, -r, 2 * r, r, g);
    b.fillStyle = ink; b.font = `700 ${r * 1.55}px Fredoka,sans-serif`; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText(text, 0, r * .08);
  }
  c.globalAlpha = 1; c.drawImage(im, Math.round((x - mx) * q) / q, Math.round((y - my) * q) / q, im.width / q, im.height / q);
}

/* ---------- the drawings follow the rules ---------- */
const sprite = (x, X, Y) => ({c: x.c, x: X, y: Y, a: 0, size: 1, mode: 'lot', way: [], box: false, dim: 0, shake: 0, flip: 0, old: x.c, born: 0});
// brings the drawings in line with the state. jump: everything at once, for a new level and after undo
function sync(jump) {
  const t = now(); if (jump) { const old = cars; cars = new Map(); row = s.hold.map(x => x.id);
    s.hold.forEach((x, i) => { const o = old.get(x.id), k = sprite(x, slotX(i), sy); if (o && !calm) { k.x = o.x; k.y = o.y } k.mode = 'park'; cars.set(x.id, k) });
    s.grid.forEach((v, i) => { if (!R.isCar(v) && !R.isBox(v)) return; const p = spotOf(i), o = old.get(s.id[i]), k = sprite({c: v - (R.isBox(v) ? R.BOX : R.CAR)}, p.x, p.y); k.box = R.isBox(v); k.home = p; if (o && o.mode !== 'lot' && !calm) { k.x = o.x; k.y = o.y } cars.set(s.id[i], k) }) }
  else s.grid.forEach((v, i) => {
    if (!R.isCar(v) && !R.isBox(v)) return; const id = s.id[i]; let k = cars.get(id);
    if (!k) { const from = spotOf(s.tunnels[(id / 1000 | 0) - 1].at), to = spotOf(i); k = sprite({c: v - R.CAR}, from.x, from.y); k.home = to; k.born = t + 120; k.a = Math.atan2(to.y - from.y, to.x - from.x) - Math.PI / 2; k.size = 0; cars.set(id, k) }
    if (k.box && R.isCar(v)) { k.box = false; k.c = k.old = v - R.CAR; k.pop = t; fades.push({...spotOf(i), t}); planks(spotOf(i)); k.hop = t + 60; tone(420, 700, .05, .12, .09, 'triangle') }
  });
  const dist = R.roads(s); s.grid.forEach((v, i) => { if (R.isCar(v)) { const k = cars.get(s.id[i]); const was = k.free; k.free = R.canGo(s, i, dist); if (was === false && k.free && !jump) k.hop = t + 90 + Math.random() * 120; if (jump) k.dim = k.free ? 0 : 1 } });
}
kit.canvas.addEventListener('pointerdown', e => {
  if (!kit.playing || over || !s || busy) return; const x = Math.floor((e.clientX - gx) / U), y = (e.clientY - gy) / U + .16; if (x < 0 || x >= s.w || y < -.45 || y >= s.h + .2) return;
  // the cars are taller than their cell, so a tap on a free cell can mean the roof of the car below it
  const cell = y => y >= 0 && y < s.h ? y * s.w + x : -1, hit = i => i >= 0 && (R.isCar(s.grid[i]) || R.isBox(s.grid[i])); let i = cell(Math.min(s.h - 1, Math.floor(y))); if (!hit(i) && y % 1 > .5 || y < 0) i = cell(Math.floor(y) + 1); if (!hit(i)) return;
  if (!R.canGo(s, i)) { cars.get(s.id[i]).shake = now(); tone(200, 150, 0, .12, .13, 'triangle'); buzz(12); return draw() }
  drive(i);
});
function drive(i) {
  past.push(R.copy(s)); if (past.length > 60) past.shift(); kit.hint('');
  const id = s.id[i], k = cars.get(id), way = R.route(s, i).map(spotOf);
  k.way = curve([way[0], ...way.slice(1), {x: way[way.length - 1].x, y: lane}]); k.v = 0; k.mode = 'drive'; k.free = true;
  const car = R.leave(s, i); const three = R.park(s, car);
  // next to its colour among the ones still standing there
  let at = row.length; while (at && cars.get(row[at - 1]).c !== car.c) at--; row.splice(at || row.length, 0, id);
  tone(130, 210, 0, .22, .1, 'sawtooth'); tone(700, 760, 0, .05, .05); buzz(8); puff(k.x, k.y - U * .3, U * .2, 4);
  if (three) trio(three); else if (R.lost(s)) over = true;
  sync(); draw();
}
// a way with round corners
function curve(p) {
  const out = []; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], n = p[i + 1]; if (!n || a.x === b.x === (b.x === n.x)) { out.push(b); continue }
    const k = .42, q = {x: b.x + (a.x - b.x) * k, y: b.y + (a.y - b.y) * k}, e = {x: b.x + (n.x - b.x) * k, y: b.y + (n.y - b.y) * k}; for (let j = 0; j <= 4; j++) { const u = j / 4, v = 1 - u; out.push({x: v * v * q.x + 2 * u * v * b.x + u * u * e.x, y: v * v * q.y + 2 * u * v * b.y + u * u * e.y}) } }
  return out;
}
function trio(list) { jobs.push({ids: list.map(x => x.id), c: list[0].c, t: 0}) }

function puff(x, y, r, n, vy = -14) { if (!calm) for (let i = 0; i < n; i++) puffs.push({x: x + (Math.random() - .5) * r * 2, y, r: r * (.7 + Math.random() * .6), vx: (Math.random() - .7) * r * 2.500, vy: vy * (1 + Math.random()), t: now() + i * 30, life: 420 + Math.random() * 200}) }
function planks({x, y}) { if (!calm) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.random() * .6; puffs.push({wood: ['#f09a34', '#cf7a28'][i % 2], x, y, r: U * (.13 + Math.random() * .1), vx: Math.cos(a) * U * .95, vy: Math.sin(a) * U * .7 - U * .7, a, spin: (Math.random() - .5) * 9, t: now(), life: 460}) } }
function stars(x, y) { if (!calm) for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.random(); puffs.push({star: true, x, y, r: S * .16, vx: Math.cos(a) * S * .8, vy: Math.sin(a) * S * .7, t: now(), life: 420}) } }
/* ---------- drawing ---------- */
const draw = () => { if (!queued) { queued = true; requestAnimationFrame(frame) } }, clamp = t => Math.max(0, Math.min(1, t)), ease = t => t * t * (3 - 2 * t);
const IN = 480, STAY = 180, OUT = 520, HOP = 260; // a train: comes in, waits, leaves; a car jumping on
function frame() {
  queued = false; if (!c) return; const t = now(), step = t - last || 16, dt = Math.min(.04, step / 1000); last = t; let more = false;
  if (!s || !back) { c.clearRect(0, 0, W || innerWidth, H || innerHeight); return }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(back, 0, 0); c.restore();
  const near = (k, x, y, f) => { const e = calm ? 1 : 1 - Math.exp(-dt * f); k.x += (x - k.x) * e; k.y += (y - k.y) * e; if (Math.abs(k.x - x) + Math.abs(k.y - y) > .4) more = true; else { k.x = x; k.y = y } };
  // the trains. A train starts when its three cars have arrived
  rail += Math.min(100, step) * (jobs.length > 1 ? 2 : 1);
  const wx = i => W / 2 + (i - 1) * S * 1.12 - S * .3; let free = 0;
  for (const j of jobs) {
    if (!j.t && j.ids.every(id => ['park', 'lift'].includes(cars.get(id).mode)) && rail >= free) { j.t = rail; row = row.filter(id => !j.ids.includes(id)); j.ids.forEach(id => { const k = cars.get(id); k.mode = 'lift'; k.fx = k.x; k.fy = k.y }); [523, 659, 784].forEach((f, i) => tone(f, f, i * .06, .16, .1, 'triangle')); tone(880, 880, .3, .16, .05, 'square'); tone(1100, 1100, .3, .16, .04, 'square'); buzz(20) }
    free = j.t ? j.t + IN + STAY + 200 : Infinity;
  }
  // cars
  for (const [id, k] of cars) {
    if (k.mode === 'drive') {
      more = true; const X = slotX(row.indexOf(id)); let far = 0, px = k.x, py = k.y; for (const p of k.way) { far += Math.hypot(p.x - px, p.y - py); px = p.x; py = p.y } far += Math.abs(X - px) + sy - py;
      k.v = Math.min(k.v + dt * U * 75, U * 19, Math.sqrt(2 * U * 62 * far) + U * 2); let step = calm ? 1e5 : dt * k.v; // speeds up, and brakes in time for its space
      while (step > 0) {
        const p = k.way[0] || (Math.abs(k.x - X) > U * .5 && k.y < sy - S * .35 ? {x: X, y: k.y} : {x: X, y: sy}), dx = p.x - k.x, dy = p.y - k.y, d = Math.hypot(dx, dy);
        if (d > .5) { const want = Math.atan2(dy, dx) - Math.PI / 2, da = (want - k.a + 9 * Math.PI) % (2 * Math.PI) - Math.PI; k.a += da * Math.min(1, dt * 22) }
        if (d <= step) { k.x = p.x; k.y = p.y; step -= Math.max(d, .01); if (k.way.length) k.way.shift(); else if (p.y === sy) { k.mode = 'park'; k.land = t; tone(240, 170, 0, .07, .12, 'triangle'); puff(k.x, k.y + S * .4, S * .1, 3, -4); break } } else { k.x += dx / d * step; k.y += dy / d * step; step = 0 }
      }
      if (t - (k.dust || 0) > 55 && k.v > U * 6 && !calm) { k.dust = t; puffs.push({x: k.x + Math.sin(k.a) * U * .4, y: k.y - Math.cos(k.a) * U * .3 + U * .25, r: U * .13, vx: Math.sin(k.a) * U * .3, vy: -U * .1, t, life: 300}) }
      const g = clamp((k.y - lane) / Math.max(1, sy - lane)); k.size = 1 + (S * .98 / U - 1) * g;
    } else if (k.mode === 'park') { near(k, slotX(row.indexOf(id)), sy, 16); turnTo(k, 0); k.size += (S * .98 / U - k.size) * .4 }
    else if (k.mode === 'lot') { if (t >= k.born) { near(k, k.home.x, k.home.y, 14); if (Math.abs(k.x - k.home.x) + Math.abs(k.y - k.home.y) < U * .3) turnTo(k, 0); k.size += (1 - k.size) * (calm ? 1 : .25); if (Math.abs(k.size - 1) > .01) more = true; else k.size = 1 } else more = true }
    const want = k.mode === 'lot' && !k.free && !k.box ? 1 : 0; if (Math.abs(k.dim - want) > .02) { k.dim += (want - k.dim) * (calm ? 1 : .2); more = true } else k.dim = want;
  }
  function turnTo(k, a) { const d = (a - k.a + 9 * Math.PI) % (2 * Math.PI) - Math.PI; if (Math.abs(d) > .01) { k.a += d * .3; more = true } else k.a = a }
  const paint = k => {
    let {x, y} = k, z = k.size, sx = 1, col = k.c; if (z < .02) return; const e = (t - k.shake) / 320; if (e < 1) { x += Math.sin(e * 19) * U * .07 * (1 - e); more = true } y += U * .1 * z;
    if (k.box) return stamp('things', 0, 0, U, x, y, z);
    const p = (t - (k.pop || 0)) / 300; if (p < 1) { z *= 1 + Math.sin(p * Math.PI) * .22; more = true }
    let tall = 1; const h = (t - (k.hop || 0)) / 300, l = (t - (k.land || 0)) / 260; if (h < 1 && !calm) { more = true; if (h > 0) { y -= Math.sin(h * Math.PI) * U * .22; tall = 1 + Math.sin(h * 2 * Math.PI) * .07 } } if (l < 1 && !calm) { more = true; tall = 1 - Math.sin(l * Math.PI) * Math.cos(l * 5) * .13 } if (k.mode === 'drive') tall = 1 + Math.sin(t / 32) * .018;
    if (k.flip) { const f = (t - k.flip) / 260; if (f >= 1) k.flip = 0; else { more = true; if (f < .5) col = k.old; sx = Math.max(.05, Math.abs(1 - 2 * clamp(f))) } }
    const a = Math.atan2(Math.sin(-k.a), Math.cos(-k.a)), step = Math.round(Math.abs(a) / (Math.PI / 8)); // the pictures show half a turn, the other half is mirrored
    const rest = -(a - Math.sign(a) * step * Math.PI / 8) * .8 + (k.lean || 0); if (step) return stamp('drive', col, step, U, x, y, z, a < 0 ? -sx : sx, 1, tall, rest); // what is between two pictures is turned
    const blink = t - (k.blink || 0) < 130; if (blink) more = true;
    if (k.dim < 1) stamp('cars', col, blink ? 2 : 0, U, x, y, z, sx, 1, tall, rest); if (k.dim > .02) stamp('cars', col, 1, U, x, y, z, sx, k.dim, tall, rest);
  };
  // from the back to the front
  const list = []; for (const [, k] of cars) if (k.mode !== 'lift') list.push([k.y, () => paint(k)]);
  s.grid.forEach((v, i) => {
    if (v === R.FREE || R.isCar(v) || R.isBox(v)) return; const p = spotOf(i), y = p.y + U * .1;
    if (v === R.TREE) list.push([p.y, () => stamp('things', 1 + i % 2, 0, U, p.x, y)]);
    else if (v === R.WALL) list.push([p.y, () => stamp('things', 6, 0, U, p.x, y + U * .12)]);
    else { const k = v - R.TUNNEL, n = s.tunnels[k].q.length - s.next[k], d = s.tunnels[k].d; list.push([p.y - 1, () => { stamp('things', 2 + d, 0, U, p.x, y); const bx = p.x - (d === 1 ? .27 : d === 3 ? -.27 : 0) * U, by = y - (d === 2 ? .72 : .4) * U; if (n) badge(bx, by, n, ['#ffe45c', '#ffb400'], '#7a4300', '#4a2600'); else badge(bx, by, '0', ['#c8d0e6', '#9aa6c8'], '#5d6a94', '#4b567c') }]) }
  });
  fades = fades.filter(f => t - f.t < 320); for (const f of fades) { more = true; const e = (t - f.t) / 320; list.push([f.y + 1, () => stamp('things', 0, 0, U, f.x, f.y + U * .1 - e * U * .45, 1 + e * .3, 1, 1 - e)]) }
  list.sort((a, b) => a[0] - b[0]); for (const [, f] of list) f();
  for (const j of jobs) {
    more = true; if (!j.t) { for (const id of j.ids) { const k = cars.get(id); if (k.mode === 'lift') paint(k) } continue } const e = rail - j.t, far = W / 2 + S * 3.4, go = clamp((e - IN - STAY) / OUT), at = e => e < IN ? -far * 1.15 * (1 - e / IN) ** 2.200 : far * 1.4 * clamp((e - IN - STAY) / OUT) ** 2.200, off = at(e), moving = !calm && (e < IN * .9 || go > 0), bob = i => moving ? Math.sin(off / S * 5 + i * 1.9) * S * .022 : 0;
    const base = ty + S * .22, engine = wx(3) + off + S * .12; const wheel = (x, r) => { const y = base - S * (r * .825 - .27), a = (x + off * 1.2) / (r * S); c.save(); c.translate(x, y); c.scale(1, .83); c.rotate(a); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = S * .028; c.beginPath(); for (let i = 0; i < 3; i++) { const q = i * Math.PI / 3, m = r * S * .55; c.moveTo(Math.cos(q) * m, Math.sin(q) * m); c.lineTo(-Math.cos(q) * m, -Math.sin(q) * m) } c.stroke(); c.restore(); return [x + Math.cos(a) * r * S * .4, y + Math.sin(a) * r * S * .35] };
    stamp('train', j.c, 1, S, engine, base + bob(3), 1, 1, 1, 1, go > 0 && go < .4 ? -.025 : 0); { const [x, y] = wheel(engine - S * .42, .2); wheel(engine + S * .02, .14); const [X, Y] = wheel(engine + S * .34, .14); c.strokeStyle = '#dfe6f5'; c.lineWidth = S * .05; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke() }
    for (let i = 0; i < 3; i++) { stamp('train', j.c, 0, S, wx(i) + off, base + bob(i)) }
    if (t - (j.smoke || 0) > (go > 0 ? 45 : 85)) { j.smoke = t; puff(engine + S * .42, ty - S * .85, S * (go > 0 ? .24 : .16), 1, -S * .8) } if (go > 0 && !j.gone) { j.gone = true; for (let i = 0; i < 5; i++) tone(150 + i * 14, 70, i * .085, .06, .1, 'square') }
    const on = []; j.ids.forEach((id, i) => { const k = cars.get(id), h = ease(clamp((e - IN + HOP - 60 + i * 40) / HOP)), lift = Math.min(1, e / 150); k.x = k.fx + (wx(i) + off * (h === 1 ? 1 : 0) - k.fx) * h; k.y = k.fy + (base - S * .34 - k.fy) * h - Math.sin(h * Math.PI) * S * .7 - lift * (1 - h) * S * .14; k.a = 0; k.lean = h > 0 && h < 1 ? Math.sin(h * Math.PI) * .16 : go > 0 ? -Math.min(.1, go * .5) : 0; k.size = S / U * (.98 - .16 * h); if (h === 1) k.y += bob(i); paint(k); if (h === 1) { on.push(i); if (!k.on) { k.on = true; k.land = t; tone(300 + i * 60, 200, 0, .07, .1, 'triangle'); stars(k.x, base - S * .6) } } });
    if (on.length) { c.save(); c.beginPath(); c.rect(-9, base - S * .2, W + 18, S); c.clip(); for (const i of on) stamp('train', j.c, 0, S, wx(i) + off, base + bob(i)); c.restore() } for (let i = 0; i < 3; i++) for (const x of [-.3, .3]) wheel(wx(i) + off + x * S, .13); // the side of the wagon is in front of the car
  }
  // smoke and stars
  puffs = puffs.filter(p => t - p.t < p.life); for (const p of puffs) { more = true; const e = (t - p.t) / p.life, x = p.x + p.vx * e, y = p.y + p.vy * e + (p.wood ? U * 1.6 * e * e : 0); if (p.wood) { c.save(); c.globalAlpha = 1 - e ** 3; c.translate(x, y); c.rotate(p.a + e * p.spin); c.fillStyle = '#7a3a0e'; c.fillRect(-p.r, -p.r * .32, p.r * 2, p.r * .8); c.fillStyle = p.wood; c.fillRect(-p.r, -p.r * .4, p.r * 2, p.r * .66); c.restore(); continue } c.globalAlpha = (1 - e) * (p.star ? 1 : .55); c.fillStyle = p.star ? '#ffe45c' : '#fff'; c.beginPath(); if (p.star) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + e * 2, m = p.r * (1 - e * .6) * (i % 2 ? .38 : 1); c.lineTo(x + Math.cos(a) * m, y + Math.sin(a) * m) } else c.arc(x, y, p.r * (.5 + e), 0, 7); c.fill() } c.globalAlpha = 1;
  for (const j of jobs) if (j.t && rail - j.t > IN + STAY + OUT) { j.done = true; for (const id of j.ids) cars.delete(id) }
  jobs = jobs.filter(j => !j.done);
  if (!jobs.length && kit.playing && ![...cars.values()].some(k => k.mode === 'drive')) {
    if (R.won(s)) { over = true; kit.win(3) }
    else if (over && R.lost(s)) kit.lose({en: 'No space left', de: 'Alles voll'}, s.spaces > R.SPACES ? '' : {en: 'Two more spaces keep you going.', de: 'Mit zwei Plätzen mehr geht es weiter.'});
  }
  if (more) draw();
}
// now and then a car that is awake blinks or hops
if (!calm) setInterval(() => { if (asleep || over || !s || document.hidden) return; const awake = [...cars.values()].filter(k => !k.box && (k.mode === 'park' || k.mode === 'lot' && k.free)), k = awake[Math.random() * awake.length | 0]; if (!k) return; if (Math.random() < .22) k.hop = now(); else k.blink = now(); draw(); setTimeout(draw, 140) }, 750);
document.fonts?.load('700 20px Fredoka').then(() => { for (const key of stamps.keys()) if (key.startsWith('badge')) stamps.delete(key); draw() }, () => {});
self.test = {spot: i => { const p = spotOf(i); return [p.x, p.y - U * .1] }, state: () => s}; // for tools/test.mjs
