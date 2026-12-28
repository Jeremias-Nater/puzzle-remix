// Fluid Sort: tap a tube, tap another one, until every colour has its own tube.
import {play, now, tone, buzz, calm} from './kit.js';
import {COUNT, CAP, build, top, run, full, amount, solved, moves, solve} from './rules.js';

const COLORS = ['#ff4d5e', '#ff9130', '#ffd92e', '#5fd13f', '#12805a', '#38d6e8', '#3b78ff', '#17337f', '#9a4dff', '#ff7fc6', '#a05a2c', '#eef3f7'];
const ICON = {
  undo: '<svg viewBox="0 0 40 40"><path d="M14 8L5 17l9 9M6 17h17a10 10 0 0 1 0 19h-6" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" transform="translate(1 -2)"/></svg>',
  hint: '<svg viewBox="0 0 40 40"><path d="M20 3a12 12 0 0 0-7 21.700c1.500 1.200 2 2.300 2 4.300h10c0-2 .5-3.100 2-4.300A12 12 0 0 0 20 3z" fill="#ffd23f"/><path d="M15.500 33h9M17.500 37h5" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
  tube: '<svg viewBox="0 0 40 40"><path d="M12 5v23a8 8 0 0 0 16 0V5" fill="#ffffff30" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/><path d="M14 20h12v8a6 6 0 0 1-12 0z" fill="#38d6e8"/><path d="M32 6v10M27 11h10" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/></svg>',
};
const kit = play({
  id: 'fluid', name: {en: 'Fluid Sort', de: 'Fluid Sort'}, levels: COUNT, start, resize,
  powers: [
    {id: 'undo', name: {en: 'Undo', de: 'Zurück'}, icon: ICON.undo, price: 5},
    {id: 'hint', name: {en: 'Show a move', de: 'Zug zeigen'}, icon: ICON.hint, price: 15},
    {id: 'tube', name: {en: 'Extra tube', de: 'Extra Glas'}, icon: ICON.tube, price: 50},
  ],
  power(id) {
    if (flows.length) return false;
    if (id === 'undo') return undo();
    if (id === 'tube') { if (tubes.length > level.tubes.length + 1) return false; addTube(); return true }
    const way = solve(tubes, 60000); if (!way) { kit.hint({en: 'No way out from here. Undo or take an extra tube.', de: 'Von hier geht es nicht auf. Geh zurück oder nimm ein Extra-Glas.'}, 4000); return false }
    tip = way[0]; picked = -1; draw(); return true;
  },
  revive: {name: {en: 'Extra tube', de: 'Extra Glas'}, price: 50, go: () => addTube()},
});

let level, tubes = [], known = [], past = [], picked = -1, tip = null, flows = [], lift = [], steps = 0, won = 0;
let c = null, W = 0, H = 0, U = 40, spots = [], queued = false;

function start(n) {
  level = build(n); tubes = level.tubes.map(t => [...t]); past = []; picked = -1; tip = null; flows = []; lift = tubes.map(() => 0); steps = 0; won = 0;
  known = tubes.map(t => t.map((_, i) => !level.hidden || i >= t.length - run(t))); // hidden levels show only what is on top
  kit.hint(n === 0 ? {en: 'Tap a tube, then tap where to pour it.', de: 'Tippe auf ein Glas und dann dorthin, wo du es ausgiessen willst.'} : n === 1 ? {en: 'Only the same colour goes on top of a colour.', de: 'Auf eine Farbe passt nur dieselbe Farbe.'} : level.hidden ? {en: 'Some colours are hidden until they are on top.', de: 'Manche Farben siehst du erst, wenn sie oben sind.'} : '');
  layout(); draw(); return {hard: level.hard};
}
function addTube() { tubes.push([]); known.push([]); lift.push(0); past = []; tip = null; layout(); draw() }
function undo() {
  const p = past.pop(); if (!p) return false;
  tubes[p.i].push(...tubes[p.j].splice(-p.n)); known[p.i].push(...known[p.j].splice(-p.n)); picked = -1; tip = null; draw(); return true;
}

/* ---------- where the tubes stand (U: the inside width of a tube) ---------- */
function layout() {
  if (!c || !tubes.length) return; const a = kit.area(), n = tubes.length; let best = 0, rows = 1;
  for (let r = 1; r <= 4; r++) { const per = Math.ceil(n / r), u = Math.min(a.w / (per * 1.5), a.h / (r * (CAP + 1.9)), 62); if (u > best) { best = u; rows = r } }
  U = best; spots = []; const per = Math.ceil(n / rows), rh = Math.min(a.h / rows, U * (CAP + 2.6)), y0 = a.y + (a.h - rh * rows) / 2;
  for (let i = 0; i < n; i++) { const r = i / per | 0, m = r === rows - 1 ? n - per * r : per, gap = Math.min(a.w / m, U * 1.9); spots.push({x: a.x + a.w / 2 + (i - r * per - (m - 1) / 2) * gap, y: y0 + rh * (r + 1) - (rh - U * (CAP + .35)) / 2 + U * .3}) }
}
function resize() { c = kit.fit2d(); W = innerWidth; H = innerHeight; layout(); draw() }

