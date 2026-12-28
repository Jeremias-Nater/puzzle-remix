// Car Parking Jam: tap the cars that can drive out. Three of one colour take the train, and the spaces must never be full.
import {play, now, tone, buzz, calm} from './kit.js';
import * as R from './rules.js';
import * as A from './art.js';

const svg = p => `<svg viewBox="0 0 40 40">${p}</svg>`;
const ICON = {
  undo: svg('<path d="M15 6L6 15l9 9M7 15h17a10 10 0 0 1 0 19h-7" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'),
  mix: svg('<path d="M4 12h6c9 0 11 16 20 16h5M4 28h6c3 0 5-2 7-5M23 17c2-3 4-5 7-5h5" fill="none" stroke="#7ee0ff" stroke-width="4.500" stroke-linecap="round"/><path d="M31 6l6 6-6 6M31 22l6 6-6 6" fill="none" stroke="#7ee0ff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'),
  magnet: svg('<path d="M9 5v15a11 11 0 0 0 22 0V5" fill="none" stroke="#ff5a66" stroke-width="8"/><path d="M5 5h8v7H5zM27 5h8v7h-8z" fill="#fff"/>'),
};
const kit = play({
  id: 'parking', name: {en: 'Car Parking Jam', de: 'Car Parking Jam'}, levels: R.COUNT, start,
  resize() { c = kit.fit2d(); if (s) layout(); draw() },
  powers: [
    {id: 'undo', name: {en: 'Undo', de: 'Zurück'}, icon: ICON.undo, price: 10},
    {id: 'mix', name: {en: 'Mix the colours', de: 'Farben mischen'}, icon: ICON.mix, price: 25},
    {id: 'magnet', name: {en: 'Fetch three cars', de: 'Drei Autos holen'}, icon: ICON.magnet, price: 50},
  ],
  power(id) {
    if (over || !s) return false;
    if (id === 'undo') { if (!past.length) return false; s = past.pop(); jobs = []; sync(true); draw(); return true }
    if (id === 'mix') { const old = R.copy(s); if (!R.shuffle(s, Math.random)) return false; past.push(old); const t = now(); s.grid.forEach((v, i) => { const k = R.isCar(v) && cars.get(s.id[i]); if (k && k.c !== v - R.CAR) { k.old = k.c; k.c = v - R.CAR; k.flip = t + Math.random() * 180 } }); draw(); return true }
    const old = R.copy(s), before = new Set(old.id), out = R.magnet(s); if (!out) return false; past.push(old);
    for (const x of out) if (!cars.has(x.id)) { const p = spotOf(x.from ?? s.tunnels[(x.id / 1000 | 0) - 1].at); cars.set(x.id, sprite(x, p.x, p.y)) }
    for (const x of out) { const k = cars.get(x.id); k.box = false; k.way = []; k.mode = 'lift' }
    row = row.filter(id => !out.some(x => x.id === id)); trio(out); sync(); draw(); return true;
  },
  revive: {name: {en: 'Two more spaces', de: 'Zwei Plätze mehr'}, price: 50, go() { s.spaces += 2; over = false; past = []; layout(); draw() }},
});

let s = null, past = [], over = false; // the level (s.most: the most spaces used so far), earlier states, no more taps
let cars = new Map(), row = [], jobs = [], fades = []; // drawings of the cars, who stands in the spaces from left to right, trains, things that disappear
let c = null, back = null, sprites = new Map(), U = 40, S = 40, gx = 0, gy = 0, lane = 0, sy = 0, ty = 0, W = 0, H = 0, queued = false, last = 0, turn = 0;
const chunks = {}, load = k => chunks[k] ||= fetch(`levels/${k}.json`).then(r => r.json()).catch(e => { delete chunks[k]; throw e });
const TIPS = {
  0: {en: 'Tap a car that can drive out at the bottom. Three of one colour take the train.', de: 'Tippe auf ein Auto, das unten hinausfahren kann. Drei gleiche nehmen den Zug.'},
  1: {en: 'When all the spaces are full, you lose. Stay off the star spaces to keep your stars.', de: 'Sind alle Plätze voll, hast du verloren. Lass die Sternplätze frei, um die Sterne zu behalten.'},
  5: {en: 'A box opens when a car next to it leaves.', de: 'Eine Kiste geht auf, wenn ein Auto daneben wegfährt.'},
  10: {en: 'More cars wait in the tunnel. The number says how many.', de: 'Im Tunnel warten weitere Autos. Die Zahl sagt, wie viele.'},
  18: {en: 'A barrier opens after that many cars have left.', de: 'Eine Schranke öffnet, wenn so viele Autos weg sind.'},
};

