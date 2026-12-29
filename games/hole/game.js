// Black Hole: steer a hole that swallows everything and grows. The rules are in js/, tools/ checks and tunes the levels (see README.md).
import {play, say, el, now, tone, buzz, calm, quiet as steady} from './kit.js';
import {Sim, LASTS} from './js/sim.js';
import {COUNT, CHALLENGE, WORLDS, rank} from './js/levels.js';
import {foot, up as upright} from './js/body.js';
import {KINDS, KIND, bit} from './js/things.js';
import {renderer, view} from './js/gl.js';
import {SKINS, SHAPES} from './js/skins.js';

const D = (en, de) => ({en, de}), $ = id => document.getElementById(id);
const NAMES = {magnet: D('Magnet', 'Magnet'), giant: D('Giant', 'Riese'), freeze: D('Freeze time', 'Zeit anhalten'), double: D('Double growth', 'Doppeltes Wachstum'), clock: D('+10 seconds', '+10 Sekunden'), frenzy: D('Frenzy!', 'Fressrausch!')};
const FIND = D('Find these', 'Finde diese Sachen');
const NOTE = {bombs: D('Bombs cost 5 seconds each', 'Bomben kosten je 5 Sekunden'), shy: D('They run away', 'Sie rennen davon'), lively: D('Everything is on the move', 'Hier ist alles unterwegs'), party: D('Lots of power-ups', 'Ganz viele Power-ups'), stacks: D('Eat the piles from below', 'Friss die Stapel von unten weg'), night: D('It’s dark out here', 'Hier ist es dunkel'), first: D('Drag to steer the hole', 'Zieh, um das Loch zu steuern')};

let gl = null, sim = null, waiting = true, stick = null, W = 0, H = 0, DPR = 1, sharp = 2, slow = 0, last = 0, paused = false;
let stars = 0; try { stars = +localStorage.getItem('game-hole-stars') || 0 } catch (e) {} // all stars ever won: they unlock new looks for the hole
const newest = () => SKINS.findLastIndex(k => k.stars <= stars); let skin = newest();
const pics = {}, img = name => `<img src="${pics[name] ||= gl.picture(name)}" alt="">`, pic = g => img(KINDS[g.kind]) + (g.boss ? `<b>${img('crown')}</b>` : '');
const BOUGHT = {freeze: 10}; // seconds, where a bought power-up lasts longer than a found one
const powers = [['magnet', 25], ['giant', 25], ['freeze', 25]].map(([id, price]) => ({id, price, name: NAMES[id], get icon() { return gl ? img(id) : '<i></i>' }}));
const kit = play({
  id: 'hole', name: D('Black Hole', 'Black Hole'), levels: COUNT, challenge: CHALLENGE, hard: rank, start, resize, powers,
  power(id) { if (!sim || sim.over || sim.fx[id] > 0) return false; begin(); sim.start(id, BOUGHT[id]); return true },
  pause(on) { paused = on; stick = null; keys.clear() },
  revive: {name: D('20 more seconds', '20 Sekunden mehr'), price: 40, go() { sim.over = null; sim.time += 20; waiting = false }},
});
gl = renderer(kit.canvas);
kit.slot.innerHTML = '<div id="clock"></div><div id="goals"></div><div id="grow" aria-hidden="true"></div>';
document.body.insertBefore(el('div', {id: 'arrow', hidden: ''}, '<svg viewBox="0 0 24 24" width="44" height="44"><path fill="#ffd23f" stroke="#2b2200" stroke-width="1.200" stroke-linejoin="round" d="M12 4l8 9h-5v7H9v-7H4z"/></svg>'), $('top'));
document.body.insertBefore(el('div', {id: 'stick', hidden: ''}, '<i></i>'), $('top'));
document.body.insertBefore(el('div', {id: 'list', hidden: ''}), $('top')); document.body.insertBefore(el('div', {id: 'shout', 'aria-live': 'polite'}), $('card')); document.body.insertBefore(el('div', {id: 'power'}), $('card'));
document.body.insertBefore(el('div', {id: 'wild', 'aria-hidden': 'true'}), $('top')); document.body.insertBefore(el('div', {id: 'combo', 'aria-hidden': 'true'}), $('card'));

