// Wood Screws: take the screws out, put them into free holes, until every plank has fallen off the board.
import {play, now, tone, buzz, calm, rng} from './kit.js';
import {CELL, HALF, parse, begin, isFree, move, smash, fall, drill, drillSpot, covers, won, search, pinOf} from './rules.js';
import {COUNT, FILE, PRICE, grade, stars} from './plan.js';
import {drawBoard, drawHole, drawScrew, plankPicture, GOLD, CHIPS} from './draw.js';

const ICON = {
  undo: '<svg viewBox="0 0 40 40"><path d="M14 6L5 15l9 9M6 15h17a10 10 0 0 1 0 19h-6" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  drill: '<svg viewBox="0 0 40 40"><path d="M4 9h20a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H16l-2 13H5l2-13H4z" fill="#ff8a3d"/><path d="M28 11h4v8h-4z" fill="#fff"/><path d="M32 13.500h6M32 16.500h6" stroke="#dfe6f2" stroke-width="2.500" stroke-linecap="round"/><path d="M16 21v5" stroke="#5a2c10" stroke-width="3" stroke-linecap="round"/><path d="M8 13h10" stroke="#fff" stroke-opacity=".55" stroke-width="2.500" stroke-linecap="round"/></svg>',
  hammer: '<svg viewBox="0 0 40 40"><path d="M19 17L6 34" stroke="#d99a55" stroke-width="6" stroke-linecap="round"/><path d="M12 9l7-6 17 14-5 7-6-5-4 1-8-7z" fill="#e8edf6"/><path d="M31 13l5 4-5 7-5-4z" fill="#a9b4c8"/></svg>',
};
const TXT = {
  pick: {en: 'Tap the plank you want to smash.', de: 'Tippe auf das Brett, das weg soll.'},
  stuck: {en: 'No way on from here. Undo, drill a hole or start again.', de: 'Hier geht es nicht weiter. Geh zurück, bohr ein Loch oder fang neu an.'},
  room: {en: 'There is no room for another hole right now.', de: 'Gerade ist kein Platz für noch ein Loch.'},
  take: {en: 'Tap a screw.', de: 'Tippe auf eine Schraube.'}, put: {en: 'Now tap a free hole.', de: 'Tippe jetzt auf ein freies Loch.'}, off: {en: 'Get all planks off the board.', de: 'Alle Bretter müssen runter.'},
  net: {en: 'Waiting for the internet …', de: 'Warte auf Internet …'},
};

const kit = play({
  id: 'screw', name: {en: 'Wood Screws', de: 'Holzschrauben'}, levels: COUNT, hard: grade, start, resize, pause(on) { paused = on; if (!on) dirty() },
  powers: [
    {id: 'undo', name: {en: 'Undo', de: 'Zurück'}, icon: ICON.undo, price: PRICE.undo},
    {id: 'drill', name: {en: 'Drill another hole', de: 'Noch ein Loch bohren'}, icon: ICON.drill, price: PRICE.drill},
    {id: 'hammer', name: {en: 'Smash a plank', de: 'Ein Brett zerschlagen'}, icon: ICON.hammer, price: PRICE.hammer},
  ],
  power(id) { // false: nothing happened, so it costs nothing
    if (!L || over) return false;
    if (id === 'undo') return undo();
    if (id === 'drill') return drillHole();
    select(-1); return new Promise(ok => { picking = ok; help(); dirty() });
  },
  cancel() { stopPicking(false) },
});
const g = {c: null, board: null, x: 0, y: 0, u: 40}; // the canvas, where the first hole is, and how big a cell is