async function start(n) {
  const mine = ++turn; s = null; over = true; cars.clear(); row = []; jobs = []; fades = []; past = []; draw();
  let list; for (let wait = 500; !list; wait = Math.min(8000, wait * 2)) try { list = await load(n / R.CHUNK | 0) } catch (e) { if (mine !== turn) return; kit.hint({en: 'Loading the level …', de: 'Level wird geladen …'}); await new Promise(r => setTimeout(r, wait)) }
  if (mine !== turn) return;
  s = R.read(list[n % R.CHUNK]); over = false; s.most = 0; kit.hint(TIPS[n] || ''); layout(); draw(); return {hard: s.hard};
}

/* ---------- where things are ---------- */
const spotOf = i => ({x: gx + (i % s.w + .5) * U, y: gy + ((i / s.w | 0) + .5) * U}), slotX = i => W / 2 + (Math.min(i, s.spaces - 1) - (s.spaces - 1) / 2) * S;
function layout() {
  W = innerWidth; H = innerHeight; const a = kit.area(); S = Math.min((a.w - 6) / s.spaces, 58);
  const under = S * 2.35; U = Math.min((a.w - 20) / s.w, (a.h - under - 10) / (s.h + .8), 64);
  const all = U * (s.h + .8) + under + 10, y0 = a.y + Math.max(0, (a.h - all) / 2); gx = W / 2 - s.w * U / 2; gy = y0 + 10; lane = gy + (s.h + .42) * U; sy = gy + (s.h + .8) * U + S * .6; ty = sy + S * 1.25;
  sprites.clear(); jobs = []; paintBack(); sync(true);
}
function paintBack() { // everything that never moves, painted once
  const q = c.getTransform().a; back = new OffscreenCanvas(Math.ceil(W * q), Math.ceil(H * q)); const b = back.getContext('2d'); b.scale(q, q); const r = R.rng(s.w * 31 + s.h), rect = (x, y, w, h, rad, f) => { b.fillStyle = f; b.beginPath(); b.roundRect(x, y, w, h, rad); b.fill() };
  b.fillStyle = '#4f9f55'; b.fillRect(0, 0, W, H);
  for (let i = 0; i < W * H / 2600; i++) { const x = r() * W, y = r() * H; b.fillStyle = i % 9 ? '#5dae60' : ['#ffe27a', '#ffffff', '#ffb3d6'][i % 3]; b.beginPath(); b.ellipse(x, y, i % 9 ? 7 : 2.2, i % 9 ? 2.5 : 2.2, 0, 0, 7); b.fill() }
  const w = s.w * U, h = s.h * U, x = gx, y = gy, top = lane - U * .4, end = sy + S * .62;
  rect(-20, top, W + 40, end - top, 0, '#3c435a'); // the road
  rect(x - 9, y - 9, w + 18, h + 20, 14, '#2c6b3b'); rect(x - 9, y - 11, w + 18, h + 14, 14, '#e6dcc6'); rect(x - 2, y - 3, w + 4, top - y + 8, 8, '#4a5270');
  b.strokeStyle = '#646d8e'; b.lineWidth = 1.5; b.beginPath(); for (let i = 1; i < s.w; i++) { b.moveTo(x + i * U, y + 4); b.lineTo(x + i * U, y + h - 2) } b.stroke();
  const hw = s.spaces * S; rect(W / 2 - hw / 2 - 3, sy - S * .54, hw + 6, S * 1.08, 10, '#f3efe4');
  for (let i = 0; i < s.spaces; i++) { const X = slotX(i), star = i >= 5 && i < 7; rect(X - S / 2 + 1.5, sy - S * .5, S - 3, S, 6, star ? '#5a4a3a' : '#2b3148'); if (star) { b.save(); b.translate(X, sy); b.scale(S * .3, S * .3); b.fillStyle = '#ffd23f'; b.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, m = k % 2 ? .45 : 1; b.lineTo(Math.cos(a) * m, Math.sin(a) * m) } b.fill(); b.restore() } }
  for (let X = -4; X < W + 20; X += S * .42) rect(X, ty - S * .4, S * .17, S * .82, 2, '#7a5636'); for (const Y of [-.25, .22]) { rect(-5, ty + Y * S, W + 10, 4, 0, '#39405a'); rect(-5, ty + Y * S - 1, W + 10, 3, 0, '#c9d0de') }
  s.grid.forEach((v, i) => { if (v === R.TREE || R.isTunnel(v)) { const p = spotOf(i); b.save(); b.translate(p.x, p.y); b.scale(U, U); v === R.TREE ? A.tree(b, i) : A.tunnel(b, s.tunnels[v - R.TUNNEL].d); b.restore() } });
}
// a small picture, kept for the current size
function stamp(key, size, x, y, scale, angle, paint, alpha = 1) {
  const q = c.getTransform().a, id = key + '/' + size; let im = sprites.get(id);
  if (!im) { const n = Math.ceil(size * q * 1.5); im = new OffscreenCanvas(n, n); const b = im.getContext('2d'); b.translate(n / 2, n / 2); b.scale(size * q, size * q); paint(b); sprites.set(id, im) }
  const m = size * 1.5; c.save(); c.globalAlpha = alpha; c.translate(x, y); if (angle) c.rotate(angle); c.scale(scale, scale); c.drawImage(im, -m / 2, -m / 2, m, m); c.restore();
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
    if (k.box && R.isCar(v)) { k.box = false; k.c = k.old = v - R.CAR; k.pop = t; fades.push({kind: 'box', ...spotOf(i), t}); tone(420, 700, .05, .12, .09, 'triangle') }
  });
  const dist = R.roads(s); s.grid.forEach((v, i) => { if (R.isCar(v)) { const k = cars.get(s.id[i]); k.free = R.canGo(s, i, dist); if (jump) k.dim = k.free ? 0 : 1 } });
}
kit.canvas.addEventListener('pointerdown', e => {
  if (!kit.playing || over || !s) return; const x = Math.floor((e.clientX - gx) / U), y = Math.floor((e.clientY - gy) / U); if (x < 0 || y < 0 || x >= s.w || y >= s.h) return;
  const i = y * s.w + x, v = s.grid[i]; if (v < R.CAR || R.isTunnel(v) || R.isGate(v)) return;
  if (!R.canGo(s, i)) { cars.get(s.id[i]).shake = now(); tone(200, 150, 0, .12, .13, 'triangle'); buzz(12); return draw() }
  drive(i);
});
function drive(i) {
  past.push(R.copy(s)); if (past.length > 60) past.shift(); kit.hint('');
  const id = s.id[i], k = cars.get(id), gates = s.grid.map((v, j) => R.isGate(v) ? j : -1).filter(j => j >= 0), way = R.route(s, i).map(spotOf);
  k.way = [...way.slice(1), {x: way[way.length - 1].x, y: lane}]; k.mode = 'drive'; k.free = true;
  const car = R.leave(s, i); s.most = Math.max(s.most, s.hold.length + 1); const three = R.park(s, car);
  // next to its colour among the ones still standing there
  let at = row.length; while (at && cars.get(row[at - 1]).c !== car.c) at--; row.splice(at || row.length, 0, id);
  for (const j of gates) if (s.grid[j] === R.FREE) { fades.push({kind: 'gate', ...spotOf(j), t: now()}); tone(300, 600, .1, .2, .08) }
  tone(130, 210, 0, .22, .1, 'sawtooth'); tone(700, 760, 0, .05, .05); buzz(8);
  if (three) trio(three); else if (R.lost(s)) over = true;
  sync(); draw();
}
function trio(list) { jobs.push({ids: list.map(x => x.id), c: list[0].c, t: 0}) }