function start(n, challenge) {
  if (challenge) n += COUNT;
  if (!gl) { kit.hint(D('This browser can’t show 3D graphics.', 'Dieser Browser kann keine 3D-Grafik zeigen.')); return }
  sim = new Sim(n); sim.show = true; sim.V = sim.me.R ** .93; cam.x = sim.me.x; cam.z = sim.me.z; cam.V = sim.V * (calm ? 1 : 2.6); balls.length = 0; aim = null; shake = gulp = gulpV = wave = finale = slowmo = 0; waiting = true; paused = false; stick = null; shown = ''; $('power').innerHTML = ''; $('shout').className = $('combo').className = '';
  const L = sim.L, note = n < 2 ? NOTE.first : NOTE[L.twist];
  $('goals').innerHTML = L.goal.list.map(g => `<div class="chip">${pic(g)}<span></span></div>`).join('');
  $('list').innerHTML = `<h2>${say(FIND)}</h2><div>${L.goal.list.map(g => `<p>${pic(g)}<span>${g.need}</span></p>`).join('')}</div>`;
  $('grow').innerHTML = '<i><u></u></i>'.repeat(L.n); goalText(); kit.hint(note || '');
  if (newest() !== skin) { skin = newest(); shout(D('New hole!', 'Neues Loch!')) }
  if (!last) { last = now(); requestAnimationFrame(frame) } return {hard: L.hard > 0}; // kits from before hard(level) read this
}
const begin = () => { if (waiting) { waiting = false; kit.hint('') } }; // the clock starts with the first move
function goalText(hit) { // hit: the thing on the list that was just eaten
  sim.goal.list.forEach((g, i) => { const c = $('goals').children[i], left = g.need - g.got; c.lastElementChild.textContent = left > 0 ? left : '✓'; c.classList.toggle('ok', left <= 0); if (g === hit) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump') } });
}
let flying = 0;
function fly(g) { // its picture flies from the hole up to the list
  if (calm || flying > 5) return; const c = $('goals').children[sim.goal.list.indexOf(g)].firstChild, b = c.getBoundingClientRect(), e = el('div', {class: 'fly', 'aria-hidden': 'true'}, img(KINDS[g.kind])); flying++; document.body.insertBefore(e, $('card'));
  const at = (x, y, s) => ({transform: `translate(${x}px,${y}px) scale(${s})`}), done = () => { e.remove(); flying-- };
  e.animate([at(W / 2, H / 2, .6), at(W / 2 + (b.x + b.width / 2 - W / 2) * .3, H / 2 - 60, 1.5), at(b.x + b.width / 2, b.y + b.height / 2, .9)], {duration: 480, easing: 'ease-in-out'}).finished.then(done, done);
}
let shown = '';
function clock() {
  const s = Math.max(0, Math.ceil(sim.time - sim.t)), b = $('clock'), x = (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0');
  if (b.textContent !== x) { b.textContent = x; if (kit.playing && !waiting && s <= 5 && s > 0) tone(880, 860, 0, .07, .09) } b.className = sim.fx.freeze > 0 ? 'ice' : s <= 10 ? 'low' : '';
  const wild = sim.fx.frenzy > 0; [...$('grow').children].forEach((e, i) => { e.firstChild.style.transform = `scaleX(${i < sim.me.tier ? 1 : i > sim.me.tier ? 0 : Math.min(1, sim.me.pts / sim.L.need[i])})` }); $('wild').className = wild && !sim.over ? 'on' : '';
  const on = Object.keys(LASTS).filter(k => sim.fx[k] > 0), key = on.join(); if (key !== shown) { shown = key; $('power').innerHTML = on.map(k => `<div>${img(k)}<i><u></u></i></div>`).join('') }
  on.forEach((k, i) => $('power').children[i].querySelector('u').style.transform = `scaleX(${Math.min(1, sim.fx[k] / Math.max(LASTS[k], BOUGHT[k] || 0))})`);
}
function shout(text, pictures = '') { const s = $('shout'); s.className = ''; s.innerHTML = `<span></span><div>${pictures}</div>`; s.firstChild.textContent = say(text); $('combo').className = ''; quiet = now() + 1000; void s.offsetWidth; s.className = 'go' }

/* ---------- what happened in the last step ---------- */
const balls = []; let shake = 0, eatT = 0, gulp = 0, gulpV = 0, wave = 0, finale = 0, slowmo = 0;
function spray(o, n, up = 1) { // little balls in the colour of what was eaten; without a thing: all colours
  if (calm || balls.length > 90) return; const h = sim.me, R = h.R;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = R * (1.5 + Math.random() * 3); balls.push({c: o ? bit(KINDS[o.kind]) : i % 8, x: h.x + Math.cos(a) * R * .8, z: h.z + Math.sin(a) * R * .8, y: 0, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: R * (4 + Math.random() * 5) * up, r: R * (.05 + Math.random() * .07), t: 0, g: R * 17}) }
}
function moveBalls(dt) { let k = 0; for (const b of balls) { b.t += dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 0 && b.vy < 0) { b.y = 0; b.vy *= -.35; b.vx *= .5; b.vz *= .5 } if (b.t < .9) balls[k++] = b } balls.length = k }
let quiet = 0; // while a word stands there, no number comes over it
function combo(n) { if (n < 7 || now() < quiet) return; const c = $('combo'); c.textContent = '×' + (n + 1); c.style.color = ['#fff', '#ffe066', '#ffa23e', '#ff6b6b', '#ff86c8'][Math.min(4, (n - 7) / 9 | 0)]; c.style.fontSize = Math.min(58, 28 + n * .8) + 'px'; c.className = ''; void c.offsetWidth; c.className = 'go' }
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const CHEER = {25: D('Super!', 'Super!'), 50: D('Awesome!', 'Stark!'), 100: D('Unbelievable!', 'Unglaublich!'), 200: D('Unstoppable!', 'Nicht zu stoppen!')};
const METAL = new Set('bolt nail coin key hammer toolbox trophy dumbbell anchor compass cannon cannonball pan pot bucket car taxi van bus police wagon locomotive tractor digger mixer crane barrel hydrant signal filmreel camera syringe rocket sub heli plane'.split(' '));
const boom = () => tone(150, 38, 0, .5, .32, 'triangle'), jingle = () => [660, 880, 1320].forEach((f, i) => tone(f, f * 1.02, i * .06, .18, .1));
function react() {
  for (const e of sim.events) {
    if (e.type === 'eat') { const n = now(), b = e.o.r / sim.me.R; gulpV += b * b * 2.2; if (b > .3) spray(e.o, b > .65 ? 6 : 3); combo(e.combo); if (CHEER[e.combo + 1]) { shout(CHEER[e.combo + 1]); wave = .01; jingle() } if (n - eatT > 38) { eatT = n; const f = 300 * 2 ** (SCALE[Math.min(e.combo, 10)] / 12) * (1.15 - .4 * Math.min(1, b)); const k = KINDS[e.o.kind]; if (METAL.has(k)) { tone(f * 3, f * 2.96, 0, .16, .07, 'triangle'); tone(f * 4.5, f * 4.4, .01, .1, .03) } else if (e.o.walk) tone(f, f * 2.1, 0, .11, .12); else tone(f * 1.5, f * .75, 0, .09, .12); if (b > .7) tone(120, 45, 0, .18, .2, 'triangle') } if (e.goal) { const g = e.goal; goalText(g); fly(g); if (g.got >= g.need) { jingle(); buzz(25); if (!sim.goal.list.every(x => x.got >= x.need)) shout(D('All found!', 'Alle gefunden!'), img(KINDS[g.kind])) } } if (b > .6) buzz(7); if (e.o.boss) { shake = 1; spray(e.o, 30, 1.5); slowmo = .7; buzz([30, 30, 60]) } }
    else if (e.type === 'size') { const L = sim.L; wave = .01; gulpV += 2.5; spray(null, 18); [0, 4, 7, 12].forEach((s, i) => tone(330 * 2 ** ((s + e.tier) / 12), 330 * 2 ** ((s + e.tier) / 12), i * .055, .2, .11, 'triangle')); buzz(20); if (e.tier < L.n) shout(e.tier >= L.n - 1 ? D('Huge!', 'Riesig!') : D('Bigger!', 'Grösser!')); else shout(D('Biggest size!', 'Maximale Grösse!')) }
    else if (e.type === 'power') { if (e.power === 'frenzy') { wave = .01; shake = .5 } shout(NAMES[e.power], img(e.power)); jingle() }
    else if (e.type === 'bomb') { shout(D('−5 seconds', '−5 Sekunden'), img('bomb')); shake = 1; boom(); buzz([50, 30, 80]) }
    else if (e.type === 'rain') shout(D('Food from the sky!', 'Futter vom Himmel!'));
  }
  sim.events.length = 0;
}

/* ---------- the end of a level: what is left whirls into the hole, then the card comes ---------- */
function finish() {
  const own = sim, left = (sim.time - sim.t) / sim.time, tight = sim.L.hard ? [.2, .08] : [.5, .3], got = left >= tight[0] ? 3 : left >= tight[1] ? 2 : 1, wait = slowmo > 0 ? 600 : 250;
  setTimeout(() => { if (sim === own) whirl() }, wait);
  setTimeout(() => { if (sim !== own || !kit.playing) return; stars += got; try { localStorage.setItem('game-hole-stars', stars) } catch (e) {} kit.win(got) }, wait + 850);
}
function whirl() {
  sim.fx = {}; sim.heat = 0; finale = .001; wave = .01; tone(90, 420, 0, 1.2, .12, 'triangle'); tone(240, 1500, .1, 1, .05); const {me} = sim;
  for (const o of sim.items) { const dx = o.x - me.x, dz = o.z - me.z; o.d = Math.hypot(dx, dz); o.turn = Math.atan2(dz, dx) } const far = Math.max(1, ...sim.items.map(o => o.d)); for (const o of sim.items) o.wait = o.d / far * .65;
  const own = sim, all = sim.eaten + sim.items.length, t0 = now(); shout(''); const box = $('shout').firstChild; // everything eaten is counted up
  (function count() { if (sim !== own) return; const u = Math.min(1, (now() - t0) / 800); box.textContent = say(D('{0} eaten!', '{0} gefressen!')).replace('{0}', Math.round(all * u * (2 - u))); if (u < 1) requestAnimationFrame(count) })();
}

/* ---------- what is in the air: snow, leaves, bubbles, fireflies ---------- */
// per world: colours of the little balls, falling speed (negative rises), size
const AIR = {Winter: [[8], 1, .05], Forest: [[3, 1], .6, .045], Orchard: [[7, 8], .6, .045], Garden: [[7, 2, 8], .5, .045], Jungle: [[2], -.12, .035], Spooky: [[3], -.25, .04], 'Magic school': [[2, 6], -.3, .04], 'Coral reef': [[8, 5], -.9, .06], Bathroom: [[8, 5], -.5, .06], 'Candy land': [[7, 2, 5], .8, .04], 'Music hall': [[2, 7], -.3, .035], 'Above the clouds': [[8], -.15, .05], Fiesta: [[0, 2, 3, 7], .7, .045], 'Living room': [[2], -.12, .03], 'Viking village': [[8], .6, .04], 'Fairy tale': [[2, 7], -.2, .035], Camping: [[2], -.12, .035], Party: [[0, 2, 5, 7], .7, .045], 'Polar sea': [[8], 1, .05], 'Sushi bar': [[7], .6, .045], Railway: [[8], -.3, .04], Funfair: [[0, 2, 5, 7], .7, .045], 'Sports day': [[0, 2, 5], .7, .045]};
const air = Array.from({length: 34}, (_, i) => ({x: Math.random(), y: Math.random(), z: Math.random(), p: i * 2.4}));
function drawAir(dt, V, T) {
  if (calm) return; const a = AIR[WORLDS[sim.L.world].id]; if (!a) return; const [colors, fall, size] = a;
  for (const b of air) {
    b.y = (b.y - fall * .16 * dt + 1) % 1;
    const X = 12 * V, x = ((b.x * X - cam.x) % X + X) % X - X / 2, z = ((b.z * X * 1.6 - cam.z) % (X * 1.6) + X * 1.6) % (X * 1.6) - X * .8, edge = Math.min(1, b.y * 8, (1 - b.y) * 8);
    gl.add(KIND['bit' + colors[b.p * 10 % colors.length | 0]], cam.x + x + Math.sin(T * .9 + b.p) * V * .25, b.y * 5 * V, cam.z + z, size * V * edge, 0, 0, 0, 0, .3);
  }
}

/* ---------- steering: drag anywhere, or arrow keys / WASD ---------- */
const keys = new Set(), REACH = 46, KEYS = {ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd'};
kit.canvas.addEventListener('pointerdown', e => { if (!kit.playing || stick || e.button) return; try { kit.canvas.setPointerCapture(e.pointerId) } catch (x) {} stick = {id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0} });
kit.canvas.addEventListener('pointermove', e => {
  if (!stick || e.pointerId !== stick.id) return; let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy);
  if (d > REACH) { stick.x += dx * (1 - REACH / d); stick.y += dy * (1 - REACH / d); dx *= REACH / d; dy *= REACH / d } stick.dx = dx / REACH; stick.dy = dy / REACH; if (d > 4) begin(); // the stick follows the finger
});
const up = e => { if (stick && e.pointerId === stick.id) stick = null }; kit.canvas.addEventListener('pointerup', up); kit.canvas.addEventListener('pointercancel', up);
addEventListener('keydown', e => { const k = KEYS[e.code]; if (!k || !kit.playing) return; e.preventDefault(); keys.add(k); begin() }); addEventListener('keyup', e => keys.delete(KEYS[e.code])); addEventListener('blur', () => { keys.clear(); stick = null });
let aim = null, aimT = 0;
function steer() {
  if (self.autoplay) { if (--aimT <= 0 || !aim || aim.gone) { aim = sim.target(); aimT = 12 } const a = aim; if (!a) return [0, 0]; const dx = a.x - sim.me.x, dz = a.z - sim.me.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, d / sim.me.R); return [dx / d * k, dz / d * k] } // for tests
  if (keys.size) { const x = keys.has('r') - keys.has('l'), y = keys.has('d') - keys.has('u'), d = Math.hypot(x, y) || 1; return [x / d, y / d] }
  if (!stick) return [0, 0]; const d = Math.hypot(stick.dx, stick.dy); if (d < .12) return [0, 0]; const k = Math.min(1, d * 1.25) / d; return [stick.dx * k, stick.dy * k];
}