/* ---------- the level ---------- */
const files = {};
function levelText(l) { const f = Math.floor(l / FILE); files[f] ||= fetch(`levels/${f}.txt`).then(r => { if (!r.ok) throw Error(r.status); return r.text() }).then(t => t.trim().split('\n')); files[f].catch(() => { delete files[f] }); return files[f].then(a => a[l % FILE]) }
let L = null, s = null, past = [], count = 0, lv = 0, sel = -1, over = false, round = 0, picking = null, stuck = false, paused = false, asked = 0;
let screws = [], planks = [], bits = [], holes = [], idle = 0; // what is on the screen, on its way to what the rules say
async function start(l) {
  const own = ++round; let text; L = null; dirty();
  for (;;) { try { text = await levelText(l); break } catch (e) { kit.hint(TXT.net); await new Promise(r => setTimeout(r, 2000)) } if (own !== round) return }
  if (own !== round) return;
  lv = l; L = parse(text); s = begin(L); past = []; count = 0; sel = -1; over = false; picking = null; stuck = false; shown = null; bits = []; idle = now(); clearTimeout(asked);
  screws = s.at.map((h, i) => ({i, h, t: -1e9, from: null, up: 0, upT: -1e9, no: -1e9})); holes = L.holes.map(() => ({t: -1e9}));
  const r = rng(l * 31 + 7), order = [0, 1, 2, 3, 4, 5, 6]; for (let i = 6; i; i--) { const j = r() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]] }
  planks = L.planks.map((P, i) => ({P, i, tone: order[i % 7], seed: l * 40 + i, pose: s.p[i], from: null, t: -1e9, gone: false, path: null, err: null, pic: null}));
  help(); layout();
}
let shown = null;
function help() {
  const t = over ? null : picking ? TXT.pick : stuck ? TXT.stuck : lv === 0 ? (sel >= 0 ? TXT.put : count ? TXT.off : TXT.take) : lv < 3 && !count ? TXT.off : null, was = shown; shown = t; kit.hint(t || '');
  if (!over && !was !== !t) layout(); // the hint takes room
}
function resize() { g.c = kit.fit2d(); layout() }
function layout() {
  if (!L || !g.c) return; const a = kit.area(), W = L.W - 1 + 1.5, H = L.H - 1 + 1.5; g.u = Math.min(a.w / W, a.h / H, 84); g.x = a.x + (a.w - (L.W - 1) * g.u) / 2; g.y = a.y + (a.h - (L.H - 1) * g.u) / 2;
  for (const p of planks) p.pic = null; g.board = null; dirty();
}
const sx = x => g.x + x / CELL * g.u, sy = y => g.y + y / CELL * g.u;

