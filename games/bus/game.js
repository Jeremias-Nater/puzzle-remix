// All Aboard: send the crowd to the buses of their colours. The rules are in rules.js, scene.js draws, models.js holds the shapes.
// This file ties them together. A tap counts at once; what is seen follows by a timetable: every passenger and bus has a list of trips with a start and an end.
import {play, tone, buzz, el, now, calm} from './kit.js';
import LEVELS from './levels.js';
import {SLOTS, DIRS, parse, clone, go, path, free, frozen, waiting, won, lost} from './rules.js';
import {createScene, ROAD, WAIT, CURB} from './scene.js'; import {CABIN, COLOR, seat} from './models.js';

const MORE = 2, STEP = .07, RIDE = .45, GAP = CABIN + .24, STOP = 1.82; // places the second time; seconds per cell; seconds for the buses to move up; from bus to bus; where the first one stops
const TIPS = {
  0: {en: 'Tap the passengers who match the bus.', de: 'Tippe auf die Passagiere, die zum Bus passen.'},
  1: {en: 'Everyone else waits below the bus. Don’t let all places fill up.', de: 'Alle anderen warten unter dem Bus. Es dürfen nicht alle Plätze voll werden.'},
  2: {en: 'You can see which buses come next.', de: 'Du siehst, welche Busse als Nächstes kommen.'},
  14: {en: 'Buses now have different numbers of seats.', de: 'Die Busse haben jetzt verschieden viele Sitze.'},
  24: {en: 'The colour under a grey coat shows once the way out is free.', de: 'Die Farbe unter dem grauen Mantel zeigt sich, sobald der Weg frei ist.'},
  36: {en: 'More passengers come out of the subway when there is room.', de: 'Aus der Unterführung kommen weitere Passagiere, sobald Platz ist.'},
  54: {en: 'Frozen: thaws after that many passengers have left.', de: 'Eingefroren: taut auf, wenn so viele Passagiere gegangen sind.'},
  74: {en: 'Two buses can be boarded at once.', de: 'Es kann in zwei Busse gleichzeitig eingestiegen werden.'},
};
const svg = p => `<svg viewBox="0 0 38 38" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const POWERS = [
  {id: 'undo', name: {en: 'Take back', de: 'Zurücknehmen'}, price: 5, icon: svg('<path d="M12 8l-6 6 6 6M7 14h15a8 8 0 0 1 0 16h-8"/>')},
  {id: 'lift', name: {en: 'Pick anyone', de: 'Beliebige Person holen'}, price: 25, icon: svg('<path d="M4 16a15 13 0 0 1 30 0z" fill="#ff7ac6" stroke="#fff"/><path d="M19 16v14M5 17l14 13 14-13"/>')},
  {id: 'place', name: {en: 'One more place', de: 'Ein Platz mehr'}, price: 40, icon: svg('<rect x="5" y="5" width="28" height="28" rx="8" stroke-dasharray="7 5"/><path d="M19 13v12M13 19h12"/>')},
];

let s = null, own = 0, level = 0, history = [], used = false, placed = false, picking = null, ending = false, paused = false;
let men = [], buses = [], freeAt = [], shiftEnd = 0, until = 0, frame = 0, last = 0, skip = 0, slow = 0, shake = {}, hops = {}, open = new Set(), events = [], built = '';
const sec = () => now() / 1000;

const left = el('div', {id: 'left'}, '<svg viewBox="0 0 24 24" fill="#fff"><circle cx="12" cy="6" r="4.300"/><path d="M4 22v-4a8 7 0 0 1 16 0v4z"/></svg><b></b>');
const kit = play({
  id: 'bus', name: {en: 'All Aboard', de: 'Alle einsteigen'}, levels: LEVELS.length, hard: level => level < 15 || level % 10 < 9 ? 0 : level % 50 === 49 ? 2 : 1,
  start(l) { level = l; own++; s = parse(LEVELS[l]); history = []; used = placed = ending = false; built = ''; settle(); if (TIPS[l]) kit.hint(TIPS[l]); layout(); wake(.1) },
  resize() { if (s) { layout(); wake(.1) } },
  pause(on) { paused = on; if (!on) wake(.1) },
  powers: POWERS, power, cancel() { if (picking) { const p = picking; picking = null; kit.hint(''); p(false); layout(); wake(.1) } },
  revive: {name: {en: MORE + ' more places', de: MORE + ' Plätze mehr'}, price: 40, go() { ending = false; used = true; s.slots.push(...Array(MORE).fill(-1)); wake(.1) }},
});
kit.slot.append(left); const view = createScene(kit.canvas);

function power(id) {
  if (ending) return false;
  if (id === 'undo') { if (!history.length) return false; const n = s.slots.length; s = history.pop(); while (s.slots.length < n) s.slots.push(-1); settle(); wake(.1); return true }
  if (id === 'place') { if (placed) { kit.hint({en: 'Only once per level.', de: 'Nur einmal pro Level.'}, 2200); return false } used = placed = true; s.slots.push(-1); wake(.1); return true }
  kit.hint({en: 'Tap anyone, even in the middle of the crowd.', de: 'Tippe auf eine beliebige Person, auch mitten in der Menge.'}); return new Promise(ok => { picking = ok; layout(); wake(.1) });
}

/* ---------- where everything is ---------- */
function layout() {
  const a = kit.area(), wide = innerWidth > innerHeight * 1.25, home = document.getElementById('k-home').getBoundingClientRect(), key = level + ' ' + own + wide;
  if (built !== key) {
    built = key; const beds = []; for (let n = 0; n < s.c * s.r; n++) if (s.cell[n] < 0 && !s.tunnels.some(t => t.y * s.c + t.x === n)) beds.push([n % s.c, n / s.c | 0]);
    view.build({c: s.c, r: s.r, beds, tunnels: s.tunnels.map(t => ({x: t.x, z: t.y, dir: t.dir})), buses: s.buses, level, wide});
  }
  const x = home.right + 14, y = 14, h = innerHeight - 30, chip = document.getElementById('k-level').getBoundingClientRect();
  if (wide) view.fit({x, y, w: innerWidth - x - 12, h}, innerWidth, innerHeight, {x, y, w: chip.left - x - 14, h}); else view.fit(a, innerWidth, innerHeight);
}
const cellAt = n => [n % s.c - (s.c - 1) / 2, 0, n / s.c | 0];
const mix = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
const stopX = rank => view.w.ox + STOP - rank * GAP, AWAY = 11;

// everybody stands where the rules say, no trips
function settle() {
  const seats = {}; men = s.color.map(() => ({home: null, trips: [], end: 0, yaw: 0})); s.at.forEach((n, i) => { if (n >= 0) men[i].home = {cell: n} }); s.slots.forEach((i, k) => { if (i >= 0) men[i].home = {slot: k} });
  let rank = 0; buses = s.buses.map(b => ({gone: b.on === b.seats, rank: b.on === b.seats ? -1 : rank++, moves: [], ready: 0, last: 0, got: [], full: 0})); s.riders ||= {};
  for (const i in s.riders) { const b = s.riders[i]; if (!buses[b].gone) { const k = seats[b] = (seats[b] ?? -1) + 1; men[i].home = {bus: b, seat: k}; buses[b].got.push(0) } }
  freeAt = []; events = []; shiftEnd = until = 0; shake = {}; hops = {}; open = new Set(free(s)); count();
}
const count = () => { left.lastElementChild.textContent = s.color.length - s.out };
// a place as x, y, z at time t
function spot(h, t) {
  if (h.cell !== undefined) return cellAt(h.cell); if (h.exit !== undefined) return [cellAt(h.exit)[0], 0, -.8];
  if (h.slot !== undefined) { const [x, z] = view.slotAt(h.slot, s.slots.length); return [x, .05, z] }
  if (h.kerb !== undefined) return [busX(h.kerb, Math.max(t, buses[h.kerb].ready)) + .9 - h.seat * .42 - h.kerb % 2 * .2, 0, CURB + .16 + h.kerb % 3 * .3 + view.w.oz];
  const [x, y, z] = seat(h.seat, s.buses[h.bus].seats); return [busX(h.bus, t) + x, y - .16, ROAD + view.w.oz + z];
}
function busX(b, t) {
  const B = buses[b]; let x = stopX(B.rank); for (const m of B.moves) { if (t < m.t0) return stopX(m.from); if (t < m.t1) { const f = (t - m.t0) / (m.t1 - m.t0); return m.to < 0 ? stopX(m.from) - .16 * Math.sin(Math.min(1, f * 4) * Math.PI) + AWAY * f ** 2.4 : mix(stopX(m.from), stopX(m.to), ease(f)) } }
  return B.rank < 0 ? view.w.ox + 50 : x;
}
const far = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

// turns what the rules report into trips
function show(log, way, lifted) {
  const t = sec(); let end = t;
  for (const e of log) {
    if (e.leave !== undefined) {
      const B = buses[e.leave], t0 = Math.max(B.last + .3, shiftEnd, t); B.full = B.last; B.moves.push({t0, t1: t0 + .8, from: B.rank, to: -1}); const gap = B.rank, id = e.leave; B.rank = -1; shiftEnd = t0 + .22 + RIDE; end = Math.max(end, t0 + .7);
      later(B.full + .05, () => { const x = busX(id, sec()), z = ROAD + view.w.oz; for (let k = -1; k < 2; k++) view.burst(x + k * .8, 1.8, z, 7, ['#ffffff', '#ffe066', COLOR[s.buses[id].color]], {v: 1.5, up: 3.4, r: .075, life: .7}); tone(784, 784, 0, .12, .08, 'triangle'); tone(1047, 1047, .08, .18, .08, 'triangle'); buzz(14) });
      later(t0, () => { tone(150, 330, 0, .45, .09, 'sawtooth'); const z = ROAD + view.w.oz; for (let k = 0; k < 4; k++) later(sec() + k * .06, () => view.burst(busX(id, sec()) - CABIN / 2, .2, z, 3, ['#ffffff', '#e4eaf6'], {v: .5, vx: -1.2, up: .7, g: -.6, r: .15, life: .55, grow: 1})) });
      for (const q of buses) if (q.rank > gap) { q.moves.push({t0: t0 + .22, t1: shiftEnd, from: q.rank, to: --q.rank}); q.ready = shiftEnd; end = Math.max(end, shiftEnd) } continue;
    }
    const m = men[e.who];
    if (e.tunnel) { const u = e.tunnel; m.home = {cell: s.at[e.who]}; m.trips = [{t0: t + .1, t1: t + .5, pts: [{cell: u.y * s.c + u.x}, m.home], from: -.7}]; m.end = t + .5; end = Math.max(end, m.end); continue }
    let start = Math.max(t, m.end); const first = e.who === way.who, pts = [], B = e.bus !== undefined ? buses[e.bus] : null, k = B ? B.got.length : 0;
    if (first && !lifted) pts.push(...way.path.map(cell => ({cell})), {exit: way.path[way.path.length - 1] % s.c}); else { pts.push(m.home); if (m.home.slot !== undefined) freeAt[m.home.slot] = start }
    const home = B ? {bus: e.bus, seat: k} : {slot: e.slot};
    if (first && lifted) { const go = B ? Math.max(start, B.ready - .3) : start; m.trips.push({t0: go, t1: go + .75, pts: [pts[0], home], hop: 3.2, fly: 1}); m.end = go + .75 }
    else {
      pts.push(B ? {kerb: e.bus, seat: k} : home); let d = 0; for (let q = 1; q < pts.length; q++) d += far(spot(pts[q - 1], t), spot(pts[q], t)); d = Math.max(.14, d * STEP); if (m.home.slot !== undefined) start = Math.max(start, B.ready - d + k * .05); else if (!B) start = Math.max(start, (freeAt[e.slot] || 0) - d); if (m.home.slot !== undefined) freeAt[m.home.slot] = start + .1;
      m.trips.push({t0: start, t1: start + d, pts, run: 1}); m.end = start + d;
      if (B) { const go = Math.max(m.end, B.ready, B.last - .2); m.trips.push({t0: go, t1: go + .32, pts: [pts[pts.length - 1], home], hop: 1.15, fly: .8}); m.end = go + .32 }
    }
    m.home = home; end = Math.max(end, m.end);
    if (B) { s.riders[e.who] = e.bus; B.last = Math.max(B.last, m.end); const n = B.got.push(m.end); later(m.end, () => tone(460 + n * 90, 640 + n * 90, 0, .1, .12)) } else later(m.end, () => { tone(300, 240, 0, .09, .1, 'triangle'); const [x, y, z] = spot(home, t); view.burst(x, y + .05, z, 5, '#ffffff', {v: .9, up: .5, g: 1, r: .06, life: .35}) });
  }
  return end;
}
const later = (t, f) => events.push({t, f, own});

function tap(i) {
  if (!kit.playing || ending || !s) return; const lift = !!picking, way = {who: i, path: path(s, i)};
  if (frozen(s, i) || !lift && !way.path) return no(i);
  const before = clone(s); before.riders = {...s.riders}; const hid = s.hidden.slice(), ice = s.at.map((n, k) => n >= 0 && frozen(s, k)), log = go(s, i); if (!log) return no(i);
  history.push(before); const was = open, t = sec(); open = new Set(free(s)); if (TIPS[level] && history.length > 2) kit.hint(''); tone(620, 760, 0, .06, .08); buzz(8); count();
  const end = show(log, way, lift); for (const q of open) if (!was.has(q) && !men[q].trips.length) hops[q] = t + .05 + Math.random() * .1;
  s.at.forEach((n, k) => { if (n < 0) return; const [x, , z] = cellAt(n); if (hid[k] && !s.hidden[k]) view.burst(x, .7, z, 9, ['#8a94ad', '#c3cadb'], {v: 1.3, up: 1.6, g: 3, r: .1, life: .45}); if (ice[k] && !frozen(s, k)) { view.burst(x, .6, z, 14, ['#c8f0ff', '#ffffff', '#8fdcff'], {v: 1.7, up: 2.6, r: .085, life: .6}); tone(1500, 900, 0, .16, .05); hops[k] = t } });
  if (lift) { const ok = picking; picking = null; kit.hint(''); layout(); ok(true) }
  if (won(s)) { ending = true; const n = used ? 1 : fullest() ? 2 : 3; later(end, () => kit.win(n)) }
  else if (lost(s)) { ending = true; later(end + .25, () => kit.lose({en: 'All places are taken', de: 'Alle Plätze sind besetzt'}, {en: 'Nobody who can get out fits the bus.', de: 'Niemand mit freiem Weg passt zum Bus.'})) }
  wake(end - sec() + .4);
}
// stars: 3 if a waiting place always stayed free, 2 if not, 1 with more places than the level gives
const fullest = () => history.some(h => !h.slots.includes(-1));
function no(i) { shake[i] = sec(); tone(210, 160, 0, .1, .12, 'triangle'); buzz([8, 30, 8]); wake(.4) }

/* ---------- moving pictures ---------- */
// While something happens every frame is drawn; otherwise people only breathe, at a third of the frames, and not at all if the player wants less motion or the phone is slow
function wake(d) { until = Math.max(until, sec() + d); if (!frame) { last = sec(); frame = requestAnimationFrame(tick) } }
function tick() {
  frame = 0; if (!s) return; const t = sec(), dt = Math.min(.05, t - last), due = events.filter(e => e.t <= t); if (due.length) { events = events.filter(e => e.t > t); for (const e of due) if (e.own === own) e.f() }
  const busy = t < until || events.length > 0; if (paused && !busy) return;
  if (busy && t - last > .042 && t - last < 1) { if ((slow += t - last > .12 ? 5 : 1) > 30 && view.simple()) layout() } else if (busy && slow) slow -= .5;
  if (busy || skip++ % 3 === 0) { draw(t, dt, busy); last = t } if (busy || !calm && !view.light) frame = requestAnimationFrame(tick);
}
// where passenger i is and what they do
function pose(i, t) {
  const m = men[i]; if (!m.home) return null; let h = m.home, at = null, yaw = 0; const p = {phase: t * 21 + i, step: 0, fly: 0, sit: false, sq: 0, tilt: 0};
  for (const q of m.trips) {
    if (t < q.t0) { at ||= spot(q.pts[0], t); break } const n = q.pts.length - 1;
    if (t < q.t1) {
      const l = q.pts.map(x => spot(x, t)); let f = (t - q.t0) / (q.t1 - q.t0); if (q.run) { const d = l.slice(1).map((x, k) => far(l[k], x)), sum = d.reduce((a, b) => a + b, 0) || 1; let k = 0; f *= sum; while (k < n - 1 && f > d[k]) f -= d[k++]; f = Math.min(1, f / (d[k] || 1)); at = l[k].map((x, a) => mix(x, l[k + 1][a], f)); yaw = Math.atan2(l[k + 1][0] - l[k][0], l[k + 1][2] - l[k][2]); p.step = 1; p.tilt = .14 }
      else { at = l[0].map((x, a) => mix(x, l[1][a], f)); if (q.hop) { at[1] += Math.sin(f * Math.PI) * q.hop; p.fly = q.fly * Math.sin(f * Math.PI); yaw = q.fly === 1 ? 0 : 2.4 * (1 - f) + .9 * f } if (q.from) { at[1] = q.from * (1 - f) ** 2; p.step = .8; yaw = Math.atan2(l[1][0] - l[0][0], l[1][2] - l[0][2]) } }
      m.yaw += Math.atan2(Math.sin(yaw - m.yaw), Math.cos(yaw - m.yaw)) * .35; return {...p, x: at[0], y: at[1], z: at[2], yaw: m.yaw};
    } at = null;
  }
  const wait = m.trips.length && t < m.end; if (!at) at = spot(h, t); if (h.bus !== undefined && !wait) { p.sit = true; yaw = .8; const since = t - m.end; if (since < .3) p.sq = Math.sin(since / .3 * Math.PI) * .22; const B = buses[h.bus]; if (B.full && t > B.full) { p.fly = Math.abs(Math.sin((t - B.full) * 11 + i)) * .9; at[1] += Math.abs(Math.sin((t - B.full) * 11 + i)) * .1 } }
  else if (h.bus !== undefined) yaw = Math.PI; else if (h.slot !== undefined && t - m.end < .25) p.sq = Math.sin((t - m.end) / .25 * Math.PI) * .16;
  m.yaw += Math.atan2(Math.sin(yaw - m.yaw), Math.cos(yaw - m.yaw)) * .25; return {...p, x: at[0], y: at[1], z: at[2], yaw: m.yaw};
}

function draw(t, dt, busy) {
  const list = [], cubes = [], tags = [], n = s.slots.length, {w} = view;
  for (let i = 0; i < men.length; i++) {
    const h = men[i].home; if (!h || h.bus !== undefined && (buses[h.bus].gone || busX(h.bus, t) > w.ox + 9)) continue; const p = pose(i, t); if (!p) continue; const inside = s.at[i] >= 0, ice = inside && frozen(s, i), can = inside && (open.has(i) || picking && !ice);
    p.color = s.color[i]; p.hidden = s.hidden[i]; p.floor = h.slot !== undefined ? .05 : 0; if (inside) { p.y += .035; p.dim = !can; p.out = can }
    if (inside && !ice && !calm && !men[i].trips.some(q => t < q.t1)) { p.sq = Math.sin(t * (can ? 4.2 : 2.1) + i * 1.7) * (can ? .028 : .012); p.fly = can ? .06 + .05 * Math.sin(t * 4.2 + i * 1.7) : 0 }
    if (hops[i] !== undefined) { const f = (t - hops[i]) / .34; if (f > 1) delete hops[i]; else if (f > 0) { p.y += Math.sin(f * Math.PI) * .32; p.fly = Math.sin(f * Math.PI) } } if (shake[i] !== undefined) { const f = t - shake[i]; if (f > .35) delete shake[i]; else { p.yaw += Math.sin(f * 34) * .5 * (1 - f / .35); p.x += Math.sin(f * 40) * .05 } }
    list.push(p); if (ice) { cubes.push([p.x, p.z]); tags.push([p.x, 1.0, p.z + .62, .46, view.label(s.ice[i] - s.out, '#1673d8')]) } else if (p.hidden) tags.push([p.x, 1.08, p.z + .3, .5, view.label('?', '')]);
  }
  for (const u of s.tunnels) { const [x, , z] = cellAt(u.y * s.c + u.x), [dx, dy] = DIRS[u.dir]; if (u.who.length) { tags.push([x - dx * .22, .95, z - dy * .22 + .1, .5, view.label(u.who.length, '#24304f')], [x + dx * .22, .5, z + dy * .22 + .1, .36, view.label(' ', COLOR[s.color[u.who[0]]])]) } }
  buses.forEach((B, b) => { let bump = 0; for (const e of B.got) if (t > e && t < e + .4) bump = Math.max(bump, Math.sin((t - e) / .4 * Math.PI * 2) * (1 - (t - e) / .4)); const m = B.moves.find(m => t > m.t0 && t < m.t1), f = m ? (t - m.t0) / (m.t1 - m.t0) : 0; view.moveBus(b, B.gone ? 99 : busX(b, t), bump, m ? m.to < 0 ? .045 * Math.sin(Math.min(1, f * 2) * Math.PI) : -.025 * Math.sin(f * Math.PI * 2) : 0) });
  view.people(list); view.cubes(cubes); view.labels(tags); view.slots(n, SLOTS, waiting(s) >= n - 1); if (view.sparks(dt)) until = Math.max(until, t + .1); view.render(busy);
}

kit.canvas.addEventListener('pointerdown', e => { // whoever is drawn closest to the finger
  if (!s || !kit.playing || ending) return; const near = view.cell() * .72; let best = -1, d = near;
  for (let i = 0; i < men.length; i++) { if (s.at[i] < 0) continue; const [x, , z] = cellAt(s.at[i]), p = view.screen(x, .5, z), q = Math.hypot(p[0] - e.clientX, (p[1] - e.clientY) * .9) - (open.has(i) ? near * .1 : 0); if (q < d) { d = q; best = i } } if (best >= 0) tap(best);
});
kit.canvas.addEventListener('webglcontextrestored', () => wake(.1));
document.fonts?.load('700 60px Fredoka').then(() => { view.forget(); wake(.1) });
self.test = {ready: l => !!s && level === l && kit.playing, spot: i => { const [x, , z] = cellAt(s.at[i]); return view.screen(x, .5, z).slice(0, 2) }, out: () => s.out, waiting: () => waiting(s)}; // for test.mjs
