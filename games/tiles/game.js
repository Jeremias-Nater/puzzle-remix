// Tile Match: take tiles from the pile, three alike in the tray are gone. The rules are in rules.js; this file holds the finger and the drawing.
// The pictures come from art/ (Blender). Lengths on the pile are in tiles, in the tray in places.
import {play, now, tone, buzz, quiet} from './kit.js';
import {COUNT, CHALLENGE, SLOTS, E, hard, tough, parse, take, back, free, canTake, won, lost, wish, grant, shuffle, rescue} from './rules.js';
import {SHEET, COLORS} from './icons.js';

// name of the landscape; page, panel, button, line, quiet text. After every hard level comes the next one
const LANDS = [
  ['coast', ['#4aa8ee', '#1f5593', '#2f6db3', '#5b94d6', '#d3e6fb']], ['alps', ['#5aa0e0', '#2b5a7e', '#3b7399', '#669cc0', '#d3e6f3']], ['blossom', ['#a9cbee', '#8a3f6c', '#ab5688', '#cf80ac', '#f8dbe9']], ['canyon', ['#7fbce4', '#8a4a2c', '#ab623e', '#cd8a62', '#f8e2d0']],
  ['lagoon', ['#3cb6f0', '#0f6480', '#1d809e', '#4aa9c2', '#cdeef6']], ['castle', ['#9cb8de', '#7d4426', '#9f5d35', '#c78753', '#f8e3cc']], ['winter', ['#5060c0', '#313a85', '#4450a5', '#6f7bcc', '#dadffa']], ['hills', ['#9cc4ea', '#5b3f97', '#7555b5', '#9b7dd6', '#e6dcfa']],
  ['windmills', ['#7cbcec', '#276550', '#37806a', '#5fa890', '#d3efe4']], ['oasis', ['#5a4aa8', '#43307f', '#5a45a0', '#8069c6', '#e0d9f8']]];
const landOf = (l, ch) => LANDS[((l / 10 | 0) + (ch ? 4 : 0)) % LANDS.length];
const HINTS = {0: {en: 'Tap three alike. They meet in the tray.', de: 'Tippe drei Gleiche an. Sie treffen sich oben.'}, 1: {en: 'Dark tiles are covered. Take away what lies on them.', de: 'Dunkle Steine sind verdeckt. Nimm weg, was darauf liegt.'}, 2: {en: 'The tray holds seven. Don\'t let it fill up.', de: 'Oben ist Platz für sieben. Lass es nicht voll werden.'}};
const NEW = [['ice', {en: 'The next three alike break the ice.', de: 'Die nächsten drei Gleichen brechen das Eis.'}], ['hidden', {en: 'You see blue tiles when nothing lies on them.', de: 'Blaue Steine drehen sich um, wenn nichts mehr darauf liegt.'}]];
const RISE = .055, T_IN = 60, FLY = 300; // how much higher each layer seems to lie; milliseconds

/* ---------- pictures ---------- */
const files = {}, picture = n => files[n] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = () => { delete files[n]; no(Error(n)) }; i.src = `pictures/${n}.webp` });
const lines = {}, load = f => lines[f] ||= fetch(f).then(r => { if (!r.ok) throw Error(r.status); return r.text() }).then(t => t.trimEnd().split('\n')).catch(e => { delete lines[f]; throw e });
const PARTS = ['icons', 'tile', 'back', 'ice', 'tray'], later = ms => new Promise(ok => setTimeout(ok, ms)); let pics = {};
async function fetchAll(l, ch) { // on a bad connection it keeps trying
  for (let wait = 500; ; wait = Math.min(8000, wait * 2)) try {
    const land = landOf(l, ch), [levels, layouts, scene, ...parts] = await Promise.all([load(ch ? 'challenge.txt' : 'levels.txt'), load('layouts.txt'), picture(land[0]), ...PARTS.map(picture), Promise.race([document.fonts?.ready, later(1000)])]); return {s: parse(levels[l], layouts), land, pics: {scene, ...Object.fromEntries(PARTS.map((n, i) => [n, parts[i]]))}};
  } catch (e) { await later(wait) }
}