/* ---------- moves. The rules never wait for the pictures ---------- */
function select(i) {
  if (sel === i) return; const t = now(); if (sel >= 0) { screws[sel].up = 0; screws[sel].upT = t } sel = i; if (i >= 0) { screws[i].up = 1; screws[i].upT = t }
}
function show(t, back) { // brings the pictures to the position s. Every movement starts where the plank is seen now, also in the middle of another one
  s.p.forEach((q, i) => { const p = planks[i];
    if (q && p.gone && back) { p.gone = false; p.pose = q; p.from = p.path = null; p.back = t; return }
    if (p.gone || q && q.k === p.pose.k) return;
    const seen = poseNow(p, t), was = p.pose, loose = !back && !(was.fit & s.occ); p.from = p.path = null; p.t = t; p.back = back ? t : 0; p.gone = !q; if (q) p.pose = q; if (calm) return;
    let first = was; if (loose) p.path = timed(i, was); else { p.from = back ? seen : {x: was.x, y: was.y, a: was.a}; const h = pinOf(L, s, i); p.pin = h && {x: L.holes[h[0]][0], y: L.holes[h[0]][1], u: p.P.holes[h[1]]}; const d = turnBy(p); p.ms = back ? 260 : 170 + 26 * Math.sqrt(Math.abs(d)); p.hang = !back && Math.abs(d) > 20; if (back) first = seen }
    p.err = [seen.x - first.x, seen.y - first.y, short(seen.a - first.a)];
  });
  s.at.forEach((h, i) => { const o = screws[i]; if (o.h !== h) { o.from = o.h; o.h = h; o.t = t; o.up = 0; o.upT = -1e9 } });
}
const short = d => ((d + 360) % 720 + 720) % 720 - 360, turnBy = p => short(p.pose.a - p.from.a);
// the way of a loose plank as [x, y, angle, time]: it gets faster while it falls and slower where it slides over a screw
function timed(i, from) {
  const way = [], G = 24000, P = L.planks[i]; fall(L, s, i, from, way); let v = 300, time = 0;
  way.forEach((w, n) => { if (n) { const b = way[n - 1], free = w[0] === b[0] && w[2] === b[2], len = Math.hypot(w[0] - b[0], w[1] - b[1]) + Math.abs(short(w[2] - b[2])) * D * P.reach * .5, u = v; v = free ? Math.sqrt(v * v + 2 * G * len) : Math.min(3800, Math.sqrt(v * v + .7 * G * len)); time += len / (u + v) * 2000 } w[3] = time });
  return Object.assign(way, {v, G, off: !s.p[i], n: 0});
}
function put(hole) {
  const t = now(), i = sel, was = s; past.push(s); s = move(L, s, i, hole); count++; sel = -1;
  show(t); sfx.out(); setTimeout(() => sfx.into(), 200); buzz(8); idle = t;
  was.p.forEach((q, k) => { if (q && !s.p[k]) { setTimeout(() => { sfx.fall(); buzz(20) }, 260) } else if (q && q !== s.p[k]) { const y = planks[k].path; setTimeout(y ? sfx.thud : sfx.swing, y ? 150 + y.at(-1)[3] : 200) } });
  after();
}
function after() {
  stuck = false; clearTimeout(asked); dirty();
  if (won(s)) { over = true; help(); const own = round, n = stars(count, L.par); setTimeout(() => { if (own === round) kit.win(n) }, 900); return }
  help(); const own = round, at = s, it = search(L, s, 10000);
  const think = () => { if (own !== round || at !== s || over) return; const end = now() + 5; for (let r; now() < end;) if ((r = it.next()).done) { if (r.value === null) { stuck = true; help() } return } asked = setTimeout(think, 12) }; asked = setTimeout(think, 600); // null: tried everything
}
function undo() { if (!past.length) return false; stopPicking(false); select(-1); s = past.pop(); count = Math.max(0, count - 1); show(now(), true); after(); return true }
function drillHole() {
  const at = drillSpot(L, s); if (!at) { kit.hint(TXT.room, 2500); return false }
  select(-1); const all = drill(L, [s, ...past], ...at); s = all.shift(); past = all; planks.forEach((p, i) => { if (s.p[i]) p.pose = s.p[i] }); holes.push({t: now()}); chips(...at, 0, 14); after(); return true;
}
function stopPicking(ok) { const f = picking; picking = null; if (f) { help(); dirty(); f(ok) } }
function hit(x, y) { for (let i = planks.length - 1; i >= 0; i--) if (s.p[i] && covers(L.planks[i], s.p[i], x, y, HALF + 60)) return i; return -1 }
function strike(i) {
  const t = now(); past = []; s = smash(s, i); const p = planks[i], q = p.pose; for (const [a, b, c, d] of p.P.segs) for (let k = 0; k <= 4; k++) { const u = a + (c - a) * k / 4, v = b + (d - b) * k / 4, w = q.a * Math.PI / 360; chips(q.x + u * Math.cos(w) - v * Math.sin(w), q.y + u * Math.sin(w) + v * Math.cos(w), p.tone, 5) }
  p.gone = true; p.path = p.from = null; sfx.smash(); buzz([20, 30, 40]); stopPicking(true); after();
}
function tap(px, py) {
  if (!kit.playing || !L || over) return; const x = (px - g.x) / g.u * CELL, y = (py - g.y) / g.u * CELL; idle = now();
  if (picking) { const i = hit(x, y); if (i >= 0) strike(i); return }
  let best = -1, d = (.62 * CELL) ** 2; L.holes.forEach((h, i) => { const taken = s.at.includes(i), free = isFree(L, s, i); if (!taken && !free && sel < 0) return; const e = ((h[0] - x) ** 2 + (h[1] - y) ** 2) * (taken || free ? 1 : 2.5); if (e < d) { d = e; best = i } });
  if (best < 0) { if (sel >= 0) { select(-1); sfx.down() } }
  else { const i = s.at.indexOf(best);
    if (i >= 0) { if (i === sel) { select(-1); sfx.down() } else { select(i); sfx.up(); buzz(6) } }
    else if (sel >= 0) { if (isFree(L, s, best)) return put(best); screws[sel].no = now(); sfx.no() } }
  help(); dirty();
}
kit.canvas.addEventListener('pointerdown', e => tap(e.clientX, e.clientY));

/* ---------- sound ---------- */
const sfx = {
  up() { for (let i = 0; i < 4; i++) tone(900 + i * 130, 800 + i * 130, i * .035, .03, .05, 'square') }, down() { tone(500, 380, 0, .08, .1, 'triangle') }, out() { tone(700, 1100, 0, .09, .06, 'triangle') },
  into() { for (let i = 0; i < 4; i++) tone(1200 - i * 130, 1080 - i * 130, i * .035, .03, .05, 'square'); tone(260, 160, .15, .09, .2, 'triangle') }, swing() { tone(190, 130, 0, .18, .12, 'triangle') },
  thud() { tone(170, 80, 0, .12, .28, 'triangle'); tone(260, 130, .01, .06, .12, 'triangle') },
  fall() { tone(420, 90, 0, .4, .1, 'triangle'); tone(150, 70, .36, .14, .28, 'triangle'); tone(230, 120, .38, .08, .15, 'triangle') }, no() { tone(200, 150, 0, .12, .14, 'triangle') },
  smash() { for (const [f, t] of [[180, 0], [320, .03], [240, .07], [150, .1]]) tone(f, f * .5, t, .12, .22, 'sawtooth') },
};