/* ---------- drawing ---------- */
const cam = {x: 0, z: 0, V: 1}, FOV = .68; let arrowT = 0, arrowTo = null;
function resize() { W = innerWidth; H = innerHeight; DPR = Math.min(sharp, devicePixelRatio || 1); kit.canvas.width = Math.round(W * DPR); kit.canvas.height = Math.round(H * DPR) }
function draw(dt) {
  const {me, L} = sim, q = k => 1 - Math.exp(-k * dt), T = now() / 1000; cam.x += (me.x - cam.x) * q(9); cam.z += (me.z - cam.z) * q(9); cam.V += (sim.V * (finale ? 1.45 : 1) - cam.V) * q(4); shake = Math.max(0, shake - dt * 2.2);
  const V = cam.V, asp = W / H, tan = Math.tan(FOV / 2), dist = V * Math.max(5.2 / (tan * Math.min(asp, 1.5)), 6.8 / tan), tilt = 1.07, s = steady ? 0 : shake * shake * V * .35;
  const cx = cam.x + Math.sin(T * 61) * s, cz = cam.z + Math.cos(T * 53) * s + dist * .015, eye = [cx, dist * Math.sin(tilt), cz + dist * Math.cos(tilt)], M = view(eye, [cx, 0, cz], FOV, asp);
  const px = H / (2 * dist * tan), hw = dist * tan * asp * 1.45, hu = dist * 1.25, hd = dist * .62; // what can be in the picture
  if (finale) finale += dt; if (wave) { wave += dt * 1.6; if (wave > 1) wave = 0 }
  gulpV += (-gulp * 260 - gulpV * 16) * dt; gulp = Math.max(-.02, Math.min(.2, gulp + gulpV * dt)); moveBalls(dt);
  for (const b of balls) gl.add(KIND['bit' + b.c], b.x, b.y, b.z, b.r * Math.min(1, (.9 - b.t) * 4), 0, 0, 0, 0, .15);
  drawAir(dt, V, T);
  for (const o of sim.items) {
    const want = !finale && sim.want(o); if (o.r * px < 1.1 && !want) continue;
    if (finale) { const u = (finale - o.wait) / .6; if (u > 1) continue; if (u > 0) { const d = o.d * (1 - u * u), a = o.turn + u * u * 2.6; gl.add(o.kind + (o.r * px < 13 ? KINDS.length : 0), me.x + Math.cos(a) * d, (o.y || 0) * (1 - u) + Math.sin(u * Math.PI) * o.r * 1.5 - (u > .85 ? (u - .85) * me.R * 6 : 0), me.z + Math.sin(a) * d, o.r * (1 - u * .75), o.yaw + u * 5, u * 1.5, o.turn, 0, 0); continue } }
    const x = o.x - cx, z = o.z - cz, r = o.r * 3; if (x < -hw - r || x > hw + r || z < -hu - r || z > hd + r) continue;
    const k = o.kind + (o.r * px < 13 ? KINDS.length : 0), size = want ? Math.max(o.r, 8 / px) : o.r, glow = want ? .4 + .25 * Math.sin(T * 5) : 0; // what is on the list never gets too small to see, pulses, and hops when it fits
    if (o.b) { const b = o.b, [x, y, z] = foot(b); gl.tip(k, x, y, z, o.r * b.f, b.qx, b.qy, b.qz, b.qw, glow); if (o.boss) { const h = (gl.height(o.kind) + .12) * o.r * b.f; gl.tip(KIND.crown, x + 2 * (b.qx * b.qy - b.qw * b.qz) * h, y + upright(b) * h, z + 2 * (b.qy * b.qz + b.qw * b.qx) * h, o.r * .42, b.qx, b.qy, b.qz, b.qw) } continue }
    let y = o.y || 0, X = o.x, Z = o.z; const lean = o.a || 0;
    if (lean) { const s = o.pv * (1 - Math.cos(lean)); X += Math.sin(o.to) * s; Z += Math.cos(o.to) * s; y += o.pv * Math.sin(lean) } y -= o.dip || 0; // leans over the rim, around the line where it touches
    if (want && !calm && !o.on && !y && sim.fits(o)) y = Math.max(0, Math.sin(T * 3.2 + o.hx * 2)) ** 3 * size * .3;
    const wob = o.walk && !lean ? Math.sin(T * 9 + o.hx) * .06 : 0;
    if (lean > .03 || o.r < me.R * 2.2 && !wob && Math.hypot(o.x - me.x, o.z - me.z) < me.R + o.r) { const c = Math.cos(lean / 2), n = Math.sin(lean / 2), Y = Math.sin(o.yaw / 2), W = Math.cos(o.yaw / 2), ax = lean ? Math.cos(o.to) * n : 0, az = lean ? -Math.sin(o.to) * n : 0; gl.tip(k, X, y, Z, size, ax * W - az * Y, c * Y, az * W + ax * Y, c * W, glow) } // at the hole: no rim line across it
    else gl.add(k, X, y, Z, size, o.yaw, lean || wob, lean ? o.to : o.yaw + 1.57, 0, glow);
    if (o.boss) { const h = (gl.height(o.kind) + .12 + Math.sin(T * 3) * .06) * o.r, l = lean && Math.sin(lean) * h; gl.add(KIND.crown, X + l * Math.sin(o.to || 0), y + Math.cos(lean) * h, Z + l * Math.cos(o.to || 0), o.r * .42, T, 0, 0, 0, 0) }
  }
  for (const o of sim.falling) {
    if (o.b) { gl.tip(o.kind, ...foot(o.b), o.r * o.b.f, o.b.qx, o.b.qy, o.b.qz, o.b.qw); continue }
    const h = o.r * .5, a = Math.min(o.tip || 0, 2.6), dir = Math.atan2(-o.ox, -o.oz), c = Math.cos(a / 2), n = Math.sin(a / 2), Y = Math.sin(o.yaw / 2), W = Math.cos(o.yaw / 2), ax = Math.cos(dir) * n, az = -Math.sin(dir) * n; // small things roll in
    gl.tip(o.kind, o.x - Math.sin(dir) * Math.sin(a) * h, o.y + h - Math.cos(a) * h, o.z - Math.cos(dir) * Math.sin(a) * h, o.r, ax * W - az * Y, c * Y, az * W + ax * Y, c * W);
  }
  for (const b of sim.bubbles) { const e = Math.min(1, b.t * 3, b.left * 2) * (b.left < 3 ? .9 + .1 * Math.sin(T * 14) : 1); gl.add(KIND[b.power], b.x, b.r * (.45 + .2 * Math.sin(T * 4)), b.z, b.r * 1.25 * e, Math.sin(T * 2) * .6, 0, 0, 0, .35) }
  const S = SKINS[skin]; sim.rim = S.shape === 'circle' ? null : SHAPES[S.shape];
  gl.draw({M, eye, at: [cx, cz], V, holes: [{x: me.x, z: me.z, R: me.R * (1 + gulp), me: true, color: S.ring, inside: S.inside}], done: me.tier >= L.n ? 1 : Math.min(1, me.pts / L.need[me.tier]), arena: L.arena, ground: WORLDS[L.world].g, time: T,
    night: L.twist === 'night' && !finale ? 1 : 0, rainbow: sim.fx.frenzy > 0 || S.rainbow ? 1 : 0, shape: SHAPES[S.shape], wave: [1 + wave * 7, wave ? .55 * (1 - wave) : 0]});
  let a = null, vis = false; if (kit.playing && !waiting && !sim.over) { if ((arrowT -= dt) <= 0) { arrowT = .25; arrowTo = sim.seek() } a = arrowTo } // the arrow shows the way to the next thing on the list
  if (a && !a.gone) { const w = M[3] * a.x + M[11] * a.z + M[15], X = (M[0] * a.x + M[8] * a.z + M[12]) / w, Y = (M[1] * a.x + M[9] * a.z + M[13]) / w; if (w < 0 || Math.abs(X) > .97 || Math.abs(Y) > .97) { vis = true; const ang = Math.atan2(a.x - me.x, -(a.z - me.z)), r = Math.min(W, H) * .3; $('arrow').style.transform = `translate(${W / 2 + Math.sin(ang) * r}px,${H / 2 - Math.cos(ang) * r}px) rotate(${ang}rad)` } }
  $('arrow').hidden = !vis;
}
function frame() {
  requestAnimationFrame(frame); const n = now(), raw = (n - last) / 1000, dt = Math.min(.05, raw); last = n; if (!sim || document.hidden) return;
  if (raw < .2) { slow = slow * .97 + raw * .03; if (slow > .026 && sharp > 1) { sharp = Math.max(1, sharp - .5); slow = .016; resize() } } // a phone that can't keep up gets a less sharp picture
  if (!paused && (kit.playing && !waiting || sim.over && sim.falling.length)) {
    const st = slowmo > 0 ? dt * .3 : dt; if (slowmo > 0) slowmo -= dt; const was = sim.over, [x, z] = steer(); for (let k = dt > .02 ? 2 : 1, i = 0; i < k; i++) if (sim.over) settle(st / k); else sim.step(dt / k, x, z); react();
    if (kit.playing && sim.over && !was) { stick = null; if (sim.over === 'won') finish(); else { const g = sim.goal.list, near = g.reduce((a, x) => a + x.got / x.need, 0) / g.length > .75; kit.lose(near ? D('So close!', 'Ganz knapp!') : D('Time’s up', 'Zeit abgelaufen')) } }
  }
  clock(); draw(dt); $('list').hidden = !waiting || !kit.playing; $('goals').style.visibility = $('grow').style.visibility = $('list').hidden ? '' : 'hidden'; $('stick').hidden = !stick || !kit.playing; if (stick) { $('stick').style.transform = `translate(${stick.x}px,${stick.y}px)`; $('stick').firstChild.style.transform = `translate(${stick.dx * 34}px,${stick.dy * 34}px)` }
}
function settle(dt) { sim.me.vx = sim.me.vz = 0; sim.fall(dt) } // the last things still fall to the end
self.test = {go: begin, get sim() { return sim }, // for tools/test.mjs
  ahead(seconds) { begin(); for (let i = 0; i < seconds * 60 && !sim.over; i++) { const a = sim.target(), dx = a ? a.x - sim.me.x : 0, dz = a ? a.z - sim.me.z : 0, d = Math.hypot(dx, dz) || 1; sim.step(1 / 60, dx / d, dz / d) } sim.events.length = 0; goalText() }}; // plays without drawing, because test machines draw slowly