const img = n => `<img src="pictures/${n}.webp" alt="" draggable="false">`;
const kit = play({
  id: 'tiles', name: {en: 'Tile Match', de: 'Tile Match'}, levels: COUNT, challenge: CHALLENGE, hard, start, resize: layout, pause(on) { paused = on; touched = now(); if (!on) wake() },
  powers: [
    {id: 'undo', name: {en: 'Put the last tile back', de: 'Letzten Stein zurücklegen'}, price: 5, icon: img('undo')},
    {id: 'mix', name: {en: 'Mix the pictures', de: 'Bilder mischen'}, price: 25, icon: img('mix')},
    {id: 'wand', name: {en: 'Take away three alike', de: 'Drei Gleiche wegnehmen'}, price: 40, icon: img('wand')},
  ],
  power(id) { if (!s || over || !born) return false; touched = now(); return id === 'undo' ? undo() : id === 'mix' ? mix() : wand() },
  revive: {name: {en: 'Put three tiles aside', de: 'Drei Steine zur Seite legen'}, price: 40, go: revive},
});
kit.slot.innerHTML = '<div id="tray"></div>'; const place = kit.slot.firstChild;

let c = null, K = 1, s = null, lv = 0, ch = false, land = LANDS[0], still = null, cut = {}, asked = 0, over = false, paused = false, revived = false, born = false, peak = 0, touched = 0, combo = 0, lastSet = -1e9;
let U = 40, X = 0, Y = 0, W = 7, H = 7, TU = 48, TX = 0, TY = 0, SY = 0; // pixels per tile, the corner of the pile, its size; the tray: pixels per place and the middle of its first one; height of the tiles put aside
let g = [], row = [], order = [], drawn = [], sparks = [], rings = [], shake = -1e9; // g: what is seen of every tile; row: the tiles in the tray as they are seen; order: the tiles in the order they were taken
// where: 0 pile, 1 tray, 2 gone, 3 aside

async function start(l, challenge = false) {
  const own = ++asked; s = null; draw(); const got = await fetchAll(l, challenge); if (own !== asked) return;
  if (land !== got.land || !pics.scene) still = null; s = got.s; land = got.land; pics = got.pics; lv = l; ch = challenge; over = revived = false; peak = combo = 0; lastSet = -1e9; row = []; order = []; sparks = []; rings = []; shake = -1e9; touched = now();
  ['bg', 'panel', 'btn', 'line', 'muted'].forEach((k, i) => document.documentElement.style.setProperty('--' + k, land[1][i])); W = Math.max(...s.t.map(q => q.x)) / E + 1; H = Math.max(...s.t.map(q => q.y)) / E + 1; const top = Math.max(...s.t.map(q => q.z)), step = Math.min(150, 460 / (top + 1));
  g = s.t.map((q, i) => ({i, where: 0, x: 0, y: 0, dim: s.load[i] ? 1 : 0, up: s.hidden[i] && s.load[i] ? 0 : 1, born: Infinity, fall: 60 + q.z * step + (q.y / E + Math.abs(q.x / E - (W - 1) / 2)) * 16, bump: 0, wave: 0, fly: null, ice: s.ice[i]}));
  drawn = s.t.map((_, i) => i).sort((a, b) => s.t[a].z - s.t[b].z || s.t[a].y - s.t[b].y || s.t[a].x - s.t[b].x); tip(); layout(); born = false; await prepare(own); if (own !== asked) return;
  const t = now(); for (const q of g) q.born = t + q.fall; born = true; touched = t; wake(); for (let z = 0; z <= top; z++) tone(300 + z * 70, 240 + z * 70, .1 + (z * step + 200) / 1000, .07, .07, 'triangle');
  const next = landOf(l + 1, ch); if (next !== land) picture(next[0]).catch(() => {});
}
// all pictures of the tiles before they fall, a few milliseconds per frame: made while they fall they would hold it up
async function prepare(own) {
  const todo = [() => still ||= scene(), ...[4, 6, 5].map(l => () => stone(0, l)), ...new Set(s.t.flatMap((_, i) => [0, 1, ...s.hidden[i] ? [2, 3] : []].map(l => s.kind[i] * 4 + l)))].map(x => typeof x === 'function' ? x : () => stone(x >> 2, x & 3));
  while (todo.length) { await new Promise(ok => setTimeout(ok)); if (own !== asked) return; for (const t = now(); todo.length && now() - t < 6;) todo.shift()() }
}
const name = () => (ch ? 'c' : '') + lv, seen = k => { try { const at = localStorage.getItem('game-tiles-new-' + k); if (at === null) localStorage.setItem('game-tiles-new-' + k, name()); return at !== null && at !== name() } catch (e) { return true } };
function tip() { let text = !ch && HINTS[lv]; if (!text) for (const [k, x] of NEW) if (s[k].some(Boolean) && !seen(k)) { text = x; break } kit.hint(text || '') } // new things are explained on the first level that has them