/* ---------- drawing ---------- */
const draw = () => { if (!queued) { queued = true; requestAnimationFrame(frame) } }, clamp = t => Math.max(0, Math.min(1, t)), ease = t => t * t * (3 - 2 * t);
const IN = 480, STAY = 180, OUT = 520, HOP = 260; // a train: comes in, waits, leaves; a car jumping on
function frame() {
  queued = false; if (!c) return; const t = now(), dt = Math.min(.04, (t - last) / 1000 || .016); last = t; let more = false;
  if (!s || !back) { c.clearRect(0, 0, W || innerWidth, H || innerHeight); return }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(back, 0, 0); c.restore();
  const near = (k, x, y, f) => { const e = calm ? 1 : 1 - Math.exp(-dt * f); k.x += (x - k.x) * e; k.y += (y - k.y) * e; if (Math.abs(k.x - x) + Math.abs(k.y - y) > .4) more = true; else { k.x = x; k.y = y } };
  // the trains. A train starts when its three cars have arrived
  const wx = i => W / 2 + (i - 1) * S * 1.12 - S * .3; let free = 0;
  for (const j of jobs) {
    if (!j.t && j.ids.every(id => ['park', 'lift'].includes(cars.get(id).mode)) && t >= free) { j.t = t; row = row.filter(id => !j.ids.includes(id)); j.ids.forEach(id => { const k = cars.get(id); k.mode = 'lift'; k.fx = k.x; k.fy = k.y }); [523, 659, 784].forEach((f, i) => tone(f, f, i * .06, .16, .1, 'triangle')); tone(880, 880, .3, .16, .05, 'square'); tone(1100, 1100, .3, .16, .04, 'square'); buzz(20) }
    free = j.t ? j.t + IN + STAY + 200 : Infinity;
  }
  // cars
  for (const [id, k] of cars) {
    if (k.mode === 'drive') {
      more = true; let step = dt * U * 15 * (calm ? 50 : 1); const end = () => k.way.length ? k.way[0] : null;
      while (step > 0) {
        const X = slotX(row.indexOf(id)), p = end() || (Math.abs(k.x - X) > .5 && k.y < sy - S * .35 ? {x: X, y: k.y} : {x: X, y: sy}), dx = p.x - k.x, dy = p.y - k.y, d = Math.hypot(dx, dy);
        if (d > .5) { const want = Math.atan2(dy, dx) - Math.PI / 2; let da = (want - k.a + 9 * Math.PI) % (2 * Math.PI) - Math.PI; k.a += da * Math.min(1, dt * 24) }
        if (d <= step) { k.x = p.x; k.y = p.y; step -= Math.max(d, .01); if (k.way.length) k.way.shift(); else if (p.y === sy) { k.mode = 'park'; tone(240, 170, 0, .07, .12, 'triangle'); break } } else { k.x += dx / d * step; k.y += dy / d * step; step = 0 }
      }
      const g = clamp((k.y - lane) / Math.max(1, sy - lane)); k.size = 1 + (S * .98 / U - 1) * g;
    } else if (k.mode === 'park') { near(k, slotX(row.indexOf(id)), sy, 16); turnTo(k, 0); k.size += (S * .98 / U - k.size) * .4 }
    else if (k.mode === 'lot') { if (t >= k.born) { near(k, k.home.x, k.home.y, 14); if (Math.abs(k.x - k.home.x) + Math.abs(k.y - k.home.y) < U * .3) turnTo(k, 0); k.size += (1 - k.size) * (calm ? 1 : .25); if (Math.abs(k.size - 1) > .01) more = true; else k.size = 1 } else more = true }
    const want = k.mode === 'lot' && !k.free && !k.box ? 1 : 0; if (Math.abs(k.dim - want) > .02) { k.dim += (want - k.dim) * (calm ? 1 : .2); more = true } else k.dim = want;
  }
  function turnTo(k, a) { const d = (a - k.a + 9 * Math.PI) % (2 * Math.PI) - Math.PI; if (Math.abs(d) > .01) { k.a += d * .3; more = true } else k.a = a }
  const paint = (k, id) => {
    let {x, y} = k, z = k.size; if (z < .02) return; const e = (t - k.shake) / 320; if (e < 1) { x += Math.sin(e * 19) * U * .07 * (1 - e); more = true }
    if (k.box) return stamp('box', U, x, y, z, 0, A.parcel);
    const p = (t - (k.pop || 0)) / 260; if (p < 1) { z *= .6 + .4 * ease(clamp(p)); more = true }
    let col = k.c, sx = 1; if (k.flip) { const f = (t - k.flip) / 260; if (f >= 1) k.flip = 0; else { more = true; if (f < .5) col = k.old; sx = Math.max(.05, Math.abs(1 - 2 * clamp(f))) } }
    c.fillStyle = 'rgba(16,20,36,.32)'; c.save(); c.translate(x + U * .03, y + U * (k.mode === 'lift' ? .16 : .06)); c.rotate(k.a); c.scale(z * sx * U, z * U); c.beginPath(); c.roundRect(-.38, -.45, .76, .93, .2); c.fill(); c.restore();
    c.save(); c.translate(x, y); c.scale(sx, 1); stamp('car' + col, U, 0, 0, z, k.a, b => A.car(b, col)); if (k.dim > .02) stamp('dim' + col, U, 0, 0, z, k.a, b => { A.car(b, col); A.blocked(b) }, k.dim); c.restore();
  };
  for (const [id, k] of cars) if (k.mode === 'lot' || k.mode === 'park') paint(k, id);
  // numbers on tunnels and gates
  s.grid.forEach((v, i) => { const p = spotOf(i); if (R.isGate(v)) { stamp('gate', U, p.x, p.y, 1, 0, A.gate); const n = s.gates[v - R.GATE] - s.gone; stamp('n' + n, U, p.x, p.y, 1, 0, b => A.badge(b, n, '#fff', '#a81a2b')) }
    if (R.isTunnel(v)) { const k = v - R.TUNNEL, n = s.tunnels[k].q.length - s.next[k], d = R.STEP[s.tunnels[k].d]; if (n) stamp('t' + n, U, p.x - d[0] * U * .2, p.y - d[1] * U * .2, 1, 0, b => A.badge(b, n)); else stamp('shut' + s.tunnels[k].d, U, p.x, p.y, 1, 0, b => { b.fillStyle = 'rgba(60,68,92,.6)'; b.beginPath(); b.roundRect(-.47, -.47, .94, .97, .12); b.fill() }) } });
  fades = fades.filter(f => t - f.t < 300); for (const f of fades) { more = true; const e = (t - f.t) / 300; stamp(f.kind === 'box' ? 'box' : 'gate', U, f.x, f.y - e * U * .3, 1 + e * .35, f.kind === 'box' ? 0 : -e * .5, f.kind === 'box' ? A.parcel : A.gate, 1 - e) }
  for (const [id, k] of cars) if (k.mode === 'drive') paint(k, id);
  for (const j of jobs) {
    more = true; if (!j.t) { for (const id of j.ids) { const k = cars.get(id); if (k.mode === 'lift') paint(k, id) } continue } const e = t - j.t, far = W / 2 + S * 3.2, off = e < IN ? -far * (1 - ease(e / IN)) * 1.15 : e < IN + STAY ? 0 : far * 1.3 * ((e - IN - STAY) / OUT) ** 2;
    stamp('engine' + j.c, S, wx(3) + off + S * .02, ty, 1, 0, b => A.engine(b, j.c)); for (let i = 0; i < 3; i++) stamp('wagon' + j.c, S, wx(i) + off, ty, 1, 0, b => A.wagon(b, j.c));
    j.ids.forEach((id, i) => { const k = cars.get(id), h = ease(clamp((e - IN + HOP - 60 + i * 40) / HOP)), lift = Math.min(1, e / 150); k.x = k.fx + (wx(i) + off * (h === 1 ? 1 : 0) - k.fx) * h; k.y = k.fy + (ty - S * .04 - k.fy) * h - Math.sin(h * Math.PI) * S * .5 - lift * (1 - h) * S * .12; k.a = h * -Math.PI / 2; const at = S / U * .8, from = S / U; k.size = from + (at - from) * h; paint(k, id) });
  }
  for (const j of jobs) if (j.t && t - j.t > IN + STAY + OUT) { j.done = true; for (const id of j.ids) cars.delete(id) }
  jobs = jobs.filter(j => !j.done);
  if (!jobs.length && kit.playing && ![...cars.values()].some(k => k.mode === 'drive')) {
    if (R.won(s)) { over = true; kit.win(s.most >= 7 ? 1 : s.most === 6 ? 2 : 3) }
    else if (over && R.lost(s)) kit.lose({en: 'No space left', de: 'Alles voll'}, {en: 'Two more spaces keep you going.', de: 'Mit zwei Plätzen mehr geht es weiter.'});
  }
  if (more) draw();
}
document.fonts?.ready.then(() => { sprites.clear(); draw() });
self.test = {spot: i => { const p = spotOf(i); return [p.x, p.y] }, state: () => s}; // for tools/test.mjs