/* ---------- drawing ---------- */
let waiting = 0; function dirty() { if (!waiting && !paused) waiting = requestAnimationFrame(frame) }
function chips(x, y, tone, n) { const t = now(); for (let i = 0; i < n; i++) bits.push({x, y, vx: (Math.random() - .5) * 9, vy: -Math.random() * 7 - 1, r: Math.random() * 6, vr: (Math.random() - .5) * 18, l: .06 + Math.random() * .16, w: .03 + Math.random() * .06, tone, t}) }
const ease = t => t < 0 ? 0 : t > 1 ? 1 : 1 - (1 - t) ** 3, D = Math.PI / 360;
function poseNow(p, t) { // where a plank is seen
  const q = track(p, t); if (!p.from && !p.path || !p.err) return q; const k = 1 - ease((t - p.t) / 170); if (p.back || !k) return q; return {x: q.x + p.err[0] * k, y: q.y + p.err[1] * k, a: q.a + p.err[2] * k};
}
function track(p, t) { // a swing speeds up like a pendulum, then rocks a little
  if (p.path) { const w = p.path, m = t - p.t - 150, z = w[w.length - 1]; if (m <= 0) return at3(w[0]);
    if (m >= z[3]) { if (!w.off) { p.path = null; return p.pose } const e = (m - z[3]) / 1000; return {x: z[0], y: z[1] + w.v * e + w.G * e * e / 2, a: z[2]} }
    while (w[w.n + 1][3] < m) w.n++; const b = w[w.n], c = w[w.n + 1], k = (m - b[3]) / (c[3] - b[3] || 1); return {x: b[0] + (c[0] - b[0]) * k, y: b[1] + (c[1] - b[1]) * k, a: b[2] + short(c[2] - b[2]) * k} }
  if (!p.from) return p.pose; let k = (t - p.t - (p.back ? 0 : 150)) / p.ms; if (k < 0) return p.from; const d = turnBy(p);
  if (p.back || !p.pin) { k = ease(k); if (k >= 1) { p.from = null; return p.pose } return {x: p.pose.x + (p.from.x - p.pose.x) * (1 - k), y: p.pose.y + (p.from.y - p.pose.y) * (1 - k), a: p.pose.a - d * (1 - k)} }
  let a; if (k < 1) a = p.pose.a - d * (1 - k * k); else { const m = (t - p.t - 150 - p.ms) / 1000; if (m > .9 || !p.hang) { p.from = null; return p.pose } a = p.pose.a - Math.sign(d) * Math.min(24, Math.abs(d) * .16) * Math.exp(-m * 5) * Math.abs(Math.sin(m * 11)) }
  const [u, v] = p.pin.u, c = Math.cos(a * D), n = Math.sin(a * D); return {x: p.pin.x - u * c + v * n, y: p.pin.y - u * n - v * c, a};
}
const at3 = w => ({x: w[0], y: w[1], a: w[2]});
function frame() {
  waiting = 0; const c = g.c; if (!c) return; const t = now(), W = innerWidth, H = innerHeight, u = g.u; let live = false; c.clearRect(0, 0, W, H); if (!L) return;
  if (!g.board) g.board = drawBoard(L, u); c.drawImage(g.board.img, sx(0) - g.board.dx, sy(0) - g.board.dy, g.board.w, g.board.h);
  L.holes.forEach(([x, y], h) => { const k = calm ? 1 : Math.min(1, (t - holes[h].t) / 350); if (k < 1) live = true; drawHole(c, sx(x), sy(y), u * k) });
  for (const p of planks) {
    if (p.gone && !p.path) continue; const q = poseNow(p, t); if (p.gone && sy(q.y) > H + p.P.reach / CELL * u) { p.path = null; continue }
    if (p.from || p.path) live = true; paint(c, p, q, 1, p.back ? ease((t - p.back) / 250) : 1); if (p.back && t - p.back < 250) live = true;
  }
  if (picking) { live = !calm || live; c.fillStyle = `rgba(255,255,255,${calm ? .15 : .1 + .08 * Math.sin(t / 160)})`; for (const p of planks) if (!p.gone) glow(c, p) }
  // free holes light up while a screw is out
  if (sel >= 0) L.holes.forEach(([x, y], h) => { if (!isFree(L, s, h)) return; live = !calm || live; const k = calm ? .5 : .5 + .5 * Math.sin(t / 170); c.strokeStyle = GOLD; c.globalAlpha = .65 + .35 * k; c.lineWidth = u * .07; c.beginPath(); c.arc(sx(x), sy(y), u * (.27 + .04 * k), 0, 7); c.stroke(); c.globalAlpha = 1 });
  const late = [];
  for (const o of screws) {
    const [x, y] = L.holes[o.h]; let k = (t - o.t) / 300, up = o.up, X = sx(x), Y = sy(y), turn = o.i * 1.3 + o.h;
    const m = ease((t - o.upT) / 160); up = o.up ? m : 1 - m; if (m < 1 && o.upT > 0) live = true; if (o.upT < 0) up = 0;
    if (k < 1 && o.from !== null && !calm) { live = true; const [a, b] = L.holes[o.from], e = k < .7 ? ease(k / .7) : 1; X = sx(a) + (X - sx(a)) * e; Y = sy(b) + (Y - sy(b)) * e; up = k < .7 ? 1 : 1 - (k - .7) / .3; turn += k * 9 } else if (up) turn -= up * 3;
    const no = (t - o.no) / 300; if (no < 1) { live = true; X += Math.sin(no * 19) * u * .07 * (1 - no) }
    late.push([up, X, Y, turn, o]);
  }
  late.sort((a, b) => a[0] - b[0]); for (const [up, X, Y, turn, o] of late) { drawScrew(c, X, Y, u, up, turn) }
  bits = bits.filter(b => t - b.t < 1300); if (calm) bits = []; for (const b of bits) { live = true; const e = (t - b.t) / 1000; c.save(); c.translate(sx(b.x) + b.vx * e * u, sy(b.y) + (b.vy * e + 11 * e * e) * u); c.rotate(b.r + b.vr * e); c.fillStyle = CHIPS[b.tone]; c.fillRect(-b.l * u / 2, -b.w * u / 2, b.l * u, b.w * u); c.restore() }
  // the very first level points at what to tap
  if (lv === 0 && !over && !picking && kit.playing && t - idle > 1200 && !calm) { const m = sel < 0 ? L.holes[s.at[0]] : L.holes[L.holes.findIndex((_, h) => isFree(L, s, h))]; if (m) { live = true; hand(c, sx(m[0]), sy(m[1]) + Math.abs(Math.sin(t / 260)) * u * .14, u) } }
  else if (lv === 0 && !over && !calm) live = true;
  if (live) dirty();
}
function place(c, q, k) { c.translate(sx(q.x), sy(q.y)); c.rotate(q.a * D); c.scale(k, k) }
function paint(c, p, q, k, alpha) {
  if (!p.pic) p.pic = plankPicture(p.P, g.u, p.tone, p.seed); const {img, shade, dx, dy, w, h} = p.pic; c.globalAlpha = alpha;
  c.save(); c.translate(g.u * (.05 + (k - 1)), g.u * (.09 + (k - 1) * 2)); place(c, q, k); c.drawImage(shade, -dx, -dy, w, h); c.restore(); c.save(); place(c, q, k); c.drawImage(img, -dx, -dy, w, h); c.restore(); c.globalAlpha = 1;
}
function glow(c, p) { c.save(); place(c, p.pose, 1); c.strokeStyle = c.fillStyle; c.lineWidth = HALF * 2 / CELL * g.u; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (const w of p.P.paths) w.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x / CELL * g.u, y / CELL * g.u)); c.stroke(); c.restore() }
function hand(c, x, y, u) { c.save(); c.translate(x + u * .1, y + u * .15); c.scale(u / 60, u / 60); c.rotate(-.35); c.fillStyle = '#fff'; c.strokeStyle = '#3b2a4a'; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-6, 4); c.quadraticCurveTo(0, -6, 6, 4); c.lineTo(6, 24); c.lineTo(22, 28); c.quadraticCurveTo(30, 31, 28, 40); c.lineTo(24, 58); c.lineTo(-2, 58); c.lineTo(-16, 40); c.quadraticCurveTo(-18, 32, -10, 33); c.lineTo(-6, 36); c.closePath(); c.fill(); c.stroke(); c.restore() }

self.test = {seen: i => { const p = planks[i]; return p.gone && !p.path ? null : poseNow(p, now()) }, count: () => planks.length, hole: h => [sx(L.holes[h][0]), sy(L.holes[h][1])], at: i => s.at[i], left: () => s.p.filter(q => q).length, stuck: () => stuck, plank: i => { const [a, b, e, d] = L.planks[i].segs[0], q = s.p[i]; const w = q.a * D, u = (a + e) / 2, v = (b + d) / 2; return [sx(q.x + u * Math.cos(w) - v * Math.sin(w)), sy(q.y + u * Math.sin(w) + v * Math.cos(w))] }}; // for test.mjs