/* ---------- playing ---------- */
const note = n => 523 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][Math.min(9, n)] / 12);
function pick(i) {
  if (!s || over || !born || !kit.playing || paused) return false; touched = now(); const q = g[i], from = {x: q.x, y: q.y}, side = s.side.includes(i), log = take(s, i); if (!log) return nope(i); const t = now();
  // its place in the row, beside its like that is not leaving yet
  let at = row.length; for (let j = row.length - 1; j >= 0; j--) if (!row[j].out && s.kind[row[j].i] === s.kind[i]) { at = j + 1; break } row.splice(at, 0, q); order.push(i); q.where = 1; q.side = side; q.fly = {t, ...from, k0: q.k || 1, ms: FLY}; q.wave = 0;
  peak = Math.max(peak, s.tray.length); tone(480, 720, 0, .08, .1); tone(note(s.tray.filter(j => s.kind[j] === s.kind[i]).length * 2), note(2), FLY / 1000 - .03, .07, .07, 'triangle'); buzz(8);
  if (log.set) leave(log.set.map(j => g[j]), t + FLY + 40); melt(log.thaw, t + FLY + 260); if (!ch && lv < 1 && s.sets === 1) kit.hint(''); ending(); wake(); return true;
}
function leave(three, t) { // three alike in the tray: they jump together and are gone
  for (const q of three) q.out = {t, n: 0}; three.forEach((q, n) => q.out.n = n - 1); three.sort((a, b) => row.indexOf(a) - row.indexOf(b)).forEach((q, n) => q.out.n = n - 1);
  const u = now(); combo = u - lastSet < 5000 ? Math.min(7, combo + 1) : 0; lastSet = u; const p = 2 ** (combo * 2 / 12), w = (t - u) / 1000; [523, 659, 784].forEach((f, i) => tone(f * p, f * p, w + .1 + i * .06, .24, .11, 'triangle')); tone(1568 * p, 2093 * p, w + .3, .18, .05); setTimeout(() => buzz([10, 30, 16]), w * 1000 + 200);
}
function melt(l, t) { for (const i of l) g[i].thaw = t; if (l.length) { const w = (t - now()) / 1000; for (const f of [2100, 2700, 3300]) tone(f, f * .7, w + f / 40000, .14, .045) } }
function nope(i) { // still covered or frozen: what lies on it shows itself
  const t = now(); g[i].bump = t; for (const j of s.on[i]) if (!s.gone[j]) g[j].wave = t; tone(210, 160, 0, .1, .1, 'triangle'); buzz([8, 30, 8]); wake(); return false;
}
function ending() {
  if (won(s)) { over = true; const own = asked; setTimeout(() => { if (own === asked) kit.win(revived ? 1 : peak < 6 ? 3 : 2) }, FLY + 620) }
  else if (lost(s)) { over = true; const own = asked; shake = now() + FLY; setTimeout(() => { if (own !== asked) return; buzz([30, 40, 30]); kit.lose({en: 'The tray is full!', de: 'Oben ist alles voll!'}, {en: 'Seven tiles and no three alike.', de: 'Sieben Steine und keine drei gleichen.'}) }, FLY + 350) }
}
function undo() {
  let i = -1; while (order.length && !s.tray.includes(i = order.pop())) i = -1; if (i < 0) { kit.hint({en: 'There is nothing to put back.', de: 'Es gibt nichts zurückzulegen.'}, 2000); return false }
  const q = g[i], t = now(); back(s, i, q.side); row.splice(row.indexOf(q), 1); q.where = q.side ? 3 : 0; q.fly = {t, x: q.x, y: q.y, k0: TU * .9 / U, ms: FLY}; tone(620, 400, 0, .12, .1); layout(); return true;
}
function mix() {
  if (s.left < 2) return false; const old = s.kind.slice(); if (!shuffle(s)) return false; order = []; const t = now(); s.t.forEach((q, i) => { if (!s.gone[i]) g[i].turn = {t: t + (q.x + q.y) / E * 22, k: old[i]} }); for (let i = 0; i < 6; i++) tone(400 + i * 90, 520 + i * 90, i * .05, .08, .06, 'triangle'); wake(); return true;
}
function wand() {
  const l = wish(s); if (!l) return false; const t = now(), k = s.kind[l[0]]; const thaw = grant(s, l); l.forEach((i, n) => { const q = g[i], w = q.where; if (w === 1) row.splice(row.indexOf(q), 1); q.where = 2; q.ice = 0; q.up = 1; q.fly = null; q.star = {t: t + n * 70, x: q.x, y: q.y, k: w === 1 ? TU * .9 / U : w ? 1 : q.k || 1, n: n - 1} });
  [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .34 + i * .06, .26, .1, 'triangle')); melt(thaw, t + 700); ending(); wake(); return true;
}
function revive() { over = false; revived = true; order = []; const t = now(); for (const i of rescue(s)) { const q = g[i]; row.splice(row.indexOf(q), 1); q.where = 3; q.fly = {t, x: q.x, y: q.y, k0: TU * .9 / U, ms: 420} } touched = t; layout() }
// three alike that are free wiggle when nobody has touched the pile for a while
setInterval(() => {
  const t = now(); if (!s || paused || over || !kit.playing || document.hidden || t - touched < (hard(lv) || ch ? 15000 : 9000)) return; touched = t; const by = {}; for (const i of [...s.tray, ...g.keys()]) if (s.tray.includes(i) || canTake(s, i)) (by[s.kind[i]] ||= []).push(i);
  const l = Object.values(by).filter(l => l.length > 2).sort((a, b) => b.filter(i => s.tray.includes(i)).length - a.filter(i => s.tray.includes(i)).length)[0]; if (l) { for (const i of l.slice(0, 3)) g[i].wave = t; wake() }
}, 500);