/* ---------- playing ---------- */
const locked = i => flows.some(f => f.i === i || f.j === i);
kit.canvas.addEventListener('pointerdown', e => {
  if (!kit.playing) return; let k = -1, d = 1e9;
  spots.forEach((s, i) => { const dx = Math.abs(e.clientX - s.x), dy = Math.abs(e.clientY - (s.y - U * CAP / 2)); if (dx < U * .95 && dy < U * (CAP / 2 + .9) && dx + dy < d) { d = dx + dy; k = i } });
  if (k < 0) { picked = -1; return draw() } if (locked(k)) return;
  if (picked < 0) { if (tubes[k].length && !full(tubes[k])) { picked = k; tone(520, 620, 0, .07, .08); buzz(8) } return draw() }
  if (picked === k) { picked = -1; return draw() }
  const n = amount(tubes[picked], tubes[k]);
  if (!n) { if (tubes[k].length && !full(tubes[k])) { picked = k; tone(520, 620, 0, .07, .08) } else { picked = -1; tone(190, 150, 0, .12, .14, 'triangle') } return draw() }
  go(picked, k, n);
});
function go(i, j, n) {
  const from = tubes[i].length, to = tubes[j].length, color = top(tubes[i]);
  tubes[j].push(...tubes[i].splice(-n)); known[j].push(...known[i].splice(-n)); past.push({i, j, n}); steps++; picked = -1; tip = null; kit.hint('');
  flows.push({i, j, n, color, from, to, t0: now(), lift: lift[i], sound: false}); draw();
}
function landed(f) {
  const t = tubes[f.i], k = known[f.i], r = run(t); let news = false; for (let q = t.length - r; q < t.length; q++) if (!k[q]) k[q] = news = true;
  if (full(tubes[f.j])) { tubes[f.j].t = now(); [0, 4, 7, 12].forEach((s, i) => tone(520 * 2 ** (s / 12), 520 * 2 ** (s / 12), i * .05, .16, .1, 'triangle')); buzz(20) }
  if (flows.length) return;
  if (solved(tubes)) { won = now(); kit.win(steps <= level.par + 2 ? 3 : steps <= level.par * 1.35 + 3 ? 2 : 1) }
  else if (!moves(tubes).length) kit.lose({en: 'No moves left', de: 'Kein Zug mehr möglich'}, {en: 'An extra tube gets you going again.', de: 'Mit einem Extra-Glas geht es weiter.'});
}