/* ---------- the finger ---------- */
function under(px, py) { // the uppermost tile there; a finger beside it means the nearest free one
  let best = -1; for (const q of g) if (q.where === 3 && Math.abs(q.x - px) < U * .55 && Math.abs(q.y - py) < U * .6) return q.i;
  for (let n = drawn.length - 1; n >= 0; n--) { const i = drawn[n]; if (g[i].where) continue; const p = spot(i); if (Math.abs(p.x - px) <= U * .5 && Math.abs(p.y - py) <= U * .54) { best = i; break } }
  if (best >= 0 && canTake(s, best)) return best; let far = U * (best < 0 ? .72 : .62), near = -1; for (const q of g) if (!q.where && canTake(s, q.i)) { const p = spot(q.i), f = Math.hypot(Math.max(0, Math.abs(p.x - px) - U * .3), Math.max(0, Math.abs(p.y - py) - U * .3)) + U * .3; if (f < far * .75) { far = f / .75; near = q.i } } return near >= 0 ? near : best;
}
kit.canvas.addEventListener('pointerdown', e => { if (!s || over || !kit.playing) return; const i = under(e.clientX, e.clientY); touched = now(); if (i >= 0) pick(i) });

/* ---------- drawing ---------- */
// A tile that lies exactly on another one would hide it: it is a little smaller, so that the one below shows all around, also between neighbours. deep: how many lie like that below it
const STEP = [1, .88, .78, .7], deep = i => { let b = -1; for (const j of s.under[i]) if (!s.gone[j] && (b < 0 || s.t[j].z > s.t[b].z)) b = j; return b >= 0 && s.t[b].x === s.t[i].x && s.t[b].y === s.t[i].y ? 1 + deep(b) : 0 }, size = i => STEP[Math.min(3, deep(i))];
const spot = i => { const q = s.t[i]; return {x: X + (q.x / E + .5) * U, y: Y + (q.y / E + .5 - q.z * RISE - (1 - size(i)) * .2) * U} };
const seat = n => ({x: TX + n * TU, y: TY}), aside = i => ({x: X + (W / 2) * U + (s.side.indexOf(i) - (s.side.length - 1) / 2) * U * 1.12, y: SY});
function layout() {
  c = kit.fit2d(); K = Math.min(3, devicePixelRatio || 1); still = null; cut = {}; const r = place.getBoundingClientRect(); TU = r.width / 7.6; TX = r.left + r.width / 2 - 3 * TU; TY = r.top + r.height / 2; if (!s) return wake();
  const a = kit.area(), side = innerHeight <= 520 && innerWidth >= 600; if (side) { const l = document.getElementById('k-home').getBoundingClientRect().right + 8; Object.assign(a, {x: l, y: 6, w: Math.min(r.left, document.getElementById('powers').getBoundingClientRect().left) - 10 - l, h: innerHeight - 14}) }
  const top = Math.max(...s.t.map(q => q.z)) * RISE, more = s.side.length ? 1.3 : 0; U = Math.min((a.w + 4) / (W + .06), a.h / (H + top + .12 + more), innerWidth < 600 ? 58 : 72); X = a.x + (a.w - W * U) / 2; const spare = a.h - (H + top + more + .1) * U; Y = a.y + top * U + spare * .46; SY = Y + (H + .72) * U; wake();
}
function fresh(w, h) { const p = document.createElement('canvas'); p.width = Math.max(1, Math.ceil(w)); p.height = Math.max(1, Math.ceil(h)); const q = p.getContext('2d'); q.imageSmoothingQuality = 'high'; return [p, q] }
// every tile once in the size it has here. look: 0 bright, 1 covered, 2 its back, 3 its back covered, 4 shadow, 5 ice, 6 glow
const BOX = 1.5; // the pictures of tiles are so many tiles wide, with room for the shadow
function stone(k, look) {
  const n = look === 2 || look === 3 ? 'b' + look : look > 3 ? 'x' + look : k + '-' + look; if (cut[n]) return cut[n]; const u = U * K * 1.12, [p, q] = fresh(BOX * u, BOX * u); q.scale(u, u); q.translate(BOX / 2, BOX / 2); // a little larger than on the pile: they grow when they fly
  const tile = i => q.drawImage(i, -.52, -.5, 1.04, 1.12);
  if (look === 4) { q.shadowColor = '#0a1030'; q.shadowBlur = .15 * u; q.shadowOffsetX = BOX * 3 * u; q.shadowOffsetY = .07 * u; q.translate(-BOX * 3, 0); tile(pics.tile) }
  else if (look === 6) { q.shadowColor = '#ffd21f'; q.shadowBlur = .2 * u; q.shadowOffsetX = BOX * 3 * u; q.translate(-BOX * 3, 0); tile(pics.tile); tile(pics.tile) }
  else if (look === 5) q.drawImage(pics.ice, -.55, -.55, 1.1, 1.2);
  else { tile(look > 1 ? pics.back : pics.tile); if (look < 2) q.drawImage(pics.icons, k % SHEET.cols * SHEET.size, (k / SHEET.cols | 0) * SHEET.size, SHEET.size, SHEET.size, -.385, -.41, .77, .77); if (look % 2) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = '#10142e'; q.globalAlpha = .54; q.fillRect(-1, -1, 2, 2) } }
  return cut[n] = p;
}
function scene() { // landscape and tray: only drawn again when the size changes
  const [p, q] = fresh(innerWidth * K, innerHeight * K), i = pics.scene, w = innerWidth, h = innerHeight, k = Math.max(w / i.width, h / i.height); q.scale(K, K); q.drawImage(i, (w - i.width * k) / 2, (h - i.height * k) * .45, i.width * k, i.height * k);
  const g = q.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a205033'); g.addColorStop(.2, '#0a205000'); g.addColorStop(.8, '#0a205000'); g.addColorStop(1, '#0a205040'); q.fillStyle = g; q.fillRect(0, 0, w, h); q.shadowColor = '#0a103088'; q.shadowBlur = .22 * TU * K; q.shadowOffsetY = .08 * TU * K; q.drawImage(pics.tray, TX - .8 * TU, TY - .8 * TU, 7.6 * TU, 1.64 * TU); return p;
}
let asleep = true, frame = now(); function wake() { if (asleep) { asleep = false; frame = Math.max(frame, now() - 16); requestAnimationFrame(draw) } }
const ease = p => p < 0 ? 0 : p > 1 ? 1 : p * p * (3 - 2 * p), out = p => p >= 1 ? 1 : p <= 0 ? 0 : 1 - (1 - p) ** 3, over_ = p => p >= 1 ? 1 : p <= 0 ? 0 : 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
function put(p, x, y, k = 1, a = 1, rot = 0, sx = 1, sy = 1) { if (a <= 0 || k <= 0) return; const w = BOX * U * k; if (a < 1) c.globalAlpha = a; if (rot) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(p, -w * sx / 2, -w * sy / 2, w * sx, w * sy); c.restore() } else c.drawImage(p, x - w * sx / 2, y - w * sy / 2, w * sx, w * sy); if (a < 1) c.globalAlpha = 1 }
function tile(q, x, y, k, o = {}) { // with everything that belongs to it
  const t = now(), kind = q.turn && t < q.turn.t + 170 ? q.turn.k : s.kind[q.i]; let sx = o.sx ?? 1, sy = o.sy ?? 1; if (q.turn) { const v = (t - q.turn.t) / 340; if (v >= 1) q.turn = null; else if (v > 0) sx *= Math.max(.04, Math.abs(Math.cos(v * Math.PI))) }
  let face = q.up; if (q.flip) { const v = (t - q.flip) / 300; if (v >= 1) q.flip = 0; else { sx *= Math.max(.04, Math.abs(Math.cos(v * Math.PI))); face = v > .5 ? 1 : 0; k *= 1 + .1 * Math.sin(v * Math.PI) } }
  put(stone(0, 4), x + (o.lift || 0) * U * .1, y + (o.lift || 0) * U * .25, k, (o.a ?? 1) * (o.shade ?? .5), o.rot, sx, sy); if (o.glow) put(stone(0, 6), x, y, k, o.glow, o.rot, sx, sy); const d = q.dim || 0, l = face ? 0 : 2; if (d < 1) put(stone(kind, l), x, y, k, o.a ?? 1, o.rot, sx, sy); if (d > 0) put(stone(kind, l + 1), x, y, k, d * (o.a ?? 1), o.rot, sx, sy); if (q.ice) put(stone(0, 5), x, y, k, d ? .62 : .8, o.rot, sx, sy);
}
function star(x, y, r, a) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .5 : r, b = a + i * Math.PI / 5; c.lineTo(x + Math.sin(b) * q, y - Math.cos(b) * q) } c.closePath(); c.fill() }
function burst(x, y, u, cols, n) { if (quiet) n = n / 3 | 0; else rings.push({x, y, u, t: now()}); for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = u * (1.6 + Math.random() * 4.6); sparks.push({x: x + Math.cos(a) * u * .25, y: y + Math.sin(a) * u * .25, vx: Math.cos(a) * v, vy: Math.sin(a) * v - u * 1.2, r: u * (.06 + Math.random() * .11), a, w: (Math.random() - .5) * 9, t: now(), life: 420 + Math.random() * 380, c: cols[i % cols.length], star: i % 3 > 0}) } }

function draw() {
  asleep = true; if (!c) return; const t = now(), dt = Math.min(.05, (t - frame) / 1000); frame = t; if (!s) { if (still) c.drawImage(still, 0, 0, innerWidth, innerHeight); else c.clearRect(0, 0, innerWidth, innerHeight); return }
  let live = false; still ||= scene(); c.drawImage(still, 0, 0, innerWidth, innerHeight); const f = 1 - Math.exp(-dt * 18), slow = 1 - Math.exp(-dt * 11);
  const go = (q, p) => { if (Math.hypot(p.x - q.x, p.y - q.y) > .3 && q.x) { q.x += (p.x - q.x) * f; q.y += (p.y - q.y) * f; live = true } else { q.x = p.x; q.y = p.y } };
  // the pile, from below
  for (const i of drawn) {
    const q = g[i]; if (q.where || q.fly) continue; const p = spot(i); let y0 = 0, a = 1, k = 1, rot = 0, glow = 0, sx = 1, sy = 1; const b = (t - q.born) / 340;
    if (b < 1) { live ||= born; if (b <= 0) continue; y0 = -(1 - out(b)) * U * 2.2; a = Math.min(1, b * 2.4) } else { const l = (b - 1) * 1.7; if (l < 1) { live = true; const z = Math.sin(l * Math.PI) * .07; sx = 1 + z; sy = 1 - z } } if (b < 1) { q.x = p.x; q.y = p.y } else go(q, p);
    const want = s.load[i] ? 1 : 0; if (Math.abs(want - q.dim) > .02) { q.dim += (want - q.dim) * slow; live = true } else q.dim = want; if (!want && !q.up) { q.up = 1; q.flip = t; live = true }
    if (q.thaw && t >= q.thaw) { q.thaw = 0; q.ice = 0; q.wave = t; burst(q.x, q.y, U, ['#ffffff', '#bfeaff', '#7fd6ff'], 16) } if (q.thaw || q.flip || q.turn) live = true;
    if (q.bump) { const v = (t - q.bump) / 360; if (v < 1) { live = true; q.sx = Math.sin(v * Math.PI * 5) * U * .06 * (1 - v) } else { q.bump = 0; q.sx = 0 } }
    if (q.wave) { const v = (t - q.wave) / 900; if (v < 1) { live = true; rot = Math.sin(v * Math.PI * 5) * .09 * (1 - v); k = 1 + Math.sin(v * Math.PI) * .07; glow = Math.sin(v * Math.PI) } else q.wave = 0 }
    const m = size(i); if (!q.k || b < 1) q.k = m; else if (Math.abs(m - q.k) > .003) { q.k += (m - q.k) * f; live = true } else q.k = m;
    tile(q, q.x + (q.sx || 0), q.y + y0, k * q.k, {a, rot, glow, sx, sy, shade: .55});
  }
  for (const q of g) if (q.where === 3 && !q.fly) { go(q, aside(q.i)); let k = 1; if (q.wave) { const v = (t - q.wave) / 900; if (v < 1) { live = true; k += Math.sin(v * Math.PI) * .08 } else q.wave = 0 } q.dim = 0; tile(q, q.x, q.y, k, {glow: .5}) }
  // the tray
  const wob = (t - shake) / 420, sh = wob > 0 && wob < 1 ? Math.sin(wob * Math.PI * 7) * TU * .07 * (1 - wob) : 0; if (wob < 1 && shake > 0) live = true; const small = TU * .9 / U, n = row.length, tight = n > SLOTS ? (SLOTS - 1) / (n - 1) : 1;
  row.forEach((q, j) => { const p = seat(j * tight); p.x += sh; if (q.fly) return; if (!q.out || t < q.out.t) { go(q, p); let sy = 1, k = small, glow = 0; if (q.land) { const l = (t - q.land) / 240; if (l < 1) { live = true; sy = 1 - Math.sin(l * Math.PI) * .13 } else q.land = 0 } if (q.wave) { const v = (t - q.wave) / 900; if (v < 1) { live = true; glow = Math.sin(v * Math.PI); k *= 1 + glow * .06 } else q.wave = 0 } if (q.out) live = true; tile(q, q.x, q.y + (1 - sy) * TU * .4, k, {sy, sx: 2 - sy, shade: .4, glow}) } });
  if (over && lost(s) && wob > 0) { const a = Math.min(1, wob * 2) * .5; c.globalAlpha = a; c.strokeStyle = '#ff3b52'; c.lineWidth = TU * .1; c.beginPath(); c.roundRect(TX - .68 * TU + sh, TY - .66 * TU, 7.36 * TU, 1.3 * TU, TU * .26); c.stroke(); c.globalAlpha = 1 }
  // three alike: up, together, gone
  let popped = false; for (const q of row) if (q.out && t >= q.out.t && !q.fly) {
    live = true; const v = (t - q.out.t) / 400, m = row.find(o => o.out && o.out.t === q.out.t && !o.out.n) || q, x1 = seat(row.indexOf(m) * tight).x; if (v >= 1) { q.where = 2; popped = true; if (!q.out.n) burst(x1, TY - TU * .3, TU, ['#ffffff', '#ffe066', COLORS[s.kind[q.i]], COLORS[s.kind[q.i]]], 26); continue }
    const up = Math.sin(Math.min(1, v * 1.5) * Math.PI / 2), to = ease((v - .45) / .55), k = small * (1 + up * .16) * (v > .78 ? 1 - (v - .78) * 2.4 : 1); tile(q, q.x + (x1 - q.x) * to, q.y - up * TU * .3, k, {rot: q.out.n * up * .1 * (1 - to), glow: up, lift: up, shade: .35});
  } if (popped) row = row.filter(q => q.where !== 2);
  // on their way
  for (const q of g) if (q.fly) {
    const z = q.fly, v = (t - z.t) / z.ms, tray = q.where === 1, p = tray ? seat(row.indexOf(q) * tight) : q.where === 3 ? aside(q.i) : spot(q.i), k1 = tray ? small : q.where === 3 ? 1 : size(q.i); live = true; if (v >= 1) { q.x = p.x; q.y = p.y; q.fly = null; q.land = tray ? t : 0; q.dim = q.where === 0 && s.load[q.i] ? 1 : 0; tile(q, q.x, q.y, k1, {shade: .4}); continue }
    const e = ease(v), h = Math.sin(v * Math.PI); q.dim = 0; q.up = 1; q.x = z.x + (p.x - z.x) * e; q.y = z.y + (p.y - z.y) * e - h * U * .25; tile(q, q.x, q.y, (z.k0 + (k1 - z.k0) * e) * (1 + h * .2), {rot: h * .07 * Math.sign(p.x - z.x || 1), glow: h * .9, lift: h, shade: .4}); if (v < .02) { z.x = q.x; z.y = q.y }
  }
  for (const q of g) if (q.star) { // the wand: they rise, meet over the pile and burst
    const z = q.star, v = (t - z.t) / 620; live = true; if (v >= 1) { q.star = null; if (!z.n) burst(X + W * U / 2, Y + H * U / 2, U * 1.5, ['#ffffff', '#ffe066', COLORS[s.kind[q.i]]], 40); continue } if (v < 0) { tile(q, z.x, z.y, z.k); continue }
    const e = ease(v / .6), to = ease((v - .7) / .3), x1 = X + W * U / 2 + z.n * U * 1.25 * (1 - to), y1 = Y + H * U / 2; q.dim = 0; tile(q, z.x + (x1 - z.x) * e, z.y + (y1 - z.y) * e - Math.sin(e * Math.PI) * U * .4, z.k + (1.35 - z.k) * e, {glow: 1, lift: 1, rot: (1 - to) * Math.sin(v * 9) * .08, shade: .4});
  }
  rings = rings.filter(r => { const v = (t - r.t) / 380; if (v >= 1) return false; live = true; c.globalAlpha = (1 - v) * .8; c.strokeStyle = '#fff6c8'; c.lineWidth = r.u * .14 * (1 - v); c.beginPath(); c.arc(r.x, r.y, r.u * (.4 + out(v) * 1.2), 0, 7); c.stroke(); c.globalAlpha = 1; return true });
  sparks = sparks.filter(p => { const v = (t - p.t) / p.life; if (v >= 1) return false; live = true; p.vx *= 1 - 2.2 * dt; p.vy = p.vy * (1 - 2.2 * dt) + TU * 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; c.globalAlpha = Math.min(1, (1 - v) * 2); c.fillStyle = p.c; if (p.star) star(p.x, p.y, p.r * (1 - v * .5), p.a); else { c.beginPath(); c.arc(p.x, p.y, p.r * .6 * (1 - v * .5), 0, 7); c.fill() } c.globalAlpha = 1; return true });
  if (live) wake();
}
document.fonts?.ready.then(() => s && layout());
self.test = {ready: (l, c) => !!s && born && lv === l && ch === !!c && kit.playing, spot: i => { const p = spot(i); return [p.x, p.y] }, state: () => [s.left, s.tray.length, s.sets].join(), idle: () => asleep, s: () => s}; // for test.mjs