/* ---------- drawing ---------- */
const draw = () => { if (!queued) { queued = true; requestAnimationFrame(frame) } };
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, clamp = t => Math.max(0, Math.min(1, t));
const TALL = CAP + .35; // height of a tube in units
const RIM = [1, 1];
function glass(x) { // outline of the inside, the origin is the middle of the bottom
  const r = .5; x.beginPath(); x.moveTo(-.5, -TALL); x.lineTo(-.5, -r); x.arc(0, -r, r, Math.PI, 0, true); x.lineTo(.5, -TALL);
}
// layers: [colour or -1 for unknown, height] from bottom to top. angle: how far the tube is tipped; the surface stays level
function tube(x, y, angle, layers, look = {}) {
  c.save(); c.translate(x, y); c.rotate(angle); c.scale(U, U);
  glass(c); c.fillStyle = 'rgba(255,255,255,.10)'; c.fill();
  c.save(); glass(c); c.closePath(); c.clip();
  let sum = 0; const lines = layers.map(([, h]) => sum += h), slope = Math.tan(-angle);
  for (let i = layers.length - 1; i >= 0; i--) {
    const h = lines[i], [col] = layers[i], isTop = i === layers.length - 1; c.fillStyle = col < 0 ? '#5d7f9d' : COLORS[col];
    c.beginPath();
    // through the middle of the tube at height h, level on the screen, with a little swell while things move
    const w = look.wave && isTop ? look.wave : 0; for (let k = 0; k <= 8; k++) { const u = -.6 + k * .15; c.lineTo(u, -h + u * slope + Math.sin(u * 9 + now() / 70) * w) }
    c.lineTo(.6, 1); c.lineTo(-.6, 1); c.closePath(); c.fill();
    if (isTop && !angle) { c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(-.5, -h, 1, .09) }
    if (col < 0 && !angle) { c.fillStyle = '#fff'; c.font = '600 .62px Fredoka,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, -h + layers[i][1] / 2 + .03) }
  }
  c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.roundRect(-.36, -TALL + .35, .13, TALL - 1, .07); c.fill();
  c.restore();
  glass(c); c.lineWidth = .09; c.lineCap = 'round'; c.strokeStyle = look.ring || 'rgba(255,255,255,.85)'; c.stroke();
  c.beginPath(); c.moveTo(-.6, -TALL); c.lineTo(-.5, -TALL); c.moveTo(.5, -TALL); c.lineTo(.6, -TALL); c.lineWidth = .13; c.stroke();
  if (look.cork) { const q = look.cork; c.translate(0, -TALL - (1 - q) * 1.2); c.globalAlpha = q; c.fillStyle = '#c98a4b'; c.beginPath(); c.roundRect(-.4, -.12, .8, .42, .1); c.fill(); c.fillStyle = '#e2ab6c'; c.beginPath(); c.roundRect(-.56, -.36, 1.12, .32, .12); c.fill() }
  c.restore();
}
const stack = i => { const out = []; tubes[i].forEach((v, q) => { const col = known[i][q] ? v : -1, l = out[out.length - 1]; if (l && l[0] === col && col >= 0) l[1]++; else out.push([col, 1]) }); return out };
function frame() {
  queued = false; if (!c) return; const n = now(); let more = false; c.clearRect(0, 0, W, H); if (!tubes.length) return;
  const over = [], ends = [];
  tubes.forEach((t, i) => {
    const s = spots[i], out = flows.find(f => f.i === i), into = flows.find(f => f.j === i), want = picked === i ? 1 : 0;
    if (out) { over.push(out); return }
    if (Math.abs(lift[i] - want) > .01) { lift[i] += (want - lift[i]) * (calm ? 1 : .35); more = true } else lift[i] = want;
    let layers = stack(i), wave = 0;
    if (into) { const q = into.q || 0, l = layers[layers.length - 1]; l[1] -= into.n * (1 - q); if (l[1] <= .001) layers.pop(); wave = q > 0 && q < 1 ? .035 : 0 }
    let cork = 0, hop = 0; if (full(t) && !into) { const e = (n - (t.t || 0)) / 260; cork = clamp(e); if (e < 1) more = true }
    if (won) { const e = (n - won) / 1000 - i * .05; if (e < .5) { more = true; if (e > 0) hop = Math.sin(e * 2 * Math.PI) * .4 } }
    tube(s.x, s.y - (lift[i] * .5 + hop) * U, 0, layers, {wave, cork, ring: tip && tip.includes(i) ? '#ffd23f' : 0});
    if (tip && tip.includes(i)) { more = true; const y = s.y - U * (TALL + .75 + lift[i] * .5) + Math.sin(n / 140) * U * .1, dir = tip[0] === i ? -1 : 1; c.strokeStyle = '#ffd23f'; c.lineWidth = U * .16; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(s.x, y - dir * U * .3); c.lineTo(s.x, y + dir * U * .25); c.moveTo(s.x - U * .22, y + dir * U * .03); c.lineTo(s.x, y + dir * U * .25); c.lineTo(s.x + U * .22, y + dir * U * .03); c.stroke() }
  });
  for (const f of over) {
    const A = spots[f.i], B = spots[f.j], go = calm ? 1 : 230, flow = 130 + f.n * 130, back = calm ? 1 : 230, e = n - f.t0; more = true;
    const q = f.q = clamp((e - go) / flow), h = f.from - f.n * q, side = A.x < B.x || A.x === B.x && B.x > W / 2 ? 1 : -1; // tips towards the target
    // tipped so far that the liquid just reaches the lip; the lip stays above the middle of the target
    const tilt = hh => Math.atan2(TALL - hh, .5) * side, lip = [B.x - side * U * .12, B.y - U * (TALL + .45)];
    const k = e < go ? ease(clamp(e / go)) : e < go + flow ? 1 : 1 - ease(clamp((e - go - flow) / back)), ang = tilt(h) * k;
    const lx = side * .5 * U, ly = -TALL * U, ox = lip[0] - (lx * Math.cos(ang) - ly * Math.sin(ang)), oy = lip[1] - (lx * Math.sin(ang) + ly * Math.cos(ang));
    const x = A.x + (ox - A.x) * k, y = A.y - f.lift * .5 * U * (1 - k) + (oy - A.y) * k;
    const layers = stack(f.i), left = f.n * (1 - q); if (left > .001) { const l = layers[layers.length - 1]; if (l && l[0] === f.color) l[1] += left; else layers.push([f.color, left]) }
    if (q > 0 && q < 1) { // the stream
      if (!f.sound) { f.sound = true; for (let s = 0; s < f.n * 2 + 1; s++) tone(300 + s * 70 + Math.random() * 60, 460 + s * 80, s * .065, .06, .06) }
      c.strokeStyle = COLORS[f.color]; c.lineWidth = U * .2; c.lineCap = 'round'; c.beginPath(); c.moveTo(lip[0], lip[1]); c.quadraticCurveTo(B.x, lip[1], B.x, B.y - U * TALL); c.lineTo(B.x, B.y - U * Math.max(.1, f.to + f.n * q)); c.stroke();
    }
    tube(x, y, ang, layers, {wave: q > 0 && q < 1 ? .02 : 0}); if (e >= go + flow + back) ends.push(f);
  }
  if (ends.length) { flows = flows.filter(f => !ends.includes(f)); for (const f of ends) { lift[f.i] = 0; landed(f) } }
  if (more) draw();
}
self.test = {spot: i => [spots[i].x, spots[i].y - U * 2]}; // for tools/test.mjs
